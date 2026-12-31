from datetime import date, datetime, time, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import Date, DateTime, ForeignKey, Integer, String, Time, select
from sqlalchemy.orm import Mapped, Session, mapped_column

from .academic import RevisionPlan, StudyTask, TimetableEntry
from .auth import get_current_user
from .database import Base, get_db
from .models import User

router = APIRouter(prefix="/api/planner", tags=["Smart planner"])


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class StudyPlan(Base):
    __tablename__ = "study_plans"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    start_date: Mapped[date] = mapped_column(Date)
    end_date: Mapped[date] = mapped_column(Date)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class PlannedSession(Base):
    __tablename__ = "planned_sessions"
    id: Mapped[int] = mapped_column(primary_key=True)
    plan_id: Mapped[int] = mapped_column(ForeignKey("study_plans.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    task_id: Mapped[int | None] = mapped_column(ForeignKey("study_tasks.id", ondelete="SET NULL"), nullable=True)
    title: Mapped[str] = mapped_column(String(180))
    subject_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    session_date: Mapped[date] = mapped_column(Date, index=True)
    start_time: Mapped[time] = mapped_column(Time)
    end_time: Mapped[time] = mapped_column(Time)
    duration_minutes: Mapped[int] = mapped_column(Integer)
    priority: Mapped[str] = mapped_column(String(20), default="medium")
    status: Mapped[str] = mapped_column(String(20), default="planned")


class GeneratePlanRequest(BaseModel):
    start_date: date
    end_date: date
    day_start: time = time(8, 0)
    day_end: time = time(21, 0)
    max_session_minutes: int = Field(default=60, ge=15, le=180)
    break_minutes: int = Field(default=10, ge=0, le=60)


class SessionStatusRequest(BaseModel):
    status: str


class RescheduleRequest(BaseModel):
    start_date: date = Field(default_factory=lambda: date.today() + timedelta(days=1))
    days_ahead: int = Field(default=14, ge=1, le=31)
    day_start: time = time(8, 0)
    day_end: time = time(21, 0)


def minutes(value: time) -> int:
    return value.hour * 60 + value.minute


def clock(value: int) -> time:
    return time(value // 60, value % 60)


def session_dict(item: PlannedSession) -> dict:
    return {
        "id": item.id, "plan_id": item.plan_id, "task_id": item.task_id,
        "title": item.title, "subject_id": item.subject_id,
        "date": item.session_date.isoformat(),
        "start_time": item.start_time.strftime("%H:%M"),
        "end_time": item.end_time.strftime("%H:%M"),
        "duration_minutes": item.duration_minutes, "priority": item.priority,
        "status": item.status,
    }


@router.post("/generate")
def generate_plan(
    payload: GeneratePlanRequest,
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
):
    if payload.start_date < date.today():
        raise HTTPException(status_code=422, detail="Study plans must start today or later")
    if payload.end_date < payload.start_date:
        raise HTTPException(status_code=422, detail="end_date must be on or after start_date")
    if payload.end_date - payload.start_date > timedelta(days=30):
        raise HTTPException(status_code=422, detail="Generate plans for at most 31 days at a time")
    day_start, day_end = minutes(payload.day_start), minutes(payload.day_end)
    if day_end <= day_start:
        raise HTTPException(status_code=422, detail="day_end must be later than day_start")

    tasks = db.scalars(select(StudyTask).where(
        StudyTask.user_id == user.id,
        StudyTask.status.notin_(["completed", "cancelled"]),
    )).all()
    priority_rank = {"urgent": 0, "high": 1, "medium": 2, "low": 3}
    tasks.sort(key=lambda task: (
        priority_rank.get(task.priority.lower(), 2), task.due_date or date.max,
        task.created_at or datetime.min, task.id,
    ))
    timetable = db.scalars(select(TimetableEntry).where(TimetableEntry.user_id == user.id)).all()
    revisions = db.scalars(select(RevisionPlan).where(
        RevisionPlan.user_id == user.id,
        RevisionPlan.status.notin_(["completed", "cancelled"]),
    )).all()
    # Existing saved sessions are commitments too. A newly generated plan must
    # not silently place work on top of sessions the student already has.
    existing_sessions = db.scalars(select(PlannedSession).where(
        PlannedSession.user_id == user.id,
        PlannedSession.status == "planned",
        PlannedSession.session_date >= payload.start_date,
        PlannedSession.session_date <= payload.end_date,
    )).all()

    remaining = {task.id: task.estimated_minutes for task in tasks}
    sessions = []
    current = payload.start_date
    while current <= payload.end_date:
        busy = [(minutes(entry.start_time), minutes(entry.end_time))
                for entry in timetable if entry.day_of_week == current.weekday()]
        for revision in revisions:
            if revision.scheduled_for.date() == current:
                start = minutes(revision.scheduled_for.time())
                busy.append((start, start + revision.duration_minutes))
        for existing in existing_sessions:
            if existing.session_date == current:
                busy.append((minutes(existing.start_time), minutes(existing.end_time)))
        busy.sort()
        free, cursor = [], day_start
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
                if available <= 0:
                    break
                task = next((item for item in tasks if remaining[item.id] > 0), None)
                if task is None:
                    break
                duration = min(remaining[task.id], payload.max_session_minutes, available)
                if duration <= 0:
                    break
                sessions.append({
                    "task_id": task.id, "title": task.title, "subject_id": task.subject_id,
                    "date": current, "start_time": clock(cursor), "end_time": clock(cursor + duration),
                    "duration_minutes": duration, "priority": task.priority,
                })
                remaining[task.id] -= duration
                cursor += duration + payload.break_minutes
        current += timedelta(days=1)

    plan = StudyPlan(user_id=user.id, start_date=payload.start_date, end_date=payload.end_date)
    db.add(plan)
    db.flush()
    saved = []
    for item in sessions:
        record = PlannedSession(
            plan_id=plan.id, user_id=user.id, task_id=item["task_id"], title=item["title"],
            subject_id=item["subject_id"], session_date=item["date"],
            start_time=item["start_time"], end_time=item["end_time"],
            duration_minutes=item["duration_minutes"], priority=item["priority"],
        )
        db.add(record)
        saved.append(record)
    db.commit()
    for record in saved:
        db.refresh(record)

    unscheduled = [
        {"task_id": task.id, "title": task.title, "remaining_minutes": remaining[task.id]}
        for task in tasks if remaining[task.id] > 0
    ]
    return {
        "plan_id": plan.id, "range": {"start_date": payload.start_date, "end_date": payload.end_date},
        "session_count": len(saved),
        "scheduled_minutes": sum(item.duration_minutes for item in saved),
        "sessions": [session_dict(item) for item in saved],
        "unscheduled_tasks": unscheduled,
        "note": "Plan saved. Task records and timetable entries remain unchanged.",
    }


@router.get("/plans")
def list_plans(
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
):
    plans = db.scalars(select(StudyPlan).where(StudyPlan.user_id == user.id).order_by(StudyPlan.id.desc())).all()
    result = []
    for plan in plans:
        sessions = db.scalars(select(PlannedSession).where(
            PlannedSession.plan_id == plan.id, PlannedSession.user_id == user.id
        ).order_by(PlannedSession.session_date, PlannedSession.start_time)).all()
        result.append({
            "id": plan.id, "start_date": plan.start_date, "end_date": plan.end_date,
            "created_at": plan.created_at, "sessions": [session_dict(item) for item in sessions],
        })
    return result


@router.patch("/sessions/{session_id}/status")
def update_session_status(
    session_id: int,
    payload: SessionStatusRequest,
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
):
    if payload.status not in {"planned", "completed", "missed"}:
        raise HTTPException(status_code=422, detail="status must be planned, completed, or missed")
    item = db.scalar(select(PlannedSession).where(
        PlannedSession.id == session_id, PlannedSession.user_id == user.id
    ))
    if item is None:
        raise HTTPException(status_code=404, detail="Study session not found")
    item.status = payload.status
    db.commit()
    db.refresh(item)
    return session_dict(item)


@router.post("/sessions/{session_id}/reschedule")
def reschedule_session(
    session_id: int,
    payload: RescheduleRequest,
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
):
    item = db.scalar(select(PlannedSession).where(
        PlannedSession.id == session_id, PlannedSession.user_id == user.id
    ))
    if item is None:
        raise HTTPException(status_code=404, detail="Study session not found")
    if item.status != "missed":
        raise HTTPException(status_code=409, detail="Only missed sessions can be rescheduled")
    if payload.start_date < date.today():
        raise HTTPException(status_code=422, detail="Rescheduling must start today or later")
    day_start, day_end = minutes(payload.day_start), minutes(payload.day_end)
    if day_end <= day_start:
        raise HTTPException(status_code=422, detail="day_end must be later than day_start")

    timetable = db.scalars(select(TimetableEntry).where(TimetableEntry.user_id == user.id)).all()
    revisions = db.scalars(select(RevisionPlan).where(
        RevisionPlan.user_id == user.id,
        RevisionPlan.status.notin_(["completed", "cancelled"]),
    )).all()
    planned = db.scalars(select(PlannedSession).where(
        PlannedSession.user_id == user.id,
        PlannedSession.status == "planned",
        PlannedSession.id != item.id,
    )).all()

    for offset in range(payload.days_ahead):
        current = payload.start_date + timedelta(days=offset)
        busy = [(minutes(entry.start_time), minutes(entry.end_time))
                for entry in timetable if entry.day_of_week == current.weekday()]
        for revision in revisions:
            if revision.scheduled_for.date() == current:
                start = minutes(revision.scheduled_for.time())
                busy.append((start, start + revision.duration_minutes))
        for other in planned:
            if other.session_date == current:
                busy.append((minutes(other.start_time), minutes(other.end_time)))
        busy.sort()
        cursor = day_start
        for start, end in busy + [(day_end, day_end)]:
            start, end = max(start, day_start), min(end, day_end)
            if start - cursor >= item.duration_minutes:
                item.session_date = current
                item.start_time = clock(cursor)
                item.end_time = clock(cursor + item.duration_minutes)
                item.status = "planned"
                db.commit()
                db.refresh(item)
                return {"message": "Missed session rescheduled", "session": session_dict(item)}
            cursor = max(cursor, end)
    raise HTTPException(status_code=409, detail="No available slot found in the requested rescheduling window")
