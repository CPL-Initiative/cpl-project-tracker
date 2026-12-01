#!/usr/bin/env python3
"""The title-and-award lookup, college by college: on or off by the college's own self-test (S757 night).

Sam's work order of 2026-11-28, item 2: "Title-and-award lookup, extended past the 0.8 floor: test each college on
its own self-test and turn it on or leave it off by that test (989 no-closed-list programs were unsearched on the
Nov 28 census)."

This script reads the committed captures only (kb/program_requirements_college/<college>/sources.json and
capture.json); it contacts no site. For each college it gives:

  ncl                 the programs with no closed list in the Program Course File
  filed               what the filed capture says of each: found, not_matched, not_searched, or no answer at all
                      (a capture taken before the lookup, or on the PDF route), and filed_found (already a source)
  unsearched          not_searched plus no answer: the programs a fresh free capture would look up
  as_filed            the self-test the filed capture's own run reported (the matching of that day)
  nov28               the self-test on the committed lookup census of that day (kb/status/harvest_ncl_lookup_census.json
                      as it stood when this ran; its statewide ncl_not_searched names which census it was)
  today               the self-test under the matching on this branch (ncl_self_test through the census's
                      college_census), with right and wrong counts
  today_unselected    the same self-test with no selection by label (see THE ORACLE)
  conversion          the real-use test: every third closed-list program turned into a program with no list, its
                      page left unclaimed, and looked up beside the rest (found_right, found_wrong)
  verdict             on or off, and why

THE VERDICT. A college is on when its own self-test clears: at least NCL_MIN_TESTED tested, NCL_FLOOR of them back
on their own page, none on another program's page (false), none found off its own page (false_off_own), and no
wrong in the conversion test. The floor is not lowered here. Since S752 a capture looks every site-route college up
whatever its self-test says, and an answer at a college under the floor carries below_floor and the college's
score on its bar; what "off" still holds hard is the page yield (ncl_yield takes a page and its record from another
program), and "off" names the colleges whose found pages a paid read should wait on. A PDF-route college is not
looked up at all in this slice.

THE ORACLE. The answer the matcher is scored against is the page the closed-list search filed for the program
(methods sitemap_page and link_search). That search picks a page by the state's listed course codes printed on it,
so the page is chosen without the title-and-award rule under test. One part is not independent: `today` tests only
the programs whose filed page the closed-list search's own label says names them (ncl_named, title share at least
half), a looser title measure, so its recall is a recall among pages that print something like the title.
`today_unselected` drops that selection; there a wrong can also be a program the closed-list search filed from
another program's page (an oracle error), so it reads as the pessimistic bound. Both are given.

HELD. A college a plain session holds, or one off for the night, is listed with held true and is in no turn_on list.

  python3 kb/_ncl_lookup_per_college.py            # the table
  python3 kb/_ncl_lookup_per_college.py --write    # also kb/reference/ncl_lookup_per_college_s757.json

Guard: tests/harvest_ncl_lookup_census_test.py (section 7).
"""
from __future__ import annotations

import argparse
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import _harvest_ncl_lookup_census as N  # noqa: E402
import _program_confidence_bar as B  # noqa: E402
import _program_requirements_college as C  # noqa: E402

OUT = os.path.join(HERE, "reference", "ncl_lookup_per_college_s757.json")
NOV28 = os.path.join(HERE, "status", "harvest_ncl_lookup_census.json")
# The colleges nobody in the S757 night run touches (the conductor's brief, 2026-11-30): seven a plain session
# holds, seven off for the night. The table lists them; nothing turns them on until the holder releases them.
HELD = {"el_camino": "plain session", "diablo_valley": "plain session", "los_medanos": "plain session",
        "citrus": "plain session", "mission": "plain session", "taft": "plain session", "hartnell": "plain session",
        "skyline": "off tonight", "college_of_san_mateo": "off tonight", "san_joaquin_delta": "off tonight",
        "gavilan": "off tonight", "glendale_community": "off tonight", "college_of_alameda": "off tonight",
        "saddleback": "off tonight"}
KEEP = ("tested", "hits", "recall", "false", "false_off_own", "false_no_claims", "shared", "searches")


