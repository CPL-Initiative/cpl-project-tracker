#!/usr/bin/env python3
"""_course_outcomes_elcamino.py: El Camino College's course outline PDFs (S880).

The curriculum committee publishes one PDF a course, linked from ten division pages under
www.elcamino.edu/academic-senate/college-curriculum-committee/course-outlines-of-record/. Two forms are in use:

  the older one (to about 2021)                 the newer one (its foot reads "Effective FA 2026   Page 3 of 5")
    II. OUTCOMES AND OBJECTIVES                   SLO #1 Comprehension
    A. COURSE STUDENT LEARNING OUTCOMES (...)     Students will demonstrate ...
    1. Students will ...   or   SLO #1 TITLE      Course Objectives:
    The above SLOs were the most recent ...       1. Spontaneously generate ...
    B. Course Student Learning Objectives (...)   Major Topics:
    1. Define ...                                 I. Introduction ... (10 hours, lecture)
    III. OUTLINE OF SUBJECT MATTER

The oldest (2011) prints "II. COURSE OBJECTIVES" and no outcomes. An older outline prints an assessment method under each
objective ("Written homework", "Other (specify)" and its own
words after it); a newer one prints its left column ("Student Learning", "Outcomes:") as lines of their own among the
statements. Neither is filed. An independent study's outline prints a note in place of its outcomes ("Student Learning
Outcomes are based on the scope of work described in the Independent Study Project Proposal"), and files none.

kb/_course_outline_index.py lists the PDFs, reading each link with list_course: the list joins a course and its term with
an underscore ("DANC 163_COR Fall 2019.pdf"), which that index's own rule took for a course FALL 2019, so the read of
December 10, 2026 never asked for those outlines. kb/_course_outcomes_read.py reads the PDFs as an outline host with this
parser. A few links open another course's file (RE 13 opens RE 14A), so a row files outcomes only where the PDF prints
the course asked for. An outline names the staff who wrote it after its last section, so a trial files the text up to
the end of the objectives with every line that may name a person left out.
"""
from __future__ import annotations

import difflib
import functools
import glob
import gzip
import hashlib
import html
import importlib.util
import inspect
import itertools
import json
import os
import re
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))


def _load(name: str, fname: str):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, fname))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


# The course keys, the titles and the Active-program courses only the State's file names.
state = _load("state_courses", "state_courses.py")
key, same_title = state.key, state.same_title

HOST = "www.elcamino.edu"
COLLEGE = "El Camino College"
SLUG = "el_camino"
MIS = "721"          # the college's code in the State's files (kb/reference/mis_district_college_codes.json)
ROOT = "/academic-senate/college-curriculum-committee/course-outlines-of-record/"
# The December read's own flag for these PDFs, so one filter still finds every row of the source.
FLAG, CONFIDENCE = "source_elcamino_cor_pdf", 70
NO_CODE_FLAG = "printed_code_unread"        # the PDF's heading gave no code to check against the link's
NEW_CODE_FLAG = "outline_prints_new_code"   # the PDF prints a code no course of the State's list has, for the same title
TWIN_FLAG = "listed_under_another_subject"  # the list has the course's number and title under another subject (ART 101, AHIS 101)
TITLE_FLAG = "title_differs"
NAME_ONLY_FLAG = "outcome_short_name_only"  # the outline prints the outcomes' short names and no statement
NAME_ONLY_CONFIDENCE = 40
BREAKS_FLAG = "outcome_breaks_inferred"     # the outline marks no outcome's start, or its marks and its sentences differ
CUT_FLAG = "outcome_cut_short"              # the PDF itself ends a statement after its verb (PE 402)
NO_LETTER_FLAG = "character_unread"         # the PDF's font names no letter for a character of a statement
JOINED_FLAG = "letters_from_the_outlines_own_words"      # the same, read from the word printed in full elsewhere in it
LOOSE_CONFIDENCE = 60


def _ws(text: str | None) -> str:
    return re.sub(r"\s+", " ", (text or "").replace("\xa0", " ").replace("\u00ad", "-")).strip()


def on_host(url: str | None) -> bool:
    return urllib.parse.urlparse(url or "").netloc.lower() == HOST


# ---- the list of outlines ------------------------------------------------------------------------------------------

# "DANC 163_COR Fall 2019.pdf", "JAPA-21_FALL 2021.pdf", "MUSI 222abcd COR_effective FA 2025", "C H 1 COR_effective FA
# 2021", "NESL 03C_COR Fall 2018": the subject and the number a name opens with, whatever joins them.
NAME_CODE = re.compile(r"^\s*([A-Za-z]{1,7}(?: [A-Za-z](?![A-Za-z0-9]))?)(?:[ _-]*(C?\d{1,4}(?:\.\d{1,2})?[A-Za-z]{0,4})|"
                       r"[ _-]+([A-Z]))(?![A-Za-z0-9])")
TERM = re.compile(r"(?<![A-Za-z])(WINTER|SPRING|SUMMER|FALL|WI|SP|SU|FA)[ _]*((?:19|20)\d{2})(?!\d)", re.I)
SEASONS = {"WI": "winter", "WINTER": "winter", "SP": "spring", "SPRING": "spring", "SU": "summer", "SUMMER": "summer",
           "FA": "fall", "FALL": "fall"}
SEASON_ORDER = ("winter", "spring", "summer", "fall")
# Words a name may open with before a number that is no course's ("Fall 2019", "COR 2015").
NOT_SUBJECTS = {"COR", "FALL", "FA", "SPRING", "SP", "SUMMER", "SU", "WINTER", "WI", "PAGE", "EFFECTIVE"}


def name_code(name: str | None) -> str | None:
    """The course a link's text or a file's name opens with: "MUSI 222abcd COR" reads MUSI 222ABCD, "C H 1" CH 1."""
    m = NAME_CODE.match(re.sub(r"[\u00a0\u202f\u2007]", " ", name or ""))
    if not m:
        return None
    subject = m.group(1).replace(" ", "").upper()
    return None if subject in NOT_SUBJECTS else "%s %s" % (subject, (m.group(2) or m.group(3)).upper())


def term_of(name: str | None) -> str | None:
    """The term a name carries: "ART 110 COR_effective FA 2026" reads fall 2026."""
    found = TERM.findall(name or "")
    return "%s %s" % (SEASONS[found[-1][0].upper()], found[-1][1]) if found else None


def term_rank(term: str | None) -> tuple[int, int]:
    if not term:
        return (0, 0)
    season, year = term.split()
    return (int(year), SEASON_ORDER.index(season))


def list_course(text: str | None, href: str | None) -> dict:
    """What one link of a division page says: the course of its text, the course of its file, and the later of the two
    terms they carry."""
    name = urllib.parse.unquote(urllib.parse.urlparse(href or "").path.rsplit("/", 1)[-1])
    code, file_code = name_code(text), name_code(name)
    return {"code": code or file_code, "file_code": file_code,
            "term": max((term_of(text), term_of(name)), key=term_rank)}


def _entry(files: list[dict], title: str | None) -> dict:
    """The index's entry for the files the lists link for one course: the one of the later term is its report, the others
    are kept as also (RC 176: fall 2025, spring 2020). A course whose only file is a Word document has no report, and
    says so."""
    files = sorted(files, key=lambda x: term_rank(x["term"]), reverse=True)       # stable: the page's order among equals
    pdfs = [x for x in files if x["href"].lower().endswith(".pdf")]
    first = (pdfs or files)[0]
    out = {"title": title, "course_id": None, "reports": [first["href"]] if pdfs else [],
           "link_text": (first.get("text") or "")[:80], "page": first.get("page"), "list_term": first["term"],
           "file_code": first["file_code"]}
    also = [x["href"] for x in files if x is not first]
    if also:
        out["also"] = also
    if not pdfs:
        out["why_unread"] = "the list links a Word document, which this read does not open: %s" % first["href"]
    return out


