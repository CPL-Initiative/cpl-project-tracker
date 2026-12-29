#!/usr/bin/env python3
"""El Camino College's course outline PDFs, read from the curriculum committee's ten lists (S880, 2026-12-29).

The lists join a course and its term with an underscore ("DANC 163_COR Fall 2019.pdf"). The index's own rule read such a
link as a course FALL 2019, so the read of December 10 never asked for those outlines, and 472 courses of Active programs
held no outcome. kb/_course_outcomes_elcamino.py reads the lists, the outlines and the gate.

WHAT THIS GUARDS:
  (1) every link of the lists names its course, whatever joins it to its term, and never a term; the file of the later
      term is a course's outline, a Word file and a link that opens no file are named, and the courses only the State's
      file names, a misplaced file's own course and a course the college moved to another subject are asked for;
  (2) the parser, on both forms the college uses and on the oldest: a statement and never its short name, the left
      column's labels, the page's own notes and an assessment method left out, a project course's note told from an empty
      section, and a second look, from the same bytes, at a PDF whose text gives no outcome;
  (3) an outline files outcomes only for the course it prints, by its code or by its number and title;
  (4) a trial files no line of the heading that may name a person, what it files parses to the same row, and a full read
      keeps the same sections beside its rows, so they settle again with no page read;
  (5) a new-only read counts the outlines of December 10 as held, and not the ones that held a label alone;
  (6) the gate: the filed trial, parsed by the current parser, reads the same as the outcomes another reader filed;
  (7) the rows of the full read: each course once, every empty row with its reason, no address and no page words.
Run: python3 tests/el_camino_outlines_test.py
"""
import contextlib
import glob
import gzip
import importlib.util
import io
import json
import os
import re
import sys
import tempfile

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
# The other forms the trial of 100 outlines printed (run 52551349978).
STARRED = """Course Outline of Record
* PE Course Number:* 245*
* Descriptive Title:* Water Aerobics*
Student Learning Outcomes:
Students will demonstrate improvements in
cardiovascular fitness.
SLO #1 CV Fitness
Students will demonstrate improvements in flexibility.
SLO #2 Flexibility
SLO #3 Exercise Heart Rate
El Camino College
COURSE OUTLINE OF RECORD – Official
Students will calculate training heart rates.
(The major learning objectives for this course are listed below.B. Course Objectives
Course Objectives:
1. Identify safety hazards.
X. Outline of Subject Matter
(Topics should be detailed enough to enable an instructor to determine the major areas that should be covered.)
1. Super sub topic
Major Topics:
"""
c = E.outline_parse(STARRED)
check("(2) the starred form, which prints a statement above its SLO line: each statement whole, no short name, no page head and no note",
      c["outcomes"] == ["Students will demonstrate improvements in cardiovascular fitness.", "Students will demonstrate improvements in flexibility.",
                        "Students will calculate training heart rates."] and c["sure"] and c["objectives"] == ["Identify safety hazards."]
      and (c["code_printed"], c["title_printed"]) == ("PE 245", "Water Aerobics"), c)
SAME_LINE = """Subject: Biology
Course Number: 75
Descriptive Title: Introduction to Biotechnology
Student Learning Outcomes:
1. SLO #1 Knowledge: Students will be able to demonstrate knowledge of the
fundamental biotechnology concepts.
2. SLO #2 Career Proficiency: Student will demonstrate knowledge necessary to
select and develop careers.
Course Objectives: 1. Examine the ancient origins of biotechnology.
2. Analyze the structures of atoms.
Effective FALL 2023 Page 3 of
10
3. Describe mitosis.
4 Compare mitosis and meiosis.
5. Evaluate a diagnostic test.
Major Topics I. Introduction (1 hour, lecture)
"""
c = E.outline_parse(SAME_LINE)
check("(2) a section whose first words share its label's line, a numbered SLO line, a foot cut after 'of' and a number without its point",
      c["outcomes"] == ["Knowledge: Students will be able to demonstrate knowledge of the fundamental biotechnology concepts.",
                        "Career Proficiency: Student will demonstrate knowledge necessary to select and develop careers."]
      and c["objectives"] == ["Examine the ancient origins of biotechnology.", "Analyze the structures of atoms.", "Describe mitosis.",
                              "Compare mitosis and meiosis.", "Evaluate a diagnostic test."] and c["code_printed"] == "Biology 75", c)
