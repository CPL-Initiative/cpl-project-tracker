#!/usr/bin/env python3
"""Course outline census: where each college's course outlines of record open.

Sam, 2026-10-12, in chat to S372 (cpl_memory sam-capture-cor-system-link-2026-10-12):
"I want to adjust our procedures to capture also the system link to the colleges'
course outlines of record (CORs). These are the curriculum management systems (CMS)
such as Elumen, CurriQunet, CourseDog, CourseLeaf, Web CMS... These will allow us to
harvest the course student learning outcomes (SLOs) which we can use to match skills
harvested for industry certs. It will also support the faculty assessment process of
CPL."

This pass reads pages only, makes no model call and writes nothing to the database.
For each college in program_source_registry it starts from the catalog address, the
census's cms_public_view link and the homepage; follows up to three pages whose link
names curriculum or course outlines; collects every link into a curriculum management
host; and opens each such host's page, recording which system it is, whether it opens
to the public or asks for a sign-in, and whether a page it reached prints student
learning outcomes. The registry's own cms_public_view is the census's first CMS link,
whatever it was (49 of 118 on 2026-10-12, a mix of catalogs, one outline and a sign-in
page), so this pass reads past it.

Output: kb/course_outline_census/census_<run>.json, one row per college with every
host it met and the evidence. Where it lands in the registry waits on Sam's Open Asks
Sheet 70 card 1. It uses the program source census's polite Reader (robots first, a
delay before every load).

Usage (runner): python3 kb/_course_outline_census.py [--limit N] [--only TEXT[,TEXT...]]
       python3 kb/_course_outline_census.py --probe [--only TEXT]   (probe_<run>.json)
--only keeps the colleges whose name holds any of its comma-separated parts, so one run
rechecks several colleges (S683: the three catalog hosts, catalog.nocccd.edu, .gcccd.edu
and .swccd.edu, answered plain requests again on 2026-11-18).
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(HERE, "course_outline_census")

_spec = importlib.util.spec_from_file_location(
    "public_outline_reports", os.path.join(HERE, "public_outline_reports.py"))
public_reports = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(public_reports)
_spec = importlib.util.spec_from_file_location(
    "program_source_census", os.path.join(HERE, "_program_source_census.py"))
census = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(census)

# A course outline system by its host or path. CourseLeaf keeps its curriculum
# module (CIM) on the college's own catalog host under /courseadmin/; Governet's
# older CurricUNET lives on curricunet.com, its META product on curriqunet.com.
COR_SYSTEMS = [
    ("curriqunet", re.compile(r"curriqunet\.com", re.I)),
    ("curricunet", re.compile(r"curricunet\.com|governet", re.I)),
    ("elumen", re.compile(r"elumenapp\.com", re.I)),
    ("coursedog", re.compile(r"coursedog\.com", re.I)),
    ("courseleaf_cim", re.compile(r"/courseadmin\b|/cim/", re.I)),
    ("kuali", re.compile(r"kuali\.co", re.I)),
    ("webcms", re.compile(r"webcms", re.I)),
]
CURRICULUM_LINK = re.compile(
    r"course outlines?|outlines? of record|\bCORs?\b|curriculum (committee|management|"
    r"inventory|office|database|resources)|curricunet|curriqunet|elumen|webcms|coursedog",
    re.I)
SIGN_IN_URL = re.compile(r"login|log-in|signin|sign-in|/sso|saml|adfs|okta|/auth\b|cas/login", re.I)
SIGN_IN_TEXT = re.compile(r"\b(sign in|log in|login|single sign-on|password)\b", re.I)
SLO_TEXT = re.compile(
    r"student learning outcomes?|course learning outcomes?|\bSLOs?\b|"
    r"upon (successful )?completion of (this|the) course", re.I)
OUTLINE_TEXT = re.compile(r"course outline|outline of record|search (for )?courses|course search", re.I)

CURRICULUM_PATH = re.compile(r"curricul|course-outline|outlines?-of-record|/cor(s)?(/|$|\.)", re.I)
LOC = re.compile(r"<loc>\s*([^<\s]+)\s*</loc>", re.I)

MAX_CURRICULUM_PAGES = 3
MAX_HOSTS = 3

# A college's outline host that its own pages do not lead the census to, with one public outline as the start, so
# the census reads that outline (S689). City College of San Francisco's www.ccsf.edu answered 403 behind Cloudflare
# (census run 38305389870, none_found); its CurricUNET host answers anonymous requests, and AAPS 100's report 28
# prints STUDENT LEARNING OUTCOMES (COBIx on #3533, comment 7015803401, checked 2026-11-19).
COR_SEEDS = {
    "City College of San Francisco": (
        "https://ccsf.curricunet.com/DynamicReports/AllFieldsReportByEntity/15634?entityType=Course&reportId=28",
        "COBIx on #3533, comment 7015803401"),
}


def system_of(url: str) -> str | None:
    """The course outline system an address points into, if any."""
    for name, pat in COR_SYSTEMS:
        if pat.search(url or ""):
            return name
    return None


def host_key(url: str) -> str:
    """One entry per system host; CourseLeaf's CIM is keyed by host and path."""
    p = urllib.parse.urlparse(url or "")
    host = p.netloc.lower()
    if system_of(url) == "courseleaf_cim":
        return host + "/courseadmin"
    return host


