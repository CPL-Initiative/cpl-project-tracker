#!/usr/bin/env python3
"""Simple Syllabus read: each course's SLOs and objectives from one representative public syllabus (S785, #4409).

RULINGS. Sam, 2026-12-08, 2:06 PM PT (Courses chat): "Keep: read Simple Syllabus" for Cerritos College, SLOs at
confidence 80. 2:22 PM PT: "we really only need one representative syllabus for each course to grab the slos and
objectives." About 2:29 PM PT: "Keep: read Fresno City's library". The build asks are COBIx's notes on issue #4409.

WHAT IT READS. A Simple Syllabus tenant's public library, plain GETs, no sign-in, robots.txt first:
  /api2/doc-library-search?page=N&page_size=1000   the list; pages are 0-indexed, a page past the end echoes page 0
  /api2/term?page=N                                every term (50 a page; Fresno City has 52)
  /api2/doc-html/<code>                            one syllabus, server-rendered
For each course (subject + number) it keeps ONE syllabus: the newest term by start_date (Demo and Initial terms
ignored), then the lowest section, then the lowest doc code, and reads that one page only.

WHAT IT FILES. kb/course_outcomes/<tenant>_simplesyllabus/read_<run>_p<k>of<n>.json, the shape
kb/_course_outcomes_load.py reads: one row per course with its SLOs (`outcomes`) and objectives as printed, both
fingerprints, confidence 80 and the flag source_simple_syllabus_public. A course the college's loaded program records
name carries named_by [slug]; one they do not name carries college_from_file and the college, so the loader adds
not_in_program_records. The head lists the Active courses with no public syllabus (`gaps`), never dropped.
Privacy: the list's `editors` and the syllabus's Instructor section are never filed; rows carry only KEPT fields.

Sam's saves win: --saves names a JSON list of course keys a person saved SLOs for; those courses file no outcomes and
are listed in the head as "kept: Sam's save". kb_curation holds no course-SLO save field on 2026-12-08 (S785 read).

Usage (runner; this sandbox cannot reach simplesyllabus.com):
  python3 kb/_simple_syllabus_read.py --tenant cerritos --full
  python3 kb/_simple_syllabus_read.py --tenant fresnocitycollege --trial 5
  python3 kb/_simple_syllabus_read.py --tenant cerritos --probe CODE,CODE   heading outline only, for building fixtures
"""
from __future__ import annotations

import argparse
import hashlib
import html as htmllib
import importlib.util
import json
import math
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import course_key  # noqa: E402

OUT_DIR = os.path.join(HERE, "course_outcomes")
RECORDS = os.path.join(HERE, "program_requirements_college")
PAGE_SIZE = 1000
MAX_PAGES = 60
TERM_PAGES = 20
DELAY_MS = 400
FILE_CAP = 4 * 1024 * 1024
CONFIDENCE = 80
FLAG = "source_simple_syllabus_public"
# course_outcomes.source_kind admits course_outline, catalog and other only (its check constraint); a syllabus
# is "other", and source_system "simple_syllabus" names it (S785: the first load stopped with HTTP 400 on "syllabus").
SOURCE_KIND = "other"
RULING = "Sam, 2026-12-08: 2:06 PM PT (Cerritos), 2:22 PM PT (one representative syllabus), ~2:29 PM PT (Fresno City)"

# One row per tenant: the college's program records folder and the titles that are no course.
TENANTS = {
    "cerritos": {"slug": "cerritos", "college": "Cerritos College"},
    "fresnocitycollege": {"slug": "fresno_city", "college": "Fresno City College"},
}
NOT_A_COURSE = re.compile(r"\b(test|sandbox|pro\s*-?\s*dev)\b", re.I)
IGNORED_TERMS = re.compile(r"^\s*(demo term|initial term\b)", re.I)
TITLE = re.compile(r"^(?P<subject>.+?)\s+(?P<number>\S+)\s+(?P<section>\d{4,6})(?:-[A-Z0-9]+)?$", re.I)
KEPT = ("code", "code_printed", "course_key", "title", "term_name", "term_start", "section", "doc_code",
        "syllabi_for_course", "report", "status", "source_kind", "heading", "lead", "outcomes", "shape", "fingerprint",
        "maps_to", "objectives", "objectives_heading", "objectives_lead", "objectives_fingerprint", "named_by",
        "college", "college_from_file", "match", "confidence", "flags", "why_none", "note", "privacy_cut")
