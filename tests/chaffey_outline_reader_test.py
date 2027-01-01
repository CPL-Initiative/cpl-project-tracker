#!/usr/bin/env python3
"""chaffey_outline_reader_test.py: Chaffey College's outline reader (S793; Sam, 2026-12-11; #4411).

The failures it guards:
  * the SLOs or objectives of a report 225 page miscounted: each fixture's counts below were read off the page by eye
    (Courses' sample of 2026-12-10 and COBIx's table on #4411), one SLO per printed list item, one objective per
    printed entry (a lettered sub-part sits inside its entry);
  * an "(ACES-ILO: ...)" line counted as a course SLO: it is an institutional outcome, kept as printed in
    institutional_outcomes, never in outcomes, and the row says so with its flag;
  * report 1225 (the PDF fallback) misreading a list pypdf prints out of order (ACCTG 1B, id 8651: objectives 5 to 10
    follow the SLOs in pypdf's text);
  * a Historical catalog entry read, or any entry left out without a word: every entry not read is listed with its
    reason in the read's not_read;
  * a 401, 403 or 429 not stopping the whole read, or the read going on after one;
  * the reader moving another host's parser fingerprint, or the shared parser's records (the five recall files pin
    them; p-shared-parser-record-moves-every-gate-s788n).
The report pages are tests/fixtures/chaffey_cor/ (gzipped HTML, and one PDF); the catalog JSON is made up here in the
markup curriQunet's catalog prints (data-presentation-entity-id and data-presentation-entity-status-base), because no
Chaffey catalog page is filed. No network. Run from the repo root: python3 tests/chaffey_outline_reader_test.py
"""
import gzip
import importlib.util
import json
import os
import shutil
import sys
import tempfile
import types

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
FIX = os.path.join(ROOT, "tests", "fixtures", "chaffey_cor")
fails = []


def check(name, ok, detail=None):
    print(("  ok   " if ok else "  FAIL ") + name + ("" if ok else "  -- %r" % (detail,)))
    if not ok:
        fails.append(name)


def _mod(name, rel):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, rel))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


R = _mod("cor_read", "kb/_course_outcomes_read.py")
L = _mod("cor_load", "kb/_course_outcomes_load.py")

# Counted by eye: (code printed, course SLOs, ACES-ILO lines, objective entries, the first SLO's opening words).
EYE = {
    8650: ("ACCTG 1A", 3, 2, 17, "Accounting cycle: Identify the steps"),
    7916: ("MATH 25", 4, 0, 9, None),
    6740: ("ASTRON 27", 4, 0, 7, "Analysis/Solution Mindset: Demonstrate an understanding of the Scientific Method"),
    7900: ("NURAST 600", 4, 0, 19, None),
    8553: ("ID 15", 3, 1, 8, None),
    8723: ("IET 484ABCD", 3, 0, 3, "Follow directions given by the employer."),
    8735: ("BUS 61", 4, 4, 3, None),
    8758: ("RE 475", 3, 3, 9, None),
}


def page(cid):
    return gzip.open(os.path.join(FIX, "r225_%d.html.gz" % cid), "rt", encoding="utf-8").read()


PDF = open(os.path.join(FIX, "r1225_8651.pdf"), "rb").read()

for cid, (code, slo, aces, obj, first) in EYE.items():
    g = R.chaffey_outline_parse(page(cid))
    check("%d %s: %d SLOs, %d ACES-ILO lines, %d objectives" % (cid, code, slo, aces, obj),
          (g["code_printed"], len(g["outcomes"]), len(g["institutional_outcomes"]), len(g["objectives"]))
          == (code, slo, aces, obj),
          (g["code_printed"], len(g["outcomes"]), len(g["institutional_outcomes"]), len(g["objectives"])))
    check("%d: no ACES-ILO line among the SLOs, each one kept as printed with its outcome named" % cid,
          not any("ACES-ILO" in x for x in g["outcomes"])
          and all(i["text"].rstrip().endswith(")") and "ACES-ILO" in i["text"] and i["ilo"] for i in g["institutional_outcomes"])
          and g["fingerprint"] == R.fingerprint(g["outcomes"])
          and g["objectives_fingerprint"] == R.fingerprint(g["objectives"]), g["institutional_outcomes"][:1])
    if first:
        check("%d: the first SLO as printed" % cid, g["outcomes"][0].startswith(first), g["outcomes"][:1])

