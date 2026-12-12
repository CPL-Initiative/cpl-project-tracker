// On a phone, the funding table's figures and money headers keep the table's own sizes (Sam, 2026-12-12: "fix font
// size on max and qual funds"). A .84rem rule on td.c and th.c in simple_view.js outranked the header's .78rem and the
// drill-in band's .8em, so Max Funds and Funds Qualified So Far read larger than the words beside them (S798).
"use strict";
const fs = require("fs"), path = require("path");
let pass = 0, fail = 0;
function check(name, ok) { if (ok) pass++; else { fail++; console.log("FAIL  " + name); } }
const sv = fs.readFileSync(path.join(__dirname, "..", "funding-model/simple_view.js"), "utf8");
const rules = sv.split("\n").filter(l => /^\s*"/.test(l));
check("no rule sizes the money cells or headers apart from the table",
  !rules.some(l => /\b(td|th)\.c\b[^{]*\{[^}]*font-size/.test(l)));
check("the phone header keeps its own .78rem", rules.some(l => /cplfund-coltable > thead th\{font-size:\.78rem/.test(l)));
console.log("\n" + pass + "/" + (pass + fail) + " assertions passed");
process.exit(fail ? 1 : 0);
