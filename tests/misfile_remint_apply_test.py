#!/usr/bin/env python3
"""kb/_misfile_remint_apply.py on fixtures (S843, 2026-12-19). Each check goes red if its guard is removed: a chained
slot (an old id another move lands on) passes the nothing-left gate only when it holds the record that moved in; a
bot's discipline row follows its card and a person's blocks the plan; the live SQL is guarded on the old or the new
key, the value and the reviewer; the committed receipt is applied and registered in the one chain."""
import copy
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _misfile_remint_apply as ma  # noqa: E402
import alias_chain as ac  # noqa: E402

fails = []


def check(ok, msg):
    print(("ok   " if ok else "FAIL ") + msg)
    if not ok:
        fails.append(msg)


def rec(cid, disc):
    return {"course_id": cid, "subject_4letter": cid.split(" ")[0], "discipline": disc}


DOCS = {"courses": {"courses": {"ELEC M9001": rec("ELEC M9001", "Electricity"),
                                "ENGL M9049": rec("ENGL M9049", "English"),
                                "AUTO M1296": rec("AUTO M1296", "Automotive Technology")}},
        "singletons": {"courses": {"AUTO M10DT": rec("AUTO M10DT", "Automotive Technology")}},
        "memberships": {"memberships": {"ELEC M9001": [{"n": "HSED 1"}], "ENGL M9049": [{"n": "ENGL 150"}],
                                        "AUTO M1296": [{"n": "ACRT 104A"}]}},
        "articulations": {"articulations": [{"course_id": "ENGL M9049"}], "identities": {}},
        "curation": {"curations": {"AUTO M1296": {"discipline": "Automotive Technology", "reviewed_by": "mismint-s113@bot"},
                                   "AUTO M10DT": {"merge_into": "AUTO M1296", "reviewed_by": "automerge-v1@bot"}}}}
MOVES = {"ELEC M9001": ("English", "Electricity", "ENGL"), "ENGL M9049": ("English as a Second Language (ESL): Noncredit",
                                                                         "English", "ESLN"),
         "AUTO M1296": ("Auto Body Technology", "Automotive Technology", "AUTB")}
ALIAS = {"ELEC M9001": "ENGL M9049", "ENGL M9049": "ESLN M9049", "AUTO M1296": "AUTB M1296"}


def plan_for(docs):
    plan = {"alias": dict(ALIAS), "moves": {k: {"discipline_after": a, "discipline_before": b, "code_before": k[:4],
                                                 "code_after": c, "how": "kept number", "title": k, "status": "planned"}
                                             for k, (a, b, c) in MOVES.items()}, "validation": {}}
    fixes, blocked = ma.discipline_fixes(plan, docs["curation"]["curations"])
    plan["discipline_fixes"] = fixes
    plan["apply_moves"] = {k: {"discipline": v["discipline_after"]} for k, v in plan["moves"].items()}
    return plan, blocked


before = copy.deepcopy(DOCS)
plan, blocked = plan_for(DOCS)
check(not blocked and [f["old_id"] for f in plan["discipline_fixes"]] == ["AUTO M1296"],
      "a bot discipline row naming the old discipline is fixed, not blocked")
after, counts = ma.apply(copy.deepcopy(DOCS), plan)
c = after["courses"]["courses"]
check(c["ENGL M9049"][ma.STAMP] == "ELEC M9001" and c["ESLN M9049"][ma.STAMP] == "ENGL M9049",
      "a chained slot holds the record that moved in")
check(after["curation"]["curations"]["AUTB M1296"]["discipline"] == "Auto Body Technology"
      and after["curation"]["curations"]["AUTO M10DT"]["merge_into"] == "AUTB M1296",
      "the overlay discipline and a pointer follow the card")
g = ma.post_gates(before, after, plan, 1)
check(all(x["pass"] for x in g.values()), "the post gates pass on a chained map")
bad = copy.deepcopy(after)
bad["courses"]["courses"]["ENGL M9049"][ma.STAMP] = "SOME M1"
check(not ma.post_gates(before, bad, plan, 1)["V5_nothing_left_on_an_old_id"]["pass"],
      "a chained slot holding the wrong record fails V5")
person = copy.deepcopy(DOCS)
person["curation"]["curations"]["AUTO M1296"]["reviewed_by"] = "map@rccd.edu"
check(plan_for(person)[1], "a person's discipline row blocks the plan")
sql, rb = ma.migrations(plan)
check("course_id in ('AUTO M1296', 'AUTB M1296')" in sql and "value = 'Automotive Technology'" in sql
      and "reviewer_email = 'mismint-s113@bot'" in sql and "raise exception" in sql
      and sql.startswith("-- declared-rows: public.kb_curation 1"), "the live UPDATE is guarded and declared")
check("set value = 'Automotive Technology'" in rb, "the rollback restores the before-value")

rpath = os.path.join(ma.out_dir(), "alias_map.json")
with open(rpath, encoding="utf-8") as f:
    receipt = json.load(f)
check(receipt.get("_applied_at") == ma.DATE and receipt["_count"] == len(receipt["aliases"]) == 123,
      "the committed receipt is applied, 123 moves")
check(os.path.relpath(rpath, ROOT).replace(os.sep, "/") in ac.ALIAS_MAPS, "the receipt is registered in ALIAS_MAPS")

# S862: the 235 ready moves, applied, registered after the split's map, with the identity files on the new ids.
R2 = "kb/misfile_remint_out/2026-12-22/apply/alias_map.json"
two = json.load(open(os.path.join(ROOT, R2), encoding="utf-8"))
plan2 = json.load(open(os.path.join(ROOT, "kb/remint_dryrun/s862_ready_plan.json"), encoding="utf-8"))
check(two.get("_applied_at") == "2026-12-22" and {k: v["new_id"] for k, v in two["aliases"].items()} == plan2["alias"]
      and len(plan2["alias"]) == 235, "the S862 receipt is applied and equals the approved plan, 235 moves")
check(R2 in ac.ALIAS_MAPS and ac.ALIAS_MAPS.index(R2) > ac.ALIAS_MAPS.index("kb/misfile_remint_out/2026-12-21/apply/alias_map.json"),
      "the S862 receipt is registered, after the split's")
if fails:
    sys.exit(1)