def is_sign_in(page: dict) -> bool:
    """A page that asks for a sign-in: its address, or a short page naming one
    with a password field."""
    final = page.get("final_url") or page.get("url") or ""
    if SIGN_IN_URL.search(urllib.parse.urlparse(final).path + "?" + urllib.parse.urlparse(final).query):
        return True
    html = (page.get("html") or "").lower()
    has_password = 'type="password"' in html or "type='password'" in html
    body = page.get("body") or ""
    return has_password and bool(SIGN_IN_TEXT.search((page.get("title") or "") + " " + body[:1500]))


def access_of(page: dict) -> str:
    """public, sign_in, refused (robots or 401/403) or unreached."""
    if page.get("access") == "robots_disallow":
        return "refused"
    status = page.get("status")
    if status is None:
        return "unreached"
    if status in (401, 403):
        return "refused"
    if is_sign_in(page) and not any(STRONG_LINK.search(a.get("href") or "") for a in page.get("links") or []):
        # curriQunet's dashboard carries a sign-in form beside a public list of course
        # outline reports (probe run 38302465625: RCCD, SDCCD, Chaffey, Cuesta), so a
        # page that links one course's outline or report is public.
        return "sign_in"
    if status >= 400:
        return "unreached"
    return "public"


def curriculum_links(page: dict, site: str) -> list[str]:
    """Links whose words name curriculum or outlines, on the college's own site."""
    out = []
    for a in page.get("links") or []:
        href, text = a.get("href") or "", a.get("text") or ""
        if not href.startswith("http") or system_of(href):
            continue
        if census.registrable(urllib.parse.urlparse(href).netloc) != site:
            continue
        if CURRICULUM_LINK.search(text) or CURRICULUM_LINK.search(urllib.parse.urlparse(href).path):
            out.append(href.split("#")[0])
    return list(dict.fromkeys(out))


def sitemap_urls(text: str) -> list[str]:
    """Every <loc> in a sitemap or sitemap index."""
    return LOC.findall(text or "")


def curriculum_urls(urls: list[str], site: str) -> list[str]:
    """Sitemap entries on the college's own site whose path names curriculum or
    course outlines, shortest first (a committee's landing page before its minutes)."""
    keep = [u for u in urls if census.registrable(urllib.parse.urlparse(u).netloc) == site
            and CURRICULUM_PATH.search(urllib.parse.urlparse(u).path)
            and not re.search(r"\.(pdf|docx?|xlsx?)$|minutes|agenda", u, re.I)]
    return sorted(dict.fromkeys(keep), key=len)


def choose(hosts: list[dict]) -> dict | None:
    """The host to record: a public one that shows outlines or SLOs first, then any
    public one, then a sign-in one, then whatever was seen."""
    def rank(h):
        acc = h.get("access")
        return (VERDICT_RANK.get((h.get("outline") or {}).get("verdict"), -1),
                acc == "public" and bool(h.get("outline_words") or h.get("slos")),
                acc == "public", acc == "sign_in", bool(h.get("status")))
    return max(hosts, key=rank) if hosts else None


