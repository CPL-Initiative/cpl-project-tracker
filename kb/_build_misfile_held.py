#!/usr/bin/env python3
"""The common courses Sam held on 2026-12-22, as the Priority List's misfile job reads them (S864).

Sam ruled the 235 ready moves and held the other 130 of kb/remint_dryrun/s861_misfile_recommendations.json "until Sam
rules on them". He also ruled out another curation view: "We're doing all these rulings by lightning round now". COBIx
placed them (issue #3055, 2026-12-22): one Curate job on the Priority List, the ones both readers agree on first, then the splits,
then the ones to look at, each shown with its real course titles and local departments.

This writes kb/reference/misfile_held.json: the held rows in that order, each with its member courses (college, code,
title, and the department name the college prints for that code). It decides nothing. TOP is not read (Rule 7).

    python3 kb/_build_misfile_held.py            # writes the file
    python3 kb/_build_misfile_held.py --check    # fails if the rows no longer match the recommendations

--check leaves the member courses out: they follow the daily build, and a course that comes or goes must not turn main
red. members_as_of says which build they were read from.
"""
import argparse
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(HERE, "remint_dryrun", "s861_misfile_recommendations.json")
OUT = os.path.join(HERE, "reference", "misfile_held.json")
MEMBERS = os.path.join(ROOT, "unified_courses_members.js")
TITLES = os.path.join(HERE, "status", "local_subject_titles.json")
ORDER = {"likely": 0, "split": 1, "look": 2}
WHAT = ("The common courses that may sit under the wrong common subject and that Sam held on 2026-12-22 (the Priority List "
        "job misfile). group: likely (the session and COBIx agree, nearly always on a move), split (the course holds courses from more than "
        "one subject), look (the reads differ, or say stay). call, subject and confidence are the session's recommendation; "
        "cobix is COBIx's own read. Nothing here is a ruling and nothing moves from this file: rulings go in "
        "kb/reference/misfile_rulings.json and wait for the next re-mint. Built by kb/_build_misfile_held.py.")


def load(p):
    with open(p, encoding="utf-8") as fh:
        return json.load(fh)


def load_members():
    text = open(MEMBERS, encoding="utf-8").read()
    return json.loads(text[text.index("=", text.index("window.CPL_UC_MEMBERS")) + 1:].strip().rstrip(";"))


def squash(s):
    return re.sub(r"\s+", " ", s or "").strip()


def college_key(name):
    """One key for a college's spellings: the members file adds Credit to two continuing education colleges and prints
    Los Angeles Trade Technical without its hyphen."""
    return re.sub(r" credit$", "", squash(name).lower().replace("-", " "))


def subject_of(code):
    """The local subject part of a course code: ENGL of ENGL 101A, MA of Medical Assisting (MA) 22."""
    m = re.match(r"\s*([^\d\s]+(?:\s+[^\d\s]+)*)\s+\S*\d", code or "")
    if not m:
        return None
    inner = re.search(r"\(([^()]+)\)$", m.group(1).strip())
    return inner.group(1) if inner else m.group(1).strip()


def departments(titles):
    """{college_key: {local subject code: the name the college prints}}."""
    c = titles["columns"]
    at, name = c.index("code"), c.index("printed_name")
    return {college_key(x["college"]): {r[at]: r[name] for r in x["rows"] if r[name]} for x in titles["colleges"]}


def held(doc):
    rows = [r for r in doc["rows"] if r["group"] != "ready"]
    odd = sorted({r["group"] for r in rows} - set(ORDER))
    if odd:
        sys.exit("unknown group: %s" % odd)
    rows.sort(key=lambda r: (ORDER[r["group"]], -r["confidence"], r["mid_today"]))
    out = []
    for r in rows:
        x = r.get("cobix")
        out.append({"mid": r["mid_today"], "title": r["title"], "group": r["group"], "filed_under": r["filed_under"],
                    "call": r["call"], "subject": r["subject"], "confidence": r["confidence"], "reason": r["reason"],
                    "cobix": x and {k: x.get(k) for k in ("call", "subject", "confidence")}})
    return out


def with_courses(rows, members, titles):
    depts, names, bare = departments(titles), members["colleges"], []
    for r in rows:
        r["courses"] = []
        for m in members["members"].get(r["mid"], []):
            college = squash(names[m["c"]])
            r["courses"].append({"college": college, "code": m["n"], "title": m["t"],
                                 "department": (depts.get(college_key(college)) or {}).get(subject_of(m["n"]))})
        if not r["courses"]:
            bare.append(r["mid"])
    return bare


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    rows = held(load(SRC))
    if a.check:
        have = [{k: v for k, v in r.items() if k != "courses"} for r in load(OUT)["rows"]]
        if have != rows:
            sys.exit("stale: kb/reference/misfile_held.json (run python3 kb/_build_misfile_held.py)")
        print("the held courses match the recommendations: %d rows" % len(rows))
        return
    members = load_members()
    bare = with_courses(rows, members, load(TITLES))
    n = {g: sum(r["group"] == g for r in rows) for g in ORDER}
    doc = {"_what": WHAT, "members_as_of": members["generated_at"], "counts": n, "rows": rows}
    with open(OUT, "w", encoding="utf-8") as fh:
        fh.write(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")
    courses = [c for r in rows for c in r["courses"]]
    print("%d held courses %s; %d member courses, %d with no printed department; no members: %s" % (
        len(rows), n, len(courses), sum(not c["department"] for c in courses), bare or "none"))


if __name__ == "__main__":
    main()
