#!/usr/bin/env python3
"""Exam credit through the credit version of a course, on the Adult Ed CPL Starting Points page (PR C of the
noncredit CPL chip; Sam approved Dec 2, 2026, 2:36 PM PT; the spec is docs/notes/noncredit-mirror-chip-2026-12-03.md,
section C, and the PR C sentence in docs/reference/lanes/nc-learning-partners.md).

The page (library/adult-ed-cpl-starting-points/) is credential-led: a college noncredit program shows only when the
CAEP inventory matched it to a credential family. This build adds, for every college with a noncredit program row on
the page, one `noncredit` block to the page's caep_core.json:

  colleges[<the page's college name>].programs   every COCI Active or Approved noncredit program at the college,
                                                 each with the noncredit courses that get exam credit through the credit version of
                                                 the course: [title, control number, [[nc code, nc title, credit code,
                                                 credit title, exhibit id or null, credential, pair score], ...]]

THE EXAM CREDIT is PR B's, never recomputed here: kb/_build_roep_display.py's mirror_index() reads PR A's pair table
(kb/noncredit_mirror_pairs.json) and MAP's live exhibits (statewide_data.js) and returns each noncredit course's copied
Credit By Exam and Mode of Learning N exhibits, keyed by college and course. This build imports it, so the page and
CPL Pathways read one rule. A pair scoring under 100 carries its score; the page adds "Matched by course title; the
college hasn't confirmed this match yet."

THE PROGRAMS are COCI's: the program export (tmc/source_data/coci_program_export_2026-06-17.csv) names each
noncredit program (AWARD "Noncredit program") with STATUS "Active" or "Approved" (PROGRAM_LIVE); the program-course
file (kb/reference/coci_program_course_file.csv.gz) names its courses by college code, under the same ProgramStatus
rule. Approved means chancellor-approved, and the page already lists the colleges delivering those programs (S772,
COBIx's #4158 note: Mt. San Antonio's Pharmacy Technician was Approved and dropped). A course counts while COCI lists it
Active or Active - Teachout Only; an Inactive course is not taught, so its exam credit does not show (Cabrillo's
Berry Production lists only Inactive HORT 440A and 440B). Colleges resolve through the one identity crosswalk
(kb/_college_identity_latest.py): its MIS code joins the course file, its names join the export, the pair table and
the page. A page college the crosswalk cannot name is printed and left without a list (nothing drops silently).

The page joins a program row to its COCI program by college and program title (the CAEP rows carry no control
number); TITLE_KEY below is the page's tkey(), and the build prints how many page rows match.

    python3 kb/_build_adult_ed_noncredit_exam.py           # write caep_core.json's noncredit block
    python3 kb/_build_adult_ed_noncredit_exam.py --check   # exit 1 when the committed block is not this build's
"""
from __future__ import annotations

import argparse
import csv
import gzip
import json
import os
import re
import sys
import unicodedata
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)

import credential_issuers  # noqa: E402  (who issues a credential whose source names another body)
import _build_roep_display as roep  # noqa: E402  (PR B's credit-version rule, one place)
from _college_identity_latest import latest_crosswalk_path  # noqa: E402

PAGE_DIR = os.path.join(ROOT, "library", "adult-ed-cpl-starting-points")
CORE = os.path.join(PAGE_DIR, "caep_core.json")
PROGRAMS = os.path.join(ROOT, "tmc", "source_data", "coci_program_export_2026-06-17.csv")
PROGRAM_COURSES = os.path.join(HERE, "reference", "coci_program_course_file.csv.gz")
PROGRAM_LIVE = {"Active", "Approved"}
COURSE_LIVE = {"Active", "Active - Teachout Only"}


def title_key(t) -> str:
    """The page's tkey(): case, spacing and punctuation never split a title."""
    return re.sub(r"[^a-z0-9]+", " ", str(t or "").lower()).strip()


def name_key(n) -> str:
    s = unicodedata.normalize("NFKD", str(n or "")).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\b(the|of)\b", " ", s)
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def crosswalk() -> dict:
    """Every spelling of a college -> its crosswalk entry."""
    out = {}
    for c in json.load(open(latest_crosswalk_path(), encoding="utf-8")).get("colleges") or []:
        if not c.get("mis_college_code"):
            continue
        for n in [c.get("college_name"), c.get("short"), c.get("mis_name")] + list(c.get("variants") or []):
            if n:
                out.setdefault(name_key(n), c)
    return out


