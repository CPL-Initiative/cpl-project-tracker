"""A hunt row's recheck date, as a test may pin it.

A recheck moves the date on a live row in kb/reference/area_hunt_seeds.json and says why in recheck_note. A test that
pins the first date to a live row therefore turns main red the day someone works the row (2026-12-24, #5385).
"""


def recheck_ok(row, first):
    """True on the first recheck date, or on a later one that carries the recheck's note."""
    now = row.get("recheck_on") or ""
    return now == first or (now > first and bool(row.get("recheck_note")))
