#!/usr/bin/env python3
"""File the college logos My CPL Stories shows, from each college's MAP CPL landing page.

Sam, 2026-12-13: "the college logos are on the map cpl landing pages". The stories tab (cpl_stories.js) reads a
college's logo from stories/logos/<slug>.<png|jpg|webp|svg> in the private cpl-library bucket. This script fetches
each logo named in kb/stories/logo_sources.json from the MAP platform host and files it there. The agent sandbox
cannot reach that host or Supabase Storage; the story-logos workflow runs it on a runner.

Add-only: a slug that already has a logo under any of the four extensions is skipped, so a logo a teammate filed by
hand in the tab always wins, and the upload sends x-upsert false. A GIF or any other type the tab cannot read is
converted to PNG. Every filed path is printed in the receipt; the undo is deleting those objects.

    python3 scripts/story_logos_file.py            # dry run: fetch, convert, print the plan
    python3 scripts/story_logos_file.py --write    # file the logos (needs SUPABASE_SERVICE_KEY)
"""
import io
import json
import os
import sys
import unicodedata
import re
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCES = ROOT / "kb" / "stories" / "logo_sources.json"
RECEIPTS = ROOT / "kb" / "receipts" / "story_logos"
URL = os.environ.get("SUPABASE_URL", "https://hvuwhnbuahrtptokpqfh.supabase.co").rstrip("/")
BUCKET = "cpl-library"
EXTS = ("png", "jpg", "webp", "svg")
KEEP = {"image/png": "png", "image/jpeg": "jpg", "image/webp": "webp"}


# ── pure ──────────────────────────────────────────────────────────────────────
def logo_slug(college):
    """The file name the tab looks for. Mirrors logoSlug() and fold() in cpl_stories.js."""
    x = unicodedata.normalize("NFD", str(college or ""))
    x = "".join(c for c in x if not unicodedata.combining(c))
    x = re.sub(r"\s+", " ", x.lower()).strip()
    return re.sub(r"[^a-z0-9]+", "-", x).strip("-")


def sniff(data):
    """The image type from its first bytes, never from the file name."""
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"
    if data[:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    if data[:6] in (b"GIF87a", b"GIF89a"):
        return "image/gif"
    return "application/octet-stream"


def source_url(host, path):
    return host.rstrip("/") + urllib.parse.quote(path)


# ── io ────────────────────────────────────────────────────────────────────────
def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "cpl-story-logos"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def to_png(data):
    from PIL import Image  # installed by the workflow
    im = Image.open(io.BytesIO(data))
    im.seek(0)
    out = io.BytesIO()
    im.convert("RGBA").save(out, format="PNG")
    return out.getvalue()


def storage(method, path, key, body=None, ctype=None, upsert=False):
    h = {"Authorization": "Bearer " + key, "apikey": key}
    if ctype:
        h["Content-Type"] = ctype
        h["x-upsert"] = "true" if upsert else "false"
    req = urllib.request.Request(URL + "/storage/v1/object/" + path, data=body, headers=h, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code


def has_logo(slug, key):
    for ext in EXTS:
        # /object/info answers with the object's metadata, never its bytes (COBIx on #4696).
        if storage("GET", "info/%s/stories/logos/%s.%s" % (BUCKET, slug, ext), key) == 200:
            return ext
    return None


def main(argv):
    write = "--write" in argv
    key = os.environ.get("SUPABASE_SERVICE_KEY", "")
    if write and not key:
        sys.exit("SUPABASE_SERVICE_KEY is not set")
    src = json.loads(SOURCES.read_text())
    host = src["_source_host"]
    result = {"at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "write": write,
              "filed": [], "skipped": [], "failed": [], "not_filed": src.get("_not_filed", {})}
    for row in src["logos"]:
        slug = logo_slug(row["college"])
        try:
            data = fetch(source_url(host, row["logo_url"]))
        except Exception as e:  # noqa: BLE001 — every failure is counted and printed
            result["failed"].append({"college": row["college"], "reason": "fetch: %s" % e})
            continue
        kind = sniff(data)
        converted = kind not in KEEP
        if converted:
            try:
                data, kind = to_png(data), "image/png"
            except Exception as e:  # noqa: BLE001
                result["failed"].append({"college": row["college"], "reason": "convert %s: %s" % (sniff(data), e)})
                continue
        path = "stories/logos/%s.%s" % (slug, KEEP[kind])
        entry = {"college": row["college"], "path": path, "bytes": len(data), "converted_to_png": converted}
        if not write:
            result["filed"].append(dict(entry, dry_run=True))
            continue
        have = has_logo(slug, key)
        if have:
            result["skipped"].append(dict(entry, reason="a logo is already filed as %s" % have))
            continue
        status = storage("POST", "%s/%s" % (BUCKET, path), key, body=data, ctype=kind)
        if status in (200, 201):
            result["filed"].append(entry)
        else:
            result["failed"].append(dict(entry, reason="upload answered %s" % status))
    if write:
        result["undo"] = "delete these objects from the cpl-library bucket: " + ", ".join(
            e["path"] for e in result["filed"]) if result["filed"] else "nothing was filed"
        RECEIPTS.mkdir(parents=True, exist_ok=True)
        # One file per run, so a second run on the same day never overwrites the first's undo list (COBIx on #4696).
        run = os.environ.get("GITHUB_RUN_ID") or result["at"][11:19].replace(":", "")
        (RECEIPTS / ("%s_%s.json" % (result["at"][:10], run))).write_text(json.dumps(result, indent=1) + "\n")
    print(json.dumps(result, indent=1))
    print("filed %d, skipped %d, failed %d, not filed by design %d" % (
        len(result["filed"]), len(result["skipped"]), len(result["failed"]), len(result["not_filed"])))
    return 1 if result["failed"] else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
