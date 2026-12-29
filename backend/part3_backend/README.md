# PLANORA — Part 3 Backend Foundation

This is the implemented Part 3 backend foundation. It provides a FastAPI application, SQLAlchemy database setup, user and student-profile models, password hashing, JWT authentication, and registration/login/current-user endpoints.

## Run locally (Windows PowerShell)

From the repository root:

```powershell
cd backend/part3_backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload
```

Open the interactive API documentation at http://127.0.0.1:8000/docs and health check at http://127.0.0.1:8000/health.

The default database is a local SQLite file named `planora.db` in this directory. To use PostgreSQL, set `DATABASE_URL` to a PostgreSQL SQLAlchemy URL, for example `postgresql+psycopg://USER:PASSWORD@HOST:5432/DATABASE`.

## API endpoints

- `POST /api/auth/register` — create an account and its empty student profile.
- `POST /api/auth/login` — verify credentials and return a bearer access token.
- `GET /api/auth/me` — return the authenticated user's account and profile.
- `GET /health` — API health check.

## Security notes

Passwords are stored as PBKDF2-SHA256 hashes, never as plaintext. JWTs expire after the configured number of minutes. Set a unique, high-entropy `SECRET_KEY` in the environment before deployment. The built-in default is for local development only. Keep real secrets out of Git.

## Scope

This is the Part 3 foundation, not the complete PLANORA product. Timetable, subjects, tasks, exams, scheduling, notifications, and analytics APIs are later implementation stages.
