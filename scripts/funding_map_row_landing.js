#!/usr/bin/env node
// Does every MAP college with a Noncredit CPL Lead or a landing page land on a funding row?
//
// WHY THIS EXISTS. Sam, 2026-12-16: "Add a test that fails if a college in MAP that has a noncredit lead or a
// landing page doesn't land on a funding row." The Noncredit CPL Lead added to MAP for North Orange Continuing
// Education on 2026-12-15 never reached the funding row keyed "NOCE": the page matched on the college name, the
// names differed, and nothing said so.
//
// One check, three callers:
//   tests/cpl_funding_map_row_landing.test.js   over the committed rows (tests/fixtures/map_coordinator_summary_*.json)
//   scripts/funding_sierra_note.js              over the live rows it already reads each day (a warning in its log)
//   node scripts/funding_map_row_landing.js --live    over the live rows; exits 1 when a college lands nowhere
//
// The page itself decides where a row lands (CPL_FUNDING_TAB._fundKeyHow: MAP's id first, the name as the
// fallback), so this never keeps a second copy of the match.
"use strict";

const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");

// Who is not expected on a funding row: MAP's partners and test entries (map_colleges.entity_kind, which the
// function returns), and the institutions outside the community colleges (kb/non_ccc_institutions.json).
function excused() {
  const d = JSON.parse(fs.readFileSync(path.join(ROOT, "kb/non_ccc_institutions.json"), "utf8"));
  const names = {};
  (d.institutions || []).forEach((i) => [i.name].concat(i.variants || []).forEach((n) => {
    names[String(n).trim().toLowerCase()] = "outside the community colleges (" + i.kind + ")";
  }));
  return names;
}

// T: a booted CPL_FUNDING_TAB. rows: map_coordinator_summary() rows.
// Returns { missing, byName, excused, hasId, landed }.
//   missing: a row with a lead or a landing page that lands on no funding row and is not excused.
//   byName:  a row that landed by its name alone although the read carries ids (a rename in MAP would drop it).
function check(T, rows) {
  const ex = excused();
  const out = { missing: [], byName: [], excused: [], hasId: false, landed: 0 };
  (rows || []).forEach((row) => {
    if (!row) return;
    if ("map_college_id" in row) out.hasId = true;
    const how = T._fundKeyHow(row.college, row.map_college_id);
    const holds = [row.has_nc_cpl_lead === true ? "a Noncredit CPL Lead" : "", row.has_landing_page === true ? "a landing page" : ""].filter(Boolean);
    if (how.key) {
      out.landed++;
      if (how.by === "name") out.byName.push({ college: row.college, key: how.key, map_college_id: row.map_college_id == null ? null : row.map_college_id });
      return;
    }
    if (!holds.length) return;
    const kind = String(row.entity_kind || "");
    const why = /^(partner|test)$/.test(kind) ? "MAP kind: " + kind : ex[String(row.college || "").trim().toLowerCase()] || "";
    (why ? out.excused : out.missing).push({ college: row.college, holds: holds.join(" and "), why: why });
  });
  if (!out.hasId) out.byName = [];
  return out;
}

function boot() {
  const { JSDOM } = require("jsdom");
  const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
  const dom = new JSDOM('<!DOCTYPE html><html><body><div id="cplFundingMount"></div></body></html>',
    { runScripts: "outside-only", url: "https://example.org/" });
  const w = dom.window;
  w.scrollTo = function () {};
  w.CPL_FUNDING_NO_REMOTE = true;
  ["college_short_names.js", "cpl_funding_data.js", "cpl_funding.js"].forEach((f) => w.eval(read(f)));
  w.CPL_FUNDING_TAB.boot();
  return w;
}

function report(res) {
  const lines = [];
  res.missing.forEach((m) => lines.push("NO FUNDING ROW: " + m.college + " has " + m.holds + " in MAP and lands on no funding row."));
  res.byName.forEach((b) => lines.push("matched by name alone: " + b.college + " to " + b.key +
    (b.map_college_id == null ? " (MAP holds no id for it)" : " (id " + b.map_college_id + " is on no funding row)")));
  return lines;
}

module.exports = { check, boot, report, excused };

if (require.main === module) {
  const argv = process.argv.slice(2);
  const i = argv.indexOf("--rows");
  const rowsP = argv.includes("--live")
    ? require("./funding_sierra_note.js").fetchPublic().then((p) => p.coord)
    : Promise.resolve(i >= 0 ? JSON.parse(fs.readFileSync(argv[i + 1], "utf8")) : null);
  rowsP.then((rows) => {
    if (rows && !Array.isArray(rows)) rows = rows.rows;
    if (!Array.isArray(rows)) { console.error("no rows: pass --live or --rows FILE.json (the read failed, so nothing was checked)"); process.exit(2); }
    const w = boot(), res = check(w.CPL_FUNDING_TAB, rows);
    console.log(rows.length + " MAP rows, " + res.landed + " on a funding row, " + res.excused.length + " excused" +
      (res.hasId ? "" : "; the read carries no institution id, so every match is by name"));
    report(res).forEach((l) => console.log(l));
    process.exit(res.missing.length ? 1 : 0);
  });
}
