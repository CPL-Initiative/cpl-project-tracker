#!/usr/bin/env python3
"""_course_outcomes_srweb.py: Santa Rosa Junior College's course outlines, as its SRweb portal prints them (S880).

The portal serves one outline a course at portal.santarosa.edu/SRweb/SR_CourseOutlines.aspx?ck=<subject and number>, and
the number keeps its decimal point: ck=ADED731.1. The read of December 10 asked for 1,261 codes, the count the
college's program records give when the point is dropped; with the point they name 1,531. So 410 decimal courses were
never asked for, or were asked for under a code that is no course or another course, and 471 courses of Active programs
stood without outcomes on December 29. Page read 52524109976 asked twelve of them again with the point: eleven outlines
print outcomes, three of the four that had come back empty among them (HORT 6 has no outline).

kb/_course_outcomes_read.py reads the pages at its own pace and calls this module for four things:

  listed_courses  the courses to ask for beside the ones the program records name: each Active course on an Active
                  program in the State's Program Course File that no record names. The State's file drops the decimal
                  point too (ADED7311), so a course takes its point from the college's Subjects list, matched on its
                  control number. Where only the State's pointless spelling exists and a record names its decimal twin
                  (MUSC181, MUSC 18.1), the twin's outline is asked for and filed under the State's code.
  settle          one page's text, parsed and checked against the code it was asked for. The portal answers a code the
                  college has retired with the course's new outline (ARCH 52 opens ARCH 10), and an unknown code with a
                  neighbor's (WINE 111 opened WINE 1), so a page that prints another code is kept only when it also
                  says it is the same course.
  trial_courses   a trial's pages: courses whose outcomes a filed read already holds, and courses none holds.
  held_recall     the gate before a full read: this parser's outcomes against the ones already held, course by course.
"""
from __future__ import annotations

import csv
import difflib
import glob
import gzip
import importlib.util
import inspect
import json
import os
import re
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))

HOST = "portal.santarosa.edu"
SLUG = "santa_rosa_junior"
COLLEGE = "Santa Rosa Junior College"
MIS = "261"          # the college's code in the State's files (kb/reference/mis_district_college_codes.json)

# The flag and the confidence the December read filed its rows under, so one filter still finds the source.
FLAG, CONFIDENCE = "source_srjc_srweb_outline", 70
# The looser ties, each with its own flag and a lower confidence.
STATE_CODE_FLAG = "state_code_lost_decimal"      # filed under the State's MUSC181, read from MUSC 18.1's outline
NEW_CODE_FLAG = "outline_prints_new_code"        # the portal answers the old code with the course's new outline
TITLE_FLAG = "title_differs"                     # the outline's title and the State's title for the code disagree
LOOSE_CONFIDENCE = 60
INACTIVE_FLAG = "inactive_course"
ONE_LIST_FLAG = "outcomes_and_objectives_one_list"
OLD_CONFIDENCE = 45                              # an inactive course's outline, or the template with one list for both

NO_OUTLINE = "There are no course outlines matching your selection criteria"

SLO_HEAD = re.compile(r"^student learning outcomes?\s*:?$", re.I)
ONE_HEAD = re.compile(r"^outcomes and objectives\s*:?$", re.I)
OBJ_HEAD = re.compile(r"^objectives\s*:?$", re.I)
END_HEAD = re.compile(r"^(?:topics and scope|assignments?|methods of evaluation(?:/basis of grade)?|"
                      r"representative textbooks and materials|print pdf)\s*[.:]*$", re.I)
CODE_LINE = re.compile(r"^Discipline and Nbr\s*:\s*([A-Z][A-Z&]*)\s+(\S+?)\s+Title\s*:\s*(.*)$", re.I)
TITLE_LINE = re.compile(r"^Full Title\s*:\s*(.*)$", re.I)
FORMER_LINE = re.compile(r"^Formerly\s*:\s*(.+)$", re.I)
TERM_LINE = re.compile(r"\bCourse Outline as of\s+(Winter|Spring|Summer|Fall)\s+((?:19|20)\d{2})\b", re.I)
# The outline's state stands above its catalog section: "Changed Course", "New Course (First Version)", "Inactive".
INACTIVE_LINE = re.compile(r"^inactive\b", re.I)
CATALOG_HEAD = re.compile(r"^catalog information$", re.I)
NUMBERED = re.compile(r"^(\d{1,2})[.)]\s*(?=\S)")
BARE_NUMBER = re.compile(r"^(\d{1,2})\s+(?=[A-Z])")
BULLET = re.compile(r"^[*\u2022\u25cf\u25aa\u00b7\u2013-]\s*(?=\S)")
ENDED = re.compile(r"[.;:!?][\"'\u201d\u2019)]*$")
CODE_PARTS = re.compile(r"^([A-Z&]+)(\d.*)$")


