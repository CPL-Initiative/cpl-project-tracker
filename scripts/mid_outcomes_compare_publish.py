#!/usr/bin/env python3
"""Keep one outcomes comparison in the tree (PR 14 of COBIx's plan, S763).

mid-outcomes-compare.yml now runs nightly and after each successful outcomes load, and each run writes about 1.5 MB
(kb/status/mid_outcomes_compare_<date>.json.gz plus its .md; 1.48 MB on 2026-12-02). The bound: the tree holds one
report; history grows by one report per run that changed something, so at most one per successful load plus the
nightly run (runs on main are serialized by one concurrency group, and a run that changed nothing commits nothing). kb/_mid_readiness.py reads only the newest, so after a
run this script:
  - drops the new report when its M-ID records and inventory equal the previous report's (nothing to commit), and
  - otherwise removes every older dated report, so the tree holds the newest alone (git history keeps the rest).
A report in PINNED is read by name elsewhere and stays.

Usage: python3 scripts/mid_outcomes_compare_publish.py [--root DIR]
Prints what it kept and removed; it runs no git command (the workflow stages with
`git add -A -- 'kb/status/mid_outcomes_compare_*'`, so the removals are staged too).
"""
import argparse
import gzip
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
# Dated reports another script reads by name; never removed, never counted as the previous report.
PINNED = {"2026-11-12": "kb/_reclustering_s648_dryrun.py reads mid_outcomes_compare_2026-11-12.json as REPORT_JSON"}
PAT = re.compile(r"^mid_outcomes_compare_(\d{4}-\d{2}-\d{2})\.(md|json|json\.gz)$")


def reports(status_dir):
    """{date: [file names]} for every dated report."""
    out = {}
    for name in os.listdir(status_dir):
        m = PAT.match(name)
        if m and m.group(1) not in PINNED:
            out.setdefault(m.group(1), []).append(name)
    return out


def load(status_dir, names):
    for name in names:
        if name.endswith(".json.gz"):
            with gzip.open(os.path.join(status_dir, name), "rt", encoding="utf-8") as f:
                return json.load(f)
        if name.endswith(".json"):
            with open(os.path.join(status_dir, name), encoding="utf-8") as f:
                return json.load(f)
    return None


def same(a, b):
    return bool(a) and bool(b) and a.get("mids") == b.get("mids") and a.get("inventory") == b.get("inventory")


def publish(root=ROOT):
    status_dir = os.path.join(root, "kb", "status")
    by_date = reports(status_dir)
    if not by_date:
        return {"kept": None, "removed": [], "unchanged": False}
    dates = sorted(by_date)
    newest = dates[-1]
    removed = []
    if len(dates) > 1 and same(load(status_dir, by_date[newest]), load(status_dir, by_date[dates[-2]])):
        # Nothing moved since the last report: keep the old one, so the gate and the history do not churn.
        for name in by_date[newest]:
            os.remove(os.path.join(status_dir, name))
            removed.append(name)
        newest = dates[-2]
        dates = dates[:-1]
        unchanged = True
    else:
        unchanged = False
    for d in dates[:-1]:
        for name in by_date[d]:
            os.remove(os.path.join(status_dir, name))
            removed.append(name)
    return {"kept": newest, "removed": sorted(removed), "unchanged": unchanged}


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=ROOT)
    a = ap.parse_args(argv)
    r = publish(a.root)
    print("kept %s%s; removed %d file(s): %s" % (r["kept"], " (the new run changed nothing)" if r["unchanged"] else "",
                                                 len(r["removed"]), ", ".join(r["removed"]) or "none"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
