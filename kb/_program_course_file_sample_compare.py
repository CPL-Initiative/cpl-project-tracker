#!/usr/bin/env python3
"""Would a fresh Program Course File unlock any no_closed_list program? A sample comparison (S803n).

The harvest gap census (kb/status/harvest_gap_census.json) files an Active program as no_closed_list when
coci_program_courses holds no row for it; that table is built from the Data Mart Program Course File
exported 2026-07-16 (kb/reference/coci_program_course_file.csv.gz). This script takes a fresh fetch for a
few colleges (kb/_fetch_program_course_files.py, limit=3, on the runner) and says, for each census member
at those colleges:

  unlocked             the fresh file holds a kept row for it (program AND course Active, Approved or
                       Active - Teachout Only, under the college's own code), and the July file held none:
                       chatbox/build_program_courses.py would give it a non-empty closed list
  kept_in_both         the July file already held a kept row (a build or join question, not the file's age)
  kept_in_july_only    the July file held a kept row and the fresh file holds none (a list lost since July)
  courses_not_kept     the fresh file names it under the college's code, kept program, but no kept course
  program_not_kept     the fresh file names it under the college's code with no kept program status
  other_college_only   the fresh file names the control number only under another college's code
  absent               the fresh file names the control number nowhere

It also counts the July file's rows against the fresh file's for each college. The college code comes from
the July file by the diagnosis's vote (kb/_harvest_no_closed_list_diagnosis.py, college_codes). It decides
nothing and writes no table: it prints a report, and with --summary appends it as Markdown.

Run: python3 kb/_program_course_file_sample_compare.py --fresh kb/reference/coci_program_course_file.csv
Guard: tests/program_course_file_sample_compare_test.py.
"""
from __future__ import annotations

import argparse
import collections
import csv
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import _harvest_no_closed_list_diagnosis as D  # noqa: E402  (KEEP, the July file, the census, the code vote)

KEEP = D.KEEP
VERDICTS = ("unlocked", "kept_in_both", "kept_in_july_only", "courses_not_kept", "program_not_kept", "other_college_only", "absent")
NEED = ("ProgramControlNumber", "ProgramStatus", "CourseStatus")   # and CollegeCode, or College to vote one


def kept(rows: list, code: str) -> list:
    """The rows build_program_courses keeps for one college: its own code, program and course kept."""
    return [r for r in rows if r["CollegeCode"] == code and r["ProgramStatus"] in KEEP
            and r["CourseStatus"] in KEEP]


def verdict(cn: str, code: str, july_by_cn: dict, fresh_by_cn: dict) -> tuple[str, dict]:
    """One member's verdict and what the fresh file shows for it."""
    fresh = fresh_by_cn.get(cn, [])
    mine = [r for r in fresh if r["CollegeCode"] == code]
    seen = {"fresh_rows": len(mine),
            "program_status": sorted({r["ProgramStatus"] for r in mine}),
            "course_status": dict(collections.Counter(r["CourseStatus"] for r in mine)),
            "fresh_kept_courses": len(kept(fresh, code))}
    if kept(july_by_cn.get(cn, []), code):
        return "kept_in_both" if seen["fresh_kept_courses"] else "kept_in_july_only", seen
    if seen["fresh_kept_courses"]:
        return "unlocked", seen
    if mine:
        if any(r["ProgramStatus"] in KEEP for r in mine):
            return "courses_not_kept", seen
        return "program_not_kept", seen
    if fresh:
        seen["other_codes"] = sorted({r["CollegeCode"] for r in fresh})
        return "other_college_only", seen
    return "absent", seen


def by_cn(rows: list) -> dict:
    out = collections.defaultdict(list)
    for r in rows:
        out[(r.get("ProgramControlNumber") or "").strip()].append(r)
    return out


def infer_codes(fresh: list, july: list) -> dict:
    """A download made before the fetcher added CollegeCode names its college only ("East LA"). Each such
    name takes the July code that shares the most of its program control numbers. Returns {name: code}."""
    july_codes = collections.defaultdict(set)
    for r in july:
        july_codes[r["ProgramControlNumber"]].add(r["CollegeCode"])
    vote = collections.defaultdict(collections.Counter)
    for r in fresh:
        if not r.get("CollegeCode"):
            for c in july_codes.get(r["ProgramControlNumber"], ()):
                vote[(r.get("College") or "").strip()][c] += 1
    out = {}
    for name, v in vote.items():
        (code, n), = v.most_common(1)
        out[name] = code
        for r in fresh:
            if not r.get("CollegeCode") and (r.get("College") or "").strip() == name:
                r["CollegeCode"] = code
    return out


