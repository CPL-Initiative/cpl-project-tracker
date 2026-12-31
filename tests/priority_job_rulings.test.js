// S777: a Priority List job Sam has ruled, whose work waits on a pull request, leaves his list and says what it waits on
// (his team's request, 2026-12-07: "nothing needed from Sam"). A job ruling is an entry in
// kb/reference/rulings_waiting.json with field "job_ruling"; the samples here are made up
// (tests/fixtures/priority_job_rulings/rulings_sample.json). S778 (#4309) filed Sam's real rulings for topfix, programs,
// nosubj and signin, taught nosubj and signin to read them, let an entry end itself (done_at, done_in) and put one date
// style on the list. The scenario checks start from the committed files with every job ruling and the programs round
// taken out, then add what each check names.
//
// WHAT THIS GUARDS (each ⭐ failed on main before its change: T1-T7 on d61e66399, S778's on a11cadb5c):
// Since Dec 31, 2026 the list is one, by the courses each job reaches (Sam's ruling of that day): a ruled job keeps its place in
// it, and its row says COBI can do it or that it waits on the college, never that it needs a person.
//
//   (T1) ⭐ a job ruling for topfix's current top lever gives topfix x 0 and cobi true, and the built file says it waits
//        on COBI, at its own place in the list;
//   (T2) ⭐ with no entry, or an entry for another lever, topfix needs a person, x its colleges;
//   (T3) ⭐ programs asks nobody once every item of program-requirements.json's round has an entry, or with no round open, and
//        otherwise needs a person with x = the items without one;
//   (T4) the "Acted on this" line shows the date, his words and "waiting on <applies_in>";
//   (T5) ⭐ the live read asks kb_curation for no job_ruling entry;
//   (T6) every lightning prompt's first line names its job key;
//   (T7) topfix names a paid run only for a paid lever (reader_page_search is free: rule.levers.kind).
//   (N1) ⭐ nosubj: a filing whose titles name every worklist title gives x 0 and cobi true, and its line says
//        "waiting on" what the filing names; with the filing gone, or a worklist title it does not name, x >= 1 and
//        the job is back on Sam's list (issue T3). The committed worklist can be empty (main's eab2f2d14c loaded the
//        Exhibit common subjects), so N1 runs on NSFIX: a worklist and an Exhibit titles count holding the filing's
//        titles, injected through files(), with the filing open (done_at and done_in cleared);
//   (S1) ⭐ signin: an entry for each sign-in college gives x 0 and cobi true, waiting on what each names; with one
//        entry gone, or a fourth college with none, x 1 and the job is back on his list (issue T3). The committed
//        sign-in set moves as colleges are reached (#4307 ended Citrus and Gavilan), so S1 runs on SIFIX: three sample
//        sign-in colleges in the blocked group and one open entry each, shaped like a committed signin entry;
//   (E1) ⭐ an ended entry (done_at, done_in) still counts as ruled (x 0) and reads "done in <done_in>", never
//        "waiting on" (issue T4, the page's half; tests/close_job_rulings_test.py holds the script's half);
//   (D1) ⭐ one date style: actDay reads "Dec 3, 2026", and no M-D-YY date ("12-3-26") is left in the built list
//        (metrics, prompts, sweeps, acts) or in the drawn page's text (issue T5);
//   (C1) ⭐ the committed rulings: topfix, nosubj and signin need no person, each with an act dated by Sam, and signin
//        waits on the college he asked (nosubj may be absent only while the committed no-subject count is 0 or its ruling has ended); a worklist
//        title the filing does not name puts nosubj on Sam's list, and a sign-in college with no entry puts signin there;
//        programs' x is the count of round items with no entry, and every job ruling names its date, who, source,
//        applies_in, and his words or what he did.
// Run from repo root: `npm test` (or `node tests/priority_job_rulings.test.js`).
const fs = require("fs");
const B = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const SAMPLE = J("tests/fixtures/priority_job_rulings/rulings_sample.json");
const RULINGS = J("kb/reference/rulings_waiting.json");
const PR = J("kb/status/program-requirements.json");
/* PRL: the committed file with the last headline day's tail removed. With the tail rule on (TAIL_SET_ASIDE in
   commons_program_records.js) the committed target can be met, and a met target lists no programs job at all, so the
   round's rulings are checked where programs are still left (hunt-commons-tail-rule-off-six-checks-s803n). */
