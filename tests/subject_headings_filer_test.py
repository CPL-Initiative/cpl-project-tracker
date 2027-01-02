#!/usr/bin/env python3
"""A catalog's subject headings are filed from the lines above each subject's first course, in Title Case
(S698, #3655; Sam, 2026-11-21: "make sure all titles are saved in Title case, not all caps").

Failure modes this file guards:
1. A TITLE SAVED IN CAPITALS, or a short form flattened (ESL read as Esl, HiSET as Hiset).
2. A LINE OF PROSE READ AS A HEADING. A note under the heading, a sentence of the course before, a page number
   and the catalog's running header are never a heading; a mixed-case line is one only when the code's letters
   run through it.
3. THE DEPARTMENT TAKEN AS THE SUBJECT at a college that prints both (Los Angeles Mission).
4. A HEADING INVENTED where the lines hold none: the code is filed with heading null and its lines.
5. A HEADING CUT TO ITS LAST LINE (S881). A catalog wraps a long heading and prints the code on its last line; Los
   Angeles Valley's ASIAN, ENVSTDS, COMM and AFRO AM were all filed as "Studies". The lines are the catalogs' own.
6. A LINE OF ANOTHER KIND READ AS A HEADING: the page's running header, a table of old and new course numbers, or the
   heading of the subject listed before (S881).

Run from repo root: python3 tests/subject_headings_filer_test.py
"""
import collections
import glob
import gzip
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _file_subject_headings as F  # noqa: E402
from subject_title_case import title_case as T  # noqa: E402

results = []


def check(name, cond, detail=None):
    results.append(bool(cond))
    print(("  ok  " if cond else "FAIL  ") + name + ("" if cond or detail is None else "  [%s]" % (detail,)))


print("title case")
for printed, want in [("ADMINISTRATION OF JUSTICE", "Administration of Justice"), ("Anatomy And Physiology", "Anatomy and Physiology"),
                      ("ENGLISH AS A SECOND LANGUAGE - NONCREDIT", "English as a Second Language - Noncredit"),
                      ("ESL CIVICS", "ESL Civics"), ("HVAC AND REFRIGERATION", "HVAC and Refrigeration"),
                      ("GAME ART & DESIGN", "Game Art & Design"), ("WOMEN'S STUDIES", "Women's Studies"),
                      ("GED/HiSET Preparation", "GED/HiSET Preparation"), ("THE ART OF FILM", "The Art of Film"),
                      ("ANATOMY II", "Anatomy II"), ("English for Multilingual Students", "English for Multilingual Students"),
                      ("COMPUTER AIDED DESIGN/DRAFTING", "Computer Aided Design/Drafting")]:
    check("%s -> %s" % (printed, want), T(printed) == want, T(printed))
for printed, want in [("Work Experience Education (formerly COTR)", "Work Experience Education (formerly COTR)"),
                      ("ANTHROPOLOGY (ANTH, Formerly ANTHRO)", "Anthropology (ANTH, Formerly ANTHRO)"),
                      ("WORK EXPERIENCE (formerly (COTR) cooperative work)", "Work Experience (formerly (COTR) cooperative work)"),
                      ("ART (I) studio", "Art (I) Studio")]:
    check("a code in parentheses keeps its capitals (Sam, 2026-11-23): %s -> %s" % (printed, want), T(printed) == want, T(printed))
check("an empty title stays empty", T("") == "" and T(None) is None)
check("no title comes back in capitals", not any(T(s).isupper() for s in ["PHYSICAL EDUCATION", "ART", "MATHEMATICS"]))

print("take")
check("a name with its code beside it", F.take("ACCTG", ["170", "Course Descriptions", "Accounting (ACCTG)"])[:2] == ("Accounting", "named"))
check("two codes under one heading name both", F.take("STAT", ["Mathematics (MATH & STAT)"]) == ("Mathematics", "named", ["MATH", "STAT"]))
check("a code with an ampersand is one code", F.take("A&P", ["Anatomy And Physiology (A&P)"])[2] == ["A&P"], F.take("A&P", ["Anatomy And Physiology (A&P)"]))
check("another code's named heading is not taken", F.take("BIOL", ["Accounting (ACCTG)", "a sentence of prose here that ends."])[1] == "none")
check("capitals above the course, read through the note under them",
      F.take("WASTE", ["Students must be employed.", "in program.", "WASTEWATER TECHNOLOGY", "Note: There are no limitations (PCAH, 8th", "Edition)."])[:2] == ("WASTEWATER TECHNOLOGY", "caps"))
