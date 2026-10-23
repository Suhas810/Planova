"""Integration tests for events, budget, tasks, vendors, and guests CRUD with database isolation."""

from datetime import date
from decimal import Decimal
import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)



# -----------------------------------------------------------------------------
# Event CRUD Tests
# -----------------------------------------------------------------------------

def test_event_lifecycle_create_read_update_delete():
    """Test full CRUD lifecycle of an event with real persistence."""
    # 1. Create
    create_payload = {
        "title": "Elena & Marcus Autumn Wedding",
        "event_type": "wedding",
        "date": "2026-11-14",
        "guest_count": 120,
        "budget_total": "18000.00",
        "currency": "USD",
        "location": "Napa Valley, CA",
        "notes": "Rustic vineyard ceremony",
    }
    create_resp = client.post("/api/v1/events", json=create_payload)
    assert create_resp.status_code == 201
    created_event = create_resp.json()
    event_id = created_event["id"]
    assert created_event["title"] == "Elena & Marcus Autumn Wedding"
    assert created_event["status"] == "planning"
    assert created_event["days_remaining"] >= 0

    # 2. List
    list_resp = client.get("/api/v1/events")
    assert list_resp.status_code == 200
    events = list_resp.json()
    assert len(events) == 1
    assert events[0]["id"] == event_id

    # 3. Get by ID
    get_resp = client.get(f"/api/v1/events/{event_id}")
    assert get_resp.status_code == 200
    assert get_resp.json()["id"] == event_id

    # 4. Update
    update_payload = {
        "title": "Elena & Marcus Fall Wedding (Updated)",
        "guest_count": 130,
        "status": "confirmed",
    }
    update_resp = client.put(f"/api/v1/events/{event_id}", json=update_payload)
    assert update_resp.status_code == 200
    updated = update_resp.json()
    assert updated["title"] == "Elena & Marcus Fall Wedding (Updated)"
    assert updated["guest_count"] == 130
    assert updated["status"] == "confirmed"

    # 5. Delete
    delete_resp = client.delete(f"/api/v1/events/{event_id}")
    assert delete_resp.status_code == 204

    # 6. Verify 404 after deletion
    get_deleted_resp = client.get(f"/api/v1/events/{event_id}")
    assert get_deleted_resp.status_code == 404


# -----------------------------------------------------------------------------
# Budget Management & Decimal Calculations Tests
# -----------------------------------------------------------------------------

def test_budget_items_and_summary_calculations():
    """Verify budget CRUD, decimal totals, and category breakdown."""
    # Create parent event
    evt_resp = client.post(
        "/api/v1/events",
        json={
            "title": "Product Launch Gala",
            "event_type": "corporate",
            "date": "2026-12-05",
            "guest_count": 200,
            "budget_total": "10000.00",
        },
    )
    event_id = evt_resp.json()["id"]

    # 1. Add Venue item
    venue_item_resp = client.post(
        f"/api/v1/events/{event_id}/budget/items",
        json={
            "category": "Venue",
            "item_name": "Auditorium Rental",
            "planned_amount": "4000.00",
            "actual_amount": "3850.00",
            "notes": "Includes AV setup",
        },
    )
    assert venue_item_resp.status_code == 201
    venue_item = venue_item_resp.json()
    assert venue_item["category"] == "Venue"
    assert venue_item["planned_amount"] == "4000.00"
    assert venue_item["actual_amount"] == "3850.00"

    # 2. Add Catering item
    catering_item_resp = client.post(
        f"/api/v1/events/{event_id}/budget/items",
        json={
            "category": "Catering",
            "item_name": "Buffet & Coffee Service",
            "planned_amount": "3500.00",
            "actual_amount": None,
        },
    )
    assert catering_item_resp.status_code == 201

    # 3. Retrieve authoritative budget summary
    summary_resp = client.get(f"/api/v1/events/{event_id}/budget")
    assert summary_resp.status_code == 200
    summary = summary_resp.json()
    assert summary["total_budget"] == "10000.00"
    assert summary["total_planned"] == "7500.00"
    assert summary["total_actual"] == "3850.00"
    # Remaining budget: 10000.00 - 3850.00 = 6150.00
    assert summary["remaining_budget"] == "6150.00"
    assert len(summary["category_breakdown"]) == 2
    assert len(summary["items"]) == 2

    # 4. Update item
    item_id = venue_item["id"]
    put_resp = client.put(
        f"/api/v1/events/{event_id}/budget/items/{item_id}",
        json={"actual_amount": "3900.00"},
    )
    assert put_resp.status_code == 200
    assert put_resp.json()["actual_amount"] == "3900.00"

    # 5. Delete item
    del_resp = client.delete(f"/api/v1/events/{event_id}/budget/items/{item_id}")
    assert del_resp.status_code == 204

    # Verify summary updated
    summary_after = client.get(f"/api/v1/events/{event_id}/budget").json()
    assert len(summary_after["items"]) == 1
    assert summary_after["total_planned"] == "3500.00"


