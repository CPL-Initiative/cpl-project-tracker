// The Collections ETA counts "collected, gap noted" programs as collected (Sam, 2026-11-28,
// r-eta-gaps-noted-count-collected-sam-2026-11-28). Guards the failure: the 696 counted as work left.
"use strict";
const assert = require("assert");
global.window = {};
delete require.cache[require.resolve("../commons_program_records.js")];
require("../commons_program_records.js");
const P = window.CPL_PROGRAM_RECORDS;
function day(d, complete, gaps) { const r = { day: d, active: 20282, complete: complete, colleges: 118 }; if (gaps != null) r.gaps_noted = gaps; return r; }
const H = [];
for (let i = 0; i < 15; i++) H.push(day("2026-11-" + String(14 + i).padStart(2, "0"), 15000 + i * 50));
// Last day records the gaps count.
H[H.length - 1] = day("2026-11-28", 15700, 696);
const R = P.compute({ headline: H });
assert.strictEqual(R.collected, 15700 + 696, "collected is complete plus gaps noted");
assert.strictEqual(R.left, 20282 - (15700 + 696), "left leaves out the gaps-noted programs");
assert.ok(!("COCI_ONLY" in P), "no typed COCI-only constant (#4478)");
// The set-aside, college to confirm (Sam, 2026-12-09, #4478): the last day's set_aside comes off the target.
const HS = H.slice(); HS[HS.length - 1] = Object.assign({}, HS[HS.length - 1], { set_aside: 161 });
const RS = P.compute({ headline: HS });
assert.strictEqual(RS.setAside, 161);
assert.strictEqual(RS.target, 20282 - 161, "the target leaves out the set-aside");
assert.strictEqual(RS.left, 20282 - 161 - (15700 + 696), "and so does what is left");
// The pace is in the unit of what is left, collected (Sam, 2026-11-30): an unmarked rise in gaps noted is collection.
assert.strictEqual(R.unit, "collected");
assert.strictEqual(R.gain, 15700 + 696 - 15350, "an unmarked day's gaps noted count in the pace, the unit of what is left");
// A day the headline marks counting_change adds only its rise in complete: the rule moved the count, not the work.
const HC = H.slice(); HC[HC.length - 1] = Object.assign({}, HC[HC.length - 1], { counting_change: "the census began counting gaps noted" });
const RC = P.compute({ headline: HC });
assert.strictEqual(RC.gain, 15700 - 15350, "a counting change's 696 stay out of the pace");
assert.strictEqual(RC.left, R.left, "a counting change still comes off what is left");
assert.strictEqual(RC.countingChanges, 1);
// A headline with no gaps_noted counts complete alone (older days and files).
const R0 = P.compute({ headline: H.slice(0, -1) });
assert.strictEqual(R0.collected, R0.complete);
assert.strictEqual(R0.left, 20282 - R0.complete);
assert.strictEqual(R0.setAside, 0, "a day with no set_aside sets none aside");
// The committed file: the 696 come off what is left.
const pr = require("../kb/status/program-requirements.json");
const L = P.compute(pr), last = pr.headline[pr.headline.length - 1];
// The tail (Sam's Dec 13 re-plan) leaves the target only while commons_program_records.js sets it aside (TAIL_SET_ASIDE);
// a met target reads 0 left, never a negative.
const TAIL_ON = /var TAIL_SET_ASIDE = true;/.test(require("fs").readFileSync(require.resolve("../commons_program_records.js"), "utf8"));
assert.strictEqual(L.tail, TAIL_ON ? (last.tail || 0) : 0, "the tail is set aside exactly when the switch is on");
assert.strictEqual(L.left, Math.max(0, last.active - (last.set_aside || 0) - L.tail - last.complete - (last.gaps_noted || 0)));
// With the switch on, a day's tail comes off the target and what is left, and a met target is 0 left.
const HT = H.slice(); HT[HT.length - 1] = Object.assign({}, HT[HT.length - 1], { set_aside: 161, tail: 500 });
const RT = P.compute({ headline: HT });
if (TAIL_ON) {
  assert.strictEqual(RT.target, 20282 - 161 - 500, "the tail leaves the target");
  assert.strictEqual(RT.left, 20282 - 161 - 500 - (15700 + 696), "and what is left");
  const HM = H.slice(); HM[HM.length - 1] = Object.assign({}, HM[HM.length - 1], { set_aside: 161, tail: 20282 - 161 - 15700 - 696 + 50 });
  assert.strictEqual(P.compute({ headline: HM }).left, 0, "a met target is 0 left, never negative");
  assert.strictEqual(P.compute({ headline: HM }).exact, 0, "and needs no days");
} else {
  assert.strictEqual(RT.target, 20282 - 161, "with the switch off the tail stays in the target");
}
console.log("ok   commons ETA: gaps-noted programs count as collected");
