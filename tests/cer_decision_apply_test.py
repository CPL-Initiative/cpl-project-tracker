#!/usr/bin/env python3
"""Guards kb/_cer_decision_apply.py, the reviewed write of a curator's ruled CER decisions.

Sam's verdict of 2026-10-02 (open-asks sheet 19, card 1, "Write them for me") lets a session write
the kb_curation rows the Credential Reference would have written. kb_curation is the table Rule 10
protects, so these checks pin what keeps the write from ever overriding a curator: a row a curator
already wrote with another value is held and nothing is written; a pending merge confirm naming a
row's source holds it; the INSERT ignores duplicates; the receipt exists before the INSERT; and
--rollback removes only rows still carrying this cohort and the value it wrote.

Runs against an in-memory table; no network. Run from repo root:
    python3 tests/cer_decision_apply_test.py
"""
import copy
import glob
import json
import os
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _cer_decision_apply as app  # noqa: E402

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


P = "_CREDENTIAL_REVIEW::"
PLAN = {"ruling": "test ruling", "cohort": "partner-crosswalks-s0@bot", "rows": [
    {"course_id": P + "Old A", "field": "unified_title_override", "value": "New A"},
    {"course_id": P + "Old A", "field": "unified_title_merge_confirm", "value": "New A"},
    {"course_id": P + "Old B (X-1)", "field": "unified_title_override", "value": "Old B"},
]}


class FakeRest:
    """kb_curation in memory, answering the applier's reads, INSERT (ignore duplicates) and DELETE."""

    def __init__(self, rows=(), plan_dir=None):
        self.rows = [dict(r) for r in rows]
        self.plan_dir = plan_dir
        self.inserts = 0
        self.receipt_before_insert = None

    def rows_for(self, course_id):
        return [dict(r) for r in self.rows if r["course_id"] == course_id]

    def merge_confirms(self):
        return [dict(r) for r in self.rows if r["course_id"].startswith(P)
                and r["field"] == "unified_title_merge_confirm"]

    def insert(self, rows):
        self.inserts += 1
        if self.plan_dir:
            self.receipt_before_insert = bool(glob.glob(os.path.join(self.plan_dir, "applied_*.json")))
        out = []
        for r in rows:
            if any(x["course_id"] == r["course_id"] and x["field"] == r["field"] for x in self.rows):
                continue
            self.rows.append(dict(r))
            out.append(dict(r))
        return out

    def replace(self, course_id, field, old_value, old_email, body):
        hit = [x for x in self.rows if x["course_id"] == course_id and x["field"] == field
               and x["value"] == old_value and x.get("reviewer_email") == old_email]
        for x in hit:
            x.update(body)
        return [dict(x) for x in hit]

    deleted_with_stamp = None

    def delete(self, row, cohort):
        if row.get("reviewed_at"):
            self.deleted_with_stamp = (self.deleted_with_stamp or []) + [row["reviewed_at"]]
        hit = [x for x in self.rows if x["course_id"] == row["course_id"] and x["field"] == row["field"]
               and x["value"] == row["value"] and x.get("reviewer_email") == cohort
               and (not row.get("reviewed_at") or x.get("reviewed_at") == row["reviewed_at"])]
        self.rows = [x for x in self.rows if x not in hit]
        return hit


def plan_dir(plan=PLAN):
    d = tempfile.mkdtemp()
    with open(os.path.join(d, "plan.json"), "w", encoding="utf-8") as fh:
        json.dump(plan, fh)
    return d


def run(d, mode, rest):
    lines = []
    code = app.run(d, mode, rest, out=lines.append)
    return code, lines


# ── dry run writes nothing and reports each row ──────────────────────────────
d = plan_dir()
r = FakeRest(plan_dir=d)
code, lines = run(d, "dry-run", r)
check("a dry run over an empty table reports 3 to write and writes nothing",
      code == 0 and r.inserts == 0 and any("3 to write" in l for l in lines), lines)
shutil.rmtree(d)

# ── commit writes, receipt first, read back ──────────────────────────────────
d = plan_dir()
r = FakeRest(plan_dir=d)
code, lines = run(d, "commit", r)
rec = json.load(open(glob.glob(os.path.join(d, "applied_*.json"))[0]))
check("commit inserts all three rows under the cohort",
      code == 0 and len(r.rows) == 3 and all(x["reviewer_email"] == PLAN["cohort"] for x in r.rows), lines)
check("the receipt exists before the INSERT", r.receipt_before_insert is True)
check("the receipt records the ruling, the rows and a written read-back",
      rec["ruling"] == "test ruling" and len(rec["inserted"]) == 3 and rec["result"] == "written")
code2, lines2 = run(d, "commit", r)
check("a second commit writes nothing: every row already holds its value",
      code2 == 0 and r.inserts == 1 and any("nothing to write" in l for l in lines2), lines2)

# ── rollback removes only this cohort's rows, still as written ───────────────
r.rows.append({"course_id": P + "Other", "field": "unified_title_override", "value": "Z",
               "reviewer_email": "curator@rccd.edu"})
