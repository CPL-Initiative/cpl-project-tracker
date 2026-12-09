#!/usr/bin/env python3
"""Monterey Peninsula College's COR library hand-over into a course_outcomes read, SLOs and objectives (S786, #4452).

COBIx's load note on #4452, for Sky, nothing needed from Sam: Sam downloaded MPC's public COR Library from Google Drive
on 2026-12-09 (7:23 AM PT); the Courses bot kept the Active folders and parsed the newest outline per course into
mpc_cor.csv, and Sam's copy of the CSV and its parser went to branch claude/mpc-cor-handover (727b7a04). This script
writes the hand-entered read the loader takes, kb/course_outcomes/monterey_peninsula_handover/read_<run>_p1of1.json,
and the conversion receipt kb/receipts/course_outcomes_monterey_peninsula_handover_convert_<run>.json.
kb/_course_outcomes_load.py --host monterey_peninsula_handover then posts the rows insert-only and files its own
receipt with every inserted id.

THE COMMITTED CSV. kb/course_outcomes/monterey_peninsula_handover/mpc_cor.csv is Sam's file with one column dropped:
superseded_files, the superseded outlines' file names, one of which carries a person's first name (the note's
section 5); superseded_count keeps the number. SOURCE_SHA256 is the hand-over's bytes; COMMITTED_SHA256 the file
committed here. No other field is changed, and no outline text (whose Originator field names faculty) is committed.

THE RULES (#4452's ask, all decided):
- One row per course; SLOs and objectives load where the course has them, as printed, in order. A repeated item is
  kept and listed. The parser's one fix, applied here to the CSV the same way (the outline text is not in the repo):
  a leading U+F0B7 (a private-use bullet from CurricUNET outlines) and the space after it are stripped from an SLO.
- Confidence 85 by default; a row's own lower score stands (70); a row at 90 loads at 85. Flag
  source_handover_sam_mpc_drive_cor on every row; outline_effective_fall_2021_or_older on an outline effective Fall
  2021 or earlier (REAL 53's term is read from its file name, its field being empty), the term kept on the row;
  filename_says_removed on EMMS 270R, flagged and loaded.
- ENGL 2 (its only file is a screen print, no units, SLOs or objectives) and POLS 90 (a Spring 2005 outline, one SLO,
  no objectives) are held: filed with why_none, so the loader counts and prints them as skips.
- BUSI 120A, BUSI 70, LNSK 331F, MEDA 105 and THEA 40A keep their SLOs only in an older, superseded file. Sam's Dec 8
  newest-outline rule settles them: the newest outline's objectives load and the older file's SLOs do not. With
  CSIS 178A, ENGL 18 and THEA 57 (no SLOs in any file), the receipt lists them as newest_outline_prints_no_slos, and
  the hunt row "SLOs for the current outline" (kb/reference/area_hunt_seeds.json) looks for a current outline's SLOs.
  The five rows' note in the committed read still says "pending decision": the read is frozen (it loaded as read
  20261209163629, and --check rebuilds it byte for byte), the loader does not load the note, and NOTE_OLDER_FILE keeps
  the text the read holds.
- Match on kb/course_key.py's key, keeping decimal points (ATHL 20.1 and ATHL 20.10 are two courses). A matched course
  carries named_by [monterey_peninsula]; an unmatched one carries college_from_file, so the loader adds
  not_in_program_records. Unmatched courses on both sides are listed in the receipt, never guessed.

Usage: python3 kb/_mpc_handover_convert.py --run 20261209HHMMSS --at 2026-12-09THH:MM:SSZ [--check]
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

HOST = "monterey_peninsula_handover"
SLUG = "monterey_peninsula"
COLLEGE = "Monterey Peninsula College"
SOURCE = "kb/course_outcomes/%s/mpc_cor.csv" % HOST
PARSER = "kb/course_outcomes/%s/parse_mpc_cor.py" % HOST
SOURCE_SHA256 = "121db7a015c29d09acf6a7a28b9c537e55156dad26620563b3ea70eb7ad700bb"      # mpc_cor.csv on claude/mpc-cor-handover (727b7a04), as handed over
COMMITTED_SHA256 = "183a949eb3774a7d74cfd30538e2c09990b55836f821d9b7e5b4beed26f6b68e"  # the same file with superseded_files dropped
DROPPED_COLUMNS = ("superseded_files",)
SOURCE_COURSES = 1236
FLAG = "source_handover_sam_mpc_drive_cor"
STALE = "outline_effective_fall_2021_or_older"
REMOVED = "filename_says_removed"
CONFIDENCE = 85
SOURCE_KIND = "course_outline"
# The issue is the hand-over's public record, so it stands as each row's source_url.
REPORT = "https://github.com/CPL-Initiative/cpl-project-tracker/issues/4452"
RULING = ("COBIx's load note on #4452 and its 2026-12-09 15:46Z comment (nothing needed from Sam); files on "
          "claude/mpc-cor-handover at 727b7a0473aee2cc2b7cbd130fa581e90056744b")
HELD = {"ENGL 2": "held (#4452): its only file is a screen print of a CurricUNET search page named WRONG; no units, "
                  "SLOs or objectives",
        "POLS 90": "held (#4452): a Spring 2005 outline with one SLO and no objectives or description, confidence 55"}
REMOVED_COURSES = {"EMMS 270R"}
SLO_IN_OLDER_FILE = ("BUSI 120A", "BUSI 70", "LNSK 331F", "MEDA 105", "THEA 40A")
# The receipt's name for the eight courses whose newest outline prints no SLOs (settled by Sam's Dec 8 rule; COBIx on
# #4459 and #4461). It replaced slos_only_in_older_file_pending, which read as an open hold.
NO_SLOS_KEY = "newest_outline_prints_no_slos"
# Frozen with the committed read (see the docstring): the row note is metadata the loader does not load.
NOTE_OLDER_FILE = ("pending decision (#4452): SLOs only in an older, superseded outline; the newer outline's "
                   "objectives load, the older SLOs do not")
LEAD_BULLET = re.compile(r"^\s*")
TERM = re.compile(r"(Winter|Spring|Summer|Fall)\s+(\d{4})", re.I)
FILE_TERM = re.compile(r"Eff\.?\s*(Winter|Spring|Summer|Fall)\s*(\d{4})", re.I)
SEASON = {"winter": 0, "spring": 1, "summer": 2, "fall": 3}
RECORDS = os.path.join("kb", "program_requirements_college", SLUG, "records")
CODE_FIELD = re.compile(r'"(?:code|course_code|course)"\s*:\s*"([^"]+)"')


def fingerprint(items: list[str]) -> str:
    """The loader's fingerprint (kb/_course_outcomes_load.py)."""
    return hashlib.md5(json.dumps(items, ensure_ascii=False).encode()).hexdigest()


