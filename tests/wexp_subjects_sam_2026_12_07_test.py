#!/usr/bin/env python3
"""Sam's WEXP (Work Experience Instructors) cleanup, sections B and C (approved 2026-12-07, 5:52 AM PT, Subjects' chat,
"as recommended, with the holds kept"; S777).

WHAT THIS GUARDS, on the committed files (kb/subject_title_hunt/20261207_common_picks_sam_rulings_wexp.csv, built into
kb/status/local_subject_titles.json):
  (1) each of the 20 section B rows leaves WEXP for its proposed common, source cobi (Sam's pick file), confidence 100;
  (2) each of the 9 section C rows applied maps to WEXP the same way;
  (3) the keeps stay on WEXP (Feather River CWEE, Solano OCED; Citrus STEM, kept that day, reads IDST since January 1,
      2027), and Redwoods WORK and Siskiyous WORK stay off WEXP;
  (4) Hancock WEEX, noncredit only, takes no credit pick: a noncredit row maps through the noncredit build, never a pick
      (held, reported on the PR);
  (5) no local subject code changed: every code is still its college's row;
  (6) the superseded picks are gone from the older files (one file names each code), and APPL comes back to the
      exhibit pick list now that Southwestern AMR maps to it;
  (7) a person's college save would still win over the batch (Person-settled wins).
Each code's value is the ruling's unless a person has filed a newer answer on it; then it is that answer
(tests/newest_subject_answer.py). Citrus STEM's came on January 1, 2027, 8:14 PM PT: Sam, "Yes all", to the 391 listings
as recommended (kb/migrations/2027-01-02_s881_subject_codes_job8_b5_rest.sql, Citrus STEM to IDST).
Run from repo root: python3 tests/wexp_subjects_sam_2026_12_07_test.py
"""
import csv
import glob
import json
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hunt_recheck import recheck_ok  # noqa: E402
import newest_subject_answer as NEWEST  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "kb"))
import subject_decisions as SD  # noqa: E402

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


B_ROWS = {  # (slug, code): proposed common, state courses (the list's section B)
    ("southwestern", "EHMT"): ("ENVS", 20), ("cuyamaca", "EHSM"): ("ENVS", 15), ("southwestern", "AMR"): ("APPL", 14),
    ("american_river", "FSE"): ("MORT", 14), ("southwestern", "RA&T"): ("MUSC", 14), ("ca_ada", "FSE."): ("MORT", 13),
    ("bakersfield", "FORE"): ("ENVR", 12), ("sacramento_city", "INDIS"): ("IDST", 11),
    ("city_of_san_francisco", "ENGN"): ("ENGR", 10), ("rio_hondo", "CIV"): ("ENGT", 9), ("chabot", "CEST"): ("ELEC", 7),
    ("san_diego_city", "ENGN"): ("ENGT", 7), ("santa_rosa_junior", "CEST"): ("CNSM", 7),
    ("american_river", "INDIS"): ("IDST", 5), ("bakersfield", "STEM"): ("IDST", 5), ("cosumnes_river", "INDIS"): ("IDST", 5),
    ("folsom_lake", "INDIS"): ("IDST", 4), ("cypress", "CE"): ("EDTC", 3), ("contra_costa", "INDIS"): ("IDST", 2),
    ("allan_hancock", "STEM"): ("IDST", 1),
}
C_ROWS = {  # (slug, code): state courses (the list's section C, less Hancock WEEX)
    ("palomar", "AP WE"): 14, ("copper_mountain", "BUWE"): 5, ("copper_mountain", "CUWE"): 4,
    ("copper_mountain", "FIWE"): 4, ("city_of_san_francisco", "WKEX"): 2, ("long_beach_city", "COSE"): 1,
    ("las_positas", "APWX"): 1, ("los_angeles_southwest", "COOP ED"): 0, ("glendale_community", "INT"): 1,
}

L = json.load(open(os.path.join(ROOT, "kb", "status", "local_subject_titles.json"), encoding="utf-8"))
ix = {k: i for i, k in enumerate(L["columns"])}
rows = {(c["slug"], r[ix["code"]]): r for c in L["colleges"] for r in c["rows"]}


def got(key):
    r = rows.get(key)
    return r and (r[ix["common"]], r[ix["common_source"]], r[ix["common_confidence"]])


check("(1) the list's section B is 20 rows, 178 state courses", len(B_ROWS) == 20 and sum(n for _c, n in B_ROWS.values()) == 178)
for key, (ruled, _n) in sorted(B_ROWS.items()):
    want = NEWEST.common_row(*key, (ruled, "cobi", 100))
    check("(1) %s %s reads %s" % (key + want[:1]), got(key) == want, got(key))
check("(2) section C applies 9 of 10 rows, 32 of 33 state courses", len(C_ROWS) == 9 and sum(C_ROWS.values()) == 32)
for key in sorted(C_ROWS):
    want = NEWEST.common_row(*key, ("WEXP", "cobi", 100))
    check("(2) %s %s maps to %s" % (key + want[:1]), got(key) == want, got(key))
