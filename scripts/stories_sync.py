#!/usr/bin/env python3
"""Carry the team's published story records (cpl_stories) to the public story pages.

Asked of Sam in session (S803, 2026-12-13), the default was yes: a save in the My CPL Stories manager did not reach the
public pages. The Team Library hero, the funding page's hero and the My CPL Story slideshow all read the built story
view, library/my-cpl-story/index.html, which scripts/innovation_showcase/build.py builds from stories.json and
library/my-cpl-story/photos/<k>.jpg. This script brings stories.json and the photos up to the table, then runs build.py.

The rules (S804, decided and recorded; the manager's own preview, previewStory() in cpl_stories.js, is the model):
  - A story already on the page takes its row's saved words on every run, whatever the row's status reads (S814, Sam,
    2026-12-15: Corey's edited headline never reached the funding page because his row read Needs a look). The receipt
    names each such row (not_published: its status), so a story edited while not Published is visible in the record.
  - A story whose row is Hidden, or whose consent is Declined or Withdrawn, comes off the pages.
  - Only a Published row not yet on the page is added, at the end; a row with any other status waits for Published.
  - The text fields come from the row: name, college, path, units, unitsLabel, unitsNote, head, story, quote and
    fullName (the display name). The shown name keeps the page's own spelling while the display name is unchanged.
  - A photo dropped in the manager (photo_path, in the private cpl-library bucket) replaces the page's photo, saved as
    JPEG, and once it is written the page's measured framing (pos, fit) is dropped, as the preview drops it; a photo
    that cannot be fetched leaves the old photo and its framing as they were. Without one, the page's photo
    stands; a new story with only photo_url takes that picture.
  - src keeps its note; a new story's src names the table.
  - A row with show_logo carries its college's logo (stories/logos/<slug>.<png|jpg|webp> in the bucket, the slug of
    story_logos_file.logo_slug) to library/my-cpl-story/logos/<slug>.png, and the entry's logo names it; a row without
    show_logo drops the entry's logo. A logo already on disk is not fetched again; a logo the bucket does not hold
    leaves the entry without one (S807, the lane's "a real view that draws the college logo"). A fetched logo loses
    its empty margins (trim_logo, S822), so its mark fills the box a page gives it.
  - The framing a person set in the manager (the row's frame with v: 2: a drag, a slider or Show the whole photo)
    rides on the entry as frame {x, y, py, z, fit}; the heroes and the slide show read it there. Any other frame
    leaves the page's own framing alone, and a stale entry frame comes off (S822, Sam, 2026-12-16).
  - The order (Sam, 2026-12-14: "add a place i can set the order the stories appear in the various views"): a row's
    display_order, set in the manager's Order view, places its story; the placed stories come first, lowest number
    first, and a story with no place keeps its page order after them. Every view that reads the story view (the Team
    Library hero, the funding page hero, the My CPL Story slide show) shows them in this order. A run that only moves
    stories records one "reordered" change naming the new order.
Nothing personal beyond what the table already shows publicly is read: the held fields (full legal name, email,
release form) are not selected.

    python3 scripts/stories_sync.py            # dry run: read the table, print the plan, change nothing
    python3 scripts/stories_sync.py --write    # write stories.json and the photos, rebuild the pages, file a receipt
Both need SUPABASE_SERVICE_KEY (the table's RLS admits only the team). The story-sync workflow runs it on main. The
undo is a git revert of the commit the workflow makes; the receipt names every change.
"""
import io
import json
import os
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from story_logos_file import logo_slug  # noqa: E402  the one slug, shared with the logo filer and the tab
STORIES = ROOT / "scripts" / "innovation_showcase" / "stories.json"
BUILD = ROOT / "scripts" / "innovation_showcase" / "build.py"
PHOTOS = ROOT / "library" / "my-cpl-story" / "photos"
LOGOS = ROOT / "library" / "my-cpl-story" / "logos"
LOGO_EXTS = ("png", "jpg", "webp")
RECEIPTS = ROOT / "kb" / "receipts" / "stories_sync"
URL = os.environ.get("SUPABASE_URL", "https://hvuwhnbuahrtptokpqfh.supabase.co").rstrip("/")
BUCKET = "cpl-library"
COLUMNS = ("story_key,display_name,college,path,units,units_label,units_note,headline,story,quote,status,consent,"
           "photo_path,photo_url,show_logo,web,frame,updated_at")
