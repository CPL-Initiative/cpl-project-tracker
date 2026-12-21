#!/usr/bin/env python3
"""Guards for kb/_hartnell_handover_convert.py (S859, #5254): Hartnell's AY 2026-27 outlines as a hand-entered read.

The failure modes pinned: the committed CSV drifting from Sam's hand-over (sha256, CRLF kept), the committed read or
receipt drifting from the converter, a joined list whose count disagrees with the parser's, a course no record names
guessed into a match or dropped, the subjects the PDF leaves out going unlisted, and the loader losing a row. No network.
"""
import glob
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


conv = _mod("hartnell_handover_convert", "kb/_hartnell_handover_convert.py")
load = _mod("course_outcomes_load", "kb/_course_outcomes_load.py")
READS = sorted(glob.glob(os.path.join(ROOT, "kb", "course_outcomes", conv.HOST, "read_*_p1of1.json")))
RECEIPT = sorted(glob.glob(os.path.join(ROOT, "kb", "receipts", "course_outcomes_%s_convert_*.json" % conv.HOST)))
checks = []


def check(name):
    def wrap(fn):
        checks.append((name, fn))
        return fn
    return wrap


def row(course, slos="", notes="", n=None, conf="85"):
    items = slos.split(" | ") if slos else []
    return {"course": course, "title": "T", "units_min": "3", "units_max": "3", "effective_start": "2024-08-01",
            "pdf_page": "3", "slo_count": str(len(items) if n is None else n), "objective_count": "0",
            "slos_joined": slos, "objectives_joined": "", "confidence": conf, "notes": notes}


@check("the committed CSV is the hand-over byte for byte (sha256 over its CRLF bytes), 579 courses")
def _():
    courses, _records = conv.load_inputs(ROOT)
    assert len(courses) == 579 and sum(int(c["slo_count"]) for c in courses) == 1513


@check("one committed read; its rows are what the converter builds, the program-record match aside")
def _():
    # The match reads the live record files, which a nightly program read may change after the load; the hand-over's
    # own fields may not change.
    assert len(READS) == 1 and len(RECEIPT) == 1, (READS, RECEIPT)
    d = json.load(open(READS[0]))
    courses, records = conv.load_inputs(ROOT)
    built, _facts = conv.convert(courses, records)
    own = ("code_printed", "title", "units", "units_max", "effective_start", "outcomes", "fingerprint", "shape",
           "confidence", "flags", "report", "source_kind")
    assert [[r[k] for k in own] for r in built] == [[r[k] for k in own] for r in d["rows"]]


@check("a joined list that disagrees with slo_count, or an objective, stops the build")
def _():
    for bad in (row("A1", "x | y", n=3), dict(row("A1", "x"), objectives_joined="o", objective_count="1")):
        try:
            conv.convert([bad], set())
        except SystemExit:
            continue
        raise AssertionError("no stop")


@check("a match takes the records' spelling; an unmatched course is flagged, never guessed; decimals stay apart")
def _():
    rows, facts = conv.convert([row("ANT2", "a"), row("BUS150.1", "b"), row("ZZ9", "c")],
                               {"ANT 2", "BUS 150.10", "MAT 3A", "STATC1000"})
    assert [r["code"] for r in rows] == ["ANT 2", "BUS150.1", "ZZ9"]
    assert rows[0]["named_by"] == ["hartnell"] and rows[1]["college_from_file"] and rows[2]["college_from_file"]
    assert facts["record_subjects_not_in_handover"] == {"MAT": 1, "STAT": 1}
    assert facts["record_courses_not_in_handover"] == ["BUS150.10", "MAT3A", "STATC1000"]


@check("repeats stay as printed; confidence is at most 85; an outline with no credit hours is flagged and loads")
def _():
    rows, facts = conv.convert([row("ESL310", "x | x", notes=conv.NO_HOURS_NOTE, conf="95")], set())
    assert rows[0]["outcomes"] == ["x", "x"] and rows[0]["confidence"] == 85
    assert rows[0]["flags"] == [conv.FLAG, conv.NO_HOURS] and facts["repeated_slo_kept_as_printed"]


@check("the loader takes the read: 578 SLO rows, 1,513 items, the flag on every row, WLD99 a counted skip")
def _():
    rows, skipped = load.rows_from(READS, conv.HOST)
    assert len(rows) == 578 and sum(len(r["outcomes"]) for r in rows) == 1513
    assert {(r["kind"], r["college"], r["confidence"]) for r in rows} == {("slo", "Hartnell College", 85)}
    assert all(conv.FLAG in r["flags"] for r in rows)
    assert [s["course_code"] for s in skipped] == ["WLD99"]


@check("the receipt names the subjects the PDF leaves out (Math and Music among them) and its undo line")
def _():
    rc = json.load(open(RECEIPT[0]))
    assert {"MAT", "MUS", "MFGT"} <= set(rc["record_subjects_not_in_handover"])
    assert rc["undo"].startswith("delete from public.course_outcomes where college='Hartnell College' and read_run")


def main():
    failed = 0
    for name, fn in checks:
        try:
            fn()
            print("ok   %s" % name)
        except Exception as exc:  # noqa: BLE001
            failed += 1
            print("FAIL %s: %r" % (name, exc))
    print("\nhartnell_handover_convert_test.py: %d/%d checks passed" % (len(checks) - failed, len(checks)))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