def list_index(links: list[dict], courses: list[tuple[str, str]]) -> tuple[dict, list[dict]]:
    """({course: [entry]}, links that name no course) from every outline link of the ten division pages. courses: the
    college's courses as the State lists them, (code, title).

    A course no link names is still asked for on two weaker signs, and its row then files only what the outline's own
    heading confirms (settle): the name of a file that another course's link opens (the link RE 13 opens RE 14A's file),
    and one listed course of the same number and the very same title under another subject (the State's ART 101 is
    AHIS 101 on the list)."""
    titles = {key(code): title for code, title in courses if title}
    by: dict[str, list[dict]] = {}
    no_code = []
    for ln in links:
        got = list_course(ln.get("text"), ln.get("href"))
        if got["code"]:
            by.setdefault(got["code"], []).append({**ln, **got})
        else:
            no_code.append({k: ln.get(k) for k in ("text", "href", "page")})
    index = {code: [_entry(files, titles.get(key(code)))] for code, files in by.items()}
    on_list = {key(code) for code in index}
    for x in [x for files in by.values() for x in files]:
        if x["file_code"] and key(x["file_code"]) not in on_list:
            on_list.add(key(x["file_code"]))
            index[x["file_code"]] = [_entry([x], titles.get(key(x["file_code"])))]
    same: dict[tuple[str, str], list[str]] = {}
    for code in index:
        if titles.get(key(code)):
            same.setdefault((key(code.split(" ")[-1]), state.title_words(titles[key(code)])), []).append(code)
    for code, title in courses:
        twins = same.get((key(code.split(" ")[-1]), state.title_words(title)), []) if title else []
        if len(twins) == 1 and key(code) not in on_list:
            on_list.add(key(code))
            index[code] = [{**index[twins[0]][0], "title": title, "listed_as": twins[0]}]
    return index, no_code


# A link's words that name an outline: "PHYS 1A_COR Spring 2021.pdf", "ASL 130 COR_effective FA 2026".
NAMES_OUTLINE = re.compile(r"(?:^|[ _])COR(?![A-Za-z])|\.(?:pdf|docx?)\s*$", re.I)


def links_without_file(pages: list[dict], outline) -> list[dict]:
    """The links that name a course's outline and open no file: PHYS 1A's opens the list page itself. outline: the
    pattern an outline's path matches."""
    out = []
    for page in pages:
        for ln in page.get("links") or []:
            href = urllib.parse.urljoin(page.get("url") or "", (ln.get("href") or "").split("#")[0])
            if (NAMES_OUTLINE.search(ln.get("text") or "") and name_code(ln.get("text"))
                    and not outline.search(urllib.parse.urlparse(href).path)):
                out.append({"code": name_code(ln["text"]), "text": _ws(ln["text"])[:80], "href": href, "page": page.get("url")})
    return out


def courses(root: str = HERE) -> list[tuple[str, str]]:
    """The college's Active courses as the State lists them, (code, title)."""
    return sorted(state.subject_list(SLUG, root).values())


@functools.lru_cache(maxsize=None)
def own_codes() -> frozenset:
    """The keys of every course the State lists for the college."""
    return frozenset(key(code) for code, _ in courses())


def listed_courses(record_codes, index: dict, root: str = HERE) -> tuple[list[dict], list[dict]]:
    """(courses, left): the Active-program courses only the State's file names (kb/state_courses.py), each with its
    outline from the list. The records spell a course taken four times with four letters (DANC 287ABCD), which the
    index's own code rule does not read, so no read had asked for those."""
    courses, left = state.listed_courses(SLUG, COLLEGE, MIS, record_codes, root)
    by_key = {key(code): entries[0] for code, entries in index.items()}
    out = []
    for c in courses:
        entry = by_key.get(key(c["code"]))
        if entry and entry["reports"]:
            out.append({**c, "report": entry["reports"][0], "list_term": entry["list_term"], "file_code": entry["file_code"]})
        else:
            left.append({"code": c["code"], "control_number": c.get("control_number"), "title": c.get("title"),
                         "why": (entry or {}).get("why_unread") or "the college's lists link no outline for it"})
    return out, left


# ---- one outline ---------------------------------------------------------------------------------------------------

HEADING_LINES = 60
LEFT_OUT = "(left out)"      # what filed_text writes in place of a line's words
SUBJECT_AND_NUMBER = re.compile(r"\bSubject\s+and\s+Number\s*:\s*(\S.*)$", re.I)
ACRONYM = re.compile(r"\b(?:Course\s+)?Acronym\s*:\s*([A-Za-z&]{1,8}(?: [A-Z](?![a-z]))?)(?![A-Za-z])", re.I)
SUBJECT = re.compile(r"^Subject\s*:\s*([A-Za-z&][A-Za-z&/, -]*?)\s*(?:\bCourse\s+Number\b.*)?$", re.I)
# "Course Number: 100", "FILM Course Number: 154", "Course Number: BSRC 481".
NUMBER = re.compile(r"(?:(?<![A-Za-z])([A-Z]{1,8}(?: [A-Z])?)\s+)?(?:\bCourse\s+)?\bNumber\s*:\s*((?:[A-Z]{1,8}\s*)?C?\d{1,4}[A-Za-z0-9.]*)")
TITLE = re.compile(r"\b(?:Descriptive\s+)?Title\s*:\s*(\S.*)$", re.I)
SLO_HEAD = re.compile(r"^(?:[A-Z]\.\s*)?(?:COURSE\s+)?STUDENT\s+LEARNING\s+OUTCOMES?\s*(?::|\(|$)|^OUTCOMES\s*:$", re.I)
OBJ_HEAD = re.compile(r"^(?:(?:[A-Z]|[IVX]{1,4})\.\s*)?Course\s+(?:Student\s+Learning\s+)?Objectives\b\s*(?::|\(|$)", re.I)
# The objectives end where the outline's subject matter begins.
OBJ_END = re.compile(r"^(?:[IVX]{1,5}\.\s*)?OUTLINE\s+OF\s+SUBJECT\s+MATTER\b|^Major\s+Topics\s*(?::|$|[IVX]{1,4}\.)", re.I)
OLDER = re.compile(r"\bmajor\s+learning\s+objective\b", re.I)
# The page's own words after the outcomes: the note on newer ones, and the form's note before its objectives.
RECENT = re.compile(r"^The\s+above\s+SLOs\s+were\s+the\s+most\s+recent\b|^For\s+the\s+most\s+current\s+SLO\b|"
                    r"^\(?The\s+major\s+learning\s+objectives?\s+for\b", re.I)
STUDY_NOTE = re.compile(r"^(?:\d{1,2}[.)]\s*)?Student\s+Learning\s+Outcomes\s+are\s+based\s+on\b", re.I)
# A line among the outcomes about how they are kept: "SLOS updated as listed in Nuventive as of 2/2/2020." (LAW 12),
# "SLO revisions are completed via the SLO Change Form available on the College Curriculum" / "Committee website." (LAW 95).
KEPT_NOTE = re.compile(r"^SLOs?\s+(?:updated\s+as\s+listed|revisions\s+are\s+completed)\b|^Committee\s+website\.?$|"
                       r"^\(The\s+course\s+student\s+learning\s+outcomes\s+are\s+listed\s+below\.?\)$", re.I)
