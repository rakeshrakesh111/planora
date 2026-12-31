from sqlalchemy import Column, Integer, String, ForeignKey, Date, Float
from sqlalchemy.orm import relationship
from app.database.base import Base


class Target(Base):
    __tablename__ = "targets"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=True)

    title = Column(String(150), nullable=False)
    target_type = Column(String(50), default="Daily")
    target_value = Column(Float, default=1.0)
    current_value = Column(Float, default=0.0)

    start_date = Column(Date)
    end_date = Column(Date)
    status = Column(String(30), default="Active")