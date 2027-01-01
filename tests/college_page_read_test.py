#!/usr/bin/env python3
"""The college page read keeps to the college's own site and prints the part
of a page that answers the question.

WHY. kb/_college_page_read.py reads a named list of one college's pages from a
runner for the curated lines marked *To confirm* (first use: the Cerritos
Ironworker ladder, S329). Its output is a job log a session reads back, so two
pure pieces decide whether the read is worth reading:

  * follow_links reads one level deeper from a page. A link off the college's
    registrable domain (a vendor, a news site, a social account) must never be
    followed, nor a page already read, nor more than the cap.
  * excerpts and pdf_pages_to_print choose what reaches the log from a long
    page or PDF. Overlapping windows merge, so one paragraph naming three
    keywords prints once; a PDF prints the pages naming a keyword, and its
    first page when none does.

Also pinned: every page in each committed plan is an https address (or http on
a host the plan names with its reason) on a host the plan's college owns or a
named outside host, and names a question the plan defines; a form a plan
submits posts to the page's own site. Run from repo root: python3 tests/college_page_read_test.py
"""
import contextlib
import glob
import io
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _college_page_read as cpr  # noqa: E402

FAILS = []


def check(cond, msg):
    print(("  ok  " if cond else "  FAIL ") + msg)
    if not cond:
        FAILS.append(msg)


base = "https://www.cerritos.edu/academics/aed/apprenticeship-programs/Field_Ironwork.htm"
links = [
    {"text": "Field Ironworker Supervision (B.S.)", "href": "https://www.cerritos.edu/baccalaureate/ironworker.htm#top"},
    {"text": "Bachelor's degrees", "href": "https://www.cerritos.edu/baccalaureate/ironworker.htm"},
    {"text": "Ironworkers Local 433", "href": "https://www.ironworkers433.org/"},
    {"text": "Catalog", "href": "https://cerritos-public.courseleaf.com/field-ironworkers-aa/"},
    {"text": "Flyer", "href": "https://www.cerritos.edu/aed/_includes/docs/Flyer_ua.pdf"},
    {"text": "Email us", "href": "mailto:aed@cerritos.edu"},
    {"text": "Bachelor news", "href": "https://www.facebook.com/cerritoscollege/bachelor"},
]
got = cpr.follow_links(links, r"bachelor|baccalaureate|supervis|local 4|\.pdf", base, set())
hrefs = [g["href"] for g in got]
print("follow_links")
check(hrefs[0] == "https://www.cerritos.edu/baccalaureate/ironworker.htm",
      "a fragment is dropped, and the same page is not queued twice")
check(hrefs.count("https://www.cerritos.edu/baccalaureate/ironworker.htm") == 1,
      "one address, one read")
check("https://www.ironworkers433.org/" not in hrefs, "an outside host is never followed")
check(not any("facebook" in h for h in hrefs), "a social account is never followed")
check(not any(h.startswith("mailto") for h in hrefs), "a mail link is never followed")
check("https://www.cerritos.edu/aed/_includes/docs/Flyer_ua.pdf" in hrefs,
      "a same-site PDF named by the pattern is followed")
check(cpr.follow_links(links, None, base, set()) == [], "no pattern, no follow")
check(cpr.follow_links(links, r".", base, set(), cap=1) and
      len(cpr.follow_links(links, r".", base, set(), cap=1)) == 1, "the cap holds")
check(cpr.follow_links(links, r"bachelor", base,
                       {"https://www.cerritos.edu/baccalaureate/ironworker.htm"}) == [],
      "a page already read is not read again")
check(cpr.same_site("https://hsarticulation.cerritos.edu/About", base),
      "a subdomain of the college's own domain is its own site")

print("excerpts")
pat = cpr.keyword_re(["ironwork", "bachelor", r"B\.S\."])
text = ("x" * 2000) + " The Field Ironworker Supervision bachelor program, a B.S., opens " + ("y" * 2000) + " ironworkers " + ("z" * 50)
ex = cpr.excerpts(text, pat, radius=100)
check(len(ex) == 2, "three hits in one paragraph merge into one window; a far hit is its own (%d)" % len(ex))
check("bachelor" in ex[0] and "B.S." in ex[0], "the merged window keeps every hit")
check(cpr.excerpts("", pat) == [], "an empty page has no excerpts")
check(len(cpr.excerpts(" ironwork ".join(["a" * 900] * 40), pat, radius=50, cap=5)) == 5,
      "the excerpt cap holds")

print("pdf_pages_to_print")
check(cpr.pdf_pages_to_print(["cover", "welding only", "Ironworker A.S."], pat) == [2],
      "only the pages naming a keyword")
check(cpr.pdf_pages_to_print(["cover", "nothing"], pat) == [0], "the first page when none hits")
check(cpr.pdf_pages_to_print([], pat) == [], "an empty PDF prints nothing")
check(cpr.pdf_pages_to_print(["Ironworker", "x", "Ironworker", "y", "z"], pat, span=[3, 5]) == [2],
      "pdf_span keeps the search to the pages named")
check(cpr.pdf_pages_to_print(["Ironworker", "x", "Ironworker", "y", "z"], pat, after=1) == [0, 1, 2, 3],
      "pdf_after prints the page after each hit, once")
check(cpr.pdf_pages_to_print(["x", "y", "Ironworker"], pat, after=2) == [2],
      "pdf_after stops at the catalog's end")
check(cpr.is_pdf("https://x.edu/a/Roadmap_ua.PDF") and cpr.is_pdf("https://x.edu/view", "application/pdf; q=1")
      and not cpr.is_pdf("https://x.edu/page.htm", "text/html"), "a PDF by address or by type")

print("fold")
folded = cpr.fold("Home\nAbout\n\nIWAP 40.07\tFIW-Orientation\t4.0\n" + "A long sentence that runs well past the fold width of forty-five characters.\nZulu")
check(folded.split("\n")[0] == "Home · About · IWAP 40.07\tFIW-Orientation\t4.0",
      "a run of short lines folds into one, in order, blank lines dropped")
check(folded.split("\n")[1].startswith("A long sentence") and folded.split("\n")[2] == "Zulu",
      "a long line stays its own line; a trailing short run is kept")
check(cpr.fold("") == "", "an empty page folds to nothing")
langs = "\n".join(["Abkhaz", "Acehnese", "Acholi"] * 80)
check(cpr.fold(langs).count("\n") == 0, "a 240-entry language picker is one line, not 240")

print("matching_links")
ml = cpr.matching_links(links + [{"text": "Statewide Career Pathways", "href": "https://www.example.org/pathways#x"}],
                        r"statewide|local 4")
check([m["href"] for m in ml] == ["https://www.ironworkers433.org/", "https://www.example.org/pathways"],
      "links on any host are shown when they match, fragment dropped, in page order")
