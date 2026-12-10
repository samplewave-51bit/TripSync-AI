"""
TripSync AI - Day 20: Database Indexing, Query Plan & Backup Verification Tests
"""

from pathlib import Path
import tempfile
import unittest
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

from backend.app.db.backup import (
    create_json_backup,
    verify_backup_integrity,
    verify_database_integrity,
)
from backend.app.db.seed import seed_destinations_and_attractions
from backend.app.models.base import Base


class TestDatabaseOptimizationAndBackup(unittest.TestCase):
    """Validates composite indexes, SQLite query plans, and JSON backup integrity."""

    @classmethod
    def setUpClass(cls):
        cls.engine = create_engine("sqlite:///:memory:", echo=False)
        cls.SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=cls.engine)
        Base.metadata.create_all(bind=cls.engine)
        with cls.SessionLocal() as db:
            seed_destinations_and_attractions(db)

    def test_01_composite_indexes_created_and_integrity(self):
        """Verifies all composite performance indexes exist on key tables."""
        with self.SessionLocal() as db:
            diag = verify_database_integrity(db)
            self.assertTrue(diag["integrity_ok"])
            self.assertEqual(diag["attractions_count"], 323)
            self.assertIn("ix_attractions_state_rating", diag["indexes"]["attractions"])
            self.assertIn("ix_attractions_coords", diag["indexes"]["attractions"])
            self.assertIn("ix_trip_members_user_trip", diag["indexes"]["trip_members"])
            self.assertIn("ix_recommendations_trip_rank", diag["indexes"]["recommendations"])
            self.assertIn("ix_budget_items_trip_created", diag["indexes"]["budget_items"])
            self.assertIn("ix_itinerary_days_trip_day", diag["indexes"]["itinerary_days"])

    def test_02_query_plans_use_composite_indexes(self):
        """Verifies SQLite EXPLAIN QUERY PLAN utilizes composite indexes on hot paths."""
        with self.SessionLocal() as db:
            plan_attr = db.execute(
                text(
                    "EXPLAIN QUERY PLAN SELECT * FROM attractions "
                    "WHERE state = 'Rajasthan' ORDER BY rating DESC"
                )
            ).fetchall()
            plan_text = " ".join(str(row) for row in plan_attr)
            self.assertIn("ix_attractions_state_rating", plan_text)

            plan_rec = db.execute(
                text(
                    "EXPLAIN QUERY PLAN SELECT * FROM recommendations "
                    "WHERE trip_id = 'test-trip' ORDER BY rank ASC"
                )
            ).fetchall()
            rec_text = " ".join(str(row) for row in plan_rec)
            self.assertIn("ix_recommendations_trip_rank", rec_text)

    def test_03_json_backup_and_sha256_verification(self):
        """Verifies portable JSON backup export and cryptographic SHA-256 verification."""
        with tempfile.TemporaryDirectory() as tmpdir:
            backup_file = Path(tmpdir) / "test_backup.json"
            with self.SessionLocal() as db:
                meta = create_json_backup(db, backup_file)
                self.assertTrue(backup_file.exists())
                self.assertEqual(meta["row_counts"]["attractions"], 323)
                self.assertTrue(verify_backup_integrity(backup_file))


if __name__ == "__main__":
    unittest.main()
