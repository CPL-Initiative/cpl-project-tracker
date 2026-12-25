#!/usr/bin/env python3
"""Find the course pages an eLumen catalog serves under a new code (S878n, 2026-12-25).

A catalog year can rename a course while the college's loaded program records still name its old code. The page at
the old code's address then answers 200 with nothing in it, and the outline read files the course as printing no
outcomes. The college's own pages hold the answer: a program page links the course at its new code, and that course
page prints the old code after "Formerly" (Diablo Valley 2026-2027: BIOL 116 prints "Formerly BIOSC-116 (26-27)").

For one college this reads, with plain GETs a second apart:
  1. each program page in the college's sources.json that prints a code the newest filed outline read found empty;
  2. each course page those program pages link whose code no page's found codes name;
and writes, under the college's slug in kb/reference/elumen_renamed_course_pages.json, every empty code a linked
page names after "Formerly". kb/_course_outcomes_read.py's eLumen index then stops asking for the old code's empty
address when the records name the new code too (the course is read once, under the code its page prints), and the
read's not_read names it. A code with no such page is listed under not_found with what was seen, never dropped.
The file is also the college's own word that two codes are one course, for a count that credits the old code.

  python3 kb/_elumen_renamed_course_pages.py diablo_valley            # read the pages and write the file
  python3 kb/_elumen_renamed_course_pages.py diablo_valley --dry-run  # print, write nothing
"""
from __future__ import annotations

import argparse
import glob
import html
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "reference", "elumen_renamed_course_pages.json")
API = "https://api-prod.elumenapp.com/catalog/sites/publish/content/%s,%s,%s?tenant=%s"
FORMERLY = re.compile(r"Formerly\s+([A-Z]+(?: [A-Z]+)*)[-\s]?([0-9][0-9A-Z.]*)(?:\s*\(\d\d-\d\d\))?")
COURSE_LINK = re.compile(r'course/([a-z0-9]+)"')
HEADING = re.compile(r"<h2[^>]*>\s*([^<]+?)\s*</h2>|<h2[^>]*>\s*([^<]+)")


def path_of(code: str) -> str:
    """A course's page path as an eLumen program page links it: the code in lower case, letters and digits only."""
    return re.sub(r"[^a-z0-9]", "", (code or "").lower())


def links_of(program_html: str) -> set[str]:
    return set(COURSE_LINK.findall(program_html or ""))


def page_facts(course_html: str) -> dict:
    """What a course page prints: its heading's code and title, its Formerly line and code, and its SLO heading."""
    text = html.unescape(re.sub(r"<[^>]+>", " ", html.unescape(course_html or "")))
    h = HEADING.search(course_html or "")
    head = html.unescape((h.group(1) or h.group(2)).strip()) if h else ""
    code, _, title = head.partition(" - ")
    f = FORMERLY.search(text)
    return {"page_code": code.strip() or None, "page_title": title.strip() or None,
            "formerly": "%s %s" % (f.group(1), f.group(2)) if f else None,
            "formerly_line": re.sub(r"\s+", " ", f.group(0)).strip() if f else None,
            "slo_heading": bool(re.search(r"Student Learning Outcomes", course_html or "", re.I))}


def resolve(empty: list[str], sources: list[dict], fetch) -> dict:
    """{"pages": {old code: page}, "not_found": {reason: [codes]}, "counts": {...}} for one college.
    fetch(kind, slug) returns a page's HTML ("program" or "course")."""
    want = {path_of(c): c for c in empty}
    found_any = {path_of(c) for e in sources for c in e.get("codes_found") or []}
    programs = [e for e in sources if e.get("source") and {path_of(c) for c in e.get("codes_found") or []} & set(want)]
    linked: set[str] = set()
    for e in programs:
        linked |= links_of(fetch("program", re.split(r"/program[/,]", e["source"]["url"])[-1].strip("/")))
    pages = {}
    for p in sorted(linked - found_any):
        facts = page_facts(fetch("course", p))
        old = facts.pop("formerly")
        if old in empty and facts["slo_heading"] and old not in pages:
            pages[old] = {"path": p, **facts}
    printed = {want[p] for e in programs for p in {path_of(c) for c in e.get("codes_found") or []} & set(want)}
    rest = [c for c in empty if c not in pages]
    return {"pages": dict(sorted(pages.items())),
            "not_found": {"no_link_on_a_program_page_that_prints_it": sorted(c for c in rest if c in printed),
                          "printed_by_no_program_page": sorted(c for c in rest if c not in printed)},
            "counts": {"empty": len(empty), "program_pages": len(programs), "course_pages": len(linked - found_any)}}


def empty_codes(folder: str) -> tuple[list[str], str]:
    """The codes the newest filed outline read found empty (HTTP 200, no characters), and that read's run."""
    runs: dict[str, list[dict]] = {}
    for path in glob.glob(os.path.join(HERE, "course_outcomes", folder, "read_*.json")):
        d = json.load(open(path))
        runs.setdefault(str(d.get("run")), []).extend(d.get("rows") or [])
    if not runs:
        raise SystemExit("no filed read under kb/course_outcomes/%s" % folder)
    run = max(runs, key=int)
    return sorted(r["code"] for r in runs[run] if r.get("status") == 200 and not r.get("chars")), run


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    base = os.path.join(HERE, "program_requirements_college", a.slug)
    cap = json.load(open(os.path.join(base, "capture.json")))
    catalog = (cap.get("elumen") or {}).get("catalog")
    host = urllib.parse.urlparse(cap.get("catalog_url") or "").netloc
    if not catalog or not host.endswith("elumenapp.com"):
        raise SystemExit("%s: the capture names no eLumen catalog" % a.slug)
    empty, run = empty_codes(host.split(".")[0])

    def fetch(kind: str, slug: str) -> str:
        time.sleep(1.0)
        with urllib.request.urlopen(API % (catalog, kind, slug, host), timeout=40) as r:
            return r.read().decode("utf-8", "replace")

    got = resolve(empty, json.load(open(os.path.join(base, "sources.json"))), fetch)
    entry = {"college": cap.get("college"), "catalog": catalog, "host": host, "read_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
             "from": "the %d courses read %s filed empty, %d program pages that print one of them, %d linked course "
                     "pages whose code no record names" % (got["counts"]["empty"], run, got["counts"]["program_pages"],
                                                           got["counts"]["course_pages"]),
             "pages": got["pages"], "not_found": got["not_found"]}
    print(json.dumps({"found": len(got["pages"]), **got["counts"],
                      **{k: len(v) for k, v in got["not_found"].items()}}))
    if a.dry_run:
        return 0
    doc = json.load(open(OUT))
    doc.setdefault("colleges", {})[a.slug] = entry
    with open(OUT, "w") as f:
        json.dump(doc, f, indent=1, ensure_ascii=False)
        f.write("\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