def as_handed_over(raw: bytes) -> bytes:
    """The CSV's bytes with the CRLF line ends it was handed over with. The file holds no other line break;
    .gitattributes (`* text=auto`, Sam's ruling 7) stores it with LF, and a checkout gives LF or CRLF by platform."""
    return raw.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")


def drop_columns(text: str) -> str:
    """The hand-over CSV with DROPPED_COLUMNS removed, written the way Python's csv module wrote it (CRLF)."""
    rows = list(csv.reader(io.StringIO(text, newline="")))
    keep = [i for i, c in enumerate(rows[0]) if c not in DROPPED_COLUMNS]
    out = io.StringIO()
    w = csv.writer(out)
    for r in rows:
        w.writerow([r[i] for i in keep])
    return out.getvalue()


def items_of(joined: str, slo: bool = False) -> list[str]:
    """The parser's ' | '-joined items, as printed; an SLO loses a leading U+F0B7 bullet (the parser's fix)."""
    items = joined.split(" | ") if joined else []
    return [LEAD_BULLET.sub("", x) for x in items] if slo else items


def term_of(row: dict) -> tuple[str | None, str | None]:
    """(effective term, where it was read): the outline's field, else the kept file's name (REAL 53)."""
    m = TERM.search(row.get("effective_term") or "")
    if m:
        return "%s %s" % (m.group(1).title(), m.group(2)), "outline"
    m = FILE_TERM.search(row.get("kept_file") or "")
    if m:
        return "%s %s" % (m.group(1).title(), m.group(2)), "file_name"
    return None, None


def stale(term: str | None) -> bool:
    m = TERM.search(term or "")
    return bool(m) and (int(m.group(2)), SEASON[m.group(1).lower()]) <= (2021, SEASON["fall"])


