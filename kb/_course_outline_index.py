#!/usr/bin/env python3
"""Course outline index: from a course code to its public course outline, host by host.

Sam, Open Asks Sheet 70 card 3 (2026-10-12 20:42Z): "Every course in the loaded
records": the harvest reads each course's SLOs exactly as printed and keeps them
by college and course. Then, in chat to S373 (~21:40Z): "start the Riverside
course index". Riverside City, Moreno Valley and Norco share one curriQunet host
(rccd.curriqunet.com), whose dashboard lists a public outline report per course
(course outline census probe run 38302465625: Report/Course/GetReport/<id>?
reportId=97, each printing Student Learning Outcomes).

Step 1, --discover URL: how the host lists its courses. It opens the page with the
census's polite Reader (robots first, a delay before every load, the user agent
that names the CPL Initiative) and records the page's report links with the text
of the row each sits in, the table headers, the controls that page or filter the
list, the forms, the JSON calls the page makes while loading (and after one scroll
to the bottom), and the head of one outline report, so the index step can be
written against what the host serves. Pages only; no model call, no table write.
Output: kb/course_outline_index/discover_<run>.json.

The course codes to index come from the program records loaded for the host's
colleges (kb/program_requirements_college/<slug>/records/), one code per course
(norm_code: "ACC 1A" and "ACC-1A" are one course).

Step 2, --index URL (curriQunet): discovery run 38312406074 showed the dashboard is a
public search backed by JSON. The page posts /Search/NewSearch (25 rows a page; RCCD
reports TotalRows 14,292, every proposal in every status), and each row names its
CourseId, SubjectCode, CourseNumber, Title, StatusTitle, ProposalTypeTitle and
MetaReports; a course's outline is /Report/Course/GetReport/<CourseId>?reportId=<id>
("Course Outline", 97 at RCCD), an integrated outline naming the colleges that offer
it. A Cloudflare check runs on the page, so the index loads the dashboard, captures
the page's own NewSearch request, and replays it from inside the page with a larger
page size, the census's delay between pages, robots read first. It keeps Active rows
that are not a distance education addendum (ACC-1ADE), keyed by norm_code, and
measures how many of the loaded records' courses have an active outline report.
A list can hold two colleges' outlines: each row keeps the college its list names
(list_college, kb/outline_colleges.py), and each college's count is of its own rows.
Output: kb/course_outline_index/index_<run>.json.

The report's address form is the host's own. Discovery run 38347883491 found SDCCD's
dashboard posts the same NewSearch (2,750 Active rows) but links each outline as
DynamicReports/AllFieldsReportByEntity/<CourseId>?entityType=Course&reportId=493
("Course Outline Report"), where RCCD links Report/Course/GetReport/<CourseId>?
reportId=97. The index reads the page's own outline links after the load and takes
the form of one whose path holds a CourseId the search returned, with the course and
report ids as slots (report_form); with no such link it takes the form the host's newest filed
index learned that way (form_on_file), and only then RCCD's form.

Step 2b, --pdf-list URL (S777, Sam's go of 2026-12-07 4:54 AM PT, "go at citrus and gavilan"): a host whose outlines
are PDFs linked from one public page. Gavilan College's index (committee/curriculum/course_outline_1.php) links 1,160
outlines at docs/cor/<SUBJ>/<SUBJ>_<NUM>.pdf across 78 subject folders (college page read 47830799676). The index takes
only the links the page prints (a guessed path can 404: WELD_101), each code read from the file name, and files them
under the host folder the PDF reader reads (PDF_LIST_HOSTS).

Usage (runner): python3 kb/_course_outline_index.py --discover https://rccd.curriqunet.com/
                python3 kb/_course_outline_index.py --index https://rccd.curriqunet.com/
                python3 kb/_course_outline_index.py --pdf-list https://www.gavilan.edu/committee/curriculum/course_outline_1.php --slugs gavilan
                python3 kb/_course_outline_index.py --pdf-list https://www.cuyamaca.edu/committees/curriculum/outlines/index.php --slugs cuyamaca
"""
from __future__ import annotations

import argparse
import glob
import importlib.util
import json
import os
import re
import sys
import urllib.parse
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(HERE, "course_outline_index")

_spec = importlib.util.spec_from_file_location(
    "public_outline_reports", os.path.join(HERE, "public_outline_reports.py"))
public_reports = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(public_reports)

_spec = importlib.util.spec_from_file_location(
    "program_source_census", os.path.join(HERE, "_program_source_census.py"))
census = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(census)
# El Camino College's lists of outlines (S880): their own code reader.
_spec = importlib.util.spec_from_file_location(
    "course_outcomes_elcamino", os.path.join(HERE, "_course_outcomes_elcamino.py"))
elcamino = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(elcamino)
# The one course key, and a college's Active courses as its own list spells them.
_spec = importlib.util.spec_from_file_location("outline_colleges", os.path.join(HERE, "outline_colleges.py"))
outline_colleges = importlib.util.module_from_spec(_spec)  # whose outline each row of a shared list is (S881)
_spec.loader.exec_module(outline_colleges)
states = outline_colleges.states()

# A course code as catalogs and outline lists print it: a one-word subject of
# letters (& and / allowed), then a number with an optional letter
# before it (RCCD's KIN-A11) and an optional suffix (COS-60A1). Santa Barbara City's noncredit numbers lead with NC
# ("ESLN NC000"): without the NC the key read "NC 000" and 266 keys held up to 19 different courses (index
# 48523088692, S788n). Across every college's loaded records the NC lead changes Santa Barbara City's codes alone.
# A decimal number is its own course (S853): Victor Valley's AUTO 79, 79.1, 79.2 and 79.3 are four courses, and
# without the decimal all four read "AUTO 79", so index 49990609488 held 12 codes with two or more courses under
# them and read 50213577983 left them unread. Thirteen colleges' loaded records print such numbers (2,355 codes:
# Santa Rosa's ADED 731.1, Skyline's ART 351.1, Cerritos' AED 22.06, Lassen's FS 98.2 beside FS 98.20). One or two
# digits follow the point, kept as printed. CODE_FOLDED is the pattern as it was, for an index filed before this one:
# its keys were built folded, so a read of it keys the records the same way (index_decimals).
CODE = re.compile(r"\b([A-Z][A-Z&/]{1,6})[ \-]?((?:NC|[A-Z])?\d{1,4}(?:\.\d{1,2}(?!\d))?(?:[A-Z]{1,3}\d{0,2})?)\b")
CODE_FOLDED = re.compile(r"\b([A-Z][A-Z&/]{1,6})[ \-]?((?:NC|[A-Z])?\d{1,4}(?:[A-Z]{1,3}\d{0,2})?)\b")
# The mark an index file carries once its keys keep a decimal number ("decimal_codes": true).
DECIMAL_MARK = "decimal_codes"

# The page's report links, each with the text of the row that holds it.
ROWS_JS = """() => {
  const links = Array.from(document.querySelectorAll('a[href]'))
    .filter(a => /Report|DynamicReports|Outline/i.test(a.href + ' ' + (a.innerText || '')));
  const rowOf = a => a.closest('tr') || a.closest('li') || a.closest('[class*=row]')
                     || (a.parentElement && a.parentElement.parentElement) || a.parentElement;
  return {count: links.length,
          rows: links.slice(0, 40).map(a => ({href: a.href, text: (a.innerText || '').trim(),
                    row: ((rowOf(a) || {}).innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 300)}))};
}"""
STRUCTURE_JS = """() => {
  const txt = el => (el.innerText || el.value || el.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim();
  return {
    headers: Array.from(document.querySelectorAll('th')).slice(0, 30).map(txt),
    tables: Array.from(document.querySelectorAll('table')).map(t => ({rows: t.rows.length,
             id: t.id, cls: t.className})).slice(0, 10),
    controls: Array.from(document.querySelectorAll('a, button, li, span'))
      .filter(e => /^(next|previous|prev|more|load more|show more|\\d{1,3}|»|›|first|last)$/i.test(txt(e))
                   || /pag(e|ination)|length|show \\d+ entries/i.test((e.className || '') + ' ' + txt(e)))
      .slice(0, 30).map(e => ({tag: e.tagName, text: txt(e).slice(0, 60), cls: String(e.className).slice(0, 80),
                               href: e.href || null})),
    inputs: Array.from(document.querySelectorAll('input, select, textarea')).slice(0, 30)
      .map(e => ({tag: e.tagName, type: e.type || null, name: e.name || null, id: e.id || null,
                  placeholder: e.placeholder || null,
                  options: e.tagName === 'SELECT' ? Array.from(e.options).slice(0, 15).map(o => o.text) : null})),
    forms: Array.from(document.querySelectorAll('form')).slice(0, 10)
      .map(f => ({action: f.action, method: f.method, id: f.id})),
    scripts: Array.from(document.querySelectorAll('script[src]')).map(s => s.src).slice(0, 30),
  };
}"""


# A subject of two letter runs (S866n, 2026-12-23; hunt-courses-ccsf-outline-codes-lost-first-letter-s866n). CODE's
# subject is one run of letters, so City College of San Francisco's F SC 106 keyed as SC 106 and P SC 11L as SC 11L
# (index 44696736058; 28 Active-program courses were live under the cut code), and a subject whose last part is one
# letter returned nothing (O H 50, TH A 30, R E 181), so the index never held those courses. The rule is the
# college's, never statewide: the Los Angeles district's ADM JUS 1 and Santa Monica's COM ST 11 already join under
# their own readers, and their filed indexes keep their keys. For a listed college the subjects are the ones its own
# loaded records print (two_part_subjects); an index built with them carries TWO_PART_MARK, the list itself, and a
# read keys the records with the list its index carries (index_subjects), so a filed index asks what it asked before.
# San Joaquin Delta (S881): CUL ART 11, Restaurant and Menu Planning, keyed as ART 11, and ART 9 held both a culinary and
# an art course (index 53003062910); its E M and H S courses were never keyed. Its records print A-IND 77A, so a hyphen
# may stand between the two runs; the key keeps a space there, and a list that prints A IND joins a record's A-IND.
TWO_PART_MARK = "two_part_subjects"
TWO_PART_COLLEGES = {"city_of_san_francisco", "san_joaquin_delta"}
# A separator stands between the subject and the number, so a common-numbered ARTH C1100 stays ARTH C1100.
TWO_PART_RAW = re.compile(r"^\s*([A-Z&/]{1,4})[\s\-]+([A-Z&/]{1,4})[ \-]+(?=(?:NC|[A-Z])?\d)")
_NUMBER = r"((?:NC|[A-Z])?\d{1,4}%s(?:[A-Z]{1,3}\d{0,2})?)\b"
_TWO_PART_RE: dict = {}


