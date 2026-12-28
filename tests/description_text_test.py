#!/usr/bin/env python3
"""A common course's description carries no raw codes and opens on the course (S880, 2026-12-28).

THE FAILURE MODE. unified_courses_details.js, the text College Collections shows, copied each college's catalog text as the spreadsheet held it.
Of its 46,891 descriptions on 2026-12-27, 6,618 showed Excel's codes (`_x000D_`), 2,626 showed misread characters ("studentâ€™s"), 82 showed web
tags or entities, and 3,544 opened on a course number, a prerequisite, or units and hours instead of the course: GFCD M1030 opened
"ADM-63B : Design for Electronic Publication _x000D_ Prerequisite: None_x000D_", and SONO M1006 on a list of eleven prerequisites.

A. kb/description_text.py undoes the codes, and leaves alone the text that only looks like one.
B. The opening lines that are not the course come off, one whole line at a time.
C. It never cuts inside the description: a prerequisite in the middle, a short text, a requirement whose end the text does not show, and a
   sentence that begins like an hours line all stay.
D. The seam (kb/official_descriptions.py choose()) uses it on a college's text, never on an official text, a draft, a person's text or a note.
   tests/official_descriptions_test.py runs the builder itself on both.
E. The run prints every kind of change with its count, and every text left alone with its reason.

tests/coci_desc_clean_test.py runs this file, so CI covers it. Run from the repo root:  python3 tests/description_text_test.py
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import description_text as dt  # noqa: E402
import official_descriptions as od  # noqa: E402

fails, ran = [], [0]


def check(label, got, want=True):
    ran[0] += 1
    ok = got == want
    print(("  ok   " if ok else "  FAIL ") + label + ("" if ok else "\n         got  %r\n         want %r" % (got, want)))
    if not ok:
        fails.append(label)


def shown(raw, course="AAA M1000", system="M-ID", source="local catalog (COCI)"):
    """The text the page shows for a college's raw text, by the same call the builder makes."""
    row = od.choose(course, system, {}, {"d": raw, "s": source})
    return row and row["d"]


# The raw texts of two common courses, as the file held them on 2026-12-27.
GFCD_M1030 = ("ADM-63B : Design for Electronic Publication _x000D_ Prerequisite: None_x000D_ Advisory: ADM-63A_x000D_ Description: Advanced page "
              "layout and graphic design using Adobe InDesign. This course emphasizes the design and production of interactive and multimedia "
              "documents in a variety of formats intended for electronic publishing. This includes digital media, web, mobile and tablet devices. "
              "36 hours lecture and 72 hours lab. (Letter grade only)")
SONO_M1006 = ("Prerequisite: RADT 142 C, RADT 153 C, HS 145 C, HS 147 C, BIOL 210 C, ENGL C1000(ENGL 100 C) or ENGL C1000H (ENGL 100HC) or ENGL "
              "C1000E (ENGL 101 C) or ESL 110 C or COMM C1000 (COMM 100 C) or COMM C1000H (COMM 100HC), and CIS 111 C all with a grade of C or "
              "better._x000D_ Term hours 27 lecture and 27 laboratory. This course is designed for the student who has been accepted to the "
              "diagnostic medical sonography program. Basic sonography theory is taught with emphasis on sonographic terminology and equipment "
              "manipulation. (CSU)")
COURSE = "Students plan, draw and build a small wooden frame, and they learn to read a plan, estimate material and work safely in the shop."

