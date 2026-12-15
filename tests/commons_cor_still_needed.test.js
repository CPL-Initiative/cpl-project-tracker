// COR still needed at #collect/outlines-blocked (S755; Sam, 2026-11-29, cpl_memory
// r-cor-wording-and-cor-still-needed-sam-2026-11-29): every college listed by what its course outline of record (COR)
// still needs, from the "cor_needed" key kb/_cor_still_needed.py writes into kb/status/commons_data.json.
// Guards the failure modes: a college missing from the groups or drawn twice; a group drawn without its colleges,
// course count or next step; the old "Course outlines blocked" title or "public outline" wording coming back; the
// Nov 20 hand-hunt shown open instead of as a closed note; the curated membership drifting from kb/cor_routes.json;
// the eLumen line rendering anything but the registry's words, or the internal name "Sky".
// Run from repo root: node tests/commons_cor_still_needed.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(e) { return (e && e.textContent || "").replace(/\s+/g, " ").trim(); }
const REAL = JSON.parse(fs.readFileSync("kb/status/commons_data.json", "utf8"));
/* The groups as the builder makes them from this tree (S779). kb/status/commons_data.json is main's to build and a PR
   never commits it, so the committed copy lags a change to kb/cor_routes.json until commons-data-main.yml runs (#4307
   moved Citrus and Gavilan to cor_found while the committed file still held them in blocked). CI rebuilds the file
   before any test reads it; this does the same for the cor_needed key, through the builder's own status(), so the
   test checks the build against the routes whatever the committed copy reads. */
REAL.cor_needed = JSON.parse(require("child_process").execFileSync("python3", ["-c",
  "import json, os, sys; sys.path.insert(0, 'kb'); import _cor_still_needed as C; "
  + "d = json.load(open('kb/status/commons_data.json')); "
  + "print(json.dumps(C.status(os.getcwd(), d['colleges'], d['live'], today=d['written_at'][:10])))"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }));
const ROUTES = JSON.parse(fs.readFileSync("kb/cor_routes.json", "utf8"));
const INTEG = JSON.parse(fs.readFileSync("kb/status/cdc_integrations.json", "utf8"));

function page(data, route) {
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: "https://example.org/#collect/" + route, runScripts: "dangerously" });
  const w = dom.window;
  w.fetch = function () { return Promise.resolve({ ok: false, status: 404, json: function () { return Promise.resolve({}); } }); };
  const s = w.document.createElement("script"); s.textContent = fs.readFileSync("commons_data.js", "utf8"); w.document.body.appendChild(s);
  const D = w.CPL_COMMONS_DATA, root = w.document.getElementById("root");
  D._reset();
  D.render(root, D.model(data), route, new Date("2026-11-29T15:00:00Z"));
  return root;
}

const root = page(REAL, "outlines-blocked");
const names = REAL.colleges.map((c) => c.name);
const rows = Array.from(root.querySelectorAll("[data-cor-row]")).map((r) => r.getAttribute("data-cor-row"));
const seen = {};
rows.forEach((n) => { seen[n] = (seen[n] || 0) + 1; });
const missing = names.filter((n) => !seen[n]), twice = Object.keys(seen).filter((n) => seen[n] > 1);
const extra = Object.keys(seen).filter((n) => names.indexOf(n) < 0);
check("⭐ every college of the universe appears on the page exactly once", rows.length === names.length && !missing.length && !twice.length && !extra.length,
  "missing " + missing.join(", ") + "; twice " + twice.join(", ") + "; not a college " + extra.join(", "));

/* The same guard on a broken file: a college dropped from its group, and one drawn in two groups, are both caught. */
const broken = JSON.parse(JSON.stringify(REAL));
const gone = broken.cor_needed.groups.filter((g) => g.count)[0].colleges.pop();
broken.cor_needed.groups.filter((g) => g.count)[1].colleges.push(JSON.parse(JSON.stringify(broken.cor_needed.groups.filter((g) => g.count)[2].colleges[0])));
const bRows = Array.from(page(broken, "outlines-blocked").querySelectorAll("[data-cor-row]")).map((r) => r.getAttribute("data-cor-row"));
check("the once-each check would catch a dropped college and a doubled one", bRows.indexOf(gone.college) < 0 && bRows.length === names.length,
  "dropped " + gone.college);

