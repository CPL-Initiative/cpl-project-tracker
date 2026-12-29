#!/usr/bin/env python3
"""_course_outcomes_cerritos.py: Cerritos College's course outcomes from its reports of September 2022 (S880).

Cerritos keeps its course outlines behind a sign-in, and its catalog prints no outcome and links no outline (page read
52530886652). The outcomes we hold come from 917 courses' public syllabi (kb/course_outcomes/cerritos_simplesyllabus),
so on December 29 a course no instructor had published a syllabus for stood empty: 573 courses of Active programs. The
college also published one report a subject, "SLO Presentation, Date: 09-15-2022", at www.cerritos.edu/slo/_includes/
docs/22-23_Presentation_Reports/<SUBJECT>_slo-presentation091522.pdf. After the outcomes of the college and of its
programs, under the line CSLO, a report prints each course of the subject with its statements:

    WELD100 - Welding Fundamentals
    • Students ...

The reports are four years old, so the rows say so: the flag slo_report_2022, the report's own date as a second flag, a
confidence of 70, and a source address that opens the report at the course's page. A course that already holds outcomes
keeps them: this read files rows only for courses no filed read holds any for. A code the college has since given to
another course is left out and counted, and so is a course printed under a number the college has since changed.

kb/_course_outcomes_read.py runs it as catalog=cerritos with its own polite reader: a trial of a few reports, their text
filed beside the rows, then every subject's report. held_recall is the gate between the two: the reports' statements
against the syllabi's, course by course. The parsed reports are filed too (reports_<run>.json), so --reparse can settle
the rows again without another page read.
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
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(HERE, "course_outcomes")

SLUG = "cerritos"
COLLEGE = "Cerritos College"
MIS = "811"          # the college's code in the State's files (kb/reference/mis_district_college_codes.json)
FOLDER = "cerritos_slo_reports"
SYSTEM = "slo_report"
SOURCE_KIND = "other"          # course_outcomes.source_kind admits course_outline, catalog and other

# One report a subject. The site serves the folder at two addresses, and a report may answer at only one of them.
REPORT = "%s_slo-presentation091522.pdf"
FOLDERS = ("https://www.cerritos.edu/slo/_includes/docs/22-23_Presentation_Reports/",
           "https://www.cerritos.edu/academics/academic-affairs/slo/_includes/docs/22-23_Presentation_Reports/")
REFUSALS = (401, 403, 429)

FLAG, CONFIDENCE = "slo_report_2022", 70
DATE_FLAG = "report_dated_%s"          # report_dated_2022_09_15, the date the report prints
# The looser ties, each with its own flag and a lower confidence.
TITLE_FLAG = "title_differs"           # one title holds every word of the other (Softball; Softball, Beginning)
NO_TITLE_FLAG = "title_unchecked"      # neither the State's file nor the college's Subjects list titles the code
STATE_CODE_FLAG = "state_code_lost_decimal"   # filed under the State's AED2206, printed as AED22.06
ZERO_FLAG = "code_lost_trailing_zero"         # filed under the Subjects list's IWAP 40.1, printed as IWAP40.10
LOOSE_CONFIDENCE = 60

SECTION = re.compile(r"^CSLO$")
DATE_LINE = re.compile(r"^Date:\s*(\d{2})[-/](\d{2})[-/](\d{4})$")
# "WELD155 - Pipe Welding", "AED22.06 - ...", and the spellings the reports slip into: "Auto201 - ...", "MUS145a - ...",
# "WGS118* - ...", "Hum200' - ...", "MUS181` - ...". The subject and its number stand together, with no space.
COURSE = re.compile(r"^([A-Z][A-Za-z&]{0,6})(\d{1,3}(?:\.\d{1,2})?[A-Za-z]{0,3}\d?)\s*[*'`\u2019]*\s*-\s*(\S.*)$")
FOOTER = re.compile(r"^(?:Page \d+ of \d+|Cerritos College SLO Presentation$)")
BULLET = "\u2022"
# A list's own letters or numbers: "A. Identify ...", "2) Explain ...", "D.Apply ..."; never "A.I." or "3.5".
MARK = re.compile(r"^(?:([A-Z])|(\d{1,2}))\s*[.)]\s*(?![A-Z]\.|\d)(?=\S)")


def _load(name: str, file: str):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


states = _load("state_courses", "state_courses.py")
key = states.key


def _ws(text: str | None) -> str:
    return re.sub(r"\s+", " ", (text or "").replace("\xa0", " ")).strip()


def subject_of(code: str | None) -> str:
    """A course's subject. A number may open with the letters CR: AED CR10A, which the State writes AEDCR10A."""
    return re.match(r"[A-Z&]+?(?=(?:CR)?\d|$)|[A-Z&]*", key(code)).group(0)


