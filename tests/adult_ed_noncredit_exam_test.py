#!/usr/bin/env python3
"""The Adult Ed page's noncredit block (kb/_build_adult_ed_noncredit_exam.py) covers every college (S857).

Sam, 2026-12-21: "Expand the noncredit view to cover all 107 colleges / 2,807 Active & Approved noncredit programs and
all mirror-pair exam-credit opportunities." The block listed only the 81 colleges the CAEP inventory placed, and the
export's short names ("L.A. CITY", "LONG BEACH CITY") dropped 755 programs at 19 colleges silently.

Run from the repo root: python3 tests/adult_ed_noncredit_exam_test.py
"""
import csv
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _build_adult_ed_noncredit_exam as N  # noqa: E402

results = []


def check(name, ok, got=None):
    results.append(ok)
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  got %r" % (got,)))


xw = N.crosswalk()
for raw, want in [("L.A. CITY", "Los Angeles City College"), ("LONG BEACH CITY", "Long Beach City College"),
                  ("SAN FRANCISCO CITY", "City College of San Francisco"), ("WEST L.A.", "West Los Angeles College")]:
    e = N.export_college(xw, raw)
    check("the export's %s is %s" % (raw, want), bool(e) and e["college_name"] == want, e and e["college_name"])

live = [r for r in csv.DictReader(open(N.PROGRAMS, encoding="utf-8-sig"))
        if r.get("AWARD") == "Noncredit program" and r.get("STATUS") in N.PROGRAM_LIVE]
core = json.load(open(N.CORE, encoding="utf-8"))
block, rep = N.build(core)
check("every live noncredit program in the export is placed at a college", not rep["programs_unplaced"],
      rep["programs_unplaced"][:5])
n = sum(len(c["programs"]) for c in block["colleges"].values())
check("the block lists every live noncredit program (%d)" % len(live), n == len(live), n)
check("LA City, which the export spells L.A. CITY, lists its programs", len(block["colleges"].get("LA City", {}).get("programs") or []) > 0)
outside = sorted(n for n, c in block["colleges"].items() if not c["caep"])
check("colleges the inventory never placed are listed too", len(outside) >= 20, outside)
ced = {r["CONTROL NUMBER"].strip() for r in live if r["COLLEGE"] == "SANTA BARBARA CED"}
sb = {p[1] for p in block["colleges"].get("Santa Barbara", {}).get("programs") or []}
check("Santa Barbara's continuing education programs sit under Santa Barbara City College", ced and ced <= sb, ced - sb)
check("the committed page data is this build's", core.get("noncredit") == block)

print("\n%d/%d checks passed" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
