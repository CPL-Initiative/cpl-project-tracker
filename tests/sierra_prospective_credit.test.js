// Sierra prospective credit — what a HELD credential could count toward, at a
// college that has not granted it.
//
// WHY THIS TEST EXISTS
// --------------------
// Sam, 2026-09-18, on v67's answer to his Orange County question ("I have a
// cna cert and I want to go to a college in orange county. What CNA courses at
// the colleges match LVN courses so I can ask for credit?"):
//
//   "I was asking her to compare CNA courses to LVN courses so the user could
//    ask for credit. Both she and the last session seemed to confuse this ask
//    with the typical ask for which existing exhibits offer CPL for CNA, which
//    is not the question... The question is what might qualify so the user
//    could ask for it at a college that has not yet granted it."
//
// Three things stood between the question and that answer, all measured live:
//   1. No route carried the TARGET program's course list. coci_college_offerings
//      holds a sample per (college × TOP); the full lists sit in
//      chatbox_college_courses and only the alignment route read them, and only
//      for a NAMED college.
//   2. college_geo has no notion of adjacency, so for a county with no
//      Vocational Nursing entry program (Orange) every remaining college tied at
//      band 0 and VOLUME decided: Sacramento, Butte and Humboldt ahead of Long
//      Beach, Rio Hondo and Chaffey.
//   3. search_statewide_recommendations('cna') returns Cisco's CCNA at tier 3 —
//      a substring match, the "cna" inside "ccna" — and one statewide hit
//      switched the local route off, so the CNA credentials, the LVN license
//      credentials and the only CNA-to-LVN precedent in MAP (Chaffey, NURVN 414)
//      never reached the model.
//   4. (S275, 2026-09-18) Inside a proximity band the picks ordered by VOLUME,
//      which says nothing about distance: the neighbor band put Pasadena and
//      Southwestern ahead of Long Beach City and Rio Hondo, twenty-five miles
//      from Orange County. A campus point per college (COLLEGE_POINTS) makes
//      distance the key inside a band; block 8 pins it, and the fallback (no
//      point on the anchor → volume, as before) is what blocks 3–5 still see.
//   5. (S275, v71) The credential record matches the TARGET's credential too —
//      for "I have a CNA certificate … what CNA courses match LVN courses" the
//      local route's first row is Licensed Vocational Nurse (LVN) License — so
//      v70's block told the model the visitor held an LVN license, and the CNA
//      section (the county's own rows) rendered first. Production opened twice
//      with a CNA course. Only the visitor's own words say which credential is
//      held; block 10 pins the holding-phrase parser, the held-title filter and
//      the BACKGROUND mark that sends the CNA section last.
//   6. (S276, v72) Sam: "a quick list view of the typical CNA course next to
//      typical LVN courses… The user did not say where they did their CNA, so
//      being able to generalize is an added skill level" — and the flyer:
//      "Have a CNA Cert? Ask for your credit toward LVN, Rad Tech, ADN, Med
//      Asst, Surgical Tech, Sterilization Tech, Phlebotomy". Block 11 pins the
//      QUICK LIST (program_typical_courses() folded and rendered), the
//      PRECEDENT ON RECORD rendered inside the block (three of four answers had
//      dropped Chaffey's NURVN 414), the FLYER (RELATED_PROGRAMS checked against
//      the catalog data), the college on every course line (v71 attached Mt.
//      San Antonio's VOC VN1 to Golden West), and that no rendered catalog text
//      says "COCI" (Sam: "say something like catalog data").
//
// Assertions here are on what retrieval BUILDS and how the context ORDERS,
// never on model prose (methodology-assert-what-retrieval-returns). Fixtures are
// real rows measured live on 2026-09-18.
//
// Run from repo root: `npm test` (or `node tests/sierra_prospective_credit.test.js`).
const fs = require("fs");
const { liftBlock } = require("./lib/lift_ts");

const results = [];
const PENDING = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function block(label, fn) {
  try { fn(); } catch (e) { check(label + " — driver threw: " + (e && e.message), false); }
}

const SRC = fs.readFileSync("chatbox/supabase/functions/cpl-chat/index.ts", "utf8");
const SMOKE = fs.readFileSync("chatbox/smoke_test.sh", "utf8");

let G = null, F = null, liftErr = null;
try {
  G = liftBlock(SRC, "// Proximity band for ranking", "// ── Live CPL contacts (v45",
    ["proximityBand", "REGION_NEIGHBORS", "regionsNeighbor", "pickProspectivePairs",
     "buildProspectiveContext", "buildOfferingsContext", "geoLabel", "PROSPECTIVE_COLLEGES_PER_TOP", "PROSPECTIVE_COURSES_PER_COLLEGE",
     "COLLEGE_POINTS", "collegePoint", "haversineKm", "placePoint", "proximityKm", "cmpKm", "distanceText",
     "heldCredentialPhrases", "pickHeldTitles", "sameKind", "namesHeld", "contentStems", "stemToken",
     "RELATED_PROGRAMS", "TYPICAL_COURSES_PER_PROGRAM", "isBackgroundTitle", "heldProgramTops", "relatedProgramTops",
     "titleCaseIfShouting", "typicalFoldKey", "foldTypicalRows", "buildQuickList", "buildPrecedentLines", "buildRelatedPrograms",
     "fetchTypicalCourses", "fetchProgramTeachers", "fetchPrecedentCourses", "precedentCourseKey"]);
  F = liftBlock(SRC, "// A SUBSTRING INSIDE A WORD IS NOT A MATCH ON THE WORD",
    "async function fetchStatewideRecommendations(", ["isFalseFriend"]);
} catch (e) { liftErr = e; }
check("(0) the geo/prospective block and the false-friend guard lift out of index.ts", !liftErr && G && F,
  liftErr && liftErr.message);
if (liftErr) {
  console.log(`\nsierra_prospective_credit.test.js: 0/${results.length} checks passed`);
  process.exit(1);
}

// ── Fixtures: college_geo, the anchored offerings rows, and course rows — all
// measured live 2026-09-18 ─────────────────────────────────────────────────
const geo = (region, county) => ({ region, county });
const geoMap = new Map([
  ["Saddleback College", geo("Orange County", "Orange")],
  ["Golden West College", geo("Orange County", "Orange")],
  ["Santa Ana College", geo("Orange County", "Orange")],
  ["Santiago Canyon College", geo("Orange County", "Orange")],
  ["Cypress College", geo("Orange County", "Orange")],
  ["Pasadena City College", geo("Los Angeles", "Los Angeles")],
  ["Citrus College", geo("Los Angeles", "Los Angeles")],
  ["Long Beach City College", geo("Los Angeles", "Los Angeles")],
  ["Rio Hondo College", geo("Los Angeles", "Los Angeles")],
  ["Chaffey College", geo("Inland Empire", "San Bernardino")],
  ["Riverside City College", geo("Inland Empire", "Riverside")],
  ["Southwestern College", geo("San Diego – Imperial", "San Diego")],
  ["Sacramento City College", geo("Greater Sacramento", "Sacramento")],
  ["Butte College", geo("Far North", "Butte")],
]);
const off = (college, top_code, top_title, course_count) => {
  const g = geoMap.get(college);
  return { college, top_code, top_title, course_count, region: g.region, county: g.county };
};
const CNA = "Certified Nurse Assistant", LVN = "Licensed Vocational Nursing", RN = "Registered Nursing";
// The RPC's own order for the Orange-anchored phrase query: county rows first,
// then everything else by rank. The two elsewhere LVN programs are placed with
// MORE courses than any neighbor, so volume alone would pick them.
const offerings = [
  off("Santiago Canyon College", "1230.30", CNA, 4),
  off("Santa Ana College", "1230.30", CNA, 8),
  off("Saddleback College", "1230.30", CNA, 6),
  off("Golden West College", "1230.30", CNA, 2),
  off("Golden West College", "1230.10", RN, 23),
  off("Saddleback College", "1230.10", RN, 33),
  off("Rio Hondo College", "1230.30", CNA, 8),
  off("Sacramento City College", "1230.20", LVN, 30),
  off("Butte College", "1230.20", LVN, 25),
  off("Pasadena City College", "1230.20", LVN, 24),
  off("Southwestern College", "1230.20", LVN, 23),
  off("Chaffey College", "1230.20", LVN, 22),
  off("Citrus College", "1230.20", LVN, 20),
  off("Long Beach City College", "1230.20", LVN, 16),
  off("Rio Hondo College", "1230.20", LVN, 8),
];
// Smoke 7c's OC_TERMS — what expandWithSynonyms builds for the county question.
const coreKeywords = ["cna", "lvn", "nurse assistant", "certified nurse assistant", "practical nursing", "vocational nursing"];
const orange = { county: "Orange", region: "Orange County", label: "Orange County" };
const held = ["Acute Care Nursing Assistant", "Certified Nursing Assistant (CNA)"];

const course = (college, top_code, subject, course_number, course_title, units, credit_type) =>
  ({ college, top_code, subject, course_number, course_title, units: String(units), credit_type: credit_type || "Credit Course", cid: "" });
const chaffey = [
  ["403", "Fundamentals of Nursing", 3], ["403L", "Fundamentals of Nursing Laboratory", 2],
  ["600", "NCLEX Review for VN Licensure Examination", 0, "Non-Enhanced Funding"],
  ["405", "Beginning Medical Surgical Nursing", 4], ["405L", "Beginning Medical Surgical Nursing Laboratory", 3],
  ["407A", "Beginning Nursing Skills/Clinical Simulation Laboratory", 1], ["409", "Intermediate Medical Surgical Nursing", 4],
  ["411", "Advanced Medical Surgical Nursing", 7], ["413", "Leadership for the Vocational Nurse", 3],
  ["414", "Acute Care Nursing Assistant: Vocational Nursing Foundations", 6], ["415A", "Growth and Development: Psychology Adult-Geriatric", 1],
  ["417A", "Critical Thinking and the Nursing Process I", 1], ["421", "Maternal and Child Health Nursing", 4],
  ["604", "Intravenous Therapy and Blood Withdrawal", 0, "Non-Enhanced Funding"],
].map(([n, t, u, ct]) => course("Chaffey College", "1230.20", "NURVN", n, t, u, ct));
const courses = [
  course("Pasadena City College", "1230.20", "NURS", "102", "Fundamentals of Vocational Nursing – Theory", 5),
  course("Pasadena City College", "1230.20", "NURS", "102L", "Fundamentals of Vocational Nursing – Clinical", 5),
  course("Pasadena City College", "1230.20", "NURS", "126", "Intermediate Vocational Nursing - Theory", 5),
  // Southwestern deliberately has NO course rows: a picked college the read
  // returned nothing for is skipped, never rendered as an empty heading.
  ...chaffey,
  // The cross product: Rio Hondo was not picked for either TOP, and Long Beach
  // is a Los Angeles LVN program the cap left out — neither may render.
  course("Rio Hondo College", "1230.30", "HS", "51", "Certified Nurse Assistant Acute Care Training Course", 4),
  course("Long Beach City College", "1230.20", "VN", "215", "Fundamentals of Nursing", 6),
  course("Santa Ana College", "1230.30", "VHLTH", "105", "Overview of the Acute Care Nursing Assistant Program", 0, "Other Noncredit Enhanced Funding"),
  course("Santa Ana College", "1230.30", "VHLTH", "106", "Acute Care Nursing Assistant Theory", 0, "Other Noncredit Enhanced Funding"),
  course("Saddleback College", "1230.30", "CNA", "422NC", "CERTIFIED NURSE ASSISTANT THEORY", 0, "Other Noncredit Enhanced Funding"),
  course("Santiago Canyon College", "1230.30", "NURSE", "N123", "ESL for CNA and Caregiving", 0, "Other Noncredit Enhanced Funding"),
];

