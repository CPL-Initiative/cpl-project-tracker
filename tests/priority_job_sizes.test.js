// The Priority List's one unit (scripts/priority_job_sizes.js): the courses of active programs a job adds data to or connects.
// Sam, Dec 31, 2026: "Re-rank the AI Assist panel by how much college data each job adds or connects, in one comparable unit,
// instead of gate, then stage, then size. Convert credentials before comparing them with courses." "The 13 colleges actually have
// 8,476 active-program courses (Pasadena alone has 1,318). Show the real count." "Also rank work already under 'COBI is working on'
// (like objectives and SLOs) alongside the numbered jobs, so the biggest gaps can't hide there."
//
// WHAT THIS GUARDS (each a way the biggest job would not stand first):
//   (C) ⭐ the list runs by courses alone, largest first, and a job of no known size stands last: over the committed files, and
//       over files where a gate, a stage or a count of credentials would have put another job first;
//   (F) ⭐ each kind of thing is converted from the files: a credential counts the active-program courses its titles are credited
//       toward (or the catalog matches), a program its courses, a college its own, a course held twice once;
//   (B) ⭐ a job about a code's credit courses counts the credit ones alone, a noncredit job the noncredit ones, and a job about the
//       whole code both (COBIx, January 1, 2027: Bakersfield's MCAG showed 27 courses where 13 are credit);
//   (D) ⭐ the colleges with no outlines count the sum of their own active-program courses, never the statewide average;
//   (E) ⭐ a job nothing on which awaits a person stands among the others, at its own size and with a number;
//   (S) ⭐ the objectives and the SLOs say what COBI can do now and what waits on a college ("Label work that waits on colleges and
//       work Sky or a bot can do accordingly"): each share is its colleges' own gaps, and a row on the Collect list moves one college;
//   (N) a size a file cannot give is null, never zero and never an average.
// Run from repo root: node tests/priority_job_sizes.test.js
const fs = require("fs"), zlib = require("zlib");
const B = require("../scripts/build_priority_items.js"), SIZES = require("../scripts/priority_job_sizes.js"), WORDS = require("../commons_jobs.js");
const results = [];
function check(n, c, why) { results.push([n, !!c, why]); }
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const LIVE = J("kb/status/commons_data.json"), COLLEGES = LIVE.live.colleges;
const idOf = (name) => (LIVE.colleges.find((x) => x.name === name) || {}).id, activeAt = (name) => { const c = COLLEGES[idOf(name)]; return c ? c.program_courses.active_courses : null; };
const courses = (x) => (x.size ? x.size.courses : null);
/* The order, worked out here again: every size at most the one above it, and no size below a job that has none. */
const sorted = (L) => L.every((x, i) => i === 0 || (courses(L[i - 1]) == null ? courses(x) == null : courses(x) == null || courses(x) <= courses(L[i - 1])));

