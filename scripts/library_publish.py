#!/usr/bin/env python3
"""Publish the Library drafts a person approved on their card (library-publish.yml).

Sam, 2026-11-05 (SkyBarnard, in session): "Build it", on revising a visual from the Library
card without a session. library-revise-draft drafts a revision of a piece's public page into
cpl_library_drafts and sets regen.ready_at and regen.draft_id on the record. When a person
presses Replace the public copy (regen.approved_at), or asked for it at once when requesting
(regen.publish == "replace"), this script, in the workflow's scheduled run:

  --write    reads every such record and its draft with the service key, writes the draft to
             library/<slug>/index.html, and writes a receipt per piece under
             kb/receipts/library_publish/ holding the record's before-values and the update
             it will make (Rule 10 a2). The workflow commits the pages and receipts to main.
  --finish   with the pushed commit: stamps each draft published, then moves each record
             (the new version Current, the one before it Replaced, Changes to make emptied,
             regen cleared), each a guarded update on the updated_at it read, so an edit made
             on the card since the read wins and the record is left for the next run.

It also removes the public page of a piece a person deleted on its card (Sam, 2026-12-13: "delete should wipe it (the
same version) from the public library as well"): --write deletes library/<folder>/ for each record retired since
DELETE_SINCE whose url is that Pages folder and that no record still on the list shares, with a receipt under
kb/receipts/library_publish/removed/; the commit's git revert restores the page. Take off the Public Library removes
no page: the team record and its page stay for revision (Sam, same day).

A team-only piece ("Can it go in the Public Library?" reads No; Sam, 2026-12-13) gets no Pages copy at all: it is
skipped, named and counted (team_only, skipped_count), since a Pages address is open to anyone who has it.

It writes no other file and no other table. A record whose page is not a Pages copy, or whose
draft is missing, is skipped and named. A NEW piece (regen.new_piece, drafted on its card from the
starter page; Sam, 2026-11-10) has no copy yet: --write makes library/<slug>/ for it, and the update
makes it Version 1, filed on the web at its Pages address, a Requested record moving to Draft. Test: tests/library_publish_test.py.

    SUPABASE_SERVICE_KEY=... python3 scripts/library_publish.py --write
    SUPABASE_SERVICE_KEY=... python3 scripts/library_publish.py --finish --commit <sha>
"""
import argparse
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
URL = os.environ.get("SUPABASE_URL", "https://hvuwhnbuahrtptokpqfh.supabase.co").rstrip("/")
PAGES = "https://cpl-initiative.github.io/cpl-project-tracker/library/"
RECEIPTS = ROOT / "kb" / "receipts" / "library_publish"
SLUG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
BOT = "library-publish@bot"
REMOVED = RECEIPTS / "removed"
# Delete on the card began removing pages on this date; a record retired before it keeps its page (a retired duplicate
# can share a live page's folder, and pages retired earlier may still be linked from elsewhere).
DELETE_SINCE = "2026-12-14T00:00:00+00:00"


# ── pure ──────────────────────────────────────────────────────────────────────
def due(record):
    """A record whose approved draft from the card waits to be published."""
    g = record.get("regen") if isinstance(record.get("regen"), dict) else None
    if not g or not g.get("draft_id") or not g.get("ready_at"):
        return False
    return bool(g.get("approved_at")) or g.get("publish") == "replace"


def folder(record):
    """The folder under library/ that holds the record's public copy. Pure.

    Its url's folder when the url is a Library Pages address (the absolute address under PAGES, /library/<folder>/ or
    library/<folder>/...), else its slug (#4456: the ELL record's slug ends -mw9tepdk, and its page lives at
    library/ell-healthcare-pathways-cpl-starting-points/). Mirrors pagesFolder() in library.js and pageFolderFor() in
    chatbox/supabase/functions/library-revise-draft/page_url.mjs, so the page the card drafts from is the page this
    run replaces. A new piece has no url yet and is made at library/<slug>/.
    """
    u = str(record.get("url") or "").strip()
    rest = None
    if u.startswith(PAGES):
        rest = u[len(PAGES):]
    else:
        m = re.match(r"^/?library/(.*)$", u)
        if m:
            rest = m.group(1)
    if rest is not None:
        f = re.split(r"[/?#]", rest, maxsplit=1)[0]
        if SLUG.match(f):
            return f
    return record.get("slug") or ""


