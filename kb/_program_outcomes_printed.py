#!/usr/bin/env python3
"""The learning outcomes a college prints for its programs, filed one row a program (S880, the missing pieces run).

3,133 program records hold no outcomes (live, 2026-12-27), and most of their colleges print them
(kb/program_outcomes_leads.json). The college reader now hands the outcomes over with a page's text, but a record already
filed is not read again for them. This files what the pages print, with no model call, and
kb/_program_outcomes_add.py adds it to the records.

A ROW: key, title, award, control_number (as printed, or null), department, address (the page it is printed on),
heading, lines (the printed lines: the heading, any lead-in, then the outcomes), outcomes. kb/_program_outcomes_add.py
proves each outcome it adds against these lines, so a row holds nothing the page does not print. A page that prints no
outcomes keeps its row, with none.

THE SOURCES, by --slug:
  de_anza, antelope_valley, contra_costa   each record's own page in the college's eLumen catalog, through the catalog's
                                           content call (no sign-in). --pages names a folder of its answers; --read asks
                                           for the ones the folder lacks, one at a time, 2.5 seconds apart, robots.txt first.
  rio_hondo                                section 11 of its curriQunet catalog, one page that prints every program's
                                           outcomes under a line for the program and its award. --page names that page's
                                           saved answer (/Catalog/_getPage?catalogId=16&id=22171, page read 52159988192).
  a college with a public eLumen view      kb/_elumen_guest_programs.py writes that file itself.

    python3 kb/_program_outcomes_printed.py --slug de_anza --pages DIR --read
    python3 kb/_program_outcomes_printed.py --slug rio_hondo --page FILE
Guard: tests/program_outcomes_add_test.py.
"""
from __future__ import annotations

import argparse
import glob
import hashlib
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import _program_requirements_college as C  # noqa: E402

PRINTED = os.path.join(HERE, "program_outcomes_printed")
COLLEGES = {"de_anza": "De Anza College", "antelope_valley": "Antelope Valley College",
            "contra_costa": "Contra Costa College", "rio_hondo": "Rio Hondo College"}
EL_API = "https://api-prod.elumenapp.com"
EL_DELAY = 2.5
UA = "CPL-Initiative/1.0"


def path_of(slug: str) -> str:
    return os.path.join(PRINTED, slug + ".json")


