"""FastAPI application: all ``/api/*`` endpoints.

Four modules, no premature abstraction (per docs/plan.md): database, schema,
this file, and seed. Business logic lives inline in the route handlers so it
stays easy to read and easy to test with pytest + TestClient.

Endpoints return JSON only. The frontend (Phase 4+) consumes ``/api/*`` and
never touches SQLite directly (NF-3).
"""

from __future__ import annotations

from contextlib import asynccontextmanager
from datetime import date, datetime
from typing import Optional

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import delete, func, insert, select, update
from sqlalchemy.engine import Engine

from .database import create_db_engine
from .schema import (
    STAGE_DEFAULT_PROBABILITY,
    activities,
    contacts,
    deals,
    metadata,
    organizations,
)

APP_TITLE = "Accountable"
API_PREFIX = "/api"


def _row_mapping(row) -> dict:
    return dict(row._mapping) if hasattr(row, "_mapping") else dict(row)


# --------------------------------------------------------------------------- #
# Request / response shapes
# --------------------------------------------------------------------------- #


class OrganizationIn(BaseModel):
    name: str = Field(min_length=1)
    website: Optional[str] = None
    industry: Optional[str] = None
    notes: Optional[str] = None


class OrganizationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1)
    website: Optional[str] = None
    industry: Optional[str] = None
    notes: Optional[str] = None


class ContactIn(BaseModel):
    name: str = Field(min_length=1)
    email: Optional[str] = None
    phone: Optional[str] = None
    job_title: Optional[str] = None
    organization_id: Optional[int] = None
    status: str = Field(min_length=1)


class ContactUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1)
    email: Optional[str] = None
    phone: Optional[str] = None
    job_title: Optional[str] = None
    organization_id: Optional[int] = None
    status: Optional[str] = None


class DealIn(BaseModel):
    name: str = Field(min_length=1)
    organization_id: Optional[int] = None
    contact_id: Optional[int] = None
    stage: str = Field(min_length=1)
    value_cents: int = Field(ge=0)
    probability: Optional[int] = Field(default=None, ge=0, le=100)
    probability_is_default: Optional[bool] = None
    expected_close_date: Optional[date] = None
    actual_close_date: Optional[date] = None
    ord: Optional[int] = None


class DealUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1)
    organization_id: Optional[int] = None
    contact_id: Optional[int] = None
    stage: Optional[str] = None
    value_cents: Optional[int] = Field(default=None, ge=0)
    probability: Optional[int] = Field(default=None, ge=0, le=100)
    probability_is_default: Optional[bool] = None
    expected_close_date: Optional[date] = None
    actual_close_date: Optional[date] = None
    ord: Optional[int] = None


class ActivityIn(BaseModel):
    type: str = Field(min_length=1)
    contact_id: Optional[int] = None
    deal_id: Optional[int] = None
    description: str = Field(min_length=1)
    happened_at: datetime
    follow_up_date: Optional[date] = None
    done: bool = False


class ActivityUpdate(BaseModel):
    type: Optional[str] = Field(default=None, min_length=1)
    contact_id: Optional[int] = None
    deal_id: Optional[int] = None
    description: Optional[str] = Field(default=None, min_length=1)
    happened_at: Optional[datetime] = None
    follow_up_date: Optional[date] = None
    done: Optional[bool] = None


# --------------------------------------------------------------------------- #
# App factory
# --------------------------------------------------------------------------- #


@asynccontextmanager
async def lifespan(app: FastAPI):
    engine = create_db_engine()
    app.state.engine = engine
    metadata.create_all(engine)
    yield
    engine.dispose()


