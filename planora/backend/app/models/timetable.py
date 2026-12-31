from sqlalchemy import Column, Integer, String, ForeignKey, Time
from sqlalchemy.orm import relationship
from app.database.base import Base


class Timetable(Base):
    __tablename__ = "timetable_events"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    event_title = Column(String(150), nullable=False)
    day_of_week = Column(String(20), nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    event_type = Column(String(50), default="Class")
    location = Column(String(150))

    user = relationship("User", back_populates="timetable")