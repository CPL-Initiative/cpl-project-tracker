// The Team Library's list and top (the Team Library mock, Sam, 2026-12-13; docs/reference/lanes/library.md, NEXT 4;
// cpl_memory r-library-choose-organization-sam-2026-12-13 and siblings).
//
// Guards what the list and top must not get wrong:
//   - Choose your Organization sits above the hero, lists the sites of cobi_orgs.js in their order (read from
//     window.CPL_ORGS, never copied), opens on CPL, filters the pieces by cpl_library.division (CPL is 'cobi'), and is
//     never stored: a reload and a new visit start at CPL;
//   - the status chips count the loaded records by the four-step tracker's step, each chip filters the list to what it
//     counts, aria-pressed names the pressed one, and All shows every piece;
//   - the list is four columns, Piece, Status, Next step and Last edited, in a colgroup; Status reads the tracker's own
//     step and sorts in workflow order (Requested, Drafting, Review, Public) both ways, with aria-sort on its th following
//     the press; Last edited (Sam, 2026-12-14) shows the date the record last changed, and its first press sorts newest
//     first, a second oldest first;
//   - the action row holds Start a New Document (the one filled button), Find a document and the Guide;
//   - the Guide opens How the Team Library works in the sidebar, Close and opening a piece put it away, and the Rules for
//     the Library fold is gone, its words in the Guide;
//   - one type style: 14px sans in the root, the hero title alone serif; the new rules use tokens, never a raw hex;
//   - the open-piece address (#library/piece/<id>) still opens the piece beside the list.
//
// Run from repo root: `npm test` (or `node tests/library_list_and_top.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("library.js", "utf8");
const LIST = fs.readFileSync("commons_list.js", "utf8");
const ORGS = fs.readFileSync("cobi_orgs.js", "utf8");

const P = "https://cpl-initiative.github.io/cpl-project-tracker/library/";
const BASE = { occasion: "Summit", made_on: "2026-10-19", seen_by: "team", sources: [], versions: [], template: false, division: "cobi",
  publish_target: null, public_allowed: true };
// The steps, by the tracker's mapping: requested -> Requested; a draft -> Review; approved with a link -> Public.
const ROWS = [
  Object.assign({}, BASE, { id: "t1", slug: "listed", title: "A listed page", kind: "visual", status: "approved", home: "web",
    url: P + "listed/", public_listed: true, seen_by: "public", updated_at: "2026-11-05T10:00:00Z" }),
  Object.assign({}, BASE, { id: "t2", slug: "asked-for", title: "A requested module", kind: "visual", status: "requested", home: "web",
    url: null, updated_at: "2026-11-04T10:00:00Z", created_at: "2026-11-04T10:00:00Z" }),
  Object.assign({}, BASE, { id: "t3", slug: "a-memo", title: "A draft memo", kind: "document", status: "draft", home: "drive",
    url: "https://studentrcc.sharepoint.com/sites/x/memo.docx", updated_at: "2026-11-03T10:00:00Z" }),
  Object.assign({}, BASE, { id: "t4", slug: "guide", title: "A finished guide", kind: "document", status: "approved", home: "drive",
    url: "https://studentrcc.sharepoint.com/sites/x/guide.docx", updated_at: "2026-11-02T10:00:00Z" }),
  Object.assign({}, BASE, { id: "t5", slug: "budget", title: "A finance brief", kind: "document", status: "draft", home: "drive",
    url: "https://studentrcc.sharepoint.com/sites/x/budget.docx", division: "fin", updated_at: "2026-11-01T10:00:00Z" }),
  // A record from before the division column reads as CPL's.
  Object.assign({}, BASE, { id: "t6", slug: "old-deck", title: "An older deck", kind: "deck", status: "approved", home: "drive",
    url: "https://studentrcc.sharepoint.com/sites/x/deck.pptx", division: undefined, updated_at: "2026-10-01T10:00:00Z" })
];
const STEPS = ["Requested", "Drafting", "Review", "Published"];

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); }, text: function () { return Promise.resolve(JSON.stringify(body)); } });
}
const settle = () => new Promise((r) => setTimeout(r, 0)).then(() => new Promise((r) => setTimeout(r, 0)));
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); }