def _load(name: str, file: str):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


course_key = _load("course_key", "course_key.py")


def _ws(text: str | None) -> str:
    return re.sub(r"\s+", " ", (text or "").replace("\xa0", " ")).strip()


def key(code: str | None) -> str:
    """One spelling per course, a decimal point kept: "KFIT 1.1" and "KFIT1.1" read KFIT1.1, never KFIT11. Empty for
    an empty code."""
    return course_key.fold(course_key.raw_key(code or "")) or ""


def on_host(url: str | None) -> bool:
    return urllib.parse.urlparse(url or "").netloc.lower() == HOST


# ---- the page ------------------------------------------------------------------------------------------------------

def join_line(prev: str, line: str) -> str:
    """A wrapped line joined to the text before it; a word broken at its hyphen stays one word."""
    return prev + line if prev.endswith("-") and line[:1].islower() else prev + " " + line


def list_items(lines: list[str]) -> tuple[list[str], str | None]:
    """(items, lead) of one section. An item starts at the next number in order, with its point or without it ("3
    Retain ..."); every other line continues the item before it. A line that ends in a colon after a finished item
    opens a second list that starts at 1 again ("Repeating students will:"); its items follow the first list's. A
    section that numbers nothing gives one item per sentence that ends its line."""
    items: list[str] = []
    lead: list[str] = []
    last, restart, numbered = 0, False, any(NUMBERED.match(x) for x in lines)
    for line in lines:
        m = NUMBERED.match(line)
        n = int(m.group(1)) if m else 0
        if m and (last < n <= last + 2 or (n == 1 and (restart or (items and ENDED.search(items[-1]))))):
            items.append(line[m.end():].strip())
            last, restart = n, False
            continue
        b = BARE_NUMBER.match(line)
        if b and numbered and int(b.group(1)) == last + 1 and (not items or ENDED.search(items[-1])):
            items.append(line[b.end():].strip())
            last, restart = last + 1, False
            continue
        if numbered:
            if not items:
                lead.append(line)
            elif line.endswith(":") and ENDED.search(items[-1]):
                restart = True
            elif restart:
                continue             # the second list's lead runs over more than one line
            else:
                items[-1] = join_line(items[-1], line)
        elif not items and not lead and line.endswith(":"):
            lead.append(line)
        elif BULLET.match(line):
            items.append(BULLET.sub("", line, count=1).strip())
        elif items and not ENDED.search(items[-1]):
            items[-1] = join_line(items[-1], line)
        else:
            items.append(line)
    return [x for x in (_ws(y) for y in items) if x], (_ws(" ".join(lead)) or None)


def section(lines: list[str], head) -> list[str] | None:
    """The lines under a heading, up to the next heading of the outline; None when the page prints no such heading."""
    at = next((i for i, x in enumerate(lines) if head.match(x)), None)
    if at is None:
        return None
    body = []
    for x in lines[at + 1:]:
        if SLO_HEAD.match(x) or ONE_HEAD.match(x) or OBJ_HEAD.match(x) or END_HEAD.match(x):
            break
        body.append(x)
    return body


def fingerprint(items: list[str]) -> str:
    """The load's own fingerprint (kb/_course_outcomes_load.py)."""
    import hashlib
    return hashlib.md5(json.dumps(items, ensure_ascii=False).encode()).hexdigest()