def pages_folder(record):
    """The Library folder named by the record's url, or None when its url is not a Library Pages address. Pure."""
    u = str(record.get("url") or "").strip()
    rest = u[len(PAGES):] if u.startswith(PAGES) else (re.match(r"^/?library/(.*)$", u) or [None, None])[1]
    if rest is None:
        return None
    f = re.split(r"[/?#]", rest, maxsplit=1)[0]
    return f if SLUG.match(f) else None


def removable(deleted, live, since=DELETE_SINCE):
    """The page folders to remove for deleted pieces. Pure.

    A record qualifies when it was retired at or after `since` and its url is a Library Pages folder; a folder any live
    record (retired_at null) also points at is kept, so a page still on the list never goes. Returns sorted
    (slug, folder) pairs, one per folder.
    """
    keep = {pages_folder(r) for r in live} - {None}
    out = {}
    for r in deleted:
        when = str(r.get("retired_at") or "")
        f = pages_folder(r)
        if not when or not f or f in keep:
            continue
        try:
            if datetime.fromisoformat(when.replace("Z", "+00:00")) < datetime.fromisoformat(since):
                continue
        except ValueError:
            continue
        out.setdefault(f, r.get("slug") or f)
    return sorted((slug, f) for f, slug in out.items())


# The team-only lock (Sam, 2026-12-13, on the Team Library mock; docs/reference/lanes/library.md): "Can it go in the
# Public Library?" is asked at Start, and No hides both publish buttons and the server refuses. Both buttons put the
# page at library/<folder>/ on GitHub Pages, which anyone with the address can open, so this run writes no Pages copy
# of a piece whose answer is No: it skips the piece, names it and says why. The database refuses a listing or a
# publish_target of 'public' for it (cpl_library_team_only_trg). A missing value reads Yes, as existing pieces do.
LOCK_COLS = "public_allowed,public_allowed_by,public_allowed_at"


def team_only(record):
    """True when the record's answer to "Can it go in the Public Library?" is No. Pure."""
    return (record or {}).get("public_allowed") is False


def team_only_reason(record):
    """The skip line for a team-only piece. Pure."""
    who = ", ".join(str(x) for x in ((record or {}).get("public_allowed_by"), (record or {}).get("public_allowed_at")) if x)
    return ("%s: team-only (\"Can it go in the Public Library?\" reads No%s), so no Pages copy is written; "
            "its draft stays on its card" % ((record or {}).get("slug"), ", set by " + who if who else ""))


def next_version(record):
    v = str(record.get("version") or "").strip()
    return int(v) + 1 if v.isdigit() else None


# Fix 3 (Sam, 2026-11-05: "build fixes 1-3"): a draft the card's model made edits the page, never the script
# that builds it, so publishing one leaves that script behind the public copy. The version it makes carries
# source_behind, and the card's Needs attention counts it until a version built from the source replaces it.
SCRIPT = re.compile(r"\.py\b|\.mjs\b|\.js\b|build")


def source_behind(record, draft):
    """True when the model drafted the page and the record names a script that rebuilds it. Pure.
    scripts/library_page.py only copies a page to Pages, so naming it alone is no build script."""
    rb = re.sub(r"\S*library_page\.py", "", str(record.get("rebuild_from") or ""))
    return bool(draft.get("model")) and bool(SCRIPT.search(rb))


