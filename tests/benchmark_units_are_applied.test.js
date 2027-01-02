// The statewide benchmarks count MAP's APPLIED units, and say so (2027-01-01).
//
// live_metrics.json takes its units from the Units field of MAP's public dashboard feed. That field is the units applied to
// students' plans. A college's own page and the college report called it eligible, so 13 colleges whose students are eligible for 403
// to 45,402 units, with none applied yet, read "eligible units: 0": a true zero under the wrong name. The word is Sam's of
// 2026-12-06 (the public term is Applied units, never Eligible units).
//
// What fails here:
//  (a) the feed's units stop being the applied ones, by the repository's own files, so the word is wrong again;
//  (b) one of the five benchmarks, as a college's page is given them, or the college report calls them eligible (the page's
//      own panel is read in tests/cpl_pathways_mine.test.js);
//  (c) a figure the file does not hold is read as a zero: such a college has no standing to print.
// Run: node tests/benchmark_units_are_applied.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");
const results = [];
function check(name, ok, detail) { results.push([name, !!ok, detail]); }

const LIVE = JSON.parse(fs.readFileSync("live_metrics.json", "utf8"));
const html = fs.readFileSync("index.html", "utf8");
// The college analysis table's rows, as the page carries them: map_eligible_units and map_applied_units are the student
// totals of the same night (map_dash_student_totals_daily).
const from = html.indexOf("[", html.indexOf("COLLEGE_ACTIVITY_DATA"));
const ROWS = JSON.parse(html.slice(from, html.indexOf("];", from) + 1));
const both = (r) => typeof r.map_eligible_units === "number" && typeof r.map_applied_units === "number";
const fed = {};
Object.keys(LIVE.tiers).forEach((k) => ((LIVE.tiers[k] || {}).colleges || []).forEach((c) => { fed[c.college] = c; }));

// ── (a) what the feed's units are ──
const told = ROWS.filter((r) => both(r) && fed[r.college] && Math.abs(r.map_eligible_units - r.map_applied_units) > 1);
const near = told.filter((r) => Math.abs(fed[r.college].units - r.map_applied_units) < Math.abs(fed[r.college].units - r.map_eligible_units));
const none = told.filter((r) => fed[r.college].units === 0 && r.map_eligible_units > 0);
// The page leaves the student totals out on a night they are stale (excel_to_dashboard.py, default_credit_by_name); then
// there is nothing to compare. A night's drift between the two reads moves no college or one; a feed that turned to eligible
// credits would move nearly all of them.
const away = !ROWS.some(both);
check("the two sources hold the same colleges", away || told.length > 80, told.length);
check("⭐ (a) the benchmark's units are MAP's applied units, not its eligible ones", away || near.length >= 0.95 * told.length, near.length + " of " + told.length);
check("⭐ (a) and a zero among them is true: nothing is applied there", none.filter((r) => r.map_applied_units >= 1).length <= 1, none.map((r) => [r.college, r.map_applied_units]));

// ── the page's own readers ──
const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", { url: "https://example.org/", runScripts: "dangerously" });
const w = dom.window, d = w.document;
w.fetch = (u) => (/live_metrics\.json/.test(String(u)) ? Promise.resolve({ ok: true, json: () => Promise.resolve(LIVE) }) : Promise.resolve({ ok: true, json: () => Promise.resolve([]) }));
w.COLLEGE_ACTIVITY_DATA = w._caAllData = w._caFilteredData = ROWS;
w.CPL_FUNDING = { colleges: Object.keys(fed).map((college) => ({ college })) };
["college_short_names.js", "college_briefing.js", "cpl_writer.js", "college_report_generator.js"].forEach((f) => { const s = d.createElement("script"); s.textContent = fs.readFileSync(f, "utf8"); d.body.appendChild(s); });
const M = w.CPL_COLLEGE_BRIEFING;

