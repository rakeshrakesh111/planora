from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.student_profile import StudentProfile

router = APIRouter(prefix="/profile", tags=["Profile"])


@router.post("/{user_id}")
def create_profile(user_id: int, data: dict, db: Session = Depends(get_db)):
    profile = StudentProfile(user_id=user_id, **data)
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile


@router.get("/{user_id}")
def get_profile(user_id: int, db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter(
        StudentProfile.user_id == user_id
    ).first()

    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    return profile


@router.put("/{user_id}")
def update_profile(user_id: int, data: dict, db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter(
        StudentProfile.user_id == user_id
    ).first()

    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    for key, value in data.items():
        if hasattr(profile, key) and key not in ["id", "user_id"]:
            setattr(profile, key, value)

    db.commit()
    db.refresh(profile)
    return profile