#!/usr/bin/env python3
"""Place the identities a re-mint added on SkyView's committed layout, without moving anything already there.

    python3 kb/_skyview_place_new_ids.py            # report only
    python3 kb/_skyview_place_new_ids.py --write    # rewrite prototype/ccr_universe.json and _members.json
    python3 kb/_skyview_place_new_ids.py --new-islands [--write]    # a subject with no island yet gets one in open space

A re-mint apply re-keys SkyView's points in place (#4893: 23 re-keyed, none moved), but a split's new id has no point
until the layout is rebuilt, and a full rebuild (kb/_build_ccr_universe.py) re-solves the map: on 2026-12-19 it moved
80 of 158 islands, up to 5,230 units, to place 41 missing ids. People find a discipline where they last saw it, so this
script keeps every island center, and every point the fresh build files the same way (same island, same kind, and
for a stand-alone point (`a`) the same parent `o`) stays exactly where it was. Every other fresh point takes the offset
from its island's center that the fresh build gives it: a new identity, an identity a re-mint filed under another
discipline, and a stand-alone re-pointed at a new parent. A point the fresh build no longer has is taken off. The
member lists carry no coordinates, so the fresh members file is taken whole, and the corpus counts no point carries
(member rows, described courses) come from the fresh build.

A subject that gets its first common course has no island. Without --new-islands the script stops and names it. With the flag the
island takes the size the fresh build gives it, at the open spot nearest to where that build puts it, and no other island moves.

The fresh build runs into a temporary folder (~25 s); the committed files change only with --write. Undo: git revert.
"""
from __future__ import annotations

import argparse
import json
import math
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LAYOUT = os.path.join(ROOT, "prototype", "ccr_universe.json")
# The committed map's nearest-neighbour spacing runs 6.9 (5th percentile) to 8.8 (median) units, and no two points sit
# within 0.5. A fresh offset can land on a kept point (the rings shift as membership changes), so a placed point
# closer than GAP to any other moves to the nearest free spot inside its island, searched outward in STEP rings.
GAP, STEP, REACH = 6.0, 2.0, 60.0
ISLAND_GAP = 34.0          # the space kb/_build_ccr_universe.py build_islands leaves between two islands
MEMBERS = os.path.join(ROOT, "prototype", "ccr_universe_members.json")


def fresh_build(tmp):
    out, mem = os.path.join(tmp, "u.json"), os.path.join(tmp, "m.json")
    subprocess.run([sys.executable, os.path.join(ROOT, "kb", "_build_ccr_universe.py"), "--out", out,
                    "--members-out", mem, "--desc-dir", os.path.join(tmp, "desc"),
                    "--cid-out", os.path.join(tmp, "cid.json")], check=True, cwd=ROOT, stdout=subprocess.DEVNULL)
    with open(out, encoding="utf-8") as f, open(mem, encoding="utf-8") as g:
        return json.load(f), json.load(g)


def free_spot(x, y, others, isl):
    """(x, y) itself when no point sits within GAP, else the nearest free spot inside the island, outward ring by ring;
    the original spot when none is free within REACH."""
    def clear(a, b):
        return (math.hypot(a - isl["x"], b - isl["y"]) <= isl["r"] - 1
                and all(math.hypot(a - u, b - v) >= GAP for u, v in others))
    if clear(x, y):
        return x, y
    rad = STEP
    while rad <= REACH:
        k = max(8, int(2 * math.pi * rad / STEP))
        for j in range(k):
            a, b = x + rad * math.cos(2 * math.pi * j / k), y + rad * math.sin(2 * math.pi * j / k)
            if clear(a, b):
                return round(a, 1), round(b, 1)
        rad += STEP
    return x, y


def open_water(isl, others):
    """The spot nearest to (isl.x, isl.y) where an island of this size clears every other one, searched outward ring by ring."""
    def clear(x, y):
        return all(math.hypot(x - o["x"], y - o["y"]) > isl["r"] + o["r"] + ISLAND_GAP for o in others)
    rad = 0.0
    while True:
        k = max(1, int(2 * math.pi * rad / 20))
        for j in range(k):
            x, y = isl["x"] + rad * math.cos(2 * math.pi * j / k), isl["y"] + rad * math.sin(2 * math.pi * j / k)
            if clear(x, y):
                return round(x, 1), round(y, 1)
        rad += 20.0


