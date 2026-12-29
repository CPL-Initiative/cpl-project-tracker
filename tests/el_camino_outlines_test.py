#!/usr/bin/env python3
"""El Camino College's course outline PDFs, read from the curriculum committee's ten lists (S880, 2026-12-29).

The lists join a course and its term with an underscore ("DANC 163_COR Fall 2019.pdf"). The index's own rule read such a
link as a course FALL 2019, so the read of December 10 never asked for those outlines, and 472 courses of Active programs
held no outcome. kb/_course_outcomes_elcamino.py reads the lists, the outlines and the gate.

WHAT THIS GUARDS:
  (1) every link of the lists names its course, whatever joins it to its term, and never a term; the file of the later
      term is a course's outline, a Word file and a link that opens no file are named, and the courses only the State's
      file names, a misplaced file's own course and a course the college moved to another subject are asked for;
  (2) the parser, on both forms the college uses: a statement and never its short name, the left column's labels and an
      objective's assessment methods left out, a project course's note told from an empty section;
  (3) an outline files outcomes only for the course it prints, by its code or by its number and title;
  (4) a trial files no line of the heading that may name a person, and what it files parses to the same row;
  (5) a new-only read counts the outlines of December 10 as held, and not the ones that held a label alone;
  (6) the gate: the filed trial, parsed by the current parser, reads the same as the outcomes already held;
  (7) the rows of the full read: each course once, every empty row with its reason, no address and no page words.
Run: python3 tests/el_camino_outlines_test.py
"""
import glob
import importlib.util
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
SLUG, URL = "el_camino", "https://www.elcamino.edu/academic-senate/college-curriculum-committee/course-outlines-of-record/"
FAILS, N = [], [0]


def load(name, rel):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, rel))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def check(what, ok, got=None):
    N[0] += 1
    if not ok:
        FAILS.append(what)
    print(("ok   " if ok else "FAIL ") + what + ("" if ok or got is None else "  -- got %r" % (got,)))


R = load("reader", "kb/_course_outcomes_read.py")
I = R.index_mod
if not hasattr(R, "elcamino"):
    print("FAIL (1) the outcomes reader knows no road to El Camino College's outlines")
    print("     the index reads its link 'DANC 163_COR Fall 2019.pdf' as the course %r" % I.link_code("DANC 163_COR Fall 2019.pdf"))
    sys.exit(1)
E = R.elcamino

# (1) The lists.
doc = lambda text, name=None: {"text": text, "href": URL + "arts/docs/" + (name or text).replace(" ", "%20")}
pages = [{"url": URL + "arts/", "links": [
    doc("DANC 163_COR Fall 2019.pdf"), doc("JAPA 21", "JAPA-21_FALL 2021.pdf"), doc("MUSI 222abcd COR_effective FA 2025", "MUSI 222abcd COR.pdf"),
    doc("C H 1 COR_effective FA 2021", "C H 1 COR.pdf"), doc("CH 1.pdf"), doc("ARTH C1200 COR_effective FA 2026", "ARTH C1200.pdf"),
    doc("RC 176_COR Spring 2020.pdf"), doc("RC 176 COR_effective FA 2025", "RC 176 COR_effective FA 2025.pdf"),
    doc("CIS 11 COR_effective FA 2023", "CIS 11 COR.docx"), doc("RE 13 COR_effective FA 2026", "RE 14A COR_effective FA 2026.pdf"),
    doc("AHIS 101_COR Spring 2020.pdf"), doc("AHIS 208_COR Spring 2020.pdf"), doc("ART 208 COR_effective FA 2026", "ART 208.pdf"),
    {"text": "ASL 130 COR_effective FA 2026", "href": URL + "arts/ASL%20130%20COR_effective%20FA%202026.pdf"},
    {"text": "PHYS 1A_COR Spring 2021.pdf", "href": URL + "arts/"},
    {"text": "Curriculum handbook", "href": URL + "docs/handbook.pdf"}]}]
index, no_code = I.link_list_index(pages, URL)
check("(1) a course and its term joined by an underscore read as the course, never as FALL 2019",
      "DANC 163" in index and "JAPA 21" in index and not any(re.match(r"(FALL|SPRING|FA|SP) ", c) for c in index), sorted(index))
