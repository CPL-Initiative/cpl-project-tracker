#!/usr/bin/env python3
"""kb/_course_list_additions.py lists the courses active programs name that MAP's export leaves out. Small tables stand in
for the state's files here, so each rule is held by the case it was written for (December 30, 2026: thirty lines read by
hand found a nursing course beside a dental one and an apprenticeship beside the course everyone takes).
Run: python3 tests/course_list_additions_test.py"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "kb"))
import _course_list_additions as A  # noqa: E402

fails = 0


def check(ok, label):
    global fails
    fails += 0 if ok else 1
    print(("ok   " if ok else "FAIL ") + label)


common = {"CDEV C1000", "ARTH C1100"}
SPLIT = {("CDEVC1000", ()): ("CDEV", "C1000"), ("DANC1403", ()): ("DANC", "1403"), ("SOCI132H", ()): ("SOCI", "132H"),
         ("ARTHV02F", ("V",)): ("ARTH", "V02F"), ("NURS1415", ("V",)): ("NURS", "1415")}
for (code, letters), want in SPLIT.items():
    got = tuple(A.split_code(code, common, letters))
    check(got == want, "%s splits as %s %s: %s" % ((code,) + want + (got,)))
check(A.kind(None) is None and A.kind("Credit Course") == "credit" and A.kind("Other Noncredit Enhanced Funding") == "noncredit",
      "a blank credit type is unknown, neither credit nor noncredit")
check(A.stop("Clinical Practicum II") and A.stop("Work Experience") and not A.stop("Pharmacology"),
      "practicums and work experience stay off the common courses, as the seeding rule has it")

# make(), on a college of its own. (number, code, title, credit type) of what its programs name; the list's courses under it.
NAMED = [("N1", "ARTHC1100", "Survey of Art", "Y"), ("N2", "ITIS80", "Introduction to Database", "Y"),
         ("N3", "NURS1415", "Pharmacology", "Y"), ("N4", "ECAP9756", "Child Growth", "Y"), ("N5", "SOCI141H", "Race Relations", "Y"),
         ("N6", "COSM22N", "Cosmetology", "K"), ("N7", "ENGR5", "Statics", "Y"), ("N8", "NURS203", "Nursing Practicum", "Y"),
         ("N9", "DA662", "Dental Radiography", "Y"), ("N10", "CDEV99", "Never Taught Before", "Y")]
LIST = [("L1", "ART 10", "Survey of Art", "Credit Course"), ("L2", "CIS 80", "Introduction to Database", "Credit Course"),
        ("L3", "DNTL 2131", "Pharmacology", "Credit Course"), ("L4", "ECD 56", "Child Growth", "Credit Course"),
        ("L5", "SOC 7H", "Race Relations", "Credit Course"), ("L6", "HIST 9H", "Race Relations", "Credit Course"),
        ("L7", "COSM 22", "Cosmetology", "Credit Course"), ("L8", "ENGR 5", "Statics", "Credit Course"),
        ("L9", "NURS 103", "Nursing Practicum", "Credit Course"), ("L10", "DA 66.2", "Dental Radiography", None)]
A.program_rows = lambda: [dict(ProgramStatus="Active", CourseStatus="Active", CourseControlNumber=n, CollegeCode="1", CrsId=c, Title=t,
                               CourseClassificationCode=k, TopCode="", ProgramControlNumber="P" + n) for n, c, t, k in NAMED] + [
    dict(ProgramStatus="Inactive", CourseStatus="Active", CourseControlNumber="N11", CollegeCode="1", CrsId="OLD1", Title="Survey of Art",
         CourseClassificationCode="Y", TopCode="", ProgramControlNumber="P11"),
    dict(ProgramStatus="Active", CourseStatus="Deleted", CourseControlNumber="N12", CollegeCode="1", CrsId="OLD2", Title="Survey of Art",
         CourseClassificationCode="Y", TopCode="", ProgramControlNumber="P12")]
rows = [dict(number=n, code=c, title=t, credit=k) for n, c, t, k in LIST]
by_title = {}
for o in rows:
    by_title.setdefault(("A College", A.fold(o["title"])), []).append(o)
A.read_export = lambda: ({o["number"] for o in rows}, {("A College", A.code_key(o["code"])): o for o in rows}, by_title, {}, {})
A.cards_by_number = lambda: {"L2": ["ITIS 180"], "L3": ["DENT M1001"], "L5": ["SOCI M1"], "L6": ["HIST M1"], "L10": ["DENT M2"]}
A.college_names, A.fall_rows = (lambda held: {"1": "A College"}), dict
A.apprentice = lambda number, subject, college: subject == "ECAP"
lines, why = A.make()
got = {r["CourseControlNumber"]: r for r in lines}
left = {x[0]: reason for reason, items in why.items() for x in items}
check(set(got) == {"N1", "N2", "N9"}, "three of ten get a line: %s" % sorted(got))
check(got["N1"]["card"] == "ARTH C1100" == got["N1"]["CommonCourseNumber"] and not got["N1"]["beside"],
      "a common course number carries its own card, whatever its title matches")
check((got["N2"]["beside"], got["N2"]["card"], got["N2"]["confidence"], got["N2"]["flag"]) == ("L2", "ITIS 180", "90", "continues CIS 80"),
      "a course under a new code stands beside the one it continues")
check((got["N9"]["beside"], got["N9"]["confidence"]) == ("L10", "95"),
      "the same code without its decimal point is the surest kind, and a blank credit type does not stop it")
for n, words in {"N3": "the title alone", "N4": "apprenticeship", "N5": "more than one card", "N6": "no course of that title",
                 "N7": "holds that code", "N8": "seeding rule", "N10": "no course of that title"}.items():
    check(n not in got and words in left.get(n, ""), "%s gets no line, with its reason: %s" % (n, left.get(n)))
check(not {"N11", "N12"} & (set(got) | set(left)), "a closed program's course and a deleted course are not asked for")

print("%d failure(s)" % fails)
sys.exit(1 if fails else 0)
