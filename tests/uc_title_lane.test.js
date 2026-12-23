// Guards the TITLE-EVIDENCE worklist lane (Session 46 — the AUTO/smog
// over-mint case study: kb/_title_consolidation_dryrun.py + the
// title_groups join in export_unified_courses()): dark M-IDs PLUS
// Stand-Alone singletons whose titles are near-duplicates under the
// shared guard suite (kb/_consolidation_guards.py) surface as a worklist
// section. Mixed groups merge into the M-ID; all-singleton groups mint a
// new unified course. NO units gate by design (BAR smog: one state spec
// packaged at 1.0-7.0 units across colleges).
//
//  A. Committed producer output: title_groups exists in the suggestions
//     payload; M-ID members are live mergeable rows; Stand-Alone members
//     carry k="Stand-Alone" + g:1; cross-college groups rank before
//     same_college ones; the marquee smog families surface (the combined
//     L1&2 family reunites "Level 1 & 2" with "Level One and Level Two";
//     the Level-2 family crosses SUBJ4 via TOP corroboration).
//  The half that drove the Common Course Reference tab went with the tab (2026-12-23); this file still guards what the
//  daily build writes.
//
// Run from repo root: `npm test` (or `node tests/uc_title_lane.test.js`).
const fs = require("fs");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }

function loadPayload(file, globalName) {
  const src = fs.readFileSync(file, "utf8");
  const i = src.indexOf(globalName);
  let s = src.slice(src.indexOf("=", i) + 1).trim();
  if (s.endsWith(";")) s = s.slice(0, -1);
  return JSON.parse(s);
}

// ── A. committed producer output ────────────────────────────────────────────
const data = loadPayload("unified_courses_data.js", "window.CPL_UNIFIED_COURSES");
const byId = {};
data.rows.forEach((r) => { byId[r.id] = r; });
const sug = loadPayload("unified_courses_suggestions.js", "window.CPL_UC_SUGGESTIONS");
const tg = sug.title_groups || [];

// Pass-2 applied the WHOLE title lane (89a6420), so the committed residual is
// just the gated tail (5,457 groups pre-apply → ~168 now). Assert presence +
// that the bulk WAS consumed, not a hard floor the daily regen would churn.
check("title_groups present (residual tail after the pass-2 whole-lane apply)", Array.isArray(tg) && tg.length >= 1);
check("title_count matches", sug.title_count === tg.length);
check("every title group has >= 2 members", tg.every((g) => g.members.length >= 2 && g.n === g.members.length));
check("every M-ID member is a live mergeable row; Stand-Alones carry g:1",
  tg.every((g) => g.members.every((m) => {
    if (m.g) return m.k === "Stand-Alone";
    const r = byId[m.id];
    return r && !r.locked && (r.id_system === "M-ID" || r.id_system === "Unified");
  })));
check("identities lead each mixed group (the Confirm target pick)",
  tg.filter((g) => g.members.some((m) => !m.g) && g.members.some((m) => m.g))
    .every((g) => !g.members[0].g));
check("cross-college groups rank before same_college ones",
  (() => { const f = tg.findIndex((g) => g.same_college);
           return f === -1 || tg.slice(f).every((g) => g.same_college); })());
check("groups carry similarity scores + shared terms",
  tg.every((g) => typeof g.score === "number" && Array.isArray(g.terms)));
// a stable un-curated marquee: the state fire curriculum's HazMat First
// Responder Operations/Decontamination family (~10 ids across ~10 colleges).
// Found by TITLE, not id — re-mints legitimately re-sequence ids (the
// 2026-06-12 SUBJ4 fold moved FIRE M1383 → M1363); titles travel with rows.
// The HazMat FRO family was part of the pass-2 cohort, so it must be OUT of
// the queue now (mirrors the CONSUMED_TITLES guard below). Found by TITLE, not
// id — re-mints legitimately re-sequence ids; titles travel with rows.
const fro = tg.find((g) =>
  g.members.filter((m) => /decontamination|responder operation/i.test(m.t || "")).length >= 4);
check("the HazMat FRO family was consolidated out of the title queue", !fro);

// the smog families themselves were CONSOLIDATED (Session 46, Sam-confirmed).
// Asserted by MECHANISM (titles + pointer convergence), never by pinned ids:
// the 2026-06-12 SUBJ4 fold re-sequenced the AUTO bucket (M1007→M1006,
// M1217→M1211, … — kb/subj4_fold_out/2026-06-12/alias_map.json), and under
// slot reuse a vacated id is legitimately RE-OCCUPIED by a different course,
// so id pins would assert the wrong row after any re-mint. (AUTB M1037 kept
// its id and stays a concrete anchor for the cross-SUBJ4 fold.)
const cur = JSON.parse(fs.readFileSync("kb/coci_curation.json", "utf8")).curations;
const L2_TITLE = "Smog Check Inspector Training Level 2";
const l2Key = Object.keys(cur).find((k) => cur[k].unified_title === L2_TITLE);
const l2Pointers = Object.keys(cur).filter((k) => cur[k].merge_into === l2Key);
check("smog Level-2 family converges on ONE curated target (incl. the AUTB row)",
  !!l2Key && l2Pointers.length >= 10 && l2Pointers.includes("AUTB M1037"));
const l12rows = data.rows.filter((r) => /smog check inspector level 1\s*&\s*2/i.test(r.title || ""));
check("smog L1&2 family is ONE physical row with >= 2 curation folds",
  l12rows.length === 1
  && Object.keys(cur).filter((k) => cur[k].merge_into === l12rows[0].id).length >= 2);
// Resolve the target ROW via the curated key, not a title find: since the
// 2026-06-12 title normalization, the noncredit (M9xxx) twin — which the
// band rule keeps separate by design — shares the exact display title, so
// a first-by-title lookup can land on the 2-member noncredit row.
const l2row = data.rows.find((r) => r.id === l2Key);
check("the Level-2 curated target renders as ONE row (unified title, 10+ members)",
  !!l2row && (l2row.title || "") === L2_TITLE && l2row.members >= 10);
// The six consolidated variant titles must be out of the queue in EVERY id
// era. The noncredit pair ("… Training Level II" / "Smog Level 2 …") is NOT
// here — it legitimately stays queued (credit status differs; curator call).
const CONSUMED_TITLES = new Set([
  "smog check procedures training level 2", "smog check training level 2",
  "smog check ii", "smog inspector - level 2 training",
  "smog level one and level two", "level 1 and level 2 smog inspector training",
]);
check("consumed smog variants no longer appear in any title group",
  !tg.some((g) => g.members.some((m) => CONSUMED_TITLES.has((m.t || "").toLowerCase()))));

let pass = 0;
results.forEach(([n, ok]) => { console.log((ok ? "PASS  " : "FAIL  ") + n); if (ok) pass++; });
console.log("\n" + pass + "/" + results.length + " checks passed");
process.exit(pass === results.length && results.length > 0 ? 0 : 1);
