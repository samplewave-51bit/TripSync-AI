"""
TripSync AI - Day 31: Full End-to-End Multi-User Trip Journey Integration Test
Validates Auth -> Create Trip -> Join -> Preferences -> ML Consensus -> Voting ->
Radius-Bounded Auto-Plan -> Budget -> Export -> Health/Metrics.
"""

from datetime import date, timedelta
import unittest
import uuid
from fastapi.testclient import TestClient

from backend.app.core.config import settings
from backend.app.core.database import SessionLocal
from backend.app.db.seed import seed_destinations_and_attractions
from backend.app.main import app


class TestEndToEndJourney(unittest.TestCase):
    """End-to-end Gate 4 regression test covering the full collaborative planning lifecycle."""

    @classmethod
    def setUpClass(cls):
        cls._orig_rl = settings.RATE_LIMIT_ENABLED
        settings.RATE_LIMIT_ENABLED = False
        cls.client = TestClient(app)
        with SessionLocal() as db:
            seed_destinations_and_attractions(db)

    @classmethod
    def tearDownClass(cls):
        settings.RATE_LIMIT_ENABLED = cls._orig_rl

    def _register(self, name: str) -> dict:
        email = f"e2e_{uuid.uuid4().hex[:8]}@example.com"
        res = self.client.post(
            "/api/v1/auth/register",
            json={"email": email, "password": "Password123!", "full_name": name},
        )
        self.assertEqual(res.status_code, 201)
        token = res.json()["access_token"]
        return {"Authorization": f"Bearer {token}"}

    def test_complete_collaborative_trip_lifecycle(self):
        # 1. Register two travelers
        h_owner = self._register("Aarav")
        h_friend = self._register("Meera")

        # 2. Owner creates a trip with valid future dates
        start_d = date.today() + timedelta(days=10)
        end_d = start_d + timedelta(days=4)
        trip_res = self.client.post(
            "/api/v1/trips",
            headers=h_owner,
            json={
                "title": "Bengaluru Weekend E2E",
                "description": "Tech & Heritage tour",
                "start_date": start_d.isoformat(),
                "end_date": end_d.isoformat(),
            },
        )
        self.assertEqual(trip_res.status_code, 201)
        trip_id = trip_res.json()["id"]
        invite_code = trip_res.json()["invite_code"]

        # 3. Friend joins via invite code
        join_res = self.client.post(
            "/api/v1/trips/join",
            headers=h_friend,
            json={"invite_code": invite_code},
        )
        self.assertEqual(join_res.status_code, 200)

        # 4. Both submit preferences
        for h, pace in [(h_owner, "MODERATE"), (h_friend, "FAST")]:
            pref_res = self.client.put(
                f"/api/v1/trips/{trip_id}/preferences",
                headers=h,
                json={
                    "budget_min": 3000,
                    "budget_max": 12000,
                    "pace": pace,
                    "category_weights": {
                        "culture": 0.3,
                        "nature": 0.3,
                        "spiritual": 0.1,
                        "adventure": 0.15,
                        "urban": 0.15,
                    },
                },
            )
            self.assertEqual(pref_res.status_code, 200)

        # 5. Generate ML group consensus recommendations
        rec_res = self.client.post(
            f"/api/v1/trips/{trip_id}/recommendations/generate",
            headers=h_owner,
            json={"strategy": "consensus", "top_k": 5},
        )
        self.assertEqual(rec_res.status_code, 200)
        recs = rec_res.json()
        self.assertEqual(len(recs), 5)

        # 6. Friend casts an upvote on top recommendation
        vote_res = self.client.post(
            f"/api/v1/trips/{trip_id}/votes",
            headers=h_friend,
            json={"target_type": "ATTRACTION", "target_id": recs[0]["attraction_id"], "vote_value": 1},
        )
        self.assertEqual(vote_res.status_code, 200)
        self.assertEqual(vote_res.json()["net_score"], 1)

        # 7. Auto-plan 4-day Bengaluru itinerary with strict 50 km radius
        plan_res = self.client.post(
            f"/api/v1/trips/{trip_id}/itinerary/auto-plan",
            headers=h_owner,
            json={
                "target_city": "Bengaluru",
                "num_days": 4,
                "radius_km": 50,
                "strategy": "consensus",
                "save_to_itinerary": True,
            },
        )
        self.assertEqual(plan_res.status_code, 200)
        plan = plan_res.json()
        self.assertEqual(plan["anchor_city"], "Bengaluru")
        for day in plan["days"]:
            for stop in day["stops"]:
                self.assertLessEqual(stop["distance_from_anchor_km"], 50.0)

        # 8. Add shared budget item and verify per-person split (2 members)
        b_res = self.client.post(
            f"/api/v1/trips/{trip_id}/budget",
            headers=h_owner,
            json={
                "category": "Accommodation",
                "title": "Indiranagar Stay",
                "estimated_cost": 6000,
                "actual_cost": 6000,
                "split_method": "EQUAL",
            },
        )
        self.assertEqual(b_res.status_code, 201)
        summary = self.client.get(f"/api/v1/trips/{trip_id}/budget", headers=h_friend).json()
        self.assertEqual(summary["member_count"], 2)
        self.assertEqual(summary["per_person_estimated"], 3000.0)

        # 9. Export full trip JSON
        exp = self.client.get(f"/api/v1/trips/{trip_id}/export", headers=h_friend)
        self.assertEqual(exp.status_code, 200)
        exp_data = exp.json()
        self.assertEqual(exp_data["trip"]["title"], "Bengaluru Weekend E2E")
        self.assertEqual(len(exp_data["members"]), 2)
        self.assertGreaterEqual(len(exp_data["itinerary"]), 1)

        # 10. Verify system health & metrics reflect healthy operation
        health = self.client.get("/api/v1/health").json()
        self.assertEqual(health["status"], "healthy")
        metrics = self.client.get("/api/v1/metrics").json()
        self.assertGreaterEqual(metrics["ml_observability"]["total_inferences"], 1)


if __name__ == "__main__":
    unittest.main()
