from datetime import date, datetime, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from .academic import Exam, RevisionPlan, StudyTask
from .auth import get_current_user
from .database import get_db
from .models import User
from .planner import PlannedSession

router = APIRouter(prefix="/api/reminders", tags=["Reminders"])


@router.get("")
def list_reminders(
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
):
    """Build a live reminder inbox from the student's existing academic records."""
    today = date.today()
    horizon = today + timedelta(days=14)
    reminders = []

    tasks = db.scalars(select(StudyTask).where(
        StudyTask.user_id == user.id,
        StudyTask.status.notin_(["completed", "cancelled"]),
        StudyTask.due_date.is_not(None),
        StudyTask.due_date <= horizon,
    )).all()
    for task in tasks:
        overdue = task.due_date < today
        reminders.append({
            "id": f"task-{task.id}", "kind": "task",
            "title": task.title,
            "message": "Task is overdue" if overdue else "Task deadline approaching",
            "date": task.due_date.isoformat(),
            "priority": "urgent" if overdue else task.priority,
            "state": "overdue" if overdue else "upcoming",
            "href": "/tasks",
        })

    exams = db.scalars(select(Exam).where(
        Exam.user_id == user.id,
        Exam.exam_date >= today,
        Exam.exam_date <= horizon,
    )).all()
    for exam in exams:
        reminders.append({
            "id": f"exam-{exam.id}", "kind": "exam",
            "title": exam.title, "message": f"{exam.exam_type or 'Exam'} coming up",
            "date": exam.exam_date.isoformat(), "priority": "high",
            "state": "upcoming", "href": "/exams",
        })

    revisions = db.scalars(select(RevisionPlan).where(
        RevisionPlan.user_id == user.id,
        RevisionPlan.status == "planned",
        RevisionPlan.scheduled_for >= datetime.combine(today, datetime.min.time()),
        RevisionPlan.scheduled_for < datetime.combine(horizon + timedelta(days=1), datetime.min.time()),
    )).all()
    for revision in revisions:
        reminders.append({
            "id": f"revision-{revision.id}", "kind": "revision",
            "title": revision.title, "message": "Scheduled revision session",
            "date": revision.scheduled_for.date().isoformat(),
            "time": revision.scheduled_for.strftime("%H:%M"),
            "priority": "medium", "state": "upcoming", "href": "/revision",
        })

    sessions = db.scalars(select(PlannedSession).where(
        PlannedSession.user_id == user.id,
        PlannedSession.status == "planned",
        PlannedSession.session_date >= today,
        PlannedSession.session_date <= horizon,
    )).all()
    for session in sessions:
        reminders.append({
            "id": f"session-{session.id}", "kind": "study",
            "title": session.title, "message": "Planned study session",
            "date": session.session_date.isoformat(),
            "time": session.start_time.strftime("%H:%M"),
            "priority": session.priority, "state": "upcoming", "href": "/planner",
        })

    reminders.sort(key=lambda item: (
        item["state"] != "overdue", item["date"], item.get("time", "00:00"),
        {"urgent": 0, "high": 1, "medium": 2, "low": 3}.get(item["priority"], 4),
    ))
    return {
        "today": today.isoformat(),
        "window_end": horizon.isoformat(),
        "total": len(reminders),
        "overdue": sum(item["state"] == "overdue" for item in reminders),
        "items": reminders,
    }
