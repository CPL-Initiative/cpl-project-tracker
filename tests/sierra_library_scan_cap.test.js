// Sierra reads at most 25 library pages when no title fits the question: counted at run time (S881).
//
// COBIx on #4464: the cap's only check was a pattern over the source. This one lifts the
// library block, fetchLibraryTexts and the handler's own lines, runs them over a library of 40
// hosted pieces with fetch replaced by a counter, and counts the pages read. Each guard is then
// taken out of the lifted source, and the count must move.
//
// Run: node tests/sierra_library_scan_cap.test.js
const fs = require("fs");
const path = require("path");
const { stripTypes } = require("./lib/lift_ts");

const FN = fs.readFileSync(path.join(__dirname, "..", "chatbox", "supabase", "functions", "cpl-chat", "index.ts"), "utf8");
const results = [];
const check = (name, cond, msg) => results.push([!!cond, name + (cond ? "" : " — " + msg)]);
const between = (a, b) => {
  const i = FN.indexOf(a), j = FN.indexOf(b, i);
  if (i < 0 || j < 0) throw new Error("not found in index.ts: " + a);
  return FN.slice(i, j);
};
const DEFS = between("// ── LIBRARY BLOCK START", "// ── LIBRARY BLOCK END") + "\nconst LIBRARY_TTL_MS = 600000;\n"
  + between("const libraryTextCache", "\n") + "\n" + between("const libraryPartsCache", "\n") + "\n"
  + between("async function fetchLibraryTexts(", "\n}\n") + "\n}\n";
const SCAN = between("let libraryMatched = matchLibrary(", "const libraryContext =");

// The handler's lines, over `pieces`, for one question. Returns the pages fetched and the match.
async function scan(pieces, question, edit) {
  const body = edit ? SCAN.replace(edit[0], edit[1]) : SCAN;
  if (edit && body === SCAN) throw new Error("the guard's text moved: " + edit[0]);
  const fetched = [];
  const fetchStub = async (url) => {
    fetched.push(url);
    const p = pieces.find((x) => x.url === url);
    return { ok: true, text: async () => "<html><body><p>" + p.page + "</p></body></html>" };
  };
  const run = new Function("fetch", "libraryRows", "searchText", "trimmedQuery", "libraryColleges",
    stripTypes(DEFS) + "\nreturn (async () => {\n" + stripTypes(body) + "\nreturn { libraryMatched, max: LIBRARY_TEXT_SCAN_MAX };\n})();");
  const got = await run(fetchStub, pieces, question, question, []);
  return { fetched, matched: got.libraryMatched.map((p) => p.slug), max: got.max };
}

const BASE = "https://cpl-initiative.github.io/cpl-project-tracker/library/";
const PHRASE = "Zephyr Quorum Adult Education Consortium";
const QUESTION = "i study at " + PHRASE;
// 40 hosted pieces whose titles never fit the question, after 3 that are not hosted in the library.
const library = (holder) => [
  ...[0, 1, 2].map((i) => ({ slug: "film-" + i, title: "Film " + i, summary: "", topics: [], url: "https://example.org/film-" + i, page: "" })),
  ...Array.from({ length: 40 }, (_, i) => ({ slug: "piece-" + i, title: "Handout " + i, summary: "", topics: [],
    url: BASE + "piece-" + i + "/", page: "Plain page words here. " + (i === holder ? PHRASE + " card." : "Nothing more.") })),
];

(async () => {
  const last = await scan(library(24), QUESTION);
  check("25 of 40 pages are read", last.fetched.length === 25 && last.max === 25, `${last.fetched.length} read, cap ${last.max}`);
  check("each is read once, and only pages the library hosts",
    new Set(last.fetched).size === 25 && last.fetched.every((u) => u.startsWith(BASE)), last.fetched.slice(0, 4).join(" "));
  check("the 25th page is inside the cap: its passage is found", last.matched.join() === "piece-24", last.matched.join() || "no match");
  const past = await scan(library(25), QUESTION);
  check("the 26th is outside it: no match, and still 25 reads", past.matched.length === 0 && past.fetched.length === 25,
    `${past.fetched.length} read, matched ${past.matched.join()}`);
  const few = await scan(library(1).slice(0, 8), QUESTION);
  check("a library under the cap is read whole", few.fetched.length === 5 && few.matched.join() === "piece-1", `${few.fetched.length} read`);
  const titled = library(24);
  titled[30].title = PHRASE; titled[30].for_name = PHRASE; titled[30].for_kind = "agency";
  const t = await scan(titled, QUESTION);
  check("a piece whose title fits is read alone, with no scan", t.matched[0] === titled[30].slug && t.fetched.length === 1,
    `${t.fetched.length} read, matched ${t.matched.join()}`);

  const noCap = await scan(library(24), QUESTION, [".slice(0, LIBRARY_TEXT_SCAN_MAX)", ""]);
  check("guard off: without the cap all 40 are read, so the count above is the cap's", noCap.fetched.length === 40, `${noCap.fetched.length} read`);

  let bad = 0;
  for (const [ok, name] of results) { console.log(`${ok ? "PASS" : "FAIL"}  ${name}`); if (!ok) bad++; }
  console.log(`\n${results.length - bad}/${results.length} checks passed`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("FAIL  " + e.stack); process.exit(1); });