NAMED = """Subject and Number: Sociology 101H
Descriptive Title: Honors Introduction to Sociology
A. COURSE STUDENT LEARNING OUTCOMES (The course student learning outcomes are listed below, along with a representative
assessment method for each)
1.
Sociological Concepts
Students will define sociological concepts.
2. Applying Relevant Principles: Students can identify the principles of a situation.
Other exams
3. Analysis of Content Students will be able to demonstrate analysis.
4. Upon completion of Dance 110 Students will perform.
B. Course Student Learning Objectives
(The major learning objective for students enrolled in this course are listed below)
1. Define sociology.
Essay exams
III.
OUTLINE OF SUBJECT MATTER
"""
c = E.outline_parse(NAMED)
check("(2) a short name on the number's line or run into its statement is left out, a phrase a sentence opens with is kept",
      c["outcomes"] == ["Students will define sociological concepts.", "Applying Relevant Principles: Students can identify the principles of a situation.",
                        "Students will be able to demonstrate analysis.", "Upon completion of Dance 110 Students will perform."]
      and c["objectives"] == ["Define sociology."], (c["outcomes"], c["objectives"]))
c = E.outline_parse("Course Acronym: MUSI\nCourse Number: 103A\nStudent Learning Outcomes:\nUpon completion of this course, students will be able to:\n"
                    "SLO #1 Triads\nspell the four types of triads.\nCourse Objectives:\nI. Learn the structures of music theory\n\u2022 Identify pitches\n"
                    "in four clefs\nII. Acquire an understanding of harmony\nIII. Develop aural skills\nMajor Topics:\n")
check("(2) a list numbered with Roman numbers and bullets, its third number no end of the section, and a lead sentence kept apart",
      c["objectives"] == ["Learn the structures of music theory", "Identify pitches in four clefs", "Acquire an understanding of harmony", "Develop aural skills"]
      and c["outcomes"] == ["Triads spell the four types of triads."] and c["lead"].endswith("able to:"), c)
study = E.outline_parse("Course Acronym: SPAN\nCourse Number: 99\nStudent Learning Outcomes are based on the scope of work described in the "
                        "Independent Study Project Proposal.\nCourse Objectives:\n1. Develop research skills.\nMajor Topics:\n")
check("(2) a project course's note is told from an empty section", study["study_note"] and not study["outcomes"] and study["objectives"])


# The forms the full read printed (run 52555058458), each as its outline prints it.
def newer(outcomes, objectives="1. Read.", head="Course Acronym: ACRP\nCourse Number: 5D\nDescriptive Title: Spray Booths\n"):
    return E.outline_parse("%sStudent Learning Outcomes:\n%s\nCourse Objectives:\n%s\nMajor Topics:\n" % (head, outcomes, objectives))


def older(outcomes, objectives="1. Read."):
    return E.outline_parse(
        "Subject and Number: Geology 32\nDescriptive Title: Field Geology\nA. COURSE STUDENT LEARNING OUTCOMES (The course student "
        "learning outcomes are listed below,\nalong with a representative assessment method for each. Student learning outcomes are not "
        "subject\nto review, revision or approval by the College Curriculum Committee)\n%s\nB. Course Student Learning Objectives (The "
        "major learning objective for students enrolled in this course\nare listed below, along with a representative assessment method "
        "for each)\n%s\nIII. OUTLINE OF SUBJECT MATTER\n" % (outcomes, objectives))


c = newer("SLO #1 Booths\nStudents will identify paint booths.\n&nbsp;SLO #2 Chemicals & Additives\nStudents will choose an additive in the o\ufb03ce.")
check("(2) an entity printed as text hides no outcome, and a ligature reads as its letters (ACRP 5D)",
      c["outcomes"] == ["Students will identify paint booths.", "Students will choose an additive in the office."], c["outcomes"])
note = ("Student Learning Outcomes are based on the scope of work described in\nthe learning objec\x00ves agreement. SLO statements and reports "
        "for this\ncourse may be obtained in the academic division o\ufb03ce.")
c, d = older("1.\n" + note + "\nThe above SLOs were the most recent available SLOs at the time of course review."), newer(note)
check("(2) the note a work-experience course prints under its outcomes heading is no outcome (AJ 95, ART 96)",
      not c["outcomes"] and c["study_note"] and not d["outcomes"] and d["study_note"] and d["objectives"], (c["outcomes"], d["outcomes"]))
c = older("SLO #1 Nature of Science - Students can identify the scientific method.\nFor the most current SLO statements, visit the El Camino College "
          "SLO webpage at\nhttp://www.elcamino.edu/academics/slo/.")