code, lines = run(d, "rollback", r)
check("rollback removes the three rows and leaves a curator's row",
      code == 0 and len(r.rows) == 1 and r.rows[0]["reviewer_email"] == "curator@rccd.edu", lines)
shutil.rmtree(d)

# ── a curator's different value holds the plan ───────────────────────────────
d = plan_dir()
r = FakeRest([{"course_id": P + "Old A", "field": "unified_title_override", "value": "Curator's A",
               "reviewer_email": "curator@rccd.edu"}], plan_dir=d)
code, lines = run(d, "commit", r)
check("a curator's row with another value holds the whole plan; nothing written",
      code == 1 and r.inserts == 0 and any("REFUSED" in l for l in lines), lines)
code, lines = run(d, "dry-run", r)
check("the dry run names the held row and exits 1",
      code == 1 and any(l.strip().startswith("held") and "Curator's A" in l for l in lines), lines)
shutil.rmtree(d)

# ── a pending merge confirm naming the source holds the row ──────────────────
d = plan_dir()
r = FakeRest([{"course_id": P + "Something", "field": "unified_title_merge_confirm", "value": "Old A",
               "reviewer_email": "curator@rccd.edu"}], plan_dir=d)
code, lines = run(d, "commit", r)
check("a pending merge confirm that targets a plan row's source holds it",
      code == 1 and r.inserts == 0, lines)
shutil.rmtree(d)

# ── a duplicate added between read and write is skipped, not overwritten ─────
d = plan_dir()


class RacingRest(FakeRest):
    def insert(self, rows):
        self.rows.append({"course_id": P + "Old B (X-1)", "field": "unified_title_override",
                          "value": "Racer", "reviewer_email": "curator@rccd.edu"})
        return FakeRest.insert(self, rows)


r = RacingRest(plan_dir=d)
code, lines = run(d, "commit", r)
racer = [x for x in r.rows if x["course_id"] == P + "Old B (X-1)"]
check("a curator's row added between the read and the INSERT wins, and the read-back says so",
      code == 1 and len(racer) == 1 and racer[0]["value"] == "Racer"
      and any("read-back differs" in l for l in lines), lines)
shutil.rmtree(d)

# ── S333: a guarded REPLACE of a curator's row, only where the plan names it ──
U = "_UNCLASSIFIED::"
OSHA = "U.S. Occupational Safety and Health Administration (OSHA)"
RPLAN = {"ruling": "sheet 39 card 2", "cohort": "program-requirements-harvest-s0@bot", "rows": [
    {"course_id": U + "OSHA 30 Raw", "field": "issuing_agency_assignment", "value": OSHA,
     "replaces": {"value": "U.S. Department of Labor", "reviewer_email": "curator@rccd.edu"}},
    {"course_id": P + "OSHA 10-hour X", "field": "training_agency_override", "value": "CTCNC"},
]}
CURATOR_ROW = {"course_id": U + "OSHA 30 Raw", "field": "issuing_agency_assignment",
               "value": "U.S. Department of Labor", "reviewer_email": "curator@rccd.edu",
               "reviewed_at": "2026-07-07T19:37:38Z"}
d = plan_dir(RPLAN)
r = FakeRest([CURATOR_ROW], plan_dir=d)
code, lines = run(d, "dry-run", r)
check("a dry run reports 1 to write and 1 to replace, and writes nothing",
      code == 0 and r.inserts == 0 and any("1 to write, 1 to replace" in l for l in lines)
      and r.rows[0]["value"] == "U.S. Department of Labor", lines)
code, lines = run(d, "commit", r)
rec = json.load(open(glob.glob(os.path.join(d, "applied_*.json"))[0]))
swapped = [x for x in r.rows if x["course_id"] == U + "OSHA 30 Raw"][0]
check("commit replaces the named row under the cohort and inserts the new one",
      code == 0 and swapped["value"] == OSHA and swapped["reviewer_email"] == RPLAN["cohort"]
      and len(r.rows) == 2, lines)
check("the receipt keeps the curator's before-value, reviewer and date",
      rec["replaced"] and rec["replaced"][0]["before"] == {"value": "U.S. Department of Labor",
                                                           "reviewer_email": "curator@rccd.edu",
                                                           "reviewed_at": "2026-07-07T19:37:38Z"}
      and rec["result"] == "written", rec)
code, lines = run(d, "rollback", r)
back = [x for x in r.rows if x["course_id"] == U + "OSHA 30 Raw"]
check("rollback restores the curator's value, reviewer and date, and removes the insert",
      code == 0 and len(r.rows) == 1 and back[0]["value"] == "U.S. Department of Labor"
      and back[0]["reviewer_email"] == "curator@rccd.edu"
      and back[0]["reviewed_at"] == "2026-07-07T19:37:38Z", lines)
shutil.rmtree(d)