# The second gate on a new piece's page (COBIx on #3077): the drafter's allowlist (new_page.mjs mainProblems), run
# again on the stored draft before --write, so a draft altered after the drafter checked it is still refused. Pure.
# The quiz (Sam, 2026-12-13) adds fieldset, legend, label, a radio input, details and summary (new_page.mjs).
ALLOWED_TAGS = {"main", "div", "section", "h1", "h2", "h3", "h4", "p", "ol", "ul", "li", "a", "strong", "em", "span",
                "br", "b", "i", "fieldset", "legend", "label", "input", "details", "summary"}
VOID_TAGS = {"br", "input"}
_TAG = re.compile(r"^<(/?)([a-z][a-z0-9]*)((?:\s[^<>]*)?)>$")
_ATTR = re.compile(r'\s+([a-zA-Z][a-zA-Z0-9-]*)\s*=\s*"([^"<>]*)"')


def _decode(v):
    import html as _h
    return re.sub(r"[\x00-\x20\x7f-\x9f]", "", _h.unescape(v))


def main_problems(page):
    """What a new piece's <main> carries outside the allowlist; [] when it is clean. Pure."""
    m = re.search(r'<main\b[^>]*\bid="main"[^>]*>[\s\S]*</main>', page or "")
    if not m:
        return ['no <main id="main">']
    body, out, stack, i = m.group(0), [], [], 0
    while i < len(body):
        lt = body.find("<", i)
        if ">" in body[i:lt if lt >= 0 else len(body)]:
            out.append("a stray >"); break
        if lt < 0:
            break
        gt = body.find(">", lt)
        if gt < 0:
            out.append("an unclosed tag"); break
        tag, i = body[lt:gt + 1], gt + 1
        t = _TAG.match(tag)
        if not t:
            out.append("markup that is not a plain tag"); continue
        close, name, attrs = t.group(1), t.group(2), t.group(3)
        if name not in ALLOWED_TAGS:
            out.append("the tag <%s>" % name); continue
        if close:
            if attrs.strip():
                out.append("a closing tag with attributes")
            if (stack.pop() if stack else None) != name:
                out.append("tags that do not nest")
            continue
        rest = re.sub(r"\s*/?\s*$", "", attrs)
        pos = 0
        while pos < len(rest):
            a = _ATTR.match(rest, pos)
            if not a:
                out.append("an attribute that is not name=\"value\""); break
            pos = a.end()
            an, av = a.group(1).lower(), a.group(2)
            if an in ("class", "id"):
                if not re.match(r"^[A-Za-z0-9 _-]*$", av):
                    out.append("an odd %s" % an)
            elif re.match(r"^aria-[a-z]+$", an):
                pass
            elif an == "href" and name == "a":
                if not re.match(r"^(https://|mailto:|#[A-Za-z][A-Za-z0-9_-]*\Z)", _decode(av), re.I):
                    out.append("a link that is not https:, mailto: or a #heading on the page")
            elif an == "target" and name == "a":
                if av != "_blank":
                    out.append("a target other than _blank")
            elif an == "rel" and name == "a":
                if not re.match(r"^[a-z ]+$", av):
                    out.append("an odd rel")
            elif an == "type" and name == "input":
                if av != "radio":
                    out.append("an input that is not a radio button")
            elif an in ("name", "value") and name == "input":
                if not re.match(r"^[A-Za-z0-9_-]{1,40}$", av):
                    out.append("an odd input %s" % an)
            else:
                out.append("the attribute %s" % an)
        if name == "input" and not re.search(r'\stype="radio"', attrs):
            out.append("an input that is not a radio button")
        if name not in VOID_TAGS and not attrs.rstrip().endswith("/"):
            stack.append(name)
    if stack:
        out.append("tags left open")
    return sorted(set(out))


# A revision may not add risky markup (COBIx on #3077): the same count as apply_edits.mjs riskCounts, run on the draft
# against the page it replaces, before --write. Pure.
_RISKS = {
    "a script": r"<script\b",
    "an event handler": r"[\s/\"']on[a-z]+\s*=",
    "a frame, object, embed, form, meta, base, link, style, svg or math element":
        r"<(iframe|frame|object|embed|form|meta|base|link|style|svg|math|template)\b",
    "a srcdoc or style attribute": r"[\s/\"'](srcdoc|style)\s*=",
    "a CSS url(, @import, image-set(, src(, @font-face, escape or entity in a style":
        r"url\s*\(|@import\b|image-set\s*\(|\bsrc\s*\(|@font-face\b|\\|style\s*=\s*\"[^\"]*&",
}