# A noncredit division COCI codes apart from its college: Santa Barbara City College's continuing education
# ("SANTA BARBARA CED", code 652 in the courses file) is the college's noncredit side, listed under the college.
DIVISION_OF = {"652": "651"}
EXPORT_SPELLING = [(re.compile(r"\bL\.\s?A\.", re.I), "Los Angeles"), (re.compile(r"^SAN FRANCISCO CITY$", re.I),
                                                                         "City College of San Francisco")]


def export_college(xw: dict, name: str | None):
    """The crosswalk entry for a program export's COLLEGE ("L.A. CITY", "PASADENA CITY"), or None."""
    n = name or ""
    for rx, to in EXPORT_SPELLING:
        n = rx.sub(to, n)
    for t in (n, n + " College", n + " Community College", "College of " + n):
        e = xw.get(name_key(t))
        if e:
            return e
    return None


def build(core: dict) -> tuple[dict, dict]:
    xw = crosswalk()
    copies, stamp, _ = roep.mirror_index(roep.articulation_index(roep.Identity())[3])

    page_colleges = sorted({p[0] for f in core["fams"] for p in f["progs"] if p[15] == "nc"})
    unnamed = []
    page_rows = defaultdict(set)
    for f in core["fams"]:
        for p in f["progs"]:
            if p[15] == "nc":
                page_rows[p[0]].add(title_key(p[1]))

    # The courses file names each program's college by code; the export names it by a COCI short name the crosswalk
    # does not always hold ("L.A. CITY", "LONG BEACH CITY": 755 programs at 19 colleges dropped silently before S857).
    # A program's college is its control number's code in the courses file, else its export name; a program neither
    # places is printed (nothing drops silently).
    mis = {e["mis_college_code"]: e for e in xw.values()}
    control_code = defaultdict(set)
    for r in csv.DictReader(gzip.open(PROGRAM_COURSES, "rt", encoding="utf-8-sig")):
        control_code[r["ProgramControlNumber"]].add(r["CollegeCode"])
    programs = defaultdict(list)  # MIS code -> [(title, control, the code the courses file files it under)]
    unplaced = []
    for r in csv.DictReader(open(PROGRAMS, encoding="utf-8-sig")):
        if r.get("AWARD") == "Noncredit program" and r.get("STATUS") in PROGRAM_LIVE:
            control = r["CONTROL NUMBER"].strip()
            codes = control_code.get(control) or set()
            code = next(iter(codes)) if len(codes) == 1 else None
            c = mis.get(DIVISION_OF.get(code, code)) if code else None
            c = c or export_college(xw, r.get("COLLEGE"))
            if c:
                programs[c["mis_college_code"]].append((r["TITLE"].strip(), control, code or c["mis_college_code"]))
            else:
                unplaced.append((r.get("COLLEGE"), control))
    courses = defaultdict(dict)  # (MIS code, control) -> {ck: (code, title)}
    for r in csv.DictReader(gzip.open(PROGRAM_COURSES, "rt", encoding="utf-8-sig")):
        if r.get("ProgramStatus") in PROGRAM_LIVE and r.get("CourseStatus") in COURSE_LIVE:
            code = r.get("CrsId") or ""
            courses[(r["CollegeCode"], r["ProgramControlNumber"])].setdefault(roep.ck(code), (code, r.get("Title") or ""))

    # The pair table prints a course code as the catalog does ("ACCT 463"); the course file runs it together.
    nc_code_of = {r.get("pair_id"): r.get("nc_code") for r in
                  json.load(open(roep.MIRROR_PAIRS, encoding="utf-8")).get("rows") or []}
    # Every college with a live noncredit program, not only the colleges the CAEP inventory matched (Sam, 2026-12-21:
    # "cover all 107 colleges / 2,807 Active & Approved noncredit programs and all mirror-pair exam-credit
    # opportunities"). A college keeps the page's own name and region where the page lists it, else the crosswalk's
    # short name; `caep` says whether the inventory placed a program there.
    page_name = {}  # MIS code -> (page name, region)
    for region, names in core.get("regionColleges", {}).items():
        for n in names:
            e = xw.get(name_key(n))
            if e:
                page_name.setdefault(e["mis_college_code"], (n, region))
    by_mis = {}
    for name in page_colleges:
        c = xw.get(name_key(name))
        if not c:
            unnamed.append(name)
            continue
        by_mis[c["mis_college_code"]] = (name, c)
    for c in {e["mis_college_code"]: e for e in xw.values()}.values():
        if c["mis_college_code"] in programs and c["mis_college_code"] not in by_mis:
            by_mis[c["mis_college_code"]] = ((page_name.get(c["mis_college_code"]) or (c.get("short") or c["college_name"],))[0], c)
    copies_at = defaultdict(list)  # normalized college -> [(course key, copy)]
    for (ncol, key), xs in copies.items():
        for x in xs:
            copies_at[ncol].append((key, x))
    colleges, matched, rows_seen = {}, 0, 0
    for name, c in sorted(by_mis.values(), key=lambda v: v[0].lower()):
        nc = roep.norm_college(c["college_name"])
        progs = []
        placed = set()
        for title, control, filed in sorted(programs.get(c["mis_college_code"]) or [], key=lambda x: (title_key(x[0]), x[1])):
            exam = []
            for key, (code, ctitle) in sorted(courses.get((filed, control), {}).items()):
                for x in copies.get((nc, key)) or []:
                    placed.add(key)
                    exam.append([nc_code_of.get(x.get("pair_id")) or code, ctitle.strip(), x.get("credit_course"), x.get("credit_title"),
                                 x.get("exhibit"), x.get("credential") or x.get("title"), x.get("pair_score")])
            progs.append([title, control, exam])
        # Exam credit on a noncredit course no live program lists: still a mirror pair the college can use.
        other = [[nc_code_of.get(x.get("pair_id")) or x.get("nc_code") or key, x.get("nc_title") or "", x.get("credit_course"),
                  x.get("credit_title"), x.get("exhibit"), x.get("credential") or x.get("title"), x.get("pair_score")]
                 for key, x in sorted(copies_at.get(nc) or [], key=lambda kx: kx[0]) if key not in placed]
        colleges[name] = {"programs": progs, "region": (page_name.get(c["mis_college_code"]) or ("", ""))[1],
                          "caep": name in page_rows}
        if other:
            colleges[name]["other_exam"] = other
        titles = {title_key(p[0]) for p in progs}
        rows_seen += len(page_rows[name])
        matched += len(page_rows[name] & titles)
    block = {
        "_built_by": "kb/_build_adult_ed_noncredit_exam.py",
        "_sources": {"exam_credit": "kb/_build_roep_display.py mirror_index(): " + stamp,
                     "programs": os.path.relpath(PROGRAMS, ROOT) + " (AWARD Noncredit program, STATUS Active or Approved)",
                     "courses": os.path.relpath(PROGRAM_COURSES, ROOT) + " (program Active or Approved; course Active or Active - Teachout Only)"},
        "colleges": colleges,
    }
    report = {"page_colleges": len(page_colleges), "colleges_listed": len(colleges), "unnamed": unnamed,
              "colleges_with_programs": len(programs), "programs_unplaced": unplaced, "programs_in_export": sum(len(v) for v in programs.values()),
              "exam_courses_outside_programs": sum(len(v.get("other_exam") or []) for v in colleges.values()),
              "page_rows": rows_seen, "page_rows_matched": matched,
              "programs": sum(len(v["programs"]) for v in colleges.values()),
              "programs_with_exam_credit": sum(1 for v in colleges.values() for p in v["programs"] if p[2])}
    return block, report


