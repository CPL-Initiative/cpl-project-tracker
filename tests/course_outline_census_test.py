#!/usr/bin/env python3
"""Guards for kb/_course_outline_census.py (S372, Sam 2026-10-12: capture each
college's course outline of record system link, for SLOs).

The pass's judgments, on fixtures shaped like what the census's Reader returns:
which system an address points into, a sign-in page told from a public one, a
curriculum link kept to the college's own site, and the host it records when it
meets several. Pure stdlib; run from the repo root.
"""
import importlib.util
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("cor", os.path.join(ROOT, "kb", "_course_outline_census.py"))
cor = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cor)

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


# 1. The system an address points into.
check("1 curriQunet META, eLumen, Coursedog, Kuali and WebCMS hosts are named",
      cor.system_of("https://sdccd.curriqunet.com/catalog/alias/mesa26-27") == "curriqunet"
      and cor.system_of("https://avc.elumenapp.com/catalog") == "elumen"
      and cor.system_of("https://app.coursedog.com/#/login/cabrillo") == "coursedog"
      and cor.system_of("https://x.kuali.co/cm") == "kuali"
      and cor.system_of("https://webcms.example.edu/") == "webcms")
check("1 Governet's older CurricUNET is told from its META product",
      cor.system_of("http://www.curricunet.com/elcamino/") == "curricunet")
check("1 CourseLeaf's curriculum module is found by its path on the college's catalog host",
      cor.system_of("https://catalog.cerritos.edu/courseadmin/") == "courseleaf_cim"
      and cor.host_key("https://catalog.cerritos.edu/courseadmin/?key=1") == "catalog.cerritos.edu/courseadmin")
check("1 a college's own page and a CourseLeaf catalog page are no outline system",
      cor.system_of("https://www.cerritos.edu/curriculum/") is None
      and cor.system_of("https://catalog.cerritos.edu/programs/") is None)

# 2. Public, sign-in, refused, unreached.
login = {"url": "https://app.coursedog.com/#/login/x", "final_url": "https://app.coursedog.com/login",
         "status": 200, "title": "Sign In", "body": "Sign in with your college account", "html": "<form></form>"}
pw = {"url": "https://x.curriqunet.com/", "final_url": "https://x.curriqunet.com/", "status": 200,
      "title": "META", "body": "Log in to continue", "html": '<input type="password" name="p">'}
public = {"url": "https://x.curriqunet.com/", "final_url": "https://x.curriqunet.com/Search", "status": 200,
          "title": "Public Search", "body": "Search for courses and programs. Password resets: ask IT.",
          "html": "<input type='text'>"}
check("2 a sign-in address or a short page with a password field reads as sign_in",
      cor.access_of(login) == "sign_in" and cor.access_of(pw) == "sign_in")
check("2 a public search page that only mentions passwords stays public",
      cor.access_of(public) == "public")
check("2 robots, 401/403, no answer and a 404 read as refused, refused, unreached, unreached",
      cor.access_of({"access": "robots_disallow"}) == "refused"
      and cor.access_of({"status": 403, "url": "https://a"}) == "refused"
      and cor.access_of({"status": None}) == "unreached"
      and cor.access_of({"status": 404, "url": "https://a/x", "final_url": "https://a/x"}) == "unreached")

# 3. Curriculum links stay on the college's own site.
page = {"links": [
    {"text": "Curriculum Committee", "href": "https://www.cerritos.edu/curriculum/committee.htm"},
    {"text": "Course Outlines of Record", "href": "https://www.cerritos.edu/academic/cor.htm#top"},
    {"text": "Curriculum Committee", "href": "https://www.othercollege.edu/curriculum/"},
    {"text": "eLumen", "href": "https://cerritos.elumenapp.com/"},
    {"text": "Athletics", "href": "https://www.cerritos.edu/athletics/"}]}
links = cor.curriculum_links(page, "cerritos.edu")
check("3 the college's curriculum and outline pages are followed; another college's and a system host are not",
      links == ["https://www.cerritos.edu/curriculum/committee.htm", "https://www.cerritos.edu/academic/cor.htm"], links)

