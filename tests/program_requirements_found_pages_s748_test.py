#!/usr/bin/env python3
"""S748: the capture files the catalog lookup's found page as a no-closed-list program's source, where its college
opts in, with its self-recall against an oracle the rule does not see.

    python3 tests/program_requirements_found_pages_s748_test.py

WHY. 1,098 programs at site-read colleges have no course list in the Program Course File. Since S652 the capture
looks each one up in the catalog by title and award and files the answer beside method no_closed_list, with no
source and no text, so nothing ever reads the page: Skyline's capture 45798037585 found the own page of 55 such
programs, and 194 Active programs at 14 colleges have a found page on the filed captures. S652 left the reading
for a later slice.

THE CHANGE (kb/_program_requirements_college.py, kb/_program_requirements_extract.py).
  * ncl_reads_found(college, recall): since S752 (Sam, 2026-11-28, r-no-hard-gates-confidence-bars-sam-2026-11-28,
    conversion 4) true at every college. The opt-in (S748's key, S750's "read_found_pages" map) and its floor are
    gone; the recall the capture measures on its own pages goes on each found record's confidence bar
    (tests/program_requirements_found_pages_s750_test.py pins the measurement, the function's version 13, the scorer
    at zero listed courses, and the page filed where one page has two addresses).
  * ncl_found_source(): the found page as a source record, method catalog_lookup, the page's text read with every
    tab, only where the reader's own page checks keep it (RC.site_page: rules B, C and A).
  * ncl_filed(): what capture() files for a looked-up program; with the flag off, the record it filed before.
  * X.sendable(): the extraction's bar. A catalog_lookup source has no listed codes to cover, so it is sent on its
    method; every other source reads as before.

Pinned here:
  1. ON at every college (S752): no opt-in map or reader remains, ncl_reads_found() is true for every filed
     college, and ncl_filed() with the flag off (a caller's own choice) returns the record as S652 filed it.
  2. The fixture, Skyline's Accounting A.S. 05809 as its filed answer names its page: filed with the flag on, with
     the text and the marks a reader of the source needs. Refused, each with its reason: a program that has a
     closed list, an answer that is not found, a page the capture did not read, a page read twice with two
     texts (S750: one address read twice with one text is one page), a course-descriptions page (rule B), a heading
     without the award and a page that prints another title (rule A), a page with no text. A refused page leaves the
     no_closed_list record, with why, and is not sent.
  3. The bar: over every filed source in the repo sendable() equals the bar as it was (a share of at least
     MIN_COVERAGE). Until S754 none carried the new method; since Golden West's four (run 46235193055) each filed
     source that carries it lists no course, names the page the lookup found, and its record carries the no-list gap.
  4. THE SELF-RECALL (the S652 review rule). Subjects: every closed-list program whose filed record passes as the
     live table counts it, at every college whose capture searched. Each is looked up as if it had no list, the
     other programs keeping their pages. THE ORACLE IS INDEPENDENT OF THE RULE: the page the passing record was
     read from was chosen by the closed-list search on the share of the state's listed course codes it prints, and
     the record then placed every listed course and added to the printed total. The lookup reads none of that: it
     reads the page's heading, title and address against the program's title and award. Right: the lookup finds
     that page. Wrong: it finds another page. Counted a second time with rule A's heading test on the found page's
     heading lines (what the committed files hold of RC.site_page), and a third time with no page claimed by any
     other program, the harder setting (one wrong there, San Bernardino Valley 22830, named below). Limits, said plainly: the pages are the ones some program was filed on
     (a page no program holds is not committed). A Coursedog tab is rebuilt as the capture read it (as_read, S754:
     its heading is the catalog's own name for the tab's code, through C.cd_page()); until then Glendale's and
     Merced's tabs read as nameless and counted as not found. Each Coursedog college is held to the floor by itself.
     Each capture's own self-test, run on every page it read, is filed in its capture.json.
  5. The fourteen colleges with a found page, their Active programs, and the estimator's price.

MUTATIONS (run in memory 2026-11-28, nothing on disk changed; each goes red):
  the flag dropped (ncl_asks_found always true): section 1, 1 check. The change reverted (ncl_filed files nothing):
  section 2, 2 checks. Rules B, C and A dropped: section 2, 5 checks. The bar as it was (sendable ignores the
  method): 2 checks; the bar dropped (sendable always true): 4 checks. The title match loosened (NCL_OWN 0.5) and
  the award match dropped: section 4's count of right answers, 1,738 and 1,267 against 1,916. Said plainly: those
  two go red on the right count and not on a wrong answer, because the lookup's one-page, one-program rule turns
  every extra match into no answer; the wrong counts stay 0 under both.
  S754, run in memory 2026-11-29 on the land's tree (2483 right of 2750): as_read() returning the filed page, or
  C.cd_page() dropping the program's name from the heading: 2195 right, under the floor, 2 checks (the right count
  and the Coursedog colleges' own). The lookup refusing every page that carries a Coursedog code: 2187 right, the
  same 2. Merced's tabs alone left nameless: 2349 right, inside the band and over the floor, and the Coursedog
  check alone goes red. The title match loosened (NCL_OWN 0.5): 2252 right, the right count, wrong still 0.
Pure stdlib.
"""
import collections
import copy
import glob
import json
import os
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_requirements_college as C  # noqa: E402
import _program_requirements_extract as X  # noqa: E402
import _program_requirements_reconcile as R  # noqa: E402
import _program_requirements_score as S  # noqa: E402
import _program_requirements_wave as W  # noqa: E402
import _reader_page_checks as RC  # noqa: E402

