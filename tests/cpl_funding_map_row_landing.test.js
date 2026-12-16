// tests/cpl_funding_map_row_landing.test.js
//
// A COLLEGE IN MAP WITH A NONCREDIT CPL LEAD OR A LANDING PAGE LANDS ON A FUNDING ROW, BY MAP'S ID FIRST
// (Sam, 2026-12-16, S819): "please match funding rows to MAP by MAP's institution id instead of by college name,
// and keep the name alias only as a fallback. Otherwise the next rename in MAP drops the lead without any warning
// again. Add a test that fails if a college in MAP that has a noncredit lead or a landing page doesn't land on a
// funding row."
//
// What fails without it:
//   L1  a committed MAP row with a lead or a landing page lands on no funding row.
//   L2  a renamed college (same id, a name nobody has seen) loses its row; or the id is ignored and the name wins.
//   L3  the page stops working while map_coordinator_summary() returns no id (the merge order must be safe).
//   L4  a funding row carries no MAP id, a wrong one, or one two rows share (checked against the identity crosswalk).
//   L5  every college and continuing-education entity in the crosswalk does not land by its id.
//   L6  the curator is told nothing when a row lands by name alone or lands nowhere; or a public reader is told.
//
// THE ROWS ARE A COMMITTED FIXTURE (tests/fixtures/map_coordinator_summary_2026-12-16.json): a test in this repo
// reaches no database. The same check runs over live rows in scripts/funding_map_row_landing.js --live and inside
// the daily funding note (scripts/funding_sierra_note.js), which already reads them.
//
// Run from repo root: `npm test` (or `node --max-old-space-size=12288 tests/cpl_funding_map_row_landing.test.js`).
const fs = require("fs");
const path = require("path");
const H = require("./lib/cpl_funding_harness.js");
const { check, freshDom, finish } = H;
const L = require("../scripts/funding_map_row_landing.js");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const FIX = JSON.parse(read("tests/fixtures/map_coordinator_summary_2026-12-16.json")).rows;
const CW = JSON.parse(read("kb/college_identity/2026-11-10/crosswalk.json")).colleges;

function page(o) {
  o = o || {};
  const { window } = freshDom();
  if (o.pub) window.CPL_FUNDING_PUBLIC = true;
  ["college_short_names.js", "cpl_funding_data.js", "cpl_funding.js"].forEach((f) => window.eval(read(f)));
  const T = window.CPL_FUNDING_TAB;
  T.boot();
  if (o.rows) { T._setElig({ coordOk: true, coordRows: o.rows }); T.render(); }
  return { window, doc: window.document, T };
}
const noId = (rows) => rows.map((r) => { const c = Object.assign({}, r); delete c.map_college_id; delete c.entity_kind; return c; });
const row = (name, o) => Object.assign({ college: name, has_coordinator: false, has_primary_contact: false, has_landing_page: false,
  has_cpl_assistant: false, has_nc_cpl_lead: false, nc_lead_title_near: false, map_college_id: null, entity_kind: null }, o || {});

const { window, T } = page();

// ── L1. the committed rows ────────────────────────────────────────────────────────────────────────────────────
{
  const res = L.check(T, FIX);
  check("L1a: every committed MAP row with a Noncredit CPL Lead or a landing page lands on a funding row" +
    (res.missing.length ? " (" + L.report(res).join("; ") + ")" : ""), res.missing.length === 0 && res.landed === FIX.length);
  const how = (n) => { const r = FIX.find((x) => x.college === n); return T._fundKeyHow(r.college, r.map_college_id); };
  check("L1b: North Orange, San Diego, Calbright Non-Credit and Mt. San Antonio land by MAP's id",
    ["North Orange Continuing Education", "North Orange Continuing Education Credit", "San Diego College of Continuing Education",
      "San Diego College of Continuing Education Credit", "Calbright College Non-Credit", "Mt. San Antonio College"]
      .every((n) => how(n).by === "id") &&
    how("North Orange Continuing Education").key === "NOCE" && how("San Diego College of Continuing Education Credit").key === "SD Cont. Ed" &&
    how("Calbright College Non-Credit").key === "Calbright" && how("Mt. San Antonio College").key === "Mt San Antonio");
  check("L1c: the one row MAP holds no id for lands by name, and the check names it",
    how("Calbright College Credit").by === "name" && how("Calbright College Credit").key === "Calbright" &&
    res.byName.length === 1 && res.byName[0].college === "Calbright College Credit");
}

// ── L2. a rename in MAP ───────────────────────────────────────────────────────────────────────────────────────
{
  const renamed = row("NOCE at Anaheim (renamed in MAP)", { map_college_id: 121, has_nc_cpl_lead: true, has_landing_page: true });
  check("L2a: a college MAP renames keeps its row through its id", T._fundKeyHow(renamed.college, 121).key === "NOCE" &&
    L.check(T, [renamed]).missing.length === 0);
  check("L2b: the id outranks the name when they disagree", T._fundKeyHow("Laney College", 121).key === "NOCE");
  const lost = row("NOCE at Anaheim (renamed in MAP)", { has_nc_cpl_lead: true });
  const res = L.check(T, [lost]);
  check("L2c: THE FAILURE SAM ASKED FOR: a renamed college with a lead and no id lands nowhere, and the check fails on it",
    res.missing.length === 1 && /Noncredit CPL Lead/.test(res.missing[0].holds) && /NO FUNDING ROW/.test(L.report(res)[0]));
  check("L2d: ...and on a landing page alone",
    L.check(T, [row("Some College Nobody Knows", { has_landing_page: true })]).missing.length === 1);
  check("L2e: a row with neither is no failure, and a partner, a test entry and Cal State LA are excused by name or kind",
    L.check(T, [row("Some College Nobody Knows")]).missing.length === 0 &&
    L.check(T, [row("Futuro Health", { map_college_id: 133, entity_kind: "partner", has_landing_page: true }),
      row("CabTest College", { entity_kind: "test", has_landing_page: true }),
      row("California State University Los Angeles", { has_landing_page: true })]).missing.length === 0);
}

