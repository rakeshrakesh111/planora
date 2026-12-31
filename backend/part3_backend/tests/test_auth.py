from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app

test_engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestSession = sessionmaker(bind=test_engine, autoflush=False, autocommit=False)


@pytest.fixture()
def client() -> Generator[TestClient, None, None]:
    Base.metadata.create_all(bind=test_engine)

    def override_get_db():
        db = TestSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=test_engine)


def test_health(client: TestClient):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["app"] == "PLANORA"


def test_register_login_and_current_user(client: TestClient):
    registration = client.post(
        "/api/auth/register",
        json={
            "full_name": "Test Student",
            "email": "student@example.com",
            "password": "secure-test-password",
        },
    )
    assert registration.status_code == 201
    assert registration.json()["email"] == "student@example.com"
    assert "password_hash" not in registration.json()

    duplicate = client.post(
        "/api/auth/register",
        json={
            "full_name": "Test Student",
            "email": "student@example.com",
            "password": "secure-test-password",
        },
    )
    assert duplicate.status_code == 409

    login = client.post(
        "/api/auth/login",
        json={"email": "student@example.com", "password": "secure-test-password"},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["full_name"] == "Test Student"
    assert me.json()["profile"] is not None


def test_login_rejects_wrong_password(client: TestClient):
    client.post(
        "/api/auth/register",
        json={
            "full_name": "Test Student",
            "email": "student2@example.com",
            "password": "secure-test-password",
        },
    )
    response = client.post(
        "/api/auth/login",
        json={"email": "student2@example.com", "password": "incorrect-password"},
    )
    assert response.status_code == 401


def test_student_can_update_own_profile(client: TestClient):
    registration = client.post("/api/auth/register", json={
        "full_name": "Test Student", "email": "profile@example.com",
        "password": "secure-test-password",
    })
    assert registration.status_code == 201
    login = client.post("/api/auth/login", json={
        "email": "profile@example.com", "password": "secure-test-password",
    })
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    updated = client.patch("/api/auth/me", headers=headers, json={
        "full_name": "Updated Student", "institution": "SRM University AP",
        "course": "B.Tech CSE AI & ML", "semester": 3,
    })
    assert updated.status_code == 200
    assert updated.json()["full_name"] == "Updated Student"
    assert updated.json()["profile"]["institution"] == "SRM University AP"
    assert updated.json()["profile"]["semester"] == 3


def register_and_login(client: TestClient, name: str, email: str) -> dict[str, str]:
    registration = client.post("/api/auth/register", json={
        "full_name": name,
        "email": email,
        "password": "secure-test-password",
    })
    assert registration.status_code == 201
    login = client.post("/api/auth/login", json={
        "email": email,
        "password": "secure-test-password",
    })
    assert login.status_code == 200
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


def test_academic_records_are_isolated_between_students(client: TestClient):
    student_a = register_and_login(client, "Student A", "student-a@example.com")
    student_b = register_and_login(client, "Student B", "student-b@example.com")

    created = client.post("/api/subjects", headers=student_a, json={
        "name": "Mathematics",
        "code": "MATH101",
    })
    assert created.status_code == 201
    subject_id = created.json()["id"]

    # A student's private record must not be visible or mutable by another account.
    assert client.get(f"/api/subjects/{subject_id}", headers=student_b).status_code == 404
    assert client.patch(
        f"/api/subjects/{subject_id}", headers=student_b,
        json={"name": "Changed by another student"},
    ).status_code == 404
    assert client.delete(f"/api/subjects/{subject_id}", headers=student_b).status_code == 404
    assert client.get("/api/subjects", headers=student_b).json() == []

    # Foreign-owned subject IDs must also be rejected on record creation.
    foreign_task = client.post("/api/tasks", headers=student_b, json={
        "subject_id": subject_id,
        "title": "Attempt to attach a task to another student's subject",
    })
    assert foreign_task.status_code == 404

    own_task = client.post("/api/tasks", headers=student_b, json={
        "title": "My own task",
        "estimated_minutes": 30,
    })
    assert own_task.status_code == 201
    assert client.get("/api/tasks", headers=student_a).json() == []
    assert len(client.get("/api/tasks", headers=student_b).json()) == 1


def test_planner_endpoints_do_not_expose_another_students_plan(client: TestClient):
    student_a = register_and_login(client, "Planner A", "planner-a@example.com")
    student_b = register_and_login(client, "Planner B", "planner-b@example.com")

    task = client.post("/api/tasks", headers=student_a, json={
        "title": "Prepare for exam",
        "estimated_minutes": 30,
    })
    assert task.status_code == 201

    plan = client.post("/api/planner/generate", headers=student_a, json={
        "start_date": "2027-01-04",
        "end_date": "2027-01-04",
        "day_start": "09:00:00",
        "day_end": "12:00:00",
    })
    assert plan.status_code == 200
    assert plan.json()["session_count"] >= 1
    session_id = plan.json()["sessions"][0]["id"]

    assert client.get("/api/planner/plans", headers=student_b).json() == []
    assert client.patch(
        f"/api/planner/sessions/{session_id}/status",
        headers=student_b,
        json={"status": "completed"},
    ).status_code == 404
    assert client.post(
        f"/api/planner/sessions/{session_id}/reschedule",
        headers=student_b,
        json={"start_date": "2027-01-05"},
    ).status_code == 404


def test_private_endpoints_require_authentication(client: TestClient):
    for path in (
        "/api/auth/me",
        "/api/subjects",
        "/api/tasks",
        "/api/planner/plans",
        "/api/analytics/weekly",
        "/api/reminders",
    ):
        response = client.get(path)
        assert response.status_code == 401, path


def test_task_validation_rejects_invalid_duration_and_status(client: TestClient):
    headers = register_and_login(client, "Validation Student", "validation@example.com")

    too_short = client.post("/api/tasks", headers=headers, json={
        "title": "Invalid duration",
        "estimated_minutes": 0,
    })
    assert too_short.status_code == 422

    invalid_status = client.post("/api/tasks", headers=headers, json={
        "title": "Invalid status",
        "status": "secretly_completed",
    })
    assert invalid_status.status_code == 422


def test_timetable_rejects_invalid_and_overlapping_slots(client: TestClient):
    headers = register_and_login(client, "Timetable Student", "timetable@example.com")

    invalid = client.post("/api/timetable", headers=headers, json={
        "day_of_week": 1,
        "start_time": "11:00:00",
        "end_time": "10:00:00",
    })
    assert invalid.status_code == 422

    first = client.post("/api/timetable", headers=headers, json={
        "day_of_week": 1,
        "start_time": "09:00:00",
        "end_time": "10:30:00",
    })
    assert first.status_code == 201

    overlap = client.post("/api/timetable", headers=headers, json={
        "day_of_week": 1,
        "start_time": "10:00:00",
        "end_time": "11:00:00",
    })
    assert overlap.status_code == 409

    adjacent = client.post("/api/timetable", headers=headers, json={
        "day_of_week": 1,
        "start_time": "10:30:00",
        "end_time": "11:30:00",
    })
    assert adjacent.status_code == 201


def test_analytics_and_reminders_are_scoped_to_signed_in_student(client: TestClient):
    student_a = register_and_login(client, "Analytics A", "analytics-a@example.com")
    student_b = register_and_login(client, "Analytics B", "analytics-b@example.com")

    task = client.post("/api/tasks", headers=student_a, json={
        "title": "Private upcoming task",
        "due_date": "2027-01-10",
        "estimated_minutes": 45,
    })
    assert task.status_code == 201

    reminders_a = client.get("/api/reminders", headers=student_a)
    reminders_b = client.get("/api/reminders", headers=student_b)
    assert reminders_a.status_code == 200
    assert reminders_b.status_code == 200
    assert any(item["title"] == "Private upcoming task" for item in reminders_a.json()["items"])
    assert all(item["title"] != "Private upcoming task" for item in reminders_b.json()["items"])

    analytics_a = client.get("/api/analytics/weekly", headers=student_a)
    analytics_b = client.get("/api/analytics/weekly", headers=student_b)
    assert analytics_a.status_code == 200
    assert analytics_b.status_code == 200
    assert analytics_a.json()["active_tasks"] == 1
    assert analytics_b.json()["active_tasks"] == 0


def test_planner_rejects_invalid_date_range_and_day_window(client: TestClient):
    headers = register_and_login(client, "Planner Validation", "planner-validation@example.com")

    reversed_range = client.post("/api/planner/generate", headers=headers, json={
        "start_date": "2027-01-05",
        "end_date": "2027-01-04",
    })
    assert reversed_range.status_code == 422

    oversized_range = client.post("/api/planner/generate", headers=headers, json={
        "start_date": "2027-01-01",
        "end_date": "2027-02-02",
    })
    assert oversized_range.status_code == 422

    invalid_window = client.post("/api/planner/generate", headers=headers, json={
        "start_date": "2027-01-04",
        "end_date": "2027-01-04",
        "day_start": "18:00:00",
        "day_end": "09:00:00",
    })
    assert invalid_window.status_code == 422
