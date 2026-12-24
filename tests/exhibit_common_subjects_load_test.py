#!/usr/bin/env python3
"""The Exhibits production filing's common subjects load, note 2 of 3 (kb/_exhibit_common_subjects_load.py).
Sam approved the filing 2026-12-04, 5:03 PM PT; his Dec 5 workbook was saved 8:24 AM PT.

What has to stay true:
  - the Dec 4 CSV (the record of the first load) has 2,460 rows and no duplicate group_id;
  - the plan over the Dec 4 CSV writes exactly the delta rows (Sam, Exhibits 60+, Exhibits 90+), fewer the
    held titles' rows; none for an "existing" row, a held title or a " | " title; the held set is detected and
    equals the six named titles;
  - every written code is in the Common Subjects Pick List, and a code outside it is refused;
  - only subj_override and subj_source are written, under the one cohort;
  - a person's save newer than the ruling is skipped and listed; an older one yields to Sam's word, never to a guess;
  - the receipt is written before the first write and names every row with its before-image; a person's address
    never reaches it (a label and a sha256), the exact one goes to the private store first;
  - --undo deletes what was inserted and restores each before-image, holding out a row changed since;
  - the committed kb files that carry local subject codes are byte-identical before and after a preview;
  - the workflow is dispatch-only, preview by default, and writes only from main.
The Dec 5 file (the loader's CSV_PATH):
  - 2,666 rows; 453 titles to write; the held six and the 17 " | " titles as on Dec 4; unknown sources refuse;
  - against a live state holding the Dec 4 load (rebuilt from its committed receipt), the written rows compare
    equal and stay untouched: 206 inserts (127 accepted guesses, 79 Sam) and one guarded update, Game Design
    Advanced, COMP to ITIS, with its before-image;
  - a Dec 5 Sam row yields to a person's save after 2026-12-05T16:24Z and overrides one before it; a Dec 4 Sam
    row keeps the Dec 4 cutoff; an accepted guess never overwrites a person's save of any date.
The Dec 6 corrections filing (Sam, 7:33 AM PT, "ok as built"):
  - the guard reads the effective subject (the stored subj_override, else the Catalog's): an update, an insert, a
    pin insert, already, and a skip of any other value; inserts carry a null before-image and the undo deletes them;
  - a save over the declared 166 rows is refused before any write;
  - against the live state run 47673513709's preview receipt records (with the Catalog subjects in
    tests/fixtures/exhibit_corrections_catalog_2026-12-06.json): 24 updates, 56 inserts, 3 pin inserts,
    1 already, 0 skipped, 83 titles, 166 rows; the save and its undo round-trip exactly.
Run from the repo root: python3 tests/exhibit_common_subjects_load_test.py
"""
import copy
import hashlib
import json
import os
import sys
import tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hunt_recheck import recheck_ok  # noqa: E402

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
    """kb_curation in memory: {(course_id, field): row}."""

    def __init__(self, rows=()):
        self.rows = {(r["course_id"], r["field"]): dict(r) for r in rows}
        self.calls = []

    def subjects(self):
        out = {}
        for (cid, f), r in self.rows.items():
            if cid.startswith(L.KEY_PREFIX) and f in L.FIELDS:
                out.setdefault(cid[len(L.KEY_PREFIX):], {})[f] = dict(r)
        return out

    def _match(self, k, guard):
        r = self.rows.get(k)
        return r is not None and all(r.get(g) == v for g, v in guard.items())

    def insert(self, rows):
        self.calls.append(("insert", len(rows)))
        got = []
        for r in rows:
            k = (r["course_id"], r["field"])
            if k not in self.rows:
                self.rows[k] = dict(r, reviewed_at="2026-12-06T00:00:00+00:00")
                got.append(dict(r))
        return got

    def patch(self, cid, field, guard, values):
        self.calls.append(("patch", cid, field))
        if not self._match((cid, field), guard):
            return []
        self.rows[(cid, field)].update(values)
        return [dict(self.rows[(cid, field)])]

    def delete(self, cid, field, guard):
        self.calls.append(("delete", cid, field))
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


def row(title, field, value, who, when):
    return {"course_id": L.KEY_PREFIX + title, "field": field, "value": value, "reviewer_email": who,
            "reviewed_at": when}


# ── the Dec 4 CSV, the record of the first load ─────────────────────────────
ROWS = L.read_csv(L.DEC4_CSV_PATH)
PICK = L.pick_list(former=True, hidden=True)   # the Dec 4 and Dec 5 files as filed
check("the Dec 4 CSV has 2,460 rows", len(ROWS) == 2460)
check("no duplicate group_id", len({r["group_id"] for r in ROWS}) == len(ROWS))
check("no carriage return or stray space survives the read",
      not any("\r" in v or v != v.strip() for r in ROWS for v in r.values()))
src = {}
for r in ROWS:
    src[r["source"]] = src.get(r["source"], 0) + 1
check("the sources are 2,210 existing, 155 Sam, 90 Exhibits 60+, 5 Exhibits 90+",
      src == {"existing": 2210, "Sam": 155, "Exhibits 60+": 90, "Exhibits 90+": 5}, src)
check("the held set is detected and is exactly the six titles", L.held_titles(ROWS) == L.HELD_TITLES)

T = L.targets(ROWS, PICK)
held_delta = sum(1 for r in ROWS if r["title"] in L.HELD_TITLES and r["source"] != "existing")
delta_rows = [r for r in ROWS if r["source"] != "existing" and r["title"] not in L.HELD_TITLES]
check("the held titles drop %d delta row(s) (Engineering Design Graphics' two 60+ rows)" % held_delta,
      held_delta == T["held_delta_rows"] == 2)
check("the targets carry exactly the delta rows: 250 less the held = 248 rows",
      sum(x["delta_rows"] for x in T["targets"]) == len(delta_rows) == 248)
check("248 rows key 247 titles (Creating Accessible Materials is two Sam groups)",
      len(T["targets"]) == len({r["title"] for r in delta_rows}) == 247)
tt = {x["title"] for x in T["targets"]}
check("no held title is a target", not (tt & L.HELD_TITLES))
check("no ' | ' title is a target, and 17 are skipped, all existing",
      not any(" | " in t for t in tt) and len(T["pipe"]) == 17 and all(p["source"] == "existing" for p in T["pipe"]))
existing_only = {r["title"] for r in ROWS if r["title"] not in L.HELD_TITLES and " | " not in r["title"]} - \
    {r["title"] for r in delta_rows}
check("no title that is existing alone is a target", not (tt & existing_only))
check("every target code is in the Pick List", all(x["code"] in PICK for x in T["targets"]))
check("subj_source words follow the source",
      all(x["subj_source"] == {"Sam": "Sam, Exhibits production filing Dec 4, 2026",
                               "Exhibits 60+": "Exhibits guess at 60+",
                               "Exhibits 90+": "Exhibits guess at 90+"}[x["source"]] for x in T["targets"]))
adobe = next(x for x in T["targets"] if x["title"] == "Adobe Photoshop 1")
check("a title with an existing and a Sam group takes Sam's word", adobe["source"] == "Sam")

# Refusals.
bad = copy.deepcopy(ROWS)
next(r for r in bad if r["source"] == "Sam")["final_subject_code"] = "ZZZZ"
try:
    L.targets(bad, PICK)
    check("a code outside the Pick List is refused", False)