def _two_part_re(subjects: tuple, decimals: bool):
    key = (subjects, decimals)
    if key not in _TWO_PART_RE:
        alts = "|".join(r"[\s\-]+".join(re.escape(w) for w in s.split()) for s in sorted(subjects, key=len, reverse=True))
        _TWO_PART_RE[key] = re.compile(r"\b(%s)[ \-]+" % alts + _NUMBER % (r"(?:\.\d{1,2}(?!\d))?" if decimals else ""))
    return _TWO_PART_RE[key]


def _code_match(up: str, decimals: bool = True, subjects=()) -> tuple[str, int] | None:
    """(the code, where it ends in the text) for the first course code an upper-case text prints. A listed two-part
    subject wins where it starts at or before the one-run match, so 'F SC 106' reads F SC 106 and never SC 106."""
    m = (CODE if decimals else CODE_FOLDED).search(up)
    if subjects:
        t = _two_part_re(tuple(subjects), decimals).search(up)
        if t and (not m or t.start() <= m.start()):
            return "%s %s" % (" ".join(re.split(r"[\s\-]+", t.group(1))), t.group(2)), t.end()
    return ("%s %s" % (m.group(1).strip(), m.group(2)), m.end()) if m else None


def norm_code(text: str, decimals: bool = True, subjects=()) -> str | None:
    """One spelling per course: 'ACC-1A', 'ACC 1A' and 'acc 1a' read 'ACC 1A'; 'AUTO 79.1' keeps its decimal.
    decimals=False reads it as an index filed before S853 does ('AUTO 79'). subjects: the two-part subjects of a
    TWO_PART_COLLEGES college ('F SC 106' reads 'F SC 106'); empty reads as before."""
    m = _code_match((text or "").upper(), decimals, subjects)
    return m[0] if m else None


def undotted(text: str) -> str:
    """The text with the dots of a subject printed before its number gone: 'P.E. 102' reads 'PE 102', as a link does
    (LINK_SUBJECT_DOTS). San Mateo's records print 46 courses so, and norm_code read none of them (S881)."""
    return LINK_SUBJECT_DOTS.sub(lambda m: m.group(1).replace(".", ""), text or "", count=1)


def _record_raw_codes(slug: str):
    """Each course code a college's loaded program records print, as printed."""
    for path in glob.glob(os.path.join(HERE, "program_requirements_college", slug, "records", "*.json")):
        text = json.dumps((json.load(open(path)) or {}).get("record") or {})
        yield from re.findall(r'"(?:code|course_code|course)"\s*:\s*"([^"]+)"', text)


def two_part_subjects(slugs: list[str]) -> list[str]:
    """The two-part subjects the loaded records of the TWO_PART_COLLEGES among slugs print before a course number
    ('F SC' from 'F SC 106'), sorted. Empty for any other college, so its keys do not change."""
    out = set()
    for slug in slugs:
        if slug in TWO_PART_COLLEGES:
            for raw in _record_raw_codes(slug):
                m = TWO_PART_RAW.match(raw.upper())
                if m:
                    out.add("%s %s" % (m.group(1), m.group(2)))
    return sorted(out)


def index_subjects(index_file: dict) -> tuple:
    """The two-part subjects an index file's keys were built with (TWO_PART_MARK); none for a file without the mark."""
    return tuple((index_file or {}).get(TWO_PART_MARK) or ())


def index_decimals(index_file: dict) -> bool:
    """Whether an index file's keys keep a decimal course number: it carries DECIMAL_MARK. A file without the mark
    was built folded, and its reads key the records folded too, so nothing a filed index asks for changes."""
    return bool((index_file or {}).get(DECIMAL_MARK))


def record_codes(slugs: list[str], decimals: bool = True, subjects=()) -> dict[str, list[str]]:
    """Every course the loaded program records name, per college slug, normalized (decimals, subjects: see
    norm_code)."""
    out = {}
    for slug in slugs:
        codes = set()
        for path in glob.glob(os.path.join(HERE, "program_requirements_college", slug, "records", "*.json")):
            text = json.dumps((json.load(open(path)) or {}).get("record") or {})
            for raw in re.findall(r'"(?:code|course_code|course)"\s*:\s*"([^"]+)"', text):
                c = norm_code(undotted(raw), decimals, subjects)
                if c:
                    codes.add(c)
        out[slug] = sorted(codes)
    return out


def code_suffix(raw: str, decimals: bool = True, subjects=()) -> str:
    """What a record's code prints past the subject and number norm_code keeps: HOND 045-1 keeps HOND 045 and leaves
    "1". Letters and digits only, so 'ACC-1A' and 'ACC 1A' leave the same (nothing)."""
    up = (raw or "").upper()
    m = _code_match(up, decimals, subjects)
    return re.sub(r"[^A-Z0-9]", "", up[m[1]:]) if m else ""


def record_code_suffixes(slugs: list[str], decimals: bool = True, subjects=()) -> dict[str, set[str]]:
    """Each normalized code the loaded program records name, with the suffixes its printed spellings carry past it
    (code_suffix). Two suffixes under one code are two printed codes that norm_code folds into one (Rio Hondo's HOND
    045 and HOND 045-1, S691's second reader)."""
    out: dict[str, set[str]] = {}
    for slug in slugs:
        for path in glob.glob(os.path.join(HERE, "program_requirements_college", slug, "records", "*.json")):
            text = json.dumps((json.load(open(path)) or {}).get("record") or {})
            for raw in re.findall(r'"(?:code|course_code|course)"\s*:\s*"([^"]+)"', text):
                c = norm_code(undotted(raw), decimals, subjects)
                if c:
                    out.setdefault(c, set()).add(code_suffix(undotted(raw), decimals, subjects))
    return out


# Every link on the page, for outline_links (S783): ROWS_JS keeps 40 report-like rows, which shows a CourseLeaf
# index's shape but not its list (Citrus College's course-outlines page links 1,407).
LINKS_JS = """() => Array.from(document.querySelectorAll('a[href]'))
  .map(a => ({href: a.href, text: (a.innerText || '').trim()}))"""


def outline_links(links: list[dict], url: str) -> list[dict]:
    """The page's links one level or more below the discover URL's own path, on its host: a catalog's outline list
    (catalog.citruscollege.edu/course-outlines/ACCT-100/ under /course-outlines/). Fragments are dropped and each
    address is kept once, with its code read from the link text."""
    base = urllib.parse.urlsplit(url)
    root = base.path if base.path.endswith("/") else base.path + "/"
    out, seen = [], set()
    for link in links:
        u = urllib.parse.urlsplit(link.get("href") or "")
        if u.netloc != base.netloc or not u.path.startswith(root) or u.path.rstrip("/") == root.rstrip("/"):
            continue
        href = urllib.parse.urlunsplit((u.scheme, u.netloc, u.path, u.query, ""))
        if href in seen:
            continue
        seen.add(href)
        text = (link.get("text") or "").strip()
        out.append({"href": href, "text": text[:200], "code": norm_code(text[:60])})
    return out


def discover(reader, url: str) -> dict:
    seen = []  # responses; bodies are read after the load, never inside the handler

    def on_response(resp):
        try:
            if resp.request.resource_type in ("xhr", "fetch"):
                seen.append(resp)
        except Exception:
            pass

    def calls_from(resps):
        out = []
        for resp in resps:
            req = resp.request
            ctype = resp.headers.get("content-type", "")
            head = ""
            if "json" in ctype or "text" in ctype:
                try:
                    head = resp.text()[:1500]
                except Exception:
                    head = ""
            out.append({"method": req.method, "url": req.url, "status": resp.status,
                        "content_type": ctype, "post": (req.post_data or "")[:500], "head": head})
        return out

    reader.page.on("response", on_response)
    page = reader.load(url)
    out = {"url": url, "final_url": page.get("final_url"), "status": page.get("status"),
           "title": page.get("title"), "access": page.get("access")}
    if not page.get("status"):
        out["calls"] = calls_from(seen)
        return out
    out["rows_at_load"] = reader.page.evaluate(ROWS_JS)
    out["outline_links"] = outline_links(reader.page.evaluate(LINKS_JS) or [], url)
    out["structure"] = reader.page.evaluate(STRUCTURE_JS)
    at_load = len(seen)
    try:
        reader.page.evaluate("() => window.scrollTo(0, document.body.scrollHeight)")
        reader.page.wait_for_timeout(4000)
    except Exception:
        pass
    out["rows_after_scroll"] = reader.page.evaluate(ROWS_JS)["count"]
    reader.page.remove_listener("response", on_response)
    out["calls_at_load"] = calls_from(seen[:at_load])
    out["calls_after_scroll"] = calls_from(seen[at_load:])
    out["body_head"] = (reader.page.evaluate("() => document.body ? document.body.innerText : ''") or "")[:4000]
    # The head of one outline report: where it prints the course's code and title.
    first = next((r["href"] for r in out["rows_at_load"]["rows"]
                  if re.search(r"GetReport|AllFieldsReportByEntity", r["href"])), None)
    if first:
        rep = reader.load(first)
        text = ""
        try:
            text = reader.page.evaluate("() => document.body ? document.body.innerText : ''") or ""
        except Exception:
            pass
        out["report_sample"] = {"url": first, "status": rep.get("status"), "title": rep.get("title"),
                                "head": text[:2500], "code": norm_code(text[:600])}
    return out


