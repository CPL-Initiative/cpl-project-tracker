#!/usr/bin/env python3
"""Local subject codes whose meaning differs by college (re-mint step 3, S849).

The S842 misfiles came from one root (Sam, 2026-12-19: "something went wrong in our remint procedures"): a reader
that takes a local subject code with no college gives every college the code's statewide majority meaning, and a
code that names another subject at one college files that college's courses under the majority subject (DA: Advanced
Tap Dance became DENT M1009). Step 2 (#5195) guarded the pile mint. This module is the same idea for any reader that
files a course by its code: it measures, from the courses the identity files already hold, which codes split by
college, and what each college's own courses carry.

  holders(memberships, records, skip)  every (code, college, discipline) an identity member carries: the code
                                        normalized as the mint reads it, the discipline its M-ID's record names. An
                                        M-ID in skip (the misfile sweep's flags) carries nothing: a misfiled holder
                                        would teach the reader the very mistake it is guarding against.
  SplitCodes(rows)                      per code, each college's most common discipline; .split(code) is True when
                                        two colleges' most common disciplines differ; .of(code, college) is that
                                        college's own.
  misfiled_mids(path)                   the M-IDs the S842 sweep flagged, at any confidence (S848: every flag stops
                                        voting).

TOP is read nowhere (CLAUDE.md Rule 7). Units never split an identity and play no part here.
"""
import json
import os
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
MISFILE_SWEEP = os.path.join(HERE, "remint_dryrun", "s842_misfile_sweep.json")


def norm_code(s):
    """The local subject code as the mint reads it (kb/_seed_coci_minted_mids.py normsubj)."""
    import sys
    if HERE not in sys.path:
        sys.path.insert(0, HERE)
    import _seed_coci_minted_mids as seed  # noqa: E402
    return seed.normsubj(s or "")


def misfiled_mids(path=MISFILE_SWEEP):
    if not os.path.exists(path):
        return frozenset()
    with open(path, encoding="utf-8") as f:
        return frozenset(x["mid"] for x in (json.load(f).get("flags") or []) if x.get("mid"))


def holders(memberships, records, skip=frozenset()):
    out = []
    for cid, rows in (memberships or {}).items():
        if not isinstance(rows, list) or cid in skip:
            continue
        disc = (records.get(cid) or {}).get("discipline")
        if not disc:
            continue
        for m in rows:
            if m.get("college") and m.get("subject"):
                out.append((norm_code(m["subject"]), m["college"], disc))
    return out


class SplitCodes:
    def __init__(self, rows):
        by = defaultdict(lambda: defaultdict(Counter))
        for code, college, disc in rows:
            by[code][college][disc] += 1
        # a tie at one college reads as its alphabetically first discipline, so the answer never depends on order
        self.own = {code: {col: sorted(c.items(), key=lambda kv: (-kv[1], kv[0]))[0][0] for col, c in cols.items()}
                    for code, cols in by.items()}
        self.codes = {code: sorted(set(cols.values())) for code, cols in self.own.items() if len(set(cols.values())) > 1}

    def split(self, code):
        return norm_code(code) in self.codes

    def of(self, code, college):
        return (self.own.get(norm_code(code)) or {}).get(college)

    def meanings(self, code):
        return self.codes.get(norm_code(code), [])
