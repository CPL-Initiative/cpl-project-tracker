// tests/cpl_funding_nc_institution_names.test.js
//
// MAP'S NAME FOR A STANDALONE NONCREDIT INSTITUTION REACHES ITS FUNDING ROW, AND THE ROW IS NAMED AS EVERY OTHER
// (Sam, 2026-12-16, S819): "yesterday we added the noce nc lead to map so it would show up on the cpl funding
// dash ... it's not there ... the row listing of 'NOCE NC Only' doesn't look good. change it to 'North Orange
// Continuing Ed.' and make the name format match the others (like a blue link...which leads to their landing
// page). Don't tag them with NC Only. Do the same thing for SD Continuing Ed."
//
// The cause: the funding rows are keyed "NOCE" and "SD Cont. Ed", MAP lists the institutions as "North Orange
// Continuing Education" and "San Diego College of Continuing Education" (each with a "... Credit" twin), and the
// short-name resolver answers "North Orange Adult" and "San Diego Adult". The join went through the short name
// alone, so MAP's rows never reached the funding rows: no lead, no landing page, no contacts.
//
// What fails without the fix:
//   1. NOCE's Noncredit CPL Lead in MAP and its landing page do not reach its row; SD Cont. Ed's page does not.
//   2. A "Credit" twin row that holds nothing erases or pre-empts the main row's answer, in one order or the other.
//   3. The row reads "NOCE" or "SD Cont. Ed", or its name is not the landing-page link the other rows carry.
//   4. An "NC only" chip is on the page.
//   5. Calbright or Mt. San Antonio lose what they had.
//   6. A max award moves because a name changed.
//   7. The workspace cannot match MAP's people to NOCE (its key and shown name match neither MAP spelling).
//
// The fixture is map_coordinator_summary() as it answered on 2026-12-16 (booleans only, no person).
// Run from repo root: `npm test` (or `node --max-old-space-size=12288 tests/cpl_funding_nc_institution_names.test.js`).
const fs = require("fs");
const path = require("path");
const H = require("./lib/cpl_funding_harness.js");
const { check, freshDom, finish } = H;

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const SHORT = read("college_short_names.js");
const DATA = read("cpl_funding_data.js");
const SRC = read("cpl_funding.js");
const WS = read("csm_workspace.js");

const OUTCOMES = { ncLane: "outcomes", ncOutcomes: { "1": [
  { key: "exh", title: "Exhibits built or adopted", share: 0.5, goals: ["A"], unit_word: "exhibits", metric: "Exhibits", metric_src: "nc_exh",
    target_rule: { kind: "pct_floor_cap", of: "nc_cdcp", pct: 0.05, floor: 2, cap: 10 } },
  { key: "course", title: "A noncredit CPL course", share: 0.5, goals: ["A"], unit_word: "courses", metric: "A course", metric_src: "nc_transition",
    target_rule: { kind: "fixed", n: 1 } }] } };

const R = (college, coord, primary, page, assistant, lead) => ({ college, has_coordinator: coord, has_primary_contact: primary,
  has_landing_page: page, has_cpl_assistant: assistant, has_nc_cpl_lead: lead, nc_lead_title_near: false, last_synced: "2026-12-16T06:10:00Z" });
const NOCE = R("North Orange Continuing Education", false, true, true, false, true);
const NOCE_CR = R("North Orange Continuing Education Credit", false, false, false, false, false);
const SD = R("San Diego College of Continuing Education", false, true, true, false, false);
const SD_CR = R("San Diego College of Continuing Education Credit", false, false, true, false, false);
const CAL = R("Calbright College Non-Credit", true, true, true, true, true);
const CAL_CR = R("Calbright College Credit", false, false, true, false, false);
const MTSAC = R("Mt. San Antonio College", true, true, true, true, true);

const U = { noce: "https://cpldashboardcccco.azurewebsites.net/noce", sd: "https://cpldashboardcccco.azurewebsites.net/sdcce",
  sdCr: "https://cpldashboardcccco.azurewebsites.net/sdcce-credit", cal: "https://cpldashboardcccco.azurewebsites.net/calbright",
  calCr: "https://cpldashboardcccco.azurewebsites.net/calbright-credit", mtsac: "https://cpldashboardcccco.azurewebsites.net/mtsac" };
const C = (college, url) => ({ college, cpl_coordinator: "", landing_page_url: url });
const CONTACTS = {
  main: [C("North Orange Continuing Education", U.noce), C("San Diego College of Continuing Education", U.sd),
    C("Calbright College Non-Credit", U.cal), C("Mt. San Antonio College", U.mtsac)],
  twin: [C("North Orange Continuing Education Credit", ""), C("San Diego College of Continuing Education Credit", U.sdCr),
    C("Calbright College Credit", U.calCr)] };

