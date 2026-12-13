#!/usr/bin/env python3
"""Sam's Dec 13 subjects for the 29 credentials with no Common SUBJ (kb/_exhibit_common_subjects_load.py --filing
nosubj_2026-12-13; Exhibits chat, 2026-12-13, 8:05 to 8:09 AM PT, handed over by COBIx on cobix/handoff-20261213),
and the root-cause fix in kb/_exhibit_subject_fill.py that left them unplaced.

What has to stay true:
  - the filing holds 29 titles, CARP 16, HVAC 6, DRAF 3, CNST 3, ENVS 1, none with a current code, every code a
    current Pick List code, and exactly the titles of the committed worklist it answers;
  - it is insert-only: a title with a stored subject is already (same code) or skipped (another code), never
    overwritten; a Catalog subject that is another code is skipped; the ceiling is 58 rows and a bigger plan refuses;
  - the save writes subj_override and subj_source under exhibit-subject-nosubj13-s804@bot, the receipt names the
    cohort, and the undo deletes exactly what it inserted;
  - the workflow offers the filing;
  - course_codes() reads a multi-word or parenthesized prefix before the number (REF A/C, SWM TEK, CNSTR) and keeps
    the first token last, so a course that resolved before resolves the same (AUTO G160, CIS101);
  - with the five prefixes in kb/reference/subject_discipline_map.json, the reference maps REF A/C to HVAC, CRPNTRY to
    CARP, DRAFT to DRAF, CNSTR to CNST and SWM TEK to ENVS.
Run from the repo root: python3 tests/exhibit_subject_nosubj_dec13_test.py
"""
import json
import os
import sys
import tempfile
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _exhibit_common_subjects_load as L  # noqa: E402
import _exhibit_subject_fill as F  # noqa: E402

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


# ── the filing ──────────────────────────────────────────────────────────────
T = L.read_nosubj()
check("29 titles", len(T) == 29 and len({x["title"] for x in T}) == 29)
check("CARP 16, HVAC 6, DRAF 3, CNST 3, ENVS 1",
      dict(Counter(x["code"] for x in T)) == {"CARP": 16, "HVAC": 6, "DRAF": 3, "CNST": 3, "ENVS": 1})
wl = json.load(open(os.path.join(ROOT, "kb", "exhibit_subject_out", "worklist.json"), encoding="utf-8"))
if wl.get("written_at") == "2026-12-12T23:28:00Z":   # the worklist the rulings answer; a later run rewrites it
    check("exactly the titles of the worklist it answers (written 2026-12-12T23:28Z)",
          {x["title"] for x in T} == {i.get("title") or i.get("ut") for i in wl.get("items") or []})
check("a code outside the Pick List refuses", "REFUSING" in _refuses(lambda: L.read_nosubj(pick={"CARP"})))

p = L.nosubj_plan(T)
check("offline: 29 planned, 58 rows, only the two fields, the one cohort",
      len(p["ops"]) == 29 and sum(len(o["rows"]) for o in p["ops"]) == 58 == L.NOSUBJ_MAX_ROWS
      and {r["field"] for o in p["ops"] for r in o["rows"]} == {L.FIELD_SUBJ, L.FIELD_SOURCE}
      and {r["reviewer_email"] for o in p["ops"] for r in o["rows"]} == {L.NOSUBJ_COHORT})

carp = next(x["title"] for x in T if x["code"] == "CARP")
hvac = next(x["title"] for x in T if x["code"] == "HVAC")
draf = next(x["title"] for x in T if x["code"] == "DRAF")
envs = next(x["title"] for x in T if x["code"] == "ENVS")
PERSON = "a-person@example.org"
live_rows = [
    {"course_id": L.KEY_PREFIX + carp, "field": L.FIELD_SUBJ, "value": "CARP", "reviewer_email": "exhibit-subject-s638@bot",
     "reviewed_at": "2026-12-13T08:00:00+00:00"},
    {"course_id": L.KEY_PREFIX + hvac, "field": L.FIELD_SUBJ, "value": "AUTO", "reviewer_email": PERSON,
     "reviewed_at": "2026-12-13T08:00:00+00:00"},
]
catalog = {draf: "ARCH", envs: "ENVS"}
cur = FakeCuration(live_rows)
lp = L.nosubj_plan(T, cur.subjects(), catalog)
acts = Counter(o["action"] for o in lp["ops"])
check("a stored same code is already, a stored other code and a Catalog other code are skipped, never overwritten",
      [a["title"] for a in lp["already"]] == [carp]
      and sorted(s["title"] for s in lp["skipped"]) == sorted([hvac, draf])
      and acts == {"insert": 25, "pin insert": 1}
      and all(r["action"] == "insert" and r["before"] is None for o in lp["ops"] for r in o["rows"]), (acts, lp["skipped"]))

