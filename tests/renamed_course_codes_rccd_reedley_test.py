#!/usr/bin/env python3
"""Shape guard for kb/reference/renamed_course_codes_rccd_reedley.json.

The file is a sourced crosswalk, not a load. Every row is one Active-program
course that held no SLO under the code the state program list still prints.
A matched row names the new code and an official URL. An unmatched row gives
a reason. Nothing here writes a table.
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, "kb", "reference", "renamed_course_codes_rccd_reedley.json")

COLLEGES = {
    "Riverside City College",
    "Moreno Valley College",
    "Norco College",
    "Reedley College",
}

checks = []


def check(name, cond, why=""):
    checks.append((name, bool(cond), why))


def main():
    with open(PATH, encoding="utf-8") as f:
        doc = json.load(f)

    check("doc is an object with _what, counts and rows",
          isinstance(doc, dict) and doc.get("_what") and isinstance(doc.get("rows"), list)
          and isinstance(doc.get("counts"), dict),
          "missing _what, counts or rows")

    rows = doc.get("rows") or []
    counts = doc.get("counts") or {}
    check("163 rows: 137 RCCD and 26 Reedley",
          len(rows) == 163 and counts.get("rows") == 163
          and counts.get("rccd_rows") == 137 and counts.get("reedley_rows") == 26,
          "row count drifted from the live gap")

    seen = set()
    matched = unmatched = 0
    by = {c: 0 for c in COLLEGES}
    for i, row in enumerate(rows):
        key = (row.get("college"), row.get("old_code"))
        check("row %d has college, old code and old title" % i,
              row.get("college") in COLLEGES and row.get("old_code") and row.get("old_title"),
              str(key))
        check("row %d is unique by college and old code" % i, key not in seen, str(key))
        seen.add(key)
        by[row.get("college")] = by.get(row.get("college"), 0) + 1

        status = row.get("status")
        url = (row.get("source_url") or "").strip()
        reason = (row.get("unmatched_reason") or "").strip()
        if status == "matched":
            matched += 1
            check("matched row %d has new code, new title and source URL" % i,
                  row.get("new_code") and row.get("new_title") and url.startswith("https://")
                  and not reason,
                  str(key))
        elif status == "unmatched":
            unmatched += 1
            check("unmatched row %d has a reason and no new code" % i,
                  bool(reason) and not row.get("new_code"),
                  str(key))
        else:
            check("row %d status is matched or unmatched" % i, False, str(key))

        check("row %d has a source URL or an unmatched reason" % i,
              bool(url) or bool(reason),
              str(key))

    check("every college in scope is present",
          by["Riverside City College"] == 77 and by["Moreno Valley College"] == 36
          and by["Norco College"] == 24 and by["Reedley College"] == 26,
          str(by))
    check("matched and unmatched counts agree with the rows",
          counts.get("matched") == matched and counts.get("unmatched") == unmatched
          and matched + unmatched == 163,
          "matched %d unmatched %d" % (matched, unmatched))

    # A later reader must not treat this file as a load receipt.
    blob = json.dumps(doc)
    check("file does not claim a load or an apply",
          "inserted" not in blob.lower() and ".apply" not in blob,
          "load language in a file that must stay unloaded")

    failed = [c for c in checks if not c[1]]
    for name, ok, why in checks:
        if not ok:
            print("FAIL", name, why)
    print("%d checks, %d failed" % (len(checks), len(failed)))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
