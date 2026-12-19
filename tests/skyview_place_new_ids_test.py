#!/usr/bin/env python3
"""Guard kb/_skyview_place_new_ids.py (S840): a re-mint's new ids join SkyView without moving the map.

    python3 tests/skyview_place_new_ids_test.py

The failure modes: an island or a kept point moves (people lose their place on the map); a placed point lands on a
kept one (the fresh offset reuses a slot the shifted rings vacated); a stand-alone keeps orbiting a parent that is gone;
the island and corpus counts drift from the points.
"""
from __future__ import annotations

import importlib.util
import math
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("place_ids", os.path.join(ROOT, "kb", "_skyview_place_new_ids.py"))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)

fails: list[str] = []


def check(ok, msg):
    print(("  ok    " if ok else "  FAIL  ") + msg)
    if not ok:
        fails.append(msg)


def island(d, x, y, pts):
    return {"d": d, "x": x, "y": y, "r": 100.0, "n": 0, "sa": 0, "al": 0, "xin": 0, "p": pts}


def layout(islands):
    return {"islands": islands, "counts": {}, "bounds": {"x0": 0, "x1": 0, "y0": 0, "y1": 0}}


committed = layout([
    island("Music", 0.0, 0.0, [{"i": "MUSI M1001", "x": 0.0, "y": 0.0},
                               {"i": "MUSI M1268", "x": 20.0, "y": 0.0},
                               {"i": "MUSI M11PV", "x": 28.0, "y": 0.0, "a": 1, "o": "MUSI M1268"}]),
    island("Art", 500.0, 0.0, [{"i": "ARTS M1001", "x": 500.0, "y": 0.0}]),
])
# The fresh build solved the map elsewhere (every island shifted by 1000) and re-pointed the orphan.
fresh = layout([
    island("Music", 1000.0, 0.0, [{"i": "MUSI M1001", "x": 1000.0, "y": 0.0},
                                  {"i": "MUSI M1002", "x": 1020.0, "y": 0.0},       # lands on the old M1268 slot
                                  {"i": "MUSI M11PV", "x": 1000.0, "y": 8.0, "a": 1, "o": "MUSI M1001"}]),
    island("Art", 1500.0, 0.0, [{"i": "ARTS M1001", "x": 1500.0, "y": 0.0},
                                {"i": "ARTS M1668", "x": 1500.0, "y": 0.0}]),        # exactly on a kept point
])
out, rep = m.place(committed, fresh)
I = {i["d"]: i for i in out["islands"]}
P = {p["i"]: p for i in out["islands"] for p in i["p"]}

check(I["Music"]["x"] == 0.0 and I["Art"]["x"] == 500.0, "islands keep their committed centers")
check((P["MUSI M1001"]["x"], P["MUSI M1001"]["y"]) == (0.0, 0.0) and P["ARTS M1001"]["x"] == 500.0,
      "a point the fresh build files the same way stays exactly where it was")
check("MUSI M1268" not in P and rep["removed"] == ["MUSI M1268"], "an identity the fresh build lacks is taken off")
check(P["MUSI M11PV"]["o"] == "MUSI M1001", "a stand-alone whose parent is gone takes its new parent")
check(sorted(a[0] for a in rep["added"]) == ["ARTS M1668", "MUSI M1002"], "the new identities are added")
for i in out["islands"]:
    pts = i["p"]
    near = min((math.hypot(a["x"] - b["x"], a["y"] - b["y"]) for k, a in enumerate(pts) for b in pts[k + 1:]),
               default=m.GAP)
    check(near >= m.GAP - 0.1, "%s: no two points closer than the gap (nearest %.1f)" % (i["d"], near))
    check(all(math.hypot(p["x"] - i["x"], p["y"] - i["y"]) <= i["r"] for p in pts), "%s: every point inside the island" % i["d"])
c = out["counts"]
check(c["identities"] == 4 and c["stand_alone"] == 1 and c["orbiting"] == 1 and c["points"] == 5,
      "the corpus counts agree with the points, got %r" % c)
f2 = layout([dict(i, p=list(i["p"])) for i in fresh["islands"]])
f2["counts"] = {"member_rows": 7, "described_courses": 5}
c2, _ = m.place(layout([dict(i, p=list(i["p"])) for i in committed["islands"]]), f2)
check(c2["counts"].get("member_rows") == 7 and c2["counts"].get("described_courses") == 5,
      "the counts no point carries follow the fresh build (COBIx on #5103)")
check(I["Music"]["n"] == 2 and I["Music"]["sa"] == 1 and I["Music"]["al"] == 1, "the island counts agree with its points")

if fails:
    print("\n%d check(s) FAILED: %s" % (len(fails), fails[0]))
    sys.exit(1)
print("\nall checks passed")
