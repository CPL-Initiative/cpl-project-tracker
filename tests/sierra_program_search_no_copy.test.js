// search_college_programs reads the table, never a copy of it (S521, 2026-10-30).
//
// Until S521 the function copied all 22,335 rows of coci_college_programs, their
// four stored vectors and two concatenations of them, into a MATERIALIZED CTE.
// work_mem is 2 MB, so the copy went to temp files and each pass read it back:
// 9,051 pages written and 18,106 read for the six-term Orange County question,
// 35,703 and 88,246 for a 30-term call. Since 2026-10-26 the route was the
// database's largest consumer (862 calls, mean 2,014 ms, max 7,782) and smoke 7c
// timed out at ~7.5 s against the anon key's 3 s. Reading the table itself writes
// no temp page. This test pins that, and that the migration applies exactly the
// source file's block:
//
//   1. The function body keeps no program aside and concatenates no vector. Its
//      one MATERIALIZED step, q4 (S880), is one row of four queries.
//   2. The counts and the match read public.coci_college_programs directly, and a
//      count tests both halves of a surface where the copy tested their
//      concatenation.
//   3. The newest migration's function block is the source file's, character
//      for character; S521's rollback is the copy version it replaced.
//   4. No count is grouped. The first S521 apply grouped by the tsquery too, and
//      the sort that forced spilled more than the copy had (52,999 temp pages,
//      6.8 s on 30 terms). Since S880 each word has its own two counts, from the
//      indexes (tests/sierra_program_search_indexes.test.js).
//
// Run from repo root: `npm test` (or `node tests/sierra_program_search_no_copy.test.js`).
const fs = require("fs");
const path = require("path");

const read = (p) => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
const SRC = read("chatbox/supabase_search_college_programs.sql");
// The newest migration of the function: s521 (no copy), s521b (DF grouped by ord), then s880 (counts from the indexes).
const MIG = read("kb/migrations/2026-12-29_s880_program_search_indexes.sql");
const RB = read("kb/migrations/2026-10-30_s521_search_college_programs_no_copy_rollback.sql");

const results = [];
function check(name, cond) { results.push([name, !!cond]); }

function fnBlock(text) {
  const f = text.indexOf("create or replace function public.search_college_programs(");
  const e = f === -1 ? -1 : text.indexOf("$function$;", f);
  return e === -1 ? "" : text.slice(f, e + "$function$;".length);
}
function bodyOf(block) {
  const b = block.indexOf("as $function$");
  const e = block.lastIndexOf("$function$;");
  return b === -1 || e === -1 ? "" : block.slice(b + "as $function$".length, e);
}
// Comment text names the old copy on purpose (NO COPY); the checks read code only.
const code = (s) => s.split("\n").map((l) => l.replace(/--.*$/, "")).join("\n");

const src = fnBlock(SRC);
const body = code(bodyOf(src));
check("(1) the function body is found", body.length > 1000);
const kept = [...body.matchAll(/(\w+)\s+as\s+materialized\s*\(([\s\S]*?)\n {4}\)/gi)];
check("(1) ⚠ the one MATERIALIZED step is q4, and it reads no program (a copy of the table spills past work_mem to temp)",
  (body.match(/\bmaterialized\b/gi) || []).length === 1 && kept.length === 1 && kept[0][1] === "q4"
  && /\bfrom sel\s*$/.test(kept[0][2]) && !/coci_college_programs|\bp\./.test(kept[0][2]));
check("(1) ⚠ no vector concatenation (te || ts built a new tsvector per row)",
  !/tsv_\w+\s*\|\|\s*\w+\.tsv_/.test(body));
check("(1) no CTE named tv, and nothing reads tv.", !/\btv\s+as\b/.test(body) && !/\btv\./.test(body));

const squash = (s) => s.replace(/\s+/g, " ");
const counts = squash(body).split("(select count(*) as n from public.coci_college_programs p where ").length - 1;
check("(2) each count reads the table itself: title and code, for a phrase and for any other term", counts === 4);
check("(2) the ranked match reads the table itself: q4 join public.coci_college_programs p",
  /from q4 join public\.coci_college_programs p\b/.test(body));
check("(2) a non-phrase term counts on the title surface when either title vector matches",
  squash(body).includes("where p.tsv_title_en @@ tm.q or p.tsv_title_simple @@ tm.q) title"));
check("(2) …and on the code surface when either code vector matches",
  squash(body).includes("where p.tsv_code_en @@ tm.q or p.tsv_code_simple @@ tm.q) code"));
check("(2) ⚠ no count is grouped (a tsquery has no hash opclass: grouping by q sorts every term-row pair and spills)",
  !/\bgroup\s+by\b/i.test(body));
check("(2) sel takes q and kind back from terms by ordinal",
  /from df join terms tm on tm\.ord = df\.ord/.test(body));
check("(2) a phrase still counts on the english vectors alone",
  squash(body).includes("where p.tsv_title_en @@ tm.q) title") && squash(body).includes("where p.tsv_code_en @@ tm.q) code"));

check("(3) ⚠ the migration applies exactly the source file's function block", fnBlock(MIG) === src && src.length > 0);
check("(3) the migration changes nothing else (the function and its four indexes, no DROP, no ALTER)",
  (code(MIG).match(/\bcreate\b/gi) || []).length === 5 && (code(MIG).match(/\bcreate index if not exists\b/gi) || []).length === 4
  && !/\b(drop|alter)\b/i.test(code(MIG)));
check("(3) S521's rollback is the copy version (its body holds the materialized tv)",
  /with tv as materialized/.test(bodyOf(fnBlock(RB))));
check("(3) S521's rollback keeps the same signature",
  fnBlock(RB).slice(0, fnBlock(RB).indexOf(")")) === src.slice(0, src.indexOf(")")));

let pass = 0;
for (const [n, ok] of results) { console.log((ok ? "PASS" : "FAIL") + "  " + n); if (ok) pass++; }
console.log(`\n${pass}/${results.length} assertions passed`);
process.exit(pass === results.length ? 0 : 1);
