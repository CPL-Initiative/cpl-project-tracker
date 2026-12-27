// story_hero.js — the My CPL Story hero, shared by every public view with a hero (S815, 2026-12-15).
//
// Sam, 2026-12-11, on the Team Library: "Looks so great with the mini stories in the hero. Let's make that the rule for
// all the views with the hero"; then 2026-12-15: "I want all public cobi views that use a hero to use the stories
// instead of static pics". This file owns what those heroes share: the read of the stories from the story view itself
// (var S in library/my-cpl-story/index.html, which the Stories sync writes in the manager's order, without Hidden or
// consent-withdrawn stories), the framing each photo needs (FRAME, equal to library.js HERO_FRAME;
// tests/funding_story_hero.test.js fails when the two differ), the rotation (7 seconds each; each page fades its own
// slides in 1.2 seconds), Pause photos, the pause while the browser tab is hidden, and reduced motion (one photo, no
// Pause). Each page keeps its own layout, wash, title and CSS, and calls mount() with the elements to fill.
//
// Loaded by funding-model/index.html (with funding-model/story_hero.js, the funding page's layout),
// library/index.html (the CPL Library) and library/adopt/index.html (the Credential Catalog).
// With no stories, a failed read, or no script at all, a page's photo frame stays empty: its wash and title, no image.
// Test: tests/story_hero_shared.test.js
(function () {
  "use strict";
  var MS = 7000;
  var FRAME = {
    valencia: { contain: true, ds: "1.2", d0: "100% 0%", bg: "black" },
    ismael: { dy: "62%", py: "55%" }, brody: { dy: "27%", py: "29%" }, luis: { dy: "20%", py: "22%" },
    christian: { dy: "30%", py: "30%" }, randy: { dy: "22%", py: "22%" }, matthewm: { dy: "9%", py: "16%" }, april: { dy: "60%", py: "40%" },
    jorge: { dy: "70%", py: "30%" }, garet: { dy: "70%", py: "22%" }, corey: { dy: "80%", py: "32%" }, koa: { dy: "42%", py: "42%" },
    santiagojr: { dy: "30%", py: "27%", ds: "1.65", ps: "1.65", d0: "56% 38%" }, santiagosr: { dy: "30%", py: "27%", ds: "1.65", ps: "1.65", d0: "28% 38%" },
    nadine: { dy: "12%", py: "15%" }, brandon: { dy: "55%", py: "52%" }, josias: { dy: "20%", py: "22%" }, haley: { dy: "75%", py: "70%" },
    marth: { dy: "90%", py: "42%" }, matthewh: { dy: "22%", py: "16%" }, johnn: { dy: "55%", py: "55%", ds: "1.65", ps: "1.65", d0: "45% 55%" },
    kevin: { contain: true, bg: "kevin" }, eric: { dy: "80%", py: "32%" }, connor: { dy: "90%", py: "28%" },
    julio: { dy: "60%", py: "60%", ds: "1.65", ps: "1.65", d0: "50% 62%" }, david: { dy: "80%", py: "42%" }, joey: { dy: "30%", py: "12%" },
    darrell: { dy: "40%", py: "42%" }, mauricio: { dy: "40%", py: "40%" }, harold: { dy: "60%", py: "55%" }, johnr: { dy: "85%", py: "80%" },
    jason: { dy: "30%", py: "32%" }, rocio: { dy: "40%", py: "42%" }, juan: { dy: "30%", py: "30%" }, sierra: { dy: "75%", py: "70%" },
    doron: { dy: "80%", py: "32%" }, perry: { dy: "75%", py: "70%" }
  };
  // The phone band's own vertical framing, where a face sits too low for the band (Sam, 2026-12-12, on the funding
  // hero: "move david up if possible"). band(p) sets it as --by on the slide, which only a phone band reads (the funding
  // hero's and the Hero header's); every other photo keeps its FRAME dy. Moved here from funding-model/story_hero.js
  // (S849) so the preview's Hero header frames the band as the funding page does.
  var BAND_Y = { david: "80%" };
  function band(p) { return p && BAND_Y[p.k] ? ["--by:" + BAND_Y[p.k]] : []; }
  // The caption under the name (UI spec v8, 2026-12-18, item 11, a standing rule on every surface): the units as plain
  // text right before the program or pathway, never a chip ("15 units in Wastewater Professional → College Graduate").
  // With no path it reads as it did before the rule (the units of CPL, their note, then the college); with no unit
  // count, the path, else the college.
  function units(p) {
    return p.units ? p.units + " units" : (p.unitsLabel && p.unitsLabel.indexOf("TBD") < 0 ? p.unitsLabel : "");
  }
  function caption(p) {
    var u = units(p), path = String(p.path || "").trim();
    if (path) return u ? u + " in " + path : path;
    var lead = p.units ? p.units + " units of CPL" + (p.unitsNote ? " " + p.unitsNote : "") : u;
    return lead ? lead + " at " + p.college : (p.college || "");
  }
  // The stories, in the story view's order, less any without a key or a photo and the closing call-to-action card.
  function parse(html) {
    var at = String(html || "").indexOf("var S=");
    if (at < 0) return null;
    try {
      var S = JSON.parse(String(html).slice(at + 6).split("\n")[0].replace(/;\s*$/, ""));
      return Array.isArray(S) ? S.filter(function (p) { return p && p.k && p.photo && !/_cta\./.test(p.photo); }) : null;
    } catch (e) { return null; }
  }
  // The story's college logo (2026-12-15: every story hero shows the college logo just below the headline):
  // one <img class="sh-logo"> with the college in its alt, its path the entry's logo (relative to the
  // story view) under dir, the page's own folder for the story view. A story with no logo gets nothing; an image that
  // fails to load removes itself. Each page sizes it and gives it a light plate in Dark from its own CSS.
  function logo(p, dir) {
    if (!p || !p.logo) return null;
    var img = document.createElement("img");
    img.className = "sh-logo"; img.alt = (p.college || "College") + " logo"; img.decoding = "async";
    img.addEventListener("error", function () { if (img.parentNode) img.parentNode.removeChild(img); });
    img.src = (dir || "") + p.logo;
    return img;
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function el(x) { return !x ? null : typeof x === "string" ? document.querySelector(x) : x; }
  // One slide per story: a frame holding a decorative photo (alt=""), its framing carried as CSS variables the page's
  // own rules read (--dy and --py the vertical position on desktop and phone, --ds and --ps a scale, --do its origin),
  // "contain" to show the whole photo on its own edge color ("bg-black", "bg-kevin").
  // A story whose framing a person set in the My CPL Stories manager carries it on its entry (frame: x, y, py, z, fit;
  // S822, 2026-12-16, Sam: "they come in zoomed with no room to crop (or zoom out)"). That frame wins over FRAME: --dx
  // the horizontal position, --do and --po the scale's origin on desktop and phone, and "fit" to show the whole photo
  // over a soft blurred copy of itself (sh-back, decorative). An entry without one is framed exactly as before.
  function num(v, d, lo, hi) { v = parseFloat(v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; }
  // One surface's frame (UI spec v8, 2026-12-18, item 10): the Hero header's values (the entry's top level), with the
  // surface's own (frame.s.story, .fact, .web) on top where a person framed it on its own. surf() of "hero" is the top.
  function surf(e, name) {
    if (!e || typeof e !== "object") return null;
    var o = {}, k, own = name && name !== "hero" && e.s && typeof e.s === "object" ? e.s[name] : null;
    for (k in e) if (k !== "s") o[k] = e[k];
    if (own && typeof own === "object") for (k in own) o[k] = own[k];
    return o;
  }
  // The nudge (sx, sy: percent of the photo box, right and down) moves the photo inside its box, and a soft blurred
  // copy of the same photo fills what it uncovers: the left-edge safe zone (sx 15, item 5) and a raised face (zoom with
  // a negative sy, item 10). It rides on the individual translate property, so each page's own transform (its scale or
  // slow zoom) is untouched, and the backdrop's look is inline, so a page needs no rule for it.
  var BACK = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 50%;transform:scale(1.15);transform-origin:50% 50%;filter:blur(18px) brightness(.8)";
  function nudge(e) {
    var sx = num(e && e.sx, 0, -30, 40), sy = num(e && e.sy, 0, -40, 40);
    return sx || sy ? "translate:" + sx + "% " + sy + "%" : "";
  }
  function framing(p) {
    var e = p && p.frame;
    if (e && typeof e === "object") {
      var x = num(e.x, 50, 0, 100), y = num(e.y, 35, 0, 100), py = num(e.py, y, 0, 100), z = num(e.z, 100, 100, 300) / 100, nd = nudge(e);
      return { cls: e.fit ? " fit" : "", back: !!e.fit || !!nd, nudge: nd,
        vars: ["--dx:" + x + "%", "--dy:" + y + "%", "--py:" + py + "%", "--ds:" + z, "--ps:" + z, "--do:" + x + "% " + y + "%", "--po:" + x + "% " + py + "%"] };
    }
    var f = FRAME[p.k] || {}, v = [];
    if (f.dy) v.push("--dy:" + f.dy); if (f.py) v.push("--py:" + f.py); if (f.ds) v.push("--ds:" + f.ds);
    if (f.ps) v.push("--ps:" + f.ps); if (f.d0) v.push("--do:" + f.d0);
    return { cls: (f.contain ? " contain" : "") + (f.bg ? " bg-" + f.bg : ""), back: false, vars: v };
  }
  // ── A crop for each view (Sam, 2026-12-18, r-stories-per-view-crop-sam-2026-12-18) ─────────────────────────────
  // "another way would be for me to be able to position the pic in each preview", then "could we just use a tradition
  // crop method for each view?", and "keep the focus point so when people resize their screen the image tries to keep
  // the focal point as much as possible". The manager saves one rectangle per view (cpl_stories.crops, fractions of
  // the original photo) and one focus point (frame dx, dy); the Stories sync carries them on the story's entry as
  // crops {view: {x, y, w, h}} and focus {x, y}. VIEWS holds each view's frame shape (width over height): the crop box
  // is locked to it. A view with no crop keeps today's framing (framing() above), so nothing changes until a person
  // crops that view.
  //
  // Drawing a crop. The crop region, scaled to cover the frame, is a box of the crop's shape A: as wide as the frame or
  // as tall, whichever covers it (container query units of the frame, .shc). When the frame has the crop's shape, the
  // box is the frame and the view shows the rectangle exactly. When it does not (a resized window, a breakpoint, a card
  // that stretches), the box is trimmed on the axis that overflows, and it sits the way object-position would place
  // the focus point: the point at fraction p of the crop meets fraction p of the frame, so the trim comes off the side
  // away from the focus point and the focus point never leaves the frame. cropWindow() is the same arithmetic in
  // numbers (tests/cpl_stories_crop.test.js).
  var VIEWS = { hero_desktop: 1.55, hero_phone: 1.83, story_desktop: 0.9, story_phone: 1.79, fact_card: 4 / 3, website_card: 3 };
  function r4(n) { return Math.round(n * 10000) / 10000; }
  // A saved crop, or null: four fractions, inside the photo, at least 2% of it each way.
  function cropOf(c) {
    if (!c || typeof c !== "object") return null;
    var x = parseFloat(c.x), y = parseFloat(c.y), w = parseFloat(c.w), h = parseFloat(c.h);
    if (![x, y, w, h].every(isFinite) || w < 0.02 || h < 0.02) return null;
    x = Math.max(0, Math.min(1 - w, x)); y = Math.max(0, Math.min(1 - h, y));
    if (x + w > 1.0001 || y + h > 1.0001) return null;
    return { x: r4(x), y: r4(y), w: r4(Math.min(1, w)), h: r4(Math.min(1, h)) };
  }
  function focusOf(f) {
    if (!f || typeof f !== "object") return null;
    var x = parseFloat(f.x), y = parseFloat(f.y);
    return isFinite(x) && isFinite(y) ? { x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)) } : null;
  }
  // Where the focus point sits inside the crop, 0 to 1 each way (the middle when there is none or it lies outside).
  function inCrop(c, f) {
    var cl = function (n) { return r4(Math.max(0, Math.min(1, n))); };
    return f ? { px: cl((f.x - c.x) / c.w), py: cl((f.y - c.y) / c.h) } : { px: 0.5, py: 0.5 };
  }
  // The part of the photo a frame fw by fh shows for a crop of shape A: x, y, w, h as fractions of the photo.
  function cropWindow(A, c, f, fw, fh) {
    c = cropOf(c); if (!c || !(fw > 0) || !(fh > 0)) return null;
    var bw = Math.max(fw, fh * A), bh = Math.max(fh, fw / A), p = inCrop(c, focusOf(f));
    var u = (bw - fw) * p.px / bw, v = (bh - fh) * p.py / bh;
    return { x: c.x + u * c.w, y: c.y + v * c.h, w: c.w * fw / bw, h: c.h * fh / bh };
  }
  // One crop layer: the frame-filling box and the photo inside it. cls places it (sh-d560 desktop only, and so on).
  function cropLayer(src, c, f, A, cls, extra) {
    var p = inCrop(c, f), fx = f ? r4(f.x * 100) : 50, fy = f ? r4(f.y * 100) : 50;
    return '<div class="shc' + (cls ? " " + cls : "") + '" data-crop="' + [c.x, c.y, c.w, c.h].join(",") + '" style="--A:' + r4(A) + ";--x:" + c.x + ";--y:" + c.y +
      ";--w:" + c.w + ";--h:" + c.h + ";--px:" + p.px + ";--py:" + p.py + ";--fx:" + fx + "%;--fy:" + fy + '%;--ds:1;--ps:1"><div class="shc-box">' +
      '<img class="shc-img" src="' + src + '" alt="" decoding="async"' + (extra || "") + "></div></div>";
  }
  // The rules every page with a cropped photo needs (injected once by cropCss(doc), or inlined by a page that draws
  // its own markup). The fallback size comes first: a browser without container query units shows the crop stretched
  // to the frame instead of nothing. The photo's rules outrank each page's own (.shh-slide img, .hero-slide img), and
  // its transform origin is the focus point, so a page's slow zoom grows from the face (transform alone is left
  // unforced for that zoom; the layer sets --ds and --ps to 1 so a page's own scale rule draws it at 1).
  var CROP_CSS = ".shc{position:absolute;inset:0;overflow:hidden;container-type:size;}" +
    ".shc>.shc-box{position:absolute;left:0;top:0;width:100%;height:100%;" +
      "width:max(100cqw,calc(100cqh*var(--A)));height:max(100cqh,calc(100cqw/var(--A)));" +
      "left:calc((100cqw - max(100cqw,calc(100cqh*var(--A))))*var(--px));top:calc((100cqh - max(100cqh,calc(100cqw/var(--A))))*var(--py));}" +
    ".shc>.shc-box>img.shc-img{position:absolute!important;display:block!important;right:auto!important;bottom:auto!important;margin:0!important;padding:0;border:0;" +
      "max-width:none!important;max-height:none!important;min-width:0!important;min-height:0!important;" +
      "width:calc(100%/var(--w))!important;height:calc(100%/var(--h))!important;left:calc(var(--x)/var(--w)*-100%)!important;top:calc(var(--y)/var(--h)*-100%)!important;" +
      "object-fit:fill!important;object-position:0 0!important;transform:none;scale:none!important;translate:none!important;transform-origin:var(--fx) var(--fy)!important;clip-path:none!important;opacity:1;}" +
    "@media (min-width:561px){.sh-p560{display:none!important;}}@media (max-width:560px){.sh-d560{display:none!important;}}" +
    "@media (min-width:901px){.sh-p900{display:none!important;}}@media (max-width:900px){.sh-d900{display:none!important;}}";
  function cropCss(doc) {
    doc = doc || document;
    if (!doc || doc.getElementById("shc-css")) return CROP_CSS;
    var st = doc.createElement("style"); st.id = "shc-css"; st.textContent = CROP_CSS;
    (doc.head || doc.documentElement).appendChild(st);
    return CROP_CSS;
  }
  // A slide's photo for a pair of views (desktop, phone) split at bp pixels: each view with a crop draws it; a view
  // without one draws old (today's markup, in a full-size layer shown at that width only). No crop at all: null, and
  // the caller draws today's markup unchanged.
  function cropped(p, src, dKey, pKey, bp, old, extra) {
    var cs = (p && p.crops) || {}, d = cropOf(cs[dKey]), ph = cropOf(cs[pKey]), f = focusOf(p && p.focus);
    if (!d && !ph) return null;
    var lay = function (c, key, side) {
      var cls = "sh-" + side + bp;
      return c ? cropLayer(src, c, f, VIEWS[key], cls, extra) : '<div class="' + cls + '" style="position:absolute;inset:0">' + old + "</div>";
    };
    return lay(d, dKey, "d") + lay(ph, pKey, "p");
  }
  function oldPhoto(fr, src, lazy) {
    return (fr.back ? '<img class="sh-back" src="' + src + '" alt="" aria-hidden="true" decoding="async" loading="lazy"' +
        (fr.nudge ? ' style="' + BACK + '"' : "") + ">" : "") +
      '<img src="' + src + '" alt="" decoding="async"' + (lazy ? ' loading="lazy"' : "") + (fr.nudge ? ' style="position:relative;' + fr.nudge + '"' : "") + ">";
  }
  function slides(stories, o) {
    var any = false;
    var out = stories.map(function (p, n) {
      var fr = framing(p), v = fr.vars.concat(band(p)), src = esc(o.dir + p.photo);
      if (o.vars) v = v.concat(o.vars(p) || []);
      var old = oldPhoto(fr, src, n), crop = cropped(p, src, "hero_desktop", "hero_phone", 560, old, n ? ' loading="lazy"' : "");
      if (crop) any = true;
      return '<div class="' + o.slide + fr.cls + (n ? "" : " " + o.on) + '" data-story="' + esc(p.k) + '"' +
        (v.length ? ' style="' + v.join(";") + '"' : "") + ">" + (crop || old) + "</div>";
    }).join("");
    if (any) cropCss();
    return out;
  }
  // mount(o) fills one hero. o.dir is the story view's folder (ending in /); o.photo the frame the slides go in (an
  // element or a selector); o.name, o.cap and o.head the elements the showing story's words go in; o.pause the Pause
  // photos button; o.slide and o.on the slide's class and its showing class (default "sh-slide" and "on"). o.ready, when
  // given, runs once the stories are read and before anything is drawn (a page draws its frame there); returning false
  // stops the mount. o.fail runs when there is nothing to show. o.stories skips the read (tests).
  // ── The story against the curve (Sam, S848, 2026-12-21) ────────────────────────────────────────────────────────
  // Sam, with a screenshot of the funding hero: "here's a screenshot of how the hero story should wrap against the
  // pic", then "my bad for not starting with the library version and then publishing it out to all views". A page whose
  // story sits beside the curved photo passes mount() o.hug = { hero, sig, mark } (the photo is o.photo), and every
  // line of the story ends HUG_PAD (36px, the funding hero's GAP) short of the photo's curve and clear of the My CPL
  // Story mark. Sam, the same day: "the funding view is good as is and is currently the model for the library
  // preview"; then "Match funding on all" (no ring, no left-edge wash, the funding gap). hug() moves the story's right edge to the photo's center and floats a shape cut
  // to the slides' ellipse (67% 60% at 75% 50%) beside the words; it reruns on each story, logo load, resize, font
  // load and hero resize (Ask Sierra opening the side bar), and clears itself where the page stacks the photo above the
  // story or has no layout. The funding hero's own hug() (funding-model/story_hero.js) adds its cards' rules to the same
  // shape.
  var STEP = 4, HUG_PAD = 36;
  function hugCss() {
    if (document.getElementById("sh-hug-css")) return;
    var st = document.createElement("style");
    st.id = "sh-hug-css";
    st.textContent = ".sh-hugging{display:block!important;max-width:none!important}" +
      ".sh-hugging>p+p,.sh-hugging>.sh-logo{margin-top:4px}" +
      ".sh-hugging>.sh-logo{display:inline-block!important;vertical-align:top}" +
      ".sh-hugf{display:none}.sh-hugging>.sh-hugf{display:block;float:right}";
    document.head.appendChild(st);
  }
  // The curve itself, shared by every hero that hugs it (the funding hero's hug() calls these too, S849): curve(pr,
  // mr, gap) is the x one pad short of the slides' ellipse at page height y, and clear of the mark's box mr; its .cx
  // is the photo's center. narrowest() is the curve's leftmost x over a band of the story's height, and shapeFloat()
  // cuts the float to the curve from there, so each line of the story ends one pad short of the photo.
  function curve(pr, mr, gap) {
    var cx = pr.left + pr.width * 0.75, rx = pr.width * 0.67, cy = pr.top + pr.height / 2, ry = pr.height * 0.6;
    var edge = function (y) {
      var d = Math.min(1, Math.abs(y - cy) / ry), x = cx - rx * Math.sqrt(1 - d * d) - gap;
      if (mr && mr.width && y >= mr.top - 8 && y <= mr.bottom) x = Math.min(x, mr.left - 16);  // and clear of the mark
      return x;
    };
    edge.cx = cx;
    return edge;
  }
  function narrowest(edge, top, h) {
    var minx = edge.cx;
    for (var y = 0; y <= h; y += STEP) minx = Math.min(minx, edge(top + y));
    return minx;
  }
  function shapeFloat(f, edge, top, h, minx) {
    var w = Math.max(0, edge.cx - minx), pts = [];
    for (var y = 0; y <= h; y += STEP) pts.push(Math.max(0, edge(top + y) - minx).toFixed(1) + "px " + y + "px");
    pts.push(w.toFixed(1) + "px " + h.toFixed(1) + "px", w.toFixed(1) + "px 0px");
    f.style.cssText = "width:" + w.toFixed(1) + "px;height:" + h.toFixed(1) + "px;shape-outside:polygon(" + pts.join(",") + ")";
    f.setAttribute("data-shape", pts.join(","));  // the same polygon, readable where a browser has no shapes (the test)
    return w;
  }
  function hug(o) {
    o = o || {};
    var sec = el(o.hero), sig = el(o.sig), ph = el(o.photo), gap = o.gap == null ? HUG_PAD : o.gap;
    if (!sec || !sig || !ph || sig.hidden) return;
    hugCss();
    var f = sig.querySelector(".sh-hugf");
    if (!f) {
      f = document.createElement("span");
      f.className = "sh-hugf";
      f.setAttribute("aria-hidden", "true");
      sig.insertBefore(f, sig.firstChild);
    }
    sig.classList.remove("sh-hugging");
    sig.style.marginRight = sig.style.width = "";
    f.removeAttribute("style");
    f.removeAttribute("data-shape");
    var win = document.defaultView || window, pr = ph.getBoundingClientRect(), s0 = sig.getBoundingClientRect();
    if (!(pr.width > 0 && pr.height > 0)) return;  // no layout (a test DOM): the story keeps its straight edge
    if (win.matchMedia && win.matchMedia("(max-width:760px)").matches) return;  // a phone: the page's own band layout
    if (s0.top >= pr.bottom - 1) return;           // stacked: the photo sits above the story
    var m0 = parseFloat(win.getComputedStyle(sig).marginRight) || 0, areaRight = s0.right + m0, left = sec.getBoundingClientRect().left;
    var mk = el(o.mark);
    sig.classList.add("sh-hugging");
    for (var pass = 0; pass < 6; pass++) {
      pr = ph.getBoundingClientRect();
      var edge = curve(pr, mk ? mk.getBoundingClientRect() : null, gap), cx = edge.cx;
      sig.style.width = Math.max(0, cx - left) + "px";
      sig.style.marginRight = (areaRight - cx) + "px";
      var sr = sig.getBoundingClientRect(), h = sr.height - (parseFloat(win.getComputedStyle(sig).paddingBottom) || 0);
      shapeFloat(f, edge, sr.top, h, narrowest(edge, sr.top, h));
      var p2 = ph.getBoundingClientRect();
      if (Math.abs(sig.getBoundingClientRect().height - sr.height) <= 1 && Math.abs(p2.height - pr.height) <= 1) break;  // settled
    }
  }
  // Rerun the hug on the next frame whenever the page's size or fonts change.
  function hugWatch(run, hero) {
    var queued = false, later = function () {
      if (queued) return;
      queued = true;
      var go = function () { queued = false; run(); };
      if (window.requestAnimationFrame) window.requestAnimationFrame(go); else window.setTimeout(go, 16);
    };
    window.addEventListener("resize", later);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
    if (hero && window.ResizeObserver) new window.ResizeObserver(later).observe(hero);  // Ask Sierra opening narrows the page
    return later;
  }
  function mount(o) {
    o = o || {};
    o.slide = o.slide || "sh-slide"; o.on = o.on || "on"; o.dir = o.dir || "";
    var st = { stories: null, i: 0, timer: null, paused: false, live: false, failed: false };
    var api = { state: st, show: show, play: play, pause: pause, stop: stop };
    var reduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
    var clips = [], pb = null;
    var hugged = o.hug ? function () { hug({ hero: o.hug.hero, sig: o.hug.sig, photo: o.photo, mark: o.hug.mark, gap: o.hug.gap }); } : null;
    function sign(n) {
      var p = st.stories[n], set = function (x, t) { x = el(x); if (x) x.textContent = t; };
      set(o.cap, caption(p)); set(o.head, p.head || "");
      // The name opens the full story (item 12); the rotation pauses while it is open and picks up after.
      if (el(o.name)) nameButton(el(o.name), p, { dir: o.dir, onopen: function () { st.open = true; stop(); }, onclose: function () { st.open = false; play(); } });
      var h = el(o.head), was = h && h.nextElementSibling, img;
      if (was && was.classList.contains("sh-logo")) was.parentNode.removeChild(was);
      if (h && (img = logo(p, o.dir))) h.insertAdjacentElement("afterend", img);
      if (o.shown) o.shown(p, n);  // a page that lays the story out to its text (the funding hero's curve, S844)
      if (img && o.shown && !img.complete) img.addEventListener("load", function () { o.shown(p, n); });
      if (hugged) { hugged(); if (img && !img.complete) img.addEventListener("load", hugged); }
    }
    function show(n) {
      if (!clips.length) return;
      n = ((n % clips.length) + clips.length) % clips.length;
      Array.prototype.forEach.call(clips, function (c, k) { c.classList.toggle(o.on, k === n); });
      st.i = n; sign(n);
    }
    function stop() { if (st.timer) window.clearInterval(st.timer); st.timer = null; st.live = false; }
    function play() {
      stop();
      if (st.paused || st.open || reduce.matches || clips.length < 2) return;
      st.timer = window.setInterval(function () { show(st.i + 1); }, MS);
      st.live = true;
    }
    function paint() { if (pb) pb.textContent = st.paused ? "Play photos" : "Pause photos"; }
    function pause() { st.paused = true; stop(); paint(); }
    function resume() { st.paused = false; paint(); play(); }
    function fail() { st.failed = true; var b = el(o.pause); if (b) b.hidden = true; if (o.fail) o.fail(); return api; }
    function build(stories) {
      if (!stories || !stories.length) return fail();
      if (o.ready && o.ready(stories) === false) return api;
      var frame = el(o.photo);
      if (!frame || frame.querySelector("." + o.slide)) return api;
      st.stories = stories;
      frame.insertAdjacentHTML("afterbegin", slides(stories, o));
      clips = frame.querySelectorAll("." + o.slide);
      pb = el(o.pause);
      if (pb) {
        pb.hidden = clips.length < 2 || !!reduce.matches;
        pb.addEventListener("click", function () { if (st.paused) resume(); else pause(); });
        paint();
      }
      document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else play(); });
      if (hugged) hugWatch(hugged, el(o.hug.hero));
      sign(0); play();
      return api;
    }
    if (o.stories) { api.ready = Promise.resolve(build(o.stories)); return api; }
    var b0 = el(o.pause); if (b0) b0.hidden = true;
    if (!window.fetch) { api.ready = Promise.resolve(fail()); return api; }
    api.ready = window.fetch(o.dir + "index.html")
      .then(function (r) { return r && r.ok ? r.text() : ""; })
      .then(function (h) { return build(parse(h)); }, function () { return fail(); });
    return api;
  }

  // ── The Hero header (UI spec v8, 2026-12-18, item 5; the funding hero's look, S848) ────────────────────────────
  // One drawing of the hero every Hero header view shares: the My CPL Stories preview draws it, and the live heroes
  // (the funding page, the CPL Library, the Credential Catalog) take what is curated there (Sam, 2026-12-21: "the
  // preview view should always be delivered in the prod views"). Sam the same day: "the funding view is good as is and
  // is currently the model for the library preview", then "Match funding on all" ("all views that match the type, which
  // in this case is the hero header"; the slide show, MAP website and Fact Sheet keep theirs). So it is the funding
  // hero's: the light COBI hero wash, the title at the left, the photo in the right 42% on its curved leading edge
  // (clip ellipse(67% 60% at 75% 50%)) with no ring and no edge wash, the hero clamp(380px,30vw,520px) tall, the My CPL
  // Story mark on the photo's lower edge 20% in, and at the foot the name, the path and the headline in the serif, with
  // the college logo below, each line held HUG_PAD (36px) short of the curve by hug(). headerCss() is the rules;
  // header(p, o) the markup; wireHeader(root, p, o) adds the logo, makes the name open the full story and runs the hug.
  function headerCss() {
    return ".shh{position:relative;display:block;width:100%;min-height:clamp(380px,30vw,520px);overflow:visible;" +
        "background:radial-gradient(circle at 54% 55%,var(--glow,rgba(205,226,245,.45)),var(--glow-0,rgba(205,226,245,0)) 32%),linear-gradient(90deg,var(--surface,#fff) 0%,var(--surface,#fff) 51%,var(--page,#F5FAFF) 72%,var(--hero-end,#EAF4FB) 100%);" +
        "font-family:Georgia,'Times New Roman',serif;color:var(--heading,#082B61);}" +
      ".shh-photo{position:absolute;top:0;right:0;bottom:0;width:42%;}" +
      ".shh-slide{position:absolute;inset:0;overflow:hidden;clip-path:ellipse(67% 60% at 75% 50%);}" +
      ".shh-slide img{position:relative;display:block;width:100%;height:100%;max-width:none;object-fit:cover;object-position:var(--dx,50%) var(--dy,30%);transform:scale(var(--ds,1));transform-origin:var(--do,50% 50%);}" +
      ".shh-slide.contain img{object-fit:contain;object-position:100% 0%;}" +
      ".shh-slide.fit img{object-fit:contain;}" +
      ".shh-slide img.sh-back{position:absolute;inset:0;object-fit:cover;object-position:50% 50%;transform:scale(1.15);transform-origin:50% 50%;filter:blur(18px) brightness(.8);}" +
      ".shh-slide.bg-black{background:var(--photo-black,#000);}.shh-slide.bg-kevin{background:var(--photo-kevin,#D6C7AB);}" +
      ".shh-markwrap{position:absolute;z-index:3;left:20%;bottom:-22px;pointer-events:none;" +
        "filter:drop-shadow(0 0 2px var(--sig-glow,rgba(255,255,255,.95))) drop-shadow(0 0 7px var(--sig-glow,rgba(255,255,255,.95))) drop-shadow(0 0 14px var(--sig-glow,rgba(255,255,255,.95)));}" +
      ".shh-mark{display:block;width:clamp(200px,19vw,280px);aspect-ratio:1600/484;background:var(--sig-mark,#7A5A14);" +
        "-webkit-mask:var(--sigmask) no-repeat center/contain;mask:var(--sigmask) no-repeat center/contain;transform:rotate(-2deg);}" +
      ".shh-text{position:absolute;inset:0;display:grid;grid-template-columns:minmax(0,58%);grid-template-rows:auto 1fr;padding:clamp(18px,3vw,40px) 0 0 0;}" +
      ".shh-title{margin:0;padding-left:clamp(16px,3vw,40px);text-align:left;font-weight:700;color:var(--title,#072C66);font-size:clamp(2rem,1.2rem + 2.6vw,3.4rem);line-height:.98;letter-spacing:-.035em;}" +
      ".shh-sig{position:relative;z-index:2;align-self:end;justify-self:end;box-sizing:border-box;padding:0 0 24px clamp(16px,3vw,40px);text-align:right;}" +
      ".shh-sig p{margin:0 0 4px;}" +
      ".shh-sig .nm{font-size:clamp(1.6rem,1.2rem + 1.2vw,2.3rem);font-weight:700;line-height:1.05;color:var(--title,#072C66);}" +
      ".shh-sig .cap{font-size:16px;color:var(--heading,#082B61);}" +
      ".shh-sig .hd{font-size:18px;font-style:italic;color:var(--heading,#082B61);}" +
      ".shh-sig .lg{margin:0;}" +
      ".shh-sig .sh-logo{display:inline-block;vertical-align:top;max-height:clamp(40px,2rem + 1.4vw,56px);max-width:min(16rem,100%);width:auto;height:auto;object-fit:contain;margin-top:4px;padding:var(--logo-pad,0);border-radius:4px;background:var(--logo-plate,transparent);}" +
      // A phone (the funding hero's 760px step and its band, Sam 2026-12-12 to 12-16): the title, then a 228px band in
      // the hero's wash, the photo in its left 58% fading into the wash at its right edge, and the words in the right
      // 42% over the band (the name large at the top, the path and headline small, the logo below), the mark on the
      // band's lower right with its tails past the foot.
      "@media (max-width:760px){.shh{display:grid;grid-template-areas:'text' 'photo';grid-template-rows:auto 228px;min-height:0;}.shh-text{display:contents;}" +
        ".shh-title{grid-area:text;padding:24px clamp(16px,4vw,40px) 18px;}" +
        ".shh-photo{grid-area:photo;position:relative;width:auto;min-height:228px;background:var(--surface,#fff);}" +
        ".shh-slide{right:42%;clip-path:none;}" +
        ".shh-slide::after{content:'';position:absolute;inset:0 0 0 auto;width:34%;background:linear-gradient(to left,var(--surface,#fff),transparent);}" +
        ".shh-slide img{object-position:var(--dx,30%) var(--by,var(--dy,30%));transform:scale(var(--ds,1));transform-origin:var(--dx,30%) var(--by,var(--dy,30%));}.shh-slide.contain img{object-position:0% 0%;transform-origin:0% 0%;}" +
        ".shh-sig{grid-area:photo;z-index:3;align-self:stretch;justify-self:end;width:42%;text-align:left;padding:12px 12px 12px 4px;}" +
        ".shh-sig p{margin:0 0 1px;}.shh-sig .nm{font-size:clamp(1.6rem,8.4vw,2.2rem);line-height:1;margin-bottom:4px;overflow-wrap:anywhere;}" +
        ".shh-sig .cap{font-size:12.5px;line-height:1.3;}.shh-sig .hd{font-size:13px;line-height:1.3;}.shh-sig .sh-logo{max-height:40px;}" +
        ".shh-markwrap{z-index:4;bottom:-14px;left:auto;right:10px;filter:none;}.shh-mark{width:clamp(110px,32vw,140px);}}" + CROP_CSS;
  }
  function header(p, o) {
    o = o || {};
    var dir = o.dir || "", fr = framing({ k: p.k, frame: surf(p.frame, "hero") }), bv = fr.vars.concat(band(p)), src = p.photo ? esc((/^(blob:|data:|https?:|\/)/.test(p.photo) ? "" : dir) + p.photo) : "";
    var old = (fr.back ? '<img class="sh-back" src="' + src + '" alt="" aria-hidden="true">' : "") +
      '<img src="' + src + '" alt=""' + (fr.nudge ? ' style="' + fr.nudge + '"' : "") + ">";
    // A crop for the Hero header's desktop or phone shape draws that rectangle (cropped(), above); the other keeps old.
    var crop = src ? cropped(p, src, "hero_desktop", "hero_phone", 560, old, "") : null;
    var slide = src ? '<div class="shh-slide' + fr.cls + '"' + (bv.length ? ' style="' + bv.join(";") + '"' : "") + ">" + (crop || old) + "</div>" : "";
    return '<header class="shh"' + (o.id ? ' id="' + esc(o.id) + '"' : "") + ">" +
      '<div class="shh-photo" aria-hidden="true">' + slide +
      '<span class="shh-markwrap"><span class="shh-mark" style="--sigmask:url(' + esc(dir) + 'assets/sam_signature.png)"></span></span></div>' +
      '<div class="shh-text">' +
      (o.title ? '<h2 class="shh-title">' + esc(o.title) + "</h2>" : "") +
      '<div class="shh-sig"><p class="nm">' + esc(p.name || "") + "</p>" +
      (caption(p) ? '<p class="cap">' + esc(caption(p)) + "</p>" : "") +
      (p.head ? '<p class="hd">' + esc(p.head) + "</p>" : "") +
      "</div></div></header>";
  }
  // The words at the header's foot, held one pad short of the curve by the same hug() the live heroes run.
  function wireHeader(root, p, o) {
    root = typeof root === "string" ? document.querySelector(root) : root;
    if (!root) return null;
    o = o || {};
    var sig = root.querySelector(".shh-sig"), nm = root.querySelector(".shh-sig .nm");
    // The logo just below the headline (the standing rule of 2026-12-15: a preview shows the logo wherever the page does).
    var lg = logo(p, o.dir), hd = sig && sig.querySelector(".hd");
    if (lg && sig) { var wrap = root.ownerDocument.createElement("p"); wrap.className = "lg"; wrap.appendChild(lg); if (hd) hd.insertAdjacentElement("afterend", wrap); else sig.appendChild(wrap); }
    var btn = nm ? nameButton(nm, p, o) : null;
    function place() { hug({ hero: root, sig: sig, photo: root.querySelector(".shh-photo"), mark: root.querySelector(".shh-mark") }); }
    place();
    var imgs = root.querySelectorAll("img"), win = root.ownerDocument.defaultView;
    Array.prototype.forEach.call(imgs, function (i) { if (!i.complete) i.addEventListener("load", place); });
    if (win) win.addEventListener("resize", place);
    if (root.ownerDocument.fonts && root.ownerDocument.fonts.ready) root.ownerDocument.fonts.ready.then(place);
    return { button: btn, place: place };
  }

  // ── The full story, from the student's name (UI spec v8, item 12) ──────────────────────────────────────────────
  // On every Hero header the name is a button; it opens a clean popup with the photo, the name, the units before the
  // program or pathway, the full quote and the college logo. Escape, a click outside or Close dismisses it and focus
  // returns to the name; the hero's rotation pauses while it is open. Its rules are its own (injected once), in the
  // hero's tokens with light fallbacks, so every page draws the same popup. The popup's words are link blue with no line
  // at rest (Sam, 2026-12-27: "take off the underlines on the links and just rely on the blue to indicate clickable");
  // the line returns under the pointer and at keyboard focus. The name takes the ink of the heading it stands in: on the
  // public pages' blue header it rests with no line too (public_band.css), and on a light ground, where nothing else
  // would say that it can be pressed, it keeps one.
  var MODAL_CSS = ".shm-back{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(8,25,51,.55);}" +
    ".shm{position:relative;display:grid;grid-template-columns:minmax(0,42%) minmax(0,1fr);gap:0;width:min(760px,100%);max-height:calc(100vh - 32px);overflow:auto;border-radius:12px;" +
      "background:var(--surface,#fff);color:var(--ink,#17243B);box-shadow:0 18px 48px rgba(0,0,0,.28);font-family:var(--sans,Inter,ui-sans-serif,system-ui,sans-serif);}" +
    ".shm-photo{position:relative;min-height:260px;overflow:hidden;background:#0b0b0b;border-radius:12px 0 0 12px;}" +
    ".shm-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}" +
    ".shm-photo img.sh-back{transform:scale(1.15);filter:blur(18px) brightness(.8);}" +
    ".shm-photo img.shm-main{object-fit:contain;}" +
    ".shm-text{display:grid;align-content:start;gap:10px;padding:28px 28px 24px;}" +
    ".shm-text h2{margin:0;font-family:Georgia,'Times New Roman',serif;font-size:clamp(1.6rem,1.2rem + 1.2vw,2.2rem);line-height:1.05;color:var(--title,#072C66);}" +
    ".shm-cap{margin:0;font-size:1rem;color:var(--heading,#082B61);}" +
    ".shm-hd{margin:0;font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:1.1rem;color:var(--heading,#082B61);}" +
    ".shm-q{margin:0;font-size:1rem;line-height:1.5;}" +
    ".shm-path{margin:0;font-size:1rem;color:var(--heading,#082B61);}" +
    ".shm-units{margin:6px 0 0;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;color:var(--heading,#082B61);}" +
    ".shm-units b{font-family:Georgia,'Times New Roman',serif;font-size:clamp(2.2rem,1.6rem + 1.6vw,3rem);line-height:1;color:var(--title,#072C66);}" +
    ".shm-story{margin:0;padding-top:12px;border-top:1px solid var(--line,#D6DCE5);font-size:1rem;line-height:1.55;}" +
    ".shm-foot{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;margin-top:6px;}" +
    ".shm-more{color:var(--link,#0D5BC6);text-decoration:none;text-underline-offset:3px;min-height:24px;display:inline-flex;align-items:center;}" +
    ".shm-more:focus-visible{outline:3px solid var(--accent,#1671D9);outline-offset:2px;}" +
    ".shm-text .sh-logo{display:block;max-height:52px;max-width:14rem;width:auto;height:auto;object-fit:contain;padding:4px;border-radius:4px;background:#fff;}" +
    ".shm-close{position:absolute;top:10px;right:12px;z-index:2;font:inherit;font-size:.95rem;min-height:28px;padding:2px 10px;border:0;border-radius:999px;background:var(--surface,#fff);" +
      "color:var(--link,#0D5BC6);text-decoration:none;text-underline-offset:3px;cursor:pointer;}" +
    ":is(.shm-more,.shm-close):is(:hover,:focus-visible){text-decoration:underline;}" +
    ".shm-close:focus-visible,.sh-name:focus-visible{outline:3px solid var(--accent,#1671D9);outline-offset:2px;}" +
    ".sh-name{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:inherit;text-decoration:underline;text-decoration-thickness:.06em;text-underline-offset:.14em;}" +
    "@media (max-width:620px){.shm{grid-template-columns:minmax(0,1fr);}.shm-photo{min-height:220px;border-radius:12px 12px 0 0;}}" +
    "@media (prefers-reduced-motion:reduce){.shm-back{transition:none;}}";
  function modalCss(doc) {
    doc = doc || document;
    if (doc.getElementById("shm-css")) return;
    var st = doc.createElement("style"); st.id = "shm-css"; st.textContent = MODAL_CSS;
    (doc.head || doc.documentElement).appendChild(st);
  }
  // story(p, o): opens the popup for one story. o.dir is the story view's folder, o.doc the document, o.from the
  // control focus returns to, o.onopen and o.onclose the hero's pause and resume. Returns { close }.
  function story(p, o) {
    o = o || {};
    var doc = o.doc || document, dir = o.dir || "";
    modalCss(doc);
    var was = doc.querySelector(".shm-back"); if (was) was.parentNode.removeChild(was);
    var back = doc.createElement("div"); back.className = "shm-back";
    var id = "shm-t-" + String(p.k || "s").replace(/[^a-z0-9]/gi, "");
    var src = p.photo ? (/^(blob:|data:|https?:|\/)/.test(p.photo) ? p.photo : dir + p.photo) : "";
    // S844 (Sam, 2026-12-19, "let's roll with that"): the path, the units large, the headline, the whole story, its
    // quote, the logo and "More CPL stories" (the story view, o.more or the story folder's index.html).
    var path = String(p.path || "").trim(), u = p.units ? String(p.units) : "";
    var uWord = u ? (Number(u) === 1 ? "unit" : "units") + " of college credit" : "";
    if (!u && p.unitsLabel && p.unitsLabel.indexOf("TBD") < 0) { u = String(p.unitsLabel); uWord = ""; }
    var more = o.more || dir + "index.html";
    back.innerHTML = '<div class="shm" role="dialog" aria-modal="true" aria-labelledby="' + id + '">' +
      '<button type="button" class="shm-close">Close</button>' +
      (src ? '<div class="shm-photo"><img class="sh-back" src="' + esc(src) + '" alt="" aria-hidden="true"><img class="shm-main" src="' + esc(src) + '" alt="' + esc((p.name || "The student") + ", " + (p.college || "")) + '"></div>' : "") +
      '<div class="shm-text"><h2 id="' + id + '">' + esc(p.name || "") + "</h2>" +
      (path ? '<p class="shm-path">' + esc(path) + "</p>" : (caption(p) ? '<p class="shm-cap">' + esc(caption(p)) + "</p>" : "")) +
      (u ? '<p class="shm-units"><b>' + esc(u) + "</b><span>" + esc(uWord) + "</span></p>" : "") +
      (p.head ? '<p class="shm-hd">' + esc(p.head) + "</p>" : "") +
      (p.story ? '<p class="shm-story">' + esc(p.story) + "</p>" : "") +
      (p.quote ? '<p class="shm-q">\u201C' + esc(p.quote) + "\u201D</p>" : "") +
      '<div class="shm-foot"><a class="shm-more" href="' + esc(more) + '">More CPL stories</a></div></div></div>';
    var lg = logo(p, dir); if (lg) back.querySelector(".shm-foot").insertAdjacentElement("afterbegin", lg);
    (doc.body || doc.documentElement).appendChild(back);
    var dlg = back.querySelector(".shm"), closeBtn = back.querySelector(".shm-close"), done = false;
    function key(e) {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key === "Tab") {  // focus stays in the popup
        var f = dlg.querySelectorAll("button,a[href]"), a = f[0], z = f[f.length - 1];
        if (e.shiftKey && doc.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && doc.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    }
    function close() {
      if (done) return; done = true;
      doc.removeEventListener("keydown", key, true);
      if (back.parentNode) back.parentNode.removeChild(back);
      if (o.from && o.from.focus) o.from.focus();
      if (o.onclose) o.onclose();
    }
    back.addEventListener("click", function (e) { if (e.target === back) close(); });
    closeBtn.addEventListener("click", close);
    doc.addEventListener("keydown", key, true);
    if (o.onopen) o.onopen();
    closeBtn.focus();
    return { close: close, el: back };
  }
  // The name as the button that opens the story (item 12). el is the name's element; returns the button.
  function nameButton(el, p, o) {
    el = typeof el === "string" ? document.querySelector(el) : el;
    if (!el) return null;
    var doc = el.ownerDocument || document, b = doc.createElement("button");
    b.type = "button"; b.className = "sh-name"; b.textContent = p.name || "";
    b.setAttribute("aria-haspopup", "dialog");
    b.addEventListener("click", function () { story(p, { dir: o && o.dir, doc: doc, from: b, onopen: o && o.onopen, onclose: o && o.onclose }); });
    el.textContent = ""; el.appendChild(b);
    modalCss(doc);
    return b;
  }
  window.CPL_STORY_HERO = { VIEWS: VIEWS, cropOf: cropOf, focusOf: focusOf, inCrop: inCrop, cropWindow: cropWindow, cropLayer: cropLayer, cropped: cropped, cropCss: cropCss, CROP_CSS: CROP_CSS, frame: FRAME, framing: framing, surf: surf, nudge: nudge, BACK: BACK, slides: slides, parse: parse, caption: caption, units: units, header: header, headerCss: headerCss, wireHeader: wireHeader, HUG_PAD: HUG_PAD, hug: hug, curve: curve, narrowest: narrowest, shapeFloat: shapeFloat, BAND_Y: BAND_Y, band: band, story: story, nameButton: nameButton, modalCss: modalCss, logo: logo, mount: mount, MS: MS };
})();
