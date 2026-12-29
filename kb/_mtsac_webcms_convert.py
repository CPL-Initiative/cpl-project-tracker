#!/usr/bin/env python3
"""Mt. SAC's WebCMS outline extract into course_outcomes read files, kind objective (S765, 2026-12-02).

COBIx's load note, relayed by Sam on 2026-12-02 ("nothing needed from Sam"): Pedro's extract of Mt. San Antonio
College's 2,123 official course outlines (kb/reference/mtsac/MtSACOfficialCORs.json.gz: Pedro's file byte for byte
inside gzip, since the 6.7 MB JSON is over the repo size guard's 5 MB file limit; the sha256 below is the unzipped
bytes') loads
into public.course_outcomes as objectives, INSERT-only, through the normal read-file route. This script writes that
read: kb/course_outcomes/mtsac_webcms/read_<run>_p<i>of<n>.json, each part under the 4 MB intake cap, and the
conversion receipt kb/receipts/course_outcomes_mtsac_webcms_convert_<run>.json. kb/_course_outcomes_load.py
--host mtsac_webcms --kind objective then posts the rows.

THE RULES (the note, sections 3 and 6):
- One row per course. course_code is "<_Subject> <_CourseNumber>", each trimmed (ten numbers carry a trailing space),
  spelled as the live SLO rows spell it ("AD 10", "HIST C1001").
- report (source_url) is the file's _SLOLink with the "#slo_course_results" fragment cut and the rest trimmed, which
  is the live SLO rows' source_url, so the SLO fetch's kind='slo' rows sit beside these under the same key.
- A blank _Subject takes the subject COCI files for the control number (BLANK_SUBJECTS; the report is rebuilt from the
  derived code). An outline with no COCI match is never guessed: it is filed with why_none, a counted skip, and its
  hunt row goes on the Commons Priority List.
- An OutlineID listed twice (two CB00s, identical text) is one row; the receipt names both control numbers. A course
  key with two outlines loads the newest ApprovedDate; the receipt names the older outline as held.
- Items: CourseObjectives split on " | "; style blocks and HTML tags stripped, entities decoded, whitespace collapsed;
  an item with no letter dropped (the loader's LETTER rule); an item repeated within an outline, compared without
  case, kept once (its first spelling).
- Every row carries confidence 50 and the flag objectives_mixed_with_topics_and_assignments (the field is a union of
  objectives, topics and assignments; Sam's Dec 1 rule: load now, flag, delete in a batch later if needed);
  control_number_not_in_snapshot where the CB00 is in neither COCI's program course file nor the Fall 2025 CB file;
  renamed_code where a live SLO row of Mt. SAC sits under another code those files give the same control number. The
  loader adds not_in_program_records where no loaded program record names the course.

Usage: python3 kb/_mtsac_webcms_convert.py --run 20261202HHMMSS --at 2026-12-02THH:MM:SSZ [--check]
--check rebuilds in memory and fails when the committed read or receipt differs.
"""
from __future__ import annotations

import argparse
import csv
import glob
import gzip
import hashlib
import html
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SOURCE = "kb/reference/mtsac/MtSACOfficialCORs.json.gz"   # gzip -n of the file; SOURCE_SHA256 is the unzipped bytes
SOURCE_SHA256 = "71810d03f9aa668a9988cfe6c48ad0ef89fb86d40ce9b594d6620083b506f8c5"
SOURCE_RECORDS = 2123
HOST = "mtsac_webcms"
SLUG = "mt_san_antonio"
COLLEGE = "Mt. San Antonio College"
# The SLO read whose rows were live when this read was converted (2026-12-02). A later SLO read never changes this one:
# its renamed_code flags say what was live then, and --check rebuilds the committed file from the same inputs.
SLO_READS = "kb/course_outcomes/mtsac/read_44710704435_p*of5.json"
COCI_FILE = "kb/reference/coci_program_course_file.csv.gz"
CB_FILE = "kb/reference/cb_course_basic_fall2025.csv"
PART_CAP = 3_500_000  # bytes; the intake cap is 4 MB
SLO_BASE = "https://www.mtsac.edu/slo/index.html?course="
FRAGMENT = "#slo_course_results"
CONFIDENCE = 50
MIXED = "objectives_mixed_with_topics_and_assignments"
NOT_IN_SNAPSHOT = "control_number_not_in_snapshot"
RENAMED = "renamed_code"
# Two outlines carry a blank _Subject; COCI's program course file names the course for each control number
# (CrsId FIREWF103 and FSH21's VOC). Outline 42543 (CCC000606893) has no COCI match and is not guessed.
BLANK_SUBJECTS = {37814: "FIRE", 42863: "VOC"}
NO_SUBJECT_WHY = ("Subject missing in the WebCMS extract; no COCI match for %s in program courses or the CB file; "
                  "cannot key a course_code (hunt row on the Commons Priority List, Collect)")