SEARCH_PAGE_SIZE = 200
MAX_SEARCH_PAGES = 150
FETCH_JS = """async ([url, body, headers]) => {
  const r = await fetch(url, {method: 'POST', headers, body, credentials: 'same-origin'});
  return {status: r.status, text: await r.text()};
}"""
DROP_HEADERS = {"cookie", "user-agent", "host", "content-length", "origin", "referer", "connection",
                "accept-encoding"}


# A host whose search answers anonymous requests, read with the search body and report address a person checked
# rather than with what the dashboard posts (S689). City College of San Francisco runs Governet's older CurricUNET on
# ccsf.curricunet.com, where the Turnstile check guards only the Request Access form; the search takes a JSON body
# (client 57, course entity type 150), answers 250 rows a page and fails at 1,000, and returns 13,572 course records,
# 1,975 of them Active. Of the Active ones, 1,951 list public report 28, which prints STUDENT LEARNING OUTCOMES, and
# the 24 INTI courses list only report 124 (COBIx on #3533, comment 7015803401, checked 2026-11-19).
KNOWN_SEARCH = {
    "ccsf.curricunet.com": {
        "source": "COBIx on #3533, comment 7015803401 (2026-11-19)",
        "body": {"options": {"pagesize": 250, "page": 0, "titleFilter": "", "entityTypeId": 1, "filterScope": 0,
                             "sortAscendingFlag": True, "sortDirection": 1, "clientEntityTypeId": 150,
                             "clientEntitySubTypeId": None, "filters": {"sql": None}, "clientIds": [57],
                             "DisplayColumns": [], "filterByUser": False, "sortColumns": [], "campusIds": []}},
        "form": "DynamicReports/AllFieldsReportByEntity/{course_id}?entityType=Course&reportId={report_id}",
        "report_ids": [28],
    },
}
# The page's own Search buttons: each visible, enabled button (or submit input) whose whole label is "Search", a
# primary-styled one first, then one in the same form or row as a Reset button, then the rest in page order. Given n,
# it presses the n-th and returns which one, or null when there is no n-th; it fills no field and answers no check.
# Index run 44881165580 pressed Rio Hondo's first of two (btn-secondary), which posted no search (S691).
PRESS_SEARCH_JS = """(n) => {
  const label = e => (e.innerText || e.value || '').replace(/\\s+/g, ' ').trim();
  const shown = e => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length);
  const all = Array.from(document.querySelectorAll('button, input[type=submit], input[type=button]'));
  const found = all.filter(e => shown(e) && !e.disabled && /^search$/i.test(label(e)));
  const box = e => e.closest('form') || (e.parentElement && e.parentElement.parentElement) || e.parentElement;
  const resetNear = e => !!box(e) && Array.from(box(e).querySelectorAll('button, input')).some(x => /^reset$/i.test(label(x)));
  const rank = e => (/primary/i.test(String(e.className || '')) ? 0 : 2) + (resetNear(e) ? 0 : 1);
  const order = found.map((e, i) => [rank(e), i, e]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
  const b = order[n || 0];
  if (!b) return null;
  b.click();
  return {n: n || 0, tag: b.tagName, id: b.id || null, cls: String(b.className || '').slice(0, 80),
          candidates: found.length, beside_reset: resetNear(b)};
}"""
PRESS_TRIES = 3
JSON_SEARCH_HEADERS = {"content-type": "application/json; charset=utf-8", "x-requested-with": "XMLHttpRequest"}


def known_search(url: str) -> dict | None:
    """The checked search record for the host an address names, or None."""
    return KNOWN_SEARCH.get(urllib.parse.urlparse(url or "").netloc.lower())


def with_page(post: str, size: int, page: int) -> str:
    """The captured NewSearch body with this page's size and number: a form body, or a JSON body's options."""
    try:
        body = json.loads(post or "")
    except ValueError:
        body = None
    if isinstance(body, dict) and isinstance(body.get("options"), dict):
        body["options"].update(pagesize=size, page=page)
        return json.dumps(body)
    parts = []
    for kv in (post or "").split("&"):
        k = kv.split("=", 1)[0]
        if k in ("options%5Bpagesize%5D", "options[pagesize]"):
            kv = "%s=%d" % (k, size)
        elif k in ("options%5Bpage%5D", "options[page]"):
            kv = "%s=%d" % (k, page)
        parts.append(kv)
    return "&".join(parts)


# The status words a current outline carries. Every host indexed through S690 marks its current outline Active; a
# host whose current outlines carry another word (Saddleback and Irvine Valley, index run 44473234614: 26,785 rows,
# none kept) names its words in the .run's status= line, a pattern matched against the whole StatusTitle (S691).
STATUS_KEEP = r"Active"
# Which college's records a row is, where one host holds two or more colleges' outlines: the .run's client= line, a
# pattern matched against the row's client label (client_of). Unset, every row is kept (S691).
CLIENT_KEYS = ("ClientTitle", "ClientName", "Client", "CampusTitle")


def client_of(row: dict) -> str:
    """The row's client label: a client field where the search returns one, else the college prefix of its proposal
    type (Saddleback's "Saddleback - New Course"), else the client id its outline reports carry."""
    for k in CLIENT_KEYS:
        v = row.get(k)
        if isinstance(v, str) and v.strip():
            return v.strip()
    m = re.match(r"^\s*([^-]+?)\s+-\s+", row.get("ProposalTypeTitle") or "")
    if m:
        return m.group(1)
    ids = sorted({str(r.get("ClientId")) for r in row.get("MetaReports") or [] if r.get("ClientId") is not None})
    return "client " + ",".join(ids) if ids else ""


def list_college(row: dict) -> dict:
    """{"list_college": the college the row's own list names for it} (kb/outline_colleges.py): its client field, or the
    prefix of its proposal type where that is a college's name. Empty where the list names none."""
    label = client_of(row)
    named = any(isinstance(row.get(k), str) and row[k].strip() for k in CLIENT_KEYS)
    return {outline_colleges.KEY: label} if label and (named or outline_colleges.colleges_of(label)) else {}


DISTANCE = re.compile(r"distance education", re.I)


def is_current(row: dict, status: str = STATUS_KEEP, client: str = "") -> bool:
    """A row under a status the host's words name (Active unless the .run says otherwise), of the college the .run's
    client= names when it names one."""
    if not re.fullmatch(status or STATUS_KEEP, (row.get("StatusTitle") or "").strip(), re.I):
        return False
    return not (client and not re.search(client, client_of(row), re.I))


def keep_row(row: dict, status: str = STATUS_KEEP, client: str = "") -> bool:
    """A current course outline, and not a distance education row (an addendum at Riverside; passed_over counts them)."""
    return is_current(row, status, client) and not DISTANCE.search(row.get("ProposalTypeTitle") or "")


def row_code(row: dict, subjects=()) -> str | None:
    """The row's course code: its subject and number, or the row's own full code where that is the same subject and
    number with a suffix the number field leaves off. Saddleback's search returns CourseNumber "1" for both ACCT 1A
    and ACCT 1B (index run 44882665427: 95 codes held two or three courses), and its Code field carries the suffix.
    A host whose Code is the subject and number again keys as before."""
    base = norm_code("%s %s" % (row.get("SubjectCode") or "", row.get("CourseNumber") or ""), subjects=subjects)
    if not base:
        return None
    subj, num = base.rsplit(" ", 1)  # the number is the last word: a two-part subject (F SC) holds a space
    for cand in (row.get("Code"), "%s %s" % (row.get("district-subject") or "", row.get("district-coursenumber") or ""),
                 row.get("PublicEntityTitle"), row.get("ProposalTitle")):
        c = norm_code(cand if isinstance(cand, str) else "", subjects=subjects)
        if not c or c == base:
            continue
        csubj, cnum = c.rsplit(" ", 1)
        n, cn = num.lstrip("0"), cnum.lstrip("0")
        if csubj == subj and cn.startswith(n) and len(cn) > len(n) and cn[len(n)].isalpha():
            return c
    return base


def row_census(rows: list[dict], kept: list[dict] | None = None) -> dict:
    """What a search returned, counted so a run shows the host's own words: each status, each client label, the two
    together, and the field names one row carries. Counts and field names only, never a row's people fields."""
    from collections import Counter
    status = Counter((r.get("StatusTitle") or "").strip() for r in rows)
    client = Counter(client_of(r) for r in rows)
    both = Counter("%s | %s" % (client_of(r), (r.get("StatusTitle") or "").strip()) for r in rows)
    return {"status_titles": dict(status.most_common()), "client_labels": dict(client.most_common(20)),
            "client_status": dict(both.most_common(60)), "row_fields": sorted(rows[0]) if rows else [],
            # Up to 12 rows whose full code keys them past their subject and number (row_code), as the search
            # returned them: course codes only.
            "code_from_field": [[r.get("SubjectCode"), r.get("CourseNumber"), row_code(r)] for r in rows
                                if row_code(r) and row_code(r) != norm_code("%s %s" % (r.get("SubjectCode") or "",
                                                                                      r.get("CourseNumber") or ""))][:12],
            # The code fields of the first rows that share one subject and number with another row, cut at 80
            # characters each, so a run shows where a host prints a course's suffix. Code fields only.
            "shared_code_fields": _shared_code_fields(rows if kept is None else kept)}


CODE_FIELDS = ("SubjectCode", "CourseNumber", "Code", "district-subject", "district-coursenumber", "PublicEntityTitle")


