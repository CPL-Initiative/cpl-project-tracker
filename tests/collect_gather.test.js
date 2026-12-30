// Gather is a view of the Collect bar's More tab: #commons/bar/more/gather?w=... (retirement item 15, part 3 of 3).
//
// Through the real page: commons.js opens the bar, whose More tab draws commons_data.js, which loads commons_gather_view.js, which loads coci_lookup.js (what Gather
// reads) and commons_gather.js. The failure modes guarded:
//   (1) the view opens at its address, with its words, inside the bar's More tab and its row of views;
//   (2) its files (about 25 MB) load when the view opens, never when the bar opens;
//   (3) its words stay in the address through a draw, a typed word, a sign-in and a renewed session, and never reach another view;
//   (4) new words are a new gather; the same words keep what the person unchecked;
//   (5) a common course's count of local courses is its own list's, not the course file's older number;
//   (6) a file that does not arrive is named;
//   (8) an address that names a view shows it, not the lines above it;
//   (7) the old address lands here with its words, and the old page offers the view no more.
const fs = require("fs");
const path = require("path");
let JSDOM;
try { ({ JSDOM } = require("jsdom")); }
catch (e) { ({ JSDOM } = require(path.join(__dirname, "..", "node_modules", "jsdom"))); }
process.chdir(path.join(__dirname, ".."));
const src = (f) => fs.readFileSync(f, "utf8");
const FILES = ["commons_progress.js", "commons_addresses.js", "commons_program_records.js", "commons_handover.js", "commons_data.js", "commons_jobs.js", "commons_front.js", "commons.js"].map(src);
const DATA = JSON.parse(src("kb/status/commons_data.json"));
const results = [];
function check(name, ok, why) { results.push([name, !!ok]); console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  <- " + why)); }
const txt = (n) => (n && n.textContent || "").trim().replace(/\s+/g, " ");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms) { const end = Date.now() + (ms || 8000); while (!fn() && Date.now() < end) await sleep(10); return fn(); }

const LOOKUP = { _built_at: "2026-07-09", colleges: ["Cabrillo College", "Butte College", "Cerritos College"], rows: [
  [0, "CCC1", "ADAPT", "90", "Adapted Weight Training", 1, "C", "0835.00: Physical Education", "", "", ""],
  [1, "CCC2", "ADAPT", "94", "Adaptive Tennis", 0.5, "C", "0835.00: Physical Education", "", "", ""],
  [2, "CCC3", "KIN", "1", "Yoga", 1, "C", "0835.00: Physical Education", "", "", ""]
] };
const MEMBERS = { generated_at: "2026-12-26 06:34", colleges: ["Cabrillo College", "Butte College", "Cerritos College"], members: {
  "PEDS M1029": [{ c: 0, n: "ADAPT 90", t: "Adapted Weight Training", cn: "CCC1" }, { c: 1, n: "PE 9", t: "Adapted PE", cn: "CCC8" }, { c: 2, n: "PE 7", t: "Adapted PE", cn: "CCC9" }],
  "KINE M1344": [{ c: 2, n: "KIN 1", t: "Yoga", cn: "CCC3" }] } };
const UC = { generated_at: "2026-12-26 06:34", rows: [
  { kind: "Course", id: "PEDS M1029", title: "Adaptive Physical Education", disc: "Physical Education Disabled Students", units: 1, members: 2 },
  { kind: "Course", id: "DANC M1018", title: "Introduction to Adapted Dance", disc: "Dance", units: 1, members: 1 },
  { kind: "Course", id: "KINE M1344", title: "Yoga, Beginning", disc: "Kinesiology", units: 1, members: 1 }
] };