app = FastAPI(title=APP_TITLE, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def engine_of(request: Request) -> Engine:
    return request.app.state.engine


# --------------------------------------------------------------------------- #
# Organizations
# --------------------------------------------------------------------------- #


@app.get(f"{API_PREFIX}/organizations")
def list_organizations(
    request: Request, q: Optional[str] = None, sort: str = "name", dir: str = "asc"
):
    engine: Engine = engine_of(request)
    with engine.begin() as conn:
        stmt = select(organizations)
        if q:
            stmt = stmt.where(organizations.c.name.ilike(f"%{q}%"))
        sort_column = organizations.c.created_at if sort == "created_at" else organizations.c.name
        stmt = stmt.order_by(sort_column.asc() if dir == "asc" else sort_column.desc())
        rows = conn.execute(stmt).mappings().all()
        return [_row_mapping(r) for r in rows]


@app.post(f"{API_PREFIX}/organizations", status_code=status.HTTP_201_CREATED)
def create_organization(payload: OrganizationIn, request: Request):
    engine: Engine = engine_of(request)
    with engine.begin() as conn:
        result = conn.execute(
            insert(organizations).values(
                name=payload.name,
                website=payload.website,
                industry=payload.industry,
                notes=payload.notes,
            )
        )
        pk = result.inserted_primary_key
        assert pk is not None
        new_id = pk[0]
        row = (
            conn.execute(select(organizations).where(organizations.c.id == new_id))
            .mappings()
            .first()
        )
        return _row_mapping(row)


@app.get(f"{API_PREFIX}/organizations/{{org_id}}")
def get_organization(org_id: int, request: Request):
    engine: Engine = engine_of(request)
    with engine.begin() as conn:
        org = (
            conn.execute(select(organizations).where(organizations.c.id == org_id))
            .mappings()
            .first()
        )
        if org is None:
            raise HTTPException(status_code=404, detail="Organization not found")
        contact_rows = (
            conn.execute(select(contacts).where(contacts.c.organization_id == org_id))
            .mappings()
            .all()
        )
        deal_rows = (
            conn.execute(select(deals).where(deals.c.organization_id == org_id)).mappings().all()
        )
        return {
            "organization": _row_mapping(org),
            "contacts": [_row_mapping(r) for r in contact_rows],
            "deals": [_row_mapping(r) for r in deal_rows],
        }


@app.patch(f"{API_PREFIX}/organizations/{{org_id}}")
def update_organization(org_id: int, payload: OrganizationUpdate, request: Request):
    engine: Engine = engine_of(request)
    with engine.begin() as conn:
        org = (
            conn.execute(select(organizations).where(organizations.c.id == org_id))
            .mappings()
            .first()
        )
        if org is None:
            raise HTTPException(status_code=404, detail="Organization not found")
        values = {k: v for k, v in payload.model_dump().items() if v is not None}
        if values:
            conn.execute(update(organizations).where(organizations.c.id == org_id).values(**values))
        row = (
            conn.execute(select(organizations).where(organizations.c.id == org_id))
            .mappings()
            .first()
        )
        return _row_mapping(row)


@app.delete(f"{API_PREFIX}/organizations/{{org_id}}")
def delete_organization(org_id: int, request: Request, confirm: bool = False):
    engine: Engine = engine_of(request)
    with engine.begin() as conn:
        org = (
            conn.execute(select(organizations).where(organizations.c.id == org_id))
            .mappings()
            .first()
        )
        if org is None:
            raise HTTPException(status_code=404, detail="Organization not found")
        affected = {
            "contacts": conn.execute(
                select(func.count())
                .select_from(contacts)
                .where(contacts.c.organization_id == org_id)
            ).scalar(),
            "deals": conn.execute(
                select(func.count()).select_from(deals).where(deals.c.organization_id == org_id)
            ).scalar(),
        }
        if not confirm:
            return {"affected": affected}
        conn.execute(
            update(contacts)
            .where(contacts.c.organization_id == org_id)
            .values(organization_id=None)
        )
        conn.execute(
            update(deals).where(deals.c.organization_id == org_id).values(organization_id=None)
        )
        conn.execute(delete(organizations).where(organizations.c.id == org_id))
        return {"ok": True, "affected": affected}


# --------------------------------------------------------------------------- #
# Contacts
# --------------------------------------------------------------------------- #


@app.get(f"{API_PREFIX}/contacts")
def list_contacts(
    request: Request,
    q: Optional[str] = None,
    status: Optional[str] = None,
    sort: str = "name",
    dir: str = "asc",
):
    engine: Engine = engine_of(request)
    with engine.begin() as conn:
        stmt = select(contacts)
        if q:
            stmt = stmt.where(contacts.c.name.ilike(f"%{q}%") | contacts.c.email.ilike(f"%{q}%"))
        if status:
            stmt = stmt.where(contacts.c.status == status)
        sort_column = contacts.c.created_at if sort == "created_at" else contacts.c.name
        stmt = stmt.order_by(sort_column.asc() if dir == "asc" else sort_column.desc())
        rows = conn.execute(stmt).mappings().all()
        return [_row_mapping(r) for r in rows]


@app.post(f"{API_PREFIX}/contacts", status_code=status.HTTP_201_CREATED)
def create_contact(payload: ContactIn, request: Request):
    engine: Engine = engine_of(request)
    with engine.begin() as conn:
        result = conn.execute(
            insert(contacts).values(
                name=payload.name,
                email=payload.email,
                phone=payload.phone,
                job_title=payload.job_title,
                organization_id=payload.organization_id,
                status=payload.status,
            )
        )
        pk = result.inserted_primary_key
        assert pk is not None
        new_id = pk[0]
        row = conn.execute(select(contacts).where(contacts.c.id == new_id)).mappings().first()
        return _row_mapping(row)


@app.get(f"{API_PREFIX}/contacts/{{contact_id}}")
def get_contact(contact_id: int, request: Request):
    engine: Engine = engine_of(request)
    with engine.begin() as conn:
        contact = (
            conn.execute(select(contacts).where(contacts.c.id == contact_id)).mappings().first()
        )
        if contact is None:
            raise HTTPException(status_code=404, detail="Contact not found")
        activity_rows = (
            conn.execute(
                select(activities)
                .where(activities.c.contact_id == contact_id)
                .order_by(activities.c.happened_at.desc(), activities.c.id.desc())
            )
            .mappings()
            .all()
        )
        return {
            "contact": _row_mapping(contact),
            "activities": [_row_mapping(r) for r in activity_rows],
        }


@app.patch(f"{API_PREFIX}/contacts/{{contact_id}}")
def update_contact(contact_id: int, payload: ContactUpdate, request: Request):
    engine: Engine = engine_of(request)
    with engine.begin() as conn:
        contact = (
            conn.execute(select(contacts).where(contacts.c.id == contact_id)).mappings().first()
        )
        if contact is None:
            raise HTTPException(status_code=404, detail="Contact not found")
        values = {k: v for k, v in payload.model_dump().items() if v is not None}
        if values:
            conn.execute(update(contacts).where(contacts.c.id == contact_id).values(**values))
        row = conn.execute(select(contacts).where(contacts.c.id == contact_id)).mappings().first()
        return _row_mapping(row)


@app.delete(f"{API_PREFIX}/contacts/{{contact_id}}")
def delete_contact(contact_id: int, request: Request, confirm: bool = False):
    engine: Engine = engine_of(request)
    with engine.begin() as conn:
        contact = (
            conn.execute(select(contacts).where(contacts.c.id == contact_id)).mappings().first()
        )
        if contact is None:
            raise HTTPException(status_code=404, detail="Contact not found")
        affected = {
            "deals": conn.execute(
                select(func.count()).select_from(deals).where(deals.c.contact_id == contact_id)
            ).scalar(),
            "activities": conn.execute(
                select(func.count())
                .select_from(activities)
                .where(activities.c.contact_id == contact_id)
            ).scalar(),
        }
        if not confirm:
            return {"affected": affected}
        conn.execute(update(deals).where(deals.c.contact_id == contact_id).values(contact_id=None))
        conn.execute(
            update(activities).where(activities.c.contact_id == contact_id).values(contact_id=None)
        )
        conn.execute(delete(contacts).where(contacts.c.id == contact_id))
        return {"ok": True, "affected": affected}


# --------------------------------------------------------------------------- #
# Deals
# --------------------------------------------------------------------------- #


@app.get(f"{API_PREFIX}/deals")
def list_deals(
    request: Request,
    q: Optional[str] = None,
    stage: Optional[str] = None,
    sort: str = "ord",
    dir: str = "asc",
):
    engine: Engine = engine_of(request)
    with engine.begin() as conn:
        stmt = select(deals)
        if q:
            stmt = stmt.where(deals.c.name.ilike(f"%{q}%"))
        if stage:
            stmt = stmt.where(deals.c.stage == stage)
        sort_column_map = {
            "name": deals.c.name,
            "stage": deals.c.stage,
            "value": deals.c.value_cents,
            "expected_close_date": deals.c.expected_close_date,
            "created_at": deals.c.created_at,
        }
        sort_column = sort_column_map.get(sort, deals.c.ord)
        stmt = stmt.order_by(sort_column.asc() if dir == "asc" else sort_column.desc())
        rows = conn.execute(stmt).mappings().all()
        return [_row_mapping(r) for r in rows]


@app.post(f"{API_PREFIX}/deals", status_code=status.HTTP_201_CREATED)
def create_deal(payload: DealIn, request: Request):
    engine: Engine = engine_of(request)
    with engine.begin() as conn:
        stage = payload.stage
        probability = payload.probability
        probability_is_default = payload.probability_is_default
        if probability is None:
            probability = STAGE_DEFAULT_PROBABILITY[stage]
            probability_is_default = True
        elif probability_is_default is None:
            probability_is_default = False
        if payload.ord is None:
            max_ord = conn.execute(
                select(func.coalesce(func.max(deals.c.ord), -1)).where(deals.c.stage == stage)
            ).scalar()
            ord_value = (max_ord or -1) + 1
        else:
            ord_value = payload.ord
        result = conn.execute(
            insert(deals).values(
                name=payload.name,
                organization_id=payload.organization_id,
                contact_id=payload.contact_id,
                stage=stage,
                value_cents=payload.value_cents,
                probability=probability,
                probability_is_default=probability_is_default,
                expected_close_date=payload.expected_close_date,
                actual_close_date=payload.actual_close_date,
                ord=ord_value,
            )
        )
        pk = result.inserted_primary_key
        assert pk is not None
        new_id = pk[0]
        row = conn.execute(select(deals).where(deals.c.id == new_id)).mappings().first()
        return _row_mapping(row)


@app.post(f"{API_PREFIX}/deals/reorder")
def reorder_deals(body: dict[str, list[int]], request: Request):
    engine: Engine = engine_of(request)
    with engine.begin() as conn:
        for stage, deal_ids in body.items():
            for position, deal_id in enumerate(deal_ids):
                conn.execute(
                    update(deals).where(deals.c.id == deal_id).values(stage=stage, ord=position)
                )
        return {"ok": True}


@app.get(f"{API_PREFIX}/deals/{{deal_id}}")
def get_deal(deal_id: int, request: Request):
    engine: Engine = engine_of(request)
    with engine.begin() as conn:
        deal = conn.execute(select(deals).where(deals.c.id == deal_id)).mappings().first()
        if deal is None:
            raise HTTPException(status_code=404, detail="Deal not found")
        activity_rows = (
            conn.execute(
                select(activities)
                .where(activities.c.deal_id == deal_id)
                .order_by(activities.c.happened_at.desc(), activities.c.id.desc())
            )
            .mappings()
            .all()
        )
        return {
            "deal": _row_mapping(deal),
            "activities": [_row_mapping(r) for r in activity_rows],
        }


@app.patch(f"{API_PREFIX}/deals/{{deal_id}}")
def update_deal(deal_id: int, payload: DealUpdate, request: Request):
    engine: Engine = engine_of(request)
    with engine.begin() as conn:
        deal = conn.execute(select(deals).where(deals.c.id == deal_id)).mappings().first()
        if deal is None:
            raise HTTPException(status_code=404, detail="Deal not found")

        values = {k: v for k, v in payload.model_dump().items() if v is not None}
        stage_changing = "stage" in values and values["stage"] != deal["stage"]

        if stage_changing:
            old_stage = deal["stage"]
            new_stage = values["stage"]
            if "probability" in values:
                probability = values["probability"]
                probability_is_default = False
            else:
                probability = STAGE_DEFAULT_PROBABILITY[new_stage]
                probability_is_default = True
            values["probability"] = probability
            values["probability_is_default"] = probability_is_default
            conn.execute(
                insert(activities).values(
                    type="note",
                    deal_id=deal_id,
                    description=f"Moved from {old_stage} to {new_stage}",
                    happened_at=datetime.now(),
                )
            )
        elif "probability" in values and "probability_is_default" not in values:
            values["probability_is_default"] = False

        if values:
            conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))
        row = conn.execute(select(deals).where(deals.c.id == deal_id)).mappings().first()
        return _row_mapping(row)


