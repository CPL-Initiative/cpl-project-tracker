#!/usr/bin/env python3
"""The sync from cpl_stories to the public story pages (scripts/stories_sync.py; S804, the default of S803's ask).

What has to stay true:
  - a story already on the page takes its row's saved words whatever its status (S814: Corey's edit read Needs a look and
    never reached the funding page); the change names the status (not_published); a new row needs Published to appear;
  - a Hidden row, or consent Declined or Withdrawn, takes the story off the page, whatever its status;
  - a Published row not on the page is added at the end, with its photo_url when no photo is on disk;
  - the text comes from the row; the shown name keeps the page's spelling while the display name is unchanged;
  - src, pos and fit are kept; a dropped photo (photo_path) replaces the photo and drops pos and fit only once it is
    written, so a failed fetch keeps the old photo's framing (COBIx on #4721);
  - an unchanged Published row makes no change, so a run over an unchanged table changes nothing;
  - to_jpeg flattens a transparent PNG onto white and caps the long side;
  - the workflow is dispatch-only, on main, in live-counts, preview by default, and commits only on mode=on.
Run from the repo root: python3 tests/stories_sync_test.py
"""
import io
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import stories_sync as S  # noqa: E402

fails = []
count = [0]


def check(msg, cond, detail=None):
    count[0] += 1
    print(("ok   " if cond else "FAIL ") + msg + ("" if cond or detail is None else " (%s)" % (detail,)))
    if not cond:
        fails.append(msg)


def row(k, **kw):
    r = {"story_key": k, "display_name": k.title() + " Q.", "college": "Cabrillo College", "path": "a → b", "units": "6",
         "units_label": "", "units_note": "", "headline": "Head", "story": "Story.", "quote": "", "status": "Published",
         "consent": "Not recorded", "photo_path": None, "photo_url": None, "updated_at": "2026-12-13T10:00:00+00:00"}
    r.update(kw)
    return r


def entry(k, **kw):
    e = {"k": k, "name": k.title(), "college": "Cabrillo College", "path": "a → b", "units": "6", "head": "Head",
         "story": "Story.", "quote": "", "src": "web + deck", "fullName": k.title() + " Q."}
    e.update(kw)
    return e


page = [entry("same", pos="50% 55%"), entry("edited"), entry("draft"), entry("hidden"), entry("withdrawn"),
        entry("photo", pos="50% 70%", fit=True), entry("renamed", name="Renamed Sr.", fullName="Renamed V., Sr.")]
rows = [row("same"), row("edited", story="A new story."), row("draft", status="Draft", story="Working copy."),
        row("hidden", status="Hidden"), row("withdrawn", consent="Withdrawn"),
        row("photo", photo_path="stories/photo-1.png"), row("renamed", display_name="Renamed V., Sr."),
        row("newone", photo_url="https://example.org/new.png"), row("newdraft", status="Needs a look")]
new, ch = S.plan(page, rows, photo_on_disk=lambda k: False)
by = {c["k"]: c for c in ch}
keys = [e["k"] for e in new]

check("an unchanged Published row makes no change, its pos kept", "same" not in by and new[0] == page[0])
check("an edited Published row carries its text", by["edited"]["fields"] == ["story"]
      and next(e for e in new if e["k"] == "edited")["story"] == "A new story.")
check("a Draft row already on the page takes its saved words, and the change names its status (S814)",
      next(e for e in new if e["k"] == "draft")["story"] == "Working copy." and by["draft"]["action"] == "updated"
      and by["draft"]["fields"] == ["story"] and by["draft"].get("not_published") == "Draft", by.get("draft"))
check("an edited Published row's change does not carry not_published", "not_published" not in by["edited"])
check("Hidden and consent Withdrawn come off the page", "hidden" not in keys and "withdrawn" not in keys
      and by["hidden"]["action"] == by["withdrawn"]["action"] == "removed")
ph = next(e for e in new if e["k"] == "photo")
check("a dropped photo is planned with the old framing kept until the photo is written",
      by["photo"]["photo"]["path"] == "stories/photo-1.png" and ph.get("pos") == "50% 70%" and ph.get("fit") is True)
S.drop_framing(new, "photo", "stories/photo-1.png")
S.drop_framing(new, "newone", "https://example.org/new.png")
check("once the photo is written, pos and fit come off and its source is recorded (a failed fetch never calls drop_framing)",
      "pos" not in ph and "fit" not in ph and new[0].get("pos") == "50% 55%" and ph.get("photoFrom") == "stories/photo-1.png")