PERSON_HEAD = re.compile(r"instructor|faculty|contact|office|professor|teacher", re.I)
EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")


def _load(name: str, file: str):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


# ── Keys ────────────────────────────────────────────────────────────────────────────────────────────────────────
def parse_title(title: str) -> dict | None:
    """"A&P 120 32859" -> subject, number, section; None for a test, sandbox or ProDev title or one that does not
    parse. A section with a suffix ("ART 6H 28363-X") keeps subject and number from the end."""
    t = " ".join(str(title or "").split())
    if not t or NOT_A_COURSE.search(t):
        return None
    m = TITLE.match(t)
    if not m:
        return None
    return {"subject": m.group("subject"), "number": m.group("number"), "section": m.group("section")}


def raw_of(subject: str, number: str) -> str | None:
    """The Commons raw key of a printed subject and number: "&" dropped from the subject (A&P 120 -> AP120), "."
    dropped from the number (AED 22.06 -> AED2206), then course_key.raw_key."""
    return course_key.raw_key("%s%s" % (subject.replace("&", ""), number.replace(".", "")))


def record_codes(slug: str) -> set[str]:
    """Every course code the college's loaded program records name (the regex kb/_laccd_elumen_read.py's Active
    reads them with)."""
    raw = set()
    folder = os.path.join(RECORDS, slug, "records")
    for name in sorted(os.listdir(folder)) if os.path.isdir(folder) else []:
        if name.endswith(".json"):
            text = json.dumps((json.load(open(os.path.join(folder, name))) or {}).get("record") or {})
            raw |= set(re.findall(r'"(?:code|course_code|course)"\s*:\s*"([^"]+)"', text))
    return raw


def record_college(slug: str) -> str | None:
    folder = os.path.join(RECORDS, slug, "records")
    for name in sorted(os.listdir(folder)) if os.path.isdir(folder) else []:
        if name.endswith(".json"):
            got = (json.load(open(os.path.join(folder, name))) or {}).get("college")
            if got:
                return got
    return None


class Join:
    """The record code a library course joins to: course_key's fold where it is unambiguous at the college across
    both sources (the records and the library), else the raw key."""

    def __init__(self, record_raw: dict[str, str], library_raw: set[str]):
        self.keyer = course_key.Keyer(set(record_raw), library_raw)
        self.by_key = {}
        for raw, code in sorted(record_raw.items()):
            self.by_key.setdefault(self.keyer.key(raw), code)

    def key(self, raw: str | None) -> str | None:
        return self.keyer.key(raw)

    def record(self, raw: str | None) -> str | None:
        return self.by_key.get(self.keyer.key(raw)) if raw else None


# ── Choosing one syllabus per course ────────────────────────────────────────────────────────────────────────────
def term_starts(terms: list[dict]) -> dict:
    """term id -> start_date (ISO text), Demo and Initial terms left out."""
    out = {}
    for t in terms:
        if IGNORED_TERMS.match(str(t.get("name") or "")):
            continue
        tid = t.get("entity_id") or t.get("id")
        if tid is not None:
            out[str(tid)] = str(t.get("start_date") or "")
    return out


def choose(items: list[dict], starts: dict) -> dict[str, dict]:
    """raw key -> the one representative syllabus: newest term start, then lowest section, then lowest doc code.
    Each kept item gains parsed, raw and the count of syllabi for its course."""
    groups: dict[str, list] = {}
    for it in items:
        if it.get("visibility") != "general_public" or it.get("family_name") != "syllabus":
            continue
        p = parse_title(it.get("title"))
        tid = str(it.get("term_id"))
        if not p or tid not in starts:
            continue
        raw = raw_of(p["subject"], p["number"])
        if raw:
            groups.setdefault(raw, []).append(dict(it, parsed=p, raw=raw, term_start=starts[tid]))
    out = {}
    for raw, its in groups.items():
        its.sort(key=lambda x: (int(x["parsed"]["section"]), str(x.get("code"))))
        its.sort(key=lambda x: x["term_start"] or "", reverse=True)   # stable: newest term first, ties as above
        out[raw] = dict(its[0], syllabi_for_course=len(its))
    return out