except SystemExit:
    check("a code outside the Pick List is refused", True)
bad = copy.deepcopy(ROWS)
bad.append(dict(bad[0], group_id="G9999", final_subject_code="ACCT"))
try:
    L.targets(bad, PICK)
    check("a seventh conflicting title is refused", False)
except SystemExit:
    check("a seventh conflicting title is refused", True)

# ── preview over the committed CSV with nothing live ────────────────────────
P = L.plan(T, {}, {})
check("with nothing live, every target inserts", len(P["ops"]) == 247 and all(o["action"] == "insert" for o in P["ops"]))
fields = {r["field"] for o in P["ops"] for r in o["rows"]}
check("only subj_override and subj_source are written", fields == {"subj_override", "subj_source"})
check("every row carries the one cohort", {r["reviewer_email"] for o in P["ops"] for r in o["rows"]} == {L.COHORT})
check("every written subj_override is in the Pick List",
      all(r["value"] in PICK for o in P["ops"] for r in o["rows"] if r["field"] == "subj_override"))
check("the plan writes 494 rows", sum(len(o["rows"]) for o in P["ops"]) == 494)

# ── the live cases, on a small slice ────────────────────────────────────────
sam = [x for x in T["targets"] if x["source"] == "Sam"]
guess = [x for x in T["targets"] if x["source"] == "Exhibits 60+"]
a, b, c, d, e = sam[0], sam[1], sam[2], sam[3], sam[4]
g1, g2 = guess[0], guess[1]
other = lambda x: next(p for p in sorted(PICK) if p != x["code"])  # noqa: E731
person = "curator@example.org"
live_rows = [
    row(a["title"], "subj_override", other(a), "exhibit-subject-s638@bot", "2026-11-20T00:00:00+00:00"),  # bot, update
    row(a["title"], "subj_source", "courses, one college", "exhibit-subject-s638@bot", "2026-11-20T00:00:00+00:00"),
    row(b["title"], "subj_override", other(b), person, "2026-12-05T03:00:00+00:00"),                       # person newer
    row(c["title"], "subj_override", other(c), person, "2026-11-01T00:00:00+00:00"),                       # person older
    row(d["title"], "subj_override", d["code"], "csr-s717@bot", "2026-11-01T00:00:00+00:00"),              # already
    row(g1["title"], "subj_override", other(g1), person, "2026-10-01T00:00:00+00:00"),                     # guess vs person
    row(g2["title"], "subj_override", other(g2), "exhibit-subject-s638@bot", "2026-11-01T00:00:00+00:00"), # guess vs bot
    row("Unrelated", "discipline_override", "X", person, "2026-10-01T00:00:00+00:00"),
]
SLICE = dict(T, targets=[a, b, c, d, e, g1, g2], existing=T["existing"][:3])
cur = FakeCuration(live_rows)
before_db = copy.deepcopy(cur.rows)
P2 = L.plan(SLICE, cur.subjects(), {})
acts = {o["title"]: o["action"] for o in P2["ops"]}
check("a bot's different subject takes a guarded update", acts.get(a["title"]) == "update")
check("a person's save after the ruling is skipped and listed",
      b["title"] not in acts and any(s["title"] == b["title"] and "after the ruling" in s["why"] for s in P2["skipped"]))
check("a person's save before the ruling yields to Sam's word", acts.get(c["title"]) == "update")
check("a live subject equal to the filing's is left as it stands",
      d["title"] not in acts and any(x["title"] == d["title"] for x in P2["already"]))
check("a title with nothing live inserts", acts.get(e["title"]) == "insert")
check("a guess never overwrites a person's save", g1["title"] not in acts and any(
    s["title"] == g1["title"] and "guess" in s["why"] for s in P2["skipped"]))
check("a guess replaces a bot's different subject", acts.get(g2["title"]) == "update")
# (a) A guess over a person's OLDER save (2026-10-01, before the ruling) is skipped and listed with both codes.
gs = [s for s in P2["skipped"] if s["title"] == g1["title"]]
check("(a) a guess over a person's older save is skipped, listed with the filing's and the person's codes",
      len(gs) == 1 and gs[0]["file_code"] == g1["code"] and gs[0]["saved_code"] == other(g1)
      and gs[0]["hunt_row"] == L.HELD_HUNT_ROW and not L.newer_than_ruling(live_rows[5]))
lines2 = []
L.describe(SLICE, P2, "preview", out=lines2.append)
check("(a) the printed preview shows both codes and the hunt row for that skip",
      any(g1["title"] in ln and g1["code"] in ln and other(g1) in ln and L.HELD_HUNT_ROW in ln for ln in lines2))
# (b) A Sam row still updates over a person's older save, its before-image the person's code.
oc = next(o for o in P2["ops"] if o["title"] == c["title"])
check("(b) a Sam row still updates over a person's older save",
      c["source"] == "Sam" and oc["action"] == "update" and oc["rows"][0]["before"]["value"] == other(c)
      and oc["rows"][0]["value"] == c["code"])

with tempfile.TemporaryDirectory() as tmp:
    out_dir, index_dir = os.path.join(tmp, "out"), os.path.join(tmp, "index")
    st = FakeStorage()
    order = []
    real_insert = cur.insert

    def spy_insert(rows):
        order.append(("insert", any(n.startswith("saved_") for n in os.listdir(out_dir)), len(st.objects)))
        return real_insert(rows)
    cur.insert = spy_insert
    res = L.save(P2, SLICE, cur, storage=st, run_id="1", out_dir=out_dir, index_path=index_dir, out=lambda *_: None)
    check("the receipt and the private before-addresses exist before the first write",
          order and order[0][1] and order[0][2] == 1)
    rec = json.load(open(res["receipt"], encoding="utf-8"))
    text = open(res["receipt"], encoding="utf-8").read()
    check("the receipt names every planned row", sum(len(o["rows"]) for o in rec["ops"]) == 8
          and all(r["result"] == "written" for o in rec["ops"] for r in o["rows"]))
    imgs = {(r["course_id"], r["field"]): r["before"] for o in rec["ops"] for r in o["rows"]}
    ka = (L.KEY_PREFIX + a["title"], "subj_override")
    check("a bot's before-image is exact", imgs[ka] == {"value": other(a), "reviewed_at": "2026-11-20T00:00:00+00:00",
                                                        "reviewer_email": "exhibit-subject-s638@bot",
                                                        "reviewer_label": "exhibit-subject-s638@bot"})
    kc = (L.KEY_PREFIX + c["title"], "subj_override")
    check("a person's before-image keeps the value and a sha256, never the address",
          imgs[kc]["value"] == other(c) and imgs[kc]["reviewer_email"] is None
          and imgs[kc]["reviewer_sha256"] == hashlib.sha256(person.encode()).hexdigest() and person not in text)
    check("an insert's before-image is empty", imgs[(L.KEY_PREFIX + e["title"], "subj_override")] is None)
    check("the private entry is indexed", os.path.exists(os.path.join(index_dir, rec["private_before"]["name"] + ".json")))
    check("the live store holds the filing's codes under the cohort",
          all(cur.rows[(L.KEY_PREFIX + x["title"], "subj_override")]["value"] == x["code"]
              and cur.rows[(L.KEY_PREFIX + x["title"], "subj_override")]["reviewer_email"] == L.COHORT
              for x in (a, c, e, g2)))
    check("the person's newer save and the guarded person row are untouched",
          cur.rows[(L.KEY_PREFIX + b["title"], "subj_override")] == before_db[(L.KEY_PREFIX + b["title"], "subj_override")]
          and cur.rows[(L.KEY_PREFIX + g1["title"], "subj_override")]
          == before_db[(L.KEY_PREFIX + g1["title"], "subj_override")])
    changed = {k for k in set(cur.rows) | set(before_db) if cur.rows.get(k) != before_db.get(k)}
    check("no field but subj_override and subj_source changed", {k[1] for k in changed} <= set(L.FIELDS))

    # A curator edits one written row after the load: the undo holds it out.
    ke = (L.KEY_PREFIX + e["title"], "subj_override")
    cur.rows[ke].update(value="ACCT", reviewer_email=person)
    u = L.undo(cur, os.path.basename(res["receipt"]), storage=st, out_dir=out_dir, index_path=index_dir,
               out=lambda *_: None)
    check("undo restores every row but the one a curator changed", u["restored"] == 7 and u["held"] == 1)
    expect = dict(before_db)
    expect[ke] = cur.rows[ke]
    expect.pop((L.KEY_PREFIX + e["title"], "subj_source"), None)
    check("undo puts back each before-image (a person's address included) and deletes each insert",
          {k: v for k, v in cur.rows.items() if k != ke} == {k: v for k, v in expect.items() if k != ke})
    check("the undo receipt is filed", os.path.exists(u["receipt"]))

