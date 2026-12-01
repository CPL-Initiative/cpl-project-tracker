#!/usr/bin/env python3
"""course_key.py: the one course-code key the Commons counts match courses on (S761, PR 1 of COBIx's "stale notes
must not hide loaded records" plan; the sweep's finding 1, kb/reports/hidden_blockers_sky_sweep_2026-12-01.md).

WHY. coci_program_courses and course_outcomes spell one course two ways: Solano's Active programs list ACCT 1, ACCT 2
and ACCT 50 and its outlines ACCT 001, ACCT 002 and ACCT 050; West Valley's ACCT 10 against ACCT010. The key of
d-course-key-normalized-s648 (upper case, spaces and hyphens removed) left about 4,700 loaded SLO courses and 4,200
objective courses counted as missing, and a scheduler that re-queued those colleges every night.

THE KEY, two steps:
  raw   upper case with spaces and hyphens removed (d-course-key-normalized-s648, unchanged): "ANTH C141" and
        "ANTHC 141" are one course.
  fold  leading zeros dropped in each numeric run: ACCT001 -> ACCT1, ACCT010 -> ACCT10, ACCT000 -> ACCT0. A run that
        follows a decimal point keeps its zeros (1.05 is not 1.5).
A key folds only where the fold is unambiguous. Where two distinct raw keys at one college fold to the same key in
one source (the Active course list, or the outlines on file), both keep their raw key, so the two courses stay apart
and match only exactly (85 Active key pairs collide live on 2026-12-01). The SQL below mirrors this, so the harvest
row, the Commons counts and the scheduler gap read one key. This supersedes d-course-key-normalized-s648.

Guard: tests/loaded_outranks_notes_test.py, and tests/queue_status_test.py for the SQL.
"""
from __future__ import annotations

import re

RAW_RE = re.compile(r"[\s\-]+")
FOLD_RE = re.compile(r"(^|[^0-9.])0+([0-9])")
# The same two steps in Postgres. FOLD_PATTERN is one string for both engines; tests pin the Python regex to it.
FOLD_PATTERN = r"(^|[^0-9.])0+([0-9])"
COURSE_KEY_SQL = "upper(regexp_replace(%s, '[\\s-]+', '', 'g'))"
FOLD_SQL = "regexp_replace(%s, '" + FOLD_PATTERN + "', '\\1\\2', 'g')"


def raw_key(code) -> str | None:
    """Upper case, spaces and hyphens removed; None for an empty code."""
    c = RAW_RE.sub("", str(code or "")).upper()
    return c or None


def fold(raw: str | None) -> str | None:
    """Leading zeros dropped in each numeric run that does not follow a decimal point."""
    return FOLD_RE.sub(r"\1\2", raw) if raw else raw


def ambiguous(*code_sets) -> set:
    """The folded keys two distinct raw keys share inside any one of the given sets (one set per source)."""
    out = set()
    for codes in code_sets:
        seen: dict[str, str] = {}
        for r in codes:
            if not r:
                continue
            f = fold(r)
            if f in seen and seen[f] != r:
                out.add(f)
            seen.setdefault(f, r)
    return out


class Keyer:
    """One college's key: fold, unless the folded key is ambiguous at that college, then the raw key."""

    def __init__(self, *code_sets):
        self.ambiguous = ambiguous(*code_sets)

    def key(self, raw: str | None) -> str | None:
        if not raw:
            return None
        f = fold(raw)
        return raw if f in self.ambiguous else f
