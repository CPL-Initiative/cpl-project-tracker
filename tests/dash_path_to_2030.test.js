// Dash "CPL Workplan Progress, Path to 2030" chart (ruled 2026-12-10; memory row
// r-dash-path-to-2030-goal-rows-by-activity-sam-2026-12-10).
//
// The checks live in tests/dash_path_to_2030_test.py, which runs the real generator
// (openpyxl stubbed when absent). This file runs it under `npm test` so a workflow
// executes it, and reports each of its checks. Guarded failure modes:
//   (a) a track picked by a name substring ("apprentice" grabbed 4.2.1 AI Apprenticeship
//       CPL Tools and dropped the Apprentice track from 970 to 6; Veterans has no
//       "military", so that track drew hardcoded defaults);
//   (b) a target that sums a cumulative ladder (492K goal, 1.07M stretch) instead of
//       the rows' 2030 values (250K, 500K).
//
// Run from repo root: `npm test` (or `node tests/dash_path_to_2030.test.js`).
const { spawnSync } = require("child_process");

const run = spawnSync("python3", ["tests/dash_path_to_2030_test.py"], { encoding: "utf8" });
const lines = (run.stdout || "").split("\n");
const results = [];
lines.forEach((l) => {
  const m = /^(PASS|FAIL)  (.*)$/.exec(l);
  if (m) results.push([m[2], m[1] === "PASS"]);
});
results.push(["the python checks ran and exited clean", run.status === 0 && results.length > 0]);
if (run.status !== 0) console.log(run.stderr);

let fail = 0;
results.forEach(([n, ok]) => { console.log((ok ? "PASS  " : "FAIL  ") + n); if (!ok) fail++; });
console.log("\n" + (results.length - fail) + "/" + results.length + " checks passed");
process.exit(fail ? 1 : 0);
