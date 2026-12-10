// The Library Add layout: the blue wash and one filled button per step (issue 4501, piece 1).
//
// Sam's rulings of Dec 9, 2026, as COBIx wrote them on issue 4501:
//   5. "The action that finishes a step is one filled seal-blue button (lib-btn primary), at least 40px tall. Every
//      other action on that step is a plain underlined link."
//   6. "The white-to-light-blue wash is the standing background." Light values from library/index.html; Dark uses the
//      public Library's own dark values. "No beige or grey page or panel backgrounds."
//
// Guards the failure modes:
//   A. Each step of Add shows exactly one filled button: the empty box (Start), the File form (Add, where Start used
//      to stay filled beside it), the remediation report (Download), a PDF the page cannot write (File it in the
//      Library), and the report with the File form open under it (Add alone).
//   B. Every other button in the Add panel is an underlined word: no border, no fill.
//   C. The wash is on the Library tab, from tokens; the tokens sit in all three :root blocks of both HTMLs.
//   D. The new CSS carries no raw hex, keeps :focus-visible, a 40px filled button, 44px phone targets, and stops its
//      motion under prefers-reduced-motion.
//
// Run: node tests/library_add_wash_buttons.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SRC = fs.readFileSync("library.js", "utf8");
const INDEX = fs.readFileSync("index.html", "utf8");
const DASH = fs.readFileSync("CPL_Dashboard.html", "utf8");

function response(status, body) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
    json: function () { return Promise.resolve(body); },
    text: function () { return Promise.resolve(JSON.stringify(body)); } });
}
const ROWS = [
  { id: "p1", slug: "seed-visual", title: "Seed Starting Points", kind: "visual", status: "approved", seen_by: "public", home: "web",
    url: "https://cpl-initiative.github.io/cpl-project-tracker/library/seed-visual/", version: "2", made_on: "2026-11-05", versions: [] },
];
function loadModule() {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-library"><div id="library-root">Loading</div></div></body></html>',
    { url: "https://example.org/#library/cards", runScripts: "dangerously" });
  const w = dom.window;
  w.fetch = function (url, init) {
    if (init && init.method && init.method !== "GET") return response(201, [{ id: "new1" }]);
    return response(200, ROWS);
  };
  w.localStorage.setItem("cpl_team_pass", "p");
  w.localStorage.setItem("cpl_library_author", "Sam");
  const s = w.document.createElement("script"); s.textContent = SRC; w.document.body.appendChild(s);
  return { w: w, doc: w.document, M: w.CPL_LIBRARY, root: w.document.getElementById("library-root") };
}
const tick = () => new Promise((r) => setTimeout(r, 10));
async function until(f, n) { for (let i = 0; i < (n || 200); i++) { if (f()) return true; await tick(); } return !!f(); }
function click(w, el) { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); }
function filled(m) { return Array.prototype.map.call(m.root.querySelectorAll(".lib-panel .lib-btn.primary"), (b) => b.textContent.trim()); }
function plain(m) { return m.root.querySelectorAll(".lib-panel .lib-btn:not(.primary)"); }