d = plan_dir(RPLAN)
r = FakeRest([dict(CURATOR_ROW, value="Something newer")], plan_dir=d)
code, lines = run(d, "commit", r)
check("a replace holds when the curator's row changed since the plan; nothing written",
      code == 1 and r.inserts == 0 and r.rows[0]["value"] == "Something newer", lines)
shutil.rmtree(d)

d = plan_dir(RPLAN)
r = FakeRest([dict(CURATOR_ROW, reviewer_email="someone-else@rccd.edu")], plan_dir=d)
code, lines = run(d, "commit", r)
check("a replace holds when another reviewer holds the row", code == 1 and r.inserts == 0, lines)
shutil.rmtree(d)

d = plan_dir(RPLAN)
r = FakeRest([], plan_dir=d)
code, lines = run(d, "commit", r)
check("a replace holds when the row it names is gone", code == 1 and r.inserts == 0, lines)
shutil.rmtree(d)

for label, mutate in [
    ("an _UNCLASSIFIED:: title assignment", lambda p: p["rows"][0].update(field="unified_title_assignment")),
    ("replaces without a reviewer_email", lambda p: p["rows"][0]["replaces"].pop("reviewer_email")),
    ("replaces naming the new value itself", lambda p: p["rows"][0]["replaces"].update(value=OSHA)),
    ("an agency field outside the CER and unclassified namespaces",
     lambda p: p["rows"][1].update(course_id="ESOL M9267")),
]:
    bad = copy.deepcopy(RPLAN)
    mutate(bad)
    d = plan_dir(bad)
    try:
        app.load_plan(d)
        refused = False
    except SystemExit:
        refused = True
    check("the plan refuses " + label, refused)
    shutil.rmtree(d)

# ── SkyLantern (2026-11-06): a title assignment only in the revise shape ──────
RV = {"ruling": "Sam, in session 2026-11-06", "cohort": "exhibits-s1@bot", "rows": [
    {"course_id": U + "NASM Raw", "field": "unified_title_assignment", "value": "NASM CPT",
     "replaces": {"value": "Personal Trainer Instructor", "reviewer_email": "curator@rccd.edu"}},
    {"course_id": U + "NASM Raw", "field": "unified_title_supersedes", "value": "Personal Trainer Instructor"},
]}
d = plan_dir(RV)
try:
    app.load_plan(d); ok = True
except SystemExit as e:
    ok = str(e)
check("the plan takes a title assignment as a replace beside unified_title_supersedes", ok is True, ok)
LIVE = {"course_id": U + "NASM Raw", "field": "unified_title_assignment", "value": "Personal Trainer Instructor",
        "reviewer_email": "curator@rccd.edu", "reviewed_at": "2026-10-31T16:37:41Z"}
r = FakeRest([LIVE], plan_dir=d)
code, lines = run(d, "commit", r)
moved = {x["field"]: x for x in r.rows if x["course_id"] == U + "NASM Raw"}
check("commit replaces the assignment under the cohort and inserts the supersedes beside it",
      code == 0 and moved["unified_title_assignment"]["value"] == "NASM CPT"
      and moved["unified_title_assignment"]["reviewer_email"] == "exhibits-s1@bot"
      and moved["unified_title_supersedes"]["value"] == "Personal Trainer Instructor", lines)
code, lines = run(d, "rollback", r)
back = [x for x in r.rows if x["course_id"] == U + "NASM Raw"]
check("rollback puts the person's assignment back and removes the supersedes",
      code == 0 and len(back) == 1 and back[0]["value"] == "Personal Trainer Instructor"
      and back[0]["reviewer_email"] == "curator@rccd.edu", lines)
shutil.rmtree(d)
for label, mutate in [
    ("a title assignment that replaces nothing", lambda p: p["rows"][0].pop("replaces")),
    ("a title assignment whose supersedes names another title", lambda p: p["rows"][1].update(value="Something else")),
    ("a title assignment with no supersedes beside it", lambda p: p["rows"].pop(1)),
    ("a supersedes with no assignment", lambda p: p["rows"].pop(0)),
]:
    bad = copy.deepcopy(RV)
    mutate(bad)
    d = plan_dir(bad)
    try:
        app.load_plan(d)
        refused = False
    except SystemExit:
        refused = True
    check("the plan refuses " + label, refused)
    shutil.rmtree(d)

# ── the plan is validated before anything is read ────────────────────────────
for label, mutate in [
    ("a cohort that is not <lane>-s<N>@bot", lambda p: p.update(cohort="curator@rccd.edu")),
    ("a course_id outside the CER namespace", lambda p: p["rows"][0].update(course_id="ESOL M9267")),
    ("a field other than the title fields", lambda p: p["rows"][0].update(field="merge_into")),
    ("a merge confirm naming a different target than its override",
     lambda p: p["rows"][1].update(value="Something else")),
    ("an empty value", lambda p: p["rows"][2].update(value=" ")),
]:
    bad = copy.deepcopy(PLAN)
    mutate(bad)
    d = plan_dir(bad)
    try:
        app.load_plan(d)
        refused = False
    except SystemExit:
        refused = True
    check("the plan refuses " + label, refused)
    shutil.rmtree(d)

