// The Exhibits tab's old List and its side panel are gone, and every address they ever had still leads somewhere (Commons
// retirement, item 12, part 4; ruled by Sam on 2026-12-26: find and replace, Edit on any row, the download and Combinations
// waiting are kept in College Collections, everything else goes with the old list).
//
// WHAT THIS GUARDS:
//   (A) ⭐ each address the old List could write goes through the router to its new home, and that home opens: the page reads the
//       list, the filter, the round or the one title it was sent to. A filter College Collections does not hold would be read as
//       words for Find, and an unknown job as none: that is what a dead end looks like here.
//   (B) ⭐ the old view stays gone: the tab's module draws three views, loads no list engine and reads none of the files only the List
//       read, writes no row the List wrote, and an old address that reaches it anyway opens Rules.
//   (C) ⭐ no published page or file sends anyone to an address the tab gave up, outside the table that forwards them and the
//       history kept under two of them.
//
// Run from repo root: `npm test` (or `node tests/old_exhibits_list_gone.test.js`).
"use strict";
const fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
process.chdir(path.join(__dirname, ".."));
const A = require("../commons_addresses.js");
const results = [], check = (n, ok, why) => results.push([n, !!ok, why]);
const read = (f) => fs.readFileSync(f, "utf8"), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const txt = (e) => (e ? e.textContent : "").replace(/\s+/g, " ").trim();

/* The router alone, as a cold visit: the table, then tabs.js. */
function land(hash) {
  const tabs = ["dashboard", "commons", "exhibits"], w = new JSDOM("<!doctype html><html><body><nav class=\"cpl-tabs\">" + tabs.map((t) => '<button class="cpl-tab" data-tab="' + t + '">' + t + "</button>").join("") + "</nav>"
    + tabs.map((t) => '<div class="cpl-tab-pane" data-tab="' + t + '"></div>').join("") + "</body></html>", { url: "https://example.org/index.html" + hash, runScripts: "outside-only" }).window;
  w.scrollTo = () => {}; w.requestAnimationFrame = (f) => f();
  w.eval(read("commons_addresses.js")); w.eval(read("tabs.js"));
  w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  const got = String(w.location.hash);
  w.close();
  return got;
}

/* College Collections on the committed files, with four exhibit titles standing in for the reference. */
const row = (ut, issuer) => ({ ut, issuer, trainer: null, cpl_types: ["Industry Certification"], raw_variants: [{ r: ut, c: 1 }] });
const TITLES = [row("Food Handler", "ServSafe"), row("AC/DC Systems", null), row("Guitar 1", null), row("100% Juice Safety", null)];
function mount() {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="commons-root"></div></body></html>', { url: "https://example.org/index.html#commons/lists/exhibits", runScripts: "dangerously" }), w = dom.window;
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k === "cpl_team_pass" ? "phrase" : null), setItem: () => {}, removeItem: () => {} }, configurable: true });
  const s = { email: "reviewer@example.org", access_token: "t" };
  w.CPL_SESSION = { get: () => s, isFresh: () => true, ensureFresh: () => Promise.resolve(s), authHeaders: (x) => Object.assign({ apikey: "k" }, x || {}) };
  w.CPL_TABS = { loadScript: (src, name, done) => { if (src === "credential_reference_data.js") w.CPL_CREDENTIAL_REFERENCE = { unified_titles: TITLES }; setTimeout(done, 5); } };
  const answer = (ok, body) => Promise.resolve({ ok, status: ok ? 200 : 404, headers: { get: () => null }, text: () => Promise.resolve(body), json: () => Promise.resolve(JSON.parse(body)) });
  w.fetch = (url) => {
    const f = decodeURIComponent(String(url)).replace(/^https?:\/\/[^/]+/, "").replace(/^\//, "").split("?")[0];
    if (/supabase\.co/.test(String(url))) return answer(true, "[]");
    return fs.existsSync(f) ? answer(true, read(f)) : answer(false, "");
  };
  ["team_phrase.js", "issuer_resolution.js", "commons_jobs.js", "commons_save.js", "commons_canonical_lists.js"].forEach((f) => { const e = w.document.createElement("script"); e.textContent = read(f); w.document.body.appendChild(e); });
  return w;
}