# ── Reading a syllabus page ─────────────────────────────────────────────────────────────────────────────────────
SLO_WORDS = re.compile(r"student\s+learning\s+outcomes?", re.I)
OBJ_WORDS = re.compile(r"(course\s+)?objectives?\b", re.I)
CONTINUED = re.compile(r"\bcontinued\b", re.I)
HEAD_TAG = re.compile(r"<h([1-6])\b[^>]*>(.*?)</h\1\s*>", re.I | re.S)
TAG = re.compile(r"<[^>]+>")
LI = re.compile(r"<li\b[^>]*>(.*?)</li\s*>", re.I | re.S)
BREAK = re.compile(r"<\s*(br|/p|/div|/li|/h[1-6]|/tr)\b[^>]*>", re.I)


def text_of(fragment: str) -> str:
    t = htmllib.unescape(TAG.sub(" ", fragment or ""))
    return " ".join(t.replace("\xa0", " ").split())


def lines_of(fragment: str) -> list[str]:
    t = BREAK.sub("\n", fragment or "")
    t = htmllib.unescape(TAG.sub(" ", t)).replace("\xa0", " ")
    return [" ".join(x.split()) for x in t.split("\n") if x.strip()]


def headings(page: str) -> list[dict]:
    """Every <h1>-<h6> in order: level, text, start and end offsets."""
    return [{"level": int(m.group(1)), "text": text_of(m.group(2)), "start": m.start(), "end": m.end()}
            for m in HEAD_TAG.finditer(page or "")]


def section(page: str, words: re.Pattern, exclude: re.Pattern | None = None) -> tuple[str | None, str]:
    """The heading text and the HTML under the first heading whose words match, up to the next heading of the same or
    a higher level; (None, "") when no heading matches."""
    hs = headings(page)
    for i, h in enumerate(hs):
        if words.search(h["text"]) and not (exclude and exclude.search(h["text"])):
            end = len(page)
            for nxt in hs[i + 1:]:
                if nxt["level"] <= h["level"]:
                    end = nxt["start"]
                    break
            body = page[h["end"]:end]
            # A section the page carries on under its own "... Continued" heading (Fresno's HIST 23) is the same list.
            for j, c in enumerate(hs[i + 1:], i + 1):
                if words.search(c["text"]) and CONTINUED.search(c["text"]):
                    cend = len(page)
                    for nxt in hs[j + 1:]:
                        if nxt["level"] <= c["level"]:
                            cend = nxt["start"]
                            break
                    body += "\n" + page[c["end"]:cend]
            return h["text"], body
    return None, ""


MARKER = re.compile(r"(?<![\w.,])(\d{1,2})[.)](?=[\s?\xa0]|$|[A-Z])")
MARK_ONLY = re.compile(r"^\(?[A-Za-z0-9]{1,2}[.)]$")
BULLET = re.compile(r"\s*[\u2022\u25cf\u25aa\u2023]\s*")
PART_LABEL = re.compile(r"\s+Part\s+\d+\s*:?\s*$", re.I)
JUNK_Q = re.compile(r"\?(?=[A-Za-z0-9(])|(?<=[.;:])\?+(?=\s|$)|(?<=\s)\?+(?=\s)")


def tidy(item: str) -> str:
    """Collapse whitespace and drop the stray "?" Fresno's editor leaves for a non-breaking space ("style?and"); a "?"
    that ends a question stays."""
    return re.sub(r"(?<=[.;:])\s+\?+$", "", " ".join(JUNK_Q.sub(" ", item).split()))


def numbered(text: str) -> list[str]:
    """Items split at a run of item numbers printed inline ("1. ... 2. ... 3. ..."): a marker counts only when it is
    the next number of the run, or a 1 that starts a new run (a second part). Each item keeps its marker."""
    cuts, want = [], 1
    for m in MARKER.finditer(text):
        n = int(m.group(1))
        if n == want or (n == 1 and cuts):
            cuts.append(m.start())
            want = n + 1
    if len(cuts) < 2:
        return []
    out = [tidy(text[a:b]) for a, b in zip(cuts, cuts[1:] + [len(text)])]
    # A run that restarts at 1 is a second part: the part's label ("Part 2") printed before it is no part of the item
    # it follows.
    return [PART_LABEL.sub("", x) if i + 1 < len(out) and MARKER.match(out[i + 1]).group(1) == "1" else x
            for i, x in enumerate(out)]