# ── a retire is a guarded DELETE of a named curator row; rollback puts it back ──
SAM = "curator@rccd.edu"
RPLAN = {"ruling": "retire ruling", "cohort": "exhibits-s0@bot", "rows": [],
         "ruling_allows_retire_of_saved_rows": "test: Sam's 1 yes on his spent overrides", "retires": [
    {"course_id": P + "Spanish 1", "field": "unified_title_override", "value": "Elementary Spanish I",
     "reviewer_email": SAM},
    {"course_id": P + "Spanish 1", "field": "unified_title_merge_confirm", "value": "Elementary Spanish I",
     "reviewer_email": SAM},
]}
SP = [{"course_id": P + "Spanish 1", "field": "unified_title_override", "value": "Elementary Spanish I",
       "reviewer_email": SAM, "reviewed_at": "2026-10-27T12:29:38Z"},
      {"course_id": P + "Spanish 1", "field": "unified_title_merge_confirm", "value": "Elementary Spanish I",
       "reviewer_email": SAM, "reviewed_at": "2026-10-27T12:29:38Z"},
      {"course_id": P + "Spanish 1", "field": "issuing_agency_override", "value": "California Community Colleges",
       "reviewer_email": "ccc-bulk-s108@bot"}]
d = plan_dir(RPLAN)
r = FakeRest(SP, plan_dir=d)
code, lines = run(d, "dry-run", r)
check("a dry run reports 2 to retire and removes nothing",
      code == 0 and len(r.rows) == 3 and any("2 to retire" in l for l in lines), lines)
code, lines = run(d, "commit", r)
rec = json.load(open(glob.glob(os.path.join(d, "applied_*.json"))[0]))
check("commit removes exactly the two named rows; the row it did not name stays",
      code == 0 and len(r.rows) == 1 and r.rows[0]["field"] == "issuing_agency_override", lines)
check("the receipt keeps each retired row whole, reviewer and date included",
      len(rec["retired"]) == 2 and all(x["before"]["reviewer_email"] == SAM
                                       and x["before"]["reviewed_at"] == "2026-10-27T12:29:38Z"
                                       for x in rec["retired"]) and rec["result"] == "written")
code, lines = run(d, "commit", r)
check("a second commit finds them already retired and writes nothing",
      code == 0 and any("nothing to write" in l for l in lines), lines)
code, lines = run(d, "rollback", r)
back = [x for x in r.rows if x["reviewer_email"] == SAM]
check("rollback reinstates both rows with the curator's reviewer and date",
      code == 0 and len(back) == 2 and all(x["reviewed_at"] == "2026-10-27T12:29:38Z" for x in back), lines)
shutil.rmtree(d)

d = plan_dir(RPLAN)
r = FakeRest([dict(SP[0], value="Spanish I, revised"), SP[1]], plan_dir=d)
code, lines = run(d, "commit", r)
check("a retire holds when the curator's row changed since the ruling; nothing removed",
      code == 1 and len(r.rows) == 2 and any("REFUSED" in l for l in lines), lines)
shutil.rmtree(d)

d = plan_dir(RPLAN)
r = FakeRest(SP, plan_dir=d)
run(d, "commit", r)
r.rows.append(dict(SP[0], value="Spanish I, newer", reviewer_email="other@rccd.edu"))
code, lines = run(d, "rollback", r)
check("rollback leaves a row a curator wrote since in place of the retired one",
      any(x["value"] == "Spanish I, newer" for x in r.rows)
      and not any(x["value"] == "Elementary Spanish I" and x["field"] == "unified_title_override" for x in r.rows)
      and any("1 taken since" in l for l in lines), lines)
shutil.rmtree(d)

for label, mutate in [
    ("a retire with no reviewer_email", lambda p: p["retires"][0].pop("reviewer_email")),
    ("a retire of the cohort's own row", lambda p: p["retires"][0].update(reviewer_email="exhibits-s0@bot")),
    ("a retire outside the CER namespace", lambda p: p["retires"][0].update(course_id="ESOL M9267")),
    ("a row both written and retired", lambda p: p["rows"].append(
        {"course_id": P + "Spanish 1", "field": "unified_title_override", "value": "X"})),
    ("a plan with no rows and no retires", lambda p: p.update(retires=[])),
]:
    bad = copy.deepcopy(RPLAN)
    mutate(bad)
    d = plan_dir(bad)
    try:
        app.load_plan(d)
        refused = False
    except SystemExit:
        refused = True
    check("the plan refuses " + label, refused)
    shutil.rmtree(d)

# ── a guard on the save time: a person who saved the same value again has saved it again (S638) ──
GPLAN = copy.deepcopy(RPLAN)
GPLAN["retires"][0].update(reviewed_at="2026-10-27T12:29:38+00", because="the fold's source is empty")
d = plan_dir(GPLAN)
r = FakeRest(SP, plan_dir=d)
code, lines = run(d, "commit", r)
rec = json.load(open(glob.glob(os.path.join(d, "applied_*.json"))[0]))
check("a retire naming its save time matches that instant in another spelling (+00 against Z) and goes",
      code == 0 and len(r.rows) == 1, lines)
