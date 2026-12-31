#!/usr/bin/env python3
"""The learning outcomes a college prints for its programs, filed one row a program (S880, the missing pieces run).

3,133 program records hold no outcomes (live, 2026-12-27), and most of their colleges print them
(kb/program_outcomes_leads.json). The college reader now hands the outcomes over with a page's text, but a record already
filed is not read again for them. This files what the pages print, with no model call, and
kb/_program_outcomes_add.py adds it to the records.

A ROW: key, title, award, control_number (as printed, or null), department, address (the page it is printed on),
heading, lines (the printed lines: the heading, any lead-in, then the outcomes), outcomes. kb/_program_outcomes_add.py
proves each outcome it adds against these lines, so a row holds nothing the page does not print. A page that prints no
outcomes keeps its row, with none. An outcome leaves out the words of the page's own control in front of it (CONTROL); its
line keeps them.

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
  reedley, merritt, santa_ana, cuesta, irvine_valley, feather_river
                                           each empty record's own entry in the college's curriQunet catalog, by its data
                                           calls: the entry's page, then its Summary tab. A runner reads them (a plan of
                                           kb/college_reads with cq_outcomes) and --page names the read's saved text.
  hartnell                                 each empty record's program in the Coursedog catalog, its General tab. --page again.
  foothill                                 each empty record's program page, which prints one set above the program's awards.
  sierra, mt_san_jacinto, victor_valley    the catalog's page for each department (a plan of kb/college_reads with
                                           capture_view): one tab prints the department's outcomes, another lists its
                                           programs. The file holds departments, each with the programs under it.
  el_camino                   one PDF with a list for each department, and the catalog's page that puts every program
                              under a department.
  ca_ada                      Cañada: the department's own page prints its outcomes, and its page of degrees links its
                              programs. The catalog is closed by its robots.txt, so nothing of it is read.
  the colleges of rounds 6 and 7 (BY_PLACE)     lists a session read line by line in the saved text of page reads.
                              kb/program_outcomes_places/<slug>.json says where each stands and which record it is for;
                              --page names the saved text of the reads it lists, in its order. A place that does not
                              hold what the file says stops the build.
  a college with a public eLumen view      kb/_elumen_guest_programs.py writes that file itself.

    python3 kb/_program_outcomes_printed.py --slug de_anza --pages DIR --read
    python3 kb/_program_outcomes_printed.py --slug rio_hondo --page FILE
    python3 kb/_program_outcomes_printed.py --slug san_diego_of_continuing_education --page FILE --catalog FILE FILE
    python3 kb/_program_outcomes_printed.py --slug city_of_san_francisco --page FILE FILE --run RUN RUN
    python3 kb/_program_outcomes_printed.py --slug reedley --page FILE --run RUN
    python3 kb/_program_outcomes_printed.py --slug shasta --page FILE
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
import _course_outcomes_headings as H  # noqa: E402
import _program_requirements_college as C  # noqa: E402

PRINTED = os.path.join(HERE, "program_outcomes_printed")
COLLEGES = {"de_anza": "De Anza College", "antelope_valley": "Antelope Valley College",
            "contra_costa": "Contra Costa College", "rio_hondo": "Rio Hondo College",
            "san_diego_of_continuing_education": "San Diego College of Continuing Education",
            "city_of_san_francisco": "City College of San Francisco",
            "reedley": "Reedley College", "merritt": "Merritt College", "santa_ana": "Santa Ana College",
            "cuesta": "Cuesta College", "irvine_valley": "Irvine Valley College", "feather_river": "Feather River College",
            "hartnell": "Hartnell College", "foothill": "Foothill College", "sierra": "Sierra College",
            "mt_san_jacinto": "Mt. San Jacinto College", "victor_valley": "Victor Valley College",
            "el_camino": "El Camino College", "ca_ada": "Cañada College",
            "los_angeles_trade_technical": "Los Angeles Trade Technical College", "san_diego_city": "San Diego City College",
            "shasta": "Shasta College", "los_angeles_pierce": "Los Angeles Pierce College", "college_of_san_mateo": "College of San Mateo",
            "cosumnes_river": "Cosumnes River College", "santa_rosa_junior": "Santa Rosa Junior College", "ohlone": "Ohlone College",
            "miracosta": "MiraCosta College", "sacramento_city": "Sacramento City College", "allan_hancock": "Allan Hancock College",
            "copper_mountain": "Copper Mountain College", "imperial_valley": "Imperial Valley College",
            "san_diego_miramar": "San Diego Miramar College", "norco": "Norco College", "mendocino": "Mendocino College",
            "mt_san_antonio": "Mt. San Antonio College", "palomar": "Palomar College", "berkeley_city": "Berkeley City College",
            "compton": "Compton College", "cerritos": "Cerritos College", "skyline": "Skyline College",
            "college_of_the_desert": "College of the Desert", "american_river": "American River College",
            "porterville": "Porterville College", "san_diego_mesa": "San Diego Mesa College",
            "college_of_the_canyons": "College of the Canyons", "las_positas": "Las Positas College",
            "pasadena_city": "Pasadena City College", "chabot": "Chabot College", "folsom_lake": "Folsom Lake College",
            "gavilan": "Gavilan College", "lassen": "Lassen College", "orange_coast": "Orange Coast College", "taft": "Taft College",
            "college_of_the_siskiyous": "College of the Siskiyous", "lemoore": "Lemoore College",
            "college_of_the_redwoods": "College of the Redwoods", "east_los_angeles": "East Los Angeles College",
            "chaffey": "Chaffey College", "crafton_hills": "Crafton Hills College", "fresno_city": "Fresno City College",
            "grossmont": "Grossmont College", "lake_tahoe_community": "Lake Tahoe Community College",
            "long_beach_city": "Long Beach City College", "los_angeles_city": "Los Angeles City College",
            "los_angeles_valley": "Los Angeles Valley College", "monterey_peninsula": "Monterey Peninsula College",
            "palo_verde": "Palo Verde College", "west_los_angeles": "West Los Angeles College",
            "woodland_community": "Woodland Community College", "yuba": "Yuba College", "barstow_community": "Barstow Community College",
            "cabrillo": "Cabrillo College", "college_of_alameda": "College of Alameda", "evergreen_valley": "Evergreen Valley College",
            "los_angeles_harbor": "Los Angeles Harbor College", "los_angeles_mission": "Los Angeles Mission College",
            "los_angeles_southwest": "Los Angeles Southwest College", "los_medanos": "Los Medanos College",
            "modesto_junior": "Modesto Junior College", "san_joaquin_delta": "San Joaquin Delta College",
            "solano_community": "Solano Community College", "west_valley": "West Valley College"}
CURRIQUNET = ("reedley", "merritt", "santa_ana", "cuesta", "irvine_valley", "feather_river")
# Rounds 6 and 7: colleges whose lists were read line by line. Each has a file under kb/program_outcomes_places/.
ROUND_6 = ("los_angeles_trade_technical", "san_diego_city", "shasta", "los_angeles_pierce", "college_of_san_mateo", "cosumnes_river",
           "santa_rosa_junior", "ohlone", "miracosta", "sacramento_city", "allan_hancock", "copper_mountain", "imperial_valley",
           "san_diego_miramar", "norco", "mendocino")
ROUND_7 = ("mt_san_antonio", "palomar", "berkeley_city", "compton", "cerritos", "skyline", "college_of_the_desert", "american_river",
           "porterville", "san_diego_mesa", "college_of_the_canyons", "las_positas", "pasadena_city", "chabot", "folsom_lake", "gavilan",
           "lassen", "orange_coast", "taft", "college_of_the_siskiyous", "lemoore", "college_of_the_redwoods", "east_los_angeles",
           "chaffey", "crafton_hills", "fresno_city", "grossmont", "lake_tahoe_community", "long_beach_city", "los_angeles_city",
           "los_angeles_valley", "monterey_peninsula", "palo_verde", "west_los_angeles", "woodland_community", "yuba", "barstow_community",
           "cabrillo", "college_of_alameda", "evergreen_valley", "los_angeles_harbor", "los_angeles_mission", "los_angeles_southwest",
           "los_medanos", "modesto_junior", "san_joaquin_delta", "solano_community", "west_valley")
BY_PLACE = ROUND_6 + ROUND_7
PLACES = os.path.join(HERE, "program_outcomes_places")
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
# The 2025-26 edition's running head: the section and the page's number, then the college and the edition.
SF_RUNNING = re.compile(r"City College of San Francisco 20\d\d[–-]20\d\d Catalog$")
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
        if line.startswith("##### PAGE") or line == READ_END:
            url = page = None
        elif url is None and line.startswith("url: "):
            url = line[5:]
        elif m:
            page = int(m.group(1))
            out.setdefault(url, {})[page] = []
        elif page and SF_RUNNING.match(line) and len(out[url][page]) == 1:
            out[url][page] = []
        elif page and not SF_FURNITURE.match(line):
            out[url][page] += [m.group(1), "Learning Outcomes:"] if (m := re.match(r"^(.*\S) ?Learning Outcomes:$", line)) else [line]
    return out


def joined(parts: list[str], words: set[str]) -> str:
    """The lines of one item as one text. A word the line's end breaks loses the hyphen when the catalog prints it whole
    elsewhere (perfor-/mance), and keeps it when it does not (health-/related). A line that ends in a slash takes no space."""
    text = parts[0]
    for part in parts[1:]:
        a, b = re.search(r"(\w+)-$", text), re.match(r"\w+", part)
        if a and b:
            text = (text[:-1] if (a.group(1) + b.group()).lower() in words else text) + part
        else:
            text += ("" if text.endswith("/") else " ") + part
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


# ── a page read's saved text: one part a page ────────────────────────────────
READ_PAGE = re.compile(r"(?m)^##### PAGE \d+\b.*\n")
READ_END = "=== COLLEGE PAGE READ JSON BEGIN ==="
READ_ENTRY = "--- the entry's program outcomes, one JSON line ---\n"
READ_TEXT = "--- the capture's text, innerText+tabs, line for line ---\n"
READ_CQ_TEXT = "--- the capture's text, as cq_page joins it ---\n"          # the same, where the page is a curriQunet entry


def read_parts(texts: list[str]) -> list[tuple[dict, str]]:
    """(a page's facts: url, final_url, access, status, title, h1; what the read printed under them), for each page of the
    reads."""
    out = []
    for t in texts:
        for part in READ_PAGE.split(t)[1:]:
            part = part.split(READ_END)[0]
            out.append((dict(re.findall(r"(?m)^(url|final_url|access|status|title|h1): (.*)$", part.split("\n---", 1)[0])), part))
    return out


def page_at(texts: list[str], url: str) -> str:
    """What the reads printed under one address, from the read that opened it."""
    return next(part for facts, part in read_parts(texts) if facts["url"] == url and facts.get("access") == "ok")


def host(url: str) -> str:
    return urllib.parse.urlparse(url or "").netloc.lower()


def site_of(slug: str) -> str:
    """The host of the college's catalog, from its own records."""
    for f in sorted(glob.glob(os.path.join(HERE, "program_requirements_college", slug, "records", "*.json"))):
        with open(f, encoding="utf-8") as fh:
            at = host(json.load(fh).get("source_url"))
        if at.endswith(".curriqunet.com"):
            return at
    raise SystemExit("no record of %s was read from a curriQunet catalog" % slug)


# ── curriQunet: the record's own entry, its Summary tab ──────────────────────
# An entry's title ends with its award, after a comma, a colon or a dash: "Literature, Certificate of Achievement".
CQ_TITLE = re.compile(r"^(?P<title>\S.*?)\s*(?:,|:|\s[-–]|[-–]\s)\s*(?P<award>(?:Associate|Certificate|Cert\b|Noncredit|Non-Credit|"
                      r"Bachelor|[AB]\.\s?[AS]\b|A[AS](?:-T)?\b|C[AN]\b).*)$", re.I)
# Santa Ana prints the program's state number under its title.
CQ_NUMBER = re.compile(r"^Program Control Number:\s*(\d{5})$")


# What a college types under the heading while it has no outcomes to print: a dash, a period or a number, or a note to itself.
NO_OUTCOME = re.compile(r"^[\W\d]*$|^\W*(?:(?:learning |program )*outcomes?(?:\(s\))? (?:need|to be|will be|not)\b.*|"
                        r"to be (?:added|determined)|tb[ad]|n/?a|none|pending|coming soon)\W*$", re.I)


ITEM_NUMBER = re.compile(r"^\d{1,2}[.)]\s+")


def apart(item: str) -> list[str]:
    """An item that holds several outcomes on one line, each after its number (1. ... 2. ... 3. ...) or a bullet, as one line
    an outcome; any other item as it is."""
    out, n = re.split(r"\s+•\s+", item), 2
    while re.match(r"1[.)]\s", item) and (m := re.search(r"\s+(?=%d[.)]\s)" % n, out[-1])):
        out[-1:] = [out[-1][:m.start()], out[-1][m.end():]]
        n += 1
    return out


def cq_rows(texts: list[str], site: str) -> tuple[list[dict], list[str]]:
    """(one row an entry read, the addresses that gave no entry). lines holds the heading and the list under it, and
    outcomes the lines of it that say something, without a typed number. An address a later read answers is read."""
    rows, unread = [], {}
    for facts, part in read_parts(texts):
        if host(facts.get("url")) != site:
            continue
        got = json.loads(part.split(READ_ENTRY, 1)[1].split("\n", 1)[0]) if READ_ENTRY in part else {}
        if not got.get("title"):
            unread[facts.get("url")] = "%s (%s)" % (facts.get("url"), got.get("error") or facts.get("access"))
            continue
        unread.pop(facts["url"], None)
        text, items = C.cq_line(got["title"]), [x for o in got.get("outcomes") or [] for x in apart(o)]
        m = CQ_TITLE.match(text)
        number = next((n.group(1) for n in map(CQ_NUMBER.match, got.get("head") or []) if n), None)
        rows.append(row(key=got["node"], title=m.group("title") if m else text, award=m.group("award").strip() if m else None,
                        control_number=number, address=facts["url"], heading=got.get("heading"), lines=[got["heading"]] + items if items else [],
                        outcomes=[ITEM_NUMBER.sub("", o) for o in items if not NO_OUTCOME.match(o)], entry=text, headings=got.get("headings") or 0,
                        page_sha256=sha(got.get("html") or "")))
    return rows, list(unread.values())


# ── Hartnell: the program's General tab in its Coursedog catalog ─────────────
# Its heading is the title, the award's letters and the program's code (Communication Studies 2.0 for Transfer Degree
# (AA-T) - AAT.COM2); the award stands under Program Type (A.A. - T Degree; CoA - CTE is a Certificate of Achievement).
HA_TITLE = re.compile(r"^(?P<title>\S.*?)\s+-\s+(?P<code>[A-Z0-9]+[.-][A-Z0-9.]+)$")
HA_LETTERS = re.compile(r"(?:\s+Degree)?\s*\([A-Z]{2,4}(?:-[A-Z])?\)$")


def captured(part: str) -> list[str]:
    """The page's text as the read printed it, line for line, a blank line as an empty one."""
    head = READ_TEXT if READ_TEXT in part else READ_CQ_TEXT
    text = part.split(head, 1)[1].split("\n--- ", 1)[0] if head in part else ""
    return ["" if x == "(blank)" else x for x in map(C.cq_line, text.split("\n"))]


def ha_rows(texts: list[str]) -> tuple[list[dict], list[str]]:
    """(one row a program, the addresses that gave no page). Each outcome stands under a line of its own, Outcome, and runs
    to the next blank line: a note under it (a fee) is no part of it. The college's address ends the tab."""
    rows, unread = [], []
    for facts, part in read_parts(texts):
        if host(facts.get("url")) != "hartnell.catalog.prod.coursedog.com":
            continue
        page = captured(part)
        lines = [x for x in page if x]
        head = next((HA_TITLE.match(x) for x in lines if HA_TITLE.match(x)), None)
        if not head:
            unread.append("%s (%s)" % (facts.get("url"), facts.get("access")))
            continue
        tab, items, item = page[page.index("Program Outcomes"):] if "Program Outcomes" in page else [], [], None
        tab = tab[:tab.index("Hartnell College")] if "Hartnell College" in tab else tab
        for x in tab:
            if x == "Outcome":
                item = []
                items.append(item)
            elif x and item is not None:
                item.append(x)
            elif item:
                item = None
        items = [" ".join(x) for x in items if x]
        award = next((lines[i + 1] for i, x in enumerate(lines[:-1]) if x == "Program Type"), None)
        rows.append(row(key=head.group("code"), title=HA_LETTERS.sub("", head.group("title")), award=award, address=facts["url"],
                        entry=head.group("title"), heading="Program Outcomes" if items else None,
                        lines=[x for x in tab if x] if items else [], outcomes=items, page_sha256=sha("\n".join(lines))))
    return rows, unread


# ── Foothill: one set above the program's awards ─────────────────────────────
# One page prints a list for each of its certificates, under a line of its own: Certificate of Achievement in X:
FH_AWARD_LINE = re.compile(r"^(Certificate of Achievement) in (.+):$")


def fh_section(lines: list[str], menu: list[str], name: str) -> list[str]:
    """The lines under a section's heading, up to the next heading the page's own menu names."""
    at = next((i for i in range(len(lines) - 1, -1, -1) if lines[i] == name), None)
    if at is None or name not in menu:
        return []
    ends = set(menu[menu.index(name) + 1:])
    end = next((i for i in range(at + 1, len(lines)) if lines[i] in ends), len(lines))
    return lines[at + 1:end]


def fh_rows(texts: list[str]) -> tuple[list[dict], list[str]]:
    """(one row a program page, or one a certificate where the page prints a list for each; the addresses that gave no
    page). The page lists its headings under On This Page; the set stands under Program Learning Outcomes and the awards it
    is for under Award Type(s). A line that ends in a colon leads into the list and is no outcome."""
    rows, unread = [], []
    for facts, part in read_parts(texts):
        if host(facts.get("url")) != "catalog.foothill.edu":
            continue
        lines = [x for x in captured(part) if x]
        top = next((i for i, x in enumerate(lines) if x == "On This Page"), None)
        if not top:
            unread.append("%s (%s)" % (facts.get("url"), facts.get("access")))
            continue
        title, menu = lines[top - 1], []
        for x in lines[top + 1:]:
            if x in menu:
                break
            menu.append(x)
        body = lines[top + 1 + len(menu):]
        got, name = fh_section(body, menu, "Program Learning Outcomes"), facts["url"].rstrip("/").rsplit("/", 1)[-1]
        sets = [[name, title, "; ".join(fh_section(body, menu, "Award Type(s)")) or None, []]]
        for x in got:
            own = FH_AWARD_LINE.match(x)
            if own:
                sets.append(["%s: %s" % (name, own.group(2)), own.group(2), own.group(1), []])
            sets[-1][3].append(x)
        for key, of, award, lines_ in sets if len(sets) == 1 or sets[0][3] else sets[1:]:
            rows.append(row(key=key, title=of, award=award, address=facts["url"], heading="Program Learning Outcomes" if lines_ else None,
                            lines=["Program Learning Outcomes"] + lines_ if lines_ else [], outcomes=[x for x in lines_ if not x.endswith(":")],
                            page_sha256=sha("\n".join(lines))))
    return rows, unread


# ── a catalog with a page for each department ────────────────────────────────
# slug: (the address its departments' pages stand under, the labels of the tab with the outcomes, those of the tab with the
# programs). Sierra's page prints each program whole in that tab, so its programs come from the catalog's own index of all of
# them, department by department.
DEPARTMENT_PAGES = {
    "sierra": ("https://catalog.sierracollege.edu/departments/", ("Student Learning Outcomes",), ()),
    "mt_san_jacinto": ("https://catalog.msjc.edu/instructional-programs/", ("Program Learning Outcomes", "Learning Outcomes"),
                       ("Degrees/Certificates",)),
    "victor_valley": ("https://catalog.vvc.edu/degrees-certificates/", ("LEARNING OUTCOMES",), ("PROGRAMS", "PROGRAM")),
}
PROGRAM_INDEX = {"sierra": "https://catalog.sierracollege.edu/degrees-certificates/"}
TAB = re.compile(r"(?m)^(?:\[Tab: (.*)\]|--- a tab panel the capture leaves out: (.*) ---)$\n?")
READ_CUT = re.compile(r"\(\d+ more (?:characters|lines)\)|\(part \d+ of \d+\)")
READ_WHOLE = "--- text (whole page) ---\n"
# A line of a department's list: Accounting, A.S. or Management Certificate of Achievement or Agribusiness: AS Degree.
LISTED = re.compile(r"^(?P<title>\S.*?),?\s+(?P<award>A\.?[AS]\.?(?:-T|/AS)?(?: \(Transfer\)| [Dd]egree)?|BS|"
                    r"(?:Low-Unit |Skills )?Certificate(?: \(AEMT\))?|(?:Noncredit )?Certificate of \w+(?: \w+)?|"
                    r"Certification(?: of Completion)?|Employment Concentration)$")
LISTED_UNDER = re.compile(r"(?:AA/AS )?(?:Non[- ])?(?:Transfer )?Degrees?|Certificates?|Employment Concentrations?|Also see .+|"
                          r"Programs of Study")
HEADS_THE_SET = re.compile(r"Program (?:Student )?Learning Outcomes(?: \(PSLOs\))?:?")
# The words that lead into a list, as the end of a line of its first five; all that stands before them introduces it.
LEADS_IN = re.compile(r"\b(?:able to|prepare students to):?$")
# A line that names the set below it: up to four words, each with a capital, and no closing mark (Home Health Aide).
NAMES_A_SET = re.compile(r"[A-Z]\w+(?: [A-Z]\w+){0,3}")
# The college's own words that the list is for every certificate and degree of the department.
FOR_ALL_AWARDS = re.compile(r"apply to all certificates and/or degrees|degree and related certificates will prepare")
UNSEEN = re.compile("[\u200b-\u200d\ufeff]")


def tabs_of(part: str) -> dict[str, list[str]]:
    """The lines of each tab of a page, by the tab's label."""
    out, marks = {}, list(TAB.finditer(part))
    for i, m in enumerate(marks):
        text = part[m.end():marks[i + 1].start() if i + 1 < len(marks) else len(part)].split("\n--- ", 1)[0]
        out[(m.group(1) or m.group(2)).strip()] = [x for x in map(C.cq_line, text.split("\n")) if x and x != "(blank)"]
    return out


def outcome_sets(lines: list[str]) -> list[tuple[str | None, list[str], list[str]]]:
    """(the set's name or None, its printed lines, its outcomes), for each set of an outcomes tab. A line that opens in lower
    case under a line with no closing mark is the rest of it. A bullet the page prints as text is no part of an outcome."""
    at = next((i for i, x in enumerate(lines[:5]) if LEADS_IN.search(x)), -1)
    sets = [(None, lines[:at + 1], [])]
    for x in lines[at + 1:]:
        if NAMES_A_SET.fullmatch(x):
            sets.append((x, [x], []))
            continue
        _name, taken, outcomes = sets[-1]
        taken.append(x)
        if outcomes and x[0].islower() and outcomes[-1][-1] not in ".;:!?":
            outcomes[-1] += " " + x
        else:
            outcomes.append(x.lstrip("• "))
    return [s for s in sets if s[2]]


def listed_program(line: str) -> dict | None:
    m = LISTED.match(UNSEEN.sub("", line).strip())
    return {"title": m.group("title").rstrip(" :"), "award": m.group("award")} if m else None


def program_index(text: str) -> dict[str, list[dict]]:
    """The programs of the catalog's index by department: a name that is no program heads the programs under it."""
    out, now = {}, None
    for x in map(C.cq_line, re.split(r"\n| · ", text)):
        got = listed_program(x)
        if got:
            now.append(got)
        elif x:
            now = out.setdefault(x, [])
    return out


def department_rows(slug: str, texts: list[str]) -> tuple[list[dict], dict]:
    """(one row a department's page, or one a set where the page names each; what else the reads say). A row holds the
    programs the college lists under the department. A program's own page, opened to see whether it prints outcomes, is
    named when it prints none."""
    base, with_outcomes, with_programs = DEPARTMENT_PAGES[slug]
    rows, seen = [], {"program_pages_with_no_outcomes": [], "lines_no_rule_reads": [], "pages_not_read": []}
    pages = [(f["url"], f, part) for f, part in read_parts(texts)]
    index = next((part for url, _f, part in pages if url == PROGRAM_INDEX.get(slug)), None)
    listed = program_index(index.split(READ_WHOLE, 1)[1]) if index else {}
    if index:
        seen["programs_from"] = {"address": PROGRAM_INDEX[slug], "page_sha256": sha(index.split(READ_WHOLE, 1)[1])}
    for url, facts, part in pages:
        key = url[len(base):].strip("/") if url.startswith(base) else ""
        if not key:
            continue
        if facts.get("access") != "ok":
            seen["pages_not_read"].append("%s (%s)" % (url, facts.get("access")))
            continue
        tabs = tabs_of(part)
        shown, menu = (next((t for t in labels if t in tabs), None) for labels in (with_outcomes, with_programs))
        if not shown and not menu and "/" in key:
            seen["program_pages_with_no_outcomes"].append(url)
            continue
        name, lines, programs = C.cq_line(facts["h1"]), list(tabs.get(shown) or []), list(listed.get(C.cq_line(facts["h1"])) or [])
        if any(READ_CUT.search(x) for x in lines + (tabs.get(menu) or [])):
            raise SystemExit("the read cut a tab of %s short; read the page again with a higher cap" % url)
        heading = lines.pop(0) if lines and HEADS_THE_SET.fullmatch(lines[0]) else shown
        covers, sets = next((x for x in lines if FOR_ALL_AWARDS.search(x)), None), outcome_sets(lines)
        for x in tabs.get(menu) or []:
            got = listed_program(x)
            programs += [got] if got else []
            if not got and not LISTED_UNDER.fullmatch(x) and x not in [s[0] for s in sets]:
                seen["lines_no_rule_reads"].append("%s: %s" % (key, x))
        for part_of, taken, outcomes in sets or [(None, [], [])]:
            rows.append(row(key=key + (": " + part_of if part_of else ""), title=part_of or name, department=name, address=url,
                            heading=heading if outcomes else None, lines=[heading] + taken if outcomes else [], outcomes=outcomes,
                            programs=programs, **({"covers": covers} if covers else {}), page_sha256=sha(part)))
    return rows, seen


# ── El Camino: one PDF of lists, and the catalog's programs by department ────
# The PDF prints a department's name, its division, a line Program SLOs: and the list, one bullet an outcome; where it
# prints no bullet the text is one outcome. A few departments only say where their list stands (See Education above.).
EC_LISTS = "https://www.elcamino.edu/academics/slo/docs/Program%20Student%20Learning%20Outcomes.pdf"
EC_CATALOG = "http://catalog.elcamino.edu/content.php?catoid=13&navoid=879"
EC_HEAD = re.compile(r"(Program SLO[sS]?:)\s*(.*)$")
EC_SEE = re.compile(r"See (.+?) (?:above|below)\.$")
EC_PAGE = re.compile(r"\[pdf page (\d+)\]")
# The words of four lists that say they are for the department's degrees and its certificates.
EC_FOR_ALL = re.compile(r"A\.A\. Degree, a certificate|both AS degrees and certificates|certificate program or degree program|"
                        r"A\.S\. degree, a program certificate")


def ec_list(body: list[str], words: set[str]) -> list[tuple[str | None, list[str], list[str]]]:
    """(the option a list is for or None, its lines, its outcomes), for each list of a department. A line with a bullet
    opens an outcome and the lines under it end it; a line that ends in a colon names an option or leads into a list."""
    bullets, sets = any(x.startswith("• ") for x in body), [(None, [], [])]
    for x in body:
        if x.endswith(":") and NAMES_A_SET.fullmatch(x[:-1]):
            sets.append((x[:-1], [x], []))
            continue
        _name, lines, items = sets[-1]
        lines.append(x)
        if x.startswith("• "):
            items.append([x[2:]])
        elif not (x.endswith(":") and x[0].isupper()) and (items or not bullets):
            if not items:
                items.append([])
            items[-1].append(x)
    return [(name, lines, [joined(i, words) for i in items]) for name, lines, items in sets if items]


def ec_rows(texts: list[str]) -> tuple[list[dict], dict[str, str]]:
    """(one row a list of the PDF; the departments that only name another one's list, with that name)."""
    part = page_at(texts, EC_LISTS)
    page, lines = 1, []
    for x in part[part.index("[pdf page 1]"):].split("\n"):
        m = EC_PAGE.fullmatch(x.strip())
        page = int(m.group(1)) if m else page
        text = C.cq_line(x.replace("\uf0b7", "• "))
        if not m and text and text != "(blank)":
            lines.append((page, text))
    words = {w.lower() for w in re.findall(r"\w+", part)}
    heads = [i for i, (_p, x) in enumerate(lines) if x.startswith("Division:")
             or (EC_HEAD.match(x) and not lines[i - 1][1].startswith("Division:"))]
    rows, sent = [], {}
    for i, k in zip(heads, heads[1:] + [len(lines) + 1]):
        name, body = lines[i - 1][1], [x for _p, x in lines[i:k - 1]]
        division = body.pop(0).split(":", 1)[1].strip() if body[0].startswith("Division:") else None
        see, head = EC_SEE.match(body[0]), EC_HEAD.match(body[0])
        if see:
            sent[name] = see.group(1)
            continue
        text = [x for x in [head.group(2)] + body[1:] if x]
        lead = joined([x for i, x in enumerate(text) if not any(y.startswith("• ") for y in text[:i + 1])] or [""], words)
        for part_of, taken, outcomes in ec_list(text, words):
            rows.append(row(key=name + (": " + part_of if part_of else ""), title=part_of or name, department=name, division=division,
                            address="%s#page=%d" % (EC_LISTS, lines[i - 1][0]), heading=head.group(1), lines=[head.group(1)] + taken,
                            outcomes=outcomes, **({"covers": lead} if EC_FOR_ALL.search(lead) else {})))
    return rows, sent


def ec_departments(texts: list[str], known: set[str]) -> dict[str, list[dict]]:
    """The catalog's departments, each with its division and its programs, and the programs it puts under none. A line with a
    bullet is a program, linked to its own page. A name above the line Go to information for it is a division, or one of the
    departments the PDF names (known); any other name is a department. A division may hold a program itself."""
    part = page_at(texts, EC_CATALOG)
    lines = [x for x in captured(part) if x]
    ends = next(i for i, x in enumerate(lines) if x.startswith("El Camino College > "))
    start = max(i for i, x in enumerate(lines[:ends]) if x == "Degrees and Certificates by Division")
    links = iter(re.findall(r"(?m)^- (.*?) -> (.*?)(?:&returnto=\d+)?$", part.split("--- the capture", 1)[0]))
    out, division = [], None
    for i, x in enumerate(lines[start + 1:], start + 1):
        if x.startswith("•"):
            words, address = next(links)
            if C.cq_line(words) != x.lstrip("• "):
                raise SystemExit("the catalog's list and its links part at %s" % x)
            got = listed_program(words) or {"title": C.cq_line(words), "award": None}
            out[-1]["programs"].append({**got, "address": address})
        elif i == ends:
            out.append({"department": None, "programs": []})
        elif i < ends and not x.startswith("Go to information for "):
            division = x if lines[i + 1].startswith("Go to information for ") and x not in known else division
            out.append({"department": x, "division": division, "programs": []})
    if next(links, None):
        raise SystemExit("the catalog links a program its list does not name")
    return {"departments": [d for d in out if d["department"] and d["programs"]], "under_no_department": out[-1]["programs"]}


# ── Cañada: a department's own pages ─────────────────────────────────────────
# canadacollege.edu/music/index.php prints the outcomes of Music; music/degree.php links each of its programs to the
# program's address in the catalog, which is the address our record carries and ends in the award (music-aa.php). The
# college's list of degrees names the programs of a department in words.
CA_LIST = "https://canadacollege.edu/degrees/index.php"
CA_HEAD = re.compile(r"Program Learning Outcomes(?: for (?P<award>A[AS]) (?P<title>.+?))?:?|What You Will Learn")
CA_LEAD = re.compile(r"Students .*\b(?:able to|ability to):$")
CA_ENDS = re.compile(r".*\?|Accounting Speaker Series|BACK TO TOP|Student Resources")
CA_HOW = re.compile(r"Assessment: ")
CA_LINK = re.compile(r"(?m)^- (.*?)(?:\n\(Opens in new tab\))? -> (https://catalog\.canadacollege\.edu/current/programs/(?:.*?-)(aa-t|as-t|aa|as|ca|cs)\.php)$")
CA_LISTED = re.compile(r"(?P<title>\S.*?) (?P<award>A[AS](?:-T)?|C[AS]) [\d.]+(?:\s?-\s?[\d.]+)? Units")


def ca_sets(lines: list[str]) -> list[dict]:
    """The lists of a department's page, each under a heading of its own. A list is the lines under its heading, and under
    the words that lead into it, up to an empty line; a line on how an outcome is assessed is no outcome."""
    out, i = [], 0
    while i < len(lines):
        m = CA_HEAD.fullmatch(lines[i])
        i += 1
        if not m:
            continue
        got = {"heading": m.group(), "award": m.group("award"), "title": m.group("title"), "lines": [], "outcomes": [], "covers": None}
        while i < len(lines) and not (got["outcomes"] and not lines[i]) and not CA_ENDS.fullmatch(lines[i]) and not CA_HEAD.fullmatch(lines[i]):
            x, i = lines[i], i + 1
            got["lines"] += [x] if x else []
            if CA_LEAD.match(x):
                got["covers"] = x if "degree or certificate" in x else None
            elif x and x[0].islower() and got["outcomes"]:
                got["outcomes"][-1] += " " + x
            elif x and not CA_HOW.match(x):
                got["outcomes"].append(x)
        out.append(got)
    return out


def ca_rows(texts: list[str]) -> tuple[list[dict], dict]:
    """(one row a department's page, or one a list where the page names the degree of each; the pages of departments that
    print none, among the rows, have no outcomes; what else the reads say)."""
    pages, seen = read_parts(texts), {"pages_that_answer_with_anothers": {}, "pages_not_read": []}
    programs, by_name, rows, done = {}, {}, [], set()
    for facts, part in pages:
        if facts.get("access") != "ok":
            continue
        folder = facts["url"].split("/")[3]
        if facts["url"] == CA_LIST:
            now = None
            lines = [x for x in captured(part) if x]
            for x, under in zip(lines, lines[1:] + [""]):
                m = CA_LISTED.fullmatch(x)
                if under == "Program Type Total Units":
                    now = by_name.setdefault(x, [])
                elif m and now is not None:
                    now.append({"title": m.group("title"), "award": m.group("award")})
        elif re.search(r"/degrees?\.php$", facts["url"]):
            programs[folder] = [{"title": C.cq_line(t), "award": a.upper(), "address": u} for t, u, a in CA_LINK.findall(part)]
    for facts, part in pages:
        url, folder = facts["url"].replace("://www.", "://"), facts["url"].split("/")[3]
        if facts.get("access") != "ok" and not any(f["url"] == facts["url"] and f.get("access") == "ok" for f, _p in pages):
            seen["pages_not_read"].append("%s (%s)" % (url, facts.get("access")))
        home = re.sub(r"index\.php$", "", (facts.get("final_url") or "").replace("://www.", "://"))
        if facts.get("access") != "ok" or not re.fullmatch(r"https://canadacollege\.edu/[a-z]+(?:/index\.php|/)?", url) or folder in ("degrees", "academics", "a-z"):
            continue
        if home.split("/")[3] != folder:
            seen["pages_that_answer_with_anothers"][url] = home
            continue
        if folder in done:
            continue
        done.add(folder)
        name = C.cq_line(facts["title"].split("|")[1])
        tabs = tabs_of(part)
        lines = captured(part) if READ_TEXT in part else [C.cq_line(x) for x in re.split(r"\n| · ", part.split(READ_WHOLE, 1)[1])]
        sets = ca_sets(["Program Learning Outcomes"] + tabs["Program Learning Outcomes"] if "Program Learning Outcomes" in tabs else lines)
        mine = programs.get(folder, []) + [p for p in by_name.get(name, []) if (p["title"], p["award"]) not in
                                           {(q["title"], q["award"]) for q in programs.get(folder, [])}]
        for s in sets or [{"heading": None, "award": None, "title": None, "lines": [], "outcomes": [], "covers": None}]:
            rows.append(row(key=folder + (": " + s["title"] if s["title"] else ""), title=s["title"] or name, award=s["award"], department=name,
                            address=facts["url"], heading=s["heading"], lines=[s["heading"]] + s["lines"] if s["outcomes"] else [],
                            outcomes=s["outcomes"], programs=mine, **({"covers": s["covers"]} if s["covers"] else {}), page_sha256=sha(part)))
    seen["programs_from"] = {"address": "each department's page of degrees, and " + CA_LIST}
    return rows, seen


# ── a list read line by line ─────────────────────────────────────────────────
# The colleges of rounds 6 and 7 print their outcomes in catalogs of many layouts, and many of the pages had been read for other
# work. A session read every list and wrote its places into the college's file (kb/program_outcomes_places/<slug>.json):
#   address      the page, where each program has one of its own; else the file's source, a PDF
#   heading, lead, outcomes, labels, aside     places in the read. labels are the names of groups inside the list, which
#                stay in lines; aside are the page's own top and foot, which do not
#   opens        for a list set as one paragraph (Porterville): the words each outcome begins with, as its line prints them,
#                in order. The paragraph is cut there, and only the mark between two outcomes falls away (;  and  2.)
#   then         the start of the line printed after the last outcome, or null where the page ends with it
#   programs     the record each list is for; the title, award and control number the page prints, in the lines named
#                points to; and for a match that is not exact its rule and the reason. page is the program's own page, where that page
#                says that its outcomes stand on another (Long Beach City's Cal-GETC): named counts its lines
#   without      the records that take nothing, each with its reason
# A place is a line of the read, counted from 1 as the read printed it, blank lines too: "25-26" on a web page, "36:25-26"
# on page 36 of a PDF, where the page stands once until another is named; "; " parts two items and " + " joins the two
# places of an item that a page's end breaks. A read that prints one section of a PDF alone (pdf_section in its plan, for a page
# that also names staff) gives no page number: section_page in the file is the page the section starts on, and its lines are
# counted from the section's first. Two catalogs print their outcomes in a tab of the page that the page's text leaves out
# (Mt. San Antonio, West Valley): tab in the file is its label, or the labels its pages give it, and the label and the tab's
# lines are counted on after the page's last line. A short page read without the capture's view prints its short lines joined by
# a middle dot: each piece between two dots counts as a line (San Diego Mesa's and Taft's own pages of their programs).
READ_SECTION = "--- the PDF's section the plan names ("
LIGATURES = str.maketrans({"\ufb00": "ff", "\ufb01": "fi", "\ufb02": "fl", "\ufb03": "ffi", "\ufb04": "ffl"})
PLACE_MARK = re.compile(r"^(?:\d{1,2}[.)]|[•●])\s+")
NUMBER_LAST = re.compile(r"^(.*\S)\s+(\d{1,2}\.)$")
# A program's heading over its list, which is no outcome: Program Learning Outcomes (PLOs), UNIVERSITY STUDIES DEGREE LEARNING
# OUTCOMES:, each word with a capital. heading_only (_course_outcomes_headings.py) knows a course's.
PLACE_HEAD = re.compile(r"^(?:[A-Z][\w'’]*\s+)*(?:Outcome|OUTCOME)(?:[sS]|\(s\))?(?:\s*\([^)]*\))?\s*:?$")
# A label a college prints with an outcome: PSLO 1: or EPSLOs #1: before it, (PSLO-1) behind it.
PLACE_LABEL = re.compile(r"^(?:EPSLOs?|P?SLO|PLSO|PLO)\s*#?\s*\d{1,2}\s*[.:]\s*|\s*\((?:P?SLO|PLSO|PLO)[ -]?\d{1,2}\)(?=\.?$)")


def places(slug: str) -> dict:
    with open(os.path.join(PLACES, slug + ".json"), encoding="utf-8") as fh:
        return json.load(fh)


def spans(said: str | None) -> list[list[tuple[int | None, int, int]]]:
    """The places of one field: a list of (page or None, first line, last line) an item."""
    out, page = [], None
    for item in said.split("; ") if said else []:
        out.append([])
        for piece in item.split(" + "):
            at, _, lines = piece.rpartition(":")
            page, (a, _, b) = int(at) if at else page, lines.partition("-")
            out[-1].append((page, int(a), int(b or a)))
    return out


def unlabeled(text: str) -> str:
    return PLACE_LABEL.sub("", text)


def place_key(place: dict, program: dict) -> str:
    """The key of a program's row: the page its list stands on, where it stands in a PDF, its title and its award."""
    page = spans(place["heading"])[0][0][0]
    return "%s%s – %s" % ("p.%d " % page if page else "", program["title"], program["award"])


def place_pages(doc: dict, texts: list[str]) -> dict[tuple, list[str]]:
    """The lines of each page the reads printed, by address and PDF page: a blank line stays, as an empty one. The tab the
    college's file names stands after its page's lines, under its label. A letter the PDF's text sets in another form is the
    common one, and one it breaks is as the college's file mends it (mended)."""
    out, page, mended = {}, None, dict.fromkeys(doc.get("mended") or {}, 0)

    def clean(x: str) -> str:
        for broken, whole in (doc.get("mended") or {}).items():
            mended[broken] += x.count(broken)
            x = x.replace(broken, whole)
        return UNSEEN.sub("", x.translate(LIGATURES))

    for facts, part in read_parts(texts):
        if facts["url"] != doc["source"]:
            tabs, named = tabs_of(part), doc.get("tab") or []
            tab = next(([k] + tabs[k] for k in ([named] if isinstance(named, str) else named) if tabs.get(k)), [])
            shown = captured(part) if READ_WHOLE not in part else [C.cq_line(x) for x in re.split(r"\n| · ", part.split(READ_WHOLE, 1)[1].split("\n--- ", 1)[0])]
            out.setdefault((facts["url"], None), [clean(x) for x in shown + tab])
            continue
        page = None
        for line in part.split("\n"):
            m = re.match(r"\[pdf page (\d+)\]", line)
            if m or line.startswith(READ_SECTION):
                page = int(m.group(1)) if m else doc["section_page"]
                out[(facts["url"], page)] = []
            elif page:
                out[(facts["url"], page)].append(clean(C.cq_line("" if line == "(blank)" else line)))
    if not all(mended.values()):
        raise SystemExit("%s: the read has no %s to mend" % (doc["slug"], [k for k, n in mended.items() if not n]))
    return out


# What a paragraph sets between two of its outcomes: a mark, the next one's number, or its lead-in said again (cut_apart also takes
# off the words before the first outcome where they stand again, the course each one is printed behind).
BETWEEN = r"""\s*(?:[;,•●▪]|(?<![\w-])and|(?<!\S)\(?%d[.)]|(?<=\n)%d|
(?i:upon (?:successful )?completion of (?:the|this) [\w -]{4,20}?,? (?:the )?students? (?:will|should) be able to:?))\s*$""".replace("\n", "").replace(" ", r"\s+")


def cut_apart(lines: list[str], opens: list[str]) -> tuple[list[str], list[list[str]]] | None:
    """A paragraph cut where its outcomes open: (the lines before the first one, the lines of each), or None when its lines do
    not hold those words in that order. What stands between two outcomes (BETWEEN) is in neither."""
    text, at, starts, pieces = "\n".join(lines), 0, [], []
    for words in opens:
        at = text.replace("\n", " ").find(words, at)          # words a line's end parts are found too
        if at < 0:
            return None
        starts.append(at)
        at += len(words)
    for n, (a, b) in enumerate(zip([0] + starts, starts + [len(text)])):
        piece = text[a:b] if n else re.sub(r"(?<!\S)\(?1[.)]?\s*$", "", text[:b])
        between = re.compile(BETWEEN % (n + 1, n + 1))
        again = re.compile(r"\s*%s\s*$" % r"\s+".join(map(re.escape, " ".join(pieces[0]).split()))) if n and pieces[0] else None
        while 0 < n < len(opens) and (m := between.search(piece) or again and again.search(piece)):
            piece = piece[:m.start()]
        pieces.append([x.strip() for x in piece.split("\n") if x.strip()])
    return pieces[0], pieces[1:]


def place_list(doc: dict, pages: dict, words: set[str], place: dict) -> tuple[list[str], list[str], list[str]]:
    """One list, from its places: (the heading and any lead-in, the lines under them, the outcomes). It is held to what the
    file says of it: every line from the heading to the last outcome is in one of its fields, the line after it is the one the
    file names, and no outcome is empty, a heading, a lead-in (it ends in a colon), or still under its mark or its label."""
    address = place.get("address") or doc["source"]

    def stop(why: str):
        raise SystemExit("%s, the list at %s %s: %s" % (doc["slug"], address, place["heading"], why))

    def line(at: tuple) -> str:
        page = pages.get((address, at[0]), [])
        return page[at[1] - 1] if at[1] <= len(page) else stop("the read has no line %d there" % at[1])

    def lines_of(field: str) -> list[list[tuple]]:
        return [[(p, n) for p, a, b in item for n in range(a, b + 1)] for item in spans(place.get(field))]

    head, items = sum(lines_of("heading") + lines_of("lead"), []), lines_of("outcomes")
    labels, aside = sum(lines_of("labels"), []), sum(lines_of("aside"), [])
    (first, start), (last, end) = head[0], items[-1][-1]
    said = [(p, n) for p in ([None] if first is None else range(first, last + 1)) for n in range(1, len(pages.get((address, p), [])) + 1)
            if (p, n) not in aside and line((p, n))]          # every line of its pages that says something, less the page's top and foot
    stray = [x for x in said if (first, start) <= x <= (last, end) and x not in head + sum(items, []) + labels]
    if stray:
        stop("line %s is in none of its fields: %s" % (stray[0], line(stray[0])[:80]))
    after = next((line(x) for x in said if x > (last, end)), None)
    if (after is None) != (place["then"] is None) or not (after or "").startswith(place["then"] or ""):
        stop("the line after it is %r" % (after or "")[:80])
    shown, texts = [line(x) for x in head], [[line(x) for x in item] for item in items]
    if place.get("opens"):              # one paragraph, cut where each outcome opens
        before, texts = cut_apart(sum(texts, []), place["opens"]) or stop("its paragraph does not hold the words its outcomes open with")
        if before and items[0][0] not in head:
            stop("its first outcome opens after words in none of its fields: %s" % before[0][:80])
        shown = [line(x) for x in head if x not in items[0]] + ([joined(before, words)] if before else [])
        items = [[(*items[0][0], n)] for n in range(len(texts))]
    elif items[0][0] in head:           # the lead-in, or the heading with it, and the first outcome stand on one line
        before, cut, texts[0][0] = line(items[0][0]).partition(doc["lead_in_ends"])
        shown = [line(x) for x in head if x != items[0][0]] + [(before + cut).strip()]
        if not cut:
            stop("its first line has no %r" % doc["lead_in_ends"])
    if doc.get("number_last"):          # the PDF's text sets an item's number at the end of its first line
        texts = [[NUMBER_LAST.sub(r"\2 \1", t[0])] + t[1:] for t in texts]
    outcomes = [unlabeled(PLACE_MARK.sub("", joined(t, words))) for t in texts]
    wrong = [t for t, own in zip(outcomes, texts) if len(t) < 12 or t.endswith(":") or any(PLACE_HEAD.match(x) or H.heading_only(x) for x in own)
             or H.OUTCOME_LABEL.match(t) or PLACE_MARK.match(t) or PLACE_LABEL.search(t)]
    if wrong:
        stop("no outcome: %s" % wrong[0][:80])
    in_order = sorted([(item[0], t) for item, t in zip(items, texts)] + [(x, [line(x)]) for x in labels], key=lambda x: x[0])
    return shown, [x for _at, t in in_order for x in t], outcomes


def place_rows(slug: str, texts: list[str]) -> tuple[list[dict], dict]:
    """(one row a program the college's file names, what the file says of the read). A program's title, award and control
    number stand in the lines the file names for them, or the build stops."""
    doc = places(slug)
    pages, rows = place_pages(doc, texts), {}
    words = {w.lower() for ls in pages.values() for x in ls for w in re.findall(r"\w+(?!-$)\b", x)} | set(doc.get("whole_words") or [])
    for place in doc["lists"]:
        address, page = place.get("address") or doc["source"], spans(place["heading"])[0][0][0]
        shown, lines, outcomes = place_list(doc, pages, words, place)
        for program in place["programs"]:
            named = [pages[(program.get("page") or address, p)][n - 1] for item in spans(program["named"]) for p, a, b in item for n in range(a, b + 1)]
            said = (" ".join(named), joined(named, words))      # a title the line's end breaks (Cal-/GETC) is joined as an outcome is
            absent = [k for k in ("title", "award", "control_number") if program.get(k) and not any(program[k] in x for x in said)]
            new = row(key=place_key(place, program), title=program["title"], award=program["award"], control_number=program.get("control_number"),
                      address=address + ("#page=%d" % page if page else ""), heading=shown[0], lines=shown + lines, outcomes=outcomes, named=named,
                      **({} if page else {"page_sha256": sha("\n".join(pages[(address, None)]))}))
            if absent or rows.setdefault(new["key"], new) != new:
                raise SystemExit("%s %s: %s" % (slug, program["record"], "the lines named do not hold its %s" % ", ".join(absent) if absent
                                                else "a second row under the key %s" % new["key"]))
    pdf = "\n".join(x for (url, page), ls in pages.items() if page for x in ls)
    return list(rows.values()), {"road": "catalog_pdf" if pdf else "catalog_page", "source": doc["source"], "read_date": doc["read_date"],
                                 "read_runs": doc["read_runs"], "places": "kb/program_outcomes_places/%s.json" % slug,
                                 **({"text_sha256": sha(pdf)} if pdf else {})}


# ── the file ─────────────────────────────────────────────────────────────────
def rows_of(doc: dict) -> list[dict]:
    """The file's printed rows: programs, or departments where the college sets one list for each."""
    return doc.get("departments") or doc["programs"]


def saved(files: list[str]) -> list[str]:
    out = []
    for f in files:
        with open(f, encoding="utf-8") as fh:
            out.append(fh.read())
    return out


# The words of a control that shows or hides a part of the page, where the page's text has them in front of an outcome
# (Toggle the visibility of the item detail panel Analyze and apply ...): its verb, small words, the part it moves, and then
# the outcome with a capital of its own. An outcome that only opens like one (Show discretion with and implement ...) is whole.
CONTROL = re.compile(r"^(?:(?:Toggle|Show|Hide|Expand|Collapse|Open|Close)(?: (?:the|this|visibility|display|of|item|detail))*"
                     r" (?:panel|section|menu|row|item|details?|description|content)|Show (?:more|less)|(?:Expand|Collapse) all)"
                     r"(?:\s+(?=[A-Z])|$)")


def less_controls(outcomes: list[str]) -> list[str]:
    """The outcomes without a control's words in front of them. A line that holds nothing else is no outcome."""
    return [t for t in (CONTROL.sub("", o) for o in outcomes) if t]


def document(slug: str, rows: list[dict], source: dict) -> dict:
    """The college's file. Every reader's rows pass here, so here each outcome loses a control's words."""
    rows = [{**r, "outcomes": less_controls(r["outcomes"])} for r in rows]
    if source["road"] == "department_page":
        said = ("one row a department, and the catalog's lists that say which department a program is in; filed by "
                "kb/_program_outcomes_printed.py. The college prints none for a single program.")
        counts = {"departments": len({r["department"] for r in rows}), "outcomes": sum(len(r["outcomes"]) for r in rows)}
        if slug != "san_diego_of_continuing_education":
            said = ("one row a department's list, and the programs the college puts under a department; filed by "
                    "kb/_program_outcomes_printed.py. lines holds what the page prints; every outcome stands in it.")
            counts = {"departments": counts["departments"], "lists": sum(1 for r in rows if r["outcomes"]), "outcomes": counts["outcomes"]}
        return {"_readme": "The learning outcomes %s prints, %s" % (COLLEGES[slug], said), "college": COLLEGES[slug], "slug": slug, **source,
                "counts": counts, "departments": sorted(rows, key=lambda r: r["key"])}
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
                                              "the others: the saved text of each page read, in order")
    ap.add_argument("--catalog", nargs="+", help="San Diego: the catalog's saved text, one file a page read, in order")
    ap.add_argument("--catalog-read", nargs="+", metavar="DATE RUN",
                    help="San Diego: the day the catalog was read, then the number of each page read")
    ap.add_argument("--date", help="the day the pages were read, YYYY-MM-DD; a college of BY_PLACE has it in its own file")
    ap.add_argument("--run", nargs="+", help="the page read's run number, where a runner read the page; one a file of --page")
    a = ap.parse_args(argv)
    run = a.run[0] if a.run else None
    if not a.date and a.slug not in BY_PLACE:
        ap.error("--date is required")
    if a.slug in BY_PLACE:
        rows, source = place_rows(a.slug, saved(a.page or []))
    elif a.slug == "rio_hondo":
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
    elif a.slug in CURRIQUNET + ("hartnell", "foothill"):
        texts = []
        for f in a.page:
            with open(f, encoding="utf-8") as fh:
                texts.append(fh.read())
        rows, unread = ha_rows(texts) if a.slug == "hartnell" else fh_rows(texts) if a.slug == "foothill" else \
            cq_rows(texts, site_of(a.slug))
        source = {"road": "catalog_page", "source": "each empty record's own program in the catalog", "read_date": a.date, "read_runs": a.run,
                  "pages_not_read": unread}
    elif a.slug in DEPARTMENT_PAGES:
        texts = saved(a.page)
        rows, seen = department_rows(a.slug, texts)
        source = {"road": "department_page", "source": DEPARTMENT_PAGES[a.slug][0], "read_date": a.date, "read_runs": a.run, **seen}
    elif a.slug == "el_camino":
        texts = saved(a.page)
        rows, sent = ec_rows(texts)
        source = {"road": "department_page", "source": EC_LISTS, "read_date": a.date, "read_runs": a.run, "sent_to_another_list": sent,
                  "catalog": {"address": EC_CATALOG, **ec_departments(texts, {r["department"] for r in rows})}}
    elif a.slug == "ca_ada":
        texts = saved(a.page)
        rows, seen = ca_rows(texts)
        source = {"road": "department_page", "source": "https://canadacollege.edu/", "read_date": a.date, "read_runs": a.run, **seen}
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