def verdict(row: dict) -> tuple[str, str]:
    """(on or off, why) for one college's row, by its own self-test (today) and its conversion test."""
    if row.get("route") != "site":
        return "off", "PDF route: not looked up in this slice"
    t = row.get("today") or {}
    n, hits = int(t.get("tested") or 0), int(t.get("hits") or 0)
    wrong = int(t.get("false") or 0) + int(t.get("false_off_own") or 0)
    conv = int((row.get("conversion") or {}).get("found_wrong") or 0)
    if wrong or conv:
        return "off", "%d wrong in the self-test, %d in the conversion test" % (wrong, conv)
    if n < C.NCL_MIN_TESTED:
        return "off", "%d tested, under the %d the self-test needs" % (n, C.NCL_MIN_TESTED)
    if hits / n < C.NCL_FLOOR:
        return "off", "%d of %d on their own page, under %.0f%%" % (hits, n, C.NCL_FLOOR * 100)
    return "on", "%d of %d on their own page, none wrong" % (hits, n)


def filed_answers(sources: list[dict]) -> dict:
    out = {"found": 0, "not_matched": 0, "not_searched": 0, "no_answer": 0, "filed_found": 0}
    for s in sources:
        if s.get("method") == C.NCL_FOUND_METHOD:
            out["filed_found"] += 1
        elif s.get("method") == "no_closed_list":
            res = (s.get("catalog_lookup") or {}).get("result")
            out[res if res in out else "no_answer"] += 1
    return out


def unselected(sources: list[dict], capture: dict, folder: str | None = None) -> dict:
    """The self-test with no selection by label (named=None): every closed-list program whose filed page is read."""
    programs = [{"control_number": s["control_number"], "title": s.get("title") or "", "award": s.get("award"),
                 "closed_list": [] if s.get("method") == "no_closed_list" else [{}]} for s in sources]
    own = {s["control_number"]: C.page_stem(s["source"]["url"]) for s in sources
           if (s.get("source") or {}).get("url") and s.get("method") in N.FOUND_METHODS}
    pages = C.ncl_pages(N.pages_of(sources, capture), capture.get("college"), capture.get("catalog_year"))
    return C.ncl_self_test(programs, pages, own, None, C.ncl_held_out(folder))


