// A credential's cross-referenced common subjects in the Exhibits List (Sam, 2026-12-07 5:49 AM PT: tag the sheet metal
// exhibits with plumbing as well). cross_ref_subjects on _CREDENTIAL_REVIEW::<title> holds a JSON array of common
// subject codes beside subj_override; kb/_exhibit_common_subjects_load.py --filing dec7_2026-12-07 loads 27 of them.
// Guards:
//   (1) the List asks kb_curation for cross_ref_subjects;
//   (2) the row shows the primary, then each cross-reference as a secondary chip ("also PLMB");
//   (3) the search bar finds a credential by its cross-referenced subject;
//   (4) the Common SUBJ column's filter finds it too;
//   (5) the primary stays the subject: the No Common SUBJ filter and listSubj() read subj_override alone, and a
//       credential whose only code is a cross-reference still counts as having no common subject;
//   (6) the field's rules on read: each code once, never the primary, an unreadable value reads none;
//   (7) subject counts keep the primary: nothing outside the List and the loader reads cross_ref_subjects.
// Run from repo root: `npm test` (or `node tests/exhibits_list_cross_ref.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").trim(); }
const src = fs.readFileSync("exhibits.js", "utf8");

const SHME = "UA Local 342 Plumbers and Pipefitters Apprenticeship — SHME 100";
const CREDREF = { _generated_at: "2026-12-07T06:19:00+00:00", unified_titles: [
  { ut: SHME, issuer: "", cpl_types: [], raw_count: 1, articulations: [] },
  { ut: "Residential Plumbing", issuer: "", cpl_types: [], raw_count: 1, articulations: [] },
  { ut: "Doubled Codes", issuer: "", cpl_types: [], raw_count: 1, articulations: [] },
  { ut: "Unreadable Codes", issuer: "", cpl_types: [], raw_count: 1, articulations: [] },
  { ut: "Cross Only", issuer: "", cpl_types: [], raw_count: 1, articulations: [] },
  { ut: "Payroll Accounting", issuer: "", cpl_types: [], raw_count: 1, articulations: [] }
] };
const P = "_CREDENTIAL_REVIEW::";
const OVERLAY = [
  { course_id: P + SHME, field: "subj_override", value: "SMTL", reviewed_at: "2026-12-07" },
  { course_id: P + SHME, field: "cross_ref_subjects", value: "[\"PLMB\"]", reviewed_at: "2026-12-07" },
  { course_id: P + "Residential Plumbing", field: "subj_override", value: "PLMB", reviewed_at: "2026-12-07" },
  { course_id: P + "Doubled Codes", field: "subj_override", value: "SMTL", reviewed_at: "2026-12-07" },
  { course_id: P + "Doubled Codes", field: "cross_ref_subjects", value: "[\"SMTL\",\"PLMB\",\"PLMB\"]", reviewed_at: "2026-12-07" },
  { course_id: P + "Unreadable Codes", field: "subj_override", value: "ELEC", reviewed_at: "2026-12-07" },
  { course_id: P + "Unreadable Codes", field: "cross_ref_subjects", value: "PLMB, not json", reviewed_at: "2026-12-07" },
  { course_id: P + "Cross Only", field: "cross_ref_subjects", value: "[\"PLMB\"]", reviewed_at: "2026-12-07" },
  { course_id: P + "Payroll Accounting", field: "subj_override", value: "ACCT", reviewed_at: "2026-12-07" }
];

function load(hash) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="exhibits-root">Loading</div></body></html>',
    { url: "https://example.org/" + (hash || "#exhibits/list"), runScripts: "dangerously" });
  const w = dom.window, calls = [];
  w.fetch = function (url) {
    url = String(url);
    calls.push(url);
    const ok = function (o) { return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(JSON.parse(JSON.stringify(o))); } }); };
    if (url === "kb/exhibits_review.json") return ok({ schema: 1, written_at: "2026-12-07T05:22:00Z", sources: {}, tiles: {}, steps: {}, colleges: [], held: [] });
    if (url === "kb/exhibits_adoption.json") return ok({ schema: 1, cip_sectors: {}, colleges: [], credentials: {} });
    if (/\/rest\/v1\/kb_curation/.test(url) && /subj_override/.test(url)) return ok(OVERLAY);
    if (/\/rest\/v1\/kb_curation/.test(url)) return ok([]);
    return Promise.resolve({ ok: false, status: 404, json: function () { return Promise.resolve({}); } });
  };
  const sess = { access_token: "a.b.c", email: "sam@example.org" };
  w.CPL_SESSION = { ensureFresh: function () { return Promise.resolve(sess); },
    authHeaders: function () { return { apikey: "anon-key", Authorization: "Bearer anon-key" }; } };
  w.CPL_TABS = { loadScript: function (s, name, cb) {
    if (s === "commons_list.js") { const e = w.document.createElement("script"); e.textContent = fs.readFileSync("commons_list.js", "utf8"); w.document.body.appendChild(e); }
    if (s === "credential_reference_data.js") w[name] = JSON.parse(JSON.stringify(CREDREF));
    setTimeout(cb, 0);
  } };
  const s = w.document.createElement("script"); s.textContent = src; w.document.body.appendChild(s);
  return { w: w, d: w.document, M: w.CPL_EXHIBITS, calls: calls };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() { for (let i = 0; i < 10; i++) await tick(); }
