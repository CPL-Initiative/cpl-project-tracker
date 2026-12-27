#!/usr/bin/env python3
"""The learning outcomes a college prints for its programs, filed one row a program (S880, the missing pieces run).

3,133 program records hold no outcomes (live, 2026-12-27), and most of their colleges print them
(kb/program_outcomes_leads.json). The college reader now hands the outcomes over with a page's text, but a record already
filed is not read again for them. This files what the pages print, with no model call, and
kb/_program_outcomes_add.py adds it to the records.

A ROW: key, title, award, control_number (as printed, or null), department, address (the page it is printed on),
heading, lines (the printed lines: the heading, any lead-in, then the outcomes), outcomes. kb/_program_outcomes_add.py
proves each outcome it adds against these lines, so a row holds nothing the page does not print. A page that prints no
outcomes keeps its row, with none.

THE SOURCES, by --slug:
  de_anza, antelope_valley, contra_costa   each record's own page in the college's eLumen catalog, through the catalog's
                                           content call (no sign-in). --pages names a folder of its answers; --read asks
                                           for the ones the folder lacks, one at a time, 2.5 seconds apart, robots.txt first.
  rio_hondo                                section 11 of its curriQunet catalog, one page that prints every program's
                                           outcomes under a line for the program and its award. --page names that page's
                                           saved answer (/Catalog/_getPage?catalogId=16&id=22171, page read 52159988192).
  san_diego_of_continuing_education        slo.sdcce.edu, one page that prints a list for each department and none for a
                                           program. --page names its saved text (page read 52151792359), --catalog the
                                           saved text of the catalog's PDF (page reads 44968521109 and 44968975726), whose
                                           lists of certificate programs say which department a program is in. The file
                                           holds departments where the others hold programs, and the catalog's lists.
  city_of_san_francisco                    the catalog's PDF, by the pages a page read printed. --page names each read's saved
                                           text, in order. A list that runs on to a page no read printed keeps its row, with
                                           cut_after_page, and is never loaded.
  a college with a public eLumen view      kb/_elumen_guest_programs.py writes that file itself.

    python3 kb/_program_outcomes_printed.py --slug de_anza --pages DIR --read
    python3 kb/_program_outcomes_printed.py --slug rio_hondo --page FILE
    python3 kb/_program_outcomes_printed.py --slug san_diego_of_continuing_education --page FILE --catalog FILE FILE
    python3 kb/_program_outcomes_printed.py --slug city_of_san_francisco --page FILE FILE --run RUN RUN
Guard: tests/program_outcomes_add_test.py.
"""
from __future__ import annotations

import argparse
import glob
import hashlib
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import _program_requirements_college as C  # noqa: E402

PRINTED = os.path.join(HERE, "program_outcomes_printed")
COLLEGES = {"de_anza": "De Anza College", "antelope_valley": "Antelope Valley College",
            "contra_costa": "Contra Costa College", "rio_hondo": "Rio Hondo College",
            "san_diego_of_continuing_education": "San Diego College of Continuing Education",
            "city_of_san_francisco": "City College of San Francisco"}
EL_API = "https://api-prod.elumenapp.com"
EL_DELAY = 2.5
UA = "CPL-Initiative/1.0"


def path_of(slug: str) -> str:
    return os.path.join(PRINTED, slug + ".json")


