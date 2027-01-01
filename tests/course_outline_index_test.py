#!/usr/bin/env python3
"""Guards for kb/_course_outline_index.py (S373; Sam, Open Asks Sheet 70 card 3,
"Every course in the loaded records", and "start the Riverside course index").

One spelling per course code, as the program records and the outline lists print
them, and the courses the loaded records name for the three RCCD colleges. Pure
stdlib; run from the repo root.
"""
import contextlib
import io
import gzip
import importlib.util
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("idx", os.path.join(ROOT, "kb", "_course_outline_index.py"))
idx = importlib.util.module_from_spec(spec)
spec.loader.exec_module(idx)

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


cases = {"ACC-1A": "ACC 1A", "ACC 1A": "ACC 1A", "acc 1a": "ACC 1A", "ACC 19L": "ACC 19L",
         "KIN-A11": "KIN A11", "COS-60A1": "COS 60A1", "ADJ-R1A2": "ADJ R1A2",
         "ACCT 116A": "ACCT 116A", "CHIL 291D": "CHIL 291D",
         "ADJ-B1B": "ADJ B1B", "ADJ B1B": "ADJ B1B", "ARTH C1100H": "ARTH C1100H",
         "Course Outline: ACC-1A Principles of Accounting I": "ACC 1A",
         # Santa Barbara City's noncredit numbers lead with NC; the subject stays in the key (S788n).
         "ESLN NC000": "ESLN NC000", "ACTV NC101": "ACTV NC101", "esln-nc000": "ESLN NC000"}
got = {k: idx.norm_code(k) for k in cases}
check("1 one spelling per course: a hyphen or a space, either case; RCCD's letter-led and A1-suffixed numbers; "
      "a common course number (C1100) keeps its letter",
      got == cases, {k: v for k, v in got.items() if v != cases[k]})
check("1 text with no course code reads none", idx.norm_code("Dashboard") is None and idx.norm_code("") is None)

wanted = idx.record_codes(["riverside_city", "moreno_valley", "norco"])
union = set().union(*wanted.values())
check("2 the loaded RCCD records name over a thousand courses, each read to one spelling",
      all(len(v) > 500 for v in wanted.values()) and len(union) > 1000
      and all(idx.norm_code(c) == c for c in union), {k: len(v) for k, v in wanted.items()})
check("2 'ACC 1A' and 'ACC-1A' in the records are one course", "ACC 1A" in union and "ACC-1A" not in union)

# 4. The curriQunet index (discovery run 38312406074): the page's own search, replayed.
post = ("options%5Bpagesize%5D=25&options%5Bpage%5D=0&options%5BtitleFilter%5D=&options%5BentityTypeId%5D=1")
check("4 the captured search body takes this page's size and number, the rest kept",
      idx.with_page(post, 200, 3) == "options%5Bpagesize%5D=200&options%5Bpage%5D=3&options%5BtitleFilter%5D=&options%5BentityTypeId%5D=1"
      and idx.with_page("options[pagesize]=25&options[page]=0", 50, 1) == "options[pagesize]=50&options[page]=1")
rows = [
    {"CourseId": 1, "SubjectCode": "ACC", "CourseNumber": "1A", "Title": "Principles of Accounting I",
     "StatusTitle": "Historical", "ProposalTypeTitle": "New Course", "MetaReports": [{"Id": 97, "Title": "Course Outline", "IsPublicReport": True}]},
    {"CourseId": 3794, "SubjectCode": "ACC", "CourseNumber": "1A", "Title": "Principles of Accounting I",
     "StatusTitle": "Active", "ProposalTypeTitle": "Course Minor Modification",
     "MetaReports": [{"Id": 97, "Title": "Course Outline", "IsPublicReport": True}, {"Id": 12, "Title": "Impact Report", "IsPublicReport": True}]},
    {"CourseId": 3800, "SubjectCode": "ACC", "CourseNumber": "1ADE", "Title": "Principles of Accounting I",
     "StatusTitle": "Active", "ProposalTypeTitle": "Distance Education Proposal", "MetaReports": [{"Id": 97, "Title": "Course Outline", "IsPublicReport": True}]},
    {"CourseId": 9001, "SubjectCode": "KIN", "CourseNumber": "A11", "Title": "Yoga", "StatusTitle": "Active",
     "ProposalTypeTitle": "New Course", "MetaReports": []},
]
ix = idx.build_index(rows, "https://rccd.curriqunet.com/")
check("4 the index keeps active outlines only: a historical proposal and a distance education addendum are left out",
      list(ix) == ["ACC 1A", "KIN A11"] and [x["course_id"] for x in ix["ACC 1A"]] == [3794], ix)
check("4 a course's outline address is its CourseId with the report titled for the outline",
      ix["ACC 1A"][0]["reports"] == ["https://rccd.curriqunet.com/Report/Course/GetReport/3794?reportId=97"]
      and ix["KIN A11"][0]["reports"] == [])

# 5. The address form is the host's own (discovery run 38347883491, SDCCD).
sd = "https://sdccd.curriqunet.com/"
sd_rows = [{"CourseId": 18607, "SubjectCode": "AAPI", "CourseNumber": "103", "Title": "Introduction to Pacific Islander Studies",
            "StatusTitle": "Active", "ProposalTypeTitle": "New Credit Course",
            "MetaReports": [{"Id": 4, "Title": "All Fields", "IsPublicReport": True}, {"Id": 493, "Title": "Course Outline Report", "IsPublicReport": True}]}]
sd_links = [sd + "#", sd + "DynamicReports/AllFieldsReportByEntity/18607?entityType=Course&reportId=4",
            sd + "DynamicReports/AllFieldsReportByEntity/18607?entityType=Course&reportId=493"]
form = idx.report_form(sd_links, sd_rows, sd)
check("5 SDCCD's own outline link gives its address form, the course and report ids as slots",
      form == "DynamicReports/AllFieldsReportByEntity/{course_id}?entityType=Course&reportId={report_id}", form)
sd_ix = idx.build_index(sd_rows, sd, form)
check("5 an SDCCD outline address is the dynamic report, the All Fields report left out",
      sd_ix["AAPI 103"][0]["reports"] == [sd + "DynamicReports/AllFieldsReportByEntity/18607?entityType=Course&reportId=493"],
      sd_ix)
rev = dict(sd_rows[0], CourseId=20839, SubjectCode="AAPI", CourseNumber="124", MetaReports=[
    {"Id": 43, "Title": "Course Outline Comparison Report", "IsPublicReport": True,
     "Url": '<a class="dropdown-item comparison-report-link" data-report-id="43" href="#">'},
    {"Id": 1, "Title": "All Fields Comparison Report", "IsPublicReport": True}, {"Id": 4, "Title": "All Fields", "IsPublicReport": True},
    {"Id": 493, "Title": "Course Outline Report", "IsPublicReport": True}])
