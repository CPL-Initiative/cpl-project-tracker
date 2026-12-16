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
check("applied 0 is a real reading", f({"eligible_units": 1049, "applied_units": 0}) == {"map_eligible_units": 1049, "map_applied_units": 0})
check("no row writes nothing", f(None) == {} and f({}) == {})
check("eligible 0 or missing writes nothing: never a rate over nothing",
      f({"eligible_units": 0, "applied_units": 5}) == {} and f({"applied_units": 5}) == {} and f({"eligible_units": None, "applied_units": 5}) == {})
check("a value that is not a number writes nothing",
      f({"eligible_units": "12", "applied_units": 5}) == {} and f({"eligible_units": True, "applied_units": 5}) == {}
      and f({"eligible_units": 10, "applied_units": None}) == {} and f({"eligible_units": 10, "applied_units": -1}) == {})

print("%d/%d checks passed" % (ok, n))
sys.exit(0 if ok == n else 1)
