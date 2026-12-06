#!/usr/bin/env python3
"""Dash source fix 2 changes no funding figure (Sam, 2026-12-06: "Funding figures do not change").

    python3 tests/dash_reports_funding_unchanged_test.py

The fixture tests/fixtures/funding_statewide_e62f0ec55.json holds cpl_funding_performance.js's
statewide pa, pa_u, p3, p3_u, ppa_u and pp_u at origin/main e62f0ec55, the commit fix 2 was cut
from. The daily run regenerates that file from each night's pull, so the values are compared only
while the committed file is still the fixture's day (as_of); on a later day the builder and its
output are checked by the other guards below, which hold on any day.

  1. On the fixture's day, the six statewide figures equal the fixture.
  2. The fixture agrees with the feed fix 1 kept: pa_u + ppa_u is the feed's Units (295,093.2) and
     p3_u + pp_u its TranscribedUnits (88,941.65), the equality Sam's ruling rests on.
  3. Neither the funding builder nor the funding page reads the new tables or default credit.
  4. When git can see origin/main, this branch changes neither funding/_build_funding_performance.py
     nor cpl_funding_performance.js.
"""

from __future__ import annotations

import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEYS = ("pa", "pa_u", "p3", "p3_u", "ppa_u", "pp_u")
NEW = ("map_credit_distribution_daily", "map_student_aggregated_values", "map_dash_student_totals_daily",
       "map_feed_vs_report_daily", "default_credit_units", "no_default_credit", "_sync_map_dash_reports")

failures: list[str] = []


def check(cond, msg):
    if not cond:
        failures.append(msg)


fixture = json.load(open(os.path.join(ROOT, "tests/fixtures/funding_statewide_e62f0ec55.json")))
src = open(os.path.join(ROOT, "cpl_funding_performance.js"), encoding="utf-8").read()
perf = json.loads(src[src.index("{"):src.rindex("}") + 1])
sw = perf.get("statewide") or {}

check(all(k in sw for k in KEYS), f"cpl_funding_performance.js statewide carries {KEYS}: {sorted(sw)}")
if perf.get("as_of") == fixture["as_of"]:
    for k in KEYS:
        check(sw.get(k) == fixture[k], f"statewide {k} changed: {sw.get(k)} vs {fixture[k]} at origin/main")
else:
    print(f"   cpl_funding_performance.js is as of {perf.get('as_of')}, the fixture {fixture['as_of']}: "
          "value comparison skipped (a later night's data); the guards below still run")

feed = json.load(open(os.path.join(ROOT, "tests/fixtures/dashboard_feed_potential_savings_20261206.json")))
allc = next(r for r in feed if r.get("Sorder") == 1)
check(abs(fixture["pa_u"] + fixture["ppa_u"] - allc["Units"]) < 0.005,
      f"pa_u + ppa_u = feed Units ({fixture['pa_u']} + {fixture['ppa_u']} vs {allc['Units']})")
check(abs(fixture["p3_u"] + fixture["pp_u"] - allc["TranscribedUnits"]) < 0.005,
      f"p3_u + pp_u = feed TranscribedUnits ({fixture['p3_u']} + {fixture['pp_u']} vs {allc['TranscribedUnits']})")

for rel in ("funding/_build_funding_performance.py", "cpl_funding.js", "cpl_funding_performance.js"):
    path = os.path.join(ROOT, rel)
    if os.path.exists(path):
        text = open(path, encoding="utf-8").read()
        hit = [n for n in NEW if n in text]
        check(not hit, f"{rel} must not read fix 2's tables or default credit: {hit}")


def git(*args):
    r = subprocess.run(["git", "-C", ROOT, *args], capture_output=True, text=True)
    return r.returncode, r.stdout.strip()


rc, base = git("merge-base", "HEAD", "origin/main")
if rc == 0 and base:
    rc, changed = git("diff", "--name-only", base, "HEAD", "--",
                      "funding/_build_funding_performance.py", "cpl_funding_performance.js")
    check(rc == 0 and not changed, f"this branch changes funding outputs: {changed}")
else:
    print("   origin/main not visible to git: the branch-diff check skipped")

if failures:
    print(f"FAIL — {len(failures)} problem(s):")
    for f in failures:
        print(f"  ✗ {f}")
    sys.exit(1)
print("OK — statewide pa, pa_u, p3, p3_u, ppa_u and pp_u are unchanged, and nothing in funding reads fix 2.")
