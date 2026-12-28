"""Deletion disassociation tests.

Why: deleting a record nulls the links on its related records instead of
cascading delete or blocking (FR-4). The confirmation must list exactly which
linked records will be affected, so the salesperson knows what the delete
will touch — linked records stay, only the link is cleared.
"""

from __future__ import annotations

from fastapi.testclient import TestClient


def _seed_minimum(client: TestClient) -> dict:
    org = client.post(
        "/api/organizations",
        json={
            "name": "Umbrella",
            "industry": "Pharmaceuticals",
        },
    ).json()
    c1 = client.post(
        "/api/contacts",
        json={
            "name": "Alice",
            "email": "alice@umbrella.example",
            "organization_id": org["id"],
            "status": "lead",
        },
    ).json()
    c2 = client.post(
        "/api/contacts",
        json={
            "name": "Bob",
            "organization_id": org["id"],
            "status": "qualified",
        },
    ).json()
    d1 = client.post(
        "/api/deals",
        json={
            "name": "T-virus",
            "organization_id": org["id"],
            "contact_id": c1["id"],
            "stage": "New",
            "value_cents": 5_000,
        },
    ).json()
    d2 = client.post(
        "/api/deals",
        json={
            "name": "G-virus",
            "organization_id": org["id"],
            "contact_id": c2["id"],
            "stage": "Qualified",
            "value_cents": 8_000,
        },
    ).json()
    client.post(
        "/api/activities",
        json={
            "type": "note",
            "contact_id": c1["id"],
            "deal_id": d1["id"],
            "description": "Initial call.",
            "happened_at": "2026-12-01T09:00:00",
        },
    )
    return {"org": org, "contacts": [c1, c2], "deals": [d1, d2]}


def test_delete_confirmation_lists_affected_records(client: TestClient) -> None:
    data = _seed_minimum(client)

    # Without confirmation the endpoint only reports what would be affected.
    response = client.delete(f"/api/organizations/{data['org']['id']}")
    assert response.status_code == 200
    assert response.json() == {"affected": {"contacts": 2, "deals": 2}}
    # Nothing has been deleted yet.
    assert client.get(f"/api/contacts/{data['contacts'][0]['id']}").status_code == 200
    assert client.get(f"/api/deals/{data['deals'][0]['id']}").status_code == 200

    # Confirmed: organization is gone, linked records stay with links cleared.
    response = client.delete(f"/api/organizations/{data['org']['id']}?confirm=true")
    assert response.status_code == 200
    assert response.json() == {"ok": True, "affected": {"contacts": 2, "deals": 2}}
    assert client.get(f"/api/organizations/{data['org']['id']}").status_code == 404

    for contact in data["contacts"]:
        record = client.get(f"/api/contacts/{contact['id']}").json()["contact"]
        assert record["organization_id"] is None, record

    for deal in data["deals"]:
        record = client.get(f"/api/deals/{deal['id']}").json()["deal"]
        assert record["organization_id"] is None, record


def test_deleting_contact_nulls_links_on_deals_and_activities(client: TestClient) -> None:
    data = _seed_minimum(client)
    contact_id = data["contacts"][0]["id"]

    response = client.delete(f"/api/contacts/{contact_id}?confirm=true")
    assert response.json()["affected"] == {"deals": 1, "activities": 1}

    deal = client.get(f"/api/deals/{data['deals'][0]['id']}").json()["deal"]
    assert deal["contact_id"] is None
    # The deal itself stays (no cascade).
    assert client.get(f"/api/deals/{data['deals'][0]['id']}").status_code == 200


def test_deleting_deal_nulls_links_on_activities(client: TestClient) -> None:
    data = _seed_minimum(client)
    deal_id = data["deals"][0]["id"]

    response = client.delete(f"/api/deals/{deal_id}?confirm=true")
    assert response.json()["affected"] == {"activities": 1}

    # Activity stays, deal link cleared (no block, no cascade).
    response = client.get("/api/activities?contact_id=" + str(data["contacts"][0]["id"]))
    assert response.status_code == 200
    activities = response.json()
    assert any(a["id"] and a["deal_id"] is None for a in activities)
