"""
TripSync AI - Day 24: In-Memory TTL Cache, Cache-Control Headers & Cache Telemetry Tests
"""

import time
import unittest
from fastapi.testclient import TestClient
from sqlalchemy import event

from backend.app.core.cache import TTLCache, catalog_cache
from backend.app.core.database import SessionLocal, engine
from backend.app.db.seed import seed_destinations_and_attractions
from backend.app.main import app


class TestCatalogCacheAndHeaders(unittest.TestCase):
    """Validates TTLCache behavior, zero-SQL cache hits, Cache-Control headers, and /metrics cache stats."""

    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        with SessionLocal() as db:
            seed_destinations_and_attractions(db)

    def test_01_ttl_cache_expiration_and_eviction(self):
        """Verifies TTLCache hit/miss counters, TTL expiration, and bounded maxsize LRU eviction."""
        cache = TTLCache(maxsize=2, default_ttl_seconds=1)
        cache.set("k1", "v1", ttl_seconds=10)
        cache.set("k2", "v2", ttl_seconds=10)
        self.assertEqual(cache.get("k1"), "v1")
        # Adding k3 should evict k2 (least recently used since k1 was just accessed)
        cache.set("k3", "v3", ttl_seconds=10)
        self.assertIsNone(cache.get("k2"))
        self.assertEqual(cache.get("k1"), "v1")
        self.assertEqual(cache.get("k3"), "v3")

        # Test short TTL expiration
        cache.set("short", "val", ttl_seconds=0)
        time.sleep(0.02)
        self.assertIsNone(cache.get("short"))
        stats = cache.stats()
        self.assertEqual(stats["hits"], 3)
        self.assertEqual(stats["misses"], 2)

    def test_02_attractions_filters_zero_sql_on_cache_hit(self):
        """Verifies /attractions/filters serves subsequent calls from cache with 0 SQL queries and Cache-Control."""
        catalog_cache.clear()
        first = self.client.get("/api/v1/attractions/filters")
        self.assertEqual(first.status_code, 200)
        self.assertIn("max-age=300", first.headers.get("cache-control", ""))

        executed_queries = []

        def _count_queries(_conn, _cursor, statement, _parameters, _context, _executemany):
            executed_queries.append(statement)

        event.listen(engine, "before_cursor_execute", _count_queries)
        try:
            second = self.client.get("/api/v1/attractions/filters")
        finally:
            event.remove(engine, "before_cursor_execute", _count_queries)

        self.assertEqual(second.status_code, 200)
        self.assertEqual(len(executed_queries), 0)
        self.assertEqual(second.json(), first.json())

    def test_03_metrics_exposes_cache_telemetry(self):
        """Verifies /api/v1/metrics includes cache hits, misses, hit_rate_pct, and entries."""
        res = self.client.get("/api/v1/metrics")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("cache", data)
        self.assertIn("hits", data["cache"])
        self.assertIn("misses", data["cache"])
        self.assertIn("hit_rate_pct", data["cache"])
        self.assertIn("entries", data["cache"])


if __name__ == "__main__":
    unittest.main()
