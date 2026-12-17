#!/usr/bin/env python3
"""College Activity's Applied rate reads MAP's eligible and applied units from one nightly row.

Guards the failure modes: a rate over nothing (eligible missing, zero or not a number), a
held-back row still writing units, and the two keys leaving a college's record.
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import excel_to_dashboard as E  # noqa: E402

n = ok = 0


def check(name, cond, detail=""):
    global n, ok
    n += 1
    ok += bool(cond)
    print(("  ok   " if cond else "  FAIL ") + name + ("" if cond else "  " + str(detail)))


f = E._applied_rate_fields
check("eligible and applied units are carried, rounded", f({"eligible_units": 53163.004, "applied_units": 34366.5})
      == {"map_eligible_units": 53163.0, "map_applied_units": 34366.5})
# The goal stars' credit delivered reads transcribed units from the same row (2026-12-16).
check("transcribed units ride with the pair, rounded", f({"eligible_units": 1000, "applied_units": 400, "transcribed_units": 70.126})
      == {"map_eligible_units": 1000, "map_applied_units": 400, "map_transcribed_units": 70.13})
check("transcribed 0 is a real reading", f({"eligible_units": 1000, "applied_units": 0, "transcribed_units": 0}).get("map_transcribed_units") == 0)
check("transcribed units missing, negative or not a number are left off, and the pair stays",
      all(f({"eligible_units": 10, "applied_units": 5, "transcribed_units": v}) == {"map_eligible_units": 10, "map_applied_units": 5}
          for v in (None, -1, "3", True)))
check("transcribed units are never written without the pair",
      f({"eligible_units": 0, "applied_units": 5, "transcribed_units": 3}) == {} and f({"transcribed_units": 3}) == {})
check("applied 0 is a real reading", f({"eligible_units": 1049, "applied_units": 0}) == {"map_eligible_units": 1049, "map_applied_units": 0})
check("no row writes nothing", f(None) == {} and f({}) == {})
check("eligible 0 or missing writes nothing: never a rate over nothing",
      f({"eligible_units": 0, "applied_units": 5}) == {} and f({"applied_units": 5}) == {} and f({"eligible_units": None, "applied_units": 5}) == {})
check("a value that is not a number writes nothing",
      f({"eligible_units": "12", "applied_units": 5}) == {} and f({"eligible_units": True, "applied_units": 5}) == {}
      and f({"eligible_units": 10, "applied_units": None}) == {} and f({"eligible_units": 10, "applied_units": -1}) == {})

print("%d/%d checks passed" % (ok, n))
sys.exit(0 if ok == n else 1)
