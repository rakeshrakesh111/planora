# Part 5 — Smart study planner

Implemented in `backend/part3_backend/app/planner.py`.

POST /api/planner/generate accepts a date range, study-day boundaries,
maximum session length and break duration. It loads pending tasks, ranks work
by priority and due date, identifies free intervals around recurring timetable
entries, scheduled revision commitments, and already-saved planned sessions,
then splits work into manageable sessions. It reports tasks that could not be
fully scheduled.

The generator validates date ranges and time windows, limits one request to
31 days, and does not mutate original task or timetable records. Existing
planned sessions are treated as occupied time so generating another plan does
not schedule a new session on top of a saved one. Regression tests cover this
overlap protection and missed-session rescheduling.
