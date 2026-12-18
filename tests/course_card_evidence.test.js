// The course card's read-only Evidence fold (coci_lookup.js evFold; S819). Sam, Dec 15 2026, 4:22 PM PT (relayed by
// COBIx, handoffs/20261215/remint/FOR_SKY.md): every remint determination records its evidence, per source, as part
// of its confidence, the course card shows it, and no remint row ships without its evidence block.
//
// WHAT THIS GUARDS:
//   (1) the fold sits under the common course's card in a course's panel, wrapped, closed, and reads
//       kb/status/remint_evidence.json only when it opens, and once;
//   (2) it draws one line per source, all eight, each with its score, its state in plain words, its course count and
//       its receipt, then the composed confidence on the one 0-100 bar (CPL_COMMONS.confBar);
//   (3) a source with no courses says so and shows no 0; TOP, CIP and units are said to corroborate only;
//   (4) a split's parts each draw their own eight lines and their own confidence, and are said to be rehearsed only;
//   (5) opening the fold makes no write and the fold holds no form control; it names the dry run;
//   (6) ⭐ THE COMMITTED FILE: every row of kb/status/remint_evidence.json, and every split part, carries its
//       evidence block with counts, all eight sources and a confidence; every scored source carries a receipt whose
//       files are in the file's table; by_role is a role word and no email is in the file. The check is proven able
//       to fail on a row with its block removed, a missing source and a scored source with no receipt;
//   (7) ⭐ the composed confidence in the committed file recomputes from its sources, weights and the partial-credit
//       setting, and the card's bar shows that number;
//   (8) a common course the dry run does not cover says so; a file that does not arrive says so;
//   (10) the split rule (Sam's ruling of Dec 16 2026): a split's fold says its route, review or automatic, and each of
//       the three conditions in plain words with whether it is met; ⭐ in the committed file every split records its
//       route and no split marked automatic misses outline text from 2 districts in every part, a second source
//       (description or title/code) or a confidence of 85; the check is proven able to fail on each;
//   (9) the python guard of the builder (tests/content_remint_test.py) passes: it runs here so the suite covers it.
//
// Run from repo root: `npm test` (or `node tests/course_card_evidence.test.js`).
const fs = require("fs");
const { execFileSync } = require("child_process");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function txt(el) { return (el && el.textContent || "").trim().replace(/\s+/g, " "); }
const SRC = fs.readFileSync("coci_lookup.js", "utf8");
const LIST_SRC = fs.readFileSync("commons_list.js", "utf8");
const COMMONS_SRC = fs.readFileSync("commons.js", "utf8");
const FILE = "kb/status/remint_evidence.json";
const COMMITTED = JSON.parse(fs.readFileSync(FILE, "utf8"));
const SOURCES = ["description", "slo", "objective", "title_code", "top_cip", "units_hours", "program_outcomes", "human_ruling"];
const ROLES = ["project lead", "reviewer", "curation pass"];

