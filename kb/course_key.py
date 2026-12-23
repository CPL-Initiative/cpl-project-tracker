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

A PROGRAM-RECORD PREFIX (S866n, 2026-12-23; hunt-courses-palomar-coci-prefix-codes-counted-missing-s866n).
Palomar's program records spell a code with a prefix its outlines do not print: AP for apprenticeship (AP AC 701 is
the outline AC 701), N for noncredit (N ESL 901 is ESL 901) and NAP (NAPPRE901 is PRE 901). 130 Active-program
courses held SLO rows and were counted as lacking them (live read 2026-12-23T09:18Z: AP 92, N 30, NAP 8; the same
read found the shape at no other college). prefix_aliases() joins such a code to its outline, and only when every
one of these holds, so it never moves a code that is a course of its own on an Active program or in the outlines
(one gap is left open on purpose: N MATH 15 would join a credit MATH 15 that holds an outline and sits on no
Active program; no such pair is live at Palomar, where every N target is a noncredit outline, second read of #5339):
  - the college is listed in PROGRAM_CODE_PREFIXES (the rule is the college's, never statewide);
  - no outline carries the full code;
  - an outline carries the code without the prefix (the longest listed prefix that fits wins);
  - no Active-program course carries the code without the prefix as its own code;
  - no second program code lands on the same outline (then neither moves).
It runs on the finished keys, after the fold, and PREFIX_SQL below mirrors it for the harvest row.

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


# The colleges whose program records print a prefix their outlines leave out, and the prefixes (see the docstring).
PROGRAM_CODE_PREFIXES = {"Palomar College": ("NAP", "AP", "N")}


def prefixes_for(names) -> tuple:
    """The prefixes of the first listed college among the given names (a college's names in the live tables)."""
    for n in names or ():
        if n in PROGRAM_CODE_PREFIXES:
            return tuple(sorted(PROGRAM_CODE_PREFIXES[n], key=lambda p: (-len(p), p)))
    return ()


def prefix_aliases(names, courses: set, outlines: set) -> dict:
    """{program-record key: the outline key it joins} for one college, on finished keys (Keyer.key's output).

    courses: the Active-program course keys; outlines: every key an outline row is live under (SLOs and objectives).
    Empty for a college PROGRAM_CODE_PREFIXES does not list."""
    out: dict[str, str] = {}
    for k in sorted(courses - outlines):
        for pre in prefixes_for(names):
            rest = k[len(pre):]
            if k.startswith(pre) and rest and rest in outlines and rest not in courses:
                out[k] = rest
                break
    landed: dict[str, int] = {}
    for rest in out.values():
        landed[rest] = landed.get(rest, 0) + 1
    return {k: rest for k, rest in out.items() if landed[rest] == 1}


def _prefix_values() -> str:
    return ", ".join("('%s', '%s')" % (c.replace("'", "''"), p) for c in sorted(PROGRAM_CODE_PREFIXES)
                     for p in PROGRAM_CODE_PREFIXES[c])


# prefix_aliases() in Postgres, as three CTEs over two the caller already holds: `crs` (college, code_key: the
# Active-program course keys) and `outl` (college, code_key: every outline key). `crk` is `crs` with each joined
# code under its outline's key; match outlines against `crk`. `crk` is materialized so the match hashes on both
# columns: inlined, the planner joined on college alone and the harvest row took 49 seconds (measured 2026-12-23).
PREFIX_SQL = """pfx(college, pre) as (values """ + _prefix_values() + """),
ali as (select distinct on (c.college, c.code_key) c.college, c.code_key, substr(c.code_key, length(x.pre) + 1) rest
        from crs c join pfx x on x.college = c.college and left(c.code_key, length(x.pre)) = x.pre
        where length(c.code_key) > length(x.pre)
          and not exists (select 1 from outl o where o.college = c.college and o.code_key = c.code_key)
          and exists (select 1 from outl o where o.college = c.college
                      and o.code_key = substr(c.code_key, length(x.pre) + 1))
          and not exists (select 1 from crs c2 where c2.college = c.college
                          and c2.code_key = substr(c.code_key, length(x.pre) + 1))
        order by c.college, c.code_key, length(x.pre) desc),
crk as materialized (select c.college, coalesce(a.rest, c.code_key) code_key from crs c
        left join (select * from ali a1 where (select count(*) from ali a2
                                               where a2.college = a1.college and a2.rest = a1.rest) = 1) a
          on a.college = c.college and a.code_key = c.code_key)"""
