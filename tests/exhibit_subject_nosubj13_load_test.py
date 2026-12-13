#!/usr/bin/env python3
"""The Dec 13 nosubj rulings (kb/_exhibit_common_subjects_load.py --filing nosubj_2026-12-13).

Sam picked the common subjects of the 29 credentials with no common subject on 2026-12-13 between 8:05 and 8:09 AM PT
in the Exhibits chat; COBIx handed the rulings over on cobix/handoff-20261213.

What has to stay true:
  The file (kb/reference/exhibits_production_2026-12-13/nosubj_rulings.csv): the nine columns, 29 rows, 29 distinct
  titles, every current_code blank, every action "filled", every new_code a current common subject code, and the
  counts CARP 16, HVAC 6, DRAF 3, CNST 3, ENVS 1. A bad code, an extra row or a filled current_code is refused.
  The plan: offline, 29 titles and 58 rows; against an empty live read, 29 inserts and 58 rows (the declared ceiling),
  only subj_override and subj_source, one cohort; a stored person save is skipped, never overwritten; a stored
  new_code is already; the nightly fill's own guess is updated.
  The save and the undo: the receipt names the filing and the cohort, and the undo deletes every insert.
  The workflow offers the filing.
Run from the repo root: python3 tests/exhibit_subject_nosubj13_load_test.py
"""
import copy
import csv
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _exhibit_common_subjects_load as L  # noqa: E402
import _exhibit_subject_fill as FILL  # noqa: E402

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


