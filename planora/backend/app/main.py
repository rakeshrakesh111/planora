from fastapi import FastAPI

app = FastAPI(title="PLANORA API", version="0.1.0")

@app.get("/health")
def health_check():
    return {"status": "ok", "app": "PLANORA"}
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database.connection import engine, Base

# Import models so SQLAlchemy registers their tables
from app import models

from app.routes import (
    auth,
    analytics,
    exams,
    notifications,
    planner,
    profile,
    subjects,
    syllabus,
    targets,
    tasks,
    timetable
)

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="STUDY FIRST API",
    description="Smart Student Academic Planning Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(auth.router)
app.include_router(analytics.router)
app.include_router(exams.router)
app.include_router(notifications.router)
app.include_router(planner.router)
app.include_router(profile.router)
app.include_router(subjects.router)
app.include_router(syllabus.router)
app.include_router(targets.router)
app.include_router(tasks.router)
app.include_router(timetable.router)


@app.get("/")
def home():
    return {"message": "Welcome to STUDY FIRST API"}