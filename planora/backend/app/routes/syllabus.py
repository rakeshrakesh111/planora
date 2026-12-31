from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.syllabus import Syllabus

router = APIRouter(
    prefix="/syllabus",
    tags=["Syllabus"]
)


@router.post("/{subject_id}")
def add_unit(
    subject_id: int,
    data: dict,
    db: Session = Depends(get_db)
):
    unit = Syllabus(
        subject_id=subject_id,
        unit_name=data.get("unit_name"),
        description=data.get("description"),
        completion_percentage=data.get("completion_percentage", 0.0),
        status=data.get("status", "Pending")
    )

    db.add(unit)
    db.commit()
    db.refresh(unit)

    return unit


@router.get("/{subject_id}")
def get_units(
    subject_id: int,
    db: Session = Depends(get_db)
):
    return db.query(Syllabus).filter(
        Syllabus.subject_id == subject_id
    ).all()


@router.put("/{unit_id}")
def update_unit(
    unit_id: int,
    data: dict,
    db: Session = Depends(get_db)
):
    unit = db.query(Syllabus).filter(
        Syllabus.id == unit_id
    ).first()

    if not unit:
        raise HTTPException(
            status_code=404,
            detail="Syllabus unit not found"
        )

    allowed_fields = [
        "unit_name",
        "description",
        "completion_percentage",
        "status"
    ]

    for key, value in data.items():
        if key in allowed_fields:
            setattr(unit, key, value)

    db.commit()
    db.refresh(unit)

    return unit


@router.delete("/{unit_id}")
def delete_unit(
    unit_id: int,
    db: Session = Depends(get_db)
):
    unit = db.query(Syllabus).filter(
        Syllabus.id == unit_id
    ).first()

    if not unit:
        raise HTTPException(
            status_code=404,
            detail="Syllabus unit not found"
        )

    db.delete(unit)
    db.commit()

    return {"message": "Syllabus unit deleted successfully"}