def _shared_code_fields(rows: list[dict], n: int = 8) -> list[dict]:
    from collections import Counter
    keys = Counter(norm_code("%s %s" % (r.get("SubjectCode") or "", r.get("CourseNumber") or "")) for r in rows)
    out = []
    for r in rows:
        k = norm_code("%s %s" % (r.get("SubjectCode") or "", r.get("CourseNumber") or ""))
        if k and keys[k] > 1 and row_code(r) == k:
            out.append({f: str(r.get(f))[:80] for f in CODE_FIELDS if r.get(f) is not None})
            if len(out) >= n:
                break
    return out


# RCCD's form (discovery run 38312406074); a host whose own links say otherwise wins.
LEGACY_FORM = "Report/Course/GetReport/{course_id}?reportId={report_id}"
LINK_FORM = re.compile(r"^([A-Za-z]+(?:/[A-Za-z]+)*/)(\d+)(\?(?:[^#]*&)?reportId=)(\d+)([^#]*)$")

# The page's own outline links, read after the load (SDCCD: "Course Outline Report").
OUTLINE_LINKS_JS = """() => Array.from(document.querySelectorAll('a[href]'))
  .filter(a => /outline/i.test(a.innerText || ''))
  .slice(0, 50).map(a => a.href)"""


def report_form(hrefs: list[str], rows: list[dict], base: str) -> str | None:
    """The address form of the page's own outline links, the course and report ids as slots.

    A link counts only when it sits on this host, its path ends in a CourseId the
    search returned, and its query names a reportId; the first such link decides."""
    ids = {str(r.get("CourseId")) for r in rows if r.get("CourseId") is not None}
    for href in hrefs or []:
        if not href.startswith(base):
            continue
        m = LINK_FORM.match(href[len(base):])
        if m and m.group(2) in ids:
            return m.group(1) + "{course_id}" + m.group(3) + "{report_id}" + m.group(5)
    return None


OWN_LINKS = "the page's own outline links"


def form_on_file(url: str, folder: str | None = None) -> str | None:
    """The address form that the host's newest filed index took from the page's own links. A page that shows no outline link
    as it loads says nothing of its form (Rio Hondo, January 1, 2027, whose index had it on November 21)."""
    host = urllib.parse.urlparse(url).netloc.lower()
    filed = [d for d in public_reports.filed_indexes(folder or OUT_DIR, host) if d.get("report_form_from") == OWN_LINKS]
    return filed[-1].get("report_form") if filed else None


def is_comparison(rep: dict) -> bool:
    """A comparison report opens a dialog to pick a second proposal; it is no outline of
    this course. SDCCD lists one on its revisions (index run 38349485923: reportId 43 on
    1,978 of 2,750 rows, ahead of the Course Outline Report, 493, which the page links)."""
    return bool(re.search(r"comparison", rep.get("Title") or "", re.I)
                or "comparison-report-link" in (rep.get("Url") or ""))


# Which report prints the SLOs, by title. RCCD's Course Outline (97) prints them; SDCCD's
# Course Outline Report (493) prints Student Learning Objectives only, and its All Fields
# report (4) prints each college's outcomes (trial 38350133448, census probe 38302465625),
# so its .run names report=^All Fields$.
REPORT_TITLE = r"outline"


def fits(rep: dict, title: str = REPORT_TITLE, ids=None) -> bool:
    """Whether this is the report the index looks for: by its id where a checked record names the ids (KNOWN_SEARCH),
    else by its title."""
    if ids:
        return rep.get("Id") in ids and not is_comparison(rep)
    return bool(re.search(title, rep.get("Title") or "", re.I)) and not is_comparison(rep)


def reads(rep: dict, title: str = REPORT_TITLE, ids=None) -> bool:
    """Whether the index reads this report: it fits, and the host's own list marks it public (S881,
    kb/public_outline_reports.py). A report marked otherwise is never asked for, even where its title fits."""
    return fits(rep, title, ids) and public_reports.is_public(rep)


def outline_reports(row: dict, base: str, form: str = LEGACY_FORM, title: str = REPORT_TITLE, ids=None) -> list[str]:
    """The row's report addresses: each public MetaReport whose title (or id) names the report to read."""
    out = []
    for rep in row.get("MetaReports") or []:
        if reads(rep, title, ids):
            out.append(base + form.format(course_id=row.get("CourseId"), report_id=rep.get("Id")))
    return out


def report_titles(rows: list[dict], title: str = REPORT_TITLE, ids=None) -> list[dict]:
    """Every MetaReport the search returned, by id, title and the host's public mark, with how many rows carry it
    and whether the index reads it, so a run shows which report it chose and why."""
    seen = {}
    for row in rows:
        for rep in row.get("MetaReports") or []:
            key = (rep.get("Id"), rep.get("Title"), public_reports.is_public(rep))
            if key not in seen:
                seen[key] = {"id": rep.get("Id"), "title": rep.get("Title"), "rows": 0,
                             "comparison": is_comparison(rep), "public": public_reports.is_public(rep),
                             "read": reads(rep, title, ids)}
            seen[key]["rows"] += 1
    return sorted(seen.values(), key=lambda x: -x["rows"])


def build_index(rows: list[dict], base: str, form: str = LEGACY_FORM, title: str = REPORT_TITLE, ids=None,
                status: str = STATUS_KEEP, client: str = "", subjects=()) -> dict:
    """norm_code -> the current outline rows for it (keep_row: the host's status words, the .run's client), each with the
    college its list names for it: one code can hold two colleges' outlines (S881).
    subjects: the college's two-part subjects (two_part_subjects), so F SC 106 keys whole."""
    index = {}
    for row in rows:
        if not keep_row(row, status, client):
            continue
        code = row_code(row, subjects)
        if not code:
            continue
        entry = {"course_id": row.get("CourseId"), "title": row.get("Title"),
                 "proposal_type": row.get("ProposalTypeTitle"), "reports": outline_reports(row, base, form, title, ids),
                 **list_college(row)}
        held = [rep.get("Id") for rep in row.get("MetaReports") or []
                if fits(rep, title, ids) and not public_reports.is_public(rep)]
        if held:  # a report whose title fits and whose mark does not: named here, never addressed
            entry["withheld"] = {public_reports.NOT_PUBLIC: held}
        index.setdefault(code, []).append(entry)
    return index


# The current rows build_index passes over (S881, January 1, 2027). keep_row passes over every distance education row, and
# norm_code reads no code where a subject ends in one letter ("AP C 701") and drops what follows a second hyphen
# ("NURS 118-OB" reads NURS 118). No run said so. At Palomar 334 of the 1,710 Active rows are passed over (index run
# 53138161291), and 196 of those are the only current outline of a course the college offers today. 184 of its 199 courses
# with no SLOs on file stood among the 196: 117 under a "Distance Education Modify" proposal, whose report prints the whole
# outline, 59 carpentry classes and 8 in nursing. So each row passed over is counted with its reason, and one that is the
# only current outline of a course is asked for. A code kept without a prefix that the one course key joins to it
# (Palomar's AP AC 731, read as AC 731) is not passed over.
NOT_READ = {"distance": "a distance education row", "no_code": "no course code read", "cut": "kept under a shorter code"}
NOT_ASKED = {"held": "its course has another current outline", "none": "no course of the college today",
             "title": "the college gives the code another title today", "no_report": "no outline report"}


def courses_today(slugs: list[str]) -> dict[str, dict]:
    """{course key: the course as a read asks for it}: each course the loaded records name, under the code they print, with
    the colleges whose records name it, then each course of the State's file that COBI counts and no record names
    (listed_courses in kb/state_courses.py)."""
    out: dict[str, dict] = {}
    for slug in slugs:
        printed: dict[str, str] = {}
        for raw in _record_raw_codes(slug):
            code = " ".join(undotted(raw).upper().split())
            if states.key(code):
                printed.setdefault(states.key(code), code)
        for k, code in printed.items():
            out.setdefault(k, {"code": code, "named_by": []})["named_by"].append(slug)
        college, mis = states._names().get(slug) or ("", "")
        for c in states.listed_courses(slug, college, mis, list(printed.values()))[0] if mis else []:
            out.setdefault(states.key(c["code"]), {**c, "college_slug": slug})
    return out


def joined_codes(today: dict[str, dict], index: dict) -> set[str]:
    """The keys of today's courses (courses_today) whose outline the index holds under the code without the college's program
    prefix, where the counts read the two as one course (prefix_aliases in kb/course_key.py)."""
    of = {}
    for k, c in today.items():
        for slug in c["named_by"] or [c["college_slug"]]:
            of.setdefault(slug, set()).add(k)
    held = {slug: {states.key(c) for c, rows in index.items() if not rows or any(outline_colleges.serves(r, [slug]) for r in rows)}
            for slug in of}
    return {k for slug, mine in of.items() for k in
            states.course_key.prefix_aliases([(states._names().get(slug) or ("",))[0]], mine, held[slug])}


