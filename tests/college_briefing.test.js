// What COBI holds about one college (college_briefing.js): the facts the cards on its page in CPL Pathways print, the My CPL
// Funding block, and the rules behind both. My College was a tab of its own here until January 1, 2027.
//
// Guards:
//   (a) a figure that is withheld, missing or not read never reads as a zero, or as nothing left to do;
//   (b) one who unlocks the team phrase during a visit reads afresh, signed in or not: the cards never stay on the public
//       figures, as the old tab's could;
//   (c) the statewide benchmarks agree with what live_metrics.json publishes, college by college;
//   (d) every funding row is joined to one college and no other, the five spellings that once unfunded a college included;
//   (e) the funding block prints what the model returns, and no dollar where the model did not load;
//   (f) every project in the configuration is read, its empty steps dropped, and a step no figure answers says so;
//   (g) what people type stays text.
// The cards themselves: tests/cpl_pathways_mine.test.js. The block's scenarios: tests/college_briefing_funding_sync.test.js.
// Run from the repo root: node tests/college_briefing.test.js
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, ok, why) { results.push([name, !!ok, why]); }
const read = (f) => fs.readFileSync(f, "utf8");
const SRC = read("college_briefing.js"), TEAM = read("team_phrase.js"), SHORT = read("college_short_names.js"), ROSTER = read("cpl_funding_data.js");
const CODE = SRC.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");   // what runs, with no comment that only names a thing
const LIVE = JSON.parse(read("live_metrics.json"));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* A page with the file on it. o.answer(url) gives a read's rows; without it a read never answers. o.funding puts the real
   funding roster and short names on the page. */
function world(o) {
  o = o || {};
  const w = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://example.org/", runScripts: "outside-only" }).window;
  w.asked = [];
  w.fetch = function (u, init) {
    w.asked.push({ url: decodeURIComponent(String(u)), phrase: ((init || {}).headers || {})["x-team-pass"] || "" });
    if (!o.answer) return new Promise(function () {});
    const a = o.answer(decodeURIComponent(String(u)), ((init || {}).headers || {})["x-team-pass"] || "");
    return Promise.resolve({ ok: a !== null, status: a === null ? 500 : 200, json: () => Promise.resolve(a) });
  };
  if (o.phrase) w.localStorage.setItem("cpl_team_pass", "phrase");
  if (o.session) w.CPL_SESSION = { get: () => ({ access_token: ["x".repeat(20), "y".repeat(20), "z".repeat(20)].join("."), email: "person@example.org" }) };
  w.eval(SHORT); w.eval(ROSTER); w.eval(TEAM); w.eval(SRC);
  return w;
}
const win = world(), M = win.CPL_COLLEGE_BRIEFING, S = win.cplCollegeShort, COLLEGES = win.CPL_FUNDING.colleges;
const txt = (n) => (n ? n.textContent : "").replace(/\s+/g, " ").trim();
const html = (h) => { const d = win.document.createElement("div"); d.innerHTML = h; return d; };