FAILS, N = [], [0]
BASE = os.path.join(ROOT, "kb", "program_requirements_college")
# The recall's figures at the last pin. A later capture moves them a little; wrong stays 0. First pinned 2026-11-28
# (17 colleges searched: 2295 tested, 1916 right; 14 colleges with 194 found pages). Pinned again 2026-11-29 (S754)
# after the stale rereads filed Golden West's and San Diego Miramar's fresh captures, each with its self-test: 20
# colleges searched, and Miramar's 116 tested alone passed the band. Pin again when a land joins more captures.
# Pinned once more the same day for the night's land (S754, claude/s754-land: Taft's, Merced's, Los Medanos's,
# Lemoore's, Feather River's and Cabrillo's captures joined): 22 colleges searched, 2750 tested. Merced's 148 are
# Coursedog tabs, which the rebuild read no name on (as_read): with them counted not found the recall stood at 2195
# of 2750, 79.8%, under the floor; with each tab read as the capture read it, 2483 of 2750, 90.3%.
# Pinned again 2026-11-30 for the S757 night's land (claude/s757n-land: the captures of the page finder, the lookup
# and the stale rereads at fifteen colleges joined): 26 colleges searched, 3092 tested, 2736 right (88.5%); 30
# colleges hold 358 Active no-closed-list programs with a found page.
# Pinned again 2026-11-30 for S758's seven falses (claude/s758-seven-falses: Crafton Hills' and Orange Coast's
# fresh captures, 46470831286 and 46470835591, and their paid reads joined): 28 colleges searched, 3391 tested, 3004
# right (88.6%), wrong 0; 33 colleges hold 402 Active no-closed-list programs with a found page.
# Pinned again 2026-12-01 for S759's lookup land (claude/s759-lookup-land: the fresh captures of Mt. San Antonio,
# Butte, Rio Hondo, Victor Valley, Fresno City and Norco, each with the lookup on, and their paid reads joined): 29
# colleges searched, 3533 tested, 3133 right (88.7%), wrong 0; 39 colleges hold 456 Active no-closed-list programs
# with a found page.
# Pinned again 2026-12-02 for the S763 night's land (claude/s763n-land: the lookup captures and paid reads of
# Ventura, Fullerton, Riverside City and Moorpark, and Modesto's and Cerritos's census reads joined): 29 colleges
# searched, 3534 tested, 3134 right (88.7%), wrong 0; 46 colleges hold 481 Active no-closed-list programs with a
# found page. Hartnell's, Citrus's and Moreno Valley's captures of the same night were held back: rule A's heading
# test kept 3234 of 3441 right pages (94.0%, under the 0.95 floor below).
# Pinned again 2026-12-02 for S764's land of those three (claude/s764-land-held-three), after #4084 taught rule A
# "ADT in", a trailing program code and a Coursedog award code: 32 colleges searched, 3915 tested, 3441 right
# (87.9%), wrong 0; rule A keeps 3311 of the 3441 (96.2%) and files no wrong one; 49 colleges hold 491 Active
# no-closed-list programs with a found page.
# Pinned again 2026-12-03 for the S768n land of item 1's paid reads at six colleges (Bakersfield, Victor Valley, Napa
# Valley, Cabrillo, Fresno City, Allan Hancock; claude/s768n-item1-land): Bakersfield joins the colleges searched, so
# 33 colleges, 4141 tested, 3653 right (88.2%), wrong 0; rule A keeps 3522 of the 3653 (96.4%) and files no wrong one;
# 50 colleges hold 496 Active no-closed-list programs with a found page.
# Pinned again 2026-12-04 for the S773n land of item 1's paid reads at six more colleges (Mt. San Antonio, Santa Ana,
# San Diego City, Foothill, Moreno Valley, Orange Coast; claude/s773n-item1-land): Orange Coast and San Diego City join
# the colleges searched, so 35 colleges, 4644 tested, 4121 right (88.7%), wrong 0; rule A keeps 3919 of the 4121
# (95.1%, over the 0.95 floor) and files no wrong one. San Diego City is the low one: rule A keeps 84 of its 152 right
# pages (hunt row hunt-programs-rulea-san-diego-city). 52 colleges hold 506 Active no-closed-list programs with a found
# page.
# Pinned again 2026-12-04 for the S773n 08:12Z land (Laney, Antelope Valley, College of the Sequoias, Las Positas and
# Mission's reread; claude/s773n-item1-land2): Antelope Valley, Laney and Las Positas join the colleges searched, so 38
# colleges, 5111 tested, 4552 right (89.1%); one answer differs from its oracle, Antelope Valley 16468, named below
# (ORACLE_ON_SIBLING: the filed record is the one on a sibling's page); rule A keeps 4328 of the 4552 (95.1%, over the
# 0.95 floor). College of the Redwoods's five records are held out of this land: with them rule A keeps 4370 of 4616
# (94.7%), under the floor (hunt row hunt-programs-rulea-redwoods-held-land). 54 colleges hold 514 Active
# no-closed-list programs with a found page.
# Pinned again 2026-12-04 for the S773n 11:12Z land (De Anza's 4 new records and its 27 reread, Palomar's 3 and its one
# reread, College of the Redwoods's 5; claude/s773n-item1-land3): the three join the colleges searched, so 41 colleges,
# 5656 tested, 4902 right (86.7%; Palomar's lookup finds 101 of its 257 passing records' pages and De Anza's 185 of
# 222); the one answer that differs from its oracle is still Antelope Valley 16468. Rule A keeps 4765 of the 4902
# (97.2%): #4175 taught it San Diego CCD's heading tail (": City", ": Miramar"), which lifted San Diego City to 152 of
# 152 and San Diego Miramar to 108 of 108 and brought the Redwoods records, held out of #4171 at 94.7%, over the 0.95
# floor. Redwoods itself still keeps 42 of 64 (its eLumen headings print no award) and Mission 63 of 84 (a trailing
# "CC"): hunt row hunt-programs-rulea-heading-forms. 57 colleges hold 520 Active no-closed-list programs with a found
# page.
# Pinned again 2026-12-06 for the S776n land of Monterey Peninsula's fresh capture and its three first reads (32361,
# 39356, 45482; claude/s776n-read-monterey-peninsula, read 47643034868): the capture carries the lookup, so Monterey
# Peninsula joins the colleges searched (42 colleges), 5845 tested, 5085 right (87.0%); the one answer that differs
# from its oracle is still Antelope Valley 16468. Rule A keeps 4936 of the 5085 (97.1%). The harder setting gains a
# third, Monterey Peninsula 36656 (OPEN_WRONG below).
# Pinned again 2026-12-12 for the S796n land of San Diego Mesa's fresh capture and its 8 looked-up first reads
# (claude/s796n-read-sdmesa, capture 48296571260, read 48946604660): the capture carries the lookup, where the one it
# replaces (2026-10-12) did not, so San Diego Mesa joins the colleges searched (44 colleges; main read 43 colleges,
# 5946 tested, 5175 right just before), 6119 tested, 5327 right (87.1%); the one answer that differs from its oracle
# is still Antelope Valley 16468, and the harder setting's wrong answers are still 4. Rule A keeps 5177 of the 5327
# (97.2%).
# Pinned again 2026-12-12 for the S796n land of Coalinga's first capture with the lookup, its 2 looked-up first reads
# and 8 rereads (claude/s796n-lookup-coalinga, capture 48956794219, read 48957742118): Coalinga joins the colleges
# searched (45 colleges), 6174 tested, 5373 right (87.0%); the one answer that differs from its oracle in a capture is
# still Antelope Valley 16468. With no page claimed two more differ, Coalinga 15643 and 20338, whose filed records sit
# on each other's page (ORACLE_ON_SIBLING below). Rule A keeps 5180 of the 5373 (96.4%). 61 colleges hold 534 Active
# no-closed-list programs with a found page (main read 60 and 532 just before).
PINNED = "2026-12-12, S796n land of Coalinga's first capture with the lookup, 2 first reads and 8 rereads"
TESTED, RIGHT, BAND = 6174, 5373, 150
FOUND_COLLEGES, FOUND_ACTIVE = 61, 534