def compare(members: list, codes: dict, july: list, fresh: list, reasons: dict) -> dict:
    """members: [(college, cn)] from the census; codes: college -> MIS code; july, fresh: Program Course
    File rows; reasons: {(college, cn): the diagnosis's reason}. Only colleges whose code the fresh file
    holds are compared."""
    fresh_codes = {r["CollegeCode"] for r in fresh}
    by_code = {c: col for col, c in codes.items()}
    jb, fb = by_cn(july), by_cn(fresh)
    july_count = collections.Counter(r["CollegeCode"] for r in july)
    fresh_count = collections.Counter(r["CollegeCode"] for r in fresh)
    out = {"colleges": [], "unmapped_fresh_codes": sorted(c for c in fresh_codes if c not in by_code)}
    for code in sorted(fresh_codes):
        college = by_code.get(code)
        if not college:
            continue
        mem = sorted(cn for (c, cn) in members if c == college)
        progs, tally, by_reason = [], collections.Counter(), collections.defaultdict(collections.Counter)
        for cn in mem:
            v, seen = verdict(cn, code, jb, fb)
            reason = reasons.get((college, cn), "reason not recorded")
            progs.append({"control_number": cn, "reason": reason, "verdict": v, **seen})
            tally[v] += 1
            by_reason[reason][v] += 1
        out["colleges"].append({
            "college": college, "code": code, "members": len(mem),
            "unlocked": tally.get("unlocked", 0),
            "verdicts": dict(tally.most_common()),
            "by_reason": {k: dict(v.most_common()) for k, v in sorted(by_reason.items())},
            "rows_july": july_count.get(code, 0), "rows_fresh": fresh_count.get(code, 0),
            "programs_july": len({r["ProgramControlNumber"] for r in july if r["CollegeCode"] == code}),
            "programs_fresh": len({r["ProgramControlNumber"] for r in fresh if r["CollegeCode"] == code}),
            "programs": progs})
    out["members"] = sum(c["members"] for c in out["colleges"])
    out["unlocked"] = sum(c["unlocked"] for c in out["colleges"])
    return out


def report(r: dict, basis: str) -> str:
    lines = ["## Program Course File sample: fresh against July 2026-07-16", "",
             "Census: %s. A program reads unlocked only when the fresh file gives it a kept course row "
             "under its college's code and the July file gave it none." % basis, ""]
    if r["unmapped_fresh_codes"]:
        lines.append("Fresh college codes with no census college: %s" % ", ".join(r["unmapped_fresh_codes"]))
        lines.append("")
    lines += ["| College | Code | Rows July | Rows fresh | Programs July | Programs fresh | "
              "no_closed_list | Unlocked |", "|---|---|---|---|---|---|---|---|"]
    for c in r["colleges"]:
        lines.append("| %s | %s | %d | %d | %d | %d | %d | %d |" % (
            c["college"], c["code"], c["rows_july"], c["rows_fresh"], c["programs_july"],
            c["programs_fresh"], c["members"], c["unlocked"]))
    lines += ["", "Total: %d no_closed_list programs, %d unlocked." % (r["members"], r["unlocked"]), ""]
    for c in r["colleges"]:
        lines.append("### %s (%s)" % (c["college"], c["code"]))
        lines.append("Verdicts: %s" % json.dumps(c["verdicts"]))
        for reason, v in c["by_reason"].items():
            lines.append("- %s: %s" % (reason, json.dumps(v)))
        for p in c["programs"]:
            if p["verdict"] != "absent":
                lines.append("  - %s (%s): %s, fresh rows %d, program %s, courses %s" % (
                    p["control_number"], p["reason"], p["verdict"], p["fresh_rows"],
                    "/".join(p["program_status"]) or "-", json.dumps(p["course_status"])))
        lines.append("")
    return "\n".join(lines)


def read_fresh(path: str) -> list:
    rows = D.load_membership(path)
    # A per-college download spells the headers with spaces ("Program Control Number"); the July export
    # runs them together. The fetcher adds CollegeCode from the College combo's value.
    for r in rows:
        for k in [k for k in r if k and " " in k]:
            r.setdefault(k.replace(" ", ""), r[k])
    if rows:
        miss = [k for k in NEED if k not in rows[0]]
        if miss:
            raise SystemExit("fresh file lacks %s; its columns: %s" % (miss, list(rows[0].keys())))
    for r in rows:
        for k in NEED + ("CollegeCode",):
            r[k] = (r.get(k) or "").strip()
    return rows


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--fresh", default=os.path.join(HERE, "reference", "coci_program_course_file.csv"))
    ap.add_argument("--july", default=D.MEMBERSHIP)
    ap.add_argument("--census", default=D.CENSUS)
    ap.add_argument("--reasons", default=D.OUT)
    ap.add_argument("--summary", help="append the Markdown report here (e.g. $GITHUB_STEP_SUMMARY)")
    ap.add_argument("--json", help="write the full comparison here")
    a = ap.parse_args(argv)
    if not os.path.exists(a.fresh):
        print("No fresh file at %s: the fetch wrote nothing, so there is nothing to compare." % a.fresh)
        return 0
    sys.path.insert(0, os.path.join(ROOT, "chatbox"))
    from build_program_courses import load_courses, make_college_resolver  # noqa: E402
    courses = load_courses()
    resolve = make_college_resolver(sorted({c["college"] for v in courses.values() for c in v}))
    export = D.read_export(resolve)
    july = D.load_membership(a.july)
    export_by_cn = collections.defaultdict(set)
    for (c, cn) in export:
        export_by_cn[cn].add(c)
    codes = D.college_codes(july, export_by_cn)
    members, basis = D.census_members(a.census)
    reasons = {(p["college"], p["control_number"]): p["reason"]
               for p in json.load(open(a.reasons, encoding="utf-8"))["programs"]}
    fresh = read_fresh(a.fresh)
    voted = infer_codes(fresh, july)
    r = compare(members, codes, july, fresh, reasons)
    text = report(r, basis)
    if voted:
        text += "\nCollege codes voted from July control numbers (the download named the college only): %s\n" % (
            json.dumps(voted))
    print(text)
    if a.summary:
        with open(a.summary, "a", encoding="utf-8") as fh:
            fh.write(text + "\n")
    if a.json:
        with open(a.json, "w", encoding="utf-8") as fh:
            json.dump(r, fh, ensure_ascii=False, indent=1)
    return 0


if __name__ == "__main__":
    sys.exit(main())
