from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.target import Target

router = APIRouter(prefix="/targets", tags=["Targets"])


@router.post("/{user_id}")
def create_target(user_id: int, data: dict, db: Session = Depends(get_db)):
    target = Target(user_id=user_id, **data)
    db.add(target)
    db.commit()
    db.refresh(target)
    return target


@router.get("/{user_id}")
def get_targets(user_id: int, db: Session = Depends(get_db)):
    return db.query(Target).filter(Target.user_id == user_id).all()


@router.put("/{target_id}")
def update_target(target_id: int, data: dict, db: Session = Depends(get_db)):
    target = db.query(Target).filter(Target.id == target_id).first()

    if not target:
        raise HTTPException(status_code=404, detail="Target not found")

    for key, value in data.items():
        if hasattr(target, key) and key not in ["id", "user_id"]:
            setattr(target, key, value)

    db.commit()
    db.refresh(target)
    return target