#!/usr/bin/env python3
"""Load the local courses' catalog descriptions COCI leaves blank into kb/reference/local_course_descriptions.json
(S811; Sam, 2026-12-14, "check whether we have any [blank course descriptions] and /unblock where possible").

INPUT. The Courses bot's list of every local course under a card with no description, one row per college and
control number, with its bucket, source, confidence and the description we hold (blank_descriptions_14547.csv in
cobix/handoff-20261214, fae1860, handoffs/20261214/blank-descriptions/). Bucket A rows from COCI need no load:
kb/_card_descriptions.py reads COCI itself. Everything else loads here, under Sam's Dec 1 load-now rule (a bare
snake_case flag, a 0-100 confidence, nothing held back):

  collected_local_description   bucket A, not COCI: a course outline read or a catalog capture we hold
                                (kb/hand_filed_catalogs/, kb/course_outcomes/, the Ohlone 2026-27 catalog, the NOCE
                                2023-24 and 2024-25 catalogs). The row's own confidence; public when it is 80 or more,
                                not public at 55 to 60 (the weak-title rows) until a person looks.
  public_outline_found_not_read bucket B: a public outline or catalog found and not read yet (the 119 indexed
                                currIQunet reports, 11 Grossmont outline files, the SDCCE 2011-12 catalog, 155 Peralta
                                historical outlines). No text, confidence 0, public, with the address; the source's
                                estimate rides in source_confidence.
  noce_catalog_archive_not_read bucket C at North Orange Continuing Education (both names): not in the four NOCE
                                catalogs we hold; the archive sits behind a firewall challenge we do not route around.
  legacy_no_public_description  every other bucket C row: "No public catalog description found (legacy course)",
                                confidence 0, public, so one filter on the flag lifts the batch.

This script never reads or writes kb/hand_filed_catalogs/; the rows carry the source path the Courses bot matched.
It is the file's one writer. A row a later read fills (a public_outline_found_not_read row read and parsed) is
replaced by its read; a row already in the file with a higher confidence is kept, and the skip is printed.
Undo: git revert, or drop the rows carrying one flag.

Usage:  python3 kb/_local_descriptions_load.py --csv PATH            dry run: counts by flag, skips with reasons
        python3 kb/_local_descriptions_load.py --csv PATH --apply    write the file
"""
from __future__ import annotations

import argparse
import csv
import json
import os
import re
import sys
from collections import Counter
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import _card_descriptions as CD  # noqa: E402

OUT = CD.LOCAL
INPUT = "cobix/handoff-20261214 fae1860 handoffs/20261214/blank-descriptions/blank_descriptions_14547.csv"
PUBLIC_MIN = 80
NOCE = ("North Orange Continuing Education", "North Orange Continuing Education Credit")
NOT_READ_NOTE = "A public outline or catalog was found and not read yet"
NOCE_NOTE = ("Not in the NOCE 2023-24 to 2026-27 catalogs we hold; the older catalogs sit behind a firewall challenge "
             "we do not route around")
FLAGS = ("collected_local_description", "public_outline_found_not_read", "noce_catalog_archive_not_read",
         CD.LEGACY_FLAG)


def short_source(src):
    """The source as a repo path or a public address: the bot's machine prefix dropped."""
    s = src.strip()
    m = re.search(r"(kb/[^\s;,)]+|evidence/[^\s;,)]+|https?://\S+)", s)
    lead = s.split(":")[0] if ":" in s and not s.startswith("http") else ""
    if m:
        return (lead + ": " if lead and not lead.startswith(("lay/", "commons-bots/")) and lead != m.group(1) else "") \
            + m.group(1).rstrip(".")
    return s[:200]