check("(2) the page's closing note ends the outcomes where its first sentence is missing (GEOL 32)",
      c["outcomes"] == ["Nature of Science - Students can identify the scientific method."], c["outcomes"])
c = older("SLOS updated as listed in Nuventive as of 2/2/2020.\nSLO #1 Probate Forms\nDraft pleadings for probate cases.\nSLO #2 Legal Comprehension\n"
          "Apply principles of probate law.")
d = newer("SLO revisions are completed via the SLO Change Form available on the College Curriculum Committee website.\nStudents will write a summary.\n"
          "Students will write a response.", head="Subject: NESL\nCourse Number: 5 3A\nDescriptive Title: Noncredit Elementary Writing and Grammar\n")
check("(2) a line about how the outcomes are kept is no outcome (LAW 12, NESL 53A), and a number split by a space reads whole",
      c["outcomes"] == ["Draft pleadings for probate cases.", "Apply principles of probate law."] and c["sure"]
      and d["outcomes"] == ["Students will write a summary.", "Students will write a response."] and d["code_printed"] == "NESL 53A", (c, d))
c = older("1.\n1. Value Contrast: A student will understand value contrast and\nkey.\n2. 2. Hue and Color Scheme: A student will understand hue.\n3.\n"
          "3. Saturation: A student will understand saturation.")
check("(2) a number printed twice is no part of the statement (ART 129)",
      c["outcomes"] == ["Value Contrast: A student will understand value contrast and key.", "Hue and Color Scheme: A student will understand hue.",
                        "Saturation: A student will understand saturation."], c["outcomes"])
c = older("1. 6. Student will demonstrate a perfect pass 9 out of 10 times. 5. Student will\ndemonstrate a perfect pass 7 out of 10 times.\n"
          "2. Student will demonstrate a perfect pass 1 out of 10 times. 1. Student was unable\nto demonstrate a perfect pass out of 10 tries")
check("(2) one outcome printed as the levels of a scale stays one, whichever level opens a line (PE 110ABC)",
      len(c["outcomes"]) == 1 and c["outcomes"][0].startswith("6. Student") and "2. Student will demonstrate a perfect pass 1" in c["outcomes"][0], c["outcomes"])
METHODS_PRINTED = """1. Describe natural selection.
Essay Exam
2. Conduct research independently.
Other: Essay Exam, Written Homework, Term or Other Papers
3. Define the concepts of race and ethnicity.
Other (specify) Essay exams, research assignments/papers, and/or multiple choice exams
4. Analyze how social theories apply to sports. (Written Homework)
5. Interpret data and results.
Assessment method: Computer Programming Assignments (other)
6. Create shot lists.
No Assessment Selected
7. Create dialogue.
Journal (kept regularly throughout the course)
8. Demonstrate dissection in laboratory studies.
Lab Reports"""
want = ["Describe natural selection.", "Conduct research independently.", "Define the concepts of race and ethnicity.",
        "Analyze how social theories apply to sports.", "Interpret data and results.", "Create shot lists.", "Create dialogue.",
        "Demonstrate dissection in laboratory studies."]
c = older("SLO #1 Safety\nStudents will keep goggles on to protect their eyes.\nLab Reports\nSLO #2 Evolution\nStudents will compare species (e.g.\n"
          "Neanderthals, H. habilis). (Active)", METHODS_PRINTED)
check("(2) an assessment method in the singular, in parentheses, behind its label or with words of its own is no part of an objective "
      "(ANTH 1H, ESTU 1, PE 212, CSCI 8, ARCH 199, ENGL 25B, BIOL 11)", c["objectives"] == want, c["objectives"])
check("(2) nor is one under an outcome, or the software's status after it (CHEM 4, ANTH 1)",
      c["outcomes"] == ["Students will keep goggles on to protect their eyes.", "Students will compare species (e.g. Neanderthals, H. habilis)."], c["outcomes"])
c = newer("SLO #1\nUpon completion of this course, students will read a\nparagraph written in Chinese characters.\nAssessed by: Written exam\nSLO #2\n"
          "Upon completion of this course students will write a presentation.\nPresentation")
d = newer("SLO #1 Students will identify the\nEarth and its layers.\nSLO #2 Tools of the\nTrade.")
check("(2) an SLO line that runs on in the next one is a sentence and no short name, whatever letter that line opens on",
      d["outcomes"] == ["Students will identify the Earth and its layers.", "Tools of the Trade."], d["outcomes"])
