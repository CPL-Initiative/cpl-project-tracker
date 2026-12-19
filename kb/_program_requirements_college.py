#!/usr/bin/env python3
"""Phase 2 of the program requirements harvest: every program at one college.

Sam, 2026-10-09 (S353, as proposed): the first full-college read is Cerritos,
every active program that carries a state course list (288 of 292), by the
method that passed the pilot (20 of 20, all four checks). Records load
unchecked (Beta draft); the three machine checks run on each; Sam reads a
sample for the fourth. About $19 in model calls. Lane:
docs/reference/lanes/program-requirements-harvest.md.

The pilot found one program's page at a time by following links from the
catalog's front page (kb/_program_requirements_pilot.py, up to eight loads a
program), and a session filed each page from the job log by hand. Neither
scales to a college. So this pass turns the search around:

  capture    lists the college's active programs and their closed course lists
             (coci_college_programs, coci_program_courses, read with the anon
             key), lists the catalog's program pages ONCE (its sitemap.xml, else
             the program index the catalog's own front page links; for a
             curriQunet catalog, its own program index as JSON), reads each
             page once, and gives each program the page that names the largest
             share of its listed courses, the pilot's acceptance test, with the
             award and title words on the page breaking a tie (an A.A. and the
             certificate inside it name the same courses). A program no page
             accepts gets the pilot's own link search, from the shared cache.
             Writes OUT/sources/<control number>.json in the pilot's source shape
             and OUT/capture.json, the account of the run.
  extract    posts one shard of the sources to the program-requirements-extract
             Edge Function and scores each record (the pilot's extraction and
             scorer, unchanged), writing OUT/records/<control number>.json.
  file       copies the records and the run's account into the repository
             (kb/program_requirements_college/<slug>/), which the workflow
             commits to the branch that ran it: no session reads a job log.
  load       posts the committed records, unchecked, to
             program_requirement_records_college_load() with the service key,
             and writes the receipt (kb/receipts/program_requirement_records_
             college_<slug>_<run>.json) that names every key it inserted.
  reread     posts the records the newest extraction run filed to
             program_requirement_records_college_reread(), which replaces a
             row only while it is unchecked and from an earlier run (a
             person's reading no longer holds it, S392), and writes the receipt holding each replaced row's
             before-values (kb/receipts/program_requirement_records_college_
             reread_<slug>_<run>.json), which is the rollback.

The reads follow the census's rules, as the pilot's do (Sam's call 5 on sheet
23): robots.txt first for every host, CENSUS_DELAY_MS between loads, the census
user agent that names the CPL Initiative. A host on record as refused is never
retried under another name.

The pure functions are tested by tests/program_requirements_college_test.py
without a browser or a network.
"""
from __future__ import annotations

import argparse
import functools
import glob
import gzip
import hashlib
import io
import json
import os
import re
import sys
import time
import urllib.parse
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import _program_requirements_pilot as P  # noqa: E402
# The reader's page checks, rules A to D (S683; #3480 Source 7): a program whose filed record places none of its courses
# is read only from a page printing its own title with its award, never from course descriptions or a GE page.
import _reader_page_checks as RC  # noqa: E402

PAGE_SIZE = 1000          # PostgREST answers at most this many rows a request
MAX_PAGES = 900           # program pages read at one college, at most
FALLBACK_LOADS = 4        # the pilot's link search, per program no page accepted
MAX_FALLBACKS = 40        # programs given that search in one run (160 loads at most)
SMALL_LIST = 3            # below this many listed courses, coverage alone cannot pick a page
COLLEGE_DIR = os.path.join(HERE, "program_requirements_college")
HAND_FILED_DIR = os.path.join(HERE, "hand_filed_catalogs")
HAND_FILED_KEYS = ("college", "url", "fetched_by", "fetched_at", "sha256", "file", "copy_url")
# A copy a person posted where the session cannot fetch it but the runner can (the
# catalog-files release's attachments, S406): the read fetches it from there, and
# `pin` fixes its sha256 on the record the first time a runner reads it.
COPY_UA = "CPL Initiative program requirements harvest (a hand-filed copy; cpl-initiative.github.io)"

# A sitemap address names the program pages by their path. These words mark a
# catalog's program sections; these mark everything else it lists. Some CourseLeaf
# catalogs print each program under its department or discipline, in a Degrees tab
# (Sierra's /departments/psychology/, MiraCosta's /disciplines/psychology/; page read
# 39698876304, S444): neither path names a program, so Sierra's index found 3 pages
# and MiraCosta's 286 sitemap pages left out every discipline, and 90 programs had a
# general education page as their only candidate.
PROGRAM_PATH = re.compile(
    r"degree|certificate|program|major|pathway|noncredit|award|transfer|career|"
    r"academic-and-career|areas-of-study|aos|-a-?a|-a-?s|-ast?\b|-aat?\b|"
    r"/departments?/[^/]+|/disciplines?/[^/]+", re.I)
# "/administration" is a section of its own (the college's administrators), never a word that
# begins a program's address: Mt. San Jacinto's /administration-justice/administration-justice-as/
# and Santa Barbara City's /justice-studies/administration-justice-ast/ were both dropped, so
# every Administration of Justice program at the two colleges lost its own page to a C-ID chart
# or another degree (sitemap read 39770285975, S447).
# A fragment a catalog includes into its pages, never a page of its own: a folder whose name starts with an
# underscore and names headers, includes or partials (Skyline's programs/_program-headers/english.xml tied
# English A.A. 05825 with english-aa.php, and the lookup filed it not_matched; S653). The other underscore
# folders the committed captures name (_data, _documents, _pdf-books, _resources, _web-items) hold catalog
# PDFs and feeds pages are read from, and stay (tests/program_requirements_fragment_path_test.py). No path reads
# a fragment as a program page: program_candidates() and link_page_ok() through NOT_PROGRAM_PATH, ncl_page()
# directly, a program code or not (S654). The keyword may sit anywhere in the folder's name (_header-files,
# _partials-v2, _includes_old; COBIx 6888023433, S654).
FRAGMENT_PATH = re.compile(r"/_[^/]*(?:header|include|partial|fragment|snippet)[^/]*(?=/)", re.I)
NOT_PROGRAM_PATH = re.compile(
    r"course-?descriptions?|/courses?/|coursesaz|/archive|/previous|/policies|/policy|"
    r"/services|/student-services|/admission|/calendar|/faculty|/staff|/search|/pdf/|"
    r"\.pdf$|/general-information|/administration(?=/|$)|/glossary|/index\.html?$|/addend|"
    + FRAGMENT_PATH.pattern, re.I)


# ── the college's programs, from the state's files ─────────────────────────
def fetch_all(path_qs: str) -> list[dict]:
    """Every row of a PostgREST read, a page at a time."""
    out, offset = [], 0
    while True:
        rows = P._get("%s&limit=%d&offset=%d" % (path_qs, PAGE_SIZE, offset))
        out.extend(rows)
        if len(rows) < PAGE_SIZE:
            return out
        offset += PAGE_SIZE


# Which COCI statuses the harvest reads. Active and Active - Teachout Only from the
# start; Approved since Sam's go on 2026-10-10 (S356, "go on call 2"): a college
# may offer an Approved program, and 1,423 statewide (33 at Cerritos, 84 at Mt.
# San Antonio) had gone unread. A re-read pays only for them, because extract
# keeps every record filed from the same page.
STATUS_FILTER = "or=(status.like.Active*,status.eq.Approved)"


def college_programs(college: str) -> list[dict]:
    """The college's programs the harvest reads (STATUS_FILTER: Active, Active -
    Teachout Only and Approved), each with its closed list, in control-number
    order. A program the state's file lists no course for is kept, marked, and
    never read."""
    progs = fetch_all("coci_college_programs?select=control_number,program_title,award,status,top_code"
                      "&college=eq.%s&%s&order=control_number" % (P.q(college), STATUS_FILTER))
    rows = fetch_all("coci_program_courses?select=program_control_number,course_control_number,"
                     "course_code,course_title,units,cid,course_college,load_id"
                     "&college=eq.%s&order=program_control_number,course_code" % P.q(college))
    import _program_requirements_reconcile as R
    conf = R.load_steps().get(college) or {}
    programs = with_renumbers(group_programs(progs, rows), R.course_renumbers(college),
                              conf.get("prefix_aliases"))
    programs = with_added_programs(programs, conf.get("added_programs"))
    if conf.get("tabs_with_prose"):
        # The college's pages may name every course in an Overview sentence and keep the course
        # list and its total in a hidden tab (Victor Valley's EMS certificates, S639; best_text).
        for p in programs:
            p["tabs_with_prose"] = True
    return programs


ADDED_STATUS = "Added (catalog)"


def with_added_programs(programs: list[dict], added: dict | None) -> list[dict]:
    """The state's programs, and each program a reconcile entry adds to the harvest (added_programs, {control number:
    {title, award, url, why}}) that the state's read does not already hold. An added program carries no closed list
    (the state's file lists no course for it), so the catalog lookup reads it from its own page like any other
    program without one (method catalog_lookup, S748). The state's row wins wherever it lists the control number.

    WHY (S758; Sam, afternoon note of 2026-11-30, part 3): Orange Coast's 2026-27 catalog prints Mathematics 2.0,
    control number 46863, and the harvest's read of the state's programs does not list it. Sam: add 46863, keep 32235
    (Mathematics) a named gap (named_gaps_s727.json, successor_printed), never retargeted to 46863's page. Reversible
    by deleting the entry."""
    have = {str(p["control_number"]) for p in programs}
    out = list(programs)
    for cn, a in sorted((added or {}).items()):
        if str(cn) in have or not isinstance(a, dict):
            continue
        out.append({"control_number": str(cn), "title": a.get("title") or "", "award": a.get("award"),
                    "status": ADDED_STATUS, "top_code": a.get("top_code"), "shape": shape_of(a.get("award")),
                    "closed_list": [], "load_id": None, "added": True})
    return sorted(out, key=lambda p: p["control_number"])


def with_renumbers(programs: list[dict], renumbers: dict, aliases: dict | None = None) -> list[dict]:
    """Each listed course the college renumbered carries the code its catalog prints
    ("printed"), so the capture counts it on the page (kb/program_requirements_reconcile.json,
    course_renumbers; Merced, S423). A listed course under a prefix the catalog prints
    otherwise (prefix_aliases) carries the catalog's prefix the same way: Glendale's program
    pages print TART 101 where its file lists THTR 101, and without it the capture handed 21
    Theatre records the THTR course descriptions (S505). A renumber wins over an alias.
    The course-id route (S653, kb/_course_id_route.py): a listed course whose Program Course
    File id differs from its code carries that id, as Riverside City's HIS 14 carries HIST 14.
    A listed course both a kept alias and its id reach carries both forms: the alias's
    as "printed", the id as "printed_also", and every reader counts each (P.printed_forms;
    S653 review: a college with a kept SPCH for COMM alias whose COMM 20 carries the id
    COMM C1004 prints SPCH 20, and a capture looking only for the id lost the page)."""
    import _course_id_route as CI
    back = [(P.norm_code(v), P.norm_code(k)) for k, v in (aliases or {}).items()]
    for p in programs:
        ids = CI.listed_ids(p["closed_list"])
        by_code = {v: k for k, v in ids.items()}
        for c in p["closed_list"]:
            k = P.norm_code(c.get("code"))
            if k in renumbers:
                forms = renumbers[k] if isinstance(renumbers[k], list) else [renumbers[k]]
                c["printed"] = forms[0]
                if forms[1:]:
                    c["printed_also"] = forms[1:]
                continue
            forms = []
            for listed, printed in back:
                m = re.fullmatch(re.escape(listed) + r"(C?\d.*)", k)
                if m:
                    forms.append("%s %s" % (printed, m.group(1)))
                    break
            if k in by_code:
                forms.append(CI.spaced(by_code[k]))
            seen = []
            for f in forms:
                if P.norm_code(f) not in {P.norm_code(x) for x in seen} and P.norm_code(f) != k:
                    seen.append(f)
            if seen:
                c["printed"] = seen[0]
            if seen[1:]:
                c["printed_also"] = seen[1:]
    return programs


def net_hits(courses: list[dict], codes: set) -> int:
    """How many listed courses the page's code tokens name, a renumbered one by any of its codes."""
    return sum(1 for c in courses if any(P.norm_code(f) in codes for f in [c.get("code") or ""] + P.printed_forms(c)))


# San Jose City's rows in the state's file store a course code under its subject's name:
# "Accounting (ACCTG) 101", once "PSYCH (Psychology) 51" (718 of its 748 courses, and no
# other college's). norm_code() reads ACCOUNTING(ACCTG)101, which no page prints: the capture
# reached the program's own page for 82 programs and read none of its listed courses there
# (Accounting A.S., 0 of 9; capture-only run 43338146577, S644). The code is the letters in
# capitals, beside the number.
NAMED_SUBJECT = re.compile(r"^\s*(?P<a>[^()]*?)\s*\((?P<b>[^()]*)\)\s*(?P<num>C?\d\S*)\s*$")
SUBJECT_LETTERS = re.compile(r"[A-Z][A-Z&/]{0,7}")


def file_code(code: str | None) -> str | None:
    """The code a catalog prints for one the state's file stores under its subject's name,
    or the code as stored: "Accounting (ACCTG) 101" -> "ACCTG 101", "PSYCH (Psychology) 51"
    -> "PSYCH 51". A code with nothing in capitals on either side is left alone."""
    m = NAMED_SUBJECT.match(code) if isinstance(code, str) else None
    if not m:
        return code
    for side in (m.group("b"), m.group("a")):
        if SUBJECT_LETTERS.fullmatch(side.strip()):
            return "%s %s" % (side.strip(), m.group("num"))
    return code


def with_file_codes(closed: list[dict]) -> list[dict]:
    """Each listed course under the code its catalog prints, the stored form kept as
    "file_code". The code itself changes, not a "printed" twin, because the scorer keys
    the closed list by code: a record placing ACCTG 101 must meet ACCTG 101 there."""
    for c in closed:
        k = file_code(c.get("code"))
        if k != c.get("code"):
            c["file_code"], c["code"] = c.get("code"), k
    return closed


def group_programs(progs: list[dict], rows: list[dict]) -> list[dict]:
    by_cn: dict[str, list[dict]] = {}
    for r in rows:
        by_cn.setdefault(str(r.get("program_control_number")), []).append(r)
    out, seen = [], set()
    for p in progs:
        cn = str(p.get("control_number"))
        if cn in seen:
            continue
        seen.add(cn)
        mine = by_cn.get(cn, [])
        out.append({"control_number": cn, "title": p.get("program_title") or "", "award": p.get("award"),
                    "status": p.get("status"), "top_code": p.get("top_code"),
                    "shape": shape_of(p.get("award")),
                    "closed_list": with_file_codes(P.closed_from_rows(mine)),
                    "load_id": mine[0].get("load_id") if mine else None})
    return out


def shape_of(award: str | None) -> str:
    """The pilot's four shapes, named from the award alone: the extraction and
    the display read `shape`, and a full college has no hand-picked slot."""
    kind = P.award_kind(award)
    return {"adt": "adt", "as": "degree", "aa": "degree", "bs": "degree",
            "coa": "certificate", "noncredit": "noncredit"}.get(kind, "other")


# ── the catalog's program pages ────────────────────────────────────────────
def sitemap_urls(xml_text: str) -> tuple[list[str], list[str]]:
    """(page addresses, nested sitemap addresses) a sitemap or sitemap index
    lists. Malformed XML reads as none, never as an error."""
    try:
        root = ET.fromstring(xml_text.encode() if isinstance(xml_text, str) else xml_text)
    except ET.ParseError:
        return [], []
    pages, nested = [], []
    for el in root.iter():
        tag = el.tag.rsplit("}", 1)[-1]
        if tag != "loc" or not (el.text or "").strip():
            continue
        url = el.text.strip()
        parent_is_index = root.tag.rsplit("}", 1)[-1] == "sitemapindex"
        (nested if parent_is_index else pages).append(url)
    return pages, nested


def district_scope(start: str, registry_urls: list[str]) -> str | None:
    """The path a district catalog gives this college, when another college's
    catalog address is on the same host. Four districts publish one CourseLeaf
    host for several colleges (catalog.cccd.edu/orange-coast/, /golden-west/,
    /coastline/; catalog.nocccd.edu, catalog.gcccd.edu, catalog.vcccd.edu), and
    the host's sitemap lists every college's pages, so without it Fullerton's
    Accounting A.A. competes with Cypress's for one page. The scope is the first
    segment of this college's own address; a host no other college shares has
    none, and the read keeps the whole host as it did at Cerritos."""
    host = urllib.parse.urlparse(start).netloc.lower()
    others = [u for u in registry_urls
              if u and urllib.parse.urlparse(u).netloc.lower() == host and u.rstrip("/") != start.rstrip("/")]
    seg = [x for x in (urllib.parse.urlparse(start).path or "/").split("/") if x]
    return "/%s/" % seg[0] if others and seg else None


YEAR_SEGMENT = re.compile(r"^(current|\d{4}|(19|20)\d{2}-(19|20)?\d{2})$", re.I)


def year_scope(start: str, platform: str | None) -> str | None:
    """An own-HTML catalog's own path (/current/), so its sitemap's past years
    stay out. Skyline's sitemap lists 48,034 pages across every catalog year
    since 2017-18; the read stopped at MAX_PAGES and took 40 of its 62 picks
    from /1718/, /1819/ and /1920/ (run 39024299478, S404). The scope runs
    through the address's year segment (Coalinga: /catalog/2026-2027/); an
    address that names no year (a landing page) keeps the whole host."""
    if platform != "custom_html" or not start:
        return None
    seg = [x for x in (urllib.parse.urlparse(start).path or "/").split("/") if x]
    for i, x in enumerate(seg):
        if YEAR_SEGMENT.match(x):
            return "/%s/" % "/".join(seg[:i + 1])
    return None


def in_scope(url: str, scope: str | None) -> bool:
    return not scope or (urllib.parse.urlparse(url).path or "/").startswith(scope)


INDEX_FILE = re.compile(r"/index\.html?$", re.I)


def dir_form(url: str) -> str:
    """A CourseLeaf page's address as its directory: <dir>/index.html serves the
    same page as <dir>/. Coastline's catalog (catalog.cccd.edu, the Coast district)
    lists every program page as .../business-as/index.html, and NOT_PROGRAM_PATH,
    written to keep catalog index files out, dropped all of them: 109 of 159
    programs found no page (run 38406172949, S380)."""
    return INDEX_FILE.sub("/", (url or "").split("#")[0])


def link_page_ok(url: str, scope: str | None) -> bool:
    """A page the link search found may stand for a program only where a sitemap
    page could: inside this college's scope, and never a course list, policy,
    archive or PDF. Coastline's course listing for Real Estate
    (course-descriptions/credit-courses/re/) names every RE course, so it read as
    the program's page at coverage 1.0 and would have been extracted as one (run
    38406172949, S380: five programs on three course listings)."""
    url = dir_form(url)
    path = urllib.parse.urlparse(url or "").path or "/"
    return bool(url) and in_scope(url, scope) and not NOT_PROGRAM_PATH.search(path)


def child_pages(page_url: str, links: list[dict] | None, start: str, scope: str | None = None) -> list[str]:
    """The program pages a page links beneath its own address. Coastline's sitemap
    lists its subject pages (pathways/<area>/<subject>/) and few of the program
    pages each one links (.../business/marketing-applied-as/), so 114 of 159
    programs found no page and the link search reached ten of them (run
    38412902035, S381). A page's children pass the sitemap's own filter; a menu's
    links to other sections are not beneath the page and stay out."""
    base = dir_form(page_url)
    path = urllib.parse.urlparse(base).path or "/"
    if not path.endswith("/"):
        return []
    kids = []
    for ln in links or []:
        u = dir_form(ln.get("href") or "")
        p = urllib.parse.urlparse(u).path or "/"
        if p.startswith(path) and len(p) > len(path) and P.same_site(u, start):
            kids.append(u)
    return program_candidates(kids, start, scope)


def program_candidates(urls: list[str], start: str, scope: str | None = None) -> list[str]:
    """The sitemap's pages that sit in a program section of this catalog: the
    catalog's own host (and, on a district host, this college's own path), a
    path a program section uses, and nothing a course list, policy, archive or
    PDF uses. Deduplicated, in the sitemap's order."""
    out, seen = [], set()
    for u in urls:
        u = dir_form(u)
        if not P.same_site(u, start) or u in seen or not in_scope(u, scope):
            continue
        path = urllib.parse.urlparse(u).path or "/"
        if path.count("/") < 2 or NOT_PROGRAM_PATH.search(path) or not PROGRAM_PATH.search(path):
            continue
        seen.add(u)
        out.append(u)
    return out


# ── giving each program its page ───────────────────────────────────────────
# A number may end in letters and digits: Riverside City's Cosmetology Concepts
# lists COS 60A1 and COS 60B3, which the net read as no code at all, so the page
# never reached the exact test (S357, run 38077405309).
CODE_TOKEN = re.compile(r"\b([A-Z][A-Z&]{0,7})[\s\-]?(C?\d{1,4}(?:\.\d{1,2})?(?:[A-Z]{1,2}\d{0,2})?)\b")
CODE_TOKEN_2 = re.compile(r"\b([A-Z][A-Z&]{0,7}\s[A-Z&]{1,6})[\s\-]?(C?\d{1,4}(?:\.\d{1,2})?(?:[A-Z]{1,2}\d{0,2})?)\b")
# NOCCCD prints the campus letter as its own word, as the state's file stores it: HORT 001 F at
# Fullerton, C at Cypress. The net read HORT 001 and found none of Nursery Management's 14
# listed courses on its own page; 312 of 326 Fullerton programs went unfound (run 38670930336).
CODE_TOKEN_3 = re.compile(r"\b([A-Z][A-Z&]{0,7})[\s\-]?(C?\d{1,4}(?:\.\d{1,2})?[A-Z]{0,2})[ \u00a0]([A-Z])\b")
# A subject may carry a slash, as the state's file stores it: Crafton Hills' noncredit CNA/N 621
# and its Kinesiology KIN/D 130A. The net read N 621 and turned ten noncredit programs away from
# their own pages, each placing every listed course (capture-only run 39091435061, S413); the
# exact test already reads the slash (SUBJ_JOIN, Glendale's CS/IS, S408). The state's file
# sometimes drops the slash (Foundations in English Language's ESLN601, Home Health Aide's
# CNAN626, where the page prints ESL/N 601), so the net reads both forms.
CODE_TOKEN_4 = re.compile(r"\b([A-Z][A-Z&]{0,7}/[A-Z&]{1,6})[\s\-]?(C?\d{1,4}(?:\.\d{1,2})?(?:[A-Z]{1,2}\d{0,2})?)\b")


def page_codes(text: str) -> set[str]:
    """Every course-code-like token on a page, in the pilot's normal form, read
    with a one-word subject (HED 100) and a two-word one (REAL ES 7) both, since
    "A.S.-T HED 100" would otherwise read as subject "T HED". A coarse net: it
    only decides which programs are worth the exact test, so it may over-reach."""
    t = text or ""
    return ({P.norm_code(a + " " + b) for a, b in CODE_TOKEN.findall(t)} |
            {P.norm_code(a + " " + b) for a, b in CODE_TOKEN_2.findall(t)} |
            {P.norm_code(a + " " + b + c) for a, b, c in CODE_TOKEN_3.findall(t)} |
            {P.norm_code(a + " " + b) for a, b in CODE_TOKEN_4.findall(t)} |
            {P.norm_code(a.replace("/", "") + " " + b) for a, b in CODE_TOKEN_4.findall(t)})


def page_net(got: dict) -> set[str]:
    """The coarse net's codes for one loaded page: its visible text, its textContent, and
    its hidden tab panels read cell by cell. Coastline prints each program's courses only
    in a hidden Requirements tab, and textContent runs every code into the cell before it
    ("Units3BCI C100Introduction"), so the net read none of Building Codes Inspector A.S.'s
    ten listed courses on its own page and refused 98 of the 106 programs it found no page
    for (capture-only run 38438077425, S382). The link search has no net and read
    Information Technology A.S.'s page the same way at coverage 1.0, from the tab."""
    return page_codes("\n".join([got.get("body") or "", got.get("content") or "", P.hidden_tabs_text(got)]))


# A CourseLeaf address names the award in its last segment: field-ironworkers-aa,
# public-health-science-as-t, medical-assistant-certifciate-achievement (the
# catalog's own spelling), energy-corps-certificate-completion. Read from the
# address as it stands: the first cut read it with its hyphens turned to spaces,
# so "aa-t" read as no award at all and the Anthropology A.A. took the A.A.-T's
# page (run 37961137169).
SLUG_AWARD = [
    ("adt", re.compile(r"-a[as]-?t/?$")),
    ("as", re.compile(r"-as/?$")),
    ("aa", re.compile(r"-aa/?$")),
    ("bs", re.compile(r"-bs/?$|bachelor")),
    ("coa", re.compile(r"certif\w*-(?:of-)?achievement|-coa/?$")),
    ("noncredit", re.compile(r"certif\w*-(?:of-)?(?:completion|competency)|noncredit")),
    # Coastline spells some awards out: marketing-associate-science-degree,
    # business-administration-2.0-associate-science-degree-transfer,
    # project-management-essentials-certificate-specialization (S381). The transfer
    # form is tested first, as "-as-t" is above.
    ("adt", re.compile(r"associate-(?:in-|of-)?(?:science|arts)-degree-(?:for-)?transfer/?$")),
    ("as", re.compile(r"associate-(?:in-|of-)?science-degree/?$")),
    ("aa", re.compile(r"associate-(?:in-|of-)?arts-degree/?$")),
    ("other", re.compile(r"certif\w*-(?:of-)?specialization/?$")),
    # Endings the committed addresses print that the rows above miss (S689; lane NEXT (4), measured on the passing
    # records' addresses: -for-transfer 16, -as-t-degree and -aa-t-degree 27, -adt 30, -ca 204, each naming the
    # program's own award on every one).
    ("adt", re.compile(r"-for-transfer/?$|-a[as]-?t-degree/?$|-adt/?$")),
    ("coa", re.compile(r"-ca/?$")),
]
# "-certificate" and "-cert" name a certificate and not which: Certificate of Achievement on 549 passing records'
# addresses, a noncredit certificate on 7 (S689). Such an address names both kinds, so it rules out a degree and
# leaves the certificate's kind to the page's other words.
SLUG_CERTIFICATE = re.compile(r"-cert(?:ificates?)?/?$")


# Grossmont addresses a degree and its certificate on one page as
# law-enforcement-as-certificate-achievement and arabic-aa-certificate-achievement: one course
# list under "Associate Degree Major Requirements", then "Any student who chooses to complete
# only the courses required for the above major qualifies for a Certificate of Achievement"
# (page read 39750446541, S446). SLUG_AWARD read the certificate alone, so the A.S. scored no
# award on its own page and lost it to the certificate: 6 of Grossmont's 15 page-claimed. Such
# an address names both awards.
SLUG_DEGREE_CERT = re.compile(r"-(a[as])-(?:cert\w*-(?:of-)?achievement|ca)/?$")


def slug_awards(url: str) -> set[str]:
    """Every award an address names: both for a degree-and-certificate address
    (SLUG_DEGREE_CERT), else slug_award()'s one, else none."""
    path = _slug_path(url)
    m = SLUG_DEGREE_CERT.search(path)
    if m:
        return {m.group(1), "coa"}
    one = slug_award(url)
    if one:
        return {one}
    return {"coa", "noncredit"} if SLUG_CERTIFICATE.search(path) else set()


def _slug_path(url: str) -> str:
    """An address's path, lowercased. A term or year after the award stays (Antelope Valley's eLumen addresses,
    "-as-fall-2026" over a certificate's list and "-cert-fall-2026" over a degree's, would read the wrong award on
    38 passing records; S689), so keep-the-better's TERM_TAIL alone sets it aside."""
    return urllib.parse.unquote(urllib.parse.urlparse(url or "").path).lower()


def slug_award(url: str) -> str | None:
    """The award an address names in its last segment, or None."""
    path = _slug_path(url)
    for kind, pat in SLUG_AWARD:
        if pat.search(path):
            return kind
    return None


# An eLumen heading's award, where the address names none (S727, f-elumen-sister-award-swap-s721). Antelope Valley
# heads a degree "Computer Applications AS" and its certificate "Computer Applications Cert", and addresses them
# computer-applications-as-fall-2026 and computer-applications-cert-fall-2026, whose term tail slug_awards() sets aside
# (S689). Neither the address nor AWARD_WORDS read either award, so every sister pair tied on the label, the lower
# control number kept the first page in the pages' order, and the other took its sister's: about 47 programs. College
# of the Redwoods heads a certificate "Aquaculture Technology, CA" and its degree "Aquaculture Technology" over the
# line "A.S. Degree (" (site_award_subheading), and handed 42895 and 45557 their degree's page and 45595 its
# certificate's. The heading's closing abbreviation names the award (the address still decides first), and a heading
# that prints the title alone names the award its next line prints alone. HEADING_AWARD_READ = False reads as before.
# Both readings apply on an eLumen catalog alone (ELUMEN_HOST): El Camino's Acalog page heads an A.S. and its
# certificate "Marketing, AS" over "Degree & Certificate: ...", and the closing "AS" took certificate 19861's award
# away, so ten certificates read no page (S727 second reader, round 1, finding 1).
HEADING_AWARD_READ = True
ELUMEN_HOST = re.compile(r"(?:^|\.)elumenapp\.com$", re.I)
HEADING_AWARD_TAIL = re.compile(r"(?:,\s*|\s)(A[AS]-T|AS|AA|BS|CA|COA|Cert)\.?\s*$")
HEADING_TAIL_KINDS = {"AA-T": {"adt"}, "AS-T": {"adt"}, "AS": {"as"}, "AA": {"aa"}, "BS": {"bs"}, "CA": {"coa"},
                      "COA": {"coa"}, "Cert": {"coa", "noncredit"}}   # "Cert" names a certificate, not which (SLUG_CERTIFICATE)
AWARD_LINE_KINDS = {"as", "aa", "coa"}   # the awards Redwoods prints on the line under a title-alone heading


def on_elumen(page: dict) -> bool:
    """Whether the page is an eLumen catalog's (its address's host is elumenapp.com), where the heading readings apply."""
    return bool(ELUMEN_HOST.search(urllib.parse.urlparse(page.get("url") or "").hostname or ""))


def _page_heads(page: dict) -> list[str]:
    """A page's heading and its title before the site's name, as site_heading_names() reads them."""
    title0 = site_title_head(page)
    return [x for x in ((page.get("h1") or "").strip(), title0) if x]


def heading_award_tail(page: dict) -> set[str]:
    """The awards a page's heading names by its closing abbreviation ("Welding AS", "Welding Cert", "Addiction Studies,
    CA"), else its title's; empty when neither closes on one, or the line is in capitals (a shouted line reads "AS" as
    a word)."""
    for head in _page_heads(page):
        letters = [c for c in head if c.isalpha()]
        if letters and sum(c.isupper() for c in letters) > 0.6 * len(letters):
            continue
        m = HEADING_AWARD_TAIL.search(head)
        if m:
            return HEADING_TAIL_KINDS[m.group(1)]
    return set()


def page_award_subheading(page: dict, program: dict) -> str | None:
    """The award line under a heading that prints the program's title alone (site_award_subheading), or None."""
    for head in _page_heads(page):
        sub = site_award_subheading(page, head, program)
        if sub:
            return sub
    return None


def heading_exact(page: dict, program: dict) -> int:
    """1 when the page's award was read from its heading (heading_award_tail, page_award_subheading) and the heading's
    words, its award set aside, are the program's title words exactly, and the award it reads is the program's (S727
    second reader, finding 2: unchecked, El Camino 19888 and 39056 ranked an AS-T or AA-T page first); else 0, and 0
    off an eLumen catalog (on_elumen). candidates() ranks such a page above one
    whose heading only holds the title, after the award and the title share: Antelope Valley's Refrigeration Specialist
    A.S. (10234) finds every word of its title and every one of its four courses on the Air Conditioning & Refrigeration
    Specialist AS page too, and Computer Networking (14791) on Computer Networking Multi-Platform Cert. page_winners()
    reads no exactness: two state records of one catalog program still share its one page (Elementary Teacher
    Education 43964 and Elementary Teacher Education: Integrated Programs 45736)."""
    want = set(P.title_tokens(program.get("title") or ""))
    if not want or not HEADING_AWARD_READ or not on_elumen(page):
        return 0
    kind = P.award_kind(program.get("award"))
    for head in _page_heads(page):
        letters = [c for c in head if c.isalpha()]
        m = HEADING_AWARD_TAIL.search(head)
        if m and not (letters and sum(c.isupper() for c in letters) > 0.6 * len(letters)):
            return int(kind in HEADING_TAIL_KINDS[m.group(1)] and set(P.title_tokens(head[:m.start()])) == want)
        if site_award_subheading(page, head, program):
            return int(set(P.title_tokens(head)) == want)
    return 0


def label_score(page: dict, program: dict) -> tuple[int, float]:
    """(1 when the page names the program's award, the share of the program's
    title words the page names) from its heading, title and address. An address
    that names an award decides the first: an A.A. program on an A.A.-T page
    scores 0 though "A.A." appears in "A.A.-T"."""
    words = " ".join([page.get("h1") or "", page.get("title") or "",
                      urllib.parse.unquote(urllib.parse.urlparse(page.get("url") or "").path).replace("-", " ")]).lower()
    kind = P.award_kind(program.get("award"))
    named = slug_awards(page.get("url") or "")
    elumen = HEADING_AWARD_READ and on_elumen(page)
    tail = heading_award_tail(page) if elumen and not named else set()
    if named:
        award_hit = int(kind in named)
    elif tail:
        award_hit = int(kind in tail)
    else:
        award_hit = int(any(re.search(p, words) for p in P.AWARD_WORDS.get(kind, [])))
        if not award_hit and elumen and kind in AWARD_LINE_KINDS:
            award_hit = int(bool(page_award_subheading(page, program)))
    tokens = P.title_tokens(program.get("title") or "")
    hits = sum(1 for w in tokens if re.search(r"\b" + re.escape(w) + r"\b", words))
    return award_hit, round(hits / len(tokens), 3) if tokens else 0.0


# The words an award adds to a heading ("Physical Sciences - Associate in Science"),
# set aside before a heading is matched to a program's title: "science" in an A.S.
# heading is the award, not the subject (S366).
HEADING_AWARD = re.compile(
    # Barstow heads an ADT "Associate of Arts Degree for Transfer, Social Justice" (S811): "degree" before "for".
    r"associate (?:in|of) (?:science|arts)(?: degree)?(?: (?:for )?transfer(?: degree)?)?|"
    r"certificate of (?:achievement|accomplishment|completion|competency)|transfer degree|"
    r"\ba\.?\s?[as]\.?(?:\s*-\s*t)?\b|\bdegree\b|\bcertificate\b", re.I)
# Hartnell's PDF writes "Business Information Worker Level -1" (S411).
LEVEL = re.compile(r"\blevel\s*-?\s*(\d+|[ivx]+)\b", re.I)
# A level or part written in roman numerals or digits is one number (S811): Barstow's catalog prints "Warehousing
# and Logistics, Level 1" where the state names "Warehousing & Logistics Level I", and "Level II" beside "Level 2".
ROMAN_DIGITS = {"i": "1", "ii": "2", "iii": "3", "iv": "4", "v": "5", "vi": "6", "vii": "7", "viii": "8", "ix": "9",
                "x": "10"}


def level_number(s: str | None) -> str | None:
    """A level's number as digits ("I", "1" and "01" are "1"), or None."""
    w = (s or "").strip().lower()
    if w.isdigit():
        return w.lstrip("0") or "0"
    return ROMAN_DIGITS.get(w)


def level_of(text: str | None) -> str | None:
    """The level a title or heading names ("Level I", "Level -1"), as digits, or None."""
    m = LEVEL.search(text or "")
    return level_number(m.group(1)) if m else None
# A page title ends in the site's name after a "|" or, in CourseLeaf's
# breadcrumb form, a "<" ("Aging Studies, Associate of Arts Degree < Coastline College").
TITLE_SPLIT = re.compile(r"\s*\|\s*|\s+<\s+")
BANNER_SHARE = 0.5     # an h1 on half the pages read, and on at least
BANNER_PAGES = 10      # this many, is the catalog's banner, not a page's heading


def drop_banner_h1(pages: list[dict]) -> str | None:
    """Blank an h1 the catalog prints on every page, so a page's heading is read
    from its title. Every Coastline page's h1 is "ACADEMIC CATALOGS" (run
    38412902035, S381), so no page reached through its hidden text could name its
    program, and the heading rule turned each one away. Returns the banner."""
    counts: dict[str, int] = {}
    for pg in pages:
        h = (pg.get("h1") or "").strip()
        if h:
            counts[h] = counts.get(h, 0) + 1
    if not counts:
        return None
    h, n = max(counts.items(), key=lambda kv: kv[1])
    if n < BANNER_PAGES or n < BANNER_SHARE * len(pages):
        return None
    for pg in pages:
        if (pg.get("h1") or "").strip() == h:
            pg["h1"] = ""
    return h


def heading_match(page: dict, program: dict) -> tuple[float, float]:
    """(the share of the program's title words its heading names, the share of the
    heading's own words the title names), award words set aside. The heading is the
    page's h1, else its title before a "|". A title word and a heading word match when
    equal, or when one begins the other and both run past three letters (Science,
    Sciences). Two different levels ("Level 2", "Level 1") score (0, 0)."""
    head = page.get("h1") or TITLE_SPLIT.split(page.get("title") or "")[0]
    title = program.get("title") or ""
    lt, lh = level_of(title), level_of(head)
    if lt and lh and lt != lh:
        return 0.0, 0.0
    t = set(P.title_tokens(title))
    h = set(P.title_tokens(HEADING_AWARD.sub(" ", head)))
    if not t or not h:
        return 0.0, 0.0

    def named(words, others):
        return sum(1 for w in words if w in others or any(
            len(w) > 3 and len(x) > 3 and (x.startswith(w) or w.startswith(x)) for x in others))
    return round(named(t, h) / len(t), 3), round(named(h, t) / len(h), 3)


# A page reached only through its hidden text must name the program in its heading.
# Long Beach City hides an A-Z course index that names every course in its catalog,
# so every page held every program's codes in textContent and cleared the coverage
# net; Photography A.A.'s page went to seven programs (run 38152016534, S366).
# Measured on that run's 74 records that placed none: these two shares kept the 10
# programs read from their own page and turned away 58 of the rest.
HIDDEN_HEADING_TITLE = 0.5    # the heading names half the title's words
HIDDEN_HEADING_OWN = 0.6      # and the title names 60% of the heading's own words


def heading_names_program(page: dict, program: dict) -> bool:
    of_title, of_heading = heading_match(page, program)
    return of_title >= HIDDEN_HEADING_TITLE and of_heading >= HIDDEN_HEADING_OWN


# A general education pattern (Cal-GETC, IGETC, the CSU GE Breadth pattern). Glendale's Cal-GETC
# certificate page (/programs/CALGETC/completion-requirements-zaZdl) lists courses in every
# discipline, and it was a candidate for 17 programs in capture 43366669415 (S646): the
# certificate kept it and 16 others (Speech/Communication A.A., Social Science A.A., Spanish
# A.A.-T among them) filed it as a page they lost. A pattern's page is never another program's list.
GE_PATTERN = re.compile(r"\bcal[\s-]?getc\b|\bigetc\b|\bcsu[\s-]*ge\b|\bcsu[\s-]general[\s-]education\b|"
                        r"\bgeneral[\s-]education[\s-](?:breadth|pattern)|"
                        # the patterns under their long names (Crafton Hills, Victor Valley; S653)
                        r"\b(?:california|intersegmental)[\s-](?:general[\s-]education|ge)[\s-]transfer[\s-]curriculum\b|"
                        # Taft's "Intersegmental GE Transfer Curriculum", Skyline's "California State University
                        # General Education" (S653)
                        r"\bcalifornia[\s-]state[\s-]university[\s-]general[\s-]education\b", re.I)


def ge_pattern(text: str | None) -> bool:
    """Whether a title or heading names a general education pattern."""
    return bool(GE_PATTERN.search(text or ""))


def ge_pattern_page(pg: dict) -> bool:
    """A page whose Coursedog code, heading, title or address names a general education pattern."""
    path = urllib.parse.unquote(urllib.parse.urlparse(pg.get("url") or "").path).replace("/", " ")
    return any(ge_pattern(x) for x in (pg.get("code"), pg.get("h1"), pg.get("title"), path))


# A heading's state control number: LACCD's catalog PDFs print it beside the award ("English T032905G AA-T",
# "Equine Science AS P002809C"), a letter, the number with a leading zero, a letter.
GE_CONTROL = re.compile(r"(?<![A-Za-z0-9])[A-Z]?0*(\d{5})[A-Z]?(?![A-Za-z0-9])")
# The district's own print of a control number: a campus letter, six digits, a letter (T042296D, V032851G, M003340C).
# Unambiguous, it names its program with or without title words, wherever the award sits (S654 second reader).
DISTRICT_CONTROL = re.compile(r"(?<![A-Za-z0-9])[A-Z]0(\d{5})[A-Z](?![A-Za-z0-9])")
# Words a pattern page's heading prints that say nothing of which program it is (S653 third reader): the district,
# a stray "GE" or "Associate" left once the award and the pattern are set aside, a PDF table's "Y".
GE_HEAD_NOISE = {"laccd", "ge", "associate", "y"}
# A version or a number in a title: "2.0", "2", "v2", "Version 2", "V2.0" all read 2.
GE_NUMBER = re.compile(r"\b(?:v(?:ersion)?\s*)?(\d+(?:\.\d+)?)\b", re.I)


def _award_start(text: str) -> int:
    """Where a heading's award begins (NCL_ADT, NCL_KIND), the end when it prints none: the title and its version
    sit before it, its unit counts after ("Chemistry 2.0 AS-T 37.5")."""
    letters = [c for c in text if c.isalpha()]
    shouting = bool(letters) and sum(c.isupper() for c in letters) > 0.6 * len(letters)
    at = len(text)
    for pat in NCL_ADT + [p for _, p in NCL_KIND if not (shouting and not p.flags & re.I)]:
        m = pat.search(text)
        if m:
            at = min(at, m.start())
    return at


def ge_identity(text: str | None, heading: bool = False) -> tuple[frozenset, frozenset, frozenset]:
    """(title words, identity tokens, numbers) of a title, or of a heading's part before its award with its
    control number and noise words set aside. Identity is a Roman numeral or an option letter (Spanish II,
    Level I, Option A); numbers are versions in any spelling, "2.0" and "v2" alike."""
    t = text or ""
    if heading:
        t = GE_CONTROL.sub(" ", t[:_award_start(t)])
    nums = frozenset(re.sub(r"\.0+$", "", m.group(1)) for m in GE_NUMBER.finditer(t))
    words, ident = ncl_words(GE_NUMBER.sub(" ", t))
    words = frozenset(w for w in words if not (heading and w in GE_HEAD_NOISE))
    # ncl_words writes a Roman numeral as its digits (S811); here a digit is a version (nums), so the numerals are
    # read again from the text itself and kept as identity.
    romans = frozenset("r" + level_number(w) for w in re.findall(r"[a-z]+", GE_NUMBER.sub(" ", t).lower())
                       if ROMAN.match(w))
    return words, frozenset(x for x in ident if not x.isdigit()) | romans, nums


def ge_page_owner(pg: dict, programs: list[dict]) -> dict | None:
    """The one listed program a general education pattern's page belongs to, or None (S653). Riverside City
    heads each transfer degree's own page with the degree and the pattern it follows, "Sociology - Associate
    in Arts for Transfer (ADT) - AA696 (CalGETC)", and under the S646 rule each lost its own page (36
    page_claimed in capture 43619958385). The pattern's words set aside, every component the heading prints
    must agree with the program, each one comparison here:
      control  a heading printing a listed program's control number in the district's print (T038461G) is
               that program's page and no other's (LA Trade-Tech's cut PDF windows, "Development T038461G
               AA-T"); a bare five-digit run only when the heading's title words agree with the program's at
               least one way (S654);
      title    the heading's words before its award are the program's title words, both ways ("Art History
               AA-T" is never History's, "Business Administration: Accounting" never plain Business
               Administration's);
      identity a Roman numeral or option letter agrees (Spanish II is never Spanish I's, Option B never A's);
      award    a heading that names an award takes that award only (Moreno Valley's MAS643, the A.S.-T's
               page, is never its Administration of Justice A.S.'s);
      version  a number in the title part ("2.0", "2", "v2") goes to the sibling printing the same one where
               one is listed; where none is, a program printing no number keeps it (Moreno Valley's one
               Physics, 43792, on its 2.0 page), and a heading printing none goes to the sibling printing none.
               A number after the award is units, never a version.
    More than one program left, or none, owns nothing. A pattern's own page ("Cal-GETC - Certificate of
    Achievement", Glendale's, the S646 case) names no program once the pattern is set aside."""
    head = GE_PATTERN.sub(" ", pg.get("h1") or TITLE_SPLIT.split(pg.get("title") or "")[0] or "")
    words, ident, nums = ge_identity(head, heading=True)
    # A control number in the district's own print (DISTRICT_CONTROL: "T042296D C", "AA-T V032851G", "ASSOCIATE OF
    # ARTS (AA) Accounting (M003340C)") names its listed program, whatever words or award sit around it (S654 second
    # reader: the narrower cut-window rule refused 84 of main's 314 right namings).
    district = {m.group(1) for m in DISTRICT_CONTROL.finditer(head)}
    if district:
        named = [p for p in programs if str(p.get("control_number") or "").lstrip("0").zfill(5) in district]
        if named:
            return named[0] if len(named) == 1 else None
    # A bare five-digit run names its program only when the heading has title words and they agree with the
    # program's title at least one way (COBIx on #3324 and 6887933755, S654): a ZIP code, a five-digit course id or
    # "LACCD 92506 Cal-GETC" never skips the title, award and version checks below, and a program with no title
    # words is never named by a bare number.
    ctl = {m.group(1) for m in GE_CONTROL.finditer(head)} - district
    if ctl and words:
        named = []
        for p in programs:
            if str(p.get("control_number") or "").lstrip("0").zfill(5) not in ctl:
                continue
            tw = ge_identity(p.get("title"))[0]
            if tw and _ge_title_one_way(tw, words):
                named.append(p)
        if named:
            return named[0] if len(named) == 1 else None
    if not words:
        return None
    kinds = award_kinds_in(head)
    classes = [c for c in kinds if c in NCL_CLASS]
    kinds = {k for k in kinds if k not in NCL_CLASS}

    def award_agrees(p):
        kind = P.award_kind(p.get("award"))
        return all(kind in NCL_CLASS[c] for c in classes) and (not kinds or kind in kinds)
    fits = []
    for p in programs:
        tw, tid, tn = ge_identity(p.get("title"))
        if tw and all(_named(w, words) for w in tw) and all(_named(h, tw) for h in words) and tid == ident \
                and award_agrees(p) and (not tn or not nums or tn == nums):
            fits.append((p, tn))
    if any(tn == nums for _, tn in fits):
        fits = [f for f in fits if f[1] == nums]
    return fits[0][0] if len(fits) == 1 else None


def _ge_title_one_way(title_words: frozenset, head_words: frozenset) -> bool:
    """Whether a program's title words and a heading's agree at least one way: every title word in the heading,
    or every heading word in the title."""
    return all(_named(w, head_words) for w in title_words) or all(_named(h, title_words) for h in head_words)


def ge_page_names_program(pg: dict, program: dict, programs: list | None = None,
                          owners: dict | None = None) -> bool:
    """Whether a general education pattern's page belongs to this program among the college's listed
    programs (ge_page_owner); programs left None weighs the program alone. owners, when given, holds each
    page's owner among these same programs, keyed by the heading and title the owner is read from, so
    assign() works a page's owner out once (COBIx on #3324, S654); never share one across program lists."""
    if owners is None or programs is None:
        owner = ge_page_owner(pg, programs if programs is not None else [program])
    else:
        key = (pg.get("h1"), pg.get("title"))
        if key not in owners:
            owners[key] = ge_page_owner(pg, programs)
        owner = owners[key]
    if owner is None:
        return False
    if owner is program:
        return True
    cn = program.get("control_number")
    return cn is not None and owner.get("control_number") == cn


def candidates(program: dict, pages: list[dict], programs: list | None = None,
               owners: dict | None = None) -> list[dict]:
    """Every page naming at least ACCEPT_SHARE of the program's listed courses,
    best first: the page naming its award, then the larger share of its title,
    then the higher coverage. programs is every listed program at the college (assign()
    passes it), so a pattern's page goes to the one program it belongs to (ge_page_owner);
    owners is assign()'s cache of those owners, one per page (ge_page_names_program)."""
    courses = program["closed_list"]
    if not courses:
        return []
    want = {P.norm_code(c.get("code") or "") for c in courses}
    kind = P.award_kind(program.get("award"))
    out = []
    for pg in pages:
        if net_hits(courses, pg["codes"]) < P.ACCEPT_SHARE * len(want) * 0.8:   # the coarse net, with slack
            continue
        # A Coursedog tab whose program code names another award is no candidate: a local
        # degree never reads its transfer sibling's tab, nor a certificate its degree's
        # (cd_code_kind, S456). An award the codes cannot name ("other") reads as before.
        if pg.get("code_kind") and kind != "other" and pg["code_kind"] != kind:
            continue
        # A general education pattern's page lists courses in every discipline, so it names
        # most of many programs' lists; it is the list of a program only when the program is
        # that pattern (ge_pattern(), S646), or when its heading names the program beside the
        # pattern (ge_page_names_program(), S653: Riverside City's transfer degrees).
        if ge_pattern_page(pg) and not ge_pattern(program.get("title")) \
                and not ge_page_names_program(pg, program, programs, owners):
            continue
        fb = P.find_codes(pg.get("body") or "", courses)
        fc = P.find_codes(pg.get("content") or "", courses)
        text, found, field = P.best_text(pg["got"], fb, fc, courses, bool(program.get("tabs_with_prose")))
        cov = P.coverage(found, courses)
        if cov < P.ACCEPT_SHARE:
            continue
        if field == "textContent" and not heading_names_program(pg, program):
            continue   # hidden text alone is no evidence: an index names every course
        if RC.applies(program):
            # Rules B, C and A (S683): a program whose filed record placed none of its courses reads only a page
            # printing its own title with its award, read with every tab; never course descriptions or a GE page.
            kept, _ = RC.site_page(pg, program, text, found, field)
            if kept is None:
                continue
            text, found, field = kept
            cov = P.coverage(found, courses)
        award_hit, title = label_score(pg, program)
        if len(want) < SMALL_LIST and title < 0.5:
            continue   # a list this short names its courses on many pages; the page must name the program too
        out.append(candidate_entry(pg, program, text, found, field, cov))
        if RC.applies(program):
            tabs_out = RC.descriptions_tabs(pg, program)
            if tabs_out:
                # Rule B typed this entry without its own descriptions tab (S741): filed on the source, so each
                # page read this way is named.
                out[-1]["label"]["descriptions_tabs"] = tabs_out
    out.sort(key=lambda c: c["key"], reverse=True)
    return out


def candidate_entry(pg: dict, program: dict, text: str, found: dict, field: str, cov: float) -> dict:
    """One page's candidate entry for a program, as candidates() files it and site_pinned()'s low bind does."""
    award_hit, title = label_score(pg, program)
    section, heading, fit = section_match(text, program, title)
    exact = heading_exact(pg, program) if award_hit else 0
    return {"url": pg["url"], "group": pg.get("group") or pg["url"], "coverage": cov, "found": found,
            "text": text, "field": field,
            "got": pg["got"], "label": {"award": award_hit, "title": title, "section": section,
                                        "section_line": heading, "section_fit": fit, "exact": exact},
            "heading": pg.get("h1") or "", "one_program": bool(pg.get("code")),
            "names_control_number": pg.get("control_number"),
            "program": {"title": program.get("title") or "", "status": program.get("status")},
            "key": (award_hit, title, exact, round(cov, 3))}


def round_low_bind(program: dict, pg: dict, programs: list | None = None) -> tuple[dict | None, str | None]:
    """(the candidate entry a round pin binds on its page at low coverage, why it binds low), or (None, None) where
    the page's refusal is not the listed share alone (Sam, 2026-11-29, r-round-pins-bind-low-coverage-sam-2026-11-29).

    site_pinned() calls it only for a catalog-check round's pin (the pin carries `round`) whose page's heading names
    the program and which candidates() refused. San Joaquin Delta's free capture (run 46286476338) refused all 19 of
    its round pins this way: the &print pages' codes are read (NURSPT 10 ... on Psychiatric Technician's page, DMEDIA
    9011 ... on Digital Media Content Entrepreneurship's, the S703 page read 45026053479 printed them), and the
    state's lists name other codes, so the coarse net read 0 of 6 or the coverage 0.40. The page binds when the only
    loss is the coarse net or ACCEPT_SHARE coverage. The refusals that stay hard: the wrong document (rule B, a
    Coursedog tab of another award, a GE pattern's page), garbage text (a failed load, or no text read), and a page
    another program holds (site_pinned's held). The record carries low_coverage, so its bar flags low_page_coverage
    and its coverage sets the list score."""
    courses = program.get("closed_list") or []
    want = {P.norm_code(c.get("code") or "") for c in courses}
    got = pg.get("got") or {}
    if not want or got.get("error"):
        return None, None
    kind = P.award_kind(program.get("award"))
    if pg.get("code_kind") and kind != "other" and pg["code_kind"] != kind:
        return None, None
    if ge_pattern_page(pg) and not ge_pattern(program.get("title")) \
            and not ge_page_names_program(pg, program, programs, {}):
        return None, None
    fb = P.find_codes(pg.get("body") or got.get("body") or "", courses)
    fc = P.find_codes(pg.get("content") or got.get("content") or "", courses)
    text, found, field = P.best_text(got, fb, fc, courses, bool(program.get("tabs_with_prose")))
    net, cov = net_hits(courses, pg.get("codes") or set()), P.coverage(found, courses)
    if net >= P.ACCEPT_SHARE * len(want) * 0.8 and cov >= P.ACCEPT_SHARE:
        return None, None      # refused for another reason: the low bind is the listed share's alone
    kept, refused = RC.site_page(pg, program, text, found, field)
    if kept is None and (refused or "").startswith("rule A"):
        kept = (text, found, field)    # site_pinned() already read the heading as the program's; rule A is no hold
    if kept is None or not (kept[0] or "").strip():
        return None, None      # rule B (the wrong document), or no text read
    text, found, field = kept
    cov = P.coverage(found, courses)
    why = ("coarse net: the page's code tokens name %d of %d listed courses" % (net, len(want))
           if net < P.ACCEPT_SHARE * len(want) * 0.8 else
           "coverage %.2f in %s, below %.2f" % (cov, field, P.ACCEPT_SHARE))
    return dict(candidate_entry(pg, program, text, found, field, cov), low_coverage=True), why


def near_miss(program: dict, pages: list[dict]) -> dict | None:
    """For a program no page was accepted for: the page read whose heading, title and
    address name it best, and which of candidates()'s gates turned that page away, so a
    not-found program says why instead of only that. Coastline's re-read (run 38429656959,
    S381) read Information Technology A.S.'s own page from the sitemap and still left the
    program to the link search, which took that page at coverage 1.0; nothing on file said
    which gate had refused it."""
    courses = program.get("closed_list") or []
    want = {P.norm_code(c.get("code") or "") for c in courses}
    if not want:
        return None
    best = None
    for pg in pages:
        key = label_score(pg, program)
        if key[1] >= 0.5 and (best is None or key > best[0]):
            best = (key, pg)
    if best is None:
        return {"why": "no page read names the program"}
    (award_hit, title), pg = best
    fb = P.find_codes(pg.get("body") or "", courses)
    fc = P.find_codes(pg.get("content") or "", courses)
    _, found, field = P.best_text(pg["got"], fb, fc, courses)
    cov, net = P.coverage(found, courses), net_hits(courses, pg["codes"])
    if net < P.ACCEPT_SHARE * len(want) * 0.8:
        why = "coarse net: the page's code tokens name %d of %d listed courses" % (net, len(want))
    elif cov < P.ACCEPT_SHARE:
        why = "coverage %.2f in %s, below %.2f" % (cov, field, P.ACCEPT_SHARE)
    elif field == "textContent" and not heading_names_program(pg, program):
        why = "hidden text only, and the heading does not name the program"
    elif len(want) < SMALL_LIST and title < 0.5:
        why = "a short list on a page whose label does not name the program"
    else:
        why = "a candidate, lost to a program the page names more fully"
    # What the capture itself held for the page (S382): a failed page script leaves the
    # Reader's 6,000-character innerText alone, and a page read prints only what it renders.
    got = pg.get("got") or {}
    return {"url": pg["url"], "label": {"award": award_hit, "title": title}, "field": field,
            "coverage": round(cov, 3), "body": round(P.coverage(fb, courses), 3),
            "content": round(P.coverage(fc, courses), 3), "net": net, "listed": len(want), "why": why,
            "error": got.get("error"),
            "chars": {"body": len(got.get("body") or ""), "content": len(got.get("content") or ""),
                      "tabs": len(P.hidden_tabs_text(got))},
            "tab_panels": [[(t.get("label") or t.get("id") or "")[:40], len(t.get("text") or "")]
                           for t in (got.get("tabPanels") or [])][:8]}


def file_low_coverage(college: str, program: dict, reg: dict, nm: dict | None, pages: list[dict],
                      taken: set) -> dict | None:
    """low_coverage_source, and the page it files joins `taken` at once (S753, the second reader's finding 2): the set
    was built once from the pages given before the loop, so two programs near-missing the same page were both filed
    on it. The first one filed holds it; the next is refused, as a page another program was given always is."""
    rec = low_coverage_source(college, program, reg, nm, pages, taken)
    if rec is not None:
        taken.add(rec["source"]["url"])
    return rec


def low_coverage_source(college: str, program: dict, reg: dict, nm: dict | None, pages: list[dict],
                        taken: set) -> dict | None:
    """Sam, 2026-11-28 (r-no-hard-gates-confidence-bars-sam-2026-11-28), conversion 7: the source record of a program
    no page was accepted for, from its near miss, where the page names the program's title and award (the capture's
    label: award 1, every title word) and the only reason it lost was the share of the listed courses it prints
    (near_miss why "coverage ..." or "coarse net ..."); else None. A page another program was given, or one rules B, C
    and A refuse (RC.site_page: a course-descriptions or GE page stays hard), is never filed. The record is a
    sitemap_page source with low_coverage true and its near miss beside it, so X.sendable() sends it and its bar
    carries the flag low_page_coverage."""
    if not nm or not nm.get("url") or nm["url"] in taken:
        return None
    lab = nm.get("label") or {}
    why = nm.get("why") or ""
    if lab.get("award") != 1 or float(lab.get("title") or 0) < 0.99 or not why.startswith(("coverage ", "coarse net")):
        return None
    pg = next((p for p in pages if p.get("url") == nm["url"]), None)
    if pg is None:
        return None
    got = pg.get("got") or {}
    courses = program.get("closed_list") or []
    fb = P.find_codes(pg.get("body") or got.get("body") or "", courses)
    fc = P.find_codes(pg.get("content") or got.get("content") or "", courses)
    text, found, field = P.best_text(got, fb, fc, courses)
    kept, _ = RC.site_page(pg, program, text, found, field)
    if kept is None or not (kept[0] or "").strip():
        return None
    text, found, field = kept
    rec = source_record(college, program, reg, {"url": pg["url"], "got": got, "field": field, "text": text,
                                                "found": found, "coverage": P.coverage(found, courses),
                                                "label": {"award": lab.get("award"), "title": lab.get("title")}},
                        "sitemap_page")
    rec["low_coverage"] = True
    rec["near_miss"] = nm
    return rec


def round_pin_low_source(college: str, program: dict, reg: dict, pin: dict | None, pages: list[dict],
                         taken: set) -> dict | None:
    """The source record of a program whose catalog-check round pin (kb/_catalog_check_round.py) site_pinned()
    refused, from the pinned page, flagged low_coverage (low_page_coverage on its bar), or None. Sam's calls on the
    round are "file, low bar", so a heading or coverage miss on the page COBIx named files it low rather than reading
    no page (the second reader of 1b2a0221, S755). Never where the pin is no round's, the page was not read, another
    program was given the page, or rule B refuses it (a course-descriptions or GE page stays hard). A heading that
    misses the program under both its titles is a bar (heading_missed), never a hold."""
    if not pin_printed(pin) and not ((pin or {}).get("round") and pin.get("url")):
        return None
    pg = next((p for p in pages if _page_key(p.get("url")) == _page_key(pin.get("url"))), None)
    if pg is None or pg.get("url") in taken:
        return None
    got = pg.get("got") or {}
    courses = program.get("closed_list") or []
    fb = P.find_codes(pg.get("body") or got.get("body") or "", courses)
    fc = P.find_codes(pg.get("content") or got.get("content") or "", courses)
    text, found, field = P.best_text(got, fb, fc, courses)
    kept, why = RC.site_page(pg, program, text, found, field)
    if kept is None and (why or "").startswith("rule A") and (pin or {}).get("printed_title"):
        # The heading may print the catalog's own title and award (the pin's printed_title, printed_award).
        kept, why = RC.site_page(pg, dict(program, title=pin["printed_title"],
                                          award=pin.get("printed_award", program.get("award")) or program.get("award")),
                                 text, found, field)
    heading_missed = False
    if kept is None and (why or "").startswith("rule A"):
        # Rule A (the heading names the program) is a bar here, never a hold: COBIx read the page and called it the
        # program's (no hard gates, r-no-hard-gates-confidence-bars-sam-2026-11-28; rule B stays hard). The text is
        # read with every tab, as rule C reads it.
        tabs = P.hidden_tabs_text(got)
        if tabs and field == "innerText":
            both = (got.get("body") or pg.get("body") or "") + "\n\n" + tabs
            fb2 = P.find_codes(both, courses)
            if len(fb2) >= len(found):
                text, found, field = both, fb2, "innerText+tabs"
        kept, heading_missed = (text, found, field), True
    if kept is None or not (kept[0] or "").strip():
        return None
    text, found, field = kept
    rec = source_record(college, program, reg, {"url": pg["url"], "got": got, "field": field, "text": text,
                                                "found": found, "coverage": P.coverage(found, courses),
                                                "label": {"award": None, "title": None}}, "sitemap_page")
    rec["low_coverage"] = True
    # The round that named the page (S755; Sam, r-delta-unlock-sendable-joins-sam-2026-11-29): X.sendable() sends a
    # round pin's page on the pin, whatever its label reads.
    if (pin or {}).get("round"):
        rec["source"]["round"] = pin["round"]
    rec["near_miss"] = {"url": pg["url"], "why": "the round's pin is refused"}
    if heading_missed:
        rec["heading_missed"] = True
    return rec


def choose_page(program: dict, pages: list[dict]) -> dict | None:
    """The program's best page, ignoring the other programs (assign() decides
    between them)."""
    c = candidates(program, pages)
    return c[0] if c else None


# A section heading that names an award and the program together, on one line of a
# page's text: "Associate in Arts Degree in Accounting", "Accounting, Certificate of
# Achievement". Foothill prints a program's A.A. and its certificate as two sections of
# one page under the banner h1 "Academic Catalog" (capture 38675242638, S443), so the
# page's heading, title and address name neither award and page_winners() gave the page
# to one of them: 73 of Foothill's 190 programs with a course list read no page. The
# extraction is told the program's award and records the section it read
# (section_heading), so each sibling reads its own section of the shared page.
SECTION_AWARD = {
    # MiraCosta heads a transfer degree over two lines, "Associate in Arts Degree" then
    # "Psychology for Transfer" (page read 39732553097, S445): read on the joined pair.
    "adt": re.compile(r"associate (?:in|of) (?:arts|science)(?: degree)? for transfer|"
                      r"\ba\.?\s?[as]\.?\s?-\s?t\b|"
                      r"^associate (?:in|of) (?:arts|science) degree .*\bfor transfer$", re.I),
    # Sierra heads a degree "AS Degree" or "AA Degree", no periods (page read 39704788066, S444),
    # and one section serving both awards "AA or AS" (Fire Technology, page read 39930677707, S454).
    "as": re.compile(r"associate (?:in|of) science(?! (?:degree )?for transfer)|\ba\.\s?s\.(?!\s?-\s?t)|"
                     r"^as degree$|^(?:aa or as|as or aa)(?: degrees?)?$", re.I),
    "aa": re.compile(r"associate (?:in|of) arts(?! (?:degree )?for transfer)|\ba\.\s?a\.(?!\s?-\s?t)|"
                     r"^aa degree$|^(?:aa or as|as or aa)(?: degrees?)?$", re.I),
    "coa": re.compile(r"certificate of achievement", re.I),
    # Sierra heads a noncredit program's section "Entrepreneurship for Makers" then "Noncredit
    # Certificate of Completion" on its Business department page (page read 39964750956, S456);
    # with no noncredit pattern the section went unread and page_winners() gave the page to the
    # credit awards, so the four noncredit programs on department pages read no page.
    "noncredit": re.compile(r"\bnoncredit\b|certificate of (?:completion|competency)", re.I),
}
SECTION_LINE = 140     # characters: a heading, not a paragraph that mentions the award
# Foothill heads its degree section "Associate Degree Requirements", naming neither the award
# nor the program, and names the award once in its Award Type(s) line ("AA = Associate in Arts
# Degree · CA = Certificate of Achievement"; page read run 39657323731, S443). A degree claimant
# reads that heading as its section when the award line names its award and the page's own
# label names its title in full.
DEGREE_HEADING = re.compile(r"^associate degree requirements$", re.I)
AWARD_TYPE_KEY = {"aa": re.compile(r"\bAA\s*=\s*Associate in Arts\b(?! (?:Degree )?for Transfer)", re.I),
                  "as": re.compile(r"\bAS\s*=\s*Associate in Science\b(?! (?:Degree )?for Transfer)", re.I)}
SECTION_COVERAGE = 0.8   # a section on a page whose label does not name the program needs this share
SEGMENT = re.compile(r"\n| \u00b7 ")   # a line, or the " · " a page read joins short lines with


# MiraCosta lists a discipline's associate degrees by title alone under "Associate in Arts
# Degrees" and "Associate in Science Degrees", then says "Students may earn one of the
# above-named associate degrees by completing a certificate of achievement and the general
# education courses" (capture view 39718674469, S445). A degree named in that list reads its
# certificate's section of the page: Entrepreneurship A.A. read it so and placed 23 of 23.
DEGREE_LIST = {"aa": re.compile(r"^associate (?:in|of) arts degrees?$", re.I),
               "as": re.compile(r"^associate (?:in|of) science degrees?$", re.I)}
DEGREE_FROM_CERT = P.DEGREE_FROM_CERT
LIST_ITEM = 80      # characters: a degree list names a title a line


def section_tokens(title: str) -> list[str]:
    """The title's words a section heading must name. A parenthesized acronym may be left
    out: MiraCosta heads "Supply Chain Management" for Supply Chain Management (SCM)."""
    return P.title_tokens(re.sub(r"\([^)]*\)", " ", title or "")) or P.title_tokens(title or "")


HEADING_DASH = re.compile(r"\s+[–—-]\s+")
SUBTITLE_FIT = 0.9


def heading_fit(line: str, tokens: list[str]) -> float:
    """The share of a heading's own words, the award's words and a list's "Degrees" set aside,
    that the title names: 1.0 when the heading is the program's, less when it names a longer
    title. A heading spelling the title as one word ("Cybersecurity" for Cyber Security) fits."""
    words = P.title_tokens(HEADING_AWARD.sub(" ", re.sub(r"\bdegrees\b", " ", line)))
    # a level's number is no word of the heading's own (section_match compares levels): "Level II" adds none
    words = [w for w in words if not level_number(w) or w in tokens]
    if words and "".join(words) == "".join(tokens):
        return 1.0
    own = set(words)
    fit = round(len(own & set(tokens)) / len(own), 3) if own else 0.0
    # A subtitle after a dash (Barstow's "Child Development Level I – Associate Teacher Permit", S811): the words
    # before it fit, at SUBTITLE_FIT of their own fit, so a heading that is the program's alone still ranks first.
    parts = HEADING_DASH.split(line, maxsplit=1)
    if len(parts) == 2 and parts[0].strip():
        before = set(P.title_tokens(HEADING_AWARD.sub(" ", parts[0])))
        if before and set(tokens) <= before:
            fit = max(fit, round(SUBTITLE_FIT * len(before & set(tokens)) / len(before), 3))
    return fit


def with_acronyms(line: str, tokens: list[str]) -> str:
    """The heading with each run of words a short title word abbreviates written as that word:
    the state names Sierra's "IT: Cybersecurity" where the page heads "Information
    Technology—Cybersecurity" (page read 39946962141, S455), and "ESL Intermediate-High Oral
    Skills" where it heads "English as a Second Language Intermediate-High Oral Skills"."""
    for t in tokens:
        if not (2 <= len(t) <= 4 and t.isalpha()) or re.search(r"\b" + re.escape(t) + r"\b", line):
            continue
        # each spelled word four letters or more, so "intro to" never reads as IT; a short
        # function word between them is skipped, so "English as a Second Language" reads as
        # ESL (Sierra's ESL department page, page read 39990920770, S457)
        gap = r"(?:[\W_]+(?:a|an|as|and|of|for|the|in|to|on))*[\W_]+"
        pat = r"\b" + gap.join(c + r"[a-z]{3,}" for c in t) + r"\b"
        line = re.sub(pat, t, line, count=1)
    return line


def names_title(line: str, tokens: list[str]) -> bool:
    """Every word of the title, each as a word, or all of them run together as one word:
    MiraCosta heads Cyber Security's certificate "Cybersecurity" (page read 39732553097)."""
    if all(re.search(r"\b" + re.escape(w) + r"\b", line) for w in tokens):
        return True
    return len(tokens) > 1 and "".join(tokens) in re.sub(r"[^a-z0-9]", "", line)


def degree_list_line(lines: list[str], kind: str, tokens: list[str]) -> str | None:
    """The line naming the program in a degree list headed by its award (DEGREE_LIST), its
    words exactly the title's, the list running until a long line or another list."""
    pat = DEGREE_LIST.get(kind)
    if not pat:
        return None
    for i, ln in enumerate(lines):
        if not pat.match(ln):
            continue
        for item in lines[i + 1:]:
            if not item:
                continue
            if len(item) > LIST_ITEM or any(p.match(item) for p in DEGREE_LIST.values()):
                break
            words = section_tokens(item)
            if set(words) == set(tokens) or "".join(words) == "".join(tokens):
                return item.lower()
    return None


def section_match(text: str, program: dict, title_share: float = 0.0) -> tuple[str | None, str | None, float]:
    """(award kind, heading, fit) when the page heads a section for the program, else
    (None, None, 0.0). A heading is one short line, or two adjacent short lines, naming the
    program's award and every word of its title; of several, the one whose own words the title
    names most fully (heading_fit), so Information Technology A.S. never takes Cloud Computing's
    heading when its own is on the page. Two lines: Sierra heads a section "Information
    Technology - Cloud Computing" then "AS Degree", MiraCosta "Certificate of Achievement" then
    "Landscape Architecture" (page read 39704788066, S444). Also, for an A.A. or A.S. on a page
    whose label names the title in full, the generic degree heading beside an award line naming
    that award; and a degree a MiraCosta degree list names, on a page heading its certificate."""
    kind = P.award_kind(program.get("award"))
    pat = SECTION_AWARD.get(kind)
    tokens = section_tokens(program.get("title") or "")
    if not pat or not tokens:
        return None, None, 0.0
    lines = [ln.strip() for ln in SEGMENT.split(text or "")]
    short = [x.lower() if x and len(x) <= SECTION_LINE else "" for x in lines]
    level = level_of(program.get("title"))

    def heads_for(p):
        out = []
        for i, ln in enumerate(short):
            if not ln:
                continue
            nxt = next((x for x in short[i + 1:i + 2] if x), "")
            if p.search(ln):
                out.append(ln)
            if nxt and (p.search(ln) or p.search(nxt) or p.search(ln + " " + nxt)):
                out.append(ln + " " + nxt)
        out = [with_acronyms(h, tokens) for h in out]
        # A heading naming another level is another program's (S811: "Level 1" and "Level 2" share every title word).
        return [h for h in out if names_title(h, tokens) and not (level and level_of(h) and level_of(h) != level)]

    # "Associate in Arts in Anthropology for Transfer" is the A.A.-T's section, never the A.A.'s
    heads = [(h, heading_fit(h, tokens)) for h in heads_for(pat)
             if not (kind in ("aa", "as") and (SECTION_AWARD["adt"].search(h) or "transfer" in h))]
    # A degree a MiraCosta list names exactly outranks a two-line pair that only contains its
    # words: "Associate in Arts Degrees" then "Child Development Associate Teacher" names every
    # word of Child Development Teacher, whose own line comes three below (page read 39732553097).
    if DEGREE_FROM_CERT.search(text or "") and heads_for(SECTION_AWARD["coa"]):
        item = degree_list_line([x.lower() for x in lines], kind, tokens)
        if item:
            heads.append((item, 1.0))
    if heads:
        best = max(heads, key=lambda h: h[1])
        return kind, best[0], best[1]
    if kind in AWARD_TYPE_KEY and title_share >= 1.0 and AWARD_TYPE_KEY[kind].search(text or "") \
            and any(DEGREE_HEADING.match(ln) for ln in lines):
        return kind, "associate degree requirements", 1.0
    return None, None, 0.0


def section_award(text: str, program: dict, title_share: float = 0.0) -> str | None:
    """The program's award kind when the page heads a section for it, else None (section_match)."""
    return section_match(text, program, title_share)[0]


def page_winners(claims: list[tuple[str, dict]]) -> set[str]:
    """Which of the programs claiming one page keep it. Those whose award the
    page names, and among them the ones it names most fully: two state records
    of one catalog program (Public Health and Public Health Science, both A.S.-T,
    every title word named) share it; Culinary Arts: Professional Cooking A.S.
    loses the Culinary Arts Management A.S. page. When the page names no
    claimant's award, the one it names most fully keeps it, more listed courses
    breaking a tie, unless its text heads two or more of the claimants' sections
    (section_match()): then each heading's claimant keeps it."""
    named = [(cn, c) for cn, c in claims if c["label"]["award"]]
    # A page naming no claimant's award in its label, whose text heads two or more of the
    # claimants' sections, goes to each heading's fullest-named claimant: the title naming the
    # most of the heading's own words (section_fit), then the label's share. Grouped by award
    # alone, a discipline page heading six certificates kept one: MiraCosta's Horticulture page
    # went to the A.A. whose title shares "Horticulture" with the page heading, and 15 of its 16
    # claimants read no page (capture 39709840590, S445).
    # A section counts for a claimant the label names at least halfway, or one whose listed courses
    # the page carries at least SECTION_COVERAGE of: Golden West's Physics hub lists "Computer
    # Science, Associate in Science Degree" among its degrees, and Computer Science A.S. found 67% of
    # its courses there, the physics it requires (capture-only run 39661010112, S443).
    by_head: dict[tuple, list[tuple[str, dict]]] = {}
    for cn, c in claims:
        if c["label"].get("section") and (c["label"]["title"] >= 0.5 or c.get("coverage", 0) >= SECTION_COVERAGE):
            by_head.setdefault((c["label"]["section"], c["label"].get("section_line")), []).append((cn, c))
    if not named and len(by_head) >= 2:
        keep = set()
        for group in by_head.values():
            fit = lambda c: (c["label"].get("section_fit", 0.0), c["label"]["title"])
            top = max(fit(c) for _, c in group)
            keep |= {cn for cn, c in group if fit(c) == top}
        return keep
    if named:
        top = max(c["label"]["title"] for _, c in named)
        return heading_owner([(cn, c) for cn, c in named if c["label"]["title"] == top])
    best = max(claims, key=lambda x: (x[1]["label"]["title"], x[1]["coverage"], len(x[1]["found"]), -int(x[0]) if x[0].isdigit() else 0))
    return {best[0]}


CURRENT_STATUS = ("Active", "Approved")   # a program the state lists as offered, not in teach-out


def heading_title(heading: str | None) -> str:
    """The title part of a page's heading, plain: before a Coursedog name's " - <award>" tail and
    before a comma ("Public Health Science, A.S.-T")."""
    h = heading or ""
    h = h.rpartition(" - ")[0] or h
    return _plain(h.split(",", 1)[0])


def heading_forms(heading: str | None) -> list[str]:
    """A heading's readings to match a title against, fullest first: the whole heading, then before its
    first comma ("Child Development - Teacher, A.S."), then before its last " - " (a Coursedog name's
    award tail), then heading_title()'s cut of both."""
    h = heading or ""
    forms = [_plain(h), _plain(h.split(",", 1)[0]), _plain(h.rpartition(" - ")[0]), heading_title(h)]
    return [f for i, f in enumerate(forms) if f and f not in forms[:i]]


def heading_owner(tied: list[tuple[str, dict]]) -> set[str]:
    """Claimants tied on the page's award and title share: two different Active programs never share
    one page's list on that tie alone (the S646 conductor's ruling). When every claimant is Active, their
    titles differ, and the page's own heading prints exactly one claimant's full title, that claimant keeps
    the page and the others move on. Glendale's titles nest (Child Development: Teacher in Child
    Development: Master Teacher, Management I in Management II, Information Technology in Information
    Technology Technician), so each pair tied on the other's page (capture 43366669415). Two state records
    of one program, an Active one beside its Teachout Only one (Communication Studies and Communication
    Studies 2.0), still share."""
    keep = {cn for cn, _ in tied}
    # Only a page that holds one program by construction (a Coursedog tab, which carries its code): on a
    # department or discipline page two programs may each read their own section of the page (S443, S445).
    if len(tied) < 2 or not all(c.get("one_program") for _, c in tied):
        return keep
    progs = [c.get("program") or {} for _, c in tied]
    titles = [_plain(p.get("title")) for p in progs]
    if any(not str(p.get("status") or "") in CURRENT_STATUS for p in progs) or len(set(titles)) < len(titles):
        return keep
    heads = {c.get("heading") or "" for _, c in tied}
    if len(heads) != 1:
        return keep
    # The full heading first; the cut form only when no claimant's full title is the full heading, so
    # "Child Development - Teacher" goes to that title, never to "Child Development".
    for form in heading_forms(heads.pop()):
        owners = [cn for (cn, _), t in zip(tied, titles) if t and t == form]
        if owners:
            return set(owners) if len(owners) == 1 else keep
    return keep


def tab_names_another(title: str | None, tab_title: str | None, others: set[str]) -> bool:
    """Whether a Coursedog tab's own title (its catalog name before the award tail) is another state
    program's title and not this program's: the tab prints a different listed program, and its title does
    not hold every word of this one's. Glendale's capture of run 43415972509 gave the Information
    Technology certificate (37070) the tab "Computer Information Systems - Certificate of Achievement"
    (21305's and 37960's title) at half its title, and its record passed with 15 codes the state does not
    list for it; Computerized Accounting Specialist (12571) read "Accounting - Certificate of Achievement"
    (19557's). A title the tab's holds whole still reads it: Communication Studies on the Communication
    Studies 2.0 tab, two state records of one program (heading_owner)."""
    own, tab = _plain(title), _plain(tab_title)
    if not own or not tab or own == tab or tab not in others:
        return False
    return not set(own.split()) <= set(tab.split())


def tab_title_link(title: str | None, heading: str | None) -> bool:
    """Whether a program's title ties it to a tab by its words: one of the heading's readings is the title
    (heading_forms), or the tab's title is the title plus numbers only, a "2.0" successor's tab ("Business
    Administration 2.0" and Business Administration, 32267 and 43038; Communication Studies 2.0 and Communication
    Studies, 30814 and 44951: Glendale's two shared pages, capture 43415972509). A tab whose title adds a word ties
    nothing: History to Art History, Information Technology to Information Technology Technician. Over Glendale's
    sources.json the rule ties three title pairs, all 2.0s (02549 and 32267 to 43038, 30814 to 44951); the looser
    "every word of it" tied 134 (S648 review)."""
    own = _plain(title)
    if not own:
        return False
    if own in heading_forms(heading):
        return True
    tab = set(heading_title(heading).split())
    extra = tab - set(own.split())
    return set(own.split()) <= tab and bool(extra) and all(w.isdigit() for w in extra)


def tab_control_owner(cand: dict, listed) -> str | None:
    """The listed program a Coursedog tab belongs to by its own program data's control number
    (cd_program_control_number), or None: no tab, no number named, or a number the college's list does not hold.
    A tab so owned is no candidate for a program with no title link to it (tab_title_link), and a filed read from it
    by such a program is held (wrong_tabs); a program its words tie to the tab reads it as before, so a page shared by
    a program and its "2.0" successor stays shared, and the title check (tab_names_another) still applies to every
    program, the owner included. Glendale's NCHSD tab heads "NCHSD - High School Diploma", which no listed title is, and its
    data names 31597; 24432 read it at coverage 0.615 with 21 invented codes (page read 43423479582, S648)."""
    named = cand.get("names_control_number")
    return named if cand.get("one_program") and named and named in listed else None


def assign(programs: list[dict], pages: list[dict]) -> dict[str, dict]:
    """Each program's page, a page going only to the programs page_winners()
    lets keep it. A program that loses moves to its next page and tries again;
    one with none left is read from no page, and says which page went to whom
    (method page_claimed), so a sibling's requirements never stand in for its own.
    Returns {control number: {"best": candidate or None, "claimed_by": [...]}}.

    The reader's page checks (S683, kb/_reader_page_checks.py) change only the marked programs' candidates, and
    they must not move an unmarked program (S683 second reader, finding 2: a marked certificate that leaves the
    "Accounting" page to its unmarked A.S. sister moved the A.S. off the hub page it read). So with any program
    marked, the competition runs twice: once with every program read as before the checks, which gives every
    unmarked program its page, and once more for the marked programs alone, where each unmarked program holds the
    page it was given and a marked program may claim it only where page_winners() keeps every holder beside it."""
    owners: dict = {}   # a pattern page's owner, worked out once per page (ge_page_names_program)
    ranked = _ranked(programs, programs, pages, owners)
    marked = {p["control_number"] for p in programs if p["closed_list"] and RC.applies(p)}
    if not marked:
        return sibling_sections(_compete(ranked), ranked, programs)
    as_before = [dict(p, **{RC.MARK: False}) for p in programs if p["control_number"] in marked]
    before = _compete({**ranked, **_ranked(as_before, programs, pages, owners)})
    held: dict[str, list[tuple[str, dict]]] = {}
    for cn, got in before.items():
        if cn not in marked and got["best"]:
            held.setdefault(got["best"].get("group") or got["best"]["url"], []).append((cn, got["best"]))

    def may_claim(cn: str, c: dict) -> bool:
        holders = held.get(c.get("group") or c["url"])
        return not holders or {h for h, _ in holders} | {cn} <= page_winners(holders + [(cn, c)])

    after = _compete({cn: ([c for c in cands if may_claim(cn, c)] if cn in marked else
                           [before[cn]["best"]] if before[cn]["best"] else [])
                      for cn, cands in ranked.items()})
    return sibling_sections({cn: after[cn] if cn in marked else before[cn] for cn in ranked}, ranked, programs)


def _ranked(programs: list[dict], everyone: list[dict], pages: list[dict], owners: dict) -> dict[str, list[dict]]:
    """Each of programs' candidate pages, best first, weighed against every listed program at the college."""
    ranked = {p["control_number"]: candidates(p, pages, everyone, owners) for p in programs if p["closed_list"]}
    # A Coursedog tab that prints another listed program's title is no candidate for this one
    # (tab_names_another, S647); a page holding several programs is left to page_winners().
    plain = {p["control_number"]: _plain(p.get("title")) for p in everyone}
    for cn, cands in ranked.items():
        others = {t for k, t in plain.items() if k != cn and t != plain[cn]}
        # A heading any of whose readings is the program's own title is its tab ("Child Development - Teacher,
        # A.S." is Child Development - Teacher's, though its cut form names Child Development).
        # A tab whose own program data names another listed program's control number is no candidate for a program
        # with no title link to it (tab_control_owner, tab_title_link, S648): Glendale's NCHSD tab names 31597, and
        # 24432 read it. The number never overrides the title check.
        ranked[cn] = [c for c in cands
                      if not (tab_control_owner(c, plain) not in (None, cn)
                              and not tab_title_link(plain[cn], c.get("heading")))
                      and not (c.get("one_program")
                               and plain[cn] not in heading_forms(c.get("heading"))
                               and tab_names_another(plain[cn], heading_title(c.get("heading")), others))]
    return ranked


def _compete(ranked: dict[str, list[dict]]) -> dict[str, dict]:
    """assign()'s competition over each program's ranked candidates."""
    pos = {cn: 0 for cn in ranked}
    lost: dict[str, list[str]] = {}
    for _ in range(12):
        by_page: dict[str, list[tuple[str, dict]]] = {}
        for cn, cands in ranked.items():
            if pos[cn] < len(cands):
                c = cands[pos[cn]]
                by_page.setdefault(c.get("group") or c["url"], []).append((cn, c))
        moved = False
        for claims in by_page.values():
            if len(claims) < 2:
                continue
            keep = page_winners(claims)
            for cn, c in claims:
                if cn not in keep:
                    lost.setdefault(cn, []).append(c["url"])
                    pos[cn] += 1
                    moved = True
        if not moved:
            break
    out = {}
    for cn, cands in ranked.items():
        best = cands[pos[cn]] if pos[cn] < len(cands) else None
        # A program that lost a page to a sibling falls back only to a page that names it at
        # least halfway, carries SECTION_COVERAGE of its listed courses, or heads its section.
        # With a page shared per heading, Sierra's Mathematics A.S.-T lost its eleven pages and
        # ended on the Nursing page at coverage 0.50, and Early Childhood Education A.S. on the
        # general education requirements page (capture-only run 39721267663, S445).
        if best and lost.get(cn) and best["label"]["title"] < 0.5 and best["coverage"] < SECTION_COVERAGE \
                and not best["label"].get("section"):
            best = None
        out[cn] = {"best": best, "lost": lost.get(cn, [])}
    return out


# ── a page shared by sister programs, split by section (S803n; hunt-programs-job4-item4-shared-pages) ──────────────
# Sam kept the shared-page programs in the work (Programs lightning round, 2026-12-02 7:23 AM PT, item 4) and asked for
# the split on Dec 13 (#4453): a catalog page shared by sister programs goes to the program that names it most fully
# (page_winners()), and each other program is filed page_claimed with no record. After the competition, a program left
# with no page takes a page it lost when that page heads a section of its own: a short line naming its title and its
# award (section_match()), or printing its control number, bounded by the next sister heading. It reads only that
# section, so a sibling's requirements never stand in for its own. Every program that holds a page keeps the page and
# the window it had: the pass reads only programs page_claimed would file, and never touches a holder's entry.
# Refused, so the program stays page_claimed with the reason in sibling_refused: a heading naming a second award (one
# list the sisters share: "Accounting AA or AS Degree", "Accounting AS/Certificate of Achievement"), a heading a holder
# reads, a heading another listed program names more fully, a holder whose own section the page does not head (the
# holder reads the whole page), a control number printed inside a holder's section ("Students may also earn
# Bookkeeping (10004)"), and a section carrying under ACCEPT_SHARE of the program's listed courses. A section ends at
# the next sister heading, any holder's heading, or any short line naming an award, listed or not (a local
# "Certificate of Accomplishment" the state does not list is still another program's section; second reader on #4726).
SIBLING_SPLIT_ENV = "SIBLING_SECTION_SPLIT"    # "0" (or off, false, no) runs a capture as before S803n
SIBLING_CN = re.compile(r"(?<![\w.])(\d{5})(?![\w.])")
SIBLING_CONFIDENCE = {"heading": 80, "control_number": 70}   # the bar a split section starts at (Sam, 2026-11-28)


def sibling_split_on() -> bool:
    """Whether assign() splits a sister's page by section (on unless SIBLING_SECTION_SPLIT says no)."""
    return os.environ.get(SIBLING_SPLIT_ENV, "1").strip().lower() not in ("0", "off", "false", "no")


# Awards a section boundary reads beside SECTION_AWARD: the local certificates the state may not list, a bachelor's,
# and, on a line not set in capitals, a bare "AS", "AA", "A.S." or "A.A." ("Accounting AS/Certificate of Achievement").
SIBLING_OTHER_AWARD = re.compile(r"certificate of (?:accomplishment|proficiency|specialization|completion|competency|"
                                 r"career preparation|training)|\bskills? certificate|\bbachelor", re.I)
SIBLING_BARE = {"as": re.compile(r"(?<![\w.])A\.?\s?S\.?(?![\w.]|\s?-\s?T)"),
                "aa": re.compile(r"(?<![\w.])A\.?\s?A\.?(?![\w.]|\s?-\s?T)")}


def _heading_kinds(parts: list[str]) -> set[str]:
    """The awards a heading prints, read on each of its lines and on the pair (SECTION_AWARD, the other local awards,
    and a bare "AS" or "AA" on a line not set in capitals); a transfer degree's words are its own award, never also
    the A.A. or A.S."""
    kinds = set()
    for t in parts:
        if not t:
            continue
        kinds |= {k for k, pat in SECTION_AWARD.items() if pat.search(t)}
        if SIBLING_OTHER_AWARD.search(t):
            kinds.add("other")
        letters = [c for c in t if c.isalpha()]
        if letters and sum(c.isupper() for c in letters) <= 0.6 * len(letters):
            kinds |= {k for k, pat in SIBLING_BARE.items() if pat.search(t)}
    return kinds - {"aa", "as"} if "adt" in kinds else kinds


def award_line_at(lines: list[str], j: int, program: dict) -> bool:
    """Whether line j is a short line naming an award that is not the program's own heading wording: a section ends
    there, whether or not the state lists the program it heads. A line naming only the program's award and every word
    of its title, and no other word, is the program's own ("Accounting A.S. Degree (continued)" is not)."""
    ln = lines[j]
    if not ln or len(ln) > SECTION_LINE:
        return False
    kinds = _heading_kinds([ln])
    if not kinds:
        return False
    own = P.award_kind(program.get("award"))
    tokens = section_tokens(program.get("title") or "")
    return not (kinds <= {own} and tokens and heading_fit(with_acronyms(ln.lower(), tokens), tokens) == 1.0)


def _segments(text: str) -> list[str]:
    return [ln.strip() for ln in SEGMENT.split(text or "")]


def sister_heading_at(lines: list[str], i: int, program: dict, everyone: list[dict]) -> bool:
    """Whether line i (alone, or with the line after it) heads another listed program's section: a short line naming
    an award and the whole title of a program other than this one, or printing another program's control number."""
    ln = lines[i]
    if not ln or len(ln) > SECTION_LINE:
        return False
    low = ln.lower()
    nxt = next((x for x in lines[i + 1:i + 2] if x and len(x) <= SECTION_LINE), "").lower()
    own = program.get("control_number")
    for m in SIBLING_CN.finditer(ln):
        if m.group(1) != own and any(p.get("control_number") == m.group(1) for p in everyone):
            return True
    def heads_another(forms: list[str]) -> bool:
        if not any(pat.search(f) for pat in SECTION_AWARD.values() for f in forms):
            return False
        for p in everyone:
            if p.get("control_number") == own:
                continue
            toks = section_tokens(p.get("title") or "")
            if toks and any(names_title(with_acronyms(f, toks), toks) for f in forms):
                return True
        return False
    if heads_another([low]):
        return True
    # A line read with the next one heads a section only when the next line is not a heading alone: "Total 14
    # units" above "Accounting, Associate in Science Degree" is the end of a section, not a heading.
    return bool(nxt) and not heads_another([nxt]) and heads_another([low + " " + nxt])


def headings_at(lines: list[str], heading: str, program: dict) -> list[tuple[int, list[str]]]:
    """[(line index, the heading's lines)] wherever the text prints the heading section_match() read for the
    program, alone or over two adjacent lines."""
    tokens = section_tokens(program.get("title") or "")
    short = [x.lower() if x and len(x) <= SECTION_LINE else "" for x in lines]
    out = []
    for i, ln in enumerate(short):
        if not ln:
            continue
        nxt = next((x for x in short[i + 1:i + 2] if x), "")
        if with_acronyms(ln, tokens) == heading:
            out.append((i, [ln]))
        elif nxt and with_acronyms(ln + " " + nxt, tokens) == heading:
            out.append((i, [ln, nxt]))
    return out


def own_heading_at(lines: list[str], heading: str, program: dict) -> tuple[int, list[str]] | None:
    """(line index, the heading's lines) where section_match() read the program's heading, the first such."""
    got = headings_at(lines, heading, program)
    return got[0] if got else None


def sibling_section(cand: dict, program: dict, holders: list[tuple[str, dict]], everyone: list[dict],
                    used: set[str]) -> tuple[dict | None, str]:
    """(the candidate read from the program's own section only, "") or (None, why it is refused). holders are the
    programs that hold the page, each with the candidate it holds; used is the headings already taken on the page."""
    lab = cand.get("label") or {}
    lines = _segments(cand.get("text") or "")
    cn = program["control_number"]
    kind = P.award_kind(program.get("award"))
    stops = set()   # where each holder's own heading stands: always a sister heading, whatever its wording
    for h, hc in holders:
        line = (hc.get("label") or {}).get("section_line")
        if not line:
            return None, "%s reads the whole page: no section of its own is headed" % h
        stops |= {i for i, _ in headings_at(lines, line, {"title": (hc.get("program") or {}).get("title") or ""})}
    # a line printing a holder's control number heads the holder's section too
    stops |= {i for i, ln in enumerate(lines) if ln and len(ln) <= SECTION_LINE
              and {h for h, _ in holders} & set(SIBLING_CN.findall(ln))}

    def boundary(j: int) -> bool:
        return j in stops or sister_heading_at(lines, j, program, everyone) or award_line_at(lines, j, program)
    anchor, heading, starts = None, None, []
    if lab.get("section") and lab.get("section_line"):
        heading = lab["section_line"]
        starts = headings_at(lines, heading, program)
        if starts:
            at0, parts = starts[0]
            # read on the page's own lines, so a bare "AS" beside the program's award counts as a second award
            raw = lines[at0:at0 + len(parts)]
            if _heading_kinds(raw + [" ".join(raw)]) - {lab["section"]}:
                return None, "the heading %r names another award: one list the sisters share" % heading
            anchor = "heading"
    if anchor is None:
        starts = [(i, [ln]) for i, ln in enumerate(lines) if ln and len(ln) <= SECTION_LINE
                  and cn in SIBLING_CN.findall(ln)]
        if not starts:
            return None, "the page heads no section of its own"
        if any(_heading_kinds([ln]) - {kind} for _, (ln,) in starts):
            return None, "the line printing %s names another award" % cn
        # A control number printed inside a holder's section (a cross-reference) is no section of its own: the
        # nearest boundary above it must not be a holder's heading.
        inside = [at for at, _ in starts
                  if next((j for j in range(at - 1, -1, -1) if boundary(j)), None) in stops]
        starts = [st for st in starts if st[0] not in inside]
        if not starts:
            return None, "its control number stands inside a holder's section"
        heading, anchor = starts[0][1][0].lower(), "control_number"
    if heading in used:
        return None, "the heading %r is taken: a holder or a sister reads it" % heading
    tokens = section_tokens(program.get("title") or "")
    if anchor == "heading":
        fit = heading_fit(heading, tokens)
        for p in everyone:
            if p.get("control_number") == cn or P.award_kind(p.get("award")) != kind:
                continue
            toks = section_tokens(p.get("title") or "")
            if toks and names_title(heading, toks) and heading_fit(heading, toks) > fit:
                return None, "the heading %r names %s more fully" % (heading, p.get("control_number"))
    # Of the places the heading stands (a contents list may print it above the section), the first whose section,
    # run to the next sister heading, names ACCEPT_SHARE of the program's listed courses.
    cov, section, found = 0.0, "", {}
    for at, parts in starts:
        end = next((j for j in range(at + len(parts), len(lines)) if boundary(j)), len(lines))
        section = "\n".join(lines[at:end]).strip()
        found = P.find_codes(section, program["closed_list"])
        cov = P.coverage(found, program["closed_list"])
        if cov >= P.ACCEPT_SHARE:
            break
    if cov < P.ACCEPT_SHARE:
        return None, "its section names %.0f%% of its listed courses" % (100 * cov)
    # The capture's own check that the split read no one else's lines (#4726): the course codes on lines of the section
    # that also lie in a holder's section or under an award heading that is not the program's. Must be 0.
    own_at = {a for a, _ in starts}
    others = sorted(stops | {j for j in range(len(lines)) if j not in own_at and award_line_at(lines, j, program)})
    ends = set(others) | own_at | {j for j in range(len(lines)) if sister_heading_at(lines, j, program, everyone)}
    mine = set(range(at, end))
    foreign = 0
    for a in others:
        b = next((j for j in range(a + 1, len(lines)) if j in ends), len(lines))
        foreign += sum(len(page_codes(lines[j])) for j in mine & set(range(a, b)))
    out = dict(cand, text=section, found=found, coverage=cov,
               label=dict(lab, section_line=heading),
               sibling_section={"heading": heading, "anchor": anchor, "page": cand["url"],
                                "holders": sorted(h for h, _ in holders),
                                "confidence": SIBLING_CONFIDENCE[anchor], "foreign_codes": foreign})
    return out, ""


def sibling_held(given: dict[str, dict]) -> tuple[dict[str, str], dict[str, list[str]]]:
    """({page key: the program holding it}, {page key: the sisters split beside it}): a page's one holder is the
    program the competition gave it, never a sister read from one of its sections, so a pin or a yield that moves
    the holder sees the page as the holder's alone."""
    held: dict[str, str] = {}
    beside: dict[str, list[str]] = {}
    for cn, g in given.items():
        b = (g or {}).get("best") or {}
        if not b.get("url"):
            continue
        if b.get("sibling_section"):
            beside.setdefault(_page_key(b["url"]), []).append(cn)
        else:
            held[_page_key(b["url"])] = cn
    return held, beside


def drop_orphan_splits(given: dict[str, dict]) -> dict[str, dict]:
    """assign()'s result with each sister split dropped whose holder no longer holds the page (a pin moved it): the
    sister goes back to page_claimed with the reason in sibling_refused."""
    out = dict(given)
    for cn, g in given.items():
        b = (g or {}).get("best") or {}
        ss = b.get("sibling_section")
        if not ss:
            continue
        key = b.get("group") or b["url"]
        gone = [h for h in ss["holders"]
                if ((given.get(h) or {}).get("best") or {}).get("group", ((given.get(h) or {}).get("best") or {})
                                                                      .get("url")) != key]
        if gone:
            out[cn] = {"best": None, "lost": [b["url"]],
                       "sibling_refused": [{"url": b["url"], "why": "its holder %s moved off the page" % gone[0]}]}
    return out


def ncl_own(recs: list[dict]) -> dict[str, str]:
    """{control number: page stem} of the closed-list programs holding a page, for ncl_lookup's claims: a sister read
    from one of a holder's sections is not the page's holder (sibling_held), so a yield sees the holder alone."""
    return {r["control_number"]: page_stem(r["source"]["url"]) for r in recs
            if r.get("source") and not r["source"].get("sibling_section")}


def yielded_sisters(recs: list[dict], took: dict[str, str]) -> list[tuple[int, str]]:
    """[(index in recs, the holder)] of each sister split beside a holder that yielded its page (took: {holder:
    taker}); the sister goes back to page_claimed with it."""
    out = []
    for i, rec in enumerate(recs):
        ss = (rec.get("source") or {}).get("sibling_section")
        gone = [h for h in (ss or {}).get("holders") or [] if h in took]
        if gone:
            out.append((i, gone[0]))
    return out


SEEN_LINES = 25      # lines of a lost page the diagnostic files for one refused program (#4726)
SEEN_WIDTH = 120     # characters: a heading-length line, never a paragraph
SEEN_AWARD_WORD = re.compile(r"\b(?:degree|certificate|associate|award|transfer|noncredit|a\.?[as]\.?(?:-?t)?)\b", re.I)


def sibling_seen(program: dict, page: dict) -> dict:
    """Why a refused program found no section: up to SEEN_LINES of the page's short lines (under SEEN_WIDTH
    characters), in page order with their line numbers, that name an award word or a word of the program's title, and
    the page's line count. The page is read as the candidates read it (P.best_text). No other page text is kept."""
    courses = program.get("closed_list") or []
    got = page.get("got") or {}
    fb = P.find_codes(page.get("body") or "", courses)
    fc = P.find_codes(page.get("content") or "", courses)
    text = P.best_text(got, fb, fc, courses, bool(program.get("tabs_with_prose")))[0] if got else \
        (page.get("body") or "")
    lines = _segments(text)
    words = [w for w in section_tokens(program.get("title") or "") if len(w) > 2]
    pats = [re.compile(r"\b" + re.escape(w) + r"\b", re.I) for w in words]
    out = []
    for i, ln in enumerate(lines):
        if not ln or len(ln) >= SEEN_WIDTH:
            continue
        if SEEN_AWARD_WORD.search(ln) or any(p.search(ln) for p in pats):
            out.append({"line": i, "text": ln})
            if len(out) >= SEEN_LINES:
                break
    return {"url": page.get("url"), "lines": len(lines), "seen": out}


def sibling_measure(college: str, programs: list[dict], pages: list[dict], reg: dict, given: dict[str, dict]) -> dict:
    """The split measured on the pages this capture read (#4726): each split's heading, anchor, size, opening and
    foreign course codes (must be 0), and the holders whose page or window differ from the same assign() run with the
    split off (must be 0), both passes on the same fetched pages."""
    prev = os.environ.get(SIBLING_SPLIT_ENV)
    os.environ[SIBLING_SPLIT_ENV] = "0"
    try:
        off = assign(programs, pages)
    finally:
        if prev is None:
            os.environ.pop(SIBLING_SPLIT_ENV, None)
        else:
            os.environ[SIBLING_SPLIT_ENV] = prev
    by_cn = {p["control_number"]: p for p in programs}

    def window(cn, best):
        prog = dict(by_cn[cn], shape=by_cn[cn].get("shape"), status=by_cn[cn].get("status"),
                    load_id=by_cn[cn].get("load_id"))
        rec = source_record(college, prog, reg, best, "sitemap_page")
        return (rec["source"] or {}).get("url"), rec["text"]
    compared, changed = 0, []
    for cn, g in off.items():
        if not g.get("best"):
            continue
        compared += 1
        now = (given.get(cn) or {}).get("best")
        if now is None or now.get("sibling_section") or window(cn, now) != window(cn, g["best"]):
            changed.append(cn)
    splits = []
    for cn, g in sorted(given.items()):
        ss = ((g or {}).get("best") or {}).get("sibling_section")
        if ss:
            text = g["best"]["text"]
            splits.append({"control_number": cn, "title": by_cn[cn].get("title"), "award": by_cn[cn].get("award"),
                           "url": g["best"]["url"], "heading": ss["heading"], "anchor": ss["anchor"],
                           "holders": ss["holders"], "chars": len(text), "first_200": text[:200],
                           "foreign_codes": ss["foreign_codes"]})
    refused = sum(1 for g in given.values() if (g or {}).get("sibling_refused"))
    by_url = {pg.get("url"): pg for pg in pages}
    seen = {}
    for cn, g in sorted(given.items()):
        for r in (g or {}).get("sibling_refused") or []:
            pg = by_url.get(r.get("url"))
            if pg is not None and cn in by_cn:
                seen.setdefault(cn, []).append(dict(sibling_seen(by_cn[cn], pg), why=r.get("why")))
    return {"splits": splits, "split_count": len(splits), "refused": refused, "seen": seen,
            "foreign_codes": sum(x["foreign_codes"] for x in splits),
            "holders_compared": compared, "holders_changed": len(changed), "holders_changed_cns": changed[:20]}


def sibling_sections(given: dict[str, dict], ranked: dict[str, list[dict]], everyone: list[dict]) -> dict[str, dict]:
    """assign()'s result with each program left with no page given the first page it lost that heads its own section
    (sibling_section()). A holder's entry is never changed; a program refused on every page keeps best None and its
    lost pages, with why in sibling_refused."""
    if not sibling_split_on():
        return given
    by_cn = {p["control_number"]: p for p in everyone}
    out = dict(given)
    used: dict[str, set[str]] = {}
    for cn, g in given.items():
        b = g.get("best")
        if b:
            used.setdefault(b.get("group") or b["url"], set()).add((b.get("label") or {}).get("section_line") or "")
    for cn in sorted(given):
        g = given[cn]
        if g.get("best") or not g.get("lost") or cn not in by_cn:
            continue
        refused = []
        for url in g["lost"]:
            cand = next((c for c in ranked.get(cn) or [] if c["url"] == url), None)
            if cand is None:
                continue
            key = cand.get("group") or cand["url"]
            holders = [(h, hg["best"]) for h, hg in given.items()
                       if h != cn and hg.get("best") and (hg["best"].get("group") or hg["best"]["url"]) == key]
            if not holders:
                refused.append({"url": url, "why": "no program holds the page"})
                continue
            got, why = sibling_section(cand, by_cn[cn], holders, everyone, used.get(key, set()))
            if got:
                out[cn] = dict(g, best=got)
                used.setdefault(key, set()).add(got["label"]["section_line"])
                break
            refused.append({"url": url, "why": why})
        else:
            if refused:
                out[cn] = dict(g, sibling_refused=refused)
    return out


# ── a program with no closed list, looked up by title and award (S652; #3299 slice A) ──────────
# Sam's rule (relayed by COBIx on #3299, 2026-11-14): collection starts from the published catalog, and
# each Active COCI program we do not hold gets one second look in the catalog, by title and award; one
# still not found is flagged and never holds up collection. A program whose Program Course File keeps
# no course (1,699 Active statewide) was marked and never looked for: Skyline's Accounting A.S. (05809)
# read "no closed list" beside its own page, catalog.skylinecollege.edu/current/programs/accounting-as.php.
#
# The lookup reads the pages the capture already read (no page is loaded for it, no model call is made),
# after every closed-list program has its page, and files its answer beside the program's method, which
# stays no_closed_list: the record carries no source and no text, so nothing extracts it and the census,
# the scorer and the status builders count the program as before (slice B changes that).
#
# A program with no list has no courses to break a tie, so nothing is guessed. A page matches when it is a
# program page (no landing, department, index or archived page), prints the program's award (an award the
# state's file leaves unnamed matches only a page printing no other award), and one of its readings (heading,
# title, address) is the program's whole title, word for word both ways, numbers, roman numerals and option
# letters the same, once award, code and unit decorations are set aside (the #3300 review, round three). The answer is found only when one page
# matches, no closed-list program took it, and no other program matches it at all. Before any of that, the
# capture tests the matcher on its own closed-list programs (ncl_self_test): each is looked up as if it had
# no list, and a college where fewer than NCL_FLOOR come back to their own page, or any lands on another
# program's page, files not_searched. The second reader's measure of the first rule, every word both ways,
# found 63% of the closed-list programs statewide and none at Cerritos or Riverside City (S652).
NCL_LOOKUP_ENV = "NCL_CATALOG_LOOKUP"   # "0" (or off, false, no) runs a capture as before S652
NCL_OWN = 1.0                           # a reading's words and the title's words are one set (round three)
NCL_FLOOR = 0.8                         # the self-test's old floor: since S752 a measure on the bar, never a skip
NCL_MIN_TESTED = 10                     # fewer tested than this: a discount on the bar (S752), never a skip
NCL_LIST_FLOOR = 0.95                   # the catalog list's old floor: since S752 its recall is the confidence
PAGE_EXT = re.compile(r"\.(?:php|xml|s?html?|aspx?)$", re.I)
# A query parameter that names no program: Acalog's print view (El Camino's preview_program.php?catoid=13&
# poid=3523&print, every filed address) and tracking tags. catoid and poid name the program and stay.
NCL_QUERY_NOISE = re.compile(r"^(?:print|utm_\w+)$", re.I)
# Skyline addresses a certificate of achievement user-experience-design-ca.php, which SLUG_AWARD does not
# read. The lookup reads it; the closed-list search keeps SLUG_AWARD as it stands.
NCL_SLUG_AWARD = [("coa", re.compile(r"-ca/?$"))]
# The award a heading or title prints. A transfer degree's words are read first, and a heading that names a
# transfer degree names no A.S. or A.A. beside it: "A.S. in Early Childhood Education for Transfer" and "Biology for
# Transfer, Associate in Science" are each the A.S.-T alone (Diablo Valley's 01512 and 30218, the #3300 review). The short capitals forms (AS, AA, CA, COA) are read only in
# a line that is not all capitals: "ENGLISH AS A SECOND LANGUAGE" names no award.
NCL_ADT = [re.compile(r"associate (?:in|of) (?:arts|science)(?: degree)? for transfer|\bfor transfer\b|"
                      r"\btransfer degree\b", re.I),
           re.compile(r"\bA\.?\s?[AS]\.?\s?-\s?T\b|\bA[AS]T\b|\bA\.\s?[AS]\.\s?T\b\.?|\bADT\b")]
NCL_KIND = [("bs", re.compile(r"\bbachelor", re.I)),
            ("noncredit", re.compile(r"\bnon-?credit\b|cert(?:ificate|\.)?\s+of\s+(?:completion|competency)", re.I)),
            ("noncredit", re.compile(r"\bCC\b(?=\s*$)")),     # Mission's "Beginning ESL CC", a certificate of completion
            ("coa", re.compile(r"certificate (?:of )?achievement|\bcert\.?\s*(?:of\s+)?achievement", re.I)),
            ("other", re.compile(r"certificate of (?:accomplishment|specialization|proficiency|career preparation)|"
                                 r"\bskills? certificate", re.I)),
            ("as", re.compile(r"associate (?:in|of) science", re.I)),
            ("aa", re.compile(r"associate (?:in|of) arts", re.I)),
            ("as", re.compile(r"\bA\.\s?S\.", re.I)),
            ("aa", re.compile(r"\bA\.\s?A\.", re.I)),
            ("bs", re.compile(r"\bB\.\s?S\.", re.I)),
            ("coa", re.compile(r"\bCOA\b|\bCA\b")),
            # Antelope Valley heads a certificate of achievement "Geographic Information Systems Cert" (S753).
            ("coa", re.compile(r"\bCert\.?(?=\s*$)")),
            ("as", re.compile(r"\bAS\b")),
            ("aa", re.compile(r"\bAA\b")),
            ("bs", re.compile(r"\bBS\b"))]
# An address that says only "certificate" or "degree" (Mt. San Antonio's accounting/accounting-certificate/ beside
# accounting/accounting-degree/) names the class of award: a degree page is never a certificate's, nor the reverse.
NCL_SLUG_CLASS = [("certificate", re.compile(r"-certificates?/?$")), ("degree", re.compile(r"-degrees?/?$"))]
NCL_CLASS = {"certificate": {"coa", "other", "noncredit"}, "degree": {"as", "aa", "adt", "bs"}}
# What a heading adds to a program's title and the title does not carry: the award, a program code (Riverside
# City's AS524/AS524C/CE524, Allan Hancock's AA499, Fresno City's "Major #2010"), units ("Major/Cert.
# Achievement (18 units or more)"), the college's name after a dash, and the words degree, certificate,
# major and program, a general education pattern's name ("Sociology ADT CalGETC"), and an old name after
# "Formerly" (Fresno City). The word "as" is set aside only as an award in capitals (A.S., AS), never in
# "English as a Second Language".
NCL_DECOR_I = re.compile(
    r"associate (?:in|of) (?:arts|science)(?: degree)?(?: for transfer)?(?: degree)?|"
    r"certificate (?:of )?achievement(?:\s*-\s*advanced(?:\s*\(coa-a\))?)?|"
    r"\(\s*(?-i:[A-Z]{2})\s*\)(?=\s*(?:certificate|non-?credit|associate|degree)\b)|\barea of emphasis\b|^\s*apprenticeship\s*:|\b(?:bachelor|baccalaureate)[’']?s?\s+(?:of|in)\s+(?:science|arts)\b|\(\s*transcripted\s*\)|"
    r"certificate of (?:accomplishment|completion|competency|proficiency|specialization|career preparation)|"
    r"\(\s*non-?credit\b[^)]*\)|\btransfer major\b|(?:less|fewer) than(?=\s+\d)|"
    r"\bcert\.?\s*(?:of\s+)?achievement|\bfor transfer\b|\btransfer degree\b|\bnon-?credit\b|"
    r"\ba\.\s?[as]\.(?:\s?-?\s?t\b\.?)?|\bb\.\s?s\.|"
    r"^\s*\d{1,2}\.\s+(?=[^\d\s])|#\s*\d+|\b\d+(?:\.\d+)?(?:\s*(?:-|–|to)\s*\d+(?:\.\d+)?)?\s*(?:semester\s+|quarter\s+)?units?\b(?:\s+or\s+(?:more|greater))?|"
    r"\s[-–|]\s[^-–|]*\bcollege\b[^-–|]*$|\b(?:degree|certificate|majors?|program)\b|"
    r"\bca[li][\s-]?getc\b|\bigetc\b|\bcsu[\s-]*ge(?:[\s-]breadth)?\b|\(?\bformerly\b[^,)]*\)?|"
    r"\bcert\.?(?=\s*$)", re.I)
NCL_DECOR_CAPS = re.compile(r"\b[A-Z]{1,4}\d{2,}[A-Z]?\b|\bCC(?=\s*$)|\bA\.?\s?[AS]\.?(?:\s?-?\s?T\.?)?(?![\w.])|\bA[AS]T\b|\bADT\b|"
                            r"\bCOA\b|\bCA\b|\bB\.?\s?S\.?(?![\w.])")
NCL_STOP = set(P.STOP) | {"opt", "concentration", "emphasis"}
ROMAN = re.compile(r"^(?:i|ii|iii|iv|v|vi|vii|viii|ix|x)$")
OPTION_WORD = {"option", "opt", "level", "track", "part", "plan", "pathway", "emphasis"}


def ncl_lookup_on() -> bool:
    """Whether a capture looks up its no-closed-list programs (on unless NCL_CATALOG_LOOKUP says no)."""
    return os.environ.get(NCL_LOOKUP_ENV, "1").strip().lower() not in ("0", "off", "false", "no")


def _path_stem(url: str | None) -> str:
    p = urllib.parse.urlparse(url or "")
    return (p.netloc + PAGE_EXT.sub("", urllib.parse.unquote(p.path)).rstrip("/")).lower()


def page_stem(url: str | None) -> str:
    """A page's identity: its address without its extension or a trailing slash, its query kept but for the
    parameters that name no program (NCL_QUERY_NOISE). Skyline serves each program page as accounting-as.php
    and accounting-as.xml, one page; every Acalog program is preview_program.php, told apart by its poid."""
    q = sorted((k, v) for k, v in urllib.parse.parse_qsl(urllib.parse.urlparse(url or "").query, keep_blank_values=True)
               if not NCL_QUERY_NOISE.match(k))
    return _path_stem(url) + ("?" + urllib.parse.urlencode(q).lower() if q else "")


def page_keys(pg: dict) -> set[str]:
    return {page_stem(pg.get("url"))} | ({pg["group"]} if pg.get("group") else set())


def award_kinds_in(text: str | None) -> set[str]:
    """The awards a heading or title prints (NCL_ADT, NCL_KIND)."""
    t, kinds = text or "", set()
    for pat in NCL_ADT:
        if pat.search(t):
            kinds.add("adt")
            t = pat.sub(" ", t)
    letters = [c for c in t if c.isalpha()]
    shouting = bool(letters) and sum(c.isupper() for c in letters) > 0.6 * len(letters)
    for kind, pat in NCL_KIND:
        if shouting and not pat.flags & re.I:
            continue
        if pat.search(t):
            kinds.add(kind)
    return kinds - {"as", "aa"} if "adt" in kinds else kinds


def page_award_kinds(pg: dict) -> set[str]:
    """The awards a page prints: a Coursedog code's letters, else its address (its extension set aside, so
    accounting-as.php names the A.S.), else its heading, else its title; empty when none does."""
    if pg.get("code_kind"):
        return {pg["code_kind"]}
    url = pg.get("url") or ""
    named = slug_awards(url) or slug_awards("https://" + _path_stem(url))
    if named:
        return named
    last = _path_stem(url).rsplit("/", 1)[-1]
    named = {k for k, pat in NCL_SLUG_AWARD + NCL_SLUG_CLASS if pat.search(last)}
    return named or award_kinds_in(pg.get("h1")) or award_kinds_in(pg.get("title"))


NCL_CREDIT_NONCREDIT = re.compile(r"[-_]credit[-_]noncredit(?=[/?#]|$)", re.I)
NCL_CLASS_CUE = [("certificate", re.compile(r"\bcertificates?\W*$", re.I)), ("degree", re.compile(r"\bdegree\W*$", re.I))]


def ncl_award_kinds(pg: dict) -> set[str]:
    """The awards a page prints as the lookup reads them (page_award_kinds, S753, two changes). Marin's addresses
    end in "-credit-noncredit" on every page, A.S. degrees and certificates alike ("a-s-in-art-fall-2026-credit-
    noncredit": the catalog's both-kinds tag, not a noncredit award), so the tag is set aside before the address is
    read. A page that prints no award, whose heading ends in the bare word "certificate" ("Fire Science Certificate",
    Lake Tahoe's; Imperial Valley's "(CERTIFICATE)") or "degree", names the class of award, as a slug's
    "-certificate" does (NCL_SLUG_CLASS): a degree's page is never a certificate's, nor the reverse."""
    url = pg.get("url") or ""
    path, sep, rest = url.partition("?")
    if NCL_CREDIT_NONCREDIT.search(path):
        pg = dict(pg, url=NCL_CREDIT_NONCREDIT.sub("", path) + sep + rest)
    kinds = page_award_kinds(pg)
    if kinds:
        return kinds
    for text in (pg.get("h1"), pg.get("title")):
        for t in [text] + ([TITLE_SPLIT.split(text)[0]] if text else []):
            for cls, pat in NCL_CLASS_CUE:
                if t and pat.search(t.strip()):
                    return {cls}
    return kinds


@functools.lru_cache(maxsize=None)
def ncl_words(text: str | None) -> tuple[tuple, tuple]:
    """A title or a page reading as (its words, its identity: numbers, versions, roman numerals and option
    letters), decorations set aside (NCL_DECOR_I, NCL_DECOR_CAPS)."""
    t = text or ""
    letters = [c for c in t if c.isalpha()]
    if not (letters and sum(c.isupper() for c in letters) > 0.6 * len(letters)):
        t = NCL_DECOR_CAPS.sub(" ", t)
    t = re.sub(r"\b(\d+)\.(\d+)\b", r" v\1\2 ", NCL_DECOR_I.sub(" ", t))
    toks = ["transfer" if x == "xfer" else x for x in re.findall(r"[a-z0-9]+", t.lower())]   # Grossmont's "Pathway to Xfer"
    words, ident = [], []
    for i, w in enumerate(toks):
        if w.isdigit() or ROMAN.match(w):
            # a level in roman numerals or digits is one number (S811, level_number): "Level I" reads as "Level 1"
            ident.append(level_number(w) or w)
        elif re.fullmatch(r"v\d+", w):
            ident.append(w)
        elif len(w) == 1:
            if w != "a" or i == len(toks) - 1 or (i and toks[i - 1] in OPTION_WORD):
                ident.append(w)
        elif w not in NCL_STOP:
            words.append(w)
    return tuple(words), tuple(sorted(ident))


NCL_SEGMENT = re.compile(r"\s+[-–|]\s+|\s*[:,()]\s*")


def strip_college(text: str, college_words: frozenset) -> str:
    """A reading with the college's full name set aside where it stands as a segment of its own, at the start
    or the end ("Accounting - San Diego Mesa College, A.S."); a part of the name never is ("Accounting - Test,
    A.S." at Test College keeps "Test", round three)."""
    if not college_words:
        return text
    segs = [x for x in NCL_SEGMENT.split(text) if x.strip()]

    def campus(seg):
        w = ncl_words(seg)[0]
        return bool(w) and set(w) == college_words

    def bare(seg):           # a decoration alone ("A.S."), with no word or number of its own
        return ncl_words(seg) == ((), ())
    for end in (-1, 0):
        idx = [i for i in (range(len(segs) - 1, -1, -1) if end else range(len(segs)))]
        drop = set()
        for i in idx:
            if bare(segs[i]):
                continue
            if campus(segs[i]):
                drop.add(i)
                continue
            break
        segs = [x for i, x in enumerate(segs) if i not in drop]
    joined = " - ".join(segs)
    return joined if joined != " - ".join(x for x in NCL_SEGMENT.split(text) if x.strip()) else text


NCL_LEVEL = re.compile(r"(certificate (?:of )?achievement)\s*-?\s*level\s*\d+", re.I)
NCL_TAIL_CODE = re.compile(r"^[A-Z][A-Z0-9/&.\- ]{0,19}$|^[A-Z]{0,4}\d+[A-Z0-9/]*$")


def strip_tail(text: str, college_words: frozenset = frozenset()) -> str:
    """A heading with what follows its award set aside (S753). A heading prints its title, then its award, and then
    sometimes a tag that names no program: the campus ("Accounting - Associate of Science Degree: City", San Diego
    City's; the words of the college's own name, as a segment of their own) or a department or program code
    ("Accounting - A.A. Degree - BUS", Merritt's; "Math and Science - Associate of Science Degree - (AOE)
    NAS493/C", Norco's). A code is set aside only after the award and only where the heading is not all capitals
    (an all-capitals heading cannot tell a code from a word), so a title's own words are never cut."""
    if not text:
        return text
    segs = [x for x in NCL_SEGMENT.split(text) if x.strip()]
    letters = [c for c in text if c.isalpha()]
    shouting = bool(letters) and sum(c.isupper() for c in letters) > 0.6 * len(letters)
    bare = [i for i, x in enumerate(segs) if i >= 1 and ncl_words(x) == ((), ()) and award_kinds_in(x)]
    if not bare:
        return text
    cut = bare[-1] + 1       # the award stands after the title, and only what follows it is a tag
    for seg in segs[cut:]:
        seg = seg.strip().strip("-–| ")
        words = ncl_words(seg)[0]
        campus = bool(college_words) and bool(words) and set(words) <= set(college_words)
        code = not shouting and bool(NCL_TAIL_CODE.match(seg)) and ncl_words(seg) != ((), ())
        if not (campus or code):
            return text
    if cut == len(segs):
        return text
    return " - ".join(segs[:cut])


NCL_ACRONYM = re.compile(r"\s*\(\s*([A-Z]{2,5})\s*\)")


def strip_acronym(text: str) -> str:
    """A reading without the abbreviation its heading prints after the name it abbreviates ("Self Determination
    Program - Independent Facilitator (IF)": the capitals are the initials of the words just before them), as Taft
    and Cabrillo print them. Only an abbreviation that spells those initials is set aside, so a parenthesis that
    says something else ("Registered Nurse (LVN)") stays; the reading with it stays too, for a title that carries it."""
    for m in NCL_ACRONYM.finditer(text or ""):
        before = re.findall(r"[A-Za-z][A-Za-z']*", text[:m.start()])
        n = len(m.group(1))
        initials = "".join(w[0] for w in before[-n:]).upper() if len(before) >= n else ""
        initials_all = "".join(w[0] for w in before if w.lower() not in ("of", "and", "the", "for", "in", "to", "a")).upper()
        if m.group(1) in (initials, initials_all[-n:]):
            return text[:m.start()] + text[m.end():]
    return text


def ncl_readings(pg: dict, college_words: frozenset = frozenset()) -> list[str]:
    """The page's readings a title is matched against: its heading, its title whole and before a "|" or
    " < ", each with the college's own name set aside (strip_college), and its address's last part with its
    award set aside."""
    out = []
    for t in (pg.get("h1"), pg.get("title")):
        if t and t.strip():
            for x in [t] + [y for y in [TITLE_SPLIT.split(t)[0]] if y != t]:
                x = strip_tail(strip_college(x, college_words), college_words)
                out.append(x)
                # San Jose City tells its certificates of achievement apart by a level ("Real Estate - Certificate of
                # Achievement Level 2"); the state's file names the program without it, so the page also reads without
                # the level (the reading with it stays, for a title that carries its own). Two levels of one program
                # are then two pages that name it, a tie.
                alt = NCL_LEVEL.sub(r"\1", x)
                if alt != x:
                    out.append(alt)
                alt = strip_acronym(x)
                if alt != x:
                    out.append(alt)
    last = "/" + _path_stem(pg.get("url")).rsplit("/", 1)[-1]
    for pat in [SLUG_DEGREE_CERT] + [p for _, p in SLUG_AWARD + NCL_SLUG_AWARD + NCL_SLUG_CLASS]:
        last = pat.sub("", last)
    last = re.sub(r"(?<!\d)(\d)-(\d)(?!\d)", r"\1.\2", last)    # an address writes version 2.0 as 2-0
    last = re.sub(r"[-_/]+", " ", last).strip()
    if last:
        out.append(last)
    return out


def _named(word: str, others) -> bool:
    return word in others or any(len(word) > 3 and len(x) > 3 and (x.startswith(word) or word.startswith(x))
                                 for x in others)


NOT_PROGRAM_PAGE = re.compile(r"/(?:index|default|home|overview)$|/(?:departments?|disciplines?)/[^/]+$")


def ncl_page(pg: dict, college_words: frozenset = frozenset()) -> dict:
    """The page as the lookup reads it, worked out once: its key, readings, awards and whether it is a
    program page (a department's landing page or an index is not)."""
    path = _path_stem(pg.get("url"))
    readings = [ncl_words(r) for r in ncl_readings(pg, college_words)]
    return {"pg": pg, "key": pg.get("group") or page_stem(pg.get("url")), "keys": page_keys(pg),
            "readings": readings, "kinds": ncl_award_kinds(pg),
            # a fragment a catalog includes is no program page, whatever code it carries (FRAGMENT_PATH, S654)
            "program_page": not FRAGMENT_PATH.search(urllib.parse.urlparse(pg.get("url") or "").path) and (
                bool(pg.get("code") or pg.get("node") or pg.get("group")) or not (
                    NOT_PROGRAM_PATH.search(pg.get("url") or "") or NOT_PROGRAM_PAGE.search(path))),
            # A GE pattern's own page: it names a pattern and nothing else once the pattern is set aside
            # (Riverside City heads its transfer degrees "Sociology ADT CalGETC", a program's page).
            "ge": ge_pattern_page(pg) and not any(w for w, _ in readings)}


# A landing page lists programs and is none of them (round three of the #3300 review): its heading names a
# plural kind of award ("Accounting Degrees and Certificates"), it is the parent of another page the capture read
# (programsaz/accounting/ above accounting/accounting-degree/), or it prints no award and links to two or more of
# the program pages read (an areas-of-study or department page). An archived or past catalog's copy is refused too.
LANDING_HEADING = re.compile(r"\b(?:degrees|certificates|programs)\b", re.I)
ARCHIVED = re.compile(r"archiv|\bprevious\b|past[\s_-]catalog", re.I)
YEAR_SPAN = re.compile(r"(?<!\d)(20\d\d)\s*[-–_]\s*(?:20)?\d\d(?!\d)")


def ncl_past_year(text: str, catalog_year: str | None) -> bool:
    """Whether text names catalog years and every one is earlier than the capture's own."""
    m = re.match(r"\s*(20\d\d)", catalog_year or "")
    years = [int(y) for y in YEAR_SPAN.findall(text or "")]
    return bool(m and years and max(years) < int(m.group(1)))


NCL_DEPT_SHARE = 0.3        # the share of a college's headings that print DEPARTMENT/PROGRAM before a college reads them so
NCL_DEPT_HEAD = re.compile(r"^([^/\n]{2,60}?)\s*/\s*([^/\n]{2,80}?)\s*(?:\s[-–|]\s.*)?$")


def ncl_dept_readings(feats: list[dict], college_words: frozenset = frozenset()) -> None:
    """Rio Hondo prints every program "BUSINESS/MANAGEMENT AND SUPERVISION - Associate of Science Degree": the
    department, a slash and the program, while the state's file names the program alone ("Management and
    Supervision"). Where most of a college's headings take that form (NCL_DEPT_SHARE), each page also reads as the
    part after the slash, added beside its whole heading, never in place of it, so two pages that print the same
    program under two departments are still a tie (S753). A college where few headings take the form (a "Hospitality/
    Management" here and there) reads as before."""
    forms = []
    for f in feats:
        head = (f["pg"].get("h1") or "").strip() or TITLE_SPLIT.split(f["pg"].get("title") or "")[0]
        m = NCL_DEPT_HEAD.match(strip_tail(strip_college(head, college_words), college_words)) if head else None
        forms.append(m)
    sized = [m for f, m in zip(feats, forms) if (f["pg"].get("h1") or f["pg"].get("title"))]
    if len(sized) < NCL_MIN_TESTED or sum(1 for m in sized if m) < NCL_DEPT_SHARE * len(sized):
        return
    for f, m in zip(feats, forms):
        if m:
            w = ncl_words(m.group(2))
            if w[0] and w not in f["readings"]:
                f["readings"].append(w)


def ncl_pages(pages: list[dict], college: str | None = None, catalog_year: str | None = None) -> list[dict]:
    """Each distinct page once (ncl_page), by its key; of one page's two addresses, the one that prints a
    heading. The college's full name is what strip_college() sets aside. A landing page and an archived or
    past catalog's copy are marked no program page (LANDING_HEADING, ARCHIVED, ncl_past_year)."""
    college_words = frozenset(ncl_words(college)[0])
    feats: dict[str, dict] = {}
    for pg in pages:
        f = ncl_page(pg, college_words)
        prev = feats.get(f["key"])
        if prev is None or (not (prev["pg"].get("h1") or prev["pg"].get("title")) and (pg.get("h1") or pg.get("title"))):
            feats[f["key"]] = f
    out = list(feats.values())
    ncl_dept_readings(out, college_words)
    paths = {_path_stem(f["pg"].get("url")) for f in out}
    stems = {k for f in out for k in f["keys"]}
    for f in out:
        pg, path = f["pg"], _path_stem(f["pg"].get("url"))
        heading = (pg.get("h1") or "").strip() or TITLE_SPLIT.split(pg.get("title") or "")[0]
        links = {page_stem(l.get("href")) for l in ((pg.get("got") or {}).get("links") or []) if isinstance(l, dict)}
        why = None
        if LANDING_HEADING.search(heading):
            why = "landing: its heading names a plural kind of award"
        elif path and any(q != path and q.startswith(path + "/") for q in paths):
            why = "landing: the parent of another page read"
        elif not f["kinds"] and len((links & stems) - f["keys"]) >= 2:
            why = "landing: no award printed, and it links to program pages read"
        elif ARCHIVED.search(path) or ARCHIVED.search(heading):
            why = "archived"
        elif ncl_past_year(urllib.parse.unquote(pg.get("url") or "") + " " + heading, catalog_year):
            why = "a past catalog year"
        if why:
            f["program_page"], f["refused"] = False, why
    return out


def ncl_title_forms(title: str | None) -> list[tuple]:
    """The title as the readings must name it (ncl_words): the whole title, both sides of a colon. A part after
    a colon alone would let "Hospitality: Management" take a bare "Management, A.S." page (the #3300 review)."""
    words, ident = ncl_words(title)
    return [(words, ident)] if words else []


def ncl_match(page: dict, program: dict) -> dict | None:
    """How a page (ncl_page) names a program by title and award, or None:
    {"award": "named" | "unprinted", "title_share", "heading_share"}."""
    if not page["program_page"] or (page["ge"] and not ge_pattern(program.get("title"))):
        return None
    kind, kinds = P.award_kind(program.get("award")), page["kinds"]
    classes = {c for c in kinds if c in NCL_CLASS}
    if classes:
        if not any(kind in NCL_CLASS[c] for c in classes):
            return None          # a degree's page for a certificate, or the reverse
        kinds = (kinds - classes) | ({kind} if kind != "other" else {"other"})
    if kind == "other":
        if kinds - {"other"}:
            return None          # an award the state's file leaves unnamed never takes a page naming another
        award = "named" if kinds else "unprinted"
    elif kind in kinds:
        award = "named"
    elif not kinds:
        award = "unprinted"      # the page prints no award: the title decides, and a rival undoes it
    else:
        return None
    best = None
    for t_words, t_ident in ncl_title_forms(program.get("title")):
        for words, ident in page["readings"]:
            if ident != t_ident or not words or not all(_named(w, words) for w in t_words):
                continue
            own = round(sum(1 for w in words if _named(w, t_words)) / len(words), 3)
            if own >= NCL_OWN and (best is None or own > best):
                best = own      # NCL_OWN is 1.0: the reading names nothing the title does not
    if best is None:
        return None
    return {"award": award, "title_share": 1.0, "heading_share": best}


def ncl_page_ref(page: dict, m: dict) -> dict:
    """The page an answer names, compact (no page text): its heading and title as printed, the awards it
    prints (page_award_kinds), and how the title matched."""
    pg = page["pg"]
    return {"url": pg.get("url"), "title": pg.get("title"), "h1": pg.get("h1"), "awards": sorted(page["kinds"]),
            "award": m["award"], "title_share": m["title_share"], "heading_share": m["heading_share"]}


def ncl_listed_names(info: dict | None) -> list[dict] | None:
    """The catalog's own program list, where the capture holds one whole (a Coursedog catalog's search,
    kept as coursedog.catalog since S423), as pages the title match can read; None otherwise."""
    info = info or {}
    if not info.get("catalog") or info.get("error") or info.get("errors"):
        return None
    return [{"url": "", "title": e.get("name") or "", "code": e.get("code"), "code_kind": cd_code_kind(e.get("code")),
             "h1": " ".join(x for x in (e.get("name") or "", cd_award_words(e.get("name") or "")) if x)}
            for e in info["catalog"]]


NCL_NO_PAGE = "no page read names it by title and award"
NCL_WENT_TO = "its page went to closed-list"


def ncl_shared_by_awards(page: dict, a: dict, b: dict) -> bool:
    """A page that prints two programs' different awards (Riverside City's "... Associate of Science Degree and
    Certificate of Achievement"): kept apart under the reason page_shared_by_awards, for a later slice."""
    ka, kb = P.award_kind(a.get("award")), P.award_kind(b.get("award"))
    return ka != kb and {ka, kb} <= page["kinds"]


def ncl_hits(prog: dict, pages: list[dict]) -> list[tuple[dict, dict]]:
    """The pages that name a program by title and award (ncl_match), with (S753) one preference: where exactly one
    page prints the program's own award and every other page prints none, the one that prints it is the program's
    ("Welding Technology, CA" beside the bare "Welding Technology" for a certificate; Foothill's welding-aat beside
    welding for an A.A.-T; Imperial Valley's "(MAJOR - A.S.)" beside the "(CERTIFICATE)" it printed no class for). A
    page that prints no award is the weaker claim; two that print it, or a printed award beside a page of another
    class, stay a tie."""
    hits = [(pg, m) for pg in pages for m in [ncl_match(pg, prog)] if m]
    named = [h for h in hits if h[1]["award"] == "named"]
    if len(hits) > 1 and len(named) == 1:
        return named
    return hits


def ncl_answer(prog: dict, pages: list[dict], claimed: dict[str, list[str]], everyone: list[dict]) -> dict:
    """One program's answer from the pages (ncl_page): found, or not_matched with the reason. One page gives
    found to one program at most: a page a closed-list program took is never given to a program without a
    list, and a page another program matches too goes to neither."""
    if not ncl_title_forms(prog.get("title")):
        return {"result": "not_matched", "why": "title_has_no_words"}
    hits = ncl_hits(prog, pages)
    if not hits:
        return {"result": "not_matched", "why": NCL_NO_PAGE}
    if len(hits) > 1:
        return {"result": "not_matched", "why": "two pages name it: " + ", ".join(
            sorted(pg["pg"].get("url") or "" for pg, _ in hits)[:4])}
    pg, m = hits[0]
    by_cn = {p["control_number"]: p for p in everyone}
    for cn in sorted({c for k in pg["keys"] for c in claimed.get(k, ())} - {prog["control_number"]}):
        other = by_cn.get(cn) or {}
        why = "page_shared_by_awards" if ncl_shared_by_awards(pg, prog, other) else NCL_WENT_TO
        return {"result": "not_matched", "why": "%s %s (%s)" % (why, cn, other.get("title")), "page": ncl_page_ref(pg, m)}
    for other in everyone:
        if other["control_number"] != prog["control_number"] and ncl_match(pg, other) and any(
                h[0] is pg for h in ncl_hits(other, pages)):
            why = "page_shared_by_awards" if ncl_shared_by_awards(pg, prog, other) else "the page names"
            return {"result": "not_matched", "why": "%s %s (%s)" % (why, other["control_number"], other.get("title")),
                    "page": ncl_page_ref(pg, m)}
    return {"result": "found", "page": ncl_page_ref(pg, m)}


def ncl_named(sources: list[dict], award: bool = False) -> set[str]:
    """The closed-list programs whose page the closed-list search's own label says names them: its title share
    at least half (label_score), and with award=True its award too. Skyline's Mathematics A.S.-T was filed from
    the Economics page at title share 0.0; Antelope Valley's Professional Bookkeeping A.S. from the certificate's
    page (award 0); no title-and-award matcher should come back to either."""
    out = set()
    for s in sources:
        label = (s.get("source") or {}).get("label") or {}
        # A label filed with a null title share (El Camino's capture, run 46289011954) reads as no share, never a crash.
        if (label.get("title") or 0) >= 0.5 and (not award or label.get("award") == 1):
            out.add(s["control_number"])
    return out


def ncl_claims(own: dict[str, str], pages: list[dict]) -> dict[str, list[str]]:
    """{page key: the closed-list programs whose page it is}, every key of each page (page_keys)."""
    by_stem = {}
    for pg in pages:
        for k in pg["keys"]:
            by_stem.setdefault(k, pg["keys"])
    out: dict[str, list[str]] = {}
    for cn, stem in own.items():
        for k in by_stem.get(stem, {stem}):
            out.setdefault(k, []).append(cn)
    return out


# A program a named-gaps file holds as successor_printed (its catalog prints no page for it, and the page under its
# title and award prints another program's control number) has no own page to be found on, so the self-test does
# not test it: the matcher finding its title on the successor's page is no false match (S758: Orange Coast 32235,
# whose only page prints Mathematics 2.0, control number 46863). It keeps its filed page's claim; only the test
# leaves it out, and the self-test counts it as held_out.
NCL_HELD_REASONS = ("successor_printed",)


def ncl_held_out(folder: str | None) -> set[str]:
    """The control numbers the college's named-gaps files (<folder>/named_gaps_*.json) hold for a reason in
    NCL_HELD_REASONS; empty with no folder or no file."""
    out: set[str] = set()
    for path in sorted(glob.glob(os.path.join(folder, "named_gaps_*.json"))) if folder else []:
        try:
            with open(path) as fh:
                gaps = json.load(fh)
        except (OSError, ValueError):
            continue
        for g in (gaps.get("programs") or []) if isinstance(gaps, dict) else []:
            if isinstance(g, dict) and g.get("reason") in NCL_HELD_REASONS and g.get("control_number"):
                out.add(str(g["control_number"]))
    return out


def ncl_self_test(programs: list[dict], pages: list[dict], own: dict[str, str], named: set[str] | None = None,
                  held_out: set[str] | None = None) -> dict:
    """The matcher tried on the college's closed-list programs, each looked up as if it had no list, three ways:
    (1) recall: against every page, the other closed-list programs' pages claimed; a hit comes back to its own
    page, a false match lands on another; (2) the strict false match (the #3300 review): against every page but
    its own, the claims kept, where any found is false; (3) the same without the claims, reported only (what an
    unclaimed page would let through). own: {control number: page_stem() of its own page}. Tested: a program whose
    page is among `pages` (ncl_page), which the closed-list search's own label says names it (`named`; None
    tests all), and which no other closed-list program shares (counted as shared). A college is searched when at
    least NCL_MIN_TESTED are tested, recall reaches NCL_FLOOR, and neither false measure finds one. held_out:
    control numbers left untested (ncl_held_out), counted as held_out; their pages stay claimed."""
    keys = {k for pg in pages for k in pg["keys"]}
    own = {cn: s for cn, s in own.items() if s in keys}
    suspects: list[dict] = []
    claimed = ncl_claims(own, pages)
    hits, false, strict, loose, shared, tested, held = 0, [], [], [], 0, 0, 0
    for prog in programs:
        cn = prog["control_number"]
        if cn not in own or (named is not None and cn not in named):
            continue
        if held_out and cn in held_out:
            held += 1
            continue
        if len(claimed.get(own[cn], ())) > 1:
            shared += 1
            continue
        tested += 1
        ans = ncl_answer(prog, pages, claimed, programs)
        others = [pg for pg in pages if own[cn] not in pg["keys"]]
        off_own = ncl_answer(prog, others, claimed, programs)
        sus = next((x for a in (ans, off_own) if a["result"] == "found" and cn not in claimed.get(
            page_stem(a["page"]["url"]), ()) for x in [ncl_oracle_suspect(prog, pages, own[cn], a["page"]["url"])]
            if x), None)
        if sus:
            tested -= 1             # the oracle is in question: neither a hit nor a false (ncl_oracle_suspect)
            suspects.append(sus)
            continue
        if ans["result"] == "found":
            if cn in claimed.get(page_stem(ans["page"]["url"]), ()):
                hits += 1
            else:
                false.append({"control_number": cn, "title": prog.get("title"), "page": ans["page"]["url"]})
        for out, cl in ((strict, claimed), (loose, {})):
            a = off_own if cl else ncl_answer(prog, others, cl, programs)
            if a["result"] == "found":
                out.append({"control_number": cn, "title": prog.get("title"), "award": prog.get("award"),
                            "page": a["page"]["url"], "h1": a["page"].get("h1")})
    n = tested
    extra = {"held_out": held} if held else {}
    return {"tested": n, "hits": hits, "recall": round(hits / n, 3) if n else None, "false": len(false),
            "false_off_own": len(strict), "false_no_claims": len(loose), "shared": shared, **extra,
            "false_matches": (false + strict)[:20], "no_claims_matches": loose[:20],
            "searches": bool(n >= NCL_MIN_TESTED and hits / n >= NCL_FLOOR and not false and not strict),
            **({"oracle_suspects": len(suspects), "oracle_suspect_matches": suspects[:20]} if suspects else {})}


# The oracle is tested too (S758, the Southwestern #4001 lesson, raised as high as the self-test). A closed-list
# program's own page is the page its record was filed from, and that filing can be wrong: Crafton Hills' Teacher
# certificate (11766) was filed from the Master Teacher page, its Social Justice Studies A.A.-T (41675) from the
# "Social Justice: Ethnic Studies" A.A.-T, Taft's pins named a parent department page, Southwestern's a department
# index. When the self-test's lookup lands elsewhere, the false is checked against the pages before it counts: where
# the filed page does not name the program by title and award (ncl_match: a sibling award, a department index or a
# landing page never does) and the page the lookup found does, the oracle is the suspect, not the matcher. Such a
# program is held out of the test (neither hit nor false) and listed as an oracle_suspect, with the found page as
# the candidate own page, for a person to retarget; nothing is retargeted or filed by this check. A filed page that
# names the program keeps its false.
def ncl_oracle_suspect(prog: dict, pages: list[dict], own_stem: str, found_url: str | None) -> dict | None:
    """Whether a self-test false is the oracle's error (above): the filed page (own_stem) does not name the program
    by title and award, and the found page does. Returns {"control_number", "title", "award", "own_page", "own_h1",
    "found_page", "found_h1", "why"} or None."""
    own_pg = next((pg for pg in pages if own_stem in pg["keys"]), None)
    found_pg = next((pg for pg in pages if page_stem(found_url) in pg["keys"]), None)
    if own_pg is None or found_pg is None or own_pg is found_pg or not ncl_match(found_pg, prog):
        return None
    if ncl_match(own_pg, prog):
        return None
    why = ("the filed page is no program page (%s)" % (own_pg.get("refused") or "a landing or index page")
           if not own_pg["program_page"] else "the filed page names another program or award")
    return {"control_number": prog["control_number"], "title": prog.get("title"), "award": prog.get("award"),
            "own_page": own_pg["pg"].get("url"), "own_h1": own_pg["pg"].get("h1") or own_pg["pg"].get("title"),
            "found_page": found_pg["pg"].get("url"), "found_h1": found_pg["pg"].get("h1") or found_pg["pg"].get("title"),
            "why": why}


def ncl_list_test(programs: list[dict], pages: list[dict], own: dict[str, str], lists: list[dict]) -> dict:
    """The catalog list's own self-test: every closed-list program whose page was read must be named on the
    catalog's own list (ncl_match against its entries). Below NCL_LIST_FLOOR, or under NCL_MIN_TESTED programs,
    the college files no not_listed (the #3300 review: the list missed 8 at Glendale, 12 at Hartnell, 45 at
    Merced)."""
    keys = {k for pg in pages for k in pg["keys"]}
    tested = [p for p in programs if p.get("closed_list") and own.get(p["control_number"]) in keys
              and ncl_title_forms(p.get("title"))]
    missed = [p["control_number"] for p in tested if not any(ncl_match(e, p) for e in lists)]
    n = len(tested)
    recall = round((n - len(missed)) / n, 3) if n else None
    # Sam, 2026-11-28 (r-no-hard-gates-confidence-bars-sam-2026-11-28), conversion 11: the list's recall is the
    # confidence of what it says (score, with conversion 13's sample discount under NCL_MIN_TESTED), never a floor:
    # any list with a tested program gives its reason. above_floor keeps what NCL_LIST_FLOOR would have said.
    import _program_confidence_bar as B
    score_ = int(round(100 * recall * B.sample_discount(n, NCL_MIN_TESTED))) if n else None
    return {"tested": n, "on_list": n - len(missed), "recall": recall, "missed": missed[:20],
            "files_not_listed": bool(n), "score": score_,
            "above_floor": bool(n >= NCL_MIN_TESTED and recall >= NCL_LIST_FLOOR)}


# ── a page a closed-list program holds wrongly, given back (S668) ───────────────────────────────────────
# Skyline's Dance A.A. (10546, no closed list) is the whole heading of dance-aa.php, "Dance Associate in Arts Degree
# Program", and the closed-list search gave that page to Musical Theater (46296); Skyline's Automotive Advanced Engine
# Performance Technology certificate (10529) lost automotive-advanced-engine-performance-technology-ca.php to Asian
# Engine Performance Technology (32337). Both holders' filed records fail. After every rule above has given its answer,
# a no-closed-list program whose one match is a page one closed-list program holds (NCL_WENT_TO) takes the page when
# the page's readings do not name the holder (ncl_match) and the holder's filed record (records/<holder>.json, the read
# filed now) was read from that page and does not pass as the live table counts it (passes_live). Every other rule
# stands: the page must give the taker found once the holder's claim is lifted. A holder with no filed record from
# that page keeps it (yield_unjudged), and so does one whose record passes (yield_refused_passing): Lemoore's 43533
# passes every check on the "Networking Fundamentals (COA)" page, so that page is functionally its own. The holder
# files page_claimed, with the page in lost_pages and the taker in yielded_to, so it stays in Still to pass, and
# keep_no_read never carries a failing record read from a page it lost (S752), so its failing record is not carried. A college under the self-test's
# floor, a re-read and a prior-year read look nothing up, so none of them yields a page.
# A yield stands on the next capture (the #3408 review): the filing drops the holder's failing record, so the next
# capture finds none, and the page would go back to the holder, be extracted again and refile the failing record. A
# yield the filed capture.json's account names for the same holder, taker and page, made under the same catalog
# year (ncl_filed_yields), moves again without a record; sources.json does not keep yielded_to, so the account is the
# record of it. A filed yield from another year, or naming none, lapses (COBIx on #3408). A failing record
# moves a page only when it was read from the capture's catalog year (its own catalog_year, else its filing's, as
# kept_year reads it; both empty is the same year): a 2024-2025 record at the same address judges no 2026-2027 page.
# A holder whose filed record passes live keeps its page wherever the record was read from, a filed yield or not: a
# person's fix, or a later re-read, wins over the earlier move.
def ncl_filed_records(folder: str):
    """filed(control number) for ncl_lookup: the record filed under folder/records with the catalog year it was read
    from (kept_year: its own, else the filed capture's, filed_year), or None. capture() and the census read filed
    records through this one rule, and each compares the year with the year it looks up under."""
    year = filed_year(folder)
    return lambda cn: kept_year(_filed(os.path.join(folder, "records", cn + ".json")), year)


def ncl_capture_yields(capture: dict | None) -> set[tuple[str, str, str, str | None]]:
    """{(holder, taker, page_stem(url), catalog_year)} of each yield a capture's account names (ncl_account), with
    the year the lookup ran under when it moved the page (None on a row that names none)."""
    acct = (capture or {}).get("catalog_lookup") or {}
    return {(y.get("holder"), y.get("taker"), page_stem(y.get("url")), y.get("catalog_year") or None)
            for y in acct.get("yields") or [] if isinstance(y, dict)}


def ncl_filed_yields(folder: str | None) -> set[tuple[str, str, str]]:
    """The yields the filed capture.json names (ncl_capture_yields); none without one."""
    try:
        with open(os.path.join(folder or "", "capture.json")) as fh:
            capture = json.load(fh)
    except (OSError, ValueError):
        return set()
    return ncl_capture_yields(capture if isinstance(capture, dict) else None)


def ncl_read_from(rec: dict | None, page: dict) -> bool:
    """Whether a filed record (records/<cn>.json) was read from the page (ncl_page): its source address is one of
    the page's keys (page_stem), or the same address but for letter case and a doubled slash (same_address)."""
    url = ((rec or {}).get("source_url") or "").split("#")[0]
    return bool(url) and (page_stem(url) in page["keys"] or same_address(url, page["pg"].get("url") or ""))


def ncl_yield(prog: dict, pages: list[dict], claimed: dict[str, list[str]], everyone: list[dict],
              filed, catalog_year: str | None = None, yielded: set | None = None) -> dict | None:
    """Whether a no-closed-list program takes its one page back from the closed-list program holding it (the rule
    above), or None where the program is no such case: its one match (ncl_match) is a page exactly one closed-list
    program holds, the page does not name that holder, and ncl_answer finds the page for the program once the
    holder's claim on it is lifted. filed(control number) gives the holder's filed record with the catalog year it
    was read from (ncl_filed_records), or None; catalog_year is the capture's; yielded: the filed capture's yields
    (ncl_filed_yields). A passing record refuses the move wherever it was read from. Returns {"holder", "holder_title", "answer": the found answer, "held": None (the page
    moves), "unjudged" or "refused_passing", "why"}."""
    hits = [pg for pg in pages if ncl_match(pg, prog)]
    if len(hits) != 1:
        return None
    pg = hits[0]
    holders = sorted({c for k in pg["keys"] for c in claimed.get(k, ())} - {prog["control_number"]})
    if len(holders) != 1:
        return None
    h = holders[0]
    holder = next((p for p in everyone if p["control_number"] == h), None)
    if holder is None or ncl_match(pg, holder):
        return None
    lifted = dict(claimed, **{k: [c for c in claimed.get(k, ()) if c != h] for k in pg["keys"]})
    ans = ncl_answer(prog, pages, lifted, everyone)
    if ans["result"] != "found":
        return None
    rec = filed(h)
    from_page = bool(rec) and ncl_read_from(rec, pg)
    if _passing_filed_rec(rec):
        # Wherever it was read from, and before a filed yield: a person's fix or a later re-read wins (#3408 review).
        held, why = "refused_passing", "its filed record passes live"
    elif catalog_year and any((h, prog["control_number"], k, catalog_year) in (yielded or ()) for k in pg["keys"]):
        # A filed yield stands only in the year it was made under; one from another year, or naming none, lapses
        # and the holder is judged again from its record (COBIx on #3408).
        held, why = None, "the filed capture's account names this yield, made under %s" % catalog_year
    elif not rec:
        held, why = "unjudged", "no filed record"
    elif not from_page:
        held, why = "unjudged", "its filed record was read from another page"
    elif (rec.get("catalog_year") or "") != (catalog_year or ""):
        held, why = "unjudged", "its filed record was read from the %s catalog" % (rec.get("catalog_year") or "unnamed")
    else:
        held, why = None, "its filed record, read from the page, fails live"
    return {"holder": h, "holder_title": holder.get("title"), "answer": ans, "held": held, "why": why}


def ncl_lookup(programs: list[dict], pages: list[dict], own: dict[str, str], listed: list[dict] | None = None,
               named: set[str] | None = None, college: str | None = None,
               catalog_year: str | None = None, filed=None,
               yielded: set | None = None, held_out: set[str] | None = None) -> tuple[dict[str, dict], dict]:
    """({control number: answer} for each no-closed-list program, the self-test). An answer is found (with
    the page); not_matched with the reason (title_has_no_words for a title of decorations alone;
    absent_from_catalog_list where no page read names the program, the capture holds the catalog's own list,
    `listed`, that list passes its own test, and it lacks the program). Since S752 (Sam, 2026-11-28,
    r-no-hard-gates-confidence-bars-sam-2026-11-28, conversions 5 and 13) a self-test under the floor, or on fewer
    than NCL_MIN_TESTED programs, no longer skips the lookup: every answer carries the college's self-test score
    (self_test_score, kb/_program_confidence_bar.py self_test_factor) and, where the old floor would have skipped it,
    below_floor; a page yield (ncl_yield) still runs only where the self-test clears, since it takes a page and its
    record away from another program. This slice files no not_listed (round three): the claim "not
    listed in the catalog" waits for slice B, with its own gate; ncl_list_test is measured, not applied. own: {control number: page_stem()} of each closed-list program's page, which it claims
    first; named: the ones whose page names them by the search's own label (ncl_self_test). filed(control
    number): a closed-list program's filed record, or None; given, a found answer may take its page from the
    closed-list program holding it (ncl_yield, S668), naming it as took_from, and one that may not names why
    (yield_held: the holder, unjudged or refused_passing, and why); not given, no page moves. yielded: the filed
    capture's yields (ncl_filed_yields), which stand without the holder's record. held_out: the programs the
    self-test leaves untested (ncl_held_out, S758)."""
    import _program_confidence_bar as B
    feats = ncl_pages(pages, college, catalog_year)
    test = ncl_self_test(programs, feats, own, named, held_out)
    test["score"] = B.self_test_factor(test)
    test["sample"] = B.sample_discount(test.get("tested"), NCL_MIN_TESTED)
    claimed = ncl_claims(own, feats)
    lists = [ncl_page(e) for e in listed] if listed is not None else None
    test["catalog_list"] = ncl_list_test(programs, feats, own, lists) if lists is not None else None
    list_ok = bool(test["catalog_list"] and test["catalog_list"]["files_not_listed"])
    out: dict[str, dict] = {}
    for prog in programs:
        if prog.get("closed_list"):
            continue
        cn = prog["control_number"]
        if not ncl_title_forms(prog.get("title")):
            out[cn] = {"result": "not_matched", "why": "title_has_no_words"}
        else:
            # The pages read are the catalog; the list is only its index (COBIx on #3300). The page search runs
            # first, and absent_from_catalog_list replaces its reason only when it found no page at all and the
            # list passed its own test (ncl_list_test): Glendale's list missed 8 closed-list programs whose pages
            # were read, Hartnell's 12, Merced's 45.
            ans = ncl_answer(prog, feats, claimed, programs)
            if (ans["result"] == "not_matched" and ans["why"] == NCL_NO_PAGE and list_ok
                    and not any(ncl_match(e, prog) for e in lists)):
                ans = {"result": "not_matched", "why": "absent_from_catalog_list",
                       "list_confidence": test["catalog_list"]["score"]}
            # A page a closed-list program holds wrongly, given back (ncl_yield, S668): only where the capture
            # passes the read filed now (filed), and only a page the answer says went to closed-list.
            y = (ncl_yield(prog, feats, claimed, programs, filed, catalog_year, yielded)
                 if filed is not None and test["searches"] and ans["result"] == "not_matched"
                 and ans["why"].startswith(NCL_WENT_TO) else None)
            if y and y["held"]:
                ans = dict(ans, yield_held={"holder": y["holder"], "held": y["held"], "why": y["why"]})
            elif y:
                ans = dict(y["answer"], took_from=y["holder"])
            ans = dict(ans, self_test_score=test["score"])
            if not test["searches"]:
                # What the old floor would have said (it skipped the lookup); the score is on the bar instead.
                ans["below_floor"] = ("the matcher found %s of %s closed-list programs on their own page, %d on another "
                                      "program's and %d off their own page (the old floor: %.0f%% of at least %d, none "
                                      "false)" % (test["hits"], test["tested"], test["false"], test["false_off_own"],
                                                  NCL_FLOOR * 100, NCL_MIN_TESTED))
            out[cn] = ans
    return out, test


def ncl_account(recs: list[dict], answers: dict[str, dict], test: dict, catalog_year: str | None = None,
                found_read: dict | None = None) -> dict:
    """The capture's account of the lookup: the self-test, how many it searched and found, the pages found
    (so a paid read of them can be priced before it is asked for), and every looked-up program's answer in
    short: a found one's page heading and the awards it prints, any other's reason or basis. A capture-only
    run files this account alone (capture_preview.json), and a run's artifact cannot be read from a session,
    so the branch has to carry enough to judge each answer (S652). yields: each page a program took from the
    closed-list program holding it (holder, taker, the page and its heading, and catalog_year, the year the lookup
    ran under, which a later capture's filed yield must match: ncl_capture_yields); yield_unjudged and
    yield_refused_passing: the candidates whose page stayed (ncl_yield, S668).
    found_read (S750; every college since conversion 4): the recall the capture measured (ncl_found_recall), that
    it read them and the page-finder score. The account carries it with how many found pages were filed as sources
    and how many stayed unfiled, by reason, and each found program says which it was. Called without it (a test, an
    older account), the account has no found_read, key for key as before S750."""
    by: dict[str, int] = {}
    for a in answers.values():
        by[a["result"]] = by.get(a["result"], 0) + 1
    found = [{"control_number": r["control_number"], "title": r["title"], "award": r["award"],
              "status": r.get("status"), "url": answers[r["control_number"]]["page"]["url"],
              "h1": answers[r["control_number"]]["page"].get("h1"),
              "page_title": answers[r["control_number"]]["page"].get("title"),
              "awards": answers[r["control_number"]]["page"].get("awards")}
             for r in recs if (answers.get(r["control_number"]) or {}).get("result") == "found"]
    read_account = {}
    if found_read is not None:
        by_cn = {r["control_number"]: r for r in recs}
        unfiled: dict[str, int] = {}
        filed = 0
        for f in found:
            r = by_cn[f["control_number"]]
            f["filed"] = r.get("method") == NCL_FOUND_METHOD
            filed += f["filed"]
            if not f["filed"]:
                why = (r.get("catalog_lookup") or {}).get("unfiled") or (
                    "the recall did not clear the floor" if not found_read.get("reads") else "not filed")
                f["unfiled"] = why
                # A rule's reason names the rule; the rest of a reason names one page, so it is counted by its start.
                key = why.split(":")[0][:80]
                unfiled[key] = unfiled.get(key, 0) + 1
        read_account = {"found_read": dict(found_read, filed=filed, unfiled=unfiled)}
    others = []
    for r in recs:
        a = answers.get(r["control_number"])
        if a is None or a["result"] == "found":
            continue
        row = {"control_number": r["control_number"], "title": r["title"], "award": r["award"],
               "status": r.get("status"), "result": a["result"]}
        row.update({k: a[k] for k in ("why", "basis", "yield_held") if k in a})
        if a.get("page"):
            row.update(url=a["page"]["url"], h1=a["page"].get("h1"), awards=a["page"].get("awards"))
        others.append(row)
    # Each page a no-closed-list program took from the closed-list program holding it (ncl_yield, S668), and the
    # candidates whose page stayed, by why: enough to judge each move from the branch a capture-only run files.
    titles = {r["control_number"]: r["title"] for r in recs}
    yields = [{"holder": a["took_from"], "holder_title": titles.get(a["took_from"]), "taker": cn,
               "taker_title": titles.get(cn), "url": a["page"]["url"], "h1": a["page"].get("h1"),
               "catalog_year": catalog_year}
              for cn, a in sorted(answers.items()) if a.get("took_from")]
    held = [(a.get("yield_held") or {}).get("held") for a in answers.values()]
    return {"self_test": test, "programs": len(answers), "by_result": by, "found": by.get("found", 0),
            "found_active": sum(1 for f in found if f["status"] == "Active"),
            "found_pages": len({page_stem(f["url"]) for f in found}), "found_programs": found,
            "other_programs": others, "yields": yields, "yield_unjudged": held.count("unjudged"),
            "yield_refused_passing": held.count("refused_passing"), **read_account}


# ── the found page as the program's source (S748, S652's slice B) ───────────
# The lookup above only records: a program with no list in the Program Course File keeps method no_closed_list, no
# source and no text beside its found page, so no read ever sends it (Skyline: 55 found pages, none read; 194 Active
# programs at 14 colleges on the filed captures of 2026-11-28). At every college (conversion 4 of Sam's no-hard-gates
# ruling, 2026-11-28), capture() files the found page as the program's source, method catalog_lookup, with the page's
# text, so a paid read can name it; the recall measured below goes on the record's confidence bar.
#
# A found page is filed only where it is the program's own by the reader's page checks as well as by the lookup:
# rules B, C and A (RC.site_page: never a course-descriptions or general-education page, the text read with every
# tab, and the page prints the program's title with its award). The lookup's own answer already asks that one
# program page alone names the whole title with a matching award, that no closed-list program holds it and that
# no other program matches it. A found page that fails the rules stays unfiled, and its answer says why.
#
# The state lists no course for such a program, so its source carries no coverage to measure (0.0 of 0 listed) and
# the extraction's bar, a share of listed codes, does not apply: X.sendable() sends it on its method alone.
#
# ROUND 2 (S750), on the S748 second reader's findings.
#   A MEASURED RECALL. The capture measures, on the pages it read that day, how the lookup does on programs whose
#   answer is already held (ncl_found_recall). Since conversion 4 the measurement is the found records' page_finder
#   score on the bar, and no gate; the capture's account carries it (found_read).
#   ONE PAGE, TWO ADDRESSES. Free capture 46126538324 (Skyline, the key on) filed 0 of its 55 found pages as a
#   source (by_method no_closed_list 86, would_extract 1 program), and its account did not say why. The cause, read
#   from the code and the committed files, since a run's artifact cannot be read from a session: S748 filed a found
#   page only where one page read shared its stem (page_stem), and Skyline serves each program page under two
#   addresses, accounting-as.php and accounting-as.xml, one stem (page_stem's own note; its filed sources name 44
#   .php pages and 4 .xml; its sitemap lists 470 program pages for 144 programs), so each found page was "read 2
#   times" and refused. No other refusal fits all 55: rule A keeps each of the 55 on its heading, title and address
#   alone, and 26 are certificates, whose pages rule B's general-education test seldom refuses. The page filed is
#   now the one the answer names by its whole address, the page the lookup matched, and the account names each
#   unfiled page's reason (ncl_account, found_read), so the next capture confirms or refutes this.
NCL_FOUND_METHOD = "catalog_lookup"
# The floor for reading found pages. NCL_READ_FLOOR is the lookup's own floor (NCL_FLOOR, 0.8), set in S652 for the
# same matcher's self-test, taken here unchanged so no figure is fitted to the colleges it admits. A wrong answer is
# a program read from another program's page, so none is allowed. NCL_READ_MIN_TESTED: with no wrong answer in at
# least 30 tested and 80% found, 24 or more right answers stand behind the "none wrong".
NCL_READ_FLOOR = NCL_FLOOR
NCL_READ_MIN_TESTED = 30


# Sam, 2026-11-28 3:17 PM PT (r-no-hard-gates-confidence-bars-sam-2026-11-28), conversion 4: the found pages are
# filed at every college. The opt-in map ("read_found_pages" in kb/program_requirements_reconcile.json) and its
# readers are gone, and so is the gate (0.8 of at least 30 tested, none wrong; this morning's per-college zero-wrong
# gate, #3967): the capture measures the recall on its own pages as before, and the measurement goes on each found
# record's confidence bar (kb/_program_confidence_bar.py page_finder, right of tested less the confirmed oracle
# errors below; a sample under NCL_READ_MIN_TESTED is a discount). "clears" stays in the measurement as what the
# old floor would have said, read by nothing that files.


# Sam, 2026-11-28 11:24 AM PT: a CONFIRMED oracle error, where the finder picked the right page and the saved
# record was read from the wrong page, no longer counts against the college at this gate. Probable and
# unconfirmed cases still count. The file names each judged wrong (control number and college); ncl_found_recall
# still reports every raw mismatch, and ncl_gate_after_oracle_verdicts drops only the confirmed ones before
# "clears" is decided. Nothing else about the floor (0.8 of at least 30 tested, none remaining wrong) changes.
NCL_ORACLE_VERDICTS = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                   "found_pages_wrong_verdicts_2026-11-28.json")


def ncl_confirmed_oracle_errors(college: str | None = None) -> set[str]:
    """Control numbers whose wrong is a confirmed oracle error (Sam's Nov 28 ruling). college, when given,
    limits the set to that college's confirmed rows. A missing or unreadable file is an empty set: no wrong
    is dropped without a recorded verdict."""
    try:
        with open(NCL_ORACLE_VERDICTS, encoding="utf-8") as fh:
            rows = json.load(fh).get("verdicts") or []
    except (OSError, ValueError):
        return set()
    out = set()
    for row in rows:
        if not isinstance(row, dict):
            continue
        if row.get("verdict") != "oracle_error" or row.get("confidence") != "confirmed":
            continue
        if college is not None and row.get("college") != college:
            continue
        cn = str(row.get("control_number") or "")
        if cn:
            out.add(cn)
    return out


def ncl_gate_after_oracle_verdicts(found_read: dict, college: str | None = None) -> dict:
    """Apply Sam's Nov 28 ruling to a found_read measurement: drop confirmed oracle errors from the wrongs
    that the gate counts, leave probable and unconfirmed in, and recompute wrong and clears. Raw wrongs stay
    on the measurement as raw_wrongs / raw_wrong so a capture still reports what the lookup returned.
    Recall stays right / tested (confirmed oracle errors were never 'right')."""
    raw = list(found_read.get("wrongs") or [])
    confirmed = ncl_confirmed_oracle_errors(college)
    counted = [w for w in raw if str(w.get("control_number") or "") not in confirmed]
    dropped = [w for w in raw if str(w.get("control_number") or "") in confirmed]
    tested = found_read.get("tested") or 0
    right = found_read.get("right") or 0
    recall = found_read.get("recall")
    clears = bool(tested >= NCL_READ_MIN_TESTED and tested and right / tested >= NCL_READ_FLOOR and not counted)
    return {"wrongs": counted[:20], "wrong": len(counted), "raw_wrongs": raw[:20], "raw_wrong": len(raw),
            "oracle_errors_dropped": [w.get("control_number") for w in dropped],
            "clears": clears}


def ncl_found_recall(programs: list[dict], pages: list[dict], filed, college: str | None = None) -> dict:

    """The lookup's recall in the open setting, against answers already held (S750).

    SUBJECTS: every closed-list program whose filed record passes as the live table counts it (_passing_filed_rec)
    and was read from exactly one of `pages` (ncl_page; ncl_read_from). filed(control number) gives the record
    (ncl_filed_records).
    THE ORACLE is that page, and the rule under test never chose it: the closed-list search took the page on the
    share of the state's listed course codes it prints, and the extraction then placed every listed course on it,
    invented none and added to the printed total. The lookup reads a page's heading, title and address against the
    program's title and award (ncl_match) and no course code.
    THE OPEN SETTING: each subject is looked up as a program with no list, against every page, with no page claimed
    by any program (claimed is empty). With the other programs' pages claimed, the only page left to give a subject
    is its own, so a wrong answer cannot be counted (the S748 reader: "wrong 0" was structural). Here every page is
    a candidate, and a wrong answer is one that names another page than the oracle's.
    Returns tested, right, wrong, not_found, recall (right / tested), wrongs (each wrong answer), not_read (passing
    records whose page is not among the pages, untested) and clears: at least NCL_READ_MIN_TESTED tested, recall at
    least NCL_READ_FLOOR, and none wrong."""
    tested = right = not_found = not_read = 0
    wrongs = []
    for prog in programs:
        if not prog.get("closed_list"):
            continue
        rec = filed(prog["control_number"])
        if not _passing_filed_rec(rec):
            continue
        own = [pg for pg in pages if ncl_read_from(rec, pg)]
        if len(own) != 1:
            not_read += 1
            continue
        tested += 1
        ans = ncl_answer(dict(prog, closed_list=[]), pages, {}, programs)
        if ans["result"] != "found":
            not_found += 1
        elif page_stem(ans["page"]["url"]) in own[0]["keys"]:
            right += 1
        else:
            wrongs.append({"control_number": prog["control_number"], "title": prog.get("title"),
                           "award": prog.get("award"), "found": ans["page"]["url"], "read_from": rec.get("source_url")})
    recall = round(right / tested, 3) if tested else None
    out = {"tested": tested, "right": right, "wrong": len(wrongs), "not_found": not_found, "recall": recall,
           "wrongs": wrongs[:20], "not_read": not_read, "floor": NCL_READ_FLOOR, "min_tested": NCL_READ_MIN_TESTED}
    out.update(ncl_gate_after_oracle_verdicts(out, college))
    return out


def ncl_reads_found(college: str, recall: dict | None) -> bool:
    """Whether the capture files the college's found pages as sources: at every college, whatever the recall
    (conversion 4). The recall this capture measured (ncl_found_recall) rides on the bar, never on this answer."""
    return True


def ncl_found_page(answer: dict | None, pages: list[dict]) -> tuple[dict | None, str | None]:
    """(the page the answer names among the pages the capture read, None), or (None, why). The page is the one read at
    the answer's whole address, the page the lookup matched. A catalog that serves one page under two addresses
    (Skyline's accounting-as.php and accounting-as.xml, one page_stem) has both among its pages, and only the one the
    lookup matched is filed. The same address read more than once is one page only where every read gave one text."""
    url = ((answer or {}).get("page") or {}).get("url")
    mine = [pg for pg in pages if url and pg.get("url") == url]
    if not mine:
        return None, "the found page was read 0 times among the capture's pages"
    bodies = {(pg.get("got") or {}).get("body") or pg.get("body") or "" for pg in mine}
    if len(bodies) != 1:
        return None, "the found page was read %d times among the capture's pages, with different text" % len(mine)
    return mine[0], None


def ncl_found_source(college: str, program: dict, reg: dict, answer: dict | None,
                     pages: list[dict]) -> tuple[dict | None, str | None]:
    """(the source record for a no-closed-list program whose page the lookup found, None), or (None, why it stays
    unfiled). pages: the pages the capture read. Nothing is filed for a program that has a closed list, for an
    answer other than found, for a page the capture did not read at the answer's address (ncl_found_page), or for a
    page rules B, C and A refuse."""
    if program.get("closed_list"):
        return None, "the program has a closed list: the closed-list search reads it"
    if (answer or {}).get("result") != "found":
        return None, "the lookup found no page"
    pg, why = ncl_found_page(answer, pages)
    if pg is None:
        return None, why
    got = pg.get("got") or {}
    body = got.get("body") or pg.get("body") or ""
    # The lookup's answer is the proof the page is the program's (one program page alone names the whole title with
    # a matching award), so rule B may type a curriQunet entry without its own Courses tab (RC.LOOKUP_FOUND, S786n).
    kept, why = RC.site_page(pg, dict(program, **{RC.LOOKUP_FOUND: True}), body, {}, "innerText")
    if kept is None:
        return None, why
    text, found, field = kept
    if not (text or "").strip():
        return None, "the found page gave no text"
    award_hit, title = label_score(pg, program)
    rec = source_record(college, program, reg,
                        {"url": pg["url"], "got": got, "field": field, "text": text, "found": found, "coverage": 0.0,
                         "label": {"award": award_hit, "title": title}}, NCL_FOUND_METHOD)
    rec["source"]["no_closed_list"] = True
    rec["catalog_lookup"] = answer
    return rec, None


def ncl_filed(college: str, rec: dict, program: dict, reg: dict, answer: dict, pages: list[dict], on: bool) -> dict:
    """What capture() files for a looked-up program: its no_closed_list record with the lookup's answer, as before
    S748; or, where on (every college since conversion 4) and the answer is found, the found page as its source
    (ncl_found_source), or the same record with why the page stays unfiled."""
    rec["catalog_lookup"] = answer
    if not on or answer.get("result") != "found":
        return rec
    src, why = ncl_found_source(college, program, reg, answer, pages)
    if src is not None:
        return src
    rec["catalog_lookup"] = dict(answer, unfiled=why)
    return rec


def ncl_file_found(college: str, recs: list[dict], programs: list[dict], pages: list[dict], answers: dict[str, dict],
                   reg: dict, filed, write=None) -> dict | None:
    """capture()'s step after the lookup: each looked-up program's record in recs is replaced by what ncl_filed()
    files for it, and written (write(rec)). At every college (conversion 4, r-no-hard-gates-confidence-bars-sam-
    2026-11-28) the recall is measured here (ncl_found_recall on the pages this capture read, against the passing
    records filed for the college, filed(control number)) and every found page the reader's page checks keep becomes
    a source; the measurement's page_finder score (kb/_program_confidence_bar.py) goes on each found record's bar.
    Returns the measurement with reads (true) and bar."""
    import _program_confidence_bar as B
    found_read = ncl_found_recall(programs, ncl_pages(pages, college, reg.get("catalog_year")), filed, college)
    found_read["reads"] = ncl_reads_found(college, found_read)
    found_read["bar"] = B.page_finder_factor(found_read)
    print("found pages: the lookup finds %d of %d held answers on these pages (wrong %d, not found %d); the found "
          "pages are filed as sources at a page-finder score of %d (the old floor, %.0f%% of at least %d and none "
          "wrong, would have %s)"
          % (found_read["right"], found_read["tested"], found_read["wrong"], found_read["not_found"], found_read["bar"],
             NCL_READ_FLOOR * 100, NCL_READ_MIN_TESTED, "cleared" if found_read["clears"] else "held them"),
          flush=True)
    on = True
    by_cn = {p["control_number"]: p for p in programs}
    for i, rec in enumerate(recs):
        ans = answers.get(rec["control_number"])
        if ans is not None and rec["method"] == "no_closed_list":
            recs[i] = rec = ncl_filed(college, rec, by_cn[rec["control_number"]], reg, ans, pages, on)
            if write is not None:
                write(rec)
            print("%-6s catalog_lookup %-12s %s%s" % (
                rec["control_number"], ans["result"],
                (ans.get("page") or {}).get("url") or ans.get("basis") or ans.get("why") or "",
                " (unfiled: %s)" % rec["catalog_lookup"]["unfiled"] if (rec.get("catalog_lookup") or {}).get("unfiled")
                else " (filed as its source)" if rec["method"] == NCL_FOUND_METHOD else ""), flush=True)
    return found_read


REFUSED = "refused"                 # a gated PDF block refused (decision 16): filed as no read page
NO_READ = ("not_found", REFUSED)    # the methods that carry no page (the extraction keeps a gated one's record)


def source_record(college: str, program: dict, reg: dict, best: dict | None, method: str) -> dict:
    """The pilot's source shape, so its extraction, scorer and filer read a
    full college's sources unchanged."""
    rec = {"college": college, "control_number": program["control_number"], "shape": program["shape"],
           "title": program["title"], "award": program["award"], "status": program["status"],
           "catalog_url": reg.get("catalog_url"), "catalog_year": reg.get("catalog_year"),
           "platform": reg.get("catalog_platform"), "format": reg.get("catalog_format"),
           "closed_list": program["closed_list"], "load_id": program["load_id"]}
    if not best:
        rec.update(method=method, source=None, coverage=0.0, codes_found=[], text="")
        return rec
    got = best.get("got") or {}
    # A college that opted into reading tabs beside prose (tabs_with_prose) keeps the appended panels where the cap
    # would cut them (P.window_keeps_tabs, S741: Ventura 35654 and 37415); every other college's window is as before.
    window = P.window_keeps_tabs if program.get("tabs_with_prose") and best.get("field") == "innerText+tabs" \
        else P.text_window
    split = best.get("sibling_section")
    if split:
        # A sister's page read by its own section (sibling_sections(), S803n): the window opens at the section's
        # heading, and the page's outcome tabs and CourseLeaf lists, which may be a sister's, are not read.
        window = functools.partial(P.text_window, from_start=True)
    rec.update(method=method,
               source={"url": best["url"], "title": got.get("title"), "h1": got.get("h1"),
                       "text_from": best.get("field"), "label": best.get("label")},
               coverage=round(best["coverage"], 3),
               codes_found=sorted(best["found"]),
               text=P.with_outcome_tabs(window(best.get("text") or "", best["found"]),
                                        None if split else got.get("outcomeTabs")),
               courseleaf_lists=P.courseleaf_lists(got, program["closed_list"])
               if reg.get("catalog_platform") == "courseleaf" and not split else [])
    if split:
        rec["source"]["sibling_section"] = split
        rec["sibling_section_split"] = True   # the batch's bare flag; its 0-100 confidence rides in sibling_section
    if got.get("course_units"):
        rec["course_units"] = got["course_units"]
    if got.get("course_hours"):
        rec["course_hours"] = got["course_hours"]
    return rec


def shard_of(items: list, shard: int, shards: int) -> list:
    """Every shards-th item from the shard-th: the shards share the work evenly
    and every item lands in exactly one."""
    return [x for i, x in enumerate(items) if i % shards == shard]


def slug_of(college: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", college.lower().replace(" college", "")).strip("_")


# ── the passes ─────────────────────────────────────────────────────────────
def host_registry_urls(start: str) -> list[str]:
    """Every registry catalog address on this college's catalog host."""
    host = urllib.parse.urlparse(start).netloc.lower()
    rows = P._get("program_source_registry?select=catalog_url&catalog_url=like.*%s*" % urllib.parse.quote(host))
    return [r.get("catalog_url") for r in rows if r.get("catalog_url")]


def read_sitemap(reader, start: str) -> dict:
    """The catalog's sitemap.xml, robots first and the census's delay before
    each request; a sitemap index is followed one level. A WAF's challenge in place of
    a sitemap (S683) is recorded as challenged, never parsed as a sitemap listing nothing."""
    from _program_source_census import ROBOTS_CHALLENGED, challenge_header, robots_allows, site_root
    root = site_root(start)
    out = {"url": root + "sitemap.xml", "pages": [], "nested": [], "status": None}
    todo, done = [out["url"]], set()
    while todo and len(done) < 12:
        url = todo.pop(0)
        if url in done:
            continue
        done.add(url)
        if reader._robots_for(url) == ROBOTS_CHALLENGED:
            # Its robots.txt answered a WAF challenge: the rules are unknown, and nothing more is asked (S683).
            out.setdefault("challenged", []).append("%s: robots.txt answered a challenge" % url)
            break
        if not robots_allows(reader._robots_for(url), url):
            out.setdefault("refused", []).append(url)
            continue
        time.sleep(reader.delay)
        reader.loads += 1
        try:
            resp = reader.request.get(url, timeout=60000)
            if url == out["url"]:
                out["status"] = resp.status
            waf = challenge_header(getattr(resp, "headers", None))
            if waf:
                out.setdefault("challenged", []).append("%s: HTTP %s, %s" % (url, resp.status, waf))
                break   # no nested sitemap is asked after the first challenge
            if not resp.ok:
                # A missing sitemap (404, 410) is the host's answer; any other status lost its pages
                # (pages_account()).
                if resp.status not in GONE:
                    out.setdefault("failed", []).append("%s: HTTP %s" % (url, resp.status))
                continue
            pages, nested = sitemap_urls(resp.text())
            out["pages"].extend(pages)
            out["nested"].extend(nested)
            todo.extend(nested)
        except Exception as exc:
            out.setdefault("errors", []).append("%s: %s" % (url, str(exc).splitlines()[0][:160]))
    return out


def child_base(page_url: str, platform: str | None) -> str:
    """The address a page's children sit beneath. SmartCatalog writes a page's
    address without a closing slash and its children beneath it: Crafton Hills'
    credit-programs, then credit-programs/accounting-acct, then
    accounting-acct/accounting-associate-of-arts-degree (page reads 39090262960
    and 39090533458, S411), and it has no sitemap. child_pages() reads beneath an
    address that ends in a slash, as CourseLeaf writes it."""
    if platform == "smartcatalog" and page_url and not urllib.parse.urlparse(page_url).path.endswith("/"):
        return page_url.split("#")[0].split("?")[0] + "/"
    return page_url


def index_links(reader, start: str, cache: dict, failed: list | None = None) -> list[str]:
    """Without a sitemap: the catalog's front page, and each program index it
    links (the pilot's hub words), read once; every same-site link they hold.
    Each index that did not answer goes on failed (pages_account())."""
    front = P.load(reader, start, cache, False)
    if failed is not None and load_failed(front):
        failed.append(start)
    hubs = [ln.get("href") for ln in front.get("links") or []
            if P.HUB_WORDS.search(ln.get("text") or "") and not P.NOT_HUB.search(ln.get("text") or "")
            and P.same_site(ln.get("href") or "", start)][:6]
    urls = [ln.get("href") for ln in front.get("links") or []]
    for h in hubs:
        if front.get("access") == "challenge":
            break   # a bot check stops the listing at the first one (S683); the capture records where
        got = P.load(reader, h, cache, False)
        if failed is not None and load_failed(got):
            failed.append(h)
        if got.get("access") == "challenge":
            break
        urls.extend(ln.get("href") for ln in got.get("links") or [])
    return [u for u in urls if u]


# ── curriQunet: the catalog's own JSON ─────────────────────────────────────
# A curriQunet catalog draws every view from JSON its scripts fetch from its own
# host, and its menus carry no links (S357, runs 38075620248 and 38076194967 at
# Riverside City). _getNavigation?id=<catalog>&parentId=<node> lists the nodes a
# list holds; _getPage?catalogId=<catalog>&id=<node> returns one node's page,
# whose body carries the lists it shows and, on a program's page, curriculum
# blocks holding each award's requirements as HTML. Riverside City's Degrees and
# Certificates section (5852) shows a tab list (6313) whose Index (6117) shows a
# link list (6323) of 229 program entries, each titled with its awards and local
# codes: "Acting - Associate of Arts Degree and Certificate of Achievement -
# AA1050/AA1050C/CE1050". So the read is one navigation call per list and one
# page call per program, with no rendering and no PDF export.
#
# Chaffey (S369; reads 38202133197 and 38202752228) files the same way with three
# differences. Degrees and Certificates (19210) shows a tab list of an index and
# six schools. A program entry is titled "Business Administration 2.0 for
# Transfer - AS-T Degree", with no local codes, so the award words had to take
# "degree" and AS-T, and A.S. before a space (a dot then a space is no word
# boundary). And the entry holds a child, "Requirements" (19916), whose page
# carries the curriculum; the entry's own page carries only its title. So an
# entry may have children: the read takes each visible child's page as part of
# the entry's page, and a child that is itself a program becomes an entry. The
# first capture (run 38197183697) spent its 80 calls walking every program as a
# section and the Student Classifications and Programs section, and found none.
CQ_CATALOG_ID = re.compile(r"/catalog/(?:_getnavigation\?id=|_getactivecatalogbyid/|_getpage\?catalogid=)(\d+)", re.I)
CQ_SECTION = re.compile(r"degree|certificate|program|major|award", re.I)
CQ_SECTION_FIRST = re.compile(r"degree|certificate", re.I)
# Allan Hancock ends its noncredit titles "- Cert of Completion" and "- Cert of Competency" (S811, COBIx's Dec 14
# read: its walk kept 16 of the 36 noncredit entries), so "Cert of" before an award kind is an award word too.
CQ_AWARD = re.compile(r"\b(?:associate|certificate|degree|bachelor|noncredit|non-credit)\b"
                      r"|\bcert\.?\s+of\s+(?:completion|competency|achievement|accomplishment|proficiency|specialization)\b"
                      r"|\b(?:a\.\s?[as]\.|a[as]-t)(?!\w)", re.I)
# Navigation and section pages, before any program page. Santa Ana nests its programs under
# department pages (Instructional Programs > department > entry): its walk stopped at 400 calls
# with 27 of its 359 listed programs reached (run 38669940195, S394), where Fresno City listed
# 301 in 172 calls. At 1,200 it finished (837 calls, run 38674963853) and still found 27: its
# titles put the award after a colon, which cq_is_program now reads (S395). The cap bounds a
# walk gone wrong; each call still waits the census delay.
CQ_MAX_CALLS = 1200
CQ_MAX_CHILDREN = 4       # an entry's own child pages read (Chaffey's Requirements)
CQ_MAX_DEPTH = 4
CQ_BREAK = re.compile(r"<\s*(?:br|/p|/div|/tr|/li|/h[1-6]|/table)\b[^>]*>", re.I)


# Berkeley City and Butte (S399; read 38935112500, 38935116675, page read 38942920358):
# a start page's scripts first ask _getNavigation?id=0, an empty placeholder, and name
# the catalog (10327, 14) only in later calls. Id 0 is never a catalog.
def cq_catalog_id(urls: list[str]) -> int | None:
    """The catalog id the catalog's own scripts asked for while its start page loaded."""
    for u in urls:
        m = CQ_CATALOG_ID.search(u or "")
        if m and int(m.group(1)):
            return int(m.group(1))
    return None


# San Diego City (S369; reads 38203841691 and 38204183571): the registry's start
# page, a district alias view (catalog/alias/city26-27/iq/15489), draws an empty
# "Active Catalogs" shell in a headless browser and fetches nothing, so no
# catalog id is heard. The host's own list names it: _getCatalogs gives
# "City 2026-2027" 69, "Mesa 2026-2027" 70, "Miramar 2026-2027" 71. The catalog
# whose title's words all appear in the college's name, in the registry's year,
# is the one read.
CQ_YEAR = re.compile(r"\b(?:19|20)\d\d\s*[-/]\s*(?:(?:19|20)?\d\d)\b")
# Gavilan (S399, page read 38942920358): its alias start page lists the active
# catalogs and fetches nothing, and _getCatalogs titles the year's catalog "Gavilan
# College Catalog 2026-2027" beside two addenda. "Catalog" names the thing listed, not
# a college, so it is not one of the words a title must share with the college's name.
CQ_TITLE_GENERIC = {"catalog"}


def cq_catalog_from_list(catalogs, college: str, year: str | None) -> int | None:
    """The id of the one catalog in a host's _getCatalogs list that names this
    college (every word of its title, the year and the word "catalog" aside, is a
    word of the college's name) and, where the title carries a year, the
    registry's year. None when no catalog or more than one does."""
    words = set(re.findall(r"[a-z]+", (college or "").lower()))
    want = re.sub(r"\D", "", year or "")
    hits = []
    for c in catalogs if isinstance(catalogs, list) else []:
        title = c.get("Title") or ""
        y = CQ_YEAR.search(title)
        named = set(re.findall(r"[a-z]+", CQ_YEAR.sub(" ", title).lower())) - CQ_TITLE_GENERIC
        if not named or not named <= words or c.get("IsDeleted"):
            continue
        if y and want and re.sub(r"\D", "", y.group(0)) not in (want, want[:4] + want[-2:]):
            continue
        hits.append(c.get("Id"))
    return int(hits[0]) if len(hits) == 1 and hits[0] is not None else None


def cq_base(start: str) -> tuple[str, str]:
    """(the host root, the view prefix a node's aliaspath follows): Riverside City's
    https://rccd.curriqunet.com/catalog/alias/rcc-catalog/iq/5842/6111 gives
    https://rccd.curriqunet.com and .../catalog/alias/rcc-catalog/iq/."""
    u = urllib.parse.urlparse(start)
    root = "%s://%s" % (u.scheme or "https", u.netloc)
    path = u.path or "/"
    i = path.lower().find("/iq/")
    prefix = root + (path[:i] if i >= 0 else "/catalog") + "/iq/"
    return root, prefix


def cq_text(html_text: str) -> str:
    """A block's HTML as the lines a reader sees: a break at each paragraph, row,
    item and heading, tags dropped, entities read, blank lines removed."""
    import html as _html
    t = CQ_BREAK.sub("\n", html_text or "")
    t = re.sub(r"<[^>]+>", " ", t)
    t = _html.unescape(t).replace("\xa0", " ")
    lines = (re.sub(r"[ \t\r\f\v]+", " ", ln).strip() for ln in t.split("\n"))
    return "\n".join(ln for ln in lines if ln)


# Norco (S741; college-page-reads 45835049303 and 45840110369): a curriculum block's rows nest. A row that opens a
# group ("Select one of the following:", "Choose one course"; data-is-group-with-condition="true") holds its
# members in a child wrapper (data-child-type="block-entry-children"), and a row that follows the group sits
# beside the group's row, outside the wrapper. cq_text drops the tags, so the text never said where a group ends.
# Drafting Technology prints "Units: 14.00-15.00" over four groups that add to 11-12 and DFT-62, a required course
# of its own after the last group; read flat, DFT-62 was one more choice, and eleven Norco records add up short of
# their printed figure by the units of such a row (tests/program_piles_s740_norco_test.py). Where a row that opens
# no group follows a group, the text now says so on a line of its own. A group followed by another group, by the
# list's end or by nothing reads as before, so a page with no such row keeps its text to the character.
# Only a row of the list itself gets the line. A row inside another group's child wrapper gets none (S741 review):
# in Drafting Technology's Elective Courses (printed 6.00) CON-60 follows "Only one of the following may be used"
# inside "Select an additional 6-8 units from the following elective courses", and a line there read as the end of
# the outer group, so the list added to 12. The line says what it means, since the reading model sees the text alone.
CQ_DIV =re.compile(r"<(/?)div\b((?:[^>\"']|\"[^\"]*\"|'[^']*')*)>", re.I)
CQ_ROW = re.compile(r"\bdata-row-id\s*=", re.I)
CQ_GROUP_ROW = re.compile(r"\bdata-is-group-with-condition\s*=\s*[\"']true[\"']", re.I)
CQ_GROUP_KIDS = re.compile(r"\bdata-child-type\s*=\s*[\"']block-entry-children[\"']", re.I)
CQ_GROUP_END = "(the group above ends here: the rows below are not among its choices)"


def cq_rows(html_text: str) -> list[dict] | None:
    """A curriculum block's rows in order, as its div tags nest them: {"at" (the row's offset), "depth", "group"
    (the row opens a group with a condition), "members" (rows inside its child wrapper, a group's own count),
    "after_group" (the row follows a group's row at its depth, with no row between), "inside" (how many groups'
    child wrappers hold the row; 0 for a row of the list itself)}. None when the block's div tags do not balance, so
    nothing is read from a nesting that cannot be trusted."""
    stack: list[dict] = []      # each open div: {"kind": "group" | "kids" | "", "row": its row or None, "n": rows}
    rows: list[dict] = []
    pending: int | None = None  # the depth a closed group's next sibling row would open at
    for m in CQ_DIV.finditer(html_text or ""):
        attrs = m.group(2)
        if m.group(1):
            if not stack:
                return None
            top = stack.pop()
            depth = len(stack)
            if pending is not None and depth < pending:
                pending = None                      # the list closed: the group was its last row
            if top["kind"] == "kids" and top["n"]:
                owner = next((e for e in reversed(stack) if e["kind"] == "group"), None)
                if owner is not None:
                    owner["n"] += top["n"]
            if top["kind"] == "group":
                top["row"]["members"] = top["n"]
                if top["n"]:
                    pending = depth
            continue
        if attrs.rstrip().endswith("/"):
            continue
        depth = len(stack)
        row = None
        if CQ_ROW.search(attrs):
            group = bool(CQ_GROUP_ROW.search(attrs))
            row = {"at": m.start(), "depth": depth, "group": group, "members": 0,
                   "after_group": pending is not None and depth == pending,
                   "inside": sum(1 for e in stack if e["kind"] == "group")}
            rows.append(row)
            if row["after_group"]:
                pending = None
            kids = next((e for e in reversed(stack) if e["kind"] in ("kids", "group")), None)
            if kids is not None and kids["kind"] == "kids":
                kids["n"] += 1
        kind = "group" if row and row["group"] else "kids" if CQ_GROUP_KIDS.search(attrs) else ""
        stack.append({"kind": kind, "row": row, "n": 0})
    return None if stack else rows


def cq_group_ends(html_text: str) -> str:
    """The block's HTML with a line, CQ_GROUP_END, before each row of a list that follows a group and opens none
    itself; a row inside another group gets none. A block whose div tags do not balance, or that holds no such
    row, comes back unchanged."""
    rows = cq_rows(html_text)
    at = [r["at"] for r in rows or [] if r["after_group"] and not r["group"] and not r["inside"]]
    for i in reversed(at):
        html_text = html_text[:i] + "<div>%s</div>" % CQ_GROUP_END + html_text[i:]
    return html_text


# RCCD's seven Liberal Arts emphasis degrees name each subject once and then
# its course numbers alone: "Mathematics (MATH): C2210, C2210H, 5, 9" and
# "Biology (BIO) 1, 1H, 4". Read as printed, the page names no listed course
# but the first of each line, so no emphasis found a page at any of the three
# colleges (21 programs, S358's reads; the Math and Science page, run
# 38092480434). Each number is read with its subject: "MATH C2210, MATH 5".
# A number followed by "units" or "hours" is a quantity, never a course. A
# number may lead with a letter: Kinesiology's activity courses are A03, V01,
# A31A and Dance's D10, so a list read only after a C stopped at the first of
# them, and Kinesiology, Health and Wellness still found no page (S359).
CQ_NUM = r"[A-Z]?\d{1,4}(?:\.\d{1,2})?[A-Z]{0,3}\d{0,2}\b"
CQ_SEP = r"(?:[ \t]*,[ \t]*(?:and[ \t]+|or[ \t]+)?|[ \t]+(?:and|or)[ \t]+)"
CQ_SUBJECT_LIST = re.compile(r"\(([A-Z][A-Z&]{1,7})\)([ \t]*:?[ \t]*)(%s(?:%s%s)*)(?![ \t]*(?i:units?|hours?|credits?)\b)"
                             % (CQ_NUM, CQ_SEP, CQ_NUM))


def cq_subject_lists(text: str) -> str:
    """Each bare course number after a subject's code in parentheses, read with
    that code. A line that already writes "CIS 5" is left as it stands."""
    def one(m):
        listed = re.sub(CQ_NUM, lambda n: "%s %s" % (m.group(1), n.group(0)), m.group(3))
        return "(%s)%s%s" % (m.group(1), m.group(2), listed)
    return CQ_SUBJECT_LIST.sub(one, text or "")


def cq_page_text(page: dict) -> tuple[str, str]:
    """(the node's title, its page's text): the title, then every block in order."""
    node = (page or {}).get("page") or {}
    title = (node.get("text") or "").strip()
    parts = [title]
    for b in (page or {}).get("body") or []:
        head = (b.get("catalogblockheader") or "").strip()
        body = cq_subject_lists(cq_text(cq_group_ends(b.get("text") or "")))
        if head and head not in parts:
            parts.append(head)
        if body:
            parts.append(body)
    return title, "\n".join(p for p in parts if p)


def cq_lists(page: dict) -> list[dict]:
    """The lists a node's page shows (a tab list, a link list)."""
    return [nl for b in (page or {}).get("body") or [] for nl in (b.get("navlist") or [])]


def cq_is_program(nav: dict) -> bool:
    """A program entry: its title names an award after a dash, as the index
    writes them, or after its last colon, as Santa Ana writes them ("Accounting:
    A.S. Degree" under the Accounting department; page read 38749570529, S395).
    "Degrees and Certificates Explained" names no award and has no dash, nor does
    the index; "Degrees and Certificates: Explained" names none after its colon.
    Riverside City's entries are leaves; Chaffey's each hold a Requirements
    child, which cq_pages reads as part of the entry."""
    text = nav.get("text") or ""
    if " - " in text and CQ_AWARD.search(text):
        return True
    if cq_name_award(text)[1]:
        return True
    head, colon, tail = text.rpartition(": ")
    return bool(colon and head.strip() and CQ_AWARD.search(tail))


# Butte (S401, page reads 38977301962 and 38977912351) titles one program two
# ways, once in each of its program sections: "AS Degree in Automotive
# Technology" under Programs by Subject, "Automotive Technology (AS Degree)" under
# Programs by Communities of Interest. Neither has a dash or a colon, so its walk
# read 542 nodes and took 18 entries (those that happened to carry one) for 168
# programs. The award leads before " in ", or closes the title in parentheses.
# The award words are singular: "Degrees and Certificates in Business" is a list.
CQ_AWARD_LEAD = re.compile(
    r"^((?:[A-Z]{2}(?:-T)?|A\.[AS]\.(?:-T)?|associate(?: of \w+)?|noncredit)?\s*"
    r"(?:degree|certificate)(?: of \w+)?(?: for transfer)?)\s+in\s+(\S.*)$", re.I)
CQ_AWARD_PAREN = re.compile(r"^(\S.*?)\s*\(([^()]*\b(?:degree|certificate)\b[^()]*)\)\s*$", re.I)
# Las Positas (S401, page read 38982439886) puts the award after the name's last
# comma: "Liberal Arts & Sciences: Mathematics and Science, Associate of Arts (AA)".
# Only the 20 whose names also carry a colon were taken (20 of 201 found, run
# 38979338956). A name holds commas too ("Film, Television & Electronic Media"),
# so the words after the last comma must open with an award.
CQ_AWARD_COMMA = re.compile(
    r"^(\S.*),\s+((?:associate|certificate|noncredit|bachelor)\b.*|(?-i:(?:A\.[AS]\.|A[AS])(?:-T)?)(?:\s.*)?)$", re.I)


def cq_name_award(text: str) -> tuple[str, str | None]:
    """(the program's name, its award) from a title that leads with its award
    before " in ", closes with it in parentheses, or names it after its last
    comma; else (the title, None)."""
    text = (text or "").strip()
    m = CQ_AWARD_LEAD.match(text)
    if m:
        return m.group(2).strip(), m.group(1).strip()
    m = CQ_AWARD_PAREN.match(text)
    if m:
        return m.group(1).strip(), m.group(2).strip()
    m = CQ_AWARD_COMMA.match(text)
    if m:
        return m.group(1).strip(), m.group(2).strip()
    return text, None


def cq_hidden(nav: dict) -> bool:
    """A node the catalog keeps out of its web view (Chaffey's blank sibling of
    each Requirements node), or one with no title."""
    if not (nav.get("text") or "").strip():
        return True
    try:
        cfg = json.loads(nav.get("config") or "{}")
    except (TypeError, ValueError):
        return False
    return bool(((cfg or {}).get("nodeConfig") or {}).get("excludeFromWebView"))


def cq_index(get, catalog: int, root: str) -> tuple[list[dict], dict]:
    """Every program entry under the catalog's degree and certificate sections,
    by id, in the order found; and the account of the walk. `get(url)` returns
    the JSON at url, or None."""
    top = get("%s/Catalog/_getNavigation?id=%d&navigationtypeId=1" % (root, catalog)) or {}
    sections = [n for n in top.get("navs") or [] if CQ_SECTION.search(n.get("text") or "")]
    # Degrees and certificates first: Chaffey's Student Classifications and
    # Programs section comes before it and holds no program.
    sections.sort(key=lambda n: not CQ_SECTION_FIRST.search(n.get("text") or ""))
    entries: dict[int, dict] = {}
    seen: set = set()
    calls = 1
    queue = [(n, 0) for n in sections]
    while queue and calls < CQ_MAX_CALLS:
        node, depth = queue.pop(0)
        if node.get("id") in seen:
            continue
        seen.add(node.get("id"))
        page = get("%s/Catalog/_getPage?catalogId=%d&id=%s" % (root, catalog, node.get("id")))
        calls += 1
        for nl in cq_lists(page):
            if calls >= CQ_MAX_CALLS:
                break
            kids = get("%s/Catalog/_getNavigation?id=%d&parentId=%s" % (root, catalog, nl.get("id"))) or {}
            calls += 1
            for k in kids.get("navs") or []:
                if cq_is_program(k):
                    entries.setdefault(k.get("id"), k)
                elif k.get("haschildbodynavs") and depth + 1 < CQ_MAX_DEPTH:
                    queue.append((k, depth + 1))
    account = {"catalog": catalog, "sections": [n.get("text") for n in sections],
               "nodes_read": len(seen), "calls": calls, "entries": len(entries),
               "stopped_at_cap": calls >= CQ_MAX_CALLS}
    return list(entries.values()), account


# A curriQunet catalog can list one program under two index entries: Norco's
# Kinesiology, Health & Wellness A.A. is 5545 ("... - (AOE) NAA498/C") and 5552
# ("... (AOE) - NAA498/C"). Read as two pages, the A.A. took one and the
# Kinesiology A.A.-T took the other, an emphasis page with none of its
# requirements (S359, run 38095619629). Entries naming the same local award
# codes are one page when programs compete for it (assign() groups claims by
# it), so the program whose award the page names keeps it.
CQ_LOCAL_CODE = re.compile(r"\b[A-Z]{1,4}\d{2,5}[A-Z]?(?:/[A-Z0-9]{1,8})*\b")


def cq_group(title: str, url: str) -> str:
    """The local award codes an index title ends with, or the page's own address."""
    tail = (title or "").rsplit(" - ", 1)[-1]
    codes = sorted(set(CQ_LOCAL_CODE.findall(tail)))
    return "codes:" + "+".join(codes) if codes else url


def cq_title_key(nav: dict) -> str:
    """An entry's title as one key: case, spacing and dashes folded, and Butte's
    two forms of one program ("AS Degree in X", "X (AS Degree)") one key."""
    name, award = cq_name_award(nav.get("text") or "")
    text = "%s (%s)" % (name, award) if award else name
    return "title:" + re.sub(r"[\s\u2013\u2014-]+", " ", text.lower()).strip()


def cq_identity(nav: dict) -> tuple[str, str]:
    """An entry's identity: its title key and its award. The title key keeps
    every word of the title but case, spacing and dashes, so a pattern or kind
    the title names ("(CalGETC)", "(IGETC)", "(CSU GE)", "Noncredit") keeps two
    programs apart; the award is the local award codes the title ends with, else
    the award its words name, else none."""
    text = nav.get("text") or ""
    codes = cq_group(text, "")
    award = codes or (cq_name_award(text)[1] or "").lower()
    return cq_title_key(nav), award


def cq_twin(kept: dict, other: dict) -> None:
    """Record on the kept entry the id of a twin listing it stands for."""
    oid = other.get("id")
    if oid is not None and oid != kept.get("id") and oid not in kept.setdefault("twin_ids", []):
        kept["twin_ids"].append(oid)


def cq_distinct(entries: list[dict]) -> tuple[list[dict], int]:
    """Each program entry once. Chaffey lists every program in its index and
    again under its school, under two ids with one title and award (401 entries
    for 202 programs, 1,226 loads in run 38203335820): the two are a twin
    listing, the first is read, and the other's id is kept on it as `twin_ids`.
    The entries returned are copies; the list passed in is left as it was."""
    out, kept = [], {}
    for e in entries:
        k = cq_identity(e)
        if k in kept:
            cq_twin(kept[k], e)
            continue
        kept[k] = dict(e, twin_ids=[]) if "twin_ids" not in e else dict(e, twin_ids=list(e["twin_ids"]))
        out.append(kept[k])
    for e in out:
        if not e["twin_ids"]:
            del e["twin_ids"]
    return out, len(entries) - len(out)


# San Diego Mesa's special-admission programs (S374, reads 38320823942 and
# 38321027873) show six tabs: Summary, Accreditation, Directed Clinical Practice
# Requirement, Admission Criteria, Requirements, Courses. Read in order under the
# cap of four, the Requirements tab was never read and nine programs (Radiologic
# Technology, Dental Assisting and the rest) scored no course at all. A tab titled
# Requirements is read first.
CQ_REQ_TAB = re.compile(r"^\s*(?:program\s+)?requirements\s*$", re.I)


def cq_children(get, catalog: int, root: str, page: dict) -> tuple[list[dict], list[dict]]:
    """(the entry's own child pages, the program entries among its children):
    the visible nodes the entry's page lists, read once each, up to
    CQ_MAX_CHILDREN, a Requirements tab first. `get(url)` returns the JSON at
    url, or None."""
    own, more = [], []
    for nl in cq_lists(page):
        kids = get("%s/Catalog/_getNavigation?id=%d&parentId=%s" % (root, catalog, nl.get("id"))) or {}
        visible = []
        for k in kids.get("navs") or []:
            if cq_is_program(k):
                more.append(k)
            elif not cq_hidden(k):
                visible.append(k)
        visible.sort(key=lambda k: not CQ_REQ_TAB.match(k.get("text") or ""))
        for k in visible:
            if len(own) >= CQ_MAX_CHILDREN:
                break
            child = get("%s/Catalog/_getPage?catalogId=%d&id=%s" % (root, catalog, k.get("id")))
            if child:
                own.append(child)
    return own, more


def cq_page(entry: dict, page: dict | None, prefix: str, children: list | None = None) -> dict | None:
    """One program entry's page in the shape assign() reads, its own child
    pages (Chaffey's Requirements) read after it."""
    if not page:
        return None
    title, text = cq_page_text(page)
    # The entry's text page by page (RC.OWN_PARTS, S741): rule B types an entry without a child page that is course
    # descriptions on its own (San Diego City's Courses tab), where the other pages print every listed course.
    parts = [{"title": title, "text": text, "child": False}]
    for child in children or []:
        child_title, child_text = cq_page_text(child)
        parts.append({"title": child_title, "text": child_text, "child": True})
        text = "\n".join(t for t in (text, child_text) if t)
    title = title or (entry.get("text") or "")
    url = prefix + (entry.get("aliaspath") or str(entry.get("id")))
    got = {"final_url": url, "title": title, "h1": title, "body": text, "content": text,
           "status": 200, "access": "ok", "links": []}
    if len(parts) > 1:
        got[RC.OWN_PARTS] = parts
    out = {"url": url, "title": title, "h1": title, "body": text, "content": text, "got": got,
           "codes": page_codes(text), "node": entry.get("id"), "group": cq_group(entry.get("text") or title, url)}
    if entry.get("twin_ids"):
        out["twin_ids"] = list(entry["twin_ids"])
    return out


# A dropped connection loses a whole branch of the walk: Las Positas's two
# ECONNRESETs mid-walk left 20 of 201 programs found (run 38935144431, S399), and
# Butte's three left nodes unread (run 38948140330). A reset is the host's
# moment, not its answer, so the call is made again after a longer wait, at
# most CQ_RETRIES times; an HTTP status or any other error is final.
CQ_RETRIES = 2
CQ_RETRY_WAIT = 4          # the census delay, times this, before a retry
CQ_DROPPED = re.compile(r"ECONNRESET|socket hang up|ECONNABORTED|EPIPE", re.I)


def cq_json(reader, url: str, errors: list) -> dict | None:
    """One JSON call through the census's rules: robots first, the delay, one
    load; a dropped connection is tried again, slower."""
    from _program_source_census import robots_allows
    if not robots_allows(reader._robots_for(url), url):
        errors.append("%s: robots disallows" % url)
        return None
    for attempt in range(CQ_RETRIES + 1):
        time.sleep(reader.delay * (CQ_RETRY_WAIT if attempt else 1))
        reader.loads += 1
        try:
            resp = reader.request.get(url, timeout=60000)
            if not resp.ok:
                errors.append("%s: HTTP %s" % (url, resp.status))
                return None
            return resp.json()
        except Exception as exc:
            msg = str(exc).splitlines()[0][:160]
            if CQ_DROPPED.search(msg) and attempt < CQ_RETRIES:
                errors.append("%s: %s (tried again)" % (url, msg))
                continue
            errors.append("%s: %s" % (url, msg))
            return None
    return None


def cq_pages(reader, start: str, report: dict) -> list[dict]:
    """The catalog's program pages, read as its own JSON: the start page loads
    once in the browser so the catalog's scripts name its id, then the index
    walk, then one page call per program entry."""
    heard: list = []

    def on_response(resp):
        heard.append(resp.url)
    reader.page.on("response", on_response)
    try:
        reader.load(start)
        reader.page.wait_for_timeout(3000)
    finally:
        reader.page.remove_listener("response", on_response)
    catalog = cq_catalog_id(heard)
    root, prefix = cq_base(start)
    errors: list = []
    report["curriqunet"] = {"catalog": catalog, "view_prefix": prefix, "errors": errors}
    if catalog is None:
        catalog = cq_catalog_from_list(cq_json(reader, root + "/catalog/_getCatalogs", errors),
                                       report.get("college"), report.get("catalog_year"))
        report["curriqunet"].update(catalog=catalog, catalog_from="_getCatalogs")
    if catalog is None:
        report["curriqunet"]["stopped"] = "the start page's scripts named no catalog id, nor did the host's catalog list"
        return []
    entries, account = cq_index(lambda u: cq_json(reader, u, errors), catalog, root)
    report["curriqunet"].update(account)
    pages = []
    get = lambda u: cq_json(reader, u, errors)  # noqa: E731
    entries, dropped = cq_distinct(entries)
    report["curriqunet"]["same_title_entries"] = dropped
    # Ids and identities are kept apart: a program nested under another is a
    # twin only when its title and award match an entry's, and then its id is
    # recorded on that entry rather than dropped unseen.
    queue, i = list(entries), 0
    group_ends = {"pages": 0, "lines": 0}
    ids = {e.get("id") for e in entries} | {t for e in entries for t in e.get("twin_ids") or []}
    by_identity = {cq_identity(e): e for e in entries}
    while i < len(queue) and i < MAX_PAGES:
        e = queue[i]
        i += 1
        page = get("%s/Catalog/_getPage?catalogId=%d&id=%s" % (root, catalog, e.get("id")))
        children = []
        if page and e.get("haschildbodynavs"):
            children, more = cq_children(get, catalog, root, page)
            for m in more:
                if m.get("id") in ids:
                    continue
                ids.add(m.get("id"))
                twin = by_identity.get(cq_identity(m))
                if twin is not None:
                    cq_twin(twin, m)
                    report["curriqunet"]["same_title_entries"] += 1
                    continue
                by_identity[cq_identity(m)] = m
                queue.append(m)
        pg = cq_page(e, page, prefix, children)
        if pg:
            pages.append(pg)
            # The account counts the pages whose text carries a group-end line, and the lines (S741 review), so
            # each catalog's capture files how many of its pages the line changed.
            ends = sum(1 for ln in pg["body"].split("\n") if ln == CQ_GROUP_END)
            group_ends["pages"] += 1 if ends else 0
            group_ends["lines"] += ends
        if i % 50 == 0:
            print("  read %d of %d program pages" % (i, len(queue)), flush=True)
    report["curriqunet"]["group_ends"] = group_ends
    report["curriqunet"]["entries_read"] = i
    report["curriqunet"]["twin_ids"] = {str(e.get("id")): e["twin_ids"] for e in queue if e.get("twin_ids")}
    report["curriqunet"]["failed_calls"] = failed_calls(errors)   # before the list is cut (pages_account())
    del errors[40:]
    return pages


# ── eLumen: the catalog's side menu ────────────────────────────────────────
# An eLumen catalog is a single-page app: each view draws its content from one
# call to api-prod.elumenapp.com/catalog/sites/publish/<catalog>,<path...>
# ?tenant=<host> (S380, read 38392014238 at Bakersfield and Palo Verde). Every
# view carries the catalog's side menu, which links each program's page at
# /catalog/<catalog>/program/<slug>, the slug ending in the term it took effect
# ("Agricultural Education Associate of Science" -> .../program/agricultural-
# education-associate-of-science-fall-2026). There is no programs view
# (/programs answers "Catalog is not Published"). So the program index is the
# menu's links, from the start page and the "Programs of Study" page it links,
# and each program page is read rendered, as a CourseLeaf page is.
# Diablo Valley writes the slug after a comma, /catalog/<catalog>/program,<slug> (page
# read 43342288026, S644); its content call is the same catalog,program,<slug>, so both
# forms read, and a page's address keeps the form its catalog writes.
EL_PROGRAM_PATH = re.compile(r"^/catalog/([^/]+)/program[/,][^/,]+/?$", re.I)
EL_MAX_HUBS = 3


def el_catalog(start: str) -> str | None:
    """The catalog's own slug: 2026-2027-Catalog in
    https://bakersfield.elumenapp.com/catalog/2026-2027-Catalog/about-bc."""
    m = re.match(r"^/catalog/([^/]+)", urllib.parse.urlparse(start or "").path or "", re.I)
    return m.group(1) if m else None


def el_program_urls(links: list, start: str) -> list[str]:
    """The program pages a view's links name, in this catalog only, each once, in
    the menu's order, with no query or fragment."""
    want = (el_catalog(start) or "").lower()
    out, seen = [], set()
    for ln in links or []:
        href = (ln.get("href") if isinstance(ln, dict) else ln) or ""
        u = urllib.parse.urlparse(href.split("#")[0])
        m = EL_PROGRAM_PATH.match(u.path or "")
        if not m or not want or m.group(1).lower() != want or not P.same_site(href, start):
            continue
        url = "%s://%s%s" % (u.scheme or "https", u.netloc, u.path.rstrip("/"))
        if url not in seen:
            seen.add(url)
            out.append(url)
    return out


def el_hubs(links: list, start: str) -> list[str]:
    """The program index pages a view links ("Programs of Study"), in this
    catalog, never a program page itself."""
    want = "/catalog/%s/" % (el_catalog(start) or "").lower()
    out = []
    for ln in links or []:
        href, text = (ln.get("href") or "").split("#")[0], ln.get("text") or ""
        path = (urllib.parse.urlparse(href).path or "").lower()
        if (P.HUB_WORDS.search(text) and not P.NOT_HUB.search(text) and P.same_site(href, start)
                and path.startswith(want) and not EL_PROGRAM_PATH.match(path) and href not in out):
            out.append(href)
    return out[:EL_MAX_HUBS]


def el_pages(reader, start: str, cache: dict, report: dict) -> list[str]:
    """The catalog's program pages: the start page's menu, then each program
    index page it links, read once, rendered."""
    front = P.load(reader, start, cache, True)
    urls = el_program_urls(front.get("links"), start)
    hubs = el_hubs(front.get("links"), start)
    failed = 1 if load_failed(front) else 0
    for h in hubs:
        got = P.load(reader, h, cache, True)
        failed += 1 if load_failed(got) else 0
        urls += [u for u in el_program_urls(got.get("links"), start) if u not in urls]
    report["elumen"] = {"catalog": el_catalog(start), "start_status": front.get("status"),
                        "from_start": len(el_program_urls(front.get("links"), start)),
                        "hubs": hubs, "program_pages": len(urls), "listing_failed": failed}
    return urls[:MAX_PAGES]


# The rendered read is slow: every view loads the ~4.5 MB publish call (the
# catalog's styles, its whole side menu and the page) and then waits for the page
# to settle, and Bakersfield's first capture (run 38393763513) was still reading
# at 2.5 hours. Read 38413232841 showed the menu's own links load a page through a
# lighter call, publish/content/<catalog>,<path>?tenant=<host>, and that a
# program's requirements print in that page as rule-name / rule-credits blocks
# under Program Requirements. So the fast read makes the full publish call once,
# for the menu's program links, then one content call per program: the same
# calls the catalog's own scripts make, with no rendering.
EL_API = "https://api-prod.elumenapp.com"
EL_STRIP = re.compile(r"<(style|script|svg)\b[^>]*>.*?</\1\s*>", re.I | re.S)
EL_HEADING = re.compile(r"<h[1-3]\b[^>]*>(.*?)</h[1-3]\s*>", re.I | re.S)


def el_publish_url(start: str, parts: list[str], content: bool = False) -> str:
    """The publish call for a view of this catalog: the full one (styles, menu
    and page) or the content one (the page alone)."""
    u = urllib.parse.urlparse(start)
    url = "%s/catalog/sites/%s/%s?tenant=%s" % (
        EL_API, "publish/content" if content else "publish",
        ",".join([el_catalog(start) or ""] + list(parts)), u.netloc)
    return url if content else url + "&api=" + EL_API + ":443"


def el_start_parts(start: str) -> list[str]:
    """The start view's path after its catalog: ["about-bc"] for
    /catalog/2026-2027-Catalog/about-bc."""
    path = (urllib.parse.urlparse(start).path or "").strip("/").split("/")
    return [p for p in path[2:] if p] or ["home"]


def el_html(body: str | None) -> str:
    """A publish call's page: the html field of its JSON, or the body itself."""
    try:
        data = json.loads(body or "")
    except (TypeError, ValueError):
        return body or ""
    if isinstance(data, dict):
        return data.get("html") or data.get("content") or ""
    return data if isinstance(data, str) else ""


# Los Medanos (S402, page read 38997368468): the menu writes its links relative
# (href="26-27/courses"), but a page's own topic list writes them whole, with the
# host and a fragment: href="https://lmc.elumenapp.com/catalog/26-27/degrees#mainContent".
# The relative-only pattern never saw degrees, so the walk stopped at 7 of 97
# (run 38986123746). A link to this catalog may be relative, rooted at /catalog/, or
# whole on the catalog's own host, and may end in a query or a fragment.
EL_HREF_END = r'(?:[?#][^"]*)?"'


def el_href(catalog: str, host: str = "") -> str:
    """The start of an href into this catalog, as a pattern: href="26-27/,
    href="/catalog/26-27/ or href="https://<host>/catalog/26-27/."""
    whole = r"(?:https?://%s)?" % re.escape(host) if host else ""
    return r'href="(?:%s/catalog/)?%s/' % (whole, re.escape(catalog or ""))


def el_program_slugs(html_text: str, catalog: str, host: str = "") -> list[str]:
    """The program slugs a publish call's menu links, each once, in order. The
    menu writes them relative to /catalog/: href="2026-2027-Catalog/program/<slug>"."""
    return [s for s, _ in el_program_links(html_text, catalog, host)]


def el_program_links(html_text: str, catalog: str, host: str = "") -> list[tuple[str, str]]:
    """The program slugs a page links, each once, in order, with the separator its
    catalog writes before the slug: "/" (program/<slug>) or "," (program,<slug>)."""
    pat = re.compile(el_href(catalog, host) + r'program([/,])([^"/?#,]+)' + EL_HREF_END, re.I)
    out, seen = [], set()
    for sep, slug in pat.findall(html_text or ""):
        if slug not in seen:
            seen.add(slug)
            out.append((slug, sep))
    return out


def el_department_slugs(html_text: str, catalog: str, host: str = "") -> list[str]:
    """The department slugs a publish call's menu links, each once, in order.
    Cabrillo's menu links departments (href="2026-2027/department/accounting"), not
    programs; each department's content call links its programs at
    2026-2027/program/<slug> (reads 38433649784, 38437381277, S381)."""
    pat = re.compile(el_href(catalog, host) + r'department/([^"/?#]+)' + EL_HREF_END, re.I)
    out = []
    for slug in pat.findall(html_text or ""):
        if slug not in out:
            out.append(slug)
    return out


# A menu that names neither programs nor departments links hub pages one segment
# under the catalog, each listing programs at <catalog>/program/<slug>: Modesto's
# Programs A-Z and Programs by Type (2026-2027/programs, bytype), Palo Verde's award
# categories (2025-2026/adt, associate-of-arts-degrees, certificate-of-achievements,
# non-credit-certificates). Reads 38445240921, 38446053107 and S382's third read.
EL_HUB_SLUG = re.compile(
    r"^(?:programs?(?:-a-z|-by-type)?|bytype|majors?|adts?|associate-(?:of|in)-[a-z0-9-]+|"
    r"certificates?-(?:of|in)-[a-z0-9-]+|[a-z0-9-]*-(?:degrees?|certificates?)|"
    r"degrees?-(?:and-)?certificates?)$", re.I)
EL_MAX_MENU_HUBS = 12


def el_hub_slugs(html_text: str, catalog: str, host: str = "") -> list[str]:
    """The program and award hubs a publish call's menu links, one segment under
    the catalog, each once, in order, at most EL_MAX_MENU_HUBS."""
    pat = re.compile(el_href(catalog, host) + r'([^"/?#]+)' + EL_HREF_END, re.I)
    out = []
    for slug in pat.findall(html_text or ""):
        if EL_HUB_SLUG.match(slug) and slug not in out:
            out.append(slug)
    return out[:EL_MAX_MENU_HUBS]


# De Anza's 2026-2027 catalog (S637, page read 43044618275): a publish call writes each course
# code packed, <td class="fix-code">ACCTD001A</td>, ACCTD01AH, ACCTD090., BUSD018., MUSID003A: the
# subject, the campus letter, then four characters of number (zero-filled, a letter suffix or a
# full stop). The page's own script rewrites the cell for a reader (ACCT 1A, ACCT 1AH, ACCT 90,
# BUS 18, MUSI 3A), and a content call never runs it, so the capture found each of 242 programs'
# pages by title and award and counted none of their courses (run 43024817869). Only a fix-code
# cell in that packed shape is rewritten; a code a college prints with its space is left alone.
# The subject is a fixed-width field that keeps its own spaces and slash (S638, extraction
# 43056325121): C DD010G is C D 10G, E SD001. is E S 1, F/TVD02AH is F/TV 2AH. Read with letters
# alone, those three subjects' codes stayed packed and scored as invented. A number whose stop
# the cell drops (F/TVD020) is three digits. The campus letter is De Anza's D, and the rewrite runs
# only on De Anza's host: other eLumen colleges keep plain zero-filled codes in the same cell
# (Lemoore AOJ001, Modesto AG249), which a looser reading cut to AO 1 and A 249 (review of #3109).
EL_PACKED_HOSTS = {"deanza.elumenapp.com"}
EL_FIX_CODE = re.compile(r'(<td\b[^>]*\bclass=\\?"[^">]*\bfix-code\b[^">]*\\?"[^>]*>)\s*'
                         r"([A-Z&](?:[A-Z&/ ]{0,6}[A-Z&/])?)D(\d{2,3}[A-Z.]{0,2})\s*(?=</td)", re.I)


def el_packed_host(url: str | None) -> bool:
    """Whether a catalog's publish calls pack their course codes (De Anza only)."""
    return (urllib.parse.urlparse(url or "").netloc or "").lower() in EL_PACKED_HOSTS


def el_fix_codes(html_text: str, packed: bool = True) -> str:
    """A packed course code in a fix-code cell, as the page's script shows it; with
    packed false, the page as given."""
    if not packed:
        return html_text or ""

    def fix(m):
        num = m.group(3)
        if len(num) != 4 and not (len(num) == 3 and num.isdigit()):
            return m.group(0)
        return "%s%s %s" % (m.group(1), m.group(2).upper(), num.rstrip(".").lstrip("0") or "0")
    return EL_FIX_CODE.sub(fix, html_text or "")


def el_text(html_text: str, packed: bool = False) -> str:
    """A content call's page as the lines a reader sees, without styles, scripts
    or icons. packed: the host packs its codes (el_packed_host)."""
    return cq_text(EL_STRIP.sub(" ", el_fix_codes(html_text, packed)))


def el_page(start: str, slug: str, html_text: str, sep: str = "/") -> dict | None:
    """One program's page in the shape assign() reads; sep is the separator its
    catalog writes before the slug ("/" or ",")."""
    text = el_text(html_text, el_packed_host(start))
    if not text:
        return None
    m = EL_HEADING.search(EL_STRIP.sub(" ", html_text or ""))
    title = cq_text(m.group(1)).replace("\n", " ") if m else slug.replace("-", " ")
    u = urllib.parse.urlparse(start)
    url = "%s://%s/catalog/%s/program%s%s" % (u.scheme or "https", u.netloc, el_catalog(start),
                                               "," if sep == "," else "/", slug)
    got = {"final_url": url, "title": title, "h1": title, "body": text, "content": text,
           "status": 200, "access": "ok", "links": []}
    return {"url": url, "title": title, "h1": title, "body": text, "content": text, "got": got,
            "codes": page_codes(text)}


def el_fetch(reader, url: str, errors: list) -> str | None:
    """One publish call through the census's rules: robots first, the delay, one load."""
    from _program_source_census import robots_allows
    if not robots_allows(reader._robots_for(url), url):
        errors.append("%s: robots disallows" % url)
        return None
    time.sleep(reader.delay)
    reader.loads += 1
    try:
        resp = reader.request.get(url, timeout=120000)
        if not resp.ok:
            errors.append("%s: HTTP %s" % (url, resp.status))
            return None
        return resp.text()
    except Exception as exc:
        errors.append("%s: %s" % (url, str(exc).splitlines()[0][:160]))
        return None


# Every source adds to the list. Lake Tahoe's menu links its 16 transfer degrees and,
# beside them, its departments (2026-2027/department/program-art); the read stopped at
# the menu's programs and found 16 of 83 (run 38978047103). Los Medanos's menu links
# neither: its departments are pages one segment under the catalog (26-27/art), listed
# on 26-27/degrees, and each links its programs; from the Art start page the read found
# Art's 7 of 97 (run 38978063188; page reads 38978810670, 38979564864, S401). So when
# the list still falls short of the programs the state file names, the read walks the
# menu's other pages one segment under the catalog and the pages they link, three steps
# deep (courses > degrees > art), taking every program each links, at most EL_WALK_CALLS
# content calls.
EL_WALK_SHORT = 0.8        # walk when fewer program pages than this share of the closed lists
EL_WALK_CALLS = 250
EL_WALK_DEPTH = 3          # menu page, its topic (26-27/degrees), the department it lists


# Los Medanos (S401, page reads 38979564864 and 38982992603): the walk read the
# start page's 11 menu pages and found nothing (run 38982485062). A publish call
# carries the menu opened around its own page, so the start page's menu holds the
# top level alone, and a content call holds no menu: "courses" lists its topics
# (Degrees, Certificates & Programs of Study, 26-27/degrees) only in its own full
# call. And degrees links its departments one segment down (26-27/art) or two
# (26-27/childdevelopment/earlychildhoodeducation). So a page whose address or link
# names programs (a course does not: Understanding Course Descriptions is no hub) is
# read through its full call when its content names nothing, the walk takes such
# pages first, and a page may sit two segments under the catalog.
EL_HUB_LIKE = re.compile(r"program|degree|certificate|major|department|discipline|area|pathway|award", re.I)
EL_NOT_PAGE = re.compile(r"^(?:program|course|department|search)(?:[/,]|$)", re.I)


def el_page_links(html_text: str, catalog: str, host: str = "") -> list[tuple[str, str]]:
    """Every page a publish call links one or two segments under the catalog, as
    (path, link text), each once, in order: a subject (current/aj), a department
    listing (26-27/degrees), a department two down, a policy. A program, course or
    department page is never one."""
    pat = re.compile(r'<a\b[^>]*?' + el_href(catalog, host) + r'([^"/?#]+(?:/[^"/?#]+)?)' + EL_HREF_END +
                     r'[^>]*>(.*?)</a\s*>', re.I | re.S)
    out, seen = [], set()
    for path, text in pat.findall(html_text or ""):
        if path in seen or EL_NOT_PAGE.match(path):
            continue
        seen.add(path)
        out.append((path, re.sub(r"<[^>]+>|\s+", " ", text).strip()))
    return out


def el_hub_first(links: list[tuple[str, str]], depth: int) -> list[tuple[str, int]]:
    """The links as (path, depth), those whose path or text names programs first."""
    hub = [(p, depth) for p, t in links if EL_HUB_LIKE.search(p) or EL_HUB_LIKE.search(t)]
    return hub + [(p, depth) for p, t in links if (p, depth) not in hub]


def el_walk(reader, start: str, shell: str, catalog: str, slugs: list[str], skip: set,
            errors: list, seps: dict | None = None) -> dict:
    """Adds to slugs every program the menu's pages link, and the pages they link,
    EL_WALK_DEPTH steps deep, hub-like pages first; the account of the walk. seps, when
    given, takes each new slug's separator (el_program_links)."""
    host = urllib.parse.urlparse(start).netloc
    links = el_page_links(shell, catalog, host)
    hubs = {p for p, t in links if EL_HUB_LIKE.search(p) or EL_HUB_LIKE.search(t)}
    queue = [(p, d) for p, d in el_hub_first(links, 1) if p not in skip]
    seen = skip | {p for p, _ in queue}
    calls, menus, before = 0, 0, len(slugs)
    while queue and calls < EL_WALK_CALLS:
        path, depth = queue.pop(0)
        page = el_html(el_fetch(reader, el_publish_url(start, path.split("/"), content=True), errors))
        calls += 1
        found = []
        for p, sep in el_program_links(page, catalog, host):
            if p not in slugs and p not in found:
                found.append(p)
                if seps is not None:
                    seps[p] = sep
        slugs += found
        if depth >= EL_WALK_DEPTH:
            continue
        more = [(p, t) for p, t in el_page_links(page, catalog, host) if p not in seen]
        if not found and not more and path in hubs and calls < EL_WALK_CALLS:
            # The page's own full call: the menu opened around it (Los Medanos's courses).
            page = el_html(el_fetch(reader, el_publish_url(start, path.split("/")), errors))
            calls += 1
            menus += 1
            more = [(p, t) for p, t in el_page_links(page, catalog, host) if p not in seen]
        for p, t in more:
            if EL_HUB_LIKE.search(p) or EL_HUB_LIKE.search(t):
                hubs.add(p)
        add = el_hub_first(more, depth + 1)
        seen.update(p for p, _ in add)
        # Hub-like pages one step down go ahead of the plain pages still waiting.
        lead = [x for x in add if x[0] in hubs]
        queue = lead + queue + [x for x in add if x[0] not in hubs]
    return {"walk_pages": calls, "walk_menus": menus, "walk_programs": len(slugs) - before,
            "walk_stopped_at_cap": bool(queue)}


# A catalog whose menu names no program (Diablo Valley: the full publish call of
# 2,012,490 bytes names none, page read 43343491672, S644) is listed from the
# college's own site. Its procedure record's catalog step names the index:
#   {"format": "html", "start": <the index page>, "pages": "?page=0..5",
#    "follow": <a pattern for the area pages it links>,
#    "program_links": <a pattern for the catalog program links an area page carries>}
# The index pages are start plus each page suffix (start alone when pages is absent);
# each area page they link is loaded once (robots first, the census delay, like every
# load) and every link on it matching program_links into this catalog adds its slug.
# An award two areas both link is read once. An index or area page that fails counts
# as a listing call lost (listing_failed).
EL_INDEX_PAGES = re.compile(r"^(\D*?)(\d{1,3})\.\.(\d{1,3})$")
EL_INDEX_MAX_PAGES = 50
EL_INDEX_MAX_AREAS = 400


def el_index_step(procedure) -> dict | None:
    """The program-index step a procedure record's catalog step names, or None. Anything
    malformed is ignored, never guessed at."""
    step = (procedure or {}).get("catalog") if isinstance(procedure, dict) else None
    if not isinstance(step, dict) or (step.get("format") or "") != "html":
        return None
    start, follow, links = step.get("start"), step.get("follow"), step.get("program_links")
    if not (isinstance(start, str) and start.startswith("https://") and isinstance(follow, str)
            and follow.strip() and isinstance(links, str) and links.strip()):
        return None
    try:
        follow_rx, links_rx = re.compile(follow, re.I), re.compile(links, re.I)
    except re.error:
        return None
    pages = step.get("pages")
    if pages is None:
        urls = [start]
    else:
        m = EL_INDEX_PAGES.match(pages) if isinstance(pages, str) else None
        if not m or int(m.group(2)) > int(m.group(3)) or int(m.group(3)) - int(m.group(2)) >= EL_INDEX_MAX_PAGES:
            return None
        urls = [start + m.group(1) + str(n) for n in range(int(m.group(2)), int(m.group(3)) + 1)]
    return {"start": start, "pages": urls, "follow": follow_rx, "program_links": links_rx}


def el_load_failed(url: str, got: dict) -> str | None:
    """An index or area load's failure, in the reader's error words (failed_calls())."""
    if got.get("access") == "ok":
        return None
    if got.get("status"):
        return "%s: HTTP %s" % (url, got["status"])
    return "%s: %s" % (url, got.get("access") or got.get("error") or "not loaded")


def el_index_link_named(program_links, href: str) -> bool:
    """Whether a step's program_links names this award link, in either of the two
    forms one program's address takes (program/<slug> and program,<slug>, one content
    call). Diablo Valley's area pages write both: Administration of Justice links
    program,<slug>, while Dental Assisting, Music, Psychology, Spanish, Kinesiology and
    Early Childhood Education link program/<slug> on the same catalog (page read
    43363340544, S645), and a step written from the first form alone took none of
    the second (115 programs not found, run 43353452924)."""
    if program_links.search(href):
        return True
    # Case-blind like EL_PROGRAM_PATH, which admits /catalog/<c>/Program,<slug> (S646 review).
    other = re.sub(r"(/catalog/[^/]+/program)([/,])", lambda m: m.group(1) + ("," if m.group(2) == "/" else "/"),
                   href, count=1, flags=re.I)
    return other != href and bool(program_links.search(other))


def el_index_links(reader, step: dict, catalog: str, host: str, cache: dict,
                   errors: list) -> tuple[list[tuple[str, str]], dict]:
    """The (slug, separator) pairs a college's own program index reaches, each once, in
    order, and the account of the read."""
    areas, failed = [], 0
    for url in step["pages"]:
        got = P.load(reader, url, cache, False)
        bad = el_load_failed(url, got)
        if bad:
            errors.append(bad)
            failed += 1
            continue
        for ln in got.get("links") or []:
            href = (ln.get("href") or "").split("#")[0]
            if (href.startswith("http") and P.same_site(href, step["start"]) and href not in areas
                    and href not in step["pages"] and step["follow"].search(href)):
                areas.append(href)
    areas = areas[:EL_INDEX_MAX_AREAS]
    out, seen, area_failed = [], set(), 0
    for url in areas:
        got = P.load(reader, url, cache, False)
        bad = el_load_failed(url, got)
        if bad:
            errors.append(bad)
            area_failed += 1
            continue
        for ln in got.get("links") or []:
            href = (ln.get("href") or "").split("#")[0].split("?")[0]
            u = urllib.parse.urlparse(href)
            m = EL_PROGRAM_PATH.match(u.path or "")
            if (not m or (u.hostname or "").lower() != host.lower() or m.group(1).lower() != (catalog or "").lower()
                    or not el_index_link_named(step["program_links"], href)):
                continue
            tail = u.path.rstrip("/").split("/")[-1]
            sep, slug = ("," , tail.split(",", 1)[1]) if tail.lower().startswith("program,") else ("/", tail)
            if slug not in seen:
                seen.add(slug)
                out.append((slug, sep))
    return out, {"index_pages": len(step["pages"]), "index_pages_failed": failed, "areas": len(areas),
                 "areas_failed": area_failed, "index_programs": len(out)}


def el_pages_fast(reader, start: str, report: dict, procedure=None, cache: dict | None = None) -> list[dict]:
    """The catalog's program pages from its own publish calls: the full call
    once for the menu, then the content call per program. An empty list sends
    capture() to the rendered read. A procedure record's program-index step
    (el_index_step) adds the programs the college's own site links."""
    errors: list = []
    catalog = el_catalog(start)
    shell = el_html(el_fetch(reader, el_publish_url(start, el_start_parts(start)), errors))
    host = urllib.parse.urlparse(start).netloc
    slugs, seps = [], {}

    def take(pairs):
        for slug, sep in pairs:
            if slug not in seps:
                seps[slug] = sep
                slugs.append(slug)

    take(el_program_links(shell, catalog, host))
    report["elumen"] = {"catalog": catalog, "read": "publish/content", "menu_programs": len(slugs),
                        "errors": errors}
    # A menu of departments (Cabrillo): each department's content call lists its programs.
    depts = el_department_slugs(shell, catalog, host)
    for d in depts:
        page = el_html(el_fetch(reader, el_publish_url(start, ["department", d], content=True), errors))
        take(el_program_links(page, catalog, host))
    report["elumen"].update(menu_departments=len(depts), department_programs=len(slugs))
    # A menu of program and award hubs (Modesto, Palo Verde): each hub's content call lists its programs.
    hubs = el_hub_slugs(shell, catalog, host)
    for h in hubs:
        page = el_html(el_fetch(reader, el_publish_url(start, [h], content=True), errors))
        take(el_program_links(page, catalog, host))
    report["elumen"].update(menu_hubs=hubs, hub_programs=len(slugs))
    # The college's own program index, when its procedure record names one (Diablo Valley, S644).
    step = el_index_step(procedure)
    if step:
        pairs, account = el_index_links(reader, step, catalog, host, {} if cache is None else cache, errors)
        take(pairs)
        report["elumen"]["index"] = dict(account, start=step["start"])
    want = report.get("with_closed_list") or 0
    if want and len(slugs) < EL_WALK_SHORT * want:
        report["elumen"].update(el_walk(reader, start, shell, catalog, slugs,
                                        set(hubs) | set(el_start_parts(start)), errors, seps))
    slugs = slugs[:MAX_PAGES]
    # pages_account(): listed beside answered, and the menu, department, hub and index calls that failed.
    report["elumen"].update(program_pages_listed=len(slugs), listing_failed=failed_calls(errors))
    pages = []
    for i, slug in enumerate(slugs):
        html_text = el_html(el_fetch(reader, el_publish_url(start, ["program", slug], content=True), errors))
        pg = el_page(start, slug, html_text, seps.get(slug, "/"))
        if pg:
            pages.append(pg)
        if i % 50 == 49:
            print("  read %d of %d program pages" % (i + 1, len(slugs)), flush=True)
    report["elumen"]["program_pages"] = len(pages)
    del errors[40:]
    return pages


# ── Coursedog (S414): Merced ────────────────────────────────────────────────
# A Coursedog catalog on a college's own domain (catalog.mccd.edu) draws its
# program search from the vendor: the page POSTs app.coursedog.com/api/v1/cm/
# <school>/programs/search/$filters?catalogId=...&skip=0&limit=20 and prints 20
# of 191 programs. The reader rewrites that call's limit as the page makes it,
# so the page's own headers carry it. Each
# program's page opens on an overview tab (/programs/05000.AA/program-overview-
# aoYks); its Requisites tab prints the list with credits ("ACTG04A Financial
# Accounting (Total Credits 4.0 - 4.0)"; page read 39090533458, S411). The tab's
# suffix is the catalog's template, so the reader learns it from the first
# program and goes straight to it after, back to the overview when it misses.
# Hartnell's vendor-hosted catalog names the same tab Requirements
# (/programs/AA.ADD/requirements-ipyf8) and prints its list as "ADJ1: Introduction
# to Administration of Justice" with one "Total Required Credits 60" at the foot
# (page reads 39853502958 and 39891644835, S449 and S451), so the tab is known by
# either name and the direct read by either total.
CD_SEARCH = re.compile(r"/programs/search/", re.I)
CD_LIMIT = 250
# The course data a Requirements tab's own scripts fetch as it loads: each course's
# credits.creditHours (Hartnell, page read 39930495321, S454), where the tab prints none.
CD_COURSES = re.compile(r"/courses/search/", re.I)
# The program data a tab's own scripts fetch as it loads (/cm/<school>/programs?programGroupIds=<code>), which names
# the state's control number in customFields.eL_programControlNumber. Glendale's NCHSD tab heads "NCHSD - High
# School Diploma" and its data names 31597 (Adult High School Diploma); the capture of run 43384599013 gave the tab
# to 24432 (Certificate of Secondary Education Completion), whose record passed with 21 invented codes (page read
# 43423479582, S648).
CD_PROGRAM_DATA = re.compile(r"/cm/[^/?#]+/programs\?(?:[^#]*&)?programGroupIds=", re.I)


def cd_program_control_number(data, code: str | None = None) -> str | None:
    """The one state control number a tab's program data names (customFields.eL_programControlNumber), five digits,
    from the rows of the program code given (any row without a code); None when it names none or two."""
    got = set()
    for row in (data.values() if isinstance(data, dict) else []):
        if not isinstance(row, dict):
            continue
        if code and str(row.get("programGroupId") or row.get("code") or "").strip() not in ("", code):
            continue
        v = str((row.get("customFields") or {}).get("eL_programControlNumber") or "").strip()
        if v.isdigit() and len(v) <= 5:
            got.add(v.zfill(5))
    return got.pop() if len(got) == 1 else None
# Glendale's catalog names the tab Completion Requirements (/programs/NCAMA/overview-aoYks shows "Overview ·
# Completion Requirements · Program Learning Outcomes" in each of the five overviews the account kept; capture
# run 43361595138, S645), and none of its 210 overviews that answered 200 named a Requisites or Requirements tab.
CD_REQUISITES = re.compile(r"^\s*(?:completion\s+)?requi(?:site|rement)s\b", re.I)
CD_TOTAL = re.compile(r"Total (?:Required )?Credits", re.I)
# The award a program's name ends in, "Accounting (AA)", in the words the award
# matcher reads (P.AWARD_WORDS); a certificate's letters vary by college.
CD_AWARD_WORDS = {"AA": "associate in arts", "AS": "associate in science",
                  "AAT": "associate in arts for transfer", "AST": "associate in science for transfer",
                  "CT": "certificate of achievement", "CA": "certificate of achievement",
                  "CN": "certificate", "CM": "certificate", "CP": "certificate",
                  "NC": "noncredit certificate of completion"}
# Hartnell writes a transfer degree's letters with a hyphen, "(AS-T)" (S451).
CD_AWARD = re.compile(r"\(([A-Z]{2,4}(?:-[A-Z])?)\)\s*$")


def cd_award_words(name: str) -> str:
    m = CD_AWARD.search(name or "")
    return CD_AWARD_WORDS.get(m.group(1).replace("-", ""), "") if m else ""


# A Coursedog program code names the award in its letters, a prefix on Hartnell's site
# ("AST.BIO" the A.S.-T, "AS.EGN" the A.S., "CT.NVN" the certificate, "NCCT.BCL" the
# noncredit program) and a suffix on Merced's ("05000.AA", "13012.CT"), the letters the
# PDF's headings carry (PDF_CODE_AWARD). The site read (S451) filed Hartnell's Biology A.S.
# 03537 from "Biology for Transfer Degree (AS-T) - AST.BIO", three local degrees more from
# their transfer sibling's tab and two certificates from an A.S. tab: the tab's own words
# name the transfer degree, and "associate in science for transfer" names an A.S. too
# (label_score). The letters settle it, as pdf_code_match() does: a tab whose code names
# another award is no candidate (S456).
# Glendale's codes write a transfer degree's letters with a hyphen, and a space may stand beside them
# ("AS-T ADMJ" for "Administration of Justice - Associate in Science for Transfer", "ENGL AA-T", "KIN AAT";
# capture run 43355259728, S645). Read as before, five of its 30 transfer degrees named an A.S. or an A.A.,
# so each tab would be no candidate for its own program, and 12 named no award. Read this way, all 30
# name the transfer degree, ten A.A. and A.S. codes written with a space ("PSAST - AS") name their own
# award, and no other code's reading changes.
CD_CODE_KIND = re.compile(r"(?:^|[.\-\s])(AA-T|AS-T|AAT|AST|AA|AS|CT|NCCT|BS)(?=[.\-\s]|$)")


def cd_code_kind(code: str | None) -> str | None:
    """The award kind a Coursedog program code's letters name (PDF_CODE_AWARD), or
    None when the catalog's codes carry none."""
    m = CD_CODE_KIND.search((code or "").strip().upper())
    return PDF_CODE_AWARD.get(m.group(1).replace("-", "")) if m else None


def cd_search_url(url: str, skip: int, limit: int) -> str:
    """The program search's address with its page moved; the rest as the page asked."""
    for key, val in (("skip", skip), ("limit", limit)):
        if re.search(r"[?&]%s=" % key, url):
            url = re.sub(r"([?&]%s=)[^&#]*" % key, lambda m: m.group(1) + str(val), url)
        else:
            url += ("&" if "?" in url else "?") + "%s=%d" % (key, val)
    return url


def cd_programs(data: dict) -> list[dict]:
    """[{code, name}] from one page of the search's answer, active programs only. A row whose
    programGroupId differs from its code keeps it as group: the account then shows which one the
    catalog's own program addresses use (S645, Glendale)."""
    out = []
    for row in (data or {}).get("data") or []:
        code = (row.get("code") or row.get("programGroupId") or "").strip()
        if code and (row.get("status") or "Active") == "Active":
            prog = {"code": code, "name": (row.get("catalogDisplayName") or row.get("name") or "").strip()}
            group = str(row.get("programGroupId") or "").strip()
            if group and group != code:
                prog["group"] = group
            out.append(prog)
    return out


# Glendale's first site capture (run 43355259728, S645) listed 261 programs from the search and read
# none: every program's overview loaded and named no Requisites or Requirements tab, and the account
# kept only the codes. These two readings file what the next capture needs to tell why: the program
# addresses the catalog's own index links to, and for the first few overviews that miss, what each
# answered and the tab names it showed.
CD_MISS_KEEP = 5
CD_LINKS_JS = """() => Array.from(document.querySelectorAll('a[href]')).slice(0, 2500)
  .map(a => ({text: (a.innerText || a.textContent || '').trim().slice(0, 80), href: a.href}))"""


def cd_index_links(got: dict, root: str, keep: int = 8) -> list[dict]:
    """The first program addresses the catalog's /programs index links to: [{text, href}]."""
    base = root.rstrip("/") + "/programs/"
    out = []
    for link in (got or {}).get("links") or []:
        href = (link.get("href") or "") if isinstance(link, dict) else ""
        if href.startswith(base) and len(href) > len(base) and not any(o["href"] == href for o in out):
            out.append({"text": (link.get("text") or "")[:80], "href": href})
            if len(out) >= keep:
                break
    return out


def cd_note_miss(info: dict, code: str, page: dict) -> None:
    """Count a missed program page by what it answered, and keep the first CD_MISS_KEEP in full."""
    key = "%s %s" % ((page or {}).get("access"), (page or {}).get("status"))
    answers = info.setdefault("miss_answers", {})
    answers[key] = answers.get(key, 0) + 1
    kept = info.setdefault("miss_pages", [])
    # The first few, and the first of every other answer, so a rarer failure is filed in full too.
    seen = {"%s %s" % (k.get("access"), k.get("status")) for k in kept}
    if len(kept) < CD_MISS_KEEP or (key not in seen and len(kept) < CD_MISS_KEEP + 4):
        kept.append(cd_miss_account(code, page))


# A code carrying a mark beyond letters, digits and a hyphen ("AS-T ADMJ", "AD&D-AS", "E/SB-AS", "ENG:CW-AA",
# "BA2.0-AST"): Glendale's 51 such codes are as many as its overviews that answered 405 (50) or 404 (1) in run
# 43361595138, so the reader takes each program's address from the index's own link where the index has one.
CD_CODE_MARK = re.compile(r"[^A-Za-z0-9\-]")


def cd_href_code(href: str, root: str) -> str | None:
    """The program code an index link names: its path after /programs/, unescaped, without a trailing slash."""
    base = root.rstrip("/") + "/programs/"
    if not (href or "").startswith(base):
        return None
    return urllib.parse.unquote(href[len(base):].split("?", 1)[0].split("#", 1)[0]).rstrip("/") or None


def cd_index_hrefs(links: list, root: str, codes: list) -> dict:
    """{code: the index's own address for it}, for each code an index link names exactly."""
    want, out = set(codes), {}
    for link in links or []:
        c = cd_href_code(link.get("href") or "", root)
        if c in want and c not in out:
            out[c] = link["href"]
    return out


def cd_miss_account(code: str, over: dict) -> dict:
    """What one program overview answered when it named no tab: its status and address, its
    heading, the first 200 characters of its text, and the link and tab names it showed."""
    over = over or {}
    links = [l for l in over.get("links") or [] if isinstance(l, dict)]
    tabs = [(l.get("text") or "")[:60] for l in links if "/programs/" in (l.get("href") or "") and (l.get("text") or "").strip()]
    return {"code": code, "url": over.get("url"), "status": over.get("status"), "access": over.get("access"),
            "final_url": over.get("final_url"), "title": (over.get("title") or "")[:120],
            "h1": (over.get("h1") or "")[:120], "error": over.get("error"),
            "text": re.sub(r"\s+", " ", over.get("body") or "").strip()[:200],
            "program_link_texts": tabs[:12],
            "clickables": [str(c)[:60] for c in (over.get("clickables") or [])][:12],
            "tab_panels": [str((t or {}).get("label") or "")[:60] for t in (over.get("tabPanels") or [])
                           if isinstance(t, dict)][:8]}


def cd_list(reader, start: str, report: dict) -> list[dict]:
    """Every program the catalog's search names. The page's own search call is
    asked for CD_LIMIT programs instead of 20 (a route rewrites its address), and
    its answer is read as it arrives: the vendor answered a second call made
    without the page's own headers 401 (run 39114886505). Past CD_LIMIT the call is
    made again with every header the page sent."""
    from _program_source_census import site_root
    root = site_root(start).rstrip("/")
    heard: list = []

    def on_route(route):
        req = route.request
        if req.method == "POST" and not heard:
            try:
                heard.append({"url": req.url, "body": req.post_data,
                              "headers": {k: v for k, v in req.all_headers().items()
                                          if not k.startswith(":") and k.lower() not in ("host", "content-length")}})
            except Exception:
                pass
            route.continue_(url=cd_search_url(req.url, 0, CD_LIMIT))
        else:
            route.continue_()
    answers: list = []

    def on_response(resp):
        if CD_SEARCH.search(resp.url) and resp.request.method == "POST" and not answers:
            try:
                answers.append(resp.json())
            except Exception as exc:
                answers.append({"error": str(exc).splitlines()[0][:160]})
    reader.page.route(CD_SEARCH, on_route)
    reader.page.on("response", on_response)
    index_all: list = []
    try:
        reader.load(root + "/programs")
        reader.page.wait_for_timeout(2500)
        try:
            index_all = cd_index_links({"links": reader.page.evaluate(CD_LINKS_JS)}, root, keep=2000)
        except Exception:
            pass
    finally:
        reader.page.unroute(CD_SEARCH, on_route)
        reader.page.remove_listener("response", on_response)
    info = report.setdefault("coursedog", {"root": root})
    info["index_program_links"] = index_all[:8]
    info["index_program_links_n"] = len(index_all)
    info["index_program_links_marked"] = [l for l in index_all
                                          if CD_CODE_MARK.search(cd_href_code(l["href"], root) or "")][:8]
    if not heard or not answers or "error" in answers[0]:
        info["error"] = ("the program search made no search call" if not heard
                         else "the search call's answer was not read: %s" % (answers[:1] or "none"))
        return []
    call, errors = heard[0], []
    info["search"] = cd_search_url(call["url"], 0, CD_LIMIT)
    data = answers[0]
    total = int(data.get("listLength") or 0)
    programs = cd_programs(data)
    # The vendor may answer fewer than asked: page on from the rows it gave.
    skip = len(data.get("data") or [])
    while 0 < skip < total:
        time.sleep(reader.delay)
        reader.loads += 1
        try:
            resp = reader.request.post(cd_search_url(call["url"], skip, CD_LIMIT), data=call["body"],
                                       headers=call["headers"], timeout=120000)
            if not resp.ok:
                errors.append("skip %d: HTTP %s" % (skip, resp.status))
                break
            data = resp.json()
        except Exception as exc:
            errors.append("skip %d: %s" % (skip, str(exc).splitlines()[0][:160]))
            break
        programs += [p for p in cd_programs(data) if p["code"] not in {q["code"] for q in programs}]
        if not data.get("data"):
            break
        skip += len(data["data"])
    hrefs = cd_index_hrefs(index_all, root, [p["code"] for p in programs])
    for p in programs:
        if p["code"] in hrefs:
            p["href"] = hrefs[p["code"]]
    named = cd_index_names(programs, index_all, root)
    info.update(listed=total, programs=len(programs), errors=errors, index_hrefs_used=len(hrefs),
                **({"names_from_index": named} if named else {}))
    return programs


def cd_index_names(programs: list[dict], links: list, root: str) -> int:
    """Name each program the search answered with no name of its own (none, or its code again) from the
    index's link to its code, where that link's text is a name; returns how many it named. Glendale's
    search names 15 of its 261 programs by code alone, all noncredit (NCCNA, NCCS, NCAMA, NCGW; capture of
    run 43415972509), while its /programs index links NCCNA as "Certified Nursing Aide". Named by code, a
    tab's heading names no program, so Certified Nursing Aide (40847), Customer Service (38973) and Google
    Workspace (42263) read "no page read names the program" beside their own tabs."""
    texts: dict[str, str] = {}
    for link in links or []:
        code = cd_href_code((link or {}).get("href") or "", root)
        text = re.sub(r"\s+", " ", (link or {}).get("text") or "").strip()
        if code and text and text.lower() != code.lower() and code not in texts:
            texts[code] = text
    n = 0
    for p in programs:
        name = (p.get("name") or "").strip()
        if (not name or name.lower() == p["code"].lower()) and p["code"] in texts:
            p["name"], p["name_from"] = texts[p["code"]], "index"
            n += 1
    return n


def cd_course_units(data: dict) -> dict:
    """{code: [min, max]} from one courses/search answer, each course's credit hours."""
    out = {}
    for row in (data or {}).get("data") or []:
        hours = ((row.get("credits") or {}).get("creditHours") or {})
        lo, hi = hours.get("min"), hours.get("max")
        code = P.norm_code(row.get("code") or "")
        if code and isinstance(lo, (int, float)):
            out[code] = [lo, hi if isinstance(hi, (int, float)) else lo]
    return out


# A noncredit course's hours in the same answer (S484): credits.lectureHours and
# credits.labHours, each a {min, max} range, summed per course. A program measured in hours
# lists its courses without hours on the tab (Hartnell's eight noncredit programs); the
# maxima agree with the tab's total (page read 40273805437: ENGM620 lecture 80-90 and lab
# 48-54, ENGM622 lecture 64-72, "Non Credit - Total hours · 216").
CD_HOURS = ("lectureHours", "labHours")


def _cd_span(v) -> tuple | None:
    """(min, max) of one {min, max} range; a range naming one end reads as that end."""
    if not isinstance(v, dict):
        return None
    lo, hi = (x if isinstance(x, (int, float)) and not isinstance(x, bool) else None
              for x in (v.get("min"), v.get("max")))
    if lo is None and hi is None:
        return None
    return (lo if lo is not None else hi, hi if hi is not None else lo)


def cd_course_hours(data: dict) -> dict:
    """{code: [min, max]} from one courses/search answer, each course's lecture and lab hours summed."""
    out = {}
    for row in (data or {}).get("data") or []:
        code = P.norm_code(row.get("code") or "")
        credits = row.get("credits") or {}
        spans = [sp for sp in (_cd_span(credits.get(k)) for k in CD_HOURS) if sp]
        if code and spans:
            out[code] = [sum(sp[0] for sp in spans), sum(sp[1] for sp in spans)]
    return out


def run_net(text: str | None) -> set[str]:
    """The codes a run of numbers after one subject names on a page ("CS/IS 241, 242, 243"), in the coarse
    net's forms (with and without a subject's slash), for each subject the page prints beside a number. The
    net (page_codes) reads the first number of a run alone, while the exact finder (find_codes, run_numbers)
    reads them all. Glendale's 2026-27 CIS-C and CIS-AS tabs print eight of their ten lists as runs (page
    read 43423479582): the net named 7 of Computer Information Systems' 19 listed courses, under the 7.6 it
    asks, and the finder 11 (0.58), so neither tab was a candidate for 21305 or 37960, and CIS-C went to
    Information Technology (37070), whose shorter list the net cleared."""
    t = text or ""
    out: set[str] = set()
    seen: set[str] = set()
    for a, _b in CODE_TOKEN_4.findall(t) + CODE_TOKEN.findall(t):
        subj = a.strip()
        if not subj or subj in seen:
            continue
        seen.add(subj)
        parts = P.code_parts(subj + " 1")
        if not parts:
            continue
        for num, _at in P.run_numbers(t, parts[0]):
            out.add(P.norm_code(subj + " " + num))
            out.add(P.norm_code(subj.replace("/", "") + " " + num))
    return out


def cd_page(got: dict, prog: dict) -> dict:
    """One Requisites tab as a page capture() reads: the program's name and award
    words as its heading, since the page's title names only the code. Its coarse net also reads a run of
    numbers after one subject (run_net, S647): a tab holds one program's lists, which Glendale's print as
    runs."""
    heading = " ".join(x for x in (prog["name"], cd_award_words(prog["name"])) if x)
    text = "\n".join([got.get("body") or "", got.get("content") or "", P.hidden_tabs_text(got)])
    page = {"url": got.get("final_url") or got.get("url"), "title": got.get("title"), "h1": heading,
            "body": got.get("body"), "content": got.get("content"), "got": got,
            "codes": page_net(got) | run_net(text),
            "code": prog.get("code"), "code_kind": cd_code_kind(prog.get("code"))}
    # The control number the tab's own program data names (CD_PROGRAM_DATA, S648): assign() reads it.
    if got.get("control_number_named"):
        page["control_number"] = got["control_number_named"]
    return page


def cd_heard(heard: dict, resp) -> None:
    """One response a tab's scripts fetched, read into heard: a course search's units and hours (CD_COURSES, a
    POST), or the control number a program data call names for its code (CD_PROGRAM_DATA, any method: the page
    read printed it as a GET, and the method is not what tells it apart; S648)."""
    url = getattr(resp, "url", "") or ""
    try:
        if CD_COURSES.search(url) and resp.request.method == "POST":
            data = resp.json()
            heard["units"].update(cd_course_units(data))
            heard["hours"].update(cd_course_hours(data))
            heard["call"] = heard["call"] or url.split("?", 1)[0]
        elif CD_PROGRAM_DATA.search(url):
            m = re.search(r"programGroupIds=([^&#]+)", url)
            code = urllib.parse.unquote(m.group(1)) if m else None
            named = cd_program_control_number(resp.json(), code)
            if code and named:
                heard.setdefault("named", {})[code] = named
    except Exception:
        pass


def cd_pages(reader, start: str, report: dict, cache: dict) -> list[dict]:
    from _program_source_census import site_root
    root = site_root(start).rstrip("/")
    programs = cd_list(reader, start, report)[:MAX_PAGES]
    info = report.setdefault("coursedog", {})
    suffix, pages, direct, missed = None, [], 0, []
    # The course data each tab's scripts fetch while it loads (CD_COURSES), kept on the
    # page so a reconcile step can price a course the tab lists without units (S455).
    # The program data each tab's scripts fetch (CD_PROGRAM_DATA): the control number it names, by code (S648).
    heard: dict = {"call": None, "units": {}, "hours": {}, "named": {}}

    def on_courses(resp):
        cd_heard(heard, resp)
    reader.page.on("response", on_courses)
    reread = report.get("reread")
    try:
        if reread:
            return _cd_read(reader, root, programs, info, heard, cache, only=reread["codes"],
                            suffix=reread.get("suffix"))
        if report.get("slow"):
            return _cd_read(reader, root, programs, info, heard, cache, slow=True)
        return _cd_read(reader, root, programs, info, heard, cache)
    finally:
        reader.page.remove_listener("response", on_courses)


# One polite way back to the programs a bot check refused (S646): route=challenged re-reads only
# the codes the college's last filed capture recorded as challenged (an account filed before S646
# names them only as missed), at CD_REREAD_DELAY_S between loads, and stops at the first challenge
# page instead of going on. Glendale's 34 refusals came in runs of consecutive loads at the
# census's 4 seconds (capture 43366669415). The run files its account as capture_reread.json,
# beside the full capture it does not replace, and never extracts.
CD_REREAD_ROUTE = "challenged"
CD_REREAD_DELAY_S = 12.0
# The whole read at the re-read's pace (route=slow, S646): Glendale's re-read loaded its 34 refused
# programs at 12 s with no challenge (run 43379067418), and neither capture keeps a page's text for a
# later extraction to use, so a paid read loads every page again. A slow read stops at its first
# challenge like the re-read, and a capture cut short so is never extracted.
CD_SLOW_ROUTE = "slow"


def is_slow(route: str | None) -> bool:
    return (route or "").strip().lower() == CD_SLOW_ROUTE
CAPTURE_FILES = ("capture_preview.json", "capture.json", "capture_reread.json")


def is_reread(route: str | None) -> bool:
    return (route or "").strip().lower() == CD_REREAD_ROUTE


def cd_reread_plan(college_dir: str) -> dict | None:
    """The codes to re-read, from the newest filed capture of the college (by its start time):
    {codes, suffix, of_run, from, named_as}, or None when no filed capture names one."""
    best = None
    for name in CAPTURE_FILES:
        try:
            with open(os.path.join(college_dir, name)) as fh:
                rep = json.load(fh)
        except (OSError, ValueError):
            continue
        if best is None or (rep.get("started") or "") > (best[1].get("started") or ""):
            best = (name, rep)
    if best is None:
        return None
    name, rep = best
    cd = rep.get("coursedog") or {}
    codes = cd["challenged"] if "challenged" in cd else cd.get("missed") or []
    if not codes:
        return None
    return {"codes": list(codes), "suffix": cd.get("requisites_suffix"), "of_run": rep.get("run"), "from": name,
            "named_as": "challenged" if "challenged" in cd else "missed"}


# The award a Coursedog program name's tail names ("General Business - Associate of Science").
CD_NAME_KIND = (("adt", re.compile(r"for transfer", re.I)), ("as", re.compile(r"associate (?:in|of) science", re.I)),
                ("aa", re.compile(r"associate (?:in|of) arts", re.I)), ("coa", re.compile(r"certificate of achievement", re.I)),
                ("noncredit", re.compile(r"noncredit|certificate of (?:competency|completion)", re.I)))


def _plain(text: str | None) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (text or "").lower()).strip()


def cd_name_title_kind(name: str | None) -> tuple[str, str | None]:
    """A Coursedog program name read as (its title, the award its tail names or None)."""
    head, sep, tail = (name or "").rpartition(" - ")
    if not sep:
        return _plain(name), None
    kind = next((k for k, pat in CD_NAME_KIND if pat.search(tail)), None)
    return _plain(head), kind


def cd_known_codes(college_dir: str, root: str) -> dict[str, str]:
    return cd_read_codes(college_dir, root)[0]


def cd_read_codes(college_dir: str, root: str) -> tuple[dict[str, str], dict[str, list]]:
    """({control number: Coursedog code}, {control number: [codes it shares]}) from the pages the college's
    filed site captures read each program
    from (would_extract's list and holds, in every CAPTURE_FILES account): the catalog's own address for a
    program, the surest way to tell its entry from a namesake's. A code that two or more control numbers
    read is no program's own: a program read from a sibling's tab names the sibling's code (Glendale's
    capture 43366669415 holds seven such pairs: Child Development: Teacher, 02599, read CDMT-AS beside
    Master Teacher, 11191), and trusted, it would skip the program's title match when its own tab is
    refused and leave it to lose the sibling's tab as page_claimed (the S647 review)."""
    seen: dict[str, list] = {}
    readers: dict[str, set] = {}
    for name in CAPTURE_FILES:
        try:
            with open(os.path.join(college_dir, name)) as fh:
                w = json.load(fh).get("would_extract") or {}
        except (OSError, ValueError):
            continue
        for key in ("list", "held_worse_window", "held_no_gain", "held_opens_on_list"):
            for row in w.get(key) or []:
                code = cd_href_code((row.get("url") or "").rsplit("/", 1)[0], root) if row.get("url") else None
                if code and row.get("control_number"):
                    seen.setdefault(row["control_number"], []).append(code)
                    readers.setdefault(code, set()).add(row["control_number"])
    out, shared = {}, {}
    for cn, codes in seen.items():
        own = next((c for c in codes if len(readers[c]) < 2), None)
        if own:
            out[cn] = own
        mixed = sorted({c for c in codes if len(readers[c]) >= 2})
        if mixed:
            shared[cn] = mixed
    return out, shared


def cd_challenged_programs(programs: list[dict], info: dict, known: dict | None = None,
                           shared: dict | None = None, paged: set | None = None) -> dict[str, str]:
    """{control number: code} for each state program whose own catalog entry a bot check refused. The
    program's code, where a filed capture read it from its own page (cd_known_codes), decides first, and
    only a code the current catalog lists; otherwise the entry's title is the program's, and its award is
    the program's or names none. Such a program reads page_challenged, never not_found or a sibling's page: Glendale's General Business A.S.
    (11143) lost seven business pages to their own programs while its own, GB-AS, was refused
    (capture 43366669415, S646)."""
    names = {c["code"]: c.get("name") for c in info.get("catalog") or []}
    challenged = set(info.get("challenged") or [])
    refused = [(code,) + cd_name_title_kind(names.get(code)) for code in info.get("challenged") or [] if names.get(code)]
    out = {}
    for prog in programs:
        mine = (known or {}).get(prog["control_number"])
        if mine and mine in names:
            if mine in challenged:
                out[prog["control_number"]] = mine
            continue   # its own code was read, or is not among the refused
        title, kind = _plain(prog.get("title")), P.award_kind(prog.get("award"))
        for code, t, k in refused:
            if t and t == title and (k is None or kind == "other" or k == kind):
                out[prog["control_number"]] = code
                break
    # A program left with no page (not in paged) whose filed captures read it from a tab it shares with
    # another program, now refused, reads page_challenged too: an Active program and its Teachout Only record
    # share one tab (Glendale's Business Administration, 32267, and Business Administration 2.0, 43038, on
    # BA2.0-AST), and the title matches only one of them. A program whose own code is known decides by it.
    for cn, codes in (shared or {}).items():
        if cn not in out and paged is not None and cn not in paged and (known or {}).get(cn) not in names:
            hit = next((c for c in codes if c in challenged), None)
            if hit:
                out[cn] = hit
    return out


def _cd_stop(info: dict, programs: list[dict], i: int, challenged: list) -> None:
    """A re-read's or slow read's stop at its first challenge: the codes not yet tried stay named for the
    next one."""
    rest = [p["code"] for p in programs[i + 1:]]
    challenged.extend(rest)
    info["reread" if "reread" in info else "slow"].update(stopped_at=programs[i]["code"], not_tried=len(rest))


def _cd_read(reader, root: str, programs: list[dict], info: dict, heard: dict, cache: dict,
             only: list | None = None, suffix: str | None = None, slow: bool = False) -> list[dict]:
    pages, direct, missed, challenged = [], 0, [], []
    if slow:
        reader.delay = max(reader.delay, CD_REREAD_DELAY_S)
        info["slow"] = {"delay_s": reader.delay}
    stop = only is not None or slow
    if only is not None:
        # The re-read: only the named codes, slower, and no load past the first challenge.
        want = set(only)
        programs = [p for p in programs if p["code"] in want]
        reader.delay = max(reader.delay, CD_REREAD_DELAY_S)
        info["reread"] = {"asked": len(want), "listed": len(programs),
                          "not_listed": sorted(want - {p["code"] for p in programs}), "delay_s": reader.delay}
    for i, prog in enumerate(programs):
        base = (prog.get("href") or "%s/programs/%s" % (root, urllib.parse.quote(prog["code"]))).rstrip("/")
        got = None
        heard["units"], heard["hours"] = {}, {}
        if suffix:
            got = P.load(reader, base + "/" + suffix, cache, True)
            if got.get("access") == "ok" and (got.get("final_url") or "").rstrip("/").endswith(suffix) \
                    and CD_TOTAL.search(got.get("body") or ""):
                direct += 1
            elif got.get("access") != "challenge":
                got = None
        if got is not None and got.get("access") == "challenge":
            missed.append(prog["code"])
            challenged.append(prog["code"])
            cd_note_miss(info, prog["code"], got)
            if stop:
                _cd_stop(info, programs, i, challenged)
                break
            continue
        if got is None:
            over = P.load(reader, base, cache, True)
            link = next((l["href"] for l in over.get("links") or []
                         if CD_REQUISITES.search(l.get("text") or "") and "/programs/" in (l.get("href") or "")), None)
            if over.get("access") != "ok" or not link:
                missed.append(prog["code"])
                cd_note_miss(info, prog["code"], over)
                if over.get("access") == "challenge":
                    challenged.append(prog["code"])
                    if stop:
                        _cd_stop(info, programs, i, challenged)
                        break
                continue
            suffix = suffix or link.rstrip("/").rsplit("/", 1)[-1]
            heard["units"], heard["hours"] = {}, {}
            got = P.load(reader, link, cache, True)
            if got.get("access") != "ok":
                missed.append(prog["code"])
                cd_note_miss(info, prog["code"], got)
                if got.get("access") == "challenge":
                    challenged.append(prog["code"])
                    if stop:
                        _cd_stop(info, programs, i, challenged)
                        break
                continue
        got["links"] = (got.get("links") or [])[:50]
        if heard["units"] and "course_units" not in got:
            got["course_units"] = {"call": heard["call"], "units": dict(heard["units"])}
        if heard["hours"] and "course_hours" not in got:
            got["course_hours"] = {"call": heard["call"], "hours": dict(heard["hours"])}
        if (heard.get("named") or {}).get(prog["code"]) and "control_number_named" not in got:
            got["control_number_named"] = heard["named"][prog["code"]]
        pages.append(cd_page(got, prog))
        if i % 25 == 24:
            print("  read %d of %d program pages" % (i + 1, len(programs)), flush=True)
    # The catalog's own list, kept in the account (S423): a state program read
    # from no page (page_claimed, not_found) is checked against the names the
    # catalog lists, so a program the catalog no longer offers reads as that.
    info.update(requisites_suffix=suffix, program_pages=len(pages), direct=direct, missed=missed[:60],
                challenged=challenged,
                catalog=[dict({"code": p["code"], "name": p["name"]},
                              **({"control_number": heard["named"][p["code"]]}
                                 if (heard.get("named") or {}).get(p["code"]) else {})) for p in programs])
    return pages


# ── Acalog (S389): Palo Verde 2026-27, El Camino, San Joaquin Delta ─────────
# An Acalog catalog (Modern Campus) serves every page from one host under a
# catalog id (catoid): content.php?catoid=N&navoid=M for a navigation page,
# preview_program.php?catoid=N&poid=P for a program, sitemap.php?catoid=N for a
# list of every page where the college keeps it on. The reader takes the
# catalog the start page's own links name most, lists its programs from the
# site map and, short of that, from the navigation pages whose names say
# programs, degrees or certificates, and reads each program's print-friendly
# view (the same page without the catalog's menus).
AC_PROGRAM = re.compile(r"preview_program\.php\?(?:[^#\s]*&)?poid=(\d+)", re.I)
AC_CATOID = re.compile(r"[?&]catoid=(\d+)", re.I)
AC_NAV = re.compile(r"content\.php\?(?:[^#\s]*&)?navoid=(\d+)", re.I)
AC_PROGRAM_NAV = re.compile(r"program|degree|certificate|areas? of (?:study|interest)|majors?|pathway", re.I)
AC_MAX_NAVS = 12          # navigation pages read for program links, at most
# Every Acalog page carries a catalog menu (a select naming each catalog the
# college keeps, current and archived). The option for the catoid being read
# names its year; San Joaquin Delta's registry row names none (S391).
AC_CATALOG_MENU_JS = r"""() => Array.from(document.querySelectorAll('select'))
  .filter(s => /catalog/i.test((s.name || '') + ' ' + (s.id || '')))
  .flatMap(s => Array.from(s.options).map(o => [o.value, (o.textContent || '').trim(), o.selected]))"""


# A catalog named by its terms: San Joaquin Delta's current one is "Summer 2026 -
# Summer 2027 College Catalog" (run 38615275825), which the census's pair reader
# does not take. Two years a word or two apart, the second the first plus one.
AC_TERM_SPAN = re.compile(r"(?<!\d)(20\d\d)\D{1,16}?(20\d\d)(?!\d)")


def ac_catalog_year(options: list, catoid: int | None, title: str = "") -> tuple[str | None, str | None]:
    """The year of the catalog being read, and where it came from: the menu's
    option for its catoid, else the option the menu has selected, else the page
    title. Only that one option counts, never the newest year the menu lists."""
    from _program_source_census import parse_catalog_year
    want = str(catoid) if catoid is not None else None
    picks = [o for o in options if want and str(o[0]).strip() == want] or [o for o in options if o[2]]
    for o in picks:
        y = parse_catalog_year(o[1], max_start=2100)
        if not y:
            m = AC_TERM_SPAN.search(o[1] or "")
            if m and int(m.group(2)) == int(m.group(1)) + 1:
                y = "%s-%s" % (m.group(1), m.group(2))
        if y:
            return y, "catalog menu"
    y = parse_catalog_year(title or "", max_start=2100)
    return (y, "page title") if y else (None, None)


def ac_base(start: str, links: list[dict] | None = None) -> str:
    """The catalog's own origin: the scheme its links to its own host use (El
    Camino serves http only, and an https load of its menus was unreachable,
    run 38565157199), else the start address's."""
    u = urllib.parse.urlparse(start)
    for ln in links or []:
        h = urllib.parse.urlparse(ln.get("href") or "")
        if h.netloc.lower() == u.netloc.lower() and h.scheme in ("http", "https"):
            return "%s://%s" % (h.scheme, u.netloc)
    return "%s://%s" % (u.scheme or "https", u.netloc)


def ac_catoid(links: list[dict], start: str) -> int | None:
    """The catalog the start page serves: the catoid its own host's links carry
    most (every menu link names the current catalog; an archived one appears
    once, in the catalog picker)."""
    host = urllib.parse.urlparse(start).netloc.lower()
    counts: dict[int, int] = {}
    for ln in links or []:
        href = ln.get("href") or ""
        if urllib.parse.urlparse(href).netloc.lower() not in ("", host):
            continue
        m = AC_CATOID.search(href)
        if m:
            counts[int(m.group(1))] = counts.get(int(m.group(1)), 0) + 1
    return max(counts, key=lambda c: (counts[c], c)) if counts else None


def ac_program_url(base: str, catoid: int, poid: str | int) -> str:
    return "%s/preview_program.php?catoid=%d&poid=%s&print" % (base, catoid, poid)


def ac_program_urls(links: list[dict], base: str, catoid: int) -> list[str]:
    """The catalog's program pages a page links, once each, in its order, as
    their print-friendly view. A link to another catalog's program is left."""
    out, seen = [], set()
    for ln in links or []:
        href = ln.get("href") or ""
        m = AC_PROGRAM.search(href)
        c = AC_CATOID.search(href)
        if not m or (c and int(c.group(1)) != catoid) or m.group(1) in seen:
            continue
        seen.add(m.group(1))
        out.append(ac_program_url(base, catoid, m.group(1)))
    return out


def ac_pin_in_catalog(url: str | None, catoid: int | None, base: str | None = None) -> bool:
    """Whether a site_pages pin names a program page of the catalog being read: a preview_program address on the
    catalog's own host (base, the origin the road loads, when given) whose path is the program view itself and whose
    catoid is that catalog's. A pin written for last year's catalog (another catoid) names an archived page; a pin
    on another host that happens to carry the same catoid names another college's catalog (S742's second reader)."""
    u = urllib.parse.urlparse(url or "")
    m, c = AC_PROGRAM.search(url or ""), AC_CATOID.search(url or "")
    if not (m and c and catoid is not None and int(c.group(1)) == int(catoid)):
        return False
    if not u.path.lower().endswith("/preview_program.php"):
        return False          # the words sit in a query or a fragment of some other page
    if len(AC_CATOID.findall(url or "")) != 1:
        return False          # two catalog ids: the address does not say which catalog it reads
    return base is None or (u.hostname or "").lower() == (urllib.parse.urlparse(base).hostname or "").lower()


def ac_site_pins(pins: dict[str, dict], base: str | None, catoid: int | None) -> dict[str, dict]:
    """The college's site_pages pins as the Acalog road reads them (S742). A pin naming a program page of the
    catalog being read, on the catalog's own host, takes the address the road itself loads (ac_program_url: the
    catalog's own scheme and the print-friendly view), so a pin written with https, or without &print, still meets
    the page the capture read. Any other pin (another catalog's catoid, another host, an address that is no program
    page) is left as written and never queued, so site_pinned() refuses it as not read and the program reads no
    page: a pin never follows a program into a catalog nobody checked it against."""
    out = {}
    for cn, pin in pins.items():
        m = AC_PROGRAM.search(pin.get("url") or "")
        if base and m and ac_pin_in_catalog(pin.get("url"), catoid, base):
            pin = dict(pin, url=ac_program_url(base, int(catoid), m.group(1)))
        out[cn] = pin
    return out


def ac_queue_pins(urls: list[str], pins: dict[str, dict], base: str | None, catoid: int | None) -> list[str]:
    """The road's page list with each pinned page of the catalog being read added once, after the listed pages."""
    return urls + [pin["url"] for _, pin in sorted(pins.items())
                   if pin["url"] not in urls and base and ac_pin_in_catalog(pin["url"], catoid, base)]


def ac_program_navs(links: list[dict], base: str, catoid: int) -> list[str]:
    """The navigation pages whose names say programs, degrees or certificates."""
    out = []
    for ln in links or []:
        href, text = ln.get("href") or "", ln.get("text") or ""
        m, c = AC_NAV.search(href), AC_CATOID.search(href)
        if m and (not c or int(c.group(1)) == catoid) and AC_PROGRAM_NAV.search(text):
            u = "%s/content.php?catoid=%d&navoid=%s" % (base, catoid, m.group(1))
            if u not in out:
                out.append(u)
    return out


def ac_urls(reader, start: str, cache: dict, report: dict) -> list[str]:
    """Every program page of the catalog the start page serves."""
    front = P.load(reader, start, cache, False)
    links = front.get("links") or []
    base = ac_base(start, links)
    catoid = ac_catoid(links, start)
    if catoid is None and not start.rstrip("/").endswith("index.php"):
        front = P.load(reader, base + "/index.php", cache, False)
        links = front.get("links") or []
        base = ac_base(start, links)
        catoid = ac_catoid(links, start)
    report["acalog"] = {"base": base, "start_status": front.get("status"), "catoid": catoid,
                        "start_links": len(links)}
    if catoid is None:
        report["acalog"]["stopped"] = "the start page's links name no catalog id"
        return []
    # Read while the reader still shows the start page, before the site map loads.
    options = []
    try:
        options = reader.page.evaluate(AC_CATALOG_MENU_JS) or []
    except Exception as exc:
        report["acalog"]["catalog_menu_error"] = str(exc).splitlines()[0][:200] if str(exc) else type(exc).__name__
    year, year_from = ac_catalog_year(options, catoid, front.get("title") or "")
    report["acalog"].update(catalog_menu=[[o[0], o[1][:60], o[2]] for o in options][:12],
                            catalog_year_read=year, catalog_year_from=year_from)
    report["acalog"]["start_menu"] =[[(ln.get("text") or "")[:60], ln.get("href")] for ln in links
                                      if AC_NAV.search(ln.get("href") or "")][:40]
    sm = P.load(reader, "%s/sitemap.php?catoid=%d" % (base, catoid), cache, False)
    urls = ac_program_urls(sm.get("links") or [], base, catoid) if sm.get("access") == "ok" else []
    report["acalog"].update(sitemap_status=sm.get("status"), sitemap_access=sm.get("access"),
                            sitemap_programs=len(urls))
    navs = ac_program_navs(links, base, catoid)
    read = []
    for nav in navs[:AC_MAX_NAVS]:
        if len(urls) >= 0.5 * report.get("with_closed_list", 0) and sm.get("access") == "ok":
            break
        got = P.load(reader, nav, cache, False)
        nl = got.get("links") or []
        # What each menu held, so a catalog that lists its programs elsewhere says where (S389).
        read.append({"url": nav, "access": got.get("access"), "status": got.get("status"),
                     "title": (got.get("title") or "")[:80],
                     "links": len(nl), "sample": [[(ln.get("text") or "")[:50], ln.get("href")] for ln in nl
                                                  if re.search(r"poid|preview_|navoid|ent_oid", ln.get("href") or "")][:25]})
        urls += [u for u in ac_program_urls(nl, base, catoid) if u not in urls]
    # A site map or menu page that did not answer lost the programs it lists (pages_account()).
    failed = (1 if load_failed(sm) else 0) + sum(1 for r in read if r["access"] != "ok" and r.get("status") not in GONE)
    report["acalog"].update(program_navs=navs[:AC_MAX_NAVS], navs_read=len(read), navs=read, program_pages=len(urls),
                            listing_failed=failed)
    return urls


# ── A whole-catalog PDF (S403) ─────────────────────────────────────────────
# Sixteen colleges publish the catalog as one PDF and nothing else (the
# registry's single_pdf rows). The pilot read West LA's one program at a time
# (pick_pdf_pages); a college is the same read with the file fetched once.
# A catalog's course descriptions name a subject's codes page after page, so a
# page counts toward a program only when it names the program's title words
# (outside a contents line) or prints its control number: the program's own
# page does, and the description pages of a one-subject program, which can
# name more of its codes, mostly do not. Two S403 sessions wrote a reader
# each; this one is #2189's with the East LA session's signals folded in.
PDF_HEADING_CHARS = 120   # a line this long or shorter can be a program's heading
PDF_HEADING_BONUS = 5     # codes a heading naming title and award is worth
PDF_RUN_PAGES = 3         # pages after the start a program's list may continue onto
PDF_CN_BONUS = 10         # codes the program's own control number printed on the page is worth
PDF_LEADER = re.compile(r"\.{4,}|(?:\. ){4,}")   # a table of contents' dot leader
PDF_WRAP_CHARS = 40       # a next line this short can be a heading's wrapped tail
# A catalog that heads a section with the award's letters before the title: Cañada's prints
# "AS Business Assistant", then "CA Business Assistant" with the same courses a few pages on
# (S419; San Mateo's district catalogs share the style). AWARD_WORDS reads "AA-T" and "AS-T",
# never a bare "CA", "AS" or "AA", so the certificate's own page scored no higher than the A.S.
# page naming the same courses and the earlier page won: 11 of Cañada's 73 extractions placed no
# listed course, each handed a sibling's section. The letters count only at the line's start and
# only before a capitalized word, so a sentence opening "As the student..." names no award.
PDF_AWARD_PREFIX = {
    "coa": re.compile(r"^(?:CA|COA|C\.A\.)\s+[A-Z(]"),
    "as": re.compile(r"^(?:AS|A\.S\.)\s+[A-Z(]"),
    "aa": re.compile(r"^(?:AA|A\.A\.)\s+[A-Z(]"),
    "adt": re.compile(r"^(?:AA-T|AS-T|A\.A\.-T|A\.S\.-T|ADT)\s+[A-Z(]"),
    "bs": re.compile(r"^(?:BS|B\.S\.|BA|B\.A\.)\s+[A-Z(]"),
    "noncredit": re.compile(r"^(?:NC|NCC|CC)\s+[A-Z(]"),
}


# A department's list of its awards (American River's 2026-11-06 edition opens each department so:
# "A.A.-T. in Art History" / "A.A.-T. in Studio Art" / "A.A. in Art" / "Figure Study Certificate" /
# ... / "Sculpture Certificate" / "Dean: ..."; run 43134279776, S639). A line of that list names a
# program's title and award as fully as its own heading does, and the window opening there held a
# sibling's course table: picks opening on such a list rose from 31 to 89 and 22 records that passed
# placed nothing. A line reads as an award title when it is short and opens on an award's letters
# ("A.A. in", "AS-T in") or closes on a capital "Certificate" or "Degree" (any case after the capital,
# so an all-capitals heading counts); three or more in a row, none repeating another of the run, are a
# list. A title repeated below a list is the section's own heading. Prose that closes on a lower-case
# "degree" or "certificate" ("Students may earn a degree") is no title. College of the Desert's pypdf
# text prints the fi ligature ("Arborist Technician Certiﬁcate of Achievement"): it is folded first.
PDF_AWARD_TITLE = re.compile(r"^A\.?\s?[AS]\.?(?:\s?-\s?T\.?)?\s+in\s+[A-Z]"     # the letters, as printed
                             r"|\b(?:C(?i:ertificate)|D(?i:egree))(?:\s+(?i:of)\s+(?i:achievement|completion"
                             r"|competency|accomplishment))?\s*$")
PDF_AWARD_TITLE_CHARS = 90   # an award title in a list is a line this long or shorter
PDF_AWARD_LIST_RUN = 3       # this many award titles in a row are a list
PDF_LIGATURES = str.maketrans({"\ufb00": "ff", "\ufb01": "fi", "\ufb02": "fl", "\ufb03": "ffi", "\ufb04": "ffl"})
# How far after a department's list the reader looks for the program's own heading. American River's
# apprenticeship list on pdf page 153 heads sections as far as page 174 (run 43140065175, S640).
PDF_LIST_REACH = 30


def pdf_award_list_lines(lines: list[str]) -> set[int]:
    """The indexes of the lines that sit in a list of award titles."""
    out: set[int] = set()
    run: list[int] = []
    seen: set[str] = set()

    def close():
        if len(run) >= PDF_AWARD_LIST_RUN:
            out.update(run)
    for k, line in enumerate(lines):
        raw = line.strip().translate(PDF_LIGATURES)
        key = re.sub(r"\s+", " ", raw.lower())
        if raw and len(raw) <= PDF_AWARD_TITLE_CHARS and PDF_AWARD_TITLE.search(raw) and key not in seen:
            run.append(k)
            seen.add(key)
            continue
        close()
        run, seen = [], set()
        if raw and len(raw) <= PDF_AWARD_TITLE_CHARS and PDF_AWARD_TITLE.search(raw):
            # A title that repeats one of the run above it is a section heading: it opens no new run.
            continue
    close()
    return out


def pdf_heading(text: str, program: dict, skip_lists: bool = False) -> tuple[float, bool, int]:
    """(share of the title's words, whether the award is named, offset) for the
    page line that names the title most fully, the award breaking a tie.
    skip_lists passes over a department's list of award titles (pdf_award_list_lines),
    so a page that prints the list and then the program's own heading gives the heading."""
    tokens = P.title_tokens(program.get("title") or "")
    kind = P.award_kind(program.get("award"))
    pats = P.AWARD_WORDS.get(kind, [])
    prefix = PDF_AWARD_PREFIX.get(kind)
    best, pos = (0.0, False, -1), 0
    lines = (text or "").split("\n")
    listed = pdf_award_list_lines(lines) if skip_lists else set()

    def share_of(low: str) -> float:
        return sum(1 for w in tokens if re.search(r"\b" + re.escape(w) + r"\b", low)) / len(tokens)
    for k, line in enumerate(lines):
        # pypdf runs a heading into the paragraph after it ("Medical Assistant, Associate in Science
        # Degree (Academic Plan E002456C) A medical assistant interacts..."), so a line's opening is read.
        raw = line.strip()[:PDF_HEADING_CHARS]
        low = raw.lower()
        # A contents line ("Architectural Design ....... 2") names a program it does not hold.
        if low and tokens and not PDF_LEADER.search(low) and k not in listed:
            share = share_of(low)
            award = any(re.search(a, low) for a in pats) or bool(prefix and prefix.match(raw))
            # A long title wraps onto a short next line ("CA  Human Relations in the" / "Workplace",
            # Cañada p155; S419): the wrapped tail counts toward the title, the award stays the line's.
            if share < 1.0 and k + 1 < len(lines):
                tail = lines[k + 1].strip()
                if 0 < len(tail) <= PDF_WRAP_CHARS and k + 1 not in listed:
                    share = max(share, share_of(low + " " + tail.lower()))
            if (share, award) > best[:2]:
                best = (share, award, pos)
        pos += len(line) + 1
    return best


def pdf_control_number(text: str, cn: str | None) -> int:
    """Where the page prints the program's state control number, or -1. East LA
    heads each program "Basic Police Academy Preparation (Academic Plan E013343D)"
    for control number 13343, and no other page names that plan. Los Angeles Valley
    heads each one "(Program Code 061220, State Code 45216)" (page read 41140057846,
    S531): its Media Arts certificates went to their degrees' pages, whose heading
    names the same title, and extracted no course."""
    if not cn or not text:
        return -1
    m = re.search(r"(?:\b[A-Z]0*|plan\W{0,3}0*|control (?:number|no\.?)\W{0,3}0*|state code\W{0,3}0*)"
                  + re.escape(cn.lstrip("0"))
                  + r"(?:[A-Z]\b|(?![0-9A-Za-z]))", text, re.I)
    return m.start() if m else -1


def _titled(text: str, pats: list) -> bool:
    """Every title word on the page, outside its contents lines."""
    low = "\n".join(ln for ln in (text or "").lower().split("\n") if not PDF_LEADER.search(ln))
    return all(pt.search(low) for pt in pats)


# A course description's entry line: code, a dash, its title, its units in parentheses
# ("OLAD 7320 - Art for People with Memory Loss (0.0)", "TH A 170C - Advanced Shakespeare for Actors (3.0)").
PDF_DESC_ENTRY = re.compile(r"^\s*[A-Z]{1,6}(?: [A-Z]{1,3})?\s?[A-Z]?\d{1,4}[A-Z]{0,3}\s+[-–—]\s+\S.{1,110}?"
                            r"\(\d+(?:\.\d+)?(?:\s*[-–]\s*\d+(?:\.\d+)?)?\)", re.M)
PDF_DESC_ENTRIES = 2      # a page printing this many entry lines is course descriptions


def _descriptions(text: str) -> bool:
    """A page of course descriptions: it prints two or more entry lines."""
    return len(PDF_DESC_ENTRY.findall(text or "")) >= PDF_DESC_ENTRIES


def _clean_heading(text: str, head: tuple, courses: list[dict]) -> bool:
    """A heading naming title and award on a line that names none of the listed
    codes. A transfer degree's award words include a bare "transfer", so a course
    description line ("PHYS 4A General Physics ... Transfer: CSU, UC") reads as
    its heading; the program's own heading names no course (S407)."""
    if not (head[0] == 1.0 and head[1] and head[2] >= 0):
        return False
    line = text[head[2]:].split("\n", 1)[0][:PDF_HEADING_CHARS]
    return not P.find_codes(line, courses)


# Coursedog's whole-catalog PDF heads each program with its title and its program
# code, the code's prefix naming the award ("Biology - AS.BIO", "Studio Arts for
# Transfer (AA-T) - AAT.SART", "Sociology for Transfer (AA-T) - AAT-SOC", "Music -
# CT.MUS"). In Hartnell's 427 pages (S411) the title-and-codes picker took 33 of 101
# programs to the course-set reference pages at the back, or to a program the PDF
# does not print, and 12 more to a sibling award's page: an A.A., its certificate and
# its A.A.-T name the same courses. Where the catalog heads its programs so, a program
# is read from the heading that names it, and from no page when none does.
PDF_CODE_HEADING = re.compile(r"[ \t]+-\s+((AAT|AST|AA|AS|CT|NCCT|BS)[.\-][A-Z0-9]{2,}(?:\.[A-Z0-9]{2,})*)\b")
PDF_CODE_AWARD = {"AA": "aa", "AS": "as", "AAT": "adt", "AST": "adt", "CT": "coa", "NCCT": "noncredit", "BS": "bs"}
PDF_CODE_TRANSFER = re.compile(r"\bfor transfer\b", re.I)   # the code's prefix names the award
PDF_CODE_SHARE = 0.5      # a catalog heading this share of its listed programs with a code heads them all


def pdf_code_headings(pages: list[str]) -> list[dict]:
    """Every "Title - CODE" heading: its page, code, award kind, where it starts,
    and its title read from its own line and from the line before as well
    ("Computer Science and Info Systems-Computer \\nScience Option - AS.CISCS").
    pypdf can run two headings into one line ("Basic Computer Literacy - NCCT.BCL
    Workforce and Academic Readiness - NCCT.WAR"): a title starts after the last code."""
    out = []
    for i, txt in enumerate(pages):
        end = 0
        for m in PDF_CODE_HEADING.finditer(txt or ""):
            line = max(txt.rfind("\n", 0, m.start()) + 1, end)
            prev = max(txt.rfind("\n", 0, line - 1) + 1, end) if line > end else line
            out.append({"page": i, "code": m.group(1).replace("-", ".", 1), "kind": PDF_CODE_AWARD[m.group(2)],
                        "at": prev, "titles": [txt[line:m.start()].strip(),
                                               re.sub(r"\s+", " ", txt[prev:m.start()]).strip()]})
            end = m.end()
    return out


def pdf_code_match(head: dict, program: dict) -> tuple[float, float]:
    """heading_match() of the heading's better title reading, its award words set
    aside: the code's prefix names the award, so only the kinds must agree."""
    if head["kind"] != P.award_kind(program.get("award")):
        return 0.0, 0.0
    return max(heading_match({"h1": PDF_CODE_TRANSFER.sub(" ", t)}, program) for t in head["titles"])


def pdf_code_assign(programs: list[dict], pages: list[str]) -> dict[str, dict | None] | None:
    """{control number: the heading the program is read from, or None} where the
    catalog heads its programs with codes; None where it does not. A code goes to
    the programs whose title it names most fully, as page_winners() gives a page:
    two state records of one catalog program (Communication Studies and
    Communication Studies 2.0, both A.A.-T) share it, and Public Health Science
    loses Public Health's. A program that loses moves to its next heading. A
    code printed twice (Photography, under Art and again under its own name) is
    read where its pages name the most listed courses."""
    heads = pdf_code_headings(pages)
    listed = [p for p in programs if p["closed_list"]]
    if not listed or len({h["code"] for h in heads}) < PDF_CODE_SHARE * len(listed):
        return None
    by_code: dict[str, list[dict]] = {}
    for h in heads:
        by_code.setdefault(h["code"], []).append(h)
    ranked = {}
    for p in listed:
        scored = []
        for code, hs in by_code.items():
            s = max(pdf_code_match(h, p) for h in hs)
            if s[0] >= HIDDEN_HEADING_TITLE and s[1] >= HIDDEN_HEADING_OWN:
                scored.append((s, code))
        ranked[p["control_number"]] = [c for _, c in sorted(scored, reverse=True)]
    pos = {cn: 0 for cn in ranked}
    for _ in range(12):
        claims: dict[str, list[str]] = {}
        for cn, codes in ranked.items():
            if pos[cn] < len(codes):
                claims.setdefault(codes[pos[cn]], []).append(cn)
        moved = False
        for code, cns in claims.items():
            if len(cns) < 2:
                continue
            share = {cn: max(pdf_code_match(h, next(p for p in listed if p["control_number"] == cn))[0]
                             for h in by_code[code]) for cn in cns}
            top = max(share.values())
            for cn in cns:
                if share[cn] < top:
                    pos[cn] += 1
                    moved = True
        if not moved:
            break
    out: dict[str, dict | None] = {}
    for p in listed:
        cn, codes = p["control_number"], ranked[p["control_number"]]
        if pos[cn] >= len(codes):
            out[cn] = None
            continue
        hs = by_code[codes[pos[cn]]]
        out[cn] = max(hs, key=lambda h: (len(P.find_codes("\n".join(pages[k] for k in _pdf_run(pages, h["page"],
                                                                                              p["closed_list"])),
                                                         p["closed_list"])), -h["page"]))
    return out


def _pdf_run(pages: list[str], best: int, courses: list[dict]) -> list[int]:
    """The page and those after it, up to PDF_RUN_PAGES, while they name listed codes."""
    run = [best]
    for j in range(best + 1, min(best + 1 + PDF_RUN_PAGES, len(pages))):
        if not P.find_codes(pages[j], courses):
            break
        run.append(j)
    return run


def _pdf_pick(pages: list[str], program: dict, courses: list[dict]) -> tuple[list[int], int, tuple, bool]:
    """(run of page indexes, where the first prints the control number, its
    heading, whether it passed the title gate) for the program, or an empty
    run. The highest-scoring page whose run covers the list wins; a page that
    scores high on a printed control number but names too few listed codes
    gives way. Pierce prints numbers away from the program's page, and the
    bonus alone took 80 of its 194 picks to pages that fail the share (S403).
    Among pages whose run covers the list, one whose clean heading names the
    title and award, or that prints the control number, comes first; then one
    that is not course descriptions; then the rest. A one-subject program's
    course descriptions name more of its codes than its own page does. At City
    College of San Francisco 53 of 55 picks placing no listed course had no
    heading, against 2 of 183 that had one, and most opened on description
    entries (S407)."""
    memo: dict[int, bool] = {}
    plain, listed = _pdf_pick_once(pages, program, courses, False, memo)
    if not listed:
        return plain
    # A page whose best line sits in a department's list of award titles (S639). The list earns no
    # heading, and the pick is made again; the new pick stands only while its window names at least
    # as many of the program's listed courses as the pick it replaces (S640: American River's
    # Acoustical Installer Apprenticeship A.A. 39057 kept its list page's run [153, 154, 155] at
    # coverage 1.0, where passing over the list left page 155 alone at 0.562).
    skipped, _ = _pdf_pick_once(pages, program, courses, True, memo)
    if skipped[0] != plain[0] and _run_named(pages, skipped[0], courses) < _run_named(pages, plain[0], courses):
        return plain
    return skipped


def _run_named(pages: list[str], run: list[int], courses: list[dict]) -> int:
    """How many of the listed courses a run of pages names."""
    return len(P.find_codes("\n".join(pages[k] for k in run), courses))


def pdf_heading_elsewhere(pages: list[str], i: int, program: dict, courses: list[dict]) -> bool:
    """Whether the program's own heading, title and award on a line naming no listed course and outside
    any list of award titles, is printed below the list on page i or on one of the PDF_LIST_REACH pages
    after it. A department's list names awards whose sections follow it (American River's Art list on
    pdf page 308, Sculpture Certificate's own heading on 314). A program's own stacked headings ("Accounting,
    Associate in Science Degree" / "Accounting Certificate of Achievement" / "Bookkeeping Certificate of
    Achievement", the shared course table on the next page) are printed nowhere else, and they stay its heading."""
    for j in range(i, min(len(pages), i + 1 + PDF_LIST_REACH)):
        if _clean_heading(pages[j], pdf_heading(pages[j], program, skip_lists=True), courses):
            return True
    return False


def _in_list(txt: str, head: tuple) -> bool:
    """The heading's line sits in a list of award titles."""
    return head[2] >= 0 and txt.count("\n", 0, head[2]) in pdf_award_list_lines(txt.split("\n"))


def _pdf_pick_once(pages: list[str], program: dict, courses: list[dict], skip_lists: bool,
                   memo: dict[int, bool]) -> tuple[tuple[list[int], int, tuple, bool], bool]:
    """_pdf_pick()'s pick, with or without passing over a department's list, and whether a page's best
    line sat in such a list (a page naming none of the listed courses, the program's own heading printed
    elsewhere: pdf_heading_elsewhere)."""
    tokens = P.title_tokens(program.get("title") or "")
    pats = [re.compile(r"\b" + re.escape(w) + r"\b") for w in tokens]
    cn = program.get("control_number")
    cands, listed = [], False
    for i, txt in enumerate(pages):
        at = pdf_control_number(txt, cn)
        titled = bool(pats) and _titled(txt, pats)
        if at < 0 and not titled:
            continue
        n = len(P.find_codes(txt, courses))
        head = pdf_heading(txt, program)
        if not n and _in_list(txt, head) and (memo[i] if i in memo else
                                              memo.setdefault(i, pdf_heading_elsewhere(pages, i, program, courses))):
            listed = True
            if skip_lists:
                # The list earns no heading. The program's own heading further down the page still does.
                head = pdf_heading(txt, program, skip_lists=True)
        if not n:
            # A section whose heading closes one page and whose list opens the next (Cañada's "AS-T
            # Mathematics 2.0" on p215, its courses on p216; "AA  Ethnic Studies" p183/184; S419): the
            # heading page leads when its clean heading names the program and the award and the page
            # after it names listed codes; the run and the coverage test then read both. Before this,
            # the picker took the course availability table that named the codes (p127, p95).
            if not (_clean_heading(txt, head, courses) and i + 1 < len(pages) and P.find_codes(pages[i + 1], courses)):
                continue
            n = _run_named(pages, _pdf_run(pages, i, courses), courses)
        s = n + (PDF_HEADING_BONUS if head[0] == 1.0 and head[1] else 0) + (PDF_CN_BONUS if at >= 0 else 0)
        clean = _clean_heading(txt, head, courses) or at >= 0
        cands.append((s, -i, i, at, head, titled, 0 if clean else 1 if not _descriptions(txt) else 2))
    if not cands:
        return (list(P.pick_pdf_pages(pages, program, courses) or []), -1, (0.0, False, -1), False), listed
    cands.sort(reverse=True)

    def run_from(best: int) -> list[int]:
        return _pdf_run(pages, best, courses)
    for worst in (0, 1, 2):
        for _, _, i, at, head, titled, rank in cands:
            if rank > worst:
                continue
            run = run_from(i)
            if P.coverage(P.find_codes("\n".join(pages[k] for k in run), courses), courses) >= P.ACCEPT_SHARE:
                return (run, at, head, titled), listed
    _, _, i, at, head, titled, _ = cands[0]
    return (run_from(i), at, head, titled), listed


def pdf_opens_on_list(pages: list[str], run: list[int], cn_at: int, head: tuple, program: dict,
                      courses: list[dict]) -> bool:
    """A window that opens on a department's list of award titles: its first page names none of the
    listed courses, its heading line sits in the list, and the program's own heading is printed elsewhere
    (pdf_heading_elsewhere). The picker keeps such a window only when passing over the list named fewer
    listed courses; a passing record read from such a window is held (held(): held_opens_on_list)."""
    if not run or cn_at >= 0 or P.find_codes(pages[run[0]], courses):
        return False
    return _in_list(pages[run[0]], head) and pdf_heading_elsewhere(pages, run[0], program, courses)


def pdf_program_pages(pages: list[str], program: dict, courses: list[dict]) -> list[int]:
    """The run of PDF pages holding the program: among the pages that carry
    every title word or print its control number, the one naming the most
    listed codes (a heading naming title and award, and the control number,
    count extra), then the pages after it while they still name listed codes
    (a table across pages). When no page qualifies, the pilot's picker."""
    return _pdf_pick(pages, program, courses)[0]


def heading_above(txt: str, start: int, conf: dict | None, courses: list[dict]) -> int:
    """Where the cut at the control number's line starts once it keeps the heading printed above
    that line (Los Angeles City, S639: 'Business Administration' / 'Associate of Arts (AA) Degree' /
    'Major Units: 39  T otal Units: Minimum of 60' / '(State Code: 02718; ...)', the heading on
    the page's first lines; the cut at the State Code line dropped the title and the degree total
    the college's reconcile steps read). Only a college whose reconcile entry names
    heading_above_code: at most its `lines` lines up, never a line its `stop` names (the running
    header) and never a line naming a listed course, so the codes the text finds stay the same."""
    if not conf or not conf.get("lines"):
        return start
    stop = re.compile(conf["stop"]) if conf.get("stop") else None
    s = start
    for _ in range(int(conf["lines"])):
        if s <= 0:
            break
        prev = txt.rfind("\n", 0, s - 1) + 1
        line = txt[prev:s - 1]
        if not line.strip() or (stop and stop.search(line)) or P.find_codes(line, courses):
            break
        s = prev
    return s


# ── A program's own page, named by its college's reconcile entry (S650) ──────────────────────────────
# Cosumnes River's capture of 2026-10-17 read Psychology AA-T 30566 from PDF p.552 and History AA-T
# 33072 from p.404, the pages the reading and the Cal-GETC evidence quote. Reconcile 43521338550's fresh
# capture of the same hand-filed file (its sha256 pinned) took 30566 to pp.467-470, a page naming
# "History, Psychology or Sociology AA-T" as another degree, and 33072 to pp.94-96, the Cal-GETC pattern
# page, so neither took the statewide 34 (calgetc_apply_plan.json, waiting.own_pages). A regex over free
# catalog text is what failed three review rounds (p-gate-free-text-reading-per-college-s644), so the
# page is named per program in the college's entry (pdf_pages), with the words the filed capture opened
# on there, and it binds only while the file prints those words on that page and every title word.
def pdf_pinned_heading(pages: list[str], program: dict, pin: dict | None) -> tuple[dict | None, str | None]:
    """(the heading pdf_best reads the program from, or None; why a pin was refused, or None). pin is the
    college's pdf_pages entry for the program: its PDF page (1-based) and the words the program's text opens
    on there. The window opens at the start of the line carrying the words, read as the page prints them
    with any run of white space between them; a page missing the words or a title word binds nothing.

    A pin may name `through`, the last PDF page (1-based) of the program's section, when the section runs across a
    page break (S703, d-clovis-through-pin-to-followup-s703): the words still sit on the pinned page, the title
    words may print anywhere from the pinned page through `through` (Clovis 33432's core page p.106 lacks
    "Entrepreneur", which p.107 prints), and pdf_best reads the pinned page through `through` and no page after it,
    even where one names no listed course (Clovis 33492's total prints on p.149). `through` is at most
    PDF_RUN_PAGES past the pin, never before it and never past the file; outside that the pin binds nothing. A pin
    without `through` reads as before.

    A pin may name `until` (S714, d-rios-until-pin-s714), the words the next section opens on: the window through
    `through` holds whatever else those pages print (Sacramento City prints its Mechanical Systems Technician
    certificate on p.526 below the Mechanical-Electrical Technology degree's tail, and the Mechanical-Electrical
    Technology certificate on p.527 below the Mechanical Systems Technician's outcomes), so the window ends at the
    start of the line carrying the `until` words, the first place they print after the opening words, on the
    pinned page through `through` (the pinned page alone without it). The page they print on becomes the window's
    last page (head["until"] = {"page", "at"}), and the title words must print inside the window. A person named
    both ends, so pdf_best cuts at both without its kept-codes guard (the S680 guard leaves the window open at the
    page's top when the lines above the heading name listed codes, Cosumnes River's 04614 and 04602). `until`
    words that print nowhere in the window bind nothing. A pin without `until` reads as before.

    A pin may name `printed_title` (S714), the title as the catalog prints it where it drops a prefix of the state's
    (Cosumnes River's "A.S. in Web Developer" for the state's "CIS - Web Developer"): its words stand in for the
    state title's in the title check, and they must be the state title's words with some dropped, never one added."""
    if not pin:
        return None, None
    i = int(pin.get("page") or 0) - 1
    words = (pin.get("words") or "").split()
    if not (0 <= i < len(pages)) or not words:
        return None, "the pinned page is not in the file"
    last = i
    if pin.get("through") is not None:
        try:
            last = int(pin["through"]) - 1
        except (TypeError, ValueError):
            return None, "the pin's through (%r) is not a page number" % (pin["through"],)
        if not (i <= last <= i + PDF_RUN_PAGES):
            return None, "the pin's through (p.%d) is not from p.%d to p.%d" % (last + 1, i + 1, i + 1 + PDF_RUN_PAGES)
        if last >= len(pages):
            return None, "the pin's through (p.%d) is past the file's last page (p.%d)" % (last + 1, len(pages))
    m = re.search(r"\s+".join(re.escape(w) for w in words), pages[i] or "")
    if not m:
        return None, "the quoted words are not on PDF page %d" % (i + 1)
    at = pages[i].rfind("\n", 0, m.start()) + 1
    tokens = P.title_tokens(program.get("title") or "")
    if pin.get("printed_title") is not None:
        # The title as the catalog prints it, where it drops the state title's prefix (S714: Cosumnes River prints
        # "A.S. in Web Developer" for the state's "CIS - Web Developer"). Its words stand in for the state's in the
        # title check, and they may only drop words of the state's title, never add one.
        printed = P.title_tokens(str(pin.get("printed_title") or ""))
        if not printed or not set(printed) <= set(tokens):
            return None, "the pin's printed_title (%r) is not the state's title with words dropped" % (pin["printed_title"],)
        tokens = printed
    pats = [re.compile(r"\b" + re.escape(w) + r"\b") for w in tokens]
    until = (pin.get("until") or "").split() if isinstance(pin.get("until"), str) else None
    if pin.get("until") is not None and not until:
        return None, "the pin's until (%r) names no words" % (pin["until"],)
    end = None
    if until:
        ux = re.compile(r"\s+".join(re.escape(w) for w in until))
        for j in range(i, last + 1):
            mu = ux.search(pages[j] or "", m.end() if j == i else 0)
            if mu:
                end = (j, (pages[j] or "").rfind("\n", 0, mu.start()) + 1)
                break
        if end is None:
            return None, ("the pin's until words are not on PDF page %d after its words" % (i + 1) if last == i else
                          "the pin's until words are not on PDF pages %d through %d after its words" % (i + 1, last + 1))
        last = end[0]
        if end[0] == i and end[1] <= at:
            return None, "the pin's until words open on the line its words open on (PDF page %d)" % (i + 1)
        span = "\n".join(((pages[j] or "")[at if j == i else 0:end[1] if j == end[0] else None])
                         for j in range(i, last + 1))
    else:
        span = "\n".join(pages[j] or "" for j in range(i, last + 1))
    if not pats or not _titled(span, pats):
        if end is not None:
            return None, "the window from the pin's words to its until words does not print every title word"
        return None, ("PDF page %d does not print every title word" % (i + 1) if last == i else
                      "PDF pages %d through %d do not print every title word" % (i + 1, last + 1))
    head = {"page": i, "at": at, "pinned": True}
    if last > i or end is not None:
        head["through"] = last
    if end is not None:
        head["until"] = {"page": end[0], "at": end[1]}
    return head, None


# ── A catalog that prints the control number AFTER its program (S644; rebuilt S645) ───────────────
# Santiago Canyon's 2026-2027 PDF closes each program with "Control Number: N" and opens the next
# program on the following line ("Control Number: 11856" / "Biology, AS-T" / "A.S. Degree for
# Transfer"). pdf_best() cut the page from the number's line, the habit of catalogs that print the
# number at the heading, so 29 of the college's windows opened on the program printed next: Biology
# A.S. 11856 held the Biology AS-T, and Economics AA 11943 and Sociology AA 11947 passed holding their
# AA-T's requirements (COBIx, #3194 comment 6841001207).
#
# The reading is gated per college (p-gate-free-text-reading-per-college-s644): a college's reconcile
# entry names pdf_numbers_after, with the votes that are its evidence, and only there does pdf_best
# take the block that ENDS at a program's own number line (pdf_after_window), and then only when that
# block opens on the program's own heading. Anything else goes to the heading picker, as before, and
# its window is refused only when the first number line at or after its heading is ANOTHER listed
# program's (pdf_closed_by). pdf_numbers_after measures the habit in every PDF and switches nothing:
# capture_pdf files its votes, a flag where a gated college's votes disagree, and a lead
# (numbers_after_suspected) where an ungated college's votes say after (S645 review of #3201).
# Decision 13 (S645, from the proof capture: 182 after, 0 before, and 17 passing programs refused
# because a section header or a banner pushed the title out of reach): where the votes are uniform
# (pdf_uniform), a block binds by its number line alone, refused only when its first strict heading
# is another listed program's; a block naming no program binds with an after_unnamed note.
PDF_CN_LINE = re.compile(r"(?im)^[ \t]*(?:program[ \t]+)?control[ \t]+(?:number|no\.?|#)[ \t]*:?[ \t]*0*(\d{3,6})(?![\w])")
PDF_AFTER_VOTES = 3       # number lines that must show the habit before the votes read as after
PDF_NAME_REACH = 40       # characters past a title's own length a heading is read in, after a number line
PDF_RUNNING_TOP = 6       # a page's first non-empty lines a running header is looked for in
PDF_RUNNING_PAGES = 3     # a line shape at the top of this many pages is a running or section header
PDF_UNIFORM_AFTER = 20    # after votes, with no before vote, that bind a gated catalog by the number line alone
PDF_JUDGED_CHARS = 160    # characters of a judged block the capture account keeps


def pdf_text_names(text: str, program: dict, strict: bool = False) -> bool:
    """The text, from its start, names the program: every title word within the title's length and
    PDF_NAME_REACH, and an award type that is the program's (strict) or none that is another's. The
    award types are the scorer's heading_award_types (one copy), read with the program's own title
    set aside (Irvine Valley's "Chemistry for UC" is an A.S., and its heading's "for UC Transfer"
    names no transfer degree)."""
    from _program_requirements_score import heading_award_types, award_type, DEGREE_TYPES
    title = program.get("title") or ""
    tokens = P.title_tokens(title)
    if not tokens:
        return False
    head = (text or "").lstrip(" \t\n)]:;,.")[:len(title) + PDF_NAME_REACH]
    have = set(re.findall(r"[a-z0-9]+", head.lower()))
    if not all(t in have for t in tokens):
        return False
    names, filed = heading_award_types(head, title), award_type(program.get("award"))
    if strict:
        return filed is not None and filed in names
    return not names or filed is None or filed in names or ("degree" in names and filed in DEGREE_TYPES)


def pdf_running_lines(pages: list[str]) -> set[str]:
    """The line shapes (_furniture_key: numbers set aside) printed among the first PDF_RUNNING_TOP
    non-empty lines of PDF_RUNNING_PAGES pages or more: the running header ("92 / Credit Programs",
    "sccollege.edu", "College Catalog 2026/27" at Santiago Canyon) and a section's own header
    ("Non-Credit Programs / 267" on its two dozen pages; decision 13), which a block opening at a
    page's top reads past before its heading. A line read so is only ever passed over at a block's
    opening, never removed from its text."""
    count: dict[str, int] = {}
    for txt in pages:
        top = [ln for ln in (txt or "").split("\n") if ln.strip()][:PDF_RUNNING_TOP]
        for key in {_furniture_key(ln) for ln in top}:
            count[key] = count.get(key, 0) + 1
    return {k for k, n in count.items() if n >= PDF_RUNNING_PAGES}


def _opening(text: str, running: set[str]) -> str:
    """The text from its first line that is no page mark, no blank line and no running header."""
    lines = (text or "").split("\n")
    k = 0
    while k < len(lines) and (not lines[k].strip() or PAGE_MARK.match(lines[k].strip())
                              or _furniture_key(lines[k]) in running):
        k += 1
    return "\n".join(lines[k:])


def _cn(s) -> str:
    return str(s or "").lstrip("0")


def pdf_uniform(votes: dict | None) -> bool:
    """The votes show every number printed after its program: no before vote and PDF_UNIFORM_AFTER after.
    A number printed at its own heading casts a before vote (its own heading follows it), so a mixed
    catalog never reads as uniform (decision 13; round 1's finding 4)."""
    return bool(votes) and votes.get("before") == 0 and (votes.get("after") or 0) >= PDF_UNIFORM_AFTER


def pdf_after_context(pages: list[str], programs: list[dict], votes: dict | None = None) -> dict:
    """What a gated reading needs once a catalog: the college's own program list by control number
    (pdf_closed_by and pdf_block_headings read only them), the running header
    (pdf_running_lines), and whether the votes are uniform (pdf_uniform: the block is then bound by
    its number line alone)."""
    return {"by_cn": {_cn(p.get("control_number")): p for p in programs if p.get("control_number")},
            "running": pdf_running_lines(pages), "uniform": pdf_uniform(votes)}


def _follow(pages: list[str], j: int, end: int, running: set[str]) -> str:
    """What follows a number line: the rest of its page, or the next page's opening when the line
    ends its page (a number at a page's foot still votes; review of #3201, finding 12)."""
    rest = _opening(pages[j][end:], running)
    if not rest.strip() and j + 1 < len(pages):
        rest = _opening(pages[j + 1], running)
    return rest


def pdf_numbers_after(pages: list[str], programs: list[dict]) -> dict:
    """A MEASUREMENT of whether the catalog prints each program's control number after the program;
    it switches no reading (the reconcile entry does). A number line followed at once by another
    program's heading (title and award), or by its own title under another award type, votes after;
    one followed by its own program's heading votes before. after_mode: PDF_AFTER_VOTES or more after
    votes and more than twice the before votes."""
    ctx = pdf_after_context(pages, programs)
    by_cn, running = ctx["by_cn"], ctx["running"]
    votes = {"after": 0, "before": 0}
    for j, txt in enumerate(pages):
        for m in PDF_CN_LINE.finditer(txt or ""):
            own = by_cn.get(_cn(m.group(1)))
            if not own:
                continue
            follow = _follow(pages, j, m.end(), running)
            mine = pdf_text_names(follow, own)
            crossed = not mine and pdf_text_names(follow, dict(own, award=None))
            other = crossed or any(p is not own and pdf_text_names(follow, p, strict=True) for p in by_cn.values())
            if mine and not other:
                votes["before"] += 1
            elif other and not mine:
                votes["after"] += 1
    votes["after_mode"] = votes["after"] >= PDF_AFTER_VOTES and votes["after"] > 2 * votes["before"]
    return votes


def pdf_after_block(pages: list[str], j: int, start: int, end: int, reach: int = PDF_RUN_PAGES,
                    running: set[str] | None = None) -> list[tuple[int, int, int]]:
    """(page, from, to) slices of the program whose number line runs from `start` to `end` on page j,
    in page order: back from the number, which the block keeps, to the end of the previous number
    line, at most `reach` pages back. A slice holding nothing but blank lines or the running header is
    dropped, so the block's first page is a page it prints on (review of #3201, finding 7). Every
    number line delimits, listed or not (a stale number still ends a block); the same number printed
    again with nothing between is one line (decision 14; round 2, finding 4)."""
    running = running or set()
    own_m = PDF_CN_LINE.search(pages[j], start, end)
    own = _cn(own_m.group(1)) if own_m else None
    segs, k, stop, cut, got = [], j, start, end, False
    while True:
        prev = None
        for m in PDF_CN_LINE.finditer(pages[k], 0, stop):
            prev = m
        if prev and own and _cn(prev.group(1)) == own and not got \
                and not _opening(pages[k][prev.end():stop], running).strip():
            stop = prev.start()
            continue
        if prev:
            segs.insert(0, (k, prev.end(), cut))
            break
        segs.insert(0, (k, 0, cut))
        got = got or bool(_opening(pages[k][0:stop], running).strip())
        if k == 0 or j - k >= reach:
            break
        k -= 1
        stop = cut = len(pages[k])
    return [s for s in segs if _opening(pages[s[0]][s[1]:s[2]], running).strip()]


def _judged(text: str, running: set[str]) -> str:
    """The first characters of what a reading judged, past page marks and the running header, whitespace
    folded: what the capture account shows a person who checks a refusal without the PDF (decision 13)."""
    return re.sub(r"\s+", " ", _opening(text, running)).strip()[:PDF_JUDGED_CHARS]


PDF_COURSE_LINE = re.compile(r"^[A-Z]{2,5}\s?\d")
PDF_HEADING_CODE_END = re.compile(r"[,–—-]\s*[A-Za-z][A-Za-z.+\-]{0,6}\s*$")


def _heading_shaped(line: str, nxt: str) -> bool:
    """A line that reads as a program's heading, whatever program it names: short, no course code at its
    start, no sentence, some word that names a program (the scorer's heading_content_words), and an award
    type, either at the line's end after a comma or dash ("Paralegal Studies, AA") or on the next line
    alone ("A.A. Degree"). Decision 15 reads such lines inside a block."""
    from _program_requirements_score import heading_award_types, heading_content_words
    s = (line or "").strip()
    if not s or len(s) > PDF_HEADING_CHARS or PDF_COURSE_LINE.match(s) or s.endswith(".") \
            or not heading_content_words(s):
        return False
    if PDF_HEADING_CODE_END.search(s) and heading_award_types(s):
        return True
    if _split_heading(s)[1]:
        return True   # "Real Estate, Certificate of Achievement", "Accounting - A.S. Degree" (round 4)
    n = (nxt or "").strip()
    return bool(n) and len(n) <= 60 and bool(heading_award_types(n)) and not heading_content_words(n)


PDF_AWARD_TAIL = re.compile(r"(?:[\s,–—-]+(?:A\.?\s?[AS]\.?(?:[\s-]*T)?|CA|CC|COM|CN|CP|NC|Cert)\.?)$", re.I)
PDF_AWARD_SEP = re.compile(r"\s*[,–—]\s*|\s+-\s+")
CERT_KEYS = frozenset({"ca", "cc", "com", "cp", "nc"})


def _award_keys(text: str | None, own: bool = False) -> set[str]:
    """The exact awards a heading's award words or a state record's award name (decision 17, round 4):
    aa, as, aat, ast; ca (Achievement), cc (Completion), com (Competency), cp (Proficiency), nc
    (Noncredit). AA is not AS, and a Certificate of Achievement is not CC. A bare "Cert" is any
    certificate; the state's "Noncredit program" is any noncredit certificate (cc, com or nc).
    own (pdf_own_heading's award test alone, S647): a bare "Certificate" is any certificate too, and the
    transfer letters run together ("AAT", "AST") read as written apart; every other reader keeps main's
    keys, so neither makes a line heading-shaped (review of #3214, findings 1 and 4)."""
    t = (text or "").strip().lower()
    if not t:
        return set()
    out = set()
    transfer = bool(re.search(r"\bfor\s+transfer\b|-\s*t\b|\ba\.?\s?[as]\.?\s*t\b|\ba\.?\s?[as]\.?t\.?(?![a-z])", t))
    run = r"(?:\b|(?=t\b))" if own else r"\b"
    arts = re.search(r"\ba\.?\s?a" + run + r"\.?|\bassociate\s+(?:of|in)\s+arts\b", t)
    sci = re.search(r"\ba\.?\s?s" + run + r"\.?|\bassociate\s+(?:of|in)\s+science\b", t)
    if arts:
        out.add("aat" if transfer else "aa")
    if sci:
        out.add("ast" if transfer else "as")
    for key, pat in (("ca", r"\bcertificate\s+of\s+achievement\b|\bca\b"), ("cc", r"\bcertificate\s+of\s+completion\b|\bcc\b"),
                     ("com", r"\bcertificate\s+of\s+competency\b|\bcom\b"),
                     ("cp", r"\bcertificate\s+of\s+proficiency\b|\bcp\b"), ("nc", r"\bnoncredit\s+certificate\b|\bnc\b")):
        if re.search(pat, t):
            out.add(key)
    if re.search(r"^noncredit\s+program\b", t):
        out |= {"cc", "com", "nc"}
    if re.fullmatch(r"cert\.?|certificate", t) if own else re.fullmatch(r"cert\.?", t):
        out |= CERT_KEYS
    return out


def _split_heading(s: str | None) -> tuple[str, str]:
    """(name, award words) of a heading: a trailing abbreviation ("Biology, AS", "Geography AA-T"), else
    the last comma or spaced dash whose right side reads as an award alone ("Real Estate, Certificate of
    Achievement", "Accounting - A.S. Degree"); ("line", "") when no award stands on the line."""
    s = (s or "").strip()
    m = PDF_AWARD_TAIL.search(s)
    if m and m.start() > 0:
        return s[:m.start()], s[m.start():].strip(" ,–—-")
    for mm in reversed(list(PDF_AWARD_SEP.finditer(s))):
        right = s[mm.end():]
        if mm.start() > 0 and len(right) <= 60 and _award_keys(right) and not re.search(r"[a-z]{3,}", re.sub(
                r"(?i)\b(?:certificate|achievement|completion|competency|proficiency|noncredit|degree|associate|"
                r"arts|science|for|transfer|of|in)\b", "", right).lower()):
            return s[:mm.start()], right
    return s, ""


def _title_words(s: str | None, keep_hyphen: bool = False) -> list[str]:
    """A title's words in order: case and punctuation set aside, "&" read as "and", and a word the catalog
    hyphenated at a line's end rejoined ("Certi- fied"); keep_hyphen reads that hyphen as the title's own
    ("Pre-" over "Engineering, AS" is "Pre-Engineering", S647)."""
    s = (s or "").lower()
    if not keep_hyphen:
        s = re.sub(r"(?<=[a-z])- (?=[a-z])", "", s)
    return re.findall(r"[a-z0-9]+", s.replace("&", " and "))


def _torn_head(s: str) -> bool:
    """A line that ends in a hyphen and reads as a heading's head: short (PDF_WRAP_CHARS), opening on a
    capital, no course code, and some word that names a program ("Pre-", "Apprenticeship Carpentry,
    Mill-"); a sentence wrapping mid-word ("hands-on skills in a co-") is not (review of #3214, finding 3)."""
    from _program_requirements_score import heading_content_words
    s = (s or "").strip()
    small = {"a", "an", "and", "as", "at", "for", "in", "of", "on", "or", "the", "to", "with"}
    titled = all(w[:1].isupper() or w.lower() in small for w in re.findall(r"[A-Za-z][A-Za-z']*", s))
    return (bool(re.search(r"[A-Za-z]-$", s)) and len(s) <= PDF_WRAP_CHARS and s[:1].isupper() and titled
            and not PDF_COURSE_LINE.match(s) and bool(heading_content_words(s)))


def _wrap_head_ok(upper: str, title: str) -> bool:
    """Decision 18's wrapped heading, S647: a line above that ends a sentence ("... in Commercial.") is
    prose, never the head of a wrapped heading, unless the title itself carries that word with its
    period ("U.S.")."""
    s = (upper or "").strip()
    if not s or s[-1] not in ".!?;":
        return True
    return s.split()[-1].lower() in (title or "").lower().split()


PDF_BARE_CERT = re.compile(r"^(.*\S)(?:\s*[,–—]\s*|\s+-\s+)Certificate\s*$", re.I)
PDF_RUN_TOGETHER = re.compile(r",\s*A\.?\s?[AS]T\.?\s*$", re.I)


def _peers(program: dict, peers: dict | None) -> list[dict]:
    """The college's other listed programs (by_cn without this one)."""
    me = _cn(program.get("control_number"))
    return [p for cn, p in (peers or {}).items() if cn != me]


def pdf_own_heading(line: str, nxt: str, program: dict, peers: dict | None = None) -> bool:
    """Decision 17: a heading-shaped line is the program's own only when its name is the program's full
    title (the words in order, case, punctuation and "&" set aside, a trailing award on either read as
    the award) and its award is the program's own award (_award_keys: AA is not AS). The award stands on
    the line ("Art History, AA" names "Art History", never "Art") or on the next line alone. Never a token
    subset. A state award the keys cannot read falls back to the scorer's award type.
    S647 and its review (peers: the college's list by control number, when the caller has it): "AAT" and
    "AST" run together count only after a comma ("Spanish, AAT", never "Astronomy - AST"); a bare
    "Certificate" is any certificate of the title, and nobody's own heading where the college lists two
    certificates of that title; an end-of-line hyphen read either way ("Pre- Law") is nobody's own where
    the college lists the other reading as a distinct title ("Prelaw" beside "Pre-Law")."""
    from _program_requirements_score import heading_award_types, award_type
    title = program.get("title") or ""
    name, words = _split_heading(line)
    bare = False
    if not words:
        m = PDF_BARE_CERT.match((line or "").strip())
        if m:
            name, words, bare = m.group(1), "Certificate", True
        else:
            words = (nxt or "").strip()
    want = _title_words(_split_heading(title)[0])
    soft, hard = _title_words(name), _title_words(name, keep_hyphen=True)
    if not want or want not in (soft, hard):
        return False
    others = _peers(program, peers)
    if soft != hard:
        other = hard if want == soft else soft
        if any(_title_words(_split_heading(p.get("title") or "")[0]) == other for p in others):
            return False
    if bare and any(_title_words(_split_heading(p.get("title") or "")[0]) == want
                    and _award_keys(p.get("award")) & CERT_KEYS for p in others):
        return False
    own = bare or PDF_RUN_TOGETHER.search((line or "").strip()) is not None
    filed = _award_keys(program.get("award"))
    if filed:
        return bool(filed & _award_keys(words, own=own))
    kind = award_type(program.get("award"))
    return kind is not None and kind in heading_award_types(words, title)


def pdf_block_headings(text: str, program: dict, ctx: dict) -> list[tuple[int, bool, str | None]]:
    """(offset, own, listed number) for each heading-shaped line in a block, page marks and the running
    header passed over: own, the program's own heading (pdf_own_heading: its full title and its own award
    type, decision 17); else the listed program whose strict heading it is, or None for a heading no
    listed program's matches."""
    running, by_cn = ctx.get("running") or set(), ctx.get("by_cn") or {}
    toks = ctx.get("tokens")
    if toks is None:
        toks = ctx["tokens"] = {cn: set(P.title_tokens(p.get("title") or "")) for cn, p in by_cn.items()}
    lines = (text or "").split("\n")
    content = [k for k, ln in enumerate(lines)
               if ln.strip() and not PAGE_MARK.match(ln.strip()) and _furniture_key(ln) not in running]
    offs, pos = [], 0
    for ln in lines:
        offs.append(pos)
        pos += len(ln) + 1
    out = []
    for i, k in enumerate(content):
        nxt = lines[content[i + 1]] if i + 1 < len(content) else ""
        if not _heading_shaped(lines[k], nxt):
            # "X, Certificate" is not heading-shaped (main's keys): it counts only as the program's own
            # heading, so body text naming another certificate leaves the block as it was (review of #3214).
            if PDF_BARE_CERT.match(lines[k].strip()) and pdf_own_heading(lines[k], nxt, program, by_cn):
                out.append((offs[k], True, None))
            continue
        rest = "\n".join(lines[k:k + 6])
        # A line under a short title-shaped line that ends in a hyphen ("Pre-" over "Engineering, AS") is
        # that word's tail, never a heading alone (S647); a sentence's hyphen ("skills in a co-") is not.
        torn = i > 0 and _torn_head(lines[content[i - 1]])
        if not torn and pdf_own_heading(lines[k], nxt, program, by_cn):
            out.append((offs[k], True, None))
            continue
        # A long title wraps in the catalog's narrow column ("Apprenticeship Carpentry," over "Millwrighting,
        # AS"): the heading is the line with the one or two lines above it, still the full title (decision 18).
        wrapped = next((content[i - j] for j in (1, 2) if i - j >= 0
                        and all(_wrap_head_ok(lines[content[x]], program.get("title") or "") for x in range(i - j, i))
                        and pdf_own_heading(" ".join(lines[content[x]].strip() for x in range(i - j, i + 1)),
                                            nxt, program, by_cn)), None)
        if wrapped is not None:
            out.append((offs[wrapped], True, None))
            continue
        have = set(re.findall(r"[a-z0-9]+", rest[:PDF_HEADING_CHARS + PDF_NAME_REACH].lower()))
        hits = [p for cn, p in by_cn.items() if toks.get(cn) and toks[cn] <= have and pdf_text_names(rest, p, strict=True)]
        top = max(hits, key=lambda p: len(p.get("title") or "")) if hits else None
        out.append((offs[k], False, _cn(top.get("control_number")) if top else None))
    return out


def _block_from(text: str, at: int) -> tuple[str, int]:
    """The block's text from offset `at`, under the page mark it falls on, and that page's index."""
    marks = list(re.finditer(r"(?m)^\[page (\d+)\]$", text[:at + 1]))
    if not marks:
        return text[at:], 0
    m = marks[-1]
    page = int(m.group(1)) - 1
    if not text[m.end():at].strip():
        return text[m.start():], page
    return "[page %d]\n%s" % (page + 1, text[at:]), page


def pdf_uniform_block(text: str, program: dict, ctx: dict) -> dict:
    """Decision 15, a uniform catalog: the block that ends at the program's own number line starts at its
    own heading. Where the program's strict heading occurs inside the block, the block starts at the last
    run of it before the number line (a repeated own heading, a page's continued heading, stays in it);
    what stands above belongs to a program whose number did not print. With no own heading, a block that
    holds any other program's heading, listed or not, is refused (`other`: the listed number, if any);
    with no heading at all, it binds unnamed."""
    heads = pdf_block_headings(text, program, ctx)
    own = [i for i, h in enumerate(heads) if h[1]]
    if own:
        i = own[-1]
        while i > 0 and heads[i - 1][1]:
            i -= 1
        cut, page = _block_from(text, heads[i][0])
        return {"status": "named", "text": cut, "from_page": page}
    if heads:
        return {"status": "other", "other": next((h[2] for h in heads if h[2]), None), "text": text}
    return {"status": "unnamed", "text": text}


def pdf_after_window(pages: list[str], program: dict, courses: list[dict], ctx: dict) -> dict | None:
    """The block that ends at the program's own number line, None when the number prints nowhere.
    Uniform votes (decision 15, pdf_uniform_block): named, the block cut to start at the program's own
    heading; other, another program's heading and none of its own (`other`: the listed number, if any);
    unnamed, no heading at all. Votes not uniform: named only where the block opens on the program's
    title and award (decision 2), else unnamed. The number printing more than once: named before unnamed before other, then the occurrence
    naming the most listed codes."""
    cn = _cn(program.get("control_number"))
    running = ctx.get("running") or set()
    best, printed = None, False
    rank = {"named": 2, "unnamed": 1, "other": 0}
    for j, txt in enumerate(pages):
        for m in PDF_CN_LINE.finditer(txt or ""):
            if _cn(m.group(1)) != cn:
                continue
            printed = True
            segs = pdf_after_block(pages, j, m.start(), m.end(), running=running)
            if not segs:
                continue
            text = "\n\n".join("[page %d]\n%s" % (k + 1, pages[k][a:b].strip("\n")) for k, a, b in segs)
            if ctx.get("uniform"):
                # Decision 15: the block starts at its own heading; another program's heading with none of
                # its own refuses it; no heading at all binds it unnamed.
                ub = pdf_uniform_block(text, program, ctx)
                status, other, text = ub["status"], ub.get("other"), ub["text"]
                if "from_page" in ub:
                    segs = [sg for sg in segs if sg[0] >= ub["from_page"]]
            elif pdf_text_names(_opening(text, running), program, strict=True):
                status, other = "named", None
            else:
                # Votes not uniform: decision 2's title test as built, the block's opening alone.
                status, other = "unnamed", None
            key = (rank[status], len(P.find_codes(text, courses)))
            if best is None or key > best[0]:
                best = (key, segs, text, status, other)
    if not printed:
        return None
    if best is None:
        return {"status": "unnamed", "pages": [], "text": ""}
    return {"status": best[3], "other": best[4], "pages": sorted({k for k, _, _ in best[1]}), "text": best[2]}


def pdf_closed_by(text: str, program: dict, ctx: dict) -> str | None:
    """The listed program whose number closes a heading picker's window, or None (decision 3 of the
    S645 conductor). The window's heading is where the program's own heading follows a number line
    (that number closes the program printed above, or is the program's own at its heading: none),
    else the window's start. The first number line at or after it decides: the program's own
    number closes its block (none), unless it opens the window with nothing before it, when it closes
    the block printed above and is passed over; another listed program's number closes that program's
    block (refused); a number no listed program holds refuses nothing."""
    own, running, by_cn = _cn(program.get("control_number")), ctx.get("running") or set(), ctx.get("by_cn") or {}
    nums = list(PDF_CN_LINE.finditer(text or ""))
    start = 0
    for m in nums:
        if pdf_text_names(_opening(text[m.end():], running), program, strict=True):
            if _cn(m.group(1)) == own:
                return None
            start = m.end()
            break
    for m in nums:
        if m.start() < start:
            continue
        n = _cn(m.group(1))
        if n == own:
            if not _opening(text[start:m.start()], running).strip():
                continue
            return None
        return n if n in by_cn else None
    return None


def pdf_best(url: str, pages: list[str], program: dict, courses: list[dict], extractor: str | None,
             heading: dict | None = None, above: dict | None = None,
             numbers_after: dict | bool = False) -> dict | None:
    """The program's pages as a source the extraction reads, in the shape
    source_record() takes: None when no page names a listed course. The text
    opens on the program's heading, so an A.S. and the certificate printed
    after it each open on their own name. A code heading (pdf_code_assign())
    names the run's first page. numbers_after (a college whose reconcile entry
    names pdf_numbers_after: pdf_after_context(), or True for a context of this
    program alone): the block that ends at the program's own number line, when
    it opens on the program's heading (`bound`: number_after); otherwise the
    heading picker's window, with `after_unbound` saying why, refused (`refused`,
    no text) when another listed program's number closes it (pdf_closed_by).
    Decision 14: where the votes are uniform (ctx["uniform"]) the number line is
    the only binder and the heading picker never runs; a program it cannot bind
    (number_not_printed, block_names_other_program, low_coverage) comes back with no
    text, the block judged, and capture_pdf keeps its filed record."""
    ctx, unbound = None, None
    if numbers_after and not heading:
        ctx = numbers_after if isinstance(numbers_after, dict) else pdf_after_context(pages, [program])
        win = pdf_after_window(pages, program, courses, ctx)
        uniform = bool(ctx.get("uniform"))
        judged = _judged(win["text"], ctx["running"]) if win else ""
        found = P.find_codes(win["text"], courses) if win and win.get("text") else []
        cov = P.coverage(found, courses) if found else 0.0

        def unbound_read(why: str, refused: str | None = None) -> dict:
            # Decision 14: in a uniform catalog the number line is the only binder, and the heading picker
            # never runs. A program it cannot bind is filed not_found; capture_pdf keeps its filed record.
            at = "%s#page=%d" % (url, win["pages"][0] + 1) if win and win.get("pages") else url
            return {"url": at, "field": "pdf_pages", "found": [], "coverage": round(cov, 3), "text": "",
                    "pages": [i + 1 for i in (win or {}).get("pages") or []], "refused": refused,
                    "opens_on_list": False, "extractor": extractor, "named": False,
                    "control_number_printed": win is not None, "titled": False, "got": {"title": "", "h1": ""},
                    "after_unbound": why, "judged": judged}
        bindable = win is not None and (win["status"] == "named" or (uniform and win["status"] == "unnamed"))
        if bindable and found and cov >= P.ACCEPT_SHARE:
            first = next((ln.strip() for ln in _opening(win["text"], ctx["running"]).split("\n") if ln.strip()), "")
            note = {"after_unnamed": True, "judged": judged} if win["status"] == "unnamed" else {}
            return {"url": "%s#page=%d" % (url, win["pages"][0] + 1), "field": "pdf_pages", "found": found,
                    "coverage": cov, "text": win["text"], "opens_on_list": False,
                    "pages": [i + 1 for i in win["pages"]], "extractor": extractor,
                    "named": win["status"] == "named", "control_number_printed": True, "titled": True,
                    "bound": "number_after",
                    "got": {"title": first[:PDF_HEADING_CHARS], "h1": first[:PDF_HEADING_CHARS]}, **note}
        if win is None:
            unbound = "number_not_printed"
        elif bindable:
            # A bound block below the accept share (round 2, finding 1): never filed as the program's read.
            unbound = "low_coverage" if found else "block_names_no_listed_course"
        elif uniform and win["status"] == "other":
            # The block's first strict heading is another listed program's (a transfer degree's number
            # closing its local degree's block too, finding 9).
            return unbound_read("block_names_other_program", win["other"])
        else:
            unbound = "block_not_named"
        if uniform:
            return unbound_read("low_coverage" if unbound == "block_names_no_listed_course" else unbound)
    if heading:
        run, cn_at, head, titled = _pdf_run(pages, heading["page"], courses), -1, (1.0, True, heading["at"]), True
        if heading.get("through") is not None:
            # A pin's through (pdf_pinned_heading) names the section's last page: the window is the pinned page
            # through it, a page naming no listed course included, and no page after it (Clovis 33432's p.108 and
            # p.109 print the Management degree), never more than PDF_RUN_PAGES past the pin (S703 follow-up).
            last = min(int(heading["through"]), heading["page"] + PDF_RUN_PAGES, len(pages) - 1)
            run = list(range(heading["page"], last + 1))
    else:
        run, cn_at, head, titled = _pdf_pick(pages, program, courses)
    if not run:
        return None
    parts = []
    exact = heading.get("until") if heading else None
    for n, i in enumerate(run):
        txt = pages[i]
        if exact:
            # A pin naming until (S714): both ends were named by a person, so the window is cut at the pin's words
            # and at the until words exactly, whatever listed codes the lines outside them print.
            txt = txt[heading["at"] if i == heading["page"] else 0:exact["at"] if i == exact["page"] else None]
            parts.append("[page %d]\n%s" % (i + 1, txt))
            continue
        cut = txt
        if n == 0 and cn_at >= 0:
            # From the start of the line that prints the control number: the heading.
            cut = txt[heading_above(txt, txt.rfind("\n", 0, cn_at) + 1, above, courses):]
        elif n == 0 and head[0] == 1.0 and head[1] and head[2] > 0:
            cut = txt[head[2]:]
        # Only while the cut keeps every listed code the page names: Pierce prints the number
        # and the heading's words below the list, and the cut left 80 programs no codes (S403).
        if len(P.find_codes(cut, courses)) == len(P.find_codes(txt, courses)):
            txt = cut
        parts.append("[page %d]\n%s" % (i + 1, txt))
    text = "\n\n".join(parts)
    found = P.find_codes(text, courses)
    first = (text.split("\n", 2) + ["", ""])[1].strip()
    gated = {"after_unbound": unbound} if ctx else {}
    closed_by = pdf_closed_by(text, program, ctx) if ctx else None
    if closed_by:
        # Another listed program's number closes the window: it holds that program's block, and it is
        # never handed to this one. A passing filed record stays on file (capture_pdf, extract).
        return {"url": "%s#page=%d" % (url, run[0] + 1), "field": "pdf_pages", "found": [], "coverage": 0.0,
                "text": "", "pages": [i + 1 for i in run], "refused": closed_by, "opens_on_list": False,
                "extractor": extractor, "named": False, "control_number_printed": False, "titled": titled,
                "got": {"title": "", "h1": ""}, "judged": _judged(text, ctx["running"]), **gated}
    return {"url": "%s#page=%d" % (url, run[0] + 1), "field": "pdf_pages", "found": found,
            "coverage": P.coverage(found, courses), "text": text,
            "opens_on_list": not heading and pdf_opens_on_list(pages, run, cn_at, head, program, courses),
            "pages": [i + 1 for i in run], "extractor": extractor,
            "named": bool(head[0] == 1.0 and head[1]), "control_number_printed": cn_at >= 0, "titled": titled,
            "got": {"title": first[:PDF_HEADING_CHARS], "h1": first[:PDF_HEADING_CHARS]}, **gated}


PDF_CN_SHARE = 0.5        # a catalog printing this share of its programs' control numbers prints them all


def pdf_unproven(picks: list[dict], basis: list[dict] | None = None) -> set[str]:
    """The picks a catalog that prints control numbers does not vouch for. East LA
    prints the number in 116 of its 141 headings (run 39010864052); of the 25
    others, six went to its online-course, C-ID and admissions pages up front.
    Where the numbers are the catalog's habit, a page that prints neither the
    number nor all the title words (the pilot's picker chose it on codes alone)
    is no proof, and the program stays out. A title-gated page stays: at Los
    Angeles City the stricter test, title and award on one heading line, dropped
    28 of its 245 picks (run 39017360234).

    basis, when given, is the set of picks the share is taken over (pdf_basis): the picks as they stood before
    the reader's page checks, so a marked program that loses its page never changes whether an unmarked one
    stays (S683 second reader, finding 2)."""
    basis = picks if basis is None else basis
    if not picks or not basis or sum(1 for p in basis if p["cn_printed"]) < PDF_CN_SHARE * len(basis):
        return set()
    return {p["control_number"] for p in picks
            if not p["cn_printed"] and not p.get("titled") and not p["named"]}


def pdf_basis(picks: dict[str, dict], before: dict[str, dict | None]) -> list[dict]:
    """pdf_unproven's basis: each pick, except that a program the page checks read (a key of before) counts with
    the pick it had before them (its value, None where it had none)."""
    return [p for cn, p in picks.items() if cn not in before] + [p for p in before.values() if p]


def pdf_pick_before(start: str, pages: list[str], prog: dict, extractor: str, above) -> dict | None:
    """The pick a program the page checks read would have had without them, in pdf_unproven's shape, or None: the
    picker's own window, filed under the same test capture_pdf files a pick by."""
    b = pdf_best(start, pages, prog, prog["closed_list"], extractor, None, above, numbers_after=False)
    if not b or b.get("refused") or b.get("after_unbound") == "block_names_other_program" \
            or not b.get("text") or b["coverage"] < P.ACCEPT_SHARE:
        return None
    return {"control_number": prog["control_number"], "cn_printed": b["control_number_printed"],
            "titled": b["titled"], "named": b["named"]}


def pdf_start(reader, reg: dict, cache: dict, report: dict) -> tuple[str | None, int]:
    """The catalog PDF's address and how long to wait for it: the file its
    procedure record names, the link it says to follow, or the registry's."""
    step = P.procedure_catalog(reg.get("procedure"))
    if step and step.get("file"):
        # A step naming the file itself (a catalog whose scripts fetch it) loads no page.
        report["procedure_step"] = {"start": step["start"], "file": step["file"]}
        return step["file"], step["timeout_s"] * 1000
    if step and step["format"] == "pdf":
        got = P.load(reader, step["start"], cache, False)
        # A menu link can carry the same words as the file's ("2026 - 2027" at East LA): a PDF step follows a PDF.
        pdfs = [ln for ln in got.get("links") or [] if ".pdf" in (ln.get("href") or "").lower().split("?")[0]]
        href = P.follow_link(pdfs, step["follow"])
        report["procedure_step"] = {"start": step["start"], "follow": step["follow"], "href": href,
                                    "status": got.get("status"), "access": got.get("access")}
        if href:
            return href, step["timeout_s"] * 1000
    return reg.get("catalog_url"), P.CATALOG_PDF_WAIT_S * 1000


def pdf_fetch(reg: dict):
    """How the catalog PDF is fetched: in ranges where the procedure's catalog step says
    resume (College of the Desert, S647), else main's one whole-file request."""
    return P.read_pdf_ranged if (P.procedure_catalog(reg.get("procedure")) or {}).get("resume") else P.read_pdf


def is_pdf_catalog(reg: dict) -> bool:
    url = (reg.get("catalog_url") or "").lower().split("#")[0].split("?")[0]
    return reg.get("catalog_format") == "single_pdf" and url.endswith(".pdf")


def reads_as_pdf(reg: dict) -> bool:
    """A registry row naming one PDF file, or a procedure record whose catalog step is a PDF."""
    return is_pdf_catalog(reg) or (P.procedure_catalog(reg.get("procedure")) or {}).get("format") == "pdf"


# Hartnell's Coursedog catalog read from its whole-catalog PDF (a procedure step
# naming the file, S410), written before the Coursedog site reader existed (S414,
# Merced). The PDF prints 79 program codes where the site's own program search
# lists 100 (S411, run 39077713662); read by its site under S451's tab names, the
# capture found 96 of 112 where the PDF found 73 (run 39892327918). So a Coursedog
# catalog reads from its site by default, and its PDF procedure step is set aside;
# a dispatch with route=pdf keeps the step for one run (the comparison the other way).
SITE_ROUTE_PLATFORMS = ("coursedog",)


def prefer_site(platform: str | None, route: str | None) -> bool:
    """Whether the catalog reads from its site: a platform whose site reader exists,
    unless the run asked for the PDF procedure step (route=pdf)."""
    return (route or "").strip().lower() != "pdf" and (platform or "") in SITE_ROUTE_PLATFORMS


def hand_filed_meta(college: str) -> tuple[str, dict] | None:
    meta_path = os.path.join(HAND_FILED_DIR, slug_of(college) + ".json")
    return (meta_path, json.load(open(meta_path))) if os.path.isfile(meta_path) else None


def fetch_copy(url: str) -> bytes:
    """A hand-filed copy fetched from its copy_url with COPY_UA: where the person
    posted it (a GitHub attachment), or the college's own open address (Sam's
    ruling 1 on #3096, 2026-11-11: a hand-filed copy_url may point at the
    college's host, as on the Los Rios PDFs and daweb2). The callers pin the
    file's sha256 on first read and check it after, so nobody has to download
    and upload a copy by hand."""
    import urllib.request
    req = urllib.request.Request(url, headers={"User-Agent": COPY_UA})
    with urllib.request.urlopen(req, timeout=300) as r:
        return r.read()


def copy_bytes(meta: dict) -> tuple[bytes | None, str | None]:
    """The file beside the record, or else the copy at its copy_url; gzip undone."""
    path = os.path.join(HAND_FILED_DIR, os.path.basename(meta.get("file") or "")) if meta.get("file") else None
    if path and os.path.isfile(path):
        data = open(path, "rb").read()
    elif meta.get("copy_url"):
        try:
            data = fetch_copy(meta["copy_url"])
        except Exception as exc:
            return None, "the copy at %s did not fetch: %s" % (meta["copy_url"], str(exc).splitlines()[0][:160])
    else:
        return None, "no file at " + (os.path.relpath(path, HERE) if path else "the record (neither file nor copy_url)")
    return (gzip.decompress(data) if data[:2] == b"\x1f\x8b" else data), None


def hand_filed(college: str) -> dict | None:
    """A catalog a person fetched by hand for the pipeline, where the college's host
    refuses the reader (Sam, 2026-10-17, ruling 2 on the blocked colleges: automated
    reads still name the CPL Initiative and respect blocks and robots.txt; a person
    may fetch a public file by hand). kb/hand_filed_catalogs/<slug>.json records who
    fetched it, when and from what address, and the file's sha256; the file sits
    beside it (.pdf, or .pdf.gz under GitHub's size limits) or at its copy_url. None
    when no record."""
    found = hand_filed_meta(college)
    if not found:
        return None
    meta = found[1]
    missing = [k for k in HAND_FILED_KEYS if k not in ("file", "copy_url") and not meta.get(k)]
    if not (meta.get("file") or meta.get("copy_url")):
        missing.append("file or copy_url")
    if missing:
        return {"meta": meta, "error": "the provenance record lacks " + ", ".join(missing)}
    data, err = copy_bytes(meta)
    if err:
        return {"meta": meta, "error": err}
    if hashlib.sha256(data).hexdigest() != meta["sha256"].lower():
        return {"meta": meta, "error": "the file's sha256 differs from its provenance record"}
    return {"meta": meta, "data": data}


def pin(college: str, run: str | None) -> int:
    """Fix the sha256 of a hand-filed copy, and of each addendum filed with it, the
    first time a runner fetches it (the session that files a release copy cannot
    fetch it). A pinned hash is never changed: a copy that differs later is refused."""
    found = hand_filed_meta(college)
    if not found:
        print("%s: no hand-filed record" % college)
        return 0
    meta_path, meta = found
    changed = False
    for entry in [meta] + list(meta.get("addenda") or []):
        if entry.get("sha256") or not entry.get("copy_url"):
            continue
        data, err = copy_bytes(entry)
        if err:
            print("::error::%s: %s" % (college, err))
            return 1
        entry.update(sha256=hashlib.sha256(data).hexdigest(), bytes=len(data), pinned_run=run)
        changed = True
        print("%s: pinned %s (%d bytes) %s" % (college, entry["copy_url"], len(data), entry["sha256"]))
    if changed:
        _write(meta_path, meta)
    return 0


def read_hand_filed(hf: dict) -> dict:
    """read_pdf's shape for a hand-filed file: no load, no robots, the same pypdf text."""
    out = {"url": hf["meta"]["url"], "status": None}
    if hf.get("error"):
        out.update(access="hand_filed_refused", error=hf["error"], pages=[])
        return out
    try:
        from pypdf import PdfReader
        pdf = PdfReader(io.BytesIO(hf["data"]))
        out.update(access="hand_filed", bytes=len(hf["data"]), data=hf["data"], extractor="pypdf",
                   pages=[(pg.extract_text() or "") for pg in pdf.pages])
    except Exception as exc:
        out.update(access="hand_filed_unreadable", error=str(exc).splitlines()[0][:200], pages=[])
    return out


def pdf_page_check(prog: dict, pages: list[str], year: str | None, ctx: dict | None, pinned: dict,
                   coded: dict | None) -> dict | None:
    """Rules B, A and D (kb/_reader_page_checks.py, S683) for one program of a PDF catalog, or None where they do not
    read it: no closed list, no mark (its filed record places courses, or the switch is off), or its page named by
    something stronger than its codes (a curator's pin, a code heading, the printed control numbers)."""
    if not prog["closed_list"] or not RC.applies(prog) or ctx or prog["control_number"] in pinned or coded is not None:
        return None
    return RC.pdf_page(pages, prog, year)


def capture_pdf(college: str, out_dir: str, programs: list[dict], reg: dict, report: dict,
                hf: dict | None = None) -> list[dict]:
    """Every program at a college whose catalog is one PDF: the file read once
    (pypdf, then pdfminer when pypdf's text names few listed codes), each
    program given its run of pages. A hand-filed file (hf) is read in place of
    the download, and its provenance rides on the report and each record."""
    if hf:
        start, pdf = hf["meta"]["url"], read_hand_filed(hf)
        reader = type("NoReader", (), {"loads": 0})()
    else:
        delay = int(os.environ.get("CENSUS_DELAY_MS", "4000"))
        pw, browser, reader = P.open_reader(delay)
        try:
            start, wait = pdf_start(reader, reg, {}, report)
            pdf = (pdf_fetch(reg)(reader, start, {}, timeout_ms=wait) if start
                   else {"access": "no_address", "pages": []})
        finally:
            browser.close()
            pw.stop()
    pages, extractor = pdf.get("pages") or [], pdf.get("extractor")
    listed = [p for p in programs if p["closed_list"]]
    furniture = None   # the running headers, found once the extractor is settled
    import _program_requirements_reconcile as R
    steps = R.load_steps()
    above = (steps.get(college) or {}).get("heading_above_code")
    # A catalog that prints each program's number after it is read so only where the college's
    # reconcile entry says it does (R.numbers_after); the votes each extractor's pages cast are a
    # measurement, filed below, and a gated catalog whose votes disagree reads by the heading picker.
    gate = R.numbers_after(college, steps)

    def reading(pg: list[str]) -> tuple[dict, dict | None]:
        votes = pdf_numbers_after(pg, programs)
        return votes, (pdf_after_context(pg, programs, votes) if gate and votes["after_mode"] else None)

    def accepted(pg: list[str], ctx: dict | None) -> int:
        return sum(1 for p in listed
                   if (lambda b: b and b["coverage"] >= P.ACCEPT_SHARE)(
                       pdf_best(start, pg, p, p["closed_list"], None, numbers_after=ctx or False)))
    votes, ctx = reading(pages)
    n = accepted(pages, ctx)
    report["pdf"] = {"url": start, "access": pdf.get("access"), "status": pdf.get("status"),
                     "bytes": pdf.get("bytes"), "pages_total": len(pages), "error": pdf.get("error"),
                     "chars_total": sum(len(t) for t in pages), "pypdf_accepted": n,
                     "sample": P.text_sample(pages)}
    if pdf.get("ranges"):
        report["pdf"]["ranges"] = pdf["ranges"]
    if pdf.get("data") and n < 0.5 * len(listed):
        alt = P.pdfminer_pages(pdf)
        alt_votes, alt_ctx = reading(alt["pages"]) if alt["pages"] else ({}, None)
        m = accepted(alt["pages"], alt_ctx) if alt["pages"] else 0
        report["pdf"].update(pdfminer_accepted=m, pdfminer_error=alt.get("error"))
        if m > n:
            pages, extractor, votes, ctx = alt["pages"], alt["extractor"], alt_votes, alt_ctx
    report["pdf"]["extractor"] = extractor
    report["pdf"]["numbers_after"] = dict(votes, gated=gate, read="number_after" if ctx else "heading")
    if ctx:
        # Decision 13: uniform votes bind each block by its number line alone; otherwise decision 2's title test.
        report["pdf"]["numbers_after"]["binding"] = "number_line" if ctx["uniform"] else "title"
        if not ctx["uniform"]:
            report["pdf"]["numbers_after"]["binding_why"] = (
                "the votes are not uniform (%d before, %d after; the number line binds alone at 0 before and %d "
                "after): a block binds only where it opens on its own title and award"
                % (votes["before"], votes["after"], PDF_UNIFORM_AFTER))
    if gate and not ctx:
        report["pdf"]["numbers_after_disagrees"] = {
            "votes": votes, "why": "the college's reconcile entry reads each program's number after it, and this "
                                   "catalog's own number lines do not show it: every program read by the heading picker"}
        print("::warning::%s: the reconcile entry names pdf_numbers_after, and the catalog's votes (%d after, %d "
              "before) do not show it; read by the heading picker" % (college, votes["after"], votes["before"]),
              flush=True)
    elif not gate and votes.get("after_mode"):
        report["pdf"]["numbers_after_suspected"] = {
            "votes": votes, "why": "the catalog's number lines look printed after each program, and no reconcile "
                                   "entry says so: read by the heading picker, for a person to check"}
    # A program's own page named by the college's entry (pdf_pages, S650), bound only on the page's own words.
    pins, pinned = (steps.get(college) or {}).get("pdf_pages") or {}, {}
    for prog in listed:
        pin = pins.get(prog["control_number"])
        if pin:
            head, why = pdf_pinned_heading(pages, prog, pin)
            pinned[prog["control_number"]] = head
            report["pdf"].setdefault("pinned", {})[prog["control_number"]] = (
                {"page": pin.get("page"), "bound": True} if head else {"page": pin.get("page"), "bound": False, "why": why})
            if pin.get("through") is not None:
                report["pdf"]["pinned"][prog["control_number"]]["through"] = pin["through"]
            if head and head.get("until"):
                # The page the until words print on, where the window ends (S714).
                report["pdf"]["pinned"][prog["control_number"]]["until_page"] = head["until"]["page"] + 1
            if not head:
                print("::warning::%s %s: the reconcile entry's pdf_pages pin is refused (%s); no page is read for it"
                      % (college, prog["control_number"], why), flush=True)
    coded = pdf_code_assign(programs, pages)
    if coded is not None:
        report["pdf"]["code_headings"] = {"codes": len({h["code"] for h in pdf_code_headings(pages)}),
                                          "read_by_code": sum(1 for h in coded.values() if h),
                                          "named_by_none": sorted(cn for cn, h in coded.items() if not h)}
    if hf:
        report["pdf"]["hand_filed"] = {k: hf["meta"].get(k) for k in HAND_FILED_KEYS + ("note",)}
        # Addenda filed with the catalog keep their provenance; the reader does not read them.
        report["pdf"]["hand_filed"]["addenda"] = [{k: a.get(k) for k in ("title", "url", "sha256")}
                                                  for a in hf["meta"].get("addenda") or []]
    report["loads"] = reader.loads
    # One file listed; it answered when it gave any page's text (pages_account()).
    report["pages_listed"], report["pages_answered"] = 1, (1 if pages else 0)
    print("%s: %d programs (%d with a course list), PDF %s pages by %s, %s"
          % (college, len(programs), len(listed), len(pages), extractor, pdf.get("access")), flush=True)
    recs = []
    before_checks: dict[str, dict | None] = {}   # a program the page checks read: its pick as it was without them
    for prog in programs:
        # Rules B, A and D (S683) for a program whose filed record placed none of its courses, where neither a pin,
        # a code heading nor the printed control numbers name its page: the heading the window opens on, or why none.
        rule = pdf_page_check(prog, pages, reg.get("catalog_year"), ctx, pinned, coded)
        if rule is not None:
            before_checks[prog["control_number"]] = pdf_pick_before(start, pages, prog, extractor, above)
            report["pdf"].setdefault("page_checks", {"read": 0, "own_page": 0, "no_own_page": 0, "not_printed": 0})
            report["pdf"]["page_checks"]["read"] += 1
            report["pdf"]["page_checks"]["own_page" if rule["heading"] else
                                         "not_printed" if rule.get("gap") else "no_own_page"] += 1
        if not prog["closed_list"]:
            rec = source_record(college, prog, reg, None, "no_closed_list")
        elif rule is not None and not rule["heading"]:
            # No page prints the program's own heading outside descriptions and GE pages: read from no page, so no
            # extraction is sent for it. Its filed record places none (the mark's scope), so the filing drops it as
            # any failing record read as not_found (keep_no_read keeps passing ones only), and the source names why.
            rec = source_record(college, prog, reg, None, "not_found")
            rec["near_miss"] = {"why": rule["why"], "rule": rule["rule"], "refused_b": rule["refused_b"]}
            # The plain picker's own named heading at an accepted share (S689 review, finding 1): the refusal is
            # filed beside it, and RC.refused_filed() leaves such a refusal out, so the next read gives the picker back.
            plain = before_checks.get(prog["control_number"])
            if plain and plain.get("named"):
                rec["near_miss"]["plain_named"] = True
            if rule.get("gap"):
                rec["gap"] = rule["gap"]
        elif prog["control_number"] in pinned and not pinned[prog["control_number"]]:
            # A refused pin (S650, finding A): the picker's page is the one the pin exists to refuse, so the program
            # gets no fresh text, and the reconcile and the reread leave its filed record as it stands.
            rec = source_record(college, prog, reg, None, "not_found")
            rec["near_miss"] = {"why": "the reconcile entry's pdf_pages pin is refused: %s"
                                       % report["pdf"]["pinned"][prog["control_number"]]["why"]}
        elif coded is not None and not coded.get(prog["control_number"]) and not pinned.get(prog["control_number"]):
            rec = source_record(college, prog, reg, None, "not_found")
            rec["near_miss"] = {"why": "the catalog heads each program with its code, and no heading names this one"}
        else:
            best = pdf_best(start, pages, prog, prog["closed_list"], extractor,
                            pinned.get(prog["control_number"]) or (coded or {}).get(prog["control_number"])
                            or (rule or {}).get("heading"), above,
                            numbers_after=ctx or False)
            # A gated program the after path did not bind (pdf_best's after_unbound; none at all when the
            # picker found no window): a passing filed record stays on file unless the run forces it. A pinned
            # program never takes the after path (pdf_best reads a pin's heading first): a person named its
            # window, so it is never unbound (S720 second reader, finding 3: Santiago Canyon's pins under uniform
            # pdf_numbers_after were marked no_window, and a forced read kept their failing records).
            unbound = ({"refused": (best or {}).get("refused"), "why": (best or {}).get("after_unbound") or "no_window",
                        **({"judged": best["judged"]} if (best or {}).get("judged") else {})}
                       if ctx and not (best and best.get("bound")) and not pinned.get(prog["control_number"])
                       else None)
            if best and (best.get("refused") or best.get("after_unbound") == "block_names_other_program"):
                # Decision 16 (a): a refused block is never filed as a read page. Its own method, no text,
                # no coverage claimed; refused_passing names it where the filed record passes.
                rec = source_record(college, prog, reg, None, REFUSED)
                if best.get("after_unbound") == "block_names_other_program":
                    why = ("the block that ends at this program's number holds %s's heading and none of its own"
                           % best["refused"] if best.get("refused") else
                           "the block that ends at this program's number holds the heading of a program not on "
                           "the college's list, and none of its own")
                else:
                    why = ("the catalog prints each program's control number after it, and this window is "
                           "closed by %s's" % best["refused"])
                rec["near_miss"] = {"url": best["url"], "pages": best["pages"], "judged": best.get("judged"),
                                    "why": why}
                rec["after_unbound"] = unbound
            elif best and best.get("text") and best["coverage"] >= P.ACCEPT_SHARE:
                rec = source_record(college, prog, reg, best, "pdf_pages")
                rec["source"].update(pages=best["pages"], extractor=extractor, heading_named=best["named"])
                if rule is not None:
                    rec["source"]["page_check"] = {"rule": rule["rule"], "page": rule["page_number"],
                                                   "share": rule["share"]}
                if unbound:
                    rec["source"]["after_unbound"] = unbound["why"]
                if best["opens_on_list"]:
                    rec["source"]["opens_on_list"] = True   # held() holds a passing record read from it
                if pinned.get(prog["control_number"]):
                    # A page a person pinned is a deliberate call: same_page's one-page-off reading never folds it
                    # into the record's old page (deliberate_page, S697: Cosumnes River's 07305, pinned p.212).
                    rec["source"]["pinned"] = True
                if hf:
                    rec["source"]["hand_filed"] = {k: hf["meta"][k] for k in ("fetched_by", "fetched_at", "sha256")}
                # The pages are the program's own: keep their text whole, not a window around the codes.
                rec["text"] = best["text"][:P.TEXT_CAP]
                if furniture is None:
                    furniture = pdf_furniture(pages)
                rec["source"]["text_sha"] = window_sha(rec["text"], furniture)
                # A capture-only read files the preview alone: each pick's opening shows whether it is the program's page.
                report["pdf"].setdefault("picks", []).append(
                    {"control_number": prog["control_number"], "pages": best["pages"], "named": best["named"],
                     "code": ((coded or {}).get(prog["control_number"]) or {}).get("code"),
                     "cn_printed": best["control_number_printed"], "titled": best["titled"],
                     "coverage": round(best["coverage"], 3), "opens": re.sub(r"\s+", " ", best["text"][:220]),
                     **({"opens_on_list": True} if best["opens_on_list"] else {}),
                     **({"bound": best["bound"]} if best.get("bound") else {}),
                     **({"pinned": True} if pinned.get(prog["control_number"]) else {}),
                     # A uniform catalog's block bound by its number line alone, naming no program: a note for
                     # the conductor, with what was judged (decision 13); it refuses nothing.
                     **({"after_unnamed": True, "judged": best.get("judged")} if best.get("after_unnamed") else {}),
                     **({"after_unbound": unbound["why"]} if unbound else {})})
            else:
                rec = source_record(college, prog, reg, None, "not_found")
                if best:
                    rec["near_miss"] = {"url": best["url"], "coverage": round(best["coverage"], 3)}
                if unbound:
                    rec["after_unbound"] = unbound
        recs.append(rec)
    picks = {p["control_number"]: p for p in report["pdf"].get("picks") or []}
    drop = pdf_unproven(list(picks.values()), pdf_basis(picks, before_checks))
    report["pdf"]["unproven"] = sorted(drop)
    byc = {p["control_number"]: p for p in programs}
    for i, rec in enumerate(recs):
        cn = rec["control_number"]
        if cn in drop:
            recs[i] = rec = source_record(college, byc[cn], reg, None, "not_found")
            rec["near_miss"] = {"pages": picks[cn]["pages"], "coverage": picks[cn]["coverage"],
                                "why": "the page prints neither the control number nor the title and award"}
            if ctx:
                rec["after_unbound"] = {"refused": None, "why": "unproven"}
        _write(os.path.join(out_dir, "sources", cn + ".json"), rec)
        print("%-6s %-12s cov %-5s %s" % (cn, rec["method"][:12], rec["coverage"],
                                          (rec.get("source") or {}).get("url") or ""), flush=True)
    return recs


# A prior-year read (Sam, d-both-versions-by-catalog-year-sam-2026-11-15: "both need to be in our collection with
# catalog years associated to them"). A plain program whose current catalog prints only its 2.0 successor's page is
# read from the catalog year it was last printed in. CAPTURE_PRIOR names "<start> <catalog_year> <cn,cn,...>": the
# start page of that year's catalog on the registry's own host (Riverside City's 2025-2026 is curriQunet archive 71,
# Catalog/archive/71/iq/4079/4130, S663), its year, and the control numbers to read there. Only those programs are
# read, and file_run files them beside the college's records rather than in place of them.
# A catalog read as one PDF (College of the Desert's procedure step, S647) takes its prior year as that year's file:
# "<the .pdf> <catalog_year> <cn,...>", on a host the registry's PDF or catalog comes from (S689, rule D's prior
# read). Following a page's link to the year's file was built and set aside: its matcher had no self-recall test on
# committed link lists (S689 review, round 1).
PRIOR_PLATFORMS = ("curriqunet",)


def pdf_hosts(reg: dict) -> set[str]:
    """The hosts a PDF catalog's file comes from: the registry's own file, its procedure step's page and file, and
    the registry's catalog host (College of the Desert's past years sit on its CourseLeaf host's archive,
    catalog.collegeofthedesert.edu/archive/2025-2026/, while its current PDF is on the college's own site; S689)."""
    urls = [reg.get("catalog_url")]
    step = P.procedure_catalog(reg.get("procedure")) or {}
    if step.get("format") == "pdf":
        urls += [step.get("start"), step.get("file")]
    return {(urllib.parse.urlparse(u).hostname or "").lower() for u in urls if u} - {""}


def prior_reg(reg: dict, prior: dict) -> dict:
    """The registry row a prior-year read captures from: that year's start page and year, and for a PDF catalog its
    procedure step naming that year's file (pdf_start reads a named file and loads no page; resume and the wait stay)."""
    out = dict(reg, catalog_url=prior["start"], catalog_year=prior["catalog_year"])
    if prior.get("format") == "pdf":
        proc = reg.get("procedure") if isinstance(reg.get("procedure"), dict) else {}
        step = dict(proc.get("catalog") or {}) if isinstance(proc.get("catalog"), dict) else {}
        step.update(file=prior["start"], format="pdf", catalog_year=prior["catalog_year"])
        step.setdefault("start", prior["start"])
        out["procedure"] = dict(proc, catalog=step)
    return out


def prior_read(spec: str | None, reg: dict, programs: list[dict]) -> tuple[dict | None, str | None]:
    """({start, catalog_year, only}, None) for a well-formed CAPTURE_PRIOR, (None, why) for a refused one, and
    (None, None) with none."""
    if not (spec or "").strip():
        return None, None
    parts = spec.split()
    if len(parts) != 3:
        return None, "CAPTURE_PRIOR is '<start> <catalog_year> <cn,cn,...>'"
    start, year, cns = parts
    host = (urllib.parse.urlparse(start).hostname or "").lower()
    as_pdf = reads_as_pdf(reg)
    if (reg.get("catalog_platform") or "") not in PRIOR_PLATFORMS and not as_pdf:
        return None, "a prior-year read opens on %s catalogs and PDF catalogs; this one is %s" % (
            ", ".join(PRIOR_PLATFORMS), reg.get("catalog_platform"))
    if as_pdf:
        if not urllib.parse.urlparse(start).path.lower().endswith(".pdf"):
            return None, "a PDF catalog's prior year is that year's file: name the .pdf"
        if not host or host not in pdf_hosts(reg):
            return None, "the prior catalog's file must be on the host the registry's PDF comes from"
    elif not host or host != (urllib.parse.urlparse(reg.get("catalog_url") or "").hostname or "").lower():
        return None, "the prior catalog's start page must be on the registry's catalog host"
    m = re.fullmatch(r"(20\d\d)-(20\d\d)", year)
    if not m or int(m.group(2)) != int(m.group(1)) + 1:
        return None, "catalog_year is YYYY-YYYY"
    # A row naming the catalog's page names no year; a PDF's procedure step does (S407).
    current = reg.get("catalog_year") or (P.procedure_catalog(reg.get("procedure")) or {}).get("catalog_year") or ""
    cur = re.match(r"\s*(20\d\d)", current)
    if cur and int(m.group(1)) >= int(cur.group(1)):
        return None, "a prior-year read reads a year before the registry's %s" % current
    only = [c for c in cns.split(",") if c]
    have = {p["control_number"] for p in programs}
    if not only or any(not c.isdigit() for c in only):
        return None, "name the control numbers to read, comma-separated"
    missing = [c for c in only if c not in have]
    if missing:
        return None, "not programs the harvest reads at this college: %s" % ", ".join(missing)
    listless = sorted(p["control_number"] for p in programs if p["control_number"] in only and not p.get("closed_list"))
    if listless:
        # The read finds a program by its closed list; the no-closed-list lookup refuses archive pages (COBIx, #3382).
        return None, "a prior-year read finds a program by its closed list; none for %s" % ", ".join(listless)
    out = {"start": start, "catalog_year": year, "only": sorted(set(only))}
    if as_pdf:
        out["format"] = "pdf"
    return out, None


# A program's own page on a site catalog, named per program in the college's reconcile entry (site_pages, S720):
# the page-level counterpart of pdf_pages. San Bernardino Valley's CourseLeaf catalog gives each certificate a page
# of its own (.../accounting/accounting-certificate-achievement/), and assign() handed 15 of them their sister
# degree's page or the department's landing page, which prints the title with the award in a list of the
# department's programs and every listed code in its courses tab (gap census run 45319725062, reader_page_assignment).
def site_pin_entries(college: str, item1: bool = True) -> dict[str, dict]:
    """The college's site_pages pins, {control number: {url, evidence}}; empty when none. Beside the reconcile
    entry's own pins, the pins of a committed catalog-check round (kb/_catalog_check_round.py round_pins: COBIx's
    live check of the blocked 120, Sam's calls of 2026-11-28) where the entry names none for the program: a pin a
    person wrote in the entry wins. Under both, the item 1 round's bucket a pins (kb/_item1_round.py a_pins: Sam's sort
    of the 719 page-not-found programs, S765), which either of the others replaces for the same program. item1=False
    leaves them out: the tests written before the round measure the pins a person or the blocked-120 round named."""
    import _program_requirements_reconcile as R
    import _catalog_check_round as CR
    import _item1_round as I1
    pins = dict((I1.a_pins().get(college) or {}) if item1 else {})
    pins.update(CR.round_pins(college))
    pins.update((R.load_steps().get(college) or {}).get("site_pages") or {})
    return {str(cn): pin for cn, pin in pins.items() if isinstance(pin, dict) and pin.get("url")}


def _page_key(url: str | None) -> str:
    """An address as a pin compares it: the host in lower case, no fragment, no trailing slash."""
    u = urllib.parse.urlparse(url or "")
    return "%s://%s%s%s" % (u.scheme, (u.hostname or "").lower(), u.path.rstrip("/"), "?" + u.query if u.query else "")


# A page title that opens with the site's name and a dash ("Crafton Hills College - Teacher Certificate of
# Achievement", SmartCatalog, S758): the name is the site's, never the program's, and rule A reads every word before
# the title as a sister program's (HEADING_FILLER), so the pin to 11766's own page was refused (run 46470831286).
# Only a name that ends in "College" or opens with "College of" is cut, and only where a title follows it.
SITE_NAME_LEAD = re.compile(r"^\s*(?:(?:[A-Z][\w.'&]*\s+){0,5}College|College\s+of(?:\s+[Tt]he)?(?:\s+[A-Z][\w.'&]*){1,4})"
                            r"\s*[-\u2013\u2014]\s+(?=\S)")


def site_title_head(pg: dict) -> str:
    """A page's title as a heading: the part before the site's name where the name closes it (TITLE_SPLIT: a bar, or
    Orange Coast's angle bracket), less the site's name where the name opens it (SITE_NAME_LEAD)."""
    t = TITLE_SPLIT.split(pg.get("title") or (pg.get("got") or {}).get("title") or "", 1)[0].strip()
    return SITE_NAME_LEAD.sub("", t, count=1).strip()


# Sam, 2026-11-29 (r-delta-unlock-sendable-joins-sam-2026-11-29): an EXACT or CLOSE pin that binds with page text is
# filed; label.award == 1 is not asked for. A pinned page's heading must still print every word of the program's
# title (rule A without its award), and the page must name no other award of that title: a heading that prints a
# sibling award ("Teacher, Associate in Science" for the certificate), an award line under a title-alone heading that
# prints another (Redwoods 13559 on its A.S. page, S721), or a department page whose lines print the title with its
# other awards (the Southwestern #4001 lesson: a department index is the wrong page) refuses it. SITE_PIN_TITLE_ONLY
# lets a test measure the check as it stood before.
SITE_PIN_TITLE_ONLY = True


def site_heading_title_only(pg: dict, program: dict) -> tuple[bool, str]:
    """(whether the page's own heading prints the program's title, its award left out, and the page names no other
    award of it (site_other_award); the heading tested). Read only where site_heading_names() refuses the heading."""
    if not SITE_PIN_TITLE_ONLY:
        return False, ""
    h1 = pg.get("h1") if "h1" in pg else (pg.get("got") or {}).get("h1")
    title0 = "" if AC_PROGRAM.search(pg.get("url") or "") else site_title_head(pg)
    heads = [x for x in ((h1 or "").strip(), title0) if x]
    for head in heads:
        if RC.heading_line([head], program.get("title"), None) < 0:
            continue
        if site_other_award(pg, heads, program):
            return False, head
        return True, head
    return False, ""


def site_other_award(pg: dict, heads: list[str], program: dict) -> bool:
    """Whether the page names an award of the program's title other than its own: on a heading, on a line of the page
    that prints the title the way a heading does (rule A's test, its award left out), or on the award-only line under
    either (site_award_line's shape). A line that prints the program's own award names no other."""
    title, own = program.get("title"), RC.award_pattern(program.get("award"))
    body = pg.get("body") if "body" in pg else (pg.get("got") or {}).get("body")
    lines = [ln.strip() for ln in (body or "").split("\n") if ln.strip()]
    looked = list(heads)
    for j, ln in enumerate(lines):
        if RC.heading_line([ln], title, None) >= 0:
            looked.append(ln)
            if j + 1 < len(lines):
                looked.append(lines[j + 1])
    for x in looked:
        if own is not None and own.search(x):
            continue
        for rx in RC.AWARD_WORDS.values():
            if not rx.search(x):
                continue
            if x in heads or RC.heading_line([x], title, None) >= 0 or site_award_only(x, rx):
                return True
    return False


def site_award_only(line: str, rx: re.Pattern) -> bool:
    """Whether a line prints an award and nothing else (the award's words, a credits figure)."""
    rest = SITE_AWARD_FIGURE.sub(" ", rx.sub(" ", line))
    return set(re.findall(r"[a-z]+", rest.lower())) <= SITE_AWARD_REST | {"certificate", "achievement"}


# Fresno City heads a renamed program with both names: "Child Development - Formerly Associate Teacher, Certificate of
# Achievement - Major #5618", and the state lists some under the new name (13639 Child Development) and some under
# the old (21216 Networking/Computer Technician, headed "Network Security/Computer Technician - Formerly
# Networking/Computer Technician, ..."). Rule A read the old name as another program's words and refused all five
# pins (capture 50018948582; read 50026277167 priced none: "no text in the capture"). The heading is read twice more,
# once under each name with the rest of the line (the award) kept; rule A still decides each reading.
FORMERLY_HEAD = re.compile(r"^(?P<new>.+?)\s*(?:[-–]\s*|\(\s*)formerly\s+(?P<old>[^,()]+?)\s*\)?(?P<rest>,.*|)$", re.I)


def formerly_heads(head: str) -> list[str]:
    """The two readings of a heading that prints a program's new name and its old one after "Formerly": the new
    name with the rest of the line, then the old name with it. Empty when the heading prints no such clause."""
    m = FORMERLY_HEAD.match((head or "").strip())
    if not m or not m.group("new").strip() or not m.group("old").strip():
        return []
    return [m.group("new").strip() + m.group("rest"), m.group("old").strip() + m.group("rest")]


def site_heading_formerly(pg: dict, program: dict) -> str | None:
    """The "Formerly" reading of the page's heading that names the program by rule A (RC.heading_line), or None:
    where the heading prints no such clause, or neither name is the program's with its award. site_pinned() hands
    it to rule A on the page (RC.PIN_FORMERLY), so the page is read under the name its heading test passed (S832)."""
    h1 = pg.get("h1") if "h1" in pg else (pg.get("got") or {}).get("h1")
    title0 = "" if AC_PROGRAM.search(pg.get("url") or "") else site_title_head(pg)
    for h in ((h1 or "").strip(), title0):
        for v in formerly_heads(h) if h else []:
            if RC.heading_line([v], program.get("title"), program.get("award")) >= 0:
                return v
    return None


def site_heading_names(pg: dict, program: dict) -> tuple[bool, str]:
    """(whether the page's own heading prints the program's title with its award, the heading tested). The heading
    is the page's h1 as the capture holds it, which drop_banner_h1() blanks where the catalog prints one banner on
    every page (never read back from the raw load), else its title before the site's name (Coastline's pages,
    S381). Each is tested alone with the reader's rule A (RC.heading_line), so one never lends the other its award.
    The site's name follows a bar ("Accounting Certificate of Achievement | Academic Catalog") or, on Orange Coast's
    CourseLeaf pages, an angle bracket ("Geology, Associate in Science Degree for Transfer (AS-T) < Orange Coast
    College", S727), and rule A's length slack refuses a short title with the name left on; TITLE_SPLIT cuts both.
    Self-recall on San Bernardino Valley's filed sources: tests/program_requirements_site_pins_s720_test.py; on
    Orange Coast's: tests/program_requirements_lever_pins_s727_test.py."""
    h1 = pg.get("h1") if "h1" in pg else (pg.get("got") or {}).get("h1")
    title0 = site_title_head(pg)
    if AC_PROGRAM.search(pg.get("url") or ""):
        # An Acalog program page's title opens with the catalog's page-type label and closes with the college's name
        # ("Degree & Certificate: Journalism, AA-T - El Camino College"), so the label's word "Certificate" stood
        # beside every program's name and a certificate read as named on its sister transfer degree's page (S742's
        # self-recall on El Camino's filed sources: 3 false binds in 19,845 pairs, and 19866 on the page the capture
        # had handed it). The page's heading is its h1 alone; a blank h1 names nothing.
        title0 = ""
    heads = [x for x in ((h1 or "").strip(), title0) if x]
    named = any(RC.heading_line([x], program.get("title"), program.get("award")) >= 0
                for x in heads + [v for h in heads for v in formerly_heads(h)])
    if not named:
        # A heading that prints the title alone, its award on the line under it (S721).
        for x in heads:
            sub = site_award_subheading(pg, x, program)
            if sub:
                return True, "%s / %s" % (x, sub)
    return named, (heads[0] if heads else "")


# College of the Redwoods' eLumen pages head a degree with its title alone and print the award on the next line
# ("Automotive Technology" over "A.S. Degree ( 60.0 Credits )", page read 45381629186, S721), where a certificate's
# heading carries it ("Advanced Automotive Technology, CA"). The line under the heading binds only when it prints the
# award and nothing else (the award's words, Degree or of Achievement, a credits figure), so a department page whose
# heading is the department's name and whose next line names one of its programs with its award never stands in.
SITE_OPENING = 6             # the page's first lines, where its heading prints
SITE_AWARD_FIGURE = re.compile(r"\(\s*\d+(?:\.\d+)?(?:\s*-\s*\d+(?:\.\d+)?)?\s*(?:credits?|units?|hours?)\s*\)", re.I)
# The words an award line may print beside the award pattern's match: a transfer degree's line reads "A.A. Degree for
# Transfer", where the pattern matches "for Transfer" and leaves the A.A.; rule A still refuses a local degree on it.
SITE_AWARD_REST = {"degree", "of", "in", "achievement", "accomplishment", "proficiency", "a", "s", "t", "aa", "as",
                   "associate", "arts", "science", "for", "transfer"}


def site_award_line(line: str, award: str | None) -> bool:
    """Whether a line prints the program's award and nothing else."""
    arx = RC.award_pattern(award)
    if arx is None or not arx.search(line or ""):
        return False
    rest = SITE_AWARD_FIGURE.sub(" ", arx.sub(" ", line))
    return set(re.findall(r"[a-z]+", rest.lower())) <= SITE_AWARD_REST


def site_award_subheading(pg: dict, head: str, program: dict) -> str | None:
    """The award line under a heading that prints the program's title alone, or None: the heading must print in the
    page's opening lines and pass rule A without its award, and the line directly under it must print the award alone
    and pass rule A with the heading."""
    title, award = program.get("title"), program.get("award")
    if RC.heading_line([head], title, None) < 0:
        return None
    body = pg.get("body") if "body" in pg else (pg.get("got") or {}).get("body")
    lines = [ln.strip() for ln in (body or "").split("\n") if ln.strip()][:SITE_OPENING]
    key = lambda s: re.sub(r"\s+", " ", s).strip().lower()  # noqa: E731
    for j, ln in enumerate(lines):
        if key(ln) != key(head):
            continue
        sub = lines[j + 1] if j + 1 < len(lines) else ""
        return sub if site_award_line(sub, award) and RC.heading_line([head, sub], title, award) >= 0 else None
    return None


# S742: a pin's heading read with a word and its plural as one word. SITE_PLURAL_ON lets a test measure the reading
# with the fold off.
SITE_PLURAL_ON = True


def site_heading_plural(pg: dict, program: dict, programs: list | None = None) -> tuple[str | None, str]:
    """(the program's title as the page's heading prints it, that heading), or (None, "") when the plural reading
    shows nothing. A second reading of a pinned page's heading, taken only where site_heading_names() refuses it.

    The state's file titles Coastline 43057 "Communications Studies 2.0"; its own page's heading prints
    "Communication Studies 2.0, Associate in Arts Degree for Transfer", so rule A, which asks for every title word as
    written, refused a pin to that page (tests/program_requirements_lever_pins_s739_test.py), and the capture left the
    program on its department's landing page, where its record placed none of its courses.

    Each title word the heading does not print is swapped for the heading's own word where the two differ by one
    closing s (keep-better's singular(), the one definition of the fold), and site_heading_names() then reads the
    heading against the swapped title, award and all. The refusals, each a wrong join the fold could make:
      * no word swapped (the exact reading already said no, for another reason);
      * the title and the heading disagree about a version ("2.0" in one and not the other): rule A sets the version
        aside, so the legacy "Communication Studies" binds the 2.0 page's heading as before, but the fold never joins
        a legacy title to a 2.0 heading or a 2.0 title to a legacy one;
      * another program at the college has a title that holds every word of this one's only once a plural is folded
        (keep-better's plural_longer, which takes in a plural twin): the fold could not say whose page it is;
      * the heading prints another program's fuller title (site_fuller_title): Coastline's "Communications" A.A.
        against the heading "Communication Studies, Associate of Arts Degree", which is Communication Studies' own.
    programs is every program the state lists at the college; without it the last two refusals cannot be read and
    the fold shows nothing. The self-recall: tests/program_requirements_pin_plural_s742_test.py."""
    import _program_reread_keep_better as K
    title = program.get("title") or ""
    if not SITE_PLURAL_ON or not title or programs is None:
        return None, ""
    h1 = pg.get("h1") if "h1" in pg else (pg.get("got") or {}).get("h1")
    title0 = site_title_head(pg)
    if AC_PROGRAM.search(pg.get("url") or ""):
        title0 = ""           # an Acalog page's heading is its h1 alone (site_heading_names)
    want = K.page_words(title)
    for head in [x for x in ((h1 or "").strip(), title0) if x]:
        got = K.page_words(head)
        swap = site_plural_swap(title, got)
        if not swap or ("2.0" in want) != ("2.0" in got):
            continue
        if K.plural_longer(program, programs) or site_fuller_title(program, programs, got):
            return None, ""
        printed = re.sub(r"[A-Za-z]{3,}", lambda m: _as_cased(m.group(0), swap.get(m.group(0))), title)
        # The one heading alone, never the page's other heading or its raw load (got), with the body under it for the
        # award line a title-alone heading takes (site_award_subheading).
        body = pg.get("body") if "body" in pg else (pg.get("got") or {}).get("body")
        alone = {"url": pg.get("url"), "h1": head, "title": "", "body": body}
        if site_heading_names(alone, dict(program, title=printed))[0]:
            return printed, head
    return None, ""


def site_plural_swap(title: str, head_words: set[str]) -> dict[str, str]:
    """{a title word the heading does not print: the heading's word that differs from it by one closing s}. A word
    with two such words in the heading is left alone."""
    import _program_reread_keep_better as K
    swap = {}
    for w in set(re.findall(r"[A-Za-z]{3,}", title or "")):
        lw = w.lower()
        if lw in head_words:
            continue
        twins = [g for g in head_words if g != lw and K.singular({g}) == K.singular({lw})]
        if len(twins) == 1:
            swap[w] = twins[0]
    return swap


def site_fuller_title(program: dict, programs: list, head_words: set[str]) -> list[str]:
    """The college's other programs whose title, a plural aside, holds every word of this program's title and more,
    all of them printed in the heading: the heading is the fuller title's."""
    import _program_reread_keep_better as K
    want = K.singular(K.page_words(program.get("title")))
    printed = K.singular(head_words)
    out = []
    for x in programs or []:
        if str(x.get("control_number")) == str(program.get("control_number")):
            continue
        theirs = K.singular(K.page_words(x.get("title")))
        if want < theirs <= printed:
            out.append(str(x.get("control_number")))
    return sorted(out)


def _as_cased(word: str, to: str | None) -> str:
    """`to` in the case `word` is written in (its first letter's), or the word itself when there is no swap."""
    if not to:
        return word
    return to.capitalize() if word[:1].isupper() else to


def site_pinned(programs: list[dict], pages: list[dict], pins: dict[str, dict],
                held: dict[str, str] | None = None) -> dict[str, dict]:
    """Each pinned program's page: {control number: {"best": candidate} or {"why": refusal}}.

    A catalog-check round's pin (it carries `round`) whose heading names the program and which candidates() refuses
    only on the listed share (the coarse net, ACCEPT_SHARE coverage) binds low (round_low_bind: the candidate carries
    low_coverage, the entry its low_why), unless held, {page key: control number} of assign()'s pages, names another
    program on the page. A hand pin is read exactly as below.

    The pins are read hand pins first, then the round's, each in control-number order, and every page a pin binds
    holds it from the pins read after it (the second reader of #3983, its case E2): a round pin on a page an earlier
    pin bound, round or hand, is refused listed_twice, the holder named, never bound twice. A pinned program's page
    in held is not its own (its pin moves it, as a reconcile pin moved Citrus 11242 off 11240's page): it holds only
    the page its own pin binds.

    A pin binds only where the page was read, its own heading (its h1, or its title where the h1 is blank or a
    banner) prints every word of the program's title with its award (the reader's rule A heading test,
    kb/_reader_page_checks.py heading_line, on the heading alone, so a department list on the page body never
    stands in for it), and candidates() accepts it for the program on its
    own (the coarse net, ACCEPT_SHARE coverage, rules B and C). The pin moves only the program it names: every
    other program keeps the page assign() gave it, the pinned page included. A refused pin reads the program from
    no page (the capture files why), so a paid read never extracts it from the page the pin was meant to replace."""
    by_cn = {p["control_number"]: p for p in programs}
    by_url = {}
    for pg in pages:
        by_url.setdefault(_page_key(pg.get("url")), pg)
    out: dict[str, dict] = {}
    # assign()'s holders, less every pinned program (its pin moves it), and the pages bound so far, pin by pin.
    held = {k: h for k, h in (held or {}).items() if h not in pins}
    bound: dict[str, str] = {}
    order = sorted(pins.items(), key=lambda kv: (bool((kv[1] or {}).get("round")), kv[0]))
    for cn, pin in order:
        prog = by_cn.get(cn)
        if not prog or not prog.get("closed_list"):
            continue
        pg = by_url.get(_page_key(pin["url"]))
        if pg is None:
            out[cn] = {"why": "the pinned page was not read"}
            continue
        key = _page_key(pg.get("url"))
        if (pin or {}).get("round") and bound.get(key) not in (None, cn):
            out[cn] = {"why": "listed_twice: program %s's pin binds the pinned page" % bound[key],
                       "listed_twice": bound[key]}
            continue
        named, head = site_heading_names(pg, prog)
        as_printed, award_printed = None, None
        if not named and pin_printed(pin):
            # A catalog-check round's pin (kb/_catalog_check_round.py) names the title, and the award where it
            # differs, as the page's heading prints them: a person read the page and judged it the program's
            # (Sam's calls of 2026-11-28, EXACT and CLOSE). The heading is tested against those words alone, and the
            # record keeps the state's title and award; the bar and the close-match flag ride on it
            # (kb/_program_confidence_bar.py catalog_checks).
            as_printed = pin["printed_title"]
            award_printed = pin.get("printed_award", prog.get("award"))
            named, head = site_heading_names(pg, dict(prog, title=as_printed, award=award_printed or None))
            if not named:
                as_printed = award_printed = None
        if not named:
            # A second reading (S742), only where the first shows nothing: a title word and its plural are one word.
            as_printed, plural_head = site_heading_plural(pg, prog, programs)
            named, head = bool(as_printed), (plural_head or head)
        title_only = False
        if not named:
            # A third (Sam, 2026-11-29; S758): the heading prints the title (a round pin's printed title where it
            # names one) and no other award; the award's own words are not asked for.
            for t in [prog.get("title")] + ([pin["printed_title"]] if pin_printed(pin) else []):
                ok, alone = site_heading_title_only(pg, dict(prog, title=t))
                if ok:
                    named, head, title_only = True, alone, True
                    as_printed = t if t != prog.get("title") else None
                    break
        if not named:
            out[cn] = {"why": "the pinned page's heading (%r) does not print the program's title, or prints another "
                              "award" % head}
            continue
        # Its heading names it, so rule B's general-education check stands aside for this page (RC.PIN_HEADING, S721).
        prog = dict(prog, **{RC.PIN_HEADING: True})
        if title_only:
            # Rule A on the page (RC.site_page) asks the same of it: the title, its award left out.
            prog[RC.PIN_TITLE_ONLY] = True
        if as_printed:
            # The page is read under the title as its heading prints it, so rule A (RC.site_page) and the label read
            # the same word the heading test did; the source and the record keep the state's title.
            prog["title"] = as_printed
        if award_printed:
            prog["award"] = award_printed
        if not title_only:
            formerly = site_heading_formerly(pg, prog)
            if formerly:
                prog[RC.PIN_FORMERLY] = formerly
        cands = candidates(prog, [pg], programs, {})
        if not cands and (pin or {}).get("round"):
            # A catalog-check round's pin whose heading names the program binds at low coverage where the only loss
            # is the listed share (round_low_bind; Sam, 2026-11-29). A hand pin never reaches here.
            holder = held.get(key)
            low, low_why = round_low_bind(prog, pg, programs) if holder in (None, cn) else (None, None)
            if low is not None:
                out[cn] = {"best": dict(low, pinned=True, round=pin["round"]), "low_why": low_why}
                bound.setdefault(key, cn)
                continue
            if holder not in (None, cn):
                out[cn] = {"why": "listed_twice: the pinned page is no candidate, and program %s holds it" % holder,
                           "listed_twice": holder}
                continue
        if not cands:
            why = None
            if RC.applies(prog):
                body = (pg.get("got") or {}).get("body") or pg.get("body") or ""
                _, why = RC.site_page(pg, prog, body, P.find_codes(body, prog.get("closed_list") or []), "innerText")
            out[cn] = {"why": "the pinned page is no candidate: %s"
                              % (why or (near_miss(prog, [pg]) or {}).get("why") or "")}
            continue
        # A round's pin stamps its round on the page it binds (S755), so X.sendable() sends it on the pin; a hand pin
        # carries none and is read as before.
        out[cn] = {"best": dict(cands[0], pinned=True, **({"round": pin["round"]} if (pin or {}).get("round") else {}))}
        bound.setdefault(key, cn)
    return out


def pin_printed(pin: dict | None) -> bool:
    """Whether a site_pages pin names the heading's own title (printed_title): only a committed catalog-check round's
    pin does (kb/_catalog_check_round.py, its round named), so a hand pin's heading test is unchanged."""
    import _catalog_check_round as CR
    p = pin or {}
    return bool(p.get("printed_title")) and p.get("round") == CR.ROUND_ID


def cd_site_pins(pins: dict[str, dict], pages: list[dict]) -> dict[str, dict]:
    """A Coursedog catalog's pins as its road reads them: a pin names a program's address (.../programs/AS.AGRI) and
    the road reads that program's Requisites tab under it (.../programs/AS.AGRI/requirements-ipyf8), so a pin takes
    the address of the tab read for the same program code. A pin whose program no tab was read for is left as
    written, and site_pinned() refuses it as not read."""
    by_code = {}
    for pg in pages:
        if pg.get("code"):
            by_code.setdefault(str(pg["code"]), pg.get("url"))
    out = {}
    for cn, pin in pins.items():
        m = re.search(r"/programs/([^/?#]+)/?$", urllib.parse.urlparse(pin.get("url") or "").path)
        code = urllib.parse.unquote(m.group(1)) if m else None
        out[cn] = dict(pin, url=by_code[code]) if code in by_code and by_code[code] else pin
    return out


def with_site_pins(given: dict[str, dict], pinned: dict[str, dict], pins: dict[str, dict]) -> tuple[dict, dict]:
    """(assign()'s result with each bound pin's page in place of its program's, the capture's site_pins account).
    Only a bound pin's program changes; a refused one keeps assign()'s entry here, and the capture reads it from no
    page (its "why" in pinned)."""
    out = dict(given)
    for cn, got in pinned.items():
        if "best" in got:
            out[cn] = {"best": got["best"]}
    account = {cn: (dict({"url": pins[cn]["url"], "bound": True},
                         **({"low_page_coverage": True, "why": got["low_why"]} if got.get("low_why") else {}))
                    if "best" in got else
                    {"url": pins[cn]["url"], "bound": False, "why": got["why"]}) for cn, got in pinned.items()}
    return out, account


# A pin site_pinned() passes over (S773n, f-pin-passed-over-without-closed-list-s773n): it reads only a pinned program
# that has a closed course list, and it wrote nothing of the others, so a capture's site_pins named 9 of the 35 item 1
# pins six colleges were handed and read null where every pin was passed over. Each now has its line in the account.
PIN_NO_CLOSED_LIST = "no_closed_list"
PIN_NOT_IN_PROGRAMS = "not_in_programs"
PIN_PASSED_WHY = {
    PIN_NO_CLOSED_LIST: "passed over: the program has no closed course list, so no pin is tried for it "
                        "(catalog_lookup, where this capture ran the title-and-award lookup, holds its answer)",
    PIN_NOT_IN_PROGRAMS: "passed over: the pinned control number is not among the programs this capture read",
}


def site_pins_passed(programs: list[dict], pins: dict[str, dict], pinned: dict[str, dict]) -> dict[str, dict]:
    """The account of each pin site_pinned() wrote nothing for: {control number: {url, bound: False, passed_over,
    why}}. passed_over is no_closed_list (the program is read by the title-and-award lookup alone) or
    not_in_programs (the capture read no such program: a limit, a prior-year read, or a pin on a retired number).
    No record changes: a no-closed-list program keeps its no_closed_list source, and the lookup's answer joins the
    line once it has run (site_pins_lookup)."""
    by_cn = {p["control_number"]: p for p in programs}
    out: dict[str, dict] = {}
    for cn, pin in sorted(pins.items()):
        if cn in pinned:
            continue
        kind = PIN_NOT_IN_PROGRAMS if cn not in by_cn else PIN_NO_CLOSED_LIST
        if kind == PIN_NO_CLOSED_LIST and by_cn[cn].get("closed_list"):
            # site_pinned() accounts for every closed-list program it is handed; one absent here was never handed.
            continue
        out[cn] = {"url": pin["url"], "bound": False, "passed_over": kind, "why": PIN_PASSED_WHY[kind]}
    return out


def site_pins_lookup(account: dict | None, answers: dict[str, dict]) -> None:
    """Each passed-over no-closed-list pin's line takes the lookup's answer for its program: the result, the reason
    where it names one, the page it found, and whether that page is the pinned one (at_pinned_page)."""
    for cn, line in (account or {}).items():
        ans = answers.get(cn)
        if line.get("passed_over") != PIN_NO_CLOSED_LIST or not ans:
            continue
        got = {"result": ans.get("result")}
        if ans.get("why"):
            got["why"] = ans["why"]
        url = (ans.get("page") or {}).get("url")
        if url:
            got["url"] = url
            got["at_pinned_page"] = _page_key(url) == _page_key(line.get("url"))
        line["catalog_lookup"] = got


# THE LOOKUP TAKES A PIN (S811; Sam, 2026-12-14, "unblock the programs Not complete yet wherever possible"; the next
# PR S773n named, hunt-programs-i1read-pins-not-tried-s773n). A no-closed-list program's pin was passed over: the
# title-and-award lookup read the program alone, and 314 still-to-pass programs carry a pin from Sam's item 1 sort, a
# person's site_pages entry or a catalog-check round. A pin a person or Sam's sort named is settled: where its page is
# among the pages read, it is the program's answer, whatever the lookup matched (the lookup's own answer is kept as
# lookup_said). The found page still passes the reader's page checks in ncl_found_source (rules B, C and A) before it
# is filed, so a pin to a course-descriptions page stays unfiled with its reason.
PIN_BASIS = "pin"


def ncl_take_pins(answers: dict[str, dict], programs: list[dict], pages: list[dict], pins: dict[str, dict]) -> int:
    """Each no-closed-list program with a pin whose page was read takes it as its found answer, in place; returns
    how many did. A program with a closed list, a pin whose page no read reached, or a program the lookup did not
    answer is left as it is."""
    read = {}
    for pg in pages:
        read.setdefault(_page_key(pg.get("url")), pg)
    took = 0
    by_cn = {p["control_number"]: p for p in programs}
    for cn, pin in sorted((pins or {}).items()):
        prog, ans = by_cn.get(cn), answers.get(cn)
        if prog is None or prog.get("closed_list") or ans is None:
            continue
        pg = read.get(_page_key(pin.get("url")))
        if pg is None:
            ans["pin"] = {"url": pin.get("url"), "taken": False, "why": "the pinned page was not among the pages read"}
            continue
        if ans.get("result") == "found" and _page_key((ans.get("page") or {}).get("url")) == _page_key(pg.get("url")):
            ans["pin"] = {"url": pin.get("url"), "taken": True, "agrees": True}
            continue
        said = {k: v for k, v in ans.items() if k != "pin"}
        ans.clear()
        ans.update({"result": "found", "basis": PIN_BASIS,
                    "page": {"url": pg.get("url"), "title": pg.get("title"), "h1": pg.get("h1"),
                             "awards": sorted(ncl_award_kinds(pg)), "award": "pinned", "title_share": None,
                             "heading_share": None},
                    "pin": {"url": pin.get("url"), "taken": True, "evidence": pin.get("evidence"),
                            "round": pin.get("round")},
                    "lookup_said": said})
        took += 1
    return took


def capture(college: str, out_dir: str, limit: int = 0) -> int:
    t0 = time.time()
    programs = college_programs(college)
    if limit:
        programs = programs[:limit]
    reg = P.fetch_registry(college)
    prior, refused = prior_read(os.environ.get("CAPTURE_PRIOR"), reg, programs)
    if refused:
        os.makedirs(out_dir, exist_ok=True)
        _write(os.path.join(out_dir, "capture.json"), {"college": college, "stopped": refused})
        print(refused)
        return 1
    if not prior:
        # The reader's page checks read the programs whose filed record places none of their courses (S683).
        RC.mark(programs, os.path.join(COLLEGE_DIR, slug_of(college)))
    if prior:
        programs = [p for p in programs if p["control_number"] in prior["only"]]
        reg = prior_reg(reg, prior)
        # The prior year's pages print that year's codes (course_renumbers_by_year; S663).
        import _program_requirements_reconcile as RY
        programs = with_renumbers(programs, RY.course_renumbers(college, year=prior["catalog_year"]),
                                  (RY.load_steps().get(college) or {}).get("prefix_aliases"))
    start = reg.get("catalog_url")
    report = {"college": college, "catalog_url": start, "platform": reg.get("catalog_platform"),
              "catalog_year": reg.get("catalog_year"), "programs": len(programs),
              "with_closed_list": sum(1 for p in programs if p["closed_list"]),
              "started": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}
    if prior:
        report["prior"] = prior
    os.makedirs(os.path.join(out_dir, "sources"), exist_ok=True)
    platform = reg.get("catalog_platform")
    hf = hand_filed(college) if not prior else None   # a prior-year read opens on the catalog's own pages
    if hf:
        if hf["meta"].get("catalog_year"):
            # A refused host's row often names no year; the person who fetched the file names it.
            reg = dict(reg, catalog_year=hf["meta"]["catalog_year"])
            report["catalog_year"] = reg["catalog_year"]
        recs = capture_pdf(college, out_dir, programs, reg, report, hf)
        return finish_capture(college, out_dir, recs, report, t0, marked_set(programs))
    if prefer_site(platform, os.environ.get("CAPTURE_ROUTE")) and start:
        report["route"] = "site (a Coursedog catalog reads from its site; a PDF procedure step is set aside unless route=pdf)"
        if is_reread(os.environ.get("CAPTURE_ROUTE")):
            plan = cd_reread_plan(os.path.join(COLLEGE_DIR, slug_of(college)))
            if not plan:
                report["stopped"] = ("route=challenged re-reads the codes a filed Coursedog capture recorded as "
                                     "challenged; no filed capture of %s names one" % college)
                _write(os.path.join(out_dir, "capture.json"), report)
                print(report["stopped"])
                return 1
            report["reread"] = plan
            report["route"] = ("challenged (the %d codes %s named as %s, at %.0f s between loads, stopping at the "
                               "first challenge)" % (len(plan["codes"]), plan["from"], plan["named_as"], CD_REREAD_DELAY_S))
        elif is_slow(os.environ.get("CAPTURE_ROUTE")):
            report["slow"] = True
            report["route"] = ("slow (the whole site read at %.0f s between loads, stopping at the first challenge)"
                               % CD_REREAD_DELAY_S)
    elif reads_as_pdf(reg) and (start or reg.get("procedure")):
        year = (P.procedure_catalog(reg.get("procedure")) or {}).get("catalog_year")
        if year and not reg.get("catalog_year"):
            # A row naming the catalog's page names no year; the step that names its file does (S407).
            reg = dict(reg, catalog_year=year)
            report.update(catalog_year=year, catalog_year_from="the procedure record's catalog step")
        recs = capture_pdf(college, out_dir, programs, reg, report)
        return finish_capture(college, out_dir, recs, report, t0, marked_set(programs))
    # A college's own HTML catalog (custom_html, S404) takes CourseLeaf's road: its
    # sitemap, or its front page's program indexes, then each page's children.
    if (report.get("reread") or report.get("slow")) and platform != "coursedog":
        report["stopped"] = "route=%s reads a Coursedog catalog only; %s reads %s" % (
            os.environ.get("CAPTURE_ROUTE"), college, platform)
        _write(os.path.join(out_dir, "capture.json"), report)
        print(report["stopped"])
        return 1
    if not start or platform not in ("courseleaf", "curriqunet", "elumen", "acalog", "custom_html", "smartcatalog", "coursedog"):
        # Phase 2 opens on CourseLeaf (Cerritos), curriQunet (S357), eLumen (S380), Acalog (S389), SmartCatalog (S411,
        # the generic road through child_base()) and Coursedog (S414); another platform names its own enumeration first.
        report["stopped"] = ("this pass enumerates CourseLeaf, curriQunet, eLumen, Acalog, SmartCatalog and own-HTML catalogs; "
                             "%s reads %s" % (college, platform))
        _write(os.path.join(out_dir, "capture.json"), report)
        print(report["stopped"])
        return 1
    delay = int(os.environ.get("CENSUS_DELAY_MS", "4000"))
    pw, browser, reader = P.open_reader(delay)
    cache: dict = {}
    site_pins: dict = {}
    try:
        scope = None
        if platform == "curriqunet":
            urls = []
            pages = cq_pages(reader, start, report)
            # A site_pages pin on a curriQunet catalog (S721) binds on an entry the index walk read (its view
            # address, prefix + aliaspath), and is refused as not read otherwise.
            site_pins = site_pin_entries(college)
            print("%s: %d programs (%d with a course list), %d curriQunet program pages, %.1f s between loads"
                  % (college, len(programs), report["with_closed_list"], len(pages), delay / 1000), flush=True)
        elif platform == "elumen":
            urls, pages = [], el_pages_fast(reader, start, report, reg.get("procedure"), cache)
            if not pages:
                # The publish calls gave no program: read the menu's pages rendered.
                urls = el_pages(reader, start, cache, report)
            # A site_pages pin on an eLumen catalog (S721): the publish calls read every page the menu lists, so a
            # pin binds on a page among them and is refused as not read otherwise; the rendered road queues it.
            site_pins = site_pin_entries(college)
            if urls:
                urls += [pin["url"] for _, pin in sorted(site_pins.items()) if pin["url"] not in urls]
            print("%s: %d programs (%d with a course list), %d eLumen program pages (%s), %.1f s between loads"
                  % (college, len(programs), report["with_closed_list"], len(pages) or len(urls),
                     "publish/content" if pages else "rendered", delay / 1000), flush=True)
        elif platform == "coursedog":
            urls, pages = [], cd_pages(reader, start, report, cache)
            # A site_pages pin on a Coursedog catalog (S755, the blocked-120 round): it binds on the Requisites tab
            # the road read for the pinned program's code, and is refused as not read otherwise (cd_site_pins).
            site_pins = cd_site_pins(site_pin_entries(college), pages)
            print("%s: %d programs (%d with a course list), %d Coursedog Requisites pages, %.1f s between loads"
                  % (college, len(programs), report["with_closed_list"], len(pages), delay / 1000), flush=True)
        elif platform == "acalog":
            urls, pages = ac_urls(reader, start, cache, report)[:MAX_PAGES], []
            read_year = report["acalog"].get("catalog_year_read")
            if read_year and not reg.get("catalog_year"):
                # Each record's source carries the registry's year, and the load stamps the report's.
                reg = dict(reg, catalog_year=read_year)
                report["catalog_year"] = read_year
                report["catalog_year_from"] = report["acalog"].get("catalog_year_from")
            elif read_year and read_year != reg.get("catalog_year"):
                report["catalog_year_page_differs"] = read_year
            # A site_pages pin on an Acalog catalog (S742): El Camino's site map lists a certificate's own page beside
            # its sister degree's, and assign() handed 19861, 19866, 38948, 43993 and 19883 the degree's. Until now
            # this road never read the pins (read 45773663927 filed no site_pins account and bound each certificate
            # to its degree page as before). A pin is read in the catalog being read alone (ac_site_pins).
            site_pins = ac_site_pins(site_pin_entries(college), report["acalog"].get("base"),
                                     report["acalog"].get("catoid"))
            urls = ac_queue_pins(urls, site_pins, report["acalog"].get("base"), report["acalog"].get("catoid"))
            print("%s: %d programs (%d with a course list), %d Acalog program pages (catalog %s), %.1f s between loads"
                  % (college, len(programs), report["with_closed_list"], len(urls),
                     report["acalog"].get("catoid"), delay / 1000), flush=True)
        else:
            scope = district_scope(start, host_registry_urls(start)) or year_scope(start, platform)
            report["scope"] = scope
            sm = read_sitemap(reader, start)
            urls = program_candidates(sm["pages"], start, scope)
            report["sitemap"] = {"url": sm["url"], "status": sm["status"], "listed": len(sm["pages"]),
                                 "nested": len(sm["nested"]), "program_pages": len(urls),
                                 "refused": sm.get("refused"), "errors": sm.get("errors"),
                                 "failed": sm.get("failed"), "challenged": sm.get("challenged")}
            listing_failed = (len(sm.get("errors") or []) + len(sm.get("failed") or [])
                              + len(sm.get("challenged") or []))
            if len(urls) < 0.3 * report["with_closed_list"]:
                index_failed: list = []
                urls = program_candidates(index_links(reader, start, cache, index_failed), start, scope)
                report["index_fallback"] = len(urls)
                report["index_failed"] = index_failed
                # The index replaces the sitemap's pages: its own failures are what lost pages.
                listing_failed = len(index_failed)
            report["listing_failed"] = listing_failed
            urls = urls[:MAX_PAGES]
            # A site_pages pin's page is read whether or not the listing named it (S720).
            site_pins = site_pin_entries(college)
            urls += [pin["url"] for _, pin in sorted(site_pins.items()) if pin["url"] not in urls]
            pages = []
            print("%s: %d programs (%d with a course list), %d candidate pages, %.1f s between loads"
                  % (college, len(programs), report["with_closed_list"], len(urls), delay / 1000), flush=True)
        # A page's own program pages beneath it are read too (child_pages()), once each.
        queue, seen, i = list(urls), set(urls), 0
        unanswered: list[dict] = []
        # A bot check on an index page stops the read before its first program page (S683). A Coursedog
        # catalog keeps its own account of challenges (cd_challenged_programs, S646).
        if platform != "coursedog":
            site_challenge(report, next((g for g in cache.values() if g.get("access") == "challenge"), None), reader)
        while i < len(queue) and not report.get("site_challenge"):
            u = queue[i]
            i += 1
            got = P.load(reader, u, cache, platform == "elumen")   # an eLumen view fills in late
            if platform != "coursedog" and site_challenge(report, got, reader):
                break
            if got.get("access") != "ok":
                unanswered.append(unanswered_page(u, got))
                continue
            if platform not in ("curriqunet", "elumen", "acalog"):
                for kid in child_pages(child_base(got.get("final_url") or u, platform), got.get("links"), start, scope):
                    if kid not in seen and len(queue) < MAX_PAGES:
                        seen.add(kid)
                        queue.append(kid)
            got["links"] = (got.get("links") or [])[:300]   # a program page's menus need not ride in memory
            pages.append({"url": got.get("final_url") or u, "title": got.get("title"), "h1": got.get("h1"),
                          "body": got.get("body"), "content": got.get("content"), "got": got,
                          "codes": page_net(got)})
            if i % 50 == 0:
                print("  read %d of %d pages" % (i, len(queue)), flush=True)
        report["pages_read"] = len(pages)
        report["pages_listed"], report["pages_answered"], report["listing_failed"] = \
            pages_account(report, platform, len(queue))
        report.update(unanswered_account(unanswered))
        if platform not in ("curriqunet", "elumen", "acalog"):
            report["child_pages"] = len(queue) - len(urls)
        report["banner_h1"] = drop_banner_h1(pages)
        recs, fallback = [], 0
        P.MAX_LOADS = FALLBACK_LOADS      # the link search, shorter here: most programs already have a page
        given = assign(programs, pages)
        if sibling_split_on():
            report["sibling_measure"] = sibling_measure(college, programs, pages, reg, given)
        held, _beside = sibling_held(given)
        pinned_site = site_pinned(programs, pages, site_pins, held) if site_pins else {}
        if pinned_site:
            given, report["site_pins"] = with_site_pins(given, pinned_site, site_pins)
            given = drop_orphan_splits(given)
            for cn, got in pinned_site.items():
                if "why" in got:
                    print("::warning::%s %s: the reconcile entry's site_pages pin is refused (%s); no page is read "
                          "for it" % (college, cn, got["why"]), flush=True)
        passed_pins = site_pins_passed(programs, site_pins, pinned_site) if site_pins else {}
        if passed_pins:
            report["site_pins"] = dict(report.get("site_pins") or {}, **passed_pins)
            print("%s: %d pin(s) passed over, each named in site_pins (%s)"
                  % (college, len(passed_pins), ", ".join(sorted(passed_pins))), flush=True)
        refused = {}
        taken = {((g or {}).get("best") or {}).get("url") for g in given.values()} - {None}
        if platform == "coursedog":
            own_codes, shared_codes = cd_read_codes(os.path.join(COLLEGE_DIR, slug_of(college)),
                                                    (report.get("coursedog") or {}).get("root") or start)
            refused = cd_challenged_programs(programs, report.get("coursedog") or {}, own_codes, shared_codes,
                                             {cn for cn, g in given.items() if g.get("best")})
        for prog in programs:
            if not prog["closed_list"]:
                rec = source_record(college, prog, reg, None, "no_closed_list")
            elif prog["control_number"] in refused:
                # Its own page answered a bot check: no other page stands in for it (S646).
                rec = source_record(college, prog, reg, None, "page_challenged")
                rec["challenged_code"] = refused[prog["control_number"]]
            elif ("why" in (pinned_site.get(prog["control_number"]) or {})
                  and (low := round_pin_low_source(college, prog, reg, site_pins.get(prog["control_number"]),
                                                   pages, taken))):
                # A refused catalog-check round pin (S755): Sam's call is "file, low bar", so the page COBIx named is
                # filed with low_page_coverage, as conversion 7 files a near miss; rule B stays hard.
                rec = low
                rec["near_miss"]["why"] = "the round's pin is refused: %s" % pinned_site[prog["control_number"]]["why"]
            elif "why" in (pinned_site.get(prog["control_number"]) or {}):
                # A refused site_pages pin (S720): no other page stands in for the one a person named.
                rec = source_record(college, prog, reg, None, "not_found")
                rec["near_miss"] = {"url": site_pins[prog["control_number"]]["url"],
                                    "why": "the reconcile entry's site_pages pin is refused: %s"
                                           % pinned_site[prog["control_number"]]["why"]}
            else:
                g = given.get(prog["control_number"]) or {}
                best, method = g.get("best"), "sitemap_page"
                if best is None and g.get("lost"):
                    # Its pages went to programs they name more fully; the link
                    # search would only find one of them again.
                    rec = source_record(college, prog, reg, None, "page_claimed")
                    rec["lost_pages"] = g["lost"]
                    if g.get("sibling_refused"):
                        rec["sibling_refused"] = g["sibling_refused"]   # why no lost page splits (S803n)
                    recs.append(rec)
                    _write(os.path.join(out_dir, "sources", prog["control_number"] + ".json"), rec)
                    print("%-6s page_claimed %s" % (prog["control_number"], g["lost"][0]), flush=True)
                    continue
                if best is None and report.get("site_challenge"):
                    # The read stopped at a bot check (S683): no link search loads the host again, and a program
                    # whose page was not reached is refused, never absent from the catalog.
                    rec = source_record(college, prog, reg, None, "page_challenged")
                    rec["challenged_at"] = report["site_challenge"]["stopped_at"]
                    recs.append(rec)
                    _write(os.path.join(out_dir, "sources", prog["control_number"] + ".json"), rec)
                    print("%-6s page_challenged %s" % (prog["control_number"], rec["challenged_at"]), flush=True)
                    continue
                # A curriQunet catalog has no links to search: its index is the whole list.
                # An eLumen catalog's menu is the whole list too; its links would find it again,
                # and so would an Acalog catalog's site map or program pages.
                if best is None and fallback < MAX_FALLBACKS and platform not in ("curriqunet", "elumen", "acalog", "coursedog"):
                    fallback += 1
                    res = P.locate_html(reader, {"title": prog["title"], "award": prog["award"]},
                                        prog["closed_list"], start, cache, False)
                    b = res["best"] or {}
                    if b and RC.applies(prog):
                        # Rules B, C and A (S683) on the page the link search found, as on every page read.
                        got_b = b.get("got") or {}
                        kept, _ = RC.site_page({"url": b.get("url"), "h1": got_b.get("h1"), "title": got_b.get("title"),
                                                "got": got_b}, prog, b.get("text") or "", b.get("found") or {},
                                               b.get("field") or "innerText")
                        b = dict(b, text=kept[0], found=kept[1], field=kept[2],
                                 coverage=P.coverage(kept[1], prog["closed_list"])) if kept else {}
                    if b.get("coverage", 0.0) >= P.ACCEPT_SHARE and link_page_ok(b.get("url") or "", scope):
                        best, method = dict(b, label=None), "link_search"
                rec = source_record(college, prog, reg, best, method if best else "not_found")
                if best and best.get("pinned"):
                    rec["source"]["pinned"] = True
                    if best.get("round"):
                        # The catalog-check round whose pin bound the page (S755): X.sendable() sends it on the pin.
                        rec["source"]["round"] = best["round"]
                if best and best.get("low_coverage"):
                    # A round pin bound at low coverage (round_low_bind, Sam 2026-11-29): its bar flags
                    # low_page_coverage.
                    rec["low_coverage"] = True
                    rec["near_miss"] = {"url": best["url"], "why": "the round's pin binds low: %s"
                                        % (pinned_site.get(prog["control_number"]) or {}).get("low_why")}
                if not best:
                    nm = near_miss(prog, pages)
                    # Conversion 7: a page that names the title and award, short only on the listed share, is filed.
                    low = file_low_coverage(college, prog, reg, nm, pages, taken)
                    if low is not None:
                        rec = low
                    else:
                        rec["near_miss"] = nm
            if (rec.get("source") or {}).get("url") and rec.get("method") != "not_found":
                taken.add(rec["source"]["url"])   # S753, finding 2: a page filed here is held from the next program
            recs.append(rec)
            _write(os.path.join(out_dir, "sources", prog["control_number"] + ".json"), rec)
            print("%-6s %-12s cov %-5s %s" % (prog["control_number"], rec["method"][:12], rec["coverage"],
                                              (rec.get("source") or {}).get("url") or ""), flush=True)
        # After every closed-list program has its page: the no-closed-list programs, by title and award, on
        # the pages read (ncl_lookup, S652). A re-read reads a few codes, so it looks up nothing.
        # A prior-year read's pages sit under the catalog's archive path (Catalog/archive/71/...), which ncl_pages
        # refuses as an archived copy (ARCHIVED); its programs are read by their closed lists alone (COBIx on #3382).
        if ncl_lookup_on() and not report.get("reread") and not report.get("prior"):
            own = ncl_own(recs)
            folder = os.path.join(COLLEGE_DIR, slug_of(college))
            answers, test = ncl_lookup(programs, pages, own,
                                       ncl_listed_names(report.get("coursedog")) if platform == "coursedog" else None,
                                       ncl_named(recs), college, reg.get("catalog_year"),
                                       filed=ncl_filed_records(folder), yielded=ncl_filed_yields(folder),
                                       held_out=ncl_held_out(folder))
            # A person's or Sam's pin is the program's answer where its page was read (ncl_take_pins, S811).
            pins_taken = ncl_take_pins(answers, programs, pages, site_pins)
            if pins_taken:
                print("%s: %d no-closed-list program(s) take their pinned page as the lookup's answer"
                      % (college, pins_taken), flush=True)
            # A page a no-closed-list program took back (ncl_yield, S668): its holder is read from no page now.
            site_pins_lookup(report.get("site_pins"), answers)
            took = {a["took_from"]: cn for cn, a in answers.items() if a.get("took_from")}
            by_cn = {p["control_number"]: p for p in programs}
            for i, rec in enumerate(recs):
                taker = took.get(rec["control_number"])
                if taker is None:
                    continue
                lost = (rec.get("source") or {}).get("url") or answers[taker]["page"]["url"]
                recs[i] = source_record(college, by_cn[rec["control_number"]], reg, None, "page_claimed")
                recs[i].update(lost_pages=[lost], yielded_to=taker)
                _write(os.path.join(out_dir, "sources", rec["control_number"] + ".json"), recs[i])
                print("%-6s page_claimed %s (yielded to %s)" % (rec["control_number"], lost, taker), flush=True)
            # a sister split beside a holder that yielded its page goes with it (sibling_held)
            for i, gone in yielded_sisters(recs, took):
                rec = recs[i]
                url = rec["source"]["url"]
                recs[i] = source_record(college, by_cn[rec["control_number"]], reg, None, "page_claimed")
                recs[i].update(lost_pages=[url], sibling_refused=[
                    {"url": url, "why": "its holder %s yielded the page to %s" % (gone, took[gone])}])
                _write(os.path.join(out_dir, "sources", rec["control_number"] + ".json"), recs[i])
                print("%-6s page_claimed %s (its holder %s yielded it)" % (rec["control_number"], url, gone),
                      flush=True)
            # S748, S750, S752: each looked-up program's record, a found page as its source at every college, the
            # recall this capture measures on its own pages on the record's bar (ncl_file_found).
            found_read = ncl_file_found(
                college, recs, programs, pages, answers, reg, ncl_filed_records(folder),
                lambda rec: _write(os.path.join(out_dir, "sources", rec["control_number"] + ".json"), rec))
            report["catalog_lookup"] = ncl_account(recs, answers, test, reg.get("catalog_year"), found_read)
    finally:
        browser.close()
        pw.stop()
    report["loads"] = reader.loads
    return finish_capture(college, out_dir, recs, report, t0, marked_set(programs))


GONE = (404, 410)   # the host's answer that a page is not there, never a lost page


def load_failed(got: dict | None) -> bool:
    """A listing page (an index, a hub, a site map) that did not answer: any access but ok, short of
    the host saying the page is gone."""
    return (got or {}).get("access") != "ok" and (got or {}).get("status") not in GONE


def failed_calls(errors: list | None) -> int:
    """The calls a reader's error list records as failed for good: a retry note is not one (the call
    was made again), and a 404 or 410 is the host's answer that the page is not there."""
    n = 0
    for e in errors or []:
        e = str(e)
        if e.endswith("(tried again)") or re.search(r": HTTP (?:404|410)$", e):
            continue
        n += 1
    return n


UNANSWERED_KEPT = 100   # addresses a capture files; the count and the tally by status cover every one


def unanswered_page(url: str, got: dict) -> dict:
    """One listed page that did not answer, as the capture files it: its address, what the reader made
    of it (access) and what the server returned (status), with the reader's error when it gave one.
    College of San Mateo's free captures of Dec 13 and Dec 17 (run 50018928959) each answered 241 of 277
    pages and named none of the 36, so a dead link and a slow page read alike and three programs with
    text waited behind pages nobody could name (hunt-programs-san-mateo-unanswered-pages-carry-no-status-s830)."""
    got = got or {}
    row = {"url": url, "access": got.get("access") or "no_answer", "status": got.get("status")}
    final = got.get("final_url")
    if final and final != url:
        row["final_url"] = final
    if got.get("error"):
        row["error"] = str(got["error"]).splitlines()[0][:200]
    return row


def unanswered_account(rows: list[dict]) -> dict:
    """The capture's account of its unanswered pages: how many, a tally by access and status that covers
    every one, and the first UNANSWERED_KEPT addresses. Nothing here changes pages_listed or
    pages_answered; a capture that answered every page files the count 0 and two empty values."""
    by: dict[str, int] = {}
    for r in rows:
        key = "%s %s" % (r.get("access"), r.get("status") if r.get("status") is not None else "no status")
        by[key] = by.get(key, 0) + 1
    return {"pages_unanswered": len(rows),
            "pages_unanswered_by_status": dict(sorted(by.items(), key=lambda kv: (-kv[1], kv[0]))),
            "pages_unanswered_list": rows[:UNANSWERED_KEPT]}


def pages_account(report: dict, platform: str | None, queue_len: int) -> tuple[int, int, int]:
    """The pages a capture listed to read, the pages that answered, and the listing calls that failed,
    whichever reader listed them (S644). A capture that met HTTP 503s filed a partial read as if
    complete: Rio Hondo's reconcile 43142240927 read 34 of 328 pages and said nothing (lessons, S640).
    The wave's verify (kb/_program_requirements_wave.py) holds a capture that answered under 90% of what
    it listed. A listing call that failed (a nested sitemap, an index or hub page, a menu, department or
    child call, a search page) lost pages no count of answers can see, so each one counts as a page
    listed and not answered.
    Listed: the page queue (a sitemap or index and its child pages; Acalog's program pages; eLumen's
    rendered menu), else the reader's own list (curriQunet's entries, eLumen's publish slugs,
    Coursedog's program search, at the larger of its stated total and the rows it gave). Answered: the
    pages read whose text came back (pages_read)."""
    answered = report.get("pages_read") or 0
    if queue_len:
        sub = (report.get("acalog") if platform == "acalog"
               else report.get("elumen") if platform == "elumen" else report)
        failed = (sub or {}).get("listing_failed") or 0
        return queue_len + failed, answered, failed
    if platform == "curriqunet":
        cq = report.get("curriqunet") or {}
        listed = cq.get("entries_read") or 0
        # A page call that failed is already listed and unanswered; the rest are index and child calls.
        failed = max(0, (cq.get("failed_calls") or 0) - max(0, listed - answered))
        return listed + failed, answered, failed
    if platform == "elumen":
        el = report.get("elumen") or {}
        failed = el.get("listing_failed") or 0
        return (el.get("program_pages_listed") or 0) + failed, answered, failed
    if platform == "coursedog":
        cd = report.get("coursedog") or {}
        failed = len(cd.get("errors") or [])
        listed = max(cd.get("listed") or 0, len(cd.get("catalog") or []))
        return listed + failed, answered, failed
    return 0, answered, 0


def marked_set(programs: list[dict]) -> set[str]:
    """The control numbers the page checks read this run (RC.MARK)."""
    return {p["control_number"] for p in programs if p.get(RC.MARK)}


def finish_capture(college: str, out_dir: str, recs: list[dict], report: dict, t0: float,
                   marked: set[str] | None = None) -> int:
    """The run's account, written as capture.json, whichever reader found the pages. Each not_found of a program the
    page checks read (marked) carries page_checks in its near_miss, whichever branch filed it (the low-coverage miss,
    a site capture), so RC.refused_filed() keeps it under the rules (S689 review, finding 3)."""
    marked = marked or set()

    def near(r: dict):
        if r["control_number"] not in marked:
            return r.get("near_miss")
        return dict(r.get("near_miss") or {}, page_checks=True)
    urls_used: dict[str, list[str]] = {}
    for r in recs:
        if r.get("source"):
            urls_used.setdefault(r["source"]["url"], []).append(r["control_number"])
    report.update(
        seconds=round(time.time() - t0, 1),
        found=sum(1 for r in recs if r.get("source")),
        by_method={m: sum(1 for r in recs if r["method"] == m)
                   for m in sorted({r["method"] for r in recs})},
        shared_pages={u: cns for u, cns in urls_used.items() if len(cns) > 1},
        # The state's status rides with each program the read reached no page for, so a later refile
        # (refile-kept) can tell a teach-out program from an offered one without a live read (S647).
        not_found=[{"control_number": r["control_number"], "title": r["title"], "award": r["award"],
                    "near_miss": near(r), "status": r.get("status")}
                   for r in recs if r["method"] in NO_READ],
        page_claimed=[dict({"control_number": r["control_number"], "title": r["title"], "award": r["award"],
                            "pages": r.get("lost_pages"), "status": r.get("status")},
                           **({"sibling_refused": r["sibling_refused"]} if r.get("sibling_refused") else {}))
                      for r in recs if r["method"] == "page_claimed"],
        page_challenged=[{"control_number": r["control_number"], "title": r["title"], "award": r["award"],
                          "code": r.get("challenged_code")} for r in recs if r["method"] == "page_challenged"],
        coverage_bands={band: sum(1 for r in recs if r.get("source") and lo <= r["coverage"] < hi)
                        for band, lo, hi in (("0.5-0.8", .5, .8), ("0.8-1.0", .8, 1.0), ("1.0", 1.0, 9))})
    if sibling_split_on():
        # written only with the split on, so a capture run with SIBLING_SECTION_SPLIT=0 files what it filed before
        report["sibling_sections"] = [{"control_number": r["control_number"], "url": r["source"]["url"],
                                       "heading": r["source"]["sibling_section"]["heading"],
                                       "holders": r["source"]["sibling_section"]["holders"]}
                                      for r in recs if (r.get("source") or {}).get("sibling_section")]
    report["would_extract"] = would_extract(college, recs)
    # Each program's text, fingerprinted, so a later run can extract from this run's artifact and prove the
    # text is the text this capture read (stage_sources, sources_from; S647).
    report["fingerprints"] = {r["control_number"]: {"sha256": text_sha256(r.get("text")),
                                                    "url": (r.get("source") or {}).get("url")}
                              for r in recs if r.get("text")}
    _write(os.path.join(out_dir, "capture.json"), report)
    print(json.dumps({k: v for k, v in report.items() if k not in ("not_found", "shared_pages", "fingerprints")},
                     indent=1))
    return 0


def text_sha256(text: str | None) -> str:
    import hashlib
    return hashlib.sha256((text or "").encode("utf-8")).hexdigest()


# ── sources_from: extract from an earlier run's pages (S647) ────────────────
# A slow Coursedog read of Glendale takes 2 h 20 m (run 43384599013), and its page text lives only in the run's
# artifact (program-requirements-<run>, the job's out/ folder, 90 days). When a run's capture is whole and its
# extraction failed for a reason that is not the site's, a later run stages that artifact in place of a capture:
# no page is loaded and no site is contacted. It refuses unless the artifact is the filed capture's own.
STAGE_SAME = ("college", "catalog_year", "programs", "with_closed_list", "found", "pages_listed", "pages_answered",
              "pages_read", "by_method")


def stage_held(srcs: list[dict], standing: set[str]) -> list[str]:
    """The staged sources stage_sources() holds as not_found: a program that stands refused (RC.refused_standing),
    whose staged text is neither of the two pages called on purpose.

    A page the rules themselves accepted (source.page_check, set by capture_pdf) is the program's own by rule A, so
    it is staged as read (COBIx on #3587, 7033948379: Santa Rosa Junior 39418 on p.298 was held).

    A bound pin's page (source.pinned) is staged as read too (S742, reviewed S748). A site_pages pin binds in
    site_pinned(): the page's own heading prints the program's title with its award, and candidates() accepts the
    page for the program, which for a program that stands refused (marked at the capture) reads rules B, C and A
    (RC.site_page). A pdf_pages pin binds in pdf_pinned_heading(): the pinned PDF page prints the pin's words and
    the title's words, a person's call that pdf_page_check() already lets stand in for the rules. Coastline 43057,
    refused on its pathway's landing page and pinned to the 2.0 degree's page (capture 46008933093), was staged as
    not_found, and the paid read's price refused only=43057 as holding no text (run 46016403916, nothing sent).
    An unpinned page of a refused program is still held. Recall: tests/program_requirements_pin_plural_s742_test.py."""
    return sorted(s["control_number"] for s in srcs if s.get("text") and s["control_number"] in standing
                  and not (s.get("source") or {}).get("page_check") and not (s.get("source") or {}).get("pinned"))


def stage_sources(college: str, src_dir: str, out_dir: str, sources_run: str, folder: str | None = None) -> int:
    """Copy an earlier run's capture and sources (src_dir, its artifact unpacked) into out_dir for extract, after
    proving they are the filed capture's: the same college, catalog year and page counts, the filed capture's run,
    a whole capture, and each program's text matching its fingerprint. A capture filed before fingerprints
    (S647) proves its text another way: its account, written from that text, equals the filed account in every
    field but the run's id, and each program the account lists sits at the address and coverage it names. The
    refusal set is recomputed on the current code, and would_extract against the records filed now. It runs no
    no-closed-list lookup, so no page yield either (ncl_yield, S668): an artifact captured before S668 keeps each
    holder on its page as captured (Skyline's preview run 43607267460 keeps 46296 on dance-aa.php), and only a
    fresh capture gives the page back. Returns 0, or 2 with the reason, having written nothing to out_dir."""
    dest = folder or os.path.join(COLLEGE_DIR, slug_of(college))

    def refuse(why: str) -> int:
        print("::error::sources_from %s refused: %s" % (sources_run, why))
        return 2
    try:
        with open(os.path.join(src_dir, "capture.json")) as fh:
            staged = json.load(fh)
    except (OSError, ValueError):
        return refuse("the artifact is missing, expired or holds no capture.json under %s" % src_dir)
    # The filed capture, or a capture-only run's preview filed beside it (file_run): a free read files its
    # account and would_extract as capture_preview.json, and its pages extract from its artifact under the
    # $40 price gate, so the go on a priced list loads no page twice (Glendale, S648).
    accounts = {}
    for name in ("capture.json", "capture_preview.json"):
        try:
            with open(os.path.join(dest, name)) as fh:
                accounts[name] = json.load(fh)
        except (OSError, ValueError):
            pass
    if not accounts:
        return refuse("no capture is filed for %s" % college)
    filed = next((a for a in accounts.values() if str(a.get("run")) == str(sources_run)), None)
    if filed is None:
        return refuse("the filed capture is run %s's, not run %s's"
                      % (" or ".join(str(a.get("run")) for a in accounts.values()), sources_run))
    if staged.get("college") != college:
        return refuse("the artifact is %s's, not %s's" % (staged.get("college"), college))
    for k in STAGE_SAME:
        if staged.get(k) != filed.get(k):
            return refuse("%s differs: artifact %r, filed %r" % (k, staged.get(k), filed.get(k)))
    if reread_capture(src_dir) or filed.get("reread"):
        return refuse("a partial capture (a re-read, or a slow read a challenge stopped) is never extracted")
    srcs = []
    sdir = os.path.join(src_dir, "sources")
    for name in sorted(os.listdir(sdir)) if os.path.isdir(sdir) else []:
        if name.endswith(".json"):
            with open(os.path.join(sdir, name)) as fh:
                srcs.append(json.load(fh))
    if len(srcs) != filed.get("programs"):
        return refuse("the artifact holds %d sources; the filed capture read %s programs" % (len(srcs), filed.get("programs")))
    if sum(1 for s in srcs if s.get("source")) != filed.get("found"):
        return refuse("the artifact's sources found %d pages; the filed capture %s"
                      % (sum(1 for s in srcs if s.get("source")), filed.get("found")))
    fps = filed.get("fingerprints")
    if fps is not None:
        texts = {s["control_number"]: s for s in srcs if s.get("text")}
        if set(texts) != set(fps):
            return refuse("the programs with text differ from the fingerprinted ones: %s"
                          % sorted(set(texts) ^ set(fps))[:8])
        bad = [cn for cn, s in texts.items() if text_sha256(s.get("text")) != fps[cn].get("sha256")
               or (s.get("source") or {}).get("url") != fps[cn].get("url")]
        if bad:
            return refuse("%d programs' text does not match its fingerprint: %s" % (len(bad), ", ".join(sorted(bad)[:8])))
        proof = "text sha256 of %d programs" % len(texts)
    else:
        if {k: v for k, v in staged.items() if k != "run"} != {k: v for k, v in filed.items() if k != "run"}:
            diff = sorted(k for k in set(staged) | set(filed) if k != "run" and staged.get(k) != filed.get(k))
            return refuse("the capture carries no fingerprints, and its account differs from the filed one in %s"
                          % ", ".join(diff[:8]))
        by_cn = {s["control_number"]: s for s in srcs}
        rows = [r for k in ("list", "held_worse_window", "held_no_gain", "held_opens_on_list")
                for r in (filed.get("would_extract") or {}).get(k) or []]
        bad = [r["control_number"] for r in rows
               if not (by_cn.get(r["control_number"]) or {}).get("text")
               or (by_cn[r["control_number"]].get("source") or {}).get("url") != r.get("url")
               or round(by_cn[r["control_number"]].get("coverage") or 0, 3) != round(r.get("coverage") or 0, 3)]
        if bad:
            return refuse("%d programs are not at the address and coverage the filed capture names: %s"
                          % (len(bad), ", ".join(sorted(bad)[:8])))
        proof = "the filed account equal but for its run, and %d programs at their address and coverage" % len(rows)
    if staged.get("platform") == "coursedog":
        cd = staged.get("coursedog") or {}
        own, shared = cd_read_codes(dest, cd.get("root") or "")
        now = set(cd_challenged_programs(srcs, cd, own, shared, {s["control_number"] for s in srcs if s.get("source")}))
        then = {s["control_number"] for s in srcs if s.get("method") == "page_challenged"}
        if now != then:
            return refuse("the current code reads refused pages differently: %s" % sorted(now ^ then)[:8])
    # A program the rules refused, and no record has placed since (RC.refused_standing), had its page from a read that
    # left it unmarked: its staged text is the page the rules refused, so it is staged as not_found and never extracted
    # (S689 review, finding 4: City College of San Francisco's preview 44596600042 would extract 40 such programs,
    # 28 of them on course-description pages). The account names each one.
    held = stage_held(srcs, RC.refused_standing(dest))
    for s in srcs:
        if s["control_number"] in held:
            s.update(method="not_found", text="", source=None, coverage=0.0, codes_found=[],
                     near_miss={"why": "staged text for a program the rules refused (refused_standing); not extracted",
                                "page_checks": True})
    os.makedirs(os.path.join(out_dir, "sources"), exist_ok=True)
    for s in srcs:
        _write(os.path.join(out_dir, "sources", s["control_number"] + ".json"), s)
    report = {k: v for k, v in staged.items() if k != "run"}
    if held:
        report["refused_staged"] = held
        report["found"] = sum(1 for s in srcs if s.get("source"))
        if fps is not None:
            fps = {k: v for k, v in fps.items() if k not in set(held)}
            report["fingerprints"] = fps
    report["would_extract"] = would_extract(college, srcs, folder=dest)
    if fps is None:
        report["fingerprints"] = {s["control_number"]: {"sha256": text_sha256(s.get("text")),
                                                        "url": (s.get("source") or {}).get("url")}
                                  for s in srcs if s.get("text")}
    report["staged_from"] = {"run": str(sources_run), "proof": proof, "pages_loaded": 0}
    _write(os.path.join(out_dir, "capture.json"), report)
    print("staged run %s's capture of %s: %d sources, %d would extract (%s); no page loaded"
          % (sources_run, college, len(srcs), report["would_extract"].get("programs") or 0, proof))
    return 0


def has_record(path: str) -> bool:
    """A filed record file that holds a record. A call that failed (ran past
    max_tokens, timed out) files its row with no record, and a later read asks
    the model again instead of keeping it (S361)."""
    try:
        with open(path) as fh:
            return isinstance(json.load(fh).get("record"), dict)
    except (OSError, ValueError, AttributeError):
        return False


def filed_from(path: str, src: dict, prev: dict | None = None) -> bool:
    """A filed record extracted from the page the source reads. A reconcile run
    files its fresh sources beside the records it did not move, so sources.json
    can name a page a record was never read from, and unchanged() then keeps it:
    127 filed records stood so (Los Angeles City 69, Pierce 43, Santa Rosa 11; S411).
    The page is the reread gate's (same_page, d-reread-gate-same-page-calls-s690): until S697 the address was
    compared as written, so College of the Canyons' 103 records filed from its Catalog v2 were priced as new pages
    once the catalog moved to v3 (pricing run 44886119075; f-would-extract-relists-same-page-s691). A page the
    gate calls the same, at another address than the record's, also needs the gate's coverage half: the share the
    record was extracted from (its source_coverage, else prev's coverage where prev, the filed sources.json entry,
    names the record's own page: names_page) and the new window's share equal or higher. With neither share known
    nothing proves the record was read from that page, which is S411's case, and the program goes to the model."""
    try:
        with open(path) as fh:
            rec = json.load(fh)
    except (OSError, ValueError):
        return False
    url = (src.get("source") or {}).get("url")
    if not isinstance(rec.get("record"), dict) or not same_text(rec, src):
        return False
    if rec.get("source_url") == url:
        return True
    if deliberate_page(src.get("source")) or not same_page(rec.get("source_url"), url):
        return False
    if pdf_page_of(rec.get("source_url")) != pdf_page_of(url):
        # A window one page off is other text. It stands for a record that passes as the live table counts it;
        # a failing record is read again, as held() reads one whatever its window (S697 pricing run 44911690112:
        # Cosumnes River's 04586, 20147 and 20227 place none of their courses and now open one page earlier).
        from _program_requirements_score import passes_live
        if not passes_live(rec.get("score")):
            return False
    was = rec.get("source_coverage")
    if was is None and prev and names_page((prev.get("source") or {}).get("url"), rec.get("source_url")):
        was = prev.get("coverage")
    return was is not None and (src.get("coverage") or 0) >= was


def same_text(rec: dict, src: dict) -> bool:
    """A filed record that carries the fingerprint of the window it was extracted from (source_sha)
    stands on the same page only while the new window has the same fingerprint: a reissued file can
    keep a program on its page and change a unit figure or a total (S640). A record with no fingerprint
    is judged as before, by its address, codes and coverage. A record kept so is copied as filed and
    gains no fingerprint (one stamped now would vouch for text no model read), so the saving on moved
    pages (moved_unchanged) starts with the next extraction of each program."""
    return not rec.get("source_sha") or rec.get("source_sha") == (src.get("source") or {}).get("text_sha")


PDF_FURNITURE_SHARE = 0.05   # a numbered line on this share of a catalog's pages may be a running header
PDF_FURNITURE_MIN = 20        # and on at least this many
PDF_FURNITURE_STEP = 0.8      # of which this share carry a number that keeps step with the page's
PAGE_MARK = re.compile(r"^\[page \d+\]$")


def _furniture_key(line: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"\d+", "#", line)).strip().lower()


def _bare_number(line: str) -> int | None:
    """The number a line holding nothing but one number prints ("77", "- 77 -"), or None. A unit
    figure or a total that pypdf put on its own line ("3", "18") has this shape too."""
    if re.search(r"[^\W\d_]", line):
        return None
    nums = re.findall(r"\d+", line)
    return int(nums[0]) if len(nums) == 1 and len(nums[0]) <= 4 else None


def _edges(lines: list[str]) -> set[int]:
    """The indexes of a page's first and last non-empty lines."""
    full = [k for k, ln in enumerate(lines) if ln.strip()]
    return {full[0], full[-1]} if full else set()


def pdf_furniture(pages: list[str]) -> set[str]:
    """The catalog's running headers and footers that carry its page number ("LACC 2026-2027 COLLEGE
    CATALOG 75" on pdf page 76): each line shape, its numbers set aside, printed on PDF_FURNITURE_SHARE
    of the pages and on PDF_FURNITURE_MIN of them, where on PDF_FURNITURE_STEP of those pages one of
    its numbers is the pdf page's own number plus one fixed offset. Only those change when an edition
    renumbers. A line repeated with numbers that do not follow the page ("Total Units: 12" beside
    "Total Units: 27") is content, and a repeated line with no number is the same in both editions.
    A line holding only a number is a page number only when proven (S640): it counts here only at
    the edge of its page's text (the first or last non-empty line), and it is filed as "shape@offset",
    so window_sha() drops it only at a page's edge and only when its value is that page's number plus
    the offset. A unit figure or a total on its own line stays in the fingerprint."""
    seen: dict[str, int] = {}
    steps: dict[str, dict[int, int]] = {}
    bare: set[str] = set()
    for i, txt in enumerate(pages):
        page_keys: dict[str, set[int]] = {}
        lines = (txt or "").split("\n")
        edge = _edges(lines)
        for k, ln in enumerate(lines):
            if not re.search(r"[^\W\d_]", ln):
                v = _bare_number(ln)
                if v is not None and k in edge:
                    key = _furniture_key(ln)
                    bare.add(key)
                    page_keys.setdefault(key, set()).add(v - (i + 1))
                continue
            nums = [int(n) for n in re.findall(r"\d+", ln) if len(n) <= 4]
            if not nums:
                continue
            key = _furniture_key(ln)
            page_keys.setdefault(key, set()).update(n - (i + 1) for n in nums)
        for key, offsets in page_keys.items():
            seen[key] = seen.get(key, 0) + 1
            for d in offsets:
                steps.setdefault(key, {})[d] = steps.setdefault(key, {}).get(d, 0) + 1
    floor = max(PDF_FURNITURE_MIN, PDF_FURNITURE_SHARE * len(pages))
    out = set()
    for k, n in seen.items():
        step = steps.get(k) or {0: 0}
        d = max(step, key=lambda x: step[x])
        if n >= floor and step[d] >= PDF_FURNITURE_STEP * n:
            out.add("%s@%d" % (k, d) if k in bare else k)
    return out


def window_sha(text: str, furniture: set[str]) -> str:
    """The fingerprint of a program's page window: its text with the reader's page marks and the
    catalog's running headers taken out, whitespace folded. Every other character counts, digits
    included, so a course, a unit figure or a rule that changed changes it; a window that only moved
    to other page numbers keeps it (S639: American River's edition 4 pages shorter). A line holding
    only a number goes only at the edge of its page, under a "[page N]" mark, when it is N plus the
    offset pdf_furniture() proved; text with no page mark keeps every such line."""
    keep = []
    page, seg = None, []

    def flush():
        edge = _edges(seg) if page is not None else set()
        for k, ln in enumerate(seg):
            if _furniture_key(ln) in furniture and re.search(r"[^\W\d_]", ln):
                continue
            v = _bare_number(ln)
            if v is not None and k in edge and "%s@%d" % (_furniture_key(ln), v - page) in furniture:
                continue
            ln = re.sub(r"\s+", " ", ln).strip()
            if ln:
                keep.append(ln)
    for ln in (text or "").split("\n"):
        m = PAGE_MARK.match(ln.strip())
        if m:
            flush()
            page, seg = int(re.search(r"\d+", ln).group()), []
            continue
        seg.append(ln)
    flush()
    return hashlib.sha256("\n".join(keep).encode("utf-8")).hexdigest()[:16]


def moved_unchanged(path: str, src: dict) -> bool:
    """A filed record whose program moved to other pages of the same file while its window's text did
    not (S639, the renumbered edition: American River's run 43134279776 sent 154 moved programs to the
    model for $12.99, 132 of them with the same codes and coverage). The proof is the record's own
    fingerprint, filed when it was extracted (source_sha): the same text with the page marks and
    running headers set aside, the same listed codes found and the same coverage. A record extracted
    before the fingerprint has none and goes to the model, as every moved record did before. The file is the
    reread gate's (same_file): a new edition of the same catalog is the same file (S697)."""
    try:
        with open(path) as fh:
            rec = json.load(fh)
    except (OSError, ValueError):
        return False
    b = src.get("source") or {}
    a_url, b_url = rec.get("source_url") or "", b.get("url") or ""
    return (isinstance(rec.get("record"), dict) and bool(rec.get("source_sha")) and a_url != b_url
            and same_file(a_url, b_url)
            and rec.get("source_sha") == b.get("text_sha")
            and rec.get("source_codes") == src.get("codes_found")
            and rec.get("source_coverage") == src.get("coverage"))


def moved_record(path: str, src: dict, run_id) -> dict:
    """The filed record kept on its program's new pages: its source address names them, the old one
    is kept beside it, and the run stamps it so step=reread posts the new citation."""
    with open(path) as fh:
        rec = json.load(fh)
    new = (src.get("source") or {}).get("url")
    return dict(rec, source_url=new, page_moved_from=rec.get("source_url"), read_run=rec.get("extracted_run"),
                extracted_run=int(run_id) if str(run_id or "").isdigit() else run_id)


def unchanged(prev: dict | None, src: dict) -> bool:
    """A source read from the same page as the filed one, from the same text
    (visible or hidden), naming the same courses, so the filed record still
    stands and the model need not be asked again."""
    a, b = ((prev or {}).get("source") or {}), (src.get("source") or {})
    # The page is the reread gate's (same_page): Butte's every address moved from Catalog//iq to catalog/iq
    # (f-butte-page-addresses-changed-case-s690), and 163 unchanged programs read as moved. A page called on
    # purpose (deliberate_page) matches only as written.
    page = a.get("url") == b.get("url") or (not deliberate_page(b) and same_page(a.get("url"), b.get("url")))
    return bool(prev) and page and a.get("text_from") == b.get("text_from") \
        and prev.get("coverage") == src.get("coverage") and prev.get("codes_found") == src.get("codes_found")


def held(path: str, prev: dict | None, src: dict) -> dict | None:
    """Why a paid read of this source would gain nothing for, or make worse, a record that passes, or
    None (S640; S641 review). A hold protects only a filed record that passes as the live table counts
    it (passes_live); a failing or absent record is always read, whatever its window. Then, in order:
    held_worse_window, the new window names a smaller share of the closed list than the window the
    record was extracted from; held_no_gain, the same share, so a read can gain nothing (fingerprint
    or not: a passing record's text changing at the same share is a refresh question for a catalog-year
    rule, never the per-run fingerprint, which moves on unchanged text; the S641 conductor);
    held_opens_on_list, a larger share from a window that opens on a department's list of award titles
    (pdf_opens_on_list). The share the record was extracted from is its source_coverage, else the
    filed source's coverage when that source names the record's page. Window coverage is compared
    only with window coverage: with neither, nothing is held, and the guard after the read
    (kept_passing) keeps a passing record a read would make fail. A forced control number goes all
    the same."""
    from _program_requirements_score import passes_live
    cov = src.get("coverage") or 0
    try:
        with open(path) as fh:
            rec = json.load(fh)
    except (OSError, ValueError):
        return None
    if not isinstance(rec.get("record"), dict) or not passes_live(rec.get("score")):
        return None
    was = rec.get("source_coverage")
    if was is None and prev and names_page((prev.get("source") or {}).get("url"), rec.get("source_url")):
        was = prev.get("coverage")
    if was is None:
        return None
    if cov < was:
        return {"reason": "held_worse_window", "coverage": cov, "was_coverage": was}
    if cov == was:
        return {"reason": "held_no_gain", "coverage": cov, "was_coverage": was}
    if (src.get("source") or {}).get("opens_on_list"):
        return {"reason": "held_opens_on_list", "coverage": cov, "was_coverage": was}
    return None


def only_named(tokens: str | None) -> set[str]:
    """The control numbers a comma-separated only= names (the read step's named-programs-only input, S697)."""
    return {t.strip() for t in (tokens or "").split(",") if t.strip()}


def only_refused(out_dir: str, only: set[str] | None) -> list[str]:
    """Each control number only= names that the capture cannot send, with why: one the capture holds no
    source for, and one whose source has no text (#3500's refusal). Empty when only= is empty."""
    srcs = {}
    for path in glob.glob(os.path.join(out_dir, "sources", "*.json")):
        try:
            with open(path) as fh:
                src = json.load(fh)
        except (OSError, ValueError):
            continue
        if isinstance(src, dict) and src.get("control_number"):
            srcs[str(src["control_number"])] = src
    out = []
    for cn in sorted(only or ()):
        if cn not in srcs:
            out.append("%s is not in the capture" % cn)
        elif not srcs[cn].get("text"):
            out.append("%s has no text in the capture (%s)" % (cn, srcs[cn].get("method")))
    return out


NOT_NAMED = "not_named_%d.json"


def keep_not_named(out_dir: str, keep_from: str | None, only: set[str], shard: int = 0) -> list[str]:
    """Every program only= does not name, in this capture or filed under keep_from, set back to its filed record
    byte for byte (or to none, where none is filed), whatever the keep tests above wrote for it, and listed in
    not_named_<shard>.json for file_run, which keeps its earlier sources.json entry. Returns the list."""
    import shutil
    cns = {os.path.splitext(os.path.basename(p))[0] for p in glob.glob(os.path.join(out_dir, "sources", "*.json"))}
    if keep_from:
        cns |= {os.path.splitext(os.path.basename(p))[0]
                for p in glob.glob(os.path.join(keep_from, "records", "*.json"))}
    names = sorted(cn for cn in cns if cn not in only)
    os.makedirs(os.path.join(out_dir, "records"), exist_ok=True)
    for cn in names:
        dst = os.path.join(out_dir, "records", cn + ".json")
        src = os.path.join(keep_from or "", "records", cn + ".json")
        if keep_from and os.path.isfile(src):
            shutil.copyfile(src, dst)
        elif os.path.exists(dst):
            os.remove(dst)
    _write(os.path.join(out_dir, NOT_NAMED % shard), {"only": sorted(only), "programs": names})
    return names


def would_extract(college: str, recs: list[dict], folder: str | None = None, only: set[str] | None = None) -> dict:
    """What an extraction after this capture would send to the model, against
    the read filed for the college: each source that reaches the extraction's
    bar and is new or moved (unchanged() is the test the extraction applies).
    A capture-only run files this in its preview, so Sam's go on an extraction
    names its programs and its cost before a model call is made.
    only (the read step's only=, passed as ONLY; S697): the list holds only the programs only= names, and every
    other program that would go is listed under not_named, so it stays visible and is priced at nothing."""
    if only is None:
        only = only_named(os.environ.get("ONLY"))
    folder = folder or os.path.join(COLLEGE_DIR, slug_of(college))
    prev: dict = {}
    if os.path.isfile(os.path.join(folder, "sources.json")):
        with open(os.path.join(folder, "sources.json")) as fh:
            prev = {x["control_number"]: x for x in json.load(fh)}
    from _program_requirements_extract import sendable
    out, kept, moved = [], 0, 0
    holds: dict[str, list] = {"held_worse_window": [], "held_no_gain": [], "held_opens_on_list": []}
    for r in recs:
        if not sendable(r) or not r.get("text"):
            continue
        cn = r["control_number"]
        path = os.path.join(folder, "records", cn + ".json")
        if (filed_from(path, r, prev.get(cn)) and unchanged(prev.get(cn), r)) or moved_unchanged(path, r):
            kept += 1
            moved += moved_unchanged(path, r)
            continue
        h = held(path, prev.get(cn), r)
        if h:
            holds[h["reason"]].append({"control_number": cn, "title": r.get("title"), "award": r.get("award"),
                                       "url": (r.get("source") or {}).get("url"), "coverage": h["coverage"],
                                       "was_coverage": h["was_coverage"]})
            continue
        was = prev.get(cn) or {}
        out.append({"control_number": cn, "title": r.get("title"), "award": r.get("award"),
                    "url": (r.get("source") or {}).get("url"), "coverage": r.get("coverage"),
                    "was_url": (was.get("source") or {}).get("url"), "was_coverage": was.get("coverage"),
                    "was_method": was.get("method")})
    not_named = [e for e in out if only and e["control_number"] not in only]
    out = [e for e in out if not only or e["control_number"] in only]
    return {"against": os.path.relpath(folder, os.path.dirname(HERE)) if prev else None,
            "kept": kept, "kept_moved": moved, "programs": len(out), "list": out, **holds,
            **({"only": sorted(only), "not_named": not_named} if only else {}),
            # The force a capture is run with, where the step passes it (FORCE): forced numbers leave
            # refused_passing for forced_unbound; the filing adds the extraction's own list (file_run).
            "refused_passing": refused_passing(folder, recs, force_named(os.environ.get("FORCE"))),
            "forced_unbound": forced_unbound(folder, recs, force_named(os.environ.get("FORCE")))}


def _filed(path: str) -> dict | None:
    """The filed record at path, when it holds a reading."""
    try:
        with open(path) as fh:
            rec = json.load(fh)
    except (OSError, ValueError):
        return None
    return rec if isinstance(rec, dict) and isinstance(rec.get("record"), dict) else None


def _passing_filed_rec(rec: dict | None) -> bool:
    from _program_requirements_score import passes_live
    return bool(rec) and isinstance(rec.get("record"), dict) and passes_live(rec.get("score"))


def _passing_filed(path: str) -> dict | None:
    """The filed record at path when it passes as the live table counts it (passes_live), else None."""
    rec = _filed(path)
    return rec if _passing_filed_rec(rec) else None


def unbound_of(src: dict) -> dict | None:
    """What capture_pdf filed for a gated program the after path did not bind: a not_found source's
    after_unbound (its closing number, why, the block judged), or an accepted source's after_unbound
    (the heading picker read a window for it, where the votes are not uniform)."""
    if src.get("method") in NO_READ:
        return src.get("after_unbound") or None
    why = (src.get("source") or {}).get("after_unbound")
    return {"refused": None, "why": why} if why else None


def unbound_entry(src: dict, un: dict) -> dict:
    return {"control_number": src["control_number"], "title": src.get("title"), "award": src.get("award"),
            "closed_by": un.get("refused"), "why": un.get("why"), **({"judged": un["judged"]} if un.get("judged") else {})}


def force_named(tokens: str | None) -> set[str]:
    """The control numbers a comma-separated force string names (the word 'incomplete' set aside)."""
    return {t.strip() for t in (tokens or "").split(",") if t.strip() and t.strip().lower() != "incomplete"}


def refused_passing(folder: str, recs: list[dict], force: set[str] | None = None) -> list[dict]:
    """Every program a gated catalog (R.numbers_after) refused or could not bind, filed not_found, whose
    filed record passes and whose number the run does not force: the extraction keeps that record on
    file (decisions 4 and 14 of the S645 conductor; d-pdf-reader-design-calls-s640: a read never makes a
    passing record worse). `closed_by` is the listed program whose number closed the block, if any;
    `judged`, the block's first characters."""
    out = []
    for r in recs:
        un = r.get("after_unbound")
        if r.get("method") not in NO_READ or not un or r["control_number"] in (force or ()):
            continue
        if _passing_filed(os.path.join(folder, "records", r["control_number"] + ".json")):
            out.append(unbound_entry(r, un))
    return out


def forced_unbound(folder: str, recs: list[dict], force: set[str] | None) -> list[dict]:
    """Every forced number the after path could not bind (decision 14): never extracted, its filed record
    kept, each named with its closing number, the block judged, and whether a record is on file."""
    out = []
    for r in recs:
        un = unbound_of(r)
        if not un or r["control_number"] not in (force or ()):
            continue
        filed = _filed(os.path.join(folder, "records", r["control_number"] + ".json"))
        out.append(dict(unbound_entry(r, un), filed=bool(filed), passing=_passing_filed_rec(filed)))
    return out


def forced(folder: str, tokens: str) -> set[str]:
    """The control numbers a re-read extracts again though their page is
    unchanged: those it names, and with the word "incomplete" every filed record
    whose arithmetic is incomplete and that places some listed course (Sam, Open
    Asks Sheet 78 card 2: record shape 5 reads the degree total those pages
    print). A record placing none read another program's page; reading it again
    reads the same page."""
    from _program_requirements_score import places_none
    out = set()
    for t in (x.strip() for x in (tokens or "").split(",")):
        if t.lower() == "incomplete":
            for path in glob.glob(os.path.join(folder, "records", "*.json")):
                # A record that does not read is named and passed over, so a free capture's price step never
                # stops on it (S653 review).
                try:
                    with open(path) as fh:
                        r = json.load(fh)
                except (OSError, ValueError) as exc:
                    print("::warning::force=incomplete passes over %s: it does not read (%s)" % (path, exc))
                    continue
                if not isinstance(r, dict):
                    print("::warning::force=incomplete passes over %s: it is no record" % path)
                    continue
                sc = r.get("score") or {}
                if (sc.get("arithmetic") or {}).get("status") == "incomplete" and not places_none(sc):
                    out.add(r.get("control_number") or os.path.splitext(os.path.basename(path))[0])
        elif t:
            out.add(t)
    return out


REFUSED_METHODS = ("page_challenged",)


def carry_refused(keep_from: str, out_dir: str, cns: list[str], run_id: str | None = None) -> int:
    """Copy each named program's filed record (one that holds a record) into the run's records, as filed,
    with the catalog year it was read from: the filed capture's, unless the record already names its own.
    load_rows() stamps a row with the new capture's year, and a carried record was not read from that
    capture (Glendale's carried records come from the 2025-2026 PDF; the paid read is of 2026-2027).
    `carried_in` names the run that carried it."""
    try:
        with open(os.path.join(keep_from, "capture.json")) as fh:
            year = json.load(fh).get("catalog_year")
    except (OSError, ValueError):
        year = None
    n = 0
    for cn in cns:
        path = os.path.join(keep_from, "records", cn + ".json")
        if has_record(path):
            with open(path) as fh:
                rec = json.load(fh)
            if not rec.get("catalog_year"):
                rec["catalog_year"] = year
            rec["carried_in"] = run_id
            _write(os.path.join(out_dir, "records", cn + ".json"), rec)
            n += 1
    return n


# A read that reached no page for a program (S647, the conductor's decision on COBIx's finding 1 on #3202,
# narrowing S646's "not_found and page_claimed are never carried"): a filed record that passes is never deleted
# by such a read. It stays on file and the filing names it with the reason. A failing filed record with no new
# read is dropped as before. The S646 rule kept the record of a program the college no longer offers from
# standing as current; the state's status keeps that guard: a program is kept only when the state lists it
# Active or Approved (CURRENT_STATUS), and never without a status. Glendale's filing of run 43415972509 removed
# four passing records this way (18638 not_found; 19577, 21305, 37960 page_claimed); the state lists 19577 in
# teach-out (Active - Teachout Only, read 12:00Z 2026-11-13), so it stays dropped. A gated PDF block
# (after_unbound) keeps its record by the decision-14 path above, so it is left to that path.
NO_PAGE_METHODS = ("not_found", "page_claimed")


def filed_year(folder: str | None) -> str | None:
    """The catalog year of the capture a college folder (or a run's out/) holds, or None."""
    try:
        with open(os.path.join(folder or "", "capture.json")) as fh:
            return json.load(fh).get("catalog_year")
    except (OSError, ValueError):
        return None


def kept_year(rec, year: str | None):
    """A record kept from its filing without a new read, with the catalog year it was read from: its own, or,
    for a record filed before records carried one, its filing's (S647). load_rows() stamps a row with the new
    capture's year where a record names none, so a kept 2025-2026 record would load and reread as 2026-2027."""
    if isinstance(rec, dict) and not rec.get("catalog_year") and year:
        return dict(rec, catalog_year=year)
    return rec


def keep_no_read(keep_from: str, out_dir: str, srcs: list[dict], year: str | None = None) -> list[dict]:
    """Copy each filed record of a program read as not_found or page_claimed, whose source names a state status in
    CURRENT_STATUS, into out_dir's records as filed (kept_year: with the year it was read from), and return one entry
    per record kept: its method and the reason the read gave (the near miss's why, or the pages it lost), its status,
    the filed record's source and run, and whether it passes.
    Sam, 2026-11-28 (r-no-hard-gates-confidence-bars-sam-2026-11-28), conversion 9: a failing record is kept too,
    marked kept_failing so its bar carries the flag kept_failing_record; a page the latest read refused (rule B's
    course-descriptions page at City College of San Francisco, Santa Rosa and Ohlone) reaches no page, so it never
    replaces the record. What stays hard: a record kept_no_read never carries is one the bar refuses (no record, a
    known-wrong page: kb/_program_confidence_bar.py refusal), and one read from a page the latest capture gave to
    another program (a page_claimed source's lost_pages), since that page is the other program's."""
    import _program_confidence_bar as B
    out = []
    for src in srcs:
        cn = src.get("control_number")
        if not cn or src.get("method") not in NO_PAGE_METHODS or unbound_of(src):
            continue
        status = src.get("status")
        if str(status) not in CURRENT_STATUS:
            continue
        filed = _filed(os.path.join(keep_from, "records", cn + ".json"))
        if not filed or B.refusal(filed, src):
            continue
        lost = src.get("lost_pages") or src.get("pages") or []
        passing = _passing_filed_rec(filed)
        if not passing and src["method"] == "page_claimed" and any(
                same_address(filed.get("source_url") or "", u) or page_stem(filed.get("source_url") or "") == page_stem(u)
                for u in lost if isinstance(u, str)):
            continue
        kept = kept_year(filed, year)
        if not passing:
            kept = dict(kept, kept_failing=True)
        _write(os.path.join(out_dir, "records", cn + ".json"), kept)
        near = src.get("near_miss") or {}
        out.append({"control_number": cn, "title": src.get("title"), "award": src.get("award"),
                    "method": src["method"], "status": status,
                    "why": near.get("why") if src["method"] == "not_found" else "its pages went to other programs",
                    "lost_pages": lost, "passing": passing,
                    "filed_source_url": filed.get("source_url"), "filed_run": filed.get("extracted_run")})
    return out


def kept_no_read_entries(out_dir: str) -> list[dict]:
    """Every shard's kept_unbound_<shard>.json no_read entries, by control number."""
    got: dict[str, dict] = {}
    for path in sorted(glob.glob(os.path.join(out_dir, "kept_unbound_*.json"))):
        with open(path) as fh:
            for e in json.load(fh).get("no_read") or []:
                got[e["control_number"]] = e
    return [got[k] for k in sorted(got)]


def status_export(path: str | None, college: str) -> dict[str, str]:
    """{control number: status} for one college from a coci_college_programs export in the gap census's
    --from shape ({"programs": [{college, control_number, status}, ...]}), or {} with no path."""
    if not path:
        return {}
    with open(path) as fh:
        rows = json.load(fh).get("programs") or []
    return {str(r["control_number"]): r.get("status") for r in rows
            if r.get("college") == college and r.get("control_number")}


TAB_NAMES_ANOTHER = "the tab prints another listed program (tab_names_another)"
TAB_OWNED_BY_ANOTHER = "the tab's own program data names another listed program's control number (tab_control_owner)"


def wrong_tabs(dest: str, report: dict, owners: dict | None = None, records_dir: str | None = None) -> list[dict]:
    """The filed records read from a Coursedog tab that belongs to another listed program, from the filing's own
    account: first the control number the tab's own program data names (capture.json's coursedog catalog, or
    `owners`, {code: control number} from a page read's account, tab_owners_file), then the tab's catalog name
    against the titles of the programs sources.json lists (tab_names_another). records_dir reads another filing's
    records against the same account (main's, so a hold can tell whether main's copy read a refused tab too)."""
    cd = report.get("coursedog") or {}
    names = {e.get("code"): e.get("name") for e in cd.get("catalog") or []}
    named = {e.get("code"): e.get("control_number") for e in cd.get("catalog") or [] if e.get("control_number")}
    # A page read's account stands in, tab by tab, where the capture heard no number: the capture wins wherever
    # it heard one, and an older account never overrides it.
    named = {**(owners or {}), **named}
    if not names and not named:
        return []
    try:
        with open(os.path.join(dest, "sources.json")) as fh:
            srcs = json.load(fh)
    except (OSError, ValueError):
        return []
    plain = {s["control_number"]: _plain(s.get("title")) for s in srcs}
    out = []
    for s in srcs:
        cn = s["control_number"]
        path = os.path.join(records_dir or os.path.join(dest, "records"), cn + ".json")
        rec = _filed(path)
        url = (rec or {}).get("source_url") or ""
        code = cd_href_code(url.rsplit("/", 1)[0], cd.get("root") or "") if rec else None
        owner = tab_control_owner({"one_program": bool(code), "names_control_number": named.get(code)}, plain)
        if owner and owner != cn and not tab_title_link(s.get("title"), names.get(code) or code):
            out.append({"control_number": cn, "title": s.get("title"), "award": s.get("award"), "tab": code,
                        "tab_name": names.get(code), "names": [owner], "reason": TAB_OWNED_BY_ANOTHER,
                        "read_score": rec.get("score"), "read_run": rec.get("extracted_run")})
            continue
        name = names.get(code)
        if not name:
            continue
        tab = cd_name_title_kind(name)[0]
        others = {t for k, t in plain.items() if k != cn and t != plain[cn]}
        if plain[cn] not in heading_forms(name) and tab_names_another(s.get("title"), tab, others):
            out.append({"control_number": cn, "title": s.get("title"), "award": s.get("award"), "tab": code,
                        "tab_name": name, "names": sorted(k for k, t in plain.items() if t == tab),
                        "reason": TAB_NAMES_ANOTHER,
                        "read_score": rec.get("score"), "read_run": rec.get("extracted_run")})
    return out


def tab_owners_file(path: str | None, college: str) -> dict[str, str]:
    """{Coursedog code: control number} from a page read's committed account of the control numbers tabs' own
    program data named (kb/program_requirements_college/<slug>/tab_owners.json: {"college", "run", "tabs": {code:
    {"control_number", ...}}}), for refile-kept to hold a filed read whose capture predates the reader's own
    reading of that data (S648); {} with no path. A file naming another college is refused."""
    if not path:
        return {}
    with open(path) as fh:
        got = json.load(fh)
    if got.get("college") != college:
        raise ValueError("%s names %r, not %r" % (path, got.get("college"), college))
    out = {}
    for code, e in (got.get("tabs") or {}).items():
        v = str((e or {}).get("control_number") or "").strip()
        if v.isdigit():
            out[code] = v.zfill(5)
    return out


def refile_kept(college: str, from_dir: str, dest: str | None = None, statuses: dict | None = None,
                owners: dict | None = None, main_dir: str | None = None) -> int:
    """The free local step (S647) over a college's committed filing, from an earlier filing unpacked at
    from_dir (`git archive <sha> <folder>`, the filing the kept records were read in). No page is loaded and
    no model is called.
    (1) keep_no_read for the filing's own not_found and page_claimed programs (capture.json), each with the
    state status capture.json names or `statuses` gives (a coci_college_programs export, status_export); a
    program with neither is not kept, and a record this step kept earlier whose program no longer qualifies
    is removed.
    (2) A record read from a Coursedog tab that belongs to another listed program (wrong_tabs: the control number
    the tab's own data names, from the capture or `owners`, or the tab's name) is held: main's record stands as filed
    there (main_dir, main's filing of the college; from_dir when none is given), or none when main has none, and
    summary.json lists the read set aside (held_wrong_tab). A hold never deletes or replaces a record main holds; one
    that fails on main is carried as it is, and summary.json (held_failing_on_main) and the printout name it, so the
    load can skip it (d-keep-passing-record-no-read-s647; COBIx on #3202, 37070 and 12571).
    (3) Every record the filing kept from from_dir without a new read (its content equal to from_dir's)
    takes from_dir's catalog year where it names none (kept_year).
    summary.json's counts are taken again from the records; the run's spend and calls stay as filed."""
    dest = dest or os.path.join(COLLEGE_DIR, slug_of(college))
    with open(os.path.join(dest, "capture.json")) as fh:
        report = json.load(fh)
    year = filed_year(from_dir)
    path = os.path.join(dest, "summary.json")
    summary = {}
    if os.path.isfile(path):
        with open(path) as fh:
            summary = json.load(fh)
    rec_path = lambda folder, cn: os.path.join(folder, "records", cn + ".json")
    # (1)
    srcs = [dict(e, method=m) for m in NO_PAGE_METHODS for e in report.get(m) or []]
    for s in srcs:
        if (statuses or {}).get(s["control_number"]):
            s["status"] = statuses[s["control_number"]]
    was = {e["control_number"] for e in summary.get("kept_no_read") or []}
    have = {os.path.splitext(os.path.basename(p))[0] for p in glob.glob(os.path.join(dest, "records", "*.json"))}
    kept = keep_no_read(from_dir, dest, [s for s in srcs if s["control_number"] not in have - was], year)
    kept_cns = {e["control_number"] for e in kept}
    dropped = sorted(cn for cn in was - kept_cns if os.path.isfile(rec_path(dest, cn)))
    for cn in dropped:
        os.remove(rec_path(dest, cn))
    # (2)
    main_dir = main_dir or from_dir
    main_year = filed_year(main_dir)
    held_now = []
    # main's copy read a tab the rule now refuses too (COBIx on #3202, 17:29Z): it is not restored, and the
    # program is listed for a person (for_person).
    main_wrong = {e["control_number"]: e for e in wrong_tabs(dest, report, owners, os.path.join(main_dir, "records"))}
    for w in wrong_tabs(dest, report, owners):
        filed = _filed(rec_path(main_dir, w["control_number"]))
        person = None
        if filed and w["control_number"] in main_wrong:
            person = "main's copy reads %s, a tab the rule refuses too" % (main_wrong[w["control_number"]].get("tab"))
            filed = None
        if filed:
            _write(rec_path(dest, w["control_number"]), kept_year(filed, main_year))
        elif os.path.isfile(rec_path(dest, w["control_number"])):
            os.remove(rec_path(dest, w["control_number"]))
        held_now.append(dict(w, reason=w.get("reason") or TAB_NAMES_ANOTHER, filed=bool(filed),
                             filed_score=(filed or {}).get("score"), filed_passes=_passing_filed_rec(filed),
                             **({"for_person": person} if person else {})))
    held = {e["control_number"]: e for e in summary.get("held_wrong_tab") or []}
    held.update({e["control_number"]: e for e in held_now})
    # Every held program whose record stands as main's and fails there: carried, and named for the load to skip.
    failing_held = sorted(cn for cn in held if _filed(rec_path(dest, cn)) is not None
                          and not _passing_filed_rec(_filed(rec_path(dest, cn))))
    # (3)
    stamped = 0
    strip = lambda r: {k: v for k, v in (r or {}).items() if k != "catalog_year"}
    for p in sorted(glob.glob(os.path.join(dest, "records", "*.json"))):
        cn = os.path.splitext(os.path.basename(p))[0]
        with open(p) as fh:
            rec = json.load(fh)
        if rec.get("catalog_year") or not year:
            continue
        old = _filed(rec_path(from_dir, cn))
        if old is not None and strip(old) == strip(rec):
            _write(p, kept_year(rec, year))
            stamped += 1
    records = []
    for p in sorted(glob.glob(os.path.join(dest, "records", "*.json"))):
        with open(p) as fh:
            records.append(json.load(fh))
    fresh = summarize(records, report, summary.get("cost_usd_run"),
                      {"calls": summary.get("extract_calls"), "failed": []})
    for k in ("extracted", "errors", "passed_machine_checks", "failed", "cost_usd_filed", "cost_per_program"):
        summary[k] = fresh[k]
    summary.pop("kept_no_read", None)
    summary.pop("held_wrong_tab", None)
    summary.pop("held_failing_on_main", None)
    if kept:
        summary["kept_no_read"] = sorted(kept, key=lambda e: e["control_number"])
    if held:
        summary["held_wrong_tab"] = [held[k] for k in sorted(held)]
    if failing_held:
        summary["held_failing_on_main"] = failing_held
    _write(path, summary)
    print("kept %d passing records this read reached no page for (%s); removed %d (%s); held %d read from "
          "another program's tab (%s); %d kept records took the catalog year %s"
          % (len(kept), ", ".join("%s %s" % (e["control_number"], e["method"]) for e in kept) or "none",
             len(dropped), ", ".join(dropped) or "none", len(held_now),
             ", ".join(e["control_number"] for e in held_now) or "none", stamped, year))
    print("held records that fail on main, carried as filed there for the load to skip: %d (%s)"
          % (len(failing_held), ", ".join(failing_held) or "none"))
    person = sorted(cn for cn, e in held.items() if e.get("for_person"))
    print("held for a person (main's copy reads a refused tab too, nothing restored): %d (%s)"
          % (len(person), ", ".join("%s: %s" % (cn, held[cn]["for_person"]) for cn in person) or "none"))
    return 0
HALT_WAIT_S = 20   # the pause before the one retry of a call the function answered 503 or 401 (extract)


def extract(out_dir: str, shard: int, shards: int, run_id: str | None, workers: int = 6,
            keep_from: str | None = None, force: set[str] | None = None,
            ceiling_usd: float | None = None, halt_wait_s: float = HALT_WAIT_S, only: set[str] | None = None) -> int:
    """Send each source that needs a model call, score it and write its record under out_dir.
    ceiling_usd (the workflows set it to $40; None, the default, is no ceiling) is the spend meter's
    (kb/_spend_meter.py, S654): before each post it reserves the program's estimate (the college's rate x the
    margin, as the price step priced it) and refuses when the charges, the reservations in flight and this one
    would pass the ceiling; from then on no program is sent. A call settles at its priced usage, at its worst case
    when it was sent and answered no usage, and at $0 when it never reached the model. The run can pass the
    ceiling only by calls in flight costing more than their estimates: a call costs at most $1.55
    (X.CALL_MAX_USD, M.worst_case over every committed request), $1.45 over a $0.10 estimate, so $8.70 with six
    workers, and $1.45 more for each further part of a read in parts in flight. A
    program not sent keeps its filed record and is listed in not_sent_<shard>.json with the meter's total
    (meter_charge_usd); check-extract then ends the run red.
    A call the function answers 503 (its caller check could not reach the database) or 401 (the key
    refused) is tried once more after halt_wait_s; answered so again, it halts the read the same way
    (S647, Sheet 190 card 6): nothing more is sent, no record is written for it, the halt is written to
    extract_halt_<shard>.json, and the step returns HALT_EXIT.
    only (the read step's only=, S697; #3500): only the named programs go to the model. Every other program,
    in the capture or filed, keeps its filed record byte for byte (none, where none is filed), is listed in
    not_named_<shard>.json, and file_run keeps its sources.json entry, so the filing stands as before for it. A
    name the capture holds no source for, or whose source has no text, refuses the step (only_refused)."""
    import _program_requirements_extract as X
    import _program_requirements_reconcile as R
    key = os.environ.get("SUPABASE_SERVICE_KEY")
    if not key:
        print("SUPABASE_SERVICE_KEY is not set; the Edge Function takes only the service key.")
        return 2
    if only:
        bad = only_refused(out_dir, only)
        if bad:
            print("::error::only= names programs this capture cannot send: %s; nothing is extracted" % "; ".join(bad))
            return 2
    sources, refused = [], []
    for path in sorted(glob.glob(os.path.join(out_dir, "sources", "*.json"))):
        with open(path) as fh:
            src = json.load(fh)
        if X.sendable(src) and src.get("text"):
            sources.append(src)
        elif src.get("method") in REFUSED_METHODS:
            refused.append(src["control_number"])
    os.makedirs(os.path.join(out_dir, "records"), exist_ok=True)
    # A prior-year read extracts every program it names: its filed record is another catalog year's, so a
    # window's coverage against it is no measure of gain, and the holds would keep the wrong year (run
    # 43799222099 held 30578, 32692 and 33829 so; S663).
    try:
        with open(os.path.join(out_dir, "capture.json")) as fh:
            _prior = json.load(fh).get("prior") or {}
    except (OSError, ValueError):
        _prior = {}
    if _prior.get("only"):
        force = set(force or ()) | set(_prior["only"])
    # A record kept from the filing without a new read keeps the catalog year it was read from (kept_year).
    keep_year = filed_year(keep_from) if keep_from else None
    if keep_from and shard == 0:
        # A refusal is no evidence about the program (S646): a program whose own page answered a bot check
        # keeps its filed record, for every college. A program read as not found or as having lost its page
        # keeps a passing filed record as filed, and the filing names it (keep_no_read, S647); a failing one,
        # or one the state lists in teach-out, is not kept.
        carried = carry_refused(keep_from, out_dir, refused, run_id)
        if carried:
            print("kept %d filed records whose program's page answered a bot check" % carried, flush=True)
    # A record filed from the same page stays: only a program whose page
    # changed, or that has no record, goes to the model again.
    kept = moved = 0
    holds: list[str] = []
    if keep_from:
        prev = {}
        if os.path.isfile(os.path.join(keep_from, "sources.json")):
            with open(os.path.join(keep_from, "sources.json")) as fh:
                prev = {x["control_number"]: x for x in json.load(fh)}
        fresh = []
        for src in sources:
            path = os.path.join(keep_from, "records", src["control_number"] + ".json")
            if (src["control_number"] not in (force or ())
                    and unchanged(prev.get(src["control_number"]), src)
                    and filed_from(path, src, prev.get(src["control_number"]))):
                with open(path) as fh:
                    _write(os.path.join(out_dir, "records", src["control_number"] + ".json"), json.load(fh))
                kept += 1
            elif src["control_number"] not in (force or ()) and moved_unchanged(path, src):
                _write(os.path.join(out_dir, "records", src["control_number"] + ".json"), moved_record(path, src, run_id))
                kept += 1
                moved += 1
            elif src["control_number"] not in (force or ()) and held(path, prev.get(src["control_number"]), src):
                # A paid read would make the record worse (would_extract lists it): the filed record
                # stays as filed, so filing the run does not drop it, and the model is not asked.
                h = held(path, prev.get(src["control_number"]), src)
                if os.path.isfile(path):
                    with open(path) as fh:
                        _write(os.path.join(out_dir, "records", src["control_number"] + ".json"),
                               kept_year(json.load(fh), keep_year))
                holds.append(src["control_number"])
                print("%-6s %s cov %s, was %s" % (src["control_number"], h["reason"], h["coverage"], h["was_coverage"]),
                      flush=True)
            else:
                fresh.append(src)
        sources = fresh
        # A program a gated catalog refused or could not bind (capture_pdf's after_unbound) reaches no
        # read, and filing the run would drop its record: the filed record stays as filed, forced or not,
        # and its source entry stays the one that record was read from (decision 14; file_run). A forced
        # number is extracted only when it binds: one the after path did not bind, though the heading
        # picker read a window for it, is not sent, and keeps its record too. Each forced one is named
        # (forced_unbound), with the closing number and the block it judged.
        unbound_kept, forced_unbound = [], []
        for path in sorted(glob.glob(os.path.join(out_dir, "sources", "*.json"))):
            with open(path) as fh:
                src = json.load(fh)
            cn = src.get("control_number")
            un = unbound_of(src)
            if not un or (src.get("method") not in NO_READ and cn not in (force or ())):
                continue
            filed = _filed(os.path.join(keep_from, "records", cn + ".json"))
            if filed:
                _write(os.path.join(out_dir, "records", cn + ".json"), kept_year(filed, keep_year))
                unbound_kept.append(cn)
            if cn in (force or ()):
                forced_unbound.append(dict(unbound_entry(src, un), filed=bool(filed),
                                           passing=bool(filed and _passing_filed_rec(filed))))
            print("%-6s %s: the catalog's block is %s%s" % (
                cn, "forced, not bound" if cn in (force or ()) else "kept",
                "closed by %s" % un["refused"] if un.get("refused") else "not bound (%s)" % un.get("why"),
                "; the filed record stays" if filed else "; no filed record"), flush=True)
        skip = {e["control_number"] for e in forced_unbound}
        sources = [s for s in sources if s["control_number"] not in skip]
        fresh = [s for s in fresh if s["control_number"] not in skip]
        # A program this read reached no page for keeps its passing filed record (keep_no_read, S647); shard 0
        # alone, as carry_refused, so two shards never write one file twice. Its source entry stays the one
        # the record was read from, as an unbound one's does (file_run).
        no_read: list[dict] = []
        if shard == 0:
            no_srcs = []
            for path in sorted(glob.glob(os.path.join(out_dir, "sources", "*.json"))):
                with open(path) as fh:
                    src = json.load(fh)
                if src.get("method") in NO_PAGE_METHODS:
                    no_srcs.append(src)
            no_read = keep_no_read(keep_from, out_dir, no_srcs, keep_year)
            for e in no_read:
                print("%-6s kept: %s (%s); the %s filed record stays" % (
                    e["control_number"], e["method"], e["why"], "passing" if e["passing"] else "failing (flagged)"),
                    flush=True)
        if unbound_kept or forced_unbound or no_read:
            acct = {"programs": unbound_kept + [e["control_number"] for e in no_read], "forced_unbound": forced_unbound}
            if no_read:
                acct["no_read"] = no_read
            _write(os.path.join(out_dir, "kept_unbound_%d.json" % shard), acct)
        kept += len(unbound_kept) + len(no_read)
        print("kept %d records filed from the same page or moved with the same text (%d moved); held %d; %d to "
              "extract, %d of them forced" % (kept, moved, len(holds), len(fresh),
                                             sum(1 for x in fresh if x["control_number"] in (force or ()))),
              flush=True)
    if only:
        skipped = [s["control_number"] for s in sources if s["control_number"] not in only]
        sources = [s for s in sources if s["control_number"] in only]
        if shard == 0:
            not_named = keep_not_named(out_dir, keep_from, only)
            print("only=%s: %d programs sent at most; %d others keep their filed record as filed (%d of them would "
                  "have gone)" % (",".join(sorted(only)), len(sources), len(not_named), len(skipped)), flush=True)
    mine = shard_of(sources, shard, shards)
    print("extraction, shard %d of %d: %d of %d sources, %d at a time"
          % (shard + 1, shards, len(mine), len(sources), workers), flush=True)

    import threading
    kept_list: list[dict] = []
    kept_lock = threading.Lock()
    import _program_requirements_wave as W
    import _spend_meter as M
    # The reservation per post: the college's rate (its filed records' mean cost, never below the default) x the
    # margin, the same figure the price step multiplied by the programs to send.
    _cpp = W.cost_per_program(W.load_records(keep_from))[0] if keep_from else W.DEFAULT_COST_PER_PROGRAM
    meter = M.Meter(ceiling_usd, round(_cpp * W.PRICE_MARGIN, 5))
    stop_said = [False]
    not_sent: list[str] = []
    failed: list[dict] = []
    calls = [0]
    halt: dict = {}
    # Model usage carried by halting answers (paid parts of a read in parts): priced as a record is, unpriced apart.
    halt_paid = {"usd": 0.0, "unpriced": 0}

    def priced(got: dict):
        # A record's price (X.cost), or the per-try sum a retried call carries (_cost_usd, S648 review).
        return got["_cost_usd"] if "_cost_usd" in got else X.cost(got.get("model"), got.get("usage"))

    def keep_filed(cn: str) -> None:
        # Not read: the filed record, if any, stays, so filing the run does not drop it.
        path = os.path.join(keep_from or "", "records", cn + ".json")
        if keep_from and os.path.isfile(path):
            with open(path) as fh:
                _write(os.path.join(out_dir, "records", cn + ".json"), kept_year(json.load(fh), keep_year))

    def one(src: dict) -> None:
        t0 = time.time()
        def held() -> None:
            # The stop held this program before any post: it keeps its filed record and is sent next run.
            with kept_lock:
                not_sent.append(src["control_number"])
                say = not stop_said[0] and meter.stopped and not halt
                stop_said[0] = stop_said[0] or say
            if say:
                print("ceiling: the hard stop held the read at $%.2f charged against $%.2f; no further program is "
                      "sent" % (meter.spent, ceiling_usd or 0), flush=True)
            keep_filed(src["control_number"])

        with kept_lock:
            stopped = meter.stopped or bool(halt)
        if stopped:
            held()
            return
        got = X.call(src, key, meter=meter)
        if got.get("stopped"):
            held()
            return
        h = X.halt_of(got)
        if h and not halt and halt_wait_s:
            # One more try after a pause, so a single slow probe does not end a long read (S647).
            time.sleep(halt_wait_s)
            with kept_lock:
                # Another worker may have halted the read during the pause: then send nothing more (S648 review).
                retry = not halt
            if retry:
                earlier = got
                got = X.call(src, key, meter=meter)
                h = X.halt_of(got)
                if earlier.get("usage"):
                    # A read in parts can answer 503 after its other parts were paid: the retry's record carries
                    # that usage too, so the ceiling and the run's cost count it (S648 review). The function's
                    # server-side fallback can answer the two tries on different models, so each try is priced
                    # on its own model and the dollars summed; either unpriced leaves the sum unpriced (None).
                    c1, c2 = X.cost(earlier.get("model"), earlier.get("usage")), X.cost(got.get("model"), got.get("usage"))
                    got = dict(got, usage=X._sum_usage([earlier, got]), model=got.get("model") or earlier.get("model"),
                               _cost_usd=round(c1 + c2, 5) if c1 is not None and c2 is not None else None)
        if h:
            # The function answered 503 (its caller check could not reach the database) or 401 (the key was
            # refused): every program would answer the same, so the read stops here, sends nothing more, and
            # files no stub over a record (S647; run 43384599013 filed 121). The calls in flight finish.
            # Usage the halting answer carries (paid parts of a read in parts) still counts (S648 review).
            # cost_usd is priced as a record's is (X.cost; unpriced usage counted apart), so run_cost adds like to
            # like; the meter already counted the call toward the ceiling.
            price = priced(got)
            with kept_lock:
                first = not halt
                if first:
                    halt.update(h, control_number=src["control_number"])
                not_sent.append(src["control_number"])
                if isinstance(price, (int, float)):
                    halt_paid["usd"] += price
                elif got.get("usage"):
                    halt_paid["unpriced"] += 1
            if first:
                print("halted at %s: %s (HTTP %s%s). No further program is sent and no record is written "
                      "over; the filed records stay." % (
                          src["control_number"], h["cause"], h["status"],
                          ", " + h["reason"] if h.get("reason") else ""), flush=True)
            keep_filed(src["control_number"])
            return
        rec = got.get("record")
        with kept_lock:
            calls[0] += 1
        if got.get("error") or not isinstance(rec, dict):
            # A call that failed in transport or authorization, timed out, or answered with no record is no
            # read (d-extract-failure-files-nothing-s647): the filed record stays as filed, a program with
            # none gets no record file, and the program is listed with the status. Run 43384599013 filed 121
            # HTTP 401 stubs over Glendale's records while the database refused connections.
            status = got.get("error") or "no record (stop_reason %s)" % got.get("stop_reason")
            path = os.path.join(keep_from or "", "records", src["control_number"] + ".json")
            had = bool(keep_from) and os.path.isfile(path)
            if had:
                with open(path) as fh:
                    _write(os.path.join(out_dir, "records", src["control_number"] + ".json"),
                           kept_year(json.load(fh), keep_year))
            with kept_lock:
                failed.append({"control_number": src["control_number"], "title": src.get("title"),
                               "award": src.get("award"), "status": str(status)[:300], "kept_filed": had,
                               "model": got.get("model"), "usage": got.get("usage"),
                               # the merged usage of a retried call, priced per try (priced, S648 review)
                               "cost_usd": priced(got)})
            print("%-6s extract_failed: %s (%s)" % (src["control_number"], str(status)[:120],
                                                     "the filed record stays" if had else "no record filed"), flush=True)
            return
        # The college's reconcile steps search the page again for a figure the reading left out
        # (Sam, 2026-10-14; kb/_program_requirements_reconcile.py).
        rec, notes = R.reconcile(rec, src["text"], src["college"], src.get("award"),
                                 course_units=src.get("course_units"),
                                 course_hours=src.get("course_hours"), control_number=src.get("control_number"),
                                 closed=src.get("closed_list"), year=src.get("catalog_year"))
        if notes:
            got = dict(got, record=rec)
        try:
            sc = X.score(rec, src["closed_list"], src["text"], src.get("award"),
                         R.prefix_aliases(src["college"], year=src.get("catalog_year")),
                         R.packed_codes(src["college"])) if isinstance(rec, dict) else None
        except Exception as exc:   # one record the scorer cannot read never stops the others
            sc, got = None, dict(got, error="score: " + str(exc).splitlines()[0][:200])
        row = {"college": src["college"], "control_number": src["control_number"], "shape": src["shape"],
               "title": src["title"], "award": src.get("award"),
               "source_url": (src.get("source") or {}).get("url"), "record_shape": X.RECORD_SHAPE,
               "model": got.get("model"), "stop_reason": got.get("stop_reason"), "usage": got.get("usage"),
               "cost_usd": priced(got), "ms": got.get("ms"),
               "seconds": round(time.time() - t0, 1), "parts": got.get("parts"), "error": got.get("error"), "score": sc,
               "record": rec, "extracted_run": run_id}
        if src.get("catalog_year"):
            # The catalog the read came from rides with the record, so a later read that keeps it without
            # reading it again keeps its year too (S647; load_rows reads a record's own year first).
            row["catalog_year"] = src["catalog_year"]
        if (src.get("source") or {}).get("text_sha"):
            # The window's fingerprint, its codes and coverage: what proves a later edition moved the
            # program to other pages without changing it (moved_unchanged, S639).
            row.update(source_sha=src["source"]["text_sha"], source_codes=src.get("codes_found"),
                       source_coverage=src.get("coverage"))
        if notes:
            row["reconciled"] = notes
        filed = kept_passing(keep_from, src["control_number"], sc, force)
        if filed is not None:
            # The read passes less, or covers less, than the filed record does (S641 review, call 2b;
            # kept_passing): the filed record stays as filed, and the program is listed with both scores and
            # the reason for a person.
            _write(os.path.join(out_dir, "records", src["control_number"] + ".json"), kept_year(filed, keep_year))
            why = kept_reason(filed.get("score"), sc)
            with kept_lock:
                kept_list.append({"control_number": src["control_number"], "title": src.get("title"),
                                  "award": src.get("award"), "source_url": row["source_url"],
                                  "filed_source_url": filed.get("source_url"), "cost_usd": row["cost_usd"],
                                  "usage": row["usage"],
                                  "reason": why, "score": sc, "filed_score": filed.get("score")})
            print("%-6s kept_passing: %s than the filed record" % (
                src["control_number"], "the read covers less" if why == "covers_less" else "the read passes less"),
                flush=True)
            return
        _write(os.path.join(out_dir, "records", src["control_number"] + ".json"), row)
        print("%-6s %s cov %-5s arith %-10s $%s %s" % (
            src["control_number"], "PASS" if sc and sc["pass"] else "fail",
            sc and sc["coverage"]["share"], sc and sc["arithmetic"]["status"],
            row["cost_usd"], row["error"] or ""), flush=True)

    def account(finished: bool) -> None:
        # The calls this shard made and the ones that failed, which file_run lists in the summary and
        # check-extract reads to end the job red (extract_failed_run).
        _write(os.path.join(out_dir, "extract_account_%d.json" % shard),
               {"run": run_id, "shard": shard, "calls": calls[0],
                # every program this shard was to send: file_run refuses a run that ended short of them (read_short)
                "sent": sorted(s["control_number"] for s in mine),
                # False until the finally below writes the account again. A step killed in between (the wave's
                # 345-minute timeout skips the finally) leaves the account unfinished, and file_run, which the
                # wave runs under always(), files nothing for it (read_short; S697 second reader on #3641).
                "finished": finished,
                "failed": sorted(failed, key=lambda x: x["control_number"]),
                # what the spend meter counted toward the hard stop: priced usage, worst cases, $0 refusals
                "meter_charge_usd": round(meter.spent, 5)})

    # Written before the first call, so the programs this shard is to send are on disk however the step ends.
    account(False)
    # Each call waits on the model for about 15 s; six at once keep a college
    # inside one job, and the function answers each call on its own.
    from concurrent.futures import ThreadPoolExecutor
    try:
        with ThreadPoolExecutor(max_workers=max(1, workers)) as pool:
            list(pool.map(one, mine))
    finally:
        if not_sent:
            # file_run keeps each listed program's previous sources.json entry, so the next run sends it again.
            _write(os.path.join(out_dir, "not_sent_%d.json" % shard),
                   {"ceiling_usd": ceiling_usd, "meter_charge_usd": round(meter.spent, 2),
                    "halted": dict(halt) or None, "programs": sorted(not_sent)})
            print("%s: %d programs not sent" % ("halted" if halt else "ceiling", len(not_sent)), flush=True)
        if halt:
            # What stopped the read, for the wave's verdict and the job log (extract_halt).
            _write(os.path.join(out_dir, "extract_halt_%d.json" % shard),
                   dict(halt, run=run_id, shard=shard, not_sent=len(not_sent),
                        cost_usd=round(halt_paid["usd"], 5), unpriced=halt_paid["unpriced"]))
        # A call that raises stops the step; the reads already paid for and kept are still filed
        # (the wave counts their cost from this file; S644 review).
        if kept_list:
            _write(os.path.join(out_dir, "kept_passing_%d.json" % shard),
                   sorted(kept_list, key=lambda x: x["control_number"]))
            print("kept_passing: %d filed records kept where the read passed less or covered less" % len(kept_list),
                  flush=True)
        account(True)
        if failed:
            print("extract_failed: %d of %d calls failed; the filed records stay" % (len(failed), calls[0]), flush=True)
    if halt:
        # The step ends red. The one-college workflow then files nothing (its file step needs this one to pass),
        # and the wave files the records already read beside the filed ones the halt kept.
        print("::error::%s" % halt_message(halt, len(not_sent)), flush=True)
        return HALT_EXIT
    return 0


def extract_accounts(out_dir: str) -> dict:
    """Every shard's extraction account in the run's out/: {calls, failed: [...]}, or calls None when
    no extraction ran."""
    calls, failed, seen = 0, [], False
    for path in sorted(glob.glob(os.path.join(out_dir, "extract_account_*.json"))):
        with open(path) as fh:
            acct = json.load(fh)
        seen = True
        calls += int(acct.get("calls") or 0)
        failed.extend(acct.get("failed") or [])
    return {"calls": calls if seen else None, "failed": sorted(failed, key=lambda x: x["control_number"])}


def extract_failed_run(acct: dict) -> bool:
    """A run whose extraction more than half failed, or wholly failed, ends red
    (d-extract-failure-files-nothing-s647)."""
    calls, n = acct.get("calls") or 0, len(acct.get("failed") or [])
    return calls > 0 and (n * 2 > calls or n == calls)


def check_extract(out_dir: str) -> int:
    """The last step of a read job: non-zero when extraction ran and failed as extract_failed_run says,
    after the run's capture and the records it kept are filed and committed. A halt is named first (#3227):
    the function's answer stopped the read, and every later count follows from it."""
    h = extract_halt(out_dir)
    if h:
        print("::error::" + halt_message(h))
        return 1
    # An extraction asked for and refused over the limit ends red (S654), so a session reading the run's conclusion
    # never takes the refusal for a read; a free run (extract=0, nothing to send) stays green.
    try:
        with open(os.path.join(out_dir, "wave_price.json")) as fh:
            priced = json.load(fh)
    except (OSError, ValueError):
        priced = {}
    if isinstance(priced, dict) and priced.get("extract_asked") and not priced.get("go") \
            and priced.get("within_limit") is False:
        print("::error::the extraction was asked for and refused: the estimate $%.2f is over the $%.0f limit, so "
              "nothing was extracted" % (priced.get("price_usd") or 0, priced.get("limit_usd") or 0))
        return 1
    # A read the hard stop held ends red too (S654 review): the run is no whole read, though spending stopped.
    held = []
    for path in sorted(glob.glob(os.path.join(out_dir, "not_sent_*.json"))):
        try:
            with open(path) as fh:
                ns = json.load(fh)
        except (OSError, ValueError):
            continue
        if isinstance(ns, dict) and ns.get("programs") and not ns.get("halted"):
            held += list(ns["programs"])
    if held:
        print("::error::the hard stop held %d programs (first: %s); the run is no whole read, and the next run sends "
              "them" % (len(held), held[0]))
        return 1
    acct = extract_accounts(out_dir)
    if acct["calls"] is None:
        print("no extraction ran")
        return 0
    n = len(acct["failed"])
    if extract_failed_run(acct):
        print("::error::%d of %d extraction calls failed (first: %s). The filed records stayed as filed; this run "
              "is no read to load." % (n, acct["calls"], acct["failed"][0]["status"][:160]))
        return 1
    print("%d of %d extraction calls failed" % (n, acct["calls"]))
    return 0


HALT_EXIT = 3     # extract's exit when the function's answer stopped the read (X.halt_of)


def halt_message(halt: dict, not_sent: int | None = None) -> str:
    """The one line that names why a read stopped: the cause, the status, the function's reason."""
    return ("the read stopped at %s: %s (HTTP %s%s)%s. Nothing was filed over a record; run it again once the "
            "function answers." % (halt.get("control_number"), halt.get("cause"), halt.get("status"),
                                   ", " + halt["reason"] if halt.get("reason") else "",
                                   "; %d programs not sent" % not_sent if not_sent is not None else ""))


def extract_halt(out_dir: str) -> dict | None:
    """The first shard's halt in the run's out/ (extract_halt_<shard>.json), or None when no read stopped."""
    for path in sorted(glob.glob(os.path.join(out_dir, "extract_halt_*.json"))):
        try:
            with open(path) as fh:
                return json.load(fh)
        except (OSError, ValueError):
            continue
    return None


def kept_passing(keep_from: str | None, cn: str, new_score: dict | None, force: set[str] | None) -> dict | None:
    """The filed record a read must not replace, or None (S641 review, call 2b; the S641 conductor,
    2026-11-12). A filed record that passes is replaced only by a read that passes at least as well and
    covers at least as much (kept_reason). A forced control number takes the new record all the same."""
    if not keep_from or cn in (force or ()):
        return None
    try:
        with open(os.path.join(keep_from, "records", cn + ".json")) as fh:
            filed = json.load(fh)
    except (OSError, ValueError):
        return None
    if not isinstance(filed.get("record"), dict):
        return None
    return filed if kept_reason(filed.get("score"), new_score) else None


def kept_reason(filed_score: dict | None, new_score: dict | None) -> str | None:
    """Why a read must not replace the filed record it read again, or None when it may.
    "passes_less": the filed record passes and the read passes at a lower pass_grade. A filed record that
    passes in full (score["pass"] and passes_live) is replaced only by a read that also passes in full: a
    read that passes the live table's test and drops outcomes, careers or repeats is worse; a read that
    covers more at a lower grade is kept out all the same.
    "covers_less": the filed record passes, the read passes as well or better, and the read places a
    smaller share of the listed courses (score["coverage"]["share"], the scorer's placed / listed). The
    S641 paid read of American River 11566 passed beside the filed record and lost its core block:
    placed 15 of 20 became 9 of 20 (verifier, 2026-11-12).
    Equal coverage at the same grade or better replaces: the read was paid for and passes. Only a filed
    record that passes is protected: a read may lower the coverage of a record that did not pass. A share
    either score lacks (no listed courses, or a record scored before coverage carried one) is no evidence,
    and the grade decides alone."""
    was = pass_grade(filed_score)
    if not was:
        return None
    if pass_grade(new_score) < was:
        return "passes_less"
    old, new = (((s or {}).get("coverage") or {}).get("share") for s in (filed_score, new_score))
    if isinstance(old, (int, float)) and isinstance(new, (int, float)) and new < old:
        return "covers_less"
    return None


def pass_grade(score: dict | None) -> int:
    """2 for a record that passes in full (score["pass"] and passes_live), 1 for one that passes only as
    the live table counts it (passes_live), 0 for one that fails. score["pass"] alone is not enough: it
    can hold beside an unstated total, which the live table does not count passing."""
    from _program_requirements_score import passes_live
    if not passes_live(score):
        return 0
    return 2 if (score or {}).get("pass") is True else 1


def same_address(a: str, b: str) -> bool:
    """Two spellings of one page's address: the same but for letter case and a doubled slash in
    the path. S636: Butte's registry address became .../Catalog//iq/25371, so the capture spelled
    every entry /Catalog//iq/<root>/<section>/<node> where the filed records say /catalog/iq/...,
    and the moved-page guard held all 165 records out of a reconcile (run 42962429245: 0 changed).
    own_heading_kept still asks the fresh text for the record's own heading before it trusts one."""
    def norm(u):
        p = urllib.parse.urlparse(u or "")
        return (p.netloc.lower(), re.sub(r"/{2,}", "/", p.path).lower().rstrip("/"), p.query)
    return bool(a) and bool(b) and norm(a) == norm(b)


# An edition named in a catalog file's name: 2026-27-Catalog-v2-508.pdf and 2026-27-Catalog-v3-508.pdf are two
# editions of one catalog (College of the Canyons, S690). One digit, or two below 20 (v12, v13): catalog_v2025.pdf
# and catalog_v2026.pdf name two years' catalogs (S697 second reader on #3641), and so do catalog-v24.pdf and
# catalog-v25.pdf, a two-digit year (S703 follow-up, f-followup-four-left-s697). Every committed edition pair is
# one digit (Canyons' v2 and v3).
EDITION_TOKEN = re.compile(r"(?i)(?<![a-z0-9])v(?:er(?:sion)?)?[-_]?(?:1\d|\d)(?![a-z0-9])")
PDF_PAGE_FRAGMENT = re.compile(r"(?:^|[&;])page=(\d+)")
# The PDF open parameters a viewer reads from a fragment (#page=12&zoom=100): they say how to show the file and name
# no part of it. nameddest is left out on purpose: #nameddest=accounting names a destination in the file, a place.
PDF_VIEWER_PARAMS = frozenset({"page", "zoom", "view", "viewrect", "pagemode", "search", "toolbar", "navpanes",
                               "scrollbar", "statusbar", "messages", "highlight", "comment", "collab", "fdf"})


def named_fragment(url: str | None) -> str:
    """The name an address's fragment gives, lowercased, or "": a fragment of PDF viewer parameters alone (#page=107,
    #page=12&zoom=100) names no part of the page, and any other fragment names a place on it: #accounting-aa, a
    page's route (#/program?id=1), a PDF's named destination (#nameddest=accounting). Viewer parameters beside a
    name are set aside, so #nameddest=x&zoom=100 names what #nameddest=x does. Two fragments that name different
    places keep two pages apart (S697 second reader on #3641; S703 follow-up: reading any '=' as viewer parameters
    made #/program?id=1 and #/program?id=2 one page)."""
    frag = urllib.parse.urlparse(url or "").fragment
    # A text fragment (#:~:text=..., or #accounting:~:text=...) is a browser's highlight, never a place: everything
    # from ':~:' on is set aside (second reader on #3683).
    frag = frag.split(":~:", 1)[0]
    if not frag:
        return ""
    if frag.startswith("/") or "?" in frag:
        return frag.lower()   # a page's route, its own query included (#/program?id=1&page=2)
    parts = [x for x in re.split(r"[&;]", frag) if x]
    # A viewer setting with or without a value (#page=12&zoom) is still a viewer setting (second reader on #3683).
    named = [x for x in parts if x.split("=", 1)[0].strip().lower() not in PDF_VIEWER_PARAMS]
    return "&".join(named).lower()


def _edition_blind(url: str) -> str:
    """The address with any edition token in its last path segment set to one spelling."""
    p = urllib.parse.urlparse(url or "")
    head, _, seg = p.path.rpartition("/")
    return urllib.parse.urlunparse(p._replace(path=head + "/" + EDITION_TOKEN.sub("v#", seg), fragment=""))


def same_file(a: str, b: str) -> bool:
    """Two addresses of one catalog file: one page's address in two spellings (same_address), or two editions
    of the same catalog whose file names differ only in the edition token (v2, v3). Fragments are set aside."""
    a, b = (a or "").split("#")[0], (b or "").split("#")[0]
    return same_address(a, b) or same_address(_edition_blind(a), _edition_blind(b))


def pdf_page_of(url: str | None) -> int | None:
    """The PDF page an address's fragment names (#page=107), or None."""
    m = PDF_PAGE_FRAGMENT.search(urllib.parse.urlparse(url or "").fragment)
    return int(m.group(1)) if m else None


def names_page(a: str | None, b: str | None) -> bool:
    """Two addresses naming one page with no page offset: equal, or one file (same_file) and the same PDF page.
    The test for whether a filed sources.json entry names the page a record was read from (S411). A fragment
    that names a program (named_fragment) must name the same one."""
    if a == b:
        return bool(a)
    return (bool(a) and bool(b) and same_file(a, b) and pdf_page_of(a) == pdf_page_of(b)
            and named_fragment(a) == named_fragment(b))


def deliberate_page(source: dict | None) -> bool:
    """A source whose page was called on purpose: a person's pdf_pages pin (pinned) or the reader's page checks
    (page_check, rules A to D, for a record that placed none of its courses). Such a page is new evidence, so it is
    the same page as a filed record's only when the address is the record's own as written: the gate's one-page-off
    and edition calls are for a page that drifted, never for one moved on purpose (S697 pricing run 44911690112:
    Cosumnes River's 07305, pinned to its heading's p.212, read as the same page as its filed p.213)."""
    return bool((source or {}).get("pinned") or (source or {}).get("page_check"))


def same_page(a: str | None, b: str | None) -> bool:
    """The reread gate's same-page calls (d-reread-gate-same-page-calls-s690), the one place they are written:
    an address that differs only by letter case or a doubled slash (same_address; Butte's Catalog//iq against
    catalog/iq), a new edition of the same catalog (same_file; College of the Canyons' v2 against v3), and a PDF
    page one page off (#page=129 against #page=130) are one page. The gate's coverage half (the moved page's
    coverage equal or higher) is the caller's: unchanged() asks equal coverage and codes, filed_from() no lower.
    Two equal strings are one page, as before. Two fragments that name different programs on one page
    (named_fragment: .../programs/#accounting-aa against .../programs/#biology-as) are two pages."""
    if a == b:
        return True
    if not a or not b or not same_file(a, b) or named_fragment(a) != named_fragment(b):
        return False
    pa, pb = pdf_page_of(a), pdf_page_of(b)
    if pa is None or pb is None:
        return pa is None and pb is None
    return abs(pa - pb) <= 1


def own_heading_kept(src: dict, filed: dict) -> bool:
    """A record the capture now starts on another page of the same file, whose fresh text still
    prints the record's own heading, is about the same program. S530: LA Valley's capture now
    starts a degree one page early, on the Programs Offered table naming it (Banking and Finance
    p83, its page 84 in the same span), and the moved-page guard below held 20 degrees out of the
    reconcile that passed the rest. The heading is matched on letters and digits as the reconcile's
    `before` scope matches it; a record placing no course read another program's page."""
    import _program_requirements_reconcile as R
    new = ((src.get("source") or {}).get("url") or "").split("#")[0]
    if not new or not same_address(new, (filed.get("source_url") or "").split("#")[0]):
        return False
    rec = filed.get("record") if isinstance(filed.get("record"), dict) else {}
    if not any(b.get("courses") for b in rec.get("blocks") or []):
        return False
    return R._heading_end(src.get("text") or "", (rec.get("program") or {}).get("section_heading")) is not None


def reconcile_filed(college: str, out_dir: str, run_id: str | None, keep_from: str) -> int:
    """A reconcile run (step=reconcile, no model call): every filed record goes to
    out/records, and each one whose page the capture read again is reconciled with
    the fresh text (kb/_program_requirements_reconcile.py) and rescored. A record
    that changed, or only scored differently, carries the run as its extracted_run, its notes as reconciled and
    the run it was read by as read_run, so step=reread posts it and only it."""
    import _program_requirements_reconcile as R
    import _program_requirements_score as S
    sources = {}
    for path in glob.glob(os.path.join(out_dir, "sources", "*.json")):
        with open(path) as fh:
            src = json.load(fh)
        if src.get("text"):
            sources[src["control_number"]] = src
    os.makedirs(os.path.join(out_dir, "records"), exist_ok=True)
    changed, unread, rescored, moved = [], 0, 0, 0
    # The college's filed programs, each with its title and section heading: the statewide Cal-GETC rule ends a
    # record's section at the next sibling's heading and reads a legacy-and-2.0 pair (R.calgetc_hold, S648).
    family = []
    for path in sorted(glob.glob(os.path.join(keep_from, "records", "*.json"))):
        try:
            with open(path) as fh:
                f = json.load(fh)
        except (OSError, ValueError):
            continue
        family.append({"control_number": f.get("control_number"), "title": f.get("title"),
                       "section_heading": ((f.get("record") or {}).get("program") or {}).get("section_heading")})
    # (a) The filed capture's holds (S658). The staged capture recomputes would_extract against a sources.json
    # that already names this capture's page, so held_worse_window and held_no_gain come back empty; the
    # filed capture's lists are the decision, and a held record is never reconciled from the held page
    # (American River 07206, p-degree-electives-fill-false-pass-s650). The lists are put back on the run's
    # capture so file_run files them.
    held = filed_holds(keep_from)
    restore_holds(out_dir, keep_from)
    # (b) Every record this run leaves as filed, so file_run keeps the sources.json entry it was read from.
    kept: list[str] = []
    for path in sorted(glob.glob(os.path.join(keep_from, "records", "*.json"))):
        with open(path) as fh:
            filed = json.load(fh)
        src = sources.get(filed.get("control_number"))
        rec = filed.get("record")
        hold = held.get(filed.get("control_number"))
        if hold and hold[1] != filed.get("source_url"):
            # Held on another page than the record was read from (07206's mid-table window). A hold on the
            # record's own page (Santiago Canyon's held_no_gain) guards a paid read only, and the reconcile reads it.
            print("%-6s held by the filed capture (%s, %s): kept as filed"
                  % (filed["control_number"], hold[0], hold[1]), flush=True)
            kept.append(filed["control_number"])
            _write(os.path.join(out_dir, "records", os.path.basename(path)), filed)
            continue
        if src and filed.get("source_url") and (src.get("source") or {}).get("url") \
                and (src.get("source") or {}).get("url") != filed.get("source_url") \
                and not own_heading_kept(src, filed):
            # The capture took the program to another page than the one it was extracted
            # from: that text says nothing about this record. LA City and Pierce rescored 49
            # records on a moved PDF page before this guard (S403). A fresh text in the same
            # file that prints the record's own heading is about it (own_heading_kept, S530).
            src = None
            moved += 1
        if src and isinstance(rec, dict):
            sibs = [x for x in family if x["control_number"] != filed.get("control_number")]
            new, notes = R.reconcile(rec, src["text"], college, filed.get("award") or src.get("award"),
                                     course_units=src.get("course_units"),
                                     course_hours=src.get("course_hours"), title=filed.get("title"),
                                     siblings=sibs, control_number=filed.get("control_number"),
                                     closed=src.get("closed_list"), year=filed.get("catalog_year"))
            # Every record the statewide Cal-GETC rule asks about says filled or held, and why, so the compare
            # gate shows the held ones beside the filled (S648).
            trace = R.calgetc_trace(filed.get("control_number"), rec, notes, src["text"],
                                    filed.get("award") or src.get("award"), filed.get("title"), sibs,
                                    R.load_steps().get(college))
            if trace:
                print(trace, flush=True)
            if notes:
                # A statewide fill a run made earlier keeps its note while its value stands, so the fill stays
                # told apart from a catalog's own figure if the ruling is ever reversed (S648).
                for old in filed.get("reconciled") or []:
                    if old not in notes and R.statewide_note_stands(old, new):
                        notes = notes + [old]
                fresh = keep_rescored_marker(filed.get("control_number"), filed.get("score"),
                                             S.score(new, src["closed_list"], src["text"],
                                                     filed.get("award") or src.get("award"),
                                                     R.prefix_aliases(college, year=filed.get("catalog_year")),
                                                     R.packed_codes(college)),
                                             dict(filed, record=new))
                filed = dict(filed, record=new, reconciled=notes, read_run=filed.get("extracted_run"),
                             extracted_run=int(run_id) if str(run_id or "").isdigit() else run_id,
                             score=keep_named_gaps(filed.get("control_number"), filed.get("score"), fresh,
                                                   dict(filed, record=new)))
                changed.append(filed["control_number"])
                a = filed["score"]["arithmetic"]
                print("%-6s reconciled %s; arith %s" % (filed["control_number"],
                      ", ".join(n["field"] for n in notes), a.get("status")), flush=True)
            else:
                # The scorer may have learned a reading since (East LA's spaced hyphens, S403):
                # the fresh page rescores the record, and its requirements stay as read. A new
                # score carries the run too, or step=reread keeps the loaded row's old checks
                # (LA City and Pierce, rereads 39018310349 and 39018312320: 0 replaced).
                fresh = S.score(rec, src["closed_list"], src["text"], filed.get("award") or src.get("award"),
                                R.prefix_aliases(college, year=filed.get("catalog_year")), R.packed_codes(college))
                fresh = keep_rescored_marker(filed.get("control_number"), filed.get("score"), fresh, filed)
                fresh = keep_named_gaps(filed.get("control_number"), filed.get("score"), fresh, filed)
                if fresh != filed.get("score"):
                    filed = dict(filed, score=fresh, read_run=filed.get("extracted_run"),
                                 extracted_run=int(run_id) if str(run_id or "").isdigit() else run_id)
                    rescored += 1
                else:
                    kept.append(filed["control_number"])
        elif not src:
            unread += 1
        if filed.get("extracted_run") != (int(run_id) if str(run_id or "").isdigit() else run_id):
            if filed["control_number"] not in kept:
                kept.append(filed["control_number"])
        _write(os.path.join(out_dir, "records", os.path.basename(path)), filed)
    _write(os.path.join(out_dir, RECONCILE_KEPT), {"run": run_id, "programs": sorted(set(kept))})
    # A record this run read (its own-page hold guards a paid read only) leaves the restored hold lists, so the
    # filed capture never names as held a record that carries this run's read (COBIx, #3363).
    read_now = {os.path.basename(p)[:-5] for p in glob.glob(os.path.join(out_dir, "records", "*.json"))} - set(kept)
    drop_holds(out_dir, read_now)
    print("reconcile: %d filed records changed, %d rescored, %d had no fresh page (%d of them on another page), "
          "%d held on another page" % (len(changed), rescored, unread, moved,
                                        sum(1 for k in kept if k in held)), flush=True)
    return 0


RECONCILE_KEPT = "reconcile_kept.json"
HOLD_KEYS = ("held_worse_window", "held_no_gain")


def filed_holds(keep_from: str) -> dict[str, tuple]:
    """{control_number: (hold list, url)} from the filed capture's would_extract (S658, gap a)."""
    try:
        with open(os.path.join(keep_from, "capture.json")) as fh:
            we = json.load(fh).get("would_extract") or {}
    except (OSError, ValueError):
        return {}
    if not isinstance(we, dict):
        return {}
    return {e["control_number"]: (k, e.get("url")) for k in HOLD_KEYS for e in we.get(k) or []
            if e.get("control_number")}


def restore_holds(out_dir: str, keep_from: str) -> None:
    """Put the filed capture's hold lists back on the run's capture.json, so the filing keeps them (gap a)."""
    try:
        with open(os.path.join(keep_from, "capture.json")) as fh:
            fwe = json.load(fh).get("would_extract") or {}
        with open(os.path.join(out_dir, "capture.json")) as fh:
            cap = json.load(fh)
    except (OSError, ValueError):
        return
    we = cap.get("would_extract")
    if not isinstance(fwe, dict) or not isinstance(we, dict):
        return
    keys = HOLD_KEYS + ("held_opens_on_list",)
    held = {e.get("control_number") for k in keys for e in fwe.get(k) or []}
    if not held:
        return
    for k in keys:
        # Merged: the filed decision first, then anything the staged capture held on its own.
        mine = fwe.get(k) or []
        names = {e.get("control_number") for e in mine}
        merged = mine + [e for e in we.get(k) or [] if e.get("control_number") not in names]
        if merged or k in we:
            we[k] = merged
    if isinstance(we.get("list"), list):
        we["list"] = [e for e in we["list"] if e.get("control_number") not in held]
        if "programs" in we:
            we["programs"] = len(we["list"])
    _write(os.path.join(out_dir, "capture.json"), cap)


def drop_holds(out_dir: str, read_now: set) -> None:
    """Take the records this reconcile read off the run's hold lists (gap a)."""
    try:
        with open(os.path.join(out_dir, "capture.json")) as fh:
            cap = json.load(fh)
    except (OSError, ValueError):
        return
    we = cap.get("would_extract")
    if not isinstance(we, dict) or not read_now:
        return
    hit = False
    for k in HOLD_KEYS + ("held_opens_on_list",):
        if isinstance(we.get(k), list):
            keep = [e for e in we[k] if e.get("control_number") not in read_now]
            hit = hit or len(keep) != len(we[k])
            we[k] = keep
    if hit:
        _write(os.path.join(out_dir, "capture.json"), cap)


def keep_rescored_marker(cn, filed_score: dict | None, fresh: dict, scored: dict | None = None) -> dict:
    """The arithmetic.rescored marker a ruling's rescore wrote (Sheet 120 card 1, Sheets 81, 82, 144) survives a
    reconcile (S658, gap c). Equal but for the marker: the filed score, whole. The fresh arithmetic still passing:
    the marker carried onto it. The fresh arithmetic failing: the ruling's own rescore is applied again to the
    record as now scored (scored: the filed record with the record and score this run made), and its result
    stands; when the ruling no longer passes it, the fresh score stands with a warning. The filed score is never
    kept beside a changed record (second reader, #3363)."""
    fa = ((filed_score or {}).get("arithmetic") or {})
    if not fa.get("rescored") or not isinstance(fresh, dict):
        return fresh
    na = fresh.get("arithmetic") or {}
    if dict(fresh, arithmetic=dict(na, rescored=fa["rescored"])) == filed_score:
        return filed_score
    if na.get("pass"):
        return dict(fresh, arithmetic=dict(na, rescored=fa["rescored"]))
    if scored is not None:
        new = None
        try:
            if str(fa["rescored"]).startswith("Open Asks Sheet 144"):
                import _program_requirements_floor_rescore as F
                new = F.move(dict(scored, score=fresh))[1]
            else:
                import _program_requirements_rescore as RS
                new = RS.rescore(dict(scored, score=fresh))
        except Exception as e:  # a rule that cannot read the record leaves the fresh score, said aloud
            print("::warning::%s: the ruling's rescore could not run (%s)" % (cn, e), flush=True)
        if new and new.get("pass"):
            return dict(fresh, arithmetic=new)
    if fa.get("pass"):
        print("::warning::%s: the fresh arithmetic fails where the ruling's rescore (%s) passed, and the rule no "
              "longer passes it" % (cn, fa["rescored"]), flush=True)
    return fresh


def named_gap_holds(name: str, now: dict):
    """Whether the named gap still holds on a record as now scored: the words its own record rule gives (the rule
    found through by_measure, so no_hours_read is no_units_read's on an hours program), True for #3502's planned
    catalog_figures_differ where the record still meets the gap's own sentence (figures_differ_fails), None where it
    no longer holds, and False for a name no rule or check reads (kept as filed)."""
    import _program_named_gaps as NG
    for rule, fn in NG.RECORD_RULES:
        if rule == name or NG.by_measure(rule, now) == name:
            return fn(now) or None
    if name == "catalog_figures_differ":
        a = (now.get("score") or {}).get("arithmetic") or {}
        ok = (not a.get("pass") and NG.collectable(now.get("score") or {}) and NG.figures_differ_fails(now) is None)
        return True if ok else None
    return False


def keep_named_gaps(cn, filed_score: dict | None, fresh: dict, scored: dict) -> dict:
    """The named gaps a filed score carries (score.gaps, score.confidence; kb/_program_named_gaps.py) survive a
    reconcile's rescore (S720, f-rescore-drops-ge-units-not-read-gaps-s714: S.score writes neither, so three Los Rios
    reconciles dropped 16 named ge_units_not_read gaps). scored is the filed record with the record this run made.
    A fresh score that passes as the live table counts it needs no gap, so it stands alone. A fresh score that fails
    keeps each filed gap that still holds on the record as now scored (named_gap_holds: its record rule's words now,
    or catalog_figures_differ's own sentence), and a name no rule reads, as filed; the confidence is read again for
    the first gap kept, its catalog year and source carried from the filed scores. A gap that no longer holds is
    dropped, said aloud, so a reconcile never files a gap the record no longer has; the named-gaps wave names the
    record's gap again (an hours sum that now reads unequal is hours_total_differs, never no_hours_read)."""
    if not isinstance(fresh, dict) or not (filed_score or {}).get("gaps"):
        return fresh
    import _program_named_gaps as NG
    # A decision keeps the gap on the record whatever the fresh score (NG.GAP_HELD, S731: Porterville 06773).
    held = NG.held_gaps(dict(scored or {}, control_number=cn), filed_score)
    if held:
        out = dict(fresh, gaps=held)
        if (filed_score or {}).get("confidence"):
            out["confidence"] = filed_score["confidence"]
        return out
    if pass_grade(fresh):
        return fresh
    now = dict(scored, score=fresh)
    kept = []
    for g in filed_score["gaps"]:
        name = g.get("gap") if isinstance(g, dict) else g
        holds = named_gap_holds(name, now)
        if holds is None:
            print("::warning::%s: the named gap %s no longer holds on the rescored record; dropped" % (cn, name),
                  flush=True)
        elif isinstance(holds, str) and isinstance(g, dict):
            kept.append(dict(g, words=holds))
        else:
            kept.append(g)
    if not kept:
        return fresh
    out = dict(fresh, gaps=kept)
    was = (filed_score or {}).get("confidence") or {}
    first = kept[0].get("gap") if isinstance(kept[0], dict) else kept[0]
    conf = NG.confidence(now, first)
    for k in ("catalog_year", "source"):
        if k in was:
            conf[k] = was[k]
    out["confidence"] = conf
    if (filed_score or {}).get("confidence_notes"):
        out["confidence_notes"] = filed_score["confidence_notes"]
    return out


def held_summary(dest: str, prior: dict) -> dict:
    """held_wrong_tab carried from the prior summary, and held_failing_on_main taken again from the record files in
    dest (a held program whose record stands and fails); {} when nothing is held."""
    held = prior.get("held_wrong_tab") or []
    if not held:
        return {}
    failing = sorted(e["control_number"] for e in held
                     if _filed(os.path.join(dest, "records", e["control_number"] + ".json")) is not None
                     and not _passing_filed_rec(_filed(os.path.join(dest, "records", e["control_number"] + ".json"))))
    return dict({"held_wrong_tab": held}, **({"held_failing_on_main": failing} if failing else {}))


def run_cost_of(out_dir: str, run_id, acct: dict | None = None) -> float:
    """What THIS run's model calls cost: its fresh records (extracted_run the run, no read_run), the reads
    kept_passing set aside, and the calls that failed. A record kept or carried from an earlier run cost
    this run nothing (summary.json once summed every filed record: a $0 run read $9.33, S647)."""
    rid = str(run_id)
    total = 0.0
    for path in glob.glob(os.path.join(out_dir, "records", "*.json")):
        with open(path) as fh:
            r = json.load(fh)
        if str(r.get("extracted_run")) == rid and "read_run" not in r and "carried_in" not in r:
            total += r.get("cost_usd") or 0
    for path in glob.glob(os.path.join(out_dir, "kept_passing_*.json")):
        with open(path) as fh:
            total += sum(k.get("cost_usd") or 0 for k in json.load(fh))
    total += sum(x.get("cost_usd") or 0 for x in (acct or extract_accounts(out_dir))["failed"])
    # The halting answers' paid usage (extract_halt_<shard>.json cost_usd, #3227), as the wave's run_cost counts it.
    for path in glob.glob(os.path.join(out_dir, "extract_halt_*.json")):
        try:
            with open(path) as fh:
                total += json.load(fh).get("cost_usd") or 0
        except (OSError, ValueError):
            continue
    return round(total, 2)


def summarize(records: list[dict], capture_report: dict, cost_usd_run: float | None = None,
              acct: dict | None = None) -> dict:
    """The run in numbers, for the session that reads the commit and for Sam. cost_usd_run is this run's
    spend, cost_usd_filed the cost of every filed record whichever run paid it; extract_failed lists the
    programs whose call failed and kept their filed record (S647)."""
    passed = [r for r in records if r.get("score") and r["score"].get("pass")]
    def fails(check):
        return sum(1 for r in records if r.get("score") and not r["score"].get(check, {}).get("pass", True))
    total = sum(r.get("cost_usd") or 0 for r in records)
    acct = acct or {"calls": None, "failed": []}
    return {"college": capture_report.get("college"), "programs": capture_report.get("programs"),
            "with_closed_list": capture_report.get("with_closed_list"), "found": capture_report.get("found"),
            "extracted": len(records), "errors": sum(1 for r in records if r.get("error")),
            "passed_machine_checks": len(passed),
            "failed": {c: fails(c) for c in ("coverage", "invented", "arithmetic", "repeated", "outcomes")},
            "cost_usd_run": cost_usd_run, "cost_usd_filed": round(total, 2),
            "cost_per_program": round(total / len(records), 4) if records else None,
            "extract_calls": acct["calls"],
            "extract_failed": [{k: x.get(k) for k in ("control_number", "status", "kept_filed")} for x in acct["failed"]],
            "not_found": capture_report.get("not_found")}


def file_prior(dest: str, out_dir: str, report: dict) -> int:
    """File a prior-year read (CAPTURE_PRIOR) beside the college's filing: each named program's new record
    replaces its filed one, its sources.json entry follows, and prior_<year>.json is the read's account. The
    college's capture.json, summary.json and every other record stay as filed. A program whose extraction
    failed or found no page keeps its filed record, and the account says so."""
    prior = report["prior"]
    only = set(prior["only"])
    year = prior["catalog_year"]
    if not os.path.isdir(os.path.join(out_dir, "records")):
        # A capture-only prior read (extract 0) files its account as a preview and never touches the account of
        # an earlier prior read that filed records (COBIx on #3382).
        os.makedirs(dest, exist_ok=True)
        _write(os.path.join(dest, "prior_%s_preview.json" % year), report)
        print("prior-year read (%s), capture only: filed prior_%s_preview.json" % (year, year))
        return 0
    # The address every page of this read sits under: curriQunet's view prefix (Catalog/archive/71/iq/), else the
    # start page's own.
    # A PDF catalog's pages are the file's own (<file>#page=N).
    prefix = (report.get("curriqunet") or {}).get("view_prefix") or (
        prior["start"] if prior.get("format") == "pdf" else cq_base(prior["start"])[1])
    os.makedirs(os.path.join(dest, "records"), exist_ok=True)
    filed, kept = [], []
    for cn in sorted(only):
        path = os.path.join(out_dir, "records", cn + ".json")
        row = None
        if os.path.isfile(path):
            with open(path) as fh:
                row = json.load(fh)
        # This run's own extraction is the prior year's reading, whatever year its source carried (run
        # 43799222099 filed 32745's without one); a record copied from the filing keeps its own run and is refused.
        # This run read it as cost_usd_run counts one (its run, no read_run, no carried_in: a record moved_record or
        # reconcile_filed restamped is not a read), from a page under this read's own catalog (COBIx on #3384).
        fresh = (isinstance(row, dict) and report.get("run") and str(row.get("extracted_run")) == str(report["run"])
                 and not row.get("read_run") and not row.get("carried_in"))
        in_year = isinstance(row, dict) and str(row.get("source_url") or "").startswith(prefix)
        if not (isinstance(row, dict) and isinstance(row.get("record"), dict) and not row.get("error")
                and fresh and in_year):
            why = ((row or {}).get("error") or ("no record" if row is None else
                   "not read by this run" if not fresh else "source not in the %s catalog" % year))
            kept.append({"control_number": cn, "why": "no record read from %s (%s)" % (year, why)})
            continue
        _write(os.path.join(dest, "records", cn + ".json"), dict(row, catalog_year=year))
        filed.append(cn)
    srcs = {}
    for path in glob.glob(os.path.join(out_dir, "sources", "*.json")):
        with open(path) as fh:
            src = json.load(fh)
        if src.get("control_number") in filed:
            srcs[src["control_number"]] = dict(
                {k: src.get(k) for k in ("control_number", "title", "award", "shape", "method", "coverage",
                                         "codes_found", "source")},
                listed=len(src.get("closed_list") or []), text_chars=len(src.get("text") or ""), catalog_year=year,
                # S752, conversion 10: a read whose text reached TEXT_CAP is flagged on its bar (text_truncated).
                text_truncated=len(src.get("text") or "") >= P.TEXT_CAP)
    index_path = os.path.join(dest, "sources.json")
    index = []
    if os.path.isfile(index_path):
        with open(index_path) as fh:
            index = [x for x in json.load(fh) if x.get("control_number") not in srcs]
    index = sorted(index + list(srcs.values()), key=lambda x: str(x.get("control_number")))
    _write(index_path, index)
    _write(os.path.join(dest, "prior_%s.json" % year), dict(report, filed=filed, kept=kept))
    print("prior-year read (%s): filed %d of %d (%s); kept %d as filed" % (
        year, len(filed), len(only), ", ".join(filed) or "none", len(kept)))
    return 0


def read_short(out_dir: str, report: dict) -> str | None:
    """Why a run is no whole read and must not file, or None (f-timed-out-read-still-files-s691, S697):
      * a PDF catalog that gave no page (the download timed out, was refused or never started), while the
        capture named programs: every program then reads as not found, and filing drops each record that does
        not pass (Santa Monica's run 44883500729: read ETIMEDOUT, 46 records dropped);
      * an extraction run (out/records present) whose capture read no program's text at all, the same loss on a
        catalog of pages;
      * an extraction that ended short: a program its account lists as sent that came back with no record and
        is neither a failed call nor one the hard stop or a halt held (not_sent_<shard>.json);
      * an extraction that never finished: an account still marked finished false, or a price that let the
        extraction go (wave_price.json) and no account at all. The wave files under always() after its 345-minute
        timeout kills the extract step, which then never writes its account (S697 second reader on #3641).
    A prior-year read is held to the same tests before file_prior files it."""
    pdf = report.get("pdf")
    if isinstance(pdf, dict) and not pdf.get("pages_total") and (report.get("programs") or 0):
        return "the catalog PDF %s gave no page (%s%s)" % (
            pdf.get("url"), pdf.get("access") or "no answer", ": %s" % str(pdf["error"])[:160] if pdf.get("error") else "")
    if not os.path.isdir(os.path.join(out_dir, "records")):
        return None
    srcs = []
    for path in glob.glob(os.path.join(out_dir, "sources", "*.json")):
        try:
            with open(path) as fh:
                srcs.append(json.load(fh))
        except (OSError, ValueError):
            continue
    if srcs and report.get("with_closed_list") and not any(isinstance(s, dict) and s.get("text") for s in srcs):
        return "the capture read no program's text (%d programs, %d with a course list)" % (
            len(srcs), report.get("with_closed_list"))
    held_back: set[str] = set()
    for path in glob.glob(os.path.join(out_dir, "not_sent_*.json")):
        with open(path) as fh:
            held_back.update(json.load(fh).get("programs") or [])
    acct = extract_accounts(out_dir)
    held_back.update(x["control_number"] for x in acct["failed"])
    sent: list[str] = []
    unfinished: list[int] = []
    accounts = sorted(glob.glob(os.path.join(out_dir, "extract_account_*.json")))
    for path in accounts:
        with open(path) as fh:
            a = json.load(fh)
        sent.extend(a.get("sent") or [])
        if a.get("finished") is False:
            unfinished.append(a.get("shard"))
    if unfinished:
        # The account extract writes before its first call says finished false until its finally writes it again;
        # a wave step the 345-minute timeout killed never gets there (S697 second reader on #3641).
        return "the extraction never finished (shard %s's account is the one written before its first call; %d " \
               "programs were to be sent)" % (",".join(str(x) for x in unfinished), len(sent))
    try:
        with open(os.path.join(out_dir, "wave_price.json")) as fh:
            priced = json.load(fh)
    except (OSError, ValueError):
        priced = {}
    if isinstance(priced, dict) and priced.get("go") is True and not accounts:
        # The price let the extraction go and the extraction left no account: it stopped before its first call,
        # and the records under out/ are what it had copied by then.
        return "the extraction the price let go (%s programs) left no account" % priced.get("would_extract")
    missing = [cn for cn in sent if cn not in held_back
               and not os.path.isfile(os.path.join(out_dir, "records", cn + ".json"))]
    if missing:
        return "the extraction ended short: %d of the %d programs sent came back with no record (first: %s)" % (
            len(missing), len(sent), missing[0])
    return None


def hand_filed_on_disk(path: str) -> bool:
    """Whether the record file at path is a hand-read one (it carries a hand_filed block)."""
    try:
        with open(path) as fh:
            return isinstance(json.load(fh).get("hand_filed"), dict)
    except (OSError, ValueError, AttributeError):
        return False


def file_run(college: str, out_dir: str, run_id: str | None) -> int:
    """Copy the run's records and account into the repository. A run that
    extracted replaces the records, sources and summary together, so the three
    always describe one read; a capture-only run files its account alone, as
    capture_preview.json, beside the read it has not replaced."""
    dest = os.path.join(COLLEGE_DIR, slug_of(college))
    with open(os.path.join(out_dir, "capture.json")) as fh:
        report = json.load(fh)
    report["run"] = run_id
    if report.get("reread"):
        os.makedirs(dest, exist_ok=True)
        _write(os.path.join(dest, "capture_reread.json"), report)
        print("re-read: filed capture_reread.json under %s" % os.path.relpath(dest, os.path.dirname(HERE)))
        return 0
    # The forced numbers the extraction could not bind (decision 14): the filed account names them, and
    # refused_passing keeps only the unforced ones.
    fu: dict[str, dict] = {}
    for path in sorted(glob.glob(os.path.join(out_dir, "kept_unbound_*.json"))):
        with open(path) as fh:
            for e in json.load(fh).get("forced_unbound") or []:
                fu[e["control_number"]] = e
    if fu and isinstance(report.get("would_extract"), dict):
        we = report["would_extract"]
        we["forced_unbound"] = [fu[k] for k in sorted(fu)]
        we["refused_passing"] = [e for e in we.get("refused_passing") or [] if e["control_number"] not in fu]
    # A prior-year read is held to the same test (S697 second reader on #3641): a prior read whose PDF timed out
    # took prior_2025-2026.json from filed ['1'] to [], and prior_year_flags then flagged both of its programs.
    short = read_short(out_dir, report)
    if short and report.get("prior") and not os.path.isdir(os.path.join(out_dir, "records")):
        # A capture-only prior read files only its preview (prior_<year>_preview.json) and touches no record or
        # earlier account, so a PDF that gave no page is its finding, never a loss: the preview files and the step
        # ends green (S703 follow-up; College of the Desert's preview 44711759115, its prior PDF behind robots).
        # A filed preview whose PDF gave pages is a whole read, and an empty one never replaces it (second reader
        # on #3683: City College of San Francisco's 528-page preview of run 44777204746): nothing is filed, and red.
        year = (report.get("prior") or {}).get("catalog_year")
        try:
            with open(os.path.join(dest, "prior_%s_preview.json" % year)) as fh:
                filed_pages = ((json.load(fh) or {}).get("pdf") or {}).get("pages_total")
        except (OSError, ValueError, AttributeError):
            filed_pages = None
        if filed_pages:
            print("::error::%s: the filed prior_%s_preview.json read %s PDF pages, so this empty read files "
                  "nothing and it stays as filed. Run the read again." % (short, year, filed_pages))
            return 1
        print("::warning::%s: filed as the capture-only prior read's preview; no record is touched." % short)
        return file_prior(dest, out_dir, report)
    if short:
        # f-timed-out-read-still-files-s691: Santa Monica's read 44883500729 timed out on its catalog PDF, every
        # program read as not found, and this step filed the run: 46 records left the branch (reverted, 6ba61a4c).
        print("::error::%s: this run is no whole read, so nothing is filed and the records under %s stay as "
              "they are. Run the read again." % (short, os.path.relpath(dest, os.path.dirname(HERE))))
        return 1
    if report.get("prior"):
        return file_prior(dest, out_dir, report)
    if not os.path.isdir(os.path.join(out_dir, "records")):
        os.makedirs(dest, exist_ok=True)
        _write(os.path.join(dest, "capture_preview.json"), report)
        print("capture only: filed capture_preview.json under %s" % os.path.relpath(dest, os.path.dirname(HERE)))
        return 0
    os.makedirs(os.path.join(dest, "records"), exist_ok=True)
    # A hand-read record (kb/_program_requirements_hand_filed.py, S811) stays unless this run files its program
    # again: it is what loaded, and no read of the run replaces it.
    refiled = {os.path.basename(p) for p in glob.glob(os.path.join(out_dir, "records", "*.json"))}
    for old in glob.glob(os.path.join(dest, "records", "*.json")):
        if os.path.basename(old) not in refiled and hand_filed_on_disk(old):
            print("kept hand-filed record %s (this run did not file it)" % os.path.basename(old))
            continue
        os.remove(old)
    preview = os.path.join(dest, "capture_preview.json")
    if os.path.exists(preview):
        os.remove(preview)
    records = []
    for path in sorted(glob.glob(os.path.join(out_dir, "records", "*.json"))):
        with open(path) as fh:
            row = json.load(fh)
        records.append(row)
        _write(os.path.join(dest, "records", os.path.basename(path)), row)
    # Which page each program was read from, and how well it matched. The
    # catalog text itself stays in the run's artifact (the workflow keeps it 90
    # days): a college's worth of page text is megabytes, and a re-read is free.
    # A program the ceiling held back (not_sent_<shard>.json) kept its old record, so its entry stays the
    # one that record was read from, or none: an entry naming the new capture beside the old record
    # would read as unchanged next run, and the program would never be sent again (S644 review).
    # A program a gated catalog refused, whose passing record the extraction kept (kept_unbound_<shard>.json),
    # keeps its entry the same way.
    not_sent: set[str] = set()
    for path in glob.glob(os.path.join(out_dir, "not_sent_*.json")):
        with open(path) as fh:
            not_sent.update(json.load(fh).get("programs") or [])
    # A program whose extraction call failed kept its filed record the same way (S647), so its entry
    # stays the one that record was read from, and the next run sends it again.
    acct = extract_accounts(out_dir)
    not_sent.update(x["control_number"] for x in acct["failed"])
    # A program only= did not name kept its filed record as filed (keep_not_named), so its entry stays too (S697).
    for path in glob.glob(os.path.join(out_dir, "not_named_*.json")):
        with open(path) as fh:
            not_sent.update(json.load(fh).get("programs") or [])
    kept_unbound: set[str] = set()
    for path in glob.glob(os.path.join(out_dir, "kept_unbound_*.json")):
        with open(path) as fh:
            kept_unbound.update(json.load(fh).get("programs") or [])
    # A reconcile's records left as filed keep the entry they were read from (S658, gap b; Santiago Canyon's 18).
    try:
        with open(os.path.join(out_dir, RECONCILE_KEPT)) as fh:
            kept_unbound.update(json.load(fh).get("programs") or [])
    except (OSError, ValueError):
        pass
    prev: dict = {}
    if (not_sent or kept_unbound) and os.path.isfile(os.path.join(dest, "sources.json")):
        with open(os.path.join(dest, "sources.json")) as fh:
            prev = {x["control_number"]: x for x in json.load(fh)}
    index = []
    for path in sorted(glob.glob(os.path.join(out_dir, "sources", "*.json"))):
        with open(path) as fh:
            src = json.load(fh)
        if src.get("control_number") in not_sent:
            if src["control_number"] in prev:
                index.append(prev[src["control_number"]])
            continue
        if src.get("control_number") in kept_unbound and src["control_number"] in prev:
            # A kept record keeps the entry it was read from; with none, the new entry (not_found) stands.
            index.append(prev[src["control_number"]])
            continue
        entry = dict({k: src.get(k) for k in ("control_number", "title", "award", "shape", "method",
                                              "coverage", "codes_found", "source")},
                     listed=len(src.get("closed_list") or []), text_chars=len(src.get("text") or ""),
                     text_truncated=len(src.get("text") or "") >= P.TEXT_CAP)
        if src.get("catalog_lookup"):
            entry["catalog_lookup"] = src["catalog_lookup"]   # a no-closed-list program's answer (S652)
        index.append(entry)
    # A reconcile's kept record with no sources file in this run keeps its earlier entry too (COBIx, #3363).
    have = {e.get("control_number") for e in index}
    try:
        with open(os.path.join(out_dir, RECONCILE_KEPT)) as fh:
            rk = json.load(fh).get("programs") or []
    except (OSError, ValueError):
        rk = []
    if rk and not prev and os.path.isfile(os.path.join(dest, "sources.json")):
        with open(os.path.join(dest, "sources.json")) as fh:
            prev = {x["control_number"]: x for x in json.load(fh)}
    index.extend(prev[cn] for cn in sorted(rk) if cn not in have and cn in prev)
    # A filed program only= did not name, with no source in this capture, keeps its entry too (S697).
    nn: set[str] = set()
    for path in glob.glob(os.path.join(out_dir, "not_named_*.json")):
        with open(path) as fh:
            nn.update(json.load(fh).get("programs") or [])
    have = {e.get("control_number") for e in index}
    index.extend(prev[cn] for cn in sorted(nn) if cn not in have and cn in prev)
    _write(os.path.join(dest, "sources.json"), index)
    _write(os.path.join(dest, "capture.json"), report)
    # The programs whose read failed where the filed record passed, for a person (kept_passing).
    kept = []
    for path in sorted(glob.glob(os.path.join(out_dir, "kept_passing_*.json"))):
        with open(path) as fh:
            kept.extend(json.load(fh))
    if nn:
        # A program only= did not name keeps its filed record as filed, so the earlier filing's kept_passing entry
        # for it still describes that record: it stays, carrying the run that wrote it (S697 second reader on #3641).
        # The run key is always set on a carried entry, None where the earlier file names no run, so the reader's
        # own-run count (_program_reread_keep_better.py) never takes it for this run's (S703 follow-up).
        try:
            with open(os.path.join(dest, "kept_passing.json")) as fh:
                earlier = json.load(fh)
        except (OSError, ValueError):
            earlier = {}
        earlier = earlier if isinstance(earlier, dict) else {}
        mine = {e.get("control_number") for e in kept}
        kept.extend(dict(e, run=e.get("run") or earlier.get("run")) for e in earlier.get("programs") or []
                    if e.get("control_number") in nn and e.get("control_number") not in mine)
        kept.sort(key=lambda x: str(x.get("control_number")))
    if os.path.exists(os.path.join(dest, "kept_passing.json")):
        os.remove(os.path.join(dest, "kept_passing.json"))
    if kept:
        _write(os.path.join(dest, "kept_passing.json"), dict(run=run_id, programs=kept))
    if records or acct["calls"]:
        try:
            with open(os.path.join(dest, "summary.json")) as fh:
                prior_summary = json.load(fh)
        except (OSError, ValueError):
            prior_summary = {}
        summary = dict(summarize(records, report, run_cost_of(out_dir, run_id, acct), acct), run=run_id)
        # The passing records kept where this read reached no page for the program, each with the reason
        # (keep_no_read, S647); named only when there are any, so no other filing's account changes shape.
        no_read = kept_no_read_entries(out_dir)
        if no_read:
            summary["kept_no_read"] = no_read
        # The holds refile-kept made stay with the filing (S648 review of #3202): a new read files over the records,
        # never over the decision to hold one. held_failing_on_main is taken again from the records filed now.
        summary.update(held_summary(dest, prior_summary))
        _write(os.path.join(dest, "summary.json"), summary)
    print("filed %d records and %d sources under %s" % (len(records), len(index), os.path.relpath(dest, os.path.dirname(HERE))))
    return 0


# ── load: the filed records into program_requirement_records ───────────────
# Sam, 2026-10-09 (S353, as proposed): the records load UNCHECKED, and a person's
# Confirm on the Records view is the only way one becomes checked. The load reads
# the records committed under the college's folder, so what loads is what the
# branch shows, and posts them a batch at a time to the one function that may
# write them (chatbox/supabase_program_requirement_records_college_load.sql),
# which inserts and never touches a row already there.
LOAD_RPC = "rpc/program_requirement_records_college_load"
LOAD_FUNCTION = LOAD_RPC.split("/", 1)[1]
LOAD_BATCH = 25           # about 6 KB a record: a batch stays well under a request's limit
RECEIPTS = os.path.join(HERE, "receipts")


def load_rows(college: str, folder: str | None = None) -> tuple[list[dict], list[dict]]:
    """The rows a load posts, and the records it leaves out with the reason. A row
    carries the record as a reader renders it (the pilot's record_read), the three
    machine checks and its own extraction run; it never carries checked, which
    the function writes false."""
    from _program_requirements_load import record_read
    from _program_requirements_score import places_none
    dest = folder or os.path.join(COLLEGE_DIR, slug_of(college))
    with open(os.path.join(dest, "capture.json")) as fh:
        year = json.load(fh).get("catalog_year")
    # Never trust a summary key alone (S648 review): a record read from a tab the rule refuses is skipped by the
    # filing's own account (wrong_tabs over capture.json and the page read's tab_owners.json), and a held program
    # whose record fails is skipped by held_failing_on_main and by the held list, either of which suffices.
    try:
        with open(os.path.join(dest, "summary.json")) as fh:
            summ = json.load(fh)
    except (OSError, ValueError):
        summ = {}
    with open(os.path.join(dest, "capture.json")) as fh:
        cap = json.load(fh)
    owners_path = os.path.join(dest, "tab_owners.json")
    owners = tab_owners_file(owners_path, college) if os.path.isfile(owners_path) else {}
    refused = {e["control_number"]: e for e in wrong_tabs(dest, cap, owners)}
    # The confidence bar and its flags ride in checks (Sam, 2026-11-28; r-no-hard-gates-confidence-bars-sam-2026-11-28):
    # assess() reads the record, its sources.json entry and, for a found page, the capture's page-finder measures.
    import _program_confidence_bar as B
    try:
        with open(os.path.join(dest, "sources.json")) as fh:
            srcs_by_cn = {str(e.get("control_number")): e for e in json.load(fh) if isinstance(e, dict)}
    except (OSError, ValueError):
        srcs_by_cn = {}
    holders = B.url_holders(list(srcs_by_cn.values()))   # S753, finding 1: a page another program was read from
    lookup = {k: v for k, v in ((cap.get("catalog_lookup") or {}).items()) if k in ("self_test", "found_read")}
    failing_held = set(summ.get("held_failing_on_main") or []) | set(
        (held_summary(dest, summ).get("held_failing_on_main") or []))
    rows, skipped = [], []
    for path in sorted(glob.glob(os.path.join(dest, "records", "*.json"))):
        with open(path) as fh:
            rec = json.load(fh)
        key = rec.get("control_number") or os.path.splitext(os.path.basename(path))[0]
        record = rec.get("record") if isinstance(rec.get("record"), dict) else None
        program = (record or {}).get("program")
        total = (program or {}).get("total_units") or {}
        run = str(rec.get("extracted_run") or "")
        why = None
        if rec.get("college") != college:
            why = "a record of %s" % rec.get("college")
        elif key in refused:
            why = "read from a tab the rule refuses (%s: %s)" % (refused[key].get("tab"), refused[key].get("reason"))
        elif key in failing_held:
            # A program refile-kept held from another program's tab whose record stands as main's and fails there
            # (summary.json held_failing_on_main; COBIx on #3202): never loaded until a read of its own passes.
            why = "held from another program's tab; main's record fails (held_failing_on_main)"
        elif rec.get("error"):
            why = "extraction error: %s" % str(rec["error"])[:120]
        elif not isinstance(program, dict) or not isinstance(record.get("blocks"), list):
            why = "no record"
        elif (program.get("measure") or "units") not in ("units", "hours"):
            why = "measure %r" % program.get("measure")
        elif any(v is not None and (isinstance(v, bool) or not isinstance(v, (int, float)))
                 for v in (total.get("min"), total.get("max"))):
            why = "a total that is not a number"
        elif not run.isdigit():
            why = "no extraction run"
        elif places_none(rec.get("score")) and B.refusal(rec, srcs_by_cn.get(str(key)), holders):
            # Conversion 8 (S752): only where the page does not name the program's title and award; one that does is
            # loaded with its bar (places_none_of_list, course_list_match 10).
            why = "places none of its listed courses (another program's page)"
        if why:
            skipped.append({"control_number": key, "why": why})
            continue
        score = rec.get("score") or {}
        src = srcs_by_cn.get(str(key))
        bar = B.assess(rec, src, lookup if (src or {}).get("method") == NCL_FOUND_METHOD else None, holders=holders,
                       college=slug_of(college))
        rows.append({
            "college": college, "control_number": key,
            # A record carried from an earlier capture keeps that capture's year (carry_refused).
            "program_title": rec.get("title"), "award": rec.get("award"), "catalog_year": rec.get("catalog_year") or year,
            "source_url": rec.get("source_url"), "measure": program.get("measure") or "units",
            "total_min": total.get("min"), "total_max": total.get("max"),
            "record": record_read(record),
            # The scorer's counts ride with the three checks, so the Records view can say
            # "N of M placed" before a display build reaches the college (S354).
            "checks": {"coverage": (score.get("coverage") or {}).get("pass"),
                       "invented": (score.get("invented") or {}).get("pass"),
                       "arithmetic": (score.get("arithmetic") or {}).get("status"),
                       "placed": (score.get("coverage") or {}).get("placed"),
                       "listed": (score.get("coverage") or {}).get("listed"),
                       # A named gap and its scores (kb/_program_named_gaps.py; Sam, 2026-11-17: collect with gaps
                       # noted and confidence scores) ride in checks, and only where the filed score carries them.
                       # A passing record may carry scores and their notes with no gap (S681: units rule A5's rows).
                       **({"gaps": [g.get("gap") if isinstance(g, dict) else g for g in score["gaps"]]}
                          if score.get("gaps") else {}),
                       **({"confidence": score.get("confidence")} if score.get("gaps") or score.get("confidence")
                          else {}),
                       **({"confidence_notes": score["confidence_notes"]} if score.get("confidence_notes") else {}),
                       # A hand-read record (kb/_program_requirements_hand_filed.py, S811): its batch, the reader's
                       # 0-100 confidence and whether the display shows it, so one filter finds the batch.
                       **({"hand_filed": {k: rec["hand_filed"].get(k) for k in ("batch", "confidence", "public")}}
                          if isinstance(rec.get("hand_filed"), dict) else {}),
                       # Program outcomes added from a handed-over catalog (kb/_taft_plo_handover_s819.py, S819): the
                       # batch, its bare flag, the 0-100 confidence and which rule attached the block, so one filter
                       # on checks->'plo_handover'->>'batch' finds the batch after any later load or reread.
                       **({"plo_handover": {k: rec["plo_handover"].get(k)
                                            for k in ("batch", "flag", "confidence", "application")}}
                          if isinstance(rec.get("plo_handover"), dict) else {}),
                       # One 0-100 bar and its public flags (kb/_program_confidence_bar.py names both fields).
                       **B.checks_fields(bar)},
            "extracted_run": run})
    return rows, skipped


def before_plo_handover(college: str, row: dict) -> dict:
    """A load row as it stood before a hand-over added program outcomes to its record (S819): checks less
    plo_handover, and the outcomes the record file says it held before (plo_handover.before). A receipt written
    before the hand-over compares against this, the way one written before the bar uses without_bar. A row with no
    hand-over comes back as it is."""
    if "plo_handover" not in (row.get("checks") or {}):
        return row
    path = os.path.join(COLLEGE_DIR, slug_of(college), "records", "%s.json" % row["control_number"])
    with open(path, encoding="utf-8") as fh:
        before = (json.load(fh)["plo_handover"].get("before") or {}).get("outcomes") or []
    out = json.loads(json.dumps(row))
    out["checks"].pop("plo_handover")
    out["record"]["program"]["outcomes"] = before
    return out


def receipt_path(college: str, run_id: str) -> str:
    return os.path.join(RECEIPTS, "program_requirement_records_college_%s_%s.json" % (slug_of(college), run_id))


def load_receipt(college: str, run_id: str, rows: list[dict], skipped: list[dict],
                 results: list[dict], error: str | None = None) -> dict:
    """What the load wrote, and how to take it back: the inserted keys, still
    unchecked, are the whole of it (Rule 10 a2)."""
    inserted = [k for r in results for k in (r.get("inserted_keys") or [])]
    kept = [k for r in results for k in (r.get("kept_keys") or [])]
    keys = ", ".join("'%s'" % k for k in inserted)
    return {
        "college": college, "load_run": run_id, "function": LOAD_FUNCTION,
        "at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "records": len(rows) + len(skipped), "posted": len(rows), "batches": len(results),
        "inserted": len(inserted), "kept": len(kept), "skipped": skipped, "error": error,
        "extracted_runs": sorted({r["extracted_run"] for r in rows}),
        "machine_pass": sum(1 for r in rows if r["checks"]["coverage"] is True and r["checks"]["invented"] is True
                            and r["checks"]["arithmetic"] in ("equal", "unstated")),
        "inserted_keys": inserted, "kept_keys": kept,
        "rollback": ("delete from public.program_requirement_records where college = '%s' and checked = false "
                     "and control_number in (%s);" % (college.replace("'", "''"), keys)) if inserted else None,
    }


REREAD_RPC = "rpc/program_requirement_records_college_reread"
REREAD_FUNCTION = REREAD_RPC.split("/", 1)[1]


def reread_receipt_path(college: str, run_id: str) -> str:
    return os.path.join(RECEIPTS, "program_requirement_records_college_reread_%s_%s.json"
                        % (slug_of(college), run_id))


def reread_receipt(college: str, run_id: str, newest: str | None, rows: list[dict], skipped: list[dict],
                   results: list[dict], error: str | None = None) -> dict:
    """What the re-read replaced, and how to take it back: each replaced row's
    before-values, restored where the row still holds the re-read's run and is
    still unchecked or was checked by a confirm this run carried over (Sheet 82
    card 1), whose verdict rows the rollback deletes (Rule 10 a2)."""
    pick = lambda k: [x for r in results for x in (r.get(k) or [])]
    before = pick("before")
    carried = pick("carried_keys")
    q = lambda v: "'%s'" % str(v).replace("'", "''")
    held_by = ("(r.checked = false or r.control_number in (%s))" % ", ".join(q(k) for k in carried)
               if carried else "r.checked = false")
    return {
        "college": college, "reread_run": run_id, "function": REREAD_FUNCTION, "extracted_run": newest,
        "at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "posted": len(rows), "batches": len(results), "skipped": skipped, "error": error,
        "replaced": len(pick("replaced_keys")), "absent": len(pick("absent_keys")),
        "held": len(pick("held_keys")), "kept": len(pick("kept_keys")), "carried": len(carried),
        "replaced_keys": pick("replaced_keys"), "absent_keys": pick("absent_keys"),
        "held_keys": pick("held_keys"), "kept_keys": pick("kept_keys"), "carried_keys": carried,
        "machine_pass": sum(1 for r in rows if r["checks"]["coverage"] is True and r["checks"]["invented"] is True
                            and r["checks"]["arithmetic"] in ("equal", "unstated")),
        "rollback": ("update public.program_requirement_records r set program_title = b.program_title, "
                     "award = b.award, catalog_year = b.catalog_year, source_url = b.source_url, "
                     "measure = b.measure, total_min = b.total_min, total_max = b.total_max, record = b.record, "
                     "checks = b.checks, extracted_run = b.extracted_run, checked = false, checked_by = null, "
                     "checked_at = null from jsonb_to_recordset(<before>) as "
                     "b(control_number text, program_title text, award text, catalog_year text, source_url text, "
                     "measure text, total_min numeric, total_max numeric, record jsonb, checks jsonb, "
                     "extracted_run bigint) where r.college = %s and r.control_number = b.control_number "
                     "and %s and r.extracted_run = %s;  -- <before> is this receipt's before, "
                     "as a jsonb literal" % (q(college), held_by, newest)
                     + ("\ndelete from public.program_record_verdicts where college = %s and control_number in (%s) "
                        "and verdict = 'confirm' and note like 'Carried over from verdict %% re-read run %s %%';"
                        % (q(college), ", ".join(q(k) for k in carried), run_id) if carried else "")) if before else None,
        "before": before,
    }


def reread(college: str, run_id: str | None, batch: int = LOAD_BATCH, post=None,
           extracted_run: str | None = None) -> int:
    """Post the records the newest extraction run filed to the re-read function.
    A record kept from an earlier run is not posted: its row already holds it.
    extracted_run names an earlier run to post instead (San Joaquin Delta, S422: two
    reconcile runs in a row, and the second left the first's 34 records stamped with
    the first run); the function's guards still decide each row."""
    key = os.environ.get("SUPABASE_SERVICE_KEY")
    if not key and post is None:
        print("SUPABASE_SERVICE_KEY is not set; the re-read function takes only the service role.")
        return 2
    if not (run_id and str(run_id).isdigit()):
        print("a numeric run id is required (--run, or GITHUB_RUN_ID)")
        return 2
    post = post or (lambda body: _rpc(REREAD_RPC, body, key))
    rows, skipped = load_rows(college)
    if extracted_run and not str(extracted_run).isdigit():
        print("extracted_run must be a numeric run id")
        return 2
    newest = str(extracted_run) if extracted_run else max((r["extracted_run"] for r in rows), key=int, default=None)
    rows = [r for r in rows if str(r["extracted_run"]) == str(newest)]
    results, error = [], None
    for i in range(0, len(rows), max(1, batch)):
        try:
            results.append(post({"p_college": college, "p_run": str(run_id), "p_rows": rows[i:i + batch]}))
        except Exception as exc:   # the receipt still files what was replaced before it
            error = "batch %d: %s" % (i // batch + 1, str(exc).splitlines()[0][:300])
            break
    receipt = reread_receipt(college, str(run_id), newest, rows, skipped, results, error)
    os.makedirs(RECEIPTS, exist_ok=True)
    _write(reread_receipt_path(college, str(run_id)), receipt)
    print("re-read of %s (extraction run %s): %d posted, %d replaced, %d absent, %d held, %d kept, %d confirms carried%s"
          % (college, newest, len(rows), receipt["replaced"], receipt["absent"], receipt["held"],
             receipt["kept"], receipt["carried"], "; STOPPED at " + error if error else ""))
    return 1 if error else 0


def _rpc(path: str, body: dict, key: str) -> dict:
    import urllib.request
    req = urllib.request.Request(
        P.SUPABASE_URL + "/rest/v1/" + path, data=json.dumps(body).encode(),
        headers={"apikey": key, "Authorization": "Bearer " + key, "Content-Type": "application/json"},
        method="POST")
    with urllib.request.urlopen(req, timeout=120) as resp:
        return json.loads(resp.read().decode() or "{}")


def only_keys(only: str | None) -> list[str]:
    """The control numbers only= names, in the order given, each once."""
    return list(dict.fromkeys(k for k in (x.strip() for x in (only or "").split(",")) if k))


def load(college: str, run_id: str | None, batch: int = LOAD_BATCH, post=None, only: str | None = None) -> int:
    """only (S776n, 2026-12-06): post the named control numbers alone. A college-wide load posts every committed
    record with no live row, whatever the state's status, and Sam's yes of 2026-12-02 covers Active programs; so a
    load of filed records names its keys. A name the load cannot post (no record file, or a record load_rows
    leaves out) refuses the whole load before any row is posted, with the reason; the receipt names the keys only=
    kept back, so nothing drops in silence."""
    key = os.environ.get("SUPABASE_SERVICE_KEY")
    if not key and post is None:
        print("SUPABASE_SERVICE_KEY is not set; the load function takes only the service role.")
        return 2
    if not (run_id and str(run_id).isdigit()):
        print("a numeric run id is required (--run, or GITHUB_RUN_ID)")
        return 2
    post = post or (lambda body: _rpc(LOAD_RPC, body, key))
    rows, skipped = load_rows(college)
    names, not_posted = only_keys(only), []
    if names:
        have = {str(r["control_number"]) for r in rows}
        why = {str(e.get("control_number")): e.get("why") for e in skipped}
        missing = [k for k in names if k not in have]
        if missing:
            for k in missing:
                print("only names %s, which this load cannot post: %s"
                      % (k, ("load_rows leaves it out (%s)" % why[k]) if k in why else "no committed record"))
            print("load of %s refused: nothing posted" % college)
            return 2
        not_posted = sorted(have - set(names))
        rows = [r for r in rows if str(r["control_number"]) in set(names)]
    results, error = [], None
    for i in range(0, len(rows), max(1, batch)):
        try:
            results.append(post({"p_college": college, "p_run": str(run_id), "p_rows": rows[i:i + batch]}))
        except Exception as exc:   # the receipt still files what loaded before it
            error = "batch %d: %s" % (i // batch + 1, str(exc).splitlines()[0][:300])
            break
    receipt = load_receipt(college, str(run_id), rows, skipped, results, error)
    if names:
        # records stays every committed record the load read: posted + kept back by only= + skipped.
        receipt["only"], receipt["not_posted_by_only"] = names, not_posted
        receipt["records"] += len(not_posted)
    os.makedirs(RECEIPTS, exist_ok=True)
    _write(receipt_path(college, str(run_id)), receipt)
    print("load of %s: %d posted, %d inserted, %d kept, %d skipped%s%s"
          % (college, len(rows), receipt["inserted"], receipt["kept"], len(skipped),
             "; %d kept back by only=" % len(not_posted) if names else "",
             "; STOPPED at " + error if error else ""))
    return 1 if error else 0


def _write(path: str, obj) -> None:
    with open(path, "w") as fh:
        json.dump(obj, fh, ensure_ascii=False, indent=1)
        fh.write("\n")


def site_challenge(report: dict, got: dict | None, reader) -> bool:
    """Record a bot check a catalog's own pages served (S683, the unblocker step on #3510) and say the read
    stops. Sam, 2026-11-18: a college's HTML catalog is read by the ordinary browser read, and never past a WAF
    or a bot check; the capture is filed as it is, refused where it stopped, and never extracted."""
    if not got or got.get("access") != "challenge":
        return False
    report["site_challenge"] = {"stopped_at": got.get("url"), "status": got.get("status"), "waf": got.get("waf"),
                                "title": (got.get("title") or "")[:120], "after_loads": getattr(reader, "loads", None)}
    print("::warning::%s answered a bot check (HTTP %s%s); the read stops here and is never extracted"
          % (got.get("url"), got.get("status"), ", " + got["waf"] if got.get("waf") else ""), flush=True)
    return True


def reread_capture(out_dir: str) -> bool:
    """Whether the run's capture is partial: a route=challenged re-read (partial by design), a
    route=slow read a challenge cut short, or a site read a bot check stopped (S683)."""
    try:
        with open(os.path.join(out_dir, "capture.json")) as fh:
            rep = json.load(fh)
    except (OSError, ValueError):
        return False
    return bool(rep.get("reread") or ((rep.get("coursedog") or {}).get("slow") or {}).get("stopped_at")
                or (rep.get("site_challenge") or {}).get("stopped_at"))


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("step", choices=["pin", "capture", "stage", "extract", "reconcile", "file", "check-extract",
                                     "load", "reread", "refile-kept"])
    ap.add_argument("--college", default="Cerritos College")
    ap.add_argument("--out", default="out")
    ap.add_argument("--shard", type=int, default=0)
    ap.add_argument("--shards", type=int, default=1)
    ap.add_argument("--workers", type=int, default=6, help="extraction calls at once")
    ap.add_argument("--fresh", action="store_true", help="extract every program, keeping no filed record")
    ap.add_argument("--limit", type=int, default=0, help="the first N programs only (a trial)")
    ap.add_argument("--force", default="", help="control numbers to extract again though their page is "
                                                "unchanged, comma-separated; 'incomplete' names every filed "
                                                "record whose arithmetic is incomplete")
    ap.add_argument("--only", default="", help="extract: the control numbers to send, comma-separated; every "
                                               "other program keeps its filed record as filed (S697). load: post "
                                               "these control numbers alone (S776n)")
    ap.add_argument("--run", default=os.environ.get("GITHUB_RUN_ID"))
    ap.add_argument("--ceiling-usd", default=os.environ.get("EXTRACT_CEILING_USD", ""),
                    help="extract only: stop sending programs once the run's actual cost reaches this (the wave "
                         "sets its limit; empty, the default, is no ceiling)")
    ap.add_argument("--from", dest="from_dir", default="", help="stage: an earlier run's artifact, unpacked; "
                                                                "refile-kept: an earlier filing's college folder")
    ap.add_argument("--status-file", default="", help="refile-kept: a coci_college_programs export with each "
                                                      "program's status (the gap census's --from shape)")
    ap.add_argument("--main", dest="main_dir", default="", help="refile-kept: main's filing of the college (`git "
                                                             "archive origin/main <folder>`); a hold restores main's "
                                                             "record (default: --from)")
    ap.add_argument("--tab-owners", default="", help="refile-kept: a page read's account of the control numbers "
                                                     "Coursedog tabs' own program data named (tab_owners_file)")
    ap.add_argument("--sources-run", default="", help="stage only: the run whose artifact --from holds")
    ap.add_argument("--extracted-run", default="", help="reread only: post this extraction run's records, not the newest's")
    args = ap.parse_args(argv)
    if args.step == "pin":
        return pin(args.college, args.run)
    if args.step == "capture":
        return capture(args.college, args.out, args.limit)
    if args.step == "stage":
        if not str(args.sources_run).isdigit():
            print("::error::stage needs --sources-run, a numeric run id")
            return 2
        return stage_sources(args.college, args.from_dir, args.out, args.sources_run)
    if args.step == "check-extract":
        return check_extract(args.out)
    if args.step == "refile-kept":
        if not os.path.isdir(os.path.join(args.from_dir or "", "records")):
            print("::error::refile-kept needs --from, an earlier filing's college folder holding records/")
            return 2
        return refile_kept(args.college, args.from_dir, statuses=status_export(args.status_file or None, args.college),
                           owners=tab_owners_file(args.tab_owners or None, args.college),
                           main_dir=args.main_dir or None)
    if args.step == "load":
        return load(args.college, args.run, only=args.only)
    if args.step == "reread":
        return reread(args.college, args.run, extracted_run=args.extracted_run or None)
    if args.step == "reconcile":
        if reread_capture(args.out):
            print("::warning::a partial capture (route=challenged, a route=slow read a challenge stopped, or a site "
                  "read a bot check stopped) is "
                  "filed as it is and never reconciled")
            return 0
        return reconcile_filed(args.college, args.out, args.run, os.path.join(COLLEGE_DIR, slug_of(args.college)))
    if args.step == "extract":
        if reread_capture(args.out):
            # Filed as a capture alone (file_run), so the account of where it stopped is kept; nothing is paid.
            print("::warning::a partial capture (route=challenged, a route=slow read a challenge stopped, or a site "
                  "read a bot check stopped) is "
                  "filed as it is and never extracted")
            return 0
        keep = None if args.fresh else os.path.join(COLLEGE_DIR, slug_of(args.college))
        force = forced(keep, args.force) if keep and args.force else None
        only = only_named(args.only)
        if only and force and force - only:
            print("::error::force= names %s, which only= does not; name each forced program in only= too"
                  % ",".join(sorted(force - only)))
            return 2
        ceiling = float(args.ceiling_usd) if str(args.ceiling_usd or "").strip() else None
        return extract(args.out, args.shard, args.shards, args.run, args.workers, keep, force, ceiling,
                       only=only or None)
    return file_run(args.college, args.out, args.run)


if __name__ == "__main__":
    sys.exit(main())
