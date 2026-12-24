#!/usr/bin/env python3
"""Move dated run output out of the tree into the private bucket; the newest few stay where they are read.

WHY (S874, issue #3476). On 2026-12-24 the tree was 1,962 MB of its 2,000 MB limit, and past the limit the size
guard fails every pull request. Two folders held dated output a newer run replaces:

  unclassified_fold  kb/unclassified_fold/<date>/report.json, written by the nightly fold (kb/_fold_unclassified.py):
                     159 reports, 79 MB, about 1.2 MB more a day. Its readers take the NEWEST report
                     (_build_commons_status.py, _sweep_exhibit_titles.py, fold_held() in _cer_procedures.py), so the
                     newest KEEP stay. applied.json (small, and read as a set by a test) and retires.json (the
                     append-only ledger) are never touched.
  regional_cpl       kb/regional_cpl_out/<date>-<slug>/crosswalk.json, the receipts behind
                     regional_cpl_opportunity_*.js: 14 files, 93 MB. No code opens one on its own; a person passes a path to
                     kb/_emit_regional_opps_data.py. None stays.

Each file is stored gzipped in cpl-receipts through kb/_receipt_store.py and named in kb/receipts/index/ by its folder
(unclassified_fold_2026-10-17.json, regional_cpl_2026-09-30-bay28.json). A runner gets one back with
`python3 kb/_receipt_store.py fetch NAME`; a session dispatches step=fetch for a regional crosswalk (PUBLIC_SAFE) and
reads a fold report from git history.

A FILE LEAVES THE TREE ONLY AFTER the bucket reads back bytes that unpack to its sha256 and its entry names its git
blob. One that fails any step stays, and the log says why. A name the bucket already holds with other bytes and no
entry (a run stored it, its commit never reached main) is stored beside that object; an entry naming other bytes is
left for a person.

IT NEVER FAILS THE DAILY RUN: without --strict it exits 0. The limits are the row audit prune's (one try a call, a
deadline), and so is its bucket client.

Usage:
  python3 kb/_dated_output_prune.py [--kind K ...] [--dry-run] [--max-store N] [--budget-seconds S] [--strict]
Guard: tests/dated_output_prune_test.py; the removals are gated by tests/receipt_move_gate_test.py.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import sys
import tempfile
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import _receipt_store as RS  # noqa: E402
import _row_audit_prune as RP  # noqa: E402

DAY = r"\d{4}-\d{2}-\d{2}"
# kind -> (folder under kb/, the subfolder's name, the one file in it that moves, how many of the newest stay)
SOURCES = {
    "unclassified_fold": ("unclassified_fold", re.compile(r"^(%s)$" % DAY), "report.json", 3),
    "regional_cpl": ("regional_cpl_out", re.compile(r"^(%s)-[0-9a-z-]+$" % DAY), "crosswalk.json", 0),
}
LOG_STAYED = 20


def store_name(kind: str, sub: str) -> str:
    return "%s_%s.json" % (kind, sub)


def candidates(kind: str, root: str = HERE) -> list[dict]:
    """The files of `kind` past the newest KEEP, oldest first: [{path, name, built}]. A subfolder without the
    file does not count toward KEEP."""
    folder, sub_re, fname, keep = SOURCES[kind]
    base = os.path.join(root, folder)
    if not os.path.isdir(base):
        return []
    subs = sorted(d for d in os.listdir(base) if sub_re.match(d) and os.path.isfile(os.path.join(base, d, fname)))
    subs = subs[:-keep] if keep else subs
    return [{"path": os.path.join(base, d, fname), "name": store_name(kind, d), "built": sub_re.match(d).group(1)}
            for d in subs]


def _rows(raw: bytes) -> int:
    """The items in the file's top-level lists, a rough count for the entry; 0 when it does not parse."""
    try:
        return sum(len(v) for v in json.loads(raw.decode("utf-8")).values() if isinstance(v, list))
    except Exception:
        return 0


