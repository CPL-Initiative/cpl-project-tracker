// The CPL Commons follows the data (S755; Sam, 2026-11-29, relayed by COBIx: "every Commons surface, College Data
// Collection included, follows the data without needing a checkpoint").
//
// WHAT THIS GUARDS: a figure the front page draws drifts from the committed file that holds it.
//   (1) ⭐ the Credentials card's counts are kb/status/commons.json's credential_list (built daily from
//       credential_reference_data.js), and none is typed into commons_front.js;
//   (2) the membership gap, the CTID count, the no-subject week and the catalog years read their files;
//   (3) ⭐ the SLO and objective growth and pace are the last 7 days of kb/status/commons_history.json's outcomes,
//       worked here by the same rule; no hand-typed snapshot sets a date;
//   (4) ⭐ the Los Angeles district's outline line renders from its record in kb/status/cdc_integrations.json, the
//       retired "district request" never renders, and with the record gone the line goes with it;
//   (5) the daily build rebuilds and stages the CDC integrations file, and no Commons front file reads the
//       checkpoint-only run log kb/status/subjects.json.
//
// Run from repo root: `npm test` (or `node tests/commons_follow_data.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
function txt(el) { return (el && el.textContent || "").replace(/\s+/g, " ").trim(); }

const PROGRESS = fs.readFileSync("commons_progress.js", "utf8");
const COMMONS = fs.readFileSync("commons.js", "utf8");
const SRC = fs.readFileSync("commons_front.js", "utf8");
const PRG = fs.readFileSync("commons_program_records.js", "utf8");
const J = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const STATUS = J("kb/status/commons.json"), HIST = J("kb/status/commons_history.json"), INTEG = J("kb/status/cdc_integrations.json");
const DATA = J("kb/status/commons_data.json");
const FILES = {
  "kb/status/commons.json": STATUS,
  "kb/status/program-requirements.json": J("kb/status/program-requirements.json"),
  "kb/status/commons_data.json": DATA,
  "kb/reference/industry_credential_skills.json": J("kb/reference/industry_credential_skills.json"),
  "kb/status/commons_history.json": HIST,
  "kb/status/cdc_integrations.json": INTEG
};

function load(files) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="tab-commons"><div id="commons-root">Loading</div></div></body></html>',
    { url: "https://example.org/index.html#commons", runScripts: "dangerously" });
  const w = dom.window, o = {};
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v); }, removeItem: (k) => { delete o[k]; } }, configurable: true });
  w.fetch = function (url) {
    const hit = files[String(url)];
    if (!hit) return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(hit))) });
  };
  [PROGRESS, PRG, SRC, COMMONS].forEach((s) => { const t = w.document.createElement("script"); t.textContent = s; w.document.body.appendChild(t); });
  return { w, d: w.document, M: w.CPL_COMMONS, F: w.CPL_COMMONS_FRONT };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 30; i++) await tick(); }
const fmt = (n) => Number(n).toLocaleString("en-US");
const dnum = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 86400000;
const monthDay = (n) => new Date(n * 86400000).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

