// ENGL C1000E gets its own card (S880): the one row of June 12 that folds it into ENGL C1000 leaves, and no later pass
// can fold one official number into another.
//
// WHY. The June auto-merge joined two common course numbers because they share a title. Common course numbering keeps the
// course with embedded support apart (Sam, 2026-11-14: "CCN structures should be our gold standard"). This pins the pair:
// one guarded statement that deletes exactly that row, and an undo that puts back the same row and overwrites nothing.
//
// Run from repo root: `npm test` (or `node tests/engl_c1000e_own_card.test.js`).
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const code = (s) => s.split("\n").filter((l) => !/^\s*--/.test(l)).join("\n");
const NAME = "kb/migrations/2026-12-30_s880_engl_c1000e_own_card";
const all = read(NAME + ".sql"), fwd = code(all), back = code(read(NAME + "_rollback.sql"));
let bad = 0;
const ok = (what, yes, why) => { if (!yes) bad++; console.log((yes ? "ok   " : "FAIL ") + what + (yes ? "" : "  " + (why || ""))); };

ok("(a) one statement, which deletes and never inserts or updates",
  (fwd.match(/;/g) || []).length === 1 && (fwd.match(/delete from public\.kb_curation/g) || []).length === 1
  && !/\binsert\b|\bupdate\b|\btruncate\b|\bdrop\b|\$\$/i.test(fwd));
ok("(b) it declares one row, so the runner keeps a copy and stops at any other count",
  /^-- declared-rows: public\.kb_curation 1$/m.test(all));
ok("(c) the delete names the row whole and hangs on the guard",
  /where g\.ok and k\.course_id = 'ENGL C1000E' and k\.field = 'merge_into' and k\.reviewer_email = 'automerge-v1@bot'/.test(fwd));
ok("(d) the guard asks for that value, reviewer and time, and no validation",
  /t\.value = 'ENGL C1000' and t\.reviewer_email = 'automerge-v1@bot'/.test(fwd)
  && /t\.reviewed_at::timestamptz = '2026-06-12T22:47:01\.69179\+00:00'::timestamptz/.test(fwd)
  && /t\.validated_at is null and t\.validated_by is null\) = 1/.test(fwd));
ok("(e) a person's row on either number, or one that names them in a merge, stops it",
  /p\.reviewer_email not like '%@bot'/.test(fwd) && /p\.course_id in \('ENGL C1000E', 'ENGL C1000'\)/.test(fwd)
  && /'merge_into', 'unified_title_merge_confirm', 'merge_dismissed'\) and p\.value like '%ENGL C1000%'/.test(fwd)
  && /\(select n from person\) = 0/.test(fwd) && /\(select n from inward\) = 0 as ok/.test(fwd));
ok("(f) a failed guard raises, so nothing is written", /else \('refused by the guard: /.test(fwd) && /::int::text::jsonb/.test(fwd));
ok("(g) the undo puts back the same row and overwrites nothing",
  /values \('ENGL C1000E', 'merge_into', 'ENGL C1000', 'automerge-v1@bot', '2026-06-12T22:47:01\.69179\+00:00', null, null\)/.test(back)
  && /on conflict \(course_id, field\) do nothing/.test(back) && !/delete|update/i.test(back));

// the planner that wrote the row: two official numbers with one title stay for a person
const py = spawnSync("python3", ["-c", [
  "import sys, json; sys.path.insert(0, 'kb')",
  "import _auto_merge_worklist as w",
  "m = lambda i, k: {'id': i, 'k': k}",
  "print(json.dumps([w.two_official([m('ENGL C1000', 'CCN-ID'), m('ENGL C1000E', 'CCN-ID'), m('ENGL M1001', 'M-ID')]),",
  "  w.two_official([m('ENGL C1000', 'CCN-ID'), m('ENGL M1001', 'M-ID')]), w.two_official([m('ENGL 100', 'C-ID'), m('ENGL C1000', 'CCN-ID')])]))",
].join("\n")], { cwd: ROOT, encoding: "utf8" });
let got = [];
try { got = JSON.parse(py.stdout); } catch (e) { /* the check below prints the error */ }
ok("(h) the planner names two official numbers in a group", JSON.stringify(got[0]) === '["ENGL C1000","ENGL C1000E"]', py.stderr.slice(-200));
ok("(i) one official number and an M-ID still join", JSON.stringify(got[1]) === "[]");
ok("(j) a C-ID and a common course number are two official numbers", JSON.stringify(got[2]) === '["ENGL 100","ENGL C1000"]');
const loop = read("kb/_auto_merge_worklist.py");
ok("(k) and the plan leaves such a group to a person, before it picks a target",
  loop.indexOf("if two_official(mem):") > 0 && loop.indexOf("if two_official(mem):") < loop.indexOf("cands = sorted("));

console.log(bad ? bad + " failure(s)" : "all pass");
process.exit(bad ? 1 : 0);