check("5 a comparison report is no outline: a revision reads its Course Outline Report only",
      idx.outline_reports(rev, sd, form) == [sd + "DynamicReports/AllFieldsReportByEntity/20839?entityType=Course&reportId=493"]
      and idx.outline_reports(dict(rev, MetaReports=[{"Id": 43, "Title": "Outline", "IsPublicReport": True, "Url": 'class="comparison-report-link"'}]),
                              sd, form) == [])
titles = {(t["id"], t["read"]) for t in idx.report_titles(sd_rows + [rev])}
check("5 the run lists every report by id and title, and which one it reads",
      (493, True) in titles and (43, False) in titles and (4, False) in titles, titles)
af = idx.build_index([rev], sd, form, r"^All Fields$")
check("5 a host whose outline prints objectives only reads the report its .run names (SDCCD: All Fields, 4)",
      af["AAPI 124"][0]["reports"] == [sd + "DynamicReports/AllFieldsReportByEntity/20839?entityType=Course&reportId=4"]
      and idx.REPORT_TITLE == "outline", af)
check("5 RCCD's own link gives RCCD's form, so its index is unchanged",
      idx.report_form(["https://rccd.curriqunet.com/Report/Course/GetReport/3794?reportId=97"], rows,
                      "https://rccd.curriqunet.com/") == idx.LEGACY_FORM)
check("5 a link counts only on this host and for a CourseId the search returned; none leaves RCCD's form",
      idx.report_form([sd + "DynamicReports/AllFieldsReportByEntity/99?entityType=Course&reportId=493",
                       "https://other.curriqunet.com/DynamicReports/AllFieldsReportByEntity/18607?entityType=Course&reportId=493"],
                      sd_rows, sd) is None and idx.report_form([], sd_rows, sd) is None)

# A page that shows no outline link as it loads says nothing of its form: the host's newest filed index that learned it does (S881).
import contextlib
import io
with tempfile.TemporaryDirectory() as tmp:
    kept, idx.OUT_DIR, run_id = idx.OUT_DIR, tmp, os.environ.get("GITHUB_RUN_ID")
    form_of = {}
    try:
        for run, links in (("1", []), ("2", sd_links), ("3", []), ("4", [])):
            os.environ["GITHUB_RUN_ID"] = run
            with contextlib.redirect_stdout(io.StringIO()):
                idx.write_index(sd, {"rows": list(sd_rows), "outline_links": links}, {}, 1)
            d = json.load(open(os.path.join(tmp, "index_%s.json" % run)))
            form_of[run] = (d["report_form"] == form, d["report_form_from"])
            # Then file the first as a form the host has since left, and the third as Rio Hondo's of January 1 stands: RCCD's form.
            was = {"1": ("Old/{course_id}?reportId={report_id}", idx.OWN_LINKS), "3": (idx.LEGACY_FORM, "RCCD's default")}.get(run)
            if was:
                with open(os.path.join(tmp, "index_%s.json" % run), "w") as f:
                    json.dump({**d, "report_form": was[0], "report_form_from": was[1]}, f)
        other = idx.form_on_file("https://rccd.curriqunet.com/")
    finally:
        idx.OUT_DIR = kept
        os.environ.pop("GITHUB_RUN_ID", None)
        if run_id is not None:
            os.environ["GITHUB_RUN_ID"] = run_id
check("5 an index whose page shows no outline link takes the form of the host's last index that learned it, and RCCD's only before one",
      form_of == {"1": (False, "RCCD's default"), "2": (True, idx.OWN_LINKS), "3": (True, "the host's own links, in an earlier index"),
                  "4": (True, "the host's own links, in an earlier index")} and other is None, form_of)

# 6. A trigger file main already holds starts nothing (S376): a branch that merged main
# carried #2065's .run, and its next push re-ran the SDCCD index. Every workflow a
# kb/ dot-file starts must gate its work on that file differing from main's.
import glob
import re as _re
gated = {}
for wf in sorted(glob.glob(os.path.join(ROOT, ".github", "workflows", "*.yml"))):
    text = open(wf).read()
    m = _re.search(r"push:.*?paths:\s*\n\s*- '(kb/[^']*/\.[a-z_-]+)'", text, _re.S)
    if not m:
        continue
    trigger = m.group(1)
    jobs = text.split("\njobs:\n", 1)[1]
    names = _re.findall(r"^  ([a-z_-]+):\s*$", jobs, _re.M)
    others = [n for n in names if n != "gate"]
    # A workflow that runs on main only (supabase-migrate.yml since #4043: a migration applies only after its PR
    # merges) cannot diff against main; its gate is that this push changed the trigger since its parent commit.
    main_only = bool(_re.search(r"push:\s*\n\s*branches: \[main\]", text))
    diffed = (("fetch-depth: 2" in jobs and ("git diff --quiet HEAD^ HEAD -- %s" % trigger) in jobs) if main_only else
              ("git fetch -q --depth=1 origin main" in jobs and ("git diff --quiet FETCH_HEAD -- %s" % trigger) in jobs))
    gated[os.path.basename(wf)] = (
        "gate" in names
        and diffed
        and all(_re.search(r"^  %s:\s*\n(?:    .*\n)*?    needs: \[?[^\n]*\bgate\b" % n, jobs, _re.M) for n in others)
        and jobs.count("needs.gate.outputs.go == '1'") >= 1)
check("6 every workflow a kb/ trigger file starts runs only when the pushed file differs from main's (on main, from its parent)",
      {"course-outline-census.yml", "course-outline-index.yml"} <= set(gated) and all(gated.values()), gated)

src = open(os.path.join(ROOT, "kb", "_course_outline_index.py")).read()
check("3 the index reads public pages only and never addresses the database (no Supabase address, REST path, "
      "rpc or PATCH); its one POST is the college's own search, replayed from the page",
      "supabase" not in src.lower() and "/rest/v1" not in src and "/rpc/" not in src and "PATCH" not in src
      and src.count("method: 'POST'") == 1)

# 7. S691: a host whose current outlines carry another status word, one host holding two colleges, and a dashboard
# that posts no search until its Search button is pressed.
socccd = [
    {"CourseId": 16961, "SubjectCode": "ACCT", "CourseNumber": "1A", "StatusTitle": "Archive",
     "ProposalTypeTitle": "Saddleback - New Course", "MetaReports": [{"Id": 201, "Title": "Course Outline", "IsPublicReport": True, "ClientId": 2}]},
    {"CourseId": 20001, "SubjectCode": "ACCT", "CourseNumber": "1A", "StatusTitle": "Approved",
     "ProposalTypeTitle": "Saddleback - Course Modification", "MetaReports": [{"Id": 201, "Title": "Course Outline", "IsPublicReport": True, "ClientId": 2}]},
    {"CourseId": 30001, "SubjectCode": "ACCT", "CourseNumber": "1A", "StatusTitle": "Approved",
     "ProposalTypeTitle": "IVC - Course Modification",
     "MetaReports": [{"Id": 198, "Title": "Official Course Outline of Record", "IsPublicReport": True, "ClientId": 3}]},
]
base_s = "https://saddleback.curriqunet.com/"
check("7 the default keeps Active rows only, so a host's Approved rows wait on its own status words",
      idx.build_index(socccd, base_s) == {})
