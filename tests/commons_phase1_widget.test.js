// The figures behind the Phase 1 bar on College Collections: phaseOne(M) in commons_front.js, which
// scripts/build_priority_items.js writes into kb/status/priority_items.json as `phase1`. They were built for Sam's compact
// Phase 1 Dates widget (2026-11-29, #3998), and these are his rulings on it. tests/commons_phase_bar.test.js holds how the
// bar draws them.
//   (1) ⭐ no hard-coded first-listed days: the Programs line reads commons_history.json `collected_first`, which
//       kb/_collected_first_listed.py stamps from every census, and the stamp is current.
//   (2) ⭐ each day's named-gap programs on the Programs line are the stamped first-listed count.
//   (3) ⭐ a later counting-change day's bar-rule programs carry the change in words, and stay out of the 7-day pace.
//   (4) ⭐ only a day the headline marks counting_change is a rule day: a program collected with a gap on an ordinary day
//       is collection, in the pace, never marked.
//   (5) the date is the program-records date, and the pace it needs is what is left over the days to it.
//   (6) ⭐ COB-30 item 1: the figures name the last census's own moment, and no day is invented after it.
//   (7) ⭐ COB-30's default for Sam: Curate's Nov 19 course-universe shrink is a counting-change day: counted whole on its
//       day, named in words, and out of the done behind the date. The date is the four references' 14-day burndown with
//       its ratchet (S812, COBIx's audit of Dec 15, in place of the summed 30-day pace), restated here.
//   (9) ⭐ Sam, 2026-11-30: no "by a person" / "by rules" split of Curate; the totals stay.
//   (10) ⭐ a day the census missed is no figure, and never blanks the 7-day pace (COBIx on #3371).
//   (11) ⭐ each chart draws the pace its date needs as a dashed line, only while a date needs one, and scales to the width.
// Run from repo root: `node tests/commons_phase1_widget.test.js` (or `npm test`).
"use strict";
const fs = require("fs");
const { spawnSync } = require("child_process");
const { JSDOM } = require("jsdom");
const B = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, info) { results.push([name, !!cond, info]); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8")), clone = (o) => JSON.parse(JSON.stringify(o));
const txt = (el) => (el && el.textContent || "").replace(/\s+/g, " ").trim(), fmt = (n) => Number(n).toLocaleString("en-US");
const dnum = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 86400000, iso = (n) => new Date(n * 86400000).toISOString().slice(0, 10);
const FRONT = fs.readFileSync("commons_front.js", "utf8");
const PR = J("kb/status/program-requirements.json"), HIST = J("kb/status/commons_history.json"), DATA = J("kb/status/commons_data.json");
/* The data file with no census of its own, so the program-records headline alone says what is collected and left. */
const HEADLINE = clone(DATA); delete HEADLINE.catalog_coverage;

/* The bar's figures over the committed files with some replaced: P is what the builder writes, two the 30 days behind it,
   and R the program-records answer for the same file. */
async function phase(files) {
  const p = await B.loadPage({ files: files }), P = clone(p.F.phaseOne(p.M)), two = clone(p.M.two);
  const R = clone(p.w.CPL_PROGRAM_RECORDS.compute((files || {})["kb/status/program-requirements.json"] || PR));
  p.w.close();
  return { P, two, R, line: (k) => P.lines.find((l) => l.key === k) };
}
/* College Collections drawing those figures, with Details open. */
async function drawn(P) {
  const dom = new JSDOM('<!doctype html><body><div id="commons-root"></div></body>', { url: "https://example.org/index.html#commons/lists/courses", runScripts: "dangerously", pretendToBeVisual: true }), w = dom.window;
  w.Element.prototype.scrollIntoView = function () {};
  w.localStorage.setItem("cpl_team_pass", "phrase");
  w.fetch = (u) => { const b = /priority_items\.json/.test(String(u)) ? { items: [], card_items: [], phase1: P } : {}; return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(b), text: () => Promise.resolve(JSON.stringify(b)) }); };
  ["team_phrase.js", "commons_jobs.js", "commons_canonical_lists.js"].forEach((f) => { const s = w.document.createElement("script"); s.textContent = fs.readFileSync(f, "utf8"); w.document.body.appendChild(s); });
  await w.CPL_CANONICAL_LISTS.boot(w.document.getElementById("commons-root"), "ppm");
  await new Promise((r) => setTimeout(r, 60));
  w.document.getElementById("ccol-phase-more").click();
  return w.document;
}