check("(1) a course taken four times, a subject printed in letters apart and a common number each keep their own code",
      {"MUSI 222ABCD", "CH 1", "ARTH C1200"} <= set(index) and I.link_code("MUSI 222abcd COR") != "MUSI 222ABCD", sorted(index))
check("(1) of two files the one of the later term is the outline, the other kept beside it",
      index["RC 176"][0]["reports"][0].endswith("FA%202025.pdf") and len(index["RC 176"][0]["also"]) == 1
      and index["CH 1"][0]["list_term"] == "fall 2021", index["RC 176"])
check("(1) a Word file is named unread and never asked for", not index["CIS 11"][0]["reports"] and "Word" in index["CIS 11"][0]["why_unread"])
check("(1) a link that opens another course's file says so, and that course is asked for by its file's name",
      index["RE 13"][0]["file_code"] == "RE 14A" and index["RE 14A"][0]["reports"] == index["RE 13"][0]["reports"], index["RE 13"])
check("(1) a file that stands beside docs/ is an outline too", index.get("ASL 130"), sorted(index))
check("(1) a course the list holds under another subject, with the same number and title, is asked for by that outline",
      index["ART 101"][0]["listed_as"] == "AHIS 101" and index["ART 101"][0]["reports"] == index["AHIS 101"][0]["reports"]
      and "listed_as" not in index["ART 208"][0], (index.get("ART 101"), index.get("ART 208")))
check("(1) a link that names an outline and opens the list page itself is named",
      [x["code"] for x in E.links_without_file(pages, I.LINK_LIST_HOSTS[E.HOST]["outline"])] == ["PHYS 1A"],
      E.links_without_file(pages, I.LINK_LIST_HOSTS[E.HOST]["outline"]))
check("(1) a list page of the committee is a subject page, and the handbook beside the lists is no outline",
      I.LINK_LIST_HOSTS[E.HOST]["subject"].match(E.ROOT + "arts/") and not no_code
      and not any("handbook" in str(v) for v in index.values()), no_code)
listed, left = E.listed_courses(["DANC 163"], {"MUSI 257ABCD": [{"reports": ["u"], "list_term": None, "file_code": None}],
                                             "DANC 287ABCD": [{"reports": ["v"], "list_term": None, "file_code": None}]})
check("(1) an Active-program course only the State's file names is asked for by the list's file, the rest left out by name",
      any(E.key(c["code"]) == "DANC287ABCD" and c["report"] == "v" and c["college_from_file"] and not c["named_by"] for c in listed)
      and left and all(x["why"] for x in left), (listed[:1], left[:1]))

# (2) The parser.
OLDER = """El Camino College
COURSE OUTLINE OF RECORD - Approved
I. GENERAL COURSE INFORMATION
Subject and Number: Mathematics 170
Descriptive Title: Trigonometry
Originator: Firstname Lastname
II. OUTCOMES AND OBJECTIVES
A. COURSE STUDENT LEARNING OUTCOMES (The course student learning outcomes are listed below, along with a
representative assessment method for each. Student learning outcomes are not subject to review.)
SLO #1 Understanding Trigonometric Functions
Students will explain and demonstrate basic
trigonometric concepts and definitions.
SLO #2 Solving Problems
Students will solve application problems.
The above SLOs were the most recent available SLOs at the time of course review.
B. Course Student Learning Objectives (The major learning objective for students enrolled in this course are listed
below, along with a representative assessment method for each)
1. Define trigonometric functions using the unit circle.
Homework Problems
2. Graph the functions and
their inverses.
Other (specify)
Any or all of the exams above.
\u25aa Quizzes
3. Prove identities.
Objective Exams
III. OUTLINE OF SUBJECT MATTER
1. Angles
Effective FA 2020 Page 2 of 6
"""
NEWER = """Course Acronym: ART
Course Number: 195
Descriptive Title: Portfolio Planning
Student Learning
Outcomes:
SLO #1 Portfolio
Student Learning
Outcomes:
Students will build a portfolio of their
own work.
Effective FA 2026   Page 3 of 5
SLO #2 Students will present the
portfolio to a panel.
Course
Objectives:
1. Select works for a purpose.
2. Photograph three-dimensional work.
Major
Topics:
I. Selection (4 hours, lecture)
1. Purpose
"""
a, b = E.outline_parse(OLDER), E.outline_parse(NEWER)
check("(2) the older form: a wrapped statement joined, its short name left out, the section ended at its closing line",
      a["outcomes"] == ["Students will explain and demonstrate basic trigonometric concepts and definitions.",
                        "Students will solve application problems."], a["outcomes"])
