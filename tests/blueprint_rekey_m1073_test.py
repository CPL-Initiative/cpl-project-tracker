#!/usr/bin/env python3
"""Blueprint Reading, WELD M1073 -> CNST M1181.

The daily export reads merge_into raw (excel_to_dashboard.py). A target that a
rekey map has retired, and that no later map has emitted again, becomes a ghost
card. This fails when any overlay merge_into still names such an id.

Run from repo root: python3 tests/blueprint_rekey_m1073_test.py
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import alias_chain as ac  # noqa: E402

FAILS = []


def check(name, cond, why=""):
    print(("PASS " if cond else "FAIL ") + name + ("" if cond or not why else "  [%s]" % why))
    if not cond:
        FAILS.append(name)


def retired_ids(maps):
    """Ids a map moved away, minus any a later map emitted as its new id.

    Within one map the permutation is simultaneous: a source is retired and an
    output is live, even when the same map also moves that output onward."""
    retired = set()
    for m in maps:
        if not isinstance(m, dict):
            continue
        outputs = []
        for k, v in m.items():
            nxt = ac.step(v)
            if nxt and nxt != k:
                retired.add(k)
                outputs.append(nxt)
        retired.difference_update(outputs)
    return retired


# The slot-reuse case the chain is built for: an id moved, then emitted again, then moved again.
one = {"A M1001": {"new_id": "B M1001"}, "B M1001": {"new_id": "B M1002"}}
two = {"C M1001": {"new_id": "A M1001"}}
three = {"A M1001": "D M1001"}
check("a source is retired and its output is not, even inside one map",
      retired_ids([one]) == {"A M1001"})
check("a later map that emits the id again makes it live",
      "A M1001" not in retired_ids([one, two]))
check("moving that id again retires it",
      retired_ids([one, two, three]) == {"A M1001", "C M1001"})

MAP = "kb/blueprint_rekey_out/2026-12-17/alias_map.json"
check("the Blueprint Reading map is registered once", ac.ALIAS_MAPS.count(MAP) == 1)
prior = ac.ALIAS_MAPS[ac.ALIAS_MAPS.index(MAP) - 1]
pending, _ = ac.pending_maps(None, baseline_through=prior)
check("from the previous era, WELD M1073 resolves to CNST M1181",
      MAP in pending and ac.resolve_id("WELD M1073", ac.load_maps(pending[:pending.index(MAP) + 1])) == "CNST M1181")
check("the new id is not itself retired", "CNST M1181" not in retired_ids(ac.load_maps(ac.ALIAS_MAPS)))
check("WELD M1073 is retired", "WELD M1073" in retired_ids(ac.load_maps(ac.ALIAS_MAPS)))

cur = json.load(open(os.path.join(ROOT, "kb/coci_curation.json"), encoding="utf-8"))["curations"]
check("WELD M10NO merges into CNST M1181",
      (cur.get("WELD M10NO") or {}).get("merge_into") == "CNST M1181")
retired = retired_ids(ac.load_maps(ac.ALIAS_MAPS))
dangling = sorted((cid, row.get("merge_into")) for cid, row in cur.items()
                  if isinstance(row, dict) and row.get("merge_into") in retired)
check("no merge_into target is an id a rekey map retired", not dangling, dangling[:5])

print("\n%s" % ("all passed" if not FAILS else "%d FAILED: %s" % (len(FAILS), ", ".join(FAILS))))
sys.exit(1 if FAILS else 0)
