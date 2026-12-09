#!/usr/bin/env python3
"""Sam's WEXP cleanup, sections A1 and A2 (approved 2026-12-07, 5:52 AM PT, Subjects' chat; S777).

WHAT THIS GUARDS:
  (1) the A1 plan (kb/_wexp_remint.py) recomputed from the committed identity files equals the committed dry-run
      receipt kb/wexp_remint_out/2026-12-07/alias_map.json: nine ids, each to WEXP keeping its number, 11 member
      courses, every gate passing, or the list is the one that drifted;
  (2) the receipt is a DRY RUN: not applied, not in kb/alias_chain.py ALIAS_MAPS, no identity record stamped;
      once APPLIED (S779, 2026-12-07) (1), (2) and (4) read the applied state instead: each old id gone, each new id
      stamped from its old one, the receipt registered once in ALIAS_MAPS and resolving through the chain;
  (3) nothing the ruling holds or leaves is in it: the A2 heads, the A4 M-IDs, IDST M1123, the Feather River members;
  (4) a rehearsal of the apply on a scratch copy passes P1, P3 and the post gates;
  (5) the A2 migration deletes exactly the two bot rows the committed overlay holds, declares 2 rows, and its
      rollback puts back the same two; it does not touch HORT M10KU or the Feather River pointers, and .apply does not
      name it (the conductor dispatches after the merge).
Run from repo root: python3 tests/wexp_remint_s777_test.py
"""
import glob
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _authority_recode_dryrun as rec  # noqa: E402
import _eths_remint as er  # noqa: E402
import _wexp_remint as W  # noqa: E402
import alias_chain as ac  # noqa: E402

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


RECEIPT = "kb/wexp_remint_out/2026-12-07/alias_map.json"
docs = er.load_docs(os.path.join(ROOT, "kb"))
C, S = docs["courses"]["courses"], docs["singletons"]["courses"]
U, M = docs["curation"]["curations"], docs["memberships"]["memberships"]
plan = W.compute_plan(C, S, M, U, rec.load_id_reservations())
receipt = json.load(open(os.path.join(ROOT, RECEIPT), encoding="utf-8"))
frozen = {k: v["new_id"] for k, v in receipt["aliases"].items()}

APPLIED = bool(receipt.get("_applied_at"))
check("(1) nine ids, each to WEXP keeping its number",
      len(frozen) == 9 and all(v == "WEXP " + k.split(" ")[1] for k, v in frozen.items()), frozen)
if not APPLIED:
    # (1)
    check("(1) every gate passes", all(v.get("pass") for v in plan["validation"].values()),
          {k: v for k, v in plan["validation"].items() if not v.get("pass")})
    check("(1) the plan equals the committed receipt", plan["alias"] == frozen, (plan["alias"], frozen))
    check("(1) the nine hold 11 member courses, as the list says", sum(v["members"] for v in plan["moves"].values()) == 11,
          {k: v["members"] for k, v in plan["moves"].items()})
    check("(1) each move lands on Work Experience Instructors",
          all(v["discipline"] == "Work Experience Instructors" for v in plan["moves"].values()))
    # (2)
    check("(2) the receipt is a dry run", "DRY RUN" in receipt["_status"], receipt["_status"])
    check("(2) ALIAS_MAPS does not name it yet", not any("wexp_remint_out" in p for p in ac.ALIAS_MAPS))
    check("(2) no identity record carries the stamp",
          not any(r.get(W.STAMP) for r in list(C.values()) + list(S.values())))
else:
    ids = dict(C, **S)
    stamped = {k: r.get(W.STAMP) for k, r in ids.items() if r.get(W.STAMP)}
    check("(1) APPLIED: no old id stands and every new id stands", not (set(frozen) & set(ids))
          and set(frozen.values()) <= set(ids), (set(frozen) & set(ids), set(frozen.values()) - set(ids)))
    # A2 (S784, kb/wexp_remint_out/2026-12-08) stamps a tenth id, WEXP M10HY from CRIM M10HY, under the same stamp.
    a2 = {"WEXP M10HY": "CRIM M10HY"} if "WEXP M10HY" in stamped else {}
    check("(2) APPLIED: exactly the nine new ids carry the stamp, each from its old id (plus A2's one, once applied)",
          stamped == dict({v: k for k, v in frozen.items()}, **a2), stamped)
    check("(2) APPLIED: the receipt says so and counts 9 ids", "APPLIED" in receipt["_status"]
          and receipt["_counts"]["courses"] + receipt["_counts"]["singletons"] == 9, receipt.get("_counts"))
    wexp = [p for p in ac.ALIAS_MAPS if "wexp_remint_out" in p]
    check("(2) APPLIED: ALIAS_MAPS names it once, first of the WEXP maps, with only A2's after it among the WEXP maps",
          wexp.count(RECEIPT) == 1 and wexp[0] == RECEIPT
          and [p for p in ac.ALIAS_MAPS[ac.ALIAS_MAPS.index(RECEIPT) + 1:] if "wexp_remint_out" in p]
          in ([], ["kb/wexp_remint_out/2026-12-08/alias_map.json"]))
    # Resolve from the era just before this map (ac.pending_maps): three old ids (BUSI M1091, BUSI M10QJ, FIRE M1320)
    # are also OLD keys of the 2026-06-12 subj4 fold, a simultaneous permutation that handed their strings to other
    # courses, so a from-era-0 resolve is the telescoping defect the era guard exists to stop.
    i = ac.ALIAS_MAPS.index(RECEIPT)
    pending, _ = ac.pending_maps(None, baseline_through=ac.ALIAS_MAPS[i - 1])
    maps = ac.load_maps(pending)
    check("(2) APPLIED: from the era before it, each old id resolves through the chain to its new id",
          pending[:1] == [RECEIPT] and all(ac.resolve_id(k, maps) == v for k, v in frozen.items()), pending)

