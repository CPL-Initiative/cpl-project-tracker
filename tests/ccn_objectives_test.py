#!/usr/bin/env python3
"""The objectives a common course's statewide template prints, read whole and word for word (S881, 2026-12-31).

WHY. The template's Part 1 is "Identical and Required" at every college, and a college course with none on file now shows it. A page header
printed inside the list, a number skipped, a word split at a line's end, or a line of Part 2 would put words in the statewide outline's mouth.
This holds kb/_read_ccn_templates.py `objectives` to the page, and kb/reference/ccn_courses.json to carrying every template's list.

Run: python3 tests/ccn_objectives_test.py
"""
import importlib.util
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("reader", os.path.join(ROOT, "kb/_read_ccn_templates.py"))
R = importlib.util.module_from_spec(spec)
spec.loader.exec_module(R)
results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), str(why)))


def refused(text):
    try:
        return "" if R.objectives(text) else ""
    except ValueError as e:
        return str(e)


OPEN = "Course Objectives/Outcomes\n Part 1: At the conclusion of this course, the student should be able to: (Identical and Required)\n"
CLOSE = "\n Part 2: Additional objectives (Optional)\n  3. A local objective.\n"
if __name__ == "__main__":
    lead, said = R.objectives(OPEN + "  1. Explain a sound\n     argument.\n  2) Weigh evi-\n     dence." + CLOSE)
    check("the opening line and each objective, a line's turn joined and a word split at its hyphen kept whole",
          lead == "At the conclusion of this course, the student should be able to" and said == ["Explain a sound argument.", "Weigh evi-dence."], (lead, said))
    check("nothing of Part 2 is read", "A local objective." not in said)
    check("a number that is skipped refuses the template", refused(OPEN + " 1. One.\n 3. Three." + CLOSE) == "objective 3 follows 1", refused(OPEN + " 1. One.\n 3. Three." + CLOSE))
    check("one objective may stand with no number", R.objectives(OPEN + " Apply the methods of\n observation." + CLOSE)[1] == ["Apply the methods of observation."])
    check("no Part 2 after the list refuses the template", refused(OPEN + " 1. One.\n") == "no Part 2 follows the objectives")
    check("an objective with no words refuses the template", refused(OPEN + " 1. One.\n 2.\n" + CLOSE) == "an objective has no text")
    check("a page's own words left in an objective refuse it", "page furniture" in refused(OPEN + " 1. One from the CCN Template of the workgroup." + CLOSE))

    with open(os.path.join(ROOT, "kb/reference/ccn_courses.json"), encoding="utf-8") as f:
        d = json.load(f)
    every = d["courses"] + d["templates_only"]
    none = [c["ccn"] for c in every if not c.get("objectives") or not c.get("objectives_lead")]
    check("every template on file carries its objectives and the line that opens them", every and not none, none)
    bad = [(c["ccn"], x[:60]) for c in every for x in c.get("objectives") or [] if x != " ".join(x.split()) or R.LEFT_OVER.search(x) or x[:1].isdigit()]
    check("none keeps a list number, a page's own words or a broken space", not bad, bad[:5])
    honors = [c["ccn"] for c in every if c["ccn"].endswith("H") and not any(x["ccn"] == c["ccn"][:-1] for x in every)]
    check("an honors course's own course is on file too", not honors, honors)
    wrong = [r for r in results if not r[1]]
    for name, ok, why in results:
        print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  [" + why[:400] + "]"))
    print("%d/%d passed" % (len(results) - len(wrong), len(results)))
    sys.exit(1 if wrong else 0)
