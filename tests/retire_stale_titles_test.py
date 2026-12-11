#!/usr/bin/env python3
"""kb/_retire_stale_titles_4519.py, kb/retired_titles.py and the fold's guard: Sam's retire of 410 old exhibit titles and
fold of 32 cut-off ones (issue #4519, Dec 10, 2026).

Guards, on a small fixture tree (the script's own gates) and on the committed files:
  * only a title on Sam's list moves (a look-alike with the same relation is skipped and listed, never touched);
  * a stray-space duplicate's course-credit listing is pointed at its live twin first, exactly as the twin is spelled;
  * a plain or fold title that a listing row or the Common CR worklist still names is held, not removed;
  * a title that is back in MAP (no longer tagged stale_kb_entry), already gone, or whose live title is stale is skipped;
  * the live title keeps its canonical title, and no canonical title is deleted from kb/credentials.json;
  * the stale_kb_entry count and the leftover-title list drop by exactly the rows removed, and a second run does nothing;
  * the nightly fold never puts a retired title back from its stored assignment;
  * the committed files: no retired title is a key, a listing's exhibit_title or a leftover-title row, and the receipt
    lists the 442 titles (156 stray-space, 254 plain, 32 fold).

Run from the repo root: python3 tests/retire_stale_titles_test.py
"""
import copy
import importlib.util
import json
import os
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _fold_unclassified as FOLD  # noqa: E402
import retired_titles  # noqa: E402

spec = importlib.util.spec_from_file_location("retire", os.path.join(ROOT, "kb", "_retire_stale_titles_4519.py"))
R = importlib.util.module_from_spec(spec)
spec.loader.exec_module(R)
results = []


def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + ((" -- " + str(detail)) if (detail and not cond) else ""))


def ent(canon, **kw):
    return {"unified_title": canon, "confidence_title": 0.9, "reviewed_at": "2026-06-04" if kw.get("rev") else None,
            "source_exhibit_ids": ["MAPPRA-X-1-001"]}


FIX_UT = {
    "Live One": ent("Canon One"),
    " Live One": ent("Canon One", rev=1),                      # stray-space twin of Live One
    "Old Plain": ent("Canon Two"),                             # plain: Canon Two keeps a live local title
    "Other Under Two": ent("Canon Two"),
    "Industry for X 1": ent("Canon Three"),                    # fold into the longer live title; Canon Three is emptied
    "Industry Training Evidence for X 1": ent("Canon Four"),
    "Look Alike": ent("Canon Two"),                            # same relation as Old Plain, but not on Sam's list
    "Pointed Plain": ent("Canon Two"),                         # a listing row names it: held
    "Back In Map": ent("Canon Two"),                           # no longer stale: skipped
    "Keep Me": ent("Canon Five"),                              # no twin: stays
}
STALE = ["Industry for X 1", " Live One", "Old Plain", "Look Alike", "Pointed Plain", "Keep Me"]
FIX_ART = [{"course_id": "C 1", "exhibit_id": "MAPPRA-X-1-001", "exhibit_title": " Live One", "unified_title": "Canon One"},
           {"course_id": "C 2", "exhibit_id": "MAPPRA-X-1-001", "exhibit_title": "Pointed Plain", "unified_title": "Canon Two"}]