both = idx.build_index(socccd, base_s, status="Approved|Active")
sb = idx.build_index(socccd, base_s, status="Approved|Active", client="^Saddleback$")
ivc = idx.build_index(socccd, base_s, status="Approved|Active", client="^IVC$")
check("7 status= keeps the host's words (whole word, any case); the Archive row stays out",
      [e["course_id"] for e in both["ACCT 1A"]] == [20001, 30001]
      and idx.keep_row({"StatusTitle": "approved"}, "Approved") and not idx.keep_row({"StatusTitle": "Not Approved"}, "Approved"),
      both)
check("7 client= keeps one college's rows where one host holds two: ACCT 1A is Saddleback's 20001 and IVC's 30001",
      [e["course_id"] for e in sb["ACCT 1A"]] == [20001] and [e["course_id"] for e in ivc["ACCT 1A"]] == [30001],
      (sb, ivc))
check("7 a row's client label: a client field first, then its proposal type's college prefix, then its reports' client id",
      idx.client_of({"ClientTitle": "Irvine Valley College", "ProposalTypeTitle": "Saddleback - New"}) == "Irvine Valley College"
      and idx.client_of(socccd[0]) == "Saddleback"
      and idx.client_of({"ProposalTypeTitle": "New Course", "MetaReports": [{"ClientId": 6}]}) == "client 6"
      and idx.client_of({}) == "")
seen = idx.row_census(socccd)
check("7 a run counts what the search returned: each status, each client, the two together, the field names",
      seen["status_titles"] == {"Approved": 2, "Archive": 1} and seen["client_labels"] == {"Saddleback": 2, "IVC": 1}
      and seen["client_status"]["Saddleback | Approved"] == 1 and "StatusTitle" in seen["row_fields"]
      and idx.row_census([])["row_fields"] == [], seen)


class _Page:
    """A dashboard that posts NewSearch only when its Search button is pressed (Rio Hondo, run 44508907581). It has
    `buttons` Search buttons, and only the one at `posts_at` (in the script's order) posts the search."""
    def __init__(self, posts_on_load=False, buttons=2, posts_at=1):
        self.handler, self.posts_on_load, self.buttons, self.posts_at = None, posts_on_load, buttons, posts_at
        self.pressed = []

    def on(self, _ev, fn):
        self.handler = fn

    def remove_listener(self, _ev, _fn):
        self.handler = None

    def wait_for_timeout(self, _ms):
        pass

    def _post(self, path="Search/NewSearch"):
        class R:
            url, method, post_data, headers = base_s + path, "POST", "options%5Bpagesize%5D=25&options%5Bpage%5D=0", {"accept": "*/*"}
        if self.handler:
            self.handler(R())

    def evaluate(self, js, arg=None):
        if js == idx.PRESS_SEARCH_JS:
            if (arg or 0) >= self.buttons:
                return None
            self.pressed.append(arg or 0)
            self._post("Search/NewSearch" if arg == self.posts_at else "Search/GetSearchFields")
            return {"n": arg or 0, "tag": "BUTTON", "beside_reset": arg == self.posts_at}
        if js == idx.OUTLINE_LINKS_JS:
            return []
        if js == idx.FETCH_JS:
            return {"status": 200, "text": '{"TotalRows": 1, "results": [{"CourseId": 1}]}'}
        return None


class _Reader:
    def __init__(self, page):
        self.page = page

    def load(self, _url):
        if self.page.posts_on_load:
            self.page._post()
        return {"status": 200, "title": "Dashboard"}

    def _robots_for(self, _url):
        return None


_orig = idx.census.robots_allows
idx.census.robots_allows = lambda _r, _u: True
try:
    quiet = _Page()
    got_q = idx.search_all(_Reader(quiet), base_s, 0)
    auto = _Page(posts_on_load=True)
    got_a = idx.search_all(_Reader(auto), base_s, 0)
    none_ = _Page(buttons=0)
    got_n = idx.search_all(_Reader(none_), base_s, 0)
    never = _Page(buttons=5, posts_at=9)
    got_v = idx.search_all(_Reader(never), base_s, 0)
finally:
    idx.census.robots_allows = _orig
check("7 a dashboard that posts no search on load gets its Search buttons pressed in turn until one posts it, and its "
      "own request is replayed; each press records the paths the page posted",
      quiet.pressed == [0, 1] and got_q.get("rows_read") == 1 and "error" not in got_q
      and [p["posted"] for p in got_q.get("pressed_search", [])] == [["/Search/GetSearchFields"], ["/Search/NewSearch"]],
      got_q)
check("7 a dashboard that searches on load is never pressed; one with no Search button keeps the no-NewSearch error",
      auto.pressed == [] and "pressed_search" not in got_a and got_a.get("rows_read") == 1
      and got_n.get("error") == "the page made no NewSearch request" and got_n.get("pressed_search") == [], (got_a, got_n))
check("7 the presses stop at PRESS_TRIES, and a page that never posts its search keeps the no-NewSearch error",
      never.pressed == list(range(idx.PRESS_TRIES)) and got_v.get("error") == "the page made no NewSearch request",
      (never.pressed, got_v))
check("7 the press fills no field and answers no check: the script clicks one button labeled Search and nothing else",
      idx.PRESS_SEARCH_JS.count(".click()") == 1 and "value =" not in idx.PRESS_SEARCH_JS
      and "turnstile" not in idx.PRESS_SEARCH_JS.lower() and "captcha" not in idx.PRESS_SEARCH_JS.lower())
rc = {"ACCT 1A": idx.row_code({"SubjectCode": "ACCT", "CourseNumber": "1", "Code": "ACCT 1A"}),
      "ACCT 1": idx.row_code({"SubjectCode": "ACCT", "CourseNumber": "1", "Code": "ACCT 12"}),
      "ACC 1A": idx.row_code({"SubjectCode": "ACC", "CourseNumber": "1A", "Code": "ACC-1A"}),
      "ACCT 1AH": idx.row_code({"SubjectCode": "ACCT", "CourseNumber": "01", "Code": "ACCT 1AH"}),
      "KIN A11": idx.row_code({"SubjectCode": "KIN", "CourseNumber": "A11", "Code": "BUS 1A"})}
check("7 a row keys by its own full code only where that is its subject and number with a letter suffix (Saddleback's "
      "ACCT 1A and 1B both return CourseNumber 1); another subject, another number or the same code keys as before",
      all(k == v for k, v in rc.items()), rc)