# A run with a person's before-row and no private store writes nothing.
cur2 = FakeCuration([row(c["title"], "subj_override", other(c), person, "2026-11-01T00:00:00+00:00")])
P3 = L.plan(dict(T, targets=[c], existing=[]), cur2.subjects(), {})
with tempfile.TemporaryDirectory() as tmp:
    try:
        L.save(P3, T, cur2, storage=None, out_dir=tmp, out=lambda *_: None)
        check("no private store, no write", False)
    except SystemExit:
        check("no private store, no write", not cur2.calls)

# The existing comparison lists a mismatch and never writes.
ex = T["existing"][0]
cur3 = FakeCuration([row(ex["title"], "subj_override", other(ex), "csr-s717@bot", "2026-11-01T00:00:00+00:00")])
P4 = L.plan(dict(T, targets=[], existing=[ex, T["existing"][1]]), cur3.subjects(), {T["existing"][1]["title"]: None})
check("an existing title that differs live is listed", [m["title"] for m in P4["compare"]["mismatch"]] == [ex["title"]])
check("an existing title is never written", not P4["ops"])

# ── a preview run leaves the committed kb files byte-identical ──────────────
WATCH = ["kb/discipline_canonical_subj4.json", "kb/reference/subject_discipline_map.json", "kb/exhibits_adoption.json",
         "credential_reference_data.js", "kb/reference/exhibits_production_2026-12-04/common_subjects.csv",
         "kb/reference/exhibits_production_2026-12-05/common_subjects.csv",
         "kb/exhibit_subject_out/worklist.json"]


def digest():
    return {p: hashlib.sha256(open(os.path.join(ROOT, p), "rb").read()).hexdigest()
            for p in WATCH if os.path.exists(os.path.join(ROOT, p))}


was = digest()
with tempfile.TemporaryDirectory() as tmp:
    cur4 = FakeCuration()
    r = L.run("preview", cur=cur4, out_dir=tmp, out=lambda *_: None)
    check("a preview reads the Dec 5 file, plans 453 titles and writes no row",
          r["planned"] == 453 and not cur4.calls and not cur4.rows)
    check("a preview files only its report", os.listdir(tmp) == [os.path.basename(r["report"])])
check("the kb files that carry local subject codes are byte-identical after a preview", digest() == was)

# ── the titles the Catalog does not hold yet, and the held titles' hunt row ─
# The four were added to the Catalog by the 2026-12-14 daily run (8f5d953a: kb/credentials.json,
# credential_reference_data.js and kb/unified_titles.json), so the live Catalog lacks none. The rule is pinned
# against the live Catalog less those four, as it stood before that run; the live Catalog must now hold every target.
FOUR = ["Adult Nursing", "Adult Nursing Laboratory", "Agricultural Practices for Food Safety",
        "Environment Effects on Food Borne Pathogens"]
# S820 (2026-12-16): the pair re-point of Dec 15 moved the only exhibit of a filed target ("Field Studies and Seminar
# 1", Sam's IDST) to its Industry Certification canonical, and the old title was retired. A target that left the
# Catalog that way is known through the retire ledger (kb/unclassified_fold/retires.json): the ledger must send it to
# a title the Catalog holds. Any other missing target still fails here.
import credential_aliases as _CA  # noqa: E402
_LEDGER = _CA.ledger(ROOT)
_RAW_CAT = L.catalog_titles()
MOVED = sorted(x["title"] for x in L.not_in_catalog(T, _RAW_CAT)
               if any(tgt in _RAW_CAT for tgt in _LEDGER.get(x["title"], [])))
LIVE_CAT = _RAW_CAT | set(MOVED)
check("the live Catalog holds the four since the 2026-12-14 daily run, and a target missing from it is one the retire "
      "ledger sends to a title the Catalog holds (%d: %s)" % (len(MOVED), ", ".join(MOVED)),
      all(t in _RAW_CAT for t in FOUR) and L.not_in_catalog(T, LIVE_CAT) == []
      and all(m not in _RAW_CAT for m in MOVED), L.not_in_catalog(T, LIVE_CAT))
NIC = L.not_in_catalog(T, LIVE_CAT - set(FOUR))
check("the preview lists the four targets the Catalog does not hold yet",
      [(x["title"], x["group_ids"]) for x in NIC] == [
          ("Adult Nursing", ["G0101"]), ("Adult Nursing Laboratory", ["G0102"]),
          ("Agricultural Practices for Food Safety", ["G0125"]),
          ("Environment Effects on Food Borne Pathogens", ["G1052"])], NIC)
lines = []
L.describe(dict(T, not_in_catalog=NIC), P, None, out=lines.append)
text = "\n".join(lines)
check("the printed plan names each title not in the Catalog", all(x["title"] in text for x in NIC))
check("the printed plan cites the held titles' hunt row", L.HELD_HUNT_ROW in text)
seeds = json.load(open(os.path.join(ROOT, "kb", "reference", "area_hunt_seeds.json"), encoding="utf-8"))
hunt = [r for r in seeds["rows"] if r["id"] == L.HELD_HUNT_ROW]
# 20 since #4259: the 16 held groups and the 4 the Dec 4 filing names that the Catalog does not hold yet.
check("the hunt row exists once, in exhibits, freeing the 16 held groups and the 4 not in the Catalog",
      len(hunt) == 1 and hunt[0]["area"] == "exhibits" and hunt[0]["frees"].get("n") == 20
      and str(hunt[0]["frees"].get("what", "")).startswith("exhibit groups"))
check("the hunt row names every held title",
      len(hunt) == 1 and all(any(e.startswith(t + ":") for e in hunt[0]["examples"]) for t in L.HELD_TITLES))
