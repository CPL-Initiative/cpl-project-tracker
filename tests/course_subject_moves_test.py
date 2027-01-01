#!/usr/bin/env python3
"""The 551 courses that move at the next renumbering (kb/_course_subject_moves.py): the list cannot drift, and no C-ID course moves.

  1. The committed list is the ruled one: a lost line, a line the read does not hold, and a course from the 187 each go red.
  2. The committed plan holds the list one for one, and a course with a C-ID that moves goes red.
  3. On made-up cards: a course with a C-ID stays, one shown on a C-ID stays, one a person placed stays, a whole card is re-coded,
     a part joins the card that teaches it, and courses that teach the same course share one new home.
  4. The matcher gives no answer between two cards that read alike, and never counts a course of the same college as proof.

It reads committed files that no daily build writes, except the subject tables. Run: python3 tests/course_subject_moves_test.py
"""
import copy
import json
import os
import sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(ROOT, "kb")]
import _course_subject_moves as M  # noqa: E402
import _two_course_moves as two  # noqa: E402

N, FAILS = [0], []


def check(name, ok, detail=""):
    N[0] += 1
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  " + repr(detail)[:500]))
    if not ok:
        FAILS.append(name)


rows, apart, plan = M.listed(), M.listed(M.APART), json.loads(two.read(M.PLAN))
check("the committed list is the ruled one", not M.list_problems(rows, apart), M.list_problems(rows, apart))
check("a lost line goes red", M.list_problems(rows[:-1], apart))
check("a line the read does not hold goes red", M.list_problems(rows + [dict(rows[0], control_number="CCC000000001")], apart))
check("another subject on a line goes red", M.list_problems([dict(rows[0], subject_to="BUSI")] + rows[1:], apart))
check("a course from the 187 goes red, and is named", any(apart[0]["control_number"] in b for b in M.list_problems(rows[:-1] + [apart[0]], apart)))
check("the committed plan holds the list", not M.plan_problems(rows, plan), M.plan_problems(rows, plan)[:5])
check("the page is the one the plan writes", two.read(M.PAGE) == M.page(plan, plan))
held = [c for c in plan["courses"] if c["official"]]
check("nine listed courses carry a C-ID, and each stays", len(held) == 9 and all(c["route"] == "stays" for c in held), len(held))
broken = copy.deepcopy(plan)
next(c for c in broken["courses"] if c["official"]).update(route="recode", new_id="HOSP M1999")
check("a course with a C-ID that moves goes red", any("carries" in b for b in M.plan_problems(rows, broken)))
check("the matcher was measured under 2 percent wrong", plan["recall"]["wrong_percent_of_answers"] < 2 and plan["recall"]["right"] > 3000)
check("the dry run was as planned", plan["dry_run"]["as_planned"] and plan["dry_run"]["on_their_new_home"] == plan["dry_run"]["courses_that_move"]
      == sum(c["route"] != "stays" for c in plan["courses"]))

# ---- made-up cards ---------------------------------------------------------------------------------------------------
TEXT = {"solid": "parts assemblies and drawings modeled in solid modeling software for mechanical design",
        "weld": "shielded metal arc welding of plate in flat and overhead position with safety practice",
        "bees": "honey bee colony inspection hive management swarm control and pollination of orchards"}
COURSES = {  # control number: (card, college, title, text, goes to)
    "A1": ("MANU M1901", "Alpha", "Solid Modeling", "solid", "DRAF"), "A2": ("MANU M1901", "Beta", "Solid Modeling", "solid", None),
    "B1": ("DRAF M1901", "Gamma", "Solid Modeling", "solid", None),
    "C1": ("INDT M1901", "Alpha", "Plate Welding", "weld", "CNST"), "C2": ("INDT M1901", "Beta", "Plate Welding", "weld", "CNST"),
    "D1": ("AGAS M1901", "Alpha", "Bee Keeping", "bees", "ANTM"), "D2": ("AGAS M1901", "Beta", "Bee Keeping", "bees", "ANTM"),
    "D3": ("AGAS M1901", "Gamma", "Bee Keeping", "bees", None),
    "E1": ("MANU M1902", "Alpha", "Press Work", "weld", "WELD"), "F1": ("MANU M1903", "Alpha", "Die Work", "weld", "WELD"),
    "G1": ("MANU M1904", "Alpha", "Jig Work", "weld", "WELD")}


def world(saved=None):
    members = defaultdict(list)
    for cn, c in COURSES.items():
        members[c[0]].append({"control_number": cn, "college": c[1]})
    cards = two.Cards(members, {}, saved or {}, {c[0]: c[2] for c in COURSES.values()})
    return {"cards": cards, "official": {"E1": "WELD 100, in the state course list"}, "credit": defaultdict(list), "shared": set()}


asked = [dict(zip(M.COLUMNS, (c[1], "X", cn, c[2], cn, c[0], c[0][:4], c[4], "1", "yes"))) for cn, c in COURSES.items() if c[4]]
said, texts = {cn: (c[2], c[1]) for cn, c in COURSES.items()}, {cn: TEXT[c[3]] for cn, c in COURSES.items()}
live = {"rows": [["CN:G1", "mid_member_confirm", "MANU M1904"]]}
p = M.route(asked, world(), said, texts, live, {"F1": "WELD 101"})
by = {c["control_number"]: c for c in p["courses"]}
check("a course with a C-ID stays", by["E1"]["route"] == "stays" and "WELD 100" in by["E1"]["reason"], by["E1"])
check("a course the pages show on a C-ID stays", by["F1"]["route"] == "stays" and "WELD 101" in by["F1"]["reason"], by["F1"])
check("a course a person placed stays", by["G1"]["route"] == "stays" and "a person" in by["G1"]["reason"], by["G1"])
check("a card every course leaves is re-coded whole, by one number", by["C1"]["route"] == by["C2"]["route"] == "recode"
      and by["C1"]["new_id"] == by["C2"]["new_id"] and by["C1"]["new_id"].startswith("CNST "), (by["C1"], by["C2"]))
check("a part joins the card that teaches it", by["A1"]["route"] == "join" and by["A1"]["new_id"] == "DRAF M1901", by["A1"])
check("a part with no home shares one new home", by["D1"]["route"] == "mint" and by["D1"]["new_id"] == by["D2"]["new_id"]
      and by["D1"]["new_id"].startswith("ANTM ") and sum(e["route"] == "mint" for e in p["groups"]) == 1, (by["D1"], by["D2"]))
check("the made-up plan passes its own checks", not M.plan_problems(asked, p), M.plan_problems(asked, p))
check("two cards that read alike get no answer", M.answer([("A", 1.0, 0.9, "x"), ("B", 1.0, 0.8, "y")]) is None
      and M.answer([("A", 1.0, 0.9, "x"), ("B", 0.5, 0.3, "y")]) == "A" and M.answer([("A", 0.4, 0.95, "x")]) is None)
m = M.Matcher({"DRAF M1901": ["B1"]}, dict(said, B1=("Solid Modeling", "Alpha")), texts)
check("a course of the same college is no proof", M.near(m, "A1", ["DRAF M1901"]) == [])

print("%d checks, %d failed" % (N[0], len(FAILS)))
sys.exit(1 if FAILS else 0)