def risk_counts(page):
    s, out = page or "", {}
    for k, rx in _RISKS.items():
        out[k] = len(re.findall(rx, s, re.I))
    bad = 0
    for m in re.finditer(r"(href|src|action|formaction|xlink:href)\s*=\s*(\"[^\"]*\"|'[^']*'|[^\s>]+)", s, re.I):
        v = m.group(2).strip("\"'")
        if re.match(r"^(javascript|data|vbscript):", _decode(v), re.I):
            bad += 1
    out["a javascript:, data: or vbscript: address"] = bad
    return out


_PIECES = [
    r"<script\b[\s\S]*?(?:</script\s*>|$)",
    r"<(?:iframe|frame|object|embed|form|meta|base|link|svg|math|template)\b[^>]*>",
    r"[\s/\"']on[a-z]+\s*=\s*(?:\"[^\"]*\"|'[^']*'|[^\s>]+)",
    r"[\s/\"'](?:src|srcdoc|action|formaction|xlink:href)\s*=\s*(?:\"[^\"]*\"|'[^']*'|[^\s>]+)",
]


def frozen_pieces(page):
    """The page's executable parts, as apply_edits.mjs frozenPieces finds them. Pure."""
    out = []
    for rx in _PIECES:
        out += [re.sub(r"^[\s/\"']", "", m.group(0)) for m in re.finditer(rx, page or "", re.I)]
    return out


def new_pieces(before, after):
    from collections import Counter
    have = Counter(frozen_pieces(before))
    out = []
    for p in frozen_pieces(after):
        if have[p]:
            have[p] -= 1
        else:
            out.append(p)
    return out


def added_risks(before, after):
    b, a = risk_counts(before), risk_counts(after)
    out = [k for k in a if a[k] > b.get(k, 0)]
    if new_pieces(before, after) and not out:
        out.append("a change to a script, handler or source the page already had (a session makes that change: Copy the request)")
    return out


# ── Pictures (Sam, 2026-11-11) ────────────────────────────────────────────────
# A page may carry one kind of figure: the fixed form pictures.mjs builds from a row of cpl_library_pictures. Its
# address is a file beside the page (img/<n>.webp or .png), which this script writes from the row when it publishes.
# The checks above run on the page with those figures taken out, so any other image or source is still refused.
FIGURE = re.compile(r'<figure class="shot"><a href="img/(\d{1,2})\.(webp|png)" target="_blank" rel="noopener">'
                    r'<img src="img/\1\.\2" alt="([^"<>]*)" width="\d{1,5}" height="\d{1,5}" loading="lazy"></a></figure>')
_EXT = {"image/webp": "webp", "image/png": "png"}
MAX_PICTURE_BYTES = 1_100_000


# ── The contents list (Sam, 2026-12-14) ───────────────────────────────────────
# A long piece carries one kind of <nav>: the fixed form contents.mjs builds from the piece's own h2 headings after
# the drafter's allowlist has passed the model's <main> (a heading, and one list of links to #headings on the page).
# The allowlist runs on the page with that list taken out, as it does for the figures, so any other <nav>, a list
# with an attribute or a tag added, or a link that leaves the page is still refused. Until 2026-12-19 it was not taken
# out, and every long new piece was refused for "the tag <nav>" (Module 4.1, approved 2026-12-14).
CONTENTS = re.compile(r'<nav class="cpl-contents" aria-labelledby="cpl-contents-h"><h2 id="cpl-contents-h">Contents</h2>'
                      r'<ul class="cpl-contents-list">(?:<li><a href="#[A-Za-z][A-Za-z0-9_-]*">[^<>]*</a></li>)+</ul></nav>')