# The three the cleanup kept on WEXP (December 7). Citrus STEM's newest answer is IDST (Sam, January 1, 2027, "Yes all");
# Solano OCED's save of the same day names WEXP again.
for key in (("citrus", "STEM"), ("feather_river", "CWEE"), ("solano_community", "OCED")):
    want = NEWEST.common(*key, "WEXP")
    check("(3) %s %s reads %s, its newest answer" % (key + (want,)), rows.get(key) and rows[key][ix["common"]] == want, got(key))
for key in (("college_of_the_redwoods", "WORK"), ("college_of_the_siskiyous", "WORK")):
    want = NEWEST.common(*key, None)
    check("(3) %s %s %s" % (key + ("reads %s" % want if want else "stays off WEXP",)), rows.get(key)
          and (rows[key][ix["common"]] == want if want else rows[key][ix["common"]] != "WEXP"), got(key))
w = rows.get(("allan_hancock", "WEEX"))
check("(4) Hancock WEEX is noncredit only and takes no pick",
      w and not w[ix["credit_courses"]] and w[ix["noncredit_courses"]] and w[ix["common_source"]] != "cobi", got(("allan_hancock", "WEEX")))
seeds = json.load(open(os.path.join(ROOT, "kb", "reference", "area_hunt_seeds.json"), encoding="utf-8"))
hr = [r for r in seeds["rows"] if r["id"] == "hunt-subjects-hancock-weex-noncredit"]
# The row stood until the decision it waited on was made. Sam made it on December 31, 2026 (#6044), and the row closed with
# that reason; a row that is gone with no such entry still fails.
closed = [e for e in seeds.get("_row_edits", []) if e.get("kind") == "close" and e.get("id") == "hunt-subjects-hancock-weex-noncredit"]
check("(4) the WEEX hold has one Subjects hunt row with an owner, a recheck date and the noncredit decision it waits on, or closed on that decision",
      (len(hr) == 1 and hr[0]["area"] == "subjects" and hr[0]["owner"].startswith("Subjects")
       and recheck_ok(hr[0], "2026-12-14") and "SUBJ:allan_hancock|WEEX|nc:workforce-preparation" in hr[0]["reason"]
       and "d-noncredit-four-categories-no-code-s701" in hr[0]["reason"])
      or (not hr and len(closed) == 1 and closed[0].get("reason", "").startswith("Decided by Sam")
          and "WEEX reads Work Experience (NC)" in closed[0]["reason"] and "#6044" in closed[0]["reason"]), hr or closed)
check("(5) every code is still its college's row", all(k in rows for k in list(B_ROWS) + list(C_ROWS)),
      sorted(set(B_ROWS) | set(C_ROWS) - set(rows)))

# (6) one pick per code: the older files no longer name the codes this batch decides
slugs = SD.college_slug_map(ROOT)
mine = set(B_ROWS) | set(C_ROWS)
older = []
for path in glob.glob(os.path.join(ROOT, "kb", "subject_title_hunt", "*common_picks*.csv")):
    if path.endswith("_wexp.csv"):
        continue
    for r in csv.DictReader(open(path, encoding="utf-8", newline="")):
        raw = (r.get("slug") or r.get("college") or "").strip()
        if (slugs.get(raw) or slugs.get(raw.lower()), (r.get("local_subject_code") or "").strip()) in mine:
            older.append((os.path.basename(path), raw, r.get("local_subject_code")))
check("(6) no older pick file names a code this batch decides", not older, older)
canon = json.load(open(os.path.join(ROOT, "kb", "discipline_canonical_subj4.json"), encoding="utf-8"))
appl = canon["disciplines"]["Appliance Repair"]
check("(6) APPL is back on the exhibit pick list", appl["canonical_subj4"] == "APPL" and not appl.get("exhibit_pick_hidden"))

# (7) a college save outranks the batch: the live picks with one synthetic save on Southwestern EHMT.
live = SD.load(ROOT)
pk = live.pick_for("southwestern", "EHMT", "credit")
check("(7) the live pick for Southwestern EHMT is Sam's ENVS", pk and pk["common_code"] == "ENVS" and pk["who"] == "Sam Lee", pk)
doc = {"decisions": [{"key": "SUBJ:southwestern|EHMT|credit", "common_code": "CNST", "who": "a person", "at": "2026-12-07T00:00:00."}]}
saved = SD.Decisions(doc, canon, picks=SD.read_picks(ROOT), slugs=slugs)
rec, by = saved.resolve("southwestern", "EHMT", "credit")
check("(7) a college save on Southwestern EHMT wins over the batch", by == "subject_decision" and rec["common_code"] == "CNST", (by, rec))

fail = 0
for n, ok, why in results:
    print(("PASS " if ok else "FAIL ") + n + ("" if ok else "\n     " + str(why)[:400]))
    fail += 0 if ok else 1
print("%d/%d checks passed" % (len(results) - fail, len(results)))
sys.exit(1 if fail else 0)