def outline_parse(text: str) -> dict:
    """What one outline prints: its code, titles, term and state, and its outcomes and objectives as printed."""
    lines = [x for x in (_ws(y) for y in (text or "").split("\n")) if x]
    printed: dict = {"code": None, "short_title": None, "full_title": None, "formerly": None, "term": None,
                     "inactive": False}
    header = next((i for i, x in enumerate(lines) if CATALOG_HEAD.match(x)), 0)
    printed["inactive"] = any(INACTIVE_LINE.match(x) for x in lines[:header])
    for x in lines:
        m = CODE_LINE.match(x)
        if m and not printed["code"]:
            printed["code"], printed["short_title"] = "%s %s" % (m.group(1).upper(), m.group(2).upper()), _ws(m.group(3))
        m = TITLE_LINE.match(x)
        if m and not printed["full_title"]:
            printed["full_title"] = _ws(m.group(1)) or None
        m = FORMER_LINE.match(x)
        if m and not printed["formerly"]:
            printed["formerly"] = _ws(m.group(1))
        m = TERM_LINE.search(x)
        if m and not printed["term"]:
            printed["term"] = "%s %s" % (m.group(1).capitalize(), m.group(2))
        if SLO_HEAD.match(x) or ONE_HEAD.match(x) or OBJ_HEAD.match(x):
            break
    slo_lines, one_list = section(lines, SLO_HEAD), False
    if slo_lines is None:
        slo_lines = section(lines, ONE_HEAD)
        one_list = slo_lines is not None
    obj_lines = section(lines, OBJ_HEAD)
    outcomes, lead = list_items(slo_lines or [])
    objectives, obj_lead = (list(outcomes), lead) if one_list else list_items(obj_lines or [])
    return {"printed": printed, "no_outline": NO_OUTLINE in (text or ""), "one_list": one_list,
            "slo_heading": slo_lines is not None, "outcomes": outcomes, "lead": lead,
            "objectives": objectives, "objectives_lead": obj_lead}


# ---- the tie between the page and the code it was asked for ---------------------------------------------------------

def title_words(title: str | None) -> str:
    return " ".join(re.findall(r"[a-z0-9]+", (title or "").lower().replace("&", " and ")))


def same_title(a: str | None, b: str | None) -> bool | None:
    """Whether two titles name one course; None when either is missing."""
    x, y = title_words(a), title_words(b)
    if not x or not y:
        return None
    return x == y or (min(len(x), len(y)) >= 12 and (x in y or y in x)) or \
        difflib.SequenceMatcher(None, x, y).ratio() >= 0.8


def formerly_names(formerly: str | None, asked: str) -> bool:
    """Whether the outline's Formerly line names the code asked for. The college once spelled some subjects longer
    (DANCE 2 for DANC 2), so the numbers must be equal and one subject must begin the other."""
    want = CODE_PARTS.match(key(asked))
    for part in re.split(r"[,;/]|\band\b|\bor\b", formerly or ""):
        got = CODE_PARTS.match(key(part.upper()))
        if want and got and want.group(2) == got.group(2) and (
                want.group(1).startswith(got.group(1)) or got.group(1).startswith(want.group(1))):
            return True
    return False


# The fields the base parser fills from the page; settle() writes its own.
PARSED_FIELDS = ("shape", "heading", "lead", "outcomes", "maps_to", "groups", "parsed_from", "why_none", "no_slos_why",
                 "unclosed", "fingerprint", "objectives", "objectives_heading", "objectives_lead",
                 "objectives_fingerprint", "objectives_why", "heading_rule", "page_words", "offered_at")


