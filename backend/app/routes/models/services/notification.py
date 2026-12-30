def session_reminder(title: str, starts_at: str) -> dict[str, str]:
    return {"title": "Study session reminder", "message": f"{title} is scheduled for {starts_at}."}
def deadline_reminder(title: str, due_date: str) -> dict[str, str]:
    return {"title": "Upcoming deadline", "message": f"{title} is due on {due_date}."}
