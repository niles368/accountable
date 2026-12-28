"""SQLAlchemy Core schema definition and domain constants.

All tables are defined with SQLAlchemy Core (no raw SQL, per NF-2) and created
on application startup via ``metadata.create_all``. Deletion semantics use
``ON DELETE SET NULL`` at the DDL level; the API layer also disassociates
linked records explicitly so it can report exactly which records are affected.
"""

from __future__ import annotations

from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    MetaData,
    Table,
    Text,
    func,
)

metadata = MetaData()

STAGES = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
STATUSES = ["lead", "qualified", "customer"]
ACTIVITY_TYPES = ["note", "call", "email"]

STAGE_DEFAULT_PROBABILITY = {
    "New": 10,
    "Qualified": 25,
    "Proposal": 50,
    "Negotiation": 75,
    "Won": 100,
    "Lost": 0,
}


def _timestamps() -> tuple:
    return (
        Column("created_at", DateTime, default=func.now(), nullable=False),
        Column("updated_at", DateTime, default=func.now(), onupdate=func.now(), nullable=False),
    )


organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", Text, nullable=False),
    Column("website", Text, nullable=True),
    Column("industry", Text, nullable=True),
    Column("notes", Text, nullable=True),
    *_timestamps(),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", Text, nullable=False),
    Column("email", Text, nullable=True),
    Column("phone", Text, nullable=True),
    Column("job_title", Text, nullable=True),
    Column(
        "organization_id",
        Integer,
        ForeignKey("organizations.id", ondelete="SET NULL"),
        nullable=True,
    ),
    Column("status", Text, nullable=False),
    *_timestamps(),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", Text, nullable=False),
    Column(
        "organization_id",
        Integer,
        ForeignKey("organizations.id", ondelete="SET NULL"),
        nullable=True,
    ),
    Column(
        "contact_id",
        Integer,
        ForeignKey("contacts.id", ondelete="SET NULL"),
        nullable=True,
    ),
    Column("stage", Text, nullable=False),
    Column("value_cents", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("probability_is_default", Boolean, nullable=False),
    Column("expected_close_date", Date, nullable=True),
    Column("actual_close_date", Date, nullable=True),
    Column("ord", Integer, nullable=False),
    *_timestamps(),
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", Text, nullable=False),
    Column(
        "contact_id",
        Integer,
        ForeignKey("contacts.id", ondelete="SET NULL"),
        nullable=True,
    ),
    Column(
        "deal_id",
        Integer,
        ForeignKey("deals.id", ondelete="SET NULL"),
        nullable=True,
    ),
    Column("description", Text, nullable=False),
    Column("happened_at", DateTime, nullable=False),
    Column("follow_up_date", Date, nullable=True),
    Column("done", Boolean, nullable=False, default=False),
    *_timestamps(),
)

stage_defaults = Table(
    "stage_defaults",
    metadata,
    Column("stage", Text, primary_key=True),
    Column("probability", Integer, nullable=False),
)

__all__ = [
    "metadata",
    "organizations",
    "contacts",
    "deals",
    "activities",
    "stage_defaults",
    "STAGES",
    "STATUSES",
    "ACTIVITY_TYPES",
    "STAGE_DEFAULT_PROBABILITY",
]