// ── The validator: what a row lacks. [] when its block, and every part's, is whole. ──
function lacks(mid, row, files) {
  const out = [];
  function one(where, ev) {
    if (!ev || typeof ev !== "object") { out.push(where + ": no evidence block"); return; }
    ["counts", "sources", "confidence"].forEach((k) => { if (!ev[k] || typeof ev[k] !== "object") out.push(where + ": no " + k); });
    SOURCES.forEach((s) => {
      const src = (ev.sources || {})[s];
      if (!src || typeof src !== "object") { out.push(where + ": no " + s + " source"); return; }
      if (s === "human_ruling") {
        if (["human", "none"].indexOf(src.state) < 0) out.push(where + ": human_ruling state " + src.state);
        (src.rulings || []).forEach((r) => {
          if (ROLES.indexOf(r.by_role) < 0) out.push(where + ": by_role is not a role word: " + r.by_role);
          if (!r.file || r.line_or_id == null) out.push(where + ": a ruling with no file or id");
        });
        return;
      }
      if (["human", "ai_checked", "unchecked"].indexOf(src.state) < 0) out.push(where + ": " + s + " state " + src.state);
      if (typeof src.members_with_data !== "number") out.push(where + ": " + s + " has no member count");
      if (src.score === 0 && src.members_with_data === 0) out.push(where + ": " + s + " scores 0 with no members (it must be null)");
      if (src.score != null) {
        const r = src.receipt;
        if (!r || !Array.isArray(r.files) || !r.files.length || !r.id) out.push(where + ": " + s + " has a score and no receipt");
        else if (!r.files.every((i) => files[i] && files[i].file && "commit" in files[i])) out.push(where + ": " + s + " receipt names a file outside the table");
      }
    });
  }
  one(mid, row.evidence);
  (row.parts || []).forEach((p) => one(mid + " [" + p.label + "]", p.evidence));
  return out;
}
function recompute(ev, set) {
  const S = ev.sources, W = set.weights, ai = set.credit_weight_ai;
  if (S.human_ruling.state === "human") return 100;
  const withData = Object.keys(W).filter((s) => S[s].score != null);
  const ok = set.content_sources.some((s) => withData.indexOf(s) >= 0 && S[s].state !== "unchecked");
  const use = withData.filter((s) => ok || set.corroborating_sources.indexOf(s) < 0);
  let num = 0, den = 0;
  use.forEach((s) => { const c = S[s].state === "human" ? 1 : S[s].state === "ai_checked" ? ai : 0; num += W[s] * c * S[s].score; den += W[s]; });
  if (!den) return null;
  // Python round(x, 1) sends an exact half to the even tenth (26.25 -> 26.2). A value
  // only a hair above the half (28.650000000000006) is not a tie and rounds up, as Python does.
  const scaled = 1000 * num / den;
  const floor = Math.floor(scaled);
  if (scaled === floor + 0.5) return (floor % 2 === 0 ? floor : floor + 1) / 10;
  return Math.round(scaled) / 10;
}

// ── The fixture the fold draws: one confirmed course, one split, one course the run does not cover. ──
function src(score, state, n, extra) {
  return Object.assign({ score: score, state: state, members_with_data: n, independent_pairs: score == null ? 0 : 3,
    receipt: score == null && !n ? null : { files: [0, 1], id: "members[FIRE M1268]" } }, extra || {});
}
function block(o) {
  o = o || {};
  const sources = {
    description: src(0.52, "ai_checked", 3), slo: src(0.44, "ai_checked", 3), objective: src(null, "unchecked", 1),
    title_code: src(0.8, "ai_checked", 3), top_cip: src(1, "ai_checked", 3, { modal_top: "2133.00", modal_cip: ["43.0203"], role: "corroborates only" }),
    units_hours: src(1, "ai_checked", 3, { range: [3, 4], role: "corroborates only" }),
    program_outcomes: src(null, "unchecked", 0, { programs: 0 }),
    human_ruling: { state: o.human ? "human" : "none", rulings: o.human ? [{ by_role: "project lead", at: "2026-12-09", scope: "grouping", file: "kb/mapped_remint_out/2026-12-09/plan.json", line_or_id: "alias[DENT M1105] part nursing/LVN", what: "a ruled split part of DENT M1105" }] : [] }
  };
  const ev = { counts: { members: 4, eligible: 3, colleges: 3, districts: 3, with_description: 3, with_slo: 3, with_objectives: 1, with_all_three: 1, with_outline_text: 3, outline_districts: 3, in_programs: 0, with_plo: 0 }, sources: sources };
  ev.confidence = { value: recompute(ev, SET), credit_weight_ai: SET.credit_weight_ai };
  return ev;
}
// ── The split rule: what is wrong with a split's recorded route. [] when an automatic one holds all three. ──
function routeFaults(mid, row) {
  if (!(row.parts || []).length) return [];
  const sr = (row.evidence || {}).split_rule, out = [];
  if (!sr || ["automatic", "review"].indexOf(sr.route) < 0 || !sr.conditions) return [mid + ": a split with no route"];
  const a = row.parts.length >= 2 && row.parts.every((p) => (((p.evidence || {}).counts || {}).outline_districts || 0) >= 2);
  const b = ((sr.conditions.second_source_agrees || {}).sources || []).some((x) => x === "description" || x === "title_code");
  const c = row.parts.every((p) => { const v = ((p.evidence || {}).confidence || {}).value; return v != null && v >= 85; });
  if (sr.route === "automatic") {
    if (!a) out.push(mid + ": automatic and misses outline text from 2 districts in every part");
    if (!b) out.push(mid + ": automatic and misses a second source");
    if (!c) out.push(mid + ": automatic and misses confidence 85");
    if (sr.program_outcomes_only || !(sr.backed_by || []).some((x) => x !== "program_outcomes")) out.push(mid + ": automatic and backed only by program outcomes");
  } else if (!(sr.reason || []).length) out.push(mid + ": review with no reason");
  return out;
}
function rule(route, held, more) {
  const h = (k) => held.indexOf(k) >= 0;
  return Object.assign({ route: route, ruling: "Dec 16 2026", conditions: {
    outline_text_2_districts: { held: h("a"), parts: 2, parts_below: h("a") ? [] : ["part 2"], fewest_districts: h("a") ? 2 : 1 },
    second_source_agrees: { held: h("b"), sources: h("b") ? ["description"] : [] },
    confidence_85: { held: h("c"), value: h("c") ? 91.2 : 21 } },
    conditions_held: [], backed_by: ["outline"], program_outcomes_only: false, reason: route === "review" ? ["a reason"] : [] }, more || {});
}
const SET = { credit_weight_ai: 0.75, weights: { slo: 0.25, objective: 0.20, description: 0.20, title_code: 0.10, top_cip: 0.10, units_hours: 0.05, program_outcomes: 0.10 },
  content_sources: ["description", "slo", "objective"], corroborating_sources: ["top_cip", "units_hours"] };