# (3)
held = {"HORT M1106", "CRIM M1330", "WEXP M10CZ", "CRIM M10HY", "CRIM M10HX", "CRIM M10HZ", "IDST M1123",
        "ECE 210", "SWHS 120B", "ADS 200 X", "JOUR 100", "THTR 192", "COMM C1000H"}
check("(3) nothing held or left is in the receipt", not (held & set(frozen)), held & set(frozen))

# (4) the apply rehearsed on a scratch copy, the overlay's own rows as the fresh read (the dry-run state only:
# once applied, P0 refuses a second apply by design)
if not APPLIED:
    with tempfile.TemporaryDirectory() as tmp:
        kb = os.path.join(tmp, "kb")
        os.makedirs(kb)
        for f in er.FILES.values():
            shutil.copy(os.path.join(ROOT, "kb", f), kb)
        rp = os.path.join(tmp, "alias_map.json")
        shutil.copy(os.path.join(ROOT, RECEIPT), rp)
        live = [{"course_id": k, "field": f, "value": v} for k, e in U.items() if isinstance(e, dict)
                and (k in frozen or e.get("merge_into") in frozen) for f, v in e.items() if not f.startswith("reviewed")]
        lp = os.path.join(tmp, "live.json")
        json.dump(live, open(lp, "w"))
        env = dict(os.environ, ETHS_REMINT_KB=kb)
        p = subprocess.run([sys.executable, os.path.join(ROOT, "kb", "_wexp_remint.py"), "--apply", "--receipt", rp,
                            "--fresh-read", lp], cwd=ROOT, env=env, capture_output=True, text=True)
        out = p.stdout + p.stderr
        check("(4) the rehearsed apply passes P1, P3 and the post gates", p.returncode == 0 and "APPLIED" in out
              and "FAIL" not in out, out[-600:])
        after = json.load(open(os.path.join(kb, "coci_minted_singletons.json"), encoding="utf-8"))["courses"]
        check("(4) after the rehearsal WEXP M10QJ stands, stamped from BUSI M10QJ",
              (after.get("WEXP M10QJ") or {}).get(W.STAMP) == "BUSI M10QJ" and "BUSI M10QJ" not in after)

# (5) the A2 migration
mig = open(os.path.join(ROOT, "kb", "migrations", "2026-12-07_s777_wexp_a2_unmerge.sql"), encoding="utf-8").read()
rb = open(os.path.join(ROOT, "kb", "migrations", "2026-12-07_s777_wexp_a2_unmerge_rollback.sql"), encoding="utf-8").read()
pairs = {("WEXP M10CZ", "HORT M1106"), ("CRIM M10HY", "CRIM M1330")}
# The A2 delete applied on 2026-12-08 (run 48009079867, #4345) and the daily build synced the curation snapshot the
# same day, so the overlay reads the post-delete state: neither bot row stands. Before the sync it held both.
A2_SYNCED = not any((U.get(k) or {}).get("merge_into") for k, _ in pairs)
for k, v in sorted(pairs):
    e = U.get(k) or {}
    if A2_SYNCED:
        check("(5) A2 SYNCED: the overlay no longer holds (%s, merge_into, %s)" % (k, v), not e.get("merge_into"), e)
    else:
        check("(5) the overlay holds (%s, merge_into, %s) by the title bot" % (k, v),
              e.get("merge_into") == v and e.get("reviewed_by") == "automerge-titlelane-v1@bot"
              and e.get("reviewed_at") == "2026-06-13T17:47:56.243497+00:00", e)
    check("(5) the migration guards and the rollback restores %s" % k,
          f"t.course_id = '{k}' and t.value = '{v}'" in mig and f"('{k}', 'merge_into', '{v}'" in rb)
check("(5) the migration declares two kb_curation rows", mig.startswith("-- declared-rows: public.kb_curation 2\n"))
check("(5) the delete names only the two keys",
      re.findall(r"k\.course_id in \(([^)]*)\)", mig) == ["'WEXP M10CZ', 'CRIM M10HY'"] * 2)
