// The foldretire job's ruling overlay (the Courses bot's fold-jobs spec, 2026-12-06, pull request 1; item 6 of COBIx's
// seven-PR Commons note): Sam's retire-or-keep rulings on the M-IDs the C-ID pattern folds emptied,
// kb/reference/foldretire_rulings.json, with any newer kb_curation save (field cid_pattern_fold_retire, item key
// _CID_FOLD_RETIRE::<mid>) read live on top. A ruled M-ID leaves the count, the way a doubt ruling does.
//
// WHAT THIS GUARDS (each line names the mutation that turns it red), with no network read and fixtures built from the
// committed kb/reference/cid_pattern_folds.json:
//   (1) ⭐ the committed (empty) file leaves n at the emptied count (85), sam_acted empty, the prompt in the unruled
//       template, and live_overlay named. Red when an empty file moves the job, or LIVE_OVERLAY loses the entry;
//   (2) ⭐ one retire on AGAS M1090: n 84, the tail "Acted on 1 more: AGAS M1090 Dec 6, 2026", Start with moves past it,
//       the act "ruled AGAS M1090 to retire", and the prompt opens with Sam's acts. Red when a ruling does not leave the count;
//   (3) a keep also drops n and reads "kept <mid> (why it stays)";
//   (4) a ruling on an M-ID no longer emptied is an act and moves no figure;
//   (5) every emptied M-ID ruled: the job stays at n 0 with the acts until the fold file is rebuilt;
//   (6) ⭐ a live row with a later date wins over the file for that M-ID, and an earlier one does not;
//   (7) an unsure or a skip is not a ruling and drops nothing;
//   (8) the fold file's inventory is untouched: foldsOf's emptied list keeps all 85.
// Run from repo root: node tests/foldretire_rulings.test.js
const fs = require("fs");
const B = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const FOLDS = J("tests/fixtures/cid_pattern_folds_before_rulings.json");
/* The state before the rulings of 2026-12-26 were filed (S880): every check below starts from it, so a ruling on file never moves a count here. */
const BEFORE = { "kb/reference/cid_pattern_folds.json": FOLDS, "kb/reference/foldlook_rulings.json": { rulings: [] }, "kb/reference/foldretire_rulings.json": { rulings: [] } };
const build = (o) => B.build(Object.assign({}, o, { files: Object.assign({}, BEFORE, (o || {}).files) }));

const FILE = J("kb/reference/foldretire_rulings.json");
const EMPTIED = FOLDS.emptied_mids;
const row = (mid, ruling, at, words) => ({ mid: mid, title: (EMPTIED.find((x) => x.mid === mid) || {}).title || "", ruling: ruling,
  date: at.slice(0, 10), at: at, who: "Sam", words: words || "", source: "test fixture" });
const AT = "2026-12-06T09:00:00-08:00";
/* The first three open M-IDs, from the file: a refresh renumbers them. */
const START = (ruled) => "\nStart with: " + EMPTIED.filter((x) => ruled.indexOf(x.mid) < 0).slice(0, 3).map((x) => x.mid + " " + x.title).join("; ") + ".\n";

