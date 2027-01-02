#!/usr/bin/env python3
"""Sam's Citrus College common-subject batch (approved 2026-12-07, 5:18 AM PT; S777).

WHAT THIS GUARDS, on the committed files (kb/subject_title_hunt/20261207_*_citrus.csv, filed into
kb/hand_filed_catalogs/subjects/citrus.json and built into kb/status/local_subject_titles.json):
  (1) each of the nine codes resolves to Sam's common code, source cobi (his pick file), confidence 100;
  (2) MUSE and MUSP stay MUSI: only MUSC, printed "Music-Commercial", moved;
  (3) NC stays unmapped, and STEM, which this batch kept on WEXP, reads IDST since January 1, 2027;
  (4) GAME is titled Game and ART reads as printed in the catalog (side both), ART's common stays ARTS;
  (5) no local subject code changed: every one of the codes is still a Citrus row;
  (6) a person's college save would still win over the batch (Person-settled wins).
Each value is the batch's unless a person has filed a newer answer on the same code; then it is that answer
(tests/newest_subject_answer.py). STEM's came on January 1, 2027, 8:14 PM PT: Sam, "Yes all", to the 391 listings as
recommended (kb/migrations/2027-01-02_s881_subject_codes_job8_b5_rest.sql, Citrus STEM to IDST).
Run from repo root: python3 tests/citrus_subjects_sam_2026_12_07_test.py
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import newest_subject_answer as NEWEST  # noqa: E402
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

for code, ruled in sorted(BATCH.items()):
    r = rows.get(code)
    want, source, confidence = NEWEST.common_row("citrus", code, (ruled, "cobi", 100))
    check("(1) Citrus %s resolves %s" % (code, want), r and r[ix["common"]] == want, r and r[ix["common"]])
    check("(1) Citrus %s's source is %s" % (code, "Sam's pick at 100" if source == "cobi" else "the newer save on it"),
          r and r[ix["common_source"]] == source and r[ix["common_confidence"]] == confidence,
          r and (r[ix["common_source"]], r[ix["common_confidence"]]))
for code in ("MUSE", "MUSP"):
    want = NEWEST.common("citrus", code, "MUSI")
    check("(2) Citrus %s reads %s" % (code, want), rows.get(code) and rows[code][ix["common"]] == want,
          rows.get(code) and rows[code][ix["common"]])
want = NEWEST.title_row("citrus", "MUSC", ("Music-Commercial", None))[0]
check("(2) Citrus MUSC is the code printed %s" % want, rows["MUSC"][ix["printed_name"]] == want, rows["MUSC"][ix["printed_name"]])
# The batch kept STEM on WEXP (December 7). The newest answer is IDST (Sam, January 1, 2027, "Yes all").
want = NEWEST.common("citrus", "STEM", "WEXP")
check("(3) Citrus STEM reads %s, its newest answer" % want, rows["STEM"][ix["common"]] == want, rows["STEM"][ix["common"]])
want = NEWEST.common("citrus", "NC", None)
check("(3) Citrus NC reads %s" % (want or "no common subject"), rows["NC"][ix["common"]] == want, rows["NC"][ix["common"]])
want = NEWEST.title_row("citrus", "GAME", ("Game", None))[0]
check("(4) Citrus GAME is titled %s" % want, rows["GAME"][ix["printed_name"]] == want, rows["GAME"][ix["printed_name"]])
for code in ("GAME", "ART"):
    check("(4) Citrus %s is printed by the catalog and COCI (side both)" % code, rows[code][ix["side"]] == "both",
          rows[code][ix["side"]])
want = (NEWEST.title_row("citrus", "ART", ("Art", None))[0], NEWEST.common("citrus", "ART", "ARTS"))
check("(4) Citrus ART is titled %s, common %s" % want, (rows["ART"][ix["printed_name"]], rows["ART"][ix["common"]]) == want,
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
