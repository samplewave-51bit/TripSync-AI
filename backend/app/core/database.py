"""
TripSync AI - Database Engine, Session Factory & Connectivity Probes
Configured for zero-cost deployment on PostgreSQL 15+ (Supabase/Render) with SQLite fallback.
"""

import time
from typing import Any, Dict, Generator
from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import declarative_base, sessionmaker, Session

from backend.app.core.config import settings
from backend.app.core.logging import logger

# Construct engine with pool parameters appropriate for dialect
is_sqlite = settings.DATABASE_URL.startswith("sqlite")

engine_kwargs: Dict[str, Any] = {
    "echo": settings.DEBUG,
}

if is_sqlite:
    engine_kwargs["connect_args"] = {"check_same_thread": False}
else:
    # Production PostgreSQL pool bounds for 512MB RAM zero-cost limits
    engine_kwargs.update({
        "pool_size": settings.DB_POOL_SIZE,
        "max_overflow": settings.DB_MAX_OVERFLOW,
        "pool_recycle": settings.DB_POOL_RECYCLE,
        "pool_timeout": settings.DB_POOL_TIMEOUT,
        "pool_pre_ping": True,  # Eliminates stale connection errors on idle Free tier
    })

engine = create_engine(settings.DATABASE_URL, **engine_kwargs)

if is_sqlite:
    @event.listens_for(engine, "connect")
    def _set_sqlite_pragmas(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.execute("PRAGMA synchronous=NORMAL")
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


@event.listens_for(engine, "before_cursor_execute")
def _before_cursor_execute(_conn, _cursor, _statement, _parameters, context, _executemany):
    context._query_start_time = time.perf_counter()


@event.listens_for(engine, "after_cursor_execute")
def _after_cursor_execute(_conn, _cursor, statement, _parameters, context, _executemany):
    start = getattr(context, "_query_start_time", None)
    if start is None:
        return
    duration_ms = (time.perf_counter() - start) * 1000.0
    from backend.app.core.observability import ObservabilityRegistry
    registry = ObservabilityRegistry.get_instance()
    registry.record_db_query(duration_ms)
    if duration_ms >= registry.SLOW_QUERY_THRESHOLD_MS:
        preview = " ".join(statement.split())[:120]
        logger.warning(f"Slow SQL query ({duration_ms:.2f}ms): {preview}")

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)

Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding isolated database session with automatic closure."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_database_health() -> Dict[str, Any]:
    """Probes database responsiveness, query execution time, and dialect."""
    t0 = time.perf_counter()
    try:
        with engine.connect() as conn:
            result = conn.execute(text("SELECT 1")).scalar()
            latency_ms = round((time.perf_counter() - t0) * 1000, 2)
            return {
                "status": "connected" if result == 1 else "unhealthy",
                "dialect": engine.dialect.name,
                "latency_ms": latency_ms,
                "is_healthy": bool(result == 1),
            }
    except Exception as e:
        latency_ms = round((time.perf_counter() - t0) * 1000, 2)
        logger.error(f"Database health probe failed: {str(e)}")
        return {
            "status": "disconnected",
            "dialect": engine.dialect.name,
            "latency_ms": latency_ms,
            "is_healthy": False,
            "error": str(e),
        }