def settle(row: dict, text: str) -> dict:
    """The row of one SRweb page with the outcomes and objectives its text prints, its flags and its confidence. A
    page of another host, or one that did not answer 200, comes back as it was."""
    if not on_host(row.get("report")) or row.get("status") != 200:
        return row
    got = outline_parse(text)
    printed = got["printed"]
    asked = row.get("asked_as") or row.get("code")
    state_title = row["coci_title"] if "coci_title" in row else row.get("title")
    agrees = same_title(printed["full_title"] or printed["short_title"], state_title)
    out = {k: v for k, v in row.items() if k not in PARSED_FIELDS}
    out.update(coci_title=state_title, title=printed["full_title"] or state_title, printed_code=printed["code"],
               effective_term=printed["term"], shape="none", heading=None, lead=None, outcomes=[], maps_to=None,
               parsed_from="text", fingerprint=None, objectives=[], objectives_heading=None, objectives_lead=None,
               objectives_fingerprint=None)
    flags, confidence, why = [FLAG], CONFIDENCE, None
    if got["no_outline"] or not printed["code"]:
        why = ("the college's portal holds no outline under this code" if got["no_outline"]
               else "the page prints no course code")
    elif row.get("asked_as"):
        # The State's code without its decimal point: the outline's code is the twin's, so its title must be the
        # State's title for this control number.
        flags.append(STATE_CODE_FLAG)
        confidence = LOOSE_CONFIDENCE
        if key(printed["code"]) != key(asked):
            why = "wrong outline: asked for %s, the page prints %s" % (asked, printed["code"])
        elif not agrees:
            why = "wrong outline: %s is titled %s, and the State titles %s %s" % (
                printed["code"], printed["full_title"], row.get("code"), state_title)
    elif key(printed["code"]) != key(asked):
        if formerly_names(printed["formerly"], asked) or agrees:
            flags.append(NEW_CODE_FLAG)
            confidence = LOOSE_CONFIDENCE
        else:
            why = "wrong outline: asked for %s, the page prints %s (%s)" % (asked, printed["code"], printed["full_title"])
    elif agrees is False:
        flags.append(TITLE_FLAG)
        confidence = LOOSE_CONFIDENCE
    if printed["term"]:
        flags.append("outline_as_of_" + printed["term"].lower().replace(" ", "_"))
    if printed["inactive"]:
        flags.append(INACTIVE_FLAG)
        confidence = OLD_CONFIDENCE
    if why:
        return {**out, "confidence": confidence, "flags": flags, "why_none": why}
    if got["one_list"]:
        flags.append(ONE_LIST_FLAG)
        confidence = OLD_CONFIDENCE
        out["objectives_same_as_slos"] = True
    outcomes, objectives = got["outcomes"], got["objectives"]
    if outcomes:
        out.update(shape="list" if len(outcomes) > 1 else "paragraph", outcomes=outcomes, lead=got["lead"],
                   heading="Outcomes and Objectives" if got["one_list"] else "Student Learning Outcomes",
                   fingerprint=fingerprint(outcomes))
    else:
        out["no_slos_why" if objectives else "why_none"] = (
            "the outline prints its Student Learning Outcomes heading with nothing under it" if got["slo_heading"]
            else "the outline prints no Student Learning Outcomes heading")
    if objectives:
        out.update(objectives=objectives, objectives_lead=got["objectives_lead"],
                   objectives_heading="Outcomes and Objectives" if got["one_list"] else "Objectives",
                   objectives_fingerprint=fingerprint(objectives))
    return {**out, "confidence": confidence, "flags": flags}


# ---- the courses to ask for -----------------------------------------------------------------------------------------

def subject_list(root: str = HERE) -> dict[str, tuple[str, str]]:
    """{control number: (code, title)} of every Active course in the college's Subjects list (kb/status/
    subject_courses/<slug>.json), which keeps the decimal point the State's Program Course File drops."""
    path = os.path.join(root, "status", "subject_courses", "%s.json" % SLUG)
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as f:
        doc = json.load(f)
    at = {name: i for i, name in enumerate(doc["columns"])}
    out = {}
    for subject, rows in (doc.get("codes") or {}).items():
        for r in rows:
            if r[at["control"]]:
                out[r[at["control"]].strip().upper()] = ("%s %s" % (subject, r[at["number"]]), r[at["title"]])
    return out


def state_courses(root: str = HERE) -> dict[str, tuple[str, str]]:
    """{control number: (code as the State spells it, title)} of every Active course on one of the college's Active
    programs in the State's Program Course File."""
    out = {}
    with gzip.open(os.path.join(root, "reference", "coci_program_course_file.csv.gz"), "rt", encoding="utf-8-sig",
                   newline="") as f:
        for r in csv.DictReader(f):
            if ((r.get("CollegeCode") or "").strip() == MIS and r.get("ProgramStatus") == "Active"
                    and r.get("CourseStatus") == "Active"):
                control = (r.get("CourseControlNumber") or "").strip().upper()
                if control:
                    out.setdefault(control, ((r.get("CrsId") or "").strip(), (r.get("Title") or "").strip()))
    return out


def titles(root: str = HERE) -> dict[str, str]:
    """{course key: the State's title} for the college's courses, by the Subjects list's spelling."""
    return {key(code): title for code, title in subject_list(root).values() if title}


