"""Integration tests verifying user data isolation and cross-account authorization boundaries."""

import pytest
from fastapi.testclient import TestClient

from app.core.deps import get_current_user
from app.main import app

client = TestClient(app)


@pytest.fixture(autouse=True)
def restore_real_auth():
    """Ensure real get_current_user dependency runs to test real isolation."""
    app.dependency_overrides.pop(get_current_user, None)
    yield


def test_cross_user_event_and_child_resource_isolation():
    """
    Verify complete tenant isolation between User A and User B.
    User A cannot view, update, delete, or access child items of User B's events.
    """
    # 1. Register User A
    user_a_resp = client.post("/api/v1/auth/signup", json={
        "email": "user_a@planova.ai",
        "password": "Password123!",
        "full_name": "Alice Planner",
    })
    token_a = user_a_resp.json()["access_token"]
    headers_a = {"Authorization": f"Bearer {token_a}"}

    # 2. Register User B
    user_b_resp = client.post("/api/v1/auth/signup", json={
        "email": "user_b@planova.ai",
        "password": "Password456!",
        "full_name": "Bob Planner",
    })
    token_b = user_b_resp.json()["access_token"]
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # 3. User A creates Event A
    event_a_payload = {
        "title": "Alice Private Gala",
        "event_type": "gala",
        "date": "2026-11-20",
        "guest_count": 80,
        "budget_total": "12000.00",
        "location": "Skyline Lounge",
    }
    create_a_resp = client.post("/api/v1/events", json=event_a_payload, headers=headers_a)
    assert create_a_resp.status_code == 201
    event_a_id = create_a_resp.json()["id"]

    # 4. User B creates Event B
    event_b_payload = {
        "title": "Bob Tech Conference",
        "event_type": "corporate",
        "date": "2026-12-10",
        "guest_count": 200,
        "budget_total": "30000.00",
        "location": "Convention Center",
    }
    create_b_resp = client.post("/api/v1/events", json=event_b_payload, headers=headers_b)
    assert create_b_resp.status_code == 201
    event_b_id = create_b_resp.json()["id"]

    # 5. User A lists events -> Sees ONLY Event A
    list_a_resp = client.get("/api/v1/events", headers=headers_a)
    assert list_a_resp.status_code == 200
    events_a = list_a_resp.json()
    assert len(events_a) == 1
    assert events_a[0]["id"] == event_a_id
    assert events_a[0]["title"] == "Alice Private Gala"

    # 6. User B lists events -> Sees ONLY Event B
    list_b_resp = client.get("/api/v1/events", headers=headers_b)
    assert list_b_resp.status_code == 200
    events_b = list_b_resp.json()
    assert len(events_b) == 1
    assert events_b[0]["id"] == event_b_id
    assert events_b[0]["title"] == "Bob Tech Conference"

    # 7. User B tries to read User A's event -> 404 Not Found
    get_cross_resp = client.get(f"/api/v1/events/{event_a_id}", headers=headers_b)
    assert get_cross_resp.status_code == 404

    # 8. User B tries to update User A's event -> 404 Not Found
    update_cross_resp = client.put(
        f"/api/v1/events/{event_a_id}",
        json={"title": "Hacked Title"},
        headers=headers_b,
    )
    assert update_cross_resp.status_code == 404

    # 9. User B tries to delete User A's event -> 404 Not Found
    del_cross_resp = client.delete(f"/api/v1/events/{event_a_id}", headers=headers_b)
    assert del_cross_resp.status_code == 404

    # 10. User A adds budget item to Event A
    item_payload = {
        "category": "Catering",
        "item_name": "Artisan Hors d'oeuvres",
        "planned_amount": 2500,
    }
    add_item_resp = client.post(
        f"/api/v1/events/{event_a_id}/budget/items",
        json=item_payload,
        headers=headers_a,
    )
    assert add_item_resp.status_code == 201

    # 11. User B tries to inspect User A's budget -> 404 Not Found
    get_budget_cross = client.get(f"/api/v1/events/{event_a_id}/budget", headers=headers_b)
    assert get_budget_cross.status_code == 404

    # 12. User B tries to add a budget item to User A's event -> 404 Not Found
    add_budget_cross = client.post(
        f"/api/v1/events/{event_a_id}/budget/items",
        json={"category": "Audio", "item_name": "Speakers", "planned_amount": 500},
        headers=headers_b,
    )
    assert add_budget_cross.status_code == 404

    # 13. User B tries to access User A's tasks, vendors, guests -> all 404
    assert client.get(f"/api/v1/events/{event_a_id}/tasks", headers=headers_b).status_code == 404
    assert client.get(f"/api/v1/events/{event_a_id}/vendors", headers=headers_b).status_code == 404
    assert client.get(f"/api/v1/events/{event_a_id}/guests", headers=headers_b).status_code == 404

    # 14. Unauthenticated access to /events without Bearer token -> 401 Unauthorized
    assert client.get("/api/v1/events").status_code == 401
    assert client.post("/api/v1/events", json=event_a_payload).status_code == 401
