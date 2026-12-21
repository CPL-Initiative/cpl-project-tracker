#!/usr/bin/env python3
"""Hartnell College's AY 2026-27 Course Outlines of Record hand-over into a course_outcomes read, kind slo (S859, #5254).

Sam downloaded the PDF (579 active outlines, 288 pages, effective-date view 2026-08-24); COBIx's parser turned it into
hartnell_cor.csv, and #5254 committed both, byte for byte, under kb/course_outcomes/hartnell_handover/. This script
writes the hand-entered read the loader takes, kb/course_outcomes/hartnell_handover/read_<run>_p1of1.json, and the
conversion receipt kb/receipts/course_outcomes_hartnell_handover_convert_<run>.json. kb/_course_outcomes_load.py
--host hartnell_handover then posts the rows insert-only and files its own receipt with every inserted id.

THE RULES (as kb/_mpc_handover_convert.py's, #4452):
- One row per course; `outcomes` are the outline's Learning Outcomes as printed, in order; a repeat is kept and
  listed. The PDF prints no course objectives, so the read collects SLOs alone.
- Confidence 85 and flag source_handover_sam_hartnell_cor_2026_27 on every row. The seven ESL outlines that print no
  credit hours load too, with legacy_outline_no_credit_hours. WLD99 prints no outcomes: the loader counts the skip.
- Match on kb/course_key.py's key. A matched course carries named_by [hartnell] and the records' spelling; an
  unmatched one carries college_from_file, so the loader adds not_in_program_records.
- The PDF holds no outline at all for some subjects the program records name (Math, Music, Manufacturing Technology
  and others). The receipt lists them as record_subjects_not_in_handover, the ask for a second file.

Usage: python3 kb/_hartnell_handover_convert.py --run 20261221HHMMSS --at 2026-12-21THH:MM:SSZ [--check]
--check rebuilds in memory and fails when the committed read or receipt differs.
"""
from __future__ import annotations

import argparse
import csv
import glob
import hashlib
import io
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import course_key  # noqa: E402

HOST = "hartnell_handover"
SLUG = "hartnell"
COLLEGE = "Hartnell College"
SOURCE = "kb/course_outcomes/%s/hartnell_cor.csv" % HOST
PARSER = "kb/course_outcomes/%s/parse_hartnell_cor.py" % HOST
SOURCE_SHA256 = "930c592716db9fe4cbdd3bb1796e76ba41d1cec44e54d7ebb53f60dc2cb150e6"
SOURCE_COURSES = 579
FLAG = "source_handover_sam_hartnell_cor_2026_27"
NO_HOURS = "legacy_outline_no_credit_hours"
NO_HOURS_NOTE = "no_credit_hours_printed"
CONFIDENCE = 85
SOURCE_KIND = "course_outline"
# The pull request is the hand-over's public record, so it stands as each row's source_url.
REPORT = "https://github.com/CPL-Initiative/cpl-project-tracker/pull/5254"
HEADING = "Learning Outcomes"
RECORDS = os.path.join("kb", "program_requirements_college", SLUG, "records")
CODE_FIELD = re.compile(r'"(?:code|course_code|course)"\s*:\s*"([^"]+)"')
SUBJECT = re.compile(r"^([A-Z]+?)(?:C(?=\d{4}))?\d")


def fingerprint(items: list[str]) -> str:
    """The loader's fingerprint (kb/_course_outcomes_load.py)."""
    return hashlib.md5(json.dumps(items, ensure_ascii=False).encode()).hexdigest()


def subject_of(code: str) -> str | None:
    """The subject of a raw key: MAT3A is MAT, and STATC1000 (a common course number) is STAT."""
    m = SUBJECT.match(code or "")
    return m.group(1) if m else None


def record_codes(root: str) -> set[str]:
    """Every course code Hartnell's loaded program records name."""
    raw = set()
    for path in sorted(glob.glob(os.path.join(root, RECORDS, "*.json"))):
        raw |= set(CODE_FIELD.findall(json.dumps((json.load(open(path)) or {}).get("record") or {})))
    return raw


