#!/usr/bin/env python3
"""Build the frozen ruled plan for the Exhibits production filing, note 1 of 3 (common exhibit titles):
kb/cred_rename_plans/2026-12-04_exhibit_common_titles.json, from kb/reference/exhibits_production_2026-12-04/title_changes.csv.

Sam approved the Exhibits production filing on 2026-12-04 at 5:03 PM PT in the Exhibits chat ("give this to cobix to
put in production... let's get these curation booked"); COBIx relayed the file and the method in S776. One entry per
CSV row, keyed by title_today (group_id is a workbook label only): old = title_today, new = final_title. The kind is
"merge" when final_title is already a key of kb/credentials.json or when two or more rows share the final_title, else
"rename" (COBIx's method). kb/ruled_renames.py lays the plan over the overlay in kb/_cred_rename_dryrun.py and
kb/_cred_rename_apply.py; cred-rename-apply.yml runs it with only_plan=exhibit-common-titles-2026-12-04.

The plan is frozen once committed (credentials.json moves after the apply, so a rerun later would read other kinds):
tests/exhibit_common_titles_plan_test.py checks the committed plan against the CSV, not against a rerun.

Usage, from the repo root:  python3 kb/_build_exhibit_common_titles_plan.py
"""
import collections
import csv
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
CSV = os.path.join(HERE, "reference", "exhibits_production_2026-12-04", "title_changes.csv")
OUT = os.path.join(HERE, "cred_rename_plans", "2026-12-04_exhibit_common_titles.json")
CREDS = os.path.join(HERE, "credentials.json")
PLAN_ID = "exhibit-common-titles-2026-12-04"
RULING = ("Sam Lee approved the Exhibits production filing on 2026-12-04 at 5:03 PM PT in the Exhibits chat: \"give "
          "this to cobix to put in production... let's get these curation booked\". Note 1 of 3, the common exhibit "
          "title changes (20261204-exhibits-title-changes.csv, 557 rows); not perfect or complete, and the flagged "
          "items stay out. Sam, 2026-12-04 5:17 PM PT: exhibits added since the file take the final title too.")


def read_rows(path=CSV):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def build(rows, credentials):
    shared = collections.Counter(r["final_title"] for r in rows)
    out = []
    for r in rows:
        new = r["final_title"]
        kind = "merge" if new in credentials or shared[new] > 1 else "rename"
        out.append({"old": r["title_today"], "new": new, "kind": kind,
                    "why": "%s (Exhibits production filing, 2026-12-04)" % r["change_kind"]})
    return out


def main():
    with open(CREDS, encoding="utf-8") as f:
        credentials = json.load(f)
    entries = build(read_rows(), credentials)
    doc = {"_about": "A frozen plan of the common exhibit title changes Sam approved for production (note 1 of 3), "
                     "read by kb/ruled_renames.py in the rename dry run and the apply (cred-rename-apply.yml, "
                     "only_plan=%s). Built by kb/_build_exhibit_common_titles_plan.py from kb/reference/"
                     "exhibits_production_2026-12-04/title_changes.csv; append-only. Nothing here writes kb_curation."
                     % PLAN_ID,
           "plan_id": PLAN_ID,
           "ruling": RULING,
           "decided_by": "Sam Lee (approved in the Exhibits chat)",
           "decided_at": "2026-12-05T01:03:00Z",
           "entries": entries}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(doc, f, indent=1, ensure_ascii=False)
        f.write("\n")
    c = collections.Counter(e["kind"] for e in entries)
    print("%s: %d entries (%s)" % (os.path.relpath(OUT), len(entries), ", ".join("%s %d" % kv for kv in sorted(c.items()))))


if __name__ == "__main__":
    main()
