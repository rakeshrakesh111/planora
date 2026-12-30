SELECT id, name, code, color
FROM subjects WHERE user_id = :user_id ORDER BY name;
