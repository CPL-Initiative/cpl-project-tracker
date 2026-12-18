#!/usr/bin/env python3
"""Fixture checks for kb/_identities_rebuild.py — the identities map of
kb/coci_articulations.json rebuilt from the current catalog by the 1b entry rule.

The failure this guards: the export's rollup (excel_to_dashboard.articulation_rollup)
builds a row's adopter and potential lists from `identities[member]`, so an
articulated member with no entry contributes nothing. When a curator merges that
member into a target, its earning colleges and the colleges that teach it never
reach the target's row (FIRE M1274 into FIRE 130 X, 2026-11-13: the lists stayed
5 and 6 after the merge).

Every check runs on a fixture, never on the committed map, which the daily run
rewrites. One check per failure: a merged-away member with no entry; a stale
offering kept; a stamp kept on an entry that now describes another course; a
C-ID/CCN entry rewritten or dropped; an orphan dropped without a ruling; a gate
removed; a plan applied that is not the plan reviewed; an apply that cannot be
undone byte for byte; a dry run that writes the map.

Run from repo root: python3 tests/identities_rebuild_test.py
"""
import copy
import json
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _identities_rebuild as ib  # noqa: E402
from excel_to_dashboard import articulation_rollup  # noqa: E402  (the export's own rule)

results = []


def check(name, cond):
    results.append((name, bool(cond)))
    print(("PASS  " if cond else "FAIL  ") + name)


def course(title, spread=1, **kw):
    r = {"common_title": title, "discipline": "Fire Technology", "confidence": 0.8,
         "subject_spread": spread, "credit_status": "Credit"}
    r.update(kw)
    return r


def rec(cid, earned, system="M-ID"):
    return {"course_id": cid, "identity_system": system, "earned_by_colleges": list(earned),
            "exhibit_id": "X-" + cid}


# The catalog. FIRE M1001 is merged away into the C-ID FIRE 130 X and has no
# entry (the FIRE M1274 shape). FIRE M1002 carries a stale offering and a
# re-key stamp. FIRE M1003 is a singleton with no entry. FIRE M1004's entry
# describes another course; FIRE M1005's differs only by a numeral. FIRE M1006
# sits at subject_spread 8 exactly. OLD M1009 is an entry no record names (a
# pre-fold key on a live id). MATH 110 is a C-ID entry no record names.
# AG-AB 108 108 is a C-ID record with no entry; NULL is the literal key.
cat = {"FIRE M1001": course("Building Construction", spread=9),
       "FIRE M1002": course("Fire Behavior"),
       "FIRE M1004": course("Fire Prevention"),
       "FIRE M1005": course("Firefighter II"),
       "FIRE M1006": course("Fire Hydraulics", spread=8),
       "OLD M1009": course("Pottery")}
sg = {"FIRE M1003": course("Wildland Fire", college="Gamma College")}
mem = {"FIRE M1001": [{"college": "Alpha College"}, {"college": "Beta College"}, {"college": "Delta College"}],
       "FIRE M1002": [{"college": "Alpha College"}, {"college": "Epsilon College"}],
       "FIRE M1004": [{"college": "Alpha College"}],
       "FIRE M1005": [{"college": "Beta College"}],
       "FIRE M1006": [{"college": "Beta College"}],
       "OLD M1009": [{"college": "Omega College"}]}
cid_entry = {"identity_system": "C-ID", "title": None, "colleges_offering": ["Kappa College", "Lambda College"],
             "colleges_offering_count": 2}
cid_unarticulated = {"identity_system": "C-ID", "title": None, "colleges_offering": ["Mu College"],
                     "colleges_offering_count": 1}