# 3b. The sitemap names the curriculum pages.
xml = "<urlset><url><loc>https://www.cerritos.edu/curriculum/</loc></url><url><loc>https://www.cerritos.edu/curriculum/minutes/2025-10.htm</loc></url>" \
      "<url><loc>https://www.cerritos.edu/academic-senate/course-outlines-of-record.htm</loc></url><url><loc>https://www.cerritos.edu/athletics/</loc></url>" \
      "<url><loc>https://www.cerritos.edu/curriculum/handbook.pdf</loc></url><url><loc>https://www.other.edu/curriculum/</loc></url></urlset>"
cu = cor.curriculum_urls(cor.sitemap_urls(xml), "cerritos.edu")
check("3b the sitemap's curriculum and outline pages are kept, shortest first; minutes, a PDF and another college's are not",
      cu == ["https://www.cerritos.edu/curriculum/", "https://www.cerritos.edu/academic-senate/course-outlines-of-record.htm"], cu)

# 4. The host recorded.
hosts = [{"system": "coursedog", "url": "a", "access": "sign_in", "status": 200},
         {"system": "curriqunet", "url": "b", "access": "public", "status": 200, "outline_words": True},
         {"system": "elumen", "url": "c", "access": "public", "status": 200}]
check("4 a public host that shows outlines wins over a public one and a sign-in one",
      cor.choose(hosts)["system"] == "curriqunet")
check("4 a sign-in host is recorded when it is the only one met",
      cor.choose(hosts[:1])["system"] == "coursedog")
none = cor.row_for("X College", [], [{"url": "https://x.edu/slo", "snippet": "Student Learning Outcomes"}], [])
check("4 no host met reads none_found and not_found; an SLO page on the college's own site stays evidence, never the flag (S373)",
      none["cor_system"] == "none_found" and none["cor_access"] == "not_found" and none["cor_prints_slos"] is False
      and none["slo_pages"])
picked = cor.row_for("Y College", hosts, [], [])
check("4 the row carries the chosen system, its access and every host met",
      picked["cor_system"] == "curriqunet" and picked["cor_access"] == "public" and len(picked["hosts"]) == 3)

# 6. The probe (S373): one course's outline per system, not the catalog host.
dash = {"url": "https://cuesta.curriqunet.com/", "final_url": "https://cuesta.curriqunet.com/", "status": 200,
        "links": [{"href": "https://cuesta.curriqunet.com/DynamicReports/AllFieldsReportByEntity/1234?entityType=Course&reportId=94",
                   "text": "Reports"},
                  {"href": "https://cuesta.curriqunet.com/Search/PublicSearch", "text": "Course Outline Search"},
                  {"href": "https://www.cuesta.edu/about/annual-report.html", "text": "Annual Report"},
                  {"href": "https://cuesta.curriqunet.com/Account/Login", "text": "Course reports (staff)"},
                  {"href": "https://cuesta.curriqunet.com/", "text": "Reports home"}]}
ol = cor.outline_links(dash, "cuesta.curriqunet.com")
check("6 a course's report link on the system host comes first; another site, a sign-in and the page itself are left out",
      [x["href"] for x in ol] == ["https://cuesta.curriqunet.com/DynamicReports/AllFieldsReportByEntity/1234?entityType=Course&reportId=94",
                                  "https://cuesta.curriqunet.com/Search/PublicSearch"], ol)
check("6 a menu item or a proposal type naming SLOs is no SLO; a heading with outcomes under it is",
      cor.slo_snippet("Home | Student Learning Outcomes | Contact") is None
      and cor.slo_snippet("ABOD 252 WORK EXPERIENCE Student Learning Outcomes only Active Reports ABOD 570") is None
      and cor.slo_snippet("Student Learning Outcomes Upon completion of the course the student will be able to "
                          "diagnose and repair collision damage to unibody vehicles.") is not None)
