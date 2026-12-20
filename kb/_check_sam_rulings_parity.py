#!/usr/bin/env python3
"""Read-only parity of `docs/reference/sam_rulings.md` against a cpl_memory snapshot.

WHY THIS EXISTS
---------------
Phase 3 of memory consolidation would generate the rulings page from
`cpl_memory`. A live audit found that most dated rows on
`docs/reference/sam_rulings.md` are not yet backfilled, so this checker
reports the gap and never writes the page.

The sandbox cannot reach `*.supabase.co` (CLAUDE.md Rule 10 (c)), so the
memory input is a JSON snapshot (`--from-json`), the same export
`kb/_memory_audit.py` reads. This script never writes to the database and
never writes `sam_rulings.md`.

Reported classes, one dated table row at a time:
  matched_by_slug              the row names a slug that is live in the snapshot
  matched_by_text_missing_slug the slug cell is empty, and Sam's words match a live row
  missing_slug                 the row names a slug that is not in the snapshot
  drifted_slug                 the named slug is in the snapshot but superseded or stale
  unbacked                     no slug, and no live row matches the words

Usage:
  python3 kb/_check_sam_rulings_parity.py --from-json export.json
  python3 kb/_check_sam_rulings_parity.py --from-json export.json --json
  python3 kb/_check_sam_rulings_parity.py --from-json export.json --rulings PATH
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_RULINGS = os.path.join(ROOT, "docs", "reference", "sam_rulings.md")

SLUG_RE = re.compile(r"`([a-z0-9][a-z0-9._-]*)`")
DATE_ROW_RE = re.compile(r"^\| (20\d\d-\d\d-\d\d) \|")
QUOTE_RE = re.compile(r'"([^"]{20,})"')
LIVE_STATUSES = {"proposed", "verified"}
DRIFT_STATUSES = {"superseded", "stale", "inactive"}


def load_rows(path: str):
    with open(path, encoding="utf-8") as fh:
        data = json.load(fh)
    if isinstance(data, dict) and "result" in data and isinstance(data["result"], str):
        m = re.search(r"\[.*\]", data["result"], re.S)
        data = json.loads(m.group(0)) if m else []
    if isinstance(data, list) and len(data) == 1 and isinstance(data[0], dict) and "rows" in data[0]:
        data = data[0]["rows"]
    if isinstance(data, dict) and "rows" in data and isinstance(data["rows"], list):
        data = data["rows"]
    if not isinstance(data, list):
        raise SystemExit("export must be a JSON array of row objects")
    return data


def split_md_row(line: str):
    """Split a GFM table row, keeping escaped pipes inside cells."""
    raw = line.strip()
    if raw.startswith("|"):
        raw = raw[1:]
    if raw.endswith("|"):
        raw = raw[:-1]
    cells = []
    buf = []
    i = 0
    while i < len(raw):
        ch = raw[i]
        if ch == "\\" and i + 1 < len(raw) and raw[i + 1] == "|":
            buf.append("|")
            i += 2
            continue
        if ch == "|":
            cells.append("".join(buf).strip())
            buf = []
            i += 1
            continue
        buf.append(ch)
        i += 1
    cells.append("".join(buf).strip())
    return cells


def parse_rulings(path: str):
    rows = []
    with open(path, encoding="utf-8") as fh:
        for lineno, line in enumerate(fh, 1):
            if not DATE_ROW_RE.match(line):
                continue
            cells = split_md_row(line)
            if len(cells) < 5:
                continue
            slug_cell = cells[4]
            slugs = SLUG_RE.findall(slug_cell)
            rows.append(
                {
                    "line": lineno,
                    "date": cells[0],
                    "words": cells[1],
                    "where": cells[2],
                    "governs": cells[3],
                    "slug_cell": slug_cell,
                    "slug": slugs[0] if slugs else "",
                    "replaced_by": cells[5] if len(cells) > 5 else "",
                }
            )
    return rows


def _norm(text: str) -> str:
    text = (text or "").lower()
    text = (
        text.replace("\u2018", "'")
        .replace("\u2019", "'")
        .replace("\u201c", '"')
        .replace("\u201d", '"')
    )
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def _haystack(row) -> str:
    parts = [
        row.get("title") or "",
        row.get("summary") or "",
        row.get("plain") or "",
        row.get("detail") or "",
        row.get("source") or "",
    ]
    return _norm(" ".join(parts))


def _quotes(words: str):
    found = QUOTE_RE.findall(words or "")
    if found:
        return [_norm(q) for q in found if len(_norm(q)) >= 20]
    bare = _norm(re.sub(r"[`*_]", "", words or ""))
    if len(bare) >= 40:
        return [bare]
    return []


def text_match(ruling, memory_rows):
    quotes = _quotes(ruling["words"])
    if not quotes:
        return None
    hits = []
    for row in memory_rows:
        hay = _haystack(row)
        if any(q in hay for q in quotes):
            hits.append(row)
    if not hits:
        return None
    live = [r for r in hits if (r.get("status") or "") in LIVE_STATUSES]
    pool = live or hits
    pool.sort(key=lambda r: r.get("slug") or "")
    return pool[0]


def index_memory(rows):
    by_slug = {}
    for row in rows:
        slug = row.get("slug")
        if slug:
            by_slug[slug] = row
    return by_slug


def check_parity(rulings, memory_rows):
    by_slug = index_memory(memory_rows)
    live_rows = [r for r in memory_rows if (r.get("status") or "") in LIVE_STATUSES]
    report = {
        "dated_rows": len(rulings),
        "matched_by_slug": [],
        "matched_by_text_missing_slug": [],
        "missing_slug": [],
        "drifted_slug": [],
        "unbacked": [],
    }
    for ruling in rulings:
        item = {
            "line": ruling["line"],
            "date": ruling["date"],
            "slug": ruling["slug"],
            "words": ruling["words"][:160],
        }
        slug = ruling["slug"]
        if slug:
            row = by_slug.get(slug)
            if row is None:
                report["missing_slug"].append(item)
            elif (row.get("status") or "") in DRIFT_STATUSES:
                item["status"] = row.get("status")
                report["drifted_slug"].append(item)
            else:
                item["status"] = row.get("status")
                report["matched_by_slug"].append(item)
            continue
        hit = text_match(ruling, live_rows)
        if hit:
            item["matched_slug"] = hit.get("slug")
            report["matched_by_text_missing_slug"].append(item)
        else:
            report["unbacked"].append(item)
    report["counts"] = {k: len(report[k]) for k in (
        "matched_by_slug",
        "matched_by_text_missing_slug",
        "missing_slug",
        "drifted_slug",
        "unbacked",
    )}
    report["counts"]["dated_rows"] = report["dated_rows"]
    report["counts"]["not_yet_backfilled"] = (
        report["counts"]["matched_by_text_missing_slug"]
        + report["counts"]["unbacked"]
        + report["counts"]["missing_slug"]
        + report["counts"]["drifted_slug"]
    )
    return report


def format_report(report) -> str:
    c = report["counts"]
    lines = [
        "sam_rulings.md parity (read-only)",
        "dated rows: %d" % c["dated_rows"],
        "matched-by-slug: %d" % c["matched_by_slug"],
        "matched-by-text-missing-slug: %d" % c["matched_by_text_missing_slug"],
        "missing slugs: %d" % c["missing_slug"],
        "drifted slugs: %d" % c["drifted_slug"],
        "unbacked rulings: %d" % c["unbacked"],
        "not yet backfilled: %d" % c["not_yet_backfilled"],
        "",
    ]
    for key, title in (
        ("missing_slug", "Missing slugs"),
        ("drifted_slug", "Drifted slugs"),
        ("matched_by_text_missing_slug", "Matched by text, slug cell empty"),
        ("unbacked", "Unbacked rulings"),
    ):
        items = report[key]
        if not items:
            continue
        lines.append("%s (%d)" % (title, len(items)))
        for item in items[:50]:
            extra = item.get("matched_slug") or item.get("slug") or ""
            lines.append("  L%s %s %s" % (item["line"], item["date"], extra))
        if len(items) > 50:
            lines.append("  ... %d more" % (len(items) - 50))
        lines.append("")
    lines.append("This checker does not write sam_rulings.md.")
    return "\n".join(lines) + "\n"


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--from-json", required=True, help="cpl_memory JSON snapshot")
    parser.add_argument("--rulings", default=DEFAULT_RULINGS)
    parser.add_argument("--json", action="store_true", help="print the machine report")
    args = parser.parse_args(argv)

    memory_rows = load_rows(args.from_json)
    rulings = parse_rulings(args.rulings)
    report = check_parity(rulings, memory_rows)
    if args.json:
        json.dump(report, sys.stdout, indent=2, sort_keys=True)
        sys.stdout.write("\n")
    else:
        sys.stdout.write(format_report(report))
    return 0


if __name__ == "__main__":
    sys.exit(main())