def settle_issuers(core: dict, settled) -> int:
    """Each group's catalog rows name the issuer the Credential Catalog shows (the board, where the inventory named its
    department), because the page's link opens a certification by its name and its issuer. Returns the names changed."""
    changed = 0
    for f in core["fams"]:
        for row in f.get("catalog") or []:
            issuer = settled.issuer(row[1], row[0])
            if issuer != row[1]:
                row[1], changed = issuer, changed + 1
    return changed


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    raw = open(CORE, encoding="utf-8").read()
    core = json.loads(raw)
    block, report = build(core)
    for k, v in report.items():
        print("%-26s %s" % (k, v))
    for name in report["unnamed"]:
        print("skipped (the crosswalk names no college): " + name)
    for name, control in report["programs_unplaced"]:
        print("skipped (no college for program %s of %s)" % (control, name))
    cab = block["colleges"].get("Cabrillo")
    if cab:
        print("Cabrillo: %d programs, %d with exam credit" % (len(cab["programs"]), sum(1 for p in cab["programs"] if p[2])))
    issuers = settle_issuers(core, credential_issuers.settled(ROOT))
    print("%-26s %d" % ("issuers_settled", issuers))
    if a.check:
        if core.get("noncredit") != block or issuers:
            print("STALE: rerun python3 kb/_build_adult_ed_noncredit_exam.py")
            return 1
        return 0
    core["noncredit"] = block
    # caep_core.json is compact JSON; keep it so.
    with open(CORE, "w", encoding="utf-8") as fh:
        json.dump(core, fh, separators=(",", ":"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