check("the hunt row is the Dec 4 filing hold, owned by Exhibits, rechecked 2026-12-12 or later with a note, covering guesses too",
      len(hunt) == 1 and hunt[0]["what_is_unreachable"] == "exhibit title subject held from the Dec 4 filing"
      and hunt[0]["owner"] == "Exhibits" and recheck_ok(hunt[0], "2026-12-12")
      and "guess" in hunt[0]["reason"] and "preview" in hunt[0]["reason"])
check("the 16 the hunt row frees are the held titles' groups", sum(len(h["groups"]) for h in T["held"]) == 16)

# ── the Dec 5 file ──────────────────────────────────────────────────────────
check("the loader reads the Dec 5 file", L.CSV_PATH.endswith(os.path.join("exhibits_production_2026-12-05",
                                                                           "common_subjects.csv")))
ROWS5 = L.read_csv()
check("the Dec 5 CSV has 2,666 rows and no duplicate group_id",
      len(ROWS5) == 2666 and len({r["group_id"] for r in ROWS5}) == 2666)
src5 = {}
for r in ROWS5:
    src5[r["source"]] = src5.get(r["source"], 0) + 1
check("the Dec 5 sources are 2,210 existing, 234 Sam, 127 accepted guesses, 90 Exhibits 60+, 5 Exhibits 90+",
      src5 == {"existing": 2210, "Sam": 234, L.ACCEPTED: 127, "Exhibits 60+": 90, "Exhibits 90+": 5}, src5)
DEC4_BY_GID = {r["group_id"]: r for r in ROWS}
NEW5 = [r for r in ROWS5 if r["group_id"] not in DEC4_BY_GID]
check("the Dec 5 file holds every Dec 4 group and adds 206", len(ROWS5) - len(NEW5) == len(ROWS) and len(NEW5) == 206)
T5 = L.targets(ROWS5, PICK)
check("the Dec 5 plan has 453 titles to write", len(T5["targets"]) == 453)
check("the Dec 5 held set is the same six", {h["title"] for h in T5["held"]} == L.HELD_TITLES
      and sum(len(h["groups"]) for h in T5["held"]) == 16)
check("the Dec 5 plan skips the same 17 ' | ' titles",
      len(T5["pipe"]) == 17 and sorted(p["title"] for p in T5["pipe"]) == sorted(p["title"] for p in T["pipe"]))
check("every Dec 5 target code is in the Pick List", all(x["code"] in PICK for x in T5["targets"]))
by5 = {x["title"]: x for x in T5["targets"]}
new_titles = {r["title"] for r in NEW5}
check("the 206 new groups are 206 new titles, none of them a Dec 4 target",
      len(new_titles) == 206 and not (new_titles & tt) and new_titles <= set(by5))
check("the new titles are 127 accepted guesses and 79 Sam",
      sorted(by5[t]["source"] for t in new_titles).count(L.ACCEPTED) == 127
      and sorted(by5[t]["source"] for t in new_titles).count("Sam") == 79)
check("a new Sam title is Dec 5's word, with the Dec 5 cutoff and words",
      all(by5[t]["filing"] == "Dec 5" and by5[t]["cutoff"] == "2026-12-05T16:24:00Z"
          and by5[t]["subj_source"] == "Sam, Exhibits production filing Dec 5, 2026"
          for t in new_titles if by5[t]["source"] == "Sam"))
check("an accepted guess carries its own words",
      all(by5[t]["subj_source"] == "Sam accepted an Exhibits guess, Exhibits production filing Dec 5, 2026"
          for t in new_titles if by5[t]["source"] == L.ACCEPTED))
gda = by5["Game Design Advanced"]
check("Game Design Advanced is Sam's Dec 5 word, ITIS",
      gda["code"] == "ITIS" and gda["source"] == "Sam" and gda["filing"] == "Dec 5")
dec4_targets = [x for x in T5["targets"] if x["title"] in tt]
check("every other Dec 4 target keeps its Dec 4 code, filing, cutoff and words",
      len(dec4_targets) == 247 and all(
          (by5[x["title"]]["code"], by5[x["title"]]["source"], by5[x["title"]]["filing"], by5[x["title"]]["cutoff"],
           by5[x["title"]]["subj_source"]) == (x["code"], x["source"], "Dec 4", L.CUTOFF, x["subj_source"])
          for x in T["targets"] if x["title"] != "Game Design Advanced"))
check("the Dec 4 file alone still yields 247 targets, all Dec 4",
      len(L.targets(ROWS, PICK)["targets"]) == 247 and all(x["filing"] == "Dec 4" for x in T["targets"]))
P5 = L.plan(T5, {}, {})
check("with nothing live, the Dec 5 plan inserts 453 titles, 906 rows",
      len(P5["ops"]) == 453 and all(o["action"] == "insert" for o in P5["ops"])
      and sum(len(o["rows"]) for o in P5["ops"]) == 906)
NIC5 = L.not_in_catalog(T5, LIVE_CAT - set(FOUR))
check("every new Dec 5 title is already known to the Catalog", [x["title"] for x in NIC5] == [x["title"] for x in NIC]
      and L.not_in_catalog(T5, LIVE_CAT) == [])

# Unknown source labels still refuse.
for label in ("Sam (typed)", "Exhibits 70+", "sam"):
    bad = copy.deepcopy(ROWS5)
    next(r for r in bad if r["source"] == L.ACCEPTED)["source"] = label
    try:
        L.targets(bad, PICK)
        check("an unknown source %r is refused" % label, False)
    except SystemExit as ex:
        check("an unknown source %r is refused" % label, "unknown source" in str(ex))

# ── against a live state that already holds the Dec 4 load ──────────────────
RECEIPT4 = os.path.join(ROOT, "kb", "exhibit_subject_out", "production", "saved_2026-12-05T16-05-38Z.json")
rec4 = json.load(open(RECEIPT4, encoding="utf-8"))
live4 = []
for o in rec4["ops"]:
    for r in o["rows"]:
        if r["result"] == "written":
            live4.append(row(o["title"], r["field"], r["value"], L.COHORT, rec4["written_at"]))
for x in rec4["already"]:       # the 15 the Dec 4 load found already as filed, each saved by a procedure cohort
    live4.append(row(x["title"], "subj_override", x["code"], x["saved_by"], "2026-11-01T00:00:00+00:00"))
check("the Dec 4 receipt rebuilds 464 written rows and 15 already as filed",
      sum(1 for r in live4 if r["reviewer_email"] == L.COHORT) == 464 and len(rec4["already"]) == 15
      and all(x["saved_by"].endswith("@bot") for x in rec4["already"]))
cur5 = FakeCuration(live4)
before5 = copy.deepcopy(cur5.rows)
PL = L.plan(T5, cur5.subjects(), {})
ins = [o for o in PL["ops"] if o["action"] == "insert"]
upd = [o for o in PL["ops"] if o["action"] == "update"]
check("against the Dec 4 load: 206 inserts, 127 accepted guesses and 79 Sam",
      len(ins) == 206 and sum(o["source"] == L.ACCEPTED for o in ins) == 127
      and sum(o["source"] == "Sam" for o in ins) == 79 and {o["title"] for o in ins} == new_titles)
check("against the Dec 4 load: one update, Game Design Advanced, COMP to ITIS, its before-image the cohort's COMP",
      [o["title"] for o in upd] == ["Game Design Advanced"]
      and upd[0]["rows"][0]["before"]["value"] == "COMP" and upd[0]["rows"][0]["value"] == "ITIS"
      and upd[0]["rows"][0]["before"]["reviewer_email"] == L.COHORT
      and upd[0]["rows"][1]["value"] == "Sam, Exhibits production filing Dec 5, 2026")
