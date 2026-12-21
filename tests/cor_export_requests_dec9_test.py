#!/usr/bin/env python3
"""Sam's Dec 9 course outline export requests (MiraCosta, Ohlone, Canada, Skyline, Hartnell; COBIx on #4469) are filed
as cor job rulings in kb/reference/rulings_waiting.json, each waiting on its college's reply through the college's
outline hunt row. Guards the failure modes: an entry dropped, one with no provenance, or one whose applies_in names a
hunt key that no hunt row carries (it could then never end, or would read as done at once).

Run from repo root: python3 tests/cor_export_requests_dec9_test.py
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "scripts"))
import close_job_rulings  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WANT = ["MiraCosta College", "Ohlone College", "Cañada College", "Skyline College", "Hartnell College",
        "Pasadena City College"]

rulings = json.load(open(os.path.join(ROOT, "kb", "reference", "rulings_waiting.json"), encoding="utf-8"))["rulings"]
hunts = json.load(open(os.path.join(ROOT, "kb", "status", "collect_hunts.json"), encoding="utf-8"))["rows"]
hunt_keys = {r.get("key") for r in hunts} | {r.get("id") for r in hunts}
colleges = {c.get("name") for c in json.load(open(os.path.join(ROOT, "kb", "status", "commons_data.json"), encoding="utf-8"))["colleges"]}

fails = 0


def check(name, ok, detail=""):
    global fails
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else " :: " + str(detail)))
    fails += 0 if ok else 1


by = {e["item_key"]: e for e in rulings if e.get("field") == "job_ruling" and e.get("job") == "cor"}
for c in WANT:
    e = by.get("JOB:cor|" + c)
    check("%s: a cor job ruling is filed" % c, e is not None, sorted(by))
    if not e:
        continue
    check("%s: dated Dec 9, Sam's, with a source link" % c,
          e.get("date") == "2026-12-09" and e.get("who") == "Sam" and str(e.get("source", "")).startswith("https://github.com/"), e)
    refs = close_job_rulings.references(e.get("applies_in"))
    check("%s: waits on its outline hunt row only (no #N that a merge could end)" % c,
          refs == [("hunt", "outline_source|" + c)], refs)
    # The row closes when the college's outlines load, which is the request answered (S859: Hartnell's load failed the
    # old "exists today" check). A key no row could ever carry is one whose college name COBI does not know.
    check("%s: that hunt row is open, or closed for a college COBI knows" % c,
          ("outline_source|" + c) in hunt_keys or c in colleges, sorted(colleges)[:5])

print("cor_export_requests_dec9_test.py: %s" % ("all passed" if not fails else "%d failed" % fails))
sys.exit(1 if fails else 0)