def fingerprint(items: list[str]) -> str:
    """The load's own fingerprint (kb/_course_outcomes_load.py)."""
    return hashlib.md5(json.dumps(items, ensure_ascii=False).encode()).hexdigest()


# ---- one report ----------------------------------------------------------------------------------------------------

def unmarked(items: list[str]) -> list[str]:
    """The statements without the letters or numbers the list gives them, where every statement carries one and the marks
    are complete from the first (A., B., C.), and in the marks' order: the report on Anatomy prints A, S, L, E. Any other
    list stays as printed."""
    marks = [MARK.match(x) for x in items]
    if not items or not all(marks):
        return items
    order = [ord(m.group(1)) - 64 if m.group(1) else int(m.group(2)) for m in marks]
    if sorted(order) != list(range(1, len(items) + 1)):
        return items
    return [x[m.end():] for _, x, m in sorted(zip(order, items, marks), key=lambda one: one[0])]


PLACEHOLDER = re.compile(r"^(?:new )?slo\W*\d*$", re.I)     # "New SLO": a line somebody opened and never wrote
STRAY_MARK = re.compile(r"^[.\u2022\s]+(?=\S)")            # ". Demonstrate ...", a second bullet
SPLIT_WORD = re.compile(r"(?<=[a-z])- (?!(?:and|or|to|through)\b)(?=[a-z])")     # "self- determination"


def tidied(items: list[str]) -> tuple[list[str], list[dict]]:
    """(a course's statements as they are filed, the ones left out with their reason): a placeholder and a statement the
    report prints twice under one course are left out, a stray mark at a start and a space inside a hyphened word go."""
    kept, left, seen = [], [], set()
    for x in unmarked([SPLIT_WORD.sub("-", STRAY_MARK.sub("", x)) for x in items]):
        words = bare(x[MARK.match(x).end():] if MARK.match(x) else x)
        why = "a placeholder" if PLACEHOLDER.match(x) else "printed twice" if words in seen else None
        if why:
            left.append({"statement": x, "why": why})
            continue
        seen.add(words)
        kept.append(x)
    return [STRAY_MARK.sub("", x) for x in unmarked(kept)], left


def report_parse(pages: list[str]) -> dict:
    """What one report prints: its date, and under CSLO each course with its code, title, page and statements. Every
    line of that section is a course, a bullet, or the rest of the line above it (a title or a statement that wraps).
    Lines before the first course are counted in strays, and bullets that carry no text in empty_bullets."""
    out: dict = {"date": None, "section": False, "courses": [], "bullets": 0, "empty_bullets": 0, "strays": []}
    course = None
    for number, page in enumerate(pages, 1):
        for line in (_ws(x) for x in (page or "").split("\n")):
            if not line or FOOTER.match(line):
                continue
            if not out["section"]:
                m = DATE_LINE.match(line)
                if m and not out["date"]:
                    out["date"] = "%s-%s-%s" % (m.group(3), m.group(1), m.group(2))
                out["section"] = bool(SECTION.match(line))
                continue
            m = COURSE.match(line)
            if m:
                course = {"code": m.group(1).upper() + m.group(2).upper(), "code_printed": line.split("-")[0].strip(),
                          "title": m.group(3).strip(), "page": number, "outcomes": []}
                out["courses"].append(course)
            elif course is None:
                out["strays"].append(line)
            elif line.startswith(BULLET):
                out["bullets"] += 1
                course["outcomes"].append(line[1:].strip())
            elif course["outcomes"]:
                last = course["outcomes"][-1]
                course["outcomes"][-1] = (last + ("" if last.endswith("-") and line[:1].islower() else " ") + line).strip()
            else:
                course["title"] = _ws(course["title"] + " " + line)
    for c in out["courses"]:
        kept = [x for x in c["outcomes"] if x]
        out["empty_bullets"] += len(c["outcomes"]) - len(kept)
        c["outcomes"] = unmarked(kept)
    return out