# The S809 column, read when the table has it: the sync keeps working in the window between the merge and the
# migration's apply (supabase-migrate.yml applies only from main, after the merge).
ORDER_COL = "display_order"
# The S839 crops column (a crop for each view, Sam, 2026-12-18), read the same way: until its migration applies the
# read falls back without it and no entry carries a crop.
CROPS_COL = "crops"
OPTIONAL_COLS = (ORDER_COL, CROPS_COL)
OFF = {"status": {"Hidden"}, "consent": {"Declined", "Withdrawn"}}
MAX_SIDE = 1600
# The page's field <- the row's column; units and unitsLabel/unitsNote follow the page's own shape (None, or omitted).
TEXT = (("college", "college"), ("path", "path"), ("head", "headline"), ("story", "story"), ("quote", "quote"))
# The two fields every public surface shows. A blank one on a row someone is still writing is not an edit.
HELD_WHEN_BLANK = ("head", "story")


# ── pure ──────────────────────────────────────────────────────────────────────
def shown_name(display_name):
    """Mirrors shownName() in cpl_stories.js: the display name less a trailing last initial."""
    import re
    return re.sub(r"\s+[A-Z]\.$", "", str(display_name or "").strip())


def off_page(row):
    return row.get("status") in OFF["status"] or row.get("consent") in OFF["consent"]


def from_row(row, old=None):
    """The page entry a Published row makes, keeping what the row does not hold (src, pos, fit, photo) from `old`."""
    old = dict(old or {})
    new = {"k": row["story_key"]}
    dn = (row.get("display_name") or "").strip()
    new["name"] = old["name"] if old.get("name") and old.get("fullName") == dn else shown_name(dn)
    for page, col in TEXT[:2]:
        new[page] = row.get(col) or ""
    units = row.get("units")
    new["units"] = str(units) if units not in (None, "") else None
    for page, col in TEXT[2:]:
        new[page] = row.get(col) or ""
    if row.get("units_label"):
        new["unitsLabel"] = row["units_label"]
    if row.get("units_note"):
        new["unitsNote"] = row["units_note"]
    new["src"] = old.get("src") or "COBI My CPL Stories (cpl_stories), synced %s" % (row.get("updated_at") or "")[:10]
    new["fullName"] = dn
    for k in ("fit", "pos", "photoFrom"):
        if k in old:
            new[k] = old[k]
    # The closing panel's face (the manager writes web.closing). A row that never set it keeps the page's choice.
    web = row.get("web") or {}
    if (web.get("closing") if "closing" in web else old.get("cta")):
        new["cta"] = True
    # The framing a person set in the manager (frame.v == 2) rides on the entry; any other frame leaves the page's own
    # framing alone, and an entry's stale frame comes off (new is built fresh, so it is simply not carried).
    fr = pub_frame(row.get("frame"))
    if fr:
        new["frame"] = fr
    # A crop for each view (S839, Sam, 2026-12-18): the rectangles a person drew, with the focus point that keeps the
    # face in the frame when a window's shape differs from the crop's. A row with no crop carries neither.
    crops = pub_crops(row.get(CROPS_COL))
    if crops:
        new["crops"] = crops
        new["focus"] = pub_focus(row.get("frame"))
    # The signature placed on the true slide in the manager's preview (frame.sigV 2); the slide show draws it there.
    sig = pub_sig(row.get("frame"))
    if sig:
        new["sig"] = sig
    slug = logo_slug(row.get("college")) if row.get("show_logo") else ""
    if slug:
        new["logo"] = "logos/%s.png" % slug
    # Keep the page's key order for a story already there; a new key goes at the end.
    order = [k for k in old if k in new] + [k for k in new if k not in old]
    return {k: new[k] for k in order}


