from sqlalchemy import Column, Integer, String, ForeignKey, Date, Text
from sqlalchemy.orm import relationship
from app.database.base import Base


class Exam(Base):
    __tablename__ = "exams"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=True)

    exam_name = Column(String(150), nullable=False)
    exam_date = Column(Date, nullable=False)
    exam_type = Column(String(50), default="Semester")
    notes = Column(Text)

    user = relationship("User", back_populates="exams")
    subject = relationship("Subject", back_populates="exams")