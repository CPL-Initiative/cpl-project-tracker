// SkyView — the C-ID rule never switches off in silence (COBIx on #4105).
//
// The C-ID flag rides in a sidecar (prototype/ccr_universe_cid.json). When the
// read failed, cidOf() returned null everywhere and nothing was said, so a C-ID
// course could be staged into an M-ID and saved. applyMove checks the rule once,
// at staging, so a move restored from the stored list, or staged before the
// sidecar landed, was never checked at all.
//
// Guards: a failed sidecar read puts one line in the hint; Save then holds every
// move into an M-ID (still staged, still stored) and writes nothing for it; with
// the list landing after the stored moves were restored, Save holds the C-ID
// course's move into an M-ID and writes the rest.
//
// Run from repo root: `node tests/ccr_skyview_cid_missing.test.js`.
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.dirname(__dirname);
const results = [];
const check = (name, cond, why) => results.push([name, !!cond, why]);

const U = {
  _generated_from: "fixture",
  counts: { identities: 3, stand_alone: 0, points: 3, orbiting: 0, orbiting_cross: 0, rim: 0, disciplines: 1,
            member_rows: 4, member_rows_all_identities: 4, described_courses: 0 },
  why_bits: { subject: 1, subj4: 2, title: 4, top: 8, units: 16, credit: 32 },
  bounds: { x0: -200, x1: 200, y0: -200, y1: 200 },
  islands: [
    { d: "Health", sh: "health", x: 0, y: 0, r: 90, n: 3, sa: 0, al: 0, p: [
      { i: "HLTH M1001", x: 0,  y: 0,  t: "Personal Health",  n: 2, s: 0, f: 0, r: 0, u: 3 },
      { i: "HLTH M1002", x: 60, y: 0,  t: "Health Education", n: 1, s: 0, f: 0, r: 0, u: 3 },
      { i: "PH 100",     x: 0,  y: 60, t: "Personal Health",  n: 1, s: 1, f: 0, r: 0, u: 3 },
    ] },
  ],
};
const STAMP = "2026-11-06 22:14";
const MEM = {
  _generated_from: STAMP,
  colleges: ["Alpha College", "Beta College"],
  counts: { identities: 3, members: 4, dropped_no_key: 0, cn_on_multiple_identities: 0 },
  m: {
    "HLTH M1001": [[100, "HED 100", 0], [200, "HLTH 1", 1]],
    "HLTH M1002": [[300, "HED 300", 0]],
    "PH 100": [[400, "KIN 100", 1]],
  },
};
const ATLAS = { _generated_from: "fixture", totals: { decision_components: 0, identities_inbrowser: 3,
                suggestion_groups: 0, member_rows: 4 },
                disciplines: [{ name: "Health", decisions: 0, ids: 3, members: 4, flagged: 0, reviewed: 0 }], detail: {} };
const KEY = "skyview:staged:" + STAMP;
// HED 100 carries C-ID PH 100; HLTH 1 carries none. Both are staged into the M-ID HLTH M1002.
const SEED = [
  { cn: "CCC000000100", d: "100", code: "HED 100", college: "Alpha College", to: "HLTH M1002", from: "HLTH M1001", home: "HLTH M1001" },
  { cn: "CCC000000200", d: "200", code: "HLTH 1", college: "Beta College", to: "HLTH M1002", from: "HLTH M1001", home: "HLTH M1001" },
];