def passed_over(rows: list[dict], index: dict, today: dict[str, dict], base: str, form: str = LEGACY_FORM,
                title: str = REPORT_TITLE, ids=None, status: str = STATUS_KEEP, client: str = "", subjects=(),
                joined=frozenset()) -> dict:
    """The current rows build_index passes over: how many for which reason, the courses a read asks for because the row is
    their only current outline (today: courses_today), and every other row with why it is not asked for. joined: the courses
    the index holds under a shorter code that is as good as their own (joined_codes). A row counts, and an outline is a
    course's own, only for the college the list names (kb/outline_colleges.py)."""
    asked = {k: c["named_by"] or [c["college_slug"]] for k, c in today.items()}
    slugs = sorted({s for names in asked.values() for s in names})
    held = {(states.key(code), s) for code, entries in index.items() for e in entries if e.get("reports")
            for s in outline_colleges.serves(e, slugs)}
    why: dict[str, int] = {}
    courses, rest = {}, []
    for row in sorted(rows, key=lambda r: -int(r.get("CourseId") or 0)):      # the newest proposal of a course speaks for it
        theirs = outline_colleges.serves(list_college(row), slugs)
        if not is_current(row, status, client) or slugs and not theirs:
            continue                                  # an older status, or another college's row (counted in rows_seen)
        distance = bool(DISTANCE.search(row.get("ProposalTypeTitle") or ""))
        printed = " ".join(("%s %s" % (row.get("SubjectCode") or "", row.get("CourseNumber") or "")).upper().split())
        k, code = states.key(printed), row_code(row, subjects)
        reason = ("distance" if distance else "no_code" if not code else
                  "cut" if len(states.key(code)) < len(k) and k not in joined else None)
        if not reason:
            continue
        why[NOT_READ[reason]] = why.get(NOT_READ[reason], 0) + 1
        names = [s for s in asked.get(k) or [] if s in theirs]
        course, reports = today.get(k) if names else None, outline_reports(row, base, form, title, ids)
        closed = [r.get("Id") for r in row.get("MetaReports") or [] if fits(r, title, ids)]      # where none is public
        stop = (NOT_ASKED["held"] if any((k, s) in held for s in names or theirs) or k in courses else NOT_ASKED["none"] if not course else
                public_reports.why_held([{"withheld": {public_reports.NOT_PUBLIC: closed}}]) or NOT_ASKED["no_report"] if not reports else
                NOT_ASKED["title"] if states.same_title(row.get("Title"), course.get("title")) is False else None)
        if stop:
            rest.append([printed, row.get("Title"), NOT_READ[reason], stop])
        else:
            courses[k] = {**course, **({"named_by": names} if course["named_by"] else {}), **list_college(row),
                          "title": row.get("Title") or course.get("title"), "course_id": row.get("CourseId"),
                          "report": reports[0], "proposal_type": row.get("ProposalTypeTitle"), "passed_over_as": NOT_READ[reason]}
    return {"rows": sum(why.values()), "why": dict(sorted(why.items())), "courses": [c for _, c in sorted(courses.items())],
            "not_asked": {w: sum(1 for r in rest if r[3] == w) for w in sorted({r[3] for r in rest})}, "not_asked_rows": sorted(rest, key=str)}


def known_request(url: str) -> dict | None:
    """The search request a KNOWN_SEARCH host is read with: its own NewSearch address, the checked JSON body."""
    rec = known_search(url)
    if not rec:
        return None
    p = urllib.parse.urlparse(url)
    return {"url": "%s://%s/Search/NewSearch" % (p.scheme or "https", p.netloc), "post": json.dumps(rec["body"]),
            "headers": dict(JSON_SEARCH_HEADERS)}


def search_all(reader, url: str, delay_ms: int) -> dict:
    """Load the dashboard, capture its NewSearch request, page through every row."""
    captured = {}
    posts = []  # the paths the page itself posts to on its own host, so a press that finds no search shows where

    def on_request(req):
        if "/Search/NewSearch" in req.url and req.method == "POST" and "url" not in captured:
            captured.update(url=req.url, post=req.post_data or "", headers=dict(req.headers))
        if req.method == "POST" and urllib.parse.urlparse(req.url).netloc == urllib.parse.urlparse(url).netloc:
            posts.append(urllib.parse.urlparse(req.url).path)

    reader.page.on("request", on_request)
    page = reader.load(url)
    reader.page.wait_for_timeout(3000)
    pressed = None
    if "url" not in captured and page.get("status") == 200 and not known_search(url):
        # Rio Hondo's dashboard (discovery run 44508907581) and SDCCD's since S685 (index runs 44531933532 and
        # 44536348461) load their search model and fields but post no NewSearch until a person presses Search. The
        # index presses the page's own Search buttons, one at a time as a person would, until the page posts its
        # search, and captures what the page posts.
        pressed = []
        for n in range(PRESS_TRIES):
            before = len(posts)
            try:
                got = reader.page.evaluate(PRESS_SEARCH_JS, n)
            except Exception as e:  # a page that navigates or throws on the press keeps its "no NewSearch" error
                pressed.append({"n": n, "error": str(e)[:200]})
                break
            if not got:
                break
            reader.page.wait_for_timeout(5000)
            got["posted"] = sorted(set(posts[before:]))[:10]
            pressed.append(got)
            if "url" in captured:
                break
    reader.page.remove_listener("request", on_request)
    out = {"url": url, "status": page.get("status"), "title": page.get("title")}
    if pressed is not None:
        out["pressed_search"] = pressed
    try:
        out["outline_links"] = reader.page.evaluate(OUTLINE_LINKS_JS) or []
    except Exception:
        out["outline_links"] = []
    known = known_request(url)
    if known:
        # The checked request replaces what the page posted, if anything (KNOWN_SEARCH); still sent from the page.
        out["search_from"] = known_search(url)["source"]
        captured = known
    if not captured:
        out["error"] = "the page made no NewSearch request"
        return out
    if not census.robots_allows(reader._robots_for(captured["url"]), captured["url"]):
        out["error"] = "robots.txt disallows the search address"
        return out
    headers = {k: v for k, v in captured["headers"].items()
               if k.lower() not in DROP_HEADERS and not k.lower().startswith("sec-")}
    rows, total, pages = [], None, 0
    for n in range(MAX_SEARCH_PAGES):
        if n:
            reader.page.wait_for_timeout(delay_ms)
        got = reader.page.evaluate(FETCH_JS, [captured["url"], with_page(captured["post"], SEARCH_PAGE_SIZE, n), headers])
        pages += 1
        if got.get("status") != 200:
            out["error"] = "page %d answered %s" % (n, got.get("status"))
            break
        data = json.loads(got.get("text") or "{}")
        total = data.get("TotalRows", total)
        batch = data.get("results") or []
        rows += batch
        if not batch or (total is not None and len(rows) >= total):
            break
    out.update(total_rows=total, rows_read=len(rows), search_pages=pages,
               page_size=SEARCH_PAGE_SIZE, rows=rows)
    return out


def write_index(url: str, searched: dict, wanted: dict, loads: int, title: str = REPORT_TITLE,
                status: str = STATUS_KEEP, client: str = "", subjects=()) -> int:
    base = url if url.endswith("/") else url + "/"
    rows = searched.pop("rows", [])
    rec = known_search(url) or {}
    learned = report_form(searched.get("outline_links"), rows, base)
    filed = None if rec.get("form") or learned else form_on_file(url)
    form = rec.get("form") or learned or filed or LEGACY_FORM
    form_from = ("the checked record (%s)" % rec["source"] if rec.get("form") else
                 OWN_LINKS if learned else "the host's own links, in an earlier index" if filed else "RCCD's default")
    ids = rec.get("report_ids")
    index = build_index(rows, base, form, title, ids, status, client, subjects)
    # Each record code under the index's key (index_key), so AUTO 55.0 counts under the AUTO 55 the host holds.
    wanted = {slug: sorted({index_key(c, index, url) for c in codes}) for slug, codes in wanted.items()}
    union = set().union(*wanted.values()) if wanted else set()
    with_report = {c for c, v in index.items() if any(x["reports"] for x in v)}
    today = courses_today(sorted(wanted))
    left = passed_over(rows, index, today, base, form, title, ids, status, client, subjects, joined_codes(today, index))
    # The records' key of such a course can be a cut one too ("AP SC 702" reads SC 702).
    found = {states.key(k) for c in left["courses"] for k in (c["code"], norm_code(undotted(c["code"]), subjects=subjects))}
    # Each college's own rows alone: on a list two colleges share, the other's outline is no cover for it (S881).
    with_own = {slug: {c for c in codes if states.key(c) in found or any(
        x["reports"] and outline_colleges.serves(x, [slug]) for x in index.get(c) or [])} for slug, codes in wanted.items()}
    reached = set().union(*with_own.values()) if with_own else set()
    coverage = {slug: {"courses": len(codes), "with_outline": len(with_own[slug])} for slug, codes in wanted.items()}
    run = os.environ.get("GITHUB_RUN_ID", "local")
    out = {"run": run, "at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "url": url,
           "search": searched, "loads": loads, "status_keep": status, "client": client or None,
           "rows_seen": row_census(rows, [r for r in rows if keep_row(r, status, client)]),
           "report_form": form, "report_form_from": form_from,
           "report_title": title, "report_ids": ids, "report_titles": report_titles(rows, title, ids),
           "sample_row": {k: (rows[0] if rows else {}).get(k) for k in
                          ("CourseId", "SubjectCode", "CourseNumber", "StatusTitle", "ProposalTypeTitle", "MetaReports")},
           # Only the reports the host marks public are listed; a code whose outline report is not public counts in
           # not_public, and waits on the college (S881).
           public_reports.PUBLIC_ONLY: True, "not_public": public_reports.standing({"index": index})[public_reports.NOT_PUBLIC],
           "active_codes": len(index), "active_with_report": len(with_report),
           "wanted_union": len(union), "wanted_with_outline": len(union & reached),
           "coverage": coverage, "missing": sorted(union - reached), "passed_over": left,
           **({TWO_PART_MARK: list(subjects)} if subjects else {}), DECIMAL_MARK: True, "index": index}
    os.makedirs(OUT_DIR, exist_ok=True)
    path = os.path.join(OUT_DIR, "index_%s.json" % run)
    with open(path, "w") as f:
        json.dump(out, f, indent=1)
    print(json.dumps({k: out[k] for k in ("active_codes", "active_with_report", "not_public", "wanted_union",
                                          "wanted_with_outline", "coverage", "report_form", "report_titles",
                                          "status_keep", "client", "rows_seen")}, indent=1))
    print("search:", {k: v for k, v in searched.items()})
    print("current rows the index passes over: %d, %s; asked for as a course's only current outline: %d; not asked for: %s" % (
        left["rows"], left["why"], len(left["courses"]), left["not_asked"]))
    print("wrote", os.path.relpath(path, os.path.dirname(HERE)))
    return 0


