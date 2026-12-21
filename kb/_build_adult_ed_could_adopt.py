#!/usr/bin/env python3
"""Could adopt, on the Adult Ed CPL Starting Points page (library/adult-ed-cpl-starting-points/), read from the
Exhibits tab's "Who could adopt it?" list so the page and the tab name the same colleges (S856, 2026-12-21).

The page's `potential` lists were written once, in November, by a script that was never committed
(add_could_adopt.py, named in the page's CPLBrain README). Exhibit Adoption's could-adopt list was rewired since
(kb/_build_exhibits_review.py: a college that teaches a course mapped to the credential's M-ID identity, never the
TOP or C-ID program overlap), and the page kept the November lists: Certified Nursing Assistant showed no college
that could adopt it, while the tab named 18.

For each credential family on the page this build:

  1. takes the exhibits the page already offers to adopt (each builder's `Exhibit=` id),
  2. finds the canonical credentials kb/exhibits_adoption.json files those exhibits under (`x`),
  3. lists every college in those credentials' `c` (teaches a course under the M-ID identity), less the colleges
     the page already shows giving credit (`credit`), as [page college, region, [exhibit titles], [course codes]].

A family with no exhibit to adopt keeps an empty list: the page has nothing to offer it. A college the page's region
list cannot place is counted and printed (nothing drops silently).

    python3 kb/_build_adult_ed_could_adopt.py           # rewrite every family's `potential` in caep_core.json
    python3 kb/_build_adult_ed_could_adopt.py --check   # exit 1 when the committed lists are not this build's
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)

from _build_adult_ed_noncredit_exam import CORE, crosswalk, name_key  # noqa: E402

ADOPTION = os.path.join(HERE, "exhibits_adoption.json")
EXHIBIT = re.compile(r"[?&]Exhibit=([^&]+)")


def exhibit_id(url: str) -> str | None:
    m = EXHIBIT.search(url or "")
    return urllib.parse.unquote(m.group(1)) if m else None


def build(core: dict, adoption: dict) -> tuple[dict, dict]:
    xw = crosswalk()
    creds, colleges = adoption["credentials"], adoption["colleges"]
    by_exhibit: dict[str, set] = {}
    for key, v in creds.items():
        for x in v.get("x") or []:
            by_exhibit.setdefault(x[0], set()).add(key)
    page = {}  # MIS code -> (page name, region)
    for region, names in core["regionColleges"].items():
        for n in names:
            e = xw.get(name_key(n))
            if e:
                page[e["mis_college_code"]] = (n, region)

    lists, report, unplaced, unmatched = {}, {}, set(), []
    for f in core["fams"]:
        gives = {c[0] for c in f.get("credit") or []}
        found: dict[str, dict] = {}
        for b in f["builders"]:
            # The builder's own id first: a URL cuts an id holding "&" ("MAPICI-H&RB-1-001" read as MAPICI-H, S857).
            ex = (b[4] if len(b) > 4 and b[4] else None) or exhibit_id(b[2])
            keys = by_exhibit.get(ex)
            if not keys:
                unmatched.append((f["id"], ex))
                continue
            for key in sorted(keys):
                for ci, courses in sorted((creds[key].get("c") or {}).items(), key=lambda kv: int(kv[0])):
                    full = colleges[int(ci)]
                    e = xw.get(name_key(full))
                    spot = page.get(e["mis_college_code"]) if e else None
                    if not spot:
                        unplaced.add(full)
                        continue
                    if spot[0] in gives:
                        continue
                    row = found.setdefault(spot[0], {"region": spot[1], "titles": [], "codes": []})
                    if b[3] not in row["titles"]:
                        row["titles"].append(b[3])
                    for c in courses:
                        if c[0] not in row["codes"]:
                            row["codes"].append(c[0])
        lists[f["id"]] = [[n, r["region"], r["titles"], r["codes"]] for n, r in sorted(found.items())]
        report[f["id"]] = (len(f.get("potential") or []), len(lists[f["id"]]))
    return lists, {"families": report, "unplaced": sorted(unplaced), "unmatched": unmatched}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    core = json.load(open(CORE, encoding="utf-8"))
    adoption = json.load(open(ADOPTION, encoding="utf-8"))
    lists, rep = build(core, adoption)
    was = now = 0
    for fid, (before, after) in rep["families"].items():
        was += before
        now += after
        if before != after:
            print("%-44s could adopt %3d -> %3d" % (fid, before, after))
    print("could-adopt pairings: %d -> %d (Exhibits tab list written %s)" % (was, now, adoption.get("written_at")))
    for name in rep["unplaced"]:
        print("skipped (the page's region list has no such college): " + name)
    for fid, ex in rep["unmatched"]:
        print("skipped (no canonical credential files exhibit %s): %s" % (ex, fid))
    stale = any(f.get("potential") != lists[f["id"]] for f in core["fams"])
    if a.check:
        if stale:
            print("STALE: rerun python3 kb/_build_adult_ed_could_adopt.py")
            return 1
        return 0
    for f in core["fams"]:
        f["potential"] = lists[f["id"]]
    with open(CORE, "w", encoding="utf-8") as fh:
        json.dump(core, fh, separators=(",", ":"))  # caep_core.json is compact JSON; keep it so
    return 0


if __name__ == "__main__":
    sys.exit(main())
