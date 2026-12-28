// A Commons link lands on its filter (#3510 B1): the named filter is selected and the top is folded, so its rows are on the
// first screen. Booted on the Programs List, which uses the shared engine (tests/commons_list_harness.js).
// Run from repo root: `npm test` (or `node tests/commons_arrival.test.js`).
const H = require("./commons_list_harness.js");
const results = [];
function check(n, ok, why) { results.push([n, !!ok, why]); }
const txt = H.txt;

(async function () {
  const t = H.boot({ hash: "#program-requirements/list/fail" });
  await t.boot();
  const fold = t.d.getElementById("prl-fold"), word = t.d.getElementById("prl-fold-w");
  check("(1) ⭐ an arrival at #program-requirements/list/fail opens with the top folded", !!fold && fold.hidden && word && txt(word) === "Show the top", word && txt(word));
  check("(1) the arrival's fold is for the visit only: nothing is stored", t.w.localStorage.getItem("cplCommonsTopFolded") == null);
  const bar = t.d.querySelector("[data-arrived]");
  check("(2) ⭐ the named filter is the one selected, and the bar says the arrival landed", bar && bar.getAttribute("data-arrived") === "fail", bar && bar.getAttribute("data-arrived"));
  word.click(); await H.settle(); await H.settle();
  check("(3) Show the top unfolds it, and the reader's choice is stored as before", !t.d.getElementById("prl-fold").hidden && t.w.localStorage.getItem("cplCommonsTopFolded") === "0");
  check("(3) the fold word reads Hide the top after the reader's press", txt(t.d.getElementById("prl-fold-w")) === "Hide the top");

  const u = H.boot({ hash: "#program-requirements/list" });
  await u.boot();
  check("(1) an address with no filter opens as the reader left it: open on a first visit",
    !u.d.getElementById("prl-fold").hidden && txt(u.d.getElementById("prl-fold-w")) === "Hide the top"
    && !u.d.querySelector("[data-arrived]"));
  check("(2) the retired CSR List is gone", !require("fs").existsSync("canonical_subj4.js"));
  H.report(results);
})().catch((e) => { console.error(e); process.exit(1); });