check("(2) the newer form leaves out a method behind its label (CHIN 2), and keeps a word it only might be",
      c["outcomes"] == ["Upon completion of this course, students will read a paragraph written in Chinese characters.",
                        "Upon completion of this course students will write a presentation. Presentation"], c["outcomes"])
c = newer("SLO #1 Natural Selection In a written assignment, students will explain how\nnatural selection works.\nSLO #2 Fundamental Principles On examination "
          "(e.g., m/c), students will\napply them.\nSLO #3 (No short-title was listed)\nStudents should be able to sing major scales.\nSLO #4 Relationship with "
          "Their Environment Students recognize how the\nEarth affects lives.\nSLO #5 \u2013 Nature of Science \u2013 Students can test.")
check("(2) a short name run into a statement that opens with its setting is left out, and so are words about a missing name (ANTH 1, PSYC 109B, "
      "MUSI 102B, GEOG 2, GEOL 4)", c["outcomes"] == [
          "In a written assignment, students will explain how natural selection works.", "On examination (e.g., m/c), students will apply them.",
          "Students should be able to sing major scales.", "Students recognize how the Earth affects lives.",
          "Nature of Science \u2013 Students can test."], c["outcomes"])
c = older("1.\nCompute and Interpret Derivatives\nDetermine limits, classify types of continuity, and\nfind rates of change.\n2.\nIdentify the parts of an engine and\n"
          "Diesel fuels.")
check("(2) a short name on a line of its own above its statement is left out, and a statement's own first line is kept (MATH 165)",
      c["outcomes"] == ["Determine limits, classify types of continuity, and find rates of change.", "Identify the parts of an engine and Diesel fuels."], c["outcomes"])
c = newer("Student will be able to demonstrate the overhead clear to both corners of the\nbadminton\nStudents will demonstrate the drop shot from both corners.\n"
          "The student will breathe while swimming freestyle.3.\nSLO #1 Clear\nSLO #2 Drop Shot\nSLO #3 Breathing\nSLO #3")
check("(2) two statements that each open with the student are two, the first with no mark at its end; a name line printed twice counts once "
      "(PE 133ABC, WELD 40C), and the next number run into a sentence is left out (PE 240B)",
      c["outcomes"] == ["Student will be able to demonstrate the overhead clear to both corners of the badminton",
                        "Students will demonstrate the drop shot from both corners.", "The student will breathe while swimming freestyle."] and c["sure"], c)
c = older("SLO #1 Design\nStudents will design a plan.", "Compare and contrast the philosophies of famous architects (e.g.\n\"less is more\").\nOther (specify)\nportfolio of drawings\n1.\n"
          "Graphically formulate an ordering system.\nNo Assessment Selected\n2.\nCompare construction documents and\nschematic drawings.\nNo Assessment Selected\n3.")
check("(2) where each number is printed under its statement, the first statement is an objective too (ARCH 199, ART 210, FILM 128, PE 249)",
      c["objectives"] == ['Compare and contrast the philosophies of famous architects (e.g. "less is more").', "Graphically formulate an ordering system.",
                          "Compare construction documents and schematic drawings."], c["objectives"])
OLDEST = """Subject and Number: Physical Education 57ABC
Descriptive Title : Intercollegiate Swimming Teams
II. COURSE OBJECTIVES
List the major objectives of the course. These must be stated in behaviorally
measurable terms.
1. Comprehend the rules of swim competition.
p p p g g p g y g p
2. Evaluate a variety of training regimes and their effort on physiologic energy
Page 2 of 10Form 1 - Course Outline of Record
1/11/2011http://tep.elcamino.edu/curriculum/Form1p.aspx?id=2124
systems and performance.
III. OUTLINE OF SUBJECT MATTER
"""
c = E.outline_parse(OLDEST)
check("(2) the form of 2011 prints objectives and no outcomes heading: they are read across the browser's own lines (PE 57ABC) "
      "and the tails of a hidden one (PE 257)",
      c["objectives"] == ["Comprehend the rules of swim competition.", "Evaluate a variety of training regimes and their effort on physiologic energy "
                          "systems and performance."] and not c["outcomes"] and not c["slo_heading"], c)

