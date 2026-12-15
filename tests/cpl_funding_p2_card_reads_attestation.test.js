// tests/cpl_funding_p2_card_reads_attestation.test.js
//
// THE TRANSITION CARD COUNTS A PRIORITY 2 ATTESTATION (Sam, 2026-12-15, on the public funding page: the card
// then labeled "Transition support reported", read 0, and stayed 0 after the CPL Initiative confirmed a college's attestation).
// Then the rule: Sam, 2026-12-15: "yes it counts when submitted" (replacing 2026-12-12, counts once confirmed).
//
// The builder (funding/_build_funding_performance.py) sets nc_transition = 1 for an older counting commitment
// (nc_transition_counts_row) OR a p2 attestation submitted or confirmed (nc_p2_attestation_counts). The card and
// ncTransTally read only the older store (ELIG.ncTrans). Guards:
//   a. a self-attested p2 attestation counts on the card, in the tally and on the row's item;
//   b. a confirmed one counts;
//   c. a rejected one does not;
//   d. an older counting commitment still counts;
//   e. while either feed has not loaded the card is pending (TBA), never a false zero.
//
// Run from repo root: `node tests/cpl_funding_p2_card_reads_attestation.test.js`.
const fs = require("fs");
const path = require("path");
const H = require("./lib/cpl_funding_harness.js");
const { freshDom, boot } = H;

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");

const results = [];
function check(name, ok) { results.push([name, !!ok]); }

const OUTCOMES = { ncLane: "outcomes", ncOutcomes: { "1": [
  { key: "exh", title: "Exhibits built or adopted", share: 0.5, goals: ["A"], unit_word: "exhibits", metric: "Exhibits", metric_src: "nc_exh",
    target_rule: { kind: "pct_floor_cap", of: "nc_cdcp", pct: 0.05, floor: 2, cap: 10 } },
  { key: "course", title: "Noncredit to Credit CPL Transition Support", share: 0.5, goals: ["A"], unit_word: "commitments",
    metric: "Transition support", metric_src: "nc_transition", target_rule: { kind: "fixed", n: 1 } }] } };
const PERF = { as_of: "2026-12-15", suppress_below: 10,
  statewide: { pa_u: 10, nc_exh: 5, nc_cdcp: 196, nc_transition: 0 },
  colleges: { "Mt San Antonio": { pa_u: 100, nc_exh: 5, nc_cdcp: 196, nc_transition: 0 } },
  feeders: {}, unmatched: {}, vet_star: {}, origination: { in_scope: {} } };
const FY = "2026-27";
const p2 = (college, status) => ({ college: college, fiscal_year: FY, status: status, kind: "p2" });

function setup(elig) {
  const { window } = freshDom();
  window.CPL_FUNDING_PERF = JSON.parse(JSON.stringify(PERF));
  boot(window);
  const T = window.CPL_FUNDING_TAB;
  const shared = T._getShared();
  T._setShared(Object.assign({}, shared, JSON.parse(JSON.stringify(OUTCOMES)),
    { pool: Object.assign({}, shared.pool, { nc_portion_pct: 15 }) }));
  T._setElig(Object.assign({ coordOk: true, ncLead: {} }, elig));
  T.render();
  return { window, T };
}
const nct = (T) => T.condCards().filter((c) => c.key === "nct")[0];
const turn = () => new Promise((r) => setTimeout(r, 0));

(async function main() {
  const open = [];
  // a to d: both feeds answered.
  {
    const { window, T } = setup({ ncTransOk: true, ncAttestOk: true,
      ncTrans: [{ college: "Laney", kind: "course", status: "self_attested" }],
      ncP2: { "Mt San Antonio": p2("Mt San Antonio", "confirmed"), Alameda: p2("Alameda", "self_attested"),
        Merritt: p2("Merritt", "rejected") } });
    open.push(window);
    const t = T._ncTransTally(), k = nct(T);
    check("fixture: the transition card shows and the roster has noncredit institutions", !!k && t.of > 3);
    check("a1: a self-attested p2 attestation counts in ncTransTally", t.names.indexOf("Alameda") >= 0);
    check("a2: ... and on the card", !!k && k.names.indexOf("Alameda") >= 0);
    check("a3: ... and the row's Priority 2 item reads met", T._ncP2Item("Alameda").met === true &&
      T._eligReqWords(T._ncP2Item("Alameda"), "Alameda").text === "Noncredit Priority 2 attestation on file");
    check("b1: a confirmed p2 attestation with no older commitment counts on the card and in the tally",
      t.names.some((n) => /San Antonio/.test(n)) && k.names.some((n) => /San Antonio/.test(n)) &&
      T._ncP2Item("Mt San Antonio").met === true);
    check("c1: a rejected p2 attestation does not count", t.names.indexOf("Merritt") < 0 && k.names.indexOf("Merritt") < 0 &&
      T._ncP2Item("Merritt").met === false);
    check("d1: an older counting commitment still counts", t.names.indexOf("Laney") >= 0 && k.names.indexOf("Laney") >= 0);
    check("d2: the card and the tally agree: 3 institutions (Alameda, Laney, Mt San Antonio)", t.n === 3 && k.n === 3);
    check("d3: no card returns an awaiting-confirmation count", !("awaiting" in k));
    // Sam, 2026-12-15, on the header card: "the label should be 'Noncredit course attestation' rather than
    // transition support reported".
    check("d4: the card's label is Noncredit course attestation", k.label === "Noncredit course attestation" &&
      k.phrase === "have a noncredit course attestation on file");
  }
  // e: the attestation feed has not answered.
  {
    const { window, T } = setup({ ncTransOk: true, ncAttestOk: false,
      ncTrans: [{ college: "Laney", kind: "course", status: "confirmed" }] });
    open.push(window);
    const t = T._ncTransTally(), k = nct(T);
    check("e1: with the attestation feed not loaded, the tally is TBA (n null), never a false zero", t.n === null);
    check("e2: ... and the card reads TBA and names nobody", !!k && k.n === null && k.names.length === 0);
  }
  {
    const { window, T } = setup({ ncAttestOk: true, ncP2: { "Mt San Antonio": p2("Mt San Antonio", "confirmed") } });
    open.push(window);
    check("e3: with the commitments feed not loaded, the card stays TBA too", T._ncTransTally().n === null && nct(T).n === null);
  }
  // Let queued events (a details toggle) run before the windows close, then free them (the harness note).
  await turn();
  open.forEach((w) => w.close());
  await turn();

  let pass = 0;
  for (const [n, ok] of results) { console.log((ok ? "PASS" : "FAIL") + "  " + n); if (ok) pass++; }
  console.log(`\n${pass}/${results.length} checks passed`);
  process.exit(pass === results.length ? 0 : 1);
})();
