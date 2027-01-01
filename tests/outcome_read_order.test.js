// Which rows of course_outcomes are a course's current ones (outcome_read_order.js). The newer read wins by its date, never by
// the run number's size (Sam, 2026-11-30 1:55 PM PT, relayed by COBIx: r-cor-read-ranking-newer-read-wins-sam-2026-11-30). One
// wave files 14-digit runs and the tracker 11-digit ones, so a page that kept the rows of the largest read_run would show an
// older read over a later one.
//
// WHAT THIS GUARDS:
//   (A) the rule: date first, the run number on a tie, a row with no date last, each kind on its own, a printed list once;
//   (B) ⭐ the pages and the builders agree: kb/_outcome_read_order.py row_rank and the helper sort the same rows the same way;
//   (C) ⭐ every page that picks a course's current outcomes asks the helper, and none keeps a copy of the rule;
//   (D) each page loads the helper, and the site publishes it.
//
// Run from repo root: `npm test` (or `node tests/outcome_read_order.test.js`).
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const ROOT = path.join(__dirname, ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const O = require("../outcome_read_order.js");
const GROK = 20261130120000, TRACKER = 46520468806;
const results = [];
function check(name, ok, why) { results.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "\n     " + JSON.stringify(why).slice(0, 600))); }

/* ── (A) the rule ── */
const run = (rows) => O.newestRun(rows);
check("(A) ⭐ a later 11-digit read beats an earlier 14-digit one", run([
  { read_run: GROK, loaded_at: "2026-11-30T20:00:00+00:00" }, { read_run: TRACKER, loaded_at: "2026-12-02T09:00:00.5+00:00" }]) === TRACKER);
check("(A) ⭐ a later 14-digit read beats an earlier 11-digit one", run([
  { read_run: String(TRACKER), loaded_at: "2026-11-20T09:00:00+00:00" }, { read_run: String(GROK), loaded_at: "2026-11-30T20:00:00+00:00" }]) === GROK);
check("(A) the run number breaks a tie, and no rows give 0", run([{ read_run: 2 }, { read_run: 3 }]) === 3 && run([]) === 0 && run(null) === 0);
const mixed = [
  { kind: "slo", fingerprint: "old", read_run: GROK, loaded_at: "2026-11-30T20:00:00Z" },
  { kind: "slo", fingerprint: "new", read_run: TRACKER, loaded_at: "2026-12-02T09:00:00Z" },
  { fingerprint: "new", read_run: TRACKER, loaded_at: "2026-12-02T09:00:00Z" },
  { kind: "slo", fingerprint: "second", read_run: String(TRACKER), loaded_at: "2026-12-02T09:00:00Z" },
  { kind: "objective", fingerprint: "new", read_run: GROK, loaded_at: "2026-11-30T20:00:00Z" }];
const now = O.current(mixed).map((r) => (r.kind || "slo") + ":" + r.fingerprint);
check("(A) ⭐ each kind keeps its own newest read, a list printed twice stands once, and the order given stays", now.join() === "slo:new,slo:second,objective:new", now);
const bare = O.current([{ read_run: 1, outcomes: ["Weld."] }, { read_run: 1, outcomes: ["Cut."] }, { read_run: 1, outcomes: ["Cut."] }]);
check("(A) rows with no fingerprint are told apart by their words", bare.length === 2, bare);

/* ── (B) the builders' rule over the same rows ── */
const DATES = ["2026-11-30T20:00:00+00:00", "2026-11-30T20:00:00Z", "2026-11-30T12:00:00-08:00", "2026-12-02T09:00:00.5+00:00", "2026-12-02T09:00:00.500001+00:00",
  "2026-12-02T09:00:00.500002+00:00", "2026-11-18T10:32:55.65956+00:00", "2026-11-18T10:32:55.659561+00:00", "2026-12-02 09:00:00+00:00", "2026-12-02T09:00:00", "2026-12-02", null, "", "no date"];
