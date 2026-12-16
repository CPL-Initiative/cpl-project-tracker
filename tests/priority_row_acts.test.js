// The Priority List's acted-on lines and title row (Sam, 2026-12-16): "each card should show only its own latest action.
// Right now the Dec 3 'ruled KINE M1108 to Health' line shows on both the remint card and Disciplines to confirm, and
// the Dec 12 Copper Mountain line shows on both Sources COBI cannot read and Colleges with no course outlines loaded.
// Key each action to the one card it belongs to, and drop actions older than the card's current state." And: "item 4
// ... wraps its title below the triangle and leaves an empty first line. Keep the title on the triangle's line."
//
// The cause: a row drew every act of its Commons card (cardActs), so one act showed on every row that shared the card.
// A row now draws its own job's acts (rowActs); the Commons card's marker still gathers its jobs' acts.
//
// WHAT THIS GUARDS:
//   (A1) ⭐ no acted-on line appears on two rows, on Sam's list and under COBI is working on together;
//   (A2) ⭐ the Dec 3 KINE M1108 ruling (the doubt job's) shows on neither the remint row nor Disciplines to confirm;
//   (A3) ⭐ the Dec 12 Copper Mountain line (the cor job's) shows on the cor row alone, never on Sources COBI cannot
//        read or Colleges with no course outlines loaded;
//   (A4) ⭐ every row's line is its own job's latest act, and the built file's sam_acted is the same list;
//   (A5) ⭐ an act older than the row's current state is dropped: the remint's state began the day its list was pinned;
//   (A6) the Commons cards keep their markers: Courses still shows the Dec 3 ruling;
//   (L1) ⭐ the disclosure triangle sits out of the wrapping title row, so a long title starts on its line (measured in
//        a browser at 1400px and 390px on 2026-12-16: 13 of 13 titles on the triangle's line at both; before, 2 and 9
//        wrapped below it). jsdom lays nothing out, so this pins the rule that fixed it.
// Run from repo root: `npm test` (or `node tests/priority_row_acts.test.js`).
const fs = require("fs");
const B = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const clone = (x) => JSON.parse(JSON.stringify(x));
const txt = (e) => (e ? e.textContent : "");

/* The two cases Sam named, planted so the test does not move with the committed files: the doubt job's settled ruling
   and the cor job's ruling; and two remint acts, one before the Dec 9 pin and one after. */
const DOUBT = Object.assign(clone(J("kb/ccr_doubt.json")), { cards: [], settled: [{ at: "2026-12-03", id: "KINE M1108", moved_to: "Health", title: "Pediatric CPR and AED", why: ["description"] }] });
const RUL = clone(J("kb/reference/rulings_waiting.json"));
const ruling = (job, key, date, what) => ({ job: job, item_key: "JOB:" + job + "|" + key, field: "job_ruling", date: date, who: "Sam", words: "", what: what, source: "https://example.org/x", applies_in: null, done_at: null, done_in: null, replaces: null });
RUL.rulings = RUL.rulings.filter((e) => !(e.job === "cor" && /Copper Mountain/.test(e.item_key)) && e.job !== "remint").concat([
  ruling("cor", "Copper Mountain College", "2026-12-12", "will ask Copper Mountain College for an export of its course outlines himself"),
  ruling("remint", "before the pin", "2026-12-03", "asked for the first mapped remint"),
  ruling("remint", "after the pin", "2026-12-10", "asked for the second pass to wait for the disciplines")]);
const READY = Object.assign(clone(J("kb/status/mapped_remint_readiness.json")), { ready: 636, trigger: 300, trigger_met: true,
  pinned: { on: "2026-12-09", count: 564, ready_not_pinned: 213, pinned_not_ready: 141, ready_not_pinned_ids: ["AAAA M1001"] } });
const FILES = { "kb/ccr_doubt.json": DOUBT, "kb/reference/rulings_waiting.json": RUL, "kb/status/mapped_remint_readiness.json": READY };

