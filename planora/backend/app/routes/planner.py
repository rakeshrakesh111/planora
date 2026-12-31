from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.task import Task

router = APIRouter(prefix="/planner", tags=["Study Planner"])


@router.get("/{user_id}")
def generate_plan(user_id: int, db: Session = Depends(get_db)):

    tasks = db.query(Task).filter(
        Task.user_id == user_id,
        Task.status == "Pending"
    ).order_by(Task.due_date.asc()).all()

    plan = []

    for task in tasks:
        plan.append({
            "task_id": task.id,
            "title": task.title,
            "subject_id": task.subject_id,
            "due_date": task.due_date,
            "estimated_minutes": task.estimated_minutes,
            "priority": task.priority
        })

    return {
        "message": "Pending study tasks retrieved",
        "total_tasks": len(plan),
        "study_plan": plan
    }