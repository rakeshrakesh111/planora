from fastapi.testclient import TestClient

from app.main import app


def test_health_reports_database_connection():
    with TestClient(app) as client:
        response = client.get("/health")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["app"] == "PLANORA"
    assert body["database"] == "connected"
    assert body["version"] == app.version