const RUNS = [GROK, TRACKER, String(TRACKER), 3, null, "not a run"];
const rows = [].concat(...DATES.map((loaded_at) => RUNS.map((read_run) => ({ loaded_at, read_run }))));
const py = JSON.parse(execFileSync("python3", ["-c", [
  "import json, sys", "sys.path.insert(0, 'kb')", "from _outcome_read_order import newest_runs, row_rank",
  "rows = json.load(sys.stdin)", "ranks = [row_rank(r) for r in rows]", "places = {k: i for i, k in enumerate(sorted(set(ranks)))}",
  "groups = [rows[i:i + 7] for i in range(0, len(rows), 5)]",
  "print(json.dumps([[places[k] for k in ranks], [newest_runs(g, lambda r: 1)[1] for g in groups]]))"].join("\n")],
{ cwd: ROOT, input: JSON.stringify(rows), encoding: "utf8" }));
const odd = [];
rows.forEach((a, i) => rows.forEach((b, j) => { if (Math.sign(O.compare(a, b)) !== Math.sign(py[0][i] - py[0][j])) odd.push([a, b]); }));
check("(B) ⭐ both rules put every pair of " + rows.length + " rows in the same order", new Set(py[0]).size > 20 && !odd.length, [odd.length, odd.slice(0, 3)]);
const picks = [];
for (let i = 0; i < rows.length; i += 5) picks.push(O.newestRun(rows.slice(i, i + 7)));
check("(B) ⭐ both rules name the same newest run in every group", picks.join() === py[1].join(), [picks, py[1]]);

/* ── (C) one place for the rule ── */
const PAGES = ["cpl_pathways.js", "commons_data.js", "program_requirements.js", "coci_lookup.js", "library/adopt/evidence.js", "commons_canonical_lists.js"];
const jsIn = (d) => fs.readdirSync(path.join(ROOT, d)).filter((f) => /\.js$/.test(f) && !/(?<!^commons)_data\.js$|^(coci_lookup_desc_|unified_courses)/.test(f)).map((f) => path.join(d, f));
const asks = [].concat(jsIn(""), jsIn("library"), jsIn("library/adopt"), jsIn("sierra")).filter((f) => /course_outcomes\?select/.test(read(f)) && /read_run/.test(read(f)));
check("(C) the pages that read a course's outcomes by date are these six", asks.slice().sort().join() === PAGES.slice().sort().join(), asks);
PAGES.forEach((f) => {
  const src = read(f);
  check("(C) ⭐ " + f + " asks the helper and ranks no read itself", /CPL_OUTCOME_ORDER\.current\(/.test(src) && !/newestReadRun|Math\.max\([^)]*read_run|order=read_run|read_run\)? *(===|!==|>|<)|\[0\]\.read_run/.test(src));
});

/* ── (D) loaded and published ── */
[["index.html", "", "outcome_read_order.js"], ["CPL_Dashboard.html", "", "outcome_read_order.js"],
  ["library/adopt/index.html", "adopt.js", "../../outcome_read_order.js"], ["library/adopt/evidence/index.html", "evidence.js", "../../../outcome_read_order.js"]].forEach(([f, then, src]) => {
  const page = read(f), at = page.indexOf('<script src="' + src + '"></script>'), after = then ? page.search(new RegExp('<script src="[./]*' + then.replace(".", "\\."))) : at + 1;
  check("(D) " + f + " loads it" + (then ? " ahead of " + then : ""), at > 0 && after > at && fs.existsSync(path.join(ROOT, path.dirname(f), src)), [at, after]);
});
check("(D) the site publishes it", /^publish outcome_read_order\.js$/m.test(read(".github/pages_allowlist.txt")));

const bad = results.filter((x) => !x).length;
console.log("outcome_read_order.test.js: " + (results.length - bad) + "/" + results.length + " checks passed");
process.exit(bad ? 1 : 0);
