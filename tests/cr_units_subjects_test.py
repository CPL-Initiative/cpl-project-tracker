#!/usr/bin/env python3
"""Guard the Common CR recommended units (D5) and common subject (D6).

    python3 tests/cr_units_subjects_test.py

Sam, 2026-12-16: "d5 yes" (a unit range when at least half of a wording's
articulations give a different figure) and "d6 I think yes, but first aid is
one that occurs in several subjects so recommend" (a generic title matched in
an odd subject reads blank, "check", 65, with candidate subjects).

Each check guards a failure mode: the threshold sliding from "at least half" to
"more than half" (the exactly-half case), a 0 figure opening a range instead of
reading noncredit, a multi-subject topic locked to one odd subject, a stray
articulation blanking a clear subject, and the local `subjects` list changing.
"""

from __future__ import annotations

import collections
import importlib.util
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
spec = importlib.util.spec_from_file_location(
    "build_cr", os.path.join(ROOT, "kb", "_build_cr_reference.py"))
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)

failures: list[str] = []


def check(cond, msg):
    if not cond:
        failures.append(msg)


def m(lo, hi, rows):
    return {"units_lo": lo, "units_hi": hi, "rows": rows}


# ── D5: the recommended units ──────────────────────────────────────────────
exactly_half = [m(3, 3, 5), m(4, 4, 5)]
check(b.recommended_units(exactly_half) == "3–4 units",
      "exactly half differing must recommend the range (>= half), got %r" % b.recommended_units(exactly_half))
check(b.units_differ_share(exactly_half) == 0.5, "the exactly-half share reads 0.5")

over_half = [m(2, 2, 27), m(3, 4, 37), m(5, 5, 27), m(4, 4, 2)]
check(b.recommended_units(over_half) == "2–5 units", "most rows differing recommends the range")

under_half = [m(3, 3, 32), m(4, 4, 17), m(5, 5, 1)]
check(b.recommended_units(under_half) == "3 units",
      "under half differing recommends the modal figure alone, got %r" % b.recommended_units(under_half))
check(b.units_differ_share(under_half) == 0.36, "the share is the differing rows over the stating rows")

one = [m(1, 1, 9), m(2, 2, 1)]
check(b.recommended_units(one) == "1 unit", "one unit reads singular")

modal_range = [m(3, 4, 9), m(5, 5, 1)]
check(b.recommended_units(modal_range) == "3–4 units", "a modal wording that is itself a range keeps its range")

no_figure = [m(None, None, 50), m(3, 3, 2)]
check(b.recommended_units(no_figure) == "3 units" and b.units_differ_share(no_figure) == 0.0,
      "a member stating no figure neither counts nor widens")
check(b.recommended_units([m(None, None, 4)]) == "" and b.units_differ_share([m(None, None, 4)]) is None,
      "no figure at all recommends nothing")

check(b.recommended_units([m(0, 0, 3)]) == "noncredit", "a 0 figure reads noncredit")
zero_mix = [m(0, 0, 5), m(2, 2, 5)]
check(b.recommended_units(zero_mix) == "2 units or noncredit",
      "a 0 figure never opens the range, got %r" % b.recommended_units(zero_mix))
check(b.recommended_units([m(0, 0, 9), m(2, 2, 1)]) == "noncredit", "a modal 0 under half differing reads noncredit")


# ── D6: the recommended common subject ─────────────────────────────────────
TABLES = ({"KIN": "KINE", "AJ": "CRIM"}, {"HLTH", "KINE", "CRIM", "SPAN"})
check(b.course_subject("CRIM M1063", *TABLES) == "CRIM", "an M-ID files under its SUBJ4 prefix")
check(b.course_subject("KIN 101", *TABLES) == "KINE", "a C-ID code maps through the tables")
check(b.course_subject("SPAN 100", {"SPAN": "FLNG"}, {"SPAN"}) == "SPAN",
      "a C-ID code that is a live SUBJ4 is its own subject, never its discipline's umbrella")
check(b.course_subject("ZZZ 9", *TABLES) is None, "an unreadable C-ID code is skipped")
sig, unresolved = b.subject_signals(collections.Counter({"KIN 101": 3, "ZZZ 9": 2}), *TABLES)
check(sig == {"KINE": 3} and unresolved == 2, "unresolved rows are counted, not filed")

real = b.load_subject_tables()
check(b.course_subject("KIN 101", *real) == "KINE", "the repo's tables file C-ID KIN under KINE")

first_aid_family = collections.Counter({"KINE": 7, "HLTH": 2, "CRIM": 1})
fa = b.recommended_subject(collections.Counter({"CRIM": 1, "KINE": 1}), first_aid_family)
check(fa["subject"] == "" and fa["flag"] == "check" and fa["confidence"] == 65,
      "First Aid under KINE, HLTH and CRIM reads blank, check, 65, got %r" % fa)
