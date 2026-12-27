#!/usr/bin/env python3
"""kb/reference/area_hunt_seeds.json agrees with itself (S772; COBIx's note on #4159).

WHAT THIS GUARDS:
  (1) totals.rows equals the number of rows;
  (2) each totals.by_area[a] equals the count of rows whose area is a, and no row's area is missing from by_area;
  (3) no hunt row sits in `gaps`. A gap is a note on a row, {area, id, missing}, and its id is a row's hunt- id, so
      the id alone cannot tell them apart; a gap that carries any other field (examples, frees, found_on ...) is a
      hunt row filed in the wrong array, and it never reaches the Collect hunts: kb/_collect_hunts.py
      `_seed_file_rows()` reads only `rows` (#4159's head 612d5515 filed one there);
  (4) every gap names a row: a gap whose id no row carries is an orphan left when its row was retired or split
      (S773 removed three: hunt-courses-mtsac-webcms, hunt-courses-elumen-8, hunt-courses-elumen-5-shells).
  (5) a row's `frees`, where it has one, is {"n": <whole number, or null when unknown>, "what": ...}. A sentence there reads well and stops
      the hunt reader, which adds the numbers up (S880, #5600).

Run from repo root: python3 tests/area_hunt_seeds_totals_test.py
Or against another copy:  python3 tests/area_hunt_seeds_totals_test.py PATH
"""
import collections
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "kb", "reference", "area_hunt_seeds.json")
FAILS = []


def check(name, ok, got=None):
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  got: %r" % (got,)))
    if not ok:
        FAILS.append(name)


d = json.load(open(PATH))
rows = d.get("rows") or []
totals = d.get("totals") or {}
by_area = totals.get("by_area") or {}

check("totals.rows == len(rows)", totals.get("rows") == len(rows), (totals.get("rows"), len(rows)))

counted = collections.Counter(r.get("area") for r in rows)
for area in sorted(set(by_area) | set(counted), key=str):
    check("totals.by_area[%s] == rows with that area" % area, by_area.get(area) == counted.get(area, 0),
          (by_area.get(area), counted.get(area, 0)))

GAP_FIELDS = {"area", "id", "missing"}
misfiled = [(g.get("id"), sorted(set(g) - GAP_FIELDS)[:5]) for g in (d.get("gaps") or [])
            if isinstance(g, dict) and str(g.get("id") or "").startswith("hunt-") and set(g) - GAP_FIELDS]
check("no hunt row sits in gaps (only rows reach _seed_file_rows)", not misfiled, misfiled)

row_ids = {r.get("id") for r in rows}
orphans = [g.get("id") for g in (d.get("gaps") or []) if isinstance(g, dict) and g.get("id") not in row_ids]
check("every gap names a row (no orphan gap left by a retired row)", not orphans, orphans)

loose = [r.get("id") for r in rows if r.get("frees") is not None
         and not (isinstance(r["frees"], dict) and type(r["frees"].get("n")) in (int, type(None)))]
check("every frees is a count with its words, never a sentence", not loose, loose)

if FAILS:
    print("%d FAILED" % len(FAILS))
    sys.exit(1)
print("all passed")
