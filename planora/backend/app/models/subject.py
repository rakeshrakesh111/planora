from sqlalchemy import Column, Integer, String, ForeignKey, Float
from sqlalchemy.orm import relationship
from app.database.base import Base


class Subject(Base):
    __tablename__ = "subjects"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    subject_name = Column(String(100), nullable=False)
    subject_code = Column(String(30))
    priority = Column(String(20), default="Medium")
    target_hours_per_week = Column(Float, default=5.0)

    user = relationship("User", back_populates="subjects")
    syllabus_units = relationship("Syllabus", back_populates="subject",
                                  cascade="all, delete-orphan")
    tasks = relationship("Task", back_populates="subject")
    exams = relationship("Exam", back_populates="subject")
    study_sessions = relationship("StudySession", back_populates="subject")