FRAME_V = 2
ZOOM_MAX = 300
NUDGE_SX, NUDGE_SY = (-30, 40), (-40, 40)
FRAME_SURFACES = ("story", "fact", "web")


def pub_frame(frame):
    """The page's frame for a row's `frame` json, or None. Only a version 2 frame (set by a person with the manager's
    framing controls: drag, a slider, Show the whole photo) is carried: {"x","y","py","z","fit"}, the photo's position
    left to right and top to bottom (desktop, then the phone band), the zoom in percent and whether the whole photo
    shows; sx and sy when the photo is nudged, and s.<surface> for a surface framed on its own (UI spec v8). The heroes (library/story_hero.js) and the slide show read it from the story view's S array."""
    if not isinstance(frame, dict) or frame.get("v") != FRAME_V:
        return None

    def one(src, with_py, keep_zero=False):
        def n(key, default, lo, hi):
            try:
                v = float(str(src.get(key)).strip().rstrip("%"))
            except (TypeError, ValueError):
                v = default
            if v != v:  # NaN
                v = default
            v = round(max(lo, min(hi, v)), 1)
            return int(v) if v == int(v) else v
        y = n("dy", 35, 0, 100)
        out = {"x": n("dx", 50, 0, 100), "y": y}
        if with_py:
            out["py"] = n("py", y, 0, 100)
        out["z"] = n("zoom", 100, 100, ZOOM_MAX)
        out["fit"] = src.get("fit") is True
        # The nudge (UI spec v8, 2026-12-18): the photo moved inside its box, percent right and down, over a blurred
        # copy of itself; carried only when set, so an entry without one reads as before.
        sx, sy = n("sx", 0, NUDGE_SX[0], NUDGE_SX[1]), n("sy", 0, NUDGE_SY[0], NUDGE_SY[1])
        # A surface under a nudged Hero header writes its 0 out, so the header's nudge (the safe zone, sx 15) does not
        # leak onto a surface reset to 0 when a page lays s.<surface> over the top level (COBIx, #5045).
        if sx or (keep_zero and "sx" in out_top):
            out["sx"] = sx
        if sy or (keep_zero and "sy" in out_top):
            out["sy"] = sy
        return out

    out_top = {}
    out = one(frame, True)
    out_top.update(out)
    # A surface framed on its own (the slide show, the Fact Sheet card, the MAP website card) keeps its values under
    # s.<surface>, each over the Hero header's; the manager writes them, the pages read them.
    own = frame.get("s")
    if isinstance(own, dict):
        for k in FRAME_SURFACES:
            if isinstance(own.get(k), dict):
                out.setdefault("s", {})[k] = one(dict({kk: frame.get(kk) for kk in ("dx", "dy", "zoom", "fit", "sx", "sy")}, **own[k]), False, True)
    return out


CROP_VIEWS = ("hero_desktop", "hero_phone", "story_desktop", "story_phone", "fact_card", "website_card")


def _num(v):
    try:
        n = float(str(v).strip().rstrip("%"))
    except (TypeError, ValueError):
        return None
    return n if n == n and n not in (float("inf"), float("-inf")) else None


def pub_crops(crops):
    """The page's crops for a row's `crops` json, or None: each known view's {x, y, w, h}, fractions of the photo
    rounded to four places, kept only when the rectangle lies inside the photo and is at least 2% of it each way (the
    manager's own limits). Mirrors cropOf() in library/story_hero.js."""
    if not isinstance(crops, dict):
        return None
    out = {}
    for view in CROP_VIEWS:
        c = crops.get(view)
        if not isinstance(c, dict):
            continue
        x, y, w, h = (_num(c.get(k)) for k in ("x", "y", "w", "h"))
        if None in (x, y, w, h) or w < 0.02 or h < 0.02 or x < -0.0001 or y < -0.0001 or x + w > 1.0001 or y + h > 1.0001:
            continue
        r = lambda n: round(max(0.0, min(1.0, n)), 4)  # noqa: E731
        out[view] = {"x": r(x), "y": r(y), "w": r(w), "h": r(h)}
    return out or None


