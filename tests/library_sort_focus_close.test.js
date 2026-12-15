// The Team Library's list order, the clicked row and the page's Close (Sam, 2026-12-15, in session; cpl_memory row
// r-library-sort-focus-close-sidebar-mock-sam-2026-12-15):
//   "1. default sort order should be descending by last updated (most recent)
//    2. ensure that the selected (clicked on) row maintains focus and the sidebar opens and matches it when clicked and
//       that the sidebar does not open for a particular row when the page is first loaded.
//    3. The page needs a Close button"
//
// Guards:
//   A. a fresh list orders its rows by Last edited, newest first, a piece with no date last; a press on Status re-sorts;
//   B. a plain arrival (#library) opens no sidebar, no draft and no full page, and marks no row; a piece's address
//      still opens that piece;
//   C. click row A, then row B: the sidebar's title, the one marked row and aria-current all name B, and the focus
//      sits inside row B, on the control pressed;
//   D. the draft under the list and the full page each hold exactly one Close <button>, in a top row that stays in
//      sight (sticky); pressing it closes that surface and puts the focus on the piece's title in the list.
//
// Run: node tests/library_sort_focus_close.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("library.js", "utf8");
const LIST = fs.readFileSync("commons_list.js", "utf8");

const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222";
const C = "33333333-3333-3333-3333-333333333333", D = "44444444-4444-4444-4444-444444444444";
const DRAFT = "66666666-6666-6666-6666-666666666666";
function rows() {
  return [
    // Undated: sorts last.
    { id: C, slug: "undated", title: "Undated notes", kind: "document", status: "draft", url: null, home: "not_filed", public_listed: false,
      seen_by: "team", sources: [], versions: [] },
    // Oldest dated, with a page: its title opens its full page.
    { id: A, slug: "fact-sheet", title: "CPL Fact Sheet", kind: "document", status: "approved",
      url: "https://cpl-initiative.github.io/cpl-project-tracker/library/fact-sheet/", home: "web", public_listed: true, version: 1,
      seen_by: "public", sources: [], versions: [], created_at: "2026-11-01T16:00:00Z", updated_at: "2026-11-01T16:00:00Z", made_on: "2026-11-01" },
    // Newest: a requested piece with a draft ready, so its title opens the draft under the list.
    { id: B, slug: "module-4-1", title: "Module 4.1 Veterans", kind: "visual", status: "requested", url: null, home: "not_filed",
      public_listed: false, seen_by: "team", brief: { say: "A module." }, sources: [], versions: [],
      created_at: "2026-12-14T16:00:00Z", updated_at: "2026-12-14T16:00:00Z",
      regen: { requested_at: "2026-12-14T15:00:00Z", requested_by: "Sam", draft_id: DRAFT, ready_at: "2026-12-14T16:00:00Z" } },
    // Middle.
    { id: D, slug: "adult-ed", title: "Adult Education Starting Points", kind: "visual", status: "approved",
      url: "https://cpl-initiative.github.io/cpl-project-tracker/library/adult-ed/", home: "web", public_listed: false, version: 1,
      seen_by: "team", sources: [], versions: [], created_at: "2026-12-05T16:00:00Z", updated_at: "2026-12-05T16:00:00Z", made_on: "2026-12-05" }
  ];
}
function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); }, text: function () { return Promise.resolve(JSON.stringify(body)); } });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true })); }

function load(hash) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root"></div></body></html>',
    { url: "https://example.org/cpl-project-tracker/" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, opened = [];
  w.localStorage.setItem("cpl_team_pass", "p");
  w.localStorage.setItem("cpl_library_author", "Sam");
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.open = function (u) { opened.push(u); return null; };
  w.CPL_SESSION = { viewAddress: function () {} };
  w.CPL_TABS = { current: function () { return "library"; } };
  const data = rows();
  w.fetch = function (url, init) {
    url = String(url);
    if (init && init.method && init.method !== "GET") return response(200, [{}]);
    if (/cpl_library_drafts/.test(url)) return response(200, [{ html: "<!doctype html><html><body><main><h1>Module</h1></main></body></html>", slug: "module-4-1", library_id: B }]);
    if (/library_replace_config\.json/.test(url)) return response(200, {});
    if (/cpl_library_checks|cpl_library_division_settings|cpl_library_pictures|map_colleges|\/rpc\//.test(url)) return response(200, []);
    return response(200, data);
  };
  const l = w.document.createElement("script"); l.textContent = LIST; w.document.body.appendChild(l);
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, doc: w.document, opened, M: w.CPL_LIBRARY };
}
const bodyRows = (m) => Array.prototype.slice.call(m.doc.querySelectorAll("#lib-list tbody tr")).filter((tr) => !!tr.querySelector("[data-titleopen]"));
const titles = (m) => bodyRows(m).map((tr) => tr.querySelector("[data-titleopen]").getAttribute("data-titleopen"));
const marked = (m) => Array.prototype.slice.call(m.doc.querySelectorAll("#lib-list tr.lib-rowcur"));
const current = (m) => Array.prototype.slice.call(m.doc.querySelectorAll('#lib-list tr[aria-current="true"]'));
const rowOf = (m, id) => bodyRows(m).filter((tr) => tr.querySelector('[data-titleopen="' + id + '"]'))[0];
const titleCtl = (m, id) => m.doc.querySelector('#lib-list [data-titleopen="' + id + '"]');
const barTitle = (m) => { const t = m.doc.getElementById("lib-bar-t"); return t ? t.textContent : ""; };