d = lambda cid, **kw: {**ib.derive_entry(cid, cat, sg, mem), **kw}
identities = {  # deliberately unsorted: the apply keeps this order
    "OLD M1009": d("OLD M1009", title="Something Else"),
    "FIRE 130 X": cid_entry,
    "MATH 110": cid_unarticulated,
    "FIRE M1002": d("FIRE M1002", colleges_offering=["Old College"], colleges_offering_count=1,
                    _identities_rekeyed_from="FIRE M0999"),
    "FIRE M1004": d("FIRE M1004", title="Ceramics", _identities_rekeyed_from="FIRE M0998"),
    "FIRE M1005": d("FIRE M1005", title="Firefighter 2", _identities_rekeyed_from="FIRE M0997"),
}
records = [rec("FIRE 130 X", ["Kappa College"], "C-ID"), rec("FIRE M1001", ["Alpha College", "Zeta College"]),
           rec("FIRE M1002", ["Alpha College"]), rec("FIRE M1003", ["Gamma College"]),
           rec("FIRE M1004", ["Alpha College"]), rec("FIRE M1005", ["Beta College"]),
           rec("FIRE M1006", ["Beta College"]), rec("ZZZ M1001", ["Q"]),
           rec("AG-AB 108 108", ["Q"], "C-ID"), rec("NULL", ["Q"], "C-ID")]
earned = {}
for r in records:
    earned.setdefault(r["course_id"], set()).update(r["earned_by_colleges"])

plan = ib.compute_plan(identities, records, cat, sg, mem)
check("an articulated M-ID with no entry is filled", set(plan["fill"]) == {"FIRE M1001", "FIRE M1003", "FIRE M1006"})
check("a filled entry's offering is the id's membership colleges",
      plan["fill"]["FIRE M1001"]["colleges_offering"] == ["Alpha College", "Beta College", "Delta College"])
check("a singleton's offering is its own college", plan["fill"]["FIRE M1003"]["colleges_offering"] == ["Gamma College"]
      and plan["fill"]["FIRE M1003"]["is_singleton"] is True)
check("a filled entry carries no over_merged flag (Sam, 2026-12-18)", "over_merged" not in plan["fill"]["FIRE M1006"])
check("subject spread stays as a plain number", plan["fill"]["FIRE M1006"]["subject_spread"] == 8)
_lev_doc = {"total_adoption_leverage": 0, "records_with_nonempty_leverage": 0,
            "identities": {"FIRE M1001": {"colleges_offering": ["Alpha College", "Beta College", "Delta College"]}},
            "articulations": [{"course_id": "FIRE M1001", "identity_system": "M-ID", "earned_by_colleges": ["Alpha College"],
                               "adoption_leverage": ["Beta College"], "adoption_leverage_count": 1},
                              {"course_id": "NULL", "identity_system": "C-ID", "earned_by_colleges": [],
                               "adoption_leverage": ["Zeta College"], "adoption_leverage_count": 1}]}
_lev = ib.refresh_leverage(_lev_doc, maps=[])
check("refresh_leverage: a stale list becomes offering minus earned, totals follow",
      _lev_doc["articulations"][0]["adoption_leverage"] == ["Beta College", "Delta College"]
      and _lev_doc["articulations"][0]["adoption_leverage_count"] == 2
      and _lev_doc["total_adoption_leverage"] == 3 and _lev_doc["records_with_nonempty_leverage"] == 2)
check("refresh_leverage: a record with no entry is counted and left unchanged",
      _lev["unresolved"] == ["NULL"] and _lev_doc["articulations"][1]["adoption_leverage"] == ["Zeta College"])
check("stale entries are refreshed", set(plan["refresh"]) == {"FIRE M1002", "FIRE M1004", "FIRE M1005"})
check("refresh reasons separate substance from numerals",
      plan["refresh_why"] == {"FIRE M1002": "offering differs from the membership",
                              "FIRE M1004": "title differs in substance",
                              "FIRE M1005": "title differs only by numerals, case or punctuation"})
check("a C-ID/CCN entry is kept, never derived", plan["keep_cid"] == ["FIRE 130 X"])
check("a C-ID record id with no entry is its own class", plan["cid_no_entry"] == ["AG-AB 108 108"])
check("the literal NULL course_id is flagged apart", plan["null_key"] == ["NULL"])
check("an M-ID record id in no catalog is listed, not written", plan["no_record"] == ["ZZZ M1001"])
check("an M-ID entry no record names is an orphan; a C-ID one is not", plan["orphan"] == ["OLD M1009"]
      and plan["cid_unarticulated"] == ["MATH 110"])