check("the page's spelling of a name stands while the display name is unchanged",
      next(e for e in new if e["k"] == "renamed")["name"] == "Renamed Sr." and "renamed" not in by)
_old = [{"k": "waits", "name": "W"}]
_web = lambda st="Published", up=None: [row("waits", status=st, photo_url="https://example.org/w.png", photo_path=up)]
_try = lambda rows, disk: [c.get("photo") for c in S.plan(_old, rows, photo_on_disk=lambda k: disk, logo_on_disk=lambda f: True)[1] if c["k"] == "waits"]
check("a story whose web photo never came is tried again; one with a photo, an upload or no Published status is not",
      any(p and p.get("again") and p["from"] == "photo_url" for p in _try(_web(), False)) and not any(p and p.get("again") for p in
      _try(_web(), True) + _try(_web("Draft"), False) + _try(_web(up="stories/w.jpg"), False)))
_c = lambda **k: dict({"k": "waits", "action": "updated", "fields": [], "photo": {"from": "photo_url", "again": True, "result": "failed: timed out"}, "logo": None}, **k)
check("a try that fails and moves nothing keeps no receipt; one that brings the photo, or comes with another change, does",
      S.only_a_failed_retry(_c()) and not S.only_a_failed_retry(_c(fields=["head"])) and not S.only_a_failed_retry(_c(photo={"from": "photo_url", "again": True, "result": "written"}))
      and not S.only_a_failed_retry(_c(photo={"from": "photo_path", "result": "failed: timed out"})))
_main = __import__("inspect").getsource(S.main)
check("main() drops such a try before it writes the receipt", 0 < _main.find("if not only_a_failed_retry(c)]") < _main.find("RECEIPTS.mkdir"))
check("a new Published row is added at the end with its photo_url; a new non-Published row is not",
      keys[-1] == "newone" and by["newone"]["action"] == "added" and by["newone"]["photo"]["from"] == "photo_url"
      and "newdraft" not in keys)
nw = new[-1]
check("a new story's entry is the page's shape", nw["name"] == "Newone" and nw["fullName"] == "Newone Q." and nw["units"] == "6"
      and nw["src"].startswith("COBI My CPL Stories") and "unitsLabel" not in nw)
again, ch2 = S.plan(new, rows, photo_on_disk=lambda k: True)
check("a second run over the same table changes nothing, the uploaded photo included (COBIx on #4793)",
      ch2 == [] and again == new, ch2)
re_up = [dict(r, photo_path="stories/photo-2.png") if r["story_key"] == "photo" else r for r in rows]
_, ch3 = S.plan(new, re_up, photo_on_disk=lambda k: True)
check("a new upload is fetched again", [c["k"] for c in ch3] == ["photo"] and ch3[0]["photo"]["path"] == "stories/photo-2.png", ch3)
_, ch4 = S.plan(new, rows, photo_on_disk=lambda k: k != "photo")
check("a photo recorded but missing from disk is fetched again", [c["k"] for c in ch4] == ["photo"], ch4)
# ── S814: Corey's case. A story already public whose row reads Needs a look takes its new headline; a not-Published row
# not yet public is not added; Hidden and consent Declined or Withdrawn still remove, whatever else the row says. ──
cpage = [entry("corey", head="19 years of firefighting, and still no degree."), entry("hid"), entry("dec"), entry("wd")]
crows = [row("corey", status="Needs a look", headline="19 years of firefighting, and now received the credit he earned."),
         row("hid", status="Hidden", headline="Changed."), row("dec", status="Needs a look", consent="Declined"),
         row("wd", status="Draft", consent="Withdrawn"), row("fresh", status="Needs a look"), row("fresh2", status="Draft")]
cn, cch = S.plan(cpage, crows, photo_on_disk=lambda k: True)
cby = {c["k"]: c for c in cch}
ck = [e["k"] for e in cn]
check("a Needs a look row already public gets its new headline", cn[0]["head"] == "19 years of firefighting, and now received the credit he earned."
      and cby["corey"]["fields"] == ["head"] and cby["corey"]["not_published"] == "Needs a look", cby.get("corey"))
check("a not-Published row not yet public is not added", "fresh" not in ck and "fresh2" not in ck and "fresh" not in cby)
check("Hidden, consent Declined and consent Withdrawn still remove, whatever the status",
      ck == ["corey"] and all(cby[k]["action"] == "removed" for k in ("hid", "dec", "wd")), cch)
