from datetime import date, datetime, time, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from .academic import RevisionPlan, StudyTask, TimetableEntry
from .auth import get_current_user
from .database import get_db
from .models import User

router = APIRouter(prefix="/api/planner", tags=["Smart planner"])


class GeneratePlanRequest(BaseModel):
    start_date: date
    end_date: date
    day_start: time = time(8, 0)
    day_end: time = time(21, 0)
    max_session_minutes: int = Field(default=60, ge=15, le=180)
    break_minutes: int = Field(default=10, ge=0, le=60)


def minutes(value: time) -> int:
    return value.hour * 60 + value.minute


def clock(value: int) -> str:
    return f"{value // 60:02d}:{value % 60:02d}"


@router.post("/generate")
def generate_plan(
    payload: GeneratePlanRequest,
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
):
    if payload.end_date < payload.start_date:
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="end_date must be on or after start_date")
    if payload.end_date - payload.start_date > timedelta(days=30):
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Generate plans for at most 31 days at a time")
    day_start, day_end = minutes(payload.day_start), minutes(payload.day_end)
    if day_end <= day_start:
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="day_end must be later than day_start")

    tasks = db.scalars(
        select(StudyTask).where(
            StudyTask.user_id == user.id,
            StudyTask.status.notin_(["completed", "cancelled"]),
        )
    ).all()
    priority_rank = {"urgent": 0, "high": 1, "medium": 2, "low": 3}
    tasks.sort(key=lambda task: (
        priority_rank.get(task.priority.lower(), 2),
        task.due_date or date.max,
        task.created_at or datetime.min,
        task.id,
    ))

    timetable = db.scalars(
        select(TimetableEntry).where(TimetableEntry.user_id == user.id)
    ).all()
    revisions = db.scalars(
        select(RevisionPlan).where(
            RevisionPlan.user_id == user.id,
            RevisionPlan.status.notin_(["completed", "cancelled"]),
        )
    ).all()

    remaining = {task.id: task.estimated_minutes for task in tasks}
    sessions = []
    current = payload.start_date
    while current <= payload.end_date:
        busy = []
        for entry in timetable:
            if entry.day_of_week == current.weekday():
                busy.append((minutes(entry.start_time), minutes(entry.end_time)))
        for revision in revisions:
            scheduled = revision.scheduled_for
            if scheduled.date() == current:
                start = minutes(scheduled.time())
                busy.append((start, start + revision.duration_minutes))
        busy.sort()

        free = []
        cursor = day_start
        for start, end in busy:
            start, end = max(start, day_start), min(end, day_end)
            if end <= day_start or start >= day_end:
                continue
            if start > cursor:
                free.append((cursor, start))
            cursor = max(cursor, end)
        if cursor < day_end:
            free.append((cursor, day_end))

        for free_start, free_end in free:
            cursor = free_start
            while cursor < free_end:
                available = free_end - cursor
                if available < 15:
                    break
                task = next((item for item in tasks if remaining[item.id] > 0), None)
                if task is None:
                    break
                duration = min(remaining[task.id], payload.max_session_minutes, available)
                if duration < 15:
                    break
                sessions.append({
                    "task_id": task.id,
                    "title": task.title,
                    "subject_id": task.subject_id,
                    "date": current.isoformat(),
                    "start_time": clock(cursor),
                    "end_time": clock(cursor + duration),
                    "duration_minutes": duration,
                    "priority": task.priority,
                })
                remaining[task.id] -= duration
                cursor += duration + payload.break_minutes
        current += timedelta(days=1)

    unscheduled = [
        {"task_id": task.id, "title": task.title, "remaining_minutes": remaining[task.id]}
        for task in tasks if remaining[task.id] > 0
    ]
    return {
        "range": {"start_date": payload.start_date, "end_date": payload.end_date},
        "session_count": len(sessions),
        "scheduled_minutes": sum(item["duration_minutes"] for item in sessions),
        "sessions": sessions,
        "unscheduled_tasks": unscheduled,
        "note": "Suggestions only. Existing tasks and timetable entries were not changed.",
    }