function rows(d) { return Array.from(d.querySelectorAll(".exh-l-table tbody tr:not(.exh-l-editrow)")); }
function titles(d) { return rows(d).map((r) => txt(r.children[2]).split("collides")[0].trim()).sort(); }

(async function () {
  const t = load();
  await t.M.boot(); await settle();
  const heads = Array.from(t.d.querySelectorAll(".exh-l-table th")).map(txt);
  const col = heads.indexOf("Common SUBJ");
  check("the List has its Common SUBJ column", col > -1, heads.join(","));
  check("the fixture's six credentials are listed", rows(t.d).length === 6, titles(t.d).join(" | "));
  check("(1) the List asks kb_curation for cross_ref_subjects",
    t.calls.some((u) => /kb_curation/.test(u) && /cross_ref_subjects/.test(u)), t.calls.join(" "));

  const cell = {};
  rows(t.d).forEach(function (r) { cell[txt(r.children[2]).split("collides")[0].trim()] = r.children[col]; });
  const shme = cell[SHME];
  const chips = shme ? Array.from(shme.querySelectorAll(".exh-xref")) : [];
  check("(2) a cross-referenced subject shows as one secondary chip", chips.length === 1 && txt(chips[0]) === "also PLMB",
    shme && shme.innerHTML);
  check("(2) the primary comes first, in its own words", shme && /^SMTL\s+also PLMB$/.test(txt(shme)), shme && txt(shme));
  check("(2) the chip says what it is on hover", chips.length === 1 && chips[0].getAttribute("title") === "Cross-referenced common subject PLMB");
  check("(2) a credential with no cross-reference shows its subject alone, no chip",
    txt(cell["Payroll Accounting"]) === "ACCT" && !cell["Payroll Accounting"].querySelector(".exh-xref"));

  // (6) the field's rules on read
  const dbl = cell["Doubled Codes"] ? Array.from(cell["Doubled Codes"].querySelectorAll(".exh-xref")).map(txt) : null;
  check("(6) each cross-reference once, and the primary never repeated as one", dbl && dbl.join("|") === "also PLMB", JSON.stringify(dbl));
  check("(6) an unreadable cross_ref_subjects reads none", cell["Unreadable Codes"] && txt(cell["Unreadable Codes"]) === "ELEC"
    && !cell["Unreadable Codes"].querySelector(".exh-xref"));

  // (3) the search bar
  const q = t.d.querySelector("input.exh-search, input[type=search]");
  check("the List has its search bar", !!q);
  if (q) {
    q.value = "PLMB"; q.dispatchEvent(new t.w.Event("input", { bubbles: true }));
    await new Promise((r) => setTimeout(r, 400)); await settle();
    check("(3) searching PLMB finds the cross-referenced credentials beside the PLMB primary",
      titles(t.d).join(" | ") === ["Cross Only", "Doubled Codes", "Residential Plumbing", SHME].sort().join(" | "), titles(t.d).join(" | "));
    q.value = ""; q.dispatchEvent(new t.w.Event("input", { bubbles: true }));
    await new Promise((r) => setTimeout(r, 400)); await settle();
  }

  // (4) the Common SUBJ column's filter
  const cf = t.d.getElementById("exh-l-cf-" + (col - 2));
  check("the Common SUBJ column has its filter", cf && cf.getAttribute("aria-label") === "Filter Common SUBJ", cf && cf.getAttribute("aria-label"));
  if (cf) {
    cf.value = "plmb"; cf.dispatchEvent(new t.w.Event("input")); await settle();
    check("(4) ⭐ filtering the Common SUBJ column by PLMB finds the sheet metal credential with its cross-reference",
      titles(t.d).indexOf(SHME) > -1 && titles(t.d).indexOf("Residential Plumbing") > -1 && titles(t.d).indexOf("Payroll Accounting") === -1,
      titles(t.d).join(" | "));
    cf.value = ""; cf.dispatchEvent(new t.w.Event("input")); await settle();
  }

  // (5) the primary stays the subject
  const at = load("#exhibits/list/nosubj");
  await at.M.boot(); await settle();
  check("(5) ⭐ a cross-reference alone is no common subject: No Common SUBJ lists the credential with only a cross-reference",
    titles(at.d).join(" | ") === "Cross Only", titles(at.d).join(" | "));

  // (7) subject counts keep the primary: the field is read by the List and written by the loader, nowhere else.
  const readers = [];
  (function walk(dir) {
    fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
      const p = dir + "/" + e.name;
      if (e.isDirectory()) { if (!/^(\.git|node_modules|tests|docs|kb\/reference|kb\/exhibit_subject_out)$/.test(p.replace(/^\.\//, ""))) walk(p); return; }
      if (!/\.(js|py)$/.test(e.name)) return;
      if (/cross_ref_subjects/.test(fs.readFileSync(p, "utf8"))) readers.push(p.replace(/^\.\//, ""));
    });
  })(".");
  check("(7) ⭐ only the Exhibits List and the loader name cross_ref_subjects (no subject count reads it)",
    readers.sort().join(",") === "exhibits.js,kb/_exhibit_common_subjects_load.py", readers.join(","));

  let fail = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "ok   " : "FAIL ") + n + (ok || !why ? "" : "  -- " + why)); if (!ok) fail++; });
  console.log("\n" + (results.length - fail) + "/" + results.length + " checks passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
