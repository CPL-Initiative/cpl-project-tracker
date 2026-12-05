#!/usr/bin/env python3
"""The Exhibits delta, note 1 of 3: the title changes Sam settled on 2026-12-05 as the ruled plan
exhibit-common-titles-2026-12-05, checked end to end on copies of the sources.

The plan is a second frozen plan beside exhibit-common-titles-2026-12-04; that plan, its builder and its test stay as
they are, and this test checks the Dec 4 plan still matches the Dec 4 file.

The case-only check (four of the five entries change capital letters only). What was checked, and what this test
holds: (1) kb/ruled_renames.py, kb/_cred_rename_dryrun.py, kb/_cred_rename_apply.py, kb/_cred_rename_undo.py and
kb/credential_aliases.py key titles by the exact string: none of them lowercases or casefolds a title (the one
casefold in the apply, _norm_agency, reads an issuer name). (2) In kb/credentials.json each old spelling is a key and
no key casefolds to the same string as a new spelling, so no case-insensitive collision exists before the apply; the
test asserts it. (3) On copies, the dry run reads all five as renames (no merge, no collision), the apply leaves each
new spelling as the only key of its casefold group with the old key's records, and kb/credential_aliases.py keeps the
old spelling as a search alias of the new one, as the Dec 4 renames did. (4) The undo puts every old key back.

Two rows stay out on purpose: the ASE Bundle entry (Sam's "ASE Bundle: A6 or T6 + L3" waits on its own plan) and the
Automotive Maintenance and Light Repair title with its Summit High School issuer. The Dec 5 file changes neither, and
the test checks both rows read the same in the two files and the plan names neither.

Once the plan has run on main (a receipt under kb/cred_rename_out with only_plan = this plan), the test checks what
landed instead of simulating the apply.
"""
import collections
import glob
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
import _build_exhibit_common_titles_delta_plan as B  # noqa: E402
import _build_exhibit_common_titles_plan as B4  # noqa: E402
import credential_aliases as CA  # noqa: E402

PLAN_ID = B.PLAN_ID
EXPECTED = [
    ("Certified SOLIDWORKS Associate (CSWA)", "Certified SolidWorks Associate (CSWA)"),
    ("Investigative report writing for public safety personnel",
     "Investigative Report Writing for Public Safety Personnel"),
    ("Programming Concepts and Methodology 1 (C++)", "Programming Concepts and Methodology (C++)"),
    ("Remote Pilot Ground School for small Unmanned Aircraft Systems (sUAS)",
     "Remote Pilot Ground School for Small Unmanned Aircraft Systems (sUAS)"),
    ("United States History since 1865", "United States History Since 1865"),
]
OLD_TO_NEW = dict(EXPECTED)
fails = []


def check(ok, label):
    print("  %s %s" % ("ok  " if ok else "FAIL", label))
    if not ok:
        fails.append(label)


