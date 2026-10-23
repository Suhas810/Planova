from datetime import date, timedelta
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_list_events():
    """Verify listing existing events returns HTTP 200 and a list."""
    # Seed sample events for test
    client.post("/api/v1/events", json={
        "title": "Seed Event 1",
        "event_type": "wedding",
        "date": (date.today() + timedelta(days=30)).isoformat(),
        "guest_count": 50,
        "budget_total": "5000.00",
    })
    client.post("/api/v1/events", json={
        "title": "Seed Event 2",
        "event_type": "birthday",
        "date": (date.today() + timedelta(days=45)).isoformat(),
        "guest_count": 25,
        "budget_total": "2000.00",
    })
    response = client.get("/api/v1/events")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 2



def test_create_event_success():
    """Verify creating a valid event returns HTTP 201 with generated ID."""
    future_date = (date.today() + timedelta(days=60)).isoformat()
    payload = {
        "title": "Grand Gala Celebration",
        "event_type": "gala",
        "date": future_date,
        "guest_count": 150,
        "budget_total": "25000.00",
        "location": "Metropolitan Ballroom",
        "notes": "Black tie charity gala.",
    }
    response = client.post("/api/v1/events", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Grand Gala Celebration"
    assert data["guest_count"] == 150
    assert data["status"] == "planning"
    assert data["days_remaining"] > 0
    assert "id" in data


def test_create_event_past_date_fails():
    """Verify creating an event with a past date returns HTTP 422."""
    past_date = (date.today() - timedelta(days=10)).isoformat()
    payload = {
        "title": "Retro Past Party",
        "event_type": "birthday",
        "date": past_date,
        "guest_count": 20,
        "budget_total": "1000.00",
    }
    response = client.post("/api/v1/events", json=payload)
    assert response.status_code == 422


def test_create_event_zero_guest_count_fails():
    """Verify creating an event with 0 guests returns HTTP 422."""
    future_date = (date.today() + timedelta(days=30)).isoformat()
    payload = {
        "title": "Ghost Party",
        "event_type": "dinner_party",
        "date": future_date,
        "guest_count": 0,
        "budget_total": "500.00",
    }
    response = client.post("/api/v1/events", json=payload)
    assert response.status_code == 422


def test_create_event_blank_title_fails():
    """Verify blank title returns HTTP 422."""
    future_date = (date.today() + timedelta(days=30)).isoformat()
    payload = {
        "title": "   ",
        "event_type": "corporate",
        "date": future_date,
        "guest_count": 50,
        "budget_total": "5000.00",
    }
    response = client.post("/api/v1/events", json=payload)
    assert response.status_code == 422