LETTER = re.compile(r"[^\W\d_]")
STYLE = re.compile(r"<style\b.*?</style\s*>", re.S | re.I)
TAG = re.compile(r"<[^>]*>")
SPACE = re.compile(r"\s+")


def fingerprint(items: list[str]) -> str:
    """The loader's fingerprint (kb/_course_outcomes_load.py), so the filed objectives check against it."""
    return hashlib.md5(json.dumps(items, ensure_ascii=False).encode()).hexdigest()


def clean_item(raw: str) -> str:
    text = STYLE.sub(" ", raw or "")
    text = html.unescape(TAG.sub(" ", text))
    return SPACE.sub(" ", text).strip()


def items_of(text: str) -> list[str]:
    """CourseObjectives as items: split on " | ", cleaned, letterless items dropped, repeats (without case) kept once."""
    out, seen = [], set()
    for raw in (text or "").split(" | "):
        item = clean_item(raw)
        if not LETTER.search(item):
            continue
        key = item.casefold()
        if key in seen:
            continue
        seen.add(key)
        out.append(item)
    return out


def report_of(link: str, code: str, derived: bool) -> str:
    """The SLO page link with its fragment cut and trimmed; rebuilt from the code when the subject was derived."""
    if derived:
        return SLO_BASE + code.replace(" ", "%20")
    return (link or "").split("#", 1)[0].strip()


def squash(code: str) -> str:
    return SPACE.sub("", code or "").upper()


def convert(records: list[dict], snapshot: set[str], codes_by_cn: dict[str, set[str]], slo_codes: dict[str, str],
            record_codes: set[str], norm=lambda c: c) -> tuple[list[dict], dict]:
    """(rows, receipt facts). snapshot: the control numbers COCI's program course file or the Fall 2025 CB file
    holds; codes_by_cn: control number -> the course ids those files give it; slo_codes: squashed code -> the code of
    a live Mt. SAC SLO row; record_codes: the normalized codes Mt. SAC's loaded program records name (norm spells a
    code that way)."""
    by_outline: dict[int, dict] = {}
    cns: dict[int, list[str]] = {}
    for r in records:
        oid = int(r["OutlineID"])
        cn = (r.get("ControlNumber_CB00") or "").strip()
        if oid in by_outline:
            if (r.get("CourseObjectives") or "") != (by_outline[oid].get("CourseObjectives") or ""):
                raise SystemExit("outline %s is listed twice with different objectives; the note's rule loads one "
                                 "row only when the items are identical" % oid)
            if cn not in cns[oid]:
                cns[oid].append(cn)
            continue
        by_outline[oid] = r
        cns[oid] = [cn]
    by_key: dict[str, list[tuple]] = {}
    skipped = []
    for oid, r in by_outline.items():
        subject = (r.get("_Subject") or "").strip()
        derived = False
        if not subject:
            subject = BLANK_SUBJECTS.get(oid, "")
            derived = bool(subject)
        if not subject:
            skipped.append({"outline_id": oid, "control_number": cns[oid][0], "course_number":
                            (r.get("_CourseNumber") or "").strip(), "title": r.get("CourseTitle"),
                            "why": NO_SUBJECT_WHY % cns[oid][0]})
            continue
        code = "%s %s" % (subject, (r.get("_CourseNumber") or "").strip())
        by_key.setdefault(code, []).append((r.get("ApprovedDate") or "", oid, derived))
    rows, held, two_cb00, not_in_snapshot, renamed = [], [], [], [], []
    for code in sorted(by_key):
        versions = sorted(by_key[code], key=lambda v: (v[0], v[1]), reverse=True)
        _, oid, derived = versions[0]
        for date, old, _ in versions[1:]:
            held.append({"course_code": code, "held_outline_id": old, "held_approved": date,
                         "loaded_outline_id": oid, "loaded_approved": versions[0][0]})
        r = by_outline[oid]
        cn = cns[oid][0]
        if len(cns[oid]) > 1:
            two_cb00.append({"outline_id": oid, "course_code": code, "control_numbers": cns[oid]})
        flags = [MIXED]
        if not any(c in snapshot for c in cns[oid]):
            flags.append(NOT_IN_SNAPSHOT)
            not_in_snapshot.append({"course_code": code, "control_number": cn})
        other = sorted({slo_codes[squash(c)] for x in cns[oid] for c in codes_by_cn.get(x, ())
                        if squash(c) != squash(code) and squash(c) in slo_codes})
        if other:
            flags.append(RENAMED)
            renamed.append({"course_code": code, "control_number": cn, "slo_codes": other})
        items = items_of(r.get("CourseObjectives"))
        row = {"code": code, "title": (r.get("CourseTitle") or "").strip() or None, "course_id": str(oid),
               "report": report_of(r.get("_SLOLink"), code, derived), "named_by": [SLUG] if norm(code) in record_codes
               else [], "college": COLLEGE, "college_from_file": True, "college_slug": SLUG, "status": 200, "shape": "none",
               "outcomes": [], "fingerprint": None, "objectives": items, "objectives_heading": "Course Objectives",
               "objectives_lead": None, "objectives_fingerprint": fingerprint(items) if items else None,
               "confidence": CONFIDENCE, "flags": flags, "control_number": cn, "control_numbers": cns[oid],
               "outline_id": oid, "approved_date": r.get("ApprovedDate"), "credit_type": r.get("_CreditType") or None,
               "subject_from_coci": derived}
        if other:
            row["slo_codes"] = other
        if not items:
            row["why_none"] = "the outline's CourseObjectives holds no item with a letter"
            skipped.append({"outline_id": oid, "course_code": code, "why": row["why_none"]})
        rows.append(row)
    for s in skipped:
        if "course_code" not in s:
            rows.append({"code": None, "title": s["title"], "course_id": str(s["outline_id"]), "report": None,
                         "named_by": [], "college": COLLEGE, "college_from_file": True, "college_slug": SLUG, "status": 200, "shape": "none",
                         "outcomes": [], "objectives": [], "confidence": 0, "flags": [MIXED],
                         "control_number": s["control_number"], "outline_id": s["outline_id"], "why_none": s["why"]})
    facts = {"records": len(records), "outlines": len(by_outline), "rows": sum(1 for r in rows if not r.get("why_none")),
             "items": sum(len(r["objectives"]) for r in rows if not r.get("why_none")),
             "noncredit": sum(1 for r in rows if r.get("credit_type") == "Noncredit" and not r.get("why_none")),
             "not_in_program_records": sum(1 for r in rows if not r["named_by"] and not r.get("why_none")),
             "skipped": skipped, "two_cb00_outlines": two_cb00, "older_outlines_held": held,
             "control_number_not_in_snapshot": not_in_snapshot, "renamed_code": renamed}
    return rows, facts