# A second look, from the bytes already fetched, at a PDF whose text gives no outcome.
CSCI = """Subject and Number:
Descriptive Title:
A. COURSE STUDENT LEARNING OUTCOMES (The course student learning
outcomes are listed below, along with a representative assessment method for
each.)
1.
2.
SLO #1 Programming Solu\x9fons
Students will design and document a programming solu\x9fon to a problem.
SLO #2 Correc\x9fng Errors
Students will be able to iden\x9ffy and correct the problems.
The above SLOs were the most recent available SLOs at the time of course review.
B. Course Student Learning Objectives (The major learning objective for
students enrolled in this course are listed below, along with a representative
assessment method for each)
1. Document a programming solution to a problem.
Objective Exams
2. Identify and correct the errors.
III. OUTLINE OF SUBJECT MATTER
""".replace("\x9f", "\x1f")
c = E.outline_parse(CSCI)
check("(2) two letters a font draws as one glyph and does not name are read from the outline's own words (CSCI 2)",
      c["outcomes"] == ["Students will design and document a programming solution to a problem.", "Students will be able to identify and correct the problems."]
      and c["joined"] and not E.outline_parse(NEWER)["joined"], c)
c = E.outline_parse(CSCI.replace("Identify and", "Find and"))
check("(2) where one such word stands nowhere else in it, no letter is guessed and the row says so",
      not c["joined"] and all(E.NO_LETTER in x for x in c["outcomes"]), c)
c = E.outline_parse("""A. Student Learning Outcomes (SLOs)
SLO revisions are completed via the SLO Change Form available on the College Curriculum
Committee website.
(The course student learning outcomes are listed below.)
Student Learning Outcomes:
B. Course Objectives
(The major learning objective for in this course are listed below.)
Course Objectives:
III. Outline of Subject Matter
""")
check("(2) the form's own notes are no outcome where nothing stands under them (LAW 95)", not c["outcomes"] and not c["objectives"] and c["slo_heading"], c)


class Answer:
    def __init__(self, data):
        self.data = data

    def body(self):
        return self.data


looked = []


def reads_as(text):
    return lambda pdf: looked.append(pdf["data"]) or {"extractor": "pdfminer", "pages": [text]}


garbled, asked = "&2856( 287/,1(", {"code": "ART 195", "title": "Portfolio Planning", "status": 200, "report": URL + "x.pdf", "extractor": "pypdf"}
if hasattr(E, "second_look"):
    with contextlib.redirect_stdout(io.StringIO()):
        one, one_text = E.second_look(dict(asked), garbled, Answer(b"%PDF"), reads_as(NEWER))
        two, two_text = E.second_look({**asked, "code": "CSCI 2", "title": "Introduction to Data Structures"}, garbled, Answer(b"%PDF"), reads_as(CSCI))
        none, none_text = E.second_look(dict(asked), garbled, Answer(b"%PDF"), reads_as("(cid:999)"))
    n = len(looked)
    same = [E.second_look(dict(asked), t, Answer(b"%PDF"), reads_as(NEWER)) for t in (NEWER, "Course Acronym: ART\nStudent Learning Outcomes:\n" + note)]
    one, two, none = E.settle(one, one_text), E.settle(two, two_text), E.settle(none, none_text)
    check("(2) a text with no words is read again by pdfminer, from the bytes at hand", one["outcomes"] == b["outcomes"] and one["extractor"] == "pdfminer"
          and one["confidence"] == E.CONFIDENCE and looked[:1] == [b"%PDF"], (one.get("outcomes"), one["flags"]))
    check("(2) letters read that way are flagged at a lower confidence, and the row settles the same from the text filed beside it",
          E.JOINED_FLAG in two["flags"] and two["confidence"] == E.LOOSE_CONFIDENCE and len(two["outcomes"]) == 2 and two["printed_code"] is None
          and E.settle(dict(two), E.filed_text(two_text)) == two, (two.get("outcomes"), two["flags"], two["printed_code"]))
    check("(2) a PDF neither reader decodes says so", not none["outcomes"] and "names no letters" in none["why_none"] and none["second_look"], none)
    check("(2) an outline that printed its outcomes, or a note in their place, gets no second look", n == len(looked) and all("second_look" not in x for x, _ in same))
    inner = type("Reader", (), {"delay": 3, "loads": 0, "_robots_for": lambda self, url: "rules", "request": type("Request", (), {
        "get": lambda self, url, **kw: Answer(url.encode())})()})()
    kept = E.KeepsFile(inner)
    kept.loads += 1
    kept.request.get(URL + "a.pdf", timeout=5)
    check("(2) the reader keeps the last file it fetched, and its robots rule and its delay stay its own",
          kept.last.body() == (URL + "a.pdf").encode() and (kept.delay, kept.loads, kept._robots_for(URL)) == (3, 1, "rules"))
    check("(2) the runner installs the second reader", "pdfminer.six" in open(os.path.join(ROOT, ".github/workflows/course-outcomes-read.yml")).read())
