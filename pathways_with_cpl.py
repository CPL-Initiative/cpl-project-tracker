#!/usr/bin/env python3
"""College Pathways with CPL: how many COCI programs contain at least one course that carries CPL.

A COCI program (a degree or certificate in the state's Chancellor's Office Curriculum Inventory)
counts when at least one course in it carries CPL at the same college. A course carries CPL when
the Common Exhibit Reference lists it as the college's own course on an articulation: the college
grants credit for prior learning in that course. A program counts once, however many of its
courses carry CPL.

Three repo files, no network, no student rows:
  credential_reference_data.js              exhibits and the local courses each college articulates them to
  kb/reference/coci_program_course_file.csv.gz   program-to-course membership (Chancellor's Office Program Course File)
  tmc/source_data/coci_program_export_2026-06-17.csv   program titles and awards, for the breakdown and examples
  kb/reference/cb_course_basic_fall2025.csv      college code to college name (the Program Course File uses codes)

"Current" follows kb/_build_program_course_graph.py: a program and a course each count when their
status is Active or Approved. The program-course file does not list every program's courses, so the
count is a lower bound.

    python3 pathways_with_cpl.py            # prints the figures
"""
import csv
import gzip
import json
import os
import re
import sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
CURRENT = {"Active", "Approved"}

# Colleges whose name in the Common Exhibit Reference differs from the College_name_long in the
# CB file (a district-style or "of the" spelling). Everything else matches after upper-casing and
# dropping punctuation.
ALIASES = {
    "San Diego Miramar College": "SAN DIEGO MIRAMAR COLLEGE REG CNTR",
    "City College of San Francisco": "SAN FRANCISCO, CITY COLLEGE OF",
    "Mt. San Jacinto College": "MOUNT SAN JACINTO COLLEGE",
    "Glendale Community College": "GLENDALE COLLEGE",
    "Woodland Community College": "WOODLAND COLLEGE",
    "College of the Canyons": "CANYONS, COLLEGE OF THE",
    "Barstow Community College": "BARSTOW COLLEGE",
    "College of the Desert": "DESERT, COLLEGE OF THE",
    "College of Marin": "MARIN, COLLEGE OF",
    "Compton College": "COMPTON COMMUNITY COLLEGE",
    "Reedley College": "REEDLEY COLLEGE COMMUNITY COLLEGE",
    "College of the Sequoias": "SEQUOIAS, COLLEGE OF THE",
    "Mt. San Antonio College": "MOUNT SAN ANTONIO COLLEGE",
    "College of the Redwoods": "REDWOODS, COLLEGE OF THE",
    "College of San Mateo": "SAN MATEO, COLLEGE OF",
}


def _norm(s):
    return re.sub(r"[^A-Z0-9]+", " ", str(s).upper().replace("&", " AND ")).strip()


def _window_json(path):
    s = open(path, encoding="utf-8").read()
    return json.loads(s[s.index("{"):s.rindex("}") + 1])


def _crs(s):
    return str(s or "").replace(" ", "").upper()


def award_group(award):
    a = award or ""
    if re.search(r"noncredit", a, re.I):
        return "Noncredit program"
    if re.search(r"A\.A\.?\s*-?\s*T|A\.S\.?\s*-?\s*T", a, re.I):
        return "Associate degree for transfer"
    if re.search(r"Baccalaureate|A\.A\. Degree|A\.S\. Degree", a, re.I):
        return "Degree"
    if re.search(r"Certificate", a, re.I):
        return "Certificate"
    return "Other"


