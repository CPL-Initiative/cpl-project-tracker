#!/usr/bin/env python3
"""state_courses.py: one college's Active courses on its Active programs, from the State, each under the code the college
prints (S880).

The State's Program Course File (kb/reference/coci_program_course_file.csv.gz) lists every course on a program, and it
drops the decimal point and the ampersand from the code: Santa Rosa's ADED 731.1 stands there as ADED7311, Cerritos's
A&P 200 as AP200. The college's Subjects list (kb/status/subject_courses/<slug>.json) keeps both and carries the same
control numbers, so a course takes its spelling from there. An outcomes read asks for the courses its college's program
records name; these functions give it the rest, the Active-program courses no loaded record names.
"""
from __future__ import annotations

import csv
import difflib
import functools
import gzip
import importlib.util
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))


def _load(name: str, file: str):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


course_key = _load("course_key", "course_key.py")
course_list = _load("course_list", "course_list.py")


def key(code: str | None) -> str:
    """One spelling per course, a decimal point kept: "KFIT 1.1" and "KFIT1.1" read KFIT1.1, never KFIT11. Empty for
    an empty code."""
    return course_key.fold(course_key.raw_key(code or "")) or ""


def state_key(code: str | None) -> str:
    """The key as the State spells it: no point and no ampersand."""
    return re.sub(r"[.&]", "", key(code))


def title_words(title: str | None) -> str:
    return " ".join(re.findall(r"[a-z0-9]+", (title or "").lower().replace("&", " and ")))


def same_title(a: str | None, b: str | None) -> bool | None:
    """Whether two titles name one course; None when either is missing."""
    x, y = title_words(a), title_words(b)
    if not x or not y:
        return None
    return x == y or (min(len(x), len(y)) >= 12 and (x in y or y in x)) or \
        difflib.SequenceMatcher(None, x, y).ratio() >= 0.8


def subject_list(slug: str, root: str = HERE) -> dict[str, tuple[str, str]]:
    """{control number: (code, title)} of every Active course in a college's Subjects list, spelled as it prints them."""
    path = os.path.join(root, "status", "subject_courses", "%s.json" % slug)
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


# The words, for a program and for a course on it, that COBI counts (chatbox/build_program_courses.py KEEP_STATUS). A
# program in teach-out still has its students, and its courses count among the ones that lack SLOs; until these three
# stood here no read asked for them, and on January 1, 2027, 114 such courses with no SLOs had an outline in a filed index
# (S881).
COUNTED = ("Active", "Approved", "Active - Teachout Only")


@functools.lru_cache(maxsize=2)
def _program_file(root: str) -> dict[str, dict[str, tuple[str, str]]]:
    """state_courses() of every college, from one pass over the file: the queue asks for a hundred of them. An Active course
    on an Active program speaks first for its code; the other counted ones add the codes no such course carries."""
    out: dict[str, dict[str, tuple[str, str]]] = {}
    more: dict[str, dict[str, tuple[str, str]]] = {}
    with gzip.open(os.path.join(root, "reference", "coci_program_course_file.csv.gz"), "rt", encoding="utf-8-sig",
                   newline="") as f:
        for r in csv.DictReader(f):
            control, words = (r.get("CourseControlNumber") or "").strip().upper(), (r.get("ProgramStatus"), r.get("CourseStatus"))
            if control and all(w in COUNTED for w in words):
                (out if words == ("Active", "Active") else more).setdefault((r.get("CollegeCode") or "").strip(), {}).setdefault(
                    control, ((r.get("CrsId") or "").strip(), (r.get("Title") or "").strip()))
    for college, courses in more.items():
        mine = out.setdefault(college, {})
        codes = {key(code) for code, _ in mine.values()}
        mine.update({c: x for c, x in courses.items() if c not in mine and key(x[0]) not in codes})
    return out


def state_courses(mis: str, root: str = HERE) -> dict[str, tuple[str, str]]:
    """{control number: (code as the State spells it, title)} of every course COBI counts on one of a college's programs
    (COUNTED); mis is the college's code in the State's files (kb/reference/mis_district_college_codes.json)."""
    return dict(_program_file(root).get(mis) or {})


@functools.lru_cache(maxsize=1)
def _names() -> dict[str, tuple[str, str]]:
    """{college slug: (the name its records carry, its code in the State's files)}, by the guest road's own join."""
    road = _load("_laccd_elumen_read_for_names", "_laccd_elumen_read.py")
    mis = {}
    for c in road._crosswalk():
        for name in [c["college_name"], *(c.get("variants") or [])]:
            mis.setdefault(name, c.get("mis_college_code"))
    return {slug: (name, mis.get(name) or mis.get(re.sub(r"\s+Credit$", "", name)) or "") for slug, name in road.record_names().items()}