check("against the Dec 4 load: the other 246 targets compare equal, nothing skipped",
      len(PL["already"]) == 246 and not PL["skipped"])
with tempfile.TemporaryDirectory() as tmp:
    res5 = L.save(PL, T5, cur5, storage=None, run_id="5", out_dir=tmp, out=lambda *_: None)
    rec5 = json.load(open(res5["receipt"], encoding="utf-8"))
    check("the Dec 5 save writes 414 rows (206 x 2 inserted, 2 updated), receipt naming both cutoffs",
          res5["written"] == 414 and rec5["cutoffs"] == {"Dec 4": L.CUTOFF, "Dec 5": "2026-12-05T16:24:00Z"})
gk = L.KEY_PREFIX + "Game Design Advanced"
changed5 = {k for k in set(cur5.rows) | set(before5) if cur5.rows.get(k) != before5.get(k)}
check("every row the Dec 4 load wrote stays untouched but Game Design Advanced's two",
      all(cur5.rows[k] == v for k, v in before5.items() if k[0] != gk)
      and {k for k in changed5 if k in before5} == {(gk, "subj_override"), (gk, "subj_source")})
check("only subj_override and subj_source are written", {k[1] for k in changed5} == set(L.FIELDS))

# ── the cutoff for a Dec 5 Sam row, and an accepted guess over a person's save ──
s5 = next(by5[t] for t in sorted(new_titles) if by5[t]["source"] == "Sam")
s4 = next(x for x in T5["targets"] if x["source"] == "Sam" and x["filing"] == "Dec 4")
ag = [by5[t] for t in sorted(new_titles) if by5[t]["source"] == L.ACCEPTED][:3]


def one(x, live_row):
    pl = L.plan(dict(T5, targets=[x], existing=[]), FakeCuration([live_row]).subjects(), {})
    return pl["ops"][0]["action"] if pl["ops"] else ("skipped", pl["skipped"][0])


# A person's save between the Dec 4 ruling and Sam's Dec 5 workbook: older than his Dec 5 word.
mid = "2026-12-05T16:00:00+00:00"
late = "2026-12-05T16:30:00+00:00"
check("a Dec 5 Sam row overrides a person's save before 16:24Z (here 16:00Z)",
      one(s5, row(s5["title"], "subj_override", other(s5), person, mid)) == "update")
got = one(s5, row(s5["title"], "subj_override", other(s5), person, late))
check("a Dec 5 Sam row yields to a person's save after 16:24Z (here 16:30Z), skipped under the hunt row",
      got[0] == "skipped" and "after the ruling" in got[1]["why"] and got[1]["hunt_row"] == L.HELD_HUNT_ROW
      and got[1]["saved_code"] == other(s5))
got = one(s4, row(s4["title"], "subj_override", other(s4), person, mid))
check("a Dec 4 Sam row keeps the Dec 4 cutoff: a person's save at 16:00Z Dec 5 wins",
      got[0] == "skipped" and "after the ruling" in got[1]["why"])
for when in ("2026-10-01T00:00:00+00:00", mid, late):
    got = one(ag[0], row(ag[0]["title"], "subj_override", other(ag[0]), person, when))
    check("an accepted guess never overwrites a person's save at %s" % when,
          got[0] == "skipped" and got[1]["hunt_row"] == L.HELD_HUNT_ROW and got[1]["file_code"] == ag[0]["code"])
check("an accepted guess replaces a procedure cohort's different subject",
      one(ag[1], row(ag[1]["title"], "subj_override", other(ag[1]), "exhibit-subject-s638@bot", late)) == "update")
lines5 = []
pl5 = L.plan(dict(T5, targets=[ag[2]], existing=[]),
             FakeCuration([row(ag[2]["title"], "subj_override", other(ag[2]), person, late)]).subjects(), {})
L.describe(dict(T5, targets=[ag[2]]), pl5, "preview", out=lines5.append)
check("the preview lists an accepted guess held by a person's save, with both codes and the hunt row",
      any(ag[2]["title"] in ln and ag[2]["code"] in ln and other(ag[2]) in ln and L.HELD_HUNT_ROW in ln
          for ln in lines5))

# ── the Dec 6 corrections filing (Sam, 2026-12-06 7:33 AM PT, "ok as built") ─
# The production targets before anything below touches the corrections path: they must come out the same after.
DEC4_BEFORE = copy.deepcopy(L.targets(L.read_csv(L.DEC4_CSV_PATH), PICK))
DEC5_BEFORE = copy.deepcopy(L.targets(L.read_csv(L.CSV_PATH), PICK))
CR = L.read_corrections()


def _refuses(fn):
    try:
        fn()
    except SystemExit as e:
        return str(e)
    return ""


_TMPD = tempfile.mkdtemp()


def rows_path_with_code(code):
    """The corrections file with its second row's new_code replaced by `code`, in a temporary file."""
    lines = open(L.CORR_CSV_PATH, encoding="utf-8").read().splitlines()
    path = os.path.join(_TMPD, "code_%s.csv" % code)
    open(path, "w", encoding="utf-8").write("\n".join(lines[:2] + [lines[2].replace(",%s," % CR[1]["new_code"],
                                                                                    ",%s," % code, 1)]) + "\n")
    return path

check("the corrections file parses: 84 rows, 84 distinct titles",
      len(CR) == L.CORR_ROWS == 84 and len({r["title"] for r in CR}) == 84)
check("the corrections file is LF only, with the filing's eight columns",
      b"\r" not in open(L.CORR_CSV_PATH, "rb").read() and list(CR[0]) == L.CORR_COLUMNS)
check("the corrections file's live sources: 75 existing, 5 Exhibits 60+, 2 Sam, 2 Sam (accepted Exhibits guess); 79 "
      "overwrite a person's save",
      {k: sum(1 for r in CR if r["live_source"] == k) for k in {r["live_source"] for r in CR}}
      == {"existing": 75, "Exhibits 60+": 5, "Sam": 2, "Sam (accepted Exhibits guess)": 2}
      and sum(1 for r in CR if r["overwrites_person_save"] == "yes") == 79)
check("every new_code is in the Common Subjects Pick List", all(r["new_code"] in PICK for r in CR))
CUR = L.current_pick_list()
check("every new_code is a CURRENT Pick List code (former codes do not count)", all(r["new_code"] in CUR for r in CR))
_orig_pick = L.pick_list
L.pick_list = lambda path=L.PICK_LIST, former=True: (CUR | {"ZZZF"}) if former else CUR
check("the corrections check asks pick_list for current codes only where it takes former=",
      "ZZZF" not in L.current_pick_list()
      and "Pick List" in _refuses(lambda: L.read_corrections(rows_path_with_code("ZZZF"))))
L.pick_list = _orig_pick
check("no row keeps its code", all(r["current_code"] != r["new_code"] for r in CR))
check("none of the seven held titles is in the file, and the held set is the seven Sam named",
      not ({r["title"] for r in CR} & L.CORR_HELD) and L.CORR_HELD == {
          "Blueprint Reading 1", "Emergency Medical Technician", "Engineering Design Graphics",
          "Residential Electrician Journeyman Certificate", "AP Seminar", "CLEP Introductory Business Law",
          "CLEP Natural Sciences"})


