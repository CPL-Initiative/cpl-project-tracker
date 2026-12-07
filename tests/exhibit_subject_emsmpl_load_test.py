#!/usr/bin/env python3
"""The Dec 7 emergency-preparedness and sheet metal/plumbing exhibit subject corrections
(kb/_exhibit_common_subjects_load.py --filing emergency_smpl_2026-12-07; Sam, Dec 7 2026 6:42 AM PT, Exhibits chat,
"yes, file both").

What has to stay true:
  - emergency_prep.csv: 36 rows, 18 primary changes (14 FIRE to HLMS, 2 PUBS to HLMS, 1 CRIM to HLMS, G1346 BIOL to
    FIRE), every one marked as overwriting a person's save and none Sam's pick; FEMA IS-200's two groups are one title;
  - smpl.csv: 32 rows, 30 primary changes (20 to PLMB, 10 to SMTL); 29 overwrite a person's save only, and UA Local 342
    Plumbers and Pipefitters Apprenticeship Work Experience (no group_id) overwrites Sam's own pick, WEXP to PLMB;
  - 18 + 30 = 48 primary changes, 47 titles, 94 rows, the declared ceiling; every new_code is a current Pick List code;
  - primaries only: only subj_override and subj_source are written, never a cross-reference, a stay/hold row or a
    cross-reference-only row (G2388, G0773);
  - the order: mode=on refuses until a committed receipt shows the dec7_2026-12-07 filing (#4299) wrote the Local 342
    WEXP; then this filing overwrites it, marked as Sam's earlier pick, and the undo puts WEXP back;
  - against the freshest committed state (tests/fixtures/exhibit_emsmpl_committed_state.json), G2361 reads HVAC (the
    Dec 6 correction from AUTB), and the plan's updates, inserts and skips are pinned.
Run from the repo root: python3 tests/exhibit_subject_emsmpl_load_test.py
"""
import copy
import csv
import json
import os
import sys
import tempfile
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _exhibit_common_subjects_load as L  # noqa: E402

fails = []
count = [0]


def check(msg, cond, detail=None):
    count[0] += 1
    print(("ok   " if cond else "FAIL ") + msg + ("" if cond or detail is None else " (%s)" % (detail,)))
    if not cond:
        fails.append(msg)


def _refuses(fn):
    try:
        fn()
    except SystemExit as e:
        return str(e)
    return ""


class FakeCuration:
    def __init__(self, rows=()):
        self.rows = {(r["course_id"], r["field"]): dict(r) for r in rows}

    def subjects(self):
        out = {}
        for (cid, f), r in self.rows.items():
            if cid.startswith(L.KEY_PREFIX):
                out.setdefault(cid[len(L.KEY_PREFIX):], {})[f] = dict(r)
        return out

    def _match(self, k, guard):
        r = self.rows.get(k)
        return r is not None and all(r.get(g) == v for g, v in guard.items())

    def insert(self, rows):
        got = []
        for r in rows:
            k = (r["course_id"], r["field"])
            if k not in self.rows:
                self.rows[k] = dict(r, reviewed_at="2026-12-07T16:00:00+00:00")
                got.append(dict(r))
        return got

    def patch(self, cid, field, guard, values):
        if not self._match((cid, field), guard):
            return []
        self.rows[(cid, field)].update(values)
        return [dict(self.rows[(cid, field)])]

    def delete(self, cid, field, guard):
        if not self._match((cid, field), guard):
            return []
        return [self.rows.pop((cid, field))]


class FakeStorage:
    def __init__(self):
        self.objects = {}

    def put(self, obj, data):
        if obj in self.objects:
            return "exists"
        self.objects[obj] = data
        return "stored"

    def get(self, obj):
        return self.objects[obj]