/* Every filter the old List had, in its order, with what College Collections must have opened. A word that was no filter is a title. */
const X = "#commons/lists/exhibits";
const FILTERS = { unreviewed: "open", low: "low", flagged: "flagged", mine: "", selected: "", bare: "nocredit", spacing: "spacing", changed: "", suggested: "", outcomes: "", waiting: "waiting", statewide: "statewide", local: "", left: "",
  noissuer: "noagency", noagency: "noagency" };
const WANT = [["#exhibits/list", X, { filter: "" }], ["#exhibits/credentials", X, { filter: "" }]];
Object.keys(FILTERS).forEach((k) => WANT.push(["#exhibits/list/" + k, X + (FILTERS[k] ? "/" + FILTERS[k] : ""), { filter: FILTERS[k] }]));
WANT.push(["#exhibits/list/nosubj", X + "/job/nosubj", { job: "nosubj" }]);
[["Food Handler", "Food%20Handler"], ["AC/DC Systems", "AC%2FDC%20Systems"], ["AC/DC Systems", "AC/DC%20Systems"], ["100% Juice Safety", "100%25%20Juice%20Safety"]].forEach((t) =>
  WANT.push(["#exhibits/list/" + t[1], X + "/job/title/" + t[1], { job: "title", title: t[0] }]));

