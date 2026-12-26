#!/usr/bin/env python3
"""A kept leftover local exhibit title never comes back as a retire ask (S814; Sam's call of 2026-12-15).

Sam kept all 374 local exhibit titles in kb/exhibit_left_map.json under the canonical CER title each points to; 319 are
still named on a course-credit listing or a Common CR worklist row. Guards:
  * the load (kb/migrations/2026-12-15_s814_left_map_keep_374.sql) names exactly the pinned 374 titles, byte for byte,
    as `_LEFT_MAP::<title>` + left_map_decision + keep under the cohort, add-only, with an undo that deletes only it;
  * a cohort (@bot) row counts as a decision: kb/_apply_left_map.py records it in kb/left_map_decisions.json, and a
    keep changes no link;
  * the Commons status counts only titles with no decision: with one title kept the count, the issue and the progress
    figure (facts.left_map) leave it out; with every title kept the issue is absent and the figure reads 0;
  * kb/_retire_stale_titles_4519.py never readies a title with a saved decision, even one on Sam's approved list;
  * no builder or view says the titles are unused by MAP exhibits or asks to retire them.

Run from the repo root: python3 tests/left_map_keep_test.py
"""
import importlib.util
import json
import os
import re
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
results = []


def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + ((" -- " + str(detail)[:400]) if (detail and not cond) else ""))


def mod(name, rel):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, rel))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


K = mod("keep814", "kb/_left_map_keep_s814.py")
A = mod("apply_left", "kb/_apply_left_map.py")
CS = mod("commons_status", "kb/_build_commons_status.py")
R = mod("retire4519", "kb/_retire_stale_titles_4519.py")
import supabase_migrate as SM  # noqa: E402

# ── 1. The load names exactly the pinned titles, byte for byte ──────────────────────────────────────────────────────
sql = open(os.path.join(ROOT, K.MIGRATION), encoding="utf-8").read()
ROW = re.compile(r"^  \('((?:[^']|'')*)', 'left_map_decision', 'keep', 'left-map-keep-s814@bot'\),?$")
ids = []
for line in sql.split("\n"):
    m = ROW.match(line)
    if m:
        ids.append(m.group(1).replace("''", "'"))
raws = [i[len("_LEFT_MAP::"):] for i in ids]
check("the load lists 374 rows, each `_LEFT_MAP::<title>`, keep, the cohort",
      len(ids) == 374 == len(set(ids)) and all(i.startswith("_LEFT_MAP::") for i in ids), len(ids))
check("the insert names four columns and never reviewer_label, a generated column Postgres refuses a value for "
      "(428C9 on the first apply); the cohort's own label names no person (Sam: \"use neutral language\")",
      "insert into public.kb_curation (course_id, field, value, reviewer_email) values" in sql
      and "reviewer_label" not in sql.split("\ninsert into", 1)[1] and K.INSERT_COLUMNS == ("course_id", "field", "value", "reviewer_email")
      and "sam" not in K.COHORT.lower(), K.INSERT_COLUMNS)
check("its titles are the pinned 374 (sha256 of the sorted list)", K.titles_hash(raws) == K.TITLES_SHA256, K.titles_hash(raws))
check("the file is exactly what the generator writes from those titles (escaping round-trips byte for byte)",
      K.insert_sql(raws) == sql)
lm = json.load(open(os.path.join(ROOT, "kb", "exhibit_left_map.json"), encoding="utf-8"))
if K.titles_hash(lm["titles"]) == K.TITLES_SHA256:
    check("at the commit that wrote it, the load's titles equal kb/exhibit_left_map.json's keys", sorted(lm["titles"]) == raws)
check("a quote and a tab inside a title survive", any("'" in r for r in raws) and any("\t" in r for r in raws))
check("the runner reads it as add-only, 374 max, conflict on (course_id, field), and the lint finds nothing",
      SM.insert_only(sql, SM.max_tables(sql)) == ({("public", "kb_curation"): ("course_id", "field")}, None)
      and SM.declarations(sql)[0] == {("public", "kb_curation"): 374} and SM.literal_rows(sql, ("public", "kb_curation")) == 374
      and SM.count_lint(sql) == [])
