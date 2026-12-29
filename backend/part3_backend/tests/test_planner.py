from collections.abc import Generator

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app

engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
Session = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def auth_headers(client: TestClient) -> dict[str, str]:
    client.post("/api/auth/register", json={
        "full_name": "Planner Student",
        "email": "planner@example.com",
        "password": "secure-test-password",
    })
    login = client.post("/api/auth/login", json={
        "email": "planner@example.com",
        "password": "secure-test-password",
    })
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


def setup_client():
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = Session()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db


def teardown_client():
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


def test_generate_plan_uses_free_time_and_preserves_existing_data():
    setup_client()
    try:
        with TestClient(app) as client:
            headers = auth_headers(client)
            subject = client.post("/api/subjects", headers=headers, json={"name": "Algorithms"}).json()
            timetable = client.post("/api/timetable", headers=headers, json={
                "subject_id": subject["id"], "day_of_week": 0,
                "start_time": "09:00:00", "end_time": "10:00:00"
            })
            task_response = client.post("/api/tasks", headers=headers, json={
                "subject_id": subject["id"], "title": "Prepare sorting notes",
                "estimated_minutes": 120, "priority": "high"
            })
            assert task_response.status_code == 201
            task = task_response.json()
            response = client.post("/api/planner/generate", headers=headers, json={
                "start_date": "2027-01-04", "end_date": "2027-01-04",
                "day_start": "08:00:00", "day_end": "12:00:00",
                "max_session_minutes": 60, "break_minutes": 0
            })
            assert response.status_code == 200
            result = response.json()
            assert result["session_count"] == 2
            assert result["scheduled_minutes"] == 120
            assert all(
                not (item["start_time"] < "10:00" and item["end_time"] > "09:00")
                for item in result["sessions"]
            )
            assert result["unscheduled_tasks"] == []
            assert client.get(f"/api/tasks/{task['id']}", headers=headers).json()["status"] == "pending"
            assert timetable.status_code == 201
    finally:
        teardown_client()


def test_generate_plan_requires_authentication():
    setup_client()
    try:
        with TestClient(app) as client:
            response = client.post("/api/planner/generate", json={
                "start_date": "2027-01-04", "end_date": "2027-01-04"
            })
            assert response.status_code == 401
    finally:
        teardown_client()
