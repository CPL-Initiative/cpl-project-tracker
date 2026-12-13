// S802 (Sam, 2026-12-12): a lightning round shows only what genuinely awaits Sam's ruling. An item already loaded,
// queued on COBI to load, covered by a standing ruling (the eLumen delegate ruling) or parked on an outside export
// request or COBI's hunt leaves its job's count and is listed under "Settled and parked", a calm section with no
// prompt box, grouped by card and reason. First proof: the stuck job ("Colleges with no course outlines loaded").
//
// WHAT THIS GUARDS (each ⭐ failed on main before this change):
//   (P1) ⭐ stuck's x and n count only the colleges with no load, no queued read, no ruling and no parked request;
//   (P2) ⭐ a college whose read loaded after the live count (why loaded_since_count) parks as Settled, and a filed or
//        branch read parks as Queued on COBI;
//   (P3) ⭐ an eLumen group college parks under the eLumen delegate ruling;
//   (P4) ⭐ an open job_ruling export request parks the college as waiting outside, on both stuck and cor, and cor's x
//        no longer counts it;
//   (P5) ⭐ the drawn page has a Settled and parked section, collapsed, with no Prompt Bot, and a line per reason with
//        its count; every stuck college appears exactly once, either on Sam's Detailed View list or there;
//   (P6) with every college parked, stuck leaves Sam's list for COBI's section.
// The fixtures are the committed files with sample outline read states injected; college names are the real ones the
// files hold. Run from repo root: `node tests/commons_settled_parked.test.js`.
const fs = require("fs");
const B = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const DATA = J("kb/status/commons_data.json");
const RULINGS = J("kb/reference/rulings_waiting.json");

/* The committed data, every college with nothing loaded given a state by name. */
function withStates(states) {
  const D = JSON.parse(JSON.stringify(DATA));
  const cs = D.cor_needed.outline_reads.colleges;
  Object.keys(cs).forEach((k) => { const s = states[cs[k].name]; if (s) Object.assign(cs[k], s); });
  return D;
}
function job(F, M, key) { return F.jobItems(M, F.needsModel(M), M._opts || {}).filter((it) => it.key === key)[0]; }
function nothingNames(M) { return (M.cdc && M.cdc.nothing || []).map((c) => c.name); }