@app.delete(f"{API_PREFIX}/deals/{{deal_id}}")
def delete_deal(deal_id: int, request: Request, confirm: bool = False):
    engine: Engine = engine_of(request)
    with engine.begin() as conn:
        deal = conn.execute(select(deals).where(deals.c.id == deal_id)).mappings().first()
        if deal is None:
            raise HTTPException(status_code=404, detail="Deal not found")
        affected = {
            "activities": conn.execute(
                select(func.count()).select_from(activities).where(activities.c.deal_id == deal_id)
            ).scalar(),
        }
        if not confirm:
            return {"affected": affected}
        conn.execute(update(activities).where(activities.c.deal_id == deal_id).values(deal_id=None))
        conn.execute(delete(deals).where(deals.c.id == deal_id))
        return {"ok": True, "affected": affected}


@app.get(f"{API_PREFIX}/activities")
def list_activities(
    request: Request,
    contact_id: Optional[int] = None,
    deal_id: Optional[int] = None,
):
    engine: Engine = engine_of(request)
    with engine.begin() as conn:
        stmt = select(activities)
        if contact_id is not None:
            stmt = stmt.where(activities.c.contact_id == contact_id)
        if deal_id is not None:
            stmt = stmt.where(activities.c.deal_id == deal_id)
        stmt = stmt.order_by(activities.c.happened_at.desc(), activities.c.id.desc())
        rows = conn.execute(stmt).mappings().all()
        return [_row_mapping(r) for r in rows]