def record_codes(root: str) -> set[str]:
    """Every course code MPC's loaded program records name (the regex kb/_simple_syllabus_read.py reads them by)."""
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
    rows, held, stale_rows, repeats, unmatched, bullets, no_slo = [], [], [], [], [], 0, []
    mid_bullet, hit = [], set()
    for c in courses:
        printed = c["course"]
        key = keyer.key(course_key.raw_key(printed))
        rec = by_key.get(key)
        raw_slos = items_of(c["slos_joined"])
        slos = items_of(c["slos_joined"], slo=True)
        objs = items_of(c["objectives_joined"])
        if len(slos) != int(c["slo_count"] or 0) or len(objs) != int(c["objective_count"] or 0):
            raise SystemExit("%s: the joined items do not match slo_count/objective_count" % printed)
        bullets += sum(1 for a, b in zip(raw_slos, slos) if a != b)
        mid_bullet += [printed for x in slos if "" in x]
        term, term_from = term_of(c)
        own = int(c["confidence"])
        flags = [FLAG]
        if stale(term):
            flags.append(STALE)
            stale_rows.append(printed)
        if printed in REMOVED_COURSES:
            flags.append(REMOVED)
        row = {"code": rec or printed, "code_printed": printed, "course_key": key, "title": c["title"] or None,
               "effective_term": term, "effective_term_from": term_from, "credit_status": c["credit_status"] or None,
               "kept_format": c["kept_format"] or None, "parse_confidence": own,
               "report": REPORT, "status": 200, "source_kind": SOURCE_KIND,
               "heading": "Student Learning Outcomes" if slos else None, "lead": None, "outcomes": slos,
               "shape": "list" if len(slos) > 1 else ("paragraph" if slos else "none"),
               "fingerprint": fingerprint(slos) if slos else None, "maps_to": None,
               "objectives": objs, "objectives_heading": "Course Objectives" if objs else None,
               "objectives_lead": None, "objectives_fingerprint": fingerprint(objs) if objs else None,
               "match": "code" if rec else "none", "confidence": min(CONFIDENCE, own), "flags": flags,
               "why_none": HELD.get(printed)}
        if rec:
            row.update(named_by=[SLUG], college=COLLEGE)
            hit.add(key)
        else:
            row.update(named_by=[], college=COLLEGE, college_from_file=True)
            unmatched.append(printed)
        if printed in HELD:
            held.append({"course_code": printed, "why": HELD[printed]})
        if printed in SLO_IN_OLDER_FILE:
            row["note"] = NOTE_OLDER_FILE
        elif not slos and printed not in HELD:
            no_slo.append(printed)
        for kind, items in (("slo", slos), ("objective", objs)):
            if len(set(items)) < len(items):
                repeats.append({"course_code": printed, "kind": kind, "items": len(items),
                                "distinct": len(set(items))})
        rows.append(row)
    live = [r for r in rows if not r["why_none"]]
    facts = {"courses": len(rows), "held": held, "load_courses": len(live),
             "slo_courses": sum(1 for r in live if r["outcomes"]), "slo_items": sum(len(r["outcomes"]) for r in live),
             "objective_courses": sum(1 for r in live if r["objectives"]),
             "objective_items": sum(len(r["objectives"]) for r in live),
             "confidence": {str(k): sum(1 for r in live if r["confidence"] == k)
                            for k in sorted({r["confidence"] for r in live})},
             "in_program_records": sum(1 for r in live if r["named_by"]),
             "not_in_program_records": sum(1 for r in live if not r["named_by"]),
             "leading_bullets_stripped": bullets, "bullet_inside_an_item_kept": sorted(set(mid_bullet)),
             STALE: stale_rows, REMOVED: sorted(REMOVED_COURSES),
             NO_SLOS_KEY: sorted(set(SLO_IN_OLDER_FILE) | set(no_slo)),
             "no_slos_in_any_file": [c for c in no_slo if c not in SLO_IN_OLDER_FILE],
             "repeated_items_kept_as_printed": repeats, "record_codes": len(records),
             "record_codes_unmatched": sorted(c for c in records
                                              if keyer.key(course_key.raw_key(c)) not in hit),
             "handover_courses_not_in_program_records": unmatched}
    return rows, facts


