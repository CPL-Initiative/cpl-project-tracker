#!/usr/bin/env python3
"""How many programs are ready for a paid read tonight (tail mode; Sam, 2026-12-13).

Sam's Dec 13 re-plan (docs/rulings_sources/2026-12-13-collect-replan.md): the nightly program queue fires a paid
read "only when harvest_gap_census.json shows 25+ programs ready to read or a hunt row frees a batch". Ready to read
is the census's `paid_read` lever: a program whose page a capture already found and no extraction has read
(kb/_harvest_gap_census.py). A `reader_page_assignment` program needs a reader change first, so it is listed apart
and not counted.

Reads kb/status/harvest_gap_census.json only; calls nothing and writes nothing. Exit 0 either way; the last line is
the verdict a firing copies into its night section.

    python3 scripts/programs_ready_to_read.py [--census PATH] [--floor 25]
"""
import argparse
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CENSUS = os.path.join(ROOT, "kb", "status", "harvest_gap_census.json")
FLOOR = 25


def ready(census):
    """(ready by college, waiting on a reader change by college), each {college: programs}, from the levers."""
    out = {"paid_read": {}, "reader_page_assignment": {}}
    for lever in census.get("levers") or []:
        if lever.get("kind") == "paid" and lever.get("lever") in out:
            scope = str(lever.get("scope") or "statewide")
            out[lever["lever"]][scope] = out[lever["lever"]].get(scope, 0) + int(lever.get("programs") or 0)
    return out["paid_read"], out["reader_page_assignment"]


def verdict(census, floor=FLOOR):
    now, later = ready(census)
    n = sum(now.values())
    return {"ready": n, "by_college": dict(sorted(now.items(), key=lambda kv: (-kv[1], kv[0]))),
            "waiting_on_a_reader_change": sum(later.values()), "floor": floor, "fire": n >= floor,
            "census_written_at": census.get("written_at")}


def main(argv=None):
    ap = argparse.ArgumentParser(description="programs ready for a paid read (tail mode)")
    ap.add_argument("--census", default=CENSUS)
    ap.add_argument("--floor", type=int, default=FLOOR)
    a = ap.parse_args(argv)
    try:
        with open(a.census, encoding="utf-8") as f:
            census = json.load(f)
    except (OSError, ValueError) as e:
        sys.exit("cannot read the census %s: %s" % (a.census, e))
    v = verdict(census, a.floor)
    for college, n in v["by_college"].items():
        print("%4d  %s" % (n, college))
    print("%d program(s) wait on a reader change (reader_page_assignment), not counted" % v["waiting_on_a_reader_change"])
    print("Ready to read: %d (census of %s; floor %d): %s"
          % (v["ready"], v["census_written_at"], v["floor"],
             "fire the paid read" if v["fire"] else "no paid read tonight unless a hunt row frees a batch"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
