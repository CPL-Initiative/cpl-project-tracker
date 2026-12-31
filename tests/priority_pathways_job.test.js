// The pathways job on the Priority List. Sam, Dec 31, 2026, on CPL Pathways' featured programs: "I'd like you to add to our
// priorities list the development of more of these complete lifecycle pathways to feature". Its hunt row names the job
// (kb/reference/area_hunt_seeds.json, "job"); its counts and its size come from kb/reference/cpl_pathways_candidates.json.
//
// WHAT THIS GUARDS:
//   (A) ⭐ every hunt row that names a job of its own is on the list, with a number, as work COBI can do and no question for a person;
//   (B) ⭐ its unit is converted: a candidate that lacks a stage counts as the courses of its program and of the programs that feed
//       it, a course reached twice once, and one that completes takes its courses away;
//   (C) ⭐ its counts are the candidates file's own on every build, never the row's typed figures, and the job leaves when none is left;
//   (D) ⭐ it is no source COBI cannot read: that job and its view keep their rows, their counts and their size;
//   (E) the job opens to its candidates, each with the stages it lacks; every job's files are ones the page can read.
// Run from repo root: node tests/priority_pathways_job.test.js
const fs = require("fs"), { JSDOM } = require("jsdom");
const B = require("../scripts/build_priority_items.js"), SIZES = require("../scripts/priority_job_sizes.js");
const results = [];
function check(n, c, why) { results.push([n, !!c, why]); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const SEEDS = "kb/reference/area_hunt_seeds.json", HUNTS = "kb/status/collect_hunts.json", CANDS = "kb/reference/cpl_pathways_candidates.json";
const own = J(SEEDS).rows.filter((r) => r.job), row = own.find((r) => r.job === "pathways"), C = J(CANDS).candidates;
/* The hunt file as kb/_collect_hunts.py builds it with these rows, and without them, whichever copy the tree holds. */
const FILE = J(HUNTS), others = FILE.rows.filter((r) => !r.job), held = others.length < FILE.rows.length ? 1 : 0, UNITS = FILE.totals.frees_by_unit, frees = own.reduce((n, r) => n + r.frees.n, 0);
const hunts = (rows, k) => Object.assign({}, FILE, { rows, totals: Object.assign({}, FILE.totals, { rows: rows.length, frees_by_unit: Object.assign({}, UNITS, { programs: UNITS.programs + (k - held) * frees }) }) });
const withJobs = hunts(others.concat(own.map((r) => Object.assign({ key: r.id }, r, { college: r.college || "Statewide", owner: "COBI (Programs)" }))), 1), without = hunts(others, 0);
const lacks = (c) => Object.keys(c.stages).filter((k) => !c.stages[k].held);
const build = (files) => B.build({ now: "2026-12-31T00:00:00Z", head: "0".repeat(40), files: Object.assign({ [HUNTS]: withJobs }, files || {}) }).then((d) => d.items);

(async function () {
  const items = await build(), by = (L, id) => L.find((x) => x.id === id), it = by(items, "pathways"), left = C.filter((c) => lacks(c).length);
  check("the files are read: a row with a job of its own, and candidates on both sides", own.length > 0 && C.length > 100 && left.length > 0 && left.length < C.length, [own.length, C.length, left.length]);

  /* ── (A) on the list, as COBI's work ── */
  check("(A) ⭐ every hunt row that names a job is on the list with a number", own.every((r) => (by(items, r.job) || {}).list_n > 0), own.map((r) => [r.job, (by(items, r.job) || {}).list_n]));
  check("(A) ⭐ COBI can do it: no question for a person, and no person's list", it && it.waits_on === "cobi" && it.list === "cobi" && !it.open_question, it && [it.waits_on, it.list, it.open_question]);
  check("(A) it takes its name, its owner and its recheck from the row", it && it.name === row.title && it.recheck === row.recheck_on && it.owner === "COBI (Programs)", it && [it.name, it.recheck, it.owner]);
  check("(A) its bot is the Programs bot, which knows the job", it && (it.owner_bot || {}).area === "Programs" && it.card === "programs", it && [it.owner_bot, it.card]);
  check("(A) no row, no job", !by(await build({ [HUNTS]: without }), "pathways"));

  /* ── (B) the conversion ── */
  const Z = SIZES.load(process.cwd(), {}), P = Z.active().programs, A = (k) => [...(P[String(k)] || [])], reach = (L) => {
    const got = new Set();
    let hit = 0;
    L.forEach((c) => { const n = [c.control].concat((c.feeders || []).map((f) => f.control)).filter(Boolean).flatMap(A); n.forEach((x) => got.add(x)); if (n.length) hit++; });
    return { courses: got.size, matched: hit };
  }, want = reach(left);
  check("(B) ⭐ it is sized by the courses of the candidates still to complete and of the programs that feed them", it && it.size && it.size.by === "programs" && it.size.items === left.length && it.size.courses === want.courses && it.size.matched === want.matched && want.courses > left.length, it && [it.size, want, left.length]);
  const fed = left.find((c) => A(c.control).length && (c.feeders || []).some((f) => A(f.control).some((x) => A(c.control).indexOf(x) < 0))), other = left.find((c) => c !== fed && A(c.control).length && !(c.feeders || []).length);
  const small = (L) => SIZES.load(process.cwd(), { [CANDS]: { candidates: L } }).of({ pathways: true }), done = (c) => Object.assign({}, c, { stages: Object.keys(c.stages).reduce((s, k) => Object.assign(s, { [k]: { held: true } }), {}) });
  check("(B) ⭐ a feeder's courses count with the program it feeds", fed && small([fed]).courses === reach([fed]).courses && small([fed]).courses > new Set(A(fed.control)).size, fed && [fed.college, fed.title, small([fed]), A(fed.control).length]);
  check("(B) the same candidate twice reaches the same courses once", small([fed, fed]).courses === small([fed]).courses);
  check("(B) ⭐ a candidate that completes takes its courses away", small([fed, other]).courses > small([fed]).courses && small([fed, done(other)]).courses === small([fed]).courses, [small([fed, other]), small([fed])]);
  check("(B) with no candidates file its size is not known, never a guess", SIZES.load(process.cwd(), { [CANDS]: null }).of({ pathways: true }) === null);

  /* ── (C) the counts ── */
  const oneShort = left.filter((c) => lacks(c).length === 1).length;
  check("(C) ⭐ the row's line says what the file counts", it && it.n === left.length && it.metric.indexOf((C.length - left.length) + " of " + C.length + " candidate pathways hold all six stages; " + oneShort + " are one stage short") === 0, it && it.metric);
  const tiny = by(await build({ [CANDS]: { candidates: [done(other), fed, Object.assign({}, other, { stages: Object.assign({}, other.stages, { high_school: { held: false }, adult_school: { held: false }, career: { held: false } }) })] } }), "pathways");
  check("(C) ⭐ another file, other counts", tiny && tiny.n === 2 && /^1 of 3 candidate pathways holds all six stages; /.test(tiny.metric) && tiny.size.items === 2, tiny && [tiny.n, tiny.metric, tiny.size]);
  check("(C) ⭐ with every candidate complete the job leaves the list", !by(await build({ [CANDS]: { candidates: [done(fed), done(other)] } }), "pathways"));

  /* ── (D) apart from the sources ── */
  const bare = by(await build({ [HUNTS]: without }), "hunts"), beside = by(items, "hunts");
  check("(D) ⭐ the sources COBI cannot read keep their count and their size", bare && beside && bare.n === beside.n && JSON.stringify(bare.size) === JSON.stringify(beside.size) && bare.metric === beside.metric, [bare && [bare.n, bare.size], beside && [beside.n, beside.size]]);

  const view = (d) => {
    const w = new JSDOM("<!doctype html><html><head></head><body></body></html>", { runScripts: "outside-only" }).window;
    w.eval(fs.readFileSync("commons_hunts.js", "utf8"));
    return w.CPL_COLLECT_HUNTS.ext.ready(() => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(d) })).then(() => w.CPL_COLLECT_HUNTS.ext.view("hunts"));
  };
  const seen = await view(withJobs), plain = await view(without), first = (v) => v.querySelector("p").textContent;
  check("(D) ⭐ their view has one row for each source, and the same first line, with the job's row in the file", seen.querySelectorAll("tbody tr").length === others.length && !seen.querySelector('[data-hunt="' + row.id + '"]') && first(seen) === first(plain) && / programs/.test(first(seen)), [first(seen), first(plain)]);

  /* ── (E) the job's own view ── */
  const page = await B.loadPage({ files: { [HUNTS]: withJobs } }), T = page.w.CPL_COMMONS_JOBS, read = (f) => Promise.resolve(f === HUNTS ? withJobs : J(f)), R = await T.read("pathways", read);
  const list = await T.read("hunts", read);
  check("(D) their job lists every source and leaves the job's row out", list.items.length === others.length && !list.items.some((x) => x.key === row.id), [list.items.length, others.length]);
  check("(E) ⭐ the job lists each candidate still to complete, in the file's order", R && !R.failed && R.items.length === left.length && R.items.every((x, i) => x.key === left[i].id && x.title === left[i].college + ": " + left[i].title), R && [R.failed, R.items.length, left.length]);
  check("(E) each one names the stages it lacks, in words", R && R.items.every((x, i) => x.note === "Missing: " + lacks(left[i]).map((k) => (k === "associate" ? "associate degree" : k === "bachelor" ? "bachelor's degree" : k.replace("_", " "))).join(", ")), R && R.items.slice(0, 3));
  check("(E) its address opens it", T.address("pathways") === "#commons/lists/programs/job/pathways", T.address("pathways"));
  /* A file named by a variable the table reads before it is set is undefined, and the job then says its items could not be read. */
  const bad = Object.keys(T.JOBS).flatMap((id) => (T.JOBS[id].files || []).filter((f) => typeof f !== "string" || !fs.existsSync(f)).map((f) => [id, f === undefined ? "undefined" : f]));
  check("(E) ⭐ every job's files are on file", Object.keys(T.JOBS).filter((id) => (T.JOBS[id].files || []).length).length > 5 && !bad.length, bad);
  const said = [it && it.name, it && it.metric, row.title].concat(R ? R.items.flatMap((x) => [x.title, x.note]) : []).join(" ");
  check("(E) no internal name in its words", !/\bSam\b|\bSky\b|COBIx/.test(said));

  let fail = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "\n     " + String(JSON.stringify(why)).slice(0, 600))); if (!ok) fail++; });
  console.log(results.length - fail + "/" + results.length + " passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