with tempfile.TemporaryDirectory() as tmp:
    src_lines = open(L.CORR_CSV_PATH, encoding="utf-8").read().splitlines()
    bad = os.path.join(tmp, "bad.csv")
    open(bad, "w", encoding="utf-8").write("\n".join(src_lines[:2] + [src_lines[2].replace(",%s," % CR[1]["new_code"],
                                                                                         ",ZZZQ,", 1)]) + "\n")
    msg = _refuses(lambda: L.read_corrections(bad))
    check("a new_code outside the Pick List stops the run and is named", "ZZZQ" in msg and "Pick List" in msg, msg)
    held_line = src_lines[1].replace(CR[0]["title"], "AP Seminar", 1)
    open(bad, "w", encoding="utf-8").write("\n".join([src_lines[0], held_line]) + "\n")
    check("a held title in the file stops the run", "held title" in _refuses(lambda: L.read_corrections(bad)))
    open(bad, "w", encoding="utf-8").write("\n".join([src_lines[0], src_lines[1], src_lines[1]]) + "\n")
    check("a title twice stops the run", "twice" in _refuses(lambda: L.read_corrections(bad)))
check("run_corrections refuses rows a caller passes with a code outside the Pick List",
      "ZZZQ" in _refuses(lambda: L.run_corrections(rows=[dict(CR[0], new_code="ZZZQ")], out=lambda *_: None)))

PERSON2 = "curator@example.edu"


def corr_live(rows):
    """A live state as the filing found it: each title's subj_override is current_code (a person's save where the
    filing says it overwrites one, else the load cohort) with its subj_source beside it."""
    out = []
    for i, r in enumerate(rows):
        who = PERSON2 if r["overwrites_person_save"] == "yes" else L.COHORT
        when = "2026-11-%02dT10:00:00+00:00" % (1 + i % 28)
        out.append(row(r["title"], "subj_override", r["current_code"], who, when))
        out.append(row(r["title"], "subj_source", "words %d" % i, who, when))
    return out


# The synthetic state: every title stored at current_code. Its save covers 83 of the 84 titles (166 rows, the
# declared ceiling); all 84 (168 rows) is refused below.
CRS = CR[:83]
curC = FakeCuration(corr_live(CRS) + [row("Unrelated", "discipline_override", "X", PERSON2, "2026-10-01T00:00:00+00:00")])
originalC = copy.deepcopy(curC.rows)
with tempfile.TemporaryDirectory() as tmp:
    linesC = []
    rp = L.run_corrections("preview", cur=curC, rows=CRS, catalog={}, out_dir=tmp, out=linesC.append)
    check("the preview against a stored current_code for each title: 83 updates, 166 rows, 0 skipped",
          rp["planned"] == 83 and rp["rows"] == 166 and not rp["plan"]["skipped"], linesC[:1])
    check("the preview writes nothing", curC.rows == originalC and not [c for c in curC.calls if c[0] != "subjects"])
    pv = json.load(open(rp["report"], encoding="utf-8"))
    check("the preview file names the cohort, the filing and the receipt it corrects, and holds no person's address",
          pv["cohort"] == L.CORR_COHORT and pv["filing"] == L.CORR_FILING
          and pv["corrects"] == "saved_2026-12-06T14-47-52Z.json" and PERSON2 not in json.dumps(pv))
    check("the printed preview reads 83 updates, 0 inserts, 166 rows, 0 skipped",
          "83 update(s), 0 insert(s), 0 pin insert(s), 0 already, 0 skipped; 83 title(s) written, 166 row(s)"
          in linesC[0], linesC[0])
rows_written = [r for o in rp["plan"]["ops"] for r in o["rows"]]
check("only subj_override and subj_source, under the corrections cohort, with Sam's words",
      {r["field"] for r in rows_written} == set(L.FIELDS) and all(r["reviewer_email"] == L.CORR_COHORT for r in rows_written)
      and all(r["value"] == L.CORR_WORDS for r in rows_written if r["field"] == "subj_source")
      and L.CORR_WORDS == "Sam, Exhibits subject corrections Dec 6, 2026"
      and L.CORR_COHORT == "exhibit-subject-corrections-s776@bot")
check("each subj_override written is the row's new_code, every one a guarded update",
      all(r["value"] == next(c["new_code"] for c in CR if L.KEY_PREFIX + c["title"] == r["course_id"])
          for r in rows_written if r["field"] == "subj_override")
      and all(r["action"] == "update" for r in rows_written))
with tempfile.TemporaryDirectory() as tmp:
    cur84 = FakeCuration(corr_live(CR))
    msg84 = _refuses(lambda: L.run_corrections("on", cur=cur84, catalog={}, storage=FakeStorage(), out_dir=tmp,
                                               out=lambda *_: None))
    check("a save of more rows than the declared 166 is refused, writing nothing and filing no receipt",
          L.CORR_MAX_ROWS == 166 and "168 rows" in msg84 and "166" in msg84 and not os.listdir(tmp)
          and not [c for c in cur84.calls if c[0] in ("insert", "patch", "delete")], msg84)

# The guard reads the effective subject: the stored subj_override, else the Catalog's. A stored value that is
# neither code is skipped and listed; a title with no stored row takes an INSERT when the Catalog reads current_code
# (a pin insert when it reads new_code, a skip when it reads anything else); a stored new_code is "already"; no
# different code is ever written.
moved, gone, done, pinned, odd = CR[3], CR[10], CR[20], CR[11], CR[12]
liveG = [r for r in corr_live(CR) if r["course_id"] not in {L.KEY_PREFIX + x["title"] for x in (gone, pinned, odd)}]
for r in liveG:
    if r["course_id"] == L.KEY_PREFIX + moved["title"] and r["field"] == "subj_override":
        r["value"] = "ZZZM"
    if r["course_id"] == L.KEY_PREFIX + done["title"] and r["field"] == "subj_override":
        r["value"] = done["new_code"]
curG = FakeCuration(liveG)
catG = {gone["title"]: gone["current_code"], pinned["title"]: pinned["new_code"], odd["title"]: "ZZZC",
        moved["title"]: moved["current_code"], done["title"]: done["current_code"]}
pG = L.corr_plan(CR, curG.subjects(), catG)
sk = {s["title"]: s for s in pG["skipped"]}
opsG = {o["title"]: o for o in pG["ops"]}
check("a stored value that differs from both codes is skipped and listed (title, expected, live), whatever the "
      "Catalog reads", moved["title"] in sk and sk[moved["title"]]["expected"] == moved["current_code"]
      and sk[moved["title"]]["live"] == "ZZZM" and moved["title"] not in opsG)
check("the insert path: no stored row and the Catalog reads current_code take an INSERT of both fields, before null",
      opsG[gone["title"]]["action"] == "insert"
      and [(r["field"], r["value"], r["action"], r["before"]) for r in opsG[gone["title"]]["rows"]]
      == [("subj_override", gone["new_code"], "insert", None), ("subj_source", L.CORR_WORDS, "insert", None)]
      and all(r["reviewer_email"] == L.CORR_COHORT for r in opsG[gone["title"]]["rows"]))