(async () => {
  const CF = HIST.collected_first || {}, H = {};
  PR.headline.forEach((h) => { H[h.day] = h; });
  const days = PR.headline.map((h) => h.day), later = new Set(days.filter((d) => H[d].counting_change).slice(1)), lastDay = days[days.length - 1], lastN = dnum(lastDay);
  const through = (day) => { const f = clone(PR); f.headline = f.headline.filter((h) => h.day <= day); return { "kb/status/program-requirements.json": f }; };
  const first = (d) => CF[d] || [0, 0], rise = (d) => Math.max(0, H[d].complete - H[days[days.indexOf(d) - 1]].complete);

  // (1)
  check("(1) ⭐ no hard-coded first-listed days in the page", !/NAMED_FIRST|"2026-11-19": 93/.test(FRONT) && /HIST\.collected_first/.test(FRONT));
  const st = spawnSync("python3", ["kb/_collected_first_listed.py", "--check"], { encoding: "utf8" });
  check("(1) ⭐ the stamped first-listed series is current with the census", st.status === 0, st.stdout + st.stderr);
  const census = J("kb/status/harvest_gap_census.json").collected_with_gaps;
  const sum = Object.values(CF).reduce((a, v) => a + v[0] + v[1], 0);
  check("(1) the stamped days add up to the census's collected with gaps", sum === census.programs, [sum, census.programs]);

  // (2) and (3), on the 30 days through Dec 20, which hold both counting-change days (Nov 28 and Nov 29)
  const DEC20 = Object.assign(through("2026-12-20"), { "kb/status/commons_data.json": HEADLINE });
  const a = await phase(DEC20), D = a.P.daily.collect;
  const said = a.two.map((t, i) => {
    const d = iso(t.n), v = first(d), bar = later.has(d) ? v[1] : 0;
    return { d, change: D[i].change, ok: D[i].day === d && (H[d] ? t.named === v[0] + v[1] - bar && t.bar === bar && D[i].n === rise(d) + v[0] + v[1] : D[i].n === null), got: [t.named, t.bar, D[i].n], v };
  });
  check("(2) ⭐ each day's named-gap programs are the stamped first-listed count", said.length === 30 && said.some((q) => q.v[0] > 0) && said.every((q) => q.ok), said.filter((q) => !q.ok).slice(0, 3));
  const marked = said.filter((q) => q.change);
  check("(3) ⭐ a later rule day's bar-rule programs are named as a counting change, and only then", marked.length > 0 && said.every((q) => (q.change || "") === (later.has(q.d) && q.v[1] ? H[q.d].counting_change : "")), said.filter((q) => q.change || later.has(q.d)));
  const e = await phase(through("2026-12-03")), eN = dnum("2026-12-03"), win = days.filter((d) => dnum(d) > e.R.fromN && dnum(d) <= eN), span = eN - e.R.fromN;
  const p7 = win.reduce((t, d) => t + rise(d) + first(d)[0] + (later.has(d) ? 0 : first(d)[1]), 0) / span, bars = win.reduce((t, d) => t + (later.has(d) ? first(d)[1] : 0), 0);
  check("(3) ⭐ the 7-day pace leaves the bar-rule programs out (" + Math.round(p7) + " a day on Dec 3; counted, " + Math.round(p7 + bars / span) + ")", bars > span && e.line("programs").p7 === Math.round(p7), e.line("programs").p7);

  // (4) an ordinary day that collects with a gap: a fixture day after the last, gaps_noted up 40, no counting_change
  const next = iso(lastN + 1), lastH = H[lastDay], PR2 = clone(PR), H2 = clone(HIST);
  PR2.headline.push(Object.assign({}, lastH, { day: next, complete: lastH.complete + 5, gaps_noted: (lastH.gaps_noted || 0) + 40, counting_change: undefined }));
  H2.collected_first[next] = [30, 10];
  const y = await phase({ "kb/status/program-requirements.json": PR2, "kb/status/commons_history.json": H2 }), y1 = y.P.daily.collect[29];
  check("(4) ⭐ an ordinary day's gap-collected programs are collection: counted whole, never marked", y1.day === next && y1.n === 45 && !y1.change && y.two[29].named === 40 && y.two[29].bar === 0, [y1, y.two[29]]);

  // (5)
  /* What is left comes from the one model (CPL_PROGRAM_RECORDS.compute), so the tail rule's switch moves the page and
     this check together (hunt-commons-tail-rule-off-six-checks-s803n). A met target is dated the headline day, reads 0
     left and needs no pace. */
  const al = a.line("programs"), n20 = dnum("2026-12-20");
  check("(5) ⭐ with programs left, the date is the program-records date, and it needs what is left over the days to it",
    a.R.left > 0 && a.R.doneN > n20 && al.eta === iso(a.R.doneN) && al.left === a.R.left && al.need === Math.round(a.R.left / (a.R.doneN - n20)), [al, a.R.doneN]);
  const PR3 = clone(PR), met = PR3.headline[PR3.headline.length - 1];
  met.gaps_noted = met.active - (met.set_aside || 0) - met.complete;
  const m = await phase({ "kb/status/program-requirements.json": PR3, "kb/status/commons_data.json": HEADLINE }), ml = m.line("programs");
  check("(5) a met target is dated its day, with nothing left and no pace needed", m.R.left === 0 && ml.left === 0 && ml.eta === lastDay && ml.need === null, ml);

  // (6)
  const now = await phase(), at = Date.parse(String((DATA.census_live || {}).at || (DATA.live || {}).read_at).trim().replace(" ", "T"));
  check("(6) ⭐ the figures name the last census's own moment", now.P.census_at === new Date(at).toISOString(), [now.P.census_at, at]);
  check("(6) ⭐ no day is invented after the last count: 30 days, the last one the census day", now.P.collect_day === lastDay && now.P.daily.collect.length === 30 && now.P.daily.collect[29].day === lastDay, [now.P.collect_day, now.P.daily.collect.slice(-1)]);

  // CUR_REFS less subject_work, which is credit only (Sam, 2026-11-30, 1:55 PM PT): it never joins the pace behind the
  // date or what is left, so the expected date reads the four dated references alone.
  const CUR_KEYS = ["exhibit", "course", "cr", "subjects"];
  // (7) a pinned fixture of the pairs through Nov 30 (tests/fixtures), so Nov 19 sits inside the 14-day window and a
  // daily run that restamps a past day (2026-12-01 stamped subject_work back to Nov 28) cannot move the expectation
  const HP = clone(HIST); HP.pairs = J("tests/fixtures/commons_history_pairs_2026-11-30.json").pairs;
  const pk = Object.keys(HP.pairs).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
  const pv = (n, k) => { const r = HP.pairs[iso(n)], x = r && r[k];
    return Array.isArray(x) && typeof x[0] === "number" && typeof x[1] === "number" ? x : null; };
  /* The Curate date is the four references' burndown (S812, COBIx's audit of Dec 15, in place of the summed 30-day
     pace), restated here from the pairs: a day's done is its settled rise plus the open items set aside (a universe
     that shrinks); settled items leaving with the universe are retired, neither done nor a loss; universe growth and
     reopened items are added. The rate is done over the last 14 days (from the newest day at least 14 days back) over
     the days it spans, and on a day left fell and nothing was added the date never moves later. A counting-change day
     adds nothing to done: Nov 19's course universe (CUR_RULE_DAYS). */
  const NOV19 = dnum("2026-11-19");
  function curDate(countNov19) {
    const seen = {}, rows = [];
    pk.map(dnum).filter((n) => CUR_KEYS.some((k) => pv(n, k))).forEach((n) => {
      const r = { n, left: 0, done: 0, added: 0 };
      CUR_KEYS.forEach((k) => {
        const b = pv(n, k), q = seen[k];
        if (!b) { if (q != null) r.left += Math.max(0, pv(q, k)[1] - pv(q, k)[0]); return; }
        r.left += Math.max(0, b[1] - b[0]);
        if (q != null) {
          const o = pv(q, k), shrink = Math.max(0, o[1] - b[1]), drop = Math.max(0, o[0] - b[0]), retired = Math.min(shrink, drop);
          r.added += Math.max(0, b[1] - o[1]) + drop - retired;
          if (countNov19 || !(n === NOV19 && k === "course")) r.done += Math.max(0, b[0] - o[0]) + shrink - retired;
        }
        seen[k] = n;
      });
      let from = rows.length ? 0 : null;
      for (let j = rows.length - 1; j >= 0; j--) if (rows[j].n <= n - 14) { from = j; break; }
      const days14 = from == null ? 0 : n - rows[from].n, total = from == null ? 0 : rows.slice(from + 1).reduce((t, x) => t + x.done, 0) + r.done;
      const rate = days14 >= 7 ? total / days14 : null, raw = r.left <= 0 ? n : rate > 0 ? n + Math.ceil(r.left / rate) : null, prev = rows[rows.length - 1];
      r.dateN = prev && prev.dateN != null && r.left < prev.left && r.added === 0 ? (raw == null ? prev.dateN : Math.min(raw, prev.dateN)) : raw;
      rows.push(r);
    });
    return rows[rows.length - 1].dateN;
  }
  const c19 = pv(NOV19, "course"), c18 = pv(NOV19 - 1, "course");
  const nov19 = Math.max(0, c18[1] - c19[1]) - Math.min(Math.max(0, c18[1] - c19[1]), Math.max(0, c18[0] - c19[0]));   // set aside, less retired
  const dateN = curDate(false), dateIn = curDate(true), q = await phase(Object.assign({}, DEC20, { "kb/status/commons_history.json": HP })), ql = q.line("curate");
  check("(7) ⭐ the Curate date leaves Nov 19's " + fmt(nov19) + " course-universe shrink out of the 14-day burndown (" + iso(dateN) + "; counted, it would read " + iso(dateIn) + ")",
    nov19 > 0 && dateN != null && dateIn !== dateN && ql.eta === iso(dateN), [ql.eta, iso(dateN), iso(dateIn)]);
  const day19 = (k) => { const x = pv(NOV19 - 1, k), z = pv(NOV19, k); return x && z ? Math.max(0, z[0] - x[0] + Math.max(0, x[1] - z[1])) : 0; };
  const whole = CUR_KEYS.concat("subject_work").reduce((t, k) => t + day19(k), 0), changed = q.P.daily.curate.filter((d) => d.change);
  check("(7) ⭐ Nov 19 is counted whole on its day and named as a counting change, the one such day", changed.length === 1 && changed[0].day === "2026-11-19" && changed[0].n === whole
    && /what it counts changed/.test(changed[0].change) && changed[0].change.indexOf("(" + fmt(day19("course")) + " course cards)") > 0, [changed, whole]);
  // The next counting change, Dec 26, 2026: a save on a credential began to count for each exhibit title under it, so that day's rise is no pace.
  const HE = clone(HP), LP = HE.pairs[pk[pk.length - 1]];
  HE.pairs["2026-12-25"] = clone(LP); HE.pairs["2026-12-26"] = Object.assign(clone(LP), { exhibit: [LP.exhibit[0] + 500, LP.exhibit[1], LP.exhibit[2]] });
  const day26 = (await phase(Object.assign({}, DEC20, { "kb/status/commons_history.json": HE }))).P.daily.curate.filter((d) => d.day === "2026-12-26")[0];
  check("(7) ⭐ Dec 26's rise in exhibit titles is drawn on its day and named as a counting change", day26 && day26.n === 500 && /a save on a credential/.test(day26.change || "") && day26.change.indexOf("(500 exhibit titles)") > 0, day26);
  // COB-30 item 3: the subject_work pair the builder stamps is a Curate unit: its rise is the day's curation.
  const HS = clone(HP), pk1 = pk[pk.length - 2], pk2 = pk[pk.length - 1];
  HS.pairs[pk1].subject_work = [10, 67, null]; HS.pairs[pk2].subject_work = [13, 70, null];
  const s3 = await phase({ "kb/status/commons_history.json": HS }), sl = s3.line("curate"), lastOf = (x) => x.P.daily.curate[29];
  const a1 = HP.pairs[pk1].subject_work, a2 = HP.pairs[pk2].subject_work, hpRise = a1 && a2 ? Math.max(0, (a2[0] - a1[0]) + Math.max(0, a1[1] - a2[1])) : 0;
  check("(7) ⭐ subject work after 247/247 is credit only: three saves on the last day add to that day's curation, its waiting courses never join what is left, the date stays",
    lastOf(s3).day === pk2 && lastOf(s3).n === lastOf(q).n - hpRise + 3 && sl.left === ql.left && sl.of === ql.of && sl.eta === ql.eta, [lastOf(q), lastOf(s3), ql, sl]);
  // COBIx on #4014: a 3-day subject_work series with no rise leaves the date where the four references put it (no TBA).
  const HT = clone(HP); pk.slice(-3).forEach((k) => { HT.pairs[k].subject_work = [0, 57, null]; });
  const tl = (await phase({ "kb/status/commons_history.json": HT })).line("curate");
  check("(7) ⭐ a 3-day subject_work series with no rise leaves the Curate date where the four references put it", tl.eta !== null && tl.eta === ql.eta, [ql.eta, tl.eta]);

  // (9) Sam, 2026-11-30, 2:56 PM PT: Phase 1 drops the Curate split into "by a person" and "by rules"; the totals stay.
  const SPLIT = /by a person|by rules|\bby hand\b|a person[’']s own edits/i, note = q.P.notes.curate;
  check("(9) ⭐ the Curate words name no person/rules split, and still give what was curated", !SPLIT.test(note) && note.indexOf(fmt(ql.done14) + " curated") > 0, note);
  const doc = await drawn(q.P), details = txt(doc.getElementById("ccol-phase-details"));
  check("(9) ⭐ no person/rules split renders in the bar's Details", details.indexOf(note) > 0 && !SPLIT.test(txt(doc.getElementById("ccol-phase"))), (details.match(SPLIT) || [details.slice(0, 200)])[0]);

  // (10) a day the census missed (2026-12-01 was written with no Nov 30): the day is no figure, the next day carries
  // the rise since the last count, and the 7-day pace still reads (COBIx on #3371)
  const GAP = clone(PR), gapDay = iso(lastN - 1);
  GAP.headline = GAP.headline.filter((h) => h.day !== gapDay);
  const g = await phase({ "kb/status/program-requirements.json": GAP }), gD = g.P.daily.collect, gPrev = GAP.headline[GAP.headline.length - 2];
  check("(10) ⭐ a missed census day never blanks the 7-day pace", typeof g.line("programs").p7 === "number", g.line("programs"));
  check("(10) the missed day holds no count, and the next day carries the rise since the last count",
    gD.length === 30 && gD[28].day === gapDay && gD[28].n === null && g.two[29].complete === Math.max(0, lastH.complete - gPrev.complete) && gD[29].n === g.two[29].complete + first(lastDay)[0] + first(lastDay)[1], [gD[28], gD[29], g.two[29]]);

  // (11) the pace each date needs, on the bar's own two charts: a line while work is left, none once the target is met
  const chart = (d, i) => d.querySelectorAll(".ccol-phase-fig")[i], dashed = (d, i) => !!chart(d, i).querySelector("line.ccol-phase-need");
  const doc2 = await drawn(m.P), sheet = Array.from(doc.querySelectorAll("style")).map((x) => x.textContent).join("\n");
  check("(11) ⭐ with work left, each chart draws the dashed line of the pace its date needs; a met target draws none",
    [q.line("programs"), ql].every((l, i) => l.need > 0 && dashed(doc, i) && txt(chart(doc, i)).indexOf("Dashed: the " + fmt(l.need) + " a day the date needs.") > 0)
      && /\.ccol-phase-need\{[^}]*stroke-dasharray:/.test(sheet) && !dashed(doc2, 0) && !/Dashed/.test(txt(chart(doc2, 0))), [txt(chart(doc, 0)), txt(chart(doc, 1)), txt(chart(doc2, 0))]);
  check("(11) the charts scale to the width, with no fixed pixel width", /\.ccol-phase-plot\{[^}]*width:100%/.test(sheet) && !/\.ccol-phase-(plot|chart)\{[^}]*[;{]width:\d+px/.test(sheet) && !chart(doc, 0).querySelector("svg[width]"));

  let fail = 0;
  results.forEach(([n, ok, info]) => { console.log((ok ? "ok   " : "FAIL ") + n + (ok || info === undefined ? "" : "\n       " + JSON.stringify(info))); if (!ok) fail++; });
  console.log((results.length - fail) + "/" + results.length + " checks passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
