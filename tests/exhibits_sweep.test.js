// Another look (Sam, 2026-10-31): "build an audit process as part of the overall procedure to look for
// opportunities to take another look at exhibits that look the same but still have differences and things
// we can fold and correct". kb/_sweep_exhibit_titles.py writes kb/exhibits_sweep.json. These checks pin the pipeline
// around it: both workflows build and commit the file after the fold, CI runs the builder's test, the sync carries the
// two new fields, the fold has its revise lane, Governance names the fields. The cards themselves are worked on the
// Commons Exhibits list (tests/canonical_lists_exhibits.test.js) since the Exhibits Review view retired.
//
// Run from repo root: `npm test` (or `node tests/exhibits_sweep.test.js`).
const fs = require("fs");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
function txt(el) { return (el && el.textContent || "").trim(); }

// ── static: the pipeline around the file ──
// The daily's build commands live in scripts/daily_build.sh, run by its one build step (S641): read in place.
const daily = fs.readFileSync(".github/workflows/daily-dashboard.yml", "utf8").replace("run: bash scripts/daily_build.sh", "run: bash scripts/daily_build.sh\n" + fs.readFileSync("scripts/daily_build.sh", "utf8"));
const proc = fs.readFileSync(".github/workflows/cer-procedures.yml", "utf8");
check("the daily run builds the sweep after the fold and commits it",
  /python3 kb\/_sweep_exhibit_titles\.py/.test(daily) && /git add kb\/exhibits_sweep\.json/.test(daily)
  && daily.indexOf("_fold_unclassified.py --apply-if-safe") < daily.indexOf("_sweep_exhibit_titles.py"));
check("the nightly procedures run rebuilds and commits it", /python3 kb\/_sweep_exhibit_titles\.py/.test(proc) && /kb\/exhibits_sweep\.json/.test(proc));
check("CI runs the sweep builder's test", /python3 tests\/exhibits_sweep_build_test\.py/.test(fs.readFileSync(".github/workflows/js-tests.yml", "utf8")));
const sync = fs.readFileSync("kb/_apply_unclassified_triage.py", "utf8");
check("the overlay sync carries the title replaced and the proposal kept",
  /"unified_title_supersedes"/.test(sync) && /"title_sweep_kept"/.test(sync) && /"sweep_kept": kept/.test(sync));
check("the fold re-points only while the replaced title stands (its revise lane)",
  /REVISE lane/.test(fs.readFileSync("kb/_fold_unclassified.py", "utf8")));
check("the governance map names both new fields", (function () {
  const g = JSON.parse(fs.readFileSync("kb/governance_surface_map.json", "utf8"));
  return g.mapped["field:kb_curation.unified_title_supersedes"] === "DR-07" && g.mapped["field:kb_curation.title_sweep_kept"] === "DR-07";
})());
const list = fs.readFileSync("commons_canonical_lists.js", "utf8");
check("the Commons Exhibits list, where Another look is worked, writes the two fields",
  /"unified_title_supersedes"/.test(list) && /"title_sweep_kept"/.test(list));

const failed = results.filter(function (r) { return !r[1]; });
results.forEach(function (r) { console.log((r[1] ? "PASS " : "FAIL ") + r[0]); });
console.log((results.length - failed.length) + "/" + results.length + " checks passed");
process.exit(failed.length ? 1 : 0);
