#!/usr/bin/env python3
"""sjcc_outline_slo_end_test.py: San Jose City College's Course Outline of Record ends its SLOs at "Course Lecture
Content:" (S788n).

The failure it guards: trial 48524033829 filed each page's lecture content, lab content and everything after as
outcomes, because the base parser's stop list does not name "Course Lecture Content" (IRON 100: 41 filed, 5 printed;
PHOTO 009: 171 filed, 4 printed). The pages are the five that trial filed (kb/course_outcomes/trial_48524033829/), and
each count below was read off the page by eye, one outcome per printed line. Also guards: the cut is San Jose City's
alone (a row from another host keeps a "Course Lecture Content:" line), and it moves no other host's parser
fingerprint, so no other self-recall gate goes stale. Its objectives end at the same heading (S881).
No network. Run from the repo root: python3 tests/sjcc_outline_slo_end_test.py
"""
import gzip
import importlib.util
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
TRIAL = os.path.join(ROOT, "kb", "course_outcomes", "trial_48524033829")
fails = []


def check(name, ok, detail=None):
    print(("  ok   " if ok else "  FAIL ") + name + ("" if ok else "  -- %r" % (detail,)))
    if not ok:
        fails.append(name)


spec = importlib.util.spec_from_file_location("cor_read", os.path.join(ROOT, "kb", "_course_outcomes_read.py"))
R = importlib.util.module_from_spec(spec)
spec.loader.exec_module(R)

# Counted by eye off the filed pages: how many outcomes each prints, and the last one's opening words.
EYE = {
    "ACCTG 020": (4, "Identify the ethical implications inherent in financial reporting"),
    "CIS 014A": (5, "Evaluate one or more selected network security methods."),
    "ESL 500": (3, "Recognize and utilize medical terms accurately"),
    "IRON 100": (5, "Describe sexual harassment avoidance responsibilities."),
    "PHOTO 009": (4, "Examine how photographers leverage their skills"),
}
REPORT = "https://sjcc.curriqunet.com/DynamicReports/AllFieldsReportByEntity/4081?entityType=Course&reportId=352"


def parsed(code, report=REPORT):
    stem = code.replace(" ", "_")
    page_html = gzip.open(os.path.join(TRIAL, stem + ".html.gz"), "rt").read()
    text = open(os.path.join(TRIAL, stem + ".txt"), encoding="utf-8").read()
    row = {"code": code, "report": report, "status": 200}
    row.update(R.parse_page(page_html, text, R.page_system(report), report))
    return row, R.host_outcomes_end(row)


for code, (n, last) in EYE.items():
    base, cut = parsed(code)
    check("%s: the base parse runs past the SLOs (the fault the cut is for)" % code,
          len(base["outcomes"]) > n and any(R.SLO_END_BY_HOST["sjcc.curriqunet.com"].match(x) for x in base["outcomes"]),
          len(base["outcomes"]))
    check("%s: %d outcomes after the cut, the last as printed" % (code, n),
          len(cut["outcomes"]) == n and cut["outcomes"][-1].startswith(last) and cut["shape"] == "list"
          and cut["fingerprint"] == R.fingerprint(cut["outcomes"]), (len(cut["outcomes"]), cut["outcomes"][-1:]))

other, _ = parsed("IRON 100", "https://butte.curriqunet.com/DynamicReports/AllFieldsReportByEntity/1?entityType=Course&reportId=213")
check("another host's row keeps every line", R.host_outcomes_end(other) == other and len(other["outcomes"]) > 5)
empty = {"report": REPORT, "outcomes": ["Course Lecture Content:", "Safety"], "shape": "list", "fingerprint": "x"}
got = R.host_outcomes_end(empty)
check("a page whose SLO section is empty files no outcome, shape none",
      got["outcomes"] == [] and got["shape"] == "none" and got["fingerprint"] is None, got)
base_fp = R.parser_fingerprint("https://rccd.curriqunet.com/")
check("the cut joins San Jose City's fingerprint alone: every other host keeps the base",
      R.parser_fingerprint("https://sjcc.curriqunet.com/") != base_fp
      and all(R.parser_fingerprint(h) == base_fp for h in ("https://butte.curriqunet.com/", "https://reedley.curriqunet.com/",
                                                           "https://sdccd.curriqunet.com/", None)))
