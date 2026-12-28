"""Kanban order persistence tests.

Why: a card dropped anywhere in a column must stay there after a refresh
(FR-14). DOM order alone is lost on reload, so ``deals.ord`` is scoped to
``(stage)`` and persisted through ``POST /api/deals/reorder``.
"""

from __future__ import annotations

from fastapi.testclient import TestClient


def _create_deals(client: TestClient, names: list[str], stage: str = "New") -> list[int]:
    ids = []
    for name in names:
        response = client.post(
            "/api/deals", json={"name": name, "stage": stage, "value_cents": 1000}
        )
        assert response.status_code == 201
        ids.append(response.json()["id"])
    return ids


def test_reorder_persists_ord_within_stage(client: TestClient) -> None:
    ids = _create_deals(client, ["First", "Second", "Third"])
    # Initial order is creation order: ord 0, 1, 2.
    response = client.get("/api/deals?stage=New&sort=ord")
    assert [d["name"] for d in response.json()] == ["First", "Second", "Third"]

    # User drags Third to the top of the column.
    response = client.post("/api/deals/reorder", json={"New": [ids[2], ids[0], ids[1]]})
    assert response.status_code == 200

    response = client.get("/api/deals?stage=New&sort=ord")
    assert [d["name"] for d in response.json()] == ["Third", "First", "Second"]

    # Reorder endpoint updates the stage too, so a card can move columns in one call.
    response = client.post(
        "/api/deals/reorder",
        json={
            "New": [ids[0], ids[1]],
            "Qualified": [ids[2]],
        },
    )
    assert response.status_code == 200

    new_deals = client.get("/api/deals?stage=Qualified").json()
    assert [d["name"] for d in new_deals] == ["Third"]
    assert new_deals[0]["ord"] == 0
    remaining = client.get("/api/deals?stage=New").json()
    assert [d["name"] for d in remaining] == ["First", "Second"]