cn2, cch2 = S.plan(cn, crows, photo_on_disk=lambda k: True)
check("a second run over the same not-Published row changes nothing", cch2 == [] and cn2 == cn, cch2)

# A row someone is still writing never blanks a public headline or story (COBIx on #4845).
bpage = [entry("mid", head="A public headline.", story="A public story."), entry("pub", head="Old."),
         entry("clr", quote="An old quote.")]
brows = [row("mid", status="Needs a look", headline="", story="   ", quote="A new quote."), row("pub", headline=""),
         row("clr", status="Draft", quote="")]
bheld = []
bn, bch = S.plan(bpage, brows, photo_on_disk=lambda k: True, held=bheld)
bby = {c["k"]: c for c in bch}
check("a not-Published row with a blank headline or story keeps the page's words, and its other edits carry",
      bn[0]["head"] == "A public headline." and bn[0]["story"] == "A public story." and bn[0]["quote"] == "A new quote."
      and bby["mid"]["fields"] == ["quote"], (bn[0], bby.get("mid")))
check("the kept fields are named for the log and the receipt",
      bheld == [{"k": "mid", "fields": ["head", "story"], "status": "Needs a look"}], bheld)
check("a Published row's blank headline still carries, as before", bn[1]["head"] == "" and bby["pub"]["fields"] == ["head"])
check("a cleared quote on a not-Published row still carries: only the headline and story are held",
      bn[2]["quote"] == "" and bby["clr"]["fields"] == ["quote"], bby.get("clr"))
bn2, bch2 = S.plan(bn, brows, photo_on_disk=lambda k: True, held=[])
check("a second run over the held row changes nothing", bch2 == [] and bn2 == bn, bch2)

tbd = S.from_row(row("tbd", units=None, units_label="Units: TBD"), entry("tbd", units=None, unitsLabel="Units: TBD"))
check("units TBD stays null with its label", tbd["units"] is None and tbd["unitsLabel"] == "Units: TBD")

try:
    from PIL import Image
    im = Image.new("RGBA", (3200, 1600), (0, 0, 0, 0))
    buf = io.BytesIO()
    im.save(buf, "PNG")
    out = Image.open(io.BytesIO(S.to_jpeg(buf.getvalue())))
    check("to_jpeg flattens transparency onto white and caps the long side", out.format == "JPEG"
          and max(out.size) == S.MAX_SIDE and out.getpixel((10, 10)) == (255, 255, 255), (out.size, out.getpixel((10, 10))))
    # A phone portrait: sideways pixels (40 wide, 20 tall, red on the left) with the tag that says turn it. Upright,
    # it stands 20 wide and 40 tall with the red on top; the saved file carries no tag, so the pixels must.
    side = Image.new("RGB", (40, 20), (255, 255, 255))
    side.paste((220, 0, 0), (0, 0, 10, 20))
    ex = Image.Exif()
    ex[0x0112] = 6
    for name, conv in (("to_jpeg", S.to_jpeg), ("to_png", S.to_png)):
        buf = io.BytesIO()
        side.save(buf, "PNG", exif=ex)
        up = Image.open(io.BytesIO(conv(buf.getvalue()))).convert("RGB")
        top, bottom = (up.getpixel((10, 3)), up.getpixel((10, 36))) if up.size == (20, 40) else (None, None)
        check("⭐ %s turns a photo upright by its orientation tag (Santiago Jr.'s reached the page sideways)" % name,
              top is not None and top[0] > 180 and top[1] < 80 and min(bottom) > 200, (up.size, top, bottom))
        buf = io.BytesIO()
        side.save(buf, "PNG")
        check("%s leaves a photo with no tag as it is" % name,
              Image.open(io.BytesIO(conv(buf.getvalue()))).size == (40, 20))
except ImportError:
    print("skip to_jpeg: Pillow not installed here")

