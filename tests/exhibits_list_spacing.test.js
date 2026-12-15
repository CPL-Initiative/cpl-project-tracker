// The Exhibits List's flag for a local title with spacing to correct in MAP (Sam, 2026-12-15: "flag the leading and
// trailing stuff so i can correct on map"; r-local-exhibit-title-vs-canonical-cer-title-sam-2026-12-15: a local title is
// never edited on our side). Guards:
//   (1) a flagged local title shows the words naming its fault under the row and in the panel; an unflagged one does not;
//   (2) the local title's own text is unchanged in the page, tab and trailing space included;
//   (3) the filter word counts the canonical CER titles, opens them, and its note counts and lists every flagged local title;
//   (4) the browser port agrees with kb/_exhibit_title_spacing.py on every kb/unified_titles.json key, kind by kind, and
//       its suggested spelling is the generator's;
//   (5) the words: plain, no glyph, and the CSS names no raw hex color.
// Run from repo root: `npm test` (or `node tests/exhibits_list_spacing.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) {
  if (!el) return "";
  const parts = [], walk = el.ownerDocument.createTreeWalker(el, 4);
  while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
  return parts.join(" ").replace(/\s+/g, " ").trim();
}
const src = fs.readFileSync("exhibits.js", "utf8");
const TAB = "ADJU 222\tProfiling Terrorism - Industry Certificate", TRAIL = "AP Exam Calculus BC (Score 3-5) ";
const CREDREF = { _generated_at: "2026-12-15T00:00:00Z", unified_titles: [
  { ut: "CompTIA Security+", issuer: "CompTIA", students_served: 5, raw_variants: [{ r: "Sec Plus" }], articulations: [], potential_colleges: [], cpl_types: [], raw_count: 1 },
  { ut: "Profiling Terrorism", issuer: "", students_served: 2, raw_variants: [{ r: TAB }, { r: "Profiling Terrorism" }], articulations: [], potential_colleges: [], cpl_types: [], raw_count: 2 },
  { ut: "AP Calculus BC", issuer: "College Board", students_served: 9, raw_variants: [{ r: TRAIL }], articulations: [], potential_colleges: [], cpl_types: [], raw_count: 1 }] };

function load(hash) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="exhibits-root">Loading</div></body></html>',
    { url: "https://example.org/" + hash, runScripts: "dangerously" });
  const w = dom.window;
  w.fetch = function () { return Promise.resolve({ ok: false, status: 404, json: function () { return Promise.resolve({}); } }); };
  w.CPL_SESSION = { ensureFresh: function () { return Promise.resolve(null); }, authHeaders: function () { return { apikey: "anon" }; } };
  w.CPL_TABS = { loadScript: function (s, name, cb) {
    if (s === "credential_reference_data.js") w[name] = JSON.parse(JSON.stringify(CREDREF));
    if (s === "commons_list.js") { const e = w.document.createElement("script"); e.textContent = fs.readFileSync("commons_list.js", "utf8"); w.document.body.appendChild(e); }
    setTimeout(cb, 0);
  } };
  const s = w.document.createElement("script"); s.textContent = src; w.document.body.appendChild(s);
  return { w: w, d: w.document, M: w.CPL_EXHIBITS };
}
function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }
async function settle() { for (let i = 0; i < 10; i++) await tick(); }
async function boot(hash) { const t = load(hash); await t.M.boot(); await settle(); return t; }
function titleBtn(d, t) { return Array.from(d.querySelectorAll("td.exh-l-title .exh-l-open, td[class$='title'] button")).find((b) => txt(b) === t); }