const FIX = { date: "2026-12-16", dry_run: true, settings: SET,
  files: [{ file: "unified_courses_members.js", commit: "50263e015" }, { file: "kb/course_outcomes/butte/read_1_p1of1.json", commit: null }],
  mids: {
    "FIRE M1268": { title: "Fire Behavior and Combustion", action: "A", action_words: "Confirm and pin as mapped: ready, and the outcomes confirm", evidence: block(), parts: [] },
    "NRSR M1298": { title: "Pharmacology", action: "C", action_words: "Split proposal at strong or partial: the split is rehearsed, nothing is applied", evidence: Object.assign(block({ human: true }), { split_rule: rule("review", ["b"]) }),
      parts: [{ label: "part 1", title: "Pharmacology", keeps_id: true, courses: 2, evidence: block() }, { label: "part 2", title: "Dosage Calculations", keeps_id: false, courses: 1, evidence: block() }] }
  } };

const COLLEGES = ["Butte College", "Cabrillo College", "Chaffey College", "Merced College"];
const LOOKUP = { _built_at: "2026-07-09", colleges: COLLEGES, rows: [
  [0, "CCC000000001", "FIRE", "4", "Fire Behavior and Combustion", 3, "C", "2133.00: Fire Technology", "", "", "FIRE M1268"],
  [1, "CCC000000002", "FT", "5", "Fire Behavior and Combustion", 3, "C", "2133.00: Fire Technology", "", "", "FIRE M1268"],
  [2, "CCC000000003", "FIRETEC", "2", "Fire Behavior and Combustion", 4, "C", "2133.00: Fire Technology", "", "", "FIRE M1268"],
  [0, "CCC000000004", "NSG", "10", "Pharmacology", 3, "C", "1230.10: Registered Nursing", "", "", "NRSR M1298"],
  [3, "CCC000000005", "AGAB", "31A", "Agricultural Ambassadors", 2, "C", "0112.00: Agriculture Business", "", "", "AGAB M1002"]] };
const MEMBERS = { generated_at: "2026-12-16 00:03", colleges: COLLEGES, members: {
  "FIRE M1268": [{ c: 0, cn: "CCC000000001" }, { c: 1, cn: "CCC000000002" }, { c: 2, cn: "CCC000000003" }],
  "NRSR M1298": [{ c: 0, cn: "CCC000000004" }], "AGAB M1002": [{ c: 3, cn: "CCC000000005" }] } };
