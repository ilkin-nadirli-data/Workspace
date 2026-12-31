"""
Lightweight, thread-safe in-memory TTL cache for read-heavy public endpoints.
Automatically invalidated whenever skills, events, or demo rows mutate.
"""

import threading
import time
from typing import Any, Dict, Optional, Tuple

DEFAULT_CACHE_TTL_SECONDS = 45.0
MAX_CACHE_ENTRIES = 256


class TTLCache:
    def __init__(self, default_ttl: float = DEFAULT_CACHE_TTL_SECONDS):
        self._default_ttl = default_ttl
        self._store: Dict[str, Tuple[float, Any]] = {}
        self._lock = threading.RLock()

    def get(self, key: str) -> Optional[Any]:
        now = time.monotonic()
        with self._lock:
            entry = self._store.get(key)
            if entry is None:
                return None
            expires_at, value = entry
            if now >= expires_at:
                self._store.pop(key, None)
                return None
            return value

    def set(self, key: str, value: Any, ttl: Optional[float] = None) -> None:
        effective_ttl = self._default_ttl if ttl is None else ttl
        expires_at = time.monotonic() + effective_ttl
        with self._lock:
            if len(self._store) >= MAX_CACHE_ENTRIES and key not in self._store:
                self._evict_expired_or_oldest(now=time.monotonic())
            self._store[key] = (expires_at, value)

    def invalidate_prefix(self, *prefixes: str) -> None:
        if not prefixes:
            return
        with self._lock:
            keys_to_delete = [
                k for k in self._store if any(k.startswith(p) for p in prefixes)
            ]
            for k in keys_to_delete:
                self._store.pop(k, None)

    def clear(self) -> None:
        with self._lock:
            self._store.clear()

    def _evict_expired_or_oldest(self, now: float) -> None:
        expired = [k for k, (exp, _) in self._store.items() if now >= exp]
        for k in expired:
            self._store.pop(k, None)
        if len(self._store) >= MAX_CACHE_ENTRIES and self._store:
            oldest_key = min(self._store, key=lambda k: self._store[k][0])
            self._store.pop(oldest_key, None)


public_cache = TTLCache(default_ttl=DEFAULT_CACHE_TTL_SECONDS)


def invalidate_skills_cache() -> None:
    public_cache.invalidate_prefix("skills:", "public_stats")


def invalidate_events_cache() -> None:
    public_cache.invalidate_prefix("events:", "public_stats")


def invalidate_all_public_cache() -> None:
    public_cache.clear()
