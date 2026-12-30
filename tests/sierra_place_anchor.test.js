// Sierra place anchor — a county or region named in the question is an ANCHOR,
// not a college.
//
// WHY THIS TEST EXISTS
// --------------------
// Sam's test question on cpl-chat v67 (2026-09-18, chat_interactions
// 051d37b6): "I have a cna cert and I want to go to a college in orange
// county. What CNA courses at the colleges match LVN courses so I can ask for
// credit?" It went wrong three ways, all from one gap:
//
//   1. "orange" ilike-matched Orange Coast College and North Orange Continuing
//      Education, so the answer profiled two colleges nobody had asked about.
//   2. askedGeo came only from a RESOLVED college, so the county anchored
//      nothing and both catalog lists fell back to volume order; the seven LVN
//      programs she named were in Sacramento, Butte, Humboldt, Madera, Siskiyou
//      and Los Angeles counties, and the top-10 college cap never reached
//      Orange County.
//   3. "orange" and "county" — and "want", "courses", "match", "ask" — went to
//      every keyword route as live terms. The credential probes, built from the
//      first four keywords, were spent on "cna want", "want orange", "orange
//      county" and "county cna"; "lvn" was never asked, and the one CNA-to-LVN
//      precedent in MAP (Chaffey, NURVN 414) never reached the model.
//
// Two more findings rode along. `cna` had no synonym family (only a VALUE in
// the nursing families), so only titles that spell "CNA" matched; and the
// offerings builder dropped every phrase, so an LVN question reached the
// Vocational Nursing TOP (44 colleges) only where a course title spelled "LVN".
//
// Assertions here are on what retrieval BUILDS and how the context ORDERS,
// never on model prose — docs/kb-notes/methodology-assert-what-retrieval-
// returns.md. Fixtures are real rows measured live on 2026-09-18.
//
// Run from repo root: `npm test` (or `node tests/sierra_place_anchor.test.js`).
const fs = require("fs");
const { liftBlock } = require("./lib/lift_ts");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function block(label, fn) {
  try { fn(); } catch (e) { check(label + " — driver threw: " + (e && e.message), false); }
}

const SRC = fs.readFileSync("chatbox/supabase/functions/cpl-chat/index.ts", "utf8");
const SMOKE = fs.readFileSync("chatbox/smoke_test.sh", "utf8");
const SQL_P = fs.readFileSync("chatbox/supabase_search_college_programs.sql", "utf8");
const SQL_O = fs.readFileSync("chatbox/supabase_search_college_offerings.sql", "utf8");

let V = null, P = null, G = null, liftErr = null;
try {
  V = liftBlock(SRC, "const TOPIC_SYNONYMS", "// ── Topic-based exhibit search",
    ["extractTopicKeywords", "expandWithSynonyms", "singleTokenTerms", "tsQueryFromTerms", "TOPIC_SYNONYMS"]);
  P = liftBlock(SRC, "// ── Place anchor", "// Proximity band for ranking",
    ["resolveAskedPlace", "buildPlaceContext", "PLACE_ALIASES", "SUBREGIONS", "REGION_ALIASES"]);
  G = liftBlock(SRC, "// Proximity band for ranking", "// ── Live CPL contacts (v45",
    ["proximityBand", "buildOfferingsContext", "buildProgramsContext"]);
} catch (e) { liftErr = e; }
check("the vocabulary, place and geo blocks lift out of index.ts", !liftErr && V && P && G,
  liftErr && liftErr.message);

// ── Fixtures: college_geo rows, measured 2026-09-18 ──────────────────────────
const geo = (region, county) => ({ region, county });
const geoMap = new Map([
  ["Coastline Community College", geo("Orange County", "Orange")],
  ["Cypress College", geo("Orange County", "Orange")],
  ["Fullerton College", geo("Orange County", "Orange")],
  ["Golden West College", geo("Orange County", "Orange")],
  ["Irvine Valley College", geo("Orange County", "Orange")],
  ["North Orange Continuing Education", geo("Orange County", "Orange")],
  ["North Orange Continuing Education Credit", geo("Orange County", "Orange")],
  ["Orange Coast College", geo("Orange County", "Orange")],
  ["Saddleback College", geo("Orange County", "Orange")],
  ["Santa Ana College", geo("Orange County", "Orange")],
  ["Santiago Canyon College", geo("Orange County", "Orange")],
  ["Long Beach City College", geo("Los Angeles", "Los Angeles")],
  ["Rio Hondo College", geo("Los Angeles", "Los Angeles")],
  ["Citrus College", geo("Los Angeles", "Los Angeles")],
  ["Pasadena City College", geo("Los Angeles", "Los Angeles")],
  ["Mt. San Antonio College", geo("Los Angeles", "Los Angeles")],
  ["Glendale Community College", geo("Los Angeles", "Los Angeles")],
  ["East Los Angeles College", geo("Los Angeles", "Los Angeles")],
  ["Antelope Valley College", geo("Los Angeles", "Los Angeles")],
  ["Los Angeles Harbor College", geo("Los Angeles", "Los Angeles")],
  ["Chaffey College", geo("Inland Empire", "San Bernardino")],
  ["Riverside City College", geo("Inland Empire", "Riverside")],
  ["Allan Hancock College", geo("Central Coast", "Santa Barbara")],
  ["Butte College", geo("Far North", "Butte")],
  ["Sacramento City College", geo("Greater Sacramento", "Sacramento")],
  ["Laney College", geo("Bay Area", "Alameda")],
  ["San Diego City College", geo("San Diego – Imperial", "San Diego")],
  ["Calbright College Credit", geo("Statewide / Online", null)],
]);
const OC = [...geoMap.entries()].filter(([, g]) => g.county === "Orange").map(([c]) => c).sort();