# -----------------------------------------------------------------------------
# Tasks & AI Checklist Batch Import Tests
# -----------------------------------------------------------------------------

def test_tasks_crud_and_batch_import():
    """Verify task operations and importing checklist items from an AI plan."""
    evt_resp = client.post(
        "/api/v1/events",
        json={
            "title": "Anniversary Dinner",
            "event_type": "anniversary",
            "date": "2026-11-20",
            "guest_count": 30,
            "budget_total": "2000.00",
        },
    )
    event_id = evt_resp.json()["id"]

    # 1. Single Task creation
    task_resp = client.post(
        f"/api/v1/events/{event_id}/tasks",
        json={
            "title": "Reserve private dining room",
            "priority": "high",
            "category": "Venue",
        },
    )
    assert task_resp.status_code == 201
    task = task_resp.json()
    assert task["is_completed"] is False
    assert task["priority"] == "high"

    # 2. Toggle completion
    task_id = task["id"]
    toggle_resp = client.put(
        f"/api/v1/events/{event_id}/tasks/{task_id}",
        json={"is_completed": True},
    )
    assert toggle_resp.status_code == 200
    assert toggle_resp.json()["is_completed"] is True
    assert toggle_resp.json()["status"] == "completed"

    # 3. Batch import from AI Plan checklist
    batch_resp = client.post(
        f"/api/v1/events/{event_id}/tasks/import-plan",
        json={
            "tasks": [
                {"title": "Order custom floral centerpiece", "priority": "medium", "category": "Decor"},
                {"title": "Confirm guest dietary restrictions", "priority": "urgent", "category": "Guests"},
            ]
        },
    )
    assert batch_resp.status_code == 201
    imported = batch_resp.json()
    assert len(imported) == 2

    # 4. List all tasks
    list_tasks_resp = client.get(f"/api/v1/events/{event_id}/tasks")
    assert list_tasks_resp.status_code == 200
    assert len(list_tasks_resp.json()) == 3


# -----------------------------------------------------------------------------
# Vendors & Guests Tests
# -----------------------------------------------------------------------------

def test_vendors_and_guests_crud():
    """Verify vendor directory and guest list with RSVP status."""
    evt_resp = client.post(
        "/api/v1/events",
        json={
            "title": "Graduation Celebration",
            "event_type": "birthday",
            "date": "2026-11-30",
            "guest_count": 50,
            "budget_total": "3000.00",
        },
    )
    event_id = evt_resp.json()["id"]

    # 1. Create Vendor
    v_resp = client.post(
        f"/api/v1/events/{event_id}/vendors",
        json={
            "name": "Sweet Treats Bakery",
            "category": "Bakery",
            "email": "orders@sweettreats.example.com",
            "estimated_cost": "450.00",
            "status": "contacted",
        },
    )
    assert v_resp.status_code == 201
    vendor = v_resp.json()
    assert vendor["status"] == "contacted"

    # 2. Update Vendor to Booked
    vendor_id = vendor["id"]
    put_v = client.put(
        f"/api/v1/events/{event_id}/vendors/{vendor_id}",
        json={"status": "booked", "actual_cost": "425.00"},
    )
    assert put_v.status_code == 200
    assert put_v.json()["status"] == "booked"
    assert put_v.json()["actual_cost"] == "425.00"

    # 3. Create Guest
    g_resp = client.post(
        f"/api/v1/events/{event_id}/guests",
        json={
            "name": "Sarah Connor",
            "email": "sarah@example.com",
            "rsvp_status": "attending",
            "plus_ones": 1,
            "dietary_notes": "Vegetarian",
        },
    )
    assert g_resp.status_code == 201
    guest = g_resp.json()
    assert guest["plus_ones"] == 1
    assert guest["rsvp_status"] == "attending"

    # 4. Update Guest RSVP
    guest_id = guest["id"]
    put_g = client.put(
        f"/api/v1/events/{event_id}/guests/{guest_id}",
        json={"rsvp_status": "declined"},
    )
    assert put_g.status_code == 200
    assert put_g.json()["rsvp_status"] == "declined"

    # 5. Cascading deletion test
    del_evt = client.delete(f"/api/v1/events/{event_id}")
    assert del_evt.status_code == 204

    # Verify event and children are gone
    assert client.get(f"/api/v1/events/{event_id}").status_code == 404
    assert client.get(f"/api/v1/events/{event_id}/vendors").status_code == 404
    assert client.get(f"/api/v1/events/{event_id}/guests").status_code == 404
