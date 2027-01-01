// The local subject codes whose own printed name points to another common subject (commons_jobs.js, the codenames round). One statewide answer for a
// code covers every college that uses its letters, so Political Science sat under Ethnic Studies wherever the letters were PS.
//   (A) ⭐ on the filed data, the round holds exactly the codes a second count finds, with the same courses;
//   (B) ⭐ each condition of the rule, on made-up colleges: the statewide answer only, credit courses, 3 colleges, 3 times as many;
//   (C) ⭐ two readings, where the name points and where the code sits, with confidences that add to 100 and counts that are true;
//   (D) the Local subject codes list marks the same rows, and a code looked up by its letters shows the same two readings, college by college.
const fs = require("fs"), J = require("../commons_jobs.js");
let n = 0, ok = 0;
function check(name, pass, got) { n++; if (pass) ok++; console.log((pass ? "ok   " : "FAIL ") + name + (pass || got === undefined ? "" : "  [" + String(got).slice(0, 300) + "]")); }
const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const LOCAL = "kb/status/local_subject_titles.json", R = J.rounds.codenames, files = J.JOBS.codenames.files;

/* The second count, written apart from the page: words in place of letters, and a plain table of college and subject for each name. */
function second(T) {
  const rows = T.colleges.flatMap((c) => c.rows.map((r) => Object.assign(Object.fromEntries(T.columns.map((k, i) => [k, r[i]])), { slug: c.slug })));
  const words = (s) => (s || "").toLowerCase().replace(/&/g, " and ").match(/[a-z0-9]+/g) || [], key = (s) => words(s).join("");
  const said = new Map();
  for (const r of rows) if (r.common && r.credit_courses && key(r.printed_name) && r.title_state !== "not_a_subject") { const k = key(r.printed_name) + ">" + r.common; if (!said.has(k)) said.set(k, new Set()); said.get(k).add(r.slug); }
  return rows.filter((r) => {
    if (!r.common || r.common_source !== "statewide_filing" || !r.credit_courses || r.title_state === "not_a_subject" || !key(r.printed_name)) return false;
    const mine = (said.get(key(r.printed_name) + ">" + r.common) || new Set()).size;
    const most = Math.max(0, ...[...said].filter(([k]) => k.split(">")[0] === key(r.printed_name) && k.split(">")[1] !== r.common).map(([, v]) => v.size));
    return most >= 3 && most >= 3 * mine;
  }).map((r) => r.slug + "|" + r.code + "|" + r.credit_courses).sort();
}
const F = {}; files.forEach((f) => { F[f] = read(f); });
const got = R.items(F), flat = got.flatMap((x) => x.open.map((o) => o.slug + "|" + o.code + "|" + o.n)).sort(), want = second(F[LOCAL]);
check("(A) ⭐ the round holds the codes a second count finds, " + want.length + " of them", flat.join() === want.join(), flat.filter((x) => !want.includes(x)).concat(want.filter((x) => !flat.includes(x))).join(" "));
const fig = R.figures(F);
check("(A) and its figures add up, one item for each college's code", fig.n === want.length && got.length === want.length && fig.colleges === new Set(want.map((x) => x.split("|")[0])).size && fig.courses === want.reduce((t, x) => t + Number(x.split("|")[2]), 0), JSON.stringify(fig));

