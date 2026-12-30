# PLANORA backend compatibility package

The maintained FastAPI implementation is in `part3_backend/app`. This package
keeps the original Part 3–6 folder layout usable without duplicating business
logic. Run from the `backend` directory:

```powershell
python -m pip install -r part3_backend/requirements.txt
python -m uvicorn app.main:app --reload
```

API documentation: `http://127.0.0.1:8000/docs`.
Health check: `http://127.0.0.1:8000/health`.

Authentication, student-owned academic CRUD, saved study plans, session status
and missed-session rescheduling are implemented and tested in
`part3_backend/app`.