@app.post(f"{API_PREFIX}/activities", status_code=status.HTTP_201_CREATED)
def create_activity(payload: ActivityIn, request: Request):
    engine: Engine = engine_of(request)
    with engine.begin() as conn:
        result = conn.execute(
            insert(activities).values(
                type=payload.type,
                contact_id=payload.contact_id,
                deal_id=payload.deal_id,
                description=payload.description,
                happened_at=payload.happened_at,
                follow_up_date=payload.follow_up_date,
                done=payload.done,
            )
        )
        pk = result.inserted_primary_key
        assert pk is not None
        new_id = pk[0]
        row = conn.execute(select(activities).where(activities.c.id == new_id)).mappings().first()
        return _row_mapping(row)


@app.patch(f"{API_PREFIX}/activities/{{activity_id}}")
def update_activity(activity_id: int, payload: ActivityUpdate, request: Request):
    engine: Engine = engine_of(request)
    with engine.begin() as conn:
        activity = (
            conn.execute(select(activities).where(activities.c.id == activity_id))
            .mappings()
            .first()
        )
        if activity is None:
            raise HTTPException(status_code=404, detail="Activity not found")
        values = {k: v for k, v in payload.model_dump().items() if v is not None}
        if values:
            conn.execute(update(activities).where(activities.c.id == activity_id).values(**values))
        row = (
            conn.execute(select(activities).where(activities.c.id == activity_id))
            .mappings()
            .first()
        )
        return _row_mapping(row)


