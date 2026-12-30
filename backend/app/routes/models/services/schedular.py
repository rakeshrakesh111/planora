def split_session(interval: tuple[int, int], max_minutes: int, break_minutes: int = 0) -> list[tuple[int, int]]:
    """Split a free interval into bounded study sessions."""
    if max_minutes < 1 or break_minutes < 0:
        raise ValueError("max_minutes must be positive and break_minutes cannot be negative")
    start, end = interval
    sessions = []
    while start < end:
        finish = min(start + max_minutes, end)
        sessions.append((start, finish))
        start = finish + break_minutes
    return sessions
