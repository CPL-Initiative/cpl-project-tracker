#!/usr/bin/env python3
"""Guard for kb/_program_course_file_sample_compare.py (S803n).

A fresh Program Course File unlocks a no_closed_list program only when it gives the program a kept
course row under its own college's code. Pinned on small fixture CSVs written to a temp folder and read
back through the script's own reader: absent in July and present with kept courses in the fresh file
reads unlocked; present only with Inactive courses reads not unlocked; present only under another
college's code reads not unlocked; a list July already kept is not counted as unlocked; and the row
counts per college. Then the fetcher's college picker and robots.txt reader. Pure stdlib.

Run: python3 tests/program_course_file_sample_compare_test.py   (exit 0 = all pass)
"""
import csv
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_course_file_sample_compare as C  # noqa: E402
import _fetch_program_course_files as F  # noqa: E402

checks, failures = [0], []


def check(ok, what):
    checks[0] += 1
    if not ok:
        failures.append(what)


COLS = ["ProgramProposalId", "CourseProposalId", "CollegeCode", "ProgramControlNumber", "ProgramStatus",
        "CourseControlNumber", "CourseStatus", "CrsId", "Title", "TopCode", "CourseClassificationCode"]


def write(path, rows):
    with open(path, "w", newline="", encoding="utf-8-sig") as fh:
        w = csv.writer(fh)
        w.writerow(COLS)
        for (code, cn, pst, cst, crs) in rows:
            w.writerow(["1", "2", code, cn, pst, "CCC" + crs, cst, crs, "T", "000000", "Y"])


july_rows = [
    ("111", "K0", "Active", "Active", "ENG1"),        # Alpha's kept list, in both files
    ("111", "R1", "Active", "Inactive", "BUS1"),      # Alpha's R1 already retired in July
]
fresh_rows = [
    ("111", "K0", "Active", "Active", "ENG1"),
    ("111", "N1", "Active", "Active", "MATH1"),       # absent in July, kept now: unlocked
    ("111", "N1", "Active", "Inactive", "MATH2"),
    ("111", "R1", "Active", "Inactive", "BUS1"),      # only Inactive courses: not unlocked
    ("111", "T1", "Active - Teachout Only", "Approved", "ART3"),  # teachout + approved is kept: unlocked
    ("111", "P1", "Draft", "Active", "ART1"),         # a pending program: not unlocked
    ("222", "X1", "Active", "Active", "CHEM1"),       # Alpha's X1 under Beta's code only: not unlocked
]

with tempfile.TemporaryDirectory() as tmp:
    jp, fp = os.path.join(tmp, "july.csv"), os.path.join(tmp, "fresh.csv")
    write(jp, july_rows)
    write(fp, fresh_rows)
    july = C.read_fresh(jp)
    fresh = C.read_fresh(fp)
    # A per-college download: spaced headers, the college by name, CollegeCode added by the fetcher.
    sp = os.path.join(tmp, "spaced.csv")
    with open(sp, "w", newline="", encoding="utf-8-sig") as fh:
        w = csv.writer(fh)
        w.writerow(["College", "Program Control Number", "Program Status", "Course Status", "CollegeCode"])
        w.writerow(["East LA", "N1", "Active", "Active", "111"])
    spaced = C.read_fresh(sp)
check(spaced and spaced[0]["ProgramControlNumber"] == "N1" and spaced[0]["CollegeCode"] == "111",
      "a spaced-header download reads under the July file's column names")
# A download with the college's name only takes the July code that shares the most control numbers.
named = [{"College": "East LA", "ProgramControlNumber": cn, "CollegeCode": ""} for cn in ("K0", "R1", "N1")]
voted = C.infer_codes(named, july)
check(voted == {"East LA": "111"} and all(r["CollegeCode"] == "111" for r in named),
      "a name-only download votes its code from July control numbers (got %r)" % voted)

members = [("Alpha", cn) for cn in ("K0", "N1", "R1", "T1", "P1", "X1", "Z9")] + [("Gamma", "G1")]
codes = {"Alpha": "111", "Beta": "222", "Gamma": "333"}
reasons = {("Alpha", "N1"): "cn_absent", ("Alpha", "R1"): "courses_all_retired"}
r = C.compare(members, codes, july, fresh, reasons)
alpha = {c["college"]: c for c in r["colleges"]}.get("Alpha")
check(alpha is not None, "Alpha, whose code the fresh file holds, is compared")
v = {p["control_number"]: p["verdict"] for p in (alpha or {}).get("programs", [])}
check(v.get("N1") == "unlocked", "absent in July, kept courses in the fresh file: unlocked (got %r)" % v.get("N1"))
check(v.get("T1") == "unlocked", "Active - Teachout Only program with an Approved course: unlocked")
check(v.get("R1") == "courses_not_kept", "only Inactive courses: not unlocked (got %r)" % v.get("R1"))
check(v.get("P1") == "program_not_kept", "a Draft program: not unlocked (got %r)" % v.get("P1"))
check(v.get("X1") == "other_college_only", "under another college's code: not unlocked (got %r)" % v.get("X1"))
check(v.get("K0") == "kept_in_both", "a list July already kept is not unlocked (got %r)" % v.get("K0"))
check(v.get("Z9") == "absent", "named nowhere: absent")
check(alpha and alpha["unlocked"] == 2 and r["unlocked"] == 2, "exactly N1 and T1 unlock")
check(alpha and alpha["members"] == 7, "Alpha's seven members compared")
check(alpha and (alpha["rows_july"], alpha["rows_fresh"]) == (2, 6), "row counts per college, July and fresh")
check("Gamma" not in {c["college"] for c in r["colleges"]}, "a college the fresh file lacks is not compared")
check(alpha and alpha["by_reason"].get("cn_absent") == {"unlocked": 1}, "verdicts tallied by the July reason")
check(alpha and "reason not recorded" in alpha["by_reason"], "a member with no diagnosis reason says so")
check(r["unmapped_fresh_codes"] == [], "every fresh code maps to a census college here")
text = C.report(r, "fixture")
check("| Alpha | 111 | 2 | 6 |" in text and "2 unlocked" in text, "the Markdown report carries the counts")

# The fetcher's picker: the placeholder dropped, MCF_COLLEGES by value or text, alternatives in order.
items = [{"i": 0, "text": "Select a College", "value": ""}, {"i": 1, "text": "Allan Hancock", "value": "611"},
         {"i": 2, "text": "East Los Angeles", "value": "748"}, {"i": 3, "text": "Sierra", "value": "271"}]
got, miss = F.pick_colleges(items, None, 2)
check([g["value"] for g in got] == ["611", "748"], "no MCF_COLLEGES: the first N real colleges")
got, miss = F.pick_colleges(items, ["999|east los", "271", "Nowhere"])
check([g["value"] for g in got] == ["748", "271"] and miss == ["Nowhere"], "MCF_COLLEGES by text, value, a miss")
check(F.robots_allows("") and not F.robots_allows("User-agent: *\nDisallow: /Courses/"),
      "robots.txt: empty allows, a /Courses/ disallow stops")

if failures:
    print("FAIL %d of %d" % (len(failures), checks[0]))
    for f in failures:
        print("  - " + f)
    sys.exit(1)
print("ok %d checks" % checks[0])
