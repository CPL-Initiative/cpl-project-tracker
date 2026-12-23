// The second axe pass (S495): every select on two internal tabs carries a name,
// where axe-core 4.10.2 found none (select-name, critical; the S494 sweep).
//
//   Common Subjects     the table's Show filter (#cs-filter), retired with the Reference table into the List
//                       (2026-11-04); the tab now builds no select, and any it adds must carry a name
//   MAP Users           the roster's sort (.mapu-select)
//
// A select's first option ("All kinds") is a value, never a name, so each one
// takes an aria-label or a title. Run: node tests/axe_select_names.test.js
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");

const results = [];
const check = (name, cond, msg) => results.push([!!cond, name + (cond ? "" : " — " + (msg || ""))]);

// ── every el("select", {...}) in the builder names its select ────────────────
// The second figure is how many selects the file must build at least: the Common
// Subjects tab builds none since its table retired, so 0 is no failure there, and an unnamed one still is.
for (const [f, atLeast] of [["commons_canonical_lists.js", 0]]) {
  const src = read(f);
  const calls = src.match(/el\("select", \{[^}]*\}/g) || [];
  const unnamed = calls.filter((c) => !/"aria-label":|\btitle:/.test(c));
  check(`${f}: all ${calls.length} selects it builds carry an aria-label or a title`,
    calls.length >= atLeast && unnamed.length === 0, unnamed.join(" | "));
}

// ── MAP Users: the roster's sort, as the page renders it ────────────────────
{
  const src = read("map_users.js");
  const m = /'<select class="mapu-select"[^']*'/.exec(src);
  const doc = new JSDOM("<!doctype html><body>" + (m ? m[0].slice(1, -1) + "</select>" : "")).window.document;
  const s = doc.querySelector("select.mapu-select");
  check("MAP Users' sort select carries a name", s && (s.getAttribute("aria-label") || "").trim().length > 0);
}

let fail = 0;
for (const [ok, name] of results) { console.log(`${ok ? "  ok " : "  FAIL"} ${name}`); if (!ok) fail++; }
console.log(`\n${results.length - fail}/${results.length} checks passed`);
process.exit(fail ? 1 : 0);