def strip_contents(page):
    return CONTENTS.sub("", page or "")


def unstamp(page):
    """The page without the ?v=<hash> stamps GitHub Pages adds to local scripts and styles (apply_edits.mjs unstamp).
    A draft made from a page read off Pages could carry one; the repo's file never does. Pure."""
    return re.sub(r"(\.(?:js|mjs|css))\?v=[0-9a-f]{6,16}(?=[\"'])", r"\1", page or "")


def strip_figures(page):
    return FIGURE.sub("", page or "")


def picture_bytes(row):
    """The row's picture as bytes, or None when it is not the WebP or PNG it says it is. Pure."""
    import base64
    import binascii
    try:
        b = base64.b64decode(row.get("data") or "", validate=True)
    except (binascii.Error, ValueError):
        return None
    if not b or len(b) > MAX_PICTURE_BYTES:
        return None
    if row.get("mime") == "image/webp":
        return b if b[:4] == b"RIFF" and b[8:12] == b"WEBP" else None
    if row.get("mime") == "image/png":
        return b if b[:8] == b"\x89PNG\r\n\x1a\n" else None
    return None


def place_pictures(page, pictures):
    """The page with each figure matched to its row, and the files to write beside it. A figure whose picture was
    left out, is missing, or is not the type the figure names is dropped. -> (page, {"img/3.webp": bytes}). Pure."""
    by_n = {int(p["n"]): p for p in (pictures or []) if isinstance(p, dict) and not p.get("left_out")}
    files = {}

    def one(m):
        n, ext = int(m.group(1)), m.group(2)
        p = by_n.get(n)
        if not p or _EXT.get(p.get("mime")) != ext:
            return ""
        b = picture_bytes(p)
        if b is None:
            return ""
        files[f"img/{n}.{ext}"] = b
        w, h = int(p.get("width") or 0), int(p.get("height") or 0)
        if not (0 < w < 100000 and 0 < h < 100000):
            return m.group(0)
        return (f'<figure class="shot"><a href="img/{n}.{ext}" target="_blank" rel="noopener">'
                f'<img src="img/{n}.{ext}" alt="{m.group(3)}" width="{w}" height="{h}" loading="lazy"></a></figure>')

    return FIGURE.sub(one, page or ""), files


# A picture's size on the page (Sam, 2026-12-12, ask (d), then "build it" in S797): the row's shown_pct (25, 50, 75 or
# 100; null reads as 100) is a percent of the size the picture shows at by default, its own pixels capped at 760 wide
# and 560 tall (PICTURE_CSS in pictures.mjs). library.js shownWidth holds the same sum. The size lives on the row, so
# the figure stays the one fixed form: this script writes one rule per sized picture into a block of the page's first
# style element, keyed by the figure's address, and rebuilds that block at every publish.
SIZES_START = "/* library picture sizes */"
SIZES_END = "/* end library picture sizes */"
_SIZES_BLOCK = re.compile(re.escape(SIZES_START) + r"[\s\S]*?" + re.escape(SIZES_END) + r"\n?")


