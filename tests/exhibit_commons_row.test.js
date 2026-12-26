// The Commons' exhibit row (kb/_build_commons_status.py -> kb/status/commons.json): its tallies, and where each of its
// counts opens. These checks lived with the old Common Exhibit Reference tab's Progress view and outlive it (CC step 12).
// Guarded: a count that opens an address the retirement took away, or one whose place in the builder's order moved.
//
// Run from repo root: `npm test` (or `node tests/exhibit_commons_row.test.js`).
const fs = require("fs");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
const COMMONS = JSON.parse(fs.readFileSync("kb/status/commons.json", "utf8"));
const BUILDER = fs.readFileSync("kb/_build_commons_status.py", "utf8");

const ex = COMMONS.rows.filter((r) => r.key === "exhibit")[0];
check("the Commons row carries the auditor's tallies the Commons' figures read",
  ex && ["map_titles", "unclassified", "left_map", "below_80", "below_60"].every((k) => typeof ex.facts[k] === "number"));
check("the Commons row's counts open the Exhibits list of College Collections and its round, the undecided titles stay plain, the procedures open Exhibits' Rules (Sheet 148, link-retire)",
  // An issue that reads zero is left out (S540), so the row carries some of the four, in the builder's order.
  ex && ["#commons/lists/exhibits", "#exhibits/list"].indexOf(ex.pair[0].open) >= 0 && ex.issues.length > 0
  // The waiting and renamed counts open the Commons Exhibits list (item 11); the old addresses pass until main rebuilds.
  && (function () {
      var order = [
        { words: /^titles held/, at: ["#commons/lists/exhibits/titles", "#exhibits/held"] },
        { words: /^saved assignments the fold holds/, at: ["#commons/lists/exhibits/titles", "#exhibits/conflict"] },
        { words: /^credentials with no Common SUBJ/, at: ["#commons/lists/exhibits/job/nosubj", "#exhibits/list/nosubj"] },
        { words: /^local exhibit titles MAP no longer lists/, at: [null, "#exhibits/list/left"] },
        { words: /^renamed titles/, at: ["#commons/lists/exhibits/renamed", "#exhibits/renamed"] },
        { words: /^unacknowledged returned titles/, at: ["#commons/lists/exhibits/renamed", "#exhibits/renamed/unacknowledged"] }], at = -1;
      return ex.issues.every(function (i) {
        var k = order.findIndex(function (o) { return o.words.test(i.words) && o.at.indexOf(i.open) >= 0; });
        var ok = k > at; at = k; return ok; }); })()
  && ex.procedures[0].open === "#exhibits/rules");
check("the builder writes those links", (BUILDER.match(/"open": "#commons\/lists\/exhibits\/titles"/g) || []).length === 2
  && /tab = "#commons\/lists\/exhibits"/.test(BUILDER) && /"open": tab \+ "\/job\/nosubj"/.test(BUILDER) && /"open": "#exhibits\/rules"/.test(BUILDER));
check("nothing on the row, and nothing in its builder, opens the retired tab", ex && JSON.stringify(ex).indexOf("#credential-reference") < 0
  && !/"open": "#credential-reference/.test(BUILDER));

let failed = 0;
results.forEach(([n, ok]) => { console.log((ok ? "PASS " : "FAIL ") + n); if (!ok) failed++; });
console.log("\n" + (results.length - failed) + "/" + results.length + " passed");
process.exit(failed ? 1 : 0);