else:
    check("(2) a PDF whose text gives no outcome gets a second look from the same bytes", False)


# (3) One outline, one course.
def settle(text, **row):
    return E.settle({"code": "MATH 170", "title": "Trigonometry", "status": 200, "report": URL + "math/docs/x.pdf", **row}, text)


r = settle(OLDER)
check("(3) a subject spelled out ties by its number and title", len(r["outcomes"]) == 2 and r["confidence"] == E.CONFIDENCE
      and r["flags"] == [E.FLAG, "outline_effective_fall_2020"], (r["confidence"], r["flags"]))
r = settle(OLDER.replace("Mathematics 170", "Biology 10H"), code="BIOL 10H")
check("(3) a subject spelled out in seven letters or fewer is no new code", r["confidence"] == E.CONFIDENCE
      and r["printed_code"] == "Biology 10H" and E.NEW_CODE_FLAG not in r["flags"], (r["confidence"], r["flags"], r["printed_code"]))
r = settle(NEWER.replace("Course Acronym: ART\n", ""), code="ART 195", title="Portfolio Planning")
check("(3) a heading that prints the number alone ties by it and the title", r["confidence"] == E.CONFIDENCE and r["printed_code"] == "195"
      and r["outcomes"], (r["confidence"], r["flags"], r["printed_code"]))
r = settle(NEWER.replace("Course Acronym: ART\n", ""), code="ART 195", title=None)
check("(3) the number alone, with no title to check it, is flagged", r["confidence"] == E.LOOSE_CONFIDENCE and E.NO_CODE_FLAG in r["flags"], r["flags"])
r = settle(NEWER.replace("Course Acronym: ART\nCourse Number: 195", "Subject: ENGL\nCourse Number: C1002"), code="ENGL C1002", title="Portfolio Planning")
check("(3) a common number is the course's number, not a subject C", r["printed_code"] == "ENGL C1002" and r["confidence"] == E.CONFIDENCE, r["printed_code"])
r = settle(NEWER.replace("Students will build a portfolio of their\nown work.", "").replace("Students will present the\nportfolio to a panel.", "Panel"),
           code="ART 195", title="Portfolio Planning")
check("(3) an outline that prints its outcomes' short names and no statement is flagged at its own confidence",
      r["outcomes"] == ["Portfolio", "Panel"] and E.NAME_ONLY_FLAG in r["flags"] and r["confidence"] == E.NAME_ONLY_CONFIDENCE, (r["outcomes"], r["flags"]))
r = settle(NEWER, code="ART 180", title="Two-Dimensional Design")
check("(3) a link that opens another course's outline files nothing and names it", not r["outcomes"] and "ART 195" in r["why_none"], r.get("why_none"))
r = settle(NEWER.replace("Course Number: 195", "Course Number: 995"), code="ART 195", title="Portfolio Planning")
check("(3) the same title under a new code is flagged at a lower confidence", r["outcomes"] and E.NEW_CODE_FLAG in r["flags"]
      and r["confidence"] == E.LOOSE_CONFIDENCE, r["flags"])
r = settle(NEWER.replace("Course Acronym: ART\nCourse Number: 195", "Course Acronym: ECHT\nCourse Number: 144").replace("Portfolio Planning", "CompTIA A+ Computer Hardware Systems"),
           code="ECHT 142", title="CompTIA Server+ Computer Hardware Systems II", file_code="ECHT 144")
check("(3) a code the State lists for another course is that course's, however near the titles (the link ECHT 142 opens ECHT 144)",
      not r["outcomes"] and not r["objectives"] and "ECHT 144" in r["why_none"], (r["outcomes"], r["flags"], r.get("why_none")))
r = settle(OLDER.replace("Mathematics 170", "Art History 101"), code="ART 101", file_code="AHIS 101")
check("(3) the same number and title under another subject of the list is flagged at a lower confidence (ART 101 is AHIS 101)",
      r["outcomes"] and "listed_under_another_subject" in r["flags"] and r["confidence"] == E.LOOSE_CONFIDENCE, (r["confidence"], r["flags"]))
r = settle(NEWER, code="ART 195", title="Career Planning for Dancers")
check("(3) another title under the same code is flagged at a lower confidence", r["outcomes"] and E.TITLE_FLAG in r["flags"]
      and r["confidence"] == E.LOOSE_CONFIDENCE, r["flags"])
