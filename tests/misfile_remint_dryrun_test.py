#!/usr/bin/env python3
"""kb/_misfile_remint_dryrun.py on fixtures (S842, 2026-12-19). Each check goes red if its guard is removed: a person's
row is held and never moved, a target with no four-letter code or with split codes is held, a weak flag never enters
the plan, a kept number that is taken gap-fills under the new code, and every planned id is unique and free."""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "kb"))
import _misfile_remint_dryrun as mr  # noqa: E402

fails = []


def check(ok, msg):
    print(("ok   " if ok else "FAIL ") + msg)
    if not ok:
        fails.append(msg)


SEED = {"Dance": {"canonical_subj4": "DANC", "top_modal_4digit": "1008", "top_category_2digit": "10"},
        "Dental Technology": {"canonical_subj4": "DENT"},
        "Kinesiology": {"canonical_subj4": "KINE", "umbrella_codes": ["KINE", "KINX"]},
        "Upholstering": {"canonical_subj4": None}}
COURSES = {"DENT M1009": {"discipline": "Dental Technology", "top_code": "1008.00"},
           "DENT M1027": {"discipline": "Dental Technology", "top_code": "1008.00"},
           "DENT M1030": {"discipline": "Dental Technology", "top_code": "1240.00"},
           "DENT M1031": {"discipline": "Dental Technology"},
           "DENT M1032": {"discipline": "Dental Technology"},
           "DANC M1027": {"discipline": "Dance"}}


def flag(mid, to, conf=95):
    return {"mid": mid, "title": mid, "belongs_in": to, "confidence": conf, "why": "w"}


FLAGS = [flag("DENT M1009", "Dance"), flag("DENT M1027", "Dance"), flag("DENT M1030", "Dance", 60),
         flag("DENT M1031", "Kinesiology"), flag("DENT M1032", "Upholstering"), flag("DENT M1099", "Dance")]
CUR = {"DENT M1009": {"reviewed_by": "map@rccd.edu", "discipline": "Dental Technology"}}

p = mr.compute_plan(COURSES, {}, CUR, SEED, FLAGS, {})
m = p["moves"]
check(m["DENT M1009"]["status"] == "held_person" and "DENT M1009" not in p["alias"], "a person's row is held")
check("DENT M1030" not in m, "a flag under 85 never enters the plan")
check(m["DENT M1031"]["status"] == "held_no_code", "an umbrella target with split codes is held")
check(m["DENT M1032"]["status"] == "held_no_code", "a target with no four-letter code is held")
check(m["DENT M1099"]["status"] == "held_gone", "an id no longer live is held")
check(p["alias"].get("DENT M1027", "").startswith("DANC M1") and p["alias"]["DENT M1027"] != "DANC M1027",
      "a taken kept number gap-fills under the new code")
check(m["DENT M1027"]["top_fit"] == "same TOP code", "the TOP corroborator reads the target's modal TOP")
check(all(v["pass"] for v in p["validation"].values()), "the checks pass on the fixture")

p2 = mr.compute_plan(COURSES, {}, {}, SEED, [flag("DENT M1009", "Dance")], {})
check(p2["alias"] == {"DENT M1009": "DANC M1009"}, "a free kept number is kept")

# The member check (S843): only `agree` stays planned, and a held move keeps its slot taken.
C3 = {"DENT M1009": {"discipline": "Dental Technology"}, "DENT M1027": {"discipline": "Dental Technology"},
      "DENT M1031": {"discipline": "Dental Technology"}, "DANC M1027": {"discipline": "Dance"}}
F3 = [flag("DENT M1009", "Dance"), flag("DENT M1027", "Dance"), flag("DENT M1031", "Dance")]
p3 = mr.compute_plan(C3, {}, {}, SEED, F3, {}, checks={"DENT M1009": {"verdict": "mixed", "note": "n"},
                                                       "DENT M1027": {"verdict": "agree"}})
check(p3["moves"]["DENT M1009"]["status"] == "held_mixed" and "DENT M1009" not in p3["alias"],
      "a mixed group is held on its id")
check(p3["moves"]["DENT M1031"]["status"] == "held_unchecked", "a flag with no member-check verdict is held")
check(list(p3["alias"]) == ["DENT M1027"] and "DENT M1009" not in p3["alias"].values(),
      "only an agreeing group moves, and never onto a held group's slot")