def prune(kinds=None, *, root: str = HERE, storage=None, index_path: str | None = None, max_store: int | None = None,
          run: str | None = None, log=print) -> dict:
    """Store and remove. Returns {"removed": [names], "stayed": {name: reason}}. Never raises for one file."""
    out = {"removed": [], "stayed": {}}
    items = [dict(it, kind=k) for k in (kinds or SOURCES) for it in candidates(k, root)]
    tmp = tempfile.mkdtemp(prefix="dated_output_")
    stored = 0
    try:
        for it in items:
            name, path = it["name"], it["path"]
            try:
                if storage is None:
                    out["stayed"][name] = "no SUPABASE_SERVICE_KEY, so no upload"
                    continue
                with open(path, "rb") as fh:
                    raw = fh.read()
                blob, sha = RS.git_blob(raw), RS.sha256_bytes(raw)
                if RS.read_entry(name, index_path) is None:
                    if max_store is not None and stored >= max_store:
                        out["stayed"][name] = "this run's upload limit (%d) is reached" % max_store
                        continue
                    stored += 1
                    copy = os.path.join(tmp, name)
                    shutil.copyfile(path, copy)
                    try:
                        RS.store_file(copy, kind=it["kind"], build=None, built=it["built"], rows=_rows(raw),
                                      storage=storage, run=run, index_path=index_path, repo_blob=blob,
                                      gzip_store=True, supersede=True, log=lambda *_: None)
                    finally:
                        os.remove(copy)
                why = RS._holds(RS.read_entry(name, index_path) or {}, storage, blob, sha)
                if why:
                    out["stayed"][name] = why
                    continue
                os.remove(path)
                if not os.listdir(os.path.dirname(path)):
                    os.rmdir(os.path.dirname(path))
                out["removed"].append(name)
            except (SystemExit, Exception) as exc:
                out["stayed"][name] = RS._first(exc)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    log("dated output: %d removed from the tree (each read back with its sha256), %d stayed"
        % (len(out["removed"]), len(out["stayed"])))
    for name, why in sorted(out["stayed"].items())[:LOG_STAYED]:
        log("  stays: %s: %s" % (name, why))
    if len(out["stayed"]) > LOG_STAYED:
        log("  and %d more stay" % (len(out["stayed"]) - LOG_STAYED))
    return out


def tracked(listing: str) -> list[dict]:
    """The movable files in `git ls-tree -r [-l] <tree>` output, for the gate: [{path, name, kind, blob}]."""
    out = []
    for line in listing.splitlines():
        meta, _, path = line.partition("\t")
        parts, bits = meta.split(), path.split("/")
        if len(parts) < 3 or parts[1] != "blob" or len(bits) != 4 or bits[0] != "kb":
            continue
        for kind, (folder, sub_re, fname, _keep) in SOURCES.items():
            if bits[1] == folder and bits[3] == fname and sub_re.match(bits[2]):
                out.append({"path": path, "name": store_name(kind, bits[2]), "kind": kind, "blob": parts[2]})
    return out


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--kind", action="append", choices=sorted(SOURCES), help="this kind alone (repeatable)")
    ap.add_argument("--dry-run", action="store_true", help="count what would move; no network, nothing removed")
    ap.add_argument("--max-store", type=int, help="upload at most N files this run")
    ap.add_argument("--budget-seconds", type=float, help="start no bucket call after S seconds, one try a call")
    ap.add_argument("--strict", action="store_true", help="exit 1 when a file that should have gone stayed")
    ap.add_argument("--root", default=HERE, help=argparse.SUPPRESS)
    a = ap.parse_args(argv)
    if a.dry_run:
        for k in a.kind or SOURCES:
            items = candidates(k, a.root)
            print("%s: %d files would move, %.1f MB (the newest %d stay)"
                  % (k, len(items), sum(os.path.getsize(i["path"]) for i in items) / 1e6, SOURCES[k][3]))
        return 0
    try:
        key = os.environ.get("SUPABASE_SERVICE_KEY")
        storage = None
        if key and a.budget_seconds is not None:
            storage = RP.BoundedStorage(key, time.monotonic() + a.budget_seconds)
        elif key:
            storage = RS.Storage(key, opener=RP._opener)
        res = prune(a.kind, root=a.root, storage=storage, max_store=a.max_store, run=os.environ.get("GITHUB_RUN_ID"))
    except Exception as exc:
        print("dated output: %s; nothing more removed" % RS._first(exc))
        return 1 if a.strict else 0
    return 1 if a.strict and res["stayed"] else 0


if __name__ == "__main__":
    sys.exit(main())
