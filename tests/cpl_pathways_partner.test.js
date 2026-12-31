// A partner's own path through CPL Pathways, Cal-JAC's (cpl_pathways_partner.js; Sam, 2026-12-31: "see if you can include
// a Cal-JAC path with it", "our fire statewides include some cal-jac certs and CRs"). THE FAILURE MODE THIS GUARDS: a path
// that counts another issuer's certificate as the committee's, promises a degree whose program is not on file, or states a
// partner's fact with no page beside it.
//   node tests/cpl_pathways_partner.test.js
const fs = require("fs");
const V = require("./cpl_pathways_views_page.js");
const { txt } = V;
const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }

const JAC = "California Joint Apprenticeship Committee (Cal-JAC)", MV = "Moreno Valley College";
const DATA = { colleges: [["Allan Hancock College"], ["Chaffey College"], [MV]], credentials: [
  { t: "Firefighter EMT Certificate", i: JAC, a: [[0, 3, "FIRE 1: 3 hours"], [1, 19, "FIRE 2: 19 hours"]], c: [[2, "EMS 50, FIT 1"]], m: [["M1", 0]] },
  { t: "Paramedic Journeyperson Certificate", i: JAC, a: [[1, 16, "EMT 1: 16 hours"]], c: [[2, "EMS 50"]], m: [["M2", 0]] },
  { t: "Fire Officer Journeyperson Certificate", i: JAC, a: [], c: [[0, "FIRE 9"], [2, "FIT 2"]], m: [["M3", 0]] },
  { t: "Firefighter 1", i: "California State Fire Marshal", a: [[0, 30, "FIRE 5: 30 hours"]], c: [], m: [["M4", 0]] } ] };
const RECS = { "Firefighter EMT Certificate": [{ t: "Building Construction for Fire Protection", u: "3" }, { t: "7.5-14 hours in Emergency Medical Technician", u: "" }], "Paramedic Journeyperson Certificate": [{ t: "Emergency Medical Technician", u: "1" }] };
const ROW = [MV, "41745", "Fire Technology", "Certificate of Achievement"];

async function open(o) {
  o = o || {};
  const p = await V.open(Object.assign({ hash: "#cpl-pathways/partner/" + (o.name || "cal-jac"), credentials: DATA }, o.noCatalog ? { noCredentials: true } : {}));
  const w = p.w, T = w.CPL_PATHWAYS_TAB;
  if (o.recs !== null) w.CPL_STATEWIDE_RECS = RECS;
  w.eval(fs.readFileSync("cpl_pathways_partner_facts.js", "utf8"));
  w.eval(fs.readFileSync("cpl_pathways_partner.js", "utf8"));
  const R = T._roepTable, one = R.index[0];
  if (o.program !== false) R.index = R.index.concat([Object.assign({}, one, { college: ROW[0], control_number: ROW[1], program_title: ROW[2], award: ROW[3] })]);
  T._roepIndexLanded(); await p.settle(); await p.settle();
  const stops = () => [...p.root.querySelectorAll(".cplppt .cplpcr-route strong")].map(txt);
  const rows = (h) => { const b = p.part(h); return b ? [...b.querySelectorAll("tbody tr")] : []; };
  const cell = (tr, l) => txt(tr.querySelector('[data-l="' + l + '"]'));
  return Object.assign(p, { stops, rowsOf: rows, cell });
}

