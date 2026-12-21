// A story photo can be shown whole, and the framing a person sets reaches the public views (S822, 2026-12-16).
//
// Sam, in session, on the My CPL Stories manager's Photo section: "on our photos for cpl stories, they come in zoomed
// with no room to crop (or zoom out). is there a way to fix that? also many of the college logos come in too small."
// The public photos are portraits and every frame is wide, so object-fit:cover cut the top and bottom, and the Zoom
// slider only went up. Nothing public read the manager's frame either: the heroes used their own hand-set FRAME.
//
// What must hold:
//   A. the manager: an older frame opens without becoming version 2 and without dirtying the draft; changing a framing
//      control marks v: 2 (the signature and Sharpen do not); Show the whole photo draws the photo whole
//      (object-fit:contain) over a decorative blurred copy; Zoom runs 100 to 300; the previews carry a v2 frame;
//   B. the heroes: an entry with a frame overrides FRAME[k] in library/story_hero.js, library.js and the manager's
//      preview; an entry without one produces exactly the slide markup it produced before this change;
//   C. every hero copy's CSS reads the new variables, and "fit" keeps them (it is not the pinned "contain");
//   D. the slide show takes the frame's position and fit, and never its zoom;
//   E. the logo is sized by a box (max-height and max-width), not one height, in every view that draws it.
// Run: node tests/cpl_stories_frame_fit.test.js
"use strict";
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const read = (f) => fs.readFileSync(f, "utf8");
const SRC = read("cpl_stories.js");
const ROWS = [
  // A seeded row: strings that mirror the hand-set framing, as the first load wrote them.
  { id: "11111111-1111-1111-1111-111111111111", story_key: "garet", display_name: "Garet W.", college: "Norco College",
    path: "Army → Engineering", units: "12", headline: "His service counted.", story: "Long story.", full_story: "", quote: "",
    rating: 4, status: "Published", look: [], consent: "Given", release: {}, photo_path: null, photo_url: "https://map.rccd.edu/garet.jpg",
    original_path: null, frame: { dx: "50%", dy: "70%", py: "22%" }, web: {}, source: "MAP website", updated_at: "2026-12-12T12:00:00Z" },
  // Valencia's photo shows whole on the heroes today (FRAME contain, ds 1.2).
  { id: "22222222-2222-2222-2222-222222222222", story_key: "valencia", display_name: "Valencia P.", college: "Chaffey College",
    path: "Juvenile corrections → Criminal justice", units: "12", headline: "Her work counted.", story: "", full_story: "", quote: "",
    rating: 4, status: "Published", look: [], consent: "Given", release: {}, photo_path: null, photo_url: "https://map.rccd.edu/valencia.jpg",
    original_path: null, frame: { dx: 50, dy: 35 }, web: {}, source: "MAP website", updated_at: "2026-12-12T12:00:00Z" }
];
function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status, json: () => Promise.resolve(body),
    text: () => Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)), blob: () => Promise.resolve({}) });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));
function load(hash) {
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
    if (/my-cpl-story\/index\.html/.test(url)) return response(200, "");
    if (method === "GET") return response(200, JSON.parse(JSON.stringify(ROWS.map((r) => Object.assign({ photos: [], show_logo: false }, r)))));
    return response(201, [Object.assign({ updated_at: "2026-12-16T13:00:00Z" }, JSON.parse(init.body))]);
  };
  const sh = w.document.createElement("script"); sh.textContent = read("library/story_hero.js"); w.document.body.appendChild(sh);
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, doc: w.document, sent, M: w.CPL_STORIES_TAB };
}
function slide(m, id, v) { const el = m.doc.getElementById(id); el.value = String(v); el.dispatchEvent(new m.w.Event("input", { bubbles: true })); }
function tick(m, id, on) { const el = m.doc.getElementById(id); el.checked = on; el.dispatchEvent(new m.w.Event("change", { bubbles: true })); }
// The lens (Sam, 2026-12-18, A6): the one position control now; an arrow key moves it 2, or 10 with Shift.
function lensKey(m, key, n, shift) {
  const l = m.doc.getElementById("cst-lens");
  for (let i = 0; i < n; i++) l.dispatchEvent(new m.w.KeyboardEvent("keydown", { key, shiftKey: !!shift, bubbles: true }));
}
function click(m, sel) { const b = m.doc.querySelector(sel); if (b) b.dispatchEvent(new m.w.MouseEvent("click", { bubbles: true })); return !!b; }
const writes = (m) => m.sent.filter((x) => x.method !== "GET" && /cpl_stories/.test(x.url));
const styleOf = (m) => m.doc.getElementById("cst-frame-img").getAttribute("style");