const SAM_Q1 = "I have a cna cert and I want to go to a college in orange county. What CNA courses at the colleges match LVN courses so I can ask for credit?";
const SAM_Q2 = "What CNA courses match LVN courses so I can ask for credit. I don't care if they have an exhibit yet. I will request it.";

// ── 1. resolveAskedPlace ─────────────────────────────────────────────────────
block("1. a county in the question resolves", () => {
  if (!P) return;
  const p = P.resolveAskedPlace(SAM_Q1, geoMap);
  check("(1) ⭐ Sam's question resolves to Orange County", p && p.county === "Orange" && p.region === "Orange County",
    JSON.stringify(p));
  check("(1) the label is what the model reads", p && p.label === "Orange County");
  check("(1) ⭐ the place is STRIPPED from the text the college matcher sees",
    p && !/orange/i.test(p.stripped) && !/county/i.test(p.stripped), p && p.stripped);
  check("(1) …and the topic survives the strip", p && /cna/i.test(p.stripped) && /lvn/i.test(p.stripped));
  check("(1) case does not matter", (P.resolveAskedPlace("colleges in ORANGE COUNTY", geoMap) || {}).county === "Orange");
  check("(1) a two-word county resolves", (P.resolveAskedPlace("I live in los angeles county", geoMap) || {}).county === "Los Angeles");
  check("(1) ⚠ a college name that shares a word with a county does NOT resolve as a place",
    P.resolveAskedPlace("Does Orange Coast College give CPL for CPR?", geoMap) === null,
    "the county needs the word 'county' beside it; without this, every OCC question would anchor on the county and strip the college");
  check("(1) ⚠ a county name alone does not resolve — 'Riverside' is a college",
    P.resolveAskedPlace("Does Riverside teach welding?", geoMap) === null);
  check("(1) …but 'Riverside County' does, with its region",
    (() => { const r = P.resolveAskedPlace("welding programs in Riverside County", geoMap); return r && r.county === "Riverside" && r.region === "Inland Empire" && r.label === "Riverside County"; })());
  check("(1) a REGION resolves as a bare phrase, county null",
    (() => { const r = P.resolveAskedPlace("colleges in the inland empire that teach nursing", geoMap); return r && r.county === null && r.region === "Inland Empire" && r.label === "Inland Empire"; })());
  check("(1) another region", (P.resolveAskedPlace("bay area LVN programs", geoMap) || {}).region === "Bay Area");
  check("(1) ⚠ a region that is part of a college name never matches bare — 'Los Angeles' is in nine",
    P.resolveAskedPlace("Los Angeles Harbor College and NCCER", geoMap) === null);
  check("(1) alias: LA County", (P.resolveAskedPlace("LA County colleges with CNA", geoMap) || {}).county === "Los Angeles");
  check("(1) alias: the OC", (P.resolveAskedPlace("any college in the OC?", geoMap) || {}).county === "Orange");
  check("(1) the alias is word-bounded — OCC is not the OC",
    P.resolveAskedPlace("Does OCC give credit for CPR?", geoMap) === null);
  check("(1) empty text, no map, empty map all give null",
    P.resolveAskedPlace("", geoMap) === null && P.resolveAskedPlace(SAM_Q1, null) === null
    && P.resolveAskedPlace(SAM_Q1, new Map()) === null);
  check("(1) the second question carries no place of its own", P.resolveAskedPlace(SAM_Q2, geoMap) === null,
    "the prior-turn fold in the handler is what carries Orange County into it");
});

