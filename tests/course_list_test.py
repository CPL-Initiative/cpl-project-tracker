#!/usr/bin/env python3
"""kb/course_list.py is the one place the course list is read: MAP's export as it stands, then the courses that programs
name and the export lacks (docs/plans/missing_courses_plan.md). Run: python3 tests/course_list_test.py"""
import datetime
import glob
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import course_list as C  # noqa: E402
from openpyxl import Workbook, load_workbook  # noqa: E402

fails = 0


def check(ok, label):
    global fails
    fails += 0 if ok else 1
    print(("ok   " if ok else "FAIL ") + label)


tmp = tempfile.mkdtemp(prefix="course_list_")
sheet, extra = os.path.join(tmp, "list.xlsx"), os.path.join(tmp, "additions.csv")
book = Workbook()
page = book.active
HELD = [("A College", "CCC000000001", "MATH", 119, "Elementary Statistics", 3, "Credit", None, "1701.00: Mathematics",
         None, None, None),
        ("A College", "CCC000000002", "FIRE", "101.5", "Fire Protection", 0.5, "Credit", None, None, "FIRE 100 X", "A text.",
         None),
        ("B College", None, None, "7", "A course with no number", None, None, None, None, None, None, None)]
page.append(C.COLUMNS)
for r in HELD:
    page.append(r)
book.save(sheet)


def write(*lines, head=None):
    with open(extra, "w", encoding="utf-8") as fh:
        fh.write("\n".join([",".join(head or C.COLUMNS + C.EXTRA)] + [",".join(x) for x in lines]) + "\n")


def line(**over):
    base = dict(zip(C.COLUMNS, ("A College", "CCC000000009", "STAT", "C1000", "Introduction to Statistics", "4", "Credit", "",
                                "1701.00", "", "", "STAT C1000")))
    base.update(card="STAT C1000", beside="", evidence="common course number", confidence="95", flag="", source="Program Course File 2026-07-16")
    base.update(over)
    return [base[k] for k in C.COLUMNS + C.EXTRA]


# ── a workbook whose columns moved ──
moved = Workbook()
moved.active.append(C.COLUMNS[:7] + C.COLUMNS[8:])
moved.save(os.path.join(tmp, "moved.xlsx"))
try:
    list(C.rows(os.path.join(tmp, "moved.xlsx"), os.path.join(tmp, "none.csv")))
    said = ""
except ValueError as e:
    said = str(e)
check("the columns are College" in said, "an export with a column missing stops the reader, which would read each cell as the next one's")

# ── the saved copy of a workbook's rows (S881) ──
kinds = lambda rows: [tuple((type(v).__name__, v) for v in r) for r in rows]
check(kinds(C.sheet_rows()) == kinds(C._opened(C.SHEET)) and os.path.exists(C.saved_copy(C.SHEET)),
      "the saved copy of the state's list gives every row openpyxl gives, value for value and kind for kind")
(over, C.SAVED_OVER), (temp, tempfile.tempdir) = (C.SAVED_OVER, 0), (tempfile.tempdir, tmp)     # the small ones, in this test's folder
check(kinds(C.sheet_rows(sheet)) == kinds(C._opened(sheet)) and os.path.exists(C.saved_copy(sheet)), "so does a small one, once it is saved")
other, changed = os.path.join(tmp, "other.xlsx"), load_workbook(sheet)
changed.worksheets[0]["E2"] = "Another title"
changed.save(other)
check(C.saved_copy(other) != C.saved_copy(sheet) and [r[4] for r in C.sheet_rows(other)][1] == "Another title",
      "a changed workbook has a copy of its own, so no reader meets the old one")
changed.worksheets[0]["E2"] = datetime.datetime(2026, 12, 31)
changed.save(other)
check([r[4] for r in C.sheet_rows(other)][1] == datetime.datetime(2026, 12, 31) and not glob.glob(C.saved_copy(other) + "*"),
      "a value the copy cannot hold leaves no copy, and the workbook itself is read")
