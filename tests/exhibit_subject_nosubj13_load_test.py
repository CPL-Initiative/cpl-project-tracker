#!/usr/bin/env python3
"""Sam's Dec 13 rulings on the 29 credentials with no common subject
(kb/_exhibit_common_subjects_load.py --filing nosubj_2026-12-13; Sam, Dec 13 2026, 8:05 to 8:09 AM PT, Exhibits chat,
relayed by COBIx on cobix/handoff-20261213).

What has to stay true:
  - the two committed files are COBIx's (the CSV with LF line ends) and name the same 29 titles with the same codes: 16 CARP, 6 HVAC,
    3 DRAF, 3 CNST, 1 ENVS; every code is a current Pick List code; every row is a new assignment;
  - primaries only: subj_override and subj_source, 58 rows at most, one cohort;
  - a title with no subject takes an INSERT; a title the Catalog already reads the ruled code for takes a pin insert;
    a title whose stored subject is the nightly fill's own takes an UPDATE (Sam's word beats a machine's), whatever
    code the fill wrote; a ruled code already stored by anyone else is left; a person's or another filing's subject
    is skipped and listed, never overwritten;
  - the receipt is written before the write and keeps every before-image; the undo restores every row exactly; a
    second run writes nothing;
  - the workflow offers the filing.
Run from the repo root: python3 tests/exhibit_subject_nosubj13_load_test.py
"""
import copy
import csv
import hashlib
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
                self.rows[k] = dict(r, reviewed_at="2026-12-13T17:00:00+00:00")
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


def sha(path):
    return hashlib.sha256(open(path, "rb").read()).hexdigest()


def row(title, field, value, who):
    return {"course_id": L.KEY_PREFIX + title, "field": field, "value": value, "reviewer_email": who,
            "reviewed_at": "2026-12-12T10:00:00+00:00"}


# ── the files ───────────────────────────────────────────────────────────────
# The JSON is byte for byte; the CSV came with CRLF line ends, which .gitattributes stores as LF (Sam's ruling 7,
# 2026-09-06), so its hash is of the LF copy; COBIx's own file hashes 6666bd94...4ed862a03.
check("the two files are COBIx's (cobix/handoff-20261213), the CSV with the repository's line ends",
      sha(L.NOSUBJ13_CSV) == "a3a18c2822117e55d0fea3aeeb68927abb813fdfa740b7fab7147c3c908e64cd"
      and sha(L.NOSUBJ13_JSON) == "98c7e69bc1587a5c944083fa6966823724e52fa75f72f5d22e23623d72624f8e")
with open(L.NOSUBJ13_CSV, encoding="utf-8-sig", newline="") as f:
    CSV = list(csv.DictReader(f))
T = L.read_nosubj13()
PICK = L.current_pick_list()
check("29 rulings: 16 CARP, 6 HVAC, 3 DRAF, 3 CNST, 1 ENVS",
      len(CSV) == 29 and len(T) == 29
      and Counter(x["code"] for x in T) == Counter({"CARP": 16, "HVAC": 6, "DRAF": 3, "CNST": 3, "ENVS": 1}))
check("every row is a new assignment (no current_code) and every code is a current Pick List code",
      all(not r["current_code"] and r["action"] == "filled" for r in CSV) and not ({x["code"] for x in T} - PICK))
check("31 exhibits across the 29 credentials", sum(len([e for e in r["exhibits"].split(";") if e.strip()]) for r in CSV) == 31,
      sum(len([e for e in r["exhibits"].split(";") if e.strip()]) for r in CSV))
check("Concrete Construction is CNST, Sam's ruling where its two courses split",
      [x["code"] for x in T if x["title"] == "Concrete Construction"] == ["CNST"])
check("the ceiling is 58 rows, two fields a title", L.NOSUBJ13_MAX_ROWS == 58)

# ── the offline plan ────────────────────────────────────────────────────────
P0 = L.nosubj13_plan(T)
check("primaries only: subj_override and subj_source, 58 rows under one cohort",
      {r["field"] for o in P0["ops"] for r in o["rows"]} == {L.FIELD_SUBJ, L.FIELD_SOURCE}
      and sum(len(o["rows"]) for o in P0["ops"]) == 58
      and {r["reviewer_email"] for o in P0["ops"] for r in o["rows"]} == {L.NOSUBJ13_COHORT})

