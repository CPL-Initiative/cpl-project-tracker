// The Library's accessibility line and the page builders (S862n, 2026-12-22; closes the hunt row
// hunt-library-stamp-breaks-byte-check).
//
// The Library's publish job (scripts/library_check.py) stamps one marked block before the Ask Sierra script or </body>
// of every page under library/. On 2026-12-08 that stamp turned main red for two hours: a builder's --check compared
// the stamped page with a fresh build byte for byte (commit 0359c34b). #4360 taught the Innovation Showcase build to
// read past the block. This test holds the rule for every builder and every page:
//   1. Every Python file under scripts/ and kb/ that offers --check and names a page under library/ reads past the
//      block (it names the block's marker or uses scripts/library_check.py), or is listed below with its reason.
//      A new builder that compares a Library page fails here until it does one or the other.
//   2. Every page under library/ carries at most one block; taking the block out and stamping it again gives the
//      committed page byte for byte; the content hash is the same with and without it.
//   3. The one builder that compares pages today reads past the block on every stamped page, not only its own two.
// Run from repo root: `node tests/library_builders_read_past_check_line.test.js`.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

// The stamp's own writers, and files that name a Library page and offer --check without comparing the page.
const NOT_A_PAGE_COMPARE = {
  "scripts/library_check.py": "writes the block",
  "scripts/library_page.py": "stamps a copied page through library_check",
  "scripts/library_publish.py": "publishes a revision; its risk counts read the block the same before and after",
  "scripts/library_a11y_line.py": "writes the line's words",
  "scripts/ui_pass.py": "names a page as a view to audit; its --check compares the ledger with the nav",
};
const PAGE = /library\/[^"'\s)]*index\.html|["']library["']\s*[/,]\s*["'][^"']+["']\s*[/,]\s*["']index\.html["']/;
const READS_PAST = /cpl-library-check|library_check/;

function walk(dir, out) {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = dir + "/" + e.name;
    if (e.isDirectory()) { if (e.name !== "node_modules" && e.name !== "__pycache__") walk(rel, out); }
    else if (e.name.endsWith(".py")) out.push(rel);
  }
  return out;
}

const compares = [];
const unguarded = [];
for (const rel of walk("scripts", []).concat(walk("kb", []))) {
  const text = fs.readFileSync(path.join(ROOT, rel), "utf8");
  if (!text.includes("--check") || !PAGE.test(text)) continue;
  if (NOT_A_PAGE_COMPARE[rel]) continue;
  compares.push(rel);
  if (!READS_PAST.test(text)) unguarded.push(rel);
}
check("1a: every builder that offers --check on a Library page reads past the accessibility block",
  unguarded.length === 0, "these compare a page under library/ and do not name the block: " + unguarded.join(", ") +
  " (read past it as scripts/innovation_showcase/build.py does, or list the file in NOT_A_PAGE_COMPARE with its reason)");
check("1b: the scan still finds the builder it was written for", compares.includes("scripts/innovation_showcase/build.py"),
  "found: " + compares.join(", "));
check("1c: every listed exception is a file", Object.keys(NOT_A_PAGE_COMPARE).every((f) => fs.existsSync(path.join(ROOT, f))),
  Object.keys(NOT_A_PAGE_COMPARE).filter((f) => !fs.existsSync(path.join(ROOT, f))).join(", "));

let out = "";
try {
  out = execFileSync("python3", ["-c", [
    "import sys, glob, json",
    "sys.path.insert(0, 'scripts'); sys.path.insert(0, 'scripts/innovation_showcase')",
    "import library_check as lc, build",
    "rows = []",
    "for p in sorted(glob.glob('library/**/index.html', recursive=True)):",
    "    s = open(p, encoding='utf-8').read()",
    "    blocks = lc.BLOCK.findall(s)",
    "    bare = lc.BLOCK.sub('', s)",
    "    rows.append({'page': p, 'blocks': len(blocks), 'markers': s.count('<!-- cpl-library-check:'),",
    "                 'restamp': (not blocks) or lc.stamp(bare, blocks[0]) == s,",
    "                 'hash': lc.content_hash(s) == lc.content_hash(bare),",
    "                 'past': 'cpl-library-check' not in build.without_check_line(s),",
    "                 'edit': build.without_check_line(s + 'x') != build.without_check_line(s)})",
    "print(json.dumps(rows))",
  ].join("\n")], { cwd: ROOT, encoding: "utf8" });
} catch (e) { out = ""; check("2: the pages were read", false, String(e.stderr || e.message)); }

let rows = [];
try { rows = JSON.parse(out); } catch (e) { rows = []; }
const stamped = rows.filter((r) => r.blocks > 0);
const names = (list) => list.map((r) => r.page).join(", ");
check("2a: pages under library/ were read, stamped ones among them", rows.length > 0 && stamped.length > 0,
  rows.length + " pages, " + stamped.length + " stamped");
check("2b: no page carries more than one block, and every marker is a whole block",
  rows.every((r) => r.blocks <= 1 && r.markers === r.blocks), names(rows.filter((r) => r.blocks > 1 || r.markers !== r.blocks)));
check("2c: the block taken out and stamped again gives the committed page", rows.every((r) => r.restamp),
  names(rows.filter((r) => !r.restamp)));
check("2d: the content hash is the same with and without the block", rows.every((r) => r.hash), names(rows.filter((r) => !r.hash)));
check("3a: the Innovation Showcase build reads past the block on every stamped page", stamped.every((r) => r.past),
  names(stamped.filter((r) => !r.past)));
check("3b: and still sees any other change to a page", rows.every((r) => r.edit), names(rows.filter((r) => !r.edit)));

let failed = 0;
for (const [name, ok, why] of results) {
  console.log((ok ? "PASS " : "FAIL ") + name + (ok || !why ? "" : "\n     " + why));
  if (!ok) failed++;
}
console.log(results.length - failed + " of " + results.length + " pass");
process.exit(failed ? 1 : 0);
