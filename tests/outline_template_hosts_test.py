#!/usr/bin/env python3
"""Imperial Valley College's and Madera Community College's curriQunet outlines (S880, trials 52115200890 and
52115204957, 12 of 12 pages each).

What has to stay true:
  - Imperial Valley's lead-in is a lead-in, never its first outcome, and "IV. MEASURABLE COURSE OBJECTIVES:" is read;
  - Madera's outcomes under "Course Student Learning Outcomes (CSLO)" are read, one for each "Expected SLO Performance"
    line however the outcome wraps, and its "Course Objectives" label never stands in an objective;
  - Madera's own word on its credit for prior learning addendum is kept, and its authors are never filed;
  - an outline whose list is empty files an empty list;
  - another host's row is untouched, and no other host's fingerprint moves.
Run from the repo root: python3 tests/outline_template_hosts_test.py
"""
import importlib.util
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("read", os.path.join(ROOT, "kb", "_course_outcomes_read.py"))
read = importlib.util.module_from_spec(spec)
spec.loader.exec_module(read)

fails, count = [], [0]


def check(msg, cond, detail=None):
    count[0] += 1
    print(("ok   " if cond else "FAIL ") + msg + ("" if cond or detail is None else " (%s)" % (detail,)))
    if not cond:
        fails.append(msg)


IMPERIAL = "https://imperial.curriqunet.com/Report/Course/GetReport/1?reportId=9"
MADERA = "https://madera.curriqunet.com/Report/Course/GetReport/1?reportId=504"

IVC = """III. GRADING CRITERIA:
Letter Grade Only
IV. MEASURABLE COURSE OBJECTIVES:
Upon satisfactory completion of the course, students will be able to:
Demonstrate knowledge of the accounting environment.
Analyze transactions using the accounting equation.
1. Post transactions.
V. CORE CONTENT:
Lecture Outline
IX. TEXTBOOK(S) AND SUPPLEMENT(S):
None
X. STUDENT LEARNING OUTCOMES:
Upon course completion, the successful student will have acquired new skills, knowledge, and or attitudes as demonstrated by being able to:
Demonstrate knowledge of accounting concepts to analyze, journalize, and post transactions.
Students will be able to prepare a bank reconciliation statement.
XI. ADDENDUM:

Online Hybrid (51% or more of course is held on-campus)
"""
r = read.host_template_outline({"status": 200, "report": IMPERIAL, "outcomes": ["Upon course completion, ..."], "why_none": "x"}, IVC)
check("Imperial Valley: the two outcomes, and the lead-in kept as the lead-in",
      r["outcomes"] == ["Demonstrate knowledge of accounting concepts to analyze, journalize, and post transactions.",
                        "Students will be able to prepare a bank reconciliation statement."]
      and r["lead"].startswith("Upon course completion") and "why_none" not in r, r["outcomes"])
check("Imperial Valley: the three measurable objectives, a list number taken off",
      r["objectives"] == ["Demonstrate knowledge of the accounting environment.",
                          "Analyze transactions using the accounting equation.", "Post transactions."]
      and r["objectives_heading"] == "MEASURABLE COURSE OBJECTIVES", r["objectives"])
check("Imperial Valley: the heading is filed without its number", r["heading"] == "STUDENT LEARNING OUTCOMES", r["heading"])

MAD = """Course Outline of Record
Author(s)
Someone, Named
Credit for Prior Learning Addendum %s
Learning Outcomes and Objectives
Objectives
Part 1

Course Objectives Describe the diverse perspectives that have shaped our understanding.
Part 2
Course Objectives Conduct simple laboratory experiments and run simulation programs on computers that enhance
their understanding.
Course Student Learning Outcomes (CSLO)
Apply fundamental proving techniques of discrete mathematics in computer science.
These techniques include proof by induction.
Expected SLO Performance (1-99) 100
Write programs to implement various algorithms.
Expected SLO Performance (1-99)
Content Outline
Lecture Content Outline Part - II
Introduction
"""
r = read.host_template_outline({"status": 200, "report": MADERA, "outcomes": []}, MAD % "Yes")
check("Madera: one outcome for each performance line, a wrapped one kept whole",
      r["outcomes"] == ["Apply fundamental proving techniques of discrete mathematics in computer science. These techniques "
                        "include proof by induction.", "Write programs to implement various algorithms."] and r["shape"] == "list",
      r["outcomes"])
check("Madera: objectives of both parts, their label taken off, a wrapped one kept whole",
      r["objectives"] == ["Describe the diverse perspectives that have shaped our understanding.",
                          "Conduct simple laboratory experiments and run simulation programs on computers that enhance "
                          "their understanding."], r["objectives"])
check("Madera: the college's word on its addendum is kept, yes or no, and missing when the page prints none",
      r["cpl_addendum"] == "Yes" and read.host_template_outline({"status": 200, "report": MADERA}, MAD % "No")["cpl_addendum"] == "No"
      and read.host_template_outline({"status": 200, "report": MADERA}, "Content Outline")["cpl_addendum"] is None)
check("Madera: its outline names authors, so a read files parsed fields only", read.outcomes_only(MADERA) and "Someone" not in str(r))
bare = read.host_template_outline({"status": 200, "report": MADERA, "outcomes": ["a guess"]},
                                  "Objectives\nPart 2\nCourse Student Learning Outcomes (CSLO)\nContent Outline\nTopic")
check("an outline whose lists are empty files empty lists, never the base parse's guess",
      bare["outcomes"] == [] and bare["objectives"] == [] and bare["shape"] == "none" and bare["fingerprint"] is None, bare)
gone = {"status": 404, "report": MADERA, "outcomes": []}
check("a page that did not answer comes back as it was", read.host_template_outline(gone, MAD % "No") is gone)
other = {"status": 200, "report": "https://sjcc.curriqunet.com/Report/1?reportId=352", "outcomes": ["kept"]}
check("another college's row comes back as it was", read.host_template_outline(other, IVC) is other)
check("a full read hands both colleges' page text to this step", read.needs_page_text(IMPERIAL) and read.needs_page_text(MADERA))

base = read.parser_fingerprint("https://sjcc.curriqunet.com/")
mine = read.parser_fingerprint(IMPERIAL), read.parser_fingerprint(MADERA)
keep = read.TEMPLATE_BY_HOST["madera.curriqunet.com"]["close"]
read.TEMPLATE_BY_HOST["madera.curriqunet.com"]["close"] = r"^Never$"
check("a change to one college's rule moves its own fingerprint alone",
      read.parser_fingerprint(MADERA) != mine[1] and read.parser_fingerprint(IMPERIAL) == mine[0]
      and read.parser_fingerprint("https://sjcc.curriqunet.com/") == base)
read.TEMPLATE_BY_HOST["madera.curriqunet.com"]["close"] = keep

print("outline_template_hosts_test.py: %d/%d checks passed" % (count[0] - len(fails), count[0]))
sys.exit(1 if fails else 0)