check("a heading wrapped over two lines is joined",
      F.take("ESL NC", ["ENGLISH AS A SECOND", "LANGUAGE - NONCREDIT"])[0] == "ENGLISH AS A SECOND LANGUAGE - NONCREDIT")
check("page furniture is never the heading", F.take("VISCOM", ["AND PROGRAMS OF STUDY", "341", "Course Descriptions - Credit Courses", "VISUAL COMMUNICATIONS"])[0] == "VISUAL COMMUNICATIONS")
M = {"department": True}
check("Mission: the subject ahead of the dash, the department left", F.take("ACCTG", ["niques for functions.", "ACCOUNTING – BUSINESS AND LAW"], M)[0] == "ACCOUNTING")
check("Mission: the subject on the first line, the department on the second", F.take("ADM JUS", ["ADMINISTRATION OF JUSTICE", "BUSINESS AND LAW"], M)[0] == "ADMINISTRATION OF JUSTICE")
check("Mission: a department wrapped over two lines is still left",
      F.take("ACAD PR", ["COURSE DESCRIPTIONS", "ACADEMIC PREPARATION – MATH, COMPUTER", "SCIENCE, AND ENGINEERING"], M)[0] == "ACADEMIC PREPARATION")
check("a mixed-case line the code runs through", F.take("ANAT", ["under the direction of a supervising instructor.", "Anatomy"])[:2] == ("Anatomy", "fits"))
check("a mixed-case line the code does not run through is no heading, and is kept as a candidate",
      F.take("ASL", ["robotics pathway.", "Sign Language/Interpreter Training"])[1] == "none"
      and F.candidate(["robotics pathway.", "Sign Language/Interpreter Training"]) == "Sign Language/Interpreter Training")
check("prose is never a heading", F.take("HIST", ["of Europe with emphasis upon the rise of the nation state.", "European imperialism is also examined."])[1] == "none"
      and F.candidate(["of Europe with emphasis upon the rise of the nation state.", "European imperialism is also examined."]) is None)
check("fits: the code's letters in order", F.fits("ACCTG", "ACCOUNTING") and F.fits("ADM JUS", "Administration of Justice") and not F.fits("PHYS SC", "PHYSICAL EDUCATION"))

check("capitals that carry a number or a colon are no heading (a C-ID line, a replaced-course notice)",
      F.take("THEATER", ["THEATER ARTS", "C-ID: THTR 111"])[0] == "THEATER ARTS" and not F.is_caps("THIS COURSE REPLACED CO SCI 834 IN"))

