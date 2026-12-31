// "Our Process" tab (our_process.js) — guards the tab wiring + the renderer.
//   - Rule 4 (both HTMLs identical) + the nav button / pane / mount / lazy boot.
//   - nav_groups.js lists the tab in the Reference & Curation group.
//   - boot() renders the woven-systems viz into #our-process-root without
//     throwing, is idempotent (no double-render), and the "see it live" CTA
//     deep-links to the in-app #tmc-builder tab.
//   - Failure-mode guard: a headless/jsdom canvas (getContext → null) must NOT
//     crash boot() — this is the real reason wireContour bails on a null ctx.
//
// Run from repo root: `npm test` (or `node tests/our_process.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
function txt(el) { return (el && el.textContent || "").trim(); }

// ─────────────────────────────────────────────────────────────────────────────
// Part A — static invariants on the shipped artifacts
// ─────────────────────────────────────────────────────────────────────────────
const cpl = fs.readFileSync("CPL_Dashboard.html", "utf8");
const idx = fs.readFileSync("index.html", "utf8");
check("Rule 4: CPL_Dashboard.html === index.html", cpl === idx);
check("nav has Our Process button", /class="cpl-tab[^"]*" data-tab="our-process"/.test(cpl));
check("pane #tab-our-process exists", /id="tab-our-process"/.test(cpl));
check("mount #our-process-root exists", /id="our-process-root"/.test(cpl));
check("boot wiring: onActivate('our-process')", /onActivate\('our-process'/.test(cpl));
check("boot wiring: loadScript('our_process.js')", /loadScript\('our_process\.js'/.test(cpl));

const groupsSrc = fs.readFileSync("nav_groups.js", "utf8");
check("nav_groups.js lists 'our-process' in a group", /'our-process'/.test(groupsSrc));

const src = fs.readFileSync("our_process.js", "utf8");
check("our_process.js exposes CPL_OUR_PROCESS.boot", /window\.CPL_OUR_PROCESS\s*=\s*\{\s*boot/.test(src));
check("our_process.js carries no service key (static, no Supabase)", src.indexOf("service_role") === -1);
check("wireContour guards a null 2d context", /if\s*\(!ctx\)\s*return/.test(src));

// ─────────────────────────────────────────────────────────────────────────────
// Part B — renderer behaviour in jsdom (canvas getContext returns null here,
// which is exactly the headless case the null-ctx guard protects)
// ─────────────────────────────────────────────────────────────────────────────
const html = `<!DOCTYPE html><html><body>
  <div class="cpl-tab-pane" id="tab-our-process"><div class="main-container">
    <div id="our-process-root"></div>
  </div></div>
</body></html>`;
const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://example.org/" });
const { window } = dom;
const document = window.document;

let threw = false;
try { window.eval(src); } catch (e) { threw = true; console.error("our_process.js eval threw:", e); }
check("our_process.js evaluates without throwing", !threw);
check("module registered on window", window.CPL_OUR_PROCESS && typeof window.CPL_OUR_PROCESS.boot === "function");

let bootThrew = false;
try { window.CPL_OUR_PROCESS.boot(); } catch (e) { bootThrew = true; console.error("boot() threw:", e); }
check("boot() renders without throwing (null canvas ctx tolerated)", !bootThrew);

const root = document.getElementById("our-process-root");
check("renders the .opv container", root && root.querySelector(".opv"));
check("renders all four system cards", root && root.querySelectorAll(".op-node").length === 4);
check("renders the checkpoint loop svg", root && root.querySelector(".op-loop-flow"));
check("renders the four TMC problem stats", root && root.querySelectorAll(".op-problem.cpl-figs > div > .n + .l").length === 4);
check("renders the illustrated builder mock rows", root && root.querySelectorAll(".op-mock .op-mslot").length >= 4);

// "Getting set up" (S576, 2026-11-04): the teammate's steps and the admin's steps.
const setup = root && root.querySelector(".op-setup");
check("renders the Getting set up section", setup && /Getting set up/.test(setup.textContent));
check("setup has one card of steps per account (MAP team, Academic Affairs pilot)",
  setup && setup.querySelector('.op-lane[data-account="map"] .op-steps')
    && setup.querySelector('.op-lane[data-account="aa"] .op-steps')
    && Array.prototype.every.call(setup.querySelectorAll(".op-lane .op-steps"), (ol) => ol.children.length >= 4));
check("setup opens with the project lead's and account administrator's own steps, before the account cards",
  setup && setup.querySelector(".op-start") && setup.querySelectorAll(".op-start .op-steps li").length >= 4
    && (setup.querySelector(".op-start").compareDocumentPosition(setup.querySelector(".op-gate")) & 4) !== 0);
check("setup names roles, never a person (S809: no staff names on a public page)",
  setup && /Start here: the project lead and the account administrator/.test(setup.textContent)
    && !/\b(Sam|Malone)\b/.test(setup.textContent));
check("setup has the first-day steps shared by both accounts",
  setup && setup.querySelectorAll(".op-firstday .op-steps li").length >= 4);
// Setup cards carry no state: they must not borrow the gate's automatic / human-approved colors.
check("setup cards use the neutral lane, never op-auto or op-human",
  setup && !setup.querySelector(".op-lane.op-auto, .op-lane.op-human"));
// The tracker is public: the tab names roles and repos, never a person's address.
check("Our Process carries no email address", !/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(root ? root.textContent : ""));

const cta = root && root.querySelector("a.op-livebtn");
check("'See it live' CTA deep-links to the in-app #tmc-builder tab", cta && cta.getAttribute("href") === "#tmc-builder");

// no IntersectionObserver in jsdom → reveal fallback shows everything
const reveals = root ? root.querySelectorAll(".op-reveal") : [];
check("reveal elements are shown (IntersectionObserver fallback)",
  reveals.length > 0 && Array.prototype.every.call(reveals, (el) => el.classList.contains("op-in")));

// idempotent: a second boot must not duplicate the DOM
window.CPL_OUR_PROCESS.boot();
check("boot() is idempotent (single .opv after a re-boot)",
  root && root.querySelectorAll(".opv").length === 1);

// injected CSS is scoped (no bare, un-prefixed global selectors that could leak)
const styleEl = document.getElementById("op-css");
check("scoped CSS is injected once", styleEl && document.querySelectorAll("#op-css").length === 1);
// ⚠️ NOT `indexOf(":root") === -1` any more, and the reason matters. The theme
// contract (cpl_theme.js) requires `:root[data-theme="dark"] .opv{…}` to key
// this tab off an explicit choice — the tab used to follow the OS alone, which
// is the bug that shipped. That selector contains ":root" and leaks nothing.
// The intent was always "no rule escapes .opv", so test THAT: every :root here
// must be qualified by .opv.
check("CSS scopes tokens under .opv (no rule escapes it)", (function () {
  const css = txt(styleEl);
  if (css.indexOf(".opv {") === -1) return false;
  // every :root occurrence must be followed, before the next {, by .opv
  const parts = css.split(":root").slice(1);
  return parts.every((seg) => {
    const sel = seg.slice(0, seg.indexOf("{"));
    return sel.indexOf(".opv") !== -1;
  });
})());

let pass = 0;
for (const [n, ok] of results) { console.log((ok ? "PASS" : "FAIL") + "  " + n); if (ok) pass++; }
console.log(`\n${pass}/${results.length} assertions passed`);
process.exit(pass === results.length ? 0 : 1);