def items_of(fragment: str) -> list[str]:
    """The items printed under a heading: <li> items where the section has them; else a run of inline item numbers
    (numbered); else one item per line. Each kept as printed, marker included."""
    lis, held = [], None
    for x in (tidy(text_of(x)) for x in LI.findall(fragment or "")):
        if MARK_ONLY.match(x):
            held = x            # a list that prints its letter in one item and the text in the next (CA 55)
            continue
        if LETTER.search(x):
            lis.append("%s %s" % (held, x) if held else x)
        held = None
    if lis:
        return lis
    lines = lines_of(fragment)
    if not lines:
        return []
    split = numbered(" ".join(lines))
    if split:
        return [x for x in split if LETTER.search(x)]
    joined = " ".join(lines)
    if len(BULLET.findall(joined)) >= 2:
        parts = [tidy(x) for x in BULLET.split(joined)]
        return [x for x in parts if LETTER.search(x)]
    return [tidy(x) for x in lines if LETTER.search(x)]


LETTER = re.compile(r"[^\W\d_]")


# Privacy (S785 full read): a section-schedule block printed under an outcome heading files the section's Title,
# Section #, Instructor, meeting days and room (Fresno's FM 19 and MKTG 19), a "Teacher:" label trails an item (RN 35B),
# and a policy line names a staff member with her address (Cerritos ADN 220). An item is cut at the first such label;
# once a schedule block starts, nothing after it in that section is kept; an item that carries an email address or
# names a person by title is dropped. person_free() is the filer's hard stop for anything that slips past.
SCHEDULE = re.compile(r"\s*\b(Title|Section\s*#|Instructor|Meeting Days(?:/Times)?|Start Date|Census Date)\s*[:#]", re.I)
CONTACT = re.compile(r"\s*\b(Teacher|Professor|Faculty|E-?mail|Phone|Office(?:\s+Hours)?|End Date|Term|Room)\s*:",
                     re.I)
TITLED_NAME = re.compile(r"\b(Mr|Ms|Mrs|Dr)\.\s+[A-Z][a-z]+")


def clean_items(items: list[str]) -> tuple[list[str], int]:
    """The items with schedule and contact text removed, and how many items were dropped or cut."""
    out, touched = [], 0
    for x in items:
        if EMAIL.search(x) or TITLED_NAME.search(x):
            touched += 1
            continue
        m = SCHEDULE.search(x)
        if m:
            head = x[:m.start()].strip()
            touched += 1
            if LETTER.search(head):
                out.append(head)
            touched += len(items) - items.index(x) - 1
            break
        c = CONTACT.search(x)
        if c:
            touched += 1
            x = x[:c.start()].strip()
        if LETTER.search(x):
            out.append(x)
    return out, touched


def person_free(rows: list[dict]) -> None:
    """Refuse to file a read whose items carry an email address, a schedule or contact label, or a titled name."""
    for r in rows:
        for x in (r.get("outcomes") or []) + (r.get("objectives") or []):
            if EMAIL.search(x) or SCHEDULE.search(x) or TITLED_NAME.search(x) or re.search(
                    r"\b(Instructor|Teacher|Professor)\s*:", x, re.I):
                raise SystemExit("PRIVACY STOP: %s files %r" % (r.get("code_printed"), x[:80]))


def read_page(page: str) -> dict:
    """SLOs and objectives as printed. An objectives heading that also names outcomes is not the objectives."""
    slo_head, slo_html = section(page, SLO_WORDS)
    obj_head, obj_html = section(page, OBJ_WORDS, exclude=SLO_WORDS)
    slos, n1 = clean_items(items_of(slo_html))
    objs, n2 = clean_items(items_of(obj_html))
    return {"heading": slo_head, "outcomes": slos, "objectives_heading": obj_head, "objectives": objs,
            "privacy_cut": n1 + n2}


def fingerprint(items: list[str]) -> str:
    return hashlib.md5(json.dumps(items, ensure_ascii=False).encode()).hexdigest()