check(cpr.matching_links(links, None) == [], "no pattern, nothing shown")
many = [{"text": "Subject %d" % i, "href": "https://catalog.example.edu/course-descriptions/s%d/" % i} for i in range(130)]
check(len(cpr.matching_links(many, r"/course-descriptions/")) == cpr.LINKS_SHOWN, "40 matching links print by default")
check(len(cpr.matching_links(many, r"/course-descriptions/", cap=cpr.plan_cap({"links_cap": 300}, "links_cap", cpr.LINKS_SHOWN, cpr.LINKS_SHOWN_MAX))) == 130,
      "a plan's links_cap prints every subject an index lists")
check(cpr.plan_cap({"links_cap": 99999}, "links_cap", cpr.LINKS_SHOWN, cpr.LINKS_SHOWN_MAX) == cpr.LINKS_SHOWN_MAX, "links_cap has a ceiling")

print("skipped_hosts")
proc = {"hosts": [{"host": "hsarticulation.cerritos.edu", "access": "unreached", "note": "no DNS record"},
                  {"host": "www.cerritos.edu", "access": "open"},
                  {"host": "Mapper.Example.edu", "access": "refused"},
                  {"host": "www.statewidepathways.org", "access": "gone", "note": "a parked domain"}]}
sk = cpr.skipped_hosts(proc)
check(set(sk) == {"hsarticulation.cerritos.edu", "mapper.example.edu", "www.statewidepathways.org"},
      "a host the record marks unreached, refused or gone is left alone; an open one is read")
check(sk["mapper.example.edu"] == "refused", "a host with no note carries its access word")
check(cpr.skipped_hosts(None) == {} and cpr.skipped_hosts({}) == {}, "no record, nothing skipped")

print("submit_specs")
check(cpr.submit_specs({}) == [] and cpr.submit_specs({"submit": None}) == [], "no submit, no form step")
one = {"action": "courses.cgi", "set": {"Depts": ["AED"]}}
check(cpr.submit_specs({"submit": one}) == [one], "one spec becomes a list of one")
check(cpr.submit_specs({"submit": [one, one]}) == [one, one], "several specs keep their order")

print("expand")
# A collapsed section is opened by a click; a click on a link to another address
# would be a load the plan never named, outside robots.txt and the delay.
check("startsWith('#')" in cpr.EXPAND_JS and "b.tagName !== 'A'" in cpr.EXPAND_JS,
      "expand clicks a link only when it points inside the page")
check("getClientRects().length === 0" in cpr.HIDDEN_JS,
      "a panel still not shown after its click is read by textContent")

print("rows")
check("tr.querySelector('tr')" in cpr.ROWS_JS and "%d" not in cpr.ROWS_JS,
      "rows skips a layout row that wraps a whole table, and carries its cap")

print("committed plans")
print("cq_view_ids")
check(cpr.cq_view_ids("https://bcc.curriqunet.com/catalog/iq/39711/39966/40048") == (39966, 40048),
      "an entry's iq address gives (section, node)")
check(cpr.cq_view_ids("https://bcc.curriqunet.com/Catalog/_getPage?catalogId=10327&id=40048") is None,
      "a JSON call's address names no entry")

plans = sorted(glob.glob(os.path.join(ROOT, "kb", "college_reads", "*.json")))
# A file in the folder that no page read takes, each named with its reason; any other file is a plan and checked.
NOT_A_PLAN = {"s730_elumen_own_page.json": "the eLumen follow-up's list of forced reads (kb/_elumen_own_page_s730.py), "
                                           "checked by tests/program_requirements_elumen_own_page_s730_test.py",
              "blocked_catalog_120_2026-11-28.json": "COBIx's blocked-catalog check, filed as a round by "
                                                     "kb/_catalog_check_round.py (S755), checked by tests/catalog_check_round_test.py"}
check(all(os.path.exists(os.path.join(ROOT, "kb", "college_reads", n)) for n in NOT_A_PLAN),
      "every file named as no plan is committed")
plans = [p for p in plans if os.path.basename(p) not in NOT_A_PLAN]
# ── a headings read (S698, #3655): the lines above each subject's first course ──
print("subject_context")
HEAD = r"^(?P<subj>[A-Z][A-Z &.]{0,11}?) (?P<num>\d{3}[A-Z]{0,3}) (?P<title>[A-Z].*)$"
PAGES = ["front matter\nnothing here",
         "ACCOUNTING\n(See also Business)\nACCTG 001 INTRODUCTORY ACCOUNTING I\n5 UNITS\nA description.\nACCTG 002 INTRODUCTORY ACCOUNTING II\n",
         "Still accounting text\n\nADMINISTRATION OF JUSTICE\nADM JUS 001 INTRODUCTION TO ADMINISTRATION OF JUSTICE\n3 UNITS\n",
         "ACCTG 021 BOOKKEEPING\nMathematics (MATH & STAT)\nMATH 105 ARITHMETIC\n"]
sc = cpr.subject_context(PAGES, HEAD, before=4)
check([g["subj"] for g in sc] == ["ACCTG", "ADM JUS", "MATH"], "one entry per subject code, in page order (%s)" % [g["subj"] for g in sc])
check(sc[0]["before"] == ["front matter", "nothing here", "ACCOUNTING", "(See also Business)"] and sc[0]["page"] == 2,
      "the lines above the first course are kept as printed, across the page break (%s)" % sc[0])
check(sc[1]["before"] == ["5 UNITS", "A description.", "Still accounting text", "ADMINISTRATION OF JUSTICE"][-4:] or
      sc[1]["before"][-1] == "ADMINISTRATION OF JUSTICE", "the heading right above the first course is the last line kept")
check(sc[1]["before"][0] != "ACCTG 002 INTRODUCTORY ACCOUNTING II" and "ACCTG 002 INTRODUCTORY ACCOUNTING II" not in sc[1]["before"],
      "a course line is never kept as context: the lines stop at the course before")
check(sc[2]["before"] == ["Mathematics (MATH & STAT)"], "a later course of a code already seen resets the lines (%s)" % sc[2]["before"])
check(cpr.subject_context(PAGES, HEAD, start_page=3)[0]["subj"] == "ADM JUS", "start_page skips the front of the catalog")
check(len(cpr.subject_context(PAGES, HEAD, before=99)[0]["before"]) <= cpr.SUBJECT_CONTEXT_BEFORE_MAX, "the lines kept are capped")
front = ["Honors list\nACCTG 001 INTRODUCTORY ACCOUNTING I\nMATH 105 ARITHMETIC\nmore front matter"] + PAGES
check(cpr.subject_context(front, HEAD)[0]["before"] == ["Honors list"], "with no units pattern the first mention opens the subject")
uc = cpr.subject_context(front, HEAD, units=r"^\d+ UNITS?$", within=2)
check([g["subj"] for g in uc] == ["ACCTG", "ADM JUS"] and uc[0]["page"] == 3 and uc[0]["before"][-2:] == ["ACCOUNTING", "(See also Business)"],
      "with the file's units pattern a code named ahead of the course descriptions opens no subject (%s)" % uc)
check([g["subj"] for g in cpr.subject_context(["Math\nMATH 105 ARITHMETIC (3) UC:CSU\n"], r"^(?P<subj>[A-Z]+) (?P<num>\d{3}) (?P<title>.*)$",
                                              units_inline=r"\(\d+\)")] == ["MATH"], "units carried on the heading line count")
