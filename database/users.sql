-- Never expose password_hash to application users.
SELECT id, full_name, email, is_active, created_at
FROM users WHERE id = :user_id;