// ── L3. no id column yet ──────────────────────────────────────────────────────────────────────────────────────
{
  const a = page({ rows: noId(FIX) });
  const res = L.check(a.T, noId(FIX));
  const lead = (k) => a.T.csm.snapshot().rows.find((r) => r.key === k);
  check("L3a: rows without the id column land as they do with it (the name fallback)",
    res.missing.length === 0 && res.landed === FIX.length && res.hasId === false && res.byName.length === 0);
  check("L3b: the page reads the same conditions either way",
    a.T._mapJoin().hasId === false && !!a.T._conditions("NOCE") && a.T._fundKeyHow("North Orange Continuing Education").key === "NOCE");
  a.window.close();
}

// ── L4, L5. the ids on the funding rows are the crosswalk's ───────────────────────────────────────────────────
{
  const D = window.CPL_FUNDING;
  const byId = {};
  CW.forEach((c) => { byId[c.college_id] = c; });
  const names = (c) => [c.college_name].concat(c.variants || []).map((n) => n.trim().toLowerCase());
  const bad = [];
  D.colleges.forEach((c) => {
    const cw = byId[c.map_college_id];
    if (!cw || cw.entity_kind !== "college") { bad.push(c.college + ": id " + c.map_college_id); return; }
    const short = window.cplCollegeShort(c.college, "full");
    if (names(cw).indexOf(String(short).trim().toLowerCase()) < 0 && names(cw).indexOf(c.college.toLowerCase()) < 0 &&
        window.cplCollegeShort(cw.college_name, "short") !== window.cplCollegeShort(c.college, "short")) bad.push(c.college + " is not " + cw.college_name);
  });
  const ids = D.colleges.map((c) => c.map_college_id).concat(D.feeders.filter((f) => !f.nc_ftes_on_credit_row).map((f) => f.map_college_id));
  check("L4a: every funding row carries MAP's id, and the crosswalk names the same college under it" +
    (bad.length ? " (" + bad.slice(0, 4).join("; ") + ")" : ""), bad.length === 0 && D.colleges.length === 115);
  check("L4b: no two funding rows share an id (" + ids.length + " rows)", new Set(ids).size === ids.length && ids.every((i) => Number(i) > 0));
  const f = (s) => D.feeders.find((x) => x.short === s);
  check("L4c: the standalone noncredit institutions carry theirs (NOCE 121, SD Cont. Ed 119, Calbright 24)",
    f("NOCE").map_college_id === 121 && byId[121].college_name === "North Orange Continuing Education" &&
    f("SD Cont. Ed").map_college_id === 119 && byId[119].college_name === "San Diego College of Continuing Education" &&
    f("Calbright").map_college_id === 24 && /^Calbright/.test(byId[24].college_name));
  const must = CW.filter((c) => c.entity_kind === "college" || c.entity_kind === "continuing_education");
  const off = must.filter((c) => T._fundKeyHow("a name MAP might use tomorrow", c.college_id).by !== "id").map((c) => c.college_name);
  check("L5a: every college and continuing-education entity in the crosswalk lands on a funding row by id alone (" + must.length + ")" +
    (off.length ? " (not: " + off.join(", ") + ")" : ""), off.length === 0 && must.length >= 117);
  // MAP's own name for it (college_name); the crosswalk's variants are other sources' spellings, and seven
  // colleges hold one the short-name resolver does not know, which the id now covers.
  const viaName = must.filter((c) => !T._fundKeyHow(c.college_name).key);
  check("L5b: ...and by the name MAP uses when there is no id (the fallback)" +
    (viaName.length ? " (not: " + viaName.map((c) => c.college_name).join(", ") + ")" : ""), viaName.length === 0);
}

// ── L6. the curator is told; the public is not ────────────────────────────────────────────────────────────────
{
  const rows = FIX.concat([row("NOCE at Anaheim (renamed in MAP)", { has_nc_cpl_lead: true, has_landing_page: true }),
    row("Futuro Health", { map_college_id: 133, entity_kind: "partner", has_landing_page: true })]);
  const a = page({ rows });
  const j = a.T._mapJoin();
  check("L6a: the page records the row that landed nowhere and the row that landed by name",
    j.hasId === true && j.unmatched.length === 1 && j.unmatched[0].college === "NOCE at Anaheim (renamed in MAP)" &&
    j.byName.length === 1 && j.byName[0].college === "Calbright College Credit" && j.byName[0].key === "Calbright");
  const src = read("cpl_funding.js");
  check("L6b: the curator's note is built beside the unmatched-activity note, inside the curator-only fold",
    /unmatchedNoteHtml\(\) \+ mapJoinNoteHtml\(\) \+ "<\/details>"/.test(src) && /\(curator view only\)/.test(src));
  const b = page({ rows, pub: true });
  check("L6c: a public reader sees no such note", !b.doc.querySelector(".cplfund-mapjoin") &&
    !/renamed in MAP/.test(b.doc.body.textContent));
  const c = page({ rows: noId(FIX) });
  check("L6d: with no id column the record says so and lists no row as a fallback", c.T._mapJoin().hasId === false);
  a.window.close(); b.window.close(); c.window.close();
}

window.close();
finish();
