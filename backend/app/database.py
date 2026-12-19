"""Database connection: engine factory and default database path.

The SQLite database file lives outside the source tree at ``data/accountable.db``
(relative to the working directory, identical on Mac/Linux/Windows). The
``data/`` directory is created on startup when missing; the database file is
created on first run and never reset on restart. Only ``npm run seed`` (or
``POST /api/seed``) wipes and re-seeds it.

Tests and e2e runs point ``ACCOUNTABLE_DATABASE_URL`` at their own SQLite file
so they never touch the user's data.
"""

from __future__ import annotations

import os
from typing import Optional

from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.engine.url import make_url

DEFAULT_DB_PATH = "./data/accountable.db"


def get_database_url() -> str:
    """Resolve the database URL, honouring the override environment variable."""
    return os.environ.get("ACCOUNTABLE_DATABASE_URL", f"sqlite:///{DEFAULT_DB_PATH}")


def _ensure_database_directory(database_url: str) -> None:
    """Create the directory holding a file-based SQLite database, if missing.

    The database file lives outside the source tree; the directory must exist
    before the first connection, on every platform (Mac/Linux/Windows).
    """
    url = make_url(database_url)
    database_file = url.database
    if not database_file:
        return
    directory = os.path.dirname(os.path.abspath(database_file))
    if directory and not os.path.isdir(directory):
        os.makedirs(directory, exist_ok=True)


def create_db_engine(database_url: Optional[str] = None) -> Engine:
    """Create a SQLAlchemy engine for the Accountable SQLite database.

    SQLite foreign keys are enforced on every connection so ``ON DELETE SET
    NULL`` constraints declared in :mod:`schema` actually apply.
    """
    url = database_url or get_database_url()
    _ensure_database_directory(url)
    engine = create_engine(url, connect_args={"check_same_thread": False})

    @event.listens_for(engine, "connect")
    def _enable_foreign_keys(dbapi_connection, connection_record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    return engine