def sha(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def row(**kw) -> dict:
    keys = ("key", "title", "award", "control_number", "department", "address", "heading", "lines", "outcomes")
    return {**{k: kw.pop(k, None) for k in keys[:-2]}, "lines": kw.pop("lines", None) or [],
            "outcomes": kw.pop("outcomes", None) or [], **kw}


# ── eLumen's catalog: the record's own page ──────────────────────────────────
def el_content_url(page_url: str) -> str:
    u = urllib.parse.urlparse(page_url)
    parts = [p for p in u.path.strip("/").split("/")[1:] if p]
    return "%s/catalog/sites/publish/content/%s?tenant=%s" % (EL_API, ",".join(parts), u.netloc)


def el_file(page_url: str) -> str:
    u = urllib.parse.urlparse(page_url)
    return u.netloc.split(".")[0] + "__" + re.sub(r"[^A-Za-z0-9_.-]+", "_", u.path.strip("/")) + ".json"


def el_addresses(slug: str, empty: bool = False) -> list[str]:
    """Each address the college's records name, once; with empty, only those of the records filed with no outcomes (the
    ones an add-only batch filled since count, by what they held before it)."""
    out = []
    for f in sorted(glob.glob(os.path.join(HERE, "program_requirements_college", slug, "records", "*.json"))):
        with open(f, encoding="utf-8") as fh:
            rec = json.load(fh)
        u = (rec.get("source_url") or "").split("#")[0]
        before = (rec.get("plo_handover") or {}).get("before") or {}
        held = before.get("outcomes") if before else ((rec.get("record") or {}).get("program") or {}).get("outcomes")
        if "elumenapp.com" in u and u not in out and not (empty and held):
            out.append(u)
    return out


def _get(url: str) -> tuple[int, str]:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
    try:
        with urllib.request.urlopen(req, timeout=90) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, ""


def el_read(addresses: list[str], folder: str) -> int:
    """Ask for each page the folder lacks. Stops after twelve refusals; a page is never asked twice."""
    from _program_source_census import robots_allows
    st, robots = _get(EL_API + "/robots.txt")
    os.makedirs(folder, exist_ok=True)
    refused = 0
    for u in addresses:
        dest = os.path.join(folder, el_file(u))
        if os.path.exists(dest):
            continue
        url = el_content_url(u)
        if not robots_allows(robots if st == 200 else None, url):
            raise SystemExit("robots.txt refuses %s" % url)
        time.sleep(EL_DELAY)
        status, body = _get(url)
        if status == 200:
            with open(dest, "w", encoding="utf-8") as fh:
                fh.write(body)
            continue
        refused += 1
        print("not read: HTTP %s %s" % (status, u), flush=True)
        if refused >= 12:
            raise SystemExit("stopped after twelve refusals")
    return refused


EL_MACHINE = {"control_number": re.compile(r"Control Number:\s*(\d{5})\b"),
              "title": re.compile(r"Program Title:\s*([^|<]*)"),
              "award": re.compile(r"\|\|\s*Award Type:\s*([^|<]*)")}


def el_rows(slug: str, folder: str) -> tuple[list[dict], list[str]]:
    """(one row a page, the addresses of records with no outcomes that have no saved page). De Anza's page repeats its
    control number, title and award in a block its own scripts read; the other two print a heading only."""
    rows, empty = [], set(el_addresses(slug, empty=True))
    missing = []
    for u in el_addresses(slug):
        f = os.path.join(folder, el_file(u))
        if not os.path.exists(f):
            missing += [u] if u in empty else []
            continue
        with open(f, encoding="utf-8") as fh:
            raw = fh.read()
        page = C.el_html(raw)
        got = {k: C.cq_line(m.group(1)) if (m := rx.search(page)) else None for k, rx in EL_MACHINE.items()}
        head = C.EL_HEADING.search(C.EL_STRIP.sub(" ", page))
        printed = C.el_outcomes(page) or {}
        rows.append(row(key=u.rstrip("/").rsplit("/", 1)[-1], title=got["title"] or (C.cq_line(head.group(1)) if head else None),
                        award=got["award"], control_number=got["control_number"], address=u,
                        heading=printed.get("heading"), lines=printed.get("lines"), outcomes=printed.get("outcomes"),
                        page_sha256=sha(raw)))
    return rows, missing


# ── Rio Hondo: section 11 of the catalog ─────────────────────────────────────
RH_ADDRESS = "https://riohondo.curriqunet.com/catalog/alias/riohondocatalog/iq/22171"
RH_HEADING = "Program Level Outcomes (PLOs) – Degrees & Certificates"
RH_BLOCK = re.compile(r"<(h[1-6]|p|ul|ol)\b[^>]*>(.*?)</\1\s*>", re.I | re.S)
RH_ITEM = re.compile(r"<li\b[^>]*>(.*?)</li\s*>", re.I | re.S)
RH_AWARD = re.compile(r"^(.*?)\s*[–-]\s*((?:A[AS](?:-T)?\s+DEGREE|CERTIFICATE)(?:\s+(?:AND|OF)\s+[A-Z ]+)?)\s*$")
RH_GROUP = re.compile(r"^Outcome\s+\d+:\s*(.+)$")
RH_BACHELOR = re.compile(r"^(B\.S\.)\s+(.+?)\s+-\s+Program Learning Outcomes$")
RH_NUMBERED = re.compile(r"^\d{1,2}\.\s+(.+)$")


def rh_rows(page: dict) -> tuple[list[dict], list[str]]:
    """(one row a printed program, the lines no rule reads). The section prints a division's heading, then for each
    program a line with its title and award and a list of outcomes. Two kinds differ: Chemistry's outcomes stand one to
    a list, each under a line that names it (Outcome 1: Theoretical Foundation), which stays in lines and out of the
    outcome; and the two bachelor's degrees stand under headings of their own at the end. The institution's own outcomes
    that close the section are not a program's."""
    src = "".join(b.get("text") or "" for b in page.get("body") or [])
    rows, unread, division, now = [], [], None, None

    def take(text: str, line: str):
        now["lines"].append(line)
        if text not in now["outcomes"]:
            now["outcomes"].append(text)

    for tag, body in RH_BLOCK.findall(src):
        if tag.lower() in ("ul", "ol"):
            for item in map(C.cq_line, RH_ITEM.findall(body)):
                if not re.search(r"[^\W\d_]", item):
                    continue
                if now is None:
                    unread.append(item)
                else:
                    take(item, item)
            continue
        text = C.cq_line(body)
        if not text:
            continue
        if text.startswith("Institutional Level Outcomes"):
            break
        award, bachelor, grouped = RH_AWARD.match(text), RH_BACHELOR.match(text), RH_GROUP.match(text)
        if tag.lower() == "h3":
            division, now = text, None
        elif award or bachelor:
            title, kind = award.groups() if award else (bachelor.group(2), bachelor.group(1))
            now = row(key=text, title=title, award=kind, department=division, address=RH_ADDRESS, heading=RH_HEADING,
                      lines=[text])
            rows.append(now)
        elif now is not None and grouped:
            now["lines"].append(text)
        elif now is not None and now["award"] == "B.S." and (RH_NUMBERED.match(text)):
            take(RH_NUMBERED.match(text).group(1), text)
        elif now is not None and now["award"] == "B.S." and tag.lower() == "p" and len(text) < 60:
            now["lines"].append(text)
        else:
            if tag.lower().startswith("h"):
                now = None
            unread.append(text)
    return rows, unread


# ── San Diego College of Continuing Education: a list for each department ────
SD_ADDRESS = "https://slo.sdcce.edu/"
SD_CATALOG = "https://www.sdccd.edu/docs/ISPT/instsrv/Catalogs/MetaFiles/2026_2027/CECatalog2026-2027.pdf"
SD_HEAD = re.compile(r"^(.+) Department SLOs(?: · 1)?$")
SD_MISSION = "Mission Statement: "
ASTT, BIT, HCS = ("Automotive, Skilled & Technical Trades (ASTT)", "Business, Computers and Information Technology",
                  "Hospitality and Consumer Sciences (HCS)")
# Each area the catalog heads a list of certificate programs with, the line of its page 4 that puts the areas of one
# department together (one program dean a line), and that department as the outcomes page names it. Page 4 has no line
# for air conditioning; the outcomes page's own mission statement names it.
SD_TRADES = "Automotive; Skilled and Technical Trades"
SD_BUSINESS = "Business, Accounting and Entrepreneurship; Digital Media and Programming; Information Technology"
SD_AREAS = {
    "Air Conditioning and Heating": (None, ASTT), "Automotive": (SD_TRADES, ASTT), "Skilled & Technical Trades": (SD_TRADES, ASTT),
    "Business, Accounting and Entrepreneurship": (SD_BUSINESS, BIT), "Digital Media & Programming": (SD_BUSINESS, BIT),
    "Information Technology": (SD_BUSINESS, BIT),
    "Child Development": ("Child Development", "Child Development"),
    "Clothing & Textiles": ("Clothing and Textiles; Hospitality and Culinary Arts", HCS),
    "Hospitality & Culinary Arts": ("Clothing and Textiles; Hospitality and Culinary Arts", HCS),
    "English as a Second Language": ("English as a Second Language & Citizenship", "English as a Second Language and Citizenship"),
    "Healthcare Careers": ("Healthcare Careers", "Healthcare Careers (HCC)"),
    "High School Diploma, High School Equivalency & Basic Skills": (
        "High School Diploma/High School Equivalency and Basic Skills", "High School/GED Preparation"),
}


def sd_departments(text: str) -> list[dict]:
    """One row a department. The page prints a mission statement, a heading (Child Development Department SLOs), and each
    outcome under its number. The institution's own five stand above the first department and are no program's."""
    rows, mission, now, numbered = [], None, None, False
    for line in (C.cq_line(x) for x in text.split("\n")):
        head = SD_HEAD.match(line)
        if line.startswith(SD_MISSION):
            mission, now = line, None
        elif head:
            now = row(key=head.group(1), title=head.group(1), department=head.group(1), address=SD_ADDRESS,
                      heading=head.group(1) + " Department SLOs", lines=[head.group(1) + " Department SLOs"], mission=mission)
            rows.append(now)
            numbered = line.endswith("· 1")
        elif now is not None and re.match(r"^\d$", line):
            numbered = True
        elif now is not None and numbered and line:
            now["lines"].append(line)
            now["outcomes"].append(line)
            numbered = False
        elif line:
            now = None
    return rows


def sd_areas(text: str) -> list[dict]:
    """The catalog's areas, each with the lines of its list of certificate programs, as wrapped. The list stands under
    the area's name, and ends at the first program's own heading."""
    lines, out, page = [C.cq_line(x) for x in text.split("\n")], [], None
    at = next(i for i, x in enumerate(lines) if x == "[pdf page 4]")
    deans = " ".join(lines[at:next(i for i, x in enumerate(lines) if x == "[pdf page 5]")])
    for i, line in enumerate(lines):
        m = re.match(r"^\[pdf page (\d+)\]$", line)
        page = int(m.group(1)) if m else page
        if line != "Certificate Programs":
            continue
        above = " ".join(lines[max(0, i - 6):i])
        area = next((a for a in SD_AREAS if above.endswith(a)), None)
        group, department = SD_AREAS.get(area) or (None, None)
        if not area or (group and group not in deans):
            raise SystemExit("the catalog heads a list of programs with a name this does not know: %s" % above[-80:])
        end = next(j for j in range(i, len(lines)) if re.match(r"^Certificate of (Completion|Competency):", lines[j]))
        out.append({"area": area, "pdf_page": page, "department": department, "page_4_line": group, "lines": lines[i + 1:end]})
    if {a["area"] for a in out} != set(SD_AREAS):
        raise SystemExit("areas not found: %s" % ", ".join(sorted(set(SD_AREAS) - {a["area"] for a in out})))
    return out


# ── City College of San Francisco: the catalog's PDF ─────────────────────────
SF_HEAD = re.compile(r"^(.+?)\s+[–-]\s+(A[AS](?:-T)? Degree|Certificate of (?:Achievement|Accomplishment|Completion|Competency)|"
                     r"High School Diploma)$")
SF_FURNITURE = re.compile(r"(?:\(blank\)|CCSF Catalog - 20\d\d/\d\d|Page \d+|)$")
SF_ITEM = re.compile(r"^(?:\d{1,2}\.|•)\s+")
SF_END = re.compile(r"Program Requirements and Completion Time$|The minimum time for completion|Courses Required for the ")
# The 2025-26 edition names a program and its award under the list, where the 2026-27 edition heads the section with both.
SF_BELOW = re.compile(r"Courses Required for the (Certificate of (?:Achievement|Accomplishment)) in (.+?) Course \.")
# Headings the PDF's text breaks, or sets above the total of the table before them: (page, the list's place on it).
SF_PIECES = {(258, 1): ("Healthcare In", "terpreting – Certificate of Achievement"),
             (247, 1): ("Electrocardio", "graphy Technician – AS Degree"), (350, 2): ("Sustainability – Certificate of Achievement",)}


def sf_pages(text: str) -> dict[str, dict[int, list[str]]]:
    """A page read's saved text: each PDF's address, and the lines of the pages printed from it."""
    out, url, page = {}, None, None
    for line in text.split("\n"):
        line = C.cq_line(line)
        m = re.match(r"^\[pdf page (\d+)\]$", line)
        if line.startswith("##### PAGE"):
            url = page = None
        elif url is None and line.startswith("url: "):
            url = line[5:]
        elif m:
            page = int(m.group(1))
            out.setdefault(url, {})[page] = []
        elif page and not SF_FURNITURE.match(line):
            out[url][page] += [m.group(1), "Learning Outcomes:"] if (m := re.match(r"^(.*\S) ?Learning Outcomes:$", line)) else [line]
    return out


def joined(parts: list[str], words: set[str]) -> str:
    """The lines of one item as one text. A word the line's end breaks loses the hyphen when the catalog prints it whole
    elsewhere (perfor-/mance), and keeps it when it does not (health-/related)."""
    text = parts[0]
    for part in parts[1:]:
        a, b = re.search(r"(\w+)-$", text), re.match(r"\w+", part)
        if a and b:
            text = (text[:-1] if (a.group(1) + b.group()).lower() in words else text) + part
        else:
            text += " " + part
    return C.cq_line(text)


def sf_rows(texts: list[str]) -> tuple[list[dict], list[str]]:
    """(one row a list whose program and award are printed beside it, the place of each list that has neither)."""
    books: dict = {}
    for t in texts:
        for url, pages in sf_pages(t).items():
            books.setdefault(url, {}).update(pages)
    words = {w.lower() for pages in books.values() for ls in pages.values() for x in ls for w in re.findall(r"\w+(?!-$)\b", x)}
    rows, unnamed = [], []
    for url, pages in books.items():
        lines = [(n, x) for n in sorted(pages) for x in pages[n]]
        edition = re.search(r"catalog-([\d-]+)\.pdf", url).group(1)
        place: dict = {}
        for i, (page, line) in enumerate(lines):
            if line.rstrip(":") != "Learning Outcomes":
                continue
            place[page] = place.get(page, 0) + 1
            taken, items, k, cut = [line], [], i + 1, None
            while True:
                if k == len(lines) or lines[k][0] - lines[k - 1][0] > 1:
                    cut = lines[k - 1][0]
                    break
                text = lines[k][1]
                if SF_END.match(text):
                    break
                taken.append(text)
                if SF_ITEM.match(text):
                    items.append([SF_ITEM.sub("", text)])
                elif items:
                    items[-1].append(text)
                k += 1
            name = sf_name(lines, i, k, SF_PIECES.get((page, place[page])) if edition == "2026-27" else None)
            if not name:
                unnamed.append("%s catalog, page %d, list %d" % (edition, page, place[page]))
                continue
            rows.append(row(key="%s p.%d %s – %s" % (edition, page, *name), title=name[0], award=name[1],
                            address="%s#page=%d" % (url, page), heading="Learning Outcomes", lines=taken,
                            outcomes=[joined(x, words) for x in items], edition=edition, page=page,
                            **({"cut_after_page": cut} if cut else {})))
    return rows, unnamed


def sf_name(lines: list[tuple[int, str]], i: int, k: int, pieces: tuple | None) -> tuple[str, str] | None:
    """The title and award of the list on line i, which ends before line k: its section's heading, over Program Summary;
    or the line under the list that names the program its courses are for."""
    if pieces:
        near = [x for _n, x in lines[max(0, i - 60):i]]
        if any(p not in near for p in pieces):
            raise SystemExit("a heading is not printed as SF_PIECES has it: %s" % (pieces,))
        return SF_HEAD.match("".join(pieces)).groups()
    j = i - 1
    while j > 0 and lines[j][1] not in ("Program Summary", "Learning Outcomes:") and lines[j + 1][0] - lines[j][0] <= 1:
        j -= 1
    if lines[j][1] == "Program Summary" and lines[j + 1][0] - lines[j][0] <= 1:
        for n in range(1, 5):
            m = SF_HEAD.match(" ".join(x for _p, x in lines[max(0, j - n):j]))
            if m:
                return m.groups()
    below = []
    for _n, x in lines[k:k + 12]:
        if x.rstrip(":") == "Learning Outcomes":
            break
        below.append(x)
    m = SF_BELOW.search(" ".join(below))
    return (m.group(2), m.group(1)) if m else None


# ── the file ─────────────────────────────────────────────────────────────────
def rows_of(doc: dict) -> list[dict]:
    """The file's printed rows: programs, or departments where the college sets one list for each."""
    return doc.get("departments") or doc["programs"]


def document(slug: str, rows: list[dict], source: dict) -> dict:
    if source["road"] == "department_page":
        return {"_readme": "The learning outcomes %s prints, one row a department, and the catalog's lists that say which "
                           "department a program is in; filed by kb/_program_outcomes_printed.py. The college prints none for "
                           "a single program." % COLLEGES[slug],
                "college": COLLEGES[slug], "slug": slug, **source,
                "counts": {"departments": len(rows), "outcomes": sum(len(r["outcomes"]) for r in rows)},
                "departments": sorted(rows, key=lambda r: r["key"])}
    return {"_readme": "The learning outcomes %s prints for its programs, one row a printed program, filed by "
                       "kb/_program_outcomes_printed.py. lines holds what the page prints; every outcome stands in it." % COLLEGES[slug],
            "college": COLLEGES[slug], "slug": slug, **source,
            "counts": {"programs": len(rows), "with_outcomes": sum(1 for r in rows if r["outcomes"]),
                       "with_control_number": sum(1 for r in rows if r["control_number"]),
                       "outcomes": sum(len(r["outcomes"]) for r in rows)},
            "programs": sorted(rows, key=lambda r: r["key"])}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--slug", required=True, choices=sorted(COLLEGES))
    ap.add_argument("--pages", help="eLumen colleges: the folder of saved answers")
    ap.add_argument("--read", action="store_true", help="eLumen colleges: ask for the pages the folder lacks")
    ap.add_argument("--page", nargs="+", help="rio_hondo: the section's saved answer; San Diego: the outcomes page's saved text; "
                                              "San Francisco: the saved text of each page read, in order")
    ap.add_argument("--catalog", nargs="+", help="San Diego: the catalog's saved text, one file a page read, in order")
    ap.add_argument("--catalog-read", nargs="+", metavar="DATE RUN",
                    help="San Diego: the day the catalog was read, then the number of each page read")
    ap.add_argument("--date", required=True, help="the day the pages were read, YYYY-MM-DD")
    ap.add_argument("--run", nargs="+", help="the page read's run number, where a runner read the page; one a file of --page")
    a = ap.parse_args(argv)
    run = a.run[0] if a.run else None
    if a.slug == "rio_hondo":
        with open(a.page[0], encoding="utf-8") as fh:
            page = json.load(fh)
        rows, unread = rh_rows(page)
        source = {"road": "catalog_section", "source": RH_ADDRESS, "read_date": a.date, "read_run": run,
                  "page_sha256": sha("".join(b.get("text") or "" for b in page.get("body") or [])),
                  "lines_no_rule_reads": unread}
    elif a.slug == "san_diego_of_continuing_education":
        with open(a.page[0], encoding="utf-8") as fh:
            page = fh.read()
        rows = sd_departments(page)
        text = ""
        for f in a.catalog:
            with open(f, encoding="utf-8") as fh:
                text += fh.read() + "\n"
        source = {"road": "department_page", "source": SD_ADDRESS, "read_date": a.date, "read_run": run,
                  "page_sha256": sha(page),
                  "catalog": {"address": SD_CATALOG, "read_date": a.catalog_read[0], "read_runs": a.catalog_read[1:],
                              "areas": sd_areas(text)}}
    elif a.slug == "city_of_san_francisco":
        texts = []
        for f in a.page:
            with open(f, encoding="utf-8") as fh:
                texts.append(fh.read())
        rows, unnamed = sf_rows(texts)
        source = {"road": "catalog_pdf", "source": sorted({r["address"].split("#")[0] for r in rows}, reverse=True), "read_date": a.date,
                  "read_runs": a.run, "text_sha256": [sha(t) for t in texts], "lists_no_heading_names": unnamed}
    else:
        if a.read:
            el_read(el_addresses(a.slug, empty=True), a.pages)
        rows, missing = el_rows(a.slug, a.pages)
        source = {"road": "catalog_page", "source": "each record's own page, through " + EL_API, "read_date": a.date,
                  "pages_not_read": missing}
    doc = document(a.slug, rows, source)
    os.makedirs(PRINTED, exist_ok=True)
    with open(path_of(a.slug), "w", encoding="utf-8") as fh:
        fh.write(json.dumps(doc, ensure_ascii=False, indent=1) + "\n")
    print("%s: %s" % (a.slug, json.dumps(doc["counts"])))
    for k in ("pages_not_read", "lines_no_rule_reads", "lists_no_heading_names"):
        if source.get(k):
            print("  %s: %d, first: %s" % (k, len(source[k]), source[k][0][:120]))
    print("wrote %s" % os.path.relpath(path_of(a.slug), os.path.dirname(HERE)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
