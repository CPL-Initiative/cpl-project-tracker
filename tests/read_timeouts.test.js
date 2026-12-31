// A read that never answers fails with words instead of leaving "Reading" up for good (COBIx #2921, S604).
// The Common CRs list's worklist read and the Commons list's figures read each carry a deadline; past it the
// request is aborted and the view falls to the failure state it already had.
// Run from repo root: `npm test` (or `node tests/read_timeouts.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async function () {
  // the Common CRs list: a worklist fetch that never settles, a 50 ms deadline
  {
    const dom = new JSDOM('<!doctype html><html><body><div id="commons-root"></div></body></html>',
      { url: "https://example.org/#commons/lists/crs", runScripts: "dangerously" });
    const w = dom.window;
    let aborted = false;
    w.CPL_READ_TIMEOUT_MS = 50;
    w.localStorage.setItem("cpl_team_pass", "phrase");
    w.fetch = function (url, opts) {
      if (opts && opts.signal) opts.signal.addEventListener("abort", function () { aborted = true; });
      return new Promise(function () {});
    };
    w.eval(fs.readFileSync("credential_key.js", "utf8")); w.eval(fs.readFileSync("commons_canonical_lists.js", "utf8"));
    w.CPL_CANONICAL_LISTS.boot(w.document.getElementById("commons-root"), "crs");
    const root = w.document.getElementById("commons-root");
    const before = root.textContent;
    await wait(200);
    const after = root.textContent;
    check("Common CRs: while the read is out, it says it is reading", /Reading this list/.test(before));
    check("Common CRs: past the deadline the failure state replaces the reading line",
      /Could not load the credit recommendation worklist/.test(after) && /did not answer within/.test(after) && !/Reading this list/.test(after));
    check("Common CRs: the hung request is aborted", aborted);
  }

  // the Commons list: the figures read rejects with words past its deadline
  {
    const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://example.org/", runScripts: "dangerously" });
    const w = dom.window;
    w.CPL_READ_TIMEOUT_MS = 50;
    w.fetch = function () { return new Promise(function () {}); };
    w.eval(fs.readFileSync("commons_list.js", "utf8"));
    let err = null;
    await Promise.race([w.CPL_COMMONS_LIST.readCommons(true).catch(function (e) { err = e; }), wait(1000)]);
    check("Commons list: a figures read that never answers rejects with words", err && /did not answer within/.test(err.message));
    w.fetch = function () { return Promise.resolve({ ok: true, json: function () { return Promise.resolve({ rows: [] }); } }); };
    let d = null;
    await Promise.race([w.CPL_COMMONS_LIST.readCommons().then(function (x) { d = x; }), wait(1000)]);
    check("Commons list: after a failed read the next one reads again, never the cached failure", d && Array.isArray(d.rows));
  }

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "  ok  " : "  FAIL ") + r[0]));
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (failed.length) process.exit(1);
})();