check("the receipt carries the retire's because beside the whole row",
      rec["retired"][0]["because"] == "the fold's source is empty" and rec["retired"][0]["before"]["reviewed_at"]
      == "2026-10-27T12:29:38Z", rec.get("retired"))
check("the DELETE itself names the save time, so a save between the read and the write survives it",
      r.deleted_with_stamp == ["2026-10-27T12:29:38Z"], r.deleted_with_stamp)
code, lines = run(d, "rollback", r)
check("rollback reinstates a guarded retire", code == 0 and len([x for x in r.rows if x["reviewer_email"] == SAM]) == 2)
shutil.rmtree(d)
d = plan_dir(GPLAN)
r = FakeRest([dict(SP[0], reviewed_at="2026-11-11T09:00:00Z"), SP[1], SP[2]], plan_dir=d)
code, lines = run(d, "commit", r)
check("a retire naming its save time holds when the same value was saved again later; nothing removed",
      code == 1 and len(r.rows) == 3 and any("saved again" in l for l in lines), lines)
shutil.rmtree(d)
MK = {"ruling": "r", "cohort": "exhibits-s0@bot", "rows": [], "retires": [
    {"course_id": P + "Spanish 1", "field": "reviewed_marker", "value": "1", "reviewer_email": "map@rccd.edu",
     "reviewed_at": "2026-07-10T14:07:19.539922", "because": "the title is empty"}]}
d = plan_dir(MK)
r = FakeRest([{"course_id": P + "Spanish 1", "field": "reviewed_marker", "value": "1", "reviewer_email": "map@rccd.edu",
               "reviewed_at": "2026-07-10T14:07:19.539922+00:00"}], plan_dir=d)
code, lines = run(d, "commit", r)
check("a title's reviewed_marker may be retired (a naive stamp reads as UTC), and comes back on rollback",
      code == 0 and r.rows == [] and run(d, "rollback", r)[0] == 0 and len(r.rows) == 1, lines)
shutil.rmtree(d)
U = "_UNCLASSIFIED::"
SPL ={"ruling": "r", "cohort": "exhibits-s0@bot", "rows": [
    {"course_id": U + "IC-Brakes", "field": "unified_title_assignment", "value": "Brakes (ASE A5)",
     "replaces": {"value": "Brake Course", "reviewer_email": SAM, "reviewed_at": "2026-10-31T18:52:59.978032+00:00"}},
    {"course_id": U + "IC-Brakes", "field": "unified_title_supersedes", "value": "Brake Course"}]}
d = plan_dir(SPL)
r = FakeRest([{"course_id": U + "IC-Brakes", "field": "unified_title_assignment", "value": "Brake Course",
               "reviewer_email": SAM, "reviewed_at": "2026-11-01T00:00:00+00:00"}], plan_dir=d)
code, lines = run(d, "dry-run", r)
check("a replace naming its save time holds when the person saved that value again", code == 1
      and any("saved again" in l for l in lines), lines)
shutil.rmtree(d)

# ── an assignment over an unreviewed machine draft (S638): insert-only, held unless the draft still stands ──
tmp = tempfile.mkdtemp()
app.UT_PATH = os.path.join(tmp, "unified_titles.json")
UT = {"Brakes": {"unified_title": "ASE A5 — Brakes", "classified_by": "a batch classify", "reviewed_by": None},
      "Brakes ": {"unified_title": "ASE A5 — Brakes", "classified_by": "a batch classify", "reviewed_by": None},
      "Person Placed": {"unified_title": "X", "classified_by": "curator (CER unclassified-triage)",
                        "reviewed_by": SAM}}
json.dump(UT, open(app.UT_PATH, "w"))
MPL = {"ruling": "r", "cohort": "exhibits-s0@bot", "rows": [
    {"course_id": U + "Brakes", "field": "unified_title_assignment", "value": "Brakes (ASE A5 standards)",
     "over_machine_draft": "ASE A5 — Brakes"}]}
d = plan_dir(MPL)
r = FakeRest([], plan_dir=d)
code, lines = run(d, "commit", r)
check("an assignment over a machine draft writes one row under the cohort, both whitespace twins unreviewed",
      code == 0 and r.rows == [{"course_id": U + "Brakes", "field": "unified_title_assignment",
                                "value": "Brakes (ASE A5 standards)", "reviewer_email": "exhibits-s0@bot"}], lines)
code, lines = run(d, "rollback", r)
check("rollback removes it by the cohort", code == 0 and r.rows == [], lines)
shutil.rmtree(d)
for label, ut_edit in [("a person reviewed it since", lambda u: u["Brakes"].update(reviewed_by=SAM)),
                       ("the draft moved to another title", lambda u: u["Brakes "].update(unified_title="Other")),
                       ("no entry holds it", lambda u: (u.pop("Brakes"), u.pop("Brakes ")))]:
    u = copy.deepcopy(UT)
    ut_edit(u)
    json.dump(u, open(app.UT_PATH, "w"))
    d = plan_dir(MPL)
    r = FakeRest([], plan_dir=d)
    code, lines = run(d, "commit", r)
    check("an assignment over a machine draft holds when " + label, code == 1 and r.rows == [], lines)
    shutil.rmtree(d)
