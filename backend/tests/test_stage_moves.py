"""Stage-move probability tests.

Why: a deal takes its new stage's default probability when it moves, but a
hand-set probability is kept until the stage changes (FR-10). Without the
``probability_is_default`` flag, moving a deal back and forth would silently
destroy the user's manual setting — exactly the kind of data corruption a
salesperson would never notice until a forecast is wrong.
"""

from __future__ import annotations

from fastapi.testclient import TestClient


def _create_deal(client: TestClient, stage: str = "New") -> dict:
    response = client.post(
        "/api/deals",
        json={
            "name": "Pipeline deal",
            "stage": stage,
            "value_cents": 10_000,
        },
    )
    assert response.status_code == 201
    return response.json()


def test_moving_stages_applies_default_probability(client: TestClient) -> None:
    deal = _create_deal(client, "New")
    assert deal["probability"] == 10
    assert deal["probability_is_default"] is True

    response = client.patch("/api/deals/1", json={"stage": "Qualified"})
    assert response.status_code == 200
    updated = response.json()
    assert updated["stage"] == "Qualified"
    assert updated["probability"] == 25
    assert updated["probability_is_default"] is True

    response = client.patch("/api/deals/1", json={"stage": "Won"})
    assert response.json()["probability"] == 100


def test_hand_set_probability_is_kept_until_stage_changes(client: TestClient) -> None:
    _create_deal(client, "New")

    # Hand-setting the probability on the same stage keeps the manual value.
    response = client.patch("/api/deals/1", json={"probability": 42})
    assert response.json()["probability_is_default"] is False
    assert response.json()["probability"] == 42

    # Moving stages now replaces it with the new stage's default.
    response = client.patch("/api/deals/1", json={"stage": "Proposal"})
    assert response.json()["probability"] == 50
    assert response.json()["probability_is_default"] is True

    # Moving back to New restores New's default — the earlier manual 42% is gone.
    response = client.patch("/api/deals/1", json={"stage": "New"})
    assert response.json()["probability"] == 10


def test_explicit_probability_with_stage_change_stays_manual(client: TestClient) -> None:
    _create_deal(client, "New")

    response = client.patch("/api/deals/1", json={"stage": "Negotiation", "probability": 90})
    updated = response.json()
    assert updated["probability"] == 90
    assert updated["probability_is_default"] is False


def test_stage_move_records_activity_entry(client: TestClient) -> None:
    _create_deal(client, "New")
    client.patch("/api/deals/1", json={"stage": "Qualified"})
    client.patch("/api/deals/1", json={"stage": "Proposal"})

    response = client.get("/api/activities?deal_id=1")
    assert response.status_code == 200
    descriptions = [a["description"] for a in response.json()]
    assert "Moved from New to Qualified" in descriptions
    assert "Moved from Qualified to Proposal" in descriptions
    # Newest first (FR-12).
    assert descriptions[0] == "Moved from Qualified to Proposal"