(async function () {
  const page = await B.loadPage({ files: FILES });
  const F = page.F, d = page.w.document;
  const sam = Array.from(d.querySelectorAll("#cmf-jobs-list > li")), all = F.droplist.JOBS.all;
  const row = (k) => sam.find((li) => li.getAttribute("data-job") === k);
  const lead = (li) => txt(li && li.querySelector(".cmf-acted-lead"));
  const itOf = (k) => all.find((x) => x.key === k);

  /* ── (A1) one act, one row ── */
  const lines = [];
  all.forEach((it) => F.rowActs(it).forEach((a) => lines.push(it.key + "|" + a.date + "|" + a.what)));
  const seen = {}, twice = [];
  lines.forEach((l) => { const k = l.split("|").slice(1).join("|"); if (seen[k] && seen[k] !== l.split("|")[0]) twice.push(k + " on " + seen[k] + " and " + l.split("|")[0]); seen[k] = l.split("|")[0]; });
  check("(A1) ⭐ no act belongs to two jobs", lines.length > 3 && twice.length === 0, twice);
  const drawn = {}, dup = [];
  sam.forEach((li) => { Array.from(li.querySelectorAll(".cmf-acted-lead, .cmf-acted-more li")).forEach((e) => { const t = txt(e).replace(/^Acted on this /, "").replace(/\.$/, ""); if (drawn[t]) dup.push(t + " on " + drawn[t] + " and " + li.getAttribute("data-job")); drawn[t] = li.getAttribute("data-job"); }); });
  check("(A1) ⭐ no acted-on line is drawn on two rows of the list", sam.length > 3 && Object.keys(drawn).length > 0 && dup.length === 0, dup.slice(0, 4));

  /* ── (A2) the KINE M1108 ruling ── */
  check("(A2) the planted ruling is the doubt job's, on the Courses card", F.jobActs({ key: "doubt" }).some((a) => /ruled KINE M1108 to Health/.test(a.what)) && F.JOB_CARD.doubt === "courses" && F.JOB_CARD.remint === "courses" && F.JOB_CARD.confirm === "courses");
  check("(A2) ⭐ the remint row and Disciplines to confirm are on the list, and neither shows it", !!row("remint") && !!row("confirm") && !/KINE M1108/.test(txt(row("remint"))) && !/KINE M1108/.test(txt(row("confirm"))),
    [lead(row("remint")), lead(row("confirm"))]);
  check("(A2) ⭐ no row of the list shows it: its job is off the list", sam.every((li) => !/KINE M1108/.test(txt(li.querySelector(".cmf-job-acted")))), sam.filter((li) => /KINE M1108/.test(txt(li))).map((li) => li.getAttribute("data-job")));
  check("(A2) Disciplines to confirm has no act of its own, so it draws no line", !row("confirm").querySelector(".cmf-job-acted"));

  /* ── (A3) the Copper Mountain line ── */
  const owners = all.filter((it) => F.rowActs(it).some((a) => /Copper Mountain/.test(a.what))).map((it) => it.key);
  check("(A3) ⭐ the Copper Mountain line belongs to the cor job alone", owners.join() === "cor", owners);
  check("(A3) ⭐ Sources COBI cannot read and Colleges with no course outlines loaded do not show it",
    !!itOf("hunts") && !!itOf("stuck") && [row("hunts"), row("stuck")].every((li) => !li || !/Copper Mountain College for an export/.test(txt(li.querySelector(".cmf-job-acted")))),
    [lead(row("hunts")), lead(row("stuck"))]);
  check("(A3) the three jobs share the Colleges card, which is why the card's acts cannot key a row", ["cor", "hunts", "stuck"].every((k) => F.JOB_CARD[k] === "colleges"));

  /* ── (A4) each row's line is its own latest ── */
  const wrong = sam.filter((li) => { const it = itOf(li.getAttribute("data-job")), own = F.rowActs(it), a = li.querySelector(".cmf-job-acted");
    return own.length ? !a || lead(li) !== "Acted on this " + F.droplist.longDay(own[0].date) + ": " + own[0].what + "." || a.getAttribute("data-acted") !== String(own[0].date).slice(0, 10) : !!a; });
  check("(A4) ⭐ every row's line is its own job's latest act, and a job with none draws none", wrong.length === 0, wrong.map((li) => li.getAttribute("data-job") + ": " + lead(li)));
  check("(A4) rowActs runs newest first", all.every((it) => F.rowActs(it).every((a, i, L) => i === 0 || String(L[i - 1].date) >= String(a.date))));
  const doc = await B.build({ now: "2026-12-16T00:00:00Z", head: "0".repeat(40), files: FILES });
  check("(A4) ⭐ the built file's sam_acted is each job's own list", doc.items.every((x) => JSON.stringify(x.sam_acted) === JSON.stringify(F.rowActs(itOf(x.id)))) && doc.items.find((x) => x.id === "cor").sam_acted.some((a) => /Copper Mountain/.test(a.what))
    && doc.items.filter((x) => x.sam_acted.some((a) => /Copper Mountain|KINE M1108/.test(a.what))).map((x) => x.id).join() === "cor");

  /* ── (A5) older than the current state ── */
  const rm = itOf("remint"), ra = F.rowActs(rm);
  check("(A5) the remint's current state began the day its list was pinned", rm && rm.since === "2026-12-09", rm && rm.since);
  check("(A5) ⭐ the remint keeps its act of Dec 10 and drops the one of Dec 3, before the pin", F.jobActs(rm).length === 2 && ra.length === 1 && ra[0].date === "2026-12-10", ra);
  check("(A5) ⭐ its row shows the Dec 10 act and no Earlier actions", /^Acted on this Dec 10, 2026: asked for the second pass/.test(lead(row("remint"))) && !row("remint").querySelector(".cmf-acted-more"), lead(row("remint")));
  check("(A5) a job with no dated state keeps every act of its own", all.filter((it) => !it.since).every((it) => F.rowActs(it).length === F.jobActs(it).length));
  check("(A5) the prompt a person pastes opens with the same act", /Acted on this Dec 10, 2026: asked for the second pass/.test(doc.items.find((x) => x.id === "remint").prompt) && !/first mapped remint/.test(doc.items.find((x) => x.id === "remint").prompt));

  /* ── (A6) the Commons card's marker ── */
  const cc = d.querySelector('.cmf-card[data-key="courses"] .cmf-card-acted');
  check("(A6) the Courses card still shows the Dec 3 ruling on its own marker", /Acted on this Dec 3, 2026: ruled KINE M1108 to Health/.test(txt(cc)) || F.cardActs("courses").some((a) => /KINE M1108/.test(a.what)), txt(cc).slice(0, 120));

  /* ── (L1) the title row ── */
  const css = txt(d.getElementById("cmf-css"));
  const rule = (sel) => { const i = css.indexOf(sel + " {"); return i < 0 ? "" : css.slice(i, css.indexOf("}", i)); };
  check("(L1) ⭐ the title row leaves room for the triangle at its start", /position:relative/.test(rule(".cmf-job-name")) && /padding-inline-start:34px/.test(rule(".cmf-job-name")), rule(".cmf-job-name"));
  check("(L1) ⭐ the triangle sits at the start of the first line, out of the wrapping row", /position:absolute/.test(rule(".cmf-page .cmf-job-name > button.cmf-job-fold")) && /top:0/.test(rule(".cmf-page .cmf-job-name > button.cmf-job-fold")), rule(".cmf-page .cmf-job-name > button.cmf-job-fold"));
  check("(L1) a long title wraps inside its own box", /min-width:0/.test(rule(".cmf-job-name > .cmf-job-t")));
  check("(L1) every row keeps the triangle first and the title next, for every job alike", sam.length > 3 && sam.every((li) => { const n = li.querySelector(".cmf-job-name"); return n && n.children[0].matches("button.cmf-job-fold") && n.children[1].matches("span.cmf-job-t"); }));
  check("(L1) the triangle stays a 24px target, drawn in CSS with no glyph", /min-width:24px; min-height:24px/.test(rule(".cmf-page button.cmf-job-fold")) && sam.every((li) => txt(li.querySelector("button.cmf-job-fold")) === ""));

  page.w.close();
  let pass = 0;
  results.forEach(([n, ok, why]) => { if (ok) pass++; console.log((ok ? "PASS " : "FAIL ") + n + (ok || why === undefined ? "" : "  [" + (typeof why === "string" ? why : JSON.stringify(why)) + "]")); });
  console.log(pass + "/" + results.length + " passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e && e.stack || e); process.exit(1); });
