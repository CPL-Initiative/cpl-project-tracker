#!/usr/bin/env python3
"""citrus_courseleaf_objectives_test.py: Citrus College's CourseLeaf outlines end their objectives at "Major Course
Content" (S778).

The failure it guards: trial 47858970264 filed each page's course content, reading, assignments and footer as
objectives, because the base parser does not stop at "Major Course Content" (ACCT 100: 82 filed, 21 printed). The
fixtures are four pages that trial filed (tests/fixtures/citrus_cor/), and each count below was read off the page by
eye, one objective per list item (kb/course_outcomes/citrus_recall.json). Also guards: the cut is Citrus's alone (a
row from another host keeps a "Major Course Content" line), and it moves no other host's parser fingerprint, so no
other self-recall gate goes stale.
No network. Run from the repo root: python3 tests/citrus_courseleaf_objectives_test.py
"""
import gzip
import importlib.util
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
FIX = os.path.join(ROOT, "tests", "fixtures", "citrus_cor")
fails = []


def check(name, ok, detail=None):
    print(("  ok   " if ok else "  FAIL ") + name + ("" if ok else "  -- %r" % (detail,)))
    if not ok:
        fails.append(name)


spec = importlib.util.spec_from_file_location("cor_read", os.path.join(ROOT, "kb", "_course_outcomes_read.py"))
R = importlib.util.module_from_spec(spec)
spec.loader.exec_module(R)

# Counted by eye off the filed pages: the first and last objective each prints, and how many.
EYE = {
    "ACCT 100": (21, "apply fundamental accounting principles and concepts to activities of a sole proprietorship.",
                 "prepare an income statement and classified balance sheet"),
    "BARB 101": (6, "Describe and perform infection control and disinfection procedures for implements and tools used "
                    "in barbering.", "Demonstrate professional behavior and communication skills."),
    "MUSC 100": (4, "demonstrate proper vocal technique as it applies to popular song",
                 "demonstrate appropriate terminology when communicating with other musicians and industry professionals"),
    "COUN 130": (17, "Distinguish the difference between drug use, misuse and abuse.", None),
}


def parsed(code):
    stem = code.replace(" ", "_")
    report = "https://catalog.citruscollege.edu/course-outlines/%s/" % code.replace(" ", "-")
    page_html = gzip.open(os.path.join(FIX, stem + ".html.gz"), "rt").read()
    text = open(os.path.join(FIX, stem + ".txt")).read()
    row = {"code": code, "report": report, "status": 200}
    row.update(R.parse_page(page_html, text, R.page_system(report), report))
    return row, R.host_objectives_end(row)


for code, (n, first, last) in EYE.items():
    before, row = parsed(code)
    items = row.get("objectives") or []
    check("%s: the base parse runs past Major Course Content (the failure this guards)" % code,
          len(before.get("objectives") or []) > n, len(before.get("objectives") or []))
    check("%s: %d objectives, as the page prints" % (code, n), len(items) == n, len(items))
    check("%s: the first objective is the page's first" % code, items[:1] == [first], items[:1])
    if last:
        check("%s: the last objective is the page's last" % code, items[-1:] == [last], items[-1:])
    check("%s: no Major Course Content line among them" % code,
          not any(x.strip().lower() == "major course content" for x in items))
    check("%s: the fingerprint is the kept items'" % code, row.get("objectives_fingerprint") == R.fingerprint(items))
    check("%s: no SLO, as the page prints none" % code, not row.get("outcomes"), row.get("outcomes"))

# The cut is Citrus's alone.
other = {"report": "https://www.example.edu/x.pdf", "objectives": ["a", "Major Course Content", "b"]}
check("another host's row keeps every line", R.host_objectives_end(other) == other)
head_only = {"report": "https://catalog.citruscollege.edu/course-outlines/X-1/",
             "objectives": ["Major Course Content", "b"], "objectives_fingerprint": "f"}
cut = R.host_objectives_end(head_only)
check("a row whose objectives open at the end heading keeps none",
      cut.get("objectives") == [] and cut.get("objectives_fingerprint") is None, cut)

# No other host's fingerprint moves: every committed recall file still names its host's current parser, and the
# Citrus host's own parser is not the base one.
base = R.parser_fingerprint(None)
check("the Citrus host has its own parser fingerprint", R.parser_fingerprint("catalog.citruscollege.edu") != base)
for host, path in R.recall_files():
    want = (json.load(open(path)) or {}).get("parser_fingerprint")
    if want:
        check("%s keeps the parser its recall file counted" % host, R.parser_fingerprint(host) == want,
              (R.parser_fingerprint(host), want))

# The gate for an objectives-only host (S782). The failure it guards: rows_recall judged every trial by its pages with
# outcomes, so Citrus, whose outlines print no SLOs, was refused "parsed outcomes on 0 of 12 pages" however right its
# objectives parsed. Its host now counts the pages it parsed objectives on; every other host still counts outcomes,
# and the 12-page floor and 90% share stay.
import tempfile
check("Citrus is an objectives-only host with a recall file",
      "catalog.citruscollege.edu" in R.OBJECTIVES_ONLY_HOSTS
      and R.recall_path("catalog.citruscollege.edu", "citrus") == R.CITRUS_RECALL)
rc = R.rows_recall(R.CITRUS_RECALL)
check("Citrus's committed count passes the parsed-pages check and is held by the 12-page floor alone",
      rc.get("right") == rc.get("pages") and "at least 12" in (rc.get("why") or "")
      and "parsed" not in (rc.get("why") or "") if not rc.get("ok") else rc.get("pages", 0) >= 12, rc)

def fake_trial(host, objectives, outcomes):
    d = tempfile.mkdtemp()
    os.makedirs(os.path.join(d, "trial_1"))
    rows = [{"code": "X %d" % i, "status": 200, "report": "https://%s/x/" % host,
             "objectives": ["o"] * objectives, "outcomes": ["s"] * outcomes} for i in range(12)]
    json.dump({"rows": rows, "parser_fingerprint": R.parser_fingerprint(host)},
              open(os.path.join(d, "trial_1", "read.json"), "w"))
    want = {"trial": "1", "parser_fingerprint": R.parser_fingerprint(host),
            "pages": {r["code"]: {"slo": outcomes, "objective": objectives, "from": "eye", "at": "now"} for r in rows}}
    path = os.path.join(d, "count.json")
    json.dump(want, open(path, "w"))
    return R.rows_recall(path, out_dir=d, host=host)

ok_obj = fake_trial("catalog.citruscollege.edu", 3, 0)
check("an objectives-only trial with objectives on 12 of 12 pages, counted right, passes", ok_obj.get("ok"), ok_obj)
no_obj = fake_trial("catalog.citruscollege.edu", 0, 0)
check("an objectives-only trial that parsed no objectives is refused",
      not no_obj.get("ok") and "parsed objectives on 0 of 12" in (no_obj.get("why") or ""), no_obj)
other = fake_trial("www.gavilan.edu", 3, 0)
check("another host's trial with objectives and no outcomes is still refused",
      not other.get("ok") and "parsed outcomes on 0 of 12" in (other.get("why") or ""), other)

print("\ncitrus_courseleaf_objectives_test: %s" % ("all passed" if not fails else "%d FAILED" % len(fails)))
sys.exit(1 if fails else 0)
