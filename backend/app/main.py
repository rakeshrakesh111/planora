"""Compatibility entry point for the maintained PLANORA FastAPI application.

Run from the backend directory with: python -m uvicorn app.main:app --reload
The maintained implementation lives in part3_backend/app so there is one source
of truth for models, authentication, academic APIs and the planner.
"""
from part3_backend.app.main import app

__all__ = ["app"]
