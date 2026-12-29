// The jobs of College Collections (commons_jobs.js; Sam, 2026-12-25: "Prompt Courses bot" in place of "Open the job", and
// every clickable path leads to a live COBI view).
//
// WHAT THIS GUARDS:
//   (1) every job on the Priority List, and every job id the front page can add, has a home list, so no job is a dead end;
//   (2) a job the list can filter names its rows by M-ID, the code the Courses list carries;
//   (3) the prompt names the job's own bot and the list filtered to the job, and carries no old address;
//   (4) the bot link is the one scheme with a UUID, never another kind of link.
// Run from repo root: node tests/commons_jobs.test.js
const fs = require("fs");
const J = require("../commons_jobs.js");
const results = [];
function check(n, c, why) { results.push([n, !!c, why]); }
const json = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const P = json("kb/status/priority_items.json");
const LISTS = JSON.parse(fs.readFileSync("commons_canonical_lists.js", "utf8").match(/var TABS = (\[[^\]]*\])/)[1]);
const OLD = /#(coci-lookup|exhibits\/list|commons\/(subjects|jobs|card|bar)|collect|unified-courses)\b/;

(async function () {
  const front = Array.from(new Set((fs.readFileSync("commons_front.js", "utf8").match(/add\(\{ key: "[a-z]+-?"/g) || []).map((x) => x.match(/"(.*)"/)[1]).map((k) => (/-$/.test(k) ? k + "1" : k))));
  check("the front page's job ids were found", front.length > 20, front.length);
  const homeless = front.concat(P.items.map((i) => i.id)).filter((id) => !J.entry(id) || LISTS.indexOf(J.entry(id).list) < 0);
  check("(1) every job id has a home list", !homeless.length, homeless.join(" "));
  for (const it of P.items) {
    const r = await J.read(it.id, (f) => Promise.resolve(json(f)));
    check("(2) " + it.id + ": its files read", !r.failed);
    /* A course taught at one college has its own shape of M-ID, two digits and two letters (MUSC M10AE). */
    /* Shape only: a re-mint on main may move an id before the job's file is rebuilt, and the page says how many are not on the list. */
    if (it.id === "nosubj") {
      const rows = {}; Object.values(json("kb/unified_titles.json")).forEach((v) => { rows[v.unified_title] = 1; });
      check("(2) nosubj: its rows are credential titles on the Exhibits list, each once", J.entry(it.id).list === "exhibits" && r.keys.length > 0 && r.keys.every((k, i) => rows[k] && r.keys.indexOf(k) === i), r.keys.filter((k) => !rows[k]).slice(0, 3).join(", "));
    } else if (r.keys) check("(2) " + it.id + ": its rows are M-IDs, each once", J.entry(it.id).list === "courses" && r.keys.every((k, i) => /^[A-Z&]+ M\d{2}(\d{2}[A-Z]*|[A-Z]{2})$/.test(k) && r.keys.indexOf(k) === i), r.keys.filter((k) => !/^[A-Z&]+ M\d{2}(\d{2}[A-Z]*|[A-Z]{2})$/.test(k)).slice(0, 3).join(", "));
    const t = J.prompt(it), b = J.bot(it);
    check("(3) " + it.id + ": the prompt opens with its bot", t.indexOf(it.owner_bot.area) >= 0 && t.split("\n")[0].indexOf(it.owner_bot.area + " bot") >= 0, t.split("\n")[0]);
    check("(3) " + it.id + ": the prompt names the filtered list and no old address", t.indexOf(J.address(it.id) + " ") > 0 && !OLD.test(t), (t.match(OLD) || [])[0]);
    check("(4) " + it.id + ": the bot link", /^grokbot:\/\/app\/v1\/agent\?id=[0-9a-f-]{36}$/.test(b.href), b.href);
  }
  check("(4) a bad id makes no link", J.bot({ owner_bot: { area: "Courses", id: "javascript:alert(1)" } }).href === "");
  /* One home for the rulings (step 4): the front page reads commons_jobs.js, and holds no reader of its own to drift. */
  /* Every job reads its rulings through the one table: unsure is no ruling, so its item stays on the list. */
  const fold = (n) => ({ college: "College " + n, course: "ART " + n, from_mid: "ARTS M100" + n, target: "ART 110", title: "Art " + n }), X = { flagged_for_review: [fold(1), fold(2)], emptied_mids: [{ mid: "ARTS M1001" }, { mid: "ARTS M1002" }] };
  const picked = (id, rulings) => J.JOBS[id].pick({ "kb/reference/cid_pattern_folds.json": X, [J.rules.jobs[id].file]: { rulings } }).keys.join();
  check("(2) \u2b50 a word that is no ruling keeps its item on a fold job's list, and a ruling takes it off",
    picked("foldlook", [Object.assign({ ruling: "unsure" }, fold(1)), Object.assign({ ruling: "keep" }, fold(2))]) === "ARTS M1001" &&
    picked("foldretire", [{ mid: "ARTS M1001", ruling: "unsure" }, { mid: "ARTS M1002", ruling: "retire" }]) === "ARTS M1001",
    picked("foldlook", [Object.assign({ ruling: "unsure" }, fold(1))]) + " | " + picked("foldretire", [{ mid: "ARTS M1001", ruling: "unsure" }]));
  const FRONTSRC = require("fs").readFileSync(require("path").join(__dirname, "..", "commons_front.js"), "utf8"), RL = J.rules;
  check("the front page reads the rulings from the job table and keeps no reader of its own", /CPL_COMMONS_JOBS\.rules/.test(FRONTSRC) && !/function foldRulings|_CID_FOLD_LOOK::"|foldretire_rulings\.json",/.test(FRONTSRC));
  const merged = RL.merge(RL.jobs.misfile, [{ mid: "A", ruling: "move", at: "2026-12-01T00:00:00Z" }, { mid: "A", ruling: "keep", at: "2026-12-02T00:00:00Z", live: true }, { mid: "B", ruling: "unsure", at: "2026-12-02T00:00:00Z" }]);
  check("the latest ruling on an item stands, and a word that is no ruling drops nothing", merged.by.A.ruling === "keep" && RL.ruled(RL.jobs.misfile, merged, "A") && !RL.ruled(RL.jobs.misfile, merged, "B"));
  let pass = 0;
  results.forEach(([n, ok, why]) => { if (!ok) console.log("FAIL " + n + (why == null ? "" : "\n     " + why)); else pass++; });
  console.log(pass + "/" + results.length + " checks passed");
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
