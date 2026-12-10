// tests/funding_one_text_update_plan.test.js
//
// #4513 PR 2, the funding page's one text update (Sam, Dec 10, 2026: asked at 6:51 AM PT for one public text
// area with nothing lost, answered every open item at 7:22 AM PT, set the no-disruption rule at 7:36 AM PT).
// The applier plan kb/funding_config_edits_out/2026-12-10/plan.json is checked here against the committed
// snapshot of the live row beside it (md5 436700c4), offline: the plan is applied the way the applier's
// set_path applies it, and the public page (funding-model/) is rendered from the snapshot (before) and from the
// planned row (after). Acceptance items (a) to (e) of COBIx's note on #4513; (h), rollback, is
// tests/funding_one_text_update_rollback_test.py.
//
// Run from repo root: `npm test` (or `node tests/funding_one_text_update_plan.test.js`).
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }
const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const DIR = "kb/funding_config_edits_out/2026-12-10";
const raw = read(DIR + "/cpl_funding_config_436700c4.json");
const md5 = (s) => crypto.createHash("md5").update(s, "utf8").digest("hex");
const plan = JSON.parse(read(DIR + "/plan.json"));
const before = JSON.parse(raw);
const SC = ["projects", "cpl-implementation", "scenarios", "Scenario 4"];
const get = (doc, p) => p.reduce((d, k) => (d == null ? undefined : d[k]), doc);

check("0a the snapshot is the live row read for the plan (md5 436700c4...)", md5(raw) === "436700c44c674f80686415d2d9bd7ae0");
check("0b the plan names the row stamp it was read at", plan.read_by_session.updated_at === "2026-12-01 18:47:42.896649+00" &&
  plan.read_by_session.config_md5 === md5(raw));

// The applier's set_path, create included: every before is the snapshot's value (absent for a create).
const after = JSON.parse(raw);
let beforesHold = true;
plan.edits.forEach((e) => {
  const parent = get(after, e.path.slice(0, -1)), last = e.path[e.path.length - 1];
  const now = get(before, e.path);
  if (e.create ? now !== undefined || e.before !== null : JSON.stringify(now) !== JSON.stringify(e.before)) beforesHold = false;
  parent[last] = e.after;
});
check("0c every edit's before is the snapshot's value (a created key is absent)", beforesHold);
check("0d seven named edits, one plan", plan.edits.length === 7 && plan.edits.every((e) => e.name));

const T0 = get(before, SC.concat("text")), T1 = get(after, SC.concat("text"));
const retired = get(after, SC.concat("text_retired"));

// ── (e) the archive holds the three old passages exactly ─────────────────────
check("e1 text_retired.faq md5 1add792b, about 2ba770bf, req_after 3b815448",
  md5(retired.faq).slice(0, 8) === "1add792b" && md5(retired.about).slice(0, 8) === "2ba770bf" &&
  md5(retired.req_after).slice(0, 8) === "3b815448");
check("e2 the archive is a sibling of text in Scenario 4, and the old keys stay where they were",
  T1.faq === T0.faq && T1.about === T0.about && T1.req_after === T0.req_after && Object.keys(retired).length === 3);
check("e3 x_about is the old about byte for byte", T1.x_about === T0.about);
check("e4 the three blank sentinels are untouched", ["mc_how_exhibits", "memo_noncredit", "memo_priorities"]
  .every((k) => T0[k] === "__blank__" && T1[k] === "__blank__"));
const touched = ["x_faq", "x_about", "x_req_note", "mc_how_part", "mc_how_nc_coord"];
check("e5 no other text key changed", Object.keys(T0).every((k) => touched.includes(k) || T0[k] === T1[k]) &&
  Object.keys(T1).filter((k) => !(k in T0)).join() === "x_about");
check("e6 x_req_note carries 'within the two-year window'", /within the two-year window/.test(T1.x_req_note));
check("e7 the Timeline's Deadline to expend funding reads June 30, 2028",
  JSON.stringify(get(after, SC.concat("timing", 12))) === JSON.stringify({ date: "June 30, 2028", label: "Deadline to expend funding" }));

