#!/usr/bin/env node
/* cc_link_map.js: where every click in College Collections (CC) leads (Sam, 2026-12-25: every clickable path leads to a live
 * COBI view, never an old view or a dead end).
 *
 * Generated from the code, with no hand list of links. Two parts:
 *   cc    CC itself, walked in jsdom over the committed files: every list, filter, card number, AI Assist desk, job, prompt,
 *         a sample of rows' panels, and the Collect bar's tabs with a sample of each kind of link they hold. Each address found is then opened through the real router (tabs.js, commons.js), and the
 *         lists page says what it made of it.
 *   cobi  the published pages' own code and status files: every in-site address they name, by file, so step 7 knows each
 *         place that still names an old one. Its old and dead counts are a ceiling that only falls.
 *
 * Classes: live_cc (a list, filter or job of CC) · live_cobi (another COBI view or page) · redirect (the router rewrites it,
 * and it lands on a live view) · old (it lands on a view that has a new home in commons_addresses.js) · dead (no such tab,
 * list, filter, job, page or bot) · outside (another site; counted by host, never opened).
 *
 * Usage:  node scripts/cc_link_map.js [--check] [--root DIR]     writes kb/status/cc_link_map.json; --check only reports.
 */
const fs = require("fs");
const path = require("path");
const HERE = path.resolve(__dirname, "..");
const SITE = "https://cpl-initiative.github.io/cpl-project-tracker/";
const OUT = "kb/status/cc_link_map.json";
const RETIRED = ["canonical-subj4", "cr-reference", "unified-courses", "knowledge-base", "collect"];   /* tabs with no nav button that tabs.js still answers */
const ROWS = 3;   /* rows whose panel is opened on each list, and links of one kind taken from each tab of the Collect bar */

function read(root, f) { return fs.readFileSync(path.join(root, f), "utf8"); }
function navTabs(root) {
  const out = [];
  (read(root, "index.html").match(/<button\b[^>]*class="[^"]*\bcpl-tab\b[^"]*"[^>]*>/g) || []).forEach((b) => { const m = /data-tab="([a-z0-9-]+)"/.exec(b); if (m && out.indexOf(m[1]) < 0) out.push(m[1]); });
  return out;
}
async function settle(n) { for (let i = 0; i < (n || 30); i++) await new Promise((r) => setTimeout(r, 0)); }

/* A COBI page with the real router. files: "all" serves the committed files and loads scripts; otherwise nothing loads, and
   the window only routes. */
