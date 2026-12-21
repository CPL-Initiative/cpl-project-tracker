#!/usr/bin/env python3
"""The program-source census reads a college's site the way a person would.

WHY. The census (kb/_program_source_census.py) fills one registry row per
college: the current catalog's address and year, the platform serving it, any
program-map source, and whether the site answered. Every later phase of the
program requirements harvest picks its extraction method from that row, so a
wrong row sends the harvest to the wrong reader. The ways it goes wrong are
known before any page is read:

  * a LIBRARY catalog link ("Search the catalog") taken for the course catalog;
  * last year's catalog, or an archive, outranking the current one;
  * a footer link to a vendor's curriculum system read as the catalog's
    platform, when the page's own assets name a different vendor;
  * a bot-challenge page ("Just a moment...") with HTTP 200 counted as a read;
  * a page robots.txt disallows loaded anyway (Sam's call 5 on sheet 23 is
    conditional on a polite read);
  * and, from the first full read (run 37137334059): a district page's sibling
    catalog taken for this college's, a homepage failure that skipped the
    catalog.<domain> probe, a hop onto an older year or a change log, and link
    text lost inside a hidden menu;
  * and, from the second (run 37139324090): a sibling's catalog taken when the
    district page has none for this college, an eLumen slug read as a year, a
    "Class Schedule & Catalog" link scored as a schedule, and an addendum or a
    yearly PDF chosen over the catalog host on the same page;
  * and, from the first apply (run 37142060932): an older year taken over a
    newer one on the same host because the newer link's words were misspelled;
  * and, from the S322 branch reads (runs 37154900912, 37156161286): a
    college's older link outranking the year a vendor catalog's own banner
    names, and a timeout that would have erased a known address on apply.

Each is pinned below against the module's OWN functions, with no browser and
no network. Run from repo root: python3 tests/program_source_census_test.py
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_source_census as C  # noqa: E402

failures = []


def check(cond, msg):
    if not cond:
        failures.append(msg)


# ── The browser is a runner-only dependency ──────────────────────────────────
check("playwright" not in sys.modules,
      "importing the census pulled in playwright; the pure half must load without it")

# ── Who is reading: the request names the CPL Initiative ─────────────────────
check("CPL Initiative" in C.UA_SUFFIX and C.UA_TOKEN in C.UA_SUFFIX,
      "the user agent must name the CPL Initiative and carry the census token")
check("@" not in C.UA_SUFFIX, "no email address belongs in the user agent")

# ── Seeds: the CEO list reduced to site roots ────────────────────────────────
cols = C.load_colleges()
check(len(cols) == 118, "the CEO list seeds 118 colleges, got %d" % len(cols))
check(all(c["homepage_url"].startswith("https://") for c in cols),
      "every seed homepage is https")
hosts = {c["college"]: c["homepage_url"] for c in cols}
check(hosts.get("College of Marin") == "https://www.marin.edu/",
      "Marin's seed is its own root, not the president's profile host")
check(not any("president." in u or "omniweb" in u or "profiles." in u
              for u in hosts.values()),
      "no seed may sit on a president's or vendor's host")
check(hosts.get("Cerritos College") == "https://www.cerritos.edu/",
      "a plain CEO page reduces to its site root")

# ── Catalog links ────────────────────────────────────────────────────────────
CUR = 2026
links = [
    {"text": "Library Catalog", "href": "https://library.cerritos.edu/catalog"},
    {"text": "Search the catalog", "href": "https://cerritos.edu/library/search"},
    {"text": "Class Schedule", "href": "https://www.cerritos.edu/schedule/"},
    {"text": "2024-2025 Catalog (archive)",
     "href": "https://www.cerritos.edu/catalog/archive/2024-2025.pdf"},
    {"text": "College Catalog", "href": "https://catalog.cerritos.edu/"},
    {"text": "2026-2027 Catalog Addendum",
     "href": "https://www.cerritos.edu/catalog/addendum-2026-27.pdf"},
    {"text": "Apply", "href": "https://www.cerritos.edu/apply"},
    {"text": "Catalog", "href": "mailto:catalog@cerritos.edu"},
]
cands = C.pick_catalog_candidates(links, CUR)
check(cands and cands[0]["href"] == "https://catalog.cerritos.edu/",
      "the college catalog on catalog.<host> ranks first, got %r" % (cands[:1],))
check(not any("library" in c["href"] for c in cands),
      "a library catalog link is never a candidate")
check(not any(c["href"].startswith("mailto:") for c in cands),
      "a mailto link is never a candidate")
check(not any("archive/2024" in c["href"] for c in cands),
      "a two-year-old archived catalog is never a candidate")
s_cur = C.score_catalog_link("2026-2027 Catalog", "https://x.edu/catalog/2026-27.pdf", CUR)
s_old = C.score_catalog_link("2023-2024 Catalog", "https://x.edu/catalog/2023-24.pdf", CUR)
check(s_cur > s_old, "the current year's catalog outscores an older one")
check(C.score_catalog_link("Catalog", "/catalog", CUR) < 0,
      "a relative href is not resolved here and never scores")

# ── Academic years ───────────────────────────────────────────────────────────
check(C.parse_catalog_year("2026-2027 College Catalog") == "2026-2027", "four-digit pair")
check(C.parse_catalog_year("Catalog 2025–26") == "2025-2026", "en dash and two-digit end")
check(C.parse_catalog_year("catalog_2026_27.pdf") == "2026-2027", "underscore in a filename")
check(C.parse_catalog_year("Updated 2026-12-01") is None,
      "a date is not an academic year (12 does not follow 2026)")
check(C.parse_catalog_year("2026-2028 two-year plan") is None,
      "a two-year span is not an academic year")
check(C.parse_catalog_year("", "Archive: 2024-2025, 2025-2026") == "2025-2026",
      "the latest pair in the first text that names one")
check(C.parse_catalog_year("2031-2032", max_start=2027) is None,
      "a year past the horizon is not the current catalog")

# ── Platform fingerprints: the page's own assets outrank its text ───────────
p, tier = C.fingerprint_platform(
    "https://catalog.cerritos.edu/",
    ["https://catalog.cerritos.edu/courseleaf/courseleaf.css"],
    '<footer><a href="https://cerritos.curriqunet.com/">Curriculum</a></footer>')
check((p, tier) == ("courseleaf", "assets"),
      "assets naming CourseLeaf outrank a footer link to curriQunet, got %r" % ((p, tier),))
p, tier = C.fingerprint_platform(
    "https://cerritos.edu/catalog", [], "<html>Powered by Clean Catalog</html>")
check((p, tier) == ("cleancatalog", "html"), "a text-only hit is reported as tier html")
check(C.fingerprint_platform("https://x.smartcatalogiq.com/en/2026-2027/catalog", [], "")
      == ("smartcatalog", "url"), "a vendor host is a URL-tier hit")
check(C.fingerprint_platform("https://catalog.x.edu/content.php?catoid=12", [], "")[0]
      == "acalog", "Acalog's catoid query string")
check(C.fingerprint_platform("https://x.edu/academics/catalog", [], "<p>Our catalog</p>")
      == ("custom_html", "none"), "no vendor sign reads as custom HTML")

# ── Access ───────────────────────────────────────────────────────────────────
check(C.classify_access(200, "Just a moment...") == "blocked",
      "a challenge page served with 200 is blocked, not ok")
check(C.classify_access(403, "") == "blocked", "403 is blocked")
check(C.classify_access(404, "") == "not_found", "404 is not_found")
check(C.classify_access(None, "", "net::ERR_NAME_NOT_RESOLVED") == "unreachable",
      "a navigation error is unreachable")
check(C.classify_access(200, "2026-2027 Catalog") == "ok", "a plain 200 is ok")

# ── robots.txt is honored for our token and for everyone ─────────────────────
robots_all = "User-agent: *\nDisallow: /catalog/\n"
check(not C.robots_allows(robots_all, "https://x.edu/catalog/programs/"),
      "a path robots.txt disallows for * is never loaded")
check(C.robots_allows(robots_all, "https://x.edu/"), "the rest of the site stays open")
robots_us = "User-agent: %s\nDisallow: /\n\nUser-agent: *\nAllow: /\n" % C.UA_TOKEN
check(not C.robots_allows(robots_us, "https://x.edu/"),
      "a rule naming our token is honored")
check(C.robots_allows(None, "https://x.edu/catalog/"), "no robots.txt means no rule")

# ── Sequence and curriculum-system signals ───────────────────────────────────
check(C.sequence_signal([{"text": "Program Maps",
                          "href": "https://miramar.programmapper.com/"}])
      == ("ppm", "https://miramar.programmapper.com/"), "a Program Mapper host is PPM")
check(C.sequence_signal([{"text": "Degree Maps", "href": "https://x.edu/maps"}])
      == ("program_map_page", "https://x.edu/maps"), "a page named as maps")
check(C.sequence_signal([{"text": "Maps & Directions", "href": "https://x.edu/campus-map"}])
      == ("none_found", None), "a campus map is not a program map")
check(C.cms_signal([{"text": "Curriculum", "href": "https://x.curriqunet.com/"}])
      == "https://x.curriqunet.com/", "a curriQunet host is a CMS view")

# ── Method and format ────────────────────────────────────────────────────────
check(C.catalog_format("pdf", "https://x.edu/catalog.pdf", "", 0) == "single_pdf", "a PDF")
check(C.catalog_format("custom_html", "https://x.edu/catalog", "", 12) == "pdf_by_section",
      "a page linking many PDFs is a catalog by section")
check(C.best_method("courseleaf", "html_per_program") == "platform_reader", "vendor reader")
check(C.best_method("pdf", "single_pdf") == "pdf_extraction", "PDF extraction")
check(C.best_method("custom_html", "unknown") == "unknown",
      "custom HTML claims no method until a reader exists")

# ── The vendor link one hop past a college's own catalog page ───────────────
# The first dry run on main (2026-10-03, run 37136549708) stopped at the
# college's own page for Berkeley City, Butte and Bakersfield while the catalog
# sat one vendor link away, and Cabrillo's only vendor link was a login page.
berkeley = [
    {"text": "Fall Schedule", "href": "https://www.berkeleycitycollege.edu/schedule"},
    {"text": "Course Catalog", "href": "https://bcc.curriqunet.com/catalog/view/"},
    {"text": "Library", "href": "https://library.berkeleycitycollege.edu/catalog"},
]
hop = C.vendor_catalog_link(berkeley, CUR)
check(hop and hop["href"] == "https://bcc.curriqunet.com/catalog/view/",
      "the curriQunet catalog link is the hop, got %r" % (hop,))
check(C.vendor_catalog_link(
    [{"text": "Curriculum (Coursedog)",
      "href": "https://app.coursedog.com/#/login/cabrillo_colleague_ethos"}], CUR) is None,
      "a vendor login page is never the catalog")
check(C.vendor_catalog_link(
    [{"text": "Catalog editor", "href": "https://x.elumenapp.com/catalog/login"}], CUR) is None,
      "a login path on a vendor catalog host is never the catalog")
check(C.vendor_catalog_link(
    [{"text": "Program Review", "href": "https://x.curriqunet.com/DynamicReports/AllFieldsReportByEntity/1"}],
    CUR) is None, "a vendor link whose path names no catalog is not a hop")
bakersfield = [
    {"text": "2025-2026 Catalog", "href": "https://bakersfield.elumenapp.com/catalog/2025-2026-Catalog/about-bc"},
    {"text": "2026-2027 Catalog", "href": "https://bakersfield.elumenapp.com/catalog/2026-2027-Catalog/about-bc"},
]
hop = C.vendor_catalog_link(bakersfield, CUR)
check(hop and "2026-2027" in hop["href"], "the current year's vendor catalog wins, got %r" % (hop,))
check(C.vendor_catalog_link([{"text": "Catalog", "href": "https://catalog.x.edu/"}], CUR)["href"]
      == "https://catalog.x.edu/", "a catalog.* host is a hop without a vendor name")
check(C.vendor_catalog_link([{"text": "Catalog", "href": "/catalog"}], CUR) is None,
      "a relative href is never a hop")

# ── The first full read's gaps (run 37137334059, 2026-10-03) ────────────────
# A district page lists every college's catalog. Miramar and San Diego
# Continuing Education were both handed City College's 2026-27 catalog, and
# City's own alias city25-26 read no year at all.
check(C.short_year_in_vendor_path(
    "https://sdccd.curriqunet.com/catalog/alias/city26-27/iq/15489") == "2026-2027",
      "a two-digit year pair in a vendor alias is an academic year")
check(C.short_year_in_vendor_path("https://www.x.edu/news/10-11-open-house") is None,
      "off a vendor host a two-digit pair is not read")
check(C.short_year_in_vendor_path(
    "https://x.curriqunet.com/files/2026-04/catalog") is None,
      "a year-month folder is not an academic year")
check(C.year_of_link("Catalog", "https://sdccd.curriqunet.com/catalog/alias/city25-26") == 2025,
      "a link's short vendor year ranks it")
check(C.college_tokens("San Diego Miramar College") == {"diego", "miramar"},
      "generic words name no college, got %r" % (C.college_tokens("San Diego Miramar College"),))
check(C.college_tokens("Cañada College") == {"canada"}, "accents fold to plain letters")
sdccd = [
    {"text": "San Diego City College", "href": "https://sdccd.curriqunet.com/catalog/alias/city26-27"},
    {"text": "San Diego Mesa College", "href": "https://sdccd.curriqunet.com/catalog/alias/mesa26-27"},
    {"text": "San Diego Miramar College", "href": "https://sdccd.curriqunet.com/catalog/alias/miramar26-27"},
    {"text": "College of Continuing Education",
     "href": "https://sdccd.curriqunet.com/catalog/alias/cce26-27"},
]
for name, want in (("San Diego Miramar College", "miramar26-27"),
                   ("San Diego City College", "city26-27"),
                   ("San Diego Mesa College", "mesa26-27"),
                   ("San Diego College of Continuing Education", "cce26-27")):
    hop = C.vendor_catalog_link(sdccd, CUR, name)
    check(hop and hop["href"].endswith(want),
          "%s takes its own catalog from the district page, got %r" % (name, hop))
hop = C.vendor_catalog_link(
    [{"text": "Miramar College", "href": "https://sdccd.curriqunet.com/catalog/alias/miramar25-26"},
     {"text": "City College", "href": "https://sdccd.curriqunet.com/catalog/alias/city26-27"}],
    CUR, "San Diego Miramar College")
check(hop and "miramar25-26" in hop["href"],
      "the college's own catalog outranks a sibling's newer one, got %r" % (hop,))
check(C.vendor_catalog_link(
    [{"text": "Catalog Change Log",
      "href": "https://porterville.elumenapp.com/catalog/firstcatalog/changelog"}], CUR) is None,
      "a vendor change log is never the catalog")
check(C.score_catalog_link("Catalog Change Log", "https://x.edu/catalog/change-log", CUR) < 3,
      "a catalog change log is never a candidate")
check("textContent" in C.LINKS_JS,
      "link text falls back to textContent: innerText is empty inside a hidden menu")


class FakeReader:
    """Serves canned pages to census_one; a missing URL is unreachable."""

    def __init__(self, pages):
        self.pages, self.loads, self.seen = pages, 0, []

    def load(self, url):
        self.loads += 1
        self.seen.append(url)
        page = dict(self.pages.get(url) or {"status": None, "access": "unreachable",
                                            "error": "net::ERR_NAME_NOT_RESOLVED"})
        page.setdefault("final_url", url)
        page.setdefault("title", "")
        for k in ("links", "assets"):
            page.setdefault(k, [])
        page.setdefault("html", "")
        page.setdefault("h1", "")
        page["url"] = url
        return page


# A homepage that answers 404 still gets the catalog.<domain> probe.
fr = FakeReader({
    "https://arc.losrios.edu/": {"status": 404, "access": "not_found", "title": "404 Not Found"},
    "https://catalog.losrios.edu/": {"status": 200, "access": "ok",
                                     "title": "2026-2027 Catalog",
                                     "assets": ["https://catalog.losrios.edu/courseleaf/x.css"]},
})
row = C.census_one(fr, "American River College", "https://arc.losrios.edu/", CUR)
check(row["catalog_url"] == "https://catalog.losrios.edu/" and row["access_status"] == "ok"
      and row["catalog_platform"] == "courseleaf",
      "a failed homepage still probes catalog.<domain>, got %r" % (
          {k: row[k] for k in ("catalog_url", "access_status", "catalog_platform")},))
check("Homepage: not_found" in (row["access_notes"] or ""),
      "the row still says the homepage failed, got %r" % (row["access_notes"],))
# A probe that is itself blocked is no catalog address.
fr = FakeReader({
    "https://www.deanza.edu/": {"status": 403, "access": "blocked", "title": "Just a moment..."},
    "https://catalog.deanza.edu/": {"status": 403, "access": "blocked", "title": "Just a moment..."},
})
row = C.census_one(fr, "De Anza College", "https://www.deanza.edu/", CUR)
check(row["catalog_url"] is None and row["access_status"] == "blocked",
      "a blocked probe files no catalog address, got %r" % (row["catalog_url"],))
# A hop that lands on an older year than the page it left is refused.
fr = FakeReader({
    "https://www.portervillecollege.edu/": {
        "status": 200, "access": "ok", "title": "Porterville College",
        "links": [{"text": "2026-2027 CATALOG",
                   "href": "https://www.portervillecollege.edu/catalog.html"}]},
    "https://www.portervillecollege.edu/catalog.html": {
        "status": 200, "access": "ok", "title": "Catalog",
        "html": "<p>Our catalog is published in eLumen.</p>",
        "links": [{"text": "Catalog",
                   "href": "https://porterville.elumenapp.com/catalog/2021-2022/home"}]},
    "https://porterville.elumenapp.com/catalog/2021-2022/home": {
        "status": 200, "access": "ok", "title": "2021-2022 Catalog"},
})
row = C.census_one(fr, "Porterville College", "https://www.portervillecollege.edu/", CUR)
check(row["catalog_year"] == "2026-2027"
      and row["catalog_url"] == "https://www.portervillecollege.edu/catalog.html",
      "an older-year hop is refused, got %r" % (
          {k: row[k] for k in ("catalog_url", "catalog_year")},))
# Miramar end to end: the district page's vendor link that names Miramar.
fr = FakeReader({
    "https://sdmiramar.edu/": {
        "status": 200, "access": "ok", "title": "Miramar College",
        "links": [{"text": "Catalog",
                   "href": "https://www.sdccd.edu/students/college-catalogs/index.aspx"}]},
    "https://www.sdccd.edu/students/college-catalogs/index.aspx": {
        "status": 200, "access": "ok", "title": "College Catalogs",
        "html": "<p>Catalogs are published in CurriQunet.</p>", "links": sdccd},
    "https://sdccd.curriqunet.com/catalog/alias/miramar26-27": {
        "status": 200, "access": "ok", "title": "View - CurriQunet META"},
})
row = C.census_one(fr, "San Diego Miramar College", "https://sdmiramar.edu/", CUR)
check(row["catalog_url"] == "https://sdccd.curriqunet.com/catalog/alias/miramar26-27"
      and row["catalog_year"] == "2026-2027",
      "Miramar reads its own catalog and year, got %r" % (
          {k: row[k] for k in ("catalog_url", "catalog_year")},))

# A district index of PDF catalogs: this college's own, even a year older.
fr = FakeReader({
    "https://sdmiramar.edu/": {
        "status": 200, "access": "ok", "title": "Miramar College",
        "links": [{"text": "Catalog", "href": "https://www.sdccd.edu/catalogs/"}]},
    "https://www.sdccd.edu/catalogs/": {
        "status": 200, "access": "ok", "title": "Catalogs",
        "links": [{"text": "City College Catalog 2026-2027",
                   "href": "https://www.sdccd.edu/catalogs/city-2026-2027.pdf"},
                  {"text": "Miramar College Catalog 2025-2026",
                   "href": "https://www.sdccd.edu/catalogs/miramar-2025-2026.pdf"}]},
    "https://www.sdccd.edu/catalogs/miramar-2025-2026.pdf": {
        "status": 200, "access": "ok", "content_type": "application/pdf"},
    "https://www.sdccd.edu/catalogs/city-2026-2027.pdf": {
        "status": 200, "access": "ok", "content_type": "application/pdf"},
})
row = C.census_one(fr, "San Diego Miramar College", "https://sdmiramar.edu/", CUR)
check(row["catalog_url"] == "https://www.sdccd.edu/catalogs/miramar-2025-2026.pdf",
      "a district index of catalogs yields this college's own, got %r" % (row["catalog_url"],))

# ── The second full read (run 37139324090, 2026-10-03) ───────────────────────
# An eLumen slug is no year: Mission's current catalog lives under 24-25.
check(C.short_year_in_vendor_path("https://mission.elumenapp.com/catalog/24-25/cataloghome")
      is None, "an eLumen slug is not read as a year; only a curriQunet alias is")
# A combined schedule-and-catalog page is a catalog link (Diablo Valley).
check(C.score_catalog_link("Class Schedule & Catalog",
                           "https://www.dvc.edu/academics/class-schedule-catalog", CUR) >= 3,
      "a link naming the schedule AND the catalog is a candidate")
check(C.score_catalog_link("Class Schedule", "https://www.dvc.edu/schedule/", CUR) < 3,
      "a schedule link alone is never a candidate")
# A district page with no link for this college: every sibling's link names
# "diego" too, and none of them is San Diego Continuing Education's catalog.
SD = ["San Diego City College", "San Diego Mesa College", "San Diego Miramar College",
      "San Diego College of Continuing Education", "Long Beach City College"]
ce_foreign = C.foreign_tokens("San Diego College of Continuing Education", SD)
check({"city", "mesa", "miramar"} <= ce_foreign and "diego" not in ce_foreign,
      "foreign words are the siblings' own, got %r" % (sorted(ce_foreign),))
check(C.vendor_catalog_link(sdccd[:3], CUR, "San Diego College of Continuing Education",
                            ce_foreign) is None,
      "no sibling's catalog is taken when the page has none for this college")
hop = C.vendor_catalog_link(sdccd[:3], CUR, "San Diego Miramar College",
                            C.foreign_tokens("San Diego Miramar College", SD))
check(hop and "miramar26-27" in hop["href"], "Miramar still finds its own with siblings known")
fr = FakeReader({
    "https://sdcce.edu/": {
        "status": 200, "access": "ok", "title": "Continuing Education",
        "links": [{"text": "College Catalogs",
                   "href": "https://www.sdccd.edu/students/college-catalogs/index.aspx"}]},
    "https://www.sdccd.edu/students/college-catalogs/index.aspx": {
        "status": 200, "access": "ok", "title": "College Catalogs",
        "html": "<p>Catalogs are published in CurriQunet.</p>", "links": sdccd[:3]},
    "https://sdccd.curriqunet.com/catalog/alias/city26-27": {
        "status": 200, "access": "ok", "title": "View - CurriQunet META"},
})
row = C.census_one(fr, "San Diego College of Continuing Education", "https://sdcce.edu/",
                   CUR, SD)
check(row["catalog_url"] == "https://www.sdccd.edu/students/college-catalogs/index.aspx",
      "with no link of its own, the row stays on the district page, got %r" % (
          row["catalog_url"],))
# The same on a district index of PDFs: no sibling's catalog for this college.
fr = FakeReader({
    "https://sdcce.edu/": {
        "status": 200, "access": "ok", "title": "Continuing Education",
        "links": [{"text": "Catalog", "href": "https://www.sdccd.edu/catalogs/"}]},
    "https://www.sdccd.edu/catalogs/": {
        "status": 200, "access": "ok", "title": "Catalogs",
        "links": [{"text": "City College Catalog 2026-2027",
                   "href": "https://www.sdccd.edu/catalogs/city-2026-2027.pdf"},
                  {"text": "Mesa College Catalog 2026-2027",
                   "href": "https://www.sdccd.edu/catalogs/mesa-2026-2027.pdf"}]},
    "https://www.sdccd.edu/catalogs/city-2026-2027.pdf": {
        "status": 200, "access": "ok", "content_type": "application/pdf"},
})
row = C.census_one(fr, "San Diego College of Continuing Education", "https://sdcce.edu/",
                   CUR, SD)
check(row["catalog_url"] == "https://www.sdccd.edu/catalogs/",
      "a district index hands no sibling's PDF to this college, got %r" % (row["catalog_url"],))
# The third read (run 37140411314): an archive is never the hop, and an
# index's addendum still counts toward calling the page an index (Yuba).
check(C.vendor_catalog_link(
    [{"text": "Catalog Archives", "href": "https://sdccd.curriqunet.com/Catalog/archive/13"}],
    CUR) is None, "a vendor catalog archive is never the hop")
fr = FakeReader({
    "https://sdcce.edu/": {
        "status": 200, "access": "ok", "title": "Continuing Education",
        "links": [{"text": "College Catalogs",
                   "href": "https://www.sdccd.edu/students/college-catalogs/index.aspx"}]},
    "https://www.sdccd.edu/students/college-catalogs/index.aspx": {
        "status": 200, "access": "ok", "title": "College Catalogs",
        "html": "<p>Catalogs are published in CurriQunet.</p>",
        "links": sdccd[:3] + [{"text": "Catalog Archives",
                               "href": "https://sdccd.curriqunet.com/Catalog/archive/13"}]},
    "https://sdccd.curriqunet.com/Catalog/archive/13": {
        "status": 200, "access": "ok", "title": "View - CurriQunet META"},
})
row = C.census_one(fr, "San Diego College of Continuing Education", "https://sdcce.edu/",
                   CUR, SD)
check(row["catalog_url"] == "https://www.sdccd.edu/students/college-catalogs/index.aspx",
      "with siblings refused, a catalog archive is not taken either, got %r" % (
          row["catalog_url"],))
fr = FakeReader({
    "https://yc.yccd.edu/": {
        "status": 200, "access": "ok", "title": "Yuba College",
        "links": [{"text": "Catalog", "href": "https://yc.yccd.edu/academics/catalog/"}]},
    "https://yc.yccd.edu/academics/catalog/": {
        "status": 200, "access": "ok", "title": "Catalog | Yuba College",
        "links": [{"text": "2026-2027 Catalog",
                   "href": "https://yc.yccd.edu/uploads/Yuba-College-Catalog-26.pdf"},
                  {"text": "2026-2027 Catalog Addendum",
                   "href": "https://yc.yccd.edu/uploads/Yuba-Catalog-Addendum-2026-27.pdf"}]},
    "https://yc.yccd.edu/uploads/Yuba-College-Catalog-26.pdf": {
        "status": 200, "access": "ok", "content_type": "application/pdf"},
})
row = C.census_one(fr, "Yuba College", "https://yc.yccd.edu/", CUR, SD + ["Yuba College"])
check(row["catalog_url"] == "https://yc.yccd.edu/uploads/Yuba-College-Catalog-26.pdf",
      "a catalog and its addendum make an index; the catalog is chosen, got %r" % (
          row["catalog_url"],))

# Every college's name reaches the reader, not just the slice's: a sibling
# read in another slice is still a sibling.
seen = {}
real_run, real_registry = C.run, C.load_registry
C.run = lambda colleges, delay, all_names=(): seen.update(n=len(colleges),
                                                         names=list(all_names)) or []
C.load_registry = lambda: None   # the CEO list; never the network
try:
    import contextlib
    import io
    with contextlib.redirect_stdout(io.StringIO()):
        C.main(["--shard", "1/4"])
finally:
    C.run, C.load_registry = real_run, real_registry
check(seen.get("n") in (29, 30) and len(seen.get("names") or []) == 118,
      "a slice reads its 30 colleges knowing all 118 names, got %r" % (
          (seen.get("n"), len(seen.get("names") or [])),))

# A yearless college page that links its catalog host beside yearly PDFs
# (Merced): the catalog host wins, and an addendum never wins an index.
merced_links = [
    {"text": "2026-2027 Catalog Addendum",
     "href": "https://www.mccd.edu/uploads/Catalog-PDF-2026-27-Addendum.pdf"},
    {"text": "2025-2026 Catalog", "href": "https://www.mccd.edu/uploads/Catalog-2025-26.pdf"},
    {"text": "2025-2026 Catalog (Spring update)",
     "href": "https://www.mccd.edu/uploads/Catalog-2025-26-spring.pdf"},
]
merced = {
    "https://www.mccd.edu/": {
        "status": 200, "access": "ok", "title": "Merced College",
        "links": [{"text": "Course Catalog", "href": "https://www.mccd.edu/course-catalog/"}]},
    "https://www.mccd.edu/course-catalog/": {
        "status": 200, "access": "ok", "title": "Course Catalog",
        "links": merced_links + [{"text": "Online Catalog", "href": "https://catalog.mccd.edu/"}]},
    "https://catalog.mccd.edu/": {
        "status": 200, "access": "ok", "title": "Merced College Catalog",
        "assets": ["https://static.coursedog.com/catalog.js"]},
    "https://www.mccd.edu/uploads/Catalog-PDF-2026-27-Addendum.pdf": {
        "status": 200, "access": "ok", "content_type": "application/pdf"},
    "https://www.mccd.edu/uploads/Catalog-2025-26.pdf": {
        "status": 200, "access": "ok", "content_type": "application/pdf"},
    "https://www.mccd.edu/uploads/Catalog-2025-26-spring.pdf": {
        "status": 200, "access": "ok", "content_type": "application/pdf"},
}
row = C.census_one(FakeReader(merced), "Merced College", "https://www.mccd.edu/", CUR)
check(row["catalog_url"] == "https://catalog.mccd.edu/" and row["catalog_platform"] == "coursedog",
      "a yearless page's catalog host wins over its yearly PDFs, got %r" % (
          {k: row[k] for k in ("catalog_url", "catalog_platform")},))
merced["https://www.mccd.edu/course-catalog/"]["links"] = merced_links
row = C.census_one(FakeReader(merced), "Merced College", "https://www.mccd.edu/", CUR)
check(row["catalog_url"] in ("https://www.mccd.edu/uploads/Catalog-2025-26.pdf",
                             "https://www.mccd.edu/uploads/Catalog-2025-26-spring.pdf"),
      "an index never hands over an addendum, even a newer one, got %r" % (row["catalog_url"],))

# Palo Verde's catalog page is a yearless index: "2026-2027 Catalog" at
# catalog.paloverde.edu above "2025-2026 Catalog" on eLumen, each with its
# addendum. The vendor's points took 2025-26 (census of 2026-10-11; college page
# read 38506078868, S387); a hop behind the newest year the index lists is refused.
pvc = {
    "https://www.paloverde.edu/": {
        "status": 200, "access": "ok", "title": "Palo Verde College",
        "links": [{"text": "Course Catalog", "href": "https://www.paloverde.edu/current-students/catalog.html"}]},
    "https://www.paloverde.edu/current-students/catalog.html": {
        "status": 200, "access": "ok", "title": "College Catalogs",
        "links": [
            {"text": "2026-2027 Catalog", "href": "https://catalog.paloverde.edu/"},
            {"text": "Addendum 1", "href": "https://www.paloverde.edu/current-students/pdf/catalog/26-27/26-27%20PVC%20Catalog%20Addendum.pdf"},
            {"text": "2025-2026 Catalog", "href": "https://pvc.elumenapp.com/catalog/2025-2026/presidents-welcome"},
            {"text": "2024-2025 Catalog", "href": "https://pvc.elumenapp.com/catalog/2024-2025/"},
            {"text": "2020-2021 Catalog", "href": "https://www.paloverde.edu/current-students/pdf/catalog/20-21/2020-2021%20Catalog.pdf"}]},
    "https://catalog.paloverde.edu/": {
        "status": 200, "access": "ok", "title": "2026-2027 Catalog | Palo Verde College"},
    "https://pvc.elumenapp.com/catalog/2025-2026/presidents-welcome": {
        "status": 200, "access": "ok", "title": "Presidents Welcome", "h1": "Palo Verde College Course Catalog 2025-2026"},
}
# The live page's own eLumen links make it read as eLumen (tier html), not as a
# plain page: the census dry run 38506794465 kept 2025-26 on a fix that covered
# only the plain page. Both forms are checked.
for form, page_html in (("its eLumen links in the page", '<a href="https://pvc.elumenapp.com/catalog/2025-2026/presidents-welcome">2025-2026 Catalog</a>'),
                        ("a plain page", "")):
    pvc["https://www.paloverde.edu/current-students/catalog.html"]["html"] = page_html
    row = C.census_one(FakeReader(pvc), "Palo Verde College", "https://www.paloverde.edu/", CUR)
    check(row["catalog_url"] == "https://catalog.paloverde.edu/" and row["catalog_year"] == "2026-2027",
          "a yearless index sends the census past a vendor hop to the newest catalog it lists (Palo Verde, %s), got %r" % (
              form, {k: row[k] for k in ("catalog_url", "catalog_year")},))

# San Diego City's homepage links both years on one vendor host; the newer
# link's misspelled text ("Catolog") scored below the older one's, and the
# first apply (run 37142060932) filed 2025-26. The newer year goes first.
sdcity = {
    "https://www.sdcity.edu/": {
        "status": 200, "access": "ok", "title": "Home",
        "links": [{"text": "Course Catalog",
                   "href": "https://sdccd.curriqunet.com/catalog/alias/city25-26/iq/7056"},
                  {"text": "City College Catolog",
                   "href": "https://sdccd.curriqunet.com/catalog/alias/city26-27/iq/15489"}]},
    "https://sdccd.curriqunet.com/catalog/alias/city25-26/iq/7056": {
        "status": 200, "access": "ok", "title": "Active Catalogs - CurriQunet META"},
    "https://sdccd.curriqunet.com/catalog/alias/city26-27/iq/15489": {
        "status": 200, "access": "ok", "title": "Active Catalogs - CurriQunet META"},
}
row = C.census_one(FakeReader(sdcity), "San Diego City College", "https://www.sdcity.edu/",
                   CUR, SD)
check(row["catalog_year"] == "2026-2027" and "city26-27" in (row["catalog_url"] or ""),
      "two years on one host: the newer goes first, got %r" % (
          (row["catalog_year"], row["catalog_url"]),))
check(row["census_evidence"]["catalog_pages"][0].get("year_from") == "vendor alias",
      "the evidence names where the year came from, got %r" % (
          row["census_evidence"]["catalog_pages"][0].get("year_from"),))
nyf = C.newer_year_first
same = [{"text": "> catalog", "href": "https://lmc.elumenapp.com/catalog/26-27/art"},
        {"text": "> catalog", "href": "https://lmc.elumenapp.com/catalog/26-27/drama"}]
check(nyf(same) == same, "one year on one host keeps the scored order (Los Medanos)")
other_host = [{"text": "2025-2026 Catalog", "href": "https://x.edu/catalog-2025-26.pdf"},
              {"text": "Catalog 2026-2027", "href": "https://catalog.x.edu/2026-2027/"}]
check(nyf(other_host) == other_host,
      "different hosts keep the scored order; the year already weighs in the score")
addendum = [{"text": "2025-2026 Catalog", "href": "https://x.edu/c/2025-26.pdf"},
            {"text": "2026-2027 Addendum", "href": "https://x.edu/c/2026-27-addendum.pdf"}]
check(nyf(addendum) == addendum, "an addendum never moves ahead of a catalog")
sib = [{"text": "Mesa College Catalog 2025-2026",
        "href": "https://sdccd.curriqunet.com/catalog/alias/mesa25-26/iq/1"},
       {"text": "Miramar College Catalog 2026-2027",
        "href": "https://sdccd.curriqunet.com/catalog/alias/miramar26-27/iq/2"}]
check(nyf(sib, "San Diego Mesa College", C.foreign_tokens("San Diego Mesa College", SD)) == sib,
      "a sibling's newer catalog never moves ahead of this college's")
three = [{"text": "Catalog 2024-2025", "href": "https://x.edu/c/2024-25"},
         {"text": "Catalog 2025-2026", "href": "https://x.edu/c/2025-26"},
         {"text": "Catalog 2026-2027", "href": "https://x.edu/c/2026-27"}]
check([c["href"][-7:] for c in nyf(three)] == ["2026-27", "2025-26", "2024-25"],
      "three years on one host read newest first")

# The year's source, and the year the page's own words name (evidence only).
y, src = C.catalog_year_from({"title": "Cuyamaca College Catalog", "h1": ""},
                             "https://catalog.gcccd.edu/cuyamaca/", "2025-2026 Catalog")
check((y, src) == ("2025-2026", "link text"),
      "a year from the link's words says so, got %r" % ((y, src),))
y, words = C.year_in_body("Skip to content\n2026-2027 Edition\nCatalog Archives 2025-2026")
check(y == "2026-2027" and "Edition" in (words or ""),
      "the body's latest year and its words, got %r" % ((y, words),))
check(C.year_in_body("") == (None, None), "no body, no year")

# A vendor catalog's own banner names its edition (run 37154900912): it fills
# a yearless page and outranks an older link or slug, on a vendor page only.
by = C.banner_year
check(by("Academic Catalog Cuyamaca College GCCCD 2026-2027 EDITION Cuyamaca College Catalog")
      == "2026-2027", "a CourseLeaf edition banner reads")
check(by("Login Academic Catalog 2026-2027 Search Export Page as PDF") == "2026-2027",
      "a curriQunet catalog header reads")
check(by("PROGRAMS A-Z PROGRAM SEARCH CATALOG ARCHIVE APPLY 2026-2027 CATALOG HOME")
      == "2026-2027", "an archive link in the menu is not the banner's phrase (Golden West)")
check(by("Download 2026-2027 Catalog Catalog Archives Previous years' catalogs") == "2026-2027",
      "an archive link after the catalog's own word does not refuse it (West Valley)")
check(by("Give to Crafton Logins Home » 2026-2027 Catalog 2018-2019 Catalog 2019-2020 Catalog")
      == "2026-2027", "a menu of older catalogs reads its newest; a college word is a menu word")
check(by("Hi there! How can I help you today? 2026-2027 FAFSA Applications NOW OPEN") is None,
      "a FAFSA banner names no catalog")
check(by("Merced College Home 2026-27 Academic Calendar Search") is None,
      "an academic calendar names no catalog")
check(by("Catalog Archive: View past catalogs from 2004-2005 to present.") is None,
      "a list of past catalogs names no banner")
check(by("Toggle Catalog Archive 2019-2020 Search") is None,
      "a year an archive names never counts")
check(by("2025-2026 [ARCHIVED] Catalog") is None, "a year marked archived never counts")
check(by("GCC Catalogs by Academic Year 2026-2027 Catalog Coming Soon") is None,
      "a catalog coming soon is not published")
cuy = {"title": "Cuyamaca College Catalog | Grossmont-Cuyamaca Community College District",
       "h1": "Academic Catalog",
       "body": "Academic Catalog Cuyamaca College GCCCD 2026-2027 EDITION Cuyamaca College"}
check(C.catalog_year_from(cuy, "https://catalog.gcccd.edu/cuyamaca/", "2025-2026 Catalog",
                          "courseleaf", "assets")
      == ("2026-2027", "banner"),
      "the page's banner outranks the college's older link")
check(C.catalog_year_from(cuy, "https://catalog.gcccd.edu/cuyamaca/", "2025-2026 Catalog",
                          "custom_html", "none")
      == ("2025-2026", "link text"), "a college's own page reads no banner")
check(C.catalog_year_from(cuy, "https://catalog.gcccd.edu/cuyamaca/", "2025-2026 Catalog",
                          "acalog", "assets")
      == ("2025-2026", "link text"), "an Acalog option list is not a banner (Delta's archived catalog)")
check(C.catalog_year_from(cuy, "https://catalog.gcccd.edu/cuyamaca/", "2025-2026 Catalog",
                          "courseleaf", "html")
      == ("2025-2026", "link text"), "a vendor named only in the page's text reads no banner")
check(C.catalog_year_from({"title": "2025-2026 Catalog", "body": "Catalog 2026-2027"},
                          "https://x.elumenapp.com/catalog/", "", "elumen", "url")
      == ("2025-2026", "title"), "the title still comes first")
mad = {"title": "View - CurriQunet META", "h1": "",
       "body": "Madera Community College Catalog 2026-2027 Search Export Page as PDF"}
check(C.catalog_year_from(mad, "https://madera.curriqunet.com/catalog/iq/2025-2026-MCC-Catalog-Cover",
                          "College Catalog", "curriqunet", "url")
      == ("2026-2027", "banner"), "the banner outranks a page slug's older year (Madera)")
cra = {"title": "Crafton Hills College - SmartCatalog", "h1": "",
       "body": "Home » 2018-2019 Catalog 2019-2020 Catalog"}
check(C.catalog_year_from(cra, "https://craftonhills.smartcatalogiq.com/en/2026-2027/catalog",
                          "Catalog", "smartcatalog", "url")
      == ("2026-2027", "address"), "a banner never lowers the address's year (Crafton Hills)")
check("innerText" in C.BODY_JS, "the body evidence reads the page's own words")

# A read that finds no catalog never erases one the registry holds: the S322
# branch read (run 37156161286) lost Columbia's address to a timeout.
prior = {"catalog_url": "https://gocolumbia.elumenapp.com/catalog/2026-2027-Catalog/",
         "catalog_year": "2026-2027", "catalog_platform": "elumen",
         "catalog_format": "html_per_program", "best_method": "platform_reader",
         "census_run_id": "census-20261003T1800Z-s2of4"}
lost = C.build_row("Columbia College", "https://www.gocolumbia.edu/",
                   {"access": "unreachable", "status": None, "title": None},
                   None, ("unknown", None), None, {"pages_loaded": 2})
kept = C.keep_known_address(lost, prior)
check(kept["catalog_url"] == prior["catalog_url"] and kept["catalog_year"] == "2026-2027"
      and kept["catalog_platform"] == "elumen" and kept["best_method"] == "platform_reader",
      "a failed read keeps the registry's address, got %r" % (
          {k: kept[k] for k in C.KEPT_FIELDS},))
check(kept["access_status"] == "unreachable" and "is kept" in kept["access_notes"]
      and prior["census_run_id"] in kept["access_notes"]
      and kept["census_evidence"].get("kept_from") == prior["census_run_id"]
      and kept["census_evidence"].get("pages_loaded") == 2,
      "the failed read still files its status, its evidence and where the address came from")
check(C.keep_known_address(lost, None) is lost, "no prior row: the read stands")
check(C.keep_known_address(lost, dict(prior, catalog_url=None)) is lost,
      "a prior row without an address: the read stands")
found = dict(lost, catalog_url="https://gocolumbia.elumenapp.com/catalog/2027-2028-Catalog/")
check(C.keep_known_address(found, prior) is found,
      "a read that finds an address files it, even a different one")
check("KEPT_FIELDS" in C.load_registry.__code__.co_names,
      "the registry read brings the fields a failed read keeps")
# main() sends the kept row: a fake registry and a fake read, no network.
real_run, real_registry = C.run, C.load_registry
C.run = lambda colleges, delay, all_names=(): [lost]
C.load_registry = lambda: [{"college": "Columbia College",
                            "homepage_url": "https://www.gocolumbia.edu/", "prior": prior}]
try:
    import contextlib
    import io
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        C.main([])
finally:
    C.run, C.load_registry = real_run, real_registry
printed = out.getvalue()
sent = [l for l in printed.splitlines() if l.startswith('{"college"')]
check("kept a known address for 1 college(s)" in printed and sent
      and '"catalog_url": "https://gocolumbia.elumenapp.com/catalog/2026-2027-Catalog/"' in sent[0],
      "main() sends the kept address and says so in the log")
y, words = C.banner_match("Merced College Home 2026-27 Academic Calendar Search About "
                          "Catalog 2026-2027 Programs")
check(y == "2026-2027" and words and "Catalog 2026-2027" in words and "Calendar" not in words.split("Catalog")[1],
      "the banner's own words are kept as evidence, got %r" % ((y, words),))

# ── The pass splits into slices ─────────────────────────────────────────────
check(C.shard_of("2/4") == (2, 4), "k/n parses")
for bad in ("0/4", "5/4", "4", "a/b", ""):
    try:
        C.shard_of(bad)
        check(False, "shard %r must be refused" % bad)
    except SystemExit:
        pass
names = ["c%03d" % i for i in range(118)]
slices = [[c for i, c in enumerate(names) if i % 4 == k - 1] for k in (1, 2, 3, 4)]
check(sorted(sum(slices, [])) == names and all(len(s) in (29, 30) for s in slices),
      "four slices cover every college exactly once")

# ── Rows ─────────────────────────────────────────────────────────────────────
row = C.build_row("X College", "https://x.edu/",
                  {"access": "blocked", "status": 403, "title": "Access denied"},
                  None, ("unknown", None), None, {})
check(row["access_status"] == "blocked" and row["catalog_url"] is None,
      "a blocked homepage files blocked and claims no catalog")
row = C.build_row("X College", "https://x.edu/", {"access": "ok", "status": 200},
                  None, ("none_found", None), None, {})
check(row["catalog_platform"] == "unknown" and row["access_status"] == "ok"
      and "No catalog link" in row["access_notes"],
      "an open site with no catalog link says so")
row = C.build_row("X College", "https://x.edu/", {"access": "ok", "status": 200},
                  {"url": "https://catalog.x.edu/", "final_url": "https://catalog.x.edu/",
                   "access": "ok", "year": "2026-2027", "platform": "courseleaf",
                   "format": "html_per_program", "tier": "assets", "found_by": "homepage"},
                  ("ppm", "https://x.programmapper.com/"), None, {})
check(row["best_method"] == "platform_reader" and row["catalog_year"] == "2026-2027"
      and row["sequence_source"] == "ppm" and row["access_notes"] is None,
      "a clean CourseLeaf read files a full row with no notes")
for r in (row,):
    for col in ("catalog_platform", "catalog_format", "sequence_source", "best_method",
                "access_status"):
        check(r[col] is None or isinstance(r[col], str), "%s is text" % col)


# ── Catalog addenda: recorded, never chosen as the catalog (S325) ───────────
# Sam, 2026-10-04: "colleges are often publishing catalog addendum to correct
# errors and add late changes to the official catalog. We need to track this in
# our schema and have our agents aware." The scorer keeps an addendum from
# winning the catalog slot; addendum_links() keeps it from being lost.
X = C
cur = 2026
links = [
    {"text": "2026-2027 Catalog", "href": "https://yc.yccd.edu/uploads/Yuba-College-Catalog-26.pdf"},
    {"text": "2026-2027 Catalog Addendum", "href": "https://yc.yccd.edu/uploads/Yuba-Catalog-Addendum-2026-27.pdf"},
    {"text": "Catalog Supplement (Spring 2027)", "href": "https://www.example.edu/catalog/supplement-spring-2027.pdf"},
    {"text": "Supplemental Instruction", "href": "https://www.example.edu/tutoring/si"},
    {"text": "Catalog Errata", "href": "https://catalog.example.edu/errata/"},
    {"text": "2023-2024 Catalog Addendum", "href": "https://www.example.edu/addendum-2023-24.pdf"},
    {"text": "Archived Catalog Addenda", "href": "https://www.example.edu/archive/addenda"},
    {"text": "2025-2026 Catalog Addendum", "href": "https://www.mccd.edu/uploads/Catalog-PDF-2025-26-Addendum.pdf"},
    {"text": "2026-2027 Catalog Addendum", "href": "https://yc.yccd.edu/uploads/Yuba-Catalog-Addendum-2026-27.pdf"},
]
got = X.addendum_links(links, cur)
urls = [a["url"] for a in got]
check("https://yc.yccd.edu/uploads/Yuba-Catalog-Addendum-2026-27.pdf" in urls,
      "a 2026-27 addendum beside the catalog is recorded (Yuba)")
check(urls.count("https://yc.yccd.edu/uploads/Yuba-Catalog-Addendum-2026-27.pdf") == 1,
      "a link listed twice is recorded once")
check(not any("Yuba-College-Catalog-26" in u for u in urls), "the catalog itself is no addendum")
check(any(a["kind"] == "supplement" for a in got), "a catalog supplement is recorded")
check(not any("tutoring" in u for u in urls), "Supplemental Instruction is no catalog supplement")
check(any(a["kind"] == "errata" for a in got), "catalog errata are recorded")
check(not any("2023-24" in u for u in urls), "an addendum to an older catalog is left out")
check(not any("archive" in u for u in urls), "an archive of addenda is left out")
check(any(a["year"] == "2025-2026" for a in got),
      "last year's addendum is kept: a college still on last year's catalog amends that one")
check([a["year"] for a in got if "Yuba-Catalog-Addendum" in a["url"]] == ["2026-2027"],
      "an addendum carries the catalog year its own words name")
sib = X.addendum_links([{"text": "San Diego City College 2026-2027 Catalog Addendum",
                         "href": "https://www.sdccd.edu/docs/city-addendum-2026-27.pdf"}],
                       cur, "San Diego Miramar College",
                       X.foreign_tokens("San Diego Miramar College",
                                        ["San Diego Miramar College", "San Diego City College"]))
check(sib == [], "a sibling college's addendum on a district page is left out")
check(X.score_catalog_link("2026-2027 Catalog Addendum",
                           "https://yc.yccd.edu/uploads/Yuba-Catalog-Addendum-2026-27.pdf", cur)
      < X.score_catalog_link("2026-2027 Catalog",
                             "https://yc.yccd.edu/uploads/Yuba-College-Catalog-26.pdf", cur),
      "an addendum still never outscores its catalog")
# The first read with addenda (run 37199538519) found 136 links at 58 colleges,
# many years old or not a catalog's at all. Each case below is one of them.
def kept(text, href):
    return bool(X.addendum_links([{"text": text, "href": href}], cur))
check(not kept("Academic Catalog 2021 (June Addendum, Jun 30, 2021)",
               "https://www.calbright.edu/wp-content/uploads/2022/05/Catalog-2021-Addendum-4_7_21.pdf"),
      "a bare year in the words dates the addendum (Calbright 2021)")
check(not kept("Fall 2022 Catalog Addendum (pdf)",
               "https://www.laspositascollege.edu/class-schedule/assets/docs/catalog/ADDENDUM%20Fall%202022.pdf"),
      "a fall term's year starts its catalog year (Las Positas, Fall 2022)")
check(kept("Fall 2025 Catalog Addendum", "https://gavilan.curriqunet.com/catalog/alias/fall-2025-addendum"),
      "Fall 2025 amends 2025-26, last year's catalog, and stays (Gavilan)")
check(not kept("May 5, 2025 Addendum", "https://www.sjcc.edu/_resources/PDF/College_Catalog/May5.2025.Addendum.pdf"),
      "a spring month's year ends its catalog year (San Jose City, May 2025)")
check(kept("November 11, 2025 Addendum", "https://www.sjcc.edu/_resources/PDF/College_Catalog/November%202025%20Addendum.pdf"),
      "a fall month's year starts it (San Jose City, November 2025)")
check(not kept("2023-2025 Catalog Addendum (Oct. 2024)",
               "https://www.lahc.edu/sites/lahc.edu/files/2024-10/Addendum_Last%20Updated%2010-26-2024_1.pdf"),
      "a two-year catalog's addendum amends its last year (Harbor 2023-2025)")
check(not kept("Addendum 1", "https://www.paloverde.edu/current-students/pdf/catalog/24-25/24-25%20PVC%20Catalog%20Addendum.pdf"),
      "a two-digit year pair in the path dates it (Palo Verde 24-25)")
check(kept("Addendum 1", "https://www.paloverde.edu/current-students/pdf/catalog/26-27/26-27%20PVC%20Catalog%20Addendum.pdf"),
      "and keeps the current one (Palo Verde 26-27)")
check(kept("2025 - 2026 Spring Addendum",
           "https://www.saddleback.edu/sites/default/files/2025-10/2025-2026_Saddleback_SpringCatalog_v1.1.pdf"),
      "an upload folder's year never dates a file (Saddleback, /files/2025-10/)")
check(not kept("Addendum", "https://fc.example.net/wp-content/uploads/2024/08/04_WEB-CLASS-SCHEDULE-SPRING-2024-ADDENDUM_FINAL.pdf"),
      "a class schedule's addendum is no catalog addendum (Fullerton)")
check(not kept("Addendum 2", "https://www.paloverde.edu/current-students/pdf/2026SU%20Important%20Dates-%20Addendum%202.pdf"),
      "an important-dates addendum is no catalog addendum (Palo Verde)")
check(not kept("undefined", "https://docreader.readspeaker.com/docreader/?url=https%3A%2F%2Fwww.lassencollege.edu%2F2026-2027-Catalog-Addendum.pdf"),
      "a reader service's copy of the file is no link of the college's (Lassen)")
check(not kept("Addendum", "https://www.cuyamaca.edu/academics/class-schedules-catalog-and-calendars/academic-calendar/addendum.pdf"),
      "an academic calendar's addendum is left out (Cuyamaca)")
check(len(X.addendum_links([{"text": "Addendum", "href": "https://catalog.vvc.edu/addendum"},
                            {"text": "Addendum", "href": "https://catalog.vvc.edu/addendum/"}], cur)) == 1,
      "one page linked with and without its trailing slash is one addendum (Victor Valley)")
merged = X.merge_addenda(got[:1], got)
check(len(merged) == len(got), "merging the index's addenda with the page's keeps each once")
src = open(os.path.join(ROOT, "kb", "_program_source_census.py")).read()
check('"addenda": addenda' in src and '"addenda": ev.get("addenda")' in src,
      "the addenda ride in the census evidence and in the job log")

# ── The addenda table: only a complete read may mark an addendum gone ────────
# program_source_addenda_apply() marks every listed addendum the payload omits
# as gone, for a college whose row says complete. A blocked catalog page, a
# homepage that failed, or an address kept from an earlier run hides links, so
# each must arrive as incomplete (S326, open-asks sheet 29 card 5).
add_one = {"kind": "addendum", "title": "2026-2027 Addendum",
           "url": "https://x.edu/addendum-2026-27.pdf", "year": "2026-2027"}
def arow(**kw):
    r = {"college": "X College", "catalog_url": "https://catalog.x.edu/",
         "catalog_year": "2026-2027", "access_status": "ok",
         "census_evidence": {"homepage": {"access": "ok"}, "addenda": [add_one]}}
    ev = kw.pop("ev", {})
    r.update(kw)
    r["census_evidence"] = dict(r["census_evidence"], **ev)
    return r
def complete_of(r):
    got = X.addenda_rows([r])
    return got[0]["complete"] if got else None
check(complete_of(arow()) is True, "homepage and catalog both read: complete")
check(complete_of(arow(access_status="blocked")) is False,
      "a blocked catalog page is never a complete read")
check(complete_of(arow(ev={"homepage": {"access": "unreachable"}})) is False,
      "a failed homepage is never a complete read")
check(complete_of(arow(ev={"kept_from": "census-20261003T221526Z-s1of4"})) is False,
      "an address kept from an earlier run is never a complete read")
check(complete_of(arow(catalog_url=None)) is False,
      "no catalog found is never a complete read")
check(X.addenda_rows([arow(access_status="blocked", ev={"addenda": []})]) == [],
      "an incomplete read with no addenda sends nothing")
check(X.addenda_rows([arow(ev={"addenda": []})])[0]["addenda"] == [],
      "a complete read with no addenda still goes, so the table can mark one gone")
check(X.addenda_rows([arow()])[0]["addenda"][0]["url"] == add_one["url"],
      "each addendum rides with its url, kind and year")
check('apply_addenda(rows, run_id)' in src,
      "apply mode writes the addenda table after the registry")
sql = open(os.path.join(ROOT, "kb", "supabase_program_source_addenda.sql")).read()
check("coalesce((r->>'complete')::boolean, false)" in sql,
      "the table's write function treats a missing complete as a partial read")

# S859 (#4754): one status word the table refuses lost a quarter of the census.
sent = X.table_rows([arow(), arow(access_status="challenge"), arow(access_status="skipped_listed"),
                     arow(access_status="robots_disallow"), arow(access_status=None)])
check([r["access_status"] for r in sent] == ["ok", "blocked", "blocked", "robots_disallow", None],
      "a challenged or listed site is filed as blocked; the table's own words pass through")
read_as = arow(access_status="challenge")
X.table_rows([read_as])
check(read_as["access_status"] == "challenge", "the row as read keeps its own word")
try:
    X.table_rows([arow(access_status="brand_new_word")])
    check(False, "an unknown status word stops before the database")
except SystemExit as e:
    check("brand_new_word" in str(e), "the stop names the unknown word")
words = set(re.findall(r'\baccess="(\w+)"', src)) | set(re.findall(r'\["access"\] = "(\w+)"', src))
check({"challenge", "skipped_listed"} <= words, "the scan finds the reader's status words")
check(all(X.FILED_AS.get(w, w) in X.TABLE_ACCESS for w in words),
      "every status word the reader writes is one the registry accepts: %s" % sorted(words))
reg_sql = open(os.path.join(ROOT, "kb", "supabase_program_source_registry.sql")).read()
check(all("'%s'" % w in reg_sql for w in X.TABLE_ACCESS), "TABLE_ACCESS matches the table's own list")

if failures:
    print("FAIL: program source census (%d)" % len(failures))
    for f in failures:
        print("  -", f)
    sys.exit(1)
print("OK: program source census (pure half) holds")
