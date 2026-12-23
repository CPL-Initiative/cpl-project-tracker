// Guards the CCR worklist's EVIDENCE LANE + the R2 witness badges
// (2026-06-11, docs/official_id_fold_scope.md). Two halves:
//
//  A. Committed producer output (unified_courses_suggestions.js +
//     unified_courses_data.js — the pii_guard/family-merges pattern):
//     evidence_groups exist; every group leads with the OFFICIAL id; every
//     claimant carries its 🧾 witness distribution (ev); contested members
//     (multi-target evidence) are flagged x:1; the motivating case holds —
//     the bare-titled "Intermediate Spanish" M-ID (was FLSP M1379,
//     era-dependent) is surfaced CONTESTED under SPAN 200 (8 vs 6
//     witnesses), while the clean variants ("Intermediate Spanish I" etc.)
//     auto-folded into the SPAN 200/210 anchors via Phase B and are NOT
//     separate rows. M-IDs are derived by TITLE at runtime (slot reuse).
//
//  The half that drove the Common Course Reference tab went with the tab (2026-12-23); this file still guards what the
//  daily build writes.
//
// Run from repo root: `npm test` (or `node tests/uc_evidence_lane.test.js`).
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
const sug = loadPayload("unified_courses_suggestions.js", "window.CPL_UC_SUGGESTIONS");
const eg = sug.evidence_groups || [];
check("evidence_groups present in the payload", Array.isArray(eg) && eg.length > 0);
check("evidence_count matches the array length", sug.evidence_count === eg.length);
check("every evidence group has >= 2 members", eg.every((g) => (g.members || []).length >= 2));
check("every evidence group LEADS with the official id (C-ID/CCN-ID first)",
  eg.every((g) => g.members[0] && (g.members[0].k === "C-ID" || g.members[0].k === "CCN-ID")
                  && g.members[0].id === g.sig));
check("every non-official member carries its witness distribution (ev)",
  eg.every((g) => g.members.slice(1).every((m) => m.ev && Object.keys(m.ev).length >= 1)));
check("every contested member (x:1) has multi-target evidence OR failed the kinship title check (tm)",
  eg.every((g) => g.members.every((m) => !m.x || Object.keys(m.ev || {}).length > 1 || m.tm)));
check("every clean member (no x) has single-target evidence",
  eg.every((g) => g.members.slice(1).every((m) => m.x || Object.keys(m.ev || {}).length === 1)));

// Mechanism-style pins (post 2026-06-12 SUBJ4 fold): every M-ID below is
// DERIVED by TITLE at runtime, never hardcoded — re-mints re-sequence ids
// with slot reuse (the contested bare row rode FLSP M1379 → M1099; the clean
// variants rode M1342 → M1090, M1043 → M1004, M1352 → M1093, M1045 → M1005;
// a vacated id may hold an unrelated course next regen). Titles travel with
// rows; the C-ID anchors (SPAN 200/210) are official and stable.
const isBareIntSpanish = (m) =>
  m.k === "M-ID" && /^intermediate spanish$/i.test((m.t || "").trim());
const span200 = eg.find((g) => g.sig === "SPAN 200");
check("SPAN 200 evidence group surfaced", !!span200);
let bareLane = null;
if (span200) {
  bareLane = span200.members.find(isBareIntSpanish);
  check("the bare-titled 'Intermediate Spanish' M-ID surfaces under SPAN 200", !!bareLane);
  check("the bare claimant is CONTESTED (x:1 — its colleges split between SPAN 200/210)",
    bareLane && bareLane.x === 1 && bareLane.ev
    && bareLane.ev["SPAN 200"] >= 1 && bareLane.ev["SPAN 210"] >= 1);
  check("no clean 'Intermediate Spanish 1' variant queues in the lane (it auto-folded via Phase B)",
    !span200.members.some((m) =>
      m.k === "M-ID" && /^intermediate spanish (i|1)$/i.test((m.t || "").trim())));
}

const data = loadPayload("unified_courses_data.js", "window.CPL_UNIFIED_COURSES");
const byId = {};
data.rows.forEach((r) => { byId[r.id] = r; });
const s200 = byId["SPAN 200"], s210 = byId["SPAN 210"];
// The folds are asserted via the anchors' title_variants (the folded
// variants' titles travel onto the surviving row) + fold counts. Variant
// titles are post-normalization (2026-06-12: romans→digits — "Intermediate
// Spanish I" now reads "Intermediate Spanish 1").
check("SPAN 200 anchor row consolidated the Intermediate-Spanish-1 family",
  s200 && (s200.consolidated_from || []).length >= 2
       && (s200.title_variants || []).indexOf("Intermediate Spanish 1") >= 0
       && (s200.title_variants || []).indexOf("Spanish 3") >= 0);
check("SPAN 210 anchor row consolidated the 2/4 family (plurality 24:1 included)",
  s210 && (s210.consolidated_from || []).length >= 2
       && (s210.title_variants || []).indexOf("Intermediate Spanish 2") >= 0
       && (s210.title_variants || []).indexOf("Spanish 4") >= 0);
const folded = ((s200 && s200.consolidated_from) || [])
  .concat((s210 && s210.consolidated_from) || []);
check("folded variants are no longer separate CCR rows",
  folded.length >= 4 && folded.every((id) => !byId[id]));
const bareRow = bareLane && byId[bareLane.id];
check("the bare 'Intermediate Spanish' M-ID stays a row, conflict-badged with the witness distribution",
  bareRow && /^intermediate spanish$/i.test((bareRow.title || "").trim())
    && (bareRow.match || {}).cid_conflict && (bareRow.match || {}).evidence);

let pass = 0;
results.forEach(([n, ok]) => { console.log((ok ? "PASS  " : "FAIL  ") + n); if (ok) pass++; });
console.log("\n" + pass + "/" + results.length + " checks passed");
process.exit(pass === results.length && results.length > 0 ? 0 : 1);
