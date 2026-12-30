# PLANORA database design

The application stores users and student profiles, subjects, recurring
timetable entries, syllabus topics, study tasks, exams, revision plans, targets,
study plans and planned sessions.

Every student-owned resource carries a user_id. API queries scope reads and
writes to the authenticated user. User deletion cascades to owned records.
Subject references can be nullable for tasks, exams, revisions and timetable
entries. SQLAlchemy models in backend/part3_backend/app are authoritative.