def tree(ut=None, stale=None, arts=None, crw=None):
    d = tempfile.mkdtemp(prefix="retire4519_")
    os.makedirs(os.path.join(d, "kb", "exhibit_audit"))
    ut = copy.deepcopy(FIX_UT if ut is None else ut)
    cards = [{"raw_title": r, "unified_title": e["unified_title"], "confidence_title": 0.9, "band": "0.80-0.94", "quality_flag": None,
              "reviewed_at": e["reviewed_at"], "tags": ["stale_kb_entry"] if r in (STALE if stale is None else stale) else []}
             for r, e in ut.items()]
    n_stale = sum(1 for c in cards if c["tags"])
    audit = {"_generated_at": "x", "stats": {"total_raw_titles": len(ut), "distinct_unified_titles": 0, "compression_pct": 0,
                                              "singleton_unified_titles": 0, "title_confidence_bands": {"0.80-0.94": len(ut)},
                                              "title_reviewed_count": 1, "tag_counts": {"stale_kb_entry": n_stale},
                                              "stale_kb_entries": n_stale},
             "title_cards": cards, "credential_cards": [], "top_unified_by_variants": []}
    json.dump(ut, open(os.path.join(d, "kb", "unified_titles.json"), "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    json.dump(audit, open(os.path.join(d, "kb", "exhibit_audit", "latest.json"), "w", encoding="utf-8"), separators=(",", ":"))
    json.dump({"articulations": copy.deepcopy(FIX_ART if arts is None else arts)},
              open(os.path.join(d, "kb", "coci_articulations.json"), "w", encoding="utf-8"), indent=2)
    json.dump({"Canon Three": [{"issuing_agency": "A"}]}, open(os.path.join(d, "kb", "credentials.json"), "w"))
    if crw is not None:
        json.dump(crw, open(os.path.join(d, "kb", "cr_reference_worklist.json"), "w"))
    return d


def approved_for(rows):
    return {R.fingerprint(r, to): g for r, to, g in rows}


APP = approved_for([(" Live One", "Live One", "stray"), ("Old Plain", "", "plain"), ("Pointed Plain", "", "plain"),
                    ("Industry for X 1", "Industry Training Evidence for X 1", "fold")])
EXP = {"stray": 1, "plain": 2, "fold": 1}

d = tree()
try:
    res = R.run(d, apply=False, approved=APP)
    ready = {r["raw"] for r in R.plan(d, APP)[0]}
    check("dry run: Sam's rows are ready; a look-alike is skipped and listed; a title a listing row names is not a plain title at all",
          ready == {" Live One", "Old Plain", "Industry for X 1"} and ("Look Alike", "plain", "not on Sam's approved list") in res["skipped"]
          and len(res["missing_approved"]) == 1, res)
    check("dry run writes nothing", json.load(open(os.path.join(d, "kb", "unified_titles.json"))).keys() == FIX_UT.keys())
    R.run(d, apply=True, approved=APP)
    ut = json.load(open(os.path.join(d, "kb", "unified_titles.json")))
    check("apply removes exactly the ready keys and no other", set(FIX_UT) - set(ut) == {" Live One", "Old Plain", "Industry for X 1"}
          and all(ut[k] == FIX_UT[k] for k in ut))
    check("the live titles keep their canonical titles", ut["Live One"]["unified_title"] == "Canon One"
          and ut["Industry Training Evidence for X 1"]["unified_title"] == "Canon Four")
    arts = json.load(open(os.path.join(d, "kb", "coci_articulations.json")))["articulations"]
    check("a stray spelling's listing now names its live twin, and a held title's listing is untouched",
          arts[0]["exhibit_title"] == "Live One" and arts[1]["exhibit_title"] == "Pointed Plain" and len(arts) == 2)
    check("no canonical title is deleted (Canon Three stays in kb/credentials.json with no local title)",
          "Canon Three" in json.load(open(os.path.join(d, "kb", "credentials.json")))
          and not any(v["unified_title"] == "Canon Three" for v in ut.values()))
    audit = json.load(open(os.path.join(d, "kb", "exhibit_audit", "latest.json")))
    check("the audit drops the cards and the stale count by the rows removed",
          len(audit["title_cards"]) == len(ut) and audit["stats"]["stale_kb_entries"] == 3 and audit["stats"]["tag_counts"]["stale_kb_entry"] == 3
          and audit["stats"]["total_raw_titles"] == len(ut))
    left = json.load(open(os.path.join(d, "kb", "exhibit_left_map.json")))
    check("the leftover-title list holds none of the removed titles", not ({" Live One", "Old Plain", "Industry for X 1"} & set(left["titles"])))
    rec = json.load(open(os.path.join(d, "kb", "stale_title_retires", "receipt_2026-12-10.json")))
    check("the receipt keeps each removed entry whole, with its live title",
          rec["removed"]["Old Plain"]["entry"] == FIX_UT["Old Plain"] and rec["removed"][" Live One"]["into"] == "Live One"
          and rec["counts"] == {"stray": 1, "plain": 1, "fold": 1} and len(rec["repointed_listing_rows"]) == 1)
    check("retired_titles reads the receipt, trimmed and exact", retired_titles.retired(d) == {"Live One", "Old Plain", "Industry for X 1"}
          and " Live One" in retired_titles.retired(d, exact=True))
    again = R.run(d, apply=False, approved=APP)
    check("a second run has nothing to do", not again["ready"] and again["repoints"] == 0, again)
    before = open(os.path.join(d, "kb", "stale_title_retires", "receipt_2026-12-10.json"), encoding="utf-8").read()
    R.run(d, apply=True, approved=APP)
    check("a second --apply leaves the receipt (which the nightly fold reads) as it was",
          open(os.path.join(d, "kb", "stale_title_retires", "receipt_2026-12-10.json"), encoding="utf-8").read() == before)
finally:
    shutil.rmtree(d, ignore_errors=True)

d = tree(stale=["Industry for X 1", " Live One", "Old Plain", "Pointed Plain"], crw={"rows": [{"title": "Old Plain"}]})
try:
    r2 = R.plan(d, APP)
    check("a title back in MAP is never ready, and a Common CR worklist row keeps a plain title",
          not any(x["raw"] in ("Back In Map", "Old Plain") for x in r2[0]), [x["raw"] for x in r2[0]])
finally:
    shutil.rmtree(d, ignore_errors=True)

d = tree(stale=["Industry for X 1", " Live One", "Old Plain", "Industry Training Evidence for X 1"])
try:
    r3 = R.plan(d, APP)
    check("a fold whose live title is itself stale is never ready", not any(x["raw"] == "Industry for X 1" for x in r3[0]), [x["raw"] for x in r3[0]])
finally:
    shutil.rmtree(d, ignore_errors=True)

# The nightly fold: a stored assignment for a retired title is not folded back in; one for a title not retired still is.
A = {"Old Plain": {"unified_title": "Canon Two", "reviewed_by": "x", "reviewed_at": "2026-10-01"},
     "Never Seen": {"unified_title": "Canon Two", "reviewed_by": "x", "reviewed_at": "2026-10-01"}}
ut_after = {k: v for k, v in FIX_UT.items() if k != "Old Plain"}
c0 = FOLD.classify(A, ut_after)
c1 = FOLD.classify(A, ut_after, None, {"Old Plain"})
check("without the guard the fold would add the retired title back", [r["raw"] for r in c0[0]] == ["Never Seen", "Old Plain"]
      or sorted(r["raw"] for r in c0[0]) == ["Never Seen", "Old Plain"])
check("with the guard the retired title is skipped and listed, and another new title still folds",
      [r["raw"] for r in c1[0]] == ["Never Seen"] and [r["raw"] for r in c1[1]] == ["Old Plain"] and "retired" in c1[1][0]["why"])
check("a retired title whose live twin is still a key is folded as before (skipped as already classified)",
      [r["raw"] for r in FOLD.classify({"Live One": A["Old Plain"] | {"unified_title": "Canon One"}}, FIX_UT, None, {"Live One"})[1]] == ["Live One"])

# The committed files, once the retire has landed: nothing names a retired title.
rp = os.path.join(ROOT, "kb", "stale_title_retires", "receipt_2026-12-10.json")
if os.path.exists(rp):
    rec = json.load(open(rp, encoding="utf-8"))
    gone = set(rec["removed"])
    ut = json.load(open(os.path.join(ROOT, "kb", "unified_titles.json"), encoding="utf-8"))
    arts = json.load(open(os.path.join(ROOT, "kb", "coci_articulations.json"), encoding="utf-8"))["articulations"]
    left = json.load(open(os.path.join(ROOT, "kb", "exhibit_left_map.json"), encoding="utf-8"))
    cr = json.load(open(os.path.join(ROOT, "kb", "credentials.json"), encoding="utf-8"))
    counts = {g: sum(1 for v in rec["removed"].values() if v["group"] == g) for g in ("stray", "plain", "fold")}
    check("live: the receipt lists 156 stray-space, 254 plain and 32 fold titles", counts == {"stray": 156, "plain": 254, "fold": 32}, counts)
    check("live: no retired title is a key, a listing's exhibit_title or a leftover-title row",
          not (gone & set(ut)) and not (gone & {a.get("exhibit_title") for a in arts}) and not (gone & set(left["titles"])))
    check("live: every live title a retired title went into is still a key under its canonical title",
          all(v["into"] in ut for v in rec["removed"].values() if v["into"]))
    # A canonical title whose only raw variants this retire folded away leaves the nightly reference; its key then
    # moves to kb/credentials_retired.json with its records intact (S793: nine on Dec 11). Either way the record stays.
    cr_ret = json.load(open(os.path.join(ROOT, "kb", "credentials_retired.json"), encoding="utf-8"))
    check("live: every canonical title of a retired title is still in kb/credentials.json, or retired with its records",
          all(v["canonical"] in cr or (v["canonical"] in cr_ret and cr_ret[v["canonical"]].get("records"))
              for v in rec["removed"].values()))
    check("live: the retired titles are what the nightly fold skips", retired_titles.retired(ROOT, exact=True) >= gone)
else:
    print("(committed files: the retire is not in this tree yet; the live checks wait for its receipt)")

print("%d/%d passed" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)