def row_for(college: str, hosts: list[dict], slo_pages: list[dict], evidence: list[dict]) -> dict:
    pick = choose(hosts)
    if not pick:
        return {"college": college, "cor_system": "none_found", "cor_url": None,
                "cor_access": "not_found", "cor_outline": "none_found", "cor_outline_url": None,
                "cor_prints_slos": False, "cor_slo": None,
                "slo_pages": slo_pages[:3], "hosts": [], "evidence": evidence}
    out = pick.get("outline") or {}
    return {"college": college, "cor_system": pick["system"],
            "cor_url": pick.get("final_url") or pick["url"],
            "cor_access": pick.get("access") or "unreached",
            # S373: what one course's outline showed, measured; the college's own
            # pages naming SLOs stay as evidence and no longer set the flag
            "cor_outline": out.get("verdict") or "not_probed", "cor_outline_url": out.get("url"),
            "cor_prints_slos": out.get("verdict") in ("outline_with_slos", "slos") and not objectives_lead_in(out.get("slo")),
            "cor_slo": out.get("slo"),
            "slo_pages": slo_pages[:3], "hosts": hosts, "evidence": evidence}


def cor_one(reader, reg: dict) -> dict:
    college = reg["college"]
    home = reg.get("homepage_url") or ""
    site = census.registrable(urllib.parse.urlparse(home).netloc)
    found: dict[str, dict] = {}
    slo_pages: list[dict] = []
    evidence: list[dict] = []

    def take_links(page: dict, src: str):
        for a in page.get("links") or []:
            href = a.get("href") or ""
            sysname = system_of(href)
            if sysname and href.startswith("http"):
                found.setdefault(host_key(href), {"system": sysname, "url": href.split("#")[0],
                                                  "from": src, "text": (a.get("text") or "")[:80]})

    def note(page: dict, why: str):
        evidence.append({"why": why, "url": page.get("url"), "final_url": page.get("final_url"),
                         "status": page.get("status"), "title": (page.get("title") or "")[:120]})
        if SLO_TEXT.search(page.get("body") or ""):
            m = SLO_TEXT.search(page.get("body") or "")
            slo_pages.append({"url": page.get("final_url") or page.get("url"),
                              "snippet": (page.get("body") or "")[max(0, m.start() - 80): m.end() + 160]})

    for seed in (reg.get("catalog_url"), reg.get("cms_public_view")):
        if seed and system_of(seed):
            found.setdefault(host_key(seed), {"system": system_of(seed), "url": seed, "from": "registry"})
    seed, why = COR_SEEDS.get(college, (None, None))
    if seed:
        found.setdefault(host_key(seed), {"system": system_of(seed), "url": seed, "from": why})

    queue = []
    for seed, why in ((home, "homepage"), (reg.get("catalog_url"), "catalog")):
        if not seed:
            continue
        page = reader.load(seed)
        note(page, why)
        take_links(page, why)
        if site:
            queue += curriculum_links(page, site)
    # Homepages seldom link the curriculum committee (S372 sample: 6 of 12 found
    # nothing), so the college's sitemap names the pages; an index's first two
    # child sitemaps are read too.
    if home and site:
        root = census.site_root(home)
        smap = reader.load(root + "sitemap.xml")
        locs = sitemap_urls(smap.get("html") or smap.get("body") or "")
        for child in [u for u in locs if u.lower().endswith(".xml")][:2]:
            locs += sitemap_urls((reader.load(child).get("html") or ""))
        queue = curriculum_urls(locs, site)[:2] + queue
    for url in list(dict.fromkeys(queue))[:MAX_CURRICULUM_PAGES]:
        page = reader.load(url)
        note(page, "curriculum page")
        take_links(page, url)

    hosts = []
    for key, info in list(found.items())[:MAX_HOSTS]:
        page = reader.load(info["url"])
        note(page, "system: " + info["system"])
        body = page.get("body") or ""
        host = {**info, "host": key, "status": page.get("status"),
                "final_url": page.get("final_url"), "title": (page.get("title") or "")[:120],
                "access": access_of(page),
                "outline_words": bool(OUTLINE_TEXT.search(body + " " + (page.get("title") or ""))),
                "slos": bool(SLO_TEXT.search(body))}
        host["outline"] = outline_of(reader, college, info["system"], info["url"], page)
        opened = access_with_outline(host["access"], host["outline"], key)
        if opened != host["access"]:
            host["access_first"], host["access"] = host["access"], opened
        hosts.append(host)
    return row_for(college, hosts, slo_pages, evidence)