check("(2) an objective without the assessment methods printed under it, their own words included",
      a["objectives"] == ["Define trigonometric functions using the unit circle.", "Graph the functions and their inverses.",
                          "Prove identities."], a["objectives"])
check("(2) the newer form: the left column's labels, split over two lines or not, and a page's foot are no part of a statement",
      b["outcomes"] == ["Students will build a portfolio of their own work.", "Students will present the portfolio to a panel."]
      and b["objectives"] == ["Select works for a purpose.", "Photograph three-dimensional work."], b)
check("(2) the heading's course and the foot's term", (a["code_printed"], a["title_printed"], b["code_printed"], b["effective_term"])
      == ("Mathematics 170", "Trigonometry", "ART 195", "fall 2026"), (a["code_printed"], b["code_printed"], b["effective_term"]))
stars = E.outline_parse(NEWER.replace("Course Acronym: ART", "* Course Acronym:* ART").replace("Course Number: 195", "* Course Number:* 195"))
check("(2) stars around a label are no part of the code (December filed 45 outlines under '* Course Number:* 195' and the like)",
      stars["code_printed"] == "ART 195", stars["code_printed"])
study = E.outline_parse("Course Acronym: SPAN\nCourse Number: 99\nStudent Learning Outcomes are based on the scope of work described in the "
                        "Independent Study Project Proposal.\nCourse Objectives:\n1. Develop research skills.\nMajor Topics:\n")
check("(2) a project course's note is told from an empty section", study["study_note"] and not study["outcomes"] and study["objectives"])


# (3) One outline, one course.
def settle(text, **row):
    return E.settle({"code": "MATH 170", "title": "Trigonometry", "status": 200, "report": URL + "math/docs/x.pdf", **row}, text)


r = settle(OLDER)
check("(3) a subject spelled out ties by its number and title", len(r["outcomes"]) == 2 and r["confidence"] == E.CONFIDENCE
      and r["flags"] == [E.FLAG, "outline_effective_fall_2020"], (r["confidence"], r["flags"]))
r = settle(NEWER, code="ART 180", title="Two-Dimensional Design")
check("(3) a link that opens another course's outline files nothing and names it", not r["outcomes"] and "ART 195" in r["why_none"], r.get("why_none"))
r = settle(NEWER, code="ART 1950", title="Portfolio Planning")
check("(3) the same title under a new code is flagged at a lower confidence", r["outcomes"] and E.NEW_CODE_FLAG in r["flags"]
      and r["confidence"] == E.LOOSE_CONFIDENCE, r["flags"])
r = settle(NEWER, code="ART 195", title="Career Planning for Dancers")
check("(3) another title under the same code is flagged at a lower confidence", r["outcomes"] and E.TITLE_FLAG in r["flags"]
      and r["confidence"] == E.LOOSE_CONFIDENCE, r["flags"])
r = settle(NEWER.replace("Course Acronym: ART\nCourse Number: 195\n", ""), code="ART 195", title="Portfolio Planning", file_code="ART 195")
check("(3) a heading whose code this parser cannot read is flagged", r["outcomes"] and E.NO_CODE_FLAG in r["flags"], r["flags"])
r = settle("Course Acronym: SPAN\nCourse Number: 99\nStudent Learning Outcomes are based on the scope of work.\nCourse Objectives:\n1. Read.\n"
           "Major Topics:\n", code="SPAN 99", title=None)
check("(3) an outline with objectives and no outcome says why", not r["outcomes"] and r["objectives"] == ["Read."] and "project" in r["no_slos_why"], r)

# (4) What a trial files.
filed = R.outline_page_text(URL + "x.pdf", OLDER.replace("Prove identities.", "Prove identities."))
check("(4) no line of the heading that may name a person is filed, only its label", "Firstname Lastname" not in filed and "Originator: (left out)" in filed, filed[:300])
check("(4) the filed text parses to the same row", settle(filed) == settle(OLDER) and settle(E.filed_text(NEWER)) == settle(NEWER))
scan = {"code": "PE 277", "status": 200, "report": URL + "x.pdf", "shape": "none", "outcomes": [], "why_none": "the PDF printed no text pypdf could read"}
check("(4) a scan files an empty page and its row keeps its reason", E.filed_text(" \n") == "" and E.settle(scan, "") == scan)

