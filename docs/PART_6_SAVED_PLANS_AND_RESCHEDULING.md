# Part 6 — Saved plans and missed-session rescheduling

Implemented in backend/part3_backend/app/planner.py.

- Generated plans and planned sessions are persisted in the database.
- GET /api/planner/plans lists only the current user's saved plans.
- PATCH /api/planner/sessions/{id}/status accepts planned, completed or missed.
- POST /api/planner/sessions/{id}/reschedule moves a missed session into the
  earliest available future slot, accounting for classes, revision commitments
  and other planned sessions.
- Rescheduling rejects unknown sessions, non-missed sessions and windows with
  no available slot rather than silently dropping work.

Tests cover generation persistence, session status and missed-session
rescheduling.
