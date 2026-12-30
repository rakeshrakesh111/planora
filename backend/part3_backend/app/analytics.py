from datetime import date, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from .academic import Subject, StudyTask
from .auth import get_current_user
from .database import get_db
from .models import User
from .planner import PlannedSession

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/weekly")
def weekly_analytics(
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
):
    """Return the current seven-day study summary for the signed-in student."""
    today = date.today()
    start = today - timedelta(days=6)

    sessions = db.scalars(
        select(PlannedSession).where(
            PlannedSession.user_id == user.id,
            PlannedSession.session_date >= start,
            PlannedSession.session_date <= today,
        ).order_by(PlannedSession.session_date, PlannedSession.start_time)
    ).all()
    tasks = db.scalars(
        select(StudyTask).where(StudyTask.user_id == user.id)
    ).all()
    subjects = {
        subject.id: subject.name
        for subject in db.scalars(select(Subject).where(Subject.user_id == user.id)).all()
    }

    days = []
    for offset in range(7):
        current = start + timedelta(days=offset)
        day_sessions = [item for item in sessions if item.session_date == current]
        completed = [item for item in day_sessions if item.status == "completed"]
        days.append({
            "date": current.isoformat(),
            "label": current.strftime("%a"),
            "planned_sessions": len(day_sessions),
            "completed_sessions": len(completed),
            "missed_sessions": sum(item.status == "missed" for item in day_sessions),
            "completed_minutes": sum(item.duration_minutes for item in completed),
        })

    subject_totals = {}
    for item in sessions:
        if item.status != "completed":
            continue
        key = item.subject_id
        name = subjects.get(key, "Unassigned") if key is not None else "Unassigned"
        aggregate = subject_totals.setdefault(key or 0, {
            "subject_id": key, "subject_name": name,
            "completed_sessions": 0, "completed_minutes": 0,
        })
        aggregate["completed_sessions"] += 1
        aggregate["completed_minutes"] += item.duration_minutes

    completed_tasks = sum(task.status == "completed" for task in tasks)
    active_tasks = sum(task.status not in {"completed", "cancelled"} for task in tasks)
    return {
        "start_date": start.isoformat(),
        "end_date": today.isoformat(),
        "total_planned_sessions": len(sessions),
        "completed_sessions": sum(item.status == "completed" for item in sessions),
        "missed_sessions": sum(item.status == "missed" for item in sessions),
        "completed_minutes": sum(
            item.duration_minutes for item in sessions if item.status == "completed"
        ),
        "completed_tasks": completed_tasks,
        "active_tasks": active_tasks,
        "days": days,
        "subjects": sorted(
            subject_totals.values(),
            key=lambda item: item["completed_minutes"],
            reverse=True,
        ),
    }
