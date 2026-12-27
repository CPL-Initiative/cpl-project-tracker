#!/usr/bin/env node
/* The check counts of tests a job started one by one, held to tests/check_floor.json.
 *
 * tests/run.js holds every test to its recorded count, so a check that stops running is seen. A pull request's fast
 * run starts each picked test with node alone and reads only its exit code. On 2026-12-26 a pull request removed a
 * page and the one check that read it, left the recorded count as it was, passed every run of its own, and turned
 * main red for an hour (#5560, mended by #5564). This reads the same logs with the same rule, before the merge.
 *
 * Run: node scripts/check_counts_in_logs.js LOG_FOLDER LIST_FILE [LEDGER_FILE]
 *   LIST_FILE names one test a line (tests/x.test.js); its log is LOG_FOLDER/x.test.js.log.
 * Exits 1 when a test ran fewer checks than its recorded count, or stopped printing a count it used to print.
 */
"use strict";
const fs = require("fs"), path = require("path");
const L = require("../tests/lib/check_ledger.js");

function fallen(folder, files, ledger) {
  return files.map((f) => {
    const name = path.basename(f), log = path.join(folder, name + ".log");
    if (!fs.existsSync(log)) return null;
    const v = L.classify(name, L.reportedTotal(fs.readFileSync(log, "utf8")), ledger);
    if (v.state === "dropped") return f + " ran " + v.observed + " checks and its recorded count is " + v.floor;
    if (v.state === "lost-count") return f + " printed no readable check count (its recorded count is " + v.floor + ")";
    return null;
  }).filter(Boolean);
}

if (require.main === module) {
  const [folder, list, own] = process.argv.slice(2);
  if (!folder || !list) { console.error("usage: node scripts/check_counts_in_logs.js LOG_FOLDER LIST_FILE [LEDGER_FILE]"); process.exit(2); }
  const files = fs.readFileSync(list, "utf8").split(/\r?\n/).map((x) => x.trim()).filter((x) => /\.test\.js$/.test(x));
  const low = fallen(folder, files, own ? JSON.parse(fs.readFileSync(own, "utf8")) : L.loadLedger());
  low.forEach((x) => console.log("::error::" + x + ". If the check left on purpose, lower the count in tests/check_floor.json and name it in the pull request."));
  if (!low.length) console.log(files.length + " jsdom file(s) held their recorded check counts");
  process.exit(low.length ? 1 : 0);
}
module.exports = { fallen };