# ── the guard: a merged-away member reaches its target, through the export's rollup ──
mids = ["FIRE 130 X", "FIRE M1001"]  # the target, then the member merged into it
check("before: the member with no entry adds nothing to its target (the bug)",
      articulation_rollup(identities, earned, mids) == (["Kappa College"], ["Lambda College"]))
check("before: the invariant names the member",
      ib.missing_entries(identities, records, cat, sg) == ["FIRE M1001", "FIRE M1003", "FIRE M1006"])
new = ib.apply_plan(identities, plan, now="2026-11-14T00:00:00Z")
after = articulation_rollup(new, earned, mids)
check("after: the target's adopters take the member's earning colleges",
      after[0] == ["Alpha College", "Kappa College", "Zeta College"])
check("after: the target's potential takes the member's teaching colleges, less its adopters",
      after[1] == ["Beta College", "Delta College", "Lambda College"])
check("after: no articulated live M-ID lacks an entry", ib.missing_entries(new, records, cat, sg) == [])
check("the builder's report uses the export's rollup, not a copy", ib.target_lists(new, earned, mids) == after)

check("the map's key order is kept; fills follow in sorted order",
      list(new) == list(identities) + ["FIRE M1001", "FIRE M1003", "FIRE M1006"])
check("refresh replaces the stale offering", new["FIRE M1002"]["colleges_offering"] == ["Alpha College", "Epsilon College"])
check("refresh keeps the re-key stamp when the title still names the course",
      new["FIRE M1002"].get("_identities_rekeyed_from") == "FIRE M0999"
      and new["FIRE M1005"].get("_identities_rekeyed_from") == "FIRE M0997")
check("a refresh that changes the course moves the stamp to _superseded_rekeyed_from",
      "_identities_rekeyed_from" not in new["FIRE M1004"]
      and new["FIRE M1004"].get("_superseded_rekeyed_from") == "FIRE M0998")
both = dict(identities, **{
    "FIRE M1004": dict(identities["FIRE M1004"], _superseded_rekeyed_from="FIRE M0900"),
    "FIRE M1005": dict(identities["FIRE M1005"], _superseded_rekeyed_from="FIRE M0901")})
nb = ib.apply_plan(both, ib.compute_plan(both, records, cat, sg, mem))
check("an entry with both stamps keeps its superseded stamp when the title still names the course",
      nb["FIRE M1005"].get("_superseded_rekeyed_from") == "FIRE M0901"
      and nb["FIRE M1005"].get("_identities_rekeyed_from") == "FIRE M0997")
check("an entry with both stamps keeps the earlier superseded stamp beside the new one",
      nb["FIRE M1004"].get("_superseded_rekeyed_from") == ["FIRE M0900", "FIRE M0998"]
      and "_identities_rekeyed_from" not in nb["FIRE M1004"])
check("every rebuilt entry carries _identities_rebuilt_at; untouched ones do not",
      all(new[k].get("_identities_rebuilt_at") == "2026-11-14T00:00:00Z"
          for k in list(plan["fill"]) + list(plan["refresh"]))
      and "_identities_rebuilt_at" not in new["FIRE 130 X"])
check("the C-ID/CCN entries are the same objects", new["FIRE 130 X"] is cid_entry and new["MATH 110"] is cid_unarticulated)
check("an orphan is kept unless the drop is asked for", "OLD M1009" in new)
dropped = ib.apply_plan(identities, plan, drop_orphans=True)
check("an orphan is dropped when asked", "OLD M1009" not in dropped)
check("an unarticulated C-ID entry survives the drop", dropped.get("MATH 110") == cid_unarticulated)
again = ib.compute_plan(new, records, cat, sg, mem)
check("a second plan changes nothing", not again["fill"] and not again["refresh"])
check("the input map is not mutated", "FIRE M1001" not in identities
      and identities["FIRE M1002"]["colleges_offering"] == ["Old College"])