(async function () {
  const base = await B.loadPage({});
  const all = nothingNames(base.M);
  check("the committed files hold colleges with nothing loaded", all.length > 5, all.length);
  base.w.close();

  /* A sample where every college's state is set by name. */
  const loaded = all[0], filed = all[1], elumen = all[2], open = all.slice(3, 6);
  const states = {};
  all.forEach((n) => { states[n] = { why: "group", group: "none_found", words: "No COR source found yet" }; });
  states[loaded] = { why: "loaded_since_count", words: "loaded since the live count; the next count shows it" };
  states[filed] = { why: "read_filed", words: "read filed December 11, 2026, not loaded" };
  states[elumen] = { why: "group", group: "elumen_possible", words: "eLumen, possible views" };
  /* Every remaining college but three parks on an export request Sam sent himself. */
  const exp = all.filter((n) => [loaded, filed, elumen].concat(open).indexOf(n) < 0);
  const R = JSON.parse(JSON.stringify(RULINGS));
  R.rulings = R.rulings.filter((e) => !(e.field === "job_ruling" && e.job === "cor")).concat(exp.map((n) => ({
    job: "cor", item_key: "JOB:cor|" + n, field: "job_ruling", date: "2026-12-09", who: "Sam", words: null,
    what: "sent " + n + " a request for an export of its course outlines himself", applies_in: n + "'s reply", done_at: null, done_in: null, college: n })));
  /* The three open colleges carry no hunt ruling. */
  const CR = J("kb/reference/cor_source_rulings.json");
  CR.rulings = CR.rulings.filter((e) => open.indexOf(e.college) < 0 && exp.indexOf(e.college) < 0);
  const files = { "kb/status/commons_data.json": withStates(states), "kb/reference/rulings_waiting.json": R, "kb/reference/cor_source_rulings.json": CR };
  const pg = await B.loadPage({ files });
  const st = job(pg.F, pg.M, "stuck");
  check("P1 stuck counts only the open colleges", st && st.x === open.length && st.n === open.length, st && [st.x, st.n, open]);
  check("P1 the metric leads with what awaits Sam", st && /^3 await your call/.test(st.metric), st && st.metric);
  const g = (k) => (st.parked || []).filter((x) => x.k === k)[0];
  check("P2 loaded since the count is Settled", g("loaded") && g("loaded").status === "settled" && g("loaded").names[0] === loaded, g("loaded"));
  check("P2 a filed read is queued on COBI", g("load") && g("load").status === "cobi" && g("load").names.indexOf(filed) >= 0, g("load"));
  check("P3 eLumen colleges park under the delegate ruling", g("elumen") && /eLumen delegate/.test(g("elumen").reason) && g("elumen").names[0] === elumen, g("elumen"));
  check("P4 an export request parks the college outside", g("export") && g("export").status === "outside" && g("export").n === exp.length, g("export"));
  const cor = job(pg.F, pg.M, "cor");
  if (cor) {
    const ce = (cor.parked || []).filter((x) => x.k === "export")[0];
    const inGroup = exp.filter((n) => (pg.M.colleges.cor.noneList || []).some((c) => c.college === n));
    check("P4 cor parks the export requests and its x leaves them out", !inGroup.length || (ce && ce.n === inGroup.length && cor.x <= cor.n - inGroup.length), [ce, cor.x, cor.n, inGroup.length]);
  }
  /* The drawn page. */
  const doc = pg.w.document;
  const sec = doc.getElementById("cmf-park");
  check("P5 the Settled and parked section is drawn", !!sec && /^Settled and parked: /.test(doc.getElementById("cmf-park-h").textContent), sec && sec.textContent.slice(0, 80));
  check("P5 it is collapsed by default", sec && doc.getElementById("cmf-park-body").hasAttribute("hidden"));
  check("P5 it carries no Prompt Bot and no prompt box", sec && !sec.querySelector(".cmf-cobi-pick, .cmf-job-pick, textarea, pre"));
  const lines = sec ? Array.prototype.slice.call(sec.querySelectorAll('ul[data-job="stuck"] > li')) : [];
  check("P5 one line per reason, each with its count", lines.length === (st.parked || []).length && lines.every((li) => +li.getAttribute("data-n") > 0), lines.length);
  const onList = (st.activeList || []).map((c) => c.name), parkedNames = [].concat.apply([], (st.parked || []).map((x) => x.names || []));
  check("P5 every college appears exactly once", all.every((n) => (onList.indexOf(n) >= 0) + (parkedNames.indexOf(n) >= 0) === 1) && onList.length + parkedNames.length === all.length,
    [onList.length, parkedNames.length, all.length]);
  pg.w.close();

  /* P6: every college parked. */
  const st2 = {}; all.forEach((n) => { st2[n] = { why: "group", group: "elumen_possible", words: "eLumen" }; });
  const pg2 = await B.loadPage({ files: { "kb/status/commons_data.json": withStates(st2) } });
  const s2 = job(pg2.F, pg2.M, "stuck");
  check("P6 with every college parked, stuck awaits nothing and moves to COBI's section", s2 && s2.x === 0 && s2.cobi === true, s2 && [s2.x, s2.cobi]);
  check("P6 its COBI line says none awaits his call", s2 && /none awaiting your call/.test(s2.cobiLine), s2 && s2.cobiLine);
  pg2.w.close();

  let ok = 0;
  results.forEach(([n, pass, why]) => { if (pass) ok++; else console.log("✗ " + n + (why !== undefined ? "  " + JSON.stringify(why).slice(0, 300) : "")); });
  console.log(ok + "/" + results.length + " checks passed");
  process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