(async () => {
  let p = await open(), r;
  check("⭐ (a) the address opens the partner's page, under its own name and in the trail", p.title() === "Cal-JAC" && /^California Firefighter Joint Apprenticeship Committee\./.test(p.lead()) && /CPL Pathways \/ Cal-JAC$/.test(p.trail()) && p.at() === "#cpl-pathways/partner/cal-jac", [p.title(), p.trail(), p.at()]);
  check("⭐ (a) the path runs from the academy to the bachelor's degree", /^EMT Academy,Statewide Eligibility List,Apprenticeship,Journeyperson,Up to 19 units,Fire Technology,Emergency Management$/.test(p.stops().join()), p.stops());
  r = p.rowsOf("Certificates");
  check("⭐ (b) the certificates are the committee's own, the one most colleges give CPL for first", r.map((t) => txt(t.querySelector("th"))).join() === "Firefighter EMT Certificate,Paramedic Journeyperson Certificate,Fire Officer Journeyperson Certificate", r.map(txt));
  check("⭐ (b) each says its statewide recommendation, course first and then units", p.cell(r[0], "Statewide recommendation") === "Building Construction for Fire Protection, 3 unitsEmergency Medical Technician, 7.5 to 14 units" && p.cell(r[1], "Statewide recommendation") === "Emergency Medical Technician, 1 unit" && p.cell(r[2], "Statewide recommendation") === "None yet", r.map((t) => p.cell(t, "Statewide recommendation")));
  check("(b) and the colleges that give CPL, or hold a course that fits", p.cell(r[0], "CPL") === "2 colleges" && p.cell(r[2], "CPL") === "No college yet" && p.cell(r[2], "Courses that fit") === "2 more colleges", r.map(txt));
  r = p.rowsOf("Colleges that give CPL");
  check("⭐ (c) each college stands once, with each certificate and its units", r.map((t) => txt(t.querySelector("th"))).join() === "Chaffey College,Allan Hancock College" && p.cell(r[0], "Certificates") === "Firefighter EMT Certificate, up to 19 unitsParamedic Journeyperson Certificate, up to 16 units", r.map(txt));
  r = p.part("Bachelor\u2019s degree");
  check("⭐ (d) the college at the end of the path says its courses fit, and that it gives no CPL yet", r && /Its courses fit 3 certificates, with no CPL for them yet\./.test(txt(r)) && [...r.querySelectorAll("tbody tr")].every((t) => p.cell(t, "CPL") === "None yet"), r && txt(r));
  const out = [...p.root.querySelectorAll(".cplppt a")];
  // Sam, 2026-12-31: each certificate opens its own page of the rules, and the facts live in one data file, never in the code.
  const pages = p.rowsOf("Certificates").map((t) => { const a = t.querySelector("a[href*='#page=']"); return txt(t.querySelector("th")) + (a ? a.href.replace(/^.*#page=/, " ") : " none"); });
  check("⭐ (e) each certificate opens its own page of the training outlines, by its whole name", pages.join() === "Firefighter EMT Certificate 27,Paramedic Journeyperson Certificate 33,Fire Officer Journeyperson Certificate 39", pages);
  check("(e) a college finds the office to ask", /Contact for colleges: CALJAC@cpf\.org, 916-648-1717\. Ask to be routed to Education & Training\./.test(txt(p.root)), txt(p.part("Certificates")).slice(-220));
  check("(e) the code holds no fact and no address of the partner's", !/caljac|fctconline|412|15,994/i.test(fs.readFileSync("cpl_pathways_partner.js", "utf8").replace(/\/\*[\s\S]*?\*\//g, "")));
  check("⭐ (e) every fact of the partner's stands beside a link to its page, with the day it was read", out.length === 10 && out.every((a) => /^mailto:/.test(a.href) || /^https:\/\//.test(a.href) && a.rel === "noopener") && [...p.root.querySelectorAll(".cplppt-dl dt")].every((d) => d.querySelector("a")) && /As of December 31, 2026\./.test(txt(p.part("Before college"))), out.map((a) => a.href));
  await p.press("Firefighter EMT Certificate");
  check("⭐ (f) a certificate opens its own page, across the state", p.at() === "#cpl-pathways/credential/Firefighter%20EMT%20Certificate", p.at());
  await p.back();
  check("(f) Back returns to the path", p.title() === "Cal-JAC" && p.at() === "#cpl-pathways/partner/cal-jac", p.at());
  p.rowsOf("Colleges that give CPL")[0].querySelector("td button").click(); await p.settle();
  check("(f) a college's certificate opens at that college", p.at() === "#cpl-pathways/college/Chaffey%20College/credential/Firefighter%20EMT%20Certificate", p.at());
  check("no page error", !p.errors.length, p.errors); p.w.close();

  p = await open({ program: false });
  check("⭐ (d) with the program off file, the path ends at CPL and promises no degree", p.stops().slice(-1)[0] === "Up to 19 units" && !p.part("Bachelor\u2019s degree"), p.stops());
  p.w.close();
  p = await open({ noCatalog: true });
  check("⭐ (g) when the Catalog's file does not load, the page says so and keeps the partner's own stages", /The certificates did not load\. Reload to try again\./.test(txt(p.part("Certificates"))) && p.stops().join() === "EMT Academy,Statewide Eligibility List,Apprenticeship" && !p.part("Colleges that give CPL"), p.stops());
  p.w.close();
  p = await open({ name: "no-such" });
  check("(g) a name with no path says so", /No partner\u2019s path has this name\./.test(txt(p.root)) && !p.errors.length, p.errors); p.w.close();

  p = await V.open({ unasked: true, credentials: DATA });
  p.w.eval(fs.readFileSync("cpl_pathways_partner_facts.js", "utf8"));
  p.w.eval(fs.readFileSync("cpl_pathways_partner.js", "utf8"));
  await p.side("Partner"); await p.press("Cal-JAC firefighters");
  check("⭐ (h) the partner's card opens the path", p.title() === "Cal-JAC" && p.at() === "#cpl-pathways/partner/cal-jac", [p.title(), p.at()]); p.w.close();

  const bad = results.filter((x) => !x[1]);
  results.forEach((x) => console.log((x[1] ? "ok   " : "FAIL ") + x[0] + (x[1] ? "" : "  " + JSON.stringify(x[2] === undefined ? "" : x[2]).slice(0, 500))));
  console.log((results.length - bad.length) + "/" + results.length + " passed");
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
