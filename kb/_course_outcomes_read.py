#!/usr/bin/env python3
"""Course outcomes read: each course's SLOs, exactly as printed, from its public outline.

Sam, Open Asks Sheet 70 card 3 (2026-10-12 20:42Z): "Every course in the loaded
records". The harvest reads each course's student learning outcomes exactly as
printed and keeps them by college and course; they are what the industry
credential skills get matched against, and what faculty read when they assess a
CPL request. The course outline index (kb/_course_outline_index.py) names each
course's public outline report; this script opens those reports.

It reads the courses the loaded program records name at the host's colleges
(record_codes), looks each one up in the newest index file for the host, and opens
the outline report with the census's polite Reader (robots first, a delay before
every load, the user agent that names the CPL Initiative). Pages only; no model
call, no table write.

--trial N: N reports spread across the subjects, each page's whole text and its
HTML filed under kb/course_outcomes/trial_<run>/, so the parser is written against
what the host prints rather than a guess.

--part I --of N: the I-th of N slices of the wanted courses, in code order. The
result is filed as kb/course_outcomes/<host>/read_<run>_p<I>of<N>.json, written
every SAVE_EVERY loads so a slice that runs out of time keeps what it read.

Usage (runner): python3 kb/_course_outcomes_read.py --index kb/course_outline_index/index_38313849383.json --trial 12
                python3 kb/_course_outcomes_read.py --index ... --part 1 --of 4
                python3 kb/_course_outcomes_read.py --catalog cabrillo --trial 12   (course pages by code: no index)
"""
from __future__ import annotations

import argparse
import collections
import csv
import functools
import glob
import gzip
import hashlib
import html.parser
import importlib.util
import json
import os
import re
import sys
import time
import urllib.parse
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(HERE, "course_outcomes")
SAVE_EVERY = 25


def _load(name: str, file: str):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


# The census holds the polite Reader and the line-start SLO heading rule; the index
# holds norm_code and record_codes. One copy of each.
census = _load("program_source_census", "_program_source_census.py")
cor = _load("course_outline_census", "_course_outline_census.py")
index_mod = _load("course_outline_index", "_course_outline_index.py")
public_reports = index_mod.public_reports  # which reports a host marks public: the only ones a read asks for (S881)
outline_colleges = index_mod.outline_colleges  # whose outline a row of a shared list is: a read takes its own alone (S881)
routes_mod = _load("cor_route_templates", "cor_route_templates.py")
# Santa Rosa Junior College's SRweb portal: its outline's parser, the courses to ask for, and its gate (S880).
srweb = _load("course_outcomes_srweb", "_course_outcomes_srweb.py")
# Mt. San Antonio's own outline list, read by the converter that loaded its objectives, and the one course key.
_webcms = _load("mtsac_webcms_convert", "_mtsac_webcms_convert.py")
_course_key = _load("course_key", "course_key.py")

# The page's whole text (the Reader keeps 6,000 characters; an outline's outcomes
# often sit past that).
FULL_BODY_JS = cor.FULL_BODY_JS

# The outline's own section headings: the outcomes end where the next one starts.
STOP = re.compile(
    r"^[ \t]*(course content|contents?|lecture content|lab(oratory)? content|(specific )?course objectives|objectives|"
    r"methods? of (instruction|evaluation)|instructional methods|assignments|out[- ]of[- ]class|"
    r"(representative |required )?text(book)?s?|instructional materials|other materials|supplies|"
    r"course description|catalog description|schedule description|requisites?|prerequisites?|corequisites?|"
    r"advisor(y|ies)|entrance skills|distance education|repeatability|grading|units|hours|"
    r"discipline|minimum qualifications|library|approvals?|effective|course outline)\b[^\n]{0,60}:?[ \t]*$",
    re.I | re.M)
# City College of San Francisco's report 28 prints CONTENTS after its STUDENT LEARNING OUTCOMES (COBIx's read of AAPS
# 100, #3533): the plural is a heading too, or every CCSF page files it as its last outcome (S690).
# The SLO heading proper. RCCD prints Course Objectives first, under the same
# lead-in ("Upon successful completion of the course, students should be able to
# demonstrate the following activities:"), so the lead-in alone is no SLO heading
# (S374 trial 38317539422 read the objectives that way on all twelve pages).
# Chabot's All Fields report (347) numbers it as a field of its Assignments section, "3. Student Learning
# Outcomes", after its "Measurable Objectives:" section; without the number the old rule fell back to the lead-in and
# filed Chabot's objectives as its SLOs (full read 44264136885, all 1,013 rows; S681).
# Rio Hondo's Outline w/SLO report (358, 359) numbers its sections in Roman numerals: "V. Course Objectives" and
# "IX. Student Learning Outcome" (trial 44883156016's log, 12 of 12 pages; S691).
SLO_TITLE = re.compile(r"^[ \t]*(?:(?:\d{1,2}[.)]|[IVX]{1,4}\.)[ \t]+)?(student|course) learning outcomes?\b",
                       re.I | re.M)
# The number a heading carries in front of it (Chabot's "3. ", Rio Hondo's "IX. "), never part of the heading as filed.
HEAD_NUMBER = re.compile(r"^[ \t]*(?:\d{1,2}[.)]|[IVX]{1,4}\.)[ \t]+")
# A section heading numbered in Roman numerals (upper case only). A section whose own heading carries one ends at the
# next one, whatever its words (Rio Hondo, S691); a section headed otherwise never reads this rule.
ROMAN_HEAD = re.compile(r"^[ \t]*[IVX]{1,4}\.[ \t]+[A-Z]")
# A list marker the outline prints before an outcome: 1. 1) a. a) • - – *
MARKER = re.compile(r"^[ \t]*(?:\(?\d{1,2}[.)]|\(?[a-zA-Z][.)]|[\u2022\u25cf\u25aa\u00b7\-\u2013*])[ \t]+")
# The lead-in a college prints between the heading and the list. Las Positas prints "Upon the completion of this
# course, the student should be able to:" (S664: 505 live SLO rows had filed it as their first outcome).
# Rio Hondo prints "The Student Will Be Able To:" above every objectives list (trial 44884988614's log, 12 of 12; S691):
# the article is part of the lead-in, never an objective of its own.
# Saddleback's Course Outline (201) opens its SLOs with "Students completing this course satisfactorily will be able
# to:" (trial 44889396093 filed it as the first outcome on 12 of 12 pages) and its objectives with "Students
# participating in this class will:" (trial 44889837642, 12 of 12, counted by eye; S691).
LEAD = re.compile(r"(upon (the )?(successful )?completion|at the conclusion of|(?:the )?students? (will|should) be able|"
                  r"students? completing (this|the) course\b|students? participating in (this|the) (class|course)\b|"
                  r"by the end of)[^\n]*", re.I)
# The column header a report's SLO table prints above its rows, a line of its own that is never an outcome (S689).
# Feather River's report 485 prints "Learning Outcomes" under its Student Learning Outcomes heading (read 44535960153
# filed it as 336 of its 2,072 SLOs, one per page); Palomar's report 99 prints "Outcome" (trial 44536105509, 12 of 12).
SLO_COLUMN_HEAD = re.compile(r"^(?:(?:student|course) )?(?:learning )?outcomes?:?$", re.I)
# How a lead-in line ends: a colon, or "able to" / "the following" with no outcome after it. A line that LEAD starts
# and that goes on to state the outcome is the first outcome (Feather River's PHSC 120 prints "Students will be able
# to explain in general terms the evolution and life cycles of stars..." as its first SLO, trial 44534888428).
LEAD_ENDS = re.compile(r"(?::|\b(?:able to|the following))[ \t]*$", re.I)
# The colleges an RCCD integrated outline names as offering the course.
OFFERED = re.compile(r"^College:[ \t]*\n((?:[ \t]*[A-Z]{3}[ \t]*\n)+)", re.M)


def _ws(text: str) -> str:
    """Rendered text: whitespace runs (and no-break spaces) print as one space."""
    return re.sub(r"\s+", " ", (text or "").replace("\xa0", " ")).strip()


class _Node:
    def __init__(self, tag, attrs, parent):
        self.tag, self.attrs, self.parent, self.kids = tag, dict(attrs), parent, []

    def text(self, skip=()) -> str:
        out = []
        for k in self.kids:
            if isinstance(k, str):
                out.append(k)
            elif k.tag not in skip:
                out.append(" " if k.tag == "br" else "")
                out.append(k.text(skip))
        return "".join(out)

    def find(self, pred):
        for k in self.kids:
            if not isinstance(k, str):
                if pred(k):
                    yield k
                yield from k.find(pred)


VOID = {"br", "img", "hr", "meta", "link", "input", "col", "area", "base", "source", "wbr"}