function page(root, files) {
  const { JSDOM } = require("jsdom");
  const tabs = navTabs(root);
  const dom = new JSDOM('<!doctype html><html><head></head><body><nav class="cpl-tabs">' + tabs.map((t) => '<button class="cpl-tab" data-tab="' + t + '">' + t + "</button>").join("") + "</nav>" +
    tabs.map((t) => '<div class="cpl-tab-pane" data-tab="' + t + '" id="tab-' + t + '">' + (t === "commons" ? '<div class="main-container"><div id="commons-root">Loading</div></div>' : "") + "</div>").join("") + "</body></html>",
    { url: "https://example.org/index.html#dashboard", runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = { cpl_team_pass: "link-map" }, wrote = [], copied = [];
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  Object.defineProperty(w.navigator, "clipboard", { value: { writeText: (t) => { copied.push(String(t)); return Promise.resolve(); } }, configurable: true });
  w.Element.prototype.scrollIntoView = function () {};
  w.scrollTo = function () {};
  w.fetch = function (url) {
    const no = (s) => Promise.resolve({ ok: false, status: s, headers: { get: () => null }, json: () => Promise.reject(new Error(String(s))), text: () => Promise.resolve("") });
    if (!files || (/^https?:/.test(url) && !/^https:\/\/example\.org\//.test(url))) return no(503);
    const p = path.join(root, String(url).replace(/^https:\/\/example\.org\//, "").split("?")[0].split("#")[0]);
    const built = p === path.join(root, "kb/status/commons_filters.json");   /* the Pages deploy builds it, so no checkout holds it */
    if (!built && (!p.startsWith(root + path.sep) || !fs.existsSync(p) || !fs.statSync(p).isFile())) return no(404);
    const s = built ? filters(root) : fs.readFileSync(p, "utf8");
    return Promise.resolve({ ok: true, status: 200, headers: { get: () => null }, text: () => Promise.resolve(s), json: () => new Promise((r) => r(JSON.parse(s))) });
  };
  const run = (f) => { const t = w.document.createElement("script"); t.textContent = read(root, f); w.document.body.appendChild(t); };
  ["pushState", "replaceState"].forEach((k) => { const was = w.history[k]; w.history[k] = function (a, b, u) { if (u && String(u).indexOf("#") >= 0) wrote.push("#" + String(u).split("#")[1]); return was.apply(this, arguments); }; });
  run("commons_addresses.js"); run("tabs.js");
  w.CPL_TABS.loadScript = function (src, name, cb) {
    if (name && w[name]) return cb();
    if (files && fs.existsSync(path.join(root, src))) { run(src); return cb(); }
  };
  if (files) { run("team_phrase.js"); run("commons_progress.js"); }   /* both are on the page before commons.js draws */
  run("commons.js");
  return { w, d: w.document, tabs, wrote, copied };
}
function go(P, hash) { P.w.history.replaceState(null, "", hash); P.w.dispatchEvent(new P.w.Event("hashchange")); }

/* The router only: where an in-site address ends up, before any view draws. */
function router(root) {
  const P = page(root, null), known = P.tabs.concat(RETIRED);
  return function (hash) {
    const first = hash.replace(/^#/, "").split("/")[0];
    if (known.indexOf(first) < 0) return { dead: true };
    go(P, "#dashboard"); go(P, hash);
    return { dead: false, tab: P.w.CPL_TABS.current(), lands: String(P.w.location.hash || "") };
  };
}
/* CC's own addresses: #commons, a list, and what opens over the lists (the Collect bar, a course's hand-over panel). */
const isCC = (h) => /^#commons(\/?$|\/(lists|bar|course)(\/|$))/.test(h);
/* Two links of one kind differ only by what they name. */
const kindOf = (to) => {
  const p = to.split("/");
  if (to.charAt(0) !== "#") return /^[a-z]+:/i.test(to) ? p.slice(0, 3).join("/") : to;
  return p.slice(0, p[0] === "#commons" && p[1] !== "course" ? 3 : 2).join("/") + " " + p.length;
};

function classer(root, listsPage) {
  const A = require(path.join(HERE, "commons_addresses.js")), route = router(root), started = settle(6), kept = {};
  const bots = (JSON.parse(read(root, "kb/reference/cobi_area_bots.json")).bots || []).map((b) => b.id);
  /* What CC makes of one of its own addresses: a list, filter or job that exists, or words that find something. */
  async function list(hash) {
    const over = /^#commons\/(bar|course)\/([^/]+)/.exec(hash), L = listsPage && listsPage.w.CPL_CANONICAL_LISTS;
    const parts = over ? [] : hash.replace(/^#commons(\/(lists|bar|course))?\/?/, "").split("/").filter(Boolean);   /* code that adds a tab or a course's key names only the start */
    if (!L || !L.opened) return !parts.length || (L ? L.LISTS : []).indexOf(parts[0]) >= 0 ? "live_cc" : "dead";
    if (parts[0] === "procedures" && !listsPage.w.CPL_COMMONS_HOW) listsPage.w.eval(read(root, "commons_how.js"));   /* the page reads it on the press */
    if (parts[0] === "slides") [["commons_how.js", "CPL_COMMONS_HOW"], ["commons_deck.js", "CPL_COMMONS_DECK"]].forEach((f) => { if (!listsPage.w[f[1]]) listsPage.w.eval(read(root, f[0])); });
    go(listsPage, "#dashboard"); go(listsPage, hash); await settle(6);
    if (over) {   /* it opens over the lists: the bar shows the tab it names, or the panel is up */
      await settle(40);
      const tab = listsPage.d.querySelector('#cmn-over [role="tab"][aria-selected="true"]');
      if (over[1] === "course") return listsPage.d.getElementById("cho-panel-h") ? "live_cc" : "dead";
      return tab && tab.id === "cmf-cview-tab-" + over[2] ? "live_cc" : "dead";
    }
    const o = L.opened();
    if (parts[0] === "assist") return o.desk === "assist" ? "live_cc" : "dead";
    if (parts[0] === "procedures") { const v = listsPage.d.querySelector("#commons-how #how-v-" + (parts[1] || "flow")); return v && !v.hidden ? "live_cc" : "dead"; }   /* the two drawings, each at its address */
    if (parts[0] === "slides") { await settle(10); const k = listsPage.d.getElementById("commons-deck"); return k && (/^\d+$/.test(parts[1] || "") || k.getAttribute("data-slide") === (parts[1] || "cover")) ? "live_cc" : "dead"; }   /* each slide at its address; a number is an older link */
    if (parts[0] === "job") return o.onList && (o.job === parts[1] || /^\d+$/.test(parts[1])) ? "live_cc" : "dead";   /* the page finds the job's list */
    if (parts[0] && o.list !== parts[0]) return "dead";
    if (parts[1] === "job") return o.job === parts[2] && o.onList ? "live_cc" : "dead";
    const drawn = () => !!listsPage.d.querySelector(".ccol-table tbody tr"), exact = o.filter.indexOf("/") > 0;   /* under/ARTS and at/cerritos/MATH name a value too, and a value nobody has draws nothing */
    if (exact && o.filter === parts.slice(1).map(decodeURIComponent).join("/")) { for (let i = 0; i < 10 && !drawn(); i++) await settle(20); return drawn() ? "live_cc" : "dead"; }
    if (parts[1] && o.filter !== parts[1] && !(o.words && drawn())) return "dead";
    return "live_cc";
  }
  return async function (to) {
    await started;   /* the router listens only once its page has loaded */
    if (kept[to]) return kept[to];
    let h = to, out;
    if (h.indexOf(SITE) === 0) h = h.slice(SITE.length) || "#dashboard";
    if (/^grokbot:/.test(h)) out = { cls: bots.some((id) => h.indexOf(id) > 0) ? "live_cobi" : "dead" };
    else if (/^[a-z][a-z0-9+.-]*:/i.test(h) || /^\/\//.test(h)) out = { cls: "outside" };
    else if (h.charAt(0) !== "#") out = { cls: fs.existsSync(path.join(root, h.split(/[?#]/)[0])) ? "live_cobi" : "dead" };
    else {
      const r = route(h);
      if (r.dead) out = { cls: "dead" };
      else if (A.waits(r.lands)) out = { cls: "parity_pending", home: A.home(r.lands), waits: A.waits(r.lands) };
      else if (A.home(r.lands)) out = { cls: "old", home: A.home(r.lands) };
      else if (isCC(r.lands)) out = { cls: await list(r.lands) };
      else out = { cls: "live_cobi" };
      if (r.lands && r.lands !== h) { out.lands = r.lands; if (/^live/.test(out.cls)) out.cls = "redirect"; }
    }
    return (kept[to] = out);
  };
}

const BAR = ["colleges", "catalogs", "programs", "outlines", "sources", "more"];
/* Every address CC shows or writes, with where it was seen. */
async function walkCC(P) {
  const seen = {}, states = [], bare = [], w = P.w, d = P.d, $$ = (s) => Array.from(d.querySelectorAll(s));
  const add = (to, where) => { if (!to || to === "#") return; const x = seen[to] || (seen[to] = { n: 0, from: {} }); x.n += 1; x.from[where] = true; };
  const place = (a) => a.closest("#cmn-over") ? "the Collect bar" : a.closest(".ccol-keys") ? "a card's numbers" : a.closest("#ccol-ai") ? "AI Assist" : a.closest(".ccol-table") ? "a list's rows" : a.closest(".ccol-side") ? "a row's panel" : "the page";
  const prompts = (t) => (String(t).match(/https:\/\/cpl-initiative\.github\.io\/cpl-project-tracker\/[^\s),;]*/g) || []).forEach((u) => add(u.replace(/\.$/, ""), "a prompt"));
  const collect = (name) => { states.push(name); $$("#commons-root a[href]").forEach((a) => add(a.getAttribute("href"), place(a))); $$("#ccol-ai-prompt, #ccol-ai textarea").forEach((e) => prompts(e.value || e.textContent));
    /* A prompt goes to a bot: where Copy prompt shows, the bot that takes it is beside it (Sam, 2026-12-25). */
    if ($$("#commons-root button").some((b) => b.textContent.trim() === "Copy prompt" && !b.parentNode.querySelector("a[data-bot]"))) bare.push(name); };
  const press = async (b) => { b.click(); await settle(4); };
  go(P, "#commons"); await settle(60);
  const L = w.CPL_CANONICAL_LISTS;
  if (!L) throw new Error("College Collections did not open");
  for (const b of $$('[data-keys][aria-expanded="false"]')) if (b.isConnected && b.getAttribute("aria-expanded") === "false") await press(b);
  collect("the cards");
  for (const tab of L.LISTS) {
    go(P, "#commons/lists/" + tab); await settle(40); collect(tab);
    /* Each CPL type of the Exhibits list opens too, so all its addresses stand here whichever rows the list draws first. */
    const kinds = () => $$('#commons-root [role=group][aria-label="CPL type"] button');
    for (let i = 0; i < kinds().length; i++) { await press(kinds()[i]); await settle(20); collect(tab + ", " + kinds()[i].textContent.replace(/ \(.*/, "")); }
    if (kinds().length) { go(P, "#commons/lists/" + tab); await settle(20); }
    for (let i = 0; i < ROWS; i++) { const b = $$(".ccol-table tbody tr").map((r) => r.querySelector("td button")).filter(Boolean)[i]; if (!b) break; await press(b); collect(tab + ", row " + (i + 1)); }
    const word = (t) => $$(".ccol-side button").find((b) => b.textContent.trim() === t), round = word("AI Assist");
    if (round) { await press(round); await settle(60); collect(tab + ", a round"); if (word("Back to Curate")) await press(word("Back to Curate")); }
    const open = d.querySelector("#ccol-ai-open");
    if (open) {
      await press(open); collect(tab + ", AI Assist");
      const copy = d.querySelector("#ccol-ai-copy"); if (copy) await press(copy);
      const shut = d.querySelector("#ccol-desk-close"); if (shut) await press(shut);
    }
  }
  /* The whole desk: every list, every job and number shown, and the prompt that names them all. */
  if (d.querySelector("#ccol-ai-open")) {
    await press(d.querySelector("#ccol-ai-open"));
    const all = d.querySelector("#ccol-ai-scope"); if (all) { all.value = ""; all.dispatchEvent(new w.Event("change", { bubbles: true })); await settle(4); }
    if (d.querySelector("#ccol-ai-all")) await press(d.querySelector("#ccol-ai-all"));
    /* COBI's own jobs and the settled and parked groups are closed until a person opens them. */
    for (const id of ["#ccol-ai-cobi-b", "#ccol-ai-park-b"]) if (d.querySelector(id)) await press(d.querySelector(id));
    collect("AI Assist, all lists");
    if (d.querySelector("#ccol-ai-copy")) await press(d.querySelector("#ccol-ai-copy"));
  }
  /* The Collect bar, tab by tab. A tab lists thousands of courses and sources, so ROWS links of each kind are taken. */
  for (const tab of BAR) {
    go(P, "#commons/bar/" + tab); await settle(80);
    if (!d.querySelector("#cmn-over #cmf-cview")) throw new Error("The Collect bar did not open on " + tab);
    states.push("Collect bar, " + tab);
    const kinds = {};
    $$("#cmn-over a[href]").forEach((a) => { const to = a.getAttribute("href"), k = kindOf(to); kinds[k] = (kinds[k] || 0) + 1; if (kinds[k] <= ROWS) add(to, place(a)); });
  }
  go(P, "#commons"); await settle(20);
  /* Every job: its page, and its prompt. */
  const jobs = JSON.parse(await (await w.fetch("kb/status/priority_items.json")).text()).items, J = w.CPL_COMMONS_JOBS;
  for (const it of J ? jobs : []) {
    go(P, J.address(it.id)); await settle(20); add(J.address(it.id), "AI Assist"); collect("job " + it.id);
    const b = d.querySelector('[data-prompt="' + it.id + '"]'); if (b) { await press(b); collect("job " + it.id + ", its prompt"); }
  }
  P.copied.forEach(prompts);
  P.wrote.filter(isCC).forEach((h) => add(h, "an address the page writes"));
  return { seen, states, bare };
}

/* The in-site addresses the published code names, by file. CC's own files are walked above, so they are left out here. */
const CC_FILES = /^(commons_canonical_lists|commons_jobs|commons_addresses|commons_assist|commons_save|commons_eta_clock|commons_how)\.js$/;
function scanCobi(root, tabs) {
  const known = tabs.concat(RETIRED), files = read(root, ".github/pages_allowlist.txt").split("\n").map((l) => (/^publish (\S+\.(?:js|html))$/.exec(l) || [])[1]).filter(Boolean)
    .concat(["index.html", "kb/status/commons.json", "kb/status/priority_items.json"]).filter((f, i, a) => a.indexOf(f) === i && f !== "CPL_Dashboard.html" && !/\*/.test(f) && !CC_FILES.test(f));
  const out = {}; let n = 0;
  const add = (to, f) => { const x = out[to] || (out[to] = {}); x[f] = (x[f] || 0) + 1; };
  files.forEach((f) => {
    const p = path.join(root, f);
    if (!fs.existsSync(p) || fs.statSync(p).size > 3e6) return;   /* a data file, not a page's code */
    const s = fs.readFileSync(p, "utf8").replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " "); n += 1;
    const re = /["'`(]#([a-z][a-z0-9-]*)((?:\/[A-Za-z0-9%._-]*)*)/g, nav = /\bnavigate\(\s*["']([a-z0-9-]+)["'](?:\s*,\s*["']([^"']+)["'])?/g;
    const site = /cpl-initiative\.github\.io\/cpl-project-tracker\/(?:index\.html)?#([a-z][a-z0-9-]*)((?:\/[A-Za-z0-9%._-]*)*)/g;
    let m;
    while ((m = re.exec(s))) if (known.indexOf(m[1]) >= 0) add("#" + m[1] + m[2], f);
    while ((m = nav.exec(s))) add("#" + m[1] + (m[2] ? "/" + m[2] : ""), f);
    while ((m = site.exec(s))) add("#" + m[1] + m[2], f);
  });
  return { files: n, out };
}

async function build(opts) {
  const root = path.resolve((opts && opts.root) || HERE), P = page(root, "all");
  const walk = await walkCC(P), cls = classer(root, P), cc = [], hosts = {}, count = () => ({ live_cc: 0, live_cobi: 0, redirect: 0, parity_pending: 0, old: 0, dead: 0 });
  const nCC = Object.assign(count(), { outside: 0 }), nCobi = count(), nData = count(), cobi = [];
  for (const to of Object.keys(walk.seen).sort()) {
    const c = await cls(to), x = walk.seen[to];
    nCC[c.cls] += 1;
    if (c.cls === "outside") { const h = (/^[a-z]+:\/\/([^/]+)/i.exec(to) || [0, to.split(":")[0]])[1]; hosts[h] = (hosts[h] || 0) + 1; continue; }
    cc.push(Object.assign({ to: to, class: c.cls }, c.lands ? { lands: c.lands } : {}, c.home ? { home: c.home } : {}, { from: Object.keys(x.from).sort() }));
  }
  const S = (opts && opts.ccOnly) ? { files: 0, out: {} } : scanCobi(root, P.tabs);
  for (const to of Object.keys(S.out).sort()) {
    const c = await cls(to), files = S.out[to], n = Object.keys(files).reduce((t, f) => t + files[f], 0);
    Object.keys(files).forEach((f) => { (/\.json$/.test(f) ? nData : nCobi)[c.cls] += files[f]; });
    if (/^(parity_pending|old|dead)$/.test(c.cls)) cobi.push(Object.assign({ to: to, class: c.cls, n: n }, c.home ? { home: c.home } : {}, c.waits ? { waits: c.waits } : {}, { files: files }));
  }
  P.w.close();
  return { about: "Where every click in College Collections leads, written by scripts/cc_link_map.js from the code and the committed files. cc: the view itself, by address, with zero old and zero dead (tests/cc_link_map.test.js). cobi: mentions of an in-site address in the other published pages' code, and beside them those in two status files main rebuilds; only the parity_pending, old and dead ones are listed. parity_pending: an old address that still opens its old view, because the work done there has no place in College Collections yet; waits names what replaces it. The code's counts are a ceiling that only falls until step 7 of docs/plans/college_collections_plan.md takes them to zero.",
    cc: { states_opened: walk.states.length, rounds_opened: walk.states.filter((n) => /, a round$/.test(n)).length, copy_prompt_without_bot: walk.bare, addresses: nCC, outside_hosts: hosts, targets: cc }, cobi: { files_read: S.files, mentions: nCobi, in_status_files: nData, targets: cobi } };
}
const FILTERS = {};
function filters(root) { return FILTERS[root] = FILTERS[root] || require("child_process").execFileSync("python3", ["kb/_build_commons_filters.py", "--out", "-"], { cwd: root, encoding: "utf8", maxBuffer: 64e6 }); }

module.exports = { build, page, router, classer, scanCobi, walkCC, go, settle, OUT };

if (require.main === module) {
  const at = process.argv.indexOf("--root"), root = at > 0 ? process.argv[at + 1] : HERE, t0 = Date.now();
  build({ root: root }).then((m) => {
    const s = JSON.stringify(m, null, 1) + "\n";
    if (process.argv.indexOf("--check") < 0) fs.writeFileSync(path.join(path.resolve(root), OUT), s);
    console.log("CC: " + JSON.stringify(m.cc.addresses) + " in " + m.cc.states_opened + " states; the rest of COBI: " + JSON.stringify(m.cobi.mentions) + " in " + m.cobi.files_read + " files; " + Math.round((Date.now() - t0) / 1000) + " s");
    m.cc.targets.filter((x) => /^(parity_pending|old|dead)$/.test(x.class)).forEach((x) => console.log("  " + x.class + " " + x.to + " (" + x.from.join(", ") + ")"));
    process.exit(m.cc.addresses.parity_pending || m.cc.addresses.old || m.cc.addresses.dead ? 1 : 0);
  }).catch((e) => { console.error(e); process.exit(2); });
}
