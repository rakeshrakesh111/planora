-- Derived progress report for one student.
SELECT user_id, COUNT(*) AS total_tasks,
       SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_tasks
FROM study_tasks
WHERE user_id = :user_id
GROUP BY user_id;