rb = open(os.path.join(ROOT, K.ROLLBACK), encoding="utf-8").read()
code = "\n".join(l for l in rb.split("\n") if not l.startswith("--"))
check("the undo deletes exactly the cohort and declares its count",
      re.sub(r"\s+", " ", code).strip() == "delete from public.kb_curation where reviewer_email = 'left-map-keep-s814@bot' "
      "and field = 'left_map_decision' and course_id like '\\_LEFT\\_MAP::%';" and SM.count_lint(rb) == []
      and SM.declarations(rb)[0] == {("public", "kb_curation"): 374}, code)
apply_trigger = open(os.path.join(ROOT, "kb", "migrations", ".apply"), encoding="utf-8").read()
# The apply ran on 2026-12-15 (run 49623192403, 374 loaded), so the trigger moves on with the next migration (S819):
# the check holds while .apply names the load, or once the load's own apply receipt is filed with its rows loaded.
import glob  # noqa: E402
applied = any(json.load(open(f, encoding="utf-8")).get("status") == 201 and '"loaded"' in open(f, encoding="utf-8").read()
              for f in glob.glob(os.path.join(ROOT, "kb", "receipts", "migration_s814_left_map_keep_374_*.json")))
check("the trigger names the load (it applies from main after the merge), or its apply receipt is filed",
      "file=" + K.MIGRATION in apply_trigger or applied)

# ── 2. A cohort row is a decision; a keep changes no link ───────────────────────────────────────────────────────────
rows = [{"course_id": "_LEFT_MAP::" + r, "value": "keep", "reviewer_email": "left-map-keep-s814@bot",
         "reviewed_at": "2026-12-15T20:00:00Z"} for r in raws[:3]]
rows.append({"course_id": "_LEFT_MAP::" + raws[0], "value": "moved:Elsewhere", "reviewed_at": "2026-12-01T00:00:00Z"})
doc = A.decisions_doc(rows)
check("the decisions file names each title with its newest decision, whoever saved it, and no address",
      doc["decisions"] == {r: "keep" for r in raws[:3]} and "@" not in json.dumps(doc), doc["decisions"])
ut = {r: {"unified_title": lm["titles"][r]["canonical"]} for r in raws[:3]}
ch, sk = A.plan(ut, A.latest(rows), {v["unified_title"] for v in ut.values()})
check("a keep with no earlier Move or Remove changes no link and skips nothing", ch == [] and sk == [], (ch, sk))
tmp = tempfile.mkdtemp(prefix="left814_")
try:
    p = os.path.join(tmp, "d.json")
    check("the decisions file is written once and left alone when nothing changed",
          A.write_decisions(rows, p) is True and A.write_decisions(rows, p) is False
          and json.load(open(p, encoding="utf-8")) == doc)
finally:
    shutil.rmtree(tmp, ignore_errors=True)


# ── 3. The Commons count, issue and progress figure leave out a kept title ──────────────────────────────────────────
def status_with(decisions):
    real = CS.load_json

    def fake(root, rel):
        if rel == "kb/left_map_decisions.json":
            if decisions is None:
                raise FileNotFoundError(rel)
            return {"schema": 1, "decisions": decisions}
        return real(root, rel)
    CS.load_json = fake
    try:
        row = CS.row_exhibit(ROOT)
    finally:
        CS.load_json = real
    return row, [i for i in row["issues"] if i["words"].startswith("local exhibit titles MAP no longer lists")]


titles = lm["titles"]
used_n = sum(1 for v in titles.values() if v.get("used"))
row0, iss0 = status_with(None)
check("with no decision file, every title waits, and the issue says how many are still used",
      row0["facts"]["left_map"] == len(titles) and len(iss0) == 1 and iss0[0]["n"] == len(titles)
      and ("(%s of them still named on a course-credit listing or a Common CR worklist row)" % CS.fmt(used_n)) in iss0[0]["words"],
      iss0)
one = next(r for r, v in titles.items() if v.get("used"))
row1, iss1 = status_with({one: "keep"})
check("with one title kept, the count, the issue and the progress figure leave it out",
      row1["facts"]["left_map"] == len(titles) - 1 and iss1 and iss1[0]["n"] == len(titles) - 1
      and row1["facts"]["left_map_decided"] == 1 and row1["facts"]["left_map_open_still_used"] == used_n - 1, row1["facts"])