class _Tree(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = _Node("#root", [], None)
        self.cur = self.root

    def handle_starttag(self, tag, attrs):
        node = _Node(tag, attrs, self.cur)
        self.cur.kids.append(node)
        if tag not in VOID:
            self.cur = node

    def handle_startendtag(self, tag, attrs):
        self.cur.kids.append(_Node(tag, attrs, self.cur))

    def handle_endtag(self, tag):
        n = self.cur
        while n is not self.root and n.tag != tag:
            n = n.parent
        if n is not self.root:
            self.cur = n.parent

    def handle_data(self, data):
        self.cur.kids.append(data)


def outcomes_from_html(page_html: str) -> dict | None:
    """The SLO block of a curriQunet integrated outline (RCCD's report 97): the area
    whose sub-title reads Student (or Course) Learning Outcomes; the lead-in printed
    before its list; each top-level item's own text as printed; and the institutional
    outcomes an item maps to (the nested list RCCD prints under it) as maps_to.
    None when the page has no such area, so the text reader takes over."""
    tree = _Tree()
    tree.feed(page_html or "")
    for title in tree.root.find(lambda n: "subTitle" in (n.attrs.get("class") or "")):
        heading = _ws(title.text())
        if not SLO_TITLE.match(heading):
            continue
        area = title.parent
        lead_parts, lists = [], []
        seen_title = False
        for k in area.kids:
            if k is title:
                seen_title = True
                continue
            if not seen_title:
                continue
            if isinstance(k, str):
                if not lists:
                    lead_parts.append(k)
            elif k.tag in ("ol", "ul"):
                lists.append(k)
            elif not lists and k.tag not in ("br",):
                lead_parts.append(k.text())
        items, maps = [], []
        for lst in lists[:1]:
            for li in [k for k in lst.kids if not isinstance(k, str) and k.tag == "li"]:
                own = _ws(li.text(skip=("ol", "ul")))
                if not own:
                    continue
                items.append(MARKER.sub("", own, count=1).strip())
                nested = [_ws(x.text()) for x in li.find(lambda n: n.tag == "li")]
                maps.append([x for x in nested if x])
        lead = _ws(" ".join(lead_parts)) or None
        if not items and lead and not LEAD.match(lead):
            items, lead = [lead], None
        shape = "list" if len(items) > 1 else ("paragraph" if items else "none")
        return {"shape": shape, "heading": heading.rstrip(":").strip(), "lead": lead, "outcomes": items,
                "maps_to": maps if any(maps) else None, "parsed_from": "html"}
    return None


def _has_class(node, name: str) -> bool:
    return name in (node.attrs.get("class") or "").split()


def _field_part(field, name: str):
    return next(iter(field.find(lambda n: _has_class(n, name))), None)


def groups_from_html(page_html: str) -> list[dict] | None:
    """Each college's SLOs in a curriQunet All Fields report (SDCCD's report 4, trial
    38350787486): the section headed Student Learning Outcomes holds a list whose
    entries are groups. A group's own panel names it (Group Title: City, Mesa, Miramar)
    and may carry an Outcome Text of its own; its child entries each hold an Outcome
    Text and a list of the institutional outcomes it maps to. Each group is kept with
    its own outcomes as printed, an empty field skipped (PHOT 100 prints one ahead of
    its title). The Student Learning Objectives printed after the section are never
    read (SDCCD's Course Outline Report, 493, prints those alone). None when the page
    has no such section; an empty list when the section holds no group."""
    tree = _Tree()
    tree.feed(page_html or "")

    def kids(node, cls):
        return [k for k in node.kids if not isinstance(k, str) and _has_class(k, cls)]

    def fields(node, label):
        out = []
        for f in node.find(lambda n: _has_class(n, "iq-data-field")):
            lab, val = _field_part(f, "field-label"), _field_part(f, "field-value")
            if lab and _ws(lab.text()) == label:
                out.append(_ws(val.text()) if val else "")
        return out

    def ilos(node):
        lists = list(node.find(lambda n: _has_class(n, "iq-bridge-list")))
        return [x for b in lists[:1] for x in (_ws(k.text()) for k in b.kids if not isinstance(k, str)) if x]

    for h3 in tree.root.find(lambda n: n.tag == "h3" and SLO_TITLE.match(_ws(n.text()))):
        section = h3
        while section is not None and not _has_class(section, "meta-section"):
            section = section.parent
        if section is None:
            continue
        top = next(iter(section.find(lambda n: _has_class(n, "iq-data-list"))), None)
        if top is None:
            # Not a grouped report: the heading's section holds the heading alone and the outcomes follow
            # in plain fields (Santa Ana's report 267, trial 41436124244). The text reader takes over, also
            # when another section of the page holds a data list (Cuesta's All Fields outline, trial
            # 42573515439: 12 pages printed SLOs and all 12 read as none, S616).
            return None
        groups = []
        for entry in kids(top, "iq-list-entry") if top is not None else []:
            own = kids(entry, "iq-panel")
            title = [t for p in own for t in fields(p, "Group Title")]
            items, maps = [], []
            for p in own:
                for text in fields(p, "Outcome Text"):
                    if text:
                        items.append(text)
                        maps.append([])
            for box in kids(entry, "iq-list-children"):
                for child in kids(box, "iq-list-entry"):
                    for text in fields(child, "Outcome Text"):
                        if text:
                            items.append(text)
                            maps.append(ilos(child))
            groups.append({"group": title[0] if title else None, "heading": "Student Learning Outcomes",
                           "lead": None, "outcomes": items, "maps_to": maps if any(maps) else None,
                           "shape": "list" if len(items) > 1 else ("paragraph" if items else "none"),
                           "fingerprint": fingerprint(items) if items else None})
        return groups
    return None


def _heads_section(text: str, m) -> bool:
    """Whether an SLO_TITLE match heads the section: the line ends at the heading, goes on after a colon, or goes on
    with a lead-in. A line that goes on with other words names something else: Feather River's ENVR 241 prints
    "Student Learning Outcome Pre-test;" in its course content, above the section (read 44535960153, S689)."""
    end = text.find("\n", m.end())
    rest = text[m.end():end if end >= 0 else len(text)].strip()
    rest = re.sub(r"^\(s\)", "", rest).strip()
    return not rest or rest.startswith(":") or bool(LEAD.match(rest))


def outcomes_of(text: str) -> dict:
    """The outcomes block as printed in the page's text, when the HTML reader finds
    no SLO area: the SLO heading proper first, the lead-in alone only on a page with
    no SLO heading and no objectives section before it."""
    found = list(SLO_TITLE.finditer(text or ""))
    m = next((x for x in found if _heads_section(text, x)), found[0] if found else None)
    if not m:
        m = cor.SLO_HEADING.search(text or "")
        before = (text or "")[:m.start()] if m else ""
        last = [ln.strip() for ln in before.split("\n") if ln.strip()][-1:] if m else []
        if not m or (last and re.match(r"((course|student learning|measurable) )?objectives|entrance skills", last[0],
                                       re.I)):
            return {"shape": "none", "heading": None, "lead": None, "outcomes": [], "maps_to": None,
                    "parsed_from": "text"}
    start = text.rfind("\n", 0, m.start()) + 1
    lines = text[start:].split("\n")
    heading = HEAD_NUMBER.sub("", lines[0].strip(), count=1)
    roman = bool(ROMAN_HEAD.match(lines[0]))
    lead, items = None, []
    lm = LEAD.search(heading)
    if lm:
        lead = heading[lm.start():].strip()
        heading = heading[:lm.start()].strip(" :") or heading
    for line in lines[1:200]:
        s = line.strip()
        if not s:
            continue
        if STOP.match(s) or (SLO_TITLE.match(s) and items) or (roman and ROMAN_HEAD.match(s)):
            break
        if SLO_COLUMN_HEAD.match(s):
            continue
        if lead is None and not items and LEAD.match(s) and LEAD_ENDS.search(s):
            lead = s
            continue
        items.append(MARKER.sub("", s, count=1).strip())
    items = [x for x in items if x]
    shape = "list" if len(items) > 1 else ("paragraph" if items else "none")
    return {"shape": shape, "heading": heading.rstrip(":").strip(), "lead": lead, "outcomes": items,
            "maps_to": None, "parsed_from": "text"}


# Course objectives (Sam, 2026-11-02, S551: "we should grab course objectives and store them as well. They are often
# richer descriptions of course content than any other element of the COR"). The heading as each host prints it:
# RCCD and Las Positas "Course Objectives:", Santa Ana and the Coast district "Course Objectives", SDCCD's outline
# report "STUDENT LEARNING OBJECTIVES:" and its All Fields report "Student Learning Objectives" with a field label
# "Objective Text" before each item. Chabot's All Fields report (347) prints "Measurable Objectives:" (S681). Palomar's
# report 99 prints "Specific Course Objectives" right after its SLOs, then an "Objective" column header (S689).
# Saddleback's Course Outline (201) prints "Course Content - Learning Objectives" (trial 44889396093, 12 of 12; S691).
OBJ_TITLE = re.compile(r"^[ \t]*(?:[IVX]{1,4}\.[ \t]+)?(course|specific course|student learning|learning|performance|"
                       r"measurable|course content[ \t]*[-\u2013][ \t]*learning)? ?objectives"
                       r"[ \t]*:?[ \t]*$", re.I)
# A field label a report prints before each item, never an objective itself.
OBJ_LABEL = re.compile(r"^(objective text|objective)$", re.I)
# The same label printed inline, before the objective on its own line (Cuesta).
OBJ_INLINE = re.compile(r"^objective\s+(?=\S)", re.I)
# Section headings the outcomes' STOP list does not name, where the objectives end: SDCCD's outline report goes on
# to "Section II" and "1. COURSE OUTLINE AND SCOPE:", its All Fields report to "Disciplines" and "Minimum
# Qualification".
OBJ_STOP = re.compile(r"^(section [ivx\d]+|disciplines?|minimum qualifications?|course outline and scope:?)$", re.I)

# What is collected from every course outline of record, in the one pass (Sam, 2026-11-13: "add objectives to the
# collection list of data from cors. they should be collected when slos are collected"). parse_page files both on
# every read path; a read's head carries this list, and the loader posts each as its own course_outcomes.kind.
COR_COLLECTS = ("slo", "objective")
# Whether each outline system's public page prints a Course Objectives section: kb/_objectives_by_system.py holds it,
# the one source the College Data Collection builder reads too (S650, COBIx on #3286). Never a copy here.
_OBJ_RECORD = _load("objectives_by_system", "_objectives_by_system.py")
OBJECTIVES_BY_SYSTEM = _OBJ_RECORD.OBJECTIVES_BY_SYSTEM
# A report whose template prints no objectives section (Feather River's 485): the same one source, never a copy.
prints_objectives = _OBJ_RECORD.prints_objectives
# The words a report prints over its objectives, where a topic of the content has carried such a heading too (S881).
own_heading = _OBJ_RECORD.own_heading
NO_OBJECTIVES = {"objectives": [], "objectives_heading": None, "objectives_lead": None, "objectives_fingerprint": None}


def _obj_ends(s: str) -> bool:
    bare = MARKER.sub("", s, count=1).strip()
    return bool(OBJ_TITLE.match(s) or STOP.match(s) or SLO_TITLE.match(s) or CCCD_SLO_HEAD.match(s)
                or OBJ_STOP.match(s) or OBJ_STOP.match(bare) or (bare.isupper() and STOP.match(bare)))


def objectives_of(text: str) -> dict:
    """The first Course Objectives section that holds items, as printed: its heading, the lead-in, and each line
    up to the next section heading (the outcomes' own STOP list, or an SLO heading). A heading that a page lists
    in its contents with no items under it is passed over (Las Positas prints one in its DE section). Each item
    keeps its words; only a list marker is removed."""
    lines = (text or "").split("\n")
    for i, line in enumerate(lines):
        if not OBJ_TITLE.match(line):
            continue
        lead, items = None, []
        roman = bool(ROMAN_HEAD.match(line))
        for raw in lines[i + 1:i + 200]:
            s = raw.strip()
            if not s or OBJ_LABEL.match(s):
                continue
            if _obj_ends(s) or (roman and ROMAN_HEAD.match(s)):
                break
            # Once a lead-in is taken, a further lead-in line is passed over only when it ends as a lead-in does
            # (LEAD_ENDS; Santa Ana and SDCCD print two); one that goes on to state the objective is the first
            # objective. Rio Hondo's EGSS 110 prints "The Student Will Be Able To:" and then five objectives that
            # each open "Students will be able to ..." (trial 44885957222 filed none of them; S691).
            if not items and LEAD.match(s) and (lead is None or LEAD_ENDS.search(s)):
                lead = lead or s
                continue
            items.append(MARKER.sub("", s, count=1).strip())
        items = [x for x in items if x]
        inline = [OBJ_INLINE.sub("", x, count=1).strip() for x in items if OBJ_INLINE.match(x)]
        if inline:
            # Cuesta's All Fields outline prints each objective as "Objective <text>" with its assessment
            # methods and content lines between (trial 42573515439, S616): the labeled lines are the objectives.
            items = [x for x in inline if x]
        if items:
            return {"objectives": items, "objectives_heading": HEAD_NUMBER.sub("", line.strip(), count=1).rstrip(":").strip(),
                    "objectives_lead": lead, "objectives_fingerprint": fingerprint(items)}
    return {"objectives": [], "objectives_heading": None, "objectives_lead": None, "objectives_fingerprint": None}


def objectives_from_html(page_html: str) -> list[str] | None:
    """Each Objective Text field a curriQunet All Fields report prints (SDCCD's report 4), its value as one item:
    the page's text breaks a long field across lines, the field keeps it whole (CISC 106, trial 38350787486).
    None when the page prints no such field."""
    if "Objective Text" not in (page_html or ""):
        return None
    tree = _Tree()
    tree.feed(page_html)
    out = []
    for f in tree.root.find(lambda n: _has_class(n, "iq-data-field")):
        lab, val = _field_part(f, "field-label"), _field_part(f, "field-value")
        if lab and _ws(lab.text()) == "Objective Text" and val and _ws(val.text()):
            out.append(_ws(val.text()))
    return out or None


# Peralta's Outcome Outline (report 416 on lan.curriqunet.com, shape trial 45026998155, S703) prints each part as a
# rendered section named in its h4: STUDENT LEARNING OUTCOMES lists each outcome in bold with its assessment method
# after a line break, Student Performance Objectives (Exit Skills) lists one objective an item, and the CB data
# elements follow in a section of their own. The text reader filed the methods and the CB lines as outcomes (13 on
# ART 001, which prints 3) and no objectives, so these hosts read the sections.
SECTION_HOSTS = {"lan.curriqunet.com"}
SECTION_OBJ = re.compile(r"\bobjectives\b", re.I)


def section_host(report: str | None) -> bool:
    return urllib.parse.urlparse(report or "").netloc.lower() in SECTION_HOSTS


# The elements whose text is its own item where a section prints no list (one objective a paragraph).
SECTION_BLOCKS = {"p", "div", "li", "tr", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "pre"}


def _block_texts(node) -> list[str]:
    """Each innermost block element's text under node, in page order: a field that prints its items as paragraphs
    gives one item a paragraph, never one run-together item."""
    def has_block(n):
        return any(not isinstance(k, str) and (k.tag in SECTION_BLOCKS or has_block(k)) for k in n.kids)
    leaves = [n for n in node.find(lambda n: n.tag in SECTION_BLOCKS and not has_block(n))]
    return [x for x in (_ws(n.text()) for n in leaves) if x]


def _section_items(section, kind: str = "slo") -> list[str]:
    """Each top-level item of the section's first list. An SLO item is its bold text where it prints one (the
    outcome; its assessment methods follow the break), else its text up to its first line break. An objective item is
    its whole text, a line break read as a space. A section that prints no list gives one item per block element."""
    lst = next(iter(section.find(lambda n: n.tag in ("ol", "ul"))), None)
    out = []
    for li in [k for k in (lst.kids if lst else []) if not isinstance(k, str) and k.tag == "li"]:
        bold = next((k for k in li.kids if not isinstance(k, str) and k.tag in ("b", "strong") and _ws(k.text())),
                    None) if kind == "slo" else None
        if bold is not None:
            own = _ws(bold.text())
        elif kind == "slo":
            head = []
            for k in li.kids:
                if not isinstance(k, str) and k.tag == "br":
                    break
                head.append(k if isinstance(k, str) else k.text(skip=("ol", "ul")))
            own = _ws("".join(head))
        else:
            own = _ws(li.text(skip=("ol", "ul")))
        own = MARKER.sub("", own, count=1).strip()
        if own:
            out.append(own)
    if lst is None:
        val = next(iter(section.find(lambda n: _has_class(n, "field-value"))), None)
        if val is not None:
            out = [MARKER.sub("", x, count=1).strip() for x in (_block_texts(val) or [_ws(val.text())])]
    return [x for x in out if x]


def sections_from_html(page_html: str) -> dict:
    """A section host's outcomes and objectives, each from the first rendered section its h4 names (SLO_TITLE,
    SECTION_OBJ)."""
    tree = _Tree()
    tree.feed(page_html or "")
    got = {"slo": None, "objective": None}
    for sec in tree.root.find(lambda n: _has_class(n, "rendered-section")):
        name_node = next(iter(sec.find(lambda n: _has_class(n, "section-name"))), None)
        name = _ws(name_node.text()) if name_node else ""
        kind = "slo" if SLO_TITLE.match(name) else ("objective" if SECTION_OBJ.search(name) else None)
        if not kind or got[kind] is not None:
            continue
        got[kind] = {"heading": name.rstrip(":").strip(), "items": _section_items(sec, kind)}
    return got


def apply_sections(row: dict, page_html: str) -> dict:
    """A SECTION_HOSTS row as filed: its outcomes and objectives from the page's sections in place of the base
    parse's, and the college the page prints. Every other host's row is returned unchanged. Applied after read_one
    (read_courses) and after a reparse, so the base parse, and every other host's fingerprint, stays as it was."""
    if not section_host(row.get("report")) or row.get("status") != 200:
        return row
    got = sections_from_html(page_html)
    slo, obj = got["slo"], got["objective"]
    items = slo["items"] if slo else []
    objs = obj["items"] if obj else []
    row = {k: v for k, v in row.items() if k not in ("groups", "why_none")}
    row.update(shape="list" if len(items) > 1 else ("paragraph" if items else "none"),
               heading=slo["heading"] if slo else None, lead=None, outcomes=items, maps_to=None,
               parsed_from="sections", fingerprint=fingerprint(items) if items else None,
               objectives=objs, objectives_heading=obj["heading"] if objs else None, objectives_lead=None,
               objectives_fingerprint=fingerprint(objs) if objs else None,
               college_printed=printed_college(page_html))
    return row


def printed_college(page_html: str) -> str | None:
    """The college a curriQunet report names as its own: the title of its college-logo image (Peralta's four
    colleges share lan.curriqunet.com; each page prints its own, S703), the class among others and either quote.
    None when the page prints none."""
    for tag in re.findall(r"<img\b[^>]*>", page_html or "", re.I):
        cls = re.search(r"""\bclass\s*=\s*(["'])(.*?)\1""", tag, re.I | re.S)
        if not cls or "college-logo" not in cls.group(2).split():
            continue
        t = re.search(r"""\btitle\s*=\s*(["'])(.*?)\1""", tag, re.I | re.S)
        name = _ws(html.unescape(t.group(2))) if t else ""
        return name or None
    return None


def objectives_block(page_html: str, text: str, report: str | None = None) -> dict:
    """The objectives as parse_page files them: the text reader's heading and lead-in, with the All Fields
    report's own fields as the items where it prints them. None from a report whose template prints no
    objectives section (REPORTS_WITHOUT_OBJECTIVES)."""
    if not prints_objectives(report):
        return dict(NO_OBJECTIVES)
    got = objectives_of(text)
    fields = objectives_from_html(page_html)
    if fields:
        got = {**got, "objectives": fields, "objectives_fingerprint": fingerprint(fields)}
    return got


def offered_at(text: str) -> list[str] | None:
    """The college codes an integrated outline prints under College: (RIV, MOV, NOR)."""
    m = OFFERED.search(text or "")
    return [x.strip() for x in m.group(1).split("\n") if x.strip()] if m else None


def fingerprint(outcomes: list[str]) -> str:
    return hashlib.md5(json.dumps(outcomes, ensure_ascii=False).encode()).hexdigest()


def host_slug(url: str) -> str:
    return urllib.parse.urlparse(url).netloc.split(".")[0].lower()


# An eLumen catalog prints each course's SLOs on the course's own catalog page, which
# loads through the same light call the program read uses (college page read
# 38504338656, S387: Cabrillo ASTRO 3, Modesto AG 115, Palo Verde ACC 101; Palo Verde
# moved to Acalog for 2026-2027, S451). A program
# page links its courses at <catalog>/course/<code in lower case, no space>, so the
# index is built from the codes, with no listing to read.
EL_COURSE = "https://api-prod.elumenapp.com/catalog/sites/publish/content/%s,course,%s?tenant=%s"


def elumen_index(slug: str) -> dict:
    """The course index for an eLumen college, in the shape wanted_courses() reads:
    each course the college's loaded records name, its catalog course page as the one
    report. The catalog and host come from the college's capture."""
    cap = json.load(open(os.path.join(HERE, "program_requirements_college", slug, "capture.json")))
    catalog = (cap.get("elumen") or {}).get("catalog")
    host = urllib.parse.urlparse(cap.get("catalog_url") or "").netloc
    if not catalog or not host.endswith("elumenapp.com"):
        raise SystemExit("%s: the capture names no eLumen catalog" % slug)
    codes = index_mod.record_codes([slug])[slug]
    # A record's old code whose course the catalog serves under a new code the records also name: not asked for.
    renamed = {c: pg for c, pg in renamed_pages(slug, catalog).items() if c in codes and pg.get("page_code") in codes}
    index = {}
    for code in codes:
        if code in renamed:
            continue
        path = re.sub(r"[^a-z0-9]", "", code.lower())
        index[code] = [{"title": None, "course_id": None,
                        "reports": [EL_COURSE % (catalog, path, host)]}]
    out = {"url": cap["catalog_url"], index_mod.DECIMAL_MARK: True, "index": index}
    if renamed:
        out["renamed"] = {slug: renamed}
    return out


# A catalog year can rename a course while the college's loaded records still name its old code beside the new one.
# Diablo Valley's 2026-2027 catalog moved BIOSC to BIOL and its common-numbered courses to C numbers. The page at the
# old code's address answers 200 with nothing in it (39 of 61 pages of read 49486489981, filed as printing no
# outcomes), while the course's own page prints "Formerly BIOSC-116 (26-27)" and its SLOs, which are read and live
# under BIOL 116 (S878n: 20 of the 39, each live under its new code on 2026-12-25).
# kb/reference/elumen_renamed_course_pages.json holds each such page, built by kb/_elumen_renamed_course_pages.py from
# the college's own pages. The index leaves an old code out only for the catalog the list was built from and only
# when the records name the new code too, so the course is still read once, under the code its page prints; the
# read's not_read names each old code with its page (renamed_unread). Nothing is filed twice.
RENAMED_PAGES = os.path.join(HERE, "reference", "elumen_renamed_course_pages.json")


def renamed_pages(slug: str, catalog: str, path: str = "") -> dict:
    """{record code: {"path", "page_code", "formerly_line", ...}} for a college's renamed course pages in this
    catalog, else {}."""
    try:
        with open(path or RENAMED_PAGES) as f:
            entry = (json.load(f).get("colleges") or {}).get(slug) or {}
    except FileNotFoundError:
        return {}
    return dict(entry.get("pages") or {}) if entry.get("catalog") == catalog else {}


def renamed_unread(index: dict) -> list[dict]:
    """Each (college, old code) an eLumen index leaves out because the catalog serves the course under a new code the
    records also name, with that code and the line its page prints: the read's not_read names them, so the skip is
    counted and printed."""
    return [{"college": slug, "code": code,
             "why": "the catalog serves this course as %s (its page prints \"%s\"); its outcomes are read under "
                    "that code" % (pg["page_code"], pg.get("formerly_line") or "Formerly " + code),
             "page_code": pg["page_code"]}
            for slug, pages in sorted((index.get("renamed") or {}).items()) for code, pg in sorted(pages.items())]


# The Coast district's CourseLeaf catalog serves each course's Course Outline of
# Record at /courses/<subject>-<number>/, its SLOs under Course Level Student
# Learning Outcome(s) (college page read 38507237083, S387: Coastline ACCT C116 and
# BUS C100). Golden West and Orange Coast share the host.
# S860, 2026-12-22: the district moved the outlines under each college. Its shared /courses/<code>/ answers 404 for every
# common-numbered course (83 of 83 asked), all 90 of read 50931913799, and PSYC A100, which it served on Nov 9; Orange
# Coast's own outline list (page read 50934432836) links each course at /orange-coast/courses/<code>/. That address is
# asked first, on the college's own path from its capture, and the shared one only after a 404 (retry_alternates).
CCCD_COURSE = "https://catalog.cccd.edu/courses/%s/"
CCCD_COLLEGE_COURSE = "%s/courses/%s/"
CATALOG_COURSE_HOSTS = {"catalog.cccd.edu": "courseleaf"}


def cccd_index(slug: str) -> dict:
    """The course index for a Coast district college: each course its loaded records
    name, its outline of record addressed by code (ACCT C116 at acct-c116)."""
    cap = json.load(open(os.path.join(HERE, "program_requirements_college", slug, "capture.json")))
    if urllib.parse.urlparse(cap.get("catalog_url") or "").netloc != "catalog.cccd.edu":
        raise SystemExit("%s: the capture names no Coast district catalog" % slug)
    index = {}
    for code in index_mod.record_codes([slug])[slug]:
        path = "-".join(routes_mod.code_words(code.lower()))
        index[code] = [{"title": None, "course_id": None, "alt_reports": [CCCD_COURSE % path],
                        "reports": [CCCD_COLLEGE_COURSE % (cap["catalog_url"].rstrip("/"), path)]}]
    # Filed under the district (the first label of catalog.cccd.edu names nothing).
    return {"url": cap["catalog_url"], "host": "cccd", index_mod.DECIMAL_MARK: True, "index": index}


# Mt. San Antonio's SLO pages (S683; the Courses area's ask 5 on #3533): its CourseLeaf
# catalog prints no SLOs (queue.json, S387), and the college's own SLO site prints a
# course's outcomes at /slo/index.html?course=<SUBJ NUM>. A full read waits on the self-recall count below.
#
# Where each course and its address come from (S880, 2026-12-29). Full read 44710704435 built the address from
# record_codes(), and norm_code keeps one run of letters before the number: R-TV 10 was asked for as TV 10 and VOC EL10
# as EL 10, and DN-T 18 and VOC HHA, which hold no such run, were never asked for. 630 of its 1,703 pages came back as
# the site's empty page. The route now takes both from the college's own lists:
#   the courses, from its 2,123 official outlines (kb/reference/mtsac/MtSACOfficialCORs.json.gz), which give the code,
#     the control number and a link to the SLO page (_SLOLink); then the codes the loaded records print and the list
#     lacks (it holds no R-TV and no DN-T outline); then the codes only the state's list of an Active program names;
#   the page, from the SLO site's own list of the 1,606 courses it holds, since the address is matched to the letter:
#     MATH 100's link answers empty and Math 100 holds its outcomes.
MTSAC_PAGE = "https://www.mtsac.edu/slo/index.html"
MTSAC_SLO = MTSAC_PAGE + "?course=%s"
MTSAC_SLUG = "mt_san_antonio"
MTSAC_RECALL = os.path.join(HERE, "course_outcomes", "mtsac_recall.json")
# The share of hand-read filed pages whose parse must match by eye, on at least this many pages.
MTSAC_RECALL_PAGES, MTSAC_RECALL_SHARE = 12, 0.9
# The site's own list, as trial 52517960503 filed it. A trial files the list anew; a full read says what changed.
MTSAC_SITE_FILE = os.path.join(HERE, "course_outcomes", "trial_52517960503", "read.json")
MTSAC_STATE_FILE = os.path.join(HERE, "reference", "coci_program_course_file.csv.gz")
MTSAC_COLLEGE_CODE = "851"
# 96 of the site's pages carry this label, 93 of them for a course with no page under the plain code. The words on them
# name the credit course (AGOR 1 (VOC): "Students completing AGOR 1 will be able to ...").
MTSAC_LABEL = " (VOC)"
# Each row's flags, and the 0-100 confidence each one caps it at (the collection rule "Load, don't hold"). 90: the
# college's own words on the page under the course's own code. 80: no outline, so no control number, ties the code to a
# course; or the site gives the code another title than the outline does (AIRT 203L). 70: the page stands under another
# code, with the same number and the same title: the noncredit twin of a labeled page (VOC AGR01 for AGOR 1 (VOC)), or
# a course whose subject was renamed (ARTH 10 for AHIS 10).
MTSAC_CAPS = {"source_mtsac_slo_page": 90, "slo_page_labeled_voc": 85, "no_outline_in_college_list": 80,
              "slo_page_title_differs": 80, "slo_page_under_another_code": 70}
MTSAC_FLAG, MTSAC_LABELED, MTSAC_NO_OUTLINE, MTSAC_RETITLED, MTSAC_OTHER_CODE = MTSAC_CAPS


def _mtsac_key(code: str | None) -> str | None:
    """A code's course key with its leading zeros dropped: R-TV 09 and R TV 9 meet, MATH 100 and Math 100 too."""
    return _course_key.fold(_course_key.raw_key(code))


def _mtsac_words(title: str | None) -> tuple:
    return tuple(re.findall(r"[a-z0-9]+", (title or "").lower()))


def _mtsac_same_course(code: str, title: str | None) -> tuple | None:
    """What two codes of one course share: the number, its letters and the title's words. None without all of them."""
    number = re.search(r"(\d+)([A-Z]*)$", _course_key.raw_key(code.removesuffix(MTSAC_LABEL)) or "")
    words = _mtsac_words(title)
    return (int(number.group(1)), number.group(2), words) if number and words else None


def mtsac_course(code: str, named: bool, outline: dict | None = None) -> dict:
    """One course to ask the SLO site for. course_id stays empty, so a course is one key across this folder's reads
    (_read_key), and the outline's id and control numbers ride beside it."""
    row = {"code": code, "title": None, "course_id": None, "report": MTSAC_SLO % urllib.parse.quote(code),
           "named_by": [MTSAC_SLUG] if named else [], "college": _webcms.COLLEGE, "college_from_file": True,
           "flags": [MTSAC_FLAG] if outline else [MTSAC_FLAG, MTSAC_NO_OUTLINE]}
    return {**row, **{k: outline[k] for k in ("title", "report", "outline_id", "control_number", "control_numbers")
                      if outline and k in outline}}


def mtsac_state_codes() -> dict[str, str]:
    """{course key: control number} of each Active course an Active Mt. San Antonio program lists in the state's file."""
    with gzip.open(MTSAC_STATE_FILE, "rt", encoding="utf-8-sig") as f:
        return {_mtsac_key(r["CrsId"]): r["CourseControlNumber"] for r in csv.DictReader(f)
                if (r["CollegeCode"], r["ProgramStatus"], r["CourseStatus"]) == (MTSAC_COLLEGE_CODE, "Active", "Active")}


def mtsac_courses(site: dict[str, str]) -> tuple[list[dict], list[dict]]:
    """(each Mt. San Antonio course with its SLO page's address, each course and page left unread, with the reason).
    The converter that loaded the outline list's objectives reads the list here too, so the code, the address and the
    newest of two outlines are the ones the live objective rows carry."""
    rows, _ = _webcms.convert(_webcms.load_records(), set(), {}, {}, set())
    outlines = [r for r in rows if r["code"]]
    left_out = [{"college": MTSAC_SLUG, "code": None, "outline_id": r["outline_id"], "title": r["title"],
                 "control_number": r["control_number"], "why": r["why_none"]} for r in rows if not r["code"]]
    printed = collections.Counter(index_mod._record_raw_codes(MTSAC_SLUG))
    raw = _course_key.raw_key
    keyer = _course_key.Keyer([raw(r["code"]) for r in outlines], [raw(c) for c in printed])
    named: dict[str, list[str]] = {}
    for code in printed:
        named.setdefault(keyer.key(raw(code)), []).append(code)
    courses = [mtsac_course(r["code"], keyer.key(raw(r["code"])) in named, r) for r in outlines]
    held = {keyer.key(raw(r["code"])) for r in outlines}
    # Two spellings of one code (R-TV 10, R TV 10): the one the records print most.
    courses += [mtsac_course(max(codes, key=lambda c: (printed[c], c)), True)
                for key, codes in sorted(named.items()) if key and key not in held]
    # The codes only the state's file names (MUS17B): the site's page gives the code as the college spells it.
    known = {_mtsac_key(c["code"]) for c in courses}
    pages = {_mtsac_key(p.removesuffix(MTSAC_LABEL)): p for p in sorted(site, reverse=True)}
    for key, number in sorted(mtsac_state_codes().items()):
        if key in known:
            continue
        if key in pages:
            courses.append({**mtsac_course(pages[key].removesuffix(MTSAC_LABEL), False), "title": site[pages[key]],
                            "control_number": number, "control_numbers": [number]})
        else:
            left_out.append({"college": MTSAC_SLUG, "code": key, "control_number": number,
                             "why": "an Active program lists the course in the state's file; the college's outline list "
                                    "holds no outline for it and its SLO site lists no page"})
    courses = mtsac_pages(courses, site)
    asked = {c["site_code"] for c in courses}
    return courses, left_out + [{"college": MTSAC_SLUG, "code": p, "title": site[p],
                                 "why": "the SLO site lists this page and no outline, loaded record or Active program "
                                        "names the course"} for p in site if p not in asked]


def mtsac_pages(courses: list[dict], site: dict[str, str]) -> list[dict]:
    """Each course with site_code, the page the SLO site's own list holds for it, asked for at the site's spelling: its
    own code to the letter, then the same code in another spelling (Math 100, VOC EMT 90), then the code with the site's
    label (AGOR 1 (VOC)), then the one page with the same number and title that carries the label or whose code has no
    outline now (AHIS 10). WELD 40's page has neither, so VOC WL40 does not take it. A course the site lists in none of
    these ways keeps its own address, which answers empty, and site_code None."""
    own = {_mtsac_key(p): p for p in sorted(site, reverse=True) if not p.endswith(MTSAC_LABEL)}
    labeled = {_mtsac_key(p.removesuffix(MTSAC_LABEL)): p for p in site if p.endswith(MTSAC_LABEL)}
    found = []
    for c in courses:
        page = c["code"] if c["code"] in site else own.get(_mtsac_key(c["code"]))
        found.append((page or labeled.get(_mtsac_key(c["code"])), [] if page else [MTSAC_LABELED]))
    taken = {page for c, (page, _) in zip(courses, found) if c.get("outline_id")}
    twins: dict[tuple, list[str]] = {}
    for p, title in site.items():
        if p.endswith(MTSAC_LABEL) or p not in taken:
            twins.setdefault(_mtsac_same_course(p, title), []).append(p)
    out = []
    for c, (page, marks) in zip(courses, found):
        if not page:
            same = _mtsac_same_course(c["code"], c["title"])
            page, marks = (twins.get(same, []) if same else []), [MTSAC_OTHER_CODE]
            page = page[0] if len(page) == 1 else None
        flags = c["flags"] + (marks if page else [])
        if page and c["title"] and _mtsac_words(c["title"]) != _mtsac_words(site[page]):
            flags.append(MTSAC_RETITLED)
        out.append({**c, "site_code": page, "flags": flags, "confidence": min(MTSAC_CAPS[f] for f in flags),
                    **({"report": MTSAC_SLO % urllib.parse.quote(page)} if page else {})})
    return out


def mtsac_index() -> dict:
    """Mt. San Antonio's course index. Its courses are the route's own list (mtsac_courses), which wanted_courses()
    asks for as it stands. Filed under host mtsac (the first label of www.mtsac.edu names nothing)."""
    courses, left_out = mtsac_courses(mtsac_filed_site())
    return {"url": "https://www.mtsac.edu/slo/", "host": "mtsac", index_mod.DECIMAL_MARK: True, "courses": courses,
            "left_out": left_out,
            "index": {c["code"]: [{"title": c["title"], "course_id": None, "reports": [c["report"]]}] for c in courses}}


def mtsac_filed_site() -> dict[str, str]:
    """{course code as the SLO site spells it: its title}, from the trial that filed the site's list."""
    return json.load(open(MTSAC_SITE_FILE))["site_courses"]["courses"]


# The SLO site's own course search lists every course it holds a page for. A browser's copy of the page keeps ten of
# them, since the page's script cuts the list into pages of ten, so the list is read from the page as it is served.
MTSAC_SITE_LINK = re.compile(r"""<a\b[^>]*href=["'][^"']*/slo/index\.html\?course=([^"'#]+)[^>]*>(.*?)</a>""", re.I | re.S)
MTSAC_COURSE_LINE = re.compile(r"^[ \t]*Course Number:[ \t]*(\S[^\n]*?)[ \t]*$", re.M)


def mtsac_site_courses(page_html: str) -> dict[str, str | None]:
    """{each course code the SLO site's own search links, as the site spells it: the title it prints beside it}."""
    out: dict[str, str | None] = {}
    for code, text in MTSAC_SITE_LINK.findall(page_html or ""):
        code = " ".join(html.unescape(urllib.parse.unquote(code)).split())
        title = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", text)).split())
        if code:
            out.setdefault(code, title.removesuffix("(%s)" % code).strip() or None)
    return dict(sorted(out.items()))


def mtsac_site_list(reader, whole: bool) -> dict:
    """The site's own course list, asked for once before the pages: robots first, the read's delay, one request. whole
    files the list (a trial); else what changed since the filed one. A refusal (robots, 401, 403, 429, a challenge)
    says so under refused, and the read stops there. A list that cannot be read for another reason says why; the pages
    are read all the same."""
    out = {"url": MTSAC_PAGE, "status": None, "listed": 0}
    robots = reader._robots_for(MTSAC_PAGE)
    if robots == census.ROBOTS_CHALLENGED or not census.robots_allows(robots, MTSAC_PAGE):
        return {**out, "refused": True, "why": "robots.txt answered a challenge" if robots == census.ROBOTS_CHALLENGED
                else "robots.txt disallows the page"}
    time.sleep(reader.delay)
    try:
        resp = reader.request.get(MTSAC_PAGE, timeout=60000)
        out["status"] = resp.status
        waf = census.challenge_header(resp.headers)
        if waf or resp.status in REFUSALS:
            return {**out, "refused": True, "why": waf or "the page answered HTTP %s" % resp.status}
        courses = mtsac_site_courses(resp.text()) if resp.ok else {}
    except Exception as exc:
        return {**out, "why": str(exc).splitlines()[0][:160]}
    if not courses:
        return {**out, "why": "the page listed no course"}
    if whole:
        return {**out, "listed": len(courses), "courses": courses}
    filed = mtsac_filed_site()
    return {**out, "listed": len(courses), "added": sorted(set(courses) - set(filed)),
            "gone": sorted(set(filed) - set(courses))}


def mtsac_page(row: dict, text: str) -> dict:
    """A row of an SLO page with the course number the page prints (course_printed) and, where the row files no
    outcome, the reason. The site answers 200 with its empty page for a course it holds no outcomes for, so such a row
    is a course read with none, never an unread one; a page that did not load says that instead (FIRE 102, read
    52521928043). A row from any other host comes back as it was, and so does one handed over without its text."""
    if not (row.get("report") or "").startswith(MTSAC_PAGE):
        return row
    if row.get("status") != 200:
        return {**row, "why_none": "the page did not load: it answered %s (%s)" % (
            "HTTP %s" % row["status"] if row.get("status") else "nothing", row.get("access") or "no access recorded")}
    if not text:
        return row
    printed = MTSAC_COURSE_LINE.search(text)
    row = {**row, "course_printed": printed.group(1) if printed else None}
    if printed and _mtsac_key(printed.group(1)) != _mtsac_key(row.get("site_code") or row.get("code")):
        # The wrong document is a hard stop: the row keeps what the page printed and loads nothing.
        return {**row, "why_none": "the page prints the course %s, not the one asked for" % printed.group(1)}
    if row.get("outcomes"):
        row.pop("why_none", None)
        return row
    if printed:
        return {**row, "why_none": "the SLO page names the course and prints no outcome"}
    why = "the SLO site answered with its empty page: its results block names no course and prints no outcome"
    if "site_code" in row:
        why += ("; the site's own course list holds it as %s" % row["site_code"] if row["site_code"]
                else "; the site's own course list does not hold this course")
    return {**row, "why_none": why}


def mtsac_recall(path: str = MTSAC_RECALL, out_dir: str = OUT_DIR) -> dict:
    """The self-recall count: each filed trial page a person read by eye, its outcomes
    and objectives counted, against what parse_page reads from the same filed page.
    The file names the trial and, per course code, {"slo": n, "objective": n, "by": who}."""
    if not os.path.exists(path):
        return {"pages": 0, "right": 0, "wrong": [], "ok": False, "why": "no hand-read pages filed yet"}
    want = json.load(open(path))
    folder = os.path.join(out_dir, "trial_%s" % want["trial"])
    right, wrong = 0, []
    for code, eye in sorted(want["pages"].items()):
        stem = re.sub(r"[^A-Za-z0-9]+", "_", code)
        html, txt = os.path.join(folder, stem + ".html.gz"), os.path.join(folder, stem + ".txt")
        if not (os.path.exists(html) and os.path.exists(txt)):
            # A hand count for a page the trial never filed counts as wrong, so the gate's
            # message names it rather than stopping on a missing file (COBIx on #3537).
            wrong.append((code, {"slo": eye["slo"], "objective": eye["objective"]}, "page not filed"))
            continue
        got = parse_page(gzip.open(html, "rt").read(), open(txt).read(), "other")
        seen = {"slo": len(got.get("outcomes") or []), "objective": len(got.get("objectives") or [])}
        if seen == {"slo": eye["slo"], "objective": eye["objective"]}:
            right += 1
        else:
            wrong.append((code, {"slo": eye["slo"], "objective": eye["objective"]}, seen))
    pages = len(want["pages"])
    ok = pages >= MTSAC_RECALL_PAGES and right >= MTSAC_RECALL_SHARE * pages
    return {"pages": pages, "right": right, "wrong": wrong, "ok": ok,
            "why": None if ok else "%d of %d hand-read pages parse right; a full read needs %d%% of at least %d"
            % (right, pages, int(MTSAC_RECALL_SHARE * 100), MTSAC_RECALL_PAGES)}


def route_index(slug: str, route: dict) -> dict:
    """The course index for a college whose course outline route a person recorded in kb/cor_routes.json with a code
    template (audit fix 2(b), S763): each course its loaded records name, its outline at the template filled with the
    code. Filed under the route's host folder. Santa Rosa's index also lists the Active-program courses no loaded record
    names ("listed"; kb/_course_outcomes_srweb.py)."""
    index = {}
    codes = index_mod.record_codes([slug])[slug]
    ours = srweb.on_host(route["url"])
    named = srweb.titles(HERE) if ours else {}
    for code in codes:
        entry = {"title": named.get(srweb.key(code)) if ours else None, "course_id": None,
                 "reports": [routes_mod.course_url(route["url"], code)]}
        alternates = routes_mod.course_url_alternates(route["url"], code)
        if alternates:
            entry["alt_reports"] = alternates
        index[code] = [entry]
    out = {"url": route["url"].split("{")[0], "host": route["folder"], index_mod.DECIMAL_MARK: True, "index": index}
    if ours:
        out["listed"], out["listed_left"] = srweb.listed_courses(codes, lambda c: routes_mod.course_url(route["url"], c), HERE)
    return out


# Each index built from the records below keys them with record_codes' decimals and carries DECIMAL_MARK, so
# wanted_courses keys the records the same way (S853's second reader: without the mark a decimal course fell out of
# the read and out of not_read).
def catalog_index(slug: str) -> dict:
    """The course index for a college whose catalog addresses each course page by its
    code: eLumen, the Coast district's outlines, Mt. San Antonio's SLO pages, or a route a person
    recorded in kb/cor_routes.json."""
    if slug == MTSAC_SLUG:
        return mtsac_index()
    cap = json.load(open(os.path.join(HERE, "program_requirements_college", slug, "capture.json")))
    host = urllib.parse.urlparse(cap.get("catalog_url") or "").netloc
    if host == "catalog.cccd.edu":
        return cccd_index(slug)
    route = routes_mod.templates().get(cap.get("college") or "")
    if route and not (host.endswith("elumenapp.com") and cap.get("elumen")):
        return route_index(slug, route)
    return elumen_index(slug)


def page_system(url: str) -> str:
    """The system a course page belongs to, for the parser: the census's outline
    systems, the catalog host that serves outlines itself, or a recorded route's system."""
    netloc = urllib.parse.urlparse(url or "").netloc
    return (cor.system_of(url) or CATALOG_COURSE_HOSTS.get(netloc)
            or next((r["system"] for r in routes_mod.templates().values() if r["host"] == netloc.lower() and r["system"]),
                    None)
            or "other")


# A course's honors or lab version, by its title. Saddleback's search gives a common course number and its honors or
# lab version one subject and number (index run 44886092872: COMM 1000 holds Introduction to Public Speaking and its
# Honors version, ANTH 1001 the course and its lab; 12 codes), so the read cannot tell which outline is the course's.
VARIANT_TITLE = re.compile(r"\b(honors|lab(oratory)?)\b", re.I)


def variant_mix(entries: list[dict]) -> bool:
    """Whether one code's index entries are two courses, one titled as an honors or lab version and one not: such a
    code is left unread rather than guessed. Retitled versions of one course (Crafton Hills' ART 120) are not."""
    with_reports = [e for e in entries if e.get("reports")]
    if len({e.get("course_id") for e in with_reports}) < 2:
        return False
    kinds = {bool(VARIANT_TITLE.search(e.get("title") or "")) for e in with_reports}
    return kinds == {True, False}


def folded_pair(entries: list[dict], suffixes: set[str]) -> bool:
    """Whether one code stands for two courses that norm_code folded together: the records print two codes under it
    (record_code_suffixes) and the index holds two courses with reports under it. Rio Hondo's records name HOND 045 and
    HOND 045-1, the index's HOND 045 holds courses 7012 and 7013, and no honors or lab word tells them apart (S691's
    second reader), so the read would file one course's outline for both. Such a code is left unread."""
    ids = {e.get("course_id") for e in entries if e.get("reports")}
    return len(ids) >= 2 and len(suffixes) >= 2


# A host holding several colleges' outlines under one course code, one row per college: Peralta's four colleges on
# lan.curriqunet.com (index 45025388165: 376 of 2,201 codes hold two to four colleges' rows, never two of one
# college). Each college reads the row whose proposal type its pattern names, so a shared code is read once per
# college; the page's own college field, never the code or this pattern, decides whose row the load files (S703).
SHARED_CODE_HOSTS = {"lan.curriqunet.com": {"laney": r"^Laney\b", "merritt": r"^MC\b",
                                            "college_of_alameda": r"^COA\b", "berkeley_city": r"^BCC\b"}}


def shared_code_rows(index: dict, by_code: dict[str, list[str]], pats: dict[str, str]) -> list[dict]:
    """On a SHARED_CODE_HOSTS host: one course per index row whose proposal type names a college whose records name
    the code, that college alone in named_by and as row_college. A row no pattern names is not read."""
    out = []
    for code in sorted(by_code):
        for e in index["index"].get(code) or []:
            if not e.get("reports"):
                continue
            for slug in by_code[code]:
                if re.search(pats.get(slug) or r"(?!)", e.get("proposal_type") or ""):
                    out.append({"code": code, "title": e.get("title"), "course_id": e.get("course_id"),
                                "report": e["reports"][0], "named_by": [slug], "row_college": slug})
    return out


def shared_code_unread(index: dict, slugs: list[str]) -> list[dict]:
    """On a SHARED_CODE_HOSTS host: each (college, code) its records name whose code the index holds, with a report,
    only under other colleges' rows, so the read takes no page for it (index 45025388165: 21 of Peralta's four
    colleges' codes). Empty on any other host."""
    pats = SHARED_CODE_HOSTS.get(urllib.parse.urlparse(index.get("url") or "").netloc.lower())
    if not pats:
        return []
    out = []
    for slug, codes in index_mod.record_codes(slugs, index_mod.index_decimals(index),
                                                index_mod.index_subjects(index)).items():
        for code in sorted(set(codes)):
            entries = [e for e in index["index"].get(code) or [] if e.get("reports")]
            if entries and not any(re.search(pats.get(slug) or r"(?!)", e.get("proposal_type") or "")
                                   for e in entries):
                out.append({"college": slug, "code": code,
                            "why": "the index holds this code only under another college's rows"})
    return out


def page_stem(row: dict) -> str:
    """A trial's file name for a page: its code, and on a shared-code host its course id too, since one code there
    is two to four colleges' pages."""
    stem = re.sub(r"[^A-Za-z0-9]+", "_", row["code"])
    return "%s_%s" % (stem, row["course_id"]) if row.get("row_college") else stem


def _read_key(row: dict) -> tuple:
    """A course's key across reads of one host: its code, its outline id and, on a shared-code host, its college."""
    return (row.get("code"), str(row.get("course_id") or ""), row.get("row_college") or "")


# A district host that gives each college its own page for a course (/coastline/courses/..., /orange-coast/courses/...).
# A common course number is the same code at every college, so one college's page never stands in for another's: Orange
# Coast's read 51263988881 holds 29 common numbers, and Coastline's 14 counted as read by it and were never asked for at
# Coastline's own address, six of them on an Active program with neither SLOs nor objectives (S881).
COLLEGE_PAGE_HOSTS = {"catalog.cccd.edu"}


def page_slugs(url: str, slugs) -> set:
    """The colleges a filed slice must have been read for to count for `slugs`: these on a COLLEGE_PAGE_HOSTS host,
    whose folder holds several colleges' own pages; empty (any slice counts) on every other host."""
    return set(slugs) if urllib.parse.urlparse(url or "").netloc.lower() in COLLEGE_PAGE_HOSTS else set()


def _others_slice(d: dict, only) -> bool:
    return bool(only) and not (set(only) & set(str(d.get("slugs") or "").split(",")))


def filed_with_outcomes(host_dir: str, objectives_count: bool = False, void=(), only=()) -> dict:
    """_read_key -> the run that read it, for every course a complete filed slice under host_dir (never a trial, never a
    run queue.json's never_load names) printed SLOs for; on an objectives-only host, objectives. A slice not filed
    complete counts for nothing, so a read that stopped is asked again whole. Each row counts as the load settles it: a
    list that holds only headings or the page's own words is no outcome, and its course is asked again (S880: 232 of
    Lake Tahoe's, whose filed lists are the course's approvals).

    An outline can print its SLOs in groups. A group with no title belongs to every college that names the course, so
    its row is held as a list's is (Irvine Valley's report 198: 866 of 877 courses are held, 18 were counted). A group
    with a title is one college's (the San Diego district prints City, Mesa and Miramar apart), so it is held under
    _read_key + (title,), and new_only() asks for the titles of the colleges the read is for (S880: the queue counted 0
    held at all three and offered no reread, and a new-only read would have asked for every outline).

    `only` (page_slugs) leaves out a slice read for other colleges alone."""
    out: dict[tuple, str] = {}
    moves, move_only = filed_code_moves(host_dir), filed_code_move_only(host_dir)
    for path in sorted(glob.glob(os.path.join(host_dir, "read_*_p*of*.json"))):
        d = json.load(open(path))
        if not d.get("complete") or str(d.get("run")) in void or _others_slice(d, only):
            continue
        slos_read = "slo" in (d.get("collects") or ["slo"])
        for row in d.get("rows") or []:
            row = settle_lists(row, slos_read) if row.get("status") == 200 else {}
            printed = [g.get("group") for g in row.get("groups") or [] if g.get("outcomes")]
            held = [(g,) for g in printed if g]
            if row.get("outcomes") or (objectives_count and row.get("objectives")) or None in printed or "" in printed:
                held.append(())
            for title in held:
                out.setdefault(_read_key(row) + title, str(d.get("run")))
                if row.get("code") in moves and move_only.get(row["code"], str(row.get("course_id"))) == str(row.get("course_id")):
                    # Held under both spellings: an index filed before the move still asks by the filed one.
                    out.setdefault(_read_key(dict(row, code=moves[row["code"]])) + title, str(d.get("run")))
    return out


def filed_code_move_only(host_dir: str) -> dict[str, str]:
    """{cut code: the one outline id a plan moves it for}, for a plan entry that names only_course_id: a cut code two
    courses share (Chabot's FT 1 is football, outline 7150, and a Fire Technology course, 8924; S866n). The loader's
    moved() keeps the same rule."""
    return {p["old_code"]: str(p["only_course_id"])
            for path in sorted(glob.glob(os.path.join(host_dir, "code_rekey_plan_*.json")))
            for p in json.load(open(path)).get("plan") or [] if "only_course_id" in p}


def filed_code_moves(host_dir: str) -> dict[str, str]:
    """{code as a filed read spells it: the code its live rows carry now}, from host_dir's code_rekey_plan_*.json (the
    plans kb/_course_outcomes_load.py's code_moves() posts by). A filed read keeps the code it was read under, so
    without this a new-only reread of a fresh index asks again for every course whose live rows a plan moved: City
    College of San Francisco's F SC and P SC courses, filed as SC 106 before the index kept a two-part subject whole
    (#5341). filed_with_outcomes() holds such a course under both codes."""
    out: dict[str, str] = {}
    for path in sorted(glob.glob(os.path.join(host_dir, "code_rekey_plan_*.json"))):
        for p in json.load(open(path)).get("plan") or []:
            if out.setdefault(p["old_code"], p["new_code"]) != p["new_code"]:
                raise SystemExit("%s: two code plans move %s to different codes" % (host_dir, p["old_code"]))
    return out


# kb/_laccd_elumen_read.py files a tenant's guest read under kb/course_outcomes/elumen_<tenant>.
GUEST_FOLDER = "elumen_"


def guest_loaded_only(out_root: str, host: str) -> str | None:
    """The eLumen guest folder that holds a college's filed SLOs when no read is filed under the catalog host's own
    folder, else None. A new-only catalog reread counts the SLOs filed under the host's folder alone, so at such a
    college it would find none held and ask for every record course (S854: De Anza 1,346 pages against a gap of 60,
    Bakersfield 1,365 against 11). The read stops and says so (S855); its reread is a full guest read of the tenant."""
    guest = os.path.join(out_root, GUEST_FOLDER + host)
    if glob.glob(os.path.join(out_root, host, "read_*_p*of*.json")) or not glob.glob(os.path.join(guest, "read_*_p*of*.json")):
        return None
    return guest


def held_outcomes(out_root: str, folder: str, url: str, slugs: list[str], void=()) -> dict:
    """filed_with_outcomes for every folder that holds a filed read of this host for these colleges: the host's own
    folder, and an outside reader's drop of the same host (kb/course_outcomes/grok_<slug>). Santa Rosa's 1,128 outlines
    of December 10 are filed under grok_santa_rosa_junior, so a new-only reread that looked in the host's own folder
    alone would have asked the portal for all of them again (S880)."""
    netloc = urllib.parse.urlparse(url or "").netloc.lower()
    objectives_count = netloc in OBJECTIVES_ONLY_HOSTS
    have = filed_with_outcomes(os.path.join(out_root, folder), objectives_count, void, page_slugs(url, slugs))
    for slug in slugs:
        drop = os.path.join(out_root, "grok_" + slug)
        first = next(iter(sorted(glob.glob(os.path.join(drop, "read_*_p*of*.json")))), None)
        if first and urllib.parse.urlparse(json.load(open(first)).get("host") or "").netloc.lower() == netloc:
            for k, run in filed_with_outcomes(drop, objectives_count, void).items():
                have.setdefault(k, run)
    return have


SETTLED_DAYS = 30   # an opened page that printed nothing is not asked again by the same parser for this long


def opened_with_nothing(host_dir: str, fingerprint: str, now: datetime | None = None, void=(), only=()) -> dict:
    """_read_key -> (run, date) for every course whose NEWEST complete filed read under host_dir answered HTTP 200 or
    404, was parsed by today's parser (the slice's parser_fingerprint is `fingerprint`) and is no older than
    SETTLED_DAYS. new_only() leaves such a course out of a reread when no filed read holds SLOs for it: the page was
    opened, this parser read it, and it printed no outcome for the college, or the address holds no page
    (hunt-courses-reread-repeats-loaded-read: San Diego City's 282 outlines that print none for City, Orange Coast's
    36 codes that answer 404, Los Medanos's 42 empty pages and 115 of Foothill's were asked again by every reread).
    Nothing leaves for good: a parser change makes another fingerprint, a failed or timed-out page is another status,
    and after SETTLED_DAYS the course is asked again (Sam, 2026-12-02: no college leaves the hunt). Only a read that
    collected SLOs counts (`collects`, read as the loader reads it: a read that names none collected them), so an
    objectives-only read neither settles a page nor hides the SLO read before it (COBIx on #5947). `only` (page_slugs)
    leaves out a slice read for other colleges alone."""
    now = now or datetime.now(timezone.utc)
    newest: dict[tuple, tuple] = {}
    for path in sorted(glob.glob(os.path.join(host_dir, "read_*_p*of*.json"))):
        d = json.load(open(path))
        if not d.get("complete") or str(d.get("run")) in void or _others_slice(d, only):
            continue
        if "slo" not in (d.get("collects") or ["slo"]):
            continue                                    # a read that collected no SLOs says nothing about a page's SLOs
        at = d.get("at") or ""
        for row in d.get("rows") or []:
            k = _read_key(row)
            if k not in newest or at >= newest[k][0]:
                newest[k] = (at, str(d.get("run")), d.get("parser_fingerprint"), row.get("status"))
    out = {}
    for k, (at, run, fp, status) in newest.items():
        try:
            age = (now - datetime.strptime(at, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)).days
        except ValueError:
            continue                                    # an undated read settles nothing
        if status in (200, 404) and fp and fp == fingerprint and 0 <= age <= SETTLED_DAYS:
            out[k] = (run, at[:10])
    return out


@functools.lru_cache(maxsize=1)
def _loader():
    """The loader (kb/_course_outcomes_load.py), loaded once a run."""
    return _load("course_outcomes_load", "_course_outcomes_load.py")


@functools.lru_cache(maxsize=1)
def _posted_kinds() -> dict:
    """{(college, course key): the kinds the load receipts posted for it}, read once a run."""
    kinds: dict[tuple, set] = {}
    for college, key, kind in _loader().posted_on_receipts()[0]:
        kinds.setdefault((college, key), set()).add(kind)
    return kinds


def both_loaded(slugs: list[str]) -> set:
    """{(slug, course key)} of every course whose SLOs and objectives both stand on load receipts, whatever page they came
    from. new_only() leaves such a course out: a read of it could add nothing (S881). Fresno City's came from its class
    syllabi, so its outline host held no filed read, and a new-only reread asked for all 1,157 outlines where 230 courses
    lack a kind. A load rolled back later still counts here, as in the loader's own posted_on_receipts(). A statewide
    substitute stands on no load receipt, so it never counts."""
    out = set()
    for slug in slugs:
        try:
            name = _loader().college_of(slug)
        except SystemExit:
            continue                                    # no record names the college, so no load posted for it
        out |= {(slug, key) for (college, key), kinds in _posted_kinds().items()
                if college == name and {"slo", "objective"} <= kinds}
    return out


def asked_for(course: dict) -> list[str]:
    """The colleges a read asks for a course on behalf of: those whose records name it, or the one whose Active programs
    list it in the State's file alone (state_listed)."""
    return course.get("named_by") or ([course["college_slug"]] if course.get("college_from_file") and course.get("college_slug") else [])


def new_only(courses: list[dict], have: dict, opened: dict | None = None, loaded=()) -> tuple[list[dict], dict]:
    """(the wanted courses no filed read holds SLOs for, the count line the read's head carries). The reread of a loaded
    college asks only for these (hunt-courses-reread-repeats-loaded-read; #4365: City College of San Francisco's
    reread asked for 1,422 loaded pages to find 2 new courses). A course a read answered with no SLOs is asked again,
    except one in `opened` (opened_with_nothing): its newest read is recent, by today's parser, and found no outcome
    or no page, so the same read again would find the same. Those are counted and named on the count line.
    On a district's outlines a course is held once the group of every asked college that names it printed SLOs
    (college_groups, by the outline's own host), so an outline that prints Mesa's alone is still asked for City.
    A course in `loaded` (both_loaded) for every college that names it is left out too, and counted apart."""
    slugs = sorted({s for c in courses for s in asked_for(c)})
    groups = {h: college_groups(h, slugs) for h in {host_slug(c.get("report") or "") for c in courses}}

    def is_held(c: dict) -> bool:
        titles = [t for s, t in groups[host_slug(c.get("report") or "")].items() if s in asked_for(c)]
        # A course only the State's file names can stand there without its space: COMM98 is the outline read as COMM 98.
        spaced = re.sub(r"^([A-Z]+)(?=\d)", r"\1 ", c.get("code") or "") if c.get("college_from_file") else c.get("code")
        return any(k in have or bool(titles) and all(k + (t,) in have for t in titles)
                   for k in {_read_key(c), _read_key({**c, "code": spaced})})
    def is_loaded(c: dict) -> bool:
        key = _course_key.fold(_course_key.raw_key(c.get("code")) or "")
        return bool(loaded and asked_for(c)) and all((s, key) in loaded for s in asked_for(c))
    lacking = [c for c in courses if not is_held(c)]
    not_held = [c for c in lacking if not is_loaded(c)]
    left = [c for c in not_held if _read_key(c) not in (opened or {})]
    count = {"wanted_all": len(courses), "already_read": len(courses) - len(lacking), "asked": len(left),
             "why": "a complete filed read already holds SLOs for the courses not asked again"}
    if loaded:
        count.update(already_loaded=len(lacking) - len(not_held),
                     loaded_why="its SLOs and its objectives are both loaded already, from another page")
    if opened is not None:
        aside = [c for c in not_held if _read_key(c) in opened]
        runs: dict[str, int] = {}
        for c in aside:
            runs[opened[_read_key(c)][0]] = runs.get(opened[_read_key(c)][0], 0) + 1
        count.update(opened_with_nothing=len(aside), opened_runs=dict(sorted(runs.items())),
                     opened_codes=sorted(c.get("code") or "" for c in aside),
                     opened_why="its newest read, by this parser and no older than %d days, opened the page and found "
                                "no outcome for the college, or no page (HTTP 404); asked again after a parser change "
                                "or %d days" % (SETTLED_DAYS, SETTLED_DAYS))
    return left, count


def college_groups(host: str, slugs: list[str]) -> dict[str, str]:
    """{slug: the title its SLO group carries on this host's outlines}, or {} where an outline prints one list for every
    college: the loader's own table (kb/_course_outcomes_load.py GROUPS), which names the college a group loads for."""
    return _load("course_outcomes_load", "_course_outcomes_load.py").group_titles(host, slugs)


def wanted_courses(index: dict, slugs: list[str]) -> list[dict]:
    """Each course the loaded records name that has an outline report, once, with the
    colleges (by slug) whose records name it; on a shared-code host, once per college (shared_code_rows). A route whose
    index holds its own list of courses (Mt. San Antonio's, mtsac_courses) is asked for that list."""
    if index.get("courses") is not None:
        return [dict(c) for c in index["courses"]]
    by_code: dict[str, list[str]] = {}
    dec = index_mod.index_decimals(index)  # an index filed before S853 holds folded keys: key its records the same
    for slug, codes in index_mod.record_codes(slugs, dec, index_mod.index_subjects(index)).items():
        # A record's code under the index's key: on Sierra's host AAD 28 reads AAD 0028 (index_key, S791), once a slug.
        for c in sorted({index_mod.index_key(x, index.get("index") or {}, index.get("url")) for x in codes}):
            by_code.setdefault(c, []).append(slug)
    pats = SHARED_CODE_HOSTS.get(urllib.parse.urlparse(index.get("url") or "").netloc.lower())
    if pats:
        return shared_code_rows(index, by_code, pats)
    suffixes = index_mod.record_code_suffixes(slugs, dec, index_mod.index_subjects(index))
    out = []
    for code in sorted(by_code):
        entries = index["index"].get(code) or []
        reports = [r for e in entries for r in e.get("reports") or []]
        if reports and (variant_mix(entries) or folded_pair(entries, suffixes.get(code) or set())):
            continue  # named in the read's not_read by folded_unread, with the reason
        if reports:
            out.append({"code": code, "title": entries[0].get("title"), "course_id": entries[0].get("course_id"),
                        "report": reports[0], "named_by": sorted(by_code[code]),
                        **{k: entries[0][k] for k in ("list_term", "file_code", outline_colleges.KEY) if entries[0].get(k)},
                        **({"alt_reports": entries[0]["alt_reports"]} if entries[0].get("alt_reports") else {})})
    # The Active-program courses no loaded record names, where the college's index lists them (Santa Rosa, S880), or where
    # the index holds an outline of theirs: on 2027-01-01, 133 courses with neither SLOs nor objectives at 19 colleges stood
    # in a filed index, and no read had asked for them (S881).
    out += [dict(c) for c in index.get("listed") or state_listed(index, slugs)[0]]
    # Then the courses whose only current outline is a row the index passes over (kb/_course_outline_index.py passed_over).
    # Such an outline leaves the shorter code it also stood under: Palomar's NURS 117-MS was asked for as NURS 117 too.
    more = [(c, [s for s in asked_for(c) if s in slugs]) for c in (index.get("passed_over") or {}).get("courses") or []]
    more = [{**c, "named_by": names if c.get("named_by") else []} for c, names in more if names]
    theirs = {c["report"] for c in more}
    out = [c for c in out if c.get("report") not in theirs]
    got = {srweb.state.key(c["code"]) for c in out}
    return out + [c for c in more if srweb.state.key(c["code"]) not in got]


def state_listed(index: dict, slugs: list[str]) -> tuple[list[dict], list[dict]]:
    """(the Active-program courses only the State's file names and this index holds an outline for, the ones left with their
    reason; kb/state_courses.py listed_in). A code two courses share in the index is left to folded_unread's rule. Empty on
    a shared-code host, where an index row stands for one college, and for an index with a list of courses of its own."""
    if SHARED_CODE_HOSTS.get(urllib.parse.urlparse(index.get("url") or "").netloc.lower()) or index.get("courses") is not None \
            or index.get("listed") is not None:
        return [], []
    held = {code: entries for code, entries in (index.get("index") or {}).items() if not variant_mix(entries or [])}
    return srweb.state.listed_in(held, slugs, index_mod.record_codes(slugs, index_mod.index_decimals(index), index_mod.index_subjects(index)),
                                 public_reports.why_held)


def folded_unread(index: dict, slugs: list[str]) -> list[dict]:
    """Each (college, code) wanted_courses leaves unread because the index holds two courses under the one code
    (variant_mix or folded_pair), with the courses it holds: the read's not_read names them, so the skip is counted
    and printed. Victor Valley's read 50213577983 left 17 such codes unread (AUTO 79 holds AUTO 79, 79.1, 79.2 and
    79.3, since norm_code drops the decimal) and its not_read was empty (S852). Empty on a shared-code host, where
    shared_code_unread names the codes."""
    if SHARED_CODE_HOSTS.get(urllib.parse.urlparse(index.get("url") or "").netloc.lower()):
        return []
    dec = index_mod.index_decimals(index)
    suffixes = index_mod.record_code_suffixes(slugs, dec, index_mod.index_subjects(index))
    out = []
    for slug, codes in index_mod.record_codes(slugs, dec, index_mod.index_subjects(index)).items():
        for code in sorted({index_mod.index_key(x, index.get("index") or {}, index.get("url")) for x in codes}):
            entries = [e for e in (index.get("index") or {}).get(code) or [] if e.get("reports")]
            if not entries:
                continue
            why = ("the index holds a course and its honors or lab version under this code" if variant_mix(entries)
                   else "the records print two codes the index holds as one, with two courses under it"
                   if folded_pair(entries, suffixes.get(code) or set()) else None)
            if why:
                out.append({"college": slug, "code": code, "why": why,
                            "courses": [{"course_id": e.get("course_id"), "title": e.get("title")} for e in entries]})
    return out


def not_public_unread(index: dict, slugs: list[str]) -> list[dict]:
    """Each (college, code) its records name whose outline has no report the host marks public (S881): never asked for,
    and named in the read's not_read with the reason, so the course is counted as waiting and never dropped in silence.
    On a shared-code host only the college's own rows count."""
    pats = SHARED_CODE_HOSTS.get(urllib.parse.urlparse(index.get("url") or "").netloc.lower())
    held = index.get("index") or {}
    out = []
    for slug, codes in index_mod.record_codes(slugs, index_mod.index_decimals(index),
                                              index_mod.index_subjects(index)).items():
        for code in sorted({index_mod.index_key(x, held, index.get("url")) for x in codes}):
            entries = [e for e in held.get(code) or []
                       if not pats or re.search(pats.get(slug) or r"(?!)", e.get("proposal_type") or "")]
            why = public_reports.why_held(entries)
            if why:
                out.append({"college": slug, "code": code, "why": why})
    return out


def other_college_unread(index: dict, slugs: list[str]) -> list[dict]:
    """Each (college, code) its records name whose code the host's list holds only under another college's name, so the
    read takes no page for it (outline_colleges.own, S881): named in the read's not_read, never dropped in silence."""
    others = index.get("other_colleges") or {}
    return [{"college": slug, "code": code, "why": "the list holds this code only under %s" % " and ".join(others[code])}
            for slug, codes in (index_mod.record_codes(slugs, index_mod.index_decimals(index), index_mod.index_subjects(index)).items()
                                if others else ())
            for code in sorted({index_mod.index_key(x, others, index.get("url")) for x in codes} & set(others))]


# An eLumen course page prints its outcomes inside the accordion its heading opens, in
# the college's own template (trials 38505894485 and 38506174617, all 24 pages):
#   Modesto:  Learning Outcomes > a field label "SLO:" > a numbered list (<ol><li>)
#   Cabrillo: Learning Outcomes > a lead-in label "Upon successful completion of this
#             course, students should be prepared to:" > a table, one outcome a row,
#             each row numbered in its own text ("1. Analyze ...")
# The text reader takes neither heading as an SLO heading, and on Cabrillo it read the
# accordion's next "Toggle" as an outcome.
EL_SLO_HEAD = re.compile(r"^(?:(?:student|course) )?(?:learning )?outcomes?:?$|^slos?:?$", re.I)
EL_HEAD_TAGS = {"h2", "h3", "h4", "h5", "h6", "strong", "b", "dt", "label"}


def elumen_outcomes_from_html(page_html: str) -> dict | None:
    """The SLO block of an eLumen catalog course page: the first heading or field label
    that names the outcomes, and within the box that holds it (the accordion) the
    lead-in label, then each item of the first list, or else each row of the first
    table, as printed with its number removed. None when the page names no outcomes or
    its box holds none."""
    tree = _Tree()
    tree.feed(page_html or "")
    heads = list(tree.root.find(lambda n: n.tag in EL_HEAD_TAGS and EL_SLO_HEAD.match(_ws(n.text()))))
    if not heads:
        return None
    head = heads[0]
    box = head.parent
    items = []
    lists = list(box.find(lambda n: n.tag in ("ol", "ul")))
    if lists:
        items = [_ws(li.text(skip=("ol", "ul"))) for li in lists[0].kids
                 if not isinstance(li, str) and li.tag == "li"]
    else:
        tables = list(box.find(lambda n: n.tag == "table"))
        if tables:
            items = [_ws(tr.text()) for tr in tables[0].find(lambda n: n.tag == "tr")]
    items = [x for x in (MARKER.sub("", i, count=1).strip() for i in items) if x]
    if not items:
        return None
    lead = [_ws(n.text()) for n in box.find(lambda n: n.tag in ("h5", "h6", "p") and n is not head)
            if not EL_SLO_HEAD.match(_ws(n.text())) and LEAD.match(_ws(n.text()))]
    return {"shape": "list" if len(items) > 1 else "paragraph",
            "heading": _ws(head.text()).rstrip(":").strip(), "lead": lead[0] if lead else None,
            "outcomes": items, "maps_to": None, "parsed_from": "html"}


# Lake Tahoe Community College's course page prints its approvals (each general education area or C-ID descriptor and
# its status) in lists of their own, before the outcomes and in the same box, and elumen_outcomes_from_html takes the
# box's first list: read 42346413202 filed approvals as the outcomes of 232 of 435 courses (ANT 101: "Area 4: Social
# Science", "Approved"; its page prints five outcomes). On 30 of those pages, read again on 2026-12-29, the outcomes
# are the first list after their heading. The rule runs on the parsed row (settle_row and reparse), never inside the
# base parse, so no other tenant's fingerprint moves: no filed page of the 14 others holds an earlier list there.
LIST_AFTER_HEADING_TENANTS = {"ltcc.elumenapp.com"}


def elumen_tenant(report: str | None) -> str:
    """The tenant an eLumen course page belongs to, which its address names in the query (EL_COURSE); every tenant's
    pages stand on one host. Empty for any other page."""
    return (urllib.parse.parse_qs(urllib.parse.urlparse(report or "").query).get("tenant") or [""])[0].lower()


def list_after_heading(page_html: str) -> list[str] | None:
    """The items of the first list after the outcomes heading, inside the box that holds it, each without its number.
    Empty when every list of the box stands before the heading; None when the page names no outcomes or the box holds
    no list."""
    tree = _Tree()
    tree.feed(page_html or "")
    head = next(tree.root.find(lambda n: n.tag in EL_HEAD_TAGS and EL_SLO_HEAD.match(_ws(n.text()))), None)
    box = list(head.parent.find(lambda n: n is head or n.tag in ("ol", "ul"))) if head else []
    if len(box) < 2:
        return None
    after = box[next(i for i, n in enumerate(box) if n is head) + 1:]
    items = [_ws(li.text(skip=("ol", "ul"))) for li in after[0].kids
             if not isinstance(li, str) and li.tag == "li"] if after else []
    return [x for x in (MARKER.sub("", i, count=1).strip() for i in items) if x]


def host_list_after_heading(row: dict, page_html: str) -> dict:
    """The row with the outcomes its tenant's page prints after their heading, shape and fingerprint taken again; a row
    of any other page, or of one with no list to choose from, as it was."""
    if elumen_tenant(row.get("report")) not in LIST_AFTER_HEADING_TENANTS or row.get("status") != 200:
        return row
    items = list_after_heading(page_html)
    if items is None or items == row.get("outcomes"):
        return row
    new = {**row, "outcomes": items, "shape": "list" if len(items) > 1 else ("paragraph" if items else "none"),
           "maps_to": None, "fingerprint": fingerprint(items) if items else None}
    return new if items else {**new, "heading": None, "lead": None}


LIST_AFTER_HEADING_PARTS = ("elumen_tenant", "list_after_heading", "host_list_after_heading")


# College of the Siskiyous prints each part of its course page in a card with its own heading. On some pages the
# Requisites card, which stands above the course's own lists, prints the requisite course's Objectives and Outcomes in
# bold: elumen_outcomes_from_html took that heading for the course's, found no list beside it and filed ADJ 2524 as
# printing none though it prints six, and the text reader filed ENGL C1000's objectives as ADJ 2524's own (read
# 52526256633, 2026-12-29). On those pages each list is read from the card that names it, and what the Requisites card
# holds is never the course's. The rule runs on the parsed row, as Lake Tahoe's does, so no other tenant's fingerprint
# moves; objectives that run on into the outcomes elsewhere stay with settle_lists (heading_rule).
OWN_CARDS_TENANTS = {"siskiyous.elumenapp.com"}
EL_REQUISITES = re.compile(r"^(?:(?:pre|co)-?)?requisites?(?: and advisor(?:y|ies))?:?$", re.I)
EL_OBJ_HEAD = re.compile(r"^(?:(?:course|student|specific|learning) )*objectives?:?$", re.I)


def _within(node, box) -> bool:
    while node is not None and node is not box:
        node = node.parent
    return node is not None


def requisites_card(tree):
    """The Requisites card where it prints a course's Objectives or Outcomes of its own, else None."""
    heads = [(n, _ws(n.text())) for n in tree.root.find(lambda n: n.tag in EL_HEAD_TAGS)]
    card = next((n.parent for n, t in heads if EL_REQUISITES.match(t)), None)
    lists = any(_within(n, card) for n, t in heads if EL_SLO_HEAD.match(t) or EL_OBJ_HEAD.match(t))
    return card if card is not None and lists else None


def own_card(tree, names) -> tuple[str | None, list[str]]:
    """The heading and the items of the first card that `names` names, outside the Requisites card: each list item,
    or each paragraph where the card prints no list. A heading over several cards (Learning Outcomes, over Course
    Objectives: and SLO:) names none of them. (None, []) where the page prints none."""
    heads = [(n, _ws(n.text())) for n in tree.root.find(lambda n: n.tag in EL_HEAD_TAGS)]
    asked = requisites_card(tree)
    named = [n for n, t in heads if EL_SLO_HEAD.match(t) or EL_OBJ_HEAD.match(t)]
    for head in [n for n, t in heads if names.match(t)]:
        card = head.parent
        if _within(head, asked) or any(n is not head and _within(n, card) for n in named):
            continue
        parts = list(card.find(lambda n: n.tag == "li")) or list(card.find(lambda n: n.tag == "p"))
        items = [MARKER.sub("", _ws(n.text(skip=("ol", "ul"))), count=1).strip() for n in parts]
        if any(items):
            return _ws(head.text()).rstrip(":").strip(), [x for x in items if x]
    return None, []


def host_own_cards(row: dict, page_html: str) -> dict:
    """The row with the outcomes and objectives its tenant's page prints in their own cards, shapes and fingerprints
    taken again, where the Requisites card prints another course's; a row of any other page, or of one whose HTML
    could not be read, as it was. own_cards names each line of the base parse the course's own lists do not hold."""
    if elumen_tenant(row.get("report")) not in OWN_CARDS_TENANTS or row.get("status") != 200 or not page_html:
        return row
    tree = _Tree()
    tree.feed(page_html)
    if requisites_card(tree) is None:
        return row
    slo_head, slos = own_card(tree, EL_SLO_HEAD)
    obj_head, objectives = own_card(tree, EL_OBJ_HEAD)
    kept = set(slos) | set(objectives)
    left_out = [x for x in (row.get("outcomes") or []) + (row.get("objectives") or []) if x not in kept]
    return {**row, "own_cards": {"left_out": left_out}, "outcomes": slos, "shape": "list" if len(slos) > 1 else ("paragraph" if slos else "none"),
            "heading": slo_head, "lead": None, "maps_to": None, "fingerprint": fingerprint(slos) if slos else None,
            "objectives": objectives, "objectives_heading": obj_head, "objectives_lead": None,
            "objectives_fingerprint": fingerprint(objectives) if objectives else None}


OWN_CARDS_PARTS = ("elumen_tenant", "_within", "requisites_card", "own_card", "host_own_cards")


# The Coast district's outline of record prints its SLOs as a heading followed by the
# list, then Course Objectives (trial 38508460207: <h3>Course Level Student Learning
# Outcome(s)</h3><ol><li>...). The text reader does not take that heading.
CCCD_SLO_HEAD = re.compile(r"^course level student learning outcomes?(?:\(s\))?:?$", re.I)
# A sub-heading a CourseLeaf outline prints as the list's first item. Golden West prints "Course outcomes:" there
# (S665: 3 live SLO rows had filed it as outcome 1), so it is the lead, never an outcome.
CCCD_SUBHEAD = re.compile(r"^course (?:learning )?outcomes?:$", re.I)


def cccd_outcomes_from_html(page_html: str) -> dict | None:
    """The list that follows the outline's Course Level Student Learning Outcome(s)
    heading, before the next heading; each item as printed. None when the page has
    no such heading or no list under it."""
    tree = _Tree()
    tree.feed(page_html or "")
    for head in tree.root.find(lambda n: n.tag in ("h2", "h3", "h4") and CCCD_SLO_HEAD.match(_ws(n.text()))):
        sibs = [k for k in head.parent.kids if not isinstance(k, str)]
        for k in sibs[sibs.index(head) + 1:]:
            if k.tag in ("h2", "h3", "h4"):
                break
            if k.tag in ("ol", "ul"):
                items = [MARKER.sub("", _ws(li.text(skip=("ol", "ul"))), count=1).strip()
                         for li in k.kids if not isinstance(li, str) and li.tag == "li"]
                items = [x for x in items if x]
                lead = items.pop(0) if items and CCCD_SUBHEAD.match(items[0]) else None
                if items:
                    return {"shape": "list" if len(items) > 1 else "paragraph",
                            "heading": _ws(head.text()), "lead": lead, "outcomes": items,
                            "maps_to": None, "parsed_from": "html"}
        return None
    return None


# Mt. San Antonio's SLO page prints the course it was asked for after an anchor, <a id="slo_course_results">: Course
# Name, Course Number, then "Outcomes:" and a list, each item an SLO as printed. Its text also carries the site's
# course listing under the page's own "Student Learning Outcomes" title, which the text reader filed as 19 SLOs on
# every page of trial 44687943107 (S689). A page whose block is empty prints no SLOs for that course (6 of those 12).
MTSAC_RESULTS = "slo_course_results"


def mtsac_outcomes_from_html(page_html: str) -> dict | None:
    """The list under Outcomes: in Mt. San Antonio's course results block; an empty result when the block prints
    none, so the text reader never reads the course listing; None when the page has no such block."""
    if MTSAC_RESULTS not in (page_html or ""):
        return None
    tree = _Tree()
    tree.feed(page_html)
    anchor = next(iter(tree.root.find(lambda n: n.tag == "a" and n.attrs.get("id") == MTSAC_RESULTS)), None)
    if anchor is None:
        return None
    sibs = anchor.parent.kids
    items, seen_head = [], False
    for k in sibs[sibs.index(anchor) + 1:]:
        if isinstance(k, str):
            continue
        if k.tag == "div":
            break
        if k.tag == "strong" and _ws(k.text()).rstrip(":").lower() == "outcomes":
            seen_head = True
        elif seen_head and k.tag in ("ul", "ol"):
            items = [_ws(li.text(skip=("ol", "ul"))) for li in k.kids if not isinstance(li, str) and li.tag == "li"]
            break
    items = [x for x in items if x]
    return {"shape": "list" if len(items) > 1 else ("paragraph" if items else "none"),
            "heading": "Outcomes" if items else None, "lead": None, "outcomes": items, "maps_to": None,
            "parsed_from": "html"}


def parse_page(page_html: str, text: str, system: str | None = None, report: str | None = None) -> dict:
    """The outcomes a page prints (_parse_outcomes) and, beside them, its course objectives (Sam, 2026-11-02)."""
    return {**_parse_outcomes(page_html, text, system, report), **objectives_block(page_html, text, report)}


def _parse_outcomes(page_html: str, text: str, system: str | None = None, report: str | None = None) -> dict:
    """The outcomes a page prints: each college's group (SDCCD's All Fields report), else
    the SLO area of an integrated outline (RCCD), else an eLumen course page's block,
    else the text reader. Mt. San Antonio's course results block comes first wherever it prints,
    and a Mt. San Antonio SLO page whose HTML holds no block files none: its text is the site's course
    listing, never a course's SLOs (full read 44695707506, S689)."""
    got = mtsac_outcomes_from_html(page_html)
    if got is None and (report or "").startswith(MTSAC_SLO.split("?")[0]):
        got = {"shape": "none", "heading": None, "lead": None, "outcomes": [], "maps_to": None,
               "parsed_from": "html", "why_none": "no course results block in the page's HTML"}
    if got is not None:
        return {**got, "fingerprint": fingerprint(got["outcomes"]) if got["outcomes"] else None}
    if system in ("elumen", "courseleaf"):
        own = elumen_outcomes_from_html if system == "elumen" else cccd_outcomes_from_html
        got = own(page_html) or outcomes_of(text)
        return {**got, "fingerprint": fingerprint(got["outcomes"]) if got["outcomes"] else None}
    groups = groups_from_html(page_html)
    if groups is not None:
        found = [g for g in groups if g["outcomes"]]
        return {"shape": "groups" if found else "none", "heading": "Student Learning Outcomes", "lead": None,
                "outcomes": [], "maps_to": None, "groups": groups, "parsed_from": "html",
                "fingerprint": None}
    got = outcomes_from_html(page_html) or outcomes_of(text)
    return {**got, "fingerprint": fingerprint(got["outcomes"]) if got["outcomes"] else None}


# The Reader keeps 400,000 characters of a page's HTML. Mt. San Antonio's SLO page prints its course results block
# past 671,000 (trial 44687943107), so full read 44695707506 parsed the text instead and filed the site's course
# listing on every page (S689). A page cut at that length is parsed from the browser's whole HTML. The number is the
# Reader's own, imported (COBIx on #3586, point 3).
READER_HTML_CAP = cor.census.HTML_CAP


def page_html_of(reader, page: dict) -> str:
    """The page's HTML as the parser reads it: the Reader's copy, or the browser's whole page where that copy was
    cut at READER_HTML_CAP."""
    html_ = page.get("html") or ""
    if len(html_) >= READER_HTML_CAP:
        try:
            return reader.page.content() or html_
        except Exception:
            return html_
    return html_


# The page's whole text as load_full reads it stops at this many characters (FULL_BODY_JS). A row says whether its
# page reached either limit, so a trial shows whether it parsed what the full read will see (S690).
TEXT_CAP = 80000

# Outline hosts whose report pages name people (curriculum staff, originators), where a read files parsed outcomes
# only: the course, each outcome and objective as parsed, and the report's address; never the page's text or HTML, in
# a trial or a full read (d-ccsf-outline-trial-no-staff-names-s689). City College of San Francisco's report 28 names
# its curriculum staff (second reader on #3586, S689).
# Saddleback's and Irvine Valley's host and Rio Hondo's (S691) are read the same way from their first trial: a
# curriQunet report can name its originator, and no page from either has been filed to show otherwise.
# Peralta's lan.curriqunet.com prints an Originator line on every Outcome Outline page (shape trial 45026998155's
# five pages, S703; d-lan-outcomes-only-host-s703), so it is read the same way.
# Madera's Course Outline Report names its authors in its first lines (trial 52115204957, S880).
OUTCOMES_ONLY_HOSTS = {"ccsf.curricunet.com", "saddleback.curriqunet.com", "riohondo.curriqunet.com",
                       "lan.curriqunet.com", "madera.curriqunet.com"}
# The fields a row filed from such a host keeps. Each is the index's, the load's status, or a parsed field; the
# page's title and any text the parser did not take as an outcome or objective stay out.
OUTCOMES_ONLY_KEYS = (
    "code", "title", "course_id", "report", "named_by", "status", "final_url", "access", "chars", "text_cut",
    "html_chars", "html_cut", "offered_at", "shape", "heading", "lead", "outcomes", "maps_to", "groups",
    "parsed_from", "why_none", "fingerprint", "objectives", "objectives_heading", "objectives_lead",
    "objectives_fingerprint", "section_heads",
    # A shared-code host's row: the college whose proposal type the index row carries, and the college its page
    # prints (the one the load files it for; S703).
    "row_college", "college_printed")
# And the State's own for a course its file alone names (state_listed): the college it loads for, and its control number.
# keep_college() puts them back on the filed row, apart from file_row, whose source every parser fingerprint holds (S881).
STATE_KEYS = ("college", "college_slug", "college_from_file", "control_number")
# The page files a trial keeps elsewhere, for a person to read the parser against: never from such a host.
PAGE_FILE_ENDS = (".txt", ".html.gz", ".html")


def outcomes_only(url: str) -> bool:
    """Whether a read of this report or host files parsed outcomes only."""
    return urllib.parse.urlparse(url or "").netloc.lower() in OUTCOMES_ONLY_HOSTS


def section_heads(text: str) -> list[str]:
    """The section headings a page prints, in order, as the parser's own patterns name them: the heading words alone
    (the outcomes' STOP list, the objectives heading, the SLO heading), never a line's other words. A person reads
    the parse of an outcomes-only page against these: which sections the page prints, and where each block ended."""
    out = []
    for line in (text or "").split("\n"):
        s = line.strip()
        if not s:
            continue
        if OBJ_TITLE.match(s):
            out.append(s.rstrip(":").strip().upper())
            continue
        m = SLO_TITLE.match(s)
        if m:
            out.append(HEAD_NUMBER.sub("", m.group(0)).strip().upper())
            continue
        m = STOP.match(s)
        if m:
            out.append(m.group(1).strip().upper())
    return out


def file_row(row: dict) -> dict:
    """The row as a read files it: whole for most hosts, cut to OUTCOMES_ONLY_KEYS for an outcomes-only host."""
    if not outcomes_only(row.get("report") or ""):
        return row
    return {k: row[k] for k in OUTCOMES_ONLY_KEYS if k in row}


def read_one(reader, course: dict) -> dict:
    page = cor.load_full(reader, course["report"])
    body = page.get("body") or ""
    html_ = page.get("html") or ""
    parsed_html = page_html_of(reader, page)
    got = parse_page(parsed_html, body, page_system(course["report"]), course["report"])
    # html_chars is what the parser read; html_cut is true only when that is the Reader's copy cut at its cap (the
    # browser's whole page could not be read in its place). CCSF's report 28 pages run past 400,000 characters of
    # HTML around 5,000 to 15,000 of text (trial 44738175152), so the whole page stands in on every one.
    row = {**course, "status": page.get("status"), "final_url": page.get("final_url"),
           "access": cor.access_of(page), "title_printed": (page.get("title") or "")[:160],
           "chars": len(body), "text_cut": len(body) >= TEXT_CAP, "html_chars": len(parsed_html),
           "html_cut": len(html_) >= READER_HTML_CAP and len(parsed_html) <= len(html_),
           "offered_at": offered_at(body), **got}
    # A page parsed from the Reader's cut copy (the browser's whole page could not be read) that finds nothing says
    # so: "none" means the page prints no outcomes, which a cut copy cannot show (COBIx on #3586, point 1). The load
    # posts only list and paragraph rows, so it lists this one among its skips.
    if row["html_cut"] and not row.get("outcomes") and not row.get("groups"):
        row.update(shape="cut", fingerprint=None,
                   why_none="the page's HTML reached the Reader's cap and the whole page could not be read")
    if outcomes_only(course["report"]):
        row["section_heads"] = section_heads(body)
    return file_row(row)


def file_trial_page(reader, out_dir: str, course: dict) -> list[str]:
    """A trial's copy of the page it read, for a person to read the parser against: its whole text and HTML, except
    from an outcomes-only host, whose trial files the parsed row alone. Returns the files written."""
    if outcomes_only(course.get("report") or ""):
        return []
    stem = page_stem(course)
    txt, html_gz = os.path.join(out_dir, stem + ".txt"), os.path.join(out_dir, stem + ".html.gz")
    # A page still navigating (Victor Valley's ENGL 101 had no outline and moved on; run 50197345200) destroys the
    # context the copy reads: wait for the load once and try again, and if it still fails, file no copy, say so and
    # let the trial go on. The copy is for a person to read the parser against; the parsed row is already filed.
    body = html = None
    for attempt in (1, 2):
        try:
            body, html = reader.page.evaluate(FULL_BODY_JS) or "", reader.page.content()
            break
        except Exception as e:  # playwright's Error: "Execution context was destroyed", a closed page
            if attempt == 2:
                print("   skip the page copy for %s: %s" % (stem, str(e).splitlines()[0][:160]), flush=True)
                return []
            try:
                reader.page.wait_for_load_state("load", timeout=15000)
            except Exception:
                pass
    with open(txt, "w") as f:
        f.write(body)
    with gzip.open(html_gz, "wt") as f:
        f.write(html)
    return [txt, html_gz]


def strip_page_files(root: str = OUT_DIR) -> list[str]:
    """Each page file in a read folder whose read names an outcomes-only host, removed before the workflow keeps or
    commits the folder; the paths removed. The guard behind file_trial_page, run by course-outcomes-read.yml."""
    gone = []
    for folder, _dirs, files in os.walk(root):
        hosts = set()
        for f in files:
            if not (f.endswith(".json") and (f == "read.json" or f.startswith("read_"))):
                continue
            try:
                d = json.load(open(os.path.join(folder, f)))
            except (OSError, ValueError):
                continue
            hosts.add(d.get("host") or "")
            hosts.update(r.get("report") or "" for r in d.get("rows") or [])
        if not any(outcomes_only(h) for h in hosts):
            continue
        for f in sorted(files):
            if f.endswith(PAGE_FILE_ENDS):
                os.remove(os.path.join(folder, f))
                gone.append(os.path.join(folder, f))
    return gone


# An outcomes-only host's self-recall count. Its trial files no pages, so the counts come from a reading of each page
# that does not go through the parser: a person reads the page's SLO section as printed (slo_excerpt, which the trial
# prints to its job log and never files) and records each count, where it came from and when. The gate compares them
# with the trial's own rows, which read_one filed through the same Reader copy and caps as a full read
# (p-reader-cap-hides-mtsac-results-s689), and refuses a trial filed by another parser than the current one, a row
# that did not answer 200, a trial that parsed outcomes on fewer than half its pages, and a count with no source
# (second reader on #3601, S690).
CCSF_RECALL = os.path.join(HERE, "course_outcomes", "ccsf_recall.json")
RIO_HONDO_RECALL = os.path.join(HERE, "course_outcomes", "rio_hondo_recall.json")
SADDLEBACK_RECALL = os.path.join(HERE, "course_outcomes", "saddleback_recall.json")
IRVINE_VALLEY_RECALL = os.path.join(HERE, "course_outcomes", "irvine_valley_recall.json")
# A host's recall file, or, where one host holds two colleges' outlines, each college's own file by its slug. Irvine
# Valley's outlines sit on Saddleback's host, printed by another report (198, Official Course Outline of Record, where
# Saddleback's is 201), so each college's count opens a read for that college alone (S697).
# Peralta's four colleges read lan.curriqunet.com as one set, the page's own college deciding each row (S703).
PERALTA_RECALL = os.path.join(HERE, "course_outcomes", "peralta_recall.json")
# Gavilan's outlines are PDFs (PDF_HOSTS), each page's text filed beside its trial and counted by eye (S777).
GAVILAN_RECALL = os.path.join(HERE, "course_outcomes", "gavilan_recall.json")
# Citrus College's CourseLeaf outlines print Course Objectives and no SLOs (S778), and Citrus SLOs are on hold (Sam,
# 2026-12-07, 8:20 AM PT, relayed by COBIx on #4307): its count opens an objectives load.
CITRUS_RECALL = os.path.join(HERE, "course_outcomes", "citrus_recall.json")
# Madera's outline names its author, so its trial files no page and its twelve were counted by eye (S880).
MADERA_RECALL = os.path.join(HERE, "course_outcomes", "madera_recall.json")
RECALL_BY_HOST = {"ccsf.curricunet.com": CCSF_RECALL, "riohondo.curriqunet.com": RIO_HONDO_RECALL,
                  "saddleback.curriqunet.com": {"saddleback": SADDLEBACK_RECALL,
                                                "irvine_valley": IRVINE_VALLEY_RECALL},
                  "lan.curriqunet.com": PERALTA_RECALL, "www.gavilan.edu": GAVILAN_RECALL,
                  "catalog.citruscollege.edu": CITRUS_RECALL, "madera.curriqunet.com": MADERA_RECALL}
# An objectives-only host: its outline prints objectives and no SLOs, so a trial of it is judged by the pages it parsed
# objectives on, where every other host's is judged by its pages with outcomes (S782). The counts, the 12-page floor
# and the 90% share stay as they are.
OBJECTIVES_ONLY_HOSTS = {"catalog.citruscollege.edu"}


def recall_path(host: str, slugs: str | None = None) -> str | None:
    """The recall file a read of these colleges at this host is gated by: the host's one file, or on a shared host the
    file recorded for exactly these slugs; None when none is recorded."""
    got = RECALL_BY_HOST.get((host or "").lower())
    return got.get(slugs or "") if isinstance(got, dict) else got


def recall_files() -> list[tuple[str, str]]:
    """Every (host, recall file) RECALL_BY_HOST records, a shared host once per college."""
    return [(h, p) for h, v in RECALL_BY_HOST.items() for p in (v.values() if isinstance(v, dict) else [v])]


def recall_for(host: str, slugs: str, index: dict | None = None) -> dict:
    """The self-recall gate for a full read at an outcomes-only host: rows_recall on the file recorded for the host
    and these colleges, refused when no file is recorded or the file's slugs name another college than the read's.
    Saddleback's host holds Irvine Valley's outlines too, printed by another report, so Saddleback's count never opens
    a read for Irvine Valley, nor Irvine Valley's for Saddleback. index: the index the read would take; it must keep
    the same client and report as the index the counted trial read, since a .run's slugs alone do not bind the pages
    to the college (Saddleback's index with slugs=irvine_valley would read report 201 pages as Irvine Valley's;
    second reader on #3642)."""
    recall = recall_path(host, slugs)
    if not recall:
        return {"ok": False, "why": "the host has no recall file recorded for %s" % slugs}
    want = json.load(open(recall)) if os.path.exists(recall) else {}
    if want.get("slugs") and want["slugs"] != slugs:
        return {"ok": False, "why": "the host's recall file counts %s, and this read is for %s" % (want["slugs"], slugs)}
    if index is not None:
        why = index_binding_problem(index, want.get("trial"))
        if why:
            return {"ok": False, "why": why}
    return rows_recall(recall, host=(host or "").lower())


def index_binding_problem(index: dict, trial: str | None, out_dir: str = OUT_DIR) -> str | None:
    """Why a read's index differs from the one the counted trial read: its client filter or its report (the title
    pattern and the checked ids). None when they agree."""
    path = os.path.join(out_dir, "trial_%s" % trial, "read.json")
    if not trial or not os.path.exists(path):
        return "the counted trial %s is not filed, so the read's index cannot be checked against it" % trial
    named = json.load(open(path)).get("index") or ""
    counted_path = os.path.join(os.path.dirname(HERE), named)
    if not named.startswith("kb/course_outline_index/") or not os.path.exists(counted_path):
        return "the counted trial %s names index %r, which is not committed" % (trial, named)
    counted = json.load(open(counted_path))
    for key in ("client", "report_title", "report_ids"):
        if index.get(key) != counted.get(key):
            return ("this read's index keeps %s %r, and the counted trial %s read an index that keeps %r (%s)"
                    % (key, index.get(key), trial, counted.get(key), named))
    return None
# The SLO section of a report 28 page, cut by its two printed headings alone, never by the parser's patterns.
EXCERPT_FROM, EXCERPT_TO, EXCERPT_LINES = "STUDENT LEARNING OUTCOMES", "CONTENTS", 60
# Each outcomes-only host's two printed headings around its SLO section, as a person read them off the host's own
# first trial (its filed section_heads). A host not listed here logs no excerpt until its pair is recorded (S691).
EXCERPT_BY_HOST = {"ccsf.curricunet.com": (EXCERPT_FROM, EXCERPT_TO),
                   # Rio Hondo's Outline w/SLO (358, 359): trial 44884579875's log, 12 of 12 pages (S691).
                   "riohondo.curriqunet.com": ("IX. Student Learning Outcome", "X. Texts/Instructional Materials:"),
                   # Saddleback's Course Outline (201): its SLOs end where its next Course Content heading starts (a
                   # trailing * marks a heading matched by its opening words; trial 44889396093, S691).
                   "saddleback.curriqunet.com": ("Student Learning Outcomes", "Course Content*"),
                   # Irvine Valley's Official Course Outline of Record (198) on the same host: its STUDENT LEARNING
                   # OUTCOMES section ends at its Required Texts heading (trial 44910471774's section_heads, 12 of 12
                   # pages; S697).
                   "saddleback.curriqunet.com/198": ("Student Learning Outcomes", "Required Texts*"),
                   # Peralta's Outcome Outline (416): its SLO section ends where the CB data elements start (shape
                   # trial 45026998155, 5 of 5 pages; the Originator line sits far above it, S703).
                   "lan.curriqunet.com": ("STUDENT LEARNING OUTCOMES:", "CB 0*")}
# The same for a host whose pages print objectives, so the count by eye covers both kinds the gate compares.
OBJECTIVES_EXCERPT_BY_HOST = {
    "riohondo.curriqunet.com": ("V. Course Objectives", ("VI. Methods of Instruction:", "VI. Methods of Instruction")),
    "saddleback.curriqunet.com": ("Course Content - Learning Objectives", "Student Learning Outcomes"),
    # Irvine Valley's report 198: Learning Objectives, then its Content section (trial 44910471774, 12 of 12; S697).
    "saddleback.curriqunet.com/198": ("Learning Objectives", "Content*"),
    # Peralta's report 416: the Exit Skills field, then Course Content (shape trial 45026998155, 5 of 5; S703).
    "lan.curriqunet.com": ("Student Performance Objectives (Exit Skills):", "Course Content:")}
# A key whose sections run longer than EXCERPT_LINES: report 198 prints each SLO as its own entry with its
# institutional outcome map under it, and up to 20 objectives a page, a few lines each (trial 44910471774; S697).
EXCERPT_LINES_BY_KEY = {"saddleback.curriqunet.com/198": 200, "lan.curriqunet.com": 120}
# Where one host prints two colleges' outlines through different reports, the report its host-keyed pairs were read
# from. A page from another report there is keyed "<host>/<reportId>" and logs the probe until its own pair is
# recorded under that key: Saddleback's pairs are its Course Outline's (201), never Irvine Valley's report (S697).
EXCERPT_REPORT = {"saddleback.curriqunet.com": "201"}


def excerpt_key(report_url: str) -> str:
    """The key a page's heading pairs are recorded under: "<host>/<reportId>" where that key is recorded, or where
    the host's own pairs belong to another report (EXCERPT_REPORT); else the host."""
    p = urllib.parse.urlparse(report_url or "")
    host = p.netloc.lower()
    rid = (urllib.parse.parse_qs(p.query).get("reportId") or [""])[0]
    own = "%s/%s" % (host, rid)
    if own in EXCERPT_BY_HOST or own in OBJECTIVES_EXCERPT_BY_HOST:
        return own
    if host in EXCERPT_REPORT and rid != EXCERPT_REPORT[host]:
        return own
    return host


def slo_excerpt(text: str, host: str = "ccsf.curricunet.com") -> list[str] | None:
    """The lines a page prints between its SLO heading and the heading after it (the host's pair in EXCERPT_BY_HOST;
    City College of San Francisco's STUDENT LEARNING OUTCOMES and CONTENTS), as printed; None when the host has no
    pair, either heading is missing or the section runs past EXCERPT_LINES, so nothing past the section is shown. A
    person counts the outcomes in it by eye, apart from the parser."""
    return _excerpt(text, excerpt_pairs(host), EXCERPT_LINES_BY_KEY.get((host or "").lower(), EXCERPT_LINES))


def objectives_excerpt(text: str, host: str) -> list[str] | None:
    """The page's objectives section between the host's recorded headings (OBJECTIVES_EXCERPT_BY_HOST), as printed;
    None when the host has none recorded or the page prints neither heading."""
    return _excerpt(text, excerpt_pairs(host, OBJECTIVES_EXCERPT_BY_HOST),
                    EXCERPT_LINES_BY_KEY.get((host or "").lower(), EXCERPT_LINES))


def _excerpt(text: str, pairs: list, limit: int = EXCERPT_LINES) -> list[str] | None:
    lines = [ln.rstrip() for ln in (text or "").split("\n")]
    bare = [ln.strip().upper() for ln in lines]
    for first, after in pairs:
        if first not in bare:
            continue
        start = bare.index(first) + 1
        end = next((i for i in range(start, min(len(bare), start + limit + 1))
                    if any(bare[i] == a or (a.endswith("*") and bare[i].startswith(a[:-1])) for a in after)), None)
        return None if end is None else [ln for ln in lines[start:end] if ln.strip()]
    return None


def excerpt_pairs(host: str, table: dict | None = None) -> list[tuple[str, tuple[str, ...]]]:
    """The host's recorded heading pairs, each (the SLO heading, the headings that may follow it), upper case: one
    pair or a list of them in EXCERPT_BY_HOST (or the table given), the first whose heading the page prints
    deciding."""
    got = (EXCERPT_BY_HOST if table is None else table).get((host or "").lower())
    if not got:
        return []
    pairs = [got] if isinstance(got[0], str) else list(got)
    return [(a.upper(), tuple(x.upper() for x in ([b] if isinstance(b, str) else b))) for a, b in pairs]


# The words an SLO or objectives heading carries. A page from an outcomes-only host with no heading pair recorded
# prints only its lines that carry one of them, each cut at PROBE_CHARS, to the trial's log (S691).
PROBE = re.compile(r"outcome|\bslos?\b|objective", re.I)
PROBE_CHARS, PROBE_MAX = 160, 40


def probe_log(code: str, text: str) -> str:
    """The page's lines that name outcomes or objectives, and its Roman-numbered section headings (ROMAN_HEAD),
    numbered by their line in the page, and the page's line count; nothing else from the page."""
    lines = (text or "").split("\n")
    hits = [(i, ln.strip()[:PROBE_CHARS]) for i, ln in enumerate(lines, 1)
            if PROBE.search(ln) or ROMAN_HEAD.match(ln)][:PROBE_MAX]
    return "\n".join(["PROBE %s BEGIN (%d of %d lines)" % (code, len(hits), len(lines))]
                     + ["  %04d| %s" % (i, ln) for i, ln in hits] + ["PROBE %s END" % code])


def excerpt_log(code: str, excerpt: list[str] | None, host: str = "ccsf.curricunet.com") -> str:
    """The excerpt as the trial's log prints it, one numbered line each, between two markers."""
    if excerpt is None:
        pairs = excerpt_pairs(host) or [("(no heading pair recorded for this host)", ("-",))]
        return "EXCERPT %s: no section between %s within %d lines" % (
            code, " or ".join("%s and %s" % (a, "/".join(b)) for a, b in pairs), EXCERPT_LINES)
    return "\n".join(["EXCERPT %s BEGIN (%d lines)" % (code, len(excerpt))]
                     + ["  %02d| %s" % (i, ln) for i, ln in enumerate(excerpt, 1)] + ["EXCERPT %s END" % code])


# The code that turns a page into outcomes and objectives. Its fingerprint goes into every trial's head, and a
# self-recall count passes only for a trial filed by the parser that would run the full read.
PARSER_PARTS = ("_ws", "parse_page", "_parse_outcomes", "outcomes_of", "_heads_section", "outcomes_from_html",
                "groups_from_html", "elumen_outcomes_from_html", "cccd_outcomes_from_html", "mtsac_outcomes_from_html",
                "objectives_block", "objectives_of", "objectives_from_html", "_obj_ends", "page_html_of", "read_one",
                "file_row", "section_heads")
PARSER_PATTERNS = ("STOP", "SLO_TITLE", "HEAD_NUMBER", "ROMAN_HEAD", "MARKER", "LEAD", "SLO_COLUMN_HEAD", "LEAD_ENDS", "OBJ_TITLE",
                   "OBJ_LABEL", "OBJ_INLINE", "OBJ_STOP", "EL_SLO_HEAD", "CCCD_SLO_HEAD", "CCCD_SUBHEAD")


# The parse parts a SECTION_HOSTS page alone reaches: they join that host's fingerprint and no other's, so a change to
# them stales no other host's recall gate (d-lan-parse-parts-in-lan-fingerprint-only-s703).
SECTION_PARTS = ("section_host", "_block_texts", "_section_items", "sections_from_html", "printed_college",
                 "apply_sections", "read_courses")
SECTION_PATTERNS = ("SLO_TITLE", "MARKER", "SECTION_OBJ")


# Course outlines as PDFs, listed on one public page (S777; Sam's go of 2026-12-07 4:54 AM PT, "go at citrus and
# gavilan"). Gavilan College's index links each outline at docs/cor/<SUBJ>/<SUBJ>_<NUM>.pdf (college page read
# 47830799676: ACCT_103 and ENGL_1A answered 200). pypdf's text prints a page header line ("6/15/2026 2"), the
# headings in capitals with a colon, and each numbered item wrapped across lines. The SLOs print under "STUDENT
# LEARNING OUTCOMES:"; the objectives under "COURSE OBJECTIVES:" (ACCT 103, a numbered list that runs on under
# "COURSE OBJECTIVES(CONTINUED):") or, unit by unit, under "STUDENT PERFORMANCE OBJECTIVES:" (ENGL 1A, each unit's
# objectives a paragraph after its CONTENT). These parts join the fingerprint of a PDF_HOSTS host alone, so no other
# host's self-recall gate moves (d-lan-parse-parts-in-lan-fingerprint-only-s703).
PDF_HOSTS = {"www.gavilan.edu", "www.cos.edu"}
# Cuyamaca's and San Mateo's outline PDFs read the same way, and their own parsers (OUTLINE_READERS, S791) file the row.
PDF_HOSTS |= {"www.cuyamaca.edu", "collegeofsanmateo.edu", "www.collegeofsanmateo.edu"}
# Napa Valley College's committee PDFs (S841; index 50453950194, 483 of 494 wanted courses): trial 50454430312 read
# all 12 as HTML and parsed nothing, because the host was not here. pdf_parse is tried first; a host parser follows
# only if its trial shows the generic one misses.
PDF_HOSTS |= {"www.napavalley.edu"}
# El Camino College's outline PDFs (S880): kb/_course_outcomes_elcamino.py reads the list, the outline and the gate.
elcamino = index_mod.elcamino
PDF_HOSTS |= {elcamino.HOST}
# Grossmont College's outlines are Word files (S881): kb/_course_outcomes_word.py reads the file and its two lists.
word = _load("course_outcomes_word", "_course_outcomes_word.py")
PDF_PAGE_HEAD = re.compile(r"^\s*\d{1,2}/\d{1,2}/\d{4}\s+\d{1,3}\s*$")
PDF_CONTINUED = re.compile(r"^\s*[A-Z][A-Z /&-]+\(CONTINUED\)\s*:?\s*$")
PDF_HEAD = re.compile(r"^\s*([A-Z][A-Z /&'()-]{2,60}[A-Z)])\s*:\s*(.*)$")
PDF_HOURS = re.compile(r"^\s*\d+(?:\.\d+)?\s+HOURS?\s*$", re.I)
# The content table's heading, printed with commas and no colon ("CONTENT, STUDENT PERFORMANCE OBJECTIVES, OUT-OF-CLASS
# ASSIGNMENTS"), so PDF_HEAD never matched it and the section before it ran on through the whole table (the second
# reader on #4307: BOT 100, DM 107, POLS 1 in trial 47837112086; JLE 144's last SLO 14,761 characters in full read
# 47839879771). It ends the section before it, as any heading does.
PDF_CONTENT_HEAD = re.compile(r"^\s*CONTENT,\s*STUDENT PERFORMANCE OBJECTIVES\b")
# The list-end cut (PDF_TABLE_CUT, PDF_TRAILER_CUT, pdf_items_cut) lives in kb/_course_outcomes_pdf_cut.py, so the
# loader imports it without pulling this reader (and its tree walk) into the daily build (S779).
_pdf_cut = _load("course_outcomes_pdf_cut", "_course_outcomes_pdf_cut.py")
PDF_TABLE_CUT, PDF_TRAILER_CUT, pdf_items_cut = _pdf_cut.PDF_TABLE_CUT, _pdf_cut.PDF_TRAILER_CUT, _pdf_cut.pdf_items_cut
# The rules for a line that is only a section heading or the page's own word, which is never an outcome or an objective,
# live in kb/_course_outcomes_headings.py for the same reason (S880). They run last, on the parsed row, so no parser
# fingerprint moves.
_headings = _load("course_outcomes_headings", "_course_outcomes_headings.py")
heading_only, settle_lists, SETTLE_KEYS = _headings.heading_only, _headings.settle_lists, _headings.RECORD_KEYS
PDF_ITEM = re.compile(r"^\s*(\d{1,2})[.)]\s+(?=\S)")
PDF_SLO = "STUDENT LEARNING OUTCOMES"
PDF_OBJ = "COURSE OBJECTIVES"
PDF_SPO = "STUDENT PERFORMANCE OBJECTIVES"
# Gavilan's common-course-numbered outlines print one numbered list under one heading that names both kinds: "STUDENT
# LEARNING OUTCOMES/OBJECTIVES:" (ENGL C1000) or "STUDENT LEARNING OUTCOMES/COURSE OBJECTIVES:" (ECON C2002), as
# college page read 51791261072 printed them (2026-12-25, S878n). Full read 47839879771 parsed nothing from the eleven
# such outlines, since the heading is neither PDF_SLO nor PDF_OBJ. The list files as the SLOs and again as the
# objectives, the objectives marked objectives_same_as_slos, as a San Mateo outline whose objectives repeat its SLOs
# is. ECON C2002 prints the common list, a line "Part 2", then the college's own list numbered from 1 again: the
# divider line is dropped and the items keep their order. Read only where no plain SLO heading printed.
PDF_SLO_OBJ = re.compile(r"^STUDENT LEARNING OUTCOMES\s*/\s*(COURSE )?OBJECTIVES$")
PDF_PART_LINE = re.compile(r"^\s*Part\s+\d{1,2}\s*$")
# A unit's objectives printed inline in the content table, in mixed case: "Student Performance Objectives:",
# "Performance Objectives:", "Student Performance Objectives (SPO):" or a bare "Objectives:" mid-line (ART 10A, BOT 100,
# POLS 1, ENVS 1). One item per unit, as the caps SPO heading gives; read only when neither caps heading printed any.
PDF_SPO_INLINE = re.compile(r"(?:\b(?:Student\s+)?Performance\s+)?\bObjectives(?:\s*\(SPO\))?\s*:\s*")
PDF_SPO_STOP = re.compile(r"^\s*(?:\d+(?:\.\d+)?\s+Hours?\b|Content\s*:|Homework\s*:|Out[- ]of[- ]class|"
                          r"(?:Lab(?:oratory)?\s+)?Assignments?\s*:|(?-i:[A-Z][A-Z ,/&'()-]{6,}[A-Z):]\s*$))", re.I)


def pdf_host(report: str | None) -> bool:
    return urllib.parse.urlparse(report or "").netloc.lower() in PDF_HOSTS


def pdf_sections(pages: list[str]) -> list[tuple[str, list[str]]]:
    """(heading, body lines) in page order: a page header line and a CONTINUED heading are dropped, so a section
    that runs onto the next page stays one section; an "N HOURS" line ends the section before it."""
    out: list[tuple[str, list[str]]] = []
    for page in pages or []:
        for line in (page or "").split("\n"):
            if PDF_PAGE_HEAD.match(line) or PDF_CONTINUED.match(line):
                continue
            if PDF_HOURS.match(line):
                out.append(("HOURS", []))
                continue
            if PDF_CONTENT_HEAD.match(line):
                out.append(("CONTENT", []))
                continue
            m = PDF_HEAD.match(line)
            if m:
                out.append((re.sub(r"\s+", " ", m.group(1)).strip(), [m.group(2)] if m.group(2).strip() else []))
            elif out and line.strip():
                out[-1][1].append(line.strip())
    return out


def _pdf_join(a: str, b: str) -> str:
    # A word broken at a hyphen at the line's end keeps the hyphen and no space (Double-declining-balance).
    return a + b if a.endswith("-") and a[-2:-1].isalpha() else a + " " + b


def pdf_items(lines: list[str]) -> tuple[str | None, list[str]]:
    """(lead, items) from a section's lines: each numbered item with its wrapped lines joined; the lines before the
    first item are the lead. A section with no numbered item is one paragraph."""
    lead, items = [], []
    for line in lines:
        m = PDF_ITEM.match(line)
        if m:
            items.append(line[m.end():].strip())
        elif items:
            items[-1] = _pdf_join(items[-1], line.strip())
        else:
            lead.append(line.strip())
    if not items:
        text = ""
        for line in lead:
            text = _pdf_join(text, line) if text else line
        lead_line = text if LEAD.match(text or "") and LEAD_ENDS.search(text or "") else None
        return lead_line, ([] if lead_line or not text else [text])
    lead_text = " ".join(lead).strip() or None
    return lead_text, [_ws(x) for x in items if x.strip()]


def pdf_inline_spo(pages: list[str]) -> list[str]:
    """Each unit's inline objectives (PDF_SPO_INLINE), from the marker to the next unit, content line or caps heading."""
    out, cur = [], None
    for line in "\n".join(pages).splitlines():
        if PDF_PAGE_HEAD.match(line):
            continue
        m = PDF_SPO_INLINE.search(line)   # case-sensitive: the caps table header never matches
        if m:
            if cur is not None:
                out.append(cur)
            cur = line[m.end():]
        elif cur is not None:
            if not line.strip() or PDF_SPO_STOP.match(line):
                out.append(cur)
                cur = None
            else:
                cur = _pdf_join(cur, line)
    if cur is not None:
        out.append(cur)
    return [x for x in (_ws(y) for y in out) if len(x) > 3]


def pdf_parse(pages: list[str]) -> dict:
    """A PDF outline's SLOs and objectives, in the row fields parse_page files."""
    secs = pdf_sections(pages)
    slo = [lines for head, lines in secs if head == PDF_SLO]
    lead, outcomes = pdf_items(slo[0]) if slo else (None, [])
    obj_heading, obj_lead, objectives = None, None, []
    listed = [lines for head, lines in secs if head == PDF_OBJ]
    if listed:
        obj_heading = "Course Objectives"
        obj_lead, objectives = pdf_items([x for lines in listed for x in lines])
    else:
        units = [lines for head, lines in secs if head == PDF_SPO]
        if units:
            obj_heading = "Student Performance Objectives"
            for lines in units:
                _, got = pdf_items(lines)
                objectives += [_ws(" ".join(got))] if got else []
        if not [x for x in objectives if x]:
            objectives = pdf_inline_spo(pages)
            obj_heading = "Student Performance Objectives" if objectives else None
    outcomes = pdf_items_cut(outcomes)
    objectives = pdf_items_cut(objectives)
    slo_heading, same = ("Student Learning Outcomes" if slo else None), None
    both = [(head, lines) for head, lines in secs if PDF_SLO_OBJ.match(head)]
    if both and not slo:
        head, lines = both[0]
        slo_heading = "Student Learning Outcomes/%sObjectives" % ("Course " if PDF_SLO_OBJ.match(head).group(1) else "")
        lead, outcomes = pdf_items([x for x in lines if not PDF_PART_LINE.match(x)])
        outcomes = pdf_items_cut(outcomes)
        if outcomes and not objectives:
            objectives, obj_heading, obj_lead, same = list(outcomes), slo_heading, lead, True
    shape = "list" if len(outcomes) > 1 else ("paragraph" if outcomes else "none")
    out = {"shape": shape, "heading": slo_heading, "lead": lead,
           "outcomes": outcomes, "maps_to": None, "parsed_from": "pdf",
           "fingerprint": fingerprint(outcomes) if outcomes else None,
           "objectives": objectives, "objectives_heading": obj_heading if objectives else None,
           "objectives_lead": obj_lead if objectives else None,
           "objectives_fingerprint": fingerprint(objectives) if objectives else None}
    if same:
        out["objectives_same_as_slos"] = True
    return out


def pdf_read_one(reader, course: dict) -> dict:
    """One PDF outline read with the census's polite request (robots first, the delay) and parsed by pdf_parse. The
    row keeps the text under _text for a trial's page file; the full read drops it."""
    from _program_requirements_pilot import read_pdf
    pdf = read_pdf(reader, course["report"], {})
    pages = pdf.get("pages") or []
    text = "\n".join(pages)
    row = {**course, "status": pdf.get("status"), "final_url": course["report"], "access": pdf.get("access"),
           "title_printed": "", "chars": len(text), "text_cut": False, "html_chars": 0, "html_cut": False,
           "offered_at": None, "pdf_bytes": pdf.get("bytes"), "pdf_pages": len(pages),
           "extractor": pdf.get("extractor"), **pdf_parse(pages)}
    if pdf.get("error"):
        row["error"] = pdf["error"]
    if pdf.get("status") == 200 and not text.strip():
        row.update(shape="none", why_none="the PDF printed no text pypdf could read")
    row["_text"] = text
    return row


def pdf_read_courses(reader, todo: list[dict], rows: list[dict], after=None) -> list[dict]:
    """read_courses for a PDF_HOSTS host."""
    for n, course in enumerate(todo, 1):
        row = pdf_read_one(reader, course)
        text = row.pop("_text", "")
        rows.append(row)
        print("%4d %-10s %s %-9s %d slo %d obj" % (n, course["code"], row["status"], row["shape"],
                                                   len(row["outcomes"]), len(row["objectives"])), flush=True)
        if after:
            after(n, course, dict(row, _text=text))
    return rows


PDF_PARTS = ("pdf_host", "pdf_sections", "_pdf_join", "pdf_items_cut", "pdf_items", "pdf_inline_spo", "pdf_parse", "pdf_read_one", "pdf_read_courses")
PDF_PATTERNS = ("PDF_PAGE_HEAD", "PDF_CONTINUED", "PDF_HEAD", "PDF_CONTENT_HEAD", "PDF_TABLE_CUT", "PDF_TRAILER_CUT", "PDF_HOURS", "PDF_ITEM", "PDF_SPO_INLINE",
                "PDF_SLO_OBJ", "PDF_PART_LINE",
                "PDF_SPO_STOP", "LEAD", "LEAD_ENDS")


# A report whose course content has carried an objectives heading of its own (S881, OWN_OBJECTIVES_HEADING in
# kb/_objectives_by_system.py). The base parse takes the first objectives heading that holds lines, and on these reports
# the content stands above the objectives: Delta's AJ 30 lists "Course objectives" as a topic of its first week, so its
# read filed 17 topics and passed over the section below them. The objectives are the lines under the report's own
# words, the last time they stand above the SLO heading. They stood there once on every page that prints objectives: the
# 1,301 Saddleback and 876 Rio Hondo pages whose headings a read filed, and the 47 trial pages of the other four.
# The step runs on the parsed row with the page's text, before the host steps below and in reparse, never inside the
# base parse. It is no part of a parser fingerprint, as settle_lists is none: a list already under the report's words
# comes back as it was, so no count a recall gate holds can move, and the loader takes the same topics out of the reads
# filed before it (settle_lists).
def own_section(row: dict, text: str) -> dict:
    """The row with the objectives its report prints under its own words. Where the base parse took other lines, those
    stay on the row as a topic of the content (page_words). A page that never prints the words, one that did not answer
    200, and a row from any other report come back as they were."""
    own = own_heading(row.get("report"))
    if not own or row.get("status") != 200:
        return row
    ends = [m.start() for m in SLO_TITLE.finditer(text or "") if _heads_section(text, m)]
    lines = (text or "")[:ends[-1] if ends else None].split("\n")
    at = [i for i, x in enumerate(lines) if HEAD_NUMBER.sub("", x.strip(), count=1).rstrip(": \t") == own]
    if not at:
        return row
    got = objectives_of("\n".join(lines[at[-1]:]))
    if got["objectives_fingerprint"] == row.get("objectives_fingerprint"):
        return row
    return {**(_headings.topic_out(row) if row.get("objectives") else row), **got}


# Where a host's objectives end, when the base parser's stop list does not name that heading (S778). Citrus College's
# CourseLeaf outline (catalog.citruscollege.edu/course-outlines/{CODE}/) prints its objectives as a list under "Course
# Objectives" and goes straight on to "Major Course Content", which _obj_ends does not stop at, so trial 47858970264
# filed the content, reading, assignments and page footer as objectives (ACCT 100: 82 filed, 21 printed). The cut runs
# on the parsed row, after read_one and in reparse, never inside the base parse: these parts join this host's
# fingerprint alone, so no other host's self-recall gate moves (d-lan-parse-parts-in-lan-fingerprint-only-s703).
# Evergreen Valley's outline goes from its objectives on to "Course Lecture Content" and "Course Lab Content" (S881). A first
# read (53149211541, not kept) filed the content after them on each of its 24 outlines, 20 of which print no objective.
OBJ_END_BY_HOST = {"catalog.citruscollege.edu": re.compile(r"^major course content$", re.I),
                   "evc.curriqunet.com": re.compile(r"^course (?:lecture|lab) content:?$", re.I)}


def host_objectives_end(row: dict) -> dict:
    """The row with its objectives cut at its host's own end heading (OBJ_END_BY_HOST), the heading and every line
    after it dropped and the fingerprint taken again; a row from any other host, or one whose objectives never reach
    that heading, comes back as it was."""
    stop = OBJ_END_BY_HOST.get(urllib.parse.urlparse(row.get("report") or "").netloc.lower())
    items = row.get("objectives") or []
    if not stop:
        return row
    end = next((i for i, x in enumerate(items) if stop.match(x.strip())), None)
    if end is None:
        return row
    kept = items[:end]
    if not kept:
        return {**row, **NO_OBJECTIVES}
    return {**row, "objectives": kept, "objectives_fingerprint": fingerprint(kept)}


OBJ_END_PARTS = ("host_objectives_end",)


# The same for a host's SLOs (S788n). San Jose City College's Course Outline of Record (report 352 on
# sjcc.curriqunet.com) prints "Student Learning Outcomes:" and goes straight on to "Course Lecture Content:", which the
# base stop list does not name ("course content" and "lecture content" are there, the three words together are not), so
# trial 48524033829 filed the lecture content, lab content and everything after as outcomes (IRON 100: 41 filed, 5
# printed; PHOTO 009: 171 filed, 4 printed). Like the objectives cut, it runs on the parsed row, after read_one and in
# reparse, never inside the base parse, and joins this host's fingerprint alone.
SLO_END_BY_HOST = {"sjcc.curriqunet.com": re.compile(r"^course lecture content:?$", re.I),
                   # Evergreen Valley prints its objectives between the two. Where they stood first, the content would follow.
                   "evc.curriqunet.com": OBJ_END_BY_HOST["evc.curriqunet.com"],
                   # Fresno City's report 238 prints the outcomes last, and since 2026 a section on equity after them
                   # (trial 53005513845: ACCTG 19 6 filed, 1 printed; the other 11 pages end with the outcomes; S881).
                   "fresno.curriqunet.com": re.compile(r"^diversity,? equity,? and inclusion:?$", re.I),
                   # Victor Valley's report 270 numbers its sections ("16. Student Learning Outcomes", "17. Course
                   # Content"); the marker comes off the filed item, so "Course Content" ends the outcomes (trial
                   # 50208672883: ENGL 101 57 filed, 4 printed; PHT 040 14 filed, 2 printed; S837).
                   # An activity course prints "Course Lab/Activity Content" there instead (full read 50213577983:
                   # APE 0160 filed its lab content, assignments and methods as outcomes, 1 of 806 rows).
                   "victorvalley.curriqunet.com": re.compile(r"^course (?:lab/activity )?content:?$", re.I)}


def host_outcomes_end(row: dict) -> dict:
    """The row with its outcomes cut at its host's own end heading (SLO_END_BY_HOST), the heading and every line after
    it dropped, and the shape and fingerprint taken again; a row from any other host, or one whose outcomes never
    reach that heading, comes back as it was."""
    stop = SLO_END_BY_HOST.get(urllib.parse.urlparse(row.get("report") or "").netloc.lower())
    items = row.get("outcomes") or []
    if not stop:
        return row
    end = next((i for i, x in enumerate(items) if stop.match(x.strip())), None)
    if end is None:
        return row
    kept = items[:end]
    shape = "list" if len(kept) > 1 else ("paragraph" if kept else "none")
    return {**row, "outcomes": kept, "shape": shape, "fingerprint": fingerprint(kept) if kept else None}


SLO_END_PARTS = ("host_outcomes_end",)


# A host whose outline breaks one outcome over two lines (S788n found it, S847n built it). San Jose City College's
# report 352 and Santa Barbara City College's report 316 print the outcomes as the college typed them, line breaks
# included, and the text parse files each line as an outcome: San Jose City's BUS 138 filed 20 lines for 13 outcomes
# (read 48526216401), Santa Barbara City's FIN 101 filed "foreign exchange instruments" and CHST 101 "community." as
# outcomes of their own (read 48525689418). A line is joined to the line before it only when all of these hold: it
# opens with a lowercase letter; it is not a short lowercase label of its own ("new skills - demonstrate ...", EH 290);
# the list's first line does not open lowercase (a list written in lowercase is left alone: EH 201, ETHS 110); and the
# line before it ends with no closing mark and either ends on a comma or a joining word or runs 60 characters or more
# (a short line with no closing mark is an outcome of its own). On the two filed reads the rule joins 54 lines on 31
# San Jose City courses and 45 on 28 Santa Barbara City courses, each read by eye. It is not run on objectives: those
# lists print lowercase sub-items under an item ("the operation of United States political ...", POLS C1000), which
# the same test would join. A starred or capitalized sub-list stays as printed (PHOT 109, MACH 160), as Victor
# Valley's one-line lists do. Like the cuts above, it runs on the parsed row, after read_one and in reparse, never
# inside the base parse, and joins these hosts' fingerprints alone. A row from any other host comes back as it was.
WRAP_JOIN_HOSTS = {"sjcc.curriqunet.com", "sbcc.curriqunet.com"}
WRAP_LINE_ENDS = re.compile(r"[.;:?!)\]][\"'\u201d]?$")
WRAP_OWN_LABEL = re.compile(r"^[a-z][a-z .&/]{0,24} --? ")
WRAP_GOES_ON = re.compile(
    r"(?:,|\b(?:and|or|of|to|the|a|an|in|for|with|that|which|by|from|as|on|at|their|its|into|between|both|such|are|"
    r"is|be|will|may|can|against|beyond|through|using|including|within|about|than|these|those|this|not|how|when|"
    r"while|related|based|per|via|each|all|any|other|various|different|appropriate|specific|basic|new|major))$", re.I)
WRAP_LONG_LINE = 60


def host_wrapped_lines(row: dict) -> dict:
    """The row with each wrapped outcome line joined to the outcome it continues (WRAP_JOIN_HOSTS, by the test in the
    note above), the count of joined lines filed as joined_lines and the shape and fingerprint taken again. A row from
    any other host, one parsed from the page's HTML, one that carries maps_to, or one with no wrapped line comes back
    as it was."""
    if urllib.parse.urlparse(row.get("report") or "").netloc.lower() not in WRAP_JOIN_HOSTS:
        return row
    items = row.get("outcomes") or []
    if len(items) < 2 or row.get("parsed_from") != "text" or row.get("maps_to") or items[0][:1].islower():
        return row
    out, last = [items[0]], items[0].rstrip()
    for x in items[1:]:
        if (x[:1].islower() and not WRAP_OWN_LABEL.match(x) and not WRAP_LINE_ENDS.search(last)
                and (WRAP_GOES_ON.search(last) or len(last) >= WRAP_LONG_LINE)):
            out[-1] = out[-1].rstrip() + " " + x
        else:
            out.append(x)
        last = x.rstrip()
    if len(out) == len(items):
        return row
    return {**row, "outcomes": out, "joined_lines": len(items) - len(out),
            "shape": "list" if len(out) > 1 else "paragraph", "fingerprint": fingerprint(out)}


WRAP_JOIN_PARTS = ("host_wrapped_lines",)
WRAP_JOIN_PATTERNS = ("WRAP_LINE_ENDS", "WRAP_OWN_LABEL", "WRAP_GOES_ON")


# A host whose objectives heading carries its lead-in on the same line (S821n). Clovis Community College's Course
# Outline (report 362 on clovis.curriqunet.com) prints "Objectives: In the process of completing this course, students
# will:" and then one objective a line, up to "Student Learning Outcomes: Upon completion ...". OBJ_TITLE takes a
# heading alone on its line, so trial 48545354818 filed SLOs on 5 of 5 pages and objectives on none (HOSP 20: 4
# printed, COMM 10: 9 printed), and full read 48546903287 filed objectives on 2 of 428. Like the two cuts above, it
# runs on the parsed row with the page's text, after read_one and in reparse, never inside the base parse, and joins
# this host's fingerprint alone. A row that already holds objectives comes back as it was.
OBJ_INLINE_HEAD_BY_HOST = {"clovis.curriqunet.com": re.compile(r"^[ \t]*(objectives)[ \t]*:[ \t]+(\S.*:)[ \t]*$", re.I)}


def host_objectives_inline_head(row: dict, text: str) -> dict:
    """The row with the objectives its host prints under a heading that carries the lead-in on its own line
    (OBJ_INLINE_HEAD_BY_HOST): each line after it, blank lines passed over, up to the next section heading. A row from
    any other host, one that already files objectives, or a page that prints no such heading comes back as it was."""
    head = OBJ_INLINE_HEAD_BY_HOST.get(urllib.parse.urlparse(row.get("report") or "").netloc.lower())
    if not head or row.get("objectives"):
        return row
    lines = (text or "").split("\n")
    for i, line in enumerate(lines):
        m = head.match(line)
        if not m:
            continue
        items = []
        for raw in lines[i + 1:i + 200]:
            s = raw.strip()
            if not s:
                continue
            if _obj_ends(s) or head.match(s):
                break
            items.append(MARKER.sub("", s, count=1).strip())
        items = [x for x in items if x]
        if items:
            return {**row, "objectives": items, "objectives_heading": m.group(1).strip(),
                    "objectives_lead": m.group(2).strip(), "objectives_fingerprint": fingerprint(items)}
    return row


OBJ_INLINE_HEAD_PARTS = ("host_objectives_inline_head",)


# A host that heads its SLOs with words the base parser does not know (S881). Evergreen Valley College's outline (report 41
# on evc.curriqunet.com) heads its two lists "Learning Outcomes" and "Objectives". SLO_TITLE knows "Student" or "Course
# Learning Outcomes", so the base parser would file no SLO there and run the objectives on into the SLOs. An outside reader
# filed 425 of the college's outlines on December 5, 2026, and our own had never opened one. Like the rules above, this one
# runs on the parsed row with the page's text, after read_one and in reparse, and joins this host's fingerprint alone.
SLO_HEAD_BY_HOST = {"evc.curriqunet.com": re.compile(r"^[ \t]*(learning outcomes)[ \t]*:?[ \t]*$", re.I | re.M)}


def host_slo_heading(row: dict, text: str) -> dict:
    """The row of a host that heads its SLOs its own way (SLO_HEAD_BY_HOST), with both lists read again from the page's
    text, that line put in the base parser's words, and the heading filed as printed. A row from any other host, one that
    did not answer 200, and a page that never prints the line come back as they were."""
    report = row.get("report") or ""
    own = SLO_HEAD_BY_HOST.get(urllib.parse.urlparse(report).netloc.lower())
    m = own.search(text or "") if own and row.get("status") == 200 else None
    if not m:
        return row
    got = parse_page("", own.sub("Student Learning Outcomes", text), page_system(report), report)
    return {**row, **got, "heading": m.group(1).strip() if got["outcomes"] else None}


SLO_HEAD_PARTS = ("host_slo_heading",)


# Victor Valley College's curriQunet report 270 (S837, trial 50208672883, 12 of 12 pages). Two things the base parse
# and the cuts above do not do. (1) It numbers its objectives heading, "15. Instructional Objectives", which OBJ_TITLE
# does not take, and prints "Requires Critical Thinking Yes" (or No) after each objective: the objectives filed on 0
# of 12 pages. (2) Under "16. Student Learning Outcomes" it prints, after each course outcome, the college's six
# institutional outcomes that outcome serves ("Communication: ...", "Computation: ..."): GEOG 101 filed 35 outcomes
# for 5 printed. Those lines are the outcome's maps_to, as RCCD's nested list is, never outcomes of their own. Like the
# cuts above, it runs on the parsed row with the page's text, after read_one and in reparse, never inside the base
# parse, and joins this host's fingerprint alone. A row from any other host comes back as it was.
NUMBERED_OUTLINE_HOSTS = {"victorvalley.curriqunet.com"}
VVC_OBJ_HEAD = re.compile(r"^[ \t]*\d{1,2}\.[ \t]+(instructional objectives)[ \t]*:?[ \t]*$", re.I)
VVC_OBJ_LABEL = re.compile(r"^requires critical thinking(?:[ \t]+(?:yes|no))?$", re.I)
VVC_ILO = re.compile(r"^(communication|computation|creative, critical and analytical thinking|"
                     r"social and personal responsibility|information competency|health and human flourishing):[ \t]+\S",
                     re.I)


def host_numbered_outline(row: dict, text: str) -> dict:
    """The row with its host's numbered objectives section read (VVC_OBJ_HEAD, its field labels passed over) when it
    files none, and each institutional-outcome line under an outcome moved to that outcome's maps_to, the shape and
    fingerprint taken again. A row from any other host comes back as it was."""
    if urllib.parse.urlparse(row.get("report") or "").netloc.lower() not in NUMBERED_OUTLINE_HOSTS:
        return row
    out = dict(row)
    if not out.get("objectives"):
        lines = (text or "").split("\n")
        for i, line in enumerate(lines):
            m = VVC_OBJ_HEAD.match(line)
            if not m:
                continue
            items = []
            for raw in lines[i + 1:i + 400]:
                s = raw.strip()
                if not s or VVC_OBJ_LABEL.match(s):
                    continue
                if _obj_ends(s):
                    break
                items.append(MARKER.sub("", s, count=1).strip())
            items = [x for x in items if x]
            if items:
                out.update(objectives=items, objectives_heading=m.group(1).strip(), objectives_lead=None,
                           objectives_fingerprint=fingerprint(items))
            break
    items = out.get("outcomes") or []
    if any(VVC_ILO.match(x.strip()) for x in items):
        own, maps = [], []
        for x in items:
            if VVC_ILO.match(x.strip()) and own:
                maps[-1].append(x.strip())
            elif not VVC_ILO.match(x.strip()):
                own.append(x)
                maps.append([])
        out.update(outcomes=own, maps_to=maps if any(maps) else None,
                   shape="list" if len(own) > 1 else ("paragraph" if own else "none"),
                   fingerprint=fingerprint(own) if own else None)
    return out


NUMBERED_OUTLINE_PARTS = ("host_numbered_outline",)
NUMBERED_OUTLINE_PATTERNS = ("VVC_OBJ_HEAD", "VVC_OBJ_LABEL", "VVC_ILO")


# Two curriQunet outlines first read on December 27, 2026 (S880), each printing both lists under headings of its own.
# Imperial Valley College (trial 52115200890, 12 of 12 pages) numbers its sections: "IV. MEASURABLE COURSE OBJECTIVES:",
# which OBJ_TITLE does not take, so no page filed an objective, and "X. STUDENT LEARNING OUTCOMES:" with the lead-in
# "Upon course completion, the successful student will have acquired ... by being able to:", which LEAD does not take, so
# every page filed it as its first outcome. Madera Community College (report 504, trial 52115204957, 12 of 12 pages)
# prints its outcomes under "Course Student Learning Outcomes (CSLO)", each closed by "Expected SLO Performance (1-99)
# 70", so no page filed an outcome, and each objective as "Course Objectives <text>" under Part 1 (the common course's)
# and Part 2 (its own). One table row a host: slo and objective are the headings, end the next section, lead a lead-in,
# skip a line that is no item, label what opens an objective, close what ends an outcome (lines before it are one
# outcome, however they wrap), facts a line kept beside the lists. Like the steps above it runs on the parsed row with
# the page's text, never inside the base parse, and joins its own host's fingerprint alone.
TEMPLATE_BY_HOST = {
    "imperial.curriqunet.com": {
        "slo": r"^(?:[IVX]{1,5}\.\s*)?STUDENT LEARNING OUTCOMES\s*:?$",
        "objective": r"^(?:[IVX]{1,5}\.\s*)?MEASURABLE COURSE OBJECTIVES\s*:?$",
        "end": r"^[IVX]{1,5}\.\s+[A-Z][A-Z /()&,'\-]{4,}:?$",
        "lead": r"^(?:upon|the student|students?)\b.*\b(?:able to|will)\s*:$"},
    "madera.curriqunet.com": {
        "slo": r"^Course Student Learning Outcomes \(CSLO\)$",
        "objective": r"^Objectives$",
        "end": r"^(?:Content Outline|Learning Outcomes and Objectives|Methods of \w+.*)$",
        "skip": r"^Part \d{1,2}$",
        "label": r"^Course Objectives(?:\s+|$)",
        "close": r"^Expected SLO Performance \(1-99\)(?:\s+\d{1,3})?$",
        "facts": {"cpl_addendum": r"^Credit for Prior Learning Addendum\s+(Yes|No)$"}},
}


def host_template_section(lines: list[str], spec: dict, kind: str) -> tuple:
    """(the heading as printed, its lead-in, its items) for the first section of this kind that holds an item; the
    heading alone when none does, so an empty section reads as printed and empty."""
    def hit(name, s):
        return bool(spec.get(name)) and re.match(spec[name], s, re.I if name == "lead" else 0)
    printed = None
    for i, line in enumerate(lines):
        if not hit(kind, line):
            continue
        printed, lead, items, part = printed or line, None, [], []
        closed = False
        for s in lines[i + 1:]:
            if hit("end", s) or hit("slo", s) or hit("objective", s):
                break
            if not s or hit("skip", s):
                continue
            if not items and not part and hit("lead", s):
                lead = lead or s
            elif kind == "slo" and hit("close", s):
                items, part, closed = items + [" ".join(part)], [], True
            elif kind == "slo":
                part.append(MARKER.sub("", s, count=1).strip())
            elif spec.get("label") and items and not hit("label", s):
                items[-1] = (items[-1] + " " + s).strip()   # a long objective goes on over the next line
            else:
                items.append(MARKER.sub("", re.sub(spec["label"], "", s) if spec.get("label") else s, count=1).strip())
        items += ([" ".join(part)] if closed else part)
        items = [x for x in items if x]
        if items:
            return HEAD_NUMBER.sub("", line, count=1).rstrip(": "), lead, items
    return (HEAD_NUMBER.sub("", printed, count=1).rstrip(": ") if printed else None), None, []


def host_template_outline(row: dict, text: str) -> dict:
    """The row with the outcomes and objectives its host's own template prints (TEMPLATE_BY_HOST), read from the page's
    text, and the lines kept beside them. A row from any other host, or a page that did not answer 200, comes back as
    it was; a list the page does not print comes back empty, never as the base parse guessed it."""
    spec = TEMPLATE_BY_HOST.get(urllib.parse.urlparse(row.get("report") or "").netloc.lower())
    if not spec or row.get("status") != 200 or not (text or "").strip():
        return row
    lines = [x.strip() for x in text.split("\n")]
    head, lead, items = host_template_section(lines, spec, "slo")
    obj_head, obj_lead, objectives = host_template_section(lines, spec, "objective")
    out = {k: v for k, v in row.items() if k != "why_none" or not items}
    out.update(shape="list" if len(items) > 1 else ("paragraph" if items else "none"), heading=head, lead=lead,
               outcomes=items, maps_to=None, parsed_from="text", fingerprint=fingerprint(items) if items else None,
               objectives=objectives, objectives_heading=obj_head if objectives else None, objectives_lead=obj_lead,
               objectives_fingerprint=fingerprint(objectives) if objectives else None)
    for name, pattern in (spec.get("facts") or {}).items():
        m = next((m for m in (re.match(pattern, x) for x in lines) if m), None)
        out[name] = m.group(1) if m else None
    return out


TEMPLATE_PARTS = ("host_template_section", "host_template_outline")


def needs_page_text(report: str | None) -> bool:
    """True when a full read must hand the page's whole text to settle_row: an HTML outline reader host (S791), a report
    whose content can carry an objectives heading (own_section, S881), a host that heads its SLOs its own way
    (SLO_HEAD_BY_HOST), or a host whose objectives heading carries its lead-in (OBJ_INLINE_HEAD_BY_HOST). Without it, settle_row runs
    host_objectives_inline_head on no text: full read 49955150703 (Clovis, S826) filed objectives on 2 of 428 pages
    after #4913, as read 48546903287 had before it, while the trial pages #4913 was tested on held their text. Mt. San
    Antonio's SLO page needs it for the course it prints and for why an empty page files none (mtsac_page)."""
    if not report or pdf_host(report):
        return False
    netloc = urllib.parse.urlparse(report).netloc.lower()
    return (bool(outline_reader(report)) or netloc in OBJ_INLINE_HEAD_BY_HOST or netloc in SLO_HEAD_BY_HOST
            or netloc in NUMBERED_OUTLINE_HOSTS
            or netloc in TEMPLATE_BY_HOST or netloc == srweb.HOST or report.startswith(MTSAC_PAGE)
            or bool(own_heading(report)))


# College of the Sequoias' outline PDFs (S788n, COBIx's note on #4474). The Curriculum Committee page links each
# outline under .../Curriculum-Committee/Outlines/; the PDF prints its objectives under "COS Course Objectives:" and
# its SLOs under "Course Outcomes:", in mixed case, so Gavilan's caps headings (PDF_HEAD) never match them. An outline
# from 2019 or older prints objectives and, where the SLOs would be, only a link: it files objectives only with the
# flag COS_LINK_FLAG, and the link is never followed. The parse runs on the filed row from the PDF's own text, after
# pdf_read_one and in reparse, never inside pdf_parse: these parts join this host's fingerprint alone, so Gavilan's
# self-recall gate does not move (d-lan-parse-parts-in-lan-fingerprint-only-s703).
# The text pypdf gives (sample read 48488390587, six outlines): the heading alone on its line ("COS Course Objectives:",
# or "Course Objectives:" on some), then the table's own header line (a no-break space and the heading again), then
# each item as its number, a space and the text, wrapped lines following; "Assignments:" follows the outcomes. Each
# page opens with the course's title and the page number after a run of no-break spaces, and that line can fall
# inside a list (ACCT 001's third outcome).
# The common-course-numbered outline prints "Common Course Objectives:" over the same table (ASTR C1001, MATH C2210;
# college page read 51791261072, 2026-12-25, S878n): full read 48490909051 filed SLOs and no objectives for five.
COS_OBJ_HEAD = re.compile(r"^\s*(?:(?:COS|Common)\s+)?Course\s+Objectives\s*:\s*$", re.I)
COS_SLO_HEAD = re.compile(r"^\s*Course\s+Outcomes\s*:\s*$", re.I)
COS_TABLE_HEAD = re.compile(r"^[\s ]*(?:COS\s+)?Course\s+(?:Objectives|Outcomes)\s*$", re.I)
COS_PAGE_HEAD = re.compile(r"^\s*[A-Z][A-Z&/]{1,6} [A-Z0-9]+: .*?[\s ]{3,}\d{1,3}\s*$")
# Any other heading the outline prints: a short line of words that ends in a colon.
COS_HEAD = re.compile(r"^\s*[A-Z][A-Za-z0-9 ,/&'()-]{2,70}:\s*$")
COS_ITEM = re.compile(r"^\s*(\d{1,3})[.)]?\s+(?=\S)")
COS_LINK = re.compile(r"https?://|\bwww\.|\.aspx\b|\bcos\.edu\b", re.I)
COS_LINK_FLAG = "objectives_only_slo_link"
PDF_PARSE_HOSTS = {"www.cos.edu"}
_COS_LIGATURES = {"ﬁ": "fi", "ﬂ": "fl", "ﬀ": "ff", "ﬃ": "ffi", "ﬄ": "ffl", " ": " "}


def cos_section(lines: list[str], head) -> tuple[bool, list[str], int, int]:
    """(printed, body lines, first line, line after the last) of the first section under this heading: from the
    heading to the next heading line, the table's header line and each page's opening line left out."""
    body, start = [], None
    for i, line in enumerate(lines):
        if start is None:
            if head.match(line):
                start = i
            continue
        if COS_OBJ_HEAD.match(line) or COS_SLO_HEAD.match(line) or COS_HEAD.match(line):
            return True, body, start, i
        if COS_TABLE_HEAD.match(line) or COS_PAGE_HEAD.match(line) or not line.strip():
            continue
        body.append(line.strip())
    return start is not None, body, (start if start is not None else -1), len(lines)


def cos_items(lines: list[str]) -> tuple[list[str], list[str]]:
    """(items, the lines before the first item): an item opens at the next number in order (1, then 2, and on), so
    a wrapped line that begins with a number stays in its item."""
    items, lead = [], []
    for line in lines:
        m = COS_ITEM.match(line)
        if m and int(m.group(1)) == len(items) + 1:
            items.append(line[m.end():].strip())
        elif items:
            items[-1] = _pdf_join(items[-1], line.strip())
        else:
            lead.append(line.strip())
    clean = []
    for x in items:
        for k, v in _COS_LIGATURES.items():
            x = x.replace(k, v)
        clean.append(_ws(x))
    return [x for x in clean if x], lead


# The older outline (sample 2, run 48489860497: BUS 295 of 2018, PEAC 002 of 2017, SPAN 280 of 2015, HW 119 of 2014)
# prints "OUTCOMES:", then "Course Objectives" with no colon, a lead line, and each objective with its number after
# the text: at the line's end ("...weight control.1.") or, for a wrapped item, alone on the next line ("7."). The list
# ends at "Institutional Outcomes" (the college's, never the course's) or "Assignments". Where its SLOs would be it
# prints one line, "SLO: http://cos.edu/CO318", which is never followed.
COS_OLD_HEAD = re.compile(r"^\s*Course\s+Objectives\s*$")
COS_OLD_END = re.compile(r"^\s*(?:Institutional\s+Outcomes|Assignments|[A-Z][A-Z ,/&'()-]{3,}:.*)\s*$")
COS_OLD_PAGE = re.compile(r"^\s*Status:.*\bpage \d+ of \d+\b", re.I)
COS_OLD_NUMBER = re.compile(r"^(.*?)(\d{1,3})\.\s*$")
COS_OLD_SLO_LINK = re.compile(r"^\s*SLOs?\s*:\s*\S*(?:https?://|www\.|cos\.edu)", re.I)


def cos_old_objectives(lines: list[str]) -> tuple[list[str], str | None, int, int]:
    """(objectives, lead, first line, the line after the last item) of an older outline; (-1, -1) when it prints no
    "Course Objectives" line. An item closes at its own number, the next in order, printed after its text."""
    start = next((i for i, x in enumerate(lines) if COS_OLD_HEAD.match(x)), None)
    if start is None:
        return [], None, -1, -1
    items, buf, lead, last = [], [], None, start
    for i in range(start + 1, len(lines)):
        line = lines[i]
        if COS_OLD_END.match(line):
            break
        if COS_OLD_PAGE.match(line) or not line.strip():
            continue
        if not items and not buf and lead is None and re.search(r"(?:\.\.\.|:)\s*$", line):
            lead = _ws(line)
            continue
        m = COS_OLD_NUMBER.match(line)
        if m and int(m.group(2)) == len(items) + 1:
            if m.group(1).strip():
                buf.append(m.group(1).strip())
            text = ""
            for part in buf:
                text = _pdf_join(text, part) if text else part
            for k, v in _COS_LIGATURES.items():
                text = text.replace(k, v)
            items.append(_ws(text))
            buf, last = [], i
        else:
            buf.append(line.strip())
    return [x for x in items if x], lead, start, last + 1


def cos_pdf_parse(text: str) -> dict:
    """A Sequoias outline's SLOs and objectives from its PDF text, in the row fields pdf_parse files. An SLO section
    that prints a link and no numbered outcome files no outcomes and the flag."""
    lines = (text or "").split("\n")
    obj_printed, obj_lines, _, _ = cos_section(lines, COS_OBJ_HEAD)
    slo_printed, slo_lines, _, _ = cos_section(lines, COS_SLO_HEAD)
    objectives, _ = cos_items(obj_lines)
    outcomes, slo_lead = cos_items(slo_lines)
    link_only = slo_printed and not outcomes and any(COS_LINK.search(x) for x in slo_lines)
    obj_lead, obj_heading = None, "Course Objectives"
    if not obj_printed and not slo_printed:
        # The older outline: its objectives, and a link where its SLOs would be.
        objectives, obj_lead, _, _ = cos_old_objectives(lines)
        link_only = any(COS_OLD_SLO_LINK.match(x) for x in lines)
    shape = "list" if len(outcomes) > 1 else ("paragraph" if outcomes else "none")
    out = {"shape": shape, "heading": "Course Outcomes" if slo_printed else None, "lead": None,
           "outcomes": outcomes, "maps_to": None, "parsed_from": "pdf",
           "fingerprint": fingerprint(outcomes) if outcomes else None,
           "objectives": objectives, "objectives_heading": obj_heading if objectives else None,
           "objectives_lead": obj_lead if objectives else None,
           "objectives_fingerprint": fingerprint(objectives) if objectives else None,
           "load_flag": COS_LINK_FLAG if (link_only and objectives) else None}
    if link_only:
        out["why_none"] = "the outline prints a link where its SLOs would be; the link is not followed"
    elif not outcomes:
        out["why_none"] = ("the Course Outcomes section printed no numbered outcome" if slo_printed
                           else "the outline printed no Course Outcomes heading")
        if slo_lines:
            out["slo_section_as_printed"] = slo_lines[:6]
    if not outcomes or not objectives:
        # A full read files no page text, so a row short of a list keeps the lines that name one, for the reader's fix.
        # A line with an email address or a proposer's or originator's name is left out, as host_page_text leaves
        # it out: this list is the one place a contact line could reach a filed row (COBIx on #4485).
        out["lines_naming_a_list"] = [x.strip()[:120] for x in lines
                                      if re.search(r"outcome|objective|\bSLOs?\b", x, re.I) and "@" not in x
                                      and not re.match(r"\s*(?:ORIGINATOR|Proposer|Name)\b", x, re.I)][:8]
    return out


def host_pdf_parse(row: dict, text: str) -> dict:
    """The row parsed by its host's own PDF parser (PDF_PARSE_HOSTS) from the PDF's text; a row from any other host,
    one that did not answer 200, or one with no text comes back as it was."""
    netloc = urllib.parse.urlparse(row.get("report") or "").netloc.lower()
    if netloc not in PDF_PARSE_HOSTS or row.get("status") != 200 or not (text or "").strip():
        return row
    return {**row, **cos_pdf_parse(text)}


def host_page_text(report: str | None, text: str) -> str:
    """What a trial files of a PDF's text for the count by eye. A Sequoias outline opens with its proposer's name and
    email, so its page file keeps the two sections alone, each from its heading to the heading that ends it (the same
    lines the parse reads, so a reparse of the file gives the same row); an outline with neither heading files one
    line that says so. Every other host's text comes back whole."""
    if urllib.parse.urlparse(report or "").netloc.lower() not in PDF_PARSE_HOSTS:
        return text
    lines = (text or "").split("\n")
    keep: set[int] = set()
    for head in (COS_OBJ_HEAD, COS_SLO_HEAD):
        printed, _, start, end = cos_section(lines, head)
        if printed:
            keep.update(range(start, min(end + 1, len(lines))))
    if not keep:
        _, _, start, end = cos_old_objectives(lines)
        if start >= 0:
            # The older outline: "OUTCOMES:" and its objectives to the line that ends them, and its SLO link line.
            first = start - 1 if start and lines[start - 1].strip() == "OUTCOMES:" else start
            keep.update(range(first, min(end + 1, len(lines))))
            keep.update(i for i, x in enumerate(lines) if COS_OLD_SLO_LINK.match(x))
            return "\n".join(lines[i] for i in sorted(keep)) + "\n"
        # Neither heading as the newer outlines print it (sample 2, run 48489306860: four outlines from 2018 or
        # older): the lines around each line that names outcomes or objectives, so a person can read the older
        # shape; a line with an email address is left out.
        named = [i for i, x in enumerate(lines) if re.search(r"outcome|objective|\bSLOs?\b", x, re.I)]
        for i in named:
            keep.update(range(max(0, i - 3), min(len(lines), i + 26)))
        if not keep:
            return "[no line names outcomes or objectives in %d characters of PDF text]\n" % len(text or "")
        return "\n".join(lines[i] for i in sorted(keep) if "@" not in lines[i]
                         and not re.match(r"\s*(?:ORIGINATOR|Proposer|Name)\b", lines[i], re.I)) + "\n"
    return "\n".join(lines[i] for i in sorted(keep)) + "\n"


COS_PARTS = ("cos_section", "cos_items", "cos_old_objectives", "cos_pdf_parse", "host_pdf_parse", "host_page_text")
COS_PATTERNS = ("COS_OBJ_HEAD", "COS_SLO_HEAD", "COS_TABLE_HEAD", "COS_PAGE_HEAD", "COS_HEAD", "COS_ITEM", "COS_LINK",
                "COS_OLD_HEAD", "COS_OLD_END", "COS_OLD_PAGE", "COS_OLD_NUMBER", "COS_OLD_SLO_LINK")
# Three colleges' public course outlines (S791, #4449; S790's layout read of 15 outlines, #4449 comment 7593503477):
# Cuyamaca College's outline PDFs, Sierra College's CourseLeaf outline pages and College of San Mateo's outline PDFs.
# Each college has its own parser, run on the filed row from the page's own text after the base read (pdf_read_one or
# read_one) and in reparse, never inside pdf_parse or parse_page: these parts join these hosts' fingerprints alone, so
# no other host's self-recall gate moves (d-lan-parse-parts-in-lan-fingerprint-only-s703). Each row carries its
# college's public-source flag and a 0-100 confidence (Sam, 2026-12-01, "Load, don't hold"), so one filter on the flag
# removes the batch. Sample text: college page reads 48590930807, 48592109156, 48592238791 and 48594769933.
#
# Cuyamaca (www.cuyamaca.edu/committees/curriculum/outlines/files/<subj>/<file>.pdf): the objectives are "N)" lines
# under "Course Objectives", the SLOs "N)" lines under "Student Learning Outcomes" at the end. Either list can cross a
# page break ("SOC 114 Page 2 of 3"), so the parse reads every page of the PDF, never only the pages that name a
# heading (SOC 114: objectives 8 to 15 sit on page 2, which names neither heading). Items are counted as printed, in
# order: SOC 114 numbers its fifteen objectives 1 to 9, 8 to 10, 13 to 15.
CUY_HOST = "www.cuyamaca.edu"
CUY_PAGE_HEAD = re.compile(r"^\s*([A-Z]{1,6}\s+[0-9]{1,4}[A-Z]{0,3})\s+Page\s+\d+\s+of\s+\d+\s*$")
CUY_OBJ_HEAD = re.compile(r"^\s*Course\s+Objectives\s*:?\s*(.*)$")
CUY_SLO_HEAD = re.compile(r"^\s*Student\s+Learning\s+Outcomes\s*:?\s*(.*)$")
# The outline's other headings, each printed alone on its line: any one ends the list before it.
CUY_HEAD = re.compile(r"^\s*(?:Catalog\s+Description|Prerequisites?|Corequisites?|Advisor(?:y|ies)|Recommended\s+Preparation|"
                      r"Course\s+Content|Course\s+Objectives|Method\s+of\s+Evaluation|Special\s+Materials\s+Required\s+of\s+"
                      r"Student|Minimum\s+Instructional\s+Facilities|Method\s+of\s+Instruction|Out-of-Class\s+Assignments|"
                      r"Texts\s+and\s+References|Exit\s+Skills|Student\s+Learning\s+Outcomes)\s*:?\s*$")
CUY_ITEM = re.compile(r"^\s*(\d{1,2})\)\s+(?=\S)")
CUY_APPROVED = re.compile(r"Curriculum\s+Committee\s+Approval\s*:\s*(\d{1,2}/\d{1,2}/\d{4})")


def _no_slo_key(objectives: list[str]) -> str:
    """Where a row with no SLOs says why: why_none (the load's skip) only when it has no objectives either, so a course
    whose outline prints objectives alone still loads them; no_slos_why otherwise."""
    return "no_slos_why" if objectives else "why_none"


def cuyamaca_list(lines: list[str], head) -> tuple[bool, str | None, list[str]]:
    """(printed, lead, items) of the list under this heading: from the heading to the next heading (CUY_HEAD), each
    page's header line left out. An item opens at "N)" and runs on over its wrapped lines; the lines before the first
    item are the lead ("Students will be able to:")."""
    start = next((i for i, x in enumerate(lines) if head.match(x)), None)
    if start is None:
        return False, None, []
    rest = head.match(lines[start]).group(1).strip()
    lead, items = ([rest] if rest else []), []
    for line in lines[start + 1:]:
        if CUY_HEAD.match(line):
            break
        if CUY_PAGE_HEAD.match(line) or not line.strip():
            continue
        m = CUY_ITEM.match(line)
        if m:
            items.append(line[m.end():].strip())
        elif items:
            items[-1] = _pdf_join(items[-1], line.strip())
        else:
            lead.append(line.strip())
    return True, (_ws(" ".join(lead)) or None), [x for x in (_ws(y) for y in items) if x]


def cuyamaca_pdf_parse(pages: list[str]) -> dict:
    """A Cuyamaca outline's SLOs and objectives from every page of its PDF, in the row fields pdf_parse files."""
    lines = "\n".join(pages or []).split("\n")
    obj_printed, obj_lead, objectives = cuyamaca_list(lines, CUY_OBJ_HEAD)
    slo_printed, lead, outcomes = cuyamaca_list(lines, CUY_SLO_HEAD)
    printed = next((CUY_PAGE_HEAD.match(x).group(1) for x in lines if CUY_PAGE_HEAD.match(x)), None)
    approved = CUY_APPROVED.search("\n".join(lines))
    out = {"shape": "list" if len(outcomes) > 1 else ("paragraph" if outcomes else "none"),
           "heading": "Student Learning Outcomes" if slo_printed else None, "lead": lead if outcomes else None,
           "outcomes": outcomes, "maps_to": None, "parsed_from": "pdf",
           "fingerprint": fingerprint(outcomes) if outcomes else None,
           "objectives": objectives, "objectives_heading": "Course Objectives" if objectives else None,
           "objectives_lead": obj_lead if objectives else None,
           "objectives_fingerprint": fingerprint(objectives) if objectives else None,
           "code_printed": index_mod.norm_code(printed) if printed else None,
           "approval_date": approved.group(1) if approved else None}
    unparsed = objectives_unparsed_why(obj_printed, obj_lead or "", objectives)
    if unparsed:
        out["objectives_why"] = unparsed
    if not outcomes:
        out[_no_slo_key(objectives)] = ("the Student Learning Outcomes heading printed no numbered outcome" if slo_printed
                           else "the outline printed no Student Learning Outcomes heading")
    return out


# Sierra (catalog.sierracollege.edu/course-outlines/<subj>-<number>/, CourseLeaf): the SLOs are "CSLO #N:" lines under
# "Course Student Learning Outcomes", the objectives "N." lines under "Course Objectives" to "General Education
# Information". A course that prints a lecture list and a laboratory list ("Lecture Objectives:", "Laboratory
# Objectives:") files them as one list, in page order. An empty frame (HIST 17A, PSYC 100) prints the course's title and
# no outline: it prints {"id":"1"} where a filled page starts its catalog description, and it files as empty_frame,
# never as a course with no SLOs.
SIERRA_HOST = "catalog.sierracollege.edu"
SIERRA_EMPTY_MARK = '{"id":"1"}'
SIERRA_DESCRIPTION = re.compile(r"^\s*Catalog\s+Description\s*$", re.M)
SIERRA_SLO_HEAD = re.compile(r"^\s*Course\s+Student\s+Learning\s+Outcomes\s*:?\s*$")
SIERRA_SLO_ITEM = re.compile(r"^\s*CSLO\s*#\s*\d{1,2}\s*:\s*")
SIERRA_OBJ_HEAD = re.compile(r"^\s*Course\s+Objectives\s*:?\s*$")
SIERRA_OBJ_ITEM = re.compile(r"^\s*(\d{1,3})\.\s+(?=\S)")
SIERRA_OBJ_END = re.compile(r"^\s*(?:General\s+Education\s+Information|Articulation\s+Information|Methods\s+of\s+"
                            r"Evaluation|Repeatable|Methods\s+of\s+Instruction)\s*$")
SIERRA_SLO_END = re.compile(r"^\s*(?:Effective\s+Term|Course\s+Type|Course\s+Objectives|General\s+Education\s+"
                            r"Information)\s*:?\s*$")
SIERRA_TERM_HEAD = re.compile(r"^\s*Effective\s+Term\s*:?\s*$")
TERM = re.compile(r"\b(Winter|Spring|Summer|Fall)\s+((?:19|20)\d{2})\b")
# An item's wrapped line joins it only while the item has not ended ("...higher level of aerobic" / "fitness"); a line
# after an item that ends in a stop is a label or a note under the list ("A minimum of 20 of the 32 ... lab sessions").
ITEM_ENDED = re.compile(r"[.;:!?)]\s*$")


def sierra_empty_frame(text: str) -> bool:
    return SIERRA_EMPTY_MARK in (text or "") and not SIERRA_DESCRIPTION.search(text or "")


def sierra_items(lines: list[str], item) -> tuple[list[str], list[str]]:
    """(items, other lines): each numbered item with its wrapped lines; the labels, leads and notes apart."""
    items, other = [], []
    for line in lines:
        if not line.strip():
            continue
        m = item.match(line)
        if m:
            items.append(line[m.end():].strip())
        elif items and not ITEM_ENDED.search(items[-1]) and not re.search(r"objectives\s*:?\s*$", line, re.I):
            items[-1] = items[-1] + " " + line.strip()
        else:
            other.append(line.strip())
    return [x for x in (_ws(y) for y in items) if x], other


def sierra_section(lines: list[str], head, end) -> tuple[bool, list[str]]:
    start = next((i for i, x in enumerate(lines) if head.match(x)), None)
    if start is None:
        return False, []
    body = []
    for line in lines[start + 1:]:
        if end.match(line):
            break
        body.append(line)
    return True, body


# Where a Sierra page's objectives are not numbered "N." (S791 trial 48627014345, 3 of 11 filled pages filed none):
# ESS 1 prints a topic outline, "I. Introduction" over lettered objectives "A. Define the term environment ..."; ASTR 2
# prints Roman-numbered objectives alone ("I. Overview of Astronomy; Scales of the Universe" to "XII."); AAD 12 prints
# a lead ending in a colon over one objective per line, unnumbered ("describe the unique characteristics of visual
# communication;"). The lettered items are the objectives where the page prints them, the Roman items where it prints
# those alone, and the lines under the lead where it prints neither. A Roman item is the next numeral in order, so
# ESS 1's ninth lettered objective "I. Articulate the concept of sustainability" (after H.) is no group heading.
SIERRA_ROMAN_ITEM = re.compile(r"^\s*([IVXL]{1,6})\.\s+(?=\S)")
SIERRA_LETTER_ITEM = re.compile(r"^\s*([A-Z])\.\s+(?=\S)")
SIERRA_LEAD = re.compile(r":\s*$")
ROMAN = ("I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII",
         "XVIII", "XIX", "XX", "XXI", "XXII", "XXIII", "XXIV", "XXV")


def sierra_unnumbered_objectives(lines: list[str]) -> tuple[list[str], str | None]:
    """(objectives, form) of an objectives section that prints no "N." item: "lettered" (A. under I.), "roman" (I.
    alone) or "lines" (one per line under a lead ending in a colon); ([], None) where it prints none of these."""
    groups, letters, cur = [], [], None
    for line in (x.strip() for x in lines):
        if not line:
            continue
        r, l = SIERRA_ROMAN_ITEM.match(line), SIERRA_LETTER_ITEM.match(line)
        if r and len(groups) < len(ROMAN) and r.group(1) == ROMAN[len(groups)]:
            groups.append(line[r.end():].strip())
            cur = groups
        elif l and groups:
            letters.append(line[l.end():].strip())
            cur = letters
        elif cur and not ITEM_ENDED.search(cur[-1]) and not re.search(r"objectives\s*:?\s*$", line, re.I):
            cur[-1] = cur[-1] + " " + line
    if letters:
        return [x for x in (_ws(y) for y in letters) if x], "lettered"
    if len(groups) > 1:
        return [x for x in (_ws(y) for y in groups) if x], "roman"
    kept = [x.strip() for x in lines if x.strip()]
    lead = next((i for i, x in enumerate(kept) if SIERRA_LEAD.search(x)), None)
    rows = kept[lead + 1:] if lead is not None else []
    if len(rows) > 1 and not any(SIERRA_LEAD.search(x) for x in rows):
        return [x for x in (_ws(y) for y in rows) if x], "lines"
    return [], None


def objectives_unparsed_why(printed: bool, body: str, objectives: list[str]) -> str | None:
    """Why a filed page with objective-shaped text under its objectives heading filed none (Collection rules: nothing
    drops silently, S791): the row keeps this reason and the objectives_unparsed flag, never a quiet 0."""
    if objectives or not printed or len(re.findall(r"[A-Za-z]{3,}", body or "")) < 4:
        return None
    return "objectives_unparsed: the objectives heading printed %d characters of text and no item this parser reads (%s)" % (
        len(_ws(body)), _ws(body)[:80])


def sierra_outline_parse(text: str) -> dict:
    """A Sierra outline page's SLOs and objectives from its text, in the row fields parse_page files."""
    if sierra_empty_frame(text):
        return {"shape": "empty_frame", "heading": None, "lead": None, "outcomes": [], "maps_to": None,
                "parsed_from": "text", "fingerprint": None, **NO_OBJECTIVES, "effective_term": None,
                "why_none": "empty_frame: the page prints the course's title and no outline (%s where a filled page "
                            "starts its catalog description)" % SIERRA_EMPTY_MARK}
    lines = (text or "").split("\n")
    slo_printed, slo_lines = sierra_section(lines, SIERRA_SLO_HEAD, SIERRA_SLO_END)
    outcomes, _ = sierra_items(slo_lines, SIERRA_SLO_ITEM)
    obj_printed, obj_lines = sierra_section(lines, SIERRA_OBJ_HEAD, SIERRA_OBJ_END)
    objectives, other = sierra_items(obj_lines, SIERRA_OBJ_ITEM)
    form = "numbered" if objectives else None
    if not objectives:
        objectives, form = sierra_unnumbered_objectives(obj_lines)
        other = [x.strip() for x in obj_lines if SIERRA_LEAD.search(x)][:1]
    term_at = next((i for i, x in enumerate(lines) if SIERRA_TERM_HEAD.match(x)), None)
    term = TERM.search(lines[term_at + 1]) if term_at is not None and term_at + 1 < len(lines) else None
    out = {"shape": "list" if len(outcomes) > 1 else ("paragraph" if outcomes else "none"),
           "heading": "Course Student Learning Outcomes" if slo_printed else None, "lead": None,
           "outcomes": outcomes, "maps_to": None, "parsed_from": "text",
           "fingerprint": fingerprint(outcomes) if outcomes else None,
           "objectives": objectives, "objectives_heading": "Course Objectives" if objectives else None,
           "objectives_lead": (_ws(" ".join(other[:3]))[:300] or None) if objectives else None,
           "objectives_fingerprint": fingerprint(objectives) if objectives else None,
           "effective_term": "%s %s" % term.groups() if term else None}
    if form:
        out["objectives_form"] = form
    unparsed = objectives_unparsed_why(obj_printed, "\n".join(obj_lines), objectives)
    if unparsed:
        out["objectives_why"] = unparsed
    if not outcomes:
        out[_no_slo_key(objectives)] = ("the Course Student Learning Outcomes heading printed no CSLO line" if slo_printed
                           else "the page printed no Course Student Learning Outcomes heading")
    return out


# College of San Mateo (collegeofsanmateo.edu/articulation/courseoutlines/<subj>/<file>.pdf): the SLOs print under
# "STUDENT LEARNING OUTCOME(S) (SLO'S):" and the objectives under "SPECIFIC INSTRUCTIONAL OBJECTIVES:", and pypdf puts
# each item's number at the END of its item ("...varying form and subject matter.1."), at the end of its last line or
# alone on the next ("...midpoints." / "1."). Two items can share a line, and the section's own number ("4.") follows
# the last item. So the list is read as one run of text, split where the next number in order (1, then 2, and on)
# closes an item, never at a leading number. Text after the last closed item that is more than a section number (a
# list cut by a page this read did not get) is kept as unclosed and never counted as an item.
SM_HOSTS = {"collegeofsanmateo.edu", "www.collegeofsanmateo.edu"}
# A heading on the last line of its page carries its section's number ("COURSE CONTENT:6."): BIOL 240 filed that line as
# its sixth objective (S881).
SM_SLO_HEAD = re.compile(r"^\s*STUDENT\s+LEARNING\s+OUTCOME\(?S?\)?\s*(?:\(SLO.?S\))?\s*:?\s*(?:\d{1,2}\.)?\s*$")
SM_OBJ_HEAD = re.compile(r"^\s*SPECIFIC\s+INSTRUCTIONAL\s+OBJECTIVES\s*:?\s*(?:\d{1,2}\.)?\s*$")
# Any other heading in capitals ends the list ("COURSE CONTENT:", "REPRESENTATIVE METHODS OF EVALUATION").
SM_HEAD = re.compile(r"^\s*[A-Z][A-Z ,'’()/&-]{7,}(?::?|:\s*\d{1,2}\.)\s*$")
SM_LEAD = re.compile(r"^\s*Upon\s+successful\s+completion\b.*:\s*$", re.I)
SM_SECTION_NUMBERS = re.compile(r"^(?:\s*\d{1,2}\.)*\s*$")
SM_TERM = re.compile(r"Effective\s+Term\s*:\s*((?:Winter|Spring|Summer|Fall)\s+(?:19|20)\d{2})")
SM_APPROVED = re.compile(r"Curriculum\s+Committee\s+Approval\s+Date\s*:\s*([A-Za-z]+\s+\d{4})")
SM_CODE = re.compile(r"COURSE\s+ID\s*:\s*([A-Z]{2,6}\s*\d{1,4}[A-Z]{0,3})")
# A filed page whose objectives heading printed text this parser filed no item from carries this flag and its reason
# (objectives_why), so the batch is one filter away (Collection rules, S791).
UNPARSED_FLAG = "objectives_unparsed"
# The rows of an outline in effect before Fall 2019 carry this flag beside the college's own (S790's plan on #4449).
OLD_TERM_FLAG = "cor_effective_before_2019"
OLD_TERM_CUTOFF = (2019, 3)
TERM_ORDER = {"winter": 0, "spring": 1, "summer": 2, "fall": 3}
# Objectives count as the SLOs repeated when each one reads as its SLO at the same place, word for word apart from
# case, punctuation and small edits ("their own work" / "his/her own work", ENGL 161).
SAME_TEXT_RATIO = 0.85
SM_OPEN_KEPT = 1500


def san_mateo_section(lines: list[str], head) -> tuple[bool, str | None, str]:
    """(printed, lead, the list as one run of text) from the heading to the next heading in capitals."""
    start = next((i for i, x in enumerate(lines) if head.match(x)), None)
    if start is None:
        return False, None, ""
    lead, run, prev = None, "", ""
    for line in lines[start + 1:]:
        if SM_HEAD.match(line) and not SM_GROUP_LINE.match(prev):
            break
        if not line.strip():
            continue
        prev = line
        if lead is None and SM_LEAD.match(line) and not re.search(r"[A-Za-z]", run):
            lead = _ws(line)
            continue
        run = _pdf_join(run, line.strip()) if run else line.strip()
    return True, lead, run


def san_mateo_number(k: int):
    """The number k as the outline prints it after an item: "k.", never part of a longer number."""
    return re.compile(r"(?<!\d)%d\.(?!\d)" % k)


def san_mateo_letter(k: int):
    """The k-th letter as an outline that numbers with letters prints it after an item: "...basic elements of musicA.",
    or after the item's own period, "...and world music.A." (MUS 202), never a letter of an initialism (U.S.A.)."""
    return re.compile(r"(?<![A-Z])(?<![A-Z]\.)%s\.(?=\s|$)" % chr(64 + k))


# A page that ends inside a list (S881). The outline is one numbered list of sections, and pypdf prints a number after
# its item's text, on the page where the item starts. So a page ends with its last item's number and then the section's
# own ("...practices that nurtured them from6." / "5.", HIST 201), and the next page prints the line on the edge once
# more, or the whole item and its number when the item starts on that line. BUS 230 filed the first line of its 14th
# objective and then the whole of it, under "5.", as a 15th; CHEM 231 lost every objective after its fourth, where the
# section's 5. stood in the item's place.
SM_SLO_SECTION, SM_OBJ_SECTION = 4, 5
SM_ANY_NUMBER = re.compile(r"(?<!\d)(\d{1,2})\.(?!\d)")
# An item that ends on one of these goes on after the page's end, even where its next word has a capital.
SM_RUNS_ON = re.compile(r"(?:[,(/–-]|(?<![\w’'])(?:a|an|and|as|at|by|for|from|in|into|its|of|on|or|such|than|that|the|"
                        r"their|through|to|using|which|with|within))$", re.I)
# A sentence's end inside a line, never the period of an initial (U.S. History).
SM_SENTENCE_END = re.compile(r"(?<![A-Z])[.!?;](?=\s+[\"“(]?[A-Z])|[.!?;](?=\s*$)")


def san_mateo_page_join(left: str, right: str) -> str:
    """One run from the text before a page's end and the text after it: the line printed on both pages is kept once, an
    item the page cut is made whole before its number, and an item printed whole again with its number replaces its
    first line. Text that fits none of this is joined as printed."""
    left, right = left.rstrip(), right.strip()
    end = list(SM_ANY_NUMBER.finditer(left))[-1:]
    if not end or left[end[0].end():].strip():
        return ("%s %s" % (left, right)).strip()
    k, close = int(end[0].group(1)), end[0].start()
    before = [m.end() for m in (san_mateo_number(k - 1) if k > 1 else SM_ANY_NUMBER).finditer(left, 0, close)]
    start = before[-1] if before else 0
    item = left[start:close].strip()
    shared = next((item[i:] for i in [0] + [m.end() for m in re.finditer(r"\s+", item)]
                   if len(item) - i > 2 and right.startswith(item[i:]) and not right[len(item) - i:][:1].isalpha()), "")
    again, following = san_mateo_number(k).search(right), san_mateo_number(k + 1).search(right)
    if shared == item and again and (not following or again.start() < following.start()):
        return ("%s %s" % (left[:start], right)).strip()
    rest = right[len(shared):].strip()
    cut = bool(SM_RUNS_ON.search(item)) or (bool(shared) and item[-1:] not in tuple(".!?;:") and rest[:1].islower())
    following = san_mateo_number(k + 1).search(rest)
    stop = SM_SENTENCE_END.search(rest[:following.start()] if following else rest) if cut else None
    if not stop:
        return "%s %s" % (left, rest)
    return "%s %s %d. %s" % (left[:close].rstrip(), rest[:stop.end()], k, rest[stop.end():].strip())


def san_mateo_pages(run: str, section: int) -> str:
    """The run with the page ends inside it joined (san_mateo_page_join). The section's own number straight after an
    item's number, or before the first item, with more of the list behind it, is a page's end; the item's number that
    comes next is the same one again, the next in order, or the 1. of another list."""
    at = 0
    while True:
        m = re.compile(r"(?:^|(?<!\d)(\d{1,2})\.)\s*(%d\.)(?=\s*[^\s\d])" % section).search(run, at)
        if not m:
            return run
        k, then = int(m.group(1) or 0), SM_ANY_NUMBER.search(run, m.end())
        if then and int(then.group(1)) not in (k, k + 1, 1):
            at = m.end()
            continue
        left = run[:m.start(2)]
        run, at = san_mateo_page_join(left, run[m.end():]), len(left.rstrip())


def san_mateo_inner_close(run: str, pos: int, k: int):
    """The number that closes item k when a list typed inside the item holds a number k of its own: MUS 131's second
    item reads "...identify the following: 1. major and minor scales; 2. key signatures; 3. simple intervals (up to an
    octave); and 4. all qualities of triads in any position. 2." The typed list opens with "1." right after a colon and
    rises by one; the item closes at the k. that breaks that order, with words before it. None where the page prints no
    such list."""
    opens = re.compile(r":\s*(?=1\.(?!\d)\s*\S)").search(run, pos)
    first = san_mateo_number(k).search(run, pos)
    if not opens or not first or first.start() < opens.end():
        return None
    last, want = None, 1
    for m in SM_ANY_NUMBER.finditer(run, opens.end()):
        if int(m.group(1)) != want:
            words = last and re.search(r"[A-Za-z]", run[last.end():m.start()])
            return m if want > k and int(m.group(1)) == k and words else None
        last, want = m, want + 1
    return None


def san_mateo_marked(run: str, mark) -> tuple[list[str], str]:
    """(items, the text after the last one), each item closed by the next mark in order (san_mateo_number or
    san_mateo_letter). A mark with no words before it (the section's own number) closes nothing."""
    items, pos = [], 0
    while True:
        k = len(items) + 1
        m = (san_mateo_inner_close(run, pos, k) if mark is san_mateo_number else None) or mark(k).search(run, pos)
        if not m or not re.search(r"[A-Za-z]", run[pos:m.start()]):
            break
        items.append(_ws(run[pos:m.start()]))
        pos = m.end()
    return items, run[pos:].strip()


# A second list under its own heading, numbered from 1 again ("General objectives: Upon completion of this course, the
# student will be better able to:", PHYS 260; "General Education Learning Outcomes:", LCTR 105).
SM_SECOND_LIST = re.compile(r"^[A-Z][A-Za-z ,-]{0,60}\b(?:objectives|outcomes)\s*:\s*(?:Upon\b[^:]{0,160}:\s*)?", re.I)


def san_mateo_items(run: str) -> tuple[list[str], str]:
    """(items, unclosed): each item closed by the next number in order printed after its text, or by the next letter
    where the outline numbers with letters; the text left after the last item is unclosed unless it holds only section
    numbers. A "1." typed before the first item is not its number when the item's own 1. follows (FITN 225); a last
    number printed against a number the list prints elsewhere ("Music 3013." after "Music 301", MUS 302) is the item's;
    and a second list under its own heading follows the first."""
    typed = re.match(r"\s*1\.\s*(?=[A-Za-z])", run)
    if typed:
        one, two = (san_mateo_number(k).search(run, typed.end()) for k in (1, 2))
        run = run[typed.end():] if one and (not two or one.start() < two.start()) else run
    items, rest = san_mateo_marked(run, san_mateo_number)
    if not items:
        lettered = san_mateo_marked(run, san_mateo_letter)
        items, rest = lettered if len(lettered[0]) > 1 else (items, rest)
    glued = re.match(r"(.*[A-Za-z]\D*?(\d{2,}))%d\.(?:\s*\d{1,2}\.)*$" % (len(items) + 1), rest, re.S)
    if items and glued and re.search(r"(?<!\d)%s(?!\d)" % glued.group(2), " ".join(items)):
        items, rest = items + [_ws(glued.group(1))], ""
    second = SM_SECOND_LIST.match(rest) if items else None
    if second:
        more, after = san_mateo_marked(rest[second.end():], san_mateo_number)
        items, rest = (items + more, after) if len(more) > 1 else (items, rest)
    return items, ("" if SM_SECTION_NUMBERS.match(rest) else _ws(rest))


# NURS 211 (S791 trial 48627858195) prints its objectives in groups: "THEORY OBJECTIVES: I. OPERATIONALIZE THE NURSING
# PROCESS AND USE CRITICAL" / "THINKING SKILLS TO PROMOTE HOMEOSTASIS", then "II. ASSUME ROLE AS COMMUNICATOR", and
# "CLINICAL OBJECTIVES: I. ..." again, each group (and each clinical sub-list) numbering its items from 1. The heading's
# second line of capitals is the heading's, never the next section's; the list splits at each Roman heading, the heading
# set apart as a group, and inside a group an item closes at the next number in order or at a 1. that starts the next
# sub-list, whichever is printed first. Before this the read stopped at the heading's second line and filed none of its
# 94 objectives.
SM_GROUP_LINE = re.compile(r"^\s*(?:[A-Z]+\s+OBJECTIVES\s*:\s*)?[IVX]{1,5}\.\s+[A-Z][A-Z ,'’()/&-]*$")
SM_GROUP = re.compile(r"(?:\b[A-Z]+\s+OBJECTIVES\s*:\s*)?(?<![A-Za-z.])([IVX]{1,5})\.\s+(?=[A-Z]{2,}\b)")
SM_GROUP_HEAD = re.compile(r"^(?:[A-Z][A-Z,'’()/&-]*\s+)+(?=[A-Z][a-z]|$)")


def san_mateo_restart_items(run: str) -> tuple[list[str], str]:
    """(items, unclosed) of a group whose sub-lists each number from 1: as san_mateo_items, and a 1. printed after
    words and before the next number in order closes an item and starts the next sub-list."""
    items, pos, k = [], 0, 1
    while True:
        mk = re.compile(r"(?<!\d)%d\.(?!\d)" % k).search(run, pos)
        m1 = re.compile(r"(?<!\d)1\.(?!\d)").search(run, pos) if k > 1 else None
        ok_k = bool(mk) and bool(re.search(r"[A-Za-z]", run[pos:mk.start()]))
        ok_1 = bool(m1) and bool(re.search(r"[A-Za-z]", run[pos:m1.start()]))
        m = m1 if ok_1 and (not ok_k or m1.start() < mk.start()) else (mk if ok_k else None)
        if not m:
            break
        items.append(_ws(run[pos:m.start()]))
        pos, k = m.end(), (2 if m is m1 else k + 1)
    rest = run[pos:].strip()
    return items, ("" if SM_SECTION_NUMBERS.match(rest) else _ws(rest))


def san_mateo_grouped_items(run: str) -> tuple[list[str], str, list[str]]:
    """(items, unclosed, group headings) of a list printed under Roman headings (SM_GROUP, two or more); a list with
    fewer is san_mateo_items' with no groups."""
    heads = list(SM_GROUP.finditer(run))
    if len(heads) < 2:
        items, rest = san_mateo_items(run)
        return items, rest, []
    items, rests, groups = [], [], []
    pre = run[:heads[0].start()]
    if re.search(r"[A-Za-z]", pre):
        got, rest = san_mateo_items(pre)
        items += got
        rests += [rest] if rest else []
    for i, h in enumerate(heads):
        chunk = run[h.end():heads[i + 1].start() if i + 1 < len(heads) else len(run)].strip()
        head = SM_GROUP_HEAD.match(chunk)
        groups.append(_ws("%s %s" % (h.group(0).strip(), head.group(0) if head else "")))
        got, rest = san_mateo_restart_items(chunk[head.end():] if head else chunk)
        items += got
        rests += [rest] if rest else []
    return items, " | ".join(rests), groups


def _same_text(a: str, b: str) -> bool:
    import difflib
    def norm(s):
        return " ".join(re.findall(r"[a-z0-9]+", (s or "").lower()))
    return difflib.SequenceMatcher(None, norm(a), norm(b)).ratio() >= SAME_TEXT_RATIO


def term_before(term: str | None, cutoff: tuple[int, int] = OLD_TERM_CUTOFF) -> bool:
    m = TERM.search(term or "")
    return bool(m) and (int(m.group(2)), TERM_ORDER[m.group(1).lower()]) < cutoff


def san_mateo_pdf_parse(pages: list[str]) -> dict:
    """A San Mateo outline's SLOs and objectives from its PDF text, in the row fields pdf_parse files, with the
    Effective Term, whether the objectives repeat the SLOs, and the flag on an outline in effect before Fall 2019."""
    text = "\n".join(pages or [])
    lines = text.split("\n")
    slo_printed, lead, slo_run = san_mateo_section(lines, SM_SLO_HEAD)
    outcomes, slo_open = san_mateo_items(san_mateo_pages(slo_run, SM_SLO_SECTION))
    obj_printed, obj_lead, obj_run = san_mateo_section(lines, SM_OBJ_HEAD)
    obj_run = san_mateo_pages(obj_run, SM_OBJ_SECTION)
    objectives, obj_open, obj_groups = san_mateo_grouped_items(obj_run)
    term, approved, code = SM_TERM.search(text), SM_APPROVED.search(text), SM_CODE.search(text)
    term = re.sub(r"\s+", " ", term.group(1)) if term else None
    same = bool(outcomes) and len(outcomes) == len(objectives) and all(
        _same_text(a, b) for a, b in zip(outcomes, objectives))
    out = {"shape": "list" if len(outcomes) > 1 else ("paragraph" if outcomes else "none"),
           "heading": "Student Learning Outcome(s) (SLO's)" if slo_printed else None, "lead": lead if outcomes else None,
           "outcomes": outcomes, "maps_to": None, "parsed_from": "pdf",
           "fingerprint": fingerprint(outcomes) if outcomes else None,
           "objectives": objectives, "objectives_heading": "Specific Instructional Objectives" if objectives else None,
           "objectives_lead": obj_lead if objectives else None,
           "objectives_fingerprint": fingerprint(objectives) if objectives else None,
           "objectives_same_as_slos": same, "effective_term": term,
           "approval_date": approved.group(1) if approved else None,
           "code_printed": index_mod.norm_code(code.group(1)) if code else None}
    if obj_groups:
        out["objectives_groups"] = obj_groups
    unparsed = objectives_unparsed_why(obj_printed, obj_run, objectives)
    if unparsed:
        out["objectives_why"] = unparsed
    if slo_open or obj_open:
        # A list whose last item's number is not in the text read (a page the read did not get): named, not counted. The
        # row keeps the text, for the reader's fix: 200 characters of it cut MUS 131's fourth outcome short (S881).
        left = (("outcomes", slo_open), ("objectives", obj_open))
        out["unclosed"] = {k: ORIGINATOR.sub("", v)[:SM_OPEN_KEPT] for k, v in left if v}
    if not outcomes:
        out[_no_slo_key(objectives)] = ("the SLO heading printed no item closed by its number" if slo_printed
                           else "the outline printed no Student Learning Outcome(s) heading")
    if not slo_printed or not obj_printed:
        # The lines that name a list, for a heading this reader does not know; never a line with a person on it.
        out["lines_naming_a_list"] = [_ws(x)[:120] for x in lines if re.search(r"outcome|objective|\bSLOs?\b", x, re.I)
                                      and "@" not in x and not ORIGINATOR.search(x)][:8]
    return out


# Each college's parser, its public-source flag and its confidence (S791's brief; S790's plan on #4449): Cuyamaca 85
# (the college's own outline of record, both lists numbered and headed alike on every sample); Sierra 70 (the catalog's
# outline page, its lecture and laboratory objectives merged, its empty frames named); San Mateo 60 (the objectives
# repeat the SLOs on 3 of 5 samples, and outlines date from 2016).
# Napa Valley College (www.napavalley.edu, S841): the committee's outline PDFs print "Student Learning Outcomes" and
# "Course Objectives" each alone on its line, a lead ("Upon satisfactory completion of the course, students will be
# able to:"), then "N." items whose wrapped lines run on; the objectives end at "Course Content". Each page after the
# first prints a header line carrying the course's own "SUBJ-NUM:" and a page number, before or after its title
# ("2  ACCT-120: Introduction to Accounting", "ARTS-100: Survey of Studio Arts 3"), which can fall inside a list
# (EDUC 100, ETHS 100, LGBTNC 30 in trial 50455553413), so a line opening with the code and a colon is left out.
NAPA_HOST = "www.napavalley.edu"
NAPA_SLO_HEAD = re.compile(r"^\s*Student\s+Learning\s+Outcomes\s*$")
NAPA_OBJ_HEAD = re.compile(r"^\s*Course\s+Objectives\s*$")
NAPA_END = re.compile(r"^\s*(?:Student\s+Learning\s+Outcomes|Course\s+Objectives|Course\s+Content|Methods\s+of\s+"
                      r"Instruction|Methods\s+of\s+Evaluation|Assignments|SECTION\s+[A-Z]\b.*)\s*$")
NAPA_ITEM = re.compile(r"^\s*(\d{1,2})\.\s+(?=\S)")
NAPA_CODE = re.compile(r"^\s*([A-Z]{2,7}-[0-9]{1,4}[A-Z]{0,3}):\s")


def napa_list(lines: list[str], head, page_head) -> tuple[bool, str | None, list[str]]:
    """(printed, lead, items) of the list under this heading, to the next heading (NAPA_END), page headers left out."""
    start = next((i for i, x in enumerate(lines) if head.match(x)), None)
    if start is None:
        return False, None, []
    lead, items = [], []
    for line in lines[start + 1:]:
        if NAPA_END.match(line):
            break
        if not line.strip() or (page_head and page_head(line)):
            continue
        m = NAPA_ITEM.match(line)
        if m:
            items.append(line[m.end():].strip())
        elif items:
            items[-1] = _pdf_join(items[-1], line.strip())
        else:
            lead.append(line.strip())
    return True, (_ws(" ".join(lead)) or None), [x for x in (_ws(y) for y in items) if x]


def napa_pdf_parse(pages: list[str]) -> dict:
    """A Napa Valley outline's SLOs and objectives from every page of its PDF, in the row fields pdf_parse files."""
    lines = "\n".join(pages or []).split("\n")
    code = next((NAPA_CODE.match(x).group(1) for x in lines if NAPA_CODE.match(x)), None)
    page_head = None
    if code:
        own = re.compile(r"^\s*(?:\d{1,3}\s+)?" + re.escape(code) + r":\s")
        page_head = own.match
    obj_printed, obj_lead, objectives = napa_list(lines, NAPA_OBJ_HEAD, page_head)
    slo_printed, lead, outcomes = napa_list(lines, NAPA_SLO_HEAD, page_head)
    out = {"shape": "list" if len(outcomes) > 1 else ("paragraph" if outcomes else "none"),
           "heading": "Student Learning Outcomes" if slo_printed else None, "lead": lead if outcomes else None,
           "outcomes": outcomes, "maps_to": None, "parsed_from": "pdf",
           "fingerprint": fingerprint(outcomes) if outcomes else None,
           "objectives": objectives, "objectives_heading": "Course Objectives" if objectives else None,
           "objectives_lead": obj_lead if objectives else None,
           "objectives_fingerprint": fingerprint(objectives) if objectives else None,
           "code_printed": index_mod.norm_code(code.replace("-", " ")) if code else None}
    unparsed = objectives_unparsed_why(obj_printed, obj_lead or "", objectives)
    if unparsed:
        out["objectives_why"] = unparsed
    if not outcomes:
        out[_no_slo_key(objectives)] = ("the Student Learning Outcomes heading printed no numbered outcome" if slo_printed
                                        else "the outline printed no Student Learning Outcomes heading")
    return out


OUTLINE_READERS = {
    CUY_HOST: {"college": "Cuyamaca College", "parse": "cuyamaca_pdf_parse", "pdf": True,
               "flag": "source_cuyamaca_outline_pdf", "confidence": 85},
    SIERRA_HOST: {"college": "Sierra College", "parse": "sierra_outline_parse", "pdf": False,
                  "flag": "source_sierra_outline_page", "confidence": 70},
    **{h: {"college": "College of San Mateo", "parse": "san_mateo_pdf_parse", "pdf": True,
           "flag": "source_san_mateo_outline_pdf", "confidence": 60} for h in sorted(SM_HOSTS)},    NAPA_HOST: {"college": "Napa Valley College", "parse": "napa_pdf_parse", "pdf": True,
                "flag": "source_napa_valley_outline_pdf", "confidence": 85},
}


def outline_reader(report: str | None) -> dict | None:
    return OUTLINE_READERS.get(urllib.parse.urlparse(report or "").netloc.lower())


def outline_reader_parse(row: dict, text: str) -> dict:
    """The row parsed by its college's own outline parser (OUTLINE_READERS) from the page's text, with the college's
    flag and confidence; a row from any other host, one that did not answer 200, or one with no text comes back as
    it was. An empty frame keeps why_none, so the load lists it among its skips."""
    spec = outline_reader(row.get("report"))
    if not spec or row.get("status") != 200 or not (text or "").strip():
        return row
    parse = globals()[spec["parse"]]
    got = parse([text]) if spec["pdf"] else parse(text)
    flags = [spec["flag"]]
    if spec["parse"] == "san_mateo_pdf_parse" and term_before(got.get("effective_term")):
        flags.append(OLD_TERM_FLAG)
    if got.get("objectives_why"):
        flags.append(UNPARSED_FLAG)
    out = {k: v for k, v in row.items() if k not in ("why_none", "no_slos_why", "unclosed", "groups", "objectives_why")}
    return {**out, **got, "confidence": spec["confidence"], "flags": flags}


def outline_reader_counts(rows: list[dict]) -> dict:
    """What a read of an OUTLINE_READERS host filed, every row counted once: with SLOs, objectives only, an empty frame,
    no list, or not answering 200, each with its reason, so nothing drops without a count."""
    out = {"rows": len(rows), "with_slos": 0, "objectives_only": 0, "empty_frame": 0, "no_list": 0, "not_200": 0,
           "unclosed": 0, "before_2019": 0, "objectives_unparsed": 0, "objectives_unparsed_codes": [], "skips": {}}
    for r in rows:
        if r.get("status") != 200:
            out["not_200"] += 1
            why = "status %s" % r.get("status")
        elif r.get("shape") == "empty_frame":
            out["empty_frame"] += 1
            why = "empty_frame"
        elif r.get("outcomes"):
            out["with_slos"] += 1
            why = None
        elif r.get("objectives"):
            out["objectives_only"] += 1
            why = None
        else:
            out["no_list"] += 1
            why = r.get("why_none") or "no SLOs and no objectives"
        out["unclosed"] += 1 if r.get("unclosed") else 0
        out["before_2019"] += 1 if OLD_TERM_FLAG in (r.get("flags") or []) else 0
        if r.get("objectives_why"):
            # Not a skip: the row files its SLOs; its objectives are named as unread, never a quiet 0.
            out["objectives_unparsed"] += 1
            out["objectives_unparsed_codes"].append(r.get("code"))
        if why:
            out["skips"][why] = out["skips"].get(why, 0) + 1
    return out


ORIGINATOR = re.compile(r"\s*(?:Course\s+)?Originator\s*:.*$", re.I | re.M)


def outline_page_text(report: str | None, text: str) -> str:
    """What a trial files of an OUTLINE_READERS page for the count by eye: the text with its originator's name left out
    (San Mateo's outlines end "Course Originator: <name>"); every other host's text comes back as it was."""
    if elcamino.on_host(report):
        return elcamino.filed_text(text)
    return ORIGINATOR.sub("", text or "") if outline_reader(report) else text


OUTLINE_PARTS = ("_no_slo_key", "cuyamaca_list", "cuyamaca_pdf_parse", "sierra_empty_frame", "sierra_items", "sierra_section",
                 "sierra_unnumbered_objectives", "objectives_unparsed_why", "sierra_outline_parse", "san_mateo_section",
                 "san_mateo_number", "san_mateo_letter", "san_mateo_page_join", "san_mateo_pages", "san_mateo_inner_close",
                 "san_mateo_marked", "san_mateo_items", "san_mateo_restart_items", "san_mateo_grouped_items", "_same_text",
                 "term_before",
                 "san_mateo_pdf_parse", "outline_reader", "outline_reader_parse")
OUTLINE_PATTERNS = ("CUY_PAGE_HEAD", "CUY_OBJ_HEAD", "CUY_SLO_HEAD", "CUY_HEAD", "CUY_ITEM", "CUY_APPROVED",
                    "SIERRA_DESCRIPTION", "SIERRA_SLO_HEAD", "SIERRA_SLO_ITEM", "SIERRA_OBJ_HEAD", "SIERRA_OBJ_ITEM",
                    "SIERRA_OBJ_END", "SIERRA_SLO_END", "SIERRA_TERM_HEAD", "TERM", "ITEM_ENDED", "SM_SLO_HEAD",
                    "SM_OBJ_HEAD", "SM_HEAD", "SM_LEAD", "SM_SECTION_NUMBERS", "SM_TERM", "SM_APPROVED", "SM_CODE",
                    "SIERRA_ROMAN_ITEM", "SIERRA_LETTER_ITEM", "SIERRA_LEAD", "SM_GROUP_LINE", "SM_GROUP", "SM_GROUP_HEAD",
                    "SM_ANY_NUMBER", "SM_RUNS_ON", "SM_SENTENCE_END", "SM_SECOND_LIST")


# A host that asks a read to stop at its first refusal (COBIx on #4474: stop at any 401, 403, 429 or challenge).
# The three S791 outline readers stop the same way (COBIx's note 2 on #4527, before their first full read).
STOP_AT_REFUSAL_HOSTS = {"www.cos.edu", "www.cuyamaca.edu", "catalog.sierracollege.edu", "collegeofsanmateo.edu",
                         "www.collegeofsanmateo.edu", "chaffey.curriqunet.com", srweb.HOST, "www.mtsac.edu"}
REFUSALS = (401, 403, 429)
STOP_AT_REFUSAL_HOSTS |= {elcamino.HOST, word.HOST}
# The S881 SLO rereads stop there too, and at a sign-in page. Each of the 9,360 outlines these five hosts gave answered
# 200 at the address asked, so a refusal is news for the person who started the read.
STOP_AT_REFUSAL_HOSTS |= {"sac.curriqunet.com", "rccd.curriqunet.com", "riohondo.curriqunet.com", "frc.curriqunet.com",
                          "lan.curriqunet.com"}
# So do the hosts of the second round: the outlines of 148 courses on Active programs that hold neither SLOs nor objectives.
STOP_AT_REFUSAL_HOSTS |= {h + ".curriqunet.com" for h in ("imperial", "madera", "clovis", "victorvalley", "laspositas", "reedley",
                                                          "saddleback", "chabot", "hancockcollege", "cuesta", "sdccd",
                                                          "craftonhills", "shasta")}
STOP_AT_REFUSAL_HOSTS |= {"ccsf.curricunet.com", "catalog.cccd.edu", "lbcc-public.courseleaf.com", "api-prod.elumenapp.com"}
# And those of the fourth, which asks for 118 more outlines that no read had opened. Of the 4,186 outlines these four hosts
# gave, 4,182 answered 200 at the address asked, and four of Delta's answered 500.
STOP_AT_REFUSAL_HOSTS |= {"evc.curriqunet.com", "sbcc.curriqunet.com", "palomar.curriqunet.com", "delta.curricunet.com"}
# A refusal in a row's access: the PDF readers' three words, then the browser's two (cor.access_of).
REFUSED_ACCESS = ("blocked", "challenge", "robots_disallow", "refused", "sign_in")


# One outline report has two address forms on a curriQunet host: Report/Course/GetReport/6758?reportId=358 and
# DynamicReports/AllFieldsReportByEntity/6758?entityType=Course&reportId=358.
OUTLINE_REPORT = re.compile(r"/(?:report/course/getreport|dynamicreports/allfieldsreportbyentity)/(\d+)$")


def same_report(asked, landed) -> bool:
    """Whether the host answered with the very report asked for at its other address form: the same course and report ids
    on the same host (Rio Hondo, read 53169692961: the outline of KINA 151 answered 200, and the read took it for a no)."""
    one, other = (OUTLINE_REPORT.search(u.path) for u in (asked, landed))
    ids = [urllib.parse.parse_qs(u.query).get("reportid") for u in (asked, landed)]
    return bool(one and other and one.group(1) == other.group(1) and ids[0] and ids[0] == ids[1] and asked.netloc == landed.netloc)


def refused(row: dict) -> bool:
    asked, landed = (urllib.parse.urlparse((row.get(k) or "").lower()) for k in ("report", "final_url"))
    # A curriQunet host sends an outline the public may not read to its front page, where the sign-in form is.
    sent_away = (asked.netloc.endswith((".curriqunet.com", ".curricunet.com")) and bool(landed.path) and landed.path != asked.path
                 and not same_report(asked, landed))
    return asked.netloc in STOP_AT_REFUSAL_HOSTS and (row.get("status") in REFUSALS or sent_away
                                                      or row.get("access") in REFUSED_ACCESS)


# Chaffey College's course outlines (S793; Sam, 2026-12-11, in session: "build the Chaffey outline reader from #4411
# ... Read report 225 (HTML) with report 1225 (PDF) as the fallback, plain GETs on chaffey.curriqunet.com with an
# identifying user agent, and stop on any 403. Load both SLOs and objectives, flag the '(ACES-ILO: …)' lines as
# institutional outcomes rather than course SLOs, and skip and note the 6 Historical entries."). Courses' source check
# of 2026-12-10 (cobix/handoff-20261210, handoffs/20261210/courses/chaffey_slo/) found SLOs on 30 of 30 sampled Active
# outlines; COBIx's plain GETs on #4411 found robots.txt answering 404 (no rules), 87 subject nodes and 889 catalog
# entities, 883 Active and 6 Historical.
#
# The read makes plain GETs only (urllib, CHAFFEY_UA, the read's delay before each), never a browser, and stops the
# whole read at the first 401, 403 or 429 from the host, filing what it read. The course list is the public catalog's:
# the subject nodes under CHAFFEY_SUBJECTS, then each subject's page, whose course entries carry
# data-presentation-entity-id (the CourseId) and data-presentation-entity-status-base. Every Active entry is read, not
# only the codes the loaded program records name: a code no record names loads for the college under the loader's
# not_in_program_records flag (college_from_file). A Historical entry, a second Active entry for one code (the newest
# CourseId is read) and an entry whose code does not parse are never read; each is listed with its reason in the
# read's not_read and printed.
#
# The parse (chaffey_outline_parse) reads report 225's HTML by its h3 sections: the objectives are the field labels
# under "Course Objectives" (lettered sub-parts sit inside one entry, so entries are counted), the SLOs the list items
# under "Student Learning Outcomes". When report 225 does not answer 200 or prints neither list, report 1225 (the same
# outline as a PDF) is read in its place (chaffey_pdf_parse). A line that ends "(ACES-ILO: <outcome>)" aligns the
# course to one of Chaffey's institutional outcomes (Academic, Community and Employability Skills); it is kept as
# printed in institutional_outcomes, never among the course's SLOs, and the row carries CHAFFEY_ACES_FLAG.
# course_outcomes.kind holds slo or objective alone and no column holds an institutional outcome, so those lines stay
# in the filed read and load as no row (a kind for them is a schema decision). Each row carries the public-source flag
# and its 0-100 confidence (Sam, 2026-12-01, "Load, don't hold"). These parts join Chaffey's fingerprint alone
# (d-lan-parse-parts-in-lan-fingerprint-only-s703): the shared parser, its STOP list and REPORTS_WITHOUT_OBJECTIVES are
# as they were.
CHAFFEY_HOST = "chaffey.curriqunet.com"
CHAFFEY_SLUG = "chaffey"
CHAFFEY_COLLEGE = "Chaffey College"
CHAFFEY_ROOT = "https://" + CHAFFEY_HOST
CHAFFEY_CATALOG, CHAFFEY_SUBJECTS = 718, 20090
CHAFFEY_NAV = CHAFFEY_ROOT + "/Catalog/_getNavigation?id=%d&parentId=%d"
CHAFFEY_PAGE = CHAFFEY_ROOT + "/Catalog/_getPage?catalogId=%d&id=%d"
CHAFFEY_REPORT = CHAFFEY_ROOT + "/DynamicReports/AllFieldsReportByEntity/%d?entityType=Course&reportId=225"
CHAFFEY_PDF_REPORT = CHAFFEY_ROOT + "/DynamicReports/AllFieldsReportByEntity/%d?entityType=Course&reportId=1225"
CHAFFEY_UA = "Mozilla/5.0 (compatible; %s)" % census.UA_SUFFIX
CHAFFEY_FLAG, CHAFFEY_CONFIDENCE = "source_chaffey_outline_report", 90
CHAFFEY_PDF_FLAG, CHAFFEY_PDF_CONFIDENCE = "source_chaffey_outline_pdf", 85
CHAFFEY_ACES_FLAG = "aces_ilo_lines_split_out"
CHAFFEY_SLO_HEAD, CHAFFEY_OBJ_HEAD = "Student Learning Outcomes", "Course Objectives"
CHAFFEY_ACES = re.compile(r"\(\s*ACES[-\s]*ILO\s*:\s*([^()]*?)\s*\)\s*\.?\s*$", re.I)
# The PDF's text (pypdf): the headings alone on their lines, each item "N. text" or "N.text", wrapped lines following.
# pypdf can print a list's later items after the next heading (ACCTG 1B, id 8651: objectives 5 to 10 follow the SLOs),
# so an item joins the list whose next number it is, the list the item before it joined first.
CHAFFEY_PDF_ITEM = re.compile(r"^\s*(\d{1,2})\.\s*(?=\S)")
CHAFFEY_PDF_END = re.compile(r"^\s*(?:Course Content|Methods of|Class Assignments|Course Materials|State Discipline|"
                             r"Codes/Dates|DE Addendum)\b")
CHAFFEY_ENTITY_TITLE = re.compile(r"^\s*(.+?)\s+-\s+(.+?)\s*$")
# A code as Chaffey prints it at the start of an entry ("ACCTG 1A", "ENGL C1000", "IET 484ABCD": a repeatable course's
# letters run past the three the shared norm_code takes, so its own pattern reads the code first).
CHAFFEY_CODE = re.compile(r"^\s*([A-Z][A-Z&/]{0,9})[ \-]+([A-Z]?\d{1,4}[A-Z]{0,6}(?:\.\d{1,2})?)(?![A-Za-z0-9])")


class ChaffeyRefused(Exception):
    """The host answered 401, 403 or 429: the read stops."""


def chaffey_code(text: str) -> str | None:
    """The course code an entry or a report title opens with; else the code the shared pattern finds before the
    entry's first " - " (never one from its units or hours); else None, and the entry is listed as not read."""
    m = CHAFFEY_CODE.match((text or "").upper())
    if m:
        return "%s %s" % (m.group(1), m.group(2))
    head = CHAFFEY_ENTITY_TITLE.match(text or "")
    return index_mod.norm_code(head.group(1)) if head else None


def chaffey_sections(page_html: str) -> dict:
    """Each h3 heading the report prints, with the nodes its section holds after the heading's own row."""
    tree = _Tree()
    tree.feed(page_html or "")
    out: dict = {}
    for h in tree.root.find(lambda n: n.tag == "h3"):
        box = h
        while box is not None and not _has_class(box, "meta-section"):
            box = box.parent
        if box is None:
            continue
        body, seen = [], False
        for k in box.kids:
            if isinstance(k, str):
                continue
            if k is h or any(x is h for x in k.find(lambda n: n.tag == "h3")):
                seen = True
                continue
            if seen:
                body.append(k)
        out.setdefault(_ws(h.text()), body)
    return out


def chaffey_split_aces(items: list[str]) -> tuple[list[str], list[dict]]:
    """(the course's own SLOs, the institutional-outcome lines), each as printed and in order."""
    own, ilo = [], []
    for x in items:
        m = CHAFFEY_ACES.search(x)
        if m:
            ilo.append({"text": x, "ilo": m.group(1).strip()})
        else:
            own.append(x)
    return own, ilo


def chaffey_fields(slos: list[str], objectives: list[str], heading_printed: bool, parsed_from: str) -> dict:
    """The row fields the load reads, from the printed SLO lines and objectives."""
    own, ilo = chaffey_split_aces(slos)
    out = {"shape": "list" if len(own) > 1 else ("paragraph" if own else "none"),
           "heading": CHAFFEY_SLO_HEAD if heading_printed else None, "lead": None, "outcomes": own, "maps_to": None,
           "parsed_from": parsed_from, "fingerprint": fingerprint(own) if own else None,
           "institutional_outcomes": ilo,
           "objectives": objectives, "objectives_heading": CHAFFEY_OBJ_HEAD if objectives else None,
           "objectives_lead": None, "objectives_fingerprint": fingerprint(objectives) if objectives else None}
    if not own:
        out[_no_slo_key(objectives)] = (
            "every printed SLO line is an ACES-ILO institutional outcome" if ilo else
            "the SLO heading printed no item" if heading_printed else
            "the outline printed no Student Learning Outcomes heading")
    return out


def chaffey_outline_parse(page_html: str) -> dict:
    """Report 225's SLOs and objectives from its HTML (the h3 sections), with the code and title the report prints."""
    sec = chaffey_sections(page_html)
    slos = []
    for node in sec.get(CHAFFEY_SLO_HEAD) or []:
        lst = next(iter(node.find(lambda n: n.tag in ("ol", "ul"))), None)
        if lst is not None:
            slos = [x for x in (_ws(k.text()) for k in lst.kids if not isinstance(k, str) and k.tag == "li") if x]
            break
    objectives = [x for node in sec.get(CHAFFEY_OBJ_HEAD) or []
                  for x in (_ws(f.text()) for f in node.find(lambda n: _has_class(n, "field-label"))) if x]
    out = chaffey_fields(slos, objectives, CHAFFEY_SLO_HEAD in sec, "html")
    tree = _Tree()
    tree.feed(page_html or "")
    title = next(iter(tree.root.find(lambda n: _has_class(n, "report-entity-title"))), None)
    m = CHAFFEY_ENTITY_TITLE.match(_ws(title.text())) if title is not None else None
    out["code_printed"] = chaffey_code(m.group(1)) if m else None
    out["title_printed"] = m.group(2)[:160] if m else ""
    if out["title_printed"]:
        # The catalog list's entry text runs the title into its TOP-code and transfer lines (trial 48716654993
        # filed "TOP Code: 050200 - Transfer Status: ..." as ACCTG 1A's title); the report prints the title alone.
        out["title"] = out["title_printed"]
    out["sections_printed"] = [h for h in sec if h in (CHAFFEY_SLO_HEAD, CHAFFEY_OBJ_HEAD)]
    return out


def chaffey_pdf_items(lines: list[str]) -> tuple[list[str], list[str], bool]:
    """(objectives, SLOs, whether the SLO heading printed) from report 1225's text: from "Course Objectives" to the
    first heading after the SLOs, each numbered item joining the list whose next number it is, wrapped lines joined to
    the item before them."""
    lists: dict[str, list[str]] = {"obj": [], "slo": []}
    where, cur, slo_head = None, None, False
    for raw in lines:
        s = raw.strip()
        if not s:
            continue
        if s == CHAFFEY_OBJ_HEAD:
            where, cur = "obj", None
            continue
        if s == CHAFFEY_SLO_HEAD:
            where, cur, slo_head = "slo", None, True
            continue
        if where is None:
            continue
        if CHAFFEY_PDF_END.match(s):
            if where == "slo":
                break
            where, cur = None, None
            continue
        m = CHAFFEY_PDF_ITEM.match(s)
        if m:
            n, text = int(m.group(1)), s[m.end():].strip()
            # The list the item before it joined first, then the other: past the SLO heading, a number that only the
            # objectives take next moves the read back to them (8651's objectives 5 to 10 after its six SLOs).
            order = ((cur, "obj" if cur == "slo" else "slo") if cur else ("slo", "obj")) if where == "slo" else ("obj",)
            kind = next((k for k in order if n == len(lists[k]) + 1), None)
            if kind:
                lists[kind].append(text)
                cur = kind
                continue
        if cur:
            lists[cur][-1] = (lists[cur][-1] + " " + s).strip()
    return [_ws(x) for x in lists["obj"]], [_ws(x) for x in lists["slo"]], slo_head


def chaffey_pdf_parse(pages: list[str]) -> dict:
    """Report 1225's SLOs and objectives from its PDF text, in the fields chaffey_outline_parse files."""
    text = "\n".join(pages or [])
    objectives, slos, slo_head = chaffey_pdf_items(text.split("\n"))
    out = chaffey_fields(slos, objectives, slo_head, "pdf")
    first = next((ln.strip() for ln in text.split("\n")[1:4] if CHAFFEY_ENTITY_TITLE.match(ln.strip())), "")
    m = CHAFFEY_ENTITY_TITLE.match(first)
    out["code_printed"] = chaffey_code(m.group(1)) if m else None
    out["title_printed"] = m.group(2)[:160] if m else ""
    if out["title_printed"]:
        out["title"] = out["title_printed"]
    return out


def chaffey_get(url: str, delay_ms: int = 3000) -> tuple[int, bytes, str]:
    """One plain GET with the identifying user agent, after the read's delay: (status, body, content type). A 401, 403
    or 429 raises ChaffeyRefused, so the read stops there."""
    import time
    import urllib.error
    import urllib.request
    time.sleep(delay_ms / 1000.0)
    req = urllib.request.Request(url, headers={"User-Agent": CHAFFEY_UA})
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            got = (resp.status, resp.read(), resp.headers.get("content-type", ""))
    except urllib.error.HTTPError as exc:
        got = (exc.code, b"", exc.headers.get("content-type", "") if exc.headers else "")
    except Exception as exc:
        return 0, str(exc).splitlines()[0][:200].encode(), "error"
    if got[0] in REFUSALS:
        raise ChaffeyRefused("%s answered %s" % (url, got[0]))
    return got


def chaffey_robots(get) -> object | None:
    """The host's robots rules (None when robots.txt answers 404: no rules)."""
    import urllib.robotparser
    status, body, _ = get(CHAFFEY_ROOT + "/robots.txt")
    if status != 200:
        return None
    rp = urllib.robotparser.RobotFileParser()
    rp.parse(body.decode("utf-8", "replace").splitlines())
    return rp


def _json_strings(value) -> list[str]:
    if isinstance(value, str):
        return [value] if "data-presentation-entity-id" in value else []
    if isinstance(value, dict):
        return [s for v in value.values() for s in _json_strings(v)]
    if isinstance(value, list):
        return [s for v in value for s in _json_strings(v)]
    return []


def chaffey_page_entities(page: dict) -> list[dict]:
    """Each course entry one subject page lists: its CourseId, its status, and the code and title its text prints."""
    out, seen = [], set()
    for block in _json_strings(page):
        tree = _Tree()
        tree.feed(block)
        for node in tree.root.find(lambda n: "data-presentation-entity-id" in n.attrs):
            try:
                eid = int(node.attrs.get("data-presentation-entity-id") or "")
            except ValueError:
                continue
            if eid in seen:
                continue
            seen.add(eid)
            text = _ws(node.text())
            code = chaffey_code(text)
            m = CHAFFEY_ENTITY_TITLE.match(text)
            out.append({"course_id": eid, "code": code, "title": (m.group(2) if m else text)[:160],
                        "status": node.attrs.get("data-presentation-entity-status-base")
                                  or node.attrs.get("data-status-base"),
                        "entity_type_id": node.attrs.get("data-presentation-entity-type-id")})
    return out


def chaffey_courses(get, record_codes: set[str]) -> tuple[list[dict], list[dict], dict]:
    """(the courses to read, the entries not read with each reason, the list's counts) from the public catalog."""
    rp = chaffey_robots(get)
    allowed = (lambda u: True) if rp is None else (lambda u: rp.can_fetch(census.UA_TOKEN, u))
    nav_url = CHAFFEY_NAV % (CHAFFEY_CATALOG, CHAFFEY_SUBJECTS)
    if not allowed(nav_url):
        raise SystemExit("%s: robots.txt disallows the subject list" % CHAFFEY_HOST)
    status, body, _ = get(nav_url)
    if status != 200:
        raise SystemExit("%s: the subject list answered %s" % (CHAFFEY_HOST, status))
    navs = json.loads(body.decode("utf-8", "replace")).get("navs") or []
    entities, failed = [], []
    for nav in navs:
        url = CHAFFEY_PAGE % (CHAFFEY_CATALOG, int(nav["id"]))
        status, body, _ = get(url) if allowed(url) else (0, b"", "robots")
        if status != 200:
            failed.append({"subject": nav.get("text"), "node": nav.get("id"), "why": "subject page answered %s" % status})
            continue
        for e in chaffey_page_entities(json.loads(body.decode("utf-8", "replace"))):
            entities.append({**e, "subject": nav.get("text"), "node": nav.get("id")})
    if not entities:
        raise SystemExit("%s: %d subject pages listed no course entry (data-presentation-entity-id); nothing is read"
                         % (CHAFFEY_HOST, len(navs)))
    by_id: dict[int, dict] = {}
    for e in entities:
        by_id.setdefault(e["course_id"], e)
    active, not_read = {}, []
    for e in sorted(by_id.values(), key=lambda x: -x["course_id"]):
        if (e.get("status") or "").lower() != "active":
            not_read.append({**e, "why": "catalog status %s" % (e.get("status") or "not printed")})
        elif not e.get("code"):
            not_read.append({**e, "why": "the catalog entry's text gives no course code"})
        elif e["code"] in active:
            not_read.append({**e, "why": "a second Active entry for %s; CourseId %d is read"
                                         % (e["code"], active[e["code"]]["course_id"])})
        else:
            active[e["code"]] = e
    courses = []
    for code in sorted(active):
        e = active[code]
        url = CHAFFEY_REPORT % e["course_id"]
        if not allowed(url):
            not_read.append({**e, "why": "robots.txt disallows the outline"})
            continue
        courses.append({"code": code, "title": e.get("title"), "course_id": e["course_id"], "report": url,
                        "named_by": [CHAFFEY_SLUG] if code in record_codes else [],
                        "college_from_file": True, "college": CHAFFEY_COLLEGE})
    counts = {"subjects": len(navs), "subject_pages_failed": failed, "entities": len(by_id),
              "by_status": {s: sum(1 for e in by_id.values() if (e.get("status") or "not printed") == s)
                            for s in sorted({e.get("status") or "not printed" for e in by_id.values()})},
              "to_read": len(courses), "not_read": len(not_read),
              "named_by_records": sum(1 for c in courses if c["named_by"])}
    return courses, not_read, counts


def chaffey_listed(get, courses: list[dict]) -> tuple[list[dict], list[dict], dict]:
    """(the courses to read, those not read with each reason, the counts) of a short list the host's index gave: robots
    first, and no catalog page (S881)."""
    rp = chaffey_robots(get)
    out, not_read = [], []
    for c in courses:
        if rp is not None and not rp.can_fetch(census.UA_TOKEN, c["report"]):
            not_read.append({**c, "why": "robots.txt disallows the outline"})
        else:
            out.append({**c, "college_from_file": True, "college": CHAFFEY_COLLEGE})
    return out, not_read, {"to_read": len(out), "not_read": len(not_read),
                           "named_by_records": sum(1 for c in out if c.get("named_by"))}


def chaffey_html_text(page_html: str) -> str:
    """A report page's lines as a reader sees them, for a trial's page file."""
    tree = _Tree()
    tree.feed(re.sub(r"(?is)<(script|style)\b.*?</\1>", "", page_html or ""))
    blocks = {"div", "p", "li", "h1", "h2", "h3", "h4", "tr", "br", "ol", "ul", "span"}
    out: list[str] = []

    def walk(node):
        for k in node.kids:
            if isinstance(k, str):
                out.append(k)
            else:
                if k.tag in blocks:
                    out.append("\n")
                walk(k)
                if k.tag in blocks:
                    out.append("\n")
    walk(tree.root)
    lines = (_ws(x) for x in "".join(out).split("\n"))
    return "\n".join(x for x in lines if x) + "\n"


def chaffey_read_one(get, course: dict) -> tuple[dict, str, bytes]:
    """One course: report 225's HTML parsed, or report 1225's PDF when 225 does not answer 200 or prints neither
    list. Returns (the row, the HTML read, the PDF read)."""
    status, body, ctype = get(course["report"])
    page_html = body.decode("utf-8", "replace") if status == 200 else ""
    row = {**course, "status": status, "final_url": course["report"], "access": "ok" if status == 200 else "unreachable",
           "chars": len(page_html), "html_chars": len(page_html), "text_cut": False, "html_cut": False,
           "offered_at": None}
    if status == 200:
        row.update(chaffey_outline_parse(page_html))
    if status == 200 and (row.get("outcomes") or row.get("institutional_outcomes") or row.get("objectives")):
        return {**row, "confidence": CHAFFEY_CONFIDENCE, "flags": chaffey_flags(row, CHAFFEY_FLAG)}, page_html, b""
    pdf_url = CHAFFEY_PDF_REPORT % course["course_id"]
    p_status, p_body, p_type = get(pdf_url)
    first = {"report_first": course["report"], "status_first": status}
    if p_status == 200 and p_body[:5] == b"%PDF-":
        import io
        from pypdf import PdfReader
        try:
            pages = [(p.extract_text() or "") for p in PdfReader(io.BytesIO(p_body)).pages]
        except Exception as exc:
            pages, first["error"] = [], str(exc).splitlines()[0][:200]
        got = chaffey_pdf_parse(pages)
        if got.get("outcomes") or got.get("institutional_outcomes") or got.get("objectives"):
            row = {**{k: v for k, v in row.items() if k not in ("why_none", "no_slos_why")}, **first, **got,
                   "report": pdf_url, "final_url": pdf_url, "status": 200, "access": "ok", "pdf_bytes": len(p_body),
                   "pdf_pages": len(pages), "extractor": "pypdf"}
            return ({**row, "confidence": CHAFFEY_PDF_CONFIDENCE, "flags": chaffey_flags(row, CHAFFEY_PDF_FLAG)},
                    page_html, p_body)
    row.update(first, pdf_status=p_status, shape=row.get("shape") or "none", outcomes=row.get("outcomes") or [],
               objectives=row.get("objectives") or [], fingerprint=None)
    row.pop("no_slos_why", None)
    row["why_none"] = ("report 225 answered %s and report 1225 answered %s with no list" % (status, p_status)
                       if status != 200 else
                       "report 225 printed no SLOs or objectives, and report 1225 answered %s with none" % p_status)
    return {**row, "confidence": CHAFFEY_CONFIDENCE, "flags": [CHAFFEY_FLAG]}, page_html, p_body


def chaffey_flags(row: dict, source_flag: str) -> list[str]:
    return [source_flag] + ([CHAFFEY_ACES_FLAG] if row.get("institutional_outcomes") else [])


def chaffey_counts(rows: list[dict]) -> dict:
    """What the read filed, every row counted once, each skip with its reason."""
    out = {"rows": len(rows), "with_slos": 0, "objectives_only": 0, "no_list": 0, "from_pdf": 0,
           "slo_lines": 0, "aces_ilo_lines": 0, "objectives": 0, "skips": {}}
    for r in rows:
        out["slo_lines"] += len(r.get("outcomes") or [])
        out["aces_ilo_lines"] += len(r.get("institutional_outcomes") or [])
        out["objectives"] += len(r.get("objectives") or [])
        out["from_pdf"] += 1 if r.get("parsed_from") == "pdf" else 0
        if r.get("outcomes"):
            out["with_slos"] += 1
        elif r.get("objectives"):
            out["objectives_only"] += 1
        else:
            out["no_list"] += 1
            why = r.get("why_none") or "no SLOs and no objectives"
            out["skips"][why] = out["skips"].get(why, 0) + 1
    return out


CHAFFEY_PARTS = ("chaffey_code", "chaffey_sections", "chaffey_split_aces", "chaffey_fields", "chaffey_outline_parse",
                 "chaffey_pdf_items", "chaffey_pdf_parse", "chaffey_page_entities", "chaffey_courses",
                 "chaffey_read_one", "chaffey_flags")
CHAFFEY_PATTERNS = ("CHAFFEY_ACES", "CHAFFEY_PDF_ITEM", "CHAFFEY_PDF_END", "CHAFFEY_ENTITY_TITLE", "CHAFFEY_CODE")


def chaffey_main(a, get=None, record_codes: set[str] | None = None, out_root: str | None = None, listed=None) -> int:
    """The Chaffey read: the catalog's Active courses, a trial's spread or one part's slice, each filed as read. listed:
    (a short list's courses, what a new-only reread left out), read in the same way with no catalog page asked (S881)."""
    out_root = out_root or OUT_DIR
    delay = a.delay
    get = get or (lambda u: chaffey_get(u, delay))
    if record_codes is None:
        record_codes = set(index_mod.record_codes([CHAFFEY_SLUG])[CHAFFEY_SLUG])
    run = os.environ.get("GITHUB_RUN_ID", "local")
    out_dir = os.path.join(out_root, "trial_%s" % run) if a.trial else os.path.join(out_root, CHAFFEY_SLUG)
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, "read.json" if a.trial else "read_%s_p%dof%d.json" % (run, a.part, a.of))
    rows: list[dict] = []
    head = {"run": run, "index": "catalog:" + CHAFFEY_SLUG, "host": CHAFFEY_ROOT + "/",
            "system": page_system(CHAFFEY_ROOT + "/"), "source_kind": "course_outline", "slugs": CHAFFEY_SLUG,
            "part": a.part, "of": a.of, "collects": list(COR_COLLECTS),
            "objectives_printed": (OBJECTIVES_BY_SYSTEM.get(page_system(CHAFFEY_ROOT + "/")) or {}).get("printed"),
            "parser_fingerprint": parser_fingerprint(CHAFFEY_ROOT + "/"), "user_agent": CHAFFEY_UA}
    if listed:
        head.update({"index": os.path.relpath(a.index, os.path.dirname(HERE))}, **({"new_only": listed[1]} if listed[1] else {}))

    def save(done: bool):
        out = {**head, "at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "complete": done,
               "summary": summarize(rows), "outline_counts": chaffey_counts(rows), "rows": rows}
        with open(path, "w") as f:
            json.dump(out, f, indent=1, ensure_ascii=False)

    try:
        courses, not_read, counts = chaffey_listed(get, listed[0]) if listed else chaffey_courses(get, record_codes)
        for e in not_read:
            print("  not read: %-12s CourseId %s (%s): %s" % (e.get("code") or "-", e.get("course_id"),
                                                             e.get("subject"), e["why"]), flush=True)
        print("catalog: %s" % json.dumps(counts), flush=True)
        todo = spread(courses, a.trial) if a.trial else [c for i, c in enumerate(courses) if i % a.of == a.part - 1]
        head.update(wanted=len(courses), slice=len(todo), catalog=counts, not_read=not_read)
        print("wanted %d courses with an outline; this run reads %d" % (len(courses), len(todo)), flush=True)
        for n, course in enumerate(todo, 1):
            row, page_html, pdf = chaffey_read_one(get, course)
            row = settle_lists(row)
            rows.append(row)
            print("%4d %-12s %s %-9s %d slo %d aces-ilo %d obj%s" % (
                n, course["code"], row["status"], row.get("shape"), len(row.get("outcomes") or []),
                len(row.get("institutional_outcomes") or []), len(row.get("objectives") or []),
                " (pdf)" if row.get("parsed_from") == "pdf" else ""), flush=True)
            if a.trial:
                stem = page_stem(course)
                if page_html:
                    with gzip.open(os.path.join(out_dir, stem + ".html.gz"), "wt") as f:
                        f.write(page_html)
                    with open(os.path.join(out_dir, stem + ".txt"), "w") as f:
                        f.write(chaffey_html_text(page_html))
                if pdf:
                    with open(os.path.join(out_dir, stem + ".pdf"), "wb") as f:
                        f.write(pdf)
            if n % SAVE_EVERY == 0:
                save(False)
    except ChaffeyRefused as exc:
        save(False)
        raise SystemExit("%s: the read stops here, %d row(s) filed" % (exc, len(rows)))
    save(True)
    print("outline counts:", json.dumps(chaffey_counts(rows)))
    print("wrote", os.path.relpath(path, os.path.dirname(HERE)))
    return 0


