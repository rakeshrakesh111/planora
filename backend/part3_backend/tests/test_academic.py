from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app

engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
Session = sessionmaker(bind=engine, autoflush=False, autocommit=False)


@pytest.fixture()
def client() -> Generator[TestClient, None, None]:
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = Session()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


def register_and_login(client: TestClient, email: str) -> dict[str, str]:
    response = client.post("/api/auth/register", json={
        "full_name": "Academic Test Student",
        "email": email,
        "password": "secure-test-password",
    })
    assert response.status_code == 201
    login = client.post("/api/auth/login", json={
        "email": email,
        "password": "secure-test-password",
    })
    assert login.status_code == 200
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


def test_academic_routes_require_authentication(client: TestClient):
    response = client.get("/api/subjects")
    assert response.status_code == 401


def test_academic_resources_create_list_update_delete(client: TestClient):
    headers = register_and_login(client, "academic@example.com")

    subject = client.post("/api/subjects", headers=headers, json={
        "name": "Discrete Mathematics", "code": "CSE203"
    })
    assert subject.status_code == 201
    subject_id = subject.json()["id"]
    assert client.get("/api/subjects", headers=headers).json()[0]["name"] == "Discrete Mathematics"

    timetable = client.post("/api/timetable", headers=headers, json={
        "subject_id": subject_id, "day_of_week": 0,
        "start_time": "09:00:00", "end_time": "10:00:00", "location": "Room 101"
    })
    assert timetable.status_code == 201

    overlap = client.post("/api/timetable", headers=headers, json={
        "subject_id": subject_id, "day_of_week": 0,
        "start_time": "09:30:00", "end_time": "10:30:00"
    })
    assert overlap.status_code == 409

    adjacent = client.post("/api/timetable", headers=headers, json={
        "subject_id": subject_id, "day_of_week": 0,
        "start_time": "10:00:00", "end_time": "11:00:00"
    })
    assert adjacent.status_code == 201

    syllabus = client.post("/api/syllabus", headers=headers, json={
        "subject_id": subject_id, "title": "Graph Theory"
    })
    assert syllabus.status_code == 201

    task = client.post("/api/tasks", headers=headers, json={
        "subject_id": subject_id, "title": "Practice graph problems",
        "estimated_minutes": 45, "priority": "high"
    })
    assert task.status_code == 201
    task_id = task.json()["id"]
    invalid_priority = client.patch(
        f"/api/tasks/{task_id}", headers=headers, json={"priority": "whenever"}
    )
    assert invalid_priority.status_code == 422
    invalid_status = client.post("/api/tasks", headers=headers, json={
        "title": "Invalid task status", "status": "finished-ish"
    })
    assert invalid_status.status_code == 422
    invalid_status_patch = client.patch(
        f"/api/tasks/{task_id}", headers=headers, json={"status": "finished-ish"}
    )
    assert invalid_status_patch.status_code == 422
    invalid_syllabus = client.post("/api/syllabus", headers=headers, json={
        "subject_id": subject_id, "title": "Invalid syllabus state", "status": "done"
    })
    assert invalid_syllabus.status_code == 422
    invalid_syllabus_priority = client.post("/api/syllabus", headers=headers, json={
        "subject_id": subject_id, "title": "Invalid syllabus priority", "priority": "whenever"
    })
    assert invalid_syllabus_priority.status_code == 422

    patched = client.patch(f"/api/tasks/{task_id}", headers=headers, json={"status": "completed"})
    assert patched.status_code == 200
    assert patched.json()["status"] == "completed"

    exam = client.post("/api/exams", headers=headers, json={
        "subject_id": subject_id, "title": "Mid Semester",
        "exam_date": "2027-01-20", "exam_type": "midterm"
    })
    assert exam.status_code == 201

    revision = client.post("/api/revision-plans", headers=headers, json={
        "subject_id": subject_id, "title": "Revise graph theory",
        "scheduled_for": "2027-01-18T17:00:00", "duration_minutes": 60
    })
    assert revision.status_code == 201

    target = client.post("/api/targets", headers=headers, json={
        "title": "Complete Unit 1", "target_date": "2027-01-19"
    })
    assert target.status_code == 201

    deleted = client.delete(f"/api/tasks/{task_id}", headers=headers)
    assert deleted.status_code == 200
    assert client.get(f"/api/tasks/{task_id}", headers=headers).status_code == 404


def test_users_cannot_access_each_others_subjects(client: TestClient):
    first = register_and_login(client, "first@example.com")
    second = register_and_login(client, "second@example.com")
    created = client.post("/api/subjects", headers=first, json={"name": "Private Subject"})
    subject_id = created.json()["id"]

    assert client.get(f"/api/subjects/{subject_id}", headers=second).status_code == 404
    assert client.patch(
        f"/api/subjects/{subject_id}", headers=second, json={"name": "Changed"}
    ).status_code == 404
    assert client.delete(f"/api/subjects/{subject_id}", headers=second).status_code == 404


def test_users_cannot_access_each_others_academic_records(client: TestClient):
    owner = register_and_login(client, "records-owner@example.com")
    stranger = register_and_login(client, "records-stranger@example.com")

    subject = client.post(
        "/api/subjects", headers=owner, json={"name": "Private subject"}
    )
    assert subject.status_code == 201
    subject_id = subject.json()["id"]

    resources = [
        ("/api/timetable", {
            "subject_id": subject_id, "day_of_week": 1,
            "start_time": "09:00:00", "end_time": "10:00:00",
        }),
        ("/api/syllabus", {"subject_id": subject_id, "title": "Private topic"}),
        ("/api/tasks", {"subject_id": subject_id, "title": "Private task"}),
        ("/api/exams", {
            "subject_id": subject_id, "title": "Private exam", "exam_date": "2027-02-01",
        }),
        ("/api/revision-plans", {
            "subject_id": subject_id, "title": "Private revision",
            "scheduled_for": "2027-02-01T17:00:00",
        }),
        ("/api/targets", {"title": "Private target", "target_date": "2027-02-10"}),
    ]

    for path, payload in resources:
        created = client.post(path, headers=owner, json=payload)
        assert created.status_code == 201, f"Could not create test record at {path}"
        item_id = created.json()["id"]

        assert client.get(f"{path}/{item_id}", headers=stranger).status_code == 404
        assert client.patch(
            f"{path}/{item_id}", headers=stranger, json={"title": "Tampered"}
        ).status_code == 404
        assert client.delete(f"{path}/{item_id}", headers=stranger).status_code == 404


def test_users_cannot_attach_another_users_subject(client: TestClient):
    owner = register_and_login(client, "subject-owner@example.com")
    stranger = register_and_login(client, "subject-stranger@example.com")
    subject = client.post(
        "/api/subjects", headers=owner, json={"name": "Not yours"}
    )
    subject_id = subject.json()["id"]

    attempts = [
        ("/api/timetable", {
            "subject_id": subject_id, "day_of_week": 2,
            "start_time": "11:00:00", "end_time": "12:00:00",
        }),
        ("/api/syllabus", {"subject_id": subject_id, "title": "Foreign topic"}),
        ("/api/tasks", {"subject_id": subject_id, "title": "Foreign task"}),
        ("/api/exams", {
            "subject_id": subject_id, "title": "Foreign exam", "exam_date": "2027-02-01",
        }),
        ("/api/revision-plans", {
            "subject_id": subject_id, "title": "Foreign revision",
            "scheduled_for": "2027-02-01T17:00:00",
        }),
    ]

    for path, payload in attempts:
        response = client.post(path, headers=stranger, json=payload)
        assert response.status_code == 404, f"Foreign subject was accepted by {path}"