check("6 an SLO heading starts its own line: a catalog menu item and a sentence about evaluation are not one (probe 38302465625)",
      cor.slo_snippet("Laws\nProgram Requirements, Courses, and Student Learning Outcomes\nAcademic Policies and Standards "
                      "Graduation & Transfer Requirements Appendices Navigation Close Dialog Search") is None
      and cor.slo_snippet("Students will be evaluated for progress in and/or mastery of student learning outcomes using "
                          "methods of evaluation which may include the following activities: term projects.") is None
      and cor.slo_snippet("DE Modality Limit: 21\nStudent Learning Outcomes\nAnalyze, diagnose and apply safe and "
                          "efficient methods for repairing auto body collision damage.") is not None)
check("6 an Objectives heading with its 'Upon successful completion' lead-in is no SLO (Butte report 213, S770)",
      cor.slo_snippet("Units: 3.0\nObjectives\nUpon successful completion of this course, the student should be able to: "
                      "explain the principles of cell biology and apply them in the laboratory setting.") is None
      and cor.slo_snippet("Objectives\nDescribe the cell.\nStudent Learning Outcomes\nUpon successful completion of this "
                          "course, the student will be able to analyze cell structures and explain their functions.") is not None)
check("6 a stored snippet that is an Objectives heading and its lead-in printed no SLOs; an outcomes heading did (S770)",
      cor.objectives_lead_in("atural resources industries. Objectives Upon successful completion of this course, the student")
      and cor.objectives_lead_in(".00 108.00 Measurable Objectives: Upon completion of this course, the student should")
      and cor.objectives_lead_in("Specific Course Objectives Objective Upon successful completion of the course, the")
      and not cor.objectives_lead_in("Student Learning Outcomes Upon successful completion of this course, students should "
                                     "be able to: Course Objectives Identify and assess")
      and not cor.objectives_lead_in("Student Learning Outcomes Objectives Upon completion of the course")
      and not cor.objectives_lead_in(None)
      and cor.row_for("Butte College", [{"system": "curriqunet", "url": "https://butte.curriqunet.com/", "access": "public",
                                         "outline": {"verdict": "outline_with_slos", "url": "u",
                                                     "slo": "Objectives Upon successful completion of this course, the student"}}],
                      [], [])["cor_prints_slos"] is False)
dash_pw = dict(dash, title="Dashboard", body="Log in to continue. Course Outline Reports",
               html='<input type="password" name="p">')
check("6 a curriQunet dashboard with a sign-in form beside public outline reports reads public; one without them, sign_in",
      cor.access_of(dash_pw) == "public"
      and cor.access_of(dict(dash_pw, links=[{"href": "https://cuesta.curriqunet.com/Account/Login", "text": "Log in"}])) == "sign_in")


class _Page:
    def evaluate(self, js):
        return "x" * 7000 + "\nStudent Learning Outcomes\nApply the principles of financial accounting to varied business settings."


class _Reader:
    page = _Page()

    def load(self, url):
        return {"url": url, "status": 200, "content_type": "text/html", "body": "x" * 6000}


full = cor.load_full(_Reader(), "https://rccd.curriqunet.com/Report/Course/GetReport/1?reportId=97")
check("6 the probe reads a page's whole text, past the Reader's 6,000 characters, where an outline's outcomes sit",
      len(full["body"]) > 6000 and cor.slo_snippet(full["body"]) is not None)
outline_body = ("Course Outline of Record\nUnits: 3\nLecture hours 54\nPrerequisite: none\nCourse Content: ...\n"
                "Methods of Evaluation: exams\nStudent Learning Outcomes:\nUpon completion students will be able to "
                "analyze the structure of a short story and write a thesis-driven essay.")
pg = cor.probe_page({"url": "u", "final_url": "u", "status": 200, "title": "COR", "body": outline_body, "html": ""})
check("6 an outline's fields and its SLOs are read from the page", pg["outline_fields"] >= 3 and pg["slo"])
lst = {"outline_fields": 1, "slo": None, "access": "public"}
check("6 the verdict is the best a college's pages reached",
      cor.probe_verdict(lst, [pg]) == "outline_with_slos"
      and cor.probe_verdict(lst, [dict(pg, slo=None)]) == "outline"
      and cor.probe_verdict(lst, []) == "list_only"
      and cor.probe_verdict({"outline_fields": 0, "slo": None, "access": "sign_in"}, []) == "sign_in"
      and cor.probe_verdict({"outline_fields": 0, "slo": None, "access": "unreached"}, []) == "unreached")