@app.delete(f"{API_PREFIX}/activities/{{activity_id}}")
def delete_activity(activity_id: int, request: Request, confirm: bool = False):
    engine: Engine = engine_of(request)
    with engine.begin() as conn:
        activity = (
            conn.execute(select(activities).where(activities.c.id == activity_id))
            .mappings()
            .first()
        )
        if activity is None:
            raise HTTPException(status_code=404, detail="Activity not found")
        if not confirm:
            return {"affected": {}}
        conn.execute(delete(activities).where(activities.c.id == activity_id))
        return {"ok": True, "affected": {}}


# --------------------------------------------------------------------------- #
# Dashboard
# --------------------------------------------------------------------------- #


@app.get(f"{API_PREFIX}/dashboard")
def get_dashboard(request: Request):
    engine: Engine = engine_of(request)
    today = date.today()
    with engine.begin() as conn:
        all_deals = conn.execute(select(deals)).mappings().all()
        open_deals = [d for d in all_deals if d["stage"] not in ("Won", "Lost")]
        won_deals = [d for d in all_deals if d["stage"] == "Won"]

        open_pipeline_value = sum(d["value_cents"] or 0 for d in open_deals)
        expected_revenue = sum(
            (d["value_cents"] or 0) * (d["probability"] or 0) // 100 for d in open_deals
        )
        won_revenue_all = sum(d["value_cents"] or 0 for d in won_deals)

        # Funnel: total value of deals per stage (open stages).
        funnel_rows = (
            conn.execute(
                select(
                    deals.c.stage,
                    func.coalesce(func.sum(deals.c.value_cents), 0).label("total_value"),
                    func.count(deals.c.id).label("deal_count"),
                )
                .group_by(deals.c.stage)
                .order_by(deals.c.stage)
            )
            .mappings()
            .all()
        )
        funnel = [
            {
                "stage": r["stage"],
                "value_cents": r["total_value"],
                "deal_count": r["deal_count"],
                "expected_revenue_cents": r["total_value"]
                * (STAGE_DEFAULT_PROBABILITY.get(r["stage"], 0))
                // 100,
            }
            for r in funnel_rows
        ]

        # Monthly won revenue (line chart): group won deals by actual close month.
        monthly_map: dict[str, int] = {}
        for d in won_deals:
            if d["actual_close_date"]:
                close = d["actual_close_date"]
                key = f"{close.year:04d}-{close.month:02d}"
                monthly_map[key] = monthly_map.get(key, 0) + (d["value_cents"] or 0)
        monthly_won = [
            {"month": month, "revenue_cents": amount}
            for month, amount in sorted(monthly_map.items())
        ]

        # Recent activity: latest activities overall.
        activity_rows = (
            conn.execute(
                select(activities)
                .order_by(activities.c.happened_at.desc(), activities.c.id.desc())
                .limit(20)
            )
            .mappings()
            .all()
        )
        recent_activity = [_row_mapping(r) for r in activity_rows]

        # Follow-ups: activities with a follow-up date not yet done.
        follow_up_rows = (
            conn.execute(
                select(activities).where(
                    activities.c.follow_up_date.is_not(None),
                    activities.c.done == False,  # noqa: E712
                )
            )
            .mappings()
            .all()
        )
        upcoming = []
        overdue = []
        for r in follow_up_rows:
            entry = _row_mapping(r)
            if r["follow_up_date"] < today:
                overdue.append(entry)
            else:
                upcoming.append(entry)
        upcoming.sort(key=lambda e: e["follow_up_date"])
        overdue.sort(key=lambda e: e["follow_up_date"])

        return {
            "kpis": {
                "open_deals": len(open_deals),
                "open_pipeline_value_cents": open_pipeline_value,
                "expected_revenue_cents": expected_revenue,
                "won_revenue_cents": won_revenue_all,
            },
            "funnel": funnel,
            "monthly_won": monthly_won,
            "recent_activity": recent_activity,
            "follow_ups": {
                "upcoming": upcoming,
                "overdue": overdue,
            },
        }


# --------------------------------------------------------------------------- #
# Seed
# --------------------------------------------------------------------------- #


@app.post(f"{API_PREFIX}/seed")
def seed_database(request: Request):
    from .seed import seed as _seed

    _seed(engine_of(request))
    return {"ok": True}