def shown_width(row):
    """The width in pixels a picture shows at, or None for its default size. Pure."""
    try:
        p = int(row.get("shown_pct")) if row.get("shown_pct") is not None else 100
        w, h = int(row.get("width") or 0), int(row.get("height") or 0)
    except (TypeError, ValueError):
        return None
    if p not in (25, 50, 75) or not (w > 0 and h > 0):
        return None
    base = min(w, 760, (w * 560) // h)
    return max(1, int(base * p / 100 + 0.5))


def size_pictures(page, pictures):
    """The page with its picture-size block rebuilt from the rows: one rule per placed, sized picture. Pure."""
    page = _SIZES_BLOCK.sub("", page or "")
    by_n = {int(p["n"]): p for p in (pictures or []) if isinstance(p, dict) and not p.get("left_out")}
    rules = []
    for m in FIGURE.finditer(page):
        n, ext = int(m.group(1)), m.group(2)
        w = shown_width(by_n.get(n) or {})
        if w:
            rules.append(f'.shot a[href="img/{n}.{ext}"] img{{width:{w}px;max-height:none}}')
    if not rules:
        return page
    at = re.search(r"</style>", page, re.I)
    if not at:
        return page
    block = SIZES_START + "\n" + "\n".join(rules) + "\n" + SIZES_END + "\n"
    return page[:at.start()] + block + page[at.start():]


def pictures_checked(record):
    """True when the approval says who looked at the pictures (COBIx on #3095: the card's tick box was the only
    gate). A draft carrying figures is published only with it. Pure."""
    g = record.get("regen") if isinstance(record.get("regen"), dict) else {}
    return bool(str(g.get("pictures_checked_by") or "").strip()) and bool(g.get("pictures_checked_at"))


def stale_pictures(folder, files):
    """Picture files in a page's img/ folder that the page being written no longer shows (COBIx on #3095: a picture
    left out after publishing stayed served at its address). -> the paths to delete."""
    img = folder / "img"
    if not img.is_dir():
        return []
    keep = {name.split("/", 1)[1] for name in files}
    return sorted(p for p in img.iterdir() if p.is_file() and re.match(r"^\d{1,2}\.(webp|png)$", p.name) and p.name not in keep)


def is_new_piece(record):
    g = record.get("regen") if isinstance(record.get("regen"), dict) else {}
    return bool(g.get("new_piece"))


def record_update(record, draft, today):
    """The update that makes the draft the record's current version. Pure."""
    g = record["regen"]
    n = 1 if is_new_piece(record) and not record.get("version") else next_version(record)
    label = f"Version {n}" if n else "Revised " + today
    versions = [dict(x) for x in (record.get("versions") or []) if isinstance(x, dict)]
    versions = [x for x in versions if not (x.get("label") == label and str(x.get("status", "")).startswith("Draft"))]
    for x in versions:
        if x.get("status") == "Current":
            x["status"] = "Replaced by " + (f"v{n}" if n else label)
    who = g.get("approved_by") or g.get("requested_by") or "the team"
    note = (draft.get("summary") or "Revised from the card.").strip()
    verb = "published the first public copy" if is_new_piece(record) else "replaced the public copy"
    entry = {"url": PAGES + folder(record) + "/", "date": today, "label": label,
             "status": f"Current: {note} Drafted from the card by {draft.get('made_by') or 'the team'} "
                       f"(draft {draft['id']}); {verb} on {who}'s approval."}
    if source_behind(record, draft):
        entry["source_behind"] = True
    versions.append(entry)
    out = {"versions": versions, "refresh_note": None, "regen": None, "updated_by": BOT,
           "url": PAGES + folder(record) + "/"}
    if n:
        out["version"] = str(n)
    if is_new_piece(record):
        out.update({"home": "web", "file_type": "html"})
        if record.get("status") in (None, "requested"):
            out["status"] = "draft"
        if not record.get("made_on"):
            out["made_on"] = today
    return out


def receipt(record, draft, update, today):
    keys = sorted(set(update) | {"updated_at"})
    return {"_about": "Library publish receipt (scripts/library_publish.py): the record's before-values and the update "
                      "--finish makes, guarded on updated_at; cpl_library_history also files the prior row. Roll back by "
                      "writing the before-values and reverting the page's commit.",
            "at": today, "slug": record["slug"], "record_id": record["id"], "draft_id": draft["id"],
            "page": f"library/{folder(record)}/index.html",
            "before": {k: record.get(k) for k in keys}, "update": update}


# ── I/O ───────────────────────────────────────────────────────────────────────
def api(path, method="GET", body=None, headers=None):
    key = os.environ.get("SUPABASE_SERVICE_KEY")
    if not key:
        sys.exit("Set SUPABASE_SERVICE_KEY (the service role key).")
    h = {"apikey": key, "Authorization": "Bearer " + key, "Content-Type": "application/json",
         "Prefer": "return=representation"}
    h.update(headers or {})
    req = urllib.request.Request(f"{URL}/rest/v1/{path}", method=method, headers=h,
                                 data=None if body is None else json.dumps(body).encode())
    with urllib.request.urlopen(req, timeout=60) as r:
        t = r.read().decode()
        return json.loads(t) if t else None


def write_phase(today):
    cols = "id,slug,title,url,version,versions,refresh_note,rebuild_from,regen,updated_at,status,made_on,home,file_type"
    rows, lock_note = read_due_rows(cols)
    done, skipped, team_only_skips = [], [], []
    for r in rows:
        if not due(r):
            continue
        if team_only(r):
            why = team_only_reason(r)
            skipped.append(why)
            team_only_skips.append(r.get("slug"))
            continue
        fo = folder(r)
        if not SLUG.match(fo or ""):
            skipped.append(f"{r.get('slug')}: not a Pages address")
            continue
        page = ROOT / "library" / fo / "index.html"
        if not page.exists() and not is_new_piece(r):
            skipped.append(f"{r.get('slug')}: no Pages copy at library/{fo}/")
            continue
        if page.exists() and is_new_piece(r) and not r.get("url"):
            skipped.append(f"{r['slug']}: a new piece whose folder library/{fo}/ already holds another page")
            continue
        did = urllib.parse.quote(r["regen"]["draft_id"])
        d = api(f"cpl_library_drafts?id=eq.{did}&library_id=eq.{r['id']}&select=id,slug,html,summary,made_by,model,published_at")
        if not d:
            skipped.append(f"{r['slug']}: draft {r['regen']['draft_id']} not found")
            continue
        d = d[0]
        d["html"] = unstamp(d.get("html") or "")
        files = {}
        if FIGURE.search(d.get("html") or ""):
            pics = api(f"cpl_library_pictures?library_id=eq.{r['id']}&select=n,mime,data,width,height,left_out,shown_pct") or []
            d["html"], files = place_pictures(d["html"], pics)
            d["html"] = size_pictures(d["html"], pics)
            if files and not pictures_checked(r):
                skipped.append(f"{r['slug']}: draft {d['id']} carries pictures and its approval does not say who checked them")
                continue
        if is_new_piece(r):
            bad = main_problems(strip_contents(strip_figures(d.get("html") or "")))
            if bad:
                skipped.append(f"{r['slug']}: draft {d['id']} refused, its page carries " + ", ".join(bad))
                continue
        else:
            bad = added_risks(strip_figures(page.read_text(encoding="utf-8")), strip_figures(d.get("html") or ""))
            if bad:
                skipped.append(f"{r['slug']}: draft {d['id']} refused, it adds " + ", ".join(bad))
                continue
        page.parent.mkdir(parents=True, exist_ok=True)
        # The new page carries Not yet certified until its own check passes (#3560 part 2): a footer copied from the
        # page it replaces never speaks for it. scripts/library_check.py writes the line from the check record.
        import library_check as lc
        import library_page as lp
        # A draft carries no Ask Sierra chip (COBI shows its own beside a draft; Sam, 2026-12-13): the published page
        # gets exactly one, and its look, here, after the checks above ran on the draft as stored.
        page.write_text(lc.stamp(lp.with_sierra(d["html"]), lc.footer_block(None, lc.DEFAULT_SETTINGS)), encoding="utf-8")
        for name, data in sorted(files.items()):
            out = page.parent / name
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_bytes(data)
        for old in stale_pictures(page.parent, files):
            old.unlink()
        up = record_update(r, d, today)
        RECEIPTS.mkdir(parents=True, exist_ok=True)
        (RECEIPTS / f"{today}-{r['slug']}.json").write_text(
            json.dumps(receipt(r, d, up, today), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        done.append(r["slug"])
    try:
        removed = remove_phase(today)
    except Exception as e:  # noqa: BLE001 — a failed removal read never undoes the publishes above (COBIx on #4741)
        skipped.append(f"remove phase: {type(e).__name__}: {e}")
        removed = []
    if lock_note:
        skipped.append(lock_note)
    print(json.dumps({"published": done, "skipped": skipped, "skipped_count": len(skipped),
                      "team_only": team_only_skips, "removed": [s for s, _ in removed],
                      "removed_folders": [f for _, f in removed]}))
    return 0


def read_due_rows(cols):
    """The records with a request on their card, with the team-only lock when the database has it. -> (rows, note).

    The lock's columns ride kb/migrations/2026-12-14_s808_library_team_only_lock.sql, applied from main after its PR
    merges. Until then PostgREST answers 400 for the unknown column; the run reads without it, where every piece reads
    Yes (the column's default), and says so in its output."""
    import urllib.error
    try:
        return api(f"cpl_library?select={cols},{LOCK_COLS}&regen=not.is.null&retired_at=is.null"), ""
    except urllib.error.HTTPError as e:
        if e.code != 400:
            raise
        rows = api(f"cpl_library?select={cols}&regen=not.is.null&retired_at=is.null")
        return rows, "team-only lock: the database has no public_allowed column yet, so every piece read Yes"


def remove_phase(today):
    """Delete the page folders of pieces deleted on their card, each with a receipt. The workflow stages the deletions."""
    import shutil
    since = urllib.parse.quote(DELETE_SINCE)
    deleted = api(f"cpl_library?select=id,slug,url,retired_at,updated_by&retired_at=gte.{since}") or []
    if not deleted:
        return []
    live = api("cpl_library?select=slug,url&retired_at=is.null&url=like.*library*") or []  # only Library-page urls
    gone = []
    for slug, f in removable(deleted, live):
        d = ROOT / "library" / f
        if not (d / "index.html").exists():
            continue
        files = sorted(str(p.relative_to(ROOT)) for p in d.rglob("*") if p.is_file())
        shutil.rmtree(d)
        REMOVED.mkdir(parents=True, exist_ok=True)
        rec = next((r for r in deleted if r.get("slug") == slug), {})
        (REMOVED / f"{today}-{slug}.json").write_text(json.dumps({
            "slug": slug, "folder": f"library/{f}/", "record_id": rec.get("id"), "retired_at": rec.get("retired_at"),
            "deleted_by": rec.get("updated_by"), "files_removed": files,
            "undo": "git revert the commit that removed them; the record comes back with the Library's history.",
        }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        gone.append((slug, f))
    return gone


def finish_phase(today, commit):
    if not re.match(r"^[0-9a-f]{7,40}$", commit or ""):
        sys.exit("--finish needs --commit <sha>")
    left, moved = [], []
    for p in sorted(RECEIPTS.glob(f"{today}-*.json")):
        rc = json.loads(p.read_text(encoding="utf-8"))
        api(f"cpl_library_drafts?id=eq.{rc['draft_id']}&published_at=is.null", "PATCH",
            {"published_at": datetime.now(timezone.utc).isoformat(), "published_commit": commit})
        guard = urllib.parse.quote(rc["before"]["updated_at"])
        got = api(f"cpl_library?id=eq.{rc['record_id']}&updated_at=eq.{guard}", "PATCH", rc["update"])
        if not got:
            left.append(rc["slug"])
        else:
            moved.append(rc["slug"])
    # moved: the pages the check run checks next (scripts/library_check.py --plan --finished).
    print(json.dumps({"finished": today, "left_for_next_run": left, "moved": moved}))
    return 0


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true")
    ap.add_argument("--finish", action="store_true")
    ap.add_argument("--commit")
    ap.add_argument("--date", default=datetime.now(timezone.utc).date().isoformat())
    a = ap.parse_args(argv)
    if a.write:
        return write_phase(a.date)
    if a.finish:
        return finish_phase(a.date, a.commit)
    ap.error("--write or --finish")


if __name__ == "__main__":
    sys.exit(main())
