#!/usr/bin/env python3
"""The Exhibits production filing, note 1 of 3 (S776): Sam's common exhibit title changes as the ruled plan
exhibit-common-titles-2026-12-04, checked end to end on copies of the sources.

The chain runs in a temp dir, never on the repo's files: the rename dry run with --only-plan, the apply, the nightly
CER fold of the four Review cards' `_UNCLASSIFIED::` assignments (kb/migrations/2026-12-05_s776_exhibit_held_card_titles.sql,
after the apply as its header orders), the
Review builder, then kb/_build_side_by_side.py's build_exhibits(). The Exhibits adoption file's keys come from
statewide_data.js, which only the daily dashboard run regenerates; the test re-keys that file through the same
alias map the apply used, as that run's rebuild would. Then the apply's undo, and the same rebuild, must give back
every prior c.

Counts are read from main's committed kb/exhibit_side_by_side.json: the file says 955 exhibits, main holds 957 because
two titles gained an exhibit since (Sam, 2026-12-04 5:17 PM PT: the newer exhibits take the final title too).
"""
import collections
import csv
import io
import json
import os
import shutil
import sys
import tempfile
from contextlib import redirect_stdout

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KB = os.path.join(ROOT, "kb")
sys.path.insert(0, KB)
import _build_exhibit_common_titles_plan as B  # noqa: E402

PLAN_ID = B.PLAN_ID
G0032_OLD = "Hazardous Waste Operations and Emergency Response"
G0032_RAW = "Hazardous Waste & Emergency Response"
G0032_EXHIBIT = "MAPMM-HW&E-1-001"
CARDS = json.load(open(os.path.join(KB, "reference", "exhibits_production_2026-12-04", "held_card_assignments.json"),
                       encoding="utf-8"))["cards"]
GAINED = {"First Aid, CPR, and AED Certification": (2, 3), "Automotive Maintenance & Light Repair": (3, 4)}
fails = []


def check(ok, label):
    print("  %s %s" % ("ok  " if ok else "FAIL", label))
    if not ok:
        fails.append(label)


def load(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)


rows = B.read_rows()
plan = load(B.OUT)
m = {r["title_today"]: r["final_title"] for r in rows}
# title_today -> the final title this plan gave it, where a later ruling of Sam's reversed it.
LATER_RULINGS = {"Agriculture Safety": "Agricultural Safety"}

# ── The file and the plan ──
check(len(rows) == 557 and len(m) == 557, "the CSV has 557 rows and no title_today repeats")
check(sum(int(r["exhibit_count"]) for r in rows) == 955, "the CSV counts 955 exhibits")
check(not any(r["title_today"] == r["final_title"] for r in rows) and not (set(m.values()) & set(m)),
      "no row keeps its title and no final title is another row's title_today (no chains)")
check([(e["old"], e["new"]) for e in plan["entries"]] == [(r["title_today"], r["final_title"]) for r in rows],
      "the plan has one entry per CSV row, in order, old = title_today and new = final_title")
check(plan["plan_id"] == PLAN_ID and plan["decided_at"] == "2026-12-05T01:03:00Z"
      and plan["decided_by"] == "Sam Lee (approved in the Exhibits chat)", "the plan's id, decided_at and decided_by")
shared = collections.Counter(m.values())
check(sum(1 for v in shared.values() if v > 1) == 29, "29 final titles are shared by two or more rows")
check(all(e["kind"] == "merge" for e in plan["entries"] if shared[e["new"]] > 1),
      "every row on a shared final title is a merge")

# ── Once the plan has run on main (cred-rename-apply.yml, only_plan): the live outcome and the real receipt ──
# The chain below simulates the apply over the pre-apply files; after the apply main holds the post-apply files, and
# the pre-apply side-by-side cannot be rebuilt from them (the Exhibits adoption keys come from statewide_data.js, and
# a merge folds keys). So the test then checks what landed: every applied title_today is gone as a c, each final holds
# at least the file's count, the raw keys stand, and the receipt's own undo puts every old title back.
import glob  # noqa: E402
RECEIPT = None
for _p in sorted(glob.glob(os.path.join(KB, "cred_rename_out", "*", "alias_map.json"))):
    _d = load(_p)
    if _d.get("_applied_at") and _d.get("only_plan") == PLAN_ID:
        RECEIPT = os.path.dirname(_p)
