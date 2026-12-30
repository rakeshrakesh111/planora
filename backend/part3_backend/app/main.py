import os

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from .auth import router as auth_router
from .academic import router as academic_router
from .planner import router as planner_router
from .analytics import router as analytics_router
from .notifications import router as notifications_router
from .database import Base, engine
from . import models  # noqa: F401 - registers ORM models with Base.metadata

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="PLANORA API",
    description="API for the PLANORA student productivity workspace.",
    version="0.7.0",
)

origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(academic_router)
app.include_router(planner_router)
app.include_router(analytics_router)
app.include_router(notifications_router)


@app.get("/health", tags=["System"])
def health_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable",
        ) from exc
    return {
        "status": "ok",
        "app": "PLANORA",
        "version": app.version,
        "database": "connected",
    }
