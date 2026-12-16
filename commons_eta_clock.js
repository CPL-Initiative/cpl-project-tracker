// commons_eta_clock.js — the Commons ETA clock (#3360): when Phase 1 of College Data Collection would be done at the
// current pace, and what turning on a connection would do to that date.
//
// Sam, Nov 15, 2026 (relayed by COBIx on #3360): "show the chancellor, craig, and jory and have them see first hand how
// far the commons moonshot has come and what flipping certain levers would do to speed progress, lessen costs, and
// improved data integrity, currency, governance, and scalability." He approved COBIx's canvas mock to build as is
// (issue comment of 17:02Z, its source in the next comment, SHA-256 62d517f7...). This file ports that mock: the
// compact band (heading, college selector, big date with Soonest or Latest, the P1, P2 and P3 chips, the 30-day bars,
// Show costs, Assumptions) and the full clock under it (the phase switcher, the dates, how far we have come, the
// datasets of the phase, the levers, the moonshot plan and what is real and what is not dated).
//
// LIVE (Sam, S661: "add the 'College Collections ETA' widget to the College Data Collections tab and add a card to
// the cdc tab to open the full ETA in sidebar"): the band tops the college list (hook "top"), a card among the figures
// (hook "tiles") opens the full clock in the side panel (pane "clock", #collect/clock), and the clock keeps its own
// page at #collect/eta. The three share one set of picks for the visit.
//
// What it reads, committed files the site already serves (it WRITES NOTHING):
//   kb/status/program-requirements.json   the headline series: Active programs collected each day (complete, plus
//                                         collected with a gap noted or a confidence bar, Sam's Nov 28 rule). The
//                                         remaining work, the 7-day pace (Soonest), the 7 days before it (Latest) and
//                                         the daily bars, all in that one unit (Sam, 2026-11-30); a day the headline
//                                         marks counting_change is drawn and marked, and its rise in gaps noted stays
//                                         out of the pace (commons_program_records.js).
//   kb/status/commons_data.json           (commons_data.js passes it as M) the live read's statewide SLO, objective and
//                                         course counts, each college's counts, confidence, freshness.
//   kb/status/commons.json                the references' own counts, for the datasets table.
//   kb/status/cdc_integrations.json       the integrations by status.
//   kb/reference/industry_credential_skills.json   each credential's harvest day: the skills bars.
//   kb/status/commons_history.json        `outcomes`: the course SLO and objective counts on Active programs by
//                                         live-read day, stamped by every live read (kb/_build_commons_data_status.py,
//                                         Sam, 2026-11-30). Their daily rises are the SLO and objective bars and
//                                         their 7-day paces date SLOs and objectives, in the unit of what is left;
//                                         the fixed estimate stands only for a window that series cannot measure yet.
// Left off these bars (Sam, 2026-11-30): M-ID remints, subject rulings, exhibit curation and rereads of programs
// already collected. They do not finish Phase 1 collection; they belong to the curation clock.
// The census gap behind Unblock catalogs is the census's own (commons_data.json census_live, S755).
// Kept as the mock states them, each with its source (no committed series supplies them yet): the stalled shares
// behind the two Unblock chips (counted Nov 13), each connection's factor and start date (assumptions, shown in Assumptions), and the daily spend Sam pasted
// from billing (COBIx: a cost feed without billing credentials in the repo comes later).
//
// Every moved date is a projection, not a partner commitment, and says so. Picks last the view's visit; nothing is
// stored. Tokens only (the Commons --cmn roles and the CO palette below as --eta tokens). The controls that move the
// projected date are chips, as the mock draws them (Sam, S661); a control that opens or resets something is a word.
// Guard: tests/commons_eta_clock.test.js.
(function () {
  "use strict";

  var VIEW_KEY = "eta";
  var TITLE = "College Collections ETA";
  var LISTED = true;   // live (Sam, S661): the band tops College Data Collection, its card opens the full clock in the side panel
  var PANE_KEY = "clock";
  var FILES = { pr: "kb/status/program-requirements.json", refs: "kb/status/commons.json", integ: "kb/status/cdc_integrations.json",
    skills: "kb/reference/industry_credential_skills.json",
    billing: "kb/reference/model_spend_daily.json", sessions: "kb/status/session_spend.json", cre: "kb/reference/cre_weights.json",
    history: "kb/status/commons_history.json" };
  var ST = { pr: null, refs: null, integ: null, skills: null, billing: null, sessions: null, cre: null, history: null };
  var PLAN_URL = "https://github.com/CPL-Initiative/cpl-project-tracker/issues/3111#issuecomment-6808952144";
  /* The College Collections Plan, the plan drawn as one page in the CPL Library (Sam, S661). It opens in a new tab:
     it is a page of its own, wider than the side panel. */
  var PLAN_PAGE = "library/college-collections-plan/";
  var BRIEF_URL = "https://github.com/CPL-Initiative/cpl-project-tracker/issues/3360";

  /* ── constants the mock states, each with its source ── */
  /* The SLO and objective rate is measured from the daily count of course SLOs and objectives
     (kb/status/commons_history.json `outcomes`, one entry a live-read day, S755), by the program clock's own pace rule
     (CPL_PROGRAM_RECORDS.windows). Only a window that count cannot measure yet falls back to this fixed estimate
     (courses a night, from the RCCD, SDCCD and SAC outline receipts of Nov 13-15), and the page says so there. */
  var EST_DAILY = { soonest: 2530, latest: 550 };
  var PACE_CAP = 8;
  var DAYS = 30;
  /* The Active programs still without a passing record: the harvest gap census's own `gap`
     (kb/status/harvest_gap_census.json), as commons_data.json carries it in `census_live` (S755). base() reads it. */
  var CATALOG_GAP = null;
  function catalogFactor() { return CATALOG_GAP > 0 ? stalledFactor(CATALOG_GAP, CATALOG_BLOCK_PARTS.reduce(function (a, x) { return a + x.share; }, 0)) : 1; }
  var CATALOG_BLOCK_PARTS = [
    { id: "site", label: "Site or firewall block (2 colleges, 250 programs)", share: 250 },
    { id: "robots", label: "robots.txt rule (2 colleges, 116 programs)", share: 116 },
    { id: "ua", label: "Los Rios catalog address (4 colleges, 238 programs)", share: 238 },
    { id: "held", label: "Held for a person (3 colleges, 101 programs)", share: 101 }];
  /* The courses behind a blocked COR (S755): the "blocked" group of commons_data.json cor_needed, which
     kb/_cor_still_needed.py computes from the registry's census fields. base() fills both from M; until then the parts
     are empty and the figures read TBA. */
  var OUTLINE_BLOCK = null;
  var OUTLINE_BLOCK_PARTS = [];
  var BLOCK_WORDS = { sign_in: ["signin", "Curriculum system asks for a sign-in"], refused: ["refused", "Curriculum system refused the reader"],
    unreached: ["unreached", "Curriculum system did not answer"] };
  function outlineBlock(M) {
    var C = M && (M.cor || M.cor_needed), G = C && Array.isArray(C.groups) ? C.groups : null;
    var g = G ? G.filter(function (x) { return x.id === "blocked"; })[0] : null, none = G ? G.filter(function (x) { return x.id === "none_found"; })[0] : null;
    if (!g) { OUTLINE_BLOCK = null; OUTLINE_BLOCK_PARTS = []; return; }
    OUTLINE_BLOCK = { colleges: g.count, courses: g.courses, active: (C.headline || {}).active, none: none ? none.count : null,
      withOutcomes: g.colleges.filter(function (r) { return r.slo || r.obj; }).length };
    OUTLINE_BLOCK_PARTS = ["sign_in", "refused", "unreached"].map(function (k) {
      var rows = g.colleges.filter(function (r) { return r.access === k; }), n = rows.reduce(function (a, r) { return a + (r.courses || 0); }, 0);
      return rows.length ? { id: BLOCK_WORDS[k][0], label: BLOCK_WORDS[k][1] + " (" + (rows.length === 1 ? "1 college" : fmt(rows.length) + " colleges") + ", " + fmt(n) + " courses)", share: n } : null;
    }).filter(Boolean);
  }
  function blockWords() {
    var O = OUTLINE_BLOCK;
    if (!O) return "The courses behind a blocked course outline of record (COR) are TBA until the COR groups are read.";
    return "Course outlines of record (CORs) sit behind a sign-in, a refused page, or an unanswered curriculum-system host at " + fmt(O.colleges) + " colleges, covering "
      + fmt(O.courses) + " of the " + fmt(O.active) + " courses on programs active in COCI; " + (O.withOutcomes ? fmt(O.withOutcomes) + (O.withOutcomes === 1 ? " of those colleges has" : " of those colleges have") + " SLOs or objectives in our file." : "none of those colleges has an SLO or objective in our file yet.");
  }
  var NEAR_COMPLETE = 0.9;

  var CHIP_TIPS = {
    full: "Opens the full clock, with more detail on each collection, plus the College Collections Plan.",
    p1: "Phase 1 is what COBI collects itself today from public college catalogs and course outlines: programs, course requirements, program learning outcomes, course SLOs and objectives, and credential skills. That work is how we build the Commons.",
    p2: "Phase 2 is connecting to partner data sources so Commons can use official, shared files instead of collecting everything college by college. None of these partner connections is fully in place yet.",
    p3: "Phase 3 is live connections to college and Chancellor's Office systems, so Commons can stay current and cut double work. None of these integrations is connected yet.",
    comis: "The goal is to connect directly to COMIS for aggregate program and course data from the Chancellor's Office, so we wouldn't have to ask each college for those lists one by one. Not connected yet; we have loaded one file by hand.",
    coci: "The goal is to connect to COCI for the complete course and program dataset, so our copy stays complete and current. Not connected yet; we already have a saved copy.",
    cvc: "The goal is to get the data needed to link to CVC courses directly from program pages. Not connected yet.",
    ppm: "The goal is to show Program Pathways Mapper maps on program pages. Not connected yet.",
    assist: "The goal is to bring articulations in alongside credit for prior learning, so students can see a path to transfer to CSU, UC, and private universities. Not connected yet.",
    cloud: "The goal is to integrate real-time student aggregate and schedule data through Common Cloud. Not connected yet.",
    lakes: "The goal is to use the Chancellor's Office data lakes to fill gaps and confirm the data agree. Not connected yet.",
    cms: "The goal is a college curriculum-system connection that makes outlines, SLOs, and objectives more accurate, complete, efficient, and current. Not connected yet.",
    cccstart: "The goal is to get major data and aggregate student population and demographic data from CCCStart (totals only, not individual students). It can also help colleges know which military students gave permission for a Joint Services Transcript request. Not connected yet.",
    sis: "The goal is a college student-system connection that eliminates double work by letting records update both ways. Not connected yet.",
    unblockcatalogs: "Some college catalogs still cannot be read automatically: a site or firewall block at 2 colleges, a robots.txt rule at 2, and a user-agent block on the 4 Los Rios PDF catalogs. The November 13 count also holds 3 colleges whose program rules were waiting on a person that day (Los Medanos, Monterey Peninsula, and Los Angeles Valley); the team has since unparked all three. Together that was 11 colleges and 705 of the 5,751 programs active in COCI that still lacked a passing record on November 13. Unblocking would mean a path the named reader can use, so that stalled share can be read at the same pace as the rest.",
    get unblockoutlines() { return blockWords() + " Unblocking would mean a public COR view, or a college-granted login, so that stalled share can be read at the same pace as the rest."
      + (OUTLINE_BLOCK && OUTLINE_BLOCK.none != null ? " " + fmt(OUTLINE_BLOCK.none) + " other colleges have no COR source found yet; that is not the same as a measured login or block." : ""); },
    tworeads: "Right now COBI reads each college's course outlines once a day. Reading twice a day would collect SLOs and objectives about twice as fast. It costs very little because it doesn't use AI time.",
    assumptions: "Opens a short table of the pace and start-date assumptions used when you turn a connection on. These are projections, not partner commitments.",
    college: "Choose a college to see its own counts and an estimated finish date. All colleges (statewide) is the default.",
    nearly: "Shows only the colleges that are almost done with their program lists, so you can find them quickly. These are colleges that are 90% or more complete, or have only a few programs left."
  };
  var COST_TIP = "Daily spend: what the team paid for AI time each day, from the Claude Console account plus the Claude Code credit bought that day. Credit shows on the day it was bought, which can be a day before it is used.";
  var ASSUMPTIONS_INTRO = "We treat the remaining catalog work as three steps, based on the November 13 gap census: about 30% finding the list (1,699 programs had no list of their required courses that day, about 30% of the remaining gap), about 30% reading requirements, and about 40% confirming (units and coverage checks). When you turn a connection on, it is assumed to take over a share of those steps after its start date, which speeds the pace by the factor shown. Several connections multiply together, up to 8×. A connection only changes the date if it starts before the work would already be done. These are projections, not partner commitments.";

  var SERIES = [
    { id: "programs", title: "Catalog programs, course requirements, and program learning outcomes (PLOs)", daily: true },
    { id: "slo", title: "Course student learning outcomes (SLOs)", daily: true },
    { id: "objectives", title: "Course objectives", daily: true },
    { id: "skills", title: "Issuer-published credential skills", daily: true }];

  /* Each connection: its phase, its default start and factors (programs, SLOs, objectives), why, and the full clock's
     status, source and what it would replace. "tworeads" is the P1 cadence chip, apart from the connections. */
  function F(p, s, o) { return { programs: p, slo: s, objectives: o == null ? s : o, skills: 1 }; }
  var TWO_READS = { start: "now", factor: F(1, 2), why: "Reading each college's outlines twice a day, instead of once, would collect SLOs and objectives about twice as fast." };
  var LEVERS = [
    { id: "unblockcatalogs", name: "Unblock catalogs", short: "Unblock catalogs", phase: "1", start: "now", moves: true, status: "Assumption, start now", effects: ["speed"],
      get factor() { return F(catalogFactor(), 1); },
      get why() { return "The 705 programs behind those access holds (counted November 13) are treated as stalled" + (CATALOG_GAP > 0 ? ", " + Math.round(705 / CATALOG_GAP * 100) + "% of the " + fmt(CATALOG_GAP) + " programs active in COCI the latest gap census counts without a passing record" : "") + ". Unblocking lets them move at the same pace as the rest, about " + catalogFactor() + " times faster overall."; },
      get source() { return "program_source_registry catalog access, database count November 15, 2026 (census checked November 8); the latest harvest gap census (" + (CATALOG_GAP > 0 ? fmt(CATALOG_GAP) : "TBA") + " programs active in COCI without a passing record); the Southwestern College scout of November 12, 2026 (firewall); the harvest lane's November 13 list of three colleges then waiting on a person (Los Medanos, Monterey Peninsula, and Los Angeles Valley; unparked since November 28)."; },
      replaces: "Reading around site blocks, robots.txt rules, and user-agent refusals.",
      note: "This is an access assumption, not a partner feed. It moves the program-requirements date if the stalled share starts moving at the unblocked pace." },
    { id: "unblockoutlines", name: "Unblock course outlines", short: "Unblock course outlines", phase: "1", start: "now", factor: F(1, 1.09, 1.08), moves: true, status: "Assumption, start now", effects: ["speed"],
      get why() { return "The " + (OUTLINE_BLOCK ? fmt(OUTLINE_BLOCK.courses) : "TBA") + " courses behind a sign-in or a refused or unanswered outline system are treated as stalled. Unblocking lets them move at the same pace as the rest, about 1.09 times faster for SLOs and 1.08 times faster for objectives."; },
      get source() { return "The COR still needed groups in kb/status/commons_data.json, from the program_source_registry course-outline fields as the course outline census filled them, and the live course counts (" + (OUTLINE_BLOCK ? fmt(OUTLINE_BLOCK.active) : "TBA") + " courses on programs active in COCI). " + blockWords(); },
      replaces: "Collecting SLOs and objectives only where a public course outline of record (COR) or catalog page already opens.",
      note: "This moves the SLO and objectives dates. Phase 1 moves only if one of those collections is the last to finish." },
    { id: "comis", name: "COMIS Data Mart (public)", short: "COMIS", phase: "2", start: "2027-03-01", factor: F(1.1, 1), moves: true, status: "In progress", effects: ["speed", "cost", "integrity"],
      why: "An aggregate check against the Chancellor's Office file, not a replacement for the list itself.",
      source: "Integrations registry, November 15, 2026 (#3326). The public Program Course File was loaded by hand (PR #3239); the scheduled fetch has not yet succeeded.",
      replaces: "Asking each college for its program-course lists.",
      note: "A census written 10:04 AM PT on November 13, 2026 named 1,699 programs active in COCI with no closed list in that file, about 30% of the gap that day. The census has not been rerun. That count is context for an assumption, not a measured time saved." },
    { id: "coci", name: "COCI full dataset (scheduled export)", short: "COCI", phase: "2", start: "2027-07-01", factor: F(1.4, 1), moves: true, status: "Not dated, the snapshot is live", effects: ["speed", "currency", "scalability"],
      why: "A complete, current course and program list, with some confirmation automated. Unit checks would still take a pass.",
      source: "Integrations registry: coci is live as a saved snapshot. The API checklist row for a scheduled course and program export is planned, with no start date.",
      replaces: "Reading each college's course and program lists from its catalog alone.",
      note: "The v2 agreed plan already moved the COCI reload to Next. A scheduled export is the proposed step, not a dated commitment." },
    { id: "cvc", name: "CVC", short: "CVC", phase: "2", start: "2027-07-01", factor: F(1, 1), moves: false, status: "Not dated, parked", effects: ["currency"],
      why: "This mainly adds a new capability: linking to CVC courses from program pages. It is not assumed to speed the current collections.",
      source: "API checklist: planned, parked until access is in place.", replaces: "A feed of exchange offerings and equivalencies. None is in the repo.",
      note: "No remaining-work series is measured, so this lever does not move a collection date." },
    { id: "ppm", name: "Program Pathways Mapper", short: "PPM", phase: "2", start: "2027-07-01", factor: F(1.2, 1), moves: false, status: "Not dated", effects: ["speed", "scalability"],
      why: "Program maps would help us find and check program requirements a little faster.",
      source: "API checklist: planned. An access note was drafted October 17, 2026 and is not recorded as sent. Mapper hosts refuse automated reading.",
      replaces: "Hand-collecting term-by-term program maps. Four maps are committed; 60 colleges are on the public member list copied October 21, 2026.",
      note: "This lever would change map collection, which has no 7-day pace, so it does not move the program-requirements date." },
    { id: "assist", name: "ASSIST", short: "ASSIST", phase: "2", start: "2027-07-01", factor: F(1, 1), moves: false, status: "Not dated", effects: ["integrity"],
      why: "This mainly adds transfer articulations alongside credit for prior learning. It is not assumed to speed the current collections.",
      source: "API checklist: planned. An institutional API key is needed and is not recorded as requested. The v2 agreed plan already moved ASSIST to Next.",
      replaces: "A second signal for common courses and a CSU-transferable flag. No ASSIST harvest is in the repo today.",
      note: "No remaining-work series is measured, so this lever does not move a collection date." },
    { id: "cloud", name: "Common Cloud", short: "Cloud", phase: "3", start: "2028-07-01", factor: F(1, 1), moves: false, status: "Not dated, proposed", effects: ["currency", "governance", "scalability"],
      why: "This mainly adds real-time student totals and schedule data. It is not assumed to speed the current collections.",
      source: "API checklist: the four lakes (Unified Invoke, Ellucian Insights, Ellucian Aggregated Insights, InvokeClarity), all planned. Access has been asked for in #3310 and is not recorded as granted.",
      replaces: "Saved snapshots, once a lake feed is connected.", note: "No dated start, so this lever does not move a collection date." },
    { id: "lakes", name: "Chancellor's Office data lake", short: "Lakes", phase: "3", start: "2028-07-01", factor: F(1.1, 1), moves: false, status: "Not dated, proposed", effects: ["currency", "governance", "scalability"],
      why: "The data lakes would help fill gaps and confirm that our files agree.",
      source: "Registry (#3326): co_data_lake is proposed (Chancellor's Office data lake and dataset APIs). Access has been asked for in #3310 and is not recorded as granted.",
      replaces: "Saved snapshots: the July COCI copy and the one Fall 2025 COMIS course file.", note: "No dated start, so this lever does not move a collection date." },
    { id: "cms", name: "College CMS (curriculum system APIs)", short: "CMS", phase: "3", start: "2028-07-01", factor: F(1.5, 4), moves: false, status: "Not dated, proposed", effects: ["speed", "cost", "integrity", "currency"],
      why: "Reading outlines, SLOs, and objectives directly from the college curriculum system would be much faster than collecting them from public pages, and would help program requirements too.",
      source: "Registry: proposed. The repo records no college-level CMS connection; each college reads none known until MAP confirms which.",
      replaces: "Reading course outlines page by page, and the sign-in walls in front of outlines, SLOs, and objectives.",
      note: "This would change SLO and objectives collection, which have no 7-day pace, so it does not move the program-requirements date." },
    { id: "cccstart", name: "CCCStart", short: "CCCStart", phase: "3", start: "2028-07-01", factor: F(1, 1), moves: false, status: "Not connected yet", effects: ["speed"],
      why: "This mainly adds major and student-population totals (no individual students). It is not assumed to speed the current collections.",
      source: "Named for this clock on November 15, 2026. Not recorded as connected in the integrations registry (#3326).",
      replaces: "Colleges would not have a feed of which military students authorized a Joint Services Transcript request.",
      note: "Student-level data would flow to MAP, not COBI. This would mainly speed JST requests and CPL reach, not catalog collection, so it does not move the program-requirements date." },
    { id: "sis", name: "College SIS APIs", short: "College SIS", phase: "3", start: "2028-07-01", factor: F(1.1, 1), moves: false, status: "Not dated, not started", effects: ["governance", "scalability"],
      why: "A live student-system connection would help confirm records and cut double work.",
      source: "Registry: not started. The district profiles name each college's student information system (SIS) first.",
      replaces: "Not recorded per college today. Banner, Colleague, and PeopleSoft districts would connect through the Common Cloud lakes or their own APIs.",
      note: "No per-college remaining work is recorded, so this lever does not move a collection date." }];
  var START_OPTIONS = ["now", "2026-12-01", "2027-01-01", "2027-03-01", "2027-07-01", "2028-01-01", "2028-07-01", "2029-01-01"];

  /* Daily spend, from two committed files and never from billing credentials (COBIx's cost feed): the billing totals
     Sam pastes by hand (kb/reference/model_spend_daily.json: Console API by UTC day, Claude Code top-ups on the day
     credit was bought, a note on a day, the partial days), and what the sessions themselves wrote on their handoffs'
     Spend: lines (kb/status/session_spend.json, which pages.yml builds at deploy with kb/_build_session_spend.py). The two meters do not match, so the
     sessions' figure is shown beside the billing total, never added to it. */
  function bill() { return ST.billing || {}; }
  function apiCost(d) { var a = bill().api || {}; return typeof a[d] === "number" ? a[d] : null; }
  function topups(d) { var t = bill().topups || {}; return Array.isArray(t[d]) ? t[d] : null; }
  function dayNote(d) { return (bill().notes || {})[d] || ""; }
  function partialDay(d) { return (bill().partial || []).indexOf(d) >= 0; }
  function sessionDay(d) { var b = (ST.sessions || {}).by_day || {}; return b[d] || null; }
  /* The extraction runs' own cost by the day each read started (kb/_build_spend_daily.py, S678): measured, never pasted,
     and shown beside the billing total, never added to it. */
  function runnerDay(d) { var r = bill().runner || {}; return typeof r[d] === "number" ? r[d] : null; }
  var COST_CAP = 1500;
  /* Cost per CRE (Sam, 2026-11-17, S678): 1 CRE = one course outline row, one program record = 15 CRE (a record with
     gaps noted counts in full), weights fixed for Phase 1 in kb/reference/cre_weights.json. CREs by day come from the
     live read's load counts (live.by_day: outline rows and program records by the UTC day they were loaded); dollars by
     day are the billing figures where Sam pasted them, else the measured runs' and sessions' own figures. Both over the
     same days. */
  function dayDollars(d) {
    if (hasSpend(d)) return { usd: spend(d), from: "billing" };
    var r = runnerDay(d), sd = sessionDay(d), m = (r || 0) + ((sd && sd.usd) || 0);
    return r != null || (sd && sd.sessions) ? { usd: m, from: "measured" } : null;
  }
  function creWindow(M, asOf) {
    var cfg = ST.cre, bd = M && M.live && M.live.by_day;
    if (!cfg || !cfg.weights) return { tba: "the file of CRE weights could not be read" };
    if (!bd) return { tba: "the daily load counts arrive with the next database count" };
    var w = cfg.weights, n = cfg.window_days || 7, cre = 0, usd = 0, days = 0, measured = 0, last = asOf;
    for (var k = 0; k < n; k++) {
      var d = dstr(last - k), rows = (bd.outline_rows || {})[d] || 0, recs = (bd.program_records || {})[d] || 0, $ = dayDollars(d);
      cre += rows * (w.course_outline_row || 0) + recs * (w.program_record || 0);
      if ($) { usd += $.usd; days++; if ($.from === "measured") measured++; }
    }
    return { from: last - n + 1, to: last, cre: cre, usd: usd, per: cre > 0 && days ? usd / cre : null, days: days, measured: measured, n: n, base: cfg.baseline };
  }
  /* The CRE spelled out where it first shows (COBIx on #3510, A1): the unit in words, both weights. */
  var CRE_DEF = "A CRE (collected record equivalent) is the unit we price collection in: one course outline row counts 1, and one program's requirements count 15, a record with gaps noted counting in full.";
  /* A stamp in Pacific time, in words ("Nov 18, 2026, 3:45 AM Pacific time"), never "21:57Z" (COBIx on #3510, A5). */
  function pacific(v) {
    var d = new Date(v);
    if (isNaN(d.getTime())) return "on a date the file does not give";
    try { return d.toLocaleString("en-US", { timeZone: "America/Los_Angeles", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) + " Pacific time"; }
    catch (e) { return d.toDateString(); }
  }
  function creWords(X) {
    if (X.tba) return CRE_DEF + " Cost per CRE: TBA (" + X.tba + ").";
    var span = shortDate(X.from) + " to " + shortDate(X.to);
    var b = X.base, base = b ? " Baseline, " + (b.from && b.to ? shortDate(dnum(b.from)) + " to " + shortDate(dnum(b.to)) + ", 2026" : "an earlier week") + ": about " + fmt(b.cre) + " CRE at about $" + b.usd_per_cre[0].toFixed(2) + " to $" + b.usd_per_cre[1].toFixed(2) + " per CRE." : "";
    if (X.per == null) return CRE_DEF + " Cost per CRE, " + span + ": TBA (" + (X.cre ? "no dollars recorded for these days" : "no CRE collected") + ")." + base;
    return CRE_DEF + " Cost per CRE, " + span + ": $" + X.per.toFixed(2) + " ($" + Math.round(X.usd).toLocaleString("en-US") + " over " + fmt(X.cre) + " CRE; dollars on " + X.days + " of " + X.n + " days"
      + (X.measured ? ", " + X.measured + " of them from the reading jobs' and sessions' own figures, the rest from the account totals pasted by hand" : ", from the account totals pasted by hand") + ")." + base;
  }

  /* ── dates: whole UTC days, as yyyy-mm-dd ── */
  function dnum(s) { var p = String(s).split("-"); return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000; }
  function dstr(n) { return new Date(n * 86400000).toISOString().slice(0, 10); }
  function longDate(n) { return new Date(n * 86400000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }); }
  function shortDate(n) { return new Date(n * 86400000).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }); }
  function monthYear(n) { return new Date(n * 86400000).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }); }
  function fmt(n) { return n == null ? "" : Number(n).toLocaleString("en-US"); }
  function usd(v) { return "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function factorWord(n) {
    var r = Math.round(n * 100) / 100, s = r.toFixed(2);
    if (/00$/.test(s)) s = String(Math.round(r)); else if (/0$/.test(s)) s = r.toFixed(1);
    return s + "×";
  }
  function joinNames(a) { return a.length < 2 ? (a[0] || "") : a.length === 2 ? a[0] + " and " + a[1] : a.slice(0, -1).join(", ") + ", and " + a[a.length - 1]; }
  function pctWord(p, a) {
    if (a <= 0) return "100%";
    var r = Math.round(1000 * p / a) / 10;
    return (Number.isInteger(r) ? r : r.toFixed(1)) + "%";
  }
  function leftWord(n) { return n === 1 ? "1 program left" : fmt(n) + " programs left"; }

  /* ── the model, from the committed files ── */
  function headlineSeries(pr) {
    var byDay = {};
    ((pr && pr.headline) || []).forEach(function (h) { if (h && h.day && typeof h.complete === "number") byDay[h.day] = h; });
    return byDay;
  }
  function skillsByDay(sk) {
    var out = {};
    ((sk && sk.credentials) || []).forEach(function (c) {
      if (!c || !c.harvested_on) return;
      var o = out[c.harvested_on] || (out[c.harvested_on] = { skills: 0, creds: 0 });
      o.skills += (c.skills || []).length; o.creds += 1;
    });
    return out;
  }
  /* The SLO and objective rise at each live-read day against the read before it (kb/status/commons_history.json
     `outcomes`), in courses on programs active in COCI, the unit of what is left. {dayN: {slo, obj, since}}. */
  function outcomeRises(H) {
    var O = (H && H.outcomes) || {}, days = Object.keys(O).filter(function (d) { return Array.isArray(O[d]) && typeof O[d][0] === "number" && typeof O[d][1] === "number"; }).sort(), out = {};
    for (var i = 1; i < days.length; i++) out[dnum(days[i])] = { slo: O[days[i]][0] - O[days[i - 1]][0], obj: O[days[i]][1] - O[days[i - 1]][1], since: dnum(days[i - 1]) };
    return out;
  }
  /* The window's largest SLO rise, so a pace that holds one afternoon's loads says so beside the bar that shows it. */
  function bigDay(rises, w) {
    if (!w) return null;
    var best = null;
    for (var n = w[0] + 1; n <= w[1]; n++) { var r = rises[n]; if (r && (!best || r.slo > best.slo)) best = { day: n, slo: r.slo, obj: r.obj }; }
    return best;
  }
  function stalledFactor(total, stalled) { return stalled <= 0 || total <= stalled ? 1 : Math.round(total / (total - stalled) * 100) / 100; }

  /* Everything the clock draws that comes from a file; null where the headline series cannot date a pace. */
  function base(M, pr, sk) {
    /* The program-records figure is the Commons front page's, computed once (commons_program_records.js, #3566): the
       target leaves out the programs set aside, college to confirm, and a missed build day never blanks a pace (COBIx on #3371). */
    var PRG = window.CPL_PROGRAM_RECORDS, R = PRG ? PRG.compute(pr) : null;
    if (!R) return null;
    var H = headlineSeries(pr), asOf = R.lastN, at = function (n) { var x = H[dstr(n)]; return x ? x.complete : null; };
    var d7 = R.fromN, d14 = R.prevFromN;
    var live = (M && M.live) || {}, st = live.statewide || {}, oc = st.outcomes || {}, pc = st.program_courses || {};
    var universe = pc.active_courses || 0;
    CATALOG_GAP = M && M.census_live && typeof M.census_live.gap === "number" ? M.census_live.gap : null;
    outlineBlock(M);
    /* Course SLOs and objectives: each window's measured rate a night where the daily count can date it, else the
       fixed estimate for that window alone. */
    var OC = PRG.outcomes ? PRG.outcomes(ST.history) : null, rate = { slo: {}, objectives: {} }, measured = {}, owin = {};
    ["soonest", "latest"].forEach(function (m) {
      var ws = OC && OC.sloPace, wo = OC && OC.objPace;
      var rs = ws ? (m === "soonest" ? ws.pace : ws.prevPace) : null, ro = wo ? (m === "soonest" ? wo.pace : wo.prevPace) : null;
      measured[m] = rs != null && ro != null;
      rate.slo[m] = measured[m] ? rs : EST_DAILY[m];
      rate.objectives[m] = measured[m] ? ro : EST_DAILY[m];
      owin[m] = !measured[m] ? null : m === "soonest" ? [ws.fromN, ws.lastN] : [ws.prevFromN, ws.fromN];
    });
    var bySkill = skillsByDay(sk), bars = [], pday = {}, orise = outcomeRises(ST.history);
    (R.days || []).forEach(function (d) { pday[d.n] = d; });
    for (var n = asOf - DAYS + 1; n <= asOf; n++) {
      var s = bySkill[dstr(n)] || { skills: 0, creds: 0 }, d = pday[n] || null, o = orise[n] || null;
      bars.push({ day: n,
        /* Programs, in collected: newly complete, newly counted as collected (a gap noted or a confidence bar), and
           whether a counting rule moved the day (drawn hatched, kept out of the pace). */
        programs: d ? d.collected : null, complete: d ? d.complete : null, counted: d ? d.counted : null,
        change: d ? d.countingChange : "", paced: d ? d.paced : null, since: d ? d.since : null,
        /* SLOs and objectives, in courses on Active programs: the rise since the live read before. */
        slo: o ? o.slo : null, obj: o ? o.obj : null, outSince: o ? o.since : null,
        skills: s.skills, creds: s.creds });
    }
    return {
      asOf: asOf, written: (pr && pr.written_at) || "", active: R.active, complete: R.complete, remaining: R.left, target: R.target, setAside: R.setAside,
      collected: R.collected, gapsNoted: R.gapsNoted || 0, unit: R.unit || "complete", changes: R.countingChanges || 0,
      pace: { soonest: R.gain, latest: R.prevGain },
      span: { soonest: R.span, latest: R.prevSpan },
      /* The days each window averages, so the page can say them (COBIx's S678 list, item 1c). */
      window: { soonest: d7 == null ? null : [d7, asOf], latest: d14 == null ? null : [d14, d7] },
      slo: { have: oc.slo_courses_on_active || 0, universe: universe }, obj: { have: oc.objective_courses_on_active || 0, universe: universe },
      liveAt: live.read_at || "", bars: bars, colleges: collegeRows(M),
      outRate: rate, outMeasured: measured, outWindow: owin, outDays: OC ? OC.days : 0, catalogGap: CATALOG_GAP,
      outBig: { soonest: bigDay(orise, owin.soonest), latest: bigDay(orise, owin.latest) }
    };
  }
  function collegeRows(M) {
    var L = ((M && M.live) || {}).colleges || {};
    return ((M && M.colleges) || []).map(function (c) {
      var lv = L[String(c.id)];
      if (!lv) return null;
      var pg = lv.programs || {}, rc = lv.records || {}, oc = lv.outcomes || {}, pc = lv.program_courses || {};
      var a = pg.active || 0, p = Math.min(a, rc.active_passing || 0), q = c.slo_queue || {};
      return { slug: c.slug || String(c.id), name: c.name, district: c.district || "", a: a, p: p, r: a - p, pl: rc.active_with_plos || 0,
        c: pc.active_courses || 0, sl: oc.slo_courses_on_active || 0, o: oc.objective_courses_on_active || 0,
        sn: q.state === "none" || q.state === "held", on: c.objectives_printed === false };
    }).filter(Boolean).sort(function (x, y) { return x.name.localeCompare(y.name); });
  }
  /* A window's pace in words: its count and its days, or why it cannot date (a fall reads apart from a gap). */
  function paceWords(B, m) {
    var n = B.pace[m], d = B.span[m];
    if (n == null) return "a pace the daily count cannot date";
    if (n <= 0) return "no net progress (" + fmt(n) + " in " + d + " days)";
    return fmt(n) + " collected in " + d + " days";
  }
  /* The days a window averages, in plain words: "the pace of Nov 10 to 17" (or "Oct 28 to Nov 3" across a month). */
  function paceDays(B, m) {
    var w = B.window && B.window[m];
    if (!w) return "a pace the daily count cannot date";
    var a = shortDate(w[0]), b = shortDate(w[1]), same = a.split(" ")[0] === b.split(" ")[0];
    return "the pace of " + a + " to " + (same ? b.split(" ")[1] : b);
  }
  /* The SLO and objective rate, said as what it is: the measured pace of its days, or, where the daily count cannot
     date that window yet, a fixed estimate (S755). */
  function outDays(B, m) {
    var w = B.outWindow && B.outWindow[m];
    if (!w) return null;
    var a = shortDate(w[0]), b = shortDate(w[1]), same = a.split(" ")[0] === b.split(" ")[0];
    return a + " to " + (same ? b.split(" ")[1] : b);
  }
  function rateWords(B, m) {
    if (B.outMeasured && B.outMeasured[m])
      return "course student learning outcomes (SLOs) and objectives at their measured pace of " + outDays(B, m) + " (about " + fmt(Math.round(B.outRate.slo[m])) + " SLOs and " + fmt(Math.round(B.outRate.objectives[m])) + " objectives a night" + bigWords(B, m) + ")";
    return "a fixed estimate of about " + fmt(EST_DAILY[m]) + " courses a night for course student learning outcomes (SLOs) and objectives, not a measured rate, until their daily count holds a measured week";
  }
  /* A window whose largest day holds half its rise or more is said, since one afternoon's loads are not a typical night. */
  function bigWords(B, m) {
    var b = B.outBig && B.outBig[m], tot = B.outRate.slo[m] * ((B.outWindow[m][1] - B.outWindow[m][0]) || 1);
    if (!b || !(b.slo > 0) || !(tot > 0) || b.slo < tot / 2) return "";
    return "; " + shortDate(b.day) + " alone added " + fmt(b.slo) + " SLOs and " + fmt(b.obj) + " objectives, the bar that shows it";
  }
  function outSentence(B) {
    if (B.outMeasured.soonest && B.outMeasured.latest)
      return "Course SLOs and objectives are dated from their daily count the same way: Soonest uses " + rateWords(B, "soonest") + ", Latest " + rateWords(B, "latest") + ".";
    return "Course SLOs and objectives are dated from their daily count where it holds a measured week; elsewhere their rates are fixed estimates (about " + fmt(EST_DAILY.soonest) + " or " + fmt(EST_DAILY.latest) + " courses a night), not measured, and those dates are estimates.";
  }
  function nearComplete(c) { if (c.a <= 0) return c.r <= 0; var f = c.p / c.a; return f >= NEAR_COMPLETE || (c.r <= 8 && f >= 0.85); }

  /* The pace model, ported from the mock: each connection on applies its factor from its start day; factors multiply,
     capped at 8 times the base pace; a connection starting after the work would be done changes nothing. */
  function finish(remaining, daily, effects, asOf) {
    var baseDay = daily > 0 ? asOf + Math.ceil(remaining / daily) : (remaining <= 0 ? asOf : null);
    if (remaining <= 0) return { day: asOf, moved: false };
    if (!(daily > 0)) return { day: null, moved: false };
    var fx = effects.filter(function (e) { return e.factor > 1; }).sort(function (a, b) { return a.start - b.start; });
    if (!fx.length) return { day: baseDay, moved: false };
    var rem = remaining, t = asOf, pace = daily, i = 0;
    while (i < fx.length && fx[i].start <= t) { pace = Math.min(daily * PACE_CAP, pace * fx[i].factor); i++; }
    while (i < fx.length && rem > 0) {
      var wait = fx[i].start - t;
      if (wait > 0) {
        if (pace * wait >= rem) { var d = t + Math.ceil(rem / pace); return { day: d, moved: d !== baseDay }; }
        rem -= pace * wait; t = fx[i].start;
      }
      while (i < fx.length && fx[i].start === t) { pace = Math.min(daily * PACE_CAP, pace * fx[i].factor); i++; }
    }
    var end = rem <= 0 ? t : t + Math.ceil(rem / pace);
    return { day: end, moved: end !== baseDay };
  }
  function startDay(s, asOf) { return s === "now" ? asOf : dnum(s); }
  function effects(S, series, asOf, withTwoReads) {
    var out = [];
    if (withTwoReads && S.twoReads) out.push({ start: asOf, factor: TWO_READS.factor[series], id: "tworeads" });
    LEVERS.forEach(function (l) { if (S.on[l.id]) out.push({ start: startDay(S.start[l.id], asOf), factor: S.factors[l.id][series], id: l.id }); });
    return out;
  }
  function lateHint(day, fx) {
    if (day == null) return null;
    var act = fx.filter(function (e) { return e.factor > 1; });
    var late = act.filter(function (e) { return e.start >= day; });
    if (!late.length) return null;
    return (act.length > late.length ? "Some of these connections start" : "These connections start") +
      " after this date, so they don't change it. You can change a start date in the chip or under Assumptions, or try Latest.";
  }
  /* The Phase 1 date: the latest of programs, course SLOs and course objectives (a college dates its programs only). */
  function phase1(B, S, college) {
    var mode = S.mode, asOf = B.asOf, fxP = effects(S, "programs", asOf, false);
    var dailyP = B.pace[mode] == null ? 0 : B.pace[mode] / B.span[mode];
    if (college) dailyP = B.active > 0 ? dailyP * college.a / B.active : 0;
    var remP = college ? college.r : B.remaining;
    var parts = [{ id: "programs", name: "programs and requirements", est: false, now: finish(remP, dailyP, fxP, asOf), was: finish(remP, dailyP, [], asOf), fx: fxP }];
    if (!college) {
      ["slo", "objectives"].forEach(function (k) {
        var have = k === "slo" ? B.slo : B.obj, fx = effects(S, k, asOf, true), rem = Math.max(0, have.universe - have.have);
        var r = B.outRate[k][mode];
        parts.push({ id: k, name: k === "slo" ? "course SLOs" : "course objectives", est: !B.outMeasured[mode],
          now: finish(rem, r, fx, asOf), was: finish(rem, r, [], asOf), fx: fx });
      });
    }
    function latest(key) {
      var dated = parts.filter(function (p) { return p[key].day != null; });
      if (!dated.length) return { day: null, setters: [], est: false };
      var max = Math.max.apply(null, dated.map(function (p) { return p[key].day; }));
      var setters = dated.filter(function (p) { return p[key].day === max; });
      return { day: max, setters: setters, est: setters.some(function (p) { return p.est; }) };
    }
    var now = latest("now"), was = latest("was");
    return { parts: parts, day: now.day, setters: now.setters, est: now.est, mode: mode, noProgress: B.pace[mode] != null && B.pace[mode] <= 0 && B.remaining > 0, moved: now.day != null && was.day != null && now.day !== was.day,
      late: lateHint(now.day, parts.reduce(function (a, p) { return a.concat(p.fx); }, [])) };
  }

  /* ── the words ── */
  function startWords(s, asOf) { return s === "now" ? "now" : monthYear(dnum(s)); }
  function assumes(f, s, asOf) {
    var when = s === "now" ? "starting now" : "starting about " + startWords(s, asOf), parts = [];
    if (f.programs > 1) parts.push("about " + factorWord(f.programs) + " faster on catalog programs");
    if (f.slo > 1 && f.slo === f.objectives) parts.push("about " + factorWord(f.slo) + " faster on SLOs and objectives");
    else {
      if (f.slo > 1) parts.push("about " + factorWord(f.slo) + " faster on course SLOs");
      if (f.objectives > 1) parts.push("about " + factorWord(f.objectives) + " faster on course objectives");
    }
    if (!parts.length) return "Assumes: no speedup on the current collections (1.0×). This adds a new capability, " + when + ".";
    return "Assumes: " + (parts.length === 1 ? parts[0] : parts.length === 2 ? parts[0] + ", and " + parts[1] : parts.slice(0, -1).join(", ") + ", and " + parts[parts.length - 1]) + ", " + when + ".";
  }
  function leverTip(id, f, s, asOf) { return CHIP_TIPS[id] + " " + assumes(f, s, asOf) + " This is a projection, not a partner commitment."; }
  function paceTip(mode) {
    return mode === "soonest"
      ? "This is the earlier Phase 1 date, based on a recent week when we finished a lot of programs, and a faster estimate for SLOs and objectives. Click to see the later date, from a slower week. The big date is when the last of those collections would finish. This is a projection, not a promise."
      : "This is the later Phase 1 date, based on a recent slower week, and a slower estimate for SLOs and objectives. Click to see the earlier date, from a faster week. The big date is when the last of those collections would finish. This is a projection, not a promise.";
  }
  function dateTip(P, college) {
    var lines = college
      ? ["This is the estimated date when Phase 1 work would be done at " + college.name + ", using the latest of the collections we can date for this college."]
      : ["Phase 1 is done when the last of these collections finishes: programs and requirements, course SLOs, and course objectives.",
         "Credential skills are part of Phase 1 too, but we don't have a remaining count for them, so they don't set this date."];
    if (P.day == null) { lines.push("There isn't enough pace data to estimate a date yet."); return lines.join(" "); }
    var who = joinNames(P.setters.map(function (s) { return s.name; }));
    if (P.est) {
      lines.push("The date you see is set by " + who + ", estimated to finish on " + longDate(P.day) + ", which is later than the other collections we can date.");
      lines.push("That date is an estimate because it comes from course SLOs or course objectives, whose daily count does not yet hold a measured week.");
    } else lines.push("The date you see is set by " + who + ", projected to finish on " + longDate(P.day) + ", which is later than the other collections we can date.");
    var det = P.parts.filter(function (p) { return p.now.day != null; }).map(function (p) { return p.name + ": " + longDate(p.now.day) + (p.est ? " (estimate)" : ""); }).join(". ");
    if (det) lines.push(det + ".");
    lines.push("This is a projection, not a promise.");
    return lines.join(" ");
  }
  var COLLEGE_AS_OF = "These counts are from the database count and may be a little behind the statewide total.";
  function collegeDateTip(c, mode) {
    var pace = mode === "soonest" ? "a recent faster week" : "a recent slower week";
    if (c.r <= 0) return "All programs active in COCI at " + c.name + " are done in the database count's counts. " + COLLEGE_AS_OF;
    if (nearComplete(c)) return "At " + c.name + ", " + fmt(c.p) + " of " + fmt(c.a) + " programs active in COCI are done (" + pctWord(c.p, c.a) + "). " + fmt(c.r) + " remain. We don't have a daily pace just for this college, so a calendar date would be an estimate from its share of statewide progress in " + pace + ". " + COLLEGE_AS_OF;
    return "At " + c.name + ", " + fmt(c.r) + " of " + fmt(c.a) + " programs active in COCI remain. We don't have a daily pace just for this college, so this date is an estimate from its share of statewide progress in " + pace + ". " + COLLEGE_AS_OF;
  }
  function seriesTip(id, B, S, P, college) {
    if (college) {
      var c = college;
      if (id === "programs") return "At " + c.name + ", " + fmt(c.p) + " of " + fmt(c.a) + " programs active in COCI are done (" + pctWord(c.p, c.a) + ", " + leftWord(c.r) + "). " + fmt(c.pl) + " of those programs have learning outcomes. We don't have a daily pace just for this college, so the finish date is an estimate from its share of statewide progress. " + COLLEGE_AS_OF;
      if (id === "skills") return "Credential skills are collected statewide from issuer pages, not college by college. There is no count for this college. The bars stay statewide.";
      var have = id === "slo" ? c.sl : c.o, label = id === "slo" ? "course SLOs" : "course objectives", counts = fmt(have) + " of " + fmt(c.c) + " courses on programs active in COCI";
      if (id === "slo" && c.sn) return "At " + c.name + ", the public pages are recorded as not printing SLOs, or the read is on hold. " + counts + " have an SLO in our file. " + COLLEGE_AS_OF;
      if (id === "objectives" && c.on) return "At " + c.name + ", the course outlines of record (CORs) are recorded as not printing objectives. " + counts + " have objectives in our file. " + COLLEGE_AS_OF;
      if (c.c > 0 && have >= c.c) return "At " + c.name + ", " + label + " are complete: " + counts + ". " + COLLEGE_AS_OF;
      if (!have) return "At " + c.name + ", " + label + " have not been read yet (0 of " + fmt(c.c) + " courses). We don't have an estimated date just for this college. " + COLLEGE_AS_OF;
      return "At " + c.name + ", " + counts + " have " + (id === "slo" ? "an SLO" : "objectives") + ". We don't have an estimated date just for this college. " + COLLEGE_AS_OF;
    }
    if (id === "programs") return "These are the programs in each college catalog, the courses required for each program, and the learning outcomes for those programs. " + fmt(B.collected) + " of the " + fmt(B.target) + " offered programs are collected (" + fmt(B.complete) + " complete, " + fmt(B.gapsNoted) + " with a gap noted or a confidence bar). The bars in this row show how many were newly collected each day.";
    if (id === "skills") return "These are the skills that certificate and exam issuers publish for their own credentials. The bars in this color show skills newly collected each day from those issuer pages.";
    var part = P.parts.filter(function (p) { return p.id === id; })[0], h = id === "slo" ? B.slo : B.obj;
    return (id === "slo" ? "Course SLOs are the student learning outcomes" : "Course objectives are the course objectives") + " printed on course outlines of record (CORs). We have them for " +
      fmt(h.have) + " of " + fmt(h.universe) + " courses on programs active in COCI. The bars in this row show the courses added each day the database count runs. " +
      (B.outMeasured[S.mode] ? "This uses the measured pace of " + outDays(B, S.mode) + "." : S.mode === "soonest" ? "No week is measured yet, so this uses a fixed faster estimate." : "No week is measured yet, so this uses a fixed slower estimate.") +
      (S.twoReads ? " The 2 reads/day option is on, so this assumes we read twice a day, and the date is sooner." : " Right now we read one college's outlines a day.") +
      " Estimated finish: " + (part && part.now.day != null ? longDate(part.now.day) : "pace not measured yet") + "." +
      (id === "slo" ? " Some colleges' public pages don't print SLOs" : " Some colleges' CORs don't print objectives") + ", so we may never reach every course. This is an estimate, not a promise.";
  }

  /* ── drawing ── */
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === "text") e.textContent = attrs[k];
      else if (k === "cls") e.className = attrs[k];
      else e.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  var NS = "http://www.w3.org/2000/svg";
  function svg(tag, attrs) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  var tipN = 0;
  /* A word with its explanation: shown on hover and on keyboard focus, and read as the control's description. */
  function withTip(node, text, wide) {
    var id = "eta-tip-" + (++tipN);
    node.setAttribute("aria-describedby", id);
    if (!/^(BUTTON|A|INPUT|SELECT)$/.test(node.tagName)) node.setAttribute("tabindex", "0");
    return el("span", { cls: "eta-tipwrap" + (wide ? " eta-wide" : "") }, [node, el("span", { cls: "eta-tip", id: id, role: "tooltip", text: text })]);
  }
  /* A chip: a control that moves the projected date (Sam, in session, S661: "make the items Cobix designed as chips be
     chips instead of link buttons. The aren't intended to open views but to change projected eta"). Words that open or
     reset something stay the house's underlined words (chip). */
  /* The pill is drawn on an inner face, so it can look small while the button keeps a 24px target (WCAG 2.2). */
  function face(b) { var f = el("span", { cls: "eta-face" }); while (b.firstChild) f.appendChild(b.firstChild); b.appendChild(f); b.classList.add("eta-pill"); return b; }
  function pill(label, pressed, onClick, extra) { return face(chip(label, pressed, onClick, extra)); }
  function chip(label, pressed, onClick, extra) {
    var b = el("button", { type: "button", cls: "eta-chip", "aria-pressed": pressed == null ? null : (pressed ? "true" : "false"), text: label });
    if (extra) for (var k in extra) if (extra[k] != null) b.setAttribute(k, extra[k]);
    b.addEventListener("click", onClick);
    return b;
  }

  function freshState() {
    var on = {}, factors = {}, start = {};
    LEVERS.forEach(function (l) { on[l.id] = false; factors[l.id] = { programs: l.factor.programs, slo: l.factor.slo, objectives: l.factor.objectives, skills: 1 }; start[l.id] = l.start; });
    return { mode: "soonest", twoReads: false, costs: false, assumptions: false, open: null, college: null, picker: false, query: "", near: false, phase: "1",
      on: on, factors: factors, start: start, catalogParts: { site: true, robots: true, ua: true, held: true }, outlineParts: { signin: true, refused: true, unreached: true }, bar: null };
  }

  function headlineLabel(P, college) {
    if (college && college.r <= 0) return "Complete";
    if (college && nearComplete(college) && !P.moved) return pctWord(college.p, college.a) + ", " + leftWord(college.r);
    if (P.day == null) return P.noProgress ? (P.mode === "latest" ? "no net progress in the week before" : "no net progress this week") : "pace not measured yet";
    var s = longDate(P.day) + (P.est ? " est." : "");
    return college ? "estimated " + s : s;
  }

  function band(B, S, redraw) {
    var college = S.college ? B.colleges.filter(function (c) { return c.slug === S.college; })[0] || null : null;
    var P = phase1(B, S, college);
    var box = el("section", { cls: "eta-band", "aria-labelledby": "eta-band-h" });
    box.appendChild(el("h3", { cls: "eta-head", id: "eta-band-h", text: "College Collections ETA" }));
    box.appendChild(el("p", { cls: "eta-sub-h", text: "To complete Phase 1 of the College Data Collection" }));
    box.appendChild(picker(B, S, college, redraw));
    var date = el("span", { cls: "eta-date", "data-eta-date": "", text: headlineLabel(P, college) });
    var mode = pill(S.mode === "soonest" ? "Soonest" : "Latest", null, function () { S.mode = S.mode === "soonest" ? "latest" : "soonest"; redraw("eta-mode"); },
      { "data-eta": "eta-mode", "aria-label": S.mode === "soonest" ? "Soonest date. Click to see the latest date." : "Latest date. Click to see the soonest date." });
    mode.classList.add("eta-on");
    box.appendChild(el("div", { cls: "eta-daterow" }, [withTip(date, college && (college.r <= 0 || (nearComplete(college) && !P.moved)) ? collegeDateTip(college, S.mode) : dateTip(P, college), true), withTip(mode, paceTip(S.mode))]));
    if (P.moved) box.appendChild(el("p", { cls: "eta-note", "data-eta-projected": "", text: "Projected. This is a projection, not a partner commitment." }));
    if (P.late) box.appendChild(el("p", { cls: "eta-note", text: P.late }));

    var row = el("div", { cls: "eta-chips" });
    function group(phase, label) {
      var g = el("div", { cls: "eta-group", role: "group", "aria-label": "Phase " + phase + " connections" }, [withTip(el("span", { cls: "eta-plabel", text: label }), CHIP_TIPS["p" + phase])]);
      if (phase === "1") g.appendChild(withTip(pill("2 reads/day", S.twoReads, function () { S.twoReads = !S.twoReads; redraw("tworeads"); }, { "data-eta": "tworeads" }), leverTip("tworeads", TWO_READS.factor, "now", B.asOf)));
      LEVERS.filter(function (l) { return l.phase === phase; }).forEach(function (l) {
        var b = pill(l.short, S.on[l.id], function () {
          S.assumptions = false;
          /* On turns off in one click, as in the Levers row (COBIx on #3371); a click that turns it on opens its popover. */
          if (S.on[l.id]) { S.on[l.id] = false; if (S.open === l.id) S.open = null; }
          else { S.on[l.id] = true; S.open = l.id; }
          redraw(l.id);
        }, { "data-eta": l.id, "aria-expanded": S.open === l.id ? "true" : "false" });
        g.appendChild(withTip(b, leverTip(l.id, S.factors[l.id], S.start[l.id], B.asOf)));
      });
      if (phase === "1") g.appendChild(withTip(pill("Show costs", S.costs, function () { S.costs = !S.costs; redraw("costs"); }, { "data-eta": "costs" }), COST_TIP));
      return g;
    }
    row.appendChild(group("1", "P1")); row.appendChild(group("2", "P2")); row.appendChild(group("3", "P3"));
    var fullBtn = chip("Detailed View and Plan", null, function () {
      /* On the list, the full clock opens in the side panel; on the clock's own page, it is just below. */
      if (BAND_HOST && BAND_HOST.openPane && !document.getElementById("eta-full")) { BAND_HOST.openPane({ k: PANE_KEY }, fullBtn); return; }
      var t = document.getElementById("eta-full"); if (t) { if (t.scrollIntoView) t.scrollIntoView({ block: "start" }); t.focus(); }
    }, { "data-eta": "full" });
    row.appendChild(withTip(fullBtn, CHIP_TIPS.full));
    row.appendChild(withTip(chip("Assumptions", null, function () { S.open = null; S.assumptions = !S.assumptions; redraw("assumptions"); },
      { "data-eta": "assumptions", "aria-expanded": S.assumptions ? "true" : "false" }), CHIP_TIPS.assumptions));
    box.appendChild(row);
    if (S.open) box.appendChild(popover(B, S, redraw));
    if (S.assumptions) box.appendChild(assumptionsTable(B, S));
    box.appendChild(chart(B, S, P, college, redraw));
    return box;
  }

  function picker(B, S, college, redraw) {
    var wrap = el("div", { cls: "eta-picker" });
    var btn = el("button", { type: "button", cls: "eta-chip eta-pick", "aria-haspopup": "listbox", "aria-expanded": S.picker ? "true" : "false", "data-eta": "college" },
      [el("span", { text: college ? college.name : "All colleges (statewide)" }), college && nearComplete(college) ? el("span", { cls: "eta-badge", text: pctWord(college.p, college.a) + ", " + leftWord(college.r) }) : null]);
    face(btn);
    btn.addEventListener("click", function () { S.picker = !S.picker; redraw("college"); });
    wrap.appendChild(withTip(btn, CHIP_TIPS.college));
    if (!S.picker) return wrap;
    var nearN = B.colleges.filter(nearComplete).length;
    var q = el("input", { type: "search", cls: "eta-search", placeholder: "Search colleges", "aria-label": "Search colleges", "data-eta": "search", value: S.query });
    var list = el("div", { cls: "eta-list", role: "listbox", "aria-label": "Colleges" });
    function fill() {
      list.textContent = "";
      var needle = S.query.trim().toLowerCase();
      var rows = B.colleges.filter(function (c) {
        if (S.near && !nearComplete(c)) return false;
        return !needle || c.name.toLowerCase().indexOf(needle) >= 0 || c.district.toLowerCase().indexOf(needle) >= 0 || c.slug.replace(/_/g, " ").indexOf(needle) >= 0;
      }).sort(function (a, b) {
        var an = nearComplete(a) ? 1 : 0, bn = nearComplete(b) ? 1 : 0;
        if (an !== bn) return bn - an;
        if (an) { var dp = b.p / Math.max(b.a, 1) - a.p / Math.max(a.a, 1); if (dp) return dp; return a.r - b.r; }
        return a.name.localeCompare(b.name);
      });
      function opt(slug, name, right) {
        var o = el("button", { type: "button", role: "option", cls: "eta-opt", "aria-selected": (S.college || null) === slug ? "true" : "false", "data-college": slug || "all" }, [el("span", { text: name }), right]);
        o.addEventListener("click", function () { S.college = slug; S.picker = false; S.query = ""; redraw("college"); });
        list.appendChild(o);
      }
      if (!S.near) opt(null, "All colleges (statewide)", null);
      if (!rows.length) list.appendChild(el("p", { cls: "eta-note", text: "No colleges match." }));
      rows.forEach(function (c) { opt(c.slug, c.name, nearComplete(c) ? el("span", { cls: "eta-badge", text: pctWord(c.p, c.a) + ", " + leftWord(c.r) }) : el("span", { cls: "eta-muted", text: pctWord(c.p, c.a) })); });
    }
    q.addEventListener("input", function () { S.query = q.value; fill(); });
    var nb = pill("Nearly complete (" + nearN + ")", S.near, function () { S.near = !S.near; nb.setAttribute("aria-pressed", S.near ? "true" : "false"); fill(); }, { "data-eta": "near" });
    fill();
    wrap.appendChild(el("div", { cls: "eta-pop eta-pickpop" }, [q, withTip(nb, CHIP_TIPS.nearly), list,
      el("p", { cls: "eta-note", text: "College program counts are from the database count of " + liveDay(B) + " and may lag the statewide count." })]));
    return wrap;
  }
  function liveDay(B) { return B.liveAt ? longDate(dnum(B.liveAt.slice(0, 10))) : "a date the file does not give"; }

  function popover(B, S, redraw) {
    var l = LEVERS.filter(function (x) { return x.id === S.open; })[0], f = S.factors[l.id];
    var pop = el("div", { cls: "eta-pop", role: "group", "aria-label": l.short + " assumptions", "data-eta-pop": l.id },
      [el("p", { cls: "eta-poph", text: l.short }), el("p", { cls: "eta-note", text: assumes(f, S.start[l.id], B.asOf) })]);
    function parts(list, state, apply) {
      list.forEach(function (p) {
        var cb = el("input", { type: "checkbox", "data-part": p.id, checked: state[p.id] ? true : null });
        cb.addEventListener("change", function () { state[p.id] = cb.checked; apply(list.filter(function (x) { return state[x.id]; }).reduce(function (s, x) { return s + x.share; }, 0)); redraw(l.id); });
        pop.appendChild(el("label", { cls: "eta-check" }, [cb, el("span", { text: p.label })]));
      });
    }
    if (l.id === "unblockcatalogs") parts(CATALOG_BLOCK_PARTS, S.catalogParts, function (share) { f.programs = stalledFactor(CATALOG_GAP, share); });
    if (l.id === "unblockoutlines") parts(OUTLINE_BLOCK_PARTS, S.outlineParts, function (share) {
      f.slo = stalledFactor(Math.max(0, B.slo.universe - B.slo.have), share); f.objectives = stalledFactor(Math.max(0, B.obj.universe - B.obj.have), share);
    });
    var fine = l.id === "unblockcatalogs" || l.id === "unblockoutlines";
    /* An Unblock chip's factor cannot pass what unblocking every stalled part would give (COBIx on #3371). */
    var all = function (list) { return list.reduce(function (a, x) { return a + x.share; }, 0); };
    var cap = { programs: l.id === "unblockcatalogs" ? catalogFactor() : l.id === "unblockoutlines" ? 1 : PACE_CAP,
      slo: l.id === "unblockoutlines" ? stalledFactor(Math.max(0, B.slo.universe - B.slo.have), all(OUTLINE_BLOCK_PARTS)) : l.id === "unblockcatalogs" ? 1 : PACE_CAP,
      objectives: l.id === "unblockoutlines" ? stalledFactor(Math.max(0, B.obj.universe - B.obj.have), all(OUTLINE_BLOCK_PARTS)) : l.id === "unblockcatalogs" ? 1 : PACE_CAP };
    function slider(label, key, keys) {
      if (cap[key] <= 1) return;
      var r = el("input", { type: "range", min: "1", max: String(cap[key]), step: fine ? "0.01" : "0.1", value: String(f[key]), "data-factor": key, "aria-label": label });
      var lab = el("label", { cls: "eta-slider" }, [el("span", { text: label + " " + factorWord(f[key]) }), r]);
      r.addEventListener("change", function () { keys.forEach(function (k) { f[k] = Math.min(Number(r.value), cap[k]); }); redraw(l.id); });
      pop.appendChild(lab);
    }
    slider("Catalog programs", "programs", ["programs"]);
    if (f.slo !== 1 || f.objectives !== 1 || l.id === "cms") slider("SLOs and objectives", "slo", ["slo", "objectives"]);
    var sel = el("select", { "data-start": l.id, "aria-label": "Start" });
    START_OPTIONS.forEach(function (o) { sel.appendChild(el("option", { value: o, selected: S.start[l.id] === o ? true : null, text: o === "now" ? shortDate(B.asOf) + " (now)" : shortDate(dnum(o)) + ", " + o.slice(0, 4) })); });
    sel.addEventListener("change", function () { S.start[l.id] = sel.value; redraw(l.id); });
    pop.appendChild(el("label", { cls: "eta-slider" }, [el("span", { text: "Start" }), sel]));
    pop.appendChild(el("p", { cls: "eta-note", text: "Projection, not partner commitment." }));
    return pop;
  }

  function assumptionsTable(B, S) {
    var tb = el("tbody");
    function row(name, start, f, why) {
      tb.appendChild(el("tr", null, [el("th", { scope: "row", text: name }), el("td", { text: start }), el("td", { text: factorWord(f.programs) }),
        el("td", { text: f.slo === f.objectives ? factorWord(f.slo) : factorWord(f.slo) + " / " + factorWord(f.objectives) }), el("td", { text: why })]));
    }
    row("2 reads/day", "Now", TWO_READS.factor, TWO_READS.why);
    LEVERS.forEach(function (l) { var w = startWords(S.start[l.id], B.asOf); row(l.short, w === "now" ? "Now" : w, S.factors[l.id], l.why); });
    return el("div", { cls: "eta-pop eta-assume", "data-eta-assumptions": "" }, [el("p", { cls: "eta-note", text: ASSUMPTIONS_INTRO }),
      el("div", { cls: "eta-scroll", role: "region", "aria-label": "Assumptions", tabindex: "0" }, [el("table", { cls: "eta-table" }, [
        el("colgroup", null, [el("col", { style: "width:16%" }), el("col", { style: "width:14%" }), el("col", { style: "width:12%" }), el("col", { style: "width:14%" }), el("col", { style: "width:44%" })]),
        el("thead", null, [el("tr", null, ["Connection", "Start", "Catalog programs", "Student learning outcomes (SLOs) and objectives", "What we assume"].map(function (h) { return el("th", { scope: "col", text: h }); }))]), tb])])]);
  }

  function spend(d) { return (apiCost(d) || 0) + (topups(d) || []).reduce(function (a, b) { return a + b; }, 0); }
  function hasSpend(d) { return apiCost(d) != null || !!topups(d); }
  function spendLabel(d) { if (!hasSpend(d)) return ""; return "$" + Math.round(spend(d)).toLocaleString("en-US") + (dayNote(d) ? "*" : ""); }
  function spendLines(d) {
    var sd = sessionDay(d), sess = sd && (sd.sessions || sd.not_available) ?
      "Sessions' own figures (handoffs' Spend: lines): " + (sd.sessions ? usd(sd.usd) + " from " + fmt(sd.sessions) + (sd.sessions === 1 ? " session" : " sessions") : "none given") +
      (sd.not_available ? ", " + fmt(sd.not_available) + " not available" : "") + "." : null;
    var rd = runnerDay(d);
    if (rd != null) sess = (sess ? sess + " " : "") + "The reading jobs' own cost, from the record each job files: " + usd(rd) + ".";
    if (!hasSpend(d)) return [ST.billing ? "No spend recorded for this day." : "The file of daily account totals could not be read."].concat(sess ? [sess] : []);
    var t = topups(d) || [], code = t.reduce(function (a, b) { return a + b; }, 0), out = ["Total this day: " + usd((apiCost(d) || 0) + code) + "."];
    out.push("API (Console): " + (apiCost(d) != null ? usd(apiCost(d)) : "no figure") + ".");
    out.push(t.length ? "Claude Code top-ups (" + t.length + " × ~$200): " + usd(code) + "." : "Claude Code top-ups: none this day.");
    if (partialDay(d)) out.push("Partial day.");
    if (dayNote(d)) out.push(dayNote(d));
    if (sess) out.push(sess);
    return out;
  }
  function programWords(b) {
    if (b.programs == null) return "Catalog programs: we don't have a count of how many were newly collected this day.";
    if (!b.programs && !b.complete) return "Catalog programs: none newly collected this day.";
    return "Catalog programs: " + fmt(b.programs) + " newly collected (" + fmt(b.complete) + " newly complete, " + fmt(b.counted) + " newly counted as collected with a gap noted or a confidence bar).";
  }
  function outWords(b, k) {
    var v = b[k], name = k === "slo" ? "Course SLOs" : "Course objectives";
    if (v == null) return name + ": no database count to compare this day with.";
    var span = b.day - b.outSince, from = span > 1 ? " since the database count of " + shortDate(b.outSince) : "";
    if (v < 0) return name + ": " + fmt(-v) + " fewer courses on programs active in COCI" + from + ".";
    return name + ": " + (v ? fmt(v) + " more courses on programs active in COCI" : "no change") + from + ".";
  }
  function barLines(b, S) {
    var out = [longDate(b.day)];
    out.push(programWords(b));
    if (b.change) out.push("Counting change: " + b.change + " The " + fmt(b.counted) + " newly counted stay out of the 7-day pace.");
    out.push(outWords(b, "slo"));
    out.push(outWords(b, "obj"));
    out.push(b.skills ? "Credential skills: " + fmt(b.skills) + " skills on " + fmt(b.creds) + " credentials." : "Credential skills: none collected this day.");
    return S.costs ? out.concat(spendLines(dstr(b.day))) : out;
  }

  /* The 30-day bars, one row a series on one day axis, each row its own scale and unit (Sam, 2026-11-30): catalog
     programs collected (newly complete, then newly counted as collected with a gap noted or a confidence bar; a
     counting change hatched, clipped at the row's top and kept out of the pace), course SLOs and course objectives
     (the rise in courses on programs active in COCI since the live read before) and credential skills (the day's harvest).
     With Show costs, each day's spend on a label band above the rows and its own line row. A table of the same counts
     sits under it for screen readers. */
  var ROWS = [
    { id: "programs", label: "Catalog programs collected" },
    { id: "slo", label: "Course student learning outcomes (SLOs), courses on programs active in COCI" },
    { id: "objectives", label: "Course objectives, courses on programs active in COCI" },
    { id: "skills", label: "Credential skills collected" }];
  function rowParts(id, b) {
    if (id === "programs") {
      if (b.programs == null) return null;
      var c = Math.max(0, b.complete), k = Math.max(0, b.programs - c);
      return [["programs", c, false], ["counted", k, !!b.change]];
    }
    if (id === "slo") return b.slo == null ? null : [["slo", Math.max(0, b.slo), false]];
    if (id === "objectives") return b.obj == null ? null : [["objectives", Math.max(0, b.obj), false]];
    return [["skills", b.skills, false]];
  }
  /* A row's scale is its largest day, leaving out a counting change, which clips at the row's top instead. */
  function rowMax(id, bars) {
    return Math.max(1, Math.max.apply(null, bars.map(function (b) {
      var p = rowParts(id, b);
      return p ? p.reduce(function (a, x) { return a + (x[2] ? 0 : x[1]); }, 0) : 0;
    })));
  }
  function rowTotal(id, bars) {
    return bars.reduce(function (a, b) { var p = rowParts(id, b); return a + (p ? p.reduce(function (t, x) { return t + (x[2] ? 0 : x[1]); }, 0) : 0); }, 0);
  }
  function chart(B, S, P, college, redraw) {
    /* Each row its own SVG at a fixed height that stretches to the width, its label and the day ticks in HTML, so the
       words stay readable at phone width (a single scaled SVG drew them at about 5px on a 390px screen). */
    var W = 640, plotH = 30, n = B.bars.length, padX = 10, slot = (W - padX * 2) / n, barW = Math.max(2, slot * 0.88);
    var wrap = el("div", { cls: "eta-chart" + (college ? " eta-dim" : "") });
    if (college) wrap.appendChild(el("p", { cls: "eta-note eta-center", text: "Statewide only — no day-by-day counts by college yet" }));
    var box = el("div", { cls: "eta-rows", role: "img", "aria-label": "Daily counts from " + longDate(B.bars[0].day) + " to " + longDate(B.bars[n - 1].day) + ", one row each: catalog programs newly collected, course student learning outcomes (SLOs) and course objectives added on programs active in COCI, and credential skills collected. The table under the chart gives each day's counts." });
    function daySlot(g, i) {
      g.addEventListener("mouseenter", function () { show(i); });
      g.addEventListener("click", function () { S.bar = S.bar === i ? null : i; show(S.bar); });
    }
    if (S.costs) {
      var costH = Math.max.apply(null, B.bars.map(function (b) { return spendLabel(dstr(b.day)).length * 8 * 0.62 + 4; })) + 6, CH = costH + plotH;
      var ys = function (v) { return costH + plotH - 2 - Math.min(v, COST_CAP) / COST_CAP * (plotH - 4); };
      box.appendChild(el("p", { cls: "eta-rowlabel", "data-row": "spend", text: "Daily spend (the scale stops at $1,500)" }));
      var cs = svg("svg", { viewBox: "0 0 " + W + " " + CH, width: "100%", class: "eta-costs", "aria-hidden": "true" });
      cs.appendChild(svg("line", { x1: padX, x2: W - padX, y1: CH, y2: CH, class: "eta-axis" }));
      B.bars.forEach(function (b, i) {
        var d = dstr(b.day), cx = padX + slot * i + slot / 2, lab = spendLabel(d), g = svg("g", { class: "eta-day", "data-i": i, "data-day": d });
        g.appendChild(svg("rect", { x: padX + slot * i, y: 0, width: slot, height: CH, fill: "transparent" }));
        if (lab) {
          var tx = svg("text", { x: cx, y: costH - 3, "text-anchor": "start", "dominant-baseline": "middle", transform: "rotate(-90 " + cx + " " + (costH - 3) + ")", class: "eta-costlabel" });
          tx.textContent = lab;
          if (dayNote(d)) { var ti = svg("title", {}); ti.textContent = dayNote(d); tx.appendChild(ti); }
          g.appendChild(tx);
        }
        daySlot(g, i); cs.appendChild(g);
      });
      cs.appendChild(svg("polyline", { class: "eta-costline", fill: "none", points: B.bars.map(function (b, i) { return (padX + slot * i + slot / 2) + "," + ys(spend(dstr(b.day))); }).join(" ") }));
      B.bars.forEach(function (b, i) {
        var d = dstr(b.day), x = padX + slot * i + slot / 2, tot = spend(d);
        if (tot - (apiCost(d) || 0) > 0) cs.appendChild(svg("line", { x1: x, x2: x, y1: ys(apiCost(d) || 0), y2: ys(tot), class: "eta-costtick" }));
        if (hasSpend(d)) cs.appendChild(svg("circle", { cx: x, cy: ys(tot), r: dayNote(d) || tot > COST_CAP ? 2.4 : 1.8, class: "eta-costdot" }));
      });
      box.appendChild(cs);
    }
    ROWS.forEach(function (r) {
      var max = rowMax(r.id, B.bars);
      var left = r.id === "programs" ? B.bars.filter(function (b) { return b.change; }).reduce(function (a, b) { return a + (b.counted || 0); }, 0) : 0;
      box.appendChild(el("p", { cls: "eta-rowlabel", "data-row": r.id, text: r.label + ": " + fmt(rowTotal(r.id, B.bars)) + " in " + n + " days" + (left ? ", not counting the " + fmt(left) + " a counting change added" : "") }));
      var rs = svg("svg", { viewBox: "0 0 " + W + " " + plotH, preserveAspectRatio: "none", width: "100%", class: "eta-row", "data-row": r.id, "aria-hidden": "true" });
      rs.appendChild(svg("line", { x1: padX, x2: W - padX, y1: plotH, y2: plotH, class: "eta-axis" }));
      B.bars.forEach(function (b, i) {
        var cx = padX + slot * i + slot / 2, x = cx - barW / 2, g = svg("g", { class: "eta-day" + (S.bar === i ? " eta-dayon" : ""), "data-i": i, "data-day": dstr(b.day) });
        g.appendChild(svg("rect", { x: padX + slot * i, y: 0, width: slot, height: plotH, fill: "transparent" }));
        var parts = rowParts(r.id, b), y = plotH, tot = parts ? parts.reduce(function (a, p) { return a + p[1]; }, 0) : 0;
        if (!tot) g.appendChild(svg("line", { x1: cx, x2: cx, y1: y - 4, y2: y, class: "eta-gap" }));
        else parts.forEach(function (p) {
          if (p[1] <= 0 || y <= 0) return;
          var h = p[2] ? y : Math.min(y, Math.max(2, p[1] / max * (plotH - 2)));
          y -= h;
          var cls = p[2] ? "eta-fill-change" : p[0] === "counted" ? "eta-fill-counted" : "eta-fill-" + p[0];
          g.appendChild(svg("rect", { x: x, y: y, width: barW, height: h, class: cls, "data-part": p[2] ? "change" : p[0] }));
        });
        daySlot(g, i); rs.appendChild(g);
      });
      box.appendChild(rs);
    });
    var ticks = el("div", { cls: "eta-ticks", "aria-hidden": "true" });
    B.bars.forEach(function (b, i) {
      if ((n - 1 - i) % 7 === 0 || (i === 0 && (n - 1) % 7 >= 3)) /* weekly back from the as-of day; the first day only with room */
        ticks.appendChild(el("span", { cls: "eta-tick" + (i === 0 ? " eta-tick-first" : i === n - 1 ? " eta-tick-last" : ""), style: "left:" + ((padX + slot * i + slot / 2) / W * 100).toFixed(2) + "%", text: shortDate(b.day) }));
    });
    box.appendChild(ticks);
    box.addEventListener("mouseleave", function () { show(S.bar); });
    wrap.appendChild(box);
    var legend = el("div", { cls: "eta-legend" });
    var tips = {}; SERIES.forEach(function (x) { tips[x.id] = seriesTip(x.id, B, S, P, college); });
    SERIES.forEach(function (x) {
      var t = x.title;
      if (college) {
        if (x.id === "programs") t += " (" + fmt(college.p) + " of " + fmt(college.a) + ")";
        else if (x.id === "skills") t += " (statewide only)";
        else { var h = x.id === "slo" ? college.sl : college.o; t += college.c > 0 && h >= college.c ? " (complete)" : " (" + fmt(h) + " of " + fmt(college.c) + ")"; }
      }
      legend.appendChild(withTip(el("span", { cls: "eta-key", "data-series": x.id }, [el("span", { cls: "eta-swatch eta-sw-" + x.id, "aria-hidden": "true" }), t]), tips[x.id], false));
    });
    if (B.bars.some(function (b) { return !b.change && b.counted > 0; })) legend.appendChild(el("span", { cls: "eta-key", "data-series": "counted" }, [el("span", { cls: "eta-swatch eta-sw-counted", "aria-hidden": "true" }), "Programs newly counted as collected (a gap noted or a confidence bar)"]));
    if (B.bars.some(function (b) { return b.change; })) legend.appendChild(el("span", { cls: "eta-key", "data-series": "change" }, [el("span", { cls: "eta-swatch eta-sw-change", "aria-hidden": "true" }), "Counting change (dashed outline, to the row's top): a counting rule moved the count, so it stays out of the 7-day pace"]));
    if (S.costs) legend.appendChild(el("span", { cls: "eta-key", "data-series": "spend" }, [el("span", { cls: "eta-swatch eta-sw-spend", "aria-hidden": "true" }), "Daily spend (line; the scale stops at $1,500; a day marked * has a note, such as October 26 and 27, when a runaway process ran)"]));
    wrap.appendChild(legend);
    var hover = el("div", { cls: "eta-hover", "aria-live": "polite" });
    wrap.appendChild(hover);
    function show(i) {
      hover.textContent = "";
      if (i == null) return;
      barLines(B.bars[i], S).forEach(function (l) { hover.appendChild(el("div", { text: l })); });
      Array.prototype.forEach.call(box.querySelectorAll(".eta-day"), function (g) { g.setAttribute("class", "eta-day" + (+g.getAttribute("data-i") === i ? " eta-dayon" : "")); });
    }
    show(S.bar);
    var tb = el("tbody"), num = function (v) { return v == null ? "no count" : fmt(v); };
    B.bars.forEach(function (b) {
      tb.appendChild(el("tr", { "data-day": dstr(b.day) }, [el("th", { scope: "row", text: longDate(b.day) }),
        el("td", { text: b.programs == null ? "no count" : fmt(b.complete) }),
        el("td", { text: b.programs == null ? "no count" : fmt(b.counted) + (b.change ? " (counting change, out of the pace)" : "") }),
        el("td", { text: num(b.slo) }), el("td", { text: num(b.obj) }), el("td", { text: fmt(b.skills) }),
        S.costs ? el("td", { text: spendLabel(dstr(b.day)) || "none recorded" }) : null]));
    });
    var heads = ["Day", "Programs newly complete", "Programs newly counted as collected", "Course student learning outcomes (SLOs) added", "Course objectives added", "Credential skills collected"].concat(S.costs ? ["Daily spend (a figure marked * has a note on that day)"] : []);
    wrap.appendChild(el("details", { cls: "eta-daytable" }, [el("summary", { text: "The daily counts as a table" }),
      el("div", { cls: "eta-scroll", role: "region", "aria-label": "Daily counts", tabindex: "0" }, [el("table", { cls: "eta-table" }, [
        el("thead", null, [el("tr", null, heads.map(function (h) { return el("th", { scope: "col", text: h }); }))]), tb])])]));
    return wrap;
  }

  /* ── the full clock ── */
  function full(B, S, M, redraw) {
    var college = null, P = phase1(B, S, college);
    var sec = el("section", { cls: "eta-full", id: "eta-full", tabindex: "-1", "aria-labelledby": "eta-full-h" });
    sec.appendChild(el("h3", { id: "eta-full-h", text: "The full clock" }));
    sec.appendChild(el("p", { cls: "eta-p", text: "The leadership view of the clock: progress, the ETA, the phase, and the levers. Phase 1 is the default, and is everything the queue and the daily build already collect." }));
    var sw = el("div", { cls: "eta-phases", role: "group", "aria-label": "Phase" });
    [["1", "Phase 1, current collection"], ["2", "Phase 2, partner APIs"], ["3", "Phase 3, deeper connections"]].forEach(function (p) {
      sw.appendChild(chip(p[1], S.phase === p[0], function () { S.phase = p[0]; redraw("phase-" + p[0]); }, { "data-eta": "phase-" + p[0] }));
    });
    sec.appendChild(sw);
    var pr = function (m) { return paceWords(B, m); };
    sec.appendChild(el("p", { cls: "eta-callout" }, [el("strong", { text: "Projections, not partner commitments. " }), S.phase === "1"
      ? "The Phase 1 date is the latest of programs and requirements, course SLOs, and course objectives. Programs are dated from the daily count of programs active in COCI collected (" + fmt(B.collected) + ": " + fmt(B.complete) + " complete and " + fmt(B.gapsNoted) + " collected with a gap noted or a confidence bar, which count as collected), toward every program active in COCI in its college's current catalog (about " + fmt(B.target) + ", leaving out the " + fmt(B.cociOnly) + " found only in the Chancellor's Office curriculum inventory, the same target the CPL Commons page uses). The bars, what is left and the pace all count collected programs, and a counting change stays out of the pace" + (B.changes ? " (" + (B.changes === 1 ? "one day" : B.changes + " days") + " in the last 7)" : "") + ": Soonest uses " + paceDays(B, "soonest") + " (" + pr("soonest") + "), Latest " + paceDays(B, "latest") + " (" + pr("latest") + "). " + outSentence(B) + " Colleges and partners should not read a lever as a promise."
      : "Phase 2 and Phase 3 are dated only when a partner or college feed has a start date in the registry. None of those feeds is dated today, so this phase's completion is not dated."]));
    var grid = el("div", { cls: "eta-grid" });
    function cell(h, v, d, key) { grid.appendChild(el("div", { cls: "eta-cell", "data-cell": key }, [el("h4", { text: h }), el("p", { cls: "eta-v", text: v }), d ? el("p", { cls: "eta-note", text: d }) : null])); }
    if (S.phase === "1") {
      var other = freshState(); other.mode = S.mode === "soonest" ? "latest" : "soonest"; other.on = S.on; other.factors = S.factors; other.start = S.start; other.twoReads = S.twoReads;
      var Q = phase1(B, other, null), soon = S.mode === "soonest" ? P : Q, late = S.mode === "soonest" ? Q : P;
      var lbl = function (X) { return X.day == null ? "pace not measured yet" : longDate(X.day) + (X.est ? " est." : ""); };
      cell(soon.moved ? "Soonest date (projected)" : "Soonest date", lbl(soon), "Soonest: " + paceDays(B, "soonest") + " for programs, and " + rateWords(B, "soonest") + ".", "soonest");
      cell(late.moved ? "Latest date (projected)" : "Latest date", lbl(late), "Latest: " + paceDays(B, "latest") + " for programs, and " + rateWords(B, "latest") + ".", "latest");
      cell("Cost per collected record equivalent (CRE)", (function () { var X = creWindow(M, B.asOf); return X.per == null ? "TBA" : "$" + X.per.toFixed(2); })(), creWords(creWindow(M, B.asOf))
        + " The weights are fixed for Phase 1.", "cre");
      cell("As of", longDate(B.asOf), "The daily count of programs active in COCI collected, written " + (B.written ? pacific(B.written) : "on a date the file does not give") + ".", "asof");
    } else { cell("Soonest date", "Not dated"); cell("Latest date", "Not dated"); cell("As of", "Integrations registry" + (ST.integ && ST.integ.updated ? ", " + longDate(dnum(ST.integ.updated)) : "")); }
    sec.appendChild(grid);
    if (S.phase === "1") sec.appendChild(el("p", { cls: "eta-p eta-eq", text: "Finish day = as-of day + remaining units ÷ (7-day rise in the same units ÷ 7), rounded up to a whole day. Programs count collected programs; course SLOs and objectives count courses on programs active in COCI." }));
    if (S.phase === "1") sec.appendChild(progress(B, M));
    sec.appendChild(datasets(B, S, P));
    sec.appendChild(levers(B, S, redraw));
    sec.appendChild(el("section", { cls: "eta-sub", "aria-labelledby": "eta-plan-h" }, [el("h4", { id: "eta-plan-h", text: "The College Collections Plan" }),
      el("p", { cls: "eta-p", text: "The plan behind this clock, on one page: what the Commons answers, its four parts, the top line, the three phases, the first slice and the scorecard." }),
      el("ul", { cls: "eta-links" }, [el("li", null, [el("a", { href: PLAN_PAGE, target: "_blank", rel: "noopener", "data-eta-plan": "", text: "Open the College Collections Plan in a new tab" })]),
        el("li", null, [el("a", { href: PLAN_URL, target: "_blank", rel: "noopener", text: "Its source, the plan the team agreed on November 11, 2026" })]),
        el("li", null, [el("a", { href: BRIEF_URL, target: "_blank", rel: "noopener", text: "The ETA clock brief (November 15, 2026)" })])])]));
    sec.appendChild(el("section", { cls: "eta-sub", "aria-labelledby": "eta-real-h" }, [el("h4", { id: "eta-real-h", text: "What is real, and what is not dated" }),
      el("p", { cls: "eta-p", text: "Real, from committed files: the programs active in COCI collected (complete, and collected with a gap noted or a confidence bar) and their daily series, the database count's SLO, objective and course counts and their daily series (one count each day the database count runs), each college's counts, the references' counts, the integrations by status, and the credential skills by harvest day. The Soonest and Latest program dates are computed from that daily series." }),
      el("p", { cls: "eta-p", text: "Estimates and assumptions, labeled where they appear: " + (B.outMeasured.soonest && B.outMeasured.latest ? "" : "the SLO and objectives rates where their daily count does not yet hold a measured week (about " + fmt(EST_DAILY.soonest) + " or " + fmt(EST_DAILY.latest) + " courses a night, from reading one host's outlines a night), ") + "the stalled shares behind the two Unblock chips (counted November 13, set against the latest gap census), and every connection's factor and start date. Any date that moves when a connection is on is a projection, not a partner commitment." }),
      el("p", { cls: "eta-p", text: "Data gaps: course SLOs and objectives are counted each day the database count runs, so a day without one shows no bar and the next count's bar holds its rise; some public pages print neither, so those dates may never reach every course. No committed file has day-by-day counts by college, so the bars stay statewide when a college is selected, and a college's date uses its share of statewide progress. Credential skills have no remaining count, so they do not set the date. The account totals for AI time are pasted by hand (October 17 to November 15, 2026 so far); the reading jobs' own cost and the sessions' own figures are measured every day from the committed files, from November 17, 2026 on, and shown beside those totals, never added to them." })]));
    return sec;
  }

  function progress(B, M) {
    var st = (M && M.statewide) || {}, cols = (M && M.colleges) || [], conf = st.confidence || {}, rule = ((M && M.rule) || {}).age_days || { fresh: 7, recent: 30 };
    var now = M && M.written ? Date.parse(M.written) : NaN, fr = { fresh: 0, recent: 0, stale: 0 };
    cols.forEach(function (c) {
      if (!c.harvested || !c.read_at || isNaN(now)) return;
      var age = (now - Date.parse(c.read_at)) / 86400000;
      fr[age <= rule.fresh ? "fresh" : age <= rule.recent ? "recent" : "stale"] += 1;
    });
    var ov = (((M && M.overall) || {}).statewide || {}).mean, integ = {};
    ((ST.integ && ST.integ.integrations) || []).forEach(function (x) { integ[x.status] = (integ[x.status] || 0) + 1; });
    var tiles = [
      [fmt(st.harvested) + " of " + fmt(st.colleges), "Colleges collected", "A committed program-requirements capture with records is on file for each college and continuing-education campus in the identity crosswalk."],
      [fmt(st.passing) + " of " + fmt(st.programs), "Program requirements passing", "Programs the committed captures listed (Active, Teachout, and Approved) that pass coverage, nothing invented, and units equal or unstated. The date estimate uses the count of programs active in COCI only (" + fmt(B.complete) + " of " + fmt(B.active) + ")."],
      [typeof ov === "number" ? (Math.round(ov * 1000) / 10) + "%" : "TBA", "Overall completeness", "Average of catalog source, program requirements passing, and the mean of student learning outcomes (SLOs) and program learning outcomes (PLOs), unread parts counting as zero, from the database count of " + liveDay(B) + "."],
      [fmt(B.slo.have) + " of " + fmt(B.slo.universe), "Course student learning outcomes (SLOs)", "Distinct courses on programs active in COCI with an SLO, from the database count of " + liveDay(B) + "."],
      [fmt(conf.strong || 0) + " strong, " + fmt(conf.partial || 0) + " partial, " + fmt(conf.limited || 0) + " limited", "Confidence", ((M && M.rule) || {}).confidence_card || ""],
      [fmt(fr.fresh) + " fresh, " + fmt(fr.recent) + " recent, " + fmt(fr.stale) + " stale", "Collection freshness", "Fresh within " + rule.fresh + " days of the file's written time, recent within " + rule.recent + ", stale after, from each capture's last read."],
      [["live", "in progress", "proposed", "not started"].map(function (k) { return fmt(integ[k] || 0) + " " + k; }).join(", "), "Integrations", "From the integrations registry."]];
    var g = el("div", { cls: "eta-tiles" });
    tiles.forEach(function (t) { g.appendChild(el("div", { cls: "eta-cell" }, [el("p", { cls: "eta-v", text: t[0] }), el("h5", { text: t[1] }), el("p", { cls: "eta-note", text: t[2] })])); });
    var cost = st.cost_usd && st.passed_at_read ? "Cost, where a college's read recorded one: " + usd(st.cost_usd / st.passed_at_read) + " per program that passed when it was read (" + usd(st.cost_usd) + " over " + fmt(st.passed_at_read) + " programs at " + fmt(st.cost_receipts) + " colleges)." : "";
    return el("section", { cls: "eta-sub", "aria-labelledby": "eta-prog-h" }, [el("h4", { id: "eta-prog-h", text: "How far we have come" }), g,
      el("p", { cls: "eta-note", text: "Person-confirmed program records are not a Phase 1 target and are not shown here. " + cost })]);
  }

  function datasets(B, S, P) {
    var rows;
    if (S.phase === "1") {
      var part = function (id) { return P.parts.filter(function (p) { return p.id === id; })[0]; };
      var est = function (id) { var p = part(id); return p && p.now.day != null ? (p.est ? "Est. " + longDate(p.now.day) + ". Not a measured pace." : longDate(p.now.day)) : "Pace not measured yet"; };
      var outPace = function (k) { return B.outMeasured[S.mode] ? "Measured: " + outDays(B, S.mode) + ", about " + fmt(Math.round(B.outRate[k][S.mode])) + " a night." : "No measured week yet. A fixed estimate of about " + fmt(EST_DAILY[S.mode]) + " courses a night at the " + (S.mode === "soonest" ? "sooner" : "later") + " rate, not measured."; };
      var pp = ST.pr && ST.pr.harvest && ST.pr.harvest.parts || {}, plo = (pp.outcomes || {}).plo, cat = (pp.links || {}).catalog;
      rows = [["Program requirements, Active", fmt(B.collected) + " of " + fmt(B.target) + " collected (" + fmt(B.complete) + " complete)", "Soonest: " + paceDays(B, "soonest") + " (" + paceWords(B, "soonest") + "); Latest: " + paceDays(B, "latest") + " (" + paceWords(B, "latest") + ")", part("programs").now.day != null ? longDate(part("programs").now.day) + (part("programs").now.moved ? " (projected)" : "") : "Pace not measured yet"],
        ["Course SLOs on programs active in COCI", fmt(B.slo.have) + " of " + fmt(B.slo.universe), outPace("slo"), est("slo")],
        ["Course objectives on programs active in COCI", fmt(B.obj.have) + " of " + fmt(B.obj.universe), outPace("objectives"), est("objectives")],
        ["Program PLOs", plo ? fmt(plo[0]) + " of " + fmt(plo[1]) : "TBA", "Pace not measured yet", "Pace not measured yet"],
        ["Catalog source", cat ? fmt(cat[0]) + " of " + fmt(cat[1]) : "TBA", cat && cat[0] >= cat[1] ? "Already complete" : "Pace not measured yet", cat && cat[0] >= cat[1] ? "Complete" : "Pace not measured yet"]];
      ((ST.refs && ST.refs.rows) || []).forEach(function (r) {
        if (!r || r.key === "requirements" || !r.pair || !r.pair[0] || r.pair[0].n == null) return;
        var q = r.pair[0], done = q.of != null && q.n >= q.of;
        rows.push([r.title, fmt(q.n) + (q.of != null ? " of " + fmt(q.of) : "") + " " + (q.words || ""), done ? "Already complete" : "Pace not measured yet", done ? "Complete" : "Pace not measured yet"]);
      });
      rows.push(["Issuer-published credential skills", "Collected statewide from issuer pages", "Daily counts in the bars above", "Does not set the date: no remaining count"]);
    } else {
      rows = LEVERS.filter(function (l) { return l.phase === S.phase; }).map(function (l) { return [l.name, l.status, l.replaces, "Not dated"]; });
    }
    var heads = S.phase === "1" ? ["Dataset", "Collected", "Pace", "ETA"] : [S.phase === "2" ? "Partner feed" : "Connection", "Status", "What a connection would replace", "Dated?"];
    var tb = el("tbody");
    rows.forEach(function (r) { tb.appendChild(el("tr", null, [el("th", { scope: "row", text: r[0] })].concat(r.slice(1).map(function (v) { return el("td", { text: v }); })))); });
    return el("section", { cls: "eta-sub", "aria-labelledby": "eta-ds-h" }, [el("h4", { id: "eta-ds-h", text: "Datasets in this phase" }),
      el("div", { cls: "eta-scroll", role: "region", "aria-label": "Datasets in this phase", tabindex: "0" }, [el("table", { cls: "eta-table", "data-eta-datasets": S.phase }, [
        el("colgroup", null, [el("col", { style: "width:26%" }), el("col", { style: "width:22%" }), el("col", { style: "width:30%" }), el("col", { style: "width:22%" })]),
        el("thead", null, [el("tr", null, heads.map(function (h) { return el("th", { scope: "col", text: h }); }))]), tb])]),
      S.phase === "2" ? el("p", { cls: "eta-note", text: "Phase 2 is the partner feed connected and current. The Data Mart is already in progress, the COCI snapshot is live, and four PPM maps are held. The v2 agreed plan moved ASSIST and the COCI reload to Next; this clock follows the November 15 phase framing and places them here, without overwriting that plan." }) : null]);
  }

  function levers(B, S, redraw) {
    var box = el("section", { cls: "eta-sub", "aria-labelledby": "eta-lv-h" }, [el("h4", { id: "eta-lv-h", text: "Levers" }),
      el("p", { cls: "eta-note", text: "The same connections as the chips above, sharing their on and off state. Dates that move are projections, not partner commitments." })]);
    var row = el("div", { cls: "eta-chips eta-left" });
    LEVERS.forEach(function (l) { row.appendChild(pill(l.name, S.on[l.id], function () { S.on[l.id] = !S.on[l.id]; if (S.open === l.id) S.open = null; redraw("lever-" + l.id); }, { "data-eta": "lever-" + l.id })); });
    row.appendChild(chip("Clear levers", null, function () { var f = freshState(); S.on = f.on; S.factors = f.factors; S.start = f.start; S.twoReads = false; S.open = null; S.catalogParts = f.catalogParts; S.outlineParts = f.outlineParts; redraw("clear"); }, { "data-eta": "clear" }));
    box.appendChild(row);
    var active = LEVERS.filter(function (l) { return S.on[l.id]; });
    if (!active.length) box.appendChild(el("p", { cls: "eta-note", text: "No lever is on. The dates above are the baseline from the daily count of programs active in COCI collected." }));
    active.forEach(function (l) {
      box.appendChild(el("div", { cls: "eta-lever", "data-lever": l.id }, [el("h5", { text: l.name + ": " + l.status }),
        el("p", { cls: "eta-note", text: "Affects " + l.effects.join(", ") + ". " + (l.moves ? "If this lands by " + (S.start[l.id] === "now" ? longDate(B.asOf) : longDate(dnum(S.start[l.id]))) + "; a projection, not a partner commitment." : "Does not move this ETA.") }),
        el("p", { cls: "eta-p", text: l.replaces + " Source: " + l.source + " " + l.note })]));
    });
    return box;
  }

  /* The lite strip for the top of the CPL Commons tab (mounted at go-live): the phase, the two dates and the pace, and
     the word that opens the full clock. */
  function strip(B, M) {
    if (!B) return null;
    var S = freshState(), P = phase1(B, S, null), L = freshState(); L.mode = "latest";
    var Q = phase1(B, L, null), lbl = function (X) { return X.day == null ? "pace not measured yet" : longDate(X.day) + (X.est ? " est." : ""); };
    return el("section", { cls: "eta-strip", "aria-label": "ETA to complete Phase 1" }, [
      el("div", { cls: "eta-cell" }, [el("h4", { text: "Phase" }), el("p", { text: "Phase 1, current collection" })]),
      el("div", { cls: "eta-cell" }, [el("h4", { text: "Soonest date" }), el("p", { text: lbl(P) }), el("p", { cls: "eta-note", "data-eta-days": "soonest", text: "Soonest: " + paceDays(B, "soonest") })]),
      el("div", { cls: "eta-cell" }, [el("h4", { text: "Latest date" }), el("p", { text: lbl(Q) }), el("p", { cls: "eta-note", "data-eta-days": "latest", text: "Latest: " + paceDays(B, "latest") })]),
      el("div", { cls: "eta-cell", "data-eta-cre": "" }, [el("h4", { text: "Cost per collected record equivalent (CRE)" }), el("p", { text: creWords(creWindow(M, B.asOf)) })]),
      el("div", { cls: "eta-cell" }, [el("h4", { text: "Pace" }), el("p", { text: paceWords(B, "soonest") + " newly complete" }),
        el("a", { href: "#collect/" + VIEW_KEY, text: "Open the ETA clock" })])]);
  }

  /* One set of picks for the visit, shared by every place the clock is drawn (the band on the list, the full clock in
     the side panel, the clock's own page): a chip turned on in one shows in the others. Nothing is stored. */
  var SHARED = null, MOUNTS = [], BAND_HOST = null;
  function shared() { return SHARED || (SHARED = freshState()); }
  function redrawAll(fk, origin) {
    MOUNTS = MOUNTS.filter(function (m) { return m.root === origin || m.root.isConnected; });
    MOUNTS.forEach(function (m) { m.paint(); });
    refreshTile();
    if (fk && origin) { var f = origin.querySelector('[data-eta="' + fk + '"]'); if (f && f.focus) f.focus(); }
  }
  function mount(root, paint) {
    var m = { root: root };
    m.paint = function () { root.textContent = ""; paint(root, function (fk) { redrawAll(fk, root); }); };
    MOUNTS.push(m); m.paint();
    return root;
  }
  function tbaRoot(root, M) {
    if (!ST.pr) { root.appendChild(el("p", { cls: "cdd-tbaline" }, [el("strong", { text: "TBA. " }), "The daily count of programs active in COCI collected could not be read, so the clock has no pace to date. Reload the tab to try again."])); return null; }
    var B = base(M, ST.pr, ST.skills);
    if (!B) root.appendChild(el("p", { cls: "cdd-tbaline" }, [el("strong", { text: "TBA. " }), "The daily count of programs active in COCI collected holds no day with a count."]));
    return B;
  }
  function view(key, M, host) {
    if (key !== VIEW_KEY) return null;
    ensureCss(); BAND_HOST = null;
    var root = el("div", { cls: "eta", "data-eta-view": "" }), B = tbaRoot(root, M);
    if (!B) return root;
    return mount(root, function (r, redraw) {
      r.appendChild(el("p", { cls: "eta-preview", text: "Every date that moves when a connection is on is a projection, not a partner commitment." }));
      r.appendChild(band(B, shared(), redraw));
      r.appendChild(full(B, shared(), M, redraw));
    });
  }
  /* The band at the top of College Data Collection's list. */
  function top(M, host) {
    ensureCss(); BAND_HOST = host || null;
    var root = el("div", { cls: "eta eta-top", "data-eta-top": "" }), B = tbaRoot(root, M);
    if (!B) return root;
    return mount(root, function (r, redraw) { r.appendChild(band(B, shared(), redraw)); });
  }
  /* The card among the list's figures: the Phase 1 date, opening the full clock in the side panel. */
  function tiles(M) {
    if (!ST.pr) return [];
    var B = base(M, ST.pr, ST.skills); if (!B) return [];
    TILE_B = B;
    var T = tileWords(B);
    return [{ v: T.v, l: "College Collections ETA", d: T.d, pane: { k: PANE_KEY } }];
  }
  /* The card's figure follows the picks (COBIx on #3373): every redraw rewrites it from the shared state. */
  var TILE_B = null;
  function tileWords(B) {
    var S = shared(), P = phase1(B, S, null);
    return { v: P.day == null ? "TBA" : longDate(P.day) + (P.est ? " est." : ""),
      d: "Phase 1 at the " + (S.mode === "soonest" ? "soonest" : "latest") + " pace" + (P.moved ? ", projected with the chips that are on" : "") + "; opens the full clock and the plan in the side panel. A projection, not a promise." };
  }
  function refreshTile() {
    if (!TILE_B || typeof document === "undefined") return;
    var T = tileWords(TILE_B);
    Array.prototype.forEach.call(document.querySelectorAll('[data-pane-tile="' + PANE_KEY + '"]'), function (t) {
      var v = t.querySelector(".cdd-v"), d = t.querySelector(".cdd-d");
      if (v) v.textContent = T.v;
      if (d) d.textContent = T.d;
    });
  }
  /* The full clock in the side panel. */
  function clockPane(M) {
    ensureCss();
    var root = el("div", { cls: "eta eta-inpanel", "data-eta-pane": "" }), B = tbaRoot(root, M);
    if (B) mount(root, function (r, redraw) { r.appendChild(full(B, shared(), M, redraw)); });
    return { title: TITLE, tab: "#collect/" + VIEW_KEY, basis: "The full clock: the phases, the dates, how far we have come, the datasets, the levers and the plan. Every moved date is a projection, not a partner commitment.", kids: [root] };
  }

  function ready(fetchFn) {
    var f = fetchFn || window.fetch;
    if (typeof f !== "function") return Promise.resolve(null);
    function get(k) { return Promise.resolve(f(FILES[k], { cache: "no-store" })).then(function (r) { return r && r.ok ? r.json() : null; }).then(function (j) { ST[k] = j; }).catch(function () { ST[k] = null; }); }
    return Promise.all(Object.keys(FILES).map(get));
  }

  var CSS_ID = "eta-css";
  /* The CO palette (Brand Basics v1.0, April 2018, docs/kb-notes/reference-cccco-style-guide.md) as the clock's tokens;
     gold and light blue are fills, never text. In dark, the navy bar takes light blue so it holds 3:1 on the surface. */
  var TOKENS_LIGHT = "--eta-programs:#002F6D; --eta-slo:#40B4E5; --eta-objectives:#D18A00; --eta-skills:#FFB600; --eta-spend:#D18A00; --eta-spendtick:#FFB600; --eta-badge-bg:#FFB600; --eta-badge-fg:#002F6D; --eta-wash:rgba(0,47,109,.08); --eta-slo-bar:#0066BA; --eta-objectives-bar:#8B6800; --eta-counted:#717271;";
  var TOKENS_DARK = "--eta-programs:#40B4E5; --eta-slo:#40B4E5; --eta-objectives:#F6DC6B; --eta-skills:#FFB600; --eta-spend:#FFB600; --eta-spendtick:#F6DC6B; --eta-badge-bg:#FFB600; --eta-badge-fg:#002F6D; --eta-wash:rgba(64,180,229,.16); --eta-slo-bar:#7DA1D4; --eta-objectives-bar:#F6DC6B; --eta-counted:#B2B3B2;";
  var CSS = [
    ".eta { " + TOKENS_LIGHT + " display:grid; gap:16px; margin-top:12px; }",
    ":root[data-theme=\"dark\"] .eta { " + TOKENS_DARK + " }",
    "@media (prefers-color-scheme: dark) { :root:not([data-theme=\"light\"]) .eta { " + TOKENS_DARK + " } }",
    ".eta-preview { margin:0; font-size:.86rem; color:var(--cmn-ink-2); }",
    ".eta-band { display:grid; gap:8px; justify-items:center; text-align:center; padding:12px 16px; background:var(--cmn-surface); border:1px solid var(--cmn-line); border-radius:12px; }",
    ".eta-head { margin:0; font-size:1rem; color:var(--cmn-heading); }",
    ".eta-sub-h { margin:-6px 0 0; font-size:.78rem; color:var(--cmn-muted); }",
    ".eta-top { margin:4px 0 12px; }",
    ".eta-inpanel .eta-full { padding:0; border:0; }",
    ".eta-daterow { display:flex; flex-wrap:wrap; gap:8px; align-items:center; justify-content:center; }",
    ".eta-date { font-family:var(--cmn-serif); font-size:clamp(1.5rem, 4vw, 2.2rem); color:var(--cmn-title); cursor:help; }",
    ".eta-chips { display:flex; flex-wrap:wrap; gap:4px 12px; align-items:center; justify-content:center; width:100%; }",
    ".eta-chips.eta-left { justify-content:flex-start; }",
    ".eta-band .eta-chips > .eta-tipwrap > .eta-chip:not(.eta-pill) { font-size:.74rem; color:var(--cmn-ink-2); }",
    ".eta-group { display:flex; flex-wrap:wrap; gap:4px; align-items:center; }",
    ".eta-plabel { font-size:.7rem; color:var(--cmn-muted); cursor:help; }",
    /* Controls are underlined words (Sam, 2026-10-09): no border, no fill at rest, 24px tall; on reads bold over a wash. */
    ".eta-chip { font:inherit; font-size:.86rem; min-height:24px; padding:0 4px; border:0; background:none; color:var(--cmn-link); text-decoration:underline; text-underline-offset:3px; cursor:pointer; border-radius:4px; }",
    ".eta-chip[aria-pressed=\"true\"], .eta-chip.eta-on { font-weight:700; background:var(--eta-wash); color:var(--cmn-heading); }",
    /* The chips that move the date: a bordered pill, as COBIx's mock draws them; on, the border takes the accent over a
       wash and the word turns bold, so the state never rests on color alone. */
    /* Small and quiet (Sam, S661: "Keep them quite small font so they don't grab the focus which should be the eta and
       bar graph"): the mock's 11px type, a hairline border, the second ink; the date and the bars lead. */
    ".eta-chip.eta-pill { text-decoration:none; padding:0; min-height:24px; border:0; background:none; display:inline-flex; align-items:center; }",
    ".eta-face { display:inline-flex; align-items:center; gap:4px; padding:0 6px; line-height:16px; border:1px solid var(--cmn-line); border-radius:999px; color:var(--cmn-ink-2); font-size:.7rem; font-weight:400; }",
    ".eta-pill:hover .eta-face { border-color:var(--cmn-accent); }",
    ".eta-pill[aria-pressed=\"true\"], .eta-pill.eta-on { background:none; }",
    ".eta-pill[aria-pressed=\"true\"] .eta-face, .eta-pill.eta-on .eta-face { border-color:var(--cmn-accent); background:var(--eta-wash); color:var(--cmn-heading); font-weight:600; }",
    ".eta-chip:focus-visible, .eta [tabindex]:focus-visible, .eta select:focus-visible, .eta input:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; }",
    ".eta-tipwrap { position:relative; display:inline-flex; }",
    ".eta-tip { display:none; position:absolute; top:100%; left:50%; transform:translateX(-50%); margin-top:4px; z-index:6; width:min(280px, 80vw); padding:8px; background:var(--cmn-dialog); color:var(--cmn-ink-2); border:1px solid var(--cmn-line); border-radius:8px; font-size:.78rem; line-height:1.35; text-align:left; font-weight:400; }",
    ".eta-wide .eta-tip { width:min(340px, 86vw); }",
    ".eta-tipwrap:hover > .eta-tip, .eta-tipwrap:focus-within > .eta-tip { display:block; }",
    ".eta-note { margin:0; font-size:.82rem; color:var(--cmn-ink-2); max-width:var(--cpl-measure,none); }",
    ".eta-center { text-align:center; }",
    ".eta-muted { color:var(--cmn-muted); }",
    ".eta-badge { margin-left:6px; padding:0 6px; border-radius:999px; background:var(--eta-badge-bg); color:var(--eta-badge-fg); font-size:.74rem; text-decoration:none; font-weight:600; }",
    ".eta-picker { position:relative; }",
    ".eta-pop { display:grid; gap:6px; width:min(340px, 100%); box-sizing:border-box; padding:10px; background:var(--cmn-dialog); border:1px solid var(--cmn-line); border-radius:8px; text-align:left; }",
    ".eta-pickpop { position:absolute; top:100%; left:50%; transform:translateX(-50%); margin-top:4px; z-index:8; width:min(300px, 90vw); }",
    ".eta-assume { width:100%; }",
    ".eta-poph { margin:0; font-weight:600; color:var(--cmn-heading); font-size:.86rem; }",
    ".eta-search, .eta select { font:inherit; font-size:.86rem; min-height:24px; padding:2px 6px; border:1px solid var(--cmn-line); border-radius:6px; background:var(--cmn-surface); color:var(--cmn-ink); width:100%; box-sizing:border-box; }",
    ".eta-list { max-height:220px; overflow-y:auto; display:grid; gap:1px; }",
    ".eta-opt { font:inherit; font-size:.84rem; min-height:24px; display:flex; justify-content:space-between; gap:8px; align-items:center; text-align:left; padding:2px 6px; border:0; background:none; color:var(--cmn-ink); cursor:pointer; border-radius:4px; }",
    ".eta-opt[aria-selected=\"true\"] { background:var(--eta-wash); font-weight:600; }",
    ".eta-check, .eta-slider { display:grid; grid-template-columns:auto 1fr; gap:6px; align-items:start; font-size:.82rem; color:var(--cmn-ink-2); }",
    ".eta-slider { grid-template-columns:1fr; }",
    ".eta-chart { width:100%; display:grid; gap:4px; }",
    ".eta-dim svg { opacity:.45; }",
    ".eta-axis { stroke:var(--cmn-line); stroke-width:1; }",
    ".eta-gap { stroke:var(--cmn-muted); stroke-width:1; stroke-dasharray:1 1; }",
    ".eta-fill-programs { fill:var(--eta-programs); }",
    ".eta-fill-skills { fill:var(--eta-skills); }",
    ".eta-fill-slo { fill:var(--eta-slo-bar); }",
    ".eta-fill-objectives { fill:var(--eta-objectives-bar); }",
    ".eta-fill-counted { fill:var(--eta-counted); }",
    ".eta-fill-change { fill:var(--eta-wash); stroke:var(--eta-counted); stroke-width:1; stroke-dasharray:2 2; }",
    ".eta-rows { display:grid; gap:2px; }",
    ".eta-rowlabel { margin:6px 0 0; font-size:.78rem; color:var(--cmn-ink-2); text-align:left; }",
    ".eta-row { display:block; height:34px; overflow:visible; }",
    ".eta-row .eta-axis, .eta-row .eta-gap, .eta-row .eta-fill-change { vector-effect:non-scaling-stroke; }",
    ".eta-costs { display:block; }",
    ".eta-ticks { position:relative; height:1.2em; font-size:.72rem; }",
    ".eta-ticks .eta-tick { position:absolute; top:0; transform:translateX(-50%); color:var(--cmn-muted); white-space:nowrap; font-size:.72rem; }",
    ".eta-ticks .eta-tick-first { transform:none; } .eta-ticks .eta-tick-last { transform:translateX(-100%); }",
    ".eta-day { cursor:pointer; }",
    ".eta-day rect { opacity:.85; }",
    ".eta-dayon rect { opacity:1; }",
    ".eta-tick { fill:var(--cmn-muted); font-size:9px; font-family:var(--cmn-sans); }",
    ".eta-costlabel { fill:var(--cmn-heading); font-size:8px; font-weight:500; font-family:var(--cmn-sans); }",
    ".eta-costline { stroke:var(--eta-spend); stroke-width:1.25; }",
    ".eta-costtick { stroke:var(--eta-spendtick); stroke-width:1.5; }",
    ".eta-costdot { fill:var(--eta-spend); stroke:var(--cmn-surface); stroke-width:.6; }",
    ".eta-legend { display:flex; flex-wrap:wrap; justify-content:center; gap:2px 12px; font-size:.78rem; color:var(--cmn-ink-2); }",
    ".eta-key { display:inline-flex; align-items:center; gap:4px; cursor:help; }",
    ".eta-swatch { width:9px; height:9px; border-radius:1px; display:inline-block; }",
    ".eta-sw-programs { background:var(--eta-programs); } .eta-sw-skills { background:var(--eta-skills); }",
    ".eta-sw-slo { background:var(--eta-slo-bar); }",
    ".eta-sw-objectives { background:var(--eta-objectives-bar); }",
    ".eta-sw-counted { background:var(--eta-counted); }",
    ".eta-sw-change { background:var(--eta-wash); border:1px dashed var(--eta-counted); }",
    ".eta-sw-spend { height:2px; width:14px; background:var(--eta-spend); }",
    ".eta-hover { min-height:1em; font-size:.8rem; color:var(--cmn-ink-2); text-align:center; }",
    ".eta-daytable summary { cursor:pointer; color:var(--cmn-link); text-decoration:underline; font-size:.82rem; }",
    ".eta-scroll { overflow-x:auto; max-width:100%; }",
    ".eta-table { width:100%; table-layout:fixed; border-collapse:collapse; font-size:.84rem; color:var(--cmn-ink); }",
    ".eta-table th, .eta-table td { text-align:left; vertical-align:top; padding:4px 8px 4px 0; border-bottom:1px solid var(--cmn-line-soft); overflow-wrap:anywhere; }",
    ".eta-table thead th { font-weight:600; color:var(--cmn-heading); }",
    ".eta-table tbody th { font-weight:500; }",
    ".eta-full { display:grid; gap:12px; padding:12px 16px; background:var(--cmn-surface); border:1px solid var(--cmn-line); border-radius:12px; }",
    ".eta-full h3 { margin:0; }",
    ".eta-full h4, .eta-full h5 { margin:0; color:var(--cmn-heading); }",
    ".eta-p { margin:0; color:var(--cmn-ink); max-width:var(--cpl-measure,none); }",
    ".eta-phases { display:flex; flex-wrap:wrap; gap:6px 14px; }",
    ".eta-callout { margin:0; padding:8px 12px; border-left:3px solid var(--cmn-accent); background:var(--cmn-page); color:var(--cmn-ink); max-width:var(--cpl-measure,none); }",
    ".eta-grid, .eta-tiles, .eta-strip { display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px; }",
    ".eta-cell { display:grid; gap:2px; align-content:start; padding:8px 10px; border:1px solid var(--cmn-line-soft); border-radius:8px; }",
    ".eta-cell h4, .eta-cell h5 { font-size:.86rem; }",
    ".eta-cell p { margin:0; }",
    ".eta-v { font-family:var(--cmn-serif); font-size:1.15rem; color:var(--cmn-title); }",
    ".eta-sub { display:grid; gap:8px; }",
    ".eta-lever { display:grid; gap:2px; padding-top:6px; border-top:1px dashed var(--cmn-line-soft); }",
    ".eta-links { margin:0; padding-left:20px; }",
    "@media (max-width:560px) { .eta-band, .eta-full { padding:10px; } .eta-grid, .eta-tiles, .eta-strip { grid-template-columns:1fr; } }",
    "@media (prefers-reduced-motion: reduce) { .eta * { transition:none !important; scroll-behavior:auto !important; } }"
  ].join("\n");
  function ensureCss() {
    if (document.getElementById(CSS_ID)) return;
    var s = document.createElement("style"); s.id = CSS_ID; s.textContent = CSS;
    (document.head || document.body).appendChild(s);
  }

  var ext = { views: {}, unlisted: {}, ledes: {}, ready: ready, view: view, top: top, tiles: tiles, panes: {} };
  ext.panes[PANE_KEY] = clockPane;
  ext.views[VIEW_KEY] = TITLE;
  if (!LISTED) ext.unlisted[VIEW_KEY] = true;
  ext.ledes[VIEW_KEY] = "When Phase 1 of College Data Collection would be done at the current pace, and what turning on a connection would do to that date. Every moved date is a projection, not a partner commitment.";
  window.CPL_CDC_EXT = Array.isArray(window.CPL_CDC_EXT) ? window.CPL_CDC_EXT : [];
  window.CPL_CDC_EXT.push(ext);
  window.CPL_COMMONS_ETA = { spendLines: spendLines, VIEW_KEY: VIEW_KEY, LISTED: LISTED, FILES: FILES, LEVERS: LEVERS, ST: ST, CSS: CSS, base: base, phase1: phase1, finish: finish, freshState: freshState,
    _reset: function () { SHARED = null; MOUNTS = []; },
    strip: function (M) { return ST.pr ? strip(base(M, ST.pr, ST.skills), M) : null; }, ready: ready, view: view, nearComplete: nearComplete, stalledFactor: stalledFactor };
})();