(async () => {
// ── (b) the words ──
const first = Object.keys(fed)[0], five = M._tierStanding(LIVE, first).criteria, words = five.map((c) => [c.label, c.short, c.noun].join(" | "));
check("the five benchmarks are there, each with its words", five.length === 5 && five.every((c) => c.label && c.short && c.noun), words);
check("⭐ (b) no benchmark calls its units eligible", !/eligible/i.test(words.join(" ")), words.filter((x) => /eligible/i.test(x)));
check("⭐ (b) the three that count the feed's units say applied, in every form of their words", [1, 2, 3].every((i) => (words[i].match(/applied units/gi) || []).length === 3), words);
const zero = none[0] && none[0].college || first, given = (await M.facts(zero)).benchmarks || {}, told5 = (given.criteria || []).map((c) => [c.label, c.short, c.noun, c.actual].join(" | ")).join(" · ");
check("⭐ (b) a college's page is given the benchmarks as applied units, never eligible ones", (given.criteria || []).length === 5 && /applied units/i.test(told5) && !/eligible/i.test(told5), told5);
check("(b) with the college's own figure, a true zero included", given.criteria && given.criteria[1].actual === Math.round(fed[zero].units).toLocaleString(), [zero, given.criteria && given.criteria[1]]);
const R = w.CPL_COLLEGE_REPORT, pick = ROWS.filter((r) => r.college === zero)[0];
const tiers = {}, all = { count: ROWS.length };
["Leading", "Advancing", "Inactive"].forEach((t) => { tiers[t] = { count: 1, eligible_units_avg: 777 }; });
all.eligible_units = 888; all.eligible_units_avg = 8;
const brief = R.buildPrompt({ colleges: [pick], audience: {} }, { tiers, statewide: all }, {});
const calls = brief.split("\n").filter((l) => /eligible/i.test(l) && /\b(777|888)\b|^- Eligible units/.test(l));
check("⭐ (b) the college report gives the feed's units as applied", calls.length === 0 && /^- Applied units: 888 /m.test(brief) && /\| Applied units: 777 \|/.test(brief) && /^- Applied units: [\d,]+ \| Transcribed: /m.test(brief), calls.slice(0, 3));
check("(b) where the report says eligible, the figure is MAP's eligible units", new RegExp(" of " + Math.round(pick.map_eligible_units).toLocaleString() + " eligible units transcribed").test(brief) || !(pick.map_eligible_units > 0), brief.split("\n").filter((l) => /eligible/i.test(l)).slice(0, 3));

// ── (c) unknown is not zero ──
const one = (more) => ({ tiers: { leading: { colleges: [] }, inactive: { colleges: [] }, advancing: { colleges: [Object.assign({ college: "Example College", students: 900, units: 4000, avgUnits: 4.4, transcribedUnits: 100, transcriptionRate: 2.5, avgTranscribed: 0.1, criteriaMetCount: 2 }, more)] } } });
const whole = M._tierStanding(one({}), "Example College"), held = [];
["students", "units", "avgUnits", "transcribedUnits", "avgTranscribed"].forEach((k) => [null, undefined, ""].forEach((v) => { const t = M._tierStanding(one({ [k]: v }), "Example College"); if (t) held.push([k, String(v), t.criteria.map((c) => c.actual)]); }));
check("(c) a college with all five figures has its standing", whole && whole.met === 2 && whole.total === 5 && !whole.mismatch);
check("⭐ (c) a figure the file does not hold gives no benchmark at all, never a zero", held.length === 0, held.slice(0, 3));
const naught = M._tierStanding(one({ units: 0, avgUnits: 0, transcribedUnits: 0, avgTranscribed: 0, criteriaMetCount: 1 }), "Example College");
check("(c) a zero the file does hold still reads 0", naught && naught.criteria[1].actual === "0" && naught.criteria[1].met === false);

let bad = 0;
results.forEach(([n, ok, detail]) => { if (!ok) bad++; console.log((ok ? "PASS  " : "FAIL  ") + n + (ok || detail === undefined ? "" : "  — " + JSON.stringify(detail).slice(0, 900))); });
console.log(`\n${results.length - bad}/${results.length} checks passed: the benchmarks count applied units`);
process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
