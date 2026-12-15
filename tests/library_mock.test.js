// The Library rebuilt to Sam's approved mock of 2 December 2026 (docs/reference/library_mock/library-mock-spec.md).
//
// Guards what the rebuild must not get wrong:
//   - the view tabs carry the gold look and aria-pressed, and Memory is a link to #memory, never a second tab;
//   - one 14px size everywhere but the title (14px since the list and top, 2026-12-13), and the pale cobalt header strip
//     on both tables;
//   - Find a document: its label, its placeholder, Browse to attach inside it, and Drop to add a document;
//   - the List's three columns since 2026-12-13 (Piece, Status, Next step; tests/library_list_and_top.test.js), the group
//     and kind under the title, the Public tag on the title (never in Status), Video for film;
//   - the Cards count the List's rows: every piece draws a card;
//   - Open puts a piece in the bottom bar; Copy link copies the piece's own address (#library/piece/<id>) and says
//     "Link copied to clipboard" for about two seconds; the team note shows until the piece is published;
//   - the Publish step's safety box in its exact words; Replace with a new version opens its panel for the piece clicked
//     (S782: the real step, with Now and New side by side) and writes nothing until it is sent (tests/library_replace.test.js
//     covers the step itself);
//   - First Light leaves #library uncovered; the Knowledge Base wording names no "own sign-in"; nothing uploads to Storage;
//   - the Ask Sierra chip keeps its seal-blue pill.
//
// Run from repo root: `npm test` (or `node tests/library_mock.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("library.js", "utf8");
const LIST = fs.readFileSync("commons_list.js", "utf8");
const FL = fs.readFileSync("first_light.js", "utf8");
const INDEX = fs.readFileSync("index.html", "utf8");
const DASH = fs.readFileSync("CPL_Dashboard.html", "utf8");
const REPLACE_CFG = JSON.parse(fs.readFileSync("kb/reference/library_replace_config.json", "utf8"));

const P = "https://cpl-initiative.github.io/cpl-project-tracker/library/";
const BASE = { occasion: "Summit", made_on: "2026-10-19", seen_by: "team", sources: [], versions: [], template: false, division: "cobi", publish_target: null };
const ROWS = [
  Object.assign({}, BASE, { id: "k1", slug: "starting-points", title: "Starting Points", kind: "visual", project: "ELL IET CPL", status: "approved",
    home: "web", url: P + "starting-points/", public_listed: true, seen_by: "public", for_kind: "agency", for_name: "EDD grantees",
    summary: "A card per project.", updated_at: "2026-11-05T10:00:00Z" }),
  Object.assign({}, BASE, { id: "k2", slug: "summit-film", title: "Summit film", kind: "film", status: "approved", home: "web",
    url: P + "summit-film/film.mp4", summary: "The summit, in motion.", updated_at: "2026-11-04T10:00:00Z" }),
  Object.assign({}, BASE, { id: "k3", slug: "a-memo", title: "A memo", kind: "document", project: "ELL IET CPL", status: "draft", home: "drive",
    url: "https://studentrcc.sharepoint.com/sites/x/memo.docx", summary: "A memo.", updated_at: "2026-11-03T10:00:00Z" })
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
  const w = dom.window, calls = [];
  w.localStorage.setItem("cpl_team_pass", "p");
  w.localStorage.setItem("cpl_library_author", "Sam");
  w.HTMLElement.prototype.scrollIntoView = function () {};
  const copied = [];
  if (!opts.noClipboard) {
    Object.defineProperty(w.navigator, "clipboard", { configurable: true,
      value: { writeText: function (t) { copied.push(t); return Promise.resolve(); } } });
  }
  w.fetch = function (url, init) {
    url = String(url);
    calls.push({ url: url, method: (init && init.method) || "GET", body: init && init.body });
    if (init && init.method && init.method !== "GET") return response(200, [{}]);
    if (/library_replace_config\.json/.test(url)) return response(200, REPLACE_CFG);
    if (/cpl_library_checks|cpl_library_drafts|cpl_library_division_settings|\/rpc\//.test(url)) return response(200, []);
    return response(200, ROWS);
  };
  const l = w.document.createElement("script"); l.textContent = LIST; w.document.body.appendChild(l);
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w: w, doc: w.document, calls: calls, copied: copied, M: w.CPL_LIBRARY, root: w.document.getElementById("library-root") };
}

