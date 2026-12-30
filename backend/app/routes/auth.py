"""Authentication route exports (Part 3)."""
from part3_backend.app.auth import get_current_user, oauth2_scheme, router

__all__ = ["router", "get_current_user", "oauth2_scheme"]