# The status the college's outcomes software prints after a statement ("... H. habilis). (Active)", ANTH 1).
STATUS = re.compile(r"\s*\((?:Active|Inactive)\)$")
# A page number, or the next statement's number, run on to a sentence's end ("... while swimming freestyle.3.", PE 240B).
RUN_ON_NUMBER = re.compile(r"(?<=[a-z]\.)\d{1,2}\.$")
SLO_ITEM = re.compile(r"^(?:\d{1,2}[.)]\s*)?SLO\s*#?\s*(\d{1,2})\b\s*[:.)-]?\s*(.*)$", re.I)
NUMBERED = re.compile(r"^(\d{1,2})[.)](?:\s+(.*))?$")
BARE_NUMBER = re.compile(r"^\d{1,2}[.)]?$")
ROMAN = re.compile(r"^([IVX]{1,5})\.\s+(\S.*)$")
LEAD = re.compile(r"^(?=.*\b(?:students?|learners?|able\s+to|will)\b).{10,200}:$", re.I)
PART = re.compile(r"^Part\s+\d{1,2}\s*:\s*$", re.I)
# A page's foot or head: "Effective FA 2026 Page 3 of 5", "OCEA 10_Spring 2021-Page 3 of 10", a browser's print line.
FOOT = re.compile(r"^(?:Office\s+Use\s+Only\s*:.*|.{0,60}\bPage\s+\d+\s+of(?:\s+\d+)?|COURSE\s+OUTLINE\s+OF\s+RECORD\s*\W\s*(?:Official|Approved)|"
                  r"(?:Page\s+\d+\s+of\s+\d+|\d{1,2}/\d{1,2}/\d{4})?\s*Course\s+Outline\s+El\s+Camino\b.*|"
                  r"(?:\d{1,2}/\d{1,2}/\d{4}\s*)?\S*\b(?:curricunet\.com|tep\.elcamino\.edu)/\S*(?:\s+\d+/\d+)?|"
                  r"Page\s+\d+\s+of\s+\d+\s*Form\s+\d+\b.*)$", re.I)
HIDDEN = re.compile(r"^(?:[a-z] ){4,}[a-z]$")     # the tails of a line hidden under a cell: "p p p g g p g y g p" (PE 257)
FOOT_HEAD = re.compile(r"^COURSE\s+OUTLINE\s+OF\s+RECORD\b", re.I)
FOOT_CUT = re.compile(r"\bPage\s+\d+\s+of$", re.I)
FOOT_TERM = re.compile(r"^Effective\s+((?:[A-Z]{2,8})\s+(?:19|20)\d{2})\s+Page\b", re.I)
# The newer form's left column, a cell of one to three lines, and its labels where the first line of the right column
# stands beside them ("Course Objectives: 1. Examine the ancient origins of biotechnology.").
COLUMN = {"student learning", "outcomes:", "student", "learning", "student learning outcomes:", "learning outcomes:",
          "course objectives:"}
COLUMN_JOINS = ((("course",), ("objectives:",), "Course Objectives:"), (("major",), ("topics:",), "Major Topics:"),
                (("student learning", "student"), ("outcomes:", "learning outcomes:"), "Student Learning Outcomes:"),
                (("student learning", "student"), ("objectives:", "learning objectives:"), "Course Objectives:"),
                (("course",), ("acronym:",), "Course Acronym:"), (("course",), ("number:",), "Course Number:"),
                (("subject and",), ("number:",), "Subject and Number:"), (("descriptive",), ("title:",), "Descriptive Title:"))
LABEL_TEXT = re.compile(r"^((?:Student\s+)?(?:Learning\s+)?Outcomes|(?:Course\s+|(?:Student\s+)?Learning\s+)?Objectives|"
                        r"Acronym|Number|Title|Topics)\s*:\s*(\S.*)$", re.I)
SPLIT_LABELS = {"student learning outcomes", "learning outcomes", "outcomes", "course objectives", "student learning objectives",
                "learning objectives", "objectives"}
# An older outline's assessment methods, each a line of its own under an objective.
MARK = re.compile(r"^[\u25aa\u2022\u25cf\u25a0\u00b7\uf0a7\uf0b7]\s*")
METHODS = {
    "class performance", "clinical evaluation", "completion", "embedded question", "essay exam", "field work",
    "fieldwork", "homework problem", "in class or out-of-class project", "journal kept regularly throughout the course",
    "journal kept throughout course", "lab assignment", "lab report", "laboratory report", "matching item",
    "multiple choice", "no assessment selected", "objective exam", "oral exam", "other exam", "performance exam",
    "presentation", "quizze", "reading report", "term or other paper", "term paper", "true/false", "written assignment",
    "written homework"}                                             # as _singular() reads them
METHOD_NAMED = re.compile(r"^(?:Assessment\s+methods?|Assessed\s+by)\s*:", re.I)         # on either form
METHOD_OTHER = re.compile(r"^Other\s*(?:\(specify\)|:)", re.I)
METHOD_LAST = re.compile(r"\s*\(([A-Za-z][A-Za-z /-]{3,40})\)$")   # "... theories apply to sports. (Written Homework)"
ENDED = re.compile(r"[.;:?!)\"\u201d]\s*$")
# An outcome's short name before its statement ("Analysis of Content Students will be able to demonstrate ..."): words that
# end on a capital, with no mark among them, and open on none of those a sentence opens with.
SENTENCE = r"(?:The\s+|Successful\s+)?(?:Students?|Learners?)\s+(?:will|should|can|could|must|shall|are|is|recognize)\b"
NAME_FIRST = re.compile(r"^(?!(?:Upon|By|At|After|When|Given|In|On|With|During|For|Through|The|A|An|All|Successful|Honors)\b)"
                        r"([A-Z][^.:;!?,]{1,80}?)\s+(%s.*)$" % SENTENCE)
STUDENT_FIRST = re.compile(r"^%s" % SENTENCE)
RUNS_ON = re.compile(r"\b%s|\s(?:the|an?|and|or|of|to|in|for|with|by|from|on|at|as|that|which)$" % SENTENCE)
CUT_SHORT = re.compile(r"^%s\s+[a-z]+$" % SENTENCE)          # "Students will differentiate", and the form ends
OPENS = re.compile(r"^(?:%s|Upon\b|Given\b|At\s+the\s+(?:end|completion)\b)" % SENTENCE)
# The same with a statement that opens on its setting ("Natural Selection In a written assignment, students will ...",
# "Fundamental Principles On examination ..."): the name is in title case throughout.
TITLED = r"[A-Z][\w'\u2019-]*(?:\s+(?:[A-Z][\w'\u2019-]*|of|the|and|in|for|to|with|a|an)){0,8}"
SETTING_NEXT = re.compile(r"^(%s)\s+((?:In|On|Upon|Given|Following|Through|After)\s+(?:(?:an?|the)\s+)?[a-z].*)$" % TITLED)
TITLED_LINE = re.compile(r"^%s$" % TITLED)
# "1. 6. Student will demonstrate a perfect pass 9 out of 10 times. 5. ..." (PE 110ABC): one outcome, printed as the
# levels of a scale from its highest number down.
SCALE = re.compile(r"^([3-9])[.)]\s+\S")
# Some outlines print their labels between stars ("* Course Acronym:* ART * Course Number:* 195"), or a star after each
# value ("FILM Course Number: 154*").
STARS = re.compile(r"(?:^|(?<=\s))\*\s+|(?<=:)\s*\*(?=\s|$)|(?<=\w)\*$")
# From a line that opens with these words on, an outline names the people who wrote and approved it.
STAFF = re.compile(r"^(?-i:(?=[A-Z]))(?:(?:last\s+|course\s+)?(?:created|originated|initiated|prepared|submitted|reviewed|revised|approved)"
                   r"(?:\s+(?:and|or|and/or)\s+\w+)?\s+by\b|(?:originator|authors?|created|reviewed|revised)\s*:|"
                   r"(?:last\s+)?board\s+approv)", re.I)