const tpl = fs.readFileSync(path.join(ROOT, "prototype/ccr_atlas_v1.html"), "utf8");
const ujs = fs.readFileSync(path.join(ROOT, "prototype/ccr_universe.js"), "utf8");
const safe = (o) => JSON.stringify(o).replace(/<\//g, "<\\/");
const html = tpl.replace("__DATA__", safe(ATLAS)).replace("__GRAPHJS__", "")
  .replace("__ESLDATA__", "null").replace("__ESLJS__", "")
  .replace("__UNIVDATA__", safe(U)).replace("__UNIVMEM__", safe(MEM)).replace("__UNIVJS__", ujs);
const tick = () => new Promise((r) => setTimeout(r, 0));

function boot(inlineCid, fetchedCid) {
  const posted = [];
  const dom = new JSDOM(html, {
    runScripts: "dangerously", pretendToBeVisual: true,
    url: "https://example.org/prototype/skyview.html",
    beforeParse(window) {
      window.localStorage.setItem(KEY, JSON.stringify(SEED));
      window.CPL_TEAM_PHRASE = { get: () => "fixture-team-phrase" };
      window.CPL_SESSION = { get: () => ({ email: "curator@example.org" }),
                             ensureFresh: () => Promise.resolve({ access_token: "t", email: "curator@example.org" }) };
      window.CPL_SKYVIEW_OPENS = "map";
      if (inlineCid) window.CPL_CCR_UNIVERSE_CID = inlineCid;
      const noop = () => {};
      window.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, {
        get: (t, k) => (k === "measureText" ? (s) => ({ width: String(s).length * 6 }) :
                        k === "createRadialGradient" ? () => ({ addColorStop: noop }) : (k in t ? t[k] : noop)),
        set: (t, k, v) => { t[k] = v; return true; } });
      window.fetch = (url, opts) => {
        if (/\/rest\/v1\/kb_curation/.test(url) && opts && opts.method === "POST") {
          posted.push(JSON.parse(opts.body));
          return Promise.resolve({ ok: true, status: 201, json: () => Promise.resolve(null) });
        }
        if (/\/rest\/v1\/kb_curation\?/.test(url))
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]) });
        // The sidecar arrives late when the case serves one, after the stored moves are restored.
        if (fetchedCid && /ccr_universe_cid\.json$/.test(url))
          return new Promise((r) => setTimeout(() => r({ ok: true, status: 200, json: () => Promise.resolve(fetchedCid) }), 5));
        // Otherwise the sidecar (and anything else) fails: a 404.
        return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
      };
    },
  });
  return { w: dom.window, posted };
}
const hint = (w) => (w.document.getElementById("u-hint") || {}).textContent || "";
const loaded = (w) => new Promise((r) => { if (w.document.readyState === "complete") r(); else w.addEventListener("load", r); });

(async () => {
  // ── the sidecar read fails ─────────────────────────────────────────────────
  const a = boot(null);
  await loaded(a.w); for (let i = 0; i < 6; i++) await tick();
  const sa = a.w.__ccrUniverseState();
  check("(1) ⭐ a failed sidecar read is said: the hint names that the C-ID rule is not checked",
    sa.cidState === "missing" && /The C-ID list could not be read, so the C-ID rule is not checked\./.test(hint(a.w)),
    sa.cidState + " | " + hint(a.w));
  check("(2) both restored moves are staged", sa.moves.length === 2, JSON.stringify(sa.moves));
  const btnA = a.w.document.getElementById("u-save-merges");
  check("(3) Save is offered", !!btnA);
  if (btnA) btnA.click();
  for (let i = 0; i < 4; i++) await tick();
  const sa2 = a.w.__ccrUniverseState();
  check("(4) ⭐ Save writes no move into an M-ID while the list is not read", a.posted.length === 0, JSON.stringify(a.posted));
  check("(5) …the moves stay staged and stored, and the hint says why",
    sa2.moves.length === 2 && JSON.parse(a.w.localStorage.getItem(KEY) || "[]").length === 2 &&
    /Held, still staged/.test(hint(a.w)) && /C-ID list could not be read/.test(hint(a.w)), hint(a.w));

  // ── the sidecar lands after the moves were restored: only the C-ID course is held ──
  const b = boot(null, { cid: { "100": ["PH 100"] } });
  await loaded(b.w); for (let i = 0; i < 6; i++) await tick();
  await new Promise((r) => setTimeout(r, 20));
  check("(6a) both moves were restored before the list landed", b.w.__ccrUniverseState().moves.length === 2,
    JSON.stringify(b.w.__ccrUniverseState().moves));
  check("(6) a read sidecar says nothing about the rule", b.w.__ccrUniverseState().cidState === "ok" &&
    !/C-ID list could not be read/.test(hint(b.w)), hint(b.w));
  const btnB = b.w.document.getElementById("u-save-merges");
  if (btnB) btnB.click();
  for (let i = 0; i < 4; i++) await tick();
  const sb = b.w.__ccrUniverseState();
  check("(7) ⭐ Save re-checks the rule: the C-ID course's move into an M-ID is held, the other saves",
    b.posted.length === 1 && b.posted[0].length === 1 && b.posted[0][0].course_id === "CN:CCC000000200" &&
    sb.moves.length === 1 && sb.moves[0].cn === "CCC000000100", JSON.stringify([b.posted, sb.moves]));
  check("(8) the hint names the held move and the rule",
    /Held, still staged: HED 100 into HLTH M1002/.test(hint(b.w)) && /not mapped to M-IDs/.test(hint(b.w)), hint(b.w));

  let pass = 0;
  for (const [n, ok, why] of results) {
    console.log((ok ? "PASS" : "FAIL") + "  " + n + (!ok && why ? "  — " + why : ""));
    if (ok) pass++;
  }
  console.log(`\n${pass}/${results.length} checks passed`);
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
