# PLANORA system architecture

The React browser application calls the FastAPI JSON API through
frontend/src/api.js. The client sends a bearer JWT after sign-in. FastAPI
validates the token, resolves the current user and applies ownership filters
before accessing student data.

SQLAlchemy persists data in SQLite for local development or PostgreSQL when
DATABASE_URL is configured. The planner reads pending tasks, weekly timetable
blocks and revision commitments, computes free intervals, ranks tasks by
priority and due date, and saves study sessions. Rescheduling searches future
free intervals and reports a conflict if no suitable slot exists.

```text
React + Vite -> API client -> FastAPI routers -> SQLAlchemy -> Database
                              | auth
                              | academic resources
                              | planner
```