def check(ok, what):
    N[0] += 1
    print(("ok   " if ok else "FAIL ") + what)
    if not ok:
        FAILS.append(what)


def load(*parts):
    with open(os.path.join(BASE, *parts), encoding="utf-8") as fh:
        return json.load(fh)


FOLDERS = sorted(glob.glob(os.path.join(BASE, "*", "")))


def as_read(cap, so):
    """A filed source's page as the capture read it. A Coursedog tab's own title names only its code and its
    heading is the college's name, so capture() reads the tab through C.cd_page(): its heading is the program's
    name in the catalog's own search (capture.json coursedog.catalog, by the code the tab's address carries) with
    its award words. sources.json keeps the tab's raw title and heading, so until S754 the recall read no name on
    any Coursedog tab and counted every one as not found: Glendale 8 right of 165 and Merced 0 of 148, where the
    two captures' own self-tests, on the pages as read, find 232 of 237 and 152 of 165. This rebuilds the tab
    with C.cd_page() itself. The catalog's control number for the code is never passed: the lookup reads names.
    Every other page is the filed address, title and heading, as before."""
    page = {"url": so["url"], "title": so.get("title"), "h1": so.get("h1")}
    cd = cap.get("coursedog") or {}
    base = (cd.get("root") or "").rstrip("/") + "/programs/"
    if not cd.get("catalog") or not so["url"].startswith(base):
        return page
    code = urllib.parse.unquote(so["url"][len(base):].split("?", 1)[0].split("/", 1)[0])
    name = {e.get("code"): e.get("name") for e in cd["catalog"]}.get(code)
    if not name:
        return page
    read = C.cd_page({"final_url": so["url"], "title": so.get("title")}, {"name": name, "code": code})
    return {k: read[k] for k in ("url", "title", "h1", "code", "code_kind")}

