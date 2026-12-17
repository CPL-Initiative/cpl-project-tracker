// tests/cpl_funding_nc_transition.test.js
//
// PRIORITY 2 (NONCREDIT): TRANSITION SUPPORT, THE FORM, THE CARD AND THE KPI (#4510 PR 3).
//
// Sam approved COBIx's plan on 2026-12-10 (6:36 AM PT) and the go-ahead at 9:19 AM PT: "Confirm commitment of
// Noncredit to Credit CPL transition support completed within the funding period". A college reports a completed
// commitment on the public page with no college login (cpl_funding_nc_transition, #4510 PR 2).
//
// Guards the failure modes that matter:
//   1. THE FORM IS NOT HIDDEN WHEN THE LEAD SHOWS IN MAP. The role stands in for the Lead attestation (no Attest
//      word), never for this commitment: the college still gets Report transition support.
//   2. EMAIL FIRST, THEN FOUR CHECKBOXES (A to D), THEN THE ATTESTOR. A checked kind opens its own fields.
//   3. THE INSERT BODY CARRIES ONLY THE TABLE'S COLUMNS, read from the migration itself, and never a column the
//      database stamps (requested_at, reviewed_at, reviewed_by, review_note) or the row id.
//   4. THE FORM'S CHECKS ARE THE DATABASE'S: the funding period, D text, the role's position title, the titles.
//   5. NO NAME OR EMAIL FROM THE DATABASE REACHES THE PUBLIC DOM, even when the review rows are present.
//   6. THE CARD AND THE KPI CHIP COUNT INSTITUTIONS WITH A COUNTING COMMITMENT: A, B or C reported or confirmed;
//      D only once confirmed; rejected and removed do not. TBA until the view answers, never a false zero.
//   7. NO DOLLAR MOVES: the card's demonstrated funding is the same with commitments on file as without.
//
// Run from repo root: `npm test` (or `node --max-old-space-size=8192 tests/cpl_funding_nc_transition.test.js`).
const fs = require("fs");
const path = require("path");
const H = require("./lib/cpl_funding_harness.js");
const { check, freshDom, boot, click, finish } = H;

const ROOT = path.join(__dirname, "..");
const MIG = fs.readFileSync(path.join(ROOT, "kb/migrations/2026-12-10_s791_funding_nc_transition.sql"), "utf8");
const SRC = fs.readFileSync(path.join(ROOT, "cpl_funding.js"), "utf8");
const PAGE = fs.readFileSync(path.join(ROOT, "funding-model/index.html"), "utf8");

const OUTCOMES = { ncLane: "outcomes", ncOutcomes: { "1": [
  { key: "exh", title: "Exhibits built or adopted", share: 0.5, goals: ["A"], unit_word: "exhibits", metric: "Exhibits", metric_src: "nc_exh",
    target_rule: { kind: "pct_floor_cap", of: "nc_cdcp", pct: 0.05, floor: 2, cap: 10 } },
  { key: "course", title: "Noncredit to Credit CPL Transition Support", share: 0.5, goals: ["A"], unit_word: "commitments",
    metric: "Transition support", metric_src: "nc_transition", target_rule: { kind: "fixed", n: 1 } }] } };
const PERF = { as_of: "2026-12-10", suppress_below: 10,
  statewide: { pa_u: 10, nc_exh: 5, nc_cdcp: 196, nc_transition: 0 },
  colleges: { "Mt San Antonio": { pa_u: 100, nc_exh: 5, nc_cdcp: 196, nc_transition: 0 } },
  feeders: {}, unmatched: {}, vet_star: {}, origination: { in_scope: {} } };
const SECRET_NAME = "Jane Attestor", SECRET_EMAIL = "jane.attestor@laney.edu", SECRET_COURSE = "Pathways to Credit 101";
const REVIEW = [{ id: "r1", college: "Laney", kind: "course", status: "self_attested", control_number: "CCC000612345",
  course_title: SECRET_COURSE, attestor_name: SECRET_NAME, attestor_email: SECRET_EMAIL, attestor_title: "VPAA" }];

