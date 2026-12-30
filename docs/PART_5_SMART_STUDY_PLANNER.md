# Part 5 — Smart study planner

Implemented in backend/part3_backend/app/planner.py.

POST /api/planner/generate accepts a date range, study-day boundaries,
maximum session length and break duration. It loads pending tasks, ranks work
by priority and due date, identifies free intervals around recurring timetable
entries and scheduled revision commitments, and splits work into manageable
sessions. It reports tasks that could not be fully scheduled.

The generator validates date ranges and time windows, limits one request to
31 days, and does not mutate original task or timetable records.
