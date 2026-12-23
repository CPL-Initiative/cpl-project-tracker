#!/usr/bin/env python3
"""Render the compact Obsidian mirror `docs/memory/cpl_memory.md` from a snapshot.

WHY THIS EXISTS
---------------
The live table is the authority (Rule 8). This generator rebuilds the markdown
index from a JSON export so the vault copy can stay current without a live
database in CI.

WHAT MAY APPEAR (2026-12-23)
----------------------------
The repo is public and every row is `visibility = internal`. A row is listed
only when it is verified, is a decision or a pitfall, and its slug already
stands in another committed file; the date, slug and title are all it shows.
Sam's rulings are left out: `docs/reference/sam_rulings.md` lists them.

The sandbox cannot reach `*.supabase.co` (CLAUDE.md Rule 10 (c)), so the
input is always a snapshot:

  --from-json PATH   a JSON array of row objects (same export as
                     `kb/_memory_audit.py`). Produce it through the
                     Supabase MCP with
                       select json_agg(json_build_object('slug',slug,'kind',kind,
                         'title',title,'status',status,'event_date',
                         coalesce(event_date,created_at::date))) as rows
                       from cpl_memory where status='verified'
                         and kind in ('decision','pitfall');

This script never writes to the database.

Usage:
  python3 kb/_build_cpl_memory_doc.py --from-json export.json
  python3 kb/_build_cpl_memory_doc.py --from-json export.json --out PATH
  python3 kb/_build_cpl_memory_doc.py --from-json export.json --check

`--check` exits 1 when a rebuild would change `--out` (default
`docs/memory/cpl_memory.md`).
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
from collections import Counter
from datetime import date

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _fix_american_spelling import fix as american  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_OUT = os.path.join(ROOT, "docs", "memory", "cpl_memory.md")

DIGEST_REL = "docs/memory/cpl_memory.md"
RULINGS = os.path.join(ROOT, "docs", "reference", "sam_rulings.md")
DIGEST_KINDS = {"pitfall": "Pitfalls", "decision": "Decisions"}
SLUG_WORD_RE = re.compile(r"[a-z0-9]+(?:[-._][a-z0-9]+)+")
CONTACT_RE = re.compile(r"[\w.+-]+@[\w-]+\.|\d{3}[-. )]+\d{3}[-. ]\d{4}|\b\d{3}-\d{4}\b")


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


def public_slugs(slugs, root=ROOT):
    """The given slugs that stand in a committed .md, .json or .sql file, the digest itself left out."""
    slugs = {s for s in slugs if s}
    if not slugs:
        return set()
    listed = subprocess.run(
        ["git", "ls-files", "-z", "*.md", "*.json", "*.sql"], cwd=root, capture_output=True, text=True, check=True
    ).stdout.split("\0")
    names = "\0".join(r for r in listed if r and r != DIGEST_REL and os.path.isfile(os.path.join(root, r)))
    if not names:
        return set()
    with tempfile.NamedTemporaryFile("w", suffix=".txt", encoding="utf-8") as fh:
        fh.write("\n".join(sorted(slugs)) + "\n")
        fh.flush()
        out = subprocess.run(
            ["xargs", "-0", "grep", "-ohaF", "-f", fh.name, "--"],
            cwd=root, input=names, capture_output=True, text=True, env=dict(os.environ, LC_ALL="C"),
        )
    if out.stderr.strip():
        raise SystemExit("could not read the committed files: " + out.stderr.strip()[:300])
    return slugs & set(out.stdout.split())


def select(rows, public, on_rulings_page=frozenset()):
    """The rows the public digest may list, and a count of each reason a row was left out."""
    kept, left = [], Counter()
    for row in rows:
        slug, title = row.get("slug") or "", row.get("title") or ""
        if row.get("status") != "verified":
            left["not verified"] += 1
        elif row.get("kind") not in DIGEST_KINDS:
            left["another kind"] += 1
        elif not slug or not title:
            left["no slug or title"] += 1
        elif slug in on_rulings_page:
            left["already on the rulings page"] += 1
        elif slug not in public:
            left["not public yet"] += 1
        elif CONTACT_RE.search(title):
            left["a contact detail in the title"] += 1
        else:
            kept.append(row)
    return kept, left


def render(kept, updated=None) -> str:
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
        "An index of the verified decisions and pitfalls in the live `cpl_memory` table, newest first. The table is the",
        "authority; look a slug up there for the full entry. Sam's rulings have their own page,",
        "[`sam_rulings`](../reference/sam_rulings.md), and are left out here. Design:",
        "[[docs/kb-notes/adr-unified-memory-table]].",
        "",
        "**What may appear (2026-12-23).** This repo is public and every row in the table is internal, so a row is",
        "listed only when it is verified, is a decision or a pitfall, and its slug is already in another committed file.",
        "Only the date, slug and title are shown. A title holding an email address or a phone number is left out.",
        "",
        "Listed: **%d**, as of %s." % (len(kept), stamp),
        "",
    ]
    for kind, heading in DIGEST_KINDS.items():
        group = [r for r in kept if r["kind"] == kind]
        if not group:
            continue
        group.sort(key=lambda r: r["slug"])
        group.sort(key=lambda r: r.get("event_date") or "", reverse=True)
        lines += ["## %s" % heading, "", "| Date | Slug | Title |", "|---|---|---|"]
        lines += ["| %s | `%s` | %s |" % (_cell(r.get("event_date")), _cell(r["slug"]), _cell(r["title"])) for r in group]
        lines.append("")
    lines += ["*Generated by `kb/_build_cpl_memory_doc.py`; edit the live table, then rebuild from a fresh snapshot.*", ""]
    # House spelling (American) on the page; the table keeps the title as it was saved, and a slug sits in a code span.
    return american("\n".join(lines))[0]


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--from-json", required=True, help="cpl_memory JSON snapshot")
    parser.add_argument("--out", default=DEFAULT_OUT, help="markdown path to write or check")
    parser.add_argument("--check", action="store_true", help="exit 1 if --out would change")
    parser.add_argument("--updated", default=None, help="frontmatter updated date (YYYY-MM-DD)")
    args = parser.parse_args(argv)

    rows = load_rows(args.from_json)
    with open(RULINGS, encoding="utf-8") as fh:
        on_page = set(SLUG_WORD_RE.findall(fh.read()))
    kept, left = select(rows, public_slugs(r.get("slug") for r in rows), on_page)
    text = render(kept, updated=args.updated)
    for reason, n in left.most_common():
        print("left out, %s: %d" % (reason, n))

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
    print("wrote %s (%d rows)" % (args.out, len(kept)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