print("a heading the catalog wraps")
# (the code, the lines the catalog prints down to the one that carries it, the whole name)
for subj, lines, want in [
        ("ASIAN", ["LEAST ONE ADDITIONAL COURSE IN A U.S.", "REGIONALLY ACCREDITED INSTITUTION.", "ASIAN AMERICAN", "STUDIES (ASIAN)"],
         "ASIAN AMERICAN STUDIES"),
        ("ENVSTDS", ["energy, consumption, food, sustainability, waste", "and recycling.", "ENVIRONMENTAL", "STUDIES (ENVSTDS)"],
         "ENVIRONMENTAL STUDIES"),
        ("AFRO AM", ["REGIONALLY ACCREDITED INSTITUTION.", "AFRICAN AMERICAN", "STUDIES (AFRO AM)"], "AFRICAN AMERICAN STUDIES"),
        ("COMM", ["COURSE DESCRIPTIONS", "COMMUNICATION", "STUDIES (COMM)"], "COMMUNICATION STUDIES"),
        ("E D A", ["REGIONALLY ACCREDITED INSTITUTION.", "EMERGENCY", "DEPARTMENT", "ASSISTANT (E D A)"], "EMERGENCY DEPARTMENT ASSISTANT"),
        ("EGT", ["UNDER COOPERATIVE EDUCATION.", "ENGINEERING,", "GENERAL", "TECHNOLOGY (EGT)"], "ENGINEERING, GENERAL TECHNOLOGY"),
        ("T & M", ["COURSE DESCRIPTIONS", "TOOL AND", "MANUFACTURING", "TECHNOLOGY (T & M)"], "TOOL AND MANUFACTURING TECHNOLOGY"),
        ("TUTOR", ["supports will be explored.", "SUPERVISED", "LEARNING", "ASSISTANCE (TUTOR)"], "SUPERVISED LEARNING ASSISTANCE"),
        ("CAOT", ["new media.", "COMPUTER", "APPLICATIONS and OFFICE", "TECHNOLOGIES (CAOT)"], "COMPUTER APPLICATIONS and OFFICE TECHNOLOGIES"),
        ("ESLCVCS", ["strategies.", "ENGLISH AS A SECOND LANGUAGE", "CIVICS (ESLCVCS)"], "ENGLISH AS A SECOND LANGUAGE CIVICS"),
        ("MIT", ["fers to UC .", "Manufacturing and Industrial", "Technology (MIT)"], "Manufacturing and Industrial Technology"),
        ("CAOT", ["Subjects & Course Descriptions", "Computer Applications and", "Office Technologies (CAOT)"],
         "Computer Applications and Office Technologies"),
        ("ESL NC", ["English as a Second Language -", "Noncredit (ESL NC)"], "English as a Second Language - Noncredit"),
        # the code itself wraps
        ("COOP ED", ["CREDIT FOR BOTH CO SCI 832 AND CS 236.", "COOPERATIVE", "EDUCATION (COOP", "ED)"], "COOPERATIVE EDUCATION"),
        ("EGD TEK", ["principles and procedures.", "ENGINEERING", "GRAPHICS & DESIGN", "TECHNOLOGY (EGD", "TEK)"],
         "ENGINEERING GRAPHICS & DESIGN TECHNOLOGY")]:
    check("%s: %s" % (subj, " / ".join(lines[-3:])), F.take(subj, lines)[:2] == (want, "named"), F.take(subj, lines))
check("capitals with no code beside them, a slash at the line's end", F.take("COMPLAN", ["COMMUNITY PLANNING/", "ECONOMIC DEVELOPMENT"])[0]
      == "COMMUNITY PLANNING/ECONOMIC DEVELOPMENT", F.take("COMPLAN", ["COMMUNITY PLANNING/", "ECONOMIC DEVELOPMENT"]))

print("a name that is whole")
for why, subj, lines, want in [
        ("it carries its code, so the notice above it stays out", "ACAD PR",
         ["NONCREDIT COURSES", "NONCREDIT CLASSES ARE NOT SUBJECT TO REPEATABILITY RESTRICTIONS", "ACADEMIC PREPARATION (ACAD PR)"], "ACADEMIC PREPARATION"),
        ("the running header above it stays out", "AFRO AM", ["consult with a counselor.", "Subjects & Course Descriptions", "African-American Studies (AFRO AM)"],
         "African-American Studies"),
        ("a web page's breadcrumb stays out", "CD", ["Home»", "Course Descriptions»", "Family Studies (CD)"], "Family Studies"),
        ("a line that gives the name another first letter stays out", "G5-009", ["Math Advisor", "Gabriel Castro (G5-009)"], "Gabriel Castro"),
        ("one of its two codes runs through it", "STAT", ["CREDIT COURSES", "STUDENTS MUST REGISTER", "MATHEMATICS (MATH & STAT)"], "MATHEMATICS")]:
    check("%s: %s" % (why, lines[-1]), F.take(subj, lines)[0] == want, F.take(subj, lines))

print("lines that are no heading")
check("the page's header is no heading, though C-I-S runs through it",
      F.take("CIS", ["Troubleshooting", "Los Angeles Mission College Catalog 2026 / 2027", "108", "COURSE DESCRIPTIONS"], M)[1] == "none")
