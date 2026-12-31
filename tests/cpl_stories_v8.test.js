// My CPL Stories, the v8 UI spec (Sam approved the 13 items, 2026-12-18). What fails without each guard:
//
//   H1-H4  the header: Add a story is the one filled button beside the summary cards, the cards are the filter, the
//          order view and the deck reader sit outside View as (items 1 to 4).
//   F1-F5  framing for each preview surface: a control changes the open surface only, a surface never framed takes the
//          Hero header's, the safe zone moves the photo 15% right, and the save and the preview carry it (items 5, 10).
//   W1-W3  the MAP website card: 315 by 208, a 104px photo band, no units chip, the surface's zoom and nudge (item 8).
//   D1     Sources and history is gone; the Story details at the panel's foot keep Permission (item 9).
//   L1     every preview tab links its live page in a new tab (item 13).
//   S1-S6  the shared hero: the nudge over a blurred copy, the caption rule (item 11), the full-story popup from the
//          name with Escape, a click outside and Close, focus back on the name, the rotation paused while open (12).
//
// Run from repo root: `node tests/cpl_stories_v8.test.js` (or `npm test`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const read = (f) => fs.readFileSync(f, "utf8");
const SRC = read("cpl_stories.js"), SH_JS = read("library/story_hero.js");
const ROWS = [
  { id: "33333333-3333-3333-3333-333333333333", story_key: "johnn", display_name: "John N.", college: "San Bernardino Valley College",
    path: "Wastewater Professional → College Graduate", units: "15", headline: "His license counted.", story: "Long story.", full_story: "",
    quote: "It all counted.", rating: 5, status: "Published", status_why: "On the MAP website", look: [], consent: "Given", consent_date: "2026-12-01",
    release: {}, photo_path: null, photo_url: "https://map.rccd.edu/johnn.jpg", original_path: null, frame: {}, source: "MAP website",
    web: { name: "John N.", path: "Wastewater Professional → College Graduate", quote: "It all counted.", college: "San Bernardino Valley College" },
    updated_at: "2026-12-12T12:00:00Z" },
  { id: "44444444-4444-4444-4444-444444444444", story_key: "ana", display_name: "Ana R.", college: "Norco College", path: "", units: "9",
    headline: "", story: "", full_story: "", quote: "", rating: null, status: "Draft", look: [], consent: "", release: {}, photo_path: null,
    photo_url: "", original_path: null, frame: {}, source: "", web: {}, updated_at: "2026-12-12T12:00:00Z" }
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
    if (/my-cpl-story\/index\.html/.test(url)) return response(200, 'var S=[{"k":"johnn","name":"John","college":"San Bernardino Valley College","photo":"photos/johnn.jpg"}];\n');
    if (method === "GET") return response(200, JSON.parse(JSON.stringify(ROWS.map((r) => Object.assign({ photos: [], show_logo: false }, r)))));
    return response(201, [Object.assign({ updated_at: "2026-12-18T13:00:00Z" }, JSON.parse(init.body))]);
  };
  const sh = w.document.createElement("script"); sh.textContent = SH_JS; w.document.body.appendChild(sh);
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, doc: w.document, sent, M: w.CPL_STORIES_TAB };
}
function slide(m, id, v) { const el = m.doc.getElementById(id); el.value = String(v); el.dispatchEvent(new m.w.Event("input", { bubbles: true })); }
function click(m, sel) { const b = m.doc.querySelector(sel); if (b) b.dispatchEvent(new m.w.MouseEvent("click", { bubbles: true })); return !!b; }