check("(5) HORT M10KU and the Feather River pointers are untouched",
      all(x not in re.sub(r"--.*", "", mig) for x in ("HORT M10KU", "CRIM M10HX", "CRIM M10HZ")))
check("(5) the overlay holds no person's row on the four ids",
      all(str((U.get(k) or {}).get("reviewed_by", "@bot")).endswith("@bot") for k in
          ("WEXP M10CZ", "HORT M1106", "CRIM M10HY", "CRIM M1330")))
A2_APPLIED = any((r or {}).get(W.STAMP) == "CRIM M10HY" for r in list(C.values()) + list(S.values()))
if A2_APPLIED:
    # S784 applied A2 (kb/wexp_remint_out/2026-12-08): CRIM M10HY is gone, WEXP M10HY stands, the plan is empty.
    check("(3) A2 APPLIED: CRIM M10HY is now WEXP M10HY, the plan carries nothing, and it stays out of the A1 receipt",
          "CRIM M10HY" not in C and "CRIM M10HY" not in S and not plan["alias"] and not plan["waiting_on_a2"]
          and "CRIM M10HY" not in frozen, (plan.get("waiting_on_a2"), plan.get("alias")))
elif A2_SYNCED:
    # Once synced, CRIM M10HY waits on nothing: the plan carries it as the tenth move, keeping its number, and it
    # stays out of the applied A1 receipt (its own dry run and apply follow, hunt-subjects-wexp-crim-m10hy-after-a2).
    check("(3) A2 SYNCED: CRIM M10HY waits on nothing, plans to WEXP M10HY, and stays out of the A1 receipt",
          "CRIM M10HY" in W.AFTER_A2 and not plan["waiting_on_a2"] and plan["alias"].get("CRIM M10HY") == "WEXP M10HY"
          and "CRIM M10HY" not in frozen, (plan.get("waiting_on_a2"), plan.get("alias")))
else:
    check("(3) CRIM M10HY is pinned and waits on the A2 delete, out of the receipt",
          "CRIM M10HY" in W.AFTER_A2 and "CRIM M10HY" in plan["waiting_on_a2"] and "CRIM M10HY" not in frozen,
          plan.get("waiting_on_a2"))

# (6) the two deferrals each have a hunt row with an owner and a recheck date
seeds = json.load(open(os.path.join(ROOT, "kb", "reference", "area_hunt_seeds.json"), encoding="utf-8"))
rows = {r["id"]: r for r in seeds["rows"]}
cr = rows.get("hunt-subjects-wexp-crim-m10hy-after-a2") or {}
# A2 applied S784 (#4404, rekey run 48163732068), so the row retired; before that it had to carry the checks below.
A2_DONE = "WEXP M10HY" in S or "WEXP M10HY" in C
# The A2 apply ran on 2026-12-08 (run 48009079867, #4345); the recheck note now records it and the snapshot wait.
check("(6) the CRIM M10HY row: Subjects, a recheck after the A2 apply (run named, waiting_on_a2), the migration named"
      if not A2_DONE else "(6) A2 APPLIED: the CRIM M10HY row has retired",
      (not cr) if A2_DONE else cr.get("area") == "subjects" and cr.get("owner", "").startswith("Subjects") and cr.get("recheck_on")
      and "48009079867" in cr.get("recheck_note", "") and "waiting_on_a2" in cr.get("recheck_note", "") and "2026-12-07_s777_wexp_a2_unmerge.sql" in cr.get("reason", ""), cr)
a3 = rows.get("hunt-subjects-wexp-a3-mint") or {}
check("(6) the A3 row: owner Sky, a recheck date, route (a) course moves then a pile-mint run, FSE 297 to MORT",
      a3.get("owner") == "Sky" and a3.get("recheck_on") and "CRS:<college>|<code>|<number>" in a3.get("reason", "")
      and "pile-mint run" in a3.get("reason", "") and "FSE 297" in a3.get("reason", "") and a3["frees"]["n"] == 50, a3)
check("(6) the totals count the rows", seeds["totals"]["rows"] == len(seeds["rows"]))

apply_ptr = open(os.path.join(ROOT, "kb", "migrations", ".apply"), encoding="utf-8").read()
# The A2 apply ran on 2026-12-08 (run 48009079867, #4345), so .apply names the migration until the next apply moves it.
a2_receipts = glob.glob(os.path.join(ROOT, "kb", "receipts", "migration_s777_wexp_a2_unmerge_*.json"))
check("(5) .apply points at it only once its apply receipt is filed (the conductor dispatches after the merge)",
      "s777_wexp" not in apply_ptr or bool(a2_receipts), apply_ptr)

fail = 0
for n, ok, why in results:
    print(("PASS " if ok else "FAIL ") + n + ("" if ok else "\n     " + str(why)[:400]))
    fail += 0 if ok else 1
print("%d/%d checks passed" % (len(results) - fail, len(results)))
sys.exit(1 if fail else 0)