def parts_of(rows: list[dict], head: dict) -> list[list[dict]]:
    """Rows split into the fewest equal parts whose files stay under PART_CAP."""
    total = len(json.dumps({**head, "rows": rows}, ensure_ascii=False).encode())
    n = max(1, -(-total // PART_CAP))
    while True:
        size = -(-len(rows) // n)
        parts = [rows[i:i + size] for i in range(0, len(rows), size)]
        if all(len(json.dumps({**head, "rows": p}, ensure_ascii=False, indent=1).encode()) < PART_CAP for p in parts):
            return parts
        n += 1


def load_records(root: str = ROOT) -> list[dict]:
    """The extract's records, once its sha256 and its record count match. The SLO read takes its page addresses from
    these too (kb/_course_outcomes_read.py mtsac_courses, S880)."""
    with gzip.open(os.path.join(root, SOURCE), "rb") as f:
        raw = f.read()
    sha = hashlib.sha256(raw).hexdigest()
    if sha != SOURCE_SHA256:
        raise SystemExit("%s: sha256 %s, expected %s; the file must stay as Pedro delivered it" % (SOURCE, sha,
                                                                                                     SOURCE_SHA256))
    records = json.loads(raw.decode("utf-8-sig"))
    if len(records) != SOURCE_RECORDS:
        raise SystemExit("%s: %d records, expected %d" % (SOURCE, len(records), SOURCE_RECORDS))
    return records


def load_inputs(root: str):
    records = load_records(root)
    codes_by_cn: dict[str, set[str]] = {}
    with gzip.open(os.path.join(root, COCI_FILE), "rt", encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            codes_by_cn.setdefault((r.get("CourseControlNumber") or "").strip(), set()).add((r.get("CrsId") or "").strip())
    with open(os.path.join(root, CB_FILE), newline="", encoding="utf-8-sig", errors="replace") as f:
        for r in csv.DictReader(f):
            codes_by_cn.setdefault((r.get("CB_CONTROL_NUMBER") or "").strip(), set()).add(
                (r.get("CB_COURSE_ID") or "").strip())
    snapshot = {c for c in codes_by_cn if c}
    slo_codes = {}
    for path in sorted(glob.glob(os.path.join(root, SLO_READS))):
        for r in json.load(open(path))["rows"]:
            if r.get("status") == 200 and r.get("outcomes"):
                slo_codes[squash(r["code"])] = r["code"]
    sys.path.insert(0, os.path.join(root, "kb"))
    import _course_outline_index as index  # noqa: E402
    record_codes = set(index.record_codes([SLUG])[SLUG])
    return records, snapshot, codes_by_cn, slo_codes, record_codes, index.norm_code


def build(root: str, run: str, at: str) -> dict[str, str]:
    """{repo path: file text} for the read parts and the receipt."""
    records, snapshot, codes_by_cn, slo_codes, record_codes, norm = load_inputs(root)
    rows, facts = convert(records, snapshot, codes_by_cn, slo_codes, record_codes, norm)
    by_id = {int(r["OutlineID"]): r for r in records}
    head = {"run": run, "index": "webcms:%s" % SLUG, "host": "https://webcms10.mtsac.edu/", "system": "other",
            "source_kind": "course_outline", "slugs": SLUG, "collects": ["objective"], "objectives_printed": True,
            "at": at, "complete": True,
            "source": {"file": SOURCE, "sha256": SOURCE_SHA256, "records": SOURCE_RECORDS,
                       "provenance": "Pedro, Mt. SAC WebCMS extract, 2026-12-02, at Sam's request",
                       "converter": "kb/_mtsac_webcms_convert.py"}}
    parts = parts_of(rows, head)
    out = {}
    for i, part in enumerate(parts, 1):
        body = {**head, "part": i, "of": len(parts), "wanted": len(rows), "slice": len(part),
                "summary": {"read": len(part), "objective_rows": sum(1 for r in part if not r.get("why_none")),
                            "objective_items": sum(len(r["objectives"]) for r in part if not r.get("why_none")),
                            "why_none": sum(1 for r in part if r.get("why_none"))}}
        body["rows"] = part
        out["kb/course_outcomes/%s/read_%s_p%dof%d.json" % (HOST, run, i, len(parts))] = \
            json.dumps(body, ensure_ascii=False, indent=1) + "\n"
    receipt = {
        "what": "Mt. SAC WebCMS outline extract converted to course_outcomes read files, kind objective (COBIx's load "
                "note, relayed by Sam 2026-12-02); the load itself files its own receipt "
                "(kb/receipts/course_outcomes_%s_<load run>.json) with every inserted id" % HOST,
        "source": head["source"], "read_run": run, "at": at, "college": COLLEGE,
        "reads": sorted(out),
        "expect": {"objective_rows": "0 -> %d" % facts["rows"], "objective_items": "0 -> %d" % facts["items"],
                   "objective_courses": "0 -> %d" % facts["rows"], "slo_rows": "1073 -> 1073 (4,281 items)",
                   "course_outcomes_total_rows": "before + %d" % facts["rows"], "updates": 0, "deletes": 0},
        "counts": {k: (len(v) if isinstance(v, list) else v) for k, v in facts.items()},
        "flags": {"every_row": [MIXED], "confidence": CONFIDENCE, NOT_IN_SNAPSHOT: len(facts[NOT_IN_SNAPSHOT]),
                  RENAMED: len(facts[RENAMED]),
                  "not_in_program_records": "%d, added by the loader" % facts["not_in_program_records"]},
        "skipped": facts["skipped"], "two_cb00_outlines": facts["two_cb00_outlines"],
        "older_outlines_held": facts["older_outlines_held"],
        NOT_IN_SNAPSHOT: facts[NOT_IN_SNAPSHOT], RENAMED: facts[RENAMED],
        "slo_attach_key": "The SLO load keys on each row's course_code and its trimmed report (source_url), never the "
                          "raw _SLOLink: %d rows differ from the raw link (a stray trailing %%20, or the subject "
                          "COCI supplied)." % sum(1 for r in rows if not r.get("why_none") and r["report"] !=
                                                  (by_id.get(r["outline_id"], {}).get("_SLOLink") or "").split("#")[0]),
        "undo": "delete from public.course_outcomes where kind='objective' and college='%s' and read_run = %s;"
                % (COLLEGE, run),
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
        print("mtsac webcms read: %s" % ("stale: " + ", ".join(bad) if bad else "current"))
        return 1 if bad else 0
    old = glob.glob(os.path.join(a.root, "kb", "course_outcomes", HOST, "read_%s_p*of*.json" % a.run))
    for p in old:
        os.remove(p)
    for p, text in files.items():
        os.makedirs(os.path.dirname(os.path.join(a.root, p)), exist_ok=True)
        with open(os.path.join(a.root, p), "w") as f:
            f.write(text)
        print("wrote %s (%d bytes)" % (p, len(text.encode())))
    return 0


if __name__ == "__main__":
    sys.exit(main())
