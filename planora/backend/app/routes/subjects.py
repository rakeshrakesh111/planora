from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.subject import Subject

router = APIRouter(prefix="/subjects", tags=["Subjects"])


@router.post("/{user_id}")
def add_subject(user_id: int, data: dict, db: Session = Depends(get_db)):
    subject = Subject(user_id=user_id, **data)
    db.add(subject)
    db.commit()
    db.refresh(subject)
    return subject


@router.get("/{user_id}")
def get_subjects(user_id: int, db: Session = Depends(get_db)):
    return db.query(Subject).filter(Subject.user_id == user_id).all()


@router.put("/{subject_id}")
def update_subject(subject_id: int, data: dict, db: Session = Depends(get_db)):
    subject = db.query(Subject).filter(Subject.id == subject_id).first()

    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")

    for key, value in data.items():
        if hasattr(subject, key) and key not in ["id", "user_id"]:
            setattr(subject, key, value)

    db.commit()
    db.refresh(subject)
    return subject


@router.delete("/{subject_id}")
def delete_subject(subject_id: int, db: Session = Depends(get_db)):
    subject = db.query(Subject).filter(Subject.id == subject_id).first()

    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")

    db.delete(subject)
    db.commit()
    return {"message": "Subject deleted"}