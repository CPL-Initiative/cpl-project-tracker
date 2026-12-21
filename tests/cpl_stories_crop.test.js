// My CPL Stories: a crop for each view (Sam, 2026-12-18, r-stories-per-view-crop-sam-2026-12-18: "could we just use a
// tradition crop method for each view?", then "keep the focus point so when people resize their screen the image tries
// to keep the focal point as much as possible"). What fails without each guard:
//
//   G1-G3  the controls: Crop this view and the focus point show once the crops column is live; Zoom, the nudges, the
//          safe zone, Show the whole photo, the framing box and the signature sliders are gone; before it, all stay.
//   B1-B4  the crop box: it waits for the photo's shape, starts from today's framing, and keeps its view's shape.
//   I1-I4  each view draws its own rectangle: a crop on the Hero header and one on the MAP website card, and changing
//          one leaves the other as it was.
//   R1-R6  resizing from a corner and from an edge keeps the shape; no drag or key takes the box outside the photo.
//   O1-O4  a view with no crop draws today's framing: the same markup as before, and a default rectangle equal to it.
//   F1-F3  the focus point: a frame much narrower than its crop still shows the focus point, trimmed away from it.
//   S1-S4  the slide preview is the slide's true 16 by 9, measured whole; the signature is placed there and saved.
//   P1-P5  the public renderers: the shared hero's slides, the Fact Sheet card, the slide show page and the sync's view
//          list agree with the manager's.
//
// Run from repo root: `node tests/cpl_stories_crop.test.js` (or `npm test`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const read = (f) => fs.readFileSync(f, "utf8");
const SRC = read("cpl_stories.js"), SH_JS = read("library/story_hero.js");
const base = {
  rating: null, status: "Draft", status_why: "", look: [], consent: "", consent_date: null, release: {}, photo_path: null,
  original_path: null, source: "", web: {}, full_story: "", units_note: "", units_label: "", updated_at: "2026-12-18T12:00:00Z"
};
const ROWS = [
  Object.assign({}, base, { id: "11111111-1111-1111-1111-111111111111", story_key: "kim", display_name: "Kim P.", college: "Norco College",
    path: "Medic → Nursing student", units: "12", headline: "Her training counted.", story: "Long story.", quote: "It counted.",
    photo_url: "https://map.rccd.edu/kim.jpg", frame: {} }),
  Object.assign({}, base, { id: "22222222-2222-2222-2222-222222222222", story_key: "johnn", display_name: "John N.", college: "San Bernardino Valley College",
    path: "Wastewater Professional → College Graduate", units: "15", headline: "His license counted.", story: "Long story.", quote: "",
    photo_url: "https://map.rccd.edu/johnn.jpg", frame: {}, status: "Published" })
];
function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status, json: () => Promise.resolve(body),
    text: () => Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)), blob: () => Promise.resolve({}) });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));
