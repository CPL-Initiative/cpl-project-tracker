// Every ASE certification at every college, in the Commons' Credentials list (commons_ase.js, drawn in the sidebar by
// commons_canonical_lists.js). Wave 2 item 8 of the Commons views retirement plan (S859) folded #commons/ase in here.
//
// The Commons plan's v2 Agreed final (#3111, comment 6808952144; Sam's go, Open Asks Sheet 181 card 10): every ASE
// credential in MAP at every college in one of three states (lists credit, a likely match with its level, no answer
// yet), the level and reasons, a source and read date under each fact, the data gaps it found. Read-only.
//
// WHAT THIS GUARDS (each a way the section can mislead a student):
//   (1) ⭐ a retired title shown instead of its live one: a stored key a rename moved, and an address naming the old
//       title, both read as the live title, through map_links.js's one reader of kb/credential_title_moves.json;
//   (2) ⭐ an exhibit shown under an issuer that is really its assessor: scope comes from the title's issuer field;
//   (3) ⭐ an old link lost: #commons/ase and #commons/ase/<title> open the Credentials list on the same credential;
//   (4) the three states, the levels and their reasons, and a figure that opens what it counts;
//   (5) no write; tokens only; Request CPL Review linked nowhere, named as a gap;
//   (6) a failed read of the reference takes the catalog's own rows down with it, or fails without a word.
//
// Run from repo root: `npm test` (or `node tests/commons_ase.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }

const SESSION = fs.readFileSync("cpl_session.js", "utf8");
const PROGRESS = fs.readFileSync("commons_progress.js", "utf8");
const COMMONS = fs.readFileSync("commons.js", "utf8");
const LINKS = fs.readFileSync("map_links.js", "utf8");
const LISTS = fs.readFileSync("credential_key.js", "utf8") + "\n" + fs.readFileSync("commons_canonical_lists.js", "utf8");
const SRC = fs.readFileSync("commons_ase.js", "utf8");

const ASE = "National Institute for Automotive Service Excellence (ASE)";
const A5 = "ASE A5 — Brakes", BUNDLE = "ASE Certificate Bundles: A4 + A5", OLD = "ASE Bundle — A4, A5", STD = "Brakes (ASE A5 standards)";
const RELATED = {
  generated_at: "2026-11-12T07:34:48Z",
  paths: { ic: { words: "industry certification", assessed_by: "issuer" }, cx: { words: "credit by exam", assessed_by: "college" } },
  issuers: ["California Community Colleges", ASE],
  titles: [
    [A5, 1, 14, 1, 0, ["Automotive Brakes"], [["ic", 10], ["cx", 1]]],
    [STD, 0, 7, 1, 0, [], [["ic", 3]]],          // the colleges issue it; ASE assessed its exhibits
    [BUNDLE, 1, 2, 1, 0, [], [["ic", 2]]],
    ["Proposed Brakes (ASE A5)", 1, 0, 0, 1, [], []]   // only proposed: out of the reference
  ]
};
const ADOPTION = {
  written_at: "2026-11-12T06:40:07Z",
  colleges: ["Alpha College", "Beta College", "Gamma College", "Delta College"],
  credentials: {
    [A5]: { a: { "0": [3, [["AUTO 54", "3 hours in Brakes"]]] }, c: { "1": [["AT 110", "", 3]] }, x: [["MAPICI-ASE5-1-001", "ASE A5", 3]] },
    [OLD]: { a: { "2": [6, [["AUTO 60", "6 hours in Brakes and Steering"]]] } },     // a stored key a rename moved
    [STD]: { a: { "3": [4, [["AUTO 99", "4 hours in Brakes"]]] } }
  }
};
const AI = {
  written_at: "2026-11-07T02:33:51Z", page: "https://map.rccd.edu/CPL-AI/", credit: "Funded by College Futures Foundation.",
  tiers: { 1: "Strong evidence", 2: "Faculty interpretation", 3: "Limited evidence" },
  colleges: ["Alpha College", "Beta College", "Gamma College", "Delta College"],
  by_exhibit: { [A5]: [{ code: "ase5", title: "ASE Certification A5: Brakes", by_college: {
    "2": [["AUTO 9", "Brakes II", 1, 7, 8, "x1"]], "1": [["AT 110", "Brakes", 3, 1, 9, "x2"]] } }] }
};
const MOVES = { moves: { [OLD]: [BUNDLE] }, retires: {} };
const VERIFIED = { checked_at: "2026-10-26T23:35Z", found: { "MAPICI-ASE5-1-001": { college: "Alpha College", title: "ASE A5" } },
  by_title: { [A5]: ["MAPICI-ASE5-1-001"] } };
