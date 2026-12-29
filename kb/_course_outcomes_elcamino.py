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

An older outline prints an assessment method under each objective ("Written homework", "Other (specify)" and its own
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
import glob
import hashlib
import importlib.util
import inspect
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
NEW_CODE_FLAG = "outline_prints_new_code"   # the PDF prints another code for the same title
TITLE_FLAG = "title_differs"
LOOSE_CONFIDENCE = 60


def _ws(text: str | None) -> str:
    return re.sub(r"\s+", " ", (text or "").replace("\xa0", " ")).strip()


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
SUBJECT_AND_NUMBER = re.compile(r"\bSubject\s+and\s+Number\s*:\s*(\S.*)$", re.I)
ACRONYM = re.compile(r"\bCourse\s+Acronym\s*:\s*([A-Za-z&]{1,8}(?: [A-Z](?![a-z]))?)", re.I)
NUMBER = re.compile(r"\bCourse\s+Number\s*:\s*([0-9A-Z][0-9A-Za-z.]*)")
TITLE = re.compile(r"\bDescriptive\s+Title\s*:\s*(\S.*)$", re.I)
SLO_HEAD = re.compile(r"^(?:[A-Z]\.\s*)?COURSE\s+STUDENT\s+LEARNING\s+OUTCOMES\b|^Student\s+Learning\s+Outcomes?\s*:\s*$", re.I)
OBJ_HEAD = re.compile(r"^(?:[A-Z]\.\s*)?Course\s+(?:Student\s+Learning\s+)?Objectives\b\s*(?::|\(|$)", re.I)
OBJ_END = re.compile(r"^(?:III\.\s|Major\s+Topics\s*:|OUTLINE\s+OF\s+SUBJECT\s+MATTER\b)", re.I)
OLDER = re.compile(r"\bmajor\s+learning\s+objective\b", re.I)
RECENT = re.compile(r"^The\s+above\s+SLOs\s+were\s+the\s+most\s+recent\b", re.I)
STUDY_NOTE = re.compile(r"^Student\s+Learning\s+Outcomes\s+are\s+based\s+on\b", re.I)
SLO_ITEM = re.compile(r"^SLO\s*#?\s*(\d{1,2})\b\s*[:.)-]?\s*(.*)$", re.I)
NUMBERED = re.compile(r"^(\d{1,2})[.)](?:\s+(.*))?$")
PART = re.compile(r"^Part\s+\d{1,2}\s*:\s*$", re.I)
FOOT = re.compile(r"^(?:Office\s+Use\s+Only\s*:.*|Effective\s+[A-Z]{2,8}\s+(?:19|20)\d{2}\s+Page\s+\d+\s+of\s+\d+|"
                  r"Page\s+\d+\s+of\s+\d+)$", re.I)
FOOT_TERM = re.compile(r"^Effective\s+((?:[A-Z]{2,8})\s+(?:19|20)\d{2})\s+Page\b", re.I)
# The newer form's left column, a cell of one to three lines.
COLUMN = {"student learning", "outcomes:", "student", "learning", "student learning outcomes:", "learning outcomes:"}
COLUMN_JOINS = ((("course",), ("objectives:",), "Course Objectives:"), (("major",), ("topics:",), "Major Topics:"),
                (("student learning", "student"), ("outcomes:", "learning outcomes:"), "Student Learning Outcomes:"))
# An older outline's assessment methods, each a line of its own under an objective.
MARK = re.compile(r"^[\u25aa\u2022\u25cf\u25a0\uf0a7\uf0b7]\s*")
METHODS = {
    "class performance", "clinical evaluation", "completion", "embedded questions", "essay exams", "field work",
    "fieldwork", "homework problems", "in class or out-of-class projects", "journal kept throughout course",
    "laboratory reports", "matching items", "multiple choice", "objective exams", "oral exams", "other (specify)",
    "other (specify):", "other exams", "performance exams", "presentation", "presentations", "quizzes", "reading reports",
    "term or other papers", "true/false", "written homework"}
ENDED = re.compile(r"[.;:?!)\"\u201d]\s*$")
# Some outlines print their labels between stars ("* Course Acronym:* ART * Course Number:* 195").
STARS = re.compile(r"(?:^|(?<=\s))\*\s+|(?<=:)\s*\*(?=\s|$)")


def outline_lines(text: str) -> list[str]:
    """The outline's lines without its page feet and the stars around its labels, a left-column label of two lines read
    as one."""
    out: list[str] = []
    for line in (_ws(STARS.sub(" ", _ws(x))) for x in re.split(r"[\n\f]", text or "")):
        if not line or FOOT.match(line):
            continue
        for first, second, whole in COLUMN_JOINS:
            if out and line.lower() in second and out[-1].lower() in first:
                out[-1] = whole
                break
        else:
            out.append(line)
    return out


def heading_of(lines: list[str]) -> dict:
    """The course an outline prints in its heading, and its title. An older outline may spell its subject out ("Subject
    and Number: Mathematics 170"): the code is then the heading's own words, which same_course() reads."""
    code = title = acronym = number = None
    for line in lines[:HEADING_LINES]:
        m = SUBJECT_AND_NUMBER.search(line)
        if m and not code:
            code = name_code(m.group(1)) or m.group(1).strip()
        acronym = acronym or (ACRONYM.search(line) and ACRONYM.search(line).group(1))
        number = number or (NUMBER.search(line) and NUMBER.search(line).group(1))
        m = TITLE.search(line)
        if m and not title:
            title = m.group(1).strip()
    if not code and acronym and number:
        code = name_code("%s %s" % (acronym, number))
    return {"code_printed": code, "title_printed": title}


def _after_note(lines: list[str], start: int) -> int:
    """The line after a heading and the note in parentheses that may run on for lines."""
    i = start
    if "(" in lines[i] and ")" not in lines[i]:
        while i + 1 < len(lines) and ")" not in lines[i] and i - start < 6:
            i += 1
    return i + 1


def _join(a: str, b: str) -> str:
    return a + b if a.endswith("-") and b[:1].islower() else (a + " " + b if a and b else a or b)


def slo_items(lines: list[str]) -> list[str]:
    """The statements of the outcomes section. A statement follows its number, or its SLO line, whose own words are the
    outcome's short name: the name is left out where a statement follows it, as the outlines read before were filed."""
    items: list[dict] = []
    named = any(SLO_ITEM.match(x) for x in lines)
    for line in lines:
        if line.lower() in COLUMN or PART.match(line):
            continue
        m = SLO_ITEM.match(line)
        if m:
            items.append({"name": m.group(2).strip(), "lines": []})
            continue
        m = None if named else NUMBERED.match(line)
        if m and int(m.group(1)) == len(items) + 1:
            items.append({"name": "", "lines": [m.group(2)] if m.group(2) else []})
        elif items:
            items[-1]["lines"].append(line)
    out = []
    for it in items:
        text = ""
        for line in it["lines"]:
            text = _join(text, line)
        # "SLO #1 Students will identify the" runs on in the next line: a sentence, not a name.
        if it["name"] and (not text or text[:1].islower() or len(it["name"].split()) > 9 or ENDED.search(it["name"])):
            text = _join(it["name"], text)
        if text:
            out.append(text)
    return out


def objective_items(lines: list[str], older: bool) -> list[str]:
    """The numbered objectives, an older outline's assessment methods left out."""
    items: list[str] = []
    number, closed = 0, False
    for line in lines:
        if PART.match(line) or line.lower() in COLUMN:
            continue
        m = NUMBERED.match(line)
        n = int(m.group(1)) if m else None
        if m and (n == number + 1 or (n == number and items and not items[-1])
                  or (n == 1 and (not items or ENDED.search(items[-1])))):
            if n == number and items and not items[-1]:
                items[-1] = m.group(2) or ""
            else:
                items.append(m.group(2) or "")
            number, closed = n, False
        elif not items:
            continue
        elif older and (MARK.match(line) or MARK.sub("", line).lower() in METHODS):
            closed = True
        elif not closed:
            items[-1] = _join(items[-1], line)
    return [x for x in items if x]


def outline_parse(text: str) -> dict:
    """An outline's outcomes and objectives, the course its heading prints and the term its foot names."""
    lines = outline_lines(text)
    out = heading_of(lines)
    foot = next((m for m in (FOOT_TERM.match(_ws(x)) for x in re.split(r"[\n\f]", text or "")) if m), None)
    out["effective_term"] = term_of(foot.group(1)) if foot else None
    obj = next((i for i, x in enumerate(lines) if OBJ_HEAD.match(x)), None)
    head = next((i for i, x in enumerate(lines[:obj]) if SLO_HEAD.match(x)), None)
    first = head if head is not None else next((i for i, x in enumerate(lines[:obj]) if SLO_ITEM.match(x)), None)
    note = next((x for x in lines[:obj] if STUDY_NOTE.match(x)), None)
    outcomes: list[str] = []
    if first is not None:
        start = _after_note(lines, first) if head is not None else first
        end = next((i for i in range(start, len(lines)) if RECENT.match(lines[i]) or i == obj or OBJ_END.match(lines[i])),
                   len(lines))
        outcomes = slo_items(lines[start:end])
    objectives: list[str] = []
    if obj is not None:
        start = _after_note(lines, obj)
        end = next((i for i in range(start, len(lines)) if OBJ_END.match(lines[i])), len(lines))
        older = bool(OLDER.search(" ".join(lines[obj:start])))
        objectives = objective_items(lines[start:end], older)
    out.update(outcomes=outcomes, objectives=objectives, study_note=bool(note) and not outcomes,
               slo_heading=first is not None, objectives_heading_printed=obj is not None)
    return out


def filed_text(text: str) -> str:
    """What a trial files of an outline: the heading's course and title, the outcomes and objectives, and the foot that
    names the term, which together give the parser the same row again. Every other line may name the staff who wrote or
    approved the outline, so of the heading's other lines only the label stands and the rest is left out. A scan, whose
    PDF holds no text, files an empty page."""
    if not (text or "").strip():
        return ""
    lines = outline_lines(text)
    first = next((i for i, x in enumerate(lines) if SLO_HEAD.match(x) or SLO_ITEM.match(x) or STUDY_NOTE.match(x)
                  or OBJ_HEAD.match(x)), None)
    obj = next((i for i, x in enumerate(lines) if OBJ_HEAD.match(x)), None)
    end = next((i for i in range((obj if obj is not None else first or 0) + 1, len(lines)) if OBJ_END.match(lines[i])),
               len(lines) - 1) if first is not None else -1
    head = []
    for line in lines[:min(HEADING_LINES, first if first is not None else HEADING_LINES)]:
        if any(p.search(line) for p in (SUBJECT_AND_NUMBER, ACRONYM, NUMBER, TITLE)):
            head.append(line)
        elif ":" in line[:40]:
            head.append(line.split(":")[0] + ": (left out)")
    body = [x if "@" not in x else "(a line left out: it holds an address)" for x in lines[first:end + 1]] if first is not None else []
    foot = next((_ws(x) for x in re.split(r"[\n\f]", text or "") if FOOT_TERM.match(_ws(x))), None)
    return "\n".join(head + (body or ["(the outline prints neither outcomes nor objectives this parser finds)"])
                     + ([foot] if foot else [])) + "\n"


LAST_NUMBER = re.compile(r"^(.*?)[ _-]*(C?\d{1,4}(?:\.\d{1,2})?[A-Za-z]{0,4})$")


def same_course(printed: str, asked: str) -> bool | None:
    """Whether the outline's heading names the course asked for. None: its number is the course's and its subject is
    spelled out (Mathematics 170 for MATH 170), so the title must say."""
    if key(printed) == key(asked):
        return True
    a, b = LAST_NUMBER.match(printed.strip()), LAST_NUMBER.match(asked.strip())
    spelled = a and b and key(a.group(2)) == key(b.group(2)) and name_code(printed) is None
    return None if spelled else False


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
    if not printed:
        flags.append(NO_CODE_FLAG)
        confidence = LOOSE_CONFIDENCE
        if row.get("file_code") and key(row["file_code"]) != key(asked):
            why = "the link opens the file of another course: %s" % row["file_code"]
    elif not same_course(printed, asked) and not (same_course(printed, asked) is None and agrees is not False):
        if agrees:
            flags.append(NEW_CODE_FLAG)
            confidence = LOOSE_CONFIDENCE
        else:
            why = "the link opens the outline of another course: %s (%s)" % (printed, title)
    if agrees is False and not why:
        flags.append(TITLE_FLAG)
        confidence = LOOSE_CONFIDENCE
    if out["effective_term"]:
        flags.append("outline_effective_" + out["effective_term"].replace(" ", "_"))
    if why:
        return {**out, "confidence": confidence, "flags": flags, "why_none": why}
    outcomes, objectives = got["outcomes"], got["objectives"]
    if outcomes:
        out.update(shape="list" if len(outcomes) > 1 else "paragraph", outcomes=outcomes,
                   heading="Course Student Learning Outcomes", fingerprint=fingerprint(outcomes))
    else:
        out["no_slos_why" if objectives else "why_none"] = (
            "the outline prints a note in place of its outcomes: they are set by the student's own project proposal"
            if got["study_note"] else "the outline prints its outcomes heading and no outcome under it"
            if got["slo_heading"] else "the outline prints no outcomes heading")
    if objectives:
        out.update(objectives=objectives, objectives_heading="Course Objectives",
                   objectives_fingerprint=fingerprint(objectives))
    return {**out, "confidence": confidence, "flags": flags}


# ---- the gate ------------------------------------------------------------------------------------------------------

# A full read waits on this many courses compared with the outcomes already held, and this share of them alike.
RECALL_COURSES, RECALL_SHARE, ALIKE = 12, 0.9, 0.85
# What the December read left inside a statement: the left column's label, a page's own words.
OLD_LABEL = re.compile(r"^(?:Student\s+Learning(?:\s+Outcomes)?\s*:?|Outcomes\s*:|Course\s+Objectives\s*:|SLO\s*#?\s*\d+\s*[:.]?)\s*",
                       re.I)


def bare(text: str | None) -> str:
    """A statement without its label, spacing, case and marks, to compare two readers of one PDF."""
    out = _ws(text)
    while OLD_LABEL.match(out):
        out = OLD_LABEL.sub("", out, count=1)
    return re.sub(r"[^a-z0-9]+", " ", out.lower()).strip()


def held_rows(out_dir: str) -> dict[str, dict]:
    """{course key: the filed row} for every course a complete filed read of this host printed outcomes for, trials
    aside; the newest read wins."""
    out = {}
    for path in sorted(glob.glob(os.path.join(out_dir, "*", "read_*_p*of*.json")), key=os.path.basename):
        if os.path.basename(os.path.dirname(path)).startswith("trial_"):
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
PARTS = ("_ws", "name_code", "term_of", "outline_lines", "heading_of", "_after_note", "_join", "slo_items",
         "objective_items", "outline_parse", "same_course", "settle")
PATTERNS = ("NAME_CODE", "TERM", "SUBJECT_AND_NUMBER", "ACRONYM", "NUMBER", "TITLE", "SLO_HEAD", "OBJ_HEAD", "OBJ_END",
            "OLDER", "RECENT", "STUDY_NOTE", "SLO_ITEM", "NUMBERED", "PART", "FOOT", "FOOT_TERM", "STARS", "MARK", "ENDED", "LAST_NUMBER")


def fingerprint_parts() -> list[str]:
    g = globals()
    return (["%s:%s" % (HOST, inspect.getsource(g[n])) for n in PARTS]
            + ["%s:%s" % (HOST, inspect.getsource(getattr(state, n))) for n in ("key", "title_words", "same_title")]
            + ["%s=%r/%d" % (n, g[n].pattern, g[n].flags) for n in PATTERNS]
            + ["EL_CAMINO=%r" % ((FLAG, CONFIDENCE, NO_CODE_FLAG, NEW_CODE_FLAG, TITLE_FLAG, LOOSE_CONFIDENCE, SEASONS,
                                  sorted(NOT_SUBJECTS), sorted(COLUMN), COLUMN_JOINS, sorted(METHODS), PARSED_FIELDS),)])
