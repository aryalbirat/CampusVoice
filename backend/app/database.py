import os
from pathlib import Path

from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import declarative_base, sessionmaker

from .scoring import wilson_score

DATA_DIR = Path(os.environ.get("CAMPUSVOICE_DATA_DIR") or
                os.environ.get("CIVICTRACK_DATA_DIR") or Path(__file__).parent).resolve()
UPLOAD_DIR = DATA_DIR / "uploads"
DB_PATH = DATA_DIR / "civictrack.db"

engine = create_engine(f"sqlite:///{DB_PATH}", connect_args={"check_same_thread": False}, hide_parameters=True)


@event.listens_for(engine, "connect")
def configure_sqlite(connection, _record):
    connection.execute("PRAGMA foreign_keys=ON")
    connection.create_function("wilson_score", 2, wilson_score, deterministic=True)


SessionLocal = sessionmaker(autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    with SessionLocal() as db:
        yield db


def lock_writes(db):
    db.execute(text("BEGIN IMMEDIATE"))