# ---- the tie between a printed course and one of today's courses ---------------------------------------------------

# Words a title may carry or drop without naming another course, and the short forms the reports use.
SMALL_WORDS = {"a", "an", "and", "for", "in", "of", "the", "to", "with"}
SHORT_WORDS = {"intro": "introduction", "tech": "technology", "mgmt": "management", "lab": "laboratory",
               "elementary": "beginning", "adv": "advanced", "i": "1", "ii": "2", "iii": "3", "iv": "4", "v": "5",
               "vi": "6", "l": "1", "ll": "2", "lll": "3"}      # Welding l, Welding lll: a small L typed for the numeral
NUMBERS = {"1", "2", "3", "4", "5", "6"}
GRADES = {"beginning", "intermediate", "advanced", "first", "second", "third", "fourth"}


def _words(title: str | None) -> list[str]:
    """A title's words, spelled out, without the reports' "(Distance Education)": how a section meets, not a course."""
    words = states.title_words(re.sub(r"\(\s*distance education\s*\)", " ", title or "", flags=re.I)).split()
    return [SHORT_WORDS.get(w, w) for w in words]


def _names(words: list[str]) -> set[str]:
    """The words that name the course, a plural read as its singular."""
    return {w[:-1] if len(w) > 3 and w.endswith("s") and not w.endswith("ss") else w for w in words} - SMALL_WORDS


def _spelled_out(mine: list[str], theirs: list[str]) -> list[str]:
    """A title's words, one the title cuts short (Intermed, Manip) read as the other title's whole word."""
    return [next((t for t in theirs if len(w) >= 4 and t.startswith(w)), w) for w in mine]


def _own_letters(words: list[str], other: list[str], code: str | None) -> list[str]:
    """A title without its subject's letters at the start, where the other title leaves them out: "Dh Clinical Sciences
    I" on a DH course, "IW-Welding I" on an IWAP one."""
    letters = len(words) > 1 and len(words[0]) > 1 and subject_of(code).lower().startswith(words[0])
    return words[1:] if letters and words[0] not in other else words


def title_tie(printed: str | None, today: str | None, code: str | None = None) -> str | None:
    """"same": the report's title is today's title for the code, its words in any order and some cut short. "loose":
    every word of one stands in the other, and the longer has at most twice as many. None: the code names another
    course today, two titles of different levels among them (Pipe Welding II and Pipe Welding III). A code no list
    titles, or titles with the code itself, is "unchecked"."""
    x, y = _words(printed), _words(today)
    if not y or (code and key(today) == key(code)):
        return "unchecked"
    x, y = _own_letters(x, y, code), _own_letters(y, x, code)
    mine, theirs = _spelled_out(x, y), _spelled_out(y, x)
    if _names(mine) == _names(theirs):
        return "same"
    levels = [([w for w in mine if w in kind], [w for w in theirs if w in kind]) for kind in (NUMBERS, GRADES)]
    if any(a and b and a != b for a, b in levels):
        return None
    if all(a == b for a, b in levels) and states.same_title(" ".join(x), " ".join(y)):
        return "same"
    a, b = sorted((_names(mine), _names(theirs)), key=len)
    return "loose" if a and a <= b and 2 * len(a) >= len(b) else None


def held_outcomes(out_dir: str = OUT_DIR) -> dict[str, dict]:
    """{course key: the filed row} for every course of the college a complete filed read holds outcomes for, this
    read's own folder and the trials aside: the syllabi of December 9."""
    out: dict[str, dict] = {}
    for path in sorted(glob.glob(os.path.join(out_dir, "%s_*" % SLUG, "read_*_p*of*.json"))):
        if os.path.basename(os.path.dirname(path)) == FOLDER:
            continue
        with open(path, encoding="utf-8") as f:
            doc = json.load(f)
        if doc.get("complete"):
            out.update({key(r.get("code")): r for r in doc.get("rows") or []
                        if r.get("status") == 200 and r.get("outcomes")})
    return out


