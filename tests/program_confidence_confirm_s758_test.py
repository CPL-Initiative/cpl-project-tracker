#!/usr/bin/env python3
"""A person's confirm raises a program's confidence bar; its absence never lowers it (S758).

WHY. Sam, 2026-11-30, 11:59 AM PT, call 1: "A confirm raises the bar, and its absence never lowers it. Wire checked
(and who/when) into kb/_program_confidence_bar.py that way. Do not invent a penalty that hides a strong machine score
when confirm is absent." His 6:45 AM ruling keeps checked on the back end as a score input, never a front-end count.

Each check pins one side of that: a weak machine bar rises to the settled line (CONFIRM_BAR) with its confirm named
and the machine value kept; a strong one stays where it is; no confirm, a cohort's check or a refused record changes
nothing; the person's address never rides on the bar.

Run from repo root: python3 tests/program_confidence_confirm_s758_test.py
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_confidence_bar as B  # noqa: E402

checks, failures = [0], []


def check(cond, msg):
    checks[0] += 1
    if not cond:
        failures.append(msg)
        print("FAIL", msg)
    else:
        print("ok  ", msg)


def result(value, refused=None):
    return {B.BAR: {"value": value, "factors": {"x": value}, "discounts": {}, "formula": B.FORMULA}, B.FLAGS: [],
            "refused": refused}


PERSON = {"checked": True, "checked_by": "someone@college.edu", "checked_at": "2026-10-14T18:02:03Z"}
COHORT = {"checked": True, "checked_by": "trial@bot", "checked_at": "2026-10-14T18:02:03Z"}

c = B.confirm_of(PERSON)
check(c == {"by": "a person", "at": "2026-10-14"}, "confirm_of: a person's check is who (a person, no address) and when")
check(B.confirm_of(COHORT) is None, "confirm_of: a cohort's check is no person's confirm")
check(B.confirm_of({"checked": False}) is None and B.confirm_of(None) is None, "confirm_of: an unchecked row is none")

low = B.with_confirm(result(30), c)
check(low[B.BAR]["value"] == B.CONFIRM_BAR and low[B.BAR]["machine_value"] == 30
      and low[B.BAR][B.CONFIRMED] == {"by": "a person", "at": "2026-10-14"},
      "a confirm raises a weak bar to the settled line, keeps the machine value and names who and when")
high = B.with_confirm(result(97), c)
check(high[B.BAR]["value"] == 97, "a confirm never lowers a strong machine bar")
plain = result(97)
check(B.with_confirm(plain, None) is plain and B.with_confirm(result(42), None)[B.BAR]["value"] == 42
      and B.CONFIRMED not in B.with_confirm(result(42), None)[B.BAR],
      "no confirm: the result comes back unchanged, with no penalty and no confirmed key")
check(B.with_confirm(result(0, refused="no_record: x"), c)[B.BAR]["value"] == 0, "a refused record stays 0")
check("someone@college.edu" not in repr(low), "the address never rides on the bar")
check(B.from_checks({B.BAR: {"value": 20, "factors": {}, "discounts": {}, "formula": B.FORMULA}, B.FLAGS: []},
                    confirm=c)[B.BAR]["value"] == B.CONFIRM_BAR
      and B.from_checks({B.BAR: {"value": 20, "factors": {}, "discounts": {}, "formula": B.FORMULA}, B.FLAGS: []})[B.BAR]["value"] == 20,
      "from_checks: a live row's stored bar rises with a confirm and stays without one")

print("%d checks, %d failures" % (checks[0], len(failures)))
sys.exit(1 if failures else 0)