(async function () {
  const m = load("#library");
  await m.M.activate(); await settle();
  const doc = m.doc;

  // ── The view tabs ──
  const tabs = ["list", "cards", "kb"].map(function (v) { return m.root.querySelector('button[data-view="' + v + '"]'); });
  check("⭐ the three view tabs are buttons, List pressed and the others not",
    tabs.every(Boolean) && tabs[0].getAttribute("aria-pressed") === "true" && tabs[1].getAttribute("aria-pressed") === "false" && tabs[2].getAttribute("aria-pressed") === "false");
  const css = doc.getElementById("lib-css").textContent;
  // Sam, 2026-12-11: "Yes lose the gold." The tabs are plain words; the pressed one bold with a cobalt bar.
  const tabCss = (css.match(/\.lib-views button[^{]*\{[^}]*\}/g) || []).join(" ");
  check("⭐ no gold on the view tabs, resting or pressed: no gold token and no raw hex",
    !!tabCss && !/lib-tab-|gold|#[0-9A-Fa-f]{3,6}\b/i.test(tabCss) && !/--lib-tab-(bg|on|ink)\s*:/.test(DASH + INDEX), tabCss.slice(0, 300));
  check("the pressed tab shows by more than color: bold, a bar under it, and aria-pressed",
    /\.lib-views button\[aria-pressed='true'\]\{[^}]*font-weight:700[^}]*border-bottom-color:var\(--cobalt\)/.test(css));
  const mem = m.root.querySelector("a.lib-memlink");
  check("⭐ Memory is a link to the existing #memory tab, never a second Memory tab",
    !!mem && mem.getAttribute("href") === "#memory" && !m.root.querySelector('[data-view="memory"]'));

  // ── One size, the title, the header strip ──
  check("⭐ one 14px text size in the root", /--lib-fs:14px/.test(css));
  const ht = doc.querySelector("#lib-teamhero h2.lib-hero-title");
  check("the title is Team Library, in the hero above the root, with no gold rule and no welcome line (the Team Library mock, 2026-12-11)",
    !!ht && ht.textContent === "Team Library" && !m.root.querySelector("h2.lib-h.lib-top") && !doc.querySelector("#lib-teamhero .title-accent") &&
    !/Your team.s Library/.test(doc.getElementById("lib-teamhero").textContent));
  check("⭐ the header strip is the pale cobalt token on the List and the versions table",
    /\.libl-table thead th\{[^}]*background:var\(--lib-head-bg\)/.test(css) && (css.match(/var\(--lib-head-bg\)/g) || []).length >= 2);
  ["--lib-head-bg"].forEach(function (t) {
    const re = new RegExp(t + ":\\s*#[0-9A-Fa-f]{6}", "g");
    check("the token " + t + " is set in both HTMLs, light and dark", (INDEX.match(re) || []).length === 3 && (DASH.match(re) || []).length === 3);
  });
  check("Rule 4: index.html and CPL_Dashboard.html stay identical", INDEX === DASH);

  // ── Find a document ──
  const find = doc.getElementById("libl-find");
  const flabel = find && doc.querySelector('label[for="libl-find"]');
  check("⭐ the finder reads Find a document, its placeholder Find a document, or drop a file",
    !!find && !!flabel && /Find a document/.test(flabel.textContent) && find.getAttribute("placeholder") === "Find a document, or drop a file");
  const box = find && find.closest(".lib-find");
  check("Browse to attach sits inside the box, with a hidden file input", !!box && !!box.querySelector("[data-browse]") &&
    /Browse to attach/.test(box.querySelector("[data-browse]").textContent) && !!doc.getElementById("lib-attach") && doc.getElementById("lib-attach").type === "file");
  check("the drop message reads Drop to add a document", !!box && /Drop to add a document/.test(box.querySelector(".lib-dropmsg").textContent));
  check("the box highlights while a file is over it", /\.lib-find\.over/.test(css));

  // ── The List ──
  const heads = Array.prototype.map.call(doc.querySelectorAll("#lib-list thead th"), function (th) { const b = th.querySelector(".libl-sort"); return (b && b.firstChild ? b.firstChild.nodeValue : th.textContent).trim(); });
  check("⭐ the List's columns: Piece, Status, Next step (the Team Library mock, Sam, 2026-12-13), then Last edited (Sam, 2026-12-14)", heads.join("|") === "Piece|Status|Next step|Last edited", JSON.stringify(heads));
  const rowOf = function (t) { return Array.prototype.filter.call(doc.querySelectorAll("#lib-list tbody tr"), function (tr) { return tr.textContent.indexOf(t) >= 0; })[0]; };
  const cell = function (t, i) { return rowOf(t).querySelectorAll("td")[i].textContent.trim(); };
  const meta = function (t) { const n = rowOf(t).querySelector("td .lib-pmeta"); return n ? n.textContent : ""; };
  check("⭐ a piece's group reads under its title, and a piece in no group names none", /ELL IET CPL/.test(meta("A memo")) && !/ELL IET CPL|None/.test(meta("Summit film")), meta("Summit film"));
  check("⭐ a film's kind reads Video", /^Video/.test(meta("Summit film")), meta("Summit film"));
  check("⭐ In the Public Library or Team only is a tag after the title, never a Status", /In the Public Library/.test(rowOf("Starting Points").querySelector("td .lib-pubtag").textContent) &&
    !/In the Public Library/.test(cell("Starting Points", 1)) && rowOf("A memo").querySelector("td .lib-pubtag").textContent === "Team only");
  check("the title is bold text and no link", !!rowOf("A memo").querySelector("td b.libl-tplain") && !rowOf("A memo").querySelector("td a"));
  const words = function (t) { return Array.prototype.map.call(rowOf(t).querySelectorAll(".lib-rowacts > button"), function (b) { return b.firstChild.nodeValue; }).join("|"); };
  check("row actions on one line: Open, Take off the Public Library or Publish, and Replace file",
    /^Open\|Publish\|Replace file$/.test(words("A memo")) && /^Open\|Take off the Public Library/.test(words("Starting Points")) &&
    !!rowOf("A memo").querySelector('[data-barrep="k3"]'), words("A memo") + " / " + words("Starting Points"));
  check("the list says no Not in a project band", !/Not in a project/.test(m.root.textContent));
  check("the quieter top: no count chips and no tool-link row", !m.root.querySelector(".lib-count .lib-chip") && !m.root.querySelector(".lib-tools"));
  // The Rules for the Library fold gave way to the Guide in the sidebar (Sam, 2026-12-13; tests/library_list_and_top.test.js).
  check("Rules for the Library is gone; the Guide sits beside Find", !m.root.querySelector("details.lib-rules") && !!m.root.querySelector("#lib-actfind [data-guide]"));
  check("the Knowledge Base wording names no own sign-in", !/own sign-in/i.test(SRC) && !/own sign-in/i.test(m.root.textContent));
  check("⭐ nothing uploads to Storage", !/\/storage\/v1/.test(SRC) && m.calls.every(function (c) { return !/\/storage\//.test(c.url); }));

  // ── The bar, Copy link and the toast ──
  click(m.w, rowOf("A memo").querySelector('[data-baropen="k3"]'));
  await settle();
  const bar = doc.getElementById("lib-bar");
  check("⭐ Open puts the piece in the sidebar beside the list", !!bar && /A memo/.test(doc.getElementById("lib-bar-t").textContent) &&
    !!bar.closest(".lib-split") && !!doc.querySelector(".lib-split > .lib-main .libl-wrap, .lib-split > .lib-main #lib-list"));
  check("the sidebar has the side grip, never the old bottom bar's, and sits beside the list (sticky), not fixed over it at desktop width",
    !!bar && !bar.querySelector("[data-bargrip]") && !!bar.querySelector("[data-sidegrip]") && /#library-root \.lib-bbar\.lib-side\{position:sticky;/.test(css));
  // The open piece's sidebar (Sam, 2026-12-13): no Back to list or Back to top; its frozen top row holds the step, the
  // title and Close.
  check("its head: the step and the title, Close; no Back to list", !bar.querySelector("[data-barback]") && /^Details/.test(doc.getElementById("lib-bar-t").textContent) &&
    !!bar.querySelector('.lib-bhead [data-barclose="k3"]') && !/Back to (list|top)/.test(bar.textContent));
  // Sam, 2026-12-15: "delete the opening text, Team only until..."; the Team only tag on the title says it.
  check("⭐ an unpublished piece carries no team note, and its title its Team only tag", !!bar && !/Team only until published/.test(bar.textContent) && /Team only/.test(doc.getElementById("lib-bar-t").textContent));
  check("the bar offers Close, Open full page and Copy link", !!bar.querySelector('[data-barclose="k3"]') && !!bar.querySelector('[data-barfull="k3"]') && !!bar.querySelector("[data-barcopy]"));
  check("Copy link is blue with no underline", /\.lib-copy\{[^}]*text-decoration:none/.test(css));
  const copy = bar.querySelector("[data-barcopy]");
  click(m.w, copy);
  await settle();
  // Sam, 2026-12-10: the link names the piece, so a teammate lands on it (tests/library_piece_address.test.js).
  check("⭐ Copy link copies the piece's own address, #library/piece/<id>",
    m.copied[0] === "https://example.org/cpl-project-tracker/#library/piece/k3" && m.copied[0] === m.M._pageLink({ id: "k3" }), JSON.stringify(m.copied));
  const toast = bar.querySelector(".lib-toast");
  check("⭐ and says Link copied to clipboard, in a status region", !!toast && toast.textContent === "Link copied to clipboard" && toast.getAttribute("role") === "status");
  check("the toast clears after about two seconds", /toastTimer = setTimeout\(function \(\) \{ toast\.textContent = ""; \}, 2000\)/.test(SRC));
  click(m.w, bar.querySelector('[data-barfull="k3"]'));
  check("Open full page shows the piece in a section beside the details", !!doc.getElementById("lib-full") && !!doc.getElementById("lib-bar"));
  click(m.w, doc.getElementById("lib-full").querySelector("[data-fullclose]"));
  check("its Close returns to the bar", !doc.getElementById("lib-full") && !!doc.getElementById("lib-bar"));

  // ── Replace with a new version: the real step (S782) ──
  click(m.w, doc.getElementById("lib-bar").querySelector('[data-barrep="k3"]'));
  const rep = doc.querySelector('#lib-bar form[data-repform="k3"]');
  check("⭐ Replace with a new version opens its panel in the bar for the piece clicked, with a link to paste and Now beside New",
    !!rep && /Replace with a new version/.test(rep.textContent) && !!rep.querySelector("#lr-url") &&
    !!rep.querySelector('[data-rcol="now"]') && !!rep.querySelector('[data-rcol="new"]') && rep.textContent.indexOf(REPLACE_CFG.words.sentence) >= 0 &&
    !/next change/i.test(rep.textContent));
  const writes = m.calls.filter(function (c) { return c.method !== "GET"; });
  check("and writes nothing", writes.length === 0, JSON.stringify(writes));

  // ── The Publish step's safety box ──
  const pb = rowOf("A memo").querySelector('[data-barpub="k3"]');
  check("an unpublished row offers Publish", !!pb, rowOf("A memo").innerHTML.slice(0, 600));
  if (pb) click(m.w, pb);
  const safe = doc.querySelector('label[for="lb-safe"]');
  check("⭐ the Publish step's checkbox in its exact words", !!safe &&
    safe.textContent.trim() === "I was careful and only the appropriate staff contact details were included and no student data is included." &&
    m.M._safeWords === safe.textContent.trim());
  check("the step previews what the public Library shows", !!doc.getElementById("lb-prev") && /Short summary/.test(doc.getElementById("lb-prev").textContent));
  const owner = doc.getElementById("lb-owner");
  owner.value = "Sam, sam@example.org"; owner.dispatchEvent(new m.w.Event("input", { bubbles: true }));
  check("a contact detail in the step shows the warning and keeps Publish off", !doc.getElementById("lb-contact").hidden && doc.getElementById("lb-go").disabled);

  // ── Cards: one card per piece ──
  const c = load("#library/cards");
  await c.M.activate(); await settle();
  check("⭐ the Cards count the List's rows: every piece draws a card",
    c.doc.querySelectorAll("#lib-register article").length === doc.querySelectorAll("#lib-list tbody tr").length && !c.doc.querySelector("article.lib-proj"));
  check("the Videos choice names film", /Videos/.test(c.root.textContent));
  click(c.w, c.root.querySelector('[data-baropen="k2"]'));
  await settle();
  check("Open on a card puts it in the bar and leaves one compact card behind, so no id repeats",
    !!c.doc.getElementById("lib-bar") && !!c.doc.getElementById("lib-tc-k2") && c.doc.querySelectorAll("#lib-t-k2").length === 1);
  check("Copy link from the Cards copies #library/cards", /#library\/cards$/.test(c.M._pageLink()));

  // ── Edit this page ──
  // A published piece's way in reads Edit this page; Revise is only the draft's button in the sidebar (Sam, 2026-12-15).
  check("⭐ Revise reads Edit this page", /"Edit this page"/.test(SRC) && (SRC.match(/>Revise</g) || []).length === 1 && /data-revise="' \+ esc\(r\.id\) \+ '">Revise</.test(SRC));

  // ── First Light leaves #library uncovered ──
  const fn = FL.match(/function onCommons\(\) \{[\s\S]*?return (\/\^#\([^/]+\)\(\\\/\|\$\)\/)\.test/);
  const re = fn ? eval(fn[1]) : null;
  check("⭐ First Light skips #library and its views", !!re && re.test("#library") && re.test("#library/cards") && re.test("#commons") && !re.test("#librarian") && !re.test("#memory"), fn && fn[1]);
  check("and does not spend the day's greeting there", /if \(onCommons\(\)\) return;\s*setTimeout/.test(FL));

  // ── The Ask Sierra chip ──
  check("the Ask Sierra chip keeps the seal-blue pill", /--sierra-bar-chip-bg:var\(--seal-blue\)/.test(SRC));

  // ── Video, never Film, in every pick list (Sam: the database keeps kind = film) ──
  check("no Kind pick list labels film as Film", !/opt\("film", "Film"/.test(SRC) && (SRC.match(/opt\("film", "Video"/g) || []).length === 2);
  check("the taller bar embeds only an https file", /if \(!\/\^https:\\\/\\\/\/\.test\(String\(r\.url\)\)\) return/.test(SRC));

  let pass = 0;
  results.forEach(([n, ok, why]) => { if (ok) pass += 1; console.log((ok ? "ok   " : "FAIL ") + n + (ok || !why ? "" : "  — " + why)); });
  console.log("\nlibrary_mock.test.js: " + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