# ---------------------------------------------------------------------------------------------------------------
print("A. the codes")
for label, raw, want in (
        ("Excel's line break", "Topics include_x000D_\nrecognition", "Topics include recognition"),
        ("Excel's code for a hyphen at a line's end", "post_x0002_harvest care", "post-harvest care"),
        ("a quote read as cp1252, once and twice", "studentâ€™s work, Ã¢â‚¬Å“hands-on", "student’s work, “hands-on"),
        ("Greek read as cp1252", "the letter Ï‰", "the letter ω"),
        ("an inverted question mark for an apostrophe", "children¿s books", "children’s books"),
        ("a tag encoded four times over", "&amp;amp;amp;lt;p&amp;amp;amp;gt;Fire science&amp;amp;amp;lt;/p&amp;amp;amp;gt;", "Fire science"),
        ("a tag with attributes, and one cut off at the end", '<span style="color:#000;">Fire</span> science <span style="font-si', "Fire science"),
        ("an entity", "Research &amp; Development&nbsp;I", "Research & Development I"),
        ("a soft hyphen, with a space before it or not", "a 12\u00adstep, hands \u00adon model", "a 12-step, hands-on model"),
        ("a sign that is not a tag stays", "students with a GPA<=2.6, where x<b and y>c", "students with a GPA<=2.6, where x<b and y>c"),
        ("an ampersand that is not an entity stays", "R&D; Q&A at AT&T", "R&D; Q&A at AT&T"),
        ("accents and a Spanish question stay", "naïve café, Âme, ¿Qué tal?", "naïve café, Âme, ¿Qué tal?")):
    check(label, dt.clean_desc(raw), want)
check("a text that holds only Word's pasted settings shows nothing",
      shown("0 0 1 53 303 2 1 355 14.0 96 Normal 0 false false false EN-US JA X-NONE <w:LsdException Locked=\"false\" Prio"), None)

# ---------------------------------------------------------------------------------------------------------------
print("B. the opening lines that are not the course")
got = shown(GFCD_M1030)
check("GFCD M1030 opens on the course", got.startswith("Advanced page layout and graphic design using Adobe InDesign. This course emphasizes"))
check("and keeps every word after that", got, GFCD_M1030[GFCD_M1030.index("Advanced page"):])
check("SONO M1006 opens on the course, its eleven prerequisites and its hours off", shown(SONO_M1006), SONO_M1006[SONO_M1006.index("This course"):])
for label, lead in (
        ("number, title, units and prerequisite in brackets", "WELD 10A Oxyacetylene Welding (3.0 units) (Prerequisite: WELD 9.) "),
        ("a number split from its subject by a line break", "KIN_x000D_\n58C, Fitness Center Strength Training0.5 Units, 2 Hours Lab (GR/PNP)_x000D_\n"),
        ("units, hours, grading and the former number", "Units: 3.00_x000D_\nLec Hrs: 48.00_x000D_\nGrading Methods: Letter Grade_x000D_\nFormerly CIS 12._x000D_\n"),
        ("corequisite, advisory and enrollment limit", "Corequisite: NURS 10L. Advisory: ENGL 100. Limitation on Enrollment: Admission to the program. "),
        ("a repeat line", "May be repeated 3 time(s)_x000D_\n"),
        ("a transfer line", "Transferable to CSU and UC. "),
        ("a requirement that only a line break ends", "Prerequisite: WELD 9_x000D_\n"),
        ("a requirement whose heading has no mark", "Advisory AC/R 105 C. Term hours: 27 lecture and 27 laboratory. "),
        ("a requirement wrapped over two lines", "Prerequisite: Completion of the first year of the program, a current card and\nconsent of the instructor.\n"),
        ("a requirement wrapped before a number", "Recommended: Eligibility for ENGL 846 or ESOL_x000D_\n400, or equivalent._x000D_\n")):
    check("comes off: " + label, shown(lead + COURSE), COURSE)

# ---------------------------------------------------------------------------------------------------------------
print("C. what stays")
for label, text in (
        ("a prerequisite, hours and units named in the middle", COURSE + " Prerequisite: WELD 9. The course runs 54 hours. Units: 3. " + COURSE),
        ("a short text, under 80 characters once the line is off", "Prerequisite: MUS 10. Continues the study of the piano."),
        ("a requirement that runs into the course text", "Prerequisite: MUSC 100 Continuation of MUSC 100. " + COURSE),
        ("a sentence that begins like an hours line", "This 40 hour P.O.S.T.-certified course trains field officers. " + COURSE),
        ("a sentence that begins like a units line", "In this noncredit Technical English Writing course, students write reports. " + COURSE),
        ("a sentence that begins like a former number", "Formerly known as British Honduras, Belize is famous for its reefs. " + COURSE),
        ("a sentence that begins like a course number", "Art 13 is an introduction to watercolor painting. The course covers water media, color theory and paint "
         "mixing, and students paint from life."),
        ("a sentence that begins like a requirement", "No prerequisite knowledge of music is assumed. " + COURSE),
        ("a part of the description", "Part 1: Provides the concepts of nursing care. Part 2: Applies them. " + COURSE)):
    check("stays: " + label, shown(text), text)