check("6 the probe names at least one college on each public system run 2 met",
      {s for _, s, _, _ in cor.PROBE} >= {"curriqunet", "elumen", "curricunet", "coursedog"})

# 7. The census reads one course's outline per host (S373).
probed = [{"system": "elumen", "url": "c", "access": "public", "status": 200, "outline_words": True,
           "outline": {"verdict": "list_only"}},
          {"system": "curriqunet", "url": "d", "access": "sign_in", "status": 200,
           "outline": {"verdict": "outline_with_slos", "url": "https://x.curriqunet.com/DynamicReports/1", "slo": "SLO"}}]
row = cor.row_for("Z College", probed, [], [])
check("7 the host whose course outline printed SLOs is recorded, over a public catalog with none",
      row["cor_system"] == "curriqunet" and row["cor_outline"] == "outline_with_slos" and row["cor_prints_slos"] is True
      and row["cor_outline_url"].endswith("/DynamicReports/1"))
check("7 a course page that prints outcomes with few outline fields reads slos (an eLumen catalog course page)",
      cor.probe_verdict({"outline_fields": 0, "slo": None, "access": "public"},
                        [{"outline_fields": 2, "slo": "Student Learning Outcomes: 1. Demonstrate", "access": "public"}]) == "slos")


class _CqReader:
    def __init__(self):
        self.loaded = []
        self.page = _Page()

    def load(self, url):
        self.loaded.append(url)
        if url.endswith(".curriqunet.com/"):
            return {"url": url, "final_url": url, "status": 200, "body": "Dashboard", "links": [
                {"href": "https://x.curriqunet.com/DynamicReports/AllFieldsReportByEntity/7?entityType=Course&reportId=4",
                 "text": "Course Outline"}]}
        return {"url": url, "final_url": url, "status": 200, "body": "x", "links": []}


cq = _CqReader()
got = cor.outline_of(cq, "X College", "curriqunet", "https://x.curriqunet.com/catalog/iq/123", {"links": []})
check("7 on curriQunet the census opens the dashboard at the host's root, where the outline reports are, and follows one",
      cq.loaded[:2] == ["https://x.curriqunet.com/",
                        "https://x.curriqunet.com/DynamicReports/AllFieldsReportByEntity/7?entityType=Course&reportId=4"]
      and got["verdict"] in ("outline_with_slos", "slos") and got["slo"], (cq.loaded, got))

# 9. A curriQunet host's public report comes from its committed index, in place of the dashboard (Sam's Connect
# rulings of 2026-12-16, item 2: Victor Valley and Berkeley City read sign_in on census 49204036771).
import json as _json
import tempfile as _tempfile

_idx = _tempfile.mkdtemp()
_VV = "https://victorvalley.curriqunet.com/DynamicReports/AllFieldsReportByEntity/%d?entityType=Course&reportId=270"
_PUBLIC = lambda i: [{"id": i, "title": "Course Outline", "public": True, "read": True}]  # the host's own mark (S881)
with open(os.path.join(_idx, "index_1.json"), "w") as _fh:
    _json.dump({"url": "https://victorvalley.curriqunet.com/", "at": "2026-12-01T00:00:00Z", "report_titles": _PUBLIC(270),
                "index": {"ACCT 1": [{"course_id": 9, "reports": [_VV % 9]}]}}, _fh)
with open(os.path.join(_idx, "index_2.json"), "w") as _fh:
    _json.dump({"url": "https://victorvalley.curriqunet.com/", "at": "2026-12-17T00:00:00Z", "report_titles": _PUBLIC(270),
                "index": {"WELD 5": [{"course_id": 5, "reports": [_VV % 5]}], "AJ 1": [{"course_id": 3, "reports": []}],
                          "BIOL 1": [{"course_id": 4, "reports": ["https://other.example/x", _VV % 4]}]}}, _fh)
