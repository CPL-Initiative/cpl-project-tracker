#!/usr/bin/env python3
"""The over-merge gate is gone (Sam, 2026-12-18, in session).

Could-adopt is a clean articulation bridge: if college A articulates a course in
an M-ID to a credential, every college B teaching any course in that M-ID could
adopt it. No subject-spread gate and no TOP/CIP gate. Subject spread stays as a
plain number on the course, for information only.

Guards, against excel_to_dashboard.py, kb/coci_articulations.json and the kb
builders:
  1. _build_statewide_prescriptive() names a could-adopt college off an identity
     whose subject spread is 9 (an in-memory art_doc), and emits no withheld key.
  2. _statewide_could_adopt_by_sector() counts that college too.
  3. The committed articulations file carries no over_merged key, and every
     M-ID record's adoption_leverage is its identity's colleges_offering minus
     earned_by_colleges (KINE M1013 and the card of Lemoore's Nurse Assistant Training by name, then all of them),
     the refresh kb/_identities_rebuild.py now runs on every rebuild.
  4. No code in excel_to_dashboard.py or kb/*.py reads the flag: a source grep
     for the flag's name outside comments and strings fails.

Run from the repo root: python3 tests/over_merged_gate_removed_test.py
"""
import io
import json
import os
import re
import sys
import tokenize

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
os.chdir(ROOT)

FLAG = "over" + "_merged"   # spelled apart so this file never matches its own grep
failures = []


def check(label, cond, detail=""):
    print(("PASS  " if cond else "FAIL  ") + label + ("" if cond else f"  {detail}"))
    if not cond:
        failures.append(label)


import excel_to_dashboard as e  # noqa: E402

# ── 1 and 2: an identity with subject spread 9 still yields could-adopt ───────
art_doc = {
    "identities": {"HLTH M9999": {"identity_system": "M-ID", "title": "Nurse Assistant", "subject_spread": 9,
                                  "colleges_offering": ["Alpha College", "Beta College"]}},
    "articulations": [{"course_id": "HLTH M9999", "identity_system": "M-ID",
                       "unified_title": "Certified Nursing Assistant (CNA)",
                       "earned_by_colleges": ["Alpha College"],
                       "adoption_leverage": ["Beta College"], "adoption_leverage_count": 1}],
}
pres = e._build_statewide_prescriptive(art_doc) or {}
cna = pres.get("Certified Nursing Assistant (CNA)") or {}
check("a subject-spread-9 identity names its could-adopt college",
      [c["college"] for c in cna.get("colleges", [])] == ["Beta College"], cna)
check("the prescriptive layer carries no withheld count", "withheld" not in cna, cna)

cats = e._load_statewide_categories() or {}
title = next(iter((cats.get("titles") or {})), None)
if title:
    art_doc["articulations"][0]["unified_title"] = title
    _, n = e._statewide_could_adopt_by_sector(art_doc)
    check("the Fact Sheet's could-adopt counts that college", n == 1, n)

# ── 3: the committed file ─────────────────────────────────────────────────────
with open(os.path.join(ROOT, "kb", "coci_articulations.json"), encoding="utf-8") as f:
    art = json.load(f)
ids = art["identities"]
recs = art["articulations"]
check("no identity carries the flag", not any(FLAG in v for v in ids.values()))
check("no record carries the flag", not any(FLAG in r for r in recs))


def stale(r):
    ent = ids.get(r.get("course_id")) or {}
    want = sorted(set(ent.get("colleges_offering") or []) - set(r.get("earned_by_colleges") or []))
    return r.get("adoption_leverage") != want or r.get("adoption_leverage_count") != len(want)


# The second is the card that holds Lemoore's Nurse Assistant Training, by its exhibit: the record follows its course to another card.
for cid in ("KINE M1013", next(r["course_id"] for r in recs if r.get("exhibit_id") == "MAPCXH-HAWH1-1-001")):
    mine = [r for r in recs if r.get("course_id") == cid]
    check(f"{cid}: every record's could-adopt is offering minus earned",
          mine and not any(stale(r) for r in mine), [len(r.get("adoption_leverage") or []) for r in mine])
bad = [r["course_id"] for r in recs if r.get("identity_system") == "M-ID" and r.get("course_id") in ids and stale(r)]
check("every M-ID record's could-adopt is offering minus earned", not bad, bad[:5])
check("the file's total is the sum of its records",
      art.get("total_adoption_leverage") == sum(r.get("adoption_leverage_count") or 0 for r in recs))

# ── 4: no code reads the flag ─────────────────────────────────────────────────


def code_hits(path):
    """Lines where the flag's name appears in code: comments, docstrings and
    other string literals that are prose are skipped; a string literal used as a
    key ("...") counts, since that is how the flag was read."""
    src = open(path, encoding="utf-8").read()
    hits = []
    for tok in tokenize.generate_tokens(io.StringIO(src).readline):
        if tok.type == tokenize.COMMENT:
            continue
        if tok.type == tokenize.STRING and FLAG in tok.string:
            body = tok.string.strip("rbuRBU").strip("'\"")
            if body == FLAG:
                hits.append(tok.start[0])
            continue
        if tok.type == tokenize.NAME and FLAG in tok.string:
            hits.append(tok.start[0])
    return hits


files = [os.path.join(ROOT, "excel_to_dashboard.py")] + [
    os.path.join(ROOT, "kb", n) for n in sorted(os.listdir(os.path.join(ROOT, "kb"))) if n.endswith(".py")]
found = {os.path.relpath(p, ROOT): code_hits(p) for p in files}
found = {k: v for k, v in found.items() if v}
check("no code in excel_to_dashboard.py or kb/*.py reads the flag", not found, found)

print(f"\n{'ALL PASSED' if not failures else str(len(failures)) + ' FAILED'}")
sys.exit(1 if failures else 0)