# A host whose outlines are PDFs listed on one page (Step 2b): the host folder its reads file under, and the pattern of
# an outline link, the subject folder and the file stem (SUBJ_NUM) as printed.
PDF_LIST_HOSTS = {"www.gavilan.edu": "gavilan", "www.cos.edu": "cos"}
ALL_LINKS_JS = "() => Array.from(document.querySelectorAll('a[href]')).map(a => ({href: a.href, text: (a.textContent || '').trim()}))"
PDF_LINK = re.compile(r"/docs/cor/([A-Za-z]+)/([A-Za-z]+)_([A-Za-z0-9.]+)\.pdf$", re.I)


def pdf_list_index(links: list[dict], base: str) -> dict:
    """{code: [entry]} from the page's outline links: one entry per PDF the page prints, the code read from the file
    name (ACCT_103.pdf reads ACCT 103), the link text kept as printed. A link whose folder and file subject differ is
    kept under the file's subject and says so (folder)."""
    index: dict[str, list[dict]] = {}
    for ln in links or []:
        href = urllib.parse.urljoin(base, (ln.get("href") or "").split("#")[0])
        m = PDF_LINK.search(urllib.parse.urlparse(href).path)
        if not m:
            continue
        code = norm_code("%s %s" % (m.group(2), m.group(3)))
        if not code:
            continue
        entry = {"title": None, "course_id": None, "reports": [href], "link_text": (ln.get("text") or "")[:80]}
        if m.group(1).upper() != m.group(2).upper():
            entry["folder"] = m.group(1)
        if all(href not in e["reports"] for e in index.get(code, [])):
            index.setdefault(code, []).append(entry)
    return index


# A list printed a page at a time (S788n, COBIx's note on #4474). College of the Sequoias' Curriculum Committee page
# lists its outline library 75 files a page; its Next control carries the next page's address with PageFirstRow=76,
# 151 and on, in an href or in an onclick. The files sit under .../Curriculum-Committee/Outlines/, each name the
# course code and then its version as the college printed it. The index keeps every file the pages link (files, as
# printed, so the choice can be made again with no load) and, per course code, the newest version alone (Sam,
# 2026-12-08: one representative outline per course); the older versions are named, never read.
PAGED_LIST_HOSTS = {"www.cos.edu"}
PAGED_LIST_MAX = 20
PAGED_LINKS_JS = """() => {
  const rowOf = a => a.closest('tr') || a.closest('li') || a.parentElement;
  const links = Array.from(document.querySelectorAll('a[href]')).map(a => ({href: a.href,
      text: (a.textContent || '').trim(),
      row: ((rowOf(a) || {}).innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 300)}));
  const next = [];
  for (const el of document.querySelectorAll('a, td, button, img, span, input')) {
    for (const attr of ['href', 'onclick']) {
      const v = el.getAttribute(attr);
      if (v && /PageFirstRow/i.test(v)) next.push(v);
    }
  }
  // A list drawn by script keeps its Next address in the page's own source (NextHref), not on a control.
  for (const v of (document.documentElement.innerHTML.match(/[^"'\\s<>()]*PageFirstRow[^"'\\s<>()]*/g) || []).slice(0, 40)) next.push(v);
  return {links: links, next: next};
}"""
COS_OUTLINE = re.compile(r"/Curriculum-Committee/Outlines/([^/]+)\.pdf$", re.I)
_FIRST_ROW = re.compile(r"PageFirstRow(?:=|%3d)(\d+)", re.I)
_YEAR = re.compile(r"(?<!\d)((?:19|20)\d{2})(?!\d)")
_MDY = re.compile(r"(?<!\d)(\d{1,2})[-./_](\d{1,2})[-./_]((?:19|20)?\d{2})(?!\d)")


def next_page_url(cands: list[str], current: str) -> str | None:
    """The next page of a paged list, from the values the page's own controls carry (an href, or an onclick that
    holds the address in quotes): the lowest PageFirstRow past the current page's, on the list page's own path and
    host. None when the page prints no later page. An address on any other path is never followed."""
    cur = urllib.parse.urlparse(current)
    m = _FIRST_ROW.search(cur.query)
    here = int(m.group(1)) if m else 1
    best = None
    for raw in cands or []:
        text = raw or ""
        for esc, ch in (("\\u0026", "&"), ("\\x26", "&"), ("&amp;", "&"), ("\\u002f", "/"), ("\\/", "/"),
                        ("\\u003d", "="), ("\\x3d", "="), ("\\u003f", "?"), ("\\x3f", "?")):
            text = text.replace(esc, ch)
        for piece in re.findall(r"[^\"'()\s]*PageFirstRow[^\"'()\s]*", text, re.I):
            url = urllib.parse.urljoin(current, piece)
            u = urllib.parse.urlparse(url)
            m = _FIRST_ROW.search(u.query)
            if not m or u.netloc.lower() != cur.netloc.lower():
                continue
            if urllib.parse.unquote(u.path).lower() != urllib.parse.unquote(cur.path).lower():
                continue
            row = int(m.group(1))
            if row > here and (best is None or row < best[0]):
                best = (row, url)
    return best[1] if best else None


def outline_version(stem: str, code: str | None) -> tuple:
    """What a file name prints past the course code, as a sort key: (year, month, day), zeros where it prints none.
    'BUS 082 2024' reads (2024, 0, 0); 'ACCT 001 10-14-2024' reads (2024, 10, 14)."""
    rest = stem
    m = CODE.search(stem.upper())
    if code and m:
        rest = stem[m.end():]
    d = _MDY.search(rest)
    if d:
        y = int(d.group(3))
        y += 2000 if y < 100 else 0
        if 1 <= int(d.group(1)) <= 12 and 1 <= int(d.group(2)) <= 31:
            return (y, int(d.group(1)), int(d.group(2)))
    years = [int(y) for y in _YEAR.findall(rest)]
    return (years[-1], 0, 0) if years else (0, 0, 0)   # the last year printed: a title may hold one of its own


def paged_files(links: list[dict], base: str) -> list[dict]:
    """Each outline PDF the pages link, once, as printed: its address, file name, code and version."""
    out, seen = [], set()
    for ln in links or []:
        href = urllib.parse.urljoin(base, (ln.get("href") or "").split("#")[0].split("?")[0])
        m = COS_OUTLINE.search(urllib.parse.urlparse(href).path)
        if not m or href.lower() in seen:
            continue
        seen.add(href.lower())
        stem = urllib.parse.unquote(m.group(1)).replace("_", " ").strip()
        code = norm_code(stem)
        out.append({"href": href, "name": stem, "code": code, "version": list(outline_version(stem, code)),
                    "link_text": (ln.get("text") or "")[:80], "row": (ln.get("row") or "")[:300]})
    return out


def newest_per_code(files: list[dict]) -> dict:
    """{code: [entry]}: the newest version's address as the one report; the older versions named under older. Two
    files with one version keep the later name, and the entry says so (same_version)."""
    by_code: dict[str, list[dict]] = {}
    for f in files:
        if f.get("code"):
            by_code.setdefault(f["code"], []).append(f)
    index = {}
    for code, fs in by_code.items():
        fs = sorted(fs, key=lambda f: (tuple(f["version"]), f["name"]), reverse=True)
        top = fs[0]
        entry = {"title": None, "course_id": None, "reports": [top["href"]], "link_text": top["link_text"],
                 "file": top["name"], "version": top["version"]}
        if len(fs) > 1:
            entry["older"] = [f["href"] for f in fs[1:]]
            if tuple(fs[1]["version"]) == tuple(top["version"]):
                entry["same_version"] = True
        index[code] = [entry]
    return index


def load_paged_list(reader, url: str) -> dict:
    """The list page and each later page its Next control names, in order, stopping at the first page that does not
    answer 200 (a 401, 403, 429 or a challenge ends the read: nothing is retried or routed around)."""
    got = reader.load(url)
    page = {k: got.get(k) for k in ("status", "final_url", "access", "title", "waf")}
    links, pages, seen, cur = [], [], {url}, url
    while True:
        rec = {"url": cur, "status": got.get("status"), "access": got.get("access")}
        if got.get("status") != 200 or got.get("waf"):
            rec["waf"] = got.get("waf")
            pages.append(rec)
            break
        found = reader.page.evaluate(PAGED_LINKS_JS)
        links += found.get("links") or []
        rec["links"] = len(found.get("links") or [])
        rec["next_controls"] = [x[:300] for x in (found.get("next") or [])[:4]]
        pages.append(rec)
        nxt = next_page_url(found.get("next") or [], cur)
        if not nxt or nxt in seen or len(pages) >= PAGED_LIST_MAX:
            break
        seen.add(nxt)
        cur = nxt
        got = reader.load(cur)
    return {**page, "links": links, "pages": pages}


