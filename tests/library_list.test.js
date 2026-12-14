// The Library's List view (Sam, 2026-11-05): "Add a list view option to the Library just like our CPL Commons list
// views and the current cards you have can be the sidebar details like in the Commons. Also use the new commons format."
// Rebuilt to Sam's approved mock of 2026-12-02 (docs/reference/library_mock/library-mock-spec.md): the finder, one
// filter and a count over the table; three columns since the list and top of 2026-12-13 (Piece, Status, Next step; Last edited joined 2026-12-14;
// tests/library_list_and_top.test.js); the title bold and no control; Open, Publish and Replace with a new
// version on each row; no bands (a piece in no group reads None); a piece opens in the bottom bar.
//
// Guards what the List must not get wrong:
//   - a bare #library opens the List (as every Commons List opens first); #library/cards the Cards; both report it;
//   - every piece is a row, Status in workflow order, with where it stands in words;
//   - the filter keeps the drafts to review and the changes asked;
//   - Open puts the piece in the bottom bar: the state line, its next step, What changed, Details with Edit details;
//   - Ask a session to redraft in the bar opens the card's box there, and a piece found in the top box opens the bar;
//   - the Library takes the Commons look (commons_look.js names #tab-library).
//
// Run from repo root: `npm test` (or `node tests/library_list.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("library.js", "utf8");
const LIST = fs.readFileSync("commons_list.js", "utf8");
const LOOK = fs.readFileSync("commons_look.js", "utf8");
const P = "https://cpl-initiative.github.io/cpl-project-tracker/library/";

const ROWS = [
  { id: "l1", slug: "ell-iet-cpl-starting-points", title: "ELL IET CPL Starting Points", kind: "visual", project: "ELL IET CPL", occasion: "Grant call",
    made_on: "2026-10-23", version: "2", status: "draft", seen_by: "public", home: "web", url: P + "ell-iet-cpl-starting-points/", public_listed: true,
    extent: "One page", file_type: "html", for_kind: "agency", for_name: "EDD ELL IET Fund grantees", refresh_note: "Add Request Adopt links.",
    sources: [], versions: [], updated_at: "2026-11-05T10:00:00Z",
    regen: { requested_at: "2026-11-02T21:20:29Z", requested_by: "Sam", publish: "show", ready_at: "2026-11-03T06:21:50Z", draft_id: "d3" } },
  { id: "l2", slug: "ell-iet-ideas", title: "ELL IET CPL Ideas", kind: "document", project: "ELL IET CPL", occasion: "Grant call", made_on: "2026-10-22",
    status: "draft", seen_by: "public", home: "web", url: "https://claude.ai/artifact/ideas", sources: [], versions: [], updated_at: "2026-11-04T10:00:00Z" },
  { id: "l3", slug: "summit-deck", title: "Summit deck", kind: "deck", occasion: "Summit", made_on: "2026-10-20", version: "1", status: "approved",
    seen_by: "colleges", home: "drive", url: "https://studentrcc.sharepoint.com/sites/x/deck.pptx", refresh_note: "Update the counts.", sources: [], versions: [],
    updated_at: "2026-11-03T10:00:00Z", regen: { requested_at: "2026-11-05T08:00:00Z", requested_by: "Ashley", publish: "show" } },
  { id: "l4", slug: "memo", title: "A memo", kind: "document", occasion: "Summit", made_on: "2026-10-19", status: "presented", seen_by: "team",
    home: "web", url: "https://claude.ai/artifact/memo", sources: [], versions: [], updated_at: "2026-11-01T10:00:00Z" },
  // A project whose name sorts first and whose pieces are older: Sam's report of 2026-11-05 ("ELL is not at the top of
  // the list but was last modified") came from bands ordered by name.
  { id: "l5", slug: "adopt-guide", title: "Adopt guide", kind: "document", project: "Adopt kit", occasion: "Summit", made_on: "2026-10-18",
    status: "approved", seen_by: "team", home: "web", url: "https://claude.ai/artifact/adopt", sources: [], versions: [], updated_at: "2026-10-30T10:00:00Z" }
];

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); }, text: function () { return Promise.resolve(JSON.stringify(body)); } });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); }