two = idx.build_index([{"CourseId": 1, "SubjectCode": "ACCT", "CourseNumber": "1", "Code": "ACCT 1A", "StatusTitle": "Active",
                        "MetaReports": []},
                       {"CourseId": 2, "SubjectCode": "ACCT", "CourseNumber": "1", "Code": "ACCT 1B", "StatusTitle": "Active",
                        "MetaReports": []}], base_s)
check("7 Saddleback's ACCT 1A and ACCT 1B are two index codes, never two courses under ACCT 1",
      sorted(two) == ["ACCT 1A", "ACCT 1B"], sorted(two))
wf = open(os.path.join(ROOT, ".github", "workflows", "course-outline-index.yml")).read()
check("7 the index workflow passes the .run's status= and client= lines to the index",
      "s/^status=//p" in wf and "--status" in wf and "s/^client=//p" in wf and "--client" in wf)

# 8. S697: Irvine Valley's index on Saddleback's host, with the host's own labels (index run 44887971233 counted
# "Saddleback College" and "Irvine Valley College" in ClientTitle, and the statuses Active (Fully Approved), Archive,
# Obsolete and Approved). Irvine Valley's .run names the status, client and report patterns below.
IVC_STATUS, IVC_CLIENT, IVC_REPORT = r"Active \(Fully Approved\)", r"^Irvine Valley College$", \
    r"^Official Course Outline of Record$"
ivc_rows = [
    {"CourseId": 41001, "SubjectCode": "ACCT", "CourseNumber": "1A", "StatusTitle": "Active (Fully Approved)",
     "ClientTitle": "Irvine Valley College", "ProposalTypeTitle": "Course Modification",
     "MetaReports": [{"Id": 198, "Title": "Official Course Outline of Record", "IsPublicReport": True, "ClientId": 3},
                     {"Id": 310, "Title": "Course Outcome Report", "IsPublicReport": True, "ClientId": 3}]},
    {"CourseId": 41002, "SubjectCode": "ACCT", "CourseNumber": "1A", "StatusTitle": "Archive",
     "ClientTitle": "Irvine Valley College", "ProposalTypeTitle": "Course Modification",
     "MetaReports": [{"Id": 198, "Title": "Official Course Outline of Record", "IsPublicReport": True, "ClientId": 3}]},
    {"CourseId": 41003, "SubjectCode": "BIO", "CourseNumber": "1", "StatusTitle": "Obsolete",
     "ClientTitle": "Irvine Valley College", "ProposalTypeTitle": "New Course",
     "MetaReports": [{"Id": 198, "Title": "Official Course Outline of Record", "IsPublicReport": True, "ClientId": 3}]},
    {"CourseId": 21001, "SubjectCode": "ACCT", "CourseNumber": "1A", "StatusTitle": "Active (Fully Approved)",
     "ClientTitle": "Saddleback College", "ProposalTypeTitle": "Saddleback - Course Modification",
     "MetaReports": [{"Id": 201, "Title": "Course Outline", "IsPublicReport": True, "ClientId": 2}]},
    {"CourseId": 21002, "SubjectCode": "MATH", "CourseNumber": "3", "StatusTitle": "Active (Fully Approved)",
     "ClientTitle": "Saddleback College", "ProposalTypeTitle": "Saddleback - New Course",
     "MetaReports": [{"Id": 201, "Title": "Course Outline", "IsPublicReport": True, "ClientId": 2}]},
]
ivc_idx = idx.build_index(ivc_rows, base_s, idx.LEGACY_FORM, IVC_REPORT, None, IVC_STATUS, IVC_CLIENT)
check("8 GUARD: Irvine Valley's client filter keeps only Irvine Valley's rows on the shared host: no Saddleback row "
      "passes (MATH 3 is Saddleback's alone, ACCT 1A keeps 41001 and never 21001)",
      sorted(ivc_idx) == ["ACCT 1A"] and [e["course_id"] for e in ivc_idx["ACCT 1A"]] == [41001], ivc_idx)
check("8 GUARD: Irvine Valley's status words keep a current outline and drop a retired one (Archive, Obsolete)",
      idx.keep_row(ivc_rows[0], IVC_STATUS, IVC_CLIENT) and not idx.keep_row(ivc_rows[1], IVC_STATUS, IVC_CLIENT)
      and not idx.keep_row(ivc_rows[2], IVC_STATUS, IVC_CLIENT)
      and not idx.keep_row(dict(ivc_rows[0], StatusTitle="Active"), IVC_STATUS, IVC_CLIENT))
check("8 Irvine Valley's report pattern reads its Official Course Outline of Record (198) alone, never its Course "
      "Outcome Report (310) or Saddleback's Course Outline (201)",
      [u.rsplit("=", 1)[1] for u in ivc_idx["ACCT 1A"][0]["reports"]] == ["198"]
      and not idx.reads({"Id": 201, "Title": "Course Outline", "IsPublicReport": True}, IVC_REPORT), ivc_idx)
check("8 Saddleback's own filter on the same rows keeps its two and none of Irvine Valley's",
      sorted(idx.build_index(ivc_rows, base_s, idx.LEGACY_FORM, idx.REPORT_TITLE, None, IVC_STATUS,
                             r"^Saddleback College$")) == ["ACCT 1A", "MATH 3"]
      and [e["course_id"] for e in idx.build_index(ivc_rows, base_s, idx.LEGACY_FORM, idx.REPORT_TITLE, None,
                                                   IVC_STATUS, r"^Saddleback College$")["ACCT 1A"]] == [21001])

# 9. outline_links (S783): a CourseLeaf index's whole list, below the discover URL's path, each address once.
cl = "https://catalog.citruscollege.edu/course-outlines/"
cl_links = [{"href": cl + "#a4114317", "text": "A"}, {"href": cl, "text": "Course Outlines of Record"},
            {"href": cl + "ACCT-100/", "text": "ACCT 100: Accounting"},
            {"href": cl + "ACCT-100/#text", "text": "ACCT 100: Accounting"},
            {"href": cl + "ENGL-C1000/", "text": "ENGL C1000: Academic Reading and Writing"},
            {"href": "https://catalog.citruscollege.edu/programs/", "text": "Programs"},
            {"href": "https://www.citruscollege.edu/course-outlines/X-1/", "text": "X 1"}]
got9 = idx.outline_links(cl_links, cl)
check("9 outline_links keeps the outline addresses under the page's path, once each, with their codes, and drops "
      "the page itself, its letter anchors, other paths and other hosts",
      [(g["href"].rsplit("/", 2)[1], g["code"]) for g in got9] == [("ACCT-100", "ACCT 100"),
                                                                  ("ENGL-C1000", "ENGL C1000")], got9)
check("9 outline_links takes the discover URL with or without its trailing slash",
      idx.outline_links(cl_links, cl.rstrip("/")) == got9)