# The college logo (S807): show_logo carries the bucket's logo to logos/<slug>.png; without it the entry has none.
lp = [entry("lg"), entry("lgoff", logo="logos/cabrillo-college.png")]
lr = [row("lg", show_logo=True), row("lgoff", show_logo=False), row("lgnew", show_logo=True, college="Barstow College")]
ln, lch = S.plan(lp, lr, photo_on_disk=lambda k: True, logo_on_disk=lambda f: False)
lby = {c["k"]: c for c in lch}
check("show_logo names the college's logo file and plans its fetch",
      ln[0].get("logo") == "logos/cabrillo-college.png" and lby["lg"]["fields"] == ["logo"]
      and lby["lg"]["logo"] == {"slug": "cabrillo-college", "file": "logos/cabrillo-college.png"}, lby.get("lg"))
check("a row without show_logo drops the entry's logo and fetches nothing",
      "logo" not in ln[1] and lby["lgoff"]["fields"] == ["logo"] and not lby["lgoff"]["logo"], lby.get("lgoff"))
check("a new Published row with show_logo takes the slug the logo filer uses",
      lby["lgnew"]["logo"]["slug"] == "barstow-college" and ln[2]["logo"] == "logos/barstow-college.png", lby.get("lgnew"))
ln2, lch2 = S.plan(ln, lr, photo_on_disk=lambda k: True, logo_on_disk=lambda f: True)
check("a logo already on disk is not fetched again: a second run changes nothing", lch2 == [] and ln2 == ln, lch2)
S.drop_logo(ln, "lg")
check("a logo that could not be fetched comes off the entry", "logo" not in ln[0])
check("the table read selects show_logo", "show_logo" in S.COLUMNS)
# The closing panel's face (S808): web.closing from the manager wins; a row that never set it keeps the page's cta.
check("web.closing true marks the entry cta", S.from_row(row("c1", web={"closing": True}), entry("c1")).get("cta") is True)
check("web.closing false clears a cta the page had", "cta" not in S.from_row(row("c2", web={"closing": False}), entry("c2", cta=True)))
check("a row with no closing key keeps the page's cta", S.from_row(row("c3"), entry("c3", cta=True)).get("cta") is True)
check("the table read selects web", "web" in S.COLUMNS)
tpl = open(os.path.join(ROOT, "scripts", "innovation_showcase", "stories_template.html"), encoding="utf-8").read()
check("the story page draws the logo below the quote (UI spec v8 item 6), decorative, and drops it if it fails to load",
      'lg.className="collogo"' in tpl and 'lg.alt=""' in tpl and "lg.onerror" in tpl and "lgr.appendChild(lg)" in tpl
      and "colEl.appendChild(lg)" not in tpl)
try:
    from PIL import Image
    buf = io.BytesIO()
    Image.new("RGBA", (1200, 300), (0, 0, 0, 0)).save(buf, "PNG")
    out = Image.open(io.BytesIO(S.to_png(buf.getvalue())))
    check("to_png keeps transparency and caps the long side at 400", out.format == "PNG" and out.mode == "RGBA"
          and max(out.size) == 400, (out.format, out.mode, out.size))
except ImportError:
    print("skip to_png: Pillow not installed here")

# ── the order (Sam, 2026-12-14): display_order places a story; unplaced ones keep page order after the placed ──
opage = [entry("a"), entry("b"), entry("c"), entry("d"), entry("draftonly")]
orows = [row("a"), row("b", display_order=2), row("c", display_order=1), row("d"), row("draftonly", status="Draft", display_order=3),
         row("newp", display_order=None)]
on, och = S.plan(opage, orows, photo_on_disk=lambda k: True)
check("placed stories come first, lowest first, a Draft row's place included; the unplaced keep page order after, a new one last",
      [e["k"] for e in on] == ["c", "b", "draftonly", "a", "d", "newp"], [e["k"] for e in on])
rc = [c for c in och if c["action"] == "reordered"]
check("a run that moves stories records one reordered change naming the new order",
      len(rc) == 1 and rc[0]["order"] == [e["k"] for e in on] and rc[0]["k"] == "(order)", rc)
on2, och2 = S.plan(on, [r for r in orows if r["story_key"] != "newp"] + [row("newp")], photo_on_disk=lambda k: True)
check("a second run over the same order changes nothing", och2 == [] and on2 == on, och2)
nn, nch = S.plan(opage, [row(e["k"]) for e in opage], photo_on_disk=lambda k: True)
check("with no place set anywhere the page keeps its order and records no reorder",
      [e["k"] for e in nn] == [e["k"] for e in opage] and not [c for c in nch if c["action"] == "reordered"], nch)
bad = S.plan(opage, [row("a", display_order=0), row("b", display_order=True), row("c", display_order="1"), row("d", display_order=-2)],
             photo_on_disk=lambda k: True)[0]
