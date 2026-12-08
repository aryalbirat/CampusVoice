from sqlalchemy import inspect, text
from sqlalchemy.dialects.sqlite import insert

from . import models
from .database import Base, DATA_DIR, DB_PATH, LEGACY_DB_PATH, UPLOAD_DIR, engine

SUPPORT = "Student Support"
CATALOG = (
    ("Campus Facilities", "building-2", 25, "Facilities"),
    ("Library Services", "books", 18, "Library"),
    ("IT and Connectivity", "wifi", 36, "IT Services"),
    ("Academic Services", "graduation-cap", 30, "Academic Affairs"),
    ("Campus Safety", "shield-alert", 56, "Campus Safety"),
    ("Student Welfare", "heart-handshake", 40, SUPPORT),
)


def migrate_legacy_database_file():
    if DB_PATH.exists() and LEGACY_DB_PATH.exists():
        raise RuntimeError(
            f"Both {DB_PATH.name} and legacy {LEGACY_DB_PATH.name} exist in {DATA_DIR}. "
            "Neither database was overwritten. Back up and move or remove one of the files "
            "(or set CAMPUSVOICE_DATA_DIR to the desired directory) before starting CampusVoice."
        )
    if not DB_PATH.exists() and LEGACY_DB_PATH.exists():
        try:
            LEGACY_DB_PATH.rename(DB_PATH)
        except PermissionError as error:
            raise RuntimeError(
                f"Cannot migrate legacy {LEGACY_DB_PATH.name} to {DB_PATH.name} because it is locked by another "
                "process. Close any database browser or running server using it and restart CampusVoice."
            ) from error
        for suffix in ("-wal", "-shm", "-journal"):
            sidecar = DATA_DIR / f"{LEGACY_DB_PATH.name}{suffix}"
            if sidecar.exists():
                sidecar.rename(DATA_DIR / f"{DB_PATH.name}{suffix}")


def initialize_database():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    UPLOAD_DIR.mkdir(exist_ok=True)
    migrate_legacy_database_file()
    with engine.begin() as connection:
        connection.exec_driver_sql("BEGIN IMMEDIATE")
        Base.metadata.create_all(connection)
        version = connection.exec_driver_sql("PRAGMA user_version").scalar()
        if version > 2:
            raise RuntimeError("Database requires a newer CampusVoice version.")
        if version == 2:
            return
        if version == 0:
            migrate_legacy_schema(connection)

        user_columns = {column["name"] for column in inspect(connection).get_columns("users")}
        if "is_active" not in user_columns:
            connection.exec_driver_sql("ALTER TABLE users ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT 1")
        if "session_version" not in user_columns:
            connection.exec_driver_sql("ALTER TABLE users ADD COLUMN session_version INTEGER NOT NULL DEFAULT 0")
        connection.exec_driver_sql("PRAGMA user_version = 2")


def migrate_legacy_schema(connection):
    # Existing SQLite tables retain their original records and constraints.
    for table, label in (("users", "department"), ("categories", "department"),
                         ("complaints", "assigned_department")):
        columns = {column["name"] for column in inspect(connection).get_columns(table)}
        if "department_id" not in columns:
            connection.exec_driver_sql(
                f"ALTER TABLE {table} ADD COLUMN department_id INTEGER REFERENCES departments(id)"
            )
            connection.exec_driver_sql(f"CREATE INDEX ix_{table}_department_id ON {table}(department_id)")
        connection.exec_driver_sql(
            f"INSERT OR IGNORE INTO departments(name, handles_restricted) "
            f"SELECT DISTINCT trim({label}), 0 FROM {table} WHERE trim({label}) <> ''"
        )
        connection.exec_driver_sql(
            f"UPDATE {table} SET department_id = (SELECT id FROM departments WHERE name = trim({table}.{label})) "
            f"WHERE department_id IS NULL AND trim({label}) <> ''"
        )
    complaint_columns = {column["name"] for column in inspect(connection).get_columns("complaints")}
    if "is_restricted" not in complaint_columns:
        connection.exec_driver_sql("ALTER TABLE complaints ADD COLUMN is_restricted BOOLEAN NOT NULL DEFAULT 0")
        connection.exec_driver_sql("CREATE INDEX ix_complaints_is_restricted ON complaints(is_restricted)")
    if "duplicate_similarity" not in complaint_columns:
        connection.exec_driver_sql("ALTER TABLE complaints ADD COLUMN duplicate_similarity FLOAT")

    for name, icon, weight, department in CATALOG:
        connection.execute(insert(models.Department).values(
            name=department, handles_restricted=(department == SUPPORT)
        ).on_conflict_do_nothing())
        if department == SUPPORT:
            connection.execute(text("UPDATE departments SET handles_restricted = 1 WHERE name = :name"),
                               {"name": SUPPORT})
        department_id = connection.execute(text("SELECT id FROM departments WHERE name = :name"),
                                           {"name": department}).scalar_one()
        connection.execute(insert(models.Category).values(
            name=name, icon=icon, base_weight=weight, department=department, department_id=department_id
        ).on_conflict_do_nothing())
    # Archived counts and stored priorities stay intact. Neither drives new votes.