# Cerritos College prints its courses' outcomes in one report a subject, not in a page a course: the read, its parser,
# its gate and its counts are that module's own (S880).
cerritos_slo = _load("course_outcomes_cerritos", "_course_outcomes_cerritos.py")


def cerritos_main(a) -> int:
    """The Cerritos read: each subject's September 2022 report, asked for by the census's polite reader."""
    from playwright.sync_api import sync_playwright  # runner only
    from _program_requirements_pilot import read_pdf
    with sync_playwright() as p:
        browser, reader = polite_reader(p, a.delay)
        try:
            return cerritos_slo.main(a, lambda url: read_pdf(reader, url, {}),
                                     index_mod.record_codes([cerritos_slo.SLUG])[cerritos_slo.SLUG], settle_lists)
        finally:
            browser.close()


# Cañada College prints its courses' outcomes in two reports a department, and no course outline is open: the read and its
# parser are that module's own (S881).
canada_slo = _load("course_outcomes_canada", "_course_outcomes_canada.py")


def canada_main(a) -> int:
    """The Cañada read: its list page, then each December 2018 report it links, asked for by the census's polite reader."""
    from playwright.sync_api import sync_playwright  # runner only
    from _program_requirements_pilot import read_pdf
    with sync_playwright() as p:
        browser, reader = polite_reader(p, a.delay)
        try:
            return canada_slo.main(a, lambda url: read_pdf(reader, url, {}), reader.load,
                                   index_mod.record_codes([canada_slo.SLUG])[canada_slo.SLUG], settle_lists)
        finally:
            browser.close()