check("the pin insert: no stored row and the Catalog already reads new_code take an INSERT, counted apart",
      opsG[pinned["title"]]["action"] == "pin insert"
      and [(r["value"], r["action"]) for r in opsG[pinned["title"]]["rows"]]
      == [(pinned["new_code"], "insert"), (L.CORR_WORDS, "insert")])
check("no stored row and a Catalog subject that is neither code is skipped, never written",
      odd["title"] in sk and sk[odd["title"]]["live"] == "ZZZC" and odd["title"] not in opsG)
check("a stored new_code is listed as already, not written and not skipped",
      [a["title"] for a in pG["already"]] == [done["title"]] and done["title"] not in sk and done["title"] not in opsG)
check("the guarded plan carries 79 updates, 1 insert, 1 pin insert, 1 already, 2 skipped: 81 titles, 162 rows",
      L.corr_counts(CR, pG) == {"titles": 84, "update": 79, "insert": 1, "pin insert": 1, "planned": 0, "already": 1,
                                "skipped": 2, "titles written": 81, "rows": 162}, L.corr_counts(CR, pG))
with tempfile.TemporaryDirectory() as tmp:
    linesG = []
    L.corr_describe(CR, pG, "preview", out=linesG.append)
    check("the printed preview lists each skip with expected and live",
          any(moved["title"] in ln and moved["current_code"] in ln and "ZZZM" in ln for ln in linesG))

# The save: receipt first, the private before-addresses first, then the guarded UPDATEs; then the undo.
with tempfile.TemporaryDirectory() as tmp:
    out_dir, index_dir = os.path.join(tmp, "out"), os.path.join(tmp, "index")
    stC = FakeStorage()
    orderC = []
    real_patch = curC.patch

    def spy_patch(cid, field, guard, values):
        if not orderC:
            orderC.append((any(n.startswith("saved_") for n in os.listdir(out_dir)), len(stC.objects)))
        return real_patch(cid, field, guard, values)
    curC.patch = spy_patch
    # a race: one row changes after the read, before its write
    raced_title = CR[30]["title"]
    real_subjects = curC.subjects

    def racing_subjects():
        got = real_subjects()
        curC.rows[(L.KEY_PREFIX + raced_title, "subj_override")]["value"] = "ZZZR"
        return got
    curC.subjects = racing_subjects
    resC = L.run_corrections("on", cur=curC, rows=CRS, catalog={}, storage=stC, run_id="6", out_dir=out_dir,
                             index_path=index_dir, out=lambda *_: None)
    curC.subjects = real_subjects
    curC.patch = real_patch
    check("the receipt and the private before-addresses exist before the first write",
          orderC and orderC[0][0] and orderC[0][1] == 1, orderC)
    check("the save writes 164 rows and holds out the raced title whole (its guard fails, no other code written, "
          "and its subj_source is not written beside the unchanged code)",
          resC["written"] == 164 and resC["raced"] == 2
          and curC.rows[(L.KEY_PREFIX + raced_title, "subj_override")]["value"] == "ZZZR"
          and curC.rows[(L.KEY_PREFIX + raced_title, "subj_source")] == originalC[(L.KEY_PREFIX + raced_title, "subj_source")])
    recC = json.load(open(resC["receipt"], encoding="utf-8"))
    check("the receipt names the cohort, the filing, the corrected receipt and the undo",
          recC["cohort"] == L.CORR_COHORT and recC["filing"] == L.CORR_FILING and recC["result"] == "written"
          and recC["corrects"] == "saved_2026-12-06T14-47-52Z.json" and "mode=undo" in recC["undo"])
    befores = [r["before"] for o in recC["ops"] for r in o["rows"]]
    check("the receipt keeps both fields' before-image for every row (value, reviewed_at, reviewer)",
          len(befores) == 166 and all(b and "value" in b and b.get("reviewed_at") for b in befores)
          and all(b["reviewer_email"] == L.COHORT or (b["reviewer_label"] == "a reviewer" and b["reviewer_sha256"])
                  for b in befores))
    check("a person's address never reaches the public receipt; the private store holds it",
          PERSON2 not in json.dumps(recC) and recC["private_before"]["rows"]
          == 2 * sum(1 for r in CRS if r["overwrites_person_save"] == "yes")
          and PERSON2 in "".join(v.decode() if isinstance(v, bytes) else str(v) for v in stC.objects.values()))
    for o in recC["ops"]:
        if o["title"] != raced_title:
            for r in o["rows"]:
                k = (r["course_id"], r["field"])
                assert curC.rows[k]["value"] == r["value"] and curC.rows[k]["reviewer_email"] == L.CORR_COHORT
    check("every written row now carries the new code or Sam's words, under the corrections cohort", True)
    # the race's row is put back by hand, as it was, so the undo can be compared to the original state exactly
    curC.rows[(L.KEY_PREFIX + raced_title, "subj_override")]["value"] = originalC[
        (L.KEY_PREFIX + raced_title, "subj_override")]["value"]
    # a person saves one corrected title after the load: the undo holds it out
    kept = CR[40]["title"]
    curC.rows[(L.KEY_PREFIX + kept, "subj_override")].update(value="ZZZP", reviewer_email=PERSON2)
    u = L.undo(curC, os.path.basename(resC["receipt"]), storage=stC, out_dir=out_dir, index_path=index_dir,
               out=lambda *_: None)
    check("the undo restores 163 rows and holds out the one a person changed since",
          u["restored"] == 163 and u["held"] == 1 and u["gone"] == 0, u)
    diff = [k for k in originalC if curC.rows.get(k) != originalC[k]]
    check("the undo restores every before-image exactly: value, reviewer_email and reviewed_at",
          diff == [(L.KEY_PREFIX + kept, "subj_override")] and set(curC.rows) == set(originalC), diff[:3])
    uj = json.load(open(u["receipt"], encoding="utf-8"))
    check("the undo reads the cohort from the receipt", uj["cohort"] == L.CORR_COHORT)

# ── the Dec 6 corrections against the live state the preview read (run 47673513709) ──
# The committed preview receipt holds the 24 updated titles' before-images (both fields) and every skipped title's
# stored value (59 with none, Microsoft Word 1 at BSOT, with its row). It does not hold the Catalog's subject for the
# 59 titles with no stored row; tests/fixtures/exhibit_corrections_catalog_2026-12-06.json carries those, read from
# credential_reference_data.js on main at the time of this change.
FIX = json.load(open(os.path.join(ROOT, "tests", "fixtures", "exhibit_corrections_catalog_2026-12-06.json"),
                     encoding="utf-8"))
PREV = json.load(open(os.path.join(ROOT, FIX["receipt"]), encoding="utf-8"))
check("the preview receipt is run 47673513709's: 24 updates, 60 skipped (59 with no stored row, Microsoft Word 1 at "
      "BSOT)", PREV["run_id"] == "47673513709" and len(PREV["ops"]) == 24 and len(PREV["skipped"]) == 60
      and sorted(s["title"] for s in PREV["skipped"] if s["live"] is None) == sorted(FIX["catalog_subjects"])
      and [(s["title"], s["live"]) for s in PREV["skipped"] if s["live"] is not None] == [("Microsoft Word 1", "BSOT")])


