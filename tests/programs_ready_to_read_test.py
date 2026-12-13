#!/usr/bin/env python3
"""Tail mode's count of programs ready for a paid read (scripts/programs_ready_to_read.py; Sam, 2026-12-13).

What has to stay true:
  - ready to read counts the census's paid_read lever only; a program that waits on a reader change is not counted;
  - the paid read fires at 25 or more and not at 24;
  - the routine page names the script, the floor, the twice-weekly captures and the end of keep-better rereads, and
    links the ruling's source; the committed census reads without error.
Run from the repo root: python3 tests/programs_ready_to_read_test.py
"""
import importlib.util
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("ready", os.path.join(ROOT, "scripts", "programs_ready_to_read.py"))
R = importlib.util.module_from_spec(spec)
spec.loader.exec_module(R)

fails, count = [], [0]


def check(msg, cond, detail=None):
    count[0] += 1
    print(("ok   " if cond else "FAIL ") + msg + ("" if cond or detail is None else " (%s)" % (detail,)))
    if not cond:
        fails.append(msg)


def census(*levers):
    return {"written_at": "2026-12-13 14:46Z",
            "levers": [{"lever": lv, "scope": s, "programs": n, "kind": k} for lv, s, n, k in levers]}


c = census(("paid_read", "A College", 20, "paid"), ("paid_read", "B College", 4, "paid"),
           ("reader_page_assignment", "C College", 23, "paid"), ("reader_page_search", "statewide", 865, "free"),
           ("program_course_file_refresh", "statewide", 1189, "free"))
v = R.verdict(c)
check("ready counts the paid_read lever only: 24, with 23 waiting on a reader change",
      v["ready"] == 24 and v["waiting_on_a_reader_change"] == 23 and v["by_college"] == {"A College": 20, "B College": 4}, v)
check("24 does not fire", v["fire"] is False)
c["levers"][1]["programs"] = 5
check("25 fires", R.verdict(c)["fire"] is True and R.verdict(c)["ready"] == 25)
check("an empty census reads zero and does not fire", R.verdict({})["ready"] == 0 and R.verdict({})["fire"] is False)
with open(R.CENSUS, encoding="utf-8") as f:
    live = R.verdict(json.load(f))
check("the committed census reads", isinstance(live["ready"], int) and live["floor"] == 25)
page = open(os.path.join(ROOT, "docs", "reference", "scheduled_sessions.md"), encoding="utf-8").read()
check("the routine page carries tail mode: the script, the floor, twice a week, no keep-better reread, the source",
      all(w in page for w in ("scripts/programs_ready_to_read.py", "At 25 or more", "twice a week",
                               "No keep-better reread", "rulings_sources/2026-12-13-collect-replan.md")))

print("\n%d checks, %d failed" % (count[0], len(fails)))
sys.exit(1 if fails else 0)