(async function () {
  // ── A. the opening order ──
  {
    const m = load("#library");
    await m.M.activate(); await settle();
    check("A: ⭐ a fresh list orders its rows by Last edited, newest first, the undated piece last", titles(m).join() === [B, D, A, C].join(), titles(m).join());
    const ths = m.doc.querySelectorAll("#lib-list thead th");
    check("A: aria-sort says descending on Last edited", ths[3] && ths[3].getAttribute("aria-sort") === "descending");
    click(m.w, ths[1].querySelector("button")); await settle();
    check("A: ⭐ a press on Status still re-sorts (workflow order, Requested first)", titles(m)[0] === B && titles(m).join() !== [B, D, A, C].join() &&
      m.doc.querySelectorAll("#lib-list thead th")[1].getAttribute("aria-sort") === "ascending", titles(m).join());
  }

  // ── B. a plain arrival opens nothing; a piece address opens its piece ──
  {
    const m = load("#library");
    // A piece left open in memory from an earlier render must not carry into a plain arrival.
    m.M._state.bar = { id: A, mode: "view" }; m.M._state.full = true;
    await m.M.activate(); await settle();
    check("B: ⭐ a plain arrival opens no sidebar", !m.doc.getElementById("lib-bar"));
    check("B: ⭐ and no draft section and no full page", !m.doc.getElementById("lib-draftsec") && !m.doc.getElementById("lib-full"));
    check("B: ⭐ and marks no row", marked(m).length === 0 && current(m).length === 0 && !m.doc.querySelector("#lib-list .lib-seltag"));
  }
  {
    const m = load("#library/piece/" + D);
    await m.M.activate(); await settle();
    check("B: a piece's address still opens that piece", /Adult Education/.test(barTitle(m)), barTitle(m));
    check("B: and its row is the one marked", marked(m).length === 1 && marked(m)[0] === rowOf(m, D) && current(m).length === 1);
  }
  {
    // A later visit through the tab's activation event reads the address too.
    const m = load("#library");
    await m.M.activate(); await settle();
    m.w.history.replaceState(null, "", "#library/piece/" + D);
    m.w.dispatchEvent(new m.w.CustomEvent("cpl-tab-activated", { detail: { tab: "library" } })); await settle(); await settle();
    check("B: a return visit to a piece's address opens it", /Adult Education/.test(barTitle(m)), barTitle(m));
    m.w.history.replaceState(null, "", "#library");
    m.w.dispatchEvent(new m.w.CustomEvent("cpl-tab-activated", { detail: { tab: "library" } })); await settle(); await settle();
    check("B: a return visit to #library opens none", !m.doc.getElementById("lib-bar") && marked(m).length === 0);
  }

  // ── C. row A, then row B ──
  {
    const m = load("#library");
    await m.M.activate(); await settle();
    click(m.w, rowOf(m, D).querySelector('[data-baropen="' + D + '"]')); await settle();
    check("C: Open on row A opens A in the sidebar", /Adult Education/.test(barTitle(m)), barTitle(m));
    check("C: ⭐ the focus stays on the Open pressed in row A", m.doc.activeElement && m.doc.activeElement.getAttribute("data-baropen") === D &&
      rowOf(m, D).contains(m.doc.activeElement), m.doc.activeElement && m.doc.activeElement.outerHTML.slice(0, 80));
    click(m.w, titleCtl(m, A)); await settle(); await settle();
    check("C: ⭐ the title of row B opens B in the sidebar", /CPL Fact Sheet/.test(barTitle(m)), barTitle(m));
    check("C: ⭐ exactly one row is marked, and it is B, with aria-current", marked(m).length === 1 && marked(m)[0] === rowOf(m, A) &&
      current(m).length === 1 && current(m)[0] === rowOf(m, A));
    check("C: ⭐ the focus sits inside row B, on its title", rowOf(m, A).contains(m.doc.activeElement) && m.doc.activeElement === titleCtl(m, A),
      m.doc.activeElement && m.doc.activeElement.outerHTML.slice(0, 80));
    check("C: B's full page is the one open", /CPL Fact Sheet/.test((m.doc.getElementById("lib-full-t") || {}).textContent || ""));
    // Then a row whose title opens a draft: the draft, the sidebar and the mark all move to it, the full page closes.
    click(m.w, titleCtl(m, B)); await settle(); await settle(); await settle();
    check("C: ⭐ a third row's title moves the sidebar, the draft and the mark to it", /Module 4\.1/.test(barTitle(m)) &&
      /Module 4\.1/.test((m.doc.getElementById("lib-draftsec-t") || {}).textContent || "") && !m.doc.getElementById("lib-full") &&
      marked(m).length === 1 && marked(m)[0] === rowOf(m, B), barTitle(m));
    check("C: ⭐ the focus stays on that title once the draft has loaded", m.doc.activeElement === titleCtl(m, B),
      m.doc.activeElement && m.doc.activeElement.outerHTML.slice(0, 80));
    const css = (m.doc.getElementById("lib-css") || {}).textContent || "";
    check("C: the marked row is styled with tokens", /tr\.lib-rowcur td\{background:var\(--lib-sel-bg\);\}/.test(css));
  }

  // ── D. the page's Close ──
  {
    const m = load("#library");
    await m.M.activate(); await settle();
    click(m.w, titleCtl(m, B)); await settle(); await settle(); await settle();
    const sec = m.doc.getElementById("lib-draftsec");
    const closes = sec ? Array.prototype.slice.call(sec.querySelectorAll("button")).filter((b) => /^Close\b/.test(b.textContent.trim())) : [];
    check("D: ⭐ the draft holds exactly one Close, a button", closes.length === 1 && closes[0].tagName === "BUTTON" && closes[0].textContent.trim() === "Close",
      closes.map((b) => b.outerHTML.slice(0, 120)).join(" | "));
    const top = closes[0] && closes[0].closest(".lib-stickytop");
    check("D: ⭐ in the draft's top row, which stays in sight", !!top && top.parentNode === sec && !!top.querySelector("#lib-draftsec-t"));
    check("D: its accessible name names the draft", closes[0] && closes[0].getAttribute("aria-label") === "Close the draft of Module 4.1 Veterans");
    click(m.w, closes[0]); await settle();
    check("D: ⭐ pressing it closes the draft", !m.doc.getElementById("lib-draftsec"));
    check("D: ⭐ and puts the focus on the piece's title in the list", m.doc.activeElement === titleCtl(m, B),
      m.doc.activeElement && m.doc.activeElement.outerHTML.slice(0, 80));

    click(m.w, titleCtl(m, A)); await settle(); await settle();
    const full = m.doc.getElementById("lib-full");
    const fcl = full ? Array.prototype.slice.call(full.querySelectorAll("button")).filter((b) => /^Close\b/.test(b.textContent.trim())) : [];
    check("D: ⭐ the full page holds exactly one Close, a button", fcl.length === 1 && fcl[0].textContent.trim() === "Close", fcl.length);
    const ftop = fcl[0] && fcl[0].closest(".lib-stickytop");
    check("D: ⭐ in the full page's top row, which stays in sight", !!ftop && ftop.parentNode === full && !!ftop.querySelector("#lib-full-t"));
    check("D: its accessible name names the full page", fcl[0] && fcl[0].getAttribute("aria-label") === "Close the full page of CPL Fact Sheet");
    click(m.w, fcl[0]); await settle();
    check("D: ⭐ pressing it closes the full page", !m.doc.getElementById("lib-full"));
    check("D: ⭐ and puts the focus on the piece's title in the list", m.doc.activeElement === titleCtl(m, A),
      m.doc.activeElement && m.doc.activeElement.outerHTML.slice(0, 80));

    const css = (m.doc.getElementById("lib-css") || {}).textContent || "";
    const rule = (/\.lib-closebtn\{[^}]*\}/.exec(css) || [""])[0];
    check("D: the top row is sticky", /\.lib-stickytop\{position:sticky;top:0;/.test(css));
    check("D: Close is a bordered button at least 24px tall, in tokens only", /min-height:(2[4-9]|[3-9]\d)px/.test(rule) && /border:1px solid var\(--/.test(rule) &&
      /background:var\(--/.test(rule) && /color:var\(--text-strong\)/.test(rule) && !/#[0-9a-fA-F]{3,6}\b/.test(rule), rule);
    check("D: Close shows its focus", /\.lib-closebtn:focus-visible\{outline:2px solid var\(--focus-ring\)/.test(css));
  }

  let fail = 0;
  for (const [name, ok, why] of results) { console.log((ok ? "PASS " : "FAIL ") + name + (ok || why === undefined ? "" : "  -- " + why)); if (!ok) fail++; }
  console.log("library_sort_focus_close.test.js: " + (results.length - fail) + "/" + results.length + " checks passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