with open(os.path.join(_idx, "index_3.json"), "w") as _fh:
    _fh.write("{not json")
with open(os.path.join(_idx, "index_4.json"), "w") as _fh:
    _json.dump({"url": "gavilan", "index": {"A 1": [{"reports": ["https://www.gavilan.edu/a.pdf"]}]}}, _fh)
check("9 the newest index of the host names the report, its first course in sorted order with a report on that host",
      cor.index_report("https://victorvalley.curriqunet.com/", _idx) == (_VV % 4, "index_2.json"),
      cor.index_report("https://victorvalley.curriqunet.com/", _idx))
check("9 a host no index names, an unreadable index and an empty address give none",
      cor.index_report("https://cmccd.curriqunet.com/", _idx) is None and cor.index_report("", _idx) is None
      and cor.index_report("https://victorvalley.curriqunet.com/", os.path.join(_idx, "missing")) is None)


class _VvReader:
    """Victor Valley's dashboard as the Reader saw it: a sign-in form and no report link; the report opens."""
    def __init__(self, report_status=200, report_html=""):
        self.loaded, self.page, self.rs, self.rh = [], _Page(), report_status, report_html

    def load(self, url):
        self.loaded.append(url)
        if "/DynamicReports/" in url:
            return {"url": url, "final_url": url, "status": self.rs, "title": "Course Outline", "content_type": "text/html",
                    "body": outline_body, "html": self.rh, "links": []}
        return {"url": url, "final_url": url, "status": 200, "title": "Dashboard", "body": "Log in to continue.",
                "html": '<input type="password" name="p">', "links": []}


class _OutlinePage:
    def evaluate(self, js):
        return outline_body