if RECEIPT:
    am = load(os.path.join(RECEIPT, "alias_map.json"))
    moved = dict(am.get("renames") or {}, **(am.get("merges") or {}))
    held_r = {e["old"] for e in am["ruled"]["held"] if e["plan_id"] == PLAN_ID}
    check(all(moved.get(t) == f for t, f in m.items() if t in moved) and len(moved) + len(held_r) + 1 == len(m)
          and G0032_OLD not in moved,
          "the receipt moves every row onto its final title but the held ones and G0032 (%d moved, held %s)"
          % (len(moved), sorted(held_r)))
    now = load(os.path.join(KB, "exhibit_side_by_side.json"))["exhibits"]
    ca = collections.Counter(v["c"] for v in now.values())
    ut = load(os.path.join(KB, "unified_titles.json"))
    # A Review card's exhibit reads its card's title until the nightly CER folds the card's assignment
    # (kb/migrations/2026-12-05_s776_exhibit_held_card_titles.sql); then it leaves this allowance by itself.
    pending = {i for h in load(os.path.join(KB, "exhibits_review.json"))["held"]
               if h["raw"] in {c["raw"] for c in CARDS} and h["raw"] not in ut for i in h.get("ids") or []}
    # A later ruling of Sam's that reverses a row of this Dec 5 plan wins over the plan: the live check
    # skips that title. Sam, 2026-12-10 (#4516, applied by #4598, card 253b65d70237): "Agricultural Safety"
    # back to "Agriculture Safety", a live credential (kb/migrations/2026-12-11_s794_another_look_rulings.sql).
    later = {t for t in LATER_RULINGS if m.get(t) == LATER_RULINGS[t]}
    left = sorted(k for k, v in now.items() if v["c"] in m and v["c"] not in held_r and k not in pending
                  and v["c"] not in later)
    check(not left, "live: every applied title_today is gone as a c (Review cards waiting on the fold: %s): %s"
          % (sorted(pending), left[:5]))
    # A later plan may rename a final title again (the Dec 5 delta capitalized "Investigative report writing for
    # public safety personnel"), so each final is read through the applied renames to the title it carries today
    # (kb/credential_aliases.py, d-tests-read-titles-through-moves-s776), and the file's counts add up per today's title.
    sys.path.insert(0, KB)
    import credential_aliases  # noqa: E402
    now_of = credential_aliases.resolver(ROOT)
    today = {f: now_of(f) for f in set(moved.values())}
    want = collections.Counter()
    for r in rows:
        if r["title_today"] in moved and r["final_title"] in today:
            want[today[r["final_title"]]] += int(r["exhibit_count"])
    # A later pair re-point moves one exhibit off a final title onto another canonical (2026-12-15, Sam's go on
    # #4885: a cert-based exhibit to its Industry Certification title), and wins over this plan as a later ruling
    # does. Each applied pair row is read from its receipt and counted back to the title it left (S820).
    import glob  # noqa: E402
    repointed = collections.Counter()
    for rp in sorted(glob.glob(os.path.join(KB, "cred_rename_out", "*-pairs*", "pair_report.json"))):
        for r in load(rp).get("applied") or []:
            repointed[r["from"]] += 1
    # An exhibit a college removed from MAP since the plan (2026-12-16: the 02:06Z daily read dropped 30 exhibit ids,
    # four of them on this plan's final titles) is no longer on its title, and the file still counts it. Each is
    # read from kb/unified_titles.json: a local title that still names the canonical and that no live exhibit
    # carries is a leftover title, counted back once (S820).
    carried = {v["l"] for v in now.values()}
    left_map = collections.Counter(v["unified_title"] for raw, v in ut.items()
                                   if isinstance(v, dict) and v.get("unified_title") and raw not in carried)
    # A person's later Another look moves an exhibit off a final title onto another (2026-12-25, Sam's save at
    # 01:08Z: "Credit By Exam San Diego City College" from "Basic Refrigeration and AC Lab" to "Generic Credit by
    # Exam: San Diego City College"), and wins over this plan as a later ruling does. The fold stamps the title the
    # row left (_revised_from, kb/_fold_unclassified.py); each live exhibit on that row is counted back to it (S878n).
    revised = collections.Counter()
    for raw, v in ut.items():
        if isinstance(v, dict) and v.get("_revised_from") and v.get("unified_title") != v["_revised_from"]:
            revised[v["_revised_from"]] += sum(1 for x in now.values() if x["l"] == raw)
    short = sorted(f for f in set(moved.values())
                   if ca[today[f]] + repointed[today[f]] + left_map[today[f]] + revised[today[f]] < want[today[f]])
    check(not short, "live: each final title holds at least the file's count of the titles moved onto it: %s" % short[:5])
    for olds, fin in ((("2D Design", "2D Design Beginning"), "2D Design 1"), (("Adobe Photoshop Basics",), "Adobe Photoshop 1")):
        check(not any(ca[o] for o in olds) and ca[fin] >= 1, "live: %s collapse into %r" % (" and ".join(map(repr, olds)), fin))
    for t in GAINED:
        check(not ca[t] or all(k in pending for k, v in now.items() if v["c"] == t),
              "live: %r: every exhibit, the newer one included, takes %r (or waits on its Review card)" % (t, m[t]))
    undo_doc = load(os.path.join(RECEIPT, "undo.json"))
    # The old titles Sam retired on Dec 10 (#4519, kb/retired_titles.py) left kb/unified_titles.json after this apply; the
    # checks below read the keys that are still the repo's to hold.
    sys.path.insert(0, os.path.join(ROOT, "tests", "lib"))
    import rename_rewind  # noqa: E402
    import retired_titles  # noqa: E402
    undo_doc["unified_titles"] = {r: v for r, v in undo_doc["unified_titles"].items()
                                  if r not in retired_titles.retired(ROOT, exact=True)}
    check(all(r in ut for r in undo_doc["unified_titles"]), "live: the raw-title keys the apply touched are all still keys")
    check(all(now[k]["l"] for k in now), "live: every exhibit keeps its local title l")
    # The rollback: the real receipt's undo over copies of the three files puts every moved title back.
    tmp_u = tempfile.mkdtemp(prefix="s776_undo_")
    import _cred_rename_undo as UNDO  # noqa: E402
    real_u = (UNDO.CREDENTIALS, UNDO.UNIFIED_TITLES, UNDO.ARTICULATIONS, UNDO.KEY)
    try:
        for n in ("credentials.json", "unified_titles.json", "coci_articulations.json"):
            shutil.copy(os.path.join(KB, n), os.path.join(tmp_u, n))
        UNDO.CREDENTIALS, UNDO.UNIFIED_TITLES, UNDO.ARTICULATIONS = (os.path.join(tmp_u, n) for n in
                                                                    ("credentials.json", "unified_titles.json", "coci_articulations.json"))
        UNDO.KEY = None
        rename_rewind.put_back_retired(ROOT, UNDO.UNIFIED_TITLES, UNDO.ARTICULATIONS)  # the Dec 10 retires (#4519)
        # The Dec 15 pair re-point came after this apply: undo it over the copies first, newest first (S820).
        rename_rewind.undo_pairs_since(ROOT, UNDO.CREDENTIALS, UNDO.UNIFIED_TITLES, UNDO.ARTICULATIONS)
        # The Dec 19 misfiled-subject re-mint re-keyed rows after this apply: move them back to their old ids (S844).
        rename_rewind.rewind_mid_rekeys(ROOT, UNDO.ARTICULATIONS)
        rc = os.path.join(tmp_u, "receipt")
        shutil.copytree(RECEIPT, rc)
        buf = io.StringIO()
        with redirect_stdout(buf):
            UNDO.main([rc, "--apply", "--json-only", "--force"])
        # A group the nightly changed since the apply (2026-12-05: Sam's saved second issuer, ASE, appended to the four
        # merged "(ASE A# Standards)" titles) is named DRIFT and stays folded under --force; the rest goes back.
        import re  # noqa: E402
        drift = set(re.findall(r"DRIFT \S+: (.+?) (?:its fold group drifted|changed since the apply)", buf.getvalue()))
        cr_back = load(os.path.join(tmp_u, "credentials.json"))
        missing = sorted(t for t in moved if t not in cr_back and t not in drift)
        # The drift list names rows of all three files, and a person's save on one exhibit adds a row for each course it
        # articulates (2026-12-25: three saves of Sam's took the list from 73 to 103, 24 of the 30 articulation rows
        # of one exhibit). The bound is on the moved titles themselves: fewer than one in ten stays folded (S878n).
        held_back = drift & set(moved)
        check(not missing and len(held_back) < 0.1 * len(moved),
              "the receipt's undo puts every moved title back as a credential (%d of %d moved titles drifted since, "
              "%d rows named in all): %s" % (len(held_back), len(moved), len(drift), missing[:5]))
        ut_back = load(os.path.join(tmp_u, "unified_titles.json"))
        # Rows the nightly changed since the apply stay as they are (--force); every other goes back to its before.
        same = {r: v for r, v in undo_doc["unified_titles"].items() if (ut.get(r) or {}).get("unified_title") == v["after"]}
        wrong = sorted(r for r, v in same.items()
                       if r not in drift and (ut_back.get(r) or {}).get("unified_title") != v["before"])
        check(len(same) >= 0.9 * len(undo_doc["unified_titles"]) and not wrong,
              "the receipt's undo puts each raw title's prior common title back (%d of %d unchanged since): %s"
              % (len(same), len(undo_doc["unified_titles"]), wrong[:5]))
    finally:
        UNDO.CREDENTIALS, UNDO.UNIFIED_TITLES, UNDO.ARTICULATIONS, UNDO.KEY = real_u
        shutil.rmtree(tmp_u, ignore_errors=True)
    print("exhibit_common_titles_plan_test.py (applied on main, %s): %s" % (
        os.path.basename(RECEIPT), "%d failed" % len(fails) if fails else "all passed"))
    sys.exit(1 if fails else 0)