// ── 1. The neighbor map is geography: symmetric, closed, no self-edges ───────
block("1. REGION_NEIGHBORS", () => {
  const M = G.REGION_NEIGHBORS;
  const keys = Object.keys(M);
  check("(1) the map names the nine mainland regions", keys.length === 9);
  let asym = [], unknown = [], selfy = [];
  for (const [r, ns] of Object.entries(M)) {
    for (const n of ns) {
      if (!M[n]) unknown.push(`${r}->${n}`);
      else if (!M[n].includes(r)) asym.push(`${r}->${n}`);
      if (n === r) selfy.push(r);
    }
  }
  check("(1) ⭐ every neighbor relation is symmetric", asym.length === 0, asym.join(", "));
  check("(1) every neighbor is itself a region in the map", unknown.length === 0, unknown.join(", "));
  check("(1) no region is its own neighbor", selfy.length === 0);
  check("(1) Statewide / Online is nobody's neighbor", !keys.includes("Statewide / Online")
    && !Object.values(M).some((ns) => ns.includes("Statewide / Online")));
  check("(1) regionsNeighbor reads the map both ways", G.regionsNeighbor("Orange County", "Los Angeles")
    && G.regionsNeighbor("Los Angeles", "Orange County") && !G.regionsNeighbor("Orange County", "Far North")
    && !G.regionsNeighbor("Orange County", "Orange County") && !G.regionsNeighbor(null, "Los Angeles"));
});

// ── 2. Proximity bands: county 3 > region 2 > neighbor 1 > elsewhere 0 ──────
block("2. proximityBand", () => {
  const b = (college) => G.proximityBand(geoMap.get(college), orange);
  check("(2) same county is 3", b("Saddleback College") === 3);
  check("(2) a neighboring region is 1 (Los Angeles, Inland Empire, San Diego)",
    b("Pasadena City College") === 1 && b("Chaffey College") === 1 && b("Southwestern College") === 1);
  check("(2) elsewhere is 0", b("Sacramento City College") === 0 && b("Butte College") === 0);
  check("(2) same region (a multi-county region) is 2",
    G.proximityBand(geo("Inland Empire", "Riverside"), { county: "San Bernardino", region: "Inland Empire" }) === 2);
  check("(2) no anchor, or no geography, is 0",
    G.proximityBand(geoMap.get("Saddleback College"), null) === 0 && G.proximityBand(null, orange) === 0);
  // The threshold moved into inAskedPlace() (2026-10-01, S311), which a sub-region
  // answers by its own campuses; the county/region threshold is the same 3 : 2.
  check("(2) ⭐ the catalog builders' in-place threshold moved with the bands",
    /function inAskedPlace[\s\S]{0,400}?return band >= \(askedGeo\.county \? 3 : 2\);/.test(SRC)
    && (SRC.match(/const here = [^\n]*inAskedPlace\(/g) || []).length === 4
    && !/askedGeo\.county \? 2 : 1\)/.test(SRC));
});

// ── 3. Picking the (college × TOP) pairs for a PLACE ────────────────────────
block("3. pickProspectivePairs — a place", () => {
  const pairs = G.pickProspectivePairs(offerings, coreKeywords, null, orange, geoMap);
  const tops = [...new Set(pairs.map((p) => p.top_code))];
  check("(3) the two core programs are picked and the RN bridge program is not",
    tops.length === 2 && tops.includes("1230.30") && tops.includes("1230.20") && !tops.includes("1230.10"));
  const cna = pairs.filter((p) => p.top_code === "1230.30").map((p) => p.college);
  const lvn = pairs.filter((p) => p.top_code === "1230.20").map((p) => p.college);
  check("(3) ⭐ in the county first; with no point on the anchor, by how much of the program the college teaches (the fallback), capped at " + G.PROSPECTIVE_COLLEGES_PER_TOP,
    cna.join("|") === "Santa Ana College|Saddleback College|Santiago Canyon College", cna.join("|"));
  check("(3) a neighbor-region college never displaces a county one for the same program", !cna.includes("Rio Hondo College"));
  check("(3) ⭐ with no college in the county or region, the NEIGHBORING regions supply the picks",
    lvn.join("|") === "Pasadena City College|Southwestern College|Chaffey College", lvn.join("|"));
  check("(3) ⭐ volume never beats proximity: the two elsewhere programs with more courses are not picked",
    !lvn.includes("Sacramento City College") && !lvn.includes("Butte College"));
  check("(3) every pair carries its band, county and region for the block",
    pairs.every((p) => typeof p.band === "number" && p.county && p.region));
  check("(3) a duplicate offerings row for the same college × program yields one pair",
    G.pickProspectivePairs([...offerings, off("Santa Ana College", "1230.30", CNA, 8)], coreKeywords, null, orange, geoMap)
      .filter((p) => p.college === "Santa Ana College" && p.top_code === "1230.30").length === 1);
  check("(3) no offerings, or no core match, picks nothing",
    G.pickProspectivePairs(null, coreKeywords, null, orange, geoMap).length === 0
    && G.pickProspectivePairs(offerings, ["welding"], null, orange, geoMap).length === 0);
});

// ── 4. Picking for a NAMED college ──────────────────────────────────────────
block("4. pickProspectivePairs — a named college", () => {
  const pairs = G.pickProspectivePairs(offerings, coreKeywords, "Rio Hondo College", geoMap.get("Rio Hondo College"), geoMap);
  const lvn = pairs.filter((p) => p.top_code === "1230.20").map((p) => p.college);
  check("(4) ⭐ the named college leads its program, then its own region by volume when the anchor carries no point (the fallback)",
    lvn.join("|") === "Rio Hondo College|Pasadena City College|Citrus College", lvn.join("|"));
  const cna = pairs.filter((p) => p.top_code === "1230.30").map((p) => p.college);
  check("(4) the named college leads the other program too, then the nearest (Orange is a neighbor of Los Angeles)",
    cna[0] === "Rio Hondo College" && cna.length === 3 && cna.slice(1).every((c) => geoMap.get(c).region === "Orange County"));
});

// ── 5. The block the model reads ────────────────────────────────────────────
block("5. buildProspectiveContext", () => {
  const pairs = G.pickProspectivePairs(offerings, coreKeywords, null, orange, geoMap);
  const ctx = G.buildProspectiveContext(pairs, courses, held, null, orange);
  check("(5) the block opens with its own header", ctx.includes("--- PROSPECTIVE CREDIT: what a credential could count toward"));
  check("(5) it names the matched credentials", ctx.includes("Acute Care Nursing Assistant; Certified Nursing Assistant (CNA)"));
  check("(5) it says who the lists are nearest to", ctx.includes("nearest Orange County that teach it"));
  const lvnAt = ctx.indexOf("## Licensed Vocational Nursing (TOP 1230.20)");
  const cnaAt = ctx.indexOf("## Certified Nurse Assistant (TOP 1230.30)");
  check("(5) one section per program, in the order the pairs came (no holding phrase → nothing is BACKGROUND)", cnaAt > 0 && lvnAt > cnaAt && !ctx.includes("BACKGROUND"));
  const lvnSec = ctx.slice(lvnAt);
  const cnaSec = ctx.slice(cnaAt, lvnAt);
  check("(5) ⭐ a program the catalog lists no college in the place for is said in words, as a statement about the catalog and never about the place",
    lvnSec.includes("The catalog data lists no college in Orange County teaching this program. State it as what the catalog data shows, never as a fact about Orange County"));
  check("(5) a program the place does teach is counted", cnaSec.includes("In Orange County: 3 of the colleges below."));
  check("(5) a college renders with its county and region",
    lvnSec.includes("### Pasadena City College (Los Angeles County, Los Angeles) — 3 course(s) in this program:"));
  check("(5) a course line carries subject, number, title and units",
    lvnSec.includes("  - Pasadena City College · NURS 102 — Fundamentals of Vocational Nursing – Theory (5 units)\n"));
  check("(5) ⭐ the cap holds and the remainder is counted, never dropped silently",
    lvnSec.includes("... and 2 more course(s) in this program.")
    && (lvnSec.match(/^  - Chaffey College · NURVN /gm) || []).length === G.PROSPECTIVE_COURSES_PER_COLLEGE);
  check("(5) a zero-unit course is marked noncredit rather than shown with 0 units",
    lvnSec.includes("  - Chaffey College · NURVN 600 — NCLEX Review for VN Licensure Examination (noncredit)\n")
    && cnaSec.includes("  - Santa Ana College · VHLTH 106 — Acute Care Nursing Assistant Theory (noncredit)\n"));
  check("(5) a picked college the read returned no rows for is skipped, not shown empty",
    !ctx.includes("### Southwestern College"));
  check("(5) ⭐ only picked pairs render — the cross product's extra rows do not",
    !ctx.includes("Rio Hondo") && !ctx.includes("VN 215") && !ctx.includes("Long Beach"));
  check("(5) the precedent course is in the Chaffey list the model reads",
    lvnSec.includes("NURVN 414 — Acute Care Nursing Assistant: Vocational Nursing Foundations (6 units)"));
  check("(5) empty inputs render nothing",
    G.buildProspectiveContext(pairs, null, held, null, orange) === ""
    && G.buildProspectiveContext([], courses, held, null, orange) === ""
    && G.buildProspectiveContext(pairs, [], held, null, orange) === "");
  const named = G.buildProspectiveContext(
    G.pickProspectivePairs(offerings, coreKeywords, "Rio Hondo College", geoMap.get("Rio Hondo College"), geoMap),
    courses, held, "Rio Hondo College", geoMap.get("Rio Hondo College"));
  check("(5) for a named college the lists are nearest IT and no place line is written",
    named.includes("nearest Rio Hondo College that teach it") && !named.includes("lists no college in"));
  check("(5) the block tells the model to present matches as a REQUEST and to cite the precedent",
    ctx.includes("what to ASK that college's CPL coordinator to review") && ctx.includes("cite it as the evidence"));
});

// ── 6. The false-friend guard ───────────────────────────────────────────────
block("6. isFalseFriend", () => {
  const ccna = { unified_title: "Cisco Certified Network Associate (CCNA)", match_tier: 3, matched_via: "Cisco CCNA Certification" };
  check("(6) ⭐ 'cna' inside 'ccna' is a false friend at tier 3", F.isFalseFriend("cna", ccna) === true);
  check("(6) 'cna' as a whole word in the title is a real match at tier 3",
    F.isFalseFriend("cna", { unified_title: "Certified Nursing Assistant (CNA)", match_tier: 3 }) === false);
  check("(6) a real substring hit on a whole word survives (welding in Structural Welding)",
    F.isFalseFriend("welding", { unified_title: "AWS D1.1 Structural Welding", match_tier: 3 }) === false);
  check("(6) exact hits are never judged", F.isFalseFriend("cna", { ...ccna, match_tier: 1 }) === false
    && F.isFalseFriend("cna", { ...ccna, match_tier: 2 }) === false);
  check("(6) tier 4 is judged on the variant that matched",
    F.isFalseFriend("cna", { unified_title: "Something Else", match_tier: 4, matched_via: "Cisco CCNA Certification" }) === true
    && F.isFalseFriend("cna", { unified_title: "Something Else", match_tier: 4, matched_via: "CNA Certificate" }) === false);
  check("(6) ⭐ a tier-4 row that cannot say which variant matched is KEPT (the local route's precedent case)",
    F.isFalseFriend("vocational nursing", { unified_title: "Acute Care Nursing Assistant", match_tier: 4 }) === false);
  check("(6) fuzzy tiers are untouched", F.isFalseFriend("lvn", { unified_title: "Licensed Vocational Nurse (LVN) License", match_tier: 5 }) === false);
  check("(6) a phrase probe matches across the whitespace it was written with",
    F.isFalseFriend("nurse assistant", { unified_title: "Certified Nurse  Assistant (CNA) Certification", match_tier: 3 }) === false);
  check("(6) a probe with regex characters is escaped", F.isFalseFriend("d1.1", { unified_title: "AWS D1.1 Structural Welding", match_tier: 3 }) === false
    && F.isFalseFriend("d1.1", { unified_title: "AWS D111 Structural Welding", match_tier: 3 }) === true);
});

