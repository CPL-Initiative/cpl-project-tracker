#!/usr/bin/env python3
"""The committed fold list stays current with the committed course list.

kb/reference/cid_pattern_folds.json `groups` is every C-ID and CCN on file, the ones a ruling may name.
tests/cid_pattern_folds_test.py already holds that copy to kb/_build_cid_pattern_folds.official_titles().
On 2026-12-31 the daily build wrote a new common course (ENGL C1000E) and left the fold list one group
behind, so that check failed on main until #5952 refreshed the file by hand.

WHAT THIS GUARDS (each line names the mutation that turns it red):
  (1) the committed groups equal the C-IDs and CCNs on the committed course list, derived from that list
      with no hardcoded names. Red when a common course joins or leaves and the fold list is not refreshed;
  (2) the same comparison fails on a copy whose groups dropped one id the course list still holds, so a
      stale list cannot pass. Red when the check stops reading the course list;
  (3) scripts/daily_build.sh runs kb/_build_cid_pattern_folds.py --refresh after the pipeline that writes
      unified_courses_data.js, and a failure is not swallowed. Red when the daily build stops refreshing;
  (4) the daily workflow's commit list stages kb/reference/cid_pattern_folds.json. Red when the refresh
      writes a file the run never commits.

Run from repo root: python3 tests/cid_pattern_folds_groups_current_test.py
"""
import importlib.util
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAILS = []


def check(name, ok, got=None):
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  got: %r" % (got,)))
    if not ok:
        FAILS.append(name)


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, path))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


B = load("build_cid_pattern_folds", "kb/_build_cid_pattern_folds.py")
FOLDS = os.path.join(ROOT, "kb", "reference", "cid_pattern_folds.json")
disk = json.load(open(FOLDS, encoding="utf-8"))
live = B.official_titles(ROOT)
committed = disk.get("groups") or {}

# (1) committed groups match the committed course list
missing = sorted(set(live) - set(committed))
extra = sorted(set(committed) - set(live))
wrong_title = sorted(k for k in set(live) & set(committed) if committed[k] != live[k])
check("(1) the committed fold list names every C-ID and CCN on the committed course list, with the same titles",
      committed == live and len(live) > 0,
      {"missing": missing[:5], "extra": extra[:5], "wrong_title": wrong_title[:5],
       "committed": len(committed), "course_list": len(live)})

# (2) a stale copy fails the same comparison
check("(2) the course list holds at least one C-ID or CCN to drop", bool(live))
if live:
    dropped = next(iter(sorted(live)))
    stale = dict(committed)
    stale.pop(dropped, None)
    check("(2) a fold list that dropped one course-list group fails the comparison",
          stale != live, dropped)

# (3) the daily build refreshes the list after the pipeline
src = open(os.path.join(ROOT, "scripts", "daily_build.sh"), encoding="utf-8").read()
blocks = re.findall(r'^step "([^"]+)"[^\n]*<<\'STEP\'\n(.*?)^STEP$', src, re.M | re.S)


def at(pred):
    return next((i for i, (n, b) in enumerate(blocks) if pred(n, b)), -1)


pipeline = at(lambda n, b: n == "Run dashboard pipeline")
refresh = at(lambda n, b: "kb/_build_cid_pattern_folds.py" in b)
readiness = at(lambda n, b: "kb/_mid_readiness.py" in b)
body = blocks[refresh][1] if refresh >= 0 else ""
check("(3) the daily build runs the fold-list refresh", refresh >= 0)
check("(3) the refresh runs after the pipeline that writes the course list",
      pipeline >= 0 and refresh > pipeline)
check("(3) the refresh runs before the re-mint readiness count, which applies the folds",
      readiness >= 0 and refresh < readiness)
check("(3) the refresh is --refresh, and a failure is not swallowed",
      "--refresh" in body and "||" not in body and "python3 kb/_build_cid_pattern_folds.py --refresh" in body,
      body)

# (4) the commit list stages the file
wf = open(os.path.join(ROOT, ".github", "workflows", "daily-dashboard.yml"), encoding="utf-8").read()
check("(4) the commit step stages kb/reference/cid_pattern_folds.json",
      "kb/reference/cid_pattern_folds.json" in wf
      and re.search(r"git add[\s\S]*kb/reference/cid_pattern_folds\.json", wf) is not None)

print("%d failed" % len(FAILS) if FAILS else "all passed")
sys.exit(1 if FAILS else 0)