check(cpr.subject_context([], HEAD) == [] and cpr.subject_context([""], HEAD) == [], "an empty catalog gives nothing")
buf = io.StringIO()
with contextlib.redirect_stdout(buf):
    cpr.print_page(1, {"url": "https://x.edu/c.pdf", "kind": "pdf", "pages": PAGES, "text": "\n\n".join(PAGES), "answers": ["h"]},
                   re.compile("UNITS"), {"subject_context": {"heading": HEAD, "before": 2}})
printed = buf.getvalue()
check("(3 subjects)" in printed and "[subject ADM JUS · page 3]" in printed and "  | ADMINISTRATION OF JUSTICE" in printed
      and "[pdf page" not in printed, "a headings read prints the context and no whole page")
for path in sorted(glob.glob(os.path.join(ROOT, "kb", "college_reads", "*_subject_headings.json"))):
    sp = json.load(open(path)).get("subject_context") or {}
    check("(?P<subj>" in (sp.get("heading") or "") and re.compile(sp["heading"]) and 1 <= int(sp.get("before") or 0) <= cpr.SUBJECT_CONTEXT_BEFORE_MAX,
          "%s names a course-heading pattern with a subj group" % os.path.basename(path))

check(len(plans) >= 1, "at least one plan is committed")
OUTSIDE = {"regionalcte.org"}   # the regional program record, named on purpose
for path in plans:
    plan = json.load(open(path))
    name = os.path.basename(path)
    declared = plan.get("outside_hosts") or {}
    check(all(isinstance(v, str) and len(v) > 20 for v in declared.values()),
          "%s: every outside host the plan names carries its reason" % name)
    qs = set(plan.get("questions") or {})
    cpr.keyword_re(plan["keywords"])   # every keyword compiles
    hosts = set()
    for p in plan["pages"]:
        u = urllib.parse.urlparse(p["url"])
        hosts.add(u.hostname)
        http_ok = (plan.get("http_hosts") or {}).get(u.hostname)
        check(u.scheme == "https" or (u.scheme == "http" and isinstance(http_ok, str) and len(http_ok) > 20),
              "%s: %s is https, or http on a host the plan names with its reason" % (name, p["url"]))
        for spec in cpr.submit_specs(p):
            sets = spec.get("set") or {}
            check(isinstance(spec.get("action"), str) and spec["action"] and sets and
                  all(isinstance(v, list) and all(isinstance(x, str) for x in v) for v in sets.values()),
                  "%s: %s submits a named form with each field's values as a list" % (name, p["url"]))
            target = urllib.parse.urljoin(p["url"], spec["action"])
            check(cpr.same_site(target, p["url"]),
                  "%s: the form posts to the page's own site (%s)" % (name, target))
            if spec.get("button"):
                re.compile(spec["button"])
        if p.get("rows") is not None:
            check(isinstance(p["rows"], str) and p["rows"] and re.compile(p["rows"]),
                  "%s: %s names its rows pattern as a regex" % (name, p["url"]))
        check(isinstance(p.get("expand", False), bool),
              "%s: %s names expand as true or false" % (name, p["url"]))
        check(set(p.get("answers") or []) and set(p["answers"]) <= qs,
              "%s: %s names a question the plan defines" % (name, p["url"]))
    from _program_source_census import registrable
    own = {registrable(h) for h in hosts} - OUTSIDE - set(declared)
    # A plan reads one college's own domain, or only named outside hosts on that
    # college's behalf (read 10: the archive's copy of a statewide list), or only
    # that college's catalog on its vendor's host (read 13: two course-description
    # pages on cerritos-public.courseleaf.com, one subdomain).
    catalog_only = own == {"courseleaf.com"} and len(
        {h.split(".")[0] for h in hosts if registrable(h) == "courseleaf.com"}) == 1
    check(len(own - {"courseleaf.com"}) == 1 or (not own and declared) or catalog_only,
          "%s: one college domain, plus its catalog vendor and the named outside hosts (%s)" % (name, sorted(own)))

# ── a page's own data calls (S357, "network": true) ──────────────────────────
print("network")
page_url = "https://rccd.curriqunet.com/catalog/alias/rcc-catalog/iq/5852/6117"
check(cpr.network_kept("https://rccd.curriqunet.com/Catalog/GetOutline?id=1", "xhr", page_url),
      "a data call to the page's own host is kept")
check(not cpr.network_kept("https://www.google-analytics.com/collect", "fetch", page_url),
      "a call to another host is never kept")
check(not cpr.network_kept("https://rccd.curriqunet.com/Content/site.css", "stylesheet", page_url),
      "a stylesheet or image is not a data call")
# S411: Merced's Coursedog catalog (catalog.mccd.edu) fetches its PDF from app.coursedog.com.
mc_url, mc_pdf = "https://catalog.mccd.edu/programs", "https://app.coursedog.com/api/v1/ca/pdf-reports/catalogs/x"
check(cpr.network_kept(mc_pdf, "fetch", mc_url, ("app.coursedog.com",))
      and not cpr.network_kept(mc_pdf, "fetch", mc_url)
      and not cpr.network_kept("https://cdn.coursedog.com/a.json", "fetch", mc_url, ("app.coursedog.com",))
      and not cpr.network_kept("https://app.coursedog.com/logo.png", "image", mc_url, ("app.coursedog.com",)),
      "a vendor host the plan names is kept, only its data calls, and no other host of the vendor's")
for path in plans:
    name, plan = os.path.basename(path), json.load(open(path))
    for p in plan["pages"]:
        for h in p.get("network_hosts") or []:
            from _program_source_census import registrable
            check({h.lower(), registrable(h.lower())} & {x.lower() for x in plan.get("outside_hosts") or {}},
                  "%s: a network host (%s) is one the plan names with its reason" % (name, h))


class _Req:
    def __init__(self, rt, method="GET"):
        self.resource_type, self.method = rt, method


class _Resp:
    def __init__(self, url, rt, body, status=200, fail=False):
        self.url, self.request, self.status = url, _Req(rt), status
        self.headers, self._body, self._fail = {"content-type": "application/json"}, body, fail

    def text(self):
        if self._fail:
            raise RuntimeError("body gone\nsecond line")
        return self._body


class _Page:
    def __init__(self):
        self.handlers = {}

    def on(self, ev, fn):
        self.handlers[ev] = fn

    def remove_listener(self, ev, fn):
        if self.handlers.get(ev) is fn:
            del self.handlers[ev]


pg = _Page()
heard, fn = cpr.network_listen(pg, page_url)
for i in range(cpr.NETWORK_CAP + 5):
    pg.handlers["response"](_Resp("https://rccd.curriqunet.com/api/%d" % i, "xhr", "x" * 4000))
pg.handlers["response"](_Resp("https://cdn.example.com/a.json", "fetch", "{}"))
pg.remove_listener("response", fn)
check(len(heard) == cpr.NETWORK_CAP and "response" not in pg.handlers,
      "at most NETWORK_CAP responses are kept, and the listener comes off after the load")