# The nightly AI-checked stamp is a machine's mark, so a plan may write over it (Sam, 2026-12-23); an earlier cohort's
# save is not, and still holds.
STAMP = {"reviewed_by": "exhibit-ai-checked-d13@bot", "reviewed_at": "2026-12-17", "review_kind": "ai_checked"}
for label, edit, want in [
    ("writes when both twins carry only the AI-checked stamp", dict(STAMP), 0),
    ("holds when an earlier cohort placed it", {"reviewed_by": "sam-rulings-s749@bot", "reviewed_at": "2026-12-01"}, 1),
    ("holds when a person took the stamp over", {"reviewed_by": SAM, "reviewed_at": "2026-12-18"}, 1)]:
    u = copy.deepcopy(UT)
    for k in ("Brakes", "Brakes "):
        u[k].update(edit)
    json.dump(u, open(app.UT_PATH, "w"))
    d = plan_dir(MPL)
    r = FakeRest([], plan_dir=d)
    code, lines = run(d, "commit", r)
    check("an assignment over a machine draft " + label, code == want and len(r.rows) == 1 - want, lines)
    shutil.rmtree(d)
json.dump(UT, open(app.UT_PATH, "w"))
for label, mutate in [
    ("a machine-draft assignment that also replaces a row",
     lambda p: p["rows"][0].update(replaces={"value": "Y", "reviewer_email": SAM})),
    ("a machine-draft assignment naming no draft", lambda p: p["rows"][0].update(over_machine_draft="")),
    ("a machine-draft assignment beside a supersedes",
     lambda p: p["rows"].append({"course_id": U + "Brakes", "field": "unified_title_supersedes", "value": "Z"})),
    ("a reviewed_marker written rather than retired",
     lambda p: p["rows"].append({"course_id": P + "Spanish 1", "field": "reviewed_marker", "value": "1"})),
    ("a retire whose reviewed_at is not a time",lambda p: p.update(retires=[dict(RPLAN["retires"][0], reviewed_at="soon")])),
]:
    bad = copy.deepcopy(MPL)
    mutate(bad)
    d = plan_dir(bad)
    try:
        app.load_plan(d)
        refused = False
    except SystemExit:
        refused = True
    check("the plan refuses " + label, refused)
    shutil.rmtree(d)
shutil.rmtree(tmp)
app.UT_PATH = os.path.join(ROOT, "kb", "unified_titles.json")

# ── a reinstate puts back exactly the row an earlier receipt retired; rollback takes exactly it back ──
# Sky and COBIx, 2026-11-11 (#3110): a plan never retires a person's saved row on an emptied title; readers ignore
# it. The S638 plans had retired Sam's rows; kb/cer_decisions_out/2026-11-11-4 restores them through this path.
tmp = tempfile.mkdtemp()
real_repo, real_root = app.REPO, app.RECEIPT_ROOT
app.REPO, app.RECEIPT_ROOT = tmp, os.path.join(tmp, "kb", "cer_decisions_out")
os.makedirs(os.path.join(app.RECEIPT_ROOT, "2026-11-11"))
HAC = P + "Heating and Air Conditioning"
SAMROW = {"course_id": HAC, "field": "issuing_agency_override", "value": "California Community College Chancellor's Office",
          "reviewer_email": "slee@cccco.edu", "reviewed_at": "2026-11-11T15:47:58.805608+00:00"}
OVR = {"course_id": HAC, "field": "unified_title_override", "value": "Heating and Air Conditioning (ASE A7 standards)",
       "reviewer_email": "slee@cccco.edu", "reviewed_at": "2026-11-11T15:26:55.029+00:00"}
MARK = {"course_id": HAC, "field": "reviewed_marker", "value": "1", "reviewer_email": "map@rccd.edu",
        "reviewed_at": "2026-07-10T14:07:19.539922+00:00"}
RCPT = "kb/cer_decisions_out/2026-11-11/applied_2026-11-11T22-13-10Z.json"
with open(os.path.join(tmp, RCPT), "w", encoding="utf-8") as fh:
    json.dump({"retired": [{"course_id": x["course_id"], "field": x["field"], "value": x["value"],
                            "before": dict({k: x[k] for k in ("value", "reviewer_email", "reviewed_at")},
                                           validated_at=None, validated_by=None)} for x in (SAMROW, OVR, MARK)]}, fh)


def back_plan(*rows, **extra):
    return dict({"ruling": "restore ruling", "cohort": "cer-s639@bot", "rows": [],
                 "reinstates": [dict(x, from_receipt=RCPT) for x in rows]}, **extra)


