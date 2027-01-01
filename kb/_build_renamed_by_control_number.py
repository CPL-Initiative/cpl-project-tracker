#!/usr/bin/env python3
"""The codes the State files one course under, by its control number (S881, 2027-01-01).

The State names a course by its control number, and its files print the code of their own day: the course list (May 21, 2026),
which our program pages take their codes from and which prints two codes for some courses; the Program Course File, newer and
weekly; and the fall 2025 MIS course file. San Joaquin Delta's Abnormal Psychology is PSYCH 7 on our pages and PSYC 7 in the
MIS file, one control number in both, and the college's outline prints PSYC 7. Read by the code alone, the outline met no
course, and the course counted as lacking its outcomes while they stood on file.

Writes kb/reference/renamed_course_codes_by_control_number.json. kb/course_key.py's one_control_number() reads it, and
kb/_course_outcomes_load.py files an outline under the code the list shows as well as its own (renamed_rows). It moves no
count by itself: a load does.

A pair stands where all of these hold. Every other one is counted under "left_why" by its reason, and the two reasons a
person could settle, a title that differs and a control number with several codes, are listed under "left":
  - one college and one control number, on one of the college's Active programs as our pages list them (the live table's own
    builder, chatbox/build_program_courses.py);
  - the other code is no other course's in any of the three files, and the page shows the first code for no other course;
  - that file gives the control number one other code (one at San Jose City carries three courses);
  - the two titles are one title, or one written short (MIS cuts a title to fit: "Intro to Counseling Theories"), or the
    other code is a common course number, the State's own renumbering (ART 103 is ARTH C1100).
A common course number on our pages never takes the outline of the local number it replaced: the State's template came after
that outline.

The Los Rios colleges' MIS codes are their software's own (GEO308-3081 for GEOG 308) and are not read; Modesto's and
Columbia's carry a college letter in front, and Irvine Valley's and Saddleback's one behind.

    python3 kb/_build_renamed_by_control_number.py            # write the file (needs openpyxl for the course list)
    python3 kb/_build_renamed_by_control_number.py --dry      # the counts alone
"""
from __future__ import annotations

import argparse
import collections
import csv
import glob
import gzip
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from course_key import COMMON_NUMBER, pointless  # noqa: E402
from state_courses import one_title, title_words  # noqa: E402

OUT = os.path.join(HERE, "reference", "renamed_course_codes_by_control_number.json")
PROGRAM_FILE = os.path.join(HERE, "reference", "coci_program_course_file.csv.gz")
MIS_FILE = os.path.join(HERE, "reference", "cb_course_basic_fall2025.csv")
COURSE_LIST, PROGRAMS, MIS = "course list, May 21, 2026", "Program Course File", "MIS course file, fall 2025"
TITLES_DIFFER = "the two titles differ"
# A college the lead keeps out of every automated step waits for that person's word, here too.
LEFT_ALONE = {"Gavilan College"}
LOS_RIOS = {"American River College", "Cosumnes River College", "Folsom Lake College", "Sacramento City College"}
OWN_MARK = {"Modesto Junior College": r"^M(?=[A-Z])", "Columbia College": r"^C(?=[A-Z])", "Irvine Valley College": r"I?I?B?$",
            "Saddleback College": r"S?B?$"}


def mis_code(college: str, code: str) -> str | None:
    """The code an MIS row means, its college's own mark gone; None where the college's codes are its software's."""
    if college in LOS_RIOS:
        return None
    return re.sub(OWN_MARK[college], "", code) if college in OWN_MARK else code


def pairs_of(listed: dict, others: list[tuple[str, dict]]) -> tuple[list[dict], list[dict]]:
    """(the pairs that stand, the ones left with their reason). listed: {college: {control number: (code, title)}}, what the
    college's Active programs show; others: [(file's name, {college: {control number: {pointless code: (code, title)}}})]."""
    holders = collections.defaultdict(lambda: collections.defaultdict(set))       # college -> code -> control numbers
    shown = collections.defaultdict(lambda: collections.defaultdict(set))         # college -> code -> titles on its programs
    for college, rows in listed.items():
        for control, (code, title) in rows.items():
            holders[college][pointless(code)].add(control)
            shown[college][pointless(code)].add(title)
    for _, file in others:
        for college, rows in file.items():
            for control, codes in rows.items():
                for key in codes:
                    holders[college][key].add(control)
    pairs, left, seen = [], [], set()
    for college in sorted(set(listed) - LEFT_ALONE):
        for control, (old, title) in sorted(listed[college].items()):
            for name, file in others:
                codes = {k: v for k, v in (file.get(college, {}).get(control) or {}).items() if k != pointless(old)}
                for key, (new, new_title) in sorted(codes.items()):
                    if (college, control, key) in seen:
                        continue
                    seen.add((college, control, key))
                    common = bool(COMMON_NUMBER.match(key))
                    why = ("the file gives this control number %d other codes" % len(codes) if len(codes) > 1
                           else "another course of the college holds the code" if holders[college][key] - {control}
                           else "the pages show the first code for another course too"
                           if any(title_words(t) != title_words(title) for t in shown[college][pointless(old)])
                           else "the pages show a common course number, and this is a local one"
                           if COMMON_NUMBER.match(pointless(old)) and not common
                           else None if common or one_title(title, new_title) else TITLES_DIFFER)
                    row = {"college": college, "old": old, "old_title": title, "control_number": control, "new": new,
                           "new_title": new_title, "file": name}
                    (left.append({**row, "why": why}) if why else pairs.append(row))
    return pairs, left


