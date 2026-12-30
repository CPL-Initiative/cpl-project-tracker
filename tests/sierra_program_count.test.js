// How many colleges have the program asked about: worked out from the rows, never
// left to the model.
//
// WHY THIS FILE EXISTS. On 2026-12-30 Sierra was asked which colleges offer an
// LVN program and said "roughly 65 colleges". The block built from that search
// opened with "56 college(s) below have a matching program": it counted bridges
// for people who already hold the license ("LVN to RN"), programs the state lists
// as Approved and not Active, and one being taught out. A rule in words had not
// held her number before, so the block now works the number out and states it last.
//
// THE LVN NUMBER IS 38. Every row of the live search, read one title at a time:
// 38 colleges with an active program of their own, 12 with only a bridge, 5 with
// only an Approved program, 1 teaching its program out. A first count said 37. It
// took Golden West, whose three programs are all bridges, and it missed Chaffey
// ("Nursing: Vocational") and Imperial Valley ("Nursing - Vocational (V.N.)"),
// which the search finds by their code and not by their title.
//
// Run from repo root: `npm test` (or `node tests/sierra_program_count.test.js`).
const fs = require("fs");
const { liftBlock } = require("./lib/lift_ts");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
function block(label, fn) {
  try { fn(); } catch (e) { check(label + " — driver threw: " + (e && e.message), false); }
}

const FN = fs.readFileSync("chatbox/supabase/functions/cpl-chat/index.ts", "utf8");
const FIX = JSON.parse(fs.readFileSync("tests/fixtures/sierra_program_rows_2026-12-30.json", "utf8"));

// The builder reads the question's words with the search's own vocabulary, which
// sits in another part of the file, so the two parts are lifted as one.
let S = null;
block("lift", () => {
  const part = (from, to) => {
    const a = FN.indexOf(from), b = FN.indexOf(to);
    if (a < 0 || b < a) throw new Error("lift: " + from + " … " + to);
    return FN.slice(a, b);
  };
  const src = part("const TOPIC_SYNONYMS", "async function searchExhibitsByTopic")
    + part("// Proximity band for ranking", "// ── Build topic context (organized by college)") + "\n// THE END";
  S = liftBlock(src, "const TOPIC_SYNONYMS", "// THE END", ["buildProgramsContext", "askedProgram", "isBridge"]);
});
if (!S) S = { buildProgramsContext: () => "", askedProgram: () => null, isBridge: () => false };

const rowsOf = (list) => FIX[list].map(([college, program_title, status, top_code, cip_code, matched_via]) => ({
  college, program_title, award: null, status, top_code, top_title: FIX.tops[top_code],
  cip_code, cip_title: cip_code ? FIX.cips[cip_code] : null, matched_via,
  region: FIX.places[college][0], county: FIX.places[college][1],
}));
const LVN = rowsOf("lvn"), DENTAL = rowsOf("dental_hygiene");
const at = (...colleges) => LVN.filter((r) => colleges.includes(r.college));
const row = (college, program_title, more) => Object.assign({
  college, program_title, award: "A.S. Degree", status: "Active", top_code: "0956.50", top_title: "Welding Technology",
  cip_code: null, cip_title: null, matched_via: "title", region: null, county: null,
}, more);