# ── the probe (S373) ────────────────────────────────────────────────────────────
# Run 2 (38290631928) recorded a course outline host at 59 colleges, 47 public, but
# the host it recorded is most often the college's catalog (curriQunet's catalog/iq,
# an eLumen catalog), and its SLO flag matched a menu item or "Cal Poly SLO". A
# catalog host is no proof that a course's outline opens. The probe takes a few
# colleges on each system, opens the system's own front door (curriQunet's
# dashboard at the host's root, eLumen's /public/ view, a college's outline page),
# follows the links that name a course, an outline or a report, and records whether
# a page it reaches prints an outline's fields and a learning outcomes heading with
# text after it. One question per system: does one course's outline open to the
# public, and does it print SLOs? Pages only; no model call, no table write.
PROBE = [
    # (college, system, start address, why this one)
    ("Riverside City College", "curriqunet", "https://rccd.curriqunet.com/",
     "loaded; RCCD's host serves three loaded colleges"),
    ("San Diego Mesa College", "curriqunet", "https://sdccd.curriqunet.com/",
     "loaded; SDCCD's host serves three loaded colleges"),
    ("Chaffey College", "curriqunet", "https://chaffey.curriqunet.com/", "loaded"),
    ("Cuesta College", "curriqunet", "https://cuesta.curriqunet.com/",
     "run 2 read a course list with Reports beside each course on its dashboard"),
    ("Solano Community College", "elumen", "https://solano.elumenapp.com/public/", "eLumen's public view"),
    ("West Valley College", "elumen", "https://westvalley.elumenapp.com/public/", "eLumen's public view"),
    ("Los Medanos College", "elumen", "https://lmc.elumenapp.com/catalog/26-27/art",
     "run 2: a catalog page naming outcomes"),
    ("San Jose City College", "curricunet",
     "https://sjcc.edu/students/academic-programs/curriculum-course-and-program-outlines.aspx",
     "the college's outline page links CurricUNET"),
    ("Hartnell College", "coursedog", "https://hartnell.catalog.prod.coursedog.com/", "Coursedog's public catalog"),
]
OUTLINE_LINK = re.compile(
    r"course outline|outline of record|\bCORs?\b|\breports?\b|/DynamicReports/|entityType=Course|"
    r"/public/(course|search)|/courses?/|course_outline|courses?_?id=", re.I)
STRONG_LINK = re.compile(r"/DynamicReports/|entityType=Course|course_outline|courses?_?id=|/public/course|"
                         r"/courses?/[^/?#]+", re.I)
# A heading starts its own line in the page's text; a nav item or a sentence that
# names SLOs in passing ("Courses, and Student Learning Outcomes", "mastery of
# student learning outcomes using methods of evaluation") does not (probe run
# 38302465625: Los Medanos's menu, Chaffey's evaluation methods).
SLO_HEADING = re.compile(
    r"^[ \t]*((student|course) learning outcomes?|upon (successful )?completion of (this|the) course)",
    re.I | re.M)
# "Upon completion of this course" under an Objectives heading is the objectives
# lead-in, never SLOs (Butte's report 213 prints Objectives only; its census row
# read true on all three sample pages, S770 2026-12-03).
OBJECTIVES_ABOVE = re.compile(r"\bobjectives?\b(?![\s\S]*\boutcomes?\b)[\s\S]*$", re.I)
# The Reader keeps 6,000 characters of a page; an outline's outcomes often sit past
# that, so the probe reads the whole text of a page it opens.
FULL_BODY_JS = """() => (document.body ? document.body.innerText : '').slice(0, 80000)"""
OUTLINE_FIELDS = [re.compile(x, re.I) for x in (
    r"\bunits?\b", r"lecture hours|hours lecture|contact hours", r"prerequisite|advisory|corequisite",
    r"course content|content outline|course outline", r"methods? of (instruction|evaluation)",
    r"objectives", r"textbook|representative texts?|instructional materials", r"catalog description")]
PROBE_FOLLOW = 3