# The sections that may follow the two this parser reads, where an outline prints no subject matter's heading after them.
LATER = re.compile(r"^(?:[IVX]{1,5}\.\s*)?(?:PRIMARY\s+METHOD|INSTRUCTIONAL\s+METHODS|METHODS?\s+OF\s+(?:EVALUATION|INSTRUCTION)|"
                   r"(?:REQUIRED\s+|REPRESENTATIVE\s+)?TEXT(?:S|BOOKS?)?\b|TYPICAL\s|CONDITIONS\s+OF\s+ENROLLMENT|WORK\s+OUTSIDE|"
                   r"UP-TO-DATE|TOTAL\s+(?:LECTURE|LABORATORY|LAB|COURSE)\b)")


LIGATURES = {"\ufb00": "ff", "\ufb01": "fi", "\ufb02": "fl", "\ufb03": "ffi", "\ufb04": "ffl"}
NO_LETTER = "\ufffd"          # stands for a character the PDF's font gives no letter for
JOINED = ("ti", "tt", "ft", "tf", "ff", "fi", "fl", "tti", "ffi", "ffl")      # what one glyph may join
WORD = re.compile(r"[A-Za-z\ufffd]+")


def letters(text: str) -> str:
    """The PDF's text with its entities read ("&nbsp;SLO #2", ACRP 5D), a ligature as its letters, and NO_LETTER for a
    control character, which stands where a font names no letter and which no database column takes."""
    text = re.sub(r"&(?:[A-Za-z]{2,8}|#\d{1,6});", lambda m: html.unescape(m.group(0)), text)
    return re.sub(r"[\x00-\x08\x0e-\x1f]", NO_LETTER, re.sub(r"[\ufb00-\ufb04]", lambda m: LIGATURES[m.group(0)], text))


def joined_letters(items: list[str], text: str) -> list[str]:
    """Statements whose font draws two or three letters as one glyph and names none of them ("solu\ufffdon"), with those
    letters: the ones that make every such word a word the same outline prints in full elsewhere (CSCI 2's solution,
    execution, identify, sorting and allocation stand in its objectives). Where no letters do, the statements stay."""
    broken = {w.lower() for x in items for w in WORD.findall(x) if NO_LETTER in w}
    whole = {w.lower() for w in WORD.findall(text) if NO_LETTER not in w}
    for pair in JOINED if broken else ():
        if all(w.replace(NO_LETTER, pair) in whole for w in broken):
            return [x.replace(NO_LETTER, pair) for x in items]
    return items


def outline_lines(text: str) -> list[str]:
    """The outline's lines without its page heads and feet and the stars around its labels. A left-column label of two
    lines reads as one, and a section's label stands on its own line where the section's first words share it."""
    lines = [_ws(STARS.sub(" ", _ws(x))) for x in re.split(r"[\n\f]", letters(text or ""))]
    lines = [x for x in lines if x]
    out: list[str] = []
    cut = False
    for i, line in enumerate(lines):
        was_cut, cut = cut, bool(FOOT_CUT.search(line))
        if FOOT.match(line) or HIDDEN.match(line) or (was_cut and line.isdigit()):
            continue
        if line.lower() == "el camino college" and i + 1 < len(lines) and FOOT_HEAD.match(lines[i + 1]):
            continue
        m = LABEL_TEXT.match(line)
        label, rest = (m.group(1) + ":", m.group(2)) if m else (line, "")
        for first, second, whole in COLUMN_JOINS:
            if out and label.lower() in second and out[-1].lower() in first:
                out[-1] = whole if whole.lower().rstrip(":") in SPLIT_LABELS or not rest else whole + " " + rest
                if rest and out[-1] == whole:
                    out.append(rest)
                break
        else:
            if m and _ws(m.group(1)).lower() in SPLIT_LABELS:
                named = _ws(m.group(1)).lower()
                out += ["Course Objectives:" if named.endswith("objectives") else _ws(m.group(1)) + ":", rest]
            else:
                out.append(line)
    return out


def heading_of(lines: list[str]) -> dict:
    """The course an outline prints in its heading, and its title. The code is the heading's own words where it spells
    its subject out ("Subject and Number: Biology 10H"), and the number alone where it prints no subject; same_course()
    reads both."""
    code = title = subject = number = None
    for line in lines[:HEADING_LINES]:
        m = SUBJECT_AND_NUMBER.search(line)
        if m and not code and m.group(1) != LEFT_OUT:
            words = m.group(1).strip()
            code = words if spelled_out(words) else name_code(words) or words
        m = ACRONYM.search(line) or SUBJECT.match(line)
        if m and not subject:
            subject = m.group(1).strip()
        m = NUMBER.search(line)
        if m and not number and not SUBJECT_AND_NUMBER.search(line):
            subject, number = subject or m.group(1), m.group(2)
            split = re.match(r" (\d+[A-Z]+)$", line[m.end():])
            number += split.group(1) if split and number.isdigit() else ""       # "Course Number: 5 3A" (NESL 53A)
        m = TITLE.search(line)
        if m and not title and m.group(1) != LEFT_OUT:
            title = m.group(1).strip()
    if not code and number:
        words = number if re.match(r"[A-Z]{2}|[A-Z] ", number) or not subject else "%s %s" % (subject, number)
        code = words if spelled_out(words) else name_code(words) or words
    return {"code_printed": code, "title_printed": title}


def _after_note(lines: list[str], start: int) -> int:
    """The line after a heading and the note in parentheses that may follow it and run on for lines."""
    i = start
    if "(" not in lines[i] and i + 1 < len(lines) and lines[i + 1].startswith("("):
        i, start = i + 1, start + 1
    if "(" in lines[i] and ")" not in lines[i]:
        while i + 1 < len(lines) and ")" not in lines[i] and i - start < 6:
            i += 1
    return i + 1


def _join(a: str, b: str) -> str:
    return a + b if a.endswith("-") and b[:1].islower() else (a + " " + b if a and b else a or b)


def _join_all(lines: list[str]) -> str:
    out = ""
    for line in lines:
        out = _join(out, line)
    return out


def sentences(lines: list[str], breaks=lambda x: False) -> list[str]:
    """Statements printed with no number of their own: a new one opens on a capital after a line that ends one, where
    breaks() finds the page's own mark between two, and where both open with the student ("Student will be able to ...
    of the badminton", "Students will develop ...", PE 133ABC)."""
    out, opened = [], True
    for line in lines:
        if breaks(line):
            opened = True
            continue
        if out and not (line[:1].isupper() and (opened or ENDED.search(out[-1])
                                                or (STUDENT_FIRST.match(line) and STUDENT_FIRST.match(out[-1])))):
            out[-1] = _join(out[-1], line)
        else:
            out.append(line)
        opened = False
    return out


def unnamed(text: str) -> str:
    """A statement without the outcome's short name printed before it."""
    for name in (NAME_FIRST, SETTING_NEXT):
        m = name.match(text)
        if m and re.match(r"[A-Z0-9]", m.group(1).split()[-1].strip("(\"'")):
            return m.group(2)
    return text


def _singular(words: str) -> str:
    return re.sub(r"(?<=[a-z][a-rt-z])s\b", "", re.sub(r"[()]", "", words).lower())


