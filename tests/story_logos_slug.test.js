// Story logos (S803, 2026-12-13): scripts/story_logos_file.py files a college's logo at stories/logos/<slug>, and the
// stories tab (cpl_stories.js) looks for it under logoSlug(college). If the two ever disagree, a filed logo is never
// found. This test runs both on the same names and fails on any difference, and checks every college named in
// kb/stories/logo_sources.json is a college the tab knows.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const src = fs.readFileSync(path.join(ROOT, "cpl_stories.js"), "utf8");
let failed = 0;
function check(name, ok, detail) {
  console.log((ok ? "PASS " : "FAIL ") + name + (ok || detail === undefined ? "" : " — " + detail));
  if (!ok) failed++;
}

const fold = src.match(/function fold\(t\) \{[\s\S]*?\n  \}/);
const slug = src.match(/function logoSlug\(college\) \{[^\n]*\}/);
check("cpl_stories.js still defines fold() and logoSlug()", !!fold && !!slug);
if (!fold || !slug) process.exit(1);
// eslint-disable-next-line no-new-func
const logoSlug = new Function(fold[0] + "\n" + slug[0] + "\nreturn logoSlug;")();

const sources = JSON.parse(fs.readFileSync(path.join(ROOT, "kb/stories/logo_sources.json"), "utf8"));
const names = sources.logos.map(r => r.college).concat(
  ["Cañada College", "Mt. San Antonio College", "  College of the  Siskiyous ", "MiraCosta College", "Coleģe"]);
const py = execFileSync("python3", ["-c",
  "import json,sys;sys.path.insert(0,'scripts');from story_logos_file import logo_slug;" +
  "print(json.dumps([logo_slug(n) for n in json.load(sys.stdin)]))"],
  { cwd: ROOT, input: JSON.stringify(names) }).toString();
const pySlugs = JSON.parse(py);
names.forEach((n, i) => check("slug agrees for " + JSON.stringify(n), pySlugs[i] === logoSlug(n), pySlugs[i] + " vs " + logoSlug(n)));

const colleges = (src.match(/var COLLEGES = \[([\s\S]*?)\];/) || [])[1] || "";
const off = sources._off_the_tab_list || {};
sources.logos.forEach(r => check(r.college + " is a college the tab lists, or is named off the list with a reason",
  colleges.indexOf(JSON.stringify(r.college)) >= 0 || (off[r.college] || "").length > 20));
sources.logos.forEach(r => check(r.college + "'s logo path is on the MAP platform's logo folder", /^\/Common\/images\/college-logos\//.test(r.logo_url)));

process.exit(failed ? 1 : 0);