(async function () {
  const x = load(FILES);
  await x.M.boot(); await settle();
  const d = x.d, page = txt(d.querySelector(".cmf"));
  /* Colleges and catalogs and Courses data moved to the Collect bar's Catalogs and Outlines tabs (Sam, 2026-12-02). */
  const card = (k) => txt(k === "colleges" ? d.getElementById("cmf-cbar-catalogs") : k === "courses-data" ? d.getElementById("cmf-cbar-outlines") : d.querySelector('.cmf-card[data-key="' + k + '"]'));

  // (1) the Credentials card
  const CL = STATUS.credential_list;
  check("(1) the status file carries the credential list, read without an error", CL && !CL.error && CL.of > 0 && CL.credit > 0);
  check("(1) ⭐ the Credentials card shows the file's counts", card("credentials").indexOf(fmt(CL.credit) + " of " + fmt(CL.of)) >= 0 &&
    card("credentials").indexOf(fmt(CL.one) + " at one college, " + fmt(CL.two5) + " at 2–5, " + fmt(CL.six10) + " at 6–10 and " + fmt(CL.eleven) + " at 11 or more (max " + CL.max + ")") >= 0 &&
    card("credentials").indexOf(fmt(CL.lines) + " articulation lines") >= 0);
  check("(1) no credential, membership, CTID, snapshot or catalog figure is typed into the page's source",
    !/credentials:\s*\{\s*of:|missingMembership:\s*\d|ctid:\s*\d|sloSnap|noSubjectWas:\s*\{|evergreen:/.test(SRC));

  // (2) the membership gap, the CTID count, the no-subject week, the catalog years
  check("(2) the membership gap is the status file's", STATUS.membership && card("courses").indexOf(fmt(STATUS.membership.missing) + " cards are missing from the published list") >= 0);
  const ctid = STATUS.building.filter((b) => b.key === "credentials")[0].facts.with_ctid;
  check("(2) the CTID count is the credential catalog's", typeof ctid === "number" && page.indexOf(fmt(ctid) + " of ") >= 0 && /catalog rows have a Credential Engine ID/.test(page));
  const ns = Object.keys(HIST.days).sort(), last = dnum(ns[ns.length - 1]);
  let was = null;
  ns.forEach((day) => { const r = HIST.days[day], k = Object.keys(r).filter((q) => q.indexOf("exhibit|#exhibits/list/nosubj|") === 0)[0]; if (k && dnum(day) <= last - 7) was = [r[k], dnum(day)]; });
  check("(2) the no-subject week reads the history", was && card("exhibit").indexOf("That list was " + fmt(was[0]) + " on " + monthDay(was[1])) >= 0);
  const years = DATA.colleges.map((c) => c.catalog_year).filter(Boolean).sort(), newest = years[years.length - 1];
  const old = DATA.colleges.filter((c) => c.catalog_year && c.catalog_year < newest);
  check("(2) the catalog re-read line reads the colleges' catalog years", old.length ? old.every((c) => card("colleges").indexOf(c.name + "’s saved catalog read") >= 0)
    : card("colleges").indexOf("Every saved catalog read is from the " + newest.replace("-", "–") + " catalog.") >= 0 && !/Evergreen Valley College’s saved catalog/.test(card("colleges")));

  // (3) the SLO and objective pace
  const O = HIST.outcomes, od = Object.keys(O).sort(), oN = {};
  od.forEach((day) => { oN[dnum(day)] = O[day]; });
  const oLast = dnum(od[od.length - 1]), back = (n) => { for (let k = n; k >= n - 7; k--) if (oN[k]) return k; return null; };
  const d7 = back(oLast - 7);
  check("(3) ⭐ SLO and objective growth are the history's last 7 days", d7 != null &&
    card("courses-data").indexOf("SLOs grew by " + fmt(oN[oLast][0] - oN[d7][0]) + " from " + monthDay(d7) + " to " + monthDay(oLast)) >= 0 &&
    card("courses-data").indexOf("Objectives grew by " + fmt(oN[oLast][1] - oN[d7][1]) + " from " + monthDay(d7)) >= 0);
  const R = x.w.CPL_PROGRAM_RECORDS.outcomes(HIST);
  check("(3) the shared pace rule reads the same window", R && R.sloPace.fromN === d7 && R.sloPace.pace === (oN[oLast][0] - oN[d7][0]) / (oLast - d7));

  // (4) the Los Angeles district line
  const la = INTEG.integrations.filter((i) => i.id === "laccd_outline_library")[0];
  check("(4) the registry holds the Los Angeles district's outline library with its address and status (live: pull request 3985 loaded it)",
    la && la.status === "live" && la.url === "https://portalapi-laccd.elumenapp.com/public/courses" && la.colleges === 9);
  check("(4) ⭐ its words render on the Courses data and Interconnectivity cards, and the district request never does",
    card("courses-data").indexOf(la.page) >= 0 && card("interconnect").indexOf(la.page) >= 0 && !/district request/.test(page) && !/district request/.test(SRC));
  check("(4) the Interconnectivity card links the district's public library", !!d.querySelector('.cmf-card[data-key="interconnect"] a[href="' + la.url + '"]'));
  const y = load(Object.assign({}, FILES, { "kb/status/cdc_integrations.json": { integrations: [] } }));
  await y.M.boot(); await settle();
  check("(4) without the record the line goes with it, and the page still draws", txt(y.d.querySelector("#cmf-h")) === "CPL Commons" &&
    !/Los Angeles district/.test(txt(y.d.querySelector(".cmf"))));

  // (5) the daily build and the checkpoint-only run log
  const BUILD = fs.readFileSync("scripts/daily_build.sh", "utf8"), WF = fs.readFileSync(".github/workflows/daily-dashboard.yml", "utf8");
  /* The CDC integrations file is built from kb/cdc_integrations.json, which changes only by commit; check_generated
     (the last step before every push) fails a PR that leaves it behind, so no daily rebuild is needed. The builder
     also writes under docs/, which the daily build must never write (tests/apply_concurrency_test.py). */
  const CG = fs.readFileSync("scripts/check_generated.sh", "utf8");
  check("(5) every PR keeps the CDC integrations file current, and the daily build leaves it alone",
    /_build_cdc_sharing\.py[^\n]*--check/.test(CG) && !/_build_cdc_sharing\.py/.test(BUILD));
  check("(5) no Commons front file reads the checkpoint-only kb/status/subjects.json",
    ["commons_front.js", "commons_subjects.js", "commons_eta_clock.js"].every((f) => !/status\/subjects\.json/.test(fs.readFileSync(f, "utf8"))));

  const fails = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "  ok   " : "  FAIL ") + r[0]));
  console.log("\n" + (results.length - fails.length) + "/" + results.length + " checks passed");
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
