#!/usr/bin/env python3
"""The MUSC unfold, applied (S793, kb/_subject_unfold.py --apply, kb/_subject_unfold_apply.py).

Guards the failure modes of the apply:
  - pointer reconciliation: a listed pointer drops, a pointer on a whole-moved fold re-keys with it, a pointer into a
    fold that keeps its id stays, and a pointer that fits none is reported (the apply refuses on it);
  - the fresh read: a live row the overlay lacks, or a person's row, fails P3;
  - the committed state: the receipt is APPLIED and registered last in ALIAS_MAPS; no whole-moved id is left in the
    catalog, the memberships or the overlay; every pulled course sits under MUSC and carries `awaiting_remint`; a held
    or exempt course never moved; the split parents keep their id; the pointer-delete trio agrees with itself.

Run from repo root: python3 tests/subject_unfold_apply_s793_test.py
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import _subject_unfold as U  # noqa: E402
import _subject_unfold_apply as A  # noqa: E402
import alias_chain as ac  # noqa: E402
import supabase_migrate as M  # noqa: E402

failures, n = [], [0]


def check(cond, msg):
    n[0] += 1
    print(("  ok   " if cond else "  FAIL ") + msg)
    if not cond:
        failures.append(msg)


def load(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return json.load(f)


# ── pointer reconciliation and the fresh read, on a fixture ─────────────────────────────────────────────────────
UNFOLD = {"ops": [{"op": "whole fold move", "id": "MUSI M1", "new_id": "MUSC M1"},
                  {"op": "whole fold move", "id": "MUSI M2", "new_id": "MUSC M2"},
                  {"op": "whole move", "id": "MUSI M3", "new_id": "MUSC M3"}],
          "folds": [{"root": "MUSI M1"}, {"root": "MUSI M9"}],
          "merge_pointers_to_drop": [{"course_id": "MUSI M3", "field": "merge_into", "value": "MUSI M9"}]}
WHOLE = {"MUSI M1": "MUSC M1", "MUSI M2": "MUSC M2", "MUSI M3": "MUSC M3"}
LIVE = [{"course_id": "MUSI M2", "field": "merge_into", "value": "MUSI M1", "reviewer_email": "automerge-v1@bot"},
        {"course_id": "MUSI M3", "field": "merge_into", "value": "MUSI M9", "reviewer_email": "automerge-v1@bot"},
        {"course_id": "MUSI M7", "field": "merge_into", "value": "MUSI M9", "reviewer_email": "automerge-v1@bot"}]
rows, unplaced = A.reconcile_pointers(LIVE, UNFOLD, WHOLE)
fate = {r["course_id"]: r["fate"] for r in rows}
check(fate["MUSI M3"].startswith("dropped"), "a listed pointer drops")
check(fate["MUSI M2"] == "re-keyed with its fold: MUSC M2 -> MUSC M1", "a pointer on a whole-moved fold re-keys with it")
check(fate["MUSI M7"].startswith("stays"), "a pointer into a fold that keeps its id stays")
_, odd = A.reconcile_pointers([{"course_id": "X M1", "field": "merge_into", "value": "X M2"}], UNFOLD, WHOLE)
check(odd == [("X M1", "merge_into", "X M2")], "a pointer that fits no fate is reported")
CUR = {"MUSI M2": {"merge_into": "MUSI M1", "reviewed_by": "automerge-v1@bot"},
       "MUSI M3": {"merge_into": "MUSI M9", "reviewed_by": "automerge-v1@bot"},
       "MUSI M7": {"merge_into": "MUSI M9", "reviewed_by": "automerge-v1@bot"}}
check(A.p3_fresh_read(LIVE, CUR, UNFOLD, U.BOT_RE)["pass"], "P3 passes when live equals the overlay")
check(not A.p3_fresh_read(LIVE[:2], CUR, UNFOLD, U.BOT_RE)["pass"], "P3 fails on an overlay row live lacks")
person = LIVE[:2] + [dict(LIVE[2], reviewer_email="someone@college.edu")]
check(not A.p3_fresh_read(person, CUR, UNFOLD, U.BOT_RE)["pass"], "P3 fails on a person's row")

# ── the committed, applied MUSC state ───────────────────────────────────────────────────────────────────────────
OUT = "kb/subject_unfold_out/2026-12-11/musc"
rc = load(OUT + "/alias_map.json")
plan = load(OUT + "/plan.json")
check(bool(rc.get("_applied_at")) and all(rc["_gates"].values()), "the receipt is APPLIED with every gate passed")
check(OUT + "/alias_map.json" in ac.ALIAS_MAPS, "the receipt is registered in ALIAS_MAPS")
check(sorted(p["fate"].split(":")[0] for p in rc["_pointers"]).count("dropped (the guarded delete)") == 3
      and sum(1 for p in rc["_pointers"] if p["fate"].startswith("stays")) == 4
      and sum(1 for p in rc["_pointers"] if p["fate"].startswith("re-keyed")) == 3,
      "the live pointers reconcile: 3 dropped, 3 re-keyed with M1576's fold, 4 stay")

courses = load("kb/coci_minted_courses.json")["courses"]
single = load("kb/coci_minted_singletons.json")["courses"]
mem = load("kb/coci_minted_memberships.json")["memberships"]
cur = load("kb/coci_curation.json")["curations"]
whole = {k: v["new_id"] for k, v in rc["aliases"].items() if v.get("retired")}
left = set(whole) & (set(courses) | set(single) | set(mem) | set(cur))
check(len(whole) == 9 and not left, "no whole-moved id is left in the catalog, the memberships or the overlay")
check(not any(isinstance(v, dict) and v.get("merge_into") in whole for v in cur.values()),
      "no overlay pointer names a whole-moved id")
where = {m["control_number"]: k for k, v in mem.items() for m in v}
where.update({r.get("control_number"): k for k, r in single.items() if r.get("control_number") not in where})
pulled = [c for c in plan["courses"] if c["fate"] == "unfold"]
check(len(pulled) == 24 and all((where.get(c["control"]) or "").startswith("MUSC ") for c in pulled),
      "all 24 pulled courses sit under MUSC")
marked = [where.get(c["control"]) for c in pulled]
check(all(((courses.get(i) or single.get(i) or {}).get("awaiting_remint") or {}).get("rule") == U.RULE_ID
          for i in marked), "every pulled course's record carries awaiting_remint")
fixed = [c for c in plan["courses"] if c["fate"] in ("held", "exempt")]
check(len(fixed) == 44 and all(ac.resolve_id(c["own_id"], ac.load_maps([OUT + "/alias_map.json"])) == c["own_id"]
                               and where.get(c["control"]) == c["own_id"] for c in fixed
                               if c["own_id"] in mem or c["own_id"] in single),
      "the 13 held and 31 exempt courses never moved")
splits = [o for o in plan["unfold"]["ops"] if o["op"] == "split"]
check(len(splits) == 13 and all(o["id"] in courses and o["new_id"] in courses
                                and courses[o["new_id"]]["discipline"] == "Commercial Music" for o in splits),
      "each split keeps its parent id and adds a Commercial Music part")

# ── the pointer-delete trio ─────────────────────────────────────────────────────────────────────────────────────
base = "kb/migrations/2026-12-11_s793_subjects_musc_unfold_pointers"
with open(os.path.join(ROOT, base + ".sql"), encoding="utf-8") as f:
    fwd = f.read()
with open(os.path.join(ROOT, base + "_rollback.sql"), encoding="utf-8") as f:
    rb = f.read()
mr = load(base + "_receipt.json")
drops = {(d["course_id"], d["value"]) for d in plan["unfold"]["merge_pointers_to_drop"]}
check(fwd.startswith("-- declared-rows: public.kb_curation 3\n") and M.count_lint(fwd) == [],
      "the delete declares its 3 rows")
check({tuple(k.split("|")[0:1]) + (v["value"],) for k, v in mr["before"].items()} == drops,
      "the receipt's before-values are exactly the dry run's three pointers")
check(all(re.search(r"\('%s', 'merge_into', '%s'" % (a, b), rb) for a, b in drops)
      and "on conflict (course_id, field) do nothing" in rb, "the rollback restores each of the three, insert only")

print("\n%d checks, %d failed" % (n[0], len(failures)))
sys.exit(1 if failures else 0)
