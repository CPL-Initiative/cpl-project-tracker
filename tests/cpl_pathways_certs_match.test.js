// CPL Pathways: the match behind "Could request" is written twice, in kb/_cert_fields.py, which measures it on the
// certifications MAP already holds and sets each confidence bar from what it measured, and in cpl_pathways_certs.js, which a
// reader's page runs. This runs the builder's own test (tests/cert_fields_build_test.py), takes every pair it measured, and
// puts the page's copy to the same pairs. One pair told apart, and the bar on the page is not the one that was measured.
const fs = require("fs"), os = require("os"), path = require("path"), { spawnSync } = require("child_process");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const file = path.join(os.tmpdir(), "cert_pairs_" + process.pid + ".json");
const run = spawnSync("python3", ["tests/cert_fields_build_test.py", "--pairs", file], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
check("the builder's own test passes", run.status === 0, (run.stdout || "").split("\n").filter((l) => /^FAIL|checks passed/.test(l)).join(" ") + (run.stderr || "").slice(-600));
console.log((run.stdout || "").split("\n").filter((l) => /^recall|^on \d/.test(l)).join("\n"));

let d = null;
try { d = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { check("it hands over the pairs it measured", false, e.message); }
fs.rmSync(file, { force: true });
if (d) {
  const w = {};
  new Function("window", "document", fs.readFileSync("cpl_pathways_certs.js", "utf8"))(w, {});
  const M = w.CPL_PATHWAYS_CERTS.match, tally = {};
  M.take({ schema: 1, rule: d.rule, confidence: {}, programs: {} });
  for (const where of ["same", "near"]) { tally[where] = {}; for (const kind of Object.keys(d.measured[where])) tally[where][kind] = [0, 0]; }
  for (const x of d.pairs) {
    const kind = M.fits(M.own(x.t), M.titles(x.title, x.courses))[0] || "none", at = tally[x.near ? "near" : "same"];
    (at[kind] = at[kind] || [0, 0])[x.right ? 0 : 1]++;
  }
  const off = ["same", "near"].flatMap((where) => Object.keys(tally[where]).filter((k) => String(tally[where][k]) !== String(d.measured[where][k])).map((k) => where + " " + k + ": page " + tally[where][k] + ", builder " + d.measured[where][k]));
  check("there are pairs enough to tell the two apart", d.pairs.length > 1000, d.pairs.length);
  check("the page's copy of the match counts right and wrong exactly as the builder measured them, six digits and four", !off.length, off.join("; "));
}

let bad = 0;
for (const [name, ok, why] of results) { if (!ok) bad++; console.log((ok ? "PASS " : "FAIL ") + name + (ok || !why ? "" : "  [" + why + "]")); }
console.log((results.length - bad) + "/" + results.length + " checks passed: one match, written twice");
process.exit(bad ? 1 : 0);
