// Create Handout (2026-09-24, Sam: "Add Create Handout button and link to the Handout feature on the My College tab").
//
// The handout is the briefing of the college's page in CPL Pathways (Briefing, in that page's header), so the button opens
// the page, with the one college of the College filter in its address. The address is the only thing handed over.
//
// Two things can go quietly wrong, and each gets a check:
//   1. Carrying a college when TWO are selected would pick one silently. Zero or several open CPL Pathways on the college's
//      side, with no college named.
//   2. An address the page does not read: /college/<name>/mine, under any source's spelling, and /mine alone are opened
//      in tests/college_spelled_another_way.test.js (c).
//
// Run from repo root: `npm test` (or `node tests/eacr_handout.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const src = fs.readFileSync("statewide_interactive.js", "utf8");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
function val(fn) { try { return fn(); } catch (e) { return undefined; } }

// ── 1. The address is the page's own, and nothing is kept ────────────────────
const made = src.slice(src.indexOf("function openHandout"), src.indexOf("// Complete the ARIA tab pattern"));
check("the handout hands over an address and nothing else: no storage, no shared choice", made.length > 200 && !/Storage|CPL_COLLEGE_CHOICE|window\.CPL_(?!TABS)/.test(made));

// ── 2. Behavior ────────────────────────────────────────────────────────────
const exhibits = [
  { exhibit_id: "x1", exhibit_ids: ["x1"], title: "CompTIA A+", unified_title: "CompTIA A+",
    issuing_agency: "CompTIA", is_classified: true, cpl_type: "Industry Certification",
    collaborative_type: "CCC Collaborative", adopters: 2, adopter_names: ["Norco College", "Chaffey College"],
    potential: 0, potential_names: [], raw_titles: ["CompTIA A+"],
    credit_recs: [{ course: "CIS 110", credit: "4 hours in ICT" }] }
];
const lookup = {
  "Norco College": { district: "Riverside CCD", swRegion: "Inland Empire/Desert (Region 9)", ascccArea: "D" },
  "Chaffey College": { district: "Chaffey CCD", swRegion: "Inland Empire/Desert (Region 9)", ascccArea: "D" }
};
const html = `<!DOCTYPE html><html><head></head><body>
<div id="statewide-interactive-container"></div>
<script>
  window.CPL_STATEWIDE = ${JSON.stringify({ exhibits })};
  window.CPL_STATEWIDE_PRESCRIPTIVE = {};
  window.CCC_COLLEGE_LOOKUP = ${JSON.stringify(lookup)};
</script>
</body></html>`;
const dom = new JSDOM(html, { runScripts: "dangerously", url: "https://example.org/" });
const { window } = dom;
window.fetch = () => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]) });
const navs = [];
window.CPL_TABS = null; // the tab boots eagerly without it; navigate is stubbed below
try { window.eval(src); } catch (e) { console.error("init threw:", e); }
window.CPL_TABS = { navigate: function (tab, section) { navs.push([tab, section]); } };
const doc = window.document;

function click(el) {
  if (!el || !el.dispatchEvent) return false;
  el.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
  return true;
}
function setCollegeFilter(values) {
  const grp = doc.querySelector('.sw-filter-group[data-filter="college"]');
  if (!grp) return false;
  grp.querySelectorAll('.sw-filter-options input[type=checkbox]').forEach(function (cb) {
    cb.checked = values.indexOf(cb.value) >= 0;
  });
  grp.querySelector('.sw-filter-options input[type=checkbox]')
    .dispatchEvent(new window.Event("change", { bubbles: true }));
  return true;
}

setTimeout(function () {
  try { run(); } catch (e) { check("the harness ran to completion (it threw: " + e.message + ")", false); }
  report();
}, 80);

function run() {
  const btn = () => doc.getElementById("sw-handout");
  check("a Create Handout button renders in the shared filter bar",
    !!btn() && !!val(() => btn().closest(".sw-filterbar")));
  check("...it is a WORD on a real <button type=button>, not a glyph or a link",
    val(() => btn().tagName) === "BUTTON" && val(() => btn().getAttribute("type")) === "button"
    && /^Create Handout$/.test(val(() => btn().textContent.trim()) || ""));
  check("...with a sentence beside it saying where it goes and what carries over",
    /one college\u2019s page in CPL Pathways, where Briefing downloads the handout/.test(val(() => doc.getElementById("sw-handout-hint").textContent) || "")
    && !/My College/.test(val(() => doc.getElementById("sw-handout-hint").textContent) || "My College"));
  check("...visible on every sub-tab (it lives outside the three panels)",
    !val(() => btn().closest(".sw-view")));

  // Zero colleges selected: the college's side of CPL Pathways, no college named.
  check("with no college filtered, the button opens CPL Pathways on the college's side", click(btn()) && navs.length === 1
    && navs[0][0] === "cpl-pathways" && navs[0][1] === "mine");

  // Exactly one: its own page.
  setCollegeFilter(["Norco College"]);
  click(btn());
  check("⭐ with ONE college filtered, its own page opens, as its staff read it",
    navs.length === 2 && navs[1][0] === "cpl-pathways" && navs[1][1] === "college/Norco%20College/mine");
  check("...with nothing written to the browser's storage", window.localStorage.length === 0 && window.sessionStorage.length === 0);

  // Two: never pick one silently.
  setCollegeFilter(["Norco College", "Chaffey College"]);
  click(btn());
  check("⭐ with TWO colleges filtered, none is named (no silent pick)", navs.length === 3 && navs[2][1] === "mine");

  // No router at all: the hash still gets there.
  window.CPL_TABS = null;
  click(btn());
  check("without tabs.js the button falls back to the address itself", window.location.hash === "#cpl-pathways/mine");
  setCollegeFilter(["Norco College"]);
  click(btn());
  check("...with the one college in it", window.location.hash === "#cpl-pathways/college/Norco%20College/mine");
}

function report() {
  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "  ok   " : "  FAIL ") + r[0]));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed");
  if (failed.length) process.exit(1);
}