# ── 1. on at every college ────────────────────────────────────────────────────────────────────────
# S752 (Sam, 2026-11-28, r-no-hard-gates-confidence-bars-sam-2026-11-28), conversion 4: the found pages are filed
# at every college; the opt-in map and its gate are gone, and the measured recall goes on the bar.
print("1. on at every college (S752)")
STEPS = R.load_steps()
with open(R.STEPS, encoding="utf-8") as fh:
    WHOLE_STEPS = json.load(fh)
check("read_found_pages" not in WHOLE_STEPS and not any(isinstance(e, dict) and "read_found_pages" in e
                                                        for e in STEPS.values())
      and not hasattr(C, "ncl_asking") and not hasattr(C, "ncl_asks_found") and not hasattr(C, "NCL_READ_KEY"),
      "no opt-in remains: the reconcile file has no read_found_pages map, no entry carries one, and its readers are gone")
colleges = []
for folder in FOLDERS:
    try:
        colleges.append(load(os.path.basename(os.path.dirname(folder)), "capture.json").get("college"))
    except (OSError, ValueError):
        pass
check(len(colleges) >= 100 and all(C.ncl_reads_found(c, None) for c in colleges),
      "ncl_reads_found() is true for each of the %d filed colleges, whatever the recall" % len(colleges))
check(C.NCL_FOUND_METHOD == X.NO_LIST_METHOD == "catalog_lookup", "the capture and the extraction name one method")

# ── 2. the fixture ────────────────────────────────────────────────────────────────────────────────
print("2. Skyline's Accounting A.S. 05809 on its found page")
SKY = "Skyline College"
src = {s["control_number"]: s for s in load("skyline", "sources.json")}
filed = src["05809"]
ANSWER = filed["catalog_lookup"]
# Until S759 the filed capture found the page and filed no source for it (method no_closed_list). The fresh read of
# 2026-12-01 (run 46590587809) files the found page as the source, which is what this fixture models below.
check(filed["method"] == "catalog_lookup" and filed["source"]["url"] == ANSWER["page"]["url"] and not filed.get("listed")
      and ANSWER["result"] == "found" and ANSWER["page"]["url"].endswith("/programs/accounting-as.php"),
      "the filed capture found 05809's page and files it as the source, with no listed course")
PROG = {"control_number": "05809", "title": filed["title"], "award": filed["award"], "shape": filed["shape"],
        "status": "Active", "closed_list": [], "load_id": None}
REG = {"catalog_url": "https://catalog.skylinecollege.edu/current/", "catalog_year": "2026-2027",
       "catalog_platform": "custom_html", "catalog_format": "html"}
BODY = ("Accounting Associate in Science Degree Program\nProgram Description\nThe program prepares students for "
        "entry-level accounting work.\nRequired Core Courses\nACTG 121 Financial Accounting 4\nACTG 131 Managerial "
        "Accounting 4\nBUS. 201 Business Law 3\nTotal Required Units 11\n")


def page(url=None, h1=None, title=None, body=BODY):
    pg = ANSWER["page"]
    got = {"body": body, "title": pg["title"] if title is None else title, "h1": pg["h1"] if h1 is None else h1}
    return {"url": url or pg["url"], "title": got["title"], "h1": got["h1"], "body": body, "got": got}


