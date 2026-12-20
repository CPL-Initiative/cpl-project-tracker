#!/usr/bin/env python3
"""Render the compact Obsidian mirror `docs/memory/cpl_memory.md` from a snapshot.

WHY THIS EXISTS
---------------
`docs/memory/cpl_memory.md` was last written by hand on 2026-07-24, when the
table held a prototype seed of short ids (`pr1`, `f1`). The live table is now
the authority (Rule 8). This generator rebuilds the markdown digest from a
JSON export so the vault copy can stay current without a live database in CI.

The sandbox cannot reach `*.supabase.co` (CLAUDE.md Rule 10 (c)), so the
input is always a snapshot:

  --from-json PATH   a JSON array of row objects (same export as
                     `kb/_memory_audit.py`). Produce it through the
                     Supabase MCP with
                       select json_agg(to_jsonb(m) order by m.created_at, m.id)
                       from cpl_memory m;

This script never writes to the database.

Usage:
  python3 kb/_build_cpl_memory_doc.py --from-json export.json
  python3 kb/_build_cpl_memory_doc.py --from-json export.json --out PATH
  python3 kb/_build_cpl_memory_doc.py --from-json export.json --check
  python3 kb/_build_cpl_memory_doc.py --from-json export.json --include-superseded

`--check` exits 1 when a rebuild would change `--out` (default
`docs/memory/cpl_memory.md`). Default render skips `status = superseded`.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
from collections import Counter
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_OUT = os.path.join(ROOT, "docs", "memory", "cpl_memory.md")

KIND_ORDER = (
    "procedure",
    "fact",
    "pitfall",
    "opportunity",
    "question",
    "risk",
    "wishlist",
    "decision",
    "milestone",
)
KIND_HEADING = {
    "procedure": "Procedures",
    "fact": "Facts",
    "pitfall": "Pitfalls",
    "opportunity": "Opportunities",
    "question": "Questions",
    "risk": "Risks",
    "wishlist": "Wishlist",
    "decision": "Decisions",
    "milestone": "Milestones",
}


def load_rows(path: str):
    """JSON array of row objects; also accepts the MCP envelope shapes."""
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


def _cell(value) -> str:
    if value is None:
        return ""
    text = str(value).replace("\r\n", "\n").replace("\r", "\n")
    text = " ".join(text.split())
    return text.replace("|", "\\|")


def _tags(row) -> str:
    tags = row.get("tags") or []
    if isinstance(tags, str):
        tags = [t.strip().strip('"') for t in tags.strip("{}").split(",") if t.strip()]
    return ", ".join(_cell(t) for t in tags if t)


def _sort_key(row):
    kind = row.get("kind") or ""
    try:
        kind_i = KIND_ORDER.index(kind)
    except ValueError:
        kind_i = len(KIND_ORDER)
    event = row.get("event_date") or ""
    slug = row.get("slug") or ""
    return (kind_i, "" if not event else event, slug)


def render(rows, include_superseded=False, updated=None) -> str:
    kept = []
    for row in rows:
        status = (row.get("status") or "").strip()
        if not include_superseded and status == "superseded":
            continue
        kept.append(row)
    kept.sort(key=_sort_key, reverse=False)
    # Within a kind, newest event_date first; empty dates last.
    by_kind = {k: [] for k in KIND_ORDER}
    other = []
    for row in kept:
        kind = row.get("kind") or ""
        if kind in by_kind:
            by_kind[kind].append(row)
        else:
            other.append(row)
    for kind in KIND_ORDER:
        by_kind[kind].sort(key=lambda r: (r.get("event_date") or "", r.get("slug") or ""), reverse=True)

    counts = Counter((r.get("status") or "unknown") for r in kept)
    kind_counts = Counter((r.get("kind") or "unknown") for r in kept)
    stamp = updated or date.today().isoformat()

    lines = [
        "---",
        "title: CPL unified memory — the cross-repo memory table (Obsidian mirror)",
        "created: 2026-07-24",
        "updated: %s" % stamp,
        "tags: [memory, obsidian-target, index]",
        "kb-status: internal",
        "obsidian-folder: cpl-project-tracker/memory",
        "related:",
        '  - "[[docs/kb-notes/adr-unified-memory-table]]"',
        '  - "[[CLAUDE]]"',
        "artifacts:",
        "  - kb/supabase_cpl_memory.sql",
        "  - kb/_build_cpl_memory_doc.py",
        "---",
        "",
        "# CPL unified memory — the cross-repo memory table",
        "",
        "> **What this is.** The compact Obsidian mirror of `public.cpl_memory`.",
        "> The live table is the authority; this file is a digest generated by",
        "> `kb/_build_cpl_memory_doc.py` from a JSON snapshot. Design:",
        "> [[docs/kb-notes/adr-unified-memory-table]].",
        ">",
        "> Verification is a qualifier, never a gate (`r-memory-verification-is-a-qualifier-sam-2026-12-19`).",
        "> Proposed rows stay in the digest, labeled. Superseded rows are omitted",
        "> unless `--include-superseded` is set.",
        "",
        "Generated rows: **%d**. Status: %s. Kind: %s."
        % (
            len(kept),
            ", ".join("%s %d" % (k, counts[k]) for k in sorted(counts)),
            ", ".join("%s %d" % (k, kind_counts[k]) for k in sorted(kind_counts)),
        ),
        "",
    ]

    def emit_table(heading, group):
        if not group:
            return
        lines.append("## %s" % heading)
        lines.append("")
        lines.append("| Slug | Status | Date | Title | Summary | Tags |")
        lines.append("|---|---|---|---|---|---|")
        for row in group:
            slug = _cell(row.get("slug") or "")
            slug_cell = "`%s`" % slug if slug else ""
            title = _cell(row.get("title") or "")
            summary = _cell(row.get("summary") or "")
            lines.append(
                "| %s | %s | %s | %s | %s | %s |"
                % (
                    slug_cell,
                    _cell(row.get("status") or ""),
                    _cell(row.get("event_date") or ""),
                    title,
                    summary,
                    _tags(row),
                )
            )
        lines.append("")

    for kind in KIND_ORDER:
        emit_table(KIND_HEADING[kind], by_kind[kind])
    if other:
        other.sort(key=lambda r: (r.get("event_date") or "", r.get("slug") or ""), reverse=True)
        emit_table("Other kinds", other)

    lines.append(
        "*Generated by `kb/_build_cpl_memory_doc.py`. Edit rows in the live"
        " `cpl_memory` table, then rebuild from a fresh snapshot.*"
    )
    lines.append("")
    return "\n".join(lines)


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--from-json", required=True, help="cpl_memory JSON snapshot")
    parser.add_argument("--out", default=DEFAULT_OUT, help="markdown path to write or check")
    parser.add_argument("--check", action="store_true", help="exit 1 if --out would change")
    parser.add_argument("--include-superseded", action="store_true")
    parser.add_argument("--updated", default=None, help="frontmatter updated date (YYYY-MM-DD)")
    args = parser.parse_args(argv)

    rows = load_rows(args.from_json)
    text = render(rows, include_superseded=args.include_superseded, updated=args.updated)

    if args.check:
        if not os.path.exists(args.out):
            print("STALE: %s is missing" % args.out, file=sys.stderr)
            return 1
        current = open(args.out, encoding="utf-8").read()
        if current != text:
            print("STALE: %s does not match the snapshot rebuild" % args.out, file=sys.stderr)
            return 1
        print("ok: %s matches the snapshot" % args.out)
        return 0

    out_dir = os.path.dirname(os.path.abspath(args.out))
    if out_dir:
        os.makedirs(out_dir, exist_ok=True)
    with open(args.out, "w", encoding="utf-8") as fh:
        fh.write(text)
    print("wrote %s (%d rows)" % (args.out, len(rows)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
