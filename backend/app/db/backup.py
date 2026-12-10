"""
TripSync AI - Database Backup, Checksum Verification & Integrity Diagnostic Utility
Supports portable, zero-cost JSON snapshot backups across both SQLite and PostgreSQL 15+.
"""

from datetime import date, datetime
import hashlib
import json
from pathlib import Path
from typing import Any, Dict
from sqlalchemy import inspect, text
from sqlalchemy.orm import Session

from backend.app.core.database import SessionLocal, engine
from backend.app.models import (
    Attraction,
    BudgetItem,
    Destination,
    ItineraryDay,
    ItineraryItem,
    Preference,
    Recommendation,
    Trip,
    TripMember,
    User,
    Vote,
)


def _serialize_value(val: Any) -> Any:
    if isinstance(val, (datetime, date)):
        return val.isoformat()
    return val


def _dump_model(db: Session, model_cls) -> list[dict[str, Any]]:
    rows = db.query(model_cls).all()
    cols = [c.name for c in model_cls.__table__.columns]
    return [{col: _serialize_value(getattr(row, col)) for col in cols} for row in rows]


def create_json_backup(db: Session, output_path: Path) -> Dict[str, Any]:
    """
    Exports all relational tables into a deterministic JSON snapshot with SHA-256 integrity hash.
    """
    tables_map = {
        "users": User,
        "destinations": Destination,
        "attractions": Attraction,
        "trips": Trip,
        "trip_members": TripMember,
        "preferences": Preference,
        "recommendations": Recommendation,
        "votes": Vote,
        "budget_items": BudgetItem,
        "itinerary_days": ItineraryDay,
        "itinerary_items": ItineraryItem,
    }

    data_payload = {name: _dump_model(db, cls) for name, cls in tables_map.items()}
    canonical_bytes = json.dumps(data_payload, sort_keys=True).encode("utf-8")
    sha256_hash = hashlib.sha256(canonical_bytes).hexdigest()

    snapshot = {
        "metadata": {
            "generated_at_utc": datetime.utcnow().isoformat(),
            "dialect": db.bind.dialect.name if db.bind else "unknown",
            "sha256": sha256_hash,
            "row_counts": {k: len(v) for k, v in data_payload.items()},
        },
        "data": data_payload,
    }

    output_path.parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(snapshot, f, indent=2)

    return snapshot["metadata"]


def verify_backup_integrity(backup_path: Path) -> bool:
    """Re-computes SHA-256 over the backup payload to verify zero corruption or tampering."""
    with open(backup_path, "r", encoding="utf-8") as f:
        snapshot = json.load(f)
    expected = snapshot["metadata"]["sha256"]
    actual = hashlib.sha256(
        json.dumps(snapshot["data"], sort_keys=True).encode("utf-8")
    ).hexdigest()
    return expected == actual


def verify_database_integrity(db: Session) -> Dict[str, Any]:
    """Inspects schema tables, composite indexes, and attraction catalog completeness."""
    bind = db.get_bind()
    inspector = inspect(bind)
    tables = inspector.get_table_names()

    indexes_by_table = {}
    for tbl in ["attractions", "trip_members", "recommendations", "budget_items", "itinerary_days"]:
        if tbl in tables:
            indexes_by_table[tbl] = [idx["name"] for idx in inspector.get_indexes(tbl)]

    attr_count = db.query(Attraction).count()
    dest_count = db.query(Destination).count()

    # Check SQLite PRAGMA integrity_check when running on SQLite
    integrity_ok = True
    if bind.dialect.name == "sqlite":
        res = db.execute(text("PRAGMA integrity_check")).scalar()
        integrity_ok = (res == "ok")

    return {
        "dialect": bind.dialect.name,
        "table_count": len(tables),
        "integrity_ok": integrity_ok,
        "attractions_count": attr_count,
        "destinations_count": dest_count,
        "indexes": indexes_by_table,
    }


if __name__ == "__main__":
    ts = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
    out = Path("backend/backups") / f"tripsync_backup_{ts}.json"
    with SessionLocal() as session:
        meta = create_json_backup(session, out)
        diag = verify_database_integrity(session)
        print("Backup created:", out, "SHA256:", meta["sha256"])
        print("Database integrity:", diag)