// One page: the real short-name resolver loaded, as on the site (the shared harness boots without it).
function make(o) {
  const { window } = freshDom();
  if (o.pub) window.CPL_FUNDING_PUBLIC = true;
  window.eval(SHORT); window.eval(DATA); window.eval(SRC);
  const T = window.CPL_FUNDING_TAB;
  T.boot();
  if (!o.origination) T._setShared(OUTCOMES);
  T._setElig({ coordOk: true, ncAttestOk: true, ncAttest: {}, optin: o.optin || {}, coordRows: o.rows, contacts: o.contacts });
  T.render();
  return { window, doc: window.document, T };
}
const row = (doc, key) => doc.querySelector('tr.cplfund-row[data-id="c:' + key + '"]');
const item = (T, key, kind) => T._conditions(key).items.concat(T._conditions(key).ncItems).find((i) => i.kind === kind);
const open = (window, doc, key) => {
  const b = row(doc, key).querySelector("button.cf-chev, button.cplfund-caret[aria-expanded]");
  b.dispatchEvent(new window.Event("click", { bubbles: true }));
  const d = [];
  for (let n = row(doc, key).nextElementSibling; n && !n.hasAttribute("data-id"); n = n.nextElementSibling) d.push(n.textContent.replace(/\s+/g, " "));
  return d.join(" | ");
};
// What a reader sees or hears: text, hovers and accessible names (data-* keys are not shown).
function shown(doc) {
  const out = [doc.body.textContent];
  doc.querySelectorAll("[title],[aria-label],[data-lp-name]").forEach((e) => {
    out.push(e.getAttribute("title") || "", e.getAttribute("aria-label") || "", e.getAttribute("data-lp-name") || "");
  });
  return out.join("\n");
}

const ORDERS = {
  "main rows first": { rows: [NOCE, NOCE_CR, SD, SD_CR, CAL, CAL_CR, MTSAC], contacts: CONTACTS.main.concat(CONTACTS.twin) },
  "Credit twins first": { rows: [NOCE_CR, NOCE, SD_CR, SD, CAL_CR, CAL, MTSAC], contacts: CONTACTS.twin.concat(CONTACTS.main) } };
const totals = {};

Object.keys(ORDERS).forEach((order) => {
  const o = ORDERS[order];
  // The public page: the name is the landing-page link there.
  const { window, doc, T } = make({ pub: true, rows: o.rows, contacts: o.contacts });
  const tag = " (" + order + ")";

  // 1. the lead and the page reach the rows
  check("1a: NOCE's Noncredit CPL Lead in MAP meets its lead condition" + tag, item(T, "NOCE", "nc_coord").met === true);
  check("1b: SD Cont. Ed has no lead in MAP, and its condition stays unmet" + tag, item(T, "SD Cont. Ed", "nc_coord").met === false);
  const noce = open(window, doc, "NOCE"), sd = open(window, doc, "SD Cont. Ed");
  check("1c: NOCE's Minimum Conditions read the lead on file and listed in MAP" + tag,
    /Noncredit Lead on file/.test(noce) && /Noncredit CPL Lead: listed in MAP/.test(noce) && !/not yet on file\s+Noncredit CPL Lead/.test(noce));
  check("1d: NOCE's landing page is configured: the line links it and never says none" + tag,
    !/none configured in MAP/.test(noce) &&
    Array.from(doc.querySelectorAll(".cf-cond-who a")).some((a) => a.getAttribute("href") === U.noce));
  check("1e: SD Cont. Ed's line names no lead and links its landing page" + tag,
    /Noncredit Lead not yet on file/.test(sd) && /Noncredit CPL Lead: none listed in MAP/.test(sd) && !/none configured in MAP/.test(sd) &&
    Array.from(doc.querySelectorAll(".cf-cond-who a")).some((a) => a.getAttribute("href") === U.sd));

  // 2. the twin never wins a field the main row holds
  const snap = T.csm.snapshot(), sr = (k) => snap.rows.find((r) => r.key === k);
  check("2a: each institution's landing page is its main row's, never its Credit twin's" + tag,
    sr("NOCE").landing === U.noce && sr("SD Cont. Ed").landing === U.sd && sr("Calbright").landing === U.cal);
  check("2b: the lead reads the same in the workspace record" + tag,
    sr("NOCE").nc.lead === true && sr("SD Cont. Ed").nc.lead === false && sr("Calbright").nc.lead === true);

  // 3. the names, as the other rows carry theirs
  const nameOf = (k) => row(doc, k).querySelector(".cplfund-instname").textContent;
  const link = (k) => row(doc, k).querySelector("button.cf-lpname");
  const peer = link("Mt San Antonio");
  check("3a: the rows read North Orange Continuing Ed. and San Diego Continuing Ed." + tag,
    nameOf("NOCE") === "North Orange Continuing Ed." && nameOf("SD Cont. Ed") === "San Diego Continuing Ed.");
  check("3b: each name is the landing-page link, built as a college's is" + tag,
    !!peer && peer.getAttribute("data-lp-url") === U.mtsac &&
    ["NOCE", "SD Cont. Ed", "Calbright"].every((k) => !!link(k) && link(k).className === peer.className &&
      link(k).getAttribute("title") === peer.getAttribute("title")) &&
    link("NOCE").getAttribute("data-lp-url") === U.noce && link("SD Cont. Ed").getAttribute("data-lp-url") === U.sd &&
    link("Calbright").getAttribute("data-lp-url") === U.cal &&
    link("NOCE").getAttribute("aria-label") === "North Orange Continuing Ed.: open its CPL landing page");
  const seen = shown(doc);
  check("3c: no row key is shown or spoken anywhere on the page" + tag, !/\bNOCE\b|SD Cont\. Ed|SDCCE/.test(seen));
  check("3d: the CSV names them the same way" + tag,
    /,North Orange Continuing Ed\.,/.test(T._csv()) && /,San Diego Continuing Ed\.,/.test(T._csv()) && !/,NOCE,|,SD Cont\. Ed,/.test(T._csv()));

  // 4. no chip
  check("4a: no NC only chip anywhere on the page" + tag, !/NC only/i.test(seen) &&
    ["NOCE", "SD Cont. Ed", "Calbright"].every((k) => !row(doc, k).querySelector("td.cf-inst .cplfund-chip:not(.cf-waitchip)")));
  check("4b: the drill-in says what the chip's hover said" + tag,
    /North Orange Continuing Ed\. is a standalone noncredit institution\..*its whole award is its noncredit share/.test(noce));

  // 5. Calbright and Mt. San Antonio
  check("5a: Calbright keeps its lead, and Mt. San Antonio its coordinator and its noncredit lead" + tag,
    item(T, "Calbright", "nc_coord").met === true && item(T, "Mt San Antonio", "coord").met === true &&
    item(T, "Mt San Antonio", "nc_coord").met === true);

  totals[order] = ["NOCE", "SD Cont. Ed", "Calbright", "Mt San Antonio"].map((k) => Math.round(T._alloc(k).total)).join(",");
  window.close();
});

