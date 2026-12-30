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
