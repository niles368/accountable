"""CRUD tests for the four business tables.

Why: every change a salesperson makes must be findable, sortable and editable
later (FR-2, FR-3). These tests lock in search-by-name (contacts also by
email), status filtering and sorting, because a table that can't be searched
or sorted is a spreadsheet that lies.
"""

from __future__ import annotations


from fastapi.testclient import TestClient


def _post(client: TestClient, path: str, payload: dict):
    response = client.post(path, json=payload)
    assert response.status_code == 201, response.text
    return response.json()


def test_organizations_crud(client: TestClient) -> None:
    created = _post(
        client,
        "/api/organizations",
        {
            "name": "Acme Corporation",
            "website": "https://acme.example",
            "industry": "Technology",
            "notes": "First customer.",
        },
    )
    assert created["id"] == 1
    assert created["name"] == "Acme Corporation"

    # Search matches the record's name (FR-3).
    response = client.get("/api/organizations?q=acme")
    assert response.status_code == 200
    assert [o["name"] for o in response.json()] == ["Acme Corporation"]

    response = client.get("/api/organizations?q=zzz")
    assert response.json() == []

    # Sort by name (FR-2 sortable headings).
    _post(client, "/api/organizations", {"name": "Beta Ltd"})
    response = client.get("/api/organizations?sort=name&dir=desc")
    names = [o["name"] for o in response.json()]
    assert names == ["Beta Ltd", "Acme Corporation"]
    # Detail page includes the record itself (FR-16 style check).
    response = client.get("/api/organizations/1")
    assert response.status_code == 200
    assert response.json()["organization"]["name"] == "Acme Corporation"
    response = client.get("/api/organizations/999")
    assert response.status_code == 404

    updated = client.patch("/api/organizations/1", json={"notes": "Updated notes."})
    assert updated.status_code == 200
    assert updated.json()["notes"] == "Updated notes."


def test_contacts_crud_and_status_filter(client: TestClient) -> None:
    org = _post(client, "/api/organizations", {"name": "Globex", "industry": "Finance"})

    _post(
        client,
        "/api/contacts",
        {
            "name": "Dana Scully",
            "email": "dana@globex.example",
            "phone": "+1 555-0001",
            "job_title": "Agent",
            "organization_id": org["id"],
            "status": "lead",
        },
    )
    _post(
        client,
        "/api/contacts",
        {
            "name": "Fox Mulder",
            "email": "fox@globex.example",
            "phone": "+1 555-0002",
            "job_title": "Agent",
            "organization_id": org["id"],
            "status": "qualified",
        },
    )
    _post(
        client,
        "/api/contacts",
        {
            "name": "No Email",
            "phone": "+1 555-0003",
            "organization_id": org["id"],
            "status": "customer",
        },
    )

    # Search matches name OR email for contacts (FR-3).
    response = client.get("/api/contacts?q=mulder")
    assert [c["name"] for c in response.json()] == ["Fox Mulder"]
    response = client.get("/api/contacts?q=fox@globex.example")
    assert [c["name"] for c in response.json()] == ["Fox Mulder"]

    # Status filter: only qualified contacts (FR-8).
    response = client.get("/api/contacts?status=qualified")
    assert [c["name"] for c in response.json()] == ["Fox Mulder"]
    response = client.get("/api/contacts?status=lead")
    assert [c["name"] for c in response.json()] == ["Dana Scully"]

    response = client.get("/api/contacts/1")
    assert response.status_code == 200
    assert response.json()["contact"]["name"] == "Dana Scully"

    updated = client.patch("/api/contacts/1", json={"status": "customer"})
    assert updated.json()["status"] == "customer"


def test_deals_crud(client: TestClient) -> None:
    org = _post(client, "/api/organizations", {"name": "Stark", "industry": "Technology"})
    contact = _post(
        client,
        "/api/contacts",
        {
            "name": "Tony Stark",
            "email": "tony@stark.example",
            "organization_id": org["id"],
            "status": "customer",
        },
    )

    created = _post(
        client,
        "/api/deals",
        {
            "name": "Arc reactor",
            "organization_id": org["id"],
            "contact_id": contact["id"],
            "stage": "New",
            "value_cents": 1_000_000,
        },
    )
    assert created["probability"] == 10
    assert created["probability_is_default"] is True
    assert created["ord"] == 0

    # Sort by value (FR-2 sortable headings).
    _post(
        client,
        "/api/deals",
        {
            "name": "Repulsor",
            "organization_id": org["id"],
            "stage": "New",
            "value_cents": 250_000,
        },
    )
    response = client.get("/api/deals?sort=value&dir=desc")
    values = [d["value_cents"] for d in response.json()]
    assert values == [1_000_000, 250_000]

    response = client.patch(
        "/api/deals/1", json={"stage": "Won", "actual_close_date": "2026-11-12"}
    )
    assert response.json()["stage"] == "Won"
    assert response.json()["probability"] == 100


def test_activities_crud(client: TestClient) -> None:
    org = _post(client, "/api/organizations", {"name": "Wayne", "industry": "Legal"})
    contact = _post(
        client,
        "/api/contacts",
        {
            "name": "Bruce Wayne",
            "email": "bruce@wayne.example",
            "organization_id": org["id"],
            "status": "customer",
        },
    )
    deal = _post(
        client,
        "/api/deals",
        {
            "name": "Batcave renovation",
            "organization_id": org["id"],
            "contact_id": contact["id"],
            "stage": "Proposal",
            "value_cents": 50_000,
        },
    )

    created = _post(
        client,
        "/api/activities",
        {
            "type": "call",
            "contact_id": contact["id"],
            "deal_id": deal["id"],
            "description": "Discussed ceiling height.",
            "happened_at": "2026-12-18T11:20:00",
            "follow_up_date": "2026-12-22",
            "done": False,
        },
    )
    assert created["done"] is False
    assert created["follow_up_date"] == "2026-12-22"

    # Timeline: newest first (FR-12).
    _post(
        client,
        "/api/activities",
        {
            "type": "note",
            "contact_id": contact["id"],
            "deal_id": deal["id"],
            "description": "Earlier note.",
            "happened_at": "2026-12-01T09:00:00",
        },
    )
    response = client.get("/api/activities?deal_id=" + str(deal["id"]))
    assert response.status_code == 200
    bodies = [a["description"] for a in response.json()]
    assert bodies == ["Discussed ceiling height.", "Earlier note."]

    response = client.get(f"/api/contacts/{contact['id']}")
    assert response.json()["contact"]["name"] == "Bruce Wayne"

    updated = client.patch("/api/activities/1", json={"done": True})
    assert updated.json()["done"] is True
