#!/usr/bin/env python3
"""Build the frozen ruled plan for the Exhibits delta, note 1 of 3 (the title changes Sam settled on 2026-12-05):
kb/cred_rename_plans/2026-12-05_exhibit_common_titles_delta.json, from the Dec 4 and Dec 5 title files.

The Dec 4 plan (exhibit-common-titles-2026-12-04, kb/_build_exhibit_common_titles_plan.py) is applied and stays as it
is; this is a second plan, not an edit of it. Sam marked 317 items OK in his round 5 workbook on 2026-12-05, and ten
of them change a title. Compared with kb/reference/exhibits_production_2026-12-04/title_changes.csv, the Dec 5 file
(kb/reference/exhibits_production_2026-12-05/title_changes.csv) adds rows and rewords rows; it drops none.

One entry per live title that has to change, keyed by the title that is live now:
  - a new row (its title_today is not in the Dec 4 file): old = title_today, new = final_title;
  - a reworded row (same title_today, another final_title): old = the Dec 4 final_title, because the Dec 4 apply
    moved the title_today onto it, and the title_today is no longer a title. Six Dec 4 rows folded into
    "Investigative report writing for public safety personnel", so their six reworded rows are one rename of it.
Duplicates collapse to one entry (they must agree on new). The kind rule is the Dec 4 builder's: "merge" when the new
title is already a key of kb/credentials.json or two entries share it, else "rename". kb/ruled_renames.py lays the plan
over the overlay; cred-rename-apply.yml runs it with only_plan=exhibit-common-titles-2026-12-05.

The plan is frozen once committed (credentials.json moves after the apply, so a rerun later would read other kinds):
tests/exhibit_common_titles_delta_plan_test.py checks the committed plan against the two CSVs, not against a rerun.

Usage, from the repo root:  python3 kb/_build_exhibit_common_titles_delta_plan.py
"""
import collections
import csv
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
CSV_DEC4 = os.path.join(HERE, "reference", "exhibits_production_2026-12-04", "title_changes.csv")
CSV_DEC5 = os.path.join(HERE, "reference", "exhibits_production_2026-12-05", "title_changes.csv")
OUT = os.path.join(HERE, "cred_rename_plans", "2026-12-05_exhibit_common_titles_delta.json")
CREDS = os.path.join(HERE, "credentials.json")
PLAN_ID = "exhibit-common-titles-2026-12-05"
DECIDED_AT = "2026-12-05T16:24:00Z"
RULING = ("Sam Lee marked OK on 317 items on 2026-12-05 in his round 5 workbook (saved 8:24 AM PT, after asking the "
          "Exhibits bot at 8:23 AM PT to read his OK column). Ten of them change a title: eight capitalization fixes, "
          "one brand spelling (SolidWorks) and one edited near-duplicate title (Programming Concepts and Methodology "
          "(C++)). Source files: Exhibits production-2026-12-05.")


def read_rows(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def delta(rows4, rows5):
    """The Dec 5 rows that change a live title, in Dec 5 file order: [(old, new, how, row)]. how is "new row" or
    "reworded"."""
    m4 = {r["title_today"]: r["final_title"] for r in rows4}
    out = []
    for r in rows5:
        t, f = r["title_today"], r["final_title"]
        if t in m4:
            if m4[t] != f:
                out.append((m4[t], f, "reworded", r))
        elif t != f:
            out.append((t, f, "new row", r))
    return out


def build(rows4, rows5, credentials):
    groups = collections.OrderedDict()
    for old, new, how, r in delta(rows4, rows5):
        g = groups.setdefault(old, {"new": new, "how": how, "groups": [], "kind": r["change_kind"]})
        if g["new"] != new:
            raise SystemExit("%r: the Dec 5 file gives two new titles, %r and %r" % (old, g["new"], new))
        g["groups"].append(r["group_id"])
    olds = set(groups)
    chained = sorted(old for old, g in groups.items() if g["new"] in olds)
    if chained:
        raise SystemExit("a new title is another entry's old title (a chain): %s" % chained)
    shared = collections.Counter(g["new"] for g in groups.values())
    out = []
    for old, g in groups.items():
        new = g["new"]
        kind = "merge" if new in credentials or shared[new] > 1 else "rename"
        out.append({"old": old, "new": new, "kind": kind,
                    "why": "%s, %s %s (Exhibits production filing, 2026-12-05)"
                           % (g["kind"], g["how"], ", ".join(g["groups"]))})
    return out


def main():
    with open(CREDS, encoding="utf-8") as f:
        credentials = json.load(f)
    entries = build(read_rows(CSV_DEC4), read_rows(CSV_DEC5), credentials)
    doc = {"_about": "A frozen plan of the common exhibit title changes Sam settled on 2026-12-05 (Exhibits delta, note "
                     "1 of 3), read by kb/ruled_renames.py in the rename dry run and the apply (cred-rename-apply.yml, "
                     "only_plan=%s). Built by kb/_build_exhibit_common_titles_delta_plan.py from kb/reference/"
                     "exhibits_production_2026-12-04/title_changes.csv and kb/reference/exhibits_production_2026-12-05/"
                     "title_changes.csv; append-only. Nothing here writes kb_curation." % PLAN_ID,
           "plan_id": PLAN_ID,
           "ruling": RULING,
           "decided_by": "Sam Lee (marked OK in his round 5 workbook)",
           "decided_at": DECIDED_AT,
           "entries": entries}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(doc, f, indent=1, ensure_ascii=False)
        f.write("\n")
    c = collections.Counter(e["kind"] for e in entries)
    print("%s: %d entries (%s)" % (os.path.relpath(OUT), len(entries), ", ".join("%s %d" % kv for kv in sorted(c.items()))))


if __name__ == "__main__":
    main()
