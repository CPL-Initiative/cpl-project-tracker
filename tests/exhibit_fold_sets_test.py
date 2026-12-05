#!/usr/bin/env python3
"""The Exhibits delta's fold sets, note 3 of 3 (COBIx, 2026-12-05). Reference files only: nothing writes from them.

Sam marked OK on 89 groups whose final titles match another group's; the Exhibits bot grouped them into 39 fold sets
(kb/reference/exhibits_production_2026-12-05/fold_sets.csv). The Dec 4 title plan already renamed every group in a set
to the same final title, so a fold needs no new write. What has to stay true:
  - 39 sets, 89 groups, 179 exhibits; each set's group count and exhibit count agree with common_subjects.csv;
  - every set's groups share the set's one final title in title_changes.csv and in common_subjects.csv, and the
    fold_set tag in both files names only listed sets and their groups;
  - the sets marked subject_conflict "yes" are exactly HELD_TITLES in kb/_exhibit_common_subjects_load.py, each with
    two or more subjects, and no other set has two subjects;
  - never_reflag_pairs.csv keeps its 34 rows, with the corrected status text.
Run from the repo root: python3 tests/exhibit_fold_sets_test.py
"""
import csv
import os
import sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _exhibit_common_subjects_load as L  # noqa: E402

DIR = os.path.join(ROOT, "kb", "reference", "exhibits_production_2026-12-05")

fails = []
count = [0]


def check(msg, cond, detail=None):
    count[0] += 1
    print(("ok   " if cond else "FAIL ") + msg + ("" if cond or detail is None else " (%s)" % (detail,)))
    if not cond:
        fails.append(msg)


def read(name):
    with open(os.path.join(DIR, name), encoding="utf-8", newline="") as fh:
        return list(csv.DictReader(fh))


folds = read("fold_sets.csv")
titles = read("title_changes.csv")
subjects = read("common_subjects.csv")

title_rows = defaultdict(list)          # one group can carry several title_changes rows (one per title today)
for r in titles:
    title_rows[r["group_id"]].append(r)
subject_row = {}
for r in subjects:
    subject_row[r["group_id"]] = r
check("common_subjects.csv has no duplicate group_id", len(subject_row) == len(subjects))

set_groups = {r["fold_set"]: [g.strip() for g in r["group_ids"].split(";") if g.strip()] for r in folds}
all_groups = [g for gs in set_groups.values() for g in gs]

check("39 fold sets", len(folds) == 39 and len(set_groups) == 39, len(folds))
check("89 groups", len(all_groups) == 89 and len(set(all_groups)) == 89, len(all_groups))
check("the groups column sums to 89", sum(int(r["groups"]) for r in folds) == 89)
check("179 exhibits", sum(int(r["exhibits"]) for r in folds) == 179)
check("every fold group is in common_subjects.csv", all(g in subject_row for g in all_groups),
      [g for g in all_groups if g not in subject_row])

bad_count, bad_title_tc, bad_title_cs, bad_exhibits = [], [], [], []
for r in folds:
    fs, final, gs = r["fold_set"], r["final_title"], set_groups[r["fold_set"]]
    if len(gs) != int(r["groups"]) or len(gs) < 2:
        bad_count.append(fs)
    tc = {x["final_title"] for g in gs for x in title_rows.get(g, [])}
    if tc - {final}:
        bad_title_tc.append((fs, sorted(tc)))
    cs = {subject_row[g]["title"] for g in gs if g in subject_row}
    if cs != {final}:
        bad_title_cs.append((fs, sorted(cs)))
    if sum(int(subject_row[g]["exhibit_count"]) for g in gs if g in subject_row) != int(r["exhibits"]):
        bad_exhibits.append(fs)
check("each set's group count matches its group list (2 or more)", not bad_count, bad_count)
check("each set's groups share its final title in title_changes.csv", not bad_title_tc, bad_title_tc[:3])
check("each set's groups share its final title in common_subjects.csv", not bad_title_cs, bad_title_cs[:3])
check("each set's exhibit count matches common_subjects.csv", not bad_exhibits, bad_exhibits)
check("some fold groups carry title_changes.csv rows", sum(1 for g in all_groups if g in title_rows) > 0)

group_set = {g: fs for fs, gs in set_groups.items() for g in gs}
tag_tc = [(x["group_id"], x["fold_set"]) for x in titles
          if x["fold_set"] and group_set.get(x["group_id"]) != x["fold_set"]]
tag_cs = [(x["group_id"], x["fold_set"]) for x in subjects
          if x["fold_set"] and group_set.get(x["group_id"]) != x["fold_set"]]
untagged = [g for g in all_groups if subject_row[g]["fold_set"] != group_set[g]]
check("title_changes.csv tags only listed sets and their groups", not tag_tc, tag_tc[:3])
check("common_subjects.csv tags only listed sets and their groups", not tag_cs, tag_cs[:3])
check("common_subjects.csv tags every fold group with its set", not untagged, untagged[:3])

codes = {r["fold_set"]: {subject_row[g]["final_subject_code"] for g in set_groups[r["fold_set"]]} for r in folds}
conflict = {r["final_title"] for r in folds if r["subject_conflict"] == "yes"}
check("subject_conflict is yes or no", {r["subject_conflict"] for r in folds} <= {"yes", "no"})
check("the subject_conflict sets are exactly HELD_TITLES", conflict == set(L.HELD_TITLES),
      (sorted(conflict), sorted(L.HELD_TITLES)))
check("each conflict set has two or more subjects",
      all(len(codes[r["fold_set"]]) >= 2 for r in folds if r["subject_conflict"] == "yes"))
two = [r["fold_set"] for r in folds if r["subject_conflict"] != "yes" and len(codes[r["fold_set"]]) != 1]
check("no other set has two subjects", not two, two)

pairs = read("never_reflag_pairs.csv")
removed = "removed by Exhibits as a false near-duplicate; Sam named only Micro and Macroeconomics"
check("never_reflag_pairs.csv has 34 rows", len(pairs) == 34, len(pairs))
check("30 rows carry the corrected removal status", sum(1 for r in pairs if r["status"] == removed) == 30)
check("the last four rows are kept separate by Sam",
      all(r["status"].startswith("kept separate by Sam") for r in pairs[-4:]))
check("no row says Sam removed the flag", not any("removed by Sam" in r["status"] for r in pairs))

print("\n%d checks, %d failed" % (count[0], len(fails)))
sys.exit(1 if fails else 0)