def outline_links(page: dict, start_host: str) -> list[dict]:
    """Links on the start's host or a known system host that name a course, an
    outline or a report; a link shaped like one course's page or report first.
    A link to a report a filed index marks not public is left out: it is never opened, even where a page shows it (S881)."""
    here = (page.get("final_url") or page.get("url") or "").split("#")[0]
    out, marks = {}, {}
    for a in page.get("links") or []:
        href, text = (a.get("href") or "").split("#")[0], (a.get("text") or "").strip()
        if not href.startswith("http") or href == here:
            continue
        host = urllib.parse.urlparse(href).netloc.lower()
        if host != start_host and not system_of(href):
            continue
        p = urllib.parse.urlparse(href)
        if SIGN_IN_URL.search(p.path + "?" + p.query):
            continue
        report = public_reports.report_id(href)
        if report is not None:
            if host not in marks:
                marks[host] = public_reports.marks_on_file(host, INDEX_DIR)
            if marks[host].get(report) is False:
                continue
        if OUTLINE_LINK.search(text) or OUTLINE_LINK.search(p.path + "?" + p.query):
            out.setdefault(href, {"href": href, "text": text[:80], "strong": bool(STRONG_LINK.search(href))})
    return sorted(out.values(), key=lambda x: (not x["strong"], len(x["href"])))


# A stored snippet has lost its line breaks, so the heading test above cannot re-run on it. An Objectives heading
# followed by its "Upon completion" lead-in, with no outcomes heading between, is the objectives list: Butte,
# Chabot ("Measurable Objectives:"), Las Positas, Palomar ("Objectives Objective") and Shasta read this way (S770).
OBJECTIVES_LEAD_IN = re.compile(r"\bobjectives?\b:?(?:\s+objective\b:?)?\s+upon (?:successful )?completion of", re.I)


def objectives_lead_in(snippet: str | None) -> bool:
    """True when the SLO snippet is an Objectives heading and its lead-in, so the outline printed no SLOs."""
    m = OBJECTIVES_LEAD_IN.search(snippet or "")
    return bool(m) and not re.search(r"\boutcomes?\b", (snippet or "")[:m.start()][-120:], re.I)


def slo_snippet(body: str) -> str | None:
    """A learning outcomes heading with at least 60 characters of text after it, as
    printed; a menu item or a heading with nothing under it is no SLO."""
    for m in SLO_HEADING.finditer(body or ""):
        if m.group(1).lower().startswith("upon") and OBJECTIVES_ABOVE.search(body[max(0, m.start() - 120): m.start()]):
            continue
        after = (body[m.end(): m.end() + 400]).strip()
        words = re.sub(r"\s+", " ", after)
        if len(words) >= 60 and not re.match(r"(assessment|coordinator|committee|only)\b", words, re.I):
            return re.sub(r"\s+", " ", body[max(0, m.start() - 40): m.end() + 300]).strip()
    return None


def load_full(reader, url: str) -> dict:
    """reader.load, then the page's whole text while the browser is still on it."""
    page = reader.load(url)
    if page.get("status") and "application/pdf" not in (page.get("content_type") or ""):
        try:
            page["body"] = reader.page.evaluate(FULL_BODY_JS) or page.get("body") or ""
        except Exception:
            pass
    return page


def outline_fields(body: str) -> int:
    return sum(1 for pat in OUTLINE_FIELDS if pat.search(body or ""))


def probe_page(page: dict) -> dict:
    body = page.get("body") or ""
    return {"url": page.get("url"), "final_url": page.get("final_url"), "status": page.get("status"),
            "access": access_of(page), "title": (page.get("title") or "")[:120],
            "outline_fields": outline_fields(body), "slo": slo_snippet(body)}


VERDICT_RANK = {"outline_with_slos": 6, "slos": 5, "outline": 4, "list_only": 3,
                "sign_in": 2, "refused": 1, "unreached": 0}


def probe_verdict(start: dict, pages: list[dict]) -> str:
    """outline_with_slos; slos (a course's page prints its outcomes with few outline
    fields, as an eLumen catalog course page does); outline (fields, no SLO heading);
    list_only; sign_in; refused; unreached: the best a college's pages reached."""
    seen = [start] + pages
    if any(p["outline_fields"] >= 3 and p["slo"] and p["access"] == "public" for p in seen):
        return "outline_with_slos"
    if any(p["slo"] and p["access"] == "public" for p in pages):
        return "slos"
    if any(p["outline_fields"] >= 3 and p["access"] == "public" for p in seen):
        return "outline"
    if any(p["access"] == "public" for p in seen):
        return "list_only"
    for acc in ("sign_in", "refused"):
        if any(p["access"] == acc for p in seen):
            return acc
    return "unreached"