before = load(os.path.join(KB, "exhibit_side_by_side.json"))["exhibits"]
cb = collections.Counter(v["c"] for v in before.values())
live = {t: cb[t] for t in m}
check(sum(live.values()) == 957, "main holds 957 exhibits under the 557 titles (the file says 955)")
diff = {r["title_today"]: (int(r["exhibit_count"]), live[r["title_today"]]) for r in rows
        if int(r["exhibit_count"]) != live[r["title_today"]]}
check(diff == GAINED, "the only count differences are the two named titles: %s" % sorted(diff.items()))

# ── The chain on copies ──
tmp = tempfile.mkdtemp(prefix="s776_titles_")
tkb = os.path.join(tmp, "kb")
os.makedirs(tkb)
for name in os.listdir(ROOT):
    if name not in ("kb", ".git"):
        os.symlink(os.path.join(ROOT, name), os.path.join(tmp, name))
COPIED = ("credentials.json", "unified_titles.json", "coci_articulations.json", "exhibits_review.json",
          "exhibits_review_courses.json", "exhibits_adoption.json", "exhibits_review_subjects.json",
          "unclassified_assignments.json", "credential_title_moves.json")
AUDIT = os.path.join("exhibit_audit", "latest.json")
for name in os.listdir(KB):
    src, dst = os.path.join(KB, name), os.path.join(tkb, name)
    if name in COPIED:
        shutil.copy(src, dst)
    elif name not in ("cred_rename_dryrun", "cred_rename_out", "unclassified_fold"):
        os.symlink(src, dst)