def pub_focus(frame):
    """The focus point for a cropped story: the frame's dx, dy (percent of the whole photo; the manager's focus circle)
    as fractions, else the manager's default (50%, 35%)."""
    f = frame if isinstance(frame, dict) else {}
    x, y = _num(f.get("dx")), _num(f.get("dy"))
    x = 50.0 if x is None else x
    y = 35.0 if y is None else y
    return {"x": round(max(0.0, min(100.0, x)) / 100, 4), "y": round(max(0.0, min(100.0, y)) / 100, 4)}


def pub_sig(frame):
    """The signature's place on the slide show, {x, y} (percent of the photo column from its left and from its foot),
    or None. Only a place set on the true slide in the manager's preview (frame.sigV == 2) is carried: the older
    sliders placed a chip in the framing box, not the signature."""
    if not isinstance(frame, dict) or frame.get("sigV") != 2:
        return None
    x, y = _num(frame.get("sigX")), _num(frame.get("sigY"))
    if x is None or y is None:
        return None
    r = lambda n: round(max(0.0, min(90.0, n)), 2)  # noqa: E731
    return {"x": r(x), "y": r(y)}


def logo_need(entry, logo_on_disk):
    """The logo a written entry still needs fetched: {"slug", "file"} when it names one not on disk, else None."""
    f = entry.get("logo")
    if not f or logo_on_disk(f):
        return None
    return {"slug": f[len("logos/"):-len(".png")], "file": f}


def plan(page, rows, photo_on_disk=None, logo_on_disk=None, held=None):
    """(new page list, changes). `page` is stories.json's list; `rows` the table's rows; `photo_on_disk(k)` says
    whether photos/<k>.jpg exists (a new story with no photo takes its photo_url); `logo_on_disk(f)` whether the
    page's logos/<slug>.png exists."""
    photo_on_disk = photo_on_disk or (lambda k: (PHOTOS / ("%s.jpg" % k)).exists())
    logo_on_disk = logo_on_disk or (lambda f: (LOGOS.parent / f).exists())
    by = {r["story_key"]: r for r in rows}
    out, changes = [], []
    seen = set()
    for old in page:
        k = old["k"]
        seen.add(k)
        r = by.get(k)
        if r is not None and off_page(r):
            changes.append({"k": k, "action": "removed", "why": "status %s, consent %s" % (r.get("status"), r.get("consent"))})
            continue
        if r is None:
            out.append(old)
            continue
        new = from_row(r, old)
        if r.get("status") != "Published":
            # A row someone is still writing (Draft, Needs a look) never blanks a public headline or story
            # (COBIx on #4845): the page keeps its words for that field until the row holds some.
            kept = [f for f in HELD_WHEN_BLANK if not (new.get(f) or "").strip() and (old.get(f) or "").strip()]
            for f in kept:
                new[f] = old[f]
            if kept and held is not None:
                held.append({"k": k, "fields": kept, "status": r.get("status") or "(none)"})
        photo = None
        if r.get("photo_path") and not photo_synced(old, r["photo_path"], k, photo_on_disk):
            # The framing comes off only once the new photo is written (main(): drop_framing), so a failed fetch
            # leaves the old photo with its own framing (COBIx on #4721).
            photo = {"from": "photo_path", "path": r["photo_path"],
                     "framing": {k: old[k] for k in ("pos", "fit") if k in old}}
        elif r.get("status") == "Published" and r.get("photo_url") and not r.get("photo_path") and not photo_on_disk(k):
            # A new story's web photo is tried again until it comes: the website's server timed out on the one try two
            # stories got, and their pages said Photo coming from then on (2026-12-25).
            photo = {"from": "photo_url", "url": r["photo_url"], "again": True}
        fields = sorted(f for f in set(old) | set(new) if old.get(f) != new.get(f))
        logo = logo_need(new, logo_on_disk)
        if fields or photo or logo:
            c = {"k": k, "action": "updated", "fields": fields, "photo": photo, "logo": logo}
            if r.get("status") != "Published":
                c["not_published"] = r.get("status") or "(none)"
            changes.append(c)
        out.append(new)
    for r in rows:
        k = r["story_key"]
        if k in seen or r.get("status") != "Published" or off_page(r):
            continue
        new = from_row(r)
        photo = None
        if r.get("photo_path"):
            photo = {"from": "photo_path", "path": r["photo_path"]}
        elif r.get("photo_url") and not photo_on_disk(k):
            photo = {"from": "photo_url", "url": r["photo_url"]}
        changes.append({"k": k, "action": "added", "fields": sorted(new), "photo": photo,
                        "logo": logo_need(new, logo_on_disk)})
        out.append(new)
    ordered = place_order(out, by)
    if [e["k"] for e in ordered] != [e["k"] for e in out]:
        changes.append({"k": "(order)", "action": "reordered", "why": "the order set in the manager",
                        "order": [e["k"] for e in ordered]})
    return ordered, changes


