#!/usr/bin/env python3
"""City College of San Francisco's outline reads file parsed outcomes only (S690; d-ccsf-outline-trial-no-staff-names-s689).

Report 28 on ccsf.curricunet.com names curriculum staff (second reader on #3586, S689). The failure modes these checks
pin: a CCSF trial filing each page's whole text and HTML, as every other host's trial does, so a staff name lands on
a branch; a row carrying the page's title or text beside its outcomes; the workflow keeping a page file that reached
a CCSF folder; CCSF's CONTENTS heading filed as the last outcome on every page; a full read run before anyone has
counted a trial's rows by eye; a trial that parsed a page the Reader's caps would cut in a full read
(p-reader-cap-hides-mtsac-results-s689). Pure-stdlib python; nothing here reaches the network.
"""
import gzip
import importlib.util
import json
import os
import re
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("course_outcomes_read", os.path.join(ROOT, "kb", "_course_outcomes_read.py"))
read = importlib.util.module_from_spec(spec)
spec.loader.exec_module(read)

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


REPORT = "https://ccsf.curricunet.com/DynamicReports/AllFieldsReportByEntity/15634?entityType=Course&reportId=28"
STAFF = "Pat Q. Staffperson"
# A report 28 page as COBIx read AAPS 100's (#3533), with a person named above and below the outcomes.
TEXT = ("GENERAL DESCRIPTION\nCourse Outline of Record\nOriginator: " + STAFF + "\nUnits: 3\nLecture hours 54\n"
        "COURSE SPECIFICS\nCATALOG DESCRIPTION\nAn orientation to academic success.\n"
        "STUDENT LEARNING OUTCOMES\nUpon completion of this course, a student will be able to:\n"
        "1. Identify and evaluate academic and student support services.\n"
        "2. Analyze the behavior of diverse groups and individuals.\n"
        "CONTENTS\nCourse Content: study skills\nINSTRUCTIONAL METHODOLOGY\nMethods of Evaluation: exams\n"
        "CLASSIFICATION\nDepartment Chair: " + STAFF + "\n")
HTML = "<html><head><title>Course Outline: " + STAFF + "</title></head><body><pre>" + TEXT + "</pre></body></html>"


class _Page:
    def __init__(self, text, html):
        self.text, self.html = text, html

    def evaluate(self, js, arg=None):
        return self.text

    def content(self):
        return self.html


class _Reader:
    def __init__(self, text=TEXT, html=HTML):
        self.page = _Page(text, html)

    def load(self, url):
        return {"url": url, "final_url": url, "status": 200, "title": "Course Outline: " + STAFF,
                "body": self.page.text[:6000], "html": self.page.html[:read.READER_HTML_CAP],
                "content_type": "text/html", "links": []}


COURSE = {"code": "AAPS 100", "title": "Achieving an Academic Attitude", "course_id": 15634, "report": REPORT,
          "named_by": ["city_of_san_francisco"]}

# 1. The host and the parse.
check("1 ccsf.curricunet.com is an outcomes-only host; another host is not",
      read.outcomes_only(REPORT) and not read.outcomes_only("https://www.mtsac.edu/slo/index.html?course=X"))
row = read.read_one(_Reader(), COURSE)
check("1 the two outcomes parse, CONTENTS is a heading and never an outcome",
      row["outcomes"] == ["Identify and evaluate academic and student support services.",
                          "Analyze the behavior of diverse groups and individuals."], row["outcomes"])
check("1 the lead-in is filed as the lead, never an outcome",
      (row.get("lead") or "").startswith("Upon completion"), row.get("lead"))
check("1 the section headings are filed as heading words only, in the page's order",
      row.get("section_heads") == ["COURSE OUTLINE", "UNITS", "CATALOG DESCRIPTION", "STUDENT LEARNING OUTCOMES",
                                   "CONTENTS", "COURSE CONTENT", "METHODS OF EVALUATION"], row.get("section_heads"))

# 2. No page text in a CCSF row.
check("2 GUARD: the row keeps only the outcomes-only fields",
      set(row) <= set(read.OUTCOMES_ONLY_KEYS), sorted(set(row) - set(read.OUTCOMES_ONLY_KEYS)))
check("2 GUARD: no staff name anywhere in the row (the page's title stays out)",
      STAFF not in json.dumps(row) and "Originator" not in json.dumps(row))
check("2 the row says whether either cap cut the page",
      row["text_cut"] is False and row["html_cut"] is False and row["html_chars"] == len(HTML))
big = HTML.replace("<body>", "<body><script>" + "x" * read.READER_HTML_CAP + "</script>")
whole = read.read_one(_Reader(html=big), COURSE)
check("2 a page past the Reader's HTML cap is parsed from the whole page, so it is not cut (trial 44738175152)",
      whole["html_cut"] is False and whole["html_chars"] == len(big) and whole["outcomes"] == row["outcomes"],
      (whole["html_cut"], whole["html_chars"]))


class _NoContent(_Reader):
    def __init__(self, html):
        super().__init__(html=html)
        self.page.content = lambda: (_ for _ in ()).throw(RuntimeError("closed"))


cut = read.read_one(_NoContent(big), COURSE)
check("2 GUARD: when only the Reader's cut copy was parsed, the row says html_cut",
      cut["html_cut"] is True and cut["html_chars"] == read.READER_HTML_CAP, (cut["html_cut"], cut["html_chars"]))
other = read.read_one(_Reader(), {**COURSE, "report": "https://example.edu/outline/1"})
check("2 another host's row is unchanged: it keeps its page title", "title_printed" in other
      and "section_heads" not in other)

# 3. A CCSF trial files no page file; another host's trial does.
with tempfile.TemporaryDirectory() as tmp:
    check("3 GUARD: a CCSF trial page writes no file", read.file_trial_page(_Reader(), tmp, COURSE) == []
          and os.listdir(tmp) == [])
    wrote = read.file_trial_page(_Reader(), tmp, {**COURSE, "report": "https://example.edu/outline/1"})
    check("3 another host's trial still files the page's text and HTML", len(wrote) == 2
          and all(os.path.exists(p) for p in wrote))

# 3b. A page still navigating when the copy is read (Victor Valley ENGL 101, run 50197345200) files no copy and lets the
# trial go on; a page that settles on the retry is filed.
class _Moving:
    def __init__(self, fails):
        self.fails = fails
        self.page = self

    def evaluate(self, js):
        if self.fails > 0:
            self.fails -= 1
            raise RuntimeError("Page.evaluate: Execution context was destroyed, most likely because of a navigation")
        return TEXT

    def content(self):
        return "<html><body>%s</body></html>" % TEXT

    def wait_for_load_state(self, *a, **k):
        return None