g = R.chaffey_outline_parse(page(8650))
check("ACCTG 1A: the two ACES-ILO lines name Critical Thinking, in order",
      [i["ilo"] for i in g["institutional_outcomes"]] == ["Critical Thinking", "Critical Thinking"]
      and g["institutional_outcomes"][0]["text"].startswith("Identifies solutions:"), g["institutional_outcomes"])
check("ACCTG 1A: the last objective as printed",
      g["objectives"][-1] == "Understand the role of ethics in accounting.", g["objectives"][-1:])

from pypdf import PdfReader  # noqa: E402
import io  # noqa: E402

pdf = R.chaffey_pdf_parse([p.extract_text() or "" for p in PdfReader(io.BytesIO(PDF)).pages])
check("report 1225, ACCTG 1B (8651): 4 SLOs, 2 ACES-ILO lines and 10 objectives, the out-of-order ones joined back",
      (pdf["code_printed"], len(pdf["outcomes"]), len(pdf["institutional_outcomes"]), len(pdf["objectives"]))
      == ("ACCTG 1B", 4, 2, 10)
      and pdf["objectives"][4].startswith("Explain & use the folowing concepts")
      and pdf["objectives"][-1] == "Recognize the role of ethics in managerial accounting."
      and pdf["outcomes"][-1].startswith("Managerial Accounting Fundamentals:")
      and pdf["parsed_from"] == "pdf", (len(pdf["outcomes"]), len(pdf["objectives"]), pdf["objectives"][-1:]))

only_aces = R.chaffey_fields(["Does a thing. (ACES-ILO: Empathy)"], ["Objective one."], True, "html")
check("a page whose every SLO line is ACES-ILO files no SLO, says why, and keeps its objectives",
      only_aces["outcomes"] == [] and only_aces["shape"] == "none" and "no_slos_why" in only_aces
      and "why_none" not in only_aces and only_aces["objectives"] == ["Objective one."])

# --- The fingerprint and the shared records ---
base = R.parser_fingerprint("https://rccd.curriqunet.com/")
check("the reader joins Chaffey's fingerprint alone: every other host keeps its own",
      R.parser_fingerprint("https://chaffey.curriqunet.com/") != base
      and all(R.parser_fingerprint(h) == base for h in ("https://butte.curriqunet.com/", "https://reedley.curriqunet.com/",
                                                        "https://sdccd.curriqunet.com/", None)))
check("the shared parser's records are as they were (no Chaffey entry in any shared part)",
      sorted(R._OBJ_RECORD.REPORTS_WITHOUT_OBJECTIVES) == ["ccsf.curricunet.com/28", "frc.curriqunet.com/485"]
      and set(R.SLO_END_BY_HOST) == {"sjcc.curriqunet.com", "victorvalley.curriqunet.com", "fresno.curriqunet.com", "evc.curriqunet.com"}
      and set(R.OBJ_END_BY_HOST) == {"catalog.citruscollege.edu", "evc.curriqunet.com"}
      and not any(n.startswith("chaffey") for n in R.PARSER_PARTS + R.OUTLINE_PARTS + R.SECTION_PARTS)
      and R.CHAFFEY_HOST not in R.OUTLINE_READERS and "chaffey" not in R.STOP.pattern.lower())

# --- The catalog list, the fallback and the stop, on a made-up catalog ---
ENTRY = ('<div class="curriculum-presentation-item-wrapper" data-catalog-status-base="Active" '
         'data-presentation-entity-type-id="1" data-presentation-entity-id="%d" '
         'data-presentation-entity-status-base="%s"><div class="course-title">%s</div><div>4.00 Units</div></div>')


def catalog_page(*entries):
    return json.dumps({"page": {"id": 1}, "body": [{"text": "".join(ENTRY % e for e in entries)}]}).encode()


NAV = json.dumps({"navs": [{"id": 18797, "text": "ACCTG-Accounting"}, {"id": 18800, "text": "MATH-Mathematics"},
                           {"id": 18900, "text": "IET-Industrial Electrical Technology"}]}).encode()
