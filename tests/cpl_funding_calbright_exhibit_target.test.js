// tests/cpl_funding_calbright_exhibit_target.test.js
//
// CALBRIGHT'S OWN EXHIBIT TARGET (Malone, 2026-12-16, in session; Sam approves
// the merge). The exhibits outcome sets each institution's target from its own
// CDCP course count in COCI (the greater of 2 and 5%, capped at 10). Calbright's
// COCI courses carry no funding category, so it had no count and its target
// read TBA for good. Its feeder row in cpl_funding_data.js now carries
// `nc_exh_target: 10`, and that wins over the rule for Calbright alone.
//
// What this pins:
//   1. Calbright's exhibits target is 10 with no CDCP count in the feed, and it
//      qualifies on its count against that target.
//   2. With no exhibit count in the feed it still reads undelivered and $0:
//      a fixed target is never an advance.
//   3. Every other institution keeps the rule, NOCE and San Diego Continuing Ed
//      included, and an institution with no CDCP count still reads TBA.
//   4. The fixed target touches the exhibits outcome alone.
//
// Run from repo root: `npm test` (or `node tests/cpl_funding_calbright_exhibit_target.test.js`).
const { check, freshDom, boot, consumerSrc, dataSrc, finish } = require("./lib/cpl_funding_harness.js");

const PERF = {
  as_of: "2026-12-16", suppress_below: 10,
  statewide: { pe: 1, pa_u: 10, p3_u: 10, nc_exh: 12, nc_cdcp: 500, nc_transition: 1 },
  colleges: { "Mt San Antonio": { pa_u: 100, p3_u: 50, nc_exh: 5, nc_cdcp: 196, nc_transition: 0 } },
  feeders: {}, unmatched: {}, vet_star: {},
  origination: { in_scope: {
    "NOCE": { nc_exh: 33, nc_cdcp: 120, nc_transition: 0 },
    "SD Cont. Ed": { nc_exh: 45, nc_cdcp: 310, nc_transition: 0 },
    "Calbright": { nc_exh: 4, nc_transition: 0 }          // no nc_cdcp: COCI carries none for it
  } }
};
const OUTCOMES = {
  ncLane: "outcomes",
  ncOutcomes: { "1": [
    { key: "exh", title: "Exhibits built or adopted", share: 0.5, goals: ["A"], unit_word: "exhibits",
      metric: "Exhibits in MAP", metric_src: "nc_exh",
      target_rule: { kind: "pct_floor_cap", of: "nc_cdcp", pct: 0.05, floor: 2, cap: 10 } },
    { key: "course", title: "Noncredit to Credit CPL Transition Support", share: 0.5, goals: ["A"], unit_word: "commitments",
      metric: "A commitment", metric_src: "nc_transition", target_rule: { kind: "fixed", n: 1 } }
  ] }
};

check("A1: the data file gives Calbright alone its own exhibit target and count rule",
  (dataSrc.match(/"nc_exh_target"/g) || []).length === 1 && (dataSrc.match(/"nc_exh_count"/g) || []).length === 1 &&
  /"short": "Calbright",[\s\S]{0,900}"nc_exh_target": 10,\s*"nc_exh_count": "student_articulations"/.test(dataSrc));
check("A2: the own target is read for the exhibits outcome only, before the rule, and never leaves the target pending",
  /function ownCountTarget\(c, p\) \{[\s\S]{0,200}p\.metric_src !== "nc_exh"\) return null;/.test(consumerSrc) &&
  /if \(c && ownCountTarget\(c, p\) != null\) return false;/.test(consumerSrc) &&
  /var own = ownCountTarget\(c, p\);\s*\n\s*if \(own != null\) return own;/.test(consumerSrc));

const win = freshDom().window;
win.CPL_FUNDING_PERF = JSON.parse(JSON.stringify(PERF));
boot(win);
const T = win.CPL_FUNDING_TAB;
const shared = T._getShared();
T._setShared(Object.assign({}, shared, JSON.parse(JSON.stringify(OUTCOMES)), { pool: Object.assign({}, shared.pool, { nc_portion_pct: 15 }) }));
T.render();

const cal = T._ncPrios("Calbright", "1");
check("B1: Calbright's exhibits target is 10 with no CDCP count in the feed, and it is not pending",
  cal[0].target === 10 && cal[0].targetPending !== true && cal[0].status === "earned", JSON.stringify([cal[0].target, cal[0].targetPending, cal[0].status]));
check("B2: Calbright qualifies on its count against that target: 4 of 10 is 40% of the outcome's share",
  Math.abs(cal[0].earned - cal[0].cap * 0.4) < 1 && cal[0].cap > 0, JSON.stringify([cal[0].earned, cal[0].cap]));
check("B3: the fixed target touches the exhibits outcome alone: the commitment target stays 1",
  cal[1].target === 1);
const tgt = (name) => T._ncPrios(name, "1")[0].target;
check("B4: NOCE, San Diego Continuing Ed and a credit college keep the rule (120 → 6, 310 → 10, 196 → 10)",
  tgt("NOCE") === 6 && tgt("SD Cont. Ed") === 10 && tgt("Mt San Antonio") === 10, JSON.stringify([tgt("NOCE"), tgt("SD Cont. Ed"), tgt("Mt San Antonio")]));
const none = T._ncPrios("Allan Hancock", "1")[0];
check("B5: an institution with no CDCP count still reads TBA: pending, undelivered, $0",
  none.targetPending === true && none.status === "undelivered" && none.earned === 0);

// The exhibit count absent for Calbright (the RPC before its migration): no advance.
const p2 = JSON.parse(JSON.stringify(PERF));
delete p2.origination.in_scope["Calbright"].nc_exh;
win.CPL_FUNDING_PERF = p2;
T.render();
const cal2 = T._ncPrios("Calbright", "1")[0];
check("B6: with no exhibit count in the feed Calbright qualifies for nothing on the outcome: a fixed target is never an advance",
  cal2.earned === 0 && cal2.target === 10, JSON.stringify([cal2.earned, cal2.status, cal2.target]));

finish();
