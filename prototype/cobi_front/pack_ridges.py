#!/usr/bin/env python3
"""The ridgelines of COBI's front end: one real Sierra Nevada summit for each college, north to south.

Reads skylines.json (143 summits, traced by skylines.py) and college_summits.json (each college, its latitude and
longitude, and its summit), and writes cobi_front/ridges.json, the one file the page reads. A college keeps its summit
from day to day; its mountain's height is drawn on the page from that day's figures.

  python3 prototype/cobi_front/pack_ridges.py             writes cobi_front/ridges.json
  python3 prototype/cobi_front/pack_ridges.py --check     fails when that file is not what the two inputs give
  python3 prototype/cobi_front/pack_ridges.py --assign    gives out the summits again from the figures in CPL_Dashboard.html,
                                                          a change every reader sees, then packs

THE FILE, one line a college: [college, summit, feet, seen from the, skyline, arete, contour lines].
  skyline         65 heights across the mountain, two digits each, 00 to 99
  arete           the edge that parts the lit side from the shade, from the top down: across, height, across, height ...
                  (across in hundredths of the half width, 0 at the summit)
  contour lines   14 lines parted by |, 33 places each: a space is no line there, any other letter is a height,
                  (its code less 35) / 88 of the mountain
"""
import argparse
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "cobi_front", "ridges.json")
SKY = os.path.join(HERE, "skylines.json")
WHO = os.path.join(HERE, "college_summits.json")


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def pack(sky, who):
    by = {o["n"]: o for o in sky}
    rows = []
    for college, _lat, _lon, summit in who:
        o = by[summit]
        assert len(o["s"]) == 65 and all(isinstance(v, int) and 0 <= v <= 99 for v in o["s"]), summit
        assert len(o["l"]) == 14 and all(len(line) <= 33 and "|" not in line for line in o["l"]), summit
        rows.append([college, summit, o["ft"], o["side"], "".join("%02d" % v for v in o["s"]),
                     [n for u, v in o["a"] for n in (round(u * 100), v)], "|".join(o["l"])])
    lines = ",\n".join("  " + json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rows)
    return ('{\n "about": "One real Sierra Nevada summit for each college, north to south. Built by '
            'prototype/cobi_front/pack_ridges.py, which describes each part.",\n'
            ' "source": "U.S. Geological Survey: Geographic Names Information System and 3D Elevation Program, through '
            'Terrain Tiles on AWS Open Data",\n "colleges": [\n' + lines + "\n ]\n}\n")


def assign(sky, who, figures):
    """Summits for colleges in their north to south order, so the range runs as the Sierra does: of every way to do
    that, the one that gives the larger colleges the bolder and better known skylines."""
    sky = sorted(sky, key=lambda o: -o["lat"])
    who = sorted(who, key=lambda r: -r[1])
    size = [figures.get(r[0]) or [0, 0, 0] for r in who]
    top = [max(s[k] or 0 for s in size) or 1 for k in range(3)]
    w = [max((s[k] or 0) / top[k] for k in range(3)) ** .5 for s in size]
    lo, hi = min(o["score"] for o in sky), max(o["score"] for o in sky)
    bold = [(o["score"] - lo) / (hi - lo) * .8 + .55 * o["known"] + .2 * (len(o["a"]) > 5) for o in sky]
    n, m = len(who), len(sky)
    best = [[0] * (m + 1)] + [[-9] * (m + 1) for _ in who]
    for i in range(1, n + 1):
        for j in range(i, m + 1):
            best[i][j] = max(best[i][j - 1] if j > i else -9, best[i - 1][j - 1] + w[i - 1] * bold[j - 1])
    j, given = m, []
    for i in range(n, 0, -1):
        while j > i and best[i][j] == best[i][j - 1]:
            j -= 1
        given.append(sky[j - 1]["n"])
        j -= 1
    return [[*r[:3], s] for r, s in zip(who, reversed(given))]


def main():
    ap = argparse.ArgumentParser(description="Pack the ridgelines of COBI's front end.")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--assign", action="store_true")
    a = ap.parse_args()
    sky, who = load(SKY), load(WHO)
    if a.assign:
        sys.path.insert(0, os.path.join(ROOT, "kb"))
        import _build_front_week  # noqa: E402  (its reader of the page's own college figures)
        who = assign(sky, who, _build_front_week.read_page(os.path.join(ROOT, "CPL_Dashboard.html"))[2])
        with open(WHO, "w", encoding="utf-8") as f:
            f.write("[\n" + ",\n".join(" " + json.dumps(r, ensure_ascii=False) for r in who) + "\n]\n")
    text = pack(sky, who)
    if a.check:
        ok = os.path.exists(OUT) and open(OUT, encoding="utf-8").read() == text
        print("cobi_front/ridges.json is current" if ok else
              "cobi_front/ridges.json is not what its inputs give; run python3 prototype/cobi_front/pack_ridges.py")
        return 0 if ok else 1
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(text)
    print(len(who), "colleges,", len(text.encode("utf-8")), "bytes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