# 10 Napa Valley College (S836n; college page read 50241451455, the links as the page printed them): one page links
# every outline PDF, the code is the link's text, and a lettered course prints its letter after a space.
NV = "https://www.napavalley.edu/programs-and-academics/academic-affairs/academic-senate/committees/course-outlines-of-record/"
nv_links = [
    {"text": "Skip to main content", "href": NV + "index.html#main"},
    {"text": "ACCT 120 Introduction to Accounting", "href": NV + "courses/acct/ACCT-120_%20Introduction%20to%20Accounting.pdf"},
    {"text": "DANS 128 A Salsa and Latin Social Dance I",
     "href": NV + "courses/dans/DANS-128A_%20Salsa%20and%20Latin%20Social%20Dance%20I%20-%20Accessible.pdf"},
    {"text": "DANS 128 B Salsa and Latin Social Dance II",
     "href": NV + "courses/dans/DANS-128B_%20Salsa%20and%20Latin%20Social%20Dance%20II%20-%20Accessible.pdf"},
    {"text": "DANS 136 Jazz Dance I", "href": NV + "courses/dans/DANS-136_%20Jazz%20Dance%20I%20-%20Accessible.pdf"},
    {"text": "KINE 151 C Olympic Weight Training", "href": NV + "courses/kine/KINE%20151C%20COR%20FA20.pdf"},
    {"text": "ENGL C1000 College Composition & Research", "href": NV + "courses/engl/ENGL-C1000_%20College%20Composition.pdf"},
    {"text": "ENGL 95 Composition Support", "href": NV + "courses/engl/ENGL%2095%20COR%20FA25.pdf"},
    {"text": "Curriculum Handbook", "href": NV + "handbook.pdf"},
    {"text": "ACCT 120 Introduction to Accounting", "href": "https://example.org/courses/acct/ACCT-120.pdf"},
]
nv_index, nv_no_code = idx.link_list_index([{"url": NV + "index.html", "links": nv_links}], NV + "index.html")
check("10 Napa Valley's one page gives a code per outline PDF under courses/<subj>/, and nothing else on the page",
      sorted(nv_index) == ["ACCT 120", "DANS 128A", "DANS 128B", "DANS 136", "ENGL 95", "ENGL C1000", "KINE 151C"]
      and not nv_no_code, (sorted(nv_index), nv_no_code))
check("10 a lettered course keeps its own outline: DANS 128 B is not folded under DANS 128 A as also",
      not any(v[0].get("also") for v in nv_index.values())
      and nv_index["DANS 128B"][0]["reports"][0].endswith("DANS-128B_%20Salsa%20and%20Latin%20Social%20Dance%20II%20-%20Accessible.pdf"))
check("10 the letter comes from the file name, never the title's first word",
      idx.lettered_link_code("HIST 120 A History of California", NV + "courses/hist/HIST-120_%20A%20History.pdf") == "HIST 120"
      and idx.lettered_link_code("HIST 120 A History of California", NV + "courses/hist/HIST-120A_%20History.pdf") == "HIST 120A"
      and idx.lettered_link_code("KINE 151 C Olympic Weight Training", NV + "courses/kine/KINE%20151C%20COR%20FA20.pdf") == "KINE 151C")
check("10 the letter rule is Napa Valley's alone: every other link-list host reads the link's text as before",
      [h for h, sp in idx.LINK_LIST_HOSTS.items() if sp.get("letter_from_file")] == ["www.napavalley.edu"]
      and idx.LINK_LIST_HOSTS["www.napavalley.edu"]["folder"] == "napa_valley")

# 11. S853: a decimal course number is its own course. Victor Valley's index 49990609488 held AUTO 79, 79.1, 79.2 and
#     79.3 under "AUTO 79" and read 50213577983 left them unread; thirteen colleges' records print such numbers.
dec_cases = {"AUTO 79.1": "AUTO 79.1", "auto-79.2": "AUTO 79.2", "AUTO79.3": "AUTO 79.3", "AHOM 020.1": "AHOM 020.1",
             "AED 22.06": "AED 22.06", "FS 98.2": "FS 98.2", "FS 98.20": "FS 98.20", "KINA9.01": "KINA 9.01",
             "AUTO 55.0": "AUTO 55.0", "ADED 731.1 Basic Skills": "ADED 731.1",
             # A point that ends a number, or a units figure after the code, is not a decimal course number.
             "ACC 1. Principles of Accounting": "ACC 1", "ENGL 1A 4.0 units": "ENGL 1A", "MATH 5 3.00 Units": "MATH 5",
             "ART 10.125": "ART 10"}
dec_got = {k: idx.norm_code(k) for k in dec_cases}
check("11 a decimal number stays in the code, as printed; a sentence's point and a units figure do not join it",
      dec_got == dec_cases, {k: v for k, v in dec_got.items() if v != dec_cases[k]})
check("11 decimals=False reads a code as an index filed before S853 holds it",
      idx.norm_code("AUTO 79.1", False) == "AUTO 79" and idx.norm_code("ACC-1A", False) == "ACC 1A"
      and idx.code_suffix("AUTO 79.1", False) == "1" and idx.code_suffix("AUTO 79.1") == ""
      and idx.code_suffix("HOND 045-1") == "1")
dec_rows = [{"CourseId": 7267 + i, "SubjectCode": "AUTO", "CourseNumber": n, "Title": "Course %s" % n,
             "StatusTitle": "Active", "ProposalTypeTitle": "New Course",
             "MetaReports": [{"Id": 97, "Title": "Course Outline", "IsPublicReport": True}]} for i, n in enumerate(["79", "79.1", "79.2", "79.3"])]
dec_index = idx.build_index(dec_rows, "https://example.curriqunet.com/")
check("11 the host's four AUTO 79 rows build four codes, one course each",
      sorted(dec_index) == ["AUTO 79", "AUTO 79.1", "AUTO 79.2", "AUTO 79.3"]
      and all(len(v) == 1 and v[0]["reports"] for v in dec_index.values()), {k: len(v) for k, v in dec_index.items()})
check("11 index_key: a zero decimal reads the whole number only where the index holds just that",
      idx.index_key("AUTO 55.0", {"AUTO 55": []}, None) == "AUTO 55"
      and idx.index_key("AUTO 55.0", {"AUTO 55": [], "AUTO 55.0": []}, None) == "AUTO 55.0"
      and idx.index_key("AUTO 55.00A", {"AUTO 55A": []}, None) == "AUTO 55A"
      and idx.index_key("AUTO 55.1", {"AUTO 55": []}, None) == "AUTO 55.1"
      and idx.index_key("FS 98.20", {"FS 98.2": []}, None) == "FS 98.20"
      and idx.index_key("AAD 28.0", {"AAD 0028": []}, "https://%s/" % next(iter(idx.PADDED_CODE_HOSTS))) == "AAD 0028")
check("11 an index file says whether its keys keep decimals: the three writers set the mark, a filed index has none",
      open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "kb",
                        "_course_outline_index.py")).read().count('DECIMAL_MARK: True, "index": index}') == 3
      and idx.index_decimals({idx.DECIMAL_MARK: True}) and not idx.index_decimals({"index": {}})
      and not idx.index_decimals(None))