// ── the page ──────────────────────────────────────────────────────────────
const html = read("funding-model/index.html");
function render(config) {
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://example.org/funding-model/" });
  const w = dom.window;
  w.CPL_FUNDING_NO_REMOTE = true;
  w.scrollTo = function () {};
  w.Element.prototype.scrollIntoView = function () {};
  ["cpl_funding_data.js", "funding_model_payload.js", "cpl_funding.js"].forEach((f) => w.eval(read(f)));
  Array.from(w.document.querySelectorAll("script:not([src])")).forEach((s) => w.eval(s.textContent));
  w.eval(read("funding-model/edit_page.js"));
  const T = w.CPL_FUNDING_TAB;
  T._setConfig(JSON.parse(JSON.stringify(config)));
  T.render(); w.CPL_REPAINT();
  return { w, doc: w.document, T };
}
const A = render(before), B = render(after);
const faqItems = (doc) => Array.from(doc.querySelectorAll("#faq-body details.cplfund-faq-item")).map((d) => ({
  q: d.querySelector("summary").textContent,
  a: Array.from(d.children).filter((c) => c.tagName !== "SUMMARY").map((c) => c.textContent).join("\n").trim() }));
const groups = (doc) => Array.from(doc.querySelectorAll("#faq-body h3, #faq-body h4")).map((h) => h.textContent);
const qa0 = faqItems(A.doc), qa1 = faqItems(B.doc);

// ── (a) 48 questions in the eight groups, in order ─────────────────────────────
const GROUPS = ["Qualifying and confirming", "The funding and its figures", "Reporting in NOVA", "Counting outcomes in MAP",
  "Student records in MAP", "Building CPL at your college", "Apprenticeship CPL", "Credit recommendations and exhibits"];
check("a1 before: the public FAQ shows the live 46 questions", qa0.length === 46);
check("a2 after: the public FAQ shows 48 questions", qa1.length === 48);
check("a3 after: the eight groups, in order", JSON.stringify(groups(B.doc).filter((g) => GROUPS.includes(g))) === JSON.stringify(GROUPS) &&
  JSON.stringify(groups(A.doc).filter((g) => GROUPS.includes(g))) === JSON.stringify(GROUPS));
const LEAD = "Where is the Noncredit CPL Lead listed?", NONC = "What if our college doesn't offer noncredit courses?";
const qs1 = qa1.map((x) => x.q);
check("a4 the Lead question follows the attestation question, the noncredit question follows the credit and noncredit division",
  qs1.indexOf(LEAD) === qs1.indexOf("What is the Noncredit CPL Lead attestation?") + 1 &&
  qs1.indexOf(NONC) === qs1.indexOf("How was the funding divided between credit and noncredit?") + 1);

// ── (b) both inserted questions open to an answer ───────────────────────────
const ans = (q) => (qa1.find((x) => x.q === q) || {}).a || "";
check("b1 the Lead question opens to Sam's answer, ending at '...with no attestation needed.'",
  /^The college lists its Noncredit CPL Lead in MAP/.test(ans(LEAD)) && /with no attestation needed\.$/.test(ans(LEAD)) &&
  !/can attest on its row instead/.test(T1.x_faq));
check("b2 the noncredit question opens to its answer", /^A college that did not claim apportionment for noncredit FTES in 2025-2026 has no noncredit share\./.test(ans(NONC)) &&
  /Its award is all credit, earned on the credit priorities\.$/.test(ans(NONC)));
check("b3 no question is glued to its answer (every question has an answer)", qa1.every((x) => x.a.length > 0 && x.q.indexOf("\n") < 0));

// ── (c) every other question is word-identical, except the two named answers ─
const CONF = "How does a college confirm its participation?", ATT = "What is the Noncredit CPL Lead attestation?";
const old = new Map(qa0.map((x) => [x.q, x.a]));
const changed = qa1.filter((x) => old.has(x.q) && old.get(x.q) !== x.a).map((x) => x.q).sort();
check("c1 the 46 live questions all remain, in their order", JSON.stringify(qs1.filter((q) => q !== LEAD && q !== NONC)) === JSON.stringify(qa0.map((x) => x.q)));
check("c2 only the confirmation and attestation answers changed", JSON.stringify(changed) === JSON.stringify([CONF, ATT].sort()));
check("c3 the attestation answer only gains the no-noncredit-program sentence",
  ans(ATT) === old.get(ATT) + " A college with no noncredit program, meaning it did not claim apportionment for noncredit FTES in 2025-2026, does not need this step and receives no noncredit CPL funding.");