def row_of(r, day):
    b, conf = r["bucket"], int(r["confidence"] or 0)
    base = {"college": r["college"], "control_number": r["control_number"].strip().upper(),
            "code": f"{r['local_subject']} {r['number']}".strip(), "title": r["title"], "m_id": r["m_id"],
            "loaded_at": day}
    if b == "A":
        return dict(base, description=CD.clean(r["description"]), confidence=conf, public=conf >= PUBLIC_MIN,
                    flag="collected_local_description", source=short_source(r["source"]))
    if b == "B":
        url = re.search(r"https?://\S+", r["source"])
        return dict(base, description=None, confidence=0, public=True, flag="public_outline_found_not_read",
                    note=NOT_READ_NOTE, source=(url.group(0) if url else r["source"].strip()[:400]),
                    source_confidence=conf)
    if r["college"] in NOCE:
        return dict(base, description=None, confidence=0, public=True, flag="noce_catalog_archive_not_read",
                    note=NOCE_NOTE, source=r["source"].strip()[:400])
    return dict(base, description=None, confidence=0, public=True, flag=CD.LEGACY_FLAG, note=CD.LEGACY_TEXT,
                source=r["source"].strip()[:400])


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--csv", required=True)
    ap.add_argument("--apply", action="store_true")
    a = ap.parse_args(argv)
    if not os.path.exists(a.csv):
        raise SystemExit(f"ABORT: {a.csv} is absent.")
    day = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    have = CD.local_rows()
    rows, skips, seen = dict(have), Counter(), set()
    with open(a.csv, newline="", encoding="utf-8") as f:
        src = list(csv.DictReader(f))
    if not src:
        raise SystemExit("ABORT: the CSV has no rows.")
    for r in src:
        key = (r["college"], r["control_number"].strip().upper())
        if r["bucket"] == "A" and r["source"].startswith("COCI"):
            skips["COCI already holds the description (kb/_card_descriptions.py reads it)"] += 1
            continue
        if not key[1]:
            skips["no control number"] += 1
            continue
        if key in seen:
            skips["a second row for the same college and control number"] += 1
            continue
        seen.add(key)
        new = row_of(r, day)
        if new["flag"] == "collected_local_description" and not new["description"]:
            skips["bucket A with no text: loaded as legacy"] += 1
            new = dict(new, flag=CD.LEGACY_FLAG, note=CD.LEGACY_TEXT, confidence=0, public=True)
        old = have.get(key)
        if old and (old.get("confidence") or 0) > new["confidence"]:
            skips["the file holds a higher-confidence row"] += 1
            continue
        rows[key] = new
    by = Counter(r["flag"] for r in rows.values())
    pub = Counter((r["flag"], bool(r["public"])) for r in rows.values())
    print(f"input rows {len(src):,}; file rows {len(have):,} before, {len(rows):,} after")
    for fl in FLAGS:
        print(f"  {fl}: {by[fl]:,} (public {pub[(fl, True)]:,}, not public {pub[(fl, False)]:,})")
    for why, n in sorted(skips.items()):
        print(f"  skip: {n:,} — {why}")
    if not a.apply:
        return 0
    out = sorted(rows.values(), key=lambda r: (r["college"], r["code"], r["control_number"]))
    doc = {"_about": "Local courses' catalog descriptions COCI leaves blank, and a marker for each one still blank. "
                     "One writer: kb/_local_descriptions_load.py (and the reads that replace a not-read row). "
                     "kb/_card_descriptions.py lifts a public row with text onto its card; excel_to_dashboard.py "
                     "shows it under the card's member courses.",
           "_flags": {fl: n for fl, n in by.items()},
           "_input": INPUT, "_public_min": PUBLIC_MIN, "count": len(out), "rows": out}
    with open(OUT, "w", encoding="utf-8") as f:
        # One row a line: a reread replaces lines, and the diff names the courses it moved.
        head = {k: v for k, v in doc.items() if k != "rows"}
        f.write(json.dumps(head, ensure_ascii=False, indent=1)[:-2] + ',\n "rows": [\n')
        f.write(",\n".join("  " + json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in out))
        f.write("\n ]\n}\n")
    print(f"wrote {os.path.relpath(OUT, os.path.dirname(HERE))}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