check("a units line gives way at the course's own words", shown("3 Units Field Studies in the desert, with trips to the coast. " + COURSE),
      "Field Studies in the desert, with trips to the coast. " + COURSE)
for text in (GFCD_M1030, SONO_M1006, "Prerequisite: WELD 9.\n" + COURSE):
    once = shown(text)
    check("a second pass changes nothing: " + once[:40], shown(once), once)

# ---------------------------------------------------------------------------------------------------------------
print("D. the seam")
OFFICIAL = "Prerequisite: AAA 90._x000D_  3 units &amp; the official wordsâ€™ own order. " + COURSE
T = {"AAA 100": {"d": OFFICIAL, "s": od.CID}}
college = {"d": GFCD_M1030, "s": "local catalog (COCI)"}
check("an official text does not change by one character, even one that carries codes", od.choose("AAA 100", "C-ID", T, college), {"d": OFFICIAL, "s": od.CID})
table = od.load()
check("nor does any official text on file (%d)" % len(table), [n for n, row in table.items() if od.choose(n, "C-ID", table, college) != row], [])
check("a number with no official text shows the college's, cleaned and labeled a college's", od.choose("ZZZ 900", "C-ID", T, college),
      {"d": shown(GFCD_M1030), "s": od.NO_OFFICIAL})
for source in ("curated", "note: no college text on file"):
    row = {"d": GFCD_M1030, "s": source}
    check("a row marked %r stays word for word" % source, od.choose("AAA M1000", "M-ID", T, row) is row)
draft = {"d": "Prerequisite: none. Covers R&amp;D.", "s": od.DRAFT % 9}
check("a draft stays word for word", od.choose("AAA M1000", "M-ID", T, college, {"AAA M1000": draft}), draft)
check("the source label stays", od.choose("AAA M1000", "M-ID", T, college)["s"], college["s"])
check("no text stays no text", od.choose("AAA M1000", "M-ID", T, None), None)
with open(os.path.join(ROOT, "kb", "_build_coci_lookup.py"), encoding="utf-8") as fh:
    check("the COCI Lookup builder reads the same cleaner, not a copy", "from description_text import clean_desc" in fh.read())

# ---------------------------------------------------------------------------------------------------------------
print("E. the count")
for tally in (dt.CODES, dt.LINES, dt.LEFT):
    tally.clear()
dt.EMPTY.clear()
lines = []
dt.report(lines.append)
check("a run that read no description prints nothing", lines, [])
for course, raw, source in (("AAA M1", GFCD_M1030, "x"), ("AAA M2", SONO_M1006, "x"), ("AAA M3", "Prerequisite: MUS 10. Continues the piano.", "x"),
                            ("AAA M4", "Prerequisite: MUSC 100 Continuation of MUSC 100. " + COURSE, "x"), ("AAA M5", "&nbsp;", "x"),
                            ("AAA M6", "A person's words.", "curated"), ("AAA M7", COURSE, "x")):
    od.choose(course, "M-ID", {}, {"d": raw, "s": source})
dt.report(lines.append)
said = "\n".join(lines)
for part in ("raw spreadsheet code 2", "web tag or entity 1", "opening lines taken off 2 texts", "prerequisite 2", "course number and title 1", "hours 1",
             "advisory 1", "under 80 characters of course text would remain 1", "a requirement whose end the text does not show 1",
             "a person's text, word for word 1", "nothing but codes, so no text shows: 1 (AAA M5)"):
    check("the run prints: " + part, part in said)
for tally in (dt.CODES, dt.LINES, dt.LEFT):
    tally.clear()
dt.EMPTY.clear()

print("\n%d/%d checks passed%s" % (ran[0] - len(fails), ran[0], "; FAILED: " + "; ".join(fails) if fails else ""))
sys.exit(1 if fails else 0)
