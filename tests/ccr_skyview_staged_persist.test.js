// SkyView — staged moves survive a reload, and saved moves stay where they were put.
//
// S766: `moves` and `movedTo` lived in memory only, so a reload lost every
// staged move, and Save deleted movedTo for the rows it wrote, so a saved move
// went back to its old home on the map until the next rebuild (CCC000005358 is
// saved to PEDS M1029 and the map drew it in PEDS M10CP). Nothing read
// kb_curation back.
//
// Guards, in order: the staged list restores from localStorage; a stale entry
// (target off the map, or a course no longer under its recorded home) is
// dropped and named; the beforeunload guard is live only while a move is
// staged; the saved overlay applies a live row, skips a dead target and skips a
// row already true on the map; Save keeps the saved row visible in its own
// words; Put back clears the stored list.
//
// Run from repo root: `node tests/ccr_skyview_staged_persist.test.js`.
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.dirname(__dirname);
const results = [];
const check = (name, cond, why) => results.push([name, !!cond, why]);
const done = () => {
  let pass = 0;
  for (const [n, ok, why] of results) {
    console.log((ok ? "PASS" : "FAIL") + "  " + n + (!ok && why ? "  — " + why : ""));
    if (ok) pass++;
  }
  console.log(`\n${pass}/${results.length} checks passed`);
  process.exit(pass === results.length ? 0 : 1);
};

const U = {
  _generated_from: "fixture",
  counts: { identities: 3, stand_alone: 0, points: 3, orbiting: 0, orbiting_cross: 0, rim: 0, disciplines: 1,
            member_rows: 8, member_rows_all_identities: 8, described_courses: 0 },
  why_bits: { subject: 1, subj4: 2, title: 4, top: 8, units: 16, credit: 32 },
  bounds: { x0: -200, x1: 200, y0: -200, y1: 200 },
  islands: [
    { d: "Welding", sh: "welding", x: 0, y: 0, r: 90, n: 3, sa: 0, al: 0, p: [
      { i: "WELD M1109", x: 0,  y: 0,  t: "Introduction to Welding",               n: 5, s: 0, f: 0, r: 0, u: 2 },
      { i: "WELD M1106", x: 60, y: 0,  t: "Introduction to the Welding Processes", n: 2, s: 0, f: 0, r: 0, u: 3 },
      { i: "WELD M1200", x: 0,  y: 60, t: "Welding Metallurgy",                     n: 1, s: 0, f: 0, r: 0, u: 3 },
    ] },
  ],
};
const STAMP = "2026-11-06 22:14";
const MEM = {
  _generated_from: STAMP,
  colleges: ["American River College", "Barstow Community College", "Chabot College", "Glendale Community College"],
  counts: { identities: 3, members: 8, dropped_no_key: 0, cn_on_multiple_identities: 0 },
  m: {
    "WELD M1109": [[300, "WELD 300", 0], [50, "WELD 50A", 1], [70, "WELD 70", 2], [117, "WELD 117", 3], [205, "WELD 205", 0]],
    "WELD M1106": [[901, "WELD 901", 1], [902, "WELD 902", 2]],
    "WELD M1200": [[950, "WELD 950", 3]],
  },
};
const ATLAS = { _generated_from: "fixture", totals: { decision_components: 0, identities_inbrowser: 3,
                suggestion_groups: 0, member_rows: 8 },
                disciplines: [{ name: "Welding", decisions: 0, ids: 3, members: 8, flagged: 0, reviewed: 0 }], detail: {} };

const KEY = "skyview:staged:" + STAMP;
const SEED = [
  // restores: WELD 300 is still under WELD M1109, and WELD M1106 is on the map
  { cn: "CCC000000300", d: "300", code: "WELD 300", college: "American River College", to: "WELD M1106", from: "WELD M1109", home: "WELD M1109" },
  // stale: the target is not on the map any more
  { cn: "CCC000000050", d: "50", code: "WELD 50A", college: "Barstow Community College", to: "WELD M9999", from: "WELD M1109", home: "WELD M1109" },
  // stale: the course is no longer under its recorded home
  { cn: "CCC000000950", d: "950", code: "WELD 950", college: "Glendale Community College", to: "WELD M1106", from: "WELD M1109", home: "WELD M1109" },
];
const ROWS = [
  { course_id: "CN:CCC000000205", value: "WELD M1200" },   // applies: the map has it in WELD M1109
  { course_id: "CN:CCC000000117", value: "WELD M0000" },   // a dead target: skipped
  { course_id: "CN:CCC000000901", value: "WELD M1106" },   // already true on the map: skipped
];