# ── each gate fails on a map that breaks it ──────────────────────────────────
G1, G2, G3 = ("G1 every articulated live M-ID has an entry", "G2 every C-ID/CCN entry untouched",
              "G3 a second plan changes nothing")
check("the gates pass on the planned map", all(ib.apply_gates(identities, new, records, cat, sg, mem).values()))
no_fill = {k: v for k, v in new.items() if k != "FIRE M1001"}
check("G1 fails when a fill is missing", ib.apply_gates(identities, no_fill, records, cat, sg, mem).get(G1) is False)
bad_cid = dict(new, **{"FIRE 130 X": dict(cid_entry, colleges_offering=["X"])})
check("G2 fails when a C-ID/CCN entry changes", ib.apply_gates(identities, bad_cid, records, cat, sg, mem).get(G2) is False)
stale = dict(new, **{"FIRE M1002": identities["FIRE M1002"]})
check("G3 fails when a refresh is left undone", ib.apply_gates(identities, stale, records, cat, sg, mem).get(G3) is False)

# ── the CLI on a fixture kb ──────────────────────────────────────────────────
with tempfile.TemporaryDirectory() as td:
    def dump(name, obj):
        p = os.path.join(td, name)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w", encoding="utf-8") as f:
            json.dump(obj, f, indent=2, ensure_ascii=False)
            f.write("\n")
    dump("coci_articulations.json", {"identities": identities, "articulations": records})
    dump("coci_minted_courses.json", {"courses": cat})
    dump("coci_minted_singletons.json", {"courses": sg})
    dump("coci_minted_memberships.json", {"memberships": mem})
    dump("coci_curation.json", {"curations": {"FIRE M1001": {"merge_into": "FIRE 130 X"}}})
    dump(os.path.join("reference", "coci_courses.json"), {"courses": {"FIRE 130 X": {}}})
    art_path = os.path.join(td, "coci_articulations.json")
    original = open(art_path, "rb").read()
    out = os.path.join(td, "out")
    env = dict(os.environ, IDENTITIES_REBUILD_KB=td, IDENTITIES_REBUILD_OUT=out)
    script = os.path.join(ROOT, "kb", "_identities_rebuild.py")
    run = lambda *a: subprocess.run([sys.executable, script, *a], env=env, capture_output=True, text=True)
    unchanged = lambda: open(art_path, "rb").read() == original

    check("--check fails while an articulated live M-ID has no entry", run("--check").returncode == 1)
    r = run("--out", os.path.join(out, "plan"))
    plan_path = os.path.join(out, "plan", "plan.json")
    check("the default dry run succeeds, writes its plan and leaves the map byte-identical",
          r.returncode == 0 and os.path.exists(plan_path) and unchanged())
    pj = json.load(open(plan_path, encoding="utf-8"))
    check("the plan names the fills, refreshes and orphans",
          sorted(pj["fill"]) == ["FIRE M1001", "FIRE M1003", "FIRE M1006"] and pj["orphan"] == ["OLD M1009"]
          and pj["merge_targets"]["FIRE 130 X"]["adopted"] == [1, 3])
    check("--apply without --expect-plan aborts", run("--apply").returncode != 0 and unchanged())
    check("--drop-orphans without --apply aborts", run("--drop-orphans", "--ruling", "x").returncode != 0)
    r = run("--apply", "--expect-plan", plan_path, "--drop-orphans", "--ruling", "   ")
    check("--drop-orphans with a blank ruling aborts and writes nothing", r.returncode != 0 and unchanged())
    tampered = os.path.join(td, "tampered.json")
    with open(tampered, "w", encoding="utf-8") as f:
        json.dump(dict(pj, fill=pj["fill"][:-1]), f)
    r = run("--apply", "--expect-plan", tampered)
    check("--apply aborts when the plan differs from the one named", r.returncode != 0 and unchanged())
    # The same keys, one entry's content moved since the dry run: a new college in FIRE M1001's membership.
    mem_path = os.path.join(td, "coci_minted_memberships.json")
    mem_bytes = open(mem_path, "rb").read()
    dump("coci_minted_memberships.json", {"memberships": dict(mem, **{"FIRE M1001": mem["FIRE M1001"] + [{"college": "Nu College"}]})})
    r = run("--apply", "--expect-plan", plan_path)
    check("--apply aborts naming an entry whose content moved since the dry run, writing nothing",
          r.returncode != 0 and "content" in r.stderr and "FIRE M1001" in r.stderr and unchanged())
    with open(mem_path, "wb") as f:
        f.write(mem_bytes)
    r = run("--apply", "--expect-plan", plan_path)
    doc = json.load(open(art_path, encoding="utf-8"))
    receipt_path = os.path.join(out, "plan", "apply_receipt.json")
    check("--apply writes the fills, keeps the orphan and stamps the era",
          r.returncode == 0 and "FIRE M1001" in doc["identities"] and "OLD M1009" in doc["identities"]
          and doc.get("_identities_rebuilt", [{}])[-1].get("fill") == 3)
    rc = json.load(open(receipt_path, encoding="utf-8")) if os.path.exists(receipt_path) else {}
    check("the receipt holds every key's before-value (null for a fill)",
          rc.get("entries", {}).get("FIRE M1001", {}).get("before", 0) is None
          and rc["entries"]["FIRE M1002"]["before"] == identities["FIRE M1002"]
          and set(rc["entries"]) == {"FIRE M1001", "FIRE M1003", "FIRE M1006", "FIRE M1002", "FIRE M1004", "FIRE M1005"})
    check("--check passes after the apply", run("--check").returncode == 0)
    check("a second --apply on the same plan is refused", run("--apply", "--expect-plan", plan_path).returncode != 0)
    applied = open(art_path, "rb").read()
    receipt_bytes = open(receipt_path, "rb").read()
    # The map put back by hand (a revert of the map alone): the plan matches again,
    # so only the receipt check stands between a second apply and the receipt that undoes the first.
    with open(art_path, "wb") as f:
        f.write(original)
    r = run("--apply", "--expect-plan", plan_path)
    check("with the map put back by hand, a second apply is refused by the receipt and writes nothing",
          r.returncode != 0 and "never twice" in r.stderr and unchanged()
          and open(receipt_path, "rb").read() == receipt_bytes)
    with open(art_path, "wb") as f:
        f.write(applied)
    r = run("--undo", receipt_path)
    check("--undo restores the map byte for byte", r.returncode == 0 and unchanged())
    check("a second --undo is refused", run("--undo", receipt_path).returncode != 0 and unchanged())

    # Undo refuses a map that moved since the apply, cleanly, writing nothing.
    r = run("--apply", "--expect-plan", plan_path)
    check("after an undo the plan applies again", r.returncode == 0)
    def edit_map(fn):
        doc = json.load(open(art_path, encoding="utf-8"))
        fn(doc["identities"])
        with open(art_path, "w", encoding="utf-8") as f:
            json.dump(doc, f, indent=2, ensure_ascii=False)
            f.write("\n")
        return open(art_path, "rb").read()
    moved = edit_map(lambda m: m["FIRE M1002"].update(colleges_offering=["Edited College"]))
    r = run("--undo", receipt_path)
    check("--undo refuses when a rebuilt entry changed since the apply, writing nothing",
          r.returncode != 0 and "changed since the apply" in r.stderr and open(art_path, "rb").read() == moved)
    moved = edit_map(lambda m: m.pop("MATH 110"))
    r = run("--undo", receipt_path)
    check("--undo refuses when a key was deleted since the apply: a clean abort naming it, no traceback",
          r.returncode != 0 and "MATH 110" in r.stderr and "Traceback" not in r.stderr
          and open(art_path, "rb").read() == moved)

