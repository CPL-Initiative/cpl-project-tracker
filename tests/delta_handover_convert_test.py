#!/usr/bin/env python3
"""Guards for kb/_delta_handover_convert.py (S786, #4447 ask 1): Delta's 2026-27 SLO book as a hand-entered read.

The failure modes these checks pin: the committed CSV drifting from Sam's hand-over (sha256), the committed read or
receipt drifting from the converter, an SLO reordered, repaired or deduplicated by hand, a cross-listed record code
("FASHION /ID 18") left unmatched, a course no record names guessed into a match or dropped, and the loader posting
anything but 1,469 SLO rows at confidence 90 under the hand-over flag. Made-up courses and the committed files; no
network. Pure-stdlib python. Run from repo root: python3 tests/delta_handover_convert_test.py
"""
import glob
import hashlib
import importlib.util
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def _mod(name, rel):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, rel))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


conv = _mod("delta_handover_convert", "kb/_delta_handover_convert.py")
load = _mod("course_outcomes_load", "kb/_course_outcomes_load.py")
READS = sorted(glob.glob(os.path.join(ROOT, "kb", "course_outcomes", conv.HOST, "read_*_p1of1.json")))

checks = []


def check(name):
    def wrap(fn):
        checks.append((name, fn))
        return fn
    return wrap


def course(subject, number, *slos, title="T"):
    return {"subject": subject, "number": number, "title": title, "slos": list(slos)}


@check("the committed CSV is Sam's hand-over byte for byte: sha256, 3,775 rows, 1,469 courses")
def _():
    raw = conv.as_handed_over(open(os.path.join(ROOT, conv.SOURCE), "rb").read())
    assert hashlib.sha256(raw).hexdigest() == conv.SOURCE_SHA256
    lf = raw.replace(b"\r\n", b"\n")
    assert conv.as_handed_over(lf) == raw, "an LF checkout (text=auto) reads back as the hand-over's bytes"
    courses = conv.courses_of(raw.decode("utf-8"))
    assert len(courses) == 1469 and sum(len(c["slos"]) for c in courses) == 3775


@check("one committed read, and --check finds the read and its receipt current")
def _():
    assert len(READS) == 1, READS
    run = os.path.basename(READS[0]).split("_")[1]
    at = json.load(open(READS[0]))["at"]
    assert conv.main(["--run", run, "--at", at, "--check"]) == 0


@check("SLOs keep slo_seq order and every repeat and '?' as printed")
def _():
    csv_text = ("college,subject,number,title,slo_seq,slo_text,source,confidence\n"
                "D,ID,10,X,1,Same,s,90\nD,ID,10,X,2,Same,s,90\nD,ID,10,X,3,peers? suggestions,s,90\n")
    (c,) = conv.courses_of(csv_text)
    rows, facts = conv.convert([c], set())
    assert rows[0]["outcomes"] == ["Same", "Same", "peers? suggestions"]
    assert rows[0]["fingerprint"] == conv.fingerprint(rows[0]["outcomes"])
    assert facts["repeated_slo_kept_as_printed"] == [{"course_code": "ID 10", "items": 3, "distinct": 2}]


@check("a slo_seq gap stops the build")
def _():
    try:
        conv.courses_of("college,subject,number,title,slo_seq,slo_text,source,confidence\nD,A,1,X,2,Y,s,90\n")
    except SystemExit:
        return
    raise AssertionError("no stop")


@check("a cross-listed record code names both sides; the row takes the side's spelling")
def _():
    rows, facts = conv.convert([course("FASHION", "18", "a"), course("ID", "18", "b")], {"FASHION /ID 18"})
    assert [r["named_by"] for r in rows] == [["san_joaquin_delta"], ["san_joaquin_delta"]]
    assert [r["code"] for r in rows] == ["FASHION 18", "ID 18"]
    assert facts["record_codes_unmatched"] == [] and len(facts["cross_listed_resolved"]) == 2


@check("the key folds spaces, hyphens and leading zeros; an unmatched course is flagged, never guessed")
def _():
    rows, facts = conv.convert([course("A-CON", "88A", "a"), course("COMM DIS", "1", "b"), course("ZZ", "1", "c")],
                               {"ACON 88A", "COMM DIS 01", "ACCT 11"})
    assert [r["match"] for r in rows] == ["code", "code", "none"]
    assert rows[1]["code"] == "COMM DIS 01"
    assert rows[2].get("college_from_file") and rows[2]["named_by"] == []
    assert facts["record_codes_unmatched"] == ["ACCT 11"]
    assert facts["book_courses_not_in_program_records"] == ["ZZ 1"]


@check("the committed read: ACCT 11 listed unmatched, the six cross-listed spellings resolved")
def _():
    rc = json.load(open(glob.glob(os.path.join(ROOT, "kb", "receipts",
                                               "course_outcomes_%s_convert_*.json" % conv.HOST))[0]))
    assert "ACCT 11" in rc["record_codes_unmatched"]
    assert not any("/" in c for c in rc["record_codes_unmatched"])
    assert {x["record_code"] for x in rc["cross_listed_resolved"]} == {
        "FASHION /ID 18", "FASHION /ID 19", "FASHION /ID 21", "ID /FASHION 6", "ID /FASHION 18", "ID /FASHION 21"}
    assert len(rc["repeated_slo_kept_as_printed"]) == 7
    assert sum(x["rows_with_question_mark"] for x in rc["question_mark_kept_as_printed"]) == 26


@check("a record filed by hand after the read's day is outside it, so the read and its receipt stay as they were loaded")
def _():
    now = conv.record_codes(ROOT)
    assert "FASHION /ID 6" in now - conv.record_codes(ROOT, "20261209")
    assert conv.record_codes(ROOT, "20261229") == now and conv.record_codes(ROOT, "20261209") == conv.record_codes(ROOT, "20261228")


@check("the loader takes the read: 1,469 SLO rows, 3,773 of the 3,775 items (HIST C1001's list ends with the lines "
       "'Part 1' and 'Part 2', which say nothing), confidence 90, the flag on every row, no skip")
def _():
    rows, skipped = load.rows_from(READS, conv.HOST)
    assert skipped == [] and len(rows) == 1469
    assert sum(len(r["outcomes"]) for r in rows) == 3773
    assert load.PAGE_WORDS == {("San Joaquin Delta College", "slo", "part"): [1, 2]}, load.PAGE_WORDS
    assert {r["kind"] for r in rows} == {"slo"} and {r["confidence"] for r in rows} == {90}
    assert all(conv.FLAG in r["flags"] for r in rows)
    assert {r["college"] for r in rows} == {"San Joaquin Delta College"}
    assert {r["source_kind"] for r in rows} == {"other"}


def main():
    failed = 0
    for name, fn in checks:
        try:
            fn()
            print("ok   %s" % name)
        except Exception as exc:  # noqa: BLE001
            failed += 1
            print("FAIL %s: %r" % (name, exc))
    print("\ndelta_handover_convert_test.py: %d/%d checks passed" % (len(checks) - failed, len(checks)))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
