// Wave 3 item 10 (2026-12-23): old Common Course Reference addresses land on the Courses List through the router.
// Run from repo root: node tests/ccr_retired_redirect.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

function land(hash) {
  const html = `<!doctype html><html><body>
    <nav class="cpl-tabs">
      <button class="cpl-tab" data-tab="dashboard">Dashboard</button>
      <button class="cpl-tab" data-tab="coci-lookup">Courses and Programs</button>
      <button class="cpl-tab" data-tab="commons">CPL Commons</button>
    </nav>
    <div class="cpl-tab-pane" data-tab="dashboard"></div>
    <div class="cpl-tab-pane" data-tab="coci-lookup"></div>
    <div class="cpl-tab-pane" data-tab="commons"></div>
  </body></html>`;
  const dom = new JSDOM(html, { url: "https://example.org/index.html" + hash, runScripts: "outside-only" });
  const w = dom.window;
  w.scrollTo = function () {};
  w.eval(fs.readFileSync("commons_addresses.js", "utf8"));   /* the table the router reads, loaded before it as in the HTML */
  w.eval(fs.readFileSync("tabs.js", "utf8"));
  w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  return w;
}

["#unified-courses", "#unified-courses/list", "#unified-courses/map", "#unified-courses/list/anything"].forEach(function (h) {
  const w = land(h);
  check(h + " rewrites to #commons/lists/courses and opens it", w.location.hash === "#commons/lists/courses" &&
    w.document.querySelector('.cpl-tab-pane[data-tab="commons"]').classList.contains("active"), w.location.hash);
});
check("a longer name sharing the prefix is left alone", land("#unified-courses-old").location.hash !== "#commons/lists/courses");

check("neither HTML still carries the tab, its pane or its script", ["index.html", "CPL_Dashboard.html"].every(function (f) {
  const t = fs.readFileSync(f, "utf8");
  return t.indexOf('data-tab="unified-courses"') < 0 && t.indexOf('src="unified_courses.js"') < 0;
}));
check("the two HTMLs stay identical (Rule 4)", fs.readFileSync("index.html", "utf8") === fs.readFileSync("CPL_Dashboard.html", "utf8"));
check("the retired module is gone", !fs.existsSync("unified_courses.js"));
// Lists and My College still read these; the tab's retirement must not take them.
check("the data files kept pages read are still here", ["index", "details", "members", "aligned", "member_desc", "data"].every(function (k) {
  return fs.existsSync("unified_courses_" + k + ".js");
}));

const failed = results.filter(function (r) { return !r[1]; });
results.forEach(function (r) { console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (r[1] || !r[2] ? "" : " — " + r[2])); });
console.log(failed.length ? failed.length + " failed" : results.length + "/" + results.length + " passed");
process.exit(failed.length ? 1 : 0);