read = cpr.network_read(heard[:1] + [_Resp("https://rccd.curriqunet.com/x", "xhr", "", fail=True)])
check(read[0]["bytes"] == 4000 and len(read[0]["body"]) == cpr.NETWORK_BODY,
      "a body prints its opening and reports its whole length")
check(read[1]["error"] == "body gone", "an unreadable body is reported, never raised")

print("capture view")
# S445: the capture's text for one page, innerText then its hidden tab panels, printed so a
# blank line between two short heading lines stays visible (section_award() needs them adjacent).
got = {"body": "Horticulture\n\nOverview text",
       "tabPanels": [{"label": "Degrees and Certificates", "text": "Certificate of Achievement\nLandscape Architecture\nHORT 100\tIntro\t3"},
                     {"label": "Search", "text": "Search the catalog for anything at all"}]}
ct = cpr.capture_text(got)
check(ct.startswith("Horticulture\n\nOverview text\n\n[Tab: Degrees and Certificates]\nCertificate of Achievement")
      and "Search the catalog" not in ct,
      "the capture view is the visible text with the course-bearing tab panels appended, as best_text reads it")
check(cpr.unfolded("A\n\n\n  \nB\nC") == "A\n(blank)\nB\nC",
      "a run of blank lines prints once as (blank), short lines stay one a line")
_long = "".join("%d," % i for i in range(30000))
_parts = cpr.unfolded("A\n%s\nB" % _long).split("\n")
check(_parts[0] == "A" and _parts[-1] == "B" and _parts[1].startswith("(part 1 of 5) 0,1,2,")
      and max(len(x) for x in _parts) < cpr.LINE_CHARS + 30
      and "".join(x.split(") ", 1)[1] for x in _parts[1:-1]) == _long,
      "a line past the log's own limit prints in numbered parts that join back into it (Rio Hondo's 365,304 characters)")
check(cpr.unfolded("\n".join("x%d" % i for i in range(5)), cap=3).endswith("x2\n(2 more lines)"),
      "a long page prints its first CAPTURE_LINES lines and says how many it left")
# A filing read (S690, NOCE's Kids College page past 1,400 lines) raises the caps from its plan, within ceilings.
check(cpr.plan_cap({}, "capture_lines", cpr.CAPTURE_LINES, cpr.CAPTURE_LINES_MAX) == cpr.CAPTURE_LINES,
      "a plan that names no cap keeps the default")
check(cpr.plan_cap({"capture_lines": 5000}, "capture_lines", cpr.CAPTURE_LINES, cpr.CAPTURE_LINES_MAX) == 5000,
      "a plan raises the capture view's line cap")
check(cpr.plan_cap({"capture_lines": 10}, "capture_lines", cpr.CAPTURE_LINES, cpr.CAPTURE_LINES_MAX) == cpr.CAPTURE_LINES,
      "a plan never lowers a cap")
check(cpr.plan_cap({"pdf_page_cap": 10 ** 6}, "pdf_page_cap", cpr.PDF_PAGE_CAP, cpr.PDF_PAGE_CAP_MAX) == cpr.PDF_PAGE_CAP_MAX,
      "a plan never passes the ceiling")
check(cpr.plan_cap({"pdf_page_cap": "x"}, "pdf_page_cap", cpr.PDF_PAGE_CAP, cpr.PDF_PAGE_CAP_MAX) == cpr.PDF_PAGE_CAP,
      "a cap that is not a number keeps the default")
_many = ["Ironworker %d" % i for i in range(30)]
check(len(cpr.pdf_pages_to_print(_many, pat)) == cpr.PDF_PAGE_CAP
      and len(cpr.pdf_pages_to_print(_many, pat, cap=cpr.plan_cap({"pdf_page_cap": 30}, "pdf_page_cap",
                                                                  cpr.PDF_PAGE_CAP, cpr.PDF_PAGE_CAP_MAX))) == 30,
      "a raised PDF page cap prints every page that names a keyword")
_lines = "\n".join("x%d" % i for i in range(1500))
_buf = io.StringIO()
with contextlib.redirect_stdout(_buf):
    cpr.print_page(1, {"url": "https://x.edu/kids/", "kind": "html", "capture_view": True, "text": _lines},
                   pat, {"capture_lines": 2000})
check("x1499" in _buf.getvalue() and "more lines" not in _buf.getvalue(),
      "print_page prints a capture view whole under the plan's raised cap")
_buf = io.StringIO()
with contextlib.redirect_stdout(_buf):
    cpr.print_page(1, {"url": "https://x.edu/kids/", "kind": "html", "capture_view": True, "text": _lines}, pat, {})
check("(100 more lines)" in _buf.getvalue(), "print_page keeps the default cap for a plan that names none")
_pdf = {"url": "https://x.edu/catalog.pdf", "kind": "pdf", "pages": ["Ironworker\nACCT 1\nAccounting I\n3 Units"]}
_buf = io.StringIO()
with contextlib.redirect_stdout(_buf):
    cpr.print_page(1, _pdf, pat, {"pdf_unfolded": True})
check("ACCT 1\nAccounting I\n3 Units" in _buf.getvalue(), "pdf_unfolded prints a PDF page line for line")
_buf = io.StringIO()
with contextlib.redirect_stdout(_buf):
    cpr.print_page(1, _pdf, pat, {})
check("ACCT 1 · Accounting I · 3 Units" in _buf.getvalue(), "a plan without pdf_unfolded keeps the folded PDF print")
# "pdf_section" (S880): one part of a PDF outline, never the lines that name its staff.
_outline = {"url": "https://x.edu/cor.pdf", "kind": "pdf", "pages": [
    "COURSE OUTLINE\nOriginator: Pat Doe\nB. COURSE LEARNING OUTCOMES\nSLO #1 Weld a joint.\nReviewed by Pat Doe on 1/1/2020\npat@x.edu",
    "SLO #2 Cut a joint.\nIII. OUTLINE OF SUBJECT MATTER\nJoints", "Course created by Pat Doe on 1/1/1990"]}
_sec = {"pdf_section": {"from": "LEARNING OUTCOMES", "to": "OUTLINE OF SUBJECT MATTER"}}
_buf = io.StringIO()
with contextlib.redirect_stdout(_buf):
    cpr.print_page(1, _outline, pat, _sec)
check("SLO #1 Weld a joint.\n(a line left out: it may name staff)\n(a line left out: it may name staff)\nSLO #2 Cut a joint.\n"
      in _buf.getvalue() and "Pat" not in _buf.getvalue() and "pat@" not in _buf.getvalue() and "Joints" not in _buf.getvalue(),
      "a plan's pdf_section prints that section alone, and no line that names staff")
check(cpr.pdf_section_lines(["LEARNING\nAdvisor: A Name\nAdvisors : Two Names\nCareers: academic advisor, financial advisor"],
                            {"from": "LEARNING", "to": "Z"})
      == ["LEARNING", "(a line left out: it may name staff)", "(a line left out: it may name staff)",
          "Careers: academic advisor, financial advisor"],
      "a catalog's Advisor label is a staff line too, and a career that is an advisor's stays")
