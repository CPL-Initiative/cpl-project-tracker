// Every Priority List row and every Collect hunt row renders with an owner and a recheck date (S764; Sam, 2026-12-02,
// 3:31 AM PT, relayed by COBIx: "We don't want any rules that cause sources to go silent or dormant or on hold and then
// forgotten"). The rows Sam saw signed out with neither: Sources COBI cannot read, Course outlines (COR): no source
// found yet, Colleges whose course outlines are stuck.
//
// WHAT THIS GUARDS (each line names the mutation that turns it red):
//   (1) jobItems gives every job, whichever branch adds it, an owner and a dated recheck. Red when the forEach in
//       jobItems stops setting it.owner or it.recheck, or a new job key reaches the list with neither;
//   (2) the named rows: hunts, cor and stuck are COBI's; a curation row is Sam's; the hunts job takes the soonest
//       future recheck of its rows. Red when JOB_OWNER loses one of them or huntsOf stops computing `next`;
//   (3) the Priority List, rendered from the committed files, draws "Owner: ... · recheck <date>" on every row. Red
//       when drawJobs drops the cmf-job-o line;
//   (4) the Collect hunt view draws an owner and a recheck date on every committed hunt row, and a failed-recheck
//       route where a row has one. Red when commons_hunts.js drops either, or a row in the file has no recheck;
//   (5) no Priority List or hunt row renders the owner "Sky" (internal; COBIx approved "COBI" for pages, S764). Red when
//       who() in commons_hunts.js or the guard in jobOwner is removed;
//   (6) each blocked-program row shows the blocked-host count and the no-page-found count, each with its source, and
//       the note that they reconcile once COBIx's CSV is committed. Red when commons_hunts.js stops drawing r.counts.
// Run from repo root: node tests/priority_owner_recheck.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, got) { results.push([name, !!cond, got]); }
function txt(e) { return (e && e.textContent || "").replace(/\s+/g, " ").trim(); }
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_jobs.js", "commons_front.js", "commons_subjects.js", "commons.js"].map((f) => fs.readFileSync(f, "utf8"));

function load(hash) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html" + (hash || "#commons"), runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {}; w.CPL_COMMONS_FRONT_PAGE = true;
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  Object.defineProperty(w, "innerWidth", { value: 1000, configurable: true, writable: true });
  w.Element.prototype.scrollIntoView = function () {};
  w.HTMLCanvasElement.prototype.getContext = function () { return null; };
  // Signed out (what Sam saw): every committed file the page asks for, read from disk; anything live is unreachable.
  w.fetch = function (url) {
    const p = String(url).split("?")[0].replace(/^\.?\//, "");
    if (!/^https?:/.test(p) && fs.existsSync(p) && fs.statSync(p).isFile()) {
      const body = fs.readFileSync(p, "utf8");
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(body)), text: () => Promise.resolve(body) });
    }
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")), text: () => Promise.resolve("") });
  };
  SCRIPTS.forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS, F: () => w.CPL_COMMONS_FRONT };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 40; i++) await tick(); }

