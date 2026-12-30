# PLANORA

**Your time. Your plan. Your progress.**

PLANORA is a student productivity workspace for managing academic commitments
and turning genuine free time into practical study sessions.

## Features

- Account registration, login and JWT-protected student data.
- Subjects, syllabus topics, recurring timetable, tasks, exams, revision plans
  and targets.
- Priority- and deadline-aware study-plan generation around timetable and
  revision commitments.
- Saved plans, completed/missed session tracking and missed-session
  rescheduling.
- Responsive React dashboard and academic workspace.

## Stack

React 18 + Vite · FastAPI · SQLAlchemy 2 · Pydantic · SQLite/PostgreSQL

## Run on Windows

Backend (PowerShell terminal 1):

```powershell
cd backend/part3_backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python -m uvicorn app.main:app --reload
```

Frontend (PowerShell terminal 2):

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. API docs: http://127.0.0.1:8000/docs.

To run the backend and frontend from one terminal, use `npm run start` from
the frontend directory after installing frontend dependencies and creating the
backend virtual environment.

## Tests and production readiness

Backend tests: `python -m pytest -v` from `backend/part3_backend`.
Frontend production build: `npm run build` from `frontend`.

Use a unique SECRET_KEY and a managed PostgreSQL database for deployment.
Never commit real credentials. See docs/PLANORA_BUILD_PLAN.md and the
documentation folder for implementation details.