os.unlink(os.path.join(tkb, "exhibit_audit"))
os.makedirs(os.path.join(tkb, "exhibit_audit"))
for name in os.listdir(os.path.join(KB, "exhibit_audit")):
    src = os.path.join(KB, "exhibit_audit", name)
    (shutil.copy if name == "latest.json" else os.symlink)(src, os.path.join(tkb, "exhibit_audit", name))
os.makedirs(os.path.join(tkb, "cred_rename_dryrun"))
os.makedirs(os.path.join(tkb, "cred_rename_out"))
T = lambda n: os.path.join(tkb, n)  # noqa: E731

import _cred_rename_dryrun as DRY  # noqa: E402
import _cred_rename_apply as APP  # noqa: E402
import _cred_rename_undo as UNDO  # noqa: E402
import _fold_unclassified as FOLD  # noqa: E402
import _build_exhibits_review as REV  # noqa: E402
import _build_side_by_side as SBS  # noqa: E402
from _suggest_unclassified import load_js  # noqa: E402

STATEWIDE = load_js(os.path.join(ROOT, "statewide_data.js"))

for mod in (DRY, APP, UNDO):
    mod.CREDENTIALS, mod.UNIFIED_TITLES, mod.ARTICULATIONS = T("credentials.json"), T("unified_titles.json"), T("coci_articulations.json")
DRY.OUT_DIR = T("cred_rename_dryrun")
APP.DRYRUN_OUT, APP.ALIAS_PATH, APP.OUT_ROOT = T("cred_rename_dryrun"), T("cred_rename_dryrun/alias_map.json"), T("cred_rename_out")
for k in [k for k in vars(APP) if k.isupper() and isinstance(getattr(APP, k), str) and getattr(APP, k).startswith(KB)]:
    setattr(APP, k, getattr(APP, k).replace(KB, tkb, 1))