row_all, iss_all = status_with({r: "keep" for r in titles})
check("with every title kept, the issue is absent and the figure reads 0, while the titles and the still-used count stay",
      iss_all == [] and row_all["facts"]["left_map"] == 0 and row_all["facts"]["left_map_titles"] == len(titles)
      and row_all["facts"]["left_map_still_used"] == used_n, row_all["facts"])
check("the issue is a neutral decision (keep, move or remove), never a retire ask, and keeps the local title",
      iss0 and "retire" not in (iss0[0]["words"] + iss0[0]["owner"]).lower() and "keep, move or remove" in iss0[0]["words"]
      and "the local title never changes" in iss0[0]["owner"], iss0)

# ── 4. The retire path never readies a kept title ───────────────────────────────────────────────────────────────────


def tree(decisions):
    d = tempfile.mkdtemp(prefix="keep814_")
    os.makedirs(os.path.join(d, "kb", "exhibit_audit"))
    ut_ = {"Live One": {"unified_title": "Canon Two", "confidence_title": 0.9, "reviewed_at": None, "source_exhibit_ids": []},
           "Old Plain": {"unified_title": "Canon Two", "confidence_title": 0.9, "reviewed_at": None, "source_exhibit_ids": []}}
    cards = [{"raw_title": r, "unified_title": e["unified_title"], "confidence_title": 0.9, "band": "0.80-0.94",
              "quality_flag": None, "reviewed_at": None, "tags": ["stale_kb_entry"] if r == "Old Plain" else []}
             for r, e in ut_.items()]
    audit = {"_generated_at": "x", "stats": {"total_raw_titles": 2, "title_confidence_bands": {"0.80-0.94": 2},
                                              "title_reviewed_count": 0, "tag_counts": {"stale_kb_entry": 1},
                                              "stale_kb_entries": 1},
             "title_cards": cards, "credential_cards": [], "top_unified_by_variants": []}
    json.dump(ut_, open(os.path.join(d, "kb", "unified_titles.json"), "w", encoding="utf-8"))
    json.dump(audit, open(os.path.join(d, "kb", "exhibit_audit", "latest.json"), "w", encoding="utf-8"))
    json.dump({"articulations": []}, open(os.path.join(d, "kb", "coci_articulations.json"), "w", encoding="utf-8"))
    json.dump({}, open(os.path.join(d, "kb", "credentials.json"), "w", encoding="utf-8"))
    if decisions is not None:
        json.dump({"schema": 1, "decisions": decisions}, open(os.path.join(d, "kb", "left_map_decisions.json"), "w"))
    return d


APP = {R.fingerprint("Old Plain", ""): "plain"}
d = tree(None)
try:
    ready0 = [r["raw"] for r in R.plan(d, APP)[0]]
finally:
    shutil.rmtree(d, ignore_errors=True)
d = tree({"Old Plain": "keep"})
try:
    ready1, skipped1 = R.plan(d, APP)[:2]
finally:
    shutil.rmtree(d, ignore_errors=True)
check("an undecided title on Sam's approved list is ready (the fixture is live)", ready0 == ["Old Plain"], ready0)
check("the same title, kept, is never ready: skipped with the decision named",
      ready1 == [] and any(r == "Old Plain" and "decision (keep)" in why for r, _g, why in skipped1), skipped1)

# ── 5. No surface says the titles are unused by MAP exhibits or asks to retire them ────────────────────────────────
BAD = re.compile(r"no MAP exhibit uses any more|no longer used by any MAP exhibit|retire each|title to retire or keep|"
                 r"titles to retire or keep|no longer in MAP's current data")
for rel in ("kb/_build_commons_status.py", "commons_canonical_lists.js", "exhibits.js"):
    txt = open(os.path.join(ROOT, rel), encoding="utf-8").read()
    check("%s carries none of the old wording" % rel, not BAD.search(txt), BAD.search(txt) and BAD.search(txt).group(0))

print("\n%d/%d checks passed" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