with tempfile.TemporaryDirectory() as tmp:
    vv = {**COURSE, "report": "https://vvc.curriqunet.com/outline/1"}
    check("3b a page that keeps navigating files no copy and raises nothing", read.file_trial_page(_Moving(5), tmp, vv) == []
          and os.listdir(tmp) == [])
    again = read.file_trial_page(_Moving(1), tmp, vv)
    check("3b a page that settles on the retry is filed", len(again) == 2 and all(os.path.exists(p) for p in again))

# 4. The workflow's guard: page files in a CCSF read folder are removed, another host's kept.
with tempfile.TemporaryDirectory() as tmp:
    ccsf, rccd = os.path.join(tmp, "trial_9"), os.path.join(tmp, "trial_8")
    os.makedirs(ccsf)
    os.makedirs(rccd)
    json.dump({"host": "https://ccsf.curricunet.com/", "rows": [row]}, open(os.path.join(ccsf, "read.json"), "w"))
    json.dump({"host": "https://rccd.curriqunet.com/", "rows": [other]}, open(os.path.join(rccd, "read.json"), "w"))
    for folder in (ccsf, rccd):
        open(os.path.join(folder, "AAPS_100.txt"), "w").write(TEXT)
        with gzip.open(os.path.join(folder, "AAPS_100.html.gz"), "wt") as f:
            f.write(HTML)
    gone = read.strip_page_files(tmp)
    check("4 GUARD: the CCSF folder's page files are removed", sorted(os.listdir(ccsf)) == ["read.json"]
          and len(gone) == 2, os.listdir(ccsf))
    check("4 another host's page files stay", len(os.listdir(rccd)) == 3)
    leaked = [f for d, _, fs in os.walk(ccsf) for f in fs if STAFF in open(os.path.join(d, f), errors="ignore").read()]
    check("4 GUARD: nothing left in the CCSF folder names the staff member", leaked == [], leaked)

# 5. The self-recall count and the gate.
with tempfile.TemporaryDirectory() as tmp:
    folder = os.path.join(tmp, "trial_7")
    os.makedirs(folder)
    cut = {**row, "code": "BIO 1", "text_cut": True}
    rows = [row, cut] + [{**row, "code": "X %d" % i} for i in range(10)]
    fp = read.parser_fingerprint()

    def trial(rows_, parser=fp):
        json.dump({"parser_fingerprint": parser, "rows": rows_}, open(os.path.join(folder, "read.json"), "w"))

    def counts(rows_, slo=2, src="the page's SLO section in trial 7's log, by eye", parser=fp):
        eye_ = {"trial": "7", "parser_fingerprint": parser, "pages": {r["code"]: {"slo": slo, "objective": 0, "by": "fixture", "from": src,
                                                    "at": "2026-11-20T13:00:00Z"} for r in rows_}}
        json.dump(eye_, open(path, "w"))
        return eye_

    path = os.path.join(tmp, "recall.json")
    trial(rows)
    eye = counts(rows)
    rc = read.rows_recall(path, tmp)
    check("5 the count matches each row's parsed outcomes and objectives", rc["right"] == 11 and rc["pages"] == 12,
          rc)
    check("5 GUARD: a row whose page reached a cap counts as wrong",
          [w[0] for w in rc["wrong"]] == ["BIO 1"] and rc["wrong"][0][2] == "page reached a cap", rc["wrong"])
    check("5 11 of 12 passes the 90% gate", rc["ok"])
    eye["pages"]["X 1"]["slo"] = 3
    json.dump(eye, open(path, "w"))
    check("5 GUARD: a page count that differs from the parse fails it (10 of 12)", not read.rows_recall(path, tmp)["ok"])
    check("5 no recall file: the count is 0 of 0 and fails", not read.rows_recall(os.path.join(tmp, "none.json"))["ok"])
    # The second reader's fake trials on #3601: each opened the first gate.
    empty = [{**row, "code": "E %d" % i, "outcomes": [], "shape": "none", "fingerprint": None} for i in range(12)]
    trial(empty)
    counts(empty, slo=0)
    rc = read.rows_recall(path, tmp)
    check("5 GUARD: a trial of 12 empty rows is refused, though every count matches", not rc["ok"]
          and "0 of 12 pages" in (rc["why"] or ""), rc["why"])
    refused = [{**row, "code": "R %d" % i, "status": 403, "outcomes": [], "shape": "none"} for i in range(12)]
    trial(refused)
    counts(refused, slo=0)
    rc = read.rows_recall(path, tmp)
    check("5 GUARD: a trial of 12 rows refused with 403 is refused, each row counted wrong", not rc["ok"]
          and rc["right"] == 0 and all(w[2] == "status 403" for w in rc["wrong"]), rc)
    good = [{**row, "code": "G %d" % i} for i in range(12)]
    trial(good, parser="an older parser")
    counts(good, parser="an older parser")
    rc = read.rows_recall(path, tmp)
    check("5 GUARD: a trial another parser filed is refused", not rc["ok"] and "filed by parser" in rc["why"], rc["why"])
    trial(good)
    counts(good)
    check("5 the same trial under the current parser passes", read.rows_recall(path, tmp)["ok"])
    # S703: a count bound to another trial's parser than the trial it names (repointed by hand, or refiled) is refused,
    # and so is a count that names no parser at all.
    counts(good, parser="an older parser")
    rc = read.rows_recall(path, tmp)
    check("5 GUARD: a count that names another parser than its trial's is refused, though every count matches",
          not rc["ok"] and "point the count at the trial" in (rc["why"] or ""), rc["why"])
    counts(good, parser=None)
    check("5 GUARD: a count that names no parser is refused", not read.rows_recall(path, tmp)["ok"])
    counts(good)
    counts(good, src="row")
    rc = read.rows_recall(path, tmp)
    check("5 GUARD: counts read off the trial's own rows name no source and fail", not rc["ok"] and rc["right"] == 0, rc)
    keep = read.STOP
    read.STOP = re.compile(keep.pattern.replace("contents?", "content"), keep.flags)
    moved = read.parser_fingerprint()
    read.STOP = keep
    check("5 the fingerprint moves when a parser pattern moves, and is steady otherwise",
          moved != fp and read.parser_fingerprint() == fp)
    # #3601's second reader: _ws, READER_HTML_CAP and the census's SLO_HEADING each reach a parse.
    keep_cap, keep_head = read.READER_HTML_CAP, read.cor.SLO_HEADING
    read.READER_HTML_CAP = keep_cap + 1
    by_cap = read.parser_fingerprint()
    read.READER_HTML_CAP = keep_cap
    read.cor.SLO_HEADING = re.compile(keep_head.pattern + "|NEVER PRINTED", keep_head.flags)
    by_head = read.parser_fingerprint()
    read.cor.SLO_HEADING = keep_head
    check("5 the fingerprint moves with the Reader's HTML cap and the census's SLO heading, and names _ws",
          by_cap != fp and by_head != fp and read.parser_fingerprint() == fp and "_ws" in read.PARSER_PARTS)
    check("5 the Reader's cap is the census Reader's own number, imported",
          read.READER_HTML_CAP == read.cor.census.HTML_CAP)
    # #3601's second reader: the gate checks each counted row's host.
    trial(good)
    counts(good)
    check("5 with no host named a tmp recall file reads every row", read.rows_recall(path, tmp)["ok"])
    rc = read.rows_recall(path, tmp, host="rccd.curriqunet.com")
    check("5 GUARD: rows read from another host than the gate's count wrong", not rc["ok"] and rc["right"] == 0
          and all("read from ccsf.curricunet.com" in w[2] for w in rc["wrong"]), rc["wrong"][:1])
    check("5 the gate's own host passes", read.rows_recall(path, tmp, host="ccsf.curricunet.com")["ok"])


