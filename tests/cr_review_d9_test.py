#!/usr/bin/env python3
"""The Review sheet Sam accepted as recommended (D9; Sam, 2026-12-16: "d9 yes").

    python3 tests/cr_review_d9_test.py

Guards kb/reference/cr_review_accepted_d9.json and kb/cr_review_d9.py: the ruling's counts (580 folds, 243 format
fixes, 14 spelling fixes, 837 groups), a fold joins two or more ACE wordings and a fix changes one, every ACE wording
sits in one group, the recommended CR differs from a wording it fixes, confidence is one 0-100 number, and the lookup
returns the recommended CR for an ACE wording exactly as stored and nothing for one the sheet does not hold.
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))

import cr_review_d9  # noqa: E402

FAILS = []


def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  " + str(detail)[:300]))
    if not ok:
        FAILS.append(name)


doc = json.load(open(cr_review_d9.PATH, encoding="utf-8"))
G = doc["groups"]
kinds = {k: sum(1 for g in G if g["kind"] == k) for k in ("Fold", "Format", "Spelling")}

check("(1) the ruling's counts: 580 folds, 243 format, 14 spelling, 837 groups",
      kinds == {"Fold": 580, "Format": 243, "Spelling": 14} and len(G) == 837, kinds)
check("(1) the file's counts agree with its groups",
      doc["counts"] == dict(kinds, groups=len(G), ace_wordings=sum(len(g["ace_wordings"]) for g in G)), doc["counts"])
check("(1) the ruling is Sam's, in his words", doc["ruling"]["by"] == "Sam" and doc["ruling"]["words"] == "d9 yes")

bad_fold = [g["id"] for g in G if g["kind"] == "Fold" and len(g["ace_wordings"]) < 2]
check("(2) a fold joins two or more ACE wordings", not bad_fold, bad_fold[:5])
bad_fix = [g["id"] for g in G if g["kind"] != "Fold" and len(g["ace_wordings"]) != 1]
check("(2) a format or spelling fix changes one wording", not bad_fix, bad_fix[:5])

ws = [w for g in G for w in g["ace_wordings"]]
check("(3) every ACE wording sits in exactly one group", len(ws) == len(set(ws)), len(ws) - len(set(ws)))
same = [g["id"] for g in G if g["kind"] != "Fold" and g["ace_wordings"] == [g["recommended"]]]
check("(3) a fix's recommended CR differs from the wording it fixes", not same, same[:5])
blank = [g["id"] for g in G if not g["recommended"].strip() or any(not w.strip() for w in g["ace_wordings"])]
check("(3) no blank wording or recommended CR", not blank, blank[:5])

conf = [g["id"] for g in G if not (isinstance(g["confidence"], int) and 0 <= g["confidence"] <= 100)]
check("(4) confidence is one 0-100 number", not conf, conf[:5])

spell = next(g for g in G if g["id"] == "C04756")
check("(5) lookup: a spelling fix's ACE wording, exactly as stored, returns the recommended CR",
      cr_review_d9.recommended_for("1.5 hours in Drywall App - Prod Drywal Hang") == spell["recommended"]
      == "1.5 hours in Drywall App - Prod Drywall Hang")
fold = next(g for g in G if g["kind"] == "Fold")
check("(5) lookup: every wording of a fold returns the one recommended CR",
      all(cr_review_d9.recommended_for(w) == fold["recommended"] for w in fold["ace_wordings"]))
check("(5) lookup: a wording the sheet does not hold returns None, never a guess",
      cr_review_d9.recommended_for("3 hours in A Topic Nobody Wrote") is None
      and cr_review_d9.recommended_for(spell["ace_wordings"][0].lower()) is None)

print("\n%d failed" % len(FAILS) if FAILS else "\nall passed")
sys.exit(1 if FAILS else 0)
