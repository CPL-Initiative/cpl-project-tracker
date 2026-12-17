#!/usr/bin/env python3
"""Guard the Recommended wording of a credit recommendation (Sam's Commons rulings D4, D7, D8, 2026-12-16).

    python3 tests/cr_recommended_test.py

D4 keeps ACE's text untouched and title-cases a lowercase military-style line in the Recommended column only; D7 keeps
the X on a C-ID number; D8 says "and", never "&". recommended_wording in kb/cr_typographic.py and crRecommended in
cr_reference.js are one rule in two languages: tests/fixtures/cr_recommended_cases.json holds the cases both must
agree on, and tests/cr_recommended.test.js runs the same file there. Change both, and the fixture, together.

The failure modes: a frame ACE wrote rewritten, a C-ID's X dropped or a random word uppercased, an "&" left in a
builder-chosen name, and the source text changed instead of shown beside its Recommended form.
"""

from __future__ import annotations

import importlib.util
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from kb.cr_typographic import clean_rec, recommended_wording as rec  # noqa: E402

spec = importlib.util.spec_from_file_location("build_cr", os.path.join(ROOT, "kb", "_build_cr_reference.py"))
build_cr = importlib.util.module_from_spec(spec)
spec.loader.exec_module(build_cr)

CASES = json.load(open(os.path.join(ROOT, "tests", "fixtures", "cr_recommended_cases.json"), encoding="utf-8"))

failures: list[str] = []


def check(cond, msg):
    if not cond:
        failures.append(msg)


FRAME = "In the lower-division baccalaureate/associate degree category, "

# D4: a lowercase military-style topic is title-cased; the unit lead and ACE's frame read as written.
check(rec("3 semester hours in basic electronics") == "3 semester hours in Basic Electronics",
      "D4: a lowercase topic is title-cased: " + rec("3 semester hours in basic electronics"))
got = rec(FRAME + "3 semester hours in fire behavior and combustion")
check(got == FRAME + "3 semester hours in Fire Behavior and Combustion", "D4: ACE's frame is kept exactly: " + got)
check(got.startswith(FRAME), "D4: the frame keeps its lowercase words: " + got)
got = rec("3 semester hours in fire behavior, 2 semester hours in first aid")
check(got.endswith("2 semester hours in first aid"), "D4: a second unit lead and its topic stay as written: " + got)

# Acronyms and roman numerals stay (or come back) uppercase; a capital already written is never lowered.
check(rec("3 semester hours in ac/dc circuits and emt procedures (osha)")
      == "3 semester hours in AC/DC Circuits and EMT Procedures (OSHA)", "acronyms come back in capitals")
check(rec("3 hours in CCNA and CSU transfer") == "3 hours in CCNA and CSU Transfer", "a written acronym is kept")
check(rec("4 semester hours in algebra iii") == "4 semester hours in Algebra III", "a roman numeral is uppercase")
check(rec("1 hour in Basic DC Laboratory") == "1 hour in Basic DC Laboratory", "a written capital is kept")

# D7: the X stays; a lowercased C-ID number comes back; nothing else is uppercased.
check(rec("AUTO 120 X — Automatic Transmissions and Transaxles")
      == "AUTO 120 X — Automatic Transmissions and Transaxles", "D7: AUTO 120 X keeps its X")
check(rec("3 hours in auto 120 x") == "3 hours in AUTO 120 X", "D7: auto 120 x is restored: " + rec("3 hours in auto 120 x"))
check(rec("3 hours in welding 101") == "3 hours in Welding 101", "D7: a course number with no X is not uppercased")

# D8: "and", never "&".
check(rec("3 hours in Health & Safety") == "3 hours in Health and Safety", "D8: & becomes and")
check("&" not in rec(FRAME + "3 semester hours in heating & air conditioning"), "D8: & becomes and inside a frame")

# The source is never changed, and empty in is empty out.
src = "3 semester hours in auto 120 x & safety"
before = src
rec(src)
check(src == before and src is not None, "the source string is unchanged")
check(rec("") == "" and rec("   ") == "" and rec(None) == "", "empty in, empty out")
check(clean_rec("3 hours in Health & Safety") == "3 hours in Health and Safety", "clean_rec still reads the same")

# One rule in two languages: the shared fixture.
for c in CASES["cases"]:
    check(rec(c["in"]) == c["out"], f"fixture {c['case']!r}: {rec(c['in'])!r} != {c['out']!r}")
check(len(CASES["cases"]) >= 15, "the fixture keeps its cases")

# D8 in the builder: a group named by a matched common title says "and"; the C-ID's X stays (D7); a name taken from
# the colleges' own wording is outside the ruling's 27 matched titles and keeps its "&".
check(build_cr.chosen_name("AUTO 120 X — Automatic Transmissions & Transaxles", True)
      == "AUTO 120 X — Automatic Transmissions and Transaxles", "builder: a matched title says and, the X stays")
check(build_cr.chosen_name("AUTO 120 X — Automatic Transmissions and Transaxles", True)
      == "AUTO 120 X — Automatic Transmissions and Transaxles", "builder: AUTO 120 X never loses its X")
check(build_cr.chosen_name("3 hours in Control&Supervision", False) == "3 hours in Control&Supervision",
      "builder: a most-colleges wording used as the name is not renamed")
check(build_cr.chosen_name("3  hours in Supervision", True) == "3  hours in Supervision", "builder: a name with no & is untouched")
src_b = open(os.path.join(ROOT, "kb", "_build_cr_reference.py"), encoding="utf-8").read()
check('"canonical": chosen_name(canonical, official_applied)' in src_b,
      "builder: only a group named by an applied official title goes through D8")
check('"rec": m["rec"]' in src_b, "builder: a member's wording is written as the source holds it")

if failures:
    print(f"FAIL {len(failures)}")
    for f in failures:
        print("  -", f)
    sys.exit(1)
print("cr_recommended_test: all checks passed")
