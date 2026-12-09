"""
TripSync AI - Day 19: OWASP Security Headers, IDOR Authorization & Rate Limiting Tests
"""

import unittest
import uuid
from fastapi.testclient import TestClient

from backend.app.core.config import settings
from backend.app.main import app


class TestSecurityHardening(unittest.TestCase):
    """Validates OWASP Top 10 hardening controls across the FastAPI backend."""

    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def _register_user(self, name: str) -> dict:
        email = f"{name.lower().replace(' ', '_')}_{uuid.uuid4().hex[:8]}@tripsync.ai"
        res = self.client.post(
            "/api/v1/auth/register",
            json={"email": email, "password": "SecurePassword123!", "full_name": name},
        )
        self.assertEqual(res.status_code, 201)
        data = res.json()
        return {
            "id": data["user"]["id"],
            "headers": {"Authorization": f"Bearer {data['access_token']}"},
        }

    def test_01_owasp_security_headers_and_request_id(self):
        """Verifies OWASP security headers and X-Request-ID correlation on responses."""
        res = self.client.get("/api/v1/ping")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.headers.get("X-Content-Type-Options"), "nosniff")
        self.assertEqual(res.headers.get("X-Frame-Options"), "DENY")
        self.assertEqual(res.headers.get("X-XSS-Protection"), "1; mode=block")
        self.assertEqual(res.headers.get("Referrer-Policy"), "strict-origin-when-cross-origin")
        self.assertIn("default-src 'self'", res.headers.get("Content-Security-Policy", ""))
        self.assertIsNotNone(res.headers.get("X-Request-ID"))
        self.assertIsNotNone(res.headers.get("X-Process-Time-Ms"))

    def test_02_idor_object_level_authorization_audit(self):
        """Verifies an outsider cannot access or mutate any trip-scoped planning endpoint."""
        owner = self._register_user("Owner Audit")
        outsider = self._register_user("Outsider Audit")

        trip_res = self.client.post(
            "/api/v1/trips",
            json={"title": "Private Family Trip"},
            headers=owner["headers"],
        )
        self.assertEqual(trip_res.status_code, 201)
        trip_id = trip_res.json()["id"]

        # Exhaustive IDOR checks by outsider across all trip-scoped routes
        idor_checks = [
            ("GET", f"/api/v1/trips/{trip_id}", None),
            ("PUT", f"/api/v1/trips/{trip_id}", {"title": "Hijacked"}),
            ("DELETE", f"/api/v1/trips/{trip_id}", None),
            ("GET", f"/api/v1/trips/{trip_id}/preferences", None),
            ("PUT", f"/api/v1/trips/{trip_id}/preferences", {"budget_min": 0, "budget_max": 1000}),
            ("POST", f"/api/v1/trips/{trip_id}/recommendations/generate", {"strategy": "consensus"}),
            ("GET", f"/api/v1/trips/{trip_id}/recommendations", None),
            ("POST", f"/api/v1/trips/{trip_id}/votes", {"target_type": "ATTRACTION", "target_id": "abc", "vote_value": 1}),
            ("GET", f"/api/v1/trips/{trip_id}/votes", None),
            ("POST", f"/api/v1/trips/{trip_id}/budget", {"category": "Food", "title": "Steal", "estimated_cost": 100}),
            ("GET", f"/api/v1/trips/{trip_id}/budget", None),
            ("GET", f"/api/v1/trips/{trip_id}/itinerary", None),
        ]

        for method, url, body in idor_checks:
            with self.subTest(method=method, url=url):
                res = self.client.request(method, url, json=body, headers=outsider["headers"])
                self.assertEqual(res.status_code, 403, f"IDOR check failed for {method} {url}")

    def test_03_rate_limit_enforcement_on_auth(self):
        """Verifies RateLimitMiddleware returns 429 Too Many Requests when auth limit is exceeded."""
        original_limit = settings.RATE_LIMIT_AUTH_PER_MIN
        settings.RATE_LIMIT_AUTH_PER_MIN = 3
        try:
            # Use a distinct forwarded IP so we don't collide with other tests
            headers = {"X-Forwarded-For": "203.0.113.99"}
            for _ in range(3):
                r = self.client.post(
                    "/api/v1/auth/login",
                    json={"email": "nobody@tripsync.ai", "password": "wrong"},
                    headers=headers,
                )
                self.assertEqual(r.status_code, 401)

            # 4th request within window must be throttled
            blocked = self.client.post(
                "/api/v1/auth/login",
                json={"email": "nobody@tripsync.ai", "password": "wrong"},
                headers=headers,
            )
            self.assertEqual(blocked.status_code, 429)
            self.assertIn("Retry-After", blocked.headers)
        finally:
            settings.RATE_LIMIT_AUTH_PER_MIN = original_limit


if __name__ == "__main__":
    unittest.main()