def listed_courses(record_codes, url_of, root: str = HERE) -> tuple[list[dict], list[dict]]:
    """(courses, left): the Active-program courses of the State's file that no loaded program record names, each as a
    course the read asks for, and the ones left out with their reason. url_of(code) gives a code's outline address.
    named_by stays empty, so the load files each for the college the State's file names, under its
    not_in_program_records flag.

    The Subjects list gives a course its decimal point, never another subject (HUM 28 for the State's HUMAN28) and
    never another course's number: its KFIT 62, Personal Fitness Technique, carries the control number of the State's
    Intermediate Yoga, which is KFIT 6.2. So the list's spelling counts only when its title is the State's title, and
    of two State courses that share one pointless code the one whose title the list prints takes the code."""
    named = {key(c) for c in record_codes}
    twins = {k.replace(".", ""): c for c in record_codes for k in [key(c)] if "." in k}
    spelled = subject_list(root)
    list_title = {key(code): title for code, title in spelled.values()}
    rows = []
    for control, (state_code, title) in state_courses(root).items():
        code, listed = spelled.get(control) or (state_code, title)
        if key(code).replace(".", "") != key(state_code) or same_title(listed, title) is False:
            code = state_code
        rows.append((same_title(list_title.get(key(code)), title) is False, state_code, control, code, title))
    out, left, taken = [], [], {}
    for _, state_code, control, code, title in sorted(rows):
        k = key(code)
        if not k or k in named:
            continue
        if k in taken:
            left.append({"code": code, "control_number": control, "title": title or None,
                         "why": "%s is asked for as %s; this one shares its code in the State's file" % (code, taken[k])})
            continue
        taken[k] = title
        c = {"code": code, "title": title or None, "course_id": None, "control_number": control, "report": url_of(code),
             "named_by": [], "college_from_file": True, "college": COLLEGE}
        if code == state_code and k in twins and k not in list_title:
            c.update(asked_as=twins[k], report=url_of(twins[k]))
        out.append(c)
    return out, left


# ---- the gate -------------------------------------------------------------------------------------------------------

# A full read waits on this many courses compared with outcomes already held, and this share of them alike.
RECALL_COURSES, RECALL_SHARE = 12, 0.9


def bare(items) -> list[str]:
    """Each statement with its spacing, case and closing marks aside: two readers may join a wrapped line apart."""
    return [re.sub(r"[^a-z0-9]+", "", (x or "").lower()) for x in items or []]


def term_of(row: dict) -> str | None:
    return next((f for f in row.get("flags") or [] if f.startswith("outline_as_of_")), None)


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
            out.update({key(r.get("code")): r for r in doc.get("rows") or []
                        if r.get("status") == 200 and r.get("outcomes")})
    return out


def compare(rows: list[dict], held: dict[str, dict]) -> dict:
    """A trial's rows against the outcomes already held for the same courses. right: the two lists read alike. A course
    whose outline carries another term than the held row's was revised since, so it is counted apart and compared with
    nothing. new: the courses no read held, and how many of them print outcomes."""
    right, wrong, revised, new, filled = 0, [], [], 0, 0
    for r in rows:
        h = held.get(key(r.get("code")))
        if h is None:
            new += 1
            filled += 1 if r.get("outcomes") else 0
        elif term_of(r) and term_of(h) and term_of(r) != term_of(h):
            revised.append(r.get("code"))
        elif bare(r.get("outcomes")) == bare(h.get("outcomes")):
            right += 1
        else:
            wrong.append((r.get("code"), len(r.get("outcomes") or []), len(h.get("outcomes") or [])))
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
    """A trial's pages: half courses a filed read already holds outcomes for, half courses none holds, each half spread
    evenly over the list."""
    if n >= len(courses):
        return courses
    known = [c for c in courses if key(c["code"]) in held]
    fresh = [c for c in courses if key(c["code"]) not in held]
    k = min(len(known), max(n // 2, n - len(fresh)))
    even = lambda items, m: [items[i * len(items) // m] for i in range(m)] if m else []
    picked = {id(c) for c in even(known, k) + even(fresh, min(len(fresh), n - k))}
    return [c for c in courses if id(c) in picked]


# What a page's parse rests on, for the reader's parser fingerprint: a change to any of these is another parser.
PARTS = ("_ws", "key", "join_line", "list_items", "section", "outline_parse", "title_words", "same_title",
         "formerly_names", "settle")
PATTERNS = ("SLO_HEAD", "ONE_HEAD", "OBJ_HEAD", "END_HEAD", "CODE_LINE", "TITLE_LINE", "FORMER_LINE", "TERM_LINE",
            "INACTIVE_LINE", "CATALOG_HEAD", "NUMBERED", "BARE_NUMBER", "BULLET", "ENDED", "CODE_PARTS")


def fingerprint_parts() -> list[str]:
    g = globals()
    return (["%s:%s" % (HOST, inspect.getsource(g[n])) for n in PARTS]
            + ["%s=%r/%d" % (n, g[n].pattern, g[n].flags) for n in PATTERNS]
            + ["SRWEB=%r" % ((FLAG, CONFIDENCE, STATE_CODE_FLAG, NEW_CODE_FLAG, TITLE_FLAG, LOOSE_CONFIDENCE, INACTIVE_FLAG,
                              ONE_LIST_FLAG, OLD_CONFIDENCE, NO_OUTLINE, PARSED_FIELDS),)])
