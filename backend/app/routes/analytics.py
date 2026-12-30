from datetime import date
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session
from part3_backend.app.academic import StudyTask, SyllabusTopic
from part3_backend.app.auth import get_current_user
from part3_backend.app.database import get_db
from part3_backend.app.models import User

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])

@router.get("/overview")
def overview(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    tasks = db.scalars(select(StudyTask).where(StudyTask.user_id == user.id)).all()
    topics = db.scalars(select(SyllabusTopic).where(SyllabusTopic.user_id == user.id)).all()
    completed = sum(task.status == "completed" for task in tasks)
    return {
        "task_count": len(tasks), "completed_tasks": completed,
        "pending_tasks": sum(task.status not in {"completed", "cancelled"} for task in tasks),
        "completion_percent": round(completed / len(tasks) * 100) if tasks else 0,
        "syllabus_topics": len(topics),
        "completed_topics": sum(topic.status == "completed" for topic in topics),
        "generated_at": date.today().isoformat(),
    }
