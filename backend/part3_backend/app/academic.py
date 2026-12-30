from datetime import date, datetime, time, timezone
from typing import Any, Literal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field, ValidationError
from sqlalchemy import Date, DateTime, ForeignKey, Integer, String, Text, Time, select
from sqlalchemy.orm import Mapped, Session, mapped_column

from .auth import get_current_user
from .database import Base, get_db
from .models import User

router = APIRouter(prefix="/api", tags=["Academic planner"])


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class Subject(Base):
    __tablename__ = "subjects"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(120))
    code: Mapped[str | None] = mapped_column(String(30), nullable=True)
    color: Mapped[str] = mapped_column(String(20), default="#64748b")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class TimetableEntry(Base):
    __tablename__ = "timetable_entries"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    subject_id: Mapped[int | None] = mapped_column(ForeignKey("subjects.id", ondelete="SET NULL"), nullable=True)
    day_of_week: Mapped[int] = mapped_column(Integer)
    start_time: Mapped[time] = mapped_column(Time)
    end_time: Mapped[time] = mapped_column(Time)
    location: Mapped[str | None] = mapped_column(String(120), nullable=True)


class SyllabusTopic(Base):
    __tablename__ = "syllabus_topics"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    subject_id: Mapped[int] = mapped_column(ForeignKey("subjects.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(String(180))
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="not_started")
    priority: Mapped[str] = mapped_column(String(20), default="medium")


class StudyTask(Base):
    __tablename__ = "study_tasks"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    subject_id: Mapped[int | None] = mapped_column(ForeignKey("subjects.id", ondelete="SET NULL"), nullable=True)
    title: Mapped[str] = mapped_column(String(180))
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    due_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    estimated_minutes: Mapped[int] = mapped_column(Integer, default=30)
    status: Mapped[str] = mapped_column(String(20), default="pending")
    priority: Mapped[str] = mapped_column(String(20), default="medium")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class Exam(Base):
    __tablename__ = "exams"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    subject_id: Mapped[int | None] = mapped_column(ForeignKey("subjects.id", ondelete="SET NULL"), nullable=True)
    title: Mapped[str] = mapped_column(String(180))
    exam_date: Mapped[date] = mapped_column(Date)
    exam_type: Mapped[str] = mapped_column(String(40), default="exam")
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)


class RevisionPlan(Base):
    __tablename__ = "revision_plans"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    subject_id: Mapped[int | None] = mapped_column(ForeignKey("subjects.id", ondelete="SET NULL"), nullable=True)
    title: Mapped[str] = mapped_column(String(180))
    scheduled_for: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    duration_minutes: Mapped[int] = mapped_column(Integer, default=30)
    status: Mapped[str] = mapped_column(String(20), default="planned")


class Target(Base):
    __tablename__ = "targets"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(180))
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    target_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="active")


class SubjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    code: str | None = None
    color: str = "#64748b"


class TimetableCreate(BaseModel):
    subject_id: int | None = None
    day_of_week: int = Field(ge=0, le=6)
    start_time: time
    end_time: time
    location: str | None = None


class SyllabusCreate(BaseModel):
    subject_id: int
    title: str = Field(min_length=1, max_length=180)
    description: str | None = None
    status: Literal["not_started", "in_progress", "completed"] = "not_started"
    priority: Literal["low", "medium", "high", "urgent"] = "medium"


class TaskCreate(BaseModel):
    subject_id: int | None = None
    title: str = Field(min_length=1, max_length=180)
    description: str | None = None
    due_date: date | None = None
    estimated_minutes: int = Field(default=30, ge=1, le=1440)
    status: Literal["pending", "in_progress", "completed", "cancelled"] = "pending"
    priority: Literal["low", "medium", "high", "urgent"] = "medium"


class ExamCreate(BaseModel):
    subject_id: int | None = None
    title: str = Field(min_length=1, max_length=180)
    exam_date: date
    exam_type: str = "exam"
    notes: str | None = None


class RevisionCreate(BaseModel):
    subject_id: int | None = None
    title: str = Field(min_length=1, max_length=180)
    scheduled_for: datetime
    duration_minutes: int = Field(default=30, ge=1, le=1440)
    status: Literal["planned", "completed", "cancelled"] = "planned"