def bare():
    return C.source_record(SKY, PROG, REG, None, "no_closed_list")


rec, why = C.ncl_found_source(SKY, PROG, REG, ANSWER, [page(), page(url=src["30882"]["source"]["url"], h1="Other")])
check(why is None and rec["method"] == "catalog_lookup" and rec["text"] == BODY and rec["closed_list"] == []
      and rec["source"]["url"] == ANSWER["page"]["url"] and rec["source"]["no_closed_list"] is True
      and rec["coverage"] == 0.0 and rec["codes_found"] == [] and rec["catalog_lookup"] == ANSWER
      and rec["title"] == PROG["title"] and rec["source"]["label"] == {"award": 1, "title": 1.0},
      "the found page is filed as the source: method catalog_lookup, its text, no listed codes, the answer kept (%s)"
      % why)
check(X.sendable(rec) and not X.sendable(bare()) and not X.sendable(dict(rec, text=""))
      and not X.sendable(dict(rec, closed_list=[{"code": "ACTG 121"}])),
      "the extraction sends it; a no_closed_list record, one with no text and one with a list are not sent on the "
      "method")
REFUSALS = [
    ("a program that has a closed list", dict(PROG, closed_list=[{"code": "ACTG 121"}]), ANSWER, [page()], "closed list"),
    ("an answer that is not found", PROG, {"result": "not_matched", "why": "x"}, [page()], "found no page"),
    ("a page the capture did not read", PROG, ANSWER, [page(url=src["30882"]["source"]["url"])], "read 0 times"),
    ("a page read twice with two texts", PROG, ANSWER, [page(), page(body=BODY + "Electives\n")], "read 2 times"),
    ("a course-descriptions page", PROG, ANSWER,
     [page(body="\n".join("ACTG %d Course Title\nUnits: 3\nPrerequisite: none\nDescription of the course."
                          % i for i in range(100, 140)))], "rule B"),
    ("a heading without the award", PROG, ANSWER, [page(h1="Accounting", title="Accounting", body="Accounting\n")],
     "rule A"),
    ("a page that prints another title", dict(PROG, title="Taxation"), ANSWER, [page()], "rule A"),
    ("a page with no text", PROG, ANSWER, [page(body="")], ""),
]
for name, prog, ans, pages, words in REFUSALS:
    got, why = C.ncl_found_source(SKY, prog, REG, ans, pages)
    check(got is None and why and words in why, "refused: %s (%s)" % (name, why))
check(RC.site_page(page(), PROG, BODY, {}, "innerText")[0] is not None
      and RC.site_page(page(h1="Accounting", title="Accounting", body="Accounting\n"), PROG, "Accounting\n", {},
                       "innerText")[0] is None,
      "the refusals are the reader's own page check, RC.site_page, on the same page")

print("   ncl_filed: what capture() files")
before = bare()
off = C.ncl_filed(SKY, copy.deepcopy(before), PROG, REG, ANSWER, [page()], False)
check(off == dict(before, catalog_lookup=ANSWER) and off["method"] == "no_closed_list" and not X.sendable(off),
      "flag off: the record S652 filed, the answer beside method no_closed_list, no source, not sent")
on = C.ncl_filed(SKY, copy.deepcopy(before), PROG, REG, ANSWER, [page()], True)
check(on["method"] == "catalog_lookup" and on["text"] == BODY and X.sendable(on), "flag on: the found page, sent")
held = C.ncl_filed(SKY, copy.deepcopy(before), PROG, REG, ANSWER,
                   [page(h1="Accounting", title="Accounting", body="Accounting\n")], True)
check(held["method"] == "no_closed_list" and held["source"] is None and not X.sendable(held)
      and "rule A" in (held["catalog_lookup"].get("unfiled") or "") and held["catalog_lookup"]["result"] == "found",
      "flag on, a page the rules refuse: the no_closed_list record with why it stays unfiled, not sent")
miss = {"result": "not_matched", "why": C.NCL_NO_PAGE}
check(C.ncl_filed(SKY, copy.deepcopy(before), PROG, REG, miss, [page()], True) == dict(before, catalog_lookup=miss),
      "flag on, no page found: the record as before")