const PRL = JSON.parse(JSON.stringify(PR));
if (PRL.headline && PRL.headline.length) delete PRL.headline[PRL.headline.length - 1].tail;
const DATA = J("kb/status/commons_data.json");
const WORK = J("kb/exhibit_subject_out/worklist.json");
const JOBR = RULINGS.rulings.filter((e) => e.field === "job_ruling");
const MDYY = /(^|[^\d-])\d{1,2}-\d{1,2}-\d{2}(?![\d-])/;

/* The committed files with no job ruling and no programs round, then the entries (and round, and other files) given. */
function files(entries, round, more) {
  const r = JSON.parse(JSON.stringify(RULINGS));
  r.rulings = r.rulings.filter((e) => e.field !== "job_ruling").concat(entries || []);
  const pr = Object.assign({}, PRL);
  delete pr.round;
  if (round) pr.round = round;
  return Object.assign({ "kb/reference/rulings_waiting.json": r, "kb/status/program-requirements.json": pr }, more || {});
}
function topEntry(lever, extra) { return Object.assign({}, SAMPLE.topfix, { item_key: "JOB:topfix|" + lever }, extra || {}); }
function job(F, M, key) { return F.jobItems(M, F.needsModel(M), M._opts || {}).filter((it) => it.key === key)[0]; }
const real = (j) => JOBR.filter((e) => e.job === j);
const COMMONS = J("kb/status/commons.json");
const NOSUBJ_N = COMMONS.rows.find((r) => r.key === "exhibit").facts.no_subject;
/* NSFIX: the committed nosubj filing, kept open, and a worklist and Exhibit titles count that hold its titles. */
const NS_OPEN = real("nosubj").map((e) => Object.assign({}, e, { done_at: null, done_in: null }));
function nsWorklist(extra) {
  const items = (NS_OPEN[0] ? NS_OPEN[0].titles : []).concat(extra || []).map((t) => ({ title: t, why: "no signal", issuer: "Sample Issuer", exhibits: [] }));
  return Object.assign({}, WORK, { items: items, no_subject: items.length });
}
/* SIFIX: the committed blocked group with its sign-in colleges replaced by three samples (and any extra), and an open
   entry for each sample, shaped like the committed signin entry. */
const SI_COLLEGES = ["Sample Alpha College", "Sample Beta College", "Sample Gamma College"];
const SI_ENTRIES = SI_COLLEGES.map((c, i) => Object.assign({}, real("signin")[0] || {}, {
  job: "signin", field: "job_ruling", college: c, item_key: "JOB:signin|" + c, applies_in: "#91" + (i + 10), done_at: null, done_in: null }));
function SIFIX(extra) {
  const D = JSON.parse(JSON.stringify(DATA));
  const g = D.cor_needed.groups.find((x) => x.id === "blocked");
  g.colleges = g.colleges.filter((c) => c.access !== "sign_in").concat(SI_COLLEGES.concat(extra || []).map((c) => ({ college: c, access: "sign_in", system: "Sample CMS" })));
  return { "kb/status/commons_data.json": D };
}
function NSFIX(extra) {
  const W = nsWorklist(extra), C = JSON.parse(JSON.stringify(COMMONS));
  C.rows.find((r) => r.key === "exhibit").facts.no_subject = W.items.length;
  /* N1 tests the job_ruling filing, not the rulings file: S781 filed the same 59 picks in
     kb/reference/nosubj_subject_rulings.json, so the fixture reads that file without its Dec 7 rows. */
  const R = JSON.parse(fs.readFileSync("kb/reference/nosubj_subject_rulings.json", "utf8"));
  R.rulings = R.rulings.filter((r) => r.date < "2026-12-07");
  return { "kb/exhibit_subject_out/worklist.json": W, "kb/status/commons.json": C, "kb/reference/nosubj_subject_rulings.json": R };
}