vv = idx.record_codes(["victor_valley"])["victor_valley"]
vv_old = idx.record_codes(["victor_valley"], False)["victor_valley"]
check("11 Victor Valley's records name AUTO 79.1 as its own code, and folded they read as the filed index keys them",
      "AUTO 79.1" in vv and "AUTO 79" in vv and "AUTO 79.1" not in vv_old and len(vv) > len(vv_old),
      (len(vv), len(vv_old)))

# S881: a record prints a subject with periods as its college's links do, and the two meet on one code.
sm = idx.record_codes(["college_of_san_mateo"])["college_of_san_mateo"]
check("11b a record's MUS. 100 and P.E. 102 read MUS 100 and PE 102, as link_code reads the link; a number keeps its "
      "period, and a subject with none reads as before",
      [idx.undotted(t) for t in ("MUS. 100", "P.E. 102", "E.S.L. 006A", "AQUA 109.1", "NC.ADMJ 199A", "ACC-1A", "")]
      == ["MUS 100", "PE 102", "ESL 006A", "AQUA 109.1", "NC.ADMJ 199A", "ACC-1A", ""]
      and all(idx.norm_code(idx.undotted(t)) == idx.link_code(t) for t in ("MUS. 100", "P.E. 102", "R.E. 100"))
      and {"MUS 100", "PE 102", "RE 100", "AQUA 109.1"} <= set(sm), len(sm))

# S866n: a subject of two letter runs keys whole for a listed college (City College of San Francisco's F SC 106 was
# live as SC 106, and O H 50 was never keyed), and nothing changes without the list.
subs = tuple(idx.two_part_subjects(["city_of_san_francisco"]))
check("12 the listed college's records give its two-part subjects, and no other college gives any",
      subs == ("F SC", "O H", "P SC", "PE A", "R E", "R F", "TH A")
      and idx.two_part_subjects(["palomar", "los_angeles_city", "santa_monica", "foothill"]) == [], subs)
check("12 norm_code keeps a listed two-part subject, and reads as before without the list",
      [idx.norm_code(t, True, subs) for t in ("F SC 106", "P SC 11L", "O H 50", "TH A 30", "R E 181", "f  sc-17")]
      == ["F SC 106", "P SC 11L", "O H 50", "TH A 30", "R E 181", "F SC 17"]
      and [idx.norm_code(t) for t in ("F SC 106", "P SC 11L", "O H 50")] == ["SC 106", "SC 11L", None])
check("12 the list moves no other code: a common-numbered code, a longer subject and the first code printed stand",
      [idx.norm_code(t, True, subs) for t in ("ARTH C1100", "PE A100", "MATH A 30", "ENGL 1A", "AUTO 79.1",
                                              "CHEM 101A or F SC 17", "F SC 17 or CHEM 101A")]
      == ["ARTH C1100", "PE A100", None, "ENGL 1A", "AUTO 79.1", "CHEM 101A", "F SC 17"]
      and idx.code_suffix("F SC 106-1", True, subs) == "1" and idx.code_suffix("O H 50", True, subs) == "")
sf_old = set(idx.record_codes(["city_of_san_francisco"])["city_of_san_francisco"])
sf_new = set(idx.record_codes(["city_of_san_francisco"], True, subs)["city_of_san_francisco"])
check("12 City College of San Francisco's records: each cut code becomes its full code, and the rest are new keys",
      sf_old - sf_new and all(c.startswith("SC ") for c in sf_old - sf_new)
      and {c.split(" ", 1)[1] for c in sf_old - sf_new}
      == {c.rsplit(" ", 1)[1] for c in sf_new - sf_old if c.startswith(("F SC ", "P SC "))}
      and all(c.rsplit(" ", 1)[0] in subs for c in sf_new - sf_old), (sorted(sf_old - sf_new)[:5], len(sf_new - sf_old)))
tp_rows = [{"CourseId": 12602, "SubjectCode": "F SC", "CourseNumber": "106", "StatusTitle": "Active", "Title": "Fire Safety Director"},
           {"CourseId": 2, "SubjectCode": "O H", "CourseNumber": "50", "StatusTitle": "Active", "Title": "Intro"},
           {"CourseId": 3, "SubjectCode": "F SC", "CourseNumber": "107", "Code": "F SC 107A", "StatusTitle": "Active"},
           {"CourseId": 4, "SubjectCode": "ACCT", "CourseNumber": "1", "Code": "ACCT 1A", "StatusTitle": "Active"}]
check("12 build_index keys a two-part subject whole with the list and cut without it; a suffix from Code still joins",
      sorted(idx.build_index(tp_rows, "https://x.example/", subjects=subs)) == ["ACCT 1A", "F SC 106", "F SC 107A", "O H 50"]
      and sorted(idx.build_index(tp_rows, "https://x.example/")) == ["ACCT 1A", "SC 106", "SC 107A"])
check("12 an index file carries its two-part subjects, and a filed index carries none, so its reads key as before",
      idx.index_subjects({idx.TWO_PART_MARK: list(subs)}) == subs and idx.index_subjects({"index": {}}) == ()
      and idx.index_subjects(None) == ()
      and idx.index_subjects(json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                                                         "kb", "course_outline_index", "index_44696736058.json")))) == ())

# S881: San Joaquin Delta joins the listed colleges. Its index 53003062910 held CUL ART 11 (Restaurant and Menu Planning)
# under ART 11, both a culinary and an art course under ART 9, and no E M or H S course at all.
sjd = tuple(idx.two_part_subjects(["san_joaquin_delta"]))
check("13 San Joaquin Delta's records give its two-part subjects, the hyphenated ones with a space",
      set(sjd) == {"A ELE", "A IND", "A MEC", "COM ST", "COMM DIS", "CUL ART", "E M", "E TECH", "H ED", "H S", "N R"}, sjd)
check("13 CUL ART 11 reads CUL ART 11, never ART 11, and A-IND 77A and A IND 77A are one course",
      [idx.norm_code(t, True, sjd) for t in ("CUL ART 11", "Cul Art-11", "A-IND 77A", "A IND 77A", "E M 70", "H S 170", "COMM DIS 1A")]
      == ["CUL ART 11", "CUL ART 11", "A IND 77A", "A IND 77A", "E M 70", "H S 170", "COMM DIS 1A"],
      [idx.norm_code(t, True, sjd) for t in ("CUL ART 11", "A-IND 77A", "E M 70")])
check("13 the list moves no other code of the college",
      [idx.norm_code(t, True, sjd) for t in ("ART 11", "ARTH C1100", "ENGL C1000", "ID /FASHION 18", "FASHION /ID 18", "NURSADN 1", "BUS 70")]
      == ["ART 11", "ARTH C1100", "ENGL C1000", "FASHION 18", "ID 18", "NURSADN 1", "BUS 70"])
