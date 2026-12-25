// Wave 2 PR 7: old Common Subjects Reference hashes land on #commons/lists/subjects through the router.
// Run from repo root: node tests/csr_retired_redirect.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

function land(hash) {
  const html = `<!doctype html><html><body>
    <nav class="cpl-tabs">
      <button class="cpl-tab" data-tab="dashboard">Dashboard</button>
      <button class="cpl-tab" data-tab="commons">Commons</button>
    </nav>
    <div class="cpl-tab-pane" data-tab="dashboard"></div>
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

["#canonical-subj4", "#canonical-subj4/list", "#canonical-subj4/list/scan", "#canonical-subj4/progress",
 "#canonical-subj4/local", "#canonical-subj4/open", "#canonical-subj4/chip"].forEach(function (h) {
  const w = land(h);
  check(h + " rewrites to #commons/lists/subjects", w.location.hash === "#commons/lists/subjects", w.location.hash);
});

check("neither HTML still carries the CSR tab", ["index.html", "CPL_Dashboard.html"].every(function (f) {
  const t = fs.readFileSync(f, "utf8");
  return t.indexOf('data-tab="canonical-subj4"') < 0 && t.indexOf("canonical_subj4.js") < 0;
}));
check("the two HTMLs stay identical (Rule 4)", fs.readFileSync("index.html", "utf8") === fs.readFileSync("CPL_Dashboard.html", "utf8"));
check("the retired modules are gone", !fs.existsSync("canonical_subj4.js") && !fs.existsSync("csr_local_subjects.js"));

const failed = results.filter(function (r) { return !r[1]; });
results.forEach(function (r) { console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (r[1] || !r[2] ? "" : " — " + r[2])); });
console.log(failed.length ? failed.length + " failed" : "all passed (" + results.length + ")");
process.exit(failed.length ? 1 : 0);
