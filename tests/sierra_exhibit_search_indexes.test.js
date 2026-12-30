/* Sierra's exhibit search has an index for every expression it searches by.
 *
 * WHY: search_exhibits_by_topic_v2 passed its 5-second limit in 23 of 40 calls, because no index fitted its expressions and each word
 * of a question read all 12,421 exhibits. PostgreSQL uses an expression index only where the query writes the same expression, so
 * a small edit to the function would bring the seconds back without any error.
 * Run from repo root: `npm test` (or `node tests/sierra_exhibit_search_indexes.test.js`).
 */
const fs = require("fs"), results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const plain = (s) => s.replace(/--.*$/gm, "").replace(/\be\./g, "").replace(/\s+/g, " ").replace(/\( /g, "(").replace(/ \)/g, ")").replace(/, +/g, ", ");
const FN = plain(fs.readFileSync("chatbox/supabase_search_exhibits_by_topic_v2.sql", "utf8"));
const UP = fs.readFileSync("kb/migrations/2026-12-30_s880_exhibit_search_indexes.sql", "utf8"), DOWN = fs.readFileSync("kb/migrations/2026-12-30_s880_exhibit_search_indexes_rollback.sql", "utf8");
const made = [...plain(UP).matchAll(/create index if not exists (\w+) on public\.chatbox_exhibits using gin \(\((.*?)\)\);/g)].map((m) => ({ name: m[1], by: m[2] }));
const times = (x) => FN.split(x).length - 1;
check("three indexes are made", made.length === 3, made.map((m) => m.name));
const [count, english, simple] = made.map((m) => m.by);
check("⭐ the count for each word searches by the first index's expression", times("(" + count + ") @@ term_q") === 1, count);
check("⭐ the longer words by the second's", times("(" + english + ") @@ q_eng") === 1, english);
check("⭐ the short words by the third's", times("(" + simple + ") @@ q_sim") === 1, simple);
check("no other full-text search is left without an index", (FN.match(/ @@ /g) || []).length === 3, (FN.match(/ @@ /g) || []).length);
check("the undo drops each of them and nothing else", made.every((m) => DOWN.includes("drop index if exists public." + m.name + ";")) && (DOWN.match(/^drop /gm) || []).length === 3);
check("no row is added, changed or removed", !/\b(insert|update|delete|alter|truncate)\b/i.test(UP.replace(/--.*$/gm, "")));
const bad = results.filter((r) => !r[1]);
bad.forEach((r) => console.log("FAIL  " + r[0] + "  — " + JSON.stringify(r[2] === undefined ? "" : r[2]).slice(0, 400)));
console.log((results.length - bad.length) + "/" + results.length + " checks passed: Sierra's exhibit search and its indexes");
process.exit(bad.length ? 1 : 0);