# 5b. A page parsed from the Reader's cut copy that finds nothing files "cut", never "none" (COBIx on #3586, point 1).
class _Page:
    def content(self):
        raise RuntimeError("the browser lost the page")


class _Reader:
    page = _Page()


keep_load = read.cor.load_full
long_html = "<html><body>" + "x" * read.READER_HTML_CAP + "</body></html>"
try:
    read.cor.load_full = lambda reader, url: {"status": 200, "final_url": url, "body": "Course Outline\nUnits: 3\n",
                                              "html": long_html[:read.READER_HTML_CAP], "title": "x"}
    other = "https://rccd.curriqunet.com/DynamicReports/AllFieldsReportByEntity/1?entityType=Course&reportId=4"
    got = read.read_one(_Reader(), {"code": "ENG 1", "report": other})
    check("5b GUARD: a cut page that parses nothing files shape cut, with why", got["shape"] == "cut"
          and got["html_cut"] and "cap" in (got.get("why_none") or ""), {k: got.get(k) for k in ("shape", "why_none")})
    read.cor.load_full = lambda reader, url: {"status": 200, "final_url": url, "body": "Course Outline\nUnits: 3\n",
                                              "html": "<html><body>short</body></html>", "title": "x"}
    got = read.read_one(_Reader(), {"code": "ENG 1", "report": other})
    check("5b a page under the cap that parses nothing still files none", got["shape"] == "none"
          and not got["html_cut"], got["shape"])
finally:
    read.cor.load_full = keep_load

# 6. The excerpt a person counts from: the SLO section as printed, cut by its two headings, never the page.
ex = read.slo_excerpt(TEXT)
check("6 the excerpt is the section between STUDENT LEARNING OUTCOMES and CONTENTS",
      ex == ["Upon completion of this course, a student will be able to:",
             "1. Identify and evaluate academic and student support services.",
             "2. Analyze the behavior of diverse groups and individuals."], ex)
check("6 GUARD: the excerpt and its log lines carry no staff name",
      STAFF not in json.dumps(ex) and STAFF not in read.excerpt_log("AAPS 100", ex))
check("6 GUARD: with no CONTENTS heading in reach nothing is printed",
      read.slo_excerpt(TEXT.replace("CONTENTS\n", "")) is None
      and STAFF not in read.excerpt_log("AAPS 100", read.slo_excerpt(TEXT.replace("CONTENTS\n", ""))))
check("6 report 28 is recorded as printing no objectives", not read.prints_objectives(REPORT))

def gate_stale(path):
    """Why a recall gate is stale, or None: its trial was filed by a parser other than the current one. A stale gate
    is named as stale, never failed: the reader refuses the full read on its own (S691's second reader)."""
    want = json.load(open(path))
    trial = os.path.join(read.OUT_DIR, "trial_%s" % want["trial"], "read.json")
    if not os.path.exists(trial):
        return None
    filed = json.load(open(trial))
    fp = filed.get("parser_fingerprint")
    # Each host's own fingerprint: Peralta's section parse joins lan.curriqunet.com's alone (S703).
    return None if fp == read.parser_fingerprint(filed.get("host")) else "trial %s filed by parser %s" % (
        want["trial"], (fp or "?")[:8])


index = os.path.join(ROOT, "kb", "course_outline_index", "index_44696736058.json")
rc = read.rows_recall(read.CCSF_RECALL)
ccsf_stale = gate_stale(read.CCSF_RECALL)
if ccsf_stale:
    # S703: no file change refreshes it. The parser moved in the text path report 28 reads (SLO_TITLE, LEAD,
    # HEAD_NUMBER, ROMAN_HEAD, outcomes_of, objectives_of, read_one), and the trial filed no page to reparse.
    print("note City College of San Francisco's gate is stale (%s): a reread needs a new trial (kb/course_outcomes/.run: "
          "index=kb/course_outline_index/index_44696736058.json, slugs=city_of_san_francisco, trial=12), an eye "
          "recount of its excerpt log into ccsf_recall.json (trial and parser_fingerprint moved to the new run), then "
          "the read" % ccsf_stale)
if not rc["ok"]:
    try:
        read.main(["--index", index, "--slugs", "city_of_san_francisco", "--part", "1", "--of", "1"])
        refused = False
    except SystemExit as exc:
        refused = "self-recall" in str(exc)
    check("5 GUARD: with CCSF's count short%s, a full read refuses before it loads a page"
          % (" (its gate is stale: %s)" % ccsf_stale if ccsf_stale else ""), refused)
else:
    check("5 CCSF's self-recall count passes, so a full read may run", rc["ok"], rc)

# 6. S691: Saddleback's and Irvine Valley's host and Rio Hondo's read outcomes only from their first trial, log no
# excerpt until a person records the host's heading pair, and a full read there refuses with no recall file.
for host in ("saddleback.curriqunet.com", "riohondo.curriqunet.com"):
    url = "https://%s/DynamicReports/AllFieldsReportByEntity/1?entityType=Course&reportId=201" % host
    check("6 %s files parsed outcomes only, its trial no page file" % host,
          read.outcomes_only(url) and set(read.file_row({"code": "X 1", "report": url, "title_printed": STAFF,
                                                          "outcomes": ["a"]})) <= set(read.OUTCOMES_ONLY_KEYS))
    check("6 %s's excerpt log of a page that names its staff names none of them" % host,
          STAFF not in read.excerpt_log("X 1", read.slo_excerpt(TEXT, host), host)
          and STAFF not in read.probe_log("X 1", TEXT))
    named = [p for h, p in read.recall_files() if h == host]
    check("6 GUARD: every recall file %s records is committed (a missing file fails here)" % host,
          named and all(os.path.exists(p) for p in named), [p for p in named if not os.path.exists(p)])