function load(hash) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="tab-library"><div id="library-root"></div></div></body></html>',
    { url: "https://example.org/cpl-project-tracker/" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window;
  w.localStorage.setItem("cpl_team_pass", "p");
  w.localStorage.setItem("cpl_library_author", "Sam");
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.fetch = function (url, init) {
    url = String(url);
    if (init && init.method && init.method !== "GET") return response(200, [{}]);
    if (/cpl_library_checks|cpl_library_drafts|cpl_library_division_settings|\/rpc\/|library_replace_config/.test(url)) return response(200, []);
    return response(200, ROWS.map(function (r) { return Object.assign({}, r); }));
  };
  [ORGS, LIST, SRC].forEach(function (code) { const s = w.document.createElement("script"); s.textContent = code; w.document.body.appendChild(s); });
  return { w: w, doc: w.document, M: w.CPL_LIBRARY, root: w.document.getElementById("library-root") };
}

(async function () {
  const m = load("#library");
  await m.M.activate(); await settle();
  const doc = m.doc, w = m.w;
  const rows = function () { return Array.prototype.slice.call(doc.querySelectorAll("#lib-list tbody tr")); };
  const titles = function () { return rows().map(function (tr) { return tr.querySelector("td button[data-titleopen]").firstChild.nodeValue; }); };
  const steps = function () { return rows().map(function (tr) { return tr.querySelectorAll("td")[1].textContent.trim(); }); };

  // ── Choose your Organization ──
  const pick = doc.getElementById("lib-orgpick"), sel = doc.getElementById("lib-org"), hero = doc.getElementById("lib-teamhero");
  const label = pick && pick.querySelector('label[for="lib-org"]');
  check("⭐ Choose your Organization is a labelled select above the hero", !!sel && !!label && label.textContent === "Choose your Organization" &&
    !!hero && pick.nextElementSibling === hero);
  const ids = sel ? Array.prototype.map.call(sel.options, function (o) { return o.value; }) : [];
  const want = w.CPL_ORGS.ORGS.map(function (o) { return o.id; });
  check("⭐ it lists the sites of cobi_orgs.js, in their order", want.length === 5 && ids.join() === want.join(), ids.join());
  check("each option names the site in words beside its code", /^CPL — Credit for Prior Learning Initiative$/.test(sel.options[0].textContent), sel.options[0].textContent);
  check("library.js reads the list from CPL_ORGS and copies no site's title", /window\.CPL_ORGS && window\.CPL_ORGS\.ORGS/.test(SRC) &&
    !/Curriculum & Instruction|TOP-to-CIP Transition|Government Relations/.test(SRC));
  check("⭐ CPL is chosen by default", sel.value === "cpl" && m.M._state.org === "cpl");
  check("⭐ under CPL the list holds the CPL pieces, a record with no division among them, and not FIN's",
    titles().indexOf("An older deck") >= 0 && titles().indexOf("A finance brief") < 0 && rows().length === 5, titles().join(" | "));
  const before = JSON.stringify(Object.keys(w.localStorage)) + JSON.stringify(Object.keys(w.sessionStorage));
  sel.value = "fin"; sel.dispatchEvent(new w.Event("change", { bubbles: true })); await settle();
  check("⭐ choosing FIN shows FIN's pieces alone (cpl_library.division)", titles().join() === "A finance brief", titles().join(" | "));
  check("and the chips count FIN's pieces", /All \(1\)/.test(doc.getElementById("lib-stchips").textContent), doc.getElementById("lib-stchips").textContent);
  check("⭐ the choice is never stored", JSON.stringify(Object.keys(w.localStorage)) + JSON.stringify(Object.keys(w.sessionStorage)) === before);
  w.dispatchEvent(new w.CustomEvent("cpl-tab-activated", { detail: { tab: "library" } })); await settle(); await settle();
  check("⭐ a new visit starts at CPL", m.M._state.org === "cpl" && doc.getElementById("lib-org").value === "cpl" && rows().length === 5);
  sel.value = "gr"; sel.dispatchEvent(new w.Event("change", { bubbles: true })); await settle();
  const again = load("#library");
  await again.M.activate(); await settle();
  check("⭐ a reload starts at CPL", again.M._state.org === "cpl" && again.doc.getElementById("lib-org").value === "cpl" &&
    again.doc.querySelectorAll("#lib-list tbody tr").length === 5);
  const back = doc.getElementById("lib-org");
  back.value = "cpl"; back.dispatchEvent(new w.Event("change", { bubbles: true })); await settle();

  // ── The status chips ──
  const chips = doc.getElementById("lib-stchips");
  const chipBtn = function (k) { return doc.querySelector('#lib-stchips [data-stchip="' + k + '"]'); };
  check("⭐ the chips are a labelled group of buttons, one per step and All",
    !!chips && chips.getAttribute("role") === "group" && !!chips.getAttribute("aria-label") &&
    [0, 1, 2, 3, "all"].every(function (k) { return chipBtn(k) && chipBtn(k).tagName === "BUTTON"; }));
  const cpl = ROWS.filter(function (r) { return (r.division || "cobi") === "cobi"; });
  // Counted here from the fixture: requested is Requested, draft is Review, approved with a link is Public.
  const expect = [cpl.filter(function (r) { return r.status === "requested"; }).length, 0,
    cpl.filter(function (r) { return r.status === "draft"; }).length, cpl.filter(function (r) { return r.status === "approved"; }).length];
  const said = [0, 1, 2, 3].map(function (i) { const m0 = /\((\d+)\)/.exec(chipBtn(i).textContent); return m0 ? +m0[1] : -1; });
  check("⭐ each chip's count is computed from the loaded records", said.join() === expect.join() && /^Requested/.test(chipBtn(0).textContent) &&
    /^Published/.test(chipBtn(3).textContent) && /All \(5\)/.test(chipBtn("all").textContent), said.join() + " vs " + expect.join());
  check("All is pressed while no chip is", chipBtn("all").getAttribute("aria-pressed") === "true" && chipBtn(3).getAttribute("aria-pressed") === "false");
  click(w, chipBtn(3)); await settle();
  check("⭐ a chip filters the list to what it counts", rows().length === expect[3] && steps().every(function (s) { return s === "Published"; }), steps().join());
  check("and says it is pressed by aria-pressed, All no longer", chipBtn(3).getAttribute("aria-pressed") === "true" && chipBtn("all").getAttribute("aria-pressed") === "false");
  check("the counts stay those of every piece while a chip is pressed", /Requested \(1\)/.test(chipBtn(0).textContent));
  click(w, chipBtn(0)); await settle();
  check("another chip moves the filter", titles().join() === "A requested module", titles().join());
  click(w, chipBtn("all")); await settle();
  check("⭐ All shows every piece again", rows().length === 5 && chipBtn("all").getAttribute("aria-pressed") === "true");
  const css = doc.getElementById("lib-css").textContent;
  check("the pressed chip shows by more than color: bold and a bar under it", /\.lib-stchip\[aria-pressed=true\]\{[^}]*font-weight:700[^}]*border-bottom-color:var\(--cobalt\)/.test(css));

  // ── Four sortable columns ──
  const ths = Array.prototype.slice.call(doc.querySelectorAll("#lib-list thead th"));
  const heads = ths.map(function (th) { return th.querySelector(".libl-sort").firstChild.nodeValue.trim(); });
  check("⭐ four columns: Piece, Status, Next step, Last edited", heads.join("|") === "Piece|Status|Next step|Last edited", heads.join("|"));
  check("⭐ every header is a button inside th scope=col", ths.every(function (th) { return th.getAttribute("scope") === "col" && !!th.querySelector("button.libl-sort"); }));
  check("the table keeps its colgroup of four", doc.querySelectorAll("#lib-list table colgroup col").length === 4);
  check("Status reads the tracker's own step (one mapping, trackStep)", /v: function \(r\) \{ return TRACK\[trackStep\(r\)\]; \}, sortBy: trackStep/.test(SRC) &&
    steps().every(function (s) { return STEPS.indexOf(s) >= 0; }), steps().join());
  const statusTh = function () { return doc.querySelectorAll("#lib-list thead th")[1]; };
  const ordered = function (dir) { const a = steps().map(function (s) { return STEPS.indexOf(s); }); return a.every(function (x, i) { return !i || dir * (x - a[i - 1]) >= 0; }); };
  // The list opens on Last edited, newest first (Sam, 2026-12-15); Status in workflow order is one press away.
  const editedTh = function () { return doc.querySelectorAll("#lib-list thead th")[3]; };
  check("⭐ the list opens on Last edited, newest first, and aria-sort says descending there alone", editedTh().getAttribute("aria-sort") === "descending" &&
    !statusTh().hasAttribute("aria-sort"), editedTh().getAttribute("aria-sort"));
  click(w, statusTh().querySelector("button")); await settle();
  check("⭐ a press on Status sorts in workflow order, Requested first, aria-sort ascending", ordered(1) && steps()[0] === "Requested" &&
    statusTh().getAttribute("aria-sort") === "ascending", steps().join() + " " + statusTh().getAttribute("aria-sort"));
  click(w, statusTh().querySelector("button")); await settle();
  check("⭐ a second press turns it, Public first, and aria-sort says descending", ordered(-1) && steps()[0] === "Published" &&
    statusTh().getAttribute("aria-sort") === "descending", steps().join() + " " + statusTh().getAttribute("aria-sort"));
  check("Sorted descending in words beside the heading, no arrow glyph", /Sorted descending/.test(statusTh().textContent) &&
    !/[←-⇿▲-▿]/.test(doc.querySelector("#lib-list thead").textContent));
  click(w, doc.querySelectorAll("#lib-list thead th")[0].querySelector("button")); await settle();
  check("⭐ aria-sort moves to the column pressed", doc.querySelectorAll("#lib-list thead th")[0].getAttribute("aria-sort") === "ascending" && !statusTh().hasAttribute("aria-sort") &&
    titles().join() === titles().slice().sort(function (a, b) { return a.toLowerCase().localeCompare(b.toLowerCase()); }).join(), titles().join());
  const rowOf = function (t) { return rows().filter(function (tr) { return tr.textContent.indexOf(t) >= 0; })[0]; };
  const next = function (t) { return rowOf(t).querySelectorAll("td")[2]; };
  check("⭐ Next step says the step in words and carries the row's words", /Make the draft/.test(next("A requested module").textContent) &&
    /Review the draft/.test(next("A draft memo").textContent) && !!next("A finished guide").querySelector('.lib-rowacts [data-baropen="t4"]'));
  check("the piece's kind and set read under its title", /^Document/.test(rowOf("A draft memo").querySelector("td .lib-pmeta").textContent));
  check("the List's floor fits beside the sidebar: the widths sum to 50 (600px)",
    /\{ h: "Piece", w: 22,/.test(SRC) && /\{ h: "Status", w: 8,/.test(SRC) && /\{ h: "Next step", w: 13,/.test(SRC) && /\{ h: "Last edited", w: 7,/.test(SRC));

  // ── Last edited (Sam, 2026-12-14: "sort for most recent (by date last edited)") ──
  const editTh = function () { return doc.querySelectorAll("#lib-list thead th")[3]; };
  const edited = function () { return rows().map(function (tr) { return tr.querySelectorAll("td")[3].textContent.trim(); }); };
  const stamp = function (d) { const m = /^(\d+) ([A-Z][a-z]+) (\d{4})$/.exec(d); return m ? Date.parse(m[2] + " " + m[1] + ", " + m[3]) : NaN; };
  check("Last edited shows each piece's date in words", edited().length > 2 && edited().every(function (d) { return isFinite(stamp(d)); }) &&
    edited()[titles().indexOf("A listed page")] === "5 November 2026", edited().join());
  check("its screen-reader words say a first press sorts descending", /, sort descending/.test(editTh().querySelector("button").textContent), editTh().textContent);
  click(w, editTh().querySelector("button")); await settle();
  const byDate = function (dir) { const a = edited().map(stamp); return a.every(function (x, i) { return !i || dir * (x - a[i - 1]) >= 0; }); };
  check("⭐ a first press on Last edited sorts the most recent first, aria-sort descending",
    byDate(-1) && titles()[0] === "A listed page" && editTh().getAttribute("aria-sort") === "descending" && /newest first/.test(editTh().textContent),
    titles().join() + " | " + edited().join() + " " + editTh().getAttribute("aria-sort"));
  click(w, editTh().querySelector("button")); await settle();
  check("⭐ a second press sorts the oldest first, aria-sort ascending", byDate(1) && editTh().getAttribute("aria-sort") === "ascending", edited().join());
  check("only Last edited opens high to low: the shared List keeps low to high for every other column",
    /firstDir: -1(, sortWords: \{[^}]*\})? \}/.test(SRC) && (SRC.match(/firstDir/g) || []).length === 2 && /c\.firstDir < 0 \? -1 : 1/.test(LIST));

  // ── The action row ──
  const act = doc.getElementById("lib-actrow");
  check("⭐ the action row holds Start a New Document, Find a document and the Guide, in that order",
    !!act && act.querySelector("#lib-boxfold > summary").textContent === "Start a New Document" && !!act.querySelector("#libl-find") &&
    !!act.querySelector("[data-guide]") && act.querySelector("#lib-actfind").lastElementChild === act.querySelector("[data-guide]"));
  check("the finder keeps its label", !!doc.querySelector('label[for="libl-find"]'));
  check("Start a New Document is the one filled button; the Guide is an underlined word", /\.lib-boxfold>summary\{[^}]*background:var\(--lib-primary\)/.test(css) &&
    act.querySelector("[data-guide]").classList.contains("lib-word"));
  check("More filters and Clear filters close the chips' row", !!doc.querySelector('#lib-stchips label[for="libl-fsel"]') &&
    doc.querySelector('#lib-stchips label[for="libl-fsel"]').textContent === "More filters" && !!doc.querySelector("#lib-stchips [data-clearfilters]"));

  // ── The Guide ──
  check("⭐ the Rules for the Library fold is gone", !doc.querySelector("details.lib-rules") && !/Rules for the Library/.test(m.root.textContent) && !/lib-rules/.test(SRC.replace(/^\s*\/\/.*$/gm, "")));
  const gbtn = doc.querySelector("[data-guide]");
  check("the Guide says it is shut", gbtn.getAttribute("aria-expanded") === "false");
  click(w, gbtn); await settle();
  const side = doc.getElementById("lib-bar");
  check("⭐ the Guide opens How the Team Library works in the sidebar", !!side && side.tagName === "ASIDE" && side.classList.contains("lib-side") &&
    side.classList.contains("lib-guide") && doc.getElementById("lib-bar-t").textContent === "How the Team Library works" && !!doc.querySelector(".lib-split #lib-bar"));
  check("the sidebar keeps its grip and its frozen top row", !!side.querySelector("[data-sidegrip][role=separator]") && !!side.querySelector(".lib-bhead [data-guideclose]"));
  check("⭐ the fold's words moved into the Guide: the CPLLibrary folder, the Knowledge Base, Templates",
    !!side.querySelector('a[href*="CPLLibrary"]') && /curation pipeline/.test(side.textContent) && /Template/.test(side.textContent) &&
    STEPS.every(function (s) { return side.querySelector("ol.lib-gsteps").textContent.indexOf(s + ".") >= 0; }));
  check("the Guide button says it is open", doc.querySelector("[data-guide]").getAttribute("aria-expanded") === "true");
  click(w, side.querySelector("[data-guideclose]")); await settle();
  check("⭐ Close puts the Guide away and gives the list its width back", !doc.getElementById("lib-bar") && !doc.querySelector(".lib-split") && doc.activeElement === doc.querySelector("[data-guide]"));
  click(w, doc.querySelector("[data-guide]")); await settle();
  click(w, doc.querySelector('[data-baropen="t4"]')); await settle();
  check("⭐ opening a piece takes the sidebar from the Guide (one at a time)", !doc.querySelector(".lib-guide") && !!doc.getElementById("lib-bar") &&
    /A finished guide/.test(doc.getElementById("lib-bar-t").textContent));
  check("the four columns stay beside the open piece", doc.querySelectorAll("#lib-list thead th").length === 4);
  click(w, doc.querySelector("[data-barclose]")); await settle();

  // ── One type style; tokens ──
  check("⭐ 14px in the root", /--lib-fs:14px;--lib-row-font:14px/.test(css));
  check("⭐ one sans in the root, headings and controls included", /#library-root\{font-family:'Source Sans 3',Arial,sans-serif;\}/.test(css) &&
    /#library-root :is\(h2,h3,h4,h5,h6,\.lib-bt,\.lib-title[^)]*\)\{font-family:inherit !important;\}/.test(css));
  check("the Team Library title alone stays serif, in the hero above the root", /\.lib-hero-title\{[^}]*font-family:Georgia/.test(css) && !m.root.contains(doc.querySelector(".lib-hero-title")));
  const fresh = css.split("\n").filter(function (l) { return /lib-orgpick|lib-actrow|lib-actfind|lib-stchip|lib-guide|lib-gsteps|lib-pmeta|lib-nextw/.test(l); });
  check("the new rules use tokens, never a raw hex", fresh.length > 10 && !fresh.some(function (l) { return /#[0-9A-Fa-f]{3,8}\b(?![-\w])/.test(l.replace(/#(library-root|lib-[\w-]+|tab-library)/g, "")); }),
    fresh.filter(function (l) { return /#[0-9A-Fa-f]{3,8}\b/.test(l.replace(/#(library-root|lib-[\w-]+|tab-library)/g, "")); }).join(" / ").slice(0, 200));

  // ── The open-piece address ──
  const piece = load("#library/piece/t3");
  await piece.M.activate(); await settle();
  check("⭐ #library/piece/<id> still opens the piece beside the four columns", !!piece.doc.getElementById("lib-bar") &&
    /A draft memo/.test(piece.doc.getElementById("lib-bar-t").textContent) && piece.doc.querySelectorAll("#lib-list thead th").length === 4);

  let pass = 0;
  results.forEach(function (r) { console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (r[1] || r[2] === undefined ? "" : "  -- " + r[2])); if (r[1]) pass++; });
  console.log("\nlibrary_list_and_top.test.js: " + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch(function (e) { console.error(e); process.exit(1); });
