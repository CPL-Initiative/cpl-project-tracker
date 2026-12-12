// #4510 PR 4 (S799, 2026-12-12): the noncredit Priority 2 outcome is Noncredit to Credit CPL Transition Support.
// Sam approved the wording on Dec 10, 2026 and ruled (5:11 PM PT, via COBIx on #4552) that the config receipt flips
// the stored outcome to measure nc_transition. This guards both halves: the code's own sentences no longer name the
// retired portfolio course, and the committed plan flips the measure and carries Sam's words.
// Run from repo root: `npm test` (or `node tests/funding_p2_transition_wording.test.js`).
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const results = [];
function check(name, cond) { results.push([name, !!cond]); }

const OLD = /Career Exploration and CPL Portfolio course|CPL portfolio-development course\./;
check("Fact Sheet names the new outcome", !OLD.test(read("fact-sheet/index.html")) &&
  /Noncredit to Credit CPL Transition Support/.test(read("fact-sheet/index.html")));
check("Sierra's funding note names the new outcome", !OLD.test(read("scripts/funding_sierra_note.js")));
check("the published FAQ file names the new outcome", !OLD.test(read("funding-model/faq.json")));
const js = read("cpl_funding.js");
check("NC_OUTCOMES_RULE names the transition commitment",
  /NC_OUTCOMES_RULE = [^;]*transition-support commitment\.";/.test(js));
check("no rendered string in cpl_funding.js names the retired course",
  !/"[^"\n]*(Career Exploration and CPL Portfolio course|CPL portfolio-development course\.)[^"\n]*"/.test(js));

const dir = "kb/funding_config_edits_out/2026-12-12";
const plan = JSON.parse(read(dir + "/plan.json"));
const byField = (f) => plan.edits.find((e) => e.path.length === 8 && e.path[7] === f);
check("plan flips the measure nc_course to nc_transition",
  byField("metric_src") && byField("metric_src").before === "nc_course" && byField("metric_src").after === "nc_transition");
check("plan keeps the outcome's key, goals, share and target (no edit touches them)",
  !plan.edits.some((e) => ["key", "goals", "share", "target_rule"].includes(e.path[e.path.length - 1])));
check("plan's description carries Sam's wording",
  /^Confirm commitment of Noncredit to Credit CPL transition support completed within the funding period, such as:/
    .test(byField("description").after));
check("plan names its ruling and cohort", /Sam Lee, Dec 10, 2026/.test(plan.ruling) &&
  plan.cohort === "implementation-funding-s799@bot");
let fresh = true;
try { execFileSync("python3", ["-I", dir + "/build_plan.py", "--check"], { cwd: ROOT, stdio: "pipe" }); }
catch (e) { fresh = false; }
check("plan.json matches its builder", fresh);

let failed = 0;
for (const [n, ok] of results) { console.log((ok ? "PASS  " : "FAIL  ") + n); if (!ok) failed++; }
console.log(`\nfunding_p2_transition_wording.test.js: ${results.length - failed}/${results.length} checks passed`);
if (failed) process.exit(1);