def probe_one(reader, college: str, system: str, start_url: str, why: str,
              follow: int = PROBE_FOLLOW, first: dict | None = None) -> dict:
    start_host = urllib.parse.urlparse(start_url).netloc.lower()
    first = first if first is not None else load_full(reader, start_url)
    start = probe_page(first)
    links = outline_links(first, start_host)
    pages, done = [], {start_url}
    for cand in links[:follow]:
        if cand["href"] in done:
            continue
        done.add(cand["href"])
        page = load_full(reader, cand["href"])
        got = probe_page(page)
        got["via"] = cand["text"]
        pages.append(got)
        if got["outline_fields"] < 3 and got["access"] == "public":
            # a list or a search: one step further, to its first course or report
            for nxt in outline_links(page, start_host)[:1]:
                if nxt["href"] not in done:
                    done.add(nxt["href"])
                    deeper = probe_page(load_full(reader, nxt["href"]))
                    deeper["via"] = nxt["text"]
                    pages.append(deeper)
    return {"college": college, "system": system, "why": why, "start": start,
            "links": links[:12], "pages": pages, "verdict": probe_verdict(start, pages)}


INDEX_DIR = os.path.join(HERE, "course_outline_index")
# The outline verdicts that prove one public page of the host was read.
PUBLIC_VERDICTS = ("outline_with_slos", "slos", "outline", "list_only")


INDEX_TRIES = 3
# The tries an indexed host gets are ranked so the best one is the row: a later course never lowers an earlier reading.
_TRY_RANK = {"outline_with_slos": 4, "slos": 3, "outline": 2, "list_only": 1}


def index_reports(url: str, index_dir: str | None = None, limit: int = INDEX_TRIES) -> tuple[list[str], str] | None:
    """(up to `limit` courses' public outline reports, the index file naming them) for a curriQunet or CurricUNET
    host, from the committed course outline index of that host that lists the most courses; None when no index names
    the host.

    Sam's Connect rulings of 2026-12-16, item 2: "re-point the CurrIQunet census reader at the public report URL so
    challenge-page dashboards (Victor Valley, Berkeley City) stop reading as sign_in". A dashboard carries a sign-in
    form, and its outline links arrive only after the page's own search runs, so the Reader's copy holds the form and
    no report link and the census read the host as a sign-in (census 49204036771: Victor Valley, status 200, title
    Dashboard). The index already replays that search and files every Active course's report address, so the census
    opens one of those instead of the dashboard. Course codes in sorted order, one report a course, so a rerun reads
    the same pages.

    The widest index, the newest among equals (COBIx on #5003, 2026-12-17): a host's newest index can be a narrower
    run (Saddleback's Irvine-only index_44908824732.json), and its first course can be a test record (Crafton Hills
    course 9269, titled "eee"), so outline_of tries the next course when a report reads no outline.

    Only a report the host's own list marks public is opened (kb/public_outline_reports.py, S881).
    """
    host = urllib.parse.urlparse(url).netloc.lower()
    if not host:
        return None
    best = None
    filed = public_reports.filed_indexes(index_dir or INDEX_DIR, host)
    for name in sorted(os.listdir(index_dir or INDEX_DIR)) if os.path.isdir(index_dir or INDEX_DIR) else []:
        if not (name.startswith("index_") and name.endswith(".json")):
            continue
        try:
            with open(os.path.join(index_dir or INDEX_DIR, name), encoding="utf-8") as fh:
                d = json.load(fh)
        except (OSError, ValueError):
            continue
        if not isinstance(d, dict) or urllib.parse.urlparse(str(d.get("url") or "")).netloc.lower() != host:
            continue
        d = public_reports.public_only(d, filed)
        idx = d.get("index") if isinstance(d.get("index"), dict) else {}
        firsts = []
        for code in sorted(idx):
            reports = [r for row in idx[code] or [] if isinstance(row, dict) for r in (row.get("reports") or [])
                       if urllib.parse.urlparse(str(r)).netloc.lower() == host]
            if reports:
                firsts.append(reports[0])
        if not firsts:
            continue
        rank = (len(firsts), str(d.get("at") or ""))
        if best is None or rank >= best[0]:
            best = (rank, firsts[:max(1, limit)], name)
    return (best[1], best[2]) if best else None


