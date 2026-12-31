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
            saved = client.get("/api/planner/plans", headers=headers)
            assert saved.status_code == 200
            assert len(saved.json()) == 1
            assert len(saved.json()[0]["sessions"]) == 2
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


def test_missed_session_can_be_rescheduled():
    setup_client()
    try:
        with TestClient(app) as client:
            headers = auth_headers(client)
            client.post("/api/tasks", headers=headers, json={
                "title": "Revise graphs", "estimated_minutes": 45, "priority": "high"
            })
            generated = client.post("/api/planner/generate", headers=headers, json={
                "start_date": "2027-01-04", "end_date": "2027-01-04",
                "day_start": "08:00:00", "day_end": "10:00:00",
                "max_session_minutes": 60, "break_minutes": 0
            })
            assert generated.status_code == 200
            session_id = generated.json()["sessions"][0]["id"]

            missed = client.patch(
                f"/api/planner/sessions/{session_id}/status",
                headers=headers, json={"status": "missed"},
            )
            assert missed.status_code == 200
            assert missed.json()["status"] == "missed"

            moved = client.post(
                f"/api/planner/sessions/{session_id}/reschedule",
                headers=headers,
                json={
                    "start_date": "2027-01-05", "days_ahead": 3,
                    "day_start": "08:00:00", "day_end": "10:00:00",
                },
            )
            assert moved.status_code == 200
            assert moved.json()["session"]["date"] == "2027-01-05"
            assert moved.json()["session"]["status"] == "planned"
            assert moved.json()["session"]["start_time"] == "08:00"
    finally:
        teardown_client()

def test_new_plan_does_not_overlap_existing_saved_sessions():
    setup_client()
    try:
        with TestClient(app) as client:
            headers = auth_headers(client)
            client.post("/api/tasks", headers=headers, json={
                "title": "Prepare exam notes", "estimated_minutes": 60, "priority": "high"
            })
            payload = {
                "start_date": "2027-01-04", "end_date": "2027-01-04",
                "day_start": "08:00:00", "day_end": "10:00:00",
                "max_session_minutes": 60, "break_minutes": 0
            }
            first = client.post("/api/planner/generate", headers=headers, json=payload)
            second = client.post("/api/planner/generate", headers=headers, json=payload)

            assert first.status_code == 200
            assert second.status_code == 200
            first_session = first.json()["sessions"][0]
            second_session = second.json()["sessions"][0]
            assert first_session["end_time"] <= second_session["start_time"]
    finally:
        teardown_client()



def test_weekly_analytics_reports_completed_and_missed_sessions():
    setup_client()
    try:
        with TestClient(app) as client:
            headers = auth_headers(client)
            subject = client.post(
                "/api/subjects", headers=headers, json={"name": "Data Structures"}
            ).json()
            task = client.post("/api/tasks", headers=headers, json={
                "subject_id": subject["id"], "title": "Revise trees",
                "estimated_minutes": 90, "priority": "high"
            }).json()
            today = __import__("datetime").date.today().isoformat()
            generated = client.post("/api/planner/generate", headers=headers, json={
                "start_date": today, "end_date": today,
                "day_start": "08:00:00", "day_end": "11:00:00",
                "max_session_minutes": 60, "break_minutes": 0
            })
            assert generated.status_code == 200
            session_id = generated.json()["sessions"][0]["id"]
            marked = client.patch(
                f"/api/planner/sessions/{session_id}/status",
                headers=headers, json={"status": "completed"}
            )
            assert marked.status_code == 200

            report = client.get("/api/analytics/weekly", headers=headers)
            assert report.status_code == 200
            body = report.json()
            assert len(body["days"]) == 7
            assert body["completed_sessions"] == 1
            assert body["completed_minutes"] == 60
            assert body["completed_tasks"] == 0
            assert body["subjects"][0]["subject_name"] == "Data Structures"
            assert body["subjects"][0]["completed_minutes"] == 60
    finally:
        teardown_client()


def test_weekly_analytics_requires_authentication():
    setup_client()
    try:
        with TestClient(app) as client:
            assert client.get("/api/analytics/weekly").status_code == 401
    finally:
        teardown_client()