# ── HTTP ────────────────────────────────────────────────────────────────────────────────────────────────────────
class Reader:
    """robots.txt first (redirect followed), a delay before each call, the census's user agent, GETs to the tenant's
    public /api2/ paths only. Retries a 5xx or a dropped call twice."""

    def __init__(self, tenant: str, delay_ms: int = DELAY_MS, opener=None, sleep=time.sleep):
        self.host = "%s.simplesyllabus.com" % tenant
        self.base = "https://" + self.host
        self.delay, self.open, self.sleep = delay_ms / 1000.0, opener or self._urlopen, sleep
        self.robots, self.calls, self.census = None, 0, None

    def _ua(self) -> str:
        if self.census is None:
            self.census = _load("program_source_census", "_program_source_census.py")
        return self.census.UA_SUFFIX

    def _urlopen(self, url: str):
        req = urllib.request.Request(url, headers={"User-Agent": self._ua(), "Accept": "*/*"})
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                return r.status, r.read()
        except urllib.error.HTTPError as e:
            return e.code, e.read() or b""

    def _guard(self, url: str):
        p = urllib.parse.urlparse(url)
        if p.netloc.lower() != self.host or not (p.path.startswith("/api2/") or p.path == "/robots.txt"):
            raise SystemExit("refused: %s is not the tenant's public API" % url)

    def robots_ok(self, url: str) -> bool:
        if self.robots is None:
            try:
                status, body = self.open(self.base + "/robots.txt")
                self.robots = body.decode("utf-8", "replace") if status == 200 else ""
            except Exception:
                self.robots = ""
            if self.census is None:
                self.census = _load("program_source_census", "_program_source_census.py")
        return self.census.robots_allows(self.robots or None, url)

    def get(self, path: str) -> tuple[int | None, bytes]:
        url = self.base + path
        self._guard(url)
        if not self.robots_ok(url):
            return None, b"robots.txt disallows"
        status, body = None, b""
        for attempt in range(3):
            self.sleep(self.delay * (1 + 2 * attempt))
            self.calls += 1
            try:
                status, body = self.open(url)
            except Exception as exc:
                status, body = None, str(exc).encode()[:200]
            if status is not None and status < 500:
                break
        return status, body

    def get_json(self, path: str):
        status, body = self.get(path)
        try:
            return status, (json.loads(body.decode("utf-8")) if status == 200 else None)
        except ValueError:
            return status, None


def list_all(reader, log=print) -> tuple[list[dict], dict]:
    """Every library item, deduplicated by code. Pages start at 0; the walk stops on a short page or a page that
    answers with another page number (past the end the host echoes page 0). The distinct count must equal a
    pagination.total the walk saw (the total can move during a read), else the read stops loudly."""
    seen, out, totals = set(), [], []
    meta = {"pages": 0, "stopped": None, "listed": 0, "repeats": 0}
    for page in range(MAX_PAGES):
        status, payload = reader.get_json("/api2/doc-library-search?page=%d&page_size=%d" % (page, PAGE_SIZE))
        if status != 200 or not isinstance(payload, dict):
            meta["stopped"] = "page %d answered %s" % (page, status)
            break
        pg = payload.get("pagination") or {}
        if pg.get("page") is not None and int(pg["page"]) != page:
            meta["stopped"] = "page %d answered as page %s (past the end)" % (page, pg.get("page"))
            break
        meta["pages"] = page + 1
        if pg.get("total") is not None:
            totals.append(int(pg["total"]))
        got = [x for x in payload.get("items") or [] if isinstance(x, dict)]
        meta["listed"] += len(got)
        for it in got:
            if it.get("code") in seen:
                meta["repeats"] += 1
                continue
            seen.add(it.get("code"))
            out.append({k: it.get(k) for k in ("code", "title", "sub_title", "term_name", "term_id", "visibility",
                                               "family_name")})   # editors never kept
        returned = pg.get("returned", len(got))
        if returned < (pg.get("page_size") or PAGE_SIZE) or not got:
            meta["stopped"] = "page %d returned %d" % (page, returned)
            break
    meta["totals"] = sorted(set(totals))
    if totals and len(out) not in set(totals):
        raise SystemExit("LIST INCOMPLETE: %d distinct codes, pagination.total read %s" % (len(out), meta["totals"]))
    return out, meta


