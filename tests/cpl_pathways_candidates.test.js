// Shape of the CPL Pathways candidate list: every empty stage names one official
// public URL, or the words "none found". Held stages carry no fill-in source.
// Run: node tests/cpl_pathways_candidates.test.js
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const FILE = path.join(ROOT, "kb/reference/cpl_pathways_candidates.json");
const STAGES = ["high_school", "adult_school", "certificate", "associate", "bachelor", "career"];

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const raw = fs.readFileSync(FILE, "utf8");
const data = JSON.parse(raw);

check("file parses", data && Array.isArray(data.candidates), "candidates missing");
check("six stages named", JSON.stringify(data.stages) === JSON.stringify(STAGES), String(data.stages));
check("about note present", typeof data._about === "string" && data._about.length > 40, data._about);

const cands = data.candidates || [];
check("at least the bachelor's directory", cands.filter((c) => c.kind === "ccc_bachelor").length >= 45,
  String(cands.filter((c) => c.kind === "ccc_bachelor").length));

let emptyMissing = 0;
let heldWithSource = 0;
let badHeldCount = 0;
let unsorted = 0;
for (let i = 0; i < cands.length; i++) {
  const c = cands[i];
  const stages = c.stages || {};
  let held = 0;
  for (const s of STAGES) {
    const cell = stages[s];
    if (!cell || typeof cell.held !== "boolean") { emptyMissing++; continue; }
    if (cell.held) {
      held++;
      if (cell.source) heldWithSource++;
    } else {
      const src = cell.source;
      const ok = src === "none found" || (typeof src === "string" && /^https?:\/\//.test(src));
      if (!ok) emptyMissing++;
    }
  }
  if (c.stages_held !== held) badHeldCount++;
  if (i > 0) {
    const p = cands[i - 1];
    if (p.stages_held < c.stages_held) unsorted++;
  }
}

check("every empty stage has a URL or none found", emptyMissing === 0, String(emptyMissing));
check("held stages carry no fill-in source", heldWithSource === 0, String(heldWithSource));
check("stages_held matches the six flags", badHeldCount === 0, String(badHeldCount));
check("nearest-to-complete first", unsorted === 0, String(unsorted));
check("counts.candidates matches the list", data.counts && data.counts.candidates === cands.length,
  data.counts && data.counts.candidates);
check("complete count matches", data.counts && data.counts.complete === cands.filter((c) => c.stages_held === 6).length,
  data.counts && data.counts.complete);
check("one_short count matches", data.counts && data.counts.one_short === cands.filter((c) => c.stages_held === 5).length,
  data.counts && data.counts.one_short);

const allow = fs.readFileSync(path.join(ROOT, ".github/pages_allowlist.txt"), "utf8");
check("Pages publishes the candidate file", /^publish kb\/reference\/cpl_pathways_candidates\.json$/m.test(allow),
  "allowlist line missing");

let failed = 0;
for (const [name, ok, why] of results) {
  console.log((ok ? "PASS" : "FAIL") + "  " + name + (ok ? "" : "  — " + why));
  if (!ok) failed++;
}
console.log("\ncpl_pathways_candidates.test.js: " + (results.length - failed) + "/" + results.length + " checks passed");
process.exit(failed ? 1 : 0);
