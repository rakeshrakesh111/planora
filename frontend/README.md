# PLANORA Frontend

React + Vite student workspace connected to the FastAPI backend in `backend/part3_backend`.

## Run locally

From this directory:

```powershell
npm install
npm run build
npm run dev
```

Open the Vite URL shown in the terminal (normally http://localhost:5173).

Start the backend separately from `backend/part3_backend`:

```powershell
uvicorn app.main:app --reload
```

The frontend uses `http://127.0.0.1:8000` by default. To use another API URL, create a `.env` file in this directory with:

```
VITE_API_URL=http://127.0.0.1:8000
```

## Included workflows

- Register, sign in, and sign out with backend JWT authentication.
- Dashboard data loaded from the signed-in account.
- Create, list, and delete subjects, tasks, timetable entries, exams, and targets.
- Mark tasks complete or pending.
- Generate and view saved study plans.
- Mark study sessions completed or missed and reschedule missed sessions.

Data is stored by the backend API, not only in browser component state.
