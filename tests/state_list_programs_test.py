#!/usr/bin/env python3
"""Programs with no catalog record on CPL Pathways (kb/_build_state_list_programs.py).

The failure this guards: a program its college's catalog no longer prints shown as a pathway, or one of these taken for a
catalog record. Run: python3 tests/state_list_programs_test.py"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _build_state_list_programs as S  # noqa: E402

done = failed = 0


def check(ok, what):
    global done, failed
    done += 1
    if not ok:
        failed += 1
        print("FAIL", what)


def program(college, number, title, courses=2):
    return {"college": college, "control_number": number, "title": title, "award": "Certificate", "measure": "units",
            "record": {"program": {"measure": "units"}, "blocks": []},
            "display": {"v": 1, "counts": {"courses": courses, "here": 1, "adopt": 0, "consider": 0}, "courses": {}, "build": "x", "built": "y"}}


all_of = [program("Clovis", "1", "Cyber Security"), program("Clovis", "2", "Gone from the catalog"), program("Clovis", "3", "No course", 0),
          program("Clovis", "4", "IGETC"), program("Clovis", "5", "CSU GE Breadth"), program("Ca\u00f1ada", "6", "Cal-GETC (replaces IGETC)")]
keep, why = S.chosen(all_of, {("Clovis", "2")})
check([p["control_number"] for p in keep] == ["1", "6"], "the list keeps a current program and Cal-GETC, got %s" % [p["control_number"] for p in keep])
check(why == {"not in the current catalog": 1, "no course on the state's list": 1, "replaced by Cal-GETC": 2}, "each one left off is counted with its reason: %s" % why)
out = S.files({"programs": keep})
check(sorted(out) == ["canada.json", "clovis.json", "index.json"], "one file a college beside the list: %s" % sorted(out))
check(out["index.json"]["programs"][0] == ["Clovis", "1", "Cyber Security", "Certificate", 2, 1, 0, 0], "the list's row")
row = out["clovis.json"]["programs"][0]
check(row["record"]["blocks"] == [] and row["catalog_year"] is None and row["source_url"] is None, "a program claims no catalog page")
check("build" not in row["display"] and "built" not in row["display"], "no build stamp, so a file changes only when its facts do")
print("%d/%d checks passed" % (done - failed, done))
sys.exit(1 if failed else 0)