def convert(courses: list[dict], records: set[str]) -> tuple[list[dict], dict]:
    """(rows, receipt facts). courses: the CSV's rows (dicts)."""
    by_raw = {course_key.raw_key(c): c for c in sorted(records) if course_key.raw_key(c)}
    keyer = course_key.Keyer(set(by_raw), {course_key.raw_key(c["course"]) for c in courses})
    by_key: dict[str, str] = {}
    for rk, code in sorted(by_raw.items()):
        by_key.setdefault(keyer.key(rk), code)
    rows, repeats, unmatched, no_slo, no_hours, hit = [], [], [], [], [], set()
    for c in courses:
        printed = c["course"]
        key = keyer.key(course_key.raw_key(printed))
        rec = by_key.get(key)
        slos = c["slos_joined"].split(" | ") if c["slos_joined"] else []
        if len(slos) != int(c["slo_count"]):
            raise SystemExit("%s: the joined items do not match slo_count" % printed)
        if c["objectives_joined"] or int(c["objective_count"]):
            raise SystemExit("%s: the hand-over prints no objectives, and this row holds some" % printed)
        flags = [FLAG]
        if NO_HOURS_NOTE in c["notes"].split(";"):
            flags.append(NO_HOURS)
            no_hours.append(printed)
        row = {"code": rec or printed, "code_printed": printed, "course_key": key, "title": c["title"],
               "units": c["units_min"] or None, "units_max": c["units_max"] or None,
               "effective_start": c["effective_start"] or None, "pdf_page": int(c["pdf_page"]),
               "report": REPORT, "status": 200, "source_kind": SOURCE_KIND,
               "heading": HEADING if slos else None, "lead": None, "outcomes": slos,
               "shape": "list" if len(slos) > 1 else ("paragraph" if slos else "none"),
               "fingerprint": fingerprint(slos) if slos else None, "maps_to": None,
               "objectives": [], "objectives_heading": None, "objectives_lead": None, "objectives_fingerprint": None,
               "match": "code" if rec else "none", "confidence": min(CONFIDENCE, int(c["confidence"])),
               "flags": flags, "why_none": None}
        if rec:
            row.update(named_by=[SLUG], college=COLLEGE)
            hit.add(key)
        else:
            row.update(named_by=[], college=COLLEGE, college_from_file=True)
            unmatched.append(printed)
        if not slos:
            no_slo.append(printed)
        if len(set(slos)) < len(slos):
            repeats.append({"course_code": printed, "items": len(slos), "distinct": len(set(slos))})
        rows.append(row)
    left = sorted(k for k in by_key if k not in hit)
    have = {subject_of(course_key.raw_key(c["course"])) for c in courses}
    missing: dict[str, int] = {}
    for k in left:
        s = subject_of(k)
        if s and s not in have:
            missing[s] = missing.get(s, 0) + 1
    with_slos = [r for r in rows if r["outcomes"]]
    facts = {"courses": len(rows), "slo_courses": len(with_slos),
             "slo_items": sum(len(r["outcomes"]) for r in rows),
             "in_program_records": sum(1 for r in with_slos if r["named_by"]),
             "not_in_program_records": sum(1 for r in with_slos if not r["named_by"]),
             "record_courses": len(by_key), "outline_prints_no_slos": no_slo, NO_HOURS: no_hours,
             "repeated_slo_kept_as_printed": repeats,
             "record_courses_not_in_handover": left,
             "record_subjects_not_in_handover": dict(sorted(missing.items())),
             "handover_courses_not_in_program_records": unmatched}
    return rows, facts


def load_inputs(root: str) -> tuple[list[dict], set[str]]:
    raw = open(os.path.join(root, SOURCE), "rb").read()   # .gitattributes keeps its CRLF bytes (-text)
    sha = hashlib.sha256(raw).hexdigest()
    if sha != SOURCE_SHA256:
        raise SystemExit("%s: sha256 %s, expected %s; the file stays as handed over" % (SOURCE, sha, SOURCE_SHA256))
    courses = list(csv.DictReader(io.StringIO(raw.decode("utf-8"), newline="")))
    if len(courses) != SOURCE_COURSES or len({c["course"] for c in courses}) != SOURCE_COURSES:
        raise SystemExit("%s: %d rows, expected %d distinct courses" % (SOURCE, len(courses), SOURCE_COURSES))
    if {c["college"] for c in courses} != {COLLEGE} or {c["source"] for c in courses} != {FLAG}:
        raise SystemExit("%s: a row names another college or source" % SOURCE)
    return courses, record_codes(root)