# ── 3. the bar ────────────────────────────────────────────────────────────────────────────────────
print("3. the extraction's bar over every filed source")
sources, differs, new_method, not_own = 0, [], [], []
for folder in FOLDERS:
    slug = os.path.basename(os.path.dirname(folder))
    try:
        rows = load(slug, "sources.json")
    except (OSError, ValueError):
        continue
    for s in rows:
        sources += 1
        if X.sendable(s) != ((s.get("coverage") or 0) >= X.MIN_COVERAGE):
            differs.append((slug, s["control_number"]))
        if s.get("method") == X.NO_LIST_METHOD:
            # S754: the first found pages read and filed (Golden West's Cosmetology and Esthetician, four programs,
            # run 46235193055). Until then no filed source carried the method and this check pinned that. A filed
            # one is held to what made it sendable: the state lists no course for it, and its page is the one the
            # lookup found; its record, where one is filed, was read from that page and names the no-list gap.
            # Since S752 the found page is read at every college (#3971, conversion 4: no college asks), so a filed
            # source may carry the method anywhere; the bar on every other filed source stays as it was.
            new_method.append((slug, s["control_number"]))
            url = (s.get("source") or {}).get("url")
            look = s.get("catalog_lookup") or {}
            ok = (s.get("listed") == 0 and not s.get("codes_found") and not s.get("coverage")
                  and look.get("result") == "found" and url and (look.get("page") or {}).get("url") == url)
            try:
                rec = load(slug, "records", s["control_number"] + ".json")
            except (OSError, ValueError):
                rec = None
            if rec is not None:
                cov = (rec.get("score") or {}).get("coverage") or {}
                # A hand-read record (kb/_program_requirements_hand_filed.py) names the address its reader read,
                # which may be the catalog's PDF where the lookup found the program's web page (El Camino 02533,
                # S819); it still carries the no-list gap. A record the extraction filed is held to the found page.
                own = rec.get("source_url") == url or isinstance(rec.get("hand_filed"), dict)
                ok = (ok and own and cov.get("pass") is False
                      and (cov.get("no_list") or {}).get("gap") == S.NO_LIST_GAP)
            if not ok:
                not_own.append((slug, s["control_number"]))
check(sources > 20000 and not differs and not not_own,
      "sendable() is the bar as it was on each of %d filed sources; the %d that carry the new method list no course, "
      "name the page the lookup found, and their records carry the no-list gap (%s, %s)"
      % (sources, len(new_method), differs[:3], not_own[:3]))

# ── 4. the self-recall ────────────────────────────────────────────────────────────────────────────
print("4. the self-recall: the lookup against the page each passing record was read from")
tot, by_college, wrong, wrong_open, found_at = collections.Counter(), {}, [], [], {}
wrong_rule_a = []
for folder in FOLDERS:
    slug = os.path.basename(os.path.dirname(folder))
    try:
        cap, srcs = load(slug, "capture.json"), load(slug, "sources.json")
    except (OSError, ValueError):
        continue
    look = cap.get("catalog_lookup") or {}
    if look.get("found_active"):
        found_at[slug] = look["found_active"]
    if not (look.get("self_test") or {}).get("searches"):
        continue
    programs = [{"control_number": s["control_number"], "title": s.get("title"), "award": s.get("award"),
                 "status": s.get("status"), "closed_list": [1] * int(s.get("listed") or 0)} for s in srcs]
    by_cn = {p["control_number"]: p for p in programs}
    by_url = {}
    for s in srcs:
        so = s.get("source") or {}
        if so.get("url"):
            by_url.setdefault(C.page_stem(so["url"]), as_read(cap, so))
    feats = C.ncl_pages(list(by_url.values()), cap.get("college"), cap.get("catalog_year"))
    own_all = {s["control_number"]: C.page_stem(s["source"]["url"]) for s in srcs if (s.get("source") or {}).get("url")}
    n = collections.Counter()
    for s in srcs:
        cn = s["control_number"]
        path = os.path.join(folder, "records", cn + ".json")
        if not s.get("listed") or not s.get("source") or not os.path.isfile(path):
            continue
        with open(path, encoding="utf-8") as fh:
            r = json.load(fh)
        if not S.passes_live(r.get("score") or {}) or not r.get("source_url"):
            continue
        truth = C.page_stem(r["source_url"])       # the oracle: the page the passing record was read from
        if truth not in by_url:
            n["page_not_filed"] += 1
            continue
        n["tested"] += 1
        prog = dict(by_cn[cn], closed_list=[])
        claims = C.ncl_claims({k: v for k, v in own_all.items() if k != cn}, feats)
        for claimed, bucket, key in ((claims, wrong, ""), ({}, wrong_open, "open_")):
            ans = C.ncl_answer(prog, feats, claimed, programs)
            if ans["result"] != "found":
                n[key + "not_found"] += 1
                continue
            stem = C.page_stem(ans["page"]["url"])
            pg = by_url[stem]
            heads = RC.heading_line([pg.get("h1") or "", (pg.get("title") or "").split("|")[0],
                                     RC._slug_words(pg.get("url"))], prog["title"], prog["award"]) >= 0
            if stem == truth:
                n[key + "right"] += 1
                n[key + "right_rule_a"] += heads
            else:
                n[key + "wrong"] += 1
                n[key + "wrong_rule_a"] += heads
                if heads and not key:
                    wrong_rule_a.append((slug, cn, ans["page"]["url"], r["source_url"]))
                bucket.append((slug, cn, prog["title"], ans["page"]["url"], r["source_url"]))
    by_college[slug] = n
    tot.update(n)
