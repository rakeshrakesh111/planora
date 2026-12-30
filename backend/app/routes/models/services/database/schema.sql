-- PLANORA relational schema reference.
-- SQLAlchemy models in part3_backend/app are authoritative.
CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY, full_name VARCHAR(120) NOT NULL,
 email VARCHAR(255) NOT NULL UNIQUE, password_hash VARCHAR(255) NOT NULL,
 is_active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMP NOT NULL
);
CREATE TABLE IF NOT EXISTS student_profiles (
 id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
 institution VARCHAR(180), course VARCHAR(120), semester VARCHAR(40)
);
-- Academic and planner tables are defined in academic.py and planner.py.