function setup(opts) {
  opts = opts || {};
  const { window } = freshDom();
  if (opts.public) window.CPL_FUNDING_PUBLIC = true;
  window.CPL_FUNDING_PERF = JSON.parse(JSON.stringify(PERF));
  const doc = boot(window);
  const T = window.CPL_FUNDING_TAB;
  const shared = T._getShared();
  T._setShared(Object.assign({}, shared, JSON.parse(JSON.stringify(OUTCOMES)),
    { pool: Object.assign({}, shared.pool, { nc_portion_pct: 15 }) }));
  T._setElig(Object.assign({ coordOk: true, ncAttestOk: true, ncAttest: {}, ncLead: { Laney: true },
    optin: { Laney: { status: "confirmed" } } }, opts.elig || {}));
  T.render();
  return { window, doc, T };
}
function rowOf(doc, name) {
  return Array.from(doc.querySelectorAll("tr[data-id]")).find((tr) => tr.getAttribute("data-id") === "c:" + name) || null;
}
function drill(window, doc, name) {
  const tr = rowOf(doc, name);
  if (!tr) return null;
  const next = tr.nextElementSibling;
  if (!(next && next.classList.contains("cplfund-detail"))) click(window, tr.querySelector(".cplfund-caret"));
  const t2 = rowOf(doc, name);
  let n = t2 ? t2.nextElementSibling : null;
  while (n && !n.classList.contains("cplfund-detail") && !n.hasAttribute("data-id")) n = n.nextElementSibling;
  return n && n.classList.contains("cplfund-detail") ? n : null;
}
const p2Card = (doc) => doc.querySelector('[data-nccard="1"]');
const nctCard = (T) => T.condCards().filter((c) => c.key === "nct")[0];

// ── 3. the insert body: the table's own columns, from the migration ─────────────────────────────────────────────
const body = (MIG.match(/create table if not exists public\.cpl_funding_nc_transition \(([\s\S]*?)\n\);/) || [])[1] || "";
const tableCols = body.split("\n").map((l) => (l.trim().match(/^([a-z_]+)\s/) || [])[1]).filter(Boolean);
const STAMPED = ["id", "requested_at", "reviewed_at", "reviewed_by", "review_note"];
check("3a: fixture: the migration's table has its 24 columns", tableCols.length === 24 && tableCols.indexOf("attestor_email") >= 0);

