// CPL Pathways: the Adopt word on a catalog-record course card (Sam, 2026-11-30: put the Adopt chip back on the card).
//
// #3412 item 4 (2026-11-16) put one Adopt chip on each catalog-record course card; the compact cards (2026-11-27) moved
// it into the card's hidden region, so it showed only in the course sidebar. Guards, on Cerritos's Field Ironworkers
// A.S. (cerritos_42158), By requirement, viewer College:
//   (a) a card with Could adopt exhibits shows a visible Adopt button on its top row, outside the hidden region;
//   (b) a card with only For consideration exhibits shows one too;
//   (c) a card with nothing to adopt shows none;
//   (d) the card still shows exactly two rows;
//   (e) clicking Adopt opens the tab's side panel with that course's exhibits, and says it is open;
//   (f) the full chip stays in the hidden region, which the course sidebar shows.
// Run from repo root: `npm test` (or `node tests/cpl_pathways_adopt_word.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const DATA = fs.readFileSync("cpl_pathways_data.js", "utf8");
const ROEP = fs.readFileSync("cpl_pathways_roep_data.js", "utf8");
const SRC = fs.readFileSync("cpl_pathways.js", "utf8");
const ADOPT_PANEL = fs.readFileSync("adopt_panel.js", "utf8");
const wait = (ms) => new Promise((r) => setTimeout(r, ms || 30));

(async function () {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="cpl-pathways-root"></div></body></html>',
    { runScripts: "outside-only", url: "https://example.org/cpl/" });
  const w = dom.window;
  w.fetch = () => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]) });
  w.eval(ADOPT_PANEL); w.eval(DATA); w.eval(ROEP); w.eval(SRC);
  w.CPL_ADOPT_PANEL.setCatalog({ credentials: [], colleges: [] });
  w.Element.prototype.scrollIntoView = function () {};
  const T = w.CPL_PATHWAYS_TAB;
  const root = w.document.getElementById("cpl-pathways-root");
  const rec = JSON.parse(JSON.stringify(w.CPL_PATHWAYS_ROEP.programs.find((p) => p.key === "cerritos_42158")));
  const courses = rec.display.courses;
  const has = (k) => !!(courses[k].adopt && (courses[k].adopt.credentials || []).length);
  const adoptCode = Object.keys(courses).find(has);
  const bare = Object.keys(courses).filter((k) => !has(k) && !(courses[k].consider || []).length);
  // A For consideration exhibit alone, on a course that has nothing else to adopt.
  const consCode = bare[0];
  courses[consCode].consider = [{ credential: "Rigging Qualification", cid: "", credit: "3 units", colleges_n: 2 }];
  const bareCode = bare[1];
  T._roepView.lay = "req"; T._roepView.who = "college";
  T._renderRoepProgram(root, rec);
  await wait(40);

  const tile = (code) => root.querySelector('.cplpw-rmap .cplpw-rtile[data-code="' + code + '"]');
  const word = (t) => t && t.querySelector(".cplpw-rtop > button.cplpw-rcadopt");
  const visible = (n) => { for (let x = n; x; x = x.parentElement) if (x.hidden) return false; return true; };

  const ta = tile(adoptCode), wa = word(ta);
  check("(a) a Could adopt card shows an Adopt button on its top row", !!wa && wa.textContent === "Adopt", adoptCode);
  check("(a) the button sits outside the hidden region and is visible", !!wa && !wa.closest(".cplpw-rmore") && visible(wa));
  check("(a) it names the course and the dialog it opens", !!wa && /^Adopt CPL for /.test(wa.getAttribute("aria-label")) &&
    wa.getAttribute("aria-label").indexOf(adoptCode) > 0 && wa.getAttribute("aria-controls") === "cplpw-panel" &&
    wa.getAttribute("aria-haspopup") === "dialog" && wa.getAttribute("aria-expanded") === "false");
  const wc = word(tile(consCode));
  check("(b) a For consideration card shows the Adopt button too", !!wc && visible(wc), consCode);
  const tb = tile(bareCode);
  check("(c) a card with nothing to adopt shows no adopt control anywhere", !!tb && !tb.querySelector(".cplpw-rcadopt, .cpladp-chip"), bareCode);
  const tiles = [...root.querySelectorAll(".cplpw-rmap .cplpw-rtile")];
  const shown = (t) => [...t.children].filter((n) => !n.hidden).map((n) => n.className).join("+");
  check("(d) every card still shows exactly two rows", tiles.length > 0 && tiles.every((t) => shown(t) === "cplpw-rtop+ttl"),
    tiles.map(shown).find((x) => x !== "cplpw-rtop+ttl"));
  check("(d) the word is an underlined word with a 24px target, on tokens",
    /"\.cplpw-rcadopt \{[^"]*min-height:24px;[^"]*color: var\(--seal-blue-text\); text-decoration:underline;/.test(SRC) &&
    !/"\.cplpw-rcadopt \{[^"]*#[0-9a-fA-F]{3,6}/.test(SRC));
  const full = ta.querySelector(".cplpw-rmore .cpladp-chip");
  check("(f) the full chip stays in the card's hidden region for the sidebar", !!full && /give(s)? CPL for this course\.$|^Request Adopt/.test(full.textContent), full && full.textContent);
  check("(f) the word carries the full label as its tooltip", !!wa && !!full && wa.title === full.textContent);

  wa.dispatchEvent(new w.Event("click", { bubbles: true }));
  await wait(30);
  const panel = w.document.getElementById("cplpw-panel");
  const info = courses[adoptCode];
  const rows = panel ? [...panel.querySelectorAll(".cpladp-row")] : [];
  check("(e) clicking Adopt opens the tab's side panel and says it is open", !!panel && !panel.hidden && wa.getAttribute("aria-expanded") === "true");
  check("(e) the panel lists that course's exhibits", rows.length === info.adopt.credentials.length + (info.consider || []).length, rows.length);
  check("(e) the panel names the course", !!panel && panel.textContent.indexOf(adoptCode) >= 0);

  // The Student or public viewer shows no Adopt word on any card (COBIx on #4022: adopting is a college action).
  T._roepView.who = "public";
  T._renderRoepProgram(root, rec);
  await wait(40);
  check("(g) the Student or public viewer shows no Adopt word on any card", root.querySelectorAll(".cplpw-rmap .cplpw-rtile .cplpw-rtop > button.cplpw-rcadopt").length === 0);
  T._roepView.who = "college";

  let failed = 0;
  for (const [name, ok, why] of results) {
    if (!ok) { failed++; console.log("FAIL " + name + (why !== undefined ? "  [" + (typeof why === "string" ? why : JSON.stringify(why)) + "]" : "")); }
  }
  console.log((results.length - failed) + "/" + results.length + " checks passed");
  w.close();
  if (failed) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