// ── 7. Wiring: the route, the rule, the prompt, the smoke ───────────────────
block("7. wiring", () => {
  check("(7) the guard runs in all four credential probe loops",
    (SRC.match(/if \(isFalseFriend\(asked, r\)\) continue;/g) || []).length === 4);
  check("(7) ⭐ both credential routes run, concurrently — the statewide-first gate is gone",
    /Promise\.all\(\[\s*fetchStatewideRecommendations\(routeText, sb\),\s*fetchAnyCredentials\(routeText, sb\),\s*\]\)/.test(SRC)
    && !/stdRecs && stdRecs\.length > 0\s*\?\s*null\s*:\s*await fetchAnyCredentials/.test(SRC));
  check("(7) the route fires on the anchored offerings with the same core keywords the catalog uses",
    /pickProspectivePairs\(offeringsResults, coreKw, college, askedGeo, geoMap\)/.test(SRC)
    && /const coreKw = expandWithSynonyms\(extractTopicKeywords\(routeText\)\)/.test(SRC));
  const anyFn = SRC.slice(SRC.indexOf("async function fetchAnyCredentials("), SRC.indexOf("async function fetchCollegeCredentials("));
  check("(7) ⭐ the local route ranks an ADOPTED credential first and keeps six, so a tier-4 precedent (Chaffey's NURVN 414) survives four tier-3 catalog hits",
    (() => {
      // The probe builder's own `kws.slice(0, 4)` is not the cap; the cap is the
      // slice after the final sort, so judge only the return statement.
      const ret = anyFn.slice(anyFn.lastIndexOf("return [...byTitle.values()]"));
      return /\(b\.n_adopters > 0 \? 1 : 0\) - \(a\.n_adopters > 0 \? 1 : 0\)/.test(ret)
        && /\.slice\(0, 6\)/.test(ret) && !/\.slice\(0, 4\)/.test(ret);
    })());
  check("(7) the read is one PostgREST query on chatbox_college_courses, fail-safe",
    /sb\.from\("chatbox_college_courses"\)/.test(SRC) && /program course list unavailable/.test(SRC));
  check("(7) the block reaches the prompt right after the alignment worklist",
    SRC.includes("${alignmentContext}${prospectiveContext}${creditContext}"));
  // Asserts the argument ARRIVES in its place, never that hostScope is the last one:
  // S398 appended statewideCatalogContext after it, and a check anchored on the closing
  // paren would have named this block for a change that never touched it.
  check("(7) the prompt builder takes it, and the handler passes it",
    /alignmentContext: string = "",\s*prospectiveContext: string = "",/.test(SRC)
    && /alignmentContext,\s*prospectiveContext, rulesOverlay, ruleReport, hostScope\b/.test(SRC));
  const reg = SRC.slice(SRC.indexOf("const RULE_DEFAULTS"));
  const ali = reg.indexOf('key: "alignment"'), pro = reg.indexOf('key: "prospective"'), vol = reg.indexOf('key: "volume"');
  check("(7) ⭐ the rule is registered between alignment (60) and volume (70) at 65",
    ali > 0 && pro > ali && vol > pro && /key: "prospective"[^\n]*sortOrder: 65/.test(reg));
  check("(7) the rule fires on its own context, through the predicate table",
    /prospective: \(c: any\) => !!c\.prospectiveContext,/.test(SRC) && /prospectiveContext: string;\s*creditContext: string;/.test(SRC));
  const rule = SRC.slice(SRC.indexOf("const PROSPECTIVE_RULE"), SRC.indexOf("const CREDIT_STATUS_RULE"));
  check("(7) ⭐ the rule says a REQUEST, never a determination, and cites the precedent",
    /PRESENT EVERY MATCH AS A REQUEST, NEVER A DETERMINATION/.test(rule) && /CITE THE PRECEDENT/.test(rule)
    && /never that it "qualifies", "counts", "is equivalent" or "will be accepted"/.test(rule));
  check("(7) the rule names the target program, not the one that trains the held credential",
    /THE PROGRAM THEY WANT TO ENTER IS THE TARGET/.test(rule));
  check("(7) smoke 7c reads for the course-level answer and the request framing (Sam's bar)",
    /7c ⭐ names a Vocational Nursing course from the prospective course lists/.test(SMOKE)
    && /7c ⭐ frames the match as a request for review/.test(SMOKE));
  check("(7) smoke 7c's course alternation names the entry course at every college the block can pick",
    /NURVN\[ -\]\?\(403\|414\)/.test(SMOKE) && /VNRS\[ -\]\?150/.test(SMOKE) && /NURS\[ -\]\?\(102\|125\)/.test(SMOKE)
    && /VOC\[ -\]\?VN10\[01\]/.test(SMOKE) && /VN\[ -\]\?\(8\|10\|103\|215\|220\|61\|061\)/.test(SMOKE));
});

