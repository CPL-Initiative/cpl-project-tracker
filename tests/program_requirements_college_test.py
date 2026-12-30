#!/usr/bin/env python3
"""Phase 2 of the program requirements harvest reads every program at one
college, and gives each program its own page.

WHY. Sam chose Cerritos for the first full-college read (2026-10-09, S353):
288 programs where the pilot read four. kb/_program_requirements_college.py
lists the catalog's program pages once and matches each program to the page
that names its listed courses. The ways that goes wrong are known in advance:

  * A sitemap lists every page a catalog has: course descriptions, policies,
    archives and PDFs beside the programs. Reading those wastes the colleges'
    patience and the runner's hour; dropping a program section loses programs.
  * An A.A. and the certificate inside it name the same courses, so both pages
    pass the pilot's coverage test for either program. The award named on the
    page, then its title words, must decide, or two programs read one page.
  * The state's Program Course File answers a thousand rows a request, and
    Cerritos lists 4,504: a read that stops at the first page loses programs
    silently.
  * The extraction runs in shards; a shard rule that skips or repeats a program
    spends money twice or drops a record.

Each is pinned below against the module's OWN functions, with no browser and no
network. Run from repo root: python3 tests/program_requirements_college_test.py
"""
import glob
import hashlib
import json
import os
import re
import shutil
import tempfile
import urllib.parse
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_requirements_college as C  # noqa: E402
import _program_requirements_pilot as P  # noqa: E402

failures = []
checks = [0]


def check(cond, msg):
    checks[0] += 1
    if not cond:
        failures.append(msg)


check(not {"playwright", "pypdf", "pdfminer"} & set(sys.modules),
      "importing the college pass pulled in a runner-only dependency")

# ── the sitemap: pages and nested sitemaps ──────────────────────────────────
SITEMAP = """<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
 <url><loc>https://cerritos-public.courseleaf.com/</loc></url>
 <url><loc>https://cerritos-public.courseleaf.com/degrees-certificates-courses/degrees-certificates-programs-majors/field-ironworkers-aa/</loc></url>
 <url><loc>https://cerritos-public.courseleaf.com/degrees-certificates-courses/degrees-certificates-programs-majors/public-health-science-as-t/</loc></url>
 <url><loc>https://cerritos-public.courseleaf.com/degrees-certificates-courses/noncredit-career-development-college-preparation/energy-corps-certificate-completion/</loc></url>
 <url><loc>https://cerritos-public.courseleaf.com/degrees-certificates-courses/course-descriptions/iwap/</loc></url>
 <url><loc>https://cerritos-public.courseleaf.com/academic-policies/</loc></url>
 <url><loc>https://cerritos-public.courseleaf.com/archive/2024-2025/degrees-certificates-programs-majors/field-ironworkers-aa/</loc></url>
 <url><loc>https://cerritos-public.courseleaf.com/pdf/2026-2027-catalog.pdf</loc></url>
 <url><loc>https://elsewhere.example.edu/degrees/x-aa/</loc></url>
 <url><loc>https://cerritos-public.courseleaf.com/degrees-certificates-courses/degrees-certificates-programs-majors/field-ironworkers-aa/</loc></url>
</urlset>"""
pages, nested = C.sitemap_urls(SITEMAP)
check(len(pages) == 10 and nested == [], "a urlset lists its pages and no nested sitemap")
INDEX = """<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
 <sitemap><loc>https://x.edu/sitemap-1.xml</loc></sitemap><sitemap><loc>https://x.edu/sitemap-2.xml</loc></sitemap>
</sitemapindex>"""
p2, n2 = C.sitemap_urls(INDEX)
check(p2 == [] and n2 == ["https://x.edu/sitemap-1.xml", "https://x.edu/sitemap-2.xml"],
      "a sitemap index lists nested sitemaps, which the reader follows one level")
check(C.sitemap_urls("<html>not a sitemap") == ([], []), "malformed XML reads as no pages, never an error")

start = "https://cerritos-public.courseleaf.com/"
cand = C.program_candidates(pages, start)
check(len(cand) == 3, "three program pages kept: %r" % cand)
check(not any("course-descriptions" in u or "archive" in u or u.endswith(".pdf") or "policies" in u for u in cand),
      "course descriptions, archives, policies and PDFs are never read as program pages")
check(not any("elsewhere.example.edu" in u for u in cand), "another host's page is never read")
check(len(set(cand)) == len(cand), "a page the sitemap lists twice is read once")
# A program printed under its department or discipline (S444, page read 39698876304):
# the page names no program in its path, and its Degrees tab holds the lists.
DEPTS = ["https://catalog.sierracollege.edu/departments/psychology/",
         "https://catalog.miracosta.edu/disciplines/gerontology/",
         "https://catalog.sierracollege.edu/departments/"]
check(C.program_candidates(DEPTS[:1], "https://catalog.sierracollege.edu/") == DEPTS[:1]
      and C.program_candidates(DEPTS[1:2], "https://catalog.miracosta.edu/") == DEPTS[1:2],
      "a department or discipline page is a program candidate")
check(C.program_candidates(DEPTS[2:], "https://catalog.sierracollege.edu/") == [],
      "the department index itself is not")
# An Administration of Justice address begins with "administration" (sitemap read 39770285975, S447).
AJ = ["https://catalog.msjc.edu/instructional-programs/administration-justice/administration-justice-as/",
      "https://catalog.sbcc.edu/academic-departments/justice-studies/administration-justice-ast/"]
check(C.program_candidates(AJ[:1], "https://catalog.msjc.edu/") == AJ[:1]
      and C.program_candidates(AJ[1:], "https://catalog.sbcc.edu/") == AJ[1:],
      "an Administration of Justice program page is a program candidate")
check(C.program_candidates(["https://catalog.msjc.edu/administration/degree-programs/"], "https://catalog.msjc.edu/") == [],
      "the college's administration section is not")

# ── a district catalog: one host, several colleges ───────────────────────────
DISTRICT = ["https://catalog.nocccd.edu/fullerton-college/programs/accounting-aa/",
            "https://catalog.nocccd.edu/cypress-college/programs/accounting-aa/",
            "https://catalog.nocccd.edu/noce/programs/esl-certificate-completion/"]
REG = ["https://catalog.nocccd.edu/fullerton-college/", "https://catalog.nocccd.edu/cypress-college/",
       "https://catalog.nocccd.edu/noce/", "https://cerritos-public.courseleaf.com/"]
ful = "https://catalog.nocccd.edu/fullerton-college/"
check(C.district_scope(ful, REG) == "/fullerton-college/",
      "a college on a shared district host reads under its own path")
check(C.program_candidates(DISTRICT, ful, C.district_scope(ful, REG)) == DISTRICT[:1],
      "Fullerton's read never offers Cypress's or NOCE's pages: %r"
      % C.program_candidates(DISTRICT, ful, C.district_scope(ful, REG)))
check(C.district_scope(start, REG) is None and C.program_candidates(pages, start, C.district_scope(start, REG)) == cand,
      "a host no other college shares keeps the whole host, as Cerritos read")
check(C.district_scope("https://catalog.nocccd.edu/", REG) is None,
      "an address at a shared host's root names no scope rather than guessing one")
# A hand-filed catalog (Sam, 2026-10-17): read only with its provenance, and only when the bytes match it.
import gzip, hashlib  # noqa: E401,E402
_hf = tempfile.mkdtemp()
_was = C.HAND_FILED_DIR
C.HAND_FILED_DIR = _hf
try:
    check(C.hand_filed("De Anza College") is None, "no provenance record, no hand-filed read")
    body = b"%PDF-1.4 a catalog"
    with open(os.path.join(_hf, "de_anza.pdf.gz"), "wb") as fh:
        fh.write(gzip.compress(body))
    meta = {"college": "De Anza College", "url": "https://www.deanza.edu/catalog/x.pdf",
            "fetched_by": "Sam Lee", "fetched_at": "2026-10-17", "file": "de_anza.pdf.gz",
            "sha256": hashlib.sha256(body).hexdigest()}
    json.dump(meta, open(os.path.join(_hf, "de_anza.json"), "w"))
    got = C.hand_filed("De Anza College")
    check(got and got.get("data") == body and not got.get("error"), "a matching .pdf.gz reads, unzipped")
    json.dump(dict(meta, sha256="0" * 64), open(os.path.join(_hf, "de_anza.json"), "w"))
    got = C.hand_filed("De Anza College")
    check("sha256" in (got or {}).get("error", "") and "data" not in got, "a file that differs from its record is refused")
    check(C.read_hand_filed(got)["access"] == "hand_filed_refused" and C.read_hand_filed(got)["pages"] == [],
          "a refused hand-filed file reads as no pages")
    json.dump({k: v for k, v in meta.items() if k != "fetched_by"}, open(os.path.join(_hf, "de_anza.json"), "w"))
    check("fetched_by" in C.hand_filed("De Anza College").get("error", ""), "a record must say who fetched the file")
    # A release copy (S406): the session cannot fetch it, so the runner's first read pins its hash.
    os.remove(os.path.join(_hf, "de_anza.pdf.gz"))
    copies = {"https://github.com/user-attachments/files/1/dac.pdf": body,
              "https://github.com/user-attachments/files/2/add.pdf": b"%PDF-1.4 an addendum"}
    _fetch = C.fetch_copy
    C.fetch_copy = lambda u: copies[u]
    rel = {k: v for k, v in meta.items() if k not in ("file", "sha256")}
    rel.update(copy_url="https://github.com/user-attachments/files/1/dac.pdf",
               addenda=[{"title": "Spring 2026 addendum", "url": "https://www.deanza.edu/catalog/add.pdf",
                         "copy_url": "https://github.com/user-attachments/files/2/add.pdf"}])
    json.dump(rel, open(os.path.join(_hf, "de_anza.json"), "w"))
    check("sha256" in C.hand_filed("De Anza College").get("error", ""), "an unpinned copy is not read")
    check(C.pin("De Anza College", "123") == 0, "pin fetches the copy and its addenda")
    pinned = json.load(open(os.path.join(_hf, "de_anza.json")))
    check(pinned["sha256"] == hashlib.sha256(body).hexdigest() and pinned["pinned_run"] == "123"
          and pinned["addenda"][0]["sha256"] == hashlib.sha256(copies["https://github.com/user-attachments/files/2/add.pdf"]).hexdigest(),
          "the pin records each copy's sha256 and the run that fixed it")
    got = C.hand_filed("De Anza College")
    check(got and got.get("data") == body, "a pinned copy reads from its copy_url")
    copies["https://github.com/user-attachments/files/1/dac.pdf"] = b"%PDF-1.4 another file"
    check(C.pin("De Anza College", "124") == 0 and json.load(open(os.path.join(_hf, "de_anza.json")))["pinned_run"] == "123",
          "a pinned hash is never re-pinned")
    check("sha256" in C.hand_filed("De Anza College").get("error", ""), "a copy that changed after its pin is refused")
    C.fetch_copy = _fetch
    check(C.pin("Nowhere College", None) == 0, "pin is a no-op without a record")
finally:
    C.HAND_FILED_DIR = _was
    shutil.rmtree(_hf)
check("hf = hand_filed(college)" in open(os.path.join(ROOT, "kb", "_program_requirements_college.py")).read(),
      "the capture asks for a hand-filed catalog before any read")

# An own-HTML catalog keeps to its own year's path (Skyline, run 39024299478, S404).
sky = "https://catalog.skylinecollege.edu/current/"
SKY = [sky + "programs/biology-as/", "https://catalog.skylinecollege.edu/1718/programs/biology-as/"]
check(C.year_scope(sky, "custom_html") == "/current/"
      and C.program_candidates(SKY, sky, C.year_scope(sky, "custom_html")) == SKY[:1],
      "an own-HTML catalog's sitemap keeps to its own path")
check(C.year_scope(sky, "courseleaf") is None and C.year_scope("https://catalog.x.edu/", "custom_html") is None
      and C.year_scope("https://canadacollege.edu/catalogschedule/", "custom_html") is None,
      "the year scope is own-HTML only, and none where the address names no year")
check(C.year_scope("https://coalingacollege.edu/catalog/2026-2027/", "custom_html") == "/catalog/2026-2027/"
      and C.year_scope("https://catalog.skylinecollege.edu/1718/", "custom_html") == "/1718/",
      "the year scope runs through the year segment")
check(C.in_scope("https://catalog.nocccd.edu/fullerton-college/x/", "/fullerton-college/")
      and not C.in_scope("https://catalog.nocccd.edu/cypress-college/x/", "/fullerton-college/")
      and C.in_scope("https://anything/", None),
      "the link search's page is kept only inside the college's scope")

# ── the state's file, a thousand rows at a time ─────────────────────────────
calls = []
real_get = C.P._get


def fake_get(path_qs):
    calls.append(path_qs)
    offset = int(path_qs.rsplit("offset=", 1)[1])
    n = 1000 if offset < 4000 else 504
    return [{"i": offset + k} for k in range(n)]


C.P._get = fake_get
rows = C.fetch_all("coci_program_courses?select=x&college=eq.Cerritos%20College")
C.P._get = real_get
check(len(rows) == 4504 and len(calls) == 5 and rows[-1]["i"] == 4503,
      "every row is read: 4,504 rows in five requests of up to a thousand")

# ── programs grouped with their closed lists ────────────────────────────────
progs = [{"control_number": "42158", "program_title": "Apprenticeship: Field Ironworkers", "award": "A.A. Degree", "status": "Active"},
         {"control_number": "41982", "program_title": "Community Health Worker",
          "award": "Certificate of Achievement requiring 30S/45Q to fewer than 60S/90Q units", "status": "Active"},
         {"control_number": "99999", "program_title": "No Courses Listed", "award": "A.S. Degree", "status": "Active - Teachout Only"},
         {"control_number": "45549", "program_title": "Public Health", "award": "A.S. T Degree", "status": "Active"},
         {"control_number": "36675", "program_title": "Energy Corps", "award": "Noncredit program", "status": "Active"}]
crs = [{"program_control_number": "42158", "course_control_number": "1", "course_code": "IWAP 40.1", "units": 3, "load_id": "L"},
       {"program_control_number": "42158", "course_control_number": "2", "course_code": "IWAP 40.2", "units": 3, "load_id": "L"},
       {"program_control_number": "41982", "course_control_number": "3", "course_code": "HED 100", "units": 3, "load_id": "L"}]
g = C.group_programs(progs, crs)
byc = {p["control_number"]: p for p in g}
check(len(g) == 5 and [c["code"] for c in byc["42158"]["closed_list"]] == ["IWAP 40.1", "IWAP 40.2"],
      "each program carries its own closed list, in the pilot's shape")
check(byc["99999"]["closed_list"] == [] and byc["99999"]["status"] == "Active - Teachout Only",
      "a program the state lists no course for is kept and marked, never dropped")
check([byc[k]["shape"] for k in ("42158", "41982", "45549", "36675")] == ["degree", "certificate", "adt", "noncredit"],
      "each program's shape comes from its award")

# ── a code the state's file stores under its subject's name (San Jose City, S644) ──
# The file stores "Accounting (ACCTG) 101"; the catalog prints ACCTG 101. Read as stored,
# the coarse net named 0 of Accounting A.S.'s 9 listed courses on its own page and the
# capture found 7 of 90 programs (capture-only run 43338146577).
check(C.file_code("Accounting (ACCTG) 101") == "ACCTG 101"
      and C.file_code("Kinesiology-Athletics, Men (KINAM) 012B") == "KINAM 012B"
      and C.file_code("Art (ART) 027A") == "ART 027A"
      and C.file_code("PSYCH (Psychology) 51") == "PSYCH 51",
      "a code stored under its subject's name reads as the letters in capitals beside the number")
check(C.file_code("AIRC 121") == "AIRC 121" and C.file_code("IWAP 40.1") == "IWAP 40.1"
      and C.file_code(None) is None and C.file_code("Special (Topics) 9") == "Special (Topics) 9",
      "a code already in its printed form, or with no capitals to read, is left as stored")
# The page prints ACCTG 020 where the file, rewritten, says ACCTG 20: the normal form both the
# net and the scorer key on reads them as one code, and a letter after the number stays.
check(P.norm_code(C.file_code("Accounting (ACCTG) 20")) == P.norm_code("ACCTG 020") == "ACCTG20"
      and P.norm_code(C.file_code("Art (ART) 055A")) == P.norm_code("ART 055A") == "ART55A"
      and P.norm_code("ART 055A") != P.norm_code("ART 055B") and P.norm_code("ART 055A") != P.norm_code("ART 55"),
      "the file's ACCTG 20 and the page's ACCTG 020 are one code; ART 055A keeps its letter")
import _build_roep_display as RD  # noqa: E402
import _harvest_no_closed_list_diagnosis as ND  # noqa: E402
check(RD.ck("Accounting (ACCTG) 20") == RD.ck("ACCTG 020") and RD.ck("Art (ART) 055A") == RD.ck("ART 055A") != RD.ck("ART 055B")
      and ND.norm_code("Air Conditioning (AIRC) 132") == ND.norm_code("AIRC 132"),
      "the display builder's join and the no-closed-list diagnosis read a stored code through file_code()")
# Other colleges' codes as the state's file and MAP store them (unified_courses_members.js,
# kb/reference/coci_program_course_file.csv.gz), slashes, ampersands, campus letters and decimals
# among them, and a course title with parentheses: none is rewritten.
OTHER_CODES = ["HORT 001 F", "CYBR 100 F", "ATC 236 C", "CNA/N 626", "KIN/D 130A", "FAM &CS 91",
               "M/LAT 030A", "HVAC/R 055C", "BNK/F 55", "CPSC-17", "IWAP 40.10", "CISN121", "ACCT 01AH",
               "Red Hat Linux System Administration II (RH134)", "Introduction to Musical Instrument Digital Interface (MIDI)"]
check(all(C.file_code(c) == c for c in OTHER_CODES),
      "every other college's code passes through file_code() unchanged")
other = C.group_programs([{"control_number": "1", "program_title": "X", "award": "A.S. Degree", "status": "Active"}],
                         [{"program_control_number": "1", "course_control_number": str(n), "course_code": c, "units": 3, "load_id": "L"}
                          for n, c in enumerate(OTHER_CODES)])[0]["closed_list"]
check([c["code"] for c in other] == OTHER_CODES and not any("file_code" in c for c in other),
      "another college's closed list is grouped exactly as stored, with no file_code beside any course")
sj_progs = [{"control_number": "06185", "program_title": "Accounting", "award": "A.S. Degree", "status": "Active"}]
sj_rows = [{"program_control_number": "06185", "course_control_number": str(n), "course_code": code, "units": 5, "load_id": "L"}
           for n, code in enumerate(["Accounting (ACCTG) 20", "Accounting (ACCTG) 21", "Business (BUS) 071", "CIS 041"])]
sj = C.group_programs(sj_progs, sj_rows)[0]["closed_list"]
check([c["code"] for c in sj] == ["ACCTG 20", "ACCTG 21", "BUS 071", "CIS 041"]
      and sj[0]["file_code"] == "Accounting (ACCTG) 20" and "file_code" not in sj[3],
      "the closed list carries the printed code, the stored form kept beside it")
# The Requirements tab as the capture read it on Accounting A.S.'s own page (page read 43344961799).
SJ_TAB = ("[Tab: Requirements]\nMajor Requirements\nCourse List\nCourse\nTitle\nCredits\n"
          "ACCTG 020\tFinancial Accounting\t5\nACCTG 021\tManagerial Accounting\t5\nACCTG 030\tQuickBooks\t3\n"
          "BUS 071\tLegal Environment of Business\t3\nCIS 041\tIntroduction to Computer Information Systems\t3\n"
          "Total Units\t35")
check(C.net_hits(sj, C.page_codes(SJ_TAB)) == 4 and P.coverage(P.find_codes(SJ_TAB, sj), sj) == 1.0,
      "the coarse net and the coverage test read every listed course on the program's own page")
stored = P.closed_from_rows(sj_rows)
check(C.net_hits(stored, C.page_codes(SJ_TAB)) == 1 and P.coverage(P.find_codes(SJ_TAB, stored), stored) == 0.25,
      "read as stored, the page names only the one course already in its printed form (the S644 failure)")

# ── the page each program is read from ──────────────────────────────────────
AA_TEXT = "Field Ironworkers, A.A. Required courses IWAP 40.10 Rigging IWAP 40.20 Welding Total 60 units"
CERT_TEXT = "Field Ironworkers Certificate of Achievement IWAP 40.10 IWAP 40.20 Total 30 units"
OTHER = "Public Health Science, A.S.-T HED 100 KIN 101"


def page(url, h1, text):
    return {"url": url, "h1": h1, "title": h1, "body": text, "content": text,
            "got": {"body": text, "content": text, "title": h1, "h1": h1}, "codes": C.page_codes(text)}


PAGES = [page(start + "degrees/field-ironworkers-certificate-achievement/", "Field Ironworkers, Certificate of Achievement", CERT_TEXT),
         page(start + "degrees/field-ironworkers-aa/", "Field Ironworkers, A.A.", AA_TEXT),
         page(start + "degrees/public-health-science-as-t/", "Public Health Science, A.S.-T", OTHER)]
check("IWAP401" in C.page_codes(AA_TEXT) and "HED100" in C.page_codes(OTHER),
      "the coarse net reads codes in the pilot's normal form")
aa = dict(byc["42158"])
best = C.choose_page(aa, PAGES)
check(best is not None and best["url"].endswith("field-ironworkers-aa/"),
      "the A.A. reads the A.A.'s page, though the certificate's page names the same courses")
cert = dict(aa, control_number="X", award="Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units")
best_c = C.choose_page(cert, PAGES)
check(best_c is not None and "certificate" in best_c["url"],
      "the certificate reads the certificate's page")
check(C.choose_page(byc["99999"], PAGES) is None, "a program with no listed course is given no page")
lone = dict(byc["41982"], closed_list=[{"code": "HED 100"}, {"code": "HED 200"}, {"code": "HED 300"}])
check(C.choose_page(lone, PAGES) is None, "a page naming a third of the listed courses is not the program's page")

# ── the award an address names (run 37961137169's misses) ───────────────────
check([C.slug_award(start + "x/" + slug + "/") for slug in
       ("anthropology-aa-t", "public-health-science-as-t", "natural-sciences-general-as", "field-ironworkers-aa",
        "medical-assistant-certifciate-achievement", "energy-corps-certificate-completion", "courses-in-ged-test-prep-english")]
      == ["adt", "adt", "as", "aa", "coa", "noncredit", None],
      "an address names its award as it stands, hyphens and the catalog's own spelling included")
aat = {"url": start + "x/anthropology-aa-t/", "h1": "Anthropology, A.A.-T", "title": "Anthropology"}
check(C.label_score(aat, {"award": "A.A. Degree", "title": "Anthropology"})[0] == 0 and
      C.label_score(aat, {"award": "A.A- T Degree", "title": "Anthropology"})[0] == 1,
      "an A.A. does not read an A.A.-T page as its own, though 'A.A.' appears in 'A.A.-T'")


def claim(award, title, cov=1.0):
    return {"label": {"award": award, "title": title}, "coverage": cov, "found": {}}


check(C.page_winners([("02260", claim(0, 1.0)), ("32355", claim(1, 1.0))]) == {"32355"},
      "the program whose award the page names keeps it (Anthropology A.A.-T over the A.A.)")
check(C.page_winners([("02267", claim(1, 0.5)), ("35220", claim(1, 1.0))]) == {"35220"},
      "between two programs of one award, the page goes to the title it names more fully (Culinary Arts Management)")
check(C.page_winners([("42020", claim(1, 1.0)), ("45549", claim(1, 1.0))]) == {"42020", "45549"},
      "two state records the page names equally share it (Public Health, Public Health Science)")
check(len(C.page_winners([("19163", claim(0, .75)), ("19170", claim(0, .6))])) == 1,
      "a page naming no claimant's award goes to one program only")

# A page whose label names no award but whose text heads a section for each sibling's
# award is shared (Foothill's Accounting A.A. and certificate, capture 38675242638, S443).
FH = "Accounting\nAssociate in Arts Degree in Accounting\nACTG 1A ACTG 1B\nCertificate of Achievement in Accounting\nACTG 1A ACTG 67"
check(C.section_award(FH, {"award": "A.A. Degree", "title": "Accounting"}) == "aa" and
      C.section_award(FH, {"award": "Certificate of Achievement requiring 30S/45Q to fewer than 60S/90Q units",
                           "title": "Accounting"}) == "coa",
      "a section heading names the award and the title together, on one line")
# Two adjacent lines head a section (page read 39704788066, S444): Sierra prints the title
# then "AS Degree"; MiraCosta "Certificate of Achievement" then the title.
SIERRA_IT = ("Certificates of Achievement\n• Information Technology—Cloud Computing (https://catalog.sierracollege.edu/"
             "departments/infotech/#cloudcoa)\nSkills Certificates\nInformation Technology - Cloud Computing\nAS Degree\n"
             + "Successful completion of the curriculum in Cloud Computing prepares students to advance their careers. " * 2)
check(C.section_award(SIERRA_IT, {"award": "A.S. Degree", "title": "Information Technology - Cloud Computing"}) == "as",
      "Sierra's title line then 'AS Degree' heads the A.S. section")
check(C.section_award(SIERRA_IT, {"award": "A.S. Degree", "title": "Information Technology - Cybersecurity"}) is None,
      "another program's title does not borrow that heading")
# One section can serve both degrees: Sierra heads Fire Technology "Fire Technology" then "AA or AS" (page read
# 39930677707, S454), and its A.A. 10854 and A.S. 04310 both lost the page to the certificates beside it.
SIERRA_FIRE = ("Fire Company Officer\nAS Degree\nSuccessful completion of the Degree prepares the student.\n"
               "Total Units\t19.5\nFire Technology\nAA or AS\nFor the degree, students must fulfill the following major "
               "requirements.\nTotal Units\t30\nFire Academy\nCertificate of Achievement")
check(C.section_award(SIERRA_FIRE, {"award": "A.S. Degree", "title": "Fire Technology"}) == "as"
      and C.section_award(SIERRA_FIRE, {"award": "A.A. Degree", "title": "Fire Technology"}) == "aa",
      "Sierra's 'AA or AS' heads the section for both the A.A. and the A.S.")
check(C.section_award("Students may choose AA or AS coursework in Fire Technology", {"award": "A.S. Degree",
                      "title": "Fire Technology"}) is None, "'AA or AS' inside a sentence is no heading")
# A short title word may abbreviate the heading's words: the state's "IT: Cybersecurity" is Sierra's
# "Information Technology\u2014Cybersecurity" (page read 39946962141, S455), never a program the page omits.
IT_PAGE = ("Information Technology\u2014Cybersecurity\nAA or AS Degree\nRequired Courses:\nTotal Units\t30\n"
           "Information Technology\u2014Cybersecurity\nCertificate of Achievement\nRequired Courses:\n")
check(C.section_award(IT_PAGE, {"award": "A.S. Degree", "title": "IT: Cybersecurity"}) == "as"
      and C.section_award(IT_PAGE, {"award": "Certificate of Achievement", "title": "IT: Cybersecurity"}) == "coa"
      and C.section_award(IT_PAGE, {"award": "A.S. Degree", "title": "IT: Business Information Worker"}) is None
      and C.with_acronyms("intro to cybersecurity", ["it", "cybersecurity"]) == "intro to cybersecurity",
      "'IT' reads 'Information Technology' in a heading, and only where the heading spells it out")
MC_HORT = ("Total Units 26-28 · Certificate of Achievement · Nursery/Horticulture Crop Production · Course Requirements · "
           "Total Units 25 · Certificate of Achievement · Pest Control Adviser")
coa = "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units"
check(C.section_award(MC_HORT, {"award": coa, "title": "Pest Control Adviser"}) == "coa"
      and C.section_award(MC_HORT, {"award": coa, "title": "Nursery/Horticulture Crop Production"}) == "coa",
      "MiraCosta's 'Certificate of Achievement' then the title heads each certificate")
check(C.section_award(MC_HORT, {"award": "A.S. Degree", "title": "Pest Control Adviser"}) is None,
      "a certificate's heading is never an A.S. section")
check(C.section_award("Psychology courses meet requirements as degree electives", {"award": "A.S. Degree", "title": "Psychology"}) is None,
      "'as degree' inside a sentence is not Sierra's award line")
check(C.section_award("Associate in Arts in Anthropology for Transfer", {"award": "A.A. Degree", "title": "Anthropology"}) is None and
      C.section_award("Anthropology A.A.-T", {"award": "A.A. Degree", "title": "Anthropology"}) is None,
      "an A.A. does not read an A.A.-T section as its own")
check(C.section_award("Students who complete the Certificate of Achievement in Accounting may continue to the "
                      "Associate in Arts degree, which adds general education and electives totaling ninety units",
                      {"award": "A.A. Degree", "title": "Accounting"}) is None,
      "a paragraph that mentions the award is no section heading")

# Foothill's own shape (page read run 39657323731): a generic degree heading, the award named
# only in the Award Type(s) line, and the page read's " · " joins.
PH = ("Photography · On This Page · Program Description\nAward Type(s) · AA = Associate in Arts Degree · "
      "CA = Certificate of Achievement · Units Required\nAssociate Degree Requirements\nA minimum of 90 units\n"
      "Certificate Requirements · Certificate of Achievement in Photography · Units: 24\n"
      "Certificate of Achievement in Photography Criticism")
check(C.section_award(PH, {"award": "A.A. Degree", "title": "Photography"}, 1.0) == "aa" and
      C.section_award(PH, {"award": "Certificate of Achievement: 18 or greater", "title": "Photography"}, 1.0) == "coa",
      "Foothill's generic degree heading and award line, and its certificate heading, each head a section")
check(C.section_award(PH, {"award": "A.A. Degree", "title": "Photography"}, 0.5) is None and
      C.section_award(PH, {"award": "A.S. Degree", "title": "Photography"}, 1.0) is None,
      "the generic heading serves only a degree the award line names, on a page whose label names its title")
check(C.section_award("AA-T = Associate in Arts for Transfer\nAssociate Degree Requirements",
                      {"award": "A.A. Degree", "title": "Photography"}, 1.0) is None,
      "an award line naming the transfer degree serves no A.A.")


def sclaim(award, title, section, cov=1.0):
    c = claim(award, title, cov)
    c["label"]["section"] = section
    return c


check(C.page_winners([("06014", sclaim(0, 1.0, "aa")), ("19477", sclaim(0, 1.0, "coa"))]) == {"06014", "19477"},
      "a page heading a section for each claimant's award goes to both (Foothill's Accounting)")
check(C.page_winners([("06014", sclaim(0, 1.0, "aa")), ("19477", sclaim(0, 1.0, None))]) in ({"06014"}, {"19477"}),
      "one section heading alone does not share the page")
check(C.page_winners([("02260", sclaim(0, 1.0, "aa")), ("32355", sclaim(1, 1.0, "adt"))]) == {"32355"},
      "a page whose label names a claimant's award keeps the label's rule")
check(C.page_winners([("33205", sclaim(0, 1.0, "adt", .83)), ("18358", sclaim(0, 1.0, "aa", 1.0)),
                      ("35877", sclaim(0, 0.0, "as", .667))]) == {"33205", "18358"},
      "a hub that lists a degree it does not name, holding two thirds of its courses, is no section for it (Golden West's Physics)")
check(C.page_winners([("06027", sclaim(0, 1.0, "as")), ("20101", sclaim(0, 0.0, "coa", 1.0))]) == {"06027", "20101"},
      "a certificate the label does not name keeps its section when the page carries its courses (Foothill's Cloud Computing)")
check(C.page_winners([("1", sclaim(0, 1.0, "aa")), ("2", sclaim(0, 0.5, "aa")), ("3", sclaim(0, 1.0, "coa"))]) == {"1", "3"},
      "within one award, the title the page names more fully keeps its section")

# MiraCosta's Horticulture page as the capture reads it (capture view 39718674469, S445): the
# Degrees tab lists each degree by title and names no course; the Certificates tab heads each
# certificate "Certificate of Achievement" then the title. Grouped by award alone, the page went
# to the one A.A. whose title shares "Horticulture" with the page heading.
MC_DEG = ("[Tab: DEGREES]\nAssociate Degrees\nAssociate in Arts Degrees\nLandscape Architecture\n"
          "Sustainable Landscape and Turf Management\nNursery/Horticulture Crop Production\n"
          "Associate in Science Degrees\nPest Control Adviser\nSustainable Agriculture\nViticulture and Enology\n"
          "Students may earn one of the above-named associate degrees by completing a certificate of "
          "achievement and the general education courses required for MiraCosta College's Associate in "
          "Arts degree (see Associate Degrees).")
MC_CERT = ("[Tab: CERTIFICATES]\nCertificates\nCertificate of Achievement\nLandscape Architecture\n"
           "This certificate is designed to provide employable technical skill training in the field of "
           "professional residential landscape design development.\nRequired courses:\nHORT 127\tLandscape Design\t3\n"
           "HORT 230\tLandscape Architecture\t3\nTotal Units\t26-28\nCertificate of Achievement\n"
           "Nursery/Horticulture Crop Production\nThis certificate provides students with the practical, hands-on "
           "experience they need to pursue employment in the areas of plant production.\nHORT 144\tNursery Management "
           "and Production\t3\nTotal Units\t25\nCertificate of Achievement\nSustainable Landscape and Turf Management\n"
           "HORT 121\tSustainable Landscape and Turf Management\t3\nTotal Units\t24\nCertificate of Achievement\n"
           "Pest Control Adviser\nHORT 115\tSoil Science\t3")
MC_TEXT = "Horticulture\nOVERVIEW\nDEGREES\nCERTIFICATES\nCOURSES\n\n" + MC_DEG + "\n\n" + MC_CERT
coa16 = "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units"
la, nur, slt = ("Landscape Architecture", "Nursery/Horticulture Crop Production",
                "Sustainable Landscape and Turf Management")
got = {t: C.section_match(MC_TEXT, {"award": coa16, "title": t}) for t in (la, nur, slt)}
check(all(k == "coa" and fit == 1.0 for k, _, fit in got.values()) and len({h for _, h, _ in got.values()}) == 3,
      "each MiraCosta certificate reads its own heading, the title naming every one of its words")
check(C.section_match(MC_TEXT, {"award": "A.A. Degree", "title": slt}) ==
      ("aa", "sustainable landscape and turf management", 1.0),
      "a degree the Degrees tab lists by title reads its certificate's section (certificate plus general education)")
check(C.section_match(MC_TEXT, {"award": "A.S. Degree", "title": "Sustainable Agriculture"})[0] is None,
      "a listed degree whose certificate the page does not head has no section here")
check(C.section_match(MC_TEXT.replace("by completing a certificate", "by completing the coursework"),
                      {"award": "A.A. Degree", "title": slt})[0] is None,
      "a degree list reads as the certificate's section only where the page says the degree is the certificate")
check(C.section_match("Certificate of Achievement\nSupply Chain Management\nBUS 101",
                      {"award": coa16, "title": "Supply Chain Management (SCM)"})[0] == "coa",
      "a title's parenthesized acronym may be missing from its heading")
SIERRA_TWO = ("Information Technology - Cloud Computing\nAS Degree\nCIS 1\nInformation Technology\nAS Degree\nCIS 2")
check(C.section_match(SIERRA_TWO, {"award": "A.S. Degree", "title": "Information Technology"})[1:] ==
      ("information technology as degree", 1.0),
      "of two headings naming every title word, the program reads the one that is its own")


def hclaim(title, section, line, fit, cov=1.0):
    c = sclaim(0, title, section, cov)
    c["label"].update(section_line=line, section_fit=fit)
    return c


check(C.page_winners([("07862", hclaim(.25, "coa", "certificate of achievement nursery/horticulture crop production", 1.0)),
                      ("21979", hclaim(0.0, "coa", "certificate of achievement landscape architecture", 1.0)),
                      ("21974", hclaim(0.0, "coa", "certificate of achievement sustainable landscape and turf management", 1.0)),
                      ("36418", claim(0, 0.0))]) == {"07862", "21979", "21974"},
      "a page heading a section per certificate goes to each certificate, and not to a claimant it heads none for")
check(C.page_winners([("1", hclaim(0.0, "as", "information technology - cloud computing as degree", .5)),
                      ("2", hclaim(0.0, "as", "information technology - cloud computing as degree", 1.0)),
                      ("3", hclaim(0.0, "coa", "certificate of achievement cloud computing", 1.0))]) == {"2", "3"},
      "two claimants reading one heading: the title naming more of the heading's words keeps it")
check(C.page_winners([("1", hclaim(0.0, "coa", "certificate of achievement a", 1.0)),
                      ("2", hclaim(0.0, "coa", "certificate of achievement b", 1.0), )]) == {"1", "2"} and
      len(C.page_winners([("1", hclaim(0.0, "coa", "certificate of achievement a", 1.0)),
                          ("2", claim(0, 0.0))])) == 1,
      "two headings share a page within one award; one heading alone still does not")
check(C.page_winners([("1", hclaim(0.0, "coa", "certificate of achievement a", 1.0, cov=.6)),
                      ("2", hclaim(0.0, "coa", "certificate of achievement b", 1.0, cov=.6))]) in ({"1"}, {"2"}),
      "a heading counts only for a claimant the page carries SECTION_COVERAGE of, or whose title the label names")

# MiraCosta's Computer Studies, Child Development and Psychology pages (page read 39732553097, S445).
CSIT = ("[Tab: DEGREES]\nAssociate Degrees\nAssociate in Science Degrees\nArtificial Intelligence\nCybersecurity\n"
        "Information Technology\nStudents may earn one of the above-named associate degrees by completing its respective "
        "certificate of achievement requirements and the general education courses required for MiraCosta College's "
        "Associate in Science degree (see Associate Degrees).\n\n[Tab: CERTIFICATES]\nCertificates\n"
        "Certificate of Achievement\nArtificial Intelligence\nCSIT 101\tIntro\t3\nTotal Units\t25\n"
        "Certificate of Achievement\nCybersecurity\nCSIT 145\tSecurity\t3\nTotal Units\t26\n"
        "Certificate of Achievement\nInformation Technology\nCSIT 110\tSupport\t3")
check(C.section_match(CSIT, {"award": coa16, "title": "Cyber Security"})[1:] == ("certificate of achievement cybersecurity", 1.0),
      "a certificate titled in two words reads the heading that runs them together")
check(C.section_match(CSIT, {"award": "A.S. Degree", "title": "Cyber Security"}) == ("as", "cybersecurity", 1.0)
      and C.section_match(CSIT, {"award": "A.S. Degree", "title": "Information Technology"})[1] == "information technology",
      "'by completing its respective certificate of achievement' makes each listed degree read its certificate's section")
CDEV = ("[Tab: DEGREES]\nAssociate Degrees\nAssociate in Arts Degrees\nChild Development Associate Teacher\n"
        "Child Development Master Teacher\nChild Development Teacher\nStudents may earn one of the above-named associate "
        "degrees by completing a certificate of achievement and the general education courses required for MiraCosta "
        "College's Associate in Arts degree (see Associate Degrees).\nAssociate in Arts Degree\n"
        "Child and Adolescent Development for Transfer\nStudents completing this associate degree will have completed "
        "lower-division major preparation requirements for a child and adolescent development degree.\n"
        "CDEV C1000\tChild Growth and Development\t3\n[Tab: CERTIFICATES]\nCertificate of Achievement\n"
        "Child Development Associate Teacher\nCDEV 106\tObservation\t3\nCertificate of Achievement\n"
        "Child Development Teacher\nCDEV 115\tCurriculum\t3")
cdt = C.section_match(CDEV, {"award": "A.A. Degree", "title": "Child Development Teacher"})
cdat = C.section_match(CDEV, {"award": "A.A. Degree", "title": "Child Development Associate Teacher"})
check(cdt == ("aa", "child development teacher", 1.0) and cdat[1] != cdt[1] and cdat[2] == 1.0,
      "a listed degree reads its own list line, never a neighbor's pair that holds all its words")
check(C.section_match(CDEV, {"award": "A.A- T Degree", "title": "Child and Adolescent Development"})[:1] == ("adt",),
      "'Associate in Arts Degree' then 'Child and Adolescent Development for Transfer' heads the transfer degree")
PSY = ("Associate in Arts Degree\nPsychology\nPSYC C1000\tIntro\t3\nTotal Units\t19-20\n"
       "Associate in Arts Degree\nPsychology for Transfer\nPSYC C1000\tIntro\t3")
check(C.section_match(PSY, {"award": "A.A. Degree", "title": "Psychology"})[1] == "associate in arts degree psychology"
      and C.section_match(PSY, {"award": "A.A- T Degree", "title": "Psychology"})[1] ==
      "associate in arts degree psychology for transfer",
      "the local A.A. and the transfer degree each read their own two-line heading")

pt = P.hidden_tabs_text({"tabPanels": [{"label": "DEGREES", "text": MC_DEG.split("\n", 1)[1]},
                                       {"label": "Search", "text": "Search the whole catalog by keyword or title"}]})
check(pt.startswith("[Tab: DEGREES]\nAssociate Degrees") and "Search the whole" not in pt,
      "a tab naming no course stays when it says its degrees are certificates plus general education")

# Palomar heads a page serving a degree and its certificate "... - A.S. Degree Major/Cert.
# Achievement": the certificate reads its award there too, and both keep the page (S445).
PAL = "https://palomar.curriqunet.com/catalog/alias/college/iq/CreditPrograms/Alphabetical/"
PAL_GC = page(PAL + "GraphicCommunications-AS-CA",
              "Graphic Communications - A.S. Degree Major/Cert. Achievement (18 units or more)",
              "GC 100 GC 101 GC 102 GC 103")
gc_list = [{"code": "GC %d" % i} for i in (100, 101, 102, 103)]
gc_as = {"control_number": "05195", "title": "Graphic Communications", "award": "A.S. Degree", "closed_list": gc_list}
gc_coa = dict(gc_as, control_number="22510",
              award="Certificate of Achievement: 18  or greater semester(or 27  or greater quarter) u")
gc_mgmt = dict(gc_coa, control_number="22521", title="Graphic Communications: Emphasis in Management")
check(C.label_score(PAL_GC, gc_coa)[0] == 1 and C.label_score(PAL_GC, gc_as)[0] == 1,
      "'Cert. Achievement' names the certificate, as 'A.S. Degree' names the degree")
gpal = C.assign([gc_as, gc_coa, gc_mgmt], [PAL_GC])
check(gpal["05195"]["best"] is not None and gpal["22510"]["best"] is not None and gpal["22521"]["best"] is None,
      "Palomar's degree and its certificate share their page; a longer title the heading does not name does not")

# Grossmont addresses a degree and its certificate on one page, law-enforcement-as-certificate-achievement:
# one major list, then the certificate as "only the courses required for the above major" (page read
# 39750446541, S446). The address names both awards, so each degree keeps its page beside its certificate.
GRO = "https://catalog.gcccd.edu/grossmont/associate-degree-programs-certificates/social-behavioral-sciences/"
AOJ = "AOJ-110 AOJ-200 AOJ-202 AOJ-204 AOJ-230 AOJ-240"
GRO_LE = page(GRO + "law-enforcement-as-certificate-achievement/",
              "Law Enforcement Associate in Science and Certificate of Achievement", AOJ + " AOJ-120 AOJ-122")
GRO_CO = page(GRO + "corrections-as-certificate-achievement/",
              "Corrections Associate in Science and Certificate of Achievement", AOJ + " AOJ-144 AOJ-208")
le_list = [{"code": c} for c in AOJ.split() + ["AOJ-120", "AOJ-122"]]
co_list = [{"code": c} for c in AOJ.split() + ["AOJ-144", "AOJ-208"]]
le_as = {"control_number": "05029", "title": "Law Enforcement", "award": "A.S. Degree", "closed_list": le_list}
le_coa = dict(le_as, control_number="21410", award="Certificate of Achievement requiring 30S/45Q to fewer than 60S/90Q units")
co_as = dict(le_as, control_number="05030", title="Corrections", closed_list=co_list)
co_coa = dict(co_as, control_number="21407", award=le_coa["award"])
check(getattr(C, "slug_awards", lambda u: set())(GRO_LE["url"]) == {"as", "coa"}
      and C.slug_awards(GRO + "arabic-aa-certificate-achievement/") == {"aa", "coa"}
      and C.slug_awards(GRO + "pastry-cook-cert-achievement/") == set() and C.slug_awards(GRO + "x-certificate-achievement/") == {"coa"},
      "a degree-and-certificate address names both awards; a certificate's address names the certificate")
# S689 (lane NEXT (4)): the endings the committed addresses print that SLUG_AWARD missed, measured on the passing
# records' addresses (897 newly named the program's own award, 1 another).
check(C.slug_awards("https://x.edu/p/studio-arts-aa-t-degree/") == {"adt"}
      and C.slug_awards("https://x.edu/p/psychology-for-transfer") == {"adt"}
      and C.slug_awards("https://x.edu/p/history-adt") == {"adt"}
      and C.slug_awards("https://x.edu/p/welding-technology-ca") == {"coa"}
      and C.slug_awards("https://x.edu/p/welding-as-ca/") == {"as", "coa"}
      and C.slug_awards("https://x.edu/p/accounting-certificate") == {"coa", "noncredit"}
      and C.slug_awards("https://x.edu/p/accounting-cert") == {"coa", "noncredit"},
      "-aa-t-degree, -for-transfer and -adt name a transfer degree, -ca a Certificate of Achievement, -as-ca both, "
      "and -certificate or -cert a certificate of either kind")
check(C.slug_awards("https://x.edu/p/welding-technology-ca-fall-2025") == set()
      and C.slug_awards("https://x.edu/p/accounting-as-fall-2026") == set()
      and C.slug_awards("https://x.edu/p/business-degree") == set()
      and C.slug_awards("https://x.edu/p/x-certificate-of-specialization") == {"other"},
      "a term after the ending, and a bare -degree, still name nothing (Antelope Valley pairs; 137 -degree addresses)")
gro = C.assign([le_as, le_coa, co_as, co_coa], [GRO_LE, GRO_CO])
check(all(gro[cn]["best"] is not None for cn in ("05029", "21410", "05030", "21407"))
      and gro["05029"]["best"]["url"] == GRO_LE["url"] and gro["05030"]["best"]["url"] == GRO_CO["url"],
      "Grossmont's degree and its certificate share their page, and each degree reads its own")

# assign(): a loser moves to its next page; one with none left reads no page
PG = [page(start + "degrees/x-aa-t/", "X, A.A.-T", "X AA-T ABC 101 ABC 102 ABC 103"),
      page(start + "degrees/x-aa/", "X, A.A.", "X A.A. ABC 101 ABC 102 ABC 103 ABC 104"),
      page(start + "degrees/y-aa-t/", "Y, A.A.-T", "Y AA-T DEF 101 DEF 102")]
progs3 = [{"control_number": "1", "title": "X", "award": "A.A- T Degree",
           "closed_list": [{"code": "ABC 101"}, {"code": "ABC 102"}, {"code": "ABC 103"}]},
          {"control_number": "2", "title": "X", "award": "A.A. Degree",
           "closed_list": [{"code": "ABC 101"}, {"code": "ABC 102"}, {"code": "ABC 103"}]},
          {"control_number": "3", "title": "Y", "award": "A.A. Degree",
           "closed_list": [{"code": "DEF 101"}, {"code": "DEF 102"}, {"code": "DEF 103"}]}]
got = C.assign(progs3, PG)
check(got["1"]["best"]["url"].endswith("x-aa-t/") and got["2"]["best"]["url"].endswith("x-aa/"),
      "each of two programs naming the same courses reads its own award's page")
check(got["3"]["best"] is None or not got["3"]["best"]["url"].endswith("y-aa-t/") or got["3"]["best"]["label"]["award"] == 0,
      "a program whose own page is missing is not handed a sibling's as its own award")
progs4 = progs3[:1] + [dict(progs3[1], control_number="4")]
got4 = C.assign(progs4, PG[:1])
check(got4["4"]["best"] is None and got4["4"]["lost"] == [PG[0]["url"]],
      "a program that loses its only page reads no page, and names the page it lost")
# A loser's fallback must name it, carry most of its courses, or head its section (S445: Sierra's
# Mathematics A.S.-T lost eleven pages and ended on the Nursing page at coverage 0.50).
PGF = [page(start + "departments/mathematics/", "Mathematics", "Mathematics MATH 1 MATH 2 MATH 3 MATH 4"),
       page(start + "departments/nursing/", "Nursing", "Nursing NURS 1 MATH 1 MATH 2")]
mprog = {"control_number": "31226", "title": "Mathematics", "award": "A.S. Degree",
         "closed_list": [{"code": "MATH %d" % i} for i in (1, 2, 3, 4)]}
mrival = dict(mprog, control_number="45833", award="A.A. Degree")
gf = C.assign([mprog, mrival], PGF)
won = [cn for cn in gf if gf[cn]["best"]]
lose = [cn for cn in gf if not gf[cn]["best"]]
check(len(won) == 1 and gf[won[0]]["best"]["url"].endswith("mathematics/") and len(lose) == 1
      and gf[lose[0]]["lost"] == [PGF[0]["url"]],
      "a program that lost its page falls back to no page rather than one that neither names it nor carries most of its courses")
gs = C.assign([mprog], PGF[1:])
check(gs["31226"]["best"] is not None and gs["31226"]["best"]["url"].endswith("nursing/"),
      "a program that lost nothing still reads its only candidate (the guard is for fallbacks)")
tiny = {"control_number": "5", "title": "Automotive Electrical", "award": "Certificate of Achievement",
        "closed_list": [{"code": "ABC 101"}]}
check(C.candidates(tiny, PG) == [], "a one-course list takes no page whose label does not name the program")

# ── a page reached only through hidden text must name the program (S366) ──
# Long Beach City hides an A-Z course index naming every course, so every page held
# every program's codes in textContent: Photography A.A.'s page went to seven programs.
INDEX = " ".join("FD %d FILM %d FLOR %d" % (i, i, i) for i in range(1, 9))   # the hidden index


def hidden_page(url, h1, visible):
    content = visible + " " + INDEX
    return {"url": url, "h1": h1, "title": h1 + " | LBCC", "body": visible, "content": content,
            "got": {"body": visible, "content": content, "title": h1 + " | LBCC", "h1": h1},
            "codes": C.page_codes(content)}


fashion = {"control_number": "02686", "title": "Fashion Design", "award": "A.A. Degree",
           "closed_list": [{"code": "FD %d" % i} for i in range(1, 7)]}
photo = hidden_page(start + "degrees-certificates/digital-media-arts/photography-aa/",
                    "Photography - Associate in Arts", "Photography, A.A. Program Requirements")
own = hidden_page(start + "degrees-certificates/fashion/fashion-design-aa/",
                  "Fashion Design - Associate in Arts", "Fashion Design, A.A.")
check(C.candidates(fashion, [photo]) == [],
      "a page whose courses sit only in hidden text is not a program's page when its heading names another program")
check([c["url"] for c in C.candidates(fashion, [photo, own])] == [own["url"]],
      "the program's own page, its heading naming the program, is still read from its hidden text")
visible_photo = dict(photo, body="Photography " + " ".join("FD %d" % i for i in range(1, 7)),
                     got=dict(photo["got"], body="Photography " + " ".join("FD %d" % i for i in range(1, 7))))
check(len(C.candidates(fashion, [visible_photo])) == 1,
      "the heading rule binds hidden text only: courses printed on the page still make it a candidate")
# The pairs measured on the 74 (run 38152016534, sources.json): own pages kept, the rest turned away.
for title, h1, want in [
        ("Physical Sciences", "Physical Sciences - Associate in Science", True),
        ("Office Technologies-Microsoft Excel", "Microsoft Excel - Certificate of Completion", True),
        ("Office Technologies-Microsoft Word", "Microsoft Word for Windows - Certificate of Completion", True),
        ("Electrical Technology, CISCO Certified Network Installation Associate",
         "CISCO Certified Network Installation Associate - Certificate of Achievement", True),
        ("Computer Science", "Computer Aided Design - Mechanical - Associate in Science", False),
        ("Fashion Design", "Photography - Associate in Arts", False),
        ("History", "Art History - Associate in Arts Transfer Degree", False),
        ("Floral Design", "Architectural Design - Certificate of Achievement", False),
        ("Workplace Language Skills for ESL Level 2",
         "Workplace Language Skills for ESL – Level 1 - Certificate of Competency", False)]:
    check(C.heading_names_program({"h1": h1}, {"title": title}) is want,
          "%s on '%s': %s" % (title, h1, "its own page" if want else "another program's page"))

check({"COS60A1", "COS60B3", "BAK80", "THE30"} <= C.page_codes("COS-60A1 Cosmetology\nCOS-60B3\nBAK-80 THE-30"),
      "the code net reads a number ending in letters and digits (COS 60A1), as the exact test does")
check({"HORT1F", "HORT164F"} <= C.page_codes("HORT 001 F · Principles of Horticulture I\t4 · HORT 164 F\nPlant ID"),
      "the code net reads NOCCCD's campus letter written as its own word (HORT 001 F), as the state's file stores it")
check({P.norm_code(c) for c in ("CNA/N 621", "KIN/D 130A", "MATH/N 600")}
      <= C.page_codes("CNA/N 621 Nursing Assistant Theory\nKIN/D 130A Jazz Dance I\tMATH/N 600"),
      "the code net reads a subject with a slash (CNA/N 621), as the state's file stores it: %r"
      % sorted(C.page_codes("CNA/N 621 Nursing Assistant Theory")))
check({"ESLN601", "CNAN626"} <= C.page_codes("ESL/N 601 Beginning ESL\nCNA/N 626 Home Health Aide Clinical"),
      "the code net also reads the slash-free form the state's file sometimes stores (ESLN601 for ESL/N 601)")

# ── curriQunet: the catalog's own JSON (S357) ──────────────────────────────
print("curriQunet")
check(C.cq_catalog_id(["https://rccd.curriqunet.com/Content/x.css",
                       "https://rccd.curriqunet.com/Catalog/_getActiveCatalogById/124"]) == 124
      and C.cq_catalog_id(["https://x.curriqunet.com/Catalog/_getNavigation?id=88&navigationtypeId=1"]) == 88
      and C.cq_catalog_id(["https://x.edu/"]) is None,
      "the catalog id comes from the calls the start page's scripts made")
# Page read 38942920358 (S399): Berkeley City's and Butte's start pages ask
# _getNavigation?id=0 first, then name the catalog. Taking the 0 walked an empty catalog.
check(C.cq_catalog_id(["https://bcc.curriqunet.com/catalog/_getNavigation?id=0&navigationtypeId=1",
                       "https://bcc.curriqunet.com/catalog/_getCatalogs",
                       "https://bcc.curriqunet.com/catalog/_getNavigation?id=10327&navigationtypeId=1",
                       "https://bcc.curriqunet.com/catalog/_getPage?catalogId=10327&id=40258"]) == 10327
      and C.cq_catalog_id(["https://butte.curriqunet.com/Catalog/_getCatalogs",
                           "https://butte.curriqunet.com/Catalog/_getNavigation?id=0&navigationtypeId=1",
                           "https://butte.curriqunet.com/Catalog/_getNavigation?id=14&navigationtypeId=1"]) == 14
      and C.cq_catalog_id(["https://x.curriqunet.com/catalog/_getNavigation?id=0&navigationtypeId=1"]) is None,
      "an id of 0 is a placeholder the start page asks first, never the catalog (Berkeley City 10327, Butte 14)")
check(C.cq_base("https://rccd.curriqunet.com/catalog/alias/rcc-catalog/iq/5842/6111") ==
      ("https://rccd.curriqunet.com", "https://rccd.curriqunet.com/catalog/alias/rcc-catalog/iq/")
      and C.cq_base("https://irvine.curriqunet.com/Catalog/iq/48953")[1] == "https://irvine.curriqunet.com/Catalog/iq/",
      "a node's view address is the catalog's prefix and the node's aliaspath")
ACT = json.load(open(os.path.join(ROOT, "tests", "fixtures", "curriqunet_rcc_getpage_5878.json")))
ttl, txt = C.cq_page_text(ACT)
check(ttl.startswith("Acting - Associate of Arts Degree and Certificate of Achievement")
      and "Select one of the following:" in txt and "Complete 9 units from the following:" in txt
      and "Total : 18.00" in txt and "\nTHE-30\n" in txt,
      "a program page reads as its title, then the requirements line by line (the real Acting page, run 38076194967)")
check("<" not in txt and "&nbsp;" not in txt, "no tag or entity survives into the text")
ENTRY = {"id": 5878, "text": ttl, "aliaspath": "5852/6117/Acting", "haschildbodynavs": False}
check(C.cq_is_program(ENTRY) and not C.cq_is_program({"text": "Degrees and Certificates Explained"})
      and not C.cq_is_program({"text": "Degrees and Certificates Index", "haschildbodynavs": True}),
      "a program entry names an award after a dash")
NAV = {
    "top": {"navs": [{"id": 5842, "text": "Introduction to Riverside City College"},
                     {"id": 5852, "text": "Degrees and Certificates"},
                     {"id": 5900, "text": "Courses"}]},
    "page:5852": {"body": [{"navlist": [{"id": 6313}]}]},
    "nav:6313": {"navs": [{"id": 6283, "text": "Degrees and Certificates Explained"},
                          {"id": 6117, "text": "Degrees and Certificates Index", "haschildbodynavs": True},
                          {"id": 6118, "text": "Associate Degree for Transfer", "haschildbodynavs": True}]},
    "page:6117": {"body": [{"navlist": [{"id": 6323}]}]},
    "nav:6323": {"navs": [ENTRY, {"id": 5877, "text": "Accounting Basics for Small Business - Certificate of Completion - CC8009"}]},
    "page:6118": {"body": [{"navlist": [{"id": 6400}]}]},
    "nav:6400": {"navs": [ENTRY, {"id": 5990, "text": "Anthropology - Associate in Arts for Transfer Degree - AAT1234"}]},
}
asked = []


def fake_get(url):
    asked.append(url)
    q = urllib.parse.parse_qs(urllib.parse.urlparse(url).query)
    if "navigationtypeId" in q:
        return NAV["top"]
    if "parentId" in q:
        return NAV.get("nav:" + q["parentId"][0])
    return NAV.get("page:" + q["id"][0])


ents, acct = C.cq_index(fake_get, 124, "https://rccd.curriqunet.com")
check([e["id"] for e in ents] == [5878, 5877, 5990] and acct["sections"] == ["Degrees and Certificates"],
      "the walk reads only degree and certificate sections and lists each entry once: %r" % [e["id"] for e in ents])
check(not any("id=5900" in a or "id=5842&" in a for a in asked) and acct["calls"] == len(asked),
      "the Courses and Introduction sections are never read, and every call is counted")
PGQ = C.cq_page(ENTRY, ACT, "https://rccd.curriqunet.com/catalog/alias/rcc-catalog/iq/")
check(PGQ["url"] == "https://rccd.curriqunet.com/catalog/alias/rcc-catalog/iq/5852/6117/Acting"
      and {"THE30", "THE5", "THE39"} <= PGQ["codes"] and C.cq_page(ENTRY, None, "x") is None,
      "a program page carries its view address and its course codes")
ACT_LIST = [{"code": c} for c in ("THE-30", "THE-32", "THE-38", "THE-5", "THE-6", "THE-33", "THE-34")]
acting = [{"control_number": "A1", "title": "Acting", "award": "A.A. Degree", "closed_list": ACT_LIST},
          {"control_number": "A2", "title": "Acting", "award": "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units",
           "closed_list": ACT_LIST}]
gq = C.assign(acting, [PGQ])
check(all(gq[cn]["best"] and gq[cn]["best"]["url"] == PGQ["url"] for cn in ("A1", "A2")),
      "the A.A. and the certificate one curriQunet page names both read that page")

# an emphasis page names each subject once, then its numbers (S359, RCCD's
# seven Liberal Arts emphasis degrees: 21 programs found no page)
check(C.cq_subject_lists("Mathematics (MATH): C2210, C2210H, 5, 70A") ==
      "Mathematics (MATH): MATH C2210, MATH C2210H, MATH 5, MATH 70A"
      and C.cq_subject_lists("Astronomy (AST) 1A, 1AH") == "Astronomy (AST) AST 1A, AST 1AH",
      "each bare number after a subject's code reads with that code, with or without a colon")
check(C.cq_subject_lists("Psychology (PSYC): 2, 2H or 48") == "Psychology (PSYC): PSYC 2, PSYC 2H or PSYC 48",
      "the words between the numbers stay as printed")
check(C.cq_subject_lists("Kinesiology (KIN): 4, 6, A03, A31A, V01") ==
      "Kinesiology (KIN): KIN 4, KIN 6, KIN A03, KIN A31A, KIN V01",
      "a number leading with a letter (KIN A03, V01; DAN D10) reads too, so a list never stops at the first one")
check(C.cq_subject_lists("Accounting (ACC) 3 units") == "Accounting (ACC) 3 units"
      and C.cq_subject_lists("Course (CIS) CIS 5") == "Course (CIS) CIS 5"
      and C.cq_subject_lists("(Take one course in each) 1, 2") == "(Take one course in each) 1, 2",
      "a quantity, a code already written whole, and a parenthesis naming no code are left alone")
MS = json.load(open(os.path.join(ROOT, "tests", "fixtures", "curriqunet_rcc_getpage_6290.json")))
PMS = C.cq_page({"id": 6290, "text": "Math and Science - Associate of Science - AS493/AS493C",
                 "aliaspath": "5852/6117/6290"}, MS, "https://rccd.curriqunet.com/catalog/alias/rcc-catalog/iq/")
# A sample of Riverside City's Math & Sciences list in the Program Course File
# (control number 18114, 110 courses), each a bare number on the page.
MS_LIST = [{"code": c} for c in ("MATH 5", "MATH 9", "MATH 70A", "MATH C2210H", "STAT C1000", "PSYC 48",
                                 "AST 1A", "CHE 1A", "GEG 1L", "GEO 3", "OCE 1", "PHS 1", "PHY 2A",
                                 "BIO 1", "BIO 60H", "ANT 1H", "CIS 17A", "CSC 18C", "ELE 23", "ENE 35")]
gms = C.assign([{"control_number": "18114", "title": "Math & Sciences", "award": "A.S. Degree",
                 "closed_list": MS_LIST}], [PMS])["18114"]["best"]
check(gms and gms["url"].endswith("/5852/6117/6290") and gms["coverage"] == 1.0,
      "the real Math and Science page (run 38092480434) is the Math & Sciences emphasis's page: %r"
      % ((gms and (gms["url"], gms["coverage"])),))
KHW = json.load(open(os.path.join(ROOT, "tests", "fixtures", "curriqunet_rcc_getpage_6289.json")))
PKH = C.cq_page(KHW["page"], KHW, "https://rccd.curriqunet.com/catalog/alias/rcc-catalog/iq/")
KH_LIST = [{"code": c} for c in ("KIN 4", "KIN 39", "KIN A03", "KIN A31A", "KIN A90C", "KIN V01", "KIN V95",
                                 "KINA11", "KINV78", "HES 1", "BIO 50B", "GUI 48", "EAR 26", "PSYC 11")]
gkh = C.assign([{"control_number": "18112", "title": "Kinesiology, Health and Wellness", "award": "A.A. Degree",
                 "closed_list": KH_LIST}], [PKH])["18112"]["best"]
check(gkh and gkh["coverage"] == 1.0,
      "the real Kinesiology, Health and Wellness page (run 38094747667) names its activity and varsity courses: %r"
      % ((gkh and gkh["coverage"]),))
# one program under two index entries (Norco 5545 and 5552, run 38095619629):
# the entries are one page when programs compete, so the A.A.-T never reads
# the A.A.'s page through its second entry
E1 = {"id": 5545, "text": "Kinesiology, Health and Wellness - Associate of Arts Degree - (AOE) NAA498/C",
      "aliaspath": "5367/5467/5545"}
E2 = {"id": 5552, "text": "Kinesiology, Health & Wellness - Associate of Arts Degree (AOE) - NAA498/C",
      "aliaspath": "5367/5569/5552"}
NCP = "https://rccd.curriqunet.com/catalog/alias/nc-catalog/iq/"
P1, P2 = C.cq_page(E1, KHW, NCP), C.cq_page(E2, KHW, NCP)
check(P1["group"] == P2["group"] == "codes:NAA498/C" and P1["url"] != P2["url"]
      and C.cq_group("Degrees and Certificates Explained", "u") == "u",
      "two index entries naming the same local award codes are one page; a title naming none keeps its address")
gdup = C.assign([{"control_number": "30103", "title": "Kinesiology, Health & Wellness", "award": "A.A. Degree",
                  "closed_list": KH_LIST},
                 {"control_number": "37169", "title": "Kinesiology", "award": "A.A- T Degree",
                  "closed_list": KH_LIST[:8]}], [P1, P2])
check(gdup["30103"]["best"] and gdup["37169"]["best"] is None
      and gdup["37169"]["lost"] and gdup["37169"]["lost"][0] in (P1["url"], P2["url"]),
      "the A.A. keeps its page and the A.A.-T reads none, naming the page it lost: %r"
      % ({k: (v["best"] and v["best"]["url"], v["lost"]) for k, v in gdup.items()},))
raw = "\n".join(C.cq_text(b.get("text") or "") for b in MS["body"])
check(P.coverage(P.find_codes(raw, MS_LIST), MS_LIST) < 0.5,
      "read as printed, the page names under half the list: the failure the expansion fixes")

# ── S741: where a "Select one" group ends (Norco; college-page-reads 45840110369 and 45954122786) ──────────────
# A curriculum block as curriQunet writes it: every row is a div carrying data-row-id; a row that opens a group
# carries data-is-group-with-condition="true" and holds its members in a child wrapper
# (data-child-type="block-entry-children") under a block-group div; a row after the group sits beside the group's
# row. The fixtures keep that nesting and the page's words (Drafting Technology 30091 and 40079, Philosophy 32830).
_rid = [8200]


def cq_row(inner, group=False, kids=""):
    _rid[0] += 1
    wrap = ('<div class="clearfix visible-xs-block"></div><div class="col-xs-12 full-width-column child-wrapper" '
            'data-child-type="block-entry-children"><div class="block-group" data-tier-level="">%s</div></div>'
            % kids) if kids else ""
    return ('<div class="row block-entry" data-entry-style="" data-is-group-with-condition="%s" '
            'data-include-in-calculations="true" data-row-id="%d">%s%s</div>'
            % ("true" if group else "false", _rid[0], inner, wrap))


def cq_course(code, title, units):
    return cq_row('<div class="col-xs-2 left-column"><span class="course-entry-link"><a data-action="popover" '
                  'data-config="{&quot;title&quot;: &quot;Course Summary&quot;}" href="javascript:void(0)">%s</a>'
                  '</span></div><div class="col-xs-8 middle-column"><span class="course-entry-title">%s</span></div>'
                  '<div class="col-xs-2 right-column"><span class="units-display">%s</span></div>'
                  % (code, title, units))


def cq_group(title, units, members):
    return cq_row('<div class="col-xs-12 non-course-row-core-wrapper"><div class="row non-course-row-core">'
                  '<div class="col-xs-10 left-column"><span class="non-course-entry-title">%s</span></div>'
                  '<div class="col-xs-2 right-column"><span class="units-display block-entry-units-display">%s</span>'
                  '</div></div></div>' % (title, units), group=True, kids="".join(members))


def cq_list(head, units, rows):
    return cq_row('<div class="col-xs-12 header-wrapper"><h4>%s</h4><div>Units: %s</div></div>' % (head, units),
                  kids="".join(rows))


SEL = "Select one of the following:"
DRAFTING = cq_list("Required Courses", "14.00- 15.00", [
    cq_group(SEL, "3.00", [cq_course("DFT-21", "Drafting", "3.00"), cq_course("ENE-21", "Drafting", "3.00")]),
    cq_group(SEL, "3.00", [cq_course("DFT-27", "Technical Communications", "3.00"),
                           cq_course("ENE-27", "Technical Communications", "3.00")]),
    cq_group(SEL, "2.00- 3.00", [cq_course("DFT-51", "Print Reading", "2.00"), cq_course("ENE-51", "Print Reading", "2.00"),
                                 cq_course("CON-62", "Print Reading for Construction", "3.00")]),
    cq_course("DFT-62", "Basic Fusion 360", "3.00")]) + cq_list("Elective Courses", "6.00", [
        cq_group("Select an additional 6-8 units from the following elective courses:", "6.00", [
            cq_group("Only one of the following may be used:", "3.00- 4.00", [
                cq_course("DFT-60", "Math for Engineering Technology", "3.00"), cq_course("MATH-36", "Trigonometry", "4.00")]),
            cq_course("CON-60", "Introduction to Construction", "3.00"),
            cq_course("ARE-37", "Architectural Design I", "3.00")])])
dr_rows = C.cq_rows(DRAFTING)
check(dr_rows is not None and [r["members"] for r in dr_rows if r["group"]] == [2, 2, 3, 3, 2]
      and sum(1 for r in dr_rows if r["after_group"]) == 4
      and sum(1 for r in dr_rows if r["after_group"] and not r["group"]) == 2
      and [r["inside"] for r in dr_rows if r["after_group"] and not r["group"]] == [0, 1]
      and max(r["inside"] for r in dr_rows) == 2,
      "cq_rows reads each group's members from the nesting, which rows follow a group, and how many groups hold "
      "each row: %r" % [(r["depth"], r["group"], r["members"], r["after_group"], r["inside"]) for r in dr_rows or []])
dr_flat, dr_text = C.cq_text(DRAFTING), C.cq_text(C.cq_group_ends(DRAFTING))
dr_lines = dr_text.split("\n")
check(dr_lines.count(C.CQ_GROUP_END) == 1
      and dr_lines[dr_lines.index("DFT-62") - 1] == C.CQ_GROUP_END
      and dr_lines[dr_lines.index("ARE-37") - 1] != C.CQ_GROUP_END,
      "the text says where a group ends before DFT-62, a required course of its own after the last group; a row "
      "after a plain row gets no line")
# The second reader's finding (S741): CON-60 follows "Only one of the following may be used" inside "Select an
# additional 6-8 units from the following elective courses" (printed 6.00). A line there read as the outer group's
# end, and the list added to 12. A row inside another group gets no line, so the elective list reads as it did.
el_at = dr_lines.index("Elective Courses")
check(C.CQ_GROUP_END not in dr_lines[el_at:] and dr_lines[el_at:] == dr_flat.split("\n")[-len(dr_lines[el_at:]):]
      and dr_lines[dr_lines.index("CON-60") - 1] != C.CQ_GROUP_END,
      "no line lands inside another group: Drafting Technology's Elective Courses reads as before, to the line")
check("ends here" in C.CQ_GROUP_END and "not among its choices" in C.CQ_GROUP_END,
      "the line says what it means, for a reader that sees the text alone")
check([ln for ln in dr_lines if ln != C.CQ_GROUP_END] == dr_flat.split("\n"),
      "the change only adds lines: without them the text is the flat text, line for line")
PHIL = cq_list("Required Courses", "9.00", [
    cq_group("Choose one course", "3.00", [cq_course("PHI-10", "Introduction to Philosophy", "3.00"),
                                           cq_course("PHI-10H", "Honors Introduction to Philosophy", "3.00")]),
    cq_course("PHI-12", "Introduction to Ethics", "3.00"),
    cq_group("Choose one course", "3.00", [cq_course("PHI-32", "Introduction to Symbolic Logic", "3.00"),
                                           cq_course("MATH-32", "Introduction to Symbolic Logic", "3.00")])]) \
    + cq_list("List A", "6.00", [cq_course("PHI-11", "Critical Thinking", "3.00")])
ph_lines = C.cq_text(C.cq_group_ends(PHIL)).split("\n")
check(ph_lines.count(C.CQ_GROUP_END) == 1 and ph_lines[ph_lines.index("PHI-12") - 1] == C.CQ_GROUP_END,
      "Philosophy: PHI-12 follows the first group as a course of its own (3 + 3 + 3 is the printed 9.00); the "
      "second group ends with its list and gets no line")
no_tail = cq_list("Required Courses", "6.00", [
    cq_course("BIO-60", "Biology", "5.00"),
    cq_group(SEL, "3.00", [cq_course("DFT-21", "Drafting", "3.00"), cq_course("ENE-21", "Drafting", "3.00")]),
    cq_group(SEL, "3.00", [cq_course("DFT-27", "Technical Communications", "3.00")])])
check(C.cq_group_ends(no_tail) == no_tail and C.cq_group_ends("<p>No rows here.</p>") == "<p>No rows here.</p>"
      and C.cq_group_ends("") == "",
      "a block whose groups are followed by a group or by the list's end comes back to the character")
check(C.cq_rows(DRAFTING + "</div>") is None and C.cq_group_ends(DRAFTING + "</div>") == DRAFTING + "</div>"
      and C.cq_rows("<div>" + DRAFTING) is None and C.cq_group_ends("<div>" + DRAFTING) == "<div>" + DRAFTING,
      "a block whose div tags do not balance is read flat, as before")
quoted = DRAFTING.replace('data-entry-style=""', 'data-entry-style="a > b"', 1)
check(C.cq_text(C.cq_group_ends(quoted)).split("\n").count(C.CQ_GROUP_END) == 1,
      "a > inside a quoted attribute does not end the tag")
gp = C.cq_page({"id": 5169, "text": "Drafting Technology - Associate of Science Degree and Certificate of Achievement",
                "aliaspath": "5367/5467/5169"},
               {"page": {"text": "Drafting Technology - Associate of Science Degree and Certificate of Achievement"},
                "body": [{"catalogblockheader": "Program Requirements", "text": DRAFTING}]},
               "https://rccd.curriqunet.com/catalog/alias/nc-catalog/iq/")
check(gp["body"].split("\n").count(C.CQ_GROUP_END) == 1 and gp["codes"] == C.page_codes(dr_flat)
      and C.page_codes(C.CQ_GROUP_END) == set() and C.RC.page_type("\n".join([C.CQ_GROUP_END] * 40)) == "other",
      "cq_page's text carries the lines; they name no course and no rule B field, so the codes read are the same")

# ── S741: the group-end line's self-recall on held answers ──
# The held answer is the figure a page prints over a list ("Required Courses", "Units: 14.00- 15.00"): the list's rows
# must add to it. College-page-reads 45954122786 (Norco's nine entries, the pages of its eleven held records and
# 30061) and 45956851384 (Riverside City's twelve and Moreno Valley's seven, the same catalog build: records whose
# units read unequal, and passing records) printed each block's rows as their div tags nest them. Each list is kept
# here as its heading, its printed figure and its rows in order, nesting kept: G a group's printed figure, with its
# members in brackets where it holds another group; R a plain row's units; A a plain row of the list itself right
# after a group, the one row that gets the line; U a row whose figure the read's outline does not print (a long
# title). The check builds each list in the page's own nesting, reads it through cq_page_text, and adds its lines
# as a reader of the text alone must: every group heading counts its printed figure, a group runs to the next
# heading, the group-end line or the list's end, and a course outside a group counts its own units. It adds them
# twice, with the group-end lines and without (the text as it stood).
#
# Measured 2026-11-27 on 58 lists of 28 pages, after the second reader's fix (no line inside another group).
# 50 lists hold no group inside a group: 16 close only with the lines, 24 either way (no row follows a group, and
# their text is unchanged), 0 only without, 2 neither way (Norco's elective lists that choose units from a longer
# list: 5139, 5148), and 8 are not summed. Right 16, wrong 0. The other 8 hold a group inside a group. None carries
# a line inside a group, so each reads the same with the lines and without, and none can close only one way; read
# line by line, 6 close neither way, since the text alone does not show their nesting, as it did not before, and
# 2 are not summed. The first round's "0 close only flat" missed these: with a line inside the outer group,
# Drafting Technology's Elective Courses (printed 6.00) read 12.
GROUP_LISTS = [
    ("Norco", "5169", 'Required Courses', "14-15", "G3 G3 G3 G2-3 A3"),
    ("Norco", "5169", 'Elective Courses', "6", "G6[G3-4 R3 R3 G3 R4]"),
    ("Norco", "5218", 'Required Courses', "9", "G3 A3 G3"),
    ("Norco", "5218", 'List A', "6", "G6[R3 R3 R3 G3 R3]"),
    ("Norco", "5218", 'List B', "3", "G3"),
    ("Norco", "5237", 'Required Courses', "33-34", "G3 G4 G4 G3 G3 G2 G3-4 G1 A4 G3 A3"),
    ("Norco", "5185", 'Required Courses', "15", "R5 R5 G5"),
    ("Norco", "5185", 'Electives - List A', "15", "R3 G3 A1 G4 G4"),
    ("Norco", "5185", 'Electives - List B', "11", "G3 G8[G8 G8]"),
    ("Norco", "5139", 'Required courses', "16", "G16"),
    ("Norco", "5139", 'Elective Courses', "14-15", "G3 G3 G3 G2 A5 R4 G1 A4 R3"),
    ("Norco", "5230", 'Required Courses', "10", "G3 A3 G4"),
    ("Norco", "5230", 'List A', "9-10", "U U U U"),
    ("Norco", "5578", 'Required Courses', "48", "G3 G3 A3 G3 A3 G3 A3 G4 G4 G3 G4 G3 G3 G3 G3"),
    ("Norco", "5581", 'Required Courses', "26-27", "G3 A3 G3 G4 G3-4 G4 G3 G3"),
    ("Norco", "5581", 'Electives', "6", "U"),
    ("Norco", "5148", 'Major Core Requirements', "18", "R3 G3 A3 R3 G3 G3"),
    ("Norco", "5148", 'Concentration Requirements', "3", "R3"),
    ("Norco", "5148", 'Elective Courses', "9", "G3 A3 R3 R3 R3 R1-4"),
    ("Moreno Valley", "4462", 'Required Courses', "10", "G4 G3 A3"),
    ("Moreno Valley", "4462", 'Electives - List A', "3-4", "G3-4[R3 R3 R3 R3 R3 G4]"),
    ("Moreno Valley", "4462", 'Electives - List B', "6", "G6"),
    ("Moreno Valley", "4462", 'Electives - List C', "3", "G3"),
    ("Moreno Valley", "4723", 'Required Courses', "48", "G3 G3 A3 G3 A3 R3 R3 R3 G4 G4 G3 G4 G3 A3 G3"),
    ("Moreno Valley", "6376", 'Lower Division Required Courses', "35", "R3 R4 R3 G3 G3 G3 G3 G3 G3 G3 G4"),
    ("Moreno Valley", "6376", 'Upper Division General Education Courses', "9", "R3 R3 R3"),
    ("Moreno Valley", "6376", 'Upper Division Required Courses', "30", "R3 R3 R3 R3 R3 R3 U R3 R3 R3"),
    ("Moreno Valley", "6376", 'Upper Division Elective Courses', "3", "G3"),
    ("Moreno Valley", "4718", 'Required Courses', "26-27", "R3 G4 G3 G3 G3-4 G4 G3 G3"),
    ("Moreno Valley", "4718", 'List A - ADJ-9 or 9H', "3", "G3"),
    ("Moreno Valley", "4718", 'List A - Electives', "3", "U"),
    ("Moreno Valley", "4858", 'Required Courses', "27-28", "R4 R3 G3 G4 G3 G3 G4 G3-4"),
    ("Moreno Valley", "4858", 'Electives', "10", "G7 G3"),
    ("Moreno Valley", "4858", 'Recommended Courses', "0", "U"),
    ("Moreno Valley", "4489", 'Required Courses', "28-29", "R3 R3 R3 R3 R3 G3 G3 G4 G3-4"),
    ("Moreno Valley", "4489", 'Elective Courses', "1.5-3", "G1.5-3 U"),
    ("Moreno Valley", "4491", 'Required Courses', "30", "R3 G3 G3 G3 A4 R4 G3 A4 R3"),
    ("Moreno Valley", "4491", 'Elective Courses', "3", "G3"),
    ("Riverside City", "5990", 'Required Courses', "28", "R3 R2 R2 R3 R3 R3 R3 R3 R3 R3"),
    ("Riverside City", "5990", 'Electives', "6", "G6[G6 G6 G6[R3 G3] G6]"),
    ("Riverside City", "5966", 'Required Courses', "12", "G3 A3 G3 A3"),
    ("Riverside City", "5966", 'Elective Courses', "12", "G12[U U U]"),
    ("Riverside City", "6028", 'Required Courses', "15", "R4 R3 G3 G5"),
    ("Riverside City", "6028", 'Elective Courses - List A', "9-13", "G9-13[G5 G8 G4]"),
    ("Riverside City", "6028", 'Elective Courses - List B', "3", "G3"),
    ("Riverside City", "6043", 'Required Courses', "71", "R4 R4 R4 R3 G3 G4 G3 G4 A8.5 R0.5 U R0.5 R8.5 R0.5 U R0.5 U U"),
    ("Riverside City", "5985", 'Required Courses', "26", "R3 R1 R4 G5 G5 G4 A4"),
    ("Riverside City", "6050", 'Required Courses', "9", "G3 A3 R3"),
    ("Riverside City", "6050", 'Elective Courses', "9-10", "G9-10[U U R3 U]"),
    ("Riverside City", "6010", 'Required Courses', "26-27", "R3 G4 G3 G3 G3 G3-4 G4 G3"),
    ("Riverside City", "6010", 'Electives - List A', "6-7", "U"),
    ("Riverside City", "5946", 'Required Courses', "30", "R3 R4 R4 R3 G3 G3 G3 G4 G3"),
    ("Riverside City", "5946", 'Elective Courses', "3", "G3"),
    ("Riverside City", "5948", 'Required Courses', "37", "R3 R4 R4 R3 R4 R3 G3 G3 G3 G4 G3"),
    ("Riverside City", "5948", 'Elective Courses', "3", "G3"),
    ("Riverside City", "5931", 'Required Courses', "29", "G4 G3 G3 G3 G4 A4 R4 R4"),
    ("Riverside City", "5910", 'Required Courses', "26", "R3 R3 R3 G3 G3 G4 G4 G3"),
    ("Riverside City", "6060", 'Required Courses', "43", "R3 R5 R5 G5 G3 G4 G4 A4 R4 G3 A3"),
]


def _fig(s):
    lo, _dash, hi = s.partition("-")
    return float(lo), float(hi or lo)


def _tokens(encoded):
    """The encoding as a tree: (letter, figure, members or None) each."""
    out, stack = [], []
    cur = out
    for tok in encoded.replace("[", "[ ").replace("]", " ] ").split():
        if tok == "]":
            cur = stack.pop()
        elif tok.endswith("["):
            members = []
            cur.append((tok[0], tok[1:-1], members))
            stack.append(cur)
            cur = members
        else:
            cur.append((tok[0], tok[1:], None))
    return out


def _rows_html(tree, n):
    rows = []
    for letter, figure, members in tree:
        n[0] += 1
        lo, hi = _fig(figure)
        units = "%.2f" % lo if lo == hi else "%.2f- %.2f" % (lo, hi)
        if letter == "G":
            inner = _rows_html(members, n) if members is not None else [
                cq_course("AAA-%d" % n[0], "A choice", "%.2f" % lo), cq_course("BBB-%d" % n[0], "Another choice", "%.2f" % hi)]
            rows.append(cq_group(SEL, units, inner))
        else:
            rows.append(cq_course("CCC-%d" % n[0], "A course", units))
    return rows


def _adds(lines):
    """The list's units as a reader of the text alone adds them: a group heading counts its printed figure and
    opens a group, which runs to the next heading, the group-end line or the list's end; a course outside a group
    counts its own units."""
    lo = hi = 0.0
    in_group = False
    for i, ln in enumerate(lines):
        if ln == SEL:
            a, b = _fig(lines[i + 1].replace(" ", ""))
            lo, hi, in_group = lo + a, hi + b, True
        elif ln == C.CQ_GROUP_END:
            in_group = False
        elif re.fullmatch(r"[A-C]{3}-\d+", ln) and not in_group:
            a, b = _fig(lines[i + 2].replace(" ", ""))
            lo, hi = lo + a, hi + b
    return lo, hi


def _group_recall():
    """(each list under its outcome, plain lists and nested ones apart; whether every list's text carries one line
    for each A row and none inside a group)."""
    out = {}
    ok = True
    for where, entry, heading, figure, encoded in GROUP_LISTS:
        kind = "nested" if "[" in encoded else "plain"
        if "U" in encoded:
            out.setdefault((kind, "not summed"), []).append((where, entry, heading))
            continue
        tree = _tokens(encoded)
        block = {"page": {"text": heading},
                 "body": [{"catalogblockheader": None, "text": cq_list(heading, figure, _rows_html(tree, [0]))}]}
        lines = C.cq_page_text(block)[1].split("\n")
        ok = ok and lines.count(C.CQ_GROUP_END) == sum(1 for letter, _f, _m in tree if letter == "A")
        with_ends = _adds(lines) == _fig(figure)
        as_flat = _adds([ln for ln in lines if ln != C.CQ_GROUP_END]) == _fig(figure)
        out.setdefault((kind, "only with the lines" if with_ends and not as_flat else "either way" if with_ends
                        else "only without" if as_flat else "neither way"), []).append((where, entry, heading))
    return out, ok


recall, lines_ok = _group_recall()
check(lines_ok, "the text carries one group-end line for each row of a list that follows a group, and none inside a "
      "group, on every list read")
check({k: len(v) for k, v in recall.items()} == {
    ("plain", "only with the lines"): 16, ("plain", "either way"): 24, ("plain", "neither way"): 2,
    ("plain", "not summed"): 8, ("nested", "neither way"): 6, ("nested", "not summed"): 2},
      "the self-recall on 58 lists whose printed figure is held: %r" % {k: len(v) for k, v in recall.items()})
check(not recall.get(("plain", "only without")) and not recall.get(("nested", "only without"))
      and not recall.get(("nested", "only with the lines")),
      "no list closes only without the lines, and no list that holds a group inside a group reads differently "
      "with them")
check(recall[("plain", "neither way")] == [("Norco", "5139", "Elective Courses"), ("Norco", "5148", "Elective Courses")],
      "the two plain lists no reading closes are Norco's elective lists that choose units from a longer list: %r"
      % recall[("plain", "neither way")])
check({(c, n) for c, n, _h in recall[("plain", "only with the lines")]} >= {
    ("Norco", n) for n in ("5169", "5218", "5237", "5185", "5230", "5578", "5581", "5148")},
      "eight of Norco's nine pages hold a list that closes only with the lines (5139, Manufacturing Technician 2, "
      "holds none: its rows after a group sit in a list that chooses units)")
# ── S741: the self-recall ends ──


# what an extraction after a capture would pay for, against the filed read
_wx = tempfile.mkdtemp()
try:
    os.makedirs(os.path.join(_wx, "records"))
    json.dump([{"control_number": "1", "source": {"url": "u"}, "coverage": 1.0, "codes_found": ["A1"]},
               {"control_number": "2", "source": None, "coverage": 0.0, "codes_found": [], "method": "not_found"},
               {"control_number": "4", "source": {"url": "w"}, "coverage": 1.0, "codes_found": ["D1"]},
              {"control_number": "5", "source": {"url": "y#page=237"}, "coverage": 1.0, "codes_found": ["E1"]}],
              open(os.path.join(_wx, "sources.json"), "w"))
    open(os.path.join(_wx, "records", "1.json"), "w").write(json.dumps({"record": {"blocks": []}, "source_url": "u"}))
    # S411: a reconcile run filed the fresh sources (page 237) beside the record it did not move (page 236).
    open(os.path.join(_wx, "records", "5.json"), "w").write(
        json.dumps({"record": {"blocks": []}, "source_url": "y#page=236"}))
    # S361: a call that ran past max_tokens filed its row with no record; the next read asks again.
    open(os.path.join(_wx, "records", "4.json"), "w").write(
        json.dumps({"record": None, "error": "the record ran past max_tokens"}))
    wx = C.would_extract("X", [
        {"control_number": "1", "source": {"url": "u"}, "coverage": 1.0, "codes_found": ["A1"], "text": "t"},
        {"control_number": "2", "source": {"url": "v"}, "coverage": 0.9, "codes_found": ["B1"], "text": "t"},
        {"control_number": "3", "source": None, "coverage": 0.0, "codes_found": [], "text": ""},
        {"control_number": "4", "source": {"url": "w"}, "coverage": 1.0, "codes_found": ["D1"], "text": "t"},
        {"control_number": "5", "source": {"url": "y#page=237"}, "coverage": 1.0, "codes_found": ["E1"], "text": "t"}],
        folder=_wx)
    check(wx["kept"] == 1 and wx["programs"] == 3 and [x["control_number"] for x in wx["list"]] == ["2", "4", "5"]
          and wx["list"][0]["was_method"] == "not_found",
          "a capture names the programs an extraction would send to the model (an errored record among them, and "
          "one filed from another page than its source names), and keeps the rest: %r" % wx)
finally:
    shutil.rmtree(_wx, ignore_errors=True)

# a re-run keeps a record filed from the same page
prev = {"source": {"url": "u"}, "coverage": 1.0, "codes_found": ["A1"]}
check(C.unchanged(prev, {"source": {"url": "u"}, "coverage": 1.0, "codes_found": ["A1"]}) and
      not C.unchanged(prev, {"source": {"url": "v"}, "coverage": 1.0, "codes_found": ["A1"]}) and
      not C.unchanged(None, prev), "only a source from the same page, naming the same courses, keeps its record")
check(not C.unchanged({"source": {"url": "u", "text_from": "textContent"}, "coverage": 1.0, "codes_found": ["A1"]},
                      {"source": {"url": "u", "text_from": "innerText"}, "coverage": 1.0, "codes_found": ["A1"]}),
      "a source read from the visible text never keeps a record filed from the hidden text (Long Beach City, S362)")

# ── curriQunet, Chaffey's shape (S369) ──────────────────────────────────────
# Reads 38202133197 and 38202752228: Degrees and Certificates (19210) shows a tab
# list of an index and six schools; an entry is titled "... - AS-T Degree" with no
# local codes and holds a Requirements child, where the curriculum is; a blank
# sibling is kept out of the web view. The first capture (run 38197183697) walked
# every program as a section, ran out of calls and listed none.
check(C.cq_is_program({"text": "Business Administration 2.0 for Transfer - AS-T Degree", "haschildbodynavs": True})
      and C.cq_is_program({"text": "Physical Therapist Assistant - A.S. Degree"})
      and C.cq_is_program({"text": "California General Education Transfer Curriculum (Cal-GETC) - Certificate of Achievement"})
      and C.cq_is_program({"text": "Spanish - AA-T"})
      and not C.cq_is_program({"text": "Requirements"}) and not C.cq_is_program({"text": "Business, Technology & Hospitality"}),
      "Chaffey's entries name their award as AS-T Degree, A.S. Degree or a certificate, and hold children")
# Santa Ana writes the award after a colon (page read 38749570529, S395): its 27 of 359
# entries were the dashed titles; "Accounting: A.S. Degree" was walked as a department.
check(C.cq_is_program({"text": "Accounting: A.S. Degree", "haschildbodynavs": True})
      and C.cq_is_program({"text": "Certificate of Professional Accounting - Accounting Study & Ethics: Certificate of Achievement (Transcripted)"})
      and C.cq_is_program({"text": "Science Degree - Astronomy Emphasis: A.S. Degree"})
      and C.cq_is_program({"text": "Welding Technology: Certificate of Achievement"})
      and not C.cq_is_program({"text": "Accounting", "haschildbodynavs": True})
      and not C.cq_is_program({"text": "Degrees and Certificates: Explained"})
      and not C.cq_is_program({"text": ": A.S. Degree"}),
      "cq_is_program reads an award after the last colon (Santa Ana), never a department or an explainer")

# Butte (S401, page reads 38977301962 and 38977912351): the award leads before " in "
# under Programs by Subject and closes the title in parentheses under Programs by
# Communities of Interest; its walk took 18 entries for 168 programs.
BUTTE_ENTRIES = ["AS Degree in Automotive Technology", "Certificate of Achievement in Diesel Technology",
                 "Registered Nursing (AS Degree)", "Kinesiology (AA-T Degree)", "Para Education (Certificate)",
                 "Early Childhood Education (Noncredit Certificate of Completion)",
                 "Film, Television & Electronic Media (AS-T Degree)",
                 "Automotive Technology - Honda, Professional Automotive Career Training (PACT) (AS Degree)"]
BUTTE_NAV = ["AUT-Automotive Technology", "Programs by Subject", "Programs by Communities of Interest",
             "Health & Public Services", "Academic Program Types and Requirements", "General Studies",
             "Degrees and Certificates in Business", "Associate Degree for Transfer (ADT)", "(AS Degree)"]
check(all(C.cq_is_program({"text": t, "haschildbodynavs": True}) for t in BUTTE_ENTRIES)
      and not any(C.cq_is_program({"text": t, "haschildbodynavs": True}) for t in BUTTE_NAV),
      "cq_is_program reads an award before \" in \" or in closing parentheses (Butte), never a subject, "
      "a community, a plural list or a bare award: %r"
      % ([t for t in BUTTE_ENTRIES if not C.cq_is_program({"text": t})]
         + [t for t in BUTTE_NAV if C.cq_is_program({"text": t})]))
# Las Positas (S401, page read 38982439886): the award after the name's last comma;
# only the 20 whose names also carry a colon were taken (20 of 201, run 38979338956).
LPC_ENTRIES = ["Liberal Arts & Sciences: Mathematics and Science, Associate of Arts (AA)",
               "Biology, Associate in Science for Transfer (AS-T)", "Accounting Technician, Certificate of Achievement",
               "Welding Technology, AS", "Theatre Arts, AA-T", "Biology, A.S. Degree"]
LPC_NAV = ["Film, Television & Electronic Media", "Business, General", "Degrees, Certificates & Programs of Study",
           "Departments, Degrees & Certificates", "Programs of Study", "Art, Associated Students",
           "Electives, as approved", "Spanish, AAA"]
check(all(C.cq_is_program({"text": t}) for t in LPC_ENTRIES)
      and not any(C.cq_is_program({"text": t}) for t in LPC_NAV),
      "cq_is_program reads an award after the last comma (Las Positas), never a name's own comma or a plain word: %r"
      % ([t for t in LPC_ENTRIES if not C.cq_is_program({"text": t})] + [t for t in LPC_NAV if C.cq_is_program({"text": t})]))
check(C.cq_name_award("Liberal Arts & Sciences: Mathematics and Science, Associate of Arts (AA)")
      == ("Liberal Arts & Sciences: Mathematics and Science", "Associate of Arts (AA)"),
      "the comma form names the program and its award")
check(C.cq_name_award("Automotive Technology - Honda, Professional Automotive Career Training (PACT) (AS Degree)")
      == ("Automotive Technology - Honda, Professional Automotive Career Training (PACT)", "AS Degree")
      and C.cq_name_award("Certificate of Achievement in Automotive Technology")
      == ("Automotive Technology", "Certificate of Achievement"),
      "the name keeps its own parentheses; the award is the last pair or the words before \" in \"")
for a, b in (("AS Degree in Automotive Technology", "Automotive Technology (AS Degree)"),
             ("AS Degree in Automotive Technology - Honda, Professional Automotive Career Training (PACT)",
              "Automotive Technology - Honda, Professional Automotive Career Training (PACT) (AS Degree)"),
             ("Certificate of Achievement in Diesel Technology", "Diesel Technology (Certificate of Achievement)")):
    check(C.cq_title_key({"text": a}) == C.cq_title_key({"text": b}),
          "one program's two Butte titles are one key: %r / %r" % (a, b))
check(C.cq_title_key({"text": "AS Degree in Automotive Technology"})
      != C.cq_title_key({"text": "Certificate of Achievement in Automotive Technology"}),
      "a program's degree and certificate stay two keys")
BUTTE = {
    "top": {"navs": [{"id": 25391, "text": "Academic Program Types and Requirements"},
                     {"id": 25398, "text": "Programs by Subject", "haschildbodynavs": True},
                     {"id": 25399, "text": "Programs by Communities of Interest", "haschildbodynavs": True}]},
    "page:25391": {"body": []},
    "page:25398": {"body": [{"navlist": [{"id": 28408}]}]},
    "nav:28408": {"navs": [{"id": 28086, "text": "AUT-Automotive Technology", "haschildbodynavs": True}]},
    "page:28086": {"body": [{"navlist": [{"id": 28059}]}]},
    "nav:28059": {"navs": [{"id": 28225, "text": "AS Degree in Automotive Technology", "haschildbodynavs": True},
                           {"id": 28226, "text": "Certificate of Achievement in Automotive Technology",
                            "haschildbodynavs": True}]},
    "page:25399": {"body": [{"navlist": [{"id": 28409}]}]},
    "nav:28409": {"navs": [{"id": 28167, "text": "Industrial Technologies & Agriculture", "haschildbodynavs": True}]},
    "page:28167": {"body": [{"navlist": [{"id": 27290}]}]},
    "nav:27290": {"navs": [{"id": 28019, "text": "Automotive & Diesel", "haschildbodynavs": True}]},
    "page:28019": {"body": [{"navlist": [{"id": 27310}]}]},
    "nav:27310": {"navs": [{"id": 27919, "text": "Automotive Technology (AS Degree)", "haschildbodynavs": True},
                           {"id": 27923, "text": "Diesel Technology (AS Degree)", "haschildbodynavs": True}]},
}


def butte_get(url):
    q = urllib.parse.parse_qs(urllib.parse.urlparse(url).query)
    if "navigationtypeId" in q:
        return BUTTE["top"]
    if "parentId" in q:
        return BUTTE.get("nav:" + q["parentId"][0])
    return BUTTE.get("page:" + q["id"][0])


bents, bacct = C.cq_index(butte_get, 14, "https://butte.curriqunet.com")
bdist, bdrop = C.cq_distinct(bents)
check(sorted(e["id"] for e in bents) == [27919, 27923, 28225, 28226] and bacct["nodes_read"] == 6
      and sorted(e["id"] for e in bdist) == [27923, 28225, 28226] and bdrop == 1,
      "Butte's walk takes the entries under both views and reads each program once, the subject view's "
      "title first: %r %r" % ([e["id"] for e in bents], [e["id"] for e in bdist]))
check([t for e in bdist for t in e.get("twin_ids") or []] == [27919],
      "Butte's second listing of Automotive Technology is a twin, its id kept on the entry read")
HIDE = json.dumps({"nodeConfig": {"excludeFromWebView": True}})

check(C.cq_hidden({"text": " ", "config": HIDE}) and C.cq_hidden({"text": "Notes", "config": HIDE})
      and not C.cq_hidden({"text": "Requirements", "config": json.dumps({"nodeConfig": {"excludeFromWebView": False}})})
      and not C.cq_hidden({"text": "Requirements", "config": "not json"}),
      "a node the catalog keeps out of its web view, or a blank one, is not read")
BUS = {"id": 19915, "text": "Business Administration 2.0 for Transfer - AS-T Degree", "aliaspath": "19210/bth/busadmin2",
       "haschildbodynavs": True}
ACC = {"id": 19950, "text": "Accounting", "aliaspath": "19210/program_index/accounting", "haschildbodynavs": True}
ACC_AS = {"id": 19951, "text": "Accounting - A.S. Degree", "aliaspath": "19210/program_index/accounting/19951",
          "haschildbodynavs": True}
REQ_HTML = ('<div class="program-summary-wrapper"><h3>Required Courses</h3><table><tr><td>ACCTG-1A</td>'
            '<td>Financial Accounting</td><td>4</td></tr><tr><td>BUS-10</td><td>Introduction to Business</td><td>3</td>'
            '</tr></table><p>Total Units: 27</p></div>')
CH = {
    "top": {"navs": [{"id": 19224, "text": "Student Classifications and Programs", "haschildbodynavs": True},
                     {"id": 19210, "text": "Degrees and Certificates", "haschildbodynavs": True},
                     {"id": 19209, "text": "Courses", "haschildbodynavs": True}]},
    "page:19210": {"page": {"id": 19210, "text": "Degrees and Certificates"}, "body": [{"navlist": [{"id": 20265}]}]},
    "nav:20265": {"navs": [{"id": 20266, "text": "Program Index", "haschildbodynavs": True},
                           {"id": 20268, "text": "Business, Technology & Hospitality", "haschildbodynavs": True}]},
    "page:20266": {"body": [{"navlist": [{"id": 20300}]}]},
    "nav:20300": {"navs": [ACC]},
    "page:19950": {"body": [{"navlist": [{"id": 20310}]}]},
    "nav:20310": {"navs": [ACC_AS]},
    "page:20268": {"body": [{"navlist": [{"id": 20301}]}]},
    "nav:20301": {"navs": [BUS]},
    "page:19224": {"body": [{"navlist": [{"id": 20400}]}]},
    "nav:20400": {"navs": [{"id": 20401, "text": "Honors Program"}]},
    "page:19915": {"page": {"id": 19915, "text": BUS["text"]}, "body": [{"navlist": [{"id": 20080}]}]},
    "nav:20080": {"navs": [{"id": 19916, "text": "Requirements", "config": json.dumps({"nodeConfig": {"excludeFromWebView": False}})},
                           {"id": 19917, "text": " ", "config": HIDE},
                           {"id": 19999, "text": "Business Administration - Certificate of Achievement"}]},
    "page:19916": {"page": {"id": 19916, "text": "Requirements"},
                   "body": [{"catalogblockheader": None, "text": REQ_HTML}]},
}
ch_asked = []


def chaffey_get(url):
    ch_asked.append(url)
    q = urllib.parse.parse_qs(urllib.parse.urlparse(url).query)
    if "navigationtypeId" in q:
        return CH["top"]
    if "parentId" in q:
        return CH.get("nav:" + q["parentId"][0])
    return CH.get("page:" + q["id"][0])


cents, cacct = C.cq_index(chaffey_get, 718, "https://chaffey.curriqunet.com")
check(sorted(e["id"] for e in cents) == [19915, 19951] and cacct["sections"][0] == "Degrees and Certificates"
      and cacct["entries"] == 2 and not cacct["stopped_at_cap"],
      "Chaffey's walk reads Degrees and Certificates first and finds the entries under the index and the schools: %r"
      % [e["id"] for e in cents])
first_19224 = next(i for i, a in enumerate(ch_asked) if "id=19224" in a)
check(all(i < first_19224 for i, a in enumerate(ch_asked) if "id=19210" in a or "parentId=20265" in a),
      "Degrees and Certificates and its tab list are read before Student Classifications and Programs")
check(not any("id=19915" in a or "id=19951" in a for a in ch_asked),
      "the walk takes an entry with children as an entry and never reads it as a section")
ch_asked.clear()
bus_page = chaffey_get("https://chaffey.curriqunet.com/Catalog/_getPage?catalogId=718&id=19915")
own, more = C.cq_children(chaffey_get, 718, "https://chaffey.curriqunet.com", bus_page)
check([p["page"]["id"] for p in own] == [19916] and [m["id"] for m in more] == [19999]
      and not any("id=19917" in a for a in ch_asked),
      "an entry's visible child is read as its own page, a child program is an entry, the hidden sibling is never read")
PCH = C.cq_page(BUS, bus_page, "https://chaffey.curriqunet.com/catalog/iq/", own)
check(PCH["url"] == "https://chaffey.curriqunet.com/catalog/iq/19210/bth/busadmin2"
      and PCH["title"] == BUS["text"] and {"ACCTG1A", "BUS10"} <= PCH["codes"] and "Total Units: 27" in PCH["body"],
      "the entry's page carries the courses its Requirements child prints, under the entry's own address and title")
check(C.cq_page(BUS, bus_page, "x")["codes"] == set(),
      "without its Requirements child the entry's page names no course (the first capture's 0)")

# San Diego Mesa's special-admission programs (S374): six tabs, Requirements fifth.
RAD_TABS = [{"id": 18092, "text": "Summary"}, {"id": 19711, "text": "Accreditation"},
            {"id": 19671, "text": "Directed Clinical Practice Requirement"}, {"id": 19670, "text": "Admission Criteria"},
            {"id": 18284, "text": "Requirements"}, {"id": 18476, "text": "Courses"}]
RAD = {"page:17708": {"page": {"id": 17708, "text": "Radiologic Technology - Associate of Science Degree: Mesa"},
                      "body": [{"navlist": [{"id": 17900}]}]},
       "nav:17900": {"navs": RAD_TABS}}
for t in RAD_TABS:
    RAD["page:%d" % t["id"]] = {"page": {"id": t["id"], "text": t["text"]},
                                "body": [{"text": "<p>RADT 100 RADT 110</p>" if t["id"] == 18284 else "<p>%s</p>" % t["text"]}]}
rad_asked = []


def mesa_get(url):
    rad_asked.append(url)
    q = urllib.parse.parse_qs(urllib.parse.urlparse(url).query)
    if "parentId" in q:
        return RAD.get("nav:" + q["parentId"][0])
    return RAD.get("page:" + q["id"][0])


rad_own, rad_more = C.cq_children(mesa_get, 70, "https://sdccd.curriqunet.com", RAD["page:17708"])
check(len(rad_own) == C.CQ_MAX_CHILDREN and rad_own[0]["page"]["id"] == 18284 and not rad_more
      and not any("id=18476" in a for a in rad_asked),
      "a Requirements tab is read first, under the cap, when it is the fifth of six tabs (Mesa's Radiologic Technology)")
RAD_PAGE = C.cq_page({"id": 17708, "text": RAD["page:17708"]["page"]["text"], "aliaspath": "17540/programs/17708"},
                     RAD["page:17708"], "x/", rad_own)
check({"RADT100", "RADT110"} <= RAD_PAGE["codes"], "the entry's page carries the courses its Requirements tab prints")

# ── curriQunet: San Diego City's catalog from the host's list, and each program once (S369) ──
# Reads 38203841691 and 38204183571: the alias start page draws an empty "Active
# Catalogs" shell and fetches nothing; _getCatalogs names City 2026-2027 as 69.
SDCCD = [{"Id": 69, "Title": "City 2026-2027"}, {"Id": 70, "Title": "Mesa 2026-2027"},
         {"Id": 71, "Title": "Miramar 2026-2027"}]
check(C.cq_catalog_from_list(SDCCD, "San Diego City College", "2026-2027") == 69
      and C.cq_catalog_from_list(SDCCD, "San Diego Mesa College", "2026-2027") == 70
      and C.cq_catalog_from_list(SDCCD, "San Diego Miramar College", "2026-2027") == 71,
      "the host's catalog list gives each college the catalog its title names")
check(C.cq_catalog_from_list(SDCCD, "San Diego City College", "2025-2026") is None
      and C.cq_catalog_from_list(SDCCD + [{"Id": 60, "Title": "City 2025-2026"}], "San Diego City College", "2026-2027") == 69
      and C.cq_catalog_from_list(SDCCD + [{"Id": 72, "Title": "City 2026-2027"}], "San Diego City College", "2026-2027") is None
      and C.cq_catalog_from_list(None, "San Diego City College", "2026-2027") is None
      and C.cq_catalog_from_list([{"Id": 5, "Title": "2026-2027 Catalog"}], "Chaffey College", "2026-2027") is None,
      "only the registry's year counts, two candidates are none, and a title naming no college word is none")
# Page read 38942920358 (S399): Gavilan's alias start page lists its active catalogs and
# fetches nothing; _getCatalogs names the year's catalog beside two addenda.
GAVILAN = [{"Id": 19173, "Title": "Fall 2025 Addendum"}, {"Id": 19330, "Title": "Spring 2026 Addendum"},
           {"Id": 19344, "Title": "Gavilan College Catalog 2026-2027"}]
check(C.cq_catalog_from_list(GAVILAN, "Gavilan College", "2026-2027") == 19344
      and C.cq_catalog_from_list([{"Id": 14, "Title": "2026-2027 Butte College Catalog"}], "Butte College", "2026-2027") == 14
      and C.cq_catalog_from_list(GAVILAN, "Gavilan College", "2025-2026") is None
      and C.cq_catalog_from_list([{"Id": 10327, "Title": "2026-27 Catalog"}], "Berkeley City College", "2026-2027") is None,
      "\"Catalog\" in a title is not a word the college's name must hold (Gavilan 19344); a title of the word alone names no college")
same, dropped = C.cq_distinct([BUS, dict(BUS, id=18990, aliaspath="19210/program_index/18990"),
                               {"id": 19951, "text": "Accounting - A.S. Degree"}])
check([e["id"] for e in same] == [19915, 19951] and dropped == 1,
      "a program the index and its school both list is read once, from the first entry")
check([e["id"] for e in C.cq_distinct([ENTRY, {"id": 5877, "text": "Accounting Basics for Small Business - Certificate of Completion - CC8009"}])[0]]
      == [5878, 5877], "Riverside City's entries, each titled once, are all kept")
check(same[0].get("twin_ids") == [18990] and "twin_ids" not in same[1] and "twin_ids" not in BUS,
      "the twin listing's id is kept on the entry read, not lost: %r" % [e.get("twin_ids") for e in same])
# S653: the identity is the title and the award, and a pattern or kind the title
# names keeps two programs apart (Riverside City titles its transfer degrees
# "Sociology - Associate in Arts for Transfer (ADT) - AA696 (CalGETC)").
SOC = "Sociology - Associate in Arts for Transfer (ADT) - AA696"
for a, b in ((SOC, SOC + " (CalGETC)"), (SOC + " (IGETC)", SOC + " (CSU GE)"),
             ("Child Development - Certificate of Completion", "Child Development - Noncredit Certificate of Completion"),
             ("Welding - Certificate of Achievement - CA524", "Welding - Certificate of Achievement - CA524C")):
    kept, gone = C.cq_distinct([{"id": 1, "text": a}, {"id": 2, "text": b}])
    check([e["id"] for e in kept] == [1, 2] and gone == 0 and C.cq_identity({"text": a}) != C.cq_identity({"text": b}),
          "two programs one marker apart are both read: %r / %r" % (a, b))
check(C.cq_identity({"text": "AS Degree in Automotive Technology"})
      == C.cq_identity({"text": "Automotive Technology (AS Degree)"})
      and C.cq_identity({"text": SOC})[1] == "codes:AA696"
      and C.cq_identity({"text": "Automotive Technology (AS Degree)"})[1] == "as degree",
      "the award is the local codes, else the award words; Butte's two forms stay one identity")


class CqPage:
    def on(self, *a):
        pass

    def remove_listener(self, *a):
        pass

    def wait_for_timeout(self, *a):
        pass


class CqReader:
    page = CqPage()

    def load(self, url):
        pass


# The caller's walk: a program nested under an entry is read unless its id is
# known or its identity is an entry's, and then its id joins that entry's twins.
NEST = {
    "page:19915": {"body": [{"navlist": [{"id": 30000}]}]},
    "nav:30000": {"navs": [{"id": 18990, "text": BUS["text"]},                       # BUS's twin
                           {"id": 19951, "text": "Accounting - A.S. Degree"},          # an entry, by id
                           {"id": 19998, "text": BUS["text"] + " (CalGETC)"},          # a program of its own
                           {"id": 19997, "text": "Accounting - A.S. Degree"}]},        # the entry's twin
}


def nest_json(reader, url, errors):
    q = urllib.parse.parse_qs(urllib.parse.urlparse(url).query)
    if "parentId" in q:
        return NEST.get("nav:" + q["parentId"][0])
    if "navigationtypeId" in q:
        return {"navs": []}
    return NEST.get("page:" + q["id"][0]) or {"body": []}


saved = (C.cq_json, C.cq_catalog_id, C.cq_index)
C.cq_json, C.cq_catalog_id = nest_json, (lambda heard: 718)
C.cq_index = lambda get, catalog, root: ([dict(BUS), dict(ACC_AS, haschildbodynavs=False)], {"entries": 2})
try:
    nrep = {"college": "Chaffey College"}
    npages = C.cq_pages(CqReader(), "https://chaffey.curriqunet.com/catalog/iq/19210", nrep)
finally:
    C.cq_json, C.cq_catalog_id, C.cq_index = saved
check([p["node"] for p in npages] == [19915, 19951, 19998]
      and nrep["curriqunet"]["twin_ids"] == {"19915": [18990], "19951": [19997]}
      and npages[0].get("twin_ids") == [18990] and nrep["curriqunet"]["same_title_entries"] == 2,
      "a nested program of its own is read, a nested twin is recorded on its entry: %r %r"
      % ([p["node"] for p in npages], nrep["curriqunet"].get("twin_ids")))
check(nrep["curriqunet"]["group_ends"] == {"pages": 0, "lines": 0},
      "the capture's account counts the group-end lines: none on pages with no row after a group")


# The account counts the pages whose text carries a group-end line, and the lines (S741 review), so a catalog's
# capture files how many of its pages the line changed.
def ends_json(reader, url, errors):
    q = urllib.parse.parse_qs(urllib.parse.urlparse(url).query)
    if "id" in q and "parentId" not in q and "navigationtypeId" not in q:
        return {"19915": {"body": [{"text": DRAFTING}]}, "19951": {"body": [{"text": no_tail}]}}.get(q["id"][0])
    return {"navs": []}


saved = (C.cq_json, C.cq_catalog_id, C.cq_index)
C.cq_json, C.cq_catalog_id = ends_json, (lambda heard: 718)
C.cq_index = lambda get, catalog, root: ([dict(BUS, haschildbodynavs=False), dict(ACC_AS, haschildbodynavs=False)],
                                         {"entries": 2})
try:
    erep = {"college": "Chaffey College"}
    epages = C.cq_pages(CqReader(), "https://chaffey.curriqunet.com/catalog/iq/19210", erep)
finally:
    C.cq_json, C.cq_catalog_id, C.cq_index = saved
check(len(epages) == 2 and erep["curriqunet"]["group_ends"] == {"pages": 1, "lines": 1},
      "one of the two pages carries a line, and one line: %r" % erep["curriqunet"].get("group_ends"))

# ── the source a full college files keeps the pilot's shape ─────────────────
reg = {"catalog_url": start, "catalog_year": "2026-2027", "catalog_platform": "courseleaf", "catalog_format": "html_per_program"}
src = C.source_record("Cerritos College", aa, reg, best, "sitemap_page")
check(all(k in src for k in ("college", "control_number", "shape", "title", "award", "catalog_year",
                             "closed_list", "coverage", "codes_found", "text", "source")),
      "a source carries every field the pilot's extraction reads")
check(src["source"]["url"].endswith("field-ironworkers-aa/") and src["coverage"] == 1.0,
      "the source names its page and its coverage")
miss = C.source_record("Cerritos College", byc["99999"], reg, None, "no_closed_list")
check(miss["text"] == "" and miss["coverage"] == 0.0 and miss["method"] == "no_closed_list",
      "a program without a page files an empty source the extraction skips")

# ── filing: a capture-only run never replaces the read it did not redo ──────
import json as _json, tempfile as _tf
_root = _tf.mkdtemp()
_saved_dir = C.COLLEGE_DIR
C.COLLEGE_DIR = _root
_out = os.path.join(_root, "out")
os.makedirs(os.path.join(_out, "sources"))
open(os.path.join(_out, "capture.json"), "w").write(_json.dumps({"college": "Cerritos College"}))
_dest = os.path.join(_root, "cerritos")
os.makedirs(os.path.join(_dest, "records"))
open(os.path.join(_dest, "records", "OLD.json"), "w").write("{}")
C.file_run("Cerritos College", _out, "1")
check(os.path.exists(os.path.join(_dest, "capture_preview.json")) and os.path.exists(os.path.join(_dest, "records", "OLD.json")),
      "a capture-only run files a preview and leaves the filed records alone")
os.makedirs(os.path.join(_out, "records"))
open(os.path.join(_out, "records", "NEW.json"), "w").write(_json.dumps({"score": None}))
C.file_run("Cerritos College", _out, "2")
check(os.listdir(os.path.join(_dest, "records")) == ["NEW.json"] and not os.path.exists(os.path.join(_dest, "capture_preview.json")),
      "a run that extracted replaces the records whole, so a program that lost its page loses its record")
C.COLLEGE_DIR = _saved_dir

# ── shards ──────────────────────────────────────────────────────────────────
items = list(range(23))
parts = [C.shard_of(items, i, 6) for i in range(6)]
check(sorted(x for p in parts for x in p) == items and max(map(len, parts)) - min(map(len, parts)) <= 1,
      "six shards take every source exactly once, evenly")
check(C.slug_of("Cerritos College") == "cerritos" and C.slug_of("Mt. San Antonio College") == "mt_san_antonio",
      "a college files under a plain slug")

# ── the run's account ───────────────────────────────────────────────────────
recs = [{"score": {"pass": True, "coverage": {"pass": True}, "arithmetic": {"pass": True}}, "cost_usd": 0.05},
        {"score": {"pass": False, "coverage": {"pass": True}, "arithmetic": {"pass": False}}, "cost_usd": 0.07},
        {"score": None, "error": "HTTP 500", "cost_usd": None}]
sm = C.summarize(recs, {"college": "Cerritos College", "programs": 292, "with_closed_list": 288, "found": 270})
check(sm["passed_machine_checks"] == 1 and sm["failed"]["arithmetic"] == 1 and sm["errors"] == 1
      and sm["cost_usd_filed"] == 0.12 and sm["cost_usd_run"] is None and "cost_usd" not in sm,
      "the account counts passes, each failed check, errors, and the filed records' cost apart from the run's")

# ── which statuses the harvest reads (Sam's go, 2026-10-10: Approved too) ──
check("status.like.Active*" in C.STATUS_FILTER and "status.eq.Approved" in C.STATUS_FILTER
      and C.STATUS_FILTER.startswith("or=("),
      "the read takes Active, Active - Teachout Only and Approved programs: a college may offer an Approved "
      "program, and 1,423 statewide had gone unread")

# ── the workflow: reads only when asked, spends only when asked ─────────────
wf = open(os.path.join(ROOT, ".github", "workflows", "program-requirements-college.yml")).read()
read_job = wf.split("\n  read:\n")[1].split("\n  load:\n")[0]
load_job = wf.split("\n  load:\n")[1].split("\n  display:\n")[0]
display_job = wf.split("\n  display:\n")[1].split("\n  fetch:\n")[0]
fetch_job = wf.split("\n  fetch:\n")[1]
check("CENSUS_DELAY_MS: '4000'" in wf, "the capture reads at the census's pace")
check("startsWith(github.event.head_commit.message, '[extract]')" in wf and "workflow_dispatch" in wf
      and "contains(github.event.head_commit.message" not in wf,
      "the extraction spends model calls only on a dispatch or a commit whose message STARTS with [extract]")
check("startsWith(github.event.head_commit.message, '[read]')" in read_job.split("runs-on:")[0]
      and "github.event.inputs.step != 'load'" in read_job.split("runs-on:")[0]
      and "github.event.inputs.step != 'display'" in read_job.split("runs-on:")[0],
      "a push reads the catalog only when its message starts with [read] or [extract]: an edit to the "
      "script never re-reads 360 pages of a college's catalog")
check("startsWith(github.event.head_commit.message, '[load]')" in load_job.split("runs-on:")[0]
      and "github.event.inputs.step == 'load'" in load_job.split("runs-on:")[0],
      "the load runs only on a dispatch with step=load or a commit whose message STARTS with [load]")
# S402: a push carries no college input, and the Cerritos fallback read Cerritos on Los Medanos's
# branch (run 38997845641); an [extract] push would have paid for it. Both jobs refuse a run naming none.
check(all("COLLEGE: ${{ github.event.inputs.college }}\n" in j and "|| 'Cerritos College'" not in j
          and j.index("The run names its college") < j.index("actions/checkout") for j in (read_job, load_job)),
      "the read and load jobs name their college from the dispatch alone, and stop first when none is named")
display_if = display_job.split("runs-on:")[0]
check("github.event.inputs.step == 'display'" in display_if and "github.event_name == 'workflow_dispatch'" in display_if
      and "head_commit" not in display_if,
      "the display write runs only on a dispatch with step=display, never on a push: it changes checked "
      "programs, which waits on Sam's go")
# S645: a display dispatch may name one college (the first live run of the parallel apply, North
# Orange's 78 statements). Its own input, never `college` (default Cerritos would scope every display),
# reaching the shell by env and a quoted variable; without it the step is the bare whole-build apply.
_inputs = wf.split("workflow_dispatch:")[1].split("\n  push:")[0]
_dc = _inputs.split("      display_college:\n")[1].split("\n      ")[0:3] if "      display_college:\n" in _inputs else []
_apply = display_job.split("- name: Apply the display build the page carries")[1].split("- uses:")[0]
_commit = display_job.split("- name: Commit the applied record to the branch that ran it")[1]
_env_line = "          DISPLAY_COLLEGE: ${{ github.event.inputs.display_college }}"


def _env_lines(st):
    return [x for x in st.split("run: |")[0].splitlines() if "DISPLAY_COLLEGE" in x]


def _run(st):
    return st.split("run: |")[1]


check(any(x.strip() == 'default: ""' for x in _dc)
      and _env_lines(_apply) == [_env_line]
      and "${{" not in _run(_apply)
      and not re.search(r"inputs\.college\b", _apply)
      and not re.search(r"DISPLAY_COLLEGE\s*=|export\s+DISPLAY_COLLEGE|:=|read\s.*DISPLAY_COLLEGE", _run(_apply))
      and 'if [ -n "$DISPLAY_COLLEGE" ]; then args+=(--college "$DISPLAY_COLLEGE"); fi' in _apply
      and "args=(--apply)\n" in _apply
      and 'python3 kb/_program_requirements_display_apply.py "${args[@]}"' in _apply,
      "the display step takes display_college (empty by default) by env into --college, never assigned in the "
      "shell and never the college input, and a bare --apply without it")
_msg = [x for x in _run(_commit).splitlines() if "git commit" in x]
check(_env_lines(_commit) == [_env_line]
      and not re.search(r"inputs\.college\b", _commit)
      and not re.search(r"DISPLAY_COLLEGE\s*=|export\s+DISPLAY_COLLEGE|:=", _run(_commit))
      and len(_msg) == 1 and "${{" not in _msg[0] and "${DISPLAY_COLLEGE:+ of $DISPLAY_COLLEGE}" in _msg[0]
      and "$GITHUB_RUN_ID" in _msg[0],
      "the applied record's commit message names a scoped run's college, by env, with no ${{ }} in the line")
check(wf.count("contents: write") == 3
      and wf.count('git push origin "HEAD:${{ github.ref_name }}"') + wf.count('git push origin "HEAD:$GITHUB_REF_NAME"') == 3
      and wf.count("git push") == 3,
      "each job writes only to the branch that ran it")


def steps(job):
    return ["- name:" + x for x in job.split("- name:")[1:]]


key_line = "SUPABASE_SERVICE_KEY: ${{ secrets.SUPABASE_SERVICE_KEY }}"
holders = [st.splitlines()[0] for st in steps(read_job) + steps(load_job) + steps(display_job) + steps(fetch_job)
           if "SUPABASE_SERVICE_KEY" in st]
# S680: the display job stores its receipt in the private cpl-receipts bucket before it applies, and step=fetch
# reads one back for a session; both take the key, and nothing else does. S695: the display job stores its applied
# record there too.
check(wf.count("SUPABASE_SERVICE_KEY") == 2 * wf.count(key_line) == 12
      and holders == ["- name: Extract and score",
                      "- name: Load the committed records, unchecked (or replace unchecked rows from the newest run)",
                      "- name: Store the receipt in cpl-receipts and name it in kb/receipts/index/",
                      "- name: Apply the display build the page carries, or the stored receipt force names",
                      "- name: Store this run's applied record in cpl-receipts",
                      "- name: Fetch the stored receipt force names, checked against its sha256"],
      "the service key reaches the extraction, load and display steps, and no other: %r" % holders)
check("if: env.EXTRACT == 'true'" in read_job, "the extraction step runs only when asked")
check(wf.count("github.actor != 'github-actions[bot]'") == 4, "the filing and receipt commits never run the workflow again")

# ── the load: unchecked, insert-only, and reversible from its receipt ───────
import json  # noqa: E402
import shutil  # noqa: E402
import tempfile  # noqa: E402

parent = tempfile.mkdtemp()
tmp = os.path.join(parent, C.slug_of("Cerritos College"))
try:
    os.makedirs(os.path.join(tmp, "records"))
    with open(os.path.join(tmp, "capture.json"), "w") as fh:
        json.dump({"college": "Cerritos College", "catalog_year": "2026-2027"}, fh)

    def rec(key, **kw):
        base = {"college": "Cerritos College", "control_number": key, "title": "T" + key, "award": "A.S. Degree",
                "source_url": "https://example.edu/" + key, "extracted_run": "37961137169", "error": None,
                "score": {"coverage": {"pass": True, "placed": 11, "listed": 12}, "invented": {"pass": True},
                          "arithmetic": {"status": "equal"}, "pass": True},
                "record": {"program": {"measure": "units", "total_units": {"min": 18, "max": 18.5}},
                           "blocks": [{"rule": "all", "courses": []}], "notes": "the model's working",
                           "missing_explained": []}}
        base.update(kw)
        with open(os.path.join(tmp, "records", key + ".json"), "w") as fh:
            json.dump(base, fh)

    rec("00001")
    rec("00002", extracted_run="37966828676")
    rec("00003", error="timeout", record=None)
    rec("00004", college="Mt. San Antonio College")
    rec("00005", record={"program": {"measure": "credits", "total_units": {}}, "blocks": []})
    rec("00006", record={"program": {"measure": "units", "total_units": {"min": "18"}}, "blocks": []})
    rec("00007", extracted_run=None)
    # Sam, Open Asks Sheet 62 card 1 ("remove them"): a record placing none of its courses read another page.
    rec("00008", score={"coverage": {"pass": True, "placed": 0, "listed": 6}, "invented": {"pass": True},
                        "arithmetic": {"status": "unstated"}, "pass": True})
    rows, skipped = C.load_rows("Cerritos College", folder=tmp)
    check([r["control_number"] for r in rows] == ["00001", "00002", "00008"]
          and [s["control_number"] for s in skipped] == ["00003", "00004", "00005", "00006", "00007"],
          "the load leaves out an errored record, another college's, an unknown measure, a total that is "
          "not a number and a record with no run, each with its reason: %r" % skipped)
    # S753 (COBIx on #3971, under Sam's 3:17 no-hard-gates ruling, which replaces Sheet 62 card 1's "remove them"):
    # a record placing none of its courses loads with a low bar and its flags unless another program of a different
    # title was read from its page (kb/_program_confidence_bar.py HARD_RULES held_by_other_program).
    r8 = next((r for r in rows if r["control_number"] == "00008"), {})
    f8 = [f["code"] for f in (r8.get("checks") or {}).get("flags") or []]
    check("places_none_of_list" in f8 and "label_not_title_award" in f8
          and (r8["checks"].get("confidence_bar") or {}).get("value", 99) <= 20,
          "a record placing none of its listed courses, on no page another program holds, loads low and flagged: %r"
          % f8)
    check(all(not {"checked", "checked_by", "checked_at"} & set(r) for r in rows),
          "a load row never carries checked: the function writes every row unchecked")
    check([r["extracted_run"] for r in rows] == ["37961137169", "37966828676", "37961137169"],
          "each row keeps the extraction run that read it, so a record kept from an earlier run says so")
    check(set(rows[0]["record"]) == {"program", "blocks"} and rows[0]["catalog_year"] == "2026-2027"
          # S752 (r-no-hard-gates-confidence-bars-sam-2026-11-28): the checks also carry the bar and its flags.
          and {k: v for k, v in rows[0]["checks"].items() if k not in ("confidence_bar", "flags")}
          == {"coverage": True, "invented": True, "arithmetic": "equal", "placed": 11, "listed": 12}
          and isinstance(rows[0]["checks"]["confidence_bar"]["value"], int)
          and 0 <= rows[0]["checks"]["confidence_bar"]["value"] <= 100 and isinstance(rows[0]["checks"]["flags"], list),
          "a row carries the record as a reader renders it (no working notes), the year, the three checks, "
          "and the scorer's placed and listed counts for the Records view")

    posted = []

    def post(body):
        posted.append(body)
        if len(posted) == 2:
            raise RuntimeError("HTTP Error 500")
        return {"inserted_keys": [r["control_number"] for r in body["p_rows"]], "kept_keys": []}

    real = (C.COLLEGE_DIR, C.RECEIPTS)
    C.COLLEGE_DIR, C.RECEIPTS = parent, os.path.join(parent, "receipts")
    try:
        code = C.load("Cerritos College", "38000000001", batch=1, post=post)
        receipt = json.load(open(C.receipt_path("Cerritos College", "38000000001")))
        refused = C.load("Cerritos College", "not-a-run", post=post)
    finally:
        C.COLLEGE_DIR, C.RECEIPTS = real
    check(code == 1 and receipt["inserted_keys"] == ["00001"] and receipt["error"].startswith("batch 2")
          and receipt["posted"] == 3 and len(receipt["skipped"]) == 5,
          "a load that stops mid-way still files a receipt naming what it inserted and where it stopped")
    check(receipt["rollback"] and "checked = false" in receipt["rollback"] and "'00001'" in receipt["rollback"]
          and "'00002'" not in receipt["rollback"],
          "the rollback names only the keys this load inserted, and only while they are unchecked")
    check(refused == 2, "a load without a numeric run id refuses")

    # The re-read (S389; Sam, Open Asks Sheet 78 card 2): only the newest extraction run's records
    # are posted, and the receipt holds each replaced row's before-values, which is the rollback.
    # The failures this guards: posting records an earlier run read (their rows already hold them),
    # and a replace with no way back.
    reposted = []

    def repost(body):
        reposted.append(body)
        return {"replaced_keys": [r["control_number"] for r in body["p_rows"]], "absent_keys": [],
                "held_keys": [], "kept_keys": [],
                "before": [{"control_number": r["control_number"], "record": {"was": True}} for r in body["p_rows"]]}

    C.COLLEGE_DIR, C.RECEIPTS = parent, os.path.join(parent, "receipts")
    try:
        code = C.reread("Cerritos College", "38000000002", post=repost)
        rr = json.load(open(C.reread_receipt_path("Cerritos College", "38000000002")))
    finally:
        C.COLLEGE_DIR, C.RECEIPTS = real
    check(code == 0 and [r["control_number"] for b in reposted for r in b["p_rows"]] == ["00002"]
          and rr["extracted_run"] == "37966828676",
          "a re-read posts only the newest extraction run's records: %r" % rr.get("replaced_keys"))
    check(rr["replaced_keys"] == ["00002"] and rr["before"] == [{"control_number": "00002", "record": {"was": True}}]
          and "checked = false" in rr["rollback"] and "r.extracted_run = 37966828676" in rr["rollback"],
          "the re-read's receipt holds each replaced row's before-values and a rollback guarded by "
          "the re-read's run and checked = false")
    # S422: two reconcile runs in a row leave the first's records stamped with the first run, so
    # the re-read can name a run to post instead of the newest.
    older = sorted({json.load(open(f))["extracted_run"] for f in glob.glob(os.path.join(parent, "cerritos", "records", "*.json"))
                    if json.load(open(f)).get("extracted_run")}, key=int)
    reposted.clear()
    C.COLLEGE_DIR, C.RECEIPTS = parent, os.path.join(parent, "receipts")
    try:
        code_old = C.reread("Cerritos College", "38000000003", post=repost, extracted_run=str(older[0]))
        rr_old = json.load(open(C.reread_receipt_path("Cerritos College", "38000000003")))
        bad = C.reread("Cerritos College", "38000000004", post=repost, extracted_run="latest")
    finally:
        C.COLLEGE_DIR, C.RECEIPTS = real
    check(len(older) > 1 and code_old == 0 and rr_old["extracted_run"] == str(older[0])
          and reposted and all(r["control_number"] != "00002" for b in reposted for r in b["p_rows"]),
          "a re-read naming an earlier run posts that run's records, not the newest's: %r" % older)
    check(bad == 2, "a re-read naming a run that is not a number refuses")
    # Sheet 82 card 1: a confirm the re-read carried over checked its row, so the rollback restores
    # that row too, sets it unchecked, and deletes the carried verdict rows this run wrote.
    cr = C.reread_receipt("Cabrillo College", "38700000000", "38639316727", [], [],
                          [{"replaced_keys": ["06326", "06327"], "carried_keys": ["06326"],
                            "before": [{"control_number": "06326"}, {"control_number": "06327"}]}])
    check(cr["carried"] == 1 and cr["carried_keys"] == ["06326"]
          and "(r.checked = false or r.control_number in ('06326'))" in cr["rollback"]
          and "checked = false, checked_by = null, checked_at = null" in cr["rollback"]
          and "delete from public.program_record_verdicts where college = 'Cabrillo College' and control_number in ('06326')"
              in cr["rollback"] and "re-read run 38700000000 %" in cr["rollback"],
          "a carried confirm's rollback restores its row unchecked and deletes the carried verdict: %s" % cr["rollback"])

    # force=incomplete names the filed records whose arithmetic is incomplete and that place a course.
    rec("00009", score={"coverage": {"pass": True, "placed": 5, "listed": 6}, "invented": {"pass": True},
                        "arithmetic": {"status": "incomplete"}, "pass": False})
    rec("00010", score={"coverage": {"pass": True, "placed": 0, "listed": 6}, "invented": {"pass": True},
                        "arithmetic": {"status": "incomplete"}, "pass": False})
    check(C.forced(tmp, "incomplete, 00001") == {"00009", "00001"} and C.forced(tmp, "") == set(),
          "force=incomplete takes the incomplete records that place a course (never one that read another "
          "program's page), plus any control number named")
finally:
    shutil.rmtree(parent, ignore_errors=True)

# The re-read function (chatbox/supabase_program_requirement_records_college_reread.sql) replaces
# a row only while it is unchecked and from an earlier run (S392: a person's reading no longer holds it), never touches
# checked or display, returns the before-values, and answers the service role alone (Rule 10).
RR = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "chatbox",
                       "supabase_program_requirement_records_college_reread.sql")).read()
RR_BODY = RR.split("function public.program_requirement_records_college_reread(", 1)[1].split("as $$", 1)[1].split("$$;", 1)[0]
check("auth.role(), '') <> 'service_role'" in RR_BODY and "from public, anon, authenticated" in RR
      and "to service_role" in RR,
      "the re-read function answers the service role alone, in its body and in its grants")
check("elsif cur.checked then" in RR_BODY
      and "cur.extracted_run >= new_run" in RR_BODY and "and checked = false;" in RR_BODY,
      "the re-read holds a checked row only (S392: a rerun is the fix a reviewer's Needs a fix or confirm "
      "waits on), keeps a row from the same or a newer run, and its UPDATE is guarded by checked = false")
inserts = re.findall(r"insert into\s+([\w.]+)", RR_BODY, re.I)
check(inserts == ["public.program_record_verdicts"] and "delete from" not in RR_BODY.lower()
      and "display =" not in RR_BODY and "checked_by =" not in RR_BODY and "checked =" not in RR_BODY.replace("checked = false", ""),
      "the re-read never deletes or writes checked, checked_by or display, and its one insert is a carried "
      "confirm in program_record_verdicts: %r" % inserts)
# Sheet 82 card 1 ("carry", Sam, 2026-10-14): the confirm carries over only when it was given on the
# record being replaced and the posted record keeps every block and every other program field.
carry = RR_BODY.split("Sheet 82 card 1", 1)[1].split("update public.program_requirement_records", 1)[0]
check("v.verdict = 'confirm'" in carry and "v.requirements_fp = public.program_record_fp(cur.record)" in carry
      and "program_record_carry_basis(r->'record') = public.program_record_carry_basis(cur.record)" in carry
      and "'confirm'" in carry and "v.by_email" in carry and "program_record_machine_pass(r->'checks')" in carry
      and "carried := carried ||" in carry and "'carried_keys', to_jsonb(carried)" in RR_BODY,
      "the carry needs the latest verdict to be a confirm of the replaced record and an equal basis, "
      "writes the confirm in the reviewer's name with the new record's checks, and reports the carried keys")
BASIS = RR.split("function public.program_record_carry_basis", 1)[1].split("$$;", 1)[0]
check(all("- '%s'" % k in BASIS for k in ("outcomes", "careers", "total_units", "degree_total", "ge_units",
                                          "ge_pattern", "open_elective_units", "degree_elective_units",
                                          "electives_fill_degree", "degree_total_minimum",
                                          "total_units_minimum", "ge_overlap", "electives_fill_words", "hours_total_printed"))
      and BASIS.count("- '") == 14 and "'blocks',  coalesce(rec->'blocks'" in BASIS and "md5" not in BASIS
      and "program_record_carry_basis(jsonb) from public, anon, authenticated" in RR,
      "the carry basis leaves out exactly the totals, the degree's figures, outcomes and careers, keeps every "
      "block, compares as jsonb (3 and 3.0 alike), and is closed to the API roles")
steps_fields = {st["field"] for c in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "kb",
                "program_requirements_reconcile.json")))["colleges"].values() for st in c["steps"]
                if st["kind"] not in ("course_units", "course_hours", "pool_lists", "pool_areas", "repeat", "unit_line", "fill_to", "or_units", "and_units",
                                      "recommended_counts")}
# course_units and course_hours fill a course's figure inside a block (S455, S484), and pool_lists (S487) and
# pool_areas (S495) join blocks, repeat (S497) marks a course or a list taken more than once, unit_line (S500) adds a block fill_to (S534) marks a block's fill and or_units (S535) gives an alternative its parent's units and and_units (S536) a joined lab 0: the basis keeps every block, so a confirm of the record before the change does
# not carry, and the curator sees the course list again. recommended_counts (S742) gives a list headed 'Recommended' its
# printed figure as units to choose: a block change too.
check(all("- '%s'" % f in BASIS for f in steps_fields),
      "every field a college's reconcile steps fill or clear is one a confirm carries across: %s" % sorted(steps_fields))
VF = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "chatbox",
                       "supabase_program_record_verdicts.sql")).read()
check("- 'outcomes' - 'careers',\n    'blocks',  coalesce(rec->'blocks', '[]'::jsonb))::text);" in VF,
      "program_record_fp is unchanged, so every stored verdict keeps matching its record (Sheet 82 card 1)")
check("'before', before" in RR_BODY, "the re-read returns each replaced row's before-values")

# ── the reconcile step on filed records (S392; Sam, 2026-10-14) ───────────────
# A capture read the pages again; each filed record with fresh text is reconciled by the
# college's steps and rescored, and one that changed carries the run so step=reread posts it.
rcd = tempfile.mkdtemp()
try:
    keep, outd = os.path.join(rcd, "keep"), os.path.join(rcd, "out")
    os.makedirs(os.path.join(keep, "records")); os.makedirs(os.path.join(outd, "sources"))
    filed = {"college": "Cabrillo College", "control_number": "06326", "award": "A.S. Degree", "extracted_run": 38442109713,
             "record": {"program": {"total_units": {"min": 30, "max": 30}, "measure": "units"},
                        "blocks": [{"name": "Major", "rule": "all", "courses": [{"code": "ASTRO 3", "units": 30}]}]},
             "score": {"arithmetic": {"status": "equal", "against": "program"}}}
    other = dict(filed, control_number="06999")
    for f in (filed, other):
        json.dump(f, open(os.path.join(keep, "records", f["control_number"] + ".json"), "w"))
    json.dump({"control_number": "06326", "award": "A.S. Degree", "closed_list": [{"code": "ASTRO 3", "units": 30}],
               "text": "at least 30 units in the major.\nProgram Requirements\nAstronomy - Associate in Science (A.S.)\n"
                       "Complete the following number of credits: 60\nCabrillo College General Education 24\n"
                       "General electives: any transferable or degree applicable course. 6"},
              open(os.path.join(outd, "sources", "06326.json"), "w"))
    C.reconcile_filed("Cabrillo College", outd, "38700000000", keep)
    got = json.load(open(os.path.join(outd, "records", "06326.json")))
    kept_r = json.load(open(os.path.join(outd, "records", "06999.json")))
    check(got["extracted_run"] == 38700000000 and got["read_run"] == 38442109713
          and [n["field"] for n in got["reconciled"]] == ["degree_total", "ge_units", "total_units", "open_elective_units"]
          and got["score"]["arithmetic"]["against"] == "degree" and got["score"]["arithmetic"]["status"] == "equal",
          "reconcile: a filed record with fresh text is reconciled, rescored (30 + 6 + GE 24 = 60) and stamped with the run")
    check(kept_r["extracted_run"] == 38442109713 and "reconciled" not in kept_r,
          "reconcile: a filed record with no fresh page is filed again as it was")
    # A record the steps leave alone but the scorer now reads differently carries the run too,
    # or step=reread keeps the loaded row's old checks (LA City and Pierce, S403: 0 replaced).
    json.dump({"control_number": "06999", "award": "A.S. Degree", "closed_list": [{"code": "ASTRO 3", "units": 30}],
               "text": "Astronomy\nASTRO 3 Stars 30"}, open(os.path.join(outd, "sources", "06999.json"), "w"))
    C.reconcile_filed("Cabrillo College", outd, "38700000001", keep)
    rs = json.load(open(os.path.join(outd, "records", "06999.json")))
    check("reconciled" not in rs and rs["score"] != other["score"] and rs["extracted_run"] == 38700000001
          and rs["read_run"] == 38442109713,
          "reconcile: a record rescored with no reconcile step is stamped with the run, so step=reread posts it")
    # A fresh page other than the one the record was extracted from says nothing about it (S403).
    json.dump(dict(other, source_url="https://x.edu/c.pdf#page=4"),
              open(os.path.join(keep, "records", "06999.json"), "w"))
    json.dump({"control_number": "06999", "award": "A.S. Degree", "closed_list": [{"code": "ASTRO 3", "units": 30}],
               "source": {"url": "https://x.edu/c.pdf#page=9"}, "text": "Astronomy\nASTRO 3 Stars 30"},
              open(os.path.join(outd, "sources", "06999.json"), "w"))
    C.reconcile_filed("Cabrillo College", outd, "38700000002", keep)
    mv = json.load(open(os.path.join(outd, "records", "06999.json")))
    check(mv["score"] == other["score"] and mv["extracted_run"] == 38442109713,
          "reconcile: a record whose fresh page moved is filed again as it was, never rescored on the other page")
finally:
    shutil.rmtree(rcd, ignore_errors=True)

# ── the link search never takes a course listing for a program (S380) ───────
# Coastline run 38406172949: the link search accepted
# course-descriptions/credit-courses/re/ for Real Estate at coverage 1.0 (a course
# listing names every course in its subject) and three listings for five programs.
CL = "https://catalog.cccd.edu/coastline/"
check(not C.link_page_ok(CL + "course-descriptions/credit-courses/re/index.html", "/coastline/")
      and not C.link_page_ok(CL + "course-descriptions/credit-courses/emgt/", "/coastline/")
      and not C.link_page_ok("https://catalog.cccd.edu/golden-west/pathways/business/", "/coastline/")
      and not C.link_page_ok("", "/coastline/"),
      "a course listing, another college's path on a district host, or no address is never a program's page")
check(C.link_page_ok(CL + "pathways/behavior-culture-society/aging-studies/aging-studies-aa/", "/coastline/")
      and C.link_page_ok("https://catalog.mtsac.edu/programs/accounting/", None),
      "a program page in the college's own scope, or on a host with no scope, stands")

# ── a CourseLeaf program page listed as <dir>/index.html is read (S380) ──────
# Coastline's catalog lists each program page as .../business-as/index.html; the
# old filter dropped every address ending in /index.html, and 109 of 159 programs
# found no page (run 38406172949). Read in its directory form, once.
CLP = CL + "pathways/business-operations-management/business/"
cands = C.program_candidates([CLP + "business-as/index.html", CLP + "business-as/",
                              CLP + "marketing-certificate-achievement/index.html",
                              CL + "index.html", CL + "course-descriptions/credit-courses/bus/index.html",
                              "https://catalog.cccd.edu/golden-west/pathways/business/business-as/index.html"],
                             CL, "/coastline/")
check(cands == [CLP + "business-as/", CLP + "marketing-certificate-achievement/"],
      "an index.html program page is read as its directory, once; the catalog front page, a course listing and "
      "another college's path are not")
check(C.dir_form(CLP + "business-as/index.html#req") == CLP + "business-as/" and C.dir_form("") == "",
      "the directory form drops index.html and any fragment")
check(C.link_page_ok(CLP + "business-as/index.html", "/coastline/"),
      "the link search may take an index.html program page too")

# ── a subject page's own program pages are read (S381) ──────────────────────
# Coastline run 38412902035 (after the index.html fix) still found 24 of 159: its
# sitemap lists the subject pages and few of the program pages each one links, so
# Information Technology A.S. turned up only through the capped link search.
SUBJ = CLP   # pathways/business-operations-management/business/
links = [{"href": SUBJ + "business-as/index.html"}, {"href": SUBJ + "marketing-applied-as/"},
         {"href": SUBJ + "business-as/#requirementstext"},
         {"href": CL + "pathways/business-operations-management/accounting/"},     # a sibling, not beneath
         {"href": CL + "pathways/computer-cyber-sciences/"},                         # the menu
         {"href": CL + "course-descriptions/credit-courses/bus/index.html"},
         {"href": "https://catalog.cccd.edu/golden-west/pathways/business/business-as/"},
         {"href": SUBJ}]
check(C.child_pages(SUBJ, links, CL, "/coastline/") == [SUBJ + "business-as/", SUBJ + "marketing-applied-as/"],
      "a page's children are the program pages beneath its own address, once each, in directory form")
check(C.child_pages(SUBJ + "index.html", links, CL, "/coastline/") == [SUBJ + "business-as/", SUBJ + "marketing-applied-as/"]
      and C.child_pages(SUBJ + "page.html", links, CL, "/coastline/") == [],
      "an index.html page reads as its directory; a page that is a file has no children")

# Coastline spells some awards out in the address (the page read 38411214415's links).
check([C.slug_award(SUBJ + slug + "/") for slug in
       ("marketing-associate-science-degree", "business-administration-2.0-associate-science-degree-transfer",
        "economics-associate-arts-degree-transfer", "english-associate-arts-degree",
        "project-management-essentials-certificate-specialization", "marketing-certificate-achievement")]
      == ["as", "adt", "adt", "aa", "other", "coa"],
      "an address that spells its award out names it, the transfer form before the plain one")
adt_page = {"url": SUBJ + "business-administration-2.0-associate-science-degree-transfer/",
            "h1": "", "title": "Business Administration 2.0, Associate in Science Degree for Transfer < Coastline College"}
check(C.label_score(adt_page, {"award": "A.S. Degree", "title": "Business"})[0] == 0
      and C.label_score(adt_page, {"award": "A.S.- T Degree", "title": "Business Administration 2.0"})[0] == 1,
      "an A.S. does not read an A.S.-T page as its own because both say 'Associate in Science'")

# Every Coastline page's h1 is the catalog's banner, so the heading rule read
# "ACADEMIC CATALOGS" and turned every hidden-text page away.
ban = [{"url": SUBJ + "p%d/" % i, "h1": "ACADEMIC CATALOGS", "title": "P%d < Coastline College" % i} for i in range(12)]
aging = {"url": CL + "pathways/behavior-culture-society/aging-studies/aging-studies-aa/", "h1": "ACADEMIC CATALOGS",
         "title": "Aging Studies, Associate of Arts Degree < Coastline College"}
check(not C.heading_names_program(aging, {"title": "Aging Studies"}),
      "the banner as a heading names no program (the failure)")
check(C.drop_banner_h1(ban + [aging]) == "ACADEMIC CATALOGS" and aging["h1"] == ""
      and C.heading_names_program(aging, {"title": "Aging Studies"})
      and not C.heading_names_program(aging, {"title": "Gerontology Nursing"}),
      "an h1 on every page is the banner: the heading is read from the title, before its ' < ' site name")
few = [{"h1": "ACADEMIC CATALOGS"} for _ in range(4)] + [{"h1": "Art, A.A."}]
own_heads = [{"h1": "X%d, A.A." % i} for i in range(20)]
check(C.drop_banner_h1(few) is None and few[0]["h1"] == "ACADEMIC CATALOGS" and C.drop_banner_h1(own_heads) is None,
      "an h1 on a handful of pages, or a heading of each page's own, stays")

# ── eLumen: the program index is the catalog's side menu (S380) ─────────────
# Read 38392014238: Bakersfield's start page links each program at
# /catalog/2026-2027-Catalog/program/<slug>, beside its services, policies and
# course pages; /programs is no view. A link to another year's catalog, another
# host, or a course must never be read as a program page.
EL_START = "https://bakersfield.elumenapp.com/catalog/2026-2027-Catalog/about-bc"
EL_BASE = "https://bakersfield.elumenapp.com/catalog/2026-2027-Catalog/"
EL_LINKS = [
    {"text": "Programs of Study", "href": EL_BASE + "programs-of-study"},
    {"text": "Disabled Student Programs & Services (DSPS)", "href": EL_BASE + "dsps"},
    {"text": "Advanced Placement (AP) Program", "href": EL_BASE + "advanced-placement-ap-program"},
    {"text": "Agricultural Education Associate of Science",
     "href": EL_BASE + "program/agricultural-education-associate-of-science-fall-2026"},
    {"text": "Agriculture Business Certificate of Achievement",
     "href": EL_BASE + "program/agriculture-business-certificate-of-achievement-summer-2023#top"},
    {"text": "Agricultural Education Associate of Science",
     "href": EL_BASE + "program/agricultural-education-associate-of-science-fall-2026/"},
    {"text": "ASL B3", "href": EL_BASE + "course/aslb3"},
    {"text": "Old catalog", "href": "https://bakersfield.elumenapp.com/catalog/2025-2026-Catalog/program/old-aa-fall-2025"},
    {"text": "Elsewhere", "href": "https://pvc.elumenapp.com/catalog/2026-2027-Catalog/program/acc-aa"},
]
check(C.el_catalog(EL_START) == "2026-2027-Catalog" and C.el_catalog("https://x.edu/catalog.html") is None,
      "an eLumen start page names its catalog in the path after /catalog/")
check(C.el_program_urls(EL_LINKS, EL_START) == [
          EL_BASE + "program/agricultural-education-associate-of-science-fall-2026",
          EL_BASE + "program/agriculture-business-certificate-of-achievement-summer-2023"],
      "the menu's program pages, each once, in order: never a course, a service page, another year or another host")
check(C.el_hubs(EL_LINKS, EL_START) == [EL_BASE + "programs-of-study"],
      "an eLumen catalog's program index is its Programs of Study page, not DSPS or a program page")
check(C.el_program_urls([], EL_START) == [] and C.el_program_urls(EL_LINKS, "https://bakersfield.elumenapp.com/") == [],
      "no menu, or a start page that names no catalog, gives no program page")

# ── eLumen: the fast read from the catalog's own publish calls (S380) ───────
# Read 38413232841: the full publish call carries styles, the side menu (program
# links written relative to /catalog/) and the page; the menu loads a page through
# publish/content. A program's requirements print as rule-name / rule-credits.
check(C.el_publish_url(EL_START, C.el_start_parts(EL_START)) ==
      "https://api-prod.elumenapp.com/catalog/sites/publish/2026-2027-Catalog,about-bc"
      "?tenant=bakersfield.elumenapp.com&api=https://api-prod.elumenapp.com:443"
      and C.el_publish_url(EL_START, ["program", "ag-ed-as-fall-2026"], content=True) ==
      "https://api-prod.elumenapp.com/catalog/sites/publish/content/2026-2027-Catalog,program,ag-ed-as-fall-2026"
      "?tenant=bakersfield.elumenapp.com",
      "the publish calls are the ones the catalog's own scripts make, full for the menu, content for a page")
SHELL = ('<style scoped>.a{color:red}</style><nav>'
         '<a class="navitem" href="2026-2027-Catalog/program/ag-ed-as-fall-2026">Ag Ed AS</a>'
         '<a class="navitem" href="2026-2027-Catalog/course/agrib5">AGRI B5</a>'
         '<a href="2026-2027-Catalog/program/ag-ed-as-fall-2026">again</a>'
         '<a href="2025-2026-Catalog/program/old-as">old year</a>'
         '<a href="2026-2027-Catalog/program/culinary-coa-fall-2026">Culinary</a></nav>')
check(C.el_program_slugs(C.el_html(json.dumps({"html": SHELL})), "2026-2027-Catalog") ==
      ["ag-ed-as-fall-2026", "culinary-coa-fall-2026"]
      and C.el_program_slugs(SHELL, "2026-2027-Catalog") == ["ag-ed-as-fall-2026", "culinary-coa-fall-2026"]
      and C.el_html("not json <p>x</p>") == "not json <p>x</p>" and C.el_html(None) == "",
      "the menu's program slugs come once each, in this catalog only, from JSON or plain HTML")
CONTENT = ('<style>.x{}</style><script>var a=1;</script><h2>Agricultural Education Associate of Science</h2>'
           '<h4 class="accordionheader-x-text">Program Requirements</h4><h4>Agriculture Education AS (Total 30)</h4>'
           '<p>Complete all of the following</p><div class="new-rule"><span class="rule-name"><a href="x">AGRIB5 - '
           'Leadership in Agriculture</a></span><span class="rule-credits"> 3</span></div>'
           '<div class="new-rule"><span class="rule-name"><a href="y">ANSCB1 - Introduction to Animal Science</a>'
           '</span><span class="rule-credits"> 3</span></div>')
EPG = C.el_page(EL_START, "ag-ed-as-fall-2026", CONTENT)
check(EPG["url"] == EL_BASE + "program/ag-ed-as-fall-2026"
      and EPG["title"] == "Agricultural Education Associate of Science"
      and "var a" not in EPG["body"] and ".x{}" not in EPG["body"]
      and "Complete all of the following" in EPG["body"]
      and P.coverage(P.find_codes(EPG["body"], [{"code": "AGRI B5"}, {"code": "ANSC B1"}]),
                     [{"code": "AGRI B5"}, {"code": "ANSC B1"}]) == 1.0
      and C.el_page(EL_START, "x", "<style>a{}</style>") is None,
      "a content call reads as its program's page: its heading, its requirements without styles or scripts, "
      "and the spaceless codes Bakersfield prints (AGRIB5) count as the state's AGRI B5")

# ── eLumen: the outcomes a program page prints, wherever it prints them (S880) ─────────────────────────────────
# 347 records at De Anza, Antelope Valley and Contra Costa held no outcomes (live, 2026-12-27) though each page prints
# them: the text the model reads keeps 2,500 characters before the first listed course and 1,500 after the last, and
# De Anza prints the list above its requirements, the other two below. The markup is each college's own, as the
# catalog's content call answered on 2026-12-27 (De Anza 12821, Antelope Valley 30661, Contra Costa 36157), cut to
# the block and a requirement on each side.
EL_REQ = ('<div class="new-rule"><span class="rule-name"><a href="x">AGRIB5 - Leadership in Agriculture</a></span>'
          '<span class="rule-credits"> 3</span></div>')
EL_FILL = "<p>" + "The department advises each student to plan the program with a counselor. " * 60 + "</p>"
EL_DEANZA = ('<h2>Facility Management</h2><!-- Program Outcomes -->\n<div class="row"><h3 class="mt-0">Program Learning '
             'Outcomes</h3>\n<p>Upon completion, students will be able to</p>\n<ul>\n<!-- Program PSLO Class -->\n'
             '<li>Assess the roles and responsibilities of Facility Managers</li>\n<li>Analyze and understand the basics of '
             'building management</li>\n</ul></div>\n<!-- End Program Outcomes -->\n<!-- Program Requirements -->\n'
             '<ul><li>No outcome: a line of the requirements</li></ul>' + EL_FILL + EL_REQ +
             '<div class="d-none">||PSLO: <!-- Program PSLO Class --> Assess the roles**Analyze**</div>')
EL_AVC = ('<h2>Mathematics 2.0 AS-T</h2>' + EL_REQ + EL_FILL + '<h4 class="accordionheader-x-text" id="t">Program Outcomes'
          '</h4>\n<div>\n<!-- Program PSLO Class -->\n<h3 class="u-text-bold PSLO-font-size">Mathematics 2.0 AS-T</h3>\n<table>'
          '<tbody>\n<tr>\n<th scope="row">\n<h3 class="PSLOtable-font-size">1. Solve mathematical problems, including '
          'computational, real world, and proof, independently.</h3>\n</th>\n</tr>\n<tr>\n<th scope="row">\n<h3 '
          'class="PSLOtable-font-size">2. Effectively communicate solutions to mathematical problems.</h3>\n</th>\n</tr>'
          '\n</tbody></table>\n<!-- additional PSLO Classes-->\n<!-- Third Party Standards -->\n</div>'
          '<div class="l-buttons u-margin-top8x"><ul><li>Program Mapper</li></ul></div>')
EL_CCC = ('<h2>EMED: Paramedic Studies</h2>' + EL_REQ + EL_FILL + '<h4 class="accordionheader-x-text">Program Outcomes</h4>'
          '<div>\n<!-- Program PSLO Class -->\n<h5 class="u-text-bold">EMED: Paramedic Studies - Certificate</h5>\n<ul>\n<li>\n'
          'Demonstrate competency in the paramedic medical cognitive domain sufficient to successfully\ncomplete the '
          'National Registry written exam.\n</li>\n<li>\nDemonstrate professional behavior.\n</li>\n</ul>\n'
          '<!-- additional PSLO Classes-->\n<!-- Third Party Standards --></div>')
EL_OUTS = {"De Anza": (EL_DEANZA, "Program Learning Outcomes",
                       ["Assess the roles and responsibilities of Facility Managers",
                        "Analyze and understand the basics of building management"]),
           "Antelope Valley": (EL_AVC, "Program Outcomes",
                               ["Solve mathematical problems, including computational, real world, and proof, "
                                "independently.", "Effectively communicate solutions to mathematical problems."]),
           "Contra Costa": (EL_CCC, "Program Outcomes",
                            ["Demonstrate competency in the paramedic medical cognitive domain sufficient to "
                             "successfully complete the National Registry written exam.",
                             "Demonstrate professional behavior."])}


def text_with_and_without_the_block(pg, listed):
    """The text the model would read from a page, with the outcomes block the reader hands over and without it."""
    prog = {"control_number": "1", "shape": "degree", "title": "T", "award": "A.S.", "status": "Active",
            "closed_list": [{"code": c} for c in listed], "load_id": 1}
    best = {"url": pg["url"], "got": pg["got"], "field": "innerText", "text": pg["body"],
            "found": P.find_codes(pg["body"], prog["closed_list"]), "coverage": 1.0}
    bare = {k: v for k, v in pg["got"].items() if k != "outcomeTabs"}
    return [" ".join(C.source_record("A College", prog, {"catalog_platform": "x"}, dict(best, got=got), "test")[
        "text"].split()) for got in (pg["got"], bare)]


def el_outcomes_checks():
    for who, (markup, heading, want) in EL_OUTS.items():
        printed = C.el_outcomes(markup) or {}
        check(printed.get("heading") == heading and printed.get("outcomes") == want
              and printed["lines"][0] == heading and not any("No outcome" in t or "Mapper" in t for t in printed["lines"]),
              "%s: the page's own outcomes block reads as its heading and one line an item, and nothing beside it" % who)
        kept, bare = text_with_and_without_the_block(C.el_page(EL_START, "x-fall-2026", markup), ["AGRI B5"])
        check(all(t in kept for t in want) and not any(t in bare for t in want),
              "%s: the text the model reads holds every outcome; without the block handed over it holds none" % who)


el_outcomes_checks()
check(C.el_outcomes(CONTENT) is None and "outcomeTabs" not in EPG["got"] and C.el_outcomes(None) is None
      and C.el_outcomes(EL_AVC.replace("<!-- Program PSLO Class -->", "")) is None,
      "a page without the template's outcomes comment hands over no outcomes block")
check(C.el_page(EL_START, "x", EL_AVC)["codes"] == C.el_page(EL_START, "x", EL_AVC.replace(
    "<!-- Program PSLO Class -->", ""))["codes"],
      "the block moves no course code, so a filed record's page stays unchanged and nothing is read again for it")

# ── curriQunet: the outcomes an entry prints at the end of its summary (S880) ─────────────────────────────────
# 478 records at six colleges held none (live, 2026-12-27) though each entry prints them. The markup is the catalogs'
# own (page read 52158277791): Reedley's one page, a style sheet printed as text between the outcomes and the course
# list; Merritt's Summary tab, its list the last thing before the end; Irvine Valley's heading at the end of a line.
CQ_STYLE = "<style>\r\n\t\t/* --- Header --- */ .summary-header { margin-left: 0px !important; }\r\n" * 60 + "</style>"
CQ_COURSES = ('<div class="row block-entry course-entry" data-row-id="1"><span class="course-entry-subject">ENGL</span> '
              '<span class="course-entry-course-number">C1002</span></div>')
CQ_LIST = ('<div class="program-outcomes-summary-wrapper1"><div class="program-outcomes-summary-header1"><b '
           'class="program-outcomes-summary-header-wrapper1">%s</b><span class="program-outcomes-summary-header-'
           'placeholder1"></span></div><div class="program-outcomes-list-wrapper1"><ol class="program-outcomes-list1">'
           '%s</ol></div></div>')
CQ_REEDLEY = {"page": {"id": 3293, "text": "Literature, Certificate of Achievement"}, "body": [
    {"text": '<div class="program-summary-wrapper1"><p>Students complete twelve units of literature courses.</p>\n<ol>'
             '<li>No outcome: a step to the certificate</li></ol>' +
             CQ_LIST % ("Program Learning Outcome(s):", '<li class="program-outcomes-list-item1">Demonstrate an '
                        'understanding of a broad range of literary works\nby analyzing major themes.</li><li>Write:<ul>'
                        '<li>an essay</li><li>a review</li></ul></li>') + "</div>"},
    {"text": CQ_STYLE + CQ_COURSES}]}
CQ_MERRITT_TAB = {"page": {"id": 48949, "text": "Summary"}, "body": [
    {"text": '<div class = "program-desc-wrapper"><h5>Program Description</h5><p>This degree requires:</p><ol><li>No '
             'outcome: 60 units</li></ol></div>' + EL_FILL + '<div class = "program-plo-wrapper">\r\n\t<div class = '
             '"program-outcome-header"><h5>Learning Outcome(s)</h5></div>\t<div class = "program-outcome"><ol><li>Recall, '
             'list, and define common terms</li><li>Compare and contrast the various historical efforts</li></ol></div>'
             '</div>'}]}
CQ_MERRITT = {"page": {"id": 48775, "text": "Corrections - A.A. Degree - ADJUS"}, "body": [{"presentationtype": "tablist"}]}
CQ_MERRITT_REQ = {"page": {"id": 49036, "text": "Requirements"}, "body": [{"text": CQ_COURSES}]}
CQ_IRVINE = {"page": {"id": 51496, "text": "Administrative Assistant"}, "body": [
    {"text": CQ_COURSES + EL_FILL + "Potential careers include Secretary." + CQ_LIST % (
        "Learning Outcome(s):", "<li>Students will apply computing techniques&nbsp;to solve problems.\n</li>")}]}
CQ_OUTS = {
    "Reedley": ([CQ_REEDLEY], "Program Learning Outcome(s)",
                ["Demonstrate an understanding of a broad range of literary works by analyzing major themes.",
                 "Write: an essay a review"]),
    "Merritt": ([CQ_MERRITT, CQ_MERRITT_REQ, CQ_MERRITT_TAB], "Learning Outcome(s)",
                ["Recall, list, and define common terms", "Compare and contrast the various historical efforts"]),
    "Irvine Valley": ([CQ_IRVINE], "Learning Outcome(s)", ["Students will apply computing techniques to solve problems."])}


def cq_outcomes_checks():
    for who, (nodes, heading, want) in CQ_OUTS.items():
        printed = [o for o in map(C.cq_outcomes, nodes) if o]
        check(len(printed) == 1 and printed[0]["heading"] == heading and printed[0]["outcomes"] == want
              and printed[0]["lines"] == [heading] + want,
              "%s: the entry's outcomes read as their heading and one line an item, and no other list of the page" % who)
        pg = C.cq_page({"id": 1, "text": "X", "aliaspath": "1/2/3"}, nodes[0], "https://x/iq/", nodes[1:])
        kept, bare = text_with_and_without_the_block(pg, ["ENGL C1002"])
        check(all(t in kept for t in want) and not any(t in bare for t in want),
              "%s: the text the model reads holds every outcome; without the block handed over it holds none" % who)


cq_outcomes_checks()
check(C.cq_outcomes({"body": [{"text": "<h5>Learning Outcome(s)</h5><p>Outcomes are on the department page.</p><h5>Costs"
                                       "</h5><ol><li>No outcome: books</li></ol>"}]}) is None
      and C.cq_outcomes({"body": [{"text": None}, {"navlist": []}]}) is None and C.cq_outcomes(None) is None
      and "outcomeTabs" not in PGQ["got"],
      "a heading with no list right after it, and a page with no heading, hand over no outcomes block")
# Rio Hondo sets the first letter of some outcomes in a tag of its own (page read 52159988192); a break is still a space.
CQ_SPLIT = CQ_LIST % ("Program Learning Outcome(s):", "<li><span>S</span>tudents will <strong>think</strong> critically."
                                                      "</li><li>Compare<br/>two works</li>")
check((C.cq_outcomes({"body": [{"text": CQ_SPLIT}]}) or {}).get("outcomes")
      == ["Students will think critically.", "Compare two works"],
      "an inline tag inside a word adds no space, and a line break does")

# ── eLumen: a menu of departments, each listing its programs (Cabrillo, S381) ──
# Capture 38432112848 read no program: Cabrillo's menu links departments
# (href="2026-2027/department/accounting", read 38433649784), and each department's
# content call links its programs at 2026-2027/program/<slug> (read 38437381277).
CAB = "https://cabrillo.elumenapp.com/catalog/2026-2027/welcome"
CAB_MENU = ('<a class="navitem small " href="2026-2027/department/accounting" onclick="x">Accounting</a>'
            '<a href="2026-2027/department/art">Art</a><a href="2026-2027/department/accounting">again</a>'
            '<a href="2025-2026/department/old">last year</a>')
CAB_DEPT = {"accounting": '<h2>Accounting</h2><a href="2026-2027/program/accounting-as-fall-2025">A.S.</a>'
                          '<a href="2026-2027/program/bookkeeping-coa-fall-2025">Bookkeeping</a>',
            "art": '<a href="/catalog/2026-2027/program/art-history-aat-fall-2024">AA-T</a>'
                   '<a href="2026-2027/program/accounting-as-fall-2025">shared</a>'}
check(C.el_department_slugs(CAB_MENU, "2026-2027") == ["accounting", "art"],
      "a menu's department links are read once each, in this catalog only")
asked = []


def cab_fetch(reader, url, errors):
    asked.append(url)
    if "publish/content/2026-2027,department," in url:
        return json.dumps({"html": CAB_DEPT[url.split("department,")[1].split("?")[0]]})
    if "publish/content/2026-2027,program," in url:
        slug = url.split("program,")[1].split("?")[0]
        return json.dumps({"html": "<h1>%s</h1><p>Program Requirements ACCT 1A ACCT 1B</p>" % slug})
    return json.dumps({"html": CAB_MENU})


real_fetch, C.el_fetch = C.el_fetch, cab_fetch
try:
    rep = {}
    got_pages = C.el_pages_fast(None, CAB, rep)
finally:
    C.el_fetch = real_fetch
check([g["url"].rsplit("/", 1)[1] for g in got_pages] == ["accounting-as-fall-2025", "bookkeeping-coa-fall-2025", "art-history-aat-fall-2024"]
      and rep["elumen"]["menu_programs"] == 0 and rep["elumen"]["menu_departments"] == 2 and rep["elumen"]["department_programs"] == 3,
      "with no program in the menu, each department's content call lists the programs, each read once: %s %s"
      % ([g["url"] for g in got_pages], rep.get("elumen")))
check(sum(1 for u in asked if ",department," in u) == 2 and sum(1 for u in asked if ",program," in u) == 3,
      "one call a department and one a program, nothing more")

# ── a program left without a page says why (S381) ──────────────────────────
# Coastline re-read 38429656959: Information Technology A.S.'s own page was read from the
# sitemap, refused, and taken by the link search at coverage 1.0; nothing said which gate.
it = {"control_number": "20378", "title": "Information Technology", "award": "A.S. Degree",
      "closed_list": [{"code": "CST C%d" % n} for n in range(101, 107)]}
own_thin = page(CL + "pathways/x/information-technology/information-technology-as/",
                "Information Technology, Associate of Science Degree", "Information Technology A.S. CST C101")
nm = C.near_miss(it, [own_thin, page(CL + "pathways/x/art/", "Art", "ART C100")])
check(nm and nm["url"].endswith("information-technology-as/") and nm["why"].startswith("coarse net") and nm["net"] == 1
      and nm["listed"] == 6 and nm["label"] == {"award": 1, "title": 1.0},
      "a program's own page that names too few of its courses is named, with the gate that refused it: %s" % nm)
# The address names the program (so the label does); the heading names another program.
other = hidden_page(CL + "pathways/x/information-technology/photography-aa/", "Photography, Associate of Arts", "Photography A.A.")
other["content"] = other["got"]["content"] = " ".join("CST C%d" % n for n in range(101, 107))
other["codes"] = C.page_codes(other["content"])
nm2 = C.near_miss(it, [other])
check(nm2 and nm2["why"].startswith("hidden text only"), "a page read from hidden text alone, its heading naming another program: %s" % nm2)
check(C.near_miss(it, [page(CL + "pathways/x/art/", "Art", "ART C100")]) == {"why": "no page read names the program"},
      "with no page naming the program, it says so")
check(C.near_miss(dict(it, closed_list=[]), [own_thin]) is None, "a program with no listed course has no near miss")

# ── the coarse net reads a hidden Requirements tab (S382) ───────────────────
# Capture-only run 38438077425: 98 of Coastline's 106 not-found programs were refused by
# the coarse net. Page read 38443044852: Building Codes Inspector A.S. shows its Overview
# alone (1,080 characters); its courses sit in a hidden Requirements tab, and textContent
# runs each code into the cell before it, so no code token has a word boundary.
bci = {"control_number": "20372", "title": "Building Codes Inspector", "award": "A.S. Degree",
       "closed_list": [{"code": "BCI C%d" % n} for n in (100, 101, 102, 103, 104, 105, 106, 107, 108, 111)]}
bci_req = "Requirements\nCourse\tTitle\tUnits\n" + "\n".join(
    "BCI C%d\tCode Course %d\t3" % (n, n) for n in (100, 101, 102, 103, 104, 105, 106, 107, 108, 111))
bci_glued = ("Building Codes Inspector, Associate of Science DegreeOVERVIEWREQUIREMENTSCoastline's Building Codes "
             "Inspector program (BCI) is a comprehensive building codes program.CourseTitleUnits"
             + "".join("BCI C%dCode Course %d3" % (n, n) for n in (100, 101, 102, 103, 104, 105, 106, 107, 108, 111)))
bci_got = {"title": "Building Codes Inspector, Associate of Science Degree < Coastline College",
           "h1": "Building Codes Inspector, Associate of Science Degree",
           "body": "Building Codes Inspector, Associate of Science Degree\nOVERVIEW\nREQUIREMENTS\n"
                   "Coastline's Building Codes Inspector program (BCI) is a comprehensive building codes program.",
           "content": bci_glued,
           "tabPanels": [{"label": "REQUIREMENTS", "id": "requirementstextcontainer", "text": bci_req}]}
bci_page = {"url": CL + "pathways/law-safety/building-codes-inspector/building-codes-inspector-as/",
            "title": bci_got["title"], "h1": bci_got["h1"], "body": bci_got["body"], "content": bci_got["content"],
            "got": bci_got}
check(not ({"BCIC100", "BCIC101"} & C.page_codes(bci_got["body"] + "\n" + bci_got["content"])),
      "textContent runs each code into the cell before it, so the old net read none of them")
check(C.page_net(bci_got) >= {P.norm_code(c["code"]) for c in bci["closed_list"]},
      "the net reads the hidden Requirements tab cell by cell and names all ten listed courses")
bci_page["codes"] = C.page_net(bci_got)
bc = C.choose_page(bci, [bci_page])
check(bc is not None and bc["field"] == "innerText+tabs" and bc["coverage"] == 1.0,
      "the program's own page is accepted from its visible text and its tab: %s" % ((bc["field"], bc["coverage"]) if bc else None,))
check(C.near_miss(bci, [dict(bci_page, codes=C.page_codes(bci_got["body"] + "\n" + bci_got["content"]))])["why"]
      .startswith("coarse net"), "with the old net the same page is refused at the coarse net (the run's near miss)")
cap_src = open(os.path.join(ROOT, "kb", "_program_requirements_college.py")).read()
check('"codes": page_net(got)' in cap_src, "the capture loop builds each page's net with page_net()")
nm3 = C.near_miss(bci, [dict(bci_page, codes=set(), got=dict(bci_got, error="Execution context was destroyed"))])
check(nm3["error"] == "Execution context was destroyed" and nm3["chars"]["content"] == len(bci_glued)
      and nm3["chars"]["tabs"] > 0 and nm3["tab_panels"] == [["REQUIREMENTS", len(bci_req)]],
      "a near miss files what the capture held for the page: its script error, its text sizes, its tab panels")

# ── eLumen: a menu of program and award hubs (Modesto, Palo Verde, S383) ──
# Reads 38445240921 and 38446053107 (S382): Modesto's menu links no program or department,
# only Programs A-Z (2026-2027/programs) and Programs by Type (bytype); Palo Verde's links
# award categories (2025-2026/adt, associate-of-arts-degrees, certificate-of-achievements,
# non-credit-certificates). Each hub links its programs at <catalog>/program/<slug>.
MJC = "https://mjc.elumenapp.com/catalog/2026-2027/mjc-ge"
MJC_MENU = ('<a href="2026-2027/mjc-ge">General Education</a><a href="2026-2027/programs">Programs A-Z</a>'
            '<a href="2026-2027/bytype">Programs by Type</a><a href="2026-2027/academic-calendar">Calendar</a>'
            '<a href="2026-2027/programs">again</a><a href="2025-2026/programs">last year</a>')
MJC_HUB = {"programs": '<a href="2026-2027/program/agriculture-as-fall-2026">Agriculture</a>'
                       '<a href="2026-2027/program/welding-coa-fall-2026">Welding</a>',
           "bytype": '<a href="/catalog/2026-2027/program/welding-coa-fall-2026">Welding</a>'
                     '<a href="2026-2027/program/nursing-adn-fall-2026">Nursing</a>'}
check(C.el_hub_slugs(MJC_MENU, "2026-2027") == ["programs", "bytype"],
      "a menu's hub links are read once each, in this catalog only, never an ordinary page")
check(C.el_hub_slugs('<a href="2025-2026/adt">ADT</a><a href="2025-2026/associate-of-arts-degrees">AA</a>'
                     '<a href="2025-2026/certificate-of-achievements">CA</a><a href="2025-2026/non-credit-certificates">NC</a>'
                     '<a href="2025-2026/presidents-welcome">Welcome</a>', "2025-2026")
      == ["adt", "associate-of-arts-degrees", "certificate-of-achievements", "non-credit-certificates"],
      "Palo Verde's award categories read as hubs; its welcome page does not")
check(C.el_hub_slugs(CAB_MENU, "2026-2027") == [] and C.el_hub_slugs(MJC_HUB["programs"], "2026-2027") == [],
      "a department link or a program link is never taken for a hub")
asked = []


def mjc_fetch(reader, url, errors):
    asked.append(url)
    for h in MJC_HUB:
        if "publish/content/2026-2027,%s?" % h in url:
            return json.dumps({"html": MJC_HUB[h]})
    if "publish/content/2026-2027,program," in url:
        slug = url.split("program,")[1].split("?")[0]
        return json.dumps({"html": "<h1>%s</h1><p>Program Requirements AG 101 WELD 1</p>" % slug})
    return json.dumps({"html": MJC_MENU})


real_fetch, C.el_fetch = C.el_fetch, mjc_fetch
try:
    rep = {}
    got_pages = C.el_pages_fast(None, MJC, rep)
finally:
    C.el_fetch = real_fetch
check([g["url"].rsplit("/", 1)[1] for g in got_pages] == ["agriculture-as-fall-2026", "welding-coa-fall-2026", "nursing-adn-fall-2026"]
      and rep["elumen"]["menu_programs"] == 0 and rep["elumen"]["menu_departments"] == 0
      and rep["elumen"]["menu_hubs"] == ["programs", "bytype"] and rep["elumen"]["hub_programs"] == 3,
      "with no program or department in the menu, each hub's content call lists the programs, each read once: %s %s"
      % ([g["url"] for g in got_pages], rep.get("elumen")))
check(sum(1 for u in asked if ",programs?" in u or ",bytype?" in u) == 2 and sum(1 for u in asked if ",program," in u) == 3,
      "one call a hub and one a program, nothing more")

# Lake Tahoe (S401): the menu links 16 transfer degrees AND its departments; the read
# stopped at the menu's programs (16 of 83, run 38978047103). Every source adds now.
LT = "https://ltcc.elumenapp.com/catalog/2026-2027/about-this-catalog"
LT_MENU = ('<a href="2026-2027/program/sociology-aa-t-fall-2025">Sociology AA-T</a>'
           '<a href="2026-2027/department/program-art">Art</a><a href="2026-2027/department/program-business">Business</a>'
           '<a href="2026-2027/financial-aid">Financial Aid</a>')
LT_DEPT = {"program-art": '<a href="2026-2027/program/studio-arts-aa-t-fall-2025">AA-T</a>'
                          '<a href="2026-2027/program/art-aa-fall-2025">Art AA</a>',
           "program-business": '<a href="2026-2027/program/accounting-coa-fall-2025">Accounting</a>'}
asked = []


def lt_fetch(reader, url, errors):
    asked.append(url)
    if ",department," in url:
        return json.dumps({"html": LT_DEPT[url.split("department,")[1].split("?")[0]]})
    if ",program," in url:
        return json.dumps({"html": "<h1>x</h1><p>Program Requirements SOC 101</p>"})
    return json.dumps({"html": LT_MENU})


real_fetch, C.el_fetch = C.el_fetch, lt_fetch
try:
    rep = {"with_closed_list": 5}
    got_pages = C.el_pages_fast(None, LT, rep)
finally:
    C.el_fetch = real_fetch
check([g["url"].rsplit("/", 1)[1] for g in got_pages] == ["sociology-aa-t-fall-2025", "studio-arts-aa-t-fall-2025",
                                                          "art-aa-fall-2025", "accounting-coa-fall-2025"]
      and rep["elumen"]["menu_programs"] == 1 and rep["elumen"]["department_programs"] == 4
      and "walk_pages" not in rep["elumen"],
      "a menu's programs and its departments' programs both count, and 4 of 5 is no shortfall to walk: %s %s"
      % ([g["url"] for g in got_pages], rep.get("elumen")))

# Los Medanos (S401): departments are pages under the catalog (26-27/art, and two down,
# 26-27/childdevelopment/earlychildhoodeducation), listed on 26-27/degrees, which only
# courses's own full call names (its menu opened around it; its content call holds no
# link). From the Art start page the read found Art's 7 of 97 (run 38982485062).
LMC = "https://lmc.elumenapp.com/catalog/26-27/art"
LMC_SHELL = ('<a href="26-27/welcome">Welcome</a><a class="x" href="26-27/courses"><span>Program Requirements, '
             'Courses</span></a><a href="26-27/art">Art</a><a href="26-27/program/fine-arts-aa-fall-2026">Fine Arts AA</a>'
             '<a href="26-27/course/art003">ART 003</a>')
LMC_PAGES = {
    "welcome": "<p>Welcome to LMC</p>",
    "courses": "<p>Topics in this section</p>",
    "understanding": "<p>How to read a course</p>",
    "degrees": '<a href="26-27/art">Art</a><a href="26-27/biology">Biology</a>'
               '<a href="26-27/childdevelopment/earlychildhoodeducation">ECE</a><a href="26-27/welding">Welding</a>',
    "biology": '<a href="26-27/program/biology-as-t-fall-2026">AS-T</a><a href="/catalog/26-27/program/biology-as-fall-2026">AS</a>',
    "childdevelopment,earlychildhoodeducation": '<a href="26-27/program/ece-ca-fall-2026">CA</a>',
    "welding": '<a href="26-27/program/welding-coa-fall-2026">COA</a><a href="26-27/metals">deeper</a>',
}
LMC_COURSES_MENU = LMC_SHELL + ('<a href="26-27/understanding">Understanding Course Descriptions</a>'
                                '<a href="26-27/degrees">Degrees, Certificates &amp; Programs of Study</a>')
asked = []


def lmc_fetch(reader, url, errors):
    asked.append(url)
    if ",program," in url:
        return json.dumps({"html": "<h1>x</h1><p>Program Requirements BIOL 1</p>"})
    if "publish/content/26-27," in url:
        return json.dumps({"html": LMC_PAGES.get(url.split("26-27,", 1)[1].split("?")[0], "")})
    if "publish/26-27,courses?" in url:
        return json.dumps({"html": LMC_COURSES_MENU})
    return json.dumps({"html": LMC_SHELL})


real_fetch, C.el_fetch = C.el_fetch, lmc_fetch
try:
    rep = {"with_closed_list": 6}
    got_pages = C.el_pages_fast(None, LMC, rep)
finally:
    C.el_fetch = real_fetch
walked = [u.split("26-27,", 1)[1].split("?")[0] for u in asked if "publish/content/26-27," in u and ",program," not in u]
menus = [u.split("26-27,", 1)[1].split("?")[0] for u in asked if "/publish/26-27," in u and ",art?" not in u]
check(sorted(g["url"].rsplit("/", 1)[1] for g in got_pages) == sorted(["fine-arts-aa-fall-2026", "biology-as-t-fall-2026",
                                                                       "biology-as-fall-2026", "ece-ca-fall-2026",
                                                                       "welding-coa-fall-2026"])
      and rep["elumen"]["walk_programs"] == 4 and rep["elumen"]["walk_menus"] == 1 and not rep["elumen"]["walk_stopped_at_cap"],
      "short of the closed lists, the walk reads a hub's own menu and the departments its topic lists: %s %s"
      % ([g["url"] for g in got_pages], rep.get("elumen")))
check(walked == ["courses", "degrees", "welcome", "understanding", "biology", "childdevelopment,earlychildhoodeducation", "welding"]
      and menus == ["courses"],
      "hub-like pages go first, a hub that names nothing in its content is read once more through its full call, "
      "and a department two segments down is read: %r %r" % (walked, menus))
check("art" not in walked and "metals" not in walked and not any("course," in w or "course/" in w for w in walked),
      "the start page is never read again, a page four steps down is never read, nor a course: %r" % walked)
check(C.el_page_links('<a href="2026-2027/program/x">P</a><a href="2026-2027/course/y">C</a>'
                      '<a href="2026-2027/department/z">D</a><a href="2026-2027/a/b/c">Deep</a><a href="2026-2027/ok">Ok</a>',
                      "2026-2027") == [("ok", "Ok")],
      "a program, course or department page is never a page to walk, nor one three segments down")
# Los Medanos (S402, page read 38997368468): courses's own topic list writes its links whole,
# with the host and a fragment, so the relative-only pattern never saw degrees (7 of 97 found,
# run 38986123746). These are the raw links the full call printed.
LMC_PAGENAV = ('<pagenav>\n\t<ul>\n\t<li><a href="https://lmc.elumenapp.com/catalog/26-27/understanding#mainContent">'
               'Understanding Course Descriptions</a></li>\n\t<li><a href="https://lmc.elumenapp.com/catalog/26-27/'
               'guidelinesonunits#mainContent">Guidelines on Units of Credit</a></li>\n\n \n\n\t<li><a href="https://'
               'lmc.elumenapp.com/catalog/26-27/degrees#mainContent">Degrees, Certificates &amp; Programs of Study</a></li>'
               '<li><a href="https://lmc.elumenapp.com/catalog/26-27/childdevelopment/earlychildhoodeducation#mainContent">'
               '&gt; catalog</a></li><li><a href="https://other.elumenapp.com/catalog/26-27/degrees">Elsewhere</a></li>')
check(C.el_page_links(LMC_PAGENAV, "26-27", "lmc.elumenapp.com") ==
      [("understanding", "Understanding Course Descriptions"), ("guidelinesonunits", "Guidelines on Units of Credit"),
       ("degrees", "Degrees, Certificates &amp; Programs of Study"), ("childdevelopment/earlychildhoodeducation", "&gt; catalog")],
      "a link written whole on the catalog's own host, ending in a fragment, is a page to walk; "
      "another host's catalog never is: %r" % C.el_page_links(LMC_PAGENAV, "26-27", "lmc.elumenapp.com"))
check(C.el_page_links(LMC_PAGENAV, "26-27") == [],
      "with no host named, only relative and /catalog/ links count")
check(C.el_program_slugs('<a href="https://lmc.elumenapp.com/catalog/26-27/program/art-history-aa-t#mainContent">A</a>'
                         '<a href="26-27/program/studio-arts-aa-t?x=1">S</a><a href="/catalog/26-27/program/ceramics">C</a>'
                         '<a href="https://other.elumenapp.com/catalog/26-27/program/elsewhere">E</a>',
                         "26-27", "lmc.elumenapp.com") == ["art-history-aa-t", "studio-arts-aa-t", "ceramics"],
      "a program link may be relative, rooted or whole on the host, with a query or a fragment; another host's is not taken")
check(C.el_department_slugs('<a href="https://ccc.elumenapp.com/catalog/2026-2027/department/art#mainContent">Art</a>',
                            "2026-2027", "ccc.elumenapp.com") == ["art"]
      and C.el_hub_slugs('<a href="https://mjc.elumenapp.com/catalog/2026-2027/programs#mainContent">A-Z</a>',
                         "2026-2027", "mjc.elumenapp.com") == ["programs"],
      "department and hub links written whole on the host count as the relative ones do")

sql = open(os.path.join(ROOT, "chatbox", "supabase_program_requirement_records_college_load.sql")).read()
body = sql.split("as $$")[1].split("$$;")[0]
check("on conflict (college, control_number) do nothing" in body and "update" not in body.lower()
      and "delete" not in body.lower(),
      "the load function only inserts, and never touches a row already there")
check("r->'record', r->'checks', false, null, null," in body,
      "the load function writes every row unchecked, with no checked_by or checked_at")
check("auth.role(), '') <> 'service_role'" in body
      and "from public, anon, authenticated;" in sql and "to service_role;" in sql.split("grant execute")[1],
      "only the service role may load: the body checks the caller's role, and the grant names service_role alone")

# ── Acalog (S389): the catalog the start page serves, its program pages, its program menus ──
# Palo Verde 2026-27, El Camino and San Joaquin Delta read Acalog (Modern Campus). The
# failures this guards: an archived catalog's id from the catalog picker taken for the
# current one, another catalog's program read as this one's, and a program read twice.
ELC = "http://catalog.elcamino.edu/"
ELC_LINKS = [{"text": "Programs", "href": "https://catalog.elcamino.edu/content.php?catoid=21&navoid=1001"},
             {"text": "Courses", "href": "https://catalog.elcamino.edu/content.php?catoid=21&navoid=1002"},
             {"text": "Degrees and Certificates", "href": "https://catalog.elcamino.edu/content.php?catoid=21&navoid=1003"},
             {"text": "Home", "href": "https://catalog.elcamino.edu/index.php?catoid=21"},
             {"text": "2025-2026 Catalog [ARCHIVED]", "href": "https://catalog.elcamino.edu/index.php?catoid=19"},
             {"text": "Financial Aid", "href": "https://www.elcamino.edu/aid?catoid=19"},
             {"text": "Accounting, A.S.", "href": "https://catalog.elcamino.edu/preview_program.php?catoid=21&poid=4410&returnto=1001"},
             {"text": "Accounting, A.S. (again)", "href": "https://catalog.elcamino.edu/preview_program.php?catoid=21&poid=4410&returnto=1003"},
             {"text": "Art History, AA-T", "href": "/preview_program.php?catoid=21&poid=4423"},
             {"text": "Last year's Accounting", "href": "https://catalog.elcamino.edu/preview_program.php?catoid=19&poid=3999"}]
check(C.ac_catoid(ELC_LINKS, ELC) == 21,
      "the catalog the start page serves is the id its own links carry most, never an archived one in the picker")
check(C.ac_catoid([], ELC) is None, "a page whose links name no catalog id names none")
check(C.ac_base(ELC, ELC_LINKS) == "https://catalog.elcamino.edu"
      and C.ac_base(ELC, [{"href": "http://catalog.elcamino.edu/content.php?catoid=13&navoid=886"}]) == "http://catalog.elcamino.edu"
      and C.ac_base("https://catalog.deltacollege.edu/") == "https://catalog.deltacollege.edu",
      "an Acalog host is read over the scheme its own links use (El Camino serves http only), else the start's")
check(C.ac_program_urls(ELC_LINKS, C.ac_base(ELC, ELC_LINKS), 21) ==
      ["https://catalog.elcamino.edu/preview_program.php?catoid=21&poid=4410&print",
       "https://catalog.elcamino.edu/preview_program.php?catoid=21&poid=4423&print"],
      "each of this catalog's programs is read once, as its print-friendly page, and another catalog's never")
check(C.ac_program_navs(ELC_LINKS, C.ac_base(ELC, ELC_LINKS), 21) ==
      ["https://catalog.elcamino.edu/content.php?catoid=21&navoid=1001",
       "https://catalog.elcamino.edu/content.php?catoid=21&navoid=1003"],
      "the navigation pages read for programs are those named programs, degrees or certificates")

asked_ac = []


def ac_load(reader, url, cache, spa):
    asked_ac.append(url)
    if "sitemap.php" in url:
        return {"access": "refused", "status": 404, "links": []}
    if "navoid=1001" in url:
        return {"access": "ok", "status": 200, "links": ELC_LINKS[6:9]}
    if "navoid=1003" in url:
        return {"access": "ok", "status": 200,
                "links": [{"text": "Biology, A.S.", "href": "https://catalog.elcamino.edu/preview_program.php?catoid=21&poid=4500"}]}
    return {"access": "ok", "status": 200, "links": ELC_LINKS}


real_load, C.P.load = C.P.load, ac_load
try:
    rep_ac = {"with_closed_list": 10}
    ac_got = C.ac_urls(None, ELC, {}, rep_ac)
finally:
    C.P.load = real_load
check([u.split("poid=")[1] for u in ac_got] == ["4410&print", "4423&print", "4500&print"]
      and rep_ac["acalog"]["catoid"] == 21 and rep_ac["acalog"]["sitemap_programs"] == 0
      and rep_ac["acalog"]["navs_read"] == 2 and [n["links"] for n in rep_ac["acalog"]["navs"]] == [3, 1],
      "with no site map, the program menus list the programs, each once: %s %s" % (ac_got, rep_ac.get("acalog")))
check(any("sitemap.php?catoid=21" in u for u in asked_ac) and not any("catoid=19" in u for u in asked_ac),
      "the site map is tried first, and only for the catalog the start page serves")
check(rep_ac["acalog"]["catalog_year_read"] is None and rep_ac["acalog"].get("catalog_menu_error"),
      "a reader that cannot run the menu script reads no year, and says why")

# The year of the catalog being read (S391): San Joaquin Delta's registry row names none.
MENU = [["22", "2026-2027 Catalog", False], ["21", "2025-2026 Catalog", True],
        ["19", "2024-2025 Catalog [ARCHIVED CATALOG]", False]]
check(C.ac_catalog_year(MENU, 21) == ("2025-2026", "catalog menu"),
      "the menu's option for the catoid read names the year, never the newest year the menu lists")
check(C.ac_catalog_year([[o[0], o[1], o[0] == "22"] for o in MENU], 99) == ("2026-2027", "catalog menu"),
      "a catoid the menu does not list takes the option the menu has selected")
check(C.ac_catalog_year([["14", "Summer 2026 - Summer 2027 College Catalog", True],
                         ["13", "2025-2026 San Joaquin Delta College Catalog [ARCHIVED CATALOG]", False]], 14)
      == ("2026-2027", "catalog menu")
      and C.ac_catalog_year([["14", "Fall 2026 - Spring 2028 Catalog", True]], 14) == (None, None),
      "a catalog named by its terms (San Joaquin Delta, run 38615275825) reads as its academic year; "
      "two years apart read as none")
check(C.ac_catalog_year([["21", "Current Catalog", True]], 21, "2025-2026 Catalog | Delta") == ("2025-2026", "page title")
      and C.ac_catalog_year([], 21, "San Joaquin Delta College") == (None, None),
      "with no year in the menu the page title is read, and a title naming none gives none")


class MenuPage:
    def __init__(self, options):
        self.options = options

    def evaluate(self, js):
        return self.options if "select" in js else None


class MenuReader:
    def __init__(self, options):
        self.page = MenuPage(options)


real_load, C.P.load = C.P.load, ac_load
try:
    rep_menu = {"with_closed_list": 10}
    C.ac_urls(MenuReader(MENU), ELC, {}, rep_menu)
finally:
    C.P.load = real_load
check(rep_menu["acalog"]["catalog_year_read"] == "2025-2026" and rep_menu["acalog"]["catalog_year_from"] == "catalog menu"
      and rep_menu["acalog"]["catalog_menu"][0] == ["22", "2026-2027 Catalog", False],
      "the capture report keeps the year read from the start page's catalog menu, and the menu itself: %s" % rep_menu["acalog"])
CS = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "kb", "_program_requirements_college.py")).read()
check("reg = dict(reg, catalog_year=read_year)" in CS and 'report["catalog_year"] = read_year' in CS,
      "an Acalog year read from the page fills a registry row that names none, in the records and the report alike")
check('platform not in ("courseleaf", "curriqunet", "elumen", "acalog", "custom_html", "smartcatalog", "coursedog")' in CS
      and 'platform not in ("curriqunet", "elumen", "acalog")' in CS,
      "the capture reads Acalog, without the child-page walk or the link search its program list makes needless")
# S404: a college's own HTML catalog takes the sitemap road, with the child-page walk and the link search.
check('else:\n            scope = district_scope(start' in CS and '"custom_html"' in CS.split('def capture(')[1].split('delay = ')[0],
      "the capture reads an own-HTML catalog (custom_html) through the sitemap, its children and the link search")

# A dropped connection is tried again (S401: Las Positas's two ECONNRESETs left
# 20 of 201 found; Butte's three left nodes unread). A status is never retried.
class FlakyResp:
    def __init__(self, status, body):
        self.status, self.ok, self.body = status, 200 <= status < 300, body

    def json(self):
        return self.body


class FlakyRequest:
    def __init__(self, script):
        self.script, self.asked = list(script), 0

    def get(self, url, timeout=None):
        self.asked += 1
        step = self.script.pop(0)
        if isinstance(step, Exception):
            raise step
        return step


class FlakyReader:
    def __init__(self, script):
        self.request, self.delay, self.loads = FlakyRequest(script), 0, 0

    def _robots_for(self, url):
        return None


RESET = Exception("APIRequestContext.get: socket hang up (ECONNRESET)\nCall log: ...")
fr = FlakyReader([RESET, FlakyResp(200, {"navs": [{"id": 1}]})])
ferr = []
got = C.cq_json(fr, "https://x.curriqunet.com/Catalog/_getNavigation?id=14&parentId=26098", ferr)
check(got == {"navs": [{"id": 1}]} and fr.loads == 2 and len(ferr) == 1 and "tried again" in ferr[0],
      "a reset call is made again and its answer kept, the reset noted: %r %r" % (got, ferr))
fr = FlakyReader([RESET] * (C.CQ_RETRIES + 1))
ferr = []
check(C.cq_json(fr, "https://x.curriqunet.com/a", ferr) is None and fr.loads == C.CQ_RETRIES + 1
      and "tried again" not in ferr[-1],
      "a host that resets every time is asked CQ_RETRIES more times, then the error is final")
for final in (FlakyResp(404, None), Exception("Timeout 60000ms exceeded")):
    fr = FlakyReader([final, FlakyResp(200, {})])
    ferr = []
    check(C.cq_json(fr, "https://x.curriqunet.com/b", ferr) is None and fr.loads == 1,
          "an HTTP status or another error is final, never retried: %r" % ferr)

# ── a whole-catalog PDF (S403): the program's own page, not its course descriptions ──
# Sixteen colleges publish one PDF. A one-subject program's codes fill the
# course-description pages too, often more of them than the program page names;
# the page that carries the program's title words wins, and the pages after it
# join while they still name its codes.
PDF_COURSES = [{"code": "WELD 101"}, {"code": "WELD 102"}, {"code": "WELD 150"}, {"code": "WELD 201"}]
PDF_PAGES = [
    "Welcome to the college. Table of contents.",
    "Welding Technology\nCertificate of Achievement\nRequired courses WELD 101 Intro WELD 102 Gas",
    "WELD 150 Blueprint reading\nTotal units 18",
    "General education requirements",
    "Course descriptions\nWELD 101 Intro 3 units WELD 102 Gas 3 units WELD 150 Blueprint 2 units WELD 201 Pipe 3 units",
]
prog = {"title": "Welding Technology", "award": "Certificate of Achievement"}
check(C.pdf_program_pages(PDF_PAGES, prog, PDF_COURSES) == [1, 2],
      "the titled program page and the page its table runs onto, never the description page: %r"
      % C.pdf_program_pages(PDF_PAGES, prog, PDF_COURSES))
b = C.pdf_best("https://x.edu/catalog.pdf", PDF_PAGES, prog, PDF_COURSES, "pypdf")
check(b and b["url"] == "https://x.edu/catalog.pdf#page=2" and b["pages"] == [2, 3]
      and abs(b["coverage"] - 0.75) < 1e-9 and "[page 2]" in b["text"],
      "a PDF source names its first page in the address and every page it read: %r" % (b and b["url"]))
check(C.pdf_program_pages(PDF_PAGES, {"title": "Pipe Fitting", "award": None}, PDF_COURSES) == [4],
      "with no page carrying the title words, the pilot's picker reads the most codes")
check(C.pdf_best("https://x.edu/c.pdf", ["no codes here"], prog, PDF_COURSES, None) is None,
      "a PDF naming no listed course gives no source")
check(C.is_pdf_catalog({"catalog_format": "single_pdf", "catalog_url": "https://x.edu/Cat%202026.PDF"})
      and not C.is_pdf_catalog({"catalog_format": "single_pdf", "catalog_url": "https://www.ccsf.edu/catalog"})
      and not C.is_pdf_catalog({"catalog_format": "pdf_by_section", "catalog_url": "https://x.edu/a.pdf"}),
      "only a registry row naming one PDF file reads as a whole-catalog PDF")

# ── the East LA session's signals, folded into #2189's reader (S403) ──
# A catalog PDF prints each subject's course descriptions, which name an A.S.'s
# courses too, and prints the certificate after the A.S. with the same list. The
# heading that names the title and the award decides; the text opens on it.
AC_COURSES = [{"code": c} for c in ("ACCT 101", "ACCT 102", "ACCT 210", "BUS 120")]
AC_PAGES = [
    "Course Descriptions\nAccounting\nACCT 101 Financial Accounting 4 units\nACCT 102 Managerial "
    "Accounting 4 units\nACCT 210 Cost Accounting 3 units\nACCT 220 Tax 3 units",
    "Welcome to the college",
    "Business Administration, A.A.\nBUS 100 Intro 3\nBUS 120 Law 3",
    "Accounting, Associate in Science\nRequired courses\nACCT 101 Financial Accounting 4\n"
    "ACCT 102 Managerial Accounting 4\nACCT 210 Cost Accounting 3\nBUS 120 Business Law 3\nTotal 14",
    "Accounting Certificate of Achievement\nACCT 101 4\nACCT 102 4\nACCT 210 3\nBUS 120 3",
]
as_ = C.pdf_best("https://x.edu/c.pdf", AC_PAGES, {"title": "Accounting", "award": "A.S. Degree"}, AC_COURSES, "pypdf")
check(as_ and as_["pages"][0] == 4 and as_["named"] and as_["coverage"] == 1.0
      and as_["text"].startswith("[page 4]\nAccounting, Associate in Science"),
      "the A.S. opens on its own heading, not the course descriptions: %r" % (as_ and as_["pages"]))
check(C.pdf_program_pages(AC_PAGES, {"title": "Accounting", "award": "Certificate of Achievement"}, AC_COURSES) == [4],
      "the certificate printed after the A.S. takes its own page")
toc = ["Contents\nAccounting, Associate in Science ........ 4\nACCT 101 ACCT 102 ACCT 210 BUS 120"] + AC_PAGES[1:]
check(C.pdf_program_pages(toc, {"title": "Accounting", "award": "A.S. Degree"}, AC_COURSES)[0] == 3,
      "a contents line with a dot leader names no program")

# ── the award's letters before the title (S419): Cañada prints "AS Business Assistant", then
# "CA Business Assistant" with the same courses a few pages on. Without the letters read as the
# award, both pages scored alike and the earlier one won, so the certificate's extraction was
# handed the A.S. section and placed no listed course (11 of Cañada's 73 records).
CN_COURSES = [{"code": c} for c in ("ACTG 121", "BUS 100", "BUS 101", "BUS 103", "BUS 401", "CBOT 432", "CBOT 435")]
CN_PAGES = [
    "Business\nAS Business Assistant\nThe degree prepares students for office work.\nACTG 121 Financial Accounting 4\n"
    "BUS 100 Introduction to Business 3\nBUS 101 Human Relations 3\nBUS 103 Business Communication 3\n"
    "BUS 401 Business Law 3\nCBOT 432 Word Processing 3\nCBOT 435 Spreadsheets 3\nACTG 200 Managerial Accounting 4\nTotal 27",
    "As the student completes the Business Assistant courses, the sequence below applies.\nBUS 100 fall\nBUS 101 spring",
    "CA Business Assistant\nACTG 121 Financial Accounting 4\nBUS 100 Introduction to Business 3\nBUS 101 Human Relations 3\n"
    "BUS 103 Business Communication 3\nBUS 401 Business Law 3\nCBOT 432 Word Processing 3\nCBOT 435 Spreadsheets 3\nTotal 22",
]
cn_ca = {"title": "Business Assistant", "award": "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units"}
cn_as = {"title": "Business Assistant", "award": "A.S. Degree"}
check(C.pdf_heading(CN_PAGES[2], cn_ca)[:2] == (1.0, True) and C.pdf_heading(CN_PAGES[0], cn_as)[:2] == (1.0, True)
      and C.pdf_heading(CN_PAGES[0], cn_ca)[:2] == (1.0, False),
      "the award's letters before the title name the award: CA for a certificate, AS for an A.S., not the other's")
check(C.pdf_heading(CN_PAGES[1], cn_as)[1] is False,
      "a sentence opening 'As the student' names no award: the letters count only before a capitalized word")
cn_pick = C.pdf_best("https://x.edu/c.pdf", CN_PAGES, cn_ca, CN_COURSES, "pypdf")
check(cn_pick and cn_pick["pages"] == [3] and cn_pick["named"] and cn_pick["coverage"] == 1.0
      and cn_pick["text"].startswith("[page 3]\nCA Business Assistant"),
      "the certificate is read from its own page, the one headed CA, not the earlier A.S. page naming the same courses: %r"
      % (cn_pick and cn_pick["pages"]))
check(C.pdf_program_pages(CN_PAGES, cn_as, CN_COURSES)[0] == 0,
      "the A.S. keeps its own page, headed AS")
for kind_line, prog in (("AA-T Political Science", {"title": "Political Science", "award": "A.A- T Degree"}),
                        ("AS-T Mathematics", {"title": "Mathematics", "award": "A.S. T Degree"}),
                        ("AA Ethnic Studies", {"title": "Ethnic Studies", "award": "A.A. Degree"})):
    check(C.pdf_heading(kind_line + "\nSome courses", prog)[:2] == (1.0, True),
          "the letters of every award kind are read: %r" % kind_line)
# A long title wraps onto a short next line (Cañada p155, verbatim): the tail counts toward the title.
hr = {"title": "Human Relations in the Workplace", "award": "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units"}
HR_PAGE = ("Total Required Units: 21 - 22\nCA  Human Relations in the\nWorkplace\nThis certificate is an introduction to how to "
           "effectively\nmanage interpersonal workplace relationships.\nBUS. 100 Introduction to Business 3 units\nBUS. 101 Human Relations in the\n"
           "Workplace\n3 units\nBUS. 180 Marketing 3 units\nBUS. 401 Business Communications 3 units\nCOMM C1000 Public Speaking 3 units\n"
           "COMM C1004 Interpersonal Communication 3 units\nTotal Required Units: 18")
hr_head = C.pdf_heading(HR_PAGE, hr)
check(hr_head[:2] == (1.0, True) and HR_PAGE[hr_head[2]:].startswith("CA  Human Relations in the"),
      "a heading wrapped onto a short next line names the whole title, and the heading line, not the course line, is the one: %r" % (hr_head,))
check(C.pdf_heading("Human Relations in the\nThis long paragraph names the workplace among many other words that follow it here.", hr)[0] < 1.0,
      "a long next line is a paragraph, not a wrapped tail")
# A heading that closes a page, its list on the next (Cañada p215/216, p183/184): the heading page leads
# the run; before, the course availability table that named the codes won (p127, p95).
MT_COURSES = [{"code": c} for c in ("MATH 253", "MATH 270", "MATH 275", "MATH C2210", "MATH C2220")]
MT_PAGES = [
    "Course availability by term\nMATH 253 fall\nMATH 270 spring\nMATH 275 fall\nMATH C2210 fall\nMATH C2220 spring\nPHYS 250 fall",
    "MATHEMATICS\nAS-T  Associate in Science Degree for Transfer\nMathematics 2.0............................ 60 units\nAS-T  Mathematics 2.0\n"
    "The Mathematics 2.0 Transfer Degree provides the foundation for studying engineering.\nProgram Learning Outcomes\n1. Use symbolic representations.",
    "AS-T Degree Requirements: 60 units\nMATH 253 Calculus III 5 units\nMATH 270 Linear Algebra 3 units\nMATH 275 Differential Equations 3 units\n"
    "MATH C2210 Calculus I 5 units\nMATH C2220 Calculus II 5 units\nTotal Required Major Units: 21",
]
mt = {"title": "Mathematics", "award": "A.S. T Degree"}
mt_pick = C.pdf_best("https://x.edu/c.pdf", MT_PAGES, mt, MT_COURSES, "pypdf")
check(mt_pick and mt_pick["pages"] == [2, 3] and mt_pick["named"] and mt_pick["coverage"] == 1.0
      and mt_pick["text"].startswith("[page 2]\nAS-T  Mathematics 2.0"),
      "the heading page leads the run onto the page that prints the list, ahead of the availability table: %r" % (mt_pick and mt_pick["pages"]))
check(C.pdf_program_pages(MT_PAGES[:2] + ["General education\nENGL 100 4 units"], mt, MT_COURSES) == [0],
      "a heading page whose next page names no listed course leads nothing; the codes' page is read")

# East LA prints the control number in each heading, and lists every online course on pages up front.
EL = ["Online courses\nACCT 101 ACCT 102 ACCT 210 BUS 120 BUS 001 ENGLISH 101",
      "Business Department\nAccounting (Academic Plan E013343D) This certificate prepares students for work "
      "in an accounting office and runs well past the heading's length on one line as pypdf prints it.\n"
      "ACCT 101 4\nACCT 102 4\nACCT 210 3",
      "Accountancy (Academic Plan E013344D)\nACCT 101 4\nACCT 102 4\nACCT 210 3\nBUS 120 3"]
got = C.pdf_best("https://x.edu/c.pdf", EL, {"title": "Accounting", "award": "Certificate of Achievement",
                                              "control_number": "13343"}, AC_COURSES, "pypdf")
check(got and got["pages"][0] == 2 and got["control_number_printed"]
      and got["text"].startswith("[page 2]\nAccounting (Academic Plan E013343D)"),
      "the page printing the program's control number wins over a course list and a fuller page: %r"
      % ((got and (got["pages"], got["text"][:60])),))
check(C.pdf_control_number("Plan E013344D", "13343") == -1 and C.pdf_control_number("call 133430", "13343") == -1
      and C.pdf_control_number("(Academic Plan E013343D)", "13343") > 0,
      "a control number matches whole, never inside another number")
check(C.pdf_control_number("MEDIA ARTS: CINEMATOGRAPHY · Certificate of Achievement (CA) · (Program Code 061220, State Code 45216)", "45216") > 0
      and C.pdf_control_number("(Program Code 061220, State Code 02951)", "02951") > 0
      and C.pdf_control_number("(Program Code 061220, State Code 45256)", "45216") == -1
      and C.pdf_control_number("(Program Code 045216, State Code 45256)", "45216") == -1,
      "Los Angeles Valley's \"State Code\" heading prints the control number; its Program Code never stands in for it (S531)")
long_head = "Medical Assistant, Associate in Science Degree (Academic Plan X) A medical assistant interacts with " \
            "doctors, nurses and technicians in a long run-on line as pypdf prints it\nACCT 101 ACCT 102"
check(C.pdf_heading(long_head, {"title": "Medical Assistant", "award": "A.S. Degree"})[:2] == (1.0, True),
      "a heading run into its paragraph is read from the line's opening")

picks = [{"control_number": "1", "cn_printed": True, "named": False},
         {"control_number": "2", "cn_printed": True, "named": False},
         {"control_number": "3", "cn_printed": False, "named": True},
         {"control_number": "4", "cn_printed": False, "named": False}]
check(C.pdf_unproven(picks) == {"4"}, "where the catalog prints control numbers, an unnamed page is no proof")
check(C.pdf_unproven([dict(p, cn_printed=False) for p in picks]) == set(),
      "a catalog that prints no control numbers keeps its coverage picks")
check(C.pdf_unproven([dict(p, titled=True) for p in picks]) == set(),
      "a title-gated page is proof enough, named or not (Los Angeles City lost 28 picks to the heading test)")
# Pierce prints control numbers in a list away from the programs: a page with the number and one listed
# code gives way to the titled page whose run covers the list.
PI = ["Program list\nAccounting (Academic Plan E013343D) ACCT 101", "General education",
      "Accounting\nACCT 101 4\nACCT 102 4\nACCT 210 3\nBUS 120 3"]
check(C.pdf_program_pages(PI, {"title": "Accounting", "award": "Certificate of Achievement",
                               "control_number": "13343"}, AC_COURSES) == [2],
      "a control number on a page naming too few listed codes gives way to the page that covers the list")
below = C.pdf_best("https://x.edu/c.pdf", ["Accounting\nACCT 101 4\nACCT 102 4\nACCT 210 3\nBUS 120 3\n"
                                           "Accounting (Academic Plan E013343D)"],
                   {"title": "Accounting", "award": "Certificate of Achievement", "control_number": "13343"},
                   AC_COURSES, "pypdf")
check(below and below["coverage"] == 1.0 and below["text"].startswith("[page 1]\nAccounting\nACCT 101"),
      "a control number printed below the list never cuts the list away (Pierce)")
# City College of San Francisco (S407): a one-subject program's course descriptions name more of its codes than
# its own page, and a transfer degree's award words include a bare "transfer", which a course line prints.
PH_COURSES = [{"code": c} for c in ("PHYS 4A", "PHYS 4B", "PHYS 4C", "MATH 110A", "MATH 110B")]
PH = ["Physics – AS-T Degree\nProgram Summary\nRequired courses\nPHYS 4A 5.0\nPHYS 4B 5.0\nPHYS 4C 5.0\n"
      "MATH 110A 5.0\nTotal: 20.0",
      "Course Descriptions\nPHYS 4A - General Physics with Calculus I (5.0) Transfer: CSU, UC\nPHYS 4B - General "
      "Physics with Calculus II (5.0) Transfer: CSU, UC\nPHYS 4C - General Physics III (5.0)\nMATH 110A Calculus I "
      "MATH 110B Calculus II"]
ph = {"title": "Physics 2.0", "award": "A.S. T Degree"}
check(C.pdf_program_pages(PH, ph, PH_COURSES)[0] == 0,
      "a transfer degree takes its own heading's page over course descriptions naming more of its codes: %r"
      % C.pdf_program_pages(PH, ph, PH_COURSES))
check(not C._clean_heading(PH[1], C.pdf_heading(PH[1], ph), PH_COURSES)
      and C._clean_heading(PH[0], C.pdf_heading(PH[0], ph), PH_COURSES),
      "a course line naming the subject and 'Transfer' is no heading; the program's own heading is")
# With no heading anywhere, a program's page comes before course descriptions naming more of its codes.
PL_COURSES = [{"code": c} for c in ("LALS 10", "LALS 11", "LALS 12", "LALS 13")]
PL = ["Paralegal/Legal Studies program\nRequired Courses\nLALS 10 Introduction 3.0\nLALS 11 Legal Research 3.0\n"
      "LALS 12 Legal Writing 3.0\nTotal: 9.0",
      "CCSF Catalog - 2026/27\nLALS 10 - Introduction to Paralegal Studies (3.0)\nCredit (Degree Applicable)\n"
      "LALS 11 - Legal Research (3.0)\nLALS 12 - Legal Writing (3.0)\nLALS 13 - Torts for Legal Studies (3.0)"]
pl = {"title": "Paralegal/Legal Studies", "award": "Certificate of Achievement"}
check(C._descriptions(PL[1]) and not C._descriptions(PL[0]),
      "two entry lines (code, dash, title, units in parentheses) make a description page; a course list does not")
check(C.pdf_program_pages(PL, pl, PL_COURSES)[0] == 0,
      "the program's page comes before a description page naming more of its codes: %r"
      % C.pdf_program_pages(PL, pl, PL_COURSES))
check(C.pdf_program_pages(EL, {"title": "Accounting", "award": "Certificate of Achievement",
                               "control_number": "13343"}, AC_COURSES)[0] == 1,
      "a printed control number stays in the preferred class beside a clean heading (East LA)")
step = {"start": "https://x.edu/catalog", "follow": "2026-2027 Catalog.pdf", "format": "pdf"}
check(P.procedure_catalog({"catalog": dict(step, catalog_year="2026-2027")}).get("catalog_year") == "2026-2027"
      and "catalog_year" not in P.procedure_catalog({"catalog": dict(step, catalog_year="2026-2028")})
      and "catalog_year" not in P.procedure_catalog({"catalog": step}),
      "a catalog step carries its file's year (S407), and only a year that follows its first")
check(C.reads_as_pdf({"procedure": {"catalog": {"start": "https://x.edu/catalog", "follow": "2026", "format": "pdf"}}})
      and not C.reads_as_pdf({"catalog_format": "single_pdf", "catalog_url": "https://www.ccsf.edu/catalog"}),
      "a procedure record whose catalog step is a PDF reads as one")


class StepReader:
    pass


def _step_load(reader, url, cache, late):
    return {"status": 200, "access": "ok", "links": [
        {"text": "2026 - 2027", "href": "https://www.elac.edu/academic-resources/catalog/2026-2027"},
        {"text": "2026 - 2027", "href": "https://www.elac.edu/sites/elac.edu/files/2026-08/ELAC%20General%20Catalog%202026%202027.pdf"}]}


_real_load = P.load
P.load = _step_load
try:
    url, wait = C.pdf_start(StepReader(), {"procedure": {"catalog": {
        "start": "https://www.elac.edu/academic-resources/catalog", "follow": "2026 - 2027", "format": "pdf"}}}, {}, {})
finally:
    P.load = _real_load
check(url and url.endswith("2026%202027.pdf"),
      "a PDF step follows the PDF, not the menu link with the same words: %r" % url)

# Hartnell's Coursedog catalog page fetches its whole-catalog PDF by script and links none
# (page read 39077713662, S409): the step names the file, and the read loads no page for it.
HN_PDF = ("https://coursedog-pdfs-public-prod.s3.us-east-2.amazonaws.com/hartnell_colleague/catalog/"
          "6cd77c15-b59c-4c31-a31a-792bcda015b0-hartnell_colleague-catalog-1787336752847.pdf")
hn_step = {"start": "https://hartnell.catalog.prod.coursedog.com/", "file": HN_PDF, "format": "pdf",
           "catalog_year": "2026-2027"}
check((P.procedure_catalog({"catalog": hn_step}) or {}).get("file") == HN_PDF
      and P.procedure_catalog({"catalog": dict(hn_step, format="html")}) is None
      and P.procedure_catalog({"catalog": dict(hn_step, file="hartnell.pdf")}) is None
      and C.reads_as_pdf({"procedure": {"catalog": hn_step}}),
      "a PDF step may name its file in place of a link to follow, and only a PDF step")


def _no_load(*a, **k):
    raise AssertionError("a step naming its file loads no page")


P.load = _no_load
try:
    hn_report = {}
    url, wait = C.pdf_start(StepReader(), {"procedure": {"catalog": hn_step}}, {}, hn_report)
finally:
    P.load = _real_load
check(url == HN_PDF and hn_report["procedure_step"]["file"] == HN_PDF and wait == 600 * 1000,
      "the read takes the file the step names: %r" % url)

# College of the Desert's 21 MB catalog PDF was read once (261 s), then dropped part way:
# two 900 s limits and a read ETIMEDOUT after 1,016 s with 2,400 s allowed (run 43212020852,
# S647). A step that says resume reads the file in ranges, asking again from the byte a
# failed range stopped at; a step without it keeps the one whole-file request.
COD_STEP = {"start": "https://collegeofthedesert.edu/students/catalog-schedule/default.php",
            "follow": "2026-27 PDF Catalog", "format": "pdf", "timeout_s": 2400}
check(P.procedure_catalog({"catalog": dict(COD_STEP, resume=True)}).get("resume") is True
      and "resume" not in P.procedure_catalog({"catalog": COD_STEP})
      and "resume" not in P.procedure_catalog({"catalog": dict(COD_STEP, resume="yes")}),
      "only a step whose record says resume: true reads its file in ranges")


# The ranged read against a real HTTP server on this machine (http.server in a thread),
# through a request object shaped like the runner's (get(url, timeout=ms, headers=) ->
# status, headers, body()). Each path is one host behavior.
import http.server  # noqa: E402
import threading  # noqa: E402
import time as _time  # noqa: E402
import urllib.error  # noqa: E402
import urllib.request  # noqa: E402

COD_FILE = b"%PDF-1.4\n" + bytes(range(256)) * 40 + b"\n%%EOF\n"   # 10,256 bytes: three 4,096-byte ranges
NOT_PDF = b"<html>" + bytes(range(256)) * 40 + b"</html>"


class _StubHost(http.server.BaseHTTPRequestHandler):
    hits = {}

    def log_message(self, *a):
        pass

    def _send(self, code, body, headers, declared=None):
        self.send_response(code)
        for k, v in headers.items():
            self.send_header(k, v)
        self.send_header("Content-Length", str(len(body) if declared is None else declared))
        self.end_headers()
        self.wfile.write(body)
        self.wfile.flush()

    def do_GET(self):
        path = self.path
        n = _StubHost.hits[path] = _StubHost.hits.get(path, 0) + 1
        if path == "/forbidden.pdf":
            return self._send(403, b"no", {"Content-Type": "text/plain"})
        file = NOT_PDF if path == "/notpdf.pdf" else COD_FILE
        etag = '"v1"'
        if path.startswith("/edition") and n >= 2:
            file, etag = file.replace(b"\x41", b"\x42"), '"v2"'      # the college republished mid-read
        m = re.fullmatch(r"bytes=(\d+)-(\d+)", self.headers.get("Range") or "")
        if_range = self.headers.get("If-Range")
        if path == "/ignore.pdf" or not m or (path == "/edition200.pdf" and if_range and if_range != etag):
            return self._send(200, file, {"Content-Type": "application/pdf", "ETag": etag})
        lo, hi = int(m.group(1)), min(int(m.group(2)), len(file) - 1)
        if path == "/slow.pdf" and n >= 2:
            _time.sleep(1.5)
        body, total = file[lo:hi + 1], str(len(file))
        if path == "/star.pdf":
            total = "*"
        if path == "/badrange.pdf" and n >= 2:
            lo, hi = 0, len(body) - 1                                    # a range that starts elsewhere
        head = {"Content-Type": "application/pdf", "ETag": etag, "Content-Range": "bytes %d-%d/%s" % (lo, hi, total)}
        if path == "/drop.pdf" and n == 2:
            return self._send(206, body[:1000], head, declared=len(body))   # the transfer stops part way
        if path == "/short.pdf" and n >= 2:
            return self._send(206, body[:1000], head)                        # cleanly short of its Content-Range
        return self._send(206, body, head)


class _UrlRequest:
    """The runner's request, as urllib: proxies off, timeout in ms, the body read on return."""
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))

    def get(self, url, timeout=None, headers=None):
        req = urllib.request.Request(url, headers=headers or {})
        try:
            with self.opener.open(req, timeout=(timeout or 60000) / 1000.0) as r:
                status, hdr, body = r.status, dict(r.headers.items()), r.read()
        except urllib.error.HTTPError as e:
            status, hdr, body = e.code, dict(e.headers.items()), e.read()
        return type("Resp", (), {"status": status, "headers": hdr, "ok": 200 <= status < 300,
                                 "body": lambda self, b=body: b})()


class _StubReader:
    def __init__(self):
        self.request, self.delay, self.loads = _UrlRequest(), 4.0, 0

    def _robots_for(self, url):
        return None


_srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _StubHost)
threading.Thread(target=_srv.serve_forever, daemon=True).start()
BASE = "http://127.0.0.1:%d" % _srv.server_address[1]
_nosleep = lambda s: None  # noqa: E731


def _ranged(path, timeout_ms=30000):
    try:
        return P.fetch_ranged(_StubReader(), BASE + path, timeout_ms, size=4096, sleep=_nosleep)
    except Exception as exc:
        return {"error": "%s: %s" % (type(exc).__name__, exc)}


try:
    slept = []
    ok = P.fetch_ranged(_StubReader(), BASE + "/ok.pdf", 30000, size=4096, sleep=slept.append)
    check(ok.get("body") == COD_FILE and ok["status"] == 206 and slept == [4.0] * 3
          and ok["ranges"] == {"asked": 3, "failed": 0, "honored": True, "range_bytes": 4096, "total": len(COD_FILE),
                               "validator": '"v1"', "sha256": hashlib.sha256(COD_FILE).hexdigest()},
          "Range honored: three ranges, the polite delay before each, the total, validator and sha256 kept: %r"
          % (ok.get("ranges"),))
    ign = _ranged("/ignore.pdf")
    check(ign.get("body") == COD_FILE and ign["status"] == 200 and ign["ranges"]["honored"] is False
          and ign["ranges"]["sha256"] == hashlib.sha256(COD_FILE).hexdigest(),
          "Range ignored: the first request's 200 is the whole file, kept as it came: %r" % (ign.get("error"),))
    drop = _ranged("/drop.pdf")
    check(drop.get("body") == COD_FILE and drop["ranges"]["asked"] == 4 and drop["ranges"]["failed"] == 1,
          "a range dropped part way is asked for again from its first byte and the read completes: %r"
          % (drop.get("ranges") or drop.get("error"),))
    ed206 = _ranged("/edition206.pdf")
    ed200 = _ranged("/edition200.pdf")
    check("body" not in ed206 and "changed mid-read" in ed206["error"]
          and "body" not in ed200 and "answered 200 after" in ed200["error"],
          "a new edition mid-read fails it, by validator or by the host's If-Range 200; two are never spliced: %r %r"
          % (ed206.get("error"), ed200.get("error")))
    bad = _ranged("/badrange.pdf")
    star = _ranged("/star.pdf")
    check("body" not in bad and "when asked from 4096" in bad["error"]
          and "body" not in star and "no total" in star["error"],
          "a Content-Range that starts elsewhere, or names no total, fails the read: %r %r"
          % (bad.get("error"), star.get("error")))
    short = _ranged("/short.pdf")
    check("body" not in short and "came short" in short["error"] and _StubHost.hits["/short.pdf"] == 1 + 7,
          "a range cleanly short of its Content-Range is a failed range, retried six times in a row, then the read fails: %r"
          % (short.get("error"),))
    notpdf = _ranged("/notpdf.pdf")
    check("body" not in notpdf and "not a whole PDF" in notpdf["error"],
          "bytes that do not start %%PDF and end %%%%EOF are never a read: %r" % (notpdf.get("error"),))
    t0 = _time.monotonic()
    slow = _ranged("/slow.pdf", timeout_ms=1000)
    check("body" not in slow and "TimeoutError" in slow["error"] and _time.monotonic() - t0 < 5,
          "the read keeps to its overall deadline: %r" % (slow.get("error"),))
    check(P.fetch_ranged.__defaults__[1] == 6 and P.PDF_RANGE_RETRIES == 6,
          "the retry budget is six failures of one range in a row")
    _real_sleep = P.time.sleep
    P.time.sleep = _nosleep
    try:
        dead = P.read_pdf_ranged(_StubReader(), BASE + "/short.pdf", {}, timeout_ms=30000)
        refused = P.read_pdf_ranged(_StubReader(), BASE + "/forbidden.pdf", {}, timeout_ms=30000)
        main_refused = P.read_pdf(_StubReader(), BASE + "/forbidden.pdf", {}, timeout_ms=30000)
    finally:
        P.time.sleep = _real_sleep
    check(dead["access"] == "unreachable" and dead["pages"] == [] and "data" not in dead
          and refused["access"] == "blocked" and refused["status"] == 403 and "ranges" in refused,
          "a failed ranged read is unreachable, never ok; a refusal is blocked: %r %r"
          % (dead.get("error"), refused.get("access")))
    flagged = {"procedure": {"catalog": dict(COD_STEP, resume=True)}}
    check(C.pdf_fetch(flagged) is P.read_pdf_ranged and C.pdf_fetch({"procedure": {"catalog": COD_STEP}}) is P.read_pdf
          and C.pdf_fetch({}) is P.read_pdf and main_refused["access"] == "blocked" and "ranges" not in main_refused,
          "only a flagged college reads in ranges; an unflagged one takes main's one request, with no ranges key")
finally:
    _srv.shutdown()
check(not {"playwright", "pypdf", "pdfminer"} & set(sys.modules),
      "the ranged read's tests pulled in no runner-only dependency")

# Coursedog prints its list lines with the code unspaced ("• ABT90 - Soil Science", Hartnell's
# PDF, S409); MAP and COCI space them. Both the coarse net and the exact test read the PDF's form.
HN_LIST = ("Complete at least 3 of the following courses:\n• ABT90 - Soil Science\n"
           "• STATC1000 - Introduction to Statistics\n• ART12A - Drawing and Composition\n"
           "Total Required Credits · 60")
check(all(P.code_pattern(c) and P.code_pattern(c).search(HN_LIST) for c in ("ABT 90", "STAT C1000", "ART 12A"))
      and {P.norm_code(c) for c in ("ABT 90", "STAT C1000", "ART 12A")} <= C.page_codes(HN_LIST),
      "an unspaced code (ABT90, STATC1000, ART12A) reads as its spaced form: %r" % sorted(C.page_codes(HN_LIST)))

# Coursedog heads each program "Title - CODE", the prefix its award (Hartnell's PDF, S411). The title-and-
# codes picker sent 33 of 101 programs to the course-set pages at the back or to programs the PDF does not
# print, and 12 more to a sibling award's page. Where the catalog heads its programs so, the heading decides.
def _hn(code, title):
    return {"code": code, "title": title, "units": 3}


HN_PAGES = [
    "Biology - AS.BIO \nGeneral \nProgram Type \nA.S. Local Degree \n• BIO1 - Cells \n• BIO2 - Organisms \n"
    "• CHM1A - Chemistry \nTotal Required Credits \n60",
    "Biology for Transfer Degree (AS-T) - AST.BIO \nGeneral \n• BIO1 - Cells \n• BIO2 - Organisms \n• CHM1A - Chemistry",
    "Computer Science and Info Systems-Computer \nScience Option - AS.CISCS \nGeneral \n• CSS1 - Intro \n• CSS2A - OOP",
    "Sociology for Transfer (AA-T) - \nAAT-SOC \nGeneral \n• SOC1 - Intro \n• SOC2 - Problems",
    "Business Information Worker Level -1 - CT.BIW1 \nGeneral \n• BUS1 - Office \n• BUS2 - Files",
    "Business Information Worker Level -2 - CT.BIW2 \nGeneral \n• BUS1 - Office \n• BUS2 - Files \n• BUS3 - Data",
    "Public Health for Transfer Degree (AS-T) - AST.PH2 \nGeneral \n• HES1 - Health \n• HES2 - Justice",
    "Communication Studies 2.0 for Transfer Degree \n(AA-T) - AAT.COM2 \nGeneral \n• COM1 - Speech \n• COM2 - Groups",
    "Basic Computer Literacy - NCCT.BCL Workforce and Academic Readiness - NCCT.WAR \nGeneral \n• NCC1 - Basics",
    "Course Sets \nElectives (1-199) \n• BIO1 - Cells \n• BIO2 - Organisms \n• CHM1A - Chemistry \n• SOC1 - Intro \n"
    "• SOC2 - Problems \n• KIN1 - Movement \n• KIN2 - Fitness",
]
heads = C.pdf_code_headings(HN_PAGES)
byc = {h["code"]: h for h in heads}
check(set(byc) == {"AS.BIO", "AST.BIO", "AS.CISCS", "AAT.SOC", "CT.BIW1", "CT.BIW2", "AST.PH2", "AAT.COM2",
                   "NCCT.BCL", "NCCT.WAR"},
      "every Title - CODE heading is read, a hyphen code (AAT-SOC) as its dotted form: %r" % sorted(byc))
check(byc["AS.CISCS"]["titles"][1] == "Computer Science and Info Systems-Computer Science Option"
      and byc["AAT.SOC"]["titles"][0] == "Sociology for Transfer (AA-T)"
      and byc["NCCT.WAR"]["titles"][0] == "Workforce and Academic Readiness"
      and byc["AS.BIO"]["kind"] == "as" and byc["AAT.SOC"]["kind"] == "adt" and byc["CT.BIW1"]["kind"] == "coa",
      "a wrapped title reads with its line before, a code on the next line or after another heading reads: %r"
      % [byc[c]["titles"] for c in ("AS.CISCS", "AAT.SOC", "NCCT.WAR")])

HN_PROGS = [
    {"control_number": "03537", "title": "Biology", "award": "A.S. Degree",
     "closed_list": [_hn("BIO 1", "Cells"), _hn("BIO 2", "Organisms"), _hn("CHM 1A", "Chemistry")]},
    {"control_number": "35107", "title": "Biology", "award": "A.S. T Degree",
     "closed_list": [_hn("BIO 1", "Cells"), _hn("BIO 2", "Organisms"), _hn("CHM 1A", "Chemistry")]},
    {"control_number": "08871", "title": "Computer Science and Information Systems-Computer Science",
     "award": "A.S. Degree", "closed_list": [_hn("CSS 1", "Intro"), _hn("CSS 2A", "OOP")]},
    {"control_number": "32036", "title": "Sociology", "award": "A.A- T Degree",
     "closed_list": [_hn("SOC 1", "Intro"), _hn("SOC 2", "Problems")]},
    {"control_number": "38224", "title": "Business Information Worker Level 1",
     "award": "Certificate of Achievement requiring 8S/12Q to fewer than 16S/24Q units",
     "closed_list": [_hn("BUS 1", "Office"), _hn("BUS 2", "Files")]},
    {"control_number": "38232", "title": "Business Information Worker Level 2",
     "award": "Certificate of Achievement requiring 8S/12Q to fewer than 16S/24Q units",
     "closed_list": [_hn("BUS 1", "Office"), _hn("BUS 2", "Files"), _hn("BUS 3", "Data")]},
    {"control_number": "44729", "title": "Public Health", "award": "A.S. T Degree",
     "closed_list": [_hn("HES 1", "Health"), _hn("HES 2", "Justice")]},
    {"control_number": "35458", "title": "Public Health Science", "award": "A.S. T Degree",
     "closed_list": [_hn("HES 1", "Health"), _hn("HES 2", "Justice")]},
    {"control_number": "31146", "title": "Communication Studies", "award": "A.A- T Degree",
     "closed_list": [_hn("COM 1", "Speech"), _hn("COM 2", "Groups")]},
    {"control_number": "43620", "title": "Communication Studies 2.0", "award": "A.A- T Degree",
     "closed_list": [_hn("COM 1", "Speech"), _hn("COM 2", "Groups")]},
    {"control_number": "32981", "title": "Kinesiology", "award": "A.A- T Degree",
     "closed_list": [_hn("KIN 1", "Movement"), _hn("KIN 2", "Fitness")]},
    {"control_number": "18353", "title": "Sociology", "award": "A.A. Degree",
     "closed_list": [_hn("SOC 1", "Intro"), _hn("SOC 2", "Problems")]},
]
coded = C.pdf_code_assign(HN_PROGS, HN_PAGES)
got = {cn: (h or {}).get("code") for cn, h in coded.items()}
check(got["03537"] == "AS.BIO" and got["35107"] == "AST.BIO" and got["32036"] == "AAT.SOC"
      and got["08871"] == "AS.CISCS",
      "a program reads from the heading naming its title and award, never its sibling award's: %r" % got)
check(got["38224"] == "CT.BIW1" and got["38232"] == "CT.BIW2",
      "Level -1 and Level -2 are two levels: %r" % [got["38224"], got["38232"]])
check(got["44729"] == "AST.PH2" and got["35458"] is None and got["31146"] == got["43620"] == "AAT.COM2",
      "a heading goes to the programs it names most fully, ties sharing it: %r"
      % [got["44729"], got["35458"], got["31146"], got["43620"]])
check(got["32981"] is None and got["18353"] is None,
      "a program no heading names (Kinesiology, an A.A. the PDF prints only as an A.A.-T) reads from no page, "
      "never the course-set pages: %r" % [got["32981"], got["18353"]])
hn_bio = C.pdf_best("hn.pdf", HN_PAGES, HN_PROGS[1], HN_PROGS[1]["closed_list"], "pypdf", coded["35107"])
check(hn_bio["pages"][0] == 2 and hn_bio["named"] and hn_bio["coverage"] == 1.0
      and hn_bio["url"] == "hn.pdf#page=2",
      "the run opens on the heading's page: %r" % hn_bio["pages"])
check(C.pdf_code_assign(HN_PROGS * 3, HN_PAGES[:2]) is None,
      "a catalog that heads few programs with a code is read as before")

# SmartCatalog (Crafton Hills, Taft; page reads 39090262960 and 39090533458, S411): no sitemap, and each level of the
# catalog sits beneath the one above it with no closing slash: index, subject or group, program.
SC = "https://craftonhills.smartcatalogiq.com/en/2026-2027/catalog"
sc_kids = C.child_pages(C.child_base(SC + "/credit-programs", "smartcatalog"),
                        [{"href": SC + "/credit-programs/accounting-acct"}, {"href": SC + "/credit-courses/acct-accounting"},
                         {"href": SC + "/what-are-your-options"}, {"href": SC + "/credit-programs"}], SC)
sc_prog = C.child_pages(C.child_base(SC + "/credit-programs/accounting-acct", "smartcatalog"),
                        [{"href": SC + "/credit-programs/accounting-acct/accounting-associate-of-arts-degree"},
                         {"href": SC + "/credit-programs"}], SC)
check(sc_kids == [SC + "/credit-programs/accounting-acct"]
      and sc_prog == [SC + "/credit-programs/accounting-acct/accounting-associate-of-arts-degree"],
      "a SmartCatalog page's children are read beneath its address, never its course pages: %r" % [sc_kids, sc_prog])
check(C.child_pages(C.child_base(SC + "/credit-programs", None), [{"href": SC + "/credit-programs/accounting-acct"}], SC) == []
      and C.child_base(SC + "/credit-programs", "courseleaf") == SC + "/credit-programs",
      "another platform's page without a closing slash still reads no children")

# Coursedog (Merced; page reads 39089955502 and 39090533458, S411; reader S414): the program search's own
# call names 20 of 191 programs, so the reader asks the same address with its page moved, and reads each
# program's Requisites tab under a heading naming the program and its award in words.
CD_CALL = ("https://app.coursedog.com/api/v1/cm/merced_colleague_ethos/programs/search/%24filters"
           "?catalogId=QTM2GIg9kimBOfyC8Dbb&skip=0&limit=20&sortBy=catalogDisplayName%2Cname"
           "&columns=name%2Ccode")
moved = C.cd_search_url(CD_CALL, 100, 100)
check("skip=100" in moved and "limit=100" in moved and "limit=20" not in moved
      and "catalogId=QTM2GIg9kimBOfyC8Dbb" in moved and "sortBy=catalogDisplayName%2Cname" in moved
      and moved.startswith("https://app.coursedog.com/api/v1/cm/merced_colleague_ethos/programs/search/%24filters?"),
      "the search's page moves and the rest of its address stays as the page asked: %r" % moved)
cd_rows = C.cd_programs({"listLength": 3, "data": [
    {"code": "05000.AA", "name": "Accounting (AA)", "catalogDisplayName": "", "status": "Active"},
    {"code": "", "programGroupId": "13012.CT", "name": "Administration in Early Childhood Education (CT)"},
    {"code": "99999.AA", "name": "Retired (AA)", "status": "Inactive"}]})
check(cd_rows == [{"code": "05000.AA", "name": "Accounting (AA)"},
                  {"code": "13012.CT", "name": "Administration in Early Childhood Education (CT)"}],
      "the search's active programs by code and name: %r" % cd_rows)
CD_BODY = ("05000.AA - Accounting (AA) · Download as PDF · Accounting · Program Overview · Requisites · "
           "Accounting (AA) (Total Credits 30.0 - 30.0) · All of the following · Required\n"
           "ACTG04A Financial Accounting (Total Credits 4.0 - 4.0)\nACTG04B Managerial Accounting (Total Credits 4.0 - 4.0)\n"
           "AOM30 Introduction To Computer Applications (Total Credits 3.0 - 3.0)\nBUS18A Business Law (Total Credits 4.0 - 4.0)\n"
           "MATH-10 Elementary Statistics (Total Credits 3.0 - 3.0)")
cd_got = {"url": "https://catalog.mccd.edu/programs/05000.AA/requisites-ojrrt",
          "final_url": "https://catalog.mccd.edu/programs/05000.AA/requisites-ojrrt",
          "title": "05000.AA Program | Merced College Catalog", "body": CD_BODY, "content": CD_BODY}
cd_aa = C.cd_page(cd_got, {"code": "05000.AA", "name": "Accounting (AA)"})
cd_ct = C.cd_page(dict(cd_got, url=cd_got["url"].replace(".AA", ".CT"), final_url=cd_got["url"].replace(".AA", ".CT"),
                       body=CD_BODY.replace("(AA)", "(CT)"), content=CD_BODY.replace("(AA)", "(CT)")),
                  {"code": "05000.CT", "name": "Accounting (CT)"})
check({"ACTG4A", "ACTG4B", "AOM30", "BUS18A", "MATH10"} <= cd_aa["codes"],
      "the net reads Coursedog's run-together codes (ACTG04A, MATH-10): %r" % sorted(cd_aa["codes"]))
cd_courses = [{"code": c} for c in ("ACTG 4A", "ACTG 4B", "AOM 30", "BUS 18A", "MATH 10")]
cd_prog_aa = {"control_number": "1", "title": "Accounting", "award": "A.A. Degree", "closed_list": cd_courses}
cd_prog_ct = {"control_number": "2", "title": "Accounting", "award": "Certificate of Achievement 18 to < 30 semester units",
              "closed_list": cd_courses}
cd_given = C.assign([cd_prog_aa, cd_prog_ct], [cd_ct, cd_aa])
check((cd_given["1"]["best"] or {}).get("url", "").endswith("05000.AA/requisites-ojrrt")
      and (cd_given["2"]["best"] or {}).get("url", "").endswith("05000.CT/requisites-ojrrt"),
      "an A.A. and its certificate naming the same courses each read their own tab: %r"
      % [(cd_given[k]["best"] or {}).get("url") for k in ("1", "2")])
# Hartnell's vendor-hosted catalog names the tab Requirements and prints one total at the foot
# (page reads 39853502958 and 39891644835, S449 and S451).
check(bool(C.CD_REQUISITES.search("Requirements")) and bool(C.CD_REQUISITES.search(" Requisites "))
      and not C.CD_REQUISITES.search("Program Requirements") and not C.CD_REQUISITES.search("Required Core"),
      "the Coursedog tab is known as Requisites or Requirements, never a heading inside the tab")
check(bool(C.CD_TOTAL.search("Total Required Credits\n60")) and bool(C.CD_TOTAL.search("(Total Credits 4.0 - 4.0)"))
      and not C.CD_TOTAL.search("Total Units 60"),
      "a direct tab read is trusted on either catalog's total line")
HN_BODY = ("Administration of Justice for Transfer (AS-T) - AST.ADJ\nRequirements\nRequired Core\n"
           "Complete ALL of the following Courses:\nADJ1: Introduction to Administration of Justice\n"
           "ADJ3: Concepts of Criminal Law\nMajor Electives - List A\nComplete at least 2 of the following Courses:\n"
           "ADJ5: Criminal Court Process\nSTATC1000: Introduction to Statistics\nTotal Required Credits\n60")
hn = C.cd_page({"url": "https://hartnell.catalog.prod.coursedog.com/programs/AST.ADJ/requirements-ipyf8",
                "final_url": "https://hartnell.catalog.prod.coursedog.com/programs/AST.ADJ/requirements-ipyf8",
                "title": "AST.ADJ Program | Hartnell College Catalog", "body": HN_BODY, "content": HN_BODY},
               {"code": "AST.ADJ", "name": "Administration of Justice for Transfer (AS-T)"})
check({"ADJ1", "ADJ3", "ADJ5", "STATC1000"} <= hn["codes"],
      "the net reads Hartnell's run-together codes with a colon after them: %r" % sorted(hn["codes"]))
check(C.cd_award_words("Agriculture Business (AST)") == "associate in science for transfer"
      and C.cd_award_words("Adult Literacy (NC)").startswith("noncredit") and C.cd_award_words("Accounting") == ""
      and C.cd_award_words("Administration of Justice for Transfer (AS-T)") == "associate in science for transfer",
      "a program's letters name its award in words")
# The code's letters name the award (S456): Hartnell's site read filed Biology A.S. 03537 from
# "Biology for Transfer Degree (AS-T) - AST.BIO" (and Psychology A.A. 18353, Spanish A.A. 19518,
# Administration of Justice A.S. 03585 from AAT/AST tabs; two certificates from AS tabs), since
# "associate in science for transfer" names an A.S. too. A tab whose code names another award is
# no candidate; an award the codes cannot name reads as before.
check(C.cd_code_kind("AST.ADJ") == "adt" and C.cd_code_kind("AAT.PSY") == "adt" and C.cd_code_kind("AS.EGN") == "as"
      and C.cd_code_kind("CT.NVN") == "coa" and C.cd_code_kind("NCCT.BCL") == "noncredit" and C.cd_code_kind("BS.RC") == "bs"
      and C.cd_code_kind("05000.AA") == "aa" and C.cd_code_kind("13012.CT") == "coa" and C.cd_code_kind("AAT-SOC") == "adt"
      and C.cd_code_kind("12345") is None and C.cd_code_kind(None) is None,
      "a Coursedog code's letters name its award, as a prefix or a suffix, or none")
check(hn["code_kind"] == "adt" and hn["code"] == "AST.ADJ", "a Coursedog tab carries its code's award kind")
# Glendale's codes, as its program search names them (capture run 43355259728, S645): a transfer degree's
# letters carry a hyphen, and a space may stand beside them. "AS-T ADMJ" is "Administration of Justice -
# Associate in Science for Transfer"; read as before it named an A.S.
GL_KINDS = {"AS-T ADMJ": "adt", "AA-T ANTHR": "adt", "ENGL AA-T": "adt", "BIO AS-T": "adt", "KIN AAT": "adt",
            "PSYCH- AAT": "adt", "ECON-AAT": "adt", "BA2.0-AST": "adt", "ACCTG-AS": "as", "PSAST - AS": "as",
            "ACCTG-C": None, "NCAMA": None, "ADAST-AS": "as"}
gl_read = {c: C.cd_code_kind(c) for c in GL_KINDS}
check(gl_read == GL_KINDS, "Glendale's hyphenated transfer letters name the transfer degree: %r" % gl_read)
check(C.cd_code_kind("05000.AA") == "aa" and C.cd_code_kind("AST.BIO") == "adt" and C.cd_code_kind("AS.EGN") == "as",
      "Merced's and Hartnell's codes read as before")
# The account a Coursedog capture files when no program page answers (S645): the program addresses the
# catalog's own index links to, and the first overviews that miss, each with what it answered.
gl_rows = C.cd_programs({"data": [{"code": "ACCTG-AS", "programGroupId": "x7Kq2", "name": "Accounting - Associate of Science"},
                                  {"code": "NCAMA", "programGroupId": "NCAMA", "name": "NCAMA"}]})
check(gl_rows == [{"code": "ACCTG-AS", "name": "Accounting - Associate of Science", "group": "x7Kq2"},
                  {"code": "NCAMA", "name": "NCAMA"}],
      "a program group id that differs from the code is kept beside it: %r" % gl_rows)
gl_links = C.cd_index_links({"links": [
    {"text": "Programs", "href": "https://catalog.glendale.edu/programs"},
    {"text": "Accounting - Associate of Science", "href": "https://catalog.glendale.edu/programs/x7Kq2"},
    {"text": "Accounting - Associate of Science", "href": "https://catalog.glendale.edu/programs/x7Kq2"},
    {"text": "Courses", "href": "https://catalog.glendale.edu/courses/ACCTG101"},
    {"text": "Elsewhere", "href": "https://www.glendale.edu/programs/x"}]}, "https://catalog.glendale.edu")
check(gl_links == [{"text": "Accounting - Associate of Science", "href": "https://catalog.glendale.edu/programs/x7Kq2"}],
      "the index's program addresses: one each, under the catalog's own /programs/: %r" % gl_links)
gl_over = {"url": "https://catalog.glendale.edu/programs/ACCTG-AS", "status": 200, "access": "ok",
           "final_url": "https://catalog.glendale.edu/programs/ACCTG-AS", "title": "Glendale Community College Catalog",
           "h1": "", "body": "Page not found\n  We could not find the page you were looking for. " + "x" * 400,
           "links": [{"text": "Program Requirements", "href": "https://catalog.glendale.edu/programs/ACCTG-AS/program-requirements"},
                     {"text": "Home", "href": "https://catalog.glendale.edu/"}],
           "clickables": ["Overview", "Program Requirements"], "tabPanels": []}
gl_info: dict = {}
for code in ("A", "B", "C", "D", "E", "F", "G"):
    C.cd_note_miss(gl_info, code, gl_over)
C.cd_note_miss(gl_info, "H", {"access": "unreachable", "status": None, "error": "Timeout 30000ms exceeded."})
gl_acc = gl_info["miss_pages"][0]
check(gl_info["miss_answers"] == {"ok 200": 7, "unreachable None": 1} and len(gl_info["miss_pages"]) == C.CD_MISS_KEEP + 1
      and gl_info["miss_pages"][-1]["code"] == "H",
      "every miss is counted by what it answered; the first few and the first of each other answer are kept in full: %r"
      % gl_info.get("miss_answers"))
# Glendale's second capture (run 43361595138, S645): each overview that answered showed the tabs "Overview ·
# Completion Requirements · Program Learning Outcomes", and the 50 that answered 405 and the one 404 are as many
# as its codes carrying a mark beyond letters, digits and a hyphen (51).
check(bool(C.CD_REQUISITES.search("Completion Requirements")) and not C.CD_REQUISITES.search("Program Learning Outcomes")
      and not C.CD_REQUISITES.search("NCAMA - Administrative Medical Assistant"),
      "Glendale's Completion Requirements tab is the program's list")
GL_ROOT = "https://catalog.glendale.edu"
check(C.cd_href_code(GL_ROOT + "/programs/AS-T%20ADMJ", GL_ROOT) == "AS-T ADMJ"
      and C.cd_href_code(GL_ROOT + "/programs/AD%26D-AS/", GL_ROOT) == "AD&D-AS"
      and C.cd_href_code(GL_ROOT + "/programs/E%2FSB-AS", GL_ROOT) == "E/SB-AS"
      and C.cd_href_code("https://www.glendale.edu/programs/X", GL_ROOT) is None,
      "an index link names its program's code, unescaped")
gl_hrefs = C.cd_index_hrefs([{"href": GL_ROOT + "/programs/NCAMA"}, {"href": GL_ROOT + "/programs/AS-T%20ADMJ"},
                             {"href": GL_ROOT + "/programs/E%2FSB-AS"}, {"href": GL_ROOT + "/programs/OTHER"}],
                            GL_ROOT, ["NCAMA", "AS-T ADMJ", "E/SB-AS", "ACCTG-C"])
check(gl_hrefs == {"NCAMA": GL_ROOT + "/programs/NCAMA", "AS-T ADMJ": GL_ROOT + "/programs/AS-T%20ADMJ",
                   "E/SB-AS": GL_ROOT + "/programs/E%2FSB-AS"},
      "each code takes the index's own address where the index links it, and only then: %r" % gl_hrefs)
check(bool(C.CD_CODE_MARK.search("AS-T ADMJ")) and bool(C.CD_CODE_MARK.search("BA2.0-AST"))
      and not C.CD_CODE_MARK.search("ACCTG-AS") and not C.CD_CODE_MARK.search("NCAMA"),
      "a code with a mark beyond letters, digits and a hyphen is told apart")
check(gl_acc["text"].startswith("Page not found We could not find") and len(gl_acc["text"]) == 200
      and gl_acc["program_link_texts"] == ["Program Requirements"] and gl_acc["clickables"] == ["Overview", "Program Requirements"]
      and gl_acc["status"] == 200 and gl_acc["final_url"].endswith("/programs/ACCTG-AS"),
      "a missed overview files its status, address, first 200 characters and the tab names it showed: %r" % gl_acc)
hn_courses = [{"code": c} for c in ("ADJ 1", "ADJ 3", "ADJ 5", "STATC 1000")]
hn_adt = {"control_number": "31971", "title": "Administration of Justice", "award": "A.S. T Degree", "closed_list": hn_courses}
hn_as = {"control_number": "03585", "title": "Administration of Justice", "award": "A.S. Degree", "closed_list": hn_courses}
hn_ct = {"control_number": "21450", "title": "Administration of Justice",
         "award": "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units", "closed_list": hn_courses}
hn_other = {"control_number": "9", "title": "Administration of Justice", "award": "Certificate of Competency", "closed_list": hn_courses}
hn_given = C.assign([hn_adt, hn_as, hn_ct, hn_other], [hn])
check((hn_given["31971"]["best"] or {}).get("url", "").endswith("AST.ADJ/requirements-ipyf8")
      and hn_given["03585"]["best"] is None and hn_given["21450"]["best"] is None,
      "an AST tab goes to the A.S.-T alone; the local A.S. and the certificate read no page from it: %r"
      % {k: (v["best"] or {}).get("url") for k, v in hn_given.items()})
check(C.candidates(hn_as, [hn]) == [] and len(C.candidates(hn_adt, [hn])) == 1 and len(C.candidates(hn_other, [hn])) == 1,
      "the gate reads the code's letters; an award the codes cannot name is gated by nothing")

# A short function word between the spelled words (S457): Sierra's ESL department page heads
# "English as a Second Language Intermediate-High Oral Skills" then "Noncredit Certificate of
# Competency" where the state names "ESL Intermediate-High Oral Skills" (page read 39990920770),
# so the two ESL noncredit certificates lost the page to a sibling that took it on coverage alone.
esl_tokens = C.section_tokens("ESL Intermediate-High Writing and Reading Skills")
check(C.with_acronyms("english as a second language intermediate-high writing and reading skills", esl_tokens)
      == "esl intermediate-high writing and reading skills"
      and C.with_acronyms("intro to cybersecurity", ["it", "cybersecurity"]) == "intro to cybersecurity",
      "with_acronyms skips a short function word between the spelled words, and still never reads intro to as IT")
esl_text = ("Degrees/Certificates\nNoncredit Certificates\nACE - Advanced Certificate for ESL\n"
            "ESL Intermediate-High Oral Skills\nESL Intermediate-High Writing and Reading Skills\n"
            "ACE - Advanced Certificate for ESL Noncredit\nNoncredit Certificate of Competency\nRequired Courses:\n"
            "ESL 0840C\tAdvanced Reading and Writing\t0\nESL 0840L\tAcademic Listening and Speaking\t0\n"
            "ESL 0842G\tAcademic Grammar and Editing\t0\nTotal Units\t0\n"
            "English as a Second Language Intermediate-High Oral Skills\nNoncredit Certificate of Competency\n"
            "Required Courses:\nESL 0830O\tIntermediate-High Integrated Listening, Speaking, and Vocabulary\t0\n"
            "ESL 0832G\tIntermediate-High Grammar\t0\nESL 0822G\tIntermediate Grammar\t0\nTotal Units\t0\n"
            "English as a Second Language Intermediate-High Writing and Reading Skills\nNoncredit Certificate of Competency\n"
            "Required Courses\nESL 0830C\tIntermediate-High Integrated Writing and Reading\t0\nOptional Recommended Electives:\n"
            "ESL 0810C\nNovice-High Integrated Writing and Reading\nESL 0820C\nIntermediate Integrated Writing and Reading\nTotal Units\t0\n")
esl_wr = {"control_number": "38991", "title": "ESL Intermediate-High Writing and Reading Skills", "award": "Noncredit program",
          "closed_list": [{"code": "ESL0830C"}, {"code": "ESL 0810C"}, {"code": "ESL 0820C"}]}
esl_or = {"control_number": "38990", "title": "ESL Intermediate-High Oral Skills", "award": "Noncredit program",
          "closed_list": [{"code": "ESL 0830O"}, {"code": "ESL 0832G"}, {"code": "ESL 0822G"}]}
esl_ace = {"control_number": "44028", "title": "ACE - Advanced ESL", "award": "Noncredit program",
           "closed_list": [{"code": "ESL 0840C"}, {"code": "ESL 0840L"}, {"code": "ESL 0842G"}]}
check(C.section_match(esl_text, esl_wr)[1] == "esl intermediate-high writing and reading skills noncredit certificate of competency"
      and C.section_match(esl_text, esl_or)[1] == "esl intermediate-high oral skills noncredit certificate of competency"
      and C.section_match(esl_text, esl_ace)[1] == "ace - advanced certificate for esl noncredit",
      "each ESL noncredit certificate reads its own two-line heading, the department spelled out: %r"
      % [C.section_match(esl_text, p)[1] for p in (esl_wr, esl_or, esl_ace)])
esl_page = {"url": "https://catalog.sierracollege.edu/departments/english-second-language/", "h1": "English as a Second Language",
            "title": "English as a Second Language | Sierra College Catalog", "body": esl_text, "content": esl_text,
            "got": {"body": esl_text, "content": esl_text, "h1": "English as a Second Language"}, "codes": C.page_codes(esl_text)}
esl_given = C.assign([esl_or, esl_wr, esl_ace], [esl_page])
check(all(((esl_given[k]["best"] or {}).get("label") or {}).get("section") == "noncredit" and not esl_given[k]["lost"]
          for k in ("38990", "38991", "44028")),
      "the three ESL noncredit certificates each take the department page by their own section: %r"
      % {k: ((v["best"] or {}).get("label") or {}).get("section_line") for k, v in esl_given.items()})

# ── a Coursedog catalog reads from its site (S449, default since S451) ─────
# Hartnell's procedure step names its whole-catalog PDF (S410), which prints 79
# program codes where the site's program search lists 100 (S411). Read by its site
# the capture found 96 of 112 where the PDF found 73 (run 39892327918), so the
# site is the default on a platform whose site reader exists, and route=pdf keeps
# the PDF step for one run; on any other platform the route changes nothing.
check(C.prefer_site("coursedog", "site") and C.prefer_site("coursedog", "") and C.prefer_site("coursedog", None),
      "a Coursedog catalog reads from its site by default")
check(not C.prefer_site("coursedog", "pdf") and not C.prefer_site("coursedog", " PDF "),
      "route=pdf keeps the PDF procedure step for one run")
check(not C.prefer_site("courseleaf", "site") and not C.prefer_site(None, "site") and not C.prefer_site("courseleaf", None),
      "the route on another platform changes nothing")

# A noncredit program's section on a department page (Sierra Business, page read 39964750956,
# S456): the heading line then "Noncredit Certificate of Completion", its courses listed at 0
# units. SECTION_AWARD read no noncredit heading, so Entrepreneurship for Makers 37810 read
# no page though candidates() took the page at coverage 1.0.
NC_TEXT = ("Innovation and Entrepreneurship\nSkills Certificate\nRequired Courses\nBUS 0241\tInnovation Concepts\t3\n"
           "Total Units\t9\nEntrepreneurship for Makers\nNoncredit Certificate of Completion\n"
           "This certificate is for existing and potential entrepreneurs with a focus on makers.\nRequired Courses\n"
           "Course List\nCode\tTitle\tUnits\nBI 0804\tRapid Prototyping for Product Design\t0\n"
           "BUS 0841\tInnovation Concepts for Starting a Small Business\t0\nBUS 0842\tEntrepreneurship - Small Business Management\t0\n")
nc_prog = {"control_number": "37810", "title": "Entrepreneurship for Makers", "award": "Noncredit program",
           "closed_list": [{"code": c} for c in ("BI 804", "BUS 841", "BUS 842")]}
nc_kind, nc_head, nc_fit = C.section_match(NC_TEXT, nc_prog, 0.0)
check(nc_kind == "noncredit" and "entrepreneurship for makers" in (nc_head or "") and nc_fit > 0,
      "a department page heads a noncredit program's section with its title then 'Noncredit Certificate of Completion': %r"
      % ((nc_kind, nc_head, nc_fit),))
check(C.section_match(NC_TEXT, dict(nc_prog, award="Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units"), 0.0)[0] is None,
      "a noncredit section is no certificate of achievement's")

# De Anza's 2026-2027 eLumen catalog packs each code in a fix-code cell (page read 43044618275); the
# page's script shows ACCT 1A, and the content call must read it the same way or no course is counted.
DA = ('<table class="program-group table"><tbody>'
      '<tr class="tr-course"><td class="fix-code">ACCTD001A</td><td class="course-name">Financial Accounting I</td><td class="units">5</td></tr>'
      '<tr class="tr-course"><td class="fix-code">ACCTD01AH</td><td class="course-name">Financial Accounting I - HONORS</td></tr>'
      '<tr><td class="fix-code">ACCTD090.</td><td>AI in Accounting</td></tr>'
      '<tr><td class="fix-code">ACCTD105.</td><td>Basic Financial Accounting Procedures</td></tr>'
      '<tr><td class="fix-code">BUSD018.</td><td>Business Law I</td></tr>'
      '<tr><td class="fix-code">MUSID003A</td><td>Comprehensive Musicianship</td></tr>'
      '<tr><td class="fix-code">ACCTD87AI</td><td>Computerized Accounting Programs I</td></tr>'
      '<tr><td class="fix-code">HORT 001 F</td><td>a code printed with its spaces</td></tr>'
      '<tr><td class="fix-code">MATH C1000</td><td>a common course number</td></tr>'
      '<tr><td class="course-name">ACCTD001A in prose outside a code cell</td></tr></tbody></table>')
da_text = C.el_text(DA, True)
for want in ("ACCT 1A", "ACCT 1AH", "ACCT 90", "ACCT 105", "BUS 18", "MUSI 3A", "ACCT 87AI"):
    check(re.search(r"(?m)^%s " % re.escape(want), da_text), "a packed fix-code cell reads %s: %r" % (want, da_text[:300]))
check("HORT 001 F" in da_text and "MATH C1000" in da_text, "a code printed with its space is left as printed")
check("ACCTD001A in prose" in da_text, "only a fix-code cell is rewritten")
check(C.el_fix_codes(json.dumps({"html": DA})).count("ACCT 1A<") == 1, "the cell is rewritten inside a publish call's JSON too")
da_prog = C.with_renumbers([{"closed_list": [{"code": c} for c in ("ACCT 001A", "ACCT 01AH", "ACCT 090", "ACCT 105", "BUS 018", "MUSI 003A")]}], {})[0]
check(C.net_hits(da_prog["closed_list"], C.page_codes(da_text)) == 6,
      "the state file's ACCT 001A, ACCT 01AH and BUS 018 are counted on the page: %r" % (sorted(C.page_codes(da_text)),))
check(C.net_hits(da_prog["closed_list"], C.page_codes(C.cq_text(DA))) == 0, "and none was counted before the cell was read as shown")
# S638 (extraction 43056325121): the subject is a fixed-width field that keeps its spaces and slash, so C D,
# E S and F/TV stayed packed and 23 records failed as invented; a number whose stop the cell drops is 3 digits.
DA2 = ('<table><tbody><tr><td class="fix-code">C DD010G</td><td>x</td></tr>'
       '<tr><td class="fix-code">E SD001.</td><td>x</td></tr>'
       '<tr><td class="fix-code">F/TVD02AH</td><td>x</td></tr>'
       '<tr><td class="fix-code">F/TVD020</td><td>x</td></tr>'
       '<tr><td class="fix-code">MATH C1000</td><td>x</td></tr></tbody></table>')
da2 = C.el_text(DA2, True)
for want in ("C D 10G", "E S 1", "F/TV 2AH", "F/TV 20"):
    check(re.search(r"(?m)^%s " % re.escape(want), da2), "a packed subject with a space or slash reads %s: %r" % (want, da2[:200]))
check("MATH C1000" in da2, "a common course number is still left as printed")
import _program_requirements_score as SC  # noqa: E402
_listed = {"CD10G": 3.0, "ES1": 4.0, "FTV2AH": 4.0, "ACCT1A": 5.0}
check([SC.listed_key(c, _listed, True) for c in ("C DD010G", "E SD001.", "F/TVD02AH", "ACCTD001A")] == ["CD10G", "ES1", "FTV2AH", "ACCT1A"],
      "the scorer reads a record's packed code as the listed course it names")
check(SC.listed_key("ESD6", {"ES6": 4.0}, True) == "ESD6" and SC.listed_key("BUSD018.", {"BUS9": 4.0}, True) not in {"BUS9", "BUS18"},
      "and only when the state's file lists that course")
_sc = SC.score({"program": {"total_units": {"min": 3, "max": 3}},
                "blocks": [{"name": "Required", "rule": "all", "courses": [{"code": "C DD010G", "units": 3}]}]},
               [{"code": "C D 10G", "units": 3}], text="Total 3 units", packed=True)
check(_sc["invented"]["pass"] and _sc["coverage"]["pass"], "a packed code is neither invented nor its course missing: %r" % (_sc["invented"],))
# Review of #3109: the unpacking is De Anza's alone. Other eLumen colleges keep plain zero-filled codes in the same
# cell (Lemoore AOJ001, Modesto AG249), and a looser reading cut them to AO 1 and A 249.
PLAIN = "<table><tbody>%s</tbody></table>" % "".join(
    '<tr><td class="fix-code">%s</td><td>x</td></tr>' % c for c in ("AOJ001", "AG249", "BUS510", "ADJU201"))
for got in (C.el_text(PLAIN), C.el_text(PLAIN, True)):
    for c in ("AOJ001", "AG249", "BUS510", "ADJU201"):
        check(re.search(r"(?m)^%s\b" % c, got), "a plain code in a fix-code cell comes through as printed (%s): %r" % (c, got[:200]))
check("C DD010G" in C.el_text(DA2) and "ACCTD001A" in C.el_text(DA), "a host that packs no codes reads the cell as given")
check(C.el_packed_host("https://deanza.elumenapp.com/catalog/2026-2027")
      and not C.el_packed_host("https://lemoore.elumenapp.com/catalog/2026-2027"),
      "De Anza's host packs its codes; another eLumen host does not")
_lem = {"program": {"total_units": {"min": 3, "max": 3}},
        "blocks": [{"name": "Required", "rule": "all", "courses": [{"code": "ENGR025", "units": 3}]}]}
check(not SC.score(_lem, [{"code": "ENG 25", "units": 3}], text="Total 3 units")["invented"]["pass"]
      and not SC.score(_lem, [{"code": "ENG 25", "units": 3}], text="Total 3 units", packed=True)["invented"]["pass"],
      "at Lemoore, ENGR025 is no ENG 25: still invented, with or without the packed reading")
check(not SC.score({"program": {"total_units": {"min": 3, "max": 3}},
                    "blocks": [{"name": "R", "rule": "all", "courses": [{"code": "C DD010G", "units": 3}]}]},
                   [{"code": "C D 10G", "units": 3}], text="Total 3 units")["invented"]["pass"],
      "a college whose entry names no packed_codes reads no packed code")
import _program_requirements_reconcile as RC  # noqa: E402
check(RC.packed_codes("De Anza College") and not RC.packed_codes("Lemoore College"), "De Anza's entry names packed_codes")

# ── S639: a renumbered edition, and a department's list of its awards ─────────────────────────
# American River's 2026-11-06 edition is 4 pages shorter (998 to 994). Run 43134279776 sent 154
# moved programs to the model for $12.99, 132 with the same codes and coverage; and it opens each
# department on a page listing its awards, whose lines took 89 picks (31 before) and left 22
# records that passed placing nothing. Page shapes from the run's filed opens and source titles.
AR_LIST = ("A.A.-T. in Art History\nA.A.-T. in Studio Art\nA.A. in Art\nFigure Study Certificate\n"
           "Freelance Photography Certificate\nGallery Management Certificate\nSculpture Certificate\n"
           "Division Dean: Ryan Jenkins\nDepartment Chair: Lisa Hall\nThe Art Department offers the following programs.")
AR_SIBLING = ("A.A.-T. in Studio Art\nThe Associate in Arts in Studio Art for Transfer degree prepares students.\n"
              "Course Code Course Title Units\nART 300 Introduction to Drawing (3)\nART 370 Beginning Sculpture (3)\n"
              "ART 371 Intermediate Sculpture (3)\nART 372 Figure Sculpture (3)\nTotal Units: 24")
AR_OWN = ("Sculpture Certificate\nThis certificate develops a student's skills in sculpture across materials.\n"
          "Course Code Course Title Units\nART 300 Introduction to Drawing (3)\nART 370 Beginning Sculpture (3)\n"
          "ART 371 Intermediate Sculpture (3)\nART 372 Figure Sculpture (3)\nTotal Units: 12")
AR_COURSES = [{"code": c} for c in ("ART 300", "ART 370", "ART 371", "ART 372")]
sculpt = {"title": "Sculpture", "award": "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units",
          "control_number": "44962"}
lines = AR_LIST.split("\n")
check(C.pdf_award_list_lines(lines) == set(range(7)),
      "a department's seven award titles in a row read as a list; its Dean line ends it: %r"
      % sorted(C.pdf_award_list_lines(lines)))
check(not C.pdf_award_list_lines(AR_OWN.split("\n")) and not C.pdf_award_list_lines(
      ["A.A. in Real Estate", "This degree prepares students for a career in real estate sales."]),
      "a program's own heading, one award line above its prose, is no list")
check(C.pdf_award_list_lines(["As in the fall term the college", "offers a degree", "and a certificate"]) == set(),
      "a sentence that opens 'As in' and lines that close on lower-case 'degree' and 'certificate' are no list")
# S640: the closing word must open on a capital. Three short prose lines ending lower-case are no list;
# the same titles in capitals, or with the fi ligature College of the Desert's pypdf text prints, are one.
check(C.pdf_award_list_lines(["Students may earn a degree", "offers the degree", "and a certificate"]) == set(),
      "three lower-case prose lines closing on 'degree' or 'certificate' are no list, whatever the run's length")
check(C.pdf_award_list_lines(["ACCOUNTING CERTIFICATE OF ACHIEVEMENT", "BOOKKEEPING CERTIFICATE",
                              "PAYROLL DEGREE"]) == {0, 1, 2},
      "award titles printed in capitals are a list")
cod_list = ["Arborist Technician Certi\ufb01cate of Achievement", "Environmental Horticulture Certi\ufb01cate of Achievement",
            "Landscape Management Certi\ufb01cate of Achievement", "Turfgrass Management Certi\ufb01cate of Achievement"]
check(C.pdf_award_list_lines(cod_list) == {0, 1, 2, 3},
      "a ligature 'Certi\ufb01cate' (College of the Desert's pypdf text) is folded to 'Certificate' before matching")
ar_pages = [AR_LIST, AR_SIBLING, AR_SIBLING.replace("Studio Art", "Art"), "Photography courses only", AR_OWN]
pick = C.pdf_best("https://arc.example/arc-catalog-26-27.pdf", ar_pages, sculpt, AR_COURSES, "pypdf")
check(pick and pick["pages"][0] == 5 and pick["text"].startswith("[page 5]\nSculpture Certificate"),
      "the certificate is read from its own section, not from the department's list whose window holds a "
      "sibling's course table: %r" % (pick and pick["pages"]))
check(C.pdf_heading(AR_LIST, sculpt)[2] >= 0 and C.pdf_heading(AR_LIST, sculpt, skip_lists=True)[2] == -1,
      "the list names the certificate as fully as a heading would; passing over it, the page has no heading")
# The program's own heading directly under the list, on a page naming none of its courses; its table opens the next page.
under = AR_LIST + "\nSculpture Certificate\nThis certificate develops a student's skills in sculpture across materials."
under_at = C.pdf_heading(under, sculpt, skip_lists=True)[2]
check(under_at == under.index("\nSculpture Certificate\nThis") + 1,
      "a title repeated below the list is the section's own heading, and it is the one read")
tbl = "Course Code Course Title Units\n" + "\n".join(AR_OWN.split("\n")[3:])
pick2 = C.pdf_best("https://arc.example/c.pdf", [AR_SIBLING.replace("ART 3", "ART 9"), under, tbl], sculpt, AR_COURSES, "pypdf")
check(pick2 and pick2["pages"][:2] == [2, 3] and "Sculpture Certificate\nThis certificate" in pick2["text"],
      "a real heading directly under a list, its courses on the next page, is still picked: %r" % (pick2 and pick2["pages"]))
nolist = "Gallery Management Certificate\nSculpture Certificate\nDean: Ryan Jenkins"
check(not C.pdf_award_list_lines(nolist.split("\n")), "two award lines are no list")

# The fingerprint: a window that moved to other pages keeps it; a changed unit figure does not.
hdr = ["ARC 2026-2027 CATALOG %d" % (i + 1) for i in range(40)]
words = ["Ceramics", "Drawing", "Painting", "Sculpture", "Photography", "Design", "Animation", "Film"]
book = [hdr[i] + "\nArts and Humanities\nART %d %s studio (3)\nTotal Units: %d" % (300 + i, words[i % 8] * (1 + i // 8),
                                                                                (12, 27, 18, 9)[i % 4]) for i in range(40)]
furn = C.pdf_furniture(book)
check(furn == {"arc #-# catalog #"},
      "only the line whose number keeps step with the page is a running header; 'Total Units: N' on every page, "
      "its N not following the page, is content: %r" % sorted(furn))
w_old = "[page 311]\nARC 2026-2027 CATALOG 309\nSculpture Certificate\nART 370 Beginning Sculpture (3)\nTotal Units: 12"
w_new = "[page 307]\nARC 2026-2027 CATALOG 305\nSculpture  Certificate\nART 370 Beginning Sculpture (3)\nTotal Units: 12"
check(C.window_sha(w_old, furn) == C.window_sha(w_new, furn),
      "the same window on pages 4 lower, its page marks and running header renumbered, keeps its fingerprint")
check(C.window_sha(w_old, furn) != C.window_sha(w_new.replace("(3)", "(4)"), furn)
      and C.window_sha(w_old, furn) != C.window_sha(w_new.replace("Total Units: 12", "Total Units: 15"), furn),
      "a unit figure or a total that changed changes the fingerprint")
_mv = tempfile.mkdtemp()
try:
    os.makedirs(os.path.join(_mv, "records"))
    sha = C.window_sha(w_old, furn)
    filed = {"record": {"blocks": []}, "source_url": "https://arc.example/c.pdf#page=311", "extracted_run": 39049026449,
             "source_sha": sha, "source_codes": ["ART370"], "source_coverage": 1.0}
    old_rec = {"record": {"blocks": []}, "source_url": "https://arc.example/c.pdf#page=311"}
    for cn, body in (("1", filed), ("2", filed), ("3", old_rec), ("4", filed)):
        open(os.path.join(_mv, "records", cn + ".json"), "w").write(json.dumps(body))
    json.dump([{"control_number": cn, "source": {"url": "https://arc.example/c.pdf#page=311"}, "coverage": 1.0,
                "codes_found": ["ART370"]} for cn in ("1", "2", "3", "4")], open(os.path.join(_mv, "sources.json"), "w"))
    moved_same = {"control_number": "1", "source": {"url": "https://arc.example/c.pdf#page=307", "text_sha": sha},
                  "coverage": 1.0, "codes_found": ["ART370"], "text": w_new}
    moved_changed = dict(moved_same, control_number="2",
                         source={"url": "https://arc.example/c.pdf#page=307",
                                 "text_sha": C.window_sha(w_new.replace("(3)", "(4)"), furn)})
    moved_unproven = dict(moved_same, control_number="3")
    other_file = dict(moved_same, control_number="4", source={"url": "https://arc.example/other.pdf#page=307", "text_sha": sha})
    p1 = os.path.join(_mv, "records", "1.json")
    check(C.moved_unchanged(p1, moved_same), "a program that moved pages with the same text, codes and coverage keeps its record")
    check(not C.moved_unchanged(os.path.join(_mv, "records", "2.json"), moved_changed),
          "a program whose content changed on a moved page still goes to the model")
    check(not C.moved_unchanged(os.path.join(_mv, "records", "3.json"), moved_unproven),
          "a record filed before the fingerprint has none, and goes to the model as every moved record did")
    check(not C.moved_unchanged(os.path.join(_mv, "records", "4.json"), other_file), "another file is no moved page")
    check(not C.moved_unchanged(p1, dict(moved_same, codes_found=["ART370", "ART371"])),
          "a window naming other listed codes is no moved page")
    check(not C.moved_unchanged(p1, dict(moved_same, source={"url": "https://arc.example/c.pdf#page=311", "text_sha": sha})),
          "the same page is the old rule's to judge")
    kept = C.moved_record(p1, moved_same, "43134279776")
    check(kept["source_url"].endswith("#page=307") and kept["page_moved_from"].endswith("#page=311")
          and kept["read_run"] == 39049026449 and kept["extracted_run"] == 43134279776,
          "the kept record cites its new page, keeps the old, and carries the run so a reread posts the citation")
    wx = C.would_extract("X", [moved_same, moved_changed, moved_unproven, other_file], folder=_mv)
    check(wx["kept"] == 1 and wx["kept_moved"] == 1 and [x["control_number"] for x in wx["list"]] == ["2", "3", "4"],
          "a capture's preview keeps the moved, unchanged program and names the three that need the model: %r" % wx)
finally:
    shutil.rmtree(_mv, ignore_errors=True)

# ── S640: the review of PR #3135 ──────────────────────────────────────────────────────────────
# 1. A bare number is a page number only when proven. A catalog whose footer is the page number alone
# ("60" on pdf page 50), with each course's units and the total on their own lines as pypdf prints a
# table's Units column. The footer goes; a changed unit figure or total changes the fingerprint.
bare_book = []
for i in range(60):
    bare_book.append("Arts and Humanities\nART %d\nStudio %s\n3\nART %d\nDrawing\n4\nTotal Units:\n7\n%d"
                     % (300 + (7 * i) % 50, words[i % 8], 400 + (11 * i) % 50, i + 1 + 10))
bare_furn = C.pdf_furniture(bare_book)
check(bare_furn == {"#@10"},
      "a bare footer that keeps step with the page at its edge is the page number, filed with its offset; "
      "the unit and total lines are not furniture: %r" % sorted(bare_furn))
bw_old = "[page 50]\nART 370\nBeginning Sculpture\n3\nART 371\nDrawing\n4\nTotal Units:\n7\n60"
bw_new = "[page 48]\nART 370\nBeginning Sculpture\n3\nART 371\nDrawing\n4\nTotal Units:\n7\n58"
check(C.window_sha(bw_old, bare_furn) == C.window_sha(bw_new, bare_furn),
      "the same window two pages lower, its bare page-number footer renumbered, keeps its fingerprint")
check(C.window_sha(bw_old, bare_furn) != C.window_sha(bw_new.replace("\n3\n", "\n4\n"), bare_furn)
      and C.window_sha(bw_old, bare_furn) != C.window_sha(bw_new.replace("\n7\n", "\n8\n"), bare_furn),
      "a unit figure or a total on its own line that changed changes the fingerprint")
check(C.window_sha("[page 50]\nART 370\nSculpture\nTotal Units:\n7", bare_furn)
      != C.window_sha("[page 50]\nART 370\nSculpture\nTotal Units:\n8", bare_furn),
      "a bare total at the page's edge whose value does not keep step with the page stays in the fingerprint")
check(C.window_sha("[page 50]\nART 370\n60\nSculpture\n61", bare_furn)
      != C.window_sha("[page 50]\nART 370\nSculpture\n61", bare_furn),
      "a bare number inside the page, though its value is the page's number plus the offset, stays")
check(C.window_sha("ART 370\nSculpture\n60", bare_furn) != C.window_sha("ART 370\nSculpture\n58", bare_furn),
      "text with no page mark keeps every bare number")
check(C.pdf_furniture([p.rsplit("\n", 1)[0] for p in bare_book]) == set(),
      "with no footer, the bare unit and total lines are never furniture")
top_book = ["%d\n" % (i + 1 - 2) + p.rsplit("\n", 1)[0] for i, p in enumerate(bare_book)]
check(C.pdf_furniture(top_book) == {"#@-2"}, "a bare page number at the top edge is found too")
# S641 verification: a bare number that keeps step with the page but sits inside the page's text is no
# proof; pdf_furniture() counts a bare number only at its page's edge (window_sha's own edge test alone
# would not catch an offset proven from interior lines).
mid_book = [p.replace("\nTotal Units:", "\n%d\nTotal Units:" % (i + 1 + 10)).rsplit("\n", 1)[0]
            for i, p in enumerate(bare_book)]
check(C.pdf_furniture(mid_book) == set(),
      "a bare number that keeps step with the page only inside its text is never proven a page number: %r"
      % sorted(C.pdf_furniture(mid_book)))

# 2. Same page, changed figures: a record that carries its window's fingerprint stays on an unmoved
# page only while the fingerprint matches; a record with none is judged by its address, as before.
_sp = tempfile.mkdtemp()
try:
    os.makedirs(os.path.join(_sp, "records"))
    u = "https://arc.example/c.pdf#page=311"
    sp_recs = {"5": {"record": {"blocks": []}, "source_url": u, "source_sha": "aaaa"},
               "6": {"record": {"blocks": []}, "source_url": u, "source_sha": "aaaa"},
               "7": {"record": {"blocks": []}, "source_url": u}}
    for cn, body in sp_recs.items():
        open(os.path.join(_sp, "records", cn + ".json"), "w").write(json.dumps(body))
    json.dump([{"control_number": cn, "source": {"url": u}, "coverage": 1.0, "codes_found": ["ART370"]}
               for cn in sp_recs], open(os.path.join(_sp, "sources.json"), "w"))
    sp_src = {"source": {"url": u, "text_sha": "aaaa"}, "coverage": 1.0, "codes_found": ["ART370"], "text": "x"}
    same_fp = dict(sp_src, control_number="5")
    new_fp = dict(sp_src, control_number="6", source={"url": u, "text_sha": "bbbb"})
    no_fp = dict(sp_src, control_number="7", source={"url": u, "text_sha": "bbbb"})
    check(C.filed_from(os.path.join(_sp, "records", "5.json"), same_fp)
          and not C.filed_from(os.path.join(_sp, "records", "6.json"), new_fp)
          and C.filed_from(os.path.join(_sp, "records", "7.json"), no_fp),
          "a fingerprinted record stays on its page only with the same fingerprint; one without is kept by address")
    wx2 = C.would_extract("X", [same_fp, new_fp, no_fp], folder=_sp)
    check(wx2["kept"] == 2 and [x["control_number"] for x in wx2["list"]] == ["6"],
          "the preview sends the program whose figures changed on the same page to the model: %r" % wx2)
finally:
    shutil.rmtree(_sp, ignore_errors=True)

# 3. The list rule never lowers coverage, and a program's own stacked headings stay its heading.
# American River's apprenticeship list, pdf page 153 (run 43140065175): Acoustical Installer
# Apprenticeship A.A. 39057 has no heading but the list's first line; its 16 courses run over 154-155.
carpt = [{"code": "CARPT %d" % (100 + k)} for k in range(16)]
aa = {"title": "Acoustical Installer Apprenticeship", "award": "A.A. Degree", "control_number": "39057"}
app_list = ("Apprenticeship Department\nA.A. in Acoustical Installer Apprenticeship\nA.A. in Carpenter Apprenticeship\n"
            "Acoustical Installer Level III Certificate\nCarpenter Apprenticeship Certificate\nDean: Pat Doe\n"
            "The Acoustical Installer Apprenticeship program trains installers of ceilings and walls.")
app_154 = "Course Code Course Title Units\n" + "\n".join("CARPT %d Carpentry topic %d (1)" % (100 + k, k) for k in range(7))
app_155 = ("\n".join("CARPT %d Carpentry topic %d (1)" % (100 + k, k) for k in range(7, 16))
           + "\nTotal Units: 16 for the Acoustical Installer Apprenticeship\nA.A. in Carpenter Apprenticeship\n"
           "This program concentrates on carpentry.")
own = C.pdf_best("https://arc.example/c.pdf", [app_list, app_154, app_155], aa, carpt, "pypdf")
check(own and own["pages"] == [1, 2, 3] and own["coverage"] == 1.0 and not own["opens_on_list"],
      "a program whose only heading is a list line, its own heading printed nowhere else, keeps the list "
      "page's run at coverage 1.0: %r" % ((own and (own["pages"], own["coverage"], own["opens_on_list"])),))
elsewhere = [app_list, app_154, app_155, "Electrician Apprenticeship courses",
             "A.A. in Acoustical Installer Apprenticeship\nThis degree prepares students to install ceilings."]
kept_plain = C.pdf_best("https://arc.example/c.pdf", elsewhere, aa, carpt, "pypdf")
check(kept_plain and kept_plain["pages"] == [1, 2, 3] and kept_plain["coverage"] == 1.0,
      "passing over the list would leave page 155 alone at 9 of 16 courses; the first pick names more, and it "
      "stands: %r" % ((kept_plain and (kept_plain["pages"], kept_plain["coverage"])),))
check(kept_plain and kept_plain["opens_on_list"],
      "that window opens on a department's list whose program heading is printed elsewhere: it is marked to hold")
# A program's own stacked headings (a degree and its certificates above one course table on the next page),
# with the sibling A.S. page, naming the same courses and more, earlier in the file.
ac_courses = [{"code": c} for c in ("ACCT 101", "ACCT 102", "BUS 110")]
ac_cert = {"title": "Accounting", "award": "Certificate of Achievement", "control_number": "21000"}
ac_sib = ("Accounting, Associate in Science Degree\nCourse Code Course Title Units\nACCT 101 Financial Accounting (4)\n"
          "ACCT 102 Managerial Accounting (4)\nBUS 110 Business Law (3)\nBUS 120 Business Math (3)\nTotal Units: 14")
ac_stack = ("Business Department\nAccounting, Associate in Science Degree\nAccounting Certificate of Achievement\n"
            "Bookkeeping Certificate of Achievement\nThese programs prepare students for work in accounting.")
ac_tbl = ("Certificate Requirements\nCourse Code Course Title Units\nACCT 101 Financial Accounting (4)\n"
          "ACCT 102 Managerial Accounting (4)\nBUS 110 Business Law (3)\nTotal Units: 11")
stack = C.pdf_best("https://x.edu/c.pdf", [ac_sib, "Business courses", ac_stack, ac_tbl], ac_cert, ac_courses, "pypdf")
check(C.pdf_award_list_lines(ac_stack.split("\n")) == {1, 2, 3} and stack and stack["pages"][:2] == [3, 4]
      and "Accounting Certificate of Achievement" in stack["text"] and not stack["opens_on_list"],
      "a program's own heading inside a run of three stacked headings, its table on the next page, is still "
      "its heading, not the sibling degree's page: %r" % (stack and stack["pages"]))
check(not C.pdf_heading_elsewhere([ac_sib, "Business courses", ac_stack, ac_tbl], 2, ac_cert, ac_courses)
      and C.pdf_heading_elsewhere(ar_pages, 0, sculpt, AR_COURSES),
      "stacked headings are printed nowhere else; a department list's titles head sections that follow it")

# 4. A paid read never makes a passing record worse, in the preview and in the extraction.
import _program_requirements_extract as XT  # noqa: E402
_hx = tempfile.mkdtemp()
_saved = (XT.call, os.environ.get("SUPABASE_SERVICE_KEY"))
try:
    keep_dir, out_dir = os.path.join(_hx, "keep"), os.path.join(_hx, "out")
    os.makedirs(os.path.join(keep_dir, "records"))
    os.makedirs(os.path.join(out_dir, "sources"))
    pdf = "https://scc.example/c.pdf"
    passing = {"pass": True, "coverage": {"pass": True, "share": 1.0}, "invented": {"pass": True},
               "arithmetic": {"status": "equal"}}
    failing = {"pass": False, "coverage": {"pass": False, "share": 0.0}, "invented": {"pass": True},
               "arithmetic": {"status": "unequal"}}
    filed_recs = {
        "10": {"record": {"blocks": []}, "source_url": pdf + "#page=311", "extracted_run": 39049026449,
               "source_sha": "s10", "source_codes": ["A1"], "source_coverage": 1.0, "score": passing},
        "11": {"record": {"blocks": []}, "source_url": pdf + "#page=311", "extracted_run": 39049026449,
               "source_sha": "s11", "source_codes": ["A1"], "source_coverage": 1.0, "score": passing},
        "13": {"record": {"blocks": []}, "source_url": pdf + "#page=333", "extracted_run": 39047070975,
               "score": passing},
        "14": {"record": {"blocks": []}, "source_url": pdf + "#page=333", "extracted_run": 39047070975,
               "score": passing},
        "15": {"record": {"blocks": []}, "source_url": pdf + "#page=333", "extracted_run": 39047070975,
               "score": {"pass": False, "coverage": {"share": 0.5}}},
        # American River 39057 (S641 review): the filed record placed 0 of 16 from page 169.
        "17": {"record": {"blocks": []}, "source_url": pdf + "#page=169", "extracted_run": 39047070975,
               "score": failing},
        # A passing record at the share the new window holds: a read gains nothing (12181, 20119).
        "18": {"record": {"blocks": []}, "source_url": pdf + "#page=438", "extracted_run": 39047070975,
               "score": passing},
        # A passing record whose window opens on a list and covers more.
        "19": {"record": {"blocks": []}, "source_url": pdf + "#page=70", "extracted_run": 39047070975,
               "score": passing},
        # score.pass is False on its outcomes alone: the live table counts it passing (call 3).
        "20": {"record": {"blocks": []}, "source_url": pdf + "#page=80", "extracted_run": 39047070975,
               "score": dict(passing, **{"pass": False, "outcomes": {"pass": False}})},
        # score.pass is True on an unstated total: the live table does not count it passing (call 3).
        "21": {"record": {"blocks": []}, "source_url": pdf + "#page=90", "extracted_run": 39047070975,
               "score": dict(passing, arithmetic={"pass": True, "status": "unstated"})},
        # A passing record whose source is not on file: no window share to compare, so no hold (call 4).
        "22": {"record": {"blocks": []}, "source_url": pdf + "#page=95", "extracted_run": 39047070975,
               "score": passing},
        # A passing record the read will turn failing (call 2b), and one forced the same way.
        "23": {"record": {"blocks": []}, "source_url": pdf + "#page=99", "extracted_run": 39047070975,
               "score": passing},
        "24": {"record": {"blocks": []}, "source_url": pdf + "#page=99", "extracted_run": 39047070975,
               "score": passing},
    }
    for cn, body in filed_recs.items():
        open(os.path.join(keep_dir, "records", cn + ".json"), "w").write(json.dumps(dict(body, control_number=cn)))
    prev_cov = {"18": 0.929, "19": 0.8, "20": 0.8, "21": 0.8, "23": 0.8, "24": 0.8}
    json.dump([{"control_number": cn, "source": {"url": b["source_url"]}, "coverage": prev_cov.get(cn, 1.0),
                "codes_found": ["A1"]}
               for cn, b in filed_recs.items() if cn != "22"], open(os.path.join(keep_dir, "sources.json"), "w"))

    def src_of(cn, page, sha=None, cov=1.0, **extra):
        return {"college": "Test College", "control_number": cn, "shape": "certificate", "title": "T" + cn,
                "award": "Certificate of Achievement", "closed_list": [{"code": "A 1"}], "text": "[page 1]\nA 1",
                "coverage": cov, "codes_found": ["A1"],
                "source": dict({"url": "%s#page=%d" % (pdf, page), "text_sha": sha or "s" + cn}, **extra)}
    srcs = [src_of("10", 307, "s10"),                    # moved with the same text: kept, no call
            src_of("11", 307, "s11"),                    # the same, forced: called
            src_of("12", 50, "s12"),                     # new: called, stamped
            src_of("13", 328, cov=0.917),                # passing record, worse window: held
            src_of("14", 328, cov=0.917),                # the same, forced: called
            src_of("15", 328, cov=0.917),                # a failing record is no reason to hold
            src_of("16", 60, opens_on_list=True),        # no record at all: always read (call 1)
            src_of("17", 153, opens_on_list=True),       # a failing record a better window would fix: read
            src_of("18", 428, cov=0.929, opens_on_list=True),  # passing, the same share: held_no_gain
            src_of("19", 60, opens_on_list=True),        # passing, more from a list opening: held_opens_on_list
            src_of("20", 81, cov=0.7),                   # passing by the live table: held_worse_window
            src_of("21", 91, cov=0.7),                   # not passing by the live table: read
            src_of("22", 96, cov=0.5),                   # no window share on file: read
            src_of("23", 100),                           # read; comes back failing: the filed record stays
            src_of("24", 100)]                           # the same, forced: the new record is filed
    for x in srcs:
        json.dump(x, open(os.path.join(out_dir, "sources", x["control_number"] + ".json"), "w"))
    wx3 = C.would_extract("Test College", srcs, folder=keep_dir)
    held_of = lambda k: [(x["control_number"], x["coverage"], x["was_coverage"]) for x in wx3.get(k, [])]  # noqa: E731
    # The preview knows no forced numbers: 11 counts as kept there, and 14 as held, until a run forces them.
    check(wx3["kept_moved"] == 2
          and held_of("held_worse_window") == [("13", 0.917, 1.0), ("14", 0.917, 1.0), ("20", 0.7, 0.8)]
          and held_of("held_no_gain") == [("18", 0.929, 0.929)]
          and held_of("held_opens_on_list") == [("19", 1.0, 0.8)],
          "the preview holds only passing records: a worse window, the same share, a list opening: %r"
          % {k: wx3.get(k) for k in ("kept_moved", "held_worse_window", "held_no_gain", "held_opens_on_list")})
    check(sorted(x["control_number"] for x in wx3["list"]) == ["12", "15", "16", "17", "21", "22", "23", "24"],
          "a failing record (39057), an absent one, one the live table does not count passing and one with no "
          "window share on file are read: %r" % sorted(x["control_number"] for x in wx3["list"]))
    called = []

    def fake_call(src, key, *a, **k):
        called.append(src["control_number"])
        # Every call but 22's answers with a record (scored failing below). 22's answers with none: a failed
        # call since S647, so its filed record stays and it is listed in extract_failed.
        return {"record": None if src["control_number"] == "22" else {"program": {}, "blocks": []},
                "model": None, "usage": None}
    _saved_score = XT.score
    XT.score = lambda rec, *a, **k: dict(failing)
    XT.call = fake_call
    os.environ["SUPABASE_SERVICE_KEY"] = "test"
    try:
        rc = C.extract(out_dir, 0, 1, "43200000000", 2, keep_dir, {"11", "14", "24"})
    finally:
        XT.score = _saved_score
    got = {os.path.basename(p)[:-5]: json.load(open(p)) for p in glob.glob(os.path.join(out_dir, "records", "*.json"))}
    check(rc == 0 and sorted(called) == ["11", "12", "14", "15", "16", "17", "21", "22", "23", "24"],
          "the extraction asks the model for the new, the forced, the failing and the unprovable, and never for "
          "the moved unchanged or the held: %r" % sorted(called))
    check(got["10"]["source_url"].endswith("#page=307") and got["10"]["page_moved_from"].endswith("#page=311")
          and got["10"]["extracted_run"] == 43200000000,
          "extract()'s moved branch writes the kept record on its new page with the run")
    check(got["12"].get("source_sha") == "s12" and got["12"].get("source_codes") == ["A1"]
          and got["12"].get("source_coverage") == 1.0,
          "a freshly extracted record carries its window's fingerprint, codes and coverage")
    check(got["13"] == dict(filed_recs["13"], control_number="13") and got["18"] == dict(filed_recs["18"], control_number="18"),
          "a held record stays as filed, so filing the run keeps it")
    _kp = os.path.join(out_dir, "kept_passing_0.json")
    kp = json.load(open(_kp)) if os.path.exists(_kp) else []
    # 22's read returns no record at all, 23's a failing one: both passing records stay as filed. 23 is listed
    # with both scores (kept_passing); 22's call failed, so it is listed in the run's extract_failed (S647).
    _acct = C.extract_accounts(out_dir)
    check(got["23"] == dict(filed_recs["23"], control_number="23") and got["22"] == dict(filed_recs["22"], control_number="22")
          and [x["control_number"] for x in kp] == ["23"]
          and [(x["control_number"], x["kept_filed"]) for x in _acct["failed"]] == [("22", True)]
          and (kp[0]["score"] or {}).get("arithmetic", {}).get("status") == "unequal" and kp[0]["filed_score"] == passing,
          "a read that fails where the filed record passes leaves the filed record, listed with both scores: %r"
          % [x["control_number"] for x in kp])
    check(got["24"].get("extracted_run") == "43200000000" and got["24"]["score"]["arithmetic"]["status"] == "unequal",
          "a forced control number files the new record all the same")
    import _program_requirements_score as SC  # noqa: E402
    _pl = getattr(SC, "passes_live", None)
    check(_pl is not None and _pl(passing) and _pl(dict(passing, **{"pass": False}))
          and not _pl(dict(passing, arithmetic={"status": "unstated", "pass": True})) and not _pl(None),
          "passes_live is the live table's test: coverage, invented, arithmetic equal")
    # The S641 conductor (2026-11-12): equal coverage holds a passing record, fingerprint or not; the per-run
    # fingerprint moves on unchanged text, so a refresh waits on a catalog-year rule.
    _fp = os.path.join(_hx, "fp.json")
    open(_fp, "w").write(json.dumps({"record": {"blocks": []}, "source_url": pdf + "#page=311", "source_sha": "old",
                                     "source_coverage": 1.0, "score": passing}))
    check((C.held(_fp, None, src_of("50", 307, "new")) or {}).get("reason") == "held_no_gain"
          and (C.held(_fp, None, src_of("50", 311, "new")) or {}).get("reason") == "held_no_gain",
          "a passing record whose fingerprint changed at the same share is held, moved or on its page")
    # The S641 conductor (2026-11-12): a filed record that passes in full is replaced only by a read that
    # passes in full. A read that passes the live table's test but drops outcomes is worse, and is not filed.
    _kp_dir = os.path.join(_hx, "kept")
    os.makedirs(os.path.join(_kp_dir, "records"))
    live_only = dict(passing, **{"pass": False, "outcomes": {"pass": False}})
    for cn, sc in (("40", passing), ("41", passing), ("42", live_only), ("43", failing)):
        open(os.path.join(_kp_dir, "records", cn + ".json"), "w").write(
            json.dumps({"record": {"blocks": []}, "control_number": cn, "score": sc}))
    check(C.kept_passing(_kp_dir, "40", live_only, set()) is not None,
          "a read that passes the live table's test but drops outcomes leaves a filed record that passes in full")
    check(C.kept_passing(_kp_dir, "41", passing, set()) is None,
          "a read that passes in full replaces a filed record that passes in full")
    check(C.kept_passing(_kp_dir, "42", live_only, set()) is None,
          "a filed record that passes only the live table's test is replaced by a read that passes it too")
    check(C.kept_passing(_kp_dir, "42", failing, set()) is not None
          and C.kept_passing(_kp_dir, "43", failing, set()) is None
          and C.kept_passing(_kp_dir, "40", live_only, {"40"}) is None,
          "a failing read leaves a live-passing record; a failing filed record is no reason to keep; force overrides")
    check(C.kept_passing(_kp_dir, "40", dict(passing, arithmetic={"pass": True, "status": "unstated"}), set())
          is not None, "score pass beside an unstated total is no full pass: the filed record stays")
    # The S641 conductor (2026-11-12): a passing record is replaced only by a read that passes at least as
    # well and covers at least as much. American River 11566 (paid run 43212067552) passed before and after,
    # but the read lost its core block: placed 15 of 20 became 9 of 20, its total "equal" only by a 24-unit fill.
    cov_of = lambda sc, placed, listed=20: dict(sc, coverage=dict(sc["coverage"], placed=placed, listed=listed,  # noqa: E731
                                                                  share=round(placed / listed, 3)))
    no_share = dict(passing, coverage={"pass": True})
    for cn, sc in (("44", cov_of(passing, 15)), ("45", cov_of(failing, 15)), ("46", cov_of(live_only, 15)),
                   ("47", no_share)):
        open(os.path.join(_kp_dir, "records", cn + ".json"), "w").write(
            json.dumps({"record": {"blocks": []}, "control_number": cn, "score": sc}))
    filled = dict(cov_of(passing, 9), arithmetic=dict(passing["arithmetic"], computed=[12.0, 12.0],
                                                      stated=[36.0, 36.0], fill=[24.0, 24.0]))
    check(C.kept_passing(_kp_dir, "44", filled, set()) is not None
          and C.kept_reason(cov_of(passing, 15), filled) == "covers_less",
          "the 11566 shape: a read that passes but places 9 of 20 where the filed record placed 15 is kept out")
    check(C.kept_passing(_kp_dir, "44", cov_of(passing, 15), set()) is None,
          "a read that passes at the same coverage replaces the filed record: it was paid for and passes")
    check(C.kept_passing(_kp_dir, "44", cov_of(passing, 18), set()) is None,
          "a read that passes and covers more replaces the filed record")
    check(C.kept_reason(cov_of(passing, 15), cov_of(live_only, 20)) == "passes_less",
          "a read that covers more but passes at a lower grade is kept out")
    check(C.kept_passing(_kp_dir, "45", cov_of(passing, 9), set()) is None
          and C.kept_passing(_kp_dir, "45", cov_of(failing, 9), set()) is None,
          "a filed record that did not pass is not protected: a read may lower its coverage")
    check(C.kept_passing(_kp_dir, "46", cov_of(passing, 9), set()) is not None,
          "a better grade does not excuse lower coverage on a live-passing record")
    check(C.kept_passing(_kp_dir, "44", filled, {"44"}) is None, "force files a read that covers less all the same")
    check(C.kept_passing(_kp_dir, "47", cov_of(passing, 9), set()) is None
          and C.kept_passing(_kp_dir, "47", cov_of(live_only, 20), set()) is not None,
          "a filed score that carries no share leaves the grade to decide alone")
finally:
    XT.call = _saved[0]
    if _saved[1] is None:
        os.environ.pop("SUPABASE_SERVICE_KEY", None)
    else:
        os.environ["SUPABASE_SERVICE_KEY"] = _saved[1]
    shutil.rmtree(_hx, ignore_errors=True)

# ── eLumen: a comma before the slug, and a program index on the college's own site (S644) ──
# Diablo Valley's site links each award as dvc.elumenapp.com/catalog/DVC2026-2027Catalog/
# program,<slug> (page read 43342288026); the content call catalog,program,<slug> prints the
# award whole (43342877522); the menu names none (43343491672), so its index is
# www.dvc.edu/academics/explore-our-programs?page=0..5, 72 areas (43341770461; counted by 43362895655).
check(C.el_program_links(SHELL, "2026-2027-Catalog") == [("ag-ed-as-fall-2026", "/"), ("culinary-coa-fall-2026", "/")]
      and C.el_page(EL_START, "ag-ed-as-fall-2026", CONTENT)["url"] == EL_BASE + "program/ag-ed-as-fall-2026"
      and C.el_page(EL_START, "ag-ed-as-fall-2026", CONTENT, "/") == EPG,
      "the slash form reads to the same slugs and the same addresses as before")
check(C.el_program_urls(EL_LINKS + [{"text": "DVC", "href": EL_BASE + "program,a-s-in-x-fall-2020"}], EL_START)[-1]
      == EL_BASE + "program,a-s-in-x-fall-2020"
      and C.EL_PROGRAM_PATH.match("/catalog/DVC2026-2027Catalog/program,a-s-in-x-fall-2020")
      and not C.EL_PROGRAM_PATH.match("/catalog/DVC2026-2027Catalog/program,"),
      "a rendered menu's comma link is a program page, and keeps its comma")
DVC_START = "https://dvc.elumenapp.com/catalog/DVC2026-2027Catalog/generalinformation"
DVC_EL = "https://dvc.elumenapp.com/catalog/DVC2026-2027Catalog/"
DVC_SITE = "https://www.dvc.edu/academics/explore-our-programs"
DVC_STEP = {"catalog": {"format": "html", "start": DVC_SITE, "pages": "?page=0..1",
                        "follow": r"/academics/explore-our-programs/[a-z0-9-]+$",
                        "program_links": r"dvc\.elumenapp\.com/catalog/DVC2026-2027Catalog/program,"}}
st = C.el_index_step(DVC_STEP)
check(st and st["pages"] == [DVC_SITE + "?page=0", DVC_SITE + "?page=1"]
      and C.el_index_step({"catalog": dict(DVC_STEP["catalog"], pages=None)})["pages"] == [DVC_SITE],
      "an index step lists start plus each page suffix, or start alone")
check(all(C.el_index_step({"catalog": dict(DVC_STEP["catalog"], **bad)}) is None for bad in (
          {"format": "pdf"}, {"start": "http://www.dvc.edu/x"}, {"follow": "("}, {"program_links": ""},
          {"pages": "?page=5..0"}, {"pages": "?page=0..99"}, {"pages": "all"}))
      and C.el_index_step(None) is None and C.el_index_step({"catalog": {"start": DVC_SITE}}) is None,
      "a malformed index step is ignored, never guessed at")
AREA = DVC_SITE + "/"
DVC_LOADS = {
    DVC_SITE + "?page=0": {"access": "ok", "status": 200, "links": [
        {"text": "Learn more about\nAdministration of Justice", "href": AREA + "administration-justice"},
        {"text": "Learn more about\nBusiness", "href": AREA + "business"},
        {"text": "Learn more about\nBusiness Management", "href": AREA + "business-management"},
        {"text": "Learn more about\nBusiness", "href": AREA + "business#top"},
        {"text": "2", "href": DVC_SITE + "?page=1"},
        {"text": "Learn More!", "href": "https://www.dvc.edu/academics/class-schedule-catalog"}]},
    DVC_SITE + "?page=1": {"access": "error", "status": 503, "links": []},
    AREA + "administration-justice": {"access": "ok", "status": 200, "links": [
        {"text": "Associate in Science for Transfer - Administration of Justice",
         "href": DVC_EL + "program,a-s-in-administration-of-justice-for-transfer-fall-2025"},
        {"text": "Certificate of Achievement - Small Business Management/Entrepreneurship",
         "href": DVC_EL + "program,certificate-of-achievement-in-small-business-management-entrepreneurship-fall-2024"},
        {"text": "Learn More!", "href": "https://www.dvc.edu/academics/class-schedule-catalog"}]},
    AREA + "business": {"access": "ok", "status": 200, "links": [
        {"text": "Certificate of Achievement - Small Business Management/Entrepreneurship",
         "href": DVC_EL + "program,certificate-of-achievement-in-small-business-management-entrepreneurship-fall-2024"},
        {"text": "Certificate of Achievement - Police/Law Enforcement",
         "href": DVC_EL + "program,certificate-of-achievement-in-police-law-enforcement-fall-2020"},
        {"text": "Old year", "href": "https://dvc.elumenapp.com/catalog/DVC2025-2026Catalog/program,old-fall-2020"},
        {"text": "Another host", "href": "https://lmc.elumenapp.com/catalog/DVC2026-2027Catalog/program,x"}]},
    AREA + "business-management": {"access": "timeout", "status": None, "links": []},
}
DVC_PROG = ('<h2>A.S. in Administration of Justice for Transfer</h2><p>A.S. Degree for Transfer · 60 units</p>'
            '<h4>Program Requirements</h4><h4>Administration of Justice for Transfer (Total 18)</h4>'
            '<div class="new-rule"><span class="rule-name">ADJUS120 - Introduction to the Administration of Justice</span>'
            '<span class="rule-credits"> 3</span></div>')
loaded, dvc_asked = [], []


def dvc_load(reader, url, cache, spa):
    loaded.append(url)
    return dict(DVC_LOADS.get(url) or {"access": "ok", "status": 200, "links": []})


def dvc_fetch(reader, url, errors):
    dvc_asked.append(url)
    if ",program," in url:
        return DVC_PROG
    return json.dumps({"html": '<a href="DVC2026-2027Catalog/generalinformation">General Information</a>'})


real_load, real_fetch = P.load, C.el_fetch
P.load, C.el_fetch = dvc_load, dvc_fetch
try:
    rep = {}
    got_pages = C.el_pages_fast(None, DVC_START, rep, DVC_STEP, {})
finally:
    P.load, C.el_fetch = real_load, real_fetch
el = rep["elumen"]
check([g["url"] for g in got_pages] == [
          DVC_EL + "program,a-s-in-administration-of-justice-for-transfer-fall-2025",
          DVC_EL + "program,certificate-of-achievement-in-small-business-management-entrepreneurship-fall-2024",
          DVC_EL + "program,certificate-of-achievement-in-police-law-enforcement-fall-2020"],
      "the index's areas link each award once (one two areas share is read once), on this catalog and host "
      "only, read at its comma address: %s" % [g["url"] for g in got_pages])
check(el["index"] == {"index_pages": 2, "index_pages_failed": 1, "areas": 3, "areas_failed": 1,
                      "index_programs": 3, "start": DVC_SITE}
      and el["program_pages_listed"] == 3 and el["listing_failed"] == 2,
      "a failed index page and a failed area page each count as a listing call lost: %s" % el)
check(C.pages_account(dict(rep, pages_read=len(got_pages)), "elumen", 0) == (5, 3, 2),
      "the capture counts the lost listing calls as listed and not answered")
check(loaded.count(AREA + "business") == 1 and sum(1 for u in dvc_asked if ",program," in u) == 3
      and "https://www.dvc.edu/academics/class-schedule-catalog" not in loaded,
      "each area loads once, each award one content call, and no link the step does not name: %s" % loaded)
check("ADJUS120" in got_pages[0]["body"] and got_pages[0]["title"] == "A.S. in Administration of Justice for Transfer",
      "a content call reads as the award's page")
loaded.clear()
P.load, C.el_fetch = dvc_load, dvc_fetch
try:
    rep2 = {}
    C.el_pages_fast(None, DVC_START, rep2, None, {})
finally:
    P.load, C.el_fetch = real_load, real_fetch
check(not loaded and "index" not in rep2["elumen"],
      "with no index step in the procedure record, the college's site is never read")

# ── Glendale's bot check, the re-read and the general education page (S646) ──
# Capture 43366669415 met "Let's confirm you are human" on 34 of 261 overviews, in runs of
# consecutive loads, and filed each as "unreachable 405". The miss below is the first one it
# kept in full (coursedog.miss_pages[0]).
GL_CHALLENGE = {"url": "https://catalog.glendale.edu/programs/DFP-AA", "status": 405, "access": "unreachable",
                "final_url": "https://catalog.glendale.edu/programs/DFP-AA", "title": "Let's confirm you are human",
                "h1": "Let's confirm you are human",
                "body": "Let's confirm you are human Complete the security check before continuing.", "links": []}
check(P.is_challenge(GL_CHALLENGE) and P.is_challenge({"title": "Just a moment...", "access": "blocked"})
      and not P.is_challenge({"title": "GB-AS Program | Glendale Community College Catalog", "h1": "General Business",
                              "access": "ok"})
      and not P.is_challenge({"title": "", "access": "robots_disallow"})
      and not P.is_challenge({"title": "Security Check Point Operations - Certificate", "status": 200, "access": "ok"}),
      "a page whose title or heading names a bot check is a challenge, and only such a page")


class _ChallengeReader:
    def __init__(self, answer):
        self.answer, self.loads, self.delay = answer, 0, 4.0
        self.page = self

    def load(self, url):
        self.loads += 1
        return dict(self.answer, url=url)

    def evaluate(self, js):
        raise AssertionError("a challenge page is never read as a page")


got = P.load(_ChallengeReader(GL_CHALLENGE), GL_CHALLENGE["url"], {}, True)
check(got["access"] == "challenge", "the reader files a bot check as its own answer kind: %r" % got.get("access"))

GL_TAB = "Completion Requirements\nGB 101 Business\nGB 102 More Business\nTotal Required Credits\n60"
GL_SUFFIX = "completion-requirements-zaZdl"


def _gl_ok(url):
    if url.endswith(GL_SUFFIX):
        return {"url": url, "final_url": url, "status": 200, "access": "ok", "title": "Program", "body": GL_TAB,
                "content": GL_TAB, "links": []}
    return {"url": url, "final_url": url, "status": 200, "access": "ok", "title": "Program", "body": "Overview",
            "links": [{"text": "Completion Requirements", "href": url + "/" + GL_SUFFIX}]}


def gl_session(refused):
    asked = []

    def fake(reader, url, cache, spa):
        asked.append(url)
        code = urllib.parse.unquote(url.split("/programs/", 1)[1].split("/", 1)[0])
        return dict(GL_CHALLENGE, url=url, access="challenge") if code in refused else _gl_ok(url)
    return asked, fake


GL_PROGS = [{"code": c, "name": n} for c, n in (
    ("ACCTG-AS", "Accounting - Associate of Science"), ("GB-AS", "General Business - Associate of Science"),
    ("GB-C", "General Business - Certificate of Achievement"), ("SC-AA", "Speech/Communication - Associate of Arts"),
    ("MC-AS", "Mass Communications - Associate of Science"))]
heard0 = {"call": None, "units": {}, "hours": {}}
asked, fake = gl_session({"GB-AS", "SC-AA"})
real_load = P.load
P.load = fake
try:
    full_info: dict = {}
    full_pages = C._cd_read(_ChallengeReader({}), GL_ROOT, GL_PROGS, full_info, dict(heard0), {})
finally:
    P.load = real_load
check(full_info["challenged"] == ["GB-AS", "SC-AA"] and full_info["miss_answers"] == {"challenge 405": 2}
      and [p["code"] for p in full_pages] == ["ACCTG-AS", "GB-C", "MC-AS"],
      "a full capture goes on past a challenge, files it as challenged and reads it as no page: %r"
      % {k: full_info.get(k) for k in ("challenged", "miss_answers")})

# The tab's program data reaches the page and the catalog (S648): cd_heard reads a data call's number by its code,
# and _cd_read carries it onto the tab's page and the catalog entry.
class _Resp:
    def __init__(self, url, data, method="GET"):
        self.url, self._data, self.request = url, data, type("R", (), {"method": method})()

    def json(self):
        return self._data


hd = {"call": None, "units": {}, "hours": {}, "named": {}}
C.cd_heard(hd, _Resp(GL_ROOT.replace("catalog.glendale.edu", "app.coursedog.com")
                     + "/api/v1/cm/glendale_peoplesoft_direct/programs?programGroupIds=GB-C&x=1",
                     {"GB-C-1": {"code": "GB-C", "customFields": {"eL_programControlNumber": "12345"}}}))
C.cd_heard(hd, _Resp("https://app.coursedog.com/api/v1/cm/s/programs?programGroupIds=MC-AS",
                     {"MC-AS-1": {"code": "MC-AS", "name": "MC-AS"}}))
check(hd["named"] == {"GB-C": "12345"}, "a data call names its code's number; a columns-only call names none: %r" % hd["named"])
asked, fake = gl_session(set())
P.load = fake
try:
    wire_info: dict = {}
    wire_pages = C._cd_read(_ChallengeReader({}), GL_ROOT, GL_PROGS, wire_info, dict(heard0, named={"GB-C": "12345"}), {})
finally:
    P.load = real_load
check([p.get("control_number") for p in wire_pages] == [None, None, "12345", None, None]
      and [e.get("control_number") for e in wire_info["catalog"]] == [None, None, "12345", None, None],
      "the number reaches its tab's page and its catalog entry, and no other: %r"
      % [p.get("control_number") for p in wire_pages])

# The re-read: only the named codes, 12 s between loads, the known tab suffix, and a stop at the first challenge.
asked, fake = gl_session({"SC-AA"})
P.load = fake
slow = _ChallengeReader({})
try:
    re_info: dict = {}
    re_pages = C._cd_read(slow, GL_ROOT, GL_PROGS, re_info, dict(heard0), {},
                          only=["GB-AS", "SC-AA", "MC-AS", "GONE-AA"], suffix=GL_SUFFIX)
finally:
    P.load = real_load
check([p["code"] for p in re_pages] == ["GB-AS"] and re_info["challenged"] == ["SC-AA", "MC-AS"]
      and re_info["reread"] == {"asked": 4, "listed": 3, "not_listed": ["GONE-AA"], "delay_s": 12.0,
                                "stopped_at": "SC-AA", "not_tried": 1}
      and slow.delay == C.CD_REREAD_DELAY_S
      and asked == [GL_ROOT + "/programs/GB-AS/" + GL_SUFFIX, GL_ROOT + "/programs/SC-AA/" + GL_SUFFIX],
      "the re-read reads only the named codes, slower, straight to the tab, and loads nothing past the first "
      "challenge, naming what it did not try: %r %r" % (re_info.get("reread"), asked))

# The plan comes from the newest filed capture: an account filed before S646 names the refused codes only as
# missed; a later one names them as challenged.
with tempfile.TemporaryDirectory() as td:
    check(C.cd_reread_plan(td) is None, "no filed capture, no re-read")
    _write = lambda name, obj: open(os.path.join(td, name), "w").write(json.dumps(obj))
    _write("capture_preview.json", {"started": "2026-11-13T04:38:11Z", "run": "43366669415",
                                    "coursedog": {"missed": ["DFP-AA", "DFP-C"], "requisites_suffix": GL_SUFFIX}})
    plan = C.cd_reread_plan(td)
    check(plan == {"codes": ["DFP-AA", "DFP-C"], "suffix": GL_SUFFIX, "of_run": "43366669415",
                   "from": "capture_preview.json", "named_as": "missed"},
          "an account filed before S646 names its refused codes as missed: %r" % plan)
    _write("capture_reread.json", {"started": "2026-11-14T01:00:00Z", "run": "2", "reread": {},
                                   "coursedog": {"missed": ["DFP-C", "X"], "challenged": ["DFP-C"]}})
    plan = C.cd_reread_plan(td)
    check(plan["codes"] == ["DFP-C"] and plan["from"] == "capture_reread.json" and plan["named_as"] == "challenged",
          "the newest capture's challenged codes, not its other misses: %r" % plan)
    _write("capture_reread.json", {"started": "2026-11-15T01:00:00Z", "coursedog": {"challenged": []}})
    check(C.cd_reread_plan(td) is None, "nothing left challenged, nothing to re-read")
    os.makedirs(os.path.join(td, "out"))
    open(os.path.join(td, "out", "capture.json"), "w").write(json.dumps({"reread": {"codes": ["A"]}}))
    check(C.reread_capture(os.path.join(td, "out")) and not C.reread_capture(td),
          "a re-read capture is known as one, so extract and reconcile refuse it")
check(C.is_reread("challenged") and C.is_reread(" Challenged ") and not C.is_reread("site")
      and C.prefer_site("coursedog", "challenged"),
      "route=challenged is a site read")

# A state program whose own catalog entry was refused reads page_challenged (General Business A.S., 11143,
# lost seven business pages to their own programs while GB-AS answered the bot check).
gl_state = [{"control_number": "11143", "title": "General Business", "award": "A.S. Degree"},
            {"control_number": "19999", "title": "General Business", "award": "Certificate of Achievement requiring 16S/24Q"},
            {"control_number": "02588", "title": "Speech/Communication", "award": "A.A. Degree"},
            {"control_number": "11155", "title": "Mass Communications", "award": "A.S. Degree"}]
gl_ref = C.cd_challenged_programs(gl_state, {"catalog": GL_PROGS, "challenged": ["GB-AS", "SC-AA"]})
check(gl_ref == {"11143": "GB-AS", "02588": "SC-AA"},
      "each program whose own entry was refused is named, by title and award, and no sibling award: %r" % gl_ref)
check(C.cd_name_title_kind("Business Administration 2.0 - Associate in Science for Transfer") == ("business administration 2 0", "adt")
      and C.cd_name_title_kind("NCAMA") == ("ncama", None),
      "a Coursedog name reads as its title and the award its tail names")

# The Cal-GETC certificate's page is its own list and no other program's (16 page_claimed entries in
# capture 43366669415 named /programs/CALGETC/completion-requirements-zaZdl).
GE_BODY = "Completion Requirements\nCOMM 101 Public Speaking\nSPAN 101 Spanish I\nSOC 101 Sociology\nTotal Required Credits\n34"
ge_got = {"url": GL_ROOT + "/programs/CALGETC/" + GL_SUFFIX, "final_url": GL_ROOT + "/programs/CALGETC/" + GL_SUFFIX,
          "title": "CALGETC Program | Glendale Community College Catalog", "body": GE_BODY, "content": GE_BODY}
ge_page = C.cd_page(ge_got, {"code": "CALGETC", "name": "Cal-GETC - Certificate of Achievement"})
ge_courses = [{"code": c} for c in ("COMM 101", "SPAN 101", "SOC 101")]
calgetc = {"control_number": "45068", "title": "Cal-GETC", "award": "Certificate of Achievement requiring 30S/45Q",
           "closed_list": ge_courses}
speech = {"control_number": "02588", "title": "Speech/Communication", "award": "A.A. Degree", "closed_list": ge_courses}
check(C.ge_pattern_page(ge_page) and C.ge_pattern("IGETC Certificate of Achievement")
      and C.ge_pattern_page({"url": "https://x.edu/general-education/csu-ge-breadth/"})
      and not C.ge_pattern("General Business") and not C.ge_pattern_page(full_pages[0]),
      "a general education pattern's page is told apart by its code, heading or address")
check(len(C.candidates(calgetc, [ge_page])) == 1 and C.candidates(speech, [ge_page]) == [],
      "the pattern's page is a candidate for the pattern's own certificate and for no other program")
ge_given = C.assign([calgetc, speech], [ge_page])
check((ge_given["45068"]["best"] or {}).get("url", "").startswith(GL_ROOT + "/programs/CALGETC")
      and ge_given["02588"]["best"] is None and ge_given["02588"]["lost"] == [],
      "a program never files the pattern's page as one it lost: %r" % {k: v["lost"] for k, v in ge_given.items()})
check(not C.ge_page_names_program(ge_page, speech) and not C.ge_page_names_program(ge_page, calgetc),
      "the Cal-GETC page names no program once the pattern is set aside (S646 holds)")

# A page that names a program beside the pattern is that program's page (S653). Riverside City heads its transfer
# degrees "Sociology - Associate in Arts for Transfer (ADT) - AA696 (CalGETC)"; under S646's rule each lost its own
# page (capture 43619958385: 36 page_claimed, 4 not_found). Read on the committed capture (run 38108461470): every
# filed page, its heading as filed and its listed codes printed, and the five degrees the conductor checked.
def _printed(code):
    m = re.match(r"^([A-Z]+?)(C\d{4}H?)$", code) or re.match(r"^([A-Z]+)(\d.*)$", code)
    return "%s %s" % m.groups() if m else code


# The filed rows these checks read live in a committed fixture (S654; p-test-reads-live-review-file-s649), so a new
# filing never moves them: tests/fixtures/ge_page_owner_assign_s654.json, measured 2026-11-15.
with open(os.path.join(ROOT, "tests", "fixtures", "ge_page_owner_assign_s654.json")) as _fh:
    GE_ASSIGN = {k: [{"control_number": cn, "title": t, "award": a, "source": {"url": u, "h1": h}, "codes_found": c}
                     for cn, t, a, u, h, c in rows] for k, rows in json.load(_fh)["colleges"].items()}
rcc_src = GE_ASSIGN["riverside_city"]
rcc_pages, rcc_seen = [], set()
for s in rcc_src:
    if s["source"]["url"] in rcc_seen:
        continue
    rcc_seen.add(s["source"]["url"])
    body = s["source"]["h1"] + "\n" + "\n".join(_printed(c) + " Course" for c in s["codes_found"]) + "\nTotal 18 units"
    rcc_pages.append(page(s["source"]["url"], s["source"]["h1"], body))
# Communication Studies 2.0 (42892) owns /5928; the plain 30578 filed it wrongly (second reader, #3324).
rcc_own = {"30581": "/6053", "32658": "/6040", "32813": "/Anthro_ADT", "42892": "/5928", "31561": "/5960"}
rcc_progs = [{"control_number": s["control_number"], "title": s["title"], "award": s["award"],
              "closed_list": [{"code": _printed(c)} for c in s["codes_found"]]}
             for s in rcc_src if s["control_number"] in rcc_own]
check(len(rcc_progs) == 5 and all(C.ge_pattern_page(next(p for p in rcc_pages if p["url"].endswith(rcc_own[g["control_number"]])))
                                  for g in rcc_progs),
      "each of the five degrees' own pages names a general education pattern")
rcc_given = C.assign(rcc_progs, rcc_pages)
check(all((rcc_given[cn]["best"] or {}).get("url", "").endswith(tail) for cn, tail in rcc_own.items()),
      "the five degrees claim their own pages: %r" % {cn: (v["best"] or {}).get("url", "")[-12:] for cn, v in rcc_given.items()})
_names = C.ge_page_names_program
C.ge_page_names_program = lambda pg, program, titles=None, owners=None: False      # S646's rule as it stood
rcc_before = C.assign(rcc_progs, rcc_pages)
C.ge_page_names_program = _names
check(not any((rcc_before[cn]["best"] or {}).get("url", "").endswith(tail) for cn, tail in rcc_own.items()),
      "under S646's rule as it stood, none of the five reads its own page")
check(not C.ge_page_names_program({"h1": "Psychology for Transfer - Associate in Arts for Transfer (ADT) - AA568 (CalGETC)"},
                                  {"title": "Sociology", "award": "A.A- T Degree"})
      and C.ge_page_names_program({"h1": "Psychology for Transfer - Associate in Arts for Transfer (ADT) - AA568 (CalGETC)"},
                                  {"title": "Psychology", "award": "A.A- T Degree"}),
      "a degree's page names its own program, never a sibling's")

# The second reader's findings on #3324 (S653): ge_page_owner() gives a pattern's page to the one listed program
# every component its heading prints agrees with (title words, award, version), or to none.
def _gp(*rows):
    return [{"control_number": cn, "title": t, "award": a} for cn, t, a in rows]


mv_list = _gp(("30150", "Administration of Justice", "A.S. Degree"),
              ("30151", "Administration of Justice", "Certificate of Achievement requiring 16S/24Q"),
              ("37196", "Administration of Justice", "A.S. T Degree"),
              ("37533", "Art History", "A.A- T Degree"), ("33240", "History", "A.A- T Degree"),
              ("43792", "Physics", "A.S. T Degree"))
mv_head = {"h1": "Administration of Justice - Associate in Science for Transfer (ADT) - MAS643 (Cal-GETC)"}
check((C.ge_page_owner(mv_head, mv_list) or {}).get("control_number") == "37196",
      "award: a page that says it is a transfer degree goes to the A.S.-T, never the A.S. (30150) or the certificate")
check((C.ge_page_owner({"h1": "Music - Associate in Arts (CalGETC)"},
                       _gp(("1", "Music", "A.A- T Degree"), ("2", "Music", "A.A. Degree"))) or {}).get("control_number") == "2",
      "award: a page that names a local award goes to that award")
check((C.ge_page_owner({"h1": "Art History - Associate in Arts for Transfer (ADT) - MAA743 (Cal-GETC)"}, mv_list) or {})
      .get("control_number") == "37533", "title: the Art History page is Art History's, never History's")
check((C.ge_page_owner({"h1": "Social Justice: African American Studies - Associate in Arts for Transfer (ADT) - AA1074 (CalGETC)"},
                       _gp(("31163", "American Studies", "A.A- T Degree"),
                           ("43897", "Social Justice: African American Studies", "A.A- T Degree"))) or {})
      .get("control_number") == "43897",
      "title: the Social Justice page goes to the listed title naming more of it, never American Studies")
cs = _gp(("30578", "Communication Studies", "A.A- T Degree"), ("42892", "Communication Studies 2.0", "A.A- T Degree"))
check((C.ge_page_owner({"h1": "Communication Studies 2.0 - Associate in Arts for Transfer (ADT) - AA1059(CalGETC)"}, cs) or {})
      .get("control_number") == "42892"
      and (C.ge_page_owner({"h1": "Communication Studies - Associate in Arts for Transfer (ADT) - AA600 (CalGETC)"}, cs) or {})
      .get("control_number") == "30578",
      "version: a 2.0 heading goes to the 2.0 program, a heading with none to the sibling with none")
check((C.ge_page_owner({"h1": "Physics 2.0 - Associate in Science for Transfer (ADT) - MAS1108 (Cal-GETC)"}, mv_list) or {})
      .get("control_number") == "43792",
      "version: Moreno Valley's one Physics, listed with no version, keeps its 2.0 page")
check((C.ge_page_owner({"h1": "Kinesiology T032948G AA-T Cal-GETC 21-24 - 21-24"},
                       _gp(("32948", "Kinesiology", "A.A- T Degree"))) or {}).get("control_number") == "32948",
      "control: a heading printing the program's control number is its page, its unit counts no version")
# The third reader's synthetic headings (S653): every identity the heading prints agrees, both ways.
_phys = _gp(("1", "Physics", "A.S. T Degree"), ("2", "Physics 2.0", "A.S. T Degree"))
for _h in ("Physics 2 - Associate in Science for Transfer (CalGETC)", "Physics v2 - Associate in Science for Transfer (CalGETC)",
           "Physics Version 2 - Associate in Science for Transfer (CalGETC)"):
    check((C.ge_page_owner({"h1": _h}, _phys) or {}).get("control_number") == "2",
          "version in any spelling: %r goes to Physics 2.0, never Physics" % _h)
check((C.ge_page_owner({"h1": "Chemistry 2.0 AS-T Cal-GETC 37.5"},
                       _gp(("1", "Chemistry", "A.S. T Degree"), ("2", "Chemistry 2.0", "A.S. T Degree"))) or {})
      .get("control_number") == "2", "version: a number after the award is units, never a version (37.5)")
_span = _gp(("1", "Spanish I", "Certificate of Achievement"), ("2", "Spanish II", "Certificate of Achievement"))
check((C.ge_page_owner({"h1": "Spanish II - Certificate of Achievement (CalGETC)"}, _span) or {}).get("control_number") == "2"
      and C.ge_page_owner({"h1": "Spanish II - Certificate of Achievement (CalGETC)"}, _span[:1]) is None,
      "identity: Spanish II is Spanish II's page, never Spanish I's")
check(C.ge_page_owner({"h1": "Accounting Level II (CalGETC)"}, _gp(("1", "Accounting Level I", "Certificate of Achievement"))) is None,
      "identity: Level II is never Level I's")
check(C.ge_page_owner({"h1": "Kinesiology Option B - Associate in Arts (CSU GE)"}, _gp(("1", "Kinesiology Option A", "A.A. Degree"))) is None,
      "identity: Option B is never Option A's")
_ba = {"h1": "Business Administration: Accounting - Associate in Science (IGETC)"}
check(C.ge_page_owner(_ba, _gp(("1", "Business Administration", "A.S. Degree"),
                               ("2", "Business Administration: Management", "A.S. Degree"))) is None
      and C.ge_page_owner(_ba, _gp(("1", "Business Administration", "A.S. Degree"))) is None,
      "title: an emphasis after a colon is never plain Business Administration's")
check(C.ge_page_owner({"h1": "Psychology (UC) - Associate in Arts (IGETC)"}, _gp(("1", "Psychology (CSU)", "A.A. Degree"))) is None,
      "title: Psychology (UC) is never Psychology (CSU)'s")
check((C.ge_page_owner({"h1": "Equine Science AS P002809C Cal-GETC (34 units) LACCD GE (21 units)"},
                       _gp(("02809", "Equine Science", "A.S. Degree"))) or {}).get("control_number") == "02809",
      "noise: LACCD and GE beside the units name no program")
# A printed five-digit run alone never settles the owner (COBIx on #3324, S654): it names a listed program only when
# that program's title agrees with the heading's words at least one way; otherwise the title, award and version
# route decides. Owners written from the headings by hand.
_zip = {"h1": "Kinesiology - Associate in Arts for Transfer (ADT) - Riverside, CA 92506 (CalGETC)"}
check((C.ge_page_owner(_zip, _gp(("92506", "Nursing", "A.S. Degree"), ("32948", "Kinesiology", "A.A- T Degree"))) or {})
      .get("control_number") == "32948"
      and C.ge_page_owner(_zip, _gp(("92506", "Nursing", "A.S. Degree"))) is None,
      "control: a ZIP code that is a listed program's control number never makes Nursing the Kinesiology page's owner")
_cid = {"h1": "Music - Associate in Arts (CalGETC) MUS 10250"}
check((C.ge_page_owner(_cid, _gp(("10250", "Welding Technology", "Certificate of Achievement"),
                                  ("2", "Music", "A.A. Degree"))) or {}).get("control_number") == "2"
      and C.ge_page_owner(_cid, _gp(("10250", "Welding Technology", "Certificate of Achievement"))) is None,
      "control: a five-digit course id that is a listed program's control number never takes Music's page")
check((C.ge_page_owner({"h1": "Development T038461G AA-T Cal-GETC 10 9-10 19-20"},
                       _gp(("38461", "Child Development", "A.A- T Degree"), ("1", "Child Development", "A.S. Degree"),
                           ("2", "Human Development", "A.A. Degree"))) or {}).get("control_number") == "38461"
      and (C.ge_page_owner({"h1": "T031018H AS-T Cal-GETC 25 - 25"},
                           _gp(("31018", "Business Administration", "A.S. T Degree"),
                               ("3", "Business Administration", "A.S. Degree"))) or {}).get("control_number") == "31018",
      "control: a heading printing its own program's control number still resolves, a cut window with no title too")
# A control number in the district's own print (a campus letter, six digits, a letter) names its program with or
# without title words, wherever the award sits; a bare five-digit run only beside title words that agree with the
# program's title one way, so a wordless heading or a blank-titled program refuses it (COBIx 6887933755; the S654
# second reader's self-recall).
check(C.ge_page_owner({"h1": "LACCD 92506 Cal-GETC"}, _gp(("92506", "Nursing", "A.S. Degree"))) is None
      and C.ge_page_owner({"h1": "92506 Cal-GETC (34 units)"}, _gp(("92506", "Nursing", "A.S. Degree"))) is None,
      "control: a bare number in a heading with no title words names no program")
check(C.ge_page_owner({"h1": "Kinesiology 32948 AA-T Cal-GETC"}, _gp(("32948", "", "A.A- T Degree"))) is None
      and C.ge_page_owner({"h1": "32948 AA-T Cal-GETC"}, _gp(("32948", None, "A.A- T Degree"))) is None,
      "control: a listed program with a blank title is never named by a bare number")
check((C.ge_page_owner({"h1": "T031018H AS-T Cal-GETC 25 - 25"},
                       _gp(("31018", "Early Childhood Education", "A.S. T Degree"))) or {}).get("control_number") == "31018"
      and (C.ge_page_owner({"h1": "T039546G AAT Cal-GETC 18-19 - 18-19"},
                           _gp(("39546", "Social Justice Studies - Gender Studies", "A.A- T Degree"))) or {})
      .get("control_number") == "39546"
      and (C.ge_page_owner({"h1": "AA-T V032851G Cal-GETC"}, _gp(("32851", "Geography", "A.A- T Degree"))) or {})
      .get("control_number") == "32851"
      and (C.ge_page_owner({"h1": "T042296D C 8.5 - 8.5"}, _gp(("42296", "Welding", "Certificate of Achievement"))) or {})
      .get("control_number") == "42296",
      "control: a district-print number names its program in a heading with no title words, the award before or after")
# LA Mission's "ASSOCIATE OF ARTS (AA) Accounting (M003340C)" refused under the cut-window rule: ge_identity reads a
# heading's title words before its award, and this heading begins with the award, so it read as wordless.
check((C.ge_page_owner({"h1": "ASSOCIATE OF ARTS (AA) Accounting (M003340C)"},
                       _gp(("03340", "Accounting", "A.A. Degree"), ("03341", "Accounting", "Certificate of Achievement")))
       or {}).get("control_number") == "03340",
      "control: a heading that leads with its award names the program its district-print number prints")
check((C.ge_page_owner({"h1": "Kinesiology T032948G AA-T Cal-GETC"}, _gp(("32948", "", "A.A- T Degree"))) or {})
      .get("control_number") == "32948", "control: a district-print number names its program though the title is blank")
# The three cut windows on 38461 (Child and Adolescent Development) each print T038461G, the district's own number for
# the program: the number names it, so each owns 38461. The words beside it are a PDF window's cut ("Development"), an
# abbreviation ("Child Dev") or a fragment ("elopment"), and the number is what identifies the page.
_cad = _gp(("38461", "Child and Adolescent Development", "A.A- T Degree"), ("38462", "Child Development", "A.S. Degree"))
check(all((C.ge_page_owner({"h1": h + " T038461G AA-T Cal-GETC 10 9-10 19-20"}, _cad) or {}).get("control_number")
          == "38461" for h in ("Development", "Child Dev", "elopment")),
      "control: each of three cut windows printing T038461G owns 38461, whatever fragment of the title it prints")

# The self-recall (S654): every filed heading that prints exactly one listed program's control number, with the program
# that number identifies (tests/fixtures/ge_control_recall_s654.json, measured 2026-11-15). The expected owner comes
# from the printed number, never from the title logic. Every district-print heading names its program and no heading
# names a wrong one; a bare number beside label words ("STATE CODE 02808", "Control Number: 11909") refuses by rule.
with open(os.path.join(ROOT, "tests", "fixtures", "ge_control_recall_s654.json")) as _fh:
    GE_RECALL = json.load(_fh)["colleges"]
_rc = {"district": [0, 0, 0], "bare": [0, 0, 0]}   # right, none, wrong
_rc_wrong = []
for _slug, _c in sorted(GE_RECALL.items()):
    _progs = _gp(*_c["programs"])
    for _h, _want in _c["headings"]:
        _kind = "district" if C.DISTRICT_CONTROL.search(C.GE_PATTERN.sub(" ", _h)) else "bare"
        _got = (C.ge_page_owner({"h1": _h}, _progs) or {}).get("control_number")
        _rc[_kind][0 if _got == _want else (1 if _got is None else 2)] += 1
        if _got not in (None, _want):
            _rc_wrong.append((_slug, _h[:50], _want, _got))
print("report: self-recall over %d filed headings printing a control number: district print %d right, %d none; "
      "bare %d right, %d none; %d wrong" % (sum(map(sum, _rc.values())), _rc["district"][0], _rc["district"][1],
                                             _rc["bare"][0], _rc["bare"][1], len(_rc_wrong)))
check(_rc["district"] == [589, 0, 0] and _rc["bare"][2] == 0 and sum(_rc["bare"]) == 250 and not _rc_wrong,
      "self-recall: all 589 district-print headings name their program and none of the 839 names a wrong one: %r %r"
      % (_rc, _rc_wrong[:3]))
check(C.ge_pattern("California General Education Transfer Curriculum")
      and C.ge_pattern("Intersegmental General Education Transfer Curriculum")
      and C.ge_pattern("Intersegmental GE Transfer Curriculum")
      and C.ge_pattern("California State University General Education"),
      "the patterns under their long names (Crafton Hills, Victor Valley, Taft, Skyline) are patterns")

# HAND-CHECKED. Every filed pattern page that more than one listed program could own (programs whose title
# words the heading names), with its owner written from the heading's own text: the award code or words (AA-T,
# AS-T, "for Transfer", AS, AA), the version ("2.0") and the full title. Read from the headings, not from the rule
# or the filed claim (the filed claim is wrong for Riverside City's four 2.0 pages and Moreno Valley's MAS643).
# 29 pages: 13 award sibling sets, 4 version sibling sets, 7 longer-title sets (Art History, Social Justice),
# and five LA Trade-Tech PDF windows whose cut headings print the program's own control number (T031018H).
GE_OWNERS = {
    # award siblings: the heading prints AS or AA, a degree, never the certificate of the same title
    ("los_angeles_pierce", "Equine Science AS P002809C"): "02809",
    ("los_angeles_pierce", "Administrative Professional AA P002820C"): "02820",
    ("los_angeles_pierce", "Legal Office Procedures AA P002821C"): "02821",
    ("los_angeles_pierce", "Numerical Control Programming AS P002831C"): "02831",
    # award siblings: the heading prints AA-T or AS-T, the transfer degree
    ("los_angeles_trade_technical", "English T032905G AA-T"): "32905",
    ("los_angeles_valley", "Geography AA-T V032850G"): "32850",
    ("los_angeles_valley", "Geology AS-T V036004H"): "36004",
    ("moreno_valley", "Administration of Justice - Associate in Science for Transfer (ADT) - MAS643"): "37196",
    ("moreno_valley", "Early Childhood Education - Associate in Science for Transfer (ADT) - MAS530"): "31220",
    ("norco", "Administration of Justice - Associate in Science for Transfer (ADT) - NAS643"): "35853",
    ("riverside_city", "Early Childhood Education - Associate in Arts for Transfer (ADT) - AS530"): "31218",
    ("riverside_city", "Administration of Justice - Associate in Science for Transfer (ADT) - AS643"): "31456",
    ("riverside_city", "Music - Associate in Arts for Transfer (ADT) - AA705"): "32075",
    # version siblings: the heading prints 2.0
    ("riverside_city", "Communication Studies 2.0 - Associate in Arts for Transfer (ADT) - AA1059"): "42892",
    ("riverside_city", "Mathematics 2.0 - Associate in Science for Transfer (ADT) - AS1107"): "46237",
    ("riverside_city", "Physics 2.0 for Transfer - Associate in Science for Transfer (ADT) - AS1108"): "46317",
    ("riverside_city", "Business Administration 2.0 - Associate in Science for Transfer (ADT) - AS1002"): "41364",
    # longer titles: the heading's full title, never History or American Studies
    ("los_angeles_valley", "Art History AA-T V032117G"): "32117",
    ("moreno_valley", "Art History - Associate in Arts for Transfer (ADT) - MAA743"): "37533",
    ("norco", "Art History - Associate in Arts for Transfer (ADT) - NAA743"): "37232",
    ("riverside_city", "Art History - Associate in Arts for Transfer (ADT) - AA743"): "32912",
    ("riverside_city", "Social Justice Studies: Asian American Studies - Associate of Arts for Transfer (ADT) - AA1072"): "43695",
    ("riverside_city", "Social Justice: African American Studies - Associate in Arts for Transfer (ADT) - AA1074"): "43897",
    ("riverside_city", "Social Justice: Native American and Indigenous Studies - Associate in Arts for Transfer (ADT)"): "44469",
    # control numbers: the heading prints the program's own
    ("los_angeles_trade_technical", "T031018H AS-T"): "31018",
    ("los_angeles_trade_technical", "Development T038461G AA-T"): "38461",
    ("los_angeles_trade_technical", "T039546G AAT"): "39546",
    ("los_angeles_trade_technical", "Dietetics T040026H AST"): "40026",
    ("los_angeles_trade_technical", "Administration 2.0 T042785H AS-T"): "42785",
}
# Read on a committed fixture, never the live filings (COBIx on #3324, S654; p-test-reads-live-review-file-s649):
# tests/fixtures/ge_page_owner_s653.json holds every filed pattern page's address, heading and title, the claims
# filed on it, and the listed programs that can bear on its owner, measured 2026-11-15 on the 118 filed colleges
# (40 with a pattern page). A new filing changes the live counts printed below and never these.
with open(os.path.join(ROOT, "tests", "fixtures", "ge_page_owner_s653.json")) as _fh:
    GE_FIX = json.load(_fh)["colleges"]
ge_seen, ge_two, ge_allow, ge_refuse, ge_cache_off, ge_cache_n = {}, [], set(), set(), [], 0


def _ge_fix(slug, c):
    return (slug, _gp(*c["programs"]), [{"url": u, "h1": h, "title": t} for u, h, t in c["pages"]], c["claims"])


for _slug, _progs, _pages, _claims in (_ge_fix(k, v) for k, v in sorted(GE_FIX.items())):
    for _cn, _i in _claims:
        _p = next(p for p in _progs if p["control_number"] == _cn)
        if not C.ge_pattern(_p["title"]):
            (ge_allow if C.ge_page_names_program(_pages[_i], _p, _progs) else ge_refuse).add((_slug, _cn))
    _cache: dict = {}
    for _pg in _pages:
        _owners = [p["control_number"] for p in _progs if not C.ge_pattern(p["title"])
                   and C.ge_page_names_program(_pg, p, _progs)]
        # assign()'s cache: the owner read once per page gives every program the answer the uncached call gives
        _cached = [p["control_number"] for p in _progs if not C.ge_pattern(p["title"])
                   and C.ge_page_names_program(_pg, p, _progs, _cache)]
        if _cached != _owners:
            ge_cache_off.append((_slug, _pg["url"], _owners, _cached))
        if len(_owners) > 1:
            ge_two.append((_slug, _pg["url"], _owners))
        _head = _pg.get("h1") or _pg.get("title") or ""
        for (_k, _start), _cn in GE_OWNERS.items():
            if _k == _slug and _head.replace("\xa0", " ").startswith(_start):
                ge_seen[(_k, _start)] = _owners
    # one owner per distinct heading, none where only the pattern's own program is listed (it never asks)
    ge_cache_n += len(_cache) == (len({(pg["h1"], pg["title"]) for pg in _pages})
                                  if any(not C.ge_pattern(p["title"]) for p in _progs) else 0)
check(all(C.ge_pattern_page(pg) for _, _, pgs, _ in (_ge_fix(k, v) for k, v in GE_FIX.items()) for pg in pgs),
      "every fixture page is a pattern page")
check(ge_cache_off == [] and ge_cache_n == len(GE_FIX) == 40,
      "the owner cached once per page agrees with the uncached owner on every fixture page and program: %r"
      % ge_cache_off[:2])
check(ge_two == [], "no filed pattern page is allowed to two programs: %r" % ge_two[:3])
check(len(ge_seen) == len(GE_OWNERS) == 29,
      "every hand-checked sibling page is among the fixture's pages (%d of %d)" % (len(ge_seen), len(GE_OWNERS)))
check(all(ge_seen.get(k) == [cn] for k, cn in GE_OWNERS.items()),
      "each hand-checked sibling page goes to the owner its heading names: %r"
      % [(k[0], k[1][:30], ge_seen.get(k), cn) for k, cn in GE_OWNERS.items() if ge_seen.get(k) != [cn]][:4])
# Measured on the fixture, not hand-checked: the filed claims on a pattern's page S646's rule refused whole (140),
# as the rule reads them now. Moreno Valley's 30150 on MAS643 and Riverside City's 30578, 32692, 32745 and 33829 on
# their 2.0 siblings' pages are refused; the rest are a pattern's own page another program claimed.
check(len(ge_allow) == 88 and len(ge_refuse) == 52,
      "88 fixture claims on a pattern's page allowed, 52 refused (%d, %d)" % (len(ge_allow), len(ge_refuse)))
# A report line, never a check: the same counts on the live filings, which move with every new filing.
_live_allow = _live_refuse = 0
for _path in sorted(glob.glob(os.path.join(ROOT, "kb", "program_requirements_college", "*", "sources.json"))):
    _src = [s for s in json.load(open(_path)) if isinstance(s, dict)]
    _progs = _gp(*[(s["control_number"], s.get("title"), s.get("award")) for s in _src])
    for s in _src:
        _own = s.get("source") or {}
        if _own.get("url") and C.ge_pattern_page(_own) and not C.ge_pattern(s.get("title")):
            _p = next(p for p in _progs if p["control_number"] == s["control_number"])
            if C.ge_page_names_program(_own, _p, _progs):
                _live_allow += 1
            else:
                _live_refuse += 1
print("report: live filed claims on a pattern's page: %d allowed, %d refused (fixture: 88, 52)"
      % (_live_allow, _live_refuse))
check({("moreno_valley", "30150"), ("riverside_city", "30578"), ("riverside_city", "32692"),
       ("riverside_city", "32745"), ("riverside_city", "33829")} <= ge_refuse,
      "the five wrong filed claims (30150 and the four 2.0 pages' plain siblings) are refused")
mv_rs = GE_ASSIGN["moreno_valley"]
mv_pages = {}
for s in mv_rs:
    mv_pages.setdefault(s["source"]["url"], (s["source"]["h1"], set()))[1].update(s["codes_found"])
mv_pages = [page(u, h, h + "\n" + "\n".join(_printed(c) + " Course" for c in sorted(cs)) + "\nTotal 18 units")
            for u, (h, cs) in mv_pages.items()]
mv_given = C.assign([{"control_number": s["control_number"], "title": s["title"], "award": s["award"],
                      "closed_list": [{"code": _printed(c)} for c in s["codes_found"]]} for s in mv_rs], mv_pages)
check("MAS643" not in ((mv_given["30150"]["best"] or {}).get("heading") or "")
      and "MAS643" in ((mv_given["37196"]["best"] or {}).get("heading") or ""),
      "on Moreno Valley's filed pages the A.S.-T keeps MAS643 and the A.S. never takes it: %r"
      % {k: (mv_given[k]["best"] or {}).get("heading", "")[-26:] for k in ("30150", "37196")})

# Two different current programs never share one page's list on a title tie alone (the S646 conductor's
# ruling). Glendale's titles nest, and each pair tied on the longer title's page (capture 43366669415's
# shared_pages; statuses from coci_programs_data.js): the page goes to the program whose full title its
# own heading prints, and the other moves on to its own page.
NEST_TAB = "Completion Requirements\nCD 101 Child Growth\nCD 102 Families\nCD 110 Curriculum\nTotal Required Credits\n27"


def nest_page(code, name):
    url = GL_ROOT + "/programs/%s/%s" % (urllib.parse.quote(code, safe=""), GL_SUFFIX)
    return C.cd_page({"url": url, "final_url": url, "title": "%s Program | Glendale Community College Catalog" % code,
                      "body": NEST_TAB, "content": NEST_TAB}, {"code": code, "name": name})


nest_courses = [{"code": c} for c in ("CD 101", "CD 102", "CD 110")]
cd_teacher = {"control_number": "02599", "title": "Child Development: Teacher", "award": "A.S. Degree",
              "status": "Active", "closed_list": nest_courses}
cd_master = {"control_number": "11191", "title": "Child Development: Master Teacher", "award": "A.S. Degree",
             "status": "Active", "closed_list": nest_courses}
mt_page = nest_page("CDMT-AS", "Child Development: Master Teacher - Associate of Science")
tp_page = nest_page("CDTP-AS", "Child Development: Teacher - Associate of Science")
nest_given = C.assign([cd_teacher, cd_master], [mt_page])
check((nest_given["11191"]["best"] or {}).get("url", "").startswith(GL_ROOT + "/programs/CDMT-AS")
      and nest_given["02599"]["best"] is None,
      "the Master Teacher page goes to Master Teacher alone; Teacher reads no page from it: %r"
      % {k: (v["best"] or {}).get("url") for k, v in nest_given.items()})
nest_given = C.assign([cd_teacher, cd_master], [mt_page, tp_page])
check((nest_given["11191"]["best"] or {}).get("url", "").startswith(GL_ROOT + "/programs/CDMT-AS")
      and (nest_given["02599"]["best"] or {}).get("url", "").startswith(GL_ROOT + "/programs/CDTP-AS"),
      "with its own page in the capture, Teacher reads its own: %r"
      % {k: (v["best"] or {}).get("url") for k, v in nest_given.items()})
mg_page = nest_page("MGMTII-C", "Management II - Certificate of Achievement")
mg1 = {"control_number": "45395", "title": "Management I", "award": "Certificate of Achievement requiring 8S/12Q",
       "status": "Active", "closed_list": nest_courses}
mg2 = {"control_number": "19559", "title": "Management II", "award": "Certificate of Achievement requiring 16S/24Q",
       "status": "Active", "closed_list": nest_courses}
it_page = nest_page("ITT-C", "Information Technology Technician - Certificate of Achievement")
it1 = {"control_number": "37070", "title": "Information Technology", "award": "Certificate of Achievement requiring 16S/24Q",
       "status": "Active", "closed_list": nest_courses}
it2 = {"control_number": "41573", "title": "Information Technology Technician",
       "award": "Certificate of Achievement requiring 16S/24Q", "status": "Active", "closed_list": nest_courses}
mg_given, it_given = C.assign([mg1, mg2], [mg_page]), C.assign([it1, it2], [it_page])
check(mg_given["19559"]["best"] and mg_given["45395"]["best"] is None
      and it_given["41573"]["best"] and it_given["37070"]["best"] is None,
      "Management II and Information Technology Technician keep their own pages: %r"
      % [sorted(k for k, v in g.items() if v["best"]) for g in (mg_given, it_given)])
# Two records of one program, an Active one beside its Teachout Only one, still share (COM2.0-AAT: 30814
# Communication Studies, Teachout Only, and 44951 Communication Studies 2.0, Active, both 18 units).
com_page = nest_page("COM2.0-AAT", "Communication Studies 2.0 - Associate in Arts for Transfer")
com_old = {"control_number": "30814", "title": "Communication Studies", "award": "A.A- T Degree",
           "status": "Active - Teachout Only", "closed_list": nest_courses}
com_new = {"control_number": "44951", "title": "Communication Studies 2.0", "award": "A.A- T Degree",
           "status": "Active", "closed_list": nest_courses}
com_given = C.assign([com_old, com_new], [com_page])
check(com_given["30814"]["best"] and com_given["44951"]["best"],
      "an old and a new record of one program still share its page")
check(C.heading_title("Child Development: Master Teacher - Associate of Science associate in science")
      == "child development master teacher" and C.heading_title("Public Health Science, A.S.-T") == "public health science",
      "a heading's title part is read before its award tail or its comma")

# route=slow: the whole read at the re-read's pace, stopping at its first challenge; a read so stopped is
# filed and never extracted.
asked, fake = gl_session({"SC-AA"})
P.load = fake
slow2 = _ChallengeReader({})
try:
    sl_info: dict = {}
    sl_pages = C._cd_read(slow2, GL_ROOT, GL_PROGS, sl_info, dict(heard0), {}, slow=True)
finally:
    P.load = real_load
check([p["code"] for p in sl_pages] == ["ACCTG-AS", "GB-AS", "GB-C"] and sl_info["challenged"] == ["SC-AA", "MC-AS"]
      and sl_info["slow"] == {"delay_s": 12.0, "stopped_at": "SC-AA", "not_tried": 1} and slow2.delay == 12.0,
      "a slow read reads every code at 12 s and stops at the first challenge: %r" % sl_info.get("slow"))
check(C.is_slow("slow") and not C.is_slow("site") and C.prefer_site("coursedog", "slow"), "route=slow is a site read")
with tempfile.TemporaryDirectory() as td:
    open(os.path.join(td, "capture.json"), "w").write(json.dumps({"coursedog": {"slow": sl_info["slow"]}}))
    stopped = C.reread_capture(td)
    open(os.path.join(td, "capture.json"), "w").write(json.dumps({"coursedog": {"slow": {"delay_s": 12.0}}}))
    check(stopped and not C.reread_capture(td), "a slow read a challenge stopped is partial; one that finished is not")
# ── Diablo Valley's area pages write the slash form too (S645, page read 43363340544) ──
# Administration of Justice links program,<slug>; Dental Assisting, Music, Psychology, Spanish,
# Kinesiology and Early Childhood Education link program/<slug> on the same catalog, and the step's
# program_links names the comma form, so run 43353452924 took none of them (115 not found).
# The fixture is read 8's own links.
DVC_LOADS_8 = {
    DVC_SITE + "?page=0": {"access": "ok", "status": 200, "links": [
        {"text": "Learn more about\nAdministration of Justice", "href": AREA + "administration-justice"},
        {"text": "Learn more about\nDental Assisting", "href": AREA + "dental-assisting"},
        {"text": "Learn more about\nMusic", "href": AREA + "music"}]},
    DVC_SITE + "?page=1": {"access": "ok", "status": 200, "links": []},
    AREA + "administration-justice": {"access": "ok", "status": 200, "links": [
        {"text": "Associate in Science for Transfer - Administration of Justice",
         "href": DVC_EL + "program,a-s-in-administration-of-justice-for-transfer-fall-2025"}]},
    AREA + "dental-assisting": {"access": "ok", "status": 200, "links": [
        {"text": "Associate in Science - Dental Assisting", "href": DVC_EL + "program/a-s-in-dental-assisting-fall-2026"},
        {"text": "Certificate of Achievement - Dental Assisting",
         "href": DVC_EL + "program/certificate-of-achievement-in-dental-assisting-fall-2026"},
        {"text": "Certificate of Completion - Exploration of Dentistry",
         "href": DVC_EL + "program/certificate-of-completion-exploration-of-dentistry-fall-2025"},
        {"text": "Dental Hygiene", "href": AREA + "dental-hygiene"}]},
    AREA + "music": {"access": "ok", "status": 200, "links": [
        {"text": "Associate in Arts - Music", "href": DVC_EL + "program/a-a-in-music-fall-2026"},
        {"text": "Associate in Arts for Transfer - Music", "href": DVC_EL + "program/a-a-in-music-for-transfer-fall-2026"},
        {"text": "Same award, comma form", "href": DVC_EL + "program,a-a-in-music-fall-2026"},
        {"text": "Old year", "href": "https://dvc.elumenapp.com/catalog/DVC2025-2026Catalog/program/old-fall-2020"},
        {"text": "Another host", "href": "https://lmc.elumenapp.com/catalog/DVC2026-2027Catalog/program/x"}]},
}
dvc_asked.clear()


def dvc_load_8(reader, url, cache, spa):
    return dict(DVC_LOADS_8.get(url) or {"access": "ok", "status": 200, "links": []})


P.load, C.el_fetch = dvc_load_8, dvc_fetch
try:
    rep8 = {}
    pages8 = C.el_pages_fast(None, DVC_START, rep8, DVC_STEP, {})
finally:
    P.load, C.el_fetch = real_load, real_fetch
check([g["url"] for g in pages8] == [
          DVC_EL + "program,a-s-in-administration-of-justice-for-transfer-fall-2025",
          DVC_EL + "program/a-s-in-dental-assisting-fall-2026",
          DVC_EL + "program/certificate-of-achievement-in-dental-assisting-fall-2026",
          DVC_EL + "program/certificate-of-completion-exploration-of-dentistry-fall-2025",
          DVC_EL + "program/a-a-in-music-fall-2026",
          DVC_EL + "program/a-a-in-music-for-transfer-fall-2026"]
      and rep8["elumen"]["index"]["index_programs"] == 6
      and sum(1 for u in dvc_asked if ",program," in u) == 6,
      "a comma-form step takes an area's slash-form awards too, each at the address the area writes, "
      "one award in both forms once, and still no other catalog or host: %s" % [g["url"] for g in pages8])
rx = re.compile(DVC_STEP["catalog"]["program_links"], re.I)
check(C.el_index_link_named(rx, DVC_EL + "program/a-a-in-music-fall-2026")
      and C.el_index_link_named(rx, DVC_EL + "program,a-a-in-music-fall-2026")
      and not C.el_index_link_named(rx, "https://dvc.elumenapp.com/catalog/DVC2025-2026Catalog/program/old-fall-2020")
      and not C.el_index_link_named(rx, DVC_EL + "department/music")
      and C.el_index_link_named(re.compile(r"catalog/X/program/"), "https://h/catalog/X/program,a")
      and not C.el_index_link_named(re.compile(r"catalog/X/program/"), "https://h/catalog/Y/program,a")
      and C.el_index_link_named(re.compile(r"catalog/X/program/", re.I), "https://h/catalog/X/Program,a"),
      "program_links names either form of one award's address, and nothing the swap does not make")

# ── capture() itself, once for each route (S646) ────────────────────────────
# route=slow formatted the re-read's plan and raised UnboundLocalError inside capture() (run on
# ce434a8b), while every test called _cd_read directly. Each route value must complete a capture.
class _CapPage:
    def on(self, *a):
        pass

    def remove_listener(self, *a):
        pass


class _CapReader:
    def __init__(self, delay_ms):
        self.delay, self.loads, self.page, self.request = delay_ms / 1000.0, 0, _CapPage(), None


class _CapClose:
    def close(self):
        pass

    def stop(self):
        pass


CAP_COLLEGE = "Glendale Community College"
CAP_REG = {"catalog_url": GL_ROOT + "/", "catalog_platform": "coursedog", "catalog_year": "2026-2027",
           "procedure": {"catalog": {"start": "https://www.glendale.edu/catalog", "follow": "2025-2026", "format": "pdf"}}}
CAP_PROGS = [{"control_number": "11143", "title": "General Business", "award": "A.S. Degree", "status": "Active",
              "shape": "degree", "load_id": None, "closed_list": [{"code": "GB 101"}, {"code": "GB 102"}]},
             {"control_number": "02588", "title": "Speech/Communication", "award": "A.A. Degree", "status": "Active",
              "shape": "degree", "load_id": None, "closed_list": [{"code": "COMM 101"}, {"code": "COMM 102"}]}]


def _cap_list(reader, start, report):
    report.setdefault("coursedog", {"root": GL_ROOT}).update(listed=len(GL_PROGS), programs=len(GL_PROGS), errors=[])
    return [dict(p) for p in GL_PROGS]


def run_capture(route, refused=()):
    saved = (C.college_programs, P.fetch_registry, C.hand_filed, P.open_reader, C.cd_list, P.load, C.pdf_start,
             C.COLLEGE_DIR, os.environ.get("CAPTURE_ROUTE"))
    with tempfile.TemporaryDirectory() as td:
        filed = os.path.join(td, "colleges", C.slug_of(CAP_COLLEGE))
        os.makedirs(filed)
        open(os.path.join(filed, "capture_preview.json"), "w").write(json.dumps(
            {"started": "2026-11-13T04:38:11Z", "run": "1", "coursedog": {"missed": ["SC-AA"], "requisites_suffix": GL_SUFFIX}}))
        _, fake = gl_session(set(refused))
        C.college_programs = lambda college: [dict(p) for p in CAP_PROGS]
        P.fetch_registry = lambda college: dict(CAP_REG)
        C.hand_filed = lambda college: None
        P.open_reader = lambda delay: (_CapClose(), _CapClose(), _CapReader(delay))
        C.cd_list, P.load = _cap_list, fake
        C.pdf_start = lambda reader, reg, cache, report: (None, 0)
        C.COLLEGE_DIR = os.path.join(td, "colleges")
        os.environ["CAPTURE_ROUTE"] = route
        out = os.path.join(td, "out")
        try:
            code = C.capture(CAP_COLLEGE, out)
            with open(os.path.join(out, "capture.json")) as fh:
                rep = json.load(fh)
        except Exception as exc:   # a route that cannot complete a capture fails here
            code, rep = "raised %s: %s" % (type(exc).__name__, exc), {}
        finally:
            (C.college_programs, P.fetch_registry, C.hand_filed, P.open_reader, C.cd_list, P.load, C.pdf_start,
             C.COLLEGE_DIR, env) = saved
            if env is None:
                os.environ.pop("CAPTURE_ROUTE", None)
            else:
                os.environ["CAPTURE_ROUTE"] = env
    return code, rep


for route in ("site", "challenged", "slow", "pdf", ""):
    code, rep = run_capture(route, refused={"SC-AA"} if route == "slow" else ())
    check(code == 0 and rep.get("by_method"), "route=%r completes a capture: %r" % (route, code))
code, rep = run_capture("challenged")
check(rep.get("reread", {}).get("codes") == ["SC-AA"] and rep["route"].startswith("challenged")
      and (rep["coursedog"]["reread"] or {}).get("asked") == 1,
      "route=challenged reads the filed capture's refused codes: %r" % rep.get("route"))
code, rep = run_capture("slow", refused={"SC-AA"})
check(rep.get("slow") and rep["route"].startswith("slow") and rep["coursedog"]["slow"].get("stopped_at") == "SC-AA"
      and [p["control_number"] for p in rep.get("page_challenged") or []] == ["02588"],
      "route=slow stops at the challenge and files the program it refused as page_challenged: %r"
      % rep.get("coursedog", {}).get("slow"))
code, rep = run_capture("pdf")
check("pdf" in rep and "coursedog" not in rep, "route=pdf reads the PDF procedure step")

# heading_owner reads the full heading first (S646 review): "Child Development - Teacher" goes to that
# title, never to "Child Development", whose title is the heading's cut form.
dash_page = nest_page("CDT-C", "Child Development - Teacher")
dash_page["h1"] = dash_page["title"] = "Child Development - Teacher, A.S."
cd_plain = {"control_number": "70001", "title": "Child Development", "award": "A.S. Degree", "status": "Active",
            "closed_list": nest_courses}
cd_dash = {"control_number": "70002", "title": "Child Development - Teacher", "award": "A.S. Degree", "status": "Active",
           "closed_list": nest_courses}
dash_given = C.assign([cd_plain, cd_dash], [dash_page])
check(dash_given["70002"]["best"] and dash_given["70001"]["best"] is None,
      "a heading that is one claimant's full title goes to it before its cut form is read: %r"
      % sorted(k for k, v in dash_given.items() if v["best"]))
check(C.heading_forms("Child Development: Master Teacher - Associate of Science associate in science")
      == ["child development master teacher associate of science associate in science",
          "child development master teacher"],
      "a heading's readings, fullest first")
# Only a page that holds one program by construction (a Coursedog tab): a CourseLeaf page heading two
# programs' sections still serves both.
cl_page = dict(nest_page("CDMT-AS", "Child Development: Master Teacher - Associate of Science"), code=None, code_kind=None)
cl_given = C.assign([cd_teacher, cd_master], [cl_page])
check(cl_given["02599"]["best"] and cl_given["11191"]["best"],
      "a page with no program code is shared as before: %r" % sorted(k for k, v in cl_given.items() if v["best"]))

# A program's own Coursedog code, where a filed capture read it from its own page, decides which refused
# entry is its own before any title does.
with tempfile.TemporaryDirectory() as td:
    open(os.path.join(td, "capture_preview.json"), "w").write(json.dumps({"would_extract": {
        "list": [{"control_number": "11143", "url": GL_ROOT + "/programs/GB-AS/" + GL_SUFFIX}],
        "held_no_gain": [{"control_number": "02588", "url": GL_ROOT + "/programs/SPCH-AA/" + GL_SUFFIX}]}}))
    known = C.cd_known_codes(td, GL_ROOT)
check(known == {"11143": "GB-AS", "02588": "SPCH-AA"}, "the codes a filed capture read each program from: %r" % known)
# A known code counts only where the current catalog lists it (S647 review), so this catalog lists SPCH-AA.
GL_PROGS_SPCH = GL_PROGS + [{"code": "SPCH-AA", "name": "Speech - Associate of Arts"}]
by_code = C.cd_challenged_programs(gl_state, {"catalog": GL_PROGS_SPCH, "challenged": ["GB-AS", "SC-AA"]}, known)
check(by_code == {"11143": "GB-AS"},
      "a program whose own code was read elsewhere is not matched to a refused namesake by title: %r" % by_code)
by_gone = C.cd_challenged_programs(gl_state, {"catalog": GL_PROGS, "challenged": ["GB-AS", "SC-AA"]}, known)
check(by_gone == {"11143": "GB-AS", "02588": "SC-AA"},
      "a known code the current catalog no longer lists is not trusted, and the title decides: %r" % by_gone)

# A code two programs read is no program's own (S647 review): Glendale's capture 43366669415 read Child
# Development: Teacher (02599) from CDMT-AS, Master Teacher's tab, beside Master Teacher (11191). Trusted,
# that code skipped 02599's title match when its own tab (CDTP-AS) was refused and CDMT-AS loaded; the
# CDMT-AS tab then went to 11191 (heading_owner), 02599 read page_claimed and its passing record was not
# carried. A fixture only, never the committed captures.
CD_CAT = [{"code": "CDTP-AS", "name": "Child Development: Teacher - Associate of Science"},
          {"code": "CDMT-AS", "name": "Child Development: Master Teacher - Associate of Science"}]
cd_state = [{"control_number": "02599", "title": "Child Development: Teacher", "award": "A.S. Degree"},
            {"control_number": "11191", "title": "Child Development: Master Teacher", "award": "A.S. Degree"}]
with tempfile.TemporaryDirectory() as td:
    col, keep_dir, out_dir = os.path.join(td, "college"), os.path.join(td, "keep"), os.path.join(td, "out")
    os.makedirs(col)
    tab = lambda code: GL_ROOT + "/programs/" + code + "/" + GL_SUFFIX
    open(os.path.join(col, "capture_preview.json"), "w").write(json.dumps({"would_extract": {
        "list": [{"control_number": "02599", "url": tab("CDMT-AS")}, {"control_number": "11191", "url": tab("CDMT-AS")},
                 {"control_number": "11143", "url": tab("GB-AS")}],
        "held_no_gain": [{"control_number": "11143", "url": tab("GB-AS")}]}}))
    open(os.path.join(col, "capture_reread.json"), "w").write(json.dumps({"would_extract": {
        "list": [{"control_number": "02599", "url": tab("CDTP-AS")}]}}))
    shared_known = C.cd_known_codes(col, GL_ROOT)
    check(shared_known == {"02599": "CDTP-AS", "11143": "GB-AS"},
          "a code two control numbers read is dropped, a program's next code that is its own stays, and one "
          "program reading its own code twice keeps it: %r" % shared_known)
    os.remove(os.path.join(col, "capture_reread.json"))
    shared_known = C.cd_known_codes(col, GL_ROOT)
    cd_ref = C.cd_challenged_programs(cd_state, {"catalog": CD_CAT, "challenged": ["CDTP-AS"]}, shared_known)
    check(shared_known == {"11143": "GB-AS"} and cd_ref == {"02599": "CDTP-AS"},
          "02599's own refused tab is found by its title once the shared CDMT-AS is dropped: %r %r"
          % (shared_known, cd_ref))
    # An Active program and its Teachout Only record share one tab, and the title matches one of them: the
    # other, left with no page, still reads page_challenged when that tab is refused; one with a page does not.
    _, shared_of = C.cd_read_codes(col, GL_ROOT)
    check(shared_of == {"02599": ["CDMT-AS"], "11191": ["CDMT-AS"]}, "the codes each program shares: %r" % shared_of)
    ba_cat = [{"code": "BA2.0-AST", "name": "Business Administration 2.0 - Associate in Science for Transfer"}]
    ba_state = [{"control_number": "32267", "title": "Business Administration", "award": "A.S. T Degree"},
                {"control_number": "43038", "title": "Business Administration 2.0", "award": "A.S. T Degree"}]
    ba_shared = {"32267": ["BA2.0-AST"], "43038": ["BA2.0-AST"]}
    ba_info = {"catalog": ba_cat, "challenged": ["BA2.0-AST"]}
    check(C.cd_challenged_programs(ba_state, ba_info, {}, ba_shared, set()) == {"32267": "BA2.0-AST", "43038": "BA2.0-AST"}
          and C.cd_challenged_programs(ba_state, ba_info, {}, ba_shared, {"32267"}) == {"43038": "BA2.0-AST"}
          and C.cd_challenged_programs(ba_state, ba_info, {}, ba_shared) == {"43038": "BA2.0-AST"},
          "a shared refused tab marks a program left with no page, and only that one")
    check(C.cd_challenged_programs(ba_state, {"catalog": ba_cat + [{"code": "BA-AS", "name": "Business - A.S."}],
                                              "challenged": ["BA2.0-AST"]}, {"32267": "BA-AS"}, ba_shared, set())
          == {"43038": "BA2.0-AST"},
          "a program whose own code is known is not marked through a tab it shares (Glendale's Marketing II, "
          "19566, own MRKTII-C, beside SMM2-C)")
    # Then extract (its wiring: the page_challenged scan, shard 0 only) carries the filed record forward, with
    # the catalog year it was read from.
    for d in (os.path.join(keep_dir, "records"), os.path.join(out_dir, "sources")):
        os.makedirs(d)
    open(os.path.join(keep_dir, "capture.json"), "w").write(json.dumps({"catalog_year": "2025-2026", "run": "1"}))
    filed_rec = lambda cn: {"college": "Glendale Community College", "control_number": cn, "title": "T",
                            "award": "A.S. Degree", "source_url": "https://www.glendale.edu/catalog.pdf#page=9",
                            "extracted_run": "41055650373",
                            "record": {"program": {"measure": "units", "total_units": {"min": 24, "max": 24}}, "blocks": []},
                            "score": {"coverage": {"pass": True, "placed": 9, "listed": 9}, "invented": {"pass": True},
                                      "arithmetic": {"status": "equal"}, "pass": True}}
    # S647 (the conductor's decision on COBIx's finding 1, #3202): a passing filed record of a program read
    # not_found or page_claimed stays as filed, with the catalog year it was read from, and is named with the
    # reason; a failing one (02602), one the state lists in teach-out (02604: the S646 rule's case, a program
    # the college is retiring) or one whose source names no status (02605) is not kept.
    failing_rec = lambda cn: dict(filed_rec(cn), score={"coverage": {"pass": False, "placed": 2, "listed": 9},
                                                        "invented": {"pass": True}, "arithmetic": {"status": "equal"},
                                                        "pass": False})
    for cn, method, status, rec in (("02599", "page_challenged", "Active", filed_rec), ("11191", "sitemap_page", "Active", filed_rec),
                                    ("02600", "page_claimed", "Active", filed_rec), ("02601", "not_found", "Approved", filed_rec),
                                    ("02602", "not_found", "Active", failing_rec),
                                    ("02604", "page_claimed", "Active - Teachout Only", filed_rec),
                                    ("02605", "not_found", None, filed_rec)):
        C._write(os.path.join(keep_dir, "records", cn + ".json"), rec(cn))
        open(os.path.join(out_dir, "sources", cn + ".json"), "w").write(json.dumps(
            {"control_number": cn, "method": method, "coverage": 0.0, "text": "", "status": status,
             "title": "T", "award": "A.S. Degree",
             **({"lost_pages": [tab("CDMT-AS")]} if method == "page_claimed" else {}),
             **({"near_miss": {"why": "coarse net: the page's code tokens name 3 of 21 listed courses"}}
                if method == "not_found" else {})}))
    old_key = os.environ.get("SUPABASE_SERVICE_KEY")
    os.environ["SUPABASE_SERVICE_KEY"] = "test-only: no source has text, so no call is made"
    try:
        check(C.extract(out_dir, 1, 2, "43384599013", workers=1, keep_from=keep_dir) == 0
              and os.listdir(os.path.join(out_dir, "records")) == [],
              "only shard 0 carries refused records, so two shards never write one file twice")
        check(C.extract(out_dir, 0, 2, "43384599013", workers=1, keep_from=keep_dir) == 0,
              "extract runs over sources that need no model call")
    finally:
        if old_key is None:
            os.environ.pop("SUPABASE_SERVICE_KEY", None)
        else:
            os.environ["SUPABASE_SERVICE_KEY"] = old_key
    carried_files = sorted(os.listdir(os.path.join(out_dir, "records")))
    # S752 (r-no-hard-gates-confidence-bars-sam-2026-11-28, conversion 9): the failing not_found record is kept too.
    check(carried_files == ["02599.json", "02600.json", "02601.json", "02602.json"]
          and json.load(open(os.path.join(out_dir, "records", "02602.json"))).get("kept_failing") is True,
          "extract carries the page_challenged program's record, keeps the not_found and page_claimed ones (the "
          "failing one marked kept_failing), and drops the teach-out, the unstated and the read one: %r" % carried_files)
    check(all(json.load(open(os.path.join(out_dir, "records", cn + ".json")))
              == dict(filed_rec(cn), catalog_year="2025-2026") for cn in ("02600", "02601")),
          "a record kept for no read is the filed record with the catalog year of the filing it was read in "
          "(no carried_in)")
    with open(os.path.join(out_dir, "kept_unbound_0.json")) as fh:
        no_read_acct = json.load(fh)
    check(no_read_acct["programs"] == ["02600", "02601", "02602"]
          and [(e["control_number"], e["method"], e["status"], e["why"]) for e in no_read_acct["no_read"]][:2]
          == [("02600", "page_claimed", "Active", "its pages went to other programs"),
              ("02601", "not_found", "Approved", "coarse net: the page's code tokens name 3 of 21 listed courses")]
          and no_read_acct["no_read"][2]["control_number"] == "02602" and no_read_acct["no_read"][2]["passing"] is False
          and no_read_acct["no_read"][0]["lost_pages"] == [tab("CDMT-AS")]
          and no_read_acct["no_read"][1]["filed_run"] == "41055650373",
          "the run lists each kept record with its method, status and reason: %r" % no_read_acct)
    check(C.kept_no_read_entries(out_dir) == no_read_acct["no_read"], "and the filing reads them back")
    with open(os.path.join(out_dir, "records", "02599.json")) as fh:
        carried_rec = json.load(fh)
    check(carried_rec["catalog_year"] == "2025-2026" and carried_rec["carried_in"] == "43384599013"
          and carried_rec["extracted_run"] == "41055650373" and carried_rec["record"] == filed_rec("02599")["record"],
          "a carried record keeps its run, its record and the catalog year it was read from: %r"
          % {k: carried_rec.get(k) for k in ("catalog_year", "carried_in", "extracted_run")})
    # The load stamps a row with the new capture's year, and a carried record with its own.
    open(os.path.join(out_dir, "capture.json"), "w").write(json.dumps({"catalog_year": "2026-2027"}))
    open(os.path.join(out_dir, "records", "11191.json"), "w").write(json.dumps(filed_rec("11191")))
    cy_rows, _ = C.load_rows("Glendale Community College", folder=out_dir)
    check({r["control_number"]: r["catalog_year"] for r in cy_rows}
          == {"02599": "2025-2026", "02600": "2025-2026", "02601": "2025-2026", "02602": "2025-2026",
              "11191": "2026-2027"},
          "a carried or kept record loads under its own catalog year, a read one under the capture's: %r"
          % {r["control_number"]: r["catalog_year"] for r in cy_rows})

# extract carries forward the filed record of a program whose page answered a bot check, and nothing else.
with tempfile.TemporaryDirectory() as td:
    keep, out = os.path.join(td, "keep"), os.path.join(td, "out")
    os.makedirs(os.path.join(keep, "records"))
    os.makedirs(os.path.join(out, "records"))
    for cn in ("11143", "02588"):
        open(os.path.join(keep, "records", cn + ".json"), "w").write(json.dumps({"control_number": cn, "record": {"blocks": []}}))
    check(C.carry_refused(keep, out, ["11143", "99999"]) == 1
          and sorted(os.listdir(os.path.join(out, "records"))) == ["11143.json"],
          "a refused program keeps its filed record; one with none is skipped; no other record is carried")
check(C.REFUSED_METHODS == ("page_challenged",) and C.NO_PAGE_METHODS == ("not_found", "page_claimed"),
      "carry_refused carries a refusal alone; not_found and page_claimed keep their filed record by keep_no_read")

# refile-kept (S647): the free local step over committed files, from the filing the kept records were read in
# (main's 2025-2026 PDF filing for Glendale). (1) The no-read programs keep a passing record only with a state
# status that is offered: 19577, Child Development: Site Supervisor, which the state lists Active - Teachout
# Only (the conductor's read, 12:00Z 2026-11-13), loses the record an earlier refile kept; 18638, with no
# status anywhere, is not kept; 21305 Active is. (2) A record read from a Coursedog tab that prints another
# listed program is held: 37070, Information Technology, read "Computer Information Systems - Certificate of
# Achievement" and passed; the earlier filing's record stands and the read is listed. (3) A record the filing
# kept from the earlier one takes its catalog year.
with tempfile.TemporaryDirectory() as td:
    prior, dest = os.path.join(td, "prior"), os.path.join(td, "dest")
    for d in (os.path.join(prior, "records"), os.path.join(dest, "records")):
        os.makedirs(d)
    rk_pass = lambda cn, run, url="https://www.glendale.edu/c.pdf#page=71": {
        "college": "Glendale Community College", "control_number": cn, "title": "T", "award": "A.S. Degree",
        "source_url": url, "extracted_run": run, "cost_usd": 0.05,
        "record": {"program": {"measure": "units"}, "blocks": []},
        "score": {"coverage": {"pass": True}, "invented": {"pass": True}, "arithmetic": {"status": "equal"}, "pass": True}}
    rk_fail = lambda cn: dict(rk_pass(cn, 41012563119), score={"coverage": {"pass": True}, "invented": {"pass": True},
                                                               "arithmetic": {"status": "unequal"}, "pass": False})
    for cn in ("18638", "19577", "21305", "02550"):
        C._write(os.path.join(prior, "records", cn + ".json"), rk_pass(cn, 41049220135))
    C._write(os.path.join(prior, "records", "02603.json"), rk_fail("02603"))
    C._write(os.path.join(prior, "records", "37070.json"), rk_fail("37070"))
    with open(os.path.join(prior, "capture.json"), "w") as fh:
        json.dump({"catalog_year": "2025-2026", "run": "41055650373"}, fh)
    C._write(os.path.join(dest, "records", "19577.json"), rk_pass("19577", 41049220135))      # an earlier refile's keep
    C._write(os.path.join(dest, "records", "02550.json"), rk_pass("02550", 41049220135))      # kept_passing, no year
    cis_c = GL_ROOT + "/programs/CIS-C/" + GL_SUFFIX
    C._write(os.path.join(dest, "records", "37070.json"), rk_pass("37070", 43415972509, cis_c))
    C._write(os.path.join(dest, "records", "21307.json"), rk_pass("21307", 43415972509, GL_ROOT + "/programs/CST-C/" + GL_SUFFIX))
    with open(os.path.join(dest, "sources.json"), "w") as fh:
        json.dump([{"control_number": cn, "title": t, "award": aw} for cn, t, aw in (
            ("18638", "Liberal Arts: Arts and Humanities Emphasis", "A.A. Degree"),
            ("19577", "Child Development: Site Supervisor", "Certificate of Achievement"),
            ("21305", "Computer Information Systems", "Certificate of Achievement"),
            ("21307", "Computer Software Technician", "Certificate of Achievement"),
            ("37070", "Information Technology", "Certificate of Achievement"),
            ("02550", "Accounting", "A.S. Degree"), ("02603", "Social Science", "A.A. Degree"))], fh)
    with open(os.path.join(dest, "capture.json"), "w") as fh:
        json.dump({"college": "Glendale Community College", "catalog_year": "2026-2027", "run": "43415972509",
                   "programs": 7, "found": 3,
                   "coursedog": {"root": GL_ROOT, "catalog": [
                       {"code": "CIS-C", "name": "Computer Information Systems - Certificate of Achievement"},
                       {"code": "CST-C", "name": "Computer Software Technician - Certificate of Achievement"}]},
                   "not_found": [{"control_number": "18638", "title": "T", "award": "A.A. Degree",
                                  "near_miss": {"why": "coarse net: the page's code tokens name 15 of 135 listed courses"}},
                                 {"control_number": "02603", "title": "T", "award": "A.A. Degree", "near_miss": None}],
                   "page_claimed": [{"control_number": "21305", "title": "T", "award": "A.S. Degree",
                                     "pages": [GL_ROOT + "/programs/CST-C/" + GL_SUFFIX]},
                                    {"control_number": "19577", "title": "T", "award": "A.S. Degree", "pages": []}]}, fh)
    with open(os.path.join(dest, "summary.json"), "w") as fh:
        json.dump({"extracted": 4, "passed_machine_checks": 4, "cost_usd_run": 0.05, "extract_calls": 1,
                   "kept_no_read": [{"control_number": "19577", "method": "page_claimed", "status": None}]}, fh)
    status_file = os.path.join(td, "status.json")
    with open(status_file, "w") as fh:
        json.dump({"programs": [{"college": "Glendale Community College", "control_number": "19577",
                                 "status": "Active - Teachout Only"},
                                {"college": "Glendale Community College", "control_number": "21305", "status": "Active"},
                                {"college": "Another College", "control_number": "18638", "status": "Active"}]}, fh)
    rk_status = C.status_export(status_file, "Glendale Community College")
    check(rk_status == {"19577": "Active - Teachout Only", "21305": "Active"},
          "the status export reads one college's rows: %r" % rk_status)
    import contextlib as _rk_ctx, io as _rk_io  # noqa: E401,E402
    with _rk_ctx.redirect_stdout(_rk_io.StringIO()):
        rk_rc = C.refile_kept("Glendale Community College", prior, dest, rk_status)
    rk_files = sorted(os.listdir(os.path.join(dest, "records")))
    check(rk_rc == 0 and rk_files == ["02550.json", "21305.json", "21307.json", "37070.json"],
          "21305 (Active) is kept; 19577 (teach-out) loses its kept record; 18638 (no status) and 02603 (failing) "
          "are not kept: %r" % rk_files)
    rk = lambda cn: json.load(open(os.path.join(dest, "records", cn + ".json")))
    check(rk("21305") == dict(rk_pass("21305", 41049220135), catalog_year="2025-2026")
          and rk("02550") == dict(rk_pass("02550", 41049220135), catalog_year="2025-2026")
          and "catalog_year" not in rk("21307"),
          "a kept record takes the earlier filing's year; a record this read filed is left as it is")
    check(rk("37070") == dict(rk_fail("37070"), catalog_year="2025-2026"),
          "a record read from another program's tab is held: the earlier filing's record stands")
    rk_sum = json.load(open(os.path.join(dest, "summary.json")))
    held = rk_sum.get("held_wrong_tab") or [{}]
    check(rk_sum["extracted"] == 4 and rk_sum["passed_machine_checks"] == 3 and rk_sum["cost_usd_run"] == 0.05
          and rk_sum["extract_calls"] == 1
          and [(e["control_number"], e["method"], e["status"]) for e in rk_sum["kept_no_read"]]
          == [("21305", "page_claimed", "Active")]
          and [(h["control_number"], h["tab"], h["names"], h["filed"], h["read_score"]["pass"]) for h in held]
          == [("37070", "CIS-C", ["21305"], True, True)],
          "the summary counts the records, keeps the run's spend and calls, and names the kept and the held: %r" % rk_sum)
    with _rk_ctx.redirect_stdout(_rk_io.StringIO()):
        C.refile_kept("Glendale Community College", prior, dest, rk_status)
    check(json.load(open(os.path.join(dest, "summary.json"))) == rk_sum
          and sorted(os.listdir(os.path.join(dest, "records"))) == rk_files, "a second refile changes nothing")
check(C.kept_year({"a": 1}, "2025-2026") == {"a": 1, "catalog_year": "2025-2026"}
      and C.kept_year({"catalog_year": "2024-2025"}, "2025-2026") == {"catalog_year": "2024-2025"}
      and C.kept_year({"a": 1}, None) == {"a": 1},
      "a kept record keeps its own year, takes its filing's where it names none, and nothing without one")

# A Coursedog tab that prints another listed program is no candidate (tab_names_another, S647). From the
# filed capture of run 43415972509: 37070 read CIS-C and 12571 read ACCTG-C; a title the tab's holds whole
# (Communication Studies on the Communication Studies 2.0 tab) still reads it.
tn_others = {"computer information systems", "accounting", "communication studies 2 0"}
check(C.tab_names_another("Information Technology", "Computer Information Systems", tn_others)
      and C.tab_names_another("Computerized Accounting Specialist", "Accounting", tn_others)
      and not C.tab_names_another("Communication Studies", "Communication Studies 2.0", tn_others)
      and not C.tab_names_another("Computer Information Systems", "Computer Information Systems", tn_others)
      and not C.tab_names_another("Tax Preparer", "Tax Fundamentals", tn_others),
      "a tab naming another listed program is refused; its own, a whole-title holder, or a title no program has "
      "is not")
tn_page = lambda code, name, codes: dict(C.cd_page({"url": GL_ROOT + "/programs/%s/%s" % (code, GL_SUFFIX),
                                                    "title": code + " Program", "body": " ".join(codes), "content": ""},
                                                   {"code": code, "name": name}),
                                         codes={P.norm_code(c) for c in codes})
tn_codes = ["CS/IS 101", "CS/IS 112", "CS/IS 190", "CS/IS 193", "CS/IS 196", "CS/IS 197"]
tn_pages = [tn_page("CIS-C", "Computer Information Systems - Certificate of Achievement", tn_codes)]
tn_progs = [{"control_number": "37070", "title": "Information Technology", "award": "Certificate of Achievement",
             "status": "Active", "closed_list": [{"code": c} for c in tn_codes]},
            {"control_number": "21305", "title": "Computer Information Systems", "award": "Certificate of Achievement",
             "status": "Active", "closed_list": [{"code": c} for c in ["BUSAD 106", "ENTRE 101", "ENTRE 102"]]}]
tn_given = C.assign(tn_progs, tn_pages)
check(tn_given["37070"]["best"] is None,
      "the Information Technology certificate does not take the Computer Information Systems tab: %r"
      % {k: (v["best"] or {}).get("url") for k, v in tn_given.items()})
tn_given = C.assign(tn_progs[:1], tn_pages)
check((tn_given["37070"]["best"] or {}).get("url") == tn_pages[0]["url"],
      "with no listed program of the tab's title, the tab is read as before")

# A tab whose own program data names another listed program's control number is never read into this program
# (tab_control_owner, S648). Fixture: Glendale's NCHSD tab as the free page read 43423479582 printed it
# (2026-11-13, job 131879425520): the heading "NCHSD - High School Diploma" matches no listed title, and the
# program data the tab's own scripts fetched names 31597 (Adult High School Diploma). The capture of run
# 43384599013 gave the tab to 24432 (Certificate of Secondary Education Completion) at coverage 0.615, and its
# record passed with 21 invented codes. 24432's list is its record's (16 placed, 10 missing); 31597's list is
# not on file here, so the tab's own required courses stand in for it.
NCHSD_URL = GL_ROOT + "/programs/NCHSD/" + GL_SUFFIX
NCHSD_DATA_URL = ("https://app.coursedog.com/api/v1/cm/glendale_peoplesoft_direct/programs?programGroupIds=NCHSD"
                  "&effectiveDatesRange=2026-08-31%2C2026-08-31&doNotDisplayAllMappedRevisionsAsDependencies=true"
                  "&formatDependents=true&includeMappedDocumentItems=true")
NCHSD_DATA = {"NCHSD-1901-01-01": {"_id": "NCHSD-1901-01-01", "code": "NCHSD", "programGroupId": "NCHSD",
                                   "college": "NCR - Noncredit", "status": "Active",
                                   "customFields": {"eL_credentialId": "NCHSD",
                                                    "eL_programTitle": "High School Diploma (Cert)",
                                                    "eL_awardType": "High School Diploma",
                                                    "eL_status": "Active", "eL_programControlNumber": "31597",
                                                    "eL_programVersionStatus": "Approved"}}}
NCHSD_COLUMNS = {"NCHSD-1901-01-01": {"_id": "NCHSD-1901-01-01", "code": "NCHSD", "name": "NCHSD",
                                      "programGroupId": "NCHSD", "status": "Active"}}
NCHSD_TEXT = (
    "NCHSD - High School Diploma · Download as PDF\n"
    "Noncredit Business Life Skills DivisionContinuing EducationNCHSD - High School Diploma\n"
    "Overview · Completion Requirements · Program Learning Outcomes · Minimum Required Units/Hours for Major · 20 · "
    "Maximum Required Units/Hours for Major · 160 · Major Requirements\n"
    "High School Diploma (Total Hours 3200.0 - 3200.0) All of the following A total of 160 credits from ABSE courses "
    "must be completed. English (40 credits) (Total Hours 800.0 - 800.0) All of the following ABSE110 ENGLISH 9A "
    "ABSE111 ENGLISH 9B ABSE112 ENGLISH 10A ABSE113 ENGLISH 10B ABSE114 ENGLISH 11A ABSE115 ENGLISH 11B ABSE116 "
    "ENGLISH 12A ABSE117 ENGLISH 12B World History (10 credits) All of the following ABSE40 WORLD HISTORY 1A ABSE41 "
    "WORLD HISTORY 1B United States History (10 credits) ABSE42 US HISTORY 1A ABSE43 US HISTORY 1B American "
    "Government (5 credits) ABSE44 AMERICAN GOVERNMENT Economics (5 credits) ABSE45 ECONOMICS Science (20 credits) "
    "ABSE30 LIFE SCIENCE 1A ABSE31 LIFE SCIENCE 1B ABSE32 PHYSICAL SCIENCE 1A ABSE33 PHYSICAL SCIENCE 1B Mathematics "
    "(20 credits) The following number of Credits ABSE23 ALGEBRA 1A ABSE24 ALGEBRA 1B ABSE28 Algebra 2A ABSE29 "
    "Algebra 2B ABSE18 Integrated Mathematics 1A ABSE19 Integrated Mathematics 1B ABSE35 Integrated Mathematics 2A "
    "ABSE36 Integrated Mathematics 2B ABSE37 Integrated Mathematics 3A ABSE38 Integrated Mathematics 3B ABSE25 "
    "GEOMETRY 1A ABSE26 GEOMETRY 1B Health (5 credits) ABSE34 Health and Guidance Humanities (10 credits) ABSE149 ART "
    "HISTORY 1A ABSE150 ART HISTORY 1B Electives (35 credits) ABSE146 Ethnic Studies ABSE15 Vocabulary ABSE147 WORLD "
    "GEOGRAPHY 1A ABSE148 WORLD GEOGRAPHY 1B")
LIST_24432 = ["ABSE15", "ABSE21", "ABSE22", "ABSE23", "ABSE24", "ABSE25", "ABSE26", "ABSE27", "ABSE30", "ABSE31",
              "ABSE32", "ABSE33", "ABSE34", "ABSE40", "ABSE41", "ABSE42", "ABSE43", "ABSE44", "ABSE45", "ABSE48",
              "ABSE70", "DSL11", "DSL13", "DSL14", "DSL49", "DSL53"]
LIST_31597 = ["ABSE110", "ABSE111", "ABSE112", "ABSE113", "ABSE114", "ABSE115", "ABSE116", "ABSE117", "ABSE40",
              "ABSE41", "ABSE42", "ABSE43", "ABSE44", "ABSE45", "ABSE30", "ABSE31", "ABSE32", "ABSE33", "ABSE34"]
check(C.CD_PROGRAM_DATA.search(NCHSD_DATA_URL)
      and not C.CD_PROGRAM_DATA.search("https://app.coursedog.com/api/v1/glendale_peoplesoft_direct/general/terms")
      and C.cd_program_control_number(NCHSD_DATA, "NCHSD") == "31597"
      and C.cd_program_control_number(NCHSD_COLUMNS, "NCHSD") is None
      and C.cd_program_control_number(NCHSD_DATA, "CIS-C") is None
      and C.cd_program_control_number({"a": {"code": "X", "customFields": {"eL_programControlNumber": "1234"}}}) == "01234"
      and C.cd_program_control_number(dict(NCHSD_DATA, b={"code": "NCHSD", "customFields": {
          "eL_programControlNumber": "24432"}}), "NCHSD") is None,
      "a tab's program data names one control number, five digits, from its own code's rows; two names none")
cn_got = {"url": NCHSD_URL, "title": "NCHSD Program | Glendale Community College Catalog", "body": NCHSD_TEXT,
          "content": NCHSD_TEXT}
cn_prog = {"code": "NCHSD", "name": "NCHSD"}
cn_old = C.cd_page(dict(cn_got), cn_prog)                                       # the capture of run 43384599013
cn_new = C.cd_page(dict(cn_got, control_number_named=C.cd_program_control_number(NCHSD_DATA, "NCHSD")), cn_prog)
cn_progs = [{"control_number": "24432", "title": "Certificate of Secondary Education Completion", "award": None,
             "status": "Active", "closed_list": [{"code": c} for c in LIST_24432]},
            {"control_number": "31597", "title": "Adult High School Diploma", "award": "Noncredit program",
             "status": "Active", "closed_list": [{"code": c} for c in LIST_31597]}]
cn_cands = C.candidates(cn_progs[0], [cn_new])
check("control_number" not in cn_old and cn_new.get("control_number") == "31597"
      and cn_cands and round(cn_cands[0]["coverage"], 3) == 0.615 and cn_cands[0]["names_control_number"] == "31597",
      "the tab carries the number its data names, and 24432 still covers it at 0.615: %r"
      % [(c["coverage"], c.get("names_control_number")) for c in cn_cands])
cn_given = C.assign(cn_progs, [cn_new])
check(cn_given["24432"]["best"] is None and (cn_given["31597"]["best"] or {}).get("url") == NCHSD_URL,
      "the NCHSD tab names 31597: 24432 never reads it, and 31597 does: %r"
      % {k: (v["best"] or {}).get("url") for k, v in cn_given.items()})
cn_given = C.assign(cn_progs[:1], [cn_new])
check((cn_given["24432"]["best"] or {}).get("url") == NCHSD_URL,
      "a number no listed program holds settles nothing: the tab is read as before")
# A program its words tie to the tab keeps reading it: Glendale's two shared pages (capture 43415972509), an ADT and
# its "2.0" successor on the successor's tab. If the tab's data names the successor, the old program still reads it,
# and the page stays shared. The number never overrides the title check: a tab printing another listed program's
# title is refused though its data names this program.
two_codes = ["BUSAD 101", "BUSAD 120", "ACCTG 101", "ACCTG 102", "ECON 101", "ECON 102", "MATH 136"]
two_page = lambda code, name, named: C.cd_page({"url": GL_ROOT + "/programs/%s/%s" % (code, GL_SUFFIX),
                                                "title": code + " Program", "body": " ".join(two_codes), "content": "",
                                                "control_number_named": named}, {"code": code, "name": name})
for old_cn, new_cn, old_t, new_t, code, name in (
        ("32267", "43038", "Business Administration", "Business Administration 2.0", "BA2.0-AST",
         "Business Administration 2.0 - Associate in Science for Transfer"),
        ("30814", "44951", "Communication Studies", "Communication Studies 2.0", "COM2.0-AAT",
         "Communication Studies 2.0 - Associate in Arts for Transfer")):
    award = "A.S. T Degree" if code.endswith("AST") else "A.A- T Degree"
    two_progs = [{"control_number": old_cn, "title": old_t, "award": award, "status": "Active - Teachout Only",
                  "closed_list": [{"code": c} for c in two_codes]},
                 {"control_number": new_cn, "title": new_t, "award": award, "status": "Active",
                  "closed_list": [{"code": c} for c in two_codes]}]
    pg = two_page(code, name, new_cn)
    two_given = C.assign(two_progs, [pg])
    check(all((two_given[k]["best"] or {}).get("url") == pg["url"] for k in (old_cn, new_cn))
          and C.tab_title_link(old_t, pg["h1"]),
          "%s keeps %s, shared with %s, though the tab's data names %s: %r"
          % (old_cn, code, new_cn, new_cn, {k: (v["best"] or {}).get("url") for k, v in two_given.items()}))
own_named = dict(tn_pages[0], control_number="37070")
check(C.assign(tn_progs, [own_named])["37070"]["best"] is None,
      "a tab printing another listed program is refused though its own data names this program")
check(C.tab_title_link("Business Administration", "Business Administration 2.0 - Associate in Science for Transfer")
      and C.tab_title_link("Communication Studies", "Communication Studies 2.0 - Associate in Arts for Transfer")
      and not C.tab_title_link("Certificate of Secondary Education Completion", "NCHSD")
      and not C.tab_title_link("Information Technology", "Computer Information Systems - Certificate of Achievement")
      and not C.tab_title_link("History", "Art History - Associate of Arts")
      and not C.tab_title_link("Information Technology", "Information Technology Technician - Certificate of Achievement")
      and not C.tab_title_link("Mathematics", "Liberal Arts: Science and Mathematics Emphasis - Associate of Arts")
      and not C.tab_title_link("Accounting", "Computerized Accounting Specialist - Certificate of Achievement"),
      "a title links to its own tab and its 2.0's (numbers added, no word), never to a tab that adds a word")
# History (32463) on the Art History tab, whose data names 11173: the number refuses it, as it refuses 24432 NCHSD.
hist_codes = ["HIST 101", "HIST 102", "HIST 110", "HIST 111", "ART 101", "ART 102"]
hist_page = C.cd_page({"url": GL_ROOT + "/programs/ARTH-AA/" + GL_SUFFIX, "title": "ARTH-AA Program",
                       "body": " ".join(hist_codes), "content": "", "control_number_named": "11173"},
                      {"code": "ARTH-AA", "name": "Art History - Associate of Arts"})
hist_progs = [{"control_number": "32463", "title": "History", "award": "A.A. Degree", "status": "Active",
               "closed_list": [{"code": c} for c in hist_codes]},
              {"control_number": "11173", "title": "Art History", "award": "A.A. Degree", "status": "Active",
               "closed_list": [{"code": c} for c in hist_codes]}]
hist_given = C.assign(hist_progs, [hist_page])
check(hist_given["32463"]["best"] is None and (hist_given["11173"]["best"] or {}).get("url") == hist_page["url"],
      "History is refused the Art History tab its data names 11173 for: %r"
      % {k: (v["best"] or {}).get("url") for k, v in hist_given.items()})
check(C.tab_control_owner({"one_program": True, "names_control_number": "31597"}, {"24432": "", "31597": ""}) == "31597"
      and C.tab_control_owner({"one_program": False, "names_control_number": "31597"}, {"31597": ""}) is None
      and C.tab_control_owner({"one_program": True}, {"31597": ""}) is None,
      "only a Coursedog tab's number decides, and only a listed one")

# refile-kept holds the filed 24432 read (the S648 conductor's hold, d-keep-passing-record-no-read-s647): the
# capture of run 43384599013 kept no program data, so the page read's account names NCHSD's owner
# (kb/program_requirements_college/glendale_community/tab_owners.json); a capture that read the data names it in its catalog.
with tempfile.TemporaryDirectory() as td:
    prior, dest = os.path.join(td, "prior"), os.path.join(td, "dest")
    for d in (os.path.join(prior, "records"), os.path.join(dest, "records")):
        os.makedirs(d)
    with open(os.path.join(prior, "capture.json"), "w") as fh:
        json.dump({"catalog_year": "2025-2026", "run": "41055650373"}, fh)
    rec_24432 = {"college": "Glendale Community College", "control_number": "24432", "source_url": NCHSD_URL,
                 "extracted_run": "43415972509", "record": {"program": {"section_heading": "NCHSD - High School Diploma"}},
                 "score": {"coverage": {"pass": True}, "invented": {"pass": True, "count": 21},
                           "arithmetic": {"status": "equal"}, "pass": True}}
    C._write(os.path.join(dest, "records", "24432.json"), rec_24432)
    with open(os.path.join(dest, "sources.json"), "w") as fh:
        json.dump([{"control_number": "24432", "title": "Certificate of Secondary Education Completion", "award": None},
                   {"control_number": "31597", "title": "Adult High School Diploma", "award": "Noncredit program"}], fh)
    cn_cap = {"college": "Glendale Community College", "catalog_year": "2026-2027", "run": "43415972509",
              "coursedog": {"root": GL_ROOT, "catalog": [{"code": "NCHSD", "name": "NCHSD"}]},
              "page_claimed": [{"control_number": "31597", "title": "Adult High School Diploma",
                                "award": "Noncredit program", "pages": [NCHSD_URL]}]}
    with open(os.path.join(dest, "capture.json"), "w") as fh:
        json.dump(cn_cap, fh)
    with open(os.path.join(dest, "summary.json"), "w") as fh:
        json.dump({"extracted": 1, "passed_machine_checks": 1, "cost_usd_run": 0.11, "extract_calls": 1}, fh)
    check(C.wrong_tabs(dest, cn_cap) == [], "without the tab's number, the NCHSD read looks like 24432's own")
    owners_path = os.path.join(td, "tab_owners.json")      # the shape of glendale_community/tab_owners.json
    with open(owners_path, "w") as fh:
        json.dump({"college": "Glendale Community College", "run": "43423479582",
                   "tabs": {"NCHSD": {"control_number": "31597", "field": "customFields.eL_programControlNumber"}}}, fh)
    cn_owners = C.tab_owners_file(owners_path, "Glendale Community College")
    try:
        C.tab_owners_file(owners_path, "Hartnell College")
        cn_refused = False
    except ValueError:
        cn_refused = True
    check(cn_owners == {"NCHSD": "31597"} and cn_refused and C.tab_owners_file(None, "x") == {},
          "the page read's account names NCHSD's owner, for its own college only: %r" % cn_owners)
    with _rk_ctx.redirect_stdout(_rk_io.StringIO()):
        cn_rc = C.refile_kept("Glendale Community College", prior, dest, {}, owners=cn_owners)
    cn_sum = json.load(open(os.path.join(dest, "summary.json")))
    cn_held = cn_sum.get("held_wrong_tab") or [{}]
    check(cn_rc == 0 and os.listdir(os.path.join(dest, "records")) == []
          and [(h["control_number"], h["tab"], h["names"], h["filed"], h["reason"]) for h in cn_held]
          == [("24432", "NCHSD", ["31597"], False, C.TAB_OWNED_BY_ANOTHER)]
          and cn_sum["extracted"] == 0,
          "24432's read of 31597's tab is held, and with no earlier record it files none: %r" % cn_held)
    # A capture that read the tab's data names the owner in its own catalog, with no page read's account.
    C._write(os.path.join(dest, "records", "24432.json"), rec_24432)
    cn_cap2 = dict(cn_cap, coursedog=dict(cn_cap["coursedog"], catalog=[{"code": "NCHSD", "name": "NCHSD",
                                                                          "control_number": "31597"}]))
    check([(w["control_number"], w["names"]) for w in C.wrong_tabs(dest, cn_cap2)] == [("24432", ["31597"])],
          "a capture's own catalog number holds the read the same way")
    cn_cap3 = dict(cn_cap, coursedog=dict(cn_cap["coursedog"], catalog=[{"code": "NCHSD", "name": "NCHSD",
                                                                          "control_number": "24432"}]))
    check(C.wrong_tabs(dest, cn_cap3, {"NCHSD": "31597"}) == [],
          "a page read's account never overrides the numbers a capture read itself")
    cn_cap4 = dict(cn_cap, coursedog=dict(cn_cap["coursedog"], catalog=[
        {"code": "NCHSD", "name": "NCHSD"}, {"code": "CIS-C", "name": "Computer Information Systems - Certificate of "
                                                                   "Achievement", "control_number": "21305"}]))
    check([(w["control_number"], w["names"]) for w in C.wrong_tabs(dest, cn_cap4, {"NCHSD": "31597"})]
          == [("24432", ["31597"])],
          "a capture that heard other tabs' numbers but not NCHSD's still holds 24432 by the page read's account")
    # 32267 read BA2.0-AST, whose data may name 43038: its title ties it to the tab, so the read is never held.
    os.remove(os.path.join(dest, "records", "24432.json"))
    C._write(os.path.join(dest, "records", "32267.json"),
             dict(rec_24432, control_number="32267", source_url=GL_ROOT + "/programs/BA2.0-AST/" + GL_SUFFIX))
    with open(os.path.join(dest, "sources.json"), "w") as fh:
        json.dump([{"control_number": "32267", "title": "Business Administration", "award": "A.S. T Degree"},
                   {"control_number": "43038", "title": "Business Administration 2.0", "award": "A.S. T Degree"}], fh)
    ba_cap = dict(cn_cap, coursedog=dict(cn_cap["coursedog"], catalog=[
        {"code": "BA2.0-AST", "name": "Business Administration 2.0 - Associate in Science for Transfer",
         "control_number": "43038"}]))
    check(C.wrong_tabs(dest, ba_cap) == [], "32267's read of its 2.0 successor's tab is never held")
    # Two tabs of one name: the bachelor's degree has a tab and a record of its own, so the A.S. tab is not its
    # (Hartnell 31590 and 44537, S880). A namesake on the same tab, with no record, or of the same award keeps it.
    kept_sources = open(os.path.join(dest, "sources.json"), encoding="utf-8").read()
    rc_cap = dict(cn_cap, coursedog=dict(cn_cap["coursedog"], catalog=[
        {"code": "AS.RCP", "name": "Respiratory Care"}, {"code": "BS.RC", "name": "Respiratory Care"}]))

    def rc_held(other_tab, other_award="Baccalaureate of Science (B.S.) Degree."):
        for cn, tab in (("31590", "AS.RCP"), ("44537", other_tab)):
            at = os.path.join(dest, "records", cn + ".json")
            if os.path.exists(at):
                os.remove(at)
            if tab:
                C._write(at, dict(rec_24432, control_number=cn, source_url=GL_ROOT + "/programs/" + tab + "/" + GL_SUFFIX))
        with open(os.path.join(dest, "sources.json"), "w") as fh:
            json.dump([{"control_number": "31590", "title": "Respiratory Care Practitioner", "award": "A.S. Degree"},
                       {"control_number": "44537", "title": "Respiratory Care", "award": other_award}], fh)
        return [w["control_number"] for w in C.wrong_tabs(dest, rc_cap)]
    check(rc_held("BS.RC") == [], "a tab whose namesake has another award and a tab of its own is not the namesake's")
    check([rc_held("AS.RCP"), rc_held(None), rc_held("BS.RC", "A.S. Degree")] == [["31590"]] * 3,
          "a namesake on the same tab, with no record, or of the same award keeps the tab")
    for cn in ("31590", "44537"):
        if os.path.exists(os.path.join(dest, "records", cn + ".json")):
            os.remove(os.path.join(dest, "records", cn + ".json"))
    with open(os.path.join(dest, "sources.json"), "w", encoding="utf-8") as fh:
        fh.write(kept_sources)
    # A hold restores main's copy, never an older filing's, and never deletes a record main holds. The --from
    # filing holds an older passing copy (page 7); main holds page 9.
    maind = os.path.join(td, "main")
    os.makedirs(os.path.join(maind, "records"))
    with open(os.path.join(maind, "capture.json"), "w") as fh:
        json.dump({"catalog_year": "2025-2026", "run": "41055650373"}, fh)
    C._write(os.path.join(prior, "records", "24432.json"),
             dict(rec_24432, source_url="https://www.glendale.edu/c.pdf#page=7", extracted_run="40000000000"))
    C._write(os.path.join(maind, "records", "24432.json"),
             dict(rec_24432, source_url="https://www.glendale.edu/c.pdf#page=9", extracted_run="41049220135"))
    C._write(os.path.join(dest, "records", "24432.json"), rec_24432)
    os.remove(os.path.join(dest, "records", "32267.json"))
    with open(os.path.join(dest, "sources.json"), "w") as fh:
        json.dump([{"control_number": "24432", "title": "Certificate of Secondary Education Completion", "award": None},
                   {"control_number": "31597", "title": "Adult High School Diploma", "award": "Noncredit program"}], fh)
    with _rk_ctx.redirect_stdout(_rk_io.StringIO()):
        C.refile_kept("Glendale Community College", prior, dest, {}, owners=cn_owners, main_dir=maind)
    kept_24432 = json.load(open(os.path.join(dest, "records", "24432.json")))
    check(kept_24432["source_url"].endswith("#page=9") and kept_24432["score"]["pass"]
          and "held_failing_on_main" not in json.load(open(os.path.join(dest, "summary.json"))),
          "a held read restores main's passing record, not the older filing's: %r" % kept_24432["source_url"])
    # A held program whose record fails on main is carried as main files it, and named for the load to skip.
    # A loadable record that fails on main (a units record with a block, a numeric run, courses placed), so the load
    # test below proves the hold keeps it out, not its shape (S648 review).
    main_fail = dict(rec_24432, source_url="https://www.glendale.edu/c.pdf#page=9", extracted_run="41049220135",
                     record={"program": {"measure": "units", "total_units": {"min": 20, "max": 20},
                                         "section_heading": "NCHSD - High School Diploma"},
                             "blocks": [{"name": "Core", "rule": "all", "courses": [{"code": "ABSE 15"}]}]},
                     score=dict(rec_24432["score"], coverage={"pass": True, "placed": 1, "listed": 26},
                                arithmetic={"status": "unequal"}, **{"pass": False}))
    C._write(os.path.join(maind, "records", "24432.json"), main_fail)
    C._write(os.path.join(dest, "records", "24432.json"), rec_24432)
    with _rk_ctx.redirect_stdout(_rk_io.StringIO()) as rk_out:
        C.refile_kept("Glendale Community College", prior, dest, {}, owners=cn_owners, main_dir=maind)
    check(json.load(open(os.path.join(dest, "records", "24432.json"))) == dict(main_fail, catalog_year="2025-2026")
          and json.load(open(os.path.join(dest, "summary.json"))).get("held_failing_on_main") == ["24432"]
          and "fail on main, carried as filed there for the load to skip: 1 (24432)" in rk_out.getvalue(),
          "a held record that fails on main is carried as it is and named: %s" % rk_out.getvalue().strip()[-160:])
    # The load skips it (COBIx on #3202, 17:29Z): load_rows reads held_failing_on_main.
    C._write(os.path.join(dest, "records", "31597.json"),
             dict(rec_24432, control_number="31597", source_url=NCHSD_URL, extracted_run="43415972509",
                  record={"program": {"measure": "hours", "total_units": {"min": 3200, "max": 3200}}, "blocks": []},
                  score={"coverage": {"pass": True, "placed": 1}, "invented": {"pass": True},
                         "arithmetic": {"status": "equal"}, "pass": True}))
    for _r in ("24432", "31597"):
        _f = json.load(open(os.path.join(dest, "records", _r + ".json")))
        _f["college"] = "Glendale Community College"
        json.dump(_f, open(os.path.join(dest, "records", _r + ".json"), "w"))
    ld_rows, ld_skipped = C.load_rows("Glendale Community College", folder=dest)
    check([r["control_number"] for r in ld_rows] == ["31597"] and "24432" not in [r["control_number"] for r in ld_rows]
          and [(x["control_number"], "held_failing_on_main" in x["why"]) for x in ld_skipped] == [("24432", True)],
          "the load skips a loadable held record that fails on main and posts the rest: %r" % (ld_skipped,))
    # The summary key alone is not trusted: without held_failing_on_main the held list still keeps 24432 out.
    _sm = json.load(open(os.path.join(dest, "summary.json")))
    json.dump({k: v for k, v in _sm.items() if k != "held_failing_on_main"}, open(os.path.join(dest, "summary.json"), "w"))
    check("24432" not in [r["control_number"] for r in C.load_rows("Glendale Community College", folder=dest)[0]],
          "without the held_failing_on_main key the held list still keeps the failing record out")
    json.dump(_sm, open(os.path.join(dest, "summary.json"), "w"))
    # file_run, then load_rows: the workflow's file step rebuilds summary.json, and the holds stay (S648 review).
    _fr_out = os.path.join(td, "fr_out")
    for _d in ("records", "sources"):
        os.makedirs(os.path.join(_fr_out, _d))
    for _r in ("24432", "31597"):
        C._write(os.path.join(_fr_out, "records", _r + ".json"),
                 json.load(open(os.path.join(dest, "records", _r + ".json"))))
    C._write(os.path.join(_fr_out, "capture.json"), dict(json.load(open(os.path.join(dest, "capture.json"))), found=1))
    _real_cd = C.COLLEGE_DIR
    C.COLLEGE_DIR = os.path.join(td, "colleges")
    _fr_dest = os.path.join(C.COLLEGE_DIR, C.slug_of("Glendale Community College"))
    try:
        shutil.copytree(dest, _fr_dest)
        with _rk_ctx.redirect_stdout(_rk_io.StringIO()):
            C.file_run("Glendale Community College", _fr_out, "43500000000")
        _fr_sum = json.load(open(os.path.join(_fr_dest, "summary.json")))
        _fr_rows = [r["control_number"] for r in C.load_rows("Glendale Community College", folder=_fr_dest)[0]]
    finally:
        C.COLLEGE_DIR = _real_cd
    check(_fr_sum.get("run") == "43500000000" and _fr_sum.get("held_failing_on_main") == ["24432"]
          and [e["control_number"] for e in _fr_sum.get("held_wrong_tab") or []] == ["24432"]
          and _fr_rows == ["31597"],
          "file_run then load_rows: the held list is carried, held_failing_on_main taken again, and 24432 stays out: %r"
          % (_fr_rows,))
    # A record read from a refused tab is skipped by the filing's own account, with no summary key at all.
    C._write(os.path.join(dest, "records", "24432.json"), dict(rec_24432, college="Glendale Community College",
                                                               record=main_fail["record"], score=main_fail["score"]))
    json.dump({"extracted": 2}, open(os.path.join(dest, "summary.json"), "w"))
    json.dump({"college": "Glendale Community College", "tabs": {"NCHSD": {"control_number": "31597"}}},
              open(os.path.join(dest, "tab_owners.json"), "w"))
    _wt_rows, _wt_skip = C.load_rows("Glendale Community College", folder=dest)
    check("24432" not in [r["control_number"] for r in _wt_rows]
          and any(x["control_number"] == "24432" and "refuses" in x["why"] for x in _wt_skip),
          "a record still read from a refused tab is skipped by wrong_tabs, with no summary key: %r" % (_wt_skip,))
    os.remove(os.path.join(dest, "tab_owners.json"))
    json.dump(_sm, open(os.path.join(dest, "summary.json"), "w"))
    os.remove(os.path.join(dest, "records", "31597.json"))
    # main's copy read a refused tab too: it is not restored, and the program is listed for a person.
    C._write(os.path.join(maind, "records", "24432.json"), dict(main_fail, source_url=NCHSD_URL))
    C._write(os.path.join(dest, "records", "24432.json"), rec_24432)
    with _rk_ctx.redirect_stdout(_rk_io.StringIO()):
        C.refile_kept("Glendale Community College", prior, dest, {}, owners=cn_owners, main_dir=maind)
    _held = {e["control_number"]: e for e in json.load(open(os.path.join(dest, "summary.json")))["held_wrong_tab"]}
    check(not os.path.exists(os.path.join(dest, "records", "24432.json"))
          and "a tab the rule refuses too" in (_held["24432"].get("for_person") or "")
          and _held["24432"]["filed"] is False,
          "a held record whose main copy reads a refused tab is not restored, and is listed for a person: %r"
          % _held.get("24432"))

# A Coursedog tab's coarse net reads a run of numbers after one subject (run_net, S647). The CIS-C tab's text as
# the free page read 43423479582 printed it (2026-11-13): Computer Information Systems' own tab, never a
# candidate for 21305 or 37960 because the net read 7 of their 19 listed courses (it asks 7.6) while the finder
# reads 11. A page that is no Coursedog tab keeps the net as it was.
CIS_C_TEXT = (
    "CIS-C - Computer Information Systems - Certificate of Achievement\nDownload as PDF\n"
    "Business DivisionCredit ProgramsCERT - Certificate of Achievement\n"
    "Overview · Completion Requirements · Program Learning Outcomes · Minimum Required Units/Hours for Major · 19 · "
    "Maximum Required Units/Hours for Major · 22 · Major Requirements · REQUIRED COURSES FOR MAJOR/CERTIFICATE · "
    "UNITS · CS/IS 101\nIntroduction to Computer and Information Systems\n"
    "5 · CS/IS 190 · Introduction to Computer Networks · 3 · CS/IS 240 · Cloud Computing Fundamentals · 3 · CHOOSE "
    "ONE SPECIALIZATION FROM THE FOLLOWING · Specialization: Cloud Computing · CS/IS 241, 242, 243 · 9 · "
    "Specialization: Computer Networking · CS/IS 194, 196, 197 · 9 · Specialization: Cybersecurity · CS/IS 193, 194, "
    "196 · 9 · Specialization: Data Analytics · CS/IS 234, 270; MATH 137 · 11 · Specialization: Information Systems · "
    "CS/IS 234, 260, 270 · 9 · Specialization: Information Technology · CS/IS 186, 194, 234 · 9 · Specialization: "
    "Programming · CS/IS 112, 135, 151 · 9\nSpecialization: Unix/Linux Systems Administrator\n"
    "CS/IS 172, CS/IS 174 · 8 · Specialization: Web Development · CS/IS 255, 260, 262 · 9 · TOTAL UNITS REQUIRED · "
    "19-22 · Program Mapper Link\nhttps://programmap.glendale.edu/program/computer-information-systems/")
CIS_LIST = ["BUSAD 106", "BUSAD 110", "CS/IS 101", "CS/IS 112", "CS/IS 135", "CS/IS 137", "CS/IS 139", "CS/IS 151",
            "CS/IS 172", "CS/IS 174", "CS/IS 190", "CS/IS 193", "CS/IS 234", "CS/IS 260", "CS/IS 261", "CS/IS 262",
            "CS/IS 50", "ENTRE 101", "ENTRE 102"]
IT_LIST = ["BUSAD 204", "CS/IS 101", "CS/IS 112", "CS/IS 190", "CS/IS 193", "CS/IS 196", "CS/IS 197", "CSIS 185", "CSIS 194"]
rn_got = {"url": GL_ROOT + "/programs/CIS-C/" + GL_SUFFIX, "title": "CIS-C Program | Glendale Community College Catalog",
          "body": CIS_C_TEXT, "content": CIS_C_TEXT}
rn_page = C.cd_page(rn_got, {"code": "CIS-C", "name": "Computer Information Systems - Certificate of Achievement"})
rn_cis = [{"code": c} for c in CIS_LIST]
check(C.net_hits(rn_cis, C.page_net(rn_got)) == 7 and C.net_hits(rn_cis, rn_page["codes"]) == 11,
      "the run net reads the CIS-C tab's runs: 11 of the 19 listed, where the old net read 7: %d"
      % C.net_hits(rn_cis, rn_page["codes"]))
rn_progs = [{"control_number": "21305", "title": "Computer Information Systems",
             "award": "Certificate of Achievement: 18  or greater semester(or 27  or greater quarter) u",
             "status": "Active", "closed_list": rn_cis},
            {"control_number": "37070", "title": "Information Technology",
             "award": "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units", "status": "Active",
             "closed_list": [{"code": c} for c in IT_LIST]}]
rn_given = C.assign(rn_progs, [rn_page])
check((rn_given["21305"]["best"] or {}).get("url") == rn_got["url"] and rn_given["37070"]["best"] is None,
      "Computer Information Systems reads its own tab, and Information Technology does not: %r"
      % {k: (v["best"] or {}).get("url") for k, v in rn_given.items()})
check(C.run_net("BUSAD 101, 106, 120") >= {"BUSAD106", "BUSAD120"} and C.run_net("CS/IS 101 and 3 units") == set(),
      "a run names every number after its subject, and a figure ends it")

# Coursedog names a program by its code alone for 15 of Glendale's 261 (all noncredit; capture of run
# 43415972509), so the tab's heading named no program. The index's own link text names it; a program the
# search does name keeps that name, and a link whose text is the code names nothing. Links from the filed capture.
cdn_links = [{"text": "Administrative Medical Assistant", "href": GL_ROOT + "/programs/NCAMA"},
             {"text": "Certified Nursing Aide", "href": GL_ROOT + "/programs/NCCNA"},
             {"text": "Customer Service", "href": GL_ROOT + "/programs/NCCS"},
             {"text": "NCHC", "href": GL_ROOT + "/programs/NCHC"},
             {"text": "Something Else", "href": GL_ROOT + "/programs/AD%26D-AS"}]
cdn_progs = [{"code": "NCCNA", "name": "NCCNA"}, {"code": "NCCS", "name": ""}, {"code": "NCHC", "name": "NCHC"},
             {"code": "NCMA", "name": "NCMA"},
             {"code": "AD&D-AS", "name": "Architectural Drafting & Design - Associate of Science"}]
check(C.cd_index_names(cdn_progs, cdn_links, GL_ROOT) == 2
      and [p["name"] for p in cdn_progs] == ["Certified Nursing Aide", "Customer Service", "NCHC", "NCMA",
                                              "Architectural Drafting & Design - Associate of Science"]
      and cdn_progs[0].get("name_from") == "index" and "name_from" not in cdn_progs[4],
      "a program named by its code takes the index link's name; a named one keeps its own: %r" % cdn_progs)
cdn_page = C.cd_page({"url": GL_ROOT + "/programs/NCCNA/" + GL_SUFFIX, "title": "NCCNA Program", "body": "", "content": ""},
                     cdn_progs[0])
check(C.label_score(cdn_page, {"title": "Certified Nursing Aide", "award": "Noncredit program"})[1] == 1.0,
      "and its tab's heading then names the program in full")

# The compare gate: every program passing on main whose branch record passes less, fails or is absent, with its
# new method. Both sides are read from commits in a tiny repo built here (S647 review: the branch side once read
# the working tree, so run from main it compared main with main and printed "0 of N").
import contextlib as _ctx  # noqa: E402
import io as _io  # noqa: E402
import subprocess as _sp  # noqa: E402
import _program_requirements_compare as CMP  # noqa: E402
G2 = {"coverage": {"pass": True}, "invented": {"pass": True}, "arithmetic": {"status": "equal"}, "pass": True}
G1 = dict(G2, **{"pass": False})
G0 = dict(G2, arithmetic={"status": "differs"})
check((C.pass_grade(G2), C.pass_grade(G1), C.pass_grade(G0)) == (2, 1, 0), "the fixture's three grades")
with tempfile.TemporaryDirectory() as cmp_repo:
    def cmp_git(*a):
        return _sp.run(["git", "-C", cmp_repo, "-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false",
                        *a], check=True, capture_output=True, text=True).stdout.strip()
    cmp_git("init", "-q")
    cmp_rel = "kb/program_requirements_college/%s" % C.slug_of("Glendale Community College")
    os.makedirs(os.path.join(cmp_repo, cmp_rel, "records"))

    def cmp_put(cn, sc):
        open(os.path.join(cmp_repo, cmp_rel, "records", cn + ".json"), "w").write(json.dumps(
            {"control_number": cn, "title": "P" + cn, "award": "A.S.", "record": {"blocks": []}, "score": sc}))
    for cn, sc in (("1", G2), ("2", G1), ("3", G2), ("4", G0), ("5", G2), ("6", G2)):
        cmp_put(cn, sc)
    cmp_git("add", "-A")
    cmp_git("commit", "-qm", "base")
    cmp_git("branch", "base")
    base_sha = cmp_git("rev-parse", "HEAD")
    with _ctx.redirect_stdout(_io.StringIO()) as out_buf:
        same = CMP.main(["--college", "Glendale Community College", "--base", "base", "--head", "HEAD"], repo=cmp_repo)
    check(same == 2 and base_sha in out_buf.getvalue().splitlines()[0],
          "two refs that are one commit exit non-zero, after a first line naming the sha: %r" % out_buf.getvalue())
    cmp_git("checkout", "-qb", "head")
    cmp_put("1", G0)                                                    # fails now
    os.remove(os.path.join(cmp_repo, cmp_rel, "records", "2.json"))    # absent
    cmp_put("5", G1)                                                    # PASS(2) to PASS(1)
    open(os.path.join(cmp_repo, cmp_rel, "sources.json"), "w").write(json.dumps(
        [{"control_number": "1", "method": "sitemap_page"}, {"control_number": "2", "method": "not_found"},
         {"control_number": "5", "method": "sitemap_page"}]))
    cmp_git("add", "-A")
    cmp_git("commit", "-qm", "head")
    head_sha = cmp_git("rev-parse", "HEAD")
    cmp_put("1", G2)       # the working tree says otherwise; the tool reads commits only
    cmp_put("2", G2)
    base_side = CMP.base_records("base", cmp_rel + "/records", cmp_repo)
    head_side = CMP.branch_records("head", cmp_rel + "/records", cmp_repo)
    check(sorted(base_side) == ["1", "2", "3", "4", "5", "6"] and sorted(head_side) == ["1", "3", "4", "5", "6"]
          and CMP.grade(head_side["1"]) == 0,
          "both sides are read from commits, never the working tree: %r" % sorted(head_side))
    cmp_rows = CMP.compare(base_side, head_side, CMP.methods_at("head", cmp_rel, cmp_repo))
    check([(r["control_number"], r["was"], r["now"], r["method"]) for r in cmp_rows]
          == [("1", 2, "fail", "sitemap_page"), ("2", 1, "absent", "not_found"), ("5", 2, "PASS(1)", "sitemap_page")],
          "the gate lists a pass that now fails, is absent or passes less, and no other: %r" % cmp_rows)
    with _ctx.redirect_stdout(_io.StringIO()) as out_buf:
        rc = CMP.main(["--college", "Glendale Community College", "--base", "base", "--head", "head"], repo=cmp_repo)
    lines = out_buf.getvalue().splitlines()
    check(rc == 0 and lines[0] == "base base = %s  head head = %s" % (base_sha, head_sha) and len(lines) == 5
          and lines[-1].startswith("3 of 5 passing records"),
          "the first line names both shas, then the list and the count: %r" % lines)
    with _ctx.redirect_stdout(_io.StringIO()) as out_buf:
        rc = CMP.main(["--college", "Another College", "--base", "base", "--head", "head"], repo=cmp_repo)
    check(rc == 2 and "no record file" in out_buf.getvalue(),
          "a head that holds no record file for the college exits non-zero: %r" % out_buf.getvalue())
check(CMP.grade({"record": None, "score": G2}) == 0, "a record that holds no record is no pass")
cmp_stub = CMP.compare({"7": {"record": {"blocks": []}, "score": G2}},
                       {"7": {"record": None, "score": None, "error": "HTTP 401"}}, {})
check([r["now"] for r in cmp_stub] == ["error"], "the gate names a file a failed call left as an error: %r" % cmp_stub)

# A failed extraction call files nothing as read (d-extract-failure-files-nothing-s647). Run 43384599013 filed 121
# HTTP 401 stubs over Glendale's records while the database refused connections; 118 of them replaced real records
# that failed a check, as A1's does here (a passing one is held, since its window gains nothing). Fixture only.
FAIL_COLLEGE = "Failcall College"
with tempfile.TemporaryDirectory() as td:
    real_dir = C.COLLEGE_DIR
    C.COLLEGE_DIR = os.path.join(td, "colleges")
    fdest = os.path.join(C.COLLEGE_DIR, C.slug_of(FAIL_COLLEGE))
    fout = os.path.join(td, "out")
    for d in (os.path.join(fdest, "records"), os.path.join(fout, "sources")):
        os.makedirs(d)
    open(os.path.join(fdest, "capture.json"), "w").write(json.dumps({"catalog_year": "2025-2026"}))
    open(os.path.join(fout, "capture.json"), "w").write(json.dumps({"college": FAIL_COLLEGE, "programs": 4,
                                                                    "catalog_year": "2026-2027"}))
    filed_ok = {"college": FAIL_COLLEGE, "control_number": "A1", "title": "A", "award": "A.S.", "extracted_run": "100",
                "source_url": "https://old.example.edu/a", "record": {"blocks": []}, "score": G0, "cost_usd": 0.05}
    open(os.path.join(fdest, "records", "A1.json"), "w").write(json.dumps(filed_ok))
    open(os.path.join(fdest, "sources.json"), "w").write(json.dumps(
        [{"control_number": "A1", "source": {"url": "https://old.example.edu/a"}, "coverage": 1.0}]))

    def fsrc(cn):
        return {"college": FAIL_COLLEGE, "control_number": cn, "shape": "degree", "title": "T" + cn, "award": "A.S.",
                "closed_list": [{"code": "A 1"}], "text": "A 1 Course", "coverage": 1.0, "codes_found": ["A1"],
                "method": "sitemap_page", "source": {"url": "https://new.example.edu/" + cn}}
    for cn in ("A1", "B2", "C3"):
        json.dump(fsrc(cn), open(os.path.join(fout, "sources", cn + ".json"), "w"))
    answers = {"A1": {"error": "HTTP 401: {\"error\":\"unauthorized\"}"},
               "B2": {"error": "The read operation timed out"},
               "C3": {"record": {"program": {}, "blocks": []}, "model": "m", "usage": {"in": 1}}}
    saved_call, saved_score, saved_cost = XT.call, XT.score, XT.cost
    XT.call = lambda src, key, *a, **k: dict(answers[src["control_number"]])
    XT.score = lambda rec, *a, **k: dict(G2, coverage={"pass": True, "share": 1.0})
    XT.cost = lambda model, usage: 0.07 if usage else None
    old_key = os.environ.get("SUPABASE_SERVICE_KEY")
    os.environ["SUPABASE_SERVICE_KEY"] = "test-only"
    try:
        check(C.extract(fout, 0, 1, "200", workers=1, keep_from=fdest) == 0, "extract runs to its end")
        check(C.file_run(FAIL_COLLEGE, fout, "200") == 0, "the run files")
    finally:
        XT.call, XT.score, XT.cost = saved_call, saved_score, saved_cost
        C.COLLEGE_DIR = real_dir
        if old_key is None:
            os.environ.pop("SUPABASE_SERVICE_KEY", None)
        else:
            os.environ["SUPABASE_SERVICE_KEY"] = old_key
    with open(os.path.join(fdest, "records", "A1.json")) as fh:
        a1 = json.load(fh)
    # Untouched but for the catalog year of the filing it was read in (2025-2026), since the new capture is
    # 2026-2027 and the load would stamp that on a record naming none (kept_year, S647).
    check(a1 == dict(filed_ok, catalog_year="2025-2026"),
          "a 401 leaves the filed record untouched, with its own catalog year: %r"
          % {k: a1.get(k) for k in ("error", "extracted_run", "catalog_year")})
    check(sorted(os.listdir(os.path.join(fdest, "records"))) == ["A1.json", "C3.json"],
          "a timed-out call on a program with no filed record files no record: %r"
          % sorted(os.listdir(os.path.join(fdest, "records"))))
    fsum = json.load(open(os.path.join(fdest, "summary.json")))
    check([(x["control_number"], x["kept_filed"]) for x in fsum["extract_failed"]] == [("A1", True), ("B2", False)]
          and fsum["extract_failed"][0]["status"].startswith("HTTP 401") and fsum["extract_calls"] == 3
          and fsum["cost_usd_run"] == 0.07 and fsum["cost_usd_filed"] == 0.12 and fsum["errors"] == 0,
          "the summary lists each failed call with its status, and this run's spend apart from the filed total: %r"
          % {k: fsum.get(k) for k in ("extract_failed", "cost_usd_run", "cost_usd_filed", "errors")})
    fidx = {x["control_number"]: x for x in json.load(open(os.path.join(fdest, "sources.json")))}
    check(fidx["A1"]["source"]["url"] == "https://old.example.edu/a" and "B2" not in fidx
          and fidx["C3"]["source"]["url"] == "https://new.example.edu/C3",
          "a failed program's sources entry stays the one its filed record was read from, so the next run sends it")
    check(C.check_extract(fout) == 1, "2 of 3 calls failed: the job ends red after the run is filed")
    acct_path = os.path.join(fout, "extract_account_0.json")
    acct0 = json.load(open(acct_path))
    json.dump(dict(acct0, calls=5), open(acct_path, "w"))
    check(C.check_extract(fout) == 0, "2 of 5 failed: the run stands")
    json.dump(dict(acct0, calls=2), open(acct_path, "w"))
    check(C.check_extract(fout) == 1, "every call failed: red")
    os.remove(acct_path)
    check(C.check_extract(fout) == 0, "no extraction ran: nothing to judge")

# sources_from (S647): an earlier run's artifact staged in place of a capture, refused unless it is the filed
# capture's own, and extracted with no page loaded. Fixtures only.
ST_COLLEGE = "Stage College"
with tempfile.TemporaryDirectory() as td:
    sdest, sart = os.path.join(td, "filed"), os.path.join(td, "artifact")
    for d in (os.path.join(sdest, "records"), os.path.join(sart, "sources")):
        os.makedirs(d)
    s1 = {"college": ST_COLLEGE, "control_number": "S1", "shape": "degree", "title": "Welding", "award": "A.S.",
          "closed_list": [{"code": "WELD 1"}], "text": "WELD 1 Welding I 3", "coverage": 1.0, "codes_found": ["WELD1"],
          "method": "sitemap_page", "source": {"url": "https://catalog.example.edu/programs/W-AS/tab"}}
    s2 = {"college": ST_COLLEGE, "control_number": "S2", "shape": "degree", "title": "Art", "award": "A.A.",
          "closed_list": [], "text": "", "coverage": 0.0, "codes_found": [], "method": "no_closed_list", "source": None}
    for s in (s1, s2):
        json.dump(s, open(os.path.join(sart, "sources", s["control_number"] + ".json"), "w"))
    account = {"college": ST_COLLEGE, "catalog_year": "2026-2027", "programs": 2, "with_closed_list": 1, "found": 1,
               "pages_listed": 1, "pages_answered": 1, "pages_read": 1, "platform": "coursedog",
               "coursedog": {"root": "https://catalog.example.edu", "catalog": [], "challenged": []},
               "by_method": {"no_closed_list": 1, "sitemap_page": 1},
               "would_extract": {"programs": 1, "list": [{"control_number": "S1", "url": s1["source"]["url"],
                                                          "coverage": 1.0}]}}

    def st_files(filed_extra=None, art_extra=None):
        json.dump(dict(account, run="777", **(filed_extra or {})), open(os.path.join(sdest, "capture.json"), "w"))
        json.dump(dict(account, **(art_extra or {})), open(os.path.join(sart, "capture.json"), "w"))

    def st_run(name, run="777", src=None):
        out = os.path.join(td, name)
        with _ctx.redirect_stdout(_io.StringIO()) as buf:
            rc = C.stage_sources(ST_COLLEGE, src or sart, out, run, folder=sdest)
        return rc, out, buf.getvalue()
    st_files()
    rc, sout, msg = st_run("out_legacy")
    staged_cap = json.load(open(os.path.join(sout, "capture.json"))) if rc == 0 else {}
    check(rc == 0 and sorted(os.listdir(os.path.join(sout, "sources"))) == ["S1.json", "S2.json"]
          and staged_cap["staged_from"]["proof"].startswith("the filed account equal")
          and staged_cap["staged_from"]["pages_loaded"] == 0 and staged_cap["would_extract"]["programs"] == 1
          and staged_cap["fingerprints"]["S1"]["sha256"] == C.text_sha256(s1["text"]),
          "a capture filed before fingerprints stages when its account and each program's address and coverage "
          "match, and gains fingerprints: %s" % msg)
    for name, kw, want in (
            ("out_run", {"run": "778"}, "not run 778"),
            ("out_year", {"art": {"catalog_year": "2025-2026"}}, "catalog_year differs"),
            ("out_pages", {"art": {"pages_read": 0}}, "pages_read differs"),
            ("out_acct", {"art": {"shared_pages": {"x": ["S1"]}}}, "account differs"),
            ("out_gone", {"src": os.path.join(td, "no_such_artifact")}, "missing, expired")):
        st_files(art_extra=kw.get("art"))
        rc, out, msg = st_run(name, kw.get("run", "777"), kw.get("src"))
        check(rc == 2 and want in msg and not os.path.exists(out),
              "staging refuses (%s) and writes nothing: %s" % (want, msg.strip()))
    # A coverage the filed account does not name is refused.
    json.dump(dict(s1, coverage=0.9), open(os.path.join(sart, "sources", "S1.json"), "w"))
    st_files()
    rc, out, msg = st_run("out_cov")
    check(rc == 2 and "address and coverage" in msg, "a program off its filed coverage is refused: %s" % msg.strip())
    json.dump(s1, open(os.path.join(sart, "sources", "S1.json"), "w"))
    # With fingerprints on file: a hash mismatch refuses, a match stages.
    good_fp = {"S1": {"sha256": C.text_sha256(s1["text"]), "url": s1["source"]["url"]}}
    st_files({"fingerprints": {"S1": dict(good_fp["S1"], sha256=C.text_sha256("WELD 1 Welding I 4"))}})
    rc, out, msg = st_run("out_hash")
    check(rc == 2 and "does not match its fingerprint" in msg and not os.path.exists(out),
          "a program whose text hash differs from the capture's fingerprint is refused: %s" % msg.strip())
    st_files({"fingerprints": good_fp})
    rc, sout, msg = st_run("out_fp")
    check(rc == 0 and json.load(open(os.path.join(sout, "capture.json")))["staged_from"]["proof"] == "text sha256 of 1 programs",
          "matching fingerprints stage: %s" % msg)
    # A capture-only run files capture_preview.json beside the filed capture; its artifact stages by its run
    # (S648: Glendale's free read names the priced list, then extracts from that read's pages).
    st_files({"fingerprints": good_fp})
    json.dump(dict(account, run="779", fingerprints=good_fp), open(os.path.join(sdest, "capture_preview.json"), "w"))
    rc, sout, msg = st_run("out_preview", "779")
    check(rc == 0 and json.load(open(os.path.join(sout, "capture.json")))["staged_from"]["run"] == "779",
          "a capture-only run's preview stages by its own run: %s" % msg)
    rc, out, msg = st_run("out_preview_other", "780")
    check(rc == 2 and "not run 780" in msg and not os.path.exists(out),
          "a run neither the capture nor the preview names is refused: %s" % msg.strip())
    os.remove(os.path.join(sdest, "capture_preview.json"))
    # The staged pages extract with no fetch: every page load and network call raises.
    import urllib.request as _ur
    saved = (P.load, _ur.urlopen, XT.call, XT.score)
    st_called = []

    def no_fetch(*a, **k):
        raise AssertionError("a page or site was contacted")
    P.load, _ur.urlopen = no_fetch, no_fetch
    XT.call = lambda src, key, *a, **k: (st_called.append(src["control_number"])
                                         or {"record": {"program": {}, "blocks": []}, "model": "m", "usage": None})
    XT.score = lambda rec, *a, **k: dict(G2, coverage={"pass": True, "share": 1.0})
    old_key = os.environ.get("SUPABASE_SERVICE_KEY")
    os.environ["SUPABASE_SERVICE_KEY"] = "test-only"
    try:
        st_rc = C.extract(sout, 0, 1, "900", workers=1, keep_from=sdest, ceiling_usd=40.0)
    finally:
        P.load, _ur.urlopen, XT.call, XT.score = saved
        if old_key is None:
            os.environ.pop("SUPABASE_SERVICE_KEY", None)
        else:
            os.environ["SUPABASE_SERVICE_KEY"] = old_key
    check(st_rc == 0 and st_called == ["S1"] and os.listdir(os.path.join(sout, "records")) == ["S1.json"],
          "a staged capture extracts what the rules send, with no page loaded: %r" % st_called)
check(C.text_sha256("a") == C.text_sha256("a") != C.text_sha256("b") and len(C.text_sha256(None)) == 64,
      "a text's fingerprint is its sha256")
import yaml as _yaml  # noqa: E402
_rwf = _yaml.safe_load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                                         ".github", "workflows", "program-requirements-college.yml")))
_rsteps = {(x.get("name") or x.get("uses")): x for x in _rwf["jobs"]["read"]["steps"]}
_rorder = [x.get("name") or x.get("uses") for x in _rwf["jobs"]["read"]["steps"]]
_dl = _rsteps["Download the earlier run's pages"]
check(_rwf.get("on", _rwf.get(True))["workflow_dispatch"]["inputs"]["sources_from"]["default"] == ""
      and _dl["with"]["run-id"] == "${{ github.event.inputs.sources_from }}"
      and _dl["with"]["name"] == "program-requirements-${{ github.event.inputs.sources_from }}"
      and _rwf["jobs"]["read"]["permissions"].get("actions") == "read"
      and all(_rsteps[n]["if"] == "env.SOURCES_FROM == ''" for n in
              ("Capture", "Install Playwright + Chromium, pypdf, pdfminer",
               "Pin a hand-filed copy's hash (kb/hand_filed_catalogs/; a no-op without a record)"))
      and "steps.price.outputs.go == 'true'" in _rsteps["Extract and score"]["if"]
      and "--limit-usd 40" in _rsteps["Price the extraction ($40 a college a run, Sam's standing go)"]["run"]
      and _rorder.index("Download the earlier run's pages") < _rorder.index("Stage them, refused unless they are the filed capture's own")
      < _rorder.index("Price the extraction ($40 a college a run, Sam's standing go)") < _rorder.index("Extract and score")
      and _rorder[-1] == "Fail a run whose extraction calls failed",
      "a staged read downloads the earlier run's artifact, loads no page, prices at $40 before extracting, and its "
      "job ends with the failed-calls check: %r" % _rorder)

# ── a program with no closed list, looked up by title and award (S652; #3299 slice A) ─────────
# Sam's rule: one second look in the catalog for each COCI program we do not hold, and "nothing stops the
# collection bus from rolling." Skyline's Accounting A.S. (05809) has no closed list in the Program Course File
# and read "no closed list" beside its own page, catalog.skylinecollege.edu/current/programs/accounting-as.php.
# The repository keeps no Skyline page text (a run's pages live in its artifact), so these pages are built in
# the shape Skyline's custom_html catalog serves: one sitemap, each program page at <slug>-<award>.php and again
# at .xml with no heading. Each case below is an input the second reader of #3300 reproduced. Run through
# capture() itself (the S646 lesson).
SK = "https://catalog.skylinecollege.edu/current/"
SK_PAGES = {
    "programs/accounting-as.php": ("Accounting", ""),
    "programs/accounting-as.xml": ("", ""),
    "programs/accounting-ca.php": ("Accounting", "ACTG 100 ACTG 121 ACTG 131"),
    "programs/digital-media-aa.php": ("Digital Media", "DGME 100 DGME 105 DGME 110"),
    "programs/biology-as.php": ("Biology", "BIOL 100 BIOL 110 BIOL 120"),
    "programs/chemistry-as.php": ("Chemistry", "CHEM 100 CHEM 110 CHEM 120"),
    "programs/economics-aa.php": ("Economics", "ECON 100 ECON 110 ECON 120"),
    "programs/history-aa.php": ("History", "HIST 100 HIST 110 HIST 120"),
    "programs/nursing-as.php": ("Nursing", "NURS 100 NURS 110 NURS 120"),
    "programs/geology-as.php": ("Geology", "GEOL 100 GEOL 110 GEOL 120"),
    "programs/philosophy-aa.php": ("Philosophy", "PHIL 100 PHIL 110 PHIL 120"),
    "programs/sociology-aa.php": ("Sociology", "SOCI 100 SOCI 110 SOCI 120"),
    "programs/astronomy-as.php": ("Astronomy", "ASTR 100 ASTR 110 ASTR 120"),
    "programs/graphic-design-as.php": ("Graphic Design", ""),
    "programs/graphic-design.php": ("Graphic Design A.S.", ""),
    "programs/paralegal.php": ("Paralegal", ""),
    "programs/allied-health-science-as.php": ("Allied Health Science", ""),
    "programs/allied-health-sciences-as.php": ("Allied Health Sciences", ""),
    "programs/welding-technology-2-ca.php": ("Welding Technology 2", ""),
    "programs/bookkeeping-option-a-ca.php": ("Bookkeeping Option A", ""),
    "programs/spanish-aa.php": ("Spanish", ""),
    "programs/real-estate/index.php": ("Real Estate", ""),
    "programs/english-as-a-second-language-aa.php": ("English as a Second Language", ""),
}


def _sk_prog(cn, title, award, codes=(), status="Active"):
    return {"control_number": cn, "title": title, "award": award, "status": status, "top_code": None,
            "shape": C.shape_of(award), "load_id": None,
            "closed_list": [{"code": c, "title": c, "units": 3} for c in codes]}


SK_PROGS = [
    _sk_prog("05809", "Accounting", "A.S. Degree"),
    _sk_prog("90001", "Accounting", "Certificate of Achievement", ("ACTG 100", "ACTG 121", "ACTG 131")),
    _sk_prog("90002", "Business", "A.S. Degree"),
    _sk_prog("90003", "Digital Media", "A.A. Degree", ("DGME 100", "DGME 105", "DGME 110")),
    _sk_prog("90004", "Digital Media", "A.A. Degree", status="Active - Teachout Only"),
    _sk_prog("90005", "Graphic Design", "A.S. Degree"),
    _sk_prog("90006", "Paralegal", "A.S. Degree"),
    _sk_prog("90007", "Paralegal", "Certificate of Achievement"),
    _sk_prog("90008", "Allied Health Science", "A.S. Degree"),
    _sk_prog("90010", "Biology", "A.S. Degree", ("BIOL 100", "BIOL 110", "BIOL 120")),
    _sk_prog("90011", "Chemistry", "A.S. Degree", ("CHEM 100", "CHEM 110", "CHEM 120")),
    _sk_prog("90012", "Economics", "A.A. Degree", ("ECON 100", "ECON 110", "ECON 120")),
    _sk_prog("90013", "History", "A.A. Degree", ("HIST 100", "HIST 110", "HIST 120")),
    _sk_prog("90014", "Nursing", "A.S. Degree", ("NURS 100", "NURS 110", "NURS 120")),
    _sk_prog("90015", "Geology", "A.S. Degree", ("GEOL 100", "GEOL 110", "GEOL 120")),
    _sk_prog("90016", "Philosophy", "A.A. Degree", ("PHIL 100", "PHIL 110", "PHIL 120")),
    _sk_prog("90017", "Sociology", "A.A. Degree", ("SOCI 100", "SOCI 110", "SOCI 120")),
    _sk_prog("90018", "Astronomy", "A.S. Degree", ("ASTR 100", "ASTR 110", "ASTR 120")),
    _sk_prog("90020", "Welding Technology 1", "Certificate of Achievement"),
    _sk_prog("90021", "Welding Technology 2", "Certificate of Achievement"),
    _sk_prog("90022", "Bookkeeping Option A", "Certificate of Achievement"),
    _sk_prog("90023", "Bookkeeping Option B", "Certificate of Achievement"),
    _sk_prog("90024", "Spanish I", "A.A. Degree"),
    _sk_prog("90025", "Accounting", "Certificate of Accomplishment"),
    _sk_prog("90026", "Real Estate", "A.S. Degree"),
    _sk_prog("90027", "English as a Second Language", "A.A. Degree"),
]


def _sk_got(path, pages):
    h1, codes = pages[path]
    words = codes.split()
    listed = [" ".join(words[i:i + 2]) for i in range(0, len(words), 2)]
    body = "%s\nProgram Requirements\n%s" % (h1, "\n".join(c + " Course 3 units" for c in listed))
    return {"final_url": SK + path, "url": SK + path, "title": h1, "h1": h1, "body": body, "content": body,
            "status": 200, "access": "ok", "links": []}


def run_sk_capture(lookup, progs=None, pages=None, filed=None, college_dir=None, year="2026-2027"):
    """capture() and file_run() on the Skyline fixture; filed: {control number: record} placed in the college's
    records folder first, as the read filed now (ncl_yield reads it); college_dir: the colleges folder to file
    into and keep (a second capture reads what the first filed), else a fresh one; year: the registry's catalog
    year."""
    progs, pages = progs or SK_PROGS, pages or SK_PAGES
    names = ("college_programs", "hand_filed", "host_registry_urls", "read_sitemap", "index_links", "COLLEGE_DIR",
             "site_pin_entries")
    saved_c = {n: getattr(C, n) for n in names}
    saved_p = (P.fetch_registry, P.open_reader, P.load, P.locate_html)
    saved_env = os.environ.get(C.NCL_LOOKUP_ENV), os.environ.get("CAPTURE_ROUTE")
    with tempfile.TemporaryDirectory() as td:
        # The fixture names its own pages: the real college's site_pages pins (S739 wave B pins Mathematics A.S.-T
        # 30882 to a page the fixture does not hold) are no part of it.
        C.site_pin_entries = lambda college: {}
        C.college_programs = lambda college: json.loads(json.dumps(progs))
        C.hand_filed = lambda college: None
        C.host_registry_urls = lambda start: [SK]
        C.read_sitemap = lambda reader, start: {"url": SK + "sitemap.xml", "status": 200, "nested": [],
                                                "pages": [SK + p for p in sorted(pages)]}
        C.index_links = lambda *a, **k: []
        C.COLLEGE_DIR = college_dir or os.path.join(td, "colleges")
        for cn, rec in (filed or {}).items():
            os.makedirs(os.path.join(C.COLLEGE_DIR, "skyline", "records"), exist_ok=True)
            with open(os.path.join(C.COLLEGE_DIR, "skyline", "records", cn + ".json"), "w") as fh:
                json.dump(rec, fh)
        P.fetch_registry = lambda college: {"catalog_url": SK, "catalog_platform": "custom_html",
                                            "catalog_year": year}
        P.open_reader = lambda delay: (_CapClose(), _CapClose(), _CapReader(delay))
        P.load = lambda reader, u, cache, late=False: _sk_got(u[len(SK):], pages)
        P.locate_html = lambda *a, **k: {"best": None}
        os.environ[C.NCL_LOOKUP_ENV] = lookup
        os.environ.pop("CAPTURE_ROUTE", None)
        out = os.path.join(td, "out")
        try:
            code = C.capture("Skyline College", out)
            srcs = {f[:-5]: open(os.path.join(out, "sources", f)).read() for f in os.listdir(os.path.join(out, "sources"))}
            rep = json.load(open(os.path.join(out, "capture.json")))
            os.makedirs(os.path.join(out, "records"))
            C.file_run("Skyline College", out, "1")
            filed = json.load(open(os.path.join(C.COLLEGE_DIR, "skyline", "sources.json")))
        finally:
            for n, v in saved_c.items():
                setattr(C, n, v)
            P.fetch_registry, P.open_reader, P.load, P.locate_html = saved_p
            for k, v in zip((C.NCL_LOOKUP_ENV, "CAPTURE_ROUTE"), saved_env):
                if v is None:
                    os.environ.pop(k, None)
                else:
                    os.environ[k] = v
    return code, srcs, rep, filed


sk_code, sk_src, sk_rep, sk_filed = run_sk_capture("1")
sk = {cn: json.loads(t) for cn, t in sk_src.items()}
lk = {cn: s.get("catalog_lookup") or {} for cn, s in sk.items()}
NCL_CNS = [p["control_number"] for p in SK_PROGS if not p["closed_list"]]
st = sk_rep["catalog_lookup"]["self_test"]
check(sk_code == 0 and st["searches"] and st["tested"] == 11 and st["hits"] == 10 and st["false"] == 0
      and st["false_off_own"] == 0,
      "the capture tests its matcher on its own closed-list programs first (10 of 11 back to their page, none "
      "elsewhere, none found off its own page), and looks up only when that clears the floor: %r" % st)
check(lk["05809"].get("result") == "found"
      and lk["05809"]["page"]["url"] == SK + "programs/accounting-as.php" and lk["05809"]["page"]["award"] == "named",
      "Skyline's Accounting A.S. (05809), no closed list, is found on its own page by title and award: %r" % lk["05809"])
check(all(sk[cn]["method"] == "no_closed_list" and sk[cn]["source"] is None and sk[cn]["text"] == "" for cn in NCL_CNS),
      "a looked-up program keeps method no_closed_list, no source and no text: nothing extracts it, the census counts it as before")
check(sk["90001"]["source"]["url"] == SK + "programs/accounting-ca.php" and sk["90003"]["method"] == "sitemap_page",
      "the closed-list programs take their pages first")
# S752: an answer also carries the college's self-test score (and below_floor where the old floor would skip).
_bare = lambda a: {k: v for k, v in (a or {}).items() if k not in ("self_test_score", "below_floor")}  # noqa: E731
check(_bare(lk["90002"]) == {"result": "not_matched", "why": "no page read names it by title and award"},
      "a search that finds nothing files not_matched, never not_listed: %r" % lk["90002"])
check(not any(a.get("result") == "not_listed" for a in lk.values()),
      "not_listed needs the catalog's own list behind it; a site search files none")
check(lk["90004"].get("result") == "not_matched" and "closed-list 90003" in lk["90004"].get("why", ""),
      "a no-closed-list program never takes a closed-list sibling's page: %r" % lk["90004"])
check(lk["90005"].get("result") == "not_matched" and lk["90005"]["why"].startswith("two pages name it"),
      "two pages naming one program is ambiguous, filed not_matched with the reason: %r" % lk["90005"])
check(lk["90006"].get("result") == "not_matched" and lk["90007"].get("result") == "not_matched"
      and lk["90006"]["why"].startswith("the page names"),
      "a page that prints no award and names two programs (Paralegal A.S. and certificate) goes to neither: %r" % lk["90006"])
check(lk["90008"].get("result") == "not_matched" and "two pages" in lk["90008"]["why"],
      "Allied Health Science beside an Allied Health Sciences page is ambiguous, never a guess: %r" % lk["90008"])
check(lk["90021"].get("result") == "found" and lk["90020"].get("result") == "not_matched"
      and lk["90022"].get("result") == "found" and lk["90023"].get("result") == "not_matched"
      and lk["90024"].get("result") == "not_matched",
      "numbers, option letters and roman numerals are identity: Welding Technology 1 never reads the 2's page, "
      "Bookkeeping Option B never the A's, Spanish I never Spanish's: %r" % [lk[c] for c in ("90020", "90023", "90024")])
check(lk["90025"].get("result") == "not_matched",
      "an award the state's file leaves unnamed (Certificate of Accomplishment) never takes a page printing an A.S. or "
      "a certificate of achievement: %r" % lk["90025"])
check(lk["90026"].get("result") == "not_matched",
      "a department's landing page (real-estate/index.php) is no program's page: %r" % lk["90026"])
check(lk["90027"].get("result") == "found",
      "\"as\" in English as a Second Language is a title word, not an award: %r" % lk["90027"])
found_pages = [a["page"]["url"] for a in lk.values() if a.get("result") == "found"]
check(len(found_pages) == len(set(found_pages)), "one page gives found to one program at most")
check(not any(r["control_number"] in NCL_CNS for r in (sk_rep["would_extract"].get("list") or []))
      and sk_rep["catalog_lookup"]["found"] == 4 and sk_rep["catalog_lookup"]["programs"] == len(NCL_CNS)
      and sk_rep["by_method"].get("no_closed_list") == len(NCL_CNS),
      "the account counts the lookup's pages for a price, and nothing found extracts in this slice: %r"
      % {k: v for k, v in sk_rep["catalog_lookup"].items() if k != "found_programs"})
check(next(e for e in sk_filed if e["control_number"] == "05809")["catalog_lookup"]["result"] == "found"
      and "catalog_lookup" not in next(e for e in sk_filed if e["control_number"] == "90001"),
      "the filed sources.json carries a no-closed-list program's answer, and nothing new on a closed-list entry")
acct = sk_rep["catalog_lookup"]
acct_found = {f["control_number"]: f for f in acct["found_programs"]}
acct_other = {o["control_number"]: o for o in acct["other_programs"]}
check(acct_found["05809"]["h1"] == "Accounting" and acct_found["05809"]["awards"] == ["as"]
      and lk["05809"]["page"]["awards"] == ["as"]
      and acct_other["90002"] == {"control_number": "90002", "title": "Business", "award": "A.S. Degree",
                                  "status": "Active", "result": "not_matched",
                                  "why": "no page read names it by title and award"}
      and acct_other["90004"]["url"] == SK + "programs/digital-media-aa.php"
      and set(acct_found) | set(acct_other) == set(NCL_CNS)
      and "text" not in json.dumps(acct) and acct["self_test"]["recall"] == round(10 / 11, 3),
      "the filed account carries each looked-up program's answer in short (a found page's heading and printed "
      "awards, any other's reason) and the self-test, and no page text: %r" % acct_other.get("90002"))
off_code, off_src, off_rep, off_filed = run_sk_capture("0")
check(off_code == 0 and "catalog_lookup" not in off_rep and not any("catalog_lookup" in t for t in off_src.values()),
      "NCL_CATALOG_LOOKUP=0 runs the capture as before S652")
check(all(off_src[p["control_number"]] == sk_src[p["control_number"]] for p in SK_PROGS if p["closed_list"])
      and {k: v for k, v in sk_rep.items() if k not in ("catalog_lookup", "seconds", "started")}
      == {k: v for k, v in off_rep.items() if k not in ("seconds", "started")},
      "the lookup leaves every closed-list program's source and the rest of the account byte for byte as before")
# A college whose own closed-list programs the matcher does not find (their pages print another heading). Since S752
# (r-no-hard-gates-confidence-bars-sam-2026-11-28, conversion 5) it is looked up all the same: each answer carries the
# self-test's score and the old floor's words (below_floor), and none files not_searched.
gate_pages = {("programs/p%d.php" % i if v[1] else k): ((v[0] + " Overview Studies Extra") if v[1] else v[0], v[1])
              for i, (k, v) in enumerate(sorted(SK_PAGES.items()))}
g_code, g_src, g_rep, _ = run_sk_capture("1", pages=gate_pages)
g = {cn: (json.loads(t).get("catalog_lookup") or {}) for cn, t in g_src.items()}
check(g_code == 0 and not g_rep["catalog_lookup"]["self_test"]["searches"]
      and g_rep["catalog_lookup"]["self_test"]["tested"] >= C.NCL_MIN_TESTED
      and all(g[cn].get("result") != "not_searched" and g[cn].get("below_floor")
              and isinstance(g[cn].get("self_test_score"), int) for cn in NCL_CNS),
      "under the self-test's old floor every no-closed-list program is looked up, its answer marked below_floor with "
      "the score: %r" % g_rep["catalog_lookup"]["self_test"])
check(_rwf.get("on", _rwf.get(True))["workflow_dispatch"]["inputs"]["ncl_lookup"]["default"] == "1"
      and _rsteps["Capture"]["env"]["NCL_CATALOG_LOOKUP"] == "${{ github.event.inputs.ncl_lookup || '1' }}",
      "the college workflow's ncl_lookup input (default 1) sets the capture's NCL_CATALOG_LOOKUP")
# A no-closed-list program takes its own page back from a closed-list program that holds it wrongly (ncl_yield, S668).
# Skyline's capture gave dance-aa.php, headed "Dance Associate in Arts Degree Program", to Musical Theater (46296),
# and filed Dance A.A. (10546, no closed list) not_matched "its page went to closed-list 46296". Four shapes, one
# capture: the holder's filed record fails (the page moves), passes (Lemoore's 43533: nothing moves), is absent
# (nothing moves, unjudged), and a page that names its holder (Palomar's 08937 heading: nothing moves).
YIELD_PAGES = dict(SK_PAGES, **{
    "programs/dance-aa.php": ("Dance Associate in Arts Degree Program", "DANC 100 DANC 110 MUS 100"),
    "programs/networking-fundamentals-ca.php": ("Networking Fundamentals (COA)", "CIS 100 CIS 110 CIS 120"),
    "programs/web-design-ca.php": ("Web Design Certificate of Achievement", "ART 100 ART 110 ART 120"),
    "programs/water-technology-education.php": (
        "Water Technology Education - A.S. Degree Major/Cert. Achievement (18 units or more)", "WTE 100 WTE 110 WTE 120")})
YIELD_PROGS = SK_PROGS + [
    _sk_prog("91001", "Musical Theater", "Certificate of Achievement", ("DANC 100", "DANC 110", "MUS 100")),
    _sk_prog("91002", "Dance", "A.A. Degree"),
    _sk_prog("91003", "Information Technology Specialist", "Certificate of Achievement", ("CIS 100", "CIS 110", "CIS 120")),
    _sk_prog("91004", "Networking Fundamentals", "Certificate of Achievement"),
    _sk_prog("91005", "Digital Art", "Certificate of Achievement", ("ART 100", "ART 110", "ART 120")),
    _sk_prog("91006", "Web Design", "Certificate of Achievement"),
    _sk_prog("91007", "Water Technology Education", "A.S. Degree", ("WTE 100", "WTE 110", "WTE 120")),
    _sk_prog("91008", "Water Technology Education", "Certificate of Achievement")]
Y_FAIL = {"coverage": {"pass": False}, "invented": {"pass": True}, "arithmetic": {"status": "unequal"}}
Y_PASS = {"coverage": {"pass": True}, "invented": {"pass": True}, "arithmetic": {"status": "equal"}}


def y_rec(cn, path, score, year="2026-2027"):
    return {"control_number": cn, "source_url": SK + path, "record": {"parts": []}, "score": score, "catalog_year": year}


Y_FILED = {"91001": y_rec("91001", "programs/dance-aa.php", Y_FAIL),
           "91003": y_rec("91003", "programs/networking-fundamentals-ca.php", Y_PASS),
           "91007": y_rec("91007", "programs/water-technology-education.php", Y_FAIL)}
y_code, y_src, y_rep, y_filed = run_sk_capture("1", YIELD_PROGS, YIELD_PAGES, Y_FILED)
ys = {cn: json.loads(t) for cn, t in y_src.items()}
ylk = {cn: s.get("catalog_lookup") or {} for cn, s in ys.items()}
yacct = y_rep["catalog_lookup"]
check(y_code == 0 and yacct["self_test"]["searches"],
      "the yield fixture's college clears the self-test, so its lookup runs: %r" % yacct["self_test"])
check(ylk["91002"].get("result") == "found" and ylk["91002"].get("took_from") == "91001"
      and ylk["91002"]["page"]["url"] == SK + "programs/dance-aa.php",
      "Dance A.A., no closed list, takes back the page headed \"Dance Associate in Arts Degree Program\" from Musical "
      "Theater, whose filed record from that page fails (Skyline 46296): %r" % ylk["91002"])
check(ys["91001"]["method"] == "page_claimed" and ys["91001"]["source"] is None and ys["91001"]["text"] == ""
      and ys["91001"]["lost_pages"] == [SK + "programs/dance-aa.php"] and ys["91001"]["yielded_to"] == "91002"
      and next(e for e in y_rep["page_claimed"] if e["control_number"] == "91001")["pages"]
      == [SK + "programs/dance-aa.php"],
      "the holder files page_claimed, its source and text cleared, the page it lost and the program it yielded to "
      "named, so it stays in Still to pass: %r" % {k: ys["91001"].get(k) for k in ("method", "lost_pages", "yielded_to")})
check(not any(r["control_number"] == "91001" for r in (y_rep["would_extract"].get("list") or []))
      and "91001" not in y_rep["fingerprints"],
      "the holder has no text, so nothing extracts it")
check(ylk["91004"].get("result") == "not_matched" and ylk["91004"]["why"].startswith(C.NCL_WENT_TO + " 91003")
      and ylk["91004"].get("yield_held", {}).get("held") == "refused_passing"
      and ys["91003"]["method"] == "sitemap_page",
      "a holder whose filed record from the page passes live keeps it (Lemoore 43533 on \"Networking Fundamentals "
      "(COA)\"): %r" % ylk["91004"])
check(ylk["91006"].get("result") == "not_matched" and ylk["91006"].get("yield_held", {}).get("held") == "unjudged"
      and ys["91005"]["method"] == "sitemap_page",
      "a holder with no filed record keeps its page, counted unjudged: %r" % ylk["91006"])
check(ylk["91008"].get("result") == "not_matched" and "took_from" not in ylk["91008"] and "yield_held" not in ylk["91008"]
      and ys["91007"]["method"] == "sitemap_page",
      "a page that names its holder (Palomar 08937's heading, \"Water Technology Education - A.S. Degree Major/Cert. "
      "Achievement\") stays its holder's, though the holder's filed record fails: %r" % ylk["91008"])
check(yacct["yields"] == [{"holder": "91001", "holder_title": "Musical Theater", "taker": "91002", "taker_title": "Dance",
                           "url": SK + "programs/dance-aa.php", "h1": "Dance Associate in Arts Degree Program",
                           "catalog_year": "2026-2027"}]
      and yacct["yield_unjudged"] == 1 and yacct["yield_refused_passing"] == 1,
      "the account names each move (holder, taker, page, heading) and counts the candidates whose page stayed: %r"
      % {k: yacct[k] for k in ("yields", "yield_unjudged", "yield_refused_passing")})
check(next(e for e in y_filed if e["control_number"] == "91001")["method"] == "page_claimed"
      and next(e for e in y_filed if e["control_number"] == "91002")["catalog_lookup"]["took_from"] == "91001",
      "the filed sources.json carries the move on both programs")
# keep_no_read never carries a failing record read from a page the capture gave another program (S752, conversion 9
# keeps every other failing record): the holder's failing one is not carried.
with tempfile.TemporaryDirectory() as ytd:
    os.makedirs(os.path.join(ytd, "keep", "records"))
    with open(os.path.join(ytd, "keep", "records", "91001.json"), "w") as fh:
        json.dump(Y_FILED["91001"], fh)
    check(C.keep_no_read(os.path.join(ytd, "keep"), os.path.join(ytd, "out"), [ys["91001"]]) == [],
          "the holder's failing record, read from the page it lost, is not carried by keep_no_read")
# The page's own test, directly: the holder named on the page keeps it whatever its record (ncl_yield's gate (a)),
# and a holder's passing record read from another page leaves the move unjudged.
y_feats = C.ncl_pages([{"url": SK + p, "title": h, "h1": h} for p, (h, _) in YIELD_PAGES.items()], "Skyline College")
y_own = {"91007": C.page_stem(SK + "programs/water-technology-education.php"),
         "91001": C.page_stem(SK + "programs/dance-aa.php")}
y_claimed = C.ncl_claims(y_own, y_feats)
y_by = {p["control_number"]: p for p in YIELD_PROGS}
check(C.ncl_yield(y_by["91008"], y_feats, y_claimed, YIELD_PROGS, lambda cn: Y_FILED.get(cn)) is None,
      "a page whose readings name its holder by title and award is never given away")
y_other = C.ncl_yield(y_by["91002"], y_feats, y_claimed, YIELD_PROGS,
                      lambda cn: y_rec(cn, "programs/history-aa.php", Y_FAIL))
check(y_other and y_other["held"] == "unjudged" and y_other["holder"] == "91001",
      "a holder's failing record read from another page does not judge this one: %r" % y_other)
y_off_code, y_off_src, _, _ = run_sk_capture("0", YIELD_PROGS, YIELD_PAGES, Y_FILED)
y_off = {cn: json.loads(t) for cn, t in y_off_src.items()}
check(y_off_code == 0 and y_off["91001"]["method"] == "sitemap_page", "NCL_CATALOG_LOOKUP=0 moves no page")
y_raw = [_sk_got(p, YIELD_PAGES) for p in sorted(YIELD_PAGES)]
y_all_own = {cn: C.page_stem(s["source"]["url"]) for cn, s in y_off.items() if s.get("source")}
# S755: El Camino's capture (run 46289011954) crashed on a filed label whose title share is null.
check(C.ncl_named([{"control_number": "1", "source": {"label": {"title": None, "award": 1}}},
                   {"control_number": "2", "source": {"label": {"title": 0.9, "award": 1}}}], award=True) == {"2"},
      "ncl_named reads a null title share as no share and names only the program whose label clears it")
y_args = (YIELD_PROGS, y_raw, y_all_own, None, C.ncl_named(list(y_off.values())), "Skyline College", "2026-2027")
y_with, y_test = C.ncl_lookup(*y_args, filed=lambda cn: Y_FILED.get(cn))
y_without, _ = C.ncl_lookup(*y_args)
check(y_test["searches"] and y_with["91002"].get("took_from") == "91001" and "took_from" not in y_without["91002"]
      and not any("yield_held" in a for a in y_without.values()),
      "the lookup moves a page only when it is given the filed records (filed); without them, none moves")
y_under, y_under_test = C.ncl_lookup(YIELD_PROGS, y_raw, y_own, filed=lambda cn: Y_FILED.get(cn))
check(not y_under_test["searches"] and y_under["91002"].get("below_floor")
      and y_under["91002"]["result"] != "not_searched"
      and not any("took_from" in a or "yield_held" in a for a in y_under.values()),
      "a college under the self-test's old floor is looked up (S752) and still yields nothing, since a yield takes a "
      "page and its record from another program: %r" % y_under["91002"])
# A failing record moves a page only from the capture's catalog year (the #3408 review): a 2024-2025 record at the same
# address judges no 2026-2027 page. A record naming no year reads its filing's (kept_year); both empty is one year.
y_old, _ = C.ncl_lookup(*y_args, filed=lambda cn: dict(Y_FILED[cn], catalog_year="2024-2025") if cn in Y_FILED else None)
y_noyear, _ = C.ncl_lookup(*y_args[:-1], None, filed=lambda cn: dict(Y_FILED[cn], catalog_year=None) if cn in Y_FILED else None)
check(y_old["91002"].get("yield_held", {}).get("held") == "unjudged" and "2024-2025" in y_old["91002"]["yield_held"]["why"]
      and "took_from" not in y_old["91002"] and y_noyear["91002"].get("took_from") == "91001",
      "a failing record from another catalog year moves no page; with no year on either side it does: %r" % y_old["91002"])
# A holder whose filed record passes live keeps its page wherever the record was read from, even against a yield the
# filed capture names (the #3408 review, round two): a person's fix or a later re-read wins over the earlier move.
y_dance = {("91001", "91002", C.page_stem(SK + "programs/dance-aa.php"), "2026-2027")}
y_fixed, _ = C.ncl_lookup(*y_args, filed=lambda cn: y_rec(cn, "programs/musical-theater-ca.php", Y_PASS)
                          if cn == "91001" else Y_FILED.get(cn), yielded=y_dance)
y_stood, _ = C.ncl_lookup(*y_args, filed=lambda cn: None if cn == "91001" else Y_FILED.get(cn), yielded=y_dance)
check(y_fixed["91002"].get("yield_held", {}).get("held") == "refused_passing" and "took_from" not in y_fixed["91002"]
      and y_stood["91002"].get("took_from") == "91001",
      "a passing record of the holder, read from another page, keeps the page against a filed yield; with no record "
      "the filed yield stands: %r" % y_fixed["91002"])
# A filed yield stands only in the year it was made under (COBIx on #3408): a 2026-2027 yield under a 2027-2028
# lookup, and a yield naming no year, move nothing; the holder, with no record, is unjudged.
y_moved, _ = C.ncl_lookup(*y_args[:-1], "2027-2028", filed=lambda cn: None if cn == "91001" else Y_FILED.get(cn),
                          yielded=y_dance)
y_noyear_y, _ = C.ncl_lookup(*y_args, filed=lambda cn: None if cn == "91001" else Y_FILED.get(cn),
                             yielded={t[:3] + (None,) for t in y_dance})
check("took_from" not in y_moved["91002"] and y_moved["91002"].get("yield_held", {}).get("held") == "unjudged"
      and "took_from" not in y_noyear_y["91002"] and y_noyear_y["91002"].get("yield_held", {}).get("held") == "unjudged",
      "a filed yield from another year, or naming none, lapses: %r" % [y_moved["91002"].get("yield_held"),
                                                                       y_noyear_y["91002"].get("yield_held")])
check(C.ncl_capture_yields({"catalog_lookup": {"yields": [{"holder": "1", "taker": "2", "url": SK + "a.php"}]}})
      == {("1", "2", C.page_stem(SK + "a.php"), None)}, "a filed yield row naming no year reads as None")
y_kept = C.kept_year({"catalog_year": None, "x": 1}, "2026-2027")
check(y_kept["catalog_year"] == "2026-2027", "a record naming no year reads its filing's year (kept_year)")
# A yield stands on the next capture (the #3408 review, blocking): the filing drops the holder's failing record, and the
# next capture finds none. The filed capture.json's account names the yield, so the page stays with the taker, and
# the holder is never sent to the model again.
with tempfile.TemporaryDirectory() as y_two:
    y_cd = os.path.join(y_two, "colleges")
    y1 = run_sk_capture("1", YIELD_PROGS, YIELD_PAGES, Y_FILED, college_dir=y_cd)
    check(not os.path.exists(os.path.join(y_cd, "skyline", "records", "91001.json"))
          and (C.ncl_filed_yields(os.path.join(y_cd, "skyline"))
               >= {("91001", "91002", C.page_stem(SK + "programs/dance-aa.php"), "2026-2027")}),
          "the first filing drops the holder's failing record, and its capture.json names the yield")
    # The extraction carries the passing record it kept (91003) and the failing one it read again (91007); 91001 is gone.
    y2 = run_sk_capture("1", YIELD_PROGS, YIELD_PAGES, {cn: Y_FILED[cn] for cn in ("91003", "91007")}, college_dir=y_cd)
    y3 = run_sk_capture("1", YIELD_PROGS, YIELD_PAGES, {cn: Y_FILED[cn] for cn in ("91003", "91007")}, college_dir=y_cd)
    # A filed yield carries the year it was made under and lapses when the registry moves a year (COBIx on #3408):
    # the holder, with no record, is judged again and keeps its page (unjudged), so its new year's read is taken.
    y4 = run_sk_capture("1", YIELD_PROGS, YIELD_PAGES, {cn: Y_FILED[cn] for cn in ("91003", "91007")}, college_dir=y_cd,
                        year="2027-2028")
y4s1, y4s2 = json.loads(y4[1]["91001"]), json.loads(y4[1]["91002"])
check(y4[0] == 0 and y4s1["method"] == "sitemap_page" and "took_from" not in y4s2["catalog_lookup"]
      and y4s2["catalog_lookup"].get("yield_held", {}).get("held") == "unjudged" and y4[2]["catalog_lookup"]["yields"] == [],
      "a 2026-2027 filed yield moves nothing under a 2027-2028 capture: %r" % {"91001": y4s1["method"],
                                                                             "91002": y4s2["catalog_lookup"]})
for n, (yc, ysrc, yrep, _) in enumerate((y1, y2, y3), 1):
    s1, s2 = json.loads(ysrc["91001"]), json.loads(ysrc["91002"])
    check(yc == 0 and s1["method"] == "page_claimed" and s1.get("yielded_to") == "91002"
          and s2["catalog_lookup"].get("took_from") == "91001"
          and not any(e["control_number"] == "91001" for e in yrep["would_extract"].get("list") or [])
          and [y["holder"] for y in yrep["catalog_lookup"]["yields"]] == ["91001"],
          "capture %d in a row: the page stays with the taker and the holder is not extracted: %r"
          % (n, {"91001": s1["method"], "91002": s2["catalog_lookup"]}))
# The catalog's own list (a Coursedog search, kept since S423): not_listed rests on it alone.
# not_listed is gated twice (the #3300 review, DECIDED): the page self-test passes, and the catalog's own list
# names at least NCL_LIST_FLOOR of the closed-list programs whose pages were read. A title that strips to no words
# ("Cal-GETC") is never looked up.
LT = ["Biology", "Chemistry", "Physics", "History", "Economics", "Geography", "Philosophy", "Sociology",
      "Psychology", "Astronomy"]
lt_progs = [_sk_prog("L%d" % i, t, "A.S. Degree", ("X%d 1" % i,)) for i, t in enumerate(LT)] + [
    _sk_prog("N1", "Accounting", "A.S. Degree"), _sk_prog("N2", "Welding", "A.S. Degree"),
    _sk_prog("N3", "Cal-GETC", "Certificate of Achievement")]
lt_pages = [{"url": "https://c.edu/programs/%s/req" % t.lower(), "h1": "%s - Associate in Science" % t} for t in LT]
lt_own = {"L%d" % i: C.page_stem(pg["url"]) for i, pg in enumerate(lt_pages)}


def lt_list(names):
    return C.ncl_listed_names({"catalog": [{"code": "%s-AS" % n[:4].upper(), "name": "%s - Associate in Science" % n}
                                           for n in names], "errors": []})


lt_ans, lt_test = C.ncl_lookup(lt_progs, lt_pages, lt_own, lt_list(LT + ["Accounting"]),
                               {"L%d" % i for i in range(10)})
check(lt_test["searches"] and lt_test["catalog_list"]["files_not_listed"]
      and {k: v for k, v in _bare(lt_ans["N2"]).items() if k != "list_confidence"}
      == {"result": "not_matched", "why": "absent_from_catalog_list"} and lt_ans["N2"]["list_confidence"] == 100
      and lt_ans["N1"]["result"] == "not_matched" and _bare(lt_ans["N3"]) == {"result": "not_matched", "why": "title_has_no_words"},
      "a program absent from the catalog's own list files not_matched, absent_from_catalog_list (this slice files no "
      "not_listed, round three); a listed one with no page is not_matched; Cal-GETC, a title of decorations alone, "
      "is never looked up: %r" % lt_ans)
lt_ans2, lt_test2 = C.ncl_lookup(lt_progs, lt_pages, lt_own, lt_list(LT[:7] + ["Accounting"]),
                                 {"L%d" % i for i in range(10)})
# S752 (conversion 11): a list under the old 0.95 floor gives its reason all the same, its recall the confidence.
check(lt_test2["catalog_list"]["files_not_listed"] and not lt_test2["catalog_list"]["above_floor"]
      and lt_test2["catalog_list"]["recall"] == 0.7 and lt_test2["catalog_list"]["score"] == 70
      and _bare(lt_ans2["N2"]) == {"result": "not_matched", "why": "absent_from_catalog_list", "list_confidence": 70}
      and not any(a.get("result") == "not_listed" for a in list(lt_ans.values()) + list(lt_ans2.values())),
      "a list under the old floor (Merced's 45 missed) gives absent_from_catalog_list with its recall as the "
      "confidence (70), and no answer is ever not_listed: %r" % lt_test2["catalog_list"])
# S753 (the second reader's finding 4 on S752's conversion 11): a list tested on fewer programs than NCL_MIN_TESTED
# still gives its reason, its recall discounted by the sample (conversion 13); a list no program tested gives none.
import _program_confidence_bar as _B  # noqa: E402
lt_ans5, lt_test5 = C.ncl_lookup(lt_progs, lt_pages[:5], lt_own, lt_list(LT[:4] + ["Accounting"]),
                                 {"L%d" % i for i in range(5)})
cl5 = lt_test5["catalog_list"]
check(cl5["files_not_listed"] and not cl5["above_floor"] and cl5["recall"] == 0.8
      and cl5["score"] == int(round(100 * 0.8 * _B.sample_discount(5, C.NCL_MIN_TESTED))) and cl5["score"] < 80
      and lt_ans5["N2"].get("list_confidence") == cl5["score"],
      "a list tested on 5 programs (under the 10 minimum) gives absent_from_catalog_list, its recall 0.8 discounted "
      "by the small sample: %r" % cl5)
lt_ans6, lt_test6 = C.ncl_lookup(lt_progs, lt_pages[:5], {}, lt_list(LT[:4] + ["Accounting"]), set())
check(not lt_test6["catalog_list"]["files_not_listed"] and lt_test6["catalog_list"]["score"] is None
      and lt_ans6["N2"].get("why") != "absent_from_catalog_list",
      "a list no program tested gives no reason and no score: %r" % lt_test6["catalog_list"])
lt_ans3, lt_test3 = C.ncl_lookup(lt_progs, lt_pages[:9], lt_own, lt_list(LT + ["Accounting"]),
                                 {"L%d" % i for i in range(9)})
check(lt_test3["tested"] == 9 and lt_test3["hits"] == 9 and not lt_test3["searches"]
      and lt_ans3["N2"]["result"] != "not_searched" and lt_ans3["N2"].get("below_floor")
      and lt_test3["sample"] == 0.95,
      "fewer than NCL_MIN_TESTED (10) tested is a discount (S752, conversion 13): 9 of 9 is looked up, sample 0.95")
# The pages read are the catalog; the list is only its index (COBIx on #3300): a program the list lacks but a
# read page names is found, even where the list passes its own test.
lt_ans4, lt_test4 = C.ncl_lookup(lt_progs, lt_pages + [{"url": "https://c.edu/programs/welding/req",
                                                        "h1": "Welding - Associate in Science"}],
                                 lt_own, lt_list(LT + ["Accounting"]), {"L%d" % i for i in range(10)})
check(lt_test4["catalog_list"]["files_not_listed"] and lt_ans4["N2"]["result"] == "found"
      and lt_ans4["N2"]["page"]["url"] == "https://c.edu/programs/welding/req",
      "a program the catalog's list lacks is found on a read page that names it; the page search comes first: %r"
      % lt_ans4["N2"])
cd_ans, _ = C.ncl_lookup([_sk_prog("1", "Accounting", "A.S. Degree"), _sk_prog("2", "Welding", "A.S. Degree")],
                         [], {}, lt_list(["Accounting"]))
check(all(cd_ans[k]["result"] not in ("not_searched", "not_listed") and cd_ans[k].get("below_floor")
          and cd_ans[k].get("self_test_score") == 50 for k in ("1", "2")),
      "a college whose page self-test cannot run is looked up, unmeasured (50), never not_listed: %r" % cd_ans)
# A transfer degree's page names no A.S. beside it (Diablo Valley's 01512 and 30218, the #3300 review).
ece = C.ncl_page({"url": "https://dvc.example.edu/programs/ece/", "h1": "A.S. in Early Childhood Education for Transfer"})
check(ece["kinds"] == {"adt"} and C.ncl_match(ece, _sk_prog("1", "Early Childhood Education", "A.S. Degree")) is None
      and C.award_kinds_in("Biology for Transfer, Associate in Science") == {"adt"}
      and C.ncl_match(ece, _sk_prog("2", "Early Childhood Education", "A.S. T Degree")) is not None,
      "a transfer heading is the A.S.-T alone: a local A.S. never reads its page")
rcc = C.ncl_page({"url": "https://rccd.example.edu/catalog/iq/5852/6117/5911", "group": "codes:AS523",
                  "h1": "Business Administration: Accounting Concentration - Associate of Science Degree and Certificate "
                        "of Achievement - AS523/AS523C/CE523"})
rcc_as = _sk_prog("A1", "Business Administration: Accounting Concentration", "A.S. Degree")
rcc_coa = _sk_prog("C1", "Business Administration: Accounting Concentration", "Certificate of Achievement", ("ACCT 1",))
rcc_ans = C.ncl_answer(rcc_as, [rcc], {k: ["C1"] for k in rcc["keys"]}, [rcc_as, rcc_coa])
check(rcc_ans["result"] == "not_matched" and rcc_ans["why"].startswith("page_shared_by_awards"),
      "a page printing two awards, taken by one, is never given to the other: page_shared_by_awards: %r" % rcc_ans)
check(C.ncl_match(C.ncl_page({"url": "https://x.example.edu/p/q2/", "h1": "Management, A.S."}),
                  _sk_prog("1", "Hospitality: Management", "A.S. Degree")) is None,
      "a title with a colon matches on the whole title: Hospitality: Management never takes a bare Management page")
check(C.ncl_match(C.ncl_pages([{"url": "https://x.example.edu/p/q1/", "h1": "Test Accounting, A.S."}], "Test College")[0],
                  _sk_prog("1", "Accounting", "A.S. Degree")) is None
      and C.ncl_match(C.ncl_pages([{"url": "https://x.example.edu/p/q3/", "h1": "Accounting - Test, A.S."}],
                                  "Test College")[0], _sk_prog("1", "Accounting", "A.S. Degree")) is None
      and C.strip_college("Accounting - San Diego Mesa College, A.S.",
                          frozenset({"san", "diego", "mesa", "college"})) == "Accounting - A.S.",
      "the college's full name alone is set aside, as a segment of its own at a heading's start or end; a part of "
      "it (\"Test\" at Test College) never is")
check(C.ncl_listed_names({"catalog": [{"code": "A", "name": "A"}], "errors": ["skip 50: HTTP 500"]}) is None,
      "a catalog list the read did not finish is no basis")
# Acalog: every program is preview_program.php, told apart by poid; the print view is the same page.
EC = "http://catalog.elcamino.edu/preview_program.php?catoid=13&poid="
check(C.page_stem(EC + "3523&print") != C.page_stem(EC + "3548&print")
      and C.page_stem(EC + "3523&print") == C.page_stem(EC + "3523")
      and len(C.ncl_pages([{"url": EC + "3523&print", "h1": "Marketing, AS"},
                           {"url": EC + "3548&print", "h1": "Journalism, AA"}])) == 2,
      "an Acalog page's identity keeps its poid and folds the print view")
check(C.page_award_kinds({"url": EC + "3523&print", "h1": "Marketing, AS",
                          "title": "Degree & Certificate: Marketing, AS - El Camino College"}) == {"as"},
      "an Acalog page's award is its heading's, not the catalog's \"Degree & Certificate\" banner")
# The headings the second reader found carrying words a title lacks: each reads as its title.
for heading, title in (("Business Administration: General Business Concentration - Associate of Science Degree and "
                        "Certificate of Achievement - AS524/AS524C/CE524", "Business Administration: General Business"),
                       ("Accounting - A.S. Degree Major/Cert. Achievement (18 units or more)", "Accounting"),
                       ("Welding (COA)", "Welding"), ("Agribusiness AA499", "Agribusiness"),
                       ("Accounting, Associate of Science - Major #2010", "Accounting"),
                       ("Psychology for Transfer", "Psychology"), ("Sociology ADT CalGETC", "Sociology"),
                       ("Basic Skills (Noncredit)", "Basic Skills"),
                       ("Biology - Formerly Life Science Degree, Associate of Science", "Biology"),
                       ("ENGLISH AS A SECOND LANGUAGE", "English as a Second Language"),
                       ("Business Administration 2.0, A.S.-T", "Business Administration 2.0")):
    check(C.ncl_words(heading) == C.ncl_words(title), "%r reads as %r: %r" % (heading, title, C.ncl_words(heading)))
# Round three of the #3300 review: a found needs the whole title both ways; landing, department, archived and
# past-year pages are no program's page; the transfer forms ADT and A.S.T. read as the A.S.-T.
check(C.ncl_match(C.ncl_page({"url": "https://x.example.edu/p/q4", "h1": "Computer Information Systems Security, A.S."}),
                  _sk_prog("1", "Computer Information Systems", "A.S. Degree")) is None
      and C.ncl_match(C.ncl_page({"url": "https://x.example.edu/p/q5", "h1": "Marketing Management, A.S."}),
                      _sk_prog("2", "Marketing", "A.S. Degree")) is None
      and C.ncl_match(C.ncl_page({"url": "https://x.example.edu/p/q6", "h1": "Marketing, A.S."}),
                      _sk_prog("3", "Marketing", "A.S. Degree")) is not None,
      "a page's heading must be the whole title both ways: Computer Information Systems Security is not Computer "
      "Information Systems, Marketing Management is not Marketing")
check(C.award_kinds_in("Sociology ADT CalGETC") == {"adt"} and C.award_kinds_in("Biology - A.S.T.") == {"adt"}
      and C.ncl_words("Biology - A.S.T.") == C.ncl_words("Biology"),
      "ADT and A.S.T. are the transfer degree, and read as decoration beside the title")
MS = "https://catalog.mtsac.example.edu/programs/programsaz/"
land = {f["pg"]["url"]: f for f in C.ncl_pages([
    {"url": MS + "accounting/", "h1": "Accounting"},
    {"url": MS + "accounting/accounting-degree/", "h1": "Accounting, A.S."},
    {"url": MS + "nursing/", "h1": "Nursing Degrees and Certificates"},
    {"url": "https://napa.example.edu/areas-of-study/ethnic-studies/", "h1": "Ethnic Studies",
     "got": {"links": [{"href": "https://napa.example.edu/areas-of-study/ethnic-studies/ethnic-studies-aa/"},
                       {"href": "https://napa.example.edu/areas-of-study/ethnic-studies/chicano-studies-aa/"}]}},
    {"url": "https://napa.example.edu/areas-of-study/ethnic-studies/ethnic-studies-aa/", "h1": "Ethnic Studies, A.A."},
    {"url": "https://napa.example.edu/areas-of-study/ethnic-studies/chicano-studies-aa/", "h1": "Chicano Studies, A.A."},
    {"url": "https://x.example.edu/archive/biology-as/", "h1": "Biology, A.S."},
    {"url": "https://x.example.edu/catalog/2024-2025/programs/chemistry-as/", "h1": "Chemistry, A.S."},
    {"url": "https://x.example.edu/catalog/2026-2027/programs/physics-as/", "h1": "Physics, A.S."},
], "Example College", "2026-2027")}
check([u for u, f in land.items() if not f["program_page"]] == [
      MS + "accounting/", MS + "nursing/", "https://napa.example.edu/areas-of-study/ethnic-studies/",
      "https://x.example.edu/archive/biology-as/", "https://x.example.edu/catalog/2024-2025/programs/chemistry-as/"],
      "landing pages (a parent of another page read, a plural heading, an areas-of-study page linking two program "
      "pages read), an archived copy and a past catalog year are refused; the program pages stand: %r"
      % {u: f.get("refused") for u, f in land.items()})
check(C.ncl_match(land[MS + "accounting/accounting-degree/"], _sk_prog("1", "Accounting", "A.S. Degree")) is not None
      and C.ncl_match(land[MS + "accounting/"], _sk_prog("1", "Accounting", "A.S. Degree")) is None,
      "Accounting A.S. reads its degree page, never the department page above it")
check(C.ncl_match(C.ncl_page({"url": "https://catalog.mtsac.edu/programs/programsaz/accounting/accounting-certificate/",
                              "h1": "Accounting"}), _sk_prog("1", "Accounting", "A.S. Degree")) is None,
      "an address that says certificate is no degree's page (Mt. San Antonio)")
check(C.page_award_kinds({"url": SK + "programs/accounting-as.php"}) == {"as"}
      and C.page_award_kinds({"url": SK + "programs/user-experience-design-ca.php"}) == {"coa"}
      and C.slug_awards(SK + "programs/accounting-as.php") == set(),
      "the lookup reads an award from an address with its extension set aside; SLUG_AWARD stays as it was")

# ── The sanctioned HTML read stops at a bot check (S683; Sam on #3510, comment 6988133754) ──
# Southwestern's and NOCE's 2026-27 catalogs are CourseLeaf sites behind the AWS WAF. COBIx: "CourseLeaf hosts
# behind the AWS WAF often still serve their pages to an ordinary page read"; Sam: never script around a WAF or a
# bot check, never ignore robots.txt. AWS WAF's challenge answers 202 with x-amzn-waf-action: challenge and a page
# that renders nothing, which classify_access reads as ok: before S683 a challenged sitemap parsed as listing no
# pages, and a challenged program page read as a page naming no course, so its program filed not_found, absent
# from the catalog. Below: a challenge reads as refused, the read stops there, nothing past it loads, the capture
# is never extracted, and a page the browser read gets after the WAF's header still reads.
import _program_source_census as CEN  # noqa: E402

# The fixture host is a stand-in, never listed in kb/reference/blocked_hosts.json: the real catalog.swccd.edu is listed
# (#4446), so the census skips it before robots.txt and these challenge checks would never run (Courses, 2026-12-09).
SW_ROOT = "https://catalog.waf-fixture.example.edu/"
SW_PAGE = {k: SW_ROOT + "associate-degree-certificate-programs/" + v for k, v in
           (("arch", "architecture/as-architecture-technology/"), ("acct", "accounting/as-accounting/"),
            ("biol", "biology/as-biology/"))}
SW_PROGS = [{"control_number": cn, "title": t, "award": "A.S. Degree", "status": "Active", "shape": "degree",
             "load_id": None, "closed_list": [{"code": c} for c in codes]}
            for cn, t, codes in (("05372", "Architecture Technology", ("ARCH 100", "ARCH 110")),
                                 ("05374", "Accounting", ("ACCT 101", "ACCT 102")),
                                 ("05380", "Biology", ("BIOL 100", "BIOL 101")))]
# The shape AWS WAF serves in place of a page: a script from its token host and an empty body.
WAF_PAGE = ("<html><head><script src=\"https://5e2a.token.awswaf.com/5e2a/challenge.js\"></script></head>"
            "<body><noscript>JavaScript is disabled</noscript></body></html>")
WAF_HDR = {"x-amzn-waf-action": "challenge", "content-type": "text/html"}


def _sw_page(key, title, codes):
    body = "%s\nProgram Requirements\n%s\nTotal Units 60\n%s" % (title, "\n".join("%s Course %d 3" % (c, i)
                                                                           for i, c in enumerate(codes)), "x" * 300)
    return {"status": 200, "access": "ok", "title": title + " | Southwestern College Catalog", "h1": title,
            "body": body, "content": body, "links": [], "content_type": "text/html"}


SW_OK = {SW_PAGE["arch"]: _sw_page("arch", "Architecture Technology, A.S.", ("ARCH 100", "ARCH 110")),
         SW_PAGE["acct"]: _sw_page("acct", "Accounting, A.S.", ("ACCT 101", "ACCT 102")),
         SW_PAGE["biol"]: _sw_page("biol", "Biology, A.S.", ("BIOL 100", "BIOL 101"))}
SW_CHALLENGE = {"status": 202, "access": "ok", "title": "", "h1": "", "body": "JavaScript is disabled",
                "links": [], "waf": "x-amzn-waf-action: challenge", "content_type": "text/html"}
SW_FRONT = {"status": 200, "access": "ok", "title": "Programs A-Z | Southwestern College Catalog", "h1": "Programs A-Z",
            "body": "Programs A-Z", "links": [{"text": t, "href": SW_PAGE[k]} for k, t in
                                              (("arch", "Architecture Technology"), ("acct", "Accounting"),
                                               ("biol", "Biology"))]}


class _SwResp:
    def __init__(self, status, headers, text):
        self.status, self.headers, self._text, self.ok = status, headers, text, 200 <= status < 300

    def text(self):
        return self._text


class _SwRequest:
    def __init__(self, answers):
        self.answers, self.asked = answers, []

    def get(self, url, timeout=None):
        self.asked.append(url)
        return self.answers.get(url) or _SwResp(404, {}, "")


class _SwReader:
    """The census Reader's surface with no browser: robots first, then the page as the browser rendered it."""

    def __init__(self, pages, sitemap, robots=""):
        self.delay, self.loads, self.pages, self.robots, self.loaded = 0, 0, pages, robots, []
        self.request, self.page = _SwRequest({SW_ROOT + "sitemap.xml": sitemap}), self

    def _robots_for(self, url):
        return self.robots

    def load(self, url):
        if not CEN.robots_allows(self.robots, url):
            return {"url": url, "access": "robots_disallow", "status": None}
        self.loads += 1
        self.loaded.append(url)
        return dict(self.pages.get(url) or {"status": 404, "access": "not_found", "title": ""}, url=url, final_url=url)

    def evaluate(self, js):
        return {}

    def wait_for_timeout(self, ms):
        pass


def _sw_sitemap(*keys):
    return _SwResp(200, {"content-type": "application/xml"}, "<urlset>%s</urlset>" % "".join(
        "<url><loc>%s</loc></url>" % SW_PAGE[k] for k in keys))


def run_sw_capture(reader):
    searched = []
    saved = (C.college_programs, P.fetch_registry, C.hand_filed, P.open_reader, C.host_registry_urls, P.locate_html,
             C.COLLEGE_DIR, os.environ.get("CAPTURE_ROUTE"))
    with tempfile.TemporaryDirectory() as td:
        C.college_programs = lambda college: [dict(p) for p in SW_PROGS]
        P.fetch_registry = lambda college: {"catalog_url": SW_ROOT, "catalog_platform": "courseleaf",
                                            "catalog_year": "2026-2027"}
        C.hand_filed = lambda college: None
        P.open_reader = lambda delay: (_CapClose(), _CapClose(), reader)
        C.host_registry_urls = lambda start: [SW_ROOT]
        P.locate_html = lambda *a, **k: searched.append(a[1]) or {"best": None}
        C.COLLEGE_DIR = os.path.join(td, "colleges")
        os.makedirs(C.COLLEGE_DIR)
        os.environ.pop("CAPTURE_ROUTE", None)
        out = os.path.join(td, "out")
        try:
            code = C.capture("Southwestern College", out)
            with open(os.path.join(out, "capture.json")) as fh:
                rep = json.load(fh)
            methods = {}
            for name in os.listdir(os.path.join(out, "sources")):
                with open(os.path.join(out, "sources", name)) as fh:
                    rec = json.load(fh)
                methods[rec["control_number"]] = rec["method"]
            partial = C.reread_capture(out)
        finally:
            (C.college_programs, P.fetch_registry, C.hand_filed, P.open_reader, C.host_registry_urls, P.locate_html,
             C.COLLEGE_DIR, env) = saved
            if env is not None:
                os.environ["CAPTURE_ROUTE"] = env
    return code, rep, methods, partial, searched


check(CEN.challenge_header({"x-amzn-waf-action": "challenge"}) == "x-amzn-waf-action: challenge"
      and CEN.challenge_header({"x-amzn-waf-action": "CAPTCHA "}) == "x-amzn-waf-action: captcha"
      and CEN.challenge_header({"cf-mitigated": "challenge"}) == "cf-mitigated: challenge"
      and CEN.challenge_header({"x-amzn-waf-action": "allow"}) is None and CEN.challenge_header({}) is None
      and CEN.challenge_header(None) is None,
      "a WAF's challenge is read from its own header, and only a challenge or captcha value counts")
check(P.is_challenge(SW_CHALLENGE) and CEN.classify_access(202, "") == "ok"
      and not P.is_challenge(dict(SW_OK[SW_PAGE["arch"]], waf="x-amzn-waf-action: challenge")),
      "a WAF's header on a page that rendered nothing is a challenge; on a page the browser read got in full, it reads")

# 1. The sitemap is challenged; the front page reads; the second program page is challenged.
rd = _SwReader(dict(SW_OK, **{SW_ROOT: SW_FRONT, SW_PAGE["acct"]: SW_CHALLENGE}), _SwResp(202, WAF_HDR, WAF_PAGE))
code, rep, methods, partial, searched = run_sw_capture(rd)
check(code == 0 and rep["sitemap"]["listed"] == 0 and rep["sitemap"]["challenged"]
      and "x-amzn-waf-action: challenge" in rep["sitemap"]["challenged"][0],
      "a challenged sitemap is recorded as challenged, never as a sitemap listing nothing: %s" % rep.get("sitemap"))
check((rep.get("site_challenge") or {}).get("stopped_at") == SW_PAGE["acct"]
      and SW_PAGE["biol"] not in rd.loaded and not searched,
      "the read stops at the first challenged page: nothing past it loads, and no link search runs: %s %s"
      % (rep.get("site_challenge"), rd.loaded))
check(methods.get("05374") == "page_challenged" and methods.get("05380") == "page_challenged"
      and "not_found" not in methods.values(),
      "a program whose page the challenge kept unread is refused, never absent from the catalog: %s" % methods)
check(methods.get("05372") == "sitemap_page", "a page read before the challenge keeps its program: %s" % methods)
check(partial, "a capture a bot check stopped is partial: never extracted or reconciled")

# 2. The sitemap reads; the first program page is challenged.
rd = _SwReader(dict(SW_OK, **{SW_PAGE["arch"]: SW_CHALLENGE}), _sw_sitemap("arch", "acct", "biol"))
code, rep, methods, partial, searched = run_sw_capture(rd)
check(rd.loaded == [SW_PAGE["arch"]] and set(methods.values()) == {"page_challenged"} and partial,
      "a challenge on the first program page stops the read at one load: %s %s" % (rd.loaded, methods))

# 3. The browser read gets each page after the WAF's header: the read completes and nothing is refused.
seen_ok = {u: dict(g, waf="x-amzn-waf-action: challenge") for u, g in SW_OK.items()}
rd = _SwReader(seen_ok, _sw_sitemap("arch", "acct", "biol"))
code, rep, methods, partial, searched = run_sw_capture(rd)
check(not rep.get("site_challenge") and not partial and "page_challenged" not in methods.values()
      and len(rd.loaded) == 3,
      "pages the ordinary browser read renders in full read as pages: %s %s" % (methods, rd.loaded))

# 4. robots.txt refuses the catalog: no sitemap request and no page load.
rd = _SwReader(dict(SW_OK, **{SW_ROOT: SW_FRONT}), _sw_sitemap("arch", "acct", "biol"), robots="User-agent: *\nDisallow: /\n")
code, rep, methods, partial, searched = run_sw_capture(rd)
check(not rd.request.asked and not rd.loaded and rep["sitemap"]["refused"],
      "robots.txt is honored: no request and no load past it: %s %s" % (rd.request.asked, rd.loaded))

# Ordinary CDN and WAF headers that name no challenge (second reader on #3536, finding 3).
check(all(CEN.challenge_header(h) is None for h in ({"cf-ray": "8f1a2b3c4d5e6f70-LAX"}, {"server": "cloudflare"},
                                                     {"x-amz-cf-id": "Zx9_abc=="}, {"waf-action": "allow"},
                                                     {"cf-mitigated": "block"})),
      "cf-ray, server: cloudflare, x-amz-cf-id, waf-action: allow and cf-mitigated: block name no challenge")

# 5. The census Reader's own robots read (finding 1). catalog.swccd.edu challenged robots.txt itself (scout of
# 2026-11-12: 202, empty, x-amzn-waf-action: challenge), and robots_allows reads such a page, '' or None as
# allowing everything. A challenged robots.txt leaves the rules unknown: every load on the host is refused.
check(CEN.robots_allows(WAF_PAGE, SW_PAGE["arch"]) and CEN.robots_allows(None, SW_PAGE["arch"])
      and not CEN.robots_allows(CEN.ROBOTS_CHALLENGED, SW_PAGE["arch"])
      and not CEN.robots_allows(CEN.ROBOTS_CHALLENGED, SW_ROOT + "sitemap.xml"),
      "the rules held for a challenged robots.txt refuse every path, where the challenge page itself refused none")


class _NoBrowser:
    def __init__(self):
        self.opened = []

    def goto(self, url, **k):
        self.opened.append(url)
        raise AssertionError("no page loads on a host whose robots.txt is unknown")


def _census_reader(robots_resp, sitemap=None):
    answers = {SW_ROOT + "robots.txt": robots_resp}
    if sitemap is not None:
        answers[SW_ROOT + "sitemap.xml"] = sitemap
    req = _SwRequest(answers)
    return CEN.Reader(_NoBrowser(), req, 0), req


rd, req = _census_reader(_SwResp(202, WAF_HDR, ""))
got = rd.load(SW_PAGE["arch"])
check(rd._robots_for(SW_PAGE["acct"]) == CEN.ROBOTS_CHALLENGED and got["access"] == "challenge"
      and got.get("waf") == "robots.txt: challenge" and not rd.page.opened and rd.loads == 0
      and req.asked == [SW_ROOT + "robots.txt"],
      "a WAF's answer to robots.txt files the host's every load as a challenge, asks robots.txt once, opens nothing: %s %s"
      % (got, req.asked))
rd, req = _census_reader(_SwResp(202, WAF_HDR, ""), _sw_sitemap("arch", "acct", "biol"))
code, rep, methods, partial, searched = run_sw_capture(rd)
check(SW_ROOT + "sitemap.xml" not in req.asked and rep["sitemap"]["challenged"] and not rd.page.opened
      and rep.get("site_challenge") and set(methods.values()) == {"page_challenged"} and partial and not searched,
      "a capture on that host asks no sitemap, opens no page, and files every program refused: %s %s %s"
      % (req.asked, rep.get("sitemap"), methods))
for resp, rules in ((_SwResp(200, {"content-type": "text/plain"}, "User-agent: *\nDisallow: /private/\n"),
                     "User-agent: *\nDisallow: /private/\n"),
                    (_SwResp(404, {}, "Not found"), None)):
    rd, req = _census_reader(resp)
    held = rd._robots_for(SW_PAGE["arch"])
    check(held == rules and CEN.robots_allows(held, SW_PAGE["arch"])
          and CEN.robots_allows(held, SW_ROOT + "private/x") == (rules is None),
          "an ordinary robots.txt answer (HTTP %s) reads exactly as before: %r" % (resp.status, held))

# Finding 2: the listing stops at its first challenge, a nested sitemap or a hub page.
IDX_SW = "<sitemapindex>%s</sitemapindex>" % "".join("<sitemap><loc>%s%s.xml</loc></sitemap>" % (SW_ROOT, n)
                                                     for n in ("a", "b", "c"))
rd = _SwReader({}, _SwResp(200, {}, IDX_SW))
rd.request.answers[SW_ROOT + "a.xml"] = _SwResp(202, WAF_HDR, WAF_PAGE)
sm = C.read_sitemap(rd, SW_ROOT)
check(rd.request.asked == [SW_ROOT + "sitemap.xml", SW_ROOT + "a.xml"] and len(sm["challenged"]) == 1,
      "no nested sitemap is asked after the first challenged one: %s" % rd.request.asked)
HUBS = [("Degrees and Certificates", SW_ROOT + "degrees/"), ("Programs of Study", SW_ROOT + "programs/"),
        ("Certificate Programs", SW_ROOT + "certificates/")]
front = dict(SW_FRONT, links=[{"text": t, "href": h} for t, h in HUBS])
rd = _SwReader({SW_ROOT: front, HUBS[0][1]: SW_CHALLENGE, HUBS[1][1]: SW_FRONT, HUBS[2][1]: SW_FRONT}, None)
C.index_links(rd, SW_ROOT, {}, [])
check(rd.loaded == [SW_ROOT, HUBS[0][1]], "no hub page loads after the first challenged one: %s" % rd.loaded)

if failures:
    print("FAIL: %d" % len(failures))
    for f in failures:
        print("  -", f)
    sys.exit(1)
print("ok: program requirements college pass (%d checks)" % checks[0])