UTP = os.path.join(tmp, "ut.json")
with open(UTP, "w", encoding="utf-8") as fh:
    json.dump({"MIL7": {"unified_title": "Military Tactical Wheeled Vehicle (ASE MIL7)"}}, fh)
app.UT_PATH = UTP
d = plan_dir(back_plan(SAMROW, OVR))
r = FakeRest([{"course_id": P + "Other", "field": "unified_title_override", "value": "Z",
               "reviewer_email": "curator@rccd.edu", "reviewed_at": "2026-11-01T00:00:00Z"}], plan_dir=d)
code, lines = run(d, "dry-run", r)
check("a reinstate dry run reports 2 to reinstate and writes nothing",
      code == 0 and r.inserts == 0 and any("2 to reinstate, 0 already reinstated" in l for l in lines), lines)
code, lines = run(d, "commit", r)
rec = json.load(open(glob.glob(os.path.join(d, "applied_*.json"))[0]))
got = {(x["field"], x["reviewer_email"], x["reviewed_at"]) for x in r.rows if x["course_id"] == HAC}
check("commit puts both rows back under the person's own reviewer and stamp, never the cohort",
      code == 0 and got == {(SAMROW["field"], "slee@cccco.edu", SAMROW["reviewed_at"]),
                            (OVR["field"], "slee@cccco.edu", OVR["reviewed_at"])}, lines)
check("the receipt names what it put back, written before the insert, and reads back settled",
      len(rec["put_back"]) == 2 and rec["result"] == "written" and r.receipt_before_insert is True
      and all(x["from_receipt"] == RCPT for x in rec["reinstates"]), rec.get("result"))
code, lines = run(d, "commit", r)
check("a second commit finds them reinstated and writes nothing",
      code == 0 and any("nothing to write" in l for l in lines), lines)
# Sam saves the override again after the restore: the undo leaves his new save.
for x in r.rows:
    if x["course_id"] == HAC and x["field"] == "unified_title_override":
        x["reviewed_at"] = "2026-11-12T09:00:00+00:00"
code, lines = run(d, "rollback", r)
left = {(x["field"], x["reviewed_at"]) for x in r.rows if x["course_id"] == HAC}
check("rollback deletes exactly the reinstated row still as put back, and leaves a person's later save",
      code == 0 and left == {("unified_title_override", "2026-11-12T09:00:00+00:00")}
      and any("1 reinstated rows removed again, 1 saved again since and left" in l for l in lines), lines)
check("rollback leaves every other row", any(x["course_id"] == P + "Other" for x in r.rows))
shutil.rmtree(d)

d = plan_dir(back_plan(SAMROW))
r = FakeRest([dict(SAMROW, value="National Institute for Automotive Service Excellence (ASE)",
                   reviewed_at="2026-11-12T08:00:00Z")], plan_dir=d)
code, lines = run(d, "commit", r)
check("a row written since holds the reinstate; nothing written",
      code == 1 and r.inserts == 0 and any("REFUSED" in l for l in lines), lines)
shutil.rmtree(d)

with open(UTP, "w", encoding="utf-8") as fh:
    json.dump({"HVAC NC": {"unified_title": "Heating and Air Conditioning"}}, fh)
d = plan_dir(back_plan(dict(SAMROW, while_emptied=True)))
r = FakeRest(plan_dir=d)
code, lines = run(d, "commit", r)
check("while_emptied holds the reinstate while a raw still maps to the title",
      code == 1 and r.inserts == 0 and any("still holds an exhibit" in l for l in lines), lines)
shutil.rmtree(d)

for label, mutate in [
    ("a reinstate whose value differs from its receipt", lambda p: p["reinstates"][0].update(value="Something else")),
    ("a reinstate under another reviewer", lambda p: p["reinstates"][0].update(reviewer_email="someone@rccd.edu")),
    ("a reinstate with another stamp", lambda p: p["reinstates"][0].update(reviewed_at="2026-11-11T15:48:00Z")),
    ("a reinstate of a row the receipt did not retire", lambda p: p["reinstates"][0].update(field="training_agency_override")),
    ("a reinstate naming a receipt outside the plans", lambda p: p["reinstates"][0].update(from_receipt="kb/x.json")),
    ("a reinstate under the cohort's own name", lambda p: p["reinstates"][0].update(reviewer_email="cer-s639@bot")),
    ("a reinstate with no stamp", lambda p: p["reinstates"][0].pop("reviewed_at")),
]:
    bad = copy.deepcopy(back_plan(SAMROW))
    mutate(bad)
    d = plan_dir(bad)
    try:
        app.load_plan(d)
        refused = False
    except SystemExit:
        refused = True
    check("the plan refuses " + label, refused)
    shutil.rmtree(d)
d = plan_dir(back_plan(SAMROW, MARK))
try:
    app.load_plan(d)
    ok = True
except SystemExit as e:
    ok = str(e)
