#!/usr/bin/env python3
"""The history rewrite's helpers (#3476 Part 5; Sam's go 2026-12-04, `d-repo-size-part5-history-rewrite-go-sam-2026-12-04`).
Run by .github/workflows/history-rewrite.yml on the runner; a session cannot reach the bucket.

  live-paths REPO                list the files at REPO's HEAD that .github/history_rewrite_paths.txt would remove;
                                 exit 1 when any is found (the rewrite may not delete a live file the site serves)
  store BUNDLE PREFIX            split BUNDLE into 40 MiB parts, gzip each, upload each to cpl-receipts/PREFIX/, then
                                 a manifest naming every part and the bundle's size and sha256
  verify BUNDLE PREFIX           read the manifest and every part back from the bucket, unpack each, and compare the
                                 joined bytes with BUNDLE by size and sha256 (streamed: nothing is written to disk);
                                 exit 1 on any difference
  fetch PREFIX OUT               the restore: rebuild the bundle at OUT from the bucket, checked by size and sha256

The bucket takes 50 MB an object and gzip, SQL, JSON or text only
(kb/migrations/2026-11-18_s680_cpl_receipts_bucket.sql), so a multi-GB bundle goes up as gzipped parts. The upload
and read-back use Storage from kb/_receipt_store.py, the one client for the bucket.
"""
import argparse
import fnmatch
import gzip
import hashlib
import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATHS_FILE = os.path.join(ROOT, ".github", "history_rewrite_paths.txt")
PART = 40 * 1024 * 1024


def rules(path=PATHS_FILE):
    """filter-repo's --paths-from-file lines: `glob:PATTERN` (fnmatch, `*` crosses `/`) or a literal path."""
    out = []
    for ln in open(path, encoding="utf-8").read().splitlines():
        ln = ln.strip()
        if ln:
            out.append(("glob", ln[5:]) if ln.startswith("glob:") else ("literal", ln.rstrip("/")))
    return out


def matches(path, rs):
    for kind, pat in rs:
        if kind == "glob" and fnmatch.fnmatchcase(path, pat):
            return True
        if kind == "literal" and (path == pat or path.startswith(pat + "/")):
            return True
    return False


def live_paths(repo, rs=None):
    rs = rs if rs is not None else rules()
    names = subprocess.run(["git", "-C", repo, "ls-tree", "-r", "--name-only", "-z", "HEAD"], check=True,
                           capture_output=True).stdout.decode("utf-8", "surrogateescape").split("\0")
    return sorted(n for n in names if n and matches(n, rs))


def _storage():
    sys.path.insert(0, os.path.join(ROOT, "kb"))
    from _receipt_store import Storage  # the one bucket client
    key = os.environ.get("SUPABASE_SERVICE_KEY")
    if not key:
        raise SystemExit("SUPABASE_SERVICE_KEY is not set; only the runner reaches the bucket.")
    return Storage(key)


def store(bundle, prefix, storage, log=print):
    name = os.path.basename(bundle)
    whole, parts, n = hashlib.sha256(), [], 0
    with open(bundle, "rb") as f:
        while True:
            raw = f.read(PART)
            if not raw:
                break
            n += 1
            whole.update(raw)
            gz = gzip.compress(raw, compresslevel=1, mtime=0)
            obj = "%s/%s.part-%04d.gz" % (prefix, name, n)
            how = storage.put(obj, gz)
            parts.append({"object": obj, "bytes": len(raw), "sha256": hashlib.sha256(raw).hexdigest(),
                          "stored_bytes": len(gz), "stored_sha256": hashlib.sha256(gz).hexdigest(), "put": how})
            log("part %d: %s, %d bytes (%s)" % (n, obj, len(raw), how))
    manifest = {"bundle": name, "bytes": os.path.getsize(bundle), "sha256": whole.hexdigest(), "parts": parts,
                "run": os.environ.get("GITHUB_RUN_ID")}
    storage.put("%s/manifest.json" % prefix, json.dumps(manifest, indent=1).encode("utf-8"))
    log("stored %s: %d bytes in %d parts, sha256 %s" % (name, manifest["bytes"], n, manifest["sha256"]))
    return manifest


def _read_back(prefix, storage, sink=None):
    """Read the manifest and every part back; each part's unpacked bytes must hold its own sha256.
    Returns (manifest, joined bytes count, joined sha256)."""
    manifest = json.loads(storage.get("%s/manifest.json" % prefix))
    whole, total = hashlib.sha256(), 0
    for p in manifest["parts"]:
        raw = gzip.decompress(storage.get(p["object"]))
        if len(raw) != p["bytes"] or hashlib.sha256(raw).hexdigest() != p["sha256"]:
            raise SystemExit("REFUSING: %s reads back with other bytes than were stored" % p["object"])
        whole.update(raw)
        total += len(raw)
        if sink:
            sink.write(raw)
    return manifest, total, whole.hexdigest()


def verify(bundle, prefix, storage, log=print):
    size = os.path.getsize(bundle)
    h = hashlib.sha256()
    with open(bundle, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    manifest, total, sha = _read_back(prefix, storage)
    ok = total == size == manifest["bytes"] and sha == h.hexdigest() == manifest["sha256"]
    log("local bundle: %d bytes, sha256 %s" % (size, h.hexdigest()))
    log("read back:    %d bytes, sha256 %s (%d parts)" % (total, sha, len(manifest["parts"])))
    log("BACKUP VERIFIED" if ok else "BACKUP DOES NOT MATCH")
    return ok


def fetch(prefix, out, storage, log=print):
    with open(out, "wb") as f:
        manifest, total, sha = _read_back(prefix, storage, sink=f)
    ok = total == manifest["bytes"] and sha == manifest["sha256"]
    log("%s: %d bytes, sha256 %s, %s" % (out, total, sha, "matches the manifest" if ok else "DOES NOT MATCH"))
    return ok


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    lp = sub.add_parser("live-paths")
    lp.add_argument("repo")
    for c in ("store", "verify"):
        p = sub.add_parser(c)
        p.add_argument("bundle")
        p.add_argument("prefix")
    fp = sub.add_parser("fetch")
    fp.add_argument("prefix")
    fp.add_argument("out")
    a = ap.parse_args(argv)
    if a.cmd == "live-paths":
        live = live_paths(a.repo)
        for p in live:
            print(p)
        print("%d file(s) at HEAD match the rewrite's paths" % len(live))
        return 1 if live else 0
    st = _storage()
    if a.cmd == "store":
        store(a.bundle, a.prefix, st)
        return 0
    if a.cmd == "verify":
        return 0 if verify(a.bundle, a.prefix, st) else 1
    return 0 if fetch(a.prefix, a.out, st) else 1


if __name__ == "__main__":
    sys.exit(main())