PAGES = {
    18797: catalog_page((8650, "Active", "ACCTG 1A Financial Accounting TOP Code: 050200 - Transfer Status: Transferable to both UC and CSU."),
                        (8651, "Active", "ACCTG 1B - Managerial Accounting"),
                        (2368, "Historical", "ACCTG 1A - Financial Accounting"),
                        (2400, "Active", "ACCTG 1A - Financial Accounting"),
                        (2500, "Active", "Accounting Lab Hours")),
    18800: catalog_page((7916, "Active", "MATH 25 - College Algebra"), (2368, "Historical", "ACCTG 1A - again")),
    18900: catalog_page((8723, "Active", "IET 484ABCD - Industrial and Maintenance Work Experience")),
}


def fake_get(refuse_at=None, robots=404):
    seen = []

    def get(url):
        seen.append(url)
        if url == refuse_at:
            raise R.ChaffeyRefused("%s answered 403" % url)
        if url.endswith("/robots.txt"):
            return robots, b"User-agent: *\nDisallow: /DynamicReports/\n" if robots == 200 else b"", "text/plain"
        if "_getNavigation" in url:
            return 200, NAV, "application/json"
        if "_getPage" in url:
            return 200, PAGES[int(url.rsplit("=", 1)[1])], "application/json"
        cid = int(url.split("AllFieldsReportByEntity/")[1].split("?")[0])
        if url.endswith("reportId=225"):
            if cid == 8651:
                return 500, b"", "text/html"
            return 200, page(cid).encode(), "text/html"
        if url.endswith("reportId=1225") and cid == 8651:
            return 200, PDF, "application/pdf"
        return 404, b"", "text/html"
    get.seen = seen
    return get


