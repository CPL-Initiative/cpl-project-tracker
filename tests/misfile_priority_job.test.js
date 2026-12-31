// The misfile job (COBIx's placement on issue #3055, 2026-12-22): the common courses Sam held that may sit under the
// wrong common subject, as one Curate job on the Priority List, ruled in lightning rounds and never in a view of its own.
//
// WHAT THIS GUARDS, each on fixture rulings so a real ruling never turns it red:
//   (1) ⭐ with no ruling, every held course counts, the surest agreed calls lead, and the prompt carries the round's own rules
//       (ten per message, the recommendation first, departments and never TOP). Red when the job falls back to one at a time;
//   (2) ⭐ a file ruling takes its course off the count and off Start with, and reads as an act;
//   (4) an unsure, later, puts the course back;
//   (5) ⭐ every course ruled: the job needs no person, keeps its place in the list and says the next re-mint has them;
//   (7) the inventory's order: likely, split, look, each by confidence, and every row with a course.
// The answers saved in College Collections since the build are the round's to read (tests/commons_job_round.test.js).
// Run from repo root: node tests/misfile_priority_job.test.js
const fs = require("fs");
const B = require("../scripts/build_priority_items.js");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const HELD = JSON.parse(fs.readFileSync("kb/reference/misfile_held.json", "utf8"));
const ROWS = HELD.rows, N = ROWS.length, RF = "kb/reference/misfile_rulings.json";
const AT = "2026-12-22T12:00:00-08:00";
const rule = (x, ruling, extra) => Object.assign({ mid: x.mid, title: x.title, ruling: ruling, to: ruling === "keep" ? null : x.subject.length > 1 ? x.subject : x.subject[0],
  date: AT.slice(0, 10), at: AT, who: "Sam", words: "", source: "test fixture" }, extra || {});
const build = (rulings) => B.build({ files: { [RF]: { rulings: rulings } }, now: "2026-12-22T20:00:00Z", head: null });
const job = (doc) => doc.items.find((x) => x.id === "misfile");

(async function () {
  const rank = { likely: 0, split: 1, look: 2 };
  check("(7) likely, then split, then look, each by confidence", ROWS.every((x, i) => !i || rank[ROWS[i - 1].group] < rank[x.group]
    || (ROWS[i - 1].group === x.group && ROWS[i - 1].confidence >= x.confidence)));
  check("(7) every held course shows its member courses", ROWS.every((x) => x.courses.length > 0), ROWS.filter((x) => !x.courses.length).map((x) => x.mid));

  const none = job(await build([]));
  check("(1) ⭐ with no ruling every held course counts, on Sam's list, on the Courses card", none && none.n === N && none.list === "sam" && none.card === "courses"
    && none.pillar === "Curate" && none.to === "#coci-lookup/courses" && none.sam_acted.length === 0, none && [none.n, none.list, none.card]);
  check("(1) ⭐ Start with leads with the surest call both readers agree on", none && none.prompt.indexOf("\nStart with: " + ROWS[0].mid + " " + ROWS[0].title) > 0 && ROWS[0].group === "likely", none && none.prompt);
  check("(1) ⭐ the prompt carries the round's rules, not one at a time", none && /Ten courses per message/.test(none.prompt) && /recommendation and its confidence/.test(none.prompt)
    && /never a TOP code/.test(none.prompt) && /one home subject that also lists the course under the other, and a true split/.test(none.prompt) && !/Go one item at a time/.test(none.prompt));
  check("(1) owned by Courses, assisted by Subjects; the overlay is named", none && none.owner_bot.area === "Courses" && none.assist_bots.some((b) => b.area === "Subjects")
    && none.live_overlay === B.LIVE_OVERLAY.misfile && none.order.stage === 3, none && [none.owner_bot, none.assist_bots]);

  const one = job(await build([rule(ROWS[0], "move")]));
  check("(2) ⭐ a ruled course leaves the count and Start with", one && one.n === N - 1 && /; acted on 1 more: /.test(one.metric)
    && one.prompt.indexOf("Start with: " + ROWS[0].mid) < 0 && one.prompt.indexOf("Start with: " + ROWS[1].mid) > 0, one && one.metric);
  check("(2) ⭐ and reads as an act", one && one.sam_acted.length === 1 && one.sam_acted[0].what === "ruled " + ROWS[0].mid + " to " + ROWS[0].subject[0], one && one.sam_acted);

  const all = job(await build(ROWS.map((x) => rule(x, x.call === "split" ? "split" : x.call === "move" ? "move" : "keep"))));
  check("(5) ⭐ every course ruled: the job needs no person, and waits for the re-mint", all && all.list === "cobi" && all.waits_on === "cobi" && all.open_question === null && all.list_n > 0
    && /ruled, waiting for the next re-mint/.test(all.metric) && all.needs_sam.awaiting === false, all && [all.list, all.waits_on, all.list_n, all.metric]);

  const back = job(await build([rule(ROWS[0], "move"), Object.assign(rule(ROWS[0], "unsure"), { at: "2030-01-01T00:00:00Z" })]));
  check("(4) a later unsure puts the course back", back && back.n === N, back && back.n);

  let fail = 0;
  results.forEach(([n, ok, why]) => { console.log((ok ? "PASS " : "FAIL ") + n + (ok ? "" : "\n     " + JSON.stringify(why))); if (!ok) fail++; });
  console.log(results.length - fail + "/" + results.length + " passed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