check("6 City College of San Francisco's excerpt is unchanged by the host argument",
      read.slo_excerpt(TEXT) == read.slo_excerpt(TEXT, "ccsf.curricunet.com") is not None)
RIO = ("Outline w/SLO\nI. Cover\nOriginator: " + STAFF + "\nV. Course Objectives\nThe Student Will Be Able To:\nRecord transactions.\n"
       "Prepare statements.\nVI. Methods of Instruction:\nLecture\nIX. Student Learning Outcome\n"
       "1. Prepare a balance sheet.\n2. Explain accrual accounting.\nX. Texts/Instructional Materials:\n" + STAFF + "\n")
rio = "riohondo.curriqunet.com"
check("6 Rio Hondo's excerpts: IX. Student Learning Outcome to X. Texts, V. Course Objectives to VI. Methods; no "
      "person's line in either",
      read.slo_excerpt(RIO, rio) == ["1. Prepare a balance sheet.", "2. Explain accrual accounting."]
      and read.objectives_excerpt(RIO, rio) == ["The Student Will Be Able To:", "Record transactions.", "Prepare statements."]
      and STAFF not in read.excerpt_log("X 1", read.slo_excerpt(RIO, rio), rio)
      and read.objectives_excerpt(RIO, "ccsf.curricunet.com") is None)
got_rio = read.parse_page("", RIO, read.page_system("https://%s/x" % rio), "https://%s/x?reportId=358" % rio)
check("6 the parser reads Rio Hondo's Roman-numbered sections: 2 SLOs and 2 objectives, the headings without numerals, "
      "and its lead-in 'The Student Will Be Able To:' is the lead, never an objective (trial 44884988614)",
      got_rio["outcomes"] == ["Prepare a balance sheet.", "Explain accrual accounting."]
      and got_rio["objectives"] == ["Record transactions.", "Prepare statements."]
      and got_rio["heading"] == "Student Learning Outcome" and got_rio["objectives_heading"] == "Course Objectives"
      and got_rio["objectives_lead"] == "The Student Will Be Able To:", got_rio)
EGSS = ("V. Course Objectives\nThe Student Will Be Able To:\nStudents will be able to analyze concepts of ethnic studies.\n"
        "Students will be able to apply theory to critical events.\nVI. Methods of Instruction:\n")
two_leads = ("Course Objectives\nAt the conclusion of this course, the student should be able to:\n"
             "Upon completion of the course, students will be able to:\nInterpret results.\nCourse Content\n")
check("6 after a lead-in, a line that opens 'Students will be able to' and states the objective is an objective "
      "(Rio Hondo EGSS 110, trial 44885957222); a second line that ends as a lead-in is still passed over (Santa Ana)",
      read.objectives_of(EGSS)["objectives"] == ["Students will be able to analyze concepts of ethnic studies.",
                                                 "Students will be able to apply theory to critical events."]
      and read.objectives_of(two_leads)["objectives"] == ["Interpret results."], read.objectives_of(EGSS))
for name, host, slug, path in (("Rio Hondo", rio, "rio_hondo", read.RIO_HONDO_RECALL),
                               ("Saddleback", "saddleback.curriqunet.com", "saddleback", read.SADDLEBACK_RECALL),
                               ("Irvine Valley", "saddleback.curriqunet.com", "irvine_valley",
                                read.IRVINE_VALLEY_RECALL),
                               ("Madera", "madera.curriqunet.com", "madera", read.MADERA_RECALL)):
    rc = read.recall_for(host, slug)
    why = gate_stale(path)
    if why:
        # A parser change stales every gate it touches; the gate then refuses a full read, which is its job. A reread
        # needs a new trial, an eye recount of its excerpt log into the recall file, then the read (S691).
        check("6 %s's gate is stale (%s): a full read there refuses until a new trial is counted by eye" % (name, why),
              not rc["ok"] and "filed by parser" in (rc["why"] or ""), rc)
    else:
        check("6 %s's self-recall count passes: 12 of 12 pages, SLOs and objectives counted by eye from its trial's "
              "log, bound to the current parser" % name, rc["ok"] and rc["right"] == 12, rc)
def gate_mismatch(path):
    """Why a committed count is bound to the wrong trial, or None: its parser line names another parser than the
    trial it names was filed by, or that trial is not committed (S703, f-ccsf-outline-gate-stale-on-main-s691)."""
    want = json.load(open(path))
    trial = os.path.join(read.OUT_DIR, "trial_%s" % want.get("trial"), "read.json")
    if not os.path.exists(trial):
        return "its trial %s is not committed" % want.get("trial")
    filed = json.load(open(trial)).get("parser_fingerprint")
    if not want.get("parser_fingerprint") or want["parser_fingerprint"] != filed:
        return "it names parser %s, its trial %s was filed by %s" % (
            (want.get("parser_fingerprint") or "none")[:8], want["trial"], (filed or "none")[:8])
    return None


mismatched = {os.path.basename(p): gate_mismatch(p) for h, p in read.recall_files() if gate_mismatch(p)}
check("6 GUARD: every committed recall file names the parser its own trial was filed by (%d files)"
      % len(read.recall_files()), not mismatched, mismatched)
check("6 GUARD: every college's gate is either current or named stale, never bound to another trial's parser",
      all(gate_mismatch(p) is None and (gate_stale(p) is None or not read.rows_recall(p, host=h)["ok"])
          for h, p in read.recall_files()))
check("6 GUARD: Saddleback's count never opens a read for Irvine Valley on the same host, and a host with no file is "
      "refused",
      read.recall_path("saddleback.curriqunet.com", "irvine_valley") != read.SADDLEBACK_RECALL
      and not read.recall_for("saddleback.curriqunet.com", "saddleback,irvine_valley")["ok"]
      and not read.recall_for("sdccd.curriqunet.com", "san_diego_of_continuing_education")["ok"])
# S697: Irvine Valley's outlines sit on Saddleback's host, printed by its Official Course Outline of Record (198). Each
# college's count is keyed by its slug on the shared host, and a count opens a read for its own college alone.
sbh_host = "saddleback.curriqunet.com"
check("6 the shared host resolves each college to its own recall file",
      read.recall_path(sbh_host, "saddleback") == read.SADDLEBACK_RECALL
      and read.recall_path(sbh_host, "irvine_valley") == read.IRVINE_VALLEY_RECALL
      and read.recall_path(sbh_host, "saddleback,irvine_valley") is None
      and read.recall_path(rio, "rio_hondo") == read.RIO_HONDO_RECALL)