tmp = tempfile.mkdtemp()
try:
    os.environ["GITHUB_RUN_ID"] = "4411001"
    args = types.SimpleNamespace(trial=0, part=1, of=1, delay=0)
    get = fake_get()
    R.chaffey_main(args, get=get, record_codes={"ACCTG 1A", "MATH 25"}, out_root=tmp)
    d = json.load(open(os.path.join(tmp, "chaffey", "read_4411001_p1of1.json")))
    rows = {r["code"]: r for r in d["rows"]}
    why = {(e["course_id"], e["why"].split(";")[0]) for e in d["not_read"]}
    check("the full read files every Active entry with a code once, complete, under host chaffey",
          d["complete"] and sorted(rows) == ["ACCTG 1A", "ACCTG 1B", "IET 484ABCD", "MATH 25"]
          and d["slugs"] == "chaffey" and d["index"] == "catalog:chaffey" and d["system"] == "curriqunet"
          and d["collects"] == ["slo", "objective"] and rows["ACCTG 1A"]["course_id"] == 8650, sorted(rows))
    check("the Historical entry, the older second Active ACCTG 1A and the entry with no code are listed, not read",
          why == {(2368, "catalog status Historical"), (2400, "a second Active entry for ACCTG 1A"),
                  (2500, "the catalog entry's text gives no course code")}
          and d["catalog"]["by_status"] == {"Active": 6, "Historical": 1} and d["catalog"]["not_read"] == 3, why)
    check("report 225 rows carry the source flag at 90, the ACES flag where lines were split out",
          rows["ACCTG 1A"]["flags"] == [R.CHAFFEY_FLAG, R.CHAFFEY_ACES_FLAG] and rows["ACCTG 1A"]["confidence"] == 90
          and rows["MATH 25"]["flags"] == [R.CHAFFEY_FLAG] and rows["MATH 25"]["parsed_from"] == "html")
    b = rows["ACCTG 1B"]
    check("report 225 answering 500 falls back to report 1225: the PDF's lists, its flag at 85, both addresses kept",
          b["parsed_from"] == "pdf" and b["report"].endswith("reportId=1225") and b["report_first"].endswith("reportId=225")
          and b["status_first"] == 500 and b["status"] == 200 and len(b["outcomes"]) == 4 and len(b["objectives"]) == 10
          and b["flags"] == [R.CHAFFEY_PDF_FLAG, R.CHAFFEY_ACES_FLAG] and b["confidence"] == 85, b.get("report"))
    check("named_by holds the college where its records name the code, and every row names the college from the read",
          rows["ACCTG 1A"]["named_by"] == ["chaffey"] and rows["IET 484ABCD"]["named_by"] == []
          and all(r["college_from_file"] and r["college"] == "Chaffey College" for r in rows.values()))
    check("only plain GETs to the host and its PDF fallback; the 1225 report asked only where 225 failed",
          all(u.startswith("https://chaffey.curriqunet.com/") for u in get.seen)
          and [u for u in get.seen if "reportId=1225" in u] == [R.CHAFFEY_PDF_REPORT % 8651])
    oc = d["outline_counts"]
    check("the read counts every row: SLO lines, ACES-ILO lines, objectives, the PDF row",
          (oc["rows"], oc["with_slos"], oc["from_pdf"], oc["slo_lines"], oc["aces_ilo_lines"], oc["objectives"])
          == (4, 4, 1, 3 + 4 + 4 + 3, 2 + 2 + 0 + 0, 17 + 10 + 9 + 3), oc)

    # The load (dry: rows_from, no post): SLO and objective rows, the ACES lines in no row.
    loaded, skipped = L.rows_from([os.path.join(tmp, "chaffey", "read_4411001_p1of1.json")], "chaffey")
    kinds = sorted((r["course_code"], r["kind"], len(r["outcomes"])) for r in loaded)
    check("the load files one SLO and one objective row per course, the ACES-ILO lines in neither",
          kinds == [("ACCTG 1A", "objective", 17), ("ACCTG 1A", "slo", 3), ("ACCTG 1B", "objective", 10),
                    ("ACCTG 1B", "slo", 4), ("IET 484ABCD", "objective", 3), ("IET 484ABCD", "slo", 3),
                    ("MATH 25", "objective", 9), ("MATH 25", "slo", 4)]
          and not any("ACES-ILO" in o for r in loaded for o in r["outcomes"]) and not skipped
          and all(r["college"] == "Chaffey College" for r in loaded), (kinds, skipped))
    iet = [r for r in loaded if r["course_code"] == "IET 484ABCD"][0]
    check("a code no loaded record names loads with not_in_program_records beside the source flag",
          L.NOT_IN_RECORDS in iet["flags"] and R.CHAFFEY_FLAG in iet["flags"] and iet["confidence"] == 90, iet["flags"])

    # A 403 anywhere stops the whole read: what was read is filed, incomplete, and nothing more is asked.
    os.environ["GITHUB_RUN_ID"] = "4411002"
    get = fake_get(refuse_at=R.CHAFFEY_REPORT % 8651)
    try:
        R.chaffey_main(args, get=get, record_codes=set(), out_root=tmp)
        stopped = None
    except SystemExit as exc:
        stopped = str(exc)
    d2 = json.load(open(os.path.join(tmp, "chaffey", "read_4411002_p1of1.json")))
    check("a 403 stops the read: one row filed, complete false, no request after it",
          stopped and "403" in stopped and not d2["complete"] and [r["code"] for r in d2["rows"]] == ["ACCTG 1A"]
          and get.seen[-1] == R.CHAFFEY_REPORT % 8651, (stopped, len(d2["rows"])))

    # robots.txt that disallows the outlines: nothing read, each course listed with the reason.
    os.environ["GITHUB_RUN_ID"] = "4411003"
    get = fake_get(robots=200)
    R.chaffey_main(args, get=get, record_codes=set(), out_root=tmp)
    d3 = json.load(open(os.path.join(tmp, "chaffey", "read_4411003_p1of1.json")))
    check("robots.txt rules are honored: a disallowed outline is listed, never asked",
          d3["rows"] == [] and sum(1 for e in d3["not_read"] if e["why"] == "robots.txt disallows the outline") == 4
          and not any("AllFieldsReportByEntity" in u for u in get.seen))

    # A short list (the queue's reread of a few courses): main() sends it down the same road, and asks for no catalog page.
    listed = [{"code": "ACCTG 1A", "title": "Financial Accounting", "course_id": 8650, "report": R.CHAFFEY_REPORT % 8650,
               "named_by": ["chaffey"]},
              {"code": "IET 484ABCD", "title": "Work Experience", "course_id": 8723, "report": R.CHAFFEY_REPORT % 8723, "named_by": [],
               "college_from_file": True, "college": "Chaffey College", "college_slug": "chaffey"}]
    short = os.path.join(tmp, "index_short.json")
    json.dump({"url": "https://chaffey.curriqunet.com/", "host": "chaffey", "index": {}, "courses": listed}, open(short, "w"))
    road, out_was = R.chaffey_get, R.OUT_DIR
    for run, robots, asked, filed in (("4411005", 404, [8650, 8723], ["ACCTG 1A", "IET 484ABCD"]), ("4411006", 200, [], [])):
        os.environ["GITHUB_RUN_ID"], get = run, fake_get(robots=robots)
        R.chaffey_get, R.OUT_DIR = (lambda u, delay=0, get=get: get(u)), tmp
        try:
            R.main(["--index", short, "--slugs", "chaffey", "--delay", "0"])
        finally:
            R.chaffey_get, R.OUT_DIR = road, out_was
        d5 = json.load(open(os.path.join(tmp, "chaffey", "read_%s_p1of1.json" % run)))
        rows5 = {r["code"]: r for r in d5["rows"]}
        check("a short list reads its own outlines alone by plain GETs%s" % (", and none that robots.txt disallows" if robots == 200 else
                                                                             ", the ACES-ILO lines split out"),
              get.seen == ["https://chaffey.curriqunet.com/robots.txt"] + [R.CHAFFEY_REPORT % i for i in asked]
              and sorted(rows5) == filed and d5["complete"] and d5["index"].endswith("index_short.json") and d5["wanted"] == len(filed)
              and all(rows5[c]["outcomes"] == rows[c]["outcomes"] and rows5[c]["institutional_outcomes"]
                      == rows[c]["institutional_outcomes"] and rows5[c]["flags"] == rows[c]["flags"] for c in filed)
              and [e["why"] for e in d5["not_read"]] == ["robots.txt disallows the outline"] * (2 - len(filed)),
              (get.seen, sorted(rows5), d5["not_read"]))

    # chaffey_get: a 403 from the host raises the stop.
    import urllib.error
    import urllib.request
    real = urllib.request.urlopen

    def deny(req, timeout=None):
        check("the GET carries the identifying user agent", "CPLInitiativeCatalogCensus" in req.get_header("User-agent"))
        raise urllib.error.HTTPError(req.full_url, 403, "Forbidden", {}, None)
    urllib.request.urlopen = deny
    try:
        R.chaffey_get(R.CHAFFEY_REPORT % 1, 0)
        raised = False
    except R.ChaffeyRefused:
        raised = True
    finally:
        urllib.request.urlopen = real
    check("chaffey_get raises the stop on a 403", raised)

    # main() takes the Chaffey road from --catalog chaffey; a trial files its pages, and a reparse reads them again.
    os.environ["GITHUB_RUN_ID"] = "4411004"
    saved_get, saved_out = R.chaffey_get, R.OUT_DIR
    R.chaffey_get, R.OUT_DIR = (lambda u, delay=0: fake_get()(u)), tmp
    try:
        R.main(["--catalog", "chaffey", "--trial", "4", "--delay", "0"])
    finally:
        R.chaffey_get, R.OUT_DIR = saved_get, saved_out
    trial = os.path.join(tmp, "trial_4411004")
    t = json.load(open(os.path.join(trial, "read.json")))
    before = t["outline_counts"]
    files = sorted(os.listdir(trial))
    check("main() reads Chaffey from the catalog road: a trial files each page's HTML and text, the PDF it fell back to",
          len(t["rows"]) == 4 and "ACCTG_1A.html.gz" in files and "ACCTG_1A.txt" in files and "ACCTG_1B.pdf" in files,
          files)
    check("each read row's title is the one its outline prints, never the catalog list's TOP-code and transfer tail",
          all(r.get("title") and r["title"] == r.get("title_printed") and "TOP Code" not in r["title"]
              and "Transfer Status" not in r["title"] for r in t["rows"] if r.get("title_printed")),
          [(r.get("code"), r.get("title")) for r in t["rows"]])
    R.reparse(trial)
    again = json.load(open(os.path.join(trial, "read.json")))
    check("a reparse keeps the printed title",
          all(r["title"] == r["title_printed"] for r in again["rows"] if r.get("title_printed")),
          [(r.get("code"), r.get("title")) for r in again["rows"]])
    check("a reparse of the trial gives the same counts, stamped with Chaffey's fingerprint",
          again["outline_counts"] == before
          and again["parser_fingerprint"] == R.parser_fingerprint("https://chaffey.curriqunet.com/"),
          (before, again["outline_counts"]))
finally:
    shutil.rmtree(tmp, ignore_errors=True)

print("\nchaffey_outline_reader_test: %s" % ("all passed" if not fails else "%d FAILED" % len(fails)))
sys.exit(1 if fails else 0)