def method_line(line: str, older: bool) -> bool:
    """Whether a line is an assessment method and no part of a statement. Only an older outline prints one with no
    label before it."""
    line = MARK.sub("", line)
    return bool(METHOD_NAMED.match(line) or (older and (METHOD_OTHER.match(line) or _singular(line) in METHODS)))


def statement(text: str, older: bool = False) -> str:
    """A statement without what the page prints after it: the software's status, the next number, and an older
    outline's assessment method in parentheses."""
    text = RUN_ON_NUMBER.sub("", STATUS.sub("", text))
    m = METHOD_LAST.search(text) if older else None
    return text[:m.start()] if m and _singular(m.group(1)) in METHODS else text


def slo_items(lines: list[str], older: bool = False) -> tuple[list[str], str | None, bool]:
    """(statements, lead, sure) of the outcomes section. A statement follows its number, or its SLO line, whose own words
    are the outcome's short name: the name is left out where a statement follows it, as the outlines read before were
    filed. One form prints each statement above its SLO line, or all of them above all the lines; there, and where the
    section numbers nothing, a statement ends where its sentence does, and sure says whether the count agrees. An older
    outline may print an assessment method under each outcome too, which is left out."""
    lines = [x for i, x in enumerate(lines) if x.lower() not in COLUMN and not PART.match(x) and x != LEFT_OUT
             and not KEPT_NOTE.match(x)
             # A number on a line of its own, printed again before its statement ("1." and "1. Value Contrast: ...").
             and not (BARE_NUMBER.match(x) and i + 1 < len(lines)
                      and (SLO_ITEM.match(lines[i + 1]) or re.match(r"%s[.)]\s+\S" % x.rstrip(".)"), lines[i + 1])))]
    lead = None
    if lines and LEAD.match(lines[0]) and not SLO_ITEM.match(lines[0]) and not NUMBERED.match(lines[0]):
        lead, lines = lines[0], lines[1:]
    names = [m.group(1) for m in map(SLO_ITEM.match, lines) if m]
    numbers = [x for x in lines if NUMBERED.match(x)]
    if lines and names and not SLO_ITEM.match(lines[0]) and not NUMBERED.match(lines[0]):
        found = [statement(x, older) for x in sentences(lines, SLO_ITEM.match)]
        return found, lead, len(found) == len(set(names))
    if lines and not names and not numbers:
        found = sentences(lines) if not any(MARK.match(x) for x in lines) else marked(lines)
        return [statement(x, older) for x in found], lead, any(MARK.match(x) for x in lines)
    items: list[dict] = []
    scale = False
    for line in lines:
        m = SLO_ITEM.match(line)
        if m:
            # "SLO #2 (No short-title was listed)", MUSI 102B: words about the name, and no name.
            items.append({"name": re.sub(r"^\(.*\)$", "", m.group(2).strip()), "lines": []})
            continue
        m = None if names or scale else NUMBERED.match(line)
        if m and int(m.group(1)) == len(items) + 1:
            words = re.sub(r"^%s[.)]\s+" % m.group(1), "", m.group(2) or "")       # "2. 2. Hue and Color Scheme: ..."
            scale = not items and bool(SCALE.match(words))
            items.append({"name": "", "lines": [words] if words else []})
        elif items and not method_line(line, older):
            items[-1]["lines"].append(line)
    out = []
    for it in items:
        text = ""
        first = it["lines"][:1]
        if (not it["name"] and len(it["lines"]) > 1 and len(first[0].split()) <= 9 and not ENDED.search(first[0])
                and not OPENS.match(first[0]) and (OPENS.match(it["lines"][1]) or (
                    TITLED_LINE.match(first[0]) and " " in first[0] and it["lines"][1][:1].isupper()))):
            it = {"name": first[0], "lines": it["lines"][1:]}       # the name on the number's line, the statement below it
        for line in it["lines"]:
            text = _join(text, line)
        # "SLO #1 Students will identify the" runs on in the next line, whatever letter that opens on: a sentence, not a name.
        if it["name"] and (not text or text[:1].islower() or len(it["name"].split()) > 9 or ENDED.search(it["name"])
                           or RUNS_ON.search(it["name"])):
            text = _join(it["name"], text)
        if text:
            out.append(re.sub(r"^[\u2013\u2014-]\s+", "", MARK.sub("", statement(unnamed(text), older))))
    return out, lead, True


def marked(lines: list[str]) -> list[str]:
    """The items of a list whose lines open with a bullet or a Roman number."""
    out: list[str] = []
    for line in lines:
        m = ROMAN.match(line)
        if m or MARK.match(line):
            out.append(m.group(2) if m else MARK.sub("", line))
        elif out:
            out[-1] = _join(out[-1], line)
    return [x for x in out if x]


def objective_items(lines: list[str], older: bool) -> tuple[list[str], str | None]:
    """(the objectives, their lead), an older outline's assessment methods left out. A few outlines print each number
    under its statement, so the first stands above "1." and the last number has nothing under it (ARCH 199)."""
    lines = [x for x in lines if not PART.match(x) and x.lower() not in COLUMN]
    lead = None
    if lines and LEAD.match(lines[0]) and not NUMBERED.match(lines[0]):
        lead, lines = lines[0], lines[1:]
    if not any(NUMBERED.match(x) for x in lines):
        lines = [x for x in lines if not method_line(x, older)]
        if not lines:
            return [], lead
        found = marked(lines) if ROMAN.match(lines[0]) or MARK.match(lines[0]) else sentences(lines)
        return [statement(x, older) for x in found], lead
    items: list[str] = []
    number, closed = 0, False
    if BARE_NUMBER.match(lines[-1]) and not NUMBERED.match(lines[0]):
        first = next(i for i, x in enumerate(lines) if NUMBERED.match(x))
        items = [_join_all(list(itertools.takewhile(lambda x: not method_line(x, older), lines[:first])))]
        lines, closed = lines[first:-1], True
    above = len(items)
    for line in lines:
        m = NUMBERED.match(line)
        if not m and items and ENDED.search(items[-1]):
            # "4 Identify the historical period style": the next number, printed without its point.
            m = re.match(r"^(%d)\s+([A-Z].*)$" % (number + 1), line)
        n = int(m.group(1)) if m else None
        done = bool(items) and bool(ENDED.search(items[-1]))
        if m and (n == number + 1 or (n == number and items and not items[-1]) or (n == number + 2 and (done or closed))
                  or (n == 1 and (len(items) == above or done))):
            if n == number and items and not items[-1]:
                items[-1] = m.group(2) or ""
            else:
                items.append(m.group(2) or "")
            number, closed = n, False
        elif not items:
            continue
        elif (older and MARK.match(line)) or method_line(line, older):
            closed = True
        elif not closed:
            items[-1] = _join(items[-1], line)
    return [statement(x, older) for x in items if x], lead


def staff_line(lines: list[str], start: int | None) -> int:
    """The first line below start that opens the outline's list of the people who wrote and approved it."""
    return next((i for i in range(start or 0, len(lines)) if STAFF.match(lines[i])), len(lines))