check(cpr.pdf_section_lines(["A\nB"], {"from": "LEARNING", "to": "Z"}) == []
      and len(cpr.pdf_section_lines(["LEARNING\n" + "x\n" * 99], {"from": "LEARNING", "to": "Z", "lines": 7})) == 7,
      "a section no line opens prints nothing, and one with no end stops at the plan's line cap")
# "part" (S881): the lines a page of a plan names, whatever its kind, and no contact line among them.
print("part")
def _printed(rec, plan=None):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        cpr.print_page(1, {"url": "https://x.edu/welding/", "answers": [], **rec}, pat, plan or {})
    return buf.getvalue()
_page = """Welding Certificate

Physics
Welding Certificate
Print Options
WELD 1 Safety 3
Program Coordinator: Pat Doe
Pat Doe, (555) 555-0123
Pat Doe, 555/555-0123
Dean: Sam Roe
Total Units 3
Contact Us
Pat Doe"""
_part = {"from": "^Welding Certificate\\nPrint", "to": "^Contact"}
_left = "(a line left out: it may name staff)"
_want = "\n".join(["Welding Certificate", "Print Options", "WELD 1 Safety 3", _left, _left, _left, _left, "Total Units 3"])
check("Physics" in _printed({"kind": "html", "text": _page}) and "Pat Doe" in _printed({"kind": "html", "text": _page}),
      "a short page with no part prints whole, so a question that needs a few of its lines names them")
for _kind in ({"kind": "html", "text": _page}, {"kind": "html", "text": _page, "capture_view": True},
              {"kind": "html", "text": _page, "cq_view": {"entry": {"id": 7, "text": "Welding Certificate"}, "codes": ["WELD 1"]}}):
    _out = _printed({**_kind, "part": _part})
    check("--- the lines the plan names (8 of 12) ---\n%s\n" % _want in _out and "Pat" not in _out and "Physics" not in _out and "Contact" not in _out,
          "a page's part prints that part alone, with no contact line: %s" % sorted(set(_kind) - {"kind", "text"}))
_out = _printed({"kind": "html", "text": "x", "part": {"only": "welding"}, "cq_view": {
    "entry": {"id": 7, "text": "Welding Certificate"}, "rows": ["block 0 depth 1 row WELD 1"], "more_programs": [{"id": 8, "text": "Welding A.S."}, {"id": 9, "text": "Art"}]}})
check("the entry: id 7 · Welding Certificate · aliaspath None\nblock 0 depth 1 row WELD 1\n" in _out and "(1 of 3) ---\nid 8 · Welding A.S.\n" in _out and "Art" not in _out,
      "a catalog entry's part stands under its own title and the rows of its course blocks, and names the entries under it")
check("OUTCOMES\nWeld a joint." in _printed({"kind": "html", "text": "x", "capture_view": True, "dropped_panels": [["OUTCOMES", "Weld a joint.\nend"]],
                                            "part": {"from": "^OUTCOMES", "to": "^end"}}), "a tab panel the capture leaves out is part of the page")
_book = {"kind": "pdf", "pages": ["Biology ..... 3\nHistory ..... 4", "Biology\nA degree", "BIOL 1\nTotal\nHistory"], "text": "x"}
check("[pdf page 2]\nBiology\nA degree\n[pdf page 3]\nBIOL 1\n" in _printed({**_book, "part": {"span": [2, 3], "from": "^Biology", "to": "^Total"}})
      and "[pdf page 1]" not in _printed({**_book, "part": {"span": [2, 3], "from": "^Biology", "to": "^Total"}}),
      "a PDF's part says the page of each line, and its span passes the table of contents by")
check(cpr.part_lines(_book["pages"], {"only": "biol"}, numbered=True) == ["[pdf page 1]", "Biology ..... 3", "[pdf page 2]", "Biology", "[pdf page 3]", "BIOL 1"],
      "only keeps the lines that match")
_json = '[{"id":1,"text":"Biology 2.0"},{"id":2,"text":"History"},{"id":3,"text":"Biology"}]'
check(cpr.part_lines([_json], {"break": '\\{"id"', "only": '"Biology', "width": 27}) == ['{"id":1,"text":"Biology 2.0', '{"id":3,"text":"Biology"}]'],
      "a vendor's one-line JSON breaks at each entry, and width cuts it")
check(cpr.part_lines(["A to B\nB\nC"], {"from": "^A", "to": "B"}) == ["A to B"], "the line that opens a part never closes it")
check(cpr.part_lines(["A\nB"], {"from": "^Z"}) == [] and "(no line opens it)" in _printed({"kind": "html", "text": "A", "part": {"from": "^Z"}})
      and len(cpr.part_lines(["x\n" * 500], {})) == cpr.PART_LINES and len(cpr.part_lines(["x\n" * 500], {"lines": 7})) == 7,
      "a part no line opens says so, and one with no end stops at its cap")
check("the lines" not in _printed({"kind": "html", "access": "refused", "text": "", "part": _part}), "a page that was refused prints no part")
_sets = [line for line in open(cpr.__file__, encoding="utf-8").read().split("\n") if re.search(r'\["answers"\], .*= ', line)]
check(len(_sets) == 3 and all('["part"]' in line.split(" = ")[0] and '"part"' in line.split(" = ")[1] for line in _sets),
      "the plan's part goes with each page the reader prints: a page it asks for or follows, a form's answer, and the pages after it: %r" % _sets)
check(_printed({"kind": "html", "text": _page, "part": [{"only": "^WELD 1"}, {"only": "^Total"}]}).count("--- the lines the plan names (1 of 12) ---") == 2,
      "a page may name several parts")

# "markup" (S880): what a click would open, read from the page's own markup (Cerritos's CSLO Statements page).
print("markup")
_FAKE = """
const el = (tag, text, attrs, kids) => ({tagName: tag.toUpperCase(), textContent: text, id: attrs.id || '',
  attributes: Object.entries(attrs).map(([name, value]) => ({name, value})), getAttribute: n => attrs[n] ?? null,
  querySelectorAll: () => kids || []});
const parts = {weld: el('div', '  WELD 50\\n Outcomes ', {id: 'weld'}, [el('iframe', '', {src: 'https://x.edu/weld'})])};
const all = [el('a', 'Welding', {href: '#weld', style: 'color:red', 'data-program': 'WELD'}),
             el('button', 'English', {onclick: "openProgram('ENGL')"}), el('a', 'Contact Us', {href: '/contact'})];
globalThis.document = {querySelectorAll: () => all, getElementById: id => parts[id] || null};
console.log(JSON.stringify((%s)(['^(welding|english)$', 5])));
""" % cpr.MARKUP_JS
if shutil.which("node"):
    _got = json.loads(subprocess.run(["node", "-e", _FAKE], capture_output=True, text=True, check=True).stdout)
    check([(e["tag"], e["text"], e["attrs"]) for e in _got] == [
        ("a", "Welding", {"href": "#weld", "data-program": "WELD"}), ("button", "English", {"onclick": "openProgram('ENGL')"})],
        "markup reads each matching element's attributes as written, its style left out (%s)" % _got)
    check(_got[0]["opens"] == {"id": "weld", "text": "WELD 50 Outcomes", "frames": ["https://x.edu/weld"]} and _got[1]["opens"] is None,
          "a link to a part of the page shows that part's words and frames")
    _buf = io.StringIO()
    with contextlib.redirect_stdout(_buf):
        cpr.print_page(1, {"url": "https://x.edu/slo.htm", "kind": "html", "markup": _got, "text": "short"}, pat, {})
    check("<a> Welding | href='#weld' data-program='WELD'" in _buf.getvalue()
          and "opens #weld: WELD 50 Outcomes [frame https://x.edu/weld]" in _buf.getvalue()
          and "onclick=\"openProgram('ENGL')\"" in _buf.getvalue(), "print_page prints the markup, one element a line")

