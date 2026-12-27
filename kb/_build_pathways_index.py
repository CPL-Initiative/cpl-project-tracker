#!/usr/bin/env python3
"""Every catalog program with its counts, in one file the CPL Pathways front page opens on.

    python3 kb/_build_pathways_index.py --out _site/kb/status/pathways_index.json [--keep URL]

Why. The front page asked the database for its 20,041 programs in 41 pages and then for their counts in 41 more, about
25 seconds, on every visit (measured on the live page, 2026-12-27). One call cannot do it: the whole list with its
counts takes the database 4.5 seconds and a visitor is allowed 3. This reads the same rows once at a publish.

It reads with the page's own public key, so the file holds what any visitor may already read and nothing else. The page
then asks the table only for what changed since the file's `at` (cpl_pathways.js readRoepChanges), so the list stays
live. A read that fails or comes back short writes no file, and the page reads the table as it did before.

--keep URL: the copy now published. When it is under an hour old it is written through and the database is not asked, so
twenty publishes in an hour cost one read.

One row: [college, control number, title, award, checked, CPL here, could adopt, for consideration, courses], the college
and the award as places in their own lists; a program with no counts yet ends at `checked`.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE, KEEP_MINUTES = 500, 60
SELECT = "college,control_number,program_title,award,checked,counts:display->counts"
COUNTS = ("here", "adopt", "consider", "courses")


def page_key(root: str = ROOT) -> tuple[str, str]:
    """The address and the public key cpl_pathways.js itself reads with."""
    src = open(os.path.join(root, "cpl_pathways.js"), encoding="utf-8").read()
    return tuple(re.search(r'var %s = "([^"]+)"' % n, src).group(1) for n in ("SUPABASE_URL", "SUPABASE_ANON"))


def quoted(v: str) -> str:
    return '"' + str(v).replace("\\", "\\\\").replace('"', '\\"') + '"'


def query(after: tuple[str, str] | None) -> str:
    """One page, from the row after `after`. The college bound lets the table start at that college, not at the top."""
    q = [("select", SELECT), ("order", "college,control_number"), ("limit", str(PAGE))]
    if after:
        q += [("college", "gte." + after[0]), ("or", "(college.gt.%s,control_number.gt.%s)" % tuple(map(quoted, after)))]
    return "/program_requirement_records?" + urllib.parse.urlencode(q)


def reader(url: str, key: str):
    def get(path: str, count: bool = False):
        head = {"apikey": key, "Authorization": "Bearer " + key}
        if count:
            head["Prefer"] = "count=exact"
        for turn in range(3):
            try:
                with urllib.request.urlopen(urllib.request.Request(url + "/rest/v1" + path, headers=head), timeout=20) as r:
                    total = (r.headers.get("Content-Range") or "").rpartition("/")[2]
                    return json.load(r), int(total) if total.isdigit() else None
            except OSError:
                if turn == 2:
                    raise
                time.sleep(2 + 3 * turn)
    return get


def read_rows(get) -> list[dict]:
    """Every row in the table's own order. Short of the table's own count, it raises: a list missing programs is never published."""
    rows, total = get(query(None), True)
    while rows and len(rows) % PAGE == 0:
        more, _ = get(query((rows[-1]["college"], rows[-1]["control_number"])))
        if not more:
            break
        rows += more
    keys = {(r["college"], r["control_number"]) for r in rows}
    if not rows or len(keys) != len(rows) or (total and len(rows) < total):
        raise ValueError("read %d rows, %d of them distinct, of %s in the table" % (len(rows), len(keys), total))
    return rows


def pack(rows: list[dict], platforms: list[dict], at: str) -> dict:
    colleges, awards = sorted({r["college"] for r in rows}), sorted({r["award"] or "" for r in rows})
    ci, ai = {c: i for i, c in enumerate(colleges)}, {a: i for i, a in enumerate(awards)}
    out = []
    for r in rows:
        row = [ci[r["college"]], r["control_number"], r["program_title"], ai[r["award"] or ""], 1 if r["checked"] else 0]
        if r.get("counts"):
            row += [r["counts"].get(k) or 0 for k in COUNTS]
        out.append(row)
    return {"at": at, "n": len(out), "counted": sum(len(r) > 5 for r in out), "colleges": colleges, "awards": awards,
            "platforms": {p["college"]: p["catalog_platform"] for p in platforms if p.get("college")}, "rows": out}


def fresh(data, now: dt.datetime) -> bool:
    try:
        age = now - dt.datetime.fromisoformat(data["at"].replace("Z", "+00:00"))
        return bool(data["rows"]) and data["n"] == len(data["rows"]) and dt.timedelta(0) <= age < dt.timedelta(minutes=KEEP_MINUTES)
    except (KeyError, TypeError, ValueError, AttributeError):
        return False


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--keep", default="")
    a = ap.parse_args(argv)
    now, data = dt.datetime.now(dt.timezone.utc), None
    if a.keep:
        try:
            with urllib.request.urlopen(a.keep, timeout=20) as r:
                data = json.load(r)
        except (OSError, ValueError):
            pass
    kept = fresh(data, now)
    if not kept:
        get = reader(*page_key())
        rows = read_rows(get)
        data = pack(rows, get("/program_source_registry?select=college,catalog_platform")[0], now.strftime("%Y-%m-%dT%H:%M:%SZ"))
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    with open(a.out, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    print("%s %d programs (%d with counts) at %d colleges, as of %s, %d KB" % (
        "kept" if kept else "listed", data["n"], data["counted"], len(data["colleges"]), data["at"], os.path.getsize(a.out) // 1024))
    return 0


if __name__ == "__main__":
    sys.exit(main())
