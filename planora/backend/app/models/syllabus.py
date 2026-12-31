from sqlalchemy import Column, Integer, String, ForeignKey, Float, Text
from sqlalchemy.orm import relationship
from app.database.base import Base


class Syllabus(Base):
    __tablename__ = "syllabus_units"

    id = Column(Integer, primary_key=True, index=True)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False)

    unit_name = Column(String(150), nullable=False)
    description = Column(Text)
    completion_percentage = Column(Float, default=0.0)
    status = Column(String(30), default="Pending")

    subject = relationship("Subject", back_populates="syllabus_units")