def reparse_chaffey(path: str, folder: str, d: dict) -> int:
    """A Chaffey trial's rows parsed again from the pages it filed (report 225's HTML, or 1225's PDF where the row
    came from it), stamped with the current parser's fingerprint."""
    import io
    for i, row in enumerate(d["rows"]):
        stem = page_stem(row)
        keep = {k: row[k] for k in ("code", "title", "course_id", "report", "named_by", "college_from_file",
                                    "college", "status", "final_url", "access", "report_first", "status_first")
                if k in row}
        if row.get("parsed_from") == "pdf" and os.path.exists(os.path.join(folder, stem + ".pdf")):
            from pypdf import PdfReader
            pages = [(p.extract_text() or "") for p in PdfReader(io.BytesIO(open(os.path.join(folder, stem + ".pdf"),
                                                                                   "rb").read())).pages]
            got = chaffey_pdf_parse(pages)
            flags = chaffey_flags(got, CHAFFEY_PDF_FLAG)
            d["rows"][i] = settle_lists({**keep, **got, "confidence": CHAFFEY_PDF_CONFIDENCE, "flags": flags})
        elif os.path.exists(os.path.join(folder, stem + ".html.gz")):
            got = chaffey_outline_parse(gzip.open(os.path.join(folder, stem + ".html.gz"), "rt").read())
            d["rows"][i] = settle_lists({**keep, **got, "confidence": CHAFFEY_CONFIDENCE,
                                         "flags": chaffey_flags(got, CHAFFEY_FLAG)})
    d["summary"] = summarize(d["rows"])
    d["outline_counts"] = chaffey_counts(d["rows"])
    d["parser_fingerprint"] = parser_fingerprint(d.get("host"))
    d["reparsed_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    with open(path, "w") as f:
        json.dump(d, f, indent=1, ensure_ascii=False)
    print(json.dumps(d["outline_counts"], indent=1))
    return 0


def parser_fingerprint(host: str | None = None) -> str:
    """md5 over the parser's functions' source (_ws among them), its patterns, the census's SLO_HEADING that
    _heads_section reads, the Reader's HTML cap page_html_of reads, and the reports recorded as printing no
    objectives (#3601's second reader: each reaches a parse, so a change to one is another parser). host: a read's
    host (a URL or a netloc); a SECTION_HOSTS host adds the section parts, every other host's is the base alone."""
    import inspect
    g = globals()
    parts = [inspect.getsource(g[n]) for n in PARSER_PARTS if n in g]
    parts += ["%s=%r/%d" % (n, g[n].pattern, g[n].flags) for n in PARSER_PATTERNS if n in g]
    parts.append("cor.SLO_HEADING=%r/%d" % (cor.SLO_HEADING.pattern, cor.SLO_HEADING.flags))
    parts.append("READER_HTML_CAP=%d" % READER_HTML_CAP)
    parts.append(json.dumps(sorted(_OBJ_RECORD.REPORTS_WITHOUT_OBJECTIVES)))
    netloc = (urllib.parse.urlparse(host).netloc if "//" in (host or "") else (host or "")).lower()
    if netloc in PDF_HOSTS:
        parts += ["%s:%s" % (netloc, inspect.getsource(g[n])) for n in PDF_PARTS]
        parts += ["%s=%r/%d" % (n, g[n].pattern, g[n].flags) for n in PDF_PATTERNS]
        parts.append("PDF_SECTIONS=%r" % ((PDF_SLO, PDF_OBJ, PDF_SPO),))
    if netloc == elcamino.HOST:
        parts += elcamino.fingerprint_parts()
    if netloc == word.HOST:
        parts.append(inspect.getsource(word))
    if netloc in PDF_PARSE_HOSTS:
        parts += ["%s:%s" % (netloc, inspect.getsource(g[n])) for n in COS_PARTS]
        parts += ["%s=%r/%d" % (n, g[n].pattern, g[n].flags) for n in COS_PATTERNS]
    if netloc in OUTLINE_READERS:
        parts += ["%s:%s" % (netloc, inspect.getsource(g[n])) for n in OUTLINE_PARTS]
        parts += ["%s=%r/%d" % (n, g[n].pattern, g[n].flags) for n in OUTLINE_PATTERNS]
        parts.append("OUTLINE_READER=%s" % json.dumps(OUTLINE_READERS[netloc], sort_keys=True))
        parts.append("OUTLINE_CONSTANTS=%r" % ((SIERRA_EMPTY_MARK, OLD_TERM_FLAG, OLD_TERM_CUTOFF, SAME_TEXT_RATIO,
                                                UNPARSED_FLAG, ROMAN),))
    if netloc in OBJ_END_BY_HOST:
        parts += ["%s:%s" % (netloc, inspect.getsource(g[n])) for n in OBJ_END_PARTS]
        parts.append("OBJ_END=%r/%d" % (OBJ_END_BY_HOST[netloc].pattern, OBJ_END_BY_HOST[netloc].flags))
    if netloc in SLO_END_BY_HOST:
        parts += ["%s:%s" % (netloc, inspect.getsource(g[n])) for n in SLO_END_PARTS]
        parts.append("SLO_END=%r/%d" % (SLO_END_BY_HOST[netloc].pattern, SLO_END_BY_HOST[netloc].flags))
    if netloc in LIST_AFTER_HEADING_TENANTS:
        parts += ["%s:%s" % (netloc, inspect.getsource(g[n])) for n in LIST_AFTER_HEADING_PARTS]
    if netloc in OWN_CARDS_TENANTS:
        parts += ["%s:%s" % (netloc, inspect.getsource(g[n])) for n in OWN_CARDS_PARTS]
        parts += ["%s=%s" % (n, g[n].pattern) for n in ("EL_REQUISITES", "EL_OBJ_HEAD")]
    if netloc in WRAP_JOIN_HOSTS:
        parts += ["%s:%s" % (netloc, inspect.getsource(g[n])) for n in WRAP_JOIN_PARTS]
        parts += ["%s=%r/%d" % (n, g[n].pattern, g[n].flags) for n in WRAP_JOIN_PATTERNS]
        parts.append("WRAP_LONG_LINE=%d" % WRAP_LONG_LINE)
    if netloc in OBJ_INLINE_HEAD_BY_HOST:
        parts += ["%s:%s" % (netloc, inspect.getsource(g[n])) for n in OBJ_INLINE_HEAD_PARTS]
        parts.append("OBJ_INLINE_HEAD=%r/%d" % (OBJ_INLINE_HEAD_BY_HOST[netloc].pattern, OBJ_INLINE_HEAD_BY_HOST[netloc].flags))
    if netloc in SLO_HEAD_BY_HOST:
        parts += ["%s:%s" % (netloc, inspect.getsource(g[n])) for n in SLO_HEAD_PARTS]
        parts.append("SLO_HEAD=%r/%d" % (SLO_HEAD_BY_HOST[netloc].pattern, SLO_HEAD_BY_HOST[netloc].flags))
    if netloc in NUMBERED_OUTLINE_HOSTS:
        parts += ["%s:%s" % (netloc, inspect.getsource(g[n])) for n in NUMBERED_OUTLINE_PARTS]
        parts += ["%s=%r/%d" % (n, g[n].pattern, g[n].flags) for n in NUMBERED_OUTLINE_PATTERNS]
    if netloc in TEMPLATE_BY_HOST:
        parts += ["%s:%s" % (netloc, inspect.getsource(g[n])) for n in TEMPLATE_PARTS]
        parts.append("TEMPLATE=%s" % json.dumps(TEMPLATE_BY_HOST[netloc], sort_keys=True))
    if netloc == CHAFFEY_HOST:
        parts += ["%s:%s" % (netloc, inspect.getsource(g[n])) for n in CHAFFEY_PARTS]
        parts += ["%s=%r/%d" % (n, g[n].pattern, g[n].flags) for n in CHAFFEY_PATTERNS]
        parts.append("CHAFFEY=%r" % ((CHAFFEY_FLAG, CHAFFEY_CONFIDENCE, CHAFFEY_PDF_FLAG, CHAFFEY_PDF_CONFIDENCE,
                                     CHAFFEY_ACES_FLAG, CHAFFEY_SLO_HEAD, CHAFFEY_OBJ_HEAD),))
    if netloc == srweb.HOST:
        parts += srweb.fingerprint_parts()
    if netloc in SECTION_HOSTS:
        parts += ["%s:%s" % (netloc, inspect.getsource(g[n])) for n in SECTION_PARTS]
        parts += ["%s=%r/%d" % (n, g[n].pattern, g[n].flags) for n in SECTION_PATTERNS]
        parts.append("SECTION_BLOCKS=%r outcomes_only=%r OUTCOMES_ONLY_KEYS=%r" % (
            sorted(SECTION_BLOCKS), netloc in OUTCOMES_ONLY_HOSTS, OUTCOMES_ONLY_KEYS))
    return hashlib.md5("\n".join(parts).encode()).hexdigest()


def recall_key(row: dict) -> str:
    """The key a trial row is counted under: its code, and on a shared-code host its code and the college its page
    prints ("ART 001 | Laney College"), since one code there is two to four colleges' pages (S703)."""
    if row.get("row_college"):
        return "%s | %s" % (row["code"], row.get("college_printed") or "no college printed")
    return row["code"]


def rows_recall(path: str, out_dir: str = OUT_DIR, host: str | None = None) -> dict:
    """Each counted trial row's {"slo": n, "objective": n}, read off the page apart from the parser, against the
    outcomes and objectives the row filed. Wrong: a row not filed, read from a host other than the gate's, not
    answering 200, reaching a cap, or with a count that names no source. Not ok: a trial filed by another parser, or
    one that parsed outcomes (at an objectives-only host, objectives) on fewer than half its pages, whatever the
    counts. host: the gate's host; by default the one RECALL_BY_HOST names for path, so a trial of another host's
    pages never passes this host's gate (#3601)."""
    if host is None:
        host = next((h for h, p in recall_files() if os.path.abspath(p) == os.path.abspath(path)), None)
    def refuse(why, pages=0, right=0, wrong=()):
        return {"pages": pages, "right": right, "wrong": list(wrong), "ok": False, "why": why}
    if not os.path.exists(path):
        return refuse("no counted rows filed yet")
    want = json.load(open(path))
    trial = os.path.join(out_dir, "trial_%s" % want["trial"], "read.json")
    if not os.path.exists(trial):
        return refuse("trial %s is not filed" % want["trial"])
    filed = json.load(open(trial))
    # A count that names its colleges passes only for a trial of those colleges' pages: on a shared host the host check
    # below cannot tell Saddleback's trial from Irvine Valley's (S697).
    if want.get("slugs") and filed.get("slugs") != want["slugs"]:
        return refuse("trial %s read %s's pages; this count is for %s" % (want["trial"], filed.get("slugs"),
                                                                          want["slugs"]))
    # The count names the parser of the trial it was counted against. A count repointed at another trial without its
    # parser line moved with it (or a trial refiled under another parser) counts a parse nobody compared (S703).
    if want.get("parser_fingerprint") != filed.get("parser_fingerprint"):
        return refuse("the count names parser %s, and its trial %s was filed by parser %s: point the count at the "
                      "trial it was counted against" % (want.get("parser_fingerprint"), want["trial"],
                                                         filed.get("parser_fingerprint")))
    if filed.get("parser_fingerprint") != parser_fingerprint(host):
        return refuse("trial %s was filed by parser %s; the current parser is %s: run the trial again and count it"
                      % (want["trial"], filed.get("parser_fingerprint"), parser_fingerprint(host)))
    rows = {recall_key(r): r for r in filed["rows"]}
    right, wrong = 0, []
    for code, eye in sorted(want["pages"].items()):
        count = {"slo": eye["slo"], "objective": eye["objective"]}
        r = rows.get(code)
        if r is None:
            wrong.append((code, count, "row not filed"))
        elif host and urllib.parse.urlparse(r.get("report") or "").netloc.lower() != host:
            wrong.append((code, count, "read from %s, not %s"
                          % (urllib.parse.urlparse(r.get("report") or "").netloc.lower() or "no host", host)))
        elif r.get("status") != 200:
            wrong.append((code, count, "status %s" % r.get("status")))
        elif r.get("text_cut") or r.get("html_cut"):
            wrong.append((code, count, "page reached a cap"))
        elif not eye.get("from") or not eye.get("at") or eye.get("from") == "row":
            wrong.append((code, count, "the count names no source apart from the parser"))
        else:
            seen = {"slo": len(r.get("outcomes") or []) + sum(len(g.get("outcomes") or [])
                                                              for g in r.get("groups") or []),
                    "objective": len(r.get("objectives") or [])}
            if seen == count:
                right += 1
            else:
                wrong.append((code, count, seen))
    pages = len(want["pages"])
    # A page parsed as groups (SDCCD's colleges, Irvine Valley's untitled entries) files its outcomes in its groups.
    # An objectives-only host's pages print no outcomes, so its trial counts the pages it parsed objectives on.
    if (host or "") in OBJECTIVES_ONLY_HOSTS:
        kind = "objectives"
        parsed = sum(1 for r in filed["rows"] if r.get("status") == 200 and r.get("objectives"))
    else:
        kind = "outcomes"
        parsed = sum(1 for r in filed["rows"] if r.get("status") == 200
                     and (r.get("outcomes") or any(g.get("outcomes") for g in r.get("groups") or [])))
    if 2 * parsed < len(filed["rows"]):
        return refuse("trial %s parsed %s on %d of %d pages" % (want["trial"], kind, parsed, len(filed["rows"])),
                      pages, right, wrong)
    ok = pages >= MTSAC_RECALL_PAGES and right >= MTSAC_RECALL_SHARE * pages
    return {"pages": pages, "right": right, "wrong": wrong, "ok": ok,
            "why": None if ok else "%d of %d counted rows parse right; a full read needs %d%% of at least %d"
            % (right, pages, int(MTSAC_RECALL_SHARE * 100), MTSAC_RECALL_PAGES)}


def read_courses(reader, todo: list[dict], rows: list[dict], after=None) -> list[dict]:
    """The full read's loop, apart from the browser so a test can drive it: each course read by read_one and filed
    into rows as read (SLOs and objectives both, S649); after(n, course, row) runs once a row is filed."""
    for n, course in enumerate(todo, 1):
        row = read_one(reader, course)
        if section_host(course.get("report")):
            # The browser's whole page, still open on this course (file_trial_page reads the same copy).
            row = apply_sections(row, reader.page.content() or "")
        rows.append(row)
        print("%4d %-10s %s %-9s %d" % (n, course["code"], row["status"], row["shape"], len(row["outcomes"])),
              flush=True)
        if after:
            after(n, course, row)
    return rows


def keep_college(row: dict, course: dict) -> dict:
    """The filed row, under the college of a course only the State's file names (STATE_KEYS): an outcomes-only host's row
    leaves file_row without it, and the load would have no college to file the row for."""
    if course.get("college_from_file"):
        row.update({k: course[k] for k in STATE_KEYS if k in course})
    return row


def retry_alternates(reader, course: dict, rows: list[dict]) -> bool:
    """The row just filed, read again when it answered 404 and its route names another spelling of the address
    (alt_reports: a zero-padded number with its zeros dropped; COBIx on #4111). The row keeps the address that
    answered as its report, the first one as report_first, and every address tried, so the slug that answers is on
    record; a code that answers 404 both ways stays a 404 at its first address. Apart from read_one and
    read_courses, whose source the parser fingerprint covers. True when another address was tried."""
    row = rows[-1]
    row.pop("alt_reports", None)
    alternates = course.get("alt_reports") or []
    if not alternates or row.get("status") != 404:
        return False
    tried = [course["report"]]
    for alt in alternates:
        tried.append(alt)
        again = read_one(reader, {**course, "report": alt})
        if again.get("status") == 200:
            row = {**again, "report": alt, "report_first": course["report"]}
            break
    row.pop("alt_reports", None)
    row["reports_tried"] = tried
    rows[-1] = row
    print("     %-10s tried %s: %s" % (course["code"], tried[-1], row["status"]), flush=True)
    return True


def settle_row(rows: list[dict], row: dict) -> str:
    """The row just filed (rows[-1]) with its host's own objectives end (OBJ_END_BY_HOST) applied, and the page text
    the read handed over under _text (pdf_read_courses passes it beside the filed row, which drops it). The text comes
    from the handed row, never the filed one: the second reader on #4307 found a trial's PDF page file written empty
    because rows[-1] had lost _text. A tenant whose outcomes are the first list after their heading hands the page's
    HTML over the same way, under _html. Apart from the parser parts, so no fingerprint moves."""
    text = row.get("_text") or ""
    rows[-1] = host_own_cards(host_list_after_heading(rows[-1], row.get("_html") or ""), row.get("_html") or "")
    rows[-1] = elcamino.settle(rows[-1], text)
    rows[-1] = outline_reader_parse(host_pdf_parse(host_template_outline(host_numbered_outline(host_wrapped_lines(
        host_outcomes_end(host_objectives_end(host_objectives_inline_head(own_section(host_slo_heading(rows[-1], text), text),
                                                                          text)))),
        text), text), text), text)
    rows[-1] = mtsac_page(settle_lists(srweb.settle(rows[-1], text)), text)
    return text


def open_page_html(reader) -> str:
    """The HTML of the page still open in the browser, or nothing while the page is moving on: the row then stays as
    the base parse read it, and a list of approvals leaves it by the shared rule, so a new-only read asks again."""
    try:
        return reader.page.content() or ""
    except Exception as e:  # playwright's Error: "Execution context was destroyed", a closed page
        print("     the page's HTML could not be read again: %s" % (str(e) or repr(e)).splitlines()[0][:160], flush=True)
        return ""


def spread(items: list, n: int) -> list:
    """n items spread across the list (one per subject where it can)."""
    if n >= len(items):
        return items
    by_subject: dict[str, dict] = {}
    for it in items:
        by_subject.setdefault(it["code"].split(" ")[0], it)
    firsts = list(by_subject.values())
    step = max(1, len(firsts) // n)
    return firsts[::step][:n]


def summarize(rows: list[dict]) -> dict:
    shapes: dict[str, int] = {}
    for r in rows:
        shapes[r.get("shape") or "unread"] = shapes.get(r.get("shape") or "unread", 0) + 1
    return {"read": len(rows), "shapes": shapes,
            "status_not_200": sum(1 for r in rows if r.get("status") != 200),
            "outcomes": sum(len(r.get("outcomes") or []) for r in rows)
                        + sum(len(g["outcomes"]) for r in rows for g in r.get("groups") or [])}


def reparse(folder: str) -> int:
    """A trial's rows parsed again from the pages it filed, with no load: the parser
    is checked against what the host printed, and the filed rows say which parser
    read them."""
    if cerritos_slo.filed_read(folder):
        return cerritos_slo.refile(folder, index_mod.record_codes([cerritos_slo.SLUG])[cerritos_slo.SLUG], settle_lists)
    if canada_slo.filed_text(folder):
        return canada_slo.refile(folder, index_mod.record_codes([canada_slo.SLUG])[canada_slo.SLUG], settle_lists)
    path = os.path.join(folder, "read.json")
    d = json.load(open(path))
    if urllib.parse.urlparse(d.get("host") or "").netloc.lower() == CHAFFEY_HOST:
        return reparse_chaffey(path, folder, d)
    if pdf_host(d.get("host")):
        return reparse_pdf(path, folder, d)
    for i, row in enumerate(d["rows"]):
        stem = page_stem(row)
        page_html = gzip.open(os.path.join(folder, stem + ".html.gz"), "rt").read()
        text = open(os.path.join(folder, stem + ".txt")).read()
        for key in ("groups", "own_cards") + SETTLE_KEYS:
            row.pop(key, None)
        row.update(parse_page(page_html, text, page_system(row.get("report") or ""), row.get("report")),
                   offered_at=offered_at(text))
        row = host_own_cards(host_list_after_heading(apply_sections(row, page_html), page_html), page_html)
        d["rows"][i] = outline_reader_parse(host_template_outline(host_numbered_outline(host_wrapped_lines(
            host_outcomes_end(host_objectives_end(host_objectives_inline_head(own_section(host_slo_heading(row, text), text), text)))),
            text), text), text)
        d["rows"][i] = mtsac_page(settle_lists(srweb.settle(d["rows"][i], text)), text)
    if srweb.on_host(d.get("host")):
        # Every field of its rows comes from the page text filed beside them, so the reparse is the current parser's.
        d["parser_fingerprint"] = parser_fingerprint(d["host"])
        d["outcomes_held_before"] = srweb.compare(d["rows"], srweb.held_rows(OUT_DIR))
    d["summary"] = summarize(d["rows"])
    d["reparsed_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    d["reparsed_note"] = ("The filed pages parsed again by parse_page, the read's own parser at the time of the "
                          "reparse (S374: RCCD's objectives read as SLOs; S376: SDCCD's groups by college).")
    with open(path, "w") as f:
        json.dump(d, f, indent=1, ensure_ascii=False)
    print(json.dumps(d["summary"], indent=1))
    return 0


def reparse_pdf(path: str, folder: str, d: dict) -> int:
    """A PDF_HOSTS trial's rows parsed again by pdf_parse from the text each PDF filed (<stem>.txt is the whole of
    pdf_parse's input: the pages joined by newlines, and the parse reads them line by line), and the file stamped with
    the current parser's fingerprint, so its by-eye count can name the parser that filed it (S778, the second reader's
    content-table finding on #4307). A row whose text is not filed stays as read and the stamp is refused."""
    for row in d["rows"]:
        if row.get("status") == 200 and not os.path.exists(os.path.join(folder, page_stem(row) + ".txt")):
            print("%s: no page text filed; the trial is left as read" % row.get("code"))
            return 1
    for i, row in enumerate(d["rows"]):
        if row.get("status") != 200:
            continue
        text = open(os.path.join(folder, page_stem(row) + ".txt")).read()
        row.update(pdf_parse([text]) if text.strip() else {})
        for key in SETTLE_KEYS:
            row.pop(key, None)
        row = outline_reader_parse(host_pdf_parse(host_objectives_end(elcamino.settle(row, text)), text), text)
        d["rows"][i] = settle_lists(row)
    if elcamino.on_host(d.get("host")):
        d["outcomes_held_before"] = elcamino.compare(d["rows"], elcamino.held_rows(OUT_DIR))
    d["summary"] = summarize(d["rows"])
    d["parser_fingerprint"] = parser_fingerprint(d.get("host"))
    d["reparsed_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    d["reparsed_note"] = ("The filed PDF text parsed again by pdf_parse, the read's own parser at the time of the "
                          "reparse, and stamped with its fingerprint (S778: the content table's heading ends a list).")
    with open(path, "w") as f:
        json.dump(d, f, indent=1, ensure_ascii=False)
    print(json.dumps(d["summary"], indent=1))
    return 0


def polite_reader(p, delay: int) -> tuple:
    """(browser, reader): the census's polite Reader in a browser of Playwright's, its user agent naming the read."""
    browser = p.chromium.launch()
    probe = browser.new_page()
    ua = probe.evaluate("navigator.userAgent").replace("HeadlessChrome", "Chrome")
    probe.close()
    ctx = browser.new_context(user_agent=ua + " " + census.UA_SUFFIX, accept_downloads=False)
    return browser, census.Reader(ctx.new_page(), ctx.request, delay)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--index", default="", help="kb/course_outline_index/index_<run>.json")
    ap.add_argument("--catalog", "--elumen", dest="catalog", default="",
                    help="a college whose catalog addresses course pages by code (eLumen, the Coast district): no index file")
    ap.add_argument("--slugs", default="riverside_city,moreno_valley,norco")
    ap.add_argument("--trial", type=int, default=0)
    ap.add_argument("--part", type=int, default=1)
    ap.add_argument("--of", type=int, default=1)
    ap.add_argument("--delay", type=int, default=int(os.environ.get("CENSUS_DELAY_MS", "3000")))
    ap.add_argument("--reparse", default="", help="a trial folder: parse its filed pages again, no load")
    ap.add_argument("--new-only", action="store_true",
                    help="a reread: ask only for the wanted courses no complete filed read holds SLOs for")
    ap.add_argument("--strip-page-files", default="", help="a folder: remove page files from outcomes-only reads")
    a = ap.parse_args(argv)
    if a.strip_page_files:
        gone = strip_page_files(a.strip_page_files)
        print("removed %d page file(s) from outcomes-only reads" % len(gone))
        return 0
    if a.reparse and elcamino.filed_read(a.reparse):
        return elcamino.settle_again(a.reparse, settle_lists, summarize, parser_fingerprint(elcamino.HOST),
                                     datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"))
    if a.reparse:
        return reparse(a.reparse)
    if a.catalog == CHAFFEY_SLUG:
        # Plain GETs from the catalog's own course list, no index file and no browser (S793).
        return chaffey_main(a)
    if a.catalog == cerritos_slo.SLUG:
        # One PDF report a subject, and only for the courses no filed read holds outcomes for (S880).
        return cerritos_main(a)
    if a.catalog == canada_slo.SLUG:
        # Two PDF reports a department, every course of the college at once (S881).
        return canada_main(a)
    if a.catalog == MTSAC_SLUG and not a.trial:
        rc = mtsac_recall()
        if not rc["ok"]:
            raise SystemExit("mt_san_antonio: no full read before the self-recall count passes (%s). Run a trial, "
                             "count its filed pages by eye into kb/course_outcomes/mtsac_recall.json, then "
                             "python3 tests/mtsac_slo_read_test.py." % rc["why"])
    if a.catalog:
        index, a.slugs = catalog_index(a.catalog), a.catalog
    elif a.index:
        # Only the addresses of reports the host marks public (kb/public_outline_reports.py): a report marked otherwise is
        # never asked for, and an index that lists no public report starts no read.
        index = public_reports.open_index(a.index)
        nothing = public_reports.none_public(index)
        if nothing:
            raise SystemExit("%s: no read. %s." % (os.path.relpath(a.index, os.path.dirname(HERE)), nothing))
        # And only the rows the host's list names for the college the read files for (kb/outline_colleges.py): a list two
        # colleges share gave Crafton Hills College 82 outlines of San Bernardino Valley College's (S881).
        index, others = outline_colleges.own(index, [s for s in a.slugs.split(",") if s], public_reports.filed_indexes(
            os.path.dirname(os.path.abspath(a.index)), public_reports.host_of(index)))
        if others:
            raise SystemExit("%s: no read. %s." % (os.path.relpath(a.index, os.path.dirname(HERE)), others))
    else:
        ap.error("--index FILE or --catalog SLUG (or --reparse FOLDER)")
    if outcomes_only(index["url"]) and not a.trial:
        rc = recall_for(urllib.parse.urlparse(index["url"]).netloc.lower(), a.slugs, index)
        if not rc["ok"]:
            raise SystemExit("%s: no full read before the self-recall count passes (%s). Run a trial, count its "
                             "parsed rows by eye into the host's recall file, then python3 "
                             "tests/ccsf_outcomes_only_test.py." % (index["url"], rc["why"]))
    if elcamino.on_host(index["url"]) and not a.trial:
        rc = elcamino.held_recall(OUT_DIR, parser_fingerprint(index["url"]))
        print("outcomes held before: %s" % json.dumps(rc), flush=True)
        if not rc["ok"]:
            raise SystemExit("%s: no full read before its parser reads the outcomes already held (%s). Run a trial, "
                             "then python3 tests/el_camino_outlines_test.py." % (index["url"], rc["why"]))
    # An objectives-only host's full read waits on its count too. Its route addresses each outline by code (a catalog
    # read files "catalog:<slug>", no committed index), so there is no index to bind and none is passed (S782).
    if urllib.parse.urlparse(index["url"]).netloc.lower() in OBJECTIVES_ONLY_HOSTS and not a.trial:
        rc = recall_for(urllib.parse.urlparse(index["url"]).netloc.lower(), a.slugs)
        if not rc["ok"]:
            raise SystemExit("%s: no full read before the self-recall count passes (%s). Run a trial, count its "
                             "parsed objectives by eye into the host's recall file, then python3 "
                             "tests/citrus_courseleaf_objectives_test.py." % (index["url"], rc["why"]))
    if srweb.on_host(index["url"]) and not a.trial:
        rc = srweb.held_recall(OUT_DIR, parser_fingerprint(index["url"]))
        print("outcomes held before: %s" % json.dumps(rc), flush=True)
        if not rc["ok"]:
            raise SystemExit("%s: no full read before its parser reads the outcomes already held (%s). Run a trial, "
                             "then python3 tests/santa_rosa_srweb_test.py." % (index["url"], rc["why"]))
    courses = wanted_courses(index, [s for s in a.slugs.split(",") if s])
    host = index.get("host") or host_slug(index["url"])
    skipped, empty_part = None, False
    if a.new_only and not a.trial:
        qpath = os.path.join(OUT_DIR, "queue.json")
        void = {str(k) for k in ((json.load(open(qpath)).get("never_load") or {}) if os.path.exists(qpath) else {})}
        guest = guest_loaded_only(OUT_DIR, host) if a.catalog else None
        if guest:
            raise SystemExit("%s: no new-only catalog reread. Its SLOs were filed by an eLumen guest read under %s and "
                             "none under %s, so this read would ask for all %d wanted courses. Its reread is a full "
                             "guest read of the tenant (course-outcomes-read.yml, road guest)." % (
                                 a.catalog, os.path.relpath(guest, os.path.dirname(HERE)),
                                 os.path.relpath(os.path.join(OUT_DIR, host), os.path.dirname(HERE)), len(courses)))
        slugs = [s for s in a.slugs.split(",") if s]
        courses, skipped = new_only(courses, held_outcomes(OUT_DIR, host, index["url"], slugs, void),
                                    opened_with_nothing(os.path.join(OUT_DIR, host), parser_fingerprint(index["url"]),
                                                        void=void, only=page_slugs(index["url"], slugs)),
                                    both_loaded(slugs))
        # Every skip counted and printed with its reason.
        print("--new-only: %d of %d wanted courses are not asked again (%s); %d asked" % (
            skipped["already_read"], skipped["wanted_all"], skipped["why"], skipped["asked"]), flush=True)
        if skipped.get("already_loaded"):
            print("--new-only: %d more are not asked again (%s)" % (skipped["already_loaded"], skipped["loaded_why"]), flush=True)
        if skipped["opened_with_nothing"]:
            print("--new-only: %d more are not asked again (%s): %s; runs %s" % (
                skipped["opened_with_nothing"], skipped["opened_why"], ", ".join(skipped["opened_codes"]),
                skipped["opened_runs"]), flush=True)
        # A part past the asked courses reads nothing. It still files its slice, empty and complete, so the queue and
        # the loader's whole_run_problem read the run as filed whole (COBIx on #4770).
        empty_part = a.part > max(1, len(courses))
    if urllib.parse.urlparse(index["url"]).netloc.lower() == CHAFFEY_HOST:
        # The college's own road (S793) reads a short list too: the page reader below would file the lines it marks
        # "(ACES-ILO: ...)", which are the college's institutional outcomes, as SLOs of the course (S881).
        return chaffey_main(a, listed=(courses, skipped))
    if a.trial and srweb.on_host(index["url"]):
        todo = srweb.trial_courses(courses, srweb.held_rows(OUT_DIR), a.trial)
    elif a.trial:
        todo = spread(courses, a.trial)
    else:
        todo = [c for i, c in enumerate(courses) if i % a.of == a.part - 1]
    if a.trial and elcamino.on_host(index["url"]):
        todo = elcamino.trial_courses(courses, elcamino.held_rows(OUT_DIR), a.trial)
    run = os.environ.get("GITHUB_RUN_ID", "local")
    print("wanted %d courses with an outline; this run reads %d" % (len(courses), len(todo)), flush=True)

    out_dir = os.path.join(OUT_DIR, "trial_%s" % run) if a.trial else os.path.join(OUT_DIR, host)
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, "read.json" if a.trial else "read_%s_p%dof%d.json" % (run, a.part, a.of))
    head = {"run": run, "index": ("catalog:" + a.catalog) if a.catalog else os.path.relpath(a.index, os.path.dirname(HERE)),
            "host": index["url"],
            "system": page_system(index["url"]),
            # A row read from the catalog's own course page (eLumen) is a catalog row; the
            # Coast district's catalog page is the outline of record itself.
            "source_kind": "catalog" if a.catalog and page_system(index["url"]) == "elumen" else "course_outline",
            "slugs": a.slugs, "part": a.part, "of": a.of, "wanted": len(courses), "slice": len(todo),
            # Both kinds in the one pass (Sam, 2026-11-13), and whether this system's page prints objectives.
            "collects": list(COR_COLLECTS),
            "objectives_printed": (OBJECTIVES_BY_SYSTEM.get(page_system(index["url"]) or "") or {}).get("printed"),
            # The parser that filed these rows; a self-recall count passes only for the current one.
            "parser_fingerprint": parser_fingerprint(index["url"]),
            # On a shared-code host, the codes a college's records name that the index holds only under another
            # college's rows: named, never read for that college (S703).
            # And the codes left unread because one index code holds two courses (folded_unread, S852).
            # And the old codes of courses the catalog serves under a new code the records also name (S878n).
            # And what a college's own lists hold that its route leaves unread, each with its reason (left_out, S880).
            "not_read": (shared_code_unread(index, [s for s in a.slugs.split(",") if s])
                         + folded_unread(index, [s for s in a.slugs.split(",") if s]) + renamed_unread(index)
                         # And the codes the host's list holds only under another college's name (S881).
                         + other_college_unread(index, [s for s in a.slugs.split(",") if s])
                         # And the courses whose outline the host marks not public (not_public_unread, S881).
                         + (not_public_unread(index, [s for s in a.slugs.split(",") if s])
                            if public_reports.lists_reports(index) else [])
                         # And the State's courses that share one pointless code with a course asked for (S880).
                         + (index.get("listed_left") or []) + list(index.get("left_out") or [])
                         # And a code the State lists under another title than the index's outline carries (S881).
                         + state_listed(index, [s for s in a.slugs.split(",") if s])[1])}
    waits = [x for x in head["not_read"] if x["why"] in public_reports.WHYS]
    if waits:
        print("not asked for, with no report the host marks public: %d courses (%s)" % (
            len(waits), ", ".join(sorted({"%s %s" % (x["college"], x["code"]) for x in waits})[:12])), flush=True)
    if skipped:
        # A reread that asked only for the courses no filed read holds SLOs for; "wanted" above counts those asked.
        head["new_only"] = skipped
    rows: list[dict] = []

    def save(done: bool):
        out = {**head, "at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "complete": done,
               "summary": summarize(rows), "rows": rows}
        if outline_reader(index["url"]) or srweb.on_host(index["url"]):
            # Every row counted, each skip with its reason: an empty frame is never a course with no SLOs (S791).
            out["outline_counts"] = outline_reader_counts(rows)
        if srweb.on_host(index["url"]) and a.trial:
            # The gate's own figures: this parser's outcomes against the ones already held for the same courses.
            out["outcomes_held_before"] = srweb.compare(rows, srweb.held_rows(OUT_DIR))
        with open(path, "w") as f:
            json.dump(out, f, indent=1, ensure_ascii=False)

    if empty_part:
        save(True)
        print("--new-only: part %d of %d has no course to read; an empty slice is filed complete" % (a.part, a.of), flush=True)
        print("wrote", os.path.relpath(path, os.path.dirname(HERE)))
        return 0

    from playwright.sync_api import sync_playwright  # runner only
    with sync_playwright() as p:
        browser, reader = polite_reader(p, a.delay)
        if a.catalog == MTSAC_SLUG:
            site = head["site_courses"] = mtsac_site_list(reader, whole=bool(a.trial))
            print("the SLO site lists %d courses%s" % (site["listed"], " (%s)" % site["why"] if site.get("why") else ""),
                  flush=True)
            if site.get("refused"):
                save(False)
                raise SystemExit("www.mtsac.edu refused its course list (%s): the read stops, no page read" % site["why"])

        def after(n, course, row):
            if retry_alternates(reader, course, rows):
                course = {**course, "report": rows[-1]["report"]}
            if needs_page_text(course["report"]) and "_text" not in row:
                # An HTML outline reader parses the page's whole text, still open on this course (S791: Sierra), and
                # so does a host whose objectives heading carries its lead-in (S826: Clovis).
                row = dict(row, _text=reader.page.evaluate(FULL_BODY_JS) or "")
            if elumen_tenant(course["report"]) in LIST_AFTER_HEADING_TENANTS | OWN_CARDS_TENANTS:
                # The base parse took the box's first list; the page is still open on this course.
                row = dict(row, _html=open_page_html(reader))
            if elcamino.on_host(course["report"]):
                rows[-1], text = elcamino.second_look(rows[-1], row.get("_text") or "", reader.last)
                row = dict(row, _text=text)
            page_text = settle_row(rows, row)
            keep_college(rows[-1], course)
            if outline_reader(course["report"]) or srweb.on_host(course["report"]):
                r = rows[-1]
                print("     %-10s %s: %d slo %d obj%s%s" % (course["code"], r.get("shape"), len(r.get("outcomes") or []),
                                                       len(r.get("objectives") or []),
                                                       " (%s)" % r["why_none"][:60] if r.get("why_none") else "",
                                                       " (%s)" % r["objectives_why"][:100] if r.get("objectives_why")
                                                       else ""),
                      flush=True)
            if refused(rows[-1]):
                # The host asked for a stop at its first refusal: what was read is filed, and nothing more is asked.
                save(False)
                raise SystemExit("%s answered %s (%s) on %s: the read stops here, %d row(s) filed" % (
                    urllib.parse.urlparse(course["report"]).netloc, rows[-1].get("status"), rows[-1].get("access"),
                    course["code"], len(rows)))
            if not a.trial and elcamino.on_host(course["report"]):
                elcamino.keep_page(path, course["code"], page_text)
            if a.trial and pdf_host(course["report"]):
                # The PDF's text, for a count by eye apart from the parser (a trial's page file).
                with open(os.path.join(out_dir, page_stem(course) + ".txt"), "w") as f:
                    f.write(outline_page_text(course["report"], host_page_text(course["report"], page_text)))
            elif a.trial and word.on_host(course["report"]):
                with open(os.path.join(out_dir, page_stem(course) + ".txt"), "w") as f:
                    f.write(word.filed_text(page_text))
            elif a.trial:
                file_trial_page(reader, out_dir, course)
                if outcomes_only(course["report"]):
                    # The SLO section as printed, for a count by eye apart from the parser: in the job's log, never
                    # in a filed page (S690).
                    where = excerpt_key(course["report"])
                    text = reader.page.evaluate(FULL_BODY_JS) or ""
                    if excerpt_pairs(where):
                        print(excerpt_log(course["code"], slo_excerpt(text, where), where), flush=True)
                        if excerpt_pairs(where, OBJECTIVES_EXCERPT_BY_HOST):
                            got = objectives_excerpt(text, where)
                            print(excerpt_log(course["code"] + " objectives", got, where), flush=True)
                    else:
                        # No heading pair recorded yet: where the page names outcomes or objectives, so a person can
                        # record the pair (S691). Those lines only, never the page.
                        print(probe_log(course["code"], text), flush=True)
            if n % SAVE_EVERY == 0:
                save(False)

        if elcamino.on_host(index["url"]):
            reader = elcamino.KeepsFile(reader)     # a PDF whose text gives no outcome gets a second look
        if word.on_host(index["url"]):
            word.read_courses(reader, todo, rows, fingerprint, after)
        elif pdf_host(index["url"]):
            pdf_read_courses(reader, todo, rows, after)
        else:
            read_courses(reader, todo, rows, after)
        browser.close()
    if a.trial and elcamino.on_host(index["url"]):
        # The gate's own figures: this parser's outcomes against the ones already held for the same courses.
        head["outcomes_held_before"] = elcamino.compare(rows, elcamino.held_rows(OUT_DIR))
    save(True)
    print(json.dumps(summarize(rows), indent=1))
    if outline_reader(index["url"]):
        print("outline counts:", json.dumps(outline_reader_counts(rows)))
    if outline_reader(index["url"]):
        print("outline counts:", json.dumps(outline_reader_counts(rows)))
    print("wrote", os.path.relpath(path, os.path.dirname(HERE)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
