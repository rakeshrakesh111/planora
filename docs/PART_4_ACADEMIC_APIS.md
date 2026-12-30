# Part 4 — Academic data APIs

Implemented in backend/part3_backend/app/academic.py.

Student-owned resources: subjects, timetable entries, syllabus topics, study
tasks, exams, revision plans and targets. Each resource has create, list, get,
patch and delete endpoints. All endpoints require authentication and filter
records by the current user's ID. Subject references are validated for
ownership; timetable times and numeric durations are validated.

The integration tests cover resource creation, listing, updates, deletion,
authentication requirements and cross-account access restrictions.