for k in [k for k in vars(UNDO) if k.isupper() and isinstance(getattr(UNDO, k), str) and getattr(UNDO, k).startswith(KB)]:
    setattr(UNDO, k, getattr(UNDO, k).replace(KB, tkb, 1))
FOLD.OVERLAY, FOLD.UT_PATH, FOLD.CR_PATH, FOLD.ART_PATH = (T("unclassified_assignments.json"), T("unified_titles.json"),
                                                           T("credentials.json"), T("coci_articulations.json"))
FOLD.OUTDIR = os.path.join(tkb, "unclassified_fold", "test")
FOLD.AUDIT_PATH = T(AUDIT)
SBS.ROOT = tmp


def quiet(fn, *a):
    buf = io.StringIO()
    with redirect_stdout(buf):
        r = fn(*a)
    return r, buf.getvalue()


def rekey_adoption(alias):
    """The daily run's rebuild of statewide_data.js, as it bears on the adoption file: each credential under an old
    title now sits under the new one, its exhibits joined; and an unclassified statewide card whose raw title the CER
    fold has since classified (G0032) joins its title, as adoption_file() reads `is_classified` and `unified_title`."""
    p = T("exhibits_adoption.json")
    doc = load(p)
    out = {}
    for k, v in doc["credentials"].items():
        nk = alias.get(k, k)
        if nk in out:
            out[nk] = dict(out[nk], x=(out[nk].get("x") or []) + (v.get("x") or []))
        else:
            out[nk] = v
    ut = load(T("unified_titles.json"))
    for x in STATEWIDE.get("exhibits") or []:
        rec = ut.get(x.get("title") or "")
        if x.get("is_classified") is False and isinstance(rec, dict) and rec.get("unified_title"):
            e = out.setdefault(rec["unified_title"], {"a": {}, "x": []})
            have = {r[0] for r in e.get("x") or []}
            e["x"] = (e.get("x") or []) + [[r.get("id"), (r.get("title") or "").strip(), r.get("units")]
                                           for r in x.get("exhibit_records") or [] if r.get("id") and r.get("id") not in have]
    doc["credentials"] = out
    with open(p, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False)


def rebuild(alias):
    quiet(REV.main, ["--root", tmp, "--out", T("exhibits_review.json"), "--quiet"])
    rekey_adoption(alias)
    return SBS.build_exhibits()["exhibits"]


ut_keys_before = list(load(T("unified_titles.json")))
_r, out = quiet(DRY.main, ["--only-plan", PLAN_ID])
amap = load(T("cred_rename_dryrun/alias_map.json"))
alias = dict(amap.get("renames") or {})
alias.update(amap.get("merges") or {})
check(amap["summary"].get("apply_safe") is True, "the dry run is apply-safe")
held = [t for t in m if t not in alias]
check(sorted(held) == sorted(["ASE Bundle — A6 or T6 + L3", G0032_OLD]),
      "held or done: only the ASE bundle a person saved another title for, and G0032 (no credential key): %s" % held)
_r, out = quiet(APP.main)
SNAP = {n: open(T(n), encoding="utf-8").read() for n in ("credentials.json", "unified_titles.json", "coci_articulations.json", AUDIT)}
# The four Review cards through their own source: the CER's `_UNCLASSIFIED::` assignment, as the nightly sync then
# fold carry it once the migration is triggered.
check(sorted(c["group_id"] for c in CARDS) == ["G0008", "G0012", "G0032", "G0338"]
      and all(c["final_title"] == m[c["proposed_today"]] for c in CARDS),
      "four Review cards propose a title_today (G0032 among them) and each takes its row's final title")
ov = load(T("unclassified_assignments.json"))
for c in CARDS:
    ov["assignments"][c["raw"]] = {"issuing_agency": "", "reviewed_by": "exhibits-production-s776@bot",
                                   "reviewed_at": "2026-12-05T03:00:00+00:00", "unified_title": c["final_title"]}
with open(T("unclassified_assignments.json"), "w", encoding="utf-8") as f:
    json.dump(ov, f, ensure_ascii=False)
argv = sys.argv
sys.argv = ["_fold_unclassified.py", "--apply"]
try:
    _r, fout = quiet(FOLD.main)
