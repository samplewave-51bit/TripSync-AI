"""
TripSync AI - End-to-End Integration Tests for Attractions, AI Recommendations,
Collaborative Voting, Shared Budgeting & Itinerary Scheduling
"""

from datetime import date, timedelta
import unittest
import uuid
from fastapi.testclient import TestClient

from backend.app.core.database import SessionLocal
from backend.app.db.seed import seed_destinations_and_attractions
from backend.app.main import app


class TestPlanningAndAIEngine(unittest.TestCase):
    """End-to-end integration test suite for Day 13 planning endpoints."""

    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        with SessionLocal() as db:
            seed_destinations_and_attractions(db)

    def _register_user(self, name: str) -> dict:
        email = f"{name.lower().replace(' ', '_')}_{uuid.uuid4().hex[:8]}@tripsync.ai"
        res = self.client.post(
            "/api/v1/auth/register",
            json={"email": email, "password": "TestPassword123!", "full_name": name},
        )
        self.assertEqual(res.status_code, 201)
        data = res.json()
        return {
            "id": data["user"]["id"],
            "headers": {"Authorization": f"Bearer {data['access_token']}"},
        }

    def test_01_attractions_catalog_and_filters(self):
        """Validates Indian attraction catalog search, filters, and detail lookup."""
        res = self.client.get("/api/v1/attractions?state=Rajasthan&limit=10")
        self.assertEqual(res.status_code, 200)
        items = res.json()
        self.assertGreater(len(items), 0)
        self.assertTrue(all(a["state"].lower() == "rajasthan" for a in items))

        filters_res = self.client.get("/api/v1/attractions/filters")
        self.assertEqual(filters_res.status_code, 200)
        f_data = filters_res.json()
        self.assertEqual(f_data["total_attractions"], 323)
        self.assertIn("Rajasthan", f_data["states"])
        self.assertIn("Jaipur", f_data["cities"])

        detail_res = self.client.get("/api/v1/attractions/1")
        self.assertEqual(detail_res.status_code, 200)
        self.assertEqual(detail_res.json()["name"], "India Gate")

        rich_res = self.client.get("/api/v1/attractions/1/details")
        self.assertEqual(rich_res.status_code, 200)
        rich_data = rich_res.json()
        self.assertIn("summary", rich_data)
        self.assertIn("crowd_and_timing_tip", rich_data)
        self.assertIn("map_url", rich_data)

    def test_02_ai_recommendations_voting_budget_and_itinerary(self):
        """End-to-end collaborative planning workflow for a 2-person group."""
        u1 = self._register_user("Culture Traveler")
        u2 = self._register_user("Nature Traveler")

        # 1. Create trip & join
        start_d = date.today() + timedelta(days=5)
        end_d = start_d + timedelta(days=4)
        trip_res = self.client.post(
            "/api/v1/trips",
            json={"title": "Royal Rajasthan & Wildlife", "start_date": start_d.isoformat(), "end_date": end_d.isoformat()},
            headers=u1["headers"],
        )
        trip_id = trip_res.json()["id"]
        invite_code = trip_res.json()["invite_code"]
        self.client.post("/api/v1/trips/join", json={"invite_code": invite_code}, headers=u2["headers"])

        # 2. Submit preferences
        self.client.put(
            f"/api/v1/trips/{trip_id}/preferences",
            json={
                "budget_min": 500.0,
                "budget_max": 10000.0,
                "pace_preference": "MODERATE",
                "category_weights": {"culture": 0.9, "nature": 0.2, "spiritual": 0.3, "adventure": 0.1, "urban": 0.2},
            },
            headers=u1["headers"],
        )
        self.client.put(
            f"/api/v1/trips/{trip_id}/preferences",
            json={
                "budget_min": 500.0,
                "budget_max": 15000.0,
                "pace_preference": "MODERATE",
                "category_weights": {"culture": 0.3, "nature": 0.9, "spiritual": 0.1, "adventure": 0.6, "urban": 0.2},
            },
            headers=u2["headers"],
        )

        # 3. Generate AI Recommendations constrained to Rajasthan
        gen_res = self.client.post(
            f"/api/v1/trips/{trip_id}/recommendations/generate",
            json={"strategy": "consensus", "top_k": 5, "target_states": ["Rajasthan"]},
            headers=u1["headers"],
        )
        self.assertEqual(gen_res.status_code, 200)
        recs = gen_res.json()
        self.assertEqual(len(recs), 5)
        self.assertTrue(all(r["state"] == "Rajasthan" for r in recs))
        self.assertEqual([r["rank"] for r in recs], [1, 2, 3, 4, 5])
        self.assertIn("individual_scores", recs[0]["explanation_breakdown"])

        # Retrieve persisted recommendations
        get_rec_res = self.client.get(f"/api/v1/trips/{trip_id}/recommendations", headers=u2["headers"])
        self.assertEqual(get_rec_res.status_code, 200)
        self.assertEqual(len(get_rec_res.json()), 5)

        top_attr_id = recs[0]["attraction_id"]

        # 4. Collaborative Voting
        v1 = self.client.post(
            f"/api/v1/trips/{trip_id}/votes",
            json={"target_type": "ATTRACTION", "target_id": top_attr_id, "vote_value": 1},
            headers=u1["headers"],
        )
        self.assertEqual(v1.status_code, 200)
        self.assertEqual(v1.json()["net_score"], 1)

        v2 = self.client.post(
            f"/api/v1/trips/{trip_id}/votes",
            json={"target_type": "ATTRACTION", "target_id": top_attr_id, "vote_value": 1},
            headers=u2["headers"],
        )
        self.assertEqual(v2.status_code, 200)
        self.assertEqual(v2.json()["upvotes"], 2)
        self.assertEqual(v2.json()["net_score"], 2)

        # 5. Shared Budget Tracking & Splitting
        b1 = self.client.post(
            f"/api/v1/trips/{trip_id}/budget",
            json={"category": "Accommodation", "title": "Jaipur Heritage Haveli", "estimated_cost": 8000.0, "actual_cost": 7600.0},
            headers=u1["headers"],
        )
        self.assertEqual(b1.status_code, 201)
        b2 = self.client.post(
            f"/api/v1/trips/{trip_id}/budget",
            json={"category": "Transport", "title": "Intercity Cab", "estimated_cost": 4000.0, "actual_cost": 4000.0},
            headers=u2["headers"],
        )
        self.assertEqual(b2.status_code, 201)

        budget_res = self.client.get(f"/api/v1/trips/{trip_id}/budget", headers=u1["headers"])
        self.assertEqual(budget_res.status_code, 200)
        b_summary = budget_res.json()
        self.assertEqual(b_summary["member_count"], 2)
        self.assertEqual(b_summary["total_estimated"], 12000.0)
        self.assertEqual(b_summary["per_person_estimated"], 6000.0)
        self.assertEqual(b_summary["per_person_actual"], 5800.0)

        # 6. Day-by-Day Itinerary Scheduling
        it_res = self.client.post(
            f"/api/v1/trips/{trip_id}/itinerary/items",
            json={
                "day_number": 1,
                "attraction_id": top_attr_id,
                "start_time": "09:30",
                "end_time": "12:00",
                "sort_order": 1,
                "notes": "Book tickets online to skip queue",
            },
            headers=u1["headers"],
        )
        self.assertEqual(it_res.status_code, 201)
        item_id = it_res.json()["id"]
        self.assertEqual(it_res.json()["attraction"]["id"], top_attr_id)

        get_it_res = self.client.get(f"/api/v1/trips/{trip_id}/itinerary", headers=u2["headers"])
        self.assertEqual(get_it_res.status_code, 200)
        days = get_it_res.json()
        self.assertEqual(len(days), 1)
        self.assertEqual(days[0]["day_number"], 1)
        self.assertEqual(len(days[0]["items"]), 1)

        # Delete itinerary item & budget item
        del_it = self.client.delete(f"/api/v1/trips/{trip_id}/itinerary/items/{item_id}", headers=u1["headers"])
        self.assertEqual(del_it.status_code, 204)
        del_b = self.client.delete(f"/api/v1/trips/{trip_id}/budget/{b1.json()['id']}", headers=u1["headers"])
        self.assertEqual(del_b.status_code, 204)

    def test_03_auto_generate_multi_day_trip_plan(self):
        """Validates auto-generating and saving a 3-day trip plan around a chosen location."""
        u1 = self._register_user("Auto Planner")
        trip_res = self.client.post(
            "/api/v1/trips",
            json={"title": "3-Day Delhi Auto Plan"},
            headers=u1["headers"],
        )
        trip_id = trip_res.json()["id"]

        # Preview 3-day plan anchored at place_id=1 (India Gate, Delhi)
        plan_res = self.client.post(
            f"/api/v1/trips/{trip_id}/itinerary/auto-plan",
            json={"anchor_place_id": 1, "num_days": 3, "radius_km": 100.0, "save_to_itinerary": True},
            headers=u1["headers"],
        )
        self.assertEqual(plan_res.status_code, 200)
        plan = plan_res.json()
        self.assertEqual(plan["anchor_name"], "India Gate")
        self.assertEqual(plan["num_days"], 3)
        self.assertEqual(len(plan["days"]), 3)
        self.assertGreaterEqual(plan["total_stops"], 3)
        self.assertTrue(plan["saved_to_itinerary"])
        self.assertIn(1, [s["place_id"] for s in plan["days"][0]["stops"]])

        # Verify persisted into saved itinerary
        it_res = self.client.get(f"/api/v1/trips/{trip_id}/itinerary", headers=u1["headers"])
        self.assertEqual(it_res.status_code, 200)
        self.assertEqual(len(it_res.json()), 3)

        # Edit an itinerary stop's time and notes
        first_item_id = it_res.json()[0]["items"][0]["id"]
        edit_res = self.client.put(
            f"/api/v1/trips/{trip_id}/itinerary/items/{first_item_id}",
            json={"day_number": 2, "start_time": "10:15", "end_time": "12:15", "notes": "Updated timing"},
            headers=u1["headers"],
        )
        self.assertEqual(edit_res.status_code, 200)
        self.assertEqual(edit_res.json()["start_time"], "10:15")
        self.assertEqual(edit_res.json()["notes"], "Updated timing")


if __name__ == "__main__":
    unittest.main()