check("a place that is not a positive whole number is no place", [e["k"] for e in bad] == [e["k"] for e in opage], [e["k"] for e in bad])
check("the table read asks for display_order, and falls back without it only on a 400",
      S.ORDER_COL == "display_order" and "e.code != 400" in open(os.path.join(ROOT, "scripts", "stories_sync.py"), encoding="utf-8").read())

# ── the frame a person set in the manager (S822, 2026-12-16) ─────────────────────────────────────────────────────────
# Sam: "they come in zoomed with no room to crop (or zoom out)". The manager's framing reached no public view; a
# version 2 frame (a person changed a framing control) now rides on the story's entry, and no other frame does.
V2 = {"dx": 40, "dy": 12.5, "py": "30%", "zoom": 150, "fit": True, "sigX": 5, "sigY": 4, "sharpen": 0, "v": 2}
fpage = [{"k": "garet", "name": "Garet", "college": "Cabrillo College", "path": "a → b", "units": "6", "head": "Head",
          "story": "Story.", "quote": "", "src": "note", "fullName": "Garet Q."}]
fnew, fch = S.plan(fpage, [row("garet", frame=V2)], photo_on_disk=lambda k: True)
check("a version 2 frame reaches the entry as x, y, py, z, fit (numbers, fit a boolean)",
      fnew[0].get("frame") == {"x": 40, "y": 12.5, "py": 30, "z": 150, "fit": True}, fnew[0].get("frame"))
check("the frame counts as a changed field in the plan", len(fch) == 1 and fch[0]["fields"] == ["frame"], fch)
for label, fr in (("a seeded frame of strings", {"dx": "50%", "dy": "70%", "py": "22%"}),
                  ("a frame saved before version 2", {"dx": 50, "dy": 35, "py": 35, "zoom": 180, "sigX": 5, "sigY": 4, "sharpen": 0}),
                  ("a frame of another version", dict(V2, v=1)), ("no frame", None), ("a frame that is not an object", "50%")):
    n2, c2 = S.plan(fpage, [row("garet", frame=fr)], photo_on_disk=lambda k: True)
    check("%s leaves the entry without a frame and makes no change" % label, "frame" not in n2[0] and c2 == [], (n2[0].get("frame"), c2))
stale = [dict(fpage[0], frame={"x": 40, "y": 12.5, "py": 30, "z": 150, "fit": True})]
n3, c3 = S.plan(stale, [row("garet", frame={"dx": 50, "dy": 35})], photo_on_disk=lambda k: True)
check("a stale frame comes off the entry once the row's frame is no longer version 2, and the change names it",
      "frame" not in n3[0] and len(c3) == 1 and c3[0]["fields"] == ["frame"], (n3[0].get("frame"), c3))
n4, c4 = S.plan(stale, [row("garet", frame=V2)], photo_on_disk=lambda k: True)
check("an unchanged version 2 frame makes no change", c4 == [] and n4[0]["frame"] == stale[0]["frame"], c4)
check("a frame out of range is clamped; a blank value takes the default; fit is on only when true",
      S.pub_frame({"v": 2, "dx": 400, "dy": "x", "zoom": 5, "fit": "yes"}) == {"x": 100, "y": 35, "py": 35, "z": 100, "fit": False},
      S.pub_frame({"v": 2, "dx": 400, "dy": "x", "zoom": 5, "fit": "yes"}))
_z = S.pub_frame({"v": 2, "dx": 50, "dy": 40, "zoom": 100, "sx": 15, "s": {"web": {"sx": 0}, "fact": {"zoom": 120}}})
check("a surface reset to 0 under a nudged Hero header writes its 0, so the safe zone does not leak onto it (COBIx, #5045)",
      _z["sx"] == 15 and _z["s"]["web"].get("sx") == 0 and _z["s"]["fact"].get("sx") == 15 and "sy" not in _z["s"]["web"], _z)
_n = S.pub_frame({"v": 2, "dx": 50, "dy": 40, "zoom": 100, "s": {"web": {"sx": 0}}})
check("with no nudge on the Hero header a surface carries no sx or sy", "sx" not in _n["s"]["web"] and "sy" not in _n["s"]["web"], _n)
check("the table read asks for frame", ",frame," in S.COLUMNS)
bp = open(os.path.join(ROOT, "scripts", "innovation_showcase", "build.py"), encoding="utf-8").read()
_shown = bp.split("SHOWN = ")[1].split("\n")[0]
check("the page build keeps an entry's frame, crops, focus and signature (SHOWN)",
      all('"%s"' % k in _shown for k in ("frame", "crops", "focus", "sig")), _shown)