_rbh = dict(read.RECALL_BY_HOST)
try:
    read.RECALL_BY_HOST[sbh_host] = {"irvine_valley": read.SADDLEBACK_RECALL}
    sb_for_ivc = read.recall_for(sbh_host, "irvine_valley")
finally:
    read.RECALL_BY_HOST.clear()
    read.RECALL_BY_HOST.update(_rbh)
with tempfile.TemporaryDirectory() as tmp:
    # An Irvine Valley count that points at Saddleback's trial (its pages, its counts), stamped with the current parser.
    sbw = json.load(open(read.SADDLEBACK_RECALL))
    ivc_path = os.path.join(tmp, "irvine_valley_recall.json")
    json.dump(dict(sbw, slugs="irvine_valley"), open(ivc_path, "w"))
    strial = json.load(open(os.path.join(read.OUT_DIR, "trial_%s" % sbw["trial"], "read.json")))
    os.makedirs(os.path.join(tmp, "trial_%s" % sbw["trial"]))
    json.dump(dict(strial, parser_fingerprint=read.parser_fingerprint()),
              open(os.path.join(tmp, "trial_%s" % sbw["trial"], "read.json"), "w"))
    ivc_on_sb_trial = read.rows_recall(ivc_path, tmp, host=sbh_host)
    sb_ok_there = read.rows_recall(read.SADDLEBACK_RECALL, tmp, host=sbh_host)
    _rbh = dict(read.RECALL_BY_HOST)
    try:
        read.RECALL_BY_HOST[sbh_host] = {"saddleback": ivc_path}
        ivc_for_sb = read.recall_for(sbh_host, "saddleback")
    finally:
        read.RECALL_BY_HOST.clear()
        read.RECALL_BY_HOST.update(_rbh)
check("6 GUARD: recall_for refuses Saddleback's recall file for an Irvine Valley read and Irvine Valley's for a "
      "Saddleback read, whatever file the table names",
      not sb_for_ivc["ok"] and "counts saddleback" in sb_for_ivc["why"]
      and not ivc_for_sb["ok"] and "counts irvine_valley" in ivc_for_sb["why"], (sb_for_ivc, ivc_for_sb))
check("6 GUARD: an Irvine Valley count over Saddleback's trial fails the gate (the trial read another college's "
      "pages), while Saddleback's own count over the same trial passes",
      not ivc_on_sb_trial["ok"] and "saddleback's pages" in (ivc_on_sb_trial["why"] or "") and sb_ok_there["ok"],
      (ivc_on_sb_trial, sb_ok_there))
_ix = lambda n: json.load(open(os.path.join(ROOT, "kb", "course_outline_index", "index_%s.json" % n)))
sb_index, ivc_index = _ix("44887971233"), _ix("44908824732")
sb_as_ivc = read.recall_for(sbh_host, "irvine_valley", sb_index)
ivc_as_sb = read.recall_for(sbh_host, "saddleback", ivc_index)
check("6 GUARD: a read's index must keep the client its counted trial's index kept: Saddleback's index with "
      "slugs=irvine_valley (report 201 pages as Irvine Valley's) and Irvine Valley's with slugs=saddleback are both "
      "refused; each college's own index passes (second reader on #3642)",
      not sb_as_ivc["ok"] and "client" in sb_as_ivc["why"] and not ivc_as_sb["ok"] and "client" in ivc_as_sb["why"]
      and read.recall_for(sbh_host, "irvine_valley", ivc_index)["ok"]
      and read.recall_for(sbh_host, "saddleback", sb_index)["ok"], (sb_as_ivc, ivc_as_sb))
def _main_refuses():
    """What a full read of Saddleback's index says with Irvine Valley's slug."""
    try:
        read.main(["--index", os.path.join(ROOT, "kb", "course_outline_index", "index_44887971233.json"),
                   "--slugs", "irvine_valley", "--part", "1", "--of", "2"])
    except SystemExit as exc:
        return str(exc)
    return ""


_own, by_college = read.outline_colleges.own, _main_refuses()
try:    # the count's own gate behind it, with the first one out of the way
    read.outline_colleges.own = lambda index, slugs, filed=(): (index, None)
    main_refused = _main_refuses()
finally:
    read.outline_colleges.own = _own
check("6 GUARD: the full read itself refuses Saddleback's index with slugs=irvine_valley before it loads a page",
      "self-recall" in main_refused and "client" in main_refused, main_refused)
check("6 GUARD: and before that gate it says the list names Saddleback College alone (S881)",
      "none under irvine_valley" in by_college, by_college)
_mv = dict(ivc_index, report_title="outline", report_ids=None)
check("6 GUARD: a read's index whose report differs from the counted trial's is refused too",
      "report_title" in (read.recall_for(sbh_host, "irvine_valley", _mv)["why"] or ""))
_u = "https://%s/DynamicReports/AllFieldsReportByEntity/1?entityType=Course&reportId=%s"
check("6 a Saddleback page (201) keeps its host's heading pairs; an Irvine Valley page (198) on the same host is keyed "
      "by its report, so Saddleback's pairs never cut its excerpt; other hosts are keyed by host",
      read.excerpt_key(_u % (sbh_host, "201")) == sbh_host
      and read.excerpt_pairs(read.excerpt_key(_u % (sbh_host, "201"))) == read.excerpt_pairs(sbh_host) != []
      and read.excerpt_key(_u % (sbh_host, "198")) == sbh_host + "/198"
      and read.excerpt_pairs(sbh_host + "/198") != read.excerpt_pairs(sbh_host)
      and read.excerpt_key(_u % (rio, "358")) == rio
      and read.excerpt_key(_u % ("ccsf.curricunet.com", "28")) == "ccsf.curricunet.com")
with tempfile.TemporaryDirectory() as tmp:
    want = json.load(open(read.RIO_HONDO_RECALL))
    bad = dict(want, pages=dict(want["pages"]))
    bad["pages"]["EGSS 110"] = dict(bad["pages"]["EGSS 110"], objective=0)
    bad["pages"]["ACCT 100"] = dict(bad["pages"]["ACCT 100"], **{"from": "row"})
    path = os.path.join(tmp, "r.json")
    json.dump(bad, open(path, "w"))
    # The trial's own rows, stamped with the current parser, so this guard tests the counts whether or not a parser
    # change has staled the committed gate.
    trial = json.load(open(os.path.join(read.OUT_DIR, "trial_%s" % want["trial"], "read.json")))
    os.makedirs(os.path.join(tmp, "trial_%s" % want["trial"]))
    json.dump(dict(trial, parser_fingerprint=read.parser_fingerprint()),
              open(os.path.join(tmp, "trial_%s" % want["trial"], "read.json"), "w"))
    rc_bad = read.rows_recall(path, tmp, host=rio)