for slug in sorted(by_college):
    n = by_college[slug]
    if slug in found_at or n["wrong"] or n["open_wrong"]:
        print("   %-24s found %3d | tested %4d: right %4d (rule A keeps %4d), wrong %d, not found %3d | no page "
              "claimed: right %4d, wrong %d" % (slug, found_at.get(slug, 0), n["tested"], n["right"], n["right_rule_a"],
                                                n["wrong"], n["not_found"], n["open_right"], n["open_wrong"]))
for w in (wrong + wrong_open)[:8]:
    print("   wrong: %s %s %r found %s, read from %s" % w)
print("   %d colleges searched; tested %d; right %d (rule A keeps %d), wrong %d, not found %d; with no page claimed: "
      "right %d, wrong %d, not found %d; %d passing records' pages are not among the filed pages"
      % (len(by_college), tot["tested"], tot["right"], tot["right_rule_a"], tot["wrong"], tot["not_found"],
         tot["open_right"], tot["open_wrong"], tot["open_not_found"], tot["page_not_filed"]))
check(len(by_college) >= 15 and abs(tot["tested"] - TESTED) <= BAND,
      "the recall read %d colleges' passing records (%d tested; %d on %s)" % (len(by_college), tot["tested"], TESTED, PINNED))
check(abs(tot["right"] - RIGHT) <= BAND and tot["right"] >= 0.8 * tot["tested"],
      "the lookup finds the page the passing record was read from for %d of %d (%d on %s)"
      % (tot["right"], tot["tested"], RIGHT, PINNED))
# S773n (2026-12-04, the 08:12Z firing): one answer differs from its oracle, and the oracle is the wrong one. Antelope
# Valley 16468 Professional Bookkeeping, A.S. Degree, has a passing record read from the certificate's page
# (professional-bookkeeping-cert-fall-2026, the page 20149's certificate is filed on); the lookup finds the degree's
# own page (professional-bookkeeping-as-fall-2026). Paid read 47302584683 read that page: 17 of 17 listed courses
# placed, and the degree total fails (59-61 units against the 60 the catalog prints), so keep-better kept the passing
# record (kept_passing.json, passes_less). The pair is pinned by both addresses: any other answer for 16468, and any
# other program, still fails here. Hunt row hunt-programs-av-16468-filed-from-certificate-page.
ORACLE_ON_SIBLING = {("antelope_valley", "16468",
                      "https://avc.elumenapp.com/catalog/2026-27/program/professional-bookkeeping-as-fall-2026",
                      "https://avc.elumenapp.com/catalog/2026-27/program/professional-bookkeeping-cert-fall-2026")}
# S796n (2026-12-12, the 10:12Z firing): two more, at Coalinga, which joins the colleges searched with its first
# capture that carries the lookup (48956794219). Computer Information Systems (CIS): Microcomputer Applications
# Specialist is an A.S. Degree (15643) and a Certificate of Achievement (20338) on two pages with one h1, and the
# records filed in run 39032865307 sit on each other's page: 15643's record, read from the address ending -cert.php,
# carries the section heading "... Certificate of Achievement", and 20338's, read from the other address, carries
# "... AS Degree". With no page claimed the lookup gives each program the other page, which its record's own heading
# says is its own; in a capture each page is claimed, so it is never given. Pinned by both addresses, as Antelope
# Valley's is: any other answer for either, and any other program, still fails here. Hunt row
# hunt-programs-coalinga-15643-20338-filed-on-each-others-page (owner Sky (Programs)): the page matcher takes the
# address's -cert ending for the certificate, then a forced read of the two and a reread.
_COALINGA_CIS = "https://coalingacollege.edu/catalog/2026-2027/programs-of-study/computer-information-systems-cis-microcomputer-application-specialist"
ORACLE_ON_SIBLING |= {("coalinga", "15643", _COALINGA_CIS + ".php", _COALINGA_CIS + "-cert.php"),
                      ("coalinga", "20338", _COALINGA_CIS + "-cert.php", _COALINGA_CIS + ".php")}
wrong_real = [w for w in wrong if (w[0], w[1], w[3], w[4]) not in ORACLE_ON_SIBLING]
wrong_open_real = [w for w in wrong_open if (w[0], w[1], w[3], w[4]) not in ORACLE_ON_SIBLING]
check(not wrong_real, "it finds another program's page for none (Antelope Valley 16468's own page aside, where the "
                      "filed record is the one on a sibling's page): %s" % wrong_real[:3])
