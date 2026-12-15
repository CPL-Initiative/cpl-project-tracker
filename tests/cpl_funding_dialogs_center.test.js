// The funding tab's two modal dialogs (How to meet it; the PDF and Priority 2 questions) center in the window.
// A <dialog> centers on the browser's own `margin: auto`. COBI's page reset (`* { margin: 0 }` in index.html) removes
// it, so inside COBI both opened in the top-left corner while the public funding page, which has no such reset,
// centered them (found in S816 while capturing How to meet it on Priority 2 (NC)). jsdom lays nothing out, so this
// pins the cause: the reset is still there, and each dialog rule restores the margin it takes away.
"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..");
const JS = fs.readFileSync(path.join(ROOT, "cpl_funding.js"), "utf8");
const results = [];
function check(name, ok, detail) { results.push([name, !!ok, detail]); }

function rule(cls) {
  const m = JS.match(new RegExp('"\\.' + cls + ' \\{([^}]*)\\}"'));
  return m ? m[1] : null;
}
["cplfund-howto", "cplfund-pdfask"].forEach(function (cls) {
  const r = rule(cls);
  check("(1) ." + cls + " has its own rule in the injected CSS", r !== null);
  check("(2) ⭐ ." + cls + " restores margin: auto, so the dialog centers under COBI's reset", r !== null && /(^|;)\s*margin:\s*auto\s*;/.test(r), r);
});
const made = (JS.match(/createElement\("dialog"\)/g) || []).length;
const classed = (JS.match(/dlg\.className = "(cplfund-howto|cplfund-pdfask)"/g) || []).length;
check("(3) every dialog the tab creates takes one of the two centered classes (a new dialog joins this test)", made > 0 && made === classed, made + " created, " + classed + " classed");
["index.html", "CPL_Dashboard.html"].forEach(function (f) {
  const html = fs.readFileSync(path.join(ROOT, f), "utf8");
  check("(4) " + f + " still carries the reset that makes the rule necessary", /\*\s*\{\s*margin:\s*0;/.test(html));
});

let failed = 0;
results.forEach(function (r) { if (!r[1]) failed++; console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (r[1] || !r[2] ? "" : "\n       " + r[2])); });
// "N/N checks passed" is a shape the check-count ledger reads (tests/lib/check_ledger.js); "N checks, M failed" is not.
console.log((results.length - failed) + "/" + results.length + " checks passed");
process.exit(failed ? 1 : 0);
