"""
TripSync AI - Production Security, Rate-Limiting & Observability Middleware
Zero-cost in-memory implementations designed for Render Free Tier (512 MB RAM).
"""

from collections import defaultdict, deque
import threading
import time
import uuid
from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from backend.app.core.config import settings
from backend.app.core.logging import logger
from backend.app.core.observability import ObservabilityRegistry


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Injects OWASP-recommended HTTP security headers on all responses."""

    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"

        if not request.url.path.endswith(("/docs", "/redoc", "/openapi.json")):
            response.headers["Content-Security-Policy"] = "default-src 'self'"

        if settings.ENVIRONMENT == "production":
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"

        return response


class RequestIDMiddleware(BaseHTTPMiddleware):
    """Attaches a unique X-Request-ID correlation header and measures request latency."""

    async def dispatch(self, request: Request, call_next):
        request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        request.state.request_id = request_id
        t0 = time.perf_counter()

        response = await call_next(request)

        duration_ms = round((time.perf_counter() - t0) * 1000, 2)
        ObservabilityRegistry.get_instance().record_http_request(response.status_code, duration_ms)
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Process-Time-Ms"] = str(duration_ms)
        return response


class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    Thread-safe sliding-window in-memory rate limiter.
    Protects /api/v1/auth/* against brute-force attacks and /api/v1/* against abuse.
    """

    def __init__(self, app, window_seconds: int = 60):
        super().__init__(app)
        self.window_seconds = window_seconds
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def reset(self):
        """Clears all rate limit counters (useful in test suites)."""
        with self._lock:
            self._buckets.clear()

    def _get_client_ip(self, request: Request) -> str:
        forwarded = request.headers.get("X-Forwarded-For")
        if forwarded:
            return forwarded.split(",")[0].strip()
        return request.client.host if request.client else "unknown"

    async def dispatch(self, request: Request, call_next):
        if not settings.RATE_LIMIT_ENABLED:
            return await call_next(request)

        path = request.url.path
        if path in ("/", "/api/v1/health", "/api/v1/ping", "/api/v1/ready"):
            return await call_next(request)

        is_auth_route = path.startswith(f"{settings.API_V1_STR}/auth")
        limit = settings.RATE_LIMIT_AUTH_PER_MIN if is_auth_route else settings.RATE_LIMIT_API_PER_MIN
        bucket_key = f"{'auth' if is_auth_route else 'api'}:{self._get_client_ip(request)}"

        now = time.time()
        cutoff = now - self.window_seconds

        with self._lock:
            q = self._buckets[bucket_key]
            while q and q[0] <= cutoff:
                q.popleft()

            if len(q) >= limit:
                retry_after = max(1, int(self.window_seconds - (now - q[0])))
                logger.warning(f"Rate limit exceeded for {bucket_key} on {path}")
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Too many requests. Please slow down and try again shortly."},
                    headers={"Retry-After": str(retry_after)},
                )

            q.append(now)

            # Bounded memory guard: prune empty or stale buckets if map grows large
            if len(self._buckets) > 5000:
                stale = [k for k, v in self._buckets.items() if not v or v[-1] <= cutoff]
                for k in stale:
                    del self._buckets[k]

        return await call_next(request)
