# PLANORA — Backend Foundation and Academic APIs

This FastAPI backend provides account registration and JWT authentication, student profiles, and the first academic planner APIs. SQLAlchemy supports local SQLite development and PostgreSQL through `DATABASE_URL`.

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

If the virtual environment is already active and the terminal is already in this directory, do not repeat the `cd` or activation commands. Start the server with `uvicorn app.main:app --reload`.

Open the interactive API documentation at http://127.0.0.1:8000/docs and the health check at http://127.0.0.1:8000/health.

## Tests

In a second PowerShell terminal, from this directory with the virtual environment activated:

```powershell
python -m pytest -v
```

## API endpoints

All academic endpoints require an access token. First register and log in through the authentication endpoints, then send the returned token as `Authorization: Bearer YOUR_TOKEN`.

### Authentication
- `POST /api/auth/register` — create an account and empty student profile.
- `POST /api/auth/login` — verify credentials and return a bearer access token.
- `GET /api/auth/me` — return the authenticated user's account and profile.

### Academic planner
Each resource supports `POST` (create), `GET` (list), `GET /{item_id}` (read one), `PATCH /{item_id}` (update supplied fields), and `DELETE /{item_id}` (delete).

- `/api/subjects` — subjects and optional subject codes/colors.
- `/api/timetable` — weekly timetable entries (day 0 = Monday, day 6 = Sunday).
- `/api/syllabus` — syllabus topics linked to subjects.
- `/api/tasks` — study tasks, due dates, estimated duration, status, and priority.
- `/api/exams` — exam dates, types, and notes.
- `/api/revision-plans` — scheduled revision sessions and durations.
- `/api/targets` — student goals and target dates.
- `POST /api/planner/generate` — generate and save a timetable-aware study plan for a date range (up to 31 days), using pending tasks, priorities, due dates, weekly timetable blocks, and existing revision sessions. It does not modify saved tasks or timetable data. `GET /api/planner/plans` — list the authenticated user's saved plans and sessions. `PATCH /api/planner/sessions/{session_id}/status` — set a session to `planned`, `completed`, or `missed` using `{ "status": "missed" }`. `POST /api/planner/sessions/{session_id}/reschedule` — move a missed session into the next available slot, respecting timetable entries, revision plans, and other planned sessions. The request accepts `start_date`, `days_ahead` (1–31), `day_start`, and `day_end`.

Records are filtered by the authenticated user. A user cannot read, update, or delete another user's records. Subject references are also checked for ownership.

## Database

The default database is a local SQLite file named `planora.db` in this directory. To use PostgreSQL, set `DATABASE_URL` to a PostgreSQL SQLAlchemy URL, for example `postgresql+psycopg://USER:PASSWORD@HOST:5432/DATABASE`.

## Security notes

Passwords are stored as PBKDF2-SHA256 hashes, never as plaintext. JWTs expire after the configured number of minutes. Set a unique, high-entropy `SECRET_KEY` in the environment before deployment. The built-in default is for local development only. Keep real secrets out of Git.