(async function () {
  /* The page's current top lever, from the committed files with no job ruling. */
  const base = await B.loadPage({ files: files([]) });
  const top = base.M.cdc && base.M.cdc.top;
  check("the committed files give a top fix", top && top.key && top.n > 0, top);
  const lever = top.key, other = Object.keys(DATA.rule.levers).filter((k) => k !== lever)[0];
  const t0 = job(base.F, base.M, "topfix"), p0 = job(base.F, base.M, "programs");
  base.w.close();
  const baseS = await B.loadPage({ files: files([], null, SIFIX()) });
  const s0 = job(baseS.F, baseS.M, "signin");
  baseS.w.close();
  const baseN = await B.loadPage({ files: files([], null, NSFIX()) });
  const n0 = job(baseN.F, baseN.M, "nosubj");
  baseN.w.close();

  /* (T2) no entry: on Sam's list, x 1. */
  check("(T2) ⭐ topfix with no job ruling needs a person, x its colleges", t0 && t0.x === top.n && t0.cobi === false && t0.waits === "person", t0 && [t0.x, t0.cobi, t0.waits]);
  check("(T3) ⭐ programs with no round open asks nobody: it is COBI's (Sam, 2026-12-31)", p0 && p0.x == null && p0.cobi === true && p0.waits === "cobi", p0 && [p0.x, p0.cobi, p0.waits]);
  check("(T6) ⭐ the lightning prompt's first line names the job key",
    t0 && /^COBI, lightning round: job 4 of 13 \(topfix\)/.test(base.F.jobNote(t0, 4, 13).split("\n")[0]), t0 && base.F.jobNote(t0, 4, 13).split("\n")[0]);
  const paid = DATA.rule.levers[lever].kind === "paid";
  check("(T7) topfix names a paid run only for a paid lever", t0 && (paid ? /paid run/.test(t0.holds) : !/paid run/.test(t0.holds) && !/spend/.test(t0.rule)), t0 && [lever, t0.holds, t0.rule]);
  check("(N1) ⭐ nosubj with no filing stays on Sam's list with x = its credentials", n0 && n0.n > 0 && n0.x === n0.n && n0.cobi === false, n0 && [n0.n, n0.x, n0.cobi]);
  check("(S1) signin with no entry stays on Sam's list with x = its colleges", s0 && s0.n === SI_COLLEGES.length && s0.x === s0.n && s0.cobi === false, s0 && [s0.x, s0.n, s0.cobi]);

  /* (T2) an entry for another lever: still on Sam's list. */
  const pOther = await B.loadPage({ files: files([topEntry(other)]) });
  const tOther = job(pOther.F, pOther.M, "topfix");
  check("(T2) ⭐ a job ruling for another lever answers nothing here: topfix still needs a person", tOther && tOther.x === top.n && tOther.cobi === false && tOther.waits === "person", tOther && [tOther.x, tOther.cobi, tOther.waits]);
  pOther.w.close();

  /* (T3) a round with one item ruled: x 1, on Sam's list. */
  const pHalf = await B.loadPage({ files: files([SAMPLE.programs[0]], SAMPLE.round) });
  const prHalf = job(pHalf.F, pHalf.M, "programs");
  check("(T3) ⭐ programs with one round item unruled stays on Sam's list with x 1", prHalf && prHalf.x === 1 && prHalf.cobi === false, prHalf && [prHalf.x, prHalf.cobi]);
  pHalf.w.close();

  /* (T1, T3, T4, T6) ruled: the built file. */
  const ruled = files([topEntry(lever)].concat(SAMPLE.programs), SAMPLE.round);
  const doc = await B.build({ now: "2026-12-07T00:00:00Z", head: "0123456789abcdef0123456789abcdef01234567", files: ruled });
  const page = await B.loadPage({ files: ruled });
  const F = page.F, M = page.M;
  const t1 = job(F, M, "topfix"), p1 = job(F, M, "programs");
  check("(T1) ⭐ a job ruling for the current top lever gives topfix x 0, cobi true", t1 && t1.x === 0 && t1.cobi === true, t1 && [t1.x, t1.cobi]);
  const ti = doc.items.find((x) => x.id === "topfix"), pi = doc.items.find((x) => x.id === "programs");
  const placed = (d, x) => !!x && x.list_n === d.items.indexOf(x) + 1;
  check("(T1) ⭐ the built file says topfix waits on COBI, at its own place", ti && ti.list === "cobi" && ti.waits_on === "cobi" && ti.open_question === null && placed(doc, ti), ti && [ti.list, ti.waits_on, ti.open_question, ti.list_n]);
  check("(T3) ⭐ programs with every round item ruled: x 0, cobi true, and the file says it waits on COBI", p1 && p1.x === 0 && p1.cobi === true && pi && pi.list === "cobi" && pi.waits_on === "cobi" && placed(doc, pi),
    p1 && [p1.x, p1.cobi, pi && [pi.list, pi.waits_on, pi.list_n]]);
  const line = (ti && ti.prompt || "").split("\n").filter((l) => /^Acted on this /.test(l))[0] || "";
  const day = F.droplist.longDay(SAMPLE.topfix.date);
  check("(T4) ⭐ the Acted on this line names the date, his words and what it waits on",
    line.indexOf(day) > 0 && line.indexOf("sample: go on the free reader fix") > 0 && /waiting on #9001\.$/.test(line), [day, line]);
  check("(T4) the job's COBI line says what it waits on", /waiting on #9001/.test(t1 && t1.cobiLine || "") && /waiting on #9002, #9003/.test(p1 && p1.cobiLine || ""),
    [t1 && t1.cobiLine, p1 && p1.cobiLine]);
  check("(T6) every Sam-list prompt's first line names its job key",
    doc.items.filter((x) => x.list === "sam").every((x) => x.prompt.split("\n")[0].indexOf("(" + x.id + ")") > 0), doc.items.filter((x) => x.list === "sam").map((x) => x.prompt.split("\n")[0]));

  /* (T5) the live read: no kb_curation request for a job ruling. */
  /* The file holds the job rulings alone, so any kb_curation request would be for one of them. */
  const seen = [], fetch0 = page.w.fetch, RULED = F.RULED;
  RULED.promise = null;
  page.w.fetch = function (url, o) {
    seen.push(String(url));
    if (/rulings_waiting\.json/.test(String(url))) {
      const s = JSON.stringify({ rulings: [topEntry(lever)].concat(SAMPLE.programs) });
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(s)), text: () => Promise.resolve(s) });
    }
    return fetch0.call(this, url, o);
  };
  await F.rulingsLoad();
  const live = await RULED.live.then((l) => l, () => null);
  check("(T5) ⭐ the live read asks kb_curation for no job ruling", !seen.some((u) => /kb_curation/.test(u)), seen.filter((u) => /kb_curation/.test(u)));
  check("(T5) job rulings stay waiting by design", live && live.length === 3 && live.every((e) => e.state === "waiting"), live && live.map((e) => e.state));
  page.w.close();

  /* (E1) an ended entry: still ruled, reads "done in". */
  const pDone = await B.loadPage({ files: files([topEntry(lever, { done_at: "2026-12-08T14:00:00Z", done_in: ["#9001"] })]) });
  const tDone = job(pDone.F, pDone.M, "topfix");
  const actDone = (pDone.F.jobActs({ key: "topfix" })[0] || {}).what || "";
  check("(E1) ⭐ an ended job ruling still counts as ruled (x 0, cobi) and reads done in, never waiting on",
    tDone && tDone.x === 0 && tDone.cobi === true && /done in #9001/.test(tDone.cobiLine) && !/waiting on #9001/.test(tDone.cobiLine)
    && /done in #9001$/.test(actDone), tDone && [tDone.x, tDone.cobiLine, actDone]);
  pDone.w.close();

  /* (N1) nosubj: Sam's filing of Dec 7 (the committed entry), removed, and a worklist title it does not name. */
  const nsReal = real("nosubj");
  const titles = WORK.items.map((x) => x.title);
  /* S788: the worklist is live data. The CER procedures run of Dec 9 (a3dc2a3d) added three construction credentials
     the Dec 7 filing does not name, and main went red on a check that pinned the filing to every title. The rule is
     the one N1's last check tests: a title the filing does not name brings nosubj back to Sam's list (C1 checks it
     on the committed files). */
  check("(N1) the committed nosubj filing is one entry with its titles", nsReal.length === 1 && Array.isArray(nsReal[0].titles)
    && nsReal[0].titles.length > 0, nsReal.map((e) => e.titles && e.titles.length));
  const pN = await B.loadPage({ files: files(NS_OPEN, null, NSFIX()) });
  const nY = job(pN.F, pN.M, "nosubj");
  check("(N1) ⭐ nosubj with a filing that names every worklist title: x 0, cobi, its line waits on the filing's pull request",
    nY && nY.x === 0 && nY.cobi === true && nY.n === NS_OPEN[0].titles.length && nY.cobiLine.indexOf("waiting on " + NS_OPEN[0].applies_in) > 0, nY && [nY.x, nY.cobi, nY.cobiLine]);
  check("(N1) nosubj's metric still counts the credentials left, and names the filing", nY && nY.n === n0.n && /you picked a subject for, waiting on /.test(nY.metric), nY && nY.metric);
  pN.w.close();
  const pN2 = await B.loadPage({ files: files(NS_OPEN, null, NSFIX(["Sample Credential No Filing Names"])) });
  const nNew = job(pN2.F, pN2.M, "nosubj");
  check("(N1) a worklist title the filing does not name brings nosubj back to Sam's list (x >= 1)",
    nNew && nNew.x >= 1 && nNew.cobi === false && /Sample Credential No Filing Names/.test(nNew.first), nNew && [nNew.x, nNew.cobi, nNew.first]);
  pN2.w.close();

  /* (S1) signin: one entry per sign-in college, then one removed, then a fourth college. */
  const siReal = SI_ENTRIES;
  const pS = await B.loadPage({ files: files(siReal, null, SIFIX()) });
  const sY = job(pS.F, pS.M, "signin");
  check("(S1) ⭐ signin with an entry for each college: x 0, cobi, its line says what each waits on",
    sY && sY.x === 0 && sY.cobi === true && siReal.every((e) => sY.cobiLine.indexOf(e.applies_in) > 0), sY && [sY.x, sY.cobi, sY.cobiLine]);
  pS.w.close();
  const pS1 = await B.loadPage({ files: files(siReal.slice(1), null, SIFIX()) });
  const sLess = job(pS1.F, pS1.M, "signin");
  check("(S1) one sign-in college's entry removed brings signin back with x 1", sLess && sLess.x === 1 && sLess.cobi === false, sLess && [sLess.x, sLess.cobi]);
  pS1.w.close();
  const pS2 = await B.loadPage({ files: files(siReal, null, SIFIX(["Sample Community College"])) });
  const sMore = job(pS2.F, pS2.M, "signin");
  check("(S1) a fourth sign-in college with no entry brings signin back with x 1, and it is the one named first",
    sMore && sMore.x === 1 && sMore.cobi === false && /^Sample Community College/.test(sMore.first), sMore && [sMore.x, sMore.cobi, sMore.first]);
  pS2.w.close();

  /* (C1, D1) the committed files as they stand. */
  const now = await B.build({ now: "2026-12-07T00:00:00Z", head: "0123456789abcdef0123456789abcdef01234567" });
  const by = (id) => now.items.find((x) => x.id === id);
  /* nosubj leaves the list when nothing is left to count (no-subject count 0) or its ruling has ended; otherwise it
     must sit under cobi like the others. */
  const nsGone = NOSUBJ_N === 0 || (real("nosubj").length > 0 && real("nosubj").every((e) => e.done_at));
  /* Worklist titles the filing does not name (S788): while any is left, nosubj is Sam's again, never under cobi. */
  const nsNamed = [].concat(...real("nosubj").map((e) => e.titles || []));
  const nsUnnamed = WORK.items.map((w) => w.title).filter((t) => nsNamed.indexOf(t) < 0);
  if (nsUnnamed.length) {
    const x = by("nosubj");
    check("(C1) ⭐ worklist titles the filing does not name put nosubj on Sam's list (" + nsUnnamed.length + ")",
      x && x.list === "sam", x ? [x.list, nsUnnamed] : [x, nsUnnamed]);
  }
  /* Sign-in colleges with no entry (2026-12-14): the course outline census moves the sign-in set (run 49204036771 added
     Victor Valley College's CurrIQunet), and a college with no entry is Sam's to rule, so signin is on his list then,
     never under cobi. The page keys an entry "JOB:signin|<college>" (jobRuling in commons_front.js). */
  const siBlocked = (DATA.cor_needed.groups.find((g) => g.id === "blocked") || {}).colleges || [];
  const siUnruled = siBlocked.filter((c) => c.access === "sign_in").map((c) => c.college)
    .filter((c) => !JOBR.some((e) => e.job === "signin" && e.item_key === "JOB:signin|" + c));
  if (siUnruled.length) {
    const x = by("signin");
    check("(C1) ⭐ sign-in colleges with no entry put signin on Sam's list (" + siUnruled.length + ")",
      x && x.list === "sam", x ? [x.list, siUnruled] : [x, siUnruled]);
  }
  ["topfix", "nosubj", "signin"].filter((id) => (id !== "nosubj" || !nsUnnamed.length) && (id !== "signin" || !siUnruled.length)).forEach((id) => {
    const x = by(id);
    const absentOk = id === "nosubj" && !x && nsGone;
    /* A college he asked for access holds its sign-in job; the rest is COBI's. */
    const asked = id === "signin" && siBlocked.some((c) => c.access === "sign_in" && JOBR.some((e) => e.request && e.item_key === "JOB:signin|" + c.college));
    check("(C1) ⭐ by the committed rulings " + id + " waits on " + (asked ? "the college" : "COBI") + ", at its own place, with Sam's act" + (id === "nosubj" ? " (or is off at count 0 or an ended ruling)" : ""),
      absentOk || (x && x.list === "cobi" && x.waits_on === (asked ? "college" : "cobi") && placed(now, x) && x.sam_acted.length > 0), x ? [x.list, x.waits_on, x.list_n, x.sam_acted.length] : [x, NOSUBJ_N, nsGone]);
  });
  const round = PR.round || { items: [] };
  const unruled = round.items.filter((k) => !JOBR.some((e) => e.item_key === "JOB:programs|" + round.key + "|" + k));
  /* With the committed target met the page lists no programs job; the rulings checks below run on PRL, the same
     files with programs left, so they hold on every run. */
  const pgMet = await B.loadPage({});
  const metNow = !(pgMet.w.CPL_PROGRAM_RECORDS.compute(PR).left > 0);
  check("(C1) the committed files list the programs job exactly while programs are left (" + (metNow ? "target met" : "programs left") + ")",
    !!job(pgMet.F, pgMet.M, "programs") === !metNow && !!by("programs") === !metNow, [metNow, !!by("programs")]);
  pgMet.w.close();
  const leftFiles = { "kb/status/program-requirements.json": PRL };
  const nowL = metNow ? await B.build({ now: "2026-12-07T00:00:00Z", head: "0123456789abcdef0123456789abcdef01234567", files: leftFiles }) : now;
  const pg = nowL.items.find((x) => x.id === "programs"), pgPage = await B.loadPage({ files: leftFiles });
  const pgJob = job(pgPage.F, pgPage.M, "programs");
  check("(C1) ⭐ programs' x is the count of round items with no entry, and it is on Sam's list only while one is unruled",
    round.key && pgJob && pgJob.x === unruled.length && pg && (pg.list === "sam") === (unruled.length > 0), pgJob && [round.key, pgJob.x, unruled, pg && pg.list]);
  check("(C1) ⭐ every committed round item is ruled (item 4 waits on its hunt row): programs x 0, under cobi",
    pgJob && pgJob.x === 0 && unruled.length === 0 && pg && pg.list === "cobi", pgJob && [pgJob.x, unruled, pg && pg.list]);
  check("(C1) every committed job ruling names its date, who, source, applies_in, and his words or what he did",
    JOBR.length > 0 && JOBR.every((e) => /^\d{4}-\d{2}-\d{2}$/.test(e.date) && e.who && e.source && e.applies_in && (e.words || e.what)),
    JOBR.filter((e) => !(e.date && e.who && e.source && e.applies_in && (e.words || e.what))).map((e) => e.item_key));

  /* (D1) one date style. */
  check("(D1) ⭐ actDay reads Mon D, YYYY", pgPage.F.actDay("2026-12-03") === "Dec 3, 2026" && pgPage.F.actDay("2026-11-09T15:01:58Z") === "Nov 9, 2026",
    pgPage.F.actDay("2026-12-03"));
  const builtText = JSON.stringify(now.items.map((x) => [x.metric, x.prompt, x.sweep_prompt, x.sam_acted.map((a) => a.what)]));
  const hit = builtText.match(MDYY);
  check("(D1) ⭐ no M-D-YY date is left in the built list's metrics, prompts and acts", !hit, hit && builtText.slice(Math.max(0, hit.index - 60), hit.index + 20));
  check("(D1) every act keeps its ISO date", now.items.every((x) => x.sam_acted.every((a) => /^\d{4}-\d{2}-\d{2}/.test(a.date))), now.items.filter((x) => x.sam_acted.some((a) => !/^\d{4}/.test(String(a.date)))).map((x) => x.id));
  pgPage.w.close();

  /* The misfiled courses' own filed rulings: a ruled course leaves the count. The page once could stop reading the file with no test the wiser
     (a deliberate break, 2026-12-26). */
  const MF = "kb/reference/misfile_rulings.json", filed = JSON.parse(fs.readFileSync(MF, "utf8")), heldRows = JSON.parse(fs.readFileSync("kb/reference/misfile_held.json", "utf8")).rows;
  const openWith = async (rulings) => {
    const d = await B.build({ now: "2026-12-26T00:00:00Z", head: "0123456789abcdef0123456789abcdef01234567", files: { [MF]: Object.assign({}, filed, { rulings }) } });
    return Number(((/^([\d,]+) courses? to rule on/.exec((d.items.filter((x) => x.id === "misfile")[0] || {}).metric || "") || [])[1] || "").replace(/,/g, ""));
  };
  const some = filed.rulings.slice(3), ruledIds = new Set(some.map((r) => r.mid)), want = heldRows.filter((x) => !ruledIds.has(x.mid)).length;
  const none = await openWith([]), left = await openWith(some);
  check("(misfile) \u2b50 a course with a filed ruling leaves the job's count", none === heldRows.length && left === want && want < none, [none, heldRows.length, left, want]);

  let fail = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "\n     " + JSON.stringify(why))); if (!ok) fail++; });
  console.log(results.length - fail + "/" + results.length + " passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
