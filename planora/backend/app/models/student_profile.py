from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from app.database.base import Base


class StudentProfile(Base):
    __tablename__ = "student_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True)

    college_name = Column(String(150))
    course = Column(String(100))
    department = Column(String(100))
    year_of_study = Column(Integer)
    semester = Column(Integer)
    daily_study_hours = Column(Integer, default=3)

    user = relationship("User", back_populates="profile")