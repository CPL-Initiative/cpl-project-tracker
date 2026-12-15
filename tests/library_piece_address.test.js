// A Library piece has an address of its own, #library/piece/<id> (Sam, 2026-12-10: "i published the new exhibit guide
// view to the private library but don't see how to share a link with the team. here's the url: about:blank ... it's
// not so clear how to view it until you click into it.").
//
// Copy link used to copy the tab's address (#library), which names no piece, and opening a team-only piece shows it in
// a blank window. Now the address names the piece and opens it in the bar; Copy link copies that address for every
// piece, public or team only; and the bar says Copy link is the way to share.
//
// Guards:
//   A. ⭐ #library/piece/<id> opens the List with that piece in the bar; the record's slug opens it too;
//   B. ⭐ Copy link on a team-only piece copies #library/piece/<id>; a public piece's Copy link copies its address too;
//   C. the bar says Copy link gives the team a link, on a team-only piece;
//   D. a missing or retired id falls back to the List with a plain message, and no bar;
//   E. signed out, the address waits: the list is closed, then sign-in reads it and opens the piece; the tab reports
//      the piece address for the sign-in link (CPL_SESSION.viewAddress);
//   F. nothing stores the piece: no browser storage write names it, and a later visit to #library opens no bar.
//
// Run: node tests/library_piece_address.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("library.js", "utf8");
const LIST = fs.readFileSync("commons_list.js", "utf8");
const ID = "77777777-7777-7777-7777-777777777777", PUB = "88888888-8888-8888-8888-888888888888";
const ROWS = [
  { id: ID, slug: "new-exhibit-module-training-guide", title: "The New Exhibit Module Training Guide", kind: "visual", status: "approved",
    url: "https://cpl-initiative.github.io/cpl-project-tracker/library/new-exhibit-module-training-guide/", home: "web", public_listed: false,
    version: 1, seen_by: "team", sources: [], versions: [], updated_at: "2026-12-10T16:00:00Z", made_on: "2026-12-10" },
  { id: PUB, slug: "cpl-fact-sheet", title: "CPL Fact Sheet", kind: "document", status: "approved",
    url: "https://cpl-initiative.github.io/cpl-project-tracker/library/cpl-fact-sheet/", home: "web", public_listed: true,
    version: 2, seen_by: "public", sources: [], versions: [], updated_at: "2026-12-01T16:00:00Z", made_on: "2026-12-01" }
];

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); }, text: function () { return Promise.resolve(JSON.stringify(body)); } });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); }