(async function () {
  check("(0) every ruling on file retires or keeps a named M-ID, with its day", FILE.rulings.length >= 84 && FILE.rulings.every((r) => /^(retire|keep)$/.test(r.ruling) && /^[A-Z]{3,4} M\d+$/.test(r.mid) && /^\d{4}-\d\d-\d\d$/.test(r.date)) && /re-mint playbook/.test(FILE._what) && /not a per-M-ID/.test(FILE._what));

  /* The live files: an M-ID ruled is out of the count, and waits for the next re-mint with the others. */
  const now = await B.build({ now: "2026-12-06T00:00:00Z", head: null }), LIVE = J("kb/reference/cid_pattern_folds.json"), card = now.items.find((x) => x.id === "foldretire");
  check("(0) ⭐ the live card counts only the M-IDs still open, and every ruled one is on the waiting list", (card ? card.n === LIVE.emptied_mids.length && card.sam_acted.length === FILE.rulings.length : !LIVE.emptied_mids.length)
    && FILE.rulings.every((r) => JSON.stringify(LIVE.ruled_mids).indexOf('"' + r.mid + '"') >= 0), card && [card.n, LIVE.emptied_mids.length, card.sam_acted.length]);

  /* ── (1) the files before any ruling ── */
  const doc = await build({ now: "2026-12-06T00:00:00Z", head: null });
  const it1 = doc.items.find((x) => x.id === "foldretire");
  check("(1) ⭐ an empty rulings file leaves n at 85 and sam_acted empty", it1 && it1.n === EMPTIED.length && EMPTIED.length === 85 && it1.sam_acted.length === 0
    && it1.metric === "85 M-IDs with no member left, to retire", it1 && [it1.n, it1.metric, it1.sam_acted.length]);
  check("(1) the prompt stays in the unruled template and names the rulings file", it1 && it1.prompt.indexOf(START([])) >= 0
    && /less each M-ID ruled in kb\/reference\/foldretire_rulings\.json; a ruling saved since is not in this count\./.test(it1.prompt) && !/Acted on this/.test(it1.prompt), it1 && it1.prompt);
  check("(1) live_overlay names the overlay; needsSam unchanged", it1 && it1.live_overlay === B.LIVE_OVERLAY.foldretire && /cid_pattern_fold_retire/.test(it1.live_overlay) && it1.needs_sam.ruling === true);

  /* ── (2) one retire, through the committed-file path the builder reads ── */
  const RET = { rulings: [row("AGAS M1090", "retire", AT, "Sam retired it.")] };
  const doc2 = await build({ files: { "kb/reference/foldretire_rulings.json": RET }, now: "2026-12-06T00:00:00Z", head: null });
  const it2 = doc2.items.find((x) => x.id === "foldretire");
  check("(2) ⭐ one retire on AGAS M1090: n 84 and the tail Acted on 1 more", it2 && it2.n === 84
    && it2.metric === "84 M-IDs with no member left, to retire; acted on 1 more: AGAS M1090 Dec 6, 2026", it2 && it2.metric);
  check("(2) ⭐ Start with no longer names AGAS M1090", it2 && START([]).indexOf("AGAS M1090") > 0 && it2.prompt.indexOf(START(["AGAS M1090"])) >= 0, it2 && it2.prompt);
  check("(2) ⭐ the act reads ruled AGAS M1090 to retire (a ruling retires nothing by itself) and the prompt opens with it", it2 && it2.sam_acted.length === 1 && it2.sam_acted[0].what === "ruled AGAS M1090 to retire"
    && /\nActed on this Dec 6, 2026: ruled AGAS M1090 to retire\.\n/.test(it2.prompt), it2 && it2.sam_acted);

  /* ── unit cases on one page ── */
  const page = await B.loadPage({ files: BEFORE });
  const F = page.F, M = page.M, FR = F.foldretire, J0 = FR.FOLDRETIRE;
  const job = () => F.jobItems(M, F.needsModel(M), {}).find((it) => it.key === "foldretire");
  const use = (rows) => { const D = FR.merge(J0, rows); M.foldretire = D; J0.data = D; return D; };

  use([row("AGPS M1029", "keep", AT, "It still names a course Butte College teaches.")]);
  const k = job();
  check("(3) a keep drops n and reads kept <mid> (why it stays)", k.n === 84 && F.jobActs({ key: "foldretire" })[0].what === "kept AGPS M1029 (it still names a course Butte College teaches)", [k.n, F.jobActs({ key: "foldretire" })]);

  use([row("KINE M9999", "retire", AT)]);
  const o = job();
  check("(4) a ruling on an M-ID no longer emptied is an act and moves no figure", o.n === 85 && !/acted on/i.test(o.metric)
    && F.jobActs({ key: "foldretire" }).some((a) => a.what === "ruled KINE M9999 to retire"), [o.n, o.metric]);

  use(EMPTIED.map((x) => row(x.mid, "retire", AT)));
  const all = job();
  check("(5) every emptied M-ID ruled: the job stays at n 0 with the acts", all && all.n === 0 && /^0 M-IDs with no member left, to retire; acted on 85 more: /.test(all.metric)
    && F.jobActs({ key: "foldretire" }).length === 85 && /^No M-ID left to rule on/.test(all.first), all && [all.n, all.first]);

  /* (6) a save beside the file: a later one wins, an earlier one does not (a round reads the saves live, tests/commons_job_round.test.js) */
  const at6 = (mid, ruling, at) => Object.assign(row(mid, ruling, at), { live: true });
  const L = FR.merge(J0, [row("AGAS M1090", "retire", AT), row("AGPS M1029", "retire", AT), Object.assign(at6("AGAS M1090", "keep", "2026-12-06T19:00:00Z"), { words: "It carries a sequence." }), at6("AGPS M1029", "unsure", "2026-12-06T10:00:00Z"),
    at6("AGPS M1115", "retire", "2026-12-06T20:00:00Z")]);
  M.foldretire = J0.data = L;
  const lv = job(), acts = F.jobActs({ key: "foldretire" });
  check("(6) ⭐ a later live keep wins over the file's retire for AGAS M1090", L.by["AGAS M1090"].ruling === "keep" && acts.some((a) => a.what === "kept AGAS M1090 (it carries a sequence)"), acts);
  check("(6) ⭐ an earlier live unsure does not undo the file's retire on AGPS M1029", L.by["AGPS M1029"].ruling === "retire", L.by["AGPS M1029"]);
  check("(6) a live retire on AGPS M1115 counts: n 82", lv.n === 82, lv.n);

  /* (7) unsure and skip */
  use([row("AGAS M1090", "unsure", AT), row("AGPS M1029", "skip", AT)]);
  const u = job();
  check("(7) an unsure or a skip drops nothing and is no act", u.n === 85 && F.jobActs({ key: "foldretire" }).length === 0, u.n);
  const later = FR.merge(J0, [row("AGAS M1090", "retire", AT), Object.assign(row("AGAS M1090", "unsure", "2026-12-06T10:00:00-08:00"), { live: true })]);
  check("(7) a later unsure stands for its M-ID, so it is open again", later.by["AGAS M1090"].ruling === "unsure");

  /* (8) the inventory */
  check("(8) foldsOf's emptied list keeps all 85", F.foldsOf(FOLDS).emptied.length === 85 && M.folds.emptied.length === 85);

  page.w.close();
  let fail = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "\n     " + JSON.stringify(why))); if (!ok) fail++; });
  console.log(results.length - fail + "/" + results.length + " passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
