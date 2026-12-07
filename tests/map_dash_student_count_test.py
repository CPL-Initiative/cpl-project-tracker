#!/usr/bin/env python3
"""Guard #4308: the dash headline counts every student MAP has, at the feed's colleges only.

    python3 tests/map_dash_student_count_test.py

Sam's ruling, 2026-12-07, 7:07 and 7:11 AM PT (relayed by COBIx on #4308): the dash headline is
MAP's 61,695 students; students are never filtered by applied or transcribed credit, any unit
value (0 or null), or whether they have an exhibit. Students at a college_id the feed does not
list (a partner, a continuing-education entity) sit outside the headline as other_entity_students.

THE FIXTURE IS SYNTHETIC: parsed SAV rows (the shape parse_student_aggregated returns) at two
invented feed colleges and one invented partner entity. No student-grain pull is committed.
"""

from __future__ import annotations

import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _sync_map_dash_reports as dash  # noqa: E402

failures: list[str] = []


def check(cond, msg):
    if not cond:
        failures.append(msg)


FEED_A, FEED_B, PARTNER = 501, 502, 932


def sav(cid, key, applied=None, eligible=None, transcribed=None, military=None, cpl_type=None,
        pot=False, test=False):
    return {"college_id": cid, "college": {FEED_A: "Feed College A", FEED_B: "Feed College B",
                                           PARTNER: "Partner Entity"}.get(cid),
            "student_key": key, "applied_credits": applied, "eligible_credits": eligible,
            "transcribed_credits": transcribed, "military_credits": military, "cpl_type": cpl_type,
            "potential_student": pot, "test_student": test}


SAV = [
    sav(FEED_A, 1),                                       # null units: counted
    sav(FEED_A, 2, applied=0, eligible=0, transcribed=0),  # zero units: counted
    sav(FEED_A, 3, pot=True),                             # potential, no units: counted
    sav(FEED_A, 4, applied=6, transcribed=3),             # credit: counted
    sav(FEED_A, 4, applied=3),                            # same student, second row: once
    sav(FEED_A, 5, military=9, cpl_type="Military"),      # JST: counted
    sav(FEED_A, 6, applied=12, test=True),                # test student: out, and logged
    sav(FEED_B, 7, eligible=0),                           # zero eligible: counted
    sav(PARTNER, 8, applied=4),                           # non-feed entity: own row, not headline
    sav(PARTNER, 9),
    sav(None, 10, applied=1),                             # no college_id: out, and logged
]
CD = [{"college_id": c, "college": n, "students_awarded": 1, "applied_credits": 10.0,
       "transcribed_credits": 3.0, "eligible_credits": 0.0}
      for c, n in ((FEED_A, "Feed College A"), (FEED_B, "Feed College B"), (PARTNER, "Partner Entity"))]

stats: dict = {}
snap = dash.compute_snapshot(CD, SAV, [], "2026-12-07", feed_ids=[FEED_A, FEED_B], stats=stats)
by = {r["college_id"]: r for r in snap}
a, b, p, sw = by[FEED_A], by[FEED_B], by[PARTNER], by[0]

check(a["students"] == 5, f"null-unit, zero-unit, potential, credit and JST students all count at a feed college: "
      f"{a['students']} (want 5)")
check(a["students_potential"] == 1 and a["jst_students"] == 1 and a["non_jst_credit_students"] == 4,
      f"potential, JST and non-JST stay counts inside the total: {a}")
check(b["students"] == 1, f"a zero-eligible student counts: {b['students']}")
check(p["students"] == 2, f"the non-feed entity keeps its own row: {p['students']}")
check(sw["students"] == 6, f"statewide students are the feed colleges only (5 + 1), not 8: {sw['students']}")
check(sw["students"] == sum(by[c]["students"] for c in (FEED_A, FEED_B)),
      "statewide students equal the sum of the feed colleges' students")
check(sw["students_potential"] == 1 and sw["jst_students"] == 1 and sw["non_jst_credit_students"] == 5,
      f"statewide sub-counts sum the feed colleges only: {sw}")
check(stats.get("other_entity_students") == 2 and stats.get("other_entities") == [(PARTNER, "Partner Entity", 2)],
      f"other_entity_students names the entity and its students: {stats}")
check(stats.get("test_students") == 1 and stats.get("no_college_id_rows") == 1,
      f"the test student and the row with no college_id are left out and counted: {stats}")
check(sw["applied_units"] == 30.0, f"units still sum every row, the entity included (item 6): {sw['applied_units']}")

# With no feed list, every row counts toward the statewide students, as before.
open_snap = dash.compute_snapshot(CD, SAV, [], "2026-12-07")
check(open_snap[0]["students"] == 8 and open_snap[0]["students"] == sum(r["students"] for r in open_snap[1:]),
      f"no feed list: statewide is the sum of every college row: {open_snap[0]['students']}")

# The nightly log: per-college SAV vs feed, and the match line.
feed = {0: {"students": 6}, FEED_A: {"students": 5}, FEED_B: {"students": 1}}
text = "\n".join(dash.report_lines(snap, feed, "fixture", stats=stats, kinds={PARTNER: "partner"}))
check("students match the feed: yes (2 of 2 colleges equal; 0 colleges differ)" in text,
      f"the match line prints yes with 2 of 2: {text}")
check("other_entity_students (not in the headline): 2 at Partner Entity (932, partner) 2" in text,
      "the other entities print with their kind")
check("left out: 1 test student(s), 1 row(s) with no college_id" in text, "the left-out counts print")
bent = {**feed, FEED_A: {"students": 7}}
text2 = "\n".join(dash.report_lines(snap, bent, "bent", stats=stats))
check("students match the feed: no (1 of 2 colleges equal; 1 colleges differ)" in text2
      and "Feed College A: SAV students 5 vs feed Students 7" in text2,
      "a college that differs is named and the match line says no")

if failures:
    print(f"FAIL — {len(failures)} problem(s):")
    for f in failures:
        print("  ✗", f)
    sys.exit(1)
print("OK — every SAV student counts at the feed's colleges, other entities sit outside the headline, "
      "test students are logged, and the log compares each college with the feed.")
