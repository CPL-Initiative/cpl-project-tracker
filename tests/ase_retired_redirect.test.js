// Wave 2 PR 8: old ASE slice hashes land on #commons/lists/credentials through the router.
// Run from repo root: node tests/ase_retired_redirect.test.js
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
  w.eval(fs.readFileSync("tabs.js", "utf8"));
  w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  return w;
}

const A5 = encodeURIComponent("ASE A5: Brakes");
[["#commons/ase", "#commons/lists/credentials"],
 ["#commons/ase/" + A5, "#commons/lists/credentials/" + A5]].forEach(function (pair) {
  const w = land(pair[0]);
  check(pair[0] + " rewrites to " + pair[1], w.location.hash === pair[1], w.location.hash);
});

check("commons.js retiredCommonsTo sends ase hashes to the Credentials list",
  /a\[0\] === "ase"/.test(fs.readFileSync("commons.js", "utf8"))
  && /commons\/lists\/credentials/.test(fs.readFileSync("commons.js", "utf8")));
check("the retired module is gone", !fs.existsSync("commons_ase.js"));
check("the two HTMLs stay identical (Rule 4)", fs.readFileSync("index.html", "utf8") === fs.readFileSync("CPL_Dashboard.html", "utf8"));
check("the Commons front page links the Credentials list",
  fs.readFileSync("commons_front.js", "utf8").indexOf("#commons/lists/credentials") >= 0
  && fs.readFileSync("commons_front.js", "utf8").indexOf("#commons/ase") < 0);
check("pages allowlist no longer publishes commons_ase.js",
  fs.readFileSync(".github/pages_allowlist.txt", "utf8").indexOf("publish commons_ase.js") < 0);

const failed = results.filter(function (r) { return !r[1]; });
results.forEach(function (r) { console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (r[1] || !r[2] ? "" : " — " + r[2])); });
console.log(failed.length ? failed.length + " failed" : results.length + "/" + results.length + " checks passed");
process.exit(failed.length ? 1 : 0);