const UC = { generated_at: "2026-12-16 00:03", mq_disciplines: ["Fire Technology", "Nursing", "Agriculture"], rows: [
  { kind: "Course", id: "FIRE M1268", title: "Fire Behavior and Combustion", disc: "Fire Technology", credit: "Credit", units: 3, subj: ["FIRE"], id_system: "M-ID", flags: {} },
  { kind: "Course", id: "NRSR M1298", title: "Pharmacology", disc: "Nursing", credit: "Credit", units: 3, subj: ["NSG"], id_system: "M-ID", flags: {} },
  { kind: "Course", id: "AGAB M1002", title: "Agricultural Ambassadors", disc: "Agriculture", credit: "Credit", units: 2, subj: ["AGAB"], id_system: "M-ID", flags: {} }] };

function tab(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="main-container"><div id="coci-lookup-root">Loading…</div></div></body></html>',
    { url: "https://example.org/#coci-lookup", runScripts: "dangerously" });
  const w = dom.window, calls = [], sent = [];
  w.CPL_COCI_LOOKUP = JSON.parse(JSON.stringify(LOOKUP));
  w.fetch = function (url, init) {
    url = String(url); init = init || {};
    sent.push({ url: url, method: String(init.method || "GET").toUpperCase() });
    if (/kb\/status\/remint_evidence\.json/.test(url)) {
      if (opts.fail) return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve(null) });
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(JSON.stringify(opts.file || FIX))) });
    }
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]) });
  };
  w.CPL_TABS = { loadScript: function (s, name, cb) {
    calls.push(s);
    if (s === "commons_list.js") { const e = w.document.createElement("script"); e.textContent = LIST_SRC; w.document.body.appendChild(e); }
    if (s === "commons.js" && !opts.noBar) { const e = w.document.createElement("script"); e.textContent = COMMONS_SRC; w.document.body.appendChild(e); }
    if (s === "unified_courses_members.js") w.CPL_UC_MEMBERS = JSON.parse(JSON.stringify(MEMBERS));
    if (s === "unified_courses_data.js") w.CPL_UNIFIED_COURSES = JSON.parse(JSON.stringify(UC));
    const m = /coci_lookup_desc_([A-Z0])\.js/.exec(s);
    if (m) { w.CPL_COCI_DESC = w.CPL_COCI_DESC || {}; w.CPL_COCI_DESC[m[1]] = {}; }
    setTimeout(cb, 0);
  } };
  w.CPL_SESSION = { get: () => null, isFresh: () => false, ensureFresh: () => Promise.resolve(null) };
  const e = w.document.createElement("script"); e.textContent = SRC; w.document.body.appendChild(e);
  w.CPL_COCI_LOOKUP_TAB.activate();
  return { w, d: w.document, calls, sent };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms) { const end = Date.now() + (ms || 5000); while (!fn() && Date.now() < end) await sleep(10); return fn(); }
function titleBtn(d, title) { return Array.from(d.querySelectorAll(".ccl-table tbody button")).find((b) => txt(b).indexOf(title) === 0); }
async function openPanel(t, title) {
  await until(() => titleBtn(t.d, title));
  titleBtn(t.d, title).click();
  await until(() => t.d.getElementById("ccl-panel") && t.d.getElementById("ccl-ev"));
}
async function openFold(t, bar) {
  const f = t.d.getElementById("ccl-ev");
  if (!f.open) { f.open = true; f.dispatchEvent(new t.w.Event("toggle")); }
  await until(() => !/Reading the evidence file/.test(txt(t.d.getElementById("ccl-ev"))));
  if (bar) await until(() => t.d.querySelector("#ccl-ev .cmn-cbar"));
  return t.d.getElementById("ccl-ev");
}
const lines = (root) => Array.from(root.querySelectorAll(".ccl-ev-list")).map((ul) => Array.from(ul.children).filter((li) => li.hasAttribute("data-source")));