C.SAVED_OVER, tempfile.tempdir = over, temp

write()
got = list(C.rows(sheet, extra))
check([tuple(r) for r, _ in got] == HELD and all(x is None for _, x in got),
      "the export's rows come through unchanged and in their order, and an empty file adds none")

write(line(), line(CourseControlNumber="CCC000000001", CourseTitle="A newer copy"), line(CourseControlNumber="CCC000000010", UnitValue="1.5"))
got = list(C.rows(sheet, extra))
check(len(got) == 5 and got[3][0][:4] == ("A College", "CCC000000009", "STAT", "C1000") and got[3][0][11] == "STAT C1000",
      "an addition follows the export's rows, in the export's columns")
check(got[3][1] == {"card": "STAT C1000", "beside": "", "evidence": "common course number", "confidence": "95", "flag": "",
                    "source": "Program Course File 2026-07-16"}, "an addition carries its card, its evidence and its source")
check(got[3][0][5] == 4 and got[4][0][5] == 1.5 and got[3][0][9] is None, "units read as numbers, a blank cell as None")
check(all(r[1] != "CCC000000001" or x is None for r, x in got), "a number the export holds is never added a second time")
write(line(CourseControlNumber=" ccc000000001 "), line(CourseControlNumber="ccc000000011", TopCode="1701.00: Mathematics"))
got = list(C.rows(sheet, extra))
check(len(got) == 4 and got[3][0][1] == "CCC000000011", "whatever its case and its spaces, a number is one number")
check(got[3][0][8] == "1701.00: Mathematics" and type(got[3][0][8]) is type(HELD[0][8]) and got[3][0][9] is None,
      "a TOP code reads as text, as the export gives it, and a blank C-ID as None")

BAD = {"no college": dict(College=""), "no control number": dict(CourseControlNumber=""), "no title": dict(CourseTitle=""),
       "no source": dict(source=""), "is not on the list": dict(evidence="a guess"), "no card, no course beside it and no flag": dict(card=""),
       "a new code with no course beside it": dict(evidence="same course under a new code"),
       "confidence": dict(confidence="101")}
for why, over in BAD.items():
    write(line(**over))
    try:
        C.additions(extra)
        check(False, "a line is refused: " + why)
    except ValueError as e:
        check(why in str(e) and "line 2" in str(e), "a line is refused, with its place and its reason: " + why)
write(line(), line())
try:
    C.additions(extra)
    check(False, "a number listed twice is refused")
except ValueError as e:
    check("listed twice" in str(e), "a number listed twice is refused")
write(head=C.COLUMNS)
try:
    C.additions(extra)
    check(False, "a file with other columns is refused")
except ValueError as e:
    check("the columns are" in str(e), "a file with other columns is refused")

real = load_workbook(C.SHEET, read_only=True)
check(tuple(next(real[real.sheetnames[0]].iter_rows(values_only=True, max_row=1))) == C.COLUMNS,
      "the export's own header is the twelve columns named here")
real.close()

# The committed additions, against the export they are added to.
ours = C.additions()
listed, codes = {}, set()
for r, x in C.rows():
    if x is None and r[1]:
        listed.setdefault(" ".join(str(r[1]).split()).upper(), str(r[0]).strip())
        codes.add((str(r[0]).strip(), re.sub(r"[^A-Z0-9.]", "", ("%s%s" % (r[2] or "", r[3] or "")).upper())))
again = [a["CourseControlNumber"] for a in ours if a["CourseControlNumber"] in listed]
check(not again, "no committed addition repeats a number the export holds: %s" % again[:3])
lost = [a["CourseControlNumber"] for a in ours if a["beside"] and listed.get(a["beside"]) != a["College"]]
check(not lost, "each course an addition stands beside is in the export, at the same college: %s" % lost[:3])
held = [a["CourseControlNumber"] for a in ours
        if (a["College"], re.sub(r"[^A-Z0-9.]", "", (a["Subject"] + a["Course_Number"]).upper())) in codes]