const h2 = root.querySelector("#cdd-h");
check("⭐ the view is titled COR still needed and keeps its address", txt(h2) === "COR still needed" && /#collect\/outlines-blocked/.test(fs.readFileSync("commons_front.js", "utf8")), txt(h2));
const sum = txt(root.querySelector("#cdd-cor-sum")), lede = txt(root.querySelector(".cmn-lede"));
check("the view defines the term once in full, then says COR", /course outline of record \(COR\)/.test(lede) && (lede + sum).split("course outline of record (COR)").length === 2,
  lede);
check("no rendered text says public outline", !/public (course )?outline(?! of record)/i.test(txt(root)), "");
check("no rendered text names Sky", !/\bSky\b/.test(txt(root)), "");

const groups = REAL.cor_needed.groups.filter((g) => g.count);
check("⭐ each group shows its colleges, its course count and its next step", groups.every((g) => {
  const s = root.querySelector('[data-cor-group="' + g.id + '"]');
  return s && s.querySelectorAll("[data-cor-row]").length === g.count
    && txt(s.querySelector('[data-cor-figures="' + g.id + '"]')).indexOf(g.courses.toLocaleString("en-US") + " course") >= 0
    && txt(s.querySelector('[data-cor-next="' + g.id + '"]')).length > "Next step: ".length;
}), groups.map((g) => g.id).join(", "));

/* Curated membership is the committed file's, group for group. */
const byId = {}; REAL.cor_needed.groups.forEach((g) => { byId[g.id] = g; });
/* S761 (Sam, 2026-12-01: "Load, don't hold"): a college with SLOs loaded leaves its curated group for an on-file group,
   carrying the group it left; the group a person holds ("sam") keeps its colleges. */
const left = {};
REAL.cor_needed.groups.forEach((g) => g.colleges.forEach((r) => { if (r.left) (left[r.left] = left[r.left] || []).push(r.college); }));
check("⭐ the curated groups hold the colleges kb/cor_routes.json names, less those with SLOs loaded, each with a source and date", ROUTES.groups.every((g) => {
  const moved = left[g.id] || [];
  const want = g.colleges.map((e) => e.college).filter((n) => moved.indexOf(n) < 0).sort(), got = (byId[g.id] || { colleges: [] }).colleges.map((r) => r.college).sort();
  return JSON.stringify(want) === JSON.stringify(got) && g.colleges.every((e) => e.source && /^\d{4}-\d{2}-\d{2}$/.test(e.on));
}), JSON.stringify(left));
check("⭐ GUARD: a college with SLOs loaded is never in elumen_live, laccd or blocked, and every one that left a group sits on file, with SLOs loaded or an outline that prints none (S777, Citrus)",
  ["elumen_live", "laccd", "blocked"].every((id) => (byId[id] || { colleges: [] }).colleges.every((r) => !r.slo))
  && REAL.cor_needed.groups.every((g) => g.colleges.every((r) => !r.left || ((r.slo > 0 || /the outline prints none/.test(r.note || "")) && /^on_file/.test(g.id)))), "");
check("no group's next step says none loaded yet or load the reader", REAL.cor_needed.groups.every((g) => !/none loaded yet|load the reader/i.test(g.next || "")), "");
check("the eLumen tiers come in Sam's order: live, trial shells, possible views, then Palo Verde",
  JSON.stringify(REAL.cor_needed.groups.map((g) => g.id).filter((i) => /^elumen_/.test(i))) === JSON.stringify(["elumen_live", "elumen_trial", "elumen_possible", "elumen_palo_verde"]), "");
check("no curated college is hardcoded in the view's script", !/Bakersfield|Calbright|Evergreen Valley|Mt\. San Antonio|Los Rios/.test(fs.readFileSync("commons_data.js", "utf8")), "");

/* The Nov 20 hand-hunt: one closed note, collapsed, still reachable. */
const note = root.querySelector('details[data-closed-note="hand-hunt"]');
check("⭐ the Nov 20 hand-hunt is a closed note, collapsed, that says why and still holds the list", note && !note.open
  && /closed/i.test(txt(note.querySelector("summary"))) && /COR routes above replace it/.test(txt(note)) && note.querySelector("#cdd-blocked"), note ? txt(note).slice(0, 160) : "none");
const slos = page(REAL, "slos"), hunt = slos.querySelector('details[data-closed-note="outline-hunt"]');
check("the November 23 hand-hunt list on the SLO view is closed too, and still reachable", hunt && !hunt.open && hunt.querySelector("#cdd-hunt"), "");

/* The Connect card's eLumen line: the registry record's words, COBI never Sky. */
const eg = INTEG.integrations.filter((x) => x.id === "elumen_guest_signin")[0], ew = REAL.cor_needed.elumen_guest;
check("⭐ the committed ruling says COBI may use eLumen's guest sign-in as the CPL curator's delegate, and no other bot may", ew && ROUTES.elumen_guest
  && ew.page === "COBI may use eLumen's guest sign-in as the CPL curator's delegate; no other bot may." && ew.page === ROUTES.elumen_guest.page && ew.source && ew.on, ew ? ew.page : "none");
check("the integrations registry holds the sign-in as live, by role only, and never says Sky", eg && eg.status === "live" && !/\bSky\b|\bSam\b/.test(JSON.stringify(eg)), eg ? eg.page : "none");
const FRONT = fs.readFileSync("commons_front.js", "utf8");
check("the Connect card reads that line from the committed file, not from its own words", /cor_needed\.elumen_guest/.test(FRONT) && /M\.elumenGuest\.page/.test(FRONT)
  && !/we don’t use it|We do not use eLumen guest sign-in|as Sam’s delegate|as Sam's delegate/.test(FRONT), "");
check("the front page's links say COR still needed, never Outlines blocked", !/"Outlines blocked"/.test(FRONT) && /"COR still needed", "#collect\/outlines-blocked"/.test(FRONT), "");
const CLOCK = fs.readFileSync("commons_eta_clock.js", "utf8");
check("the clock's Nov 15 constant is gone; it computes the blocked courses from the COR groups", !/6,266|10 colleges, covering/.test(CLOCK) && /function outlineBlock\(M\)/.test(CLOCK), "");

let fail = 0;
results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok || !why ? "" : "  -- " + why)); if (!ok) fail++; });
console.log(results.length - fail + "/" + results.length + " checks passed");
process.exit(fail ? 1 : 0);