(async function () {
  // (1) (2) a model that fires every branch of jobItems.
  const x = load("#commons");
  const F = x.F();
  const M = {
    cdc: { catalogs: { stuck: 2, stuckList: [{ name: "A College" }] }, outlines: { stuck: 4, stuckList: [{ name: "A" }, { name: "B" }, { name: "C" }, { name: "D" }] },
      top: { n: 3, key: "x", what: "a fix" } },
    colleges: { cor: { none: 22, signin: [{ college: "P College", system: "CourseLeaf CIM", access: "sign_in" }] } }, programs: { unread: 5, active: 10, complete: 3, gap: 1 },
    localTitles: { untitled: 3, notInCatalog: 1, notRead: 1 }, exhibits: { noSubject: 600 }, building: { industry: 10, skillsCreds: 4 },
    heldCodes: { held: 5, codes: 2, first: { code: "X", college: "Y College" } },
    hunts: { rows: 218, frees: 10, due: 86, first: { college: "A College", reason: "a reason" }, next: "2999-01-03" },
    doubtN: 2, doubtFile: ["a"], heldLive: { open: 3, first: "T" }, doubtRuled: 0, doubtIds: {}
  };
  const N = { outline: { courses: 2, colleges: [{ college: "C College", still_taught: [{ course: "X 1" }] }] }, term: { wanted: ["Fall 2024"] } };
  const items = F.jobItems(M, N, { decisions: { open: [{ title: "A call?" }] } });
  const keys = items.map((it) => it.key);
  check("(1) the model fires the named rows and the others", ["hunts", "cor", "stuck", "held", "nosubj", "exhibit", "signin", "decision-0"].every((k) => keys.includes(k)), keys);
  check("(1) ⭐ every job names an owner and a dated recheck", items.length > 10 && items.every((it) => it.owner && DATE.test(it.recheck || "")),
    items.filter((it) => !it.owner || !DATE.test(it.recheck || "")).map((it) => it.key));
  const by = Object.fromEntries(items.map((it) => [it.key, it]));
  /* The shared recheck is computed, never typed (COBIx's audit, Dec 15; S812): the first Monday after the data day. */
  const RC = F.jobRecheck(M), isMon = new Date(RC + "T00:00:00Z").getUTCDay() === 1;
  check("(2) ⭐ Sources COBI cannot read, COR no source found yet and the stuck outlines are COBI's, rechecked on the computed Monday or their rows' own date",
    isMon && by.hunts.owner === "COBI" && by.cor.owner === "COBI" && by.stuck.owner === "COBI" && by.cor.recheck === RC && by.stuck.recheck === RC
      && by.hunts.recheck === "2999-01-03", [by.hunts, by.cor, by.stuck].map((it) => it.owner + " " + it.recheck));
  check("(2) a curation row is the CPL curator's, a role and never a name", ["held", "nosubj", "exhibit", "titles", "doubt", "decision-0"].every((k) => by[k] && /^CPL curator$/.test(by[k].owner)));

  // (3) the Priority List rendered from the committed files.
  await x.M.boot(); await settle();
  const lis = Array.from(x.d.querySelectorAll("#cmf-jobs-list > li"));
  check("(3) the Priority List renders rows from the committed files", lis.length > 0, lis.length);
  check("(3) ⭐ every rendered row shows its owner and recheck date", lis.length && lis.every((li) => {
    const o = li.querySelector(".cmf-job-o");
    return o && o.getAttribute("data-owner") && DATE.test(o.getAttribute("data-recheck") || "") && /^Owner: .+ · recheck \d{4}-\d{2}-\d{2}$/.test(txt(o));
  }), lis.map((li) => li.getAttribute("data-job") + ": " + txt(li.querySelector(".cmf-job-o"))).slice(0, 4));
  const hj = x.d.querySelector('#cmf-jobs-list > li[data-job="hunts"]');
  check("(3) the Sources COBI cannot read row names COBI as its owner", !hj || /^Owner: COBI · recheck /.test(txt(hj.querySelector(".cmf-job-o"))), hj && txt(hj));

  // (4) the hunt view over the committed file.
  const HD = JSON.parse(fs.readFileSync("kb/status/collect_hunts.json", "utf8"));
  const d = new JSDOM('<!doctype html><html><head></head><body></body></html>', { runScripts: "outside-only" });
  d.window.eval(fs.readFileSync("commons_hunts.js", "utf8"));
  const H = d.window.CPL_COLLECT_HUNTS;
  await H.ext.ready(() => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(HD) }));
  const trs = Array.from(H.ext.view("hunts").querySelectorAll("tbody tr"));
  check("(4) one table row per committed hunt row", trs.length === HD.rows.length, [trs.length, HD.rows.length]);
  check("(4) ⭐ every hunt row draws an owner and a dated recheck", trs.every((tr) => /Owner: \S/.test(txt(tr.querySelector("th")))
    && /\d{4}-\d{2}-\d{2}/.test(txt(tr.querySelector('td[data-label="Recheck"]')))), trs.filter((tr) => !/\d{4}-\d{2}-\d{2}/.test(txt(tr.querySelector('td[data-label="Recheck"]')))).length);
  const fails = trs.filter((tr) => /blocked_site/.test(tr.getAttribute("data-kind") || ""));
  check("(4) the blocked outline and program rows say where a failed recheck goes", fails.length >= 9
    && fails.every((tr) => /If the recheck fails: a hand fetch in (?:the CPL curator|Sam)'s Collect lightning round\./   /* an open page names no person; the committed file reads the older words until main rebuilds it */
      .test(txt(tr))), fails.length);

  // (5) "Sky" is internal: no rendered owner says it (COBIx approved "COBI" for pages, S764).
  check("(5) ⭐ no Priority List row renders the owner Sky", lis.length && !lis.some((li) => /\bSky\b/.test(txt(li.querySelector(".cmf-job-o")))));
  check("(5) a Priority List owner that says Sky renders COBI", (function () {
    const it = F.jobItems({ cdc: { catalogs: { stuck: 1, stuckList: [{ name: "A" }] }, outlines: { stuck: 0 } }, colleges: {}, programs: {} },
      { outline: null, term: { wanted: [] } }, {});
    return it.every((j) => !/\bSky\b/.test(j.owner));
  })());
  check("(5) ⭐ no hunt row renders the owner Sky, folded seeds included", trs.every((tr) => !/Owner: [^.;]*\bSky\b/.test(txt(tr))),
    trs.filter((tr) => /Owner: [^.;]*\bSky\b/.test(txt(tr))).map((tr) => tr.getAttribute("data-hunt")));
  const skyFile = { totals: { rows: 1, frees: 1 }, rows: [{ key: "k|A", kind: "outline_read_fault", college: "A College", source: "s", reason: "r", found_on: "2026-12-01",
    recheck_on: "2026-12-02", frees: { n: 1, what: "courses" }, owner: "Sky (reader fix)", pillar: "Build", examples: [],
    also: [{ key: "x", source: "s2", reason: "r2", owner: "Sky, as Sam's delegate", recheck_on: "2026-12-09" }] }] };
  const d2 = new JSDOM('<!doctype html><html><head></head><body></body></html>', { runScripts: "outside-only" });
  d2.window.eval(fs.readFileSync("commons_hunts.js", "utf8"));
  const H2 = d2.window.CPL_COLLECT_HUNTS;
  await H2.ext.ready(() => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(skyFile) }));
  const skyRow = H2.ext.view("hunts").querySelector("tbody tr");
  check("(5) a file row whose owner says Sky renders COBI, and so does its folded seed",
    /Owner: COBI \(reader fix\)/.test(txt(skyRow)) && /Owner: COBI, as Sam's delegate/.test(txt(skyRow)) && !/\bSky\b/.test(txt(skyRow)), txt(skyRow));
  // (6) the three blocked-program rows show both counts, each beside its source (COBI's once main has rebuilt the file, 2026-12-26).
  const progRows = Array.from(H.ext.view("hunts").querySelectorAll('tbody tr[data-kind="programs_blocked_site"]'));
  check("(6) ⭐ each blocked-program row shows both counts with their sources and the reconcile note", progRows.length === 3 && progRows.every((tr) => {
    const c = Array.from(tr.querySelectorAll(".hunt-count")).map(txt);
    return c.length === 2 && /^Programs on a blocked host: \d+ \(COBIx?'s item 1 CSV/.test(c[0]) && /^Active programs with no page found: \d+ \(Active programs with no page found in kb\/program_requirements_college\//.test(c[1])
      && /reconcile once item1_sort_20261202\.csv is committed/.test(txt(tr.querySelector(".hunt-count-note")));
  }), progRows.map((tr) => Array.from(tr.querySelectorAll(".hunt-count")).map(txt)));

  let pass = 0;
  results.forEach(([n, ok, got]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "  got: " + JSON.stringify(got))); if (ok) pass++; });
  console.log("\n" + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