def table(base: str = C.COLLEGE_DIR, nov28_path: str = NOV28, census: dict | None = None) -> dict:
    """The table. census: N.census() already run on base (a test passes its own, so the lookup runs once)."""
    try:
        with open(nov28_path) as fh:
            before = json.load(fh)
    except (OSError, ValueError):
        before = {}
    rows = {}
    for slug in sorted(os.listdir(base)):
        d = os.path.join(base, slug)
        try:
            with open(os.path.join(d, "sources.json")) as fh:
                sources = json.load(fh)
            with open(os.path.join(d, "capture.json")) as fh:
                capture = json.load(fh)
        except (OSError, ValueError):
            continue
        c = ((census or {}).get("colleges") or {}).get(slug) or N.college_census(sources, capture, d)
        filed = filed_answers(sources)
        row = {"college": capture.get("college"), "platform": c.get("platform"),
               "route": "site" if c.get("route") == "site" else "pdf", "ncl": c.get("ncl"), "filed": filed,
               "unsearched": filed["not_searched"] + filed["no_answer"]}
        st = (capture.get("catalog_lookup") or {}).get("self_test") or {}
        row["as_filed"] = {k: st.get(k) for k in KEEP if k in st} or None
        b = (before.get("colleges") or {}).get(slug) or {}
        row["nov28"] = {k: b.get(k) for k in KEEP if k in b} or None
        if row["route"] == "site":
            row["today"] = dict({k: c.get(k) for k in KEEP + ("held_out",) if k in KEEP or c.get(k)},
                                score=B.self_test_factor(c))
            u = unselected(sources, capture, d)
            row["today_unselected"] = {k: u.get(k) for k in KEEP}
            row["conversion"] = {k: c["conversion"][k] for k in ("converted", "found_right", "found_wrong")}
            row["right"] = c["hits"]
            row["wrong"] = c["false"] + c["false_off_own"] + c["conversion"]["found_wrong"]
        row["verdict"], row["why"] = verdict(row)
        if slug in HELD:
            row["held"] = HELD[slug]
        rows[slug] = row
    site = [r for r in rows.values() if r["route"] == "site"]
    on = {k: r for k, r in rows.items() if r["verdict"] == "on"}
    free = {k: r for k, r in on.items() if not r.get("held")}
    was_off = lambda r: not (r.get("nov28") or {}).get("searches")  # noqa: E731
    total = lambda rs, f: sum(f(r) for r in rs)  # noqa: E731
    return {
        "written_for": "Sam's work order of 2026-11-28, item 2 (S757 night); committed captures only, no site contacted",
        "floor": C.NCL_FLOOR, "min_tested": C.NCL_MIN_TESTED,
        "nov28_census": {"file": os.path.relpath(nov28_path, os.path.dirname(HERE)),
                         "ncl_not_searched": (before.get("statewide") or {}).get("ncl_not_searched"),
                         "colleges_searched": (before.get("statewide") or {}).get("colleges_searched")},
        "statewide": {
            "colleges": len(rows), "site_route": len(site), "pdf_route": len(rows) - len(site),
            "on": len(on), "off_site_route": len(site) - len(on),
            "on_and_free_tonight": len(free), "on_but_held": sorted(k for k in on if k not in free),
            "off": sorted(k for k, r in rows.items() if r["route"] == "site" and r["verdict"] == "off"),
            "ncl": total(rows.values(), lambda r: r["ncl"]),
            "ncl_at_on": total(on.values(), lambda r: r["ncl"]),
            "ncl_at_off_site_route": total([r for r in site if r["verdict"] == "off"], lambda r: r["ncl"]),
            "ncl_at_pdf_route": total([r for r in rows.values() if r["route"] == "pdf"], lambda r: r["ncl"]),
            # Of the Nov 28 census's unsearched programs (ncl at a college it did not search): those at a college
            # that is on today, and of those the ones at a college free tonight.
            "nov28_unsearched_opened": total([r for r in on.values() if was_off(r)], lambda r: r["ncl"]),
            "nov28_unsearched_opened_free_tonight": total([r for r in free.values() if was_off(r)], lambda r: r["ncl"]),
            "newly_on_since_nov28": sorted(k for k, r in on.items() if was_off(r)),
            # By the filed captures: the programs with no answer or not_searched that a fresh free capture looks up.
            "unsearched_filed": total(rows.values(), lambda r: r["unsearched"]),
            "unsearched_filed_at_on": total(on.values(), lambda r: r["unsearched"]),
            "unsearched_filed_at_on_free_tonight": total(free.values(), lambda r: r["unsearched"]),
            "right": total(on.values(), lambda r: r["right"]), "wrong": total(on.values(), lambda r: r["wrong"]),
            "tested": total(on.values(), lambda r: r["today"]["tested"]),
            "conversion_right": total(on.values(), lambda r: r["conversion"]["found_right"]),
            "conversion_wrong": total(on.values(), lambda r: r["conversion"]["found_wrong"]),
            "unselected_wrong_at_on": total(on.values(), lambda r: r["today_unselected"]["false"]
                                            + r["today_unselected"]["false_off_own"]),
            "wrong_anywhere": total(site, lambda r: r["wrong"])},
        "colleges": rows}


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--write", action="store_true", help="write %s" % os.path.relpath(OUT, os.path.dirname(HERE)))
    a = ap.parse_args(argv)
    r = table()
    print(json.dumps(r["statewide"]))
    for slug, c in sorted(r["colleges"].items(), key=lambda kv: (kv[1]["verdict"], -kv[1]["unsearched"])):
        t, b = c.get("today") or {}, c.get("nov28") or {}
        print("%-30s %-3s ncl %3d unsearched %3d  nov28 %5s  today %5s (%s of %s) wrong %s  %s%s" % (
            slug, c["verdict"], c["ncl"], c["unsearched"], b.get("recall"), t.get("recall"), t.get("hits"),
            t.get("tested"), c.get("wrong"), c["why"], "  HELD: " + c["held"] if c.get("held") else ""))
    if a.write:
        with open(OUT, "w") as fh:
            json.dump(r, fh, indent=1, sort_keys=True)
            fh.write("\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