(async function () {
  const doc = await B.build({ now: "2026-12-31T00:00:00Z", head: "0".repeat(40) }), items = doc.items, by = (id) => items.find((x) => x.id === id);

  /* ── (C) one order ── */
  check("(C) ⭐ the list runs by courses, largest first, with no known size last", items.length > 8 && sorted(items) && !B.orderViolations(items).length, items.map((x) => x.id + " " + courses(x)));
  check("(C) every job has one number, 1 to the last", items.every((x, i) => x.list_n === i + 1), items.map((x) => x.list_n));
  check("(C) a list out of its order stops the build", B.orderViolations([{ id: "a", size: { courses: 1 } }, { id: "b", size: { courses: 2 } }]).length === 1
    && B.orderViolations([{ id: "a", size: null }, { id: "b", size: { courses: 2 } }]).length === 1 && !B.orderViolations([{ id: "a", size: { courses: 2 } }, { id: "b", size: null }]).length);
  /* The gate and stage are labels: in this list a later stage stands above an earlier one, and a job that moves no gate above one that does. */
  const stages = items.filter((x) => x.order && x.order.stage != null).map((x) => x.order.stage);
  check("(C) ⭐ a stage never sorts the list", stages.some((s, i) => i && s < stages[i - 1]), stages);

  /* ── (F) the conversions, over small files ── */
  // The builder's own count: the committed kb/status/commons.json that skills.n reads is main's to rebuild, so it may be older than this tree.
  const NO_SKILLS = JSON.parse(require("child_process").execFileSync("python3", ["-c", "import json, sys; sys.path.insert(0, 'kb'); import _build_commons_status as B; f = B.building_credentials('.')['facts']; print(json.dumps(f['credentials'] - f['with_issuer_skills']))"], { encoding: "utf8" }));
  const Z = SIZES.load(process.cwd(), {}), real = Z.of({ noSkills: true }), skills = by("skills");
  check("(F) ⭐ the credentials with no skills are compared as courses, never as credentials", skills && skills.n > 1000 && skills.size.by === "credentials" && skills.size.items === NO_SKILLS && courses(skills) < skills.n
    && real.courses === courses(skills), skills && [skills.n, skills.size]);
  check("(F) it says how many of them reach a course", skills && skills.size.matched > 0 && skills.size.matched < skills.size.items, skills && skills.size);
  const titles = [].concat(...J("kb/it_ai_credential_catalog.json").credentials.map((c) => (c.map || {}).titles || [])).filter((x) => typeof x === "string"), sized = titles.filter((x) => Z.of({ credentials: [[x]] })), t = sized[0];
  const one = Z.of({ credentials: [[t]] }), twice = Z.of({ credentials: [[t], [t]] }), nobody = Z.of({ credentials: [["No such credential, S881"]] });
  const both = Z.of({ credentials: [[t], ["No such credential, S881"]] });
  check("(F) ⭐ a course two credentials reach counts once", one && one.courses > 0 && twice.courses === one.courses && twice.items === 2 && twice.matched === 2, [t, one, twice]);
  const sep = sized.slice(0, 40).map((x) => Z.of({ credentials: [[x]] }).courses), joint = Z.of({ credentials: sized.slice(0, 40).map((x) => [x]) }).courses;
  check("(F) forty credentials together reach at least the largest one's courses and at most their sum", joint >= Math.max(...sep) && joint <= sep.reduce((a, b) => a + b, 0), [joint, sep]);
  check("(F) ⭐ a credential no course is on file for adds none and is counted as unmatched; alone, its size is not known", both && both.courses === one.courses && both.items === 2 && both.matched === 1 && nobody === null, [both, nobody]);
  /* A program counts its courses: checked against the course file itself, read here on its own. */
  const rows = zlib.gunzipSync(fs.readFileSync("kb/reference/coci_program_course_file.csv.gz")).toString("utf8").split(/\r?\n/), head = rows[0];
  check("(F) the course file is read (it has a header and many rows)", rows.length > 10000 && /,/.test(head), rows.length);
  const A = Z.active().programs, P1 = Object.keys(A).find((k) => new Set(A[k]).size > 3), all1 = new Set(A[P1]);
  check("(F) ⭐ a program counts as its courses, and the same program named twice as the same courses", Z.of({ programs: [P1] }).courses === all1.size && Z.of({ programs: [P1, P1] }).courses === all1.size, [P1, all1.size]);

  /* ── (B) a code's bands, read here on their own: a course is in the code's count where an active program holds it ── */
  const listed = (slug, code, marks) => { const d = J("kb/status/subject_courses/" + slug + ".json"), n = d.columns.indexOf("number"), b = d.columns.indexOf("band"), id = Z.collegeId(d.college);
    return new Set(d.codes[code].filter((r) => !marks || marks.includes(r[b])).map((r) => id + "|" + SIZES.keyOf(SIZES.keyOf(r[n]).indexOf(SIZES.keyOf(code)) === 0 ? r[n] : code + " " + r[n])).filter((k) => Z.active().all.has(k))).size; };
  const AT = ["Bakersfield College", "MCAG"], size = (band, more) => courses({ size: Z.of(Object.assign({ codes: [AT], zeroIsKnown: true }, band ? { band } : {}, more)) });
  const cr = listed("bakersfield", "MCAG", ["C"]), nc = listed("bakersfield", "MCAG", ["N", "E"]), whole = listed("bakersfield", "MCAG");
  check("(B) the code this reads holds both bands", cr > 0 && nc > 0 && whole >= cr + nc, [cr, nc, whole]);
  check("(B) ⭐ a credit job counts the credit courses alone", size("credit") === cr, [size("credit"), cr]);
  check("(B) ⭐ a noncredit job counts the noncredit and noncredit enhanced courses alone", size("noncredit") === nc, [size("noncredit"), nc]);
  check("(B) a job about the whole code counts both", size() === whole, [size(), whole]);
  const letters = (band) => Z.of({ letters: ["MCAG"], band, zeroIsKnown: true }).courses;
  check("(B) ⭐ letters counted at every college keep to the job's band too", letters() >= letters("credit") + letters("noncredit") && letters("credit") < letters() && letters("credit") >= cr, [letters(), letters("credit"), letters("noncredit")]);
  check("(B) a band no list has stops the build", (() => { try { size("Credit"); return false; } catch (e) { return /no such band/.test(e.message); } })());
  /* The jobs themselves: a job whose words count credit courses asks for them, and holds no more courses than the words name. */
  const raw = (await B.jobs({})).raw, credit = raw.filter((x) => x.covers && (x.covers.codes || x.covers.letters) && /credit codes/.test(x.counted || ""));
  check("(B) ⭐ each job on credit codes asks for the credit courses, and its size is within the credit courses its words name", credit.length > 0 && credit.every((x) => x.covers.band === "credit" && x.size.courses <= x.frees), credit.map((x) => [x.key, x.covers.band, x.size.courses, x.frees]));

  /* ── (D) the colleges' real count ── */
  const stuck = by("stuck"), names = stuck ? [].concat(...stuck.parts.map((p) => p.names || [])) : [], sum = names.reduce((s, n) => s + (activeAt(n) == null ? NaN : activeAt(n)), 0);
  const statewide = Object.values(COLLEGES).map((c) => (c.program_courses || {}).active_courses).filter((n) => n > 0), average = statewide.reduce((s, n) => s + n, 0) / statewide.length;
  check("(D) ⭐ the colleges with no outlines count the sum of their own active-program courses", stuck && names.length === stuck.n && courses(stuck) === sum, stuck && [stuck.n, names.length, courses(stuck), sum]);
  check("(D) ⭐ never the statewide average, for one college or for all of them", stuck && courses(stuck) !== Math.round(average) && courses(stuck) !== Math.round(average * stuck.n), [Math.round(average), Math.round(average * (stuck || {}).n)]);
  check("(D) each share is its own colleges' sum, and the shares add up to the job", stuck && stuck.parts.every((p) => p.courses === p.names.reduce((s, n) => s + activeAt(n), 0)) && stuck.parts.reduce((s, p) => s + p.courses, 0) === courses(stuck), stuck && stuck.parts);
  check("(D) no item carries an average or an equivalent any more", items.every((x) => !("rank" in x)));
  /* One college's own count moves the job by exactly that much. */
  const more = JSON.parse(JSON.stringify(LIVE));
  more.live.colleges[idOf(names[0])].program_courses.active_courses += 101;
  const doc2 = await B.build({ now: "2026-12-31T00:00:00Z", head: "0".repeat(40), files: { "kb/status/commons_data.json": more } }), stuck2 = doc2.items.find((x) => x.id === "stuck");
  check("(D) ⭐ 101 more courses at one of them make the job 101 larger", stuck2 && courses(stuck2) === courses(stuck) + 101, [courses(stuck), stuck2 && courses(stuck2)]);

  /* ── (E) COBI's own work in the same list ── */
  const obj = by("objectives"), slos = by("slos");
  check("(E) ⭐ the course objectives and the SLOs each have a row and a number", obj && slos && obj.list === "cobi" && slos.list === "cobi" && obj.list_n > 0 && slos.list_n > 0, items.map((x) => x.id));
  const above = items.filter((x) => obj && x.list_n < obj.list_n);
  check("(E) ⭐ they stand where their courses put them, above every job that reaches fewer", obj && above.every((x) => courses(x) >= courses(obj)) && items.filter((x) => courses(x) != null && courses(x) < courses(obj)).every((x) => x.list_n > obj.list_n), above.map((x) => x.id));
  check("(E) a person's jobs and COBI's share one list, neither kept to the end", (() => { const w = items.map((x) => x.list).join(); return /cobi,sam/.test(w) && /sam,cobi/.test(w); })(), items.map((x) => x.id + ":" + x.list));
  /* With almost every objective in, the same job drops to its own place: the size ranks it, not its name. */
  const near = JSON.parse(JSON.stringify(LIVE));
  const field = near.catalog_coverage.statewide.fields.objectives;
  check("(E) the coverage figures are where the page reads them", !!field && field.needed > field.collected, field);
  if (field) {
    field.collected = field.needed - 5;
    const d3 = await B.build({ now: "2026-12-31T00:00:00Z", head: "0".repeat(40), files: { "kb/status/commons_data.json": near } }), o3 = d3.items.find((x) => x.id === "objectives");
    check("(E) ⭐ with 5 courses left it stands below every job that reaches more", o3 && courses(o3) === 5 && o3.list_n > obj.list_n && sorted(d3.items), o3 && [courses(o3), o3.list_n]);
    check("(S) ⭐ where the colleges' rows do not add up to the field's count, the job keeps one share", o3 && o3.parts.length === 1 && o3.parts[0].courses === 5, o3 && o3.parts);
  }

  /* ── (S) what COBI can do now and what waits on a college, over the committed files ── */
  const HUNTS = J("kb/status/collect_hunts.json"), COVER = LIVE.catalog_coverage.colleges, FIELDS = ["objectives", "slos"];
  const gapAt = (name, f) => { const r = COVER.find((c) => c.name === name), x = r ? r.fields[f] : null; return x ? Math.max(0, x.needed - x.collected) : null; };
  const share = (x, who) => (x ? x.parts.find((p) => p.who === who) : null) || { n: 0, courses: 0, names: [] }, add = (L) => L.reduce((a, b) => a + b, 0);
  /* The colleges that hold a field, each with its courses, read here on their own: the ones the stuck job says have not answered, and each hunt
     row that names the field (awaits_n: only that many of the college's, COBI can bring the others). */
  const holders = (f, D, H) => {
    const M = new Map(), put = (n, k) => { const g = gapAt(n, f), m = k == null ? g : Math.min(k, g); if (m > 0 && !M.has(n)) M.set(n, m); };
    share(D.items.find((x) => x.id === "stuck"), "college").names.forEach((n) => put(n));
    H.rows.forEach((r) => [r].concat(r.also || []).forEach((y) => { if ((y.awaits_college || []).includes(f)) put(r.college, (y.awaits_n || {})[f]); }));
    return M;
  };
  const larger = (x) => x.parts.slice().sort((a, b) => b.courses - a.courses)[0].who;
  const holds = (D, H) => FIELDS.filter((f) => {
    const x = D.items.find((i) => i.id === f), c = share(x, "college"), b = share(x, "cobi"), who = holders(f, D, H), both = [...who].filter(([n, k]) => k < gapAt(n, f)).length;
    return !(c.n === who.size && c.names.every((n) => c.each[n] === who.get(n)) && c.courses === add([...who.values()])
      && b.n + c.n === COVER.filter((r) => gapAt(r.name, f) > 0).length + both && b.courses + c.courses === courses(x) && x.waits_on === larger(x));
  });
  check("(S) ⭐ each share is the sum of its colleges' own gaps, the two add up to the job, and the larger one names it", holds(doc, HUNTS).length === 0, FIELDS.map((f) => [f, by(f).waits_on, by(f).parts.map((p) => [p.who, p.n, p.courses])]));
  const PCC = "Pasadena City College", lines = [].concat(...WORDS.shares(obj).filter((x) => x.who === "college").map((x) => x.lines));
  check("(S) ⭐ a college asked and not heard from stands with the colleges, with its own count and the day it was asked", !gapAt(PCC, "objectives") || lines.some((l) => l.indexOf(PCC + " (" + gapAt(PCC, "objectives").toLocaleString("en-US") + ")") >= 0 && /export requested December 9/.test(l)), lines);
  check("(S) ⭐ the page says each share with its courses and its colleges", ["college", "cobi"].every((w) => { const p = share(obj, w); return !p.n || WORDS.shares(obj).some((x) => x.words === WORDS.WAITS[w] + ": " + p.courses.toLocaleString("en-US") + " courses at " + p.n.toLocaleString("en-US") + (p.n === 1 ? " college" : " colleges")); }), WORDS.shares(obj).map((x) => x.words));
  /* A line with no word on why reads as "not asked yet" (COBIx on #6074, of the three colleges with no request on file). */
  const silent = (x) => [].concat(...WORDS.shares(x).filter((s) => s.who === "college").map((s) => s.lines)).filter((l) => !/: [a-z]/.test(l)), yours = (by("stuck").parked || []).find((g) => g.k === "yours");
  check("(S) ⭐ each college a job waits on says why: the day of a request, or a reason", FIELDS.concat("stuck").every((f) => silent(by(f)).length === 0), FIELDS.concat("stuck").map((f) => silent(by(f))));
  check("(S) ⭐ the colleges a person is already on say so in the list's own words", !yours || FIELDS.concat("stuck").every((f) => [].concat(...WORDS.shares(by(f)).map((s) => s.lines)).some((l) => yours.names.every((n) => l.includes(n)) && l.endsWith(": " + yours.reason.charAt(0).toLowerCase() + yours.reason.slice(1)))), lines);
  /* A row on the Collect list moves its own college and no other, alone or folded under another row; a field it does not name stays COBI's. */
  const open = (f) => { const H = holders(f, doc, HUNTS); return COVER.filter((r) => gapAt(r.name, f) > 0 && !H.has(r.name)).map((r) => r.name); };
  const row = (college, more) => Object.assign({ kind: "outline_no_objectives", college, key: "s881|" + college, source: "s", reason: "r", owner: "The college (COBI rechecks)", found_on: "2026-12-31", recheck_on: "2027-01-28", frees: { n: 1, what: "courses" }, examples: [] }, more);
  const withRows = async (rows) => { const H = Object.assign({}, HUNTS, { rows: HUNTS.rows.concat(rows) }); return { H, D: await B.build({ now: "2026-12-31T00:00:00Z", head: "0".repeat(40), files: { "kb/status/collect_hunts.json": H } }) }; };
  const held = (D, f) => share(D.items.find((x) => x.id === f), "college").courses, pair = open("objectives").filter((n) => open("slos").includes(n)).slice(0, 2);
  if (pair.length === 2) {
    const [ONE, TWO] = pair, m = await withRows([row(ONE, { awaits_college: ["objectives"], awaits_why: "outlines closed to automated reading" }), row(TWO, { owner: "COBI", also: [{ key: "k", owner: "The college (COBI rechecks)", awaits_college: ["objectives", "slos"] }] })]);
    check("(S) ⭐ a row that says a field waits on the college moves that college's own gap, and only that field's", holds(m.D, m.H).length === 0 && held(m.D, "objectives") === held(doc, "objectives") + gapAt(ONE, "objectives") + gapAt(TWO, "objectives") && held(m.D, "slos") === held(doc, "slos") + gapAt(TWO, "slos"), [ONE, TWO, held(doc, "objectives"), held(m.D, "objectives"), held(doc, "slos"), held(m.D, "slos")]);
    /* A line names every college with the same reason, the largest first, so a college is looked for anywhere on it. */
    const why = [].concat(...WORDS.shares(m.D.items.find((x) => x.id === "objectives")).map((s) => s.lines)), one = why.find((l) => l.includes(ONE + " (")), two = why.find((l) => l.includes(TWO + " ("));
    check("(S) ⭐ a row's college says why it waits, in the row's words or as outlines that print none", /: outlines closed to automated reading$/.test(one) && /: outlines print none$/.test(two), why);
    const MANY = open("objectives").find((n) => gapAt(n, "objectives") > 1), some = await withRows([row(MANY, { awaits_college: ["objectives"], awaits_n: { objectives: 1 } })]);
    check("(S) ⭐ a row that says how many courses are the college's moves that many, and the college stands with both", holds(some.D, some.H).length === 0 && held(some.D, "objectives") === held(doc, "objectives") + 1 && share(some.D.items.find((x) => x.id === "objectives"), "cobi").n === share(obj, "cobi").n, [MANY, held(some.D, "objectives"), held(doc, "objectives")]);
    const plain = await withRows([row(ONE, {})]);
    check("(S) a row with no such word moves nobody", held(plain.D, "objectives") === held(doc, "objectives"), [held(plain.D, "objectives")]);
  }
  const all = await withRows(open("objectives").map((n) => row(n, { awaits_college: ["objectives"] }))), o4 = all.D.items.find((x) => x.id === "objectives");
  check("(S) ⭐ once colleges hold it, the job reads as waiting on the college, at the same size and place, and still on COBI's list", holds(all.D, all.H).length === 0 && o4.waits_on === "college" && courses(o4) === courses(obj) && o4.list_n === obj.list_n && o4.list === "cobi", [o4.waits_on, courses(o4), o4.list_n]);

  /* ── (N) not known ── */
  check("(N) a job whose size cannot be read says null, and never zero", Z.of(null) === null && Z.of({ colleges: ["No Such College, S881"] }) === null && items.every((x) => x.size === null || x.size.courses >= 0), items.filter((x) => x.size === null).map((x) => x.id));
  const blank = SIZES.load(process.cwd(), { "kb/status/commons_data.json": null });
  check("(N) ⭐ with the live counts missing, a college's size is not known, never an average", blank.of({ colleges: [names[0]] }) === null);

  let fail = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "\n     " + String(JSON.stringify(why)).slice(0, 600))); if (!ok) fail++; });
  console.log(results.length - fail + "/" + results.length + " passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