def wanted_courses(record_codes, held: dict, root: str = HERE) -> list[dict]:
    """The college's courses that hold no outcome: each course its program records name, each Active-program course of
    the State's file no record names, and the rest of its Active courses on the Subjects list. A report prints them all
    at no further page, so none is left out for its program."""
    listed, _ = states.listed_courses(SLUG, COLLEGE, MIS, record_codes, root)
    names = states.subject_list(SLUG, root)
    for c in listed:       # the Subjects list, and with it the program's own list, writes IWAP 40.10 as IWAP 40.1
        code = names.get(c["control_number"], ("", ""))[0]
        if "." in code and states.state_key(code) + "0" == states.state_key(c["code"]):
            c.update(code=code, asked_as=code + "0")
    titled = {key(c["asked_as"]): c["title"] for c in listed if c.get("asked_as")}
    titled.update(states.titles(SLUG, root))
    courses = [{"code": c, "title": titled.get(key(c)), "course_id": None, "control_number": None, "named_by": [SLUG]}
               for c in record_codes] + listed
    seen = {key(c["code"]) for c in courses}
    for control, (code, title) in sorted(names.items(), key=lambda x: x[1]):
        if key(code) and key(code) not in seen:
            seen.add(key(code))
            courses.append({"code": code, "title": title or None, "course_id": None, "control_number": control,
                            "named_by": [], "college_from_file": True, "college": COLLEGE})
    return [c for c in courses if key(c["code"]) not in held and key(c.get("asked_as")) not in held]


def printed_courses(reports: list[dict]) -> tuple[dict[str, dict], list[dict]]:
    """({course key: the course as printed}, the second printings). A course two subjects' reports print is taken from
    its own subject's."""
    out: dict[str, dict] = {}
    repeats = []
    for rep in reports:
        for c in rep.get("courses") or []:
            k, own = key(c["code"]), subject_of(c["code"]) == key(rep["subject"])
            items, left = tidied(c["outcomes"])
            c = {**c, "outcomes": items, "left_out": left, "subject": rep["subject"], "url": rep["url"],
                 "date": rep["date"], "own": own}
            if k in out and (out[k]["own"] or not own):
                repeats.append(c)
                continue
            if k in out:
                repeats.append(out[k])
            out[k] = c
    return out, repeats


def renumbered_courses(printed: dict[str, dict], wanted: list[dict], today: set[str]) -> dict[str, dict]:
    """{a wanted course's key: the printed course} where the report prints the course's title under another number of
    its subject, one no course carries today. Only a title that one course has on each side: a subject's Directed
    Studies courses do not say which is which."""
    old: dict[str, list[str]] = {}
    for k in printed:
        if k not in today:
            old.setdefault(subject_of(k), []).append(k)
    found: dict[str, list[str]] = {}
    for w in wanted:
        k = key(w["code"])
        if w.get("title") and k not in printed:
            same = [o for o in old.get(subject_of(k), []) if title_tie(printed[o]["title"], w["title"], k) == "same"]
            exact = [o for o in same if _names(_words(printed[o]["title"])) == _names(_words(w["title"]))]
            same = exact or same      # AB 157 Structural Automotive Welding is AB57, not AB56 Non-Structural ...
            if len(same) == 1:
                found.setdefault(same[0], []).append(k)
    return {new[0]: printed[o] for o, new in found.items() if len(set(new)) == 1}


# Why a wanted course has no row to load, in the few words the counts use.
NOT_PRINTED = "its subject's report does not print it"
NO_REPORT = "no September 2022 report on its subject is served"
NOT_ASKED = "its subject's report was not asked for"
RENUMBERED = "printed under a number the college has since changed"
OTHER_COURSE = "the code names another course today"
NO_STATEMENT = "the report prints no statement under it"


