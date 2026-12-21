#!/usr/bin/env python3
"""parse_hartnell_cor.py - parse Hartnell College's "Course Outlines of Record, AY 2026-27" PDF into a hand-over CSV.

Input : the PDF Sam downloaded (hartnell AY 2026-27 Course Outline of Record (1).pdf): 288 pages, 579 active course
        outlines, effective-date view 2026-08-24, source "Curriculum Management course records".
Work  : pdftotext -layout (poppler-utils) turns the PDF into page text; each page is read line by line.
Output: hartnell_cor.csv, one row per course outline, and hartnell_cor_summary.json (counts for the hand-over note).

WHAT THE PDF PRINTS, per outline:
    CODE — Title                      (the code is printed without a space, e.g. AAT100, BUS150.15, ENGLC1000E)
    [Subject: XXX]                    (only in the combined sections COM/COMM, ECO/ECON, ENG/ENGL, GEG/GEL, HIS/HIST,
                                       POL/POLS, PSY/PSYC; it names the subject of a Common Course Numbering code)
    Status: Active
    Effective Start: YYYY-MM-DD       (absent on the 7 ESL legacy-prefix outlines)
    [Effective End: None]
    Credits: Credit Hours: N[-M]; ... (absent on the 7 ESL legacy-prefix outlines)
    Description ...                   (NOT kept)
    Instructional Methods ...         (NOT kept)
    Learning Outcomes
        •  one outcome per bullet, wrapped lines indented further
    Requisites ...                    (NOT kept)

WHAT THE CSV KEEPS. Course code, subject, number, title, units, effective dates, the PDF page, and the learning
outcomes (Hartnell's SLOs) as printed, in order, joined with " | " as in MPC's mpc_cor.csv. The description,
instructional methods and requisites are outline prose and are not written. The PDF prints no Course Objectives
section, so objective_count is 0 and objectives_joined is empty on every row. The PDF names no faculty.

CODES. course is the code as printed. subject is the outline's own "Subject:" line when it prints one, else the
code's leading letters; number is the rest of the code. So COMMC1000 is subject COMM, number C1000, and its key
(subject + number, spaces removed) equals the printed code, as does every other row's.

Usage:
    python3 parse_hartnell_cor.py HARTNELL.pdf [OUT_DIR]
    python3 parse_hartnell_cor.py --text hartnell_layout.txt [OUT_DIR]   # already extracted with pdftotext -layout
"""
from __future__ import annotations

import csv
import hashlib
import json
import os
import re
import subprocess
import sys

COLLEGE = "Hartnell College"
SOURCE = "source_handover_sam_hartnell_cor_2026_27"
CONFIDENCE = 85
EXPECTED_COURSES = 579

COLUMNS = [
    "college", "course", "subject", "number", "title", "units_min", "units_max",
    "effective_start", "effective_end", "pdf_page", "slo_count", "objective_count",
    "slos_joined", "objectives_joined", "source", "confidence", "notes",
]

SECTIONS = ("Description", "Instructional Methods", "Learning Outcomes", "Requisites")
HEADER = re.compile(r"^(\S+) — (.+?)\s*$")
CODE = re.compile(r"^([A-Z]+)(\d.*)$")
FOOTER = re.compile(r"^Hartnell College \| Course Outlines of Record")
PART_HEAD = re.compile(r"^Active Course Outlines — ")
PART_INFO = re.compile(r"^Subjects?: .*Effective-date view")
NONE_LOS = "None listed in the returned record."
JOIN = " | "


def extract(pdf: str) -> str:
    return subprocess.run(["pdftotext", "-layout", pdf, "-"], check=True, capture_output=True).stdout.decode("utf-8")


def units_of(credits: str | None) -> tuple[str, str]:
    if not credits:
        return "", ""
    m = re.search(r"Credit Hours:\s*(\d+(?:\.\d+)?)(?:\s*[–-]\s*(\d+(?:\.\d+)?))?", credits)
    if not m:
        return "", ""
    lo = m.group(1)
    hi = m.group(2) or lo
    return lo, hi


