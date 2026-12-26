// The Team Library (Sam's approved mock, 2026-12-11: "it all looks ready to go"; issue #4501, piece 2).
// Spec: CPLBrain/decision-sheets/20261211_library_redesign_piece2_full_width_mock.html.
//
// Guards what the build must not get wrong:
//   - the hero reads Team Library and cycles every My CPL Story photo, read from the story view itself (no copy),
//     its caption by the story view's own rule, with a Pause control;
//   - the List's headers are underlined words with aria-sort on the sorted column and the words "Sorted ...", no arrow
//     glyph (the Updated column and its date sort left with the six columns, 2026-12-13);
//   - each row: a tag after the title, Open, Take off or Publish, Replace file, and "Sierra finds it by" with at most
//     12 keyword chips;
//   - one Details section: Save and Cancel appear only after a change, Your name is required, Retire sits in its
//     actions, and Edit keywords lands on the keyword box, where Enter adds and Remove drops;
//   - keywords save through cpl_library_set_public() with the listing unchanged (no new write surface);
//   - Clear filters, a sentence on every button, the section in the page flow, the tokens in both HTMLs.
//
// Run from repo root: `npm test` (or `node tests/library_team_library.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("library.js", "utf8");
const LIST = fs.readFileSync("commons_list.js", "utf8");
const STORY = fs.readFileSync("library/my-cpl-story/index.html", "utf8");
const P = "https://cpl-initiative.github.io/cpl-project-tracker/library/";
const MANY = ["veterans", "apprenticeship", "nursing", "fire", "police", "welding", "ESL", "IET", "CDCP", "credit", "portfolio", "exam", "industry", "military"];

const ROWS = [
  { id: "a1", slug: "listed-flyer", title: "A listed flyer", kind: "visual", project: "ELL IET CPL", made_on: "2026-10-23", status: "approved",
    seen_by: "public", home: "web", url: P + "listed-flyer/", public_listed: true, public_topics: MANY, sources: [], versions: [],
    updated_at: "2026-11-05T10:00:00Z" },
  { id: "a2", slug: "team-memo", title: "Team memo", kind: "document", made_on: "2026-10-19", status: "draft", seen_by: "team",
    home: "web", url: "https://claude.ai/artifact/memo", public_topics: ["CPL"], sources: [], versions: [], updated_at: "2026-11-04T09:00:00Z" },
  // Updated "2026-9-30" sorts after "2026-11-..." as text; as a date it is the oldest.
  { id: "a3", slug: "old-deck", title: "Old deck", kind: "deck", made_on: "2026-09-01", status: "presented", seen_by: "team",
    home: "web", url: "https://claude.ai/artifact/deck", sources: [], versions: [], updated_at: "2026-09-30T10:00:00Z" }
];

function response(status, body, text) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); }, text: function () { return Promise.resolve(text != null ? text : JSON.stringify(body)); } });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0))).then(() => new Promise((r) => setTimeout(r, 0)));
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); }

function load() {
  const dom = new JSDOM('<!doctype html><html><head></head><body><section id="tab-library"><div id="library-root"></div></section></body></html>',
    { url: "https://example.org/#library", runScripts: "dangerously" });
  const w = dom.window, writes = [];
  w.localStorage.setItem("cpl_team_pass", "p");
  w.localStorage.setItem("cpl_library_author", "Sam");
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.matchMedia = function () { return { matches: false, addListener: function () {}, addEventListener: function () {} }; };
  w.fetch = function (url, init) {
    url = String(url);
    if (init && init.method && init.method !== "GET") { writes.push({ url: url, method: init.method, body: JSON.parse(init.body || "{}") }); return response(200, [{}]); }
    if (/my-cpl-story\/index\.html/.test(url)) return response(200, null, STORY);
    if (/cpl_library_drafts|cpl_library_versions|cpl_library_checks/.test(url)) return response(200, []);
    return response(200, ROWS);
  };
  const l = w.document.createElement("script"); l.textContent = LIST; w.document.body.appendChild(l);
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w: w, doc: w.document, writes: writes, M: w.CPL_LIBRARY, root: w.document.getElementById("library-root") };
}

