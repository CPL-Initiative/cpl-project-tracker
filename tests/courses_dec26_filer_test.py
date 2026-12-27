#!/usr/bin/env python3
"""The rulings of 2026-12-26 on the Courses card (316 folds, 2,604 subjects) reach the table in the shape the page's rounds save, and nothing else does."""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _file_courses_dec26 as F  # noqa: E402
import fold_rulings  # noqa: E402

bad, n = 0, 0


def check(name, ok, why=""):
    global bad, n
    n += 1
    bad += 0 if ok else 1
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  [%s]" % (why,)))


SQL = F.read(F.OUT + ".sql")
LIVE = re.findall(r"^  \('((?:[^']|'')*)', '((?:[^']|'')*)', '((?:[^']|'')*)', '([^']*)'\)", SQL, re.M)
ALL = [(a.replace("''", "'"), b, c.replace("''", "'"), d) for a, b, c, d in LIVE]
LIVE = [(a, b, json.loads(c), d) for a, b, c, d in ALL if d == F.COHORT]
SUBJ = [r for r in ALL if r[3] == F.SUBJECT_COHORT]
check("(1) the committed files say what the rulings file says", F.main(["--check"]) == 0)
check("(2) 2,685 rows, as declared, each key once: 316 folds and 2,369 subjects", (len(ALL), len(LIVE), len(SUBJ)) == (2685, 316, 2369) and "-- declared-rows: public.kb_curation 2685\n" in SQL and len({(r[0], r[1]) for r in ALL}) == 2685, (len(ALL), len(LIVE), len(SUBJ)))
look = [r for r in LIVE if r[1] == "cid_pattern_fold_look"]
empty = [r for r in LIVE if r[1] == "cid_pattern_fold_retire"]
check("(3) 58 fold and 174 keep; 83 retire and MATH M1181 keeps its number", (sum(r[2]["ruling"] == "fold" for r in look), sum(r[2]["ruling"] == "keep" for r in look)) == (58, 174)
      and sum(r[2]["ruling"] == "retire" for r in empty) == 83 and [r[2]["mid"] for r in empty if r[2]["ruling"] == "keep"] == ["MATH M1181"])
kept = [r for r in look if r[2]["person_flags"]]
check("(4) every Honors and With Support course stays as it is", kept and all(r[2]["ruling"] == "keep" for r in kept if re.search("honors|support", r[2]["person_flags"], re.I)), len(kept))
WAIT = ("WTE 272", "WST 62", "EMC 162", "CS  086A", "MUS 21")
check("(5) the five courses that go to another C-ID wait, and so does MUSI M1326", not any(r[2]["course"] in WAIT and r[2]["ruling"] == "fold" for r in look) and not any("MUSI M1326" in r[0] for r in LIVE))
read = [fold_rulings.from_live(r[2]["job"], {"course_id": r[0], "field": r[1], "value": json.dumps(r[2]), "reviewer_email": r[3], "reviewed_at": "2026-12-27T00:00:00Z"}) for r in LIVE]
check("(6) the script that files live rulings reads every row", all(read), sum(1 for x in read if not x))
check("(7) two cohorts, INSERT only, and the undo takes those two alone", {r[3] for r in ALL} == {F.COHORT, F.SUBJECT_COHORT} and "on conflict do nothing" in SQL and not re.search(r"^\s*(update|delete)\b", SQL, re.I | re.M)
      and ("reviewer_email in ('%s', '%s')" % (F.COHORT, F.SUBJECT_COHORT)) in F.read(F.OUT + "_rollback.sql"))
kinds = {}
for cid, field, value, kind in F.subject_rows():
    kinds.setdefault(kind, []).append((cid, field, value))
