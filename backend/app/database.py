from __future__ import annotations

from collections.abc import Generator

from sqlalchemy import create_engine, event, inspect, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import settings

connect_args = {"check_same_thread": False} if settings.DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(settings.DATABASE_URL, connect_args=connect_args, pool_pre_ping=True)

# Ensure SQLite enforces foreign key constraints (ON DELETE CASCADE, etc.)
if settings.DATABASE_URL.startswith("sqlite"):

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, _connection_record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_user_profile_columns() -> None:
    """Safely adds student profile columns to existing SQLite/PostgreSQL users tables."""
    new_columns = [
        ("date_of_birth", "VARCHAR(10)"),
        ("age", "INTEGER"),
        ("gender", "VARCHAR(32)"),
        ("education_level", "VARCHAR(48)"),
        ("institution", "VARCHAR(120)"),
        ("department_or_grade", "VARCHAR(80)"),
        ("primary_goal", "VARCHAR(160)"),
        ("profile_completed", "INTEGER DEFAULT 0 NOT NULL"),
    ]
    inspector = inspect(engine)
    if "users" not in inspector.get_table_names():
        return
    existing = {col["name"] for col in inspector.get_columns("users")}
    with engine.begin() as conn:
        for col_name, col_type in new_columns:
            if col_name in existing:
                continue
            conn.execute(text(f"ALTER TABLE users ADD COLUMN {col_name} {col_type}"))