def place_order(entries, by):
    """The page list in the manager's order: an entry whose row holds a display_order (a positive whole number) sorts
    by it, lowest first; every other entry keeps its place in `entries`, after the placed ones. Ties keep page order."""
    def place(e):
        v = (by.get(e["k"]) or {}).get(ORDER_COL)
        return v if isinstance(v, int) and not isinstance(v, bool) and v > 0 else None
    idx = {e["k"]: n for n, e in enumerate(entries)}
    return sorted(entries, key=lambda e: (0, place(e), idx[e["k"]]) if place(e) is not None else (1, 0, idx[e["k"]]))


def photo_synced(entry, src, k, photo_on_disk):
    """True when the page already holds the photo `src` names: the entry records it (photoFrom) and photos/<k>.jpg is
    there. Without it every Published row with an upload re-fetched on every run, so the hourly sync committed and
    redeployed Pages 24 times a day (COBIx's blocker on #4793)."""
    return bool(src) and entry.get("photoFrom") == src and photo_on_disk(k)


def drop_framing(entries, k, src=None):
    """A written photo takes the page's default framing: the old photo's measured pos and fit come off its entry, and
    the entry records the source it came from (photoFrom), so the next run does not fetch it again."""
    for e in entries:
        if e.get("k") == k:
            e.pop("pos", None)
            e.pop("fit", None)
            if src:
                e["photoFrom"] = src


def drop_logo(entries, k):
    """An entry whose logo could not be fetched shows none rather than a broken picture."""
    for e in entries:
        if e.get("k") == k:
            e.pop("logo", None)


def upright(im):
    """The picture as its camera meant it. A phone stores a portrait as sideways pixels plus an orientation tag, and
    the saves below keep no tags, so the turn is applied to the pixels first (Santiago Jr.'s photo reached the
    funding page on its side, 2026-12-15)."""
    from PIL import ImageOps
    return ImageOps.exif_transpose(im)


