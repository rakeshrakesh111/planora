def free_intervals(day_start: int, day_end: int, busy_intervals: list[tuple[int, int]]) -> list[tuple[int, int]]:
    """Return gaps after clipping and merging overlapping commitments."""
    if day_end <= day_start:
        raise ValueError("day_end must be later than day_start")
    busy = sorted((max(day_start, a), min(day_end, b)) for a, b in busy_intervals if b > day_start and a < day_end)
    merged = []
    for start, end in busy:
        if end <= start:
            continue
        if merged and start <= merged[-1][1]:
            merged[-1] = (merged[-1][0], max(merged[-1][1], end))
        else:
            merged.append((start, end))
    free, cursor = [], day_start
    for start, end in merged:
        if cursor < start:
            free.append((cursor, start))
        cursor = max(cursor, end)
    if cursor < day_end:
        free.append((cursor, day_end))
    return free
