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

**Get credit at, first (S881, 2026-12-30).** The page's `credit` lists were written once in November too, so the page
showed 255 pairings of a credential with a college that gives credit where the Credential Catalog had 334 for the same
credentials, and CompTIA Security+ read 1 college against 25. `credit_lists()` lists the colleges in those credentials'
`a` (gives credit in MAP today). A college MAP no longer lists leaves, and is printed: nine did on the first run, seven of
them colleges that wrote the exhibit and list no credit for it, so the page sent students to a college with nothing to
give. A credential whose exhibits no canonical credential files keeps its list. A run that would take away more than one
pairing in ten writes nothing and exits 3, since a short MAP export is likelier than that many colleges stopping at once.

What the page counts from those lists follows them (`settle()`): a credential's `status` (no college gives credit:
`build`; one: `thin`; more: `adopt`), which files it under a tab and a card, and the two totals of noncredit programs
whose own college gives credit or could adopt it. Security+ stood under "only one college gives credit" with 25.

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


def filed_under(creds: dict) -> dict[str, set]:
    """Exhibit id -> the canonical credentials that file it."""
    by_exhibit: dict[str, set] = {}
    for key, v in creds.items():
        for x in v.get("x") or []:
            by_exhibit.setdefault(x[0], set()).add(key)
    return by_exhibit


def page_colleges(core: dict, xw: dict) -> dict[str, tuple]:
    """MIS code -> (the page's name for the college, its region)."""
    page = {}
    for region, names in core["regionColleges"].items():
        for n in names:
            e = xw.get(name_key(n))
            if e:
                page[e["mis_college_code"]] = (n, region)
    return page


def builder_exhibit(b: list) -> str | None:
    # The builder's own id first: a URL cuts an id holding "&" ("MAPICI-H&RB-1-001" read as MAPICI-H, S857).
    return (b[4] if len(b) > 4 and b[4] else None) or exhibit_id(b[2])


def credit_lists(core: dict, adoption: dict) -> tuple[dict, dict]:
    """Every family's *Get credit at* rows, [page college, region, the builder whose exhibit its name opens]."""
    xw = crosswalk()
    creds, colleges = adoption["credentials"], adoption["colleges"]
    by_exhibit, page = filed_under(creds), page_colleges(core, xw)
    lists, left, unplaced = {}, [], set()
    for f in core["fams"]:
        rows = [list(r) for r in f.get("credit") or []]
        own = {b[0]: i for i, b in enumerate(f["builders"])}
        others = [r[2] for r in rows if r[0] not in own]
        usual = max(sorted(set(others)), key=others.count) if others else None
        held, today = {r[0] for r in rows}, set()
        for i, b in enumerate(f["builders"]):
            for key in sorted(by_exhibit.get(builder_exhibit(b)) or ()):
                for ci in sorted((creds[key].get("a") or {}), key=int):
                    e = xw.get(name_key(colleges[int(ci)]))
                    spot = page.get(e["mis_college_code"]) if e else None
                    if not spot:
                        unplaced.add(colleges[int(ci)])
                        continue
                    today.add(spot[0])
                    if spot[0] not in held:
                        held.add(spot[0])
                        rows.append([spot[0], spot[1], own.get(spot[0], i if usual is None else usual)])
        if today:
            left += [(f["id"], r[0]) for r in rows if r[0] not in today]
            rows = [r for r in rows if r[0] in today]
        lists[f["id"]] = sorted(rows, key=lambda r: r[0])
    return lists, {"left": left, "unplaced": sorted(unplaced)}


def build(core: dict, adoption: dict) -> tuple[dict, dict]:
    xw = crosswalk()
    creds, colleges = adoption["credentials"], adoption["colleges"]
    by_exhibit, page = filed_under(creds), page_colleges(core, xw)

    lists, report, unplaced, unmatched = {}, {}, set(), []
    for f in core["fams"]:
        gives = {c[0] for c in f.get("credit") or []}
        found: dict[str, dict] = {}
        for b in f["builders"]:
            ex = builder_exhibit(b)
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


def settle(core: dict) -> None:
    """Set what the page counts from its lists: each credential's status, and the noncredit programs' two totals."""
    own = {"credit": set(), "potential": set()}
    for f in core["fams"]:
        gives, could = ({r[0] for r in f.get(k) or []} for k in ("credit", "potential"))
        f["status"] = "adopt" if len(gives) > 1 else "thin" if gives else "build"
        for p in f.get("progs") or []:
            if p[-1] == "nc" and p[0] in gives | could:
                own["credit" if p[0] in gives else "potential"].add((p[0], p[1]))
    if "totals" in core:
        core["totals"].update(nc_own_credit=len(own["credit"]), nc_own_could=len(own["potential"]))


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    with open(CORE, encoding="utf-8") as fh:
        text = fh.read()
    core = json.loads(text)
    adoption = json.load(open(ADOPTION, encoding="utf-8"))
    credit, said = credit_lists(core, adoption)
    pairs = sum(len(f.get("credit") or []) for f in core["fams"])
    for f in core["fams"]:
        if len(f.get("credit") or []) != len(credit[f["id"]]):
            print("%-44s gives credit %3d -> %3d" % (f["id"], len(f.get("credit") or []), len(credit[f["id"]])))
        if credit[f["id"]] or "credit" in f:
            f["credit"] = credit[f["id"]]
    print("gives-credit pairings: %d -> %d" % (pairs, sum(len(v) for v in credit.values())))
    for fid, college in said["left"]:
        print("left (MAP does not list the college's credit for it today): %s, %s" % (fid, college))
    for name in said["unplaced"]:
        print("gives credit, and the page's region list has no such college: " + name)
    if len(said["left"]) * 10 > pairs:
        print("REFUSED: %d of %d gives-credit pairings would leave in one run; the page keeps its lists" % (len(said["left"]), pairs))
        return 3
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
    for f in core["fams"]:
        f["potential"] = lists[f["id"]]
    settle(core)
    new = json.dumps(core, separators=(",", ":"))  # caep_core.json is compact JSON; keep it so
    if a.check:
        if json.loads(text) != core:
            print("STALE: rerun python3 kb/_build_adult_ed_could_adopt.py")
            return 1
        return 0
    if new != text:
        with open(CORE, "w", encoding="utf-8") as fh:
            fh.write(new)
    return 0


if __name__ == "__main__":
    sys.exit(main())