def load(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def quiet(fn, *a):
    buf = io.StringIO()
    with redirect_stdout(buf):
        r = fn(*a)
    return r, buf.getvalue()


rows4 = B.read_rows(B.CSV_DEC4)
rows5 = B.read_rows(B.CSV_DEC5)
plan = load(B.OUT)
plan4 = load(B4.OUT)
m4 = {r["title_today"]: r["final_title"] for r in rows4}
m5 = {r["title_today"]: r["final_title"] for r in rows5}

# ── The two files ──
check(len(rows5) == 561 and len(m5) == 561, "the Dec 5 file has 561 rows and no title_today repeats")
check(sum(int(r["exhibit_count"]) for r in rows5) == 960, "the Dec 5 file counts 960 exhibits")
check(set(m4) <= set(m5), "the Dec 5 file drops no Dec 4 row")
new_rows = [t for t in m5 if t not in m4]
reworded = [t for t in m4 if m5[t] != m4[t]]
check(len(new_rows) == 4 and len(reworded) == 6, "4 new rows and 6 reworded rows (%d, %d)" % (len(new_rows), len(reworded)))
check(sum(int(r["exhibit_count"]) for r in rows5 if r["title_today"] in new_rows) == 5, "the 4 new rows hold 5 exhibits")
check({m4[t] for t in reworded} == {"Investigative report writing for public safety personnel"},
      "the six reworded rows all folded into one live title on Dec 4")

# ── The plan ──
check([(e["old"], e["new"]) for e in plan["entries"]] == EXPECTED,
      "the plan has the five entries, in Dec 5 file order, keyed by the live title")
check(all(e["kind"] == "rename" for e in plan["entries"]), "all five are renames")
check([(e["old"], e["new"]) for e in B.build(rows4, rows5, {})] == EXPECTED,
      "the builder over the two committed CSVs gives the same five (old, new)")
check(not any(t in OLD_TO_NEW for t in reworded), "no entry is keyed on a Dec 4 title_today the Dec 4 apply retired")
check(plan["plan_id"] == PLAN_ID and plan["decided_at"] == "2026-12-05T16:24:00Z"
      and plan["ruling"].startswith("Sam Lee marked OK on 317 items on 2026-12-05 in his round 5 workbook")
      and plan["ruling"].endswith("Source files: Exhibits production-2026-12-05."),
      "the plan's id, decided_at and ruling")
check(sum(1 for o, n in EXPECTED if o != n and o.casefold() == n.casefold()) == 4,
      "four entries change capital letters only; the fifth removes a number")

# ── The Dec 4 plan did not move ──
check([(e["old"], e["new"]) for e in plan4["entries"]] == [(r["title_today"], r["final_title"]) for r in rows4]
      and len(rows4) == 557 and plan4["plan_id"] == "exhibit-common-titles-2026-12-04"
      and plan4["decided_at"] == "2026-12-05T01:03:00Z",
      "the Dec 4 plan still matches the Dec 4 file (557 entries, its id and decided_at)")

# ── The rows left alone ──
for label, pred in (("ASE Bundle", lambda t: t.startswith("ASE Bundle")),
                    ("Automotive Maintenance and Light Repair", lambda t: t.startswith("Automotive Maintenance"))):
    r4 = [r for r in rows4 if pred(r["title_today"]) or pred(r["final_title"])]
    r5 = [r for r in rows5 if pred(r["title_today"]) or pred(r["final_title"])]
    named = [e for e in plan["entries"] if pred(e["old"]) or pred(e["new"])]
    check(r4 and [{k: r[k] for k in rows4[0]} for r in r4] == [{k: r[k] for k in rows4[0]} for r in r5] and not named,
          "the %s rows read the same in both files and the plan names none (%d rows)" % (label, len(r4)))

# ── Once the plan has run on main: the live outcome and the real receipt ──
RECEIPT = None
for _p in sorted(glob.glob(os.path.join(KB, "cred_rename_out", "*", "alias_map.json"))):
    _d = load(_p)
    if _d.get("_applied_at") and _d.get("only_plan") == PLAN_ID:
        RECEIPT = os.path.dirname(_p)
if RECEIPT:
    am = load(os.path.join(RECEIPT, "alias_map.json"))
    check(am.get("renames") == OLD_TO_NEW and not am.get("merges"),
          "live: the receipt renames the five and merges nothing")
    creds = load(os.path.join(KB, "credentials.json"))
    check(all(o not in creds and n in creds for o, n in EXPECTED), "live: each old spelling is gone, each new one is a key")
    cf = collections.Counter(k.casefold() for k in creds)
    check(all(cf[n.casefold()] == 1 for _o, n in EXPECTED), "live: each new spelling is the only key of its casefold group")
    aka = CA.load(ROOT)
    check(all(o in (aka.get(n) or []) for o, n in EXPECTED), "live: each old spelling is a search alias of its new title")
    print("exhibit_common_titles_delta_plan_test.py (applied on main, %s): %s" % (
        os.path.basename(RECEIPT), "%d failed" % len(fails) if fails else "all passed"))
    sys.exit(1 if fails else 0)

creds0 = load(os.path.join(KB, "credentials.json"))
cf0 = collections.Counter(k.casefold() for k in creds0)
check(all(o in creds0 and n not in creds0 for o, n in EXPECTED), "each old spelling is a credential and no new one is yet")
check(all([k for k in creds0 if k.casefold() == n.casefold()] == ([o] if o.casefold() == n.casefold() else [])
          for o, n in EXPECTED),
      "no case-insensitive collision: the only key that casefolds to a new spelling is its own old spelling")

# ── The chain on copies ──
tmp = tempfile.mkdtemp(prefix="delta_titles_")
tkb = os.path.join(tmp, "kb")
os.makedirs(tkb)
for name in os.listdir(ROOT):
    if name not in ("kb", ".git"):
        os.symlink(os.path.join(ROOT, name), os.path.join(tmp, name))
COPIED = ("credentials.json", "unified_titles.json", "coci_articulations.json", "exhibits_review.json",
          "exhibits_review_courses.json", "exhibits_adoption.json", "exhibits_review_subjects.json",
          "unclassified_assignments.json", "credential_title_moves.json")
for name in os.listdir(KB):
    src, dst = os.path.join(KB, name), os.path.join(tkb, name)
    if name in COPIED:
        shutil.copy(src, dst)
    elif name not in ("cred_rename_dryrun", "cred_rename_out", "unclassified_fold", "exhibit_audit"):
        os.symlink(src, dst)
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

try:
    for mod in (DRY, APP, UNDO):
        mod.CREDENTIALS, mod.UNIFIED_TITLES, mod.ARTICULATIONS = T("credentials.json"), T("unified_titles.json"), T("coci_articulations.json")
    DRY.OUT_DIR = T("cred_rename_dryrun")
    APP.DRYRUN_OUT, APP.ALIAS_PATH, APP.OUT_ROOT = T("cred_rename_dryrun"), T("cred_rename_dryrun/alias_map.json"), T("cred_rename_out")
    for mod in (APP, UNDO):
        for k in [k for k in vars(mod) if k.isupper() and isinstance(getattr(mod, k), str) and getattr(mod, k).startswith(KB)]:
            setattr(mod, k, getattr(mod, k).replace(KB, tkb, 1))
    UNDO.KEY = None

    _r, out = quiet(DRY.main, ["--only-plan", PLAN_ID])
    amap = load(T("cred_rename_dryrun/alias_map.json"))
    check(amap["summary"].get("apply_safe") is True, "the dry run is apply-safe")
    check(amap.get("renames") == OLD_TO_NEW, "the dry run shows the five moves: %s" % sorted((amap.get("renames") or {}).items()))
    check(not amap.get("merges"), "the dry run shows no merges: %s" % sorted(amap.get("merges") or {}))
    check(not [e for e in (amap.get("ruled") or {}).get("held") or [] if e.get("plan_id") == PLAN_ID],
          "the dry run holds no entry of the plan")

    ut0 = load(T("unified_titles.json"))
    _r, aout = quiet(APP.main)
    creds1 = load(T("credentials.json"))
    check(all(o not in creds1 and creds1.get(n) == creds0[o] for o, n in EXPECTED),
          "the apply moves each old key's records onto the new spelling, unchanged")
    check(len(creds1) == len(creds0), "the apply keeps the credential count (%d)" % len(creds1))
    cf1 = collections.Counter(k.casefold() for k in creds1)
    check(all(cf1[n.casefold()] == 1 for _o, n in EXPECTED),
          "after the apply each new spelling is the only key of its casefold group (case is not a key)")
    ut1 = load(T("unified_titles.json"))
    stale = sorted(r for r, v in ut1.items() if isinstance(v, dict) and v.get("unified_title") in OLD_TO_NEW)
    moved = sorted(r for r, v in ut0.items() if isinstance(v, dict) and v.get("unified_title") in OLD_TO_NEW)
    check(moved and not stale and all(ut1[r]["unified_title"] == OLD_TO_NEW[ut0[r]["unified_title"]] for r in moved),
          "every raw title on an old spelling now reads the new one (%d raw titles)" % len(moved))
    check(list(ut1) == list(ut0), "the raw-title keys of unified_titles.json are unchanged")
    others = sorted(r for r in ut0 if r not in moved and ut1[r] != ut0[r])
    check(not others, "no other raw title moved: %s" % others[:5])
    aka = CA.load(tmp)
    check(all(o in (aka.get(n) or []) for o, n in EXPECTED), "each old spelling stays a search alias of its new title")
    now = CA.resolver(tmp)
    check(all(now(o) == n and now(n) == n for o, n in EXPECTED), "a stored old spelling resolves to the new title")

    rec = os.path.join(tkb, "cred_rename_out", sorted(os.listdir(T("cred_rename_out")))[0])
    _r, uout = quiet(UNDO.main, [rec, "--apply", "--json-only"])
    check("DRIFT" not in uout, "the undo runs with no drift")
    for name in ("credentials.json", "unified_titles.json", "coci_articulations.json"):
        check(load(T(name)) == load(os.path.join(KB, name)), "the undo restores %s exactly" % name)
finally:
    shutil.rmtree(tmp, ignore_errors=True)

print("exhibit_common_titles_delta_plan_test.py: %d failed" % len(fails) if fails else "exhibit_common_titles_delta_plan_test.py: all passed")
sys.exit(1 if fails else 0)