(async function () {
  // ── (A) every old address, through the router and onto the page ──
  const w = mount(), L = () => w.CPL_CANONICAL_LISTS, root = w.document.getElementById("commons-root");
  const until = async (fn) => { for (let i = 0; i < 400 && !fn(); i++) await sleep(15); return fn(); };
  for (const [old, home, want] of WANT) {
    const at = land(old);
    check("(A) ⭐ " + old + " goes to " + home, at === home && A.lands(old) === home, at);
    /* The page is handed what follows #commons/lists/, each part decoded, as commons.js hands it (arrive, showLists). */
    const rest = at.replace("#commons/lists/", "").split("/").map((p) => { try { return decodeURIComponent(p); } catch (e) { return p; } }).join("/");
    w.location.hash = at;
    await L().boot(root, rest);
    const o = L().opened(), got = JSON.stringify(o);
    if (want.job) {
      /* The editor starts on the title's name, or on its issuing agency when it has none, so either box says it is open. */
      const held = await until(() => (want.title ? txt(w.document.getElementById("ccol-round")).indexOf("Item 1 of 1 for " + want.title + ".") >= 0 && !!w.document.querySelector("#ccol-round-name, #ccol-round-line-0") : !!w.document.getElementById("ccol-job-line")));
      check("(A) ⭐ " + old + " opens " + (want.title ? "the title editor on " + want.title : "the round it names"), o.list === "exhibits" && o.job === want.job && o.onList && !o.words && held, got + " " + txt(w.document.getElementById("ccol-round")).slice(0, 160));
    } else {
      const rows = want.filter ? true : await until(() => w.document.querySelectorAll(".ccol-table tbody tr").length > 0);
      check("(A) ⭐ " + old + " opens " + (want.filter ? "the filter " + want.filter : "the whole list, with its rows"), o.list === "exhibits" && o.filter === want.filter && !o.job && !o.words && rows, got);
    }
  }
  check("(A) ⭐ the List's CPL-AI filter goes to the CPL-AI recommendations, which stay on the tab", land("#exhibits/list/cplai") === "#exhibits/cpl-ai", land("#exhibits/list/cplai"));

  // ── (B) the old view stays gone ──
  const src = read("exhibits.js"), code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/[^\n]*/g, "$1");
  const views = (code.match(/var VIEWS = \{([^}]*)\}/) || [])[1] || "";
  check("(B) ⭐ the tab's module draws three views", (views.match(/[\w-]+"?\s*:/g) || []).map((v) => v.replace(/["\s:]/g, "")).join() === "rules,requests,cpl-ai", views);
  const loaded = ["commons_list.js", "commons_page.js", "credential_reference_data.js", "exhibits_adoption", "exhibits_review_courses", "exhibits_ai_sort", "exhibits_related", "exhibit_slo_neighbors", "exhibits_side_by_side", "exhibit_left_map",
    "exhibits_reanalysis", "exhibit_join", "credential_review_overlay"].filter((f) => code.indexOf(f) >= 0);
  check("(B) ⭐ it loads no list engine and none of the files only the List read", !loaded.length, loaded.join(", "));
  const wrote = ["_UNCLASSIFIED::", "_CREDENTIAL_REVIEW::", "_LEFT_MAP::", "_EXHIBIT_REANALYSIS::", "unified_title", "issuing_agency", "training_sites", "training_agency", "list_flag", "exhibit_group", "cpl_type_group"].filter((f) => code.indexOf(f) >= 0);
  check("(B) ⭐ it writes no row the List wrote: a title, its issuer and its training sites are saved in College Collections", !wrote.length, wrote.join(", "));
  check("(B) no side panel or list is left in it", !/exh-l-|exh-pn-|openCredential|renderList|sidePanel|listState/.test(code), (code.match(/exh-l-\w+|exh-pn-\w+|openCredential|renderList|sidePanel|listState/) || [""])[0]);
  const e = new JSDOM('<!doctype html><html><head></head><body><div id="exhibits-root"></div></body></html>', { url: "https://example.org/#exhibits/list/left", runScripts: "dangerously" }).window;
  e.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
  e.CPL_SESSION = { ensureFresh: () => Promise.resolve(null), authHeaders: () => ({}) };
  const s = e.document.createElement("script"); s.textContent = src; e.document.body.appendChild(s);
  await e.CPL_EXHIBITS.boot();
  const now = txt(e.document.querySelector('.exh-views [aria-current="page"]')), words = Array.from(e.document.querySelectorAll(".exh-views > *")).map(txt);
  check("(B) ⭐ an old address that reaches the tab anyway opens Rules, and the views row offers no List", /^Rules/.test(now) && !words.some((x) => /^List\b/.test(x)), now + " | " + words.join(" | "));
  e.close();

  // ── (C) nothing published sends anyone to an address the tab gave up ──
  /* An address as one string, or as the tab and view the MAP team's queue builds one from. */
  const OLD = "(?:list|credentials|queue|progress|held|conflict|another-look|renamed|rename-batch)";
  const gone = new RegExp("(?:[#\"'`(]|&quot;)exhibits/" + OLD + "(?=[/\"'`)?&\\s<]|$)|tab:\\s*[\"']exhibits[\"'],\\s*view:\\s*[\"']" + OLD + "[/\"']");
  const files = [], walk = (p) => { if (fs.statSync(p).isDirectory()) fs.readdirSync(p).forEach((f) => walk(path.join(p, f))); else if (/\.(js|mjs|html|json|css|md)$/.test(p)) files.push(p); };
  read(".github/pages_allowlist.txt").split("\n").filter((l) => /^publish /.test(l)).map((l) => l.split(/\s+/)[1]).filter((p) => fs.existsSync(p)).forEach(walk);
  const kept = ["commons_addresses.js", path.join("kb", "status", "commons_history.json")], sends = [];
  files.filter((f) => kept.indexOf(f) < 0).forEach((f) => {
    let t = fs.readFileSync(f, "latin1");
    if (!gone.test(t)) return;
    if (/\.(js|mjs|html)$/.test(f)) t = t.replace(/<!--[\s\S]*?-->/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/[^\n]*/g, "$1");   /* what a comment remembers sends no one anywhere */
    const hit = gone.exec(t);
    if (hit) sends.push(f + ": " + t.slice(Math.max(0, hit.index - 40), hit.index + 60).replace(/\s+/g, " "));
  });
  check("(C) the published files were read (" + files.length + " of them)", files.length > 300 && files.indexOf("exhibits.js") >= 0 && files.indexOf("index.html") >= 0, files.length);
  check("(C) ⭐ none of them sends anyone to an address the tab gave up", !sends.length, sends.slice(0, 5).join("\n     "));

  let pass = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok || why == null || why === "" ? "" : "\n     " + why)); if (ok) pass++; });
  console.log("\n" + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
