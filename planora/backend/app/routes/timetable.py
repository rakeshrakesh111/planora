from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.timetable import Timetable

router = APIRouter(prefix="/timetable", tags=["Timetable"])


@router.post("/{user_id}")
def add_event(user_id: int, data: dict, db: Session = Depends(get_db)):
    event = Timetable(user_id=user_id, **data)
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@router.get("/{user_id}")
def get_timetable(user_id: int, db: Session = Depends(get_db)):
    return db.query(Timetable).filter(
        Timetable.user_id == user_id
    ).all()


@router.delete("/{event_id}")
def delete_event(event_id: int, db: Session = Depends(get_db)):
    event = db.query(Timetable).filter(Timetable.id == event_id).first()

    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    db.delete(event)
    db.commit()
    return {"message": "Timetable event deleted"}