class TargetCreate(BaseModel):
    title: str = Field(min_length=1, max_length=180)
    description: str | None = None
    target_date: date | None = None
    status: Literal["active", "completed", "cancelled"] = "active"


class ItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)


def owned(db: Session, model: type, item_id: int, user_id: int):
    item = db.scalar(select(model).where(model.id == item_id, model.user_id == user_id))
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


def validate_subject(db: Session, subject_id: int | None, user_id: int):
    if subject_id is not None:
        owned(db, Subject, subject_id, user_id)


def validate_timetable_slot(
    db: Session,
    user_id: int,
    day_of_week: int,
    start_time: time,
    end_time: time,
    exclude_id: int | None = None,
):
    query = select(TimetableEntry).where(
        TimetableEntry.user_id == user_id,
        TimetableEntry.day_of_week == day_of_week,
        TimetableEntry.start_time < end_time,
        TimetableEntry.end_time > start_time,
    )
    if exclude_id is not None:
        query = query.where(TimetableEntry.id != exclude_id)
    if db.scalar(query.limit(1)) is not None:
        raise HTTPException(
            status_code=409,
            detail="This class overlaps another timetable entry on the same day",
        )


def register_crud(path: str, model: type, schema: type[BaseModel]):
    def create(payload: schema, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
        data = payload.model_dump()
        if "subject_id" in data:
            validate_subject(db, data["subject_id"], user.id)
        if model is TimetableEntry:
            if data["end_time"] <= data["start_time"]:
                raise HTTPException(status_code=422, detail="end_time must be later than start_time")
            validate_timetable_slot(
                db, user.id, data["day_of_week"], data["start_time"], data["end_time"]
            )
        item = model(user_id=user.id, **data)
        db.add(item)
        db.commit()
        db.refresh(item)
        return item

    def list_items(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
        return db.scalars(select(model).where(model.user_id == user.id).order_by(model.id.desc())).all()

    def get_item(item_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
        return owned(db, model, item_id, user.id)

    def update(item_id: int, payload: dict[str, Any], db: Session = Depends(get_db), user: User = Depends(get_current_user)):
        item = owned(db, model, item_id, user.id)
        allowed = set(schema.model_fields)
        unknown = set(payload) - allowed
        if unknown:
            raise HTTPException(status_code=422, detail=f"Unsupported fields: {', '.join(sorted(unknown))}")
        current_values = {key: getattr(item, key) for key in allowed}
        try:
            validated = schema.model_validate({**current_values, **payload})
        except ValidationError as exc:
            raise HTTPException(status_code=422, detail=exc.errors()) from exc
        data = validated.model_dump()
        if "subject_id" in payload:
            validate_subject(db, data["subject_id"], user.id)
        for key in payload:
            setattr(item, key, data[key])
        if model is TimetableEntry:
            if item.end_time <= item.start_time:
                raise HTTPException(status_code=422, detail="end_time must be later than start_time")
            validate_timetable_slot(
                db, user.id, item.day_of_week, item.start_time, item.end_time, item.id
            )
        db.commit()
        db.refresh(item)
        return item

    def delete(item_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
        item = owned(db, model, item_id, user.id)
        db.delete(item)
        db.commit()
        return {"message": "Deleted", "id": item_id}

    router.add_api_route(path, create, methods=["POST"], status_code=201, name=f"create_{path}")
    router.add_api_route(path, list_items, methods=["GET"], name=f"list_{path}")
    router.add_api_route(path + "/{item_id}", get_item, methods=["GET"], name=f"get_{path}")
    router.add_api_route(path + "/{item_id}", update, methods=["PATCH"], name=f"update_{path}")
    router.add_api_route(path + "/{item_id}", delete, methods=["DELETE"], name=f"delete_{path}")


register_crud("/subjects", Subject, SubjectCreate)
register_crud("/timetable", TimetableEntry, TimetableCreate)
register_crud("/syllabus", SyllabusTopic, SyllabusCreate)
register_crud("/tasks", StudyTask, TaskCreate)
register_crud("/exams", Exam, ExamCreate)
register_crud("/revision-plans", RevisionPlan, RevisionCreate)
register_crud("/targets", Target, TargetCreate)
