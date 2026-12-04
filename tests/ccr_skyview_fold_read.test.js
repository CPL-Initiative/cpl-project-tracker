// SkyView — the C-ID/CCN pattern folds never fail or skip in silence (COBIx's review of #4101).
//
// SkyView reads kb/reference/cid_pattern_folds.json beside the page and draws each folded course with its C-ID
// group. Before this, a failed read set foldState "blocked" and said nothing, so every folded course quietly showed in
// its old M-ID; and applyFolds returned quietly on a fold whose course is no longer in the map's members.
//
// Guards:
//   (1) a failed read puts one line in the hint naming how many folded courses show in their old M-IDs, the count
//       taken from window.CPL_CID_FOLD_COUNT (prototype/build_ccr_atlas.py writes it from the fold file);
//   (2) a read file applies the fold whose course is present, and lists and names the one whose course is gone;
//   (3) the built page carries the count the fold file gives, so the hint's number is computed, never typed.
//
// Run from repo root: `node tests/ccr_skyview_fold_read.test.js`.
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
// HED 100 is in the members and folds into PH 100; HED 900's control number is in no member list (it left).
const FOLDS = { folded: [
  { college: "Alpha College", course: "HED 100", title: "Personal Health", from_mid: "HLTH M1001", target: "PH 100",
    target_title: "Personal Health", control_number: "CCC000000100", control_numbers: ["CCC000000100"] },
  { college: "Alpha College", course: "HED 900", title: "Health Today", from_mid: "HLTH M1002", target: "PH 100",
    target_title: "Personal Health", control_number: "CCC000000900", control_numbers: ["CCC000000900"] },
] };

// The count the build writes, computed here the way prototype/build_ccr_atlas.py computes it (the reader's guard:
// a "with Support" row never folds).
const COMMITTED = JSON.parse(fs.readFileSync(path.join(ROOT, "kb/reference/cid_pattern_folds.json"), "utf8"));
const FOLD_COUNT = COMMITTED.folded.filter((r) => !/with\s+support/i.test((r.title || "") + " " + (r.target_title || ""))).length;

const tpl = fs.readFileSync(path.join(ROOT, "prototype/ccr_atlas_v1.html"), "utf8");
const ujs = fs.readFileSync(path.join(ROOT, "prototype/ccr_universe.js"), "utf8");
const safe = (o) => JSON.stringify(o).replace(/<\//g, "<\\/");
const html = tpl.replace("__DATA__", safe(ATLAS)).replace("__GRAPHJS__", "")
  .replace("__ESLDATA__", "null").replace("__ESLJS__", "")
  .replace("__UNIVDATA__", safe(U)).replace("__UNIVMEM__", safe(MEM))
  .replace("__UNIVJS__", "window.CPL_CID_FOLD_COUNT=" + FOLD_COUNT + ";\n" + ujs);
const tick = () => new Promise((r) => setTimeout(r, 0));

function boot(foldsFile, inlineCid) {
  const dom = new JSDOM(html, {
    runScripts: "dangerously", pretendToBeVisual: true,
    url: "https://example.org/prototype/skyview.html",
    beforeParse(window) {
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
      window.fetch = (url) => {
        if (/\/rest\/v1\/kb_curation\?/.test(url))
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]) });
        if (foldsFile && /cid_pattern_folds\.json$/.test(url))
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(foldsFile) });
        // Otherwise the fold file (and anything else) fails: a 404.
        return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
      };
    },
  });
  return dom.window;
}
const hint = (w) => (w.document.getElementById("u-hint") || {}).textContent || "";
const loaded = (w) => new Promise((r) => { if (w.document.readyState === "complete") r(); else w.addEventListener("load", r); });

(async () => {
  // ── the fold file cannot be read (nor the C-ID list: its own line keeps the fold line) ──
  const a = boot(null);
  await loaded(a); for (let i = 0; i < 8; i++) await tick();
  const sa = a.__ccrUniverseState();
  const words = "The C-ID pattern folds could not be read, so " + FOLD_COUNT.toLocaleString("en-US") +
    " folded courses show in their old M-IDs.";
  check("(1) ⭐ a failed read is said: the hint names how many folded courses show in their old M-IDs",
    sa.foldState === "blocked" && hint(a).indexOf(words) >= 0, sa.foldState + " | " + hint(a));
  check("(1) the C-ID list's failure line keeps the fold line", /The C-ID list could not be read/.test(hint(a)), hint(a));
  check("(1) …and nothing moved", sa.membersOf("PH 100").length === 1, JSON.stringify(sa.membersOf("PH 100")));

  // ── the fold file is read: one fold applies, one names a course no longer in the members ──
  const b = boot(FOLDS, { cid: {} });
  await loaded(b); for (let i = 0; i < 8; i++) await tick();
  const sb = b.__ccrUniverseState();
  check("(2) the read file applies the fold whose course is present",
    sb.foldState === "ok" && sb.membersOf("PH 100").some((m) => m.cn === "CCC000000100" && m.fold === "PH 100"),
    JSON.stringify(sb.membersOf("PH 100")));
  check("(2) ⭐ the fold whose course left is listed, not skipped in silence",
    sb.foldsSkipped.length === 1 && sb.foldsSkipped[0].course === "HED 900" && sb.foldsSkipped[0].from_mid === "HLTH M1002",
    JSON.stringify(sb.foldsSkipped));
  check("(2) …and the hint names it",
    /1 C-ID pattern fold was not applied: the course is no longer in the map's members \(Alpha College HED 900, HLTH M1002\)\./.test(hint(b)),
    hint(b));
  check("(2) a read file says nothing about a failed read", !/pattern folds could not be read/.test(hint(b)), hint(b));

  // ── the built page carries the computed count ──────────────────────────────
  const served = fs.readFileSync(path.join(ROOT, "prototype/skyview.html"), "utf8");
  check("(3) the built page's fold count is the fold file's", served.indexOf("window.CPL_CID_FOLD_COUNT=" + FOLD_COUNT + ";") >= 0,
    (served.match(/CPL_CID_FOLD_COUNT=\d+/) || [""])[0]);

  let pass = 0;
  for (const [n, ok, why] of results) {
    console.log((ok ? "PASS" : "FAIL") + "  " + n + (!ok && why ? "  — " + why : ""));
    if (ok) pass++;
  }
  console.log(`\n${pass}/${results.length} checks passed`);
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