const CATALOG = { credentials: [
  { id: "ITC0001", name: "Automobile & Light Truck Certification - A5 Brakes", issuer: ASE, map_status: "not in MAP" },
  { id: "ITC0002", name: "Certified Welder", issuer: "AWS", map_status: "articulated" }
] };
const STATUS = { schema: 1, written_at: "2026-11-12T06:00:00Z", rows: [] };

function load(hash, missing) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="tab-commons"><div id="commons-root" style="text-align:center;">Loading</div></div></body></html>',
    { url: "https://example.org/index.html" + (hash || ""), runScripts: "dangerously" });
  const w = dom.window, calls = [];
  const bag = () => { const o = {}; return { getItem: (k) => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v); }, removeItem: (k) => { delete o[k]; }, _o: o }; };
  Object.defineProperty(w, "localStorage", { value: bag(), configurable: true });
  Object.defineProperty(w, "sessionStorage", { value: bag(), configurable: true });
  const files = { "kb/exhibits_related.json": RELATED, "kb/exhibits_adoption.json": ADOPTION, "library/adopt/adopt_ai.json": AI,
    "kb/credential_title_moves.json": MOVES, "kb/reference/map_cpl_opportunities_verified.json": VERIFIED, "kb/status/commons.json": STATUS,
    "kb/it_ai_credential_catalog.json": CATALOG, "library/adopt/credential_skills.json": { skills: {} } };
  w.localStorage.setItem("cpl_team_pass", "phrase");
  (missing || []).forEach((f) => { delete files[f]; });
  w.fetch = function (url, init) {
    calls.push([String(url), (init && init.method) || "GET"]);
    const hit = files[String(url)];
    if (!hit) return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(hit))) });
  };
  [SESSION, LINKS, PROGRESS, SRC, LISTS, COMMONS].forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, calls, M: w.CPL_COMMONS, A: w.CPL_COMMONS_ASE };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 60; i++) await tick(); }
function reported(x) { x.w.CPL_SESSION.stashReturnTab("commons"); return (JSON.parse(x.w.localStorage.getItem("cpl_sb_return_tab")) || {}).tab; }
const at = (t) => "commons/lists/credentials/" + encodeURIComponent(t);
function item(x, college) { return x.d.querySelector('.cas-colleges li[data-college="' + college + '"]'); }
function states(x) { return Array.from(x.d.querySelectorAll(".cas-colleges li")).map((r) => r.getAttribute("data-college")).join(","); }
function listed(x) { return Array.from(x.d.querySelectorAll(".ccol-table tbody tr")).map(txt); }
function show(x, k) { x.d.querySelector('button.cas-fig[data-show="' + k + '"]').click(); }
const open = (x) => txt(x.d.querySelector(".ccol-side-h"));