def settle(course: dict, printed: dict[str, dict], reports: dict[str, dict], renumbered: dict[str, dict]) -> dict:
    """One wanted course's row: the statements its report prints, or why it has none."""
    asked = course.get("asked_as") or course["code"]
    got = printed.get(key(asked))
    rep = reports.get(subject_of(asked)) or {}
    row = {**course, "report": rep.get("url"), "status": rep.get("status"), "shape": "none", "heading": None,
           "lead": None, "outcomes": [], "maps_to": None, "parsed_from": "slo_report", "fingerprint": None,
           "title_printed": None, "code_printed": None, "report_date": rep.get("date"), "confidence": CONFIDENCE,
           "flags": [FLAG], "objectives": []}       # a report prints outcomes and their results, and no course objectives

    def left(short: str, why: str) -> dict:
        return {**row, "why_short": short, "why_none": why}

    if got is None:
        old = renumbered.get(key(course["code"]))
        if old:
            row.update(report="%s#page=%d" % (old["url"], old["page"]), title_printed=old["title"],
                       code_printed=old["code_printed"])
            return left(RENUMBERED, "the report prints %s as %s, a number the college has since changed" % (
                old["title"], old["code_printed"]))
        if not rep:
            return left(NOT_ASKED, "the report on %s was not asked for" % (subject_of(asked) or "its subject"))
        if not rep.get("courses"):
            return left(NO_REPORT, "the college serves no September 2022 report on %s" % rep["subject"])
        return left(NOT_PRINTED, "the September 2022 report on %s does not print it" % rep["subject"])
    row.update(report="%s#page=%d" % (got["url"], got["page"]), status=200, title_printed=got["title"],
               code_printed=got["code_printed"], report_date=got["date"])
    if got["date"]:
        row["flags"].append(DATE_FLAG % got["date"].replace("-", "_"))
    tie = title_tie(got["title"], course.get("title"), asked)
    if tie is None:
        return left(OTHER_COURSE, "the report's %s is %s; the college now gives that code to %s" % (
            got["code_printed"], got["title"], course["title"]))
    if not got["outcomes"]:
        return left(NO_STATEMENT, "the report names the course and prints no statement under it")
    if course.get("asked_as"):
        row["flags"].append(ZERO_FLAG if "." in course["code"] else STATE_CODE_FLAG)
    if tie != "same":
        row["flags"].append(TITLE_FLAG if tie == "loose" else NO_TITLE_FLAG)
    if tie != "same" or course.get("asked_as"):
        row["confidence"] = LOOSE_CONFIDENCE
    row.update(outcomes=got["outcomes"], shape="list" if len(got["outcomes"]) > 1 else "paragraph", heading="CSLO",
               fingerprint=fingerprint(got["outcomes"]), title=course.get("title") or got["title"])
    return row


# ---- the gate ------------------------------------------------------------------------------------------------------

# The whole read waits on this many courses compared with their syllabi, and on this share of them holding half or more
# of the report's statements.
RECALL_COURSES, RECALL_SHARE = 40, 0.75
ALIKE = 0.85          # one statement of 2022 against one of 2026: a comma or a word may have changed