def test_reminders_include_due_tasks_and_upcoming_exams():
    setup_client()
    try:
        with TestClient(app) as client:
            headers = auth_headers(client)
            today = __import__("datetime").date.today()
            tomorrow = (today + __import__("datetime").timedelta(days=1)).isoformat()
            task = client.post("/api/tasks", headers=headers, json={
                "title": "Submit lab record", "due_date": today.isoformat(),
                "estimated_minutes": 30, "priority": "medium"
            })
            exam = client.post("/api/exams", headers=headers, json={
                "title": "Mathematics test", "exam_date": tomorrow, "exam_type": "test"
            })
            assert task.status_code == 201
            assert exam.status_code == 201

            response = client.get("/api/reminders", headers=headers)
            assert response.status_code == 200
            body = response.json()
            assert body["total"] == 2
            assert body["overdue"] == 0
            assert {item["kind"] for item in body["items"]} == {"task", "exam"}
    finally:
        teardown_client()


def test_reminders_require_authentication():
    setup_client()
    try:
        with TestClient(app) as client:
            assert client.get("/api/reminders").status_code == 401
    finally:
        teardown_client()


def test_reminders_mark_overdue_and_exclude_completed_tasks():
    setup_client()
    try:
        with TestClient(app) as client:
            headers = auth_headers(client)
            today = __import__("datetime").date.today()
            yesterday = (today - __import__("datetime").timedelta(days=1)).isoformat()
            overdue = client.post("/api/tasks", headers=headers, json={
                "title": "Finish overdue assignment", "due_date": yesterday,
                "estimated_minutes": 45, "priority": "low"
            })
            completed = client.post("/api/tasks", headers=headers, json={
                "title": "Already finished assignment", "due_date": today.isoformat(),
                "estimated_minutes": 30, "priority": "medium"
            })
            assert overdue.status_code == 201
            assert completed.status_code == 201

            completed_update = client.patch(
                f"/api/tasks/{completed.json()['id']}",
                headers=headers, json={"status": "completed"}
            )
            assert completed_update.status_code == 200

            response = client.get("/api/reminders", headers=headers)
            assert response.status_code == 200
            body = response.json()
            assert body["overdue"] == 1
            assert body["total"] == 1
            assert body["items"][0]["title"] == "Finish overdue assignment"
            assert body["items"][0]["state"] == "overdue"
            assert body["items"][0]["priority"] == "urgent"
    finally:
        teardown_client()


def test_generate_plan_schedules_tasks_shorter_than_fifteen_minutes():
    setup_client()
    try:
        with TestClient(app) as client:
            headers = auth_headers(client)
            created = client.post("/api/tasks", headers=headers, json={
                "title": "Quick formula review", "estimated_minutes": 10, "priority": "high"
            })
            assert created.status_code == 201
            response = client.post("/api/planner/generate", headers=headers, json={
                "start_date": "2027-01-04", "end_date": "2027-01-04",
                "day_start": "08:00:00", "day_end": "08:10:00",
                "max_session_minutes": 60, "break_minutes": 0
            })
            assert response.status_code == 200
            result = response.json()
            assert result["session_count"] == 1
            assert result["scheduled_minutes"] == 10
            assert result["sessions"][0]["duration_minutes"] == 10
            assert result["unscheduled_tasks"] == []
    finally:
        teardown_client()


def test_reschedule_rejects_a_past_start_date():
    setup_client()
    try:
        with TestClient(app) as client:
            headers = auth_headers(client)
            client.post("/api/tasks", headers=headers, json={
                "title": "Past date check", "estimated_minutes": 30
            })
            today = __import__("datetime").date.today()
            generated = client.post("/api/planner/generate", headers=headers, json={
                "start_date": today.isoformat(), "end_date": today.isoformat(),
                "day_start": "08:00:00", "day_end": "10:00:00",
            })
            assert generated.status_code == 200
            session_id = generated.json()["sessions"][0]["id"]
            marked = client.patch(
                f"/api/planner/sessions/{session_id}/status",
                headers=headers, json={"status": "missed"},
            )
            assert marked.status_code == 200
            yesterday = (today - __import__("datetime").timedelta(days=1)).isoformat()
            response = client.post(
                f"/api/planner/sessions/{session_id}/reschedule",
                headers=headers, json={"start_date": yesterday},
            )
            assert response.status_code == 422
    finally:
        teardown_client()

def test_generate_plan_rejects_a_past_start_date():
    setup_client()
    try:
        with TestClient(app) as client:
            headers = auth_headers(client)
            yesterday = (__import__("datetime").date.today() - __import__("datetime").timedelta(days=1)).isoformat()
            response = client.post("/api/planner/generate", headers=headers, json={
                "start_date": yesterday, "end_date": yesterday,
                "day_start": "08:00:00", "day_end": "10:00:00",
            })
            assert response.status_code == 422
            assert response.json()["detail"] == "Study plans must start today or later"
    finally:
        teardown_client()
