// The two Subjects jobs of the Commons' job list, Subject titles to check and Pick a common subject code, as data (commons_front.js, which
// scripts/build_priority_items.js runs on main). The old Subjects page drew their lists until College Collections took its place
// (retirement item 14 of docs/reference/commons_views_retirement_plan.md); these checks came from its tests.
//   (1) each job counts what its file holds, in its own words, under its own name;
//   (2) each keeps its old address, the key of its day-over-day history, and that address lands in College Collections;
//   (3) with its file missing a job leaves, the others stand, and the goal's measure claims no figure;
//   (4) the held job counts only what a decision frees, starts at a code a decision frees, and says the rest stay held.
//   Run: node tests/commons_subject_jobs.test.js
"use strict";
const fs = require("fs"), path = require("path");
process.chdir(path.join(__dirname, ".."));
const B = require("../scripts/build_priority_items.js"), A = require("../commons_addresses.js");
const results = [], check = (n, ok, why) => results.push([n, !!ok, why]);
const TITLES = "kb/status/local_subject_titles.json", HELD = "kb/status/held_subject_codes.json";
const titles = JSON.parse(fs.readFileSync("tests/fixtures/local_subject_titles_fixture.json", "utf8"));
const held = JSON.parse(fs.readFileSync("tests/fixtures/held_subject_codes_fixture.json", "utf8"));
/* Six of the nine held courses carry a practicum or a like title, which no decision frees. */
const shells = JSON.parse(JSON.stringify(held));
shells.codes.forEach((c) => { if (c.code === "TUTR") c.by_reason = { shell_title_no_convention: 6 }; });
shells.totals.by_reason = { no_route_gives_a_subj4: 3, shell_title_no_convention: 6 };

/* The job list over the committed files, with one file swapped (null for none). */
async function model(file, body) {
  const p = await B.loadPage({ files: { [file]: body } }), jobs = p.F.jobItems(p.M, p.F.needsModel(p.M), {}), find = (k) => jobs.find((x) => x.key === k), h = find("held");
  const start = /Start with: First row a decision frees: (\S+) at ([^.]+)\./.exec(h ? p.F.jobNote(h, 1, jobs.length) : "") || [];
  const out = { n: jobs.length, titles: find("titles"), held: h, start: start[1] || "", titled: p.F.GOAL_METRICS.local_codes_titled(p.M), waits: p.F.GOAL_METRICS.courses_held_for_code(p.M) };
  p.w.close();
  return out;
}

(async function () {
  const t = await model(TITLES, titles), h = await model(HELD, held), s = await model(HELD, shells), noT = await model(TITLES, null), noH = await model(HELD, null);
  const tj = t.titles || {}, hj = h.held || {}, sj = s.held || {};
  check("(1) ⭐ Subject titles to check counts each reason", tj.name === "Subject titles to check" && tj.n === 3 && tj.metric === "3 codes with no title (1 not in catalog, 2 not read yet)", tj.name + " | " + tj.metric);
  /* A title COBI generated answers a code (Sam's standing ruling, 2026-12-03), so it is never asked again; the reasons are the codes' that are left. */
  const G = JSON.parse(JSON.stringify(titles)), at = (c) => G.columns.indexOf(c), untitled = [].concat.apply([], G.colleges.map((c) => c.rows)).filter((r) => /^(not_in_catalog|not_read|blocked)$/.test(r[at("title_state")]));
  if (at("generated") < 0) { G.columns.push("generated"); G.colleges.forEach((c) => c.rows.forEach((r) => r.push(null))); }
  const give = (n) => { const d = JSON.parse(JSON.stringify(G)), L = [].concat.apply([], d.colleges.map((c) => c.rows)).filter((r) => /^(not_in_catalog|not_read|blocked)$/.test(r[at("title_state")]));
    L.sort((a, b) => String(a[at("title_state")]).localeCompare(b[at("title_state")])).slice(0, n).forEach((r) => { r[at("generated")] = { title: "A generated title", confidence: 80 }; }); d.totals.generated = n; return d; };
  const g1 = (await model(TITLES, give(1))).titles || {}, g3 = (await model(TITLES, give(3))).titles;
  check("(1) ⭐ a code with a generated title is not asked about, and every reason counts only the codes left", untitled.length === 3 && g1.n === 2 && g1.x === 2 && g1.metric === "2 codes with no title (2 not read yet)" && g1.covers.codes.length === 2, untitled.length + " | " + g1.metric + " | " + JSON.stringify(g1.covers));
  check("(1) ⭐ with a title generated for each, the job leaves", !g3, g3 && g3.metric);
  check("(1) and the goal's measure counts the codes with a title", t.titled && t.titled.n === 3 && t.titled.of === 6, JSON.stringify(t.titled));
  check("(1) ⭐ Pick a common subject code names the codes and what a decision frees", hj.name === "Pick a common subject code" && hj.n === 9 && hj.metric === "3 local codes; a decision frees 9 courses for an M-ID", hj.name + " | " + hj.metric);
  check("(1) and the goal's measure counts the courses that wait", h.waits && h.waits.n === 9, JSON.stringify(h.waits));
  check("(2) ⭐ each job keeps the address its history is kept under", tj.to === "#commons/subjects/disagree" && hj.to === "#commons/subjects/held", tj.to + " " + hj.to);
  check("(2) ⭐ and that address lands in College Collections", A.lands(tj.to) === "#commons/lists/local_codes" && A.lands(hj.to) === "#commons/lists/subjects/job/codes", A.lands(tj.to) + " " + A.lands(hj.to));
  check("(3) with no titles file the job leaves, the others stand, and the measure claims no figure", !noT.titles && noT.n > 5 && noT.titled === null, noT.n + " " + JSON.stringify(noT.titled));
  check("(3) with no held file the job leaves, the others stand, and the measure claims no figure", !noH.held && noH.n > 5 && noH.waits === null, noH.n + " " + JSON.stringify(noH.waits));
  check("(4) ⭐ with such titles held it counts only what a decision frees, and says the rest stay held", sj.n === 3 && sj.metric === "2 local codes; a decision frees 3 courses for an M-ID"
    && /^The 6 courses with practicum, seminar, apprenticeship and like titles stay held whatever is decided\./.test(sj.holds), sj.metric + " | " + sj.holds);
  check("(4) ⭐ its note starts at a code a decision frees", s.start === "CD", s.start);
  const bad = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (r[1] || r[2] == null ? "" : "  [" + r[2] + "]")));
  console.log(results.length - bad.length + "/" + results.length + " checks passed");
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e && e.stack || e); process.exit(1); });