// The slide markup the shared hero produced before this change, for two stories with no frame on their entry
// (captured from main at 747e342b). Valencia is the one whose photo shows whole on its own edge color.
const BEFORE = '<div class="hero-slide contain bg-black on" data-story="valencia" style="--ds:1.2;--do:100% 0%"><img src="../my/photos/valencia.jpg" alt="" decoding="async"></div>' +
  '<div class="hero-slide" data-story="garet" style="--dy:70%;--py:22%"><img src="../my/photos/garet.jpg" alt="" decoding="async" loading="lazy"></div>';
const PLAIN = [{ k: "valencia", photo: "photos/valencia.jpg", name: "Valencia", college: "Chaffey College" },
  { k: "garet", photo: "photos/garet.jpg", name: "Garet", college: "Norco College" }];
const FRAMED = { k: "garet", photo: "photos/garet.jpg", name: "Garet", college: "Norco College", frame: { x: 40, y: 12.5, py: 30, z: 150, fit: true } };

(async function () {
  // ── A. the manager ─────────────────────────────────────────────────────────
  {
    const m = load("#cpl-stories/story/garet");
    await m.M.activate(); await settle();
    const d = () => m.M._state.draft;
    check("A1: the seeded frame's strings read as numbers on the lens, and no position slider is left (Sam, 2026-12-18, A6)",
      /Focal point: 50% from the left, 70% from the top/.test(m.doc.getElementById("cst-lens").getAttribute("aria-label")) &&
      !m.doc.getElementById("cst-fr-dx") && !m.doc.getElementById("cst-fr-dy") && !m.doc.getElementById("cst-fr-py"));
    check("A1: ⭐ opening a story marks nothing: the frame is as stored, with no version, and the draft is clean",
      JSON.stringify(d().frame) === JSON.stringify(ROWS[0].frame) && !m.doc.querySelector('[data-act="undo"]'), JSON.stringify(d().frame));
    check("A1: the note says the public pages keep today's framing until a control changes",
      /keep the framing they have today until you change a control here/.test(m.doc.getElementById("cst-frame-pub").textContent));
    check("A1: no frame rides in the preview's story before a person frames it", !("frame" in m.M.previewStory()));
    const zoom = m.doc.getElementById("cst-fr-zoom");
    check("A2: ⭐ Zoom runs 100 to 300", zoom.min === "100" && zoom.max === "300", zoom.min + " to " + zoom.max);
    const box = m.doc.getElementById("cst-fr-fit");
    check("A3: Show the whole photo is a labeled checkbox above Zoom, off for a cropped photo",
      !!box && box.type === "checkbox" && !box.checked && /Show the whole photo/.test(box.closest("label").textContent) &&
      !!(box.compareDocumentPosition(m.doc.getElementById("cst-fr-zoom")) & 4));
    check("A3: ⭐ the nudges, the safe zone and Clear the nudge sit behind More framing, closed until pressed (A6)",
      !m.doc.getElementById("cst-fr-sx") && !m.doc.querySelector('[data-act="safezone"]') &&
      m.doc.querySelector('[data-act="moreframe"]').getAttribute("aria-expanded") === "false" && (click(m, '[data-act="moreframe"]') || true) &&
      !!m.doc.getElementById("cst-fr-sx") && !!m.doc.getElementById("cst-fr-sy") && !!m.doc.querySelector('[data-act="safezone"]') &&
      !!m.doc.querySelector('[data-act="nudgereset"]') && m.doc.querySelector('[data-act="moreframe"]').getAttribute("aria-expanded") === "true" &&
      (click(m, '[data-act="moreframe"]') || true) && !m.doc.getElementById("cst-fr-sx"));
    check("A3: the framing box only shows the crop now: no drag cursor on it", !/\.cst-frame\{[^}]*cursor:grab/.test(SRC));
    // Sam, 2026-12-18 (on #5045): no helper text under the Photo heading; the checkbox's own label says it.
    check("A3: no helper text under the Photo heading, and the checkbox's label names the whole photo",
      !/Drag the photo to move it/.test(m.doc.getElementById("cst-panel").textContent) && /Show the whole photo/.test(box.closest("label").textContent));
    check("A3: off, the frame crops (no fit class)", !m.doc.getElementById("cst-frame").classList.contains("cst-fit"));
    // The signature and Sharpen are not framing the public pages read: they never mark version 2.
    slide(m, "cst-fr-sigX", 20);
    check("A4: moving the signature does not mark version 2", d().frame.sigX === 20 && d().frame.v === undefined, JSON.stringify(d().frame));
    tick(m, "cst-fr-fit", true);
    const fr = m.doc.getElementById("cst-frame"), back = fr.querySelector("img.cst-frame-back");
    check("A5: ⭐ checking the box marks the frame version 2 with fit on", d().frame.v === 2 && d().frame.fit === true, JSON.stringify(d().frame));
    check("A5: ⭐ the frame draws the photo whole: the fit class, whose rule is object-fit:contain on the photo",
      fr.classList.contains("cst-fitc") && /\.cst-frame\.cst-fitc #cst-frame-img\{object-fit:contain;\}/.test(SRC));
    check("A5: ⭐ a blurred, dimmed copy of the same photo sits behind it, decorative",
      !!back && back.getAttribute("src") === m.doc.getElementById("cst-frame-img").getAttribute("src") && back.getAttribute("alt") === "" &&
      back.getAttribute("aria-hidden") === "true" && !!(back.compareDocumentPosition(m.doc.getElementById("cst-frame-img")) & 4) &&
      /\.cst-frame \.cst-frame-back\{display:none;[^}]*filter:blur\(16px\) brightness\(\.8\);\}/.test(SRC) && /\.cst-frame\.cst-fit \.cst-frame-back\{display:block;\}/.test(SRC));
    slide(m, "cst-fr-zoom", 300); lensKey(m, "ArrowLeft", 5);
    check("A6: the photo keeps its position, and Zoom scales from it", /object-position:40% 70%;transform:scale\(3\);transform-origin:40% 70%/.test(styleOf(m)), styleOf(m));
    check("A6: the note now says the pages take this framing, Zoom included (v8 item 10)",
      /take this framing after you save/.test(m.doc.getElementById("cst-frame-pub").textContent) && /under its own slow zoom/.test(m.doc.getElementById("cst-frame-pub").textContent));
    const pv = m.M.previewStory();
    check("A7: ⭐ the previews carry the frame as the pages will: x, y, py, z, fit",
      JSON.stringify(pv.frame) === JSON.stringify({ x: 40, y: 70, py: 70, z: 300, fit: true }), JSON.stringify(pv.frame));
    const hero = new JSDOM(m.M._heroDoc(pv)).window.document, sl = hero.querySelector(".shh-slide");
    check("A7: the hero preview draws the frame: fit, the backdrop, and the frame's variables in place of FRAME's",
      sl.classList.contains("fit") && !sl.classList.contains("contain") && sl.querySelectorAll("img").length === 2 && sl.querySelector("img.sh-back").getAttribute("aria-hidden") === "true" &&
      sl.getAttribute("style") === "--dx:40%;--dy:70%;--py:70%;--ds:3;--ps:3;--do:40% 70%;--po:40% 70%", sl.outerHTML);
    click(m, '[data-act="save"]'); await settle();
    const b = JSON.parse(writes(m)[writes(m).length - 1].body);
    check("A8: ⭐ the save writes the version 2 frame as numbers", b.frame.v === 2 && b.frame.fit === true && b.frame.zoom === 300 && b.frame.dx === 40 && b.frame.dy === 70 && b.frame.py === 70, JSON.stringify(b.frame));
  }
  {
    // A slider alone marks it too; and a photo the heroes show whole today opens with the box checked.
    const m = load("#cpl-stories/story/garet");
    await m.M.activate(); await settle();
    lensKey(m, "ArrowUp", 3, true);
    check("A9: ⭐ moving the lens marks version 2 (fit stays off)", m.M._state.draft.frame.v === 2 && m.M._state.draft.frame.fit === false && m.M._state.draft.frame.dy === 40);
    const v = load("#cpl-stories/story/valencia");
    await v.M.activate(); await settle();
    check("A10: an older frame is seeded from what the heroes draw: Valencia opens whole, at her hero scale",
      v.doc.getElementById("cst-fr-fit").checked && v.doc.getElementById("cst-fr-zoom").value === "120" && v.doc.getElementById("cst-frame").classList.contains("cst-fit"));
    check("A10: ⭐ and seeding marks nothing", JSON.stringify(v.M._state.draft.frame) === JSON.stringify(ROWS[1].frame) && !v.doc.querySelector('[data-act="undo"]'));
    // Sam, 2026-12-18 (on #5045): the slide show preview carries no explainer; it still frames with this surface's values.
    check("A11: the slide show preview carries no explainer copy", (click(v, '[data-pv="story"]') || true) && !/It uses this surface’s framing/.test(SRC));
  }

  // ── B. the heroes ──────────────────────────────────────────────────────────
  {
    const w = new JSDOM("<!doctype html><body></body>", { runScripts: "outside-only" }).window;
    w.eval(read("library/story_hero.js"));
    const SH = w.CPL_STORY_HERO, o = { slide: "hero-slide", on: "on", dir: "../my/" };
    check("B1: ⭐ a story with no frame produces exactly the slide markup it did before (Valencia and Garet)", SH.slides(PLAIN, o) === BEFORE, SH.slides(PLAIN, o));
    const html = SH.slides([FRAMED], o);
    check("B2: ⭐ an entry's frame wins over FRAME[k]: its own variables, none of FRAME's",
      html.indexOf('style="--dx:40%;--dy:12.5%;--py:30%;--ds:1.5;--ps:1.5;--do:40% 12.5%;--po:40% 30%"') > 0 && html.indexOf("--dy:70%") < 0, html);
    check("B2: ⭐ fit puts the fit class and a decorative backdrop of the same photo before the photo",
      /class="hero-slide fit on"/.test(html) && /<img class="sh-back" src="\.\.\/my\/photos\/garet\.jpg" alt="" aria-hidden="true"[^>]*><img src="\.\.\/my\/photos\/garet\.jpg" alt=""/.test(html), html);
    const crop = SH.slides([Object.assign({}, FRAMED, { frame: { x: 40, y: 12.5, py: 30, z: 150, fit: false } })], o);
    check("B2: without fit there is no backdrop and no fit class", !/sh-back/.test(crop) && !/ fit/.test(crop) && /--ds:1\.5/.test(crop), crop);
    const val = SH.slides([Object.assign({}, PLAIN[0], { frame: { x: 50, y: 20, py: 20, z: 100, fit: false } })], o);
    check("B2: a framed Valencia drops the pinned contain and its edge color", !/contain|bg-black/.test(val), val);
    const wild = SH.framing({ k: "garet", frame: { x: 400, y: "abc", z: 5 } }).vars.join(";");
    check("B3: a frame out of range is clamped, never written raw", wild === "--dx:100%;--dy:35%;--py:35%;--ds:1;--ps:1;--do:100% 35%;--po:100% 35%", wild);
    // The Team Library's own copy frames the same entries the same way.
    const lw = new JSDOM('<!doctype html><body><div id="library-root"></div></body>', { url: "https://example.org/x/", runScripts: "outside-only" }).window;
    lw.eval(read("library.js"));
    const L = lw.CPL_LIBRARY && lw.CPL_LIBRARY._hero;
    const same = !!L && [PLAIN[0], PLAIN[1], FRAMED, { k: "nobody" }, { k: "garet", frame: { x: 400, y: "abc", z: 5 } }].every(function (p) {
      return JSON.stringify(L.framing(p)) === JSON.stringify(SH.framing(p));
    });
    check("B4: ⭐ library.js frames every entry as the shared hero does (no drift between the copies)", same);
  }

  // ── C. the CSS in every hero copy ──────────────────────────────────────────
  {
    const flat = (s) => s.replace(/\s+/g, "");
    const COPIES = { "library/index.html": [".hero-slide", read("library/index.html")], "library/adopt/index.html": [".hero-slide", read("library/adopt/index.html")],
      "library.js": ["#lib-teamhero.lib-slide", read("library.js")],
      "funding-model/story_hero.js": [".fh-slide", read("funding-model/story_hero.js")] };
    Object.keys(COPIES).forEach(function (f) {
      const sel = COPIES[f][0], css = flat(COPIES[f][1]);
      check("C1: " + f + " positions the photo by --dx and --dy, defaulting to today's 50% and 30%", css.indexOf(sel + "img{") >= 0 && css.indexOf("object-position:var(--dx,50%)var(--dy,30%)") >= 0);
      check("C2: " + f + " scales the phone photo from --po, falling back to --do", css.indexOf("transform-origin:var(--po,var(--do,50%50%))") >= 0);
      const at = css.indexOf(sel + ".fitimg{"), rule = at < 0 ? "" : css.slice(at, css.indexOf("}", at));
      check("C3: ⭐ " + f + " fit shows the whole photo and keeps the position variables (it pins no position)", /object-fit:contain/.test(rule) && !/object-position/.test(rule), rule);
      check("C4: " + f + " the backdrop fills the slide, blurred and dimmed", css.indexOf(sel + ".fitimg.sh-back{position:absolute;inset:0;object-fit:cover;") >= 0 && /\.sh-back\{[^}]*filter:blur\(18px\)brightness\(\.8\)/.test(css));
      check("C5: " + f + " still pins the older contain to the top right", css.indexOf(sel + ".containimg{object-fit:contain;object-position:100%0%;}") >= 0 || css.indexOf(sel + ".containimg{object-fit:contain;object-position:100%0%}") >= 0);
      check("E1: ⭐ " + f + " sizes the logo by a box: height auto, a max-height and a max-width", /\.sh-logo\{[^}]*height:auto;width:auto;max-height:clamp\(40px,2rem\+1\.4(?:vw|\*var\(--pvw\)),56px\);max-width:min\(16rem,100%\)/.test(css));
    });
    const fj = flat(read("funding-model/story_hero.js"));
    check("E4: ⭐ the funding page's phone band fits the bigger logo: the logo up to 40px high, the band 228px (measured at 390px)",
      fj.indexOf(".fh-sig.sh-logo{justify-self:start;max-height:40px}") >= 0 && fj.indexOf(".fh-hero.fh-logos.head{grid-template-rows:auto228px}.fh-logos.fh-photo{min-height:228px}") >= 0);
    check("C7: the funding page's phone band keeps leaning left (30%) for a story with no frame", fj.indexOf("object-position:var(--dx,30%)var(--by,var(--dy,30%))") >= 0);
  }

  // ── D. the slide show ──────────────────────────────────────────────────────
  {
    const T = read("scripts/innovation_showcase/stories_template.html"), P = read("library/my-cpl-story/index.html");
    [["the template", T], ["the built page", P]].forEach(function (x) {
      check("D1: " + x[0] + " writes a frame's position to the photo, ahead of pos", x[1].indexOf('if(fr)im.style.objectPosition=fr.x+"% "+fr.y+"%";else if(p.pos)im.style.objectPosition=p.pos;') > 0);
      check("D2: ⭐ " + x[0] + " takes fit from the merged frame (the slide show's own s.story over the top; COBIx, #5045)", x[1].indexOf('(fr?fr.fit:p.fit)?" fit":""') > 0 && x[1].indexOf('p.frame.fit:p.fit') < 0);
      check("D3: ⭐ " + x[0] + " applies the zoom by the scale property and the nudge by translate, never by transform (the slow zoom owns it; v8 item 10)",
        /im\.style\.scale=String\(zz\/100\)/.test(x[1]) && /im\.style\.translate=sx\+"% "\+sy\+"%"/.test(x[1]) && !/im\.style\.transform=/.test(x[1]));
      check("D5: ⭐ " + x[0] + " reads the slide show's own frame (frame.s.story) over the Hero header's", /fr\.s&&typeof fr\.s\.story==="object"/.test(x[1]));
      check("E2: ⭐ " + x[0] + " sizes the slide show's logo by a box, about 2.4em by 9em, below the quote (v8 item 6)",
        /\.logorow \.collogo\{height:auto;width:auto;max-height:2\.4em;max-width:9em;/.test(x[1]) && /<p class="quote" id="quote"><\/p>\s*<p class="logorow" id="logorow"><\/p>/.test(x[1]) &&
        /getElementById\("logorow"\)/.test(x[1]) && !/colEl\.appendChild\(lg\)/.test(x[1]));
    });
    check("D4: the build keeps an entry's frame on the page", /SHOWN = \([^)]*"frame"[^)]*\)/.test(read("scripts/innovation_showcase/build.py")));
  }

  // ── E. the manager's logo ──────────────────────────────────────────────────
  check("E3: ⭐ the manager draws the logo in a 64 by 220 box, in both places",
    /\.cst-prev \.cst-logo\{display:block;max-height:64px;max-width:220px;/.test(SRC) && /style="max-height:64px;max-width:220px">/.test(SRC) && !/max-height:40px;max-width:160px/.test(SRC));

  let bad = 0;
  results.forEach(function (r) { if (!r[1]) { bad++; console.log("  FAIL  " + r[0] + (r[2] != null ? "  -- " + r[2] : "")); } });
  console.log("\ncpl_stories_frame_fit.test.js: " + (results.length - bad) + "/" + results.length + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