// ── (c2) the three passages say a Chancellor's Office reviewer will email you ──
const AUTO = /email (is|was|gets|will be) sent|sends? an? (confirmation )?email automatically|automatic(ally)? (email|confirmation)|team will send an email/i;
check("c2a the confirmation answer says a Chancellor's Office reviewer will email you", ans(CONF).endsWith(" A Chancellor's Office reviewer checks each confirmation and will email you. It shows as complete on the dashboard once approved."));
check("c2b mc_how_part says it, and keeps 'but the confirmation counts from the day you submit it.'",
  /A Chancellor's Office reviewer will email you, but the confirmation counts from the day you submit it\./.test(T1.mc_how_part));
check("c2c mc_how_nc_coord step 3 says it", /\n3\. A Chancellor's Office reviewer will email you a confirmation, and the priority is checked complete on the dashboard\.$/.test(T1.mc_how_nc_coord));
check("c2d none of the three says an email goes out on its own", [ans(CONF), T1.mc_how_part, T1.mc_how_nc_coord].every((t) => !AUTO.test(t)) &&
  !/CPL Initiative (team|staff) (will send|emails|review each confirmation)/.test(T1.x_faq + T1.mc_how_part + T1.mc_how_nc_coord));

// ── (d) the public Introduction is byte-identical; nothing else moves ───────────
const intro = (doc) => doc.querySelector('[data-ptext="x_about"]').innerHTML;
check("d1 the Introduction renders byte-identical before and after", intro(A.doc) === intro(B.doc) && /\(d\)\(1\) Upon appropriation/.test(intro(B.doc)));
check("d2 after, the Introduction is the page's own copy", !B.T.textMeta("x_about").followsTab && A.T.textMeta("x_about").followsTab);
const blocks = (doc) => Array.from(doc.querySelectorAll("main > [data-fsec]")).map((s) => s.getAttribute("data-fsec"));
check("d3 the same blocks, in the same order", JSON.stringify(blocks(A.doc)) === JSON.stringify(blocks(B.doc)));
const moved = blocks(A.doc).filter((id) => {
  const a = A.doc.querySelector('main > [data-fsec="' + id + '"]'), b = B.doc.querySelector('main > [data-fsec="' + id + '"]');
  return a.textContent !== b.textContent;
});
check("d4 only the FAQ, the Timeline, the note under the conditions and the Contents' question count may change: " + moved.join(", "),
  moved.every((id) => ["questions", "timeline", "qualify", "contents"].includes(id)) && moved.includes("questions") && moved.includes("timeline"));
const links = (doc) => Array.from(doc.querySelectorAll("main a[href]")).map((a) => a.getAttribute("href")).filter((h) => !/^#faq-g-/.test(h));
check("d5 the page's links are the same", JSON.stringify(links(A.doc)) === JSON.stringify(links(B.doc)));
const tl = (doc) => doc.getElementById("disbursement").textContent;
check("d6 the Timeline shows June 30, 2028 after and Dec 2028 before", /June 30, 2028/.test(tl(B.doc)) && !/Dec 2028/.test(tl(B.doc)) && /Dec 2028/.test(tl(A.doc)));
check("d7 the note under the conditions reads 'within the two-year window' after", /within the two-year window/.test(B.doc.getElementById("requirements").textContent) &&
  !/within the two-year window/.test(A.doc.getElementById("requirements").textContent));
const mainText = (doc) => doc.querySelector("main").textContent;
check("d8 no 'under review' or 'preliminary' line appears", !/under review|preliminary/i.test(mainText(B.doc).replace(mainText(A.doc), "")) &&
  (mainText(B.doc).match(/under review|preliminary/gi) || []).length === (mainText(A.doc).match(/under review|preliminary/gi) || []).length);
check("d9 no question shows twice", new Set(qs1).size === qs1.length);

// The builder reproduces the committed plan from the snapshot.
check("f1 build_plan.py names the snapshot it builds from", /cpl_funding_config_436700c4\.json/.test(read(DIR + "/build_plan.py")));

let pass = 0;
results.forEach(([n, ok]) => { if (ok) pass++; else console.log("FAIL: " + n); });
console.log(pass + "/" + results.length + " passed (funding_one_text_update_plan)");
if (pass !== results.length) process.exit(1);