def index_report(url: str, index_dir: str | None = None) -> tuple[str, str] | None:
    """(the first course's public outline report, the index file naming it): index_reports' first address."""
    got = index_reports(url, index_dir, 1)
    return (got[0][0], got[1]) if got else None


def access_with_outline(access: str, outline: dict | None, host: str | None = None) -> str:
    """A host's access once one course's outline was read: a host whose page carries a sign-in form reads public when
    the census opened one of its outline reports without signing in (Berkeley City, census 49204036771: the catalog
    page read sign_in beside a report the census read as an outline). A refusal, robots or a 401/403, stays.

    With `host` (the census passes it), the page that was read must sit on that host (COBIx on #5003, 2026-12-17): an
    outline a link led to on another host says nothing about this one's sign-in form."""
    if access != "sign_in" or (outline or {}).get("verdict") not in PUBLIC_VERDICTS:
        return access
    if host:
        read = urllib.parse.urlparse(str(outline.get("url") or outline.get("start") or "")).netloc.lower()
        if read != host.lower().split("/")[0]:
            return access
    return "public"


def outline_of(reader, college: str, system: str, url: str, page: dict) -> dict:
    """One course's outline from a system host, as the probe reads it: curriQunet
    lists its public outline reports on the dashboard at the host's root, so the
    root is read there; elsewhere the page already loaded is the start. Follows one
    link (and one step further from a list)."""
    p = urllib.parse.urlparse(url)
    indexed = index_reports(url) if system in ("curriqunet", "curricunet") else None
    if indexed:
        # One course's public report from the host's committed index, in place of the dashboard (Sam, 2026-12-16).
        starts, first = indexed[0], None
    elif system == "curriqunet" and p.path.strip("/"):
        starts, first = ["%s://%s/" % (p.scheme or "https", p.netloc)], None
    elif "/DynamicReports/" in p.path:
        # One course's outline report (a COR_SEEDS start): its whole text, where the SLOs sit past 6,000 characters.
        starts, first = [url], None
    else:
        starts, first = [url], page
    tried, kept = [], None
    for start in starts:
        got = probe_one(reader, college, system, start, "census", follow=1, first=first)
        tried.append(start)
        # An indexed report that opens with no outline on it (a test record) sends the census to the next course,
        # and so does one that prints an outline with no SLO heading: a host can file its courses under two reports,
        # and the first course in code order can sit on the one that prints none (Crafton Hills, census 50645261109:
        # course 9269 "eee" on report 337 read `outline`, while 1,076 of the index's 1,849 courses carry report 343,
        # which census 49204036771 read with its SLO heading). The best verdict across the tries is kept (COBIx on
        # #5008). A sign-in, a refusal or no answer ends it there, so a host that refuses is asked once.
        if kept is None or _TRY_RANK.get(got["verdict"], 0) > _TRY_RANK.get(kept[0]["verdict"], 0):
            kept = (got, start)
        if got["verdict"] not in ("list_only", "outline"):
            break
    got, start = kept
    # A page the start led to first; the start itself last, when it is the outline (a COR_SEEDS report).
    seen = got["pages"] + ([got["start"]] if got["start"].get("access") == "public" else [])
    best = next((x for x in seen if x.get("slo")), None) or \
        next((x for x in seen if x.get("outline_fields", 0) >= 3), None)
    out = {"verdict": got["verdict"], "start": start,
           "url": (best or {}).get("final_url") or (best or {}).get("url"),
           "slo": ((best or {}).get("slo") or "")[:300] or None}
    if indexed:
        out["start_from"] = "kb/course_outline_index/" + indexed[1]
        if len(tried) > 1:
            out["starts_tried"] = tried
    return out


def only_matches(college: str, only: str) -> bool:
    """True when --only is empty or the college's name holds one of its comma-separated parts."""
    parts = [p.strip().lower() for p in (only or "").split(",") if p.strip()]
    return not parts or any(p in (college or "").lower() for p in parts)


def load_registry() -> list[dict]:
    url = os.environ.get("SUPABASE_URL", "https://hvuwhnbuahrtptokpqfh.supabase.co")
    key = os.environ.get("SUPABASE_SERVICE_KEY") or os.environ.get("SUPABASE_ANON_KEY")
    if not key:
        sys.exit("SUPABASE_SERVICE_KEY or SUPABASE_ANON_KEY is required to read the registry")
    req = urllib.request.Request(
        url.rstrip("/") + "/rest/v1/program_source_registry"
        "?select=college,homepage_url,catalog_url,catalog_platform,cms_public_view&order=college",
        headers={"apikey": key, "Authorization": "Bearer " + key})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.loads(resp.read().decode())