// ── 8. "Nearest" has a distance (2026-09-18, S275) ──────────────────────────
// Inside a band the picks ordered by volume. A campus point per college makes
// distance the key inside a band; the bands still come first, and an anchor
// with no point (blocks 3–5) falls back to volume exactly as before.
block("8. distance — COLLEGE_POINTS, placePoint, within-band order", () => {
  const geoJson = JSON.parse(fs.readFileSync("chatbox/college_geo.json", "utf8"));
  const online = geoJson.filter((g) => g.region === "Statewide / Online").map((g) => g.college);
  const missing = geoJson.filter((g) => !online.includes(g.college) && !G.COLLEGE_POINTS[g.college]).map((g) => g.college);
  const extra = Object.keys(G.COLLEGE_POINTS).filter((c) => !geoJson.some((g) => g.college === c));
  check("(8) ⭐ every college in college_geo.json has a campus point, except the online college", missing.length === 0, missing.join(", "));
  check("(8) no point names a college the geography table does not know", extra.length === 0, extra.join(", "));
  check("(8) the online college has no point and no distance", online.length === 1 && G.collegePoint(online[0]) === null
    && G.proximityKm(online[0], { point: [33.7, -117.9] }) === null);
  const outside = Object.entries(G.COLLEGE_POINTS)
    .filter(([, p]) => !(p.length === 2 && p[0] >= 32.5 && p[0] <= 42.1 && p[1] >= -124.5 && p[1] <= -114.1)).map(([c]) => c);
  check("(8) every point is a [lat, lon] pair inside California's bounding box", outside.length === 0, outside.join(", "));
  const km = (a, b) => G.haversineKm(G.collegePoint(a), G.collegePoint(b));
  check("(8) haversine is symmetric and zero on itself",
    Math.abs(km("Santa Ana College", "Shasta College") - km("Shasta College", "Santa Ana College")) < 1e-9 && km("Santa Ana College", "Santa Ana College") === 0);
  check("(8) known distances hold: Long Beach City under 20 km from Golden West; Southwestern over 140 km from Santa Ana; Shasta over 900 km from Southwestern",
    km("Long Beach City College", "Golden West College") < 20 && km("Santa Ana College", "Southwestern College") > 140 && km("Shasta College", "Southwestern College") > 900);
  const pt = G.placePoint(orange, geoMap);
  check("(8) placePoint averages the campuses inside the place (the fixture's five Orange County colleges)",
    !!pt && Math.abs(pt[0] - 33.7408) < 0.001 && Math.abs(pt[1] + 117.8766) < 0.001, JSON.stringify(pt));
  check("(8) placePoint on a region anchor averages the region; nothing inside, or no place, is null",
    G.placePoint({ region: "Inland Empire" }, geoMap) !== null && G.placePoint({ county: "Nowhere" }, geoMap) === null && G.placePoint(null, geoMap) === null);
  check("(8) cmpKm sorts an unknown distance last, never first",
    G.cmpKm(null, 5) === 1 && G.cmpKm(5, null) === -1 && G.cmpKm(null, null) === 0 && G.cmpKm(3, 9) < 0 && G.cmpKm(9, 3) > 0);
  const orangePt = { ...orange, point: pt };
  // ⭐ The to-do's own case: the course lists lead with Long Beach and Rio Hondo.
  const pairs = G.pickProspectivePairs(offerings, coreKeywords, null, orangePt, geoMap);
  const lvn = pairs.filter((p) => p.top_code === "1230.20").map((p) => p.college);
  const cna = pairs.filter((p) => p.top_code === "1230.30").map((p) => p.college);
  check("(8) ⭐ with a point, the LVN picks lead with Long Beach City and Rio Hondo — nearest first inside the neighbor band, never largest first",
    lvn.join("|") === "Long Beach City College|Rio Hondo College|Citrus College", lvn.join("|"));
  check("(8) ⭐ inside the county the picks are nearest first too (Saddleback, 26 km out, drops behind Golden West)",
    cna.join("|") === "Santa Ana College|Santiago Canyon College|Golden West College", cna.join("|"));
  check("(8) every pair carries its distance in km", pairs.every((p) => typeof p.km === "number" && p.km >= 0));
  check("(8) the bands still come first: no neighbor-region college outranks a county one, and the elsewhere programs stay out",
    !cna.includes("Rio Hondo College") && !lvn.includes("Sacramento City College") && !lvn.includes("Butte College"));
  const rh = { ...geoMap.get("Rio Hondo College"), college: "Rio Hondo College", point: G.collegePoint("Rio Hondo College") };
  const named = G.pickProspectivePairs(offerings, coreKeywords, "Rio Hondo College", rh, geoMap).filter((p) => p.top_code === "1230.20").map((p) => p.college);
  check("(8) a named college leads, then the nearest campus in its own county (Pasadena, 19 km), never the largest program",
    named[0] === "Rio Hondo College" && named[1] === "Pasadena City College"
    && ["Long Beach City College", "Citrus College"].includes(named[2]) && !named.includes("Chaffey College"), named.join("|"));
  const ctx = G.buildProspectiveContext(pairs, courses, held, null, orangePt);
  check("(8) ⭐ a heading carries the distance in miles, labeled about, from the center of the place",
    ctx.includes("### Long Beach City College (Los Angeles County, Los Angeles, about 15 miles from the center of Orange County) — 1 course(s) in this program:"),
    ctx.slice(ctx.indexOf("### Long Beach"), ctx.indexOf("### Long Beach") + 150));
  check("(8) the block says the lists are nearest first with the distance shown", ctx.includes("nearest first, with the distance in miles where it is known"));
  check("(8) for a named college the distance reads from that college, and never for the college itself",
    G.distanceText("Pasadena City College", rh) === "about 10 miles from Rio Hondo College" && G.distanceText("Rio Hondo College", rh) === "");
  check("(8) with no point on the anchor there is no distance text, and geoLabel renders exactly as before",
    G.distanceText("Pasadena City College", orange) === "" && G.geoLabel({ county: "Orange", region: "Orange County" }) === " (Orange County, Orange County)");
  check("(8) under ten miles the label rounds to the mile; above, to five",
    G.distanceText("Santiago Canyon College", orangePt) === "about 7 miles from the center of Orange County"
    && G.distanceText("Citrus College", orangePt) === "about 25 miles from the center of Orange County");
  const off = G.buildOfferingsContext(offerings, null, orangePt, coreKeywords, geoMap);
  const heads = [...off.matchAll(/^## ([^\n(]+?)(?: \(|$)/gm)].map((m) => m[1].trim());
  const at = (c) => heads.indexOf(c);
  check("(8) ⭐ the offerings list: the county first, then the neighbor band nearest first (Long Beach, Rio Hondo, Citrus, Pasadena, Chaffey, Southwestern)",
    at("Saddleback College") >= 0 && at("Long Beach City College") > at("Saddleback College")
    && at("Long Beach City College") < at("Rio Hondo College") && at("Rio Hondo College") < at("Citrus College")
    && at("Citrus College") < at("Pasadena City College") && at("Pasadena City College") < at("Chaffey College")
    && at("Chaffey College") < at("Southwestern College"), heads.join(" > "));
  check("(8) the offerings headings carry the distance too",
    /## Long Beach City College \(Los Angeles County, Los Angeles, about 15 miles from the center of Orange County\)/.test(off));
  check("(8) ⭐ a place anchor carries its point, and the geo map gives a named college its campus point",
    /label: askedPlace\.label, point: placePoint\(askedPlace, geoMap\)/.test(SRC) && /point: collegePoint\(r\.college\)/.test(SRC));
  check("(8) distance is a sort key in all four lists (offerings, programs, exhibits, the prospective picks)",
    (SRC.match(/cmpKm\(proximityKm\(a\[0\], askedGeo\), proximityKm\(b\[0\], askedGeo\)\)/g) || []).length === 3 && /cmpKm\(a\.km, b\.km\)/.test(SRC));
  check("(8) the rule tells the model the distance is in the heading", /its distance \(the heading gives it in miles, where known\)/.test(SRC));
});

// ── 9. Sam's three readings of v69's answer (2026-09-18) ────────────────────
// He read chat_interactions f49a11c2 in a browser: "1. She says no OC colleges
// have LVN, which is flat wrong. 2. She doesn't answer the question directly and
// immediately looks for an exhibit when that wasn't the question asked. 3. She
// starts by breaking one of our Sierra training rules by saying, 'Great
// question.'" Measured: the COCI export holds no Vocational Nursing entry
// program at an Orange County college (only the LVN-to-RN bridges), so (1) is a
// catalog absence stated as a fact about the county; (2) is the prompt's own
// precedence line letting guidance 674923db ("already articulated it, first")
// outrank the prospective rule; (3) is guidance cafb92af, too soft to hold.
block("9. the direct answer first, the catalog never the world, no remark about the question", () => {
  const stable = SRC.slice(SRC.indexOf("const stable = `You are the CPL Chatbox"), SRC.indexOf("${assembled.alwaysText}`;"));
  check("(9) ⭐ the cached preamble says the first sentence is the answer and bans the remark about the question",
    /THE FIRST SENTENCE IS THE ANSWER\. Never open with a remark about the question/.test(stable) && /"Great question"/.test(stable));
  check("(9) ⭐ the guidance header scopes a directive to the question shape it names, and names the prospective section",
    /the team guidance wins\. Each directive governs the question shape it names: when the context carries a "PROSPECTIVE CREDIT" section/.test(SRC)
    && /a directive about where a credential ALREADY earns credit answers a different question/.test(SRC));
  const rule = (SRC.match(/const PROSPECTIVE_RULE = `([\s\S]*?)`;/) || [])[1] || "";
  check("(9) ⭐ the prospective rule leads with the answer and puts articulations after it, only for the credential held",
    /^- LEAD WITH THE ANSWER\. The first sentence names a course to ask about — college, course number, title/m.test(rule)
    && /Existing articulations come AFTER the courses/.test(rule) && /an LVN license award, for a CNA holder\) is not evidence and is not listed/.test(rule));
  check("(9) ⭐ the prospective rule states a catalog absence as the catalog's, never the place's, and names the bridges",
    /WHEN THE CATALOG LISTS NO COLLEGE IN THE VISITOR'S PLACE FOR THE TARGET PROGRAM/.test(rule)
    && /never "no Orange County college has LVN"/.test(rule) && /an LVN-to-RN bridge at Cypress, Golden West and Saddleback/.test(rule));
  check("(9) the LEAD bullet comes before WORK FROM THE COURSE LIST", rule.indexOf("- LEAD WITH THE ANSWER.") < rule.indexOf("- WORK FROM THE COURSE LIST."));
  const ctx = G.buildProspectiveContext(G.pickProspectivePairs(offerings, coreKeywords, null, orange, geoMap), courses, held, null, orange);
  check("(9) ⭐ the block's no-college line is about the catalog and points at the related programs",
    ctx.includes("The catalog data lists no college in Orange County teaching this program.") && ctx.includes("the program catalog section names any related programs there") && !/NO college in Orange County/.test(ctx));
  const off = G.buildOfferingsContext(offerings.filter((o) => o.top_code === "1230.20"), null, orange, ["vocational nursing"], geoMap);
  check("(9) the offerings builder's line is about the catalog too", /### The current catalog data lists no college in Orange County teaching courses matching this\. Say what the catalog data shows — never that no college in Orange County has or teaches it/.test(off));
  check("(9) the programs builder's lines are about the export, and the in-place line names the bridges as the related programs",
    /The current program catalog data lists no college in \$\{askedGeo\.label\} with a matching program/.test(SRC)
    && /these are the related programs it does list there — name them/.test(SRC));
  check("(9) the place block and the offerings rule say the same", /say what the catalog shows \(never that no college in \$\{place\.label\} has it\)/.test(SRC)
    && /When a section says the catalog lists none of them, the nearest college that does teach it leads instead[^.]*: say what the catalog shows \(never that no college in the place has it\)/.test(SRC));
  // v79 (smoke run 36956075626) led 7c with Golden West's nurse assistant courses:
  // the place block said "Lead with what the colleges in <place> teach" and put the
  // related programs before the nearest colleges. Both now lead with the program
  // asked about, and a place college teaching only the held credential never leads.
  check("(9) ⭐ the place block leads with the place only when it teaches the program asked, else the nearest college's course",
    /When colleges in \$\{place\.label\} teach the program asked about, they lead\. When none of them does, the catalog sections say the catalog lists none: the nearest college that teaches it leads, its course first/.test(SRC)
    && /A college in \$\{place\.label\} that teaches only the credential the visitor already holds never leads\./.test(SRC)
    && !/Lead with what the colleges in \$\{place\.label\} teach and award/.test(SRC));
  check("(9) no builder says 'Say so plainly' about a place any more", !/NO college in \$\{askedGeo\.label\}/.test(SRC) && !/Say so plainly, then (offer|name) the nearest/.test(SRC));
  check("(9) ⭐ smoke fails EVERY mode whose answer opens with a remark about the question",
    /answer should NOT match \/opens with a remark about the question\/ \(sierra_guidance cafb92af/.test(SMOKE) && SMOKE.indexOf("head -c 160 | grep -E -i -q") < SMOKE.indexOf("sleep 1   # stay well under"));
  check("(9) ⭐ smoke 7c asserts the course-level answer LEADS (first 400 characters — the first sentence; 800 let v70's CNA opener through) and that no sentence states the absence as Orange County's",
    /answer_head_must_match -i 400 "NURS\[ -\]\?\(102\|125\)/.test(SMOKE) && !/answer_head_must_match -i 800/.test(SMOKE) && /never states a catalog absence as a fact about Orange County/.test(SMOKE));
  // The first A/B (run 35314469546) showed two more things. The candidate's first
  // 700 characters carried no course code — the model opened with the ask in
  // general terms, then the catalog statement, then the bridges, then the
  // courses — and it dropped the Chaffey precedent, reading "only for the
  // credential the visitor holds" as excluding a same-kind credential.
  check("(9) ⭐ the LEAD bullet puts the first course before the catalog sentence even when the place has none",
    /the first sentence still names the nearest college's course, and the sentence about the catalog and the related programs FOLLOWS it/.test(rule));
  // v76 (2026-10-01) failed 7c on a right answer: the first sentence spent 556
  // characters on Santa Ana's CNA program, the catalog caveat and three
  // neighbors with county and miles before VN 220. The rule names each.
  check("(9) ⭐ the first sentence stays short: no held program, county, distance or neighbor list before the course",
    /Keep that first sentence short: the course number, its title and its college, and nothing in front of them — not the visitor's own college's program for the credential they hold, not a county or a distance, not a list of other colleges\. The neighbors, their counties and their miles come after the course\./.test(rule));
  check("(9) ⭐ a same-kind credential counts as the visitor's for the precedent (Acute Care Nursing Assistant for a CNA holder)",
    /or one of the same kind \(for a CNA holder: Nurse Assistant and Acute Care Nursing Assistant articulations count\)/.test(rule)
    && /NEVER SAY THERE IS NONE WHEN THE RECORD SHOWS ONE/.test(rule) && /Chaffey College articulated Acute Care Nursing Assistant, 6 units, against NURVN 414/.test(rule));
  check("(9) ⭐ smoke 7c asserts the precedent is cited", /answer_must_match -i "chaffey\|NURVN\[ -\]\?414\|acute care nursing assistant" "7c ⭐ cites the CNA-to-LVN precedent/.test(SMOKE));
  // The A/B compare step counts only four error shapes ("<label>: expected
  // answer to match", "<label>: answer should NOT match", "empty answer for",
  // "curl failed for"). The first run of the new checks printed a fifth shape
  // and a sixth, so the grid read "0 failing" over a preview log that ended
  // SMOKE TEST FAILED. Every prose assertion's error line takes a counted shape.
  // Since S521 (Sheet 142 card 2) most go through report_answer_miss, which prints the same
  // wording as ::error:: or ::warning::; the A/B strips both prefixes before it reads them.
  const errorLines = [...SMOKE.matchAll(/(?:echo "::error::|report_answer_miss ")\$label: ([^"]+)"/g)].map((m) => m[1]);
  check("(9) ⭐ every prose-assertion error line takes a shape the A/B compare counts",
    errorLines.length >= 4 && errorLines.every((l) => /^(expected answer to match|answer should NOT match)/.test(l)), errorLines.filter((l) => !/^(expected answer to match|answer should NOT match)/.test(l)).join(" | "));
  const curls = (SMOKE.match(/^[^#\n]*curl -sS[^\n]*$/gm) || []);
  check("(9) every curl in the smoke script carries a time limit (a stalled RPC must never hang a run)",
    curls.length > 0 && curls.every((l) => /--max-time/.test(l)), curls.filter((l) => !/--max-time/.test(l)).join(" | "));
  check("(9) the head helper exists and reads only the head", /^answer_head_must_match\(\) \{/m.test(SMOKE) && /head -c "\$chars" \| grep -E \$flag -q -- "\$re"/.test(SMOKE));
});

// ── 10. The target program first; the program that trains the held credential is BACKGROUND (v71) ──
// v70's post-deploy smoke (run 35318277251, answer 1be7b7d0) opened "Ask the
// CPL coordinator at Golden West College to review your CNA certificate against
// NURS G060N (Certified Nurse Assistant)", and the next run on production
// (35319154259, answer 3eb53557) opened with Santa Ana's VHLTH 101/102/103/104
// — the CNA program both times, Long Beach's VN 220 at character 854. Two causes,
// both measured: the CNA section rendered first (the offerings RPC leads with the
// county's rows, and Orange County teaches CNA, not LVN), and the block's intro
// named "Licensed Vocational Nurse (LVN) License" as the credential held, because
// search_credentials_any('lvn') matches it at tier 3 with three adopters and the
// adopted-first sort ranks it first of six. The record cannot say which
// credential the visitor holds. The question can.
block("10. the held credential is the visitor's own words; its program is BACKGROUND, rendered last", () => {
  const H = G.heldCredentialPhrases;
  const j = (x) => JSON.stringify(x);
  check("(10) ⭐ the smoke's 7c phrasing yields the held credential",
    j(H("I have a CNA certificate and I want to go to a college . What CNA courses match LVN courses so I can ask for credit?")) === '["cna"]');
  check("(10) ⭐ Sam's own phrasing yields it too",
    j(H("I have a CNA cert and want to see what LVN course align with CNA courses so I can request credit for those courses.")) === '["cna"]');
  check("(10) a spelled-out credential after \"I'm a\" is the phrase, with the adjective dropped; a weak verb with no credential noun after it yields nothing",
    j(H("I'm a certified nursing assistant and want to become an LVN. Which courses could my CNA count toward?")) === '["nursing assistant"]');
  check("(10) \"as an\" and \"I have been a … for 3 years\" both name the credential",
    j(H("As an LVN, which RN courses at Golden West could my license count toward?")) === '["lvn"]'
    && j(H("I have been a CNA for 3 years and I want to go to a college in Orange County")) === '["cna"]');
  check("(10) ⭐ no first-person holding phrase, no held credential — the question about someone else's CNA, and the question about a question",
    j(H("What LVN courses could a CNA count toward in Orange County?")) === '[]'
    && j(H("I have a question about CNA courses and LVN programs")) === '[]');
  check("(10) a weak verb needs the credential noun: \"with a strong LVN program\" names nothing, \"I have my EMT card\" names EMT",
    j(H("I want to go to a college with a strong LVN program. I have my EMT card and a CNA certificate.")) === '["emt"]');
  check("(10) a multi-word credential survives whole; empty input is empty", j(H("I've got an FAA private pilot certificate; what aviation courses could it count toward?")) === '["faa private pilot"]'
    && j(H("")) === '[]' && j(H(null)) === '[]');
  // The six titles the local route returns for the 7c question, in its order (measured 2026-09-18).
  const matched = ["Licensed Vocational Nurse (LVN) License", "Certified Nurse Assistant (CNA) Certification", "LVN License",
    "Nurse Assistant Training", "Acute Care Nursing Assistant", "Certified Nursing Assistant (CNA)"];
  check("(10) ⭐ for a CNA holder the held titles are the CNA ones and their kind — the precedent credential included, the LVN license excluded",
    j(G.pickHeldTitles(matched, ["cna"])) === j(["Certified Nurse Assistant (CNA) Certification", "Nurse Assistant Training", "Acute Care Nursing Assistant", "Certified Nursing Assistant (CNA)"]),
    j(G.pickHeldTitles(matched, ["cna"])));
  check("(10) for an LVN holder the held titles are the two LVN licenses", j(G.pickHeldTitles(matched, ["lvn"])) === j(["Licensed Vocational Nurse (LVN) License", "LVN License"]));
  check("(10) the spelled-out phrase reaches the same titles through their stems", j(G.pickHeldTitles(matched, ["nursing assistant"])) === j(G.pickHeldTitles(matched, ["cna"])));
  check("(10) with no holding phrase every matched title is kept, as before v71; a phrase no title names keeps none",
    G.pickHeldTitles(matched, []).length === 6 && G.pickHeldTitles(matched, ["welding"]).length === 0);
  check("(10) sameKind: nurse/nursing and assistant/assisting fold; a credential-type word carries nothing; two stems, or all of a shorter title",
    G.sameKind("Certified Nurse Assistant", "Nurse Assistant Training") && G.sameKind("Licensed Vocational Nursing", "Licensed Vocational Nurse (LVN) License")
    && G.sameKind("Medical Assisting", "Certified Medical Assistant (CMA)") && G.sameKind("Phlebotomy", "Certified Phlebotomy Technician (CPT)")
    && !G.sameKind("Licensed Vocational Nursing", "Certified Nurse Assistant (CNA) Certification") && !G.sameKind("Registered Nursing", "Certified Nursing Assistant (CNA)")
    && !G.sameKind("Licensed Vocational Nursing", "") && G.stemToken("nursing") === G.stemToken("nurse") && G.stemToken("assisting") === G.stemToken("assistant"));
  check("(10) namesHeld matches a whole word or phrase, never a substring (the isFalseFriend test)",
    G.namesHeld("Certified Nurse Assistant (CNA) Certification", ["cna"]) && G.namesHeld("Certified Nurse Assistant", ["nurse assistant"])
    && !G.namesHeld("Cisco Certified Network Associate (CCNA)", ["cna"]) && !G.namesHeld("Certified Nurse Assistant", []));
  const phrases = ["cna"];
  const terms = ["cna", "nurse assistant", "certified nurse assistant"]; // the phrase, its words, its phrase synonyms
  const heldTitles = G.pickHeldTitles(matched, phrases).slice(0, 4);
  const orangePt = { ...orange, point: G.placePoint(orange, geoMap) };
  const pairs = G.pickProspectivePairs(offerings, coreKeywords, null, orangePt, geoMap);
  const ctx = G.buildProspectiveContext(pairs, courses, heldTitles, null, orangePt, phrases, terms);
  const lvnAt = ctx.indexOf("## Licensed Vocational Nursing (TOP 1230.20)");
  const cnaAt = ctx.indexOf("## Certified Nurse Assistant (TOP 1230.30)");
  check("(10) ⭐ the target program renders FIRST and the program that trains the held credential LAST, whatever order the picks came in",
    lvnAt > 0 && cnaAt > lvnAt, `lvn@${lvnAt} cna@${cnaAt}`);
  check("(10) ⭐ the held credential's program carries the BACKGROUND mark in its heading, and the target does not",
    ctx.includes("## Certified Nurse Assistant (TOP 1230.30) — BACKGROUND: the program that trains the credential the visitor holds; never the course to ask about\n")
    && ctx.includes("## Licensed Vocational Nursing (TOP 1230.20)\n"));
  check("(10) ⭐ the intro names the credential in the visitor's words and the held titles only — never the LVN license",
    ctx.includes('The visitor holds a credential — "cna" in their words (matched in the credential record above as Certified Nurse Assistant (CNA) Certification; Nurse Assistant Training; Acute Care Nursing Assistant; Certified Nursing Assistant (CNA))')
    && !ctx.includes("LVN License"));
  check("(10) the intro says what the mark means and that the first course comes from an unmarked section",
    ctx.includes("The section marked BACKGROUND is the program that trains the credential the visitor already holds") && ctx.includes("the first course you name comes from a section without that mark, which is listed first"));
  check("(10) the background section still shows its courses (what the credential covers) and its in-place count",
    ctx.slice(cnaAt).includes("In Orange County: 3 of the colleges below.") && ctx.slice(cnaAt).includes("  - Santa Ana College · VHLTH 106 — Acute Care Nursing Assistant Theory (noncredit)\n"));
  // Fail-safe: a held phrase every section answers to marks nothing.
  const all = G.buildProspectiveContext(pairs, courses, heldTitles, null, orangePt, ["nursing"], ["nursing"]);
  check("(10) ⭐ when every section would be BACKGROUND none is marked, the intro carries no mark sentence, and the order is the picks' own",
    !all.includes("BACKGROUND") && all.indexOf("## Certified Nurse Assistant (TOP 1230.30)\n") < all.indexOf("## Licensed Vocational Nursing (TOP 1230.20)\n")
    && all.includes('"nursing" in their words'));
  const none = G.buildProspectiveContext(pairs, courses, heldTitles, null, orangePt, [], []);
  check("(10) with no phrase the block renders exactly as the five-argument call does", none === G.buildProspectiveContext(pairs, courses, heldTitles, null, orangePt) && !none.includes("BACKGROUND"));
  check("(10) the mark comes from the held credential TITLES too (no synonym family needed): a CNA holder with only the titles marks the CNA program",
    G.buildProspectiveContext(pairs, courses, heldTitles, null, orangePt, ["cna"], ["cna"]).includes("(TOP 1230.30) — BACKGROUND"));
  check("(10) a held credential no section trains marks nothing (an EMT holder asking about LVN and CNA courses)",
    !G.buildProspectiveContext(pairs, courses, ["EMT Certification"], null, orangePt, ["emt"], ["emt", "emergency medical technician"]).includes("BACKGROUND"));
  // Wiring and the rule.
  check("(10) ⭐ the handler parses the holding phrase from the route text, filters the matched titles by it, and passes both to the builder",
    /const heldPhrases = heldCredentialPhrases\(routeText\);/.test(SRC) && /const heldTitles = pickHeldTitles\(matchedTitles, heldPhrases\)\.slice\(0, 4\);/.test(SRC)
    && /buildProspectiveContext\(pairs, courseRows, heldTitles, college, askedGeo, heldPhrases, heldTerms,\s*\{ typical: foldTypicalRows\(typicalRows\)/.test(SRC));
  check("(10) the route still fires on ANY matched credential (the held filter never switches the section off)",
    /if \(\(askedGeo \|\| college\) && matchedTitles\.length > 0 && offeringsResults && offeringsResults\.length > 0\)/.test(SRC));
  check("(10) the held terms carry the phrase synonyms (nurse assistant for cna), built outside the lifted block",
    /\.\.\.phraseSynonymProbes\(heldPhrases\.flatMap\(\(p\) => p\.split\(\/\\s\+\/\)\)\)/.test(SRC));
  const rule = (SRC.match(/const PROSPECTIVE_RULE = `([\s\S]*?)`;/) || [])[1] || "";
  check("(10) ⭐ the LEAD bullet says the first course comes from a section without the BACKGROUND mark",
    /The first sentence names a course to ask about — college, course number, title — from the program the visitor wants to enter \(a section without the BACKGROUND mark\)/.test(rule));
  check("(10) ⭐ the TARGET bullet names the mark, says it comes last, and bans opening with a BACKGROUND course",
    /that section is marked BACKGROUND and comes last/.test(rule) && /Never name a course from a BACKGROUND section as the course to ask about, and never open with one/.test(rule));
  check("(10) ⭐ smoke 7c fails when a CNA course code appears in the first 300 characters (the head NOT-match helper, in a counted error shape)",
    /^answer_head_must_not_match\(\) \{/m.test(SMOKE) && /answer should NOT match \/\$re\/ within the first \$chars characters \(regression\)/.test(SMOKE)
    && /answer_head_must_not_match -i 300 "VHLTH\[ -\]\?10\[1-8\]\\b\|VMED\[ -\]\?\(10\|11\|70\|71\)\\b\|NURS\[ -\]\?G06\[01\]\|CNA\[ -\]\?42\[2-7\]/.test(SMOKE)
    && /7c ⭐ the first course named is in the target program/.test(SMOKE));
});

// ── 11. The QUICK LIST, the precedent in the block, the flyer, the college on every line (v72, 2026-09-18, S276) ──
// Sam, after reading v71's answer: "a quick list view of the typical CNA course
// next to typical LVN courses… The user did not say where they did their CNA,
// so being able to generalize is an added skill level for Sierra. Response
// could be thought of as a flyer — Have a CNA Cert? Ask for your credit toward
// LVN, Rad Tech, ADN, Med Asst, Surgical Tech, Sterilization Tech, Phlebotomy…
// if Sierra were a counselor, she would have this at her fingertips." And:
// "Sierra shouldn't use the inside term COCI. Instead say something like
// catalog data." Fixtures are program_typical_courses() rows as measured live
// on 2026-09-18 (48 of 65 CNA colleges fold to Nurse Assistant), offerings rows
// for the flyer's programs, and the credential record's own lines for the CNA
// credentials (Chaffey NURVN 414 is the one CNA-to-LVN precedent in MAP).
block("11. quick list, precedent lines, flyer, the college on every course line, no COCI", () => {
  const trow = (top_code, top_title, norm, n, total, modal_title, units, ex_college, ex_code, credit, noncredit, colleges) =>
    ({ top_code, top_title, norm, n_colleges: n, program_colleges: total, colleges: colleges || [], modal_title, modal_units: String(units),
       example_college: ex_college, example_code: ex_code, credit_rows: credit, noncredit_rows: noncredit });
  const typicalRows = [
    trow("1230.30", CNA, "nurse assistant", 48, 65, "Nurse Assistant", 0, "American River College", "NURSE 100", 50, 34),
    trow("1230.30", CNA, "acute care nurse assistant", 10, 65, "Acute Care Nurse Assistant", 0, "Crafton Hills College", "CNA/N 631", 4, 15),
    trow("1230.30", CNA, "home health aide", 7, 65, "Certified Home Health Aide", 2, "Columbia College", "NURSE 153", 7, 0),
    trow("1230.20", LVN, "fundamentals nurse", 13, 44, "FUNDAMENTALS OF NURSING", 3, "Allan Hancock College", "NURS 317", 30, 0, ["Allan Hancock College", "Chaffey College"]),
    trow("1230.20", LVN, "fundamentals vocational nurse", 10, 44, "Fundamentals of Vocational Nursing", 5, "Bakersfield College", "VNRS B69", 14, 1),
    trow("1230.20", LVN, "pharmacology", 8, 44, "Pharmacology", 1, "Allan Hancock College", "NURS 310", 13, 0),
    trow("1230.20", LVN, "vocational nurse", 8, 44, "Vocational Nursing I", 6, "Cerro Coso Community College", "HCRSC 113", 25, 3),
    // A second spelling of the first family: folded on its stems, colleges unioned.
    trow("1230.20", LVN, "nurse fundamentals", 2, 44, "Nursing Fundamentals", 3, "Madera College", "LVN 111", 2, 0, ["Madera College", "Merced College"]),
    trow("1208.00", "Medical Assisting", "medical assistant", 14, 57, "Medical Assisting Practicum", 0, "Chabot College", "MEDA 70A", 13, 4),
    trow("1208.00", "Medical Assisting", "medical terminology", 13, 57, "Medical Terminology", 3, "Cabrillo College", "MA 70", 14, 0),
    trow("1205.10", "Phlebotomy", "phlebotomy technician", 11, 26, "Phlebotomy Technician", 0, "Cerro Coso Community College", "HCRS C060", 4, 14),
    trow("1230.10", RN, "fundamentals nurse", 30, 80, "Fundamentals of Nursing", 4, "Bakersfield College", "NURS B40", 42, 0),
    trow("1217.00", "Surgical Technician", "introduction surgical technology", 3, 5, "Introduction to Surgical Technology", 2, "Cosumnes River College", "SURG 100", 3, 0),
    trow("1209.00", "Hospital Central Service Technician", "central service technology", 2, 5, "CENTRAL SERVICE TECHNOLOGY", 3.5, "Skyline College", "SURG 448", 4, 0),
  ];
  const teach = (college, top_code, top_title, course_count) => ({ college, top_code, top_title, course_count });
  const teachers = [
    teach("Santa Ana College", "1208.00", "Medical Assisting", 12), teach("Golden West College", "1208.00", "Medical Assisting", 9),
    teach("Saddleback College", "1208.00", "Medical Assisting", 6), teach("Long Beach City College", "1208.00", "Medical Assisting", 10),
    teach("Santiago Canyon College", "1205.10", "Phlebotomy", 2), teach("Long Beach City College", "1205.10", "Phlebotomy", 3),
    teach("Golden West College", "1230.10", RN, 23), teach("Saddleback College", "1230.10", RN, 33), teach("Pasadena City College", "1230.10", RN, 30),
    teach("Cypress College", "1225.00", "Radiologic Technology", 20), teach("Long Beach City College", "1225.00", "Radiologic Technology", 25),
    teach("Cosumnes River College", "1217.00", "Surgical Technician", 12), teach("Skyline College", "1217.00", "Surgical Technician", 8),
    teach("Skyline College", "1209.00", "Hospital Central Service Technician", 3),
  ];
  const recs = new Map([
    ["Acute Care Nursing Assistant", { rec_kind: "local_modal", n_recs: 1, n_adopter_colleges: 1,
      recs: [{ cid: null, credit: "6 hours in Acute Care Nursing Assistant: Vocational Nursing Foundations", colleges: 1, example_course: "NURVN 414" }] }],
    ["Certified Nurse Assistant (CNA) Certification", { rec_kind: "local_modal", n_recs: 2, n_adopter_colleges: 2, recs: [
      { cid: null, credit: "3 hours in Lifelong Learning and Self Development", colleges: 1, example_course: "LACCD GE 7" },
      { cid: null, credit: "6 hours in Nurse Assistant Training", colleges: 1, example_course: "HS 061" }] }],
  ]);
  const adopters = new Map([
    ["Acute Care Nursing Assistant", [{ name: "Chaffey College", url: null }]],
    ["Certified Nurse Assistant (CNA) Certification", [{ name: "Los Angeles City College", url: null }, { name: "Lemoore College", url: null }]],
  ]);
  const geo11 = new Map(geoMap);
  geo11.set("Cosumnes River College", geo("Greater Sacramento", "Sacramento"));
  geo11.set("Skyline College", geo("Bay Area", "San Mateo"));
  const matched = ["Licensed Vocational Nurse (LVN) License", "Certified Nurse Assistant (CNA) Certification", "LVN License",
    "Nurse Assistant Training", "Acute Care Nursing Assistant", "Certified Nursing Assistant (CNA)"];
  const heldTitles = G.pickHeldTitles(matched, ["cna"]).slice(0, 4);
  const heldTerms = ["cna", "nurse assistant", "certified nurse assistant"];
  const orangePt = { ...orange, point: G.placePoint(orange, geoMap) };

  // The fold.
  const T = G.foldTypicalRows(typicalRows);
  check("(11) one entry per program, courses ranked by colleges, the program's college count carried as the denominator",
    T.size === 7 && T.get("1230.30").courses.length === 3 && T.get("1230.30").courses[0].n === 48 && T.get("1230.30").program_colleges === 65
    && G.TYPICAL_COURSES_PER_PROGRAM === 8 && G.foldTypicalRows(null).size === 0);
  const lvnT = T.get("1230.20");
  check("(11) ⭐ two spellings of one course family fold on their stems (fundamentals nurse + nurse fundamentals) — four families, the count in colleges kept",
    lvnT.courses.length === 4 && lvnT.courses[0].title === "Fundamentals of Nursing" && lvnT.courses[0].n === 13 && !lvnT.courses.some((c) => /Nursing Fundamentals/.test(c.title))
    && G.typicalFoldKey("nurse fundamentals") === G.typicalFoldKey("fundamentals nurse") && G.typicalFoldKey("fundamentals vocational nurse") !== G.typicalFoldKey("fundamentals nurse"),
    JSON.stringify(lvnT.courses.map((c) => [c.title, c.n])));
  check("(11) a title the college typed in capitals renders in title case; a mixed-case title is kept as written",
    G.titleCaseIfShouting("FUNDAMENTALS OF NURSING") === "Fundamentals of Nursing" && G.titleCaseIfShouting("ADV/HOSPITAL CENT SVC TECH") === "Adv/Hospital Cent Svc Tech"
    && G.titleCaseIfShouting("Vocational Nursing I") === "Vocational Nursing I" && G.titleCaseIfShouting("NURSING SKILLS LAB II") === "Nursing Skills Lab II" && G.titleCaseIfShouting("") === "");

  // The QUICK LIST.
  const ql = G.buildQuickList(T, [{ top_code: "1230.20", background: false }, { top_code: "1230.30", background: true }]);
  check("(11) ⭐ the QUICK LIST renders the held program first (what the credential covers), then the target (what to ask about), counted in colleges, statewide",
    ql.indexOf("## Typical Certified Nurse Assistant courses (the program that trains the credential held") < ql.indexOf("## Typical Licensed Vocational Nursing courses (the program the visitor wants to enter")
    && ql.includes("  - Nurse Assistant — at 48 of 65 colleges (e.g. American River College · NURSE 100; credit at some colleges, noncredit at others)\n")
    && ql.includes("  - Fundamentals of Nursing — at 13 of 44 colleges (e.g. Allan Hancock College · NURS 317; usually 3 units)\n")
    && ql.includes("65 colleges teach the program statewide") && /QUICK LIST — typical courses in each program, STATEWIDE/.test(ql), ql);
  check("(11) the quick list says the held list generalizes because the visitor did not say where they trained, and asks for the two-column table after the first paragraph",
    /The visitor did not say where they trained, so the held program's list generalizes/.test(ql) && /two-column table the rule describes, right after the first paragraph/.test(ql));
  check("(11) a program with no rows is skipped, no programs render nothing, an unknown role reads as a matched program",
    G.buildQuickList(T, [{ top_code: "9999.99", background: false }]) === "" && G.buildQuickList(T, []) === ""
    && /a program the question matched/.test(G.buildQuickList(T, [{ top_code: "1230.20", background: null }])));

  // The precedent, in the block.
  const pl = G.buildPrecedentLines(["Acute Care Nursing Assistant", "Certified Nurse Assistant (CNA) Certification"], recs, adopters);
  check("(11) ⭐ the Chaffey precedent renders as one line pairing the single adopter with its course and credit",
    pl.includes("  - Chaffey College articulated Acute Care Nursing Assistant against 6 hours in Acute Care Nursing Assistant: Vocational Nursing Foundations (NURVN 414)"), pl);
  check("(11) two adopters with one college per line are never paired to a course; the adopters are listed",
    pl.includes("  - 1 college(s) articulated Certified Nurse Assistant (CNA) Certification as 6 hours in Nurse Assistant Training (HS 061) — adopters on record: Los Angeles City College, Lemoore College"), pl);
  check("(11) ⭐ none on record is said only when the record was read: an empty record says none, a null record says nothing, no held title says nothing",
    /PRECEDENT ON RECORD for the credential held: none/.test(G.buildPrecedentLines(["EMT Certification"], new Map(), null))
    && G.buildPrecedentLines(["EMT Certification"], null, null) === "" && G.buildPrecedentLines([], recs, adopters) === "");

  // The held program and the flyer's targets.
  const pairsPt = G.pickProspectivePairs(offerings, coreKeywords, null, orangePt, geoMap);
  check("(11) ⭐ the held program is the one the BACKGROUND mark falls on (CNA for a CNA holder); every-section-background falls back to an alias, and 'nursing' names none; no picks, the alias alone",
    JSON.stringify(G.heldProgramTops(pairsPt, ["cna"], heldTerms, heldTitles)) === '["1230.30"]'
    && G.heldProgramTops(pairsPt, ["nursing"], ["nursing"], heldTitles).length === 0
    && JSON.stringify(G.heldProgramTops([], ["cna"], ["cna"], [])) === '["1230.30"]'
    && G.heldProgramTops(pairsPt, [], [], []).length === 0);
  const rel = G.relatedProgramTops(["1230.30"]);
  check("(11) the flyer's targets are Sam's list in his order, LVN first, seven programs; an unknown held program has none",
    rel.length === 7 && rel.map((t) => t.top).join(",") === "1230.20,1230.10,1208.00,1205.10,1225.00,1217.00,1209.00"
    && rel.every((t) => t.label && t.from === "1230.30") && G.relatedProgramTops(["0000.00"]).length === 0 && G.relatedProgramTops([]).length === 0);
  check("(11) the crosswalk is keyed by real codes, lists no program as its own target, carries aliases and plain-words labels",
    Object.entries(G.RELATED_PROGRAMS).every(([top, e]) => /^\d{4}\.\d{2}$/.test(top) && e.label && e.aliases.length > 0
      && e.targets.every((t) => t.top !== top && /^\d{4}\.\d{2}$/.test(t.top) && t.label)));

  // The flyer.
  const fl = G.buildRelatedPrograms(["1230.30"], rel, teachers, T, null, orangePt, geo11, ["1230.20", "1230.30"]);
  check("(11) ⭐ the flyer names the team's list with no person's name, skips the programs the block renders, and calls every line a request",
    /OTHER PROGRAMS A CERTIFIED NURSE ASSISTANT \(CNA\) COMMONLY COUNTS TOWARD — the CPL team's counselor list, checked against the catalog data/.test(fl)
    && !/\bSam\b|\(Sam|Lee,/.test(fl) && !/Vocational Nursing \(LVN\)/.test(fl) && /never a determination/.test(fl) && /Offer them briefly at the END of the answer/.test(fl), fl);
  check("(11) ⭐ a program taught in the visitor's county names the in-county colleges nearest first, two named and the rest counted, with its typical first courses",
    fl.includes("  - Medical Assisting — 57 college(s) teach it statewide; in Orange County: 3 (Santa Ana College, Golden West College, …); typical first courses: Medical Assisting Practicum, Medical Terminology."), fl);
  check("(11) ⭐ a program with no college in the county says what the catalog data lists and names the nearest with a distance",
    /  - Surgical Technology — 5 college\(s\) teach it statewide; the catalog data lists none in Orange County; nearest: (Cosumnes River College|Skyline College) \(about \d+ miles from the center of Orange County\), (Cosumnes River College|Skyline College) \(about \d+ miles from the center of Orange County\); typical first courses: Introduction to Surgical Technology\./.test(fl), fl);
  check("(11) sterile processing renders under the team's plain label from the catalog data's own program code",
    /  - Sterile Processing \(Central Service Technician\) — 5 college\(s\) teach it statewide; the catalog data lists none in Orange County; nearest: Skyline College \(about \d+ miles/.test(fl), fl);
  check("(11) a named college is answered for that college: it teaches the program, or the catalog data lists no course in it there and the nearest follow",
    (() => {
      const sb = { ...geoMap.get("Saddleback College"), college: "Saddleback College", point: G.collegePoint("Saddleback College") };
      const f = G.buildRelatedPrograms(["1230.30"], rel, teachers, T, "Saddleback College", sb, geo11, ["1230.20", "1230.30"]);
      return /Medical Assisting — 57 college\(s\) teach it statewide; Saddleback College teaches it;/.test(f)
        && /Phlebotomy — 26 college\(s\) teach it statewide; the catalog data lists no course in it at Saddleback College; nearest: Santiago Canyon College \(about \d+ miles from Saddleback College\), Long Beach City College/.test(f);
    })());
  check("(11) no held program, no targets, or no catalog rows for a program: nothing, or the line left out",
    G.buildRelatedPrograms([], rel, teachers, T, null, orangePt, geo11) === "" && G.buildRelatedPrograms(["1230.30"], [], teachers, T, null, orangePt, geo11) === ""
    && !/Radiologic/.test(G.buildRelatedPrograms(["1230.30"], rel, teachers.filter((r) => r.top_code !== "1225.00"), new Map(), null, orangePt, geo11)));

  // The whole block.
  const pairs5 = G.pickProspectivePairs(offerings, coreKeywords, null, orange, geoMap);
  const extras = { typical: T, teachers, recs, adopters, geoMap: geo11 };
  const full = G.buildProspectiveContext(pairs5, courses, heldTitles, null, orange, ["cna"], heldTerms, extras);
  check("(11) ⭐ every course line names its college first, and the intro says a course belongs to the college on its own line",
    full.includes("  - Pasadena City College · NURS 102 — Fundamentals of Vocational Nursing – Theory (5 units)\n")
    && full.includes("  - Chaffey College · NURVN 414 — Acute Care Nursing Assistant: Vocational Nursing Foundations (6 units)\n")
    && !/\n  - NURS 102 /.test(full) && /Every course line names its college first/.test(full));
  const qAt = full.indexOf("QUICK LIST"), pAt = full.indexOf("PRECEDENT ON RECORD"), fAt = full.indexOf("OTHER PROGRAMS A CERTIFIED NURSE ASSISTANT"), sAt = full.indexOf("## Licensed Vocational Nursing (TOP 1230.20)");
  check("(11) ⭐ the quick list, the precedent and the flyer render before the course lists, in that order",
    qAt > 0 && pAt > qAt && fAt > pAt && sAt > fAt, `q@${qAt} p@${pAt} f@${fAt} s@${sAt}`);
  check("(11) inside the block the flyer skips the two programs the block renders (LVN, CNA) and the precedent names Chaffey",
    !/  - Vocational Nursing \(LVN\) —/.test(full) && /  - Medical Assisting —/.test(full) && /Chaffey College articulated Acute Care Nursing Assistant/.test(full));
  check("(11) the precedent needs a holding phrase: with none, no precedent lines (an LVN award must never read as the CNA holder's)",
    !/PRECEDENT ON RECORD/.test(G.buildProspectiveContext(pairs5, courses, held, null, orange, [], [], extras)));
  check("(11) the fail-safe holds with extras: a phrase every section answers to marks nothing, names no held program, and the quick list carries no role",
    (() => {
      const a = G.buildProspectiveContext(pairs5, courses, heldTitles, null, orange, ["nursing"], ["nursing"], extras);
      return !/BACKGROUND|OTHER PROGRAMS/.test(a) && /a program the question matched/.test(a) && !/credential held — what the credential covers/.test(a);
    })());
  check("(11) without extras the block renders as v71 did plus the college on every line: no quick list, no precedent, no flyer",
    (() => { const v = G.buildProspectiveContext(pairs5, courses, heldTitles, null, orange, ["cna"], heldTerms); return !/QUICK LIST|PRECEDENT ON RECORD|OTHER PROGRAMS/.test(v) && /  - Pasadena City College · NURS 102/.test(v); })());

  // Wiring, the rule, the smoke, the schema of record.
  check("(11) ⭐ the handler runs the reads concurrently (v91: four, the precedent's course the fourth) and hands the folded typical rows, the teachers, the record and the geography to the builder",
    /const \[courseRows, typicalRows, teacherRows, precedentCourses\] = await Promise\.all\(\[\s*fetchProgramCourses\(pairs, sb\),\s*fetchTypicalCourses\(typicalTops, sb\),\s*fetchProgramTeachers\(related\.map\(\(t: any\) => String\(t\.top\)\), sb\),\s*heldPhrases\.length > 0 \? fetchPrecedentCourses\(/.test(SRC)
    && /\{ typical: foldTypicalRows\(typicalRows\), teachers: teacherRows, recs, adopters, geoMap, precedentCourses,\s*settled: buildCredentialStatewide\(statewideCredit, askedGeo, geoMap\) \}\)/.test(SRC));
  check("(11) the typical-courses read is the program_typical_courses RPC and the teachers read is one PostgREST query on the offerings rollup, both fail-safe",
    /sb\.rpc\("program_typical_courses", \{ top_codes: codes, min_colleges: 2, per_top: 40 \}\)/.test(SRC) && /typical courses unavailable/.test(SRC)
    && /sb\.from\("coci_college_offerings"\)\s*\.select\("college, top_code, top_title, course_count"\)/.test(SRC) && /program teachers unavailable/.test(SRC));
  check("(11) the flyer's targets exclude the programs the block renders as sections",
    /const related = relatedProgramTops\(heldTops\)\.filter\(\(t: any\) => !sectionTops\.includes\(t\.top\)\);/.test(SRC));
  const rule11 = (SRC.match(/const PROSPECTIVE_RULE = `([\s\S]*?)`;/) || [])[1] || "";
  check("(11) ⭐ the rule asks for the two-column table right after the first paragraph, held program left, target right, from the QUICK LIST",
    /- THEN THE QUICK LIST\. Right after the first paragraph, give a two-column markdown table from the section's QUICK LIST/.test(rule11)
    && rule11.indexOf("- THEN THE QUICK LIST.") > rule11.indexOf("- LEAD WITH THE ANSWER.") && rule11.indexOf("- THEN THE QUICK LIST.") < rule11.indexOf("- WORK FROM THE COURSE LIST."));
  check("(11) ⭐ the rule puts the college on every course line, cites the PRECEDENT ON RECORD lines, and closes with the flyer before the never-invent line",
    /- THE COLLEGE IS ON EVERY COURSE LINE\./.test(rule11) && /The PRECEDENT ON RECORD lines inside the section are that record/.test(rule11)
    && /- CLOSE WITH THE FLYER when the section carries OTHER PROGRAMS/.test(rule11) && rule11.indexOf("- CLOSE WITH THE FLYER") < rule11.indexOf("- NEVER invent a course"));
  const offRule = (SRC.match(/const OFFERINGS_RULE = `([\s\S]*?)`;/) || [])[1] || "";
  const progRule = (SRC.match(/const PROGRAMS_RULE = `([\s\S]*?)`;/) || [])[1] || "";
  check("(11) ⭐ no rendered catalog text says COCI: the builders and the catalog rules call it the catalog data, and the always-on rule carries the ban once",
    !/COCI/.test(full) && !/COCI/.test(G.buildOfferingsContext(offerings, null, orange, coreKeywords, geoMap)) && !/COCI/.test(rule11) && !/COCI/.test(progRule)
    && /Program Catalog: WHICH COLLEGES AWARD THIS \(program catalog data —/.test(SRC) && !/COCI (catalog|offerings|program export|course lists)/.test(SRC)
    && /CALL THE SOURCE "THE COLLEGE CATALOG DATA" \(or "the catalog data"\), never "COCI"/.test(offRule) && (offRule.match(/COCI/g) || []).length === 1);
  check("(11) ⭐ when the visitor names the system or MIS, Sierra answers from the catalog data and never denies it or repeats the name (S803, smoke 7v)",
    /WHEN THE VISITOR NAMES THAT SYSTEM, OR MIS, THEMSELVES[^\n]*never say you lack access to a system by either name, and never repeat either name back/.test(offRule));
  const namingRule = (SRC.match(/const NAMING_RULE = `([\s\S]*?)`;/) || [])[1] || "";
  check("(11) ⭐ the always-sent naming rule bans COCI in every answer, a library piece's or the visitor's words included (S803, smoke 17)",
    /NEVER WRITE "COCI" in an answer/.test(namingRule) && /when a library piece, a record or the visitor's own words say COCI/.test(namingRule)
    && /\$\{NAMING_RULE\}/.test(SRC));
  check("(11) ⭐ the smoke fails every mode whose answer says COCI (a counted shape) and 7c reads for the quick-list table, the flyer, the college on the line, and the RPC",
    SMOKE.includes("answer should NOT match /\\bCOCI\\b/") && SMOKE.includes("7c ⭐ the QUICK LIST") && SMOKE.includes("7c ⭐ the flyer")
    && SMOKE.includes("7c ⭐ a course is named with its own college") && SMOKE.includes('/rpc/program_typical_courses') && SMOKE.includes("VOC[ -]?VN[ -]?1\\b|Vocational Nursing 1\\b"));
  const sqlPath = "chatbox/supabase_program_typical_courses.sql";
  const sql = fs.existsSync(sqlPath) ? fs.readFileSync(sqlPath, "utf8") : "";
  check("(11) the schema of record and its verify file exist, with the grants naming the API roles",
    /create or replace function public\.program_typical_courses\(/.test(sql) && /create or replace function public\.cpl_course_title_norm\(title text\)/.test(sql)
    && /grant execute on function public\.program_typical_courses\(text\[\], integer, integer\) to anon, authenticated, service_role;/.test(sql)
    && fs.existsSync("chatbox/verify_program_typical_courses.sql"));
  // 2026-09-30 (S308/S309): the per-row normalizer call inside the function
  // took 72 ms to 4,178 ms on the same 723 rows and failed smoke 7c against the
  // anon key's 3 s. The normal form is a stored column now, and a normalizer
  // revision must recompute it: a stored value does not follow its function.
  const ptc = sql.slice(sql.indexOf("create or replace function public.program_typical_courses("));
  const normAt = sql.indexOf("create or replace function public.cpl_course_title_norm(title text)");
  const colAt = sql.indexOf("generated always as (public.cpl_course_title_norm(course_title)) stored");
  const recAt = sql.indexOf("set title_norm = default");
  check("(11) ⭐ program_typical_courses reads the stored title_norm, never the normalizer per row",
    /c\.title_norm as norm/.test(ptc) && !/cpl_course_title_norm\(/.test(ptc.slice(0, ptc.indexOf("$function$;"))));
  check("(11) ⭐ the file stores the normal form and recomputes it right after the normalizer",
    normAt !== -1 && colAt > normAt && recAt > colAt && recAt < sql.indexOf("create or replace function public.program_typical_courses(")
    && /A0 FAIL: % rows carry a stale title_norm/.test(fs.readFileSync("chatbox/verify_program_typical_courses.sql", "utf8")));

  // The paired course names its program (S372; Sam, Sheet 69 item 3, "Tune it").
  const nurvn = { college: "Chaffey College", subject: "NURVN", course_number: "414",
    course_title: "Acute Care Nursing Assistant: Vocational Nursing Foundations", units: "6.0", top_code: "1230.20", top_title: "Licensed Vocational Nursing" };
  const info = new Map([[G.precedentCourseKey("Chaffey College", "NURVN 414"), nurvn]]);
  const lvn = [{ top: "1230.20", title: "Licensed Vocational Nursing" }];
  const tuned = G.buildPrecedentLines(["Acute Care Nursing Assistant"], recs, adopters, info, lvn);
  check("(13) ⭐ the Chaffey line names NURVN 414's program and marks it as the precedent for the program the visitor wants to enter",
    tuned.includes("  - Chaffey College articulated Acute Care Nursing Assistant against 6 hours in Acute Care Nursing Assistant: Vocational Nursing Foundations (NURVN 414) — NURVN 414 is a Licensed Vocational Nursing course at Chaffey College (6 units), the program the visitor wants to enter: this is the precedent for this request"), tuned);
  check("(13) ⭐ a marked line carries the instruction never to call the request a first",
    /A line that names the program the visitor wants to enter is the precedent for this request: cite its college, course and units after the courses, and never say the request would be a first\./.test(tuned), tuned);
  // It stood last of four when two answers left it out (S880, the quick test's question 7c). Only the order changes.
  const both = ["Certified Nurse Assistant (CNA) Certification", "Acute Care Nursing Assistant"];
  const rowsOf = (targets) => G.buildPrecedentLines(both, recs, adopters, info, targets).split("\n").filter((l) => l.startsWith("  - "));
  const plain = rowsOf(null), first = rowsOf(lvn);
  check("(13) ⭐ the marked line comes first in the list, and the others keep their order",
    plain.length === 3 && plain[2].includes("NURVN 414") && first[0] === plain[2] + ", the program the visitor wants to enter: this is the precedent for this request"
    && JSON.stringify(first.slice(1)) === JSON.stringify(plain.slice(0, 2)), first.join("\n"));
  const noTarget = G.buildPrecedentLines(["Acute Care Nursing Assistant"], recs, adopters, info, null);
  check("(13) without a target section the line names the course's program but marks nothing",
    /NURVN 414 is a Licensed Vocational Nursing course at Chaffey College \(6 units\)/.test(noTarget)
    && !/the program the visitor wants to enter/.test(noTarget) && !/never say the request would be a first/.test(noTarget), noTarget);
  const topOnly = new Map([[G.precedentCourseKey("Chaffey College", "NURVN 414"), { ...nurvn, course_title: "Nurse Assistant" }]]);
  check("(13) ⭐ the TOP code alone never marks a line: a course whose title shares no word with the program's stays unmarked",
    !/the program the visitor wants to enter/.test(G.buildPrecedentLines(["Acute Care Nursing Assistant"], recs, adopters, topOnly, lvn)));
  check("(13) a different program's TOP marks nothing, and no course line renders the line as before",
    !/the program the visitor wants to enter/.test(G.buildPrecedentLines(["Acute Care Nursing Assistant"], recs, adopters, info, [{ top: "1230.10", title: "Registered Nursing" }]))
    && G.buildPrecedentLines(["Acute Care Nursing Assistant"], recs, adopters, null, lvn) === G.buildPrecedentLines(["Acute Care Nursing Assistant"], recs, adopters));
  check("(13) the course key reads NURVN-414, NURVN 414 and nurvn414 alike",
    G.precedentCourseKey("Chaffey College", "NURVN-414") === G.precedentCourseKey("Chaffey College", "NURVN 414")
    && G.precedentCourseKey("Chaffey College", "nurvn414") === G.precedentCourseKey("Chaffey College", "NURVN 414"));
  const calls = [];
  const fakeSb = (rows, err) => ({
    from(t) {
      const q = { t, ins: [] };
      q.select = () => q;
      q.in = (c, v) => { q.ins.push([c, v]); return q; };
      q.limit = () => { calls.push(q); return Promise.resolve({ data: rows, error: err || null }); };
      return q;
    },
  });
  PENDING.push(G.fetchPrecedentCourses(["Acute Care Nursing Assistant", "Certified Nurse Assistant (CNA) Certification"], recs, adopters, fakeSb([nurvn])).then((m) => {
    const q = calls[0];
    check("(13) ⭐ one read of chatbox_college_courses for the single adopter's course; two-adopter lines are never read",
      q && q.t === "chatbox_college_courses" && JSON.stringify(q.ins) === JSON.stringify([["college", ["Chaffey College"]], ["subject", ["NURVN"]], ["course_number", ["414"]]])
      && m instanceof Map && m.get(G.precedentCourseKey("Chaffey College", "NURVN 414")) === nurvn, JSON.stringify(q && q.ins));
    return G.fetchPrecedentCourses(["Acute Care Nursing Assistant"], recs, adopters, fakeSb(null, { message: "timeout" }));
  }).then((m) => {
    check("(13) a failed read is null, and the line renders as before", m === null);
    return Promise.all([G.fetchPrecedentCourses([], recs, adopters, fakeSb([])), G.fetchPrecedentCourses(["Acute Care Nursing Assistant"], null, adopters, fakeSb([]))]);
  }).then(([a, b]) => check("(13) no held title or no record makes no read", a === null && b === null && calls.length === 2))
    .catch((e) => check("(13) fetchPrecedentCourses — driver threw: " + (e && e.message), false)));
  const fullTuned = G.buildProspectiveContext(pairs5, courses, heldTitles, null, orange, ["cna"], heldTerms, { ...extras, precedentCourses: info });
  check("(13) ⭐ inside the Orange County block the Chaffey precedent is marked for the LVN program",
    /NURVN 414 is a Licensed Vocational Nursing course at Chaffey College \(6 units\), the program the visitor wants to enter: this is the precedent for this request/.test(fullTuned));
  check("(13) the turn reads the precedent's course beside the other three, only with a holding phrase, and fails safe",
    /heldPhrases\.length > 0 \? fetchPrecedentCourses\(heldTitles, recs, adopters, sb\)\.catch\(\(\) => null\) : Promise\.resolve\(null\)/.test(SRC)
    && /geoMap, precedentCourses,\s*settled:/.test(SRC));
  // The credit worked out from every college's exhibits takes the place of these lines: with both in the prompt, two live
  // answers followed the older ones and left Chaffey out (December 30, 2026).
  const settledHere = G.buildProspectiveContext(pairs5, courses, heldTitles, null, orange, ["cna"], heldTerms,
    { ...extras, precedentCourses: info, settled: "\nPRECEDENT ON RECORD for CNA:\nNAME THIS ONE: Chaffey College has already approved NURVN 414.\n" });
  check("(13) ⭐ where the statewide result is known, it is the block's only precedent section",
    /NAME THIS ONE: Chaffey/.test(settledHere) && (settledHere.match(/PRECEDENT ON RECORD/g) || []).length === 1 && !/articulated Acute Care/.test(settledHere), settledHere.slice(0, 600));
});

// Smoke run 38255175428 (2026-10-12, S370): 7c opened "Start by asking Santa Ana College's
// CPL coordinator to review your CNA training against VN 220 ... at Long Beach City College",
// then corrected itself in the same sentence. The place block says to treat the place as home
// and the request bullet named "<college>" without saying which, so the opening fused a
// college in the place with the nearest course outside it. The rule now says whose
// coordinator takes the request, states it positively (a quoted bad sentence gets
// reproduced: cpl_memory prompt-quoting-bad-sentence-reproduced-2026-10-02), and asks for
// the answer to be written once, in order.
block("12. the request goes to the course's own college, and the answer is written once", () => {
  const rule = (SRC.match(/const PROSPECTIVE_RULE = `([\s\S]*?)`;/) || [])[1] || "";
  const lead = rule.slice(rule.indexOf("- LEAD WITH THE ANSWER."), rule.indexOf("\n", rule.indexOf("- LEAD WITH THE ANSWER.")));
  check("(12) ⭐ the LEAD bullet sends the request to the college that teaches the course, even outside the place",
    /The request goes to the college that teaches the course: the coordinator you name in that sentence is that college's, even when the nearest course sits outside the visitor's place/.test(lead));
  check("(12) ⭐ …a college in the place enters only for what it teaches itself",
    /a college in the place enters the answer only for what it teaches itself/.test(lead));
  check("(12) ⭐ the LEAD bullet asks for the answer written straight through, never restarted",
    /Choose that course and its college before the first word, then write the answer straight through/.test(lead)
    && /never stops partway to restart or correct itself/.test(lead));
  check("(12) the request bullet names whose coordinator: the college that teaches the course",
    /ask the CPL coordinator at <the college that teaches the course> to review your <credential> against <course>/.test(rule));
  check("(12) the rule never quotes the recorded self-correction (a quoted bad sentence gets reproduced)",
    !/let me give you the right starting point/i.test(SRC) && !/Start by asking Santa Ana/i.test(rule));
});

// ── Report ──────────────────────────────────────────────────────────────────
Promise.all(PENDING).then(() => {
  let passed = 0;
  for (const [name, ok, why] of results) {
    if (ok) passed++;
    console.log(`  ${ok ? "ok  " : "FAIL"} ${name}${!ok && why ? " — " + why : ""}`);
  }
  console.log(`\nsierra_prospective_credit.test.js: ${passed}/${results.length} checks passed`);
  if (passed !== results.length) process.exitCode = 1;
});