def trim_logo(im):
    """A logo less its empty margins, so the mark fills the box a page gives it (Sam, 2026-12-16: "many of the college
    logos come in too small"; Santa Rosa's mark sat in the middle 103 by 164 of a 168 by 283 file). Transparent
    margins come off first; then near-white ones, only when the picture's whole edge is opaque near-white (a white
    part of a mark on a clear background is never trimmed away). A small pad stays (2% of the longer side, at least
    2px), the crop never reaches past the picture and nothing is scaled, so a tight logo comes back unchanged."""
    from PIL import Image, ImageChops
    im = im.convert("RGBA")

    def crop(im, box):
        if not box:
            return im
        pad = max(2, round(max(box[2] - box[0], box[3] - box[1]) * 0.02))
        box = (max(0, box[0] - pad), max(0, box[1] - pad), min(im.width, box[2] + pad), min(im.height, box[3] + pad))
        return im if box == (0, 0, im.width, im.height) else im.crop(box)
    im = crop(im, im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
    # Near-white: every channel at 243 or more. The edge decides whether the picture sits on white at all.
    flat = Image.new("RGB", im.size, (255, 255, 255))
    flat.paste(im, mask=im.getchannel("A"))
    ink = None
    for ch in flat.split():
        m = ch.point(lambda v: 0 if v >= 243 else 255)
        ink = m if ink is None else ImageChops.lighter(ink, m)
    w, h = im.size
    alpha = im.getchannel("A")
    edge = [(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)]
    on_white = all(alpha.getpixel(p) >= 250 and ink.getpixel(p) == 0 for p in edge)
    return crop(im, ink.getbbox()) if on_white else im


def to_png(data, side=400):
    from PIL import Image
    im = Image.open(io.BytesIO(data))
    im.load()
    im = upright(im)
    im = trim_logo(im)
    im.thumbnail((side, side))
    buf = io.BytesIO()
    im.save(buf, "PNG", optimize=True)
    return buf.getvalue()


def to_jpeg(data):
    from PIL import Image
    im = Image.open(io.BytesIO(data))
    im.load()
    im = upright(im)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, (255, 255, 255))
        bg.paste(im, mask=im.split()[-1])
        im = bg
    else:
        im = im.convert("RGB")
    im.thumbnail((MAX_SIDE, MAX_SIDE))
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=88, optimize=True)
    return buf.getvalue()


# ── the network ───────────────────────────────────────────────────────────────
def _get(url, headers, timeout=60):
    req = urllib.request.Request(url, headers=dict(headers, **{"User-Agent": "cpl-stories-sync"}))
    with urllib.request.urlopen(req, timeout=timeout) as res:
        return res.read()


def read_rows(key):
    h = {"Authorization": "Bearer " + key, "apikey": key, "Range-Unit": "items", "Range": "0-999"}
    extra = list(OPTIONAL_COLS)
    while True:
        try:
            rows = json.loads(_get(URL + "/rest/v1/cpl_stories?select=" + ",".join([COLUMNS] + extra) + "&order=story_key", h))
            break
        except urllib.error.HTTPError as e:
            if e.code != 400 or not extra:
                raise
            # The newest optional column first (crops, then display_order): each is read once its migration applies.
            print("%s is not in the table yet; the pages keep %s" % (extra[-1], "their order" if extra[-1] == ORDER_COL else "today's framing"))
            extra.pop()
    if len(rows) >= 1000:
        raise SystemExit("REFUSING: 1,000 or more story rows; paginate before syncing")
    return rows


def only_a_failed_retry(c):
    """True when all a change held was another try at a web photo, and it failed. Nothing moved, so the run keeps no
    receipt and commits nothing: an hourly try must not become an hourly commit (COBIx's blocker on #4793)."""
    p = c.get("photo") or {}
    return bool(p.get("again")) and p.get("result") != "written" and not c.get("fields") and not c.get("logo")


def fetch_photo(ch, key):
    p = ch["photo"]
    if p["from"] == "photo_path":
        url = URL + "/storage/v1/object/authenticated/" + BUCKET + "/" + urllib.parse.quote(p["path"])
        return _get(url, {"Authorization": "Bearer " + key, "apikey": key})
    return _get(p["url"], {}, 20 if p.get("again") else 60)


def fetch_logo(slug, key):
    """The bucket's logo for `slug`, trying each extension the tab and the filer write; raises when none is there."""
    last = None
    for ext in LOGO_EXTS:
        url = URL + "/storage/v1/object/authenticated/" + BUCKET + "/stories/logos/%s.%s" % (slug, ext)
        try:
            return _get(url, {"Authorization": "Bearer " + key, "apikey": key})
        except Exception as e:  # the next extension
            last = e
    raise last or RuntimeError("no logo")