const tpl = fs.readFileSync(path.join(ROOT, "prototype/ccr_atlas_v1.html"), "utf8");
const ujs = fs.readFileSync(path.join(ROOT, "prototype/ccr_universe.js"), "utf8");
const safe = (o) => JSON.stringify(o).replace(/<\//g, "<\\/");
const html = tpl.replace("__DATA__", safe(ATLAS)).replace("__GRAPHJS__", "")
  .replace("__ESLDATA__", "null").replace("__ESLJS__", "")
  .replace("__UNIVDATA__", safe(U)).replace("__UNIVMEM__", safe(MEM)).replace("__UNIVJS__", ujs);

const fetches = [];
const posted = [];
const dom = new JSDOM(html, {
  runScripts: "dangerously", pretendToBeVisual: true,
  url: "https://example.org/prototype/skyview.html",
  beforeParse(window) {
    window.localStorage.setItem(KEY, JSON.stringify(SEED));
    window.CPL_API = require("../cpl_api.js");   // the page loads it first
    window.CPL_TEAM_PHRASE = { get: () => "fixture-team-phrase" };
    // Rung 2, so Save is offered. The write itself is answered by the fetch below.
    window.CPL_SESSION = { get: () => ({ email: "curator@example.org" }),
                           ensureFresh: () => Promise.resolve({ access_token: "t", email: "curator@example.org" }) };
    window.CPL_SKYVIEW_OPENS = "map";
    // The C-ID list is read (and names none of these courses), so Save may write a move into an M-ID.
    window.CPL_CCR_UNIVERSE_CID = { cid: {} };
    const noop = () => {};
    window.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, {
      get: (t, k) => (k === "measureText" ? (s) => ({ width: String(s).length * 6 }) :
                      k === "createRadialGradient" ? () => ({ addColorStop: noop }) : (k in t ? t[k] : noop)),
      set: (t, k, v) => { t[k] = v; return true; } });
    window.fetch = (url, opts) => {
      fetches.push({ url: String(url), opts: opts || {} });
      if (/\/rest\/v1\/kb_curation/.test(url) && opts && opts.method === "POST") {
        posted.push(JSON.parse(opts.body));
        return Promise.resolve({ ok: true, status: 201, json: () => Promise.resolve(null) });
      }
      if (/\/rest\/v1\/kb_curation\?/.test(url))
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(ROWS) });
      return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
    };
  },
});
const w = dom.window, d = w.document;
const q = (s) => d.querySelector(s);
const qa = (s) => Array.from(d.querySelectorAll(s));
const st = () => w.__ccrUniverseState();
const text = (sel) => (q(sel) ? q(sel).textContent : "");
const pointer = (type, x, y) => q("#u-cvs").dispatchEvent(
  new w.MouseEvent(type, { clientX: x, clientY: y, bubbles: true, button: 0 }));
const tick = () => new Promise((r) => setTimeout(r, 0));
const stored = () => { try { return JSON.parse(w.localStorage.getItem(KEY) || "null"); } catch (e) { return "bad"; } };
const unloadBlocked = () => {
  const ev = new w.Event("beforeunload", { cancelable: true });
  w.dispatchEvent(ev);
  return ev.defaultPrevented;
};
const CX = 480, CY = 300, K = 3;