check(not held, "no addition takes a code the college's own list already gives a course: %s" % held[:3])
chain = [a["CourseControlNumber"] for a in ours if a["beside"] in {b["CourseControlNumber"] for b in ours}]
check(not chain, "no addition stands beside another addition: %s" % chain[:3])
print("     committed additions: %d" % len(ours))

# Every reader still on the spreadsheet alone, by name. Convert one when you touch it, and take it off this list. A new
# reader goes through kb/course_list.py, or the courses added there stay unseen in one more place.
ALONE = set("""
chatbox/build_coci_offerings.py docs/cip_prototype/extract_proto_v3.py
kb/_analyze_witness_kinship.py kb/_apply_crossdisc_remint.py kb/_audit_control_number_claims.py
kb/_audit_subject_map.py kb/_build_cip_crosswalk.py kb/_build_cip_fitcheck.py
kb/_build_college_courses.py kb/_build_commons_data_status.py kb/_build_course_top_consensus.py
kb/_build_cpl_pathway_ccr.py kb/_build_esl_fold_spotcheck.py kb/_build_noncredit_categories.py
kb/_build_noncredit_mirror_pairs.py kb/_build_program_course_graph.py kb/_build_retired_cards.py
kb/_card_descriptions.py kb/_course_id_route_census.py kb/_crossdisc_dryrun.py
kb/_file_found_subject_titles.py kb/_join_cid_articulations.py kb/_laccd_elumen_read.py kb/_mid_titles.py
kb/_overmerge_dryrun.py kb/_prefix_alias_census.py kb/_reclustering_s648_dryrun.py kb/_remint_apply.py
kb/_remint_dryrun.py kb/_sister_outcomes.py kb/_suggest_unclassified.py kb/coci_campus_letter.py
tmc/_build_college_adts.py tmc/_build_college_courses.py
""".split())
names = subprocess.run(["git", "ls-files", "*.py"], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split()
text = {n: open(os.path.join(ROOT, n), encoding="utf-8", errors="replace").read() for n in names
        if n not in ("kb/course_list.py", "kb/_course_list_additions.py", "tests/course_list_test.py")}
found = {n for n, t in text.items() if "coci_course_list" in t and "course_list.rows(" not in t}
check(not found - ALONE, "no new file reads the spreadsheet alone: %s" % (sorted(found - ALONE) or "none"))
check(not ALONE - found, "the list names no file that has moved on: %s" % (sorted(ALONE - found) or "none"))
builder = open(os.path.join(ROOT, "excel_to_dashboard.py"), encoding="utf-8").read()
check("_course_list.rows(raw_xlsx, " in builder and "_load_wb(raw_xlsx" not in builder,
      "the morning build takes its courses through kb/course_list.py")

# The committed receipts, read once (kb/receipts_once.py): the same paths a glob gives, and a changed file is read again.
import glob  # noqa: E402
import json  # noqa: E402
import tempfile  # noqa: E402
sys.path.insert(0, os.path.join(ROOT, "kb"))
import receipts_once  # noqa: E402
for pattern in ("program_requirement_records_*.json", "*s881*.json", "program_*_2026-12-3[01]*.json", "no_such_receipt_*.json"):
    check(receipts_once.files(receipts_once.RECEIPTS, pattern) == sorted(glob.glob(os.path.join(receipts_once.RECEIPTS, pattern))),
          "receipts_once lists what glob lists for %s" % pattern)
with tempfile.TemporaryDirectory() as tmp:
    one = os.path.join(tmp, "a_1.json")
    for i, body in enumerate(({"n": 1}, {"n": 22})):
        with open(one, "w", encoding="utf-8") as f:
            json.dump(body, f)
        os.utime(one, ns=(10 ** 18 + i, 10 ** 18 + i))
        check(receipts_once.load(one) == body, "a receipt that changed is read again (%d)" % i)
    check(receipts_once.files(tmp, "a_*.json") == [one], "another folder is listed fresh")

print("%d failure(s)" % fails)
sys.exit(1 if fails else 0)