# ── main ──────────────────────────────────────────────────────────────────────
def main(argv):
    write = "--write" in argv
    key = (os.environ.get("SUPABASE_SERVICE_KEY") or "").strip()
    if not key:
        raise SystemExit("SUPABASE_SERVICE_KEY is not set (the table admits only the team).")
    page = json.loads(STORIES.read_text(encoding="utf-8"))
    rows = read_rows(key)
    held = []
    new, changes = plan(page, rows, held=held)
    status = {}
    for r in rows:
        status[r.get("status")] = status.get(r.get("status"), 0) + 1
    print("table: %d rows %s; page: %d stories before, %d after" % (len(rows), json.dumps(status, sort_keys=True),
                                                                       len(page), len(new)))
    for c in changes:
        print("  %s %s %s%s%s%s" % (c["action"], c["k"], ", ".join(c.get("fields") or []) or c.get("why", ""),
                                    ("; photo from " + c["photo"]["from"]) if c.get("photo") else "",
                                    ("; logo " + c["logo"]["slug"]) if c.get("logo") else "",
                                    ("; in place, status " + c["not_published"]) if c.get("not_published") else ""))
    in_place = [c["k"] for c in changes if c.get("not_published")]
    if in_place:
        print("updated in place while not Published: %s" % ", ".join(in_place))
    for h in held:
        print("  kept the page's %s for %s: the row's is blank and its status is %s"
              % (", ".join(h["fields"]), h["k"], h["status"]))
    if not changes:
        print("nothing to carry")
    if not write:
        print("dry run: nothing written")
        return 0
    failed = []
    for c in changes:
        if not c.get("photo"):
            continue
        try:
            (PHOTOS / ("%s.jpg" % c["k"])).write_bytes(to_jpeg(fetch_photo(c, key)))
            c["photo"]["result"] = "written"
            drop_framing(new, c["k"], c["photo"].get("path") or c["photo"].get("url"))
        except Exception as e:  # a story keeps its old photo (or none) rather than failing the whole sync
            c["photo"]["result"] = "failed: %s" % str(e)[:200]
            failed.append(c["k"])
    for c in changes:
        if not c.get("logo"):
            continue
        try:
            LOGOS.mkdir(parents=True, exist_ok=True)
            (LOGOS.parent / c["logo"]["file"]).write_bytes(to_png(fetch_logo(c["logo"]["slug"], key)))
            c["logo"]["result"] = "written"
        except Exception as e:  # the story shows no logo rather than failing the sync
            c["logo"]["result"] = "failed: %s" % str(e)[:200]
            drop_logo(new, c["k"])
    changes = [c for c in changes if not only_a_failed_retry(c)]
    for c in changes:
        if c["action"] == "removed":
            ph = PHOTOS / ("%s.jpg" % c["k"])
            if ph.exists():
                ph.unlink()
                c["photo_removed"] = True
    STORIES.write_text(json.dumps(new, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    subprocess.run([sys.executable, str(BUILD)], check=True)
    now = datetime.now(timezone.utc)
    RECEIPTS.mkdir(parents=True, exist_ok=True)
    rec = {"at": now.strftime("%Y-%m-%dT%H:%M:%SZ"), "run_id": os.environ.get("GITHUB_RUN_ID", ""),
           "rows": len(rows), "by_status": status, "before": len(page), "after": len(new), "changes": changes,
           "updated_not_published": [{"k": c["k"], "status": c["not_published"]} for c in changes if c.get("not_published")],
           "kept_blank_not_published": held,
           "undo": "git revert the commit that carries this receipt"}
    name = "%s_%s.json" % (now.strftime("%Y-%m-%d"), rec["run_id"] or now.strftime("%H%M%S"))
    if changes:
        (RECEIPTS / name).write_text(json.dumps(rec, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print("receipt: %s" % (RECEIPTS / name).relative_to(ROOT))
    if failed:
        print("photos not fetched (the story keeps its old photo): %s" % ", ".join(failed))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