def build(root: str, run: str, at: str) -> dict[str, str]:
    """{repo path: file text} for the read and the conversion receipt."""
    courses, records = load_inputs(root)
    rows, facts = convert(courses, records)
    source = {"file": SOURCE, "sha256": SOURCE_SHA256, "courses": SOURCE_COURSES, "parser": PARSER,
              "converter": "kb/_hartnell_handover_convert.py",
              "provenance": "Sam's download of Hartnell's Course Outlines of Record, AY 2026-27 (PDF, 288 pages); "
                            "parsed by COBIx; committed by #5254"}
    head = {"run": run, "road": "handover", "host": "handover:sam", "system": "handover",
            "source_kind": SOURCE_KIND, "slugs": SLUG, "collects": ["slo"],
            "ruling": "Sam's hand-over (#5254); a hand-over loads insert-only, as #4447 and #4452 did",
            "confidence": CONFIDENCE, "flag": FLAG, "source": source,
            "rows_recall": "bypassed (Sam, 2026-11-28, r-slo-gates-to-bars-restart-nightly-sam-2026-11-28)",
            "part": 1, "of": 1, "slice": len(rows), "at": at, "complete": True,
            "summary": {"read": len(rows), "with_slos": facts["slo_courses"], "with_objectives": 0,
                        "slo_items": facts["slo_items"], "objective_items": 0,
                        "in_program_records": facts["in_program_records"],
                        "not_in_program_records": facts["not_in_program_records"]}}
    read = "kb/course_outcomes/%s/read_%s_p1of1.json" % (HOST, run)
    receipt = {
        "what": "Hartnell's AY 2026-27 outline hand-over converted to a course_outcomes read, kind slo (#5254); the load "
                "files its own receipt (kb/receipts/course_outcomes_%s_<load run>.json) with every inserted id" % HOST,
        "source": source, "read_run": run, "at": at, "college": COLLEGE, "reads": [read],
        "expect": {"slo_rows": "before + %d" % facts["slo_courses"], "slo_items": "before + %d" % facts["slo_items"],
                   "objective_rows": "unchanged", "updates": 0, "deletes": 0},
        "counts": {k: (len(v) if isinstance(v, (list, dict)) else v) for k, v in facts.items()},
        "flags": {"every_row": [FLAG], NO_HOURS: len(facts[NO_HOURS]),
                  "not_in_program_records": "%d, added by the loader" % facts["not_in_program_records"]},
        **{k: v for k, v in facts.items() if isinstance(v, (list, dict))},
        "undo": "delete from public.course_outcomes where college='%s' and read_run = '%s' and '%s' = any(flags);"
                % (COLLEGE, run, FLAG),
    }
    return {read: json.dumps({**head, "rows": rows}, ensure_ascii=False, indent=1) + "\n",
            "kb/receipts/course_outcomes_%s_convert_%s.json" % (HOST, run):
            json.dumps(receipt, ensure_ascii=False, indent=1) + "\n"}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--run", required=True, help="the read run, 14 digits (UTC YYYYMMDDHHMMSS of the conversion)")
    ap.add_argument("--at", required=True, help="the read's UTC time, ISO 8601")
    ap.add_argument("--root", default=ROOT)
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    if not re.fullmatch(r"\d{14}", a.run):
        raise SystemExit("--run must be 14 digits")
    files = build(a.root, a.run, a.at)
    if a.check:
        bad = [p for p, text in files.items()
               if not os.path.exists(os.path.join(a.root, p)) or open(os.path.join(a.root, p)).read() != text]
        print("hartnell hand-over read: %s" % ("stale: " + ", ".join(bad) if bad else "current"))
        return 1 if bad else 0
    for p, text in files.items():
        with open(os.path.join(a.root, p), "w") as f:
            f.write(text)
        print("wrote %s (%d bytes)" % (p, len(text.encode())))
    return 0


if __name__ == "__main__":
    sys.exit(main())