def receipt_live(prev):
    """kb_curation as the preview read it, rebuilt from its receipt: the updated titles' before-rows, and each
    skipped title's stored subj_override."""
    out = []
    for o in prev["ops"]:
        for r in o["rows"]:
            b = r["before"]
            out.append(row(o["title"], r["field"], b["value"], b["reviewer_email"], b["reviewed_at"]))
    for s in prev["skipped"]:
        if s.get("live_row"):
            b = s["live_row"]
            out.append(row(s["title"], "subj_override", b["value"], b["reviewer_email"], b["reviewed_at"]))
    return out


LIVE_R = receipt_live(PREV)
check("no person wrote any of the live rows the preview read (every before-image is a bot cohort's)",
      all(r["reviewer_email"].endswith("@bot") for r in LIVE_R))
curR = FakeCuration(LIVE_R)
originalR = copy.deepcopy(curR.rows)
CAT_R = dict(FIX["catalog_subjects"])
with tempfile.TemporaryDirectory() as tmp:
    linesR = []
    pr = L.run_corrections("preview", cur=curR, catalog=CAT_R, out_dir=tmp, out=linesR.append)
    cR = pr["counts"]
    check("the preview reproduces 24 updates, 56 inserts, 3 pin inserts, 1 already, 0 skipped: 83 titles, 166 rows",
          cR == {"titles": 84, "update": 24, "insert": 56, "pin insert": 3, "planned": 0, "already": 1, "skipped": 0,
                 "titles written": 83, "rows": 166}, cR)
    check("the printed summary names each category",
          "24 update(s), 56 insert(s), 3 pin insert(s), 1 already, 0 skipped; 83 title(s) written, 166 row(s)"
          in linesR[0], linesR[0])
    check("the pin inserts are Financial Accounting, Managerial Accounting and Microsoft Excel 1",
          sorted(o["title"] for o in pr["plan"]["ops"] if o["action"] == "pin insert")
          == ["Financial Accounting", "Managerial Accounting", "Microsoft Excel 1"])
    check("Microsoft Word 1 is already satisfied (stored BSOT) and not written",
          [(a["title"], a["live"]) for a in pr["plan"]["already"]] == [("Microsoft Word 1", "BSOT")]
          and "Microsoft Word 1" not in {o["title"] for o in pr["plan"]["ops"]})
    check("the two refiled current_codes take inserts: General Electrician Certification: Solar (ENVS to ELEC) and "
          "Office Keyboarding 1 (MUS to BSOT)",
          {(o["title"], o["current_code"], o["code"], o["action"]) for o in pr["plan"]["ops"]
           if o["title"] in ("General Electrician Certification: Solar", "Office Keyboarding 1")}
          == {("General Electrician Certification: Solar", "ENVS", "ELEC", "insert"),
              ("Office Keyboarding 1", "MUS", "BSOT", "insert")})
    pvR = json.load(open(pr["report"], encoding="utf-8"))
    check("the preview file carries the counts, the already list and the declared ceiling",
          pvR["counts"] == cR and pvR["max_rows"] == 166 and len(pvR["already"]) == 1 and pvR["skipped"] == [])
    check("the preview writes nothing", curR.rows == originalR and not curR.calls)

with tempfile.TemporaryDirectory() as tmp:
    out_dir, index_dir = os.path.join(tmp, "out"), os.path.join(tmp, "index")
    firstR = []
    for name in ("insert", "patch"):
        real = getattr(curR, name)

        def spy(*a, _real=real, _name=name):
            if not firstR:
                firstR.append((_name, any(n.startswith("saved_") for n in os.listdir(out_dir))))
            return _real(*a)
        setattr(curR, name, spy)
    resR = L.run_corrections("on", cur=curR, catalog=CAT_R, storage=FakeStorage(), run_id="7", out_dir=out_dir,
                             index_path=index_dir, out=lambda *_: None)
    del curR.insert, curR.patch
    check("the receipt is on disk before the first write", firstR and firstR[0][1], firstR)
    check("the save writes all 166 rows, none raced", resR["written"] == 166 and resR["raced"] == 0, resR)
    recR = json.load(open(resR["receipt"], encoding="utf-8"))
    rowsR = [(o["action"], r) for o in recR["ops"] for r in o["rows"]]
    check("the receipt's before-image is null for each of the 118 inserted rows and the prior row for each of the 48 "
          "updated rows",
          sum(1 for _, r in rowsR if r["action"] == "insert" and r["before"] is None) == 118
          and sum(1 for _, r in rowsR if r["action"] == "update" and r["before"] and r["before"]["reviewer_email"]) == 48
          and len(rowsR) == 166 and recR["private_before"] is None)
    check("every title now reads its new_code with Sam's words, under the corrections cohort",
          all(curR.rows[(L.KEY_PREFIX + c["title"], "subj_override")]["value"] == c["new_code"]
              and curR.rows[(L.KEY_PREFIX + c["title"], "subj_source")]["value"] == L.CORR_WORDS
              and curR.rows[(L.KEY_PREFIX + c["title"], "subj_override")]["reviewer_email"] == L.CORR_COHORT
              for c in CR if c["title"] != "Microsoft Word 1")
          and curR.rows[(L.KEY_PREFIX + "Microsoft Word 1", "subj_override")] == originalR[
              (L.KEY_PREFIX + "Microsoft Word 1", "subj_override")])
    uR = L.undo(curR, os.path.basename(resR["receipt"]), out_dir=out_dir, index_path=index_dir, out=lambda *_: None)
    ujR = json.load(open(uR["receipt"], encoding="utf-8"))
    how = {}
    for r in ujR["restored"]:
        how[r["how"]] = how.get(r["how"], 0) + 1
    check("the undo deletes the 118 inserted rows and restores the 48 updated rows' before-images",
          uR["restored"] == 166 and uR["held"] == 0 and how == {"deleted": 118, "before-image restored": 48}, how)
    check("after the undo kb_curation is exactly as the preview read it", curR.rows == originalR,
          [k for k in set(curR.rows) ^ set(originalR)][:3])

check("the Dec 4 file still produces its own targets, unchanged",
      L.targets(L.read_csv(L.DEC4_CSV_PATH), PICK) == DEC4_BEFORE and len(DEC4_BEFORE["targets"]) == 247)
check("the Dec 5 file still produces its own targets, unchanged, and stays the production CSV",
      L.targets(L.read_csv(L.CSV_PATH), PICK) == DEC5_BEFORE and len(DEC5_BEFORE["targets"]) == 453
      and L.CSV_PATH.endswith(os.path.join("exhibits_production_2026-12-05", "common_subjects.csv"))
      and L.COHORT == "exhibit-common-subjects-s776@bot")

# ── the workflow ────────────────────────────────────────────────────────────
wf = open(os.path.join(ROOT, ".github", "workflows", "exhibit-common-subjects-load.yml"), encoding="utf-8").read()
check("the workflow is dispatch-only", "workflow_dispatch:" in wf and "schedule:" not in wf and "push:" not in wf)
check("the workflow defaults to preview", "default: preview" in wf)
check("the workflow writes only from main", 'if [ "$MODE" != "preview" ] && [ "$REF" != "refs/heads/main" ]' in wf)
check("the workflow commits its receipt even when the script fails", "if: always()" in wf)
check("the workflow offers the corrections filing and passes it to the loader",
      "corrections_2026-12-06" in wf and '--filing "$FILING"' in wf)

print("\n%d checks, %d failed" % (count[0], len(fails)))
print("%d/%d checks passed" % (count[0] - len(fails), count[0]))
sys.exit(1 if fails else 0)
