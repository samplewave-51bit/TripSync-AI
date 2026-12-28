"""
TripSync AI - Day 23: Database Query Profiling, Index Verification & GZip Compression Tests
"""

import unittest
from fastapi.testclient import TestClient
from sqlalchemy import event

from backend.app.core.database import SessionLocal, engine
from backend.app.core.observability import ObservabilityRegistry
from backend.app.db.seed import seed_destinations_and_attractions
from backend.app.main import app
from backend.app.models.destination import Attraction


class TestQueryPerformance(unittest.TestCase):
    """Validates SQL query profiling telemetry, index declarations, N+1 bounds, and GZip compression."""

    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        with SessionLocal() as db:
            seed_destinations_and_attractions(db)

    def test_01_metrics_exposes_db_query_telemetry(self):
        """Verifies /api/v1/metrics reports database query counts, slow query counts, and latency percentiles."""
        before = self.client.get("/api/v1/metrics").json()["database_queries"]["total_queries"]
        res_health = self.client.get("/api/v1/health")
        self.assertEqual(res_health.status_code, 200)

        metrics = self.client.get("/api/v1/metrics").json()
        self.assertIn("database_queries", metrics)
        dbq = metrics["database_queries"]
        self.assertGreater(dbq["total_queries"], before)
        self.assertIn("slow_queries", dbq)
        self.assertIn("avg_query_ms", dbq)
        self.assertIn("p50_ms", dbq["latency"])
        self.assertIn("p95_ms", dbq["latency"])

    def test_02_slow_query_counter_triggers_on_threshold(self):
        """Verifies isolated ObservabilityRegistry flags queries >= 50ms as slow."""
        reg = ObservabilityRegistry(max_samples=50)
        reg.record_db_query(2.5)
        reg.record_db_query(4.0)
        self.assertEqual(reg.get_snapshot()["database_queries"]["slow_queries"], 0)

        reg.record_db_query(75.0)
        snap = reg.get_snapshot()["database_queries"]
        self.assertEqual(snap["total_queries"], 3)
        self.assertEqual(snap["slow_queries"], 1)

    def test_03_gzip_compression_on_large_payloads(self):
        """Verifies GZipMiddleware compresses large JSON payloads (>500 bytes)."""
        res = self.client.get(
            "/api/v1/attractions?limit=100",
            headers={"Accept-Encoding": "gzip"},
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.headers.get("content-encoding"), "gzip")

    def test_04_city_index_and_bounded_query_count(self):
        """Verifies composite city+rating index exists and city-filtered attraction queries execute without N+1."""
        index_names = {idx.name for idx in Attraction.__table__.indexes}
        self.assertIn("ix_attractions_city_rating", index_names)

        executed_queries = []

        def _count_queries(_conn, _cursor, statement, _parameters, _context, _executemany):
            executed_queries.append(statement)

        event.listen(engine, "before_cursor_execute", _count_queries)
        try:
            res = self.client.get("/api/v1/attractions?city=Bengaluru")
        finally:
            event.remove(engine, "before_cursor_execute", _count_queries)

        self.assertEqual(res.status_code, 200)
        self.assertLessEqual(len(executed_queries), 2)


if __name__ == "__main__":
    unittest.main()