(async function () {
  // ── H. the header ──────────────────────────────────────────────────────────
  {
    const m = load("#cpl-stories");
    await m.M.activate(); await settle();
    const head = m.doc.querySelector(".cst-head"), add = head && head.querySelector("button.cst-add");
    check("H1: ⭐ + Add a story is the header's filled button, beside the summary cards", !!add && add.textContent === "+ Add a story" &&
      add.parentNode.querySelector(".cst-cards") && /\.cst-add\{[^}]*background:var\(--cst-link\)[^}]*min-height:48px/.test(SRC));
    const cards = Array.from(head.querySelectorAll(".cst-cards [data-filter]")).map((b) => b.querySelector("span").textContent + "=" + b.querySelector("b").textContent);
    check("H2: ⭐ the cards are the seven filters with their counts, one pattern (no Show row, no separate counters)",
      cards.join("|") === "All=2|Needs a look=0|Drafts=1|Waiting on permission=0|Published=1|On the MAP website=1|Hidden=0" &&
      !m.doc.querySelector(".cst-counts") && !m.doc.querySelector('[aria-label="Show stories"] .cst-lbl'), cards.join("|"));
    click(m, '.cst-cards [data-filter="draft"]'); await settle();
    const names = Array.from(m.doc.querySelectorAll(".cst-t tbody [data-open]")).map((b) => b.textContent);
    check("H3: a card filters the list and shows itself pressed", names.join() === "Ana R." &&
      m.doc.querySelector('.cst-cards [data-filter="draft"]').getAttribute("aria-pressed") === "true", names.join());
    const draft = () => m.doc.querySelector('.cst-cards [data-filter="draft"]');
    draft().focus(); click(m, '.cst-cards [data-filter="draft"]'); await settle();
    check("H3: ⭐ a second press shows every story again, and the focus stays on the figure", draft().getAttribute("aria-pressed") === "false" &&
      m.doc.querySelector('.cst-cards [data-filter="all"]').getAttribute("aria-pressed") === "true" && m.doc.querySelectorAll(".cst-t tbody tr").length === 2 && m.doc.activeElement === draft());
    const va = m.doc.querySelector('[aria-label="View as"]'), deck = m.doc.querySelector('[data-act="deck"]');
    check("H4: ⭐ View as is List | Cards; Set order of appearance and Add stories or photos from a deck stand outside it",
      Array.from(va.querySelectorAll("button")).map((b) => b.textContent).join("|") === "List|Cards" && !!deck &&
      deck.textContent === "Add stories or photos from a deck" && !va.contains(deck) &&
      m.doc.querySelector('[data-view="order"]').textContent === "Set order of appearance");
  }

  // ── C. the header's summary cards and the Cards gallery do not share class names (COBIx, 2026-12-18) ──
  check("C1: ⭐ the gallery's grid rule is its own: .cst-gallery/.cst-gcard, and .cst-cards stays the header's flex row",
    /\.cst-gallery\{display:grid;/.test(SRC) && !/\.cst-cards\{display:grid/.test(SRC) && /class="cst-cards cpl-figs"/.test(SRC) &&
    /<ul class="cst-gallery" id="cst-list"/.test(SRC) && /<li class="cst-gcard"/.test(SRC) && !/\.cst-card\{border:1px solid var\(--cst-line\);border-radius:12px/.test(SRC));

  // ── K. the lens, and the panel's order and words (Sam, 2026-12-18, on #5045, items A to E) ──
  {
    const m = load("#cpl-stories/story/johnn");
    await m.M.activate(); await settle(); await settle();
    const d = () => m.M._state.draft;
    const secs = Array.from(m.doc.querySelectorAll("#cst-panel h4.cst-sec")).map((h) => h.textContent);
    const at = (t) => secs.indexOf(t);
    check("K1: ⭐ the preview sits below Student and Story and right above Photo (item B)",
      at("Student") < at("Story") && at("Story") < at("Preview") && at("Preview") + 1 === at("Photo"), secs.join(" | "));
    check("K2: ⭐ no MAP website card fields and no Source field in the panel (item E)",
      at("MAP website card") < 0 && at("Source") < 0 && !m.doc.querySelector('[data-f^="web.name"],[data-f="web.path"],[data-f="web.quote"],[data-f="web.college"],[data-f="source"]'));
    const ph = m.doc.querySelector("#cst-panel h4.cst-sec:nth-of-type(1)") && Array.from(m.doc.querySelectorAll("#cst-panel h4.cst-sec")).filter((h) => h.textContent === "Photo")[0];
    const after = ph && ph.nextElementSibling;
    check("K3: ⭐ nothing explains itself under Photo: the lens box comes straight after the heading (item D)",
      !!after && after.id === "cst-lensbox" && !/Drag the photo/.test(m.doc.getElementById("cst-panel").textContent));
    check("K4: ⭐ no explainer copy under any preview, only the preview and its live links (item C)", ["hero", "story", "fact", "web"].every((k) => {
      click(m, '[data-prev="' + k + '"]');
      const pv = m.doc.getElementById("cst-prev");
      return pv && !pv.querySelector("p.cst-dim:not(.cst-live)") && !/as it shows when|The Fact Sheet shows four|narrow size|published copy/.test(pv.textContent);
    }));
    click(m, '[data-prev="hero"]');
    const lens = m.doc.getElementById("cst-lens"), box = m.doc.getElementById("cst-lensbox");
    check("K5: ⭐ a lens button sits on the whole photo at the focal point and says where it is (item A)",
      !!lens && lens.tagName === "BUTTON" && /^Focal point: \d+% from the left, \d+% from the top\./.test(lens.getAttribute("aria-label")) &&
      !!box.querySelector("img#cst-lens-img") && /left:\d+%;top:\d+%/.test(lens.getAttribute("style")));
    // A surface already framed on its own: the lens takes its position away so one focal point drives every surface.
    d().frame = { v: 2, dx: 50, dy: 35, py: 20, zoom: 120, fit: false, s: { web: { dx: 0, dy: 58, zoom: 138 }, story: { dx: 10, dy: 10 } } };
    box.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100 });
    box.dispatchEvent(new m.w.MouseEvent("pointerdown", { bubbles: true, clientX: 60, clientY: 30 }));
    m.doc.dispatchEvent(new m.w.MouseEvent("pointermove", { bubbles: true, clientX: 140, clientY: 40 }));
    m.doc.dispatchEvent(new m.w.MouseEvent("pointerup", { bubbles: true }));
    const f = d().frame;
    check("K6: ⭐ dragging the lens sets one focal point: dx, dy and the phone band, and every surface drops its own position",
      f.v === 2 && f.dx === 70 && f.dy === 40 && f.py === 40 && f.zoom === 120 && f.s.web.dx === undefined && f.s.web.dy === undefined && f.s.web.zoom === 138 &&
      f.s.story.dx === undefined, JSON.stringify(f));
    check("K7: the lens stays where it was dropped, the same fixed size, and stays editable",
      lens.style.left === "70%" && lens.style.top === "40%" && /Focal point: 70% from the left, 40% from the top/.test(lens.getAttribute("aria-label")));
    const pv = m.M.previewStory();
    check("K8: ⭐ the pages get it: x 70 and y 40 at the top level, and each surface reads them too",
      pv.frame && pv.frame.x === 70 && pv.frame.y === 40 && pv.frame.py === 40 && pv.frame.s.web.x === 70 && pv.frame.s.web.y === 40 && pv.frame.s.web.z === 138, JSON.stringify(pv.frame));
    lens.dispatchEvent(new m.w.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    lens.dispatchEvent(new m.w.KeyboardEvent("keydown", { key: "ArrowUp", shiftKey: true, bubbles: true }));
    check("K9: the arrow keys move the lens (2 a press, 10 with Shift)", d().frame.dx === 72 && d().frame.dy === 30, JSON.stringify(d().frame));
    d().quote = ""; d().short_story = "A short story about John."; d().display_name = "John N."; d().path = "Wastewater Professional → College Graduate";
    d().web = { name: "Old card name", path: "Old path", quote: "Old quote", college: "Old college", closing: true };
    click(m, '[data-prev="web"]');
    const card = m.doc.querySelector(".cst-mapcard");
    check("K10: ⭐ the MAP website preview reads the story fields, the short story when there are no own words, never the old card words (item E)",
      !!card && card.querySelector(".cst-mapnm").textContent === "John N." && /Wastewater Professional/.test(card.querySelector(".cst-mappath").textContent) &&
      card.querySelector(".cst-mapq").textContent === "\u201CA short story about John.\u201D" && !/Old /.test(card.textContent));
    check("K11: the record's older card words and the closing-panel mark stay in the record (no data drop)",
      d().web.name === "Old card name" && d().web.closing === true);
  }

  // ── F, W, D, L. the panel ──────────────────────────────────────────────────
  {
    const m = load("#cpl-stories/story/johnn");
    await m.M.activate(); await settle(); await settle();
    const d = () => m.M._state.draft;
    check("F1: the framing box takes the Hero header's shape, with no Framing for explainer under Photo (Sam, 2026-12-18)",
      !m.doc.getElementById("cst-frame-for") && m.doc.getElementById("cst-frame").getAttribute("style") === "aspect-ratio:2.5/1");
    click(m, '[data-prev="web"]');
    check("F2: opening the MAP website preview points the controls at that surface, in its photo's shape",
      m.doc.getElementById("cst-frame").getAttribute("style") === "aspect-ratio:1/1");
    // Zoom and the nudge stay per surface; the lens sets the one focal point (Sam, 2026-12-18, A6).
    slide(m, "cst-fr-zoom", 138); click(m, '[data-act="moreframe"]'); slide(m, "cst-fr-sx", 3);
    const lb = m.doc.getElementById("cst-lensbox");
    lb.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100 });
    lb.dispatchEvent(new m.w.MouseEvent("pointerdown", { bubbles: true, clientX: 0, clientY: 58 }));
    m.doc.dispatchEvent(new m.w.MouseEvent("pointerup", { bubbles: true }));
    check("F3: ⭐ Zoom and the nudge change the open surface only; the lens sets the one focal point at the top level",
      d().frame.v === 2 && d().frame.s && d().frame.s.web.zoom === 138 && d().frame.s.web.sx === 3 && d().frame.s.web.dx === undefined &&
      d().frame.dx === 0 && d().frame.dy === 58 && d().frame.zoom !== 138 && !d().frame.sx, JSON.stringify(d().frame));
    const pv = m.M.previewStory();
    check("F4: ⭐ the preview carries it as the pages read it: s.web over the top level", !!pv.frame && pv.frame.s && pv.frame.s.web.z === 138 &&
      pv.frame.s.web.x === 0 && pv.frame.s.web.y === 58 && pv.frame.s.web.sx === 3 && pv.frame.z !== 138, JSON.stringify(pv.frame));
    m.M.render();
    const card = m.doc.querySelector(".cst-mapcard"), img = card && card.querySelector("img.cst-mapimg");
    check("W1: ⭐ the MAP website card is the narrow live size, 315 by 208, with a 104px photo band",
      !!card && /\.cst-mapcard\{width:315px;height:208px;/.test(SRC) && /\.cst-mapph\{[^}]*height:104px;/.test(SRC));
    check("W2: ⭐ the photo takes the surface's zoom from its focal point and the nudge, over a blurred copy",
      !!img && /object-position:0% 58%;transform:scale\(1\.38\);transform-origin:0% 58%;translate:3% 0%;/.test(img.getAttribute("style")) &&
      !!card.querySelector("img.cst-mapback[aria-hidden='true']"), img && img.getAttribute("style"));
    check("W3: ⭐ no units chip: the units read in plain words right before the path",
      card.querySelector(".cst-mappath").textContent === "15 units in Wastewater Professional → College Graduate" && !card.querySelector(".kpi,.chip,.badge"));
    const live = Array.from(m.doc.querySelectorAll("#cst-prev .cst-live a"));
    check("L1: the MAP website tab opens map.rccd.edu/cplstories in a new tab", live.length === 1 && live[0].getAttribute("href") === "https://map.rccd.edu/cplstories" &&
      live[0].getAttribute("target") === "_blank" && /opens in a new tab/.test(live[0].textContent));
    click(m, '[data-prev="story"]');
    const sl = Array.from(m.doc.querySelectorAll("#cst-prev .cst-live a"));
    const f = m.doc.querySelector("#cst-prev iframe.cst-pvf");
    check("L1: the slide show tab opens library/my-cpl-story/, and its preview is the shorter 2.7 to 1 frame (1440 by 533)",
      sl.length === 1 && sl[0].getAttribute("href") === "library/my-cpl-story/" && f.getAttribute("width") === "1440" && f.getAttribute("height") === "533");
    click(m, '[data-prev="fact"]');
    const fl = Array.from(m.doc.querySelectorAll("#cst-prev .cst-live a"));
    check("L1: the Fact Sheet tab opens the live Fact Sheet", fl.length === 1 && fl[0].getAttribute("href") === "fact-sheet/");
    click(m, '[data-prev="hero"]');
    if (!m.doc.querySelector('[data-act="safezone"]')) click(m, '[data-act="moreframe"]');
    click(m, '[data-act="safezone"]');
    check("F5: ⭐ Left-edge safe zone moves the Hero header's photo 15% right (sx 15), and the box shows the blurred copy",
      d().frame.sx === 15 && d().frame.v === 2 && m.doc.getElementById("cst-frame").classList.contains("cst-fit") &&
      /translate:15% 0%/.test(m.doc.getElementById("cst-frame-img").getAttribute("style")), JSON.stringify(d().frame));
    const heroDoc = new JSDOM(m.M._heroDoc(m.M.previewStory())).window.document, hs = heroDoc.querySelector(".shh-slide");
    check("F5: the Hero header preview draws it: the photo moved inside the curve over a blurred copy of itself",
      !!hs && hs.querySelectorAll("img").length === 2 && /translate:15% 0%/.test(hs.querySelector("img:not(.sh-back)").getAttribute("style")));
    check("D1: ⭐ no Sources and history view; Story details at the panel's foot keep Permission",
      !m.doc.querySelector('[data-prev="history"]') && /Permission: Agreed|Permission: Given/.test(m.doc.getElementById("cst-details").textContent) &&
      m.doc.getElementById("cst-details").compareDocumentPosition(m.doc.getElementById("cst-prev")) & 2);
    // The save writes the surfaces' framing as the sync reads it (scripts/stories_sync.py pub_frame).
    click(m, '[data-act="save"]'); await settle();
    const ws = m.sent.filter((x) => x.method !== "GET" && /cpl_stories/.test(x.url)), b = ws.length ? JSON.parse(ws[ws.length - 1].body) : {};
    check("F5: the save writes the version 2 frame with s.web and the Hero header's nudge", b.frame && b.frame.v === 2 && b.frame.sx === 15 && b.frame.s.web.zoom === 138, JSON.stringify(b.frame));
    // A surface reset to 0 under the nudged Hero header carries its 0, so the safe zone does not leak onto it (COBIx, #5045).
    d().frame.s.web.sx = 0;
    const pz = m.M.previewStory().frame;
    check("F6: ⭐ a surface reset to 0 under the Hero header's sx 15 carries sx 0 to the pages", pz.sx === 15 && pz.s.web.sx === 0, JSON.stringify(pz));
  }

  // ── S. the shared hero ─────────────────────────────────────────────────────
  {
    const w = new JSDOM('<!doctype html><body><p id="nm"></p><p id="cp"></p><p id="hd"></p><div id="ph"></div><button id="pb"></button></body>', { runScripts: "outside-only", pretendToBeVisual: true }).window;
    w.eval(SH_JS);
    const SH = w.CPL_STORY_HERO;
    const P = { k: "johnn", name: "John", college: "San Bernardino Valley College", path: "Wastewater Professional → College Graduate", units: "15",
      head: "His license counted.", quote: "It all counted.", photo: "photos/johnn.jpg", logo: "logos/sbvc.png", frame: { x: 50, y: 55, z: 100, sx: 15 } };
    const html = SH.slides([P], { slide: "hero-slide", on: "on", dir: "../my/" });
    check("S1: ⭐ a nudged frame puts a blurred copy behind the photo and moves the photo by translate (no page rule needed)",
      /<img class="sh-back"[^>]*style="position:absolute;inset:0;[^"]*filter:blur\(18px\)/.test(html) && /<img src="\.\.\/my\/photos\/johnn\.jpg" alt="" decoding="async" style="position:relative;translate:15% 0%">/.test(html), html);
    check("S2: ⭐ the caption puts the units in plain words right before the path (item 11)", SH.caption(P) === "15 units in Wastewater Professional → College Graduate" &&
      SH.caption({ units: "12", college: "Alpha College" }) === "12 units of CPL at Alpha College" && SH.caption({ path: "A → B", college: "X" }) === "A → B");
    // S848 (Sam, 2026-12-21: "the funding view is good as is and is currently the model for the library preview", then
    // "Match funding on all"): the Hero header takes the funding hero's height in place of the 2 to 1 frame.
    check("S3: the Hero header is the funding hero's height, with no frame ratio", !/--shh-ratio/.test(SH.header(P, { ratio: 2.7 })) &&
      /\.shh\{[^}]*min-height:clamp\(380px,30vw,520px\)/.test(SH.headerCss()) && !/aspect-ratio:var\(--shh-ratio/.test(SH.headerCss()));
    const api = SH.mount({ stories: [P, Object.assign({}, P, { k: "two", name: "Two" })], photo: "#ph", name: "#nm", cap: "#cp", head: "#hd", pause: "#pb", dir: "../my/" });
    await api.ready;
    const btn = w.document.querySelector("#nm button.sh-name");
    check("S4: ⭐ the name is an underlined button that says it opens a dialog", !!btn && btn.textContent === "John" && btn.getAttribute("aria-haspopup") === "dialog" &&
      /\.sh-name\{[^}]*text-decoration:underline/.test(w.document.getElementById("shm-css").textContent));
    // The popup's words (Sam, 2026-12-27: "take off the underlines on the links and just rely on the blue to indicate clickable").
    const popCss = w.document.getElementById("shm-css").textContent, word = (sel) => (popCss.match(new RegExp("\\" + sel + "\\{[^}]*\\}")) || [""])[0];
    check("S4b: Close and More CPL stories are link blue with no line at rest; it returns under the pointer and at keyboard focus",
      [".shm-more", ".shm-close"].every((sel) => /color:var\(--link/.test(word(sel)) && /text-decoration:none/.test(word(sel))) &&
      popCss.includes(":is(.shm-more,.shm-close):is(:hover,:focus-visible){text-decoration:underline;}"));
    const live0 = api.state.live;
    btn.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    const dlg = w.document.querySelector(".shm[role='dialog'][aria-modal='true']");
    // S844 (Sam, 2026-12-19): the path, then the units large, the headline, the story, the quote, the logo and More CPL stories.
    check("S5: ⭐ it opens the full story: photo, name, the path, the units large, quote, logo and More CPL stories; the rotation pauses",
      live0 === true && !!dlg && dlg.querySelector("h2").textContent === "John" && dlg.querySelector(".shm-path").textContent === "Wastewater Professional → College Graduate" &&
      dlg.querySelector(".shm-units b").textContent === "15" && dlg.querySelector(".shm-units span").textContent === "units of college credit" &&
      dlg.querySelector(".shm-more").textContent === "More CPL stories" && /index\.html$/.test(dlg.querySelector(".shm-more").getAttribute("href")) &&
      dlg.querySelector(".shm-q").textContent === "\u201CIt all counted.\u201D" && dlg.querySelector("img.sh-logo").getAttribute("src") === "../my/logos/sbvc.png" &&
      dlg.querySelector(".shm-photo img.shm-main").getAttribute("src") === "../my/photos/johnn.jpg" && api.state.live === false && w.document.activeElement === dlg.querySelector(".shm-close"));
    w.document.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    check("S6: ⭐ Escape closes it, focus returns to the name and the rotation starts again",
      !w.document.querySelector(".shm-back") && w.document.activeElement === w.document.querySelector("#nm button.sh-name") && api.state.live === true);
    w.document.querySelector("#nm button.sh-name").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    const back = w.document.querySelector(".shm-back");
    back.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    const goneOutside = !w.document.querySelector(".shm-back");
    w.document.querySelector("#nm button.sh-name").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    w.document.querySelector(".shm-close").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    check("S6: a click outside or Close dismisses it too", goneOutside && !w.document.querySelector(".shm-back"));
    api.stop();
  }
  // The heroes that mount the shared component all get the popup; the Team Library loads it for its own hero.
  check("S7: the Team Library hero makes its name the popup's button once the shared hero has loaded", /SH\.nameButton\(nmEl, p,/.test(read("library.js")) &&
    /sc\.src = "library\/story_hero\.js"/.test(read("library.js")));

  let bad = 0;
  results.forEach(function (r) { if (!r[1]) { bad++; console.log("  FAIL  " + r[0] + (r[2] != null ? "  -- " + r[2] : "")); } });
  console.log("\ncpl_stories_v8.test.js: " + (results.length - bad) + "/" + results.length + " checks passed");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("FAIL the test threw: " + (e && e.stack || e)); process.exit(1); });