def read_state_files() -> tuple[dict, dict, list]:
    """(what the program pages show, every code of each college with the control numbers that hold it, the files that may
    print another), each under the college names the site uses. The first comes from the live table's own builder."""
    sys.path.insert(0, os.path.join(os.path.dirname(HERE), "chatbox"))
    import build_program_courses as B
    import _course_outcomes_load as L
    _, ref = L._state_file()
    name = {mis: ref["info"][slug]["college"] for mis, slug in ref["slug_of_mis"].items()}
    courses = B.load_courses()
    resolve = B.make_college_resolver(sorted({c["college"] for rows in courses.values() for c in rows}))
    export = sorted(glob.glob(B.PROG_GLOB))[-1]
    members = B.load_membership()
    crosswalk, _ = B.college_crosswalk(members, B.load_program_colleges(export, resolve), {k: {c["college"] for c in v} for k, v in courses.items()})
    rows, _ = B.assemble(members, crosswalk, B.program_keys(resolve, export), courses, B.load_mis_owner())
    with open(export, encoding="utf-8-sig", newline="") as f:
        active = {(resolve(r.get("COLLEGE") or ""), (r.get("CONTROL NUMBER") or "").strip()) for r in csv.DictReader(f)
                  if (r.get("STATUS") or "").strip() == "Active"}
    listed: dict = collections.defaultdict(dict)
    for r in rows:
        if (r["college"], r["program_control_number"]) in active and pointless(r["course_code"]):
            listed[r["college"]][r["course_control_number"].strip().upper()] = (r["course_code"], r["course_title"])
    course_list, programs, mis = (collections.defaultdict(lambda: collections.defaultdict(dict)) for _ in range(3))
    for control, found in courses.items():
        for c in found:
            if pointless(c["code"]):
                course_list[c["college"]][control.strip().upper()][pointless(c["code"])] = (c["code"], c["title"])
    with gzip.open(PROGRAM_FILE, "rt", encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            college, control = name.get((r.get("CollegeCode") or "").strip()), (r.get("CourseControlNumber") or "").strip().upper()
            code = (r.get("CrsId") or "").strip()
            if college and control and pointless(code):
                programs[college][control][pointless(code)] = (code, (r.get("Title") or "").strip())
    with open(MIS_FILE, encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            college, control = name.get((r.get("CB_COLLEGE_ID") or "").strip()), (r.get("CB_CONTROL_NUMBER") or "").strip().upper()
            code = mis_code(college, (r.get("CB_COURSE_ID") or "").strip()) if college else None
            if control and pointless(code):
                mis[college][control][pointless(code)] = (code, (r.get("CB_TITLE") or "").strip())
    return listed, [(COURSE_LIST, course_list), (PROGRAMS, programs), (MIS, mis)]


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--dry", action="store_true", help="print the counts, write nothing")
    a = ap.parse_args(argv)
    pairs, left = pairs_of(*read_state_files())
    why = collections.Counter(re.sub(r"\d+", "several", x["why"]) for x in left)
    print("%d pairs stand for %d courses at %d colleges (%s); %d left: %s" % (
        len(pairs), len({(p["college"], p["control_number"]) for p in pairs}), len({p["college"] for p in pairs}),
        ", ".join("%d in the %s" % (n, f) for f, n in collections.Counter(p["file"] for p in pairs).most_common()), len(left),
        "; ".join("%d, %s" % (n, w) for w, n in why.most_common())))
    if a.dry:
        return 0
    doc = {"_what": "The codes the State files one course under, by its control number. old: the code our program pages show; new: "
                    "the code another line of the State's files gives the same control number. Written by "
                    "kb/_build_renamed_by_control_number.py, which holds the rule; read by one_control_number() in "
                    "kb/course_key.py.",
           "count": len(pairs), "left_count": len(left), "left_why": dict(why.most_common())}
    with open(OUT, "w", encoding="utf-8") as f:
        head = json.dumps(doc, ensure_ascii=False, indent=1)[:-2]
        asks = [x for x in left if x["why"] == TITLES_DIFFER or x["why"].endswith("other codes")]
        f.write(head + ',\n "rows": [\n' + ",\n".join(json.dumps(p, ensure_ascii=False) for p in pairs) + '\n ],\n "left": [\n'
                + ",\n".join(json.dumps(x, ensure_ascii=False) for x in asks) + "\n ]\n}\n")
    print("wrote %s, %d KB" % (os.path.relpath(OUT, os.path.dirname(HERE)), os.path.getsize(OUT) // 1024))
    return 0


if __name__ == "__main__":
    sys.exit(main())