def place(committed, fresh, new_islands=False):
    """(the committed layout synced to the fresh build's points, a report).

    Every island keeps its committed center. A committed point stays exactly where it is when the fresh build files it
    in the same island, as the same kind (identity or stand-alone) and, for a stand-alone, around the same parent.
    Any other fresh point (a new identity, a stand-alone re-pointed at a new parent, one filed in another island) takes
    its fresh offset from its island's center. A point the fresh build no longer has is taken off."""
    old = {i["d"]: i for i in committed["islands"]}
    new = {i["d"]: i for i in fresh["islands"]}
    missing = sorted(set(new) - set(old))
    if missing and not new_islands:
        raise SystemExit("the fresh build has islands the committed map lacks (%s): --new-islands gives each one a spot and moves no other"
                         % ", ".join(missing))
    for d in sorted(missing, key=lambda d: (-new[d]["r"], d)):
        x, y = open_water(new[d], committed["islands"])
        old[d] = dict(new[d], x=x, y=y, p=[])
        committed["islands"].append(old[d])
    was = {p["i"]: (d, p) for d, isl in old.items() for p in isl["p"]}

    def same(d, p):
        w = was.get(p["i"])
        return w and w[0] == d and bool(w[1].get("a")) == bool(p.get("a")) and w[1].get("o") == p.get("o")

    kept, moved, added = 0, [], []
    for d, isl in old.items():
        src = new.get(d)
        pts = []
        for p in (src["p"] if src else []):
            if same(d, p):
                pts.append(was[p["i"]][1])
                kept += 1
                continue
            q = dict(p)
            q["x"] = round(isl["x"] + (p["x"] - src["x"]), 1)
            q["y"] = round(isl["y"] + (p["y"] - src["y"]), 1)
            q["_placed"] = True
            pts.append(q)
            (moved if p["i"] in was else added).append((p["i"], d, "stand-alone" if p.get("a") else "identity"))
        # Kept points first, then each placed point in turn, so a placed point never moves a kept one.
        taken = [(q["x"], q["y"]) for q in pts if not q.get("_placed")]
        for q in pts:
            if q.pop("_placed", None):
                q["x"], q["y"] = free_spot(q["x"], q["y"], taken, isl)
                taken.append((q["x"], q["y"]))
        isl["p"] = pts
        isl["n"] = sum(1 for p in pts if not p.get("a"))
        isl["sa"] = sum(1 for p in pts if p.get("a"))
        isl["al"] = sum(1 for p in pts if p.get("a") and p.get("o"))
        isl["xin"] = sum(1 for p in pts if p.get("h"))
    now = {p["i"] for isl in old.values() for p in isl["p"]}
    removed = sorted(i for i in was if i not in now)
    allp = [p for isl in committed["islands"] for p in isl["p"]]
    c = committed["counts"]
    c["identities"] = sum(1 for p in allp if not p.get("a"))
    c["orbiting"] = sum(1 for p in allp if p.get("a") and p.get("o"))
    c["rim"] = sum(1 for p in allp if p.get("a") and not p.get("o"))
    c["stand_alone"] = c["orbiting"] + c["rim"]
    c["orbiting_cross"] = sum(1 for p in allp if p.get("h"))
    c["points"] = len(allp)
    if missing:
        c["disciplines"] = len(committed["islands"])
    # The counts no point carries follow the fresh build, which wrote the members payload taken whole above.
    for k in ("member_rows", "member_rows_all_identities", "described_courses", "orbiting_from_no_discipline"):
        if k in (fresh.get("counts") or {}):
            c[k] = fresh["counts"][k]
    b = committed["bounds"]
    b.update(x0=min(b["x0"], min(p["x"] for p in allp)), x1=max(b["x1"], max(p["x"] for p in allp)),
             y0=min(b["y0"], min(p["y"] for p in allp)), y1=max(b["y1"], max(p["y"] for p in allp)))
    for isl in (old[d] for d in missing):
        b.update(x0=min(b["x0"], round(isl["x"] - isl["r"], 1)), x1=max(b["x1"], round(isl["x"] + isl["r"], 1)),
                 y0=min(b["y0"], round(isl["y"] - isl["r"], 1)), y1=max(b["y1"], round(isl["y"] + isl["r"], 1)))
    return committed, {"kept": kept, "moved": sorted(moved), "added": sorted(added), "removed": removed,
                       "islands": [(d, old[d]["x"], old[d]["y"]) for d in missing]}


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--write", action="store_true", help="rewrite the committed layout and members files")
    ap.add_argument("--new-islands", action="store_true", help="give a subject that has no island yet one in open space")
    args = ap.parse_args(argv)
    with open(LAYOUT, encoding="utf-8") as f:
        committed = json.load(f)
    with tempfile.TemporaryDirectory() as tmp:
        fresh, members = fresh_build(tmp)
    layout, rep = place(committed, fresh, args.new_islands)
    print("new islands %d: %s" % (len(rep["islands"]), ", ".join("%s (%s, %s)" % i for i in rep["islands"]) or "none"))
    print("kept in place: %d" % rep["kept"])
    for k in ("added", "moved"):
        print("%s %d: %s" % (k, len(rep[k]), ", ".join("%s (%s, %s)" % a for a in rep[k]) or "none"))
    print("removed %d: %s" % (len(rep["removed"]), ", ".join(rep["removed"]) or "none"))
    if args.write:
        for path, doc in ((LAYOUT, layout), (MEMBERS, members)):
            with open(path, "w", encoding="utf-8") as f:
                json.dump(doc, f, separators=(",", ":"))   # the builder's own form, so an untouched file is byte-identical
        print("wrote %s and %s" % (os.path.relpath(LAYOUT, ROOT), os.path.relpath(MEMBERS, ROOT)))


if __name__ == "__main__":
    main()