finally:
    sys.argv = argv
alias_all = dict(alias, **{G0032_OLD: m[G0032_OLD]})
after = rebuild(alias_all)

applied = {t: f for t, f in m.items() if t in alias_all}
ca = collections.Counter(v["c"] for v in after.values())
check(set(after) == set(before), "the rebuild holds the same exhibits (%d)" % len(after))
check(all(after[k]["l"] == before[k]["l"] for k in before), "field l is identical for every exhibit")
ut_after = list(load(T("unified_titles.json")))
check(ut_after[:len(ut_keys_before)] == ut_keys_before and sorted(ut_after[len(ut_keys_before):]) == sorted(c["raw"] for c in CARDS),
      "the raw-title keys of unified_titles.json are unchanged; the fold adds only the four cards' raw titles")
gone = [t for t in applied if ca[t]]
check(not gone, "every applied title_today is gone as a c: %s" % gone[:5])
wrong = [k for k, v in before.items() if v["c"] in applied and after[k]["c"] != applied[v["c"]]]
check(not wrong, "each exhibit that had a title_today now has its final title: %s" % wrong[:5])
check(after[G0032_EXHIBIT]["c"] == m[G0032_OLD], "G0032's exhibit %s reads %r" % (G0032_EXHIBIT, after[G0032_EXHIBIT]["c"]))
others = [k for k, v in before.items() if v["c"] not in applied and after[k]["c"] != v["c"]]
check(not others, "no other exhibit's c moved: %s" % others[:5])
finals = set(applied.values())
bad = [f for f in finals if ca[f] != cb[f] + sum(cb[t] for t, x in applied.items() if x == f)]
check(not bad, "each final title's count is its prior count plus the titles folded into it: %s" % bad[:5])
for t in GAINED:
    check(after and all(after[k]["c"] == m[t] for k, v in before.items() if v["c"] == t),
          "%r: all %d of its exhibits, the newer one included, take %r" % (t, cb[t], m[t]))
folds = [r for r in rows if r["change_kind"] == "fold"]
check(len(folds) == 44 and all(ca[r["final_title"]] and not ca[r["title_today"]] for r in folds if r["title_today"] in applied),
      "all 44 fold rows collapse onto their final title")
check(all(ca[f] for f, n in shared.items() if n > 1), "all 29 shared final titles hold their exhibits under one title")
for olds, fin in ((("2D Design", "2D Design Beginning"), "2D Design 1"), (("Adobe Photoshop Basics",), "Adobe Photoshop 1")):
    ks = [k for k, v in before.items() if v["c"] in olds]
    check(ks and all(after[k]["c"] == fin for k in ks), "%s collapse into %r (%d exhibits)" % (" and ".join(map(repr, olds)), fin, len(ks)))

# ── The rollback ──
rec = os.path.join(tkb, "cred_rename_out", sorted(os.listdir(T("cred_rename_out")))[0])
UNDO.KEY = None
# The assignments roll back first (the migration's rollback file deletes the cohort rows; that run's fold entries are
# reverted, as its header says), then the apply's undo.
for n, text in SNAP.items():
    with open(T(n), "w", encoding="utf-8") as f:
        f.write(text)
for c in CARDS:
    ov["assignments"].pop(c["raw"])
with open(T("unclassified_assignments.json"), "w", encoding="utf-8") as f:
    json.dump(ov, f, ensure_ascii=False)
_r, uout = quiet(UNDO.main, [rec, "--apply", "--json-only"])
check("value(s) to put back" in uout and "DRIFT" not in uout, "the undo runs with no drift")
for name in ("credentials.json", "coci_articulations.json"):
    check(load(T(name)) == load(os.path.join(KB, name)), "the undo restores %s exactly" % name)
check(load(T("unified_titles.json")) == load(os.path.join(KB, "unified_titles.json")), "the undo restores unified_titles.json exactly")
shutil.copy(os.path.join(KB, "exhibits_adoption.json"), T("exhibits_adoption.json"))
back = rebuild({})
moved = [k for k in before if back[k]["c"] != before[k]["c"]]
check(not moved, "after the rollback every exhibit's prior c is back: %s" % moved[:5])

shutil.rmtree(tmp, ignore_errors=True)
print("exhibit_common_titles_plan_test.py: %d failed" % len(fails) if fails else "exhibit_common_titles_plan_test.py: all passed")
sys.exit(1 if fails else 0)
