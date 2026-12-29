#!/usr/bin/env python3
"""San Joaquin Delta College's 2026-27 Course Learning Outcomes book into a course_outcomes read, kind slo (S786, #4447).

COBIx's load note on #4447 (ask 1), for Sky, nothing needed from Sam: Sam handed over Delta's "Course Learning
Outcomes, 2026-2027" book on 2026-12-09 (6:44 AM PT); the Courses bot parsed it into delta_slo.csv, and Sam uploaded
the CSV and its parser to branch claude/delta-slo-handover (863dba0a). Both now sit, byte for byte, under
kb/course_outcomes/san_joaquin_delta_handover/. This script writes the hand-entered read the loader takes:
kb/course_outcomes/san_joaquin_delta_handover/read_<run>_p1of1.json, and the conversion receipt
kb/receipts/course_outcomes_san_joaquin_delta_handover_convert_<run>.json. kb/_course_outcomes_load.py
--host san_joaquin_delta_handover then posts the rows insert-only and files its own receipt with every inserted id.

THE RULES (the note's ask 1):
- One row per course; `outcomes` are the SLOs in slo_seq order, as printed (a repeated SLO is kept and listed; a
  literal "?" is the book's own and is kept; nothing is repaired by hand). No objectives.
- Kind slo, confidence 90, flag source_handover_sam_delta_clo_2026_27, college "San Joaquin Delta College".
- Match on kb/course_key.py's key (upper case, spaces and hyphens removed, leading zeros folded where unambiguous).
  A record code printed as a cross-listed pair ("FASHION /ID 18") names both sides. A matched course carries named_by
  [san_joaquin_delta] and the records' spelling; an unmatched one carries college_from_file, so the loader adds
  not_in_program_records. Unmatched courses on both sides are listed in the receipt, never guessed.

Usage: python3 kb/_delta_handover_convert.py --run 20261209HHMMSS --at 2026-12-09THH:MM:SSZ [--check]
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

HOST = "san_joaquin_delta_handover"
SLUG = "san_joaquin_delta"
COLLEGE = "San Joaquin Delta College"
SOURCE = "kb/course_outcomes/%s/delta_slo.csv" % HOST
PARSER = "kb/course_outcomes/%s/parse_delta_slo.py" % HOST
SOURCE_SHA256 = "fca0760d9dc5e9bb56fb22b14cb3357e25700cbc0c54a4e639f24c4dc6dca840"
SOURCE_ROWS = 3775
SOURCE_COURSES = 1469
FLAG = "source_handover_sam_delta_clo_2026_27"
CONFIDENCE = 90
# course_outcomes.source_kind admits course_outline, catalog and other; an SLO book is neither an outline nor the
# catalog. The issue is the hand-over's public record, so it stands as each row's source_url.
SOURCE_KIND = "other"
REPORT = "https://github.com/CPL-Initiative/cpl-project-tracker/issues/4447"
HEADING = "Course Learning Outcomes, 2026-2027"
RULING = ("COBIx's load note on #4447, ask 1 (2026-12-09, nothing needed from Sam); files on claude/delta-slo-handover "
          "at 863dba0abd46909666da572cdc3828fef7f3b6cf")
RECORDS = os.path.join("kb", "program_requirements_college", SLUG, "records")
CODE_FIELD = re.compile(r'"(?:code|course_code|course)"\s*:\s*"([^"]+)"')
CROSS = re.compile(r"^\s*([A-Z][A-Z &-]*?)\s*/\s*([A-Z][A-Z &-]*?)\s+(\S+)\s*$")


def fingerprint(items: list[str]) -> str:
    """The loader's fingerprint (kb/_course_outcomes_load.py)."""
    return hashlib.md5(json.dumps(items, ensure_ascii=False).encode()).hexdigest()


def sides(code: str) -> list[str]:
    """A record code as the courses it names: "FASHION /ID 18" names FASHION 18 and ID 18; any other code itself."""
    m = CROSS.match(code or "")
    if m:
        return ["%s %s" % (m.group(1).strip(), m.group(3)), "%s %s" % (m.group(2).strip(), m.group(3))]
    return [code]


def record_codes(root: str, day: str = "99999999") -> set[str]:
    """Every course code Delta's loaded program records name (the regex kb/_simple_syllabus_read.py reads them by). A record
    filed by hand after the read's day (YYYYMMDD) is left out: the read was loaded without it, so it stays as it was."""
    raw = set()
    for path in sorted(glob.glob(os.path.join(root, RECORDS, "*.json"))):
        filed = json.load(open(path)) or {}
        by_hand = re.search(r"\d{8}", (filed.get("hand_filed") or {}).get("batch") or "")
        if by_hand and by_hand.group() > day:
            continue
        text = json.dumps(filed.get("record") or {})
        raw |= set(CODE_FIELD.findall(text))
    return raw