# ── a crop for each view (S839, Sam, 2026-12-18): "could we just use a tradition crop method for each view?" ──────────
# The row's crops ride on the entry with the focus point (frame dx, dy as fractions); a row with none carries neither,
# so no page changes until a person crops a view. A signature placed on the true slide (sigV 2) rides as sig.
CROPS = {"hero_desktop": {"x": 0.1, "y": 0.05, "w": 0.6, "h": 0.5}, "website_card": {"x": 0, "y": 0.2, "w": 0.9, "h": 0.3},
         "nonsense": {"x": 0, "y": 0, "w": 1, "h": 1}, "fact_card": {"x": 0.5, "y": 0, "w": 0.6, "h": 0.5},
         "story_phone": {"x": "a"}}
cnew, cch = S.plan(fpage, [row("garet", frame=dict(V2, dx=45, dy=20), crops=CROPS)], photo_on_disk=lambda k: True)
check("crops reach the entry for known views only, each inside the photo (a rectangle past the edge or of words drops)",
      cnew[0].get("crops") == {"hero_desktop": {"x": 0.1, "y": 0.05, "w": 0.6, "h": 0.5}, "website_card": {"x": 0.0, "y": 0.2, "w": 0.9, "h": 0.3}},
      cnew[0].get("crops"))
check("a cropped story carries the focus point as fractions of the photo", cnew[0].get("focus") == {"x": 0.45, "y": 0.2}, cnew[0].get("focus"))
check("crops and focus count as changed fields", len(cch) == 1 and {"crops", "focus"} <= set(cch[0]["fields"]), cch)
nnew, nch = S.plan(fpage, [row("garet", crops={})], photo_on_disk=lambda k: True)
check("a row with no crop carries no crops and no focus, and changes nothing", "crops" not in nnew[0] and "focus" not in nnew[0] and nch == [], (nnew[0], nch))
check("a cropped story with no focus set takes the manager's default, 50% and 35%",
      S.pub_focus({}) == {"x": 0.5, "y": 0.35} and S.pub_focus({"dx": "70%", "dy": 10}) == {"x": 0.7, "y": 0.1})
check("the signature rides only when placed on the true slide (sigV 2), clamped to 0 to 90",
      S.pub_sig(V2) is None and S.pub_sig(dict(V2, sigV=2, sigX=20, sigY=120)) == {"x": 20, "y": 90}, S.pub_sig(dict(V2, sigV=2, sigX=20, sigY=120)))
check("the table read asks for crops after display_order, and drops the newest on a 400",
      S.OPTIONAL_COLS == ("display_order", "crops") and "extra.pop()" in open(os.path.join(ROOT, "scripts", "stories_sync.py"), encoding="utf-8").read())

# ── logos sized to their mark (S822): "many of the college logos come in too small" ─────────────────────────────────
try:
    from PIL import Image, ImageDraw  # noqa: E402
    HAVE_PIL = True
except ImportError:
    HAVE_PIL = False
    print("skip trim_logo: Pillow not installed here")

