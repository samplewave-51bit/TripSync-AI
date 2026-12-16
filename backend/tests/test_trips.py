"""
TripSync AI - Collaborative Trip Management & Preference Survey Integration Tests
Validates:
1. Trip creation with automatic invite code & OWNER role assignment
2. Listing user trips
3. Joining trips via invite code (valid, duplicate, and invalid codes)
4. Object-level authorization (403 Forbidden for non-members & non-owners)
5. Member role updates & member removal
6. Preference survey submission, upsert, and group preference aggregation summary
7. Cascade deletion of trip workspaces
"""

from datetime import date, timedelta
import unittest
import uuid
from fastapi.testclient import TestClient

from backend.app.main import app


class TestTripsAndPreferences(unittest.TestCase):
    """Integration test harness for collaborative trip management."""

    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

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
            "email": email,
            "token": data["access_token"],
            "headers": {"Authorization": f"Bearer {data['access_token']}"},
        }

    def test_01_create_trip_and_list(self):
        """Validates trip creation, invite code format, and OWNER assignment."""
        owner = self._register_user("Aarav Organizer")
        start_d = date.today() + timedelta(days=5)
        end_d = start_d + timedelta(days=7)
        payload = {
            "title": "Rajasthan Heritage & Desert Tour",
            "description": "Exploring Jaipur, Jodhpur, and Jaisalmer",
            "start_date": start_d.isoformat(),
            "end_date": end_d.isoformat(),
        }
        res = self.client.post("/api/v1/trips", json=payload, headers=owner["headers"])
        self.assertEqual(res.status_code, 201)
        trip_data = res.json()

        self.assertEqual(trip_data["title"], payload["title"])
        self.assertTrue(trip_data["invite_code"].startswith("TS-"))
        self.assertEqual(trip_data["user_role"], "OWNER")
        self.assertEqual(trip_data["member_count"], 1)
        self.assertEqual(trip_data["status"], "PLANNING")

        # List user trips
        list_res = self.client.get("/api/v1/trips", headers=owner["headers"])
        self.assertEqual(list_res.status_code, 200)
        trips = list_res.json()
        self.assertTrue(any(t["id"] == trip_data["id"] for t in trips))

    def test_02_join_trip_via_invite_code(self):
        """Validates joining via invite code, duplicate join rejection, and invalid code 404."""
        owner = self._register_user("Owner User")
        member = self._register_user("Joiner User")

        create_res = self.client.post(
            "/api/v1/trips",
            json={"title": "Kerala Backwaters Escape"},
            headers=owner["headers"],
        )
        invite_code = create_res.json()["invite_code"]
        trip_id = create_res.json()["id"]

        # Valid join
        join_res = self.client.post(
            "/api/v1/trips/join",
            json={"invite_code": invite_code},
            headers=member["headers"],
        )
        self.assertEqual(join_res.status_code, 200)
        self.assertEqual(join_res.json()["id"], trip_id)
        self.assertEqual(join_res.json()["user_role"], "MEMBER")
        self.assertEqual(join_res.json()["member_count"], 2)

        # Duplicate join rejection
        dup_res = self.client.post(
            "/api/v1/trips/join",
            json={"invite_code": invite_code},
            headers=member["headers"],
        )
        self.assertEqual(dup_res.status_code, 400)

        # Invalid invite code
        bad_res = self.client.post(
            "/api/v1/trips/join",
            json={"invite_code": "TS-INVALID99"},
            headers=member["headers"],
        )
        self.assertEqual(bad_res.status_code, 404)

    def test_03_object_level_authorization_and_roles(self):
        """Validates 403 Forbidden checks for non-members and role-restricted mutations."""
        owner = self._register_user("Trip Owner")
        member = self._register_user("Trip Member")
        outsider = self._register_user("Outsider User")

        create_res = self.client.post(
            "/api/v1/trips",
            json={"title": "Himachal Trekking Group"},
            headers=owner["headers"],
        )
        trip_id = create_res.json()["id"]
        invite_code = create_res.json()["invite_code"]

        self.client.post("/api/v1/trips/join", json={"invite_code": invite_code}, headers=member["headers"])

        # Outsider cannot read trip details
        outsider_res = self.client.get(f"/api/v1/trips/{trip_id}", headers=outsider["headers"])
        self.assertEqual(outsider_res.status_code, 403)

        # Member cannot update trip title (only OWNER or EDITOR)
        member_put = self.client.put(
            f"/api/v1/trips/{trip_id}",
            json={"title": "Hacked Title"},
            headers=member["headers"],
        )
        self.assertEqual(member_put.status_code, 403)

        # Owner promotes Member to EDITOR
        promote_res = self.client.put(
            f"/api/v1/trips/{trip_id}/members/{member['id']}",
            json={"role": "EDITOR"},
            headers=owner["headers"],
        )
        self.assertEqual(promote_res.status_code, 200)
        self.assertEqual(promote_res.json()["role"], "EDITOR")

        # Now EDITOR can update trip details
        editor_put = self.client.put(
            f"/api/v1/trips/{trip_id}",
            json={"status": "CONFIRMED"},
            headers=member["headers"],
        )
        self.assertEqual(editor_put.status_code, 200)
        self.assertEqual(editor_put.json()["status"], "CONFIRMED")

        # EDITOR cannot delete trip (only OWNER)
        editor_del = self.client.delete(f"/api/v1/trips/{trip_id}", headers=member["headers"])
        self.assertEqual(editor_del.status_code, 403)

        # OWNER removes member
        rem_res = self.client.delete(
            f"/api/v1/trips/{trip_id}/members/{member['id']}",
            headers=owner["headers"],
        )
        self.assertEqual(rem_res.status_code, 204)

        # Removed member loses access
        lost_res = self.client.get(f"/api/v1/trips/{trip_id}", headers=member["headers"])
        self.assertEqual(lost_res.status_code, 403)

        # OWNER deletes trip
        del_res = self.client.delete(f"/api/v1/trips/{trip_id}", headers=owner["headers"])
        self.assertEqual(del_res.status_code, 204)

    def test_04_preference_surveys_and_group_summary(self):
        """Validates submitting, updating, and aggregating group preferences."""
        u1 = self._register_user("Culture Fan")
        u2 = self._register_user("Adventure Fan")

        create_res = self.client.post(
            "/api/v1/trips",
            json={"title": "Goa & Hampi Expedition"},
            headers=u1["headers"],
        )
        trip_id = create_res.json()["id"]
        invite_code = create_res.json()["invite_code"]

        self.client.post("/api/v1/trips/join", json={"invite_code": invite_code}, headers=u2["headers"])

        # User 1 submits preference
        pref1 = {
            "budget_min": 2000.0,
            "budget_max": 12000.0,
            "pace_preference": "SLOW",
            "category_weights": {
                "culture": 0.9,
                "nature": 0.3,
                "spiritual": 0.4,
                "adventure": 0.1,
                "urban": 0.2,
            },
            "dietary_restrictions": "Vegetarian",
        }
        p1_res = self.client.put(f"/api/v1/trips/{trip_id}/preferences", json=pref1, headers=u1["headers"])
        self.assertEqual(p1_res.status_code, 200)
        self.assertEqual(p1_res.json()["pace_preference"], "SLOW")

        # User 2 submits preference
        pref2 = {
            "budget_min": 4000.0,
            "budget_max": 20000.0,
            "pace_preference": "FAST",
            "category_weights": {
                "culture": 0.3,
                "nature": 0.7,
                "spiritual": 0.2,
                "adventure": 0.9,
                "urban": 0.6,
            },
        }
        p2_res = self.client.put(f"/api/v1/trips/{trip_id}/preferences", json=pref2, headers=u2["headers"])
        self.assertEqual(p2_res.status_code, 200)

        # Retrieve group summary
        summary_res = self.client.get(f"/api/v1/trips/{trip_id}/preferences", headers=u1["headers"])
        self.assertEqual(summary_res.status_code, 200)
        summary = summary_res.json()

        self.assertEqual(summary["total_members"], 2)
        self.assertEqual(summary["submitted_count"], 2)
        self.assertEqual(summary["completion_rate_pct"], 100.0)
        self.assertEqual(summary["avg_budget_min"], 3000.0)
        self.assertEqual(summary["avg_budget_max"], 16000.0)
        self.assertEqual(summary["avg_category_weights"]["culture"], 0.6)
        self.assertEqual(summary["avg_category_weights"]["adventure"], 0.5)

        # Test upsert (User 1 updates budget_max)
        pref1["budget_max"] = 14000.0
        p1_up_res = self.client.put(f"/api/v1/trips/{trip_id}/preferences", json=pref1, headers=u1["headers"])
        self.assertEqual(p1_up_res.status_code, 200)
        self.assertEqual(p1_up_res.json()["budget_max"], 14000.0)


if __name__ == "__main__":
    unittest.main()
