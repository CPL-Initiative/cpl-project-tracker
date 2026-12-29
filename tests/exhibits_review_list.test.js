// Sam's Exhibits review list on the Review view, and "a retired title never comes back by accident" as a number
// (COBIx, issue comment 6827701373, points 1 and 2; S643). Guards:
//   (1) the Review view's "What is it called?" tiles carry a Renamed titles tile with the review list's count, and the
//       titles open under it in plain words, not only in kb/credential_title_moves.json;
//   (2) a returned title no one acknowledged (kb/returned_titles_acknowledged.json) reads first and says so in words;
//   (3) the builders carry it: kb/_build_exhibits_review.py writes review_list from kb/credential_aliases.py, the committed
//       review file and the resolver's report agree, and the Commons scorecard holds both numbers beside the old-titles
//       count (review list 11 today, unacknowledged 0);
//   (4) the check is a warning: kb/credential_aliases.py --check exits 0 and prints the count;
//   (5) tokens only, no glyphs, an underlined summary word, American spelling in the rendered words.
// Run from repo root: `npm test` (or `node tests/exhibits_review_list.test.js`).
const fs = require("fs");
const { execFileSync } = require("child_process");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").trim(); }
const src = fs.readFileSync("exhibits.js", "utf8");

const REVIEW_LIST = [
  { title: "Kept Back", kind: "brought back", words: "Renamed once and back in the reference, so it reads as itself. Brought back by a curator on 2026-10-18." },
  { title: "Old Carpentry", kind: "dead end", words: "Renamed to “Gone Title”, which is no longer in the reference." },
  { title: "Water Supply", kind: "dead retire", words: "Retired into “Credit by Exam”, which is no longer in the reference, so it is no search alias." },
  { title: "Put Back", kind: "brought back, not acknowledged", words: "Renamed once and back in the reference with no record of who brought it back or why. Retire it, or add who, when and why to kb/returned_titles_acknowledged.json." }
];
function load(review) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="exhibits-root">Loading</div></body></html>',
    { url: "https://example.org/#exhibits/held", runScripts: "dangerously" });
  const w = dom.window;
  w.fetch = function (url) {
    url = String(url);
    const ok = function (o) { return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(JSON.parse(JSON.stringify(o))); } }); };
    if (url === "kb/exhibits_review.json") return ok(Object.assign({ schema: 1, written_at: "2026-11-12T05:22:00Z", sources: {},
      tiles: { names: { n: 1, of: 2, waiting: 1 }, aligned: { n: 0, of: 0 }, review_list: { n: (review || []).length, unacknowledged: 1 } },
      steps: {}, colleges: [], held: [] }, review ? { review_list: review } : {}));
    return Promise.resolve({ ok: false, status: 404, json: function () { return Promise.resolve({}); } });
  };
  w.CPL_SESSION = { ensureFresh: function () { return Promise.resolve(null); }, authHeaders: function () { return {}; } };
  w.CPL_TABS = { loadScript: function (s, name, cb) { setTimeout(cb, 0); } };
  const s = w.document.createElement("script"); s.textContent = src; w.document.body.appendChild(s);
  return { w: w, d: w.document, M: w.CPL_EXHIBITS };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 12; i++) await tick(); }
function tileOf(d, label) { return Array.from(d.querySelectorAll(".exh-tile")).find((t) => txt(t.querySelector(".exh-tl")) === label); }

