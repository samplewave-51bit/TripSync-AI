"""
TripSync AI - Day 25: RBAC Hardening & Membership Edge-Case Tests
"""

import unittest
import uuid
from fastapi.testclient import TestClient

from backend.app.core.config import settings
from backend.app.core.database import SessionLocal
from backend.app.db.seed import seed_destinations_and_attractions
from backend.app.main import app


class TestRBACEdgeCases(unittest.TestCase):
    """Validates VIEWER read-only enforcement and sole-OWNER self-demotion guard."""

    @classmethod
    def setUpClass(cls):
        cls._orig_rl = settings.RATE_LIMIT_ENABLED
        settings.RATE_LIMIT_ENABLED = False
        cls.client = TestClient(app)
        with SessionLocal() as db:
            seed_destinations_and_attractions(db)

        # Register owner and viewer users
        owner_email = f"owner_{uuid.uuid4().hex[:8]}@example.com"
        viewer_email = f"viewer_{uuid.uuid4().hex[:8]}@example.com"

        res_o = cls.client.post(
            "/api/v1/auth/register",
            json={"email": owner_email, "password": "Password123!", "full_name": "Trip Owner"},
        )
        cls.owner_token = res_o.json()["access_token"]
        cls.owner_id = cls.client.get(
            "/api/v1/auth/me", headers={"Authorization": f"Bearer {cls.owner_token}"}
        ).json()["id"]

        res_v = cls.client.post(
            "/api/v1/auth/register",
            json={"email": viewer_email, "password": "Password123!", "full_name": "Trip Viewer"},
        )
        cls.viewer_token = res_v.json()["access_token"]
        cls.viewer_id = cls.client.get(
            "/api/v1/auth/me", headers={"Authorization": f"Bearer {cls.viewer_token}"}
        ).json()["id"]

        # Create trip as owner & join as viewer
        trip_res = cls.client.post(
            "/api/v1/trips",
            headers={"Authorization": f"Bearer {cls.owner_token}"},
            json={"title": "RBAC Hardening Trip"},
        )
        cls.trip_id = trip_res.json()["id"]
        cls.invite_code = trip_res.json()["invite_code"]

        cls.client.post(
            "/api/v1/trips/join",
            headers={"Authorization": f"Bearer {cls.viewer_token}"},
            json={"invite_code": cls.invite_code},
        )
        # Demote joined user to VIEWER
        cls.client.put(
            f"/api/v1/trips/{cls.trip_id}/members/{cls.viewer_id}",
            headers={"Authorization": f"Bearer {cls.owner_token}"},
            json={"role": "VIEWER"},
        )

        # Fetch an attraction id for itinerary/vote tests
        attrs = cls.client.get("/api/v1/attractions?limit=1").json()
        cls.attraction_id = attrs[0]["id"]

    @classmethod
    def tearDownClass(cls):
        settings.RATE_LIMIT_ENABLED = cls._orig_rl

    def test_01_sole_owner_cannot_demote_self(self):
        """Prevents sole trip owner from demoting themselves and leaving the trip ownerless."""
        res = self.client.put(
            f"/api/v1/trips/{self.trip_id}/members/{self.owner_id}",
            headers={"Authorization": f"Bearer {self.owner_token}"},
            json={"role": "EDITOR"},
        )
        self.assertEqual(res.status_code, 400)

    def test_02_viewer_has_read_only_access(self):
        """Ensures VIEWER can read trip planning data but receives 403 on write endpoints."""
        v_headers = {"Authorization": f"Bearer {self.viewer_token}"}

        # Reads succeed
        self.assertEqual(self.client.get(f"/api/v1/trips/{self.trip_id}/itinerary", headers=v_headers).status_code, 200)
        self.assertEqual(self.client.get(f"/api/v1/trips/{self.trip_id}/budget", headers=v_headers).status_code, 200)
        self.assertEqual(self.client.get(f"/api/v1/trips/{self.trip_id}/votes", headers=v_headers).status_code, 200)

        # Writes blocked with 403
        self.assertEqual(
            self.client.post(
                f"/api/v1/trips/{self.trip_id}/budget",
                headers=v_headers,
                json={"category": "FOOD", "title": "Lunch", "estimated_cost": 500, "actual_cost": 0, "split_method": "EQUAL"},
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.post(
                f"/api/v1/trips/{self.trip_id}/itinerary/items",
                headers=v_headers,
                json={"day_number": 1, "attraction_id": self.attraction_id, "sort_order": 0},
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.post(
                f"/api/v1/trips/{self.trip_id}/votes",
                headers=v_headers,
                json={"target_type": "ATTRACTION", "target_id": self.attraction_id, "vote_value": 1},
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.post(
                f"/api/v1/trips/{self.trip_id}/itinerary/auto-plan",
                headers=v_headers,
                json={"target_city": "Jaipur", "num_days": 2, "radius_km": 120, "save_to_itinerary": True},
            ).status_code,
            403,
        )

    def test_03_promoting_viewer_to_member_restores_write_access(self):
        """Ensures promoting a VIEWER to MEMBER restores planning write permissions."""
        o_headers = {"Authorization": f"Bearer {self.owner_token}"}
        v_headers = {"Authorization": f"Bearer {self.viewer_token}"}

        promo = self.client.put(
            f"/api/v1/trips/{self.trip_id}/members/{self.viewer_id}",
            headers=o_headers,
            json={"role": "MEMBER"},
        )
        self.assertEqual(promo.status_code, 200)

        res = self.client.post(
            f"/api/v1/trips/{self.trip_id}/budget",
            headers=v_headers,
            json={"category": "FOOD", "title": "Dinner", "estimated_cost": 800, "actual_cost": 0, "split_method": "EQUAL"},
        )
        self.assertEqual(res.status_code, 201)


if __name__ == "__main__":
    unittest.main()