(async () => {
  // ── (a) withheld, missing, not read ──
  check("four parts, for the pages that draw from them", same(Object.keys(M).filter((k) => k[0] !== "_"), ["facts", "fundingPanel", "reportsPanel", "printPanel"]), Object.keys(M));
  const cell = (dest, n) => ({ dest: dest, rows_n: n, suppressed: n === null });
  check("⭐ (a) the course share is withheld where any cell is: two of a total, a part and a rate give the third",
    same(M._courseShare([cell("COURSE", 80), cell("AREA", null), cell("ELECTIVE", 20)]), { share: null, suppressed: true }));
  check("(a) it is given where every cell is in sight", M._courseShare([cell("COURSE", 75), cell("AREA", 15), cell("ELECTIVE", 10)]).share === 0.75);
  check("⭐ (a) no row is no share, never 0%", M._courseShare([]) === null && M._courseShare(null) === null);

  const WAIT = [
    { credit_rec: "CSU GE and Local Degree Health", course_type: "Credit for Basic Military Service-Area", sum_articulated_credits: "4488.00", distinct_students: 1496 },
    { credit_rec: "General Education Elective Credit", course_type: "Credit for Basic Military Service-Elective", sum_articulated_credits: "500.00", distinct_students: 100 },
    { credit_rec: "Welding Technology", course_type: "Elective credit", sum_articulated_credits: "12.00", distinct_students: 4 }];
  const b = M._waitingBreakdown({ waiting: WAIT }, {});
  check("⭐ (a) a college whose credit is withheld gets no breakdown of it: its parts would hand it back", same(M._waitingBreakdown({ waiting: WAIT }, { suppressed: true }), { suppressed: true }));
  check("(a) the breakdown adds up to the figure it stands under, the largest first", b.total === 5000 && same(b.groups.map((g) => g.units), [4488, 500, 12]) && Math.abs(b.groups.reduce((s, g) => s + g.share, 0) - 1) < 1e-9, b);
  check("(a) each group names what its units count toward", b.groups[0].label === "Basic training credit → a GE or graduation area" && same(b.groups[0].top[0], { name: "CSU GE and Local Degree Health", units: 4488 }), b.groups[0]);
  check("⭐ (a) a read that failed is not an empty queue, and a college MAP holds nothing for has not finished one",
    M._waitingBreakdown(null, {}) === null && same(M._waitingBreakdown({ waiting: [] }, null), { unmeasured: true }) && M._waitingBreakdown({ waiting: [] }, {}).empty === true);
  const held = M._waitingBreakdown({ waiting: WAIT.concat([{ credit_rec: null, course_type: null, sum_articulated_credits: "40.00", withheld_recommendations: 3 }]) }, {});
  check("⭐ (a) recommendations withheld together stay in the total and are never called blank", held.total === 5040 && same(held.withheld, { units: 40, recommendations: 3 }) && held.groups.length === 3, held);
  check("(a) a blank recommendation is named, not dropped", M._waitingBreakdown({ waiting: [{ credit_rec: "", course_type: "Elective credit", sum_articulated_credits: "10.00" }] }, {}).groups[0].top[0].name === "(no recommendation named in MAP)");
  check("(a) a byte MAP had already lost leaves no broken mark", M._cleanText("CSU GE E \uFFFD Lifelong Understanding") === "CSU GE E Lifelong Understanding");
  check("⭐ (a) 99.76% never rounds up to 100%", M._safePct(0.9976) === 99 && M._safePct(0.9976, 1) === 99.8 && M._safePct(1) === 100 && M._safePct(0.877, 1) === 87.7);

  const roles = M._contactRoster({ primary_contact: "Name on file", primary_contact_email: "a@example.org,\na@example.org,\nA@example.org", landing_page_url: "https://example.org/cpl" });
  check("(a) an address MAP repeats is printed once, and two stay two", roles.filled[0].email === "a@example.org" && M._dedupeValue("a@example.org,\nb@example.org") === "a@example.org, b@example.org" && M._dedupeValue("") === null);
  check("(a) the roles are told apart: on file, and open", roles.filled.length === 1 && roles.filled[0].lead && roles.blank.length === 7 && roles.landing === "https://example.org/cpl", roles);
  const pub = M._contactRoster({ cpl_coordinator: "Name on file" }, true);
  check("⭐ (a) a role the public page leaves out is never called open", pub.heldBack.length === 6 && same(pub.blank.map((r) => r.label), ["CPL counselor"]), pub);

  // ── (b) who reads ──
  /* The gated tables answer a reader who holds the phrase, and give everyone else no row at all, which is how the database
     refuses. */
  const ROW = { college_id: 7, suppressed: false, students: 40, dormant_credits: 100, articulated_waiting: 0, applied_credits: 20, transcribed_credits: 0 };
  function answer(u, phrase) {
    if (/map_colleges\?/.test(u)) return [{ college_id: 7, college_name: "Norco College", variants: [] }];
    if (/live_metrics/.test(u)) return LIVE;
    if (/map_college_credit_summary_pub/.test(u)) return [Object.assign({}, ROW, { students: null, suppressed: true })];
    if (/map_college_contacts_pub/.test(u)) return [{ college: "Norco College", cpl_coordinator: "Name on file" }];
    if (/map_college_credit_summary\?/.test(u)) return phrase ? [ROW] : [];
    if (/map_college_contacts\?/.test(u)) return phrase ? [{ college: "Norco College", primary_contact: "Name on file" }] : [];
    return [];
  }
  const gated = (w) => w.asked.filter((a) => /map_college_(credit_summary|contacts|cr_unit|goal2)\?/.test(a.url));
  for (const session of [false, true]) {
    const who = session ? "signed in, and no reviewer" : "signed out", w = world({ answer: answer, session: session }), B = w.CPL_COLLEGE_BRIEFING;
    const before = await B.facts("Norco College");
    check("⭐ (b) " + who + ", the facts are the published ones", before.signedIn === false && before.credit.suppressed === true && before.contacts.heldBack.length === 6 && (session || !gated(w).length), before);
    w.localStorage.setItem("cpl_team_pass", "phrase");
    const after = await B.facts("Norco College");
    check("⭐ (b) " + who + ", the phrase unlocked in the same visit opens the full ones", after.signedIn === true && after.credit.students === 40 && after.contacts.filled[0].label === "Primary contact" && gated(w).some((a) => a.phrase === "phrase"), after);
    w.localStorage.removeItem("cpl_team_pass");
    const locked = await B.facts("Norco College");
    check("⭐ (b) " + who + ", and locked again the page goes back to the published ones", locked.signedIn === false && locked.credit.suppressed === true, locked);
  }

  // ── (c) the benchmarks ──
  const KINDS = ["leading", "advancing", "inactive"], all = [].concat(...KINDS.map((k) => LIVE.tiers[k].colleges.map((c) => [k, c])));
  const stands = all.map(([k, c]) => [k, c, M._tierStanding(LIVE, c.college)]);
  check("(c) every college the file lists has its standing", all.length > 100 && stands.every((x) => x[2] && x[2].tier === x[0]), stands.filter((x) => !x[2]).map((x) => x[1].college));
  check("⭐ (c) the five benchmarks add up to the count the file publishes, at every college", !stands.filter((x) => x[2].mismatch || x[2].met !== x[1].criteriaMetCount).length, stands.filter((x) => x[2] && x[2].mismatch).map((x) => x[1].college));
  const edge = (over) => ({ tiers: { leading: { colleges: [] }, inactive: { colleges: [] }, advancing: { colleges: [Object.assign({ college: "Edge College", students: 100, units: 1000, transcribedUnits: 249.6, avgUnits: 10, transcriptionRate: 25.0, avgTranscribed: 1, criteriaMetCount: 1 }, over)] } } });
  const near = M._tierStanding(edge(), "Edge College");
  check("⭐ (c) 24.96% is published as 25 and still does not meet 25%", near.criteria[3].met === false && near.criteria[3].actual === "25%" && !near.mismatch && near.met === 1, near);
  check("(c) a published count its own figures contradict is caught", M._tierStanding(edge({ criteriaMetCount: 4 }), "Edge College").mismatch === true);
  check("⭐ (c) a college the file does not list, or a file that did not load, has no standing, never 0 of 5", M._tierStanding(LIVE, "Not A College") === null && M._tierStanding(null, "Edge College") === null);

  // ── (d) the funding join, on the roster the site ships ──
  const keys = COLLEGES.map((c) => S(c.college));
  check("⭐ (d) no two funding rows share a college", new Set(keys).size === COLLEGES.length, keys.filter((k, i) => keys.indexOf(k) !== i));
  check("(d) the short-name crosswalk keeps its own names", COLLEGES.every((c) => S(S(c.college)) === S(c.college)));
  check("⭐ (d) each row's own spelling is what the model is asked for, whatever MAP writes", COLLEGES.every((c) => M._rosterKey(c.college) === c.college));
  // Each of these read "not on the roster" when only one side of the join went through the crosswalk.
  [["Mt. San Antonio College", "Mt San Antonio"], ["Norco College", "Norco College"], ["Reedley College", "Reedley College"], ["MiraCosta College", "MiraCosta"], ["Los Angeles Southwest College", "LA Swest"]].forEach(([map, roster]) => {
    check("⭐ (d) " + map + " reaches its row", M._rosterKey(map) === roster && S(map) !== roster, M._rosterKey(map));
  });
  check("(d) with no model on the page there is no funding to give, which is not $0", M._fundingFor("Bakersfield College") === null);

  // ── (e) the funding block ──
  const ESS = { o1: { state: "met", why: "w1" }, o2: { state: "not", why: "w2" }, o3: { state: "pending", why: "w3" } };
  const COND = { pending: false, blocked: true, deadline: "2026-11-01", deadlinePassed: false, vetPct: "75%", demonstrated: 0, demonstratedWords: "$0", items: [{ kind: "coord", met: false, missing: "coord" }, { kind: "part", met: true }, { kind: "vetstar", met: true }] };
  win.CPL_FUNDING_TAB = {
    _alloc: (k) => k === "Bakersfield" ? { total: 175000, floored: true } : k === "Mt San Antonio" ? { total: 400000, capped: true } : null,
    _grant: (k) => k === "Sequoias" ? { amount: 50000, declined: true } : /^(Bakersfield|Mt San Antonio|Calbright)$/.test(k) ? { amount: 50000, declined: false } : null,
    _ess: () => ESS, _conditions: () => COND, _isRural: () => true, _district: () => "Kern CCD", _model: () => ({ floor: 175000, cap: 400000 })
  };
  const fund = (c) => M._fundingFor(c), block = (c, programs) => html(M._fundingBlockHtml({ college: c, f: fund(c), programs: programs || [], implProg: null, stratsInline: false }));
  check("(e) the model's own figures, never one worked out here", fund("Bakersfield College").alloc.total === 175000 && fund("Bakersfield College").floor === 175000 && !/\*\s*pool|pool\s*\*|share\s*\*\s*[a-z]*[Pp]ool/.test(CODE));
  check("(e) a college off the roster is said to be, and a declined grant is a state, not $0", fund("Some Other College").onRoster === false && /outside the College Implementation Funding roster/.test(txt(block("Some Other College"))) && /Declined/.test(txt(block("College of the Sequoias"))) && !/\$50,000/.test(txt(block("College of the Sequoias"))));
  const bak = block("Bakersfield College"), mt = block("Mt. San Antonio College");
  check("(e) the seed grant, the max award and why it is the base", /\$50,000/.test(txt(bak)) && /\$175,000 max award/.test(txt(bak)) && /The college qualifies for \$175,000 base funding to implement the CPL policies and procedures/.test(txt(bak)), txt(bak).slice(0, 900));
  check("(e) a college at the cap is told so, and where the difference goes", /\$400,000 max award/.test(txt(mt)) && /exceeds the \$400,000 cap/.test(txt(mt)) && /redirected to the other colleges/.test(txt(mt)), txt(mt).slice(0, 900));
  check("(e) the three conditions, each with its state", /CPL funding requires the following three minimum conditions:/.test(txt(bak)) && same([...bak.querySelectorAll(".cb-conds .cb-ess")].map(txt), ["Not yet", "Met", "Met"]) && /once the minimum conditions are met/.test(txt(bak)));
  check("(e) the three seed outcomes, each with its state", same([...bak.querySelectorAll(".cb-ess-list:not(.cb-conds) .cb-ess")].map(txt), ["Met", "Not yet", "Pending"]));
  const marks = ["met", "partial", "not", "na", "pending"].map((state) => txt(html(M._essMark({ state }))));
  check("⭐ (e) a state is a word of its own, never a mark with nothing beside it", same(marks, ["Met", "Partial", "Not yet", "n/a", "Pending"]), marks);
  check("(e) what is owed comes first in Do this next", same([...bak.querySelectorAll(".cb-next li")].map(txt), ["For the implementation funding: name the college's CPL Coordinator (primary CPL contact) in MAP.", "For the seed funding: adopt or adapt any statewide CPL recommendation in MAP for local course, GE area, or elective credit."]), [...bak.querySelectorAll(".cb-next li")].map(txt));
  check("(e) nothing promises the rural allowance that is gone, or calls the funding $35M", !/rural allowance|\$76,923/.test(txt(bak)) && !/\$35M/.test(CODE));
  check("⭐ (e) with the model absent, no dollar is printed", !/\$/.test(txt(html(M._fundingBlockHtml({ college: "Bakersfield College", f: null, programs: [] })))));
  check("⭐ (e) Year 1 is asked for by name: every later year caps at zero", /_prios\(key, "1"\)/.test(CODE) && (() => { const f = read("cpl_funding.js"), at = f.indexOf("_prios: function"), body = f.slice(at, f.indexOf("\n    },", at)); return at > 0 && body.indexOf("state.viewSlot") < 0 && /slot \|\| "1"/.test(body); })());
  check("(e) the next seed outcome is the one furthest from done, and none where none is the college's to act on",
    M._nextEssOutcome([{ title: "b", o: { state: "partial" } }, { title: "a", o: { state: "not" } }]).title === "a" && M._nextEssOutcome([{ title: "x", o: { state: "na" } }, { title: "y", o: { state: "pending" } }]) === null && M._nextEssOutcome([{ title: "x", o: { state: "met" } }]) === null);

  // ── (f) the team's steps ──
  const JSTS = "Act on all JST credit recommendations in MAP";
  const CONFIG = { projects: {
    "cpl-implementation": { label: "CPL Implementation Funding", scenarios: { "Scenario 1": { yearPriorities: { "1": {
      "0": { share: 0.3, title: "Smaller", strategies: [JSTS, ""] }, "1": { share: 0.5, title: "Bigger", strategies: ["Do the bigger thing."] }, "2": { share: 0.2, strategies: [] } } } } } },
    "added-later": { label: "Added later", scenarios: { "Scenario 1": { yearPriorities: { "1": { "0": { share: 1, title: "Outcomes", strategies: ["Ensure a CPL Coordinator and/or Counselor is listed and responsive"] } } } } } },
    "no-steps": { label: "No steps", scenarios: { "Scenario 1": { yearPriorities: { "2": { "0": { share: 1, strategies: ["x"] } } } } } } } };
  const programs = M._collectPrograms(CONFIG, { scenario: "Scenario 1", year: "1" });
  check("⭐ (f) every project is read, one added later too, and one with no steps that year is left out", same(programs.map((p) => p.id), ["cpl-implementation", "added-later"]), programs.map((p) => p.id));
  check("(f) an empty step is dropped", same(programs[0].priorities.map((p) => p.items.map((i) => i.text)), [[JSTS], ["Do the bigger thing."], []]), programs[0].priorities);
  check("⭐ (f) a step a figure would answer says none is held here, and an edited one is plain advice", programs[0].priorities[0].items[0].measured === true && programs[0].priorities[1].items[0].measured === false &&
    /We hold no figure for this college — that is not the same as zero\./.test(M._stratHtml(programs[0].priorities[0].items)) && !/no figure/.test(M._stratHtml(programs[0].priorities[1].items)));
  check("(f) the next step is the first under the largest share, and none is made up", M._topStrategy(programs).text === "Ensure a CPL Coordinator and/or Counselor is listed and responsive" && M._topStrategy(programs.slice(0, 1)).text === "Do the bigger thing." && M._topStrategy([]) === null);
  const nested = html(M._fundingBlockHtml({ college: "Bakersfield College", f: Object.assign({}, fund("Bakersfield College"), { prios: [1, 0].map((n) => ({ src: n, title: ["Smaller", "Bigger"][n], cap: 1000 * (n + 1), target: 5, unit: "FTES" })) }), programs, implProg: programs[0], stratsInline: true }));
  check("⭐ (f) each priority's steps are nested under the funding they count toward, by the priority's own key, and arrive open",
    same([...nested.querySelectorAll(".cb-prios .cb-prow")].map((r) => [txt(r.querySelector("b")), [...r.querySelectorAll("details.cb-strat[open] li")].map((l) => l.firstChild.textContent)]), [["Bigger", ["Do the bigger thing."]], ["Smaller", [JSTS]]]), nested.innerHTML.slice(0, 600));
  check("(f) no configuration is no step", same(M._collectPrograms(null, {}), []) && same(M._collectPrograms({}, {}), []));

  // ── (g) typed text ──
  const BAD = M._collectPrograms({ projects: { "cpl-implementation": { label: "x", scenarios: { "Scenario 1": { yearPriorities: { "1": { "0": { share: 1, title: "<img src=x onerror=alert(1)>", strategies: ["<script>alert(2)</script>"] } } } } } } } }, {});
  const typed = html(M._stratHtml(BAD[0].priorities[0].items, BAD[0].priorities[0].title) + M._fundingBlockHtml({ college: "<b>Bad</b> College", f: { onRoster: false }, programs: BAD }));
  check("⭐ (g) a title, a step and a college's name stay text", !typed.querySelector("script, img, b") && /alert\(2\)/.test(txt(typed)) && /<b>Bad<\/b> College/.test(txt(typed)), typed.innerHTML.slice(0, 400));

  const failed = results.filter((r) => !r[1]);
  results.forEach((r) => console.log((r[1] ? "ok   " : "FAIL ") + r[0] + (r[1] || r[2] === undefined ? "" : "\n       " + JSON.stringify(r[2]).slice(0, 700))));
  console.log("\ncollege_briefing.test.js: " + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