def courses_of(text: str) -> list[dict]:
    """The CSV's rows grouped by course, in file order; SLOs in slo_seq order (a gap or a repeat stops the build)."""
    by: dict[tuple, dict] = {}
    for r in csv.DictReader(io.StringIO(text)):
        k = (r["subject"].strip(), r["number"].strip())
        c = by.setdefault(k, {"subject": k[0], "number": k[1], "title": r["title"].strip(), "slos": []})
        if r["title"].strip() != c["title"]:
            raise SystemExit("%s %s: two titles in the book" % k)
        c["slos"].append((int(r["slo_seq"]), r["slo_text"]))
    out = []
    for c in by.values():
        seqs = [s for s, _ in c["slos"]]
        if seqs != list(range(1, len(seqs) + 1)):
            raise SystemExit("%s %s: slo_seq %s is not 1..n" % (c["subject"], c["number"], seqs))
        out.append({**c, "slos": [t for _, t in c["slos"]]})
    return out


def convert(courses: list[dict], records: set[str]) -> tuple[list[dict], dict]:
    """(rows, receipt facts)."""
    by_raw: dict[str, str] = {}      # a record side's raw key -> the spelling the row takes
    pairs: dict[str, set] = {}       # a cross-listed side's raw key -> the pairs as printed
    for code in sorted(records):
        for side in sides(code):
            rk = course_key.raw_key(side)
            if rk:
                by_raw.setdefault(rk, side)
                if side != code:
                    pairs.setdefault(rk, set()).add(code)
    book_raw = {course_key.raw_key("%s%s" % (c["subject"], c["number"])) for c in courses}
    keyer = course_key.Keyer(set(by_raw), book_raw)
    by_key: dict[str, str] = {}
    for rk, code in sorted(by_raw.items()):
        by_key.setdefault(keyer.key(rk), code)
    rows, repeats, question, unmatched, crossed = [], [], [], [], []
    hit_keys = set()
    for c in courses:
        printed = "%s %s" % (c["subject"], c["number"])
        rk = course_key.raw_key(printed)
        key = keyer.key(rk)
        rec = by_key.get(key)
        items = list(c["slos"])
        row = {"code": rec or printed, "code_printed": printed, "course_key": key, "title": c["title"],
               "report": REPORT, "status": 200, "source_kind": SOURCE_KIND, "heading": HEADING, "lead": None,
               "outcomes": items, "shape": "list" if len(items) > 1 else "paragraph", "fingerprint": fingerprint(items),
               "maps_to": None, "objectives": [], "objectives_heading": None, "objectives_lead": None,
               "objectives_fingerprint": None, "match": "code" if rec else "none", "confidence": CONFIDENCE,
               "flags": [FLAG], "why_none": None}
        if rec:
            row.update(named_by=[SLUG], college=COLLEGE)
            hit_keys.add(key)
            listed = sorted({c for rk2, cs in pairs.items() if keyer.key(rk2) == key for c in cs})
            if listed:
                row["cross_listed_as"] = listed
                crossed += [{"course_code": printed, "record_code": c} for c in listed]
        else:
            row.update(named_by=[], college=COLLEGE, college_from_file=True)
            unmatched.append(printed)
        if len(set(items)) < len(items):
            repeats.append({"course_code": printed, "items": len(items), "distinct": len(set(items))})
        # The note's count: CSV rows whose SLO or title holds a literal "?" (26 rows in 16 courses).
        q = sum(1 for x in items if "?" in x or "?" in c["title"])
        if q:
            question.append({"course_code": printed, "rows_with_question_mark": q,
                             "in_title": "?" in c["title"]})
        rows.append(row)
    records_unmatched = sorted({code for code in records
                                if not any(keyer.key(course_key.raw_key(s)) in hit_keys for s in sides(code))})
    facts = {"source_rows": sum(len(c["slos"]) for c in courses), "courses": len(rows),
             "slo_items": sum(len(r["outcomes"]) for r in rows),
             "in_program_records": sum(1 for r in rows if r["named_by"]),
             "not_in_program_records": len(unmatched),
             "noncredit_9xxx": sum(1 for c in courses if re.fullmatch(r"9\d{3}[A-Z]*", c["number"])),
             "ccn": sum(1 for c in courses if re.fullmatch(r"C\d{4}[A-Z]*", c["number"])),
             "record_codes": len(records), "record_codes_unmatched": records_unmatched,
             "book_courses_not_in_program_records": unmatched, "cross_listed_resolved": crossed,
             "repeated_slo_kept_as_printed": repeats, "question_mark_kept_as_printed": question}
    return rows, facts


