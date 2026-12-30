from datetime import date
PRIORITY_RANK = {"urgent": 0, "high": 1, "medium": 2, "low": 3}
def task_sort_key(task):
    """Urgency first, then nearest due date, then stable ID."""
    return (PRIORITY_RANK.get(str(getattr(task, "priority", "medium")).lower(), 2),
            getattr(task, "due_date", None) or date.max, getattr(task, "id", 0))
