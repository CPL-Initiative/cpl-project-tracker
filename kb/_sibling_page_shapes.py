#!/usr/bin/env python3
"""Sort the Active programs the program-requirements capture files page_claimed by the shape of the page they lost
(hunt-programs-job4-item4-shared-pages; Sam's Dec 13 re-plan under #4453). Read-only: committed files alone, no page
loaded, no table read.

The census (kb/status/harvest_gap_census.json, programs_by_college) names each program counted page_not_found |
page_claimed. For each, the college's capture.json lists the pages it lost (page_claimed[].pages) and sources.json
names the program that read each page, with that program's label (award, title, section, section_line). The committed
capture keeps no page text (kb/_college_page_read.py, near CAPTURE_LINES), so each shape below is judged from the
page's address, its title and the holder's label, and a program the files cannot place is shape d:

  a  the page heads one section per sister: the holder read the page by a section heading naming its own title and
     award, the page is a hub (its address and title name no one award), and the claimed program's title or award
     differs from the holder's, so the page plausibly heads the claimed program's section too (unconfirmed without
     text: no heading of the claimed program's can be seen in the committed files);
  b  the page prints one list all sisters share: the holder's section heading names two awards ("AA or AS",
     "Degree and Certificate") and the claimed program's title is the holder's, or the holder and the claimed program
     carry the same title and the page's own label names no award;
  c  the page is the taker's alone: its address or title names the holder's award and its title names the holder's
     title, not the claimed program's (a one-program page; whether the claimed program has a page of its own elsewhere
     the files cannot say), or the page went to a no-closed-list program by title (yielded_to);
  d  none of the above can be told from the committed files (no holder names the page, or the signals disagree).

Usage: python3 kb/_sibling_page_shapes.py [--json OUT]
"""
from __future__ import annotations

import argparse
import collections
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import _program_requirements_college as C  # noqa: E402
import _program_requirements_pilot as P  # noqa: E402

CENSUS = os.path.join(HERE, "status", "harvest_gap_census.json")
KEY = "page_not_found|page_claimed"
TWO_AWARDS = re.compile(r"\b(?:aa or as|as or aa|a\.?a\.? or a\.?s\.?|a\.?s\.? or a\.?a\.?)\b|"
                        r"degree (?:and|&|or) certificate|certificate (?:and|&|or) degree", re.I)


def claimed_programs(census: dict) -> list[tuple[str, str]]:
    """[(college, control number)] the census counts page_claimed."""
    return sorted((col, cn) for col, m in (census.get("programs_by_college") or {}).items()
                  for cn, v in m.items() if v == KEY)


def _load(path: str):
    try:
        with open(path) as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def _title_named(text: str | None, title: str | None) -> bool:
    toks = C.section_tokens(title or "")
    return bool(toks) and C.names_title((text or "").lower(), toks)


def _page_label_award(url: str, page_title: str | None) -> bool:
    """The page's own label (address or title) names an award: a one-program page's mark."""
    if C.slug_award(url):
        return True
    return bool(C.award_kinds_in(page_title or ""))


def shape_of(prog: dict, lost: list[str], holders: dict[str, list[dict]], yielded_to: str | None) -> tuple[str, str]:
    """(shape, why) for one page_claimed program; holders maps a page address to the sources filed from it."""
    if yielded_to:
        return "c", "yielded to the no-closed-list program %s by title" % yielded_to
    if not lost:
        return "d", "the capture names no lost page"
    kind = P.award_kind(prog.get("award"))
    votes = []
    for url in lost:
        hs = holders.get(url) or []
        if not hs:
            votes.append(("d", "no filed program reads %s" % url))
            continue
        for h in hs:
            src = h.get("source") or {}
            lab = src.get("label") or {}
            line = lab.get("section_line") or ""
            page_title = src.get("title") or ""
            same_title = C._plain(h.get("title")) == C._plain(prog.get("title"))
            hub = not _page_label_award(url, page_title)
            if line and TWO_AWARDS.search(line) and (same_title or _title_named(line, prog.get("title"))):
                votes.append(("b", "%s reads the one section %r" % (h["control_number"], line)))
            elif same_title and hub and not line:
                votes.append(("b", "%s carries the same title on a page naming no award" % h["control_number"]))
            elif not hub and _title_named(page_title, h.get("title")) and not _title_named(page_title, prog.get("title")):
                votes.append(("c", "%s's own page (%s)" % (h["control_number"], page_title[:60])))
            elif hub and line and (not same_title or P.award_kind(h.get("award")) != kind):
                votes.append(("a", "%s reads its section %r on a hub page" % (h["control_number"], line)))
            else:
                votes.append(("d", "%s on %s: signals do not settle it" % (h["control_number"], url)))
    # The first page lost is the one the program named most fully (assign() ranks candidates best first).
    firm = [v for v in votes if v[0] != "d"]
    return (firm or votes)[0]