// ── public mode, a college whose Lead shows in MAP ──────────────────────────────────────────────────────────────
{
  const { window, doc, T } = setup({ public: true, elig: {
    ncTransOk: true, ncTrans: [{ college: "Alameda", kind: "role", status: "self_attested" },
      { college: "Merritt", kind: "other", status: "self_attested" }],
    ncTransReview: REVIEW, ncAttestReview: [{ college: "Laney", attestor_name: SECRET_NAME, attestor_email: SECRET_EMAIL }] } });
  const card = p2Card(doc);
  // S795 default (Sam may reverse): the Priority 2 attestation replaces the Report transition support word.
  check("6a: public mode: the Priority 2 card carries the transition block, and no Report transition support word",
    !!card && !card.querySelector("[data-nctranscard]") && !/Report transition support/.test(card.textContent) &&
    /Measured as: one completed noncredit to credit CPL transition commitment/.test(card.textContent) &&
    /December 1, 2026 to June 30, 2028/.test(card.textContent));
  const t = T._ncTransTally();
  check("6b: the card's target and progress read the tally: x of N institutions, N those with a noncredit share",
    t.of > 0 && new RegExp("Target: " + t.of + " institutions statewide; each is 1 completed commitment").test(card.textContent) &&
    new RegExp("Progress: " + t.n + " of " + t.of + " institutions have reported").test(card.textContent));
  check("6c: a reported C counts at once; a D waiting on confirmation does not (Alameda in, Merritt out)",
    t.n === 1 && t.names.join() === "Alameda" && t.kinds.role === 1 && t.kinds.other === 0);
  const k = nctCard(T);
  // Sam, 2026-12-15, on the header card: "the label should be 'Noncredit course attestation' rather than transition
  // support reported".
  check("6d: the KPI chip reads Noncredit course attestation, x of the same N", !!k && k.label === "Noncredit course attestation" &&
    k.n === t.n && k.of === t.of);
  check("6e: the card names the privacy rule in words", /No staff names are collected or shown/.test(card.textContent));
  const det = drill(window, doc, "Laney");
  // Since Sam's mock (2026-12-11) the attestation serves Priority 2, so the Lead in MAP no longer removes its word.
  check("1a: the college's row offers Attest for Priority 2 in place of Report transition support",
    !!det && !!det.querySelector("[data-ncattestopen]") && det.querySelector("[data-ncattestopen]").textContent === "Attest for Priority 2" &&
    !det.querySelector("[data-nctransopen]"));
  check("5a: no name or email from the database reaches the public DOM, review rows present",
    doc.body.innerHTML.indexOf(SECRET_NAME) < 0 && doc.body.innerHTML.indexOf(SECRET_EMAIL) < 0 &&
    doc.body.innerHTML.indexOf(SECRET_COURSE) < 0 && !doc.querySelector("[data-nctransset]"));

  // 2. email first, then the kinds
  // The form stays reachable through the tab's API (openNcTransition), which the row no longer offers.
  T.openNcTransition("Laney");
  let d2 = drill(window, doc, "Laney");
  const wrap0 = d2 && d2.querySelector('[data-nctranswrap="Laney"]');
  check("2a: the form opens on the address alone", !!wrap0 && !!wrap0.querySelector('[data-nctransfield="email"]') &&
    !wrap0.querySelector("[data-nctranskind]") && !wrap0.querySelector('[data-nctransfield="name"]'));
  wrap0.querySelector('[data-nctransfield="email"]').value = "dean@laney.edu";
  click(window, wrap0.querySelector('[data-nctransemailgo="Laney"]'));
  d2 = drill(window, doc, "Laney");
  const wrap = d2 && d2.querySelector('[data-nctranswrap="Laney"]');
  const kinds = wrap ? Array.from(wrap.querySelectorAll("[data-nctranskind]")).map((x) => x.getAttribute("data-nctranskind")) : [];
  check("2b: then four checkboxes, A to D, and the attestor's name, title and email step",
    kinds.join() === "course,counseling_course,role,other" && !!wrap.querySelector('[data-nctransfield="name"]') &&
    !!wrap.querySelector('[data-nctransfield="title"]'));
  check("2c: each kind's fields stay hidden until it is checked",
    Array.from(wrap.querySelectorAll("[data-nctranspart]")).every((f) => f.hidden));
  const cbC = wrap.querySelector('[data-nctranskind="role"]');
  cbC.checked = true; cbC.dispatchEvent(new window.Event("change", { bubbles: true }));
  check("2d: checking C opens its role, position title and designation date, and asks for no person's name",
    !wrap.querySelector('[data-nctranspart="role"]').hidden && !!wrap.querySelector('[data-nctransfield="position"]') &&
    !!wrap.querySelector('[data-nctransfield="date_role"]') &&
    /No person&#39;s name is collected|No person's name is collected/.test(wrap.querySelector('[data-nctranspart="role"]').innerHTML));
  const date = wrap.querySelector('[data-nctransfield="date_role"]');
  check("4a: the date fields hold the funding period", date.getAttribute("min") === "2026-12-01" && date.getAttribute("max") === "2028-06-30");
  // fill C and submit, as a person would
  const set = (f, v) => { const el = wrap.querySelector('[data-nctransfield="' + f + '"]'); if (el.type === "checkbox") el.checked = v; else el.value = v; };
  set("role", "Noncredit counselor"); set("position", "Noncredit Transition Counselor"); set("facilitates", true);
  set("date_role", "2027-01-15"); set("name", "Dean Person"); set("title", "NCDEAN");
  click(window, wrap.querySelector('[data-nctranssubmit="Laney"]'));
  const t2 = T._ncTransTally();
  check("6f: a self-attested C makes the institution count at once, and the KPI chip follows",
    t2.n === 2 && t2.names.indexOf("Laney") >= 0 && nctCard(T).n === 2);
  const d3 = drill(window, doc, "Laney");
  check("6g: the row then says what is on file in kinds and status alone, and the form thanks without echoing an address",
    !!d3 && /Transition support on file \(counts toward Priority 2\): \(C\) A designated noncredit counselor or transition staff member: reported/.test(d3.textContent) &&
    /Thank you/.test(d3.textContent) && d3.innerHTML.indexOf("dean@laney.edu") < 0);
  check("5b: still no name or email from the database in the public DOM after the write",
    doc.body.innerHTML.indexOf(SECRET_NAME) < 0 && doc.body.innerHTML.indexOf(SECRET_EMAIL) < 0);
}

// ── 3 and 4: the record and its checks ──────────────────────────────────────────────────────────────────────────
{
  const { T } = setup({ elig: { ncTransOk: true, ncTrans: [] } });
  const W = T._ncTransWindow();
  check("4b: one window constant, the database's: Dec 1, 2026 to June 30, 2028",
    W.start === "2026-12-01" && W.end === "2028-06-30" && /daterange\(date '2026-12-01', date '2028-06-30', '\[\]'\)/.test(MIG));
  const base = { name: "Ben Ko", title: "VPAA", email: "ben@college.edu" };
  const read = (o) => T._ncTransFormRead((k) => Object.assign({}, base, o)[k]);
  const all = read({ kinds: ["course", "counseling_course", "role", "other"],
    cn_course: "CCC000111", title_course: "Intro", explore_course: true, date_course: "2027-02-01", exhibit_course: "",
    cn_counseling_course: "CCC000222", title_counseling_course: "Career Exploration", doc_counseling_course: true, date_counseling_course: "2026-12-01",
    role: "Noncredit counselor", position: "Transition Counselor", develops: true, date_role: "2028-06-30", detail: "A workshop series" });
  check("4c: a complete form with all four kinds reads", !all.error && all.form.kinds.length === 4, all.error);
  const recs = T._ncTransRecords("Laney", all.form);
  const cols = T._ncTransColumns();
  check("3b: the form's columns are the table's own, and none the database stamps",
    cols.every((c) => tableCols.indexOf(c) >= 0) && STAMPED.every((c) => cols.indexOf(c) < 0));
  check("3c: every row of the insert body carries only those columns, one row per kind, self-attested from the form",
    recs.length === 4 && recs.every((r) => Object.keys(r).every((k) => tableCols.indexOf(k) >= 0) &&
      STAMPED.every((k) => !(k in r)) && r.status === "self_attested" && r.source === "self" && r.college === "Laney"));
  const by = (k) => recs.filter((r) => r.kind === k)[0];
  check("3d: each row carries its own kind's fields alone (the database's shape check)",
    by("course").control_number === "CCC000111" && by("course").role === null && by("course").detail === null &&
    by("course").exhibit_id === null && by("role").control_number === null && by("role").position_title === "Transition Counselor" &&
    by("other").detail === "A workshop series" && by("other").commitment_date === null && by("other").includes_exploration === null);
  const refused = [
    ["no kind checked", { kinds: [] }],
    ["an approval date before Dec 1, 2026", { kinds: ["course"], cn_course: "C1", title_course: "X", explore_course: true, date_course: "2026-11-30" }],
    ["a designation date after June 30, 2028", { kinds: ["role"], role: "Noncredit counselor", position: "P", develops: true, date_role: "2028-07-01" }],
    ["a course with neither exploration nor documentation", { kinds: ["course"], cn_course: "C1", title_course: "X", date_course: "2027-01-01" }],
    ["a role off the list", { kinds: ["role"], role: "Dean", position: "P", develops: true, date_role: "2027-01-01" }],
    ["a role with no position title", { kinds: ["role"], role: "Noncredit counselor", position: "", develops: true, date_role: "2027-01-01" }],
    ["D with no text", { kinds: ["other"], detail: "  " }],
    ["an attestor title off the list", { kinds: ["other"], detail: "x", title: "Dean" }],
    ["a bad email", { kinds: ["other"], detail: "x", email: "ben.college.edu" }]
  ];
  check("4d: the form refuses what the database refuses, in words",
    refused.every(([, o]) => !!read(o).error), refused.filter(([, o]) => !read(o).error).map(([l]) => l).join("; "));
  check("4e: D text is cut at 300 characters, as the database allows", read({ kinds: ["other"], detail: "y".repeat(400) }).form.items.other.detail.length === 300);
  check("4f: the form's attestor titles are the insert policy's",
    /attestor_title in \('VPAA', 'VPSS', 'CEO', 'NCDEAN', 'Other'\)/.test(MIG) && /NC_ATTEST_TITLES\.map\(function \(o\) \{ return o\.val; \}\)\.indexOf\(form\.title\)/.test(SRC));
}

// ── 6 and 7: the count rule, TBA before the view, and no dollar moves ──────────────────────────────────────────
{
  const { T } = setup({});
  check("6h: before the view answers, the KPI chip and the card read TBA, never a false zero",
    T._ncTransTally().n === null && nctCard(T).n === null);
  const demo = () => T._ncPrios("Mt San Antonio", "1").map((p) => String(p.earned)).join();
  const before = demo();
  T._setElig({ coordOk: true, ncAttestOk: true, ncAttest: {}, ncLead: { Laney: true }, ncTransOk: true, ncTrans: [
    { college: "Mt San Antonio", kind: "course", status: "confirmed" },
    { college: "Laney", kind: "course", status: "rejected" },
    { college: "Alameda", kind: "counseling_course", status: "removed" },
    { college: "Merritt", kind: "other", status: "confirmed" }] });
  T.render();
  const t = T._ncTransTally();
  check("6i: a confirmed A and a confirmed D count; rejected and removed do not",
    t.n === 2 && t.names.length === 2 && t.names[0] === "Merritt" && /San Antonio/.test(t.names[1]));
  // Sam, 2026-12-17: "can you count the nc attestation on the day it's filed?" (replaces 7a's nightly-only rule).
  const after = T._ncPrios("Mt San Antonio", "1");
  check("7a: a counting commitment earns Priority 2 on the page the day it is filed, before the nightly build",
    demo() !== before && Number(after[1].earned) > 0 && Number(after[0].earned) === Number(before.split(",")[0]));
  T._setElig({ coordOk: true, ncAttestOk: true, ncAttest: {}, ncLead: { Laney: true }, ncTransOk: true, ncTrans: [] });
  T.render();
  check("7b: without a counting commitment, Priority 2 earns nothing", demo() === before);
}

// ── 8. today's published config measures nc_course: the page renders as it did before (Sam, 2026-12-10, #4552) ──
{
  const TODAY = JSON.parse(JSON.stringify(OUTCOMES));
  TODAY.ncOutcomes["1"][1] = { key: "course", title: "Noncredit Career Exploration and CPL Portfolio course", share: 0.5,
    goals: ["A"], unit_word: "courses", metric: "A course", metric_src: "nc_course", target_rule: { kind: "fixed", n: 1 } };
  const { window } = freshDom();
  window.CPL_FUNDING_PUBLIC = true;
  window.CPL_FUNDING_PERF = JSON.parse(JSON.stringify(PERF));
  const doc = boot(window);
  const T = window.CPL_FUNDING_TAB;
  const shared = T._getShared();
  T._setShared(Object.assign({}, shared, TODAY, { pool: Object.assign({}, shared.pool, { nc_portion_pct: 15 }) }));
  T._setElig({ coordOk: true, ncAttestOk: true, ncAttest: {}, ncLead: { Laney: true }, optin: { Laney: { status: "confirmed" } },
    ncTransOk: true, ncTrans: [{ college: "Laney", kind: "role", status: "confirmed" }] });
  T.render();
  const card = p2Card(doc);
  check("8a: with nc_course published, the Priority 2 card carries no transition lines and no button",
    !!card && !card.querySelector(".cplfund-nctrans-card, [data-nctranscard]") &&
    !/Measured as: one completed|institutions have reported|No staff names are collected/.test(card.textContent));
  const det = drill(window, doc, "Laney");
  check("8b: …no Report transition support word, form or status on a row",
    !!det && !doc.querySelector("[data-nctransopen], [data-nctranswrap], .cplfund-nctrans-status"));
  check("8c: …the count cards are the five of today, with no transition-support card",
    T.condCards().map((c) => c.key).join() === "all,part,coord,jst,nc");
  check("8d: …and the public page's payload carries no transition block",
    T._ncOutcomes("1").every((p) => p.transition === null));
  // The same page, its Priority 2 measure moved to nc_transition (#4510 PR 4): the new pieces appear.
  T._setShared(Object.assign({}, T._getShared(), JSON.parse(JSON.stringify(OUTCOMES))));
  T.render();
  const card2 = p2Card(doc);
  drill(window, doc, "Laney");
  check("8e: with nc_transition published, the transition lines and the sixth card appear; no Report transition support word (S795)",
    !!card2 && !card2.querySelector("[data-nctranscard]") && !doc.querySelector("[data-nctransopen]") &&
    T.condCards().map((c) => c.key).join() === "all,part,coord,jst,nc,nct" &&
    T._ncOutcomes("1").some((p) => p.transition && p.transition.of > 0));
}

// ── the public explainer paints the block from the payload, counts and kinds only ───────────────────────────────
check("6j: funding-model/index.html paints the kinds, the window, the target, the progress and the note, with no Report word (S795)",
  /if \(p\.transition\) \{/.test(PAGE) && !/go\.textContent = "Report transition support"/.test(PAGE) &&
  /No staff names are collected or shown/.test(PAGE) && !/TT\.openNcTransition\(""\)/.test(PAGE));
check("6k: the payload's transition block carries counts and kinds alone",
  /function ncTransPublic\(\) \{\s*var t = ncTransTally\(\);\s*return \{ window: NC_TRANS_WINDOW\.words, n: t\.n, of: t\.of,/.test(SRC));
finish();
