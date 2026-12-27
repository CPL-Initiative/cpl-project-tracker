// The foldlook job's ruling overlay (the Courses bot's fold-jobs spec, 2026-12-06, pull request 2; item 7 of COBIx's
// seven-PR Commons note): Sam's fold-or-keep rulings on the flagged C-ID pattern folds,
// kb/reference/foldlook_rulings.json, with any newer kb_curation save (field cid_pattern_fold_look, item key
// _CID_FOLD_LOOK::<college>|<course>|<from_mid>|<target>) read live on top. A ruled course leaves the count.
//
// WHAT THIS GUARDS (each line names the mutation that turns it red), with no network read and fixtures built from the
// committed kb/reference/cid_pattern_folds.json:
//   (1) ⭐ the committed (empty) file leaves n at every flagged course, sam_acted empty, Start with at Santa Ana College ART 233, and
//       live_overlay named. Red when an empty file moves the job, or LIVE_OVERLAY loses the entry;
//   (2) ⭐ one fold on Santa Ana College ART 233: n drops by one, the tail "Acted on 1 more", Start with no longer leads with
//       it, and the act "folded Santa Ana College ART 233 into ARTS 205". Red when a ruling does not leave the count;
//   (3) a keep also drops n and reads "kept <college> <course> in <M-ID>";
//   (4) ⭐ a ruling keyed only by the duplicated control number CCC000632414 applies to neither MUS 080C; naming the
//       college applies it to that one only. Red when the key falls back to the control number;
//   (5) ⭐ the null-control SOC 141H row is ruled by college, course, from_mid and target;
//   (6) ⭐ a live row with a later date wins over the file, and an earlier one does not;
//   (7) every flagged course ruled: the job stays at n 0 with the acts until the fold file is rebuilt;
//   (8) an unsure or a skip drops nothing;
//   (9) no line calls a fold an approval, with or without a ruling (the guard of tests/cid_pattern_folds.test.js (4)).
// Run from repo root: node tests/foldlook_rulings.test.js
const fs = require("fs");
const B = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const FOLDS = J("tests/fixtures/cid_pattern_folds_before_rulings.json");
/* The state before the rulings of 2026-12-26 were filed (S880): every check below starts from it, so a ruling on file never moves a count here. */
const BEFORE = { "kb/reference/cid_pattern_folds.json": FOLDS, "kb/reference/foldlook_rulings.json": { rulings: [] }, "kb/reference/foldretire_rulings.json": { rulings: [] } };
const build = (o) => B.build(Object.assign({}, o, { files: Object.assign({}, BEFORE, (o || {}).files) }));

const FILE = J("kb/reference/foldlook_rulings.json");
const FLAG = FOLDS.flagged_for_review, N = FLAG.length;   /* the counts come from the file: a refresh or a ruling moves them */
const AT = "2026-12-06T09:00:00-08:00";
const find = (college, course) => FLAG.find((x) => x.college === college && x.course === course);
const row = (x, ruling, at, extra) => Object.assign({ college: x.college, course: x.course, title: x.title, from_mid: x.from_mid, target: x.target,
  control_number: x.control_number, ruling: ruling, date: at.slice(0, 10), at: at, who: "Sam", words: "", source: "test fixture" }, extra || {});
const ART = find("Santa Ana College", "ART 233"), SOC = find("San Bernardino Valley College", "SOC 141H");
/* COCI lists CCC000632414 at two colleges. The members file keeps one, so the refresh (S879) left the Citrus College row out; it is put back here. */
const MUS = FLAG.filter((x) => x.control_number === "CCC000632414");
MUS.push(Object.assign({}, MUS[0], { college: "Citrus College" }));

