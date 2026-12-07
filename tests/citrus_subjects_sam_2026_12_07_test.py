#!/usr/bin/env python3
"""Sam's Citrus College common-subject batch (approved 2026-12-07, 5:18 AM PT; S777).

WHAT THIS GUARDS, on the committed files (kb/subject_title_hunt/20261207_*_citrus.csv, filed into
kb/hand_filed_catalogs/subjects/citrus.json and built into kb/status/local_subject_titles.json):
  (1) each of the nine codes resolves to Sam's common code, source cobi (his pick file), confidence 100;
  (2) MUSE and MUSP stay MUSI: only MUSC, printed "Music-Commercial", moved;
  (3) STEM stays WEXP and NC stays unmapped;
  (4) GAME is titled Game and ART reads as printed in the catalog (side both), ART's common stays ARTS;
  (5) no local subject code changed: every one of the codes is still a Citrus row;
  (6) a person's college save would still win over the batch (Person-settled wins).
Run from repo root: python3 tests/citrus_subjects_sam_2026_12_07_test.py
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "kb"))
import subject_decisions as SD  # noqa: E402

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


BATCH = {"SOC": "SOCI", "CS": "COMP", "MTRK": "DIES", "ACCT": "ACCT", "UAS": "UASY", "VNRS": "VNRS", "LIBT": "LIBT",
         "EOPS": "EOPS", "MUSC": "MUSC"}

B = json.load(open(os.path.join(ROOT, "kb", "status", "local_subject_titles.json"), encoding="utf-8"))
ix = {k: i for i, k in enumerate(B["columns"])}
citrus = next(c for c in B["colleges"] if c["slug"] == "citrus")
rows = {r[ix["code"]]: r for r in citrus["rows"]}

for code, want in sorted(BATCH.items()):
    r = rows.get(code)
    check("(1) Citrus %s resolves %s" % (code, want), r and r[ix["common"]] == want, r and r[ix["common"]])
    check("(1) Citrus %s's source is Sam's pick at 100" % code,
          r and r[ix["common_source"]] == "cobi" and r[ix["common_confidence"]] == 100,
          r and (r[ix["common_source"]], r[ix["common_confidence"]]))
for code in ("MUSE", "MUSP"):
    check("(2) Citrus %s stays MUSI" % code, rows.get(code) and rows[code][ix["common"]] == "MUSI",
          rows.get(code) and rows[code][ix["common"]])
check("(2) Citrus MUSC is the code printed Music-Commercial", rows["MUSC"][ix["printed_name"]] == "Music-Commercial",
      rows["MUSC"][ix["printed_name"]])
check("(3) Citrus STEM stays WEXP", rows["STEM"][ix["common"]] == "WEXP", rows["STEM"][ix["common"]])
check("(3) Citrus NC stays unmapped", rows["NC"][ix["common"]] is None, rows["NC"][ix["common"]])
check("(4) Citrus GAME is titled Game", rows["GAME"][ix["printed_name"]] == "Game", rows["GAME"][ix["printed_name"]])
for code in ("GAME", "ART"):
    check("(4) Citrus %s is printed by the catalog and COCI (side both)" % code, rows[code][ix["side"]] == "both",
          rows[code][ix["side"]])
check("(4) Citrus ART is titled Art, common ARTS", rows["ART"][ix["printed_name"]] == "Art" and rows["ART"][ix["common"]] == "ARTS",
      (rows["ART"][ix["printed_name"]], rows["ART"][ix["common"]]))
check("(5) every batch code is still a Citrus local code", all(c in rows for c in list(BATCH) + ["GAME", "ART"]),
      sorted(set(BATCH) - set(rows)))

# (6) a college save outranks the batch: the live picks with one synthetic save on Citrus SOC.
live = SD.load(ROOT)
pk = live.pick_for("citrus", "SOC", "credit")
check("(6) the live pick for Citrus SOC is Sam's SOCI", pk and pk["common_code"] == "SOCI" and pk["who"] == "Sam Lee", pk)
canon = json.load(open(os.path.join(ROOT, "kb", "discipline_canonical_subj4.json"), encoding="utf-8"))
doc = {"decisions": [{"key": "SUBJ:citrus|SOC|credit", "common_code": "ETHS", "who": "a person", "at": "2026-12-07T00:00:00."}]}
saved = SD.Decisions(doc, canon, picks=SD.read_picks(ROOT), slugs=SD.college_slug_map(ROOT))
rec, by = saved.resolve("citrus", "SOC", "credit")
check("(6) a college save on Citrus SOC wins over the batch", by == "subject_decision" and rec["common_code"] == "ETHS", (by, rec))

fail = 0
for n, ok, why in results:
    print(("PASS " if ok else "FAIL ") + n + ("" if ok else "\n     " + str(why)[:400]))
    fail += 0 if ok else 1
print("%d/%d checks passed" % (len(results) - fail, len(results)))
sys.exit(1 if fail else 0)
