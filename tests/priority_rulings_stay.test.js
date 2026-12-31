// A ruling stays ruled (Sam, Dec 31, 2026: "Fix the rebuild itself, not just Pasadena. A ruling Sam already made must stay ruled
// when its hunt row closes, and an item comes back to Sam only with a new question. Add a test that fails if any item Sam has
// already ruled on shows as awaiting his call"; "Only use 'needs a person' when a job truly waits on Sam"; "Put Pasadena City
// back under 'waiting on the college.' Sam requested access Dec 7 and an export Dec 9").
//
// What happened: on Dec 19 a rebuild wrote Pasadena City College's hunt row under another kind for one build, the closing script
// read the missing key as a closed row and ended both requests, and the page counted only requests that had not ended.
//
// WHAT THIS GUARDS, over the committed files and over made-up ones:
//   (A) ⭐ no item a job says it awaits has an answer on record: each record file is read here on its own, by the question it answers;
//   (Q) ⭐ a job needs a person only with an open question and at least one item under it; the rest wait on a college or on COBI;
//   (P) ⭐ Pasadena City College waits on the college, with both dates;
//   (B) ⭐ an ended entry (a closed hunt row) keeps its ruling; the same question in other words does not bring it back; a new
//       question does, and its answer sends it away again;
//   (R) ⭐ for every record, an answer filed for each open item takes the job off the person's list, whatever job asked.
// Run from repo root: node tests/priority_rulings_stay.test.js
const fs = require("fs"), { execFileSync } = require("child_process");
const B = require("../scripts/build_priority_items.js"), WORDS = require("../commons_jobs.js");
const results = [];
function check(n, c, why) { results.push([n, !!c, why]); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const P = { waiting: "kb/reference/rulings_waiting.json", misfile: "kb/reference/misfile_rulings.json", nosubj: "kb/reference/nosubj_subject_rulings.json", look: "kb/reference/foldlook_rulings.json",
  retire: "kb/reference/foldretire_rulings.json", cor: "kb/reference/cor_source_rulings.json", saves: "kb/coci_curation.json", codes: "kb/status/subject_decisions.json", live: "kb/status/commons_data.json" };
const REAL = Object.keys(P).reduce((o, k) => { o[P[k]] = J(P[k]); return o; }, {});
const copy = (x) => JSON.parse(JSON.stringify(x));
const PCC = "Pasadena City College";
const low = (s) => String(s || "").toLowerCase().trim();

/* An M-ID on record may be an old one: resolve it through the one alias chain before it is compared (CLAUDE.md rule 7). */
function resolved(ids) {
  return JSON.parse(execFileSync("python3", ["-c", "import sys,json;sys.path.insert(0,'kb');import alias_chain as A;m=A.load_maps(A.ALIAS_MAPS);print(json.dumps({i:A.resolve_id(i,m) for i in json.load(sys.stdin)}))"], { input: JSON.stringify(ids), encoding: "utf8", maxBuffer: 1 << 26 }));
}

/* The items a question has an answer for, read from its record files alone: { has(key), n }. */
function answered(files) {
  const f = (k) => files[P[k]] || REAL[P[k]], W = f("waiting").rulings.filter((e) => e.field === "job_ruling"), slug = {};
  f("live").colleges.forEach((c) => { slug[c.name] = c.slug; });
  const jobs = (job, more) => new Set(W.filter((e) => e.job === job && (!more || more(e))).map((e) => e.item_key.slice(("JOB:" + job + "|").length)));
  const mids = f("misfile").rulings.map((r) => r.mid), at = resolved(mids), S = f("saves"), cur = S.curations, bulk = S._bulk_confirms;
  const subject = new Set(mids.concat(mids.map((m) => at[m])));
  const union = (...L) => new Set([].concat(...L.map((s) => Array.from(s))));
  const code = new Set(f("codes").decisions.filter((d) => d.band === "credit" && (d.common_code || d.not_a_subject)).map((d) => d.college + "|" + low(d.code)));
  const set = (s) => ({ n: s.size, has: (k) => s.has(k) });
  return {
    ask_for_outlines: set(union(jobs("cor"), jobs("signin", (e) => e.request), new Set(f("cor").rulings.map((r) => r.college)))),
    ask_for_access: set(jobs("signin")), run_fix: set(jobs("topfix")), round_item: set(jobs("programs")), remint_go: set(jobs("remint")),
    hand_over_term_files: { n: jobs("terms").size, has: () => jobs("terms").size > 0 },
    common_subject: { n: subject.size, has: (k) => { const c = cur[k] || {}; return subject.has(k) || !!(c.discipline || c.merge_into || c.ruling || bulk[k]); } },
    credential_subject: (() => { const s = new Set(f("nosubj").rulings.map((r) => low(r.title)).concat(...W.filter((e) => e.job === "nosubj").map((e) => (e.titles || []).map(low)))); return { n: s.size, has: (k) => s.has(low(k)) }; })(),
    fold_or_keep: set(new Set(f("look").rulings.map((r) => r.college + "|" + r.course))), retire: set(new Set(f("retire").rulings.map((r) => r.mid))),
    local_code_subject: { n: code.size, has: (k) => { const at = k.indexOf("|"); return code.has(slug[k.slice(0, at)] + "|" + low(k.slice(at + 1))); } }
  };
}
/* Every item a job still asks a person about that has an answer on record already. */
function askedTwice(raw, files) {
  const A = answered(files || {}), again = [];
  raw.forEach((it) => { if (!it.awaits || !A[it.awaits.question]) return; it.awaits.keys.forEach((k) => { if (A[it.awaits.question].has(k)) again.push(it.key + ": " + k); }); });
  return again;
}
async function read(files) {
  const r = await B.jobs({ files: files || {} }), by = {};
  r.raw.forEach((it) => { by[it.key] = it; });
  const share = (id, who) => { const p = by[id] && by[id].parts.filter((x) => x.who === who)[0]; return p ? p.names || [] : []; };
  r.w.close();
  return { raw: r.raw, by, share };
}

(async function () {
  /* ── (A) and (Q) over the committed files ── */
  const now = await read(), A = answered({});
  check("(A) every record has answers to compare with", ["ask_for_outlines", "ask_for_access", "run_fix", "round_item", "hand_over_term_files", "common_subject", "credential_subject", "fold_or_keep", "retire", "local_code_subject"].every((q) => A[q].n > 0), Object.keys(A).map((q) => q + " " + A[q].n));
  check("(A) ⭐ no item that has an answer on record waits on a person", askedTwice(now.raw).length === 0, askedTwice(now.raw).slice(0, 12));
  const person = now.raw.filter((it) => it.waits === "person");
  check("(Q) the list still holds jobs that need a person", person.length > 0, now.raw.map((it) => it.key + ":" + it.waits));
  /* The held exhibit titles sit in their own review file, which drops a title once it is saved. */
  const named = (it) => it.awaits && it.awaits.question && (it.key === "exhibit" ? J("kb/exhibits_review.json").held.length > 0 : it.awaits.keys.length > 0);
  check("(Q) ⭐ a job needs a person only with a question and the items it is open on", person.every(named), person.filter((it) => !named(it)).map((it) => [it.key, it.x, it.awaits]));
  check("(Q) ⭐ and every other job waits on a college or on COBI, with nothing open", now.raw.filter((it) => it.waits !== "person").every((it) => /^(college|cobi)$/.test(it.waits) && !(it.awaits && it.awaits.keys.length)), now.raw.filter((it) => it.waits !== "person" && it.awaits && it.awaits.keys.length).map((it) => it.key));

  /* ── (P) Pasadena City College ── */
  const page = await B.build({ now: "2026-12-31T00:00:00Z", head: "0".repeat(40) }), lines = (id) => { const x = page.items.find((i) => i.id === id); return x ? [].concat(...WORDS.shares(x).filter((s) => s.who === "college").map((s) => s.lines)) : []; };
  const asked = "Pasadena City College: access requested December 7, export requested December 9", dated = (L) => L.some((l) => l.replace(/, \d{4}/g, "") === asked);
  check("(P) ⭐ it waits on the college in each job that names it", ["stuck", "signin"].every((id) => !now.by[id] || (now.share(id, "college").indexOf(PCC) >= 0 && now.share(id, "person").indexOf(PCC) < 0)), ["stuck", "signin"].map((id) => now.by[id] && now.by[id].parts));
  check("(P) ⭐ with both dates on the row", (!now.by.stuck || dated(lines("stuck"))) && (!now.by.signin || dated(lines("signin"))), [lines("stuck"), lines("signin")]);

  /* ── (B) a closed row keeps its ruling; a new question reopens it ── */
  const W = () => copy(REAL[P.waiting]), ofPcc = (e) => e.field === "job_ruling" && /\|Pasadena City College$/.test(e.item_key);
  const hunts = J("kb/status/collect_hunts.json"), noRow = Object.assign({}, hunts, { rows: hunts.rows.filter((r) => r.college !== PCC) });
  const ended = W(); ended.rulings.filter(ofPcc).forEach((e) => { e.done_at = "2026-12-19T23:58:00Z"; e.done_in = ["its hunt row"]; });
  check("(B) the made-up file ends both requests", ended.rulings.filter((e) => ofPcc(e) && e.done_at).length === 2);
  const F1 = { [P.waiting]: ended, "kb/status/collect_hunts.json": noRow }, closed = await read(F1);
  check("(B) ⭐ with its hunt row closed and both requests ended, no job asks a person about it", askedTwice(closed.raw, F1).length === 0 && ["stuck", "cor", "signin"].every((id) => closed.share(id, "person").indexOf(PCC) < 0 && (!closed.by[id] || closed.by[id].waits !== "person")),
    ["stuck", "cor", "signin"].map((id) => closed.by[id] && [id, closed.by[id].waits, closed.by[id].awaits]));
  check("(B) ⭐ and it still waits on the college, by its live counts", !now.by.stuck || closed.share("stuck", "college").indexOf(PCC) >= 0, closed.by.stuck && closed.by.stuck.parts);
  const ask = (question, words) => { const f = W(); f.questions = [{ item_key: "JOB:cor|" + PCC, question: question, asked_on: "2026-12-30", words: words }]; return f; };
  const same = await read({ [P.waiting]: ask("ask_for_outlines", "Shall we ask Pasadena City College again for its outlines?") });
  check("(B) ⭐ the same question in other words does not bring it back", !same.by.stuck || (same.by.stuck.waits !== "person" && same.share("stuck", "person").indexOf(PCC) < 0), same.by.stuck && [same.by.stuck.waits, same.by.stuck.awaits]);
  const F2 = { [P.waiting]: ask("export_fee", "Pasadena City College quotes a fee for the export. Pay it?") }, fresh = await read(F2);
  check("(B) ⭐ a new question brings it back, and only it", fresh.by.stuck && fresh.by.stuck.waits === "person" && fresh.share("stuck", "person").join() === PCC && fresh.by.stuck.awaits.keys.join() === PCC, fresh.by.stuck && [fresh.by.stuck.waits, fresh.by.stuck.awaits, fresh.by.stuck.parts]);
  const settledQ = ask("export_fee", "Pasadena City College quotes a fee for the export. Pay it?");
  settledQ.rulings.push({ job: "cor", item_key: "JOB:cor|" + PCC, field: "job_ruling", question: "export_fee", date: "2026-12-31", who: "Sam", words: "yes", what: "said yes to the fee", source: "#x", applies_in: "the college's reply", done_at: null, done_in: null });
  const gone = await read({ [P.waiting]: settledQ });
  check("(B) ⭐ and its answer sends it away again", gone.by.stuck && gone.by.stuck.waits !== "person" && gone.share("stuck", "person").indexOf(PCC) < 0, gone.by.stuck && [gone.by.stuck.waits, gone.by.stuck.parts]);

  /* A college under another ruling (COBI keeps hunting for its outlines) comes back on a new question as well. */
  const other = REAL[P.live].colleges.find((c) => c.name !== PCC && now.share("stuck", "college").concat(now.share("stuck", "cobi")).indexOf(c.name) >= 0);
  const keep = other && Object.assign(copy(REAL[P.cor]), { rulings: REAL[P.cor].rulings.filter((r) => r.college !== other.name).concat({ college: other.name, slug: other.slug, ruling: "keep_hunting", date: "2026-12-30", at: "2026-12-30T12:00:00-08:00", who: "Sam", words: "keep hunting", source: "test" }) });
  const noAsk = () => { const f = W(); f.rulings = f.rulings.filter((e) => !other || e.item_key !== "JOB:cor|" + other.name); return f; };
  const held = other && await read({ [P.cor]: keep, [P.waiting]: noAsk() }), asks = noAsk();
  if (other) asks.questions = [{ item_key: "JOB:cor|" + other.name, question: "paid_copy", asked_on: "2026-12-30", words: "The college sells its outlines. Buy them?" }];
  const back = other && await read({ [P.cor]: keep, [P.waiting]: asks });
  check("(B) ⭐ a ruling that COBI keeps hunting stands with no question filed, and a new question brings that college back, alone", !now.by.stuck || (!!other && held.by.stuck.waits !== "person" && back.by.stuck.waits === "person" && back.share("stuck", "person").join() === other.name),
    other && [other.name, held.by.stuck && held.by.stuck.waits, back.by.stuck && back.by.stuck.awaits]);

  /* ── (R) an answer in each record, for every open item, takes the job off the list ── */
  const all = { [P.waiting]: W(), [P.misfile]: copy(REAL[P.misfile]), [P.nosubj]: copy(REAL[P.nosubj]), [P.look]: copy(REAL[P.look]), [P.retire]: copy(REAL[P.retire]) }, filed = [], when = { date: "2026-12-31", at: "2026-12-31T08:00:00-08:00", who: "Sam", words: "yes", source: "test" };
  const flagged = J("kb/reference/cid_pattern_folds.json");
  person.forEach((it) => {
    const q = it.awaits.question, K = it.awaits.keys;
    if (q === "common_subject") K.forEach((k) => all[P.misfile].rulings.push(Object.assign({ mid: k, title: k, ruling: "keep", to: null }, when)));
    else if (q === "credential_subject") K.forEach((k) => all[P.nosubj].rulings.push(Object.assign({ title: k, group_ids: [], code: "NURS", ruling: "assign_subject" }, when)));
    else if (q === "retire") K.forEach((k) => all[P.retire].rulings.push(Object.assign({ mid: k, title: k, members_before: 1, ruling: "retire" }, when)));
    else if (q === "fold_or_keep") {
      const rows = []; (function walk(o) { if (!o || typeof o !== "object") return; if (!Array.isArray(o) && o.college && o.course && o.target) rows.push(o); Object.values(o).forEach(walk); })(flagged);
      K.forEach((k) => rows.filter((r) => r.college + "|" + r.course === k).forEach((r) => all[P.look].rulings.push(Object.assign({ college: r.college, course: r.course, from_mid: r.from_mid || r.mid, target: r.target, title: r.title, ruling: "keep" }, when))));
    } else if (it.key === "remint") K.forEach((k) => all[P.waiting].rulings.push(Object.assign({ job: "remint", item_key: "JOB:remint|" + k, field: "job_ruling", question: "remint_go", what: "said go", applies_in: "the remint", done_at: null, done_in: null }, when)));
    else return;   /* a local code's answers reach the page through its own nightly file; a held title leaves its review file */
    filed.push(it.key);
  });
  const after = await read(all);
  check("(R) the made-up answers cover several records", filed.length >= 3, filed);
  check("(R) ⭐ a job whose every item is answered needs no person", filed.every((id) => !after.by[id] || after.by[id].waits !== "person"), filed.filter((id) => after.by[id] && after.by[id].waits === "person").map((id) => [id, after.by[id].x, after.by[id].awaits]));
  check("(R) and nothing answered is asked again", askedTwice(after.raw, all).length === 0, askedTwice(after.raw, all).slice(0, 8));

  let fail = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "\n     " + String(JSON.stringify(why)).slice(0, 700))); if (!ok) fail++; });
  console.log(results.length - fail + "/" + results.length + " passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
