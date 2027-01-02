// A college is one college however a source spells it (Sam, 2026-10-21, folding My College into CPL Pathways: "go on step 1").
// MAP writes "Mt San Antonio College" and the catalog "Mt. San Antonio College"; COBI's tables, old links and Create Handout
// each name a college their own way, and CPL Pathways opens the page under the catalog's.
//
// WHAT THIS GUARDS:
//   (a) a spelling that meets nobody: every college the statewide table, the Credential Catalog, the occupations' index and the
//       pathways name is one of the crosswalk's, and no two of a source's colleges are taken for one;
//   (b) the reader's college dropped as the table's list lands and the tab draws again (it used to fall back to every college);
//   (c) an address in another spelling that opens another college's page, or every program;
//   (d) a choice carried from one tab to another without the reader's word, or kept in the browser: the address is the one
//       way in (Sam, 2026-10-21: tabs never remember a chosen college).
// Run from repo root: `npm test` (or `node tests/college_spelled_another_way.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");
const DRIVE = require("./cpl_pathways_drive.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const read = (f) => fs.readFileSync(f, "utf8"), json = (f) => JSON.parse(read(f));
const flush = async (n) => { for (let i = 0; i < (n || 4); i++) await new Promise((r) => setTimeout(r, 0)); };
const MAP = "Mt San Antonio College", CATALOG = "Mt. San Antonio College";

function pathways(hash, fetch) {
  const w = new JSDOM('<!doctype html><html><head></head><body><div id="cpl-pathways-root"></div></body></html>', { runScripts: "outside-only", url: "https://example.org/index.html" + (hash || "#cpl-pathways") }).window;
  w.Element.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
  w.fetch = fetch || (() => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]) }));
  ["cpl_session.js", "college_short_names.js", "cpl_pathways_data.js", "cpl_pathways_roep_data.js", "cpl_baccalaureates_data.js", "cpl_pathways.js"].forEach((f) => w.eval(read(f)));
  DRIVE.withList(w); DRIVE.withViews(w);
  w.CPL_PATHWAYS_TAB.activate();
  return w;
}
const select = (w) => w.document.querySelector("#cpl-pathways-root select.cplpw-colsel"), title = (w) => w.document.querySelector(".cplpf-title").textContent;

(async () => {
  // ── (a) the spellings ──
  const wa = pathways(), key = wa.CPL_PATHWAYS_TAB._choiceKey;
  for (const [a, b] of [[MAP, CATALOG], ["College Of The Canyons", "College of the Canyons"], ["Miracosta College", "MiraCosta College"], ["Calbright College", "Calbright College Credit"]])
    check("(a) " + a + " and " + b + " are one college", key(a) && key(a) === key(b), key(a) + " / " + key(b));
  check("(a) two colleges stay two", key("Cerritos College") !== key(CATALOG) && key("Mission College") !== key("Los Angeles Mission College") && key("City College of San Francisco") !== key("Los Angeles City College"));
  const known = new Set(wa.CPL_COLLEGE_SHORT.map((r) => key(r.canonical)));
  const ladders = fs.readdirSync("kb/status/program_ladders").filter((f) => /\.json$/.test(f)).map((f) => json("kb/status/program_ladders/" + f).college).filter((c) => typeof c === "string");
  const named = { "the Credential Catalog": json("library/adopt/adopt_data.json").colleges.map((c) => c[0]), "the occupations' index": Object.keys(json("regional_cpl_opportunity_index.json").colleges), "the pathways": ladders };
  for (const s in named) {
    const lost = named[s].filter((c) => !known.has(key(c))), two = named[s].filter((c, i) => named[s].findIndex((x) => key(x) === key(c)) !== i && !/ Credit$/.test(c) && !named[s].some((x) => x === c + " Credit"));
    check("⭐ (a) every college " + s + " names is one of the crosswalk's, and each is itself", named[s].length > 110 && !lost.length && !two.length, [named[s].length, lost, two]);
  }

  // ── (b) the list lands ──
  let land = null;
  const w1 = pathways("#cpl-pathways/programs", (url) => (/program_requirement_records\?select=college,/.test(url) ? new Promise((r) => { land = () => r({ ok: true, status: 200, json: () => Promise.resolve([]) }); }) : Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]) })));
  await flush();
  DRIVE.chooseCollege(w1, w1.document.getElementById("cpl-pathways-root"), CATALOG); await flush();
  check("(b) a college chosen opens its page", title(w1) === CATALOG && select(w1).value === CATALOG, title(w1));
  if (land) land();
  await flush(8);
  check("⭐ (b) and stays on it as the table's list lands", !!land && title(w1) === CATALOG && select(w1).value === CATALOG, [!!land, title(w1)]);

  // ── (c) an address ──
  for (const more of ["", "/mine"]) {
    const w = pathways("#cpl-pathways/college/" + encodeURIComponent(MAP) + more); await flush(8);
    check("⭐ (c) /college/<MAP's spelling>" + more + " opens the page under the catalog's", title(w) === CATALOG && select(w).value === CATALOG && w.CPL_PATHWAYS_FRAME.say.view === (more ? "college" : "student"), [title(w), w.CPL_PATHWAYS_FRAME.say.view]);
    w.close();
  }

  const bare = pathways("#cpl-pathways/mine"); await flush(8);
  check("(c) and /mine alone opens the front page on the college's side, where a college is asked for", !!bare.document.querySelector(".cplpf-front") && bare.CPL_PATHWAYS_FRAME.say.view === "college" && /^Choose your college$/.test(bare.document.querySelector(".cplpf-door select").options[0].textContent), title(bare));
  bare.close();

  // ── (d) nothing carried, nothing kept ──
  const held = fs.readdirSync(".").filter((f) => /\.(js|html)$/.test(f) && /CPL_COLLEGE_CHOICE/.test(read(f)));
  check("⭐ (d) no file shares a chosen college between tabs", !held.length, held);
  const kept = Object.keys(w1.localStorage).concat(Object.keys(w1.sessionStorage)).filter((k) => /college|choice/i.test(k) || String(w1.localStorage.getItem(k)).includes("San Antonio"));
  check("(d) and the choice is never kept in the browser", !kept.length, kept);

  let failed = 0;
  for (const [name, ok, why] of results) { if (!ok) failed++; console.log((ok ? "ok   " : "FAIL ") + name + (ok || why === undefined ? "" : "\n       " + JSON.stringify(why).slice(0, 700))); }
  console.log((results.length - failed) + "/" + results.length + " checks passed: a college spelled another way");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