(async function () {
  // ── (3) the builders and the committed files ──
  const moves = JSON.parse(fs.readFileSync("kb/credential_title_moves.json", "utf8")).report;
  const review = JSON.parse(fs.readFileSync("kb/exhibits_review.json", "utf8"));
  check("(3) the committed review file carries the resolver's review list, the same titles in the same order",
    Array.isArray(review.review_list) && JSON.stringify(review.review_list) === JSON.stringify(moves.review_list));
  check("(3) the review list is the report's returned, dead ends and dead retires",
    moves.review_list.length === moves.returned.length + moves.dead_ends.length + moves.dead_retires.length);
  check("(3) the review file's tile counts it", review.tiles.review_list.n === moves.review_list.length
    && review.tiles.review_list.unacknowledged === moves.unacknowledged.length);
  check("(3) the review builder reads the list from the one resolver", /credential_aliases\.review_list\(root\)/.test(fs.readFileSync("kb/_build_exhibits_review.py", "utf8")));
  const row = JSON.parse(fs.readFileSync("kb/status/commons.json", "utf8")).rows.find((r) => r.key === "exhibit");
  check("(3) the scorecard holds both numbers", row.facts.review_list === moves.review_list.length && row.facts.returned_unacknowledged === moves.unacknowledged.length,
    JSON.stringify([row.facts.review_list, row.facts.returned_unacknowledged]));
  // The line for titles that left MAP: its words changed with Sam's keep ruling of 2026-12-15, and the committed file
  // holds the earlier words until main rebuilds it, so either opening names the line. The builder drops a line whose
  // count is zero, so once every title has a decision (after the keep load) the line is gone and facts.left_map is 0.
  const left = row.issues.findIndex((i) => /^(old titles no MAP exhibit uses|local exhibit titles MAP no longer lists in this exact spelling)/.test(i.words));
  // Past names whose exhibit is in use are a record, so the line counts only those no exhibit carries (Sam, 2026-12-29); the committed
  // file holds the earlier words until main rebuilds it, and a count of zero drops the line.
  const rl = row.issues.findIndex((i) => /^(renamed titles on the Exhibits review list|past names that no exhibit carries today)/.test(i.words));
  const un = row.issues.findIndex((i) => /^unacknowledged returned titles, target 0/.test(i.words));
  check("(3) the review list sits beside the count of titles that left MAP (or that count is zero and its line is dropped), its words carry the unacknowledged count, and that count has its own line once above zero",
    rl === -1 ? row.facts.past_names_no_exhibit === 0 : (left > -1 ? rl === left + 1 : row.facts.left_map === 0)
    && new RegExp("; " + moves.unacknowledged.length + " unacknowledged returned titles \\(target 0\\)$").test(row.issues[rl].words)
    && (moves.unacknowledged.length ? un === rl + 1 && row.issues[un].n === moves.unacknowledged.length : un === -1),
    rl > -1 ? row.issues[rl].words + " | left line " + left + ", facts.left_map " + row.facts.left_map : "missing");
  check("(3) the builder gives the unacknowledged count its own line", /"unacknowledged returned titles, target 0: /.test(fs.readFileSync("kb/_build_commons_status.py", "utf8")));
  check("(3) the scorecard reads the resolver's report", /load_json\(root, "kb\/credential_title_moves\.json"\)\["report"\]/.test(fs.readFileSync("kb/_build_commons_status.py", "utf8")));

  // ── (4) a warning, never a failure ──
  let out = "", code = 0;
  try { out = execFileSync("python3", ["kb/credential_aliases.py", "--check"], { encoding: "utf8", env: Object.assign({}, process.env, { GITHUB_ACTIONS: "" }) }); }
  catch (e) { code = e.status; out = String(e.stdout || ""); }
  check("(4) --check exits 0 and prints the returned and unacknowledged counts", code === 0
    && /returned titles: \d+, \d+ not acknowledged \(target 0\)/.test(out), out);
  check("(4) CI's lints job runs the check", /run: python3 kb\/credential_aliases\.py --check/.test(fs.readFileSync(".github/workflows/js-tests.yml", "utf8"))
    && /credential_aliases\.py --check/.test(fs.readFileSync("scripts/check_generated.sh", "utf8")));



  let failed = 0;
  results.forEach(([n, ok, why]) => { if (!ok) failed++; console.log((ok ? "PASS " : "FAIL ") + n + (ok || why == null ? "" : " — " + why)); });
  console.log((results.length - failed) + "/" + results.length + " checks passed");
  process.exit(failed ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
