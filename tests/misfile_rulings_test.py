#!/usr/bin/env python3
"""kb/misfile_rulings.py: one source for the next re-mint's rulings on misfiled courses (College Collections, step 4b).

What this pins: the newest ruling on a course stands, whatever the offsets its times are written in; a person outranks a bot,
even an earlier person; unsure, a row on another field and a course off the held list are left out and counted; an also-list is
filed as a list; a split keeps which course goes where; no reviewer's email is ever printed or filed.
Run from the repo root: python3 tests/misfile_rulings_test.py
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import misfile_rulings as mr  # noqa: E402

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


def live(mid, at, who="curator@example.edu", field="ccr_procedure_request", **v):
    return {"course_id": "_CCR_PROCEDURE_REQUEST::" + at + "-" + mid.replace(" ", "_"), "field": field, "reviewer_email": who, "reviewed_at": at,
            "value": json.dumps(dict({"mid": mid, "title": "T", "via": "cc-round"}, **v))}


BOT = "lane-s1@" + "bot"
FILED = [{"mid": "A M1", "ruling": "move", "to": "Physics", "at": "2026-12-22T17:00:00-08:00", "who": "Sam"},
         {"mid": "B M1", "ruling": "keep", "to": None, "at": "2026-12-22T10:00:00-08:00", "who": "Sam"}]
HELD = {"A M1", "B M1", "C M1", "D M1", "E M1", "F M1"}
ROWS = [live("A M1", "2026-12-22T23:00:00+00:00", ruling="keep"),  # 3 PM Pacific: before the filed 5 PM ruling
        live("B M1", "2026-12-25T18:00:00+00:00", ruling="crosslist", to="Physics"),
        live("C M1", "2026-12-25T18:00:00+00:00", ruling="split", to=["X", "Y"], parts=[{"subject": "X", "keeps_number": True, "courses": ["A 1"]}]),
        live("D M1", "2026-12-25T18:00:00+00:00", ruling="unsure"),
        live("E M1", "2026-12-24T18:00:00+00:00", ruling="move", to="Art"),
        live("E M1", "2026-12-25T18:00:00+00:00", who=BOT, ruling="move", to="Music"),
        live("F M1", "2026-12-25T18:00:00+00:00", ruling="crosslist", to=None, also=[]),
        live("Z M1", "2026-12-25T18:00:00+00:00", ruling="keep"), live("C M1", "2026-12-25T19:00:00+00:00", field="discipline", ruling="keep")]
by, fresh, left = mr.standing(FILED, ROWS, HELD)
check("the newest ruling stands, compared as moments and not as text", by["A M1"]["to"] == "Physics")
check("a newer live ruling replaces the filed one, and an also-list is filed as a list", by["B M1"]["ruling"] == "crosslist" and by["B M1"]["to"] == ["Physics"], by["B M1"])
check("a split keeps which course goes where", by["C M1"]["parts"][0]["courses"] == ["A 1"] and by["C M1"]["to"] == ["X", "Y"])
check("a person outranks a bot that saved later", by["E M1"]["to"] == "Art", by["E M1"])
check("unsure, a cleared second subject, another field and a course off the list are left out and counted", "D M1" not in by and "F M1" not in by and "Z M1" not in by and left == 4, left)
check("only the live rulings that now stand are filed", sorted(r["mid"] for r in fresh) == ["B M1", "C M1", "E M1"], fresh)
check("no email is filed", "@" not in json.dumps(fresh))
check("the date is Pacific", mr.from_live(live("A M1", "2026-12-26T02:00:00+00:00", ruling="keep"))["date"] == "2026-12-25")
doc = open(mr.FILE, encoding="utf8").read()
check("a write keeps the file's own layout", json.dumps(json.loads(doc), ensure_ascii=False, indent=1) + "\n" == doc)
held = {r["mid"] for r in json.load(open(mr.HELD, encoding="utf8"))["rows"]}
check("every filed ruling is on a held course", all(r["mid"] in held for r in json.loads(doc)["rulings"]))

bad = [r for r in results if not r[1]]
for name, _, why in bad:
    print("FAIL", name, why)
print(f"{len(results) - len(bad)}/{len(results)} checks passed")
sys.exit(1 if bad else 0)