# (5) What a new-only read asks for.
fake = {"url": URL, "host": SLUG, "index": index, "listed": listed}
held = R.held_outcomes(R.OUT_DIR, SLUG, URL, [SLUG])
december = json.load(open(glob.glob(os.path.join(R.OUT_DIR, "grok_" + SLUG, "read_*_p1of1.json"))[0]))
label_only = [x["code"] for x in december["rows"] if x.get("outcomes") and not any(E.bare(o) for o in x["outcomes"])]
codes = {k[0] for k in held}
check("(5) the outlines of December 10 count as held, and not the ones whose only outcome was the left column's label",
      len(codes) >= 550 and len(label_only) >= 13 and not set(label_only) & {x["code"] for x in december["rows"] if x["code"] in codes
      and not any(E.bare(o) for o in x.get("outcomes") or [])}, (len(codes), label_only))
check("(5) the college's list and the State's list are both asked for, each course with the file its link opens",
      [c for c in R.wanted_courses(fake, [SLUG]) if c["code"] == "RE 13"][0]["file_code"] == "RE 14A"
      and any(E.key(c["code"]) == "DANC287ABCD" for c in R.wanted_courses(fake, [SLUG])))
check("(5) the read stops at the host's first refusal", R.refused({"report": URL + "x.pdf", "status": 403, "access": "blocked"}))

# (6) The gate, on the filed trial.
fingerprint = R.parser_fingerprint(URL)
gate = E.held_recall(R.OUT_DIR, fingerprint)
check("(6) the newest trial, read by the current parser, reads the same as the outcomes already held", gate["ok"], gate)
check("(6) another parser's trial opens no full read", not E.held_recall(R.OUT_DIR, "another parser")["ok"])
trial = E.newest_trial(R.OUT_DIR)
if trial:
    folder = os.path.join(R.OUT_DIR, "trial_%s" % trial["run"])
    flat = lambda x: re.sub(r"\s+", "", x)
    again, printed, people = [], [], []
    for r in trial["rows"]:
        path = os.path.join(folder, R.page_stem(r) + ".txt")
        if r["status"] != 200 or not os.path.exists(path):
            continue
        text = open(path, encoding="utf-8").read()
        if R.settle_lists(E.settle(dict(r), text)) != r:
            again.append(r["code"])
        printed += [(r["code"], x) for x in r["outcomes"] + r["objectives"] if flat(x) not in flat(text)]
        people += [(r["code"], x) for x in re.findall(r"\S+@\S+|(?:Originator|Author|Created by)\s*:\s*(?!\(left out\))\S.*", text)]
    check("(6) each trial outline parses to the row filed from it", not again, again)
    check("(6) every filed statement stands in the outline's own text", not printed, printed[:3])
    check("(6) no filed page names a person or an address", not people, people[:3])

# (7) The rows of the full read.
reads = [json.load(open(p)) for p in sorted(glob.glob(os.path.join(R.OUT_DIR, SLUG, "read_*_p*of*.json")))]
rows = [r for d in reads for r in d["rows"]]
if rows:
    seen = [E.key(r["code"]) for r in rows]
    before = {k for k, v in E.held_rows(R.OUT_DIR).items() if v in december["rows"]}
    check("(7) the full read asked for each course once", len(set(seen)) == len(seen), len(seen) - len(set(seen)))
    check("(7) every row that prints nothing says why", all(r.get("outcomes") or r.get("why_none") or r.get("no_slos_why")
          or r["status"] != 200 for r in rows))
    good = [r for r in rows if r["status"] == 200 and r.get("chars")]
    check("(7) every row carries the source's flag and a confidence",
          all(E.FLAG in r["flags"] and 0 < r["confidence"] <= E.CONFIDENCE for r in good if "flags" in r))
    words = [(r["code"], x) for r in rows for x in r.get("outcomes") or [] if not E.bare(x) or x.lower() in E.COLUMN or "@" in x]
    check("(7) no outcome is a label, an address or a page's own words", not words, words[:3])
    check("(7) the read was filed by the parser the gate passed", {d["parser_fingerprint"] for d in reads} == {fingerprint},
          {d["parser_fingerprint"] for d in reads})

print("el_camino_outlines_test.py: %d/%d checks passed" % (N[0] - len(FAILS), N[0]))
sys.exit(1 if FAILS else 0)