check([c["subject"] for c in fa["candidates"]] == ["KINE", "HLTH", "CRIM"],
      "candidates rank by rows, most first, got %r" % fa["candidates"])
check(fa["candidates"][0] == {"subject": "KINE", "rows": 7, "share": 0.7}, "a candidate carries rows and share")
fa_one = b.recommended_subject(collections.Counter({"CRIM": 1}), first_aid_family)
check(fa_one["subject"] == "" and fa_one["flag"] == "check",
      "a First Aid group seen only under CRIM is never locked to CRIM")

clear = b.recommended_subject(collections.Counter({"CRIM": 415}), collections.Counter({"CRIM": 415}))
check(clear == {"subject": "CRIM", "confidence": 100, "flag": "",
                "candidates": [{"subject": "CRIM", "rows": 415, "share": 1.0}]},
      "a single-subject group reads that subject at 100, got %r" % clear)
stray = b.recommended_subject(collections.Counter({"AUTO": 93}), collections.Counter({"AUTO": 118, "AVIA": 1}))
check(stray["subject"] == "AUTO" and stray["flag"] == "" and stray["confidence"] == 89,
      "one stray articulation lowers the confidence but keeps the subject, got %r" % stray)
unread = b.recommended_subject(collections.Counter({"KINE": 3}), collections.Counter({"KINE": 3}), unresolved=1)
check(unread["subject"] == "KINE" and unread["confidence"] == 89, "an unreadable signal caps the confidence at 89")
split = b.recommended_subject(collections.Counter({"KINE": 2, "HLTH": 2}), collections.Counter({"KINE": 2, "HLTH": 2}))
check(split["flag"] == "check" and split["subject"] == "", "a subject holding exactly half is no clear majority")
check(b.recommended_subject(collections.Counter(), collections.Counter())
      == {"subject": "", "confidence": 0, "flag": "", "candidates": []}, "no signal reads blank at 0, unflagged")

fam = b.topic_families(["first aid", "first aid cpr aed", "community first aid safety", "cpr aed", "welding"])
check(fam["community first aid safety"] == {"first aid", "first aid cpr aed", "community first aid safety"},
      "a key reaches its topic's other groups through the generic key it holds, got %r" % fam["community first aid safety"])
check("cpr aed" not in fam["community first aid safety"], "families never chain past the topic")
check(fam["welding"] == {"welding"}, "a one-word key is no topic of its own")


# ── The builder writes the new fields and leaves the local subjects alone ──
def peer(rec, course, system, subject, college):
    return {"credit_rec": rec, "unified_title": "Cred " + course, "college": college, "subject": subject,
            "course_id": course, "identity_system": system}


peers = ([peer("3 hours in First Aid", "CRIM M1063", "M-ID", "HLTH", "A")]
         + [peer("3 hours in First Aid, CPR and AED", "KIN 101", "C-ID", "KIN", c) for c in "BCDEFG"]
         + [peer("2 hours in First Aid, CPR and AED", "HLTH M1011", "M-ID", "APCL", c) for c in "HI"]
         + [peer("3 hours in Community Relations", "AJ 110", "C-ID", "AJ", c) for c in "JKL"])
orig_load, orig_official = b.load, b.load_official
b.load = lambda path, label: ({"peer_articulations": peers} if path == b.PEERS else {"rows": []})
b.load_official = lambda: ({}, {})
try:
    groups, stats = b.build()
finally:
    b.load, b.load_official = orig_load, orig_official
by = {g["key"]: g for g in groups}
fca = by.get("first aid cpr aed")
check(fca is not None and fca["recommended_subject"]["flag"] == "check"
      and fca["recommended_subject"]["subject"] == "", "the built First Aid, CPR and AED group reads check")
check(fca is not None and fca["subjects"] == ["APCL", "KIN"], "the local subjects list is untouched")
check(fca is not None and fca["recommended_units"] == "3 units" and fca["units_differ_share"] == 0.25,
      "the built group recommends its modal figure, got %r" % ((fca and (fca["recommended_units"], fca["units_differ_share"])),))
check(by.get("first aid", {}).get("subjects") == ["HLTH"], "a group's local subjects are its own")
com = by.get("community relations")
check(com is not None and com["recommended_subject"]["subject"] == "CRIM", "a clear group reads its subject")
check(stats.get("groups_subject_check") == 2 and stats.get("groups_subject_recommended") == 1,
      "the stats count each outcome, got %r" % {k: v for k, v in stats.items() if "subject" in k})

if failures:
    print("FAIL")
    for f in failures:
        print("  -", f)
    sys.exit(1)
print("ok — recommended units and common subject hold (D5, D6)")