# S754: a Coursedog college is held to the floor by itself. The totals' band is 150 records wide, so one college of
# Merced's size could go unread (as it did, with Glendale, until as_read) and move neither check above. Goes red
# with as_read() returning the filed page (Glendale 8 of 165, Merced 0 of 148) or with C.cd_page() dropping the name.
tabs = sorted(s for s in by_college if (load(s, "capture.json").get("coursedog") or {}).get("catalog")
              and by_college[s]["tested"])
check(len(tabs) >= 2 and all(by_college[s]["right"] >= 0.8 * by_college[s]["tested"] for s in tabs),
      "each Coursedog college's tabs, read as the capture read them, name their own programs: %s"
      % ", ".join("%s %d of %d" % (s, by_college[s]["right"], by_college[s]["tested"]) for s in tabs))
# The harder setting, reported: with no page claimed the lookup gives San Bernardino Valley's Hospitality/Culinary Arts
# certificate 22830 the page titled 'Hospitality/Culinary Arts Certificate of Achievement', where its passing record
# was read from the A.A. page's certificate section. In a capture that page is held by two closed-list programs
# (09374, 09375), so it is never given; the count is pinned so a looser match shows here too.
# S757: a second, at Coastline. The reread of 2026-11-30 (read 46373735661) filed a passing record for 20356
# Management (a certificate) from the page management-applied-coa, where the record on file before it failed; a
# passing record is an answer the recall tests. With no page claimed the lookup gives 20356 the page
# management-certificate-achievement, which the capture files for 20357 Retail Management, so in a capture it is
# never given. Which of the two pages is 20356's own is not judged here: no verdict is recorded for it.
# S776n (2026-12-06): a third, at Monterey Peninsula, which joins the colleges searched with its fresh capture (read
# 47643034868). 36656 Chemistry (A.S. Degree) holds a record read from the page chemistry-as-uc-t; with no page claimed
# the lookup gives it the page chemistry-as, which the capture files for 39344 (the other Chemistry A.S.), so in a
# capture it is never given. The capture's own self test names the same pair (catalog_lookup.self_test
# .no_claims_matches). Held by identity, as the two before it: any other program still fails here. Which of the two
# pages is 36656's own is not judged here; hunt row hunt-programs-mpc-36656-chemistry-two-pages (owner Sky).
OPEN_WRONG = {("san_bernardino_valley", "22830"), ("coastline_community", "20356"), ("monterey_peninsula", "36656")}
check({(w[0], w[1]) for w in wrong_open_real} <= OPEN_WRONG and len(wrong_open_real) <= len(OPEN_WRONG),
      "with no page claimed by any other program it finds another page for three at most, San Bernardino Valley "
      "22830, Coastline 20356 and Monterey Peninsula 36656 (%s)" % [(w[0], w[1]) for w in wrong_open_real])
# wrong_rule_a lists, in the claimed setting, each wrong page rule A's heading test would keep, by college, control
# number and both addresses. Antelope Valley 16468's own page (ORACLE_ON_SIBLING), whose heading names the degree, may
# be there; nothing else may. Held by identity since the 11:12Z land (COBIx on #4171: a count let any one wrong page
# through once 16468's heading stopped matching).
check(tot["right_rule_a"] <= tot["right"] and tot["right_rule_a"] >= 0.95 * tot["right"]
      and set(wrong_rule_a) <= ORACLE_ON_SIBLING and tot["wrong_rule_a"] == len(wrong_rule_a),
      "rule A's heading test keeps %d of the %d right pages and files no wrong one" % (tot["right_rule_a"], tot["right"]))

# ── 5. the colleges ───────────────────────────────────────────────────────────────────────────────
print("5. the colleges with a found page, their Active programs, the estimator's price")
total = 0
for slug, n in sorted(found_at.items(), key=lambda kv: (-kv[1], kv[0])):
    price = W.price(n, W.DEFAULT_COST_PER_PROGRAM, W.parse_limit("40"), True)
    total += n
    print("   %-24s %3d programs, estimate $%.2f (%s)" % (slug, n, price["price_usd"], "go" if price["go"] else "over"))
check(abs(len(found_at) - FOUND_COLLEGES) <= 3 and abs(total - FOUND_ACTIVE) <= 30,
      "%d colleges hold %d Active no-closed-list programs with a found page (%d and %d on %s)"
      % (len(found_at), total, FOUND_COLLEGES, FOUND_ACTIVE, PINNED))

print("\n%d checks, %d failed" % (N[0], len(FAILS)))
sys.exit(1 if FAILS else 0)
