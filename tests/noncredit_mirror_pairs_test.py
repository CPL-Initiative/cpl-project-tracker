#!/usr/bin/env python3
"""Noncredit mirror pairs (S765, the Courses PR): the scorer's rules on synthetic courses, and the pins on the
committed kb/noncredit_mirror_pairs.json. Pure stdlib: the COCI workbook is not read here; `--check` on the
builder compares the committed file's input hashes instead.

  python3 tests/noncredit_mirror_pairs_test.py
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _build_noncredit_mirror_pairs as B  # noqa: E402

FAILS = []


def check(cond, msg):
    if not cond:
        FAILS.append(msg)


def rec(college, ccn, subj, num, title, units, side, desc="", top="0502", basis=None, in_cb=True, mid=None):
    return {"college": college, "ccn": ccn, "subj": subj, "num": num, "code": "%s %s" % (subj, num),
            "title": title, "units": units, "side": side, "basis": basis or ("labelled" if side == "nc" else None),
            "top": top, "desc": B.norm_desc(desc), "in_cb": in_cb, "mid": mid}


DESC = "Introduces double entry bookkeeping, journals, ledgers and the accounting cycle for a small business."


def synthetic():
    # A clean mirror scores 100.
    rows = B.build_rows([rec("X", "C1", "ACCT", "151A", "Bookkeeping Concepts", 4, "credit", DESC),
                         rec("X", "N1", "ACCT", "451A", "Bookkeeping Concepts", 0, "nc", DESC)], set())
    check(len(rows) == 1 and rows[0]["score"] == 100 and rows[0]["match_basis"] == "title_exact",
          "clean mirror should score 100: %s" % rows)

    # A number pattern alone never makes a pair (Cabrillo AP 54 / AP 454).
    rows = B.build_rows([rec("X", "C1", "AP", "54", "Introduction to Digital Art", 3, "credit", DESC),
                         rec("X", "N1", "AP", "454", "Photoshop for Seniors", 0, "nc", "Other text entirely here, "
                             "about a different course for older adults in the community.")], set())
    check(rows == [], "a number-only pair must not load: %s" % rows)

    # Noncredit marker words fold: title_normalized.
    rows = B.build_rows([rec("X", "C1", "MUS", "116D", "Piano", 2, "credit", DESC),
                         rec("X", "N1", "MUS", "556D", "Piano (NC)", 0, "nc", DESC)], set())
    check(rows and rows[0]["match_basis"] == "title_normalized", "(NC) should fold to title_normalized: %s" % rows)

    # Both sides 0 units: capped at 50, never public.
    rows = B.build_rows([rec("X", "C1", "GA", "109A", "Letter Forms", 0, "credit", DESC),
                         rec("X", "N1", "ART", "109A", "Letter Forms", 0, "nc", DESC)], set())
    check(rows and rows[0]["score"] == 50 and "credit_side_zero_units" in rows[0]["flags"]
          and not rows[0]["public"], "0-unit credit side should cap at 50: %s" % rows)

    # A generic title caps at 60, or 75 with the same subject and descriptions 90+ alike.
    rows = B.build_rows([rec("X", "C1", "BUS", "99", "Internship", 2, "credit", DESC),
                         rec("X", "N1", "WORK", "499", "Internship", 0, "nc", DESC)], set())
    check(rows and rows[0]["score"] == 60 and "generic_title" in rows[0]["flags"], "generic cap 60: %s" % rows)
    rows = B.build_rows([rec("X", "C1", "WORK", "99", "Internship", 2, "credit", DESC),
                         rec("X", "N1", "WORK", "499", "Internship", 0, "nc", DESC)], set())
    check(rows and rows[0]["score"] == 75, "generic cap 75 on same subject + same description: %s" % rows)
    check(not B.is_generic("Special Topics in ESL: Verb Tense Review"), "a specific topic is not generic")

    # A placeholder title (a course code in the title field) caps at 40.
    rows = B.build_rows([rec("X", "C1", "HUMAN", "4610I", "HU SER 379", 3, "credit"),
                         rec("X", "N1", "HUMAN", "4829I", "HU SER 379", 0, "nc")], set())
    check(rows and rows[0]["score"] == 40 and "placeholder_title" in rows[0]["flags"], "placeholder cap: %s" % rows)

    # Lecture vs lab caps at 40.
    rows = B.build_rows([rec("X", "C1", "CS", "1", "Introduction to Computers and Computer Technology", 3, "credit"),
                         rec("X", "N1", "CS", "1L", "Lab: Introduction to Computers and Computer Technology", 0,
                             "nc")], set())
    check(rows and rows[0]["score"] == 40 and "lab_vs_lecture" in rows[0]["flags"], "lab cap: %s" % rows)

    # Many-to-many caps at 55, every row kept and flagged.
    recs = [rec("X", "C%d" % i, "ESL", "3%d0L" % i, "ESL Skills Development Lab", 1, "credit", DESC) for i in range(3)]
    recs += [rec("X", "N%d" % i, "ESL", "5%d2L" % i, "ESL Skills Development Lab", 0, "nc", DESC) for i in range(2)]
    rows = B.build_rows(recs, set())
    check(len(rows) == 6 and all(r["score"] == 55 and "many_to_many" in r["flags"] for r in rows),
          "many-to-many cap 55 on all six: %s" % [(r["score"], r["flags"]) for r in rows])

    # A crnc_mirrors pair with no title match carries over as crnc_only, capped at 70.
    rows = B.build_rows([rec("X", "C1", "ART", "403C", "Art Media Studio", 3, "credit", DESC),
                         rec("X", "N1", "ART", "403", "Painting Open Lab", 0, "nc", DESC + " more")],
                        {("X", "ART403C", "ART403")})
    check(rows and rows[0]["match_basis"] in ("crnc_only", "description_exact"), "crnc pair kept: %s" % rows)
    rows = B.build_rows([rec("X", "C1", "ART", "403C", "Art Media Studio", 3, "credit", "one text " * 9),
                         rec("X", "N1", "ART", "403", "Painting Open Lab", 0, "nc", "other words " * 9)],
                        {("X", "ART403C", "ART403")})
    check(rows and rows[0]["match_basis"] == "crnc_only" and rows[0]["score"] <= 70
          and "crnc_pair_title_differs" in rows[0]["flags"], "crnc_only cap: %s" % rows)

    # map_evidence (reserved) scores 100 and marks the credit course's inferred pairs; nothing drops.
    recs = [rec("X", "C1", "WEE", "149", "Work Experience Education", 2, "credit", DESC),
            rec("X", "N1", "WEEX", "7149", "Work Experience Education", 0, "nc", DESC),
            rec("X", "N2", "AJN", "7149", "Work Experience Education", 0, "nc", DESC)]
    rows = B.build_rows(recs, set(), [{"source": "map_evidence", "credit_ccn": "C1", "nc_ccn": "N1"}])
    by = {r["nc_ccn"]: r for r in rows}
    check(len(rows) == 2 and by["N1"]["score"] == 100 and by["N1"]["match_basis"] == "map_evidence"
          and "superseded_by_map_evidence" in by["N2"]["flags"], "map_evidence override: %s" % rows)

    # The number signal: a bonus, by kind.
    check(B.number_signal("151A", "451A")[0] == 10, "leading-digit/offset 10")
    check(B.number_signal("149", "7149")[0] == 10, "7000-series 10")
    check(B.number_signal("90", "EMT90")[0] == 6, "same number 6")
    check(B.number_signal("190", "704")[0] == 0, "no pattern 0")
    check(B.subject_signal("EMT", "VOC", "EMT90")[1] == "variant", "VOC EMT90 is a noncredit variant of EMT")


def find(rows, college, ccode, ncode):
    return [r for r in rows if r["college"] == college and r["credit_code"] == ccode and r["nc_code"] == ncode]


def committed():
    doc = json.load(open(os.path.join(ROOT, B.OUT), encoding="utf-8"))
    rows = doc["rows"]
    check(doc["coci_snapshot"] == "2026-05-21", "coci_snapshot")
    check(len({r["pair_id"] for r in rows}) == len(rows), "pair_id must be unique")
    for r in rows:
        if not (0 <= r["score"] <= 100) or r["band"] != B.band(r["score"]) or r["match_basis"] not in B.TIERS:
            FAILS.append("bad row %s" % r["pair_id"])
            break
    S = doc["summary"]
    check(S["rows"] == len(rows) and sum(S["bands"].values()) == len(rows), "summary counts match the rows")

    for cc, nc in (("ACCT 151A", "ACCT 451A"), ("ACCT 155", "ACCT 455"), ("ACCT 163", "ACCT 463")):
        hit = find(rows, "Cabrillo College", cc, nc)
        check(len(hit) == 1 and hit[0]["score"] == 100, "Cabrillo %s/%s should score 100: %s" % (cc, nc, hit))
    hit = find(rows, "Cabrillo College", "ACCT 151A", "ACCT 451A")
    # COBIx's note names BUSI M1019; kb/coci_minted_memberships.json and kb/coci_minted_courses.json hold this
    # course and its twin under BUSI M1020 ("Introduction to Accounting: Bookkeeping Concepts"). M1019 is Mt. SAC's
    # "Bookkeeping-Accounting". The committed data wins (reported on S765).
    check(hit and hit[0]["credit_mid"] == "BUSI M1020" and hit[0]["same_mid"]
          and hit[0]["credit_title"] == "Introduction to Accounting: Bookkeeping Concepts", "ACCT 151A identity")
    check(not find(rows, "Cabrillo College", "AP 54", "AP 454"), "Cabrillo AP 54 / AP 454 must not pair")
    hit = find(rows, "Cuesta College", "WELD 270B", "WELD 770B")
    check(len(hit) == 1 and hit[0]["score"] == 100, "Cuesta WELD 270B/770B 100: %s" % hit)
    hit = find(rows, "Santa Ana College", "BIOL 190", "VHLTH 704")
    check(len(hit) == 1 and hit[0]["score"] == 87, "Santa Ana BIOL 190/VHLTH 704 87: %s" % hit)
    hit = find(rows, "Cabrillo College", "CS 1", "CS 1L")
    check(len(hit) == 1 and hit[0]["score"] == 40 and "lab_vs_lecture" in hit[0]["flags"], "CS 1/1L 40: %s" % hit)
    # Mt. SAC EMT 90 / VOC EMT90: COBIx's note pins 40. The two records share title, description and TOP code,
    # crnc_mirrors.json lists the pair, and no cap rule fires, so the rules score it 100 (reported on S765).
    hit = find(rows, "Mt. San Antonio College", "EMT 90", "VOC EMT90")
    check(len(hit) == 1 and hit[0]["score"] == 100 and hit[0]["in_crnc_mirrors"], "Mt. SAC EMT 90: %s" % hit)

    wee = [r for r in rows if r["college"] == "Allan Hancock College" and r["credit_title"] == "Work Experience Education"
           and r["match_basis"] == "title_exact"]
    check(len(wee) == 28 and all(55 <= r["score"] <= 60 and "generic_title" in r["flags"] for r in wee),
          "Allan Hancock Work Experience Education: 28 rows at 55-60, flagged generic_title")
    hu = [r for r in rows if r["college"] == "Allan Hancock College" and r["credit_title"] == "HU SER 379"]
    check(len(hu) == 4 and all(r["score"] == 40 and "placeholder_title" in r["flags"] for r in hu),
          "Allan Hancock HU SER 379: 4 rows at 40")
    esl = [r for r in rows if r["college"] == "Evergreen Valley College" and r["credit_title"] == "ESL Skills Development Lab"]
    check(len(esl) == 24 and all(r["score"] == 55 and "many_to_many" in r["flags"] for r in esl),
          "Evergreen Valley ESL Skills Development Lab: 24 rows at 55, many_to_many")
    zero = find(rows, "Ohlone College", "GA 109A", "ART 109A")
    check(len(zero) == 1 and zero[0]["score"] == 50 and not zero[0]["public"], "Ohlone GA 109A 50: %s" % zero)
    co = [r for r in rows if r["match_basis"] == "crnc_only"]
    check(co and all(r["score"] <= 70 and "crnc_pair_title_differs" in r["flags"] for r in co), "crnc_only rows")
    check(not any(r["match_basis"] in ("map_evidence", "sam_curated") for r in rows), "no override exists today")


def inputs_current():
    doc = json.load(open(os.path.join(ROOT, B.OUT), encoding="utf-8"))
    check(doc["inputs_sha256"] == B.input_shas(),
          "kb/noncredit_mirror_pairs.json is stale; run python3 kb/_build_noncredit_mirror_pairs.py")


if __name__ == "__main__":
    synthetic()
    committed()
    inputs_current()
    if FAILS:
        print("FAIL noncredit_mirror_pairs_test:")
        for f in FAILS:
            print("  -", f[:600])
        sys.exit(1)
    print("ok noncredit_mirror_pairs_test")