# Its objectives (S881). 75 of the 603 outlines of read 48526216401 print them, between the SLOs and the content, and the
# read filed the content after them. Each count was read off the filed list: the objectives, then the content's heading.
FILED = os.path.join(ROOT, "kb", "course_outcomes", "sjcc", "read_48526216401_p1of1.json")
filed = {r["code"]: r for r in json.load(open(FILED, encoding="utf-8"))["rows"] if r.get("objectives")}
end = R._OBJ_RECORD.OBJECTIVES_END_HEADING["sjcc.curriqunet.com/352"]
settled = {code: R.settle_lists(r) for code, r in filed.items()}
check("report 352 prints objectives: 77 outlines hold a list, 75 under its own heading; the shared record, which every "
      "host's fingerprint holds, is as it was",
      R.prints_objectives(REPORT) and not R._OBJ_RECORD.prints_on_each(REPORT) and len(filed) == 77
      and sorted(R._OBJ_RECORD.REPORTS_WITHOUT_OBJECTIVES) == ["ccsf.curricunet.com/28", "frc.curriqunet.com/485"]
      and sum(r["objectives_heading"] == R._OBJ_RECORD.OWN_OBJECTIVES_HEADING["sjcc.curriqunet.com/352"] for r in filed.values()) == 75)
kept = {code: r["objectives"] for code, r in settled.items() if r["objectives"]}
check("74 lists end where Course Lecture Content begins, and none keeps a line of it",
      len(kept) == 74 and all(filed[c]["objectives"].index(end) >= len(x) and end not in x for c, x in kept.items()), len(kept))
business = kept.get("BUS 068") or []
check("BUS 068 keeps its 10 objectives as printed, and its record keeps the 29 lines that left",
      len(business) == 10 and business[0] == "Describe the characteristics of entrepreneurship."
      and business[-1] == "Present a business plan to an audience."
      and settled["BUS 068"]["objectives_fingerprint"] == R.fingerprint(business)
      and settled["BUS 068"]["page_words"]["objective"]["section"] == filed["BUS 068"]["objectives"][10:]
      and len(filed["BUS 068"]["objectives"]) == 39, business)
check("three lists leave whole: two topics of the content, and one word of ARTH C1200's",
      {c: list(r["page_words"]["objective"]) for c, r in settled.items() if not r["objectives"]}
      == {"AIRC 141": ["content_topic"], "MACH 153A": ["content_topic"], "ARTH C1200": ["cut_short"]})
check("a list ended once stays as it is, and another report's list keeps such a line",
      all(R.settle_lists(r) == r for r in settled.values())
      and end in R.settle_lists({**filed["BUS 068"], "report": REPORT.replace("352", "353")})["objectives"])
check("no trial page's text holds the word objective: most of its outlines print none",
      not [c for c in EYE if "objective" in open(os.path.join(TRIAL, c.replace(" ", "_") + ".txt"),
                                                 encoding="utf-8").read().lower()])
src = open(os.path.join(ROOT, "kb", "_course_outcomes_read.py"), encoding="utf-8").read()
check("the full read and the reparse both apply the cut, outside the base parser's parts",
      src.count("host_outcomes_end(host_objectives_end(") == 2 and "host_outcomes_end" not in R.PARSER_PARTS)

# Chaffey College's outline reader, the next curriQunet host with its own parts (S793), runs here: no workflow step names
# it, so a red one fails this file (tests/every_test_runs_test.py, "run by").
import subprocess  # noqa: E402
chaffey = subprocess.run([sys.executable, os.path.join(ROOT, "tests", "chaffey_outline_reader_test.py")])
check("tests/chaffey_outline_reader_test.py passes", chaffey.returncode == 0, chaffey.returncode)
# Victor Valley's numbered outline (#5049) runs here the same way: it merged with no step naming it and turned main red.
vvc = subprocess.run([sys.executable, os.path.join(ROOT, "tests", "victor_valley_numbered_outline_test.py")])
check("tests/victor_valley_numbered_outline_test.py passes", vvc.returncode == 0, vvc.returncode)
# The wrapped-line join on San Jose City's and Santa Barbara City's outcomes (S847n) runs here for the same reason.
wrapped = subprocess.run([sys.executable, os.path.join(ROOT, "tests", "curriqunet_wrapped_outcome_lines_test.py")])
check("tests/curriqunet_wrapped_outcome_lines_test.py passes", wrapped.returncode == 0, wrapped.returncode)

print("\nsjcc_outline_slo_end_test: %s" % ("all passed" if not fails else "%d FAILED" % len(fails)))
sys.exit(1 if fails else 0)