if HAVE_PIL:


    def png(im):
        b = io.BytesIO()
        im.save(b, "PNG")
        return b.getvalue()


    def size_of(data):
        return Image.open(io.BytesIO(data)).size


    # A mark in the middle of a clear canvas, as Santa Rosa's file held it (168 by 283, the mark 103 by 164 inside).
    clear = Image.new("RGBA", (168, 283), (0, 0, 0, 0))
    ImageDraw.Draw(clear).rectangle((33, 67, 135, 230), fill=(0, 60, 120, 255))
    check("a logo padded with clear margins comes out tight: the mark plus a small pad", size_of(S.to_png(png(clear))) == (109, 170), size_of(S.to_png(png(clear))))
    white = Image.new("RGB", (170, 100), (255, 255, 255))
    ImageDraw.Draw(white).rectangle((10, 22, 158, 77), fill=(120, 20, 30))
    check("a logo padded with white margins comes out tight too", size_of(S.to_png(png(white))) == (155, 62), size_of(S.to_png(png(white))))
    tight = Image.new("RGBA", (120, 40), (0, 60, 120, 255))
    check("a logo with no margin is unchanged", size_of(S.to_png(png(tight))) == (120, 40), size_of(S.to_png(png(tight))))
    once = S.to_png(png(clear))
    check("a trimmed logo trimmed again is unchanged (the files on disk were re-trimmed once)", size_of(S.to_png(once)) == size_of(once))
    small = Image.new("RGBA", (60, 60), (0, 0, 0, 0))
    ImageDraw.Draw(small).rectangle((20, 20, 39, 39), fill=(0, 60, 120, 255))
    check("nothing is scaled up: a small mark keeps its own pixels", size_of(S.to_png(png(small))) == (24, 24), size_of(S.to_png(png(small))))
    ghost = Image.new("RGBA", (100, 60), (0, 0, 0, 0))
    ImageDraw.Draw(ghost).rectangle((20, 15, 79, 44), fill=(255, 255, 255, 255))
    check("a white mark on a clear background is kept, never trimmed away", size_of(S.to_png(png(ghost))) == (64, 34), size_of(S.to_png(png(ghost))))
    half = Image.new("RGBA", (100, 60), (0, 0, 0, 0))
    ImageDraw.Draw(half).rectangle((20, 15, 49, 44), fill=(255, 255, 255, 255))
    ImageDraw.Draw(half).rectangle((50, 15, 79, 44), fill=(0, 60, 120, 255))
    check("a mark with a white part on a clear background keeps its white part", size_of(S.to_png(png(half))) == (64, 34), size_of(S.to_png(png(half))))
    emblem = Image.new("RGB", (100, 100), (255, 255, 255))
    ImageDraw.Draw(emblem).ellipse((0, 0, 99, 99), fill=(0, 46, 103))
    check("a mark that reaches the edge of a white picture is unchanged", size_of(S.to_png(png(emblem))) == (100, 100), size_of(S.to_png(png(emblem))))
    big = Image.new("RGBA", (1200, 600), (0, 0, 0, 0))
    ImageDraw.Draw(big).rectangle((300, 200, 899, 399), fill=(0, 60, 120, 255))
    check("the trim comes before the size cap, so a big padded logo keeps the most detail", size_of(S.to_png(png(big))) == (400, 144), size_of(S.to_png(png(big))))
    logo_dir = os.path.join(ROOT, "library", "my-cpl-story", "logos")
    loose = []
    for f in sorted(os.listdir(logo_dir)):
        im = Image.open(os.path.join(logo_dir, f))
        im.load()
        if S.trim_logo(im).size != im.size:
            loose.append(f)
    check("every logo on the page is already trimmed (one on disk is not fetched again)", not loose, loose)

    tab = open(os.path.join(ROOT, "cpl_stories.js"), encoding="utf-8").read()
    # Sam, 2026-12-18 (on #5045): no explanatory text on the previews; the panel's top line says what the sync does.
    check("the manager's top line says what the sync does (S814; the preview note went on Sam's 2026-12-18 ask)",
          "Publish, Hide and edits to a story already public reach the public pages at the next Stories sync." in tab
          and "A story already on the pages shows its saved changes after the next sync." not in tab
          and "A story set to Published reaches them" not in tab)

    wf = open(os.path.join(ROOT, ".github", "workflows", "stories-sync.yml"), encoding="utf-8").read()
    # A hand run writes by default (S815): the form's default was preview, so a run Sam started by hand to carry a saved
    # change wrote nothing. Preview stays a choice.
    check("the workflow runs hourly and by dispatch, main-only, in live-counts, a dispatch writes by default and preview is a choice",
          "workflow_dispatch" in wf and "cron: '23 * * * *'" in wf and "refs/heads/main" in wf
          and "environment: live-counts" in wf and 'default: "on"' in wf and "default: preview" not in wf
          and 'options: ["on", preview]' in wf)
    check("the workflow writes only on mode=on or the hourly run",
          "--write" in wf and wf.count("github.event_name == 'schedule' || inputs.mode == 'on'") == 2
          and "github.event_name != 'schedule' && inputs.mode != 'on'" in wf)
    check("a run that pushed deploys Pages (a GITHUB_TOKEN push starts no workflow)",
          "gh workflow run pages.yml --ref main" in wf and "steps.push.outputs.pushed == '1'" in wf and "actions: write" in wf)

print("\n%d/%d checks passed" % (count[0] - len(fails), count[0]))
sys.exit(1 if fails else 0)
