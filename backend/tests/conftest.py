"""Pytest fixtures for the Accountable backend.

Every test runs against its own throwaway SQLite database under ``tmp_path``,
so running the tests never touches the user's data at ``data/accountable.db``
(FR-5, NF-6). The FastAPI app is pointed at the test database for the whole
test, including its startup lifespan (which creates the tables).
"""

from __future__ import annotations

from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
import pytest

from backend.app.database import create_db_engine
from backend.app.main import app
from backend.app.schema import metadata


@pytest.fixture
def engine(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    """A SQLAlchemy engine bound to a private test database file."""
    db_path = tmp_path / "accountable.test.db"
    eng = create_db_engine(f"sqlite:///{db_path}")
    metadata.create_all(eng)
    # Point the app (and its lifespan) at this test database.
    monkeypatch.setattr("backend.app.main.create_db_engine", lambda: eng)
    app.state.engine = eng
    yield eng
    eng.dispose()


@pytest.fixture
def client(engine):  # noqa: ARG001 - engine forces DB setup before the client
    with TestClient(app) as test_client:
        yield test_client
