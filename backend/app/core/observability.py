"""
TripSync AI - Structured Observability, Latency Percentiles & ML Drift Monitor
Zero-cost in-memory telemetry registry with bounded memory footprint (<1 MB).
"""

from collections import Counter, deque
import threading
from typing import Any, Dict, List, Optional
import numpy as np

from backend.app.core.cache import catalog_cache


class ObservabilityRegistry:
    """Thread-safe telemetry collector for HTTP traffic and ML inference drift."""

    _instance: Optional["ObservabilityRegistry"] = None
    _init_lock = threading.Lock()

    # Baseline distribution from Day 5/6 evaluated feature dataset
    BASELINE_SCORE_MEAN = 4.0954
    BASELINE_SCORE_STD = 0.4519

    def __init__(self, max_samples: int = 1000):
        self._lock = threading.Lock()
        self.max_samples = max_samples

        # HTTP telemetry
        self.total_requests = 0
        self.status_counts: Counter = Counter()
        self.http_latencies_ms: deque[float] = deque(maxlen=max_samples)

        # ML telemetry & drift
        self.ml_inferences = 0
        self.ml_latencies_ms: deque[float] = deque(maxlen=max_samples)
        self.recent_scores: deque[float] = deque(maxlen=max_samples)
        self.recent_agreements: deque[float] = deque(maxlen=max_samples)

        # Database query profiling telemetry
        self.SLOW_QUERY_THRESHOLD_MS = 50.0
        self.total_db_queries = 0
        self.slow_db_queries = 0
        self.db_latencies_ms: deque[float] = deque(maxlen=max_samples)

    @classmethod
    def get_instance(cls) -> "ObservabilityRegistry":
        if cls._instance is None:
            with cls._init_lock:
                if cls._instance is None:
                    cls._instance = cls()
        return cls._instance

    def record_http_request(self, status_code: int, latency_ms: float) -> None:
        bucket = f"{status_code // 100}xx"
        with self._lock:
            self.total_requests += 1
            self.status_counts[bucket] += 1
            self.http_latencies_ms.append(float(latency_ms))

    def record_ml_inference(
        self,
        latency_ms: float,
        scores: List[float],
        agreements: List[float],
    ) -> None:
        with self._lock:
            self.ml_inferences += 1
            self.ml_latencies_ms.append(float(latency_ms))
            self.recent_scores.extend(float(s) for s in scores)
            self.recent_agreements.extend(float(a) for a in agreements)

    def record_db_query(self, latency_ms: float) -> None:
        with self._lock:
            self.total_db_queries += 1
            if latency_ms >= self.SLOW_QUERY_THRESHOLD_MS:
                self.slow_db_queries += 1
            self.db_latencies_ms.append(float(latency_ms))

    def _percentiles(self, values: deque[float]) -> Dict[str, float]:
        if not values:
            return {"p50_ms": 0.0, "p95_ms": 0.0, "p99_ms": 0.0}
        arr = np.array(values, dtype=np.float64)
        return {
            "p50_ms": round(float(np.percentile(arr, 50)), 2),
            "p95_ms": round(float(np.percentile(arr, 95)), 2),
            "p99_ms": round(float(np.percentile(arr, 99)), 2),
        }

    def get_snapshot(self) -> Dict[str, Any]:
        with self._lock:
            http_pct = self._percentiles(self.http_latencies_ms)
            ml_pct = self._percentiles(self.ml_latencies_ms)
            db_pct = self._percentiles(self.db_latencies_ms)
            avg_db_ms = (
                round(float(np.mean(self.db_latencies_ms)), 3)
                if self.db_latencies_ms
                else 0.0
            )

            if self.recent_scores:
                score_arr = np.array(self.recent_scores, dtype=np.float64)
                live_mean = float(np.mean(score_arr))
                live_std = float(np.std(score_arr))
                z_shift = abs(live_mean - self.BASELINE_SCORE_MEAN) / self.BASELINE_SCORE_STD
                if z_shift > 2.0:
                    drift_status = "DRIFT_DETECTED"
                elif z_shift > 1.2:
                    drift_status = "WARNING"
                else:
                    drift_status = "NOMINAL"
            else:
                live_mean = self.BASELINE_SCORE_MEAN
                live_std = self.BASELINE_SCORE_STD
                z_shift = 0.0
                drift_status = "NOMINAL"

            mean_agreement = (
                round(float(np.mean(self.recent_agreements)), 3)
                if self.recent_agreements
                else 1.0
            )

            return {
                "http": {
                    "total_requests": self.total_requests,
                    "status_buckets": dict(self.status_counts),
                    "latency": http_pct,
                    "database_queries": {
                    "total_queries": self.total_db_queries,
                    "slow_queries": self.slow_db_queries,
                    "slow_query_threshold_ms": self.SLOW_QUERY_THRESHOLD_MS,
                    "avg_query_ms": avg_db_ms,
                    "latency": db_pct,
                },
                "cache": catalog_cache.stats(),
            },
                "ml_observability": {
                    "total_inferences": self.ml_inferences,
                    "latency": ml_pct,
                    "drift": {
                        "status": drift_status,
                        "baseline_mean_score": self.BASELINE_SCORE_MEAN,
                        "live_mean_score": round(live_mean, 4),
                        "live_std_score": round(live_std, 4),
                        "z_score_shift": round(z_shift, 3),
                        "mean_agreement_index": mean_agreement,
                        "sample_count": len(self.recent_scores),
                        "database_queries": {
                    "total_queries": self.total_db_queries,
                    "slow_queries": self.slow_db_queries,
                    "slow_query_threshold_ms": self.SLOW_QUERY_THRESHOLD_MS,
                    "avg_query_ms": avg_db_ms,
                    "latency": db_pct,
                },
                "cache": catalog_cache.stats(),
            },
                    "database_queries": {
                    "total_queries": self.total_db_queries,
                    "slow_queries": self.slow_db_queries,
                    "slow_query_threshold_ms": self.SLOW_QUERY_THRESHOLD_MS,
                    "avg_query_ms": avg_db_ms,
                    "latency": db_pct,
                },
                "cache": catalog_cache.stats(),
            },
                "database_queries": {
                    "total_queries": self.total_db_queries,
                    "slow_queries": self.slow_db_queries,
                    "slow_query_threshold_ms": self.SLOW_QUERY_THRESHOLD_MS,
                    "avg_query_ms": avg_db_ms,
                    "latency": db_pct,
                },
                "cache": catalog_cache.stats(),
            }
