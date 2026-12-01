"""Which read of a course is the newer one: by its date, never by the run number's size.

Sam, 2026-11-30 1:55 PM PT (relayed by COBIx; r-cor-read-ranking-newer-read-wins-sam-2026-11-30): Grok and tracker
course_outcomes rows rank by read date, so the newer read wins. A Grok wave's run is 14 digits and a tracker run 11,
so ranking by int(read_run) would let any Grok read outrank every later tracker reread.

Two keys, one rule:
- read_ranks(heads): each filed read (kb/course_outcomes/<host>/read_*.json, one run's slices) by its date: the
  earliest `at` among its slices, so every part of one read shares one rank. Every filed slice carries `at`, and
  scripts/cor_drop_intake.py refuses a Grok drop without it.
- row_rank(row): a course_outcomes row. The table keeps no read date, so `loaded_at` stands for it; the run number
  breaks a tie. A row with no loaded_at ranks below every row with one.
"""
from __future__ import annotations

from datetime import datetime, timezone


def _when(text) -> datetime | None:
    if not text:
        return None
    try:
        t = datetime.fromisoformat(str(text).strip().replace("Z", "+00:00"))
    except ValueError:
        return None
    return t if t.tzinfo else t.replace(tzinfo=timezone.utc)


def _run(value) -> int:
    try:
        return int(value or 0)
    except (TypeError, ValueError):
        return 0


_NEVER = datetime.min.replace(tzinfo=timezone.utc)


def row_rank(row: dict) -> tuple:
    """A course_outcomes row's place among the reads of its course: (loaded_at, read_run)."""
    return (_when(row.get("loaded_at")) or _NEVER, _run(row.get("read_run")))


def read_ranks(heads) -> dict:
    """(path, head) pairs -> {str(run): (read date, run)}, the read date being the earliest `at` of the run's slices.
    A slice whose `at` is missing or unreadable stops the load: ranking it by its run number is the error this rule
    closes."""
    first: dict = {}
    for path, head in heads:
        when = _when(head.get("at"))
        if when is None:
            raise SystemExit("%s: read %s carries no readable `at`; a read is ranked by its date, never by its run "
                             "number" % (path or "a read file", head.get("run")))
        run = str(head.get("run"))
        if run not in first or when < first[run]:
            first[run] = when
    return {run: (when, _run(run)) for run, when in first.items()}


def newest_runs(rows, key) -> dict:
    """key(row) -> the read_run of that group's newest read, by row_rank."""
    best: dict = {}
    for r in rows:
        k = key(r)
        if k is None:
            continue
        rank = row_rank(r)
        if k not in best or rank > best[k]:
            best[k] = rank
    return {k: v[1] for k, v in best.items()}
