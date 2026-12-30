SELECT day_of_week, start_time, end_time, subject_id, location
FROM timetable_entries WHERE user_id = :user_id
ORDER BY day_of_week, start_time;