TABLE = ["COMMON COURSE NUMBER CROSSWALK", "COMM to COMM C", "Old Course New Course Title"]
check("a table of old and new course numbers is read through to the heading above it",
      F.take("COMM", ["COMMUNICATION STUDIES – ENGLISH,", "COMMUNICATION STUDIES, AND JOURNALISM"] + TABLE, M)[0] == "COMMUNICATION STUDIES"
      and F.take("PSYCH", ["PSYCHOLOGY – SOCIAL SCIENCES", TABLE[0], "PSYCH to PSYC C", TABLE[2]], M)[0] == "PSYCHOLOGY")
W = {r["code"]: r for r in F.build("""college page read: West Los Angeles College, 1 pages, 4.0 s between loads
[subject EET · page 188]
  | ENGINEERING, ELECTRICAL
  | TECHNOLOGY
  | (EET)
  > EET 123 Introduction to Arduino (2) CSU
[subject ENG GEN · page 188]
  | of roles of engineers in society.
  > ENG GEN 131 Statics (3) UC/CSU
[subject PSYCH · page 220]
  | PSYCHOLOGY (PSYCH/PSYC)
  > PSYCH 014 Abnormal Psychology (3) UC/CSU
[subject PSYC · page 220]
  | of the field.
  > PSYC C1000 Introduction to Psychology (3) UC/CSU
""", 1)["west_los_angeles"]["rows"]}
check("a heading that prints another subject's code is not taken by the next (ENG GEN after EET); one that prints both is",
      W["ENG GEN"]["heading"] is None and W["PSYC"]["rule"] == "section" and W["PSYC"]["heading"].startswith("Psychology"), W)

print("the log")
LOG = """college page read: Los Angeles Pierce College, 1 pages, 4.0 s between loads

##### PAGE 1 · answers: subject_headings
url: https://www.lapc.edu/catalog.pdf
--- subject context: the lines above each subject's first course (3 subjects) ---
[subject ACCTG · page 170]
  | Course Descriptions
  | Accounting (ACCTG)
  > ACCTG 001 Introductory Accounting I (5) UC:CSU
[subject CINEMA · page 190]
  | support systems.
  | Cinema
  > CINEMA 003 History of Motion Pictures (3)
[subject HIST · page 230]
  | is also examined.
  > HIST 001 Introduction to Western Civilization I (3)

=== COLLEGE PAGE READ JSON BEGIN ===
{"n": 1}
=== COLLEGE PAGE READ JSON END ===
"""
LOG += """college page read: Los Angeles Mission College, 1 pages, 4.0 s between loads
url: https://www.lamc.edu/catalog.pdf
--- subject context: the lines above each subject's first course (5 subjects) ---
[subject ENGLISH · page 120]
  | ENGLISH
  | ARTS, HUMANITIES, AND COMMUNICATION
  > ENGLISH 028 INTERMEDIATE READING AND COMPOSITION
[subject ENGL · page 121]
  | academic research.
  > ENGL C1000 ACADEMIC READING AND WRITING
[subject ARC · page 130]
  | ARCHITECTURE
  > ARC 110 INTRODUCTION TO ARCHITECTURE
[subject ART · page 131]
  | and model building.
  > ART 201 DRAWING I
[subject PHYS SC · page 140]
  | PHYSICAL EDUCATION
  > PHYS SC 001 PHYSICAL SCIENCE I
"""
files = F.build(LOG, 123)
m = {r["code"]: r for r in files["los_angeles_mission"]["rows"]}
check("a code that opens inside another subject's listing takes that listing's heading (ENGL among ENGLISH)",
      m["ENGL"]["heading"] == "English" and m["ENGL"]["rule"] == "section" and m["ENGLISH"]["heading"] == "English")
check("a short code is never read into the listing before it (ART is not Architecture)", m["ART"]["heading"] is None and m["ART"]["rule"] == "none")
check("capitals the code does not run through are a candidate, never the title",
      m["PHYS SC"]["heading"] is None and m["PHYS SC"]["candidate"] == "Physical Education")
