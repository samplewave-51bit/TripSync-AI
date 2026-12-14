"""
TripSync AI - Day 22: Observability Telemetry, ML Drift Detection & Concurrent Load Tests
"""

from concurrent.futures import ThreadPoolExecutor
import time
import unittest
from fastapi.testclient import TestClient

from backend.app.core.config import settings
from backend.app.core.observability import ObservabilityRegistry
from backend.app.main import app


class TestObservabilityAndLoad(unittest.TestCase):
    """Validates HTTP telemetry, ML drift detection, and concurrent load resilience."""

    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_01_metrics_endpoint_and_telemetry(self):
        """Verifies /api/v1/metrics exposes HTTP latency percentiles and ML drift status."""
        self.client.get("/api/v1/ping")
        res = self.client.get("/api/v1/metrics")
        self.assertEqual(res.status_code, 200)
        data = res.json()

        self.assertIn("http", data)
        self.assertIn("ml_observability", data)
        self.assertGreaterEqual(data["http"]["total_requests"], 1)
        self.assertIn("p50_ms", data["http"]["latency"])
        self.assertIn("p95_ms", data["http"]["latency"])
        self.assertIn("drift", data["ml_observability"])
        self.assertIn(
            data["ml_observability"]["drift"]["status"],
            ["NOMINAL", "WARNING", "DRIFT_DETECTED"],
        )

    def test_02_ml_drift_detector_flags_anomaly(self):
        """Verifies isolated ObservabilityRegistry detects out-of-distribution score drift."""
        reg = ObservabilityRegistry(max_samples=100)
        # Nominal samples near baseline mean 4.0954
        reg.record_ml_inference(1.8, [4.1, 4.2, 4.0, 4.15], [0.95, 0.92, 0.90, 0.94])
        self.assertEqual(reg.get_snapshot()["ml_observability"]["drift"]["status"], "NOMINAL")

        # Inject anomalous low scores (>2 std deviations away)
        reg.record_ml_inference(2.1, [1.2] * 50, [0.40] * 50)
        snap = reg.get_snapshot()
        self.assertEqual(snap["ml_observability"]["drift"]["status"], "DRIFT_DETECTED")
        self.assertGreater(snap["ml_observability"]["drift"]["z_score_shift"], 2.0)

    def test_03_concurrent_load_resilience(self):
        """Fires 50 concurrent API requests and asserts 0% error rate and low p95 latency."""
        original_rl = settings.RATE_LIMIT_ENABLED
        settings.RATE_LIMIT_ENABLED = False
        try:
            def worker(idx: int):
                t0 = time.perf_counter()
                if idx % 2 == 0:
                    r = self.client.get("/api/v1/attractions?state=Rajasthan&limit=10")
                else:
                    r = self.client.get("/api/v1/health")
                return r.status_code, (time.perf_counter() - t0) * 1000

            with ThreadPoolExecutor(max_workers=10) as pool:
                results = list(pool.map(worker, range(50)))

            statuses = [s for s, _ in results]
            latencies = sorted(lat for _, lat in results)
            p95 = latencies[int(len(latencies) * 0.95)]

            self.assertTrue(all(s == 200 for s in statuses), f"Non-200 responses observed: {statuses}")
            self.assertLess(p95, 500.0, f"p95 latency too high under concurrency: {p95:.2f}ms")
        finally:
            settings.RATE_LIMIT_ENABLED = original_rl


if __name__ == "__main__":
    unittest.main()