dp = cpr.dropped_panels(got)
check([d[0] for d in dp] == ["Search"] and dp[0][1].startswith("Search the catalog"),
      "the capture view lists each tab panel the capture leaves out, with its text")
_tab = {"tabPanels": [{"label": "LEARNING OUTCOMES", "text": "a" * 5273}]}
check(cpr.dropped_panels(_tab)[0][1] == "a" * cpr.DROPPED_CAP + "\n(2273 more characters)",
      "a left-out tab past the cap says how many characters it left (Victor Valley's Criminal Justice, 5,273)")
check(cpr.dropped_panels(_tab, cpr.plan_cap({"panel_chars": 20000}, "panel_chars", cpr.DROPPED_CAP,
                                            cpr.DROPPED_CAP_MAX))[0][1] == "a" * 5273,
      "a plan raises the cap of a left-out tab, so its outcomes print whole")

# ── network_find (S484): the stretch of a long body around each string the plan names ──
body = "x" * 3000 + '"code":"ENGM 622","lectureHours":{"min":108}' + "y" * 3000 + '"lectureHours":0'
found = cpr.network_find(body, ("lectureHours", "absent"))
check([f["find"] for f in found] == ["lectureHours", "lectureHours"]
      and "ENGM 622" in found[0]["text"] and len(found[0]["text"]) <= 2 * cpr.NETWORK_FIND_SPAN + len("lectureHours"),
      "network_find prints each place a named string occurs, with the stretch around it, past NETWORK_BODY")
check(len(cpr.network_find("ab" * 50, ("ab",))) == cpr.NETWORK_FIND_CAP,
      "network_find stops at NETWORK_FIND_CAP places a string")

# ── plan_delay (S647): a plan may slow its read, never speed it ──
check(cpr.plan_delay({}, None) == 4000 and cpr.plan_delay({}, "4000") == 4000,
      "a plan naming no delay reads at the workflow's 4 s")
check(cpr.plan_delay({"delay_ms": 12000}, "4000") == 12000,
      "Glendale's tab read names 12 s and reads at 12 s")
check(cpr.plan_delay({"delay_ms": 500}, "4000") == 4000 and cpr.plan_delay({"delay_ms": "x"}, "4000") == 4000,
      "a plan never reads faster than the workflow's delay, and a delay that is no number is ignored")

# ── read_hand_filed_copy (S714): a page "hand_filed": true reads the college's hand-filed copy, and no other address ──
import _program_requirements_college as _C  # noqa: E402
_saved = (_C.hand_filed_meta, _C.hand_filed, _C.read_hand_filed)
_meta = {"url": "https://arc.losrios.edu/catalog/compiled-catalog/arc-catalog-26-27.pdf",
         "copy_url": "https://arc.losrios.edu/catalog/compiled-catalog/arc-catalog-26-27.pdf", "sha256": "ab"}
_asked = []
try:
    _C.hand_filed_meta = lambda college: ("x.json", _meta) if college == "American River College" else None
    _C.hand_filed = lambda college: (_asked.append(college), {"meta": _meta, "data": b"%PDF"})[1]
    _C.read_hand_filed = lambda hf: {"url": hf["meta"]["url"], "status": None, "access": "hand_filed", "bytes": 4,
                                     "extractor": "pypdf", "pages": ["Diesel Technology Certificate", "DESL 101 3"]}
    got = cpr.read_hand_filed_copy("American River College", _meta["url"], cpr.keyword_re(["\\S"]))
    check(got["kind"] == "pdf" and got["access"] == "hand_filed" and got["pages"] == ["Diesel Technology Certificate",
          "DESL 101 3"] and got["chars"] == len("Diesel Technology Certificate\n\nDESL 101 3"),
          "a hand_filed page reads the record's file page for page, as the capture reads it")
    other = cpr.read_hand_filed_copy("American River College", "https://arc.losrios.edu/catalog", cpr.keyword_re(["x"]))
    check(other["access"] == "not_the_hand_filed_copy" and not other.get("pages") and _asked == ["American River College"],
          "a hand_filed page naming another address is refused before any fetch")
    none = cpr.read_hand_filed_copy("Folsom Lake College", _meta["url"], cpr.keyword_re(["x"]))
    check(none["access"] == "no_hand_filed_record" and _asked == ["American River College"],
          "a college with no hand-filed record reads nothing")
finally:
    _C.hand_filed_meta, _C.hand_filed, _C.read_hand_filed = _saved

# ── stop_on_refusal (S880): a plan that says so asks a host nothing more once it has said no ──
import tempfile  # noqa: E402
import types  # noqa: E402
import _program_requirements_pilot as _P  # noqa: E402


def _run(answers, **plan):
    """main() over one page an answer, two hosts at most, with a reader that gives each page its answer."""
    asked = []

    def read_one(reader, url, pattern, cache, **kw):
        asked.append(url)
        return cpr.finish(dict({"url": url, "final_url": url, "kind": "html", "text": "Outcomes"}, **answers[url]), pattern)
    saved = (_P.open_reader, cpr.read_one, cpr.load_procedure)
    with tempfile.NamedTemporaryFile("w", suffix=".json") as fh:
        json.dump(dict({"college": "X College", "keywords": ["Outcomes"], "pages": [{"url": u, "answers": ["o"]} for u in answers]}, **plan), fh)
        fh.flush()
        buf = io.StringIO()
        try:
            _P.open_reader = lambda delay: (types.SimpleNamespace(stop=lambda: None), types.SimpleNamespace(close=lambda: None),
                                            types.SimpleNamespace(loads=len(asked)))
            cpr.read_one, cpr.load_procedure = read_one, lambda college: None
            with contextlib.redirect_stdout(buf):
                cpr.main([fh.name])
        finally:
            _P.open_reader, cpr.read_one, cpr.load_procedure = saved
    rows = [json.loads(l) for l in buf.getvalue().split("JSON BEGIN ===")[1].split("=== COLLEGE")[0].strip().split("\n")]
    return [u.rsplit("/", 1)[1] for u in asked], [r["access"] for r in rows], [r["error"] for r in rows]


