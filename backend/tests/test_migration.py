import os
from contextlib import closing
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import unittest

TESTS = Path(__file__).resolve().parent


class LegacyMigration(unittest.TestCase):
    def test_additive_upgrade_preserves_archive_and_relations(self):
        with tempfile.TemporaryDirectory(prefix="campusvoice-legacy-") as directory:
            legacy_path = Path(directory) / "civictrack.db"
            path = Path(directory) / "campusvoice.db"
            with closing(sqlite3.connect(legacy_path)) as db, db:
                db.executescript((TESTS / "legacy_schema.sql").read_text(encoding="utf-8"))
                db.execute("INSERT INTO users(id, name, email, hashed_password, role, department) VALUES "
                           "(7, 'Synthetic Owner', 'old-user@example.com', 'fixture', 'citizen', NULL), "
                           "(8, 'Synthetic Officer', 'old-officer@example.com', 'fixture', 'staff', 'Public Works')")
                db.execute("INSERT INTO categories(id, name, department, base_weight, icon) VALUES "
                           "(3, 'Legacy Category', 'Public Works', 25, 'road')")
                db.execute("INSERT INTO complaints(id, reference_code, title, description, category_id, reporter_id, "
                           "status, priority, priority_score, upvotes, is_anonymous, assigned_department, "
                           "created_at, updated_at) VALUES (12, 'CX-0000-0012', 'Legacy entry', 'Synthetic historic entry', "
                           "3, 7, 'pending', 'low', 25, 4, 1, 'Public Works', '2025-01-01', '2025-01-01')")
                db.execute("INSERT INTO complaint_updates(complaint_id, author_name, message, created_at) "
                           "VALUES (12, 'System', 'Legacy timeline note', '2025-01-01')")
                db.execute("INSERT INTO upvotes(complaint_id, voter_fingerprint) VALUES (12, 'fixture')")

            env = {**os.environ, "CAMPUSVOICE_DATA_DIR": directory}
            script = (
                "from app.initialize import initialize_database; "
                "from app.database import SessionLocal; from app import models; "
                "from app.routers.complaints_router import get_case, to_detail, handler; "
                "initialize_database(); initialize_database(); "
                "db = SessionLocal(); staff = db.get(models.User, 8); row = get_case(db, 12, staff); "
                "assert handler(row[0], staff); detail = to_detail(db, row, staff); "
                "assert detail.reporter_name is None and detail.upvotes == detail.downvotes == 0; "
                "assert detail.assigned_department == 'Public Works' and len(detail.updates) == 1; db.close()"
            )
            subprocess.run([sys.executable, "-c", script], cwd=TESTS.parent, env=env, check=True)
            self.assertTrue(path.exists())
            self.assertFalse(legacy_path.exists())
            with closing(sqlite3.connect(path)) as db:
                self.assertEqual(db.execute("PRAGMA user_version").fetchone(), (2,))
                self.assertEqual(db.execute("PRAGMA foreign_key_check").fetchall(), [])
                self.assertEqual(db.execute("SELECT title, upvotes FROM complaints").fetchall(), [("Legacy entry", 4)])
                self.assertEqual(db.execute("SELECT count(*) FROM upvotes").fetchone(), (1,))
                self.assertEqual(db.execute("SELECT count(*) FROM users").fetchone(), (2,))
                self.assertEqual(db.execute("SELECT count(*) FROM categories").fetchone(), (7,))
                self.assertEqual(db.execute("SELECT count(*) FROM votes").fetchone(), (0,))


    def test_version_one_upgrade_preserves_demo_votes_and_departments(self):
        with tempfile.TemporaryDirectory(prefix="campusvoice-v1-") as directory:
            env = {**os.environ, "CAMPUSVOICE_DATA_DIR": directory}
            subprocess.run([sys.executable, "-m", "app.seed", "--demo"], cwd=TESTS.parent, env=env,
                           check=True, capture_output=True)
            path = Path(directory) / "campusvoice.db"
            with closing(sqlite3.connect(path)) as db, db:
                accounts = db.execute("SELECT id, email FROM users ORDER BY id").fetchall()
                votes = db.execute("SELECT * FROM votes ORDER BY complaint_id, voter_id").fetchall()
                db.executescript("""
                    DROP TABLE study_profiles;
                    DROP TABLE community_comments;
                    ALTER TABLE users DROP COLUMN is_active;
                    ALTER TABLE users DROP COLUMN session_version;
                    UPDATE departments SET name = 'Legacy Facilities' WHERE name = 'Facilities';
                    PRAGMA user_version = 1;
                """)
            subprocess.run([sys.executable, "-c",
                            "from app.initialize import initialize_database; initialize_database(); initialize_database()"],
                           cwd=TESTS.parent, env=env, check=True)
            with closing(sqlite3.connect(path)) as db:
                self.assertEqual(db.execute("PRAGMA user_version").fetchone(), (2,))
                self.assertEqual(db.execute("PRAGMA foreign_key_check").fetchall(), [])
                self.assertEqual(db.execute("SELECT id, email FROM users ORDER BY id").fetchall(), accounts)
                self.assertEqual(db.execute("SELECT DISTINCT is_active, session_version FROM users").fetchall(), [(1, 0)])
                self.assertEqual(db.execute("SELECT * FROM votes ORDER BY complaint_id, voter_id").fetchall(), votes)
                self.assertEqual(db.execute("SELECT count(*) FROM departments WHERE name='Legacy Facilities'").fetchone(), (1,))
                self.assertEqual(db.execute("SELECT count(*) FROM study_profiles").fetchone(), (0,))
                self.assertEqual(db.execute("SELECT count(*) FROM community_comments").fetchone(), (0,))

    def test_conflicting_legacy_and_current_databases_are_not_overwritten(self):
        with tempfile.TemporaryDirectory(prefix="campusvoice-conflict-") as directory:
            current_path = Path(directory) / "campusvoice.db"
            legacy_path = Path(directory) / "civictrack.db"
            current_bytes = b"current-campusvoice-placeholder"
            legacy_bytes = b"legacy-database-placeholder"
            current_path.write_bytes(current_bytes)
            legacy_path.write_bytes(legacy_bytes)
            env = {**os.environ, "CAMPUSVOICE_DATA_DIR": directory}
            result = subprocess.run(
                [sys.executable, "-c", "from app.initialize import initialize_database; initialize_database()"],
                cwd=TESTS.parent, env=env, capture_output=True, text=True,
            )
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("Neither database was overwritten", result.stderr)
            self.assertEqual(current_path.read_bytes(), current_bytes)
            self.assertEqual(legacy_path.read_bytes(), legacy_bytes)