(async function () {
  // ── static ──
  const css = SRC.slice(SRC.indexOf("var CSS = ["), SRC.indexOf("].join(", SRC.indexOf("var CSS = [")));
  check("static: the injected CSS names no raw hex color and uses the tab's --cmn tokens", !/#[0-9a-fA-F]{3,8}\b/.test(css) && /var\(--cmn-link\)/.test(css));
  check("static: no resolver of its own: it calls CPL_MAP_LINKS.nowTitle and never reads a rename snapshot",
    /nowTitle\(mv\.moves/.test(SRC) && !/alias_map|cred_rename_out/.test(SRC));
  check("static: no write path: no POST, no rpc, no kb_curation, no storage", !/method:\s*"POST"|\/rpc\/|kb_curation|localStorage|sessionStorage/.test(SRC));
  check("static: American spelling", !/\b(colour|behaviour|organisation|analyse|centre|catalogue|whilst|amongst)\b/i.test(SRC));

  // ── (3) the old overview link ──
  const o = load("#commons/ase");
  await o.M.boot(); await settle();
  check("link 1 ⭐: #commons/ase opens the Credentials list on the ASE rows", o.w.location.hash === "#" + at("Automotive Service Excellence")
    && o.d.querySelector("#ccol-tab-credentials").getAttribute("aria-current") === "true" && o.d.querySelector(".ccol-find").value === "Automotive Service Excellence");
  check("link 2: the view reports the address it shows", reported(o) === at("Automotive Service Excellence"));

  check("look: the Loading placeholder's centered style is cleared", !o.d.getElementById("commons-root").hasAttribute("style"));

  // ── (2) scope by the issuer on the title, beside the catalog's own rows ──
  const rows = listed(o).join("\n");
  check("rows 1 ⭐: the ASE-issued titles in the reference are rows, bundles included", rows.indexOf(A5) >= 0 && rows.indexOf(BUNDLE) >= 0);
  check("rows 2: the catalog's own ASE test keeps its row", rows.indexOf("A5 Brakes") >= 0 && listed(o).length === 3);
  check("rows 3 ⭐: a colleges-issued title whose exhibits ASE assessed stays out", rows.indexOf(STD) < 0);
  check("rows 4 ⭐: neither a proposed title nor a renamed one is a row", rows.indexOf("Proposed Brakes") < 0 && rows.indexOf(OLD) < 0);
  check("rows 5: the list counts all four", /All \(4\)/.test(txt(o.d.querySelector(".ccol-tools"))));

  // ── a credential by its old address ──
  const a = load("#commons/ase/" + encodeURIComponent(A5));
  await a.M.boot(); await settle();
  check("link 3 ⭐: #commons/ase/<title> opens that credential's row", open(a) === A5 && a.w.location.hash === "#" + at(A5) && reported(a) === at(A5));
  const paths = txt(a.d.querySelector(".cas-paths"));
  check("issuer ⭐: each path names its assessor; credit by exam is the college's, the certificate the issuer's",
    paths.indexOf("10 by industry certification (assessed by " + ASE + ")") >= 0 && paths.indexOf("1 by credit by exam (assessed by the college)") >= 0
    && paths.indexOf("11 local exhibits") >= 0);
  check("figure 1: it opens on the colleges that list credit", states(a) === "Alpha College");
  const al = item(a, "Alpha College");
  check("state 1: a college that lists credit says so, with units and the course, and its MAP source with a read date",
    al.getAttribute("data-state") === "credit" && /3 units: AUTO 54 \(3 hours in Brakes\)\./.test(txt(al))
    && /Source: MAP's articulations, read Nov 12, 2026\./.test(txt(al))
    && al.querySelector('a[href*="Exhibit=MAPICI-ASE5-1-001"]') && txt(al.querySelector("a")) === "See it in MAP");
  const fig = a.d.querySelector('button.cas-fig[data-show="likely"]');
  check("figure 2: the figure word carries its count", txt(fig) === "Likely match: 2");
  fig.click();
  check("figure 3: it opens the colleges it counts, strongest first", states(a) === "Gamma College,Beta College" && fig.getAttribute("aria-pressed") === "true");
  const ga = item(a, "Gamma College"), be = item(a, "Beta College");
  check("state 2: CPL-AI's tier 1 reads Strong, with its reason and source",
    ga.querySelector(".cas-level").getAttribute("data-level") === "strong"
    && /CPL-AI rated AUTO 9 \(Brakes II\) against ASE Certification A5: Brakes: 7 of 8 skill areas matched, strong evidence\./.test(txt(ga))
    && /CPL-AI's ratings, read Nov 7, 2026/.test(txt(ga)));
  check("state 3: the same common course is one identity signal, Partial, above CPL-AI's Limited; both reasons show",
    be.querySelector(".cas-level").getAttribute("data-level") === "partial" && be.querySelectorAll("[data-reason]").length === 2
    && /Teaches AT 110, in the same common course/.test(txt(be)) && /limited evidence/.test(txt(be)));
  show(a, "all");
  check("state 4: all colleges run lists credit, then likely by level, then no answer yet", states(a) === "Alpha College,Gamma College,Beta College,Delta College");
  check("state 5: Delta's credit under the colleges' standards title does not show under the ASE title", item(a, "Delta College").getAttribute("data-state") === "none");

  // ── (5) the stamp, the ask and the gaps ──
  const sec = txt(a.d.querySelector(".cas")), gaps = txt(a.d.querySelector(".cas-gaps"));
  check("words 1: a best-effort stamp with read dates, and faculty decide", /^Best effort\./.test(sec) && /faculty decide whether to award credit/.test(sec));
  check("words 2: it never says credit is awarded", !/\bawarded\b|you (will )?(get|receive) credit/i.test(sec));
  check("words 3 ⭐: Request CPL Review is linked nowhere, and named as a gap",
    !Array.from(a.d.querySelectorAll("a")).some((x) => /Request CPL Review/i.test(txt(x))) && /Request CPL Review is not linked: only MAP holds which colleges have it on/.test(gaps));
  check("words 4: the gaps are counted from what was read", /1 of 2 ASE certifications have no CPL-AI rating/.test(gaps) && /1 of 2 listed credits have no MAP exhibit page found/.test(gaps));
  check("words 5: no glyph in the section", !/[←-⇿☀-➿\u{1F300}-\u{1FAFF}✔✖▶▼]/u.test(sec));
  check("no write: every read is a GET", a.calls.every((c) => c[1] === "GET"));
  check("the credit files are read only once an ASE row is open", o.calls.filter((c) => c[0] === "kb/exhibits_adoption.json").length <= 1
    && a.calls.filter((c) => c[0] === "kb/exhibits_adoption.json").length === 1);

  // ── (1) an address naming the retired title ──
  const r = load("#commons/ase/" + encodeURIComponent(OLD));
  await r.M.boot(); await settle();
  check("rename 1 ⭐: an address naming a retired title opens its live title", open(r) === BUNDLE);
  check("rename 2 ⭐: the credit stored under the old key shows under the live title", states(r) === "Gamma College");
  check("rename 3: the view reports, and the address carries, the live title", reported(r) === at(BUNDLE) && r.w.location.hash === "#" + at(BUNDLE));

  // a later visit, another credential
  r.w.history.replaceState(null, "", "#" + at(A5));
  r.w.dispatchEvent(new r.w.CustomEvent("cpl-tab-activated", { detail: { tab: "commons" } }));
  await settle();
  check("link 4: a later visit on another credential's address opens it", open(r) === A5 && r.d.querySelector(".ccol-find").value === A5);
  r.d.querySelector("#ccol-tab-exhibits").click(); await settle();
  check("link 5: another list's address carries no leftover words", reported(r) === "commons/lists/exhibits");

  const u = load("#commons/ase/" + encodeURIComponent("Not A Cert"));
  await u.M.boot(); await settle();
  check("link 6: an unknown title shows as the words searched for, with no row open", u.d.querySelector(".ccol-find").value === "Not A Cert" && !u.d.querySelector(".cas"));

  // ── (6) a failed read ──
  const f = load("#commons/lists/credentials", ["kb/exhibits_related.json"]);
  await f.M.boot(); await settle();
  check("failure 1 ⭐: without the reference the catalog still lists, and the page says what is missing",
    listed(f).length === 2 && /The ASE titles could not be read\. Reload to try again\./.test(txt(f.d.querySelector(".ccol-err"))));
  const g = load("#" + at(A5), ["kb/exhibits_adoption.json"]);
  await g.M.boot(); await settle();
  check("failure 2: without the credit file the open row says so", /Each college's credit could not be read/.test(txt(g.d.querySelector("[data-ase]"))));

  const failed = results.filter((x) => !x[1]);
  results.forEach((x) => console.log((x[1] ? "PASS " : "FAIL ") + x[0]));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
