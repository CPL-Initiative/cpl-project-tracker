#!/usr/bin/env python3
"""S773n: a capture accounts for every pin it is handed, the ones site_pinned() passes over included.

    python3 tests/program_requirements_pins_passed_over_s773n_test.py

WHY. site_pinned() (kb/_program_requirements_college.py) reads a pin only for a program with a closed course list and
wrote nothing of the rest, so a capture's site_pins named 9 of the 35 item 1 pins that six colleges were handed
(Foothill 3 of 14, Imperial Valley and San Diego Miramar null), and nobody could tell a pin that was refused from a
pin that was never tried (f-item1-capture-reports-few-pins-s773n, f-pin-passed-over-without-closed-list-s773n). Norco's
capture 47296176643 is the worked case: 30056 was refused on its heading and filed; 30096, 30097 and 30101 have no
closed list and were absent.

  1. site_pins_passed() writes a line for each pin site_pinned() left out, with its kind, and none for a pin
     site_pinned() answered.
  2. site_pinned()'s own answer is unchanged: it still writes nothing for a no-closed-list program, so no record moves
     (the capture files such a program no_closed_list before it looks at a pin).
  3. site_pins_lookup() joins the title-and-award lookup's answer, and says whether the page found is the pinned one.
  4. A passed-over line never reads as a heading refusal (tests/program_requirements_pin_plural_s742_test.py, section
     7, reads every filed account for the word).
  5. The capture wires both in (a source check: the capture needs a browser).
Pure stdlib.
"""
import inspect
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_requirements_college as C  # noqa: E402

FAILS = []
N = [0]


def check(ok, what):
    N[0] += 1
    print(("ok   " if ok else "FAIL ") + what)
    if not ok:
        FAILS.append(what)


BASE = "https://rccd.curriqunet.com/catalog/alias/nc-catalog/iq/5367/"
PINS = {
    "30056": {"url": BASE + "5569/5270"},
    "30096": {"url": BASE + "5467/5162"},
    "30097": {"url": BASE + "5467/5162"},
    "30101": {"url": BASE + "5467/5173"},
    "99999": {"url": BASE + "5467/9999"},
}
PROGRAMS = [
    {"control_number": "30056", "title": "Accounting", "award": "A.S. Degree", "closed_list": ["ACC 1A", "ACC 1B"]},
    {"control_number": "30096", "title": "Construction Technology", "award": "Certificate of Achievement",
     "closed_list": []},
    {"control_number": "30097", "title": "Construction Technology", "award": "A.S. Degree", "closed_list": []},
    {"control_number": "30101", "title": "Early Childhood Intervention Assistant", "award": "A.A. Degree",
     "closed_list": []},
]
PAGES = [{"url": BASE + "5569/5270", "title": "",
          "h1": "Business Administration: Accounting Concentration - Associate of Science Degree and Certificate of "
                "Achievement - NAS523 / NCE523", "body": "ACC 1A ACC 1B"},
         {"url": BASE + "5467/5162", "title": "",
          "h1": "Construction Technology - Associate of Science Degree and Certificate of Achievement - "
                "NAS532/C/NCE532", "body": ""}]

print("1. every pin has a line")
pinned = C.site_pinned(PROGRAMS, PAGES, PINS)
check(set(pinned) == {"30056"} and "why" in pinned["30056"],
      "2 site_pinned() answers the closed-list program alone, as before: %r" % sorted(pinned))
passed = C.site_pins_passed(PROGRAMS, PINS, pinned)
check(set(passed) == {"30096", "30097", "30101", "99999"},
      "1 the four pins site_pinned() left out each have a line: %r" % sorted(passed))
check(all(passed[cn]["passed_over"] == C.PIN_NO_CLOSED_LIST for cn in ("30096", "30097", "30101")),
      "1 a program with no closed course list reads no_closed_list")
check(passed["99999"]["passed_over"] == C.PIN_NOT_IN_PROGRAMS,
      "1 a pin on a number the capture read no program for reads not_in_programs")
check(all(line["bound"] is False and line["url"] == PINS[cn]["url"] and line["why"] for cn, line in passed.items()),
      "1 each line carries the pinned address, bound false and its reason")
_, account = C.with_site_pins({}, pinned, PINS)
whole = dict(account, **passed)
check(set(whole) == set(PINS), "1 the capture's account names all %d pins it was handed" % len(PINS))
check(C.site_pins_passed(PROGRAMS, PINS, {cn: {"why": "x"} for cn in PINS}) == {},
      "1 a pin site_pinned() answered takes no second line")
check("30056" not in C.site_pins_passed(PROGRAMS, PINS, {}),
      "1 a closed-list program site_pinned() was never handed is not called passed over")
check(C.site_pins_passed(PROGRAMS, {}, {}) == {}, "1 no pins, no lines")

print("3. the lookup's answer joins the line")
answers = {
    "30096": {"result": "not_matched", "why": "page_shared_by_awards 30097 (Construction Technology)",
              "page": {"url": BASE + "5467/5162/"}},
    "30097": {"result": "found", "page": {"url": BASE + "9/9"}},
    "30101": {"result": "not_matched", "why": "no page read names it by title and award"},
    "30056": {"result": "found", "page": {"url": BASE + "5569/5270"}},
}
C.site_pins_lookup(whole, answers)
check(whole["30096"]["catalog_lookup"] == {"result": "not_matched", "url": BASE + "5467/5162/",
                                           "why": "page_shared_by_awards 30097 (Construction Technology)",
                                           "at_pinned_page": True},
      "3 a refusal at the pinned page keeps its reason and reads at_pinned_page: %r" % whole["30096"].get("catalog_lookup"))
check(whole["30097"]["catalog_lookup"] == {"result": "found", "url": BASE + "9/9", "at_pinned_page": False},
      "3 a page found elsewhere reads at_pinned_page false")
check(whole["30101"]["catalog_lookup"] == {"result": "not_matched",
                                           "why": "no page read names it by title and award"},
      "3 an answer with no page names none")
check("catalog_lookup" not in whole["30056"] and "catalog_lookup" not in whole["99999"],
      "3 a refused pin and a number with no program take no lookup answer")
C.site_pins_lookup(None, answers)
check(True, "3 a capture with no pins is left alone")

print("4. a passed-over line is not a heading refusal")
check(all("heading" not in why for why in C.PIN_PASSED_WHY.values()),
      "4 neither reason prints the word the plural test reads as a heading refusal")

print("5. the capture wires both in")
src = inspect.getsource(C.capture)
check("site_pins_passed(programs, site_pins, pinned_site) if site_pins else {}" in src
      and 'report["site_pins"] = dict(report.get("site_pins") or {}, **passed_pins)' in src,
      "5 the account takes the passed-over pins after site_pinned()'s")
check('site_pins_lookup(report.get("site_pins"), answers)' in src, "5 the lookup's answers join the account")
warn = src.index("site_pages pin is refused")
check(src.index("if pinned_site:") < warn < src.index("passed_pins = site_pins_passed(")
      and src[src.index("if pinned_site:"):warn].count("if passed_pins") == 0,
      "5 the refused-pin warning still prints under `if pinned_site:`, whether or not a pin was passed over "
      "(the second reader of #4179)")
first = src.index('if not prog["closed_list"]:')
check(first < src.index('"why" in (pinned_site.get(prog["control_number"]) or {})'),
      "2 a no-closed-list program is filed no_closed_list before any pin is looked at: no record moves")

print("\n%d checks, %d failed" % (N[0], len(FAILS)))
sys.exit(1 if FAILS else 0)
