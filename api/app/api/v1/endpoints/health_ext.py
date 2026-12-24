"""Extended health endpoint — checks DB + active cache backend (Redis or memory)."""

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from app.core.cache import get_cache_backend

router = APIRouter()


@router.get("/health-ext")
async def extended_health():
    """Extended health: verifies DB and active cache backend."""
    results: dict = {"db": "unknown", "cache": "unknown", "redis": "offline"}

    # DB check
    try:
        import sqlalchemy
        from app.db.session import get_engine

        async with get_engine().connect() as conn:
            await conn.execute(sqlalchemy.text("SELECT 1"))
        results["db"] = "ok"
    except Exception as e:
        results["db"] = f"error: {e}"

    # Cache backend check (Redis if reachable, else in-memory L1 fallback)
    backend = await get_cache_backend()
    results["cache"] = backend
    results["redis"] = "ok" if backend == "redis" else "fallback_memory"

    all_ok = results["db"] == "ok"
    return JSONResponse(
        status_code=200 if all_ok else 503,
        content={"status": "ok" if all_ok else "degraded", **results},
    )
