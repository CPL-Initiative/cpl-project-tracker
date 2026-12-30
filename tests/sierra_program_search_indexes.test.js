/* Sierra's program search answers from an index on each vector it searches by.
 *
 * WHY: search_college_programs took 2,260 ms on average, because it tested four stored vectors on all 22,335 programs for every word
 * of a question. Each vector has an index now. PostgreSQL uses one only where the query tests the bare column, so a small edit to the
 * function (a CASE, a coalesce or a to_tsvector() around it) would bring the seconds back without any error.
 * Run from repo root: `npm test` (or `node tests/sierra_program_search_indexes.test.js`).
 */
const fs = require("fs"), crypto = require("crypto"), results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const read = (p) => fs.readFileSync(p, "utf8"), M = "kb/migrations/2026-12-29_s880_program_search_indexes";
const SRC = read("chatbox/supabase_search_college_programs.sql"), UP = read(M + ".sql"), DOWN = read(M + "_rollback.sql");
const block = (s) => { const a = s.indexOf("create or replace function public.search_college_programs("); return a < 0 ? "" : s.slice(a, s.indexOf("$function$;", a) + 11); };
const plain = (s) => s.replace(/--.*$/gm, "").replace(/\s+/g, " ").replace(/\( /g, "(").replace(/ \)/g, ")");
const FN = plain(block(SRC)), T = "public.coci_college_programs";
const times = (x) => FN.split(x).length - 1;

const made = (s) => [...plain(s).matchAll(/create index if not exists (\w+) on public\.coci_college_programs using gin \((\w+)\);/g)].map((m) => m[1] + " " + m[2]);
const VECTORS = ["tsv_title_en", "tsv_title_simple", "tsv_code_en", "tsv_code_simple"];
check("four indexes are made, one on each stored vector", made(UP).length === 4 && made(UP).map((x) => x.split(" ")[1]).join() === VECTORS.join(), made(UP));
check("the function's own file makes the same four", made(SRC).join() === made(UP).join(), made(SRC));

const count = (where) => "cross join lateral (select count(*) as n from " + T + " p where " + where + ")";
check("⭐ a phrase counts on the English vector alone, title and code", times(count("p.tsv_title_en @@ tm.q")) === 1 && times(count("p.tsv_code_en @@ tm.q")) === 1);
check("⭐ any other word counts a program that either vector holds, title and code",
  times(count("p.tsv_title_en @@ tm.q or p.tsv_title_simple @@ tm.q")) === 1 && times(count("p.tsv_code_en @@ tm.q or p.tsv_code_simple @@ tm.q")) === 1);
check("each word is counted by one of the two", times("where tm.kind = 'phrase' union all") === 1 && times("where tm.kind <> 'phrase')") === 1);
check("⭐ the match reads the programs one of the four indexes finds, and no other",
  times("from q4 join " + T + " p on p.tsv_title_en @@ q4.qt_eng or p.tsv_title_simple @@ q4.qt_sim or p.tsv_code_en @@ q4.qc_eng or p.tsv_code_simple @@ q4.qc_sim where (college_filter is null or p.college = college_filter))") === 1);
const ranked = [...FN.matchAll(/case when p\.(\w+) @@ q4\.(\w+) then ts_rank_cd\(setweight\(p\.\1, '([AB])'\), q4\.\2\) else 0 end/g)].map((m) => m[1] + " " + m[2] + " " + m[3]);
check("only a vector that matches is ranked, a title above a code", ranked.join() === "tsv_title_en qt_eng A,tsv_title_simple qt_sim A,tsv_code_en qc_eng B,tsv_code_simple qc_sim B" && times("ts_rank_cd(") === 4, ranked);
// Six in the counts, four in the match, four that show where a program matched, four that guard its rank.
check("no other full-text test was added: a new one needs its own look at the indexes", times(" @@ ") === 18, times(" @@ "));
check("all the programs are read in two places: how many there are, and the likeness when no word matched",
  times("from " + T + ";") === 1 && times("from " + T + " p left join") === 2 && times(T) === 8, times(T));

const undone = block(DOWN), body = undone.slice(undone.indexOf("as $function$") + 13, undone.lastIndexOf("$function$;"));
check("⭐ the undo puts the function back as it read live before", crypto.createHash("md5").update(body).digest("hex") === "28516b079c2deec32f8e60fd962e91d5"
  && undone === block(read("kb/migrations/2026-10-30_s521b_search_college_programs_df_by_ord.sql")));
check("then drops the four indexes and nothing else", made(UP).every((x) => DOWN.includes("\ndrop index if exists public." + x.split(" ")[0] + ";")) && (DOWN.match(/\bdrop\b/gi) || []).length === 4);
check("no row is added, changed or removed", !/\b(insert|update|delete|alter|truncate|drop)\b/i.test(plain(UP)));
const bad = results.filter((r) => !r[1]);
bad.forEach((r) => console.log("FAIL  " + r[0] + "  — " + JSON.stringify(r[2] === undefined ? "" : r[2]).slice(0, 400)));
console.log((results.length - bad.length) + "/" + results.length + " checks passed: Sierra's program search and its indexes");
process.exit(bad.length ? 1 : 0);