def measure(census: dict, base: str = C.COLLEGE_DIR) -> dict:
    rows = []
    for college, cn in claimed_programs(census):
        slug = C.slug_of(college)
        cap = _load(os.path.join(base, slug, "capture.json")) or {}
        srcs = _load(os.path.join(base, slug, "sources.json")) or []
        entry = next((e for e in cap.get("page_claimed") or [] if e.get("control_number") == cn), None)
        mine = next((s for s in srcs if s.get("control_number") == cn), None) or {}
        holders: dict[str, list[dict]] = {}
        for s in srcs:
            u = (s.get("source") or {}).get("url")
            if u and s.get("control_number") != cn:
                holders.setdefault(u, []).append(s)
        lost = (entry or {}).get("pages") or mine.get("lost_pages") or []
        prog = {"title": (entry or mine).get("title"), "award": (entry or mine).get("award")}
        yielded = mine.get("yielded_to")
        if not yielded:
            for y in ((cap.get("catalog_lookup") or {}).get("yields") or []):
                if isinstance(y, dict) and y.get("holder") == cn:
                    yielded = y.get("taker")
        shape, why = shape_of(prog, lost, holders, yielded) if (entry or mine) else ("d", "no committed capture entry")
        # The split's preconditions the committed files can show (sibling_sections()): the program's award has a
        # section heading pattern, and on some page it lost every holder reads its own section. Whether the page also
        # heads the program's own section only the page text says.
        may = (not yielded and P.award_kind(prog.get("award")) in C.SECTION_AWARD
               and any(holders.get(u) and all(((h.get("source") or {}).get("label") or {}).get("section_line")
                                               for h in holders[u]) for u in lost))
        rows.append({"college": college, "control_number": cn, "title": prog["title"], "award": prog["award"],
                     "platform": cap.get("platform") or "unknown", "shape": shape, "why": why,
                     "page": lost[0] if lost else None, "split_preconditions": bool(may)})
    by_shape = collections.Counter(r["shape"] for r in rows)
    by_platform: dict[str, dict[str, int]] = {}
    for r in rows:
        by_platform.setdefault(r["platform"], collections.Counter())[r["shape"]] += 1
    judged = sum(n for s, n in by_shape.items() if s != "d")
    return {"programs": len(rows), "colleges": len({r["college"] for r in rows}),
            "by_shape": dict(sorted(by_shape.items())),
            "by_platform": {p: dict(sorted(c.items())) for p, c in sorted(by_platform.items())},
            "judged": judged, "judged_share": round(judged / len(rows), 3) if rows else 0.0,
            "split_preconditions": {"programs": sum(r["split_preconditions"] for r in rows),
                                    "colleges": len({r["college"] for r in rows if r["split_preconditions"]}),
                                    "by_shape": dict(sorted(collections.Counter(
                                        r["shape"] for r in rows if r["split_preconditions"]).items()))},
            "rows": rows}


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--json", help="write every row here")
    a = ap.parse_args()
    with open(CENSUS) as f:
        out = measure(json.load(f))
    if a.json:
        with open(a.json, "w") as f:
            json.dump(out, f, indent=1)
    print(json.dumps({k: v for k, v in out.items() if k != "rows"}, indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main())