# ── save and undo ───────────────────────────────────────────────────────────
out_dir = tempfile.mkdtemp()
idx = os.path.join(out_dir, "index")
st = FakeStorage()
res = L.run_nosubj("on", cur=cur, catalog=catalog, storage=st, run_id="9", out_dir=out_dir, index_path=idx,
                   out=lambda *_: None)
rec = json.load(open(res["receipt"], encoding="utf-8"))
check("the save writes 52 rows (26 titles) under the cohort, the receipt names it and the filing",
      res["written"] == 52 and rec["cohort"] == L.NOSUBJ_COHORT and rec["filing"] == L.NOSUBJ_FILING,
      (res.get("written"), rec.get("cohort")))
check("the stored rows stand untouched",
      cur.rows[(L.KEY_PREFIX + carp, L.FIELD_SUBJ)]["value"] == "CARP"
      and cur.rows[(L.KEY_PREFIX + hvac, L.FIELD_SUBJ)]["value"] == "AUTO")
check("a person's address never reaches the public receipt", PERSON not in json.dumps(rec))
u = L.undo(cur, os.path.basename(res["receipt"]), storage=st, out_dir=out_dir, index_path=idx, out=lambda *_: None)
check("the undo deletes exactly the 52 rows it wrote", len(cur.rows) == 2 and u.get("held_out") in (0, [], None),
      (len(cur.rows), u))

saved_max = L.NOSUBJ_MAX_ROWS
L.NOSUBJ_MAX_ROWS = 10
fresh, fresh_dir = FakeCuration(), tempfile.mkdtemp()
msg = _refuses(lambda: L.run_nosubj("on", cur=fresh, catalog={}, storage=FakeStorage(), out_dir=fresh_dir,
                                    out=lambda *_: None))
L.NOSUBJ_MAX_ROWS = saved_max
check("a plan over the declared ceiling refuses, writing nothing", "more than the 10 declared" in msg
      and not fresh.rows and not os.listdir(fresh_dir), msg)

wf = open(os.path.join(ROOT, ".github", "workflows", "exhibit-common-subjects-load.yml"), encoding="utf-8").read()
check("the workflow offers the filing", wf.count("nosubj_2026-12-13") >= 3)

# ── the root-cause fix ──────────────────────────────────────────────────────
cases = {"REF A/C 100": "REF A/C", "SWM TEK102": "SWM TEK", "DRAFT   062": "DRAFT",
         "Construction Technology (CNSTR) 110": "CNSTR", "CRPNTRY 132": "CRPNTRY", "AUTO G160": "AUTO", "CIS101": "CIS"}
check("course_codes() reads the prefix before the number, most specific first",
      all(F.course_codes(c)[0] == want for c, want in cases.items()), {c: F.course_codes(c) for c in cases})
check("the first token stays a candidate, so an old resolution still resolves",
      all(F.course_code(c) in F.course_codes(c) for c in cases))
inp = F.load_inputs()
ref = F.Reference(inp["subj_map"], inp["csr"], inp.get("aliases"))
want = {"REF A/C 100": "HVAC", "CRPNTRY 132": "CARP", "DRAFT   062": "DRAF",
        "Construction Technology (CNSTR) 110": "CNST", "SWM TEK102": "ENVS", "AUTO G160": "AUTO"}
got = {c: ref.of_course(c)[0] for c in want}
check("the reference maps the five prefixes to Sam's subjects (and AUTO G160 stays AUTO)", got == want, got)

print("\n%d checks, %d failed" % (count[0], len(fails)))
sys.exit(1 if fails else 0)