# Step 2c (S791, #4449): a host whose outlines are linked from subject pages that one index page lists, or from one
# page, each link's text naming its course. Cuyamaca College (committees/curriculum/outlines/index.php) links about 60
# subject pages (anth.php ... kumey.php), each linking its outline PDFs as "HIST-100" or "ESL-1AS"; College of San
# Mateo (articulation/outlines.asp) links its subject pages (outlines_hist.asp ...), each linking its PDFs as
# "HIST 201 United States History I"; Sierra College's CourseLeaf page (course-outlines/) links every outline page as
# "HIST 0017A - History of the United States to 1877" (college page reads 48590930807, 48592109156, 48592238791). The
# code comes from the link's own text, never the file name: Cuyamaca's esl1as-addition.pdf is the whole outline of
# ESL 1AS, linked under that code, and HISTC1001-CCN-formerly-HIST108.pdf is HIST C1001's. Filed under the host folder.
# The workflow's pdflist= line reads these hosts too (--pdf-list), so no runner changes.
LINK_LIST_HOSTS = {
    "www.cuyamaca.edu": {"folder": "cuyamaca",
                         "subject": re.compile(r"^/committees/curriculum/outlines/(?!index\.php$)[a-z0-9]+\.php$", re.I),
                         "outline": re.compile(r"^/committees/curriculum/outlines/files/[^/]+/[^/]+\.pdf$", re.I)},
    "www.collegeofsanmateo.edu": {"folder": "san_mateo",
                                  "subject": re.compile(r"^/articulation/outlines_[a-z0-9]+\.asp$", re.I),
                                  "outline": re.compile(r"^/articulation/courseoutlines/[^/]+/[^/]+\.pdf$", re.I)},
    "catalog.sierracollege.edu": {"folder": "sierra", "subject": None,
                                  "outline": re.compile(r"^/course-outlines/[a-z]+-[0-9a-z]+/?$", re.I)},
    # Napa Valley College (S836n, Sam's Connect rulings of 2026-12-16, item 2; college page read 50241451455): the
    # committee's one page links every outline PDF at courses/<subj>/<file>.pdf, each link's text naming its course
    # ("ACCT 120 Introduction to Accounting"). A lettered course prints its letter after a space ("DANS 128 A Salsa
    # and Latin Social Dance I", "DANS 128 B ...", file DANS-128A_...pdf), so the letter is taken only where the file
    # name carries it too (letter_from_file); without it DANS 128 B and C fold under DANS 128 as "also", never read.
    "www.napavalley.edu": {"folder": "napa_valley", "subject": None, "letter_from_file": True,
                           "outline": re.compile(r"^/programs-and-academics/academic-affairs/academic-senate/committees/"
                                                 r"course-outlines-of-record/courses/[^/]+/[^/]+\.pdf$", re.I)},
    # El Camino College (S880): ten division pages, each linking its outlines, most under docs/ and four beside it. A link
    # joins its course and its term with an underscore ("DANC 163_COR Fall 2019.pdf"), which link_code reads as a course
    # FALL 2019, so the college's own module reads the list (own_list).
    elcamino.HOST: {"folder": elcamino.SLUG, "own_list": elcamino,
                    "subject": re.compile(r"^%s[a-z]+/$" % re.escape(elcamino.ROOT), re.I),
                    "outline": re.compile(r"^%s(?!docs/)[a-z]+/.+\.(?:pdf|docx?)$" % re.escape(elcamino.ROOT), re.I)},
}
LINK_LIST_MAX_PAGES = 120
REFUSED = (401, 403, 429)
# A link's text as the code reader takes it (S791 trial index 48625416286): San Mateo prints a no-break space between
# subject and number on 39 links ("ART\xa0105", "COMM\xa0110"), which CODE's [ -] does not read, and dots in some
# subjects ("P.E. 101", "R.E. 100", "MUS. 130"). The dots of a subject printed before its number are dropped, so
# "P.E. 101" reads PE 101.
LINK_SUBJECT_DOTS = re.compile(r"^\s*((?:[A-Za-z]{1,4}\.){1,3})(?=\s*\d)")
# A host whose catalog prints each course number in four digits (Sierra: AAD 0028) where a loaded record may print it
# bare (AAD 28): S791 trial index 48624630623 missed 32 record codes that way, 11 of them courses no other spelling in
# the records named. On these hosts a record's code that the index lacks is matched to its zero-padded spelling.
PADDED_CODE_HOSTS = {"catalog.sierracollege.edu"}
PADDED_CODE = re.compile(r"^(\S+) (\d{1,3})([A-Z]{0,3})$")


def link_code(text: str) -> str | None:
    """The course a link's text names: norm_code once a no-break space is a space and a subject's dots are gone."""
    t = re.sub(r"[\u00a0\u202f\u2007]", " ", text or "")
    return norm_code(undotted(t))


# "DANS 128 A Salsa and Latin Social Dance I": a subject, a number, then one capital letter standing alone.
SPACED_LETTER = re.compile(r"^\s*([A-Za-z]{2,8})[ -](\d{1,4})\s+([A-Z])\s+\S")


def lettered_link_code(text: str, href: str) -> str | None:
    """link_code, with a letter the text prints after a space joined to the number when the file name prints the same
    subject, number and letter together (DANS-128A_..., "KINE 151C COR FA20.pdf"). A title that starts with the word
    "A" ("HIST 120 A History of ...", file HIST-120_...) keeps the bare code: the file name carries no letter."""
    t = re.sub(r"[\u00a0\u202f\u2007]", " ", text or "")
    m = SPACED_LETTER.match(t)
    if m:
        name = urllib.parse.unquote(urllib.parse.urlparse(href or "").path.rsplit("/", 1)[-1])
        joined = re.compile(r"^%s[-_ ]?%s%s(?![A-Za-z0-9])" % (re.escape(m.group(1)), m.group(2), m.group(3)), re.I)
        if joined.match(name):
            return norm_code("%s %s%s" % (m.group(1), m.group(2), m.group(3)))
    return link_code(text)


ZERO_DECIMAL = re.compile(r"(?<=\d)\.0{1,2}(?=[A-Z]|$)")


def index_key(code: str, index: dict, url: str | None) -> str:
    """The index's key for a record's code: the code itself, the whole number where the record prints a zero decimal
    and only the whole number is in the index (AUTO 55.0 reads AUTO 55), or on a PADDED_CODE_HOSTS host its
    zero-padded spelling where only that is in the index (AAD 28 reads AAD 0028)."""
    if code in index:
        return code
    # A record that prints a whole number with a zero decimal (Victor Valley's AUTO 55.0, ENGL 101.0) names the course
    # the index holds under the whole number, where only that is in the index (S853).
    whole = ZERO_DECIMAL.sub("", code or "")
    if whole != code and whole in index:
        return whole
    if urllib.parse.urlparse(url or "").netloc.lower() not in PADDED_CODE_HOSTS:
        return code
    m = PADDED_CODE.match(whole or "")  # the whole number: a zero decimal pads too (AAD 28.0 reads AAD 0028)
    padded = "%s %04d%s" % (m.group(1), int(m.group(2)), m.group(3)) if m else None
    return padded if padded in index else code


def _site(netloc: str) -> str:
    n = (netloc or "").lower()
    return n[4:] if n.startswith("www.") else n


def _https(href: str) -> str:
    """The address as printed, read over https: San Mateo's pages link some outlines and subject pages at http://."""
    return "https://" + href[len("http://"):] if href.lower().startswith("http://") else href


def link_list_links(links: list[dict], base: str, pattern) -> list[dict]:
    """The page's links whose path matches, on the list page's own site (with or without www.), each address once,
    in page order, over https."""
    site = _site(urllib.parse.urlparse(base).netloc)
    out, seen = [], set()
    for ln in links or []:
        href = _https(urllib.parse.urljoin(base, (ln.get("href") or "").split("#")[0]))
        u = urllib.parse.urlparse(href)
        if _site(u.netloc) != site or not pattern.search(u.path) or href.lower() in seen:
            continue
        seen.add(href.lower())
        out.append({"href": href, "text": (ln.get("text") or "").strip()[:120]})
    return out


def link_list_index(pages: list[dict], base: str) -> tuple[dict, list[dict]]:
    """({code: [entry]}, links whose text names no code) from the outline links of each page read: the code read from
    the link's text, the first link per code its report, a later different link kept as also (never read)."""
    spec = LINK_LIST_HOSTS[urllib.parse.urlparse(base).netloc.lower()]
    if spec.get("own_list"):
        return spec["own_list"].list_index(
            [{**ln, "page": page.get("url")} for page in pages
             for ln in link_list_links(page.get("links") or [], page.get("url") or base, spec["outline"])],
            spec["own_list"].courses(HERE))
    index: dict[str, list[dict]] = {}
    no_code = []
    for page in pages:
        for ln in link_list_links(page.get("links") or [], page.get("url") or base, spec["outline"]):
            code = lettered_link_code(ln["text"], ln["href"]) if spec.get("letter_from_file") else link_code(ln["text"])
            if not code:
                no_code.append({"text": ln["text"], "href": ln["href"], "page": page.get("url")})
                continue
            if code in index:
                e = index[code][0]
                if ln["href"] not in e["reports"] and ln["href"] not in e.get("also", []):
                    e.setdefault("also", []).append(ln["href"])
                continue
            entry = {"title": None, "course_id": None, "reports": [ln["href"]], "link_text": ln["text"][:80],
                     "page": page.get("url")}
            if re.search(r"-addition\.pdf$", ln["href"], re.I):
                entry["addition_file"] = True
            index[code] = [entry]
    return index, no_code


def load_link_list(reader, url: str) -> dict:
    """The list page and, on a host with subject pages, each subject page it links, in order; a refusal (401, 403,
    429 or a challenge) ends the read and nothing is retried. Each page keeps its links, uncapped."""
    spec = LINK_LIST_HOSTS[urllib.parse.urlparse(url).netloc.lower()]
    got = reader.load(url)
    first = {k: got.get(k) for k in ("status", "final_url", "access", "title", "waf")}
    pages, stopped = [], None
    links = reader.page.evaluate(ALL_LINKS_JS) if got.get("status") == 200 and not got.get("waf") else []
    if not spec["subject"]:
        pages.append({"url": url, "status": got.get("status"), "links": links})
        return {**first, "pages": pages, "subject_pages": 0, "stopped": None}
    subjects = link_list_links(links, url, spec["subject"])[:LINK_LIST_MAX_PAGES]
    for sp in subjects:
        page = reader.load(sp["href"])
        rec = {"url": sp["href"], "subject": sp["text"], "status": page.get("status"), "access": page.get("access")}
        if page.get("status") in REFUSED or page.get("waf"):
            rec["waf"] = page.get("waf")
            pages.append(rec)
            stopped = "%s answered %s" % (sp["href"], page.get("status"))
            break
        rec["links"] = reader.page.evaluate(ALL_LINKS_JS) if page.get("status") == 200 else []
        pages.append(rec)
    return {**first, "pages": pages, "subject_pages": len(subjects), "stopped": stopped}