(async () => {
  await new Promise((r) => { if (d.readyState === "complete") r(); else w.addEventListener("load", r); });
  await tick();
  w.__ccrUniverse({ solo: true });
  const hintAtRestore = text("#u-hint");
  await tick(); await tick();

  // ── restore ────────────────────────────────────────────────────────────────
  check("(1) ⭐ a reload restores the staged move from this browser",
    st().moves.length === 1 && st().moves[0].cn === "CCC000000300" && st().moves[0].to === "WELD M1106" &&
    st().movedTo["CCC000000300"] === "WELD M1106", JSON.stringify(st().moves));
  check("(2) the hint says it restored one move, not saved",
    /Restored 1 staged move from this browser — not saved/.test(hintAtRestore), hintAtRestore);
  check("(3) ⭐ a stale entry is dropped and named: a target off the map",
    /Dropped 2 staged moves/.test(hintAtRestore) && /WELD 50A \(its target WELD M9999 is not on the map\)/.test(hintAtRestore), hintAtRestore);
  check("(4) …and a course no longer under its recorded home",
    /WELD 950 \(it is no longer under WELD M1109\)/.test(hintAtRestore), hintAtRestore);
  check("(5) the stored list now holds only what restored",
    Array.isArray(stored()) && stored().length === 1 && stored()[0].cn === "CCC000000300", JSON.stringify(stored()));
  check("(6) the stored list carries moves only, no token or email",
    !/curator@example|access_token|"t"/.test(w.localStorage.getItem(KEY) || ""), w.localStorage.getItem(KEY));

  // ── the beforeunload guard ─────────────────────────────────────────────────
  check("(7) ⭐ beforeunload is guarded while a move is staged",
    st().unloadGuard === true && unloadBlocked() === true);

  // ── the saved overlay ──────────────────────────────────────────────────────
  const get = fetches.find((f) => /\/rest\/v1\/kb_curation\?/.test(f.url) && !(f.opts.method));
  check("(8) one anon GET reads the saved SkyView merges, Range-paginated",
    !!get && /select=course_id,value&field=eq\.merge_into&course_id=like\.CN:\*/.test(get.url) &&
    get.opts.headers && /^0-\d+$/.test(get.opts.headers.Range || "") && get.opts.headers.apikey === w.CPL_API.key && !get.opts.headers.Authorization &&
    fetches.filter((f) => /\/rest\/v1\/kb_curation\?/.test(f.url)).length === 1, get && get.url);
  const sv = st().saved;
  check("(9) ⭐ the overlay applies a live row: WELD 205 shows at WELD M1200",
    sv.some((s) => s.cn === "CCC000000205" && s.to === "WELD M1200") && st().movedTo["CCC000000205"] === "WELD M1200",
    JSON.stringify(sv));
  check("(10) …skips a dead target", !sv.some((s) => s.cn === "CCC000000117") && !("CCC000000117" in st().movedTo), JSON.stringify(sv));
  check("(11) …and skips a row already true on the map", !sv.some((s) => s.cn === "CCC000000901"), JSON.stringify(sv));
  check("(12) the hint says where a saved move is undone",
    /saved move is shown at its new home, saved, waiting for the next rebuild; undo one in COBI’s Courses List/.test(text("#u-hint")),
    text("#u-hint"));
  check("(13) a saved move is not staged: nothing to save twice", st().moves.length === 1);

  // The destination's panel names the saved course in its own words and tone.
  const PU = w.CPL_CCR_UNIVERSE;
  const NODE = (id) => { for (const I of PU.islands) for (const p of I.p) if (p.i === id) return p; return null; };
  const scr = (id) => { const p = NODE(id); return [(p.x + st().view.x) * K + CX, (p.y + st().view.y) * K + CY]; };
  w.__ccrUniverseFly(NODE("WELD M1200").x, NODE("WELD M1200").y, K);
  pointer("pointerdown", CX, CY); pointer("pointerup", CX, CY);
  await tick();
  const savedLi = qa("#u-detail ul.mlist > li.saved").find((li) => li.dataset.cn === "CCC000000205");
  check("(14) ⭐ the saved course is listed at its new home as saved, waiting for the next rebuild",
    st().sel === "WELD M1200" && !!savedLi && /saved, waiting for the next rebuild/.test(savedLi.textContent),
    text("#u-detail").slice(0, 300));

  // ── Save keeps the row ─────────────────────────────────────────────────────
  const saveBtn = q("#u-save-merges");
  check("(15) Save is offered for the one staged move", !!saveBtn && /Save 1 move/.test(saveBtn.textContent));
  saveBtn.click();
  await tick(); await tick(); await tick();
  check("(16) Save writes the CN: merge_into row", posted.length === 1 && posted[0][0].course_id === "CN:CCC000000300" &&
    posted[0][0].value === "WELD M1106", JSON.stringify(posted));
  check("(17) ⭐ Save keeps the saved row where it was put", st().moves.length === 0 &&
    st().movedTo["CCC000000300"] === "WELD M1106" && st().saved.some((s) => s.cn === "CCC000000300"),
    JSON.stringify([st().moves, st().movedTo, st().saved]));
  check("(18) Save clears the stored list", w.localStorage.getItem(KEY) === null, w.localStorage.getItem(KEY));
  check("(19) ⭐ beforeunload is not guarded once nothing is staged",
    st().unloadGuard === false && unloadBlocked() === false);
  w.__ccrUniverseFly(NODE("WELD M1106").x, NODE("WELD M1106").y, K);
  pointer("pointerdown", CX, CY); pointer("pointerup", CX, CY);
  await tick();
  const kept = qa("#u-detail ul.mlist > li.saved").find((li) => li.dataset.cn === "CCC000000300");
  check("(20) the saved course reads saved, waiting for the next rebuild, at its destination",
    st().sel === "WELD M1106" && !!kept && /saved, waiting for the next rebuild/.test(kept.textContent),
    text("#u-detail").slice(0, 300));

  // ── a new staged move writes the list; Put back clears it ─────────────────
  w.__ccrUniverseFly(NODE("WELD M1109").x, NODE("WELD M1109").y, K);
  pointer("pointerdown", CX, CY); pointer("pointerup", CX, CY);
  await tick();
  check("(21) the origin names what was saved away from it, with no Put back",
    /Saved to move away \(2\)/.test(text("#u-detail")) && /undo one in COBI/i.test(text("#u-detail")),
    text("#u-detail").slice(0, 400));
  const mv = qa("#u-detail ul.mlist > li .mv").find((b) => b.dataset.code === "WELD 70");
  mv.dispatchEvent(new w.MouseEvent("pointerdown", { bubbles: true, button: 0 }));
  const [bx, by] = scr("WELD M1200");
  pointer("pointermove", bx, by); pointer("pointerup", bx, by);
  await tick();
  check("(22) a new staged move is stored and guarded",
    st().moves.length === 1 && Array.isArray(stored()) && stored()[0].cn === "CCC000000070" && unloadBlocked() === true,
    JSON.stringify(stored()));
  const pb = q('#u-detail [data-putback="CCC000000070"]');
  check("(23) the origin offers Put back for it", !!pb);
  if (pb) pb.click();
  await tick();
  check("(24) ⭐ Put back clears the stored list and the guard",
    st().moves.length === 0 && w.localStorage.getItem(KEY) === null && unloadBlocked() === false,
    String(w.localStorage.getItem(KEY)));
  done();
})().catch((e) => { console.error(e); process.exit(1); });