function open(hash, opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html" + hash, runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, loads = [], signins = [], views = {};
  Object.defineProperty(w, "innerHeight", { value: 1000, configurable: true });
  w.Element.prototype.scrollIntoView = () => {};
  w.HTMLCanvasElement.prototype.getContext = () => null;
  w.CPL_SESSION = { get: () => null, isFresh: () => true, ensureFresh: () => Promise.resolve(null), authHeaders: (x) => Object.assign({}, x || {}), viewAddress: (t, fn) => { views[t] = fn; } };
  const run = (s) => { const e = w.document.createElement("script"); e.textContent = s; w.document.body.appendChild(e); };
  w.scrollTo = () => {};
  w.fetch = (url, init) => {
    const u = String(url).split("?")[0], hit = u === "kb/status/commons_data.json" ? DATA : /rest\/v1|rpc\//.test(u) ? [] : fs.existsSync(u) && fs.statSync(u).isFile() ? JSON.parse(src(u)) : null;
    return Promise.resolve(hit ? { ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(hit))) } : { ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  w.CPL_TABS = { loadScript: (f, name, cb) => {
    loads.push(f);
    setTimeout(() => {
      if (f === opts.missing) { cb(); return; }
      if (["commons_gather_view.js", "coci_lookup.js", "commons_gather.js"].includes(f)) run(src(f));
      if (f === "coci_lookup_data.js") w.CPL_COCI_LOOKUP = JSON.parse(JSON.stringify(LOOKUP));
      if (f === "unified_courses_data.js") w.CPL_UNIFIED_COURSES = JSON.parse(JSON.stringify(UC));
      if (f === "unified_courses_members.js") w.CPL_UC_MEMBERS = JSON.parse(JSON.stringify(MEMBERS));
      cb();
    }, 0);
  } };
  w.CPL_REVIEWER_SIGNIN = { mountInto: (m, o) => { signins.push(o); m.textContent = "SIGN-IN BOX"; } };
  FILES.forEach(run);
  return { w, d: w.document, loads, signins, views, boot: (o) => w.CPL_COMMONS.boot(o),
    go: (h) => { w.location.hash = h; w.dispatchEvent(new w.CustomEvent("cpl-tab-activated", { detail: { tab: "commons" } })); } };
}
const q = (x) => x.d.getElementById("cg-w");
const table = (x, label) => Array.from(x.d.querySelectorAll(".cg-wrap")).filter((r) => (r.getAttribute("aria-label") || "").indexOf(label) === 0)[0];
const rowOf = (x, words) => Array.from(x.d.querySelectorAll(".cg-wrap tbody tr")).filter((r) => txt(r).indexOf(words) >= 0)[0];
const HEAVY = ["coci_lookup.js", "coci_lookup_data.js", "commons_gather.js", "unified_courses_data.js", "unified_courses_members.js"];
const ready = (x) => until(() => rowOf(x, "PEDS M1029"));

(async () => {
  // (1) the view, inside Collect
  const A = open("#commons/bar/more/gather?w=adapt"); A.boot();
  check("(1) ⭐ #commons/bar/more/gather?w=adapt opens Gather on its word", await ready(A), txt(A.d.getElementById("commons-root")).slice(0, 300));
  const words = (x) => Array.from(x.d.querySelectorAll(".cdd-views .cdd-viewword")), word = (x, t) => words(x).filter((a) => txt(a) === t)[0];
  check("(1) the More tab is pressed, and its row of views names this one", /^More/.test(txt(A.d.querySelector('.cmf-cview [role="tab"][aria-selected="true"], #cmf-cview [role="tab"][aria-selected="true"]'))) && word(A, "Gather courses") && word(A, "Gather courses").getAttribute("aria-current") === "page", words(A).map(txt).join(" | "));
  check("(1) ⭐ a loose local course from the Courses List is offered too", !!rowOf(A, "Adaptive Tennis"), Array.from(A.d.querySelectorAll(".cg-wrap tbody tr")).map(txt).join(" | ").slice(0, 300));
  check("(1) a course whose title does not hold the word is not", !rowOf(A, "Yoga"), "Yoga is in");
  // (5) the count
  const n = rowOf(A, "PEDS M1029"), cells = n && Array.from(n.cells).map(txt);
  check("(5) ⭐ a common course counts its own list of local courses (3), not the course file's older 2", cells && cells.includes("3") && !cells.includes("2"), JSON.stringify(cells));
  // (3) the words
  check("(3) ⭐ the words stay in the address once the page has drawn", A.w.location.hash === "#commons/bar/more/gather?w=adapt", A.w.location.hash);
  const box = q(A);
  box.value = "adapt dance"; box.dispatchEvent(new A.w.Event("input", { bubbles: true }));
  check("(3) a typed word goes into the address", await until(() => /[?&]w=adapt%20dance/.test(A.w.location.hash)), A.w.location.hash);
  const back = A.views.commons ? A.views.commons() : "";
  check("(3) ⭐ a sign-in link comes back to the words", /^commons\/bar\/more\/gather\?w=adapt%20dance/.test(back), back);
  // (2) the files
  const C = open("#commons/bar/more"); C.boot(); await until(() => word(C, "Gather courses")); await sleep(60);
  check("(2) ⭐ the bar's More tab loads the small file and none of Gather's own", C.loads.includes("commons_gather_view.js") && !HEAVY.some((f) => C.loads.includes(f)), C.loads.join(", "));
  check("(2) the view loads each of them once", HEAVY.every((f) => A.loads.filter((y) => y === f).length === 1), A.loads.join(", "));
  if (word(C, "Gather courses")) word(C, "Gather courses").click();
  check("(2) its word opens it, with no words yet", await until(() => C.w.location.hash === "#commons/bar/more/gather" && q(C)), C.w.location.hash);
  // (4) new words, same words
  const B = open("#commons/bar/more/gather?w=adapt"); B.boot(); await ready(B);
  const tick = rowOf(B, "PEDS M1029").querySelector("input[type=checkbox]"); tick.click();
  /* the bar draws the view again on the same words, as it does after a renewed sign-in (mountCdc) */
  const was = B.d.querySelector(".cdd");
  B.w.CPL_COMMONS_DATA.embed(B.d.getElementById("cmf-cview-cdc-more"), { route: "gather?w=adapt" });
  await until(() => B.d.querySelector(".cdd") !== was && rowOf(B, "PEDS M1029"));
  const again = rowOf(B, "PEDS M1029");
  check("(4) ⭐ a redraw on the same words keeps what the person unchecked", again && B.d.querySelector(".cdd") !== was && again.querySelector("input[type=checkbox]").checked === false, again ? "checked " + again.querySelector("input[type=checkbox]").checked : "no row");
  B.go("#commons/bar/more/gather?w=yoga");
  check("(4) ⭐ an address with new words is a new gather", await until(() => rowOf(B, "KINE M1344") && !rowOf(B, "PEDS M1029")), txt(B.d.querySelector(".cdd")).slice(0, 300));
  const dict = word(B, "The data dictionary"); if (dict) dict.click(); await sleep(30);
  check("(3) another view keeps none of them", B.w.location.hash === "#commons/bar/more/dictionary", B.w.location.hash);
  // (8) an address that names a view shows it: the bar scrolls past its own lines (jsdom has no layout, so the sizes are given)
  const V = open("#commons/bar/more/gather?w=adapt"), HP = V.w.HTMLElement.prototype, isBox = (n) => n.id !== "cmf-cview-cdc-more" && n.contains(V.d.getElementById("cmf-cview-cdc-more")) && !!n.closest("#cmf-cview");
  Object.defineProperty(HP, "scrollHeight", { get() { return isBox(this) ? 2000 : 0; }, configurable: true });
  Object.defineProperty(HP, "clientHeight", { get() { return isBox(this) ? 400 : 0; }, configurable: true });
  HP.getBoundingClientRect = function () { return { top: this.id === "cmf-cview-cdc-more" ? 750 : 450, left: 0, width: 100, height: 100, right: 100, bottom: 0 }; };
  const css0 = V.w.getComputedStyle.bind(V.w); V.w.getComputedStyle = (n, p) => (isBox(n) ? { overflowY: "auto", getPropertyValue: () => "" } : css0(n, p));
  V.boot(); await ready(V);
  check("(8) ⭐ the bar scrolls to the row of views, whose place is as tall as the bar", await until(() => Array.from(V.d.querySelectorAll("#cmf-cview, #cmf-cview *")).some((n) => n.scrollTop === 300)) && V.d.getElementById("cmf-cview-cdc-more").style.minHeight === "400px", V.d.getElementById("cmf-cview-cdc-more").style.minHeight);
  // (9) COBIx on #5526: a link whose words stand in another order, and a person who leaves before the files arrive
  const O = open("#commons/bar/more/gather?to=PEDS%20M1029&w=adapt"); O.boot(); await ready(O);
  check("(9) ⭐ a link in another order opens, and the address takes Gather's own order", await until(() => O.w.location.hash === "#commons/bar/more/gather?w=adapt&to=PEDS%20M1029"), O.w.location.hash);
  const GONE = open("#commons/bar/more/gather?w=adapt"); GONE.boot(); await until(() => /Loading the courses/.test(txt(GONE.d.querySelector(".cdd"))));
  const left = Array.from(GONE.d.querySelectorAll('.cdd [role="status"]')).filter((p) => /Loading the courses/.test(txt(p)))[0].parentNode; left.remove();
  await until(() => HEAVY.every((f) => GONE.loads.includes(f))); await sleep(150);
  check("(9) ⭐ one who left before the files came gets nothing drawn behind them", !left.querySelector(".cg-wrap") && /Loading the courses/.test(txt(left)), txt(left).slice(0, 120));
  // (6) a file that does not arrive
  for (const f of ["unified_courses_members.js", "coci_lookup.js"]) {
    const M = open("#commons/bar/more/gather?w=adapt", { missing: f }); M.boot();
    const said = await until(() => Array.from(M.d.querySelectorAll('.cdd [role="alert"]')).filter((p) => /Gather/.test(txt(p)))[0]);
    check("(6) " + f + " does not arrive: the page says so and the way back, names no file, and the words stay", said && txt(said) === "Gather could not be loaded. Reload to try again." && M.w.location.hash === "#commons/bar/more/gather?w=adapt", txt(said) + " " + M.w.location.hash);
  }
  // (7) the old address and the old page
  check("(7) a Collect address with words lands in the bar with them", A.w.CPL_COMMONS.collectToBar("#collect/gather?w=adapt%20pe") === "commons/bar/more/gather?w=adapt%20pe", A.w.CPL_COMMONS.collectToBar("#collect/gather?w=adapt%20pe"));
  const L = (a) => A.w.CPL_COMMONS_ADDRESSES.lands(a);
  check("(7) ⭐ the old address lands here with its words", L("#coci-lookup/gather?w=adapt&to=PEDS%20M1029") === "#commons/bar/more/gather?w=adapt&to=PEDS%20M1029" && L("#coci-lookup/gather") === "#commons/bar/more/gather", L("#coci-lookup/gather?w=adapt&to=PEDS%20M1029"));
  check("(7) a saved filter's address too", L("#coci-lookup/gather?f=adapted-pe") === "#commons/bar/more/gather?f=adapted-pe", L("#coci-lookup/gather?f=adapted-pe"));
  check("(7) the old page offers no Gather view", !/\["gather", "Gather"\]/.test(src("coci_lookup.js")), "the view is still in its row");
  check("(7) the site publishes both files", /^publish commons_gather\.js$/m.test(src(".github/pages_allowlist.txt")) && /^publish commons_gather_view\.js$/m.test(src(".github/pages_allowlist.txt")), "allowlist");
  const failed = results.filter((r) => !r[1]).length;
  console.log("collect_gather: " + (results.length - failed) + "/" + results.length + " passed");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
