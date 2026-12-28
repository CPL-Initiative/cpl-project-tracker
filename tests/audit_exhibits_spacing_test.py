#!/usr/bin/env python3
"""kb/_audit_exhibits.py: spacing alone never tags a title stale_kb_entry (S815, 2026-12-15).

Both sides of the drift checks compare on the one normalizer, kb/_exhibit_title_spacing.py normalize_title. On a fixture
MAP Custom Report: a key that differs from a MAP title only by a trailing space, a doubled space or a tab is not stale;
a MAP title that differs from a clean key only by spacing does not make the key stale; a key truly absent still is;
the card keeps the raw title byte for byte; a MAP title matched only by spacing is not unclassified_in_map. Removing
the normalizer from either side turns a check red.

Run from repo root: python3 tests/audit_exhibits_spacing_test.py
"""
import importlib.util
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("_audit_exhibits", os.path.join(ROOT, "kb", "_audit_exhibits.py"))
A = importlib.util.module_from_spec(spec)
spec.loader.exec_module(A)
results = []


def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + ((" — " + str(detail)) if (detail and not cond) else ""))


KEYS = {
    "Trailing Title ": "MAP has it without the trailing space",
    "Two  Spaces": "MAP has it with one space",
    "ADJU 222\tProfiling Terrorism": "MAP has it with a space for the tab",
    "Clean Key": "MAP has it with a tab and a doubled space",
    "Welding ( AWS)": "MAP has it without the space after the bracket",
    "Truly Gone": "MAP does not have it",
}
MAP = ["Trailing Title", "Two Spaces", "ADJU 222 Profiling Terrorism", "Clean\t Key", "Welding (AWS)", "New In MAP"]

with tempfile.TemporaryDirectory() as tmp:
    kb = os.path.join(tmp, "kb")
    os.makedirs(kb)
    ut = {k: {"unified_title": k.strip(), "confidence_title": 0.9} for k in KEYS}
    json.dump(ut, open(os.path.join(kb, "unified_titles.json"), "w", encoding="utf-8"), ensure_ascii=False)
    json.dump({}, open(os.path.join(kb, "credentials.json"), "w", encoding="utf-8"))
    report = {"reports": [{"viewName": "View_ArticulatedMAPExhibits_APIDataset", "columnName": ["College", "Id", "Exhibit Title"],
                           "columnValue": [["Modesto Junior College", "X", t] for t in MAP]}]}
    json.dump(report, open(os.path.join(tmp, "CustomReport_latest.json"), "w", encoding="utf-8"), ensure_ascii=False)
    A.HERE, A.ROOT, A.OUT = kb, tmp, os.path.join(kb, "exhibit_audit")
    A.main()
    out = json.load(open(os.path.join(kb, "exhibit_audit", "latest.json"), encoding="utf-8"))

cards = {c["raw_title"]: c for c in out["title_cards"]}
for k, why in KEYS.items():
    stale = "stale_kb_entry" in cards[k]["tags"]
    check(repr(k) + (" stays stale" if k == "Truly Gone" else " is not stale") + " (" + why + ")", stale == (k == "Truly Gone"), cards[k]["tags"])
check("the card keeps the raw title byte for byte", all(k in cards for k in KEYS))
check("a key matched by spacing carries MAP's college", cards["Trailing Title "].get("colleges") == ["Modesto Junior College"], cards["Trailing Title "])
un = sorted(c["raw_title"] for c in out["title_cards"] if "unclassified_in_map" in c["tags"])
check("only the truly new MAP title is unclassified", un == ["New In MAP"], un)
check("stats count one stale entry", out["stats"]["stale_kb_entries"] == 1, out["stats"]["stale_kb_entries"])

# The helpers alone, both directions.
check("stale_kb_keys: key side normalized", A.stale_kb_keys(["X "], ["X"]) == set())
check("stale_kb_keys: MAP side normalized", A.stale_kb_keys(["A B"], ["A\tB"]) == set())
check("stale_kb_keys: absent stays stale", A.stale_kb_keys(["Gone"], ["Here"]) == {"Gone"})
check("unclassified_map_titles: both sides normalized", A.unclassified_map_titles(["A\tB", "C"], {"A  B ": {"unified_title": "X"}}) == ["C"])
# Titles alike but for spacing that name different credentials share no name, so a third spelling is a title to name, as
# it is on the site (S880).
check("unclassified_map_titles: a spelling two names claim is listed",
      A.unclassified_map_titles(["A B", "A  B"], {"A  B": {"unified_title": "X"}, "A\tB": {"unified_title": "Y"}}) == ["A B"])

print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