# ── the plan comparison itself ───────────────────────────────────────────────
pj_like = {"fill": sorted(plan["fill"]), "refresh": sorted(plan["refresh"]), "orphan": list(plan["orphan"]),
           "entry_hashes": ib.entry_hashes(plan)}
check("plan_drift is empty for the reviewed plan", ib.plan_drift(plan, pj_like) == {})
moved_plan = copy.deepcopy(plan)
moved_plan["refresh"]["FIRE M1002"]["colleges_offering"] = ["Alpha College", "Nu College"]
check("plan_drift names an entry whose offering moved, with the same key sets",
      ib.plan_drift(moved_plan, pj_like) == {"content": ["FIRE M1002"]})
check("plan_drift refuses a plan with no entry hashes",
      "content" in ib.plan_drift(plan, {k: v for k, v in pj_like.items() if k != "entry_hashes"}))
check("plan_drift names a fill set that differs",
      ib.plan_drift(plan, dict(pj_like, fill=pj_like["fill"][:-1])) == {"fill": ["FIRE M1006"]})
check("plan_drift names a refresh set that differs",
      set(ib.plan_drift(plan, dict(pj_like, refresh=["FIRE M1002"]))) == {"refresh"})
check("plan_drift names an orphan set that differs",
      ib.plan_drift(plan, dict(pj_like, orphan=[])) == {"orphan": ["OLD M1009"]})