check("6 GUARD: a Rio Hondo count changed or sourced from the row fails the gate (2 wrong of 12)",
      not rc_bad["ok"] and rc_bad["right"] == 10 and len(rc_bad["wrong"]) == 2, rc_bad)
mix = [{"course_id": 29363, "title": "Introduction to Public Speaking", "reports": ["u1"]},
       {"course_id": 29364, "title": "Introduction to Public Speaking - Honors", "reports": ["u2"]}]
retitled = [{"course_id": 8474, "title": "Foundations of Two-Dimensional Design", "reports": ["u1"]},
            {"course_id": 11308, "title": "Two-Dimensional Design", "reports": ["u2"]}]
check("6 a code that holds a course and its honors or lab version is left unread (Saddleback COMM 1000); retitled "
      "versions of one course (Crafton Hills ART 120) and one course id are read",
      read.variant_mix(mix) and not read.variant_mix(retitled) and not read.variant_mix(mix[:1])
      and not read.variant_mix([dict(mix[0]), dict(mix[1], reports=[])]))
imod = read.index_mod
hond = [{"course_id": 7012, "title": "Honda/Acura Chassis Electrical Systems", "reports": ["u1"]},
        {"course_id": 7013, "title": "Honda/Acura Express Service", "reports": ["u2"]}]
check("6 a code norm_code folds from two printed codes, holding two courses, is left unread (Rio Hondo's HOND 045 and "
      "HOND 045-1, courses 7012 and 7013; S691's second reader); one printed code, one course, or two spellings of one "
      "code are read",
      imod.code_suffix("HOND 045-1") == "1" and imod.code_suffix("HOND 045") == ""
      and imod.code_suffix("ACC-1A") == imod.code_suffix("ACC 1A") == ""
      and read.folded_pair(hond, {"", "1"}) and not read.folded_pair(hond, {""})
      and not read.folded_pair(hond[:1], {"", "1"}) and not read.folded_pair([hond[0], dict(hond[1], reports=[])], {"", "1"})
      and imod.record_code_suffixes(["rio_hondo"]).get("HOND 045") == {"", "1"},
      imod.record_code_suffixes(["rio_hondo"]).get("HOND 045"))
SB = ("Course Content - Learning Objectives\nStudents participating in this class will:\n"
      "Explain budgets.\nCompare investments.\nStudent Learning Outcomes\n"
      "Students completing this course satisfactorily will be able to:\nCreate a budget.\nChoose an investment.\n"
      "Course Content - Lecture\nOriginator: " + STAFF + "\n")
sb = "saddleback.curriqunet.com"
got_sb = read.parse_page("", SB, read.page_system("https://%s/x" % sb), "https://%s/x?reportId=201" % sb)
check("6 Saddleback's Course Outline: its lead-in is the lead, never an outcome, and Course Content - Learning "
      "Objectives heads its objectives (trial 44889396093)",
      got_sb["outcomes"] == ["Create a budget.", "Choose an investment."]
      and got_sb["lead"] == "Students completing this course satisfactorily will be able to:"
      and got_sb["objectives"] == ["Explain budgets.", "Compare investments."], got_sb)
check("6 Saddleback's excerpts end at the next Course Content heading and at Student Learning Outcomes, no person's line",
      read.slo_excerpt(SB, sb) == ["Students completing this course satisfactorily will be able to:", "Create a budget.",
                                   "Choose an investment."]
      and read.objectives_excerpt(SB, sb)[-1] == "Compare investments."
      and STAFF not in " ".join(read.slo_excerpt(SB, sb) + read.objectives_excerpt(SB, sb)))
probe = read.probe_log("X 1", TEXT)
check("6 a host with no heading pair logs only the lines that name outcomes or objectives, never a person's line",
      STAFF not in probe and "STUDENT LEARNING OUTCOMES" in probe
      and all(read.PROBE.search(ln.split("| ", 1)[1]) for ln in probe.split("\n")[1:-1]), probe)
_saved = dict(read.EXCERPT_BY_HOST)
read.EXCERPT_BY_HOST["x.example"] = [("Course Outcomes", ("Content", "Textbooks")), ("STUDENT LEARNING OUTCOMES", "CONTENTS")]
try:
    two = read.slo_excerpt(TEXT, "x.example")
finally:
    read.EXCERPT_BY_HOST.clear()
    read.EXCERPT_BY_HOST.update(_saved)
check("6 a host may record several heading pairs; the first whose SLO heading the page prints decides",
      two == read.slo_excerpt(TEXT) and read.excerpt_pairs("nowhere.example") == [], two)

# 7. The self-recall count for VARIANT_TITLE, variant_mix and row_code (S691's second reader, finding 2): every count in
# kb/course_outcomes/variant_recall.json recomputed from the indexes it names.
VR = json.load(open(os.path.join(ROOT, "kb", "course_outcomes", "variant_recall.json")))
IDX = os.path.join(ROOT, "kb", "course_outline_index")
counted = [n for n in VR["indexes"] if os.path.exists(os.path.join(IDX, n))]
got_by, missing = {}, []
for name in counted:
    idx = json.load(open(os.path.join(IDX, name)))["index"]
    shared = [c for c, es in sorted(idx.items()) if len({e.get("course_id") for e in es if e.get("reports")}) >= 2]
    if shared:
        got_by[name] = {"shared": len(shared), "variant": [c for c in shared if read.variant_mix(idx[c])]}
    for code in (VR["by_index"].get(name) or {}).get("different") or {}:
        if code not in shared or read.variant_mix(idx[code]):
            missing.append((name, code))
want_by = {k: {"shared": v["shared"], "variant": v["variant"]} for k, v in VR["by_index"].items()}
check("7 every index the record counts is committed (%d), none of them a superseded build" % len(counted),
      len(counted) == len(VR["indexes"]) == VR["indexes_read"] and not set(counted) & set(VR["superseded"])
      and set(want_by) <= set(counted), (len(counted), VR["indexes_read"]))
check("7 the honors-or-lab rule over %d indexes: %d shared codes, %d left unread, each a course and its honors or lab "
      "version, none missed (the record's counts by eye)" % (VR["indexes_read"], VR["totals"]["shared"],
                                                            VR["totals"]["variant"]),
      got_by == want_by and sum(v["shared"] for v in got_by.values()) == VR["totals"]["shared"]
      and sum(len(v["variant"]) for v in got_by.values()) == VR["totals"]["variant"],
      [(k, got_by.get(k), want_by.get(k)) for k in set(got_by) | set(want_by) if got_by.get(k) != want_by.get(k)])