def as_handed_over(raw: bytes) -> bytes:
    """The CSV's bytes as Sam handed them over. The file ends every line with CRLF and holds no other line break;
    .gitattributes (`* text=auto`, Sam's ruling 7) stores it with LF, and a checkout gives LF or CRLF by platform. Back
    to CRLF, the bytes are the hand-over's, so SOURCE_SHA256 is the sha256 of the file on claude/delta-slo-handover."""
    return raw.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")


def load_inputs(root: str, day: str) -> tuple[list[dict], set[str]]:
    raw = as_handed_over(open(os.path.join(root, SOURCE), "rb").read())
    sha = hashlib.sha256(raw).hexdigest()
    if sha != SOURCE_SHA256:
        raise SystemExit("%s: sha256 %s, expected %s; the file stays as Sam handed it over" % (SOURCE, sha,
                                                                                             SOURCE_SHA256))
    courses = courses_of(raw.decode("utf-8"))
    n = sum(len(c["slos"]) for c in courses)
    if n != SOURCE_ROWS or len(courses) != SOURCE_COURSES:
        raise SystemExit("%s: %d rows for %d courses, expected %d for %d" % (SOURCE, n, len(courses), SOURCE_ROWS,
                                                                            SOURCE_COURSES))
    return courses, record_codes(root, day)


def build(root: str, run: str, at: str) -> dict[str, str]:
    """{repo path: file text} for the read and the conversion receipt."""
    courses, records = load_inputs(root, run[:8])
    rows, facts = convert(courses, records)
    source = {"file": SOURCE, "sha256": SOURCE_SHA256, "rows": SOURCE_ROWS, "courses": SOURCE_COURSES,
              "parser": PARSER, "converter": "kb/_delta_handover_convert.py",
              "provenance": "Sam's hand-over of Delta's Course Learning Outcomes 2026-2027 book, 2026-12-09 6:44 AM PT; "
                            "parsed by the Courses bot; uploaded by Sam to claude/delta-slo-handover (#4447)"}
    head = {"run": run, "road": "handover", "host": "handover:sam", "system": "handover",
            "source_kind": SOURCE_KIND, "slugs": SLUG, "collects": ["slo"], "ruling": RULING,
            "confidence": CONFIDENCE, "flag": FLAG, "source": source, "rows_recall":
            "bypassed (Sam, 2026-11-28, r-slo-gates-to-bars-restart-nightly-sam-2026-11-28)",
            "part": 1, "of": 1, "slice": len(rows), "at": at, "complete": True,
            "summary": {"read": len(rows), "with_slos": len(rows), "with_objectives": 0,
                        "slo_items": facts["slo_items"], "objective_items": 0,
                        "in_program_records": facts["in_program_records"],
                        "not_in_program_records": facts["not_in_program_records"]}}
    out = {"kb/course_outcomes/%s/read_%s_p1of1.json" % (HOST, run):
           json.dumps({**head, "rows": rows}, ensure_ascii=False, indent=1) + "\n"}
    receipt = {
        "what": "Delta's 2026-27 SLO book converted to a course_outcomes read, kind slo (#4447 ask 1); the load files "
                "its own receipt (kb/receipts/course_outcomes_%s_<load run>.json) with every inserted id" % HOST,
        "source": source, "read_run": run, "at": at, "college": COLLEGE, "reads": sorted(out),
        "expect": {"slo_rows": "before + %d" % facts["courses"], "slo_items": "before + %d" % facts["slo_items"],
                   "objective_rows": "unchanged", "updates": 0, "deletes": 0},
        "counts": {k: (len(v) if isinstance(v, list) else v) for k, v in facts.items()},
        "flags": {"every_row": [FLAG], "confidence": CONFIDENCE,
                  "not_in_program_records": "%d, added by the loader" % facts["not_in_program_records"]},
        "held": [], "skipped": [],
        **{k: facts[k] for k in ("record_codes_unmatched", "book_courses_not_in_program_records",
                                 "cross_listed_resolved", "repeated_slo_kept_as_printed",
                                 "question_mark_kept_as_printed")},
        "undo": "delete from public.course_outcomes where college='%s' and kind='slo' and read_run = '%s' "
                "and '%s' = any(flags);" % (COLLEGE, run, FLAG),
    }
    out["kb/receipts/course_outcomes_%s_convert_%s.json" % (HOST, run)] = \
        json.dumps(receipt, ensure_ascii=False, indent=1) + "\n"
    return out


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
        print("delta hand-over read: %s" % ("stale: " + ", ".join(bad) if bad else "current"))
        return 1 if bad else 0
    for p, text in files.items():
        os.makedirs(os.path.dirname(os.path.join(a.root, p)), exist_ok=True)
        with open(os.path.join(a.root, p), "w") as f:
            f.write(text)
        print("wrote %s (%d bytes)" % (p, len(text.encode())))
    return 0


if __name__ == "__main__":
    sys.exit(main())