(async () => {
  // ── (6) ⭐ the committed file ──
  const mids = Object.keys(COMMITTED.mids || {});
  const bad = [];
  mids.forEach((m) => lacks(m, COMMITTED.mids[m], COMMITTED.files || []).forEach((x) => bad.push(x)));
  check("(6) the committed file holds remint rows", mids.length > 0, FILE);
  check("(6) ⭐ every remint row and every split part carries its whole evidence block (" + mids.length + " rows)", bad.length === 0, bad.slice(0, 6).join(" | "));
  check("(6) the file says it is a dry run", COMMITTED.dry_run === true && /dry run/i.test(COMMITTED._about || ""));
  check("(6) no email address is in the file", !/[A-Za-z0-9._-]+@[A-Za-z0-9-]+\.[a-z]{2,}/.test(JSON.stringify(COMMITTED)));
  const gone = JSON.parse(JSON.stringify(FIX.mids["NRSR M1298"]));
  delete gone.evidence;
  check("(6) the check fails a row with no evidence block", lacks("X", gone, FIX.files).some((x) => /no evidence block/.test(x)));
  const noSrc = JSON.parse(JSON.stringify(FIX.mids["NRSR M1298"]));
  delete noSrc.parts[1].evidence.sources.objective;
  check("(6) the check fails a split part missing a source line", lacks("X", noSrc, FIX.files).some((x) => /part 2.*no objective source/.test(x)));
  const noRec = JSON.parse(JSON.stringify(FIX.mids["FIRE M1268"]));
  noRec.evidence.sources.slo.receipt = null;
  check("(6) the check fails a scored source with no receipt", lacks("X", noRec, FIX.files).some((x) => /slo has a score and no receipt/.test(x)));
  const named = JSON.parse(JSON.stringify(FIX.mids["NRSR M1298"]));
  named.evidence.sources.human_ruling.rulings[0].by_role = "Pat Example";
  check("(6) the check fails a ruling that names a person", lacks("X", named, FIX.files).some((x) => /not a role word/.test(x)));
  // ── (10) ⭐ the split rule over the committed file ──
  const splits = mids.filter((m) => (COMMITTED.mids[m].parts || []).length);
  const rf = []; splits.forEach((m) => routeFaults(m, COMMITTED.mids[m]).forEach((x) => rf.push(x)));
  const nAuto = splits.filter((m) => COMMITTED.mids[m].evidence.split_rule && COMMITTED.mids[m].evidence.split_rule.route === "automatic").length;
  check("(10) ⭐ every committed split records its route and no automatic one misses a condition (" + splits.length + " splits, " + nAuto + " automatic)", rf.length === 0, rf.slice(0, 6).join(" | "));
  const part = (d, v) => ({ label: "p", evidence: { counts: { outline_districts: d }, confidence: { value: v } } });
  const autoRow = (parts, held, more) => ({ parts: parts, evidence: { split_rule: rule("automatic", held, more) } });
  check("(10) the check passes an automatic split that holds all three", routeFaults("X", autoRow([part(2, 90), part(3, 85)], ["a", "b", "c"])).length === 0);
  check("(10) the check fails an automatic split with a part in one district", routeFaults("X", autoRow([part(2, 90), part(1, 90)], ["a", "b", "c"])).some((x) => /misses outline text/.test(x)));
  check("(10) the check fails an automatic split with no second source", routeFaults("X", autoRow([part(2, 90), part(2, 90)], ["a", "c"])).some((x) => /misses a second source/.test(x)));
  check("(10) the check fails an automatic split under 85", routeFaults("X", autoRow([part(2, 90), part(2, 84.9)], ["a", "b", "c"])).some((x) => /misses confidence 85/.test(x)));
  check("(10) the check fails an automatic split backed only by program outcomes", routeFaults("X", autoRow([part(2, 90), part(2, 90)], ["a", "b", "c"], { backed_by: ["program_outcomes"], program_outcomes_only: true })).some((x) => /only by program outcomes/.test(x)));
  check("(10) the check fails a split with no route", routeFaults("X", { parts: [part(2, 90), part(2, 90)], evidence: {} }).length === 1);
  check("(6) the fixture itself is whole", Object.keys(FIX.mids).every((m) => lacks(m, FIX.mids[m], FIX.files).length === 0));
  // ── (7) ⭐ the confidence recomputes ──
  const off = [];
  mids.forEach((m) => {
    const r = COMMITTED.mids[m];
    [[m, r.evidence]].concat((r.parts || []).map((p) => [m + " [" + p.label + "]", p.evidence])).forEach((x) => {
      if (!x[1] || !x[1].confidence || !x[1].sources) return;   // (6) names it
      const want = recompute(x[1], COMMITTED.settings), got = x[1].confidence.value;
      if (want !== got && !(want != null && got != null && Math.abs(want - got) < 0.051)) off.push(x[0] + ": file " + got + ", recomputed " + want);
    });
  });
  check("(7) ⭐ every committed confidence recomputes from its sources, the weights and the partial-credit setting", off.length === 0, off.slice(0, 5).join(" | "));
  check("(7) the partial-credit weight is a setting in the file", typeof COMMITTED.settings.credit_weight_ai === "number" && COMMITTED.settings.credit_weight_ai >= 0 && COMMITTED.settings.credit_weight_ai <= 1);

  // ── (1) placement and loading ──
  const t = tab();
  await openPanel(t, "Fire Behavior and Combustion");
  const kids = Array.from(t.d.getElementById("ccl-panel").querySelector(".ccl-pbody").children);
  check("(1) the fold is in the panel, closed", !!t.d.getElementById("ccl-ev") && !t.d.getElementById("ccl-ev").open);
  check("(1) the file is not read before the fold opens", !t.sent.some((x) => /remint_evidence/.test(x.url)), JSON.stringify(t.sent));
  check("(1) wrapped, so it never anchors the Title drawer", kids.some((k) => k.classList.contains("ccl-ev-outer")));
  check("(1) it is called Evidence", /^Evidence/.test(txt(t.d.querySelector("#ccl-ev > summary"))));
  let f = await openFold(t, true);
  // ── (2) one line per source, then the bar ──
  let L = lines(f);
  check("(2) one line per source, all eight, in order", L.length === 1 && L[0].map((li) => li.getAttribute("data-source")).join(",") === SOURCES.join(","), JSON.stringify(L.map((x) => x.map((li) => li.getAttribute("data-source")))));
  const by = {}; (L[0] || []).forEach((li) => { by[li.getAttribute("data-source")] = txt(li); });
  check("(2) a scored line gives score, state, courses and pairs", /^Student learning outcomes: score 0\.44, AI-checked, 3 of 3 courses, 3 pairs across districts\./.test(by.slo || ""), by.slo);
  check("(2) a scored line links its receipt", (L[0] || []).filter((li) => /: score /.test(txt(li))).every((li) => { const a = li.querySelector("a"); return /Receipt:/.test(txt(li)) && a && /^https:\/\/github\.com\/CPL-Initiative\/cpl-project-tracker\/blob\/50263e015\/unified_courses_members\.js$/.test(a.getAttribute("href")) && /and 1 more file/.test(txt(li)); }), by.slo);
  const bar = f.querySelector(".ccl-ev-conf .cmn-cbar");
  const want = String(Math.round(FIX.mids["FIRE M1268"].evidence.confidence.value));
  check("(2) ⭐ the composed confidence is on the one 0-100 bar", bar && bar.getAttribute("data-conf") === want && /confidence \d+ of 100/.test(bar.getAttribute("aria-label") || ""), bar && bar.outerHTML);
  check("(2) the bar came from CPL_COMMONS.confBar, loaded with commons.js", t.calls.indexOf("commons.js") >= 0 && typeof t.w.CPL_COMMONS.confBar === "function");
  // ── (3) no members, and the corroborators ──
  check("(3) a source with no courses shows no 0", /^Program outcomes: no score; 0 of 3 courses hold it/.test(by.program_outcomes || "") && !/score 0/.test(by.program_outcomes), by.program_outcomes);
  check("(3) TOP, CIP and units are said to corroborate only", /corroborates only/.test(by.top_cip || "") && /corroborates only/.test(by.units_hours || "") && /2133\.00/.test(by.top_cip) && /3 to 4 units/.test(by.units_hours), by.top_cip + " | " + by.units_hours);
  check("(3) no ruling on the grouping is said plainly", /^A person's ruling: none on the grouping\./.test(by.human_ruling || ""), by.human_ruling);
  // ── (5) read-only, and it names the dry run ──
  let p = txt(f);
  const seen = [p];
  check("(5) it names the dry run and that nothing is applied", /A dry run of 2026-12-16: nothing is applied and no ID changed\./.test(p), p.slice(0, 300));
  check("(5) ⭐ the fold holds no form control", f.querySelectorAll("button, input, select, textarea").length === 0);
  // ── (4) a split's parts ──
  await openPanel(t, "Pharmacology");
  f = await openFold(t, true);
  p = txt(f); seen.push(p);
  L = lines(f);
  check("(4) the group and each part draw their own eight lines", L.length === 3 && L.every((x) => x.length === 8), String(L.map((x) => x.length)));
  check("(4) the parts are said to be rehearsed only, and which keeps the ID", /The split the outlines suggest \(rehearsed only\)/.test(p) && /part 1, Pharmacology: 2 courses, keeps this ID\./.test(p) && /part 2, Dosage Calculations: 1 course\./.test(p), p.slice(0, 900));
  // ── (10) the split rule on the card ──
  const route = f.querySelector(".ccl-ev-route"), conds = Array.from(f.querySelectorAll(".ccl-ev-rule > li"));
  check("(10) a split says its route in words: review, and where it goes", route && route.getAttribute("data-route") === "review" && /^Route: review\. This split goes to a person in the Commons review queue, 6 at a time/.test(txt(route)), route && txt(route));
  check("(10) the three conditions are listed, each met or not met", conds.map((li) => li.getAttribute("data-condition") + ":" + li.getAttribute("data-held")).join(",") === "outline_text_2_districts:no,second_source_agrees:yes,confidence_85:no", conds.map(txt).join(" | "));
  check("(10) the words say what each condition is and why it is not met",
    /^Outline text from 2 or more districts in every part: not met; 1 of 2 parts holds outline text from fewer than 2 districts\./.test(txt(conds[0]))
    && /^A second source splits the same way: met, the catalog descriptions\./.test(txt(conds[1]))
    && /^Confidence of 85 or higher: not met; the lowest part is at 21 of 100\./.test(txt(conds[2])), conds.map(txt).join(" | "));
  check("(10) a group that is no split shows no route", !/Route:/.test(seen[0]));
  check("(10) the route is words alone: no control, no bar of its own", route && !route.querySelector("button, a, .cmn-cbar") && !f.querySelector(".ccl-ev-rule .cmn-cbar"));
  const bars = Array.from(f.querySelectorAll(".ccl-ev-conf .cmn-cbar")).map((b) => b.getAttribute("data-conf"));
  check("(4) a person's ruling on the grouping reads 100, and each part has its own bar", bars.length === 3 && bars[0] === "100", JSON.stringify(bars));
  const hr = (L[0] || []).find((li) => li.getAttribute("data-source") === "human_ruling");
  check("(4) the ruling is listed by role, date and receipt, with no name", hr && /a person ruled on the grouping, so the confidence is 100\./.test(txt(hr)) && /A project lead, 2026-12-09: a ruled split part of DENT M1105 \(kb\/mapped_remint_out\/2026-12-09\/plan\.json/.test(txt(hr)), hr && txt(hr));
  // ── (8) not covered, and a file that does not arrive ──
  await openPanel(t, "Agricultural Ambassadors");
  f = await openFold(t);
  p = txt(f); seen.push(p);
  check("(8) a common course the dry run does not cover says so", /The content remint dry run of 2026-12-16 does not cover this common course/.test(p), p);
  check("(1) the file is read once across panels", t.sent.filter((x) => /remint_evidence/.test(x.url)).length === 1);
  const writes = t.sent.filter((x) => x.method !== "GET");
  check("(5) ⭐ no POST, PATCH or DELETE is sent when a fold opens", writes.length === 0, JSON.stringify(writes));
  check("(5) the words: no null, undefined or NaN reaches the page", seen.every((s) => !/\b(null|undefined|NaN)\b/.test(s)), seen.map((s) => (s.match(/.{0,30}\b(null|undefined|NaN)\b.{0,30}/) || [""])[0]).join(" | "));
  const t2 = tab({ fail: true });
  await openPanel(t2, "Fire Behavior and Combustion");
  const f2 = await openFold(t2);
  check("(8) a file that does not arrive says so", /The evidence file \(kb\/status\/remint_evidence\.json\) did not arrive/.test(txt(f2)), txt(f2));
  // ── (10) an automatic split, and one backed only by program outcomes ──
  const autoFile = JSON.parse(JSON.stringify(FIX));
  autoFile.mids["NRSR M1298"].evidence.split_rule = rule("automatic", ["a", "b", "c"]);
  const tA = tab({ file: autoFile });
  await openPanel(tA, "Pharmacology");
  const fA = await openFold(tA, true), rA = fA.querySelector(".ccl-ev-route");
  check("(10) an automatic split says so, and that the dry run applies nothing", rA && rA.getAttribute("data-route") === "automatic"
    && /^Route: automatic\. This split meets all three conditions of the split rule, so it would go through without review\. This is a dry run: nothing is applied\./.test(txt(rA))
    && Array.from(fA.querySelectorAll(".ccl-ev-rule > li")).every((li) => li.getAttribute("data-held") === "yes" && /: met/.test(txt(li)))
    && /Confidence of 85 or higher: met, 91 of 100\./.test(txt(fA)), rA && txt(fA).slice(0, 900));
  const ploFile = JSON.parse(JSON.stringify(FIX));
  ploFile.mids["NRSR M1298"].evidence.split_rule = rule("review", ["a", "b", "c"], { backed_by: ["program_outcomes"], program_outcomes_only: true });
  const tP = tab({ file: ploFile });
  await openPanel(tP, "Pharmacology");
  const fP = await openFold(tP, true);
  check("(10) a split backed only by program outcomes reads review and says why", fP.querySelector(".ccl-ev-route").getAttribute("data-route") === "review"
    && /Only program outcomes back this split, so a person reviews it whatever else holds\./.test(txt(fP)), txt(fP).slice(0, 600));
  const noFile = JSON.parse(JSON.stringify(FIX));
  delete noFile.mids["NRSR M1298"].evidence.split_rule;
  const tN = tab({ file: noFile });
  await openPanel(tN, "Pharmacology");
  check("(10) a split with no route in the file says it is missing", /The route of this split is missing from the file\./.test(txt(await openFold(tN, true))));
  check("(10) the route's words hold no null, undefined or NaN", [fA, fP].every((x) => !/\b(null|undefined|NaN)\b/.test(txt(x))));
  const t3 = tab({ noBar: true });
  await openPanel(t3, "Fire Behavior and Combustion");
  const f3 = await openFold(t3);
  check("(2) without the bar's script the number stands in words", new RegExp("Confidence: " + want + " of 100").test(txt(f3)), txt(f3).slice(0, 400));
  // ── a real row from the committed file draws whole ──
  const first = mids.find((m) => (COMMITTED.mids[m].parts || []).length) || mids[0];
  if (first) {
    const file = { date: COMMITTED.date, dry_run: true, settings: COMMITTED.settings, files: COMMITTED.files, mids: { "FIRE M1268": COMMITTED.mids[first] } };
    const t4 = tab({ file: file });
    await openPanel(t4, "Fire Behavior and Combustion");
    const f4 = await openFold(t4, true);
    const L4 = lines(f4), n = 1 + (COMMITTED.mids[first].parts || []).length;
    check("(6) a committed row (" + first + ") draws eight lines for the group and for each part", L4.length === n && L4.every((x) => x.length === 8), L4.length + " of " + n);
    check("(6) and nothing reads null, undefined or NaN", !/\b(null|undefined|NaN)\b/.test(txt(f4)), (txt(f4).match(/.{0,40}\b(null|undefined|NaN)\b.{0,40}/) || [""])[0]);
  }
  // ── (9) the builder's python guard ──
  let py = "";
  try { py = execFileSync("python3", ["tests/content_remint_test.py"], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 }); }
  catch (e) { py = String(e.stdout || "") + String(e.stderr || e.message); }
  const fails = py.split("\n").filter((x) => /^FAIL /.test(x));
  check("(9) tests/content_remint_test.py passes", /\bPASS\b/.test(py) && !fails.length && /^ALL PASS/m.test(py), fails.slice(0, 5).join(" | ") || py.slice(-400));

  let failed = 0;
  results.forEach(([name, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + name + (ok || !why ? "" : "\n     " + String(why).slice(0, 700))); if (!ok) failed++; });
  console.log(failed ? failed + " FAILED" : "ALL " + results.length + " PASS");
  process.exit(failed ? 1 : 0);
})();