def summarize(rows: list[dict]) -> dict:
    count = lambda k: {v: sum(1 for r in rows if r[k] == v) for v in sorted({r[k] for r in rows})}
    return {"colleges": len(rows), "by_system": count("cor_system"), "by_access": count("cor_access"),
            "by_outline": count("cor_outline"),
            "prints_slos": sum(1 for r in rows if r["cor_prints_slos"])}


def probe_main(a) -> int:
    from playwright.sync_api import sync_playwright  # runner only
    rows = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        probe = browser.new_page()
        ua = probe.evaluate("navigator.userAgent").replace("HeadlessChrome", "Chrome")
        probe.close()
        ctx = browser.new_context(user_agent=ua + " " + census.UA_SUFFIX, accept_downloads=False)
        reader = census.Reader(ctx.new_page(), ctx.request, a.delay)
        for college, system, start, why in PROBE:
            if not only_matches(college, a.only):
                continue
            try:
                row = probe_one(reader, college, system, start, why)
            except Exception as exc:  # one college's failure never stops the probe
                row = {"college": college, "system": system, "why": why, "verdict": "unreached",
                       "error": str(exc).splitlines()[0][:300]}
            rows.append(row)
            print("%-28s %-11s %-18s %s" % (college[:28], system, row["verdict"],
                  next((x.get("final_url") for x in row.get("pages") or [] if x.get("slo")), "-")), flush=True)
        browser.close()
    run = os.environ.get("GITHUB_RUN_ID", "local")
    os.makedirs(OUT_DIR, exist_ok=True)
    out = {"run": run, "at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "loads": reader.loads,
           "verdicts": {v: sum(1 for r in rows if r["verdict"] == v) for v in sorted({r["verdict"] for r in rows})},
           "rows": rows}
    path = os.path.join(OUT_DIR, "probe_%s.json" % run)
    with open(path, "w") as f:
        json.dump(out, f, indent=1)
    print(json.dumps(out["verdicts"], indent=1))
    print("wrote", os.path.relpath(path, os.path.dirname(HERE)))
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--only", default="")
    ap.add_argument("--delay", type=int, default=int(os.environ.get("CENSUS_DELAY_MS", "3000")))
    ap.add_argument("--probe", action="store_true", help="open one course's outline per system (PROBE)")
    a = ap.parse_args(argv)
    if a.probe:
        return probe_main(a)
    regs = load_registry()
    if a.only:
        regs = [r for r in regs if only_matches(r["college"], a.only)]
    if a.limit:
        regs = regs[:a.limit]

    from playwright.sync_api import sync_playwright  # runner only
    rows = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        probe = browser.new_page()
        ua = probe.evaluate("navigator.userAgent").replace("HeadlessChrome", "Chrome")
        probe.close()
        ctx = browser.new_context(user_agent=ua + " " + census.UA_SUFFIX, accept_downloads=False)
        reader = census.Reader(ctx.new_page(), ctx.request, a.delay)
        for i, reg in enumerate(regs, 1):
            try:
                row = cor_one(reader, reg)
            except Exception as exc:  # one college's failure never stops the pass
                row = row_for(reg["college"], [], [], [{"why": "error", "error": str(exc).splitlines()[0][:300]}])
            rows.append(row)
            print("%3d/%d %-40s %-14s %-9s %-5s %s" % (i, len(regs), reg["college"][:40], row["cor_system"],
                  row["cor_access"], "SLO" if row["cor_prints_slos"] else "-", row["cor_url"] or "-"), flush=True)
        browser.close()

    run = os.environ.get("GITHUB_RUN_ID", "local")
    os.makedirs(OUT_DIR, exist_ok=True)
    out = {"run": run, "at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
           "loads": reader.loads, "summary": summarize(rows), "rows": rows}
    path = os.path.join(OUT_DIR, "census_%s.json" % run)
    with open(path, "w") as f:
        json.dump(out, f, indent=1)
    print(json.dumps(out["summary"], indent=1))
    print("wrote", os.path.relpath(path, os.path.dirname(HERE)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
