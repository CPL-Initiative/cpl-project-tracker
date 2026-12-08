#!/usr/bin/env python3
"""WEXP cleanup A2: CRIM M10HY to WEXP M10HY, the tenth move (Sam, 2026-12-07, 5:52 AM PT; S784).

The A2 unmerge applied 2026-12-08 (run 48009079867, #4345) and the curation snapshot synced, so kb/_wexp_remint.py's
plan carries CRIM M10HY alone under scope wexp-cleanup-a2. WHAT THIS GUARDS, while the receipt is a dry run:
  (1) the plan recomputed from the committed files equals kb/wexp_remint_out/2026-12-08/alias_map.json, every gate
      passes, and the nine A1 ids are not in it (P0 reads this plan's moves, not the applied nine);
  (2) the receipt is a DRY RUN and kb/alias_chain.py ALIAS_MAPS does not name it;
  (3) a rehearsal of the apply on a scratch copy passes P1, P3 and the post gates, and stamps WEXP M10HY from CRIM M10HY.
Once applied (S784): the old id gone, WEXP M10HY stamped from it, the receipt APPLIED, the chain resolving it.
Run from repo root: python3 tests/wexp_remint_a2_test.py
"""
import json
import os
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

RECEIPT = "kb/wexp_remint_out/2026-12-08/alias_map.json"
results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


docs = er.load_docs(os.path.join(ROOT, "kb"))
C, S = docs["courses"]["courses"], docs["singletons"]["courses"]
U, M = docs["curation"]["curations"], docs["memberships"]["memberships"]
receipt = json.load(open(os.path.join(ROOT, RECEIPT), encoding="utf-8"))
frozen = {k: v["new_id"] for k, v in receipt["aliases"].items()}

if not receipt.get("_applied_at"):
    plan = W.compute_plan(C, S, M, U, rec.load_id_reservations())
    check("(1) the plan is A2's scope and equals the receipt", plan["scopes"] == [W.SCOPE_A2]
          and receipt["_scope"] == [W.SCOPE_A2] and plan["alias"] == frozen == {"CRIM M10HY": "WEXP M10HY"},
          (plan["alias"], frozen))
    check("(1) every gate passes", all(v.get("pass") for v in plan["validation"].values()),
          {k: v for k, v in plan["validation"].items() if not v.get("pass")})
    check("(1) none of the nine A1 ids is in it", not (set(W.PINNED) & set(frozen)))
    check("(2) the receipt is a dry run", "DRY RUN" in receipt["_status"], receipt["_status"])
    check("(2) ALIAS_MAPS does not name it yet", RECEIPT not in ac.ALIAS_MAPS)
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
        check("(3) the rehearsed apply passes P1, P3 and the post gates", p.returncode == 0 and "APPLIED" in out
              and "FAIL" not in out, out[-600:])
        after = json.load(open(os.path.join(kb, "coci_minted_singletons.json"), encoding="utf-8"))["courses"]
        check("(3) after the rehearsal WEXP M10HY stands, stamped from CRIM M10HY",
              (after.get("WEXP M10HY") or {}).get(W.STAMP) == "CRIM M10HY" and "CRIM M10HY" not in after)
else:
    # APPLIED (S784, 2026-12-08): the old id is gone, the new one stands stamped, the chain carries it last.
    ids = dict(C, **S)
    check("(1) APPLIED: CRIM M10HY is gone and WEXP M10HY stands, stamped from it",
          "CRIM M10HY" not in ids and (ids.get("WEXP M10HY") or {}).get(W.STAMP) == "CRIM M10HY")
    check("(2) APPLIED: the receipt says so, scope A2, one singleton", "APPLIED" in receipt["_status"]
          and receipt["_scope"] == [W.SCOPE_A2] and receipt.get("_counts", {}).get("singletons") == 1, receipt.get("_counts"))
    check("(2) APPLIED: ALIAS_MAPS names it once", ac.ALIAS_MAPS.count(RECEIPT) == 1)
    i = ac.ALIAS_MAPS.index(RECEIPT)
    pending, _ = ac.pending_maps(None, baseline_through=ac.ALIAS_MAPS[i - 1])
    check("(2) APPLIED: from the era before it, CRIM M10HY resolves through the chain to WEXP M10HY",
          pending[:1] == [RECEIPT] and ac.resolve_id("CRIM M10HY", ac.load_maps(pending)) == "WEXP M10HY", pending)
    check("(3) APPLIED: the plan now carries nothing", not W.compute_plan(C, S, M, U, rec.load_id_reservations())["alias"])

for name, ok, why in results:
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "\n     " + json.dumps(why, default=str)[:600]))
print(f"{sum(ok for _, ok, _ in results)}/{len(results)} checks passed")
sys.exit(0 if all(ok for _, ok, _ in results) else 1)