def terms_all(reader) -> list[dict]:
    """Every term, reading /api2/term pages until a page adds none."""
    seen, out = set(), []
    for page in range(TERM_PAGES):
        status, payload = reader.get_json("/api2/term?page=%d" % page)
        items = (payload or {}).get("items") if isinstance(payload, dict) else None
        new = 0
        for t in items or []:
            tid = str(t.get("entity_id") or t.get("id"))
            if tid not in seen:
                seen.add(tid)
                new += 1
                out.append({k: t.get(k) for k in ("entity_id", "name", "start_date", "end_date")})
        if status != 200 or not new:
            break
    return out


# ── Rows ────────────────────────────────────────────────────────────────────────────────────────────────────────
def row_of(it: dict, page: dict | None, status, tenant: str, join: Join, college: str, saved: set) -> dict:
    cfg = TENANTS[tenant]
    p = it["parsed"]
    code_printed = "%s %s" % (p["subject"], p["number"])
    rec = join.record(it["raw"])
    row = {"code": rec or code_printed, "code_printed": code_printed, "course_key": join.key(it["raw"]),
           "title": it.get("sub_title"), "term_name": it.get("term_name"), "term_start": it.get("term_start"),
           "section": p["section"], "doc_code": it.get("code"), "syllabi_for_course": it.get("syllabi_for_course"),
           "report": "https://%s.simplesyllabus.com/api2/doc-html/%s" % (tenant, it.get("code")), "status": status,
           "source_kind": SOURCE_KIND, "lead": None, "maps_to": None, "objectives_lead": None,
           "match": "code" if rec else "none", "confidence": CONFIDENCE, "flags": [FLAG], "why_none": None,
           "note": None}
    if rec:
        row.update(named_by=[cfg["slug"]], college=college)
    else:
        row.update(named_by=[], college=college, college_from_file=True)
    page = page or {"heading": None, "outcomes": [], "objectives_heading": None, "objectives": []}
    slos, objs = page["outcomes"], page["objectives"]
    if join.key(it["raw"]) in saved or it["raw"] in saved:
        slos, objs = [], []
        row["note"] = "kept: Sam's save"
        row["why_none"] = "a person saved this course's SLOs; Sam's saves win over loads"
    row.update(heading=page["heading"], outcomes=slos,
               shape="list" if len(slos) > 1 else ("paragraph" if slos else "none"),
               fingerprint=fingerprint(slos) if slos else None, objectives_heading=page["objectives_heading"],
               objectives=objs, objectives_fingerprint=fingerprint(objs) if objs else None,
               privacy_cut=page.get("privacy_cut", 0))
    if status != 200:
        row["note"] = "the syllabus answered HTTP %s" % status
    elif not slos and not objs and not row["why_none"]:
        row["note"] = "no SLO section on the representative syllabus; none borrowed from another section or term"
    return {k: row[k] for k in KEPT if k in row}


def gaps_of(record_raw: dict[str, str], join: Join, chosen: dict) -> list[str]:
    have = {join.key(r) for r in chosen}
    return sorted({code for raw, code in record_raw.items() if join.key(raw) not in have})


def summarize(rows: list[dict]) -> dict:
    return {"read": len(rows), "with_slos": sum(1 for r in rows if r.get("outcomes")),
            "with_objectives": sum(1 for r in rows if r.get("objectives")),
            "slo_items": sum(len(r.get("outcomes") or []) for r in rows),
            "objective_items": sum(len(r.get("objectives") or []) for r in rows),
            "in_program_records": sum(1 for r in rows if r.get("named_by")),
            "not_in_program_records": sum(1 for r in rows if not r.get("named_by")),
            "not_200": sum(1 for r in rows if r.get("status") != 200),
            "kept_sams_save": sum(1 for r in rows if r.get("note") == "kept: Sam's save"),
            "privacy_cut_items": sum(r.get("privacy_cut") or 0 for r in rows)}


def head_of(run: str, tenant: str, meta: dict, terms: int, gaps: list[str], record_count: int) -> dict:
    cfg = TENANTS[tenant]
    return {"run": run, "road": "simple_syllabus_public", "host": "https://%s.simplesyllabus.com" % tenant,
            "system": "simple_syllabus", "source_kind": SOURCE_KIND, "slugs": cfg["slug"], "tenant": tenant,
            "collects": ["slo", "objective"], "ruling": RULING, "confidence": CONFIDENCE, "flag": FLAG,
            "choice": "one syllabus per course: newest term start_date, then lowest section, then lowest doc code",
            "list": meta, "terms_read": terms, "active_courses": record_count, "gaps": {"count": len(gaps),
            "why": "Active-program courses with no public syllabus in any term: they stay stuck, never dropped",
            "codes": gaps}, "rows_recall": "bypassed (Sam, 2026-11-28, r-slo-gates-to-bars-restart-nightly-sam-2026-11-28)",
            "kept_fields": list(KEPT)}