(async function () {
  // ── A, B: one filled button per step ──
  const m = loadModule();
  await m.M.activate();
  await until(() => !!m.doc.getElementById("lib-go"));
  let f = filled(m);
  check("A1 the empty Add box has exactly one filled button, Start", f.length === 1 && f[0] === "Start", JSON.stringify(f));

  // A pasted link filed as is: the File form opens under the box, and its Add is the one filled button.
  m.doc.getElementById("lc-link").value = "https://example.org/seed.pdf";
  click(m.w, m.doc.getElementById("lib-go"));
  await until(() => !!m.doc.getElementById("lib-addform"));
  f = filled(m);
  check("A2 the File step has exactly one filled button, Add (Start turns to a word)", !!m.doc.getElementById("lib-addform") && f.length === 1 && f[0] === "Add", JSON.stringify(f));
  const start = m.doc.getElementById("lib-go");
  check("A2 Start stays a real button while the File form is open", !!start && start.tagName === "BUTTON" && !start.classList.contains("primary"));
  check("B the File step's Cancel and Clear are words (lib-btn without primary)", plain(m).length >= 1 &&
    Array.prototype.every.call(plain(m), (b) => !b.classList.contains("primary")), plain(m).length);
  click(m.w, m.doc.querySelector("[data-formcancel]"));
  await until(() => !m.doc.getElementById("lib-addform"));

  // The remediation report: Download is the one filled button.
  m.M._state.rem = { name: "Seed deck.pptx", report: { fixed: ["Language set"], needs: [], ext: "pptx" }, kept: {} };
  m.M.render();
  f = filled(m);
  check("A3 the remediation report has exactly one filled button, Download", f.length === 1 && f[0] === "Download the remediated file", JSON.stringify(f));
  check("A3 File it in the Library is a word beside it", !!m.root.querySelector("[data-remfile]") && !m.root.querySelector("[data-remfile]").classList.contains("primary"));

  // A PDF the page cannot write: no Download, so File it in the Library finishes the step.
  m.M._state.rem = { name: "Seed.pdf", report: { fixed: [], needs: [], ext: "pdf", pdf: { writable: false } }, kept: {} };
  m.M.render();
  f = filled(m);
  check("A4 an unwritable PDF's report has exactly one filled button, File it in the Library", f.length === 1 && f[0] === "File it in the Library", JSON.stringify(f));

  // The report with the File form open under it: Add alone is filled.
  m.M._state.rem = { name: "Seed deck.pptx", report: { fixed: ["Language set"], needs: [], ext: "pptx" }, kept: {} };
  m.M._state.form = { title: "Seed deck", kind: "deck" };
  m.M.render();
  f = filled(m);
  check("A5 the report with the File form open has exactly one filled button, Add", f.length === 1 && f[0] === "Add", JSON.stringify(f));
  m.M._state.rem = null; m.M._state.form = null; m.M.render();
  f = filled(m);
  check("A6 closing both brings Start back as the one filled button", f.length === 1 && f[0] === "Start", JSON.stringify(f));

  // ── C, D: the CSS ──
  const css = (m.doc.getElementById("lib-css") || {}).textContent || "";
  const block = (SRC.match(/\/\/ ── Issue 4501, piece 1[\s\S]*?prefers-reduced-motion/) || [""])[0];
  check("D the issue 4501 CSS block is there", block.length > 500, block.length);
  check("D the new CSS carries no raw hex", block.length > 500 && !/#[0-9a-fA-F]{3,8}\b(?![-\w])/.test(block.replace(/"#tab-library/g, "")));
  check("C the wash is on the Library tab, from tokens", /#tab-library\{background-color:var\(--lib-page\);background-image:linear-gradient\(180deg,var\(--lib-wash-top\) 0,var\(--lib-page\) 38rem,var\(--lib-page-end\) 100%\);\}/.test(css));
  check("C the Add panel and its drop box are white, its head the pale-blue strip",
    /\.lib-panel\{background:var\(--surface-opaque\);\}/.test(css) && /\.lib-panel \.lib-drop\{background:var\(--surface-opaque\);\}/.test(css) &&
    /\.lib-panel > h2\.lib-h\{[^}]*background:var\(--lib-head-bg\)/.test(css));
  check("B every other button in the panel is an underlined word", /\.lib-panel \.lib-btn\{[^}]*border:0;[^}]*background:none;[^}]*text-decoration:underline/.test(css));
  check("D the filled button is seal blue from tokens, at least 40px tall",
    /\.lib-panel \.lib-btn\.primary\{min-height:40px;[^}]*background:var\(--lib-primary\);[^}]*color:var\(--lib-on-primary\)/.test(css));
  check("D a focus ring on every panel button", /\.lib-panel \.lib-btn:focus-visible\{outline:2px solid var\(--focus-ring\)/.test(css));
  check("D 44px tap targets on a phone", /@media \(max-width:560px\)\{[^\n]*\.lib-panel \.lib-btn\{min-height:44px;\}/.test(css));
  check("D the button's fade stops under reduced motion", /transition:background-color/.test(block) &&
    /@media \(prefers-reduced-motion:reduce\)\{[^\n]*\*\{transition:none!important/.test(css) && css.indexOf("transition:background-color") < css.lastIndexOf("prefers-reduced-motion"));

  // ── C: the tokens, Rule 4 ──
  check("C both HTMLs stay byte-identical (Rule 4)", INDEX === DASH);
  const NAMES = ["lib-page", "lib-page-end", "lib-wash-top", "lib-primary", "lib-primary-hover", "lib-primary-edge", "lib-on-primary"];
  NAMES.forEach(function (n) {
    const hits = (INDEX.match(new RegExp("^\\s*--" + n + ":\\s*#[0-9A-Fa-f]{6};", "gm")) || []).length;
    check("C --" + n + " is in all three :root blocks", hits === 3, hits);
  });
  const light = (INDEX.match(/:root\s*\{[\s\S]*?\n\s*\}/) || [""])[0];
  check("C the light wash is the public Library's", /--lib-page: #F5FAFF;/.test(light) && /--lib-page-end: #EEF6FB;/.test(light) && /--lib-wash-top: #FFFFFF;/.test(light));
  const dark = (INDEX.match(/:root\[data-theme="dark"\]\s*\{[\s\S]*?\n\s*\}/) || [""])[0];
  check("C the dark wash is the public Library's dark one", /--lib-page: #0B1628;/.test(dark) && /--lib-page-end: #0E1D33;/.test(dark) && /--lib-wash-top: #12233D;/.test(dark));
  const pub = fs.readFileSync("library/index.html", "utf8");
  check("C the light and dark values match library/index.html", /--page: #F5FAFF; --page-end: #EEF6FB; --surface: #FFFFFF;/.test(pub) && /--page: #0B1628; --page-end: #0E1D33; --surface: #12233D;/.test(pub));

  let pass = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "  ok  " : "FAIL  ") + n + (ok || why === undefined ? "" : "  (" + why + ")")); if (ok) pass++; });
  console.log("library_add_wash_buttons.test.js: " + pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
