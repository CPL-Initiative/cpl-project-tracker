#!/usr/bin/env python3
"""Guards for kb/_mpc_handover_convert.py (S786, #4452): MPC's COR library hand-over as a hand-entered read.

The failure modes these checks pin: the committed CSV drifting from Sam's hand-over or still carrying the superseded
file names (one holds a person's first name), the committed read or receipt drifting from the converter, the U+F0B7
bullet loading or more than the leading marker being cut, a confidence above 85 or a lower own score raised, ENGL 2 or
POLS 90 loading, EMMS 270R or a stale outline dropped instead of flagged, an older file's SLOs loading for the five
newest-outline courses, the receipt naming them a pending decision again, a decimal course folded into another (ATHL 20.1 and ATHL 20.10), and a course no record names
guessed into a match. Made-up rows and the committed files; no network. Pure-stdlib python.
Run from repo root: python3 tests/mpc_handover_convert_test.py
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


conv = _mod("mpc_handover_convert", "kb/_mpc_handover_convert.py")
load = _mod("course_outcomes_load", "kb/_course_outcomes_load.py")
READS = sorted(glob.glob(os.path.join(ROOT, "kb", "course_outcomes", conv.HOST, "read_*_p1of1.json")))
RECEIPT = sorted(glob.glob(os.path.join(ROOT, "kb", "receipts", "course_outcomes_%s_convert_*.json" % conv.HOST)))

checks = []


def check(name):
    def wrap(fn):
        checks.append((name, fn))
        return fn
    return wrap


def row(course, slos="", objs="", conf="90", term="Fall 2024", kept="x.pdf"):
    n = lambda s: len(s.split(" | ")) if s else 0  # noqa: E731
    return {"course": course, "title": "T", "effective_term": term, "kept_file": kept, "credit_status": "",
            "kept_format": "cor_courseleaf", "confidence": conf, "slos_joined": slos, "objectives_joined": objs,
            "slo_count": str(n(slos)), "objective_count": str(n(objs))}


def by_code(rows):
    return {r["code_printed"]: r for r in rows}


@check("the committed CSV is the hand-over with superseded_files dropped: its sha256, 1,236 courses, no file names")
def _():
    raw = conv.as_handed_over(open(os.path.join(ROOT, conv.SOURCE), "rb").read())
    assert hashlib.sha256(raw).hexdigest() == conv.COMMITTED_SHA256
    assert conv.as_handed_over(raw.replace(b"\r\n", b"\n")) == raw
    header = raw.split(b"\r\n", 1)[0].decode()
    assert "superseded_files" not in header and "superseded_count" in header
    courses, _ = conv.load_inputs(ROOT)
    assert len(courses) == 1236


@check("drop_columns removes only the named column and keeps every other byte")
def _():
    text = "a,superseded_files,b\r\n1,\"x, y\",\"q \"\"z\"\"\"\r\n"
    assert conv.drop_columns(text) == "a,b\r\n1,\"q \"\"z\"\"\"\r\n"


@check("one committed read, and --check finds the read and its receipt current")
def _():
    assert len(READS) == 1 and len(RECEIPT) == 1, (READS, RECEIPT)
    run = os.path.basename(READS[0]).split("_")[1]
    at = json.load(open(READS[0]))["at"]
    assert conv.main(["--run", run, "--at", at, "--check"]) == 0


@check("only a leading U+F0B7 and its space leave an SLO; one inside an item stays; objectives are untouched")
def _():
    rows, facts = conv.convert([row("ENSL 11", slos=" Apply a  Understand b |  Write c",
                                    objs=" Obj")], set())
    assert rows[0]["outcomes"] == ["Apply a  Understand b", "Write c"]
    assert rows[0]["objectives"] == [" Obj"]
    assert facts["leading_bullets_stripped"] == 2 and facts["bullet_inside_an_item_kept"] == ["ENSL 11"]


@check("confidence: 90 loads at 85, 85 at 85, a lower own score (70) stands")
def _():
    rows, _ = conv.convert([row("A 1", "s", conf="90"), row("A 2", "s", conf="85"), row("A 3", "s", conf="70")], set())
    assert [r["confidence"] for r in rows] == [85, 85, 70]
    assert all(r["flags"][0] == conv.FLAG for r in rows)


@check("ENGL 2 and POLS 90 are held; EMMS 270R loads flagged; Fall 2021 and older loads flagged, the term kept")
def _():
    rows, facts = conv.convert([row("ENGL 2", conf="35"), row("POLS 90", "s", conf="55", term="Spring 2005"),
                                row("EMMS 270R", "s", term="Fall 2019"), row("A 1", "s", term="Fall 2021"),
                                row("A 2", "s", term="Spring 2022"),
                                row("REAL 53", "s", term="", kept="REAL 53 Real Estate Finance Eff. Fall 1995.pdf")],
                               set())
    r = by_code(rows)
    assert r["ENGL 2"]["why_none"] and r["POLS 90"]["why_none"]
    assert [h["course_code"] for h in facts["held"]] == ["ENGL 2", "POLS 90"]
    assert conv.REMOVED in r["EMMS 270R"]["flags"] and not r["EMMS 270R"]["why_none"]
    assert conv.STALE in r["A 1"]["flags"] and conv.STALE not in r["A 2"]["flags"]
    assert r["REAL 53"]["effective_term"] == "Fall 1995" and r["REAL 53"]["effective_term_from"] == "file_name"
    assert conv.STALE in r["REAL 53"]["flags"]


@check("the five older-file courses load the newest outline's objectives only, listed with the no-SLO courses")
def _():
    rows, facts = conv.convert([row("BUSI 70", objs="o1 | o2"), row("ZZ 1", objs="o")], set())
    assert rows[0]["outcomes"] == [] and rows[0]["objectives"] == ["o1", "o2"]
    # The row note is frozen with the committed read (the loader does not load it); see the converter's docstring.
    assert rows[0]["note"] == conv.NOTE_OLDER_FILE and "note" not in rows[1]
    assert conv.NO_SLOS_KEY == "newest_outline_prints_no_slos"
    assert facts[conv.NO_SLOS_KEY] == sorted(list(conv.SLO_IN_OLDER_FILE) + ["ZZ 1"])
    assert facts["no_slos_in_any_file"] == ["ZZ 1"]
    assert not any("pending" in k for k in facts)


@check("decimal points keep courses apart; a match takes the records' spelling; an unmatched course is flagged")
def _():
    rows, facts = conv.convert([row("ATHL 20.1", "s"), row("ATHL 20.10", "s"), row("ZZ 9", "s")],
                               {"ATHL 20.1", "ATHL 20.10", "ANTH 2"})
    r = by_code(rows)
    assert r["ATHL 20.1"]["code"] == "ATHL 20.1" and r["ATHL 20.10"]["code"] == "ATHL 20.10"
    assert r["ZZ 9"]["college_from_file"] and r["ZZ 9"]["named_by"] == []
    assert facts["record_codes_unmatched"] == ["ANTH 2"]


@check("repeated items are kept as printed and listed")
def _():
    rows, facts = conv.convert([row("DANC 10D", slos="x | x | y")], set())
    assert rows[0]["outcomes"] == ["x", "x", "y"]
    assert facts["repeated_items_kept_as_printed"] == [{"course_code": "DANC 10D", "kind": "slo", "items": 3,
                                                        "distinct": 2}]


@check("the committed read: no U+F0B7 leads an SLO; the receipt lists the holds, the five, the repeats and EMMS 270R")
def _():
    d = json.load(open(READS[0]))
    assert not any(x.startswith("") for r in d["rows"] for x in r["outcomes"])
    rc = json.load(open(RECEIPT[0]))
    assert [h["course_code"] for h in rc["held"]] == ["ENGL 2", "POLS 90"]
    assert rc["newest_outline_prints_no_slos"] == ["BUSI 120A", "BUSI 70", "CSIS 178A", "ENGL 18", "LNSK 331F",
                                                   "MEDA 105", "THEA 40A", "THEA 57"]
    assert rc["counts"]["newest_outline_prints_no_slos"] == 8 and rc["no_slos_in_any_file"] == [
        "CSIS 178A", "ENGL 18", "THEA 57"]
    assert "pending" not in json.dumps({k: v for k, v in rc.items() if k != "source"})
    assert {x["course_code"] for x in rc["repeated_items_kept_as_printed"]} == {
        "DANC 10D", "DNTL 101", "DNTL 104", "ENGR 2", "ENGR 4", "LETP 144A", "SPAN 18"}
    assert rc["counts"]["leading_bullets_stripped"] == 203
    # 420 at Fall 2021 (the note's figure), REAL 53 by its file name, and the two held rows (ENGL 2, POLS 90).
    assert len(rc[conv.STALE]) == 496
    assert "superseded" not in json.dumps(d["rows"][0])


@check("the loader takes the read: holds skipped with their reason, confidence at most 85, the flag on every row")
def _():
    rows, skipped = load.rows_from(READS, conv.HOST)
    rc = json.load(open(RECEIPT[0]))
    slo = [r for r in rows if r["kind"] == "slo"]
    obj = [r for r in rows if r["kind"] == "objective"]
    assert len(slo) == rc["counts"]["slo_courses"] and len(obj) == rc["counts"]["objective_courses"]
    assert sum(len(r["outcomes"]) for r in slo) == rc["counts"]["slo_items"]
    assert max(r["confidence"] for r in rows) == 85
    assert all(conv.FLAG in r["flags"] for r in rows)
    held = [s for s in skipped if s["course_code"] in ("ENGL 2", "POLS 90")]
    assert len(held) == 2 and all(s["why"].startswith("held") for s in held)
    assert not any(r["course_code"] in ("ENGL 2", "POLS 90") for r in rows)
    assert {r["college"] for r in rows} == {"Monterey Peninsula College"}


def main():
    failed = 0
    for name, fn in checks:
        try:
            fn()
            print("ok   %s" % name)
        except Exception as exc:  # noqa: BLE001
            failed += 1
            print("FAIL %s: %r" % (name, exc))
    print("\nmpc_handover_convert_test.py: %d/%d checks passed" % (len(checks) - failed, len(checks)))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
