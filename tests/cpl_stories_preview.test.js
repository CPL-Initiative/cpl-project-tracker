// My CPL Stories: the preview shows each real view (S803, 2026-12-13).
//
// Sam, 2026-12-13: "the cpl story manager site works great! please revise the view options to show the actual view of
// each ... I need to be able to preview how it will really work." The preview was a hand-made sketch of each view; it is
// now the real page, drawn at its own width in a frame, scaled to the panel and fed the record being edited.
//
// Guards:
//   1. ⭐ the hero's rules and framing in cpl_stories.js are library.js's, character for character (HERO_CSS, HERO_FRAME);
//   2. the tabs name the real views, and Desktop and Phone set the frame's width (1440 and 390);
//   3. ⭐ the Team Library hero tab draws library.js's hero markup with this story: the first name, the caption, the
//      headline, the story's own framing, and the title Team Library; an edit reaches it once typing stops;
//   4. ⭐ the story slide show tab opens library/my-cpl-story/ with ?preview=1&still=1, and previewStory() hands it the
//      record in the page's own shape (a published story keeps its own photo);
//   5. ⭐ the story page's template and the built page read the preview only with ?preview=1, from a parent tab;
//   6. ⭐ the Fact Sheet tab runs the Fact Sheet's own renderer and stylesheet, on the MAP website card's words, and that
//      renderer draws one card from the shape the tab hands it;
//   7. a checked logo box says that no public view draws the logo yet, and shows the logo on file.
// Run: node tests/cpl_stories_preview.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("cpl_stories.js", "utf8");
const SH_JS = fs.readFileSync("library/story_hero.js", "utf8");
const LIB = fs.readFileSync("library.js", "utf8");
const PAGE = fs.readFileSync("library/my-cpl-story/index.html", "utf8");
const TEMPLATE = fs.readFileSync("scripts/innovation_showcase/stories_template.html", "utf8");

// The literal between "var NAME = " and its closing bracket at two-space indent, evaluated.
function literal(src, name, open, close) {
  const at = src.indexOf("  var " + name + " = " + open + "\n");
  if (at < 0) return null;
  const end = src.indexOf("\n  " + close + ";", at);
  return new Function("return " + src.slice(at + ("  var " + name + " = ").length, end + 4))();
}

const ROW = { id: "11111111-1111-1111-1111-111111111111", story_key: "brody", display_name: "Brody", college: "Chaffey College",
  path: "High school → Associate degree", units: "", units_label: "", units_note: "", headline: "An associate degree in one year.",
  short_story: "", story: "Brody earned an associate degree in one year.", full_story: "", quote: "You don’t know until you try.",
  rating: 4, status: "Published", status_why: "", look: [], consent: "Given", release: {}, photo_path: null,
  photo_url: "https://map.rccd.edu/wp-content/uploads/brody.jpg", frame: {}, source: "MAP website",
  web: { name: "Brody G.", path: "Student → Graduate", quote: "From the MAP website." }, show_logo: true, photos: [] };