r = settle(NEWER.replace("Course Acronym: ART\nCourse Number: 195\n", ""), code="ART 195", title="Portfolio Planning", file_code="ART 195")
check("(3) a heading whose code this parser cannot read is flagged", r["outcomes"] and E.NO_CODE_FLAG in r["flags"], r["flags"])
r = settle(NEWER.replace("Students will build a portfolio of their\nown work.", "Students will differentiate"), code="ART 195", title="Portfolio Planning")
check("(3) a statement the PDF ends after its verb is filed as printed and flagged (PE 402)", "Students will differentiate" in r["outcomes"]
      and "outcome_cut_short" in r["flags"] and r["confidence"] == E.LOOSE_CONFIDENCE, (r["outcomes"], r["flags"]))
r = settle(NEWER.replace("their\nown", "their\n\x00own"), code="ART 195", title="Portfolio Planning")
check("(3) a character the font gives no letter for is marked and flagged, so no control character reaches the table",
      r["outcomes"][0] == "Students will build a portfolio of their \ufffdown work." and "character_unread" in r["flags"], (r["outcomes"], r["flags"]))
r = settle("Course Acronym: SPAN\nCourse Number: 99\nStudent Learning Outcomes are based on the scope of work.\nCourse Objectives:\n1. Read.\n"
           "Major Topics:\n", code="SPAN 99", title=None)
check("(3) an outline with objectives and no outcome says why", not r["outcomes"] and r["objectives"] == ["Read."] and "a note in place of its outcomes" in r["no_slos_why"], r)

# (4) What a trial files.
filed = R.outline_page_text(URL + "x.pdf", OLDER.replace("Prove identities.", "Prove identities."))
check("(4) no line of the heading that may name a person is filed, only its label", "Firstname Lastname" not in filed and "Originator: (left out)" in filed, filed[:300])
check("(4) the filed text parses to the same row", settle(filed) == settle(OLDER) and settle(E.filed_text(NEWER)) == settle(NEWER))
signed = OLDER.replace("III. OUTLINE OF SUBJECT MATTER\n1. Angles\n", "Reviewed and/or Revised by: Firstname Lastname\nDate: 1/2/2020\n")
check("(4) an outline that prints no subject matter ends its objectives at the line that names who wrote it, and files none of it",
      E.outline_parse(signed)["objectives"] == a["objectives"] and "Firstname" not in E.filed_text(signed), E.outline_parse(signed)["objectives"])
other = OLDER.replace("A. COURSE STUDENT LEARNING OUTCOMES (The course", "EXIT SKILLS (The outcomes").replace("SLO #1 ", "a) ").replace("SLO #2 ", "b) ")
check("(4) an outline with a section this parser does not find files the lines that speak of outcomes, for a better one",
      not E.outline_parse(other)["outcomes"] and "Students will solve application problems." in E.filed_text(other)
      and "Firstname" not in E.filed_text(other), E.filed_text(other)[:400])
labels_first = "Student Learning Outcomes (SLOs)\nCourse Objectives\nMajor Topics\nSubject: ASTR\nCourse Number: 20\nDean: Firstname Lastname\n"
check("(4) an outline that prints its labels first keeps its heading's course, and no line beside it (ASTR 20)",
      E.outline_parse(E.filed_text(labels_first))["code_printed"] == E.outline_parse(labels_first)["code_printed"] is not None
      and "Firstname" not in E.filed_text(labels_first), E.filed_text(labels_first))
scan = {"code": "PE 277", "status": 200, "report": URL + "x.pdf", "shape": "none", "outcomes": [], "why_none": "the PDF printed no text pypdf could read"}
check("(4) a scan files an empty page and its row keeps its reason", E.filed_text(" \n") == "" and E.settle(scan, "") == scan)

with tempfile.TemporaryDirectory() as tmp:
    folder = os.path.join(tmp, SLUG)
    os.makedirs(folder)
    path = os.path.join(folder, "read_1_p1of1.json")
    row = R.settle_lists(settle(OLDER))
    json.dump({"host": URL, "complete": True, "rows": [{**row, "outcomes": ["a poorer parser's line"]}]}, open(path, "w"))
    E.keep_page(path, row["code"], OLDER)
    with contextlib.redirect_stdout(io.StringIO()):
        R.main(["--reparse", folder])
    again = json.load(open(path))
    with gzip.open(E.pages_path(path), "rt", encoding="utf-8") as f:
        pages_text = f.read()
    check("(4) a full read keeps each outline's sections, and settles again from them with no page read",
          again["rows"] == [row] and again["parser_fingerprint"] == R.parser_fingerprint(URL) and "Firstname" not in pages_text,
          again["rows"][0]["outcomes"])