(async function () {
  check("(0) every ruling on file is a fold or a keep of a named course, with its day; the fixture rows exist", FILE.rulings.length >= 232 && FILE.rulings.every((r) => /^(fold|keep)$/.test(r.ruling) && r.college && r.course && r.target && /^\d{4}-\d\d-\d\d$/.test(r.date)) && /not a C-ID approval/.test(FILE._what)
    && ART && SOC && SOC.control_number == null && MUS.length === 2 && MUS[0].college !== MUS[1].college, [!!ART, SOC && SOC.control_number, MUS.length]);

  /* The live files: a course ruled is out of the count, and the count is the file's own. */
  const now = await B.build({ now: "2026-12-06T00:00:00Z", head: null }), open = J("kb/reference/cid_pattern_folds.json").flagged_for_review;
  const card = now.items.find((x) => x.id === "foldlook"), done = new Set(FILE.rulings.map((r) => r.college + "|" + r.course + "|" + r.target));
  check("(0) ⭐ the live card counts only the courses still open, and none of them is ruled", card ? card.n === open.length && card.sam_acted.length === FILE.rulings.length && !open.some((x) => done.has(x.college + "|" + x.course + "|" + x.target)) : !open.length, card && [card.n, open.length, card.sam_acted.length]);

  /* ── (1) the files before any ruling ── */
  const doc = await build({ now: "2026-12-06T00:00:00Z", head: null });
  const it1 = doc.items.find((x) => x.id === "foldlook");
  check("(1) ⭐ an empty rulings file leaves n at every flagged course and sam_acted empty", it1 && it1.n === N && it1.metric === N + " courses to fold or keep" && it1.sam_acted.length === 0, it1 && [it1.n, it1.metric]);
  check("(1) Start with still begins with Santa Ana College ART 233; the count names the rulings file", it1 && /\nStart with: Santa Ana College ART 233 Advanced Drawing to ARTS 205 \(level word differs/.test(it1.prompt)
    && /less each course ruled in kb\/reference\/foldlook_rulings\.json; a ruling saved since is not in this count\./.test(it1.prompt) && !/Acted on this/.test(it1.prompt), it1 && it1.prompt);
  check("(1) live_overlay names the overlay; needsSam unchanged", it1 && it1.live_overlay === B.LIVE_OVERLAY.foldlook && /cid_pattern_fold_look/.test(it1.live_overlay) && it1.needs_sam.ruling === true);

  /* ── (2) one fold, through the committed-file path the builder reads ── */
  const doc2 = await build({ files: { "kb/reference/foldlook_rulings.json": { rulings: [row(ART, "fold", AT)] } }, now: "2026-12-06T00:00:00Z", head: null });
  const it2 = doc2.items.find((x) => x.id === "foldlook");
  check("(2) ⭐ one fold on Santa Ana College ART 233: n drops by one and the tail Acted on 1 more", it2 && it2.n === N - 1
    && it2.metric === (N - 1) + " courses to fold or keep; acted on 1 more: Santa Ana College ART 233 Dec 6, 2026", it2 && it2.metric);
  check("(2) ⭐ Start with no longer leads with it, and still names three real courses", it2 && /\nStart with: Butte College ART 18 Painting II to ARTS 210 /.test(it2.prompt)
    && !/Start with: Santa Ana College ART 233/.test(it2.prompt) && /; San Bernardino Valley College SOC 110H Social Problems - Honors to SOCI 115 \(Honors variant\); Fresno City College ART 27 /.test(it2.prompt), it2 && /\nStart with: [^\n]*/.exec(it2.prompt)[0]);
  check("(2) ⭐ the act reads folded Santa Ana College ART 233 into ARTS 205, and the prompt opens with it", it2 && it2.sam_acted.length === 1
    && it2.sam_acted[0].what === "folded Santa Ana College ART 233 into ARTS 205" && /\nActed on this Dec 6, 2026: folded Santa Ana College ART 233 into ARTS 205\.\n/.test(it2.prompt), it2 && it2.sam_acted);

  /* ── unit cases on one page ── */
  const page = await B.loadPage({ files: BEFORE });
  const F = page.F, M = page.M, FL = F.foldlook, J0 = FL.FOLDLOOK;
  const job = () => F.jobItems(M, F.needsModel(M), {}).find((it) => it.key === "foldlook");
  const use = (rows) => { const D = FL.merge(J0, rows); M.foldlook = D; J0.data = D; return D; };
  const acts = () => F.jobActs({ key: "foldlook" });

  const BUT = find("Butte College", "ART 18");
  use([row(BUT, "keep", AT)]);
  check("(3) a keep drops n and reads kept <college> <course> in <M-ID>", job().n === N - 1 && acts()[0].what === "kept Butte College ART 18 in " + BUT.from_mid, [job().n, acts()]);

  use([{ control_number: "CCC000632414", ruling: "fold", date: "2026-12-06", at: AT, who: "Sam" }]);
  check("(4) ⭐ a ruling keyed only by CCC000632414 applies to neither MUS 080C", job().n === N && acts().length === 0, [job().n, acts()]);
  M.folds.flagged.push(MUS[1]);
  use([row(MUS[0], "fold", AT)]);
  const sp = FL.split(M.folds, M.foldlook), withBoth = job().n;
  M.folds.flagged.pop();
  check("(4) naming the college rules that one MUS 080C only", withBoth === N && sp.ruled.length === 1 && sp.ruled[0].row.college === MUS[0].college
    && sp.open.some((x) => x.college === MUS[1].college && x.course === "MUS 080C"), sp.ruled.map((x) => x.key));

  use([row(SOC, "keep", AT, { control_number: null })]);
  check("(5) ⭐ the null-control SOC 141H row is ruled by college, course, from_mid and target", job().n === N - 1
    && FL.key(SOC) === "San Bernardino Valley College|SOC 141H|ETHS M1204|SOCI 150" && acts()[0].what === "kept San Bernardino Valley College SOC 141H in ETHS M1204", acts());

  /* (6) a save beside the file: the later one stands (a round reads the saves live, tests/commons_job_round.test.js) */
  const lv = (x, ruling, at) => Object.assign(row(x, ruling, at), { live: true });
  const L = FL.merge(J0, [row(ART, "fold", AT), row(BUT, "fold", AT), lv(ART, "keep", "2026-12-06T19:00:00Z"), lv(BUT, "unsure", "2026-12-06T10:00:00Z"), lv(SOC, "fold", "2026-12-06T20:00:00Z")]);
  M.foldlook = J0.data = L;
  check("(6) ⭐ a later live keep wins over the file's fold for Santa Ana College ART 233", L.by[FL.key(ART)].ruling === "keep"
    && acts().some((a) => a.what === "kept Santa Ana College ART 233 in " + ART.from_mid), acts());
  check("(6) ⭐ an earlier live unsure does not undo the file's fold on Butte College ART 18", L.by[FL.key(BUT)].ruling === "fold");
  check("(6) a live fold on SOC 141H counts: n drops by three", job().n === N - 3, job().n);

  use(FLAG.map((x) => row(x, "fold", AT)));
  const all = job();
  check("(7) every flagged course ruled: the job stays at n 0 with the acts", all && all.n === 0 && all.metric.indexOf("0 courses to fold or keep; acted on " + N + " more: ") === 0
    && acts().length === N && /^No course left to rule on/.test(all.first), all && [all.n, all.first]);

  use([row(ART, "unsure", AT), row(BUT, "skip", AT)]);
  check("(8) an unsure or a skip drops nothing and is no act", job().n === N && acts().length === 0, job().n);

  const j = job();
  use([row(ART, "fold", AT)]);
  const j9 = job();
  check("(9) no job words call a folded course C-ID approved, with or without a ruling", [j, j9].every((x) => !/(?<!not )C-ID approved/i.test(x.name + x.metric + x.rule + x.holds + x.first)), j9.metric);
  check("(9) foldsOf's flagged list keeps every row", M.folds.flagged.length === N);

  page.w.close();
  let fail = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "\n     " + JSON.stringify(why))); if (!ok) fail++; });
  console.log(results.length - fail + "/" + results.length + " passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