OK, NO = {"access": "ok", "status": 200}, {"access": "blocked", "status": 403}
FIVE = {"https://a.edu/1": OK, "https://a.edu/2": NO, "https://a.edu/3": OK, "https://b.edu/4": OK, "https://a.edu/5": OK}
got = _run(FIVE, stop_on_refusal=True)
check(got[0] == ["1", "2", "4"] and got[1] == ["ok", "blocked", "not_asked", "ok", "not_asked"]
      and got[2][2] == "a.edu is asked nothing more: at page 2 it refused the page",
      "stop_on_refusal: after a refusal the host is asked nothing more, another host still is, and each page left says why")
check(_run(FIVE)[0] == ["1", "2", "3", "4", "5"], "a plan that does not say so reads its whole list, as before")
for answer, words in (({"access": "robots_disallow"}, "robots.txt"), ({"access": "challenge"}, "bot check"),
                      ({"access": "ok", "status": 200, "final_url": "https://sso.a.edu/login?next=1"}, "sign-in")):
    got = _run({"https://a.edu/1": answer, "https://a.edu/2": OK}, stop_on_refusal=True)
    check(got[0] == ["1"] and words in (got[2][1] or ""), "stop_on_refusal: %s ends the reading" % words)
DOWN, GONE = {"access": "unreachable", "status": None}, {"access": "not_found", "status": 404}
check(_run({"https://a.edu/1": DOWN, "https://a.edu/2": OK, "https://a.edu/3": DOWN, "https://a.edu/4": DOWN, "https://a.edu/5": OK},
           stop_on_refusal=True)[0] == ["1", "2", "3", "4"]
      and _run({"https://a.edu/1": GONE, "https://a.edu/2": OK}, stop_on_refusal=True)[0] == ["1", "2"],
      "stop_on_refusal: two loads running that reach nothing end it; one does not, nor does a page that is gone")
check(cpr.refusal({"url": "https://a.edu/programs/signing-interpreter", "final_url": "https://a.edu/programs/signing-interpreter/"}) is None
      and cpr.refusal({"url": "https://a.edu/login-help", "final_url": "https://a.edu/login-help/"}) is None,
      "a page whose own name holds such a word is no sign-in")

# ── robots (S881): the host's robots.txt, quoted, and no other address of the host ──
class _Robots:
    """A reader whose hosts answer robots.txt from FILES; any other address, or a page load, is a failure of the test."""
    FILES = {"https://closed.edu/robots.txt": (200, "User-agent: *\nDisallow: /\n\n# Contact: web@closed.edu\n", {}),
             "https://none.edu/robots.txt": (404, "Not here", {}),
             "https://guarded.edu/robots.txt": (202, "", {"x-amzn-waf-action": "challenge"})}

    def __init__(self):
        self.robots, self.asked, self.loads = {}, [], 0
        self.request = types.SimpleNamespace(get=self._get)

    def _get(self, url, timeout=0):
        self.asked.append(url)
        if url not in self.FILES:
            raise OSError("no such host")
        status, body, headers = self.FILES[url]
        return types.SimpleNamespace(ok=status < 400, status=status, headers=headers, text=lambda: body)

    def load(self, url):
        raise AssertionError("a page of the host was loaded: " + url)


def _robots(url, reader=None):
    reader, buf = reader or _Robots(), io.StringIO()
    rec = cpr.read_robots(reader, url, pat)
    with contextlib.redirect_stdout(buf):
        cpr.print_page(1, rec, pat, {})
    return reader, rec, buf.getvalue()


reader, rec, shown = _robots("https://closed.edu/courses/list")
check(reader.asked == ["https://closed.edu/robots.txt"] and rec["access"] == "ok" and "User-agent: *\nDisallow: /\n" in shown,
      "robots: one request for the host's robots.txt, and its lines print though they close every path")
check("web@closed.edu" not in shown, "robots: a line with a contact is left out")
check(reader.robots == {"https://closed.edu/": rec["text"]} and cpr.refusal(rec) is None,
      "robots: the Reader keeps the answer, so a later page of the host obeys it")
check(_robots("https://none.edu/")[1]["access"] == "not_found" and _robots("https://none.edu/")[0].robots == {"https://none.edu/": None}
      and "line for line" not in _robots("https://none.edu/")[2], "robots: a host with no such file says not_found, and no rule prints")
reader, rec, shown = _robots("https://guarded.edu/")
check(rec["access"] == "challenge" and "Disallow: /" in reader.robots["https://guarded.edu/"] and not rec.get("text"),
      "robots: a bot check in its place closes the host for the rest of the run")
check(_robots("https://gone.edu/")[1]["access"] == "unreachable", "robots: a host that does not answer is unreachable, never open")
import _program_source_census as _Census  # noqa: E402
_was, _Census._blocked_entry = _Census._blocked_entry, lambda url: {"host": "listed.edu"}
try:
    reader, rec, _ = _robots("https://listed.edu/")
finally:
    _Census._blocked_entry = _was
check(reader.asked == [] and rec["access"] == "skipped_listed", "robots: a host on the blocked list is asked nothing")

# ── cq_outcomes (S880): a curriQunet entry read for its program outcomes alone ──
LIST = ('<div class="s"><style>.outcome {margin: 0}</style><p>About it.</p><h5>Learning Outcome(s)</h5><ol><li>Weld a <b>j</b>oint.</li>'
        '<li>Read a plan.</li></ol></div>')
NODES = {
    "_getPage?catalogId=7&id=11": {"page": {"id": 11, "text": "Welding, A.S. Degree", "aliaspath": "1/2/11"}, "body": [{"text": LIST}]},
    "_getPage?catalogId=7&id=12": {"page": {"id": 12, "text": "Baking - Certificate", "aliaspath": "1/2/12"},
                                   "header": [{"text": "<p>BAKING - CERTIFICATE</p>"}], "body": [{"navlist": [{"id": 90}]}]},
    "_getNavigation?id=7&parentId=90": {"navs": [{"id": 91, "text": "Requirements"}, {"id": 92, "text": "Program Summary"},
                                                 {"id": 93, "text": ""}]},
    "_getPage?catalogId=7&id=92": {"page": {"id": 92, "text": "Program Summary"}, "body": [{"text": LIST}]},
    "_getPage?catalogId=7&id=91": {"page": {"id": 91, "text": "Requirements"}, "body": [{"text": "<p>BAKE 1</p>"}]},
    "_getPage?catalogId=7&id=2": {"page": {"id": 2, "text": "Programs"}, "body": [{"navlist": [{"id": 80}]}]},
    "_getNavigation?id=7&parentId=80": {"navs": [{"id": 13, "text": "Math - AS-T", "aliaspath": "1/2/math-ast"}]},
    "_getPage?catalogId=7&id=13": {"page": {"id": 13, "text": "Math - AS-T", "aliaspath": "1/2/math-ast"},
                                   "body": [{"text": "<style>.outcome {}</style><h5>Learning Outcomes</h5><p>Prove a theorem.</p>"}]},
    "_getPage?catalogId=7&id=14": 403,
}