check("7 the %d codes that hold different courses still read as retitles under the title rule (the gap the record "
      "names: Chabot FT 1, Palomar NURS 118 and 217, three at Crafton Hills, Rio Hondo HOND 045)"
      % VR["totals"]["different"], not missing and VR["totals"]["different"] == 7, missing)
sbh = VR["saddleback_honors_codes"]
sb_idx = json.load(open(os.path.join(IDX, sbh["index"])))["index"]
hcodes = {c: es for c, es in sb_idx.items() if re.search(r"\d[A-Z]*H$", c.split(" ", 1)[1])
          and any(e.get("reports") for e in es)}
check("7 row_code: Saddleback's %d readable codes ending H each read Honors in every entry" % sbh["count"],
      len(hcodes) == sbh["count"]
      and all(re.search(r"honors", e.get("title") or "", re.I) for es in hcodes.values() for e in es),
      len(hcodes))
drops = {}
for slug, name in (("saddleback", sbh["index"]), ("rio_hondo", "index_44882239715.json")):
    index = json.load(open(os.path.join(IDX, name)))
    kept = {c["code"] for c in read.wanted_courses(index, [slug])}
    _vm, _fp = read.variant_mix, read.folded_pair
    try:
        read.variant_mix = lambda e: False
        by_variant = {c["code"] for c in read.wanted_courses(index, [slug])} - kept
        read.folded_pair = lambda e, s: False
        every = {c["code"] for c in read.wanted_courses(index, [slug])}
    finally:
        read.variant_mix, read.folded_pair = _vm, _fp
    drops[slug] = {"wanted": len(kept), "variant": sorted(by_variant), "folded": sorted(every - kept - by_variant)}
check("7 no code Saddleback's or Rio Hondo's records want drops to the honors-or-lab rule; the folded-code rule drops "
      "Rio Hondo's HOND 045 alone (Saddleback 1,309 wanted, Rio Hondo 995)",
      # Rio Hondo 946 to 956 (S759): the lookup read filed seven noncredit programs with no closed list, and they
      # name ten courses the index holds an outline for (NART 291 to 294, NBAS 016 to 019, NBIZ 038 and 039).
      # Saddleback 1,301 to 1,306 (S880): the missing-records round filed two noncredit programs, and they name five
      # courses the index holds an outline for (AESL 760NC and 761NC, CNA 425NC to 427NC).
      # Rio Hondo 956 to 994 (S880): that round filed five programs here, and they name 38 more courses the index holds
      # an outline for: 35 of its two bachelor's degrees, NBAS 044 and 045, and MATH 185.
      # Saddleback 1,306 to 1,304 (S880): the second wrong-page round emptied Site Supervisor 22897, the one record that
      # named CDE 128 and CDE 129, and it named them only as courses of the state's list that its page did not print.
      # Saddleback 1,304 to 1,306 and Rio Hondo 994 to 995 (S881): a read also asks for the courses on an Active program
      # that only the State's file names (state_listed): CDE 128 and CUL 271NC, and CIT 103.
      # Saddleback 1,306 to 1,309 (S881): and for the courses COBI counts on a program in teach-out or approved.
      drops == {"saddleback": {"wanted": 1309, "variant": [], "folded": []},
                "rio_hondo": {"wanted": 995, "variant": [], "folded": ["HOND 045"]}}, drops)

# 8. The read names every code it leaves unread because one index code holds two courses (S852). wanted_courses
#    skipped such a code and left no line: Victor Valley's read 50213577983 asked for 806 courses, left 12 codes
#    holding 41 courses unread (AUTO 79 holds AUTO 79, 79.1, 79.2 and 79.3) and filed "not_read": []. Sam's
#    collection rule (2026-12-01): nothing drops silently; a reader counts and prints every skip with its reason.
def _rep(n):
    return ["https://example.curriqunet.com/DynamicReports/AllFieldsReportByEntity/%d?entityType=Course&reportId=1" % n]


FU_INDEX = {"url": "https://example.curriqunet.com/", "index": {
    "AUTO 79": [{"course_id": 1, "title": "Basic Engine Performance", "reports": _rep(1)},
                {"course_id": 2, "title": "Advanced Engine Performance", "reports": _rep(2)}],
    "COMM 1000": [{"course_id": 3, "title": "Introduction to Public Speaking", "reports": _rep(3)},
                  {"course_id": 4, "title": "Introduction to Public Speaking Honors", "reports": _rep(4)}],
    "ART 101": [{"course_id": 5, "title": "Survey of Art", "reports": _rep(5)}],
    "ART 120": [{"course_id": 6, "title": "Drawing", "reports": _rep(6)},
                {"course_id": 7, "title": "Drawing I", "reports": _rep(7)}],
    "MUS 10": [{"course_id": 8, "title": "Piano", "reports": []}, {"course_id": 9, "title": "Piano II", "reports": []}],
}}
FU_CODES = ["AUTO 79", "COMM 1000", "ART 101", "ART 120", "MUS 10", "HIST 5"]
FU_SUFFIXES = {"AUTO 79": {"", "1"}, "COMM 1000": {""}, "ART 101": {""}, "ART 120": {""}, "MUS 10": {"", "1"}}
_rc, _rs = read.index_mod.record_codes, read.index_mod.record_code_suffixes
try:
    read.index_mod.record_codes = lambda slugs, *a: {s: FU_CODES for s in slugs}
    read.index_mod.record_code_suffixes = lambda slugs, *a: FU_SUFFIXES
    fu_wanted = {w["code"] for w in read.wanted_courses(FU_INDEX, ["example"])}
    fu = {u["code"]: u for u in read.folded_unread(FU_INDEX, ["example"])}
    fu_shared = read.folded_unread({"url": "https://%s/" % next(iter(read.SHARED_CODE_HOSTS)),
                                    "index": FU_INDEX["index"]}, ["example"])
    fu_empty = read.folded_unread({"url": FU_INDEX["url"]}, ["example"])
finally:
    read.index_mod.record_codes, read.index_mod.record_code_suffixes = _rc, _rs
check("8 folded_unread names the two codes the read leaves unread, each with its reason, college and courses",
      fu_wanted == {"ART 101", "ART 120"} and sorted(fu) == ["AUTO 79", "COMM 1000"]
      and "two codes" in fu["AUTO 79"]["why"] and "honors or lab" in fu["COMM 1000"]["why"]
      and all(u["college"] == "example" and len(u["courses"]) == 2 for u in fu.values())
      and fu["AUTO 79"]["courses"][0] == {"course_id": 1, "title": "Basic Engine Performance"},
      (sorted(fu_wanted), fu))
