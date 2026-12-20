#!/usr/bin/env python3
"""sjcc_outline_slo_end_test.py: San Jose City College's Course Outline of Record ends its SLOs at "Course Lecture
Content:" (S788n).

The failure it guards: trial 48524033829 filed each page's lecture content, lab content and everything after as
outcomes, because the base parser's stop list does not name "Course Lecture Content" (IRON 100: 41 filed, 5 printed;
PHOTO 009: 171 filed, 4 printed). The pages are the five that trial filed (kb/course_outcomes/trial_48524033829/), and
each count below was read off the page by eye, one outcome per printed line. Also guards: the cut is San Jose City's
alone (a row from another host keeps a "Course Lecture Content:" line), and it moves no other host's parser
fingerprint, so no other self-recall gate goes stale.
No network. Run from the repo root: python3 tests/sjcc_outline_slo_end_test.py
"""
import gzip
import importlib.util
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
check("report 352 is recorded as printing no objectives, in the host's own record: the shared record, which every "
      "host's fingerprint holds, is as it was",
      not R.prints_objectives(REPORT) and R.prints_objectives(REPORT.replace("sjcc.", "butte."))
      and "sjcc.curriqunet.com/352" in R._OBJ_RECORD.REPORTS_WITHOUT_OBJECTIVES_BY_HOST
      and sorted(R._OBJ_RECORD.REPORTS_WITHOUT_OBJECTIVES) == ["ccsf.curricunet.com/28", "frc.curriqunet.com/485"])
check("no trial page's text holds the word objective, so the record matches the pages",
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
