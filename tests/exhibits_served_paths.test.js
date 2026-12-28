// Every kb/ file the Exhibits tab and the exhibit title editor read is on the deployed site (S650). Since #3278 and #3280
// Pages publishes only from .github/pages_allowlist.txt, and kb/*_dryrun is withheld, so the tab's two reads of
// kb/cred_rename_dryrun/ once answered 404 there with nothing red anywhere: every fold was off, with "The ruled plans
// could not be read (HTTP 404)". The old List that read them left on December 27, 2026, and the whole folder is withheld
// again. This guard reads every quoted kb/ path in exhibits.js, exhibits_cpl_ai.js and commons_jobs.js (the title
// editor, whose joins wait on kb/exhibit_left_map.json) and fails one that no publish or publish? line covers, withheld or
// simply unlisted.
// The checker is tried first on a fixture allowlist, so a pass means it can fail.
// Run from repo root: `npm test` (or `node tests/exhibits_served_paths.test.js`).
const fs = require("fs");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

function parse(text) {
  const out = { publish: [], withhold: [] };
  text.split("\n").forEach((l) => {
    const m = /^(publish\??|withhold) (\S+)$/.exec(l);
    if (m) (m[1] === "withhold" ? out.withhold : out.publish).push(m[2]);
  });
  return out;
}
function seg(name, pat) {
  return new RegExp("^" + pat.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$").test(name);
}
function withheldBy(file, pat) {
  const f = file.split("/"), p = pat.split("/");
  return p.length <= f.length && p.every((s, i) => seg(f[i], s));
}
function servedBy(list, file) { return list.publish.some((p) => file === p || file.startsWith(p + "/")); }
// The kb/ paths a source names in quotes: fetch targets and the URL constants that feed them.
function kbPaths(src) {
  const out = new Set();
  (src.match(/["'`]kb\/[A-Za-z0-9_./-]+\.(?:json|js|md|csv|txt)["'`]/g) || []).forEach((q) => out.add(q.slice(1, -1)));
  return [...out];
}
function unserved(list, paths) {
  return paths.filter((p) => !servedBy(list, p)).map((p) => p + (list.withhold.some((w) => withheldBy(p, w)) ? " (withheld)" : " (no line)"));
}

// The checker on a fixture.
const FIX = parse(["withhold kb/*_dryrun", "withhold kb/*_out", "publish kb/csr_out/latest.json", "publish kb/credentials.json",
  "publish kb/status"].join("\n"));
const FIX_SRC = 'var A = "kb/credentials.json", B = "kb/x_dryrun/alias_map.json"; fetch("kb/status/one.json"); '
  + "fetch('kb/csr_out/latest.json'); fetch(`kb/new_file.json`);";
const fixPaths = kbPaths(FIX_SRC);
check("fixture: every quoted kb/ path is found", fixPaths.length === 5);
const fixBad = unserved(FIX, fixPaths);
check("fixture: a read under a withheld dry-run folder is named", fixBad.indexOf("kb/x_dryrun/alias_map.json (withheld)") >= 0);
check("fixture: a read with no line at all is named", fixBad.indexOf("kb/new_file.json (no line)") >= 0);
check("fixture: a file under a published folder, and one published from inside a withheld folder, pass", fixBad.length === 2);

// The tab itself, its CPL-AI view, and the title editor in College Collections.
const list = parse(fs.readFileSync(".github/pages_allowlist.txt", "utf8"));
const READS = {
  "exhibits.js": ["kb/exhibits_review.json", "kb/exhibits_sweep.json", "kb/cer_procedures.json", "kb/cer_procedures_out/latest.json"],
  "exhibits_cpl_ai.js": ["kb/cpl_ai/exhibit_join.json"],
  "commons_jobs.js": ["kb/exhibit_left_map.json"],
};
Object.keys(READS).forEach((src) => {
  const paths = kbPaths(fs.readFileSync(src, "utf8")), lost = READS[src].filter((p) => paths.indexOf(p) < 0), bad = unserved(list, paths);
  check(src + " names its kb/ reads (at least " + READS[src].join(", ") + ")", lost.length === 0, "not named: " + lost.join(", "));
  check("every kb/ file " + src + " reads is published by the Pages allowlist", bad.length === 0, bad.join(", "));
});
// Each dry-run folder stays withheld, whole: no page reads one since the old List left.
check("no publish line opens a kb/*_dryrun folder or a file inside one", list.withhold.indexOf("kb/*_dryrun") >= 0
  && !list.publish.some((p) => /^kb\/[^/]*_dryrun(\/|$)/.test(p)), list.publish.filter((p) => /_dryrun/.test(p)).join(", "));

let failed = 0;
results.forEach((r) => { if (!r[1]) failed++; console.log((r[1] ? "  ok  " : "  FAIL ") + r[0] + (r[1] || !r[2] ? "" : "\n       " + r[2])); });
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
