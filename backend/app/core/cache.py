"""
TripSync AI - Bounded Thread-Safe In-Memory TTL Cache
Zero-cost response caching for read-heavy Indian tourism catalog endpoints.
"""

from collections import OrderedDict
import threading
import time
from typing import Any, Dict, Optional, Tuple


class TTLCache:
    """Thread-safe bounded LRU+TTL cache with hit/miss telemetry."""

    def __init__(self, maxsize: int = 256, default_ttl_seconds: int = 300):
        self._lock = threading.Lock()
        self.maxsize = maxsize
        self.default_ttl_seconds = default_ttl_seconds
        self._store: OrderedDict[str, Tuple[float, Any]] = OrderedDict()
        self.hits = 0
        self.misses = 0

    def get(self, key: str) -> Optional[Any]:
        now = time.monotonic()
        with self._lock:
            entry = self._store.get(key)
            if entry is None:
                self.misses += 1
                return None
            expires_at, value = entry
            if now >= expires_at:
                del self._store[key]
                self.misses += 1
                return None
            self._store.move_to_end(key)
            self.hits += 1
            return value

    def set(self, key: str, value: Any, ttl_seconds: Optional[int] = None) -> None:
        ttl = self.default_ttl_seconds if ttl_seconds is None else ttl_seconds
        expires_at = time.monotonic() + ttl
        with self._lock:
            if key in self._store:
                self._store.move_to_end(key)
            self._store[key] = (expires_at, value)
            while len(self._store) > self.maxsize:
                self._store.popitem(last=False)

    def clear(self) -> None:
        with self._lock:
            self._store.clear()

    def stats(self) -> Dict[str, Any]:
        with self._lock:
            total = self.hits + self.misses
            hit_rate = round((self.hits / total) * 100.0, 2) if total > 0 else 0.0
            return {
                "hits": self.hits,
                "misses": self.misses,
                "hit_rate_pct": hit_rate,
                "entries": len(self._store),
                "maxsize": self.maxsize,
            }


# Shared singleton cache for read-only Indian attraction catalog endpoints
catalog_cache = TTLCache(maxsize=256, default_ttl_seconds=300)