(async function () {
  const m = load();
  const doc = m.doc;
  await m.M.activate(); await settle();

  // ── The hero ──
  const hero = doc.getElementById("lib-teamhero");
  check("⭐ the title reads Team Library, in the hero above the tab's root",
    !!hero && hero.querySelector("h2").textContent === "Team Library" && hero.nextElementSibling === m.root);
  check("no 'Your team's Library' line and no gold bar under the title", !/Your team's Library/.test(doc.body.textContent) && !hero.querySelector(".lib-goldbar,.lib-rule"));
  const parsed = m.M._hero.parse(STORY);
  // The count follows stories.json, never a typed number: the hourly sync adds and removes stories (S808: 37 to 36).
  // A new story can arrive before its photo does; its page says Photo coming, and the hero leaves it out until then.
  const LIB = require("path").join(__dirname, ".."), hasPhoto = (s) => require("fs").existsSync(require("path").join(LIB, "library/my-cpl-story/photos", s.k + ".jpg"));
  const SRC_COUNT = JSON.parse(require("fs").readFileSync(require("path").join(LIB, "scripts/innovation_showcase/stories.json"), "utf8")).filter(hasPhoto).length;
  const inView = (STORY.slice(STORY.indexOf("var S=")).split("\n")[0].match(/"photo":\s*"[^"]+"/g) || []).filter(function (x) { return !/_cta\./.test(x); }).length;
  check("⭐ every My CPL Story photo is read from the story view (no copy), the call to action left out",
    !!parsed && parsed.length > 0 && parsed.length === inView && parsed.length === SRC_COUNT && parsed.every(function (p) { return !/_cta/.test(p.photo); }), parsed && parsed.length);
  // Count slides, not images: a story framed with Show the whole photo draws its photo over a blurred copy
  // (`img.sh-back`), so one slide can hold two images (S839: the live sync set `fit`, and 38 stories drew 39).
  const slides = doc.querySelectorAll("#lib-teamhero .lib-slide");
  const photos = doc.querySelectorAll("#lib-teamhero .lib-slide img:not(.sh-back)");
  check("⭐ the hero holds one slide per story, each photo from the story view's folder",
    slides.length === parsed.length && photos.length === parsed.length &&
    Array.prototype.every.call(doc.querySelectorAll("#lib-teamhero .lib-slide img"), function (i) { return /^library\/my-cpl-story\/photos\//.test(i.getAttribute("src")); }),
    slides.length + " slides, " + photos.length + " photos");
  // The 37 seeded stories were framed by hand in code. A story a person adds in the manager (john-s, 2026-12-16) has no
  // entry here and never will: its framing is its own `frame` from the manager, else the default. So the guard is on
  // the seeded keys (read from the seed, never typed), and a person's new story cannot fail it.
  const SEEDED = (require("fs").readFileSync(require("path").join(__dirname, "..", "kb/migrations/2026-12-12_s801_cpl_stories_seed.sql"), "utf8").match(/^\s*\('[a-z0-9-]+',/gm) || [])
    .map(function (x) { return x.replace(/[^a-z0-9-]/g, ""); });
  const unframed = parsed.filter(function (p) { return SEEDED.indexOf(p.k) >= 0 && !m.M._hero.frame[p.k] && !p.frame; }).map(function (p) { return p.k; });
  check("every seeded story has its framing (a photo with none falls to the default and may crop a face)", SEEDED.length === 37 && unframed.length === 0, unframed.join());
  check("a story a person added in the manager needs no framing in code", parsed.filter(function (p) { return SEEDED.indexOf(p.k) < 0; }).every(function (p) { return !m.M._hero.frame[p.k]; }));
  check("the caption follows the story view's rule: units and note at the college, else the college",
    m.M._hero.caption({ units: 12, unitsNote: "and counting", college: "X College" }) === "12 units of CPL and counting at X College" &&
    m.M._hero.caption({ college: "Y College", unitsLabel: "Units TBD" }) === "Y College");
  check("the story beside the photo names the first student", doc.getElementById("lib-sig-name").textContent === parsed[0].name &&
    doc.getElementById("lib-sig-cap").textContent === m.M._hero.caption(parsed[0]));
  m.M._hero.show(1);
  check("the next photo brings its own story", doc.getElementById("lib-sig-name").textContent === parsed[1].name &&
    doc.querySelectorAll("#lib-teamhero .lib-slide.on").length === 1);
  // The college logo just below the headline (2026-12-15), as the public story heroes draw it.
  // The test gives one story a logo and takes another's away, on the tab's own copy of the stories, so the
  // check holds whatever the story data carries today (CI's status pin sets aside logos a job added later).
  {
    const st = m.M._hero.state.stories, wi = 0, wo = 1, was = [st[wi].logo, st[wo].logo];
    st[wi].logo = "logos/a-test-college.png"; delete st[wo].logo;
    m.M._hero.show(wi);
    const lg = doc.querySelectorAll("#lib-teamhero img.sh-logo"), hd = doc.getElementById("lib-sig-head");
    check("⭐ a story with a logo shows it just after the headline, the college in its alt, from the story view's logos",
      !!st[wi].college && lg.length === 1 && hd.nextElementSibling === lg[0] && lg[0].getAttribute("alt") === st[wi].college + " logo" &&
      lg[0].getAttribute("src") === "library/my-cpl-story/logos/a-test-college.png", lg[0] && lg[0].outerHTML);
    m.M._hero.show(wo);
    check("a story without a logo shows none", !doc.querySelector("#lib-teamhero img.sh-logo"));
    [wi, wo].forEach(function (n, i) { if (was[i]) st[n].logo = was[i]; else delete st[n].logo; });
    m.M._hero.show(1);
  }
  const pause = doc.getElementById("lib-hero-pause");
  check("a Pause photos control stops the cycling", !!pause && !pause.hidden && pause.textContent === "Pause photos");
  click(m.w, pause);
  check("and reads Play photos once paused", pause.textContent === "Play photos" && !m.M._hero.state.timer);
  check("the signature is the story view's mark, never a copy", /library\/my-cpl-story\/assets\/sam_signature\.png/.test(hero.style.getPropertyValue("--sigmask")));

  // ── The List's headers ──
  const ths = Array.prototype.slice.call(doc.querySelectorAll("#lib-list thead th"));
  const sorted = ths.filter(function (th) { return th.hasAttribute("aria-sort"); });
  // The list opens on Last edited, newest first (Sam, 2026-12-15; it opened on Status in workflow order from 2026-12-13);
  // tests/library_list_and_top.test.js guards the Status sort both ways.
  check("⭐ only the sorted column carries aria-sort", sorted.length === 1 && sorted[0].getAttribute("aria-sort") === "descending", sorted.length);
  check("and says Sorted in words beside an underlined word, with no arrow glyph",
    /newest first/.test(sorted[0].textContent) && !/[\u2190-\u21ff\u25b2-\u25bf]/.test(doc.querySelector("#lib-list thead").textContent));
  check("every header is a button word", ths.every(function (th) { return !!th.querySelector("button.libl-sort"); }));

  // ── Each row ──
  const rowOf = function (t) { return Array.prototype.filter.call(doc.querySelectorAll("#lib-list tbody tr"), function (tr) { return tr.textContent.indexOf(t) >= 0; })[0]; };
  const fl = rowOf("A listed flyer"), memo = rowOf("Team memo");
  check("⭐ the tag after the title: In the Public Library, or Team only",
    fl.querySelector(".lib-pubtag").textContent === "In the Public Library" && memo.querySelector(".lib-pubtag").textContent === "Team only");
  const words = function (tr) { return Array.prototype.map.call(tr.querySelectorAll(".lib-rowacts button"), function (b) { return b.firstChild.nodeValue.trim(); }).join("|"); };
  check("⭐ row actions on one row: Open, Take off the Public Library, Replace file", words(fl) === "Open|Take off the Public Library|Replace file", words(fl));
  check("a team piece offers Publish in its place", /^Open\|Publish/.test(words(memo)), words(memo));
  check("⭐ 'Sierra finds it by', then Edit keywords, then the chips",
    /^Sierra finds it by\s*Edit keywords/.test(fl.querySelector(".lib-kwline").textContent.trim()) && (function () {
      // Read as two steps: jsdom's selector engine misses ".lib-kwline [data-barkw] + ul.lib-kwchips" in the three-column
      // row although the nodes are there (2026-12-13).
      const u = fl.querySelector(".lib-kwline [data-barkw] + ul");
      return !!u && u.classList.contains("lib-kwchips");
    })());
  check("⭐ at most 12 chips", fl.querySelectorAll(".lib-kwline .lib-kwchips li").length === 12, fl.querySelectorAll(".lib-kwline .lib-kwchips li").length);
  check("a piece with no keywords says so", /No keywords yet/.test(rowOf("Old deck").querySelector(".lib-kwline").textContent));

  // ── Details ──
  click(m.w, memo.querySelector('[data-barkw="a2"]')); await settle();
  const form = doc.querySelector('form.lib-detform[data-editform="a2"]');
  check("⭐ Edit keywords opens the one Details section at the keyword box", !!form && doc.activeElement === doc.getElementById("le-kwadd"));
  check("one Details section, no Edit details anywhere", !/Edit details/.test(m.root.textContent) && doc.querySelectorAll("form.lib-detform").length === 1);
  check("⭐ the section sits in the page flow, never a fixed bar with a grip", !doc.querySelector("[data-bargrip],.lib-bargrip") && SRC.indexOf('" .lib-bbar," + R + " .lib-fbar{position:static') >= 0);
  const dirty = doc.getElementById("le-dirty");
  check("⭐ Save and Cancel stay hidden until a change", !!dirty && dirty.hidden && !!dirty.querySelector("#le-save") && !!dirty.querySelector("[data-detcancel]"));
  check("Retire sits in the section's actions", !!doc.querySelector('.lib-detacts [data-retire="a2"]'));
  const add = doc.getElementById("le-kwadd");
  add.value = "noncredit"; add.dispatchEvent(new m.w.KeyboardEvent("keydown", { key: "Enter", bubbles: true })); await settle();
  const chips = function () { return Array.prototype.map.call(doc.querySelectorAll("#le-kwlist li > span"), function (s) { return s.textContent; }).join("|"); };
  check("⭐ Enter adds a keyword", chips() === "CPL|noncredit", chips());
  check("and the change shows Save and Cancel", !dirty.hidden && !doc.getElementById("le-dirty").hidden);
  click(m.w, doc.querySelector('#le-kwlist [data-kwdel="0"]')); await settle();
  check("⭐ Remove drops one", chips() === "noncredit", chips());
  check("Your name is required", doc.getElementById("le-by").required);
  doc.getElementById("le-by").value = "";
  form.dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true })); await settle();
  check("a save with no name writes nothing", m.writes.length === 0, JSON.stringify(m.writes).slice(0, 200));
  let f2 = doc.querySelector('form.lib-detform[data-editform="a2"]');
  doc.getElementById("le-by").value = "Sam";
  f2.dispatchEvent(new m.w.Event("submit", { bubbles: true, cancelable: true })); await settle();
  const rpc = m.writes.filter(function (x) { return /rpc\/cpl_library_set_public/.test(x.url); });
  check("⭐ the keywords save through cpl_library_set_public(), the listing unchanged",
    rpc.length === 1 && rpc[0].body.p_slug === "team-memo" && rpc[0].body.p_listed === false && JSON.stringify(rpc[0].body.p_topics) === '["noncredit"]' && rpc[0].body.p_by === "Sam",
    JSON.stringify(rpc).slice(0, 300));
  check("and no record PATCH when only the keywords changed", !m.writes.some(function (x) { return x.method === "PATCH"; }));
  check("no new write surface: the RPC is the one the Publish form already calls", (SRC.match(/rpc\/cpl_library_set_public/g) || []).length === 1);

  // ── Clear filters, tips ──
  m.M._state.ls.q = "memo"; m.M._state.ls.f = "public"; m.M.render(); await settle();
  const clear = doc.querySelector("[data-clearfilters]");
  check("⭐ Clear filters replaces 'None (the list alone)'", !!clear && clear.textContent === "Clear filters" && !/the list alone/.test(doc.body.textContent));
  click(m.w, clear); await settle();
  check("and clears the search and the filter", !m.M._state.ls.q && !m.M._state.ls.f);
  await settle();
  const buttons = Array.prototype.slice.call(doc.querySelectorAll("#tab-library button"));
  const bare = buttons.filter(function (b) { const id = b.getAttribute("aria-describedby"); return !id || !doc.getElementById(id) || !doc.getElementById(id).textContent.trim(); });
  check("⭐ every button carries a one-sentence explanation (aria-describedby)", buttons.length > 10 && bare.length === 0,
    bare.slice(0, 12).map(function (b) { return b.outerHTML.slice(0, 120); }).join(" ; "));
  check("each explanation is one sentence ending in a period", Array.prototype.every.call(doc.querySelectorAll("#lib-tips span"), function (s) { return /^[A-Z][^]*\.$/.test(s.textContent.trim()); }));

  // ── Tokens in both HTMLs, and tabs that forget ──
  const A = fs.readFileSync("CPL_Dashboard.html", "utf8"), B = fs.readFileSync("index.html", "utf8");
  const toks = ["--lib-sig-name", "--lib-sig-cap", "--lib-sig-head", "--lib-sig-mark", "--lib-chip", "--lib-sel-bg", "--lib-tip-bg", "--lib-tip-fg", "--lib-hero-title", "--lib-logo-plate", "--lib-logo-pad"];
  check("⭐ the hero and section tokens sit in both HTMLs, light and dark (Rule 4)",
    toks.every(function (t) { return (A.split(t + ":").length - 1) === 3 && (B.split(t + ":").length - 1) === 3; }));
  // The hero rules live in HERO_CSS (shared with the stories manager's preview, S803), just above ensureCss.
  const cssAt = SRC.indexOf("var HERO_CSS") >= 0 ? SRC.indexOf("var HERO_CSS") : SRC.indexOf("function ensureCss");
  const css = SRC.slice(cssAt, cssAt + 200000);
  // Sam, 2026-12-12: "Signature is cutoff on bottom--either move it up or have it overlay the section below". The hero
  // clips nothing, stacks above the section below, and the mark still hangs past its lower edge (never moved up onto a face).
  const heroRule = (css.match(/"#lib-teamhero\{[^"]*"(?:\s*\+\s*"[^"]*")*/) || [""])[0];
  check("the hero does not clip the signature (no overflow:hidden on #lib-teamhero)", heroRule && !/overflow\s*:\s*hidden/.test(heroRule), heroRule.slice(0, 160));
  check("the hero stacks above the section below (position and a z-index)", /position:relative/.test(heroRule) && /z-index:\d/.test(heroRule));
  check("the signature still hangs past the hero's lower edge on desktop and phone",
    /\.lib-markwrap\{position:absolute;z-index:\d;left:20%;bottom:-\d+px/.test(css) && /\.lib-markwrap\{left:16px;bottom:-\d+px;\}/.test(css));
  check("each photo keeps the hero's rounded right corners on its own clip", /\.lib-slide\{position:absolute;inset:0;overflow:hidden;border-radius:0 8px 8px 0;/.test(css));
  const heroEl = doc.getElementById("lib-teamhero");
  check("in the page, the hero's computed overflow is not hidden", heroEl && m.w.getComputedStyle(heroEl).overflow !== "hidden",
    heroEl ? m.w.getComputedStyle(heroEl).overflow : "no hero");
  check("the tab's new CSS uses tokens, no raw hex in the hero or section rules", !/\.lib-(teamhero|sig|kwchips|pubtag|tipbox)[^}]*#[0-9a-fA-F]{3,6}\b/.test(css));
  m.M._state.ls.q = "x"; m.M._state.ls.f = "public";
  doc.dispatchEvent(new m.w.CustomEvent("cpl-tab-activated", { detail: { tab: "library" } }));
  m.w.dispatchEvent(new m.w.CustomEvent("cpl-tab-activated", { detail: { tab: "library" } })); await settle();
  check("the tab forgets its search and filter on a new visit", !m.M._state.ls.q && !m.M._state.ls.f);

  let pass = 0;
  for (const [name, ok, why] of results) {
    console.log((ok ? "  ok  " : "  FAIL  ") + name + (ok || why == null ? "" : "  -- " + why));
    if (ok) pass++;
  }
  console.log("\nlibrary_team_library.test.js: " + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch(function (e) { console.error(e); process.exit(1); });