def compute(root=HERE, skip_flagged=False):
    """skip_flagged leaves out the exhibit titles the Common Exhibit Reference flags as courses mistaken for exhibits."""
    cr = _window_json(os.path.join(root, "credential_reference_data.js"))
    # 1. courses that carry CPL, per college name
    cpl = defaultdict(set)
    for r in cr.get("unified_titles", []):
        if skip_flagged and r.get("quality_flag"):
            continue
        for a in r.get("articulations", []):
            for l in a.get("local", []):
                key = _crs(l.get("subj", "") + l.get("num", ""))
                for c in l.get("colleges", []):
                    cpl[c].add(key)
    # 2. college code -> CB long name
    code_name = {}
    with open(os.path.join(root, "kb/reference/cb_course_basic_fall2025.csv"), encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            code = (r.get("CB_COLLEGE_ID") or "").strip()
            name = (r.get("College_name_long") or "").strip()
            if code and name:
                code_name.setdefault(code, name)
    by_norm = {_norm(v): v for v in code_name.values()}
    cpl_by_cb = defaultdict(set)
    unmatched = []
    for c, courses in cpl.items():
        cb = by_norm.get(_norm(ALIASES.get(c, c)))
        if cb:
            cpl_by_cb[cb] |= courses
        else:
            unmatched.append(c)
    # 3. program -> courses (current only)
    progs = {}
    with gzip.open(os.path.join(root, "kb/reference/coci_program_course_file.csv.gz"), "rt", encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            k = (r["CollegeCode"], r["ProgramControlNumber"])
            p = progs.setdefault(k, {"status": r["ProgramStatus"], "courses": set()})
            if r["CourseStatus"] in CURRENT:
                p["courses"].add(_crs(r["CrsId"]))
    current = {k: p for k, p in progs.items() if p["status"] in CURRENT}
    hit = {}
    for k, p in current.items():
        col = code_name.get(k[0])
        match = p["courses"] & cpl_by_cb.get(col, set())
        if match:
            hit[k] = match
    # 4. titles and awards from the COCI program export (college short name + control number)
    exp = {}
    with open(os.path.join(root, "tmc/source_data/coci_program_export_2026-06-17.csv"), encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            exp[(r["COLLEGE"], r["CONTROL NUMBER"])] = r
    votes = defaultdict(Counter)
    ctrl_to_short = defaultdict(list)
    for (short, ctrl) in exp:
        ctrl_to_short[ctrl].append(short)
    for (code, ctrl) in progs:
        for short in ctrl_to_short.get(ctrl, []):
            votes[code][short] += 1
    code_short = {c: v.most_common(1)[0][0] for c, v in votes.items()}
    groups = Counter()
    rows = []
    for k, match in hit.items():
        rec = exp.get((code_short.get(k[0]), k[1]))
        grp = award_group(rec["AWARD"]) if rec else "Other"
        groups[grp] += 1
        rows.append({"college": code_name.get(k[0], k[0]), "title": rec["TITLE"] if rec else "", "award": grp,
                     "cpl_courses": len(match), "courses": sorted(match)})
    colleges = {code_name.get(k[0]) for k in hit}
    pairs = {(code_name.get(k[0]), c) for k, m in hit.items() for c in m}
    active_only = sum(1 for k in hit if progs[k]["status"] == "Active")
    return {
        "programs_with_cpl": len(hit),
        "programs_current": len(current),
        "colleges": len(colleges),
        "cpl_courses_in_programs": len(pairs),
        "active_only_programs_with_cpl": active_only,
        "by_award": dict(groups),
        "colleges_with_cpl_courses": len(cpl_by_cb),
        "unmatched_cpl_colleges": sorted(unmatched),
        "rows": rows,
    }


def title_case_college(name):
    small = {"of", "the", "and"}
    out = []
    for i, w in enumerate(str(name).lower().split(" ")):
        out.append(w if (w in small and i) else w.capitalize())
    return " ".join(out).replace("Mt.", "Mt.")


if __name__ == "__main__":
    res = compute(sys.argv[1] if len(sys.argv) > 1 else HERE)
    rows = res.pop("rows")
    print(json.dumps(res, indent=1))
    for r in sorted(rows, key=lambda r: -r["cpl_courses"])[:8]:
        print(r["cpl_courses"], r["college"], "|", r["title"], "|", r["award"])
