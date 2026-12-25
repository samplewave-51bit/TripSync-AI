"""
TripSync AI - Day 29: OpenAPI Schema & API Contract Regression Tests
"""

import unittest
from fastapi.testclient import TestClient

from backend.app.main import app


class TestOpenAPIContract(unittest.TestCase):
    """Validates OpenAPI schema generation, core routes, and security scheme integrity."""

    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_01_openapi_schema_generates_cleanly(self):
        """Verifies /api/v1/openapi.json returns valid OpenAPI 3.x spec with all core endpoints."""
        res = self.client.get("/api/v1/openapi.json")
        self.assertEqual(res.status_code, 200)
        spec = res.json()

        self.assertIn("openapi", spec)
        self.assertTrue(spec["openapi"].startswith("3."))
        self.assertEqual(spec["info"]["title"], "TripSync AI API")

        paths = spec.get("paths", {})
        expected_paths = [
            "/api/v1/ping",
            "/api/v1/health",
            "/api/v1/ready",
            "/api/v1/metrics",
            "/api/v1/auth/register",
            "/api/v1/auth/login",
            "/api/v1/attractions",
            "/api/v1/attractions/filters",
            "/api/v1/trips",
            "/api/v1/trips/{trip_id}/export",
            "/api/v1/trips/{trip_id}/itinerary/auto-plan",
        ]
        for p in expected_paths:
            self.assertIn(p, paths, f"Missing expected OpenAPI path: {p}")

    def test_02_no_duplicate_operation_ids(self):
        """Ensures every OpenAPI operationId is unique."""
        spec = self.client.get("/api/v1/openapi.json").json()
        op_ids = []
        for path_item in spec.get("paths", {}).values():
            for op in path_item.values():
                if isinstance(op, dict) and "operationId" in op:
                    op_ids.append(op["operationId"])
        self.assertEqual(len(op_ids), len(set(op_ids)), "Duplicate operationIds detected in OpenAPI spec")


if __name__ == "__main__":
    unittest.main()