/* Made-up colleges. Each row: college, code, printed name, common subject, where it comes from, credit courses, what is said of the name. */
function made(rows) {
  const T = { columns: ["code", "printed_name", "common", "discipline", "common_source", "credit_courses", "title_state"], colleges: [] };
  rows.forEach(([slug, code, name, common, from, credit, state]) => { let c = T.colleges.find((x) => x.slug === slug); if (!c) T.colleges.push(c = { slug, college: slug.toUpperCase() + " College", rows: [] }); c.rows.push([code, name, common, "", from, credit, state || "catalog"]); });
  return Object.assign({}, F, { [LOCAL]: T });
}
const DANC = (slugs) => slugs.map((s) => [s, "DANC", "Dance", "DANC", "subject_map", 5]), keys = (rows) => R.items(made(rows)).map((x) => x.key + " @" + x.open.map((o) => o.slug).join("+")).join();
const odd = ["z", "DA", "Dance", "DENT", "statewide_filing", 27];
check("(B) ⭐ three colleges file the name elsewhere, one here: it is in the round", keys(DANC(["a", "b", "c"]).concat([odd])) === "DA, Z College @z", keys(DANC(["a", "b", "c"]).concat([odd])));
check("(B) ⭐ two colleges are too few", keys(DANC(["a", "b"]).concat([odd])) === "");
check("(B) ⭐ a college with only noncredit courses under the name is no third (COBIx on #5521)", keys(DANC(["a", "b"]).concat([["c", "DANC", "Dance", "DANC", "subject_map", 0], odd])) === "");
check("(B) ⭐ a code with no common subject has none to argue against (COBIx on #5521)", keys(DANC(["a", "b", "c"]).concat([["z", "DA", "Dance", "", "statewide_filing", 27]])) === "" && keys([["a", "DANC", "Dance", "DANC", "subject_map", 5], ["z", "DA", "Dance", "", "statewide_filing", 27]]) === "");
check("(B) ⭐ five against two is not three times as many", keys(DANC(["a", "b", "c", "d", "e"]).concat([odd, ["y", "DA", "Dance", "DENT", "statewide_filing", 3]])) === "");
check("(B) ⭐ six against two is, and each college is its own item", keys(DANC(["a", "b", "c", "d", "e", "f"]).concat([odd, ["y", "DA", "Dance", "DENT", "statewide_filing", 3]])) === "DA, Z College @z,DA, Y College @y");
for (const [what, i, v] of [["a person's answer stands", 4, "person"], ["COBI's own pick stands", 4, "cobi"], ["no credit course, nothing to file", 5, 0], ["a code marked as not a subject stays out", 6, "not_a_subject"]]) { const r = odd.slice(); r[i] = v; check("(B) ⭐ " + what, keys(DANC(["a", "b", "c"]).concat([r])) === "", keys(DANC(["a", "b", "c"]).concat([r]))); }
check("(B) an ampersand reads as and", keys(["a", "b", "c"].map((s) => [s, "ENV", "Health and Safety", "BIOL", "subject_map", 2]).concat([["z", "HS", "Health & Safety", "HIST", "statewide_filing", 4]])) === "HS, Z College @z");

const one = R.items(made(DANC(["a", "b", "c"]).concat([odd])))[0];
check("(C) ⭐ the first reading is where the name points, the second where the code sits", one.reads.map((r) => r.to[0]).join(" | ") === "Dance | Dental Technology", JSON.stringify(one.reads));
check("(C) ⭐ their confidences add to 100, and the reason counts the colleges", one.reads[0].conf === 75 && one.reads[1].conf === 25 && /^3 colleges file this name under DANC Dance, and 1 under DENT$/.test(one.reads[0].why), JSON.stringify(one.reads));
check("(C) on the filed data every item has two different readings", got.every((x) => x.reads.length === 2 && x.reads[0].to[0] !== x.reads[1].to[0] && x.reads[0].conf + x.reads[1].conf === 100), got.filter((x) => x.reads.length !== 2).map((x) => x.key).join());

const listed = J.localCodes.rows(F).filter((r) => r.elsewhere).map((r) => r.slug + "|" + r.code + "|" + r.credit).sort();
check("(D) ⭐ the list marks the same rows", listed.join() === want.join(), listed.length + " against " + want.length);
const low = J.localCodes.rows(F).filter((r) => r.elsewhere);
check("(D) ⭐ its confidence is the share of colleges that file the name where it sits, never 100", low.length > 0 && low.every((r) => r.sure === 100 - Math.round(100 * r.elsewhere.n / (r.elsewhere.n + r.elsewhere.own)) && r.sure <= 25), low.filter((r) => r.sure > 25).map((r) => r.code + " " + r.sure).join());
const G = {}; J.JOBS.codes.files.forEach((f) => { G[f] = read(f); });
const seen = got.map((x) => { const o = x.open[0], f = J.JOBS.codes.pick(G).find(o.code + ", " + o.college, {})[0]; return !f || JSON.stringify(f.reads.map((r) => r.to)) !== JSON.stringify(x.reads.map((r) => r.to)) || f.two !== x.two ? o.code + ", " + o.college : ""; }).filter(Boolean);
check("(D) ⭐ Find shows the same two readings for each of them", got.length > 0 && !seen.length, seen.length + ": " + seen.slice(0, 4).join("; "));
const mix = J.JOBS.codes.pick(made(DANC(["a", "b", "c", "d", "e", "f"]).concat([odd, ["y", "DA", "Dance", "HIST", "person", 3]]))).find("DA", {});
check("(D) ⭐ two colleges with two different answers are two items, each with its own", mix.length === 2 && mix.map((x) => x.open[0].slug + ": " + x.reads.map((r) => r.to[0]).join("|")).sort().join("; ") === "y: History; z: Dance|Dental Technology", JSON.stringify(mix.map((x) => [x.key, x.reads])));
console.log(ok + "/" + n + " checks passed"); process.exit(ok === n ? 0 : 1);
