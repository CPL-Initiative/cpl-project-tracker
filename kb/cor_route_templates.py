#!/usr/bin/env python3
"""cor_route_templates.py: the course outline routes a person recorded in kb/cor_routes.json that address each course
by its code, read the same way by the nightly scheduler (scripts/next_slo_colleges.py) and the reader
(kb/_course_outcomes_read.py --catalog SLUG). COBIx's audit fix 2(b), approved by Sam at 4:34 AM PT, 2026-12-02: a
recorded route outranks a census skip, so Foothill and Long Beach City are offered a read.

A route counts when its text names a host and a path holding {code}, {CODE} or {KEY}, e.g. "CourseLeaf CORs,
catalog.foothill.edu/course-outlines/{CODE}/". {code} and {CODE} join the subject and the number with hyphens; {KEY}
joins them with nothing between (Santa Rosa's SR_CourseOutlines.aspx?ck=ADED731.1). A route with no such template (a PDF
archive, a district library) is left to its own reader. The URL a code makes is a guess at the catalog's spelling, so the scheduler offers a 12-page
trial first, as it does for any host no load has proved.
"""
from __future__ import annotations

import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROUTES = os.path.join(HERE, "cor_routes.json")
TEMPLATE_RE = re.compile(r"((?:https?://)?[a-z0-9][a-z0-9.-]*\.[a-z]{2,}/[^\s,;]*\{(?:code|CODE|KEY)\}[^\s,;]*)")


def templates(path: str = ROUTES) -> dict:
    """College name -> {url, host, folder, system, on, source} for each recorded route holding a code template."""
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as f:
        doc = json.load(f)
    out = {}
    for g in doc.get("groups") or []:
        for c in g.get("colleges") or []:
            m = TEMPLATE_RE.search(str(c.get("route") or ""))
            if not m or not c.get("college"):
                continue
            url = m.group(1)
            if not url.startswith("http"):
                url = "https://" + url
            host = url.split("/")[2].lower()
            out[c["college"]] = {"url": url, "host": host, "folder": route_folder(host),
                                 "system": c.get("cor_system"), "on": str(c.get("on") or "")[:10],
                                 "source": c.get("source"), "confidence": c.get("confidence")}
    return out


def route_folder(host: str) -> str:
    """The folder a read of this host files under: the host's first label that names something."""
    labels = [x for x in host.split(".") if x not in ("www", "catalog", "portal")]
    return re.sub(r"[^a-z0-9_]", "_", (labels[0] if labels else host).lower())


def code_words(code: str) -> list[str]:
    """A course code's words, every mark dropped but the decimal point inside its number. ADED 731.1 is a course of its
    own: with the point dropped, its address read ADED 7311, a course that does not exist, and KFIT 1.1's read KFIT 11,
    another course (S880: 410 of Santa Rosa's 1,531 record codes carry a point, and the read of December 10 asked for
    none of them)."""
    return re.sub(r"[^A-Za-z0-9. ]|(?<!\d)\.|\.(?!\d)", "", code).split()


def course_url(template: str, code: str) -> str:
    """The template filled with one course code: subject and number joined by hyphens in CourseLeaf's spelling (ACCT
    C116 -> acct-c116 for {code}, ACCT-C116 for {CODE}), or joined with nothing between for {KEY} (ACCTC116). Other
    punctuation is dropped, a decimal point kept (code_words)."""
    words = code_words(code)
    slug = "-".join(words)
    return (template.replace("{code}", slug.lower()).replace("{CODE}", slug.upper())
            .replace("{KEY}", "".join(words).upper()))


ZERO_PAD = re.compile(r"^0+(?=\d)")


# A common course number: a C before a four-digit number (ENGL C1000), with an optional honors or other letter after
# it. The C run into the subject (ARTHC 1100, a records spelling) is left alone: a subject that ends in C (MUSC) would
# read as another course.
COMMON_NUMBER = re.compile(r"^(?P<subj>[A-Z]{2,6})\s+C(?P<num>\d{4}[A-Z]{0,2})$")


def common_number_bare(code: str) -> str | None:
    """A common course number without its C (ENGL C1000 -> ENGL 1000, STAT C1000H -> STAT 1000H): Citrus College's
    catalog prints and addresses its common courses so (course-outlines/ENGL-1000/; outline index discover run
    48119182712, S783). None for any other code."""
    m = COMMON_NUMBER.match(" ".join(code_words(code)).upper())
    if not m:
        return None
    return "%s %s" % (m.group("subj"), m.group("num"))


# A subject the records spell one way and a host's catalog another, by host: Long Beach City College's records name
# HSET 600 to 635 where its course list prints GED/HSET 600 and links /courses/gedhset-600/ (page reads 49306487359
# and 49324324245, S808; read 47279910629 answered 404 on all eight). Tried only after the records' spelling answers 404.
SUBJECT_ALIASES = {"lbcc-public.courseleaf.com": {"HSET": "GEDHSET"}}


def subject_alias(template: str, code: str) -> str | None:
    """The code with its subject spelled as the template's host prints it (HSET 605 -> GEDHSET 605 on Long Beach's
    catalog), or None where the host records no other spelling for that subject."""
    m = re.match(r"https?://([^/]+)", template)
    words = code_words(code)
    alias = SUBJECT_ALIASES.get((m.group(1) if m else "").lower(), {}).get(words[0].upper() if words else "")
    return " ".join([alias] + words[1:]) if alias else None


def course_url_alternates(template: str, code: str) -> list[str]:
    """The other spellings of one course's address, tried in order when the first answers 404: the number's
    leading zeros dropped (Foothill's records name ART 015A where its outline lives at ART-15A; read 47057296881,
    all 50 zero-padded codes answered 404), and a common course number without its C (Citrus College prints ENGL
    C1000 at ENGL-1000; read 48075657356 answered 404 on 35 such codes, S783), and a subject a host spells another way
    (SUBJECT_ALIASES: Long Beach's HSET 605 at gedhset-605, S808). Empty when none applies."""
    words = code_words(code)
    bare = [ZERO_PAD.sub("", w) for w in words]
    out = [] if bare == words else [course_url(template, " ".join(bare))]
    common = common_number_bare(code)
    if common:
        out.append(course_url(template, common))
    aliased = subject_alias(template, code)
    if aliased:
        out.append(course_url(template, aliased))
    return out