def sections(lines: list[str]) -> dict:
    """Where the outline's two sections stand: slo and objectives, each (first line, line after its last) or None."""
    obj = next((i for i, x in enumerate(lines) if OBJ_HEAD.match(x)), None)
    before = lines[:obj]
    head = next((i for i, x in enumerate(before) if SLO_HEAD.match(x)), None)
    if head is not None and before[head].lower() == "outcomes:":
        # The label's second line, printed below the section's first statement: the section opens at the label's first.
        head = next((i for i in range(max(0, head - 8), head) if before[i].lower() in ("student learning", "student")), head)
    first = head if head is not None else next((i for i, x in enumerate(before) if SLO_ITEM.match(x)), None)
    stop = staff_line(lines, min((i for i in (first, obj) if i is not None), default=None))
    out = {"slo": None, "objectives": None, "note": next((x for x in before if STUDY_NOTE.match(x)), None), "heads": (first, obj)}
    if first is not None:
        start = _after_note(lines, first) if head is not None else first
        out["slo"] = (start, next((i for i in range(start, stop) if RECENT.match(lines[i]) or STUDY_NOTE.match(lines[i])
                                   or i == obj or OBJ_END.match(lines[i])), stop))
    if obj is not None:
        start = _after_note(lines, obj)
        end = next((i for i in range(start, stop) if OBJ_END.match(lines[i])), None)
        out["objectives"] = (start, end if end is not None else next((i for i in range(start, stop) if LATER.match(lines[i])), stop))
    return out


def outline_parse(text: str) -> dict:
    """An outline's outcomes and objectives, the course its heading prints and the term its foot names."""
    lines = outline_lines(text)
    out = heading_of(lines)
    foot = next((m for m in (FOOT_TERM.match(_ws(x)) for x in re.split(r"[\n\f]", text or "")) if m), None)
    out["effective_term"] = term_of(foot.group(1)) if foot else None
    at = sections(lines)
    outcomes, objectives, lead, obj_lead, sure = [], [], None, None, True
    if at["slo"]:
        older = bool(re.search(r"\brepresentative\s+assessment\b", " ".join(lines[at["heads"][0]:at["slo"][0]]), re.I))
        outcomes, lead, sure = slo_items(lines[slice(*at["slo"])], older)
    if at["objectives"]:
        older = bool(OLDER.search(" ".join(lines[at["heads"][1]:at["objectives"][0]])))
        objectives, obj_lead = objective_items(lines[slice(*at["objectives"])], older)
    read = outcomes, objectives
    outcomes, objectives = (joined_letters(x, "\n".join(lines)) for x in read)
    out.update(joined=(outcomes, objectives) != read, outcomes=outcomes, lead=lead, sure=sure, objectives=objectives, objectives_lead=obj_lead,
               study_note=bool(at["note"]) and not outcomes, slo_heading=at["slo"] is not None,
               objectives_heading_printed=at["objectives"] is not None)
    return out


NAMES_SECTION = re.compile(r"\b(?:outcomes?|objectives?|SLOs?)\b", re.I)


def filed_text(text: str) -> str:
    """What a read files of an outline: the heading's course and title, the outcomes and objectives, and the foot that
    names the term, which together give the parser the same row again. Every other line may name the staff who wrote or
    approved the outline, so of the heading's other lines only the label stands, and nothing is filed from the first
    line that speaks of who wrote it. An outline with a section this parser does not find files its lines from the first
    that speaks of outcomes or objectives, so a better parser can read them. A scan, whose PDF holds no text, files an
    empty page."""
    if not (text or "").strip():
        return ""
    lines = outline_lines(text)
    at = sections(lines)
    first, obj = at["heads"]
    end = at["objectives"][1] if obj is not None else None
    loose = next((i for i, x in enumerate(lines) if NAMES_SECTION.search(x)), None) if None in (first, obj) else None
    start = min((i for i in (first, obj, loose) if i is not None), default=None)
    stop = staff_line(lines, start)
    if end is None and start is not None:
        end = next((i for i in range(start + 1, stop) if OBJ_END.match(lines[i]) or LATER.match(lines[i])), min(stop, start + 60))
    head, wanted = [], (SUBJECT_AND_NUMBER, ACRONYM, SUBJECT, NUMBER, TITLE)
    for i, line in enumerate(lines[:min(HEADING_LINES, start if start is not None else HEADING_LINES)]):
        if any(p.search(line) for p in wanted):
            head.append(line)
        elif ":" in line[:40]:
            head.append(line.split(":")[0] + ": " + LEFT_OUT)
    if start is not None:
        head += [x for x in lines[end + 1:min(stop, HEADING_LINES)] if any(p.search(x) for p in (SUBJECT_AND_NUMBER, SUBJECT, ACRONYM, NUMBER))]
    body = [x if "@" not in x else "(a line left out: it holds an address)" for x in lines[start:min(end + 1, stop)]] if start is not None else []
    foot = next((_ws(x) for x in re.split(r"[\n\f]", text or "") if FOOT_TERM.match(_ws(x))), None)
    return "\n".join(head + (body or ["(the outline prints neither outcomes nor objectives this parser finds)"])
                     + ([foot] if foot else [])) + "\n"


LAST_NUMBER = re.compile(r"^(.*?)[ _-]*(C?\d{1,4}(?:\.\d{1,2})?[A-Za-z]{0,4})$")


def spelled_out(words: str) -> bool:
    """Whether a heading spells its subject out: the college's subject codes have four letters at most."""
    m = LAST_NUMBER.match(words.strip())
    return bool(m) and len(re.sub(r"[^A-Za-z]", "", m.group(1))) > 4


def same_course(printed: str, asked: str) -> bool | None:
    """Whether the outline's heading names the course asked for. None: it prints the course's number, and its subject in
    words (Biology 10H for BIOL 10H) or not at all, so the title must say."""
    if key(printed) == key(asked):
        return True
    a, b = LAST_NUMBER.match(printed.strip()), LAST_NUMBER.match(asked.strip())
    open_subject = a and b and key(a.group(2)) == key(b.group(2)) and (spelled_out(printed) or not a.group(1).strip())
    return None if open_subject else False


# ---- one row -------------------------------------------------------------------------------------------------------

# The fields the base parser fills from the PDF; settle() writes its own.
PARSED_FIELDS = ("shape", "heading", "lead", "outcomes", "maps_to", "groups", "parsed_from", "why_none", "no_slos_why",
                 "unclosed", "fingerprint", "objectives", "objectives_heading", "objectives_lead",
                 "objectives_fingerprint", "objectives_why", "objectives_same_as_slos", "heading_rule", "page_words",
                 "offered_at")


def fingerprint(items: list) -> str:
    return hashlib.md5(json.dumps(items, ensure_ascii=False).encode("utf-8")).hexdigest()