(async function () {
  const all = await boot("#exhibits/list");
  const fw = Array.from(all.d.querySelectorAll("#exh-l-filters button, #exh-l-filters span")).find((b) => /^A local title with spacing to correct in MAP/.test(txt(b)));
  check("(3) the filter word counts the canonical CER titles with a flagged local title", fw && txt(fw) === "A local title with spacing to correct in MAP (2)", fw && txt(fw));
  const rowText = (d, ut) => { const b = titleBtn(d, ut); return b ? txt(b.closest("tr")) : ""; };
  check("(1) the row names the fault: a tab after ADJU 222", /Spacing to correct in MAP: a tab after ADJU 222/.test(rowText(all.d, "Profiling Terrorism")), rowText(all.d, "Profiling Terrorism"));
  check("(1) the row names a trailing space", /Spacing to correct in MAP: a space at the end/.test(rowText(all.d, "AP Calculus BC")), rowText(all.d, "AP Calculus BC"));
  check("(1) an unflagged row carries no flag", rowText(all.d, "CompTIA Security+") && !/Spacing to correct/.test(rowText(all.d, "CompTIA Security+")), rowText(all.d, "CompTIA Security+"));

  fw.click(); await settle();
  const shown = Array.from(all.d.querySelectorAll("td.exh-l-title .exh-l-open")).map(txt).filter(Boolean).sort();
  check("(3) the count opens the list it counts", shown.join("|") === "AP Calculus BC|Profiling Terrorism", shown.join("|"));
  const note = all.d.getElementById("exh-l-spline");
  check("(3) the note counts every flagged local title", note && note.getAttribute("data-spacing-count") === "2"
    && /2 local titles carry spacing to correct in MAP, under 2 canonical CER titles below/.test(txt(note)), note && txt(note));
  const raws = note ? Array.from(note.querySelectorAll(".exh-sp-raw")).map((x) => x.textContent) : [];
  check("(2) the note lists each local title exactly as typed", raws.length === 2 && raws.indexOf(TAB) >= 0 && raws.indexOf(TRAIL) >= 0, JSON.stringify(raws));

  const p = await boot("#exhibits/list");
  titleBtn(p.d, "Profiling Terrorism").click(); await settle();
  const pn = p.d.getElementById("exh-l-panel");
  const items = pn ? Array.from(pn.querySelectorAll(".exh-pn-sp li")) : [];
  check("(1) the panel flags the one faulty local title and says it is corrected in MAP", items.length === 1
    && /Spacing to correct in MAP: a tab after ADJU 222/.test(txt(items[0])) && /Once corrected it reads “ADJU 222 Profiling Terrorism - Industry Certificate”/.test(txt(items[0]))
    && /COBI never edits a local title/.test(txt(pn)), pn && txt(pn).slice(0, 400));
  check("(2) the panel's local title text is unchanged, tab included", items[0] && items[0].querySelector(".exh-sp-raw").textContent === TAB);
  const q = await boot("#exhibits/list");
  titleBtn(q.d, "CompTIA Security+").click(); await settle();
  check("(1) an unflagged credential's panel has no spacing section", !q.d.querySelector("#exh-l-panel .exh-pn-sp") && !/Spacing to correct/.test(txt(q.d.getElementById("exh-l-panel"))));

  // (4) the browser port against the generator's committed output, on every key.
  const M = all.M, ut = JSON.parse(fs.readFileSync("kb/unified_titles.json", "utf8"));
  const gen = JSON.parse(fs.readFileSync("kb/exhibit_title_spacing.json", "utf8")).titles;
  const off = [];
  Object.keys(ut).forEach(function (k) {
    if (k.charAt(0) === "_") return;
    const js = M._spacingFaults(k).join(" "), py = gen[k] ? gen[k].kinds.join(" ") : "";
    if (js !== py || (gen[k] && M._spacingNormalize(k) !== gen[k].suggested)) off.push(JSON.stringify(k) + " js=" + js + " py=" + py);
  });
  check("(4) the browser port agrees with the generator on every key", off.length === 0, off.slice(0, 5).join("; "));
  check("(4) the port flags as many keys as the generator", Object.keys(ut).filter((k) => M._spacingFaults(k).length).length
    === Object.keys(gen).filter((k) => gen[k].sources.indexOf("unified_titles") >= 0).length);
  check("(4) combined words read plainly", M._spacingWords("OFADM 375 ( Change to BIT 375) \t10-Key") ===
    "Spacing to correct in MAP: a tab after BIT 375); two spaces in a row after BIT 375); a space after an opening bracket",
    M._spacingWords("OFADM 375 ( Change to BIT 375) \t10-Key"));
  check("(4) a clean title has no words", M._spacingWords("Profiling Terrorism") === "");

  const block = src.slice(src.indexOf("var SPACING_KINDS"), src.indexOf("function listSpacing("));
  check("(5) the words carry no emoji or glyph", !/[←-⯿\u{1F300}-\u{1FAFF}]/u.test(block));
  const css = src.split("\n").filter((l) => /exh-sp-|exh-l-spc/.test(l) && /\{ /.test(l)).join("\n");
  check("(5) the spacing CSS uses tokens only", css && !/#[0-9a-fA-F]{3,8}\b/.test(css) && /var\(--/.test(css), css);

  let pass = 0;
  results.forEach(function (r) { if (r[1]) pass++; else console.log("FAIL " + r[0] + (r[2] ? " — " + r[2] : "")); });
  console.log("exhibits_list_spacing.test.js: " + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch(function (e) { console.error(e); process.exit(1); });