def bare(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", (text or "").lower())


def shared(mine: list[str], theirs: list[str]) -> int:
    """How many of my statements stand in theirs."""
    other = [bare(x) for x in theirs]
    return sum(1 for x in map(bare, mine)
               if x in other or any(difflib.SequenceMatcher(None, x, y).ratio() >= ALIKE for y in other))


def compare(printed: dict[str, dict], held: dict[str, dict], titled: dict[str, str]) -> dict:
    """The reports against the outcomes already held for the same courses, over the courses the title rule would take:
    right where at least half of the report's statements stand in the 2026 syllabus, wrong where none does, some
    between. other_title counts the held courses the title rule leaves out, and what it would have filed wrong."""
    out: dict = {"compared": 0, "all": 0, "half_or_more": 0, "some": 0, "none": 0, "none_codes": [],
                 "other_title": 0, "other_title_none": 0}
    for k, c in sorted(printed.items()):
        if k not in held or not c["outcomes"]:
            continue
        n, of = shared(c["outcomes"], held[k]["outcomes"]), len(c["outcomes"])
        if title_tie(c["title"], titled.get(k) or held[k].get("title"), k) is None:
            out["other_title"] += 1
            out["other_title_none"] += 0 if n else 1
            continue
        out["compared"] += 1
        out["all" if n == of else "half_or_more" if 2 * n >= of else "some" if n else "none"] += 1
        if not n:
            out["none_codes"].append(c["code"])
    out["right"], out["wrong"] = out["all"] + out["half_or_more"], out["none"]
    return out


def newest_trial(out_dir: str = OUT_DIR) -> dict | None:
    best = None
    for path in glob.glob(os.path.join(out_dir, "trial_*", "read.json")):
        with open(path, encoding="utf-8") as f:
            doc = json.load(f)
        if doc.get("system") == SYSTEM and doc.get("slugs") == SLUG and (
                best is None or int(doc.get("run") or 0) > int(best.get("run") or 0)):
            best = doc
    return best


def held_recall(out_dir: str = OUT_DIR) -> dict:
    """The gate: the newest filed trial, read by this parser, against the outcomes already held."""
    trial = newest_trial(out_dir)
    if trial is None:
        return {"ok": False, "why": "no trial of the reports is filed"}
    if trial.get("parser_fingerprint") != parser_fingerprint():
        return {"ok": False, "why": "trial %s was read by another parser: --reparse it" % trial.get("run")}
    got = trial["outcomes_held_before"]
    ok = got["compared"] >= RECALL_COURSES and got["right"] >= RECALL_SHARE * got["compared"]
    return {**{k: v for k, v in got.items() if k != "none_codes"}, "trial": trial.get("run"), "ok": ok,
            "why": None if ok else "%d of %d courses hold half or more of the report's statements; the read needs %d%% "
            "of at least %d" % (got["right"], got["compared"], int(RECALL_SHARE * 100), RECALL_COURSES)}


PARTS = ("_ws", "subject_of", "unmarked", "tidied", "report_parse", "_words", "_names", "_spelled_out", "_own_letters",
         "title_tie", "printed_courses", "renumbered_courses", "settle", "bare", "shared", "compare")
PATTERNS = ("SECTION", "DATE_LINE", "COURSE", "FOOTER", "MARK", "PLACEHOLDER", "STRAY_MARK", "SPLIT_WORD")


def parser_fingerprint() -> str:
    g = globals()
    parts = [inspect.getsource(g[n]) for n in PARTS] + ["%s=%r" % (n, g[n].pattern) for n in PATTERNS]
    parts += [inspect.getsource(states.title_words), inspect.getsource(states.same_title),
              repr((FLAG, CONFIDENCE, DATE_FLAG, TITLE_FLAG, NO_TITLE_FLAG, STATE_CODE_FLAG, ZERO_FLAG,
                    LOOSE_CONFIDENCE, BULLET, ALIKE, sorted(SMALL_WORDS), sorted(SHORT_WORDS.items()), sorted(NUMBERS),
                    sorted(GRADES)))]
    return hashlib.md5("\n".join(parts).encode()).hexdigest()


# ---- the read ------------------------------------------------------------------------------------------------------

def report_subjects(record_codes, root: str = HERE) -> list[str]:
    """Every subject the college's courses carry today, on the Subjects list or in its program records."""
    named = {c.split()[0].upper() for c in record_codes if len(c.split()) > 1}
    listed = {code.split()[0].upper() for code, _ in states.subject_list(SLUG, root).values()}
    return sorted(s for s in named | listed if re.match(r"[A-Z][A-Z&]*$", s))


def report_urls(subject: str) -> list[str]:
    names = [subject] + ([subject.replace("&", "")] if "&" in subject else [])
    return [folder + urllib.parse.quote(REPORT % name) for name in names for folder in FOLDERS]


def refused(got: dict) -> bool:
    return got.get("status") in REFUSALS or got.get("access") == "robots_disallow"


def parsed_report(subject: str, tried: list[dict], pages: list[str]) -> dict:
    parsed = report_parse(pages)
    return {"subject": subject, "url": tried[-1]["url"], "status": tried[-1]["status"], "tried": tried,
            "pages": len(pages), "date": parsed["date"], "section": parsed["section"], "bullets": parsed["bullets"],
            "empty_bullets": parsed["empty_bullets"], "strays": parsed["strays"],
            "statements": sum(len(c["outcomes"]) for c in parsed["courses"]), "courses": parsed["courses"]}


def read_report(get, subject: str) -> tuple[dict, str, bool]:
    """(the report, its text, whether the host refused): one subject's report from the first of its addresses that
    serves it. get(url) answers {status, access, pages}."""
    tried, got = [], {}
    for url in report_urls(subject):
        got = get(url)
        tried.append({"url": url, "status": got.get("status"), "access": got.get("access"),
                      **({"error": got["error"]} if got.get("error") else {})})
        if got.get("pages") or refused(got):
            break
    pages = got.get("pages") or []
    return parsed_report(subject, tried, pages), "\f".join(pages), refused(got)


def trial_subjects(subjects: list[str], held: dict, wanted: list[dict], n: int) -> list[str]:
    """A trial's reports: the subjects with the most held courses beside at least three wanted ones, so the gate has
    courses to compare and the trial fills some."""
    have: dict[str, int] = {}
    want: dict[str, int] = {}
    for k in held:
        have[subject_of(k)] = have.get(subject_of(k), 0) + 1
    for c in wanted:
        want[subject_of(c["code"])] = want.get(subject_of(c["code"]), 0) + 1
    picked = sorted((s for s in subjects if want.get(s, 0) >= 3), key=lambda s: (-have.get(s, 0), s))[:n]
    return [s for s in subjects if s in picked]


def build(reports: list[dict], record_codes, out_dir: str = OUT_DIR, root: str = HERE) -> dict:
    """The rows of the wanted courses from the reports read, with every count the read files."""
    held = held_outcomes(out_dir)
    wanted = wanted_courses(record_codes, held, root)
    printed, repeats = printed_courses(reports)
    titled = states.titles(SLUG, root)
    today = {key(c) for c in record_codes} | {key(c["code"]) for c in wanted} | set(held) | \
        {key(code) for code, _ in states.subject_list(SLUG, root).values()}
    moved = renumbered_courses(printed, wanted, today)
    rows = [settle(c, printed, {key(r["subject"]): r for r in reports}, moved) for c in wanted]
    left: dict[str, int] = {}
    for r in rows:
        if r.get("why_none"):
            left[r["why_short"]] = left.get(r["why_short"], 0) + 1
    gone = sorted(k for k in printed if k not in today)
    return {"counts": {
        "reports_asked": len(reports), "reports_served": sum(1 for r in reports if r["courses"]),
        "courses_printed": len(printed), "printed_twice": len(repeats),
        "statements_printed": sum(len(c["outcomes"]) for c in printed.values()),
        "statements_left_out": {why: sum(1 for c in printed.values() for x in c["left_out"] if x["why"] == why)
                                for why in ("a placeholder", "printed twice")},
        "already_held": sum(1 for k in printed if k in held), "no_course_today": len(gone),
        "no_course_today_renumbered": len(moved), "wanted": len(wanted),
        "filled": sum(1 for r in rows if r["outcomes"]), "left_empty": dict(sorted(left.items()))},
        "no_course_today": [{"code": printed[k]["code"], "title": printed[k]["title"], "page": printed[k]["page"],
                             "report": printed[k]["url"]} for k in gone],
        "outcomes_held_before": compare(printed, held, titled), "rows": rows}


def text_name(subject: str) -> str:
    return re.sub(r"[^A-Z0-9]+", "_", subject) + ".txt"


def file_read(out_dir: str, head: dict, reports: list[dict], record_codes, finish, out_root: str, trial: bool,
              done: bool) -> dict:
    """Write the read: the parsed reports in one file, the courses' rows in the file the load reads."""
    got = build(reports, record_codes, out_root)
    rows = [finish(r) for r in got.pop("rows")]
    if trial:
        rows = [r for r in rows if r.get("why_short") != NOT_ASKED]   # the other subjects' reports were not asked for
        got["counts"]["left_empty"].pop(NOT_ASKED, None)
        got["counts"]["wanted"] = len(rows)
    doc = {**head, "complete": done, "parser_fingerprint": parser_fingerprint(), "wanted": got["counts"]["wanted"],
           "slice": len(rows), **got, "rows": rows}
    names = ("read.json", "reports.json") if trial else ("read_%s_p1of1.json" % head["run"],
                                                         "reports_%s.json" % head["run"])
    for name, what in zip(names, (doc, {**head, "complete": done, "reports": reports})):
        with open(os.path.join(out_dir, name), "w", encoding="utf-8") as f:
            json.dump(what, f, indent=1, ensure_ascii=False)
            f.write("\n")
    return doc


def print_counts(doc: dict) -> None:
    print(json.dumps(doc["counts"], indent=1))
    print("outcomes held before: %s" % json.dumps({k: v for k, v in doc["outcomes_held_before"].items()
                                                   if k != "none_codes"}))


def main(a, get, record_codes, finish=lambda row: row, out_root: str | None = None) -> int:
    """The read: a trial of a few reports, their text filed beside the rows, or every subject's report. get(url) is the
    reader's polite PDF request; finish is the reader's own last step on a row (settle_lists)."""
    out_root = out_root or OUT_DIR
    if a.of != 1:
        raise SystemExit("cerritos: the reports are read in one part, since another subject's report may print a course")
    if not a.trial:
        gate = held_recall(out_root)
        print("the gate: %s" % json.dumps(gate), flush=True)
        if not gate["ok"]:
            raise SystemExit("cerritos: no whole read before the gate passes (%s). Run a trial, then "
                             "python3 tests/cerritos_slo_reports_test.py." % gate["why"])
    run = os.environ.get("GITHUB_RUN_ID", "local")
    out_dir = os.path.join(out_root, "trial_%s" % run) if a.trial else os.path.join(out_root, FOLDER)
    os.makedirs(out_dir, exist_ok=True)
    subjects = report_subjects(record_codes)
    if a.trial:
        held = held_outcomes(out_root)
        subjects = trial_subjects(subjects, held, wanted_courses(record_codes, held), a.trial)
    print("%d report(s) to ask for: %s" % (len(subjects), " ".join(subjects)), flush=True)
    head = {"run": run, "index": "catalog:" + SLUG, "host": FOLDERS[0], "system": SYSTEM, "source_kind": SOURCE_KIND,
            "slugs": SLUG, "part": 1, "of": 1, "collects": ["slo"], "objectives_printed": False,
            "at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")}
    reports: list[dict] = []
    for subject in subjects:
        rep, text, stop = read_report(get, subject)
        if stop:
            file_read(out_dir, head, reports, record_codes, finish, out_root, bool(a.trial), False)
            raise SystemExit("%s answered %s (%s): the read stops here, %d report(s) read" % (
                rep["url"], rep["status"], rep["tried"][-1]["access"], len(reports)))
        reports.append(rep)
        print("%-6s %s %2d page(s), %3d course(s), %4d statement(s)%s%s" % (
            subject, rep["status"], rep["pages"], len(rep["courses"]), rep["statements"],
            "; dated %s" % rep["date"] if rep["date"] else "",
            "; %d stray line(s)" % len(rep["strays"]) if rep["strays"] else ""), flush=True)
        if a.trial and text:
            with open(os.path.join(out_dir, text_name(subject)), "w", encoding="utf-8") as f:
                f.write(text)
    doc = file_read(out_dir, head, reports, record_codes, finish, out_root, bool(a.trial), True)
    print_counts(doc)
    print("wrote", os.path.relpath(out_dir, os.path.dirname(HERE)))
    return 0