files = {"los_angeles_pierce": files["los_angeles_pierce"]}
d = files.get("los_angeles_pierce") or {}
rows = {r["code"]: r for r in d.get("rows") or []}
check("one file per college, named by its slug, with its run and source", list(files) == ["los_angeles_pierce"] and d["run"] == "123" and d["source"] == ["https://www.lapc.edu/catalog.pdf"])
check("each subject is filed with its heading, rule and lines", rows["ACCTG"]["heading"] == "Accounting" and rows["ACCTG"]["rule"] == "named"
      and rows["ACCTG"]["above"] == ["Course Descriptions", "Accounting (ACCTG)"] and rows["ACCTG"]["page"] == 170)
check("a subject with no heading in its lines is filed with none, never a guess", rows["HIST"]["heading"] is None and rows["HIST"]["rule"] == "none" and d["with_heading"] == 2)
check("the printed words stay beside the Title Case title", all("heading_printed" in r for r in rows.values()))
check("the committed files pass their own check", F.check() == [], F.check())

print("the filed names")
CATALOGS = os.path.join(ROOT, "kb", "hand_filed_catalogs")


def bare(name):
    """The name without the code some headings end on ("FIRE TECHNOLOGY (FIRETEK)")."""
    return " ".join(re.sub(r"\s*\([^()]*\)\s*$", "", str(name or "")).split())


read, wrong, names = 0, [], []      # names: (college, code, name, whether a printed heading line gave it)
for path in sorted(glob.glob(os.path.join(CATALOGS, "subjects", "*.json"))):
    slug = os.path.basename(path)[:-5]
    with open(path, encoding="utf-8") as f:
        rows = json.load(f)["rows"]
    for r in rows:
        if r.get("heading"):
            names.append((slug, r["code"], r["heading"], r.get("rule") in ("named", "caps", "fits", "section")))
        if r.get("rule") in ("named", "caps", "fits") and r.get("above"):
            read += 1
            got = F.take(r["code"], r["above"], F.STYLE.get(slug))[0]
            if bare(got) != bare(r["heading_printed"]):
                wrong.append((slug, r["code"], r["heading_printed"], got))
check("every filed heading is what the rules read from its own printed lines (%d)" % read, read > 500 and not wrong, wrong[:6])

mended, wrong = 0, []
for path in sorted(glob.glob(os.path.join(CATALOGS, "courses", "*.json.gz"))):
    slug = os.path.basename(path)[:-8]
    with gzip.open(path, "rt", encoding="utf-8") as f:
        doc = json.load(f)
    filed = collections.defaultdict(set)
    for r in doc["rows"]:
        if r.get("subject_name"):
            filed[str(r["subject"]).strip()].add(str(r["subject_name"]).strip())
    names += [(slug, code, n, True) for code, ns in filed.items() for n in ns]
    for m in (doc.get("subject_names_mended") or {}).get("names") or []:
        mended += 1
        code = F.code_key(m["subject"])
        said = F.code_key(re.sub(r"^%s\s*[–-]\s*" % re.escape(m["subject"]), "", bare(" ".join(m["printed"]))))
        if filed[m["subject"]] != {m["subject_name"]} or said != F.code_key(m["subject_name"]) or code not in F.code_key(" ".join(m["printed"])):
            wrong.append((slug, m))
check("every mended course list holds the whole name its printed lines give (%d names)" % mended, mended > 20 and not wrong, wrong[:3])

words = lambda name: tuple(re.findall(r"[a-z0-9]+", bare(name).lower().replace("&", " and ")))      # noqa: E731
by_code = collections.defaultdict(set)
for _slug, code, name, _line in names:
    by_code[F.code_key(code)].add(words(name))
cut = [(slug, code, name) for slug, code, name, line in names if line and words(name) and not F.carries(code, bare(name))
       and any(len(w) > len(words(name)) and w[-len(words(name)):] == words(name) and F.carries(code, " ".join(w)) for w in by_code[F.code_key(code)])]
check("no name read from a heading line is only the last words of what another catalog prints for the same code (STUDIES for ASIAN)",
      len(names) > 9000 and not cut, cut[:6])

print("%d/%d checks passed" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
