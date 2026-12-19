"""Dashboard aggregation tests.

Why: the dashboard figures must match the data (success criterion 6) — a
salesperson glances at KPIs and charts to decide what to work on, so
overstated pipeline or missing follow-ups would mislead them.
"""

from __future__ import annotations

from fastapi.testclient import TestClient

from backend.app.seed import seed as _seed


def _expected_kpis() -> dict:
    # Values must stay in sync with backend/app/seed.py (FR-6 sample data).
    return {
        "open_deals": 8,
        "open_pipeline_value_cents": 169_000,
        "expected_revenue_cents": 79_950,
        "won_revenue_cents": 102_000,
    }


def test_dashboard_matches_seed_data(client: TestClient) -> None:
    org_resp = client.post("/api/organizations", json={"name": "Tmp", "industry": "X"})
    org_id = org_resp.json()["id"]
    _seed(client.app.state.engine)

    response = client.get("/api/dashboard")
    assert response.status_code == 200
    body = response.json()

    assert body["kpis"] == _expected_kpis(), body["kpis"]

    # Line chart: revenue won month by month — October and November 2026 deals.
    months = {m["month"] for m in body["monthly_won"]}
    assert "2026-10" in months
    assert "2026-11" in months
    nov = next(m for m in body["monthly_won"] if m["month"] == "2026-11")
    assert nov["revenue_cents"] == 34_000  # 22_000 + 12_000

    # Bar chart / funnel: every stage present with its open value.
    stages = {f["stage"] for f in body["funnel"]}
    assert stages == {"New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"}

    # Recent activity exists and is newest first.
    activities = body["recent_activity"]
    assert len(activities) > 0
    happened = [a["happened_at"] for a in activities]
    assert happened == sorted(happened, reverse=True)

    # Follow-ups: some overdue, some upcoming (FR-13).
    assert len(body["follow_ups"]["overdue"]) >= 1
    assert len(body["follow_ups"]["upcoming"]) >= 1
    for item in body["follow_ups"]["overdue"]:
        assert item["done"] is False
    assert not any(a["done"] for a in body["follow_ups"]["upcoming"])