def split_rows(rows: list[dict], cap: int = FILE_CAP) -> list[list[dict]]:
    size = len(json.dumps(rows, ensure_ascii=False, indent=1).encode())
    n = max(1, math.ceil(size / cap))
    return [rows[i::n] for i in range(n)]


def now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def file_read(run: str, rows: list[dict], head: dict, folder: str) -> list[str]:
    person_free(rows)
    parts, paths = split_rows(rows), []
    os.makedirs(folder, exist_ok=True)
    for i, part in enumerate(parts, 1):
        path = os.path.join(folder, "read_%s_p%dof%d.json" % (run, i, len(parts)))
        obj = {**head, "part": i, "of": len(parts), "slice": len(part), "at": now(), "complete": True,
               "summary": summarize(part), "rows": part}
        with open(path, "w") as f:
            json.dump(obj, f, indent=1, ensure_ascii=False)
            f.write("\n")
        paths.append(path)
    return paths


def build(tenant: str, items: list[dict], terms: list[dict], pages: dict, statuses: dict, saved: set,
          record_raw: dict[str, str] | None = None, college: str | None = None) -> tuple[list[dict], list[str], dict]:
    """The rows, the gaps and the choice, from a list, the terms and the read pages (doc code -> HTML)."""
    cfg = TENANTS[tenant]
    if record_raw is None:
        record_raw = {}
        for c in record_codes(cfg["slug"]):
            r = course_key.raw_key(c.replace("&", ""))
            if r:
                record_raw.setdefault(r, c)
    college = college or record_college(cfg["slug"]) or cfg["college"]
    chosen = choose(items, term_starts(terms))
    join = Join(record_raw, set(chosen))
    rows = []
    for raw in sorted(chosen):
        it = chosen[raw]
        html = pages.get(it.get("code"))
        rows.append(row_of(it, read_page(html) if html is not None else None, statuses.get(it.get("code")), tenant,
                           join, college, saved))
    return rows, gaps_of(record_raw, join, chosen), chosen


def probe_outline(page: str) -> list[dict]:
    """The heading outline of a page with each heading's item count: no body text, so no instructor's name or address
    is printed (for building fixtures)."""
    out = []
    for h in headings(page):
        text = "[instructor or contact heading]" if PERSON_HEAD.search(h["text"]) else EMAIL.sub("[email]", h["text"])
        out.append({"level": h["level"], "text": text[:80]})
    blocks = sorted(set(re.findall(r'data-block-name="([^"]+)"', page or "")))
    r = read_page(page)
    return out + [{"blocks": blocks, "slo_heading": r["heading"], "slos": len(r["outcomes"]),
                   "obj_heading": r["objectives_heading"], "objectives": len(r["objectives"])}]


FIXTURES = os.path.join(os.path.dirname(HERE), "tests", "fixtures", "simple_syllabus")


def fixture_page(page: str) -> str:
    """A fixture of one syllabus: its outcome and objective sections verbatim with their headings, in printed order,
    behind a placeholder Instructor section. No other section is kept, so no instructor's name or address is filed."""
    hs, parts = headings(page), []
    for i, h in enumerate(hs):
        if SLO_WORDS.search(h["text"]) or OBJ_WORDS.search(h["text"]):
            end = len(page)
            for nxt in hs[i + 1:]:
                if nxt["level"] <= h["level"]:
                    end = nxt["start"]
                    break
            parts.append(EMAIL.sub("[email]", page[h["start"]:end]))
    return ("<html><body>\n<h2>Instructor</h2><p>[removed]</p>\n" + "\n".join(parts) +
            "\n<h2>Course Description</h2><p>[removed]</p>\n</body></html>\n")


