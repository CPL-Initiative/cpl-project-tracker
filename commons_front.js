// commons_front.js: the Commons' figures and jobs as one model, and the two panels College Collections opens from it, the Collect bar
// (#commons/bar/<tab>) and a course's hand-over panel (#commons/course/<control number>). It drew the Commons' front page until College
// Collections took its place (step 8 of docs/plans/college_collections_plan.md, December 2026). It draws no page of its own now.
//
// Who runs it:
//   commons.js                        over(C, o) opens the bar or the panel over the lists.
//   scripts/build_priority_items.js   load(C), needsModel(M) and jobItems(M) become kb/status/priority_items.json on main: the jobs, each
//                                     list's figures and the Phase 1 dates that College Collections and AI Assist show.
//
// What it reads (committed files the site already serves; it writes nothing):
//   kb/status/commons.json                    (handed in by commons.js, which loaded it) courses, exhibits, credit recommendations, subjects.
//   kb/status/program-requirements.json       the Active programs complete per day: the programs figure, the pace and the Collect date.
//   kb/status/commons_data.json               colleges collected, the program bases, the course SLO and objective counts, the outline links.
//   kb/reference/industry_credential_skills.json   harvested_on: the issuer-published skills collected per day.
//   kb/status/local_subject_titles.json       local subject titles drafted from the printed catalogs; a missing file reads TBA.
//   kb/status/commons_history.json            the references' daily curated counts: the Curate date.
//   commons_data.js                           College Data Collection's own filters, so the bar counts what its links open.
// The build reads every job's file too (FILES below). The bar asks only for what it draws, over({ lean }), and reads the hand-over counts live
// (CPL_HANDOVER.summary).
// Every figure is read once into the model, and every place that shows it reads the model (S490).
// Tokens only, words for every control, no glyphs. Guards: tests/cc_one_view.test.js, tests/commons_collect_view.test.js,
// tests/priority_items.test.js.
(function () {
  "use strict";

  var FILES = { program: "kb/status/program-requirements.json", data: "kb/status/commons_data.json",
    skills: "kb/reference/industry_credential_skills.json", subjects: "kb/status/local_subject_titles.json",
    held: "kb/status/held_subject_codes.json", readiness: "kb/status/mid_readiness.json", history: "kb/status/commons_history.json", spend: "kb/reference/model_spend_daily.json",
    doubt: "kb/ccr_doubt.json", integ: "kb/status/cdc_integrations.json", bots: "kb/reference/cobi_area_bots.json",
    hunts: "kb/status/collect_hunts.json", goals: "kb/reference/commons_card_goals.json",
    folds: "kb/reference/cid_pattern_folds.json", mapped: "kb/status/mapped_remint_readiness.json", misfile: "kb/reference/misfile_held.json",
    pairs: "kb/status/cr_pair_match.json" };
  /* Collect / Curate / Connect, then the Plan (Sam, 2026-11-21, item 4: "check every card sits under the right one"):
     Credentials and Credit Recommendations are curated references, so they sit under Curate. College Data Collection
     folded into Colleges and catalogs (Sam's card goals, 2026-12-02, relayed by COBIx), so it has no card of its own.
     Since Sam's ruling of 2026-12-02, 3:30 PM PT ("integrate cdc into the commons better...as a bottom bar and delete the
     redundant cards that sit on it"), Collect is the Collect bar at the foot of the page (collectBar), and its three cards
     (Colleges and catalogs, Programs, Courses data) are gone: their goals and checks sit on the bar's tabs. */
  var KEYS = ["colleges", "programs", "courses-data", "subjects", "courses", "exhibit", "credentials", "cr", "interconnect", "plan"];
  var MIN_DAYS = 5;   /* a pace window needs a count on at least 5 of its days, or its date reads TBA (item 3) */
  var DAYS = 30;   /* the same window as the live College Collections ETA (commons_eta_clock.js, DAYS=30) */

  /* Figures with no single committed source on main yet, as COBIx's ask gives them (#3533 comment 7006930860, read
     against origin/main 09e5c0d1 and the program-requirements snapshot written 2026-11-19T09:27:50Z). Each names its
     source; when one lands on main, read it in model() and drop it here. S755 moved the rest to their files: the
     credential counts and the membership gap (kb/status/commons.json, from credential_reference_data.js and the minted
     course files), the CTID count (the credential catalog), the no-subject week and the SLO and objective pace
     (kb/status/commons_history.json), the catalog years (kb/status/commons_data.json). What stays: the credit-recommendation inventory and the courses with no description,
     each shown as of the day COBIx counted it and driving no date; and the five card ids a ruling was claimed for, a dated record checked against the doubt file. */
  /* The one program-records computation (#3566); commons.js loads it before this file. */
  function PRG() {
    if (!window.CPL_PROGRAM_RECORDS) throw new Error("commons_program_records.js is not loaded");
    return window.CPL_PROGRAM_RECORDS;
  }
  /* The one vocabulary for a program or course count (kb/reference/count_labels.json, through
     commons_program_records.js): Active in COCI, Offered, Not in catalog, Catalog not checked. No count on this page
     prints a bare "Active"; tests/count_labels.test.js fails when one does. */
  function CL() { return PRG().COUNT_LABELS; }
  /* The flagged count beside a Programs bar: never inside its denominator. */
  function notInCatalogWords(P) { return CL().label("not_in_catalog") + ": " + fmt(P.notInCatalog || 0) + " flagged" + (P.duplicateInCoci ? ", " + CL().label("duplicate_in_coci") + ": " + fmt(P.duplicateInCoci) + " flagged" : ""); }
  /* The second flagged count inside a sentence that subtracts the flagged from Active in COCI; empty when there is none. */
  function duplicateMinus(P) { return P.duplicateInCoci ? " and the " + fmt(P.duplicateInCoci) + " flagged " + CL().lower("duplicate_in_coci") + " (a second listing of a program already collected)" : ""; }
  /* The course base's catalog check, from kb/status/commons_data.json (catalog_coverage.statewide.courses_catalog_checked):
     "Catalog checked: 19 of 118 colleges"; while the file holds no count, the label alone. */
  function catalogCheckedWords(M) {
    var k = (M.courses || {}).catalogChecked;
    return k && k.colleges != null && k.of != null ? "Catalog checked: " + fmt(k.colleges) + " of " + fmt(k.of) + " colleges" : CL().label("catalog_unchecked");
  }
  /* eLumen guest sign-in (Sam, 2026-11-29: COBI may use it as his delegate, and no other bot may). The line is the
     ruling's own words, the elumen_guest entry of kb/cor_routes.json as commons_data.json carries it (cor_needed); its
     status is the integrations registry's record (elumen_guest_signin), which names people by role only. */
  function elumenGuest(G, D) {
    var x = ((G && G.integrations) || []).filter(function (i) { return i && i.id === "elumen_guest_signin"; })[0];
    var w = D && D.cor_needed && D.cor_needed.elumen_guest;
    return w && w.page ? { page: w.page, status: x ? x.status : "TBA" } : null;
  }
  /* COR still needed (S755): the groups kb/_cor_still_needed.py writes into kb/status/commons_data.json. A college with
     no COR source is one in its "none_found" group; the rest have a source known, on file or on a route. */
  function corCounts(D) {
    var C = D && D.cor_needed, G = C && Array.isArray(C.groups) ? C.groups : null;
    if (!G) return null;
    var none = G.filter(function (g) { return g.id === "none_found"; })[0], blocked = G.filter(function (g) { return g.id === "blocked"; })[0];
    var total = G.reduce(function (n, g) { return n + (g.count || 0); }, 0);
    /* The curriculum systems behind a sign-in (COBIx's seven-PR note, item 1a): the blocked group's rows the course
       outline census recorded as a sign-in (access "sign_in"). The signin job and the Interconnectivity card's blocked
       list read them, so the count moves with the census; null when the group carries no rows to read. */
    var signin = blocked && Array.isArray(blocked.colleges)
      ? blocked.colleges.filter(function (r) { return r && r.access === "sign_in"; }) : null;
    return { total: total, none: none ? none.count : 0, known: total - (none ? none.count : 0), signin: signin,
      noneList: none && Array.isArray(none.colleges) ? none.colleges : [],
      blocked: blocked ? { colleges: blocked.count, courses: blocked.courses, withSlo: blocked.colleges.filter(function (r) { return r.slo || r.obj; }).length } : null };
  }
  /* "Pasadena City College, CourseLeaf CIM; Citrus College, CourseLeaf CIM": the sign-in rows in the census's order. */
  function signinWords(rows) {
    return rows.map(function (r) { return r.college + (r.system ? ", " + r.system : ""); }).join("; ");
  }

  /* ── helpers ── */
  function fmt(n) { return n == null || isNaN(n) ? "" : Number(n).toLocaleString("en-US"); }
  function pct(n, d) { return d ? n / d * 100 : 0; }
  function dnum(s) { var p = String(s).slice(0, 10).split("-"); return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000; }
  function dstr(n) { return new Date(n * 86400000).toISOString().slice(0, 10); }
  function longDate(n) { return new Date(n * 86400000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }); }
  function shortDay(n) { return new Date(n * 86400000).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }); }
  /* The Pacific day and clock time of a moment (COB-30, Sam's note of 2026-11-30): "today" on the widget is the PT day
     the page is read on, never whatever day the last data carries. */
  function ptDay(ms) { return dnum(new Date(ms).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" })); }
  function ptTime(ms) { return new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles" }); }
  /* A census stamp such as "2026-11-29 23:24Z" or "2026-11-29T23:20:12Z", read as a moment; null when unreadable. */
  function stampMs(s) {
    if (!s) return null;
    var t = Date.parse(String(s).trim().replace(" ", "T"));
    return isNaN(t) ? null : t;
  }
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === "text") e.textContent = attrs[k]; else if (k === "cls") e.className = attrs[k]; else e.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function a(href, text, cls) { return el("a", { href: href, cls: cls || null, text: text }); }
  function p(kids, cls) { return el("p", { cls: cls || null }, kids); }
  function readJson(url) {
    return fetch(url, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(url + " answered " + r.status);
      return r.json();
    });
  }

  /* ── a day's spend (item 7's second panel): the account totals Sam pastes (Console API plus Claude Code credit bought
     that day) where the day has them, else the reading jobs' and sessions' own figures; the same source and the same
     rule as the College Collections ETA's Show costs (commons_eta_clock.js). null where the file holds no figure. ── */
  function dollars(SP, d) {
    if (!SP) return null;
    var api = (SP.api || {})[d], top = (SP.topups || {})[d];
    if (typeof api === "number" || Array.isArray(top))
      return { usd: (typeof api === "number" ? api : 0) + (Array.isArray(top) ? top.reduce(function (x, y) { return x + y; }, 0) : 0), from: "billing" };
    var r = (SP.runner || {})[d], sd = (SP.sessions || {})[d];
    if (typeof r === "number" || (sd && sd.sessions)) return { usd: (typeof r === "number" ? r : 0) + ((sd && sd.usd) || 0), from: "measured" };
    return null;
  }

  /* ── Data Curation Phase 1 ETA (item 3) ──
     The four common references Phase 1 curates (the College Collections Plan, v2 agreed final, Nov 11, 2026): exhibit
     titles, course cards, credit-recommendation wordings and common subjects, from the daily series
     kb/status/commons_history.json ("pairs": settled, universe, settled by a person). A day's curation is what it
     settled plus what a procedure set aside in bulk (a universe that shrinks), so a rule, a reader fix or a mint counts
     beside a person's hand edits (Sam, 2026-11-21: "not only hand edits"). New work arriving does not count against
     it. Each reference's date is its remaining work at its 7-day pace; the phase date is the latest. A window with a
     count on fewer than MIN_DAYS days, or an open reference with no pace, reads TBA. */
  var CUR_REFS = [{ key: "exhibit", name: "exhibit titles" }, { key: "course", name: "course cards" },
    { key: "cr", name: "credit-recommendation wordings" }, { key: "subjects", name: "common subjects" },
    /* COB-30 item 3: the subject work after common subjects reached 247/247 (saves and filings on their own day, held
       courses freed), stamped by kb/_build_commons_status.py as `subject_work`; a day without the pair reads none. */
    /* Credit only (Sam, 2026-11-30, 1:55 PM PT, relayed by COBIx on #4014: keep subject work out of the Curate date for
       now): it adds to the daily chart, the 7-day curated figure and the method list, never to open, thin, undated,
       left or the date. */
    { key: "subject_work", name: "subject work", credit: true }];
  /* Curate's counting-change days (COB-30, Sam's note of 2026-11-30, the default he left standing): a day a
     reference's universe shrank because what it counts changed, not because anything was curated. Collect's rule
     days already work this way: the day is drawn, asterisked, and stays out of the pace, the trend and the date. The
     amount is read from the pairs; only the day and the reference are named here. */
  var CUR_RULE_DAYS = { "2026-11-19": { course: "the course-card universe shrank when what it counts changed; the day’s course-card settles are left out of the pace with it" },
    "2026-12-26": { exhibit: "a save on a credential began to count as curating each exhibit title under it; the day’s exhibit titles are left out of the pace with it" } };
  function curRule(n, key) { var r = CUR_RULE_DAYS[dstr(n)]; return r && r[key] ? r[key] : ""; }
  function curation(HIST) {
    var P = HIST && HIST.pairs;
    if (!P || typeof P !== "object") return { day: null, why: "file", refs: [] };
    var dayKeys = Object.keys(P).filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); }).sort();
    if (!dayKeys.length) return { day: null, why: "file", refs: [] };
    var lastN = dnum(dayKeys[dayKeys.length - 1]), fromN = lastN - 7;
    function v(n, k) { var x = P[dstr(n)]; x = x && x[k]; return Array.isArray(x) && typeof x[0] === "number" && typeof x[1] === "number" ? x : null; }
    var refs = CUR_REFS.map(function (R) {
      var now = v(lastN, R.key);
      if (!now) return null;
      var remaining = Math.max(0, now[1] - now[0]), curated = 0, person = 0, counted = 0, stepDays = 0;
      for (var n = fromN + 1; n <= lastN; n++) {
        var a = v(n - 1, R.key), b = v(n, R.key);
        if (!b) continue;
        counted++;
        if (!a) continue;
        var c = curRule(n, R.key) ? 0 : Math.max(0, (b[0] - a[0]) + Math.max(0, a[1] - b[1]));
        if (c > 0) stepDays++;
        curated += c;
        if (typeof a[2] === "number" && typeof b[2] === "number") person += Math.max(0, b[2] - a[2]);
      }
      var pace = curated / 7, enough = counted >= MIN_DAYS;
      var dayN = remaining <= 0 ? lastN : enough && pace > 0 ? lastN + Math.ceil(remaining / pace) : null;
      return { key: R.key, name: R.name, credit: !!R.credit, settled: now[0], of: now[1], remaining: remaining, curated: curated,
        person: Math.min(person, curated), bulk: Math.max(0, curated - person), counted: counted, stepDays: stepDays, pace: pace, dayN: dayN, done: remaining <= 0 };
    }).filter(Boolean);
    if (!refs.length) return { day: null, why: "file", refs: [] };
    var dated = refs.filter(function (r) { return !r.credit; });
    var open = dated.filter(function (r) { return !r.done; });
    var thin = dated.filter(function (r) { return r.counted < MIN_DAYS; });
    var undated = open.filter(function (r) { return r.dayN == null; });
    var day = thin.length || undated.length ? null : open.length ? Math.max.apply(null, open.map(function (r) { return r.dayN; })) : lastN;
    var last = open.filter(function (r) { return r.dayN === day; })[0] || null;
    /* The chart beside the date (Sam, S723, 2026-11-24: the curation side's graph matches the collection side's): what
       the four references curated each day, summed, on the same 30 days; a day with no pair of counts is no figure. */
    var days = [];
    for (var dn = lastN - DAYS + 1; dn <= lastN; dn++) {
      var any = false, anyD = false, sum = 0, sumD = 0, bar = 0, rule = [];
      CUR_REFS.forEach(function (R) {
        var a = v(dn - 1, R.key), b = v(dn, R.key);
        if (!a || !b) return;
        any = true;
        if (!R.credit) anyD = true;
        var c = Math.max(0, (b[0] - a[0]) + Math.max(0, a[1] - b[1])), why = curRule(dn, R.key);
        if (why && c > 0) { bar += c; rule.push(why + " (" + fmt(c) + " " + R.name + ")"); } else { sum += c; if (!R.credit) sumD += c; }
      });
      /* vp: what was curated (the chart, the 7-day figure and the trend); v: what is drawn, the counting change included;
         vd: what the four dated references curated, the pace behind the date, so a credit-only reference (subject work)
         never moves it (Sam, 2026-11-30, 1:55 PM PT). */
      days.push({ n: dn, vp: any ? sum : null, vd: anyD ? sumD : null, v: any ? sum + bar : null, bar: bar, rule: rule.join("; ") });
    }
    var left = open.reduce(function (s, r) { return s + r.remaining; }, 0);
    var need = day != null && day > lastN ? left / (day - lastN) : null;
    /* The phase date's burndown (S812, COBIx's audit of Dec 15): the four dated references summed, done over the last 14
       days, retired done work out of both sides, new and reopened items shown as added, and the ratchet. A counting-change
       day adds nothing to done. */
    var burn = PRG().burndown(CUR_REFS.filter(function (R) { return !R.credit; }).map(function (R) {
      var S = {}, U = {};
      dayKeys.forEach(function (d) { var x = v(dnum(d), R.key); if (x) { S[dnum(d)] = x[0]; U[dnum(d)] = x[1]; } });
      return { S: S, U: U, still: function (n) { return !!curRule(n, R.key); } };
    }), { shrinkIsDone: true });
    return { day: day, lastN: lastN, fromN: fromN, refs: refs, undated: undated, last: last, days: days, need: need, left: left, burn: burn,
      why: thin.length ? "days" : undated.length ? "pace" : "" };
  }

  /* ── catalog data collected, every item statewide pooled (Sam, 2026-12-06, 9:13 AM PT, relayed by COBIx: "pool every
     item statewide") ──
     kb/status/commons_data.json's catalog_coverage (kb/_catalog_coverage.py, inside the Commons builder, so the daily
     rebuild and Refresh keep it current): four fields per college, weakest first, and the statewide headline. The
     college rows sum to the headline: each college's programs set aside, college to confirm (Sam, 2026-12-09), leave its
     own programs and program outcomes needed, and its tail (Sam, 2026-12-13: the programs the census still lists) leaves
     its programs needed. split: catalog items and course outline items (Sam, 2026-12-09). null while the block is missing or not live; the card then reads its older headline. */
  var COVERAGE_FIELDS = [["programs", "Programs"], ["plos", "Program outcomes"], ["slos", "Course SLOs"], ["objectives", "Course objectives"]];
  /* The catalog items and the course outline items from the four fields (Sam, 2026-12-09), for a block built before
     the builder filed statewide.split. */
  function splitOf(F) {
    function sum(ks, k) { return ks.reduce(function (s, f) { return s + ((F[f] || {})[k] || 0); }, 0); }
    return { catalog: { needed: sum(["programs", "plos"], "needed"), collected: sum(["programs", "plos"], "collected") },
      outlines: { needed: sum(["slos", "objectives"], "needed"), collected: sum(["slos", "objectives"], "collected") } };
  }
  function coverageOf(D) {
    var B = D && D.catalog_coverage, S = B && B.statewide;
    if (!B || B.basis !== "live" || !S || typeof S.needed !== "number" || typeof S.collected !== "number" || !S.fields) return null;
    var X = window.CPL_COMMONS_DATA, slug = {};
    ((D && D.colleges) || []).forEach(function (c) { if (c) slug[String(c.id)] = X && X.slugOf ? X.slugOf(c) : (c.slug || String(c.id)); });
    return { needed: S.needed, collected: S.collected, setAside: S.set_aside || 0, tail: S.tail || 0, split: S.split || splitOf(S.fields), connected: S.connected, colleges: S.colleges,
      fields: S.fields, censusDay: String(B.census_at || "").slice(0, 10), readAt: B.read_at || "",
      rows: (B.colleges || []).map(function (c) { return { id: c.id, slug: slug[String(c.id)] || String(c.id), name: c.name, needed: c.needed, collected: c.collected, fields: c.fields || {} }; }) };
  }
  /* "n of m (p%)", the share rounded; TBA with nothing needed. */
  function ofPct(n, d) { return d ? fmt(n) + " of " + fmt(d) + " (" + Math.round(pct(n, d)) + "%)" : "TBA"; }

  /* ── the College Data Collection card (Sam, 2026-11-21, item 8) ──
     College Data Collection's own filters (commons_data.js) count each line, so every count is the list its link
     opens. Without that module the card reads TBA. */
  function CDC() { var X = window.CPL_COMMONS_DATA; return X && typeof X.model === "function" && typeof X.filterOf === "function" ? X : null; }
  function cdcModel(D, collectEta) {
    var X = CDC();
    if (!X || !D) return null;
    var CM = X.model(D), all = CM.colleges.length;
    function list(k) { var f = X.filterOf(k); return f ? CM.colleges.filter(function (c) { return f.test(c, CM); }) : []; }
    function line(ds) {
      var stuck = list(ds + "_stuck");
      return { done: list(ds + "_done").length, progress: list(ds + "_progress").length, stuck: stuck.length,
        stuckList: stuck.map(function (c) { return { slug: X.slugOf(c), name: c.name, fix: X.stuckFix(c, ds) }; }) };
    }
    /* The one fix that reaches the most colleges: the rule's lever named at the most colleges. */
    var lev = (CM.rule && CM.rule.levers) || {}, best = null;
    Object.keys(lev).forEach(function (k) {
      var n = CM.colleges.filter(function (c) { return (X.leversOf(c)[k] || 0) > 0; }).length;
      if (n && (!best || n > best.n)) best = { key: k, n: n, what: lev[k].what || k, paid: lev[k].kind === "paid" };
    });
    var moved = list("fresh").map(function (c) { return { slug: X.slugOf(c), name: c.name }; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
    /* Nothing loaded (the Collect bar's Outlines line): a college the live count holds with no SLOs and no objectives on
       any course in its programs active in COCI; null while the live count is unread, which reads TBA. */
    var L = CM.live || D.live || {}, LC = L.basis === "live" && L.state === "read" && L.colleges ? L.colleges : null;
    function none(c) { var r = LC && LC[String(c.id)], o = r && r.outcomes; return !!r && !(o && (o.slo_courses_on_active || o.objective_courses_on_active)); }
    /* Why a college has nothing loaded, and whether its reads cover only part of its outlines (Sam, 2026-12-10): the
       builder's cor_needed.outline_reads (kb/_outline_read_state.py), from the reads on main, the load receipts, the
       generated list of reads on claude/* branches and the sourced partial list. "Read filed, not loaded", "read on a
       branch, not merged", else the college's COR still needed group; TBA only when the block is missing. */
    var OR = (D.cor_needed && D.cor_needed.outline_reads && D.cor_needed.outline_reads.colleges) || null, ORN = {};
    if (OR) Object.keys(OR).forEach(function (k) { if (OR[k] && OR[k].name) ORN[OR[k].name] = OR[k]; });
    /* Keyed by the builder's college slug (american_river), never this page's name slug; the name is the fallback. */
    function readOf(c) { return (OR && ((c.slug && OR[c.slug]) || ORN[c.name])) || {}; }
    function why(c) { var r = readOf(c); return r.words || "reason TBA: the outline read state was not built"; }
    function partOf(c) { var r = readOf(c); return r.partial && r.partial.words ? r.partial.words : ""; }
    var nothing = LC ? CM.colleges.filter(none).map(function (c) { return { slug: X.slugOf(c), bslug: c.slug || "", name: c.name, why: why(c), why_kind: readOf(c).why || "", group: readOf(c).group || "", partial: partOf(c) }; }).sort(function (a, b) { return a.name.localeCompare(b.name); }) : null;
    /* Each college's programs on one named base (spec 4.1, d-data-collection-two-bases-s648): the live read's Active
       programs and programs active in COCI with a complete record where the live count holds the college; otherwise the figure
       it has, labeled with its base and the day its data carries. */
    function asOf(st) { var ms = stampMs(st); return ms == null ? "date TBA" : shortDay(ptDay(ms)); }
    var liveDay = asOf(L.read_at), censusAt = (D.census_live && D.census_live.at) || "";
    function progBase(c) {
      var r = LC && LC[String(c.id)], lp = r && r.programs, lr = r && r.records;
      if (lp && typeof lp.active === "number" && lr && typeof lr.active_passing === "number")
        return { n: lp.active, pass: lr.active_passing, base: "live", label: "live read, " + liveDay };
      if (c.census_programs != null)
        return { n: c.census_programs, pass: c.census_passing, base: "census", label: "gap census, as of " + asOf((c.census_basis && c.census_basis.at) || censusAt) };
      return { n: c.programs, pass: c.passing, base: "read", label: "catalog read, as of " + asOf(c.read_at) };
    }
    /* Not complete yet, split (Sam, 2026-12-14, relayed in S811): the nightly gap census's three groups for the college,
       still to pass, collected with a gap noted and set aside for the college to confirm; null where its census row is
       not live, which reads TBA. The live read and the census are read at different times, so the three can differ
       from Active less complete by the programs that moved between them; the bar names the census day. */
    function notDone(c) {
      if (c.census_gap == null || c.census_collected == null || c.census_set_aside == null) return null;
      return { still: c.census_gap, collected: c.census_collected, aside: c.census_set_aside };
    }
    var rows = CM.colleges.map(function (c) {
      var pr = progBase(c);
      return { slug: X.slugOf(c), name: c.name, catalog: X.catalogState(CM, c), outline: X.outlineState(CM, c), nothing: LC ? none(c) : false,
        why: LC && none(c) ? why(c) : "", partial: partOf(c),
        fix: X.stuckFix(c, "catalogs"), year: c.catalog_year || "", programs: pr.n, passing: pr.pass, gap: pr.n != null && pr.pass != null ? pr.n - pr.pass : null,
        progBase: pr.base, progLabel: pr.label, notDone: notDone(c) };
    }).sort(function (a, b) { return a.name.localeCompare(b.name); });
    return { cm: CM, raw: D, all: all, catalogs: line("catalogs"), outlines: line("outlines"), catalogsEta: collectEta.doneN, top: best, moved: moved, nothing: nothing, rows: rows,
      notRead: CM.colleges.filter(function (c) { return !c.harvested; }).map(function (c) { return { slug: X.slugOf(c), name: c.name }; }) };
  }

  /* ── the model: every figure the page shows, read once ── */
  function model(C, PR, D, K, LS, HS, HIST, SPEND) {
    var rows = {};
    ((C && C.rows) || []).concat((C && C.building) || []).forEach(function (r) { rows[r.key] = r; });
    function facts(k) { return (rows[k] && rows[k].facts) || {}; }
    var queue = {};
    ((C && C.queue && C.queue.reasons) || []).forEach(function (g) { (g.items || []).forEach(function (i) { queue[i.ref + "|" + i.words] = i; }); });

    /* Programs, the pace and the date: the headline's complete count per day. */
    var H = ((PR && PR.headline) || []).filter(function (r) { return r && r.day && typeof r.complete === "number"; });
    if (!H.length) throw new Error(FILES.program + " has no headline of complete programs");
    var byDay = {};
    H.forEach(function (r) { byDay[dnum(r.day)] = r.complete; });
    var lastN = dnum(H[H.length - 1].day);
    var pr = facts("requirements"), live = (D && D.live && D.live.statewide) || {}, sw = (D && D.statewide) || {};
    /* The program-records figure, computed once for this page and #collect (commons_program_records.js, #3566). */
    var R = PRG().compute(PR);
    /* The Programs figure from the newest read (Sam, 2026-12-06: the card read 17,906, the headline's December 3 day,
       while the live census read 17,982). The headline's last day moves only when a census run writes a day, so where
       catalog_coverage carries a live census at least as new, its complete and gap-noted counts lead. The target and
       the pace stay the headline's (its last day carries the census's set-aside, #4478), so the date and what is left
       share one target. */
    var COV = coverageOf(D), CVp = COV && COV.fields.programs;
    var progNow = CVp && typeof CVp.complete === "number" && typeof CVp.gaps_noted === "number" && COV.censusDay >= R.day
      ? { complete: CVp.complete, gapsNoted: CVp.gaps_noted, left: Math.max(0, R.target - CVp.complete - CVp.gaps_noted) } : null;

    /* The 30 daily bars: programs newly finished (the day's rise in complete) and issuer skills collected. */
    var skillsBy = {};
    ((K && K.credentials) || []).forEach(function (c) {
      if (!c || !c.harvested_on) return;
      var n = dnum(c.harvested_on), s = skillsBy[n] || (skillsBy[n] = { skills: 0, creds: 0 });
      s.skills += Array.isArray(c.skills) ? c.skills.length : 0; s.creds += 1;
    });
    /* The two collection lines. */
    var hd = {}; H.forEach(function (r) { hd[dnum(r.day)] = r; });
    var OUTC = (HIST && HIST.outcomes) || {}, oc = {};
    Object.keys(OUTC).forEach(function (k) { var a = OUTC[k]; if (Array.isArray(a) && typeof a[0] === "number" && typeof a[1] === "number") oc[dnum(k)] = [a[0], a[1], a[2]]; });
    /* The last history day restamped from the live read of the same day (live.statewide), so that day's loads show. */
    var LSo = live.outcomes || {}, restamp = null;
    if (D && D.live && D.live.read_at && typeof LSo.slo_courses_on_active === "number" && typeof LSo.objective_courses_on_active === "number") {
      var rn = dnum(D.live.read_at);
      if (oc[rn]) { restamp = { n: rn, was: oc[rn].slice(), now: [LSo.slo_courses_on_active, LSo.objective_courses_on_active, (live.program_courses || {}).active_courses] }; oc[rn] = restamp.now; }
    }
    /* Each day's programs first listed as collected with a gap noted or a bar (Sam, 2026-11-29: the named-gap programs
       on the day a census first listed them, not the day a counting rule began counting them): commons_history.json
       `collected_first` {day: [named, bar]}, stamped from every census by kb/_collected_first_listed.py. */
    var CF = (HIST && HIST.collected_first) || {};
    function firstAt(n) { var v = CF[dstr(n)]; return Array.isArray(v) ? { named: +v[0] || 0, bar: +v[1] || 0 } : { named: 0, bar: 0 }; }
    /* The SLO-course 7-day pace on the restamped series (the program clock's own window rule). */
    var sloMap = {}, ocLast = null; Object.keys(oc).forEach(function (k) { sloMap[k] = oc[k][0]; if (ocLast == null || +k > ocLast) ocLast = +k; });
    var slo7 = ocLast != null && PRG().windows ? PRG().windows(sloMap, ocLast) : null;
    /* The first rule day can sit before these 30 days: on December 28 they open on November 29, the second one. A later
       rule day is a later one all the same, so its count keeps its asterisk and stays out of the pace and the date. */
    var two = [], seenRule = H.some(function (r) { return r.counting_change && dnum(r.day) <= lastN - DAYS; });
    for (var tn = lastN - DAYS + 1; tn <= lastN; tn++) {
      /* A day's rise is against the closest earlier day that has a count, within 7 days (the pace rule's own reach,
         commons_program_records.js): a day the census missed is no figure, and the next day carries the rise since
         the last count, so a missed day never blanks the 7-day pace (COBIx on #3371; the Dec 1 census had no Nov 30). */
      var a = hd[tn], b = null;
      for (var bk = tn - 1; a && !b && bk >= tn - 7; bk--) b = hd[bk] || null;
      var cRise = a && b ? Math.max(0, a.complete - b.complete) : null;
      var gA = a ? (typeof a.gaps_noted === "number" ? a.gaps_noted : 0) : null, gB = b ? (typeof b.gaps_noted === "number" ? b.gaps_noted : 0) : null;
      /* A rule day is one the headline marks counting_change (Nov 28, Nov 29), never any day the gap-noted count rose:
         a program collected with a gap on an ordinary day is collection, and stays in the pace. */
      var gRise = a && b ? gA - gB : null, rule = !!(a && a.counting_change), fl = firstAt(tn);
      var oa = oc[tn], ob = oc[tn - 1];
      var slo = oa && ob ? oa[0] - ob[0] : null, obj = oa && ob ? oa[1] - ob[1] : null;
      two.push({ n: tn, complete: cRise, gaps: gRise, rule: rule, ruleWords: a && a.counting_change ? a.counting_change : "",
        named: fl.named + (rule && seenRule ? 0 : fl.bar), firstRule: rule && !seenRule,
        /* Sam, 8:21 PM PT: the programs a later rule day collected (the confidence-bar, no-hard-gates rule) are drawn on
           that day, asterisked, and stay out of the pace, the trend, the need and the date. The first rule day's jump is
           the named-gap programs, already drawn on the days they first appeared. */
        bar: rule && seenRule ? fl.bar : 0, slo: slo, obj: obj, cv: slo == null ? null : slo / 10 });
      var tl = two[two.length - 1];
      tl.vp = cRise == null ? null : cRise + tl.named;
      tl.v = tl.vp == null ? null : tl.vp + tl.bar;
      if (rule) seenRule = true;
    }
    var w7 = 0, w7ok = R.fromN != null;
    if (w7ok) for (var wn = R.fromN + 1; wn <= lastN; wn++) { var tw = two.filter(function (q) { return q.n === wn; })[0]; if (tw && !hd[wn]) continue; if (!tw || tw.vp == null) { w7ok = false; break; } w7 += tw.vp; }
    var pace7 = w7ok ? w7 / (lastN - R.fromN) : null, projDoneN = pace7 > 0 ? lastN + Math.ceil(R.left / pace7) : null;
    var days = [];
    for (var n = lastN - DAYS + 1; n <= lastN; n++) {
      /* The day's rise in complete, only where both days hold their own count (a gap is no figure, never a zero). */
      var today = byDay[n], before = byDay[n - 1], sk = skillsBy[n] || { skills: 0, creds: 0 };
      days.push({ n: n, programs: today != null && before != null ? Math.max(0, today - before) : null, skills: sk.skills, creds: sk.creds,
        cost: dollars(SPEND, dstr(n)) });
    }

    var outcomes = live.outcomes || {}, pc = live.program_courses || {}, reg = live.registry || {}, progs = live.programs || {};
    var liveCols = (D && D.live && D.live.colleges) || {};
    var sloColleges = 0, objColleges = 0;
    Object.keys(liveCols).forEach(function (k) {
      var o = (liveCols[k] && liveCols[k].outcomes) || {};
      if (o.slo_courses > 0) sloColleges += 1;
      if (o.objective_courses > 0) objColleges += 1;
    });
    var course = facts("course"), ex = facts("exhibit"), cr = facts("cr"), subj = facts("subjects"), cred = facts("credentials"), out = facts("outcomes");
    /* Keyed by its words: two groups of titles open the same list, and the last one named must not hide the first. */
    var held = queue["exhibit|titles held for a person"] || {};
    /* The owner names the three reasons in any order ("a merge would join two issuers 19, the classifier is unsure 12, ..."). */
    var ow = String(held.owner || ""), pick = function (re) { var m = ow.match(re); return m ? +m[1] : null; };
    var heldParts = [null, pick(/unsure (\d+)/), pick(/issuers (\d+)/), pick(/left in (\d+)/)];
    if (heldParts[1] == null || heldParts[2] == null || heldParts[3] == null) heldParts = null;
    /* The course SLO and objective pace (S755): the last 7 days of the daily count in kb/status/commons_history.json
       (`outcomes`), by the program clock's own rule (commons_program_records.js windows). */
    var OC = PRG().outcomes ? PRG().outcomes(HIST) : null, sw7 = OC && OC.sloPace, ow7 = OC && OC.objPace;
    var sloGrow = sw7 ? sw7.gain : null, objGrow = ow7 ? ow7.gain : null, sloRate = sw7 ? sw7.pace : null, objRate = ow7 ? ow7.pace : null;
    var CL = (C && C.credential_list && !C.credential_list.error) ? C.credential_list : {};
    var MB = (C && C.membership && !C.membership.error) ? C.membership : {};
    var sloLeft = (pc.active_courses || 0) - (outcomes.slo_courses_on_active || 0), objLeft = (pc.active_courses || 0) - (outcomes.objective_courses_on_active || 0);
    /* Data Collection Phase 1 ETA (item 3): the program-records date from the 7-day pace, dated only when the window
       holds a count on MIN_DAYS of its days and the pace rises. Course SLOs and objectives wait on a readable count. */
    var counted = 0;
    if (R.fromN != null) for (var w = R.fromN + 1; w <= lastN; w++) if (byDay[w] != null) counted++;
    /* The date is the burndown's (S812, COBIx's audit of Dec 15): the 14-day done rate, with the ratchet. A target
       already met is dated its day. */
    var collectEta = { doneN: R.doneN != null && (R.left <= 0 || (R.rate > 0 && counted >= MIN_DAYS)) ? R.doneN : null, counted: counted,
      why: R.left <= 0 ? "" : R.fromN == null || counted < MIN_DAYS ? "days" : !(R.rate > 0) ? "pace" : "" };
    var needPace = collectEta.doneN != null && collectEta.doneN > lastN ? R.left / (collectEta.doneN - lastN) : null;
    return {
      lastN: lastN, written: PR.written_at || "", commonsAt: (C && C.written_at) || "",
      /* The moment of the last census (the harvest-gap census's live read), for "last census Nov 29, 3:24 PM PT". */
      censusAt: stampMs((D && D.census_live && D.census_live.at) || (D && D.live && D.live.read_at)),
      collectEta: collectEta, needPace: needPace, curation: curation(HIST), spendRead: !!SPEND,
      outcomeBurns: PRG().outcomeBurns ? PRG().outcomeBurns(HIST) : null,
      cdc: cdcModel(D, collectEta),
      /* Catalog Fixes (item 2): the colleges with no collected catalog, from the same file College Data Collection reads. */
      catalogNeed: ((D && Array.isArray(D.colleges)) ? D.colleges : []).filter(function (c) { return c && !c.harvested; })
        .map(function (c) { return { slug: c.slug || String(c.id), college: c.name, catalog_url: c.catalog_url || "" }; }),
      coverage: COV,
      programs: { complete: progNow ? progNow.complete : R.complete, gapsNoted: progNow ? progNow.gapsNoted : R.gapsNoted || 0, active: R.active || pr.active, target: R.target, setAside: R.setAside, tail: R.tail || 0,
        /* The count labels (count_labels.json): the target is the offered programs, and the not-in-catalog set-aside is flagged beside it. */
        notInCatalog: R.notInCatalog || 0, duplicateInCoci: R.duplicateInCoci || 0, denominatorBucket: R.denominatorBucket, flagged: R.flagged || { not_in_catalog: 0, duplicate_in_coci: 0 },
        share: R.target > 0 ? (progNow ? progNow.complete + (progNow.gapsNoted || 0) : R.complete + (R.gapsNoted || 0)) / R.target : null,
        left: progNow ? progNow.left : R.left, from: progNow ? "census" : "headline", gain: R.gain, pace: R.pace,
        rate: R.rate, done14: R.done14, added14: R.added14, retired14: R.retired14, removed14: R.removed14, held: R.held,
        fromN: R.fromN, exact: R.exact, doneN: R.doneN, lowN: R.lowN, prevN: R.prevN,
        round: programsRound(PR),
        gap: pr.failing, unread: pr.unread,
        wider: sw.passing, widerOf: sw.programs, approved: progs.approved, teachout: progs.teachout },
      days: days, two: two, pace7: pace7, projDoneN: projDoneN, restamp: restamp, slo7: slo7,
      hunt: (D && D.blocked_hunt) || null,   /* the still-taught courses whose outline needs a person: kb/_blocked_catalogs.py, one source for this page and #collect */
      colleges: { collected: sw.harvested, total: sw.colleges, blocked: Math.max(0, (sw.colleges || 0) - (sw.harvested || 0)),
        ce: sw.continuing_education, districts: sw.districts, outlineLinks: reg.course_outline_link, registry: reg.row || sw.colleges, cor: corCounts(D) },
      courses: { active: pc.active_courses, slo: outcomes.slo_courses_on_active, obj: outcomes.objective_courses_on_active,
        /* How many colleges have a catalog course list on file (kb/_catalog_coverage.py): the course base is not yet Offered. */
        catalogChecked: (((D && D.catalog_coverage) || {}).statewide || {}).courses_catalog_checked || null,
        sloColleges: sloColleges, objColleges: objColleges, sloGrow: sloGrow, objGrow: objGrow, sloLeft: sloLeft, objLeft: objLeft,
        sloRate: sloRate, objRate: objRate, paceFromN: sw7 ? sw7.fromN : null, paceToN: sw7 ? sw7.lastN : null,
        sloDoneN: sloRate > 0 ? lastN + Math.ceil(sloLeft / sloRate) : null, objDoneN: objRate > 0 ? lastN + Math.ceil(objLeft / objRate) : null },
      credentials: CL, missingMembership: typeof MB.missing === "number" ? MB.missing : null,
      cards: { ready: course.ready, total: course.total, review: course.needs_review, repair: course.needs_repair, notReady: course.not_ready,
        /* The rescore (the rulings of December 15 and 16, 2026): the cards at 90 or better, and what the curation
           receipts moved, both from the auditor's own two scorings (kb/_row_audit.py receipt_credit). */
        at90: typeof course.at_90 === "number" ? course.at_90 : null,
        blankDescription: (course.tags || {}).blank_description, unitAnomaly: (course.tags || {}).unit_anomaly },
      toConfirm: confirmOf(course),
      exhibits: { stamped: ex.stamped, titles: (ex.titles || 0) + (ex.backlog || 0), person: ex.person, cohort: ex.cohort, backlog: ex.backlog,
        names: ex.credentials, noSubject: ex.no_subject, left: ex.left_map, renamed: ex.review_list, foldAt: ex.fold_at || "" },
      held: { n: held.n, unsure: heldParts ? heldParts[1] : null, issuers: heldParts ? heldParts[2] : null, code: heldParts ? heldParts[3] : null },
      cr: { settled: cr.settled, wordings: cr.wordings, rule: cr.rule_wordings, curator: cr.curator_only, groups: cr.names_to_check,
        through: cr.decisions_through || "", liveRows: cr.live_rows || 0, rows: cr.rows, settledRows: cr.settled_rows },
      subjects: { settled: subj.settled, of: subj.disciplines },
      /* Step b (S694): the local subject titles the Courses bot drafted from the printed catalogs; null reads TBA. */
      localTitles: LS && LS.totals ? { colleges: LS.totals.colleges, named: LS.totals.named, collegesNamed: LS.totals.colleges_named,
        codes: LS.totals.catalog_codes, oneSided: (LS.totals.catalog_only || 0) + (LS.totals.state_only || 0),
        catalogOnly: LS.totals.catalog_only, stateOnly: LS.totals.state_only, courses: LS.totals.courses,
        notInCatalog: LS.totals.not_in_catalog || 0, notRead: LS.totals.not_read || 0, blocked: LS.totals.blocked || 0,
        /* S701: the noncredit hold lifted, so every untitled code reads one of the three reasons. */
        generated: LS.totals.generated || 0, at: untitledAt(LS),
        untitled: LS.totals.not_in_catalog == null ? (LS.totals.codes || 0) - (LS.totals.named || 0)
          : (LS.totals.not_in_catalog || 0) + (LS.totals.not_read || 0) + (LS.totals.blocked || 0) } : null,
      /* Step a's queue (S695): the local subject codes the pile mint holds on, and the held courses they release. */
      heldCodes: HS && HS.totals ? heldSplit(HS) : null,
      building: { skillsCreds: (facts("skills").with_issuer_skills != null ? facts("skills").with_issuer_skills : cred.with_issuer_skills),
        inMap: cred.in_map == null ? null : cred.in_map, mapSkills: cred.in_map_with_issuer_skills == null ? null : cred.in_map_with_issuer_skills,
        industry: cred.credentials, issuers: cred.issuers, ctid: cred.with_ctid,
        /* The Credentials card's measures on the industry catalog (Sam, 2026-12-16), each counted by the builder from
           the catalog's rows; null (TBA) until the status file carries it. */
        articulated: num(cred.articulated), mapCtid: num(cred.in_map_with_ctid), issuer: num(cred.with_issuer), cip: num(cred.with_cip),
        soc: num(cred.with_soc), exhibitOnly: num(cred.exhibit_not_articulated), notInMap: num(cred.not_in_map), outcomes: out.outcomes, outcomeCourses: out.courses,
        outcomeColleges: Array.isArray(out.colleges) ? out.colleges.length : out.colleges }
    };
  }

  function num(v) { return typeof v === "number" ? v : null; }

  function meter(value, label) {
    return el("div", { cls: "cmf-meter", role: "img", "aria-label": label }, [el("i", { style: "width:" + Math.max(0, Math.min(100, value)).toFixed(1) + "%" })]);
  }

  /* ── Phase 1 in figures (College Collections, step 3) ──
     One answer for the two dates, the four lines and the words under them. The box below draws from it, and
     scripts/build_priority_items.js writes phaseOne(M) into kb/status/priority_items.json as `phase1`, which the lists
     page's progress bar reads, so the two pages cannot disagree. Each line: n of of done, left, done14 (the last 14
     days, which the dates are worked out from), p7 (a day, over the last 7), need (a day, to make the date) and dateN. */
  function phaseLines(M) {
    var P = M.programs, E = M.collectEta, Q = M.curation, QC = curateFigures(M) || {}, Co = M.courses || {}, OB = M.outcomeBurns || {}, TW = M.two;
    var lastN = TW.length ? TW[TW.length - 1].n : null, dates = E.doneN != null && lastN != null && E.doneN > lastN;
    function per(left) { return left != null && dates ? left / (E.doneN - lastN) : null; }   /* courses are paced to the Collect date */
    var sloV = TW.filter(function (q) { return q.slo != null; }), slo30 = sloV.length ? sloV.reduce(function (s, q) { return s + q.slo; }, 0) / sloV.length : null;
    /* The SLO and objective lane (S812, COBIx's audit of Dec 15): each its own burndown against the Active-program courses,
       the 14-day done rate with the ratchet, so the fast lane shows its own date beside program records. */
    var sloB = OB.slo, objB = OB.obj, col = P.complete + (P.gapsNoted || 0), courses = Co.active > 0;
    var undated = (Q.undated || []).map(function (r) { return r.name; }).join(", ");
    return {
      programs: { n: col, of: P.target, share: P.target > 0 ? col / P.target : null, left: P.left, done14: P.done14, p7: M.pace7, need: M.needPace, dateN: E.doneN },
      slos: { n: courses ? Co.slo : null, of: courses ? Co.active : null, share: courses && Co.slo != null ? Co.slo / Co.active : null, left: Co.sloLeft, done14: sloB ? sloB.done14 : null,
        p7: M.slo7 ? M.slo7.pace : null, need: per(Co.sloLeft),
        dateN: sloB && sloB.dateN != null ? sloB.dateN : Co.sloLeft != null && lastN != null && slo30 > 0 ? lastN + Math.ceil(Co.sloLeft / slo30) : null },
      objectives: { n: courses ? Co.obj : null, of: courses ? Co.active : null, share: courses && Co.obj != null ? Co.obj / Co.active : null, left: Co.objLeft, done14: objB ? objB.done14 : null,
        p7: objB && objB.done7 != null ? objB.done7 / 7 : null, need: per(Co.objLeft), dateN: objB && objB.dateN != null ? objB.dateN : null, burn: objB },
      curate: { n: QC.of > 0 ? QC.settled : null, of: QC.of > 0 ? QC.of : null, share: QC.of > 0 ? QC.settled / QC.of : null, left: QC.left == null ? null : QC.left, done14: QC.done14 == null ? null : QC.done14,
        p7: QC.p7 == null ? null : QC.p7, need: QC.need == null ? null : QC.need, dateN: QC.dateN == null ? null : QC.dateN },
      notes: {
        /* What the Curate date rests on; "" while it has no date, when curate says why. */
        curate_date: QC.dateN == null ? "" : "Date from the last 14 days: " + fmt(QC.done14) + " curated, " + fmt(QC.added14) + " added, " + fmt(QC.left) + " left at " + (QC.p14 == null ? "TBA" : fmt(Math.round(QC.p14))) + " items a day.",
        collect: P.left <= 0 ? "Every offered program is collected, complete or with a gap noted."
      : E.doneN != null ? "Set by program records: about " + fmt(P.left) + " " + CL().of("offered", "programs") + " left at about " + fmt(Math.round(P.rate)) + " a day, the last 14 days' rate (" + fmt(P.done14) + " collected, " + fmt(P.added14 || 0) + " added)."
      : E.why === "pace" ? "TBA: no offered program was collected in the last 14 days." : "TBA: the last 7 days hold a count on fewer than " + MIN_DAYS + " days.",
        curate: Q.day != null ? (Q.last ? "Set by " + Q.last.name + ": " + fmt(Q.last.remaining) + " left at about " + fmt(Math.round(Q.last.pace)) + " a day." : "Every reference is complete.")
          : Q.why === "file" ? "TBA: the daily series of the Commons references could not be read." : Q.why === "days" ? "TBA: the last 7 days hold a count on fewer than " + MIN_DAYS + " days."
          : "TBA: " + undated + " curated nothing in the last 7 days."
      }
    };
  }
  /* The same figures as plain data: whole numbers, ISO days, and the 30 daily counts behind the two charts. */
  function phaseOne(M) {
    var F1 = phaseLines(M), Q = M.curation, TW = M.two, QD = Q.days || [];
    function whole(v) { return typeof v === "number" && isFinite(v) ? Math.round(v) : null; }
    function line(key, words, unit) {
      var L = F1[key];
      return { key: key, words: words, unit: unit, n: whole(L.n), of: whole(L.of), left: whole(L.left), done14: whole(L.done14), p7: whole(L.p7), need: whole(L.need), eta: L.dateN == null ? null : dstr(L.dateN) };
    }
    function days(D, words) {
      return D.map(function (d) { return { day: dstr(d.n), n: whole(d.v), change: d.bar > 0 ? words(d) : undefined }; });
    }
    return {
      census_at: M.censusAt == null ? null : new Date(M.censusAt).toISOString(), collect_day: dstr(M.lastN), curate_day: Q.lastN == null ? null : dstr(Q.lastN),
      lines: [line("programs", "Programs", "programs"), line("slos", "Courses with SLOs", "courses"), line("objectives", "Courses with objectives", "courses"),
        line("curate", "Items to curate, four lists", "items")],
      notes: { collect: F1.notes.collect, curate: F1.notes.curate_date || F1.notes.curate },
      daily: { collect: days(TW, function (d) { return d.ruleWords; }), curate: days(QD, function (d) { return d.rule; }) }
    };
  }

  /* Curate in figures: the chart, the at-a-glance row and phaseOne all read this one answer. null with no daily series. */
  function curateFigures(M) {
    var Q = M.curation;
    if (!Q.days || !Q.days.length) return null;
    /* The pace, the trend and the date leave a counting-change day's amount out. The 30-day pace behind the date reads
       vd, the four dated references alone, so subject work (credit only) adds to the chart and the 7-day figure and
       never moves the date. */
    var cvals = Q.days.filter(function (d) { return d.vd != null; }), c30 = cvals.length ? cvals.reduce(function (s, d) { return s + d.vd; }, 0) / cvals.length : null;
    var last7 = Q.days.slice(-7), c7ok = last7.every(function (d) { return d.vp != null; }), c7 = c7ok ? last7.reduce(function (s, d) { return s + d.vp; }, 0) / 7 : null;
    /* The date is the burndown's (S812): the last 14 days' done rate, with the ratchet; the 30-day mean stays a figure. */
    var QB = Q.burn, c14 = QB && QB.rate > 0 ? QB.rate : null;
    /* The thin-window guard is the program date's (S813, #4834's follow-up): a 7-day window with a count on fewer than
       MIN_DAYS days (curation()'s why "days") reads TBA; a target already met keeps its day. */
    var cLeft = typeof Q.left === "number" ? Q.left : null, cThin = Q.why === "days" && !(cLeft != null && cLeft <= 0);
    var cDate = !cThin && QB && QB.lastN === Q.lastN && QB.dateN != null ? QB.dateN : null;
    var cNeed = cDate != null && cDate > Q.lastN ? cLeft / (cDate - Q.lastN) : null;
    /* The share is the four dated references', as what is left is: subject work is credit only (Sam, 2026-11-30). */
    var dated = Q.refs.filter(function (r) { return !r.credit; });
    return { left: cLeft, p30: c30, p14: c14, p7: c7, dateN: cDate, need: cNeed, refs: Q.refs, lastN: Q.lastN,
      settled: dated.reduce(function (a, r) { return a + r.settled; }, 0), of: dated.reduce(function (a, r) { return a + r.of; }, 0),
      done14: QB ? QB.done14 : null, added14: QB ? QB.added14 : null, retired14: QB ? QB.retired14 : null };
  }

  /* ── Jobs (item 1 and item 2) ──
     The live hand-over counts (commons_handover.js summary(): counts only, no person) take a finished item off its list
     at once, beside the nightly files. A hand-over our reader could not read, or that met a bot check, still waits. */
  var FAILED = { could_not_read: true, bot_check: true };
  var TERMS = ["Spring 2026", "Spring 2025", "Fall 2024"];
  /* A term a hand-over's row names takes that term off the wanted list; a row that names none counts toward the terms
     still wanted, so three copies of one named term never clear the other two (COBIx on #3646). The hand-over counts
     carry no term today, so until they do the list clears on the count. */
  function termsWanted(named, unnamed) {
    var left = TERMS.filter(function (t) { return !named[t.toLowerCase()]; });
    return unnamed >= left.length ? [] : left;
  }
  function HO() { return window.CPL_HANDOVER || null; }
  function needsModel(M) {
    var rows = (M.handed || []).filter(function (r) { return r && !FAILED[r.status]; });
    var cDone = {}, colDone = {}, terms = 0, termNamed = {}, termUnnamed = 0;
    rows.forEach(function (r) {
      if (r.subject_kind === "course") cDone[(r.college || "") + "|" + (r.course_code || "")] = true;
      else if (r.subject_kind === "college" && (r.dataset === "catalog" || r.dataset === "programs")) colDone[r.college || ""] = true;
      else if (r.subject_kind === "dataset" && r.dataset === "term_reports") {
        terms += Number(r.n || 0);
        if (r.term) termNamed[String(r.term).trim().toLowerCase()] = true; else termUnnamed += Number(r.n || 0);
      }
    });
    var h = M.hunt, outline = null;
    if (h && Array.isArray(h.colleges) && Array.isArray(h.courses)) {
      var open = [], answered = 0, gone = 0;
      h.colleges.forEach(function (c) {
        answered += (c.answered || []).length;
        if (!(c.hunted && !c.filed)) return;
        var left = (c.still_taught || []).filter(function (x) { if (cDone[c.college + "|" + x.course]) { gone++; return false; } return true; });
        if (left.length) open.push({ slug: c.slug, college: c.college, catalog_url: c.catalog_url, still_taught: left });
      });
      outline = { colleges: open, courses: open.reduce(function (s, c) { return s + c.still_taught.length; }, 0), handed: answered + gone };
    }
    var cat = (M.catalogNeed || []).filter(function (c) { return !colDone[c.college]; });
    return { outline: outline, catalog: { colleges: cat, handed: Object.keys(colDone).length },
      term: { wanted: termsWanted(termNamed, termUnnamed), handed: terms } };
  }
  function plural(n, one, many) { return fmt(n) + " " + (n === 1 ? one : many); }

  /* The held courses split by what can release them (S755, Sam 2026-11-29: "the 432 ... has been stuck there"). A
     common subject code saved at a college releases only its held courses with ordinary titles (kb/_pile_mint_dryrun.py
     route p); a shell title (practicum, seminar, apprenticeship) stays held whatever a person decides (S701,
     p-decision-never-routes-shell-title-s701). So the ask counts only the courses a decision frees, and the codes
     that hold one. */
  var SHELL_HOLD = "shell_title_no_convention";
  /* The codes with no title of any kind, each at its college with the reason: kb/status/local_subject_titles.json's rows. */
  function untitledAt(LS) {
    var col = LS.columns || [], s = col.indexOf("title_state"), g = col.indexOf("generated"), c = col.indexOf("code"), out = [];
    if (s < 0 || c < 0 || !Array.isArray(LS.colleges)) return null;
    LS.colleges.forEach(function (x) { (x.rows || []).forEach(function (r) { if (/^(not_in_catalog|not_read|blocked)$/.test(r[s]) && !(g >= 0 && r[g])) out.push([x.college, r[c], r[s]]); }); });
    return out;
  }
  function heldSplit(HS) {
    var t = HS.totals, d = 0, dc = 0, first = null, best = null, rc = 0, rw = [], at = [];   /* at: each open code at each college, for the job's size */
    (HS.codes || []).forEach(function (c) {
      var n = 0, r = c.by_reason || {};
      for (var k in r) if (k !== SHELL_HOLD) n += r[k] || 0;
      /* A held code Sam ruled on leaves the count (PR C1): its ruled colleges' courses come off, and a code with none
         left counts in the metric's tail. */
      var rd = heldRuled(c, null, null), was = n;
      n = Math.max(0, n - rd.n);
      if (was > 0 && n === 0 && rd.any) { rc++; rw = rw.concat(rd.entries); }
      d += n; if (n > 0) { dc++; (c.colleges || []).forEach(function (x) { if (rd.at.indexOf(x.college) < 0) at.push([x.college, c.code]); }); }
      /* The first record is the held view's first row: the most courses a decision
         frees, then the most held, then the key; its college is the first the row lists (Sam, 2026-11-29: the note's
         Start with names the same row the view leads with). */
      if (n > 0 && (!best || n > best.n || (n === best.n && ((c.held || 0) > best.held || ((c.held || 0) === best.held && String(c.key).localeCompare(best.key) < 0)))))
        best = { n: n, held: c.held || 0, key: String(c.key), code: c.code, college: ((c.colleges || [])[0] || {}).college || "" };
    });
    if (best) first = { code: best.code, college: best.college };
    return { held: t.held, codes: t.codes, pairs: t.pairs, decidable: d, decidableCodes: dc, shell: (t.by_reason || {})[SHELL_HOLD] || 0, first: first,
      ruledCodes: rc, ruledEntries: rw, at: at };
  }
  /* ── Jobs (Sam, 2026-11-29: "take Needs you off the page. The ranked Jobs sidebar replaces it. One name, one click,
     land on the work. Don't redesign the cards."; the look, the order and the note column from his mock of the same day)
     The one ranked list of what waits on a person, as data: AI Assist draws it, and scripts/build_priority_items.js writes it to
     kb/status/priority_items.json. Order: what blocks the next wave, then Collect, then Curate in Sam's Nov 20 work order (subject code, local
     title, M-ID, exhibit, credential, skills), then Connect. A row is one job: its name (a link that opens the live view
     in one click), its metric (the count a person's action can move, never a total that holds records no decision
     releases), its pillar word, and the view's address. A job whose count reads zero leaves. */
  var PILLARS = ["Collect", "Curate", "Connect"];
  var HELD_AT = "#commons/lists/exhibits/titles";
  var SITE = "https://cpl-initiative.github.io/cpl-project-tracker/";
  /* A job's name where its view is the job's own list: the card's link to that view reads the same words. */
  var JOB_NAMES = {
    "#commons/subjects/held": "Pick a common subject code",
    "#collect/slos": "Outlines to find by hand",
    "#collect/catalogs_stuck": "Colleges whose catalogs are stuck",
    "#collect/outlines_stuck": "Colleges whose course outlines are stuck",
    "#commons/subjects/disagree": "Subject titles to check",
    "#coci-lookup/list/doubt": "Common subject in doubt",
    "#coci-lookup/list/seedless": "Disciplines to confirm",
    "#commons/lists/exhibits/titles": "Held exhibit titles",
    "#commons/lists/exhibits/job/nosubj": "Credentials with no common subject code",
    "#commons/lists/subjects/job/codes": "Local subject codes with no curated common subject",
    "#commons/lists/subjects/job/codenames": "Local subject codes whose name points to another common subject",
    "#collect/hunts": "Sources COBI cannot read yet"
  };
  function jobName(to, fallback) { return JOB_NAMES[to] || fallback; }
  /* A job worked in batches says so in its own words (it.round); COBIx's placement of the misfile job, #3055, 2026-12-22. */
  var MISFILE_ROUND = "Ten courses per message, in the file's order. Lead each with your recommendation and its confidence, then the course titles and the local departments that teach them, never a TOP code. For a split, show the subjects side by side, so I can choose between one home subject that also lists the course under the other, and a true split. I answer with a subject, also list, split, keep or skip. Record each answer in kb/reference/misfile_rulings.json; it waits for the next re-mint and moves nothing itself.";
  var LIGHTNING = "Go one item at a time. Give me your call and the evidence; I answer keep / change / skip. Nothing goes live without me.";
  /* The Collect hunt rows (kb/_collect_hunts.py; Sam, 2026-12-02, 3:31, 4:37 and 4:38 AM PT): every source COBI
     cannot reach or read by machine, with its reason, the date found and a recheck date. A passed recheck date is due. */
  function huntsOf(H, today) {
    if (!H || !Array.isArray(H.rows) || !H.rows.length) return null;
    var t = today || new Date().toISOString().slice(0, 10);
    var due = H.rows.filter(function (r) { return !r.recheck_on || r.recheck_on <= t; }).length;
    /* The job's own recheck is computed: the soonest date a row comes due after today (S764). */
    var next = H.rows.map(function (r) { return r.recheck_on; }).filter(function (d) { return d && d > t; }).sort()[0] || null;
    var dueRows = H.rows.filter(function (r) { return !r.recheck_on || r.recheck_on <= t; });
    var moved = H.rows.filter(function (r) { return r.recheck_was; });
    return { rows: H.rows.length, frees: (H.totals && H.totals.frees) || 0, due: due, first: H.rows[0], next: next,
      at: H.rows.filter(function (r) { return r.frees && /^course/i.test(String(r.frees.what || "")); }).map(function (r) { return [r.college, r.frees.n]; }),
      dueBy: huntBreakdown(dueRows), moved: moved.length, movedBy: huntBreakdown(moved),
      movedTo: moved.map(function (r) { return r.recheck_on; }).sort()[0] || null };
  }
  /* What a count of hunt rows is made of, by kind, largest first (COBIx on the Kinesiology doubt page, 2026-12-02: "86
     due for a recheck" named no source): "54 outline sites with no route, 27 with no reread to offer". */
  /* Each kind as [one, many], so a count of one reads "1 outline site", never "1 outline sites" (S770). */
  var HUNT_KIND = { outline_source: ["outline site with no route", "outline sites with no route"],
    outline_source_found: ["outline source found, not loaded", "outline sources found, not loaded"],
    outline_reread: ["outline site with no reread to offer", "outline sites with no reread to offer"],
    outline_read_fault: ["outline read with a fault", "outline reads with a fault"],
    outline_verdict: ["outline site held by a verdict", "outline sites held by a verdict"],
    outline_index: ["public outline site awaiting its course index", "public outline sites awaiting their course index"],
    outline_not_public: ["outline report not public", "outline reports not public"] };
  function huntBreakdown(rows) {
    var n = {};
    rows.forEach(function (r) { n[r.kind] = (n[r.kind] || 0) + 1; });
    return Object.keys(n).sort(function (a, b) { return n[b] - n[a] || (a < b ? -1 : 1); }).map(function (k) {
      var w = HUNT_KIND[k];
      return fmt(n[k]) + " " + (w ? w[n[k] === 1 ? 0 : 1] : String(k).replace(/_/g, " "));
    }).join(", ");
  }
  /* The CR card's pair match (Sam, 2026-12-16, D11): kb/status/cr_pair_match.json, counts the nightly MAP Custom Report
     load writes and main builds. Its "as of" is the Pacific day of measured_at. A missing or malformed file reads TBA. */
  function pairMatchOf(R) {
    var nums = ["map_pairs", "exact", "typographic", "differs", "ace_missing", "matched"];
    if (!R || nums.some(function (k) { return typeof R[k] !== "number" || R[k] < 0; }) || !R.map_pairs) return null;
    if (R.matched !== R.exact + R.typographic || R.matched + R.differs + R.ace_missing !== R.map_pairs) return null;
    var ms = Date.parse(R.measured_at || "");
    if (isNaN(ms)) return null;
    return { map_pairs: R.map_pairs, exact: R.exact, typographic: R.typographic, differs: R.differs, ace_missing: R.ace_missing,
      matched: R.matched, measuredAt: R.measured_at, asOf: longDate(ptDay(ms)) };
  }
  /* kb/reference/cid_pattern_folds.json, as the Priority List reads it: the emptied M-IDs and the flagged rows. */
  /* Ready to remint as mapped (#4414; Sam's bar, Dec 8, 2026, 4:12 PM PT): kb/_mid_mapped_readiness.py writes the counts
     after the nightly outline comparison. A missing or malformed file reads TBA. */
  function mappedOf(R) {
    var nums = ["ready", "trigger", "held", "needs_text", "on_the_bar", "pool"];
    if (!R || nums.some(function (k) { return typeof R[k] !== "number"; }) || !R.held_by) return null;
    var hb = R.held_by;
    return { ready: R.ready, trigger: R.trigger, held: R.held, needsText: R.needs_text, onBar: R.on_the_bar, pool: R.pool,
      weak: hb.weak_agreement || 0, over: hb.over_merge || 0, split: hb.split || 0,
      pending: Array.isArray(R.split_pending) ? R.split_pending.filter(function (x) { return x && x.mid; }) : [],
      /* The ready set against the pinned list the Dec 9 remint ran on (kb/_mid_mapped_readiness.py pinned_gap; S812). */
      pinned: R.pinned && typeof R.pinned.ready_not_pinned === "number" && typeof R.pinned.pinned_not_ready === "number"
        ? { on: R.pinned.on || "", count: R.pinned.count, notPinned: R.pinned.ready_not_pinned, notReady: R.pinned.pinned_not_ready,
          ids: Array.isArray(R.pinned.ready_not_pinned_ids) ? R.pinned.ready_not_pinned_ids : [] } : null };
  }
  function foldsOf(F) {
    if (!F || !Array.isArray(F.folded)) return null;
    var c = F.counts || {};
    var flagged = F.flagged_for_review || [];
    return { emptied: F.emptied_mids || [], flagged: flagged, examples: F.flagged_examples || flagged.slice(0, 3), folded: c.folded || F.folded.length,
      shrunk: c.mids_shrunk || 0, asOf: F._source && F._source.members_generated_at || null };
  }
  /* A job's rulings, its file with the live saves over it, are read by commons_jobs.js: one home for this page, the Priority
     List build and College Collections (step 4). */
  var RULES = window.CPL_COMMONS_JOBS.rules, foldRuled = RULES.ruled, foldRulingsFile = RULES.file;
  /* Every Priority List row names an owner and a recheck date (Sam, 2026-12-02, 3:31 AM PT: nothing waits without a
     visible reason, owner and recheck date; relayed by COBIx to S764). A row whose work is a person's curation is
     Sam's; the rest are COBI's machine side. A row with no computed recheck takes jobRecheck(M): the first Monday after
     the newest data day the page read (COBIx's audit, Dec 15: a typed date went stale and showed a past recheck).
     tests/hunt_owner_recheck_test.py fails a row drawn without both. */
  function jobRecheck(M) {
    var n = Math.max(M && M.lastN || 0, M && M.commonsAt ? dnum(M.commonsAt) : 0);
    if (!(n > 0)) n = dnum(new Date().toISOString());
    var dow = (n + 4) % 7;   /* day 0, Jan 1 1970, was a Thursday; Sunday is 0 */
    return dstr(n + ((8 - dow) % 7 || 7));
  }
  /* The person's part of a job names the role, never a person (2026-12-14): the same words for every viewer. */
  var CURATOR = "CPL curator";
  var JOB_OWNER = { held: "CPL curator", hunt: "CPL curator", titles: "CPL curator", doubt: "CPL curator", confirm: "CPL curator", subjrule: "COBI",
    exhibit: "CPL curator", nosubj: "CPL curator", codes: "CPL curator", codenames: "CPL curator", terms: "CPL curator (hands over each term report)",
    signin: "CPL curator (asks the college for access)", catalogs: "COBI", cor: "COBI", stuck: "COBI", hunts: "COBI",
    programs: "COBI", topfix: "COBI", skills: "Credentials bot", foldretire: "CPL curator", foldlook: "CPL curator", misfile: "CPL curator",
    foldstale: "COBI" };
  function jobOwner(it) { return String(it.owner || JOB_OWNER[it.key] || (/^decision-/.test(it.key) ? CURATOR : "COBI")).replace(/\bSky\b/g, "COBI").replace(/^Sam\b/, CURATOR).replace(/\bSam's\b/g, "the CPL curator's").replace(/\bSam\b/g, "a curator"); }   /* Sky is internal; pages say COBI. An owner names a role, never a person */
  /* Who a job waits on (Sam, 2026-12-31: "Only use 'needs a person' when a job truly waits on Sam. Label work that waits
     on colleges and work Sky or a bot can do accordingly"). Three words, from the job's own state:
       person   the job holds a question no ruling on record answers: X (items awaiting a ruling) or Z (items a person
                still has to act on) is above zero. A job that reports neither asks nothing, so it is never a person's.
       college  what is left waits on a college's reply: most of its courses, or of its items where no size is known.
       cobi     the rest: a hunt, a load, a re-read, a re-mint.
     it.parts names each share, so a job of two shares says both. A passed recheck date never brings a job back. */
  var WAITS = ["person", "college", "cobi"];   /* the page's words for each: commons_jobs.js WAITS */
  function awaitingSam(it) { return !!it && ((it.x || 0) > 0 || (it.z || 0) > 0); }
  /* A parked group's status as a share: outside is the college's, cobi and ruled are COBI's, settled is nobody's. A share
     that names its colleges carries its own size, so the larger one names the row. */
  var PART_OF = { outside: "college", cobi: "cobi", ruled: "cobi" };
  function partsOf(it, sizeOf) {
    var by = {}, out = [], open = (it.x || 0) + (it.z || 0), total = it.size ? it.size.courses : null;
    if (it.split && !(open > 0)) return it.split;   /* counted college by college: outlineSplit */
    function part(who, n, names) {
      if (!by[who]) out.push(by[who] = { who: who, n: 0, names: [] });
      var p = by[who];
      p.n += n; p.names = p.names && names ? p.names.concat(names) : null;
    }
    if (open > 0) part("person", open, it.openNames || null);
    (it.parked || []).forEach(function (g) { if (PART_OF[g.status] && g.n > 0) part(PART_OF[g.status], g.n, g.names || null); });
    if (!out.length) part(it.who || "cobi", it.n || 0, null);
    out.forEach(function (p) {
      var z = p.names && p.names.length && typeof sizeOf === "function" ? sizeOf({ colleges: p.names }) : null;
      p.courses = z ? z.courses : out.length === 1 ? total : null;
    });
    return out;
  }
  /* What COBI can do now and what waits on a college, for a field read from course outlines (Sam, 2026-12-31: "Label work that waits on
     colleges and work Sky or a bot can do accordingly"). A college holds its own gap when none of its outlines is loaded and its reply
     is awaited (stuckSplit's outside groups), or when its row on the Collect list names the field in awaits_college: the outlines COBI
     read print none, or the source is closed to a reader. COBI can read the rest. */
  var OUTLINE_FIELDS = ["slos", "objectives"];
  function outlineWaits(split, hunts) {
    var at = { slos: {}, objectives: {} };
    /* Each college with what is on record for it: the requests sent, or why it waits where none is dated. */
    function put(f, name, ask) { var k = normName(name); if (at[f] && k && !at[f][k]) at[f][k] = ask; }
    ((split && split.parked) || []).forEach(function (g) {
      if (PART_OF[g.status] === "college") g.names.forEach(function (n, i) { OUTLINE_FIELDS.forEach(function (f) { put(f, n, (g.asks || [])[i] || { name: n, why: g.reason }); }); });
    });
    ((hunts && hunts.rows) || []).forEach(function (r) {
      [r].concat(r.also || []).forEach(function (x) { (x.awaits_college || []).forEach(function (f) { put(f, r.college, { name: r.college, why: x.awaits_why || "outlines print none", part: (x.awaits_n || {})[f] }); }); });
    });
    return at;
  }
  /* The two shares, each the sum of its colleges' own gaps, largest first: { who, n colleges, names, courses, each, asks }. Null, and the
     job keeps one share, where the college rows do not add up to the field's count. */
  function outlineSplit(rows, field, left, waits) {
    var P = { cobi: { who: "cobi", n: 0, names: null, courses: 0 }, college: { who: "college", n: 0, names: [], courses: 0, each: {}, asks: [] } };
    (rows || []).map(function (c) { var x = (c.fields || {})[field] || {}; return { name: c.name, left: Math.max(0, (x.needed || 0) - (x.collected || 0)) }; })
      .filter(function (c) { return c.left > 0; }).sort(function (a, b) { return b.left - a.left || a.name.localeCompare(b.name); })
      .forEach(function (c) {
        /* A row can say that only part of the gap is the college's (awaits_n); COBI holds the rest of it. */
        var w = (waits[field] || {})[normName(c.name)], theirs = !w ? 0 : w.part == null ? c.left : Math.min(w.part, c.left), p = P.college;
        if (theirs) { p.n++; p.courses += theirs; p.names.push(c.name); p.each[c.name] = theirs; p.asks.push(w); }
        if (c.left > theirs) { P.cobi.n++; P.cobi.courses += c.left - theirs; }
      });
    return P.cobi.courses + P.college.courses === left ? [P.cobi, P.college].filter(function (p) { return p.n > 0; }) : null;
  }
  function waitsOnWho(it) {
    if (awaitingSam(it)) return "person";
    if (it.who) return it.who;
    var p = it.parts || partsOf(it), key = p.every(function (x) { return x.courses != null; }) ? "courses" : "n";
    return p.slice().sort(function (a, b) { return (b[key] || 0) - (a[key] || 0); })[0].who;
  }
  /* A job Sam has ruled whose work waits on a pull request (S777, his team's request of 2026-12-07): an entry in
     kb/reference/rulings_waiting.json with field "job_ruling" and item_key "JOB:<job>|<what he ruled>" (topfix: the lever
     key; programs: "<round key>|<item>"; signin: the college's name; nosubj: the filing, with its "titles"). These
     entries file no kb_curation row, so they stay "waiting" by design and their applies_in names the pull request, branch
     or hunt row. The job's x counts what has no entry, so it leaves his list once every current item is ruled and returns
     when a new lever, round, college or title lacks one.
     A ruling stays (Sam, 2026-12-31: "A ruling Sam already made must stay ruled when its hunt row closes, and an item comes
     back to Sam only with a new question"). An entry is read by its own key and by its question, a stored word
     (the entry's own "question", or its job's in JOB_QUESTION), never by the wording a build prints and never by whether the entry
     has ended. A new question is filed in the same file under "questions" ({ item_key, question, asked_on, words }): from
     then the item carries that question, no earlier answer covers it, and it returns to his list until one is filed. */
  var JOB_RULING = "job_ruling";
  var JOB_QUESTION = { cor: "ask_for_outlines", signin: "ask_for_access", topfix: "run_fix", programs: "round_item", nosubj: "credential_subject",
    terms: "hand_over_term_files", remint: "remint_go" };
  function questionOf(job, e) { return String((e && e.question) || JOB_QUESTION[job] || job); }
  /* The newest question filed for an item since its last answer's, or null when it carries its job's own. */
  function newQuestion(job, item) {
    var key = "JOB:" + job + "|" + item;
    return (RULED.asked || []).filter(function (q) { return q.item_key === key; }).sort(function (a, b) { return String(b.asked_on || "").localeCompare(String(a.asked_on || "")); })[0] || null;
  }
  function questionNow(job, item) { return questionOf(job, newQuestion(job, item)); }
  function jobRuling(job, item, question) {
    var key = "JOB:" + job + "|" + item, q = question || questionNow(job, item);
    return (RULED.list || []).filter(function (e) { return e.field === JOB_RULING && e.job === job && e.item_key === key && questionOf(job, e) === q; })[0] || null;
  }
  function jobRuled(job, item, question) { return !!jobRuling(job, item, question); }
  function askedAgain(job, item) { return !!newQuestion(job, item) && !jobRuled(job, item); }
  /* Where an ended entry's work landed (S778, #4309 section 2): scripts/close_job_rulings.py sets done_at and done_in
     on main once every reference in applies_in is done (a merged pull request, a gone branch, a closed hunt row). */
  function doneIn(e) {
    var d = e && e.done_in;
    return [].concat(d || "its pull request").map(plainWork).join(", ");
  }
  /* A hunt goes by an internal name (hunt-programs-a2) and key. On a page it reads as COBI's hunt; its recheck date shows with the job. */
  function plainWork(w) { w = String(w).replace(/\s*\(hunt key [^)]*\)/g, ""); return /^hunt[- ]/.test(w) ? "COBI's hunt" : w; }
  /* "waiting on #4115, #4120": what the ruled entries wait on, in the order first named; an ended entry reads
     "done in #4307" instead, and still counts as ruled. */
  function waitsOnOf(entries) {
    var wait = [], done = [];
    (entries || []).forEach(function (e) {
      if (!e) return;
      if (e.done_at) { var d = doneIn(e); if (done.indexOf(d) < 0) done.push(d); }
      else if (e.applies_in && wait.indexOf(plainWork(e.applies_in)) < 0) wait.push(plainWork(e.applies_in));
    });
    var out = [];
    if (wait.length) out.push("waiting on " + wait.join(", "));
    if (done.length) out.push("done in " + done.join(", "));
    return out.length ? out.join("; ") : "waiting on a pull request";
  }
  function waitsOn(job, items) { return waitsOnOf(items.map(function (k) { return jobRuling(job, k); })); }
  /* The Programs job's current round of rulings: program-requirements.json "round" ({key, items}), written by the
     Programs lane; null when the file names none, and the job then stays on Sam's list. */
  function programsRound(PR) {
    var r = PR && PR.round;
    if (!r || !r.key || !Array.isArray(r.items) || !r.items.length) return null;
    return { key: String(r.key), items: r.items.map(String) };
  }
  /* ── Settled and parked (Sam, 2026-12-12, S802): a lightning round shows only what genuinely awaits his ruling. An item
     already loaded, queued on COBI to load, covered by a standing ruling (the eLumen delegate ruling) or parked on an
     outside request or COBI's hunt leaves its job's count and is listed under Settled and parked, grouped by card and
     reason, with its view one press away. Each group: { k, status (settled · cobi · ruled · outside), reason, n, names,
     to }. Everything here is computed from the files and live rulings on each load, so an item moves the moment it
     loads or is ruled. First proof: the stuck job. */
  /* The request a person sent a college (an entry's own "request": export or access), whether or not the entry has ended:
     on Dec 19, 2026 a rebuild wrote Pasadena City College's hunt row under another kind, the missing key read as "closed",
     its two requests ended with no reply, and the college came back as a question already answered. A college leaves once
     its outlines load. */
  function askedOf(job, name, question) { var e = jobRuling(job, name, question); return e && requestIn(e) ? e : null; }
  /* An outline entry filed before "request" was a field names the export in its own what. */
  function requestIn(e) { return e.request || (e.job === "cor" && /\bexport\b/i.test(String(e.what || "")) ? "export" : ""); }
  /* Either request answers "how do we get this college's outlines": the reply is the college's. A new question filed for
     the college ends that. */
  function collegeAsked(name) { return askedOf("cor", name) || (newQuestion("cor", name) ? null : askedOf("signin", name)); }
  /* The requests on record to one college, with their dates: access to its system, and an export of its outlines. */
  function requestsOf(name) {
    var a = askedOf("signin", name, JOB_QUESTION.signin), x = askedOf("cor", name, JOB_QUESTION.cor), out = { name: name };
    if (a) out.access = a.date;
    if (x) out.export = x.date;
    return out;
  }
  var STUCK_PARK = {
    loaded: { status: "settled", reason: "Loaded since the live count; the next count takes each off" },
    load: { status: "cobi", reason: "A read is on file; queued on COBI to load" },
    elumen: { status: "ruled", reason: "Covered by your eLumen delegate ruling; COBI reads as your delegate" },
    export: { status: "outside", reason: "Requests sent" },
    hunt: { status: "cobi", reason: "COBI keeps hunting, by your ruling" },
    yours: { status: "outside", reason: "You are already on these with the college" },
    ruled: { status: "ruled", reason: "Covered by your ruling" }
  };
  var STUCK_ORDER = ["loaded", "load", "elumen", "export", "hunt", "yours", "ruled"];
  function stuckKind(c) {
    if (c.why_kind === "loaded_since_count") return "loaded";
    if (c.why_kind === "read_filed" || c.why_kind === "read_on_branch") return "load";
    if (askedAgain("cor", c.name)) return "";
    if (/^elumen/.test(c.group || "")) return "elumen";
    if (collegeAsked(c.name)) return "export";
    var by = corLatest(), r = by[c.bslug] || by["name:" + normName(c.name)];
    if (r && r.e.ruling === "keep_hunting") return "hunt";
    if (c.group === "sam") return "yours";
    return jobRuled("cor", c.name) ? "ruled" : "";
  }
  function stuckSplit(list) {
    var active = [], by = {};
    (list || []).forEach(function (c) {
      var k = stuckKind(c);
      if (!k) { active.push(c); return; }
      (by[k] = by[k] || []).push(c.name);
    });
    var parked = STUCK_ORDER.filter(function (k) { return by[k]; }).map(function (k) {
      return { k: k, status: STUCK_PARK[k].status, reason: STUCK_PARK[k].reason, n: by[k].length, names: by[k], asks: k === "export" ? by[k].map(requestsOf) : undefined, to: "#commons/bar/outlines" };
    });
    return { active: active, parked: parked };
  }
  /* A job with no groups of its own whose count runs past what awaits Sam (n above x and z) parks the rest in one group,
     in its own COBI line's words, so every card's settled items list the same way. */
  function parkedOf(it) {
    if (it.parked) return it.parked;
    if (it.park === false || it.x == null || !(it.n > 0)) return [];
    var left = it.n - it.x - (it.z || 0);
    /* The COBI line opens with the job's own count, which the parked line already gives: keep what follows it. */
    var why = String(it.cobiLine || ""), semi = why.indexOf("; ");
    why = semi > 0 && /^[\d,]/.test(why) ? why.slice(semi + 2) : why;
    return left > 0 ? [{ k: "ruled", status: "ruled", reason: cap(why || "ruled; the work left is COBI's"), n: left, to: it.to }] : [];
  }
  /* Sam's list (numbered) and COBI's section, each in the list's order; the full open-job list stays for the card marks. */
  function splitJobs(items) {
    var out = { sam: [], cobi: [] };
    (items || []).forEach(function (it) { (it.cobi ? out.cobi : out.sam).push(it); });
    return out;
  }
  /* Disciplines to confirm (Sam, 2026-12-16: "Commons sidebar is missing the biggest score blocker before remint ... no
     priority item asks Sam for it, because the 'Discipline in doubt' job only fires off kb/ccr_doubt.json, which is
     empty"). The cards carrying the auditor's seed-untouched tag, by the common subject each carries, batch 1 of the
     content remint first: kb/status/commons.json course facts to_confirm (kb/_disciplines_to_confirm.py). A status file
     built before that block reads the tag's count alone, so the job never waits on a rebuild; null when neither is read.
     rulings: the subject rulings made whose statewide filing COBI owes (KIN to KINE and ART to ARTS, ruled 2026-12-16; CHICANO to
     ETHN, ruled 2026-12-15), each with its recheck date and the cards and held remint groups under it. */
  var CONFIRM_TO = "#coci-lookup/list/seedless";
  function confirmOf(course) {
    var T = course && course.to_confirm, tag = ((course && course.tags) || {}).seed_untouched_discipline;
    var n = T && typeof T.cards === "number" ? T.cards : typeof tag === "number" ? tag : null;
    if (n == null) return null;
    var by = T && Array.isArray(T.by_discipline) ? T.by_discipline.filter(function (r) { return r && r.cards > 0; }) : [];
    /* Batch 1 first, then the larger common subject: the builder's order, kept here so a hand-edited file cannot unrank it. */
    by = by.slice().sort(function (a, b) { return (b.batch1 || 0) - (a.batch1 || 0) || b.cards - a.cards || String(a.discipline || "").localeCompare(String(b.discipline || "")); });
    return { n: n, by: by, subjects: T && typeof T.disciplines === "number" ? T.disciplines : by.length || null,
      batch1: T && typeof T.batch1 === "number" ? T.batch1 : null, lifts: T && typeof T.lifts_to_ready === "number" ? T.lifts_to_ready : null,
      pending: T && typeof T.pending === "number" ? T.pending : null, batchSource: T && T.batch_source || null, cap: course.cap == null ? null : course.cap,
      rulings: T && Array.isArray(T.filings_owed) ? T.filings_owed.filter(function (r) { return r && r.local_code && !r.settled; }) : [],
      held: T && typeof T.remint_held === "number" ? T.remint_held : null };
  }
  /* A common subject, labeled, its code and title together (Sam, 2026-11-24); a local subject code, labeled. */
  function commonSubj(code, title) { return "common subject " + [code, title].filter(Boolean).join(" "); }
  /* The soonest recheck date among the filings owed, or null. */
  function owedCheck(rulings) { return (rulings || []).map(function (r) { return r.recheck_on; }).filter(Boolean).sort()[0] || null; }
  function rulingWords(r) { return "local subject " + r.local_code + " to " + commonSubj(r.common_code, r.common_subject); }
  /* The cards still to confirm, less each a person ruled on: a ruling to keep, split or cross-list a course answers the same
     question, its common subject (Sam, 2026-12-31: "an item comes back to Sam only with a new question"). The builder of the
     list drops them too (kb/_disciplines_to_confirm.py); this covers a list built before the ruling. */
  function confirmOpen(TC, settled) {
    if (!TC || !TC.by.length || !TC.by.every(function (r) { return typeof r.courses === "string"; })) return TC;
    var gone = 0, ids = [], by = TC.by.map(function (r) {
      var L = r.courses.split(";").map(function (x) { return /^(.+):(\d{1,3})(w?)$/.exec(x); }).filter(Boolean), out = copyOf(r);
      var open = L.filter(function (m, i) { m.first = i < (r.batch1 || 0); return !settled(m[1]); });   /* batch 1 leads the string */
      gone += L.length - open.length; ids = ids.concat(open.map(function (m) { return m[1]; }));
      if (open.length === L.length) return r;
      out.cards = open.length; out.courses = open.map(function (m) { return m[0]; }).join(";"); out.first = open[0] ? open[0][1] : null;
      out.batch1 = open.filter(function (m) { return m.first; }).length; out.pending = open.filter(function (m) { return m[3]; }).length;
      return out;
    }).filter(function (r) { return r.cards > 0; });
    var T = copyOf(TC), sum = function (k) { return by.reduce(function (n, r) { return n + (r[k] || 0); }, 0); };
    T.ids = ids; T.ruled = gone;
    if (gone) { T.by = by; T.n = sum("cards"); T.subjects = by.length; T.lifts = null; T.pending = sum("pending"); if (T.batch1 != null) T.batch1 = sum("batch1"); }
    return T;
  }
  function jobItems(M, N, opts) {
    var items = [], JOB_RECHECK = jobRecheck(M), saved = (opts || {}).saved, MR0 = (M.misfileRulings || {}).by || {};
    /* A person's answer on a common course's subject: a ruling on file, or a save in the committed snapshot (opts.saved, the builder's). */
    function settled(mid) { return !!MR0[mid] || !!(saved && saved(mid)); }
    function add(o) { if (o) items.push(o); }
    function names(list) { return (list || []).map(function (c) { return typeof c === "string" ? c : c.name || c.college; }); }
    function outlineAt(O) { return [].concat.apply([], O.colleges.map(function (c) { return (c.still_taught || []).map(function (t) { return [c.college, t.course]; }); })); }
    var C = M.cdc, Cl = M.colleges || {}, P = M.programs || {}, LT = M.localTitles, B = M.building || {};
    var CV = M.coverage, CVs = CV && CV.split && CV.split.catalog && CV.split.outlines && CV.split.catalog.needed != null ? CV.split : null;
    /* What blocks the next wave. */
    var HC = M.heldCodes;
    var dn = HC ? (HC.decidable != null ? HC.decidable : HC.held) : 0, dk = HC ? (HC.decidableCodes != null ? HC.decidableCodes : HC.codes) : 0;
    if (dn > 0) add({ key: "held", wave: true, pillar: "Curate", n: dn, x: dn, covers: { codes: HC.at || [] }, awaits: { question: "local_code_subject", keys: (HC.at || []).map(function (a) { return a.join("|"); }) }, to: "#commons/subjects/held",
      metric: plural(dk, "local code", "local codes") + "; a decision frees " + plural(dn, "course", "courses") + " for an M-ID"
        + (HC.ruledCodes ? "; " + ruledTail(HC.ruledCodes, HC.ruledEntries) : ""),
      sub: "One save is for one local code at one college.",
      counted: "kb/status/held_subject_codes.json: the held courses less those held for a shell title = " + fmt(dn) + " under " + fmt(dk) + " codes (" + fmt(HC.held) + " held under " + fmt(HC.codes) + " codes in all)",
      first: HC.first ? "First row a decision frees: " + HC.first.code + " at " + HC.first.college + "." : "The first row on the view.",
      rule: "For each code: the common subject code to save at that college (one save releases its held courses with ordinary titles).",
      holds: (HC.shell ? "The " + fmt(HC.shell) + " courses with practicum, seminar, apprenticeship and like titles stay held whatever is decided. " : "") + "A statewide filing decides no M-ID." });
    var O = N.outline;
    if (O && O.courses > 0) add({ key: "hunt", wave: true, pillar: "Collect", n: O.courses, x: O.courses, to: "#collect/slos",
      covers: { courses: outlineAt(O) }, awaits: { question: "hand_over_outline", keys: outlineAt(O).map(function (a) { return a.join("|"); }) },
      metric: plural(O.courses, "course", "courses") + " at " + plural(O.colleges.length, "college", "colleges"),
      counted: "kb/status/commons_data.json blocked_hunt: the still-taught courses whose outline a person must find, less each course handed over since the build",
      first: O.colleges[0] ? O.colleges[0].college + ": " + O.colleges[0].still_taught.map(function (x) { return x.course; }).slice(0, 3).join(", ") + "." : "The first college on the view.",
      rule: "Per course: hand over the outline, a link to try, or the pasted data.",
      holds: "A hand-over our reader could not read, or one that met a bot check, stays on the list." });
    if (C && C.catalogs.stuck > 0) add({ key: "catalogs", wave: true, pillar: "Collect", n: C.catalogs.stuck, covers: { colleges: names(C.catalogs.stuckList) }, to: "#collect/catalogs_stuck",
      metric: plural(C.catalogs.stuck, "college", "colleges"),
      counted: "College Data Collection's Catalogs stuck filter (commons_data.js over kb/status/commons_data.json)",
      first: C.catalogs.stuckList[0] ? C.catalogs.stuckList[0].name + (C.catalogs.stuckList[0].fix ? " (" + C.catalogs.stuckList[0].fix + ")" : "") + "." : "The first college on the view.",
      rule: "Per college: hand over the catalog or its address.", holds: "Nothing goes to a college from COBI." });
    /* Collect. */
    var cor = Cl.cor;
    /* Sam's hunt-or-ask rulings (kb/reference/cor_source_rulings.json, corTally) annotate the metric and never lower n: a
       college still needs a source after he rules, and only a hand-over, a load or a move to source found clears it. */
    var corT = cor && cor.none > 0 ? corTally(cor.noneList) : null;
    if (cor && cor.none > 0) add({ key: "cor", pillar: "Collect", n: cor.none, covers: { colleges: names(cor.noneList) }, to: "#collect/outlines-blocked", name: "Course outlines (COR): no source found yet",
      metric: plural(cor.none, "college", "colleges") + ": " + [[Math.max(corT.wait.length, cor.none - corT.hunt - corT.ask - corT.exp.length), "await your ruling"], [corT.exp.length, "you asked for an export"],
        [corT.hunt, "you ruled COBI keeps hunting"], [corT.ask, "you'll ask"]].filter(function (x) { return x[0] > 0; }).map(function (x) { return fmt(x[0]) + " " + x[1]; }).join(", "),
      counted: "COR still needed, its No COR source found yet group (kb/status/commons_data.json cor_needed.groups, kb/_cor_still_needed.py), with the hunt-or-ask rulings in kb/reference/cor_source_rulings.json; one saved since (kb_curation field cor_source_ruling) is not in this count",
      first: corT.wait.length ? corT.wait[0] + (corT.wait.length > 1 ? ", then " + plural(corT.wait.length - 1, "more college", "more colleges") + " with no ruling yet." : ".")
        : cor.none - corT.hunt - corT.ask > 0 ? "The whole group; the view lists each college with its courses on programs active in COCI."
        : "No new card: every college here has your ruling, so the work is COBI's hunt or a hand-over.",
      rule: "Which colleges you will ask yourself, and which COBI should keep hunting.",
      holds: "Nothing goes to a college from COBI. A hand-over (file or link) on a college's row clears it.",
      x: Math.max(corT.wait.length, cor.none - corT.hunt - corT.ask - corT.exp.length), z: corT.ask,
      awaits: { question: JOB_QUESTION.cor, keys: corT.wait }, openNames: corT.wait,
      parked: [corT.hunt ? { k: "hunt", status: "cobi", reason: "COBI keeps hunting, by your ruling", n: corT.hunt, names: corT.hunts, to: "#collect/outlines-blocked" } : null,
        corT.exp.length ? { k: "export", status: "outside", reason: STUCK_PARK.export.reason, n: corT.exp.length, names: corT.exp, asks: corT.exp.map(requestsOf), to: "#collect/outlines-blocked" } : null].filter(Boolean),
      cobiLine: plural(cor.none, "college", "colleges") + ", all ruled; COBI keeps hunting" });
    /* #4478 (Sam, 2026-12-09, the catalog card's third question): every college with no course outlines loaded, each
       counted stuck when no read can run (commons_data.js outlineState: a queue verdict, or the nightly scheduler has
       no read to run there), with the reason in the scheduler's or the file's own words. */
    var noL = C && C.nothing ? C.nothing : null, noN = noL ? noL.length : C ? C.outlines.stuck : 0;
    var SP = noL ? stuckSplit(noL) : null;   /* the one split of who is outside: this job and the two outline jobs below read it */
    if (C && noN > 0) {
      var stuckL = C.outlines.stuckList, byFix = {};
      stuckL.forEach(function (c) { var k = c.fix || "no reason recorded"; byFix[k] = (byFix[k] || 0) + 1; });
      var fixes = Object.keys(byFix).sort(function (a, b) { return byFix[b] - byFix[a] || a.localeCompare(b); });
      var firstL = noL || stuckL, STUCK_IS = " with no SLOs and no objectives on any course on a program active in COCI";
      add({ key: "stuck", pillar: "Collect", n: noN, covers: { colleges: names(firstL) }, openNames: SP ? names(SP.active) : null, to: noL ? "#commons/bar/outlines" : "#collect/outlines_stuck", name: "Colleges with no course outlines loaded",
        metric: plural(noN, "college", "colleges") + STUCK_IS + (SP && SP.active.length ? "; " + fmt(SP.active.length) + (SP.active.length === 1 ? " awaits" : " await") + " your call" : "")
          + (stuckL.length ? "; " + fmt(stuckL.length) + " with no nightly read" + (fixes.length ? " (" + fixes.slice(0, 4).map(function (k) { return fmt(byFix[k]) + " " + k; }).join("; ") + (fixes.length > 4 ? "; " + fmt(fixes.length - 4) + " other reasons" : "") + ")" : "") : ""),
        /* The same words, one to a line, for AI Assist on the lists page (a reason list is an array). */
        metricLines: [plural(noN, "college", "colleges") + STUCK_IS].concat(SP && SP.active.length ? [fmt(SP.active.length) + (SP.active.length === 1 ? " awaits" : " await") + " your call"] : [],
          stuckL.length ? [fmt(stuckL.length) + " with no nightly read" + (fixes.length ? ":" : "")] : [],
          fixes.length ? [fixes.slice(0, 4).map(function (k) { return fmt(byFix[k]) + ": " + k; }).concat(fixes.length > 4 ? [fmt(fixes.length - 4) + " other reasons"] : [])] : []),
        counted: "College Data Collection's nothing-loaded list (kb/status/commons_data.json's live outcomes) and its Course outlines stuck filter (commons_data.js outlineState: nothing loaded, and a kb/course_outcomes/queue.json verdict or no read scripts/next_slo_colleges.py can run)",
        first: (SP ? SP.active : firstL).slice(0, 3).map(function (c) { return c.name + (SP && c.why ? " (" + c.why + ")" : ""); }).join(", ") + ((SP ? SP.active : firstL).length > 3 ? ", and " + fmt((SP ? SP.active : firstL).length - 3) + " more on the view." : "."),
        x: SP ? SP.active.length : undefined, awaits: { question: JOB_QUESTION.cor, keys: SP ? names(SP.active) : [] }, activeList: SP ? SP.active : null, parked: SP ? SP.parked : null,
        cobiLine: SP ? plural(noN, "college", "colleges") + ", none awaiting your call" : "",
        rule: "Per college: hand over a link or file, or say COBI may read as your delegate (your eLumen ruling covers eLumen colleges).",
        holds: "A college leaves once its outlines load." });
    }
    var HU = M.hunts;
    if (HU && HU.rows > 0) add({ key: "hunts", pillar: "Collect", n: HU.rows, frees: HU.frees, covers: { lacking: HU.at, items: HU.rows }, to: "#collect/hunts", recheck: HU.next || JOB_RECHECK,
      metric: plural(HU.rows, "source", "sources") + "; " + fmt(HU.due) + " due for a recheck" +
        (HU.due ? " (" + HU.dueBy + ")" : "") +
        /* The row's recheck is the one date on it (S770: the line said "now set for Dec 9" beside a Dec 4 recheck); the
           moved rows' own new dates stay on the view. */
        (HU.moved ? "; " + fmt(HU.moved) + " whose recheck passed with no outcome recorded, each with its cause and a new recheck date on the view (" + HU.movedBy + ")" : ""),
      /* The counts alone, one to a line, for AI Assist: the prompt and the view name every reason. */
      metricLines: [plural(HU.rows, "source", "sources"), fmt(HU.due) + " due for a recheck"].concat(HU.moved ? [plural(HU.moved, "recheck", "rechecks") + " passed with no outcome recorded"] : []),
      counted: "kb/status/collect_hunts.json (kb/_collect_hunts.py): one row per source COBI cannot read yet, each with its reason, the date found and a recheck date; the rows name " + plural(HU.frees, "course", "courses") + " in all, and a course two sources hold is named twice",
      first: HU.first ? HU.first.college + ": " + HU.first.reason + "." : "The first row on the view.",
      rule: "Per source: paste a URL, name a contact, say it needs a sign-in, or say there is no source.",
      holds: "A row leaves when a read succeeds or you resolve it. Nothing goes to a college from COBI." });
    /* The complete pathways job, named by its hunt row. A build reads its counts from the candidates file (opts.pathways); a page
       with no such read says the row's own count. */
    var PJ = (M.rowJobs || {}).pathways, PW = (opts || {}).pathways || null, STAGE = { high_school: "high school", adult_school: "adult school", certificate: "certificate", associate: "associate degree", bachelor: "bachelor's degree", career: "career" };
    if (PJ && (PW ? PW.left : PJ.frees.n) > 0) add({ key: "pathways", pillar: PJ.pillar, n: PW ? PW.left : PJ.frees.n, covers: PW ? { pathways: true } : null, park: false, to: "#cpl-pathways", name: PJ.title, owner: PJ.owner, recheck: PJ.recheck_on, x: 0,
      metric: PW ? fmt(PW.complete) + " of " + plural(PW.candidates, "candidate pathway", "candidate pathways") + (PW.complete === 1 ? " holds" : " hold") + " all six stages; " + fmt(PW.oneShort) + (PW.oneShort === 1 ? " is" : " are") + " one stage short" : plural(PJ.frees.n, "program", "programs") + " to make complete pathways",
      counted: "kb/reference/cpl_pathways_candidates.json: each candidate program and the programs that feed it, by the stages on file",
      first: PW ? PW.next.map(function (c) { return c.college + ", " + c.title + " (no " + c.lacks.map(function (k) { return STAGE[k] || k; }).join(", no ") + ")"; }).join("; ") + "." : "The first candidate in the file.",
      rule: "Nothing; the search is COBI's.", holds: "None." });
    /* The Programs card's own denominator (Sam's card goals, 2026-12-02): the target, the Active programs in current
       catalogs, leaving out those found only on the CO curriculum inventory. */
    /* #4478 (Sam, 2026-12-09): the four catalog-data fields still to collect, with the catalog vs outline split; its
       recheck is the earliest of the underlying Collect jobs, never the shared JOB_RECHECK. */
    if (CV && CV.needed != null && CV.collected != null && CV.needed > CV.collected) {
      var miss = CV.needed - CV.collected, fieldsLeft = COVERAGE_FIELDS.map(function (f) {
        var x = CV.fields[f[0]] || {}; return { key: f[0], name: f[1], of: x.needed || 0, done: x.collected || 0, left: Math.max(0, (x.needed || 0) - (x.collected || 0)) };
      }), catL = CVs ? Math.max(0, CVs.catalog.needed - CVs.catalog.collected) : fieldsLeft.slice(0, 2).reduce(function (s, x) { return s + x.left; }, 0),
        outL = CVs ? Math.max(0, CVs.outlines.needed - CVs.outlines.collected) : fieldsLeft.slice(2).reduce(function (s, x) { return s + x.left; }, 0);
      var und = items.filter(function (it) { return /^(programs|stuck|catalogs|cor|hunts|topfix)$/.test(it.key) && it.recheck; })
        .map(function (it) { return it.recheck; }).sort();
      /* One job per field (Sam, 2026-12-31: "Also rank work already under 'COBI is working on' (like objectives and SLOs)
         alongside the numbered jobs, so the biggest gaps can't hide there"). Pooled as one job of four fields, the
         31,286 courses with no objectives had no row of their own. Programs keeps its own job, below. */
      var FIELD_JOB = { objectives: ["Course objectives still to collect", "course outlines"], slos: ["Course SLOs still to collect", "course outlines"],
        plos: ["Program outcomes still to collect", "catalogs"] };
      var onCollege = outlineWaits(SP, M.huntsFile);
      fieldsLeft.forEach(function (f) {
        var J = FIELD_JOB[f.key], byCourse = J && J[1] === "course outlines";
        if (!J || !(f.left > 0)) return;
        add({ key: f.key, pillar: "Collect", n: f.left, park: false, to: "#commons/bar/catalogs", name: J[0],
          covers: byCourse ? { direct: f.left } : { noOutcomes: true, items: f.left }, split: byCourse ? outlineSplit(CV.rows, f.key, f.left, onCollege) : null,
          metric: fmt(f.done) + " of " + fmt(f.of) + (byCourse ? " courses on programs active in COCI" : " programs") + " done, read from " + J[1],
          counted: "kb/status/commons_data.json catalog_coverage (kb/_catalog_coverage.py), every item statewide"
            + (byCourse ? "; a college holds its own share while a request to it is unanswered or its row in kb/status/collect_hunts.json names the field in awaits_college"
              : "; programs set aside, college to confirm, are left out (ruling, 2026-12-09)"),
          first: "The field's list on the Collect view, weakest college first.",
          rule: "Nothing; the read is COBI's.", holds: "A paid extract waits on your go.",
          recheck: und[0] || JOB_RECHECK, x: 0, cobiLine: fmt(f.left) + (byCourse ? " courses" : " programs") + " still to collect" });
      });
    }
    var PO = P.round ? P.round.items.map(function (k) { return P.round.key + "|" + k; }).filter(function (k) { return !jobRuled("programs", k); }) : [];
    if (P.left > 0) add({ key: "programs", pillar: "Collect", n: P.left, covers: { programsLeft: true }, to: "#program-requirements/list", name: "Offered programs not collected yet",
      metric: fmt(P.left) + " of " + fmt(P.target) + " " + CL().of("offered", "programs") + "; " + notInCatalogWords(P),
      counted: "kb/status/program-requirements.json through commons_program_records.js; " + fmt(P.complete + (P.gapsNoted || 0)) + " of " + fmt(P.target) + " offered programs collected (complete, or with a gap noted); the " + fmt(P.notInCatalog || 0) + " flagged not in catalog (set aside, college to confirm)" + duplicateMinus(P) + " are left out (rulings, 2026-12-15 and 2026-12-09)",
      first: "The whole list; rank by the M-ID cards each unblocks (your Nov 20 work order).",
      rule: "Mostly machine work. You rule only on pins and paid extracts.", holds: "A paid extract waits on your go.",
      x: P.round ? PO.length : undefined, awaits: { question: JOB_QUESTION.programs, keys: PO },
      cobiLine: P.round ? fmt(P.left) + " of " + fmt(P.target) + " offered programs; you ruled the " + P.round.key + " round, " + waitsOn("programs", P.round.items.map(function (k) { return P.round.key + "|" + k; })) : "" });
    if (C && C.top && C.top.n > 0) add({ key: "topfix", pillar: "Collect", n: C.top.n, covers: { lever: C.top.key }, to: "#collect/fix_" + C.top.key, name: "Catalog reader: colleges the top fix reaches",
      metric: plural(C.top.n, "college", "colleges"),
      counted: "College Data Collection's lever filter (commons_data.js over kb/status/commons_data.json)",
      first: "The fix: " + C.top.what + ".", rule: "Go or no-go on the next reader fix run" + (C.top.paid ? " and its spend." : "."),
      holds: C.top.paid ? "A paid run waits on your go." : "This fix is free: a reader change, with nothing to spend.",
      x: jobRuled("topfix", C.top.key) ? 0 : C.top.n, awaits: { question: JOB_QUESTION.topfix, keys: jobRuled("topfix", C.top.key) ? [] : [C.top.key] },
      cobiLine: plural(C.top.n, "college", "colleges") + "; you ruled this fix, " + waitsOn("topfix", [C.top.key]) });
    var TR = jobRuling("terms", "handed_over");   /* he handed the files over: reading them is COBI's */
    if (N.term.wanted.length) add({ key: "terms", pillar: "Collect", n: N.term.wanted.length, x: TR ? 0 : N.term.wanted.length, on: { id: "courses-data", ref: "terms" }, owner: TR ? "COBI" : null, name: "Term reports: " + N.term.wanted.join(", "),
      metric: TR ? "Term files handed over " + longDay(TR.date) + ", not read yet" : plural(N.term.wanted.length, "term", "terms") + " wanted",
      counted: "the terms the set-aside for courses a college no longer offers compares, newest first, less one for each term report handed over",
      awaits: { question: JOB_QUESTION.terms, keys: TR ? [] : N.term.wanted }, park: TR ? false : undefined,
      first: N.term.wanted[0] + ".", rule: TR ? "Nothing; COBI reads the files." : "Nothing; the job is a hand-over of each term's course file.", holds: "None." });
    /* Curate, in Sam's Nov 20 order. */
    /* A code COBI gave a title is answered (his standing ruling, 2026-12-03, 12:36 PM PT: "give any code without a printed
       heading a generated title on the fly, chipped generated, so those codes never reach the to-check queue"). */
    var untold = LT ? Math.max(0, LT.untitled - (LT.generated || 0)) : 0, UT = LT && LT.at && LT.at.length === untold ? LT.at.map(function (a) { return a.slice(0, 2); }) : null;
    /* Why each has none: from the codes themselves, since the file's totals count the ones with a generated title too. */
    function untoldBy(state, total) { return UT ? LT.at.filter(function (a) { return a[2] === state; }).length : LT.generated ? 0 : total; }
    if (untold > 0) add({ key: "titles", pillar: "Curate", n: untold, x: untold, covers: UT ? { codes: UT } : null,
      awaits: { question: "local_code_title", keys: (UT || []).map(function (a) { return a.join("|"); }) }, to: "#commons/subjects/disagree",
      metric: plural(untold, "code", "codes") + " with no title" + (function (why) { return why.length ? " (" + why.join(", ") + ")" : ""; })([[untoldBy("not_in_catalog", LT.notInCatalog), "not in catalog"], [untoldBy("not_read", LT.notRead), "not read yet"],
        [untoldBy("blocked", LT.blocked), "blocked"]].filter(function (w) { return w[0] > 0; }).map(function (w) { return fmt(w[0]) + " " + w[1]; })),
      counted: "kb/status/local_subject_titles.json; a decision saved since is not in this count; the round is at #commons/lists/subjects/job/codes",
      first: "The first row on the view.", rule: "Per code: the local title from the college's own source, or not in catalog; the common subject code; or Not a subject.",
      holds: "Never fill a title from the M-ID or a course title." });
    /* The live overlay (S770): until main's rebuild takes the ruled cards off kb/ccr_doubt.json, a row whose cards were
       all ruled live stays and reads "0 cards to rule on" with Sam's acts, as the doubt page reads "0 wait, 14 ruled".
       Until the live read answers (or when it fails), the file's count names the file's build day. */
    var DL = M.doubtFile && M.doubtFile.length === M.doubtN ? M.doubtFile : null, DO = DL ? DL.filter(function (id) { return !settled(id); }) : M.doubtFile || [];
    var doubtN = DL ? DO.length : M.doubtN;
    if (doubtN > 0) add({ key: "doubt", pillar: "Curate", n: doubtN, covers: { mids: DO }, awaits: { question: "common_subject", keys: DO }, to: "#coci-lookup/list/doubt",
      metric: plural(doubtN, "card", "cards") + " to rule on" + doubtAsOf(M),
      counted: "kb/ccr_doubt.json; a ruling saved since is not in this count",
      first: DO[0] ? "Card " + DO[0] + "." : "The first card on the view.",
      rule: "Per card: keep, move to another common subject, or not sure, with a reason.", holds: "A ruling never changes a college's local subject code.",
      x: doubtN, cobiLine: "every card ruled; the doubt list's next build takes them off" });
    /* Disciplines to confirm, and the subject rulings that hold some of them (Sam, 2026-12-16). */
    var TC = confirmOpen(M.toConfirm, settled);
    if (TC && TC.n > 0) {
      var t0 = TC.by[0], batchDone = TC.batch1 === 0;   /* batch 1 confirmed in full: none of it is left to list first */
      add({ key: "confirm", pillar: "Curate", n: TC.n, x: TC.n, covers: TC.ids ? { mids: TC.ids } : null, awaits: { question: "common_subject", keys: TC.ids || [] }, to: CONFIRM_TO,
        metric: plural(TC.n, "card", "cards") + " to confirm" + (TC.subjects ? " under " + plural(TC.subjects, "common subject", "common subjects") : "")
          + (TC.batch1 == null ? "" : batchDone ? "; none left in batch 1 of the content remint" : "; " + fmt(TC.batch1) + " in batch 1 of the content remint, listed first")
          + (TC.lifts != null ? "; a confirm brings " + fmt(TC.lifts) + " to ready" : "")
          + (TC.pending ? "; " + fmt(TC.pending) + " wait on a statewide subject filing COBI owes" + (owedCheck(TC.rulings) ? ", recheck " + owedCheck(TC.rulings) : "") : ""),
        sub: "One confirm is for one common subject: you see its cards and their count first. "
          + (batchDone ? "An all cards confirm earns partial credit." : "A batch 1 confirm counts in full; an all cards confirm earns partial credit."),
        counted: "kb/status/commons.json course facts to_confirm (kb/_disciplines_to_confirm.py): the counted cards carrying the automatic check's seed-untouched tag in kb/row_audit/latest.json"
          + (TC.batch1 != null ? ", batch 1 from " + (TC.batchSource || "the content remint's batch list") : "; batch 1 is ranked first once the content remint's batch list is on file"),
        first: t0 ? cap(commonSubj(t0.code, t0.discipline)) + ": " + plural(t0.cards, "card", "cards") + (t0.batch1 ? ", " + fmt(t0.batch1) + " in batch 1" : "") + (t0.first ? "; first card " + t0.first : "") + "."
          : "The first common subject on the view.",
        rule: "Per common subject: confirm it for its cards, or open a card and set another.",
        holds: "A card a person already saved keeps that save. A card waiting on a statewide subject filing is left out until COBI files it. TOP never decides a common subject." });
    }
    if (TC && TC.rulings.length) {
      /* Ruled, statewide filing owed (COBIx's review of #4923): Sam ruled yes on both codes on 2026-12-16, so nothing
         here awaits a person (x: 0). The job is COBI's, with the soonest recheck. A statewide filing answers for credit
         courses alone (kb/subject_decisions.py resolve), so its size is theirs. */
      var RL = TC.rulings, heldBy = RL.every(function (r) { return typeof r.remint_held === "number"; }) && TC.held != null
        ? RL.reduce(function (s, r) { return s + r.remint_held; }, 0) : null;
      add({ key: "subjrule", pillar: "Curate", n: RL.length, covers: { letters: RL.map(function (r) { return r.local_code; }), band: "credit" }, to: "#commons/subjects/statewide", x: 0, owner: "COBI", recheck: owedCheck(RL) || JOB_RECHECK,
        name: "Subject rulings made, statewide filing owed: " + RL.map(function (r) { return r.local_code + " to " + r.common_code; }).join(", "),
        /* The cards holding a course under each code. */
        frees: RL.reduce(function (s, r) { return s + (r.cards || 0); }, 0),
        metric: plural(RL.length, "ruling", "rulings") + " made, statewide filing owed by COBI: " + RL.map(function (r) {
          return rulingWords(r) + " (ruled" + (r.ruled_on ? " " + r.ruled_on : "") + "; " + (typeof r.remint_held === "number" ? plural(r.remint_held, "held remint group", "held remint groups") + ", " : "")
            + plural(r.cards || 0, "card holds", "cards hold") + " a course under it)"; }).join("; ")
          + (heldBy != null ? "; together " + fmt(heldBy) + " of the " + fmt(TC.held) + " remint groups held for a subject filing" : ""),
        counted: "kb/reference/subject_filings_owed.json, less each local subject code with a statewide filing in kb/status/subject_decisions.json; the cards from today's Courses List"
          + (heldBy != null ? ", the held remint groups from the content remint's plan" : ""),
        first: cap(rulingWords(RL[0])) + ".",
        rule: "Per local subject code: file the common subject the ruling names, statewide.",
        holds: "A filing never changes a college's local subject code. Until a filing is saved, its cards stay out of the confirm by common subject action and its remint groups stay held." });
    }
    var L = M.heldLive, open = L ? L.open : (M.held && M.held.n) || 0;
    if (open > 0) add({ key: "exhibit", pillar: "Curate", n: open, x: open, covers: { heldExhibits: true }, awaits: { question: "unified_title", keys: [] }, to: HELD_AT,
      metric: plural(open, "title", "titles") + " to name",
      counted: "kb/exhibits_review.json's held titles; one saved since is not in this count",
      first: L && L.first ? "“" + L.first + "”." : "The first title on the view.", rule: "The unified title for each held exhibit title.",
      holds: "A title in conflict with the reference waits in its own list." });
    var LC = M.codes;
    if (LC && LC.n > 0) add({ key: "codes", pillar: "Curate", n: LC.n, x: LC.n, covers: { codes: LC.at || [], band: "credit" }, awaits: { question: "local_code_subject", keys: (LC.at || []).map(function (a) { return a.join("|"); }) }, to: "#commons/lists/subjects/job/codes", frees: LC.courses,
      metric: plural(LC.n, "local code", "local codes") + " at " + plural(LC.pairs, "college listing", "college listings")
        + (LC.sure ? "; COBI is 90 or more sure of " + fmt(LC.sure) + ", listed first" : ""),
      sub: "One answer is for one local code and the name the catalog prints for it, at every college that prints it that way.",
      counted: "kb/status/local_subject_titles.json: the credit codes with no common subject, or one below 90 that no person gave; a code marked as no subject is left out; they hold " + plural(LC.courses, "credit course", "credit courses") + ", on a program active in COCI or not",
      first: LC.first, rule: "The common subject for each local subject code.",
      holds: "A college that saved its own answer keeps it. TOP never decides a common subject." });
    var LN = LC && LC.names;
    if (LN && LN.n > 0) add({ key: "codenames", pillar: "Curate", n: LN.n, x: LN.n, covers: { codes: LN.at || [], band: "credit" }, awaits: { question: "local_code_subject", keys: (LN.at || []).map(function (a) { return a.join("|"); }) }, to: "#commons/lists/subjects/job/codenames", frees: LN.courses,
      metric: plural(LN.n, "local code", "local codes") + " at " + plural(LN.pairs, "college listing", "college listings")
        + (LN.sure ? "; COBI is 90 or more sure of " + fmt(LN.sure) + ", listed first" : ""),
      sub: "One statewide answer covers every college that uses the same letters. At these colleges the catalog prints a name that most colleges file under another common subject.",
      counted: "kb/status/local_subject_titles.json: the credit codes under the statewide answer whose printed name at least 3 colleges, and 3 times as many as here, file under one other common subject; they hold " + plural(LN.courses, "credit course", "credit courses") + ", on a program active in COCI or not",
      first: LN.first, rule: "The common subject for each of these codes: where its name points, or where it sits now.",
      holds: "A college that saved its own answer keeps it. TOP never decides a common subject." });
    var NS = nosubjFigures(M);
    if (NS.n > 0) add({ key: "nosubj", pillar: "Curate", n: NS.n, covers: { credentials: M.nosubj && M.nosubj.titles || [] }, awaits: { question: JOB_QUESTION.nosubj, keys: NS.unruled }, to: "#commons/lists/exhibits/job/nosubj",
      metric: nosubjMetric(NS),
      counted: "kb/status/commons.json's no-subject count (kb/exhibit_subject_out/worklist.json)" + (M.nosubj ? ", with your rulings in kb/reference/nosubj_subject_rulings.json; a ruling saved since is not in this count" : ""),
      first: NS.x == null ? "The whole filter." : NS.x > 0 ? (NS.unruled.length ? NS.unruled.slice(0, 3).map(function (t) { return "“" + t + "”"; }).join("; ") + "." : "The whole filter.")
        : "No new card: every credential left has your ruling; the work is a load or a worklist rebuild.",
      rule: "The subject code per credential, after the nightly fill takes what courses and issuer families settle.",
      holds: "Comes after subject codes and local titles in your Nov 20 curation order.",
      x: NS.x == null ? NS.n : NS.x, cobiLine: plural(NS.n, "credential", "credentials") + ", all ruled; the work is a load" + (NS.f ? ", " + waitsOnOf(NS.filings) : "") });
    var skillsLeft = B.industry != null && B.skillsCreds != null ? B.industry - B.skillsCreds : null;
    /* Issuer skills are collection work, and the Credentials bot's (Sam, 2026-12-16: the pillar is Collect, the owner
       the Credentials bot). */
    if (skillsLeft > 0) add({ key: "skills", pillar: "Collect", n: skillsLeft, covers: { noSkills: true }, to: "#commons/card/credentials", name: "Industry credentials with no issuer-published skills",
      metric: plural(skillsLeft, "credential", "credentials"),
      counted: "kb/reference/industry_credential_skills.json and library/adopt/credential_skills.json, via kb/status/commons.json (" + fmt(B.skillsCreds) + " of " + fmt(B.industry) + " with skills)",
      first: "The whole set.", rule: "Little to rule on; this is collection work for issuer skills.", holds: "A skill is read from its issuer's own page. Faculty verify how it aligns with course outcomes." });
    /* The C-ID/CCN pattern folds (Sam, 2026-12-02 3:35 PM PT; kb/reference/cid_pattern_folds.json): an M-ID the folds
       left with no member is retired by a person, never deleted; a strong or likely fold a person flagged waits for a
       look. A fold is not a C-ID approval. */
    var FO = M.folds;
    /* A ruled M-ID leaves the count (foldretireSplit); the job stays at 0 with Sam's acts until the fold file is rebuilt. */
    var FR = FO && FO.emptied.length ? foldretireSplit(FO, M.foldretire || null) : null;
    if (FR) add({ key: "foldretire", pillar: "Curate", n: FR.open.length, x: FR.open.length, covers: { mids: FR.open.map(function (x) { return x.mid; }), zeroIsKnown: true }, awaits: { question: "retire", keys: FR.open.map(function (x) { return x.mid; }) }, to: "#coci-lookup/courses",
      name: "M-IDs the C-ID pattern folds emptied",
      metric: plural(FR.open.length, "M-ID", "M-IDs") + " with no member left, to retire"
        + (FR.ruled.length ? "; acted on " + fmt(FR.ruled.length) + " more: " + capNames(FR.ruled.map(function (x) { return x.mid + " " + actDay(x.r.date || x.r.at); })) : ""),
      counted: "kb/reference/cid_pattern_folds.json emptied_mids (kb/_build_cid_pattern_folds.py over unified_courses_members.js as of " + (FO.asOf || "its build") + "): " + fmt(FO.folded) + " courses folded from " + fmt(FO.shrunk) + " M-IDs; less each M-ID ruled in kb/reference/foldretire_rulings.json; a ruling saved since is not in this count",
      first: FR.open.length ? FR.open.slice(0, 3).map(function (x) { return x.mid + " " + x.title; }).join("; ") + "."
        : "No M-ID left to rule on; the fold file's next build takes the ruled ones off.",
      rule: "Per M-ID: retire it, or say why it stays. Each of its courses now sits in a C-ID group as pattern-folded, not C-ID approved.",
      holds: "Nothing is deleted. A retirement goes through the re-mint playbook." });
    /* A ruled course leaves the count (foldlookSplit); the job stays at 0 with Sam's acts until the fold file is rebuilt. */
    var FL = FO && FO.flagged.length ? foldlookSplit(FO, M.foldlook || null) : null;
    if (FL) add({ key: "foldlook", pillar: "Curate", n: FL.open.length, x: FL.open.length, covers: { courses: FL.open.map(function (x) { return [x.college, x.course]; }) }, awaits: { question: "fold_or_keep", keys: FL.open.map(function (x) { return x.college + "|" + x.course; }) }, to: "#coci-lookup/courses",
      name: "C-ID pattern folds a person flagged",
      metric: plural(FL.open.length, "course", "courses") + " to fold or keep"
        + (FL.ruled.length ? "; acted on " + fmt(FL.ruled.length) + " more: " + capNames(FL.ruled.map(function (x) { return x.row.college + " " + x.row.course + " " + actDay(x.r.date || x.r.at); })) : ""),
      counted: "kb/reference/cid_pattern_folds.json flagged_for_review: strong or likely folds with a person flag; none is folded; less each course ruled in kb/reference/foldlook_rulings.json; a ruling saved since is not in this count",
      first: FL.open.length ? foldlookFirst(FO, FL.open).map(foldlookLine).join("; ") + "."
        : "No course left to rule on; the fold file's next build takes the ruled ones off.",
      rule: "Per course: fold it into the C-ID group, or keep it in its M-ID.",
      holds: "A With Support course stays separate from the base C-ID group." });
    /* The common courses held on Dec 22 that may sit under the wrong common subject (COBIx's placement, #3055). A ruled
       course leaves the count; with none left the job is COBI's, since only the re-mint remains. */
    var MF = M.misfile && M.misfile.rows.length ? misfileSplit(M.misfile, M.misfileRulings || null) : null;
    if (MF) add({ key: "misfile", pillar: "Curate", n: MF.open.length || MF.ruled.length, covers: { mids: MF.open.length ? MF.open.map(function (x) { return x.mid; }) : MF.ruled.map(function (x) { return x.row.mid; }) }, to: "#coci-lookup/courses",
      name: "Common courses that may be under the wrong common subject",
      metric: MF.open.length ? plural(MF.open.length, "course", "courses") + " to rule on: " + misfileGroups(MF.open)
          + (MF.ruled.length ? "; acted on " + fmt(MF.ruled.length) + " more: " + capNames(MF.ruled.map(function (x) { return x.row.mid + " " + actDay(x.r.date || x.r.at); })) : "")
        : plural(MF.ruled.length, "course", "courses") + " ruled, waiting for the next re-mint",
      counted: "kb/reference/misfile_held.json (kb/_build_misfile_held.py), less each course ruled in kb/reference/misfile_rulings.json; a ruling saved since is not in this count",
      first: MF.open.length ? MF.open.slice(0, 3).map(misfileLine).join("; ") + "." : "No course left to rule on; the next re-mint takes the ruled ones off.",
      rule: "Per course: move it to the subject named, split it, keep it where it is, or keep it and also list it under a second subject.",
      holds: "A ruling is saved for the next re-mint, which runs under the re-mint playbook. Nothing moves before it.",
      round: MISFILE_ROUND, x: MF.open.length, awaits: { question: "common_subject", keys: MF.open.map(function (x) { return x.mid; }) },
      cobiLine: "every course ruled; the next re-mint moves them" });
    /* A fold whose course is no longer under its M-ID is not applied, and it is said here, never skipped in silence
       (COBIx's review of #4101): kb/_mid_readiness.py writes the count and up to 3 examples from load_members. */
    var FN = M.foldsNotApplied;
    if (FN && FN.n > 0) add({ key: "foldstale", pillar: "Curate", n: FN.n,
      covers: (FN.examples || []).length === FN.n ? { courses: FN.examples.map(function (x) { return [x.college, x.course]; }) } : null, to: "#coci-lookup/courses",
      name: "C-ID pattern folds not applied", owner: "COBI",
      metric: plural(FN.n, "fold", "folds") + " whose course left its M-ID",
      counted: "kb/status/mid_readiness.json folds_not_applied (kb/_mid_outcomes_compare.py load_members over kb/reference/cid_pattern_folds.json)",
      first: (FN.examples || []).map(function (x) { return x.college + " " + x.course + " (" + x.from_mid + " to " + x.target + "): " + x.why; }).join("; ") + ".",
      rule: "Per fold: rebuild the fold list against today's members, or drop the fold.",
      holds: "The course counts in whatever M-ID holds it now until the fold list is rebuilt." });
    (((opts || {}).decisions || {}).open || []).forEach(function (x, i) {
      var t = String(x.title || x.call && x.call.title || "A decision").split(":")[0].replace(/\?$/, "");
      add({ key: "decision-" + i, pillar: "Curate", n: 1, x: 1, awaits: { question: "decision", keys: [x.call && x.call.todo_id || t] }, name: "Decision waiting: " + t, metric: "one decision", to: x.href || "#commons/details/decisions",
        todo: x.call && x.call.todo_id || null, counted: "an open call in the decision record", first: t + ".", rule: "The decision itself.", holds: "None." });
    });
    /* Connect. */
    var SI = Cl.cor && Cl.cor.signin;
    /* A college Sam ruled on (a job ruling keyed by its name: he asked for access, or said it is handled another way)
       leaves x; a college with no entry brings the job back to his list (S778, #4309 1.e). */
    var SIopen = SI && SI.length ? SI.filter(function (r) { return !jobRuled("signin", r.college); }) : [];
    var SIasked = (SI || []).filter(function (r) { return askedOf("signin", r.college); });
    if (SI && SI.length) add({ key: "signin", pillar: "Connect", n: SI.length, covers: { colleges: names(SI) }, awaits: { question: JOB_QUESTION.signin, keys: names(SIopen) }, openNames: names(SIopen),
      parked: SIasked.length ? [{ k: "access", status: "outside", reason: STUCK_PARK.export.reason, n: SIasked.length, names: names(SIasked), asks: SIasked.map(function (r) { return requestsOf(r.college); }), to: "#collect/integrations" }] : null, to: "#collect/integrations", name: "A curriculum system behind sign-ins",
      metric: plural(SI.length, "college", "colleges") + " (" + signinWords(SI) + ")",
      counted: "kb/status/commons_data.json cor_needed, the rows of its Behind a sign-in group the course outline census recorded as a sign-in (kb/_cor_still_needed.py)",
      first: signinWords((SIopen.length ? SIopen : SI).slice(0, 1)) + ".", rule: "Ask the college for access or an export, or leave it.",
      holds: "A college leaves the list when the census reads its system, or when its outlines arrive another way.",
      x: SIopen.length,
      cobiLine: plural(SI.length, "college", "colleges") + " (" + signinWords(SI) + "); you ruled each, " + waitsOn("signin", SI.map(function (r) { return r.college; })) });
    /* The second mapped remint: its trigger is met, and these ready M-IDs are off the list pinned for the Dec 9 remint. It was
       pinned first as the Next big move (Dec 15); since Dec 31, 2026 it ranks by its courses like every job. */
    var MR = M.mapped, MP = MR && MR.pinned;
    if (MR && MR.ready >= MR.trigger && MP && MP.notPinned > 0) add({ key: "remint", pillar: "Curate", n: MP.notPinned, x: jobRuled("remint", MP.on || "") ? 0 : MP.notPinned, covers: { mids: MP.ids },
      awaits: { question: JOB_QUESTION.remint, keys: jobRuled("remint", MP.on || "") ? [] : [MP.on || ""] }, to: "#coci-lookup/courses",
      since: MP.on || null,   /* its current state began when the list was last pinned */
      name: "Second mapped remint", owner: "CPL curator (pulls the trigger; COBI runs the re-mint playbook)",
      metric: fmt(MR.ready) + " M-IDs ready against the trigger of " + fmt(MR.trigger) + "; " + plural(MP.notPinned, "ready M-ID is", "ready M-IDs are")
        + " not on the list pinned " + (MP.on ? longDay(MP.on) : "for the first remint") + ", and " + fmt(MP.notReady) + " of the " + fmt(MP.count) + " pinned no longer pass; the remint runs only when the CPL curator says go",
      counted: "kb/status/mapped_remint_readiness.json (kb/_mid_mapped_readiness.py): ready_ids against the pinned list kb/reference/mapped_mids.json",
      first: MP.ids.length ? MP.ids.slice(0, 3).join(", ") + "." : "The ready M-IDs off the pinned list.",
      rule: "Pull the trigger: pin the ready M-IDs for a second mapped remint, run under the re-mint playbook.",
      holds: "A pinned M-ID that no longer passes keeps its label until the next pin; nothing is deleted." });
    /* Its size and who it waits on (Sam, 2026-12-31). opts.sizeOf turns what a job holds (covers) into courses of active
       programs at a college; the builder brings it (scripts/priority_job_sizes.js), since the files behind it are too big for a page. */
    var sizeOf = typeof (opts || {}).sizeOf === "function" ? opts.sizeOf : function () { return null; };
    items.forEach(function (it, i) {
      it.i = i; it.name = it.name || jobName(it.to, it.key); it.owner = jobOwner(it); it.recheck = it.recheck || JOB_RECHECK; it.cobi = !awaitingSam(it);
      it.size = sizeOf(it.covers || null) || null;
      it.parts = partsOf(it, sizeOf); it.waits = waitsOnWho(it);
    });
    var out = orderJobs(items, M);
    out.forEach(function (it) { it.order.stage_name = stageName(M, it.order.stage); });
    return out;
  }
  /* ── The gates and stages (Sam, 2026-12-16), a label on each row since 2026-12-31, never its place ──
     kb/reference/commons_card_goals.json gives each card its stage, the cards it depends on and unblocks, its gate (a
     metric, a threshold and the jobs that move it) and its hopper mark. Nothing about the order is typed here: the
     gate's figure is computed (GATE_METRICS), and a gate with no figure is never met. */
  var GATE_METRICS = {
    /* kb/status/commons.json course facts to_confirm.batch1 (kb/_disciplines_to_confirm.py): batch 1 M-IDs still to confirm */
    disciplines_batch1_to_confirm: function (M) { var T = M.toConfirm; return T && T.batch1 != null ? { n: T.batch1, source: "kb/status/commons.json course facts to_confirm.batch1" } : null; },
    /* kb/status/mapped_remint_readiness.json: the pool's M-IDs that need text to reach the bar, of the pool */
    remint_pool_below_text_bar: function (M) { var R = M.mapped; return R && R.pool > 0 && R.needsText != null ? { n: R.needsText, of: R.pool, source: "kb/status/mapped_remint_readiness.json needs_text of pool" } : null; },
    /* kb/it_ai_credential_catalog.json _stats, through kb/status/commons.json: credentials in MAP that carry issuer skills */
    map_credentials_with_issuer_skills: function (M) { var B = M.building || {}; return B.mapSkills != null && B.inMap > 0 ? { n: B.mapSkills, of: B.inMap, source: "kb/status/commons.json credentials facts in_map_with_issuer_skills of in_map" } : null; }
  };
  function gateFigure(M, metric) {
    var f = GATE_METRICS[metric] || GOAL_METRICS[metric];
    try { return f ? f(M) : null; } catch (e) { return null; }
  }
  /* One card's gate as it stands: { metric, threshold, direction, measure, n, of, value, measured, met, ... }; null for a
     card with no gate. A share is n over of; a gate that cannot be measured reads measured false and is not met. */
  function gateOf(M, k) {
    var c = ((M.goals || {}).cards || {})[k], g = c && c.gate;
    if (!g || !g.metric) return null;
    var f = gateFigure(M, g.metric), share = g.measure === "share";
    var value = !f || typeof f.n !== "number" ? null : share ? (f.of > 0 ? f.n / f.of : null) : f.n;
    var met = value != null && (g.direction === "at_most" ? value <= g.threshold : value >= g.threshold);
    return { card: k, metric: g.metric, measure: g.measure, direction: g.direction, threshold: g.threshold, counts_manual_grabs: !!g.counts_manual_grabs,
      n: f && typeof f.n === "number" ? f.n : null, of: f && typeof f.of === "number" ? f.of : null,
      value: value == null ? null : Math.round(value * 10000) / 10000, measured: value != null, met: met,
      source: (f && f.source) || (GOAL_METRICS[g.metric] ? "the card's own measure " + g.metric : null), jobs: (g.jobs || []).slice(), words: g.words || "" };
  }
  /* The file's own faults, as sentences: a card that depends on or unblocks an unknown card, a stage that runs backward,
     a gate whose metric the page cannot compute, a cycle. The builder refuses to write the list while any stands. */
  function orderFaults(goals) {
    var cards = (goals && goals.cards) || {}, out = [], mark = {};
    Object.keys(cards).forEach(function (k) {
      var c = cards[k];
      (c.depends_on || []).concat(c.unblocks || []).forEach(function (d) { if (!cards[d]) out.push(k + " names an unknown card: " + d); });
      (c.depends_on || []).forEach(function (d) { if (cards[d] && c.stage != null && cards[d].stage != null && cards[d].stage > c.stage) out.push(k + " (stage " + c.stage + ") depends on " + d + " (stage " + cards[d].stage + "), a later stage"); });
      (c.unblocks || []).forEach(function (d) { if (cards[d] && (cards[d].depends_on || []).indexOf(k) < 0) out.push(k + " unblocks " + d + ", and " + d + " does not depend on it"); });
      if (c.gate && !(GATE_METRICS[c.gate.metric] || GOAL_METRICS[c.gate.metric])) out.push(k + "'s gate names a metric the page does not compute: " + c.gate.metric);
      if (c.gate && (typeof c.gate.threshold !== "number" || ["at_least", "at_most"].indexOf(c.gate.direction) < 0 || ["share", "count"].indexOf(c.gate.measure) < 0)) out.push(k + "'s gate needs a number threshold, a direction (at_least or at_most) and a measure (share or count)");
    });
    function walk(k, path) {
      if (mark[k] === 2 || !cards[k]) return;
      if (mark[k] === 1) { out.push("the cards' depends_on form a cycle: " + path.slice(path.indexOf(k)).concat([k]).join(" to ")); return; }
      mark[k] = 1;
      (cards[k].depends_on || []).forEach(function (d) { walk(d, path.concat([k])); });
      mark[k] = 2;
    }
    Object.keys(cards).forEach(function (k) { walk(k, []); });
    return out;
  }
  /* Where one job sits in the order: the card whose gate it moves (else its own card), that card's stage, whether the
     gate is unmet, and whether it is a hopper item (its card is a hopper card, or the card lists the job as one; an
     item marked when gate_met joins the hopper once its card's gate is met). */
  function jobOrder(M, it) {
    var cards = ((M.goals || {}).cards) || {}, own = jobCard(it), at = null;
    Object.keys(cards).forEach(function (k) {
      var g = cards[k].gate;
      if (g && (g.jobs || []).indexOf(it.key) >= 0 && (at == null || (cards[k].stage || 99) < (cards[at].stage || 99))) at = k;
    });
    var k = at || own, c = cards[k] || {}, G = gateOf(M, k), hopper = !!(cards[own] || {}).hopper;
    Object.keys(cards).forEach(function (x) {
      (cards[x].hopper_items || []).forEach(function (h) {
        if (!h || h.job !== it.key) return;
        var gx = gateOf(M, x);
        if (h.when !== "gate_met" || (gx && gx.met)) hopper = true;
      });
    });
    var onGate = !hopper && !!at && !!G && !G.met;
    return { card: k, stage: c.stage == null ? null : c.stage, gate_job: !!at, gate_met: G ? G.met : null, hopper: hopper, tier: hopper ? "hopper" : onGate ? "gate" : "mission" };
  }
  /* The order (Sam, 2026-12-31: "Re-rank the AI Assist panel by how much college data each job adds or connects, in one
     comparable unit, instead of gate, then stage, then size"): the courses a job reaches, most first; a job whose size is
     not known comes after every job that has one; a tie keeps the order the list is built in. */
  function orderJobs(items, M) {
    function courses(it) { return it.size && typeof it.size.courses === "number" ? it.size.courses : -1; }
    items.forEach(function (it) { it.order = jobOrder(M || {}, it); });
    return items.slice().sort(function (a, b) { return courses(b) - courses(a) || (a.i || 0) - (b.i || 0); });
  }
  /* The gates, one per card that has one, and the stages, for the data file and the row's words. */
  function orderState(M) {
    var G = (M && M.goals) || {}, cards = G.cards || {}, gates = {};
    Object.keys(cards).forEach(function (k) { var g = gateOf(M, k); if (g) gates[k] = g; });
    return { stages: ((G.order_of_operations || {}).stages || []).slice(), gates: gates };
  }
  function stageName(M, n) {
    var S = (((M && M.goals) || {}).order_of_operations || {}).stages || [];
    var x = S.filter(function (s) { return s.n === n; })[0];
    return x ? x.name : "";
  }
  /* The note a person pastes into COBI's chat for one job: the job, its metric, the view, how it was counted, where to
     start, what Sam can rule on, and what holds. */
  function jobWhere(it) { return it.on ? SITE + "#commons/jobs/" + it.key : it.to && it.to.charAt(0) === "#" ? SITE + it.to : it.to || ""; }
  /* A job with nothing awaiting a person asks him nothing: its prompt is a sweep note for the area bot, never a lightning
     round (Clarity's review, relayed by COBIx, 2026-12-07). It says who the work waits on, share by share. */
  function sweepNote(it, n, of) {
    var bot = botFor(it.key), acts = rowActs(it);
    return [(bot ? "COBI " + bot.area + " bot" : "COBI") + ", sweep: " + it.name + " on CPL Commons (" + it.pillar + ")" + (n ? ", job " + n + " of " + of : "") + ".",
      "Nothing on this job awaits a ruling. " + (it.waits === "college" ? "It waits on the college." : "The work left is yours."),
      "Metric: " + it.metric + "."].concat(acts.length ? ["Acted on this " + longDay(acts[0].date) + ": " + acts[0].what + "."] : [], [
      "View: " + jobWhere(it),
      "Owner: " + it.owner + ". Recheck " + longDay(it.recheck) + ".",
      "Next need: " + nextNeed(it) + ".",
      "Holds: " + it.holds,
      (it.waits === "college" ? "Read each reply when it lands, work the rest" : "Work the rest") + " and hand back what you found. If an item turns up that needs a ruling, file it unruled; the job returns to the ruling list on its own. A recheck date passing does not bring it back."]).join("\n");
  }
  function jobNote(it, n, of) {
    if (it.cobi) return sweepNote(it, n, of);
    var where = jobWhere(it);
    /* Once Sam acted on a job (Sam, 2026-12-02, 3:22 PM PT), its prompt opens with what he did, drops the finished parts
       (the metric already counts only what is open) and asks only for the next need, read from the same pillar states
       as the marks. */
    var acts = rowActs(it);
    if (acts.length) return ["COBI, lightning round: job " + n + " of " + of + " (" + it.key + ") on CPL Commons (" + it.pillar + ").",
      "Acted on this " + actDay(acts[0].date) + ": " + acts.map(function (a, i) { return (i && a.date !== acts[i - 1].date ? actDay(a.date) + ": " : "") + a.what; }).join("; ") + ".",
      "Job: " + it.name + ", what is still open.",
      "Metric: " + it.metric + "."].concat(it.sub ? [it.sub] : [], [
      "View: " + where,
      "Next need: " + nextNeed(it) + ".",
      "Start with: " + it.first,
      "Holds: " + it.holds,
      it.round || LIGHTNING]).join("\n");
    return ["COBI, lightning round: job " + n + " of " + of + " (" + it.key + ") on CPL Commons (" + it.pillar + ").",
      "Job: " + it.name + ".",
      "Metric: " + it.metric + "."].concat(it.sub ? [it.sub] : [], [   /* the one-save line, its own line under the metric */
      "View: " + where,
      "How it was counted: " + it.counted + ".",
      "Start with: " + it.first,
      "I can rule on: " + it.rule,
      "Holds: " + it.holds,
      it.round || LIGHTNING]).join("\n");
  }
  /* Each job's area bot (kb/reference/cobi_area_bots.json): its area names the status line and the Open link. A job
     entry ending in * matches by prefix (decision-*). The ids live in that file only. */
  var BOTS = { bots: [] };
  function botFor(key) {
    var hit = null;
    (BOTS.bots || []).forEach(function (b) {
      (b.jobs || []).forEach(function (j) { j = String(j); if (!hit && (j === key || (j.slice(-1) === "*" && String(key).indexOf(j.slice(0, -1)) === 0))) hit = b; });
    });
    return hit && hit.id && hit.area ? hit : null;
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* What has been handed over so far (the public counts: no person, file name or address). A
     finished item leaves Jobs and its card's list at once, and every count that names it moves (item 2; Sam,
     S723: "Make sure all numbers are dynamically updated when action is taken"). */
  function drawStanding(M) {
    var H = HO();
    if (!H) return;
    H.summary(true).then(function (rows) {
      if (Array.isArray(rows)) M.handed = rows;
      redrawBar(M);
    });
  }

  /* ── the held titles, read live (#3566, design decision 5): the person saves land at once ──
     The review file (kb/exhibits_review.json, built nightly) lists the held titles; a held title is saved when
     kb_curation holds a non-empty unified_title_assignment under _UNCLASSIFIED::<raw title>, the save the Exhibits list
     writes and reads back (commons_canonical_lists.js). Read through the anon key the page already holds (CPL_SESSION),
     Range-paged (Rule 10 b), in chunks of 40 titles. Read-only. Any page that fails fails the read, and the status
     file's count stands with its time. A conflict card is a saved title by definition and is not counted here. */
  var CURATION_URL = "https://hvuwhnbuahrtptokpqfh.supabase.co/rest/v1/kb_curation";
  function anonKey() {
    var S = window.CPL_SESSION, h = S && typeof S.authHeaders === "function" ? S.authHeaders() : null;
    return (h && h.apikey) || "";
  }

  /* The doubt count's source while no live read has answered: the file, as of its build. */
  function doubtAsOf(M) {
    var built = M.doubtBuilt ? " built " + builtDay(M.doubtBuilt) : "";
    return " (as of the list" + built + ")";
  }

  /* ── foldlook: Sam's fold-or-keep rulings on the flagged pattern folds (fold-jobs spec, pull request 2) ──
     kb/reference/foldlook_rulings.json, then kb_curation field cid_pattern_fold_look under
     _CID_FOLD_LOOK::<college>|<course>|<from_mid>|<target> read live. The key is those four, never a control number
     (CCC000632414 sits on two colleges' MUS 080C; SOC 141H at San Bernardino Valley has none); a row missing any of
     them names no course. A ruled course leaves the count the way a doubt ruling does; foldsOf's flagged list is never
     edited, so a ruled course waits there until the fold file is rebuilt. */
  var foldlookKey = RULES.foldlookKey, FOLDLOOK = RULES.jobs.foldlook;
  function foldlookRead() {
    FOLDLOOK.data = null;
    FOLDLOOK.ready = foldRulingsFile(FOLDLOOK).then(function (D) { FOLDLOOK.data = D; return D; });
    return FOLDLOOK.ready;
  }
  /* The flagged courses split into those still open and those Sam ruled on. */
  function foldlookSplit(FO, D) {
    var open = [], ruled = [];
    (FO.flagged || []).forEach(function (x) {
      var k = foldlookKey(x);
      if (k && foldRuled(FOLDLOOK, D, k)) ruled.push({ key: k, row: x, r: D.by[k] }); else open.push(x);
    });
    return { open: open, ruled: ruled };
  }
  /* ── misfile: Sam's rulings on the common courses that may sit under the wrong common subject (S864) ──
     kb/reference/misfile_held.json is the inventory and is never edited by a ruling. The rulings are
     kb/reference/misfile_rulings.json, then the Courses List's own rulings read live: the same kb_curation rows the doubt
     job reads (field ccr_procedure_request), whose value names the card (mid), the ruling and the subject. So a person
     who rules on one of these courses in the Courses List settles it here too, and no second place to save exists. */
  var MISFILE = RULES.jobs.misfile;
  function misfileOf(F) { return F && Array.isArray(F.rows) ? { rows: F.rows } : null; }
  function misfileRead() {
    MISFILE.data = null;
    MISFILE.ready = foldRulingsFile(MISFILE).then(function (D) { MISFILE.data = D; return D; });
    return MISFILE.ready;
  }
  function misfileSplit(H, D) {
    var open = [], ruled = [];
    H.rows.forEach(function (x) { if (foldRuled(MISFILE, D, x.mid)) ruled.push({ row: x, r: D.by[x.mid] }); else open.push(x); });
    return { open: open, ruled: ruled };
  }
  function misfileGroups(open) {
    var n = function (g) { return open.filter(function (x) { return x.group === g; }).length; };
    return [[n("likely"), "where both readers agree"], [n("split"), "to split"], [n("look"), "to look at"]].filter(function (x) { return x[0]; })
      .map(function (x) { return fmt(x[0]) + " " + x[1]; }).join(", ");
  }
  function misfileLine(x) {
    var to = x.subject.join(" and ");
    return x.mid + " " + x.title + ", under " + x.filed_under + ": "
      + (x.call === "move" ? "move to " + to : x.call === "split" ? "split between " + to : "keep") + " (" + x.confidence + ")";
  }
  /* The job's acts: only rulings on the held courses. The live rows also carry every other course's ruling. */
  function misfileActs(M) {
    if (!M || !M.misfile) return [];
    return misfileSplit(M.misfile, MISFILE.data).ruled.map(function (x) {
      var r = x.r, to = [].concat(r.to || r.subject || []).join(" and ");
      return { id: x.row.mid, date: String(r.date || r.at || "").slice(0, 10),
        what: r.ruling === "move" ? "ruled " + x.row.mid + " to " + to : r.ruling === "split" ? "split " + x.row.mid + (to ? " between " + to : "")
          : r.ruling === "crosslist" ? "kept " + x.row.mid + " and also listed it as " + to : "kept " + x.row.mid + " in " + x.row.filed_under };
    });
  }
  /* A ruled list in a job's metric names 3 and counts the rest (COBIx's note on #4276 and #4277): "a, b, c and 4 more". */
  var CAP_NAMES = 3;
  function capNames(names) {
    var more = names.length - CAP_NAMES;
    return names.slice(0, CAP_NAMES).join(", ") + (more > 0 ? " and " + fmt(more) + " more" : "");
  }
  function foldlookLine(r) { return r.college + " " + r.course + " " + r.title + " to " + r.target + " (" + r.person_flags + ")"; }
  /* Up to three open courses: the file's examples still open first, then the other open rows in the file's order. */
  function foldlookFirst(FO, open) {
    var isOpen = {}; open.forEach(function (x) { isOpen[foldlookKey(x) || ""] = true; });
    var pick = (FO.examples || []).filter(function (x) { return isOpen[foldlookKey(x) || ""]; }).slice(0, 3);
    open.forEach(function (x) { if (pick.length < 3 && pick.indexOf(x) < 0 && !pick.some(function (y) { return foldlookKey(y) === foldlookKey(x); })) pick.push(x); });
    return pick;
  }
  /* The job's acts: every standing fold or keep ruling, on or off the flagged list. */
  function foldlookActs() {
    var D = FOLDLOOK.data, out = [];
    if (!D) return out;
    Object.keys(D.by).forEach(function (k) {
      var r = D.by[k], p = k.split("|");
      if (FOLDLOOK.words.indexOf(r.ruling) < 0) return;
      var college = r.college || p[0], course = r.course || p[1], from = r.from_mid || p[2], to = r.target || p[3];
      out.push({ id: k, date: String(r.date || r.at || "").slice(0, 10),
        what: r.ruling === "fold" ? "folded " + college + " " + course + " into " + to : "kept " + college + " " + course + " in " + from });
    });
    return out;
  }
  /* A build stamp in UTC read as Sam's day in Pacific time (06:41Z on Dec 3 is Dec 2, 2026): the doubt row's "as of the
     list built" date is on the Priority List, so it takes the list's one date style too (S778, #4309 section 3). */
  function builtDay(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return actDay(iso);
    try {
      return new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", year: "numeric", month: "short", day: "numeric" }).format(d);
    } catch (e) { return actDay(iso); }
  }
  function setDoubt(M, ids) {
    M.doubtIds = {}; ids.forEach(function (id) { M.doubtIds[id] = true; });
    M.doubtN = ids.length;
  }

  /* ── foldretire: Sam's retire-or-keep rulings on the M-IDs the pattern folds emptied (fold-jobs spec, pull request 1) ──
     kb/reference/foldretire_rulings.json, then kb_curation field cid_pattern_fold_retire under _CID_FOLD_RETIRE::<mid>
     read live. A ruled M-ID leaves the count the way a doubt ruling does; the fold file stays the inventory (foldsOf's
     emptied list is never edited), so a ruled M-ID waits there until the fold file is rebuilt. */
  var FOLDRETIRE = RULES.jobs.foldretire;
  function foldretireRead() {
    FOLDRETIRE.data = null;
    FOLDRETIRE.ready = foldRulingsFile(FOLDRETIRE).then(function (D) { FOLDRETIRE.data = D; return D; });
    return FOLDRETIRE.ready;
  }
  /* The emptied M-IDs split into those still open and those Sam ruled on, each ruled one with its standing ruling. */
  function foldretireSplit(FO, D) {
    var open = [], ruled = [];
    (FO.emptied || []).forEach(function (x) {
      if (foldRuled(FOLDRETIRE, D, x.mid)) ruled.push({ mid: x.mid, title: x.title, r: D.by[x.mid] }); else open.push(x);
    });
    return { open: open, ruled: ruled };
  }
  function foldretireWhat(r, mid) {
    var w = String(r.words || "").trim().replace(/\.$/, "");
    return r.ruling === "retire" ? "ruled " + mid + " to retire" : "kept " + mid + (w ? " (" + w.charAt(0).toLowerCase() + w.slice(1) + ")" : "");
  }
  /* The job's acts: every standing retire or keep ruling, on or off the emptied list, newest first in jobActs. */
  function foldretireActs() {
    var D = FOLDRETIRE.data, out = [];
    if (!D) return out;
    Object.keys(D.by).forEach(function (k) {
      var r = D.by[k];
      if (FOLDRETIRE.words.indexOf(r.ruling) >= 0) out.push({ id: k, date: String(r.date || r.at || "").slice(0, 10), what: foldretireWhat(r, k) });
    });
    return out;
  }

  /* ── Sam's rulings, shown where he ruled (PR C1; Sam, 2026-12-01: the Priority List did not show that he ruled on a
     card or on items inside it, and he does not want to re-open settled calls) ──
     One reader. kb_curation holds every filed ruling; kb/reference/rulings_waiting.json holds the approvals no load has
     filed yet, each naming the row (item_key, field and, where given, the value) that will file it. An entry reads
     waiting while no live row matches it and applied once one does, so nobody edits the file to make the page right.
     A ruled item leaves its job's count either way, and the job's metric gains its tail ("21 more ruled Dec 1, waiting
     to apply"); a job with every item ruled leaves the list. The marker names the date and links the source; it never
     counts a person's confirm as progress, and nothing here reads reviewer_email. A failed live read leaves every
     entry waiting, as the file says. Read-only, Range-paged (Rule 10 b), through the anon key the page holds. */
  var RULED = { file: "kb/reference/rulings_waiting.json", url: CURATION_URL, page: 1000, chunk: 40, list: null, asked: null, at: null, error: "" };
  /* The questions filed since an answer (rulings_waiting.json "questions"). */
  function rulingsAsked(d) { return ((d && d.questions) || []).filter(function (q) { return q && q.item_key && q.question; }).map(copyOf); }
  function rulingsFile(d) {
    return ((d && d.rulings) || []).filter(function (e) { return e && e.job && e.item_key && e.field; })
      .map(function (e) { var x = copyOf(e); x.state = "waiting"; x.live_at = null; return x; });
  }
  function rulingValueOk(e, raw) {
    if (e.value == null) return true;
    var v = raw;
    if (typeof v === "string") { try { v = JSON.parse(v); } catch (err) { v = raw; } }
    if (typeof e.value !== "object") return String(v == null ? "" : v).trim() === String(e.value).trim();
    if (!v || typeof v !== "object") return false;
    for (var k in e.value) if (Object.prototype.hasOwnProperty.call(e.value, k) && v[k] !== e.value[k]) return false;
    return true;
  }
  /* Each entry's state from the rows read live: applied when a row with its key, its field and its value exists. */
  function rulingsApply(list, rows) {
    var by = {};
    (rows || []).forEach(function (r) { if (r && r.course_id) (by[r.course_id] = by[r.course_id] || []).push(r); });
    return list.map(function (e) {
      var x = copyOf(e), hit = (by[e.item_key] || []).filter(function (r) { return r.field === e.field && rulingValueOk(e, r.value); })[0];
      x.state = hit ? "applied" : "waiting"; x.live_at = hit ? hit.reviewed_at || null : null;
      return x;
    });
  }
  function rulingsLive(list) {
    if (!list || !list.length) return Promise.resolve(list || []);
    var key = anonKey();
    if (!key) return Promise.reject(new Error("COBI could not be reached from this page"));
    /* A job ruling files no kb_curation row: it asks for none and stays waiting on its pull request by design. */
    var keys = list.filter(function (e) { return e.field !== JOB_RULING; }).map(function (e) { return e.item_key; }).filter(function (k, i, all) { return all.indexOf(k) === i; }), chunks = [];
    if (!keys.length) return Promise.resolve(list);
    for (var i = 0; i < keys.length; i += RULED.chunk) chunks.push(keys.slice(i, i + RULED.chunk));
    function page(url, from, acc) {
      return fetch(url, { headers: { "apikey": key, "Range-Unit": "items", "Range": from + "-" + (from + RULED.page - 1) } })
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function (rows) { rows = rows || []; acc = acc.concat(rows); return rows.length < RULED.page ? acc : page(url, from + RULED.page, acc); });
    }
    return Promise.all(chunks.map(function (c) {
      var q = c.map(function (k) { return encodeURIComponent('"' + k.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"'); });
      return page(RULED.url + "?select=course_id,field,value,reviewed_at&course_id=in.(" + q.join(",") + ")&order=course_id.asc", 0, []);
    })).then(function (parts) { return rulingsApply(list, [].concat.apply([], parts)); });
  }
  function normName(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
  /* The entries of one job that name a code (any of its spellings) at one college; an entry that names no college
     (a statewide filing) matches the code anywhere. */
  function rulingsAt(job, names, slug, college) {
    var up = (names || []).filter(Boolean).map(function (n) { return String(n).toUpperCase(); });
    return (RULED.list || []).filter(function (e) {
      if (e.job !== job || up.indexOf(String(e.code || "").toUpperCase()) < 0) return false;
      if (!e.slug && !e.college) return true;
      return (slug && e.slug === slug) || (!!college && normName(e.college) === normName(college));
    });
  }
  /* What a ruling holds at one held code: the held courses with ordinary titles at each college an entry names, less
     those a live save already released (they are counted once, as released, and only marked here). */
  function heldRuled(c, slugOf, releasedAt) {
    var out = { n: 0, at: [], entries: [], any: false, waiting: false };
    (c.colleges || []).forEach(function (x) {
      var es = rulingsAt("held", [c.code, c.key].concat(c.spellings || []), slugOf ? slugOf(x.college) : "", x.college);
      if (!es.length) return;
      out.any = true; out.entries = out.entries.concat(es);
      if (es.some(function (e) { return e.state !== "applied"; })) out.waiting = true;
      if (releasedAt && releasedAt.indexOf(x.college) >= 0) return;
      var k = (x.reasons || []).filter(function (r) { return r !== SHELL_HOLD; }).length;
      if (k) { out.n += k; out.at.push(x.college); }
    });
    return out;
  }
  /* The tail a job's metric gains: the items ruled, by their latest date, and whether any waits to apply. */
  function ruledTail(n, entries) {
    if (!n) return "";
    var last = (entries || []).map(function (e) { return e.date || ""; }).sort().pop();
    var waiting = (entries || []).some(function (e) { return e.state !== "applied"; });
    return "acted on " + fmt(n) + " more, latest " + actDay(last) + (waiting ? ", waiting to apply" : "");
  }
  /* Sam's actions read as one phrase everywhere (Sam, 2026-12-02, 3:20 PM PT): "Sam acted on this Dec 2, 2026". A
     ruling, a save, an approval or a Replace each counts as acting. One date style on the Priority List (Sam's request
     of 2026-12-07, #4309 section 3): the long form, never M-D-YY; data-acted keeps the
     ISO date for tests and scripts. */
  function actDay(s) { return longDay(s); }
  /* "Dec 9, 2026": the date form every row uses (Clarity's review, 2026-12-07). */
  function longDay(s) {   /* MONTHS is the page's one month list, below */
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ""));
    return m && MONTHS[+m[2] - 1] ? MONTHS[+m[2] - 1] + " " + (+m[3]) + ", " + m[1] : String(s || "");
  }
  /* Sam's hunt-or-ask rulings on the colleges with no COR source found yet (job cor; the Courses spec of 2026-12-06), from
     kb/reference/cor_source_rulings.json. A college's latest ruling counts. It marks the college on the job's metric and in jobActs; it never
     takes the college off the count, since the college still needs a source. */
  var CORR = { file: "kb/reference/cor_source_rulings.json", kinds: { keep_hunting: true, sam_asks: true }, list: null, promise: null, error: "" };
  function corRulingsFile(d) {
    return ((d && d.rulings) || []).filter(function (e) { return e && (e.slug || e.college) && CORR.kinds[e.ruling]; })
      .map(copyOf);
  }
  function corRulingsLoad() {
    if (!CORR.promise) CORR.promise = readJson(CORR.file).then(function (d) { return (CORR.list = corRulingsFile(d)); },
      function (e) { CORR.error = String(e && e.message || e); return (CORR.list = []); });
    return CORR.promise;
  }
  /* Each college's latest ruling, keyed by slug (by name where a row has none). */
  function corLatest() {
    var by = {};
    (CORR.list || []).forEach(function (e) {
      var k = e.slug || "name:" + normName(e.college), t = Date.parse(e.at || e.date) || 0;
      if (!by[k] || t >= by[k].t) by[k] = { e: e, t: t };
    });
    return by;
  }
  /* The job's colleges by their ruling: hunt (COBI keeps hunting), ask (Sam asks) and wait (no ruling yet, by name, in
     the group's order). A ruling on a college outside the group (Butte, since #4141) counts nowhere here. */
  function corTally(colleges) {
    var by = corLatest(), out = { hunt: 0, ask: 0, wait: [], exp: [], hunts: [] };
    (colleges || []).forEach(function (c) {
      var r = by[c.slug] || by["name:" + normName(c.college)];
      if (collegeAsked(c.college)) out.exp.push(c.college || c.slug);
      else if (askedAgain("cor", c.college)) out.wait.push(c.college || c.slug);
      else if ((r && r.e.ruling === "keep_hunting") || jobRuled("cor", c.college)) { out.hunt++; out.hunts.push(c.college || c.slug); }
      else if (r && r.e.ruling === "sam_asks") out.ask++;
      else out.wait.push(c.college || c.slug);
    });
    return out;
  }
  /* The cor job's acts: one per day and ruling, naming the college where one was ruled that day. */
  function corActs() {
    var groups = {}, order = [];
    (CORR.list || []).forEach(function (e) {
      var d = e.date, k = d + "|" + e.ruling;
      if (!groups[k]) { groups[k] = { date: d, ruling: e.ruling, rows: [] }; order.push(k); }
      groups[k].rows.push(e);
    });
    return order.map(function (k) {
      var g = groups[k], names = g.rows.map(function (e) { return e.college || e.slug; });
      if (g.rows.length === 1 && g.rows[0].words) return { date: g.date, what: actWhat(g.rows[0]) };
      return { date: g.date, what: (g.ruling === "sam_asks" ? "said he will ask " : "ruled that COBI keeps hunting at ")
        + (names.length <= 3 ? names.join(", ") : fmt(names.length) + " colleges") };
    });
  }
  /* What Sam did on a job, newest first: the filed rulings and approvals (RULED), Sam's hunt-or-ask rulings for the cor
     job (CORR) and, for the doubt job, the rulings its file holds. Each act names its date and what he did. */
  function jobActs(it) {
    var out = [];
    (RULED.list || []).forEach(function (e) { if (e.job === it.key) out.push({ date: e.live_at ? dstr(ptDay(Date.parse(e.live_at))) : e.date, what: actWhat(e) }); });
    if (it.key === "cor") corActs().forEach(function (a) { out.push(a); });
    if (it.key === "foldlook") foldlookActs().forEach(function (a) { out.push(a); });
    if (it.key === "misfile" && NOW.M) misfileActs(NOW.M).forEach(function (a) { out.push(a); });
    if (it.key === "doubt" && NOW.M) doubtActsAll(NOW.M).forEach(function (a) { out.push(a); });
    if (it.key === "nosubj") nosubjActs().forEach(function (a) { out.push(a); });
    if (it.key === "foldretire") foldretireActs().forEach(function (a) { out.push(a); });
    return out.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
  }
  /* The doubt job's acts: every ruling kb/ccr_doubt.json filed (settled). */
  function settledWhat(x) {
    return x.moved_to ? "ruled " + x.id + " to " + x.moved_to : x.kept ? "kept " + x.id + " in " + x.kept
      : x.merged_into ? "merged " + x.id + " into " + x.merged_into : "ruled on " + x.id;
  }
  function doubtActsAll(M) {
    return (M.doubtSettled || []).map(function (x) { return { id: x.id, date: String(x.at).slice(0, 10), what: settledWhat(x) }; });
  }
  /* A Priority List row's acts (Sam, 2026-12-16): the job's own, newest first, and none older than the job's current
     state. An act is keyed to one job (its entry's job, or the one source jobActs reads for that key), so no act shows
     on two rows. it.since is the day the job's current state began, where the job's data carries one (the remint: the
     day its list was last pinned); an act dated before it describes an earlier state and is dropped. */
  function rowActs(it) {
    var since = it && it.since ? String(it.since).slice(0, 10) : "";
    return jobActs(it).filter(function (a) { return !since || String(a.date || "").slice(0, 10) >= since; });
  }
  function actWhat(e) {
    var w = String(e.words || "").replace(/\.$/, "");
    /* A waiting entry says what it waits on (S777): "waiting on #4115"; an ended job ruling says where it was done (S778). */
    var on = e.done_at ? ", done in " + doneIn(e) : e.state === "waiting" && e.applies_in ? ", waiting on " + plainWork(e.applies_in) : "";
    /* A job ruling may say what Sam did in words of its own (S778): "kept item 3 ...: “keep. go”". */
    if (e.what) return e.what + (w ? ": “" + w + "”" : "") + on;
    if (w) return w.charAt(0).toLowerCase() + w.slice(1) + on;
    return "acted on " + (e.code || e.item_key) + (e.college ? " at " + e.college : "") + on;
  }
  /* Load the file once, then the live read; each answer calls back so the page redraws its counts and markers. */
  /* Returns the file's read (what the first draw needs); RULED.live is the live read that follows it. */
  function rulingsLoad(onChange) {
    if (RULED.promise) return RULED.promise;
    RULED.promise = readJson(RULED.file).then(function (d) {
      RULED.list = rulingsFile(d); RULED.asked = rulingsAsked(d);
      RULED.live = rulingsLive(RULED.list).then(function (list) { RULED.list = list; RULED.at = new Date().toISOString(); if (onChange) onChange(); return list; },
        function (e) { RULED.error = String(e && e.message || e); return RULED.list; });
      return RULED.list;
    }, function (e) { RULED.error = String(e && e.message || e); RULED.list = []; RULED.live = Promise.resolve([]); return []; });
    return RULED.promise;
  }

  function copyOf(o) { var x = {}; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) x[k] = o[k]; return x; }
  /* ── Sam's subject rulings on credentials with no common subject (the nosubj job; Exhibits' spec of 2026-12-06) ──
     kb/reference/nosubj_subject_rulings.json holds each ruling (assign a subject, or accept an Exhibits guess), one per
     credential title; kb/exhibit_subject_out/worklist.json lists the credentials the count n holds. A ruling alone never
     drops n: a ruled credential still on the worklist moves from "await your ruling" to "you assigned a subject" or "you
     accepted an Exhibits guess". A loaded subject clears it at the next build of the worklist. */
  var NOSUBJ = { rulings: "kb/reference/nosubj_subject_rulings.json", worklist: "kb/exhibit_subject_out/worklist.json", data: null };
  function nosubjOf(R, W) {
    var rulings = ((R && R.rulings) || []).filter(function (r) { return r && r.title && (r.ruling === "assign_subject" || r.ruling === "accept_exhibits_guess"); });
    var by = {};
    rulings.forEach(function (r) { var o = by[r.title]; if (!o || String(r.at || r.date) >= String(o.at || o.date)) by[r.title] = r; });
    var titles = W && Array.isArray(W.items) ? W.items.map(function (x) { return x && x.title; }).filter(Boolean) : null;
    return { by: by, rulings: rulings, titles: titles, builtAt: (W && W.written_at) || null };
  }
  function nosubjLoad() {
    var r = readJson(NOSUBJ.rulings).then(null, function () { return null; });
    var w = readJson(NOSUBJ.worklist).then(null, function () { return null; });
    return Promise.all([r, w]).then(function (x) { NOSUBJ.data = x[0] ? nosubjOf(x[0], x[1]) : null; return NOSUBJ.data; });
  }
  /* The subject-code job is counted by its round's own reader (commons_jobs.js), so this list and College Collections number the jobs alike. */
  function codesLoad() {
    var J = window.CPL_COMMONS_JOBS, files = J && J.rounds.codes ? J.JOBS.codes.files : [];
    if (!files.length) return Promise.resolve(null);
    return Promise.all(files.map(function (f) { return readJson(f); })).then(function (x) {
      var F = {}; files.forEach(function (f, i) { F[f] = x[i]; });
      var codes = J.rounds.codes.figures(F);
      codes.names = J.rounds.codenames.figures(F);   /* the codes whose own name points to another common subject */
      return codes;
    }, function () { return null; });
  }
  /* The job's figures: n is the no-subject count less each credential loaded since; of those still counted, Y were
     assigned a subject, Z had an Exhibits guess accepted, F sit in a filing of his picks that waits on a pull request (a
     job ruling in kb/reference/rulings_waiting.json whose "titles" names them; S778, #4309 1.d), and X await a ruling
     (n = X + Y + Z + F). A worklist title no ruling and no filing names brings the job back to his list. */
  function nosubjFiled() {
    var by = {};
    (RULED.list || []).forEach(function (e) {
      if (e && e.field === JOB_RULING && e.job === "nosubj" && Array.isArray(e.titles)) e.titles.forEach(function (t) { if (!by[t]) by[t] = e; });
    });
    return by;
  }
  function nosubjFigures(M) {
    var E = M.exhibits || {}, D = M.nosubj, base = E.noSubject || 0;
    if (!D) return { n: base, x: null, y: 0, z: 0, f: 0, filings: [], unruled: [] };
    var n = base, left = D.titles || [];
    var y = 0, z = 0, f = 0, filed = nosubjFiled(), filings = [], unruled = [];
    left.forEach(function (t) {
      var r = D.by[t];
      if (r) { if (r.ruling === "assign_subject") y++; else z++; }
      else if (filed[t]) { f++; if (filings.indexOf(filed[t]) < 0) filings.push(filed[t]); }
      else unruled.push(t);
    });
    /* A worklist title nothing names counts even when the status file's count is behind the worklist. */
    return { n: n, x: Math.max(unruled.length, n - y - z - f), y: y, z: z, f: f, filings: filings, unruled: unruled };
  }
  function nosubjMetric(f) {
    var head = plural(f.n, "credential", "credentials");
    if (f.x == null) return head;
    var parts = [fmt(f.x) + " await your ruling"];
    if (f.y) parts.push(fmt(f.y) + " you assigned a subject");
    if (f.z) parts.push(fmt(f.z) + " you accepted an Exhibits guess");
    if (f.f) parts.push(fmt(f.f) + " you picked a subject for, " + waitsOnOf(f.filings));
    return head + ": " + parts.join(", ") + "; a loaded subject clears a row";
  }
  /* The nosubj job's acts: every ruling in the file, on its own date, including those whose credential already left. */
  function nosubjActs() {
    var D = NOSUBJ.data;
    return ((D && D.rulings) || []).map(function (r) {
      return { date: String(r.date || r.at || "").slice(0, 10),
        what: (r.ruling === "assign_subject" ? "assigned " + r.code + " to “" : "accepted the Exhibits guess " + r.code + " for “") + r.title + "”" };
    });
  }
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  /* Every card of checks opens on its top section, with Collect, Curate and Connect folded (Sam, 2026-11-23: "With the
     addition of the top action links, we can default display the cards collapsed all but the tops sections"). A stage
     opens from its word, or from a quick link that points into it; what is open lasts the visit, across the live
     redraws, and is never stored (a fold, not a filter). One open map per card, under the card's key: the Subjects
     card's key is "subj", so its ids stay cmf-subj-stage-collect, cmf-subj-check-1 and cmf-subj-quick. */
  var OPEN = {};
  function stageFold(key, name, kids) {
    var seen = OPEN[key] || (OPEN[key] = {});
    var id = "cmf-" + key + "-stage-" + name.toLowerCase(), open = !!seen[name];
    var box = el("div", { cls: "cmf-stage-x", id: id }, kids.filter(Boolean));
    var b = el("button", { type: "button", cls: "cmf-stage-b", "aria-expanded": open ? "true" : "false", "aria-controls": id, text: name });
    function set(v) {
      seen[name] = v;
      b.setAttribute("aria-expanded", v ? "true" : "false");
      if (v) box.removeAttribute("hidden"); else box.setAttribute("hidden", "");
    }
    set(open);
    b.addEventListener("click", function () { set(b.getAttribute("aria-expanded") !== "true"); });
    Array.prototype.forEach.call(box.querySelectorAll(".cmf-check"), function (c) { c._unfold = function () { set(true); }; });
    return [el("h4", { cls: "cmf-stage" }, [b]), box];
  }
  function checkBox(key, n, kids, ref) { return el("div", { cls: "cmf-check", id: "cmf-" + key + "-check-" + n, "data-ref": ref || null }, kids.filter(Boolean)); }
  function checkHead(n, name, fig) { return el("p", { cls: "cmf-check-h" }, [el("strong", { text: n + ". " + name }), el("span", { cls: "cmf-check-fig" }, fig)]); }
  function act(links) {
    var kids = [el("span", { cls: "cmf-act-l", text: "Places to act:" })];
    /* A link to a job's own view reads the job's name (JOB_NAMES), so the card, the Jobs list and the view agree. */
    links.forEach(function (l) { kids.push(" "); kids.push(a(l[1], jobName(l[1], l[0]))); });
    return el("p", { cls: "cmf-act" }, kids);
  }
  /* A group of checks (Sam's mock of 2026-11-23), which the bar's More tab draws for College Data Collection: the
     headline (a status summary), the short list (Why, Finished when, Settled where the card reads a measured score,
     Scale), then Collect, Curate and Connect, folded, each holding numbered checks. A check is { ref, name, fig, meter,
     line, extra, next, act }: its figure (TBA when unread), a meter where a share exists, one plain line, a Next line
     where the lane names one, and a Where to act line whose links open the place that holds those items. Checks number
     in page order; a quick link names its check by ref, so it always lands on a check that exists. A stage with no
     check is left out. */
  var STAGES = ["Collect", "Curate", "Connect"];
  function checksBody(key, o) {
    var num = {}, n = 0, stages = o.stages || {};
    STAGES.forEach(function (s) { (stages[s] || []).filter(Boolean).forEach(function (c) { num[c.ref] = ++n; }); });
    var body = [
      ul((o.defs || []).filter(function (d) { return d && d[1]; }).map(function (d) { return lead(d[0] + ":", d[1]); }))];
    STAGES.forEach(function (s) {
      var list = (stages[s] || []).filter(Boolean);
      if (!list.length) return;
      body = body.concat(stageFold(key, s, list.map(function (c) {
        return checkBox(key, num[c.ref], [checkHead(num[c.ref], c.name, c.fig || ["TBA"]), c.meter || null,
          c.line ? el("p", { cls: "cmf-check-line" }, typeof c.line === "string" ? [c.line] : c.line) : null]
          .concat(c.extra || [], [c.next ? ul(["Next: " + c.next]) : null, act(c.act)]), c.ref);
      })));
    });
    return body.filter(Boolean);
  }
  function figOf(n, rest) { return n == null ? ["TBA"] : [el("strong", { text: fmt(n) }), rest || ""]; }
  function share100(n, of) { return of ? n / of * 100 : 0; }
  function meterOf(n, of, what) { return n == null || !of ? null : meter(share100(n, of), fmt(n) + " of " + fmt(of) + " " + what + ", " + Math.round(share100(n, of)) + " percent"); }
  function ul(items) { return el("ul", { cls: "cmf-list" }, items.filter(Boolean).map(function (i) { return el("li", null, typeof i === "string" ? [i] : i); })); }
  function lead(word, rest) { return [el("strong", { text: word + " " }), rest]; }
  /* The re-mint scope the readiness gate measures (kb/_mid_readiness.py), with the slug its college's view opens at. */
  function subjReadiness(R, LS) {
    var keys = Object.keys((R && R.scopes) || {}).sort();
    var x = keys.length ? R.scopes[keys[0]] : null;
    if (!x || x.mids == null) return null;
    var slug = "";
    ((LS && LS.colleges) || []).forEach(function (c) { if (c.college === x.college) slug = c.slug; });
    return { code: x.code, college: x.college, slug: slug, mids: x.mids, ready: x.ready, member_status: x.member_status || {} };
  }
  /* The card each Priority List job belongs to (PR C2). A mark on a card is an open job with that pillar, so a mark and
     a job can never disagree; a ruled item has already left its job (PR C1), and a fully ruled job is not open. */
  var JOB_CARD = { held: "subjects", codes: "subjects", codenames: "subjects", titles: "subjects", subjrule: "subjects", doubt: "courses", confirm: "courses", nosubj: "exhibit", exhibit: "exhibit",
    skills: "credentials", cor: "colleges", catalogs: "colleges", programs: "programs", terms: "courses-data", hunt: "courses-data",
    objectives: "courses-data", slos: "courses-data", plos: "programs", pathways: "programs", stuck: "colleges", topfix: "colleges", hunts: "colleges", signin: "interconnect",
    foldretire: "courses", foldlook: "courses", misfile: "courses", foldstale: "courses", remint: "courses" };
  function jobCard(it) { return it.card || JOB_CARD[it.key] || null; }
  /* ── One rule for every pillar mark (Sam, 2026-12-01, 3:34 to 3:42 PM PT: one item can need action in all three
     pillars; COBIx's Priority List marks note, 2026-12-02) ──
     A job's state in each of Collect, Curate and Connect: the pillar it leads with needs action, a pillar before it
     is done, and a pillar after it waits on it ("Course outlines (COR): no source found yet" reads Collect needs action,
     Curate waits on Collect, Connect waits on Collect). JOB_STATES holds a job whose states differ from that rule. The
     item marks, the card marks, the "Sam acted on this" line and the bot prompt all read jobStates(), so none can
     disagree with another. */
  var JOB_STATES = {};
  /* A job with nothing awaiting a person (it.cobi) reads "COBI is working on it" in the pillar it leads with, or "waiting on
     the college" where that is who holds it (it.waits), never "needs action" or "done"; the later pillars still wait on it
     (Clarity's review, relayed by COBIx, 2026-12-07; Sam, 2026-12-31). A card holding such a job and no other reads the
     same, so the Colleges card never jumps to done while colleges still need a hunt or a hand-over. */
  var COBI_STATE = "COBI is working on it", COLLEGE_STATE = "waiting on the college";
  var STATE_RANK = { needs: 2, cobi: 1.5, college: 1.25, waits: 1, done: 0 };
  function jobStates(it) {
    if (JOB_STATES[it.key]) return JOB_STATES[it.key];
    var lead = PILLARS.indexOf(it.pillar), out = {}, own = !it.cobi ? "needs action" : it.waits === "college" ? COLLEGE_STATE : COBI_STATE;
    PILLARS.forEach(function (pl, i) { out[pl] = lead < 0 ? (pl === it.pillar ? own : "done") : i < lead ? "done" : i === lead ? own : "waits on " + it.pillar; });
    return out;
  }
  function stateKind(st) { return st === "needs action" ? "needs" : st === "done" ? "done" : st === COBI_STATE ? "cobi" : st === COLLEGE_STATE ? "college" : "waits"; }
  /* A card's state per pillar over its open jobs: needs action if any job needs it, else waits if any waits, else done. */
  function cardStates(items) {
    var by = {};
    (items || []).forEach(function (it) {
      var k = jobCard(it);
      if (!k) return;
      var st = jobStates(it), cur = by[k] = by[k] || {};
      PILLARS.forEach(function (pl) {
        var was = cur[pl], now = st[pl];
        if (!was || STATE_RANK[stateKind(now)] > STATE_RANK[stateKind(was)]) cur[pl] = now;
      });
    });
    return by;
  }
  /* A job's next need: every pillar still open on it, in order ("Curate: needs action; Connect: waits on Curate"). */
  function nextNeed(it) {
    var st = jobStates(it);
    return PILLARS.filter(function (pl) { return st[pl] !== "done"; }).map(function (pl) { return pl + ": " + st[pl]; }).join("; ");
  }

  /* College Data Collection (Sam, 2026-11-21, item 8): one line per dataset, each count a link that opens College Data
     Collection filtered to the colleges it counts; the one fix that reaches the most colleges; the colleges collected
     this week. The page it opens stays as it is. Since Sam's card goals (2026-12-02, relayed by COBIx: "Fold College
     Data Collection into Colleges and catalogs") these are checks on the Colleges and catalogs card, not a card. */
  function cdcChecks(M) {
    var C = M.cdc;
    if (!C) return { checks: [{ ref: "cdc", name: "College Data Collection’s lists", fig: ["TBA"],
      line: "TBA: College Data Collection’s own lists could not be loaded on this page.", act: [["Open College Data Collection", "#collect"]] }], method: [] };
    var collegeLink = function (c) { return a("#collect/college/" + c.slug, c.name); };
    function line(name, L, ds, etaN, etaNote) {
      return el("li", { "data-dataset": ds }, [el("strong", { text: name + ": " }),
        a("#collect/" + ds + "_done", fmt(L.done) + " of " + fmt(C.all) + " colleges and campuses done"), ", ",
        a("#collect/" + ds + "_progress", fmt(L.progress) + " in progress"), ", ",
        a("#collect/" + ds + "_stuck", "Stuck on a person or a fix: " + fmt(L.stuck)),
        ". ETA: " + (etaN == null ? "TBA" + (etaNote ? " (" + etaNote + ")" : "") : longDate(etaN) + ", estimated") + "."]);
    }
    function stuckLine(name, L) {
      if (!L.stuckList.length) return null;
      var kids = [name + " stuck: "];
      L.stuckList.forEach(function (c, i) { if (i) kids.push("; "); kids.push(collegeLink(c)); if (c.fix) kids.push(" (" + c.fix + ")"); });
      kids.push(".");
      return p(kids, "cmf-stuck");
    }
    var moved = C.moved.slice(0, 20), movedKids = [a("#collect/fresh", plural(C.moved.length, "college", "colleges") + " collected within a week")];
    if (moved.length) {
      movedKids.push(": ");
      moved.forEach(function (c, i) { if (i) movedKids.push(", "); movedKids.push(collegeLink(c)); });
      if (C.moved.length > moved.length) movedKids.push(", and " + fmt(C.moved.length - moved.length) + " more");
    }
    movedKids.push(".");
    return { checks: [
        { ref: "cdc-catalogs", name: "Colleges with every offered program collected (College Data Collection)", fig: figOf(C.catalogs.done, " of " + fmt(C.all) + " done"), meter: meterOf(C.catalogs.done, C.all, "colleges and campuses done"),
          extra: [el("ul", { cls: "cmf-cdc-lines" }, [line("Catalogs (programs, PLOs, course requirements)", C.catalogs, "catalogs", C.catalogsEta, "the program-records date reads TBA")]),
            stuckLine("Catalogs", C.catalogs),
            p(C.top ? ["Top fix: " + C.top.what + ", reaching ", a("#collect/fix_" + C.top.key, plural(C.top.n, "college", "colleges")), "."] : ["Top fix: TBA."], "cmf-topfix"),
            el("h4", { cls: "cmf-sub", text: "Colleges that moved this week" }), p(movedKids)],
          act: [["Catalogs stuck", "#collect/catalogs_stuck"], ["Open College Data Collection", "#collect"]] },
        { ref: "cdc-outlines", name: "Course outlines at every college (College Data Collection)", fig: figOf(C.outlines.done, " of " + fmt(C.all) + " done"), meter: meterOf(C.outlines.done, C.all, "colleges and campuses done"),
          extra: [el("ul", { cls: "cmf-cdc-lines" }, [line("Course outlines (SLOs, objectives, COCI)", C.outlines, "outlines", null, "no dated pace yet")]),
            stuckLine("Course outlines", C.outlines)],
          act: [["Outlines stuck", "#collect/outlines_stuck"], ["Outlines to find by hand", "#collect/slos"]] },
        { ref: "cdc-credentials", name: "Credentials at every college (College Data Collection)", fig: ["TBA"],
          extra: [el("ul", { cls: "cmf-cdc-lines" }, [el("li", { "data-dataset": "credentials" }, [el("strong", { text: "Credentials (issuer, skills): " }), "not counted by college yet."])])],
          act: [["The credential list", "#commons/lists/credentials"]] }],
      method: [p(["Each College Data Collection count is that tab’s own list, so a count and the list it opens agree. Catalogs are done when every offered program at the college is collected (the gap census lists none left), and stuck when no catalog is collected or the scout found the catalog blocked. Course outlines are done when SLOs and objectives sit on every course in the college’s programs active in COCI, and stuck when nothing is loaded and no read can run: the SLO read has nothing to read or is paused, or the nightly scheduler has no read to run there; the reason beside each college is the file’s own. "
        + "The top fix is the one, of the fixes the file names for programs still to pass, that reaches the most colleges. A college moved this week when its catalog was collected within the last 7 days. "
        + "A stuck college waits on a person or on a fix to our reader; the line under the counts names which, college by college. "
        + "The file counts " + fmt(C.all) + " colleges and continuing-education campuses"
        + (M.colleges && M.colleges.districts > 1 ? ", in " + fmt(M.colleges.districts) + " districts (" + fmt(M.colleges.districts - 1) + " plus Calbright)." : ".")]),
        p(["A course handed over leaves the count of outlines at once. A college’s state here changes at the next build after what was handed over is loaded."])] };
  }

  /* The cards in Collect, Curate and Connect (Sam, 2026-11-24: "apply the design from the subject card to the other
     commons cards"). Every card but the Plan is a card of checks; every figure is one the model already reads, and an
     unmeasured one reads TBA. The Why and Next words come from the card's own lane file (lanes/commons.md and the
     lanes its tab belongs to). Each card's quick links run in the order of what most needs action: what waits on a
     person or a fix first, then the largest remaining count. Only the Courses and M-IDs card reads a measured
     score, so it alone carries a Settled line (the Subjects scale: settled at 90 or better of 100). */
  /* ── Each card's goal (Sam, 2026-12-02, relayed by COBIx to S764: "100% means" on every card, the goal text in
     kb/reference/commons_card_goals.json and never in code, every number computed). The file names each line's measure;
     GOAL_METRICS computes it from a file the model already read, named beside each, and scripts/build_priority_items.js writes
     it into card_items. A line the file marks not_measured, or a measure the model does not know, reads "not measured yet"
     and carries no number, so a new line never invents a figure; a measure whose source did not answer reads TBA. ── */
  var NOT_MEASURED = "not measured yet";
  /* The integrations list (kb/status/cdc_integrations.json, built from kb/cdc_integrations.json): how many are live. */
  function integCounts(M) {
    var I = M.integ && Array.isArray(M.integ.integrations) ? M.integ.integrations.filter(Boolean) : null;
    if (!I) return null;
    var by = {};
    I.forEach(function (x) { by[x.status] = (by[x.status] || 0) + 1; });
    /* A dataset ruled not needed leaves the count the list is measured against (Sam, 2026-12-16); a blocked one is
       a row whose registry record carries a blocked line. */
    var notNeeded = by["not needed"] || 0;
    return { live: by.live || 0, of: I.length - notNeeded, by: by, rows: I, notNeeded: notNeeded,
      blocked: I.filter(function (x) { return x.blocked; }).length };
  }
  /* Hunt rows (kb/status/collect_hunts.json) whose kind starts with a prefix: the rows, and what they free. */
  function huntRows(M, prefix) {
    var H = M.huntsFile;
    if (!H) return null;
    var rows = H.rows.filter(function (r) { return r && String(r.kind || "").indexOf(prefix) === 0; });
    return { rows: rows.length, frees: rows.reduce(function (n, r) { return n + ((r.frees && typeof r.frees.n === "number") ? r.frees.n : 0); }, 0) };
  }
  /* A phase of the Plan (the goals file's plan.phases): finished, under way or not started. Phase 1 is this page's own
     remaining work (programs, course SLOs and objectives, the references to curate); a later phase is its connections
     on the integrations list: all live is finished, any live or in progress is under way. */
  function phaseState(M, ph) {
    if (!ph) return null;
    var dueN = ph.due ? dnum(ph.due) : null;
    if (ph.measure === "phase_1_left") {
      var P = M.programs || {}, Co = M.courses || {}, Q = M.curation || { refs: [] };
      if (P.left == null || Co.sloLeft == null || Co.objLeft == null) return null;
      var open = P.left + Co.sloLeft + Co.objLeft + Q.refs.filter(function (r) { return !r.done; }).length;
      return { state: open > 0 ? "under way" : "finished", dueN: dueN };
    }
    var I = integCounts(M);
    if (!I || !Array.isArray(ph.integrations)) return null;
    var rows = I.rows.filter(function (x) { return ph.integrations.indexOf(x.id) >= 0; });
    if (!rows.length) return null;
    var live = rows.filter(function (x) { return x.status === "live"; }).length, moving = rows.filter(function (x) { return x.status === "in progress"; }).length;
    return { state: live === rows.length ? "finished" : live || moving ? "under way" : "not started", dueN: dueN, live: live, of: rows.length };
  }
  function phases(M) { return ((((M.goals || {}).cards || {}).plan || {}).phases || []).map(function (ph) { return phaseState(M, ph); }); }
  function phaseLine(M, i) {
    var S = phases(M)[i];
    if (!S) return null;
    var days = S.dueN == null ? "" : S.state === "finished" ? "" : "; " + plural(Math.max(0, S.dueN - ptDay(Date.now())), "day", "days") + " to its date";
    return { text: S.state + (S.of ? " (" + fmt(S.live) + " of " + fmt(S.of) + " connections live)" : "") + days };
  }
  /* Each measure: { n, of, words }, or { text }, or null when its source did not answer (TBA); parts name each share of n. */
  var GOAL_METRICS = {
    /* kb/status/commons_data.json statewide: colleges with a saved catalog read */
    catalogs_collected: function (M) { var C = M.colleges || {}; return C.collected == null ? null : { n: C.collected, of: C.total, words: "colleges" }; },
    /* College Data Collection's own list (commons_data.js over kb/status/commons_data.json): every program in the count passes */
    catalogs_read_in_full: function (M) { return M.cdc ? { n: M.cdc.catalogs.done, of: M.cdc.all, words: "colleges and campuses with every offered program collected" } : null; },
    catalogs_blocked: function (M) { var C = M.colleges || {}; return C.blocked == null ? null : { n: C.blocked, words: C.blocked === 1 ? "college" : "colleges" }; },
    /* COR still needed (kb/status/commons_data.json cor_needed.groups) */
    outline_sources: function (M) { var C = (M.colleges || {}).cor; return C ? { n: C.known, of: C.total, words: "colleges" } : null; },
    /* kb/status/program-requirements.json headline, through commons_program_records.js: the target leaves out the programs set aside, college to confirm */
    programs_collected: function (M) { var P = M.programs || {}; return P.target == null ? null : { n: P.complete + (P.gapsNoted || 0), of: P.target, words: CL().of("offered", "programs"), flagged: P.flagged }; },
    programs_neither: function (M) { var P = M.programs || {}; return P.left == null ? null : { n: P.left, of: P.target, words: CL().of("offered", "programs"), flagged: P.flagged }; },
    /* kb/status/commons_data.json live: course SLO and objective counts on courses in Active programs */
    slo_courses: function (M) { var C = M.courses || {}; return C.slo == null ? null : { n: C.slo, of: C.active, words: CL().coursesOn }; },
    objective_courses: function (M) { var C = M.courses || {}; return C.obj == null ? null : { n: C.obj, of: C.active, words: CL().coursesOn }; },
    /* kb/status/collect_hunts.json: the outline hunt rows, each with its reason, owner and recheck date */
    course_hunt_rows: function (M) { var H = huntRows(M, "outline_"); return H ? { n: H.rows, words: H.rows === 1 ? "row" : "rows" } : null; },
    /* kb/status/local_subject_titles.json */
    local_codes_titled: function (M) { var L = M.localTitles; return L && L.named != null ? { n: L.named, of: L.named + (L.untitled || 0), words: "local codes" } : null; },
    /* the statewide confidence read */
    subject_pairs_90: function (M) { var L = M.subjLevels; return L ? { n: L.pairs["90"], of: L.totalPairs, words: "college-and-code pairs" } : null; },
    /* kb/status/held_subject_codes.json totals.held, less the codes Sam ruled on (heldSplit) */
    courses_held_for_code: function (M) { var H = M.heldCodes; return H ? { n: H.held, words: H.held === 1 ? "course" : "courses" } : null; },
    /* kb/status/commons.json course facts */
    cards_ready: function (M) { var C = M.cards || {}; return C.ready == null ? null : { n: C.ready, of: C.total, words: "cards" }; },
    /* kb/ccr_doubt.json, as of its build */
    /* Two counts on one line (Sam, 2026-12-16: a bare "In-doubt cards to rule on: 0" read as nothing waiting while the
       disciplines wait): the cards in doubt and the cards whose common subject waits for a confirm, each opening its
       list. n is their sum, so the line is met only when both read zero; TBA when either source did not answer. */
    cards_in_doubt: function (M) {
      var T = M.toConfirm;
      if (M.doubtN == null || !T) return null;
      return { n: M.doubtN + T.n, words: M.doubtN + T.n === 1 ? "card" : "cards",
        parts: [{ n: M.doubtN, words: "in doubt to rule on" },
          { n: T.n, words: "with a discipline to confirm" }] };
    },
    /* kb/status/commons.json membership.missing */
    cards_missing_membership: function (M) { return M.missingMembership == null ? null : { n: M.missingMembership, words: M.missingMembership === 1 ? "card" : "cards" }; },
    cards_blank_description: function (M) { var C = M.cards || {}; return C.blankDescription == null ? null : { n: C.blankDescription, words: "cards with a blank catalog description" }; },
    cards_unit_anomaly: function (M) { var C = M.cards || {}; return C.unitAnomaly == null ? null : { n: C.unitAnomaly, words: "cards whose units look wrong" }; },
    /* kb/status/commons.json exhibit facts */
    titles_filed: function (M) { var E = M.exhibits; return E.stamped == null ? null : { n: E.stamped, of: E.titles, words: "local titles" }; },
    credentials_no_subject: function (M) {
      var E = M.exhibits;
      if (E.noSubject == null) return null;
      return { n: E.noSubject, words: E.noSubject === 1 ? "credential" : "credentials" };
    },
    /* credential_reference_data.js _stats, through kb/status/commons.json credential_list */
    credentials_with_credit: function (M) { var K = M.credentials || {}; return K.credit == null ? null : { n: K.credit, of: K.of, words: "credentials" }; },
    /* The two lists, each with its own count and never added together until they are merged (Sam, 2026-12-16): the
       CPL list (credential_reference_data.js's unified titles) and the industry catalog
       (kb/it_ai_credential_catalog.json's rows), with the industry rows already in MAP as the overlap. */
    credential_lists: function (M) {
      var K = M.credentials || {}, B = M.building || {};
      if (K.of == null || B.industry == null) return null;
      return { sep: "; ", parts: [{ n: K.of, words: "titles on the CPL list" }, { n: B.industry, words: "rows in the industry catalog" }] };
    },
    /* The Credential Engine ID (CTID): the catalog's with_ctid, and how many of the rows in MAP carry one; the CPL
       list's count is the titles that carry one, whatever that reads. */
    credentials_ctid: function (M) {
      var K = M.credentials || {}, B = M.building || {};
      if (B.ctid == null || B.industry == null) return null;
      return { sep: "; ", parts: [{ n: B.ctid, of: B.industry, words: "industry catalog rows" }].concat(
        typeof K.with_ctid === "number" && K.of != null ? [{ n: K.with_ctid, of: K.of, words: "titles on the CPL list" }] : []) };
    },
    /* The credit status each list can tell apart, a list a line and never one sum. */
    credit_status_cpl: function (M) {
      var K = M.credentials || {};
      if (K.credit == null || typeof K.rec_only !== "number" || typeof K.potential !== "number") return null;
      return { sep: "; ", parts: [{ n: K.credit, words: "articulated" }, { n: K.rec_only, words: "with a credit recommendation and no college yet" }, { n: K.potential, words: "potential" }] };
    },
    credit_status_industry: function (M) {
      var B = M.building || {};
      if (B.articulated == null || B.exhibitOnly == null || B.notInMap == null) return null;
      return { sep: "; ", parts: [{ n: B.articulated, words: "articulated" }, { n: B.exhibitOnly, words: "with a MAP exhibit no college has articulated" }, { n: B.notInMap, words: "not in MAP" }] };
    },
    credentials_issuer: function (M) {
      var K = M.credentials || {}, B = M.building || {};
      if (typeof K.with_issuer !== "number" || K.of == null || B.issuer == null || B.industry == null) return null;
      return { sep: "; ", parts: [{ n: K.with_issuer, of: K.of, words: "titles on the CPL list" }, { n: B.issuer, of: B.industry, words: "industry catalog rows" }] };
    },
    credentials_cip_soc: function (M) {
      var K = M.credentials || {}, B = M.building || {};
      if (B.cip == null || B.soc == null || B.industry == null) return null;
      return { sep: "; ", parts: [{ n: B.cip, of: B.industry, words: "industry catalog rows with a CIP code" }, { n: B.soc, of: B.industry, words: "with a SOC occupation code" }].concat(
        typeof K.with_cip === "number" && typeof K.with_soc === "number" && K.of != null
          ? [{ n: K.with_cip, of: K.of, words: "titles on the CPL list with a CIP code" }, { n: K.with_soc, of: K.of, words: "with a SOC occupation code" }] : []) };
    },
    /* kb/reference/industry_credential_skills.json, through kb/status/commons.json */
    industry_skills: function (M) { var B = M.building || {}; return B.skillsCreds == null ? null : { n: B.skillsCreds, of: B.industry, words: "industry credentials" }; },
    /* kb/status/commons.json cr facts */
    cr_wordings_settled: function (M) { var R = M.cr; return R.settled == null ? null : { n: R.settled, of: R.wordings, words: "wordings" }; },
    cr_rows_settled: function (M) { var R = M.cr; return R.settledRows == null ? null : { n: R.settledRows, of: R.rows, words: "rows" }; },
    /* kb/status/cr_pair_match.json (Sam, 2026-12-16, D11): MAP's distinct (exhibit, wording) pairs against ACE's text on
       the same exhibit, counted by the nightly MAP Custom Report load and built on main; TBA while the file is absent. */
    cr_pairs_matched: function (M) {
      var P = M.pairMatch;
      return P ? { n: P.matched, of: P.map_pairs, words: "MAP pairs" } : null;
    },
    cr_pairs_open: function (M) {
      var P = M.pairMatch;
      return P ? { n: P.differs + P.ace_missing, words: "MAP pairs",
        parts: [{ n: P.differs, words: "differ from ACE’s text" },
          { n: P.ace_missing, words: "have no ACE text on their exhibit" }] } : null;
    },
    /* kb/status/cdc_integrations.json */
    integrations_live: function (M) { var I = integCounts(M); return I ? { n: I.live, of: I.of, words: "datasets on the integrations list" } : null; },
    integrations_not_needed: function (M) { var I = integCounts(M); return I ? { n: I.notNeeded, words: "datasets" } : null; },
    integrations_blocked: function (M) { var I = integCounts(M); return I ? { n: I.blocked, words: "datasets" } : null; },
    integrations_not_live: function (M) { var I = integCounts(M); return I ? { n: I.of - I.live, words: "datasets" } : null; },
    /* the goals file's plan.phases over this page's own counts and kb/status/cdc_integrations.json */
    phases_finished: function (M) { var S = phases(M); return S.length && S.every(Boolean) ? { n: S.filter(function (s) { return s.state === "finished"; }).length, of: S.length, words: "phases" } : null; },
    phase_1: function (M) { return phaseLine(M, 0); },
    phase_2: function (M) { return phaseLine(M, 1); },
    phase_3: function (M) { return phaseLine(M, 2); }
  };
  /* The headline of each Collect tab that has one: what is collected, of what. Catalogs counts catalog items statewide, programs and their
     outcomes pooled, with course outline items on their own tab (r-split-catalog-headline-sam-2026-12-09). Programs counts every Active program
     in its college's current catalog, leaving out the ones found only on the state's curriculum inventory (Sam's card goals, 2026-12-02). */
  function barHeads(M) {
    var P = M.programs, Co = M.courses, S = M.coverage && M.coverage.split, cat = S && S.catalog && S.outlines && S.catalog.needed != null ? S.catalog : null, done = P.complete + (P.gapsNoted || 0);
    return {
      catalogs: { big: cat ? fmt(cat.collected) + " of " + fmt(cat.needed) : "TBA",
        rest: [cat ? " catalog items collected (" + Math.round(pct(cat.collected, cat.needed)) + "%): programs and program outcomes" : " catalog items collected (the census is not live)"] },
      programs: { big: fmt(done) + " of " + fmt(P.target),
        rest: [" " + CL().of("offered", "programs") + " collected (" + Math.round(pct(done, P.target)) + "%); " + fmt(P.complete) + " complete"] },
      outlines: { big: fmt(Co.slo) + " of " + fmt(Co.active), rest: [" " + CL().coursesOn + " have student learning outcomes. " + catalogCheckedWords(M)] }
    };
  }

  /* ── The Collect detail view (Sam, 2026-12-03, 6:58 AM PT, correcting the reading of his Dec 2, 3:30 PM PT ruling:
     he did not ask to move Collect into a bottom bar; a click that opens a new view opens it in a side or bottom bar on
     the page) ──
     The three Collect cards stand in the Collect column again. A click on a Collect card's figure or on one of its
     College Data Collection links opens this view in a bottom bar under the cards, never another page: six tabs
     (Colleges, Catalogs, Programs, Outlines, Sources, More), a college picker and the data's "as of" time in Pacific
     time. Wide tables, so a bottom bar (Sam, 2026-11-24: "sidebar for narrow work and bottom bar for wide work"); it
     opens at 50vh, resizes from the grip on its top edge (drag, or the arrow keys) between 160px and 92vh, and leaves
     the page on Close. Nothing of it sits on the page while it is shut. Its address is #commons/bar/<tab>[/college/<slug>].
     The college pick and the height last the visit and are never stored (Sam, 2026-10-21). Every figure is the page's
     own model or the data file's, never typed in. */
  var BAR_TABS = [["colleges", "Colleges"], ["catalogs", "Catalogs"], ["programs", "Programs"], ["outlines", "Outlines"], ["sources", "Sources"], ["more", "More"]];
  var BAR_SPEC = { catalogs: "colleges", programs: "programs", outlines: "courses-data", sources: "colleges" };   /* the card each tab details */
  /* commons/bar/<tab>[/<sub>][/college/<slug>[/<tail>]]: commons.js reads the same grammar (barOf). */
  function barParse(h) {
    var X = window.CPL_COMMONS;
    if (X && X.barOf) return X.barOf(String(h || "").replace(/^#/, ""));
    var m = /^#?commons\/bar\/([a-z]+)/.exec(String(h || ""));
    return m ? { tab: m[1], sub: "", college: "", tail: "" } : null;
  }
  /* The bar's own links name its own addresses, never the old #collect ones the router still answers. */
  function toBar(h) { return "#" + collectToBar(h); }
  function collectToBar(h) {
    var X = window.CPL_COMMONS;
    return X && X.collectToBar ? X.collectToBar(h) : "commons/bar/colleges";
  }
  var BAR_H = { min: 160, maxShare: 0.92, defShare: 0.5, step: 40 };
  var CBAR = { open: false, tab: "colleges", sub: "", college: "", tail: "", h: 0, noted: null, M: null, fresh: false };
  var CDC_TABS = { colleges: true, more: true };   /* the tabs that draw College Data Collection itself (commons_data.js embed) */
  function barTabOk(t) { return BAR_TABS.some(function (x) { return x[0] === t; }); }
  function barMax() { return Math.round((window.innerHeight || 800) * BAR_H.maxShare); }
  function barClamp(h) { return Math.max(BAR_H.min, Math.min(barMax(), Math.round(h))); }
  function barAddress() {
    if (!CBAR.open) return "";
    var sub = (CDC_TABS[CBAR.tab] || CBAR.tab === "sources") && CBAR.sub ? "/" + CBAR.sub : "", tail = CDC_TABS[CBAR.tab] && CBAR.college && CBAR.tail ? "/" + CBAR.tail : "";
    return "commons/bar/" + CBAR.tab + sub + (CBAR.college ? "/college/" + encodeURIComponent(CBAR.college) : "") + tail;
  }
  /* The address under the bar and under a course's panel, which Close goes back to: what College Collections names while they stand over
     it (over()), else the folded card or the page. */
  var UNDER = { address: null };
  function underAddress() {
    var u = UNDER.address && UNDER.address();
    return u ? "#" + String(u).replace(/^#/, "") : "#commons";
  }
  function setBarAddress(push) {
    var h = CBAR.open ? "#" + barAddress() : underAddress();
    try {
      if (window.history && location.hash !== h) { if (push && history.pushState) history.pushState(null, "", h); else if (history.replaceState) history.replaceState(null, "", h); }
    } catch (e) { /* the bar still opens */ }
    if (CBAR.noted) CBAR.noted(barAddress());
  }
  /* The lines that need action: a line with an open Priority List job (cardStates), the rule every card mark follows. */
  /* The figures the head and the tabs read: the College Data Collection model (cdcModel), the program records, the hunt
     rows. null where a source did not answer, which reads TBA. */
  function barFigures(M) {
    var C = M.cdc, P = M.programs || {}, H = M.huntsFile;
    return {
      catalogs: C ? { done: C.catalogs.done, of: C.all, stuck: C.catalogs.stuck } : null,
      programs: P.target == null ? null : { n: P.complete + (P.gapsNoted || 0), of: P.target, left: P.left },
      outlines: C ? { done: C.outlines.done, of: C.all, stuck: C.outlines.stuck, nothing: C.nothing ? C.nothing.length : null } : null,
      sources: H ? { rows: H.rows.length } : null
    };
  }
  function barTabWords(F, k) {
    var f = F[k];
    if (k === "colleges") return "Colleges" + (CBAR.M && CBAR.M.cdc ? ", " + fmt(CBAR.M.cdc.all) : "");
    if (k === "catalogs") return "Catalogs" + (f ? ", " + fmt(f.stuck) + " stuck" : "");
    if (k === "programs") return "Programs" + (f ? ", " + fmt(f.left) + " left" : "");
    if (k === "outlines") return "Outlines" + (f && f.nothing != null ? ", " + fmt(f.nothing) + " empty" : "");
    if (k === "sources") return "Sources" + (f ? ", " + fmt(f.rows) : "");
    return "More";
  }
  function barAsOf(M) {
    var ms = stampMs(M.cdcWritten);
    return ms == null ? "As of: TBA" : "As of " + shortDay(ptDay(ms)) + ", " + ptTime(ms) + " PT";
  }
  function barCollege(M) {
    var C = M.cdc;
    return C && CBAR.college ? C.rows.filter(function (r) { return r.slug === CBAR.college; })[0] || null : null;
  }
  var STATE_WORDS = { done: "done", progress: "in progress", stuck: "stuck on a person or a fix", "": "TBA" };
  function stateWords(s) { return STATE_WORDS[s] != null ? STATE_WORDS[s] : String(s); }
  /* A scrolling table in its own region, fixed layout with an explicit colgroup (no horizontal page scroll). */
  function barTable(label, cols, rows) {
    var t = el("table", { cls: "cmf-cview-table" }, [
      el("colgroup", null, cols.map(function (c) { return el("col", { style: "width:" + c[1] }); })),
      el("thead", null, [el("tr", null, cols.map(function (c) { return el("th", { scope: "col", text: c[0], title: c[2] || null }); }))]),
      el("tbody", null, rows)]);
    return el("div", { cls: "cmf-cview-scroll", role: "region", "aria-label": label, tabindex: "0" }, [t]);
  }
  function barCollegeLine(M, tab) {
    var c = barCollege(M);
    if (!c) return null;
    var kids = [el("strong", { text: c.name + ": " })];
    if (tab === "catalogs") kids.push("catalog " + stateWords(c.catalog) + (c.fix ? " (" + c.fix + ")" : "") + (c.year ? "; catalog year " + c.year : "") + ". ");
    else if (tab === "programs") kids.push(c.programs == null ? "programs TBA. " : c.progBase === "live"
      ? fmt(c.passing) + " of " + fmt(c.programs) + " programs active in COCI complete (" + c.progLabel + "); " + fmt(c.gap) + " not complete yet. "
      : fmt(c.passing) + " of " + fmt(c.programs) + " programs pass (" + c.progLabel + "); " + fmt(c.gap) + " still to pass. ");
    else if (tab === "outlines") kids.push("course outlines " + stateWords(c.outline) + (c.nothing ? "; nothing loaded yet" : "") + ". ");
    else kids.push("catalog " + stateWords(c.catalog) + "; course outlines " + stateWords(c.outline) + ". ");
    /* That college's College Data Collection row opens here, in the bottom bar's Colleges tab, never another page
       (Sam, 2026-12-03, 6:58 AM PT: a click that opens a new view opens it in a side or bottom bar). */
    kids.push(el("a", { href: "#commons/bar/colleges/college/" + encodeURIComponent(c.slug), "aria-label": "Open its row: " + c.name, text: "Open its row" }));
    return p(kids, "cmf-cview-college-line");
  }
  /* Over College Collections no job is read, so in place of what waits on whom the tab says what 100% means for its card. */
  function barGoal(card) { var G = ((((CBAR.M || {}).goals || {}).cards || {})[card] || {}).goal; return G ? p([el("strong", { text: "100% means:" }), " " + G], "cmf-vh cmf-bargoal") : null; }
  /* The tab's headline figure. What 100% means is a method note (Sam, 2026-12-29, r-microcopy-minimal-labels-sam-2026-12-29): the figure's hover, and
     hidden text beside it for a screen reader (barGoal). */
  function barHead(k, big, rest) { var g = barMarks(k), h = p([el("strong", { cls: "cmf-big", text: big }), el("span", { cls: "cmf-rest" }, rest)], "cmf-headline"); if (g) h.setAttribute("title", g.textContent); return [g, h]; }
  function barMarks(k) { return barGoal(BAR_SPEC[k] || "colleges"); }
  /* The Colleges and catalogs headline college by college, weakest first (Sam, 2026-12-06: "pool every item
     statewide"): each college's four fields, its programs set aside for the college to confirm already out of its
     own needed (Sam, 2026-12-09), then the statewide total, so the rows sum back to the headline. A college picked in the bar
     shows its own row and the total. */
  function coverageTable(CV, pick) {
    var rows = pick ? CV.rows.filter(function (r) { return r.slug === pick.slug; }) : CV.rows;
    function cells(f) { return COVERAGE_FIELDS.map(function (k) { var x = f[k[0]] || {}; return el("td", { "data-field": k[0], text: x.needed == null ? "TBA" : fmt(x.collected) + " of " + fmt(x.needed) }); }); }
    var body = rows.map(function (r) {
      return el("tr", { "data-coverage": r.slug }, [el("th", { scope: "row" }, [a("#commons/bar/catalogs/college/" + encodeURIComponent(r.slug), r.name)]),
        el("td", { "data-field": "all", text: ofPct(r.collected, r.needed) })].concat(cells(r.fields)));
    });
    body.push(el("tr", { "data-coverage": "statewide", cls: "cmf-cview-total" }, [el("th", { scope: "row", text: "Statewide" }),
      el("td", { "data-field": "all", text: ofPct(CV.collected, CV.needed) })].concat(cells(CV.fields))));
    return el("div", { cls: "cmf-coverage", "data-coverage-table": String(CV.rows.length) }, [
      p([el("strong", { text: "Catalog data collected by college, weakest first" })], "cmf-coverage-h"),
      barTable("Catalog data collected by college, weakest first", [["College", "24%"], ["All four", "18%"], ["Programs", "15%"], ["Program outcomes", "15%"], ["Course SLOs", "14%"], ["Course objectives", "14%"]], body)]);
  }
  /* A Collect line's tab: the card's headline, then one row per college (the card keeps its checks, hand-overs and
     goal, so no hand-over is drawn twice). Outlines leads with the colleges that have nothing loaded. */
  function barSpecPanel(M, tab, o) {
    var C = M.cdc;
    if (!o) return [p(["This tab's figures could not be read. Reload to try again."])];
    var kids = barHead(tab, o.big, o.rest);
    if (tab === "outlines" && C && C.nothing) {
      var N = C.nothing;
      kids.push(el("div", { cls: "cmf-cview-nothing cmf-land", "data-nothing": String(N.length) }, [
        p([el("strong", { text: "Nothing loaded: " }), plural(N.length, "college has", "colleges have") + " no SLOs or objectives on file" + (N.length ? ":" : ".")]),
        N.length ? el("ul", { cls: "cmf-need-list" }, N.map(function (c) {
          return el("li", { "data-nothing-why": c.why_kind || "unknown", "data-partial": c.partial ? "yes" : null },
            [a(toBar("#collect/college/" + c.slug), c.name, "cmf-need-t"), ": " + c.why + (c.partial ? "; " + c.partial : "") + "."]);
        })) : null]));
    }
    if (!C) return kids.concat([p(["The college lists could not be loaded. Reload to try again."])]);
    var pick = barCollege(M), rows = pick ? [pick] : C.rows;
    function name(r) { return el("th", { scope: "row" }, [a(toBar("#collect/college/" + r.slug), r.name)]); }
    if (tab === "catalogs" && M.coverage) kids.push(coverageTable(M.coverage, pick));
    if (tab === "catalogs") kids.push(barTable("Catalogs by college", [["College", "34%"], ["Catalog", "26%"], ["Catalog year", "14%"], ["Fix", "26%"]],
      rows.map(function (r) { return el("tr", { "data-college": r.slug }, [name(r), el("td", { text: stateWords(r.catalog) }), el("td", { text: r.year || "TBA" }), el("td", { text: r.fix || "" })]); })));
    if (tab === "programs") {
      /* Not complete yet in three columns (S811): what is left to collect, what is collected with its gap noted, and
         what is set aside for the college to confirm, each from the nightly gap census; the line above says its day. */
      var censusMs = C.raw && C.raw.census_live && C.raw.census_live.at ? stampMs(C.raw.census_live.at) : null;
      kids.push(p([el("strong", { text: "Set aside: " }), "active in COCI but not in the college's current catalog, for the college to confirm." + (censusMs != null ? " As of " + shortDay(ptDay(censusMs)) + "." : "")], "cmf-notdone-h"));
      kids.push(barTable("Programs by college", [["College", "28%"], [BAR_PROG_COL, "24%"], [BAR_NOT_DONE[0], "16%", "No collected record yet."], [BAR_NOT_DONE[1], "16%", "Its record notes the gap."], [BAR_NOT_DONE[2], "16%"]],
        rows.map(function (r) {
          var nd = r.notDone;
          function cell(k, f) { return el("td", { "data-notdone": k, text: nd ? fmt(nd[f]) : "TBA" }); }
          return el("tr", { "data-college": r.slug }, [name(r), el("td", { "data-base": r.progBase, text: r.programs == null ? "TBA" : fmt(r.passing) + " of " + fmt(r.programs) + (r.progBase === "live" ? "" : " (" + r.progLabel + ")") }),
            cell("still", "still"), cell("collected", "collected"), cell("aside", "aside")]);
        })));
    }
    if (tab === "outlines") kids.push(barTable("Course outlines by college", [["College", "40%"], ["Course outlines", "60%"]],
      rows.map(function (r) { return el("tr", { "data-college": r.slug }, [name(r), el("td", { text: stateWords(r.outline) + (r.nothing ? "; nothing loaded: " + r.why : "") + (r.partial ? "; " + r.partial : "") })]); })));
    return kids;
  }
  /* The column names its base: the live read's Active programs complete; a cell on another base says its own. */
  var BAR_PROG_COL = "Programs active in COCI complete, live read";
  /* Not complete yet's three groups, in the order a program moves out of them (S811). */
  var BAR_NOT_DONE = ["Still to pass", "Collected with a gap", "Set aside"];
  /* College Data Collection's own college list, drawn by commons_data.js into this tab (Sam, 2026-12-04, 7:30 AM PT:
     "Show its college list rows in the Commons bottom bar"): the same columns, order, search and rows that open in
     place, and a college's name opens its panel beside the view. Above it, its ETA widgets (collapsed on every open)
     and the figures no Commons card carries. */
  function barCollegesPanel(M) {
    if (!M.cdc || !CDC()) return [p(["The college lists could not be loaded. Reload to try again."])];
    return [el("div", { cls: "cmf-cview-cdc", id: "cmf-cview-cdc-colleges", "data-cdc-host": "colleges" })];
  }
  /* Every figure above the college list draws but this one: the bar's Programs tab leads with it, from the same program
     records. The figures the old Commons cards carried (Sam, 2026-12-04) are here again, since those cards are gone. */
  var PROG_ON_TAB = "Programs active in COCI complete";
  /* The page gives up the side panel's width while College Data Collection's panel is open beside it. */
  function cdcBeside(w) {
    var pg = document.getElementById("tab-commons");   /* the lists and the bar both give way */
    if (!pg) return;
    pg.classList.toggle("cmf-cdd-beside", !!w);
    if (w) pg.style.setProperty("--cmf-cdd-pw", w + "px"); else pg.style.removeProperty("--cmf-cdd-pw");
  }
  /* The tab's College Data Collection view, drawn into its host once the tab shows: the list (Colleges) or a view
     (More); any other tab, or a closed bar, lets it go. */
  function mountCdc() {
    var X = CDC();
    if (!X || typeof X.embed !== "function") return;
    var host = CBAR.open && CDC_TABS[CBAR.tab] ? document.getElementById("cmf-cview-cdc-" + CBAR.tab) : null;
    if (!host) { if (X.unembed) X.unembed(); return; }
    var fresh = CBAR.fresh; CBAR.fresh = false;
    return X.embed(host, { route: CBAR.sub, college: CBAR.college ? CBAR.college + (CBAR.tail ? "/" + CBAR.tail : "") : "", fresh: fresh, data: CBAR.M && CBAR.M.cdc ? CBAR.M.cdc.raw : null,
      keep: function (t) { return t.l !== PROG_ON_TAB; }, beside: cdcBeside, onAddress: cdcMoved, navOnly: CBAR.tab === "more" && !CBAR.sub });
  }
  /* College Data Collection moved (a filter, a college's panel, a view): the bar follows it, and its address with it. */
  function cdcMoved(addr) {
    var v = barParse(addr);
    if (!v || !CBAR.open) return;
    var moved = v.tab !== CBAR.tab;
    CBAR.sub = v.sub; CBAR.college = v.college; CBAR.tail = v.tail;
    var sel = document.getElementById("cmf-cview-pick");
    if (sel) sel.value = CBAR.college && CBAR.M && CBAR.M.cdc && CBAR.M.cdc.rows.some(function (r) { return r.slug === CBAR.college; }) ? CBAR.college : "";
    if (moved) { openBar(v.tab, { sub: v.sub, college: v.college, tail: v.tail }); return; }
    setBarAddress(false);
  }
  function barSourcesPanel(M) {
    var H = M.huntsFile, HU = M.hunts;
    if (!H) return [p(["The sources could not be read. Reload to try again."])];
    var pick = barCollege(M), rows = pick ? H.rows.filter(function (r) { return r.college === pick.name; }) : H.rows;
    var at = huntAt(H);
    if (at) rows = [at].concat(rows.filter(function (r) { return r !== at; }));   /* the row the address names leads */
    return [at ? p(["Opened at one row, marked below: " + (at.college || "Statewide") + ", " + String(at.kind || "a hunt").replace(/_/g, " ")
        + (at.found_on ? ", found " + longDay(at.found_on) : "") + ". ", a("#commons/bar/sources", "Show every row")], "cmf-hunt-at-line") : null,
      barHead("sources", fmt(H.rows.length), [" sources COBI cannot read yet"]),
      HU ? p(["Reading them frees " + plural(HU.frees, "course", "courses") + "; " + fmt(HU.due) + " due for a recheck. ", el("a", { href: toBar("#collect/hunts"), "aria-label": "See full list of sources COBI cannot read yet", text: "See full list" })]) : null,
      pick ? p([fmt(rows.length) + " at " + pick.name + "."]) : null,
      rows.length ? barTable(JOB_NAMES["#collect/hunts"], [["College", "20%"], ["Reason", "40%"], ["Owner", "24%"], ["Recheck", "16%"]],
        rows.map(function (r) {
          var here = r === at;
          return el("tr", { id: huntRowId(r.key), "data-hunt": r.key || null, "aria-current": here ? "true" : null, cls: here ? "cmf-hunt-at" : null }, [
            el("th", { scope: "row", id: here ? "cmf-hunt-at-h" : null, tabindex: here ? "-1" : null, text: r.college || "TBA" }), el("td", { text: r.reason || "" }), el("td", { text: r.owner || "" }), el("td", { text: r.recheck_on || "TBA" })]);
        })) : null];
  }
  /* One hunt row's address (#commons/bar/sources/<row key>): a link that names a row opens the Sources tab at it. A key no
     row holds opens the tab as usual. */
  function huntAt(H) {
    var k = CBAR.tab === "sources" ? CBAR.sub : "";
    return k && H && H.rows ? H.rows.filter(function (r) { return r.key === k; })[0] || null : null;
  }
  function huntRowId(k) { return k ? "cmf-hunt-" + String(k).replace(/[^A-Za-z0-9_-]/g, "-") : null; }
  /* An address that names a view of the More tab shows that view: the bar scrolls past the tab's own lines to the row of
     views. The view may still be loading, so its place is made as tall as the bar first. */
  function showMoreView() {
    var bar = document.getElementById("cmf-cview"), host = document.getElementById("cmf-cview-cdc-more");
    if (!bar || !host || CBAR.tab !== "more" || !CBAR.sub) return;
    for (var n = host.parentNode; n && n !== bar.parentNode; n = n.parentNode) {
      if (n.scrollHeight <= n.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(n).overflowY)) continue;
      host.style.minHeight = n.clientHeight + "px";
      n.scrollTop += host.getBoundingClientRect().top - n.getBoundingClientRect().top;
      return;
    }
  }
  function showHuntAt(noFocus) {
    var H = CBAR.M && CBAR.M.huntsFile, at = huntAt(H), row = at ? document.getElementById(huntRowId(at.key)) : null;
    if (!row) return;
    var th = row.querySelector("th");
    /* The bar's body and its table each scroll on their own; each brings the row to its top, under the table head. */
    function go() {
      var bar = document.getElementById("cmf-cview");
      if (bar && bar.scrollIntoView) bar.scrollIntoView({ block: "nearest" });
      for (var n = row.parentNode; n && n !== bar && n !== document.body; n = n.parentNode) {
        if (n.scrollHeight > n.clientHeight + 1) {
          var head = n.querySelector && n.querySelector("thead"), d = row.getBoundingClientRect().top - n.getBoundingClientRect().top - (head && n.contains(head) ? head.offsetHeight : 0);
          if (Math.abs(d) > 1) n.scrollTop += d;
        }
      }
    }
    go();
    setTimeout(go, 0);
    if (!noFocus && th && th.focus) { try { th.focus({ preventScroll: true }); } catch (e) { th.focus(); } }
  }
  function barMorePanel(M) {
    var cdc = cdcChecks(M).checks.filter(function (x) { return x && x.ref === "cdc-credentials"; });
    var Cl = M.colleges || {};
    OPEN["cbar-more"] = OPEN["cbar-more"] || { Collect: true };
    return [cdc.length ? checksBody("cbar-more", { stages: { Collect: cdc } }) : null,
      p([el("strong", { text: "More collection detail: " }), a("#commons/bar/colleges", fmt(Cl.total) + "-college list")], "cmf-line"),
      el("div", { cls: "cmf-cview-cdc", id: "cmf-cview-cdc-more", "data-cdc-host": "more" })];
  }
  function barPanels(M) {
    var heads = barHeads(M);
    var out = {};
    BAR_TABS.forEach(function (t) {
      var k = t[0], kids = k === "colleges" ? barCollegesPanel(M) : k === "sources" ? barSourcesPanel(M) : k === "more" ? barMorePanel(M) : barSpecPanel(M, k, heads[k]);
      out[k] = [barCollegeLine(M, k)].concat(kids).filter(Boolean);
    });
    return out;
  }
  function flat(a) { return [].concat.apply([], a.map(function (x) { return Array.isArray(x) ? flat(x) : [x]; })); }
  function fillPanels(M) {
    var P = barPanels(M);
    BAR_TABS.forEach(function (t) {
      var box = document.getElementById("cmf-cview-" + t[0]);
      if (!box) return;
      box.textContent = "";
      /* Each tab leads with its own h3, so a check's h4 follows one (the bar's h2 is the head line). The tab above it already
         shows the word, so the heading is for a screen reader alone. */
      box.appendChild(el("h3", { cls: "cmf-vh cmf-cview-ph", text: t[1] }));
      flat(P[t[0]]).filter(Boolean).forEach(function (n) { box.appendChild(n); });
    });
  }
  function collectBar(M, opts) {
    opts = opts || {};
    CBAR.M = M; CBAR.noted = opts.onBar || null;
    CBAR.open = false; CBAR.tab = "colleges"; CBAR.sub = ""; CBAR.college = ""; CBAR.tail = ""; CBAR.h = 0;   /* a new draw is a new visit */
    var F = barFigures(M);
    var bar = el("section", { cls: "cmf cmf-sbbar cmf-sbbar-bottom cmf-cview", id: "cmf-cview", "aria-labelledby": "cmf-cview-h", "data-open": "false" });
    var grip = el("div", { cls: "cmf-cview-grip", id: "cmf-cview-grip", role: "separator", tabindex: "0", "aria-orientation": "horizontal", "aria-controls": "cmf-cview-body",
      "aria-label": "Resize the Collect view", "aria-valuemin": String(BAR_H.min), "aria-valuemax": String(barMax()) });
    var close = el("button", { type: "button", cls: "cmn-word cmf-cview-toggle", id: "cmf-cview-toggle", "aria-controls": "cmf-cview-body", text: "Close" });
    var C = M.cdc, pickId = "cmf-cview-pick";
    var select = el("select", { id: pickId, cls: "cmf-cview-pick" }, [el("option", { value: "", text: "All colleges" })].concat(C ? C.rows.slice().sort(function (x, y) { return x.name.localeCompare(y.name); }).map(function (r) {
      return el("option", { value: r.slug, text: r.name });
    }) : []));
    if (!C) select.setAttribute("disabled", "");
    select.addEventListener("change", function () { CBAR.college = select.value; openBar(CBAR.tab, { redraw: true }); });
    var head = el("div", { cls: "cmf-cview-head" }, [
      el("h2", { cls: "cmf-cview-h", id: "cmf-cview-h", text: "Collect detail" }),
      el("span", { cls: "cmf-cview-college" }, [el("label", { "for": pickId, text: "College " }), select]),
      el("span", { cls: "cmf-cview-asof", text: barAsOf(M) }), close]);
    var tabs = el("div", { cls: "cmf-cview-tabs", role: "tablist", "aria-label": "Collect detail tabs" }, BAR_TABS.map(function (t) {
      var b = el("button", { type: "button", role: "tab", cls: "cmn-word cmf-cview-tab", id: "cmf-cview-tab-" + t[0], "data-tab": t[0], "aria-controls": "cmf-cview-" + t[0], "aria-selected": "false", tabindex: "-1", text: barTabWords(F, t[0]) });
      b.addEventListener("click", function () { openBar(t[0], { focusTab: true }); });
      b.addEventListener("keydown", function (e) {
        var i = BAR_TABS.map(function (x) { return x[0]; }).indexOf(t[0]), n = BAR_TABS.length;
        var j = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i + n - 1) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
        if (j < 0) return;
        e.preventDefault();
        openBar(BAR_TABS[j][0], { focusTab: true });
      });
      return b;
    }));
    var panels = BAR_TABS.map(function (t) { return el("section", { cls: "cmf-cview-panel", id: "cmf-cview-" + t[0], "data-tab": t[0], role: "tabpanel", "aria-labelledby": "cmf-cview-tab-" + t[0], tabindex: "0", hidden: true }); });
    var body = el("div", { cls: "cmf-cview-body", id: "cmf-cview-body" }, [tabs].concat(panels));
    bar.appendChild(grip); bar.appendChild(head); bar.appendChild(body);
    close.addEventListener("click", function () { closeCollectBar({ push: true, focus: true }); });
    /* A college's name in a table narrows the view to that college, in place, and the per-college
       line opens that college in the Colleges tab. */
    body.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var l = e.target && e.target.closest ? e.target.closest('a[href^="#collect"], a[href^="#commons/bar/"]') : null;
      if (!l || l.hasAttribute("data-leave") || l.hasAttribute("data-newtab")) return;
      var h = l.getAttribute("href");
      e.preventDefault();
      if (/^#collect\/college\/[^\/]+$/.test(h)) { openBar(CBAR.tab, { college: decodeURIComponent(h.split("/")[2] || ""), redraw: true }); return; }
      var v = /^#commons\/bar\//.test(h) ? barParse(h) : barParse(collectToBar(h));
      if (v) openBar(v.tab, { sub: v.sub, college: v.college, tail: v.tail, push: true });
    });
    gripWire(grip, bar);
    return bar;
  }
  function barNarrow() {
    var bar = document.getElementById("cmf-cview");
    if (bar) bar.classList.toggle("cmf-cview-narrow", (window.innerWidth || 1280) < 900);
  }
  window.addEventListener("resize", function () { barNarrow(); if (CBAR.open) sizeBar(CBAR.h); });
  function sizeBar(h) {
    var bar = document.getElementById("cmf-cview"), grip = document.getElementById("cmf-cview-grip");
    if (!bar) return 0;
    CBAR.h = barClamp(h || (window.innerHeight || 800) * BAR_H.defShare);
    bar.style.height = CBAR.open ? CBAR.h + "px" : "";
    if (grip) { grip.setAttribute("aria-valuemax", String(barMax())); grip.setAttribute("aria-valuenow", String(CBAR.h)); grip.setAttribute("aria-valuetext", fmt(CBAR.h) + " pixels tall"); }
    return CBAR.h;
  }
  function gripWire(grip, bar) {
    grip.addEventListener("keydown", function (e) {
      var h = CBAR.h, to = e.key === "ArrowUp" ? h + BAR_H.step : e.key === "ArrowDown" ? h - BAR_H.step : e.key === "Home" ? BAR_H.min : e.key === "End" ? barMax() : null;
      if (to == null) return;
      e.preventDefault();
      sizeBar(to);
    });
    var down = window.PointerEvent ? "pointerdown" : "mousedown", move = window.PointerEvent ? "pointermove" : "mousemove", up = window.PointerEvent ? "pointerup" : "mouseup";
    grip.addEventListener(down, function (e) {
      if (e.button) return;
      e.preventDefault();
      var y0 = e.clientY, h0 = CBAR.h;
      function mv(ev) { sizeBar(h0 + (y0 - ev.clientY)); }
      function stop() { document.removeEventListener(move, mv); document.removeEventListener(up, stop); bar.classList.remove("cmf-cview-drag"); }
      bar.classList.add("cmf-cview-drag");
      document.addEventListener(move, mv);
      document.addEventListener(up, stop);
    });
  }
  /* openBar(tab, o): o.push adds a history step (so browser Back collapses it), o.focus lands on the tab, o.college
     picks a college (from an address). */
  function openBar(tab, o) {
    o = o || {};
    if (!CBAR.M) return false;
    var bar = document.getElementById("cmf-cview"), fresh = !bar;
    /* The view is built when a click opens it, below the page's cards, and leaves the page on Close: nothing sticks to
       the page while it is shut (Sam, 2026-12-03, 6:58 AM PT). */
    if (fresh) {
      CBAR.from = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;   /* Close puts the focus back on it */
      var main = CBAR.host && document.documentElement.contains(CBAR.host) ? CBAR.host : document.querySelector(".cmf-main");
      if (!main) return false;
      var keep = { tab: CBAR.tab, sub: CBAR.sub, college: CBAR.college, tail: CBAR.tail, h: CBAR.h };
      bar = collectBar(CBAR.M, { onBar: CBAR.noted });
      CBAR.tab = keep.tab; CBAR.sub = keep.sub; CBAR.college = keep.college; CBAR.tail = keep.tail; CBAR.h = keep.h;
      CBAR.fresh = true;
      main.appendChild(bar);
      if (bar.scrollIntoView) bar.scrollIntoView({ block: "nearest" });
    }
    var tab0 = CBAR.tab, sub0 = CBAR.sub, tail0 = CBAR.tail;
    CBAR.tab = barTabOk(tab) ? tab : "colleges";
    if (o.sub != null) CBAR.sub = String(o.sub || ""); else if (CBAR.tab !== tab0) CBAR.sub = "";
    if (o.tail != null) CBAR.tail = String(o.tail || ""); else if (CBAR.tab !== tab0 || o.college != null) CBAR.tail = "";
    var was0 = CBAR.college;
    if (o.college != null) CBAR.college = CBAR.M && CBAR.M.cdc && CBAR.M.cdc.rows.some(function (r) { return r.slug === o.college; }) ? o.college : "";
    var cdcMove = CDC_TABS[CBAR.tab] && (CBAR.tab !== tab0 || CBAR.sub !== sub0 || CBAR.tail !== tail0);
    var was = CBAR.open;
    CBAR.open = true;
    bar.setAttribute("data-open", "true");
    var sel = document.getElementById("cmf-cview-pick");
    if (sel) sel.value = CBAR.college;
    var drawn = fresh || o.redraw || (o.college != null && o.college !== was0) || ((CBAR.tab === "more" || CBAR.tab === "sources") && CBAR.sub !== sub0);
    if (drawn) { fillPanels(CBAR.M); barNarrow(); }
    BAR_TABS.forEach(function (t) {
      var on = t[0] === CBAR.tab, b = document.getElementById("cmf-cview-tab-" + t[0]), pn = document.getElementById("cmf-cview-" + t[0]);
      if (b) { b.setAttribute("aria-selected", on ? "true" : "false"); b.setAttribute("tabindex", on ? "0" : "-1"); }
      if (pn) { if (on) pn.removeAttribute("hidden"); else pn.setAttribute("hidden", ""); }
    });
    var mounted = drawn || cdcMove || !CDC_TABS[CBAR.tab] ? mountCdc() : null;
    sizeBar(CBAR.h);
    setBarAddress(!!o.push && !was);
    var f = o.focus || o.focusTab ? document.getElementById("cmf-cview-tab-" + CBAR.tab) : null;
    if (f && f.focus) f.focus();
    else if (CBAR.tab === "sources" && CBAR.sub && drawn) showHuntAt();
    if (CBAR.tab === "more" && CBAR.sub && drawn) Promise.resolve(mounted).then(showMoreView);
    return true;
  }
  function closeCollectBar(o) {
    o = o || {};
    var bar = document.getElementById("cmf-cview");
    if (!bar || !CBAR.open) return false;
    CBAR.open = false; CBAR.college = ""; CBAR.sub = ""; CBAR.tail = "";
    var X = CDC();
    if (X && X.unembed) X.unembed();
    bar.parentNode.removeChild(bar);
    if (!o.quiet) setBarAddress(!!o.push);
    /* What opened the bar has the focus again; over College Collections a press redraws the lists, so there it may be the open list's title. */
    var from = o.from || CBAR.from;
    if (!from || !document.documentElement.contains(from)) from = CBAR.host ? document.querySelector("#commons-root .ccol-tab[aria-current]") : null;
    if (o.focus && from && from.focus) from.focus();
    return true;
  }
  /* An address on the page already drawn: open the bar at its tab (and college), the focus on that tab when a press led here, or,
     leaving it, collapse it. */
  function barArrive(v, focus) {
    if (!v) return closeCollectBar({ quiet: true });
    return openBar(v.tab, { college: v.college || "", sub: v.sub || "", tail: v.tail || "", focusTab: !!focus });
  }
  /* A hand-over or a live read moved a figure: the open tabs draw again in place, the place kept. */
  function redrawBar(M) {
    if (M) CBAR.M = M;
    if (!M || !document.getElementById("cmf-cview")) return false;
    var F = barFigures(M);
    BAR_TABS.forEach(function (t) { var b = document.getElementById("cmf-cview-tab-" + t[0]); if (b) b.textContent = barTabWords(F, t[0]); });
    var f = document.activeElement, fid = f && f.id && document.getElementById("cmf-cview-body") && document.getElementById("cmf-cview-body").contains(f) ? f.id : "";
    fillPanels(M);
    mountCdc();
    if (fid) { var g = document.getElementById(fid); if (g && g.focus) g.focus(); }
    if (CBAR.open && CBAR.tab === "sources" && CBAR.sub) showHuntAt(true);   /* a redraw keeps the named row in sight */
    return true;
  }

  /* Everything the page reads, as its model. The Collect bar over College Collections (over()) asks for it lean: the files behind the
     Priority List, the Curate cards and the Connect cards stay unread, since only the bar and a course's panel are drawn. */
  function load(C, opts) {
    var lean = !!(opts && opts.lean);
    function readJobs(u) { return lean ? Promise.resolve(null) : readJson(u).then(null, function () { return null; }); }
    /* The local subject titles are their own read: a missing file reads TBA on the Subjects card, never a broken page. */
    var titles = readJobs(FILES.subjects);
    var heldCodes = readJobs(FILES.held);
    var readiness = readJobs(FILES.readiness);
    /* The curation series and the spend are their own reads too: either missing reads TBA where it is used. */
    var history = readJson(FILES.history).then(null, function () { return null; });
    var spend = readJobs(FILES.spend);
    var doubt = readJobs(FILES.doubt);
    var integ = readJson(FILES.integ).then(null, function () { return null; });
    var bots = readJobs(FILES.bots);   /* the Priority List's area bots; none read, the COBI chat line */
    var hunts = readJson(FILES.hunts).then(null, function () { return null; });   /* the Collect hunt rows (Sam, 2026-12-02) */
    var goals = readJson(FILES.goals).then(null, function () { return null; });   /* each card's 100 percent means line (Sam, 2026-12-02) */
    var folds = readJobs(FILES.folds);   /* the C-ID/CCN pattern folds (Sam, 2026-12-02) */
    var misfile = readJobs(FILES.misfile);   /* the courses held on Dec 22 (S864) */
    var mapped = readJobs(FILES.mapped);   /* ready to remint as mapped (#4414) */
    var pairs = readJobs(FILES.pairs);   /* the CR card's pair match (D11) */
    /* What only the job list needs, read whole before the model is handed over: the local codes with no common subject, Sam's rulings not yet
       filed and Sam's rulings on each held list. A missing file leaves its own job as the files give it. */
    function calm(r) { return r.then(null, function () { return null; }); }
    var jobFiles = lean ? null : Promise.all([calm(codesLoad()), calm(nosubjLoad()), calm(misfileRead()), calm(foldlookRead()), calm(foldretireRead()), calm(rulingsLoad()), calm(corRulingsLoad())]);
    return Promise.all([readJson(FILES.program), readJson(FILES.data), lean ? null : readJson(FILES.skills), titles, heldCodes, history, spend, readiness, doubt, integ, bots, null, hunts, goals, folds, mapped, pairs, misfile]).then(function (r) {
      var M = model(C, r[0], r[1], r[2], r[3], r[4], r[5], r[6]);
      M._heldFile = r[4] && r[4].totals ? r[4] : null;
      M.elumenGuest = elumenGuest(r[9], r[1]);
      if (r[8] && Array.isArray(r[8].cards)) { M.doubtFile = r[8].cards.filter(function (c) { return c && c.id; }).map(function (c) { return c.id; }); setDoubt(M, M.doubtFile); M.doubtN = r[8].cards.length; M.doubtBuilt = r[8].generated_at || null; }
      /* The rulings the build already filed (settled) stay Sam's acts on the doubt job, so its marker never waits on a
         live read and never leaves when the file is rebuilt (Sam, 2026-12-03, 5:58 AM PT). */
      M.doubtSettled = r[8] && Array.isArray(r[8].settled) ? r[8].settled.filter(function (x) { return x && x.id && x.at; }) : [];
      M.readiness = subjReadiness(r[7], r[3]);
      M.platforms = {}; M.allColleges = ((r[1] && r[1].colleges) || []).length || null;
      ((r[1] && r[1].colleges) || []).forEach(function (c) { if (c && c.platform) M.platforms[c.platform] = (M.platforms[c.platform] || 0) + 1; });
      /* A hunt row that names a job of its own ("job") stands on the Priority List by itself, so the sources COBI cannot read leave it
         out: here, in their view (commons_hunts.js) and in their job (commons_jobs.js). */
      M.huntsFile = r[12] && Array.isArray(r[12].rows) ? Object.assign({}, r[12], { rows: r[12].rows.filter(function (x) { return !x.job; }) }) : null;
      M.hunts = huntsOf(M.huntsFile);
      M.rowJobs = {}; (M.huntsFile ? r[12].rows : []).forEach(function (x) { if (x.job) M.rowJobs[x.job] = x; });
      M.integ = r[9] && Array.isArray(r[9].integrations) ? r[9] : null;
      M.goals = r[13] && r[13].cards ? r[13] : null;
      M.cdcWritten = r[1] && r[1].written_at || null;   /* the Collect bar's "as of" */
      M.lean = lean;   /* no jobs were read, so nothing drawn from this model may say what waits on a person: AI Assist says it */
      M.folds = foldsOf(r[14]);
      M.misfile = misfileOf(r[17]);
      M.mapped = mappedOf(r[15]);
      M.pairMatch = pairMatchOf(r[16]);
      M.foldsNotApplied = r[7] && r[7].folds_not_applied || null;   /* kb/_mid_readiness.py: folds whose course left its M-ID */
      if (r[10] && Array.isArray(r[10].bots)) BOTS = { bots: r[10].bots };
      if (lean) return M;
      return jobFiles.then(function (x) {
        if (x[0]) M.codes = x[0];
        if (x[1]) M.nosubj = x[1];
        M.misfileRulings = x[2]; M.foldlook = x[3]; M.foldretire = x[4];   /* Sam's filed rulings on each held list */
        if (M._heldFile) M.heldCodes = heldSplit(M._heldFile);   /* again, now that the rulings not yet filed are read */
        NOW.M = M;
        return M;
      });
    });
  }
  /* The Collect bar and a course's hand-over panel over College Collections (commons.js OVER; Sam, 2026-12-03: a click that opens a new
     view opens it in a side or bottom bar on the page). The bar and the panel are the page's own, over its lean model, and nothing else
     is drawn. o: host (the bar's place), address (what is under it, where Close goes back to), bar, course, onBar, onCourse. One read a
     visit; o.fresh reads again. */
  var LEAN = { reading: null, who: null };
  /* Who is signed in, as the hand-over asks it (commons_handover.js reviewer): "" when nobody is. */
  function signedAs() {
    var S = window.CPL_SESSION, s = S && typeof S.get === "function" ? S.get() : null;
    return s && s.email && (typeof S.isFresh !== "function" || S.isFresh(s) || s.refresh_token) ? String(s.email) : "";
  }
  function over(C, o) {
    var who = signedAs(), other = LEAN.who != null && LEAN.who !== who;
    LEAN.who = who;
    ensureCss();
    if (o.fresh || !LEAN.reading) { LEAN.reading = load(C, { lean: true }); LEAN.reading.then(null, function () { LEAN.reading = null; }); }
    return LEAN.reading.then(function (M) {
      UNDER.address = o.address || null; CBAR.host = o.host || null;
      if (CBAR.M !== M) { closeCollectBar({ quiet: true }); CBAR.M = M; }
      CBAR.noted = o.onBar || null;
      if (COURSE.M !== M) wireHandover(M, o); else COURSE.noted = o.onCourse || null;
      barArrive(o.bar || null, o.focus);
      if (other && o.bar) redrawBar(M);   /* signing in or out brings or takes a hand-over's form; a renewed sign-in redraws nothing, so nothing typed is lost */
      if (o.course) openCourse(o.course); else closeCourse();
      return M;
    });
  }
  /* The model load() finished last. A job reads its own rulings from it when its item carries no model. */
  var NOW = { M: null };
  /* The course panel (#commons/course/<control number>). A press on a course opens it in place: the address follows
     without a page move, and Close puts the address back. commons.js opens the course an arrival names and closes it
     when the address leaves (browser Back). */
  var COURSE = { noted: null };
  function setCourseAddress(key) {
    var h = key ? "#commons/course/" + encodeURIComponent(key) : CBAR.open ? "#" + barAddress() : underAddress();
    try { if (window.history && history.replaceState && location.hash !== h) history.replaceState(null, "", h); } catch (e) { /* the panel still opens */ }
    if (COURSE.noted) COURSE.noted(key || "");
  }
  function wireHandover(M, opts) {
    var H = HO();
    COURSE.noted = (opts && opts.onCourse) || null;
    if (!H) return;
    H.panel.set(H.coursesOf(M.hunt), { host: document.getElementById("tab-commons") || document.body, onAddress: setCourseAddress,
      home: function () { return document.querySelector("#commons-root .ccol-tab[aria-current]"); } });
    H.panel.onChange(function () { drawStanding(M); });
    drawStanding(M);
    COURSE.M = M;
  }
  function openCourse(key, from) {
    var H = HO();
    if (!H) return false;
    var cur = H.panel.current();
    if (cur && H.courseKey(cur) === String(key)) return true;   /* already open on it: what a person typed stays */
    return H.panel.open(key, from || null);
  }
  function closeCourse() { var H = HO(); if (H && H.panel.isOpen()) H.panel.close(); }

  /* The way back to the CPL Commons lives in commons_back.js, loaded on every page so an address opened cold carries
     its links without a visit to this tab first. */
  function backMod() { return window.CPL_COMMONS_BACK || null; }

  var CSS = [
    ".cmf .cmn-rule { margin:10px 0 10px; }",
    ".cmf .cmn-lede { font-size:1rem; }",
    ".cmf .cmn-sub { margin-top:4px; font-size:.9rem; }",
    ".cmf .cmn-lede { max-width:var(--cpl-measure,none); }",
    ".cmf-need-list { list-style:none; margin:0; padding:0; display:grid; gap:6px; }",
    ".cmf-need-list li { display:grid; gap:2px; min-width:0; overflow-wrap:anywhere; }",
    ".cmf-need-t { font-weight:600; }",
    "#cmf-cview th a, #cmf-cview td a { display:inline-block; min-height:24px; line-height:24px; }",
    ".cmf a { color:var(--cmn-link); text-underline-offset:3px; }",
    ".cmf a:hover { color:var(--cmn-heading); }",
    ".cmf a:focus-visible, .cmf button.cmn-word:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:3px; border-radius:2px; }",
    /* The Collect detail view: a bottom bar under the cards while it is open, the column's full width, its tabs at
       50vh, resizable from the grip on its top edge; it holds the bottom of the window while the page scrolls. Tokens only. */
    ".cmf-cview { position:sticky; bottom:0; z-index:6; margin-top:18px; display:flex; flex-direction:column; min-width:0; box-sizing:border-box; padding:8px 16px 10px; background:var(--cmn-dialog, var(--cmn-surface)); border:1px solid var(--cmn-line); border-top:4px solid var(--cmn-accent); border-radius:12px 12px 0 0; color:var(--cmn-ink); box-shadow:0 -4px 14px var(--cmn-shadow, rgba(0,0,0,.08)); }",
    ".cmf-cview-cdc { min-width:0; }",
    /* College Data Collection's side panel beside the view (Sam, 2026-11-23): the page gives up its width; 360px of the
       view always stays; below 900px the panel covers the view. */
    "@media (min-width: 900px) { .cmf-cdd-beside .ccol, .cmf-cdd-beside #cmn-over .cmf-cview { margin-right:min(var(--cmf-cdd-pw, 480px), calc(100vw - 360px)); } }",
    ".cmf-cview-grip { flex:none; height:12px; margin:-8px -16px 4px; cursor:ns-resize; touch-action:none; }",
    ".cmf-cview-grip:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:-2px; }",
    ".cmf-cview-grip::after { content:''; display:block; width:48px; height:4px; margin:4px auto 0; border-radius:2px; background:var(--cmn-line); }",
    ".cmf-cview-drag { user-select:none; }",
    ".cmf-cview-head { flex:none; display:flex; flex-wrap:wrap; align-items:center; gap:6px 16px; }",
    ".cmf-cview-h { margin:0; font-size:1rem; font-family:inherit; color:var(--cmn-heading); }",
    ".cmf-cview-asof { font-size:.9rem; color:var(--cmn-ink-2); }",
    ".cmf-cview-college { font-size:.9rem; color:var(--cmn-ink-2); min-width:0; max-width:100%; display:inline-flex; flex-wrap:wrap; align-items:center; gap:4px; }",
    ".cmf-cview-pick { font:inherit; min-height:24px; max-width:min(16rem, 100%); color:var(--cmn-ink); background:var(--cmn-surface); border:1px solid var(--cmn-line); border-radius:4px; }",
    ".cmf-cview-pick:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; }",
    ".cmf-cview-toggle { margin-left:auto; }",
    ".cmf-cview-body { flex:1 1 auto; min-height:0; display:flex; flex-direction:column; gap:8px; margin-top:8px; }",
    ".cmf-cview-body[hidden], .cmf-cview-grip[hidden], .cmf-cview-panel[hidden] { display:none; }",
    ".cmf-cview-tabs { flex:none; display:flex; flex-wrap:wrap; gap:4px 18px; }",
    ".cmf-cview-tab[aria-selected='true'] { font-weight:700; text-decoration-thickness:3px; color:var(--cmn-heading); }",
    /* Rows take their content's height and the panel scrolls: an auto row let a table's scroll region (whose least
       height is 0) shrink to nothing once the lines above it filled the panel, and the Sources table never showed. */
    ".cmf-cview-panel { flex:1 1 auto; min-height:0; overflow-y:auto; display:grid; grid-auto-rows:max-content; gap:10px; align-content:start; padding:4px 2px 8px; }",
    ".cmf-cview-panel:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; }",
    ".cmf-cview-panel p, .cmf-cview-panel ul { margin:0; max-width:var(--cpl-measure,none); }",
    ".cmf-cview-scroll { max-width:100%; overflow-x:auto; border:1px solid var(--cmn-line); border-radius:8px; background:var(--cmn-surface); }",
    ".cmf-cview-scroll:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; }",
    ".cmf-cview-table { width:100%; table-layout:fixed; border-collapse:collapse; font-size:.9rem; }",
    ".cmf-cview-table th, .cmf-cview-table td { text-align:left; vertical-align:top; padding:6px 8px; border-bottom:1px solid var(--cmn-line-soft); overflow-wrap:anywhere; }",
    ".cmf-cview-table thead th { color:var(--cmn-heading); background:var(--cmn-surface); }",
    /* A row the address names (#commons/bar/sources/<row key>): a rule beside it and the word line above say so. */
    ".cmf-cview-table tr.cmf-hunt-at > * { background:var(--cmn-pill-bg); }",
    ".cmf-cview-table tr.cmf-hunt-at > th { box-shadow:inset 4px 0 0 var(--cmn-accent); }",
    ".cmf-cview-table tr.cmf-hunt-at > th:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:-2px; }",
    "@media (max-width: 560px) { .cmf-cview { padding:8px 12px 10px; } .cmf-cview-head { gap:6px 10px; } .cmf-cview-pick { max-width:100%; } }",
    "@media (prefers-reduced-motion: reduce) { .cmf-cview { scroll-behavior:auto; } }",
    ".cmf-headline { margin:0; color:var(--cmn-ink-2); font-size:.95rem; font-variant-numeric:tabular-nums; }",
    ".cmf-vh { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); clip-path:inset(50%); white-space:nowrap; }",
    ".cmf-big { font-family:var(--cmn-serif); font-size:1.75rem; font-weight:700; color:var(--cmn-title); letter-spacing:-0.02em; margin-right:4px; }",
    ".cmf-stage-b { font:inherit; letter-spacing:inherit; text-transform:inherit; color:var(--cmn-link); background:none; border:0; padding:0; min-height:24px; line-height:24px; text-decoration:underline; text-underline-offset:3px; cursor:pointer; }",
    ".cmf-stage-b[aria-expanded='false']::after { content:' (show)'; } .cmf-stage-b[aria-expanded='true']::after { content:' (hide)'; }",
    ".cmf-stage-b:focus-visible, .cmf-check:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; border-radius:2px; }",
    ".cmf-check:focus { outline:none; }",
    ".cmf-stage { margin:14px 0 6px; font-size:.75rem; letter-spacing:.06em; text-transform:uppercase; color:var(--cmn-muted); border-bottom:2px solid var(--cmn-gold); padding-bottom:4px; }",
    ".cmf-check-h { margin:6px 0 4px; display:flex; flex-wrap:wrap; justify-content:space-between; gap:4px 12px; align-items:baseline; }",
    ".cmf-check-h > strong { color:var(--cmn-heading); }",
    ".cmf-check-fig { font-variant-numeric:tabular-nums; }",
    ".cmf-sub { margin:4px 0; color:var(--cmn-muted); font-size:.85rem; font-variant-numeric:tabular-nums; }",
    ".cmf-list { margin:4px 0; padding-left:18px; } .cmf-list li { margin:2px 0; } .cmf-list strong { color:var(--cmn-heading); }",
    ".cmf-act { margin:6px 0 0; display:flex; flex-wrap:wrap; gap:4px 16px; } .cmf-act-l { color:var(--cmn-muted); } .cmf-act a { display:inline-block; min-height:24px; line-height:24px; }",
    ".cmf-meter { height:8px; border-radius:999px; background:var(--cmn-track); overflow:hidden; }",
    ".cmf-meter i { display:block; height:100%; border-radius:999px; background:var(--cmn-accent); }",
    ".cmf-sub { font-size:.88rem; color:var(--cmn-heading); }",
    ".cmf-cdc-lines { padding-left:18px; } .cmf-cdc-lines li { margin-bottom:4px; }",
    ".cmf-topfix { margin:0; font-size:.92rem; color:var(--cmn-ink); }",
    ".cmf-stuck { overflow-wrap:anywhere; }",
    "@media print { .cmf-headline { break-after:avoid; } }",
    ".cmf-line { margin:0; color:var(--cmn-ink-2); max-width:var(--cpl-measure,none); }"
  ].join("\n");
  function ensureCss() {
    if (document.getElementById("cmf-css")) return;
    document.head.appendChild(el("style", { id: "cmf-css", text: CSS }));
  }

  window.CPL_COMMONS_FRONT = {
    load: load, over: over, model: model, phaseOne: phaseOne, KEYS: KEYS, botFor: botFor, JOB_NAMES: JOB_NAMES, confirmOf: confirmOf,
    jobItems: jobItems, orderJobs: orderJobs, jobOrder: jobOrder, gateOf: gateOf, orderState: orderState, orderFaults: orderFaults,
    GATE_METRICS: GATE_METRICS, rowActs: rowActs, jobRecheck: jobRecheck, WAITS: WAITS, waitsOnWho: waitsOnWho, jobRuling: jobRuling, JOB_QUESTION: JOB_QUESTION, confirmOpen: confirmOpen, foldsOf: foldsOf, jobNote: jobNote,
    needsModel: needsModel, openCourse: openCourse, closeCourse: closeCourse, heldSplit: heldSplit, GOAL_METRICS: GOAL_METRICS,
    NOT_MEASURED: NOT_MEASURED, JOB_CARD: JOB_CARD, rulingsLoad: rulingsLoad, rulingsAt: rulingsAt, rulingsApply: rulingsApply, heldRuled: heldRuled, ruledTail: ruledTail,
    actDay: actDay, jobActs: jobActs, jobStates: jobStates, cardStates: cardStates, JOB_STATES: JOB_STATES, nextNeed: nextNeed, RULED: RULED,
    BACK: (backMod() || {}).BACK || null,
    FILES: FILES, openBar: openBar, closeCollectBar: closeCollectBar, barArrive: barArrive,
    barAddress: barAddress, barFigures: barFigures, redrawBar: redrawBar, BAR_TABS: BAR_TABS,
    BAR_H: BAR_H, CBAR: CBAR, BAR_PROG_COL: BAR_PROG_COL, BAR_NOT_DONE: BAR_NOT_DONE
  };
  /* scripts/build_priority_items.js writes kb/status/priority_items.json from this same code on main (COBIx, Dec 2). */
  window.CPL_COMMONS_FRONT.foldlook = {
    FOLDLOOK: FOLDLOOK, key: foldlookKey, split: foldlookSplit, acts: foldlookActs, read: foldlookRead, merge: RULES.merge, fileOf: foldRulingsFile
  };
  window.CPL_COMMONS_FRONT.misfile = {
    MISFILE: MISFILE, of: misfileOf, split: misfileSplit, acts: misfileActs, line: misfileLine, ROUND: MISFILE_ROUND
  };
  window.CPL_COMMONS_FRONT.jobCard = jobCard;
  window.CPL_COMMONS_FRONT.nosubj = {
    NOSUBJ: NOSUBJ, of: nosubjOf, figures: nosubjFigures, metric: nosubjMetric, acts: nosubjActs, load: nosubjLoad
  };
  window.CPL_COMMONS_FRONT.capNames = capNames;
  window.CPL_COMMONS_FRONT.NOW = NOW;   /* the model the page drew last (tests read its live errors) */
  window.CPL_COMMONS_FRONT.PILLARS = PILLARS;
  /* The drop-when-ruled split (Clarity, 2026-12-07): Sam's numbered list and COBI's section. */
  window.CPL_COMMONS_FRONT.droplist = {
    awaitingSam: awaitingSam, splitJobs: splitJobs, parkedOf: parkedOf, longDay: longDay, sweepNote: sweepNote, COBI_STATE: COBI_STATE
  };
  window.CPL_COMMONS_FRONT.foldretire = {
    FOLDRETIRE: FOLDRETIRE, split: foldretireSplit, acts: foldretireActs, read: foldretireRead, merge: RULES.merge, fileOf: foldRulingsFile
  };
  window.CPL_COMMONS_FRONT.SITE = SITE;
})();