// 2c. the order of MAP's rows changes nothing
check("2c: the max awards are the same in either order (" + totals["main rows first"] + ")",
  totals["main rows first"] === totals["Credit twins first"]);

// 6. a name is not a figure: the max awards with no MAP rows at all are the same
{
  const { window, T } = make({ rows: [], contacts: [] });
  const bare = ["NOCE", "SD Cont. Ed", "Calbright", "Mt San Antonio"].map((k) => Math.round(T._alloc(k).total)).join(",");
  check("6a: matching MAP's rows moves no max award (" + bare + ")", bare === totals["main rows first"]);
  window.close();
}

// The first condition (origination lane): a twin with nothing in it, read first, must not name the missing part.
{
  const main = R("North Orange Continuing Education", true, true, false, false, false);
  const a = make({ origination: true, rows: [NOCE_CR, main], contacts: [] });
  const b = make({ origination: true, rows: [main, NOCE_CR], contacts: [] });
  const miss = (T) => item(T, "NOCE", "coord") && T._conditions("NOCE").items.find((i) => i.kind === "coord").missing;
  check("2d: the part NOCE lacks is read from its main row in either order (" + miss(a.T) + ", " + miss(b.T) + ")",
    miss(a.T) === "page" && miss(b.T) === "page");
  const met = R("North Orange Continuing Education", true, true, true, false, false);
  const c = make({ origination: true, rows: [NOCE_CR, met], contacts: [] });
  check("2e: a main row that meets the first condition meets it after an empty twin", item(c.T, "NOCE", "coord").met === true);
  a.window.close(); b.window.close(); c.window.close();
}

// 7. the workspace matches MAP's people through the names MAP uses
{
  const { window, T } = make({ rows: [NOCE], contacts: [] });
  const r = T.csm.snapshot().rows.find((x) => x.key === "NOCE");
  check("7a: the workspace record carries MAP's name for the institution beside the shown one",
    r.name === "North Orange Continuing Ed." && r.aliases.indexOf("North Orange Continuing Education") >= 0);
  check("7c: the name the export prints reads back to the same row (Sierra's note asks by it)",
    !!T._conditions("North Orange Continuing Ed.") && !!T._conditions("San Diego Continuing Ed.") &&
    T._alloc("North Orange Continuing Ed.").total === T._alloc("NOCE").total);
  check("7b: the workspace matches its people on those names", /\[r\.key, r\.name\]\.concat\(r\.aliases \|\| \[\]\)/.test(WS));
  window.close();
}

// The step is one: no join in the tab goes round it.
check("8a: every MAP-name join goes through fundKey (no roster[shortName(...)] lookup beside it)",
  (SRC.match(/roster\[shortName\(/g) || []).length === 3 && /function fundKey\(roster, name, id\)/.test(SRC) &&
  !/\/\^calbright\/i\.test\(String\(row\.college/.test(SRC));

finish();