function load(hash, withList) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="library-root"></div></body></html>',
    { url: "https://example.org/" + hash, runScripts: "dangerously" });
  const w = dom.window, writes = [];
  w.localStorage.setItem("cpl_team_pass", "p");
  w.localStorage.setItem("cpl_library_author", "Sam");
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.fetch = function (url, init) {
    url = String(url);
    if (init && init.method && init.method !== "GET") { writes.push({ url: url, body: JSON.parse(init.body || "{}") }); return response(200, [{}]); }
    if (/cpl_library_drafts/.test(url)) return response(200, [{ id: "d3", summary: "Removed one grantee.", request: {}, html: "<!doctype html><html lang=\"en\"><head><title>T</title></head><body><h1>T</h1></body></html>" }]);
    return response(200, ROWS);
  };
  if (withList) { const l = w.document.createElement("script"); l.textContent = LIST; w.document.body.appendChild(l); }
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w: w, doc: w.document, writes: writes, M: w.CPL_LIBRARY, root: w.document.getElementById("library-root") };
}

(async function () {
  {
    const m = load("#library", false);
    check("a bare #library opens the List", m.M._viewFromHash() === "list");
    const c = load("#library/cards", false);
    check("#library/cards opens the Cards", c.M._viewFromHash() === "cards");
  }

  const m = load("#library", true);
  await m.M.activate(); await settle();
  const doc = m.doc;
  const rowsText = function () { return Array.prototype.map.call(doc.querySelectorAll("#lib-list tbody tr"), function (tr) { return tr.textContent; }); };
  const titles = rowsText().join(" | ");
  check("⭐ every piece is a row of the List", ROWS.every(function (r) { return titles.indexOf(r.title) >= 0; }), titles.slice(0, 400));
  const heads = Array.prototype.map.call(doc.querySelectorAll("#lib-list thead th"), function (th) { const b = th.querySelector(".libl-sort"); return (b && b.firstChild ? b.firstChild.nodeValue : th.textContent).trim(); });
  // Three columns (the Team Library mock, Sam, 2026-12-13), replacing the six of 2026-12-02 (Title, Group, Kind, Made
  // for, Status, Updated); Kind and Group read on the piece's line under its title.
  check("⭐ four columns: Piece, Status, Next step, Last edited (2026-12-14)",
    heads.join("|") === "Piece|Status|Next step|Last edited", JSON.stringify(heads));
  check("every header is a th with scope col", Array.prototype.every.call(doc.querySelectorAll("#lib-list thead th"), function (th) { return th.getAttribute("scope") === "col"; }));
  check("no select column and no filter row in the quiet List", !doc.querySelector("#lib-list thead tr + tr") && !doc.querySelector('#lib-list input[type="checkbox"]'));
  const rowOf = function (title) { return Array.prototype.filter.call(doc.querySelectorAll("#lib-list tbody tr"), function (tr) { return tr.textContent.indexOf(title) >= 0; })[0]; };
  const cell = function (title, i) { const tr = rowOf(title); return tr ? tr.querySelectorAll("td")[i].textContent.trim() : ""; };
  const meta = function (title) { const n = rowOf(title) && rowOf(title).querySelector("td .lib-pmeta"); return n ? n.textContent : ""; };
  check("⭐ a piece's group reads on its line under the title, and no band is drawn", /ELL IET CPL/.test(meta("ELL IET CPL Ideas")) && !/ELL IET CPL/.test(meta("Summit deck")) &&
    !/Not in a project/.test(doc.getElementById("lib-list").textContent), meta("Summit deck"));
  // The title opens the newest draft (Sam, 2026-12-12, S801 item 2), replacing the mock's title that was not a control.
  check("the title is bold, a button that opens the piece's newest draft, never a link out",
    !!rowOf("Summit deck").querySelector("td b.libl-tplain button[data-titleopen]") && !rowOf("Summit deck").querySelector("td:first-child a"));
  check("⭐ a listed piece carries In the Public Library after its title, a team piece Team only, never in Status",
    /In the Public Library/.test(rowOf("ELL IET CPL Starting Points").querySelector("td .lib-pubtag.on").textContent) && !/In the Public Library/.test(cell("ELL IET CPL Starting Points", 1)) &&
    rowOf("A memo").querySelector("td .lib-pubtag").textContent === "Team only");
  check("each row offers Open; a listed one Take off the Public Library", /^Open/.test(rowOf("A memo").querySelector('[data-baropen="l4"]').textContent) &&
    !!rowOf("ELL IET CPL Starting Points").querySelector('[data-bartakeoff="l1"]'));
  check("three views: List pressed, Cards and Knowledge Base beside it",
    m.root.querySelector('[data-view="list"]').getAttribute("aria-pressed") === "true" && !!m.root.querySelector('[data-view="cards"]') && !!m.root.querySelector('[data-view="kb"]'));
  check("the box to create or remediate stays above the List", /Create or remediate a document/i.test(m.root.textContent));
  check("and folds shut until opened, so the List leads", !!doc.getElementById("lib-boxfold") && !doc.getElementById("lib-boxfold").open);
  const STEPS = ["Requested", "Drafting", "Review", "Public"];
  const at = Array.prototype.map.call(doc.querySelectorAll("#lib-list tbody tr"), function (tr) { return STEPS.indexOf(tr.querySelectorAll("td")[1].textContent.trim()); });
  check("⭐ Status in workflow order, across every piece (2026-12-13)", at.every(function (x, i) { return x >= 0 && (!i || x >= at[i - 1]); }), JSON.stringify(at));
  const cards = load("#library/cards", false);
  await cards.M.activate(); await settle();
  const ctitles = Array.prototype.map.call(cards.doc.querySelectorAll("#lib-register .lib-title"), function (h) { return h.textContent; });
  check("⭐ the Cards hold one card per piece, so their count is the List's", ctitles.length === doc.querySelectorAll("#lib-list tbody tr").length, JSON.stringify(ctitles));
  check("the sort reads Status, Requested first", m.M._state.ls.sort[0].col === 1 && m.M._state.ls.sort[0].dir === 1 && !/>Seen by</.test(doc.querySelector("#lib-list thead").innerHTML));

  const st = m.M._state;
  st.ls.f = "ready"; m.M.render();
  const kept = rowsText().join(" | ");
  check("the Draft to review filter keeps only the piece with a draft ready", /ELL IET CPL Starting Points/.test(kept) && !/Summit deck/.test(kept) && !/A memo/.test(kept), kept);
  st.ls.f = "asked"; m.M.render();
  const asked = rowsText().join(" | ");
  check("the Changes asked filter keeps the waiting request", /Summit deck/.test(asked) && !/A memo/.test(asked), asked);
  st.ls.f = "public"; m.M.render();
  const pub = rowsText().join(" | ");
  check("the In the Public Library filter keeps the listed piece", /Starting Points/.test(pub) && !/Summit deck/.test(pub), pub);
  st.ls.f = ""; m.M.render();
  check("the filter is one select with its label", !!doc.querySelector('label[for="libl-fsel"]') && !!doc.getElementById("libl-fsel"));

  // Open puts the piece in the bottom bar.
  click(m.w, rowOf("ELL IET CPL Starting Points").querySelector('[data-baropen="l1"]'));
  await settle(); await settle();
  const bar = doc.getElementById("lib-bar");
  check("⭐ Open puts the piece in the bottom bar", !!bar && /ELL IET CPL Starting Points/.test(bar.querySelector("#lib-bar-t").textContent), bar ? "" : m.root.textContent.slice(0, 300));
  check("the bar carries Close, Open full page and Copy link", !!bar && !!bar.querySelector('[data-barclose="l1"]') && !!bar.querySelector('[data-barfull="l1"]') && !!bar.querySelector("[data-barcopy]"));
  check("the bar carries the state line and the next step",
    !!bar && /Version 3 is ready to review/.test(bar.textContent) && !!bar.querySelector('[data-regenokform="l1"]') && !!bar.querySelector('[data-revise="l1"]'));
  check("the bar carries What changed, read from the draft", !!bar && /What changed in Version 3/.test(bar.textContent) && /Removed one grantee/.test(bar.textContent));
  check("and the record's one Details section, its fields edited in place", !!bar && !!bar.querySelector('form.lib-detform[data-editform="l1"]') && !/Edit details/.test(bar.textContent) && /Where it lives/.test(bar.textContent));
  click(m.w, bar.querySelector('[data-revise="l1"]'));
  await settle();
  const b2 = doc.getElementById("lib-bar");
  check("⭐ Ask for more changes opens the card's box inside the bar",
    !!b2 && !!b2.querySelector('form[data-cboxform="l1"]') && /More changes to Version 3/.test(b2.textContent) && doc.activeElement === doc.getElementById("cb-instr-l1"));
  click(m.w, b2.querySelector('[data-cboxcancel="l1"]'));
  await settle();
  check("Details keeps its form in the section after the box closes", !!doc.querySelector('#lib-bar form[data-editform="l1"]'));
  m.M._state.edit = null;
  click(m.w, doc.getElementById("lib-bar").querySelector('[data-barclose="l1"]'));
  check("Close takes the section away", !doc.getElementById("lib-bar"));

  // A piece found in the top box opens the bar and its box.
  const inp = doc.getElementById("lc-piece");
  inp.value = "A memo (Document)";
  inp.dispatchEvent(new m.w.Event("input", { bubbles: true }));
  await settle();
  const b3 = doc.getElementById("lib-bar");
  check("a piece found in the top box opens the bar and its redraft box", !!b3 && /A memo/.test(b3.textContent) && !!b3.querySelector('form[data-cboxform="l4"]'),
    b3 ? b3.textContent.slice(0, 200) : "no bar");

  check("⭐ the Library takes the Commons look", /"#tab-library"/.test(LOOK));
  check("the List is commons_list.js, loaded on first use", /loadScript\("commons_list\.js", "CPL_COMMONS_LIST"/.test(SRC) && /CPL_COMMONS_LIST\.create\(listSpec\(\)\)/.test(SRC));
  check("its view reports its address for a sign-in link", /viewAddress\("library"/.test(SRC));

  // The List's type and height (Sam, 2026-11-25) hold without the side panel: the bar took its place (Sam's mock,
  // 2026-12-02). jsdom has no layout, so these pin the rules.
  const css = Array.prototype.map.call(doc.querySelectorAll("style"), function (s) { return s.textContent; }).join("\n");
  check("⭐ the List's rows take the one text size", /#library-root \.libl-table\{font-size:var\(--lib-row-font\);line-height:var\(--lib-row-lh\);\}/.test(css) &&
    /--lib-fs:14px;--lib-row-font:14px/.test(css));  // 14px since the list and top (Sam, 2026-12-13)
  check("the header strip is the pale cobalt token on the List", /#library-root \.libl-table thead th\{[^}]*background:var\(--lib-head-bg\)/.test(css));
  check("the List grows with its rows above the section, with no inner scroll", /#library-root \.libl-wrap,#library-root \.libl-split > \.libl-wrap\{max-height:none!important;height:auto!important;\}/.test(css));

  let pass = 0;
  results.forEach(([n, ok, why]) => { if (ok) pass += 1; console.log((ok ? "ok   " : "FAIL ") + n + (ok || !why ? "" : "  — " + why)); });
  console.log("\nlibrary_list.test.js: " + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