def sha(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def row(**kw) -> dict:
    keys = ("key", "title", "award", "control_number", "department", "address", "heading", "lines", "outcomes")
    return {**{k: kw.pop(k, None) for k in keys[:-2]}, "lines": kw.pop("lines", None) or [],
            "outcomes": kw.pop("outcomes", None) or [], **kw}


# ── eLumen's catalog: the record's own page ──────────────────────────────────
def el_content_url(page_url: str) -> str:
    u = urllib.parse.urlparse(page_url)
    parts = [p for p in u.path.strip("/").split("/")[1:] if p]
    return "%s/catalog/sites/publish/content/%s?tenant=%s" % (EL_API, ",".join(parts), u.netloc)


def el_file(page_url: str) -> str:
    u = urllib.parse.urlparse(page_url)
    return u.netloc.split(".")[0] + "__" + re.sub(r"[^A-Za-z0-9_.-]+", "_", u.path.strip("/")) + ".json"


def el_addresses(slug: str, empty: bool = False) -> list[str]:
    """Each address the college's records name, once; with empty, only those of the records filed with no outcomes (the
    ones an add-only batch filled since count, by what they held before it)."""
    out = []
    for f in sorted(glob.glob(os.path.join(HERE, "program_requirements_college", slug, "records", "*.json"))):
        with open(f, encoding="utf-8") as fh:
            rec = json.load(fh)
        u = (rec.get("source_url") or "").split("#")[0]
        before = (rec.get("plo_handover") or {}).get("before") or {}
        held = before.get("outcomes") if before else ((rec.get("record") or {}).get("program") or {}).get("outcomes")
        if "elumenapp.com" in u and u not in out and not (empty and held):
            out.append(u)
    return out


def _get(url: str) -> tuple[int, str]:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
    try:
        with urllib.request.urlopen(req, timeout=90) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, ""


def el_read(addresses: list[str], folder: str) -> int:
    """Ask for each page the folder lacks. Stops after twelve refusals; a page is never asked twice."""
    from _program_source_census import robots_allows
    st, robots = _get(EL_API + "/robots.txt")
    os.makedirs(folder, exist_ok=True)
    refused = 0
    for u in addresses:
        dest = os.path.join(folder, el_file(u))
        if os.path.exists(dest):
            continue
        url = el_content_url(u)
        if not robots_allows(robots if st == 200 else None, url):
            raise SystemExit("robots.txt refuses %s" % url)
        time.sleep(EL_DELAY)
        status, body = _get(url)
        if status == 200:
            with open(dest, "w", encoding="utf-8") as fh:
                fh.write(body)
            continue
        refused += 1
        print("not read: HTTP %s %s" % (status, u), flush=True)
        if refused >= 12:
            raise SystemExit("stopped after twelve refusals")
    return refused


EL_MACHINE = {"control_number": re.compile(r"Control Number:\s*(\d{5})\b"),
              "title": re.compile(r"Program Title:\s*([^|<]*)"),
              "award": re.compile(r"\|\|\s*Award Type:\s*([^|<]*)")}


def el_rows(slug: str, folder: str) -> tuple[list[dict], list[str]]:
    """(one row a page, the addresses of records with no outcomes that have no saved page). De Anza's page repeats its
    control number, title and award in a block its own scripts read; the other two print a heading only."""
    rows, empty = [], set(el_addresses(slug, empty=True))
    missing = []
    for u in el_addresses(slug):
        f = os.path.join(folder, el_file(u))
        if not os.path.exists(f):
            missing += [u] if u in empty else []
            continue
        with open(f, encoding="utf-8") as fh:
            raw = fh.read()
        page = C.el_html(raw)
        got = {k: C.cq_line(m.group(1)) if (m := rx.search(page)) else None for k, rx in EL_MACHINE.items()}
        head = C.EL_HEADING.search(C.EL_STRIP.sub(" ", page))
        printed = C.el_outcomes(page) or {}
        rows.append(row(key=u.rstrip("/").rsplit("/", 1)[-1], title=got["title"] or (C.cq_line(head.group(1)) if head else None),
                        award=got["award"], control_number=got["control_number"], address=u,
                        heading=printed.get("heading"), lines=printed.get("lines"), outcomes=printed.get("outcomes"),
                        page_sha256=sha(raw)))
    return rows, missing


# ── Rio Hondo: section 11 of the catalog ─────────────────────────────────────
RH_ADDRESS = "https://riohondo.curriqunet.com/catalog/alias/riohondocatalog/iq/22171"
RH_HEADING = "Program Level Outcomes (PLOs) – Degrees & Certificates"
RH_BLOCK = re.compile(r"<(h[1-6]|p|ul|ol)\b[^>]*>(.*?)</\1\s*>", re.I | re.S)
RH_ITEM = re.compile(r"<li\b[^>]*>(.*?)</li\s*>", re.I | re.S)
RH_AWARD = re.compile(r"^(.*?)\s*[–-]\s*((?:A[AS](?:-T)?\s+DEGREE|CERTIFICATE)(?:\s+(?:AND|OF)\s+[A-Z ]+)?)\s*$")
RH_GROUP = re.compile(r"^Outcome\s+\d+:\s*(.+)$")
RH_BACHELOR = re.compile(r"^(B\.S\.)\s+(.+?)\s+-\s+Program Learning Outcomes$")
RH_NUMBERED = re.compile(r"^\d{1,2}\.\s+(.+)$")


def rh_rows(page: dict) -> tuple[list[dict], list[str]]:
    """(one row a printed program, the lines no rule reads). The section prints a division's heading, then for each
    program a line with its title and award and a list of outcomes. Two kinds differ: Chemistry's outcomes stand one to
    a list, each under a line that names it (Outcome 1: Theoretical Foundation), which stays in lines and out of the
    outcome; and the two bachelor's degrees stand under headings of their own at the end. The institution's own outcomes
    that close the section are not a program's."""
    src = "".join(b.get("text") or "" for b in page.get("body") or [])
    rows, unread, division, now = [], [], None, None

    def take(text: str, line: str):
        now["lines"].append(line)
        if text not in now["outcomes"]:
            now["outcomes"].append(text)

    for tag, body in RH_BLOCK.findall(src):
        if tag.lower() in ("ul", "ol"):
            for item in map(C.cq_line, RH_ITEM.findall(body)):
                if not re.search(r"[^\W\d_]", item):
                    continue
                if now is None:
                    unread.append(item)
                else:
                    take(item, item)
            continue
        text = C.cq_line(body)
        if not text:
            continue
        if text.startswith("Institutional Level Outcomes"):
            break
        award, bachelor, grouped = RH_AWARD.match(text), RH_BACHELOR.match(text), RH_GROUP.match(text)
        if tag.lower() == "h3":
            division, now = text, None
        elif award or bachelor:
            title, kind = award.groups() if award else (bachelor.group(2), bachelor.group(1))
            now = row(key=text, title=title, award=kind, department=division, address=RH_ADDRESS, heading=RH_HEADING,
                      lines=[text])
            rows.append(now)
        elif now is not None and grouped:
            now["lines"].append(text)
        elif now is not None and now["award"] == "B.S." and (RH_NUMBERED.match(text)):
            take(RH_NUMBERED.match(text).group(1), text)
        elif now is not None and now["award"] == "B.S." and tag.lower() == "p" and len(text) < 60:
            now["lines"].append(text)
        else:
            if tag.lower().startswith("h"):
                now = None
            unread.append(text)
    return rows, unread


# ── the file ─────────────────────────────────────────────────────────────────
def document(slug: str, rows: list[dict], source: dict) -> dict:
    return {"_readme": "The learning outcomes %s prints for its programs, one row a printed program, filed by "
                       "kb/_program_outcomes_printed.py. lines holds what the page prints; every outcome stands in it." % COLLEGES[slug],
            "college": COLLEGES[slug], "slug": slug, **source,
            "counts": {"programs": len(rows), "with_outcomes": sum(1 for r in rows if r["outcomes"]),
                       "with_control_number": sum(1 for r in rows if r["control_number"]),
                       "outcomes": sum(len(r["outcomes"]) for r in rows)},
            "programs": sorted(rows, key=lambda r: r["key"])}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--slug", required=True, choices=sorted(COLLEGES))
    ap.add_argument("--pages", help="eLumen colleges: the folder of saved answers")
    ap.add_argument("--read", action="store_true", help="eLumen colleges: ask for the pages the folder lacks")
    ap.add_argument("--page", help="rio_hondo: the section's saved answer")
    ap.add_argument("--date", required=True, help="the day the pages were read, YYYY-MM-DD")
    ap.add_argument("--run", help="the page read's run number, where a runner read the page")
    a = ap.parse_args(argv)
    if a.slug == "rio_hondo":
        with open(a.page, encoding="utf-8") as fh:
            page = json.load(fh)
        rows, unread = rh_rows(page)
        source = {"road": "catalog_section", "source": RH_ADDRESS, "read_date": a.date, "read_run": a.run,
                  "page_sha256": sha("".join(b.get("text") or "" for b in page.get("body") or [])),
                  "lines_no_rule_reads": unread}
    else:
        if a.read:
            el_read(el_addresses(a.slug, empty=True), a.pages)
        rows, missing = el_rows(a.slug, a.pages)
        source = {"road": "catalog_page", "source": "each record's own page, through " + EL_API, "read_date": a.date,
                  "pages_not_read": missing}
    doc = document(a.slug, rows, source)
    os.makedirs(PRINTED, exist_ok=True)
    with open(path_of(a.slug), "w", encoding="utf-8") as fh:
        fh.write(json.dumps(doc, ensure_ascii=False, indent=1) + "\n")
    print("%s: %s" % (a.slug, json.dumps(doc["counts"])))
    for k in ("pages_not_read", "lines_no_rule_reads"):
        if source.get(k):
            print("  %s: %d, first: %s" % (k, len(source[k]), source[k][0][:120]))
    print("wrote %s" % os.path.relpath(path_of(a.slug), os.path.dirname(HERE)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
