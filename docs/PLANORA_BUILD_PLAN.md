# PLANORA — Build Plan and Verified Project Status

## Product direction

PLANORA is a student productivity platform built around a student's real timetable and available time.

Core promise: **Your time. Your plan. Your progress.**

The application should help students:
- manage subjects and syllabus topics;
- enter their weekly class timetable;
- create and prioritize assignments and study tasks;
- record exams, deadlines, and revision targets;
- identify genuinely free time from timetable entries;
- generate study sessions without overlapping classes or existing commitments;
- reschedule missed sessions while preserving higher-priority work;
- review progress through honest analytics.

## Verified baseline (source archive reviewed 29 December 2026)

The repository currently contains a React + Vite frontend and a FastAPI backend skeleton.

### Frontend
- `frontend/src/App.jsx` contains a dashboard prototype with sample schedule, task, and chart data.
- Task completion is held in React component state; it is not persisted.
- Sidebar selections change the active label, but do not yet load independent feature pages.
- The package uses React, React DOM, Vite, and React Router.

### Backend
- `backend/app/main.py` exposes a basic `GET /health` endpoint.
- Database connection, models, routes, schemas, services, and scheduler modules exist as project structure, but many are placeholders.
- The requirements file includes FastAPI, SQLAlchemy, PostgreSQL driver, settings, authentication, and test dependencies.
- Existing test files need real behavioral tests; file presence alone is not proof of implemented functionality.

## Recommended implementation sequence

### Milestone 1 — Frontend foundation
1. Add real route-based navigation and a shared responsive application shell.
2. Add accessible forms and validation for tasks, subjects, and timetable entries.
3. Persist local development data so refreshes do not erase work.
4. Add empty, loading, success, and error states.

### Milestone 2 — Student workflows
1. Subjects and syllabus topics.
2. Weekly timetable with recurring class blocks.
3. Tasks with due dates, priorities, estimated duration, and completion state.
4. Exams, revision plans, and targets.
5. Dashboard values derived from saved records rather than hardcoded demo numbers.

### Milestone 3 — Backend foundation
1. Configure environment-based settings and database sessions.
2. Implement SQLAlchemy models and migrations.
3. Add request/response schemas and validation.
4. Implement authentication and ownership checks.
5. Add CRUD endpoints for the student workflows.

### Milestone 4 — Planner engine
1. Normalize timetable and availability intervals.
2. Detect free intervals without overlapping classes or commitments.
3. Rank tasks using deadline, importance, and estimated duration.
4. Generate sessions that fit available intervals.
5. Reschedule missed sessions safely and report conflicts rather than silently discarding work.

### Milestone 5 — Quality and release
1. Add unit and API integration tests.
2. Test mobile and desktop layouts, keyboard navigation, and form errors.
3. Add sample development data and setup documentation.
4. Configure deployment only after local build and tests pass.

## Local development commands

Run the frontend from the `frontend` directory:

```powershell
npm install
npm run dev
```

Run the backend from the `backend` directory:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn app.main:app --reload
```

The backend health check is available at `http://127.0.0.1:8000/health`; interactive API documentation is normally available at `http://127.0.0.1:8000/docs`.

## Definition of done

A feature is complete only when it:
- saves and reloads its data;
- validates user input;
- handles errors and empty states;
- enforces student ownership in the backend;
- has automated tests for its important behavior;
- is connected to the UI and verified in a local run.

Do not describe sample values, placeholder modules, or UI-only interactions as production functionality.
