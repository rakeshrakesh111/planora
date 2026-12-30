from .free_time import free_intervals
def find_reschedule_slot(day_start: int, day_end: int, busy: list[tuple[int, int]], duration: int):
    """Return the earliest free slot that fits duration, otherwise None."""
    if duration < 1:
        raise ValueError("duration must be positive")
    for start, end in free_intervals(day_start, day_end, busy):
        if end - start >= duration:
            return start, start + duration
    return None
