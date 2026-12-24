"""
TripSync AI - Day 28: Trip Export Endpoint Tests
"""

import unittest
import uuid
from fastapi.testclient import TestClient

from backend.app.core.config import settings
from backend.app.main import app


class TestTripExport(unittest.TestCase):
    """Validates downloadable JSON trip export and membership authorization."""

    @classmethod
    def setUpClass(cls):
        cls._orig_rl = settings.RATE_LIMIT_ENABLED
        settings.RATE_LIMIT_ENABLED = False
        cls.client = TestClient(app)

        owner_email = f"exp_owner_{uuid.uuid4().hex[:8]}@example.com"
        outsider_email = f"exp_out_{uuid.uuid4().hex[:8]}@example.com"

        cls.owner_token = cls.client.post(
            "/api/v1/auth/register",
            json={"email": owner_email, "password": "Password123!", "full_name": "Export Owner"},
        ).json()["access_token"]
        cls.outsider_token = cls.client.post(
            "/api/v1/auth/register",
            json={"email": outsider_email, "password": "Password123!", "full_name": "Outsider"},
        ).json()["access_token"]

        trip_res = cls.client.post(
            "/api/v1/trips",
            headers={"Authorization": f"Bearer {cls.owner_token}"},
            json={"title": "Jaipur Royal Export"},
        )
        cls.trip_id = trip_res.json()["id"]

        cls.client.post(
            f"/api/v1/trips/{cls.trip_id}/budget",
            headers={"Authorization": f"Bearer {cls.owner_token}"},
            json={"category": "FOOD", "title": "Chai", "estimated_cost": 100, "actual_cost": 100, "split_method": "EQUAL"},
        )

    @classmethod
    def tearDownClass(cls):
        settings.RATE_LIMIT_ENABLED = cls._orig_rl

    def test_01_outsider_cannot_export_trip(self):
        res = self.client.get(
            f"/api/v1/trips/{self.trip_id}/export",
            headers={"Authorization": f"Bearer {self.outsider_token}"},
        )
        self.assertEqual(res.status_code, 403)

    def test_02_member_can_export_trip_json(self):
        res = self.client.get(
            f"/api/v1/trips/{self.trip_id}/export",
            headers={"Authorization": f"Bearer {self.owner_token}"},
        )
        self.assertEqual(res.status_code, 200)
        self.assertIn("attachment; filename=\"tripsync-jaipur-royal-export.json\"", res.headers.get("content-disposition", ""))
        data = res.json()
        self.assertEqual(data["trip"]["title"], "Jaipur Royal Export")
        self.assertEqual(len(data["budget"]["items"]), 1)
        self.assertIn("itinerary", data)
        self.assertIn("members", data)
        self.assertIn("exported_at", data)


if __name__ == "__main__":
    unittest.main()