def write_fixtures(reader, tenant: str, codes: list[str]) -> None:
    """Saved responses for tests/simple_syllabus_read_test.py: the outcome sections of each doc, every term page, and
    list page 0's pagination with its first 25 items (editors never kept)."""
    os.makedirs(FIXTURES, exist_ok=True)
    for code in codes:
        status, body = reader.get("/api2/doc-html/%s" % code)
        with open(os.path.join(FIXTURES, "%s_%s.html" % (tenant, code)), "w") as f:
            f.write(fixture_page(body.decode("utf-8", "replace")) if status == 200 else "")
    for page in range(TERM_PAGES):
        status, payload = reader.get_json("/api2/term?page=%d" % page)
        items = (payload or {}).get("items") if isinstance(payload, dict) else None
        keep = {"pagination": (payload or {}).get("pagination"),
                "items": [{k: t.get(k) for k in ("entity_id", "name", "start_date", "end_date")} for t in items or []]}
        with open(os.path.join(FIXTURES, "%s_terms_p%d.json" % (tenant, page)), "w") as f:
            json.dump(keep, f, indent=1)
        if status != 200 or not items or page >= 3:
            break
    status, payload = reader.get_json("/api2/doc-library-search?page=0&page_size=%d" % PAGE_SIZE)
    keep = {"pagination": (payload or {}).get("pagination"),
            "items": [{k: it.get(k) for k in ("code", "title", "sub_title", "term_name", "term_id", "visibility",
                                              "family_name")} for it in ((payload or {}).get("items") or [])[:25]]}
    with open(os.path.join(FIXTURES, "%s_list_p0_head.json" % tenant), "w") as f:
        json.dump(keep, f, indent=1)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--tenant", required=True, choices=sorted(TENANTS))
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--full", action="store_true")
    g.add_argument("--trial", type=int)
    g.add_argument("--probe", help="comma list of doc codes: print each page's heading outline, file nothing")
    g.add_argument("--fixtures", help="comma list of doc codes: write test fixtures (outcome sections only)")
    ap.add_argument("--saves", help="JSON list of course keys a person saved SLOs for")
    ap.add_argument("--delay", type=int, default=DELAY_MS)
    ap.add_argument("--run", default=os.environ.get("GITHUB_RUN_ID", ""))
    a = ap.parse_args(argv)
    reader = Reader(a.tenant, a.delay)
    if a.probe:
        for code in a.probe.split(","):
            status, body = reader.get("/api2/doc-html/%s" % code.strip())
            print(json.dumps({"code": code, "status": status,
                              "outline": probe_outline(body.decode("utf-8", "replace"))}, ensure_ascii=False))
        return 0
    if a.fixtures:
        write_fixtures(reader, a.tenant, [c.strip() for c in a.fixtures.split(",")])
        return 0
    if not re.fullmatch(r"\d{6,}", a.run or ""):
        raise SystemExit("a numeric run id of 6 or more digits is required (course_outcomes.read_run is bigint)")
    saved = set(json.load(open(a.saves))) if a.saves else set()
    items, meta = list_all(reader)
    terms = terms_all(reader)
    print("listed %d distinct codes over %d pages (%s); %d terms" % (len(items), meta["pages"], meta["stopped"],
                                                                     len(terms)), flush=True)
    chosen = choose(items, term_starts(terms))
    codes = [chosen[r]["code"] for r in sorted(chosen)]
    if a.trial:
        codes = codes[:a.trial]
    pages, statuses = {}, {}
    for i, code in enumerate(codes, 1):
        status, body = reader.get("/api2/doc-html/%s" % code)
        statuses[code] = status
        if status == 200:
            pages[code] = body.decode("utf-8", "replace")
        if i % 100 == 0:
            print("read %d of %d syllabi" % (i, len(codes)), flush=True)
    if a.trial:
        keep = set(codes)
        items = [it for it in items if it.get("code") in keep]
    rows, gaps, _ = build(a.tenant, items, terms, pages, statuses, saved)
    record_count = len({course_key.raw_key(c.replace("&", "")) for c in record_codes(TENANTS[a.tenant]["slug"])})
    head = head_of(a.run, a.tenant, meta, len(terms), [] if a.trial else gaps, record_count)
    if a.trial:
        head["trial"] = a.trial
    folder = os.path.join(OUT_DIR, "%s_simplesyllabus" % a.tenant + ("_trial" if a.trial else ""))
    paths = file_read(a.run, rows, head, folder)
    s = summarize(rows)
    print("filed %s: %s; gaps %d" % (", ".join(os.path.relpath(p, HERE) for p in paths), json.dumps(s), len(gaps)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