p4 = mr.compute_plan(C3, {}, {}, SEED, F3, {}, checks={"DENT M1009": {"verdict": "wrong_target"}})
check(p4["moves"]["DENT M1009"]["status"] == "held_wrong_target", "a wrong target is held")
check(all(v["pass"] for v in p3["validation"].values()), "the checks pass with the member check")

# S862: a course whose discipline a bot already corrected keeps the wrong code in its id; rekey_same plans it, the
# default still holds it, and a lower floor is honored only when the caller asks for it.
C5, CUR5 = {"DENT M1009": {"discipline": "Dental Technology"}}, {"DENT M1009": {"reviewed_by": "x@bot", "discipline": "Dance"}}
F5 = [flag("DENT M1009", "Dance", 76)]
check(mr.compute_plan(C5, {}, CUR5, SEED, F5, {})["moves"] == {}, "76 stays out at the default floor")
check(mr.compute_plan(C5, {}, CUR5, SEED, F5, {}, min_confidence=75)["moves"]["DENT M1009"]["status"] == "held_same",
      "a corrected discipline is held by default")
check(mr.compute_plan(C5, {}, CUR5, SEED, F5, {}, min_confidence=75, rekey_same=True)["alias"] == {"DENT M1009": "DANC M1009"},
      "rekey_same moves the id to its discipline's code")
check(mr.compute_plan({"DANC M1027": {"discipline": "Dance"}}, {}, {}, SEED, [flag("DANC M1027", "Dance")], {},
                      rekey_same=True)["alias"] == {}, "an id already on its code never moves")

# S862: a move Sam ruled by name passes a person's title, a mixed group and a target with several codes; any other is held.
C6 = {"DENT M1009": {"discipline": "Dental Technology"}, "DENT M1030": {"discipline": "Dental Technology"}}
CUR6 = {k: {"unified_title": "T", "reviewed_by": "p@x.org"} for k in C6}
p6 = mr.compute_plan(C6, {}, CUR6, SEED, [flag("DENT M1009", "Dance"), flag("DENT M1030", "Dance")], {},
                     checks={k: {"verdict": "mixed"} for k in C6}, ruled={"DENT M1009": {"why": "ruled"}})
check(p6["alias"] == {"DENT M1009": "DANC M1009"} and p6["moves"]["DENT M1030"]["status"] == "held_person"
      and all(v["pass"] for v in p6["validation"].values()), "only the move a ruling names passes a hold")
SEED6 = {**SEED, "Dance": {**SEED["Dance"], "umbrella_codes": ["DANC", "BALL"]}}
one = lambda r: mr.compute_plan(C6, {}, {}, SEED6, [flag("DENT M1009", "Dance")], {}, ruled=r)["alias"]  # noqa: E731
check(one({"DENT M1009": {"why": "x"}}) == {} and one({"DENT M1009": {"why": "x", "code": "BALL"}}) == {"DENT M1009": "BALL M1009"},
      "a target with several codes moves only when the ruling names the code")

# S862: the committed ready plan covers exactly the ready rows, and moves all of them, the five holds by Sam's ruling.
import _misfile_ready_dryrun as rd  # noqa: E402
_plan, _chk = mr.load(rd.PLAN), mr.load(rd.CHECK)["checks"]
_ready = {f["mid"] for f in rd.flags_of(mr.load(rd.JOINT))}
check(set(_plan["moves"]) == _ready == set(_chk), "the ready plan and its member check cover the ready rows")
check(set(_plan["alias"]) == _ready and len(_ready) == 235 and all(v["pass"] for v in _plan["validation"].values())
      and all(_chk[k]["verdict"] == "agree" or k in rd.RULED for k in _plan["alias"]),
      "the ready plan moves all 235: agreeing groups, and the ones Sam's ruling carries")

import json  # noqa: E402
import tempfile  # noqa: E402
import _pile_mint_dryrun as pm  # noqa: E402
with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
    json.dump({"flags": [flag("DENT M1009", "Dance", 85), flag("DENT M1030", "Dance", 84)]}, f)
# S848 (re-mint step 2): every flag stops voting, the weak ones too; the re-mint itself still takes 85 and up (line 44)
check(pm.misfiled_mids(f.name) == {"DENT M1009", "DENT M1030"}, "the mint leaves out every flagged M-ID, weak flags too")
check("hlist" in open(pm.__file__).read() and "misfiled_left_out.add(mid)" in open(pm.__file__).read(),
      "the mint's holder list skips a misfiled M-ID")
os.unlink(f.name)
if fails:
    sys.exit(1)