# ── do_apply honors a failed gate ────────────────────────────────────────────
import argparse  # noqa: E402
with tempfile.TemporaryDirectory() as td:
    art_path = os.path.join(td, "coci_articulations.json")
    with open(art_path, "w", encoding="utf-8") as f:
        json.dump({"identities": identities, "articulations": records}, f, indent=2, ensure_ascii=False)
        f.write("\n")
    before = open(art_path, "rb").read()
    plan_path = os.path.join(td, "plan.json")
    with open(plan_path, "w", encoding="utf-8") as f:
        json.dump(pj_like, f)
    args = argparse.Namespace(expect_plan=plan_path, drop_orphans=False, ruling=None)
    real_gates = ib.apply_gates
    ib.apply_gates = lambda *a: {"G0 a gate that fails": False}
    try:
        try:
            ib.do_apply(args, json.load(open(art_path)), art_path, identities, records, cat, sg, mem, plan)
            refused = False
        except SystemExit as e:
            refused = e.code not in (0, None)
    finally:
        ib.apply_gates = real_gates
    check("a failed gate stops the apply: nothing written, no receipt",
          refused and open(art_path, "rb").read() == before
          and not os.path.exists(os.path.join(td, "apply_receipt.json")))

# ── an interrupted apply or undo is settled by the next run ──────────────────
class Boom(OSError):
    pass


def fixture_kb(td):
    for name, obj in (("coci_articulations.json", {"identities": identities, "articulations": records}),
                      ("coci_minted_courses.json", {"courses": cat}), ("coci_minted_singletons.json", {"courses": sg}),
                      ("coci_minted_memberships.json", {"memberships": mem}),
                      ("coci_curation.json", {"curations": {"FIRE M1001": {"merge_into": "FIRE 130 X"}}}),
                      (os.path.join("reference", "coci_courses.json"), {"courses": {"FIRE 130 X": {}}})):
        p = os.path.join(td, name)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w", encoding="utf-8") as f:
            json.dump(obj, f, indent=2, ensure_ascii=False)
            f.write("\n")
    env = dict(os.environ, IDENTITIES_REBUILD_KB=td, IDENTITIES_REBUILD_OUT=os.path.join(td, "out"))
    script = os.path.join(ROOT, "kb", "_identities_rebuild.py")
    run = lambda *a: subprocess.run([sys.executable, script, *a], env=env, capture_output=True, text=True)
    run("--out", os.path.join(td, "out", "p"))
    return os.path.join(td, "coci_articulations.json"), os.path.join(td, "out", "p", "plan.json"), run