def load_inputs(root: str) -> tuple[list[dict], set[str]]:
    raw = as_handed_over(open(os.path.join(root, SOURCE), "rb").read())
    sha = hashlib.sha256(raw).hexdigest()
    if sha != COMMITTED_SHA256:
        raise SystemExit("%s: sha256 %s, expected %s; the file stays as handed over, superseded_files dropped"
                         % (SOURCE, sha, COMMITTED_SHA256))
    courses = list(csv.DictReader(io.StringIO(raw.decode("utf-8"), newline="")))
    if len(courses) != SOURCE_COURSES or len({c["course"] for c in courses}) != SOURCE_COURSES:
        raise SystemExit("%s: %d rows, expected %d distinct courses" % (SOURCE, len(courses), SOURCE_COURSES))
    if any(col in courses[0] for col in DROPPED_COLUMNS):
        raise SystemExit("%s still carries %s" % (SOURCE, DROPPED_COLUMNS))
    return courses, record_codes(root)


def build(root: str, run: str, at: str) -> dict[str, str]:
    """{repo path: file text} for the read and the conversion receipt."""
    courses, records = load_inputs(root)
    rows, facts = convert(courses, records)
    source = {"file": SOURCE, "sha256_handed_over": SOURCE_SHA256, "sha256_committed": COMMITTED_SHA256,
              "dropped_columns": list(DROPPED_COLUMNS), "courses": SOURCE_COURSES, "parser": PARSER,
              "converter": "kb/_mpc_handover_convert.py",
              "provenance": "Sam's download of MPC's public COR Library from Google Drive, 2026-12-09 7:23 AM PT; "
                            "parsed by the Courses bot; uploaded to claude/mpc-cor-handover (#4452)"}
    head = {"run": run, "road": "handover", "host": "handover:sam", "system": "handover",
            "source_kind": SOURCE_KIND, "slugs": SLUG, "collects": ["slo", "objective"], "ruling": RULING,
            "confidence": CONFIDENCE, "flag": FLAG, "source": source, "rows_recall":
            "bypassed (Sam, 2026-11-28, r-slo-gates-to-bars-restart-nightly-sam-2026-11-28)",
            "part": 1, "of": 1, "slice": len(rows), "at": at, "complete": True,
            "summary": {k: facts[k] for k in ("load_courses", "slo_courses", "slo_items", "objective_courses",
                                                "objective_items", "in_program_records", "not_in_program_records")}
            | {"held": len(facts["held"])}}
    out = {"kb/course_outcomes/%s/read_%s_p1of1.json" % (HOST, run):
           json.dumps({**head, "rows": rows}, ensure_ascii=False, indent=1) + "\n"}
    receipt = {
        "what": "MPC's COR library hand-over converted to a course_outcomes read, SLOs and objectives (#4452); the "
                "load files its own receipt (kb/receipts/course_outcomes_%s_<load run>.json) with every inserted id"
                % HOST,
        "source": source, "read_run": run, "at": at, "college": COLLEGE, "reads": sorted(out),
        "expect": {"slo_rows": "before + %d" % facts["slo_courses"], "slo_items": "before + %d" % facts["slo_items"],
                   "objective_rows": "before + %d" % facts["objective_courses"],
                   "objective_items": "before + %d" % facts["objective_items"], "updates": 0, "deletes": 0},
        "counts": {k: (len(v) if isinstance(v, list) else v) for k, v in facts.items()},
        "flags": {"every_row": [FLAG], STALE: len(facts[STALE]), REMOVED: facts[REMOVED],
                  "not_in_program_records": "%d, added by the loader" % facts["not_in_program_records"]},
        **{k: facts[k] for k in ("held", NO_SLOS_KEY, "no_slos_in_any_file",
                                 "repeated_items_kept_as_printed", "bullet_inside_an_item_kept",
                                 "record_codes_unmatched", "handover_courses_not_in_program_records", STALE)},
        "undo": "delete from public.course_outcomes where college='%s' and read_run = '%s' and '%s' = any(flags);"
                % (COLLEGE, run, FLAG),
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
        print("mpc hand-over read: %s" % ("stale: " + ", ".join(bad) if bad else "current"))
        return 1 if bad else 0
    for p, text in files.items():
        os.makedirs(os.path.dirname(os.path.join(a.root, p)), exist_ok=True)
        with open(os.path.join(a.root, p), "w") as f:
            f.write(text)
        print("wrote %s (%d bytes)" % (p, len(text.encode())))
    return 0


if __name__ == "__main__":
    sys.exit(main())
