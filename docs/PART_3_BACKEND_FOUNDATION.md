# Part 3 — Backend foundation and authentication

Implemented in backend/part3_backend.

- FastAPI application, CORS configuration and health endpoint.
- SQLAlchemy engine/session setup; SQLite by default and PostgreSQL via
  DATABASE_URL.
- User and StudentProfile models.
- Pydantic registration/login/response schemas.
- PBKDF2 password hashing and expiring JWT access tokens.
- Register, login and current-user endpoints.
- Authenticated dependency resolves active account and rejects invalid tokens.
- Automated tests cover health, registration, duplicate email, login,
  current-user response and incorrect passwords.

API: POST /api/auth/register, POST /api/auth/login, GET /api/auth/me.
