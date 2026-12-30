"""Legacy import path. The canonical SQLAlchemy engine lives in part3_backend."""
from part3_backend.app.database import Base, DATABASE_URL, SessionLocal, engine, get_db
__all__ = ["Base", "DATABASE_URL", "SessionLocal", "engine", "get_db"]