// ── 2. buildPlaceContext ─────────────────────────────────────────────────────
block("2. the place block", () => {
  if (!P) return;
  const ctx = P.buildPlaceContext(P.resolveAskedPlace(SAM_Q1, geoMap), geoMap);
  check("(2) the block names the place", /THE VISITOR'S PLACE: Orange County/.test(ctx));
  check("(2) it says a PLACE was named, not a college", /named a PLACE, not a college/.test(ctx));
  check("(2) ⭐ it lists every college in the county, from the geography table",
    OC.every((c) => ctx.includes(c)) && ctx.includes(`(${OC.length})`), ctx);
  check("(2) it forbids guessing at a catalog", /never guess at a college's catalog/.test(ctx));
  const ie = P.buildPlaceContext(P.resolveAskedPlace("nursing in riverside county", geoMap), geoMap);
  check("(2) a county whose region has a different name shows both", /Riverside County \(Inland Empire region\)/.test(ie));
  check("(2) …and lists only that county's colleges",
    ie.includes("Riverside City College") && !ie.includes("Chaffey College"));
  check("(2) no place, no block", P.buildPlaceContext(null, geoMap) === "");
});

// ── 3. the catalog builders under a place anchor ─────────────────────────────
// Real rows from search_college_programs / search_college_offerings, 2026-09-18.
const prog = (college, program_title, award, top_code, matched_via) =>
  ({ college, program_title, award, top_code, top_title: top_code === "1230.10" ? "Registered Nursing" : top_code === "1230.30" ? "Certified Nurse Assistant" : "Licensed Vocational Nursing", matched_via });
const PROGRAMS = [
  prog("Allan Hancock College", "Vocational Nursing", "A.S. Degree", "1230.20", "title+code"),
  prog("Butte College", "Licensed Vocational Nursing", "A.S. Degree", "1230.20", "title+code"),
  prog("Rio Hondo College", "Vocational Nursing", "A.S. Degree", "1230.20", "title+code"),
  prog("Sacramento City College", "Vocational Nursing", "A.S. Degree", "1230.20", "title+code"),
  prog("Saddleback College", "Licensed Vocational Nurse (LVN) to Registered Nurse (RN) 30-Unit Option", "Certificate of Achievement requiring 30S/45Q to fewer than 60S/90Q units", "1230.20", "title+code"),
  prog("Golden West College", "LVN to RN", "A.S. Degree", "1230.10", "title"),
  prog("Golden West College", "Certified Nurse Assistant", "Noncredit program", "1230.30", "title"),
  prog("Cypress College", "30-Unit Option Career Mobility: Licensed Vocational Nurse to Registered Nurse", "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units", "1230.10", "title"),
  prog("Santa Ana College", "Nursing Assistant", "Noncredit program", "1230.30", "title"),
  prog("Long Beach City College", "Nursing: Vocational/Practical", "A.S. Degree", "1230.20", "code"),
  prog("Chaffey College", "Nursing: Vocational", "A.S. Degree", "1230.20", "code"),
];
const off = (college, top_code, top_title, course_count, samples) =>
  ({ college, top_code, top_title, course_count, cid_count: 0, sample_courses: samples.map((s) => ({ code: s.split("|")[0], title: s.split("|")[1] })) });
const OFFERINGS = [
  off("Long Beach City College", "1230.20", "Licensed Vocational Nursing", 16, ["VN 220|Transition to Vocational Nursing", "VN 230|Common Health Deviations 1"]),
  off("Rio Hondo College", "1230.20", "Licensed Vocational Nursing", 8, ["VN 61|Basic Fundamentals of Nursing", "VN 78|Vocational Nursing I"]),
  off("Chaffey College", "1230.20", "Licensed Vocational Nursing", 22, ["NURVN 403|Fundamentals of Nursing", "NURVN 414|Acute Care Nursing Assistant: Vocational Nursing Foundations"]),
  off("Butte College", "1230.20", "Licensed Vocational Nursing", 12, ["VN 10|Fundamentals"]),
  off("Santa Ana College", "1230.30", "Certified Nurse Assistant", 8, ["VHLTH 101|Overview of the Nursing Assistant Training Program", "VHLTH 102|Certified Nursing Assistant (CNA) Training - Theory"]),
  off("Saddleback College", "1230.30", "Certified Nurse Assistant", 6, ["CNA 422NC|CERTIFIED NURSE ASSISTANT THEORY"]),
  off("Saddleback College", "1230.10", "Registered Nursing", 33, ["N 164L|LVN TO RN CLINICAL LAB"]),
  off("Golden West College", "1230.30", "Certified Nurse Assistant", 2, ["NURS G060N|Certified Nurse Assistant"]),
];
const LVN_ASK = { words: ["vocational", "nursing"], bridge: false };   // what askedProgram reads from "vocational nursing"
const headings = (ctx) => [...ctx.matchAll(/^## ([^\n(]+?)(?: \(|$)/gm)].map((m) => m[1].trim());

block("3. the builders lead with the place", () => {
  if (!G || !P || !V) return;
  const anchor = (() => { const p = P.resolveAskedPlace(SAM_Q1, geoMap); return { county: p.county, region: p.region, label: p.label }; })();

  const pc = G.buildProgramsContext(PROGRAMS, null, anchor, geoMap);
  const ph = headings(pc);
  check("(3) ⭐ programs: the Orange County colleges come first",
    ph.length >= 4 && ph.slice(0, 4).every((c) => geoMap.get(c) && geoMap.get(c).county === "Orange"), JSON.stringify(ph));
  // S880: the line counts by what each college has (sierra_program_count.test.js). Three of these four hold only a bridge
  // into registered nursing, and Santa Ana holds a nursing assistant program, so none is a college with an LVN program.
  const plc = G.buildProgramsContext(PROGRAMS, null, anchor, geoMap, LVN_ASK);
  check("(3) programs: the place line counts the county's colleges, a bridge apart from the program asked for",
    /### In Orange County: the catalog data lists no college with an active program of its own; 3 have only a bridge such as "/.test(plc), plc);
  check("(3) programs: the place line warns about the bridge before it is called the program asked for",
    /LVN to RN.*already hold the license/.test(pc));
  const none = G.buildProgramsContext(PROGRAMS.filter((r) => geoMap.get(r.college).county !== "Orange"), null, anchor, geoMap);
  check("(3) ⭐ programs: a county with NO matching program is told so, in words",
    /### The current program catalog data lists no college in Orange County with a matching program/.test(none), none);
  check("(3) programs: …and the nearest still follow", headings(none).length > 0);
  // The county's only rows are of the last group: Santa Ana's nursing assistant program, which the search brings and the
  // question does not ask for. The county then has no match (S880, 2026-12-30).
  const other = G.buildProgramsContext(PROGRAMS.filter((r) => geoMap.get(r.college).county !== "Orange" || r.college === "Santa Ana College"), null, anchor, geoMap, LVN_ASK);
  check("(3) ⭐ programs: a county whose colleges have only other programs is told it has none",
    /### The current program catalog data lists no college in Orange County with a matching program/.test(other) && !/### In Orange County/.test(other), other);
  check("(3) programs: …that college is not listed as a match, and the nearest with a program of their own follow",
    !headings(other).includes("Santa Ana College") && headings(other).length > 3 && !/BRIDGE|OTHER TITLES/.test(other), JSON.stringify(headings(other)));
  const noAnchor = G.buildProgramsContext(PROGRAMS, null, null, geoMap);
  check("(3) programs: without an anchor there is no place line", !/In Orange County|lists no college in/.test(noAnchor));
  const collegeAnchor = G.buildProgramsContext(PROGRAMS, "Saddleback College", { county: "Orange", region: "Orange County" }, geoMap);
  check("(3) programs: a college-derived anchor (no label) adds no place line", !/In Orange County|lists no college in/.test(collegeAnchor));

  const core = V.expandWithSynonyms(V.extractTopicKeywords(P.resolveAskedPlace(SAM_Q1, geoMap).stripped));
  const oc = G.buildOfferingsContext(OFFERINGS, null, anchor, core, geoMap);
  const oh = headings(oc);
  check("(3) ⭐ offerings: the Orange County colleges come first",
    oh.length >= 3 && oh.slice(0, 3).every((c) => geoMap.get(c).county === "Orange"), JSON.stringify(oh));
  check("(3) offerings: the place line counts the county's colleges", /### In Orange County: 3 college\(s\) teach in this area/.test(oc), oc);
  check("(3) ⭐ offerings: the Vocational Nursing course lines reach the model",
    /VN 220 Transition to Vocational Nursing/.test(oc) && /NURVN 414 Acute Care Nursing Assistant/.test(oc),
    "these rows only exist once the offerings query can express 'vocational nursing' as a phrase");
  const onone = G.buildOfferingsContext(OFFERINGS.filter((r) => geoMap.get(r.college).county !== "Orange"), null, anchor, core, geoMap);
  check("(3) ⭐ offerings: a county with NO teaching college is told so, in words",
    /### The current catalog data lists no college in Orange County teaching courses matching this/.test(onone), onone);
  const region = { county: null, region: "Inland Empire", label: "Inland Empire" };
  const ie = G.buildOfferingsContext(OFFERINGS, null, region, core, geoMap);
  check("(3) a region-only anchor counts by region", /### In Inland Empire: 1 college\(s\) teach/.test(ie), ie);
});

// ── 4. the offerings query can say a phrase ──────────────────────────────────
block("4. tsQueryFromTerms", () => {
  if (!V) return;
  check("(4) a single token is a prefix term", V.tsQueryFromTerms(["cna"]) === "cna:*");
  check("(4) ⭐ a phrase becomes an adjacency, parenthesized",
    V.tsQueryFromTerms(["nurse assistant"]) === "(nurse:* <-> assistant:*)");
  check("(4) terms are OR-joined", V.tsQueryFromTerms(["cna", "vocational nursing"]) === "cna:* | (vocational:* <-> nursing:*)");
  check("(4) blanks are dropped", V.tsQueryFromTerms(["", " ", "lvn"]) === "lvn:*");
  check("(4) singleTokenTerms survives for the v1 exhibit fallback",
    typeof V.singleTokenTerms === "function" && /singleTokenTerms\(keywords\)\.map/.test(SRC));
  check("(4) ⚠ the offerings route builds with the phrase form, not the single-token filter",
    /const tsQuery = tsQueryFromTerms\(keywords\);/.test(SRC) && !/singleTokenTerms\(keywords\)\.map\(\(k\) => `\$\{k\}:\*`\)\.join\(" \| "\);\n  const \{ data, error \} = await sb\.rpc\("search_college_offerings"/.test(SRC));
});

// ── 5. the vocabulary ────────────────────────────────────────────────────────
block("5. cna family and ask-shape stop words", () => {
  if (!V || !P) return;
  const fam = V.TOPIC_SYNONYMS.cna;
  check("(5) ⭐ `cna` has a synonym family", Array.isArray(fam) && fam.length >= 2, JSON.stringify(fam));
  check("(5) ⚠ every cna synonym is a PHRASE — 'assistant' alone is Medical/Dental/Administrative Assistant",
    Array.isArray(fam) && fam.every((t) => /\s/.test(t)));
  check("(5) the family reaches 'nurse assistant'", V.expandWithSynonyms(["cna"]).includes("nurse assistant"));
  const kw = V.extractTopicKeywords(P.resolveAskedPlace(SAM_Q1, geoMap).stripped);
  check("(5) ⭐ Sam's question keyword-extracts to the topic and nothing else",
    JSON.stringify(kw) === JSON.stringify(["cna", "cna", "lvn"]), JSON.stringify(kw));
  check("(5) the ask-shape words are stopped",
    V.extractTopicKeywords("I want to ask which courses match the program").length === 0);
  check("(5) a contraction stem is stopped", !V.extractTopicKeywords("I don't care if they have an exhibit yet").includes("don"));
  check("(5) topic words are untouched", JSON.stringify(V.extractTopicKeywords("welding courses in the OC")) === JSON.stringify(["welding"]));
  const q2 = V.expandWithSynonyms(V.extractTopicKeywords(SAM_Q2));
  check("(5) the second question expands to the nursing phrases", q2.includes("nurse assistant") && q2.includes("vocational nursing"), JSON.stringify(q2));
});

// ── 6. the smoke transcriptions match what index.ts builds ───────────────────
block("6. mode 7c transcriptions", () => {
  if (!V || !P) return;
  const q = (SMOKE.match(/^OC_QUESTION='([^']+)'/m) || [])[1];
  const terms = (SMOKE.match(/^OC_TERMS='([^']+)'/m) || [])[1];
  const tsq = (SMOKE.match(/^OC_OFFERINGS_TSQ='([^']+)'/m) || [])[1];
  check("(6) mode 7c pins its question, terms and tsquery", !!q && !!terms && !!tsq);
  if (!q || !terms || !tsq) return;
  const place = P.resolveAskedPlace(q, geoMap);
  check("(6) the 7c question resolves to Orange County", place && place.county === "Orange");
  const derived = V.expandWithSynonyms(V.extractTopicKeywords(place ? place.stripped : q));
  check("(6) ⭐ OC_TERMS is what index.ts builds for the stripped question",
    JSON.stringify(derived) === JSON.stringify(JSON.parse(terms)),
    "index.ts builds " + JSON.stringify(derived) + " — re-derive the smoke literal");
  check("(6) ⭐ OC_OFFERINGS_TSQ is what tsQueryFromTerms builds from them",
    V.tsQueryFromTerms(derived) === tsq, "index.ts builds " + V.tsQueryFromTerms(derived));
  check("(6) the verify script carries the same tsquery",
    fs.readFileSync("chatbox/verify_search_college_offerings.sql", "utf8").includes(tsq));
  const CODE = SMOKE.split("\n").filter((l) => !/^\s*#/.test(l)).join("\n");
  check("(6) 7c asserts the programs RPC leads with the county, contiguously", /the programs RPC leads with \$pn contiguous Orange County rows/.test(CODE));
  check("(6) 7c asserts the phrase reaches the Vocational Nursing TOP", /Licensed Vocational Nursing rows/.test(CODE));
  check("(6) 7c asks the county question of the function", /run "7c place anchor/.test(CODE));
  check("(6) 7c passes anchor_county to both RPCs", (CODE.match(/"anchor_county":"%s"/g) || []).length === 2);
});

// ── 7. the wiring ────────────────────────────────────────────────────────────
block("7. wiring — the place reaches the routes, the RPCs and the prompt", () => {
  check("(7) ⭐ the geography table is read BEFORE detection, beside the embedding",
    /const \[queryEmbedding, geoMap\] = await Promise\.all\(\[\s*session\.run\(searchText[\s\S]{0,200}fetchCollegeGeoMap\(sb\),/.test(SRC));
  check("(7) the place is parsed from this turn, then from earlier turns",
    /resolveAskedPlace\(searchText, geoMap\)/.test(SRC) && /resolveAskedPlace\(priorUserText, geoMap\)/.test(SRC));
  check("(7) ⭐ the college matcher sees the STRIPPED text", /detectAndFetchCollegeProfile\(routeText, sb\)/.test(SRC));
  check("(7) the keyword routes see the stripped text",
    /searchExhibitsByTopic\(routeText, sb\)/.test(SRC) && /searchCollegeOfferings\(routeText, sb, placeAnchor\)/.test(SRC)
    && /searchCollegePrograms\(routeText, sb, placeAnchor\)/.test(SRC) && /extractTopicKeywords\(routeText\)/.test(SRC)
    && /fetchStatewideRecommendations\(routeText, sb\)/.test(SRC) && /fetchAnyCredentials\(routeText, sb\)/.test(SRC)
    && /fetchCredentialVolume\(routeText, sb\)/.test(SRC));
  check("(7) ⭐ askedGeo falls back to the place when no college resolved",
    /const askedGeo = singleProfile \? geoMap\.get\(singleProfile\.college\) \|\| null : placeAnchor;/.test(SRC));
  check("(7) the place block reaches the prompt", /collegeContext = buildPlaceContext\(askedPlace, geoMap\) \+ collegeContext;/.test(SRC));
  // `anchor?.county ?? null`, not a ternary: sierra_program_search.test.js reads
  // every `word:` in the call block as a passed argument, and a ternary's colon
  // would read as one ("county", "region") that the SQL does not declare.
  check("(7) ⭐ both RPC calls pass the anchor", (SRC.match(/anchor_county: anchor\?\.county \?\? null,/g) || []).length === 2
    && (SRC.match(/anchor_region: anchor\?\.region \?\? null,/g) || []).length === 2);
  check("(7) ⭐ both SQL files of record declare the anchor parameters",
    /anchor_county\s+text\s+default null,\s*\n\s*anchor_region\s+text\s+default null/.test(SQL_P)
    && /anchor_county\s+text\s+default null,\s*\n\s*anchor_region\s+text\s+default null/.test(SQL_O));
  check("(7) ⚠ both drop the superseded signature first — the overload trap",
    /drop function if exists public\.search_college_programs\(text\[\], text, integer, numeric, real\);/.test(SQL_P)
    && /drop function if exists public\.search_college_offerings\(text, text, integer\);/.test(SQL_O));
  check("(7) ⚠ both restore the grants the drop discards",
    /grant execute on function public\.search_college_programs\(text\[\], text, integer, numeric, real, text, text\)\s*\n?\s*to anon, authenticated, service_role;/.test(SQL_P)
    && /grant execute on function public\.search_college_offerings\(text, text, integer, text, text\)\s*\n?\s*to anon, authenticated, service_role;/.test(SQL_O));
  check("(7) the anchor is an ORDER key, never a filter, in both",
    /order by \(anchor_county is not null and g\.county is not distinct from anchor_county\) desc/.test(SQL_P)
    && /order by \(anchor_county is not null and g\.county is not distinct from anchor_county\) desc/.test(SQL_O)
    && !/anchor_/.test((SQL_O.match(/\n\s*where ([\s\S]*?)\n\s*(?:--[^\n]*\n\s*)*order by/) || [])[1] || "anchor_"));
  check("(7) the verify scripts assert order-not-set", /E3 FAIL: the anchor changed the row set/.test(fs.readFileSync("chatbox/verify_search_college_programs.sql", "utf8"))
    && /O5 FAIL: the anchor changed the row set/.test(fs.readFileSync("chatbox/verify_search_college_offerings.sql", "utf8")));
  check("(7) the rule tells the model what a place block is for", /WHEN THE VISITOR NAMED A PLACE/.test(SRC));
  check("(7) ⭐ the rule tells the model how to match courses to a credential from data", /WHICH COURSES A CREDENTIAL COULD COUNT TOWARD/.test(SRC));
  check("(7) the four credential probe builders take phrase synonyms", (SRC.match(/phraseSynonymProbes\(kws\)/g) || []).length === 4);
  check("(7) …under a budget that keeps the raw probes", (SRC.match(/probes\.slice\(0, 10\)/g) || []).length === 4 && !/probes\.slice\(0, 8\)/.test(SRC));
  check("(7) the geo test's pinned call is still there for it", /fetchCollegeGeoMap\(sb\),/.test(SRC));
});

// ── 8. A SUB-REGION IS A PLACE TOO (2026-09-18, S277) ────────────────────────
// Sam, 2026-09-18, on a live answer: "Sierra is still not answering correctly."
// The visitor wrote "I have a cna cert and live in the San Gabriel Valley …
// compare typical CNA courses to LVN". resolveAskedPlace matched NOTHING — no
// "<county> county", no alias, and "Los Angeles" is skipped as a bare region
// because nine colleges carry it in their name — so askedGeo was null, both
// catalog RPCs fell back to volume order, and Sierra offered Los Medanos
// College (Contra Costa, ~370 mi) as "one of the nearer matches I can confirm"
// while stating the catalog data showed no San Gabriel Valley college teaching
// an LVN entry program. Measured against the live catalog that same day, FIVE
// do, with 87 course rows between them: Pasadena City (NURS 102/125, 28 rows),
// Citrus (VNRS 150, 20), Glendale (NS 110, 19), Mt. San Antonio (VOC VN101, 12)
// and Rio Hondo (VN 61, 8). The answer then named Pasadena and Rio Hondo from
// the model's own knowledge and said "my data doesn't confirm their course
// lists here" — while the data held 28 rows and 8.
const SAM_Q3 = "I have a cna cert and live in the San Gabriel Valley where I want to get credit for my classes toward LVN or related job. Can you compare typical CNA courses to LVN and others so I can see what credit I might request?";
block("8. a sub-region resolves, anchors and strips", () => {
  if (!P) return;
  const p = P.resolveAskedPlace(SAM_Q3, geoMap);
  check("(8) ⭐ the San Gabriel Valley resolves at all — it returned null before",
    p !== null, "resolveAskedPlace returned null for Sam's question");
  if (!p) return;
  check("(8) it anchors on the county that contains it", p.county === "Los Angeles");
  check("(8) …and carries that county's region for the band", p.region === "Los Angeles");
  check("(8) it labels itself, never as its county", /San Gabriel Valley/.test(p.label) && !/Los Angeles County/.test(p.label));
  check("(8) ⭐ it carries its OWN campuses, so the anchor point is not the county centroid",
    Array.isArray(p.colleges) && p.colleges.includes("Pasadena City College") && p.colleges.includes("Citrus College"));
  check("(8) …filtered to colleges the geography table actually holds",
    p.colleges.every((c) => geoMap.has(c)));
  check("(8) the place is STRIPPED from the text the keyword routes see",
    !/san gabriel valley/i.test(p.stripped) && /cna cert/i.test(p.stripped),
    "stripped = " + JSON.stringify(p.stripped));
});
block("8. the place block names the colleges that ARE there", () => {
  if (!P) return;
  const p = P.resolveAskedPlace(SAM_Q3, geoMap);
  const ctx = P.buildPlaceContext(p, geoMap);
  check("(8) ⭐ it lists the San Gabriel Valley colleges by name",
    /Pasadena City College/.test(ctx) && /Citrus College/.test(ctx) && /Rio Hondo College/.test(ctx));
  check("(8) ⚠ and says the rest of the county is still close — the list is not a fence",
    /rest of that county is still close/.test(ctx) && /never read/i.test(ctx),
    "a sub-region's college list must never read as the only colleges within reach");
  check("(8) it keeps the standing never-state-an-absence-as-a-fact instruction",
    /never that no college in/.test(ctx));
});
block("8. a sub-region beats the county it sits in", () => {
  if (!P) return;
  const p = P.resolveAskedPlace("I live in the San Gabriel Valley in Los Angeles County", geoMap);
  check("(8) ⚠ the more specific place wins the tie", p && /San Gabriel Valley/.test(p.label),
    "got " + (p && p.label));
});
block("8. the vocabulary is real", () => {
  if (!P || !P.SUBREGIONS) return;
  const rows = P.SUBREGIONS;
  // The typo guard: a misspelled college is silently dropped by the geoMap
  // filter, which shrinks a sub-region without failing anything.
  const known = new Set(JSON.parse(fs.readFileSync("chatbox/college_geo.json", "utf8")).map((r) => r.college));
  const unknown = [];
  for (const sr of rows) for (const c of sr.colleges) if (!known.has(c)) unknown.push(sr.label + " → " + c);
  check("(8) ⭐ every college named in a sub-region exists in college_geo.json", unknown.length === 0,
    unknown.join("; "));
  const counties = new Set(JSON.parse(fs.readFileSync("chatbox/college_geo.json", "utf8")).map((r) => r.county));
  const badCounty = rows.filter((sr) => !counties.has(sr.county)).map((sr) => sr.label + " → " + sr.county);
  check("(8) every sub-region's county exists too", badCounty.length === 0, badCounty.join("; "));
  check("(8) names are lower-case — resolveAskedPlace matches case-insensitively but escapes them verbatim",
    rows.every((sr) => sr.names.every((n) => n === n.toLowerCase())));
  check("(8) ⚠ no sub-region claims an ambiguous name — \"South Bay\" is Torrance to one student and San Jose to another",
    !rows.some((sr) => sr.names.some((n) => n === "south bay")),
    "a confidently wrong anchor is worse than none");
  check("(8) the region aliases point at regions college_geo declares", P.REGION_ALIASES &&
    Object.values(P.REGION_ALIASES).every((r) =>
      new Set(JSON.parse(fs.readFileSync("chatbox/college_geo.json", "utf8")).map((x) => x.region)).has(r)));
});
block("8. the padded-table rule is gone", () => {
  check("(8) ⭐ the rule no longer demands five to eight rows", !/Five to eight rows/.test(SRC),
    "that count is what made the model restate one CNA course under six names");
  check("(8) it tells the model to take the rows the quick list gives and stop",
    /TAKE THE ROWS THE QUICK LIST GIVES YOU AND STOP/.test(SRC));
  check("(8) ⚠ and that the two columns are lists, not row-by-row pairings",
    /THE COLUMNS ARE TWO INDEPENDENT LISTS, NOT PAIRINGS/.test(SRC));
});

// ── 10. "IN" A SUB-REGION MEANS ITS OWN CAMPUSES (2026-10-01, S311) ──────────
// After #1800 (the place by its full name), a live answer read "Registered
// Nursing — taught at 20 San Gabriel Valley colleges (Pasadena, East Los
// Angeles, and others)". The four catalog sections counted "In <place>" by the
// place's band, and a sub-region's band is its whole county, so every Los
// Angeles County college was labeled San Gabriel Valley. inAskedPlace() counts a
// sub-region by its own campuses; a county keeps the band (block 3 still pins
// Orange County). Driven through the real builders, not a fixture of the helper
// alone.
block("10. a sub-region's place line counts its own campuses", () => {
  if (!P || !G) return;
  const sgv = P.resolveAskedPlace(SAM_Q3, geoMap);
  if (!sgv) { check("(10) the San Gabriel Valley resolves", false); return; }
  const colleges = (rows, keep) => [...new Set(rows.filter(keep).map((r) => r.college))];
  const inCounty = (r) => (geoMap.get(r.college) || {}).county === "Los Angeles";
  const own = (r) => sgv.colleges.includes(r.college);

  const laP = colleges(PROGRAMS, inCounty), ownP = colleges(PROGRAMS, own);
  check("(10) the program fixture has a Los Angeles County college outside the San Gabriel Valley",
    ownP.length > 0 && laP.length > ownP.length, JSON.stringify({ county: laP, own: ownP }));
  const pc = G.buildProgramsContext(PROGRAMS, null, sgv, geoMap, LVN_ASK);
  const mp = /### In the San Gabriel Valley: (\d+) colleges? (?:has|have) an active program/.exec(pc);
  check("(10) ⭐ programs: the count is the sub-region's own campuses, never its county",
    mp && Number(mp[1]) === ownP.length, (mp ? mp[1] : "no place line") + " counted; " + ownP.length + " own, " + laP.length + " in the county");
  const pnone = G.buildProgramsContext(PROGRAMS.filter((r) => !own(r)), null, sgv, geoMap);
  check("(10) programs: with none of its own campuses the sub-region is told so, though its county has some",
    /lists no college in the San Gabriel Valley with a matching program/.test(pnone), pnone.slice(0, 300));

  const core = V.expandWithSynonyms(V.extractTopicKeywords(sgv.stripped));
  const laO = colleges(OFFERINGS, inCounty), ownO = colleges(OFFERINGS, own);
  check("(10) the offerings fixture has a Los Angeles County college outside the San Gabriel Valley",
    ownO.length > 0 && laO.length > ownO.length, JSON.stringify({ county: laO, own: ownO }));
  const oc = G.buildOfferingsContext(OFFERINGS, null, sgv, core, geoMap);
  const mo = /### In the San Gabriel Valley: (\d+) college\(s\) teach in this area/.exec(oc);
  check("(10) ⭐ offerings: the count is the sub-region's own campuses, never its county",
    mo && Number(mo[1]) === ownO.length, (mo ? mo[1] : "no place line") + " counted; " + ownO.length + " own, " + laO.length + " in the county");
  check("(10) the county still ranks first: the sub-region is not a fence",
    headings(oc).length > 0 && (geoMap.get(headings(oc)[0]) || {}).county === "Los Angeles", JSON.stringify(headings(oc)));

  check("(10) no catalog section counts a place by its band alone any more",
    !/const here = [^\n]*band >= \(askedGeo\.county \? 3 : 2\)/.test(SRC) && !/const here = [^\n]*proximityBand\(g, askedGeo\) >= /.test(SRC));
});
// ── 9. THE PLACE BY ITS FULL NAME (2026-10-01, S311) ─────────────────────────
// Smoke 7s on main after #1796 (run 36788086259): the answer was right on every
// substantive check and led with Rio Hondo "(7 miles from the SGV)", so "7s names
// the place the visitor named" failed. The block's heading already said "the San
// Gabriel Valley"; the abbreviation was the model's own. The rule sits under the
// place rule, so the model reads it with the block it governs.
block("9. the place is named in full", () => {
  const i = SRC.indexOf("WHEN THE VISITOR NAMED A PLACE");
  const j = SRC.indexOf("NAME THE PLACE IN FULL");
  check("(9) ⭐ the rule names the place in full, as the block's heading names it", j > 0,
    "without it the model may write SGV to a visitor who wrote San Gabriel Valley");
  check("(9) …and sits under the place rule it qualifies", i > 0 && j > i && j - i < 4000);
  check("(9) …and bars an abbreviation the visitor did not write",
    /Never shorten it to an abbreviation the visitor did not write/.test(SRC));
  // Smoke run 36947828031 on v77 (2026-10-02, S314): 7s answered right on every
  // substantive check and never wrote "San Gabriel Valley": the v77 LEAD rule
  // keeps the county out of the first sentence, and the place had no other home.
  const k = SRC.indexOf("AND MENTION IT IN THE FIRST PARAGRAPH");
  check("(9) ⭐ the place is named in the first paragraph, in the sentence after the first course", k > j && k - j < 1200
    && /in the sentence after the first course, with that course's college and its distance/.test(SRC),
    "without it the first-sentence rule can push the place out of the answer entirely");
  // The first wording of that rule (cpl-chat v78) led smoke 7c with a nurse
  // assistant course in Orange County, the place's own, ahead of the nearest LVN
  // course (run 36951885947). The rule now says the place never picks the course.
  check("(9) ⭐ …and the place never changes which course leads, inside the place or outside it",
    /The place never changes which course leads: the first course still comes from the program the visitor wants to enter, at the nearest college that teaches it, inside the place or outside it\./.test(SRC));
});

// ── 10. THE CATALOG'S ABSENCE, SAID ONCE (2026-10-02, S314) ─────────────────
// The preview of the place fix (A/B run 36953527862) led 7c right, with Long Beach
// City College's VN 220, and closed with "Since no Orange County college currently
// teaches an LVN entry program": the very sentence the old rule quoted as the one
// to avoid. The rule now says the absence once, attributed, in the first paragraph,
// and no longer quotes the wrong sentence for the model to copy.
block("10. the catalog's absence is said once", () => {
  check("(10) ⭐ the absence is stated once, in the first paragraph, attributed to the catalog",
    /STATE THE CATALOG'S ABSENCE ONCE, IN THE FIRST PARAGRAPH, ATTRIBUTED TO THE CATALOG/.test(SRC)
    && /and do not return to it\./.test(SRC));
  check("(10) ⭐ the prompt no longer quotes the unattributed restatement for the model to copy",
    !/since no Orange County college currently teaches an LVN entry program/.test(SRC));
  check("(10) …and a later paragraph that must touch it repeats the attribution",
    /If a later paragraph must touch it, it says "the catalog data lists" again\./.test(SRC));
});

// ── 11. THE PLACE IS HOME ONLY FOR THE PROGRAM ASKED (2026-10-02, S314) ──────
// Smoke run 36956075626 on cpl-chat v79 opened 7c with Golden West College, "about
// 7 miles from the center of Orange County", and its nurse assistant courses NURS
// G060N/G061N, before any LVN course. "Treat the place as home: lead with its
// colleges" pulled against LEAD WITH THE ANSWER whenever the place does not teach
// the program asked about. The place rule now leads with the place's colleges only
// when they teach that program.
block("11. the place leads only when it teaches the program asked", () => {
  check("(11) ⭐ the place's colleges lead only when they teach the program the visitor wants to enter",
    /Treat the place as home: its colleges that teach the program the visitor wants to enter lead\./.test(SRC));
  check("(11) ⭐ …otherwise the nearest college that teaches it leads, wherever it is",
    /the nearest college that does teach it leads instead, wherever it is \(LEAD WITH THE ANSWER\)/.test(SRC));
  check("(11) ⭐ a place college teaching only the credential already held never leads",
    /A college in the place that teaches only the credential the visitor already holds never leads\./.test(SRC));
  check("(11) the old unconditional lead is gone", !/Treat the place as home: lead with its colleges,/.test(SRC));
});

const failed = results.filter((r) => !r[1]);
results.forEach(([name, ok, why]) =>
  console.log((ok ? "  ok  " : "  FAIL ") + name + (ok || !why ? "" : "\n        " + why)));
console.log("\nsierra_place_anchor.test.js: " + (results.length - failed.length) + "/" + results.length + " checks passed");
if (failed.length) process.exit(1);
