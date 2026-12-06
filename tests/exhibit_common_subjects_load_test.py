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
Run from the repo root: python3 tests/exhibit_common_subjects_load_test.py
"""
import copy
import hashlib
import json
import os
import sys
import tempfile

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
NIC = L.not_in_catalog(T, L.catalog_titles())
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
check("the hunt row is the Dec 4 filing hold, owned by Exhibits, rechecked 2026-12-12, covering guesses too",
      len(hunt) == 1 and hunt[0]["what_is_unreachable"] == "exhibit title subject held from the Dec 4 filing"
      and hunt[0]["owner"] == "Exhibits" and hunt[0]["recheck_on"] == "2026-12-12"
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
NIC5 = L.not_in_catalog(T5, L.catalog_titles())
check("every new Dec 5 title is already known to the Catalog", [x["title"] for x in NIC5] == [x["title"] for x in NIC])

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

# ── the workflow ────────────────────────────────────────────────────────────
wf = open(os.path.join(ROOT, ".github", "workflows", "exhibit-common-subjects-load.yml"), encoding="utf-8").read()
check("the workflow is dispatch-only", "workflow_dispatch:" in wf and "schedule:" not in wf and "push:" not in wf)
check("the workflow defaults to preview", "default: preview" in wf)
check("the workflow writes only from main", 'if [ "$MODE" != "preview" ] && [ "$REF" != "refs/heads/main" ]' in wf)
check("the workflow commits its receipt even when the script fails", "if: always()" in wf)

print("\n%d checks, %d failed" % (count[0], len(fails)))
sys.exit(1 if fails else 0)