check("8 asked plus named is every recorded code that holds a report: no code falls between the two",
      fu_wanted | set(fu) == {c for c, es in FU_INDEX["index"].items() if any(e.get("reports") for e in es)}
      & set(FU_CODES), (sorted(fu_wanted), sorted(fu)))
check("8 folded_unread is empty on a shared-code host (shared_code_unread names those) and on an index with no courses",
      fu_shared == [] and fu_empty == [], (fu_shared, fu_empty))
rh_index = json.load(open(os.path.join(IDX, "index_44882239715.json")))
rh_unread = read.folded_unread(rh_index, ["rio_hondo"])
check("8 on Rio Hondo's index the one code named is HOND 045, the code check 7 shows the read drops",
      [u["code"] for u in rh_unread] == ["HOND 045"] and len(rh_unread[0]["courses"]) == 2, rh_unread)
check("8 the read's head puts folded_unread in not_read beside shared_code_unread",
      re.search(r'"not_read": \(shared_code_unread\(index, .*\n\s*\+ folded_unread\(index, ',
                open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "kb",
                                  "_course_outcomes_read.py")).read()) is not None)

# 9. S853: an index that keeps a decimal number holds each course under its own code, so the read asks for all four
#    of Victor Valley's AUTO 79 courses; an index filed before it (no mark) is read exactly as it was.
DEC_RECORDS = ["AUTO 79", "AUTO 79.1", "AUTO-79.2", "auto 79.3", "AUTO 55.0", "ENGL 101.0", "FS 98.2", "FS 98.20"]
DEC_INDEX = {"url": "https://example.curriqunet.com/", read.index_mod.DECIMAL_MARK: True, "index": {
    "AUTO 79": [{"course_id": 1, "title": "Basic Engine Performance", "reports": _rep(1)}],
    "AUTO 79.1": [{"course_id": 2, "title": "Advanced Engine Performance", "reports": _rep(2)}],
    "AUTO 79.2": [{"course_id": 3, "title": "Pico Lab Scopes Introduction", "reports": _rep(3)}],
    "AUTO 79.3": [{"course_id": 4, "title": "Pico Lab Scopes Advanced Level", "reports": _rep(4)}],
    "AUTO 55": [{"course_id": 5, "title": "Manual Transmission", "reports": _rep(5)}],
    "FS 98.2": [{"course_id": 6, "title": "Fire Topics 2", "reports": _rep(6)}],
    "FS 98.20": [{"course_id": 7, "title": "Fire Topics 20", "reports": _rep(7)}],
}}
OLD_INDEX = {"url": "https://example.curriqunet.com/", "index": {
    "AUTO 79": [{"course_id": i, "title": "Course %d" % i, "reports": _rep(i)} for i in (1, 2, 3, 4)],
    "AUTO 55": [{"course_id": 5, "title": "Manual Transmission", "reports": _rep(5)}]}}


def _dec_codes(slugs, decimals=True, subjects=()):
    return {s: sorted({read.index_mod.norm_code(c, decimals) for c in DEC_RECORDS}) for s in slugs}


def _dec_suffixes(slugs, decimals=True, subjects=()):
    out = {}
    for c in DEC_RECORDS:
        out.setdefault(read.index_mod.norm_code(c, decimals), set()).add(read.index_mod.code_suffix(c, decimals))
    return out


try:
    read.index_mod.record_codes, read.index_mod.record_code_suffixes = _dec_codes, _dec_suffixes
    dec_wanted = {w["code"]: w["course_id"] for w in read.wanted_courses(DEC_INDEX, ["example"])}
    dec_unread = read.folded_unread(DEC_INDEX, ["example"])
    old_wanted = {w["code"] for w in read.wanted_courses(OLD_INDEX, ["example"])}
    old_unread = {u["code"]: len(u["courses"]) for u in read.folded_unread(OLD_INDEX, ["example"])}
finally:
    read.index_mod.record_codes, read.index_mod.record_code_suffixes = _rc, _rs
check("9 on an index that keeps decimals the read asks for each decimal course under its own code and leaves none unread",
      dec_wanted == {"AUTO 79": 1, "AUTO 79.1": 2, "AUTO 79.2": 3, "AUTO 79.3": 4, "AUTO 55": 5, "FS 98.2": 6,
                     "FS 98.20": 7} and dec_unread == [], (dec_wanted, dec_unread))
check("9 a record's zero decimal (AUTO 55.0) asks for the whole number the index holds; ENGL 101.0, which the index "
      "does not hold, asks for nothing", "AUTO 55" in dec_wanted and not any(c.startswith("ENGL") for c in dec_wanted))
check("9 an index filed without the mark is read as before: AUTO 79 holds four courses, is left unread and is named; "
      "AUTO 55 is asked", old_wanted == {"AUTO 55"} and old_unread == {"AUTO 79": 4}, (old_wanted, old_unread))
vv_index = json.load(open(os.path.join(IDX, "index_49990609488.json")))
vv_unread = read.folded_unread(vv_index, ["victor_valley"])
check("9 Victor Valley's filed index carries no mark and still names AUTO 79 unread, with its courses",
      not read.index_mod.index_decimals(vv_index) and any(u["code"] == "AUTO 79" for u in vv_unread)
      and len(vv_unread) >= 12, [u["code"] for u in vv_unread])
# An index built from the records (a recorded route's builder, run on Victor Valley's records) carries the mark, so
# every decimal course it holds is asked for: none falls out of both the read and not_read (the second reader).
cat_index = read.route_index("victor_valley", {"url": "https://example.edu/outlines/{CODE}/", "folder": "example"})
cat_wanted = {w["code"] for w in read.wanted_courses(cat_index, ["victor_valley"])}
check("9 an index built from the records carries the mark and its read asks for every code it holds, decimals included",
      read.index_mod.index_decimals(cat_index) and cat_wanted == set(cat_index["index"])
      and "AUTO 79.1" in cat_wanted and read.folded_unread(cat_index, ["victor_valley"]) == []
      and open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "kb",
                            "_course_outcomes_read.py")).read().count('index_mod.DECIMAL_MARK: True, "index": index}') == 3,
      (len(cat_wanted), len(cat_index["index"])))

failed = [r for r in results if not r[1]]
for name, ok, why in results:
    print(("ok   " if ok else "FAIL ") + name + ("" if ok else "  %s" % (why,)))
print("\nccsf_outcomes_only_test.py: %d/%d checks passed" % (len(results) - len(failed), len(results)))
raise SystemExit(1 if failed else 0)