def write_variant(rows, header=None):
    """A copy of the rulings with `rows` (and `header`), in a scratch file."""
    d = tempfile.mkdtemp()
    path = os.path.join(d, "nosubj_rulings.csv")
    with open(path, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(header or L.NOSUBJ13_COLUMNS)
        for r in rows:
            w.writerow([r.get(c, "") for c in (header or L.NOSUBJ13_COLUMNS)])
    return path


PICK = L.current_pick_list()
with open(L.NOSUBJ13_CSV, encoding="utf-8", newline="") as f:
    ROWS = list(csv.DictReader(f))

# ── the file ────────────────────────────────────────────────────────────────
T = L.read_nosubj13()
check("the rulings hold 29 distinct titles", len(T) == 29 and len({x["title"] for x in T}) == 29)
check("every current_code is blank and every action is 'filled'",
      all(not r["current_code"] for r in ROWS) and all(r["action"] == "filled" for r in ROWS))
check("the codes count CARP 16, HVAC 6, DRAF 3, CNST 3, ENVS 1, all current common subject codes",
      L.NOSUBJ13_CODES == {"CARP": 16, "HVAC": 6, "DRAF": 3, "CNST": 3, "ENVS": 1}
      and all(x["code"] in PICK for x in T))
check("every target carries Sam's Dec 13 words", all(x["subj_source"] == L.NOSUBJ13_WORDS for x in T)
      and "Dec 13, 2026 (8:05-8:09 AM PT)" in L.NOSUBJ13_WORDS)

bad = copy.deepcopy(ROWS)
bad[0]["new_code"] = "ZZZX"
check("a code off the Pick List is refused", "ZZZX" in _refuses(lambda: L.read_nosubj13(write_variant(bad))))
check("a code the Pick List drops is refused",
      "CARP" in _refuses(lambda: L.read_nosubj13(pick=PICK - {"CARP"})))
check("an extra row is refused", "30 rows" in _refuses(lambda: L.read_nosubj13(write_variant(ROWS + [dict(
    ROWS[0], title="An Extra Credential")]))))
dup = copy.deepcopy(ROWS)
dup[1]["title"] = dup[0]["title"]
check("a title twice is refused", "distinct" in _refuses(lambda: L.read_nosubj13(write_variant(dup))))
cur_bad = copy.deepcopy(ROWS)
cur_bad[0]["current_code"] = "ARCH"
check("a filled current_code is refused", "current_code" in _refuses(lambda: L.read_nosubj13(write_variant(cur_bad))))
swap = copy.deepcopy(ROWS)
swap[[r["new_code"] for r in swap].index("CARP")]["new_code"] = "HVAC"
check("a change to the code counts is refused", "codes count" in _refuses(lambda: L.read_nosubj13(write_variant(swap))))
check("other columns are refused",
      "columns" in _refuses(lambda: L.read_nosubj13(write_variant(ROWS, header=L.NOSUBJ13_COLUMNS[:-1]))))

# ── the plan ────────────────────────────────────────────────────────────────
P0 = L.nosubj13_plan(T)
check("offline: 29 titles planned, 58 rows", len(P0["ops"]) == 29 and L.nosubj13_counts(P0)["rows"] == 58)
P = L.nosubj13_plan(T, {}, {})
C = L.nosubj13_counts(P)
check("against an empty live read: 29 inserts, 58 rows, the declared ceiling",
      C["actions"] == {"insert": 29} and C["rows"] == 58 == L.NOSUBJ13_MAX_ROWS, C)
check("only subj_override and subj_source, one cohort, the filing named on every op",
      {r["field"] for o in P["ops"] for r in o["rows"]} == {L.FIELD_SUBJ, L.FIELD_SOURCE}
      and {r["reviewer_email"] for o in P["ops"] for r in o["rows"]} == {L.NOSUBJ13_COHORT}
      and {o["source"] for o in P["ops"]} == {L.NOSUBJ13_FILING})

PERSON = "a-person@example.org"
t_person, t_done, t_fill, t_pin = T[0]["title"], T[1]["title"], T[2]["title"], T[3]["title"]
live = {t_person: {L.FIELD_SUBJ: {"value": "ARCH", "reviewer_email": PERSON, "reviewed_at": "2026-12-13T16:30:00Z"}},
        t_done: {L.FIELD_SUBJ: {"value": T[1]["code"], "reviewer_email": PERSON, "reviewed_at": "x"}},
        t_fill: {L.FIELD_SUBJ: {"value": "WEXP", "reviewer_email": FILL.COHORT, "reviewed_at": "x"}}}
P2 = L.nosubj13_plan(T, live, {t_pin: T[3]["code"]})
acts = {o["title"]: o["action"] for o in P2["ops"]}
check("a stored person save is skipped, not overwritten",
      [s["title"] for s in P2["skipped"]] == [t_person] and t_person not in acts)
check("a stored new_code is already", [a["title"] for a in P2["already"]] == [t_done] and t_done not in acts)
check("the nightly fill's own guess is updated", acts.get(t_fill) == "update")
check("a title whose Catalog already reads new_code is a pin insert", acts.get(t_pin) == "pin insert")

# ── the save and the undo ───────────────────────────────────────────────────
start = [{"course_id": L.KEY_PREFIX + t_person, "field": L.FIELD_SUBJ, "value": "ARCH", "reviewer_email": PERSON,
          "reviewed_at": "2026-12-13T16:30:00+00:00"}]
cur = FakeCuration(start)
original = copy.deepcopy(cur.rows)
ceil_dir = tempfile.mkdtemp()
L.NOSUBJ13_MAX_ROWS = 55
msg = _refuses(lambda: L.run_nosubj13("on", cur=FakeCuration(), catalog={}, storage=FakeStorage(), out_dir=ceil_dir,
                                      out=lambda *_: None))
L.NOSUBJ13_MAX_ROWS = 58
check("a plan over the declared ceiling is refused before any write", "more than the 55 declared" in msg
      and not os.listdir(ceil_dir), msg)
st, out_dir, index_dir = FakeStorage(), tempfile.mkdtemp(), tempfile.mkdtemp()
res = L.run_nosubj13("on", cur=cur, catalog={}, storage=st, run_id="13", out_dir=out_dir,
                     index_path=os.path.join(index_dir, "index"), out=lambda *_: None)
check("the save writes 56 rows (28 titles); the person's save stands",
      res["written"] == 56 and cur.rows[(L.KEY_PREFIX + t_person, L.FIELD_SUBJ)]["value"] == "ARCH", res)
rec = json.load(open(res["receipt"], encoding="utf-8"))
check("the receipt names the filing, the cohort, the file and the undo, and lists the skip",
      rec["filing"] == L.NOSUBJ13_FILING and rec["cohort"] == L.NOSUBJ13_COHORT
      and rec["csv"] == ["kb/reference/exhibits_production_2026-12-13/nosubj_rulings.csv"]
      and "mode=undo" in rec["undo"] and [s["title"] for s in rec["skipped"]] == [t_person]
      and PERSON not in json.dumps(rec))
u = L.undo(cur, os.path.basename(res["receipt"]), storage=st, out_dir=out_dir,
           index_path=os.path.join(index_dir, "index"), out=lambda *_: None)
check("the undo deletes all 56 inserts and every row is as it was", u["restored"] == 56 and cur.rows == original, u)

# ── the workflow ────────────────────────────────────────────────────────────
wf = open(os.path.join(ROOT, ".github", "workflows", "exhibit-common-subjects-load.yml"), encoding="utf-8").read()
check("the workflow offers the Dec 13 filing in its options and its guard",
      wf.count("nosubj_2026-12-13") >= 3 and '--filing "$FILING"' in wf)
check("the loader's --filing takes it (an offline plan)", L.main(["--filing", L.NOSUBJ13_FILING]) == 0)

print("\n%d checks, %d failed" % (count[0], len(fails)))
sys.exit(1 if fails else 0)
