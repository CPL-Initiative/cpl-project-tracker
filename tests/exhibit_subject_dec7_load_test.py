#!/usr/bin/env python3
"""The Dec 7 exhibit subject filing (kb/_exhibit_common_subjects_load.py --filing dec7_2026-12-07).

Sam approved the 25 subject corrections on 2026-12-07 at 5:59 AM PT in the Exhibits chat ("all yes on 25-row"); his
picks for the 59 credentials with no common subject and the 23 PLMB cross-references are of 5:49 AM PT.

What has to stay true:
  The 25 corrections (kb/reference/exhibits_production_2026-12-07/subject_corrections.csv):
    - 25 rows; G1776 Keyboard Skills absent; no reason still reads "awaiting Sam confirmation", every one says Sam
      confirmed it Dec 7;
    - 20 rows marked as overwriting a save: 17 a person's and 3 Sam's own earlier picks (G1359 HMDT to PLMB, G0095 ARTS
      to GFCD, G0600 DTTC to DIET); G0876 overwrites an Exhibits 60+ guess; G0050-G0053 are new SMTL assignments with a
      blank current_code;
    - G0050-G0053 each write both final titles of their group (the Dec 5 title_changes.csv), 28 titles in all.
  The 59 nosubj picks (nosubj_assignments.csv): 59 distinct titles, all new (current_code blank), with the code counts
  the note gives (SMTL 19, ELEC 11, CNST 6, MACH 6, AUTO 3, PHOT 3, FINA 2, GFCD 2, and 1 each of EMST, ESLN, INSR,
  ITIS, MULT, SHPB and WEXP).
  The 23 cross-references (cross_references.csv): primary SMTL, cross-reference PLMB, the 19 UA Local 342 rows of the
  nosubj file and G0050-G0053 (27 titles); the field's rules (a Pick List code, once, never the primary) refuse a bad one.
  Every new_code and cross-reference is a current common subject code on main.
  The plan, against the freshest committed state (tests/fixtures/exhibit_dec7_committed_state.json):
    - corrections 28 titles: 16 updates and 12 inserts; overwrites 8 a person's save, 3 Sam's earlier picks, 1 an
      Exhibits 60+ guess, 4 the nightly fill's WEXP guess; nosubj 59 inserts; cross-references 27 inserts;
    - every primary op comes before every cross-reference op, and each cross-reference requires its title's SMTL write;
    - 201 rows, the declared ceiling; a larger plan is refused before any write.
  The save and the undo: the receipt keeps every before-image (a person's address only in the private store), the
  cross-reference of a title whose primary write raced is not written, and the undo puts every row back.
  A stored cross_ref_subjects is never overwritten; a title whose primary is not SMTL gets no cross-reference.
  Subject counts keep the primary: nothing but the loader reads cross_ref_subjects (the Exhibits tab's old List showed it
  until December 27, 2026).
  The workflow offers the filing.
Run from the repo root: python3 tests/exhibit_subject_dec7_load_test.py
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
    FIELDS = (L.FIELD_SUBJ, L.FIELD_SOURCE, L.FIELD_XREF)

    def __init__(self, rows=()):
        self.rows = {(r["course_id"], r["field"]): dict(r) for r in rows}

    def subjects(self):
        out = {}
        for (cid, f), r in self.rows.items():
            if cid.startswith(L.KEY_PREFIX) and f in self.FIELDS:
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
                self.rows[k] = dict(r, reviewed_at="2026-12-07T15:00:00+00:00")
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


PICK = L.current_pick_list()
C25 = rows_of(L.DEC7_CORR_CSV)
N59 = rows_of(L.DEC7_NOSUBJ_CSV)
X23 = rows_of(L.DEC7_XREF_CSV)

# ── the 25 corrections ──────────────────────────────────────────────────────
check("the corrections file holds 25 rows", len(C25) == 25, len(C25))
check("G1776 (Keyboard Skills) is not in any Dec 7 file",
      all(r["group_id"] != "G1776" for r in C25 + N59 + X23) and not any("Keyboard Skills" == r["title"] for r in C25))
check("no reason still reads 'awaiting Sam confirmation'; every one records Sam's Dec 7 5:59 AM PT confirmation",
      not any("awaiting" in r["reason"] for r in C25)
      and all("Sam confirmed it Dec 7, 2026, 5:59 AM PT" in r["reason"] for r in C25))
marked = [r["group_id"] for r in C25 if r["overwrites_person_save"] == "yes"]
sam = sorted(r["group_id"] for r in C25 if r["overwrites_sam_pick"] == "yes")
check("20 rows overwrite a save: 17 a person's and 3 Sam's own earlier picks",
      len(marked) == 20 and len([g for g in marked if g not in sam]) == 17, (len(marked), sam))
check("the 3 Sam picks overwritten: G1359 HMDT to PLMB, G0095 ARTS to GFCD, G0600 DTTC to DIET",
      sam == ["G0095", "G0600", "G1359"]
      and {(r["group_id"], r["current_code"], r["new_code"]) for r in C25 if r["overwrites_sam_pick"] == "yes"}
      == {("G1359", "HMDT", "PLMB"), ("G0095", "ARTS", "GFCD"), ("G0600", "DTTC", "DIET")})
check("G0876 overwrites an Exhibits 60+ guess, not a save",
      [(r["group_id"], r["live_source"], r["overwrites_person_save"]) for r in C25 if r["live_source"] == "Exhibits 60+"]
      == [("G0876", "Exhibits 60+", "no")])
new4 = [r for r in C25 if not r["current_code"]]
check("G0050-G0053 are the new SMTL assignments (blank current_code, no overwrite mark)",
      sorted(r["group_id"] for r in new4) == ["G0050", "G0051", "G0052", "G0053"]
      and all(r["new_code"] == "SMTL" and r["overwrites_person_save"] == "no" for r in new4))
check("every new_code, primary and cross-reference is a current common subject code on main",
      not ({r["new_code"] for r in C25 + N59} | {r["primary_code"] for r in X23} | {r["cross_ref_code"] for r in X23})
      - PICK)
tc = rows_of(os.path.join(ROOT, "kb", "reference", "exhibits_production_2026-12-05", "title_changes.csv"))
finals = {}
for r in tc:
    if r["group_id"] in L.DEC7_GROUP_TITLES:
        finals.setdefault(r["group_id"], set()).add(r["final_title"])
check("G0050-G0053 write both final titles of their group, as the Dec 5 title_changes.csv names them",
      all(finals.get(g) == set(t) for g, t in L.DEC7_GROUP_TITLES.items()), finals)
PRIM, XS = L.read_dec7()
check("the corrections are 28 titles (two per sheet metal group; Adobe Photoshop 1's two groups are one title)",
      sum(1 for x in PRIM if x["part"] == "corrections") == 28
      and [x["group_ids"] for x in PRIM if x["title"] == "Adobe Photoshop 1"] == [["G0094", "G0095"]])
check("Adobe Photoshop 1 carries G0095's Sam-pick mark",
      [x["overwrites_sam_pick"] for x in PRIM if x["title"] == "Adobe Photoshop 1"] == ["yes"])

# ── the 59 nosubj picks ─────────────────────────────────────────────────────
check("the nosubj file holds 59 distinct titles, every one a new assignment",
      len(N59) == 59 and len({r["title"] for r in N59}) == 59
      and all(not r["current_code"] and r["new_assignment"] == "yes" for r in N59))
check("the nosubj codes count as the note gives them",
      Counter(r["new_code"] for r in N59) == Counter({"SMTL": 19, "ELEC": 11, "CNST": 6, "MACH": 6, "AUTO": 3, "PHOT": 3,
                                                      "FINA": 2, "GFCD": 2, "EMST": 1, "ESLN": 1, "INSR": 1, "ITIS": 1,
                                                      "MULT": 1, "SHPB": 1, "WEXP": 1}))
check("no title is in both the corrections and the nosubj file",
      not ({x["title"] for x in PRIM if x["part"] == "corrections"} & {r["title"] for r in N59}))

# ── the 23 cross-references ─────────────────────────────────────────────────
check("the cross-reference file holds 23 rows, every one SMTL with PLMB",
      len(X23) == 23 and all((r["primary_code"], r["cross_ref_code"]) == ("SMTL", "PLMB") for r in X23))
check("they are the 19 UA Local 342 rows of the nosubj file and G0050-G0053",
      sorted(r["title"] for r in X23 if not r["group_id"]) == sorted(r["title"] for r in N59 if r["cross_ref_codes"])
      and len([r for r in X23 if not r["group_id"]]) == 19
      and sorted(r["group_id"] for r in X23 if r["group_id"]) == ["G0050", "G0051", "G0052", "G0053"])
check("27 cross-reference titles, each [\"PLMB\"]", len(XS) == 27 and all(x["codes"] == ["PLMB"] for x in XS))
check("the field's rules: a code twice, the primary, or a code off the list is refused in words",
      L.cross_ref_problems("SMTL", ["PLMB"], PICK) == []
      and "twice" in " ".join(L.cross_ref_problems("SMTL", ["PLMB", "PLMB"], PICK))
      and "primary" in " ".join(L.cross_ref_problems("SMTL", ["SMTL"], PICK))
      and "not a common subject code" in " ".join(L.cross_ref_problems("SMTL", ["ZZZX"], PICK)))
check("the stored value is a JSON array, read back the same", L.xref_codes(L.xref_value(["PLMB"])) == ["PLMB"]
      and L.xref_value(["PLMB"]) == '["PLMB"]' and L.xref_codes("not json") == [])

# ── the plan against the freshest committed state ──────────────────────────
FX = json.load(open(os.path.join(ROOT, "tests", "fixtures", "exhibit_dec7_committed_state.json"), encoding="utf-8"))
check("the committed-state fixture covers all 87 primary titles", set(FX["catalog"]) == {x["title"] for x in PRIM}
      and len(FX["catalog"]) == 87)
P = L.dec7_plan(PRIM, XS, FX["live"], FX["catalog"])
C = L.dec7_counts(P)
check("corrections: 28 titles, 16 updates and 12 inserts, none skipped",
      C["corrections"]["titles written"] == 28 and C["corrections"]["actions"] == {"insert": 12, "update": 16}
      and C["corrections"]["skipped"] == 0, C["corrections"])
check("corrections' overwrites: 8 a person's save, 3 Sam's earlier picks, 1 an Exhibits 60+ guess, 4 the nightly fill's guess",
      C["corrections"]["overwrites"] == {"a person's save": 8, "Sam's earlier pick": 3, "an Exhibits 60+ guess": 1,
                                         "the nightly fill's guess": 4}, C["corrections"]["overwrites"])
check("the 4 fill guesses are the WEXP on Sheet Metal Apprenticeship: Year 1-4",
      sorted(o["title"] for o in P["ops"] if o.get("overwrites") == "the nightly fill's guess")
      == ["Sheet Metal Apprenticeship: Year %d" % i for i in (1, 2, 3, 4)]
      and all(o["current_live"] == "WEXP" for o in P["ops"] if o.get("overwrites") == "the nightly fill's guess"))
check("nosubj: 59 inserts; cross-references: 27 inserts",
      C["nosubj"]["actions"] == {"insert": 59} and C["xref"]["actions"] == {"insert": 27}, (C["nosubj"], C["xref"]))
parts = [o["part"] for o in P["ops"]]
check("every primary op comes before every cross-reference op",
      parts.index("xref") == len(parts) - 27 and set(parts[-27:]) == {"xref"})
check("each cross-reference requires its title's SMTL subj_override write",
      all(o["requires"] == [[L.KEY_PREFIX + o["title"], L.FIELD_SUBJ]] for o in P["ops"] if o["part"] == "xref"))
check("201 rows, the declared ceiling", C["rows"] == 201 == L.DEC7_MAX_ROWS)
check("only subj_override and subj_source on primaries, only cross_ref_subjects on cross-references, one cohort",
      {r["field"] for o in P["ops"] if o["part"] != "xref" for r in o["rows"]} == {L.FIELD_SUBJ, L.FIELD_SOURCE}
      and {r["field"] for o in P["ops"] if o["part"] == "xref" for r in o["rows"]} == {L.FIELD_XREF}
      and {r["reviewer_email"] for o in P["ops"] for r in o["rows"]} == {L.DEC7_COHORT})

# a moved value is skipped, a stored new_code is already, a stored cross-reference is never overwritten
live2 = copy.deepcopy(FX["live"])
live2["Keyboarding 1"]["subj_override"]["value"] = "ZZZK"
live2["CNC Programming"] = {L.FIELD_SUBJ: {"value": "MACH", "reviewer_email": "someone@bot"}}
shme = "UA Local 342 Plumbers and Pipefitters Apprenticeship — SHME 100"
live2[shme] = {L.FIELD_XREF: {"value": '["HVAC"]', "reviewer_email": "a-person@example.org", "reviewed_at": "x"}}
smart1 = "SMART Sheet Metal Apprenticeship: Year 1"
live2[smart1] = {L.FIELD_SUBJ: {"value": "ZZZS", "reviewer_email": "a-person@example.org", "reviewed_at": "x"}}
P2 = L.dec7_plan(PRIM, XS, live2, FX["catalog"])
sk = {(s["part"], s["title"]) for s in P2["skipped"]}
check("a stored value the file did not expect is skipped and nothing else is written for it",
      ("corrections", "Keyboarding 1") in sk and not any(o["title"] == "Keyboarding 1" for o in P2["ops"]))
check("a stored new_code is already, not written",
      any(a["title"] == "CNC Programming" for a in P2["already"]) and not any(
          o["title"] == "CNC Programming" for o in P2["ops"]))
check("a stored cross-reference is never overwritten", ("xref", shme) in sk)
check("a title whose primary is not SMTL gets no cross-reference", ("xref", smart1) in sk)

# refusals
FX_ROWS = [dict(f[L.FIELD_SUBJ], course_id=L.KEY_PREFIX + t, field=L.FIELD_SUBJ) for t, f in FX["live"].items()]
ceil_dir = tempfile.mkdtemp()
L.DEC7_MAX_ROWS = 200
msg_ceiling = _refuses(lambda: L.run_dec7("on", cur=FakeCuration(FX_ROWS), catalog=FX["catalog"], storage=FakeStorage(),
                                          out_dir=ceil_dir, out=lambda *_: None))
L.DEC7_MAX_ROWS = 201
check("a plan over the declared ceiling is refused before any write (no receipt, nothing written)",
      "201 rows, more than the 200 declared" in msg_ceiling and not os.listdir(ceil_dir), msg_ceiling)
real = L.DEC7_EXCLUDED_GROUPS
L.DEC7_EXCLUDED_GROUPS = {"G0018"}
check("an excluded group in the files stops the run", "excluded group" in _refuses(L.read_dec7))
L.DEC7_EXCLUDED_GROUPS = real
check("a code off the Pick List stops the run", "SMTL" in _refuses(lambda: L.read_dec7(pick=PICK - {"SMTL"})))

# ── the save and the undo ───────────────────────────────────────────────────
PERSON = "a-person@example.org"
start = []
for t, f in FX["live"].items():
    r = f[L.FIELD_SUBJ]
    start.append({"course_id": L.KEY_PREFIX + t, "field": L.FIELD_SUBJ, "value": r["value"],
                  "reviewer_email": r["reviewer_email"] or PERSON, "reviewed_at": "2026-12-05T16:40:49+00:00"})
start.append({"course_id": L.KEY_PREFIX + "Keyboarding 1", "field": L.FIELD_SUBJ, "value": "BUSI",
              "reviewer_email": PERSON, "reviewed_at": "2026-12-06T18:00:00+00:00"})
start = list({(r["course_id"], r["field"]): r for r in start}.values())
cur = FakeCuration(start)
original = copy.deepcopy(cur.rows)
raced = "Sheet Metal Apprenticeship: Year 2"
real_subjects = cur.subjects


def racing():
    got = real_subjects()
    cur.rows[(L.KEY_PREFIX + raced, L.FIELD_SUBJ)]["value"] = "ZZZR"
    return got


cur.subjects = racing
st, out_dir, index_dir = FakeStorage(), tempfile.mkdtemp(), tempfile.mkdtemp()
res = L.run_dec7("on", cur=cur, catalog=FX["catalog"], storage=st, run_id="7", out_dir=out_dir,
                 index_path=os.path.join(index_dir, "index"), out=lambda *_: None)
cur.subjects = real_subjects
check("the save writes 198 rows: the raced title's pair and its cross-reference are held out",
      res["written"] == 198 and res["raced"] == 3, (res["written"], res["raced"]))
check("the raced title keeps its changed value and gets no cross-reference",
      cur.rows[(L.KEY_PREFIX + raced, L.FIELD_SUBJ)]["value"] == "ZZZR"
      and (L.KEY_PREFIX + raced, L.FIELD_XREF) not in cur.rows)
check("the 27 SMTL titles read SMTL, and 26 carry [\"PLMB\"]",
      sum(1 for x in XS if cur.rows.get((L.KEY_PREFIX + x["title"], L.FIELD_SUBJ), {}).get("value") == "SMTL") == 26
      and sum(1 for x in XS if cur.rows.get((L.KEY_PREFIX + x["title"], L.FIELD_XREF), {}).get("value") == '["PLMB"]') == 26)
rec = json.load(open(res["receipt"], encoding="utf-8"))
check("the receipt names the cohort, the filing, the three files, the order and the undo",
      rec["cohort"] == L.DEC7_COHORT and rec["filing"] == L.DEC7_FILING and len(rec["csv"]) == 3
      and "cross-references" in rec["order"] and "mode=undo" in rec["undo"] and rec["result"] == "written")
check("a person's address never reaches the public receipt; the private store holds it",
      PERSON not in json.dumps(rec) and rec["private_before"]["rows"] >= 1
      and PERSON in "".join(v.decode() if isinstance(v, bytes) else str(v) for v in st.objects.values()))
check("every overwrite in the receipt keeps its before-image and its overwrite mark",
      all(o["rows"][0]["before"] and o["rows"][0]["before"]["value"] == o["current_live"] and o["overwrites"]
          for o in rec["ops"] if o["action"] == "update"))
cur.rows[(L.KEY_PREFIX + raced, L.FIELD_SUBJ)]["value"] = original[(L.KEY_PREFIX + raced, L.FIELD_SUBJ)]["value"]
u = L.undo(cur, os.path.basename(res["receipt"]), storage=st, out_dir=out_dir,
           index_path=os.path.join(index_dir, "index"), out=lambda *_: None)
check("the undo puts back all 198 rows", u["restored"] == 198 and u["held"] == 0 and u["gone"] == 0, u)
diff = [k for k in set(original) | set(cur.rows) if original.get(k) != cur.rows.get(k)]
check("after the undo every row is as it was, inserts deleted and before-images restored exactly", diff == [], diff[:3])

# ── the workflow ────────────────────────────────────────────────────────────
wf = open(os.path.join(ROOT, ".github", "workflows", "exhibit-common-subjects-load.yml"), encoding="utf-8").read()
check("the workflow offers the Dec 7 filing and passes it to the loader",
      "dec7_2026-12-07" in wf and '--filing "$FILING"' in wf and wf.count("dec7_2026-12-07") >= 2)

# ── subject counts keep the primary ─────────────────────────────────────────
SKIP = {".git", "node_modules", "tests", "docs", "reference", "exhibit_subject_out"}
readers = []
for folder, subs, files in os.walk(ROOT):
    subs[:] = [d for d in subs if d not in SKIP]
    for f in files:
        if f.endswith((".js", ".py")):
            with open(os.path.join(folder, f), encoding="utf-8", errors="replace") as fh:
                if "cross_ref_subjects" in fh.read():
                    readers.append(os.path.relpath(os.path.join(folder, f), ROOT).replace(os.sep, "/"))
check("only the loader names cross_ref_subjects, so no subject count reads it",
      sorted(readers) == ["kb/_exhibit_common_subjects_load.py"], sorted(readers))

print("\n%d checks, %d failed" % (count[0], len(fails)))
sys.exit(1 if fails else 0)