def filed_read(folder: str) -> str | None:
    """The reports file of a Cerritos read this folder holds, a trial's or the newest whole read's; None for another."""
    paths = [os.path.join(folder, "reports.json")] + sorted(glob.glob(os.path.join(folder, "reports_*.json")))
    paths = [p for p in paths if os.path.exists(p)]
    if not paths:
        return None
    with open(paths[-1], encoding="utf-8") as f:
        return paths[-1] if json.load(f).get("system") == SYSTEM else None


def refile(folder: str, record_codes, finish=lambda row: row, out_root: str | None = None) -> int:
    """A filed read's rows settled again with no page read: a trial's reports parsed again from their filed text, a
    whole read's rows from its parsed reports."""
    path = filed_read(folder)
    with open(path, encoding="utf-8") as f:
        doc = json.load(f)
    trial = os.path.basename(path) == "reports.json"
    reports = doc["reports"]
    if trial:
        for i, rep in enumerate(reports):
            text = os.path.join(folder, text_name(rep["subject"]))
            if os.path.exists(text):
                with open(text, encoding="utf-8") as f:
                    reports[i] = parsed_report(rep["subject"], rep["tried"], f.read().split("\f"))
    head = {k: v for k, v in doc.items() if k not in ("reports", "complete")}
    head["reparsed_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    print_counts(file_read(folder, head, reports, record_codes, finish, out_root or OUT_DIR, trial, doc["complete"]))
    return 0
