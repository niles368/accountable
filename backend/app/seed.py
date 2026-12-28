"""Sample data seeding.

Resets every business table and inserts realistic sample data so every screen
looks alive the first time the app starts (FR-6). Relative to today so the
sample data stays realistic no matter when it is seeded:

- organizations across several industries
- contacts at every status (lead / qualified / customer)
- deals at every stage, including deals won and lost over the past months,
  deals expected to close in the months ahead, and a few running late
- activities with follow-ups due soon and some overdue

CLI entry point: ``uv run python -m backend.app.seed`` (rebuilds
``data/accountable.db``). The same function serves ``POST /api/seed``.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta

from sqlalchemy import delete, insert
from sqlalchemy.engine import Engine

from .schema import (
    STAGE_DEFAULT_PROBABILITY,
    STAGES,
    activities,
    contacts,
    deals,
    organizations,
    stage_defaults,
)

TODAY = date.today()

ORGANIZATIONS = [
    {
        "name": "Pixel & Code",
        "website": "https://pixelandcode.example",
        "industry": "Technology",
        "notes": "Long-term product partner.",
    },
    {
        "name": "Studio Luna",
        "website": "https://studioluna.example",
        "industry": "Design",
        "notes": "Brand and design agency.",
    },
    {
        "name": "Harbor Law",
        "website": None,
        "industry": "Legal",
        "notes": "Corporate law firm.",
    },
    {
        "name": "Meridian Capital",
        "website": "https://meridian.example",
        "industry": "Finance",
        "notes": "Investment firm, quarterly reporting cycle.",
    },
    {
        "name": "Bright Market Co.",
        "website": "https://brightmarket.example",
        "industry": "Marketing",
        "notes": "Growth-focused consumer brand.",
    },
]

CONTACTS = [
    # (name, email, phone, job_title, status, organization_name)
    (
        "Alex Rivera",
        "alex@pixelandcode.example",
        "+1 555-0101",
        "Product Lead",
        "lead",
        "Pixel & Code",
    ),
    ("Sam Chen", "sam@pixelandcode.example", "+1 555-0102", "CTO", "qualified", "Pixel & Code"),
    (
        "Jordan Lee",
        "jordan@studioluna.example",
        "+1 555-0201",
        "Creative Director",
        "customer",
        "Studio Luna",
    ),
    ("Taylor Moss", None, "+1 555-0202", "Operations Manager", "lead", "Studio Luna"),
    (
        "Casey Nguyen",
        "casey@harborlaw.example",
        "+1 555-0301",
        "Partner",
        "qualified",
        "Harbor Law",
    ),
    (
        "Riley Park",
        "riley@meridian.example",
        "+1 555-0401",
        "Analyst",
        "customer",
        "Meridian Capital",
    ),
    (
        "Quinn Avery",
        "quinn@brightmarket.example",
        "+1 555-0501",
        "Marketing Manager",
        "lead",
        "Bright Market Co.",
    ),
    ("Jamie Okafor", None, "+1 555-0502", "Founder", "customer", "Bright Market Co."),
]

# (name, organization, contact, stage, value_cents, probability, expected_close, actual_close)
DEALS = [
    (
        "Brand identity refresh",
        "Studio Luna",
        "Jordan Lee",
        "Won",
        22_000,
        None,
        None,
        "2026-11-12",
    ),
    ("E-commerce platform", "Pixel & Code", "Sam Chen", "Won", 68_000, None, None, "2026-10-05"),
    (
        "Quarterly reporting template",
        "Meridian Capital",
        "Riley Park",
        "Won",
        12_000,
        None,
        None,
        "2026-11-28",
    ),
    ("Annual report design", "Studio Luna", "Taylor Moss", "Lost", 8_000, None, None, "2026-11-05"),
    (
        "Discovery call follow-up",
        "Bright Market Co.",
        "Quinn Avery",
        "New",
        5_000,
        None,
        "2027-01-30",
        None,
    ),
    ("Website audit", "Pixel & Code", "Alex Rivera", "New", 7_000, None, "2027-02-15", None),
    (
        "Redesign proposal",
        "Studio Luna",
        "Jordan Lee",
        "Qualified",
        18_000,
        None,
        "2027-01-15",
        None,
    ),
    (
        "Legal document automation",
        "Harbor Law",
        "Casey Nguyen",
        "Qualified",
        30_000,
        None,
        "2026-12-05",
        None,
    ),
    (
        "Enterprise contract",
        "Meridian Capital",
        "Riley Park",
        "Proposal",
        45_000,
        None,
        "2027-01-20",
        None,
    ),
    (
        "Campaign sprint",
        "Bright Market Co.",
        "Jamie Okafor",
        "Proposal",
        15_000,
        None,
        "2026-12-28",
        None,
    ),
    (
        "Support retainer",
        "Harbor Law",
        "Casey Nguyen",
        "Negotiation",
        9_000,
        None,
        "2026-12-10",
        None,
    ),
    (
        "Mobile app prototype",
        "Pixel & Code",
        "Sam Chen",
        "Negotiation",
        40_000,
        None,
        "2027-01-10",
        None,
    ),
]

# (type, contact, deal, description, happened_at, follow_up_offset_days, done)
ACTIVITIES = [
    (
        "note",
        None,
        "Brand identity refresh",
        "Project kicked off; brand guidelines agreed.",
        "2026-11-15 09:00:00",
        None,
        True,
    ),
    (
        "note",
        None,
        "E-commerce platform",
        "Checkout flow accepted by stakeholders.",
        "2026-10-04 16:30:00",
        None,
        True,
    ),
    (
        "note",
        None,
        "Legal document automation",
        "Initial discovery call completed.",
        "2026-12-01 11:00:00",
        -14,
        True,
    ),
    (
        "call",
        None,
        "Legal document automation",
        "Second meeting scheduled with IT lead.",
        "2026-12-10 14:00:00",
        -4,
        False,
    ),
    (
        "email",
        None,
        "Support retainer",
        "Sent SLA draft for review.",
        "2026-12-12 10:15:00",
        3,
        False,
    ),
    (
        "note",
        None,
        "Enterprise contract",
        "Pricing review in progress with procurement.",
        "2026-12-15 09:45:00",
        3,
        False,
    ),
    (
        "call",
        None,
        "Discovery call follow-up",
        "Left voicemail; awaiting callback.",
        "2026-12-18 11:20:00",
        3,
        False,
    ),
    (
        "note",
        "Jordan Lee",
        None,
        "Quarterly business review; happy with current retainer.",
        "2026-12-10 16:00:00",
        10,
        False,
    ),
    (
        "note",
        None,
        "Mobile app prototype",
        "Wireframes shared; feedback due by Friday.",
        "2026-12-17 13:00:00",
        None,
        False,
    ),
]

BASE = datetime(TODAY.year, TODAY.month, TODAY.day, 9, 0, 0)


def _parse_date(value) -> date | None:
    if value is None:
        return None
    return datetime.strptime(value, "%Y-%m-%d").date()


def seed(engine: Engine) -> None:
    """Wipe all business rows and insert sample data."""
    org_id_by_name: dict[str, int] = {}
    contact_id_by_name: dict[str, int] = {}
    deal_id_by_name: dict[str, int] = {}

    with engine.begin() as conn:
        # Wipe in dependency order.
        conn.execute(delete(activities))
        conn.execute(delete(deals))
        conn.execute(delete(contacts))
        conn.execute(delete(organizations))
        conn.execute(delete(stage_defaults))

        # Stage default probabilities.
        conn.execute(
            insert(stage_defaults),
            [{"stage": stage, "probability": STAGE_DEFAULT_PROBABILITY[stage]} for stage in STAGES],
        )

        # Organizations.
        for org in ORGANIZATIONS:
            result = conn.execute(insert(organizations).values(**org))
            org_name = org["name"]
            assert org_name is not None
            pk = result.inserted_primary_key
            assert pk is not None
            org_id_by_name[org_name] = pk[0]

        # Contacts.
        for name, email, phone, job_title, status, org_name in CONTACTS:
            result = conn.execute(
                insert(contacts).values(
                    name=name,
                    email=email,
                    phone=phone,
                    job_title=job_title,
                    organization_id=org_id_by_name[org_name],
                    status=status,
                )
            )
            pk = result.inserted_primary_key
            assert pk is not None
            contact_id_by_name[name] = pk[0]

        # Deals: one row per stage position so each column of the pipeline board
        # starts with a deterministic order (ord).
        ord_by_stage: dict[str, int] = {stage: 0 for stage in STAGES}
        for (
            name,
            org_name,
            contact_name,
            stage,
            value,
            probability,
            expected_close,
            actual_close,
        ) in DEALS:
            if probability is None:
                probability = STAGE_DEFAULT_PROBABILITY[stage]
                probability_is_default = True
            else:
                probability_is_default = False
            result = conn.execute(
                insert(deals).values(
                    name=name,
                    organization_id=org_id_by_name[org_name],
                    contact_id=contact_id_by_name.get(contact_name) if contact_name else None,
                    stage=stage,
                    value_cents=value,
                    probability=probability,
                    probability_is_default=probability_is_default,
                    expected_close_date=_parse_date(expected_close),
                    actual_close_date=_parse_date(actual_close),
                    ord=ord_by_stage[stage],
                )
            )
            pk = result.inserted_primary_key
            assert pk is not None
            deal_id_by_name[name] = pk[0]
            ord_by_stage[stage] += 1

        # Activities.
        for (
            type_,
            contact_name,
            deal_name,
            description,
            happened_at,
            follow_up_offset,
            done,
        ) in ACTIVITIES:
            happened = datetime.fromisoformat(happened_at)
            follow_up = None
            if follow_up_offset is not None:
                follow_up = TODAY + timedelta(days=follow_up_offset)
            conn.execute(
                insert(activities).values(
                    type=type_,
                    contact_id=contact_id_by_name.get(contact_name) if contact_name else None,
                    deal_id=deal_id_by_name.get(deal_name) if deal_name else None,
                    description=description,
                    happened_at=happened,
                    follow_up_date=follow_up,
                    done=done,
                )
            )


def main() -> None:
    from .database import create_db_engine

    engine = create_db_engine()
    seed(engine)
    print("Sample data seeded.")


if __name__ == "__main__":
    main()