const ROW2 = Object.assign({}, ROW, { id: "22222222-2222-2222-2222-222222222222", story_key: "newstudent", display_name: "Ana R.",
  college: "Norco College", units: "9", units_note: "for 3 courses", headline: "Nine units.", web: {}, photo_url: "", show_logo: false });

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status,
    json: () => Promise.resolve(body), text: () => Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)), blob: () => Promise.resolve({}) });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function load(hash) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="cpl-stories-root"></div></body></html>',
    { url: "https://example.org/cpl-project-tracker/" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window;
  w.localStorage.setItem("cpl_team_pass", "the-phrase");
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.CPL_SESSION = { viewAddress: () => {}, arrival: (tab) => { const h = w.location.hash.replace(/^#/, ""); return h.indexOf(tab + "/") === 0 ? h.slice(tab.length + 1).split("/") : null; } };
  w.CPL_TABS = { current: () => "cpl-stories" };
  w.fetch = function (url, init) {
    url = String(url);
    if (/my-cpl-story\/index\.html$/.test(url)) return response(200, PAGE);
    if (/\/storage\/v1\/object\/authenticated\/.*\/logos\//.test(url)) return response(200, {});
    if (/\/storage\//.test(url)) return response(200, {});
    if (!init || !init.method || init.method === "GET") return response(200, [ROW, ROW2]);
    return response(201, [JSON.parse(init.body)]);
  };
  w.URL.createObjectURL = () => "blob:https://example.org/logo";
  // COBI loads library/story_hero.js when the tab opens (needHero); the test hands it over the same way, first.
  const sh = w.document.createElement("script"); sh.textContent = SH_JS; w.document.body.appendChild(sh);
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, doc: w.document, M: w.CPL_STORIES_TAB };
}
function click(m, sel) { const b = m.doc.querySelector(sel); if (b) b.dispatchEvent(new m.w.MouseEvent("click", { bubbles: true })); return !!b; }
const frame = (m) => m.doc.querySelector("#cst-prev .cst-pv iframe.cst-pvf");

(async function () {
  // ── 1. the Hero header is the shared one; the framing copy is library.js's ────
  const libFrame = literal(LIB, "HERO_FRAME", "{", "}"), tabFrame = literal(SRC, "HERO_FRAME", "{", "}");
  check("1: ⭐ the Hero header preview is drawn by library/story_hero.js (no copy of a hero's rules in the manager)",
    /SH\.header\(/.test(SRC) && /SH\.headerCss\(\)/.test(SRC) && !/var HERO_CSS = \[/.test(SRC));
  check("1: ⭐ cpl_stories.js's HERO_FRAME is library.js's", JSON.stringify(libFrame) === JSON.stringify(tabFrame) && !!libFrame && !!libFrame.brody);

  // ── 2-4, 7. the panel's previews ─────────────────────────────────────────────
  const m = load("#cpl-stories/story/brody");
  await m.M.activate(); await settle(); await settle();
  const tabs = Array.from(m.doc.querySelectorAll("#cst-panel [data-prev]")).map((b) => b.textContent);
  check("2: the tabs name the real views", tabs.join("|") === "Hero header|Story slide show|Fact Sheet|MAP website", tabs.join("|"));
  let f = frame(m);
  check("2: the hero opens at desktop width, 1440", !!f && f.getAttribute("width") === "1440" && f.parentNode.getAttribute("data-w") === "1440");
  const hero = new JSDOM(f ? f.getAttribute("srcdoc") : "").window.document;
  const css = hero.querySelector("style") ? hero.querySelector("style").textContent : "";
  // S848 (Sam, 2026-12-21): "the funding view is good as is and is currently the model for the library preview", then
  // "Match funding on all" (the Hero header type only). The frame draws the funding hero's look.
  check("3: ⭐ the frame draws the Hero header in the funding hero's look: its title, the photo in the right 42% on the curve, no ring, no edge wash",
    !!hero.querySelector("header.shh .shh-title") && hero.querySelector(".shh-title").textContent === "CPL Library" && !!hero.querySelector(".shh-slide img") &&
    /\.shh-slide\{[^}]*clip-path:ellipse\(67% 60% at 75% 50%\)/.test(css) && /\.shh-photo\{[^}]*width:42%/.test(css) &&
    !/calc\(67% \+ 18px\)/.test(css) && !/\.shh-photo::(before|after)/.test(css));
  check("3: ⭐ the words hug the curve through the live heroes' own hug(), run by wireHeader (no CSS-only shape)",
    !/shape-outside:ellipse/.test(css) && !hero.querySelector(".shh-hug") && /wireHeader\(/.test(f.getAttribute("srcdoc")));
  check("3: ⭐ the frame is the funding hero's height, and carries the My CPL Story mark on the photo",
    !/--shh-ratio/.test(hero.querySelector("header.shh").getAttribute("style") || "") && /min-height:clamp\(380px,30vw,520px\)/.test(css) &&
    !!hero.querySelector(".shh-photo .shh-markwrap .shh-mark"));
  check("3: ⭐ the story reads as the live heroes show it: name, the path (no unit count), headline; no quote line",
    hero.querySelector(".shh-sig .nm").textContent === "Brody" && hero.querySelector(".shh-sig .cap").textContent === "High school → Associate degree" &&
    hero.querySelector(".shh-sig .hd").textContent === "An associate degree in one year." && !hero.querySelector(".shh-sig .qt"));
  check("3: ⭐ a published story keeps its own photo and its framing in the hero",
    /library\/my-cpl-story\/photos\/brody\.jpg$/.test(hero.querySelector(".shh-slide img").getAttribute("src")) &&
    /--dy:27%/.test(hero.querySelector(".shh-slide").getAttribute("style")) && /--py:29%/.test(hero.querySelector(".shh-slide").getAttribute("style")));
  check("3: the frame loads the shared hero to wire the name and the words' place", /<script src="library\/story_hero\.js"><\/script>/.test(f.getAttribute("srcdoc")) && /wireHeader\(/.test(f.getAttribute("srcdoc")));
  const live = Array.from(m.doc.querySelectorAll("#cst-prev .cst-live a"));
  check("13: ⭐ the Hero header tab opens the public CPL Library in a new tab, and links the other hero views (v8 item 13)",
    live.length === 4 && live[0].getAttribute("href") === "library/" && live[0].getAttribute("target") === "_blank" && /^Open live view/.test(live[0].textContent) &&
    live.some((a) => a.getAttribute("href") === "funding-model/") && live.some((a) => a.getAttribute("href") === "library/adopt/"));

  // An edit reaches the hero once typing stops (no reload per key).
  const head = m.doc.getElementById("cst-f-headline");
  head.value = "One year, one degree."; head.dispatchEvent(new m.w.Event("input", { bubbles: true }));
  const sameFrame = frame(m) === f;
  await wait(450);
  const after = new JSDOM(frame(m).getAttribute("srcdoc")).window.document;
  check("3: an edit waits for typing to stop, then reaches the hero", sameFrame && after.querySelector(".shh-sig .hd").textContent === "One year, one degree.");

  click(m, '[data-pvw="phone"]');
  f = frame(m);
  check("2: Phone sets the frame to 390 wide (the hero's phone layout applies inside it)", !!f && f.getAttribute("width") === "390" &&
    m.doc.querySelector('[data-pvw="phone"]').getAttribute("aria-pressed") === "true");

  // ── 7. the logo ──────────────────────────────────────────────────────────────
  const prevText = m.doc.getElementById("cst-prev").textContent;
  // Sam, 2026-12-18 (on #5045): no explanatory text on the preview tabs, the logo note included.
  check("7: the preview carries no logo explainer (Sam, 2026-12-18: no explanatory text on the previews)", !/draws the college logo/.test(prevText));

  // ── 4. the story slide show ──────────────────────────────────────────────────
  click(m, '[data-pvw="desktop"]'); click(m, '[data-prev="story"]');
  f = frame(m);
  check("4: ⭐ the story tab opens the real story view, paused, as the preview", !!f && f.getAttribute("src") === "library/my-cpl-story/index.html?preview=1&still=1" && f.getAttribute("width") === "1440");
  const p = m.M.previewStory();
  check("4: ⭐ previewStory() is the page's own shape: k, name, college, head, story, quote, photo",
    p.k === "brody" && p.name === "Brody" && p.head === "One year, one degree." && p.story === ROW.story && p.quote === ROW.quote && p.photo === "photos/brody.jpg", JSON.stringify(p));
  check("4: ⭐ with the logo box checked, previewStory() carries the logo field (S807)", "logo" in p, JSON.stringify(p));
  check("4: the shown name drops a last initial and keeps a suffix", m.M._shownName("Matthew M.") === "Matthew" && m.M._shownName("Santiago Jr.") === "Santiago Jr.");

  // ── 6. the Fact Sheet ────────────────────────────────────────────────────────
  click(m, '[data-prev="fact"]');
  f = frame(m);
  const factSrc = f ? f.getAttribute("srcdoc") : "";
  check("6: ⭐ the Fact Sheet tab loads the Fact Sheet's stylesheet and its renderer", /href="fact-sheet\/factsheet\.css"/.test(factSrc) && /src="fact-sheet\/cpl_stories_render\.js"/.test(factSrc));
  const data = JSON.parse(factSrc.match(/window\.CPL_STORIES=(\{.*?\});<\/script>/)[1]);
  // Sam, 2026-12-18 (on #5045): the card draws from the story's own fields; the MAP website card words are no longer read.
  check("6: ⭐ the card reads the story's own name, path and words, and the story's own published photo (v8 item 7; Sam, 2026-12-18)",
    data.stories.length === 1 && data.stories[0].name === m.M._state.draft.display_name && data.stories[0].pathway === (m.M._state.draft.path || "") &&
    data.stories[0].quote === (m.M._state.draft.quote || m.M._state.draft.short_story || "") && data.stories[0].quote !== "From the MAP website." &&
    data.stories[0].img === "library/my-cpl-story/photos/brody.jpg", JSON.stringify(data.stories[0]));
  // The Fact Sheet's own renderer draws that card.
  const fsd = new JSDOM('<!doctype html><div class="cpl-stories-more"><div id="cpl-stories-grid"></div></div>', { runScripts: "outside-only" });
  fsd.window.CPL_STORIES = data;
  fsd.window.eval(fs.readFileSync("fact-sheet/cpl_stories_render.js", "utf8"));
  await wait(20);  // the renderer waits for DOMContentLoaded, as on the Fact Sheet
  const card = fsd.window.document.querySelector(".cpl-story-card");
  check("6: ⭐ the Fact Sheet's renderer draws one card from that shape", !!card && card.querySelector(".cpl-story-name").textContent === data.stories[0].name &&
    (!data.stories[0].quote || card.querySelector(".cpl-story-quote").textContent.indexOf(data.stories[0].quote.slice(0, 20)) >= 0) &&
    card.querySelector("img.cpl-story-photo").getAttribute("src") === "library/my-cpl-story/photos/brody.jpg");
  // The Fact Sheet card with framing, units and a logo (v8 items 7, 10, 11), as the renderer draws it.
  const fx = new JSDOM('<!doctype html><div class="cpl-stories-more"><div id="cpl-stories-grid"></div></div>', { runScripts: "outside-only" });
  fx.window.CPL_STORIES = { stories: [{ name: "John N.", pathway: "Wastewater Professional → College Graduate", quote: "It counted.", units: "15",
    img: "library/my-cpl-story/photos/johnn.jpg", logo: "library/my-cpl-story/logos/sbvc.png", college: "San Bernardino Valley College", frame: { x: 50, y: 72, z: 100 } },
    { name: "Off-site", img: "http://example.org/x.jpg", logo: "javascript:alert(1)" }] };
  fx.window.Math.random = () => 0;
  fx.window.eval(fs.readFileSync("fact-sheet/cpl_stories_render.js", "utf8"));
  await wait(20);
  const cards = Array.from(fx.window.document.querySelectorAll(".cpl-story-card"));
  const jc = cards.filter((c) => c.querySelector(".cpl-story-name").textContent === "John N.")[0], oc = cards.filter((c) => c !== jc)[0];
  check("7: ⭐ the Fact Sheet card shows the photo at John's focal point, 50% 72%, at its own size",
    !!jc && /object-position:50% 72%/.test(jc.querySelector("img.cpl-story-photo").getAttribute("style")) && !!jc.querySelector(".cpl-story-ph"));
  check("7: ⭐ units in plain words right before the path, then the quote and the college logo",
    jc.querySelector(".cpl-story-path").textContent === "15 units in Wastewater Professional → College Graduate" && !jc.querySelector(".chip,.badge") &&
    jc.querySelector("img.cpl-story-logo").getAttribute("src") === "library/my-cpl-story/logos/sbvc.png" && /San Bernardino Valley College logo/.test(jc.querySelector("img.cpl-story-logo").alt));
  check("7: a photo or logo from anywhere else is not drawn (only https, or this site's story folder)", !!oc && !oc.querySelector("img"));

  // A story not yet published: no folder photo, the default framing, the caption with units.
  const m2 = load("#cpl-stories/story/newstudent");
  await m2.M.activate(); await settle(); await settle();
  const h2 = new JSDOM(frame(m2).getAttribute("srcdoc")).window.document;
  check("3: a new story shows its name and the units as plain text before the path (v8 item 11), and says no photo rather than a broken one",
    h2.querySelector(".shh-sig .nm").textContent === "Ana" && h2.querySelector(".shh-sig .cap").textContent === "9 units in High school → Associate degree" &&
    !h2.querySelector(".shh-slide"));

  // ── 5. the story page reads the preview only when asked ─────────────────────
  const HOOK = /try\{if\(\/\[\?&\]preview=1\/\.test\(location\.search\)&&window\.parent!==window&&window\.parent\.CPL_STORIES_TAB&&window\.parent\.CPL_STORIES_TAB\.previewStory\)\{var PV=window\.parent\.CPL_STORIES_TAB\.previewStory\(\);if\(PV\)S=\[PV\];\}\}catch\(e\)\{\}/;
  check("5: ⭐ the template reads the preview right after S, only with ?preview=1 from a parent tab", HOOK.test(TEMPLATE) && TEMPLATE.indexOf("var S=__STORIES__;") < TEMPLATE.search(HOOK));
  check("5: ⭐ the built story page carries the same hook", HOOK.test(PAGE) && PAGE.indexOf("var S=[") < PAGE.search(HOOK));

  let pass = 0;
  for (const [n, ok, why] of results) { console.log((ok ? "PASS " : "FAIL ") + n + (ok || why === undefined ? "" : " — " + why)); if (ok) pass++; }
  console.log("cpl_stories_preview.test.js: " + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.log("FAIL the test threw: " + (e && e.stack || e)); process.exit(1); });