# (5) What a new-only read asks for.
fake = {"url": URL, "host": SLUG, "index": index, "listed": listed}


def flat(text):
    """A text without its spaces, its left column's labels and its lines of assessment methods."""
    keep = [x for x in E.outline_lines(text) if x.lower() not in E.COLUMN and not E.method_line(x, True) and not E.KEPT_NOTE.match(x)]
    return re.sub(r"\s+", "", "".join(keep))


with tempfile.TemporaryDirectory() as tmp:           # December's read alone, before this parser's own reads
    os.symlink(os.path.join(R.OUT_DIR, "grok_" + SLUG), os.path.join(tmp, "grok_" + SLUG))
    held = R.held_outcomes(tmp, SLUG, URL, [SLUG])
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
with tempfile.TemporaryDirectory() as tmp:
    for name, rows in (("grok_" + SLUG, [settle(OLDER)]), (SLUG, [settle(OLDER), settle(NEWER, code="ART 195", title="Portfolio Planning")])):
        os.makedirs(os.path.join(tmp, name))
        path = os.path.join(tmp, name, "read_%d_p1of1.json" % len(rows))
        json.dump({"host": URL, "complete": True, "rows": rows}, open(path, "w"), indent=1)
        if name == SLUG:
            E.keep_page(path, "MATH 170", OLDER)
    check("(6) the gate counts only the outcomes another reader filed, never this parser's own full read", set(E.held_rows(tmp)) == {E.key("MATH 170")},
          sorted(E.held_rows(tmp)))
check("(6) another parser's trial opens no full read", not E.held_recall(R.OUT_DIR, "another parser")["ok"])
trial = E.newest_trial(R.OUT_DIR)
if trial:
    folder = os.path.join(R.OUT_DIR, "trial_%s" % trial["run"])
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
    twice, filled = [], set()
    for d in reads:
        seen = [E.key(r["code"]) for r in d["rows"]]
        twice += [c for c in seen if seen.count(c) > 1 or c in filled]
        filled |= {E.key(r["code"]) for r in d["rows"] if r.get("outcomes")}
    check("(7) a read asks for each course once, and a later one for none that already filled", not twice, twice[:5])
    check("(7) every row that prints nothing says why", all(r.get("outcomes") or r.get("why_none") or r.get("no_slos_why")
          or r["status"] != 200 for r in rows))
    good = [r for r in rows if r["status"] == 200 and r.get("chars")]
    check("(7) every row carries the source's flag and a confidence",
          all(E.FLAG in r["flags"] and 0 < r["confidence"] <= E.CONFIDENCE for r in good if "flags" in r))
    words = [(r["code"], x) for r in rows for x in r.get("outcomes") or [] if not E.bare(x) or x.lower() in E.COLUMN or "@" in x]
    check("(7) no outcome is a label, an address or a page's own words", not words, words[:3])
    check("(7) the read was filed by the parser the gate passed", {d["parser_fingerprint"] for d in reads} == {fingerprint},
          {d["parser_fingerprint"] for d in reads})
    again, unprinted, people = [], [], []
    for p in sorted(glob.glob(os.path.join(R.OUT_DIR, SLUG, "read_*_p*of*.json"))):
        with gzip.open(E.pages_path(p), "rt", encoding="utf-8") as f:
            texts = {x["code"]: x["text"] for x in map(json.loads, f)}
        for r in json.load(open(p))["rows"]:
            text = texts.get(r["code"]) or ""
            if r["status"] == 200 and R.settle_lists(E.settle(dict(r), text)) != r:
                again.append(r["code"])
            whole = [text] + [text.replace(E.NO_LETTER, pair) for pair in E.JOINED if E.JOINED_FLAG in (r.get("flags") or [])]
            unprinted += [(r["code"], x) for x in (r.get("outcomes") or []) + (r.get("objectives") or [])
                          if not any(flat(x) in flat(t) for t in whole)]
            people += [(r["code"], x) for x in re.findall(r"\S+@\S+|(?:Originator|Author|Created by)\s*:\s*(?!\(left out\))\S.*", text)]
    check("(7) each row settles again from the outline's own sections filed beside it", not again, again[:5])
    check("(7) every filed statement stands in the outline's own text", not unprinted, unprinted[:3])
    check("(7) no filed section names a person or an address", not people, people[:3])

print("el_camino_outlines_test.py: %d/%d checks passed" % (N[0] - len(FAILS), N[0]))
sys.exit(1 if FAILS else 0)