def listed_in(index: dict, slugs: list[str], record_codes: dict[str, list[str]], why_held=lambda entries: None,
              root: str = HERE) -> tuple[list[dict], list[dict]]:
    """(courses, left): listed_courses() for an index of outlines by code ({code: [entries]}), the ones it holds an outline
    for, each as a course a read asks for under the index's own spelling. A course another college's records name in the same
    read is left to that college's page. Left with the reason: a code whose outline carries another title, which is another
    course's, and an outline why_held() gives a reason to leave closed (the host marks none of its reports public)."""
    by_key: dict[str, str] = {}
    closed: dict[str, str] = {}
    for code, entries in index.items():
        if any(e.get("reports") for e in entries or []):
            by_key.setdefault(key(code), code)
        elif why_held(entries or []):
            closed.setdefault(key(code), code)
    asked = {key(c) for codes in record_codes.values() for c in codes}
    out, left = [], []
    for slug in slugs:
        college, mis = _names().get(slug) or ("", "")
        if not mis:
            continue
        for c in listed_courses(slug, college, mis, record_codes.get(slug) or [], root)[0]:
            k = key(c["code"])
            code = by_key.get(k) or closed.get(k)
            if not code or k in asked:
                continue
            if k not in by_key:
                left.append({"college": slug, "code": code, "why": why_held(index[code])})
                continue
            entry = next(e for e in index[code] if e.get("reports"))
            if same_title(entry.get("title"), c["title"]) is False:
                left.append({"college": slug, "code": code, "why": "the State lists this code under another title, and no loaded record "
                             "names it", "title": entry.get("title"), "state_title": c["title"]})
                continue
            asked.add(k)
            out.append({**c, "code": code, "title": entry.get("title") or c["title"], "course_id": entry.get("course_id"),
                        "report": entry["reports"][0], "college_slug": slug,
                        **({"list_college": entry["list_college"]} if entry.get("list_college") else {}),
                        **({"alt_reports": entry["alt_reports"]} if entry.get("alt_reports") else {})})
    return out, left


def titles(slug: str, root: str = HERE) -> dict[str, str]:
    """{course key: the State's title} for a college's courses, by the Subjects list's spelling."""
    return {key(code): title for code, title in subject_list(slug, root).values() if title}


def listed_courses(slug: str, college: str, mis: str, record_codes, root: str = HERE) -> tuple[list[dict], list[dict]]:
    """(courses, left): the Active-program courses of the State's file that no loaded program record names, each as a
    course a read asks for, and the ones left out with their reason. named_by stays empty, so the load files each for
    the college the State's file names, under its not_in_program_records flag.

    The Subjects list gives a course its point and its ampersand, never another subject (Santa Rosa's list has HUM 28
    for the State's HUMAN28) and never another course's number: its KFIT 62, Personal Fitness Technique, carries the
    control number of the State's Intermediate Yoga, which is KFIT 6.2. So the list's spelling counts only when its
    title is the State's title, and of two State courses that share one pointless code the one whose title the list
    prints takes the code. Where only the pointless spelling exists and a record names its decimal twin (the State's
    MUSC181, the record's MUSC 18.1), asked_as names the twin, whose page the read opens."""
    named = {key(c) for c in record_codes}
    twins = {k.replace(".", ""): c for c in record_codes for k in [key(c)] if "." in k}
    # An added course (kb/reference/course_list_additions.csv) carries the State's own spelling, so it says nothing of how
    # the college writes the code: Santa Rosa's site prints APED 221.2 where the added course reads APED 2212 (S881).
    added = {r["CourseControlNumber"] for r in course_list.additions(os.path.join(root, "reference", "course_list_additions.csv"))}
    spelled = {c: v for c, v in subject_list(slug, root).items() if course_list.control(c) not in added}
    list_title = {key(code): title for code, title in spelled.values()}
    rows = []
    for control, (state_code, title) in state_courses(mis, root).items():
        code, listed = spelled.get(control) or (state_code, title)
        if state_key(code) != state_key(state_code) or same_title(listed, title) is False:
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
        c = {"code": code, "title": title or None, "course_id": None, "control_number": control, "named_by": [],
             "college_from_file": True, "college": college}
        if code == state_code and k in twins and k not in list_title:
            c["asked_as"] = twins[k]
        out.append(c)
    return out, left
