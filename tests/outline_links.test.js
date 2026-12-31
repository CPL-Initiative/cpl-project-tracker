// Which course outline addresses a page may link (outline_links.js, kb/_build_outline_links.py; S881).
//
// A college's curriculum site lists the reports of each course and marks the ones any reader may open. A page links a
// report only where that list marks it public. The failures this guards: a source link that opens a report the site keeps
// for its own staff; one that links a report the list says nothing about; a catalog page or a PDF losing its link; and a
// page that draws an outcome's source without asking the list.
//
// Run from repo root: `npm test` (or `node tests/outline_links.test.js`).
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const results = [];
const check = (name, ok, why) => results.push([name, !!ok, why]);

const JS = read("outline_links.js"), HELD = /var PUBLIC = (\{[\s\S]*?\});/;
const load = (table) => { const w = {}; new Function(table ? JS.replace(HELD, "var PUBLIC = " + JSON.stringify(table) + ";") : JS).call(w); return w.CPL_OUTLINE_LINKS; };
const report = (host, id, more) => "https://" + host + "/DynamicReports/AllFieldsReportByEntity/12?entityType=Course&reportId=" + id + (more || "");

/* A. The rule, on made-up sites */
const L = load({ "a.example.edu": [11, 40], "b.example.edu": [7] });
check("A a report the site marks public is linked at its own address", L.page(report("a.example.edu", 11)) === report("a.example.edu", 11) && L.page(report("A.Example.edu", 40, "&x=1")) !== "");
check("⭐ A a report the site's list leaves out is not linked", L.page(report("a.example.edu", 12)) === "" && L.page(report("a.example.edu", 115)) === "" && L.page(report("a.example.edu", 1)) === "");
check("⭐ A one site's public report says nothing about another's", L.page(report("b.example.edu", 11)) === "" && L.page(report("c.example.edu", 7)) === "");
check("A a report's number is read however its name is written", L.page("https://a.example.edu/r?reportid=12") === "" && L.page("https://a.example.edu/r?REPORTID=11") !== "");
check("⭐ A a catalog page, a PDF and the statewide outline keep their links", ["https://catalog.example.edu/course/1", "https://a.example.edu/Course/Outline/9", "https://www.example.org/template.pdf"].every((u) => L.page(u) === u));
check("⭐ A an address that answers programs only gives the college's public view", L.page("https://api-prod.elumenapp.com/curriculum/api/courses/v2/1b46-11e8?tenant=Example.elumenapp.com") === "https://example.elumenapp.com/public/"
  && L.page("https://api-prod.elumenapp.com/catalog/sites/publish/content/2026-2027,course,art1?tenant=example.elumenapp.com").indexOf("/catalog/sites/") > 0);
check("A no address gives no link", L.page("") === "" && L.page(null) === "" && L.page(undefined) === "");

/* B. The file on the pages holds what the lists on file say */
const held = JSON.parse(HELD.exec(JS)[1]), hosts = Object.keys(held);
check("B the file lists sites by name, each with its public reports", hosts.length > 0 && hosts.every((h) => /^[a-z0-9.-]+$/.test(h) && held[h].length && held[h].every(Number.isInteger)));
const run = (args, cwd) => spawnSync("python3", args, { cwd: cwd || ROOT, encoding: "utf8" });
let py = run(["kb/_build_outline_links.py", "--check"]);
check("⭐ B every report the pages link is one a list on file marks public", py.status === 0 || (py.status === 2 && /not linked yet/.test(py.stdout)), (py.stdout + py.stderr).slice(-600));
py = run(["-c", [
  "import sys; sys.path.insert(0, 'kb')",
  "import _build_outline_links as B",
  "print(B.differences({'a': [1, 2]}, {'a': [2, 3]}))"
].join("\n")]);
check("⭐ B a report no list marks public is named as wrong, and a new public one as not linked yet", /^\(\['a report 1'\], \['a report 3'\]\)\s*$/.test(py.stdout), py.stdout + py.stderr);

/* C. Every page asks before it links an outcome's source */
const PAGES = ["coci_lookup.js", "program_requirements.js", "cpl_pathways.js", "commons_canonical_lists.js", "library/adopt/evidence.js"];
PAGES.forEach((f) => {
  const src = read(f), fn = /function sourcePage\(url\) \{.*\}\n/.exec(src);
  const ask = (list) => new Function("window", (fn ? fn[0] : "function sourcePage() { return 'none'; }") + "return sourcePage;")(list ? { CPL_OUTLINE_LINKS: L } : {});
  check("⭐ C " + f + " links what the list allows, and no report while the list has not loaded", !!fn && ask(true)(report("a.example.edu", 11)) !== "" && ask(true)(report("a.example.edu", 12)) === ""
    && ask(false)(report("a.example.edu", 11)) === "" && ask(false)("https://catalog.example.edu/1") === "https://catalog.example.edu/1" && ask(false)(null) === "");
  check("C " + f + " asks where it draws the source", (src.match(/sourcePage\(/g) || []).length > 1);
});
const bare = PAGES.map((f) => [f, read(f).match(/(?:href: |link\()o\.source_url.*/g) || []]).filter((x) => x[1].length);
check("⭐ C no page links an outcome's address without asking", bare.length === 0, JSON.stringify(bare));

/* D. The list is on the page before the script that asks it */
[["index.html", "college_lookup.js"], ["CPL_Dashboard.html", "college_lookup.js"], ["library/adopt/index.html", "adopt.js"], ["library/adopt/evidence/index.html", "evidence.js"]].forEach(([f, after]) => {
  const page = read(f), at = page.search(/<script src="[./]*outline_links\.js/), then = page.search(new RegExp('<script src="[./]*' + after.replace(".", "\\.")));
  const src = (/<script src="([./]*outline_links\.js)/.exec(page) || [])[1] || "";
  check("D " + f + " loads the list first, from where it stands", at > 0 && then > at && fs.existsSync(path.join(ROOT, path.dirname(f), src)), [at, then, src]);
});

const bad = results.filter((r) => !r[1]);
results.forEach(([n, ok, why]) => console.log((ok ? "  ok   " : "  FAIL ") + n + (ok ? "" : "\n       " + (why === undefined ? "" : why))));
console.log("outline_links.test.js: " + (results.length - bad.length) + "/" + results.length + " checks passed");
process.exit(bad.length ? 1 : 0);