_keep, cor.INDEX_DIR = cor.INDEX_DIR, _idx
try:
    _dash = _VvReader().load("https://victorvalley.curriqunet.com/")
    vr = _VvReader()
    vr.page = _OutlinePage()
    vo = cor.outline_of(vr, "Victor Valley College", "curriqunet", "https://victorvalley.curriqunet.com/", _dash)
    check("9 with an index, the census opens the report and never asks the dashboard for it",
          vr.loaded == [_VV % 4] and vo["verdict"] == "outline_with_slos" and vo["url"] == _VV % 4
          and vo["start_from"] == "kb/course_outline_index/index_2.json", (vr.loaded, vo))
    check("9 the dashboard's sign_in reads public once a report opened; the first reading is kept beside it",
          cor.access_of(_dash) == "sign_in" and cor.access_with_outline("sign_in", vo) == "public")
    refused = _VvReader(report_status=403)
    ro = cor.outline_of(refused, "Victor Valley College", "curriqunet", "https://victorvalley.curriqunet.com/", _dash)
    signin = _VvReader(report_html='<input type="password" name="p">')
    signin.page = type("P", (), {"evaluate": lambda self, js: "Log in to continue. Password"})()
    so = cor.outline_of(signin, "Victor Valley College", "curriqunet", "https://victorvalley.curriqunet.com/", _dash)
    check("9 a report that answers 403 or asks for a sign-in opens nothing: the host stays as it read",
          ro["verdict"] == "refused" and cor.access_with_outline("sign_in", ro) == "sign_in"
          and so["verdict"] == "sign_in" and cor.access_with_outline("sign_in", so) == "sign_in", (ro, so))
    check("9 a refusal is never opened by an outline verdict, and a public host stays public",
          cor.access_with_outline("refused", {"verdict": "outline"}) == "refused"
          and cor.access_with_outline("unreached", {"verdict": "outline_with_slos"}) == "unreached"
          and cor.access_with_outline("public", {"verdict": "sign_in"}) == "public"
          and cor.access_with_outline("sign_in", None) == "sign_in")
    check("9 Berkeley City's row: a catalog page with a sign-in form beside an outline the census read is public",
          cor.access_with_outline("sign_in", {"verdict": "outline", "url": "https://bcc.curriqunet.com/DynamicReports/"
                                              "AllFieldsReportByEntity/1?entityType=Course&reportId=314"}) == "public")

    # 10. COBIx's three notes on #5003 (2026-12-17): the widest index, the next course after a report with no
    # outline, and a sign-in form opened only by a page on the same host.
    _W = "https://wide.curriqunet.com/DynamicReports/AllFieldsReportByEntity/%d?entityType=Course&reportId=4"
    with open(os.path.join(_idx, "index_5.json"), "w") as _fh:
        _json.dump({"url": "https://wide.curriqunet.com/", "at": "2026-11-01T00:00:00Z", "report_titles": _PUBLIC(4),
                    "index": {"A 1": [{"reports": [_W % 1]}], "B 1": [{"reports": [_W % 2]}],
                              "C 1": [{"reports": [_W % 3]}], "D 1": [{"reports": [_W % 4]}]}}, _fh)
    with open(os.path.join(_idx, "index_6.json"), "w") as _fh:
        _json.dump({"url": "https://wide.curriqunet.com/", "at": "2026-12-17T00:00:00Z", "report_titles": _PUBLIC(4),
                    "index": {"Z 9": [{"reports": [_W % 9]}]}}, _fh)
    check("10 a host's widest index is read, never a newer one that lists fewer courses (Saddleback's Irvine-only run)",
          cor.index_report("https://wide.curriqunet.com/", _idx) == (_W % 1, "index_5.json")
          and cor.index_reports("https://wide.curriqunet.com/", _idx) == ([_W % 1, _W % 2, _W % 3], "index_5.json"),
          cor.index_reports("https://wide.curriqunet.com/", _idx))

    class _TestRecordReader:
        """The first `empty` reports open with no outline on them (Crafton Hills course 9269, titled "eee")."""
        def __init__(self, empty, status=200):
            self.loaded, self.empty, self.status = [], empty, status
            outer = self

            class _P:
                def evaluate(self, js):
                    return "eee" if len(outer.loaded) <= outer.empty else outline_body
            self.page = _P()

        def load(self, url):
            self.loaded.append(url)
            return {"url": url, "final_url": url, "status": self.status, "title": "Course Outline",
                    "content_type": "text/html", "body": "", "html": "", "links": []}

    _wd = {"url": "https://wide.curriqunet.com/", "final_url": "https://wide.curriqunet.com/", "status": 200,
           "title": "Dashboard", "body": "", "html": "", "links": []}
    t1 = _TestRecordReader(1)
    o1 = cor.outline_of(t1, "Wide College", "curriqunet", "https://wide.curriqunet.com/", _wd)
    check("10 a first report with no outline on it sends the census to the next course, and the row names both",
          t1.loaded == [_W % 1, _W % 2] and o1["verdict"] == "outline_with_slos" and o1["url"] == _W % 2
          and o1["starts_tried"] == [_W % 1, _W % 2], (t1.loaded, o1))
    t9 = _TestRecordReader(9)
    o9 = cor.outline_of(t9, "Wide College", "curriqunet", "https://wide.curriqunet.com/", _wd)
    check("10 at most three courses are tried, and a host with no outline on any stays list_only",
          t9.loaded == [_W % 1, _W % 2, _W % 3] and o9["verdict"] == "list_only", (t9.loaded, o9))
    t403 = _TestRecordReader(0, status=403)
    o403 = cor.outline_of(t403, "Wide College", "curriqunet", "https://wide.curriqunet.com/", _wd)
    check("10 a refusal is asked once: no second course after a 403",
          t403.loaded == [_W % 1] and o403["verdict"] == "refused" and "starts_tried" not in o403, (t403.loaded, o403))
    # 11. S851 (2026-12-21): a first report that prints an outline with no SLO heading also sends the census to the
    # next course, and the best verdict across the tries is the row (Crafton Hills dropped from outline_with_slos to
    # outline between censuses 49204036771 and 50645261109 on its test record's report).
    _no_slo_body = outline_body.split("Student Learning Outcomes")[0]

    class _TwoReportReader:
        """The first `plain` reports print an outline with no SLO heading; `then` is what the later ones print."""
        def __init__(self, plain, then=outline_body, later_status=200):
            self.loaded, self.plain, self.then, self.later_status = [], plain, then, later_status
            outer = self

            class _P:
                def evaluate(self, js):
                    return _no_slo_body if len(outer.loaded) <= outer.plain else outer.then
            self.page = _P()

        def load(self, url):
            self.loaded.append(url)
            return {"url": url, "final_url": url, "status": 200 if len(self.loaded) <= self.plain else self.later_status,
                    "title": "Course Outline", "content_type": "text/html", "body": "", "html": "", "links": []}

    n1 = _TwoReportReader(1)
    p1 = cor.outline_of(n1, "Wide College", "curriqunet", "https://wide.curriqunet.com/", _wd)
    check("11 a first report with an outline and no SLO heading sends the census to the next course",
          n1.loaded == [_W % 1, _W % 2] and p1["verdict"] == "outline_with_slos" and p1["url"] == _W % 2
          and p1["start"] == _W % 2 and p1["starts_tried"] == [_W % 1, _W % 2], (n1.loaded, p1))
    n9 = _TwoReportReader(9)
    p9 = cor.outline_of(n9, "Wide College", "curriqunet", "https://wide.curriqunet.com/", _wd)
    check("11 a host whose three courses print no SLO heading stays outline, after three tries and no more",
          n9.loaded == [_W % 1, _W % 2, _W % 3] and p9["verdict"] == "outline" and p9["slo"] is None, (n9.loaded, p9))
    nl = _TwoReportReader(1, then="eee")
    pl = cor.outline_of(nl, "Wide College", "curriqunet", "https://wide.curriqunet.com/", _wd)
    check("11 a later course never lowers an earlier reading: outline, then nothing on the page, stays outline",
          pl["verdict"] == "outline" and pl["start"] == _W % 1 and pl["url"] == _W % 1, (nl.loaded, pl))
    nr = _TwoReportReader(1, later_status=403)
    pr = cor.outline_of(nr, "Wide College", "curriqunet", "https://wide.curriqunet.com/", _wd)
    check("11 a refusal on the second course ends the tries and the first course's outline is kept",
          nr.loaded == [_W % 1, _W % 2] and pr["verdict"] == "outline" and pr["start"] == _W % 1, (nr.loaded, pr))
    check("10 a sign-in form reads public only when the page that was read sits on the same host",
          cor.access_with_outline("sign_in", o1, "wide.curriqunet.com") == "public"
          and cor.access_with_outline("sign_in", o1, "other.curriqunet.com") == "sign_in"
          and cor.access_with_outline("sign_in", {"verdict": "outline", "url": None, "start": _W % 1},
                                      "wide.curriqunet.com") == "public"
          and cor.access_with_outline("sign_in", {"verdict": "outline"}, "wide.curriqunet.com") == "sign_in"
          and cor.access_with_outline("refused", o1, "wide.curriqunet.com") == "refused")
finally:
    cor.INDEX_DIR = _keep

# 8. --only takes several colleges in one run (S683), and one part still works as before.
check("8 --only keeps every college a comma-separated part names, and no other",
      cor.only_matches("Fullerton College", "Fullerton,Grossmont, Southwestern")
      and cor.only_matches("Southwestern College", "Fullerton,Grossmont, Southwestern")
      and cor.only_matches("North Orange Continuing Education", "north orange")
      and not cor.only_matches("Chabot College", "Fullerton,Grossmont")
      and cor.only_matches("Chabot College", "") and cor.only_matches("Chabot College", " , "))

# 5. Nothing writes.
src = open(os.path.join(ROOT, "kb", "_course_outline_census.py")).read()
check("5 the pass reads the registry and writes no table (no POST, PATCH or rpc)",
      "method=" not in src and "/rpc/" not in src and "PATCH" not in src and "POST" not in src)

passed = sum(1 for _, ok, _ in results if ok)
for name, ok, why in results:
    print(("  ok   " if ok else "  FAIL ") + name + ("" if ok or not why else " — " + str(why)))
print("\ncourse_outline_census_test.py: %d/%d checks passed" % (passed, len(results)))
sys.exit(0 if passed == len(results) else 1)
