// The outlines a person finds by hand, as the CPL Commons counts them (Sam's work order of 2026-11-20, relayed by COBIx on
// #3584, comment 7038766315; the 12 courses in his comment 7039460536).
//
// WHAT THIS GUARDS (each a way the page misled Sam on his walk through the Commons), on the model and the job list that
// scripts/build_priority_items.js builds:
//   (1) ⭐ two counts for one thing: the front page said "140 cards, 13 current" where College Data Collection said
//       12. Both read the hunt file through kb/status/commons_data.json's blocked_hunt, so the job's count is the hunt's
//       still_taught_open and no typed-in figure is left in the source;
//   (3) the still-taught courses are named by college, and a college with none (set aside) is not on the to-do;
//   (6) ⭐ a filed college leaves the list and the count; with every hunted college filed there is no job.
// College Data Collection's own list of the same courses (each catalog address a link in a new tab, and "Send the PDF to
// COBI in your Grok Bot chat.") is in tests/commons_data_blocked_todo.test.js.
//
// Run from repo root: `npm test` (or `node tests/commons_outline_fixes.test.js`).
const fs = require("fs");
const B = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }

const SRC = fs.readFileSync("commons_jobs.js", "utf8") + "\n" + fs.readFileSync("commons_front.js", "utf8");
// The hunt with every still-taught course open: a fixture, so these checks hold whatever a person has answered since
// (S693: Sam answered all 12 on 2026-11-20, which emptied the live to-do).
const DATA = JSON.parse(fs.readFileSync("kb/status/commons_data.json", "utf8"));
DATA.blocked_hunt = JSON.parse(fs.readFileSync("tests/fixtures/commons_hunt_open.json", "utf8"));
const HUNT = DATA.blocked_hunt;

/* The outlines a person finds by hand (needsModel) and their job, over the committed files with the hunt changed. */
async function outlines(change) {
  const data = JSON.parse(JSON.stringify(DATA));
  if (change) change(data.blocked_hunt);
  const p = await B.loadPage({ files: { "kb/status/commons_data.json": data } }), N = p.F.needsModel(p.M);
  const jobs = JSON.parse(JSON.stringify(p.F.jobItems(p.M, N, p.M._opts || {}).filter((it) => it.key === "hunt")));
  p.w.close();
  return { O: N.outline, jobs };
}
const names = (list) => list.map((x) => x.course).join();

(async function () {
  const hunted = HUNT.colleges.filter((c) => c.hunted && !c.filed), x = await outlines(), job = x.jobs[0];

  check("(1) ⭐ the count is the hunt file's: " + HUNT.still_taught_open + " courses at " + hunted.length + " colleges",
    x.O && x.O.courses === HUNT.still_taught_open && x.O.colleges.length === hunted.length, x.O && x.O.courses + " at " + x.O.colleges.length);
  check("(1) the hunt lists 12 courses and they are the 12 the file counts", HUNT.still_taught_total === 12 && HUNT.courses.length === 12 && HUNT.still_taught_open === 12);
  check("(1) ⭐ no typed-in figure is left: the source has no outlinesBlocked, no \"140 cards\" and no \"13 current\"",
    !/outlinesBlocked/.test(SRC) && !/(^|[^\d,.])(140 cards|13 current)/.test(SRC), (SRC.match(/outlinesBlocked|(^|[^\d,.])(140 cards|13 current)/) || [""])[0]);
  /* S756: the Jobs list holds one job for the outlines a person must find, counted, opening its view in one click. */
  check("(1) ⭐ the Priority List holds one job for the hunted outlines, its count the hunt's, its view named",
    x.jobs.length === 1 && job.name === "Outlines to find by hand" && job.to === "#collect/slos" && job.n === HUNT.still_taught_open
      && job.metric === HUNT.still_taught_open + " courses at " + hunted.length + " colleges", JSON.stringify(x.jobs).slice(0, 300));

  check("(3) each hunted college carries its still-taught courses by name, and the job starts with the first of them",
    hunted.every((c) => { const o = x.O.colleges.filter((k) => k.slug === c.slug)[0]; return o && names(o.still_taught) === names(c.still_taught); })
      && job && job.first === hunted[0].college + ": " + hunted[0].still_taught.slice(0, 3).map((s) => s.course).join(", ") + ".", job && job.first);
  const aside = HUNT.colleges.filter((c) => !c.hunted);
  check("(3) a college with no still-taught course is not on the to-do", aside.length === 2 && aside.every((c) => !x.O.colleges.some((k) => k.slug === c.slug)), x.O.colleges.map((k) => k.slug).join());

  const y = await outlines((h) => { h.colleges.filter((c) => c.slug === "grossmont")[0].filed = true; });
  const gone = hunted.filter((c) => c.slug === "grossmont")[0], left = HUNT.still_taught_open - gone.still_taught.length;
  check("(6) ⭐ a filed college leaves the list, the count and the job", y.O.colleges.length === hunted.length - 1 && !y.O.colleges.some((c) => c.slug === "grossmont") && y.O.courses === left
    && y.jobs.length === 1 && y.jobs[0].metric === left + " courses at " + (hunted.length - 1) + " colleges" && !/Grossmont/.test(JSON.stringify(y.jobs)), JSON.stringify(y.jobs).slice(0, 300));
  const z = await outlines((h) => { h.colleges.forEach((c) => { c.filed = true; }); });
  check("(6) every hunted college filed: nothing waits, and the Priority List holds no outline job", z.O && z.O.courses === 0 && z.O.colleges.length === 0 && z.jobs.length === 0, JSON.stringify(z.jobs).slice(0, 200));

  results.forEach((r) => console.log((r[1] ? "PASS " : "FAIL ") + r[0] + (r[1] || !r[2] ? "" : "\n     " + r[2])));
  const failed = results.filter((r) => !r[1]).length;
  console.log("\n" + (results.length - failed) + "/" + results.length + " checks passed");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
