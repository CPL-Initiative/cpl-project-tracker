#!/usr/bin/env python3
"""The frozen project notes sit under the project numbers used today.

The failure this guards: the 2026-07-21 reorg renumbered the projects and left the workbook's notes on the old
numbers, so the Apprenticeship Sprint card (4.2) listed the notes of Strategic Partnerships (4.2 until July).

Run from repo root: python3 tests/project_note_history_test.py
"""
import json
import os
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with open(os.path.join(REPO, "kb", "reference", "project_note_history.json"), encoding="utf-8") as f:
    DOC = json.load(f)
with open(os.path.join(REPO, "kb", "activity_reorg_alias_map.json"), encoding="utf-8") as f:
    REKEY = json.load(f)["rekey"]
NOTES, C = DOC["notes"], DOC["_counts"]
results = []


def check(name, cond):
    results.append((name, bool(cond)))


# A word each renumbered project's own notes carry.
SAYS = {"4.1": "JST", "4.1.1": "29 Palms", "4.2": "pprentice", "4.3": "partners", "4.4": "trainings",
        "4.5": "AB 123", "4.6": "$50", "1.1.1": "ertification", "4.2.1": "pprentice", "4.5.1": "budget"}
for pid, word in SAYS.items():
    check(f"{pid} notes mention {word!r}", any(word in n["note"] for n in NOTES.get(pid, [])))

flat = [(pid, n) for pid, ns in NOTES.items() for n in ns]
check("every note has a date, a text and a known type",
      all(n["date"] and n["note"] and n["type"] in ("update", "workplan") for _, n in flat))
check("each project's notes run newest first",
      all([n["date"] for n in ns] == sorted((n["date"] for n in ns), reverse=True) for ns in NOTES.values()))
check("a renumbered project holds no note filed under its new number before July",
      all("was" in n for pid, n in flat if pid in REKEY.values() and pid in REKEY))
check("no text repeats inside a project",
      len({(p, n["type"], n["note"]) for p, n in flat}) == len(flat))
check("the counts add up to the tab's rows",
      C["notes"] == len(flat) and C["unplaced"] == len(DOC["unplaced"]) and
      C["rows_in_the_tab"] == C["helper_rows_left_out"] + C["repeats_left_out"] + C["notes"] + C["unplaced"])

# The dashboard build reads this file and never the workbook's tab.
sys.path.insert(0, REPO)
import excel_to_dashboard as gen  # noqa: E402
check("the dashboard build reads these notes", gen.read_update_log() == NOTES)
check("a missing file shows no old notes and stops nothing", gen.read_update_log(os.path.join(REPO, "no-such.json")) == {})
check("nothing writes notes into the workbook", not hasattr(gen, "archive_updates_to_log"))

bad = [n for n, ok in results if not ok]
for n in bad:
    print("FAIL", n)
print(f"project_note_history_test.py: {len(results) - len(bad)}/{len(results)} checks passed")
sys.exit(1 if bad else 0)