function load(hash, opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="cpl-stories-root"></div></body></html>',
    { url: "https://example.org/cpl-project-tracker/" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, sent = [];
  w.localStorage.setItem("cpl_team_pass", "the-phrase");
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.CPL_SESSION = { viewAddress: () => {},
    arrival: (tab) => { const h = w.location.hash.replace(/^#/, ""); return h.indexOf(tab + "/") === 0 ? h.slice(tab.length + 1).split("/").map(decodeURIComponent) : null; } };
  w.CPL_TABS = { current: () => "cpl-stories" };
  w.fetch = function (url, init) {
    url = String(url); init = init || {};
    const method = init.method || "GET";
    sent.push({ url, method, body: init.body });
    if (/\/storage\/v1\/object\//.test(url)) return response(400, { error: "not_found" });
    if (/my-cpl-story\/index\.html/.test(url)) return response(200, 'var S=[{"k":"johnn","name":"John","college":"San Bernardino Valley College","photo":"photos/johnn.jpg"}];\n');
    if (/cpl_story_audiences/.test(url)) return response(200, []);
    if (method === "GET") return response(200, JSON.parse(JSON.stringify(ROWS.map((r) => Object.assign({ photos: [], show_logo: false }, opts.noCrops ? {} : { crops: {} }, r)))));
    return response(201, [Object.assign({ updated_at: "2026-12-18T13:00:00Z" }, JSON.parse(init.body))]);
  };
  const sh = w.document.createElement("script"); sh.textContent = SH_JS; w.document.body.appendChild(sh);
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, doc: w.document, sent, M: w.CPL_STORIES_TAB };
}
function click(m, sel) { const b = m.doc.querySelector(sel); if (b) b.dispatchEvent(new m.w.MouseEvent("click", { bubbles: true })); return !!b; }
function key(m, el, k, shift) { el.dispatchEvent(new m.w.KeyboardEvent("keydown", { key: k, shiftKey: !!shift, bubbles: true })); }
// The photo arrives: its natural size is set and its load event fires (jsdom fetches no pictures).
function photoLoads(m, w, h) {
  const img = m.doc.getElementById("cst-lens-img");
  Object.defineProperty(img, "naturalWidth", { value: w, configurable: true });
  Object.defineProperty(img, "naturalHeight", { value: h, configurable: true });
  img.dispatchEvent(new m.w.Event("load"));
}
// The crop box sits over a photo drawn 300 by 400 (the photo's own shape, 3 by 4).
function sized(m) { const lb = m.doc.getElementById("cst-lensbox"); lb.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 400, right: 300, bottom: 400 }); return lb; }
function drag(m, target, from, to) {
  target.dispatchEvent(new m.w.MouseEvent("pointerdown", { bubbles: true, clientX: from[0], clientY: from[1] }));
  m.doc.dispatchEvent(new m.w.MouseEvent("pointermove", { bubbles: true, clientX: to[0], clientY: to[1] }));
  m.doc.dispatchEvent(new m.w.MouseEvent("pointerup", { bubbles: true, clientX: to[0], clientY: to[1] }));
}
const near = (a, b, e) => Math.abs(a - b) <= (e || 0.002);
const shapeOf = (c, R) => c.w * R / c.h;  // the crop's width over height, in pixels of a photo of shape R
const inside = (c) => c.x >= -1e-9 && c.y >= -1e-9 && c.x + c.w <= 1 + 1e-6 && c.y + c.h <= 1 + 1e-6;
const cropAttr = (html, cls) => { const m = new RegExp('class="shc ' + cls + '" data-crop="([^"]+)"').exec(html); return m ? m[1] : null; };
const R = 0.75;

(async function () {
  // ── G. the controls ──────────────────────────────────────────────────────────
  {
    const m = load("#cpl-stories/story/kim");
    await m.M.activate(); await settle(); await settle();
    const p = m.doc.getElementById("cst-panel");
    // S848 (Sam, 2026-12-21: "a simple ability to crop the picture in the frame"): no Crop this view toggle; the crop
    // pane with its box and the focus circle sits right after the preview, always open, so each move shows above it.
    const prev = m.doc.getElementById("cst-prev"), pane = m.doc.getElementById("cst-crop");
    check("G1: ⭐ the crop pane follows the preview at once, with no toggle, and the focus circle is in it (one lens)",
      !p.querySelector('[data-act="crop"]') && !!pane && prev.nextElementSibling === pane &&
      m.doc.querySelectorAll("#cst-lens").length === 1 && !!pane.querySelector("#cst-lens"));
    check("G2: ⭐ Zoom, both nudges, the safe zone, Show the whole photo, the framing box and the signature sliders are gone",
      ["cst-fr-zoom", "cst-fr-fit", "cst-fr-sx", "cst-fr-sy", "cst-frame", "cst-fr-sigX", "cst-fr-sigY"].every((id) => !m.doc.getElementById(id)) &&
      !p.querySelector('[data-act="moreframe"],[data-act="safezone"],[data-act="nudgereset"],[data-act="sigreset"]'));
    const o = load("#cpl-stories/story/kim", { noCrops: true });
    await o.M.activate(); await settle(); await settle();
    check("G3: before the crops column is live the tab keeps today's controls and shows no crop control",
      !!o.doc.getElementById("cst-fr-zoom") && !!o.doc.getElementById("cst-fr-fit") && !!o.doc.getElementById("cst-frame") && !o.doc.querySelector('[data-act="crop"]') &&
      !/"crops"/.test(JSON.stringify(o.M._payload(o.M._state.draft))));
  }

  // ── B, I, R, O. the crop box, one view at a time ─────────────────────────────
  {
    const m = load("#cpl-stories/story/kim");
    await m.M.activate(); await settle(); await settle();
    const d = () => m.M._state.draft;
    check("B1: the box waits for the photo's shape (no box, a loading line) so a crop is never saved in the wrong shape",
      !m.doc.getElementById("cst-cbox") && /Loading the photo/.test(m.doc.getElementById("cst-crop").textContent));
    photoLoads(m, 1200, 1600);
    let box = m.doc.getElementById("cst-cbox");
    check("B2: ⭐ the box opens over the whole photo with four corner and four edge handles, the outside dimmed, and the lens above it",
      !!box && ["nw", "n", "ne", "e", "se", "s", "sw", "w"].every((h) => box.querySelector('[data-ch="' + h + '"]')) &&
      !!m.doc.getElementById("cst-cdim") && !!m.doc.querySelector("#cst-lensbox #cst-lens") && box.getAttribute("tabindex") === "0" && box.getAttribute("data-view") === "hero_desktop");
    const def = m.M._defaultCrop(d(), "hero_desktop", R);
    // Today's framing of kim on the Hero header's desktop box: cover at 50% 35%, zoom 100, a 3 by 4 photo in a 1.55 box.
    check("O1: ⭐ a view with no crop starts from today's framing: cover at the focal point, as one rectangle",
      near(def.x, 0) && near(def.w, 1) && near(def.h, R / 1.55) && near(def.y, (1 - R / 1.55) * 0.35), JSON.stringify(def));
    check("B3: the box is drawn where today's framing is, and nothing is saved until it moves",
      box.getAttribute("style").indexOf("top:" + Math.round(def.y * 1e6) / 1e4 + "%") >= 0 && !d().crops.hero_desktop, box.getAttribute("style"));
    const heroOld = m.M._heroDoc(m.M.previewStory());
    check("O2: ⭐ with no crop the Hero header preview draws today's framing (no crop layer, its focal point and position)",
      !/class="shc/.test(heroOld) && /--dx:50%;--dy:35%|object-position|shh-slide/.test(heroOld), heroOld.slice(0, 80));
    const SH = m.w.CPL_STORY_HERO, p0 = { k: "kim", name: "Kim", photo: "https://x.test/k.jpg" };
    check("O3: the shared hero's markup is unchanged for a story with no crops, an empty crops object or a crop for another view",
      SH.header(p0, {}) === SH.header(Object.assign({}, p0, { crops: {} }), {}) &&
      SH.header(p0, {}) === SH.header(Object.assign({}, p0, { crops: { fact_card: { x: 0, y: 0, w: 0.5, h: 0.5 } } }), {}) &&
      SH.slides([p0], { dir: "", slide: "s", on: "on" }) === SH.slides([Object.assign({}, p0, { crops: {} })], { dir: "", slide: "s", on: "on" }));

    // The keyboard: an arrow moves the Hero header's box; that saves this view's crop only.
    box.focus(); key(m, box, "ArrowDown");
    const h1 = Object.assign({}, d().crops.hero_desktop);
    check("B4: ⭐ an arrow moves the box one step and saves this view's crop; the box keeps its view's shape",
      near(h1.y, def.y + 0.01) && near(shapeOf(h1, R), 1.55, 0.01) && Object.keys(d().crops).join() === "hero_desktop", JSON.stringify(d().crops));
    // The MAP website card, its own crop: Shift and Left shrinks it about its middle.
    click(m, '[data-prev="web"]');
    box = m.doc.getElementById("cst-cbox");
    check("I1: the crop pane follows the open tab: the MAP website card's box, 3 to 1", !!box && box.getAttribute("data-view") === "website_card");
    box.focus(); key(m, box, "ArrowLeft", true);
    const w1 = Object.assign({}, d().crops.website_card);
    check("I2: ⭐ Shift with an arrow resizes the box and keeps the card's 3 to 1 shape", near(shapeOf(w1, R), 3, 0.01) && w1.w < 1, JSON.stringify(w1));
    const heroHtml = () => m.M._heroDoc(m.M.previewStory()), webHtml = () => m.M._webCard(d());
    const hd0 = cropAttr(heroHtml(), "sh-d560"), wc0 = /data-crop="([^"]+)"/.exec(webHtml());
    check("I3: ⭐ each preview draws its own rectangle: the Hero header its crop (desktop; the phone keeps today's framing), the MAP website card its own",
      hd0 === [h1.x, h1.y, h1.w, h1.h].join(",") && !!wc0 && wc0[1] === [w1.x, w1.y, w1.w, w1.h].join(",") &&
      /<div class="sh-p560" style="position:absolute;inset:0">/.test(heroHtml()), hd0 + " | " + (wc0 && wc0[1]));
    click(m, '[data-prev="hero"]');
    box = m.doc.getElementById("cst-cbox"); box.focus(); key(m, box, "ArrowUp");
    const hd1 = cropAttr(heroHtml(), "sh-d560"), wc1 = /data-crop="([^"]+)"/.exec(webHtml());
    check("I4: ⭐ changing the Hero header's crop leaves the MAP website card's crop as it was", hd1 !== hd0 && wc1[1] === wc0[1], hd1 + " | " + wc1[1]);

    // Pointer: a corner, an edge, the far edges.
    let lb = sized(m);
    const c0 = Object.assign({}, d().crops.hero_desktop);
    const at = (c, hx, hy) => [(c.x + c.w * hx) * 300, (c.y + c.h * hy) * 400];
    drag(m, m.doc.querySelector('#cst-cbox [data-ch="se"]'), at(c0, 1, 1), [at(c0, 1, 1)[0] - 60, at(c0, 1, 1)[1] - 10]);
    const c1 = Object.assign({}, d().crops.hero_desktop);
    check("R1: ⭐ a corner keeps the box's shape and the opposite corner where it was",
      near(shapeOf(c1, R), 1.55, 0.01) && near(c1.x, c0.x) && near(c1.y, c0.y) && c1.w < c0.w, JSON.stringify([c0, c1]));
    sized(m);
    drag(m, m.doc.querySelector('#cst-cbox [data-ch="w"]'), at(c1, 0, 0.5), [at(c1, 0, 0.5)[0] + 40, at(c1, 0, 0.5)[1] + 80]);
    const c2 = Object.assign({}, d().crops.hero_desktop);
    check("R2: ⭐ an edge keeps the box's shape and the opposite edge where it was",
      near(shapeOf(c2, R), 1.55, 0.01) && near(c2.x + c2.w, c1.x + c1.w) && c2.w < c1.w && near(c2.y + c2.h / 2, c1.y + c1.h / 2), JSON.stringify([c1, c2]));
    sized(m);
    drag(m, m.doc.querySelector('#cst-cbox [data-ch="se"]'), at(c2, 1, 1), [5000, 9000]);
    const c3 = Object.assign({}, d().crops.hero_desktop);
    check("R3: ⭐ a corner pulled far past the photo stops at its edge, in shape", inside(c3) && near(shapeOf(c3, R), 1.55, 0.01), JSON.stringify(c3));
    sized(m);
    drag(m, m.doc.getElementById("cst-cbox"), at(c3, 0.5, 0.5), [-4000, -4000]);
    const c4 = Object.assign({}, d().crops.hero_desktop);
    check("R4: ⭐ dragging inside moves the box and it stops at the photo's edge", inside(c4) && near(c4.x, 0) && near(c4.y, 0) && near(c4.w, c3.w), JSON.stringify(c4));
    const M = m.M, A = 1.55;
    const edges = ["n", "s", "e", "w", "ne", "nw", "se", "sw"].map((hd) => [hd, M._resizeCrop({ x: 0.3, y: 0.3, w: 0.4, h: 0.4 * R / A }, hd, hd.indexOf("w") >= 0 ? -3 : 4, hd.indexOf("n") >= 0 ? -3 : 4, R, A)]);
    check("R5: ⭐ every handle, pulled far outside, keeps the shape and stays inside the photo",
      edges.every((e) => inside(e[1]) && near(shapeOf(e[1], R), A, 0.01)), JSON.stringify(edges));
    const tiny = M._resizeCrop({ x: 0.3, y: 0.3, w: 0.4, h: 0.4 * R / A }, "se", 0.3, 0.3, R, A), grown = M._growCrop({ x: 0.9, y: 0.8, w: 0.1, h: 0.1 * R / A }, 2, R, A);
    check("R6: the box never shrinks below its floor, and growing it from a corner of the photo stays inside it",
      tiny.w >= 0.05 - 1e-9 && near(shapeOf(tiny, R), A, 0.01) && inside(grown) && near(shapeOf(grown, R), A, 0.01), JSON.stringify([tiny, grown]));
    click(m, '[data-act="cropreset"]');
    check("O4: Reset takes the view back to today's framing and leaves the other views' crops", !d().crops.hero_desktop && !!d().crops.website_card, JSON.stringify(d().crops));
    const pl = M._payload(d());
    check("B5: a save sends crops, keyed by view", pl.crops && pl.crops.website_card && !pl.crops.hero_desktop, JSON.stringify(pl.crops));
    // A new photo starts every view from its default: a crop belongs to its picture.
    d().original_path = "stories/kim-1.jpg"; d().photo_path = "stories/kim-2.jpg"; m.M.render();
    click(m, '[data-act="original"]');
    check("B6: going back to the original photo drops the crops drawn on another picture", JSON.stringify(d().crops) === "{}", JSON.stringify(d().crops));
  }

  // ── F. the focus point when the frame's shape differs from the crop's ────────
  {
    const m = load("#cpl-stories");
    const SH = m.w.CPL_STORY_HERO, c = { x: 0.1, y: 0.1, w: 0.6, h: 0.6 * R / 1.55 };
    const exact = SH.cropWindow(1.55, c, { x: 0.5, y: 0.2 }, 1550, 1000);
    check("F1: in a frame of the crop's own shape the view shows exactly the crop", near(exact.x, c.x, 1e-3) && near(exact.w, c.w, 1e-3) && near(exact.y, c.y, 1e-3) && near(exact.h, c.h, 1e-3), JSON.stringify(exact));
    const f = { x: 0.62, y: 0.2 }, narrow = SH.cropWindow(1.55, c, f, 400, 1000);
    check("F2: ⭐ a frame much narrower than the crop still shows the focus point, and the trim comes off the side away from it",
      narrow.x <= f.x && f.x <= narrow.x + narrow.w && narrow.w < c.w / 3 && (narrow.x - c.x) > (c.x + c.w - narrow.x - narrow.w), JSON.stringify(narrow));
    const tall = SH.cropWindow(1.55, c, { x: 0.3, y: 0.12 }, 1550, 4000);
    check("F3: a frame much taller than the crop keeps the focus point too, near the top where it sits", tall.y <= 0.12 && 0.12 <= tall.y + tall.h, JSON.stringify(tall));
  }

  // ── S. the slide preview and the signature ───────────────────────────────────
  {
    const m = load("#cpl-stories/story/kim");
    await m.M.activate(); await settle(); await settle();
    click(m, '[data-prev="story"]');
    const f = m.doc.querySelector('#cst-prev .cst-pv[data-pv="story"] iframe'), b = f && f.parentNode;
    check("S1: ⭐ the slide preview is the slide's true 16 by 9 (1440 by 810), not a 2.7 to 1 cut",
      !!f && f.getAttribute("width") === "1440" && f.getAttribute("height") === "810" && near(1440 / 810, 16 / 9, 1e-9));
    // The page loads: its height is measured (a phone page taller than its frame shows whole) and the box takes it.
    Object.defineProperty(f, "contentDocument", { value: { documentElement: { scrollHeight: 810 }, body: { scrollHeight: 810 } }, configurable: true });
    f.dispatchEvent(new m.w.Event("load"));
    const desk = b.style.height;
    click(m, '[data-pvw="phone"]');
    const f2 = m.doc.querySelector('#cst-prev .cst-pv[data-pv="story"] iframe'), b2 = f2.parentNode;
    Object.defineProperty(f2, "contentDocument", { value: { documentElement: { scrollHeight: 1310 }, body: { scrollHeight: 1310 } }, configurable: true });
    f2.dispatchEvent(new m.w.Event("load"));
    check("S2: ⭐ its box is the whole slide, measured and scaled, so the foot (where the signature sits) is not clipped; a tall phone page shows whole",
      desk === "810px" && b2.getAttribute("data-h") === "1310" && b2.style.height === "1310px" && f2.style.height === "1310px", desk + " | " + b2.style.height);
    click(m, '[data-pvw="desktop"]');
    check("S3: the slide preview offers its signature handle only once crops are live", m.M.previewStory().sigEdit === true && !m.M.previewStory().sig);
    m.M.moveSig(22.5, 6);
    const fr = m.M._state.draft.frame, pv = m.M.previewStory();
    check("S4: ⭐ a signature dragged on the slide is saved in the frame's sigX and sigY as before, marked placed on the true slide",
      fr.sigX === 22.5 && fr.sigY === 6 && fr.sigV === 2 && pv.sig.x === 22.5 && pv.sig.y === 6 && m.M._payload(m.M._state.draft).frame.sigV === 2, JSON.stringify(fr));
  }

  // ── P. the public renderers agree ─────────────────────────────────────────────
  {
    const m = load("#cpl-stories");
    const SH = m.w.CPL_STORY_HERO;
    check("P1: the manager's views and their shapes are the shared hero's (no drift)", JSON.stringify(m.M._cropViews) === JSON.stringify(SH.VIEWS));
    const tpl = read("scripts/innovation_showcase/stories_template.html"), page = read("library/my-cpl-story/index.html");
    check("P2: ⭐ the slide show page carries the crop rules verbatim and the story views' shapes, and draws a crop and the signature",
      tpl.indexOf(SH.CROP_CSS) > 0 && page.indexOf(SH.CROP_CSS) > 0 && /var CV=\{story_desktop:\.9,story_phone:1\.79\}/.test(tpl) &&
      SH.VIEWS.story_desktop === 0.9 && SH.VIEWS.story_phone === 1.79 && /if\(p\.photo\)cropSlide\(el,p\)/.test(page) && /placeSig\(p\.sig\)/.test(page));
    const html = SH.slides([{ k: "a", photo: "a.jpg", crops: { hero_desktop: { x: 0.2, y: 0.1, w: 0.5, h: 0.3 }, hero_phone: { x: 0, y: 0, w: 0.6, h: 0.4 } }, focus: { x: 0.4, y: 0.2 } },
      { k: "b", photo: "b.jpg" }], { dir: "d/", slide: "hero-slide", on: "is-on" });
    check("P3: ⭐ the public heroes draw each story's desktop and phone crops (split at 560px) and the focus point; a story with none, today's markup",
      /class="shc sh-d560" data-crop="0.2,0.1,0.5,0.3"/.test(html) && /class="shc sh-p560" data-crop="0,0,0.6,0.4"/.test(html) && /--px:0.4;--py:0.3333/.test(html) &&
      /data-story="b"><img src="d\/b.jpg" alt="" decoding="async" loading="lazy"><\/div>/.test(html) && !!m.doc.getElementById("shc-css"), html.slice(0, 300));
    const rd = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-stories-more"><div id="cpl-stories-grid"></div></div></body></html>', { runScripts: "dangerously" });
    rd.window.CPL_STORIES = { stories: [{ name: "Kim", img: "https://x.test/k.jpg", crop: { x: 0.25, y: 0.1, w: 0.5, h: 0.5 }, frame: { x: 10, y: 10 } }] };
    const sc = rd.window.document.createElement("script"); sc.textContent = read("fact-sheet/cpl_stories_render.js"); rd.window.document.body.appendChild(sc);
    rd.window.CPL_STORIES_RENDER.render();
    const im = rd.window.document.querySelector(".cpl-story-ph[data-crop] img.cpl-story-photo"), st = im ? im.getAttribute("style") : "";
    check("P4: ⭐ the Fact Sheet card draws its crop to fill its 4 by 3 photo (no blurred copy behind it)",
      /width:200%;height:200%;left:-50%;top:-20%/.test(st) && !rd.window.document.querySelector(".cpl-story-back"), st);
    const sync = read("scripts/stories_sync.py");
    check("P5: the Stories sync knows the same six views", ["hero_desktop", "hero_phone", "story_desktop", "story_phone", "fact_card", "website_card"].every((v) => sync.indexOf('"' + v + '"') > 0) &&
      Object.keys(SH.VIEWS).length === 6);
  }

  // ── F, A. S848: the focus circle moves an uncropped view's box; Save and Publish say when they are done ─────────
  {
    const m = load("#cpl-stories/story/kim");
    await m.M.activate(); await settle(); await settle();
    photoLoads(m, 1200, 1600);
    const box0 = m.doc.getElementById("cst-cbox").getAttribute("style");
    const lens = m.doc.getElementById("cst-lens");
    for (let i = 0; i < 20; i++) key(m, lens, "ArrowDown");
    const box1 = m.doc.getElementById("cst-cbox").getAttribute("style");
    check("F1: ⭐ moving the focus circle moves the crop box of a view nobody has cropped, and saves no crop",
      box0 !== box1 && !(m.M._state.draft.crops || {}).hero_desktop, box0 + " -> " + box1);
    const top = () => (m.doc.querySelector('[data-ack="top"]') || {}).textContent || "";
    click(m, '[data-acts="top"] [data-act="save"]');
    check("A1: pressing Save says Saving… beside the buttons at once", /Saving/.test(top()), top());
    await settle(); await settle();
    check("A2: ⭐ a save that lands says Saved and its time beside Save, top and foot",
      /^Saved \d{1,2}:\d\d [AP]M\.$/.test(top()) && !!m.doc.querySelector('[data-acts="bottom"] [data-ack="bottom"]') &&
      m.doc.querySelector('[data-ack="top"]').getAttribute("role") === "status", top());
    click(m, '[data-acts="top"] [data-act="publish"]');
    await settle(); await settle();
    check("A3: ⭐ Publish says Published, its time and when the public pages follow", /^Published \d{1,2}:\d\d [AP]M\. The public pages follow/.test(top()), top());
  }

  let fail = 0;
  for (const [n, ok, why] of results) { console.log((ok ? "  ok   " : "  FAIL ") + n + (ok || why === undefined ? "" : "  -- " + String(why).slice(0, 400))); if (!ok) fail++; }
  console.log(`cpl_stories_crop.test.js: ${results.length - fail}/${results.length} checks passed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