sjd_rows = [{"CourseId": 11039, "SubjectCode": "CUL ART", "CourseNumber": "9", "StatusTitle": "Active", "Title": "Restaurant Operations"},
            {"CourseId": 2, "SubjectCode": "ART", "CourseNumber": "9", "StatusTitle": "Active", "Title": "Chicanx/Latinx Art"},
            {"CourseId": 3, "SubjectCode": "A-IND", "CourseNumber": "77A", "StatusTitle": "Active", "Title": "Mechanical Fundamentals"},
            {"CourseId": 4, "SubjectCode": "E M", "CourseNumber": "70", "StatusTitle": "Active", "Title": "Emergency Medicine"}]
sjd_ix = idx.build_index(sjd_rows, "https://x.example/", subjects=sjd)
check("13 a culinary course and an art course with one number stay two courses, each under its own code",
      {c: [e["title"] for e in v] for c, v in sjd_ix.items()}
      == {"CUL ART 9": ["Restaurant Operations"], "ART 9": ["Chicanx/Latinx Art"], "A IND 77A": ["Mechanical Fundamentals"],
          "E M 70": ["Emergency Medicine"]}, {c: [e["title"] for e in v] for c, v in sjd_ix.items()})
sjd_old, sjd_new = set(idx.record_codes(["san_joaquin_delta"])["san_joaquin_delta"]), \
    set(idx.record_codes(["san_joaquin_delta"], True, sjd)["san_joaquin_delta"])
check("13 San Joaquin Delta's records: only two-part subjects gain keys, and only the tail of one leaves",
      all(c.rsplit(" ", 1)[0] in sjd for c in sjd_new - sjd_old) and len(sjd_new - sjd_old) > 100
      and all(any(s.endswith(" " + c.rsplit(" ", 1)[0]) for s in sjd) for c in sjd_old - sjd_new),
      (len(sjd_old), len(sjd_new), sorted(sjd_old - sjd_new)[:6]))

# 14. S881, January 1, 2027: the current rows the index passes over. Palomar's index run 53133854610 passed over 211 of 1,710
# and said nothing: distance education rows that hold a course's only current outline, a subject that ends in one letter
# ("AP C 701"), and a nursing number with a hyphen ("NURS 118-OB", kept as NURS 118).
outline = [{"Id": 99, "Title": "Course Outline", "IsPublicReport": True}]


def lo_row(i, subject, number, title, kind="Course Review-Credit", status="Active", reports=outline):
    return {"CourseId": i, "SubjectCode": subject, "CourseNumber": number, "Title": title, "StatusTitle": status,
            "ProposalTypeTitle": kind, "MetaReports": reports}


lo_rows = [
    lo_row(11201, "AB", "50", "Auto Body Repair I", "Distance Education Modify"),
    lo_row(11100, "AB", "50", "Auto Body Repair I", "Distance Education Modify"),                       # an older one of the same
    lo_row(13065, "AP C", "701", "Orientation"),
    lo_row(15200, "NURS", "118-OB", "Health Concepts for the Childbearing Family"),
    lo_row(15201, "NURS", "118-P", "Health Concepts for Pediatrics"),
    lo_row(12001, "ACCT", "103", "Financial Accounting"),
    lo_row(12002, "ACCT", "103", "Financial Accounting", "Distance Education Modify"),                  # beside a current outline
    lo_row(3800, "ACC", "1ADE", "Principles of Accounting I", "Distance Education Proposal"),           # Riverside's addendum
    lo_row(7001, "ART", "135", "Ceramics I", "Distance Education Modify",
           reports=[{"Id": 99, "Title": "Course Outline", "IsPublicReport": False}]),                   # not public
    lo_row(7002, "ART", "150", "Jewelry and Metalsmithing Design I", "Distance Education Modify", reports=[]),
    lo_row(7003, "BUS", "170", "Word for Business - Basic", "Distance Education Modify"),               # retitled since
    lo_row(7004, "AP C", "702", "Safety and Health Certification", status="Historical")]
lo_today = {idx.states.key(c): {"code": c, "named_by": ["palomar"]} for c in
            ("AB 50", "AP C 701", "AP C 702", "NURS 118-OB", "NURS 118-P", "ACCT 103", "ART 135", "ART 150")}
lo_today["BUS170"] = {"code": "BUS 170", "title": "Introduction to Hospitality", "named_by": [], "college_from_file": True,
                      "college": "Palomar College", "college_slug": "palomar"}
lo_index = idx.build_index(lo_rows, "https://palomar.curriqunet.com/")
lo = idx.passed_over(lo_rows, lo_index, lo_today, "https://palomar.curriqunet.com/")
check("14 build_index keeps its keys: no distance education row, no AP C, and NURS 118 for the two nursing courses",
      {c: len(v) for c, v in lo_index.items()} == {"NURS 118": 2, "ACCT 103": 1}, {c: len(v) for c, v in lo_index.items()})
check("14 a course whose only current outline is a row passed over is asked for, under the code its college prints, at the "
      "newest such row",
      [(c["code"], c["course_id"], c["report"], c["passed_over_as"]) for c in lo["courses"]] == [
          ("AB 50", 11201, "https://palomar.curriqunet.com/Report/Course/GetReport/11201?reportId=99", idx.NOT_READ["distance"]),
          ("AP C 701", 13065, "https://palomar.curriqunet.com/Report/Course/GetReport/13065?reportId=99", idx.NOT_READ["no_code"]),
          ("NURS 118-OB", 15200, "https://palomar.curriqunet.com/Report/Course/GetReport/15200?reportId=99", idx.NOT_READ["cut"]),
          ("NURS 118-P", 15201, "https://palomar.curriqunet.com/Report/Course/GetReport/15201?reportId=99", idx.NOT_READ["cut"])],
      lo["courses"])
check("14 every other current row is named with why no read asks for it, and an older status is none of them",
      {r[0]: r[3] for r in lo["not_asked_rows"]} == {
          "AB 50": idx.NOT_ASKED["held"], "ACCT 103": idx.NOT_ASKED["held"], "ACC 1ADE": idx.NOT_ASKED["none"],
          "ART 135": idx.public_reports.WHYS[0], "ART 150": idx.NOT_ASKED["no_report"], "BUS 170": idx.NOT_ASKED["title"]}
      and lo["rows"] == len(lo["courses"]) + len(lo["not_asked_rows"]) == sum(lo["why"].values()) == sum(lo["not_asked"].values()) + 4,
      (lo["not_asked_rows"], lo["why"], lo["not_asked"]))
check("14 another college's rows on a shared host are not counted here",
      idx.passed_over([{**r, "ClientTitle": "Irvine Valley College"} for r in lo_rows], {}, lo_today, "https://x.example/",
                   client="Saddleback")["rows"] == 0)