def rows_of(path):
    with open(path, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


EM = rows_of(dict(L.EMSMPL_FILES)["emergency"])
SM = rows_of(dict(L.EMSMPL_FILES)["smpl"])
EMC = [r for r in EM if r["current_code"] != r["new_code"]]
SMC = [r for r in SM if r["current_code"] != r["new_code"]]
PICK = L.current_pick_list()
L342 = L.EMSMPL_LOCAL342

# ── the files ───────────────────────────────────────────────────────────────
check("emergency prep: 36 rows, 18 primary changes", len(EM) == 36 and len(EMC) == 18, (len(EM), len(EMC)))
check("emergency prep: 14 FIRE to HLMS, 2 PUBS to HLMS, 1 CRIM to HLMS, G1346 BIOL to FIRE",
      Counter((r["current_code"], r["new_code"]) for r in EMC)
      == Counter({("FIRE", "HLMS"): 14, ("PUBS", "HLMS"): 2, ("CRIM", "HLMS"): 1, ("BIOL", "FIRE"): 1})
      and [r["group_id"] for r in EMC if r["new_code"] == "FIRE"] == ["G1346"])
check("emergency prep: all 18 overwrite a person's save, none Sam's pick",
      all(r["overwrites_person_save"] == "yes" and r["overwrites_sam_pick"] == "no" for r in EMC))
check("emergency prep: the 18 stay/hold rows keep their code (G1023 and G1024 PUBS among them)",
      len([r for r in EM if r["current_code"] == r["new_code"]]) == 18
      and {r["group_id"] for r in EM if r["current_code"] == r["new_code"] == "PUBS"} == {"G1023", "G1024"})
check("smpl: 32 rows, 30 primary changes, 20 to PLMB and 10 to SMTL",
      len(SM) == 32 and len(SMC) == 30 and Counter(r["new_code"] for r in SMC) == Counter({"PLMB": 20, "SMTL": 10}))
check("smpl: G2388 and G0773 are cross-reference-only and keep AUTB and CBIT",
      sorted((r["group_id"], r["new_code"]) for r in SM if r["current_code"] == r["new_code"]) == [("G0773", "CBIT"), ("G2388", "AUTB")])
check("smpl: 29 overwrite a person's save only; the Local 342 Work Experience title overwrites Sam's pick, WEXP to PLMB",
      len([r for r in SMC if r["overwrites_sam_pick"] == "no" and r["overwrites_person_save"] == "yes"]) == 29
      and [(r["group_id"], r["title"], r["current_code"], r["new_code"]) for r in SMC if r["overwrites_sam_pick"] == "yes"]
      == [("", L342, "WEXP", "PLMB")])
check("every new_code is a current Pick List code (HLMS shown again: a filing picks it)",
      not ({r["new_code"] for r in EMC + SMC} - PICK) and "HLMS" in PICK)

T = L.read_emsmpl()
check("48 primary changes make 47 titles (FEMA IS-200's G1113 and G1114 are one title)",
      len(EMC) + len(SMC) == 48 and len(T) == 47
      and [x["group_ids"] for x in T if x["title"].startswith("FEMA IS-200")] == [["G1113", "G1114"]])
check("the ceiling is 94 rows, two fields a title", L.EMSMPL_MAX_ROWS == 94)
check("no stay/hold or cross-reference-only row becomes a target",
      not ({(r["group_id"], r["title"]) for r in EM + SM if r["current_code"] == r["new_code"]}
           & {(g, x["title"]) for x in T for g in x["group_ids"]}))
check("the overwrite marks: 46 a person's save, 1 Sam's earlier pick (Local 342)",
      Counter(x["overwrites"].split(" (")[0] for x in T) == Counter({"a person's save": 46, "Sam's earlier pick": 1})
      and [x["title"] for x in T if x["overwrites"].startswith("Sam's earlier pick")] == [L342]
      and "5:49 AM PT WEXP" in [x for x in T if x["title"] == L342][0]["overwrites"])

# ── the offline plan: primaries only ────────────────────────────────────────
P0 = L.emsmpl_plan(T)
fields = {r["field"] for o in P0["ops"] for r in o["rows"]}
check("primaries only: subj_override and subj_source, never cross_ref_subjects", fields == {L.FIELD_SUBJ, L.FIELD_SOURCE})
check("the offline plan is 94 rows under one cohort",
      sum(len(o["rows"]) for o in P0["ops"]) == 94 and {r["reviewer_email"] for o in P0["ops"] for r in o["rows"]}
      == {L.EMSMPL_COHORT})
src = open(os.path.join(ROOT, "kb", "_exhibit_common_subjects_load.py"), encoding="utf-8").read()
sec = src[src.index("# ── the Dec 7 emergency-preparedness"):]
check("the filing's code never reads the cross_ref_codes column", "cross_ref_codes\"]" not in sec and "[\"cross_ref_codes" not in sec)

# ── the freshest committed state ────────────────────────────────────────────
FX = json.load(open(os.path.join(ROOT, "tests", "fixtures", "exhibit_emsmpl_committed_state.json"), encoding="utf-8"))
g2361 = [x["title"] for x in T if x["group_ids"] == ["G2361"]][0]
check("G2361 reads HVAC in the committed state, the Dec 6 correction from AUTB",
      FX["live"][g2361]["subj_override"]["value"] == "HVAC"
      and FX["provenance"][g2361]["file"] == "saved_2026-12-07T00-41-06Z.json")
P = L.emsmpl_plan(T, FX["live"], FX["catalog"])
C = L.emsmpl_counts(P)
skip = sorted(s["title"] for s in P["skipped"])
check("against the committed state: 42 titles written (29 updates, 13 inserts), 84 rows, 5 skipped",
      len(P["ops"]) == 42 and Counter(o["action"] for o in P["ops"]) == Counter({"update": 29, "insert": 13})
      and C["rows"] == 84, C)
check("the 5 skipped: three FIRE titles and G1346 (Catalog ENVS) with no committed subj_override, and Local 342 "
      "before #4299 loads its WEXP",
      skip == sorted(["FEMA IS-700 Introduction to National Incident Management System (NIMS)",
                      "ICS 100: Introduction to the Incident Command System",
                      "NWCG S-339: Division/Group Supervisor (All-Risk)",
                      "Hazardous Materials First Responder Operational: Decontamination", L342]), skip)

# ── the order: #4299's WEXP first ───────────────────────────────────────────
out_dir = tempfile.mkdtemp()
cur = FakeCuration()
msg = _refuses(lambda: L.run_emsmpl("on", cur=cur, catalog=FX["catalog"], storage=FakeStorage(), out_dir=out_dir,
                                    out=lambda *_: None))
check("mode=on refuses, writing nothing, until a receipt shows dec7_2026-12-07 wrote the Local 342 WEXP",
      "load #4299's filing first" in msg and not cur.rows and not os.listdir(out_dir), msg)
lines = []
L.run_emsmpl("preview", cur=FakeCuration(), catalog=FX["catalog"], out_dir=out_dir, out=lines.append)
check("a preview runs before that and says the order is not met", any("not yet (mode=on refuses)" in s for s in lines))
k342 = L.KEY_PREFIX + L342
dec7 = {"filing": "dec7_2026-12-07", "cohort": "exhibit-subject-dec7-s777@bot", "ops": [{"title": L342, "rows": [
    {"course_id": k342, "field": L.FIELD_SUBJ, "value": "WEXP", "result": "written"}]}]}
L._write_json(os.path.join(out_dir, "saved_2026-12-07T16-00-00Z.json"), dec7)
check("the order check finds #4299's receipt", L.emsmpl_order(out_dir) == "saved_2026-12-07T16-00-00Z.json")

# ── the save and the undo, after #4299's load ───────────────────────────────
PERSON = "a-person@example.org"
start = []
for t, f in FX["live"].items():
    r = f[L.FIELD_SUBJ]
    start.append({"course_id": L.KEY_PREFIX + t, "field": L.FIELD_SUBJ, "value": r["value"],
                  "reviewer_email": r["reviewer_email"] or PERSON, "reviewed_at": "2026-12-06T10:00:00+00:00"})
for t, code in (("FEMA IS-700 Introduction to National Incident Management System (NIMS)", "FIRE"),
                ("Hazardous Materials First Responder Operational: Decontamination", "BIOL")):
    start.append({"course_id": L.KEY_PREFIX + t, "field": L.FIELD_SUBJ, "value": code, "reviewer_email": PERSON,
                  "reviewed_at": "2026-12-06T18:00:00+00:00"})
start += [{"course_id": k342, "field": L.FIELD_SUBJ, "value": "WEXP", "reviewer_email": "exhibit-subject-dec7-s777@bot",
           "reviewed_at": "2026-12-07T16:00:00+00:00"},
          {"course_id": k342, "field": L.FIELD_SOURCE, "value": "Sam, Exhibits subject picks for credentials with no "
           "common subject, Dec 7, 2026", "reviewer_email": "exhibit-subject-dec7-s777@bot",
           "reviewed_at": "2026-12-07T16:00:00+00:00"}]
cur = FakeCuration(start)
original = copy.deepcopy(cur.rows)
st = FakeStorage()
res = L.run_emsmpl("on", cur=cur, catalog=FX["catalog"], storage=st, run_id="8", out_dir=out_dir,
                   index_path=os.path.join(out_dir, "index"), out=lambda *_: None)
rec = json.load(open(res["receipt"], encoding="utf-8"))
op342 = [o for o in rec["ops"] if o["title"] == L342]
check("after #4299's load, Local 342 is an update WEXP to PLMB, marked as Sam's earlier pick, its before-image kept",
      len(op342) == 1 and op342[0]["action"] == "update" and op342[0]["code"] == "PLMB"
      and op342[0]["overwrites"].startswith("Sam's earlier pick") and op342[0]["rows"][0]["before"]["value"] == "WEXP"
      and cur.rows[(k342, L.FIELD_SUBJ)]["value"] == "PLMB")
check("the receipt names the order it followed", rec["after"]["receipt"] == "saved_2026-12-07T16-00-00Z.json"
      and rec["after"]["filing"] == "dec7_2026-12-07")
check("45 titles written, 90 rows; the two titles with no committed or live subject are skipped and listed",
      res["written"] == 90 and len(rec["skipped"]) == 2
      and sorted(s["title"] for s in rec["skipped"]) == ["ICS 100: Introduction to the Incident Command System",
                                                         "NWCG S-339: Division/Group Supervisor (All-Risk)"],
      (res["written"], [s["title"] for s in rec["skipped"]]))
check("every update's receipt row keeps its old value and its overwrite mark",
      all(o["rows"][0]["before"]["value"] == o["current_code"] and o["overwrites"] for o in rec["ops"] if o["action"] == "update"))
check("no cross-reference written", not any(f == L.FIELD_XREF if hasattr(L, "FIELD_XREF") else f == "cross_ref_subjects"
                                            for (_, f) in cur.rows))
check("a person's address never reaches the public receipt", PERSON not in json.dumps(rec) and rec["private_before"])
u = L.undo(cur, os.path.basename(res["receipt"]), storage=st, out_dir=out_dir, index_path=os.path.join(out_dir, "index"),
           out=lambda *_: None)
diff = [k for k in set(original) | set(cur.rows) if original.get(k) != cur.rows.get(k)]
check("the undo restores all 90 rows exactly, Local 342's WEXP included",
      u["restored"] == 90 and diff == [] and cur.rows[(k342, L.FIELD_SUBJ)]["value"] == "WEXP", (u, diff[:3]))

# ── the workflow ────────────────────────────────────────────────────────────
wf = open(os.path.join(ROOT, ".github", "workflows", "exhibit-common-subjects-load.yml"), encoding="utf-8").read()
check("the workflow offers the filing", wf.count("emergency_smpl_2026-12-07") >= 2)

print("\n%d checks, %d failed" % (count[0], len(fails)))
sys.exit(1 if fails else 0)