function load(hash, opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root"></div></body></html>',
    { url: "https://example.org/cpl-project-tracker/" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, copied = [], stored = [], reporters = {};
  if (!opts.signedOut) w.localStorage.setItem("cpl_team_pass", "p");
  w.localStorage.setItem("cpl_library_author", "Sam");
  const setItem = w.Storage.prototype.setItem;
  w.Storage.prototype.setItem = function (k, v) { stored.push(k + "=" + v); return setItem.call(this, k, v); };
  w.HTMLElement.prototype.scrollIntoView = function () {};
  Object.defineProperty(w.navigator, "clipboard", { configurable: true, value: { writeText: function (t) { copied.push(t); return Promise.resolve(); } } });
  w.CPL_SESSION = { viewAddress: function (tab, fn) { reporters[tab] = fn; } };
  w.CPL_TABS = { current: function () { return "library"; } };
  w.fetch = function (url, init) {
    url = String(url);
    if (init && init.method && init.method !== "GET") return response(200, [{}]);
    if (/library_replace_config\.json/.test(url)) return response(200, {});
    if (/cpl_library_checks|cpl_library_drafts|cpl_library_division_settings|\/rpc\//.test(url)) return response(200, []);
    return response(200, ROWS);
  };
  const l = w.document.createElement("script"); l.textContent = LIST; w.document.body.appendChild(l);
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w, doc: w.document, copied, stored, reporters, M: w.CPL_LIBRARY };
}
const barTitle = (m) => { const t = m.doc.getElementById("lib-bar-t"); return t ? t.textContent : ""; };

(async function () {
  // ── A. the address opens the piece ────────────────────────────────────────
  {
    const m = load("#library/piece/" + ID);
    await m.M.activate(); await settle();
    check("A: ⭐ #library/piece/<id> opens that piece in the bar", /The New Exhibit Module Training Guide/.test(barTitle(m)), barTitle(m));
    check("A: the List sits behind it", m.M._state.view === "list");
    check("A: the address is read once, then cleared", m.M._state.arrivePiece === null);
    check("E: ⭐ the tab reports the piece address while the piece is open", !!m.reporters.library && m.reporters.library() === "library/piece/" + ID,
      m.reporters.library && m.reporters.library());

    // ── B, C. Copy link and the bar's words ───────────────────────────────
    const bar = m.doc.getElementById("lib-bar");
    // Sam, 2026-12-15: the sidebar's opening note is gone; Copy link stays in its head.
    check("C: ⭐ the bar offers Copy link in its head, with no opening note", !!bar && !!bar.querySelector(".lib-bhead [data-barcopy]") && !/Team only until published/.test(bar.textContent));
    click(m.w, bar.querySelector("[data-barcopy]")); await settle();
    check("B: ⭐ Copy link on a team-only piece copies #library/piece/<id>",
      m.copied[0] === "https://example.org/cpl-project-tracker/#library/piece/" + ID, JSON.stringify(m.copied));
    click(m.w, bar.querySelector("[data-barclose]")); await settle();
    check("E: with the bar closed, the tab reports the view again", m.reporters.library() === "library");
  }
  {
    const m = load("#library/piece/cpl-fact-sheet");
    await m.M.activate(); await settle();
    check("A: the record's slug opens the piece too", /CPL Fact Sheet/.test(barTitle(m)), barTitle(m));
    const bar = m.doc.getElementById("lib-bar");
    check("C: a public piece carries no team note", !!bar && !/Team only until published/.test(bar.textContent));
    click(m.w, bar.querySelector("[data-barcopy]")); await settle();
    check("B: a public piece's Copy link copies its piece address as well",
      m.copied[0] === "https://example.org/cpl-project-tracker/#library/piece/" + PUB, JSON.stringify(m.copied));
  }
  // ── D. a missing or retired id ────────────────────────────────────────────
  {
    const m = load("#library/piece/99999999-9999-9999-9999-999999999999");
    await m.M.activate(); await settle();
    check("D: ⭐ a missing id opens no bar", !m.doc.getElementById("lib-bar"));
    const msg = Array.prototype.map.call(m.doc.querySelectorAll(".lib-msg"), (p) => p.textContent).join(" | ");
    check("D: ⭐ and says so in plain words above the List", /not in the Library now; it may have been retired/.test(msg), msg);
    check("D: the List still shows", m.M._state.view === "list" && Array.isArray(m.M._state.rows) && m.M._state.rows.length === 2);
  }
  // ── E. signed out, then sign-in ───────────────────────────────────────────
  {
    const m = load("#library/piece/" + ID, { signedOut: true });
    await m.M.activate(); await settle();
    check("E: signed out, no piece opens", !m.doc.getElementById("lib-bar"));
    check("E: the address waits for sign-in", m.M._state.arrivePiece === ID);
    m.w.localStorage.setItem("cpl_team_pass", "p");
    m.w.dispatchEvent(new m.w.Event("cpl-session-changed")); await settle(); await settle();
    check("E: ⭐ sign-in reads the list and opens the piece", /The New Exhibit Module Training Guide/.test(barTitle(m)), barTitle(m));
  }
  // ── F. nothing stored ─────────────────────────────────────────────────────
  {
    const m = load("#library/piece/" + ID);
    await m.M.activate(); await settle();
    check("F: ⭐ no browser storage write names the piece", m.stored.every((x) => x.indexOf(ID) < 0), JSON.stringify(m.stored));
    const m2 = load("#library");
    await m2.M.activate(); await settle();
    check("F: a later visit to #library opens no bar", !m2.doc.getElementById("lib-bar"));
  }

  let fail = 0;
  for (const [name, ok, why] of results) { console.log((ok ? "PASS " : "FAIL ") + name + (ok || why === undefined ? "" : "  -- " + why)); if (!ok) fail++; }
  console.log("library_piece_address.test.js: " + (results.length - fail) + "/" + results.length + " checks passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
