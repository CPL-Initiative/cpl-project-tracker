// #4478 (Sam, 2026-12-09, 5:31 PM PT): the Colleges and catalogs card's third question and the jobs behind it.
//
// WHAT THIS GUARDS, over the committed files (no network):
//   (A1) the Priority List carries one job for each field still to collect (objectives, SLOs, program outcomes), its number the
//        catalog_coverage's missing items (needed less collected), COBI's, with a recheck date of its own, so the largest gap
//        has a row (Sam, 2026-12-31; it was one job of four fields);
//   (A2) the old "stuck" job is "Colleges with no course outlines loaded"; its count is every college with nothing loaded
//        (the live outcomes' nothing-loaded test), and its shares, by who holds each, add up to it (Sam, 2026-12-31);
//   (A3) outlineState calls a college with nothing loaded stuck when the builder's slo_next says no read can run, and
//        in progress when one can;
//   (A4) the plain words: "Catalog websites pre-checked" (never "Scouted for a wave") and "Colleges with every Active
//        program collected" (never "Catalogs read in full") on the card goals, and no typed 713 anywhere;
//   (A5) a college the live census names with no gap reads 0 left (Columbia, Evergreen Valley, Palo Verde).
// Run from repo root: node tests/commons_collect_gaps_4478.test.js
const fs = require("fs");
const { execFileSync } = require("child_process");
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const results = [];
const check = (name, ok, why) => results.push([name, !!ok, why]);
/* The Commons data is built on main (scripts/check_generated.sh: a PR never commits it), so until main rebuilds after this
   change the committed file lacks the new fields. The builder's own output, written to a temp folder, stands for it
   here; the Priority List checks run once the committed file carries the split. */
const tmp = fs.mkdtempSync(require("os").tmpdir() + "/c4478-");
execFileSync("python3", ["kb/_build_commons_data_status.py", "--quiet", "--out", tmp + "/commons_data.json", "--programs-out", tmp + "/programs"], { stdio: "ignore" });
const D = J(tmp + "/commons_data.json"), cv = D.catalog_coverage.statewide;
const COMMITTED = J("kb/status/commons_data.json"), ON_MAIN = !!(COMMITTED.catalog_coverage && COMMITTED.catalog_coverage.statewide && COMMITTED.catalog_coverage.statewide.split);
const PI = !ON_MAIN ? { items: [] } : JSON.parse(execFileSync("node", ["scripts/build_priority_items.js", "--stdout"], { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] }));
const job = (k) => PI.items.filter((x) => x.id === k)[0];

const FIELD = { objectives: "Course objectives still to collect", slos: "Course SLOs still to collect", plos: "Program outcomes still to collect" }, KEYS = Object.keys(FIELD);
check("(A0) the builder files the split and the set-aside", !!cv.split && cv.split.catalog.needed + cv.split.outlines.needed === cv.needed && cv.set_aside >= 0, cv.split);
/* The job is built from the committed file (scripts/build_priority_items.js reads kb/status/commons_data.json, which
   main rebuilds), so its oracle is that file's own block, not this tree's fresh build: a PR that changes a counting
   rule (the tail set aside, Sam, 2026-12-13) moves the fresh build before main rebuilds the committed file. */
const cvc = ON_MAIN ? COMMITTED.catalog_coverage.statewide : cv;
const f = cvc.fields, left = (k) => f[k].needed - f[k].collected, fmt = (n) => n.toLocaleString("en-US");
if (ON_MAIN) KEYS.filter((k) => left(k) > 0).forEach((k) => {
  const x = job(k);
  check("(A1) " + k + ": its job is there, COBI's, with a recheck of its own", !!x && x.name === FIELD[k] && x.owner === "COBI" && /^(cobi|college)$/.test(x.waits_on) && /^\d{4}-\d\d-\d\d$/.test(x.recheck), x && [x.name, x.owner, x.waits_on, x.recheck]);
  check("(A1) " + k + ": its number is the missing items statewide, and its metric what is done of what is needed", x && x.n === left(k) && x.metric.indexOf(fmt(f[k].collected) + " of " + fmt(f[k].needed)) === 0, x && [x.n, left(k), x.metric]);
});
if (ON_MAIN) check("(A1) no job pools the fields any more", !job("catalogdata"));

const st = job("stuck");
const L = D.live.colleges;
const nothing = D.colleges.filter((c) => { const r = L[String(c.id)], o = r && r.outcomes; return !!r && !(o && (o.slo_courses_on_active || o.objective_courses_on_active)); });
const stParts = st ? st.parts.reduce((a, p) => a + p.n, 0) : 0;
if (ON_MAIN) check("(A2) the stuck job is renamed; its count is every college with nothing loaded, and its shares add up to it", !!st && st.name === "Colleges with no course outlines loaded" && st.n === nothing.length && stParts === st.n, st && [st.name, st.n, stParts, nothing.length]);

/* (A3) outlineState over a one-college fixture, through the page's own file. */
const { JSDOM } = require("jsdom");
const w = new JSDOM("<!doctype html><body></body>", { runScripts: "outside-only", url: "https://example.org/" }).window;
w.CPL_PROGRAM_RECORDS = {};
w.eval(fs.readFileSync("commons_data.js", "utf8"));
const X = w.CPL_COMMONS_DATA;
const M = { live: { basis: "live", state: "read", colleges: { "1": { outcomes: { slo_courses_on_active: 0, objective_courses_on_active: 0 }, program_courses: { active_courses: 10 } } } }, colleges: [] };
const base = { id: 1, name: "A College", slug: "a" };
const state = (c) => X.outlineState ? X.outlineState(M, c) : null;
if (X.outlineState) {
  check("(A3) nothing loaded and no read can run: stuck", state(Object.assign({}, base, { slo_next: { state: "skip", runnable: false, why: "the census found no course outline system" } })) === "stuck");
  check("(A3) nothing loaded and a read can run: in progress", state(Object.assign({}, base, { slo_next: { state: "read", runnable: true } })) === "progress");
  check("(A3) no scheduler row: in progress, as before", state(Object.assign({}, base)) === "progress");
} else check("(A3) commons_data.js exports outlineState", false);

const goals = fs.readFileSync("kb/reference/commons_card_goals.json", "utf8"), data = fs.readFileSync("commons_data.js", "utf8"), front = fs.readFileSync("commons_front.js", "utf8");
check("(A4) the goal reads Colleges with every offered program collected", /Colleges with every offered program collected/.test(goals) && !/Catalogs read in full/.test(goals));
check("(A4) Catalog websites pre-checked, never Scouted for a wave", /Catalog websites pre-checked/.test(data) && !/Scouted for a wave/.test(data + front));
check("(A4) no typed 713 and no COCI_ONLY constant", !/\b713\b/.test(front + data) && !/COCI_ONLY/.test(fs.readFileSync("commons_program_records.js", "utf8") + front));
const zero = D.colleges.filter((c) => c.census_gap === 0).map((c) => c.name);
check("(A5) Columbia, Evergreen Valley and Palo Verde read 0 left on the live census", ["Columbia College", "Evergreen Valley College", "Palo Verde College"].every((n) => zero.indexOf(n) >= 0), zero);

fs.rmSync(tmp, { recursive: true, force: true });
let bad = 0;
results.forEach(([n, ok, why]) => { if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + n + (ok || why == null ? "" : "  -- " + JSON.stringify(why).slice(0, 300))); });
console.log("\n" + (results.length - bad) + "/" + results.length + " checks passed");
process.exit(bad ? 1 : 0);
