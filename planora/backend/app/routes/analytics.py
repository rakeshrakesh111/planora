from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database.connection import get_db
from app.models.task import Task
from app.models.study_session import StudySession

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/{user_id}")
def get_analytics(user_id: int, db: Session = Depends(get_db)):

    total_tasks = db.query(Task).filter(
        Task.user_id == user_id
    ).count()

    completed_tasks = db.query(Task).filter(
        Task.user_id == user_id,
        Task.status == "Completed"
    ).count()

    total_minutes = db.query(
        func.coalesce(func.sum(StudySession.duration_minutes), 0)
    ).filter(
        StudySession.user_id == user_id,
        StudySession.status == "Completed"
    ).scalar()

    return {
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "pending_tasks": total_tasks - completed_tasks,
        "total_study_minutes": total_minutes,
        "total_study_hours": round(total_minutes / 60, 2)
    }