// SkyView — one college under two labels is one course, not a shared key (S766).
//
// canMove() refuses a control number that names more than one (code, college)
// pair, because the write `CN:<cn>` cannot say which one moves. MAP files a
// continuing education college's credit courses under "X Credit" beside "X",
// so 1,322 control numbers (2,644 courses: North Orange Continuing Education
// and San Diego College of Continuing Education) read as two courses and were
// locked. noteCourse() now dedupes on (code, collegeKey(college)), the one fold
// the college filter uses (#4099). A key that really names several courses
// (San Jose City College's CIS 106 to 165 under one number) is still refused.
//
// Run from repo root: `node tests/ccr_skyview_shared_key.test.js`.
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

const P = (f) => path.join(ROOT, "prototype", f);
const RU = JSON.parse(fs.readFileSync(P("ccr_universe.json"), "utf8"));
const RM = JSON.parse(fs.readFileSync(P("ccr_universe_members.json"), "utf8"));
const ATLAS = { _generated_from: "fixture", totals: { decision_components: 0, identities_inbrowser: 0,
                suggestion_groups: 0, member_rows: 0 }, disciplines: [], detail: {} };

// The count before the fix, independently: control numbers naming >1 raw (code, college) pair.
const raw = {};
Object.keys(RM.m).forEach((id) => RM.m[id].forEach((r) => {
  const s = raw[r[0]] || (raw[r[0]] = new Set());
  s.add(r[1] + "\u0001" + RM.colleges[r[2]]);
}));
const before = Object.keys(raw).filter((cn) => raw[cn].size > 1).length;

// One synthetic key naming one code at two genuinely different colleges, so (6) always has a
// case: the build drops the pinned Citrus rows, which were today's only such keys (S786, #4454).
// It joins the page's payload only; `raw` and the counts in (5) are the real data's.
const SYN_CN = 999999901;
{
  const ci = (name) => RM.colleges.findIndex((c) => String(c).trim() === name);
  const a = ci("Citrus College"), b = ci("College of the Desert"), host = Object.keys(RM.m)[0];
  if (a < 0 || b < 0) throw new Error("fixture colleges missing from ccr_universe_members.json");
  RM.m[host].push([SYN_CN, "SYNTH 1", a], [SYN_CN, "SYNTH 1", b]);
}

const tpl = fs.readFileSync(P("ccr_atlas_v1.html"), "utf8");
const ujs = fs.readFileSync(P("ccr_universe.js"), "utf8");
const safe = (o) => JSON.stringify(o).replace(/<\//g, "<\\/");
const html = tpl.replace("__DATA__", safe(ATLAS)).replace("__GRAPHJS__", "")
  .replace("__ESLDATA__", "null").replace("__ESLJS__", "")
  .replace("__UNIVDATA__", safe(RU)).replace("__UNIVMEM__", safe(RM)).replace("__UNIVJS__", ujs);
const dom = new JSDOM(html, {
  runScripts: "dangerously", pretendToBeVisual: true,
  url: "https://example.org/prototype/skyview.html",
  beforeParse(window) {
    window.CPL_TEAM_PHRASE = { get: () => "fixture-team-phrase" };
    window.CPL_SKYVIEW_OPENS = "map";
    const noop = () => {};
    window.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, {
      get: (t, k) => (k === "measureText" ? (s) => ({ width: String(s).length * 6 }) :
                      k === "createRadialGradient" ? () => ({ addColorStop: noop }) : (k in t ? t[k] : noop)),
      set: (t, k, v) => { t[k] = v; return true; } });
    window.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  },
});
const w = dom.window, d = w.document;
const st = () => w.__ccrUniverseState();
const tick = () => new Promise((r) => setTimeout(r, 0));
const CN = (n) => "CCC" + String(n).padStart(9, "0");

(async () => {
  await new Promise((r) => { if (d.readyState === "complete") r(); else w.addEventListener("load", r); });
  await tick();
  w.__ccrUniverse({ solo: true });
  await tick();

  check("(1) ⭐ FITN 116 (CCC000421449, North Orange Continuing Education and its Credit label) can be re-homed",
    st().canMove("CCC000421449").ok === true, JSON.stringify(st().canMove("CCC000421449")));
  check("(2) ⭐ FITN 110 (CCC000395935) can be re-homed", st().canMove("CCC000395935").ok === true,
    JSON.stringify(st().canMove("CCC000395935")));
  const sj = st().canMove("CCC000591769");
  check("(3) ⭐ San Jose City College's CIS 106 to 165 under one number is still refused",
    sj.ok === false && sj.others.length === 7, JSON.stringify(sj));
  w.__ccrApplyMove("CCC000591769", "KINE M1417");
  const hint = d.querySelector("#u-hint").textContent;
  check("(4) …and the refusal names its six other courses (three listed, three more)",
    /Cannot re-home/.test(hint) && /names 7 courses/.test(hint) && /and 3 more/.test(hint) && st().moves.length === 0, hint);

  const cm = st().canMove;           // one state read: the state object is heavy
  let after = 0;
  Object.keys(raw).forEach((cn) => { if (!cm(CN(cn)).ok) after++; });
  console.log(`  refused control numbers: ${before} before the fold, ${after} after`);
  // 1,761 -> 439 before the build dropped the 110 pinned Citrus rows (drop_false_college_rows,
  // excel_to_dashboard.py); 1,652 -> 330 on a payload built with that drop (S786, #4454).
  check("(5) ⭐ refused control numbers drop from 1,761 to 439 (1,652 to 330 once the build drops the pinned Citrus rows)",
    (before === 1761 && after === 439) || (before === 1652 && after === 330), `${before} -> ${after}`);

  // One code at two genuinely different colleges still refuses, in words that say so.
  const real = Object.keys(raw).find((cn) => {
    const codes = new Set([...raw[cn]].map((s) => s.split("\u0001")[0]));
    return codes.size === 1 && !cm(CN(cn)).ok;
  });
  const same = real === undefined ? SYN_CN : real;
  check("(6a) the shared-code key it tries is refused", !st().canMove(CN(same)).ok, JSON.stringify(st().canMove(CN(same))));
  w.__ccrApplyMove(CN(same), "KINE M1417");
  const h2 = d.querySelector("#u-hint").textContent;
  check("(6) a key naming one code under two college labels says so, never \"also  ()\"",
    /names this course twice under two college labels/.test(h2) && !/also\s+\(\)/.test(h2) && !/also\s+\./.test(h2), h2);
  done();
})().catch((e) => { console.error(e); process.exit(1); });