def settle(row: dict, text: str) -> dict:
    """The row of one outline PDF with the outcomes and objectives its text prints, its flags and its confidence. A file
    of another host, one that did not answer 200 and one that printed no text come back as they were."""
    if not on_host(row.get("report")) or row.get("status") != 200 or not (text or "").strip():
        return row
    got = outline_parse(text)
    asked = row.get("code")
    asked_title = row["coci_title"] if "coci_title" in row else row.get("title")
    printed, title = got["code_printed"], got["title_printed"]
    agrees = same_title(title, asked_title) if title and asked_title else None
    out = {k: v for k, v in row.items() if k not in PARSED_FIELDS}
    out.update(coci_title=asked_title, title=title or asked_title, printed_code=printed,
               effective_term=got["effective_term"] or row.get("list_term"), shape="none", heading=None, lead=None,
               outcomes=[], maps_to=None, parsed_from="text", fingerprint=None, objectives=[], objectives_heading=None,
               objectives_lead=None, objectives_fingerprint=None)
    flags, confidence, why = [FLAG], CONFIDENCE, None
    same = same_course(printed, asked) if printed else None
    if same is None and not (printed and agrees):
        # The heading gives no code, or a number whose title does not settle it: the link's words are the only other sign.
        if row.get("file_code") and key(row["file_code"]) != key(asked):
            why = "the link opens the file of another course: %s" % row["file_code"]
        elif not printed or agrees is None:
            flags.append(NO_CODE_FLAG)
            confidence = LOOSE_CONFIDENCE
    elif same is None and row.get("file_code") and key(row["file_code"]) != key(asked):
        flags.append(TWIN_FLAG)
        confidence = LOOSE_CONFIDENCE
    elif same is False and agrees and key(printed) not in own_codes():
        flags.append(NEW_CODE_FLAG)
        confidence = LOOSE_CONFIDENCE
    elif same is False:
        # The link ECHT 142 opens the outline of ECHT 144, a course of its own with nearly the same title.
        why = "the link opens the outline of another course: %s (%s)" % (printed, title)
    if agrees is False and not why:
        flags.append(TITLE_FLAG)
        confidence = LOOSE_CONFIDENCE
    if out["effective_term"]:
        flags.append("outline_effective_" + out["effective_term"].replace(" ", "_"))
    if why:
        return {**out, "confidence": confidence, "flags": flags, "why_none": why}
    outcomes, objectives = got["outcomes"], got["objectives"]
    if outcomes and not got["sure"]:
        flags.append(BREAKS_FLAG)
        confidence = LOOSE_CONFIDENCE
    if any(CUT_SHORT.match(x) for x in outcomes):
        flags.append(CUT_FLAG)
        confidence = LOOSE_CONFIDENCE
    if any(NO_LETTER in x for x in outcomes + objectives):
        flags.append(NO_LETTER_FLAG)
        confidence = LOOSE_CONFIDENCE
    if got["joined"]:
        flags.append(JOINED_FLAG)
        confidence = LOOSE_CONFIDENCE
    if outcomes and all(len(x.split()) <= 4 and not ENDED.search(x) for x in outcomes):
        flags.append(NAME_ONLY_FLAG)
        confidence = NAME_ONLY_CONFIDENCE
    if outcomes:
        out.update(shape="list" if len(outcomes) > 1 else "paragraph", outcomes=outcomes, lead=got["lead"],
                   heading="Course Student Learning Outcomes", fingerprint=fingerprint(outcomes))
    else:
        out["no_slos_why" if objectives else "why_none"] = (
            "the PDF's font names no letters, so its text reads as no words" if not READS.search(text) else
            "the outline prints a note in place of its outcomes: they follow each student's own agreement or proposal"
            if got["study_note"] else "the outline prints its outcomes heading and no outcome under it"
            if got["slo_heading"] else "the outline prints no outcomes heading")
    if objectives:
        out.update(objectives=objectives, objectives_heading="Course Objectives", objectives_lead=got["objectives_lead"],
                   objectives_fingerprint=fingerprint(objectives))
    return {**out, "confidence": confidence, "flags": flags}


# ---- a second look at a PDF whose text gives no outcome ------------------------------------------------------------

READS = re.compile(r"\bcourse\b", re.I)      # stands in every outline whose text reads as words


class KeepsFile:
    """The census's reader with the last file it fetched kept, so a second look asks the college for nothing."""

    def __init__(self, reader):
        self.reader, self.last, self.loads = reader, None, getattr(reader, "loads", 0)
        self.request = self

    def __getattr__(self, name):                # its robots rule, its delay and the rest are the reader's own
        return getattr(self.reader, name)

    def get(self, url, **kw):
        self.last = self.reader.request.get(url, **kw)
        return self.last


def second_look(row: dict, text: str, last, read=None) -> tuple[dict, str]:
    """(row, text) of an outline whose text gives no outcome, read again from the bytes already fetched: pdfminer
    decodes some fonts pypdf cannot, and keeps a table's cells beside their labels where pypdf prints all the labels
    first (ASTR 20). The second text stands only where the parser finds more in it, and the row says what it found."""
    first = outline_parse(text)
    if row.get("status") != 200 or first["outcomes"] or first["study_note"] or last is None:
        return row, text
    if read is None:
        from _program_requirements_pilot import pdfminer_pages as read
    got = read({"data": last.body()})
    again = "\n".join(got.get("pages") or [])
    if not READS.search(text):
        print("     %-10s text with no words: %r; pdfminer: %r" % (row.get("code"), text[:80], (again or got.get("error") or "")[:160]))
    more = outline_parse(again)
    if (bool(more["outcomes"]), bool(more["objectives"])) > (False, bool(first["objectives"])):
        return {**row, "extractor": "pdfminer", "chars": len(again), "second_look": "pdfminer"}, again
    return {**row, "second_look": "pdfminer: %s" % (got.get("error") or "no more than pypdf's text gives")}, text


# ---- the outlines' own text beside a full read --------------------------------------------------------------------

def pages_path(read_path: str) -> str:
    """read_<run>_p1of1.json's pages file: pages_<run>_p1of1.jsonl.gz, one JSON line an outline."""
    folder, name = os.path.split(read_path)
    return os.path.join(folder, re.sub(r"^read_(.*)\.json$", r"pages_\1.jsonl.gz", name))


def keep_page(read_path: str, code: str, text: str) -> None:
    """What filed_text keeps of one outline, filed beside the full read's rows, so a better parser settles the rows again
    with no second read of the college's site."""
    with gzip.open(pages_path(read_path), "at", encoding="utf-8") as f:
        f.write(json.dumps({"code": code, "text": filed_text(text)}, ensure_ascii=False) + "\n")


def filed_read(folder: str) -> bool:
    """Whether a folder holds full reads of this host with their pages."""
    return bool(glob.glob(os.path.join(folder, "pages_*_p*of*.jsonl.gz"))) and os.path.basename(os.path.normpath(folder)) == SLUG


def settle_again(folder: str, finish, summarize, parser: str, at: str) -> int:
    """Every full read of the folder settled again from the pages filed beside it, with no page read. finish: the
    reader's own last step on a row; a row whose page is not filed stays as it was, and is counted."""
    for path in sorted(glob.glob(os.path.join(folder, "read_*_p*of*.json"))):
        if not os.path.exists(pages_path(path)):
            print("%s: no pages filed; left as read" % os.path.basename(path))
            continue
        with gzip.open(pages_path(path), "rt", encoding="utf-8") as f:
            pages = {x["code"]: x["text"] for x in map(json.loads, f)}
        with open(path, encoding="utf-8") as f:
            doc = json.load(f)
        moved = missing = 0
        for i, row in enumerate(doc["rows"]):
            if row.get("status") != 200:
                continue
            if row["code"] not in pages:
                missing += 1
                continue
            again = finish(settle(dict(row), pages[row["code"]]))
            moved += again != row
            doc["rows"][i] = again
        doc.update(summary=summarize(doc["rows"]), parser_fingerprint=parser, reparsed_at=at,
                   reparsed_note="settled again from the outlines' own text filed beside this read (%s)"
                   % os.path.basename(pages_path(path)))
        with open(path, "w", encoding="utf-8") as f:
            json.dump(doc, f, indent=1, ensure_ascii=False)
        print("%s: %d rows, %d moved, %d with no page filed" % (os.path.basename(path), len(doc["rows"]), moved, missing))
    return 0


# ---- the gate ------------------------------------------------------------------------------------------------------

# A full read waits on this many courses compared with the outcomes already held, and this share of them alike.
RECALL_COURSES, RECALL_SHARE, ALIKE = 12, 0.9, 0.85
# What the December read left inside a statement: the left column's label, a page's own words.
OLD_LABEL = re.compile(r"^(?:Student\s+Learning(?:\s+Outcomes)?\s*:?|Outcomes\s*:|Course\s+Objectives\s*:|SLO\s*#?\s*\d+\s*[:.]?)\s*",
                       re.I)


