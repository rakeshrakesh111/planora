-- Student task list, highest priority and earliest deadline first.
SELECT id, subject_id, title, due_date, estimated_minutes, priority, status
FROM study_tasks
WHERE user_id = :user_id
ORDER BY CASE priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
         due_date;
