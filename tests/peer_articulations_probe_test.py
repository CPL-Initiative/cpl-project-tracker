#!/usr/bin/env python3
"""The peer-articulations acceptance probe follows a curated rename (issue #4232).

The nightly credential catalog sync stopped for twelve nights because the probe pinned a title
that a rename of 2026-12-05 changed. The probe now reads the rename maps.
"""
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _build_peer_articulations as B  # noqa: E402

n = ok = 0


def check(name, cond, detail=""):
    global n, ok
    n += 1
    ok += bool(cond)
    print(("  ok   " if cond else "  FAIL ") + name + ("" if cond else "  " + str(detail)))


with tempfile.TemporaryDirectory() as d:
    def put(day, renames=None, merges=None):
        os.makedirs(os.path.join(d, day))
        with open(os.path.join(d, day, "alias_map.json"), "w", encoding="utf-8") as fh:
            json.dump({"renames": renames or {}, "merges": merges or {}}, fh)

    put("2026-01-01", renames={"A": "B", "B": "C"})
    put("2026-01-02", merges={"B": "D"})
    put("2026-01-03", renames={"X": "Y"})
    os.makedirs(os.path.join(d, "2026-01-04"))
    with open(os.path.join(d, "2026-01-04", "alias_map.json"), "w") as fh:
        fh.write("{not json")
    check("a title no map names is kept", B.current_title("Q", d) == "Q")
    check("one lookup per map: A becomes B in the first map, never C", B.current_title("A", d) == "D", B.current_title("A", d))
    check("a merge in a later map is followed like a rename", B.current_title("B", d) == "C" and B.current_title("A", d) == "D")
    check("a map that cannot be read is skipped", B.current_title("X", d) == "Y")

now = B.current_title(B.PROBE_TITLE)
rows, _ = B.build()
check("the probe's title, as named today, has rows in the build", any(r["unified_title"] == now for r in rows), now)

print("%d/%d checks passed" % (ok, n))
sys.exit(0 if ok == n else 1)