def write_link_list(url: str, listed: dict, wanted: dict, loads: int) -> int:
    netloc = urllib.parse.urlparse(url).netloc.lower()
    index, no_code = link_list_index(listed.get("pages") or [], url)
    # Each record code under the index's key (index_key: Sierra's AAD 28 is AAD 0028), so a course two spellings name
    # counts once and a bare spelling is not listed missing.
    wanted = {slug: sorted({index_key(c, index, url) for c in codes}) for slug, codes in wanted.items()}
    union = set().union(*wanted.values()) if wanted else set()
    coverage = {slug: {"courses": len(codes), "with_outline": sum(1 for c in codes if c in index)}
                for slug, codes in wanted.items()}
    run = os.environ.get("GITHUB_RUN_ID", "local")
    pages = [{k: p.get(k) for k in ("url", "subject", "status", "access", "waf") if p.get(k) is not None}
             | {"outline_links": len(link_list_links(p.get("links") or [], p.get("url") or url,
                                                     LINK_LIST_HOSTS[netloc]["outline"]))}
             for p in listed.get("pages") or []]
    out = {"run": run, "at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "url": url,
           "host": LINK_LIST_HOSTS[netloc]["folder"], "kind": "link_list", "loads": loads,
           "page": {k: listed.get(k) for k in ("status", "final_url", "access", "title")},
           "subject_pages": listed.get("subject_pages"), "stopped": listed.get("stopped"), "pages": pages,
           # Nothing drops silently: a page that did not answer 200 and a link whose text names no code are listed.
           "pages_not_200": [p["url"] for p in pages if p.get("status") != 200],
           "links_without_code": no_code,
           "codes_with_also": sum(1 for v in index.values() if v[0].get("also")),
           "addition_files": sum(1 for v in index.values() if v[0].get("addition_file")),
           "pdf_links": sum(len(v[0]["reports"]) + len(v[0].get("also") or []) for v in index.values()),
           "active_codes": len(index), "active_with_report": len(index), "wanted_union": len(union),
           "wanted_with_outline": len(union & set(index)), "coverage": coverage,
           "missing": sorted(union - set(index)), DECIMAL_MARK: True, "index": index}
    own = LINK_LIST_HOSTS[netloc].get("own_list")
    if own:
        # The Active-program courses only the State's file names, the courses a read leaves out with their reason, and the
        # links that name an outline and open no file.
        out["links_without_file"] = own.links_without_file(listed.get("pages") or [], LINK_LIST_HOSTS[netloc]["outline"])
        out["listed"], out["listed_left"] = own.listed_courses(union, index, HERE)
        out["listed_left"] += [{"code": code, "title": v[0]["title"], "why": v[0]["why_unread"]}
                               for code, v in sorted(index.items()) if v[0].get("why_unread")]
    os.makedirs(OUT_DIR, exist_ok=True)
    path = os.path.join(OUT_DIR, "index_%s.json" % run)
    with open(path, "w") as f:
        json.dump(out, f, indent=1)
    print(json.dumps({k: out.get(k) for k in ("host", "page", "subject_pages", "stopped", "pages_not_200",
                                              "active_codes", "codes_with_also", "addition_files", "wanted_union",
                                              "wanted_with_outline", "coverage")}, indent=1))
    print("links whose text names no code: %d" % len(no_code))
    print("wrote", os.path.relpath(path, os.path.dirname(HERE)))
    return 0 if index and not listed.get("stopped") else 1


def write_pdf_list(url: str, page: dict, wanted: dict, loads: int) -> int:
    paged = urllib.parse.urlparse(url).netloc.lower() in PAGED_LIST_HOSTS
    files = paged_files(page.get("links") or [], url) if paged else None
    index = newest_per_code(files) if paged else pdf_list_index(page.get("links") or [], url)
    union = set().union(*wanted.values()) if wanted else set()
    coverage = {slug: {"courses": len(codes), "with_outline": sum(1 for c in codes if c in index)}
                for slug, codes in wanted.items()}
    run = os.environ.get("GITHUB_RUN_ID", "local")
    netloc = urllib.parse.urlparse(url).netloc.lower()
    out = {"run": run, "at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "url": url,
           "host": PDF_LIST_HOSTS.get(netloc), "kind": "pdf_list", "loads": loads,
           "page": {k: page.get(k) for k in ("status", "final_url", "access", "title")},
           "links_on_page": len(page.get("links") or []),
           "pdf_links": sum(len(v) for v in index.values()), "active_codes": len(index),
           "active_with_report": len(index), "wanted_union": len(union),
           "wanted_with_outline": len(union & set(index)), "coverage": coverage,
           "missing": sorted(union - set(index)), DECIMAL_MARK: True, "index": index}
    if paged:
        out.update(pdf_links=len(files), pages=page.get("pages"), newest_per_code=True,
                   files_without_code=[f["name"] for f in files if not f["code"]],
                   codes_with_older=sum(1 for v in index.values() if v[0].get("older")), files=files)
    os.makedirs(OUT_DIR, exist_ok=True)
    path = os.path.join(OUT_DIR, "index_%s.json" % run)
    with open(path, "w") as f:
        json.dump(out, f, indent=1)
    print(json.dumps({k: out.get(k) for k in ("host", "page", "pages", "links_on_page", "pdf_links", "active_codes",
                                              "codes_with_older", "wanted_union", "wanted_with_outline", "coverage")},
                     indent=1))
    print("wrote", os.path.relpath(path, os.path.dirname(HERE)))
    return 0 if index else 1


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--discover", default="")
    ap.add_argument("--index", default="")
    ap.add_argument("--pdf-list", "--link-list", dest="pdf_list", default="",
                    help="a page that links each course outline PDF (Step 2b), or a LINK_LIST_HOSTS list page (Step 2c)")
    ap.add_argument("--slugs", default="riverside_city,moreno_valley,norco")
    ap.add_argument("--report", default=REPORT_TITLE, help="title pattern of the report that prints the SLOs")
    ap.add_argument("--status", default=STATUS_KEEP, help="the status words a current outline carries (a pattern)")
    ap.add_argument("--client", default="", help="the college a row must be, where one host holds several (a pattern)")
    ap.add_argument("--delay", type=int, default=int(os.environ.get("CENSUS_DELAY_MS", "3000")))
    a = ap.parse_args(argv)
    if not (a.discover or a.index or a.pdf_list):
        ap.error("--discover URL, --index URL or --pdf-list URL")
    list_host = urllib.parse.urlparse(a.pdf_list).netloc.lower() if a.pdf_list else ""
    if a.pdf_list and list_host not in PDF_LIST_HOSTS and list_host not in LINK_LIST_HOSTS:
        ap.error("--pdf-list: %s is not in PDF_LIST_HOSTS or LINK_LIST_HOSTS" % a.pdf_list)
    slugs = [s for s in a.slugs.split(",") if s]
    # Two-part subjects key a search index only (write_index): the list pages read a link's text or a file's name.
    subjects = tuple(two_part_subjects(slugs)) if a.index else ()
    wanted = record_codes(slugs, True, subjects)

    from playwright.sync_api import sync_playwright  # runner only
    with sync_playwright() as p:
        browser = p.chromium.launch()
        probe = browser.new_page()
        ua = probe.evaluate("navigator.userAgent").replace("HeadlessChrome", "Chrome")
        probe.close()
        ctx = browser.new_context(user_agent=ua + " " + census.UA_SUFFIX, accept_downloads=False)
        reader = census.Reader(ctx.new_page(), ctx.request, a.delay)
        if a.pdf_list and list_host in LINK_LIST_HOSTS:
            listed = load_link_list(reader, a.pdf_list)
        elif a.pdf_list and list_host in PAGED_LIST_HOSTS:
            listed = load_paged_list(reader, a.pdf_list)
        elif a.pdf_list:
            listed = reader.load(a.pdf_list)
            if listed.get("status") == 200:
                # Every link, uncapped: the Reader keeps the first 1,500 and this page prints about 1,200.
                listed["links"] = reader.page.evaluate(ALL_LINKS_JS)
        elif a.index:
            searched = search_all(reader, a.index, a.delay)
        else:
            found = discover(reader, a.discover)
        browser.close()

    if a.pdf_list and list_host in LINK_LIST_HOSTS:
        return write_link_list(a.pdf_list, listed, wanted, reader.loads)
    if a.pdf_list:
        return write_pdf_list(a.pdf_list, listed, wanted, reader.loads)
    if a.index:
        return write_index(a.index, searched, wanted, reader.loads, a.report or REPORT_TITLE,
                           a.status or STATUS_KEEP, a.client, subjects)

    run = os.environ.get("GITHUB_RUN_ID", "local")
    listed = {norm_code(r["row"]) for r in (found.get("rows_at_load") or {}).get("rows", [])} - {None}
    out = {"run": run, "at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "loads": reader.loads,
           "wanted": {k: len(v) for k, v in wanted.items()},
           "wanted_union": len(set().union(*wanted.values())) if wanted else 0,
           "sample_rows_with_code": len(listed), "discover": found}
    os.makedirs(OUT_DIR, exist_ok=True)
    path = os.path.join(OUT_DIR, "discover_%s.json" % run)
    with open(path, "w") as f:
        json.dump(out, f, indent=1)
    print(json.dumps({k: out[k] for k in ("loads", "wanted", "wanted_union", "sample_rows_with_code")}, indent=1))
    print("report links at load:", (found.get("rows_at_load") or {}).get("count"),
          "after scroll:", found.get("rows_after_scroll"), "json calls:", len(found.get("calls_at_load") or []))
    print("wrote", os.path.relpath(path, os.path.dirname(HERE)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
