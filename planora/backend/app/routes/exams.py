from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.exam import Exam

router = APIRouter(prefix="/exams", tags=["Exams"])


@router.post("/{user_id}")
def add_exam(user_id: int, data: dict, db: Session = Depends(get_db)):
    exam = Exam(user_id=user_id, **data)
    db.add(exam)
    db.commit()
    db.refresh(exam)
    return exam


@router.get("/{user_id}")
def get_exams(user_id: int, db: Session = Depends(get_db)):
    return db.query(Exam).filter(Exam.user_id == user_id).all()


@router.delete("/{exam_id}")
def delete_exam(exam_id: int, db: Session = Depends(get_db)):
    exam = db.query(Exam).filter(Exam.id == exam_id).first()

    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")

    db.delete(exam)
    db.commit()
    return {"message": "Exam deleted"}