const ask = (q) => S.askedProgram(q, null);
const LVN_ASK = "Which colleges offer an LVN program?";
const ctxOf = (rows, q, place) => S.buildProgramsContext(rows, null, place || null, null, ask(q));
const last = (ctx) => ctx.trimEnd().split("\n").pop();
const verdict = (rows, q, place) => last(ctxOf(rows, q, place));
const fill = (rows, n) => Array.from({ length: n }, (x, i) => rows[i % rows.length]);   // the same rows again, up to n
const placeLine = (ctx) => (/^### (?:In |The current program catalog).*$/m.exec(ctx) || [""])[0];
const ORANGE = { county: "Orange", region: "Orange County", label: "Orange County" };
const LOS_ANGELES = { county: "Los Angeles", region: "Los Angeles", label: "Los Angeles County" };

// ── 1. The LVN question ──────────────────────────────────────────────────────
block("1. the LVN question", () => {
  const ctx = ctxOf(LVN, LVN_ASK), v = last(ctx);
  check("(1) the search returned the whole set, 117 rows at 56 colleges",
    LVN.length === 117 && new Set(LVN.map((r) => r.college)).size === 56);
  check("(1) 38 colleges have an active program of their own, and the count is exact",
    /^STATEWIDE COUNT, every match included: 38 colleges have an active program of their own /.test(v), v);
  check("(1) the count closes the block and is the only statewide number to give",
    /The only statewide number of colleges to give for this program is 38\.$/.test(v), v);
  check("(1) the bridges stand apart, with one title to show what they are",
    /[:;] 12 have only a bridge such as "[^"]*Nurse to Registered Nurse", for people who already hold the license/.test(v), v);
  check("(1) the approved programs stand apart", / 5 have only a program approved, not yet active/.test(v), v);
  check("(1) the program being taught out stands apart", / 1 has only a program being taught out/.test(v), v);
  check("(1) an empty group is not named", !/another name/.test(v), v);
  check("(1) and the groups are never to be added", /Never add the groups together\./.test(v), v);
  check("(1) the colleges not shown are counted the same way",
    /^  \.\.\. and 30 more with an active program of their own\.$/m.test(ctx), ctx.slice(-900));
  check("(1) the old counts are gone: every college with a row, whatever its program",
    !/college\(s\) (?:below )?have a matching program|NOT an exhaustive list/.test(ctx));
});

// Each college beside one that has a program of its own (Citrus), so its group
// shows in the closing line.
block("1b. who is in which group", () => {
  const BRIDGE_ONLY = ["American River College", "College of the Canyons", "Cypress College", "East Los Angeles College",
    "Golden West College", "Lemoore College", "Los Angeles Harbor College", "Los Angeles Trade Technical College",
    "Saddleback College", "San Diego City College", "Santa Monica College", "Yuba College"];
  const APPROVED_ONLY = ["Chabot College", "Crafton Hills College", "De Anza College", "Lassen College", "MiraCosta College"];
  const wrong = [];
  for (const college of new Set(LVN.map((r) => r.college))) {
    if (college === "Citrus College") continue;
    const v = verdict(at("Citrus College", college), LVN_ASK);
    const got = / 2 colleges have an active program of their own/.test(v) ? "own" : / 1 has only a bridge/.test(v) ? "bridge"
      : / 1 has only a program approved/.test(v) ? "approved" : / 1 has only a program being taught out/.test(v) ? "taught out" : "none";
    const want = BRIDGE_ONLY.includes(college) ? "bridge" : APPROVED_ONLY.includes(college) ? "approved"
      : college === "Mt. San Jacinto College" ? "taught out" : "own";
    if (got !== want) wrong.push(college + ": " + got + ", not " + want);
  }
  check("(1) every one of the 56 colleges is in the group its titles put it in", wrong.length === 0, wrong.join(" · "));

  const own = verdict(at("Butte College"), LVN_ASK);
  check("(1) a college with a program of its own and a bridge counts once, as its own",
    at("Butte College").some((r) => S.isBridge(r.program_title)) && /: 1 college has an active program of its own /.test(own)
    && !/Apart from them/.test(own), own);

  const chaffey = ctxOf(at("Chaffey College"), LVN_ASK);
  check("(1) a title that says the program counts, though the search found it by its code",
    at("Chaffey College").every((r) => r.matched_via === "code") && /: 1 college has an active program of its own /.test(chaffey)
    && /AWARDS THIS/.test(chaffey) && !/SAME FIELD BY CODE ONLY/.test(chaffey), chaffey);
});

// ── 2. When the bridge is what the question asks for ─────────────────────────
// A bridge may name only the credential it leads to, and the search for "LVN"
// does not bring it: the catalog holds three more (Chaffey's "Nursing VN to RN",
// and one each at Compton and Cuesta). So the 25 are a floor, whole set or not.
block("2. the bridge question", () => {
  for (const q of ["Which colleges offer LVN to RN programs?", "I'm an LVN and want to become an RN. Which colleges have a program?",
    "LVN-RN programs", "Which colleges have a step up program for LVNs?"]) {
    const v = verdict(LVN, q);
    check("(2) the bridge is the program asked for, at 25 colleges or more: " + q,
      /^STATEWIDE COUNT, some matches may be missing: at least 25 colleges have an active bridge program of their own /.test(v)
      && /[:;] 25 show only the program without a bridge/.test(v) && / is at least 25\.$/.test(v), v);
  }
});

// ── 3. A place in the question ───────────────────────────────────────────────
block("3. the line for the asked place", () => {
  const ctx = ctxOf(LVN, LVN_ASK, ORANGE), line = placeLine(ctx);
  check("(3) Orange County: no program of its own, three bridges, never \"3 colleges\"",
    /^### In Orange County: the catalog data lists no college with an active program of its own; 3 have only a bridge such as "/.test(line), line);
  check("(3) …and the statewide number still closes the block", / is 38\.$/.test(last(ctx)), last(ctx));
  const la = placeLine(ctxOf(LVN, LVN_ASK, LOS_ANGELES));
  check("(3) Los Angeles County: 8 with a program of their own, 5 with only a bridge",
    /^### In Los Angeles County: 8 colleges have an active program of their own; 5 have only a bridge such as "/.test(la), la);

  // The search puts the place's rows first. The limit cut them only when the
  // last row that came back is still one of them.
  const here = LVN.filter((r) => r.county === "Los Angeles"), rest = LVN.filter((r) => r.county !== "Los Angeles");
  const past = ctxOf(here.concat(fill(rest, 150 - here.length)), LVN_ASK, LOS_ANGELES);
  check("(3) a cut that falls outside the county leaves the county's number exact",
    /^### In Los Angeles County: 8 colleges have /.test(placeLine(past)), placeLine(past));
  check("(3) …and gives no statewide number, because the county's rows came first",
    /^NO STATEWIDE COUNT: /.test(last(past)) && !/\d/.test(last(past)), last(past));
  const inside = ctxOf(fill(here, 150), LVN_ASK, LOS_ANGELES);
  check("(3) a cut inside the county makes its number a floor",
    /^### In Los Angeles County: at least 8 colleges have .*; 5 show only a bridge/.test(placeLine(inside)), placeLine(inside));
});

// ── 4. The limit ─────────────────────────────────────────────────────────────
block("4. a cut set gives a floor", () => {
  const limit = (/async function searchCollegePrograms[\s\S]*?result_limit: (\d+)/.exec(FN) || [])[1];
  check("(4) the count knows the search's own limit",
    limit && new RegExp("const PROGRAM_ROW_LIMIT = " + limit + ";").test(FN), "result_limit is " + limit);
  const cut = fill(LVN, Number(limit)), ctx = ctxOf(cut, LVN_ASK), v = last(ctx);
  check("(4) as many rows as the limit: at least 38, and it says matches may be missing",
    /^STATEWIDE COUNT, some matches may be missing: at least 38 colleges have an active program of their own /.test(v)
    && / is at least 38\.$/.test(v), v);
  check("(4) …and so are the colleges not shown", /^  \.\.\. and at least \d+ more with an active program of their own\.$/m.test(ctx));
  check("(4) …and no college is said to have only what the cut rows show", / 12 show only a bridge/.test(v) && !/ have only /.test(v), v);
  const whole = verdict(cut.slice(1), LVN_ASK);
  check("(4) one row fewer is the whole set: exact", /every match included: 38 colleges/.test(whole), whole);
  // Measured on a copy of the catalog: "nursing" matches 1,022 rows, and the 150
  // that come back hold 12 of its 87 colleges. "At least 12" would be true, and
  // nobody should say it. The rows come by rank, then by college.
  const run = (n, title) => Array.from({ length: n }, (x, i) => row("College " + String(i).padStart(3, "0"), title));
  const NURSING = "Which colleges have nursing programs?", few = run(12, "Registered Nursing").concat(run(138, "Medical Assisting"));
  check("(4) few colleges in a cut set, and a single word asked: no number",
    /^NO STATEWIDE COUNT: /.test(verdict(few, NURSING)), verdict(few, NURSING));
  check("(4) …and the same rows, whole, give theirs", / is 12\.$/.test(verdict(few.slice(0, 149), NURSING)), verdict(few.slice(0, 149), NURSING));
  // A title that carries the whole name ranks first, so ten of ten came back.
  const PTA = "Which colleges have a physical therapist assistant program?";
  const top = run(10, "Physical Therapist Assistant").concat(run(110, "Medical Assistant"), run(30, "Athletic Therapy"));
  check("(4) a name of several words ranks first: its few are all here, a floor worth giving",
    / is at least 10\.$/.test(verdict(top, PTA)), verdict(top, PTA));
  const more = top.slice(0, 149).concat(row("College 029", "Physical Therapist Assistant"));
  check("(4) …unless they were still coming when the page ended", /^NO STATEWIDE COUNT: /.test(verdict(more, PTA)), verdict(more, PTA));
});

// ── 5. Nothing counts by its code, or by a synonym the search added ──────────
block("5. the title decides", () => {
  const v = verdict(DENTAL, "dental hygiene programs");
  check("(5) dental hygiene: 15 colleges, and the one in the same field by code alone stands apart",
    /: 15 colleges have an active program of their own /.test(v)
    && / 1 has only a program in the same field under another name, such as "Dental Career Skill Enhancement"/.test(v) && / is 15\.$/.test(v), v);
  check("(5) …and preparing for the program is not the program (Monterey Peninsula, \"Pre-Dental Hygiene\")",
    DENTAL.some((r) => r.program_title === "Pre-Dental Hygiene") && !/ 16 /.test(v), v);
  const ems = { top_code: "1250.00", top_title: "Emergency Medical Services", matched_via: "title+code" };
  const p = verdict([row("Palomar College", "Paramedic Training", ems), row("Barstow Community College", "Emergency Medical Technician", ems)],
    "Which colleges have a paramedic program?");
  check("(5) \"emergency medical\" is the search's own word for paramedic, and counts for nothing",
    /: 1 college has an active program of its own /.test(p) && !/Apart from them/.test(p), p);
});

// ── 6. The words of the question ─────────────────────────────────────────────
block("6. a number only when the words settle the program", () => {
  for (const [q, left] of [["Which colleges have an evening LVN program?", "evening"], ["How much does an LVN program cost and which colleges have one?", null],
    ["My daughter wants to study vocational nursing. Which colleges offer it?", "daughter"], ["Where can I train as a licensed practical nurse?", null]]) {
    const v = verdict(LVN, q);
    check("(6) 38 colleges" + (left ? ", and \"" + left + "\" is said to be unchecked" : "") + ": " + q,
      / is 38\.$/.test(v) && (left ? v.includes("; not checked: \"" + left + "\"") : !/not checked/.test(v)), v);
  }
  const two = [row("Bakersfield College", "Welding"), row("Butte College", "Welding Technology"), row("Citrus College", "HVAC Technician"), row("Cerro Coso", "HVAC")];
  const v = verdict(two, "Which colleges have welding or HVAC programs?");
  check("(6) two programs in one question: no number, and the block says to give none",
    /^NO STATEWIDE COUNT: .*Give no statewide number from this section\.$/.test(v) && !/\d/.test(v), v);
  const pt = verdict(DENTAL.concat(row("Cerritos College", "Dental Assistant"), row("Ohlone College", "Physical Therapist Assistant")), "Which colleges have a PT assistant program?");
  check("(6) a name of two letters is not lost: \"PT assistant\" never counts every assistant", /^NO STATEWIDE COUNT: /.test(pt), pt);
  check("(6) without the question there is no number either", /^NO STATEWIDE COUNT: /.test(last(S.buildProgramsContext(LVN, null, null, null))));
  check("(6) the handler hands the question over, or no answer would ever carry a number",
    /buildProgramsContext\(programsResults, home, askedGeo, geoMap, askedProgram\(routeText, home\)\)/.test(FN));
});

// ── 7. A program that is not open says so on its own line ────────────────────
block("7. the status in plain words", () => {
  const ctx = ctxOf(at("MiraCosta College", "Mt. San Jacinto College", "Citrus College"), LVN_ASK);
  check("(7) an approved program: not yet active", /^  - Licensed Vocational Nursing .*\(approved, not yet active\)$/m.test(ctx), ctx);
  check("(7) a program that is closing: being taught out", /^  - Vocational Nursing .*\(being taught out\)$/m.test(ctx), ctx);
  check("(7) an active program carries no aside", /^  - Vocational Nursing [^(\n]*$/m.test(ctx), ctx);
  check("(7) the catalog's own status words are not shown", !/status (?:Approved|Active)|Teachout/.test(ctx), ctx);
});

// ── 8. The bridge rule, on titles the catalog holds ──────────────────────────
block("8. what is a bridge", () => {
  const bridges = ["LVN to RN", "LVN-RN", "LVN-to-RN Career Ladder", "LVN to ADN", "LVN to RN Step-Up", "LVN Transition to RN", "Career Ladder for LVN's",
    "LVN 30 Unit Option", "Licensed Vocational Nurse (LVN) 30-unit option", "Licensed Vocational Nurse to Registered Nurse",
    "30-Unit Option Career Mobility: Licensed Vocational Nurse to Registered Nurse", "LVN or Paramedic to RN - Career Mobility", "Nursing Science LVN-RN",
    "LVN to Nursing Program", "Nursing VN to RN", "NURSING, REGISTERED (30 UNIT OPTION)", "Nursing: Upward Mobility Option",
    "Nursing- Licensed Psychiatric Technician (LPT) to Registered Nurse (RN) Option"];
  const none = ["Vocational Nursing", "Licensed Vocational Nursing (LVN) Program", "Nursing: Vocational/Practical", "Nursing - Vocational (V.N.)",
    "Vocational Nursing Program Preparation", "Fast Track Vocational Nursing", "Registered Nursing",
    "Emergency Medical Technology/Paramedic", "ESL Milestone : Pathway to Dental Hygiene, Nursing, and Psychiatric Technology",
    "Transition to College Success", "Transitional Kindergarten", "Academic Bridge", "Bridge to College ESL Pathway",
    "Transition to Technology: IT Help Desk Technician", "Welding Technician Basic"];
  const missed = bridges.filter((t) => !S.isBridge(t)), taken = none.filter((t) => S.isBridge(t));
  check("(8) a path from one credential to the next is a bridge", missed.length === 0, missed.join(" · "));
  check("(8) a program of its own, and a bridge to something else, is not", taken.length === 0, taken.join(" · "));
});

const failed = results.filter((r) => !r[1]);
results.forEach(([name, ok, why]) =>
  console.log((ok ? "  ok  " : "  FAIL ") + name + (ok || !why ? "" : "\n        " + why)));
console.log("\nsierra_program_count.test.js: "
  + (results.length - failed.length) + "/" + results.length + " checks passed");
if (failed.length) process.exit(1);