# ── the guard ───────────────────────────────────────────────────────────────
PERSON = "a-person@example.org"
t_fill_same, t_fill_other, t_person, t_person_same, t_pin, t_cat_other = [x["title"] for x in T[:6]]
code = {x["title"]: x["code"] for x in T}
other = {x["title"]: sorted(PICK - {x["code"]})[0] for x in T}
start = [
    row(t_fill_same, L.FIELD_SUBJ, code[t_fill_same], L.FILL.COHORT),
    row(t_fill_same, L.FIELD_SOURCE, "courses, one college", L.FILL.COHORT),
    row(t_fill_other, L.FIELD_SUBJ, other[t_fill_other], L.FILL.COHORT),
    row(t_fill_other, L.FIELD_SOURCE, "courses, one college", L.FILL.COHORT),
    row(t_person, L.FIELD_SUBJ, other[t_person], PERSON),
    row(t_person_same, L.FIELD_SUBJ, code[t_person_same], PERSON),
]
catalog = {t_pin: code[t_pin], t_cat_other: other[t_cat_other]}
P = L.nosubj13_plan(T, FakeCuration(start).subjects(), catalog)
act = {o["title"]: o["action"] for o in P["ops"]}
check("a title with no subject takes an insert: 23 of the 29 here", Counter(act.values())["insert"] == 23, Counter(act.values()))
check("the nightly fill's own subject is replaced by Sam's ruling, whether it wrote the same code or another",
      act.get(t_fill_same) == "update" and act.get(t_fill_other) == "update")
check("a title the Catalog already reads the ruled code for takes a pin insert", act.get(t_pin) == "pin insert")
check("a person's different subject is skipped and listed, never overwritten",
      t_person not in act and [s["title"] for s in P["skipped"] if s["from"] == "stored subj_override"] == [t_person])
check("a Catalog subject the rulings did not see is skipped and listed",
      t_cat_other not in act and [s["title"] for s in P["skipped"] if s["from"] != "stored subj_override"] == [t_cat_other])
check("the ruled code a person already stored is left as it stands",
      t_person_same not in act and [a["title"] for a in P["already"]] == [t_person_same])

# ── the save, the undo, the second run ──────────────────────────────────────
out_dir = tempfile.mkdtemp()
cur = FakeCuration(start)
original = copy.deepcopy(cur.rows)
st = FakeStorage()
lines = []
L.run_nosubj13("preview", cur=cur, catalog=catalog, out_dir=out_dir, out=lines.append)
check("a preview writes no row and files a preview", cur.rows == original
      and [n for n in os.listdir(out_dir) if n.startswith("preview_")] and "preview: nothing written" in lines[0], lines[:1])
res = L.run_nosubj13("on", cur=cur, catalog=catalog, storage=st, run_id="13", out_dir=out_dir,
                     index_path=os.path.join(out_dir, "index"), out=lambda *_: None)
rec = json.load(open(res["receipt"], encoding="utf-8"))
check("26 titles written, 52 rows, under the filing's cohort; 2 skipped and 1 already, all listed",
      res["written"] == 52 and len(rec["ops"]) == 26 and rec["cohort"] == L.NOSUBJ13_COHORT
      and rec["filing"] == "nosubj_2026-12-13" and len(rec["skipped"]) == 2 and len(rec["already"]) == 1,
      (res["written"], len(rec["ops"]), len(rec["skipped"])))
check("every written title now reads Sam's code with Sam's words",
      all(cur.rows[(L.KEY_PREFIX + o["title"], L.FIELD_SUBJ)]["value"] == o["code"]
          and cur.rows[(L.KEY_PREFIX + o["title"], L.FIELD_SOURCE)]["value"] == L.NOSUBJ13_WORDS for o in rec["ops"]))
check("the person's rows stand untouched",
      cur.rows[(L.KEY_PREFIX + t_person, L.FIELD_SUBJ)] == original[(L.KEY_PREFIX + t_person, L.FIELD_SUBJ)]
      and cur.rows[(L.KEY_PREFIX + t_person_same, L.FIELD_SUBJ)] == original[(L.KEY_PREFIX + t_person_same, L.FIELD_SUBJ)])
upd = [o for o in rec["ops"] if o["action"] == "update"]
check("an update's receipt keeps the fill's before-image",
      len(upd) == 2 and all(o["rows"][0]["before"]["value"] for o in upd)
      and {o["rows"][0]["before"]["value"] for o in upd} == {code[t_fill_same], other[t_fill_other]})
check("the receipt names its undo and Sam's ruling", "mode=undo" in rec["undo"] and "8:05 and 8:09 AM PT" in rec["ruling"])
again = L.run_nosubj13("on", cur=cur, catalog=catalog, storage=st, run_id="14", out_dir=out_dir,
                       index_path=os.path.join(out_dir, "index"), out=lambda *_: None)
check("a second run writes nothing", again["written"] == 0 and again["receipt"] is None, again.get("written"))
u = L.undo(cur, os.path.basename(res["receipt"]), storage=st, out_dir=out_dir, index_path=os.path.join(out_dir, "index"),
           out=lambda *_: None)
diff = [k for k in set(original) | set(cur.rows) if original.get(k) != cur.rows.get(k)]
check("the undo restores all 52 rows exactly, the fill's four among them", u["restored"] == 52 and diff == [], (u, diff[:3]))

# ── the workflow ────────────────────────────────────────────────────────────
wf = open(os.path.join(ROOT, ".github", "workflows", "exhibit-common-subjects-load.yml"), encoding="utf-8").read()
check("the workflow offers the filing, in its choices and its input check", wf.count("nosubj_2026-12-13") >= 3)

print("\n%d checks, %d failed" % (count[0], len(fails)))
sys.exit(1 if fails else 0)
