"""
PGConnect API — High-Speed Hybrid Cache Utility (Redis + In-Memory L1 Fallback).

- Uses Redis when reachable (shared across workers, persisted).
- Uses an ultra-fast in-memory TTL store as fallback when Redis is offline locally,
  with a 30s circuit-breaker cooldown so requests NEVER stall on TCP timeouts.
- Uses non-blocking Redis SCAN for pattern invalidation.
"""

import fnmatch
import json
import time
from typing import Any

import redis.asyncio as aioredis
import structlog

from app.core.config import get_settings

logger = structlog.get_logger(__name__)

_redis_client: aioredis.Redis | None = None
_redis_retry_after: float = 0.0
_REDIS_RETRY_COOLDOWN_SECONDS = 30.0

# In-memory L1 TTL fallback: key -> (expire_monotonic_ts, serialized_json)
_memory_cache: dict[str, tuple[float, str]] = {}
_MEMORY_MAX_KEYS = 2048


def _get_redis_client() -> aioredis.Redis:
    global _redis_client
    if _redis_client is None:
        settings = get_settings()
        _redis_client = aioredis.from_url(
            settings.redis_url,
            encoding="utf-8",
            decode_responses=True,
            socket_connect_timeout=0.5,
            socket_timeout=0.5,
        )
    return _redis_client


def _is_redis_circuit_open() -> bool:
    return time.monotonic() < _redis_retry_after


def _trip_redis_circuit(error: Exception) -> None:
    global _redis_retry_after
    was_open = _is_redis_circuit_open()
    _redis_retry_after = time.monotonic() + _REDIS_RETRY_COOLDOWN_SECONDS
    if not was_open:
        logger.info(
            "cache_using_memory_fallback",
            retry_in_s=_REDIS_RETRY_COOLDOWN_SECONDS,
            reason=str(error),
        )


def _memory_prune() -> None:
    now = time.monotonic()
    expired = [k for k, (exp, _) in _memory_cache.items() if exp <= now]
    for k in expired:
        _memory_cache.pop(k, None)
    if len(_memory_cache) > _MEMORY_MAX_KEYS:
        # Drop oldest-expiring entries first
        oldest = sorted(_memory_cache.items(), key=lambda item: item[1][0])[
            : len(_memory_cache) - _MEMORY_MAX_KEYS
        ]
        for k, _ in oldest:
            _memory_cache.pop(k, None)


def _memory_get(key: str) -> Any | None:
    entry = _memory_cache.get(key)
    if not entry:
        return None
    exp, raw = entry
    if time.monotonic() >= exp:
        _memory_cache.pop(key, None)
        return None
    return json.loads(raw)


def _memory_set(key: str, serialized: str, ttl_seconds: int) -> None:
    if len(_memory_cache) >= _MEMORY_MAX_KEYS:
        _memory_prune()
    _memory_cache[key] = (time.monotonic() + ttl_seconds, serialized)


def _memory_invalidate(pattern: str) -> None:
    if "*" not in pattern and "?" not in pattern:
        _memory_cache.pop(pattern, None)
        return
    to_delete = [k for k in _memory_cache if fnmatch.fnmatchcase(k, pattern)]
    for k in to_delete:
        _memory_cache.pop(k, None)


async def get_cache_backend() -> str:
    """Returns 'redis' if Redis is live, otherwise 'memory'."""
    if not _is_redis_circuit_open():
        try:
            r = _get_redis_client()
            await r.ping()
            return "redis"
        except Exception as e:
            _trip_redis_circuit(e)
    return "memory"


async def cache_get(key: str) -> Any | None:
    """Retrieve and deserialize JSON value from Redis (or fast in-memory L1 fallback)."""
    if not _is_redis_circuit_open():
        try:
            r = _get_redis_client()
            data = await r.get(key)
            if data is not None:
                return json.loads(data)
            return None
        except Exception as e:
            _trip_redis_circuit(e)

    return _memory_get(key)


async def cache_set(key: str, value: Any, ttl_seconds: int = 60) -> None:
    """Serialize and store JSON value into Redis (or in-memory L1 fallback) with TTL."""
    serialized = json.dumps(value, default=str)
    if not _is_redis_circuit_open():
        try:
            r = _get_redis_client()
            await r.setex(key, ttl_seconds, serialized)
            return
        except Exception as e:
            _trip_redis_circuit(e)

    _memory_set(key, serialized, ttl_seconds)


async def cache_delete(*keys: str) -> None:
    """Delete one or more exact keys from Redis (or in-memory L1 fallback)."""
    if not keys:
        return
    if not _is_redis_circuit_open():
        try:
            r = _get_redis_client()
            await r.delete(*keys)
            return
        except Exception as e:
            _trip_redis_circuit(e)

    for k in keys:
        _memory_cache.pop(k, None)


async def cache_invalidate(pattern: str) -> None:
    """Delete keys matching glob pattern using non-blocking SCAN (or fnmatch fallback)."""
    if not _is_redis_circuit_open():
        try:
            r = _get_redis_client()
            cursor = 0
            while True:
                cursor, keys = await r.scan(cursor=cursor, match=pattern, count=200)
                if keys:
                    await r.delete(*keys)
                if cursor == 0:
                    break
            return
        except Exception as e:
            _trip_redis_circuit(e)

    _memory_invalidate(pattern)
