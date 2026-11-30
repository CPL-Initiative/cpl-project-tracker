#!/usr/bin/env python3
"""_collected_first_listed.py — the day each program was first listed as collected with a gap noted or a bar.

Sam, 2026-11-29 (the Commons Phase 1 Dates widget): the programs collected with a named gap go on the day a census
first listed each one in `collected_with_gaps`, not on the day a counting rule began counting them; the programs
collected with only flags and a confidence bar go on the day the rule collected them. Before this file the widget
carried those days as a constant (NAMED_FIRST); "Don't hard-code data you can stamp."

What it writes:
  kb/status/collected_first_listed.json   {"schema", "what", "census_day", "first": {"college|control": [day, named]}}
                                          one entry a program ever listed, its first census day (UTC) and whether it
                                          was listed with a named gap (checks.gaps not empty) that first time.
  kb/status/commons_history.json          `collected_first`: {day: [named, bar]}, counted over the programs the
                                          newest census still lists (a program listed once and since dropped is not
                                          counted), so the days add up to that census's collected_with_gaps.

Usage:
  python3 kb/_collected_first_listed.py              add the committed census's new members (the census workflow)
  python3 kb/_collected_first_listed.py --backfill   rebuild `first` from the census file's git history (needs that
                                                     history in the checkout), then stamp
  python3 kb/_collected_first_listed.py --check      exit 1 when the history's counts differ from the files
Writes nothing else; reads no network.
"""
from __future__ import annotations

import argparse
import collections
import json
import os
import subprocess
import sys

CENSUS = "kb/status/harvest_gap_census.json"
FIRST = "kb/status/collected_first_listed.json"
HISTORY = "kb/status/commons_history.json"
WHAT = ("Each program ever listed in the gap census's collected_with_gaps: the UTC day of the first census that "
        "listed it, and 1 when that listing named a gap (checks.gaps), 0 when it carried only flags and a bar.")


def _load(root, rel, default=None):
    try:
        with open(os.path.join(root, rel), encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


def _write(root, rel, obj, sort_keys=False):
    with open(os.path.join(root, rel), "w", encoding="utf-8") as f:
        json.dump(obj, f, indent=1, ensure_ascii=False, sort_keys=sort_keys)
        f.write("\n")


def members(census):
    """(day, [(key, named)]) from one census, or None when it lists no members."""
    cg = (census or {}).get("collected_with_gaps")
    mem = cg.get("members") if isinstance(cg, dict) else None
    day = str((census or {}).get("written_at") or "")[:10]
    if not isinstance(mem, list) or len(day) != 10:
        return None
    return day, [("%s|%s" % (m.get("college"), m.get("control_number")), 1 if m.get("gaps") else 0)
                 for m in mem if isinstance(m, dict)]


def add(first, census):
    got = members(census)
    if got is None:
        return first, None
    day, rows = got
    for k, named in rows:
        if k not in first:
            first[k] = [day, named]
    return first, day


def counts(first, census):
    """{day: [named, bar]} over the members the census lists."""
    got = members(census)
    keep = {k for k, _ in got[1]} if got else set()
    c = collections.defaultdict(lambda: [0, 0])
    for k, (day, named) in first.items():
        if k in keep:
            c[day][0 if named else 1] += 1
    return {d: c[d] for d in sorted(c)}


def backfill(root):
    revs = subprocess.run(["git", "-C", root, "log", "--format=%H", "--reverse", "HEAD", "--", CENSUS],
                          capture_output=True, text=True, check=True).stdout.split()
    first = {}
    for h in revs:
        try:
            c = json.loads(subprocess.run(["git", "-C", root, "show", h + ":" + CENSUS],
                                          capture_output=True, text=True, check=True).stdout)
        except (subprocess.CalledProcessError, ValueError):
            continue
        add(first, c)
    return first, len(revs)


def stamp(root, first, census, census_day):
    _write(root, FIRST, {"schema": 1, "what": WHAT, "census_day": census_day, "first": dict(sorted(first.items()))})
    h = _load(root, HISTORY, None)
    if not isinstance(h, dict):
        h = {"schema": 1, "days": {}}
    h["collected_first"] = counts(first, census)
    _write(root, HISTORY, h, sort_keys=True)
    return h["collected_first"]


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--root", default=".")
    ap.add_argument("--backfill", action="store_true")
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    census = _load(a.root, CENSUS, {})
    if a.check:
        F = (_load(a.root, FIRST, {}) or {}).get("first") or {}
        want = counts(F, census)
        have = (_load(a.root, HISTORY, {}) or {}).get("collected_first") or {}
        ok = want == have and {k for k, _ in (members(census) or ("", []))[1]} <= set(F)
        print("collected_first current" if ok else "STALE: kb/status/commons_history.json collected_first. Run python3 kb/_collected_first_listed.py")
        return 0 if ok else 1
    if a.backfill:
        first, n = backfill(a.root)
        print("backfill: %d census commits, %d programs" % (n, len(first)))
    else:
        first = dict((_load(a.root, FIRST, {}) or {}).get("first") or {})
    first, day = add(first, census)
    out = stamp(a.root, first, census, day)
    print("collected_first: " + ", ".join("%s %d+%d" % (d, v[0], v[1]) for d, v in out.items()))
    return 0


if __name__ == "__main__":
    sys.exit(main())
