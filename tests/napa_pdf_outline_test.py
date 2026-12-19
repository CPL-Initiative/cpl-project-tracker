#!/usr/bin/env python3
"""napa_pdf_outline_test.py: Napa Valley College's committee outline PDFs (S841).

Guards: (1) www.napavalley.edu is read as a PDF host, the failure of trial 50454430312, which took the PDFs as HTML and
parsed nothing; (2) the SLOs and the objectives each come from their own heading, every wrapped line joined to its
item; (3) a page header carrying the course's own code ("EDUC-100: Teaching as a Profession 3") inside a list is left
out, not joined to an item; (4) a heading with a trailing space (HCTM 100) still opens its list; (5) the row takes the
Napa flag and confidence. Fixtures are the page text trial 50455553413 filed. No network.
Run from the repo root: python3 tests/napa_pdf_outline_test.py
"""
import importlib.util
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
FIX = os.path.join(ROOT, "tests", "fixtures", "napa_valley_cor")
fails = []


def check(name, ok, detail=None):
    print(("  ok   " if ok else "  FAIL ") + name + ("" if ok else "  -- %r" % (detail,)))
    if not ok:
        fails.append(name)


spec = importlib.util.spec_from_file_location("cor", os.path.join(ROOT, "kb", "_course_outcomes_read.py"))
cor = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cor)


def text(name):
    return open(os.path.join(FIX, name)).read()


URL = ("https://www.napavalley.edu/programs-and-academics/academic-affairs/academic-senate/committees/"
       "course-outlines-of-record/courses/acct/ACCT-120_%20Introduction%20to%20Accounting.pdf")
check("the Napa host is a PDF host", "www.napavalley.edu" in cor.PDF_HOSTS)
check("the Napa host has its own outline reader", (cor.outline_reader(URL) or {}).get("parse") == "napa_pdf_parse")

acct = cor.napa_pdf_parse([text("ACCT_120.txt")])
check("ACCT 120: 2 SLOs and 10 objectives", (len(acct["outcomes"]), len(acct["objectives"])) == (2, 10),
      (len(acct["outcomes"]), len(acct["objectives"])))
check("ACCT 120: a wrapped SLO line joins its item",
      acct["outcomes"][0].endswith("generally accepted accounting principles."), acct["outcomes"][0])
check("ACCT 120: the lead is kept apart", acct["lead"].startswith("Upon satisfactory completion"), acct["lead"])
check("ACCT 120: the code printed", acct["code_printed"] == "ACCT 120", acct["code_printed"])

educ = cor.napa_pdf_parse([text("EDUC_100.txt")])
check("EDUC 100: 2 SLOs and 12 objectives", (len(educ["outcomes"]), len(educ["objectives"])) == (2, 12),
      (len(educ["outcomes"]), len(educ["objectives"])))
check("EDUC 100: the page header inside the objectives joins no item",
      not any("Teaching as a Profession" in x for x in educ["objectives"]), educ["objectives"][6])

hctm = cor.napa_pdf_parse([text("HCTM_100.txt")])
check("HCTM 100: headings with a trailing space open their lists",
      (len(hctm["outcomes"]), len(hctm["objectives"])) == (3, 6), (len(hctm["outcomes"]), len(hctm["objectives"])))

row = cor.outline_reader_parse({"report": URL, "status": 200, "code": "ACCT 120"}, text("ACCT_120.txt"))
check("the row takes the Napa flag and confidence",
      row.get("flags") == ["source_napa_valley_outline_pdf"] and row.get("confidence") == 85, row.get("flags"))

print("%d failure(s)" % len(fails))
sys.exit(1 if fails else 0)