# Palomar's program records print AP AC 731, its index keeps AC 731, and the counts join the two (kb/course_key.py).
lo_ap = [lo_row(13701, "AP AC", "731", "Acoustical Ceilings"), lo_row(15200, "NURS", "118-OB", "Health Concepts for the Childbearing Family")]
lo_ap_today = {idx.states.key(c): {"code": c, "named_by": ["palomar"]} for c in ("AP AC 731", "NURS 118-OB")}
lo_ap_index = idx.build_index(lo_ap, "https://palomar.curriqunet.com/")
lo_joined = idx.joined_codes(lo_ap_today, lo_ap_index)
lo_ap_left = idx.passed_over(lo_ap, lo_ap_index, lo_ap_today, "https://palomar.curriqunet.com/", joined=lo_joined)
check("14 a code kept without the prefix that the one course key joins to it is not passed over, and a cut number is",
      sorted(lo_ap_index) == ["AC 731", "NURS 118"] and lo_joined == {"APAC731"} and lo_ap_left["rows"] == 1
      and [c["code"] for c in lo_ap_left["courses"]] == ["NURS 118-OB"], (sorted(lo_ap_index), lo_joined, lo_ap_left["why"]))
pal = idx.courses_today(["palomar"])
check("14 Palomar's courses today: its records' codes as printed, a teach-out program's courses, and no folded code",
      pal[idx.states.key("AP C 701")] == {"code": "AP C 701", "named_by": ["palomar"]}
      and pal[idx.states.key("NURS 118-OB")]["code"] == "NURS 118-OB" and idx.states.key("NURS 118") not in pal
      and pal[idx.states.key("PWM 50")]["college_from_file"] and pal[idx.states.key("PWM 50")]["college_slug"] == "palomar",
      [pal.get(idx.states.key(c)) for c in ("AP C 701", "NURS 118-OB", "NURS 118", "PWM 50")])

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "chatbox"))
import build_program_courses  # noqa: E402
with tempfile.TemporaryDirectory() as tmp:       # one college's rows of the State's Program Course File
    os.makedirs(os.path.join(tmp, "reference"))
    with gzip.open(os.path.join(tmp, "reference", "coci_program_course_file.csv.gz"), "wt", encoding="utf-8") as f:
        f.write("CollegeCode,CourseControlNumber,CrsId,Title,CourseStatus,ProgramStatus\n" + "".join(x + "\n" for x in (
            "061,CCC1,PWM50,Introduction to Public Works,Active,Active - Teachout Only", "061,CCC2,ART100,Art Appreciation,Approved,Active",
            "061,CCC3,ART100,Introduction to Art,Active,Active", "061,CCC4,ART1,Art,Inactive,Active", "061,CCC5,ART2,Art,Active,Deleted")))
    counted = idx.states.state_courses("061", tmp)
check("14 the State's file gives the courses COBI counts, whichever counted status they hold, and an Active one speaks for its code",
      idx.states.COUNTED == build_program_courses.KEEP_STATUS
      and counted == {"CCC3": ("ART100", "Introduction to Art"), "CCC1": ("PWM50", "Introduction to Public Works")}, counted)

# 15. S881, January 1, 2027: whose outline a row is (kb/outline_colleges.py). craftonhills.curriqunet.com lists two colleges'
# outlines and names the college on each row. Index 44477383894 dropped the name, and read 44509906805 took San Bernardino
# Valley College's outline for 82 course numbers that Crafton Hills College uses too.
WHOSE, CHC, SBVC, SHARED = idx.outline_colleges, "Crafton Hills College", "San Bernardino Valley College", "https://craftonhills.curriqunet.com/"
two_rows = [dict(lo_row(i, subject, number, title, kind), ClientTitle=college) for i, subject, number, title, kind, college in (
    (7101, "COMM", "140", "Small Group Communication", "Course Modification", SBVC),
    (8411, "COMM", "140", "Small Group Communication", "New Course", CHC),
    (7102, "WELD", "010", "Introduction to Welding", "Course Modification", SBVC),
    (7103, "ART", "144", "Typography and Visual Communication", "New Course With Distance Education", SBVC),
    (8412, "ART", "126", "Two-Dimensional Design", "Distance Education Modify", CHC))]
two_ix = idx.build_index(two_rows, SHARED)
check("15 GUARD: an index keeps the college a shared list names on each row, and one number two colleges use stays two rows",
      [(e["course_id"], e.get(WHOSE.KEY)) for e in two_ix["COMM 140"]] == [(7101, SBVC), (8411, CHC)], two_ix["COMM 140"])
two_today = {idx.states.key(c): {"code": c, "named_by": ["crafton_hills"]} for c in ("COMM 140", "WELD 010", "ART 144", "ART 126")}
two_over = idx.passed_over(two_rows, two_ix, two_today, SHARED)
check("15 GUARD: a row the index passes over is asked for only for the college the list names on it",
      [(c["code"], c["course_id"], c.get(WHOSE.KEY)) for c in two_over["courses"]] == [("ART 126", 8412, CHC)] and two_over["rows"] == 1, two_over)
with tempfile.TemporaryDirectory() as tmp:
    keep, idx.OUT_DIR = idx.OUT_DIR, tmp
    wanted = {s: {"COMM 140", "WELD 010"} for s in ("crafton_hills", "san_bernardino_valley")}
    with contextlib.redirect_stdout(io.StringIO()):
        idx.write_index(SHARED, {"rows": [dict(r) for r in two_rows]}, wanted, 1)
    idx.OUT_DIR = keep
    two_filed = json.load(open(glob.glob(os.path.join(tmp, "index_*.json"))[0]))
check("15 GUARD: a college's coverage counts its own outlines alone, never the other college's under its number",
      {s: c["with_outline"] for s, c in two_filed["coverage"].items()} == {"crafton_hills": 1, "san_bernardino_valley": 2}, two_filed["coverage"])
check("15 a list's own words name a college with or without College and Community, a district names each of its colleges, and "
      "words that are no college's name none",
      [WHOSE.colleges_of(x) for x in ("Santa Ana", "Clovis", "Madera Community College", "San Jose City College",
                                      "Riverside Community College District", "client 57", "New Course")]
      == [("santa_ana",), ("clovis_community",), ("madera",), ("san_jose_city",), ("moreno_valley", "norco", "riverside_city"), (), ()])
check("15 a row with no client field takes its college from its proposal type only where that names one",
      [idx.list_college(r) for r in ({"ProposalTypeTitle": "Saddleback - New"}, {"ProposalTypeTitle": "New Course", "MetaReports": [{"ClientId": 6}]})]
      == [{WHOSE.KEY: "Saddleback"}, {}])

passed = sum(1 for _, ok, _ in results if ok)
for name, ok, why in results:
    print(("  ok   " if ok else "  FAIL ") + name + ("" if ok or not why else " — " + str(why)))
print("\ncourse_outline_index_test.py: %d/%d checks passed" % (passed, len(results)))
sys.exit(0 if passed == len(results) else 1)
