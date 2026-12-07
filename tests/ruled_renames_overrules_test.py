#!/usr/bin/env python3
"""ruled_renames_overrules_test.py — a plan entry's `overrules` and the superseded rule (kb/ruled_renames.py).

Guards: (1) an entry that names the one stored value it overrules lays over that exact value and still holds on any
other; (2) an earlier plan's entry whose old title a later plan names reports done, superseded, so one title has one
plan; (3) the committed ASE plan (Sam, 2026-12-04 8:12 PM PT) applies and the exhibit plan's same entry is done.
No network. Run from the repo root: python3 tests/ruled_renames_overrules_test.py
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import ruled_renames as rr  # noqa: E402

fails = []


def check(name, ok, detail=None):
    print(("  ok   " if ok else "  FAIL ") + name + ("" if ok else "  -- %r" % (detail,)))
    if not ok:
        fails.append(name)


OLD, NEW, SAVED = "X Bundle — A + B", "X Bundle: A + B", "X Bundles: A + B"
creds = {OLD: {}}


def plan(pid, at, **extra):
    return {"plan_id": pid, "decided_at": at, "entries": [dict(old=OLD, new=NEW, kind="rename", why="t", **extra)]}


ov = {OLD: {"unified_title_override": SAVED}}
_, rep = rr.overlay(ov, [plan("p1", "2026-12-01")], [], creds, set())
check("a person's other save holds an entry with no overrules", [e["old"] for e in rep["held"]] == [OLD], rep)

eff, rep = rr.overlay(ov, [plan("p1", "2026-12-01", overrules={"unified_title_override": SAVED})], [], creds, set())
check("overrules on the exact stored value applies the entry",
      [e["old"] for e in rep["applied"]] == [OLD] and eff[OLD]["unified_title_override"] == NEW, rep)
check("the applied entry records the value it overruled", eff[OLD]["ruled"]["stored"] == {"unified_title_override": SAVED})

ov2 = {OLD: {"unified_title_override": "Something newer"}}
_, rep = rr.overlay(ov2, [plan("p1", "2026-12-01", overrules={"unified_title_override": SAVED})], [], creds, set())
check("overrules names one value: any other save still holds the entry", [e["old"] for e in rep["held"]] == [OLD], rep)

_, rep = rr.overlay(ov, [plan("p1", "2026-12-01"), plan("p2", "2026-12-07", overrules={"unified_title_override": SAVED})],
                    [], creds, set())
check("an earlier plan's entry for the same old title reports done, superseded by the later plan",
      [(e["plan_id"], e["why"]) for e in rep["done"]] == [("p1", "superseded by p2")]
      and [e["plan_id"] for e in rep["applied"]] == ["p2"] and not rep["held"], rep)

# The committed plans, read as the dry run reads them.
import fold_issuer  # noqa: E402
with open(os.path.join(ROOT, "kb", "credential_review_overlay.json"), encoding="utf-8") as f:
    overrides = json.load(f).get("overrides") or {}
with open(os.path.join(ROOT, "kb", "credentials.json"), encoding="utf-8") as f:
    cdoc = json.load(f)
with open(os.path.join(ROOT, "kb", "unified_titles.json"), encoding="utf-8") as f:
    ut = json.load(f)
fams = fold_issuer.family_titles(fold_issuer.FAMILIES) if hasattr(fold_issuer, "FAMILIES") else ()
holding = fold_issuer.titles_holding_exhibits(ut)
_, rep = rr.overlay(overrides, rr.load(), fams, cdoc.get("credentials", cdoc), holding)
B = "ASE Bundle — A6 or T6 + L3"
if B in cdoc.get("credentials", cdoc) or B in holding:
    check("the ASE plan applies Sam's Dec 4 title", any(e["old"] == B and e["new"] == "ASE Bundle: A6 or T6 + L3"
                                                      and e["plan_id"] == "ase-bundle-a6-t6-l3-2026-12-07"
                                                      for e in rep["applied"]), rep["held"])
    check("the exhibit plan's same entry reads superseded", any(
        e["old"] == B and e["plan_id"] == "exhibit-common-titles-2026-12-04"
        and e["why"] == "superseded by ase-bundle-a6-t6-l3-2026-12-07" for e in rep["done"]))
else:
    check("applied on main: the ASE plan's old title is gone", any(e["old"] == B for e in rep["done"]))
check("no committed plan entry is held", not rep["held"], rep["held"])

print("ruled_renames_overrules_test: %s" % ("all passed" if not fails else "%d failed" % len(fails)))
sys.exit(1 if fails else 0)
