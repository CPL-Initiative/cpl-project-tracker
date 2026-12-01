// The newer read wins by its date, never by the run number's size (Sam, 2026-11-30 1:55 PM PT, relayed by COBIx:
// r-cor-read-ranking-newer-read-wins-sam-2026-11-30). A Grok COR wave files 14-digit runs and the tracker 11-digit
// ones, so a tab that kept the rows of the largest read_run would show an older Grok read over a later tracker
// reread. Each tab that picks a course's current outcomes (CPL Pathways, the Commons drill, Program requirements,
// COCI Lookup) carries newestReadRun; this test runs each copy and fails if a run-size ranking comes back.
//
// Run from repo root: `npm test` (or `node tests/outcome_read_order.test.js`).
const fs = require("fs");
const path = require("path");
const assert = require("assert");

const FILES = ["cpl_pathways.js", "commons_data.js", "program_requirements.js", "coci_lookup.js"];
const GROK = 20261130120000, TRACKER = 46520468806;
let n = 0;

function extract(src, name) {
  const start = src.indexOf("function " + name + "(");
  assert(start >= 0, name + " not found");
  let i = src.indexOf("{", start), depth = 0;
  for (; i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}" && --depth === 0) break;
  }
  return src.slice(start, i + 1);
}

for (const f of FILES) {
  const src = fs.readFileSync(path.join(__dirname, "..", f), "utf8");
  const newestReadRun = new Function(extract(src, "newestReadRun") + "; return newestReadRun;")();
  // A later tracker reread beats an earlier Grok read.
  assert.strictEqual(newestReadRun([
    { read_run: GROK, loaded_at: "2026-11-30T20:00:00+00:00" },
    { read_run: TRACKER, loaded_at: "2026-12-02T09:00:00.5+00:00" }]), TRACKER, f + ": the later tracker read");
  // A later Grok read beats an earlier tracker read.
  assert.strictEqual(newestReadRun([
    { read_run: String(TRACKER), loaded_at: "2026-11-20T09:00:00+00:00" },
    { read_run: String(GROK), loaded_at: "2026-11-30T20:00:00+00:00" }]), GROK, f + ": the later Grok read");
  // One date (or none): the run number breaks the tie, as before.
  assert.strictEqual(newestReadRun([{ read_run: 2 }, { read_run: 3 }]), 3, f + ": the tie");
  assert.strictEqual(newestReadRun([]), 0, f + ": no rows");
  // No run-size ranking is left in the tab.
  assert(!/Math\.max\([^)]*read_run/.test(src), f + ": a Math.max over read_run is back");
  assert(!/order=read_run\.desc/.test(src), f + ": the outcomes fetch still orders by read_run");
  n += 6;
}
// The two tabs that keep both kinds pick each kind's newest read on its own.
for (const f of ["cpl_pathways.js", "commons_data.js"]) {
  const src = fs.readFileSync(path.join(__dirname, "..", f), "utf8");
  const make = new Function(extract(src, "newestReadRun") + ";" + extract(src, "currentOutcomeRows") + "; return currentOutcomeRows;");
  const cur = make()([
    { kind: "slo", fingerprint: "g", read_run: GROK, loaded_at: "2026-11-30T20:00:00Z" },
    { kind: "slo", fingerprint: "t", read_run: TRACKER, loaded_at: "2026-12-02T09:00:00Z" },
    { kind: "objective", fingerprint: "o", read_run: GROK, loaded_at: "2026-11-30T20:00:00Z" }]);
  assert.deepStrictEqual(cur.map(function (r) { return r.fingerprint; }).sort(), ["o", "t"], f + ": per-kind newest");
  n += 1;
}
console.log("outcome_read_order.test.js: " + n + "/" + n + " checks passed");
