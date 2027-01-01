#!/usr/bin/env python3
"""Sam's Dec 9 course outline export requests (MiraCosta, Ohlone, Canada, Skyline, Hartnell; COBIx on #4469) are filed
as cor job rulings in kb/reference/rulings_waiting.json, each waiting on its college. Guards the failure modes: an entry
dropped, one with no provenance, one whose applies_in names a college COBI does not know (it could never end), or one
ended while its college has no outlines loaded (Pasadena City on Dec 19, 2026: its hunt row changed its kind for one
build, and the entry read as done; Cañada on Jan 1, 2027: an SLO report had loaded).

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
    check("%s: waits on its college only (no #N that a merge could end), one COBI knows" % c,
          refs == [("college", c)] and c in colleges, refs)
    check("%s: an export request, ended only once the college's outlines are loaded" % c,
          e.get("request") == "export" and (not e.get("done_at") or close_job_rulings.outlines_loaded(ROOT, c)),
          {k: e.get(k) for k in ("request", "done_at", "done_in")})

print("cor_export_requests_dec9_test.py: %s" % ("all passed" if not fails else "%d failed" % fails))
sys.exit(1 if fails else 0)