OLD_TAIL = re.compile(r"\s*(?:\b[A-Z]\.\s*)?Course\s+Objectives\s*\(.*$", re.I)


def bare(text: str | None) -> str:
    """A statement without its label, spacing, case and marks, to compare two readers of one PDF."""
    out = OLD_TAIL.sub("", _ws(text))
    while OLD_LABEL.match(out):
        out = OLD_LABEL.sub("", out, count=1)
    return re.sub(r"[^a-z0-9]+", " ", out.lower()).strip()


def held_rows(out_dir: str) -> dict[str, dict]:
    """{course key: the filed row} for every course a complete filed read of this host printed outcomes for; the newest
    read wins. Trials are aside, and so are this parser's own full reads (the ones with their pages beside them): a
    parser compared with itself proves nothing."""
    out = {}
    for path in sorted(glob.glob(os.path.join(out_dir, "*", "read_*_p*of*.json")), key=os.path.basename):
        if os.path.basename(os.path.dirname(path)).startswith("trial_") or os.path.exists(pages_path(path)):
            continue
        with open(path, encoding="utf-8") as f:
            head = f.read(4000)
            if HOST not in head:
                continue
            f.seek(0)
            doc = json.load(f)
        if doc.get("complete") and on_host(doc.get("host")):
            # A list that holds only the left column's label is no outcome (CTEC 502's was "Outcomes:").
            out.update({key(r.get("code")): r for r in doc.get("rows") or []
                        if r.get("status") == 200 and any(bare(x) for x in r.get("outcomes") or [])})
    return out


def shared(mine: list[str], theirs: list[str]) -> int:
    """How many of the held statements this parser reads too, each held one paired with one of ours."""
    left, n = [bare(x) for x in mine], 0
    for want in (bare(x) for x in theirs):
        best = max(left, key=lambda x: difflib.SequenceMatcher(None, x, want).ratio(), default=None)
        if best is not None and difflib.SequenceMatcher(None, best, want).ratio() >= ALIKE:
            left.remove(best)
            n += 1
    return n


def compare(rows: list[dict], held: dict[str, dict]) -> dict:
    """A trial's rows against the outcomes already held for the same courses. right: every statement held, and no other.
    A course whose file is not the one the held row was read from was revised since: it is counted apart."""
    right, wrong, revised, new, filled = 0, [], [], 0, 0
    for r in rows:
        h = held.get(key(r.get("code")))
        mine = r.get("outcomes") or []
        if h is None:
            new += 1
            filled += 1 if mine else 0
            continue
        theirs = [x for x in h.get("outcomes") or [] if bare(x)]
        if len(mine) == len(theirs) == shared(mine, theirs):
            right += 1
        elif r.get("report") != h.get("report"):
            revised.append(r.get("code"))
        else:
            wrong.append((r.get("code"), len(mine), len(theirs), shared(mine, theirs)))
    return {"compared": right + len(wrong), "right": right, "wrong": wrong, "revised": revised, "new": new,
            "new_with_outcomes": filled}


def newest_trial(out_dir: str) -> dict | None:
    best = None
    for path in glob.glob(os.path.join(out_dir, "trial_*", "read.json")):
        with open(path, encoding="utf-8") as f:
            doc = json.load(f)
        if on_host(doc.get("host")) and (best is None or int(doc.get("run") or 0) > int(best.get("run") or 0)):
            best = doc
    return best


def held_recall(out_dir: str, parser: str) -> dict:
    """The gate: the newest filed trial of this host, read by the current parser, against the outcomes already held."""
    trial = newest_trial(out_dir)
    if trial is None:
        return {"ok": False, "why": "no trial of %s is filed" % HOST}
    if trial.get("parser_fingerprint") != parser:
        return {"ok": False, "why": "trial %s was read by another parser: run the trial again" % trial.get("run")}
    got = compare(trial.get("rows") or [], held_rows(out_dir))
    ok = got["compared"] >= RECALL_COURSES and got["right"] >= RECALL_SHARE * got["compared"]
    return {**got, "trial": trial.get("run"), "ok": ok,
            "why": None if ok else "%d of %d courses read the same as the outcomes already held; a full read needs %d%% "
            "of at least %d" % (got["right"], got["compared"], int(RECALL_SHARE * 100), RECALL_COURSES)}


def trial_courses(courses: list[dict], held: dict[str, dict], n: int) -> list[dict]:
    """A trial's files: half courses a filed read already holds outcomes for, half courses none holds, each half spread
    evenly over the list."""
    if n >= len(courses):
        return courses
    known = [c for c in courses if key(c["code"]) in held]
    fresh = [c for c in courses if key(c["code"]) not in held]
    k = min(len(known), max(n // 2, n - len(fresh)))
    even = lambda items, m: [items[i * len(items) // m] for i in range(m)] if m else []
    picked = {id(c) for c in even(known, k) + even(fresh, min(len(fresh), n - k))}
    return [c for c in courses if id(c) in picked]


# What an outline's parse rests on, for the reader's parser fingerprint: a change to any of these is another parser.
PARTS = ("_ws", "name_code", "term_of", "letters", "joined_letters", "outline_lines", "heading_of", "_after_note", "_join", "_join_all", "sentences",
         "unnamed", "_singular", "method_line", "statement", "slo_items", "marked", "objective_items", "sections", "outline_parse", "spelled_out", "same_course", "settle")
PATTERNS = ("NAME_CODE", "TERM", "SUBJECT_AND_NUMBER", "ACRONYM", "SUBJECT", "NUMBER", "TITLE", "SLO_HEAD", "OBJ_HEAD",
            "OBJ_END", "OLDER", "RECENT", "STUDY_NOTE", "KEPT_NOTE", "STATUS", "RUN_ON_NUMBER", "METHOD_NAMED", "METHOD_OTHER",
            "METHOD_LAST", "SETTING_NEXT", "TITLED_LINE", "SCALE", "STUDENT_FIRST", "RUNS_ON", "CUT_SHORT", "READS", "SLO_ITEM", "NUMBERED", "BARE_NUMBER", "ROMAN", "LEAD", "NAME_FIRST", "OPENS", "PART", "FOOT", "HIDDEN",
            "WORD", "FOOT_HEAD", "FOOT_CUT", "FOOT_TERM", "LABEL_TEXT", "STARS", "STAFF", "LATER", "MARK", "ENDED", "LAST_NUMBER")


def fingerprint_parts() -> list[str]:
    g = globals()
    return (["%s:%s" % (HOST, inspect.getsource(g[n])) for n in PARTS]
            + ["%s:%s" % (HOST, inspect.getsource(getattr(state, n))) for n in ("key", "title_words", "same_title")]
            + ["%s=%r/%d" % (n, g[n].pattern, g[n].flags) for n in PATTERNS]
            + ["EL_CAMINO=%r" % ((FLAG, CONFIDENCE, NO_CODE_FLAG, NEW_CODE_FLAG, TWIN_FLAG, TITLE_FLAG, BREAKS_FLAG, NAME_ONLY_FLAG,
                                  CUT_FLAG, NO_LETTER_FLAG, JOINED_FLAG, NO_LETTER, LIGATURES, JOINED, LOOSE_CONFIDENCE, NAME_ONLY_CONFIDENCE,
                                  SEASONS, sorted(NOT_SUBJECTS), sorted(COLUMN), COLUMN_JOINS, sorted(SPLIT_LABELS),
                                  sorted(METHODS), HEADING_LINES, PARSED_FIELDS),)])