class _Json:
    """A reader whose catalog answers from NODES and which waits for nothing."""
    delay, loads = 0, 0

    def __init__(self):
        self.asked, self.request = [], types.SimpleNamespace(get=self._get)

    def _robots_for(self, url):
        return None

    def _get(self, url, timeout=0):
        self.asked.append(url.split("/Catalog/")[1])
        got = NODES.get(self.asked[-1], 404)
        return types.SimpleNamespace(ok=not isinstance(got, int), status=got if isinstance(got, int) else 200, json=lambda: got)


def _entry(path, cache):
    r = _Json()
    return r.asked, cpr.read_one(r, "https://x.curriqunet.com/catalog/iq/" + path, pat, cache, cq_catalog=7, cq_outcomes=True)


cache = {}
asked, rec = _entry("1/2/11", cache)
check(rec["cq_outcomes"]["outcomes"] == ["Weld a joint.", "Read a plan."] and rec["cq_outcomes"]["heading"] == "Learning Outcome(s)"
      and len(asked) == 1 and rec["access"] == "ok" and rec["cq_outcomes"]["html"].startswith("Learning Outcome(s)</h5><ol>")
      and "margin" not in json.dumps(rec["cq_outcomes"]["head"]),
      "cq_outcomes: outcomes on the entry's own page take one call, and the style sheet is no part of its words")
asked, rec = _entry("1/2/12", cache)
check(rec["cq_outcomes"]["found_on"] == 92 and [r[0] for r in rec["cq_outcomes"]["read"]] == [12, 92] and len(asked) == 3
      and rec["cq_outcomes"]["head"][0] == "BAKING - CERTIFICATE",
      "cq_outcomes: an entry of tabs is read Summary first, and no tab after the one that prints them")
asked, rec = _entry("1/2/math-ast", cache)
again, _ = _entry("1/2/math-ast", cache)
check(rec["cq_outcomes"]["node"] == "13" and len(asked) == 3 and len(again) == 1 and rec["cq_outcomes"]["outcomes"] == []
      and rec["cq_outcomes"]["unlisted"] == ["Learning Outcomes\nProve a theorem."] and rec["access"] == "ok",
      "cq_outcomes: an address that ends in a word is found in its section's list, read once; outcomes in no list print their text")
asked, rec = _entry("1/2/14", cache)
check(rec["access"] == "blocked" and cpr.refusal(rec) == "it refused the page" and _entry("1/2/nobody", cache)[1]["access"] == "unreachable",
      "cq_outcomes: a refused call is a refusal, and an entry its section does not list says so")
_buf = io.StringIO()
with contextlib.redirect_stdout(_buf):
    cpr.print_page(1, _entry("1/2/11", cache)[1], pat, {})
check(json.loads(_buf.getvalue().strip().split("\n")[-1])["outcomes"] == ["Weld a joint.", "Read a plan."],
      "cq_outcomes: the entry prints as one JSON line")

# The procedure line: what the record holds and when it last changed, from the columns that say so.
import _program_requirements_pilot as _P  # noqa: E402
_asked, _get_was = [], _P._get
_P._get = lambda path: _asked.append(path) or [{"procedure": {"hosts": [{"host": "catalog.example.edu", "access": "open"}], "steps": [1, 2], "nuances": []},
                                                "procedure_at": "2026-10-11T00:10Z", "procedure_by": "someone@example.edu"}]
_out = io.StringIO()
with contextlib.redirect_stdout(_out):
    _proc = cpr.load_procedure("Example College")
_P._get = _get_was
check(_proc and "1 hosts, 2 steps, 0 nuances; last changed 2026-10-11T00:10Z\n" in _out.getvalue(), "the procedure line gives the counts and the time")
check("@" not in _out.getvalue() and "procedure_by" not in _asked[0], "the procedure line and its read take the counts and the time alone")

# The workflow's own choice of plans, run as the workflow runs it. A push that merges main brings along the plans main
# holds; each was read when it was written, and reading it again asks a college's site twice for nothing (S880).
import subprocess  # noqa: E402
import tempfile  # noqa: E402
import yaml  # noqa: E402

_steps = yaml.safe_load(open(".github/workflows/college-page-read.yml", encoding="utf-8"))["jobs"]["read"]["steps"]
_read = next(s["run"] for s in _steps if s.get("name") == "Read")
with tempfile.TemporaryDirectory() as _d:
    _bin, _origin, _work = (os.path.join(_d, x) for x in ("bin", "origin.git", "work"))
    os.mkdir(_bin)
    with open(os.path.join(_bin, "python3"), "w") as f:   # the reader's stand-in names the plan it was given
        f.write('#!/bin/sh\n[ "$1" = "-c" ] && exit 1\necho "READ $2"\n')
    os.chmod(os.path.join(_bin, "python3"), 0o755)
    _env = dict(os.environ, GIT_CONFIG_GLOBAL="/dev/null", GIT_CONFIG_SYSTEM="/dev/null", GIT_AUTHOR_NAME="t", GIT_AUTHOR_EMAIL="t@example.edu",
                GIT_COMMITTER_NAME="t", GIT_COMMITTER_EMAIL="t@example.edu")

    def _git(*a):
        subprocess.run(["git", *a], cwd=_work, env=_env, check=True, capture_output=True)

    def _plan(name, text, message):
        os.makedirs(os.path.join(_work, "kb/college_reads"), exist_ok=True)
        with open(os.path.join(_work, "kb/college_reads", name + ".json"), "w") as f:
            f.write(text)
        _git("add", "-A")
        _git("commit", "-qm", message)

    def _reads(event="push", plan=""):
        r = subprocess.run(["bash", "-e", "-c", _read], cwd=_work, capture_output=True, text=True,
                           env=dict(_env, PATH=_bin + os.pathsep + os.environ["PATH"], EVENT=event, PLAN=plan))
        assert r.returncode == 0, r.stderr
        return re.findall(r"READ kb/college_reads/(\w+)\.json", r.stdout)

    subprocess.run(["git", "init", "-q", "--bare", _origin], env=_env, check=True)
    subprocess.run(["git", "init", "-q", "-b", "main", _work], env=_env, check=True)
    _git("remote", "add", "origin", _origin)
    _plan("first", "{}", "main starts")
    _git("push", "-q", "origin", "main")
    _git("checkout", "-qb", "claude/work")
    _plan("mine", "{}", "a branch writes its plan")
    check(_reads() == ["mine"], "a push reads the plan it adds")
    _git("checkout", "-q", "main")
    _plan("theirs", "{}", "another branch's plan reaches main")
    _git("push", "-q", "origin", "main")
    _git("checkout", "-q", "claude/work")
    _git("merge", "-q", "--no-ff", "-m", "Merge main", "main")
    check(_reads() == [], "a push that merges main reads none of the plans main holds")
    _plan("theirs", '{"again": 1}', "a branch changes a plan main holds")
    check(_reads() == ["theirs"], "a push that changes a plan main holds reads it")
    check(_reads("workflow_dispatch", "first") == ["first"], "a read asked for by name is read, whatever main holds")

if FAILS:
    print("\n%d FAILED" % len(FAILS))
    sys.exit(1)
print("\nall passed")