check("a reviewed_marker the receipt kept may be reinstated too (the plan decides which)", ok is True, ok)
shutil.rmtree(d)
app.REPO, app.RECEIPT_ROOT = real_repo, real_root
app.UT_PATH = os.path.join(ROOT, "kb", "unified_titles.json")
shutil.rmtree(tmp)

# ── the committed restore puts back every person's row the S638 plans retired, markers aside ──
REST = os.path.join(ROOT, "kb", "cer_decisions_out", "2026-11-11-4")
retired = []
for ph in ("2026-11-11", "2026-11-11-2"):
    for p in glob.glob(os.path.join(ROOT, "kb", "cer_decisions_out", ph, "applied_*.json")):
        retired += json.load(open(p, encoding="utf-8")).get("retired") or []
want = {(x["course_id"], x["field"]) for x in retired if x["field"] != "reviewed_marker"}
restore = app.load_plan(REST)
have = {(x["course_id"], x["field"]) for x in restore["reinstates"]}
check("the restore names every retired row but the reviewed_marker ticks (13), and only those",
      have == want and len(have) == 13, sorted(want ^ have))
check("the restore carries all 12 of Sam's slee@cccco.edu rows",
      sum(x["reviewer_email"] == "slee@cccco.edu" for x in restore["reinstates"]) == 12)
check("every restore entry waits for its title to hold no exhibit",
      all(x.get("while_emptied") is True for x in restore["reinstates"]))

# ── a plan not yet applied retires no person's saved row but a reviewed_marker tick ──
for p in glob.glob(os.path.join(ROOT, "kb", "cer_decisions_out", "*", "plan.json")):
    if glob.glob(os.path.join(os.path.dirname(p), "applied_*.json")):
        continue  # applied history; its receipt is the record
    pl = json.load(open(p, encoding="utf-8"))
    bad = [x for x in pl.get("retires") or [] if x.get("field") != "reviewed_marker"
           and not str(x.get("reviewer_email", "")).endswith("@bot")]
    check("%s retires no person's saved row but a reviewed_marker" % os.path.relpath(p, ROOT), not bad, bad)

# ── load_plan itself refuses a retire of a person's saved row, unless the plan names the ruling (#3110) ──
for ph in ("2026-11-11", "2026-11-11-2"):
    try:
        app.load_plan(os.path.join(ROOT, "kb", "cer_decisions_out", ph))
        refused = False
    except SystemExit as e:
        refused = "reviewed_marker" in str(e)
    check("load_plan refuses %s's retires of Sam's rows outside a rollback" % ph, refused)
    check("%s still loads for its rollback" % ph,
          bool(app.load_plan(os.path.join(ROOT, "kb", "cer_decisions_out", ph), history=True)["retires"]))
d = plan_dir(dict(RPLAN, ruling_allows_retire_of_saved_rows=""))
try:
    app.load_plan(d)
    refused = False
except SystemExit:
    refused = True
check("a blank ruling_allows_retire_of_saved_rows allows nothing", refused)
shutil.rmtree(d)

# ── the committed plans are valid ones ───────────────────────────────────────
plans = glob.glob(os.path.join(ROOT, "kb", "cer_decisions_out", "*", "plan.json"))
check("a committed plan exists", bool(plans))
for p in plans:
    name = os.path.relpath(p, ROOT)
    applied = bool(glob.glob(os.path.join(os.path.dirname(p), "applied_*.json")))
    try:  # an applied plan is history: it loads for its rollback even where a later rule refuses it
        pl = app.load_plan(os.path.dirname(p), history=applied)
        ok = bool(pl["ruling"]) and pl["cohort"].endswith("@bot")
    except SystemExit as e:
        ok, pl = False, str(e)
    check("%s loads: ruling, a bot cohort, CER and unclassified rows only" % name, ok, pl)

# ── every committed plan sits in a directory cer-decision-apply.yml accepts ───
# Run 43104136989 (S638, 2026-11-11) failed at the workflow's input check: three plans were committed under
# "<date>-s638..." names its `case "$PLAN_DIR"` pattern rejects. The patterns are read from the workflow itself.
import fnmatch  # noqa: E402
import re  # noqa: E402
with open(os.path.join(ROOT, ".github", "workflows", "cer-decision-apply.yml"), encoding="utf-8") as fh:
    wf = fh.read()
m = re.search(r'case "\$PLAN_DIR" in\s*\n\s*([^\n]+?)\)\s*;;', wf)
patterns = m.group(1).split("|") if m else []
check("the workflow's plan_dir case pattern is found", bool(patterns))
for p in plans:
    rel = os.path.relpath(os.path.dirname(p), ROOT).replace(os.sep, "/")
    check("%s is a plan_dir the workflow accepts" % rel,
          any(fnmatch.fnmatchcase(rel, pat.strip()) for pat in patterns), patterns)

passed = 0
for name, ok, why in results:
    print(f"{'  ok' if ok else 'FAIL'}  {name}" + ("" if ok else f"  — {why}"))
    passed += ok
print(f"\n{passed}/{len(results)} checks passed")
sys.exit(0 if passed == len(results) else 1)