def parse(text: str) -> list[dict]:
    pages = text.split("\f")
    courses: list[dict] = []
    cur = None
    sec = None
    for pno, page in enumerate(pages, 1):
        lines = page.split("\n")
        for i, line in enumerate(lines):
            s = line.strip()
            if not s or FOOTER.match(s) or PART_HEAD.match(s) or PART_INFO.match(s):
                continue
            m = HEADER.match(line) if line == line.lstrip() else None
            if m:
                j = i + 1
                while j < len(lines) and not lines[j].strip():
                    j += 1
                nxt = lines[j].strip() if j < len(lines) else ""
                if nxt.startswith("Status:") or nxt.startswith("Subject:"):
                    cur = {"code": m.group(1), "title": m.group(2), "page": pno, "meta": [], "los": [], "subject_line": None}
                    courses.append(cur)
                    sec = "meta"
                    continue
            if cur is None:
                continue
            if line == line.lstrip() and s in SECTIONS:
                sec = s
                continue
            if sec == "meta":
                if s.startswith("Subject:"):
                    cur["subject_line"] = s.split(":", 1)[1].strip()
                cur["meta"].append(s)
                continue
            if sec == "Learning Outcomes":
                cur["los"].append(line)
    out = []
    for c in courses:
        items: list[list[str]] = []
        none_listed = False
        for line in c["los"]:
            s = line.strip()
            if s == NONE_LOS:
                none_listed = True
                continue
            if s.startswith("•"):
                items.append([re.sub(r"^•\s*", "", s)])
            elif items:
                if items[-1][-1].endswith("-"):
                    items[-1][-1] += s  # a word hyphenated across a line break (ETH3 "lived-experiences")
                else:
                    items[-1].append(s)
            else:
                raise SystemExit("%s: learning-outcome text before any bullet: %r" % (c["code"], s))
        slos = [" ".join(parts) for parts in items]
        meta = c["meta"]
        field = lambda k: next((x.split(":", 1)[1].strip() for x in meta if x.startswith(k + ":")), None)
        umin, umax = units_of(field("Credits"))
        cm = CODE.match(c["code"])
        if not cm:
            raise SystemExit("unparsed course code %r" % c["code"])
        subject = c["subject_line"] or cm.group(1)
        number = c["code"][len(subject):] if c["code"].startswith(subject) else cm.group(2)
        notes = []
        if none_listed:
            notes.append("learning_outcomes_none_listed_in_returned_record")
        if field("Credits") is None:
            notes.append("no_credit_hours_printed")
        if c["subject_line"] and c["subject_line"] != cm.group(1):
            notes.append("ccn_code_subject_from_outline_subject_line")
        end = field("Effective End")
        out.append({
            "college": COLLEGE,
            "course": c["code"],
            "subject": subject,
            "number": number,
            "title": c["title"],
            "units_min": umin,
            "units_max": umax,
            "effective_start": field("Effective Start") or "",
            "effective_end": "" if end in (None, "None") else end,
            "pdf_page": c["page"],
            "slo_count": len(slos),
            "objective_count": 0,
            "slos_joined": JOIN.join(slos),
            "objectives_joined": "",
            "source": SOURCE,
            "confidence": CONFIDENCE,
            "notes": ";".join(notes),
            "_slos": slos,
        })
    return out


def main(argv: list[str]) -> None:
    if len(argv) < 2:
        raise SystemExit(__doc__)
    if argv[1] == "--text":
        src = argv[2]
        text = open(src, encoding="utf-8").read()
        out_dir = argv[3] if len(argv) > 3 else os.path.dirname(os.path.abspath(__file__))
        sha = None
    else:
        src = argv[1]
        text = extract(src)
        out_dir = argv[2] if len(argv) > 2 else os.path.dirname(os.path.abspath(__file__))
        sha = hashlib.sha256(open(src, "rb").read()).hexdigest()
    rows = parse(text)
    os.makedirs(out_dir, exist_ok=True)
    csv_path = os.path.join(out_dir, "hartnell_cor.csv")
    with open(csv_path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=COLUMNS, extrasaction="ignore")
        w.writeheader()
        w.writerows(rows)
    codes = [r["course"] for r in rows]
    summary = {
        "input": os.path.basename(src),
        "input_sha256": sha,
        "courses": len(rows),
        "expected_courses": EXPECTED_COURSES,
        "courses_with_slos": sum(1 for r in rows if r["slo_count"]),
        "slo_items": sum(r["slo_count"] for r in rows),
        "courses_with_objectives": sum(1 for r in rows if r["objective_count"]),
        "objective_items": 0,
        "courses_without_slos": [r["course"] for r in rows if not r["slo_count"]],
        "duplicate_course_codes": sorted({c for c in codes if codes.count(c) > 1}),
        "courses_without_units": [r["course"] for r in rows if not r["units_min"]],
        "subjects": len({r["subject"] for r in rows}),
        "csv_sha256": hashlib.sha256(open(csv_path, "rb").read()).hexdigest(),
    }
    with open(os.path.join(out_dir, "hartnell_cor_summary.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=1, ensure_ascii=False)
        f.write("\n")
    print(json.dumps(summary, indent=1))
    if len(rows) != EXPECTED_COURSES:
        raise SystemExit("expected %d courses, parsed %d" % (EXPECTED_COURSES, len(rows)))


if __name__ == "__main__":
    main(sys.argv)