def inproc(fn_name, art_path, plan_path, fail):
    """Run do_apply or do_undo in-process with one write made to fail; True when it raised."""
    real = getattr(ib, fail[0])
    calls = {"n": 0}

    def flaky(*a, **kw):
        calls["n"] += 1
        if calls["n"] == fail[1]:
            raise Boom("injected write failure")
        return real(*a, **kw)
    setattr(ib, fail[0], flaky)
    try:
        if fn_name == "apply":
            ident = json.load(open(art_path, encoding="utf-8"))["identities"]
            p = ib.compute_plan(ident, records, cat, sg, mem)
            ib.do_apply(argparse.Namespace(expect_plan=plan_path, drop_orphans=False, ruling=None),
                        json.load(open(art_path, encoding="utf-8")), art_path, ident, records, cat, sg, mem, p)
        else:
            ib.do_undo(os.path.join(os.path.dirname(plan_path), "apply_receipt.json"), art_path)
        return False
    except Boom:
        return True
    finally:
        setattr(ib, fail[0], real)


state = lambda plan_path: json.load(open(os.path.join(os.path.dirname(plan_path), "apply_receipt.json")))["state"]

with tempfile.TemporaryDirectory() as td:
    art_path, plan_path, run = fixture_kb(td)
    original = open(art_path, "rb").read()
    raised = inproc("apply", art_path, plan_path, ("_write_map", 1))
    check("a failed map write leaves the map untouched and the receipt pending",
          raised and open(art_path, "rb").read() == original and state(plan_path) == "pending_apply")
    r = run("--undo", os.path.join(os.path.dirname(plan_path), "apply_receipt.json"))
    check("then --undo settles it: nothing to undo, the map untouched, the receipt abandoned",
          r.returncode == 0 and "never reached the map" in r.stdout and open(art_path, "rb").read() == original
          and state(plan_path) == "abandoned")
    inproc("apply", art_path, plan_path, ("_write_map", 1))
    r = run("--apply", "--expect-plan", plan_path)
    check("after another failed map write, the next --apply settles the receipt and applies",
          r.returncode == 0 and "abandoned" in r.stdout and state(plan_path) == "applied"
          and open(art_path, "rb").read() != original)
    r = run("--undo", os.path.join(os.path.dirname(plan_path), "apply_receipt.json"))
    check("and that apply undoes byte for byte", r.returncode == 0 and open(art_path, "rb").read() == original)

with tempfile.TemporaryDirectory() as td:
    art_path, plan_path, run = fixture_kb(td)
    original = open(art_path, "rb").read()
    receipt_path = os.path.join(os.path.dirname(plan_path), "apply_receipt.json")
    raised = inproc("apply", art_path, plan_path, ("_write_receipt", 2))
    applied = open(art_path, "rb").read()
    check("a failed mark after the map write leaves the map applied and the receipt pending",
          raised and applied != original and state(plan_path) == "pending_apply")
    r = run("--apply", "--expect-plan", plan_path)
    check("then --apply settles the receipt as applied and refuses a second apply",
          r.returncode != 0 and "never twice" in r.stderr and state(plan_path) == "applied"
          and open(art_path, "rb").read() == applied)
    raised = inproc("undo", art_path, plan_path, ("_write_map", 1))
    check("a failed map write in --undo leaves the map applied and the receipt pending its undo",
          raised and open(art_path, "rb").read() == applied and state(plan_path) == "pending_undo")
    r = run("--undo", receipt_path)
    check("then --undo settles it and undoes byte for byte",
          r.returncode == 0 and open(art_path, "rb").read() == original and state(plan_path) == "undone")

# ── the export calls the shared rule ─────────────────────────────────────────
src = open(os.path.join(ROOT, "excel_to_dashboard.py"), encoding="utf-8").read()
check("the export's nested rollup delegates to articulation_rollup",
      "return articulation_rollup(art_ident, earned, mids)" in src)

passed = sum(1 for _, ok in results if ok)
print("\n%d/%d assertions passed" % (passed, len(results)))
sys.exit(0 if passed == len(results) and results else 1)