check("(8) 28 full, 22 single and 2,554 bulk", {k: len(v) for k, v in kinds.items()} == {"full": 28, "single": 22, "bulk": 2554}, {k: len(v) for k, v in kinds.items()})
check("(8) a full and a single ruling write the common subject itself; a bulk one writes the part-credit field, as the page does", {r[1] for k in ("full", "single") for r in kinds[k]} == {"discipline"} and {r[1] for r in kinds["bulk"]} == {"discipline_bulk_confirm"})
check("(8) the value is the subject's bare name", all(r[2] and r[2][0] not in "{[\"" for r in SUBJ))
JOBS_JS = F.read("commons_jobs.js")
check("(8) those are the two fields the page's own confirm saves", 'FULL = "discipline", PART = "discipline_bulk_confirm"' in JOBS_JS)
doc = json.loads(F.read("kb/reference/misfile_rulings.json"))
ruled = {r["mid"]: r for r in (doc.get("rulings") or doc.get("rows")) if r.get("mid")}
both = [(cid, name, ruled[cid]) for cid, _, name, _ in F.subject_rows() if cid in ruled]
odd = [(cid, name, r["ruling"]) for cid, name, r in both if not (r["ruling"] in ("keep", "crosslist") or (r["ruling"] == "split" and (r.get("to") or [""])[0] == name))]
check("(9) a course that carries a misfiled-course ruling is confirmed only where that ruling leaves it", len(ruled) > 100 and both and not odd, odd[:5])
# What a person saved in the Commons after these rulings (2026-12-27, 5:30 to 5:38 AM PT) stands: COBIx's blocker on #5598.
saved, left = F.saved_live(), json.loads(F.read(F.OUT + "_receipt.json"))["left_out"]
check("(10) no row repeats a key a person has already saved", len(saved) == 509 and not [r for r in ALL if (r[0], r[1]) in saved], [r[:3] for r in ALL if (r[0], r[1]) in saved][:3])
check("(10) no row moves a course the person has since confirmed where it is", not [r for r in SUBJ if r[1] == "discipline" and saved.get((r[0], "discipline_bulk_confirm"), r[2]) != r[2]])
check("(10) every ruling is accounted for: 2,685 to write, 230 already saved, 5 held for a person", (len(ALL), left["already_saved_by_a_person"], len(left["held_for_a_person"])) == (2685, 230, 5)
      and json.loads(F.read(F.OUT + "_receipt.json"))["rulings"] == 2920 == 2685 + 230 + 5)
check("(10) HIST M1195 is held, with both subjects named", {"course": "HIST M1195", "ruled": "Counseling", "since_confirmed_as": "History"} in left["held_for_a_person"])
rows = [("AAAA M1", "discipline", "X", "c", "single"), ("AAAA M2", "discipline", "X", "c", "single"), ("AAAA M3", "discipline", "X", "c", "full"), ("AAAA M4", "discipline_bulk_confirm", "X", "c", "bulk"), ("_CID_FOLD_LOOK::a", "cid_pattern_fold_look", "{}", "c", "keep")]
got = F.leave_out(rows, {("AAAA M1", "discipline"): "Y", ("AAAA M2", "discipline_bulk_confirm"): "Y", ("AAAA M3", "discipline_bulk_confirm"): "X"})
check("(11) the same key is already saved, another subject is held, and the same subject under the other field is still written",
      ([r[0] for r in got[0]], [r[0] for r in got[1]], [r[0] for r in got[2]]) == (["AAAA M3", "AAAA M4", "_CID_FOLD_LOOK::a"], ["AAAA M1"], ["AAAA M2"]), got)
seeds = json.loads(F.read("kb/reference/area_hunt_seeds.json"))
both = [h for o in (F.OUT, "kb/migrations/2026-12-27_s880_courses_rulings") for h in json.loads(F.read(o + "_receipt.json"))["left_out"]["held_for_a_person"]]


def tracked(d):
    """The held rulings are on the open row, whole and with a recheck date; or the row is closed, and the record of the close says why."""
    row = [r for r in d["rows"] if r.get("id") == F.HUNT]
    shut = [e for e in d.get("_row_edits") or [] if e.get("id") == F.HUNT and e.get("kind") == "close" and e.get("reason")]
    return (len(row) == 1 and row[0].get("rulings") == both and bool(row[0].get("recheck_on"))) or (not row and len(shut) == 1)


check("(12) every held ruling of both batches is on the tracked row, or the row is closed with its reason on record", len(both) == 39 and tracked(seeds))
short = json.loads(json.dumps(seeds))
for r in short["rows"]:
    if r.get("id") == F.HUNT:
        r["rulings"] = (r.get("rulings") or [])[1:]
gone = dict(seeds, rows=[r for r in seeds["rows"] if r.get("id") != F.HUNT], _row_edits=[e for e in seeds.get("_row_edits") or [] if e.get("id") != F.HUNT])
check("(12) a row that lost a ruling fails, and so does a row that is gone with no close on record",
      not tracked(gone) and (not tracked(short) or F.HUNT not in [r.get("id") for r in seeds["rows"]]))
print("%d/%d passed" % (n - bad, n))
sys.exit(1 if bad else 0)
