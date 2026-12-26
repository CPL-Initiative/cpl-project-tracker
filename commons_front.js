// commons_front.js — the CPL Commons front page: one page for the Commons, with the College Data Collection page
// folded in (#3533; Sam's go, Nov 19, 2026, 2:49 AM PT, and "build the CPL Commons page now", 4:28 AM PT, relayed by
// COBIx in #3533 comment 7006930860). Top to bottom (Sam's clarity asks of 2026-11-21, items 1 to 9): the header and
// Sam's lede, Phase 1 Dates (Data Collection and Data Curation Phase 1 ETA, each estimated or TBA) with the daily chart
// (records a day, the pace needed, a trend, cost a day), the Jobs sidebar beside the page (S756: the one ranked list),
// the ten cards in Collect / Curate / Connect, the Plan card, the Building line, the More collection detail line and
// the scorecard line; a Collect card's figure or link opens the Collect detail view in a bottom bar on the page (Sam,
// 2026-12-03, 6:58 AM PT; tests/commons_collect_view.test.js). Guards: tests/commons_front.test.js, tests/commons_page_clarity.test.js, tests/commons_way_back.test.js.
//
// What it reads (committed files the site already serves; it WRITES NOTHING but the fold, in this browser):
//   kb/status/commons.json                    (handed in by commons.js, which loaded it) the cards' figures:
//                                             courses, exhibits, credit recommendations, subjects, building.
//   kb/status/program-requirements.json       headline: the Active programs complete per day, which give the
//                                             programs figure, the pace, the projected date and the daily bars.
//   kb/status/commons_data.json               statewide and live: colleges collected, the program bases, the
//                                             course SLO and objective counts, the outline links.
//   kb/reference/industry_credential_skills.json   harvested_on: the issuer-published skills collected per day.
//   kb/status/local_subject_titles.json       the Subjects card's Step b: local subject titles drafted from the printed
//                                             catalogs (kb/_build_local_subject_titles.py). Read on its own, so a
//                                             missing file reads TBA and the rest of the page still draws.
//   kb/status/commons_history.json            the references' daily settled counts: the Data Curation Phase 1 ETA.
//   kb/reference/model_spend_daily.json       cost a day, the chart's second panel (the ETA clock's Show costs source).
//   commons_data.js (College Data Collection's own filters, loaded by commons.js) for the College Data Collection card.
// Read live, Range-paged, so a person's save moves its card's figures at once (S719; "The cards answer their own
// edits" below): kb/exhibits_review.json and the held titles' kb_curation saves (Exhibit titles, the Jobs list's held
// line); the hand-over counts (CPL_HANDOVER.summary; Courses data, Jobs); for a signed-in reviewer, the
// cr_reference_decisions table and, when it holds a decision newer than the last receipt, kb/cr_reference_worklist.json
// (Credit Recommendations).
// A figure with no single committed source on main yet is in ASKED below, named with where it comes from, so the
// page never invents one and a later source replaces it in one place. Every figure is read once into the model, and
// every place on the page that shows it reads the model, so the page agrees with itself (S490).
//
// The card collapse is the one thing kept (Sam, 2026-12-06, 8:51 AM PT: a collapsed card shows only its title, one key
// count and Expand; every card opens collapsed): one localStorage key per card, cplCommons.cardFold.v2.front.<key>,
// "collapsed" or "expanded", a missing key reading collapsed. The older array cplCommons.fold.v1 moves once into those
// keys (a non-empty array is a choice a person made; [] or anything else reads as no choice) and is removed. The
// earlier first view's order and fold move once to cplCommons.detailsOrder.v1 / cplCommons.detailsFold.v1 (that view
// is at #commons/details), and cplCommons.order.v1 is removed. Tokens only (the tab's --cmn roles and three series
// tokens below), words for every control, no glyphs.
(function () {
  "use strict";

  var FOLD_KEY = "cplCommons.fold.v1";
  var CARD_FOLD = "cplCommons.cardFold.v2.";
  var ORDER_KEY = "cplCommons.order.v1";
  var MIGRATED_KEY = "cplCommons.front.v1";
  var DETAILS_ORDER_KEY = "cplCommons.detailsOrder.v1";
  var DETAILS_FOLD_KEY = "cplCommons.detailsFold.v1";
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
  var REPO = "https://github.com/CPL-Initiative/cpl-project-tracker/issues/";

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
  var ASKED = {
    /* The CR inventory as COBIx counted it on November 19, 2026 (#3533); the card says "as of" that day. */
    /* Sam's card goals (2026-12-02): its settled figure is dropped; settled rows come from the cr_inventory table once it
       lands, and until then the card counts the wordings the Commons tracks (kb/status/commons.json). */
    cr: { at: "November 19, 2026", rows: 31055, pairs: 29701, noExhibit: 1354, rule: 859, ace: 25984, cannot: 1977,
      cannotNoExhibit: 1315, cannotTruncated: 593, cannotNoId: 69, crm: 17466, since: "November 4",
      post: { colleges: 19, rows: 139 } },
    /* Active COCI courses with no description, as COBIx counted them on November 19, 2026; no committed file counts
       them, so the card says "as of" that day. It drives no date. */
    noDescription: { at: "November 19, 2026", n: 6373 },
    doubt: ["M1524", "M1553", "M1568", "M1762", "M1847"]
  };
  /* A week's growth in the daily SLO or objective count, in words, with the days it spans (S755). */
  function growWords(Co, what, n) {
    if (Co.paceFromN == null || n == null) return what + " have no measured week in the daily count yet.";
    return what + " grew by " + fmt(n) + " from " + monthDay(Co.paceFromN) + " to " + monthDay(Co.paceToN) + ".";
  }
  /* The Los Angeles district's public course outline of record (COR) library, from its one record in the integrations registry
     (kb/status/cdc_integrations.json, laccd_outline_library; Sam's call of 2026-11-28): its words, status and address. */
  function laOutlines(G) {
    var x = ((G && G.integrations) || []).filter(function (i) { return i && i.id === "laccd_outline_library"; })[0];
    return x && x.page ? { page: x.page, status: x.status, url: x.url || "", colleges: x.colleges } : null;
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
  function monthDay(n) { return new Date(n * 86400000).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" }); }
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
  /* The label of a series' last data day: "Nov 30 today" only when that day is the PT day the page is read on;
     otherwise the stamp of the read behind it ("last census Nov 29, 3:24 PM PT") or "as of Nov 29". */
  function lastDayLabel(n, stamp, what) {
    if (n === ptDay(Date.now())) return shortDay(n) + " today";
    if (stamp != null) return "last " + what + " " + shortDay(ptDay(stamp)) + ", " + ptTime(stamp) + " PT";
    return "as of " + shortDay(n);
  }
  /* December 17–18, 2026: a range inside one month, else two long dates. */
  function dayRange(a, b) {
    if (a === b) return longDate(a);
    var A = new Date(a * 86400000), B = new Date(b * 86400000);
    if (A.getUTCMonth() === B.getUTCMonth() && A.getUTCFullYear() === B.getUTCFullYear())
      return monthDay(a) + "–" + B.getUTCDate() + ", " + B.getUTCFullYear();
    return longDate(a) + "–" + longDate(b);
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
  /* A live overlay whose read failed says so where its figure renders (COBIx's notes on #4275 to #4277): one plain,
     muted line, never a glyph. Each overlay records its error on the model (M.<overlay>LiveError) and clears it when a
     later read answers; these maps name which errors each job and each card's figures read. One helper for every
     overlay. */
  var LIVE_FAIL = { words: "Live read failed; showing the last nightly build.",
    jobs: { doubt: ["doubtLiveError"], owed: ["doubtLiveError"], exhibit: ["heldLiveError"], nosubj: ["nosubjLiveError"],
      foldretire: ["foldretireLiveError"], foldlook: ["foldlookLiveError"], misfile: ["misfileLiveError"], titles: ["subjectsLiveError"], held: ["subjectsLiveError"] },
    cards: { courses: ["doubtLiveError"], exhibit: ["heldLiveError", "nosubjLiveError"], cr: ["crLiveError"], subjects: ["subjectsLiveError"] } };
  function liveFailOf(M, fields) { return (fields || []).filter(function (f) { return M && M[f]; }).join(" "); }
  function liveFailEl(which, cls) { return which ? el("p", { cls: "cmf-livefail" + (cls ? " " + cls : ""), "data-live-fail": which, text: LIVE_FAIL.words }) : null; }
  function liveFailLine(M, fields, cls) { return liveFailEl(liveFailOf(M, fields), cls); }
  /* A card's line sits under its headline; drawn again, the old one goes first, so a read that answers later removes it. */
  function cardLiveFail(M, art) {
    if (!art || !art.querySelector) return art;
    var old = art.querySelector(":scope > .cmf-livefail"), h = art.querySelector(":scope > .cmf-headline");
    if (old) old.parentNode.removeChild(old);
    var nu = liveFailLine(M, LIVE_FAIL.cards[art.getAttribute("data-key")]);
    if (nu && h) h.parentNode.insertBefore(nu, h.nextSibling);
    return art;
  }
  function p(kids, cls) { return el("p", { cls: cls || null }, kids); }
  function readJson(url) {
    return fetch(url, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(url + " answered " + r.status);
      return r.json();
    });
  }
  function store(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function put(key, v) { try { if (v == null) localStorage.removeItem(key); else localStorage.setItem(key, v); } catch (e) { /* private window */ } }

  /* ── the card collapse: one key per card (scope front, details or detailsRow), a missing key reading collapsed ── */
  function cardFoldKey(scope, key) { return CARD_FOLD + scope + "." + key; }
  function cardCollapsed(scope, key) { return store(cardFoldKey(scope, key)) !== "expanded"; }
  function keepCardFold(scope, key, collapsed) { put(cardFoldKey(scope, key), collapsed ? "collapsed" : "expanded"); }
  function migrate() {
    if (!store(MIGRATED_KEY)) {
      var order = store(ORDER_KEY), fold = store(FOLD_KEY);
      if (order != null && store(DETAILS_ORDER_KEY) == null) put(DETAILS_ORDER_KEY, order);
      if (fold != null && store(DETAILS_FOLD_KEY) == null) put(DETAILS_FOLD_KEY, fold);
      put(ORDER_KEY, null);
      put(FOLD_KEY, null);
      put(MIGRATED_KEY, "1");
    }
    /* cplCommons.fold.v1, once: a non-empty array of known keys is a person's choice (those collapsed, the rest
       expanded); [] is what every first visit wrote, so it cannot be told from no choice and reads as the default. */
    var raw = store(FOLD_KEY);
    if (raw == null) return;
    var kept = readFold(raw);
    if (kept.length) KEYS.forEach(function (k) { if (store(cardFoldKey("front", k)) == null) keepCardFold("front", k, kept.indexOf(k) >= 0); });
    put(FOLD_KEY, null);
  }
  function readFold(raw) {
    try {
      var v = JSON.parse(raw === undefined ? store(FOLD_KEY) : raw);
      return Array.isArray(v) ? v.filter(function (k) { return KEYS.indexOf(k) >= 0; }) : [];
    } catch (e) { return []; }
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
  var CUR_RULE_DAYS = { "2026-11-19": { course: "the course-card universe shrank when what it counts changed; the day’s course-card settles are left out of the pace with it" } };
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
    ((C && C.queue && C.queue.reasons) || []).forEach(function (g) { (g.items || []).forEach(function (i) { queue[i.ref + "|" + i.open] = i; }); });

    /* Programs, the pace and the date: the headline's complete count per day. */
    var H = ((PR && PR.headline) || []).filter(function (r) { return r && r.day && typeof r.complete === "number"; });
    if (!H.length) throw new Error(FILES.program + " has no headline of complete programs");
    var byDay = {};
    H.forEach(function (r) { byDay[dnum(r.day)] = r.complete; });
    var lastN = dnum(H[H.length - 1].day);
    function at(n) { for (var i = 0; i < 8; i++) if (byDay[n - i] != null) return byDay[n - i]; return null; }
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
    /* The second key is the address the status file carried before the job moved to the Commons list (item 11). */
    var held = queue["exhibit|" + HELD_AT] || queue["exhibit|#exhibits/held"] || {};
    /* The owner names the three reasons in any order ("a merge would join two issuers 19, the classifier is unsure 12, ..."). */
    var ow = String(held.owner || ""), pick = function (re) { var m = ow.match(re); return m ? +m[1] : null; };
    var heldParts = [null, pick(/unsure (\d+)/), pick(/issuers (\d+)/), pick(/left in (\d+)/)];
    if (heldParts[1] == null || heldParts[2] == null || heldParts[3] == null) heldParts = null;
    /* The course SLO and objective pace (S755): the last 7 days of the daily count in kb/status/commons_history.json
       (`outcomes`), by the program clock's own rule (commons_program_records.js windows). */
    var OC = PRG().outcomes ? PRG().outcomes(HIST) : null, sw7 = OC && OC.sloPace, ow7 = OC && OC.objPace;
    var sloGrow = sw7 ? sw7.gain : null, objGrow = ow7 ? ow7.gain : null, sloRate = sw7 ? sw7.pace : null, objRate = ow7 ? ow7.pace : null;
    /* The no-common-subject queue a week before its last reading, from the same history's daily routine counts. */
    var nsKey = function (k) { return k.indexOf("exhibit|#exhibits/list/nosubj|") === 0; }, nsDays = Object.keys((HIST && HIST.days) || {}).sort(), noSubjectWas = null;
    if (nsDays.length) {
      var nsLast = dnum(nsDays[nsDays.length - 1]);
      nsDays.forEach(function (d) {
        var row = HIST.days[d] || {}, k = Object.keys(row).filter(nsKey)[0];
        if (k != null && typeof row[k] === "number" && dnum(d) <= nsLast - 7) noSubjectWas = { n: row[k], dayN: dnum(d) };
      });
    }
    /* A saved catalog read older than the newest catalog year any college's read carries. */
    var cols = (D && Array.isArray(D.colleges)) ? D.colleges : [], years = cols.map(function (c) { return String((c && c.catalog_year) || ""); }).filter(Boolean).sort();
    var newestYear = years.length ? years[years.length - 1] : "";
    var oldCatalogs = cols.filter(function (c) { return c && c.catalog_year && String(c.catalog_year) < newestYear; })
      .map(function (c) { return { name: c.name, year: String(c.catalog_year) }; });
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
      noSubjectWas: noSubjectWas, oldCatalogs: oldCatalogs, newestYear: newestYear,
      credentials: CL, missingMembership: typeof MB.missing === "number" ? MB.missing : null,
      cards: { ready: course.ready, total: course.total, review: course.needs_review, repair: course.needs_repair, notReady: course.not_ready,
        /* The rescore (the rulings of December 15 and 16, 2026): the cards at 90 or better, and what the curation
           receipts moved, both from the auditor's own two scorings (kb/_row_audit.py receipt_credit). */
        at90: typeof course.at_90 === "number" ? course.at_90 : null, credit: rescoreOf(course.receipt_credit),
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

  /* ── the parts of the page ── */
  /* "...(more)" (Sam, 2026-11-21, item 6: replace "Counting method" with a blue, clickable "...(more)" that expands the
     card text): one button, aria-expanded, "(less)" while open. It opens the clamped text and the notes under it. */
  var MORE_N = 0;
  function more(kids, onToggle) {
    var id = "cmf-more-" + (++MORE_N);
    var body = el("div", { cls: "cmf-more-body", id: id, hidden: true }, kids);
    var b = el("button", { type: "button", cls: "cmf-more", "aria-expanded": "false", "aria-controls": id, text: "...(more)" });
    b.addEventListener("click", function () {
      var open = b.getAttribute("aria-expanded") !== "true";
      b.setAttribute("aria-expanded", open ? "true" : "false");
      b.textContent = open ? "(less)" : "...(more)";
      if (open) body.removeAttribute("hidden"); else body.setAttribute("hidden", "");
      if (onToggle) onToggle(open);
    });
    return { button: b, body: body };
  }
  function meter(value, label) {
    return el("div", { cls: "cmf-meter", role: "img", "aria-label": label }, [el("i", { style: "width:" + Math.max(0, Math.min(100, value)).toFixed(1) + "%" })]);
  }
  /* A link to a card on this page (item 1): scroll to it, unfold it and focus its heading; never route (the tab router
     reads a bare #<id> as a tab). The click is handled once, for every such link, below. */
  function onPage(id, kids, cls) { return el("a", { href: "#" + id, "data-onpage": id, cls: cls || null }, typeof kids === "string" ? [kids] : kids); }
  /* A quick link lands on a link, never on bare text (Sam, S722, 2026-11-24: "it should drop you on a lower link and
     highlight the link so user knows to click the link when ready. Do not just drop the user on text that has no link").
     The check's Where to act link the quick link names (data-onpage-to, its href), else the check's first one, takes
     the focus and a highlight that stays until the focus leaves it. */
  /* A list a card holds for one item each (the colleges an outline or a catalog waits on) and a hand-over's summary are
     landing places too (.cmf-land), so a job link about one college lands on that college's own link. */
  function landOn(t, to) {
    var links = t.querySelectorAll ? Array.prototype.slice.call(t.querySelectorAll(".cmf-land a[href], .cmf-land summary, .cmf-act a[href]")) : [];
    var l = links.filter(function (x) { return to && x.getAttribute("href") === to; })[0]
      || links.filter(function (x) { return x.tagName !== "SUMMARY" || !to; })[0] || links[0];
    if (!l) return false;
    if (l.scrollIntoView) l.scrollIntoView({ block: "nearest" });
    l.classList.add("cmf-hl");
    l.addEventListener("blur", function off() { l.classList.remove("cmf-hl"); l.removeEventListener("blur", off); });
    if (l.focus) l.focus();
    return true;
  }
  /* A card a link opened (Sam, 2026-12-06: a Priority List item expands its card, scrolls only as far as it must, and
     marks it): a ring that lasts until the focus leaves the card or four seconds pass. A static ring, no motion. */
  function markCard(c) {
    if (!c || !c.classList) return;
    c.classList.add("cmf-jumped");
    var done = false;
    function off() { if (done) return; done = true; c.classList.remove("cmf-jumped"); c.removeEventListener("focusout", out); }
    function out(e) { if (!e.relatedTarget || !c.contains(e.relatedTarget)) off(); }
    c.addEventListener("focusout", out);
    setTimeout(off, 4000);
  }
  /* ref names a check inside the card id names (data-ref), so a job link reaches a check whatever its number. */
  function jump(id, to, ref, fold, direct) {
    var t = document.getElementById(id);
    if (!t) return false;
    var barPanel = t.closest ? t.closest(".cmf-cview-panel") : null;
    if (barPanel) openBar(barPanel.getAttribute("data-tab"), { push: true });
    var cardEl = t.closest ? t.closest(".cmf-card") : null;
    /* A Jobs link (fold) folds the page to the card that holds its item, as the card's own title does, so the
       one ranked queue opens each item on its card alone (the anchor page, step 4, S730); the trail or browser Back
       returns to every card and Jobs. A card with no list of its own, or a decision, lands on the whole page. */
    var key = fold && cardEl ? cardEl.getAttribute("data-key") : "";
    if (!(key && foldCard(key, { push: true })) && PAGE.cur && PAGE.cur.key() && !PAGE.cur.view.contains(t)) unfoldCards({ push: true });
    if (cardEl && typeof cardEl._unfold === "function") cardEl._unfold();
    markCard(cardEl);
    if (ref) { var c = t.querySelector('.cmf-check[data-ref="' + String(ref).replace(/(["\\])/g, "\\$1") + '"]'); if (c) t = c; }
    if (typeof t._unfold === "function") t._unfold();
    /* A job on this page (direct) lands on the work itself: the hand-over it names opens and takes the focus. */
    if (direct) {
      var d = t.querySelector("details"), s = d && d.querySelector("summary");
      if (d) d.open = true;
      var f = s || t.querySelector("a[href], button") || t;
      if (f.scrollIntoView) f.scrollIntoView({ block: "nearest" });
      if (f === t) t.setAttribute("tabindex", "-1");
      if (f.focus) f.focus();
      return true;
    }
    if (t.classList && (t.classList.contains("cmf-check") || t.classList.contains("cmf-landable")) && landOn(t, to)) return true;
    if (t.scrollIntoView) t.scrollIntoView({ block: "nearest" });
    /* A check takes the focus itself: its own heading is a line, and a check may hold a subheading of its own. */
    var h = t.classList && t.classList.contains("cmf-check") ? t : t.querySelector("h3, h4") || t;
    h.setAttribute("tabindex", "-1");
    if (h.focus) h.focus();
    return true;
  }
  function cardLink(text) { return onPage("courses-data", text); }

  function header(M, onAll) {
    /* One control for every card on the page (Sam, 2026-12-06): Expand all while every card is collapsed, else
       Collapse all. The Priority List's own Expand all stays its own control, for job rows only. */
    var all = el("button", { type: "button", cls: "cmn-word cmf-all", id: "cmf-all", "aria-controls": "cmf-groups cmf-planrow", text: "Expand all" });
    all.addEventListener("click", onAll);
    /* The Jobs sidebar's opener, shown only while it is closed: one underlined word (Sam, 2026-11-29). */
    var jobs = el("button", { type: "button", cls: "cmn-word cmf-jobs-open", id: "cmf-jobs-open", text: "Priority List", "aria-controls": "cmf-jobs" });
    if (!JOBS_W.closed) jobs.setAttribute("hidden", "");
    jobs.addEventListener("click", function () { setJobsOpen(true, true); });
    /* Refresh (COBIx's seven-PR note, item 2): the live reads again, then a reviewer's rebuild of the committed files
       (commons_refresh.js). Drawn only when that file loaded, so the page never shows a control that does nothing. */
    var R = window.CPL_COMMONS_REFRESH, refresh = null, line = null;
    if (R && typeof R.mount === "function") {
      refresh = el("button", { type: "button", cls: "cmn-word cmf-refresh", id: "cmf-refresh", "aria-describedby": "cmf-refresh-line", text: "Refresh" });
      line = el("p", { cls: "cmn-sub cmf-refresh-line", id: "cmf-refresh-line", role: "status", "aria-live": "polite" },
        [el("span", { "data-refresh-stamp": "" }), " ", el("span", { "data-refresh-msg": "" })]);
      R.mount(refresh, line, { overlays: function () { return refreshLive(NOW.M); }, onRebuilt: rebuilt }).then(null, function () { return null; });
    }
    return el("header", { cls: "cmn-top cmf-top" }, [
      el("div", { cls: "cmf-top-row" }, [el("h2", { cls: "cmn-title", id: "cmf-h", text: "CPL Commons" }), el("span", { cls: "cmf-top-acts" }, [jobs, " ", el("a", { href: "#commons/lists", cls: "cmn-word", text: "College Collections" }), " ", refresh, refresh ? " " : null, all])]),
      line,
      el("div", { cls: "cmn-rule", "aria-hidden": "true" }),
      p(["Workspace to collect, curate, and connect common datasets: catalogs with program and course requirements, PLOs, SLOs, objectives, and attributes; CPL credentials and exhibits with credit recommendations and skills; and connections to the related datasets and platforms needed to clarify paths, in one integrated statewide view."], "cmn-lede"),
      p(["Every date below is estimated from the work done in the last 14 days. A date never moves later on a day work was finished and nothing was added. Each is a projection, not a promise."], "cmn-sub")
    ]);
  }

  /* A share as a percentage to one decimal, computed where it is shown; "" when unknown. */
  function pct1(x) { return typeof x === "number" && isFinite(x) ? (Math.round(x * 1000) / 10).toFixed(1) + "%" : ""; }

  function programsMethod(M) {
    var P = M.programs, E = M.collectEta;
    return "Phase 1 of data collection is what COBI collects itself from public college catalogs and course outlines. Its date today is set by program records: " + fmt(P.complete) + " of " + fmt(P.active) + " programs active in COCI are complete as of " + monthDay(M.lastN) + (P.gapsNoted ? ", and " + fmt(P.gapsNoted) + " more are collected with a gap noted or a confidence bar, which count as collected" : "") + ". The date counts collected programs: what is left and the 7-day pace share that unit, and a day a counting rule moved stays out of the pace. "
      + "The target is every offered program: " + fmt(P.active) + " " + CL().lower("coci_active") + " minus the " + fmt(P.notInCatalog || 0) + " flagged " + CL().lower("not_in_catalog") + " (set aside for the college to confirm; no current catalog prints them)" + duplicateMinus(P) + ", " + fmt(P.target) + ". " + pct1(P.share) + " of offered programs are collected, complete or with a gap noted, so about " + fmt(P.left) + " are left (ruling, December 15, 2026: progress counts against offered programs, so the programs still to pass stay in the count). "
      + (P.gain == null ? "The daily count holds no week to measure a pace from. "
        : fmt(P.gain) + " more were collected from " + monthDay(P.fromN) + " to " + monthDay(M.lastN) + " (about " + fmt(Math.round(P.pace)) + " a day), counted on " + E.counted + " of those 7 days. ")
      + (P.done14 == null ? "" : "The date reads the last 14 days instead: " + fmt(P.done14) + " collected, " + fmt(P.added14 || 0) + " added to the target and " + fmt(P.removed14 || 0) + " set aside from it, so new scope shows as added and never as slipping work. ")
      + (P.left <= 0 ? "The target is met. "
        : E.doneN == null ? "The date reads TBA when the last 14 days hold too few counts, or when nothing was collected in them. "
        : "At " + fmt(Math.round(P.rate)) + " a day this target finishes on " + longDate(P.doneN) + (P.held ? "; the date holds at the earlier day because work finished and nothing was added" : "") + ". ")
      + "Programs that appear only in the Chancellor’s Office curriculum inventory are optional cleanup, not part of this date. "
      + "Course student learning outcomes (SLOs) and course objectives join the date once the count of courses that can be read automatically exists; until then they do not set it. "
      + (P.prevN == null ? "" : "The pace of the 7 days before would put program records at " + longDate(P.prevN) + ".");
  }
  function curationMethod(M) {
    var Q = M.curation;
    if (!Q.refs.length) return [p(["The daily series of the Commons references could not be read, so the date reads TBA."])];
    var out = [p(["Phase 1 of data curation settles the four common references: exhibit titles, course cards, credit-recommendation wordings and common subjects. "
      + "Subject work after common subjects reached 247 of 247 (saves, filings and held courses freed) counts toward each day’s curation as credit only; it does not set the date. "
      + "A day’s curation counts what it settled and what a procedure set aside in bulk, so a rule, a reader fix or a new M-ID counts the same as an edit. New work arriving is not taken off it. "
      + "Each reference finishes when its remaining work runs out at its last 7 days’ pace; the phase finishes with the last of them. "
      + "The date reads TBA when the series holds a count on fewer than " + MIN_DAYS + " of those days, or when an open reference curated nothing in them."])];
    out.push(el("ul", { cls: "cmf-curlist" }, Q.refs.map(function (r) {
      var name = r.name.charAt(0).toUpperCase() + r.name.slice(1);
      if (r.done) return el("li", { "data-ref": r.key, text: name + ": complete, " + fmt(r.settled) + " of " + fmt(r.of) + "." });
      return el("li", { "data-ref": r.key, text: name + ": " + fmt(r.settled) + " of " + fmt(r.of) + " settled, " + fmt(r.remaining) + " left. In the last 7 days "
        + fmt(r.curated) + " were curated"
        + (r.dayN == null ? ", so it has no date yet." : ", about " + fmt(Math.round(r.pace)) + " a day: " + longDate(r.dayN) + ", estimated"
          + (r.stepDays === 1 ? "; that pace rests on one day’s step." : ".")) });
    })));
    out.push(p(["From the Commons status series, " + longDate(Q.fromN + 1) + " to " + longDate(Q.lastN) + "."]));
    return out;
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

  /* ── the ETA widget (item 3): two estimated dates, each "Phase 1" a link to the Plan card ── */
  function etaLine(label, dayN, note, methodKids) {
    var m = methodKids ? more(methodKids) : {};
    return el("div", { cls: "cmf-date" }, [
      p([label + " ", onPage("cmf-card-plan", "Phase 1"), " ETA"], "cmf-date-l"),
      dayN == null ? p(["TBA"], "cmf-date-v cmf-undated")
        : p([longDate(dayN), " ", el("span", { cls: "cmf-est", text: "estimated" })], "cmf-date-v"),
      p(note, "cmf-date-n"), m.button, m.body
    ]);
  }
  function eta(M) {
    /* (Sam, 8:38 to 8:41 PM PT): side by side, one title line and one dense stat strip per chart, small type,
       direct labels on the lines instead of legends. The title shrinks 12.5px to 12px, then shorter wording; the strip
       is 11px with shorter wording before an ellipsis. Full words stay as screen-reader text and in the sidebars. */
    var P = M.programs, E = M.collectEta, Q = M.curation, F1 = phaseLines(M);
    function sd(n) { return new Date(n * 86400000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }); }
    var colCount = "Programs: " + fmt(P.complete + (P.gapsNoted || 0)) + " of " + fmt(P.target) + " " + CL().of("offered", "programs") + " collected (" + pct1(P.share) + "). " + notInCatalogWords(P) + ". " + CL().label("coci_active") + ": " + fmt(P.active) + ". ";
    var colFull = colCount + F1.notes.collect;
    var undated = (Q.undated || []).map(function (r) { return r.name; }).join(", ");
    var curFull = F1.notes.curate;
    var cc = chart(M), qc = curationChart(M), cs = cc._stats || {}, qs = qc._stats || {}, QC = qc._cur || {};
    function r(n) { return n == null ? "TBA" : fmt(Math.round(n)); }
    var slope = cs.slope == null ? "TBA" : (cs.slope >= 0 ? "+" : "") + (Math.round(cs.slope * 10) / 10).toFixed(1) + "/d";
    var colStrip = E.doneN != null ? [
      [["Left", fmt(P.left)], ["Done 14d", fmt(P.done14 || 0)], ["Added", fmt(P.added14 || 0)], ["14d", r(P.rate) + "/d"], ["7d", r(cs.p7)], ["Need", r(cs.need)]],
      [["Left", fmt(P.left)], ["Done", fmt(P.done14 || 0)], ["Added", fmt(P.added14 || 0)], ["14d", r(P.rate) + "/d"], ["7d", r(cs.p7)]],
      [["Left", fmt(P.left)], ["Done", fmt(P.done14 || 0)], ["Added", fmt(P.added14 || 0)], ["14d", r(P.rate)]]]
      : [[["Left", fmt(P.left)], ["7d", r(cs.p7)], ["Trend", slope]]];
    var crs = undated.replace("credit-recommendation wordings", "CR wordings");
    var curStrip = QC.dateN != null ? [
      [["Left", fmt(QC.left)], ["Done 14d", fmt(QC.done14)], ["Added", fmt(QC.added14)], ["14d", r(QC.p14) + "/d"], ["7d", r(QC.p7)], ["Need", r(QC.need)]],
      [["Left", fmt(QC.left)], ["Done", fmt(QC.done14)], ["Added", fmt(QC.added14)], ["14d", r(QC.p14) + "/d"], ["7d", r(QC.p7)]],
      [["Left", fmt(QC.left)], ["Done", fmt(QC.done14)], ["Added", fmt(QC.added14)], ["14d", r(QC.p14)]]]
      : Q.day != null ? [[["Left", Q.last ? fmt(Q.last.remaining) : "0"], ["Pace", Q.last ? r(Q.last.pace) + "/d" : ""], ["Trend", r(qs.trendNow) + "/d"]]]
      : [[["Idle 7d", undated], ["Last", r(qs.last)], ["Trend", r(qs.trendNow) + "/d"]],
         [["Idle 7d", crs], ["Last", r(qs.last)], ["Trend", r(qs.trendNow) + "/d"]],
         [["Idle 7d", crs], ["Trend", r(qs.trendNow) + "/d"]]];
    function tableBtn(chartEl) {
      var fold = chartEl && chartEl.querySelector ? chartEl.querySelector("details.cmf-tablefold") : null;
      if (!fold) return null;
      var sum = fold.querySelector("summary"); if (sum) sum.className = "cmf-sr";
      var b = el("button", { type: "button", cls: "cmn-word cmf-title-table", "aria-expanded": "false", text: "table" });
      b.addEventListener("click", function () { fold.open = !fold.open; });
      fold.addEventListener("toggle", function () { b.setAttribute("aria-expanded", String(fold.open)); });
      return b;
    }
    /* Sam, 9:18 PM PT: the top line is only the panel's name and the "table" toggle; the date and the figures it repeated
       live in the stat table, the hover and the sidebar, and stay here as screen-reader text. */
    function stripWords(v) { return v.map(function (kv) { return (kv[0] ? kv[0] + " " : (kv[2] ? kv[2] + " " : "")) + kv[1]; }).join(", "); }
    function titleLine(chartEl, name, dayN, full, strip) {
      /* Sam, 9:21 PM PT: no "table" toggle and no folded daily table; the daily figures are in the line's sidebar
         (Enter on the focused chart, a click on a line, or the row's name in the table below). */
      var fold = chartEl && chartEl.querySelector ? chartEl.querySelector("details.cmf-tablefold") : null;
      if (fold && fold.parentNode) fold.parentNode.removeChild(fold);
      var btn = null, line = el("p", { cls: "cmf-title1" }, [el("span", { cls: "cmf-title-l", text: name }),
        el("span", { cls: "cmf-sr", text: ". ETA " + (dayN == null ? "TBA" : longDate(dayN)) + (dayN == null ? ". " : ", estimated. ") + full + " " + stripWords(strip) + ". Daily figures: press Enter on the chart, or use this line's name in the table below, to open its sidebar." })]);
      if (btn) { line.appendChild(document.createTextNode(" ")); line.appendChild(btn); }
      return line;
    }
    var t1 = titleLine(cc, "Collect Progress", E.doneN, colFull, colStrip[0]), t2 = titleLine(qc, "Curate Progress", QC.dateN != null ? QC.dateN : Q.day, QC.dateN != null ? F1.notes.curate_date + " " + curFull : curFull, curStrip[0]);
    /* A dense stat row per line (Sam, 8:46 PM PT): real figures only, blank where none exists. */
    function spark(vals, cap) {
      var n = vals.length, mx = 1; vals.forEach(function (v) { if (v != null) mx = Math.max(mx, cap != null ? Math.min(v, cap) : v); });
      var d = "", pen = false;
      vals.forEach(function (v, i) { if (v == null) { pen = false; return; } var X = (i + 0.5) * 56 / n, Y = 14 - Math.min(v, cap != null ? cap : v) / mx * 13; d += (pen ? " L" : " M") + X.toFixed(1) + " " + Y.toFixed(1); pen = true; });
      var sv = svgEl("svg", { viewBox: "0 0 56 14", preserveAspectRatio: "none", "class": "cmf-spark", "aria-hidden": "true" });
      if (d) sv.appendChild(svgEl("path", { d: d.trim() }));
      return sv;
    }
    var TW = M.two, lastP = cs.last || {}, Co = M.courses || {};
    /* Courses w/ SLOs (Sam, 9:09 PM PT), the Programs row's way: the 30-day trend's value today on the daily SLO rise
       (commons_history outcomes, the last day restamped from the live read); Need = left over the days to the Collect ETA;
       ETA = today + left at the 30-day average rise. */
    var sloD = TW.map(function (q) { return { n: q.n, v: q.slo }; }), sloT = trendOf(sloD), sloV = sloD.filter(function (d) { return d.v != null; });
    var sloLastN = TW.length ? TW[TW.length - 1].n : null, slo30 = sloV.length ? sloV.reduce(function (s, d) { return s + d.v; }, 0) / sloV.length : null;
    var sloTrend = sloT ? Math.max(0, sloT.at(sloD.length - 1)) : null;
    var sloNeed = F1.slos.need, sloEta = F1.slos.dateN, objNeed = F1.objectives.need, objEta = F1.objectives.dateN, objB = F1.objectives.burn;
    var curSet = F1.curate.n, curOf = F1.curate.of, curShare = F1.curate.share;
    function bar(sh, tip) { return sh == null ? [] : [el("span", { cls: "cmf-breadth", title: tip }, [el("span", { cls: "cmf-breadth-track", "aria-hidden": "true" }, [el("span", { cls: "cmf-breadth-fill", style: "width:" + (sh * 100).toFixed(1) + "%" })]), Math.round(sh * 100) + "%"])]; }
    var share = P.target > 0 ? (P.complete + (P.gapsNoted || 0)) / P.target : null;
    function td(t, cls) { return el("td", { cls: t === "" || t == null ? "cmf-na" : cls || null, text: t == null ? "" : t }); }
    /* A control that opens nothing is no control (S813): with no view to open, the row's name is plain text. */
    function rowBtn(text, fn) { if (!fn) return el("span", { text: text }); var b = el("button", { type: "button", cls: "cmn-word", text: text }); b.addEventListener("click", fn); return b; }
    /* The Today column (COB-30): "Today" only when the census ran on the PT day the page is read; otherwise it names the
       day and the stamp of the last census, and the screen-reader caption says which day each row's figure is. */
    var nowFresh = M.lastN === ptDay(Date.now()), nowLabel = lastDayLabel(M.lastN, M.censusAt, "census");
    var nowHead = nowFresh ? "Today" : "As of " + shortDay(M.lastN);
    var nowWords = "The column “" + nowHead + "” holds Programs and Courses w/ SLOs from " + (nowFresh ? "today's census"
      : (M.censusAt != null ? "the last census, " + longDate(ptDay(M.censusAt)) + ", " + ptTime(M.censusAt) + " PT" : "the figures of " + longDate(M.lastN)) + "; the census has not run today")
      + (Q.lastN != null ? ", and Curate ETA from the daily build of " + longDate(Q.lastN) : "");
    var stat = el("table", { cls: "cmf-stat" }, [
      el("caption", { cls: "cmf-sr", text: "Phase 1 lines at a glance. " + nowWords + "; 7d is the last 7 days' average a day; 30d trend is the trend line's value on the last day; Need is the pace the date needs; Left is what is still to do; ETA is the estimated date." }),
      el("thead", null, [el("tr", null, ["Line", "30 days", nowHead, "7d", "30d trend", "Need", "Left", "Collected", "ETA"].map(function (h) { return el("th", { scope: "col", text: h, title: h === nowHead && !nowFresh ? nowLabel : null }); }))]),
      el("tbody", null, [
        el("tr", null, [el("th", { scope: "row" }, [rowBtn("Programs", function () { cc._open && cc._open("programs"); })]), el("td", null, [spark(TW.map(function (q) { return q.vp == null ? null : q.v; }), cs.axMax)]),
          td(lastP.v == null ? "" : fmt(lastP.v) + (lastP.v > cs.axMax ? "*" : "")), td(r(cs.p7) + "/d"), td(r(cs.trendNow) + "/d"), td(r(cs.need) + "/d"), td(fmt(P.left)),
          el("td", null, share == null ? [] : [el("span", { cls: "cmf-breadth" }, [el("span", { cls: "cmf-breadth-track", "aria-hidden": "true" }, [el("span", { cls: "cmf-breadth-fill", style: "width:" + (share * 100).toFixed(1) + "%" })]), Math.round(share * 100) + "%"])]),
          td(E.doneN == null ? "TBA" : sd(E.doneN), "cmf-eta-cell")]),
        el("tr", null, [el("th", { scope: "row" }, [rowBtn("Courses w/ SLOs", function () { cc._open && cc._open("courses"); })]), el("td", null, [spark(TW.map(function (q) { return q.slo; }))]),
          td(lastP.slo == null ? "" : "+" + fmt(lastP.slo)), td(M.slo7 && M.slo7.pace != null ? r(M.slo7.pace) + "/d" : ""), td(sloTrend == null ? "" : r(sloTrend) + "/d"), td(sloNeed == null ? "" : r(sloNeed) + "/d"), td(Co.sloLeft == null ? "" : fmt(Co.sloLeft)),
          el("td", null, Co.active > 0 && Co.slo != null ? [el("span", { cls: "cmf-breadth", title: fmt(Co.slo) + " of " + fmt(Co.active) + " courses on programs active in COCI have SLOs" }, [el("span", { cls: "cmf-breadth-track", "aria-hidden": "true" }, [el("span", { cls: "cmf-breadth-fill", style: "width:" + (Co.slo / Co.active * 100).toFixed(1) + "%" })]), Math.round(Co.slo / Co.active * 100) + "%"])] : []), td(sloEta == null ? "" : sd(sloEta), "cmf-eta-cell")]),
        el("tr", null, [el("th", { scope: "row" }, [rowBtn("Courses w/ objectives", cc._open ? function () { cc._open("objectives"); } : null)]), el("td", null, [spark(TW.map(function (q) { return q.obj; }))]),
          td(lastP.obj == null ? "" : "+" + fmt(lastP.obj)), td(objB && objB.done7 != null ? r(objB.done7 / 7) + "/d" : ""), td(""), td(objNeed == null ? "" : r(objNeed) + "/d"), td(Co.objLeft == null ? "" : fmt(Co.objLeft)),
          el("td", null, Co.active > 0 && Co.obj != null ? [el("span", { cls: "cmf-breadth", title: fmt(Co.obj) + " of " + fmt(Co.active) + " courses on programs active in COCI have objectives" }, [el("span", { cls: "cmf-breadth-track", "aria-hidden": "true" }, [el("span", { cls: "cmf-breadth-fill", style: "width:" + (Co.obj / Co.active * 100).toFixed(1) + "%" })]), Math.round(Co.obj / Co.active * 100) + "%"])] : []), td(objEta == null ? "" : sd(objEta), "cmf-eta-cell")]),
        el("tr", null, [el("th", { scope: "row" }, [rowBtn("Curate ETA", function () { qc._open && qc._open("items"); })]), el("td", null, [spark((Q.days || []).map(function (d) { return d.v; }), qs.axMax)]),
          td(qs.last == null ? "" : fmt(qs.last) + (qs.lastBar ? "*" : "")), td(QC.p7 == null ? "" : r(QC.p7) + "/d"), td(qs.trendNow == null ? "" : r(qs.trendNow) + "/d"), td(QC.need == null ? "TBA" : r(QC.need) + "/d"), td(QC.left == null ? "" : fmt(QC.left)), el("td", null, bar(curShare, fmt(curSet) + " of " + fmt(curOf) + " settled across the four references")), td(QC.dateN == null ? "TBA" : sd(QC.dateN), "cmf-eta-cell")])
      ])]);
    var sec = el("section", { cls: "cmf-eta cmf-eta-two", "aria-labelledby": "cmf-eta-h" }, [
      el("h3", { id: "cmf-eta-h", cls: "cmf-eta-h cmf-sr", text: "Phase 1 Dates" }),
      el("div", { cls: "cmf-dates cmf-dates-two" }, [
        el("div", { cls: "cmf-eta-col", id: "cmf-eta-collect" }, [t1, cc]),
        el("div", { cls: "cmf-eta-col", id: "cmf-eta-curate" }, [t2, qc])
      ]),
      el("div", { cls: "cmf-tablewrap cmf-statwrap", role: "region", "aria-label": "Phase 1 lines at a glance", tabindex: "0" }, [stat])
    ]);
    /* No narrow face on this device: the house sans, a touch tighter (no web-font download either way). */
    try {
      var cv = document.createElement("canvas").getContext("2d"), probe = "Collect ETA: Jan 6, 2027 0123456789", have = [];
      ["Arial Narrow", "Roboto Condensed", "Helvetica Neue Condensed"].forEach(function (f) {
        cv.font = "12px '" + f + "', monospace"; var a1 = cv.measureText(probe).width; cv.font = "12px monospace"; var b1 = cv.measureText(probe).width;
        cv.font = "12px '" + f + "', serif"; var a2 = cv.measureText(probe).width; cv.font = "12px serif"; var b2 = cv.measureText(probe).width;
        if (a1 !== b1 || a2 !== b2) have.push(f);
      });
      document.documentElement.classList.toggle("cmf-nonarrow", !have.length);
      sec.setAttribute("data-narrow", have.join(", ") || "none");
    } catch (e) {}
    return sec;
  }

  /* ── the daily charts (item 7): what was done each day (solid) against the daily pace the estimated date needs
     (dashed) and a trend line (dotted); the collection chart adds cost per day in a second panel on the same dates and
     at the same height. Hover, a tap or the arrow keys read one day's figures; the table under each holds every figure
     as text. One function draws both, so the two graphs match. ── */
  var NS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }
  function trendOf(D) {
    var pts = D.map(function (d, i) { return d.v == null ? null : [i, d.v]; }).filter(Boolean);
    if (pts.length < 2) return null;
    var n = pts.length, sx = 0, sy = 0, sxx = 0, sxy = 0;
    pts.forEach(function (q) { sx += q[0]; sy += q[1]; sxx += q[0] * q[0]; sxy += q[0] * q[1]; });
    var den = n * sxx - sx * sx;
    if (!den) return null;
    var b = (n * sxy - sx * sy) / den, a0 = (sy - b * sx) / n;
    return { at: function (i) { return a0 + b * i; } };
  }
  function usd(v) { return "$" + Math.round(v).toLocaleString("en-US"); }
  /* (Sam, 2026-11-29 8:30 PM PT): a line's sidebar. A click on a line (the nearest line to the pointer, on that
     day), Enter on the focused chart, or a line's name in the legend opens it in the Jobs sidebar's slot, in the Jobs
     panel's look; Jobs comes back when it closes. Close or Esc closes it, and focus returns to the chart. */
  var LINE_PANEL = null;
  function closeLinePanel() {
    var S = LINE_PANEL; if (!S) return;
    LINE_PANEL = null;
    if (S.aside.parentNode) S.aside.parentNode.removeChild(S.aside);
    var jobs = document.getElementById("cmf-jobs"), page = document.querySelector(".cmf-page");
    if (jobs && !S.jobsHidden) jobs.removeAttribute("hidden");
    if (page && S.jobsOff) page.classList.add("cmf-jobs-off");
    if (page) { if (S.w) page.style.setProperty("--cmf-jobs-w", S.w); else page.style.removeProperty("--cmf-jobs-w"); }
    document.removeEventListener("keydown", S.esc, true);
    if (S.back && S.back.focus) S.back.focus();
  }
  function openLinePanel(spec) {
    var page = document.querySelector(".cmf-page");
    if (!page) return;
    var back = LINE_PANEL ? LINE_PANEL.back : spec.back;
    var keep = LINE_PANEL ? { jobsHidden: LINE_PANEL.jobsHidden, jobsOff: LINE_PANEL.jobsOff, w: LINE_PANEL.w } : null;
    if (LINE_PANEL) { LINE_PANEL.back = null; closeLinePanel(); }
    if (PL.view) closeBar(false);   /* the Detailed View bar and its row panel close first, so the two modes never fight */
    var jobs = document.getElementById("cmf-jobs");
    var S = { back: back, jobsHidden: keep ? keep.jobsHidden : !!(jobs && jobs.hasAttribute("hidden")), jobsOff: keep ? keep.jobsOff : page.classList.contains("cmf-jobs-off") };
    var close = el("button", { type: "button", cls: "cmn-word cmf-jobs-close", id: "cmf-line-close", text: "Close" });
    close.addEventListener("click", closeLinePanel);
    var kids = [p(/^Phase 1 /.test(spec.path) ? [onPage("cmf-card-plan", "Phase 1"), spec.path.slice(7)] : [spec.path], "cmf-jobs-path")];
    var body = [];
    (spec.paras || []).forEach(function (t) { body.push(p([t], "cmf-line-p")); });
    if (spec.day && spec.day.length) {
      body.push(el("h3", { cls: "cmf-line-h3", text: spec.dayTitle }));
      body.push(el("dl", { cls: "cmf-line-dl" }, [].concat.apply([], spec.day.map(function (r) { return [el("dt", { text: r[0] }), el("dd", { text: r[1] })]; }))));
    }
    if (spec.table) {
      body.push(el("h3", { cls: "cmf-line-h3", text: spec.table.title }));
      body.push(el("div", { cls: "cmf-tablewrap", role: "region", "aria-label": spec.table.title, tabindex: "0" }, [el("table", { cls: "cmf-table" }, [
        el("thead", null, [el("tr", null, spec.table.heads.map(function (h) { return el("th", { scope: "col", text: h }); }))]),
        el("tbody", null, spec.table.rows.map(function (r) { return el("tr", { cls: r.hit ? "cmf-line-hit" : null }, [el("th", { scope: "row", text: r.cells[0] })].concat(r.cells.slice(1).map(function (c) { return el("td", { text: c }); }))); }))])]));
    }
    if (spec.others && spec.others.length) body.push(p(["Other lines: "].concat([].concat.apply([], spec.others.map(function (o, k) {
      var b = el("button", { type: "button", cls: "cmn-word", text: o.name }); b.addEventListener("click", o.open);
      return k ? [", ", b] : [b]; }))), "cmf-line-others"));
    var aside = el("aside", { cls: "cmf-jobs cmf-line", id: "cmf-line", "aria-labelledby": "cmf-line-h" }, [
      el("div", { cls: "cmf-jobs-col" }, [
        el("div", { cls: "cmf-jobs-head" }, [el("div", { cls: "cmf-jobs-top" }, kids.concat([close])),
          el("h2", { id: "cmf-line-h", cls: "cmf-jobs-h", tabindex: "-1", text: spec.title })]),
        el("div", { cls: "cmf-jobs-in" }, body)])]);
    if (jobs) jobs.setAttribute("hidden", "");
    S.w = keep ? keep.w : page.style.getPropertyValue("--cmf-jobs-w");
    page.style.setProperty("--cmf-jobs-w", "340px");
    page.classList.remove("cmf-jobs-off");
    page.insertBefore(aside, page.firstChild);
    S.aside = aside;
    /* The line panel's Escape never takes the key from a Detailed View or a row panel (none is open beside it). */
    S.esc = function (e) { if (e.key === "Escape" && !PL.view && !PL.panel) { e.preventDefault(); e.stopPropagation(); closeLinePanel(); } };
    document.addEventListener("keydown", S.esc, true);
    LINE_PANEL = S;
    var hit = aside.querySelector(".cmf-line-hit"); if (hit && hit.scrollIntoView) hit.scrollIntoView({ block: "nearest" });
    var h = document.getElementById("cmf-line-h"); if (h) h.focus();
  }
  /* The nearest line to a pointer's height on one day: lines = [{ key, at(i) -> drawn value or null }]. */
  function nearestLine(lines, i, yPx, toPx) {
    var best = null;
    lines.forEach(function (L) { var v = L.at(i); if (v == null) return; var d = Math.abs(toPx(v) - yPx); if (!best || d < best.d) best = { key: L.key, d: d }; });
    return best ? best.key : null;
  }
  /* Direct labels at a plot's right edge (no legend): [{ t, v }], y from the chart's scale in a 120-unit box; nudged
     apart so two never overlap. */
  function directLabels(box, items, yOf) {
    var L = items.filter(function (q) { return q.v != null; }).map(function (q) { return { t: q.t, y: yOf(q.v) }; }).sort(function (a, b) { return a.y - b.y; });
    /* Labels are ~11px tall; the plot is 75px for 120 units, so keep them 19 units apart and inside the plot. */
    var G = 19, lo = 6, hi = 116;
    for (var k = 1; k < L.length; k++) if (L[k].y - L[k - 1].y < G) L[k].y = L[k - 1].y + G;
    if (L.length && L[L.length - 1].y > hi) { L[L.length - 1].y = hi; for (var j = L.length - 2; j >= 0; j--) if (L[j + 1].y - L[j].y < G) L[j].y = L[j + 1].y - G; }
    L.forEach(function (q) { q.y = Math.max(lo, q.y); });
    L.forEach(function (q) { box.appendChild(el("span", { cls: "cmf-dlab", "aria-hidden": "true", text: q.t, style: "right:0;top:" + (q.y / 120 * 100).toFixed(1) + "%" })); });
  }
  function chart(M) {
    /* (Sam, 2026-11-29): two solid lines on one programs-a-day axis, projected to the Data Collection date.
       Programs: the day's rise in complete, plus named-gap programs on the day a census first listed them, plus the
       programs a later rule day collected (asterisked above the ordinary scale, out of the pace and the trend). Courses: the day's rise in courses with SLOs on programs active in COCI, drawn at 10 courses to 1 program.
       No bars, no cost panel. */
    var D = M.two, h = D.length, E = M.collectEta, P = M.programs, need = M.needPace, T = trendOf(D.map(function (d) { return { v: d.vp }; }));
    var F = E.doneN != null && E.doneN > M.lastN ? E.doneN - M.lastN : 0, N = h + F, W = 600, H1 = 120;
    /* COB-30: the last data day reads "today" only when it is today's PT day; otherwise the last census's stamp. No
       point is drawn for a day the census has not run. */
    var lastFresh = D[h - 1].n === ptDay(Date.now()), lastLabel = lastDayLabel(D[h - 1].n, M.censusAt, "census");
    var p7 = M.pace7, p7from = P.fromN != null ? P.fromN - D[0].n : null;
    function nOf(i) { return D[0].n + i; }
    function tAt(i) { return T ? Math.max(0, T.at(i)) : null; }
    var max1 = 1;
    /* The axis from the ordinary days only (Sam, 8:21 PM PT): a rule day's extra programs never set it. */
    D.forEach(function (d) { if (d.vp != null) max1 = Math.max(max1, d.vp); if (d.cv != null) max1 = Math.max(max1, d.cv); });
    if (need != null) max1 = Math.max(max1, need);
    if (p7 != null) max1 = Math.max(max1, p7);
    if (T) max1 = Math.max(max1, tAt(0), tAt(N - 1));
    var axMax = max1; max1 = max1 * 1.15;   /* headroom above the tallest point, so the asterisk sits clear of it */
    function x(i) { return (i + 0.5) * W / N; }
    function y1(v) { return H1 - Math.max(0, Math.min(v, axMax)) / max1 * (H1 - 6); }
    var top = svgEl("svg", { viewBox: "0 0 " + W + " " + H1, preserveAspectRatio: "none", "class": "cmf-plot", "aria-hidden": "true" });
    [0.25, 0.5, 0.75].forEach(function (f) { top.appendChild(svgEl("line", { x1: 0, x2: W, y1: (H1 * f).toFixed(1), y2: (H1 * f).toFixed(1), "class": "cmf-grid" })); });
    top.appendChild(svgEl("line", { x1: 0, x2: W, y1: H1, y2: H1, "class": "cmf-base" }));
    function path(key, cls) {
      var d = "", pen = false;
      D.forEach(function (r, i) { if (r[key] == null) { pen = false; return; } d += (pen ? " L" : " M") + x(i).toFixed(1) + " " + y1(r[key]).toFixed(1); pen = true; });
      if (d) top.appendChild(svgEl("path", { d: d.trim(), "class": cls }));
    }
    if (need != null) top.appendChild(svgEl("line", { x1: x(0).toFixed(1), x2: x(N - 1).toFixed(1), y1: y1(need).toFixed(1), y2: y1(need).toFixed(1), "class": "cmf-l-need" }));
    if (T) top.appendChild(svgEl("line", { x1: x(0).toFixed(1), x2: x(N - 1).toFixed(1), y1: y1(tAt(0)).toFixed(1), y2: y1(tAt(N - 1)).toFixed(1), "class": "cmf-l-trend" }));
    if (p7 != null && p7from != null) top.appendChild(svgEl("line", { x1: x(p7from).toFixed(1), x2: x(N - 1).toFixed(1), y1: y1(p7).toFixed(1), y2: y1(p7).toFixed(1), "class": "cmf-l-pace7" }));
    path("cv", "cmf-l-course");
    path("v", "cmf-l-actual");
    D.forEach(function (r, i) {
      if (r.cv == null) return;
      var cx = x(i), cy = y1(r.cv), s = 3.2;
      top.appendChild(svgEl("path", { d: "M" + cx.toFixed(1) + " " + (cy - s).toFixed(1) + " L" + (cx + s).toFixed(1) + " " + cy.toFixed(1) + " L" + cx.toFixed(1) + " " + (cy + s).toFixed(1) + " L" + (cx - s).toFixed(1) + " " + cy.toFixed(1) + " Z", "class": "cmf-dot-course" }));
    });
    var stars = [];
    D.forEach(function (r, i) {
      if (r.v == null) return;
      if (r.v > axMax) { stars.push(i); return; }   /* the line stops at the ordinary scale; an asterisk, not a dot */
      top.appendChild(svgEl("circle", { cx: x(i).toFixed(1), cy: y1(r.v).toFixed(1), r: 2.5, "class": "cmf-dot" }));
    });
    top.appendChild(svgEl("line", { x1: x(h - 1).toFixed(1), x2: x(h - 1).toFixed(1), y1: 0, y2: H1, "class": "cmf-l-today" }));
    var mark = svgEl("line", { y1: 0, y2: H1, "class": "cmf-mark" });
    top.appendChild(mark);
    function a(v) { return "about " + fmt(Math.round(v)) + " a day"; }
    function lines(i) {
      var out = [];
      if (need != null) out.push("pace needed " + a(need));
      if (T) out.push("30-day trend" + (i >= h ? ", continued, " : " ") + a(tAt(i)));
      if (p7 != null && p7from != null && i >= p7from) out.push("last 7 days’ pace" + (i >= h ? ", continued, " : " ") + a(p7));
      return out;
    }
    function dayWords(i) {
      var n = nOf(i), lead = longDate(n) + (n === E.doneN ? ", the estimated date" : "") + ":";
      if (i >= h) return lead + " no collection yet. " + cap(lines(i).join("; ")) + ".";
      var r = D[i], out = [];
      if (r.v == null) out.push("no count of programs");
      else out.push(fmt(r.v) + " programs collected (complete rose " + fmt(r.complete) + (r.named ? ", and " + fmt(r.named) + " were first collected with a named gap" : "") + (r.bar ? ", and " + fmt(r.bar) + " were collected when the confidence-bar rule began counting them, the no-hard-gates rule of November 28" : "") + ")" + (r.v > axMax ? "; the line stops at the ordinary scale, marked with an asterisk" : ""));
      if (r.rule) out.push(ruleWords(r));
      out.push(r.slo == null ? "no count of courses that day" : "courses with SLOs rose " + fmt(r.slo) + " (drawn at " + fmt(Math.round(r.cv * 10) / 10) + "), courses with objectives rose " + fmt(r.obj));
      return lead + " " + out.concat(lines(i)).join("; ") + ".";
    }
    function ruleWords(r) {
      var earlier = r.gaps - r.named;
      return firstRule(r) ? "the count of programs collected with a gap noted rose " + fmt(r.gaps) + " because a counting rule began counting them; " + fmt(earlier) + " of them are drawn on the days they first appeared"
        : "the " + fmt(r.bar) + " stay out of the pace, the trend and the date";
    }
    function firstRule(r) { var f = D.filter(function (q) { return q.rule; })[0]; return f === r; }
    function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
    var readout = el("p", { cls: "cmf-readout cmf-sr", id: "cmf-readout", "aria-live": "polite" });
    var cur = h - 1;
    function show(i) { cur = Math.max(0, Math.min(N - 1, i)); mark.setAttribute("x1", x(cur).toFixed(1)); mark.setAttribute("x2", x(cur).toFixed(1)); readout.textContent = dayWords(cur); }
    function pct(i) { return (x(i) / W * 100).toFixed(2) + "%"; }
    var ax = el("div", { cls: "cmf-axis cmf-axis-x2" }, [
      el("span", { text: shortDay(nOf(0)), style: "left:0" }),
      el("span", { text: lastLabel, style: "left:" + pct(h - 1) + ";transform:translateX(-50%)" }),
      F ? el("span", { text: shortDay(nOf(N - 1)) + ", " + new Date(nOf(N - 1) * 86400000).getUTCFullYear() + " ETA", style: "right:0" }) : null]);
    var plotbox = el("div", { cls: "cmf-plotbox" }, [top].concat(stars.map(function (i) { return el("span", { cls: "cmf-star", "aria-hidden": "true", text: "*", style: "left:" + pct(i) + ";top:" + (y1(axMax) / H1 * 100).toFixed(1) + "%" }); })));
    var ends = [];
    if (need != null) ends.push({ t: "Need " + fmt(Math.round(need)), v: need });
    if (p7 != null) ends.push({ t: "7d " + fmt(Math.round(p7)), v: p7 });
    if (T) ends.push({ t: "Trend " + fmt(Math.round(tAt(N - 1))), v: tAt(N - 1) });
    directLabels(plotbox, ends, function (v) { return y1(v) / H1 * 120; });
    stars.forEach(function (i) { plotbox.appendChild(el("span", { cls: "cmf-dlab cmf-dlab-at", "aria-hidden": "true", text: fmt(D[i].v), style: "left:calc(" + pct(i) + " + 7px);top:" + (y1(axMax) / H1 * 100).toFixed(1) + "%" })); });
    var plots = el("div", { cls: "cmf-plots", tabindex: "0", role: "group", id: "cmf-plots",
      "aria-label": "Programs a day, with courses with SLOs drawn at 10 to 1, " + longDate(nOf(0)) + " to " + longDate(nOf(h - 1)) + (F ? ", continued to " + longDate(nOf(N - 1)) : "") + ". The left and right arrow keys read one day at a time; Enter opens the programs line’s sidebar.", "aria-describedby": "cmf-readout" }, [
      el("p", { cls: "cmf-axis cmf-sr", text: "Programs a day, up to " + fmt(Math.round(axMax)) + " (courses with SLOs drawn at 10 to 1)" }),
      plotbox, ax]);
    /* Lines a click can open, nearest to the pointer on that day (drawn values). */
    var LINES = [
      { key: "programs", at: function (i) { return i < h && D[i].v != null ? Math.min(D[i].v, axMax) : null; } },
      { key: "courses", at: function (i) { return i < h ? D[i].cv : null; } },
      { key: "need", at: function () { return need; } },
      { key: "trend", at: function (i) { return T ? tAt(i) : null; } },
      { key: "pace7", at: function (i) { return p7 != null && p7from != null && i >= p7from ? p7 : null; } }];
    var NAMES = { programs: "Programs", courses: "Courses with SLOs", objectives: "Courses with objectives", need: "Pace needed", trend: "30-day trend", pace7: "Last 7 days’ pace" };
    function figure(key, i) {
      var r = i < h ? D[i] : null;
      if (key === "programs") return r && r.v != null ? fmt(r.v) + (r.v > axMax ? "*" : "") : "no collection yet";
      if (key === "courses") return r ? (r.slo == null ? "no count" : fmt(r.slo) + " (drawn at " + fmt(Math.round(r.cv * 10) / 10) + ")") : "no count";
      if (key === "objectives") return r && r.obj != null ? fmt(r.obj) : "no count";
      if (key === "need") return need == null ? "TBA" : "about " + fmt(Math.round(need)) + " a day";
      if (key === "trend") return T ? "about " + fmt(Math.round(tAt(i))) + " a day" : "TBA";
      return p7 != null ? "about " + fmt(Math.round(p7)) + " a day" : "TBA";
    }
    var tip = el("div", { cls: "cmf-tip", "aria-hidden": "true", hidden: true });
    plotbox.appendChild(tip);
    function at(e) {
      var r = top.getBoundingClientRect(); if (!r.width) return null;
      var i = Math.max(0, Math.min(N - 1, Math.floor((e.clientX - r.left) / r.width * N)));
      var key = nearestLine(LINES, i, e.clientY - r.top, function (v) { return y1(v) / H1 * r.height; }) || "programs";
      return { i: i, key: key, x: e.clientX - r.left, w: r.width };
    }
    function tipShow(t) {
      var r = t.i < h ? D[t.i] : null, star = t.key === "programs" && r && r.v > axMax;
      tip.textContent = "";
      tip.appendChild(el("span", { text: shortDay(nOf(t.i)) + ": " + NAMES[t.key] + " " + figure(t.key, t.i) }));
      if (star) tip.appendChild(el("span", { text: "* stops at the scale; " + fmt(r.bar) + " by the confidence-bar rule" }));
      tip.style.left = Math.max(0, Math.min(t.x, t.w - 10)) + "px";
      tip.style.transform = t.x > t.w / 2 ? "translateX(-100%)" : "none";
      tip.removeAttribute("hidden");
    }
    plots.addEventListener("mousemove", function (e) { var t = at(e); if (!t) return; show(t.i); tipShow(t); });
    plots.addEventListener("mouseleave", function () { tip.setAttribute("hidden", ""); });
    plots.addEventListener("click", function (e) { var t = at(e); if (!t) return; show(t.i); openLinePanel(spec(t.key, t.i)); });
    plots.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); openLinePanel(spec("programs", cur)); return; }
      var k = e.key, to = k === "ArrowLeft" ? cur - 1 : k === "ArrowRight" ? cur + 1 : k === "Home" ? 0 : k === "End" ? N - 1 : null;
      if (to == null) return; e.preventDefault(); show(to);
    });
    /* A line's sidebar: a short explanation, the day's figures, a compact table, the other lines as words. */
    function spec(key, i) {
      var r = i < h ? D[i] : null, rowsOf, heads, paras, day = [];
      function hist(f) { return D.map(function (q, j) { return { hit: j === i, cells: [shortDay(q.n)].concat(f(q, j)) }; }); }
      if (key === "programs") {
        paras = ["Solid line, round dots. Each day: the rise in complete, plus programs first listed as collected with a named gap that day. Issuer skills are not on it.",
          firstDays.length ? firstDays.join(", ") + ": the gap-noted total began counting (" + fmt(D.filter(function (q) { return q.firstRule; })[0].gaps) + "); those programs are drawn on the days they first appeared." : "",
          barDays.length ? "* " + barDays.map(function (q) { return shortDay(q.n); }).join(", ") + ": the line stops at the ordinary scale; " + barDays.map(function (q) { return fmt(q.bar); }).join(", ") + " more were collected when the confidence-bar rule began (the no-hard-gates rule of November 28). Out of the pace, trend and date." : ""];
        if (r) day = day.concat([["Drawn", r.v == null ? "no count" : fmt(r.v)], ["Complete rose", fmt(r.complete)], ["Named gap, first listed", fmt(r.named)]].concat(r.bar ? [["Confidence-bar rule", fmt(r.bar)]] : []));
        heads = ["Day", "Drawn", "Complete", "Named gap"].concat(barDays.length ? ["Bar rule"] : []);
        rowsOf = hist(function (q) { return [q.v == null ? "no count" : fmt(q.v), fmt(q.complete), fmt(q.named)].concat(barDays.length ? [q.bar ? fmt(q.bar) : ""] : []); });
      } else if (key === "courses") {
        paras = ["Thin solid line, open diamonds. The rise in courses with SLOs on programs active in COCI, drawn at 10 courses to 1 program. The objective-course rise is beside it. No course date."];
        if (r) day = day.concat([["SLO courses rose", r.slo == null ? "no count" : fmt(r.slo)], ["Drawn at", r.cv == null ? "" : fmt(Math.round(r.cv * 10) / 10)], ["Objective courses rose", r.obj == null ? "no count" : fmt(r.obj)]]);
        heads = ["Day", "SLO", "Objective"];
        rowsOf = hist(function (q) { return [q.slo == null ? "no count" : fmt(q.slo), q.obj == null ? "no count" : fmt(q.obj)]; });
        var f0 = D.findIndex(function (q) { return q.slo != null; }); if (f0 > 0) rowsOf = rowsOf.slice(f0);
      } else if (key === "objectives") {
        /* The objectives row's view (S813, #4834's follow-up): the same daily rise the SLO view carries, read for
           objectives. It is not drawn on the chart; the table holds it. */
        paras = ["The rise in courses with course objectives on programs active in COCI, each day. It is not drawn on the chart; the table holds it. The SLO-course rise is beside it."];
        if (r) day = day.concat([["Objective courses rose", r.obj == null ? "no count" : fmt(r.obj)], ["SLO courses rose", r.slo == null ? "no count" : fmt(r.slo)]]);
        heads = ["Day", "Objective", "SLO"];
        rowsOf = hist(function (q) { return [q.obj == null ? "no count" : fmt(q.obj), q.slo == null ? "no count" : fmt(q.slo)]; });
        var g0 = D.findIndex(function (q) { return q.obj != null; }); if (g0 > 0) rowsOf = rowsOf.slice(g0);
      } else {
        paras = [key === "need" ? "Dashed line, flat to the date: the daily pace the estimated date needs (about " + fmt(P.left) + " programs left)."
          : key === "trend" ? "Dotted line: the 30-day trend of programs, continued to the date. The confidence-bar rule's programs are out."
          : "Dash-dot line, flat: the last 7 days’ pace of programs, continued to the date. This pace sets the date. The confidence-bar rule's programs are out."];
        day.push([NAMES[key], figure(key, i)]);
        heads = ["Day", NAMES[key]]; rowsOf = [];
        var pick = key === "pace7" ? function (j) { return j >= p7from && j < h; } : function (j) { return j === 0 || j === h - 1 || j === N - 1 || (j > h - 1 && (j - (h - 1)) % 7 === 0); };
        for (var j = 0; j < N; j++) if (pick(j) || j === i) rowsOf.push({ hit: j === i, cells: [shortDay(nOf(j)) + (j === h - 1 ? (lastFresh ? ", today" : ", last census") : nOf(j) === E.doneN ? ", date" : ""), figure(key, j)] });
      }
      paras.push("Scale: up to " + fmt(Math.round(axMax)) + " programs a day; courses at 10 to 1.");
      return { back: plots, path: "Phase 1 Dates / Collect", title: NAMES[key], paras: paras.filter(Boolean),
        dayTitle: longDate(nOf(i)) + (i >= h ? ", no collection yet" : ""), day: day, table: { title: "By day", heads: heads, rows: rowsOf },
        others: Object.keys(NAMES).filter(function (k) { return k !== key; }).map(function (k) { return { name: NAMES[k], open: function () { openLinePanel(spec(k, i)); } }; }) };
    }
    show(cur);
    var ruleDays = D.filter(function (r) { return r.rule; }).map(function (r) { return shortDay(r.n); });
    var firstDays = D.filter(function (r) { return r.rule && r.firstRule; }).map(function (r) { return shortDay(r.n); });
    var barDays = D.filter(function (r) { return r.bar; });
    function li(cls, text) { return el("li", null, [el("span", { cls: "cmf-key " + cls, "aria-hidden": "true" }), text]); }
    var legend = el("ul", { cls: "cmf-legend cmf-sr" }, [
      li("cmf-key-actual", "Solid line, round dots: programs collected that day"),
      li("cmf-key-course", "Thin solid line, open diamonds: courses with SLOs that day, 10 courses to 1 program"),
      li("cmf-key-need", need != null ? "Dashed line: daily pace needed for the estimated date" : "Dashed line: daily pace needed, TBA while the date is TBA"),
      li("cmf-key-trend", T ? "Dotted line: 30-day trend of programs, continued" : "Dotted line: trend, TBA"),
      p7 != null ? li("cmf-key-pace7", "Dash-dot line: the last 7 days’ pace of programs, continued") : null,
      li("cmf-key-today", lastFresh ? "Upright line: today" : "Upright line: " + lastLabel),
      firstDays.length ? el("li", null, [firstDays.join(", ") + ": a counting rule began counting programs collected with a named gap; they are drawn on the days they first appeared"]) : null,      stars.length ? el("li", null, [el("span", { cls: "cmf-key cmf-key-star", "aria-hidden": "true", text: "*" }), "Asterisk: the line stops at the ordinary scale that day; the table holds the full count"]) : null
    ]);
    var heads = ["Day", "Programs drawn", "Complete rose", "Named gap, first listed", "Gap-noted count rose", "SLO courses rose", "Objective courses rose", "Pace needed", "30-day trend", "Last 7 days’ pace"];
    var rows = [];
    for (var i = 0; i < N; i++) {
      var r = i < h ? D[i] : null, L = function (v) { return v == null ? "no count" : fmt(v); };
      var cells = r ? [L(r.v), L(r.complete), fmt(r.named), r.gaps == null ? "no count" : r.rule ? fmt(r.gaps) + (firstRule(r) ? ", a counting rule began (" + fmt(r.gaps - r.named) + " drawn on earlier days)" : ": collected by the confidence-bar rule, drawn, out of pace and trend") : fmt(r.gaps), L(r.slo), L(r.obj)]
        : null;
      var tail = [need == null ? "TBA" : fmt(Math.round(need)), T ? fmt(Math.round(tAt(i))) : "TBA", p7 != null && p7from != null && i >= p7from ? fmt(Math.round(p7)) : ""];
      rows.push(el("tr", null, [el("th", { scope: "row", cls: r ? null : "cmf-future", text: shortDay(nOf(i)) + (nOf(i) === E.doneN ? ", estimated date" : "") })]
        .concat(cells ? cells.map(function (c) { return el("td", { text: c }); }) : [el("td", { cls: "cmf-future", colspan: "6", text: "no collection yet" })])
        .concat(tail.map(function (c) { return el("td", { cls: r ? null : "cmf-future", text: c }); }))));
    }
    var table = el("table", { cls: "cmf-table" }, [
      el("caption", { text: "Daily figures, " + longDate(nOf(0)) + " to " + longDate(nOf(h - 1)) + (F ? ", then the lines continued to " + longDate(nOf(N - 1)) : "") }),
      el("thead", null, [el("tr", null, heads.map(function (t) { return el("th", { scope: "col", text: t }); }))]),
      el("tbody", null, rows)]);
    var FIG = el("figure", { cls: "cmf-chart" }, [
      el("figcaption", { cls: "cmf-sr", text: "Programs collected each day, " + longDate(nOf(0)) + " to " + longDate(nOf(h - 1)) + ": the rise in complete, plus programs collected with a named gap on the day a census first listed them, not the day the total began counting them. " + (barDays.length ? "* On " + barDays.map(function (r) { return shortDay(r.n); }).join(", ") + " the line stops at the ordinary scale: " + barDays.map(function (r) { return fmt(r.bar); }).join(", ") + " more programs were collected that day when the confidence-bar rule began counting them (the no-hard-gates rule of November 28); a rule-change day stays out of the pace, the trend and the date." : "") + " Courses with SLOs on programs active in COCI are drawn at 10 to 1 so they do not dwarf programs; the rise in courses with objectives is in the table. Issuer skills are not on this chart. The graph continues to the estimated date: the solid lines end " + (lastFresh ? "today" : "on " + longDate(nOf(h - 1)) + ", the last census day") + ", dashed is the pace the date needs, dotted is the 30-day trend, and dash-dot is the last 7 days’ pace." }),
      plots, readout, legend,
      el("details", { cls: "cmf-tablefold" }, [el("summary", { text: "Daily figures table" }),
        el("div", { cls: "cmf-tablewrap", role: "region", "aria-label": "Daily figures table", tabindex: "0" }, [table])])
    ]);
    FIG._stats = { p7: p7, need: need, slope: T ? T.at(1) - T.at(0) : null, trendNow: T ? tAt(h - 1) : null, last: D[h - 1], axMax: axMax };
    FIG._open = function (key) { openLinePanel(spec(key, h - 1)); };
    return FIG;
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
  function curationChart(M) {
    var Q = M.curation, QC = curateFigures(M);
    if (!QC) return p(["The daily curation chart is TBA: the daily series of the Commons references could not be read."], "cmf-muted");
    var QB = Q.burn, cLeft = QC.left, cDate = QC.dateN, cNeed = QC.need, c14 = QC.p14, c30 = QC.p30, c7 = QC.p7;
    var ruleDays = Q.days.filter(function (d) { return d.bar > 0; });
    var ruleWords = ruleDays.length ? " Counting-change days are drawn with an asterisk and stay out of the pace, the trend and the date: " + ruleDays.map(function (d) { return shortDay(d.n) + ", " + d.rule; }).join("; ") + "." : "";
    var FIGC = dailyChart({ sfx: "-cur", days: Q.days, need: cNeed, future: cDate != null ? cDate - Q.lastN : 0, cost: false,
      panel: { path: "Phase 1 Dates / Curate", itemsTitle: "Curate ETA", words: {
        items: "Solid line. Exhibit titles, course cards, credit-recommendation wordings and common subjects settled or set aside that day, summed.",
        need: cNeed != null ? "Dashed line, flat to the date: the daily pace the date needs (" + fmt(cLeft) + " left over " + fmt(cDate - Q.lastN) + " days)." : "Dashed line: TBA while the date is TBA, so it is not drawn.",
        trend: "Dotted line: the 30-day trend of items curated, continued to the date.",
        date: cDate != null ? "Date: " + fmt(cLeft) + " left (exhibit titles, course cards and credit-recommendation wordings still open). In the last 14 days " + fmt(QB.done14) + " were curated, " + fmt(QB.added14) + " were added or reopened, and " + fmt(QB.retired14) + " done items were retired, which counts as neither; at " + fmt(Math.round(c14)) + " a day that is " + longDate(cDate) + (QB.held ? ", held at the earlier day because work finished and nothing was added" : "") + ". The 30-day average is " + (c30 == null ? "TBA" : fmt(Math.round(c30))) + " a day and the last 7 days " + (c7 == null ? "TBA" : fmt(Math.round(c7))) + "." + ruleWords : ruleWords.trim() } }, axis: "Items curated a day", what: "items curated", none: "no count of curation",
      solid: "Solid line: items curated that day", col: "Items curated",
      caption: function (a, b) { return "Items curated each day, " + a + " to " + b + ": exhibit titles, course cards, credit-recommendation wordings and common subjects settled or set aside, summed."; } });
    FIGC._stats = (FIGC.querySelector(".cmf-plots") || {})._stats || {}; FIGC._open = (FIGC.querySelector(".cmf-plots") || {})._open;
    FIGC._cur = QC;
    return FIGC;
  }
  function dailyChart(o) {
    /* A day's ordinary figure (vp) sets the trend and the axis; a counting-change day's full figure (v) is drawn
       to the ordinary scale and asterisked, as on the Collect side. */
    function ord(d) { return d.vp !== undefined ? d.vp : d.v; }
    var D = o.days, n = D.length, W = 600, H1 = 120, H2 = 120, need = o.need, T = trendOf(D.map(function (d) { return { v: ord(d) }; })), sfx = o.sfx, NN = n + (o.future || 0);
    var max1 = 1, max2 = 1;
    D.forEach(function (d) { if (ord(d) != null) max1 = Math.max(max1, ord(d)); if (d.cost) max2 = Math.max(max2, d.cost.usd); });
    if (need != null) max1 = Math.max(max1, need);
    if (T) max1 = Math.max(max1, T.at(0), T.at(NN - 1));
    var axMax = max1, cstars = [];
    D.forEach(function (d, i) { if (d.v != null && d.v > axMax) cstars.push(i); });
    if (cstars.length) max1 = max1 * 1.15;   /* headroom so the asterisk sits clear of the tallest ordinary point */
    function x(i) { return (i + 0.5) * W / NN; }
    function y1(v) { return H1 - Math.max(0, Math.min(v, axMax)) / max1 * (H1 - 6); }
    var top = svgEl("svg", { viewBox: "0 0 " + W + " " + H1, preserveAspectRatio: "none", "class": "cmf-plot", "aria-hidden": "true" });
    top.appendChild(svgEl("line", { x1: 0, x2: W, y1: H1, y2: H1, "class": "cmf-base" }));
    var d = "", pen = false;
    D.forEach(function (r, i) {
      if (r.v == null) { pen = false; return; }
      d += (pen ? " L" : " M") + x(i).toFixed(1) + " " + y1(r.v).toFixed(1); pen = true;
    });
    if (d) top.appendChild(svgEl("path", { d: d.trim(), "class": "cmf-l-actual" }));
    D.forEach(function (r, i) { if (r.v != null && cstars.indexOf(i) < 0) top.appendChild(svgEl("circle", { cx: x(i).toFixed(1), cy: y1(r.v).toFixed(1), r: 2.5, "class": "cmf-dot" })); });
    if (need != null) top.appendChild(svgEl("line", { x1: x(0).toFixed(1), x2: x(NN - 1).toFixed(1), y1: y1(need).toFixed(1), y2: y1(need).toFixed(1), "class": "cmf-l-need" }));
    if (T) top.appendChild(svgEl("line", { x1: x(0).toFixed(1), x2: x(NN - 1).toFixed(1), y1: y1(T.at(0)).toFixed(1), y2: y1(Math.max(0, T.at(NN - 1))).toFixed(1), "class": "cmf-l-trend" }));
    if (NN > n) top.appendChild(svgEl("line", { x1: x(n - 1).toFixed(1), x2: x(n - 1).toFixed(1), y1: 0, y2: H1, "class": "cmf-l-today" }));
    var marks = [svgEl("line", { y1: 0, y2: H1, "class": "cmf-mark" })];
    top.appendChild(marks[0]);
    var low = null;
    if (o.cost) {
      low = svgEl("svg", { viewBox: "0 0 " + W + " " + H2, preserveAspectRatio: "none", "class": "cmf-plot cmf-plot-cost", "aria-hidden": "true" });
      low.appendChild(svgEl("line", { x1: 0, x2: W, y1: H2, y2: H2, "class": "cmf-base" }));
      var bw = Math.max(2, W / n * 0.6);
      D.forEach(function (r, i) {
        if (!r.cost) return;
        var h = r.cost.usd / max2 * (H2 - 6);
        low.appendChild(svgEl("rect", { x: (x(i) - bw / 2).toFixed(1), width: bw.toFixed(1), y: (H2 - h).toFixed(1), height: Math.max(0, h).toFixed(1), "class": "cmf-b-cost" }));
      });
      marks.push(svgEl("line", { y1: 0, y2: H2, "class": "cmf-mark" }));
      low.appendChild(marks[1]);
    }
    function costWords(r) { return r.cost ? "cost " + usd(r.cost.usd) + (r.cost.from === "billing" ? " (account totals)" : " (the reading jobs’ and sessions’ own figures)") : o.spendRead ? "no cost recorded" : "cost TBA"; }
    function dayWords(i) {
      var r = D[i], out = [longDate(r.n) + ":", r.v == null ? o.none : fmt(r.v) + " " + o.what + (r.bar ? ", of them " + fmt(r.bar) + " a counting change (" + r.rule + "), drawn with an asterisk and out of the pace, the trend and the date" : "")];
      if (need != null) out.push("pace needed about " + fmt(Math.round(need)) + " a day");
      if (T) out.push("trend about " + fmt(Math.max(0, Math.round(T.at(i)))) + " a day");
      if (o.cost) out.push(costWords(r));
      return out[0] + " " + out.slice(1).join("; ") + ".";
    }
    var readout = el("p", { cls: "cmf-readout", id: "cmf-readout" + sfx, "aria-live": "polite" });
    var cur = n - 1;
    function show(i) {
      cur = Math.max(0, Math.min(n - 1, i));
      marks.forEach(function (m) { m.setAttribute("x1", x(cur).toFixed(1)); m.setAttribute("x2", x(cur).toFixed(1)); });
      readout.textContent = dayWords(cur);
    }
    var plots = el("div", { cls: "cmf-plots", tabindex: "0", role: "group", id: "cmf-plots" + sfx,
      "aria-label": o.axis + ", " + longDate(D[0].n) + " to " + longDate(D[n - 1].n) + ". The left and right arrow keys read one day at a time.", "aria-describedby": "cmf-readout" + sfx }, [
      el("p", { cls: o.panel ? "cmf-axis cmf-sr" : "cmf-axis", text: o.axis + ", up to " + fmt(Math.round(max1)) }), top,
      o.cost ? el("p", { cls: "cmf-axis", text: "Cost a day" + (o.spendRead ? ", up to " + usd(max2) : ": TBA") }) : null, low,
      el("div", { cls: "cmf-axis cmf-axis-x" }, [el("span", { text: shortDay(D[0].n) }), el("span", { text: shortDay(D[n - 1].n) })])
    ]);
    function fromPointer(e) {
      var r = plots.getBoundingClientRect ? plots.getBoundingClientRect() : null;
      if (!r || !r.width) return;
      show(Math.floor((e.clientX - r.left) / r.width * NN));
    }
    plots.addEventListener("mousemove", fromPointer);
    plots.addEventListener("click", fromPointer);
    plots.addEventListener("keydown", function (e) {
      var k = e.key, to = k === "ArrowLeft" ? cur - 1 : k === "ArrowRight" ? cur + 1 : k === "Home" ? 0 : k === "End" ? n - 1 : null;
      if (to == null) return;
      e.preventDefault();
      show(to);
    });
    show(cur);
    if (o.panel) {
      readout.className = "cmf-readout cmf-sr";
      var CL = [{ key: "items", at: function (i) { return D[i].v; } }, { key: "need", at: function () { return need; } }, { key: "trend", at: function (i) { return T ? Math.max(0, T.at(i)) : null; } }];
      var CN = { items: o.col, need: "Pace needed", trend: "30-day trend" };
      var cfig = function (k, i) { return k === "items" ? (D[i].v == null ? "no count" : fmt(D[i].v) + (D[i].bar ? "* (" + fmt(D[i].bar) + " a counting change, out of the pace)" : "")) : k === "need" ? (need == null ? "TBA" : "about " + fmt(Math.round(need)) + " a day") : (T ? "about " + fmt(Math.max(0, Math.round(T.at(i)))) + " a day" : "TBA"); };
      var ctip = el("div", { cls: "cmf-tip", "aria-hidden": "true", hidden: true });
      plots.insertBefore(el("div", { cls: "cmf-plotbox" }, [top, ctip]), plots.children[1]);
      var cat = function (e) { var r = top.getBoundingClientRect(); if (!r.width) return null; var i = Math.max(0, Math.min(n - 1, Math.floor((e.clientX - r.left) / r.width * NN)));
        return { i: i, key: nearestLine(CL.filter(function (L) { return L.key !== "need" || need != null; }), i, e.clientY - r.top, function (v) { return y1(v) / H1 * r.height; }) || "items", x: e.clientX - r.left, w: r.width }; };
      var cspec = function (k, i) {
        return { back: plots, path: o.panel.path, title: (k === "items" && o.panel.itemsTitle) || CN[k], paras: [o.panel.words[k], k === "items" || k === "need" ? o.panel.words.date : "", "Scale: up to " + fmt(Math.round(axMax)) + " " + o.what + " a day" + (cstars.length ? "; an asterisk marks a counting-change day drawn at the top of the scale." : ".")].filter(Boolean), dayTitle: longDate(D[i].n), day: [[CN[k], cfig(k, i)]],
          table: { title: "By day", heads: ["Day", CN[k]], rows: D.map(function (q, j) { return { hit: j === i, cells: [shortDay(q.n), cfig(k, j)] }; }) },
          others: Object.keys(CN).filter(function (x) { return x !== k; }).map(function (x) { return { name: CN[x], open: function () { openLinePanel(cspec(x, i)); } }; }) };
      };
      plots.addEventListener("mousemove", function (e) { var t = cat(e); if (!t) return; ctip.textContent = shortDay(D[t.i].n) + ": " + CN[t.key] + " " + cfig(t.key, t.i);
        ctip.style.left = Math.max(0, Math.min(t.x, t.w - 10)) + "px"; ctip.style.transform = t.x > t.w / 2 ? "translateX(-100%)" : "none"; ctip.removeAttribute("hidden"); });
      plots.addEventListener("mouseleave", function () { ctip.setAttribute("hidden", ""); });
      plots.addEventListener("click", function (e) { var t = cat(e); if (t) openLinePanel(cspec(t.key, t.i)); });
      plots.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); openLinePanel(cspec("items", cur)); } });
      var cbox = ctip.parentNode, cends = [];
      cstars.forEach(function (i) {
        var at = (x(i) / W * 100).toFixed(2) + "%", top1 = (y1(axMax) / H1 * 100).toFixed(1) + "%";
        cbox.appendChild(el("span", { cls: "cmf-star", "aria-hidden": "true", text: "*", style: "left:" + at + ";top:" + top1 }));
        cbox.appendChild(el("span", { cls: "cmf-dlab cmf-dlab-at", "aria-hidden": "true", text: fmt(D[i].v), style: "left:calc(" + at + " + 7px);top:" + top1 }));
      });
      if (NN > n) {
        cbox.appendChild(el("span", { cls: "cmf-dlab cmf-dlab-at", "aria-hidden": "true", text: "Last " + (D[n - 1].v == null ? "TBA" : fmt(D[n - 1].v)), style: "left:calc(" + (x(n - 1) / W * 100).toFixed(2) + "% + 4px);top:" + (y1(D[n - 1].v || 0) / H1 * 100 - 6).toFixed(1) + "%" }));
        var xa = plots.querySelector(".cmf-axis-x");
        if (xa) { xa.className = "cmf-axis cmf-axis-x2"; xa.textContent = ""; [[shortDay(D[0].n), "left:0"], [lastDayLabel(D[n - 1].n, null, "build"), "left:" + (x(n - 1) / W * 100).toFixed(2) + "%;transform:translateX(-50%)"], [shortDay(D[n - 1].n + NN - n) + ", " + new Date((D[n - 1].n + NN - n) * 86400000).getUTCFullYear() + " ETA", "right:0"]].forEach(function (q) { xa.appendChild(el("span", { text: q[0], style: q[1] })); }); }
      } else cends.push({ t: "Last " + (D[n - 1].v == null ? "TBA" : fmt(D[n - 1].v)), v: D[n - 1].v });
      if (T) cends.push({ t: "Trend " + fmt(Math.max(0, Math.round(T.at(NN - 1)))), v: Math.max(0, T.at(NN - 1)) });
      if (need != null) cends.push({ t: "Need " + fmt(Math.round(need)), v: need });
      directLabels(cbox, cends, function (v) { return y1(v) / H1 * 120; });
      plots._stats = { last: D[n - 1].v, lastBar: D[n - 1].bar || 0, trendNow: T ? Math.max(0, T.at(n - 1)) : null, need: need, axMax: axMax };
      plots._open = function (k) { openLinePanel(cspec(k, n - 1)); };
      [0.25, 0.5, 0.75].forEach(function (f) { top.insertBefore(svgEl("line", { x1: 0, x2: W, y1: (H1 * f).toFixed(1), y2: (H1 * f).toFixed(1), "class": "cmf-grid" }), top.firstChild); });
    }
    var legend = el("ul", { cls: o.panel ? "cmf-legend cmf-sr" : "cmf-legend" }, [
      el("li", null, [el("span", { cls: "cmf-key cmf-key-actual", "aria-hidden": "true" }), o.solid]),
      el("li", null, [el("span", { cls: "cmf-key cmf-key-need", "aria-hidden": "true" }), need != null ? "Dashed line: daily pace needed for the estimated date" : "Dashed line: daily pace needed, TBA while the date is TBA"]),
      el("li", null, [el("span", { cls: "cmf-key cmf-key-trend", "aria-hidden": "true" }), T ? "Dotted line: trend" : "Dotted line: trend, TBA"]),
      o.cost ? el("li", null, [el("span", { cls: "cmf-key cmf-key-cost", "aria-hidden": "true" }), "Bars: cost per day"]) : null,
      cstars.length ? el("li", null, [el("span", { cls: "cmf-key cmf-key-star", "aria-hidden": "true", text: "*" }), "Asterisk: a counting-change day, drawn at the top of the scale and out of the pace, the trend and the date; the table holds the full count"]) : null
    ]);
    var heads = ["Day", o.col, "Pace needed", "Trend"].concat(o.cost ? ["Cost"] : []);
    var table = el("table", { cls: "cmf-table" }, [
      el("caption", { text: "Daily figures, " + longDate(D[0].n) + " to " + longDate(D[n - 1].n) }),
      el("thead", null, [el("tr", null, heads.map(function (h) { return el("th", { scope: "col", text: h }); }))]),
      el("tbody", null, D.map(function (r, i) {
        return el("tr", null, [el("th", { scope: "row", text: shortDay(r.n) }), el("td", { text: r.v == null ? "no count" : fmt(r.v) + (r.bar ? "*, " + fmt(r.bar) + " a counting change" : "") }),
          el("td", { text: need == null ? "TBA" : fmt(Math.round(need)) }), el("td", { text: T ? fmt(Math.max(0, Math.round(T.at(i)))) : "TBA" }),
          o.cost ? el("td", { text: r.cost ? usd(r.cost.usd) + (r.cost.from === "billing" ? "" : ", measured") : o.spendRead ? "none recorded" : "TBA" }) : null]);
      }))
    ]);
    return el("figure", { cls: "cmf-chart" }, [
      el("figcaption", { cls: o.panel ? "cmf-sr" : null, text: o.caption(longDate(D[0].n), longDate(D[n - 1].n)) }),
      plots, readout, legend,
      el("details", { cls: "cmf-tablefold" }, [el("summary", { text: "Daily figures table" }),
        el("div", { cls: "cmf-tablewrap", role: "region", "aria-label": "Daily figures table" + (sfx ? ", curation" : ""), tabindex: "0" }, [table])])
    ]);
  }

  /* ── Jobs (item 1 and item 2) ──
     The live hand-over counts (commons_handover.js summary(): counts only, no person) take a finished item off its list
     at once, beside the nightly files. A hand-over our reader could not read, or that met a bot check, still waits. */
  var FAILED = { could_not_read: true, bot_check: true };
  var TERMS = ["Spring 2026", "Spring 2025", "Fall 2024"];
  var WEB = /^https?:\/\//i;   /* an address opens as a link only when it is a web address (COBIx on #3646) */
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
  /* The address a college's own link carries, in the lists the cards hold: the hand-over's college panel when that
     module loaded, else the college's row on College Data Collection. */
  function collegeTo(name, slug) { var H = HO(); return H ? H.collegeHref(name) : "#collect/college/" + slug; }

  /* The held courses split by what can release them (S755, Sam 2026-11-29: "the 432 ... has been stuck there"). A
     common subject code saved at a college releases only its held courses with ordinary titles (kb/_pile_mint_dryrun.py
     route p); a shell title (practicum, seminar, apprenticeship) stays held whatever a person decides (S701,
     p-decision-never-routes-shell-title-s701). So the ask counts only the courses a decision frees, and the codes
     that hold one. */
  var SHELL_HOLD = "shell_title_no_convention";
  function heldSplit(HS) {
    var t = HS.totals, d = 0, dc = 0, first = null, best = null, rc = 0, rw = [];
    (HS.codes || []).forEach(function (c) {
      var n = 0, r = c.by_reason || {};
      for (var k in r) if (k !== SHELL_HOLD) n += r[k] || 0;
      /* A held code Sam ruled on leaves the count (PR C1): its ruled colleges' courses come off, and a code with none
         left counts in the metric's tail. */
      var rd = heldRuled(c, null, null), was = n;
      n = Math.max(0, n - rd.n);
      if (was > 0 && n === 0 && rd.any) { rc++; rw = rw.concat(rd.entries); }
      d += n; if (n > 0) dc++;
      /* The first record is the held view's first row (commons_subjects.js heldModel): the most courses a decision
         frees, then the most held, then the key; its college is the first the row lists (Sam, 2026-11-29: the note's
         Start with names the same row the view leads with). */
      if (n > 0 && (!best || n > best.n || (n === best.n && ((c.held || 0) > best.held || ((c.held || 0) === best.held && String(c.key).localeCompare(best.key) < 0)))))
        best = { n: n, held: c.held || 0, key: String(c.key), code: c.code, college: ((c.colleges || [])[0] || {}).college || "" };
    });
    if (best) first = { code: best.code, college: best.college };
    return { held: t.held, codes: t.codes, pairs: t.pairs, decidable: d, decidableCodes: dc, shell: (t.by_reason || {})[SHELL_HOLD] || 0, first: first,
      ruledCodes: rc, ruledEntries: rw };
  }
  /* ── Jobs (Sam, 2026-11-29: "take Needs you off the page. The ranked Jobs sidebar replaces it. One name, one click,
     land on the work. Don't redesign the cards."; the look, the order and the note column from his mock of the same day)
     The one ranked list of what waits on a person, in a sidebar beside the cards; the cards summarize where each area
     stands. Order: what blocks the next wave, then Collect, then Curate in Sam's Nov 20 work order (subject code, local
     title, M-ID, exhibit, credential, skills), then Connect. A row is one job: its name (a link that opens the live view
     in one click), its metric (the count a person's action can move, never a total that holds records no decision
     releases), its pillar word, and the view's address. A card's Where to act link to the same view carries the job's
     name (JOB_NAMES). Note writes the job's note for COBI in the note column. A job whose count reads zero leaves.
     The figures that are November 19 constants (ASKED.cr: the 859 rule rows, the 25,984 ACE rows) are never a job. */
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
    "#exhibits/list/nosubj": "Credentials with no common subject code",
    "#commons/lists/subjects/job/codes": "Local subject codes with no curated common subject",
    "#collect/hunts": "Sources COBI cannot read"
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
    outline_index: ["public outline site awaiting its course index", "public outline sites awaiting their course index"] };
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
  /* The check's lines (COBIx's follow-up on #4414, Dec 9, 01:33Z, section 4): the figure against the 300 trigger, the
     trigger line, the bar in words, the held line and the cushion line. */
  var MAPPED_BAR = "An M-ID is ready when we hold outlines (student learning outcomes or course objectives) from at least 3 districts, covering at least 25% of its courses, the outlines agree with each other, and no hold applies. This bar was adopted on Dec 8, 2026, 4:12 PM PT.";
  var MAPPED_LIST = "The remint itself runs on the pinned list of M-IDs filed for it (kb/reference/mapped_mids.json), not on this count’s set.";
  function mappedCheck(M) {
    var R = M.mapped, act = [["The Courses List", "#coci-lookup/courses"]];
    if (!R) return { ref: "mapped", name: "Ready to remint as mapped", fig: ["TBA"],
      line: "The count is built after the nightly outline comparison and is not on file yet.", extra: [p([MAPPED_BAR], "cmf-check-line")], act: act };
    var left = R.trigger - R.ready, share = Math.min(100, share100(R.ready, R.trigger));
    var trig = left <= 0 ? "Ready to pull the trigger: the " + fmt(R.trigger) + " trigger is met." : fmt(left) + " more to reach " + fmt(R.trigger) + ".";
    var held = fmt(R.held) + " held: " + fmt(R.weak) + " outlines disagree, " + fmt(R.over) + " over-merged, " + fmt(R.split) + " split into outline groups.";
    var pend = R.pending.length ? " " + R.pending.map(function (x) { return x.mid; }).join(" and ") + (R.pending.length === 1 ? " is" : " are")
      + " counted as split: " + R.pending[0].why + "." : "";
    return { ref: "mapped", name: "Ready to remint as mapped", fig: figOf(R.ready, " of " + fmt(R.trigger) + " needed"),
      meter: meter(share, fmt(R.ready) + " of " + fmt(R.trigger) + " needed, " + Math.round(share) + " percent"),
      line: trig,
      extra: [p([MAPPED_BAR], "cmf-check-line"), p([held + pend], "cmf-check-line"),
        p([fmt(R.onBar) + " of the " + fmt(R.ready) + " sit exactly on the bar."], "cmf-check-line"),
        p([fmt(R.needsText) + " of the " + fmt(R.pool) + " M-IDs at 5 or more colleges need more outline text."], "cmf-check-line"),
        p([MAPPED_LIST], "cmf-check-line")],
      act: act };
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
  var RULES = window.CPL_COMMONS_JOBS.rules, foldRuled = RULES.ruled, foldRulingsFile = RULES.file, foldRulingsLive = RULES.live;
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
    exhibit: "CPL curator", nosubj: "CPL curator", codes: "CPL curator", terms: "CPL curator (hands over each term report)",
    signin: "CPL curator (asks the college for access)", catalogs: "COBI", cor: "COBI", stuck: "COBI", hunts: "COBI",
    programs: "COBI", catalogdata: "COBI", topfix: "COBI", skills: "Credentials bot", owed: "COBI", foldretire: "CPL curator", foldlook: "CPL curator", misfile: "CPL curator",
    foldstale: "COBI" };
  function jobOwner(it) { return String(it.owner || JOB_OWNER[it.key] || (/^decision-/.test(it.key) ? CURATOR : "COBI")).replace(/\bSky\b/g, "COBI").replace(/^Sam\b/, CURATOR).replace(/\bSam's\b/g, "the CPL curator's").replace(/\bSam\b/g, "a curator"); }   /* Sky is internal; pages say COBI. An owner names a role, never a person */
  /* A job leaves Sam's numbered list when nothing on it still awaits him (Sam, 2026-12-06, 3:52 PM PT; the drop-when-ruled
     spec, with Clarity's review relayed by COBIx): a job that reports X (items awaiting his ruling) and Z (items still his,
     cor's "you'll ask") waits on him while either is above zero. Its remaining n is COBI's hunt or a load, drawn under
     "COBI is working on" with its owner, recheck date and his acts, and it returns to his list as soon as X or Z rises.
     A job that reports no X stays on his list. A passed recheck date never brings a job back on its own. */
  function awaitingSam(it) {
    if (!it || it.x == null) return true;
    return it.x > 0 || (it.z || 0) > 0;
  }
  /* A job Sam has ruled whose work waits on a pull request (S777, his team's request of 2026-12-07): an entry in
     kb/reference/rulings_waiting.json with field "job_ruling" and item_key "JOB:<job>|<what he ruled>" (topfix: the lever
     key; programs: "<round key>|<item>"; signin: the college's name; nosubj: the filing, with its "titles"). These
     entries file no kb_curation row, so they stay "waiting" by design and their applies_in names the pull request, branch
     or hunt row. The job's x counts what has no entry, so it leaves his list once every current item is ruled and returns
     when a new lever, round, college or title lacks one. */
  var JOB_RULING = "job_ruling";
  function jobRuling(job, item) {
    var key = "JOB:" + job + "|" + item;
    return (RULED.list || []).filter(function (e) { return e.field === JOB_RULING && e.job === job && e.item_key === key; })[0] || null;
  }
  function jobRuled(job, item) { return !!jobRuling(job, item); }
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
     to }. Everything here is computed from the files and live rulings on each draw, so Refresh moves an item the moment
     it loads or is ruled. First proof: the stuck job. */
  function exportAsk(name) {
    var e = jobRuling("cor", name);
    return e && !e.done_at && /export/i.test(String(e.what || "")) ? e : null;
  }
  var STUCK_PARK = {
    loaded: { status: "settled", reason: "Loaded since the live count; the next count takes each off" },
    load: { status: "cobi", reason: "A read is on file; queued on COBI to load" },
    elumen: { status: "ruled", reason: "Covered by your eLumen delegate ruling; COBI reads as your delegate" },
    export: { status: "outside", reason: "Your export request went out; waiting on the college" },
    hunt: { status: "cobi", reason: "COBI keeps hunting, by your ruling" },
    yours: { status: "outside", reason: "You are already on these with the college" }
  };
  var STUCK_ORDER = ["loaded", "load", "elumen", "export", "hunt", "yours"];
  function stuckKind(c) {
    if (c.why_kind === "loaded_since_count") return "loaded";
    if (c.why_kind === "read_filed" || c.why_kind === "read_on_branch") return "load";
    if (/^elumen/.test(c.group || "")) return "elumen";
    if (exportAsk(c.name)) return "export";
    var by = corLatest(), r = by[c.bslug] || by["name:" + normName(c.name)];
    if (r && r.e.ruling === "keep_hunting") return "hunt";
    if (c.group === "sam") return "yours";
    return "";
  }
  function stuckSplit(list) {
    var active = [], by = {};
    (list || []).forEach(function (c) {
      var k = stuckKind(c);
      if (!k) { active.push(c); return; }
      (by[k] = by[k] || []).push(c.name);
    });
    var parked = STUCK_ORDER.filter(function (k) { return by[k]; }).map(function (k) {
      return { k: k, status: STUCK_PARK[k].status, reason: STUCK_PARK[k].reason, n: by[k].length, names: by[k], to: "#commons/bar/outlines" };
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
  function jobItems(M, N, opts) {
    var items = [], JOB_RECHECK = jobRecheck(M);
    function add(o) { if (o) items.push(o); }
    var C = M.cdc, Cl = M.colleges || {}, P = M.programs || {}, LT = M.localTitles, E = M.exhibits || {}, B = M.building || {};
    var CV = M.coverage, CVs = CV && CV.split && CV.split.catalog && CV.split.outlines && CV.split.catalog.needed != null ? CV.split : null;
    /* What blocks the next wave. */
    var HC = M.heldCodes;
    var dn = HC ? (HC.decidable != null ? HC.decidable : HC.held) : 0, dk = HC ? (HC.decidableCodes != null ? HC.decidableCodes : HC.codes) : 0;
    if (dn > 0) add({ key: "held", wave: true, pillar: "Curate", n: dn, to: "#commons/subjects/held",
      metric: plural(dk, "local code", "local codes") + "; a decision frees " + plural(dn, "course", "courses") + " for an M-ID"
        + (HC.ruledCodes ? "; " + ruledTail(HC.ruledCodes, HC.ruledEntries) : ""),
      sub: "One save is for one local code at one college.",
      counted: "kb/status/held_subject_codes.json: the held courses less those held for a shell title = " + fmt(dn) + " under " + fmt(dk) + " codes (" + fmt(HC.held) + " held under " + fmt(HC.codes) + " codes in all)",
      first: HC.first ? "First row a decision frees: " + HC.first.code + " at " + HC.first.college + "." : "The first row on the view.",
      rule: "For each code: the common subject code to save at that college (one save releases its held courses with ordinary titles).",
      holds: (HC.shell ? "The " + fmt(HC.shell) + " courses with practicum, seminar, apprenticeship and like titles stay held whatever is decided. " : "") + "A statewide filing decides no M-ID." });
    var O = N.outline;
    if (O && O.courses > 0) add({ key: "hunt", wave: true, pillar: "Collect", n: O.courses, to: "#collect/slos",
      metric: plural(O.courses, "course", "courses") + " at " + plural(O.colleges.length, "college", "colleges"),
      counted: "kb/status/commons_data.json blocked_hunt: the still-taught courses whose outline a person must find, less each course handed over since the build",
      first: O.colleges[0] ? O.colleges[0].college + ": " + O.colleges[0].still_taught.map(function (x) { return x.course; }).slice(0, 3).join(", ") + "." : "The first college on the view.",
      rule: "Per course: hand over the outline, a link to try, or the pasted data.",
      holds: "A hand-over our reader could not read, or one that met a bot check, stays on the list." });
    if (C && C.catalogs.stuck > 0) add({ key: "catalogs", wave: true, pillar: "Collect", n: C.catalogs.stuck, to: "#collect/catalogs_stuck",
      metric: plural(C.catalogs.stuck, "college", "colleges"),
      counted: "College Data Collection's Catalogs stuck filter (commons_data.js over kb/status/commons_data.json)",
      first: C.catalogs.stuckList[0] ? C.catalogs.stuckList[0].name + (C.catalogs.stuckList[0].fix ? " (" + C.catalogs.stuckList[0].fix + ")" : "") + "." : "The first college on the view.",
      rule: "Per college: hand over the catalog or its address.", holds: "Nothing goes to a college from COBI." });
    /* Collect. */
    var cor = Cl.cor;
    /* Sam's hunt-or-ask rulings (kb/reference/cor_source_rulings.json, corTally) annotate the metric and never lower n: a
       college still needs a source after he rules, and only a hand-over, a load or a move to source found clears it. */
    var corT = cor && cor.none > 0 ? corTally(cor.noneList) : null;
    if (cor && cor.none > 0) add({ key: "cor", pillar: "Collect", n: cor.none, to: "#collect/outlines-blocked", name: "Course outlines (COR): no source found yet",
      metric: plural(cor.none, "college", "colleges") + ": " + fmt(cor.none - corT.hunt - corT.ask) + " await your ruling, " + fmt(corT.hunt) + " you ruled COBI keeps hunting, "
        + fmt(corT.ask) + " you'll ask; a hand-over clears a row",
      counted: "COR still needed, its No COR source found yet group (kb/status/commons_data.json cor_needed.groups, kb/_cor_still_needed.py), with the hunt-or-ask rulings (kb/reference/cor_source_rulings.json, and kb_curation field cor_source_ruling read live)",
      first: corT.wait.length ? corT.wait[0] + (corT.wait.length > 1 ? ", then " + plural(corT.wait.length - 1, "more college", "more colleges") + " with no ruling yet." : ".")
        : cor.none - corT.hunt - corT.ask > 0 ? "The whole group; the view lists each college with its courses on programs active in COCI."
        : "No new card: every college here has your ruling, so the work is COBI's hunt or a hand-over.",
      rule: "Which colleges you will ask yourself, and which COBI should keep hunting.",
      holds: "Nothing goes to a college from COBI. A hand-over (file or link) on a college's row clears it.",
      x: Math.max(corT.wait.length, cor.none - corT.hunt - corT.ask - corT.exp.length), z: corT.ask,
      parked: [corT.hunt ? { k: "hunt", status: "cobi", reason: "COBI keeps hunting, by your ruling", n: corT.hunt, to: "#collect/outlines-blocked" } : null,
        corT.exp.length ? { k: "export", status: "outside", reason: "Your export request went out; waiting on the college", n: corT.exp.length, names: corT.exp, to: "#collect/outlines-blocked" } : null].filter(Boolean),
      cobiLine: plural(cor.none, "college", "colleges") + ", all ruled; COBI keeps hunting" });
    /* #4478 (Sam, 2026-12-09, the catalog card's third question): every college with no course outlines loaded, each
       counted stuck when no read can run (commons_data.js outlineState: a queue verdict, or the nightly scheduler has
       no read to run there), with the reason in the scheduler's or the file's own words. */
    var noL = C && C.nothing ? C.nothing : null, noN = noL ? noL.length : C ? C.outlines.stuck : 0;
    if (C && noN > 0) {
      var SP = noL ? stuckSplit(noL) : null;
      var stuckL = C.outlines.stuckList, byFix = {};
      stuckL.forEach(function (c) { var k = c.fix || "no reason recorded"; byFix[k] = (byFix[k] || 0) + 1; });
      var fixes = Object.keys(byFix).sort(function (a, b) { return byFix[b] - byFix[a] || a.localeCompare(b); });
      var firstL = noL || stuckL;
      add({ key: "stuck", pillar: "Collect", n: SP ? SP.active.length : noN, to: noL ? "#commons/bar/outlines" : "#collect/outlines_stuck", name: "Colleges with no course outlines loaded",
        metric: (SP ? fmt(SP.active.length) + " await your call; " + fmt(noN - SP.active.length) + " more are loaded, queued on COBI, covered by a ruling or parked (Done and parked, below). In all, " : "")
          + plural(noN, "college", "colleges") + " with no SLOs and no objectives on any course on a program active in COCI; " + fmt(stuckL.length) + " of them stuck, with no read that can run"
          + (fixes.length ? " (" + fixes.slice(0, 4).map(function (k) { return fmt(byFix[k]) + " " + k; }).join("; ") + (fixes.length > 4 ? "; " + fmt(fixes.length - 4) + " other reasons" : "") + ")" : ""),
        /* The same words, one to a line, for AI Assist on the lists page (a reason list is an array). */
        metricLines: (SP ? [fmt(SP.active.length) + (SP.active.length === 1 ? " awaits" : " await") + " your call",
            fmt(noN - SP.active.length) + (noN - SP.active.length === 1 ? " more is" : " more are") + " loaded, queued on COBI, covered by a ruling or parked"] : [])
          .concat([plural(noN, "college", "colleges") + " in all with no SLOs and no objectives on any course on a program active in COCI",
            fmt(stuckL.length) + " stuck, with no read that can run" + (fixes.length ? ":" : "")])
          .concat(fixes.length ? [fixes.slice(0, 4).map(function (k) { return fmt(byFix[k]) + ": " + k; }).concat(fixes.length > 4 ? [fmt(fixes.length - 4) + " other reasons"] : [])] : []),
        counted: "College Data Collection's nothing-loaded list (kb/status/commons_data.json's live outcomes) and its Course outlines stuck filter (commons_data.js outlineState: nothing loaded, and a kb/course_outcomes/queue.json verdict or no read scripts/next_slo_colleges.py can run)",
        first: (SP ? SP.active : firstL).slice(0, 3).map(function (c) { return c.name + (SP && c.why ? " (" + c.why + ")" : ""); }).join(", ") + ((SP ? SP.active : firstL).length > 3 ? ", and " + fmt((SP ? SP.active : firstL).length - 3) + " more on the view." : "."),
        x: SP ? SP.active.length : undefined, activeList: SP ? SP.active : null, parked: SP ? SP.parked : null,
        cobiLine: SP ? plural(noN, "college", "colleges") + ", none awaiting your call; each is loaded, queued on COBI, covered by a ruling or parked" : "",
        rule: "Per college: hand over a link or file, or say COBI may read as your delegate (your eLumen ruling covers eLumen colleges).",
        holds: "A college leaves once its outlines load." });
    }
    var HU = M.hunts;
    if (HU && HU.rows > 0) add({ key: "hunts", pillar: "Collect", n: HU.rows, frees: HU.frees, to: "#collect/hunts", recheck: HU.next || JOB_RECHECK,
      metric: plural(HU.rows, "source", "sources") + "; reading them frees " + plural(HU.frees, "course", "courses") + "; " + fmt(HU.due) + " due for a recheck" +
        (HU.due ? " (" + HU.dueBy + ")" : "") +
        /* The row's recheck is the one date on it (S770: the line said "now set for Dec 9" beside a Dec 4 recheck); the
           moved rows' own new dates stay on the view. */
        (HU.moved ? "; " + fmt(HU.moved) + " whose recheck passed with no outcome recorded, each with its cause and a new recheck date on the view (" + HU.movedBy + ")" : ""),
      counted: "kb/status/collect_hunts.json (kb/_collect_hunts.py): one row per source COBI cannot read, each with its reason, the date found and a recheck date",
      first: HU.first ? HU.first.college + ": " + HU.first.reason + "." : "The first row on the view.",
      rule: "Per source: paste a URL, name a contact, say it needs a sign-in, or say there is no source.",
      holds: "A row leaves when a read succeeds or you resolve it. Nothing goes to a college from COBI." });
    /* The Programs card's own denominator (Sam's card goals, 2026-12-02): the target, the Active programs in current
       catalogs, leaving out those found only on the CO curriculum inventory. */
    /* #4478 (Sam, 2026-12-09): the four catalog-data fields still to collect, with the catalog vs outline split; its
       recheck is the earliest of the underlying Collect jobs, never the shared JOB_RECHECK. */
    if (CV && CV.needed != null && CV.collected != null && CV.needed > CV.collected) {
      var miss = CV.needed - CV.collected, fieldsLeft = COVERAGE_FIELDS.map(function (f) {
        var x = CV.fields[f[0]] || {}; return { key: f[0], name: f[1], left: Math.max(0, (x.needed || 0) - (x.collected || 0)) };
      }), catL = CVs ? Math.max(0, CVs.catalog.needed - CVs.catalog.collected) : fieldsLeft.slice(0, 2).reduce(function (s, x) { return s + x.left; }, 0),
        outL = CVs ? Math.max(0, CVs.outlines.needed - CVs.outlines.collected) : fieldsLeft.slice(2).reduce(function (s, x) { return s + x.left; }, 0);
      var und = items.filter(function (it) { return /^(programs|stuck|catalogs|cor|hunts|topfix)$/.test(it.key) && it.recheck; })
        .map(function (it) { return it.recheck; }).sort();
      add({ key: "catalogdata", pillar: "Collect", n: miss, park: false, to: "#commons/bar/catalogs", name: "Catalog data still to collect",
        metric: fmt(miss) + " items: " + fmt(catL) + " from catalogs, " + fmt(outL) + " from course outlines; "
          + fieldsLeft.map(function (f) { return f.name + " " + fmt(f.left); }).join(", "),
        counted: "kb/status/commons_data.json catalog_coverage (kb/_catalog_coverage.py): four fields pooled, every item "
          + "statewide; programs and program outcomes leave those set aside, college to confirm (ruling, 2026-12-09)",
        first: "The four fields' lists on the Collect view, weakest college first.",
        rule: "Mostly machine work. You rule only on pins and paid extracts.", holds: "A paid extract waits on your go.",
        recheck: und[0] || JOB_RECHECK, x: 0,
        cobiLine: fmt(miss) + " catalog data items still to collect" });
    }
    if (P.left > 0) add({ key: "programs", pillar: "Collect", n: P.left, to: "#program-requirements/list", name: "Offered programs not collected yet",
      metric: fmt(P.left) + " of " + fmt(P.target) + " " + CL().of("offered", "programs") + "; " + notInCatalogWords(P),
      counted: "the Programs card: kb/status/program-requirements.json through commons_program_records.js; " + fmt(P.complete + (P.gapsNoted || 0)) + " of " + fmt(P.target) + " offered programs collected (complete, or with a gap noted); the " + fmt(P.notInCatalog || 0) + " flagged not in catalog (set aside, college to confirm)" + duplicateMinus(P) + " are left out (rulings, 2026-12-15 and 2026-12-09)",
      first: "The whole list; rank by the M-ID cards each unblocks (your Nov 20 work order).",
      rule: "Mostly machine work. You rule only on pins and paid extracts.", holds: "A paid extract waits on your go.",
      x: P.round ? P.round.items.filter(function (k) { return !jobRuled("programs", P.round.key + "|" + k); }).length : undefined,
      cobiLine: P.round ? fmt(P.left) + " of " + fmt(P.target) + " offered programs; you ruled the " + P.round.key + " round, " + waitsOn("programs", P.round.items.map(function (k) { return P.round.key + "|" + k; })) : "" });
    if (C && C.top && C.top.n > 0) add({ key: "topfix", pillar: "Collect", n: C.top.n, to: "#collect/fix_" + C.top.key, name: "Catalog reader: colleges the top fix reaches",
      metric: plural(C.top.n, "college", "colleges"),
      counted: "College Data Collection's lever filter (commons_data.js over kb/status/commons_data.json)",
      first: "The fix: " + C.top.what + ".", rule: "Go or no-go on the next reader fix run" + (C.top.paid ? " and its spend." : "."),
      holds: C.top.paid ? "A paid run waits on your go." : "This fix is free: a reader change, with nothing to spend.",
      x: jobRuled("topfix", C.top.key) ? 0 : 1,
      cobiLine: plural(C.top.n, "college", "colleges") + "; you ruled this fix, " + waitsOn("topfix", [C.top.key]) });
    if (N.term.wanted.length) add({ key: "terms", pillar: "Collect", n: N.term.wanted.length, on: { id: "courses-data", ref: "terms" }, name: "Term reports: " + N.term.wanted.join(", "),
      metric: plural(N.term.wanted.length, "term", "terms") + " wanted",
      counted: "the terms the set-aside for courses a college no longer offers compares, newest first, less one for each term report handed over",
      first: N.term.wanted[0] + ".", rule: "Nothing; the job is a hand-over of each term's course file.", holds: "None." });
    /* Curate, in Sam's Nov 20 order. */
    if (LT && LT.untitled > 0) add({ key: "titles", pillar: "Curate", n: LT.untitled, to: "#commons/subjects/disagree",
      metric: plural(LT.untitled, "code", "codes") + " (" + fmt(LT.notInCatalog) + " not in catalog, " + fmt(LT.notRead) + " not read yet" + (LT.blocked ? ", " + fmt(LT.blocked) + " blocked" : "") + ")",
      counted: "kb/status/local_subject_titles.json with the saved decisions on top (commons_subjects.js); lightning round at #commons/subjects/rapid",
      first: "The first row on the view.", rule: "Per code: the local title from the college's own source, or not in catalog; the common subject code; or Not a subject.",
      holds: "Never fill a title from the M-ID or a course title." });
    /* The live overlay (S770): until main's rebuild takes the ruled cards off kb/ccr_doubt.json, a row whose cards were
       all ruled live stays and reads "0 cards to rule on" with Sam's acts, as the doubt page reads "0 wait, 14 ruled".
       Until the live read answers (or when it fails), the file's count names the file's build day. */
    if (M.doubtN > 0 || (M.doubtRuled > 0 && M.doubtFile && M.doubtFile.length)) add({ key: "doubt", pillar: "Curate", n: M.doubtN, to: "#coci-lookup/list/doubt",
      metric: plural(M.doubtN, "card", "cards") + " to rule on" + (M.doubtRuled ? "; " + doubtRuledTail(M) : "") + doubtAsOf(M),
      counted: "kb/ccr_doubt.json, less each card a person ruled on since (read live)",
      first: M.doubtFile && M.doubtFile[0] ? "Card " + M.doubtFile[0] + "." : "The first card on the view.",
      rule: "Per card: keep, move to another common subject, or not sure, with a reason.", holds: "A ruling never changes a college's local subject code.",
      x: M.doubtN || 0, cobiLine: "every card ruled; the doubt list's next build takes them off" });
    /* Disciplines to confirm, and the subject rulings that hold some of them (Sam, 2026-12-16). */
    var TC = M.toConfirm;
    if (TC && TC.n > 0) {
      var t0 = TC.by[0];
      add({ key: "confirm", pillar: "Curate", n: TC.n, to: CONFIRM_TO,
        metric: plural(TC.n, "card", "cards") + " to confirm" + (TC.subjects ? " under " + plural(TC.subjects, "common subject", "common subjects") : "")
          + (TC.batch1 != null ? "; " + fmt(TC.batch1) + " in batch 1 of the content remint, listed first" : "")
          + (TC.lifts != null ? "; a confirm brings " + fmt(TC.lifts) + " to ready" : "")
          + (TC.pending ? "; " + fmt(TC.pending) + " wait on a statewide subject filing COBI owes" + (owedCheck(TC.rulings) ? ", recheck " + owedCheck(TC.rulings) : "") : ""),
        sub: "One confirm is for one common subject: you see its cards and their count first. A batch 1 confirm counts in full; an all cards confirm earns partial credit.",
        counted: "kb/status/commons.json course facts to_confirm (kb/_disciplines_to_confirm.py): the counted cards carrying the automatic check's seed-untouched tag in kb/row_audit/latest.json"
          + (TC.batch1 != null ? ", batch 1 from " + (TC.batchSource || "the content remint's batch list") : "; batch 1 is ranked first once the content remint's batch list is on file"),
        first: t0 ? cap(commonSubj(t0.code, t0.discipline)) + ": " + plural(t0.cards, "card", "cards") + (t0.batch1 ? ", " + fmt(t0.batch1) + " in batch 1" : "") + (t0.first ? "; first card " + t0.first : "") + "."
          : "The first common subject on the view.",
        rule: "Per common subject: confirm it for its cards, or open a card and set another.",
        holds: "A card a person already saved keeps that save. A card waiting on a statewide subject filing is left out until COBI files it. TOP never decides a common subject." });
    }
    if (TC && TC.rulings.length) {
      /* Ruled, statewide filing owed (COBIx's review of #4923): Sam ruled yes on both codes on 2026-12-16, so nothing
         here awaits a person. The job is COBI's (x: 0 draws it under "COBI is working on"), with the soonest recheck. */
      var RL = TC.rulings, heldBy = RL.every(function (r) { return typeof r.remint_held === "number"; }) && TC.held != null
        ? RL.reduce(function (s, r) { return s + r.remint_held; }, 0) : null;
      add({ key: "subjrule", pillar: "Curate", n: RL.length, to: "#commons/subjects/statewide", x: 0, owner: "COBI", recheck: owedCheck(RL) || JOB_RECHECK,
        name: "Subject rulings made, statewide filing owed: " + RL.map(function (r) { return r.local_code + " to " + r.common_code; }).join(", "),
        /* What the filings free, for the rank: the cards holding a course under each code. */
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
    if (open > 0) add({ key: "exhibit", pillar: "Curate", n: open, to: HELD_AT,
      metric: plural(open, "title", "titles") + " to name",
      counted: "kb/exhibits_review.json's held titles, less each one saved since (read live, Range-paged)",
      first: L && L.first ? "“" + L.first + "”." : "The first title on the view.", rule: "The unified title for each held exhibit title.",
      holds: "A title in conflict with the reference waits in its own list." });
    var LC = M.codes;
    if (LC && LC.n > 0) add({ key: "codes", pillar: "Curate", n: LC.n, to: "#commons/lists/subjects/job/codes", frees: LC.courses,
      metric: plural(LC.n, "local code", "local codes") + " at " + plural(LC.pairs, "college listing", "college listings") + "; an answer gives " + plural(LC.courses, "credit course", "credit courses") + " a common subject"
        + (LC.sure ? "; COBI is 90 or more sure of " + fmt(LC.sure) + ", listed first" : ""),
      sub: "One answer is for one local code and the name the catalog prints for it, at every college that prints it that way.",
      counted: "kb/status/local_subject_titles.json: the credit codes with no common subject, or one below 90 that no person gave; a code marked as no subject is left out",
      first: LC.first, rule: "The common subject for each local subject code.",
      holds: "A college that saved its own answer keeps it. TOP never decides a common subject." });
    var NS = nosubjFigures(M);
    if (NS.n > 0) add({ key: "nosubj", pillar: "Curate", n: NS.n, to: "#exhibits/list/nosubj",
      metric: nosubjMetric(NS),
      counted: "the Exhibit titles card: kb/status/commons.json's no-subject count (kb/exhibit_subject_out/worklist.json)" + (M.nosubj ? ", with your rulings in kb/reference/nosubj_subject_rulings.json, less each credential whose subject was loaded since (read live)" : ""),
      first: NS.x == null ? "The whole filter." : NS.x > 0 ? (NS.unruled.length ? NS.unruled.slice(0, 3).map(function (t) { return "“" + t + "”"; }).join("; ") + "." : "The whole filter.")
        : "No new card: every credential left has your ruling; the work is a load or a worklist rebuild.",
      rule: "The subject code per credential, after the nightly fill takes what courses and issuer families settle.",
      holds: "Comes after subject codes and local titles in your Nov 20 curation order.",
      x: NS.x, cobiLine: plural(NS.n, "credential", "credentials") + ", all ruled; the work is a load" + (NS.f ? ", " + waitsOnOf(NS.filings) : "") });
    var skillsLeft = B.industry != null && B.skillsCreds != null ? B.industry - B.skillsCreds : null;
    /* Issuer skills are collection work, and the Credentials bot's (Sam, 2026-12-16: the pillar is Collect, the owner
       the Credentials bot). */
    if (skillsLeft > 0) add({ key: "skills", pillar: "Collect", n: skillsLeft, to: "#commons/card/credentials", name: "Industry credentials with no issuer-published skills",
      metric: plural(skillsLeft, "credential", "credentials"),
      counted: "the Credentials card: kb/reference/industry_credential_skills.json via kb/status/commons.json (" + fmt(B.skillsCreds) + " of " + fmt(B.industry) + " with skills)",
      first: "The whole set.", rule: "Little to rule on; this is collection work for issuer skills.", holds: "Last in your Nov 20 curation order." });
    /* The C-ID/CCN pattern folds (Sam, 2026-12-02 3:35 PM PT; kb/reference/cid_pattern_folds.json): an M-ID the folds
       left with no member is retired by a person, never deleted; a strong or likely fold a person flagged waits for a
       look. A fold is not a C-ID approval. */
    var FO = M.folds;
    /* A ruled M-ID leaves the count (foldretireSplit); the job stays at 0 with Sam's acts until the fold file is rebuilt. */
    var FR = FO && FO.emptied.length ? foldretireSplit(FO, M.foldretire || null) : null;
    if (FR) add({ key: "foldretire", pillar: "Curate", n: FR.open.length, to: "#coci-lookup/courses",
      name: "M-IDs the C-ID pattern folds emptied",
      metric: plural(FR.open.length, "M-ID", "M-IDs") + " with no member left, to retire"
        + (FR.ruled.length ? "; acted on " + fmt(FR.ruled.length) + " more: " + capNames(FR.ruled.map(function (x) { return x.mid + " " + actDay(x.r.date || x.r.at); })) : ""),
      counted: "kb/reference/cid_pattern_folds.json emptied_mids (kb/_build_cid_pattern_folds.py over unified_courses_members.js as of " + (FO.asOf || "its build") + "): " + fmt(FO.folded) + " courses folded from " + fmt(FO.shrunk) + " M-IDs; kb/reference/foldretire_rulings.json, less each M-ID a person ruled on since (read live)",
      first: FR.open.length ? FR.open.slice(0, 3).map(function (x) { return x.mid + " " + x.title; }).join("; ") + "."
        : "No M-ID left to rule on; the fold file's next build takes the ruled ones off.",
      rule: "Per M-ID: retire it, or say why it stays. Each of its courses now sits in a C-ID group as pattern-folded, not C-ID approved.",
      holds: "Nothing is deleted. A retirement goes through the re-mint playbook." });
    /* A ruled course leaves the count (foldlookSplit); the job stays at 0 with Sam's acts until the fold file is rebuilt. */
    var FL = FO && FO.flagged.length ? foldlookSplit(FO, M.foldlook || null) : null;
    if (FL) add({ key: "foldlook", pillar: "Curate", n: FL.open.length, to: "#coci-lookup/courses",
      name: "C-ID pattern folds a person flagged",
      metric: plural(FL.open.length, "course", "courses") + " to fold or keep"
        + (FL.ruled.length ? "; acted on " + fmt(FL.ruled.length) + " more: " + capNames(FL.ruled.map(function (x) { return x.row.college + " " + x.row.course + " " + actDay(x.r.date || x.r.at); })) : ""),
      counted: "kb/reference/cid_pattern_folds.json flagged_for_review: strong or likely folds with a person flag; none is folded; kb/reference/foldlook_rulings.json, less each course a person ruled on since (read live)",
      first: FL.open.length ? foldlookFirst(FO, FL.open).map(foldlookLine).join("; ") + "."
        : "No course left to rule on; the fold file's next build takes the ruled ones off.",
      rule: "Per course: fold it into the C-ID group, or keep it in its M-ID.",
      holds: "A With Support course stays separate from the base C-ID group." });
    /* The common courses held on Dec 22 that may sit under the wrong common subject (COBIx's placement, #3055). A ruled
       course leaves the count; with none left the job goes under COBI is working on, since only the re-mint remains. */
    var MF = M.misfile && M.misfile.rows.length ? misfileSplit(M.misfile, M.misfileRulings || null) : null;
    if (MF) add({ key: "misfile", pillar: "Curate", n: MF.open.length || MF.ruled.length, to: "#coci-lookup/courses",
      name: "Common courses that may be under the wrong common subject",
      metric: MF.open.length ? plural(MF.open.length, "course", "courses") + " to rule on: " + misfileGroups(MF.open)
          + (MF.ruled.length ? "; acted on " + fmt(MF.ruled.length) + " more: " + capNames(MF.ruled.map(function (x) { return x.row.mid + " " + actDay(x.r.date || x.r.at); })) : "")
        : plural(MF.ruled.length, "course", "courses") + " ruled, waiting for the next re-mint",
      counted: "kb/reference/misfile_held.json (kb/_build_misfile_held.py), less each course ruled in kb/reference/misfile_rulings.json or in the Courses List since (read live)",
      first: MF.open.length ? MF.open.slice(0, 3).map(misfileLine).join("; ") + "." : "No course left to rule on; the next re-mint takes the ruled ones off.",
      rule: "Per course: move it to the subject named, split it, keep it where it is, or keep it and also list it under a second subject.",
      holds: "A ruling is saved for the next re-mint, which runs under the re-mint playbook. Nothing moves before it.",
      round: MISFILE_ROUND, x: MF.open.length,
      cobiLine: "every course ruled; the next re-mint moves them" });
    /* A fold whose course is no longer under its M-ID is not applied, and it is said here, never skipped in silence
       (COBIx's review of #4101): kb/_mid_readiness.py writes the count and up to 3 examples from load_members. */
    var FN = M.foldsNotApplied;
    if (FN && FN.n > 0) add({ key: "foldstale", pillar: "Curate", n: FN.n, to: "#coci-lookup/courses",
      name: "C-ID pattern folds not applied", owner: "COBI",
      metric: plural(FN.n, "fold", "folds") + " whose course left its M-ID",
      counted: "kb/status/mid_readiness.json folds_not_applied (kb/_mid_outcomes_compare.py load_members over kb/reference/cid_pattern_folds.json)",
      first: (FN.examples || []).map(function (x) { return x.college + " " + x.course + " (" + x.from_mid + " to " + x.target + "): " + x.why; }).join("; ") + ".",
      rule: "Per fold: rebuild the fold list against today's members, or drop the fold.",
      holds: "The course counts in whatever M-ID holds it now until the fold list is rebuilt." });
    (((opts || {}).decisions || {}).open || []).forEach(function (x, i) {
      var t = String(x.title || x.call && x.call.title || "A decision").split(":")[0].replace(/\?$/, "");
      add({ key: "decision-" + i, pillar: "Curate", n: 1, name: "Decision waiting: " + t, metric: "one decision", to: x.href || "#commons/details/decisions",
        todo: x.call && x.call.todo_id || null, counted: "an open call in the decision record", first: t + ".", rule: "The decision itself.", holds: "None." });
    });
    /* Until the live read answers, a card it would show as ruled is not called unruled (PR C1): the job waits for it,
       or for its failure, when the file's list stands. */
    var owed = M.doubtRuled != null || M.doubtLiveError || !M.doubtFile ? owedNow(M) : [];
    if (owed.length) add({ key: "owed", pillar: "Curate", n: owed.length, name: "Ask COBI to find the rulings", to: owedAsk(owed), external: true,
      metric: plural(owed.length, "card", "cards") + " named as ruled on, with no ruling on file",
      counted: "the shared course IDs an earlier figure named as already ruled on that are still on kb/ccr_doubt.json",
      first: owed[0] + ".", rule: "Whether any of these rulings was made, and where.", holds: "A card with no ruling found stays on the Common subject in doubt list." });
    /* Connect. */
    var SI = Cl.cor && Cl.cor.signin;
    /* A college Sam ruled on (a job ruling keyed by its name: he asked for access, or said it is handled another way)
       leaves x; a college with no entry brings the job back to his list (S778, #4309 1.e). */
    var SIopen = SI && SI.length ? SI.filter(function (r) { return !jobRuled("signin", r.college); }) : [];
    if (SI && SI.length) add({ key: "signin", pillar: "Connect", n: SI.length, to: "#collect/integrations", name: "A curriculum system behind sign-ins",
      metric: plural(SI.length, "college", "colleges") + " (" + signinWords(SI) + ")",
      counted: "the Interconnectivity card's blocked list: kb/status/commons_data.json cor_needed, the rows of its Behind a sign-in group the course outline census recorded as a sign-in (kb/_cor_still_needed.py)",
      first: signinWords((SIopen.length ? SIopen : SI).slice(0, 1)) + ".", rule: "Ask the college for access or an export, or leave it.",
      holds: "A college leaves the list when the census reads its system, or when its outlines arrive another way.",
      x: SIopen.length,
      cobiLine: plural(SI.length, "college", "colleges") + " (" + signinWords(SI) + "); you ruled each, " + waitsOn("signin", SI.map(function (r) { return r.college; })) });
    /* Next big move (COBIx's audit, Dec 15; S812): a milestone already met and not yet acted on is pinned first. The
       mapped remint's trigger is met, and the ready M-IDs off the list pinned for the Dec 9 remint are the second pass. */
    var MR = M.mapped, MP = MR && MR.pinned;
    if (MR && MR.ready >= MR.trigger && MP && MP.notPinned > 0) add({ key: "remint", pin: true, pillar: "Curate", n: MP.notPinned, to: "#coci-lookup/courses",
      since: MP.on || null,   /* its current state began when the list was last pinned */
      name: "Next big move: the second mapped remint", owner: "CPL curator (pulls the trigger; COBI runs the re-mint playbook)",
      metric: fmt(MR.ready) + " M-IDs ready against the trigger of " + fmt(MR.trigger) + "; " + plural(MP.notPinned, "ready M-ID is", "ready M-IDs are")
        + " not on the list pinned " + (MP.on ? longDay(MP.on) : "for the first remint") + ", and " + fmt(MP.notReady) + " of the " + fmt(MP.count) + " pinned no longer pass",
      counted: "kb/status/mapped_remint_readiness.json (kb/_mid_mapped_readiness.py): ready_ids against the pinned list kb/reference/mapped_mids.json",
      first: MP.ids.length ? MP.ids.slice(0, 3).join(", ") + "." : "The ready M-IDs off the pinned list.",
      rule: "Pull the trigger: pin the ready M-IDs for a second mapped remint, run under the re-mint playbook.",
      holds: "A pinned M-ID that no longer passes keeps its label until the next pin; nothing is deleted." });
    var W = rankWeights(M);
    items.forEach(function (it, i) {
      it.i = i; it.name = it.name || jobName(it.to, it.key); it.owner = jobOwner(it); it.recheck = it.recheck || JOB_RECHECK; it.cobi = !awaitingSam(it);
      it.rank = rankOf(it, W);
    });
    /* The order (Sam, 2026-12-16): the order of operations (orderJobs), and inside each of its groups the rank,
       recomputed on every build: a pinned milestone first, then what a job frees times how ready it is to act on; a tie
       keeps the order the list is built in (the wave, then each pillar). */
    function band(it) { return it.wave ? 0 : 1 + PILLARS.indexOf(it.pillar); }
    var out = orderJobs(items.sort(function (a, b) { return (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.rank.score - a.rank.score || band(a) - band(b) || a.i - b.i; }), M);
    out.forEach(function (it) { it.order.stage_name = stageName(M, it.order.stage); });
    return out;
  }
  /* ── The order of operations (Sam, 2026-12-16) ──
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
  /* Every card a card depends on, directly or through another. */
  function upstreamOf(cards, k) {
    var seen = {}, out = [];
    (function walk(x) { ((cards[x] || {}).depends_on || []).forEach(function (d) { if (!seen[d] && cards[d]) { seen[d] = true; out.push(d); walk(d); } }); })(k);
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
  /* The order (Sam, 2026-12-16: "the first unmet gate that blocks the most downstream work goes to #1, with Sam's
     decisions on that path first. Hopper items go last"; and "sort prerequisites first, then by blast radius"). Over the
     list as the rank sorted it: the jobs that move an unmet gate first, the gate furthest upstream first (it holds the
     most stages below it), a curator's decisions ahead of COBI's work on the same gate; then each card's remaining
     work, upstream stage first; then the hopper. Inside each group the rank's order stands. With no goals file every
     job is remaining work with no stage, and the order is the rank alone. */
  var ORDER_TIER = { gate: 0, mission: 1, hopper: 2 };
  function orderJobs(ranked, M) {
    var pos = {};
    ranked.forEach(function (it, i) { pos[it.key] = i; it.order = jobOrder(M || {}, it); });
    function st(it) { return it.order.stage == null ? 99 : it.order.stage; }
    return ranked.slice().sort(function (a, b) {
      return ORDER_TIER[a.order.tier] - ORDER_TIER[b.order.tier] || st(a) - st(b)
        || (a.order.tier === "gate" ? (a.cobi ? 1 : 0) - (b.cobi ? 1 : 0) : 0) || pos[a.key] - pos[b.key];
    });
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
  /* The rank (COBIx's audit of Dec 15, 2026; S812): what a job frees, in course equivalents, times its readiness. The
     unit is what the job's count counts; its size in courses is computed from the files the page already read, and a
     unit with no measured size counts 1. Readiness: a ruling a curator can make now 1 (the job is on the ruling list),
     COBI is on it 0.5, a college or another outside hand 0.2. */
  var RANK_UNIT = { held: "course", hunt: "course", hunts: "course", foldlook: "course", catalogs: "college", cor: "college", stuck: "college",
    topfix: "college", signin: "college", programs: "program", catalogdata: "item", titles: "code", doubt: "M-ID", owed: "M-ID", remint: "M-ID", misfile: "M-ID",
    confirm: "M-ID", subjrule: "M-ID", codes: "course" };
  var RANK_OUTSIDE = { terms: true, signin: true };
  function rankWeights(M) {
    var act = (M.courses || {}).active, cols = M.allColleges || (M.colleges || {}).total, progs = (M.programs || {}).active,
      LT = M.localTitles, cards = (M.cards || {}).total;
    return { course: 1, college: act > 0 && cols > 0 ? act / cols : 1, program: act > 0 && progs > 0 ? act / progs : 1,
      item: 0.25,   /* the four catalog-data fields of one course */
      code: LT && LT.courses > 0 && LT.codes > 0 ? LT.courses / LT.codes : 1, "M-ID": act > 0 && cards > 0 ? act / cards : 1 };
  }
  function rankOf(it, W) {
    var unit = RANK_UNIT[it.key] || null, n = (it.key === "hunts" || it.key === "subjrule" || it.key === "codes") && it.frees > 0 ? it.frees : it.n || 0, w = unit && W[unit] || 1;
    var ready = it.cobi ? 0.5 : it.external || RANK_OUTSIDE[it.key] ? 0.2 : 1;
    return { unit: unit, n: n, weight: Math.round(w * 100) / 100, courses: Math.round(n * w), ready: ready, score: Math.round(n * w * ready), pin: !!it.pin };
  }
  /* The readiness words follow the list the job sits on and its owner line (S813, #4834's follow-up): a job on the
     curator's list that COBI owns (foldstale, with no x) never reads as a curator's ruling; its score keeps the list's
     readiness (d-rank-replaces-wave-pillar-order-s812), and the words name COBI as the owner line does. */
  var CURATOR_OWNS = /^(CPL curator|Sam)\b/;
  function rankWho(it) {
    var R = it && it.rank;
    if (!R) return "";
    if (R.ready === 0.2) return "waits on an outside hand";
    if (R.ready !== 1) return "COBI is on it";
    return CURATOR_OWNS.test(String(it.owner || "")) ? "a ruling a curator can make now" : "COBI can act on it now";
  }
  function rankWords(it) {
    var R = it.rank;
    if (!R) return "";
    var u = R.unit === "course" ? "" : R.unit ? " " + (R.n === 1 ? R.unit : R.unit + "s") : "";
    var frees = R.unit && R.unit !== "course" ? fmt(R.n) + u + ", about " + plural(R.courses, "course", "courses") : R.unit === "course" ? plural(R.n, "course", "courses") : fmt(R.n);
    var who = rankWho(it);
    /* Where the order of operations puts the job (Sam, 2026-12-16), ahead of what ranks it inside that group. */
    var O = it.order, stage = O && O.stage != null ? "Stage " + O.stage + (O.stage_name ? ", " + O.stage_name : "") : "";
    var feeds = !O ? "" : O.tier === "hopper" ? "Long-term: it never holds a stage. "
      : O.tier === "gate" ? stage + ": it moves this stage's gate, which is not met yet. "
      : stage ? stage + (O.gate_met === true ? ": the stage's gate is met; this is the rest of its work. " : ": the rest of this stage's work. ") : "";
    return (R.pin ? "Next big move. " : "") + feeds + "Ranked by what it frees: " + frees + "; " + who + ".";
  }
  /* The note a person pastes into COBI's chat for one job: the job, its metric, the view, how it was counted, where to
     start, what Sam can rule on, and what holds. */
  function jobWhere(it) { return it.on ? SITE + "#commons/jobs/" + it.key : it.to && it.to.charAt(0) === "#" ? SITE + it.to : it.to || ""; }
  /* A job under "COBI is working on" has no number and asks Sam nothing: its Prompt Bot is a sweep note for the area bot,
     never a lightning round (Clarity's review, relayed by COBIx, 2026-12-07). */
  function sweepNote(it) {
    var bot = botFor(it.key), acts = rowActs(it);
    return [(bot ? "COBI " + bot.area + " bot" : "COBI") + ", sweep: " + it.name + " on CPL Commons (" + it.pillar + "), under COBI is working on.",
      "Nothing on this job awaits a ruling; the work left is yours.",
      "Metric: " + it.metric + "."].concat(acts.length ? ["Acted on this " + longDay(acts[0].date) + ": " + acts[0].what + "."] : [], [
      "View: " + jobWhere(it),
      "Owner: " + it.owner + ". Recheck " + longDay(it.recheck) + ".",
      "Next need: " + nextNeed(it) + ".",
      "Holds: " + it.holds,
      "Work the rest and hand back what you found. If an item turns up that needs a ruling, file it unruled; the job returns to the ruling list on its own. A recheck date passing does not bring it back."]).join("\n");
  }
  function jobNote(it, n, of) {
    if (it.cobi) return sweepNote(it);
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
  /* ── The Priority List (Sam, 2026-11-30, his calls of 6:12, 6:18 and 6:19 AM PT): the Jobs sidebar renamed, each job
     a plain name with Detailed View beside it and Prompt Bot under it. Detailed View opens the job's work in a
     bar at the foot of the page, filtered to what the job counts with its first item selected; a row's Open puts the
     row's panel beside the Priority List, and where the window cannot hold both, the list shrinks to its numbers. The
     place lives in the address: #commons/jobs/<n>[/view[/<item>[/panel[/<college>/<code>]]]], so a reload keeps it and
     browser Back closes the panel, then the bar. Escape closes the topmost surface only. ── */
  var JOBS_PICK = { n: 1 };
  /* items: Sam's numbered list, the one every "job N of M" counts; cobi: the jobs under "COBI is working on"; all: every
     open job, in the list's order, for the card marks and cardStates. */
  var JOBS = { items: [], cobi: [], all: [] };
  /* The COBI is working on section: collapsed until a person expands it, the choice kept under
     cplCommons.cardFold.v2.priority.cobiWorking as #4273's card folds keep theirs. open: an address that names a job in
     the section opens it for this draw without storing anything; mark: that job's row; prompt: the key whose sweep note
     is open. */
  var COBI_SEC = { scope: "priority", key: "cobiWorking", open: false, mark: "", prompt: "" };
  /* Each row opens collapsed on every page load (Sam, 2026-12-03, 7:52 AM PT): the title row shows, with the latest
     "Sam acted on this" line under it. A row the person expands stays expanded across a redraw in the same visit; the
     memory is this object only, nothing stored. pick: the job a #commons/jobs/<n> address names, expanded on its draw. */
  var JOBS_OPEN = { keys: {}, pick: 0 };
  var PL = { prompt: 0, view: false, n: 0, key: "", item: "", panel: false, at: "", code: "", from: null, figs: "" };
  /* Each job's area bot (kb/reference/cobi_area_bots.json): its area names the status line and the Open link. A job
     entry ending in * matches by prefix (decision-*). The ids live in that file only. */
  var BOTS = { scheme: "", bots: [] };
  /* The Open link is only grokbot://app/v1/agent?id= plus a UUID (Sam, 2026-11-30): a typo or a bad file must never
     make a javascript: or https: link. A scheme or id off the allowlist draws no link; the paste line stays. */
  var BOT_SCHEME = "grokbot://app/v1/agent", BOT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function botScheme(s) { return String(s || "") === BOT_SCHEME ? BOT_SCHEME : ""; }
  function botHref(bot) {
    if (!bot || botScheme(BOTS.scheme) !== BOT_SCHEME || !BOT_ID.test(String(bot.id || ""))) return null;
    return BOT_SCHEME + "?id=" + encodeURIComponent(String(bot.id));
  }
  function botFor(key) {
    var hit = null;
    (BOTS.bots || []).forEach(function (b) {
      (b.jobs || []).forEach(function (j) { j = String(j); if (!hit && (j === key || (j.slice(-1) === "*" && String(key).indexOf(j.slice(0, -1)) === 0))) hit = b; });
    });
    return hit && hit.id && hit.area ? hit : null;
  }
  function pasteLine(bot) { return bot ? "paste it into the " + bot.area + " bot." : "paste it into the COBI chat in Grok Bot."; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  /* A job's address names its key (#commons/jobs/cor; Clarity's review, 2026-12-07), so a job that moves between Sam's
     list and COBI's section keeps its address. An older numeric address resolves against Sam's list as it stands. */
  function jobRef(ref) {
    if (typeof ref === "number") return { n: ref > 0 && ref <= JOBS.items.length ? ref : 0, cobi: "" };
    var k = String(ref || "");
    if (/^\d+$/.test(k)) return jobRef(+k);
    for (var i = 0; i < JOBS.items.length; i++) if (JOBS.items[i].key === k) return { n: i + 1, cobi: "" };
    return { n: 0, cobi: JOBS.cobi.some(function (it) { return it.key === k; }) ? k : "" };
  }
  function jobsAddress() {
    var at = JOBS.items[JOBS_PICK.n - 1];
    var h = "commons/jobs/" + (at ? at.key : JOBS_PICK.n);
    if (COBI_SEC.mark && !PL.view) return "commons/jobs/" + COBI_SEC.mark;   /* an address that named a COBI row keeps it */
    if (!PL.view) return h;
    h += "/view";
    if (!PL.item) return h;
    h += "/" + encodeURIComponent(PL.item);
    if (!PL.panel) return h;
    return h + "/panel" + (PL.at ? "/" + encodeURIComponent(PL.at) + "/" + encodeURIComponent(PL.code) : "");
  }
  function onJobsHash() { return /^#commons\/(jobs|needs-you)(\/|$)/.test(location.hash || ""); }
  /* push: a surface opened, so browser Back closes it; otherwise the address follows in place. */
  function setAddress(push) {
    var h = "#" + jobsAddress();
    try {
      if (location.hash === h || !window.history) return;
      if (push && history.pushState) history.pushState(null, "", h); else if (history.replaceState) history.replaceState(null, "", h);
    } catch (e) { /* the place still shows */ }
    var o = NOW.M && NOW.M._opts;
    if (o && typeof o.onJobs === "function") o.onJobs();
  }
  function closeX(id, label) {
    return el("button", { type: "button", cls: "cmf-close-x", id: id, "aria-label": label || "Close", text: "×" });
  }
  function jobRow(n) { return document.querySelector('#cmf-jobs-list > li[data-job-n="' + n + '"]'); }
  function focusIn(n, sel) { var li = jobRow(n), b = li && li.querySelector(sel); if (b && b.focus) b.focus(); return b; }
  function markJob() {
    Array.prototype.forEach.call(document.querySelectorAll("#cmf-jobs-list > li"), function (r) { r.classList.toggle("cmf-job-on", !COBI_SEC.mark && r.getAttribute("data-job-n") === String(JOBS_PICK.n)); });
    Array.prototype.forEach.call(document.querySelectorAll("#cmf-cobi-list > li"), function (r) { r.classList.toggle("cmf-job-on", r.getAttribute("data-job") === COBI_SEC.mark); });
    Array.prototype.forEach.call(document.querySelectorAll("#cmf-jobs-rail button"), function (b) {
      if (b.getAttribute("data-job-n") === String(JOBS_PICK.n)) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
    });
  }
  /* "Sam acted on this Dec 2, 2026" on an item he acted on (Sam, 2026-12-02, 3:20 PM PT): the latest action shows with
     the item collapsed; "Earlier actions" opens the rest, each with its date. data-acted holds the ISO date. */
  function actedLine(it, list, cls) {
    var acts = list || jobActs(it);
    if (!acts.length) return null;
    var kids = [el("span", { cls: "cmf-acted-lead", text: "Acted on this " + actDay(acts[0].date) + ": " + acts[0].what + "." })];
    if (acts.length > 1) kids.push(el("details", { cls: "cmf-acted-more" }, [el("summary", { text: "Earlier actions" }),
      el("ul", null, acts.slice(1).map(function (a) { return el("li", { text: actDay(a.date) + ": " + a.what }); }))]));
    return el("div", { cls: cls || "cmf-job-acted", "data-acted": String(acts[0].date || "").slice(0, 10) }, kids);
  }
  function drawJobs(box, M, N, opts) {
    box.textContent = "";
    var all = jobItems(M, N, opts), parts = splitJobs(all), items = parts.sam;
    all.forEach(function (it) { it.liveFail = liveFailOf(M, LIVE_FAIL.jobs[it.key]); });   /* the COBI rows and the Detailed View read it */
    JOBS.items = items; JOBS.cobi = parts.cobi; JOBS.all = all;
    /* An address's job (#commons/jobs/<key> or an older <n>): a job on Sam's list is selected and expanded; a job under
       COBI is working on opens that section and marks its row. */
    if (JOBS_OPEN.pick && typeof JOBS_OPEN.pick !== "number") {
      var ref = jobRef(JOBS_OPEN.pick);
      if (ref.n) JOBS_PICK.n = JOBS_OPEN.pick = ref.n;
      else { JOBS_OPEN.pick = 0; if (ref.cobi) { COBI_SEC.open = true; COBI_SEC.mark = ref.cobi; } }
    }
    drawRail(items);
    if (!items.length) {
      box.appendChild(p([parts.cobi.length ? "Nothing waits on you. COBI is working on " + plural(parts.cobi.length, "job", "jobs") + ", listed below." : "Nothing waits on you."], "cmf-jobs-empty"));
      if (parts.cobi.length) box.appendChild(cobiSection(parts.cobi));
      appendParked(box, all);
      PL.prompt = 0;
      if (COBI_SEC.prompt) cobiPrompt(COBI_SEC.prompt);
      return;
    }
    if (JOBS_PICK.n > items.length) JOBS_PICK.n = 1;
    var rows = items.map(function (it, i) {
      var n = i + 1;
      var write = el("button", { type: "button", cls: "cmn-word cmf-job-pick", "aria-label": "Prompt Bot for " + it.name, text: "Prompt Bot" });   /* Sam, 2026-12-02: "Prompt Bot" */
      var fold = el("button", { type: "button", cls: "cmf-job-fold" });
      var dv = it.external ? null : el("button", { type: "button", cls: "cmn-word cmf-job-dv", "aria-label": "Detailed View: " + it.name, text: "Detailed View" });
      var view = it.external ? el("a", { cls: "cmf-job-x", href: it.to, target: "_blank", rel: "noopener", text: "Open a new tracker issue" })
        : it.on ? "on this page: " + it.on.id : "view: " + it.to;
      /* A row draws its own acts only (Sam, 2026-12-16: "each card should show only its own latest action"; it
         replaces the Dec 3 rule that a row drew every act of its Commons card, which put one act on several rows).
         The Commons card's own marker still gathers the acts of all its jobs (cardActs). */
      var li = el("li", { "data-job": it.key, "data-job-n": String(n), "data-pillar": it.pillar, "data-wave": it.wave ? "yes" : "no", "data-todo": it.todo || null,
        "data-order": it.order ? it.order.tier + ":" + (it.order.stage == null ? "" : it.order.stage) : null }, [
        /* Each part is a block of its own, so the name and the metric never run together beside the list number
           (Sam, 2026-11-29, on #3992): the title row (the disclosure, the name, Detailed View, Prompt Bot), then
           the metric, then the tags. Collapsed hides the cmf-job-more parts by class; they stay in the DOM. */
        el("div", { cls: "cmf-job-name" }, [fold, el("span", { cls: "cmf-job-t", text: it.name }), dv ? " " : null, dv, " ", write].filter(Boolean)),
        el("div", { cls: "cmf-job-m cmf-job-more", text: it.metric }),
        liveFailEl(it.liveFail, "cmf-job-more"),
        el("div", { cls: "cmf-job-o cmf-job-more", "data-owner": it.owner || "", "data-recheck": it.recheck || "", text: "Owner: " + it.owner + " · recheck " + it.recheck }),
        el("div", { cls: "cmf-job-r cmf-job-more", "data-score": it.rank ? String(it.rank.score) : "", text: rankWords(it) }),
        /* The three pillar marks replace the single pillar tag (COBIx's Priority List marks note, 2026-12-02). */
        el("div", { cls: "cmf-job-tags cmf-job-more" }, pillarMarks(jobStates(it), "cmf-mark cmf-job-mark").concat([
          it.wave ? el("span", { cls: "cmf-job-w", text: "blocks the next wave" }) : null]).filter(Boolean)),
        actedLine(it, rowActs(it)),
        el("div", { cls: "cmf-job-v cmf-job-more" }, [view])]);
      if (JOBS_OPEN.pick === n) { JOBS_OPEN.keys[it.key] = true; JOBS_OPEN.pick = 0; }
      shutRow(li, it, !JOBS_OPEN.keys[it.key]);
      fold.addEventListener("click", function () { setRowOpen(n, !JOBS_OPEN.keys[it.key]); });
      write.addEventListener("click", function () { writePrompt(n); });
      if (dv) dv.addEventListener("click", function () { openView(n, null, { push: true, focus: true }); });
      return li;
    });
    box.appendChild(el("ol", { cls: "cmf-jobs-list", id: "cmf-jobs-list" }, rows));
    if (parts.cobi.length) box.appendChild(cobiSection(parts.cobi));
    appendParked(box, all);
    JOBS_OPEN.pick = 0;
    allLabel();
    markJob();
    if (PL.prompt) { if (PL.prompt <= items.length) drawPrompt(PL.prompt); else PL.prompt = 0; }
    else if (COBI_SEC.prompt) cobiPrompt(COBI_SEC.prompt);
  }
  /* ── COBI is working on (Clarity's review of the drop-when-ruled spec, relayed by COBIx, 2026-12-07) ──
     Under Sam's numbered list: the jobs where nothing awaits him. Collapsed, the section shows its title, its one count
     and Expand; a real button with aria-expanded and aria-controls, 44px tall, no hover-only part. Expanded, one
     unnumbered row per job: its name (the one link; it opens the job's card expanded and marked, in place, through
     jump()), the short metric, owner, recheck date and his latest act, and a Prompt Bot that pastes a sweep note. */
  function cobiOpen() { return COBI_SEC.open || !cardCollapsed(COBI_SEC.scope, COBI_SEC.key); }
  function cobiSection(list) {
    var open = cobiOpen();
    var b = el("button", { type: "button", cls: "cmn-word cmf-cobi-fold", id: "cmf-cobi-fold", "aria-expanded": open ? "true" : "false",
      "aria-controls": "cmf-cobi-body", text: open ? "Collapse" : "Expand" });
    var body = el("div", { cls: "cmf-cobi-body", id: "cmf-cobi-body" }, [
      p(["Nothing here waits on you. A job comes back to your list as soon as something new needs your ruling."], "cmf-cobi-lead"),
      el("ul", { cls: "cmf-cobi-list", id: "cmf-cobi-list" }, list.map(cobiRow))]);
    if (!open) body.setAttribute("hidden", "");
    b.addEventListener("click", function () { setCobiOpen(b.getAttribute("aria-expanded") !== "true"); });
    return el("section", { cls: "cmf-cobi", id: "cmf-cobi", "aria-labelledby": "cmf-cobi-h" }, [
      el("div", { cls: "cmf-cobi-head" }, [el("h3", { cls: "cmf-cobi-h", id: "cmf-cobi-h", text: "COBI is working on: " + plural(list.length, "job", "jobs") }), b]), body]);
  }
  /* ── Settled and parked: one calm, unnumbered section under COBI's, never a lightning round and never a prompt box
     (Clarity · UI/UX's card design). Collapsed until opened, its choice kept like COBI's. Grouped by card, then by job
     and reason, each line with its count, its colleges or items, and the view that holds them. */
  var PARK_SEC = { scope: "priority", key: "settledParked" };
  var CARD_TITLES = { colleges: "Colleges and catalogs", programs: "Programs", "courses-data": "Courses data", subjects: "Subjects",
    courses: "Courses and M-IDs", exhibit: "Exhibit titles", credentials: "Credentials", cr: "Common CRs", interconnect: "Interconnect", plan: "Plan" };
  function parkedGroups(all) {
    var cards = [], by = {};
    (all || []).forEach(function (it) {
      var g = parkedOf(it);
      if (!g.length) return;
      var k = jobCard(it) || "other";
      if (!by[k]) { by[k] = { card: k, title: CARD_TITLES[k] || "Other", jobs: [] }; cards.push(by[k]); }
      by[k].jobs.push({ it: it, groups: g });
    });
    return cards.sort(function (a, b) { return KEYS.indexOf(a.card) - KEYS.indexOf(b.card); });
  }
  function appendParked(box, all) {
    var cards = parkedGroups(all);
    if (!cards.length) return;
    var lines = 0;
    cards.forEach(function (c) { c.jobs.forEach(function (j) { lines += j.groups.length; }); });
    var open = !cardCollapsed(PARK_SEC.scope, PARK_SEC.key);
    var b = el("button", { type: "button", cls: "cmn-word cmf-cobi-fold", id: "cmf-park-fold", "aria-expanded": open ? "true" : "false",
      "aria-controls": "cmf-park-body", text: open ? "Collapse" : "Expand" });
    var body = el("div", { cls: "cmf-cobi-body", id: "cmf-park-body" }, [
      p(["Nothing here waits on you. Each item is loaded, queued on COBI, covered by a ruling of yours, or waiting on a college or on COBI's hunt. An item that comes to need your ruling returns to its job on your list; Refresh moves it."], "cmf-cobi-lead")]
      .concat(cards.map(function (c) {
        return el("div", { cls: "cmf-park-card", "data-card": c.card }, [el("h4", { cls: "cmf-park-h", text: c.title })].concat(c.jobs.map(function (j) {
          return el("ul", { cls: "cmf-cobi-list cmf-park-list", "data-job": j.it.key }, j.groups.map(function (g) {
            var to = g.to || j.it.to;
            var link = to && to.charAt(0) === "#" ? el("a", { href: to, text: "Open the view" }) : null;
            return el("li", { "data-park": g.k, "data-status": g.status, "data-n": String(g.n) }, [p([
              el("span", { cls: "cmf-cobi-name", text: j.it.name }), ": " + window.CPL_COMMONS_JOBS.parked(j.it.key, g) + " ", link].filter(Boolean), "cmf-cobi-row")]);
          }));
        })));
      })));
    if (!open) body.setAttribute("hidden", "");
    b.addEventListener("click", function () {
      var on = b.getAttribute("aria-expanded") !== "true";
      keepCardFold(PARK_SEC.scope, PARK_SEC.key, !on);
      b.setAttribute("aria-expanded", on ? "true" : "false"); b.textContent = on ? "Collapse" : "Expand";
      if (on) body.removeAttribute("hidden"); else body.setAttribute("hidden", "");
    });
    box.appendChild(el("section", { cls: "cmf-cobi cmf-park", id: "cmf-park", "aria-labelledby": "cmf-park-h" }, [
      el("div", { cls: "cmf-cobi-head" }, [el("h3", { cls: "cmf-cobi-h", id: "cmf-park-h", text: "Done and parked: " + plural(lines, "group", "groups") + " on " + plural(cards.length, "card", "cards") }), b]), body]));
  }
  /* A person's Expand or Collapse is kept; an address's opening is not. */
  function setCobiOpen(open) {
    COBI_SEC.open = false;
    keepCardFold(COBI_SEC.scope, COBI_SEC.key, !open);
    var b = document.getElementById("cmf-cobi-fold"), body = document.getElementById("cmf-cobi-body");
    if (!open) closeCobiPrompt(false);
    if (b) { b.setAttribute("aria-expanded", open ? "true" : "false"); b.textContent = open ? "Collapse" : "Expand"; }
    if (body) { if (open) body.removeAttribute("hidden"); else body.setAttribute("hidden", ""); }
  }
  function cobiRow(it) {
    var acts = rowActs(it), k = jobCard(it);
    var name = k ? el("a", { href: "#commons/card/" + encodeURIComponent(k), cls: "cmf-cobi-name", text: it.name })
      : el("span", { cls: "cmf-cobi-name", text: it.name });
    if (k) name.addEventListener("click", function (e) {
      var c = document.querySelector('.cmf-card[data-key="' + k + '"]');
      if (c && c.id && jump(c.id, null, null, false, false)) e.preventDefault();
    });
    var write = el("button", { type: "button", cls: "cmn-word cmf-cobi-pick", "aria-label": "Prompt Bot for " + it.name, text: "Prompt Bot" });
    write.addEventListener("click", function () { cobiPrompt(it.key, true); });
    var line = ". " + cap(it.cobiLine || it.metric) + ". Owner: " + it.owner + ". Recheck " + longDay(it.recheck) + "."
      + (acts.length ? " Acted on this " + longDay(acts[0].date) + "." : "");
    var li = el("li", { "data-job": it.key, "data-pillar": it.pillar, "data-owner": it.owner || "", "data-recheck": it.recheck || "",
      "data-order": it.order ? it.order.tier + ":" + (it.order.stage == null ? "" : it.order.stage) : null }, [
      p([name, line], "cmf-cobi-row"), liveFailEl(it.liveFail), el("div", { cls: "cmf-cobi-acts" }, [write])]);
    if (COBI_SEC.mark === it.key) li.classList.add("cmf-job-on");
    return li;
  }
  function cobiRowEl(key) { return document.querySelector('#cmf-cobi-list > li[data-job="' + String(key).replace(/(["\\])/g, "\\$1") + '"]'); }
  /* A COBI row's Prompt Bot: the sweep note, under its row; copy is true on a click, false on a redraw. */
  function cobiPrompt(key, copy) {
    var it = JOBS.cobi.filter(function (x) { return x.key === key; })[0], li = cobiRowEl(key);
    var old = document.getElementById("cmf-prompt");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    PL.prompt = 0;
    if (!it || !li) { COBI_SEC.prompt = ""; return null; }
    if (!cobiOpen()) setCobiOpen(true);
    COBI_SEC.prompt = key;
    var box = promptBox(it, li, "Sweep note for " + it.name, jobNote(it), false);
    return copy ? copyPrompt(box, it) : box;
  }
  function closeCobiPrompt(focus) {
    var key = COBI_SEC.prompt, b = document.getElementById("cmf-prompt");
    COBI_SEC.prompt = "";
    if (key && b && b.parentNode) b.parentNode.removeChild(b);
    var li = key && focus ? cobiRowEl(key) : null, w = li && li.querySelector(".cmf-cobi-pick");
    if (w && w.focus) w.focus();
  }
  /* Collapse and expand: a class on the row hides its details; the disclosure says which way it goes. */
  function shutRow(li, it, shut) {
    li.classList.toggle("cmf-job-shut", !!shut);
    var b = li.querySelector("button.cmf-job-fold");
    if (b) { b.setAttribute("aria-expanded", shut ? "false" : "true"); b.setAttribute("aria-label", (shut ? "Show details for " : "Hide details for ") + it.name); }
  }
  function setRowOpen(n, open) {
    var it = JOBS.items[n - 1], li = jobRow(n);
    if (!it) return;
    if (open) JOBS_OPEN.keys[it.key] = true; else delete JOBS_OPEN.keys[it.key];
    if (!open && PL.prompt === n) closePrompt(false);   /* collapsing a row closes a prompt open under it (S770) */
    if (li) shutRow(li, it, !open);
    allLabel();
  }
  /* The header control reads Collapse all while any row is open, and Expand all once every row is collapsed. */
  function anyOpen() { return JOBS.items.some(function (it) { return JOBS_OPEN.keys[it.key]; }); }
  function allLabel() { var b = document.getElementById("cmf-jobs-all"); if (b) b.textContent = anyOpen() ? "Collapse all" : "Expand all"; }
  function toggleAll() {
    var open = !anyOpen();
    if (!open) closePrompt(false);
    JOBS.items.forEach(function (it, i) { setRowOpen(i + 1, open); });
    allLabel();
  }
  /* The number rail: the list's numbers only, shown when the window cannot hold the list beside a row's panel. */
  function drawRail(items) {
    var nav = document.getElementById("cmf-jobs-rail");
    if (!nav) return;
    nav.textContent = "";
    items.forEach(function (it, i) {
      var n = i + 1, b = el("button", { type: "button", cls: "cmn-word cmf-rail-n", "data-job-n": String(n), "aria-label": "Job " + n + ": " + it.name, text: String(n) });
      b.addEventListener("click", function () { JOBS_PICK.n = n; COBI_SEC.mark = ""; markJob(); if (onJobsHash() && !PL.view) setAddress(false); });
      nav.appendChild(b);
    });
    markJob();
  }
  /* Prompt Bot: the prompt opens under its own row, is copied, and a status line always says where it goes. */
  function drawPrompt(n) {
    var it = JOBS.items[n - 1], li = jobRow(n);
    var old = document.getElementById("cmf-prompt");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    COBI_SEC.prompt = "";
    if (!it || !li) return null;
    return promptBox(it, li, "Bot prompt for job " + n, jobNote(it, n, JOBS.items.length), true);
  }
  /* The prompt box under a row: a numbered job's lightning round (with Next job), or a COBI row's sweep note. */
  function promptBox(it, li, head, text, withNext) {
    var bot = botFor(it.key);
    var close = closeX("cmf-prompt-close");
    var pre = el("pre", { cls: "cmf-note", id: "cmf-note", text: text });
    var said = el("p", { cls: "cmf-note-said", id: "cmf-prompt-said", role: "status", text: cap(pasteLine(bot)) });
    var href = botHref(bot);
    var link = href ? el("a", { cls: "cmf-bot-link", id: "cmf-bot-link", href: href, text: "Open " + bot.area + " bot" }) : null;
    var next = withNext ? el("button", { type: "button", cls: "cmn-word", id: "cmf-note-next", text: "Next job" }) : null;
    var box = el("div", { cls: "cmf-prompt", id: "cmf-prompt", role: "group", "aria-labelledby": "cmf-note-h" }, [
      el("div", { cls: "cmf-prompt-top" }, [el("h3", { cls: "cmf-note-h", id: "cmf-note-h", tabindex: "-1", text: head }), close]),
      said, el("p", { cls: "cmf-note-acts" }, [link, next].filter(Boolean)), pre,
      el("details", { cls: "cmf-note-how" }, [el("summary", { text: "Why a prompt, not a chat here" }),
        p(["COBI is a static site, and Grok Bot has no supported way to sit inside another site or take typed text from it. The note was chosen by ruling (November 29, 2026): copy it, paste it in the area bot, and take the lightning round from there. The Open link works only where the Grok Bot app is installed; the copied prompt works everywhere. The list is only as fresh as the files and live reads the Commons already uses."])])]);
    close.addEventListener("click", function () { if (withNext) closePrompt(true); else closeCobiPrompt(true); });
    if (next) next.addEventListener("click", nextJob);
    li.appendChild(box);
    if (box.scrollIntoView) box.scrollIntoView({ block: "nearest" });
    return box;
  }
  function copyPrompt(box, it) {
    var bot = botFor(it.key), pre = box.querySelector("#cmf-note"), said = box.querySelector("#cmf-prompt-said"), Cb = navigator.clipboard;
    function sel() {
      try { var r = document.createRange(); r.selectNodeContents(pre); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); } catch (e) { /* nothing to select with */ }
      said.textContent = "Select the prompt and copy it. " + cap(pasteLine(bot));
      return false;
    }
    if (!Cb || typeof Cb.writeText !== "function") return Promise.resolve(sel());
    return Cb.writeText(pre.textContent).then(function () { said.textContent = "Copied, " + pasteLine(bot); return true; }, sel);
  }
  function writePrompt(n) {
    var it = JOBS.items[n - 1];
    if (!it) return null;
    JOBS_PICK.n = n; PL.prompt = n; COBI_SEC.mark = "";
    setRowOpen(n, true);
    markJob();
    var box = drawPrompt(n);
    if (onJobsHash()) setAddress(false);
    return box ? copyPrompt(box, it) : null;
  }
  function closePrompt(focus) {
    var n = PL.prompt, b = document.getElementById("cmf-prompt");
    PL.prompt = 0; COBI_SEC.prompt = "";
    if (b && b.parentNode) b.parentNode.removeChild(b);
    if (focus && n) focusIn(n, ".cmf-job-pick");
  }
  /* Next job: close the prompt, the bar and the row panel, select the next job, open nothing, and land on its row. */
  function nextJob() {
    var L = JOBS.items.length;
    if (!L) return null;
    var n = JOBS_PICK.n % L + 1;
    closePrompt(false);
    closeBar(false, true);
    JOBS_PICK.n = n; COBI_SEC.mark = "";
    setRowOpen(n, true);
    markJob();
    if (onJobsHash()) setAddress(false);
    var li = jobRow(n); if (li && li.scrollIntoView) li.scrollIntoView({ block: "nearest" });
    return focusIn(n, ".cmf-job-pick");
  }

  /* ── The Detailed View bar ── */
  /* The items a job's metric counts, where the front page holds them; else the job's own first line, with its view. */
  function barItems(it, M, N) {
    var H = HO(), C = M.cdc;
    function college(c) { return { key: c.slug || c.name, label: c.name, sub: c.fix || "", href: c.slug ? collegeTo(c.name, c.slug) : null }; }
    if (it.key === "hunt" && N.outline) return [].concat.apply([], N.outline.colleges.map(function (c) {
      return c.still_taught.map(function (x) {
        var row = { course: x.course, control_number: x.control_number, college_slug: c.slug };
        return { key: c.slug + "|" + (x.control_number || x.course), label: x.course + ", " + c.college, sub: x.title || "", href: H ? H.courseHref(row) : collegeTo(c.college, c.slug) };
      });
    }));
    if (it.key === "catalogs" && C) return C.catalogs.stuckList.map(college);
    if (it.key === "stuck" && it.activeList) return it.activeList.map(function (c) { return { key: c.slug || c.name, label: c.name, sub: c.why || "", href: c.slug ? collegeTo(c.name, c.slug) : null }; });
    if (it.key === "stuck" && C) return C.outlines.stuckList.map(college);
    if (it.key === "terms") return N.term.wanted.map(function (t) { return { key: t, label: t, sub: "Hand over this term's course file on the Courses data card.", href: null }; });
    if (it.key === "doubt" && M.doubtFile) return M.doubtFile.filter(function (id) { return !M.doubtIds || M.doubtIds[id]; }).map(function (id) { return { key: id, label: id, sub: "", href: "#coci-lookup/list/doubt" }; });
    /* Each common subject opens the Courses List's confirm bar on it; each ruling opens the statewide list on its code. */
    if (it.key === "confirm" && M.toConfirm && M.toConfirm.by.length) return M.toConfirm.by.map(function (r) {
      return { key: r.code || r.discipline || "none", label: cap(commonSubj(r.code, r.discipline || "none on the card")),
        sub: plural(r.cards, "card", "cards") + (r.batch1 ? ", " + fmt(r.batch1) + " in batch 1" : "") + (r.pending ? ", " + fmt(r.pending) + " waiting on a statewide subject filing" : ""),
        href: r.discipline ? CONFIRM_TO + "/confirm/" + encodeURIComponent(r.discipline) : CONFIRM_TO };
    });
    if (it.key === "subjrule" && M.toConfirm) return M.toConfirm.rulings.map(function (r) {
      return { key: r.local_code, label: cap(rulingWords(r)), sub: plural(r.cards || 0, "card holds", "cards hold") + " a course under it"
        + (typeof r.remint_held === "number" ? "; " + plural(r.remint_held, "held remint group", "held remint groups") : ""),
        href: r.common_code ? "#commons/subjects/statewide/code/" + encodeURIComponent(r.common_code) : "#commons/subjects/statewide" };
    });
    return [{ key: it.key, label: it.first, sub: "What you can rule on: " + it.rule, href: it.to && it.to.charAt(0) === "#" ? it.to : null }];
  }
  function barHost() {
    var page = document.querySelector(".cmf-page");
    if (!page) return null;
    var h = document.getElementById("cmf-rowhost");
    if (!h) { h = el("div", { cls: "cmf-rowhost", id: "cmf-rowhost" }); page.appendChild(h); }
    return h;
  }
  function subjectsModule() {
    if (window.CPL_COMMONS_SUBJECTS && window.CPL_COMMONS_SUBJECTS.embed) return Promise.resolve(window.CPL_COMMONS_SUBJECTS);
    var T = window.CPL_TABS;
    if (!T || typeof T.loadScript !== "function") return Promise.resolve(null);
    return new Promise(function (res) { T.loadScript("commons_subjects.js", "CPL_COMMONS_SUBJECTS", function () { res(window.CPL_COMMONS_SUBJECTS || null); }); });
  }
  var EMBED_KIND = { held: "held", titles: "disagree" };
  /* openView(n, place, o): place {item, panel, at, code} from an address; o.push adds a history step, o.focus lands on
     the selected item. A Phase 1 Dates line panel in the same slot closes first. */
  function openView(n, place, o) {
    o = o || {}; place = place || {};
    var it = JOBS.items[n - 1], main = document.querySelector(".cmf-page > .cmf-main");
    if (!it || it.external || !main) return null;
    if (LINE_PANEL) closeLinePanel();
    closeBar(false, true);
    JOBS_PICK.n = n; COBI_SEC.mark = ""; setRowOpen(n, true); markJob();
    PL.view = true; PL.n = n; PL.key = it.key; PL.item = place.item || ""; PL.panel = !!place.panel; PL.at = place.at || ""; PL.code = place.code || ""; PL.from = null;
    var close = closeX("cmf-bar-close");
    var body = el("div", { cls: "cmf-bar-body", id: "cmf-bar-body" });
    var bar = el("section", { cls: "cmf-bar", id: "cmf-bar", "aria-labelledby": "cmf-bar-h", "data-job": it.key }, [
      el("div", { cls: "cmf-bar-top" }, [el("div", null, [p(["Detailed View, job " + n + " of " + JOBS.items.length], "cmf-jobs-path"),
        el("h2", { cls: "cmf-bar-h", id: "cmf-bar-h", tabindex: "-1", text: it.name })]), close]),
      EMBED_KIND[it.key] ? null : el("p", { cls: "cmf-bar-m", text: it.metric + "." }),
      liveFailEl(it.liveFail), body]);   /* an embedded list leads with its own live ask */
    close.addEventListener("click", function () { closeBar(true); });
    main.insertBefore(bar, document.getElementById("cmf-cview"));   /* the Detailed View stacks above the Collect bar */
    if (bar.scrollIntoView) bar.scrollIntoView({ block: "start" });
    if (o.push) setAddress(true);
    var kind = EMBED_KIND[it.key];
    if (kind) return embedView(it, kind, body, o);
    genericView(it, body, o);
    return Promise.resolve(bar);
  }
  function genericView(it, body, o) {
    var M = NOW.M, list = barItems(it, M, needsModel(M));
    if (!list.some(function (x) { return x.key === PL.item; })) PL.item = list[0] ? list[0].key : "";
    PL.panel = false; PL.at = ""; PL.code = "";
    var ol = el("ol", { cls: "cmf-bar-list", id: "cmf-bar-list" }, list.map(function (x) {
      var pick = el("button", { type: "button", cls: "cmn-word cmf-bar-pick", "data-item": x.key, text: x.label });
      pick.addEventListener("click", function () { PL.item = x.key; markItem(false); setAddress(false); });
      return el("li", { "data-item": x.key }, [pick, x.sub ? el("span", { cls: "cmf-bar-sub", text: " " + x.sub }) : null,
        x.href ? " " : null, x.href ? el("a", { href: x.href, cls: "cmf-bar-open", "aria-label": "Open " + x.label, text: "Open" }) : null]);
    }));
    body.appendChild(el("div", { cls: "cmf-bar-wrap", role: "region", "aria-label": it.name, tabindex: "0" }, [ol]));
    var full = it.on ? onPage(it.on.id, "The hand-over on this page") : it.to && it.to.charAt(0) === "#" ? a(it.to, "The full view") : null;
    if (full && it.on) { full.setAttribute("data-onpage-ref", it.on.ref); full.setAttribute("data-onpage-direct", ""); }
    if (full) body.appendChild(p([full, it.on ? "." : ", with every item and its filters."], "cmf-bar-full"));
    markItem(!!o.focus);
    setAddress(false);
  }
  function markItem(focus) {
    Array.prototype.forEach.call(document.querySelectorAll("#cmf-bar-list > li"), function (li) {
      var on = li.getAttribute("data-item") === PL.item;
      li.classList.toggle("cmf-bar-on", on);
      if (on) li.setAttribute("aria-current", "true"); else li.removeAttribute("aria-current");
      if (on && focus) { var b = li.querySelector(".cmf-bar-pick"); if (b && b.focus) b.focus(); if (li.scrollIntoView) li.scrollIntoView({ block: "nearest" }); }
    });
  }
  function embedView(it, kind, body, o) {
    var key = it.key;
    return subjectsModule().then(function (X) {
      if (!X || !PL.view || PL.key !== key) { if (!X) body.appendChild(p(["The list could not be loaded. ", a(it.to, "Open the full view"), "."])); return null; }
      return X.embed(kind, body, barHost(), {
        panel: function (item, slug, code, from) {
          var pl = X.embedPlace(item);
          if (!PL.panel || !PL.from) PL.from = from || document.activeElement;
          PL.item = item; PL.panel = true;
          PL.at = pl && pl.slug === slug && pl.code === code ? "" : slug; PL.code = PL.at ? code : "";
          X.embedSet({ item: item, panel: { slug: slug, code: code }, focus: "panel" });
          layoutFront();
          setAddress(true);
        },
        closePanel: function () { closePanel(true); },
        changed: subjectsMoved,
        layout: layoutFront,
        leave: function (to) { closeBar(false, true); location.hash = to; }
      }).then(function (M) {
        if (!M || !PL.view || PL.key !== key) return null;
        var pl = X.embedPlace(PL.item);
        PL.item = pl ? pl.item : "";
        var panel = PL.panel && pl ? { slug: PL.at || pl.slug, code: PL.code || pl.code } : null;
        X.embedSet({ item: PL.item, panel: panel, focus: o.focus ? (panel ? "panel" : "row") : "" });
        var host = document.getElementById("cmf-rowhost");
        if (!(host && host.querySelector("#csb-panel"))) { PL.panel = false; PL.at = ""; PL.code = ""; }
        layoutFront();
        setAddress(false);
        return M;
      });
    });
  }
  function closePanel(focus) {
    if (!PL.panel) return;
    PL.panel = false; PL.at = ""; PL.code = "";
    var X = window.CPL_COMMONS_SUBJECTS;
    if (X && X.embedOn && X.embedOn()) X.embedSet({ item: PL.item, panel: null });
    layoutFront();
    setAddress(false);
    var from = PL.from; PL.from = null;
    if (!focus) return;
    if (from && from.isConnected && from.focus) { from.focus(); return; }
    var tr = Array.prototype.filter.call(document.querySelectorAll("#cmf-bar tbody tr[data-item]"), function (r) { return r.getAttribute("data-item") === PL.item; })[0];
    var b = tr && tr.querySelector(".csb-embed-act");
    if (b && b.focus) b.focus();
  }
  /* closeBar(focus, quiet): the bar and its row panel; focus returns to the job's Detailed View; quiet leaves the
     address to the caller. */
  function closeBar(focus, quiet) {
    var bar = document.getElementById("cmf-bar"), n = PL.n, was = PL.view;
    var X = window.CPL_COMMONS_SUBJECTS;
    if (X && X.embedOn && X.embedOn()) X.embedEnd();
    if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    var host = document.getElementById("cmf-rowhost"); if (host) host.textContent = "";
    PL.view = false; PL.n = 0; PL.key = ""; PL.item = ""; PL.panel = false; PL.at = ""; PL.code = ""; PL.from = null;
    layoutFront();
    if (!quiet && was) setAddress(false);
    if (focus && n) focusIn(n, ".cmf-job-dv");
  }
  /* A save in the row panel moves the bar's count (the module redraws its rows) and, here, the Priority List's metric
     and the Subjects card, at once. */
  function subjectsMoved(F) {
    var M = NOW.M;
    if (!M || !F) return;
    var sig = JSON.stringify([PL.key, F.decidable, F.decidableCodes, F.held, F.untitled, F.notInCatalog, F.notRead]);
    if (sig === PL.figs) return;
    PL.figs = sig;
    if (F.decidable != null && M.heldCodes) M.heldCodes = { held: F.held, codes: F.codes, pairs: M.heldCodes.pairs, released: F.released,
      decidable: F.decidable, decidableCodes: F.decidableCodes, shell: F.shell, first: M.heldCodes.first,
      ruledCodes: F.ruledCodes != null ? F.ruledCodes : M.heldCodes.ruledCodes, ruledEntries: F.ruledEntries || M.heldCodes.ruledEntries };
    if (F.untitled != null && M.localTitles) {
      var LT = {};
      for (var k in M.localTitles) LT[k] = M.localTitles[k];
      ["named", "collegesNamed", "colleges", "untitled", "notInCatalog", "notRead", "blocked"].forEach(function (k2) { if (F[k2] != null) LT[k2] = F[k2]; });
      M.localTitles = LT;
    }
    redrawSubjects(M);
    redrawJobs(M);
  }
  /* [ main + bar | row panel | Priority List ]: from 900px up the view keeps VIEW_MIN; where the three cannot fit, the
     list narrows to its least, then the panel to its least (320px), then the list to its numbers. Below 900px the panel is a full-width sheet and the list a rail. */
  var ROW_W = { def: 440, min: 320 }, RAIL_W = 56;
  /* With both side panels open, the list turns to its numbers whenever the page's content width is under 1360px: there,
     keeping the list at its least (320) would leave the main view's bar under a 560px floor (560 + 440 + 320 + 40 = 1360;
     Sam, 2026-11-30, the 1440 desktop where "Frees" broke mid-word). JOBS_W.viewMin stays 360 for the list-closed case. */
  var BAR_FLOOR = 560, RAIL_BELOW = BAR_FLOOR + ROW_W.def + 320 + 40;
  function layoutFront() {
    var page = document.querySelector(".cmf-page");
    if (!page) return;
    var host = document.getElementById("cmf-rowhost"), panel = host && host.querySelector(".csb-panel");
    var vw = window.innerWidth || 1280, rail = false, rowW = null, listW = null;
    page.classList.toggle("cmf-row-on", !!panel);
    if (panel) {
      /* the page's content box: the grid's columns share its width less its padding */
      var cs = window.getComputedStyle ? window.getComputedStyle(page) : null, pad = cs ? (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) : 0;
      var pw = page.getBoundingClientRect ? page.getBoundingClientRect().width : 0, W = pw > 0 ? Math.round(pw - pad) : vw, gap = 20;
      var pref = Math.max(ROW_W.min, parseInt(panel.style.width, 10) || ROW_W.def);
      if (vw < 900) rail = !JOBS_W.closed;
      else if (JOBS_W.closed) rowW = Math.max(ROW_W.min, Math.min(pref, W - JOBS_W.viewMin - gap));
      else {
        var lw = Math.max(JOBS_W.min, jobsWidth() || JOBS_W.def), avail = W - JOBS_W.viewMin - 2 * gap;
        if (W < RAIL_BELOW) { rail = true; listW = RAIL_W; rowW = Math.max(ROW_W.min, Math.min(pref, avail - RAIL_W)); }
        else if (pref + lw <= avail) { rowW = pref; listW = lw; }
        else if (pref + JOBS_W.min <= avail) { rowW = pref; listW = JOBS_W.min; }
        else if (ROW_W.min + JOBS_W.min <= avail) { rowW = Math.max(ROW_W.min, avail - JOBS_W.min); listW = JOBS_W.min; }   /* both at their least, still side by side */
        else { rail = true; listW = RAIL_W; rowW = Math.max(ROW_W.min, Math.min(pref, avail - RAIL_W)); }
      }
    }
    page.classList.toggle("cmf-rail", rail);
    if (rowW) page.style.setProperty("--cmf-row-w", rowW + "px"); else page.style.removeProperty("--cmf-row-w");
    if (listW) page.style.setProperty("--cmf-list-w", listW + "px"); else page.style.removeProperty("--cmf-list-w");
  }
  /* An address on the front page already drawn (or on its first draw): the job, and the bar's place where it names one. */
  function jobsArrive(ref, v) {
    /* A key, or an older number read against Sam's list as it stands; a COBI job opens its section and marks its row. */
    var r = ref ? jobRef(ref) : { n: 0, cobi: "" }, n = r.n;
    if (r.cobi) {
      COBI_SEC.open = true; COBI_SEC.mark = r.cobi;
      if (!document.getElementById("cmf-cobi") && NOW.M) redrawJobs(NOW.M);
      else { var bd = document.getElementById("cmf-cobi-body"), fb = document.getElementById("cmf-cobi-fold");
        if (bd) bd.removeAttribute("hidden"); if (fb) { fb.setAttribute("aria-expanded", "true"); fb.textContent = "Collapse"; } }
      markJob();
      setJobsOpen(true, false);
      var row = cobiRowEl(r.cobi); if (row && row.scrollIntoView) row.scrollIntoView({ block: "nearest" });
      return null;
    }
    if (n) COBI_SEC.mark = "";
    if (n && n !== JOBS_PICK.n) { JOBS_PICK.n = n; markJob(); }
    if (n) setRowOpen(n, true);
    setJobsOpen(true, false);
    if (v && v.view) {
      var X = window.CPL_COMMONS_SUBJECTS;
      if (!PL.view || PL.n !== JOBS_PICK.n) return openView(JOBS_PICK.n, v, { focus: true });
      if (EMBED_KIND[PL.key] && X && X.embedOn && X.embedOn()) {
        if (v.panel) {
          var pl = X.embedPlace(v.item || PL.item);
          if (!pl) return null;
          PL.item = pl.item; PL.panel = true; PL.at = v.at || ""; PL.code = v.at ? v.code : "";
          X.embedSet({ item: PL.item, panel: { slug: v.at || pl.slug, code: v.at ? v.code : pl.code }, focus: "panel" });
          layoutFront();
        } else if (PL.panel) { PL.item = v.item || PL.item; closePanel(true); }
        else if (v.item && v.item !== PL.item) { PL.item = v.item; X.embedSet({ item: PL.item, panel: null, focus: "row" }); }
      } else if (v.item && v.item !== PL.item) { PL.item = v.item; markItem(true); }
      return null;
    }
    if (PL.view) { closeBar(true, true); return null; }
    focusJobs();
    return null;
  }
  /* Browser Back to the bare #commons closes the bar and its panel. */
  function jobsLeave() { if (PL.view) closeBar(false, true); }
  /* Escape closes the topmost surface only: the row panel, then the prompt, then the bar, then the Priority List. The
     Phase 1 Dates line panel keeps its own key while it is open. */
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || e.defaultPrevented || LINE_PANEL || !document.querySelector(".cmf-page")) return;
    var t = e.target, inPage = t && t.closest && t.closest(".cmf-page");
    if (!inPage && t !== document.body && t !== document.documentElement) return;
    if (PL.panel) closePanel(true);
    else if (PL.prompt) closePrompt(true);
    else if (COBI_SEC.prompt) closeCobiPrompt(true);
    else if (PL.view) closeBar(true);
    else if (!JOBS_W.closed && t && t.closest && t.closest("#cmf-jobs")) setJobsOpen(false, true);
    else return;
    e.preventDefault();
  });
  /* Course Outline Fixes: the still-taught courses whose outline needs a person, by college (Sam's work order,
     2026-11-20), held by the Courses data card's outlines check. Each course opens beside the page
     (#commons/course/<control number>); each college opens College Data Collection's own panel. A course a person
     finished leaves at once (item 2). */
  function courseLinks(c, list) {
    var H = HO(), out = [];
    (list || c.still_taught || []).forEach(function (x, i) {
      if (i) out.push(", ");
      if (!H) { out.push(x.course); return; }
      var row = { course: x.course, control_number: x.control_number, college_slug: c.slug };
      out.push(el("a", { href: H.courseHref(row), "data-course": H.courseKey(row), text: x.course }));
    });
    return out;
  }
  function huntWords(O) {
    if (!O) return "The list of still-taught courses whose outline needs a person is TBA.";
    if (!O.colleges.length) return "No still-taught course waits on an outline from a person.";
    return fmt(O.courses) + (O.courses === 1 ? " course still taught at " : " courses still taught at ") + fmt(O.colleges.length)
      + (O.colleges.length === 1 ? " college needs its course outline from a person." : " colleges need their course outline from a person.");
  }
  function drawOutlines(box, M, N) {
    var O = N.outline;
    box.textContent = "";
    if (!O || !O.colleges.length) return;
    box.appendChild(el("ul", { cls: "cmf-need-list cmf-hunt" }, O.colleges.map(function (c) {
      return el("li", { "data-hunt-college": c.slug }, [
        p([el("a", { cls: "cmf-need-t", href: collegeTo(c.college, c.slug), "data-college-panel": c.slug, text: c.college }), ": "].concat(courseLinks(c), ["."])),
        p([], "cmf-standing"),
        !c.catalog_url ? null : WEB.test(c.catalog_url) ? p([el("a", { cls: "cmf-out", href: c.catalog_url, target: "_blank", rel: "noopener", text: c.catalog_url })])
          : p([el("span", { cls: "cmf-out-plain", text: c.catalog_url })])
      ].filter(Boolean));
    })));
    box.appendChild(p(["Choose a course to open it beside this list, then drop its outline, give a link to try, or paste the data. A college's name opens its own panel. Send the PDF to COBI in your Grok Bot chat."]));
  }
  function outlineBlock(M, N) {
    var box = el("div", { id: "cmf-outline-list", cls: "cmf-need-body cmf-land" });
    drawOutlines(box, M, N);
    return box.firstChild ? box : null;
  }
  /* Catalog Fixes: the colleges with no collected catalog, held by the Colleges and catalogs card. A college a person
     handed a catalog for leaves at once. */
  function catalogBlock(M, N) {
    var C = N.catalog.colleges;
    if (!C.length) return null;
    return el("div", { id: "cmf-catalog-list", cls: "cmf-need-body cmf-land" }, [p([plural(C.length, "college has", "colleges have") + " no collected catalog yet; each opens its own panel to hand one over:"]),
      el("ul", { cls: "cmf-need-list" }, C.map(function (c) {
        return el("li", { "data-catalog-college": c.slug }, [a(collegeTo(c.college, c.slug), c.college, "cmf-need-t")]);
      }))]);
  }
  function termWords(T) {
    if (!T.wanted.length) return "No term report waits on you: " + plural(T.handed, "term report", "term reports") + " handed over. Our reader names each one's term when it reads it.";
    return "Wanted, newest first: " + (T.wanted.length === 1 ? T.wanted[0] : T.wanted.slice(0, -1).join(", ") + " and " + T.wanted[T.wanted.length - 1]) + "."
      + (T.handed ? " " + plural(T.handed, "term report", "term reports") + " handed over so far; our reader names each one's term when it reads it." : "");
  }
  /* Term reports (cpl_memory q-term-report-sources-2026-11-20), held by the Courses data card: the set-aside for
     courses a college no longer offers compares term course files. A hand-over that names its term takes that term off
     the list; the counts carry no term today, so the wanted terms leave once as many term reports are handed over as
     are wanted (termsWanted). */
  function termBlock(M, N) {
    var H = HO(), kids = [p([termWords(N.term)], "cmf-term-wanted"), el("p", { cls: "cmf-standing", id: "cmf-term-standing" })];
    kids[0].id = "cmf-term-wanted";
    if (H) {
      var hold = el("div", { cls: "cmf-term-box" });
      var d = el("details", { cls: "cho-term", id: "cmf-term" }, [el("summary", { text: "Hand over a term report" }), hold]);
      d.addEventListener("toggle", function () {
        if (!d.open || hold.firstChild) return;
        hold.appendChild(H.box({ subject_kind: "dataset", dataset: "term_reports" }, { apiHeading: "h5", apis: [{ which: "term_report", dataset: "term_reports" }], onChange: function () { drawStanding(M); } }));
      });
      kids.push(d);
    }
    return el("div", { cls: "cmf-land", id: "cmf-need-terms" }, kids);
  }

  /* Rulings to find (Sam, S723, 2026-11-24). COBIx's figures named five Discipline in doubt cards as already ruled on;
     Sam: "I don't remember anything about those rulings...", then "maybe cobix can find them...". No ruling is on file
     (kb_curation holds only bot title stamps for them; kb/coci_curation.json no `ruling`). So the box asks rather than
     claims: one press opens a new tracker issue, already written, asking COBI to look for the rulings and carry any it
     finds; if none exists, the cards stay on the doubt list, open for a person. It shows while one of the five is still
     on kb/ccr_doubt.json (read live; unread, the five stand). */
  function owedNow(M) {
    var on = M.doubtIds;
    return ASKED.doubt.filter(function (id) { return !on || Object.keys(on).some(function (k) { return k.slice(-id.length - 1) === " " + id; }); });
  }
  function owedAsk(ids) {
    var list = ids.slice(0, -1).join(", ") + (ids.length > 1 ? " and " : "") + ids[ids.length - 1];
    var title = "Find the Discipline in doubt rulings on " + list;
    var body = "Filed from the CPL Commons, Jobs, Rulings to find.\n\n"
      + "The Commons once listed " + plural(ids.length, "common-course card", "common-course cards") + " (" + list + ") as already ruled on, from a COBIx figure. "
      + "No ruling on them is recalled (2026-11-24), and none is on file: kb_curation holds only automatic unified_title stamps for them, "
      + "and kb/coci_curation.json carries no `ruling`, which is what kb/_ccr_seed_recheck_dryrun.py --doubt reads to leave a card off "
      + "kb/ccr_doubt.json.\n\n"
      + "Look for the rulings (the Discipline in doubt panel's ccr_procedure_request rows, chat or sheet answers, receipts). For each one "
      + "found, carry it into the curation the job reads, with a rollback receipt, and rebuild kb/ccr_doubt.json. Say here which were "
      + "found and where; a card with none stays on the doubt list, open for a person to rule on.";
    return REPO + "new?title=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(body);
  }
  /* Jobs, drawn again from the model. The lists the cards hold redraw with their cards (redrawCards). */
  function redrawJobs(M) {
    var N = needsModel(M), opts = M._opts || {};
    var r = document.getElementById("cmf-jobs-box"); if (r) drawJobs(r, M, N, opts);
    drawMarks();
    return N;
  }
  /* What has been handed over so far, beside each college (the public counts: no person, file name or address). A
     finished item leaves Jobs and its card's list at once, and every count that names it moves (item 2; Sam,
     S723: "Make sure all numbers are dynamically updated when action is taken"). */
  function drawStanding(M) {
    var H = HO();
    if (!H) return;
    H.summary(true).then(function (rows) {
      if (Array.isArray(rows)) M.handed = rows;
      var N = redrawJobs(M);
      redrawCards(M, ["courses-data", "colleges"]);
      redrawBar(M);
      (N.outline ? N.outline.colleges : []).forEach(function (c) {
        var line = document.querySelector('.cmf-hunt li[data-hunt-college="' + c.slug + '"] .cmf-standing');
        if (!line) return;
        var said = H.standing(rows, { subject_kind: "college", college: c.college });
        line.textContent = said.length ? "Handed over: " + said.join("; ") + "." : "";
      });
      var t = document.getElementById("cmf-term-standing");
      if (t) { var ts = H.standing(rows, { subject_kind: "dataset", dataset: "term_reports" }); t.textContent = ts.length ? "Handed over: " + ts.join("; ") + "." : ""; }
    });
  }

  /* The Jobs sidebar: beside the cards, never over them (the page gives up the sidebar's width and takes it back on
     Close); it resizes from its inner edge (drag, or the arrow keys on the grip) and stops where VIEW_MIN of the page
     is left; its top row, Close included, stays at the top while the list scrolls inside one scroller. Below 900px it
     sits above the page in one column. Close lasts the visit; the width is kept (a width is no filter). */
  var JOBS_W = { key: "cplCommons.jobsW.v1", def: 480, min: 320, step: 40, viewMin: 360, closed: false };
  function jobsWidth() {
    try { var v = parseInt(window.localStorage.getItem(JOBS_W.key), 10); return v > 0 ? v : null; } catch (e) { return null; }
  }
  function keepJobsWidth(w) {
    try { if (w) window.localStorage.setItem(JOBS_W.key, String(w)); else window.localStorage.removeItem(JOBS_W.key); } catch (e) { /* storage blocked */ }
  }
  function jobsMax(page) {
    var w = page && page.getBoundingClientRect ? Math.round(page.getBoundingClientRect().width) : 0;
    return Math.max(JOBS_W.min, (w || window.innerWidth || 1280) - JOBS_W.viewMin);
  }
  function sizeJobs(page, w) {
    if (!page || !page.style) return;
    var g = page.querySelector(".cmf-jobs-grip");
    var v = w == null ? null : Math.max(JOBS_W.min, Math.min(jobsMax(page), Math.round(w)));
    if (v) page.style.setProperty("--cmf-jobs-w", v + "px"); else page.style.removeProperty("--cmf-jobs-w");
    if (g) { g.setAttribute("aria-valuemax", String(jobsMax(page))); g.setAttribute("aria-valuenow", String(v || JOBS_W.def)); }
    return v;
  }
  function jobsGrip(aside) {
    var g = el("span", { cls: "cmf-jobs-grip", id: "cmf-jobs-grip", role: "separator", tabindex: "0", "aria-orientation": "vertical",
      "aria-label": "Resize the Priority List sidebar", "aria-controls": "cmf-jobs", "aria-valuemin": String(JOBS_W.min), "aria-valuemax": "1280", "aria-valuenow": String(jobsWidth() || JOBS_W.def) });
    function page() { return aside.parentNode; }
    function now() { return jobsWidth() || Math.round(aside.getBoundingClientRect ? aside.getBoundingClientRect().width : 0) || JOBS_W.def; }
    function set(w) { keepJobsWidth(sizeJobs(page(), w)); }
    g.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") set(now() + JOBS_W.step);
      else if (e.key === "ArrowRight") set(now() - JOBS_W.step);
      else if (e.key === "Home") { keepJobsWidth(null); sizeJobs(page(), null); }
      else return;
      e.preventDefault(); e.stopPropagation();
    });
    g.addEventListener("pointerdown", function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      var startX = e.clientX, startW = now();
      try { g.setPointerCapture(e.pointerId); } catch (err) { /* an older engine */ }
      /* The grip sits on the sidebar's left edge, so a drag to the left widens it. */
      function move(ev) { if (ev.pointerId === e.pointerId) set(startW - (ev.clientX - startX)); }
      function up(ev) {
        if (ev && ev.pointerId !== undefined && ev.pointerId !== e.pointerId) return;
        document.removeEventListener("pointermove", move);
        ["pointerup", "pointercancel"].forEach(function (t) { document.removeEventListener(t, up); });
      }
      document.addEventListener("pointermove", move);
      ["pointerup", "pointercancel"].forEach(function (t) { document.addEventListener(t, up); });
    });
    return g;
  }
  function setJobsOpen(open, focus) {
    var page = document.querySelector(".cmf-page"), b = document.getElementById("cmf-jobs-open");
    JOBS_W.closed = !open;
    if (page) page.classList.toggle("cmf-jobs-off", !open);
    var s = document.getElementById("cmf-jobs");
    if (s) { if (open) s.removeAttribute("hidden"); else s.setAttribute("hidden", ""); }
    if (b) { if (open) b.setAttribute("hidden", ""); else b.removeAttribute("hidden"); }
    if (focus) { var t = open ? document.getElementById("cmf-jobs-h") : b; if (t && t.focus) t.focus(); }
  }
  function jobsSidebar(M, opts) {
    opts = opts || {};
    M._opts = opts;
    var N = needsModel(M);
    var note = typeof opts.marksNote === "function" ? opts.marksNote() : null;
    var box = el("div", { id: "cmf-jobs-box", cls: "cmf-jobs-box" });
    drawJobs(box, M, N, opts);
    var close = el("button", { type: "button", cls: "cmf-close-x cmf-jobs-close", id: "cmf-jobs-close", "aria-label": "Close", text: "×" });
    close.addEventListener("click", function () { setJobsOpen(false, true); });
    var all = el("button", { type: "button", cls: "cmn-word cmf-jobs-all", id: "cmf-jobs-all", text: anyOpen() ? "Collapse all" : "Expand all" });
    all.addEventListener("click", toggleAll);
    var aside = el("aside", { cls: "cmf-jobs", id: "cmf-jobs", "aria-labelledby": "cmf-jobs-h" });
    aside.appendChild(jobsGrip(aside));
    aside.appendChild(el("div", { cls: "cmf-jobs-col" }, [
      el("div", { cls: "cmf-jobs-head" }, [el("div", { cls: "cmf-jobs-top" }, [p([a("#commons", "CPL Commons"), " / Priority List"], "cmf-jobs-path"), all, close]),
        el("h2", { id: "cmf-jobs-h", cls: "cmf-jobs-h", tabindex: "-1", text: "Your priority list, in order" })]),
      el("div", { cls: "cmf-jobs-in", id: "cmf-jobs-in" }, [
        box, note, p([a("#commons/details/decisions", "Decision record")], "cmf-need-links")].filter(Boolean))]));
    aside.appendChild(el("nav", { cls: "cmf-jobs-rail", id: "cmf-jobs-rail", "aria-label": "Priority List, by number" }));
    if (JOBS_W.closed) aside.setAttribute("hidden", "");
    return aside;
  }

  /* A stamp in Pacific time, in words: "8:53 AM PT on November 19". */
  function stampWords(v) {
    var d = new Date(v || "");
    if (isNaN(d.getTime())) return "the last build";
    try {
      return d.toLocaleTimeString("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit" }) + " PT on "
        + d.toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", month: "long", day: "numeric" });
    } catch (e) { return d.toDateString(); }
  }

  /* ── the held titles, read live (#3566, design decision 5): the person saves land at once ──
     The review file (kb/exhibits_review.json, built nightly) lists the held titles; a held title is saved when
     kb_curation holds a non-empty unified_title_assignment under _UNCLASSIFIED::<raw title>, the save the Exhibits tab
     writes and reads back (exhibits.js reconcileReview). Read through the anon key the page already holds (CPL_SESSION),
     Range-paged (Rule 10 b), in chunks of 40 titles. Read-only. Any page that fails fails the read, and the status
     file's count stands with its time. A conflict card is a saved title by definition and is not counted here. */
  var LIVE = { url: "https://hvuwhnbuahrtptokpqfh.supabase.co/rest/v1/kb_curation", review: "kb/exhibits_review.json",
    field: "unified_title_assignment", prefix: "_UNCLASSIFIED::", conflict: "Conflict with the reference", page: 1000, chunk: 40 };
  function anonKey() {
    var S = window.CPL_SESSION, h = S && typeof S.authHeaders === "function" ? S.authHeaders() : null;
    return (h && h.apikey) || "";
  }
  function heldLive() {
    return readJson(LIVE.review).then(function (d) {
      var held = ((d && d.held) || []).filter(function (h) { return h && h.raw && h.step !== LIVE.conflict; });
      if (!held.length) return { held: 0, saved: [], open: 0, at: d && d.written_at };
      var key = anonKey();
      if (!key) throw new Error("COBI could not be reached from this page");
      var raws = held.map(function (h) { return h.raw; }), chunks = [];
      for (var i = 0; i < raws.length; i += LIVE.chunk) chunks.push(raws.slice(i, i + LIVE.chunk));
      function page(url, from, acc) {
        return fetch(url, { headers: { "apikey": key, "Range-Unit": "items", "Range": from + "-" + (from + LIVE.page - 1) } })
          .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
          .then(function (rows) { rows = rows || []; acc = acc.concat(rows); return rows.length < LIVE.page ? acc : page(url, from + LIVE.page, acc); });
      }
      return Promise.all(chunks.map(function (c) {
        var q = c.map(function (r) { var id = LIVE.prefix + r; return encodeURIComponent('"' + id.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"'); });
        return page(LIVE.url + "?select=course_id,field,value,reviewed_at&field=eq." + LIVE.field + "&course_id=in.(" + q.join(",") + ")&order=course_id.asc", 0, []);
      })).then(function (parts) {
        var by = {}, at = {};
        parts.forEach(function (rows) { rows.forEach(function (r) {
          var v = String(r.value || "").trim();
          if (r.field === LIVE.field && String(r.course_id || "").indexOf(LIVE.prefix) === 0 && v) {
            by[r.course_id.slice(LIVE.prefix.length)] = v; at[r.course_id.slice(LIVE.prefix.length)] = r.reviewed_at || "";
          }
        }); });
        /* Each save keeps its time, so the Exhibit titles card can tell a save the fold already carried (exhibitsNow). */
        var saved = raws.filter(function (r) { return by[r]; }).map(function (r) { return { raw: r, value: by[r], at: at[r] }; });
        return { held: held.length, saved: saved, open: held.length - saved.length, at: d.written_at, first: raws.filter(function (r) { return !by[r]; })[0] || null };
      });
    });
  }

  /* ── the doubt rulings, read live (step 4 of the anchor page, S730): a ruling saved in the Courses List takes its card
     off the in-doubt count at once ──
     kb/ccr_doubt.json lists the cards in doubt at the last build. The Courses List saves a ruling as a kb_curation row,
     field ccr_procedure_request under _CCR_PROCEDURE_REQUEST::<time>-<M-ID>, its value naming the card (mid) and the
     ruling; a card with a ruling other than "unsure" leaves its Discipline in doubt filter (coci_lookup.js ruledCard).
     The same test here: a card the file lists and a ruling names leaves the count, Jobs and Rulings to find. A
     card the build already took off the file is never subtracted twice, since only the file's cards count. Read-only,
     Range-paged (Rule 10 b), through the anon key the page already holds; a failed read keeps the file's count. */
  /* The doubt rulings are live rows, the ones a misfile ruling is (commons_jobs.js rules.jobs.doubt), laid over the file's cards. */
  function doubtLive(M) {
    if (!M.doubtFile) return Promise.resolve(null);
    var J = RULES.jobs.doubt;
    return foldRulingsLive(J, RULES.merge(J, [])).then(function (D) {
      var by = D.by, at = {};
      Object.keys(by).forEach(function (id) { at[id] = by[id].at; });
      var left = M.doubtFile.filter(function (id) { return !foldRuled(J, D, id); });
      var gone = M.doubtFile.filter(function (id) { return left.indexOf(id) < 0; });
      var last = gone.map(function (id) { return String(at[id] || "").slice(0, 10); }).sort().pop() || null;
      /* Each ruled card with its own date (COBIx, 2026-12-02: "2 more ruled Nov 10" was wrong for M1524, ruled Nov 9). */
      var each = gone.map(function (id) { return { id: id, date: String(at[id] || "").slice(0, 10) }; });
      /* What Sam did on each, for the job's bot prompt (Sam, 2026-12-02, 3:22 PM PT). */
      var acts = gone.map(function (id) {
        var v = by[id], what = v.ruling === "move" ? "ruled " + id + " to " + v.to : v.ruling === "crosslist" ? "kept " + id + " and also listed it as " + v.to
          : "kept " + id + " in " + (v.discipline_was || "its common subject");
        return { id: id, date: String(at[id] || "").slice(0, 10), what: what };
      });
      return { left: left, ruled: M.doubtFile.length - left.length, last: last, each: each, acts: acts };
    });
  }
  /* The doubt count's source while no live read has answered: the file, as of its build. */
  function doubtAsOf(M) {
    if (M.doubtRuled != null) return "";
    var built = M.doubtBuilt ? " built " + builtDay(M.doubtBuilt) : "";
    return " (as of the list" + built + ")";   /* the live read's answer redraws the row without it */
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
  /* The file's rulings, then the live ones on top; each answer redraws the Priority List. A failed live read keeps the file. */
  function foldlookLive(M) {
    return (FOLDLOOK.ready || Promise.resolve(null)).then(function (D) {
      if (!D) return null;
      M.foldlook = D; redrawJobs(M);
      return foldRulingsLive(FOLDLOOK, D).then(function (L) { FOLDLOOK.data = M.foldlook = L; M.foldlookLiveError = null; redrawJobs(M); return L; },
        function (e) { M.foldlookLiveError = String(e && e.message || e); redrawJobs(M); return D; });
    });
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
  function misfileLive(M) {
    return (MISFILE.ready || Promise.resolve(null)).then(function (D) {
      if (!D) return null;
      M.misfileRulings = D; redrawJobs(M);
      return foldRulingsLive(MISFILE, D).then(function (L) { MISFILE.data = M.misfileRulings = L; M.misfileLiveError = null; redrawJobs(M); return L; },
        function (e) { M.misfileLiveError = String(e && e.message || e); redrawJobs(M); return D; });
    });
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
  /* The file's rulings, then the live ones on top; each answer redraws the Priority List. A failed live read keeps the file. */
  function foldretireLive(M) {
    return (FOLDRETIRE.ready || Promise.resolve(null)).then(function (D) {
      if (!D) return null;
      M.foldretire = D; redrawJobs(M);
      return foldRulingsLive(FOLDRETIRE, D).then(function (L) { FOLDRETIRE.data = M.foldretire = L; M.foldretireLiveError = null; redrawJobs(M); return L; },
        function (e) { M.foldretireLiveError = String(e && e.message || e); redrawJobs(M); return D; });
    });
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
    return r.ruling === "retire" ? "retired " + mid : "kept " + mid + (w ? " (" + w.charAt(0).toLowerCase() + w.slice(1) + ")" : "");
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
  var RULED = { file: "kb/reference/rulings_waiting.json", url: LIVE.url, page: 1000, chunk: 40, list: null, at: null, error: "" };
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
  function ruledDay(s) {
    var d = new Date(String(s || "").slice(0, 10) + "T12:00:00Z");
    if (isNaN(d.getTime())) return String(s || "");
    return d.toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" });
  }
  function safeLink(h) {
    var C = window.CPL_COMMONS;
    if (C && typeof C.safeHref === "function") return C.safeHref(h);
    return typeof h === "string" && (/^#[A-Za-z0-9_.~\/-]+$/.test(h) || /^https:\/\//.test(h)) ? h : null;
  }
  /* The doubt job's tail: each card ruled since the file was built, with its own date ("2 more ruled: KINE M1524 Nov 9,
     KINE M1847 Nov 10"); the file's next build takes them off the list. */
  function doubtRuledTail(M) {
    var each = M.doubtEach || [];
    if (!each.length) return ruledTail(M.doubtRuled, [{ date: M.doubtLast, state: "applied" }]);
    return "acted on " + fmt(M.doubtRuled) + " more: " + each.map(function (e) { return e.id + (e.date ? " " + actDay(e.date) : ""); }).join(", ");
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
     of 2026-12-07, #4309 section 3): the long form the COBI is working on rows use, never M-D-YY; data-acted keeps the
     ISO date for tests and scripts. */
  function actDay(s) { return longDay(s); }
  /* "Dec 9, 2026": the date form the COBI is working on rows use (Clarity's review, 2026-12-07). */
  function longDay(s) {   /* MONTHS is the page's one month list, below */
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ""));
    return m && MONTHS[+m[2] - 1] ? MONTHS[+m[2] - 1] + " " + (+m[3]) + ", " + m[1] : String(s || "");
  }
  /* The marker on an item: "Sam acted on this Dec 1, 2026", linked to its source, then "waiting for COBI to apply" or what
     it replaces. Collapsed, it shows the latest action; "Earlier actions" opens the rest, each with its date. The page
     names the actor, Sam, for every reader; it holds no sign-in address to tell him from another. */
  function rulingMark(entries) {
    entries = (entries || []).slice().sort(function (x, y) { return String(y.date).localeCompare(String(x.date)); });
    var e = entries[0];
    if (!e) return null;
    var when = actDay(e.date), href = safeLink(e.source);   /* e.who is never rendered: no person is named */
    var span = document.createElement("span");
    span.className = "cmf-ruled csb-sub";
    span.setAttribute("data-ruled", e.state || "waiting");
    var lead = "Acted on this " + when;
    if (href) { var link = document.createElement("a"); link.href = href; link.textContent = lead; span.appendChild(link); }
    else span.appendChild(document.createTextNode(lead));
    var rest = "";
    if (e.replaces) rest = ": " + e.value + ". Replaces the " + actDay(e.replaces.date) + " " + (e.replaces.value || "") + " save" + (e.state === "applied" ? "" : ", waiting for COBI to apply") + ".";
    else rest = e.state === "applied" ? "." : ", waiting for COBI to apply.";
    span.appendChild(document.createTextNode(rest));
    if (entries.length > 1) {
      var more = document.createElement("details"), sum = document.createElement("summary"), ul = document.createElement("ul");
      more.className = "cmf-acted-more"; sum.textContent = "Earlier actions";
      entries.slice(1).forEach(function (x) {
        var li = document.createElement("li");
        li.textContent = actDay(x.date) + ": " + (x.words || x.value || "acted") + (x.state === "applied" ? "" : ", waiting for COBI to apply");
        ul.appendChild(li);
      });
      more.appendChild(sum); more.appendChild(ul); span.appendChild(more);
    }
    return span;
  }
  /* Sam's hunt-or-ask rulings on the colleges with no COR source found yet (job cor; the Courses spec of 2026-12-06):
     kb/reference/cor_source_rulings.json, then each kb_curation row with field cor_source_ruling and course_id
     COR:<slug>, read live and Range-paged (Rule 10 b) through the anon key the page holds. A college's latest ruling
     counts, so a live row with a later reviewed_at wins. A ruling marks a college on the job's metric and in jobActs;
     it never takes the college off the count, since the college still needs a source. A failed live read keeps the
     file's rulings. */
  var CORR = { file: "kb/reference/cor_source_rulings.json", url: LIVE.url, field: "cor_source_ruling", prefix: "COR:", page: 1000,
    kinds: { keep_hunting: true, sam_asks: true }, list: null, promise: null, live: null, at: null, error: "" };
  function corRulingsFile(d) {
    return ((d && d.rulings) || []).filter(function (e) { return e && (e.slug || e.college) && CORR.kinds[e.ruling]; })
      .map(function (e) { var x = copyOf(e); x.live_at = null; return x; });
  }
  function pacificDay(t) {
    var d = new Date(t);
    if (isNaN(d.getTime())) return String(t || "").slice(0, 10);
    try { return d.toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }); } catch (e) { return d.toISOString().slice(0, 10); }
  }
  /* The live rows as rulings: value is the bare ruling or { ruling, words, college }. */
  function corRulingsRows(rows) {
    var out = [];
    (rows || []).forEach(function (r) {
      if (!r || (r.field && r.field !== CORR.field) || String(r.course_id || "").indexOf(CORR.prefix) !== 0 || !r.reviewed_at) return;
      var v = r.value;
      if (typeof v === "string") { try { v = JSON.parse(v); } catch (e) { v = r.value; } }
      var ruling = v && typeof v === "object" ? v.ruling : v;
      if (!CORR.kinds[ruling]) return;
      var slug = String(r.course_id).slice(CORR.prefix.length), was = (CORR.list || []).filter(function (e) { return e.slug === slug; })[0];
      out.push({ college: (v && v.college) || (was && was.college) || slug, slug: slug, id: was ? was.id : null, ruling: ruling,
        date: pacificDay(r.reviewed_at), at: r.reviewed_at, live_at: r.reviewed_at, words: (v && typeof v === "object" && v.words) || "", source: "kb_curation" });
    });
    return out;
  }
  function corRulingsLive() {
    var key = anonKey();
    if (!key) return Promise.reject(new Error("COBI could not be reached from this page"));
    var url = CORR.url + "?select=course_id,field,value,reviewed_at&field=eq." + CORR.field + "&course_id=like." + encodeURIComponent(CORR.prefix) + "%25&order=course_id.asc";
    function page(from, acc) {
      return fetch(url, { headers: { "apikey": key, "Range-Unit": "items", "Range": from + "-" + (from + CORR.page - 1) } })
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function (rows) { rows = rows || []; acc = acc.concat(rows); return rows.length < CORR.page ? acc : page(from + CORR.page, acc); });
    }
    return page(0, []);
  }
  /* The file first (what the first draw needs), then the live read; a live ruling redraws the list. */
  function corRulingsLoad(onChange) {
    if (CORR.promise) return CORR.promise;
    CORR.promise = readJson(CORR.file).then(function (d) { CORR.list = corRulingsFile(d); },
      function (e) { CORR.error = String(e && e.message || e); CORR.list = []; }).then(function () {
      CORR.live = corRulingsLive().then(function (rows) {
        var add = corRulingsRows(rows);
        CORR.list = CORR.list.concat(add); CORR.at = new Date().toISOString();
        if (add.length && onChange) onChange();
        return CORR.list;
      }, function (e) { CORR.error = String(e && e.message || e); return CORR.list; });
      return CORR.list;
    });
    return CORR.promise;
  }
  /* Each college's latest ruling, keyed by slug (by name where a row has none). */
  function corLatest() {
    var by = {};
    (CORR.list || []).forEach(function (e) {
      var k = e.slug || "name:" + normName(e.college), t = Date.parse(e.live_at || e.at || e.date) || 0;
      if (!by[k] || t >= by[k].t) by[k] = { e: e, t: t };
    });
    return by;
  }
  /* The job's colleges by their ruling: hunt (COBI keeps hunting), ask (Sam asks) and wait (no ruling yet, by name, in
     the group's order). A ruling on a college outside the group (Butte, since #4141) counts nowhere here. */
  function corTally(colleges) {
    var by = corLatest(), out = { hunt: 0, ask: 0, wait: [], exp: [] };
    (colleges || []).forEach(function (c) {
      var r = by[c.slug] || by["name:" + normName(c.college)];
      if (exportAsk(c.college)) out.exp.push(c.college || c.slug);
      else if (r && r.e.ruling === "keep_hunting") out.hunt++;
      else if (r && r.e.ruling === "sam_asks") out.ask++;
      else out.wait.push(c.college || c.slug);
    });
    return out;
  }
  /* The cor job's acts: one per day and ruling, naming the college where one was ruled that day. */
  function corActs() {
    var groups = {}, order = [];
    (CORR.list || []).forEach(function (e) {
      var d = e.live_at ? pacificDay(e.live_at) : e.date, k = d + "|" + e.ruling;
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
     job (CORR) and, for the doubt job, the rulings read live. Each act names its date and what he did. */
  function jobActs(it) {
    var out = [];
    (RULED.list || []).forEach(function (e) { if (e.job === it.key) out.push({ date: e.live_at ? String(e.live_at).slice(0, 10) : e.date, what: actWhat(e) }); });
    if (it.key === "cor") corActs().forEach(function (a) { out.push(a); });
    if (it.key === "foldlook") foldlookActs().forEach(function (a) { out.push(a); });
    if (it.key === "misfile" && NOW.M) misfileActs(NOW.M).forEach(function (a) { out.push(a); });
    if (it.key === "doubt" && NOW.M) doubtActsAll(NOW.M).forEach(function (a) { out.push(a); });
    if (it.key === "nosubj") nosubjActs().forEach(function (a) { out.push(a); });
    if (it.key === "exhibit" && NOW.M) exhibitActs(NOW.M).forEach(function (a) { out.push(a); });
    if (it.key === "foldretire") foldretireActs().forEach(function (a) { out.push(a); });
    return out.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
  }
  /* The doubt job's acts: every ruling kb/ccr_doubt.json already filed (settled), then each one read live that the file
     does not hold yet. The file wins for a card both name, so a rebuild never takes a marker off. */
  function settledWhat(x) {
    return x.moved_to ? "ruled " + x.id + " to " + x.moved_to : x.kept ? "kept " + x.id + " in " + x.kept
      : x.merged_into ? "merged " + x.id + " into " + x.merged_into : "ruled on " + x.id;
  }
  function doubtActsAll(M) {
    var filed = {}, out = (M.doubtSettled || []).map(function (x) { filed[x.id] = true; return { id: x.id, date: String(x.at).slice(0, 10), what: settledWhat(x) }; });
    (M.doubtActs || []).forEach(function (a) { if (!a.id || !filed[a.id]) out.push(a); });
    return out;
  }
  /* The exhibit job's acts, each on its Pacific day: each held title a person saved, read live (heldLive), and each
     exhibit-title decision a person saved on the Exhibits tab, read live (titleActsLive). A held save leaves the held
     list once the nightly build files it, so the held read alone dropped every act the build had carried; the
     decisions read keeps them. One act per day and kind; a day of more than three names the count. */
  function exhibitActs(M) {
    var L = M.heldLive, out = [], seen = {};
    ((L && L.saved) || []).filter(function (x) { return x && x.at; }).forEach(function (x) {
      var d = pacificDay(x.at);
      seen[d + "|" + x.raw] = true;
      out.push({ date: d, what: "named “" + x.raw + "” as " + x.value });
    });
    var groups = {}, order = [];
    ((M.titleActs && M.titleActs.rows) || []).forEach(function (r) {
      var d = pacificDay(r.at);
      if (seen[d + "|" + r.raw]) return;
      var k = d + "|" + r.kind;
      if (!groups[k]) { groups[k] = { date: d, kind: r.kind, rows: [] }; order.push(k); }
      groups[k].rows.push(r);
    });
    order.forEach(function (k) {
      var g = groups[k], kept = g.kind === "kept";
      if (g.rows.length > 3) {
        out.push({ date: g.date, what: (kept ? "kept " : "renamed ") + plural(g.rows.length, "exhibit title", "exhibit titles") + (kept ? " under their reviewed titles" : "") });
        return;
      }
      out.push({ date: g.date, what: g.rows.map(function (r) {
        return kept ? "kept “" + r.raw + "” as " + r.value : "renamed “" + r.raw + "”, replacing " + r.value;
      }).join("; ") });
    });
    return out;
  }
  /* The exhibit-title decisions a person saves on the Exhibits tab (exhibits.js FIELD_KEPT and FIELD_SUPERSEDES):
     title_sweep_kept (the proposal declined, the title kept) and unified_title_supersedes (the title a save replaces),
     each under _UNCLASSIFIED::<raw title>. Only a person writes these two fields; the CER procedures' own assignments
     (unified_title_assignment) are a bot's as often as a person's, and the anon key cannot tell them apart, so they
     are not read here. Read-only, Range-paged (Rule 10 b), through the anon key the page holds. */
  var TITLE_ACTS = { url: LIVE.url, fields: ["title_sweep_kept", "unified_title_supersedes"], prefix: LIVE.prefix, page: 1000 };
  function titleActsLive() {
    var key = anonKey();
    if (!key) return Promise.reject(new Error("COBI could not be reached from this page"));
    var url = TITLE_ACTS.url + "?select=course_id,field,value,reviewed_at&field=in.(" + TITLE_ACTS.fields.join(",") + ")&course_id=like."
      + encodeURIComponent(TITLE_ACTS.prefix) + "%25&order=reviewed_at.desc";
    function page(from, acc) {
      return fetch(url, { headers: { "apikey": key, "Range-Unit": "items", "Range": from + "-" + (from + TITLE_ACTS.page - 1) } })
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function (rows) { rows = rows || []; acc = acc.concat(rows); return rows.length < TITLE_ACTS.page ? acc : page(from + TITLE_ACTS.page, acc); });
    }
    return page(0, []).then(function (rows) {
      return { rows: rows.filter(function (r) {
        return r && r.reviewed_at && TITLE_ACTS.fields.indexOf(r.field) >= 0 && String(r.course_id || "").indexOf(TITLE_ACTS.prefix) === 0 && String(r.value || "").trim();
      }).map(function (r) {
        return { raw: String(r.course_id).slice(TITLE_ACTS.prefix.length), value: String(r.value).trim(), at: r.reviewed_at,
          kind: r.field === "title_sweep_kept" ? "kept" : "renamed" };
      }) };
    });
  }
  /* A Priority List row's acts (Sam, 2026-12-16): the job's own, newest first, and none older than the job's current
     state. An act is keyed to one job (its entry's job, or the one source jobActs reads for that key), so no act shows
     on two rows. it.since is the day the job's current state began, where the job's data carries one (the remint: the
     day its list was last pinned); an act dated before it describes an earlier state and is dropped. */
  function rowActs(it) {
    var since = it && it.since ? String(it.since).slice(0, 10) : "";
    return jobActs(it).filter(function (a) { return !since || String(a.date || "").slice(0, 10) >= since; });
  }
  /* A card's acts: every act on a job that belongs to the card, whether or not that job is on the list now (the held
     job left the list once only shell titles remained, and the statewide Replace was never a job). */
  function cardActs(k) {
    var out = [];
    [JOB_CARD, ACT_CARD].forEach(function (map) {
      Object.keys(map).forEach(function (j) { if (map[j] === k) jobActs({ key: j }).forEach(function (a) { out.push(a); }); });
    });
    return out.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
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
      RULED.list = rulingsFile(d);
      RULED.live = rulingsLive(RULED.list).then(function (list) { RULED.list = list; RULED.at = new Date().toISOString(); if (onChange) onChange(); return list; },
        function (e) { RULED.error = String(e && e.message || e); return RULED.list; });
      return RULED.list;
    }, function (e) { RULED.error = String(e && e.message || e); RULED.list = []; RULED.live = Promise.resolve([]); return []; });
    return RULED.promise;
  }
  /* The live read answered: the held line counts again from the file with each entry's state, then the Subjects
     module's live figures (which read the same entries) redraw the card and the list. */
  function rulingsMoved() {
    var M = NOW.M;
    if (!M) return;
    if (M._heldFile) M.heldCodes = heldSplit(M._heldFile);
    redrawJobs(M);
    if (window.CPL_COMMONS_SUBJECTS && window.CPL_COMMONS_SUBJECTS.liveFigures) subjectsLive(M).then(null, function () { return null; });
  }
  function rulingsNow() {
    var by = {};
    (RULED.list || []).forEach(function (e) { (by[e.job] = by[e.job] || []).push({ item: e.item_key, at: e.live_at || e.date, source: e.source, state: e.state }); });
    return by;
  }
  window.CPL_COMMONS_RULINGS = { load: rulingsLoad, list: function () { return RULED.list || []; }, at: rulingsAt, heldRuled: heldRuled,
    mark: rulingMark, tail: ruledTail, now: rulingsNow, day: ruledDay, actDay: actDay, apply: rulingsApply, RULED: RULED };

  /* ── The cards answer their own edits (S719; Sam, 2026-11-23: "when I make edits or decisions, they are immediately
     reflected in the numbers (going in the right direction) shown in the links. Then I will want to apply the same
     process and principles to the other commons cards") ──
     The Subjects card's rule (d-subjects-figures-live-s715) on every card that has a save to read: a figure is the
     committed count plus the live saves the build has not carried, judged by the test its own list applies, and the
     card draws again in place (redrawCards) when a read answers. Every read here is read-only and Range-paged.
       Exhibit titles: a held title a person saved leaves the held count (heldLive, the Exhibits Review queue's own
         test) and carries a person's review stamp. The nightly fold writes that stamp, so a save made before the fold's
         last report (the exhibit row's fold_at) may be counted already and is never added a second time.
       Courses data: the outlines a person must find drop each course handed over (CPL_HANDOVER.summary, needsModel),
         as the Jobs list's list and College Data Collection's to-do do.
       Credit Recommendations: a wording a curator's decision names is settled (crLive), the CR tab's own test over its
         decisions table, read for a signed-in reviewer once the table holds a decision newer than the last receipt.
     Left to the nightly build, each card's method saying so (LIVE_WORDS): the program records; the Courses and M-IDs
     card, whose scores the automatic check writes nightly and whose Assign lists a course at the next build; and the
     College Data Collection states, which change when a session loads what a person handed over. */
  var LIVE_WORDS = {
    exhibit: "A title a person names on the Exhibits tab counts as reviewed at once, with a person’s stamp, while it waits for the nightly build to add it to the reference.",
    coursesData: "A course handed over leaves the count of outlines a person must find at once, as it leaves Jobs.",
    cr: "Signed in, a wording a curator’s decision names on the Credit Recommendations tab counts as settled at once; signed out, the count is the last receipt’s.",
    programs: "These counts come from the program records, which refresh nightly: a hand-over or a save shows here after the next build.",
    courses: "The automatic check scores the cards nightly, and an Assign in the Courses List lists its course under the common course at the next daily build, so these counts move then. A ruling on a card in doubt, saved in the Courses List, takes that card off the in-doubt count and Jobs at once.",
    cdc: "A hand-over takes its item off Jobs at once; a college’s state here changes when a session loads what was handed over, at the next build."
  };
  function copyOf(o) { var x = {}; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) x[k] = o[k]; return x; }
  /* ── Sam's subject rulings on credentials with no common subject (the nosubj job; Exhibits' spec of 2026-12-06) ──
     kb/reference/nosubj_subject_rulings.json holds each ruling (assign a subject, or accept an Exhibits guess), one per
     credential title; kb/exhibit_subject_out/worklist.json lists the credentials the count n holds. A ruling alone never
     drops n: a ruled credential still on the worklist moves from "await your ruling" to "you assigned a subject" or "you
     accepted an Exhibits guess". A loaded subject clears it: a kb_curation subj_override under
     _CREDENTIAL_REVIEW::<title>, newer than the worklist's build, read live (Range-paged, chunks of 40 titles, through the
     anon key the page holds). A failed live read keeps the files' figures. Read-only. */
  var NOSUBJ = { rulings: "kb/reference/nosubj_subject_rulings.json", worklist: "kb/exhibit_subject_out/worklist.json",
    url: "https://hvuwhnbuahrtptokpqfh.supabase.co/rest/v1/kb_curation", field: "subj_override", prefix: "_CREDENTIAL_REVIEW::",
    page: 1000, chunk: 40, data: null };
  function nosubjOf(R, W) {
    var rulings = ((R && R.rulings) || []).filter(function (r) { return r && r.title && (r.ruling === "assign_subject" || r.ruling === "accept_exhibits_guess"); });
    var by = {};
    rulings.forEach(function (r) { var o = by[r.title]; if (!o || String(r.at || r.date) >= String(o.at || o.date)) by[r.title] = r; });
    var titles = W && Array.isArray(W.items) ? W.items.map(function (x) { return x && x.title; }).filter(Boolean) : null;
    return { by: by, rulings: rulings, titles: titles, builtAt: (W && W.written_at) || null, loaded: [] };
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
      return J.rounds.codes.figures(F);
    }, function () { return null; });
  }
  /* The worklist titles whose subject is now on file: a non-empty subj_override saved after the worklist was built. */
  function nosubjLive(D) {
    if (!D || !D.titles || !D.titles.length) return Promise.resolve(D);
    var key = anonKey();
    if (!key) return Promise.reject(new Error("COBI could not be reached from this page"));
    var chunks = [];
    for (var i = 0; i < D.titles.length; i += NOSUBJ.chunk) chunks.push(D.titles.slice(i, i + NOSUBJ.chunk));
    function page(url, from, acc) {
      return fetch(url, { headers: { "apikey": key, "Range-Unit": "items", "Range": from + "-" + (from + NOSUBJ.page - 1) } })
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function (rows) { rows = rows || []; acc = acc.concat(rows); return rows.length < NOSUBJ.page ? acc : page(url, from + NOSUBJ.page, acc); });
    }
    return Promise.all(chunks.map(function (c) {
      var q = c.map(function (t) { var id = NOSUBJ.prefix + t; return encodeURIComponent('"' + id.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"'); });
      return page(NOSUBJ.url + "?select=course_id,field,value,reviewed_at&field=eq." + NOSUBJ.field + "&course_id=in.(" + q.join(",") + ")&order=course_id.asc", 0, []);
    })).then(function (parts) { return nosubjApply(D, [].concat.apply([], parts)); });
  }
  function nosubjApply(D, rows) {
    var built = Date.parse(D.builtAt || "") || 0, on = {};
    (rows || []).forEach(function (r) {
      var id = String(r && r.course_id || ""), v = String(r && r.value || "").trim(), t = Date.parse(r && r.reviewed_at || "");
      if (r.field !== NOSUBJ.field || id.indexOf(NOSUBJ.prefix) !== 0 || !v) return;
      if (built && !(t > built)) return;   /* a save the worklist build already saw is not a new load */
      on[id.slice(NOSUBJ.prefix.length)] = true;
    });
    D.loaded = (D.titles || []).filter(function (t) { return on[t]; });
    return D;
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
    var gone = {}; (D.loaded || []).forEach(function (t) { gone[t] = true; });
    var n = Math.max(0, base - (D.loaded || []).length), left = (D.titles || []).filter(function (t) { return !gone[t]; });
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
  /* The Exhibit titles card's figures with the live held read on top. held is the titles still held (the status file's
     count until the read answers); fresh is the saves since the fold's last report, each one a person's stamp. */
  function exhibitsNow(M) {
    var E = copyOf(M.exhibits), L = M.heldLive;
    E.held = L ? L.open : (M.held && M.held.n) || 0;
    if (M.nosubj && M.nosubj.loaded && M.nosubj.loaded.length && E.noSubject != null) E.noSubject = Math.max(0, E.noSubject - M.nosubj.loaded.length);   /* a loaded subject leaves the card's count too */
    E.fresh = 0;
    if (L && L.saved && L.saved.length && E.stamped != null) {
      var fold = Date.parse(E.foldAt || "") || 0;
      E.fresh = L.saved.filter(function (x) { var t = Date.parse(x && x.at || ""); return !isNaN(t) && t > fold; }).length;
      E.stamped += E.fresh;
    }
    return E;
  }
  /* The Credit Recommendations card's figures with the live decisions on top (crLive), once they read. */
  function crNow(M) {
    var R = copyOf(M.cr), F = M.crLive;
    /* The live read counts wordings, not rows: the build's settled-row count no longer matches them, so it reads TBA. */
    if (F && F.fresh) { R.settled = F.settled; R.wordings = F.wordings; R.rule = F.rule; R.curator = F.curator; R.fresh = F.fresh; R.settledRows = null; }
    return R;
  }
  var CRL = { url: "https://hvuwhnbuahrtptokpqfh.supabase.co/rest/v1/cr_reference_decisions", worklist: "kb/cr_reference_worklist.json",
    page: 1000, settles: { confirmed: true, not_a_topic: true } };
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  /* What the build carried: until a copy of the live table is committed, the decisions through the last receipt's day
     ("Nov 19, 2026", the row's decisions_through); once one is, the decisions as of the build. */
  function crCarried(M) {
    var R = M.cr, built = Date.parse(M.commonsAt || "") || 0;
    var m = /^([A-Z][a-z]{2}) (\d{1,2}), (\d{4})$/.exec(String(R.through || "")), mo = m ? MONTHS.indexOf(m[1]) : -1;
    return R.liveRows > 0 || mo < 0 ? built : Date.UTC(+m[3], mo, +m[2] + 1);
  }
  function listOf(v) {
    if (Array.isArray(v)) return v;
    if (typeof v === "string") { try { var x = JSON.parse(v); return Array.isArray(x) ? x : []; } catch (e) { return []; } }
    return [];
  }
  /* kb/_build_commons_status.py row_cr()'s count over the live table: a wording is settled when a rung 1 to 4 rule
     places it (its group acts automatically) or a confirmed or not-a-topic decision names it and does not exclude it. */
  function crFigures(W, D) {
    var of = Object.create(null), rule = Object.create(null), named = Object.create(null), by = Object.create(null);
    ((W && W.groups) || []).forEach(function (g) {
      (g.members || []).forEach(function (m) { if (!m || m.rec == null) return; of[m.rec] = true; if (g.acts_automatically) rule[m.rec] = true; });
    });
    (D || []).forEach(function (r) { if (r && r.group_key) by[r.group_key] = r; });
    Object.keys(by).forEach(function (k) {
      var d = by[k], out = Object.create(null);
      if (!CRL.settles[d.decision]) return;
      listOf(d.excluded).forEach(function (w) { out[w] = true; });
      listOf(d.members).forEach(function (w) { if (!out[w] && of[w]) named[w] = true; });
    });
    var F = { settled: 0, wordings: 0, rule: 0, curator: 0 };
    Object.keys(of).forEach(function (w) {
      F.wordings++;
      if (rule[w]) F.rule++;
      if (rule[w] || named[w]) F.settled++;
      if (named[w] && !rule[w]) F.curator++;
    });
    return F;
  }
  /* The decisions table answers a signed-in reviewer (the CR tab reads it the same way). With no decision newer than
     what the build carried, the committed count stands and the worklist is not read; otherwise the count is taken
     again over the whole table, so a decision counts once however it reached the build. */
  function crLive(M) {
    var S = window.CPL_SESSION, s = S && typeof S.get === "function" ? S.get() : null;
    if (!s || !s.access_token || typeof S.authHeaders !== "function" || (typeof S.isFresh === "function" && !S.isFresh(s))) return Promise.resolve(null);
    var rows = [];
    function page(from) {
      return fetch(CRL.url + "?select=group_key,decision,members,excluded,updated_at&order=group_key.asc",
        { headers: S.authHeaders({ "Range-Unit": "items", Range: from + "-" + (from + CRL.page - 1) }) })
        .then(function (r) { if (!r.ok) throw new Error("the decisions table answered " + r.status); return r.json(); })
        .then(function (arr) { arr = Array.isArray(arr) ? arr : []; rows = rows.concat(arr); return arr.length === CRL.page ? page(from + CRL.page) : rows; });
    }
    var at = crCarried(M);
    return page(0).then(function (D) {
      var fresh = D.filter(function (r) { var t = Date.parse(r && r.updated_at || ""); return !isNaN(t) && t > at; }).length;
      if (!fresh) return { fresh: 0 };
      /* The worklist is committed and changes only with a deploy: read once a page load. */
      var W = CRL.W || (CRL.W = readJson(CRL.worklist).then(null, function (e) { CRL.W = null; throw e; }));
      return W.then(function (w) { var F = crFigures(w, D); F.fresh = fresh; return F; });
    });
  }
  /* The cards named, drawn again from the model; each takes its old one's place (render's M._swap) only when a figure
     or a word changed. */
  function redrawCards(M, keys) {
    if (!M || typeof M._swap !== "function") return [];
    var C = cards(M), done = [];
    C.collect.concat(C.curate, C.connect).forEach(function (c) { if (keys.indexOf(c.getAttribute("data-key")) >= 0 && M._swap(c)) done.push(c.getAttribute("data-key")); });
    if (done.length) drawMarks();
    return done;
  }

  /* One card: title, pill, headline (its number stays when folded), meter, body (clamped to six lines), "...(more)"
     (which un-clamps the body and opens the notes under it) and the reserved link row. Every card has an id, so a
     Jobs link can jump to it (item 1). */
  /* ── The Subjects card (Sam's mock of 2026-11-23, artboards Main and Colleges): the share of courses under a common
     code at 90 or better, then four checks under Collect, Curate and Connect, each with a "Where to act" line. Sam's
     ruling r-confidence-not-person-settled-sam-2026-11-23 sets the measure: a call is settled at 90 or better, whether
     the data took it there or a person's confirm did; r-confidence-0-100-in-all-commons-procedures-sam-2026-11-25 counts
     it in 0-100 bands keyed by threshold, never level words. The bands come from commons_subjects.js's levels(). Every figure is drawn first from the status files, then again
     from commons_subjects.js's own figures with the live saves on top (subjectsLive), so the card answers an edit at
     once and never disagrees with the Subjects tab ("when I make edits or decisions, they are immediately reflected
     in the numbers"). ── */
  var BANDS_DEFAULT = [["90", "90 to 100"], ["75", "75 to 89"], ["50", "50 to 74"], ["0", "under 50"]];
  function bandsOf(L) { return (L && L.bands) || BANDS_DEFAULT; }
  function share(n, of) { return of ? Math.round(n / of * 100) : 0; }
  function stage(name) { return el("h4", { cls: "cmf-stage", text: name }); }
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
    var kids = [el("span", { cls: "cmf-act-l", text: "Where to act:" })];
    /* A link to a job's own view reads the job's name (JOB_NAMES), so the card, the Jobs list and the view agree. */
    links.forEach(function (l) { kids.push(" "); kids.push(a(l[1], jobName(l[1], l[0]))); });
    return el("p", { cls: "cmf-act" }, kids);
  }
  /* A card of checks (Sam's mock of 2026-11-23, the Subjects card's design carried to every card but the Plan): the
     headline (a status summary: since S756 a card holds no list of what to do; the Jobs sidebar holds that), the short list (Why, Finished when, Settled where the card reads a measured score,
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
  /* The Courses and M-IDs rescore (the rulings of December 15 and 16, 2026): curation already done counts toward a
     card's score. A person's ruling or confirm counts in full; a value an automatic check confirmed, with its receipt
     on file, counts at the partial-credit setting (75 of 100 unless the setting says otherwise); a match that rests on
     the subject codes filed together in one minute counts at that same partial credit. Every figure is the auditor's
     own count with and without the receipts (kb/row_audit/latest.json stats.receipt_credit, through
     kb/status/commons.json); an audit written before the rescore carries none, and the card then says nothing. */
  function rescoreOf(rc) {
    if (!rc || !rc.with || !rc.without || typeof rc.with.at_85 !== "number" || typeof rc.without.at_85 !== "number") return null;
    var c = rc.credited || {}, day = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(rc.bulk_confirm_minute || ""));
    return { now85: rc.with.at_85, was85: rc.without.at_85, now90: rc.with.at_90, was90: rc.without.at_90,
      nowRepair: rc.with.needs_repair, wasRepair: rc.without.needs_repair, up: rc.cards_up, down: rc.cards_down,
      weight: typeof rc.ai_checked_weight === "number" ? Math.round(rc.ai_checked_weight * 100) : null,
      person: c.person || 0, checked: c.ai_checked || 0, bulk: c.bulk_confirm || 0,
      bulkDay: day ? monthDay(Date.UTC(+day[1], +day[2] - 1, +day[3]) / 86400000) : "" };
  }
  function rescoreHeadline(R) { return R && R.now85 !== R.was85 ? ", " + (R.now85 > R.was85 ? "up" : "down") + " from " + fmt(R.was85) + " now that curation already done counts" : ""; }
  function rescoreLines(R) {
    if (!R) return [];
    var partial = R.checked + R.bulk, at = R.weight == null ? "partial credit" : R.weight + " of 100";
    return [
      p(["Curation already done counts toward a card’s score. A person’s ruling or confirm counts in full, on " + fmt(R.person) + (R.person === 1 ? " card. " : " cards. ")
        + "A value an automatic check confirmed, with its receipt on file, counts at " + at + ", on " + fmt(partial) + (partial === 1 ? " card" : " cards")
        + (R.bulk ? "; " + fmt(R.bulk) + " of those rest on the subject codes filed together" + (R.bulkDay ? " on " + R.bulkDay : "") + ", which count at that same " + at : "") + "."], "cmf-check-line cmf-rescore"),
      p(["With that credit, cards at 85 or better went from " + fmt(R.was85) + " to " + fmt(R.now85)
        + (R.now90 != null && R.was90 != null ? ", cards at 90 or better from " + fmt(R.was90) + " to " + fmt(R.now90) : "")
        + (R.nowRepair != null && R.wasRepair != null ? ", and cards that need repair from " + fmt(R.wasRepair) + " to " + fmt(R.nowRepair) : "") + ". "
        + (R.up != null ? fmt(R.up) + (R.up === 1 ? " card scores" : " cards score") + " higher and " + (R.down ? fmt(R.down) + (R.down === 1 ? " scores" : " score") + " lower." : "none scores lower.") : "")], "cmf-check-line cmf-rescore")];
  }
  function checksCard(o) {
    return card({ key: o.key, id: o.id, title: o.title, list: o.list, cls: "cmf-checks", pill: o.pill, pillCls: o.pillCls, big: o.big, rest: o.rest, sub: o.sub,
      after: o.after, body: checksBody(o.key, o), method: o.method, links: o.links });
  }
  function figOf(n, rest) { return n == null ? ["TBA"] : [el("strong", { text: fmt(n) }), rest || ""]; }
  function share100(n, of) { return of ? n / of * 100 : 0; }
  function meterOf(n, of, what) { return n == null || !of ? null : meter(share100(n, of), fmt(n) + " of " + fmt(of) + " " + what + ", " + Math.round(share100(n, of)) + " percent"); }
  function ul(items) { return el("ul", { cls: "cmf-list" }, items.filter(Boolean).map(function (i) { return el("li", null, typeof i === "string" ? [i] : i); })); }
  function lead(word, rest) { return [el("strong", { text: word + " " }), rest]; }
  function stack(L) {
    var T = L.totalPairs || 0;
    var B = bandsOf(L);
    return el("div", { cls: "cmf-stack", role: "img", "aria-label": "Of " + fmt(T) + " college-and-code pairs, by confidence from 0 to 100: " + B.map(function (b) { return fmt(L.pairs[b[0]]) + " at " + b[1]; }).join(", ") },
      B.slice(0, 3).map(function (b, i) { return el("i", { cls: "cmf-stack-" + i, style: "width:" + (T ? (L.pairs[b[0]] / T * 100) : 0).toFixed(1) + "%" }); }));
  }
  function subjTitleKids(LT) {
    return LT ? [a("#commons/subjects", fmt(LT.named) + " local titles"), " at ", a("#commons/subjects", fmt(LT.collegesNamed) + " of " + fmt(LT.colleges) + " colleges"),
      " with a catalog on file. Owner: the Courses bot takes each title from the catalog’s subject heading. For each of the ",
      a("#commons/subjects/disagree", fmt(LT.untitled) + " titles to check"),
      " (" + fmt(LT.notInCatalog) + " not in catalog, " + fmt(LT.notRead) + " not read yet, " + fmt(LT.blocked) + " blocked), COBI recommends a title, and a person’s save confirms it."]
      : ["Local subject titles: TBA."];
  }
  function subjHeldKids(HC) {
    if (HC && HC.decidable != null) return [a("#commons/subjects/held", JOB_NAMES["#commons/subjects/held"]), ": " + fmt(HC.held) + " held courses sit under " + fmt(HC.codes) + " local subject codes. "
      + "A common subject code decision releases " + fmt(HC.decidable) + " of them, under " + fmt(HC.decidableCodes) + (HC.decidableCodes === 1 ? " code. " : " codes. ")
      + (HC.shell ? "The other " + fmt(HC.shell) + " carry practicum, seminar, apprenticeship and like titles, which stay held whatever code a college has; their release waits on a mint rule for those titles. " : "")
      + (HC.released ? fmt(HC.released) + " more are released by decisions saved since the build." : "")];
    return HC ? [a("#commons/subjects/held", JOB_NAMES["#commons/subjects/held"]), ": " + fmt(HC.held) + " held courses wait on " + fmt(HC.codes) + " local subject codes with no common subject code. "
      + (HC.released ? fmt(HC.released) + " more are released by decisions saved since the build. " : "")
      + "A common subject code saved at a college releases its held courses with ordinary titles; a shell title stays held."]
      : ["The courses the M-ID mint holds for want of a common subject code: TBA."];
  }
  function subjectsParts(M) {
    var S = M.subjects, LT = M.localTitles, HC = M.heldCodes, L = M.subjLevels, SW = M.subjStatewide || {}, R = M.readiness, P = M.platforms || {};
    var sOf = !!S && S.of != null, all = SW.colleges || M.allColleges || null;
    var big = L ? fmt(L.courses["90"]) + " of " + fmt(L.totalCourses) : M.subjLevelsError ? "TBA" : "…";
    var rest = [L ? " courses under a local code whose common code scores 90 or better (" + share(L.courses["90"], L.totalCourses) + "%)"
      : M.subjLevelsError ? " courses under a local code whose common code scores 90 or better" : " Reading the confidence scores…"];
    /* The subline names the next job, with what Sam already ruled (PR C1). */
    var dk = HC ? (HC.decidableCodes != null ? HC.decidableCodes : HC.codes) : null;
    var sub = HC ? [JOB_NAMES["#commons/subjects/held"], "#commons/subjects/held", ": " + plural(dk, "code needs", "codes need") + " you" + (HC.ruledCodes ? "; " + ruledTail(HC.ruledCodes, HC.ruledEntries).replace(/^(\S+) more /, "$1 ") : "")]
      : ["Subjects, every college", "#commons/subjects"];
    var body = [
      ul([lead("Why:", "every M-ID starts with a common subject code (ELEC M9012), and each college’s local code (Cerritos AED) must point to the right one."),
        lead("Finished when:", "every college’s local codes carry the college’s own title and a common code that scores 90 or better."),
        lead("Settled:", "90 or better on the 0-100 confidence bar, from the data or from a person’s confirm."),
        SW.codes ? lead("Scale:", fmt(SW.colleges) + " colleges, " + fmt(SW.codes) + " local codes, " + fmt(SW.pairs) + " college-and-code pairs, " + fmt(SW.courses) + " active and approved COCI courses.") : null])].concat(stageFold("subj", "Collect", [checkBox("subj", 1, [
      checkHead(1, "Each college’s own subject titles", LT && all ? [el("strong", { text: fmt(LT.collegesNamed) }), " of " + fmt(all) + " colleges"] : ["TBA"]),
      LT && all ? meter(share(LT.collegesNamed, all), fmt(LT.collegesNamed) + " of " + fmt(all) + " colleges, " + share(LT.collegesNamed, all) + " percent") : null,
      el("p", { id: "cmf-subj-titles" }, subjTitleKids(LT)),
      el("p", { cls: "cmf-sub", text: "The ways to look, tried in this order:" }),
      ul(["The catalog’s course descriptions: read at " + (LT ? fmt(LT.collegesNamed) : "TBA") + " colleges.",
        "The catalog system’s public data (CurriQunet " + fmt(P.curriqunet || 0) + ", eLumen " + fmt(P.elumen || 0) + "): the first probes are read; the filer is next.",
        LT && all ? "The class schedule, HTML or PDF: to try at " + fmt(all - LT.collegesNamed) + "." : null,
        "A department list: read at Cerritos.",
        "A person’s hand-over, where a site blocks our reader.",
        "COCI and the MIS reports carry no subject names.",
        "Who: the nightly data collection."]),
      act([["The colleges and their titles", "#commons/subjects"], ["Titles to check", "#commons/subjects/disagree"], ["Hand over a file or link", "#collect"]])])]), stageFold("subj", "Curate", [checkBox("subj", 2, [
      checkHead(2, "A common code at 90 or better for every local code", L ? [el("strong", { text: fmt(L.pairs["90"]) }), " of " + fmt(L.totalPairs) + " pairs"] : ["TBA"]),
      L ? stack(L) : null,
      L ? el("p", { cls: "cmf-sub", id: "cmf-subj-levels", text: bandsOf(L).map(function (b) { return b[1] + ": " + fmt(L.pairs[b[0]]); }).join(" · ") }) : null,
      ul([L ? "Next: COBI raises the " + fmt(L.codes["0"]) + " codes under 50 with their titles and a web search." : null,
        sOf ? [S.settled === S.of ? "Done: all " : "", a("#commons/lists/subjects", fmt(S.settled) + " of " + fmt(S.of) + " disciplines settled"),
          " in the Common Subjects Reference" + (S.settled === S.of ? ", each with its common code." : ". Owner: a curator.")] : "Disciplines with a settled common code: TBA."]),
      act([["Every local code, statewide", "#commons/subjects/statewide"], ["Noncredit subject titles", "#commons/subjects/noncredit"], ["The MQ disciplines", "#commons/subjects/mq"]])])]), stageFold("subj", "Connect", [checkBox("subj", 3, [
      checkHead(3, "No course held for want of a code", HC ? [el("strong", { text: fmt(HC.held) }), " held"] : ["TBA"]),
      el("p", { id: "cmf-subj-held" }, subjHeldKids(HC)),
      ul(["Next: the mint takes calls at 90 or better, so a course under such a code is placed."]),
      act([[JOB_NAMES["#commons/subjects/held"], "#commons/subjects/held"]])]), checkBox("subj", 4, [
      checkHead(4, "Re-mint scopes ready", R ? [el("strong", { text: fmt(R.ready) }), " of " + fmt(R.mids) + " M-IDs (" + R.code + ")"] : ["TBA"]),
      R ? meter(share(R.ready, R.mids), fmt(R.ready) + " of " + fmt(R.mids) + " M-IDs ready, " + share(R.ready, R.mids) + " percent") : null,
      R ? ul(["Members still held: " + Object.keys(R.member_status || {}).filter(function (k) { return k !== "settled" && R.member_status[k]; })
          .map(function (k) { return fmt(R.member_status[k]) + " " + k; }).join(", ") + ".",
        "Next: the twelve ruled " + R.code + " titles, then one re-mint."]) : null,
      act(R && R.slug ? [[R.college.replace(/ College$/, "") + " " + R.code, "#commons/subjects/" + R.slug + "/" + R.code]] : [["The subjects list", "#commons/subjects"]])])]));
    return { big: big, rest: rest, sub: sub, body: body.filter(Boolean) };
  }
  /* The re-mint scope the readiness gate measures (kb/_mid_readiness.py), with the slug its college's view opens at. */
  function subjReadiness(R, LS) {
    var keys = Object.keys((R && R.scopes) || {}).sort();
    var x = keys.length ? R.scopes[keys[0]] : null;
    if (!x || x.mids == null) return null;
    var slug = "";
    ((LS && LS.colleges) || []).forEach(function (c) { if (c.college === x.college) slug = c.slug; });
    return { code: x.code, college: x.college, slug: slug, mids: x.mids, ready: x.ready, member_status: x.member_status || {} };
  }
  function subjectsCard(M) {
    var P = subjectsParts(M);
    return card({ key: "subjects", title: "Subjects", list: "#commons/subjects", cls: "cmf-checks cmf-unclamped", pill: "In progress", big: P.big, rest: P.rest, sub: P.sub, body: P.body,
      method: [p(["A college-and-code pair is one local code at one college. Its confidence comes from the statewide list (kb/status/statewide_subject_codes.json): the subject map’s draft, the M-IDs its courses joined at three or more colleges, its course titles, and a noncredit code’s COCI category. A person’s statewide filing, or a common subject code saved at that college, settles the pair at once. "
        + "The headline counts the active and approved COCI courses under each pair. The local titles come from the catalogs filed so far; a title is the catalog’s own subject heading, saved in Title Case. The common subject code beside a local code comes from the subject map, each discipline’s settled code, or a person’s save, never from a TOP code."])],
      links: [["Open the subjects list", "#commons/subjects"], [JOB_NAMES["#commons/subjects/held"], "#commons/subjects/held"], ["Common Subjects Reference", "#commons/lists/subjects"]] });
  }
  function redrawSubjects(M) {
    var art = document.getElementById("cmf-card-subjects");
    if (!art) return;
    var P = subjectsParts(M), big = art.querySelector(".cmf-big"), rest = art.querySelector(".cmf-rest"), body = art.querySelector(".cmf-body");
    if (big) big.textContent = P.big;
    if (rest) { rest.textContent = ""; P.rest.forEach(function (c) { rest.appendChild(typeof c === "string" ? document.createTextNode(c) : c); }); }
    if (body) { body.textContent = ""; P.body.forEach(function (c) { body.appendChild(c); }); }
    var sl = art.querySelector(".cmf-subline");
    if (sl && P.sub) sl.parentNode.replaceChild(subline(P.sub), sl);
    withGoal(M, art);   /* the goal's measures read the same live figures */
    cardLiveFail(M, art);
  }
  function subjectsLive(M) {
    function draw(X) {
      return X.liveFigures({ statewide: true }).then(function (F) {
        if (M.localTitles) {
          var LT = {};
          for (var k in M.localTitles) LT[k] = M.localTitles[k];
          ["named", "collegesNamed", "colleges", "untitled", "notInCatalog", "notRead", "blocked"].forEach(function (k) { LT[k] = F[k]; });
          M.localTitles = LT;
        }
        if (M.heldCodes && F.held != null) M.heldCodes = { held: F.held, codes: F.heldCodes, pairs: M.heldCodes.pairs, released: F.released,
          decidable: F.heldDecidable != null ? F.heldDecidable : M.heldCodes.decidable, decidableCodes: F.heldDecidableCodes != null ? F.heldDecidableCodes : M.heldCodes.decidableCodes,
          shell: F.heldShell != null ? F.heldShell : M.heldCodes.shell, first: M.heldCodes.first,
          ruledCodes: F.heldRuledCodes != null ? F.heldRuledCodes : M.heldCodes.ruledCodes, ruledEntries: F.heldRuledEntries || M.heldCodes.ruledEntries };
        if (F.levels) { M.subjLevels = F.levels; M.subjStatewide = F.statewide; } else M.subjLevelsError = "the statewide list could not be read";
        M.subjectsLiveError = F.liveError || null;
        redrawSubjects(M);
        redrawJobs(M);   /* the Jobs list takes the live count of codes the mint holds */
        return F;
      });
    }
    function fail(e) { M.subjLevelsError = M.subjectsLiveError = String(e && e.message || e); redrawSubjects(M); throw e; }
    if (window.CPL_COMMONS_SUBJECTS && window.CPL_COMMONS_SUBJECTS.liveFigures) return draw(window.CPL_COMMONS_SUBJECTS).then(null, fail);
    var T = window.CPL_TABS;
    if (!T || typeof T.loadScript !== "function") { M.subjLevelsError = "the Subjects script is not loaded"; redrawSubjects(M); return Promise.resolve(null); }
    return new Promise(function (res, rej) {
      T.loadScript("commons_subjects.js", "CPL_COMMONS_SUBJECTS", function () {
        var X = window.CPL_COMMONS_SUBJECTS;
        if (X && X.liveFigures) draw(X).then(res, function (e) { try { fail(e); } catch (x) { rej(x); } });
        else { M.subjLevelsError = "the Subjects script is not loaded"; redrawSubjects(M); res(null); }
      });
    });
  }
  /* The card each Priority List job belongs to (PR C2). A mark on a card is an open job with that pillar, so a mark and
     a job can never disagree; a ruled item has already left its job (PR C1), and a fully ruled job is not open. */
  var JOB_CARD = { held: "subjects", codes: "subjects", titles: "subjects", subjrule: "subjects", doubt: "courses", confirm: "courses", owed: "courses", nosubj: "exhibit", exhibit: "exhibit",
    skills: "credentials", cor: "colleges", catalogs: "colleges", programs: "programs", terms: "courses-data", hunt: "courses-data",
    stuck: "colleges", catalogdata: "colleges", topfix: "colleges", hunts: "colleges", signin: "interconnect",
    foldretire: "courses", foldlook: "courses", misfile: "courses", foldstale: "courses", remint: "courses" };
  /* Acts filed under a key that is never a Priority List job, and the card that carries them: the statewide Replace
     (rulings_waiting.json job "statewide") belongs on the Subjects card. Read only by cardActs. */
  var ACT_CARD = { statewide: "subjects" };
  function jobCard(it) { return it.card || JOB_CARD[it.key] || null; }
  function cardMarks(items) {
    var by = {};
    (items || []).forEach(function (it) {
      var k = jobCard(it);
      if (!k) return;
      by[k] = by[k] || [];
      if (by[k].indexOf(it.pillar) < 0) by[k].push(it.pillar);
    });
    for (var k in by) by[k].sort(function (a, b) { return PILLARS.indexOf(a) - PILLARS.indexOf(b); });
    return by;
  }
  /* ── One rule for every pillar mark (Sam, 2026-12-01, 3:34 to 3:42 PM PT: one item can need action in all three
     pillars; COBIx's Priority List marks note, 2026-12-02) ──
     A job's state in each of Collect, Curate and Connect: the pillar it leads with needs action, a pillar before it
     is done, and a pillar after it waits on it ("Course outlines (COR): no source found yet" reads Collect needs action,
     Curate waits on Collect, Connect waits on Collect). JOB_STATES holds a job whose states differ from that rule. The
     item marks, the card marks, the "Sam acted on this" line and the bot prompt all read jobStates(), so none can
     disagree with another. */
  var JOB_STATES = {};
  /* A job under "COBI is working on" (it.cobi: nothing on it awaits Sam) reads "COBI is working on it" in the pillar it
     leads with, never "needs action" or "done"; the later pillars still wait on it (Clarity's review, relayed by COBIx,
     2026-12-07). A card holding such a job and no other reads the same, so the Colleges card never jumps to done while
     colleges still need a hunt or a hand-over. */
  var COBI_STATE = "COBI is working on it";
  var STATE_RANK = { needs: 2, cobi: 1.5, waits: 1, done: 0 };
  function jobStates(it) {
    if (JOB_STATES[it.key]) return JOB_STATES[it.key];
    var lead = PILLARS.indexOf(it.pillar), out = {}, own = it.cobi ? COBI_STATE : "needs action";
    PILLARS.forEach(function (pl, i) { out[pl] = lead < 0 ? (pl === it.pillar ? own : "done") : i < lead ? "done" : i === lead ? own : "waits on " + it.pillar; });
    return out;
  }
  function stateKind(st) { return st === "needs action" ? "needs" : st === "done" ? "done" : st === COBI_STATE ? "cobi" : "waits"; }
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
  /* The three marks, in words: "Collect: needs action", "Curate: waits on Collect", "Connect: done". */
  function pillarMarks(st, cls) {
    return PILLARS.map(function (pl) {
      var v = st[pl] || "done";
      return el("span", { cls: (cls || "cmf-mark") + " cmf-mark-" + stateKind(v), "data-pillar": pl, "data-state": v, "aria-label": pl + ": " + v, text: pl + ": " + v });
    });
  }
  /* A job's next need: every pillar still open on it, in order ("Curate: needs action; Connect: waits on Curate"). */
  function nextNeed(it) {
    var st = jobStates(it);
    return PILLARS.filter(function (pl) { return st[pl] !== "done"; }).map(function (pl) { return pl + ": " + st[pl]; }).join("; ");
  }
  function subline(sub) {
    var href = sub[1] && safeLink(sub[1]);
    /* [link words, address, words after the link]: a link to a job's own view reads the job's name alone (JOB_NAMES). */
    return el("p", { cls: "cmf-subline" }, [href ? a(href, sub[0]) : sub[0], sub[2] || null]);
  }
  /* Write each card's marks and each column's total from the Priority List's current items. */
  function drawMarks() {
    var by = cardMarks(JOBS.all), states = cardStates(JOBS.all);   /* every open job, COBI's section included */
    Array.prototype.forEach.call(document.querySelectorAll(".cmf-cardmarks[data-card-marks]"), function (m) {
      var k = m.getAttribute("data-card-marks"), ps = by[k] || [];
      m.textContent = "";
      /* "Sam acted on this Dec 3, 2026" under the card's marks, from every act on its jobs, listed or not. */
      var was = m.nextElementSibling;
      if (was && was.classList.contains("cmf-card-acted")) was.parentNode.removeChild(was);
      var line = actedLine(null, cardActs(k), "cmf-job-acted cmf-card-acted");
      if (line) m.parentNode.insertBefore(line, m.nextSibling);
      if (!ps.length) { m.appendChild(el("span", { cls: "cmf-mark-none", text: "Nothing waits on you" })); return; }
      pillarMarks(states[k]).forEach(function (x) { m.appendChild(x); });
    });
    Array.prototype.forEach.call(document.querySelectorAll(".cmf-group[data-group]"), function (g) {
      var cards = g.querySelectorAll(".cmf-card[data-key]"), n = 0;
      Array.prototype.forEach.call(cards, function (c) { if ((by[c.getAttribute("data-key")] || []).length) n++; });
      var t = g.querySelector(".cmf-group-total");
      if (t) t.textContent = g.getAttribute("data-name") + ": " + fmt(n) + " of " + plural(cards.length, "card needs", "cards need") + " action";
    });
    return by;
  }
  function card(o) {
    var art = el("article", { cls: "cmf-card" + (o.cls ? " " + o.cls : ""), "data-key": o.key, id: o.id || "cmf-card-" + o.key, "aria-labelledby": "cmf-t-" + o.key });
    /* The card collapse controls the whole card: every part below the title row and the key count hides with it. */
    var fold = el("button", { type: "button", cls: "cmn-word cmf-fold", "aria-expanded": "false", "aria-controls": art.id, text: "Expand" });
    /* The Commons is home base (the anchor page, step 3; Sam on the mock https://claude.ai/artifact/35uJsJ2ahLQ6XcrvfMS8YE,
       S725: "looks great, let's go with it"): a card's title folds the page, in place, to that card under a one-line
       trail (CPL Commons: all cards / the card), at #commons/card/<key>; the trail's first link unfolds every card. A
       card's list belongs to its own tab (Courses data's is the 17 MB COCI tab), so the folded card carries "Open the
       full list" to it (S729: every card folds this way; none mounts its list in place yet). A card with no list of
       its own keeps a plain title. */
    var tkids = o.list ? [el("a", { href: "#commons/card/" + encodeURIComponent(o.key), cls: "cmf-card-tl", text: o.title, "data-fold": o.key,
      "aria-label": "Open " + o.title + " on this page" })] : null;
    art.appendChild(el("div", { cls: "cmf-card-head" }, [el("h3", tkids ? { id: "cmf-t-" + o.key, cls: "cmf-card-t" } : { id: "cmf-t-" + o.key, cls: "cmf-card-t", text: o.title }, tkids),
      o.pill ? el("span", { cls: "cmn-pill cmf-pill" + (o.pillCls ? " " + o.pillCls : ""), text: o.pill }) : null, fold]));
    art.appendChild(el("p", { cls: "cmf-headline" }, [el("strong", { cls: "cmf-big", text: o.big }), el("span", { cls: "cmf-rest" }, o.rest)]));
    /* PR C2 (Sam, 2026-12-01): one line under the headline, the biggest gap or next job, linked; then the Collect,
       Curate and Connect marks drawMarks() writes from the Priority List's open jobs. The Plan card carries no marks.
       Both hide while the card is collapsed (Sam, 2026-12-06, 8:51 AM PT, superseding Dec 1's "show while folded": a
       collapsed card shows only its title, one key count and Expand). */
    if (o.sub) art.appendChild(subline(o.sub));
    if (o.key !== "plan") art.appendChild(el("p", { cls: "cmf-cardmarks", "data-card-marks": o.key }));
    var x = el("div", { cls: "cmf-x", id: "cmf-x-" + o.key });
    (o.after || []).forEach(function (n) { x.appendChild(n); });
    x.appendChild(el("div", { cls: "cmf-body" }, o.body));
    if (o.method && o.method.length) {
      /* A card built unclamped (the Subjects card) stays so whatever its method line does; a card of checks shows its
         whole body anyway (.cmf-checks), so its method line only marks it unclamped while open. */
      var keep = art.classList.contains("cmf-unclamped");
      var m = more(o.method, function (open) { if (!keep) art.classList.toggle("cmf-unclamped", open); });
      x.appendChild(m.button);
      x.appendChild(m.body);
    }
    art.appendChild(x);
    art.appendChild(el("nav", { cls: "cmf-links", "aria-label": o.title + " links" }, (o.links || []).map(function (l) { return a(l[1], l[0]); })));
    art._fold = fold;
    art._list = o.list || "";
    art._title = o.title;
    return art;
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
          extra: [el("ul", { cls: "cmf-cdc-lines" }, [el("li", { "data-dataset": "credentials" }, [el("strong", { text: "Credentials (issuer, skills): " }), "TBA, since the College Data Collection file holds no credential count by college. ETA: TBA."])])],
          next: "a count of credentials by college for this line.",
          act: [["The credential list", "#commons/lists/credentials"]] }],
      method: [p(["Each College Data Collection count is that tab’s own list, so a count and the list it opens agree. Catalogs are done when every offered program at the college is collected (the gap census lists none left), and stuck when no catalog is collected or the scout found the catalog blocked. Course outlines are done when SLOs and objectives sit on every course in the college’s programs active in COCI, and stuck when nothing is loaded and no read can run: the SLO read has nothing to read or is paused, or the nightly scheduler has no read to run there; the reason beside each college is the file’s own. "
        + "The top fix is the one, of the fixes the file names for programs still to pass, that reaches the most colleges. A college moved this week when its catalog was collected within the last 7 days. "
        + "A stuck college waits on a person or on a fix to our reader; the line under the counts names which, college by college. "
        + "The file counts " + fmt(C.all) + " colleges and continuing-education campuses"
        + (M.colleges && M.colleges.districts > 1 ? ", in " + fmt(M.colleges.districts) + " districts (" + fmt(M.colleges.districts - 1) + " plus Calbright)." : ".")]),
        p([LIVE_WORDS.cdc])] };
  }

  /* The Plan (Sam, 2026-11-21, item 5): Phases 1, 2 and 3 of the moonshot, each with what it collects, curates and
     connects, and what is left. The phases are the College Collections Plan's (CPL Commons strategic plan, v2 agreed
     final, November 11, 2026: library/college-collections-plan/), with each connection's role from the College
     Collections ETA's lever list (commons_eta_clock.js). Phase 1's remaining figures are this page's own. */
  function planCard(M) {
    var P = M.programs, Co = M.courses, Q = M.curation;
    function phase(h, sub, rows) {
      var dl = el("dl", { cls: "cmf-phase-dl" });
      rows.forEach(function (r) { dl.appendChild(el("dt", { text: r[0] })); dl.appendChild(el("dd", { text: r[1] })); });
      return el("section", { cls: "cmf-phase", "aria-labelledby": "cmf-ph-" + h.slice(6, 7) }, [el("h4", { id: "cmf-ph-" + h.slice(6, 7), text: h }), p([sub], "cmf-phase-sub"), dl]);
    }
    var refsLeft = Q.refs.filter(function (r) { return !r.done; }).map(function (r) { return fmt(r.remaining) + " " + r.name; });
    var left1 = "About " + fmt(P.left) + " offered programs; SLOs on " + fmt(Co.sloLeft) + " and objectives on " + fmt(Co.objLeft) + " courses on programs active in COCI; "
      + (Q.refs.length ? (refsLeft.length ? refsLeft.join(", ") + " to curate" : "every common reference curated") : "the references' remaining work TBA")
      + "; a remaining count of issuer-published skills is TBA.";
    var grid = el("div", { cls: "cmf-phases" }, [
      phase("Phase 1, now", "COBI's own collection", [
        ["Collected", "Catalog programs, course requirements and program learning outcomes; course SLOs and objectives from course outlines of record (CORs); issuer-published credential skills; MAP exhibits and aggregates."],
        ["Curated", "The common references: exhibit titles, courses and their M-IDs, credit recommendations and subjects."],
        ["Connected", "MAP exhibits and aggregates, read nightly, and a saved copy of COCI."],
        ["Left", left1]]),
      phase("Phase 2, partner data", "Official, shared files", [
        ["Collected", "Program and course lists from the COMIS Data Mart; the full COCI course and program dataset on a schedule; Program Pathways Mapper maps; ASSIST articulations; CVC course links."],
        ["Curated", "COMIS as a check on program and course lists, and ASSIST as a second signal for common courses."],
        ["Connected", "COMIS Data Mart, COCI scheduled export, Program Pathways Mapper, ASSIST and CVC."],
        ["Left", "All five. COMIS is in progress, with one file loaded by hand; COCI has a saved copy and no scheduled export; the rest are planned."]]),
      phase("Phase 3, live connections", "College and Chancellor’s Office systems", [
        ["Collected", "Course outlines, SLOs and objectives from college curriculum systems; student totals and schedules through Common Cloud; major and population totals from CCCStart, totals only."],
        ["Curated", "The Chancellor’s Office data lakes fill gaps and confirm that the files agree; college student systems confirm records both ways."],
        ["Connected", "College curriculum systems, college student information systems, the Chancellor’s Office data lakes, Common Cloud and CCCStart."],
        ["Left", "All five. None is connected yet; access to the data lakes and Common Cloud has been asked for."]])
    ]);
    /* Sam's card goals (2026-12-02): phases finished, under way and not started, counted against their dates (the goals
       file's plan.phases), never a typed-in figure. */
    var PS = phases(M), done = PS.filter(function (s) { return s && s.state === "finished"; }).length, known = PS.length && PS.every(Boolean);
    return card({ key: "plan", title: "Plan", cls: "cmf-plan", pill: "Phase 1 now",
      big: known ? fmt(done) + " of " + fmt(PS.length) : "TBA", rest: [" phases of the moonshot finished: what the Commons collects, curates and connects, and what is left"],
      sub: ["Phases 2 and 3 are planned: partner files, then live college systems", "#collect/eta"],
      body: [grid],
      method: [p(["The three phases and their datasets are the College Collections Plan’s (the CPL Commons strategic plan, v2 agreed final, November 11, 2026). Phase 1 is everything the Commons collects today; Phases 2 and 3 are the partner and college connections that would change its pace, its cost and the quality of what it holds. The plan names no curation or connection for each phase in those words; the Curated and Connected lines here read each connection’s role from the College Collections ETA. Phase 1’s Left line is this page’s own count; Phases 2 and 3 are not dated."])],
      links: [["College Collections Plan", "library/college-collections-plan/"], ["College Collections ETA", "#collect/eta"]] });
  }

  /* The cards in Collect, Curate and Connect (Sam, 2026-11-24: "apply the design from the subject card to the other
     commons cards"). Every card but the Plan is a card of checks; every figure is one the model already reads, and an
     unmeasured one reads TBA. The Why and Next words come from the card's own lane file (lanes/commons.md and the
     lanes its tab belongs to). Each card's quick links run in the order of what most needs action: what waits on a
     person or a fix first, then the largest remaining count. Only the Courses and M-IDs card reads a measured
     score, so it alone carries a Settled line (the Subjects scale: settled at 90 or better of 100). */
  /* ── Each card's goal (Sam, 2026-12-02, relayed by COBIx to S764: "100% means" on every card, its live metric under
     it, the goal text in kb/reference/commons_card_goals.json and never in code, every number computed). The file
     names each line's measure; GOAL_METRICS computes it from a file this page already reads, named beside each. A line
     the file marks not_measured reads "not measured yet" and carries no number; a measure whose source did not answer
     reads TBA; a measure this page does not know reads "not measured yet" too, so a new line never invents a figure.
     Each figure is a link to the place that holds what it counts (a figure card opens what it counts). ── */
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
  function statusWords(by) {
    return Object.keys(by).filter(function (s) { return s !== "live" && s !== "not needed" && by[s]; }).map(function (s) { return fmt(by[s]) + " " + s; }).join(", ");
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
    return { text: S.state + (S.of ? " (" + fmt(S.live) + " of " + fmt(S.of) + " connections live)" : "") + days, href: S.of ? "#collect/integrations" : "#collect/eta" };
  }
  /* Each measure: { n, of, words, href, tail } or { text, href }, or null when its source did not answer (TBA). */
  var GOAL_METRICS = {
    /* kb/status/commons_data.json statewide: colleges with a saved catalog read */
    catalogs_collected: function (M) { var C = M.colleges || {}; return C.collected == null ? null : { n: C.collected, of: C.total, words: "colleges", href: "#collect" }; },
    /* College Data Collection's own list (commons_data.js over kb/status/commons_data.json): every program in the count passes */
    catalogs_read_in_full: function (M) { return M.cdc ? { n: M.cdc.catalogs.done, of: M.cdc.all, words: "colleges and campuses with every offered program collected", href: "#collect/catalogs_done" } : null; },
    catalogs_blocked: function (M) { var C = M.colleges || {}; return C.blocked == null ? null : { n: C.blocked, words: C.blocked === 1 ? "college" : "colleges", href: "#collect/unread" }; },
    /* COR still needed (kb/status/commons_data.json cor_needed.groups) */
    outline_sources: function (M) { var C = (M.colleges || {}).cor; return C ? { n: C.known, of: C.total, words: "colleges", href: "#collect/outlines-blocked" } : null; },
    /* kb/status/program-requirements.json headline, through commons_program_records.js: the target leaves out the programs set aside, college to confirm */
    programs_collected: function (M) { var P = M.programs || {}; return P.target == null ? null : { n: P.complete + (P.gapsNoted || 0), of: P.target, words: CL().of("offered", "programs"), href: "#program-requirements/list", bucket: P.denominatorBucket, flagged: P.flagged, tail: "; " + notInCatalogWords(P) }; },
    programs_neither: function (M) { var P = M.programs || {}; return P.left == null ? null : { n: P.left, of: P.target, words: CL().of("offered", "programs"), href: "#program-requirements/list", bucket: P.denominatorBucket, flagged: P.flagged }; },
    /* kb/status/commons_data.json live: course SLO and objective counts on courses in Active programs */
    slo_courses: function (M) { var C = M.courses || {}; return C.slo == null ? null : { n: C.slo, of: C.active, words: CL().coursesOn, href: "#coci-lookup/courses/common", bucket: "catalog_unchecked", checked: C.catalogChecked || null, tail: "; " + catalogCheckedWords(M) }; },
    objective_courses: function (M) { var C = M.courses || {}; return C.obj == null ? null : { n: C.obj, of: C.active, words: CL().coursesOn, href: "#coci-lookup/courses/common", bucket: "catalog_unchecked", checked: C.catalogChecked || null }; },
    /* kb/status/collect_hunts.json: the outline hunt rows, each with its reason, owner and recheck date */
    course_hunt_rows: function (M) { var H = huntRows(M, "outline_"); return H ? { n: H.rows, words: H.rows === 1 ? "row" : "rows", href: "#collect/hunts", tail: ", covering " + plural(H.frees, "course", "courses") } : null; },
    /* kb/status/local_subject_titles.json with the saves on top (commons_subjects.js) */
    local_codes_titled: function (M) { var L = M.localTitles; return L && L.named != null ? { n: L.named, of: L.named + (L.untitled || 0), words: "local codes", href: "#commons/subjects" } : null; },
    /* the statewide confidence read (commons_subjects.js liveFigures) */
    subject_pairs_90: function (M) { var L = M.subjLevels; return L ? { n: L.pairs["90"], of: L.totalPairs, words: "college-and-code pairs", href: "#commons/subjects/statewide" } : null; },
    /* kb/status/held_subject_codes.json totals.held, less the codes Sam ruled on (heldSplit) */
    courses_held_for_code: function (M) { var H = M.heldCodes; return H ? { n: H.held, words: H.held === 1 ? "course" : "courses", href: "#commons/subjects/held" } : null; },
    /* kb/status/commons.json course facts */
    cards_ready: function (M) { var C = M.cards || {}; return C.ready == null ? null : { n: C.ready, of: C.total, words: "cards", href: "#coci-lookup/courses" }; },
    /* kb/ccr_doubt.json, less each card ruled on since (read live) */
    /* Two counts on one line (Sam, 2026-12-16: a bare "In-doubt cards to rule on: 0" read as nothing waiting while the
       disciplines wait): the cards in doubt and the cards whose common subject waits for a confirm, each opening its
       list. n is their sum, so the line is met only when both read zero; TBA when either source did not answer. */
    cards_in_doubt: function (M) {
      var T = M.toConfirm;
      if (M.doubtN == null || !T) return null;
      return { n: M.doubtN + T.n, words: M.doubtN + T.n === 1 ? "card" : "cards",
        parts: [{ n: M.doubtN, words: "in doubt to rule on", href: "#coci-lookup/list/doubt" },
          { n: T.n, words: "with a discipline to confirm", href: CONFIRM_TO }] };
    },
    /* kb/status/commons.json membership.missing */
    cards_missing_membership: function (M) { return M.missingMembership == null ? null : { n: M.missingMembership, words: M.missingMembership === 1 ? "card" : "cards", href: "#coci-lookup/list/nomid" }; },
    cards_blank_description: function (M) { var C = M.cards || {}; return C.blankDescription == null ? null : { n: C.blankDescription, words: "cards with a blank catalog description", href: "#coci-lookup/list/nodesc" }; },
    cards_unit_anomaly: function (M) { var C = M.cards || {}; return C.unitAnomaly == null ? null : { n: C.unitAnomaly, words: "cards whose units look wrong", href: "#coci-lookup/courses" }; },
    /* kb/status/commons.json exhibit facts, with the live held saves on top (exhibitsNow) */
    titles_filed: function (M) { var E = exhibitsNow(M); return E.stamped == null ? null : { n: E.stamped, of: E.titles, words: "local titles", href: "#exhibits/list" }; },
    credentials_no_subject: function (M) {
      var E = exhibitsNow(M), H = huntRows(M, "exhibit_");
      if (E.noSubject == null) return null;
      return { n: E.noSubject, words: E.noSubject === 1 ? "credential" : "credentials", href: "#exhibits/list/nosubj",
        tail: H ? ": " + fmt(H.frees) + " on " + plural(H.rows, "hunt row", "hunt rows") + ", and " + fmt(Math.max(0, E.noSubject - H.frees)) + " waiting on the nightly fill" : "" };
    },
    /* credential_reference_data.js _stats, through kb/status/commons.json credential_list */
    credentials_with_credit: function (M) { var K = M.credentials || {}; return K.credit == null ? null : { n: K.credit, of: K.of, words: "credentials", href: "#exhibits/list" }; },
    /* The two lists, each with its own count and never added together until they are merged (Sam, 2026-12-16): the
       CPL list (credential_reference_data.js's unified titles) and the industry catalog
       (kb/it_ai_credential_catalog.json's rows), with the industry rows already in MAP as the overlap. */
    credential_lists: function (M) {
      var K = M.credentials || {}, B = M.building || {};
      if (K.of == null || B.industry == null) return null;
      return { sep: "; ", parts: [{ n: K.of, words: "titles on the CPL list", href: "#exhibits/list" }, { n: B.industry, words: "rows in the industry catalog", href: "#exhibits" }],
        tail: B.inMap == null ? "" : "; " + fmt(B.inMap) + " industry rows are in MAP, so the two lists overlap" };
    },
    /* The Credential Engine ID (CTID): the catalog's with_ctid, and how many of the rows in MAP carry one; the CPL
       list's count is the titles that carry one, whatever that reads. */
    credentials_ctid: function (M) {
      var K = M.credentials || {}, B = M.building || {};
      if (B.ctid == null || B.industry == null) return null;
      return { sep: "; ", parts: [{ n: B.ctid, of: B.industry, words: "industry catalog rows", href: "#exhibits" }].concat(
        typeof K.with_ctid === "number" && K.of != null ? [{ n: K.with_ctid, of: K.of, words: "titles on the CPL list", href: "#exhibits/list" }] : []),
        tail: B.mapCtid != null && B.inMap != null ? "; " + fmt(B.mapCtid) + " of the " + fmt(B.inMap) + " industry rows in MAP carry one" : "" };
    },
    /* The credit status each list can tell apart, a list a line and never one sum. */
    credit_status_cpl: function (M) {
      var K = M.credentials || {};
      if (K.credit == null || typeof K.rec_only !== "number" || typeof K.potential !== "number") return null;
      return { sep: "; ", parts: [{ n: K.credit, words: "articulated", href: "#exhibits/list" }, { n: K.rec_only, words: "with a credit recommendation and no college yet" }, { n: K.potential, words: "potential" }] };
    },
    credit_status_industry: function (M) {
      var B = M.building || {};
      if (B.articulated == null || B.exhibitOnly == null || B.notInMap == null) return null;
      return { sep: "; ", parts: [{ n: B.articulated, words: "articulated", href: "#exhibits" }, { n: B.exhibitOnly, words: "with a MAP exhibit no college has articulated" }, { n: B.notInMap, words: "not in MAP" }] };
    },
    credentials_issuer: function (M) {
      var K = M.credentials || {}, B = M.building || {};
      if (typeof K.with_issuer !== "number" || K.of == null || B.issuer == null || B.industry == null) return null;
      return { sep: "; ", parts: [{ n: K.with_issuer, of: K.of, words: "titles on the CPL list", href: "#exhibits/list" }, { n: B.issuer, of: B.industry, words: "industry catalog rows", href: "#exhibits" }] };
    },
    credentials_cip_soc: function (M) {
      var K = M.credentials || {}, B = M.building || {};
      if (B.cip == null || B.soc == null || B.industry == null) return null;
      return { sep: "; ", parts: [{ n: B.cip, of: B.industry, words: "industry catalog rows with a CIP code", href: "#exhibits" }, { n: B.soc, of: B.industry, words: "with a SOC occupation code" }].concat(
        typeof K.with_cip === "number" && typeof K.with_soc === "number" && K.of != null
          ? [{ n: K.with_cip, of: K.of, words: "titles on the CPL list with a CIP code", href: "#exhibits/list" }, { n: K.with_soc, of: K.of, words: "with a SOC occupation code" }] : []) };
    },
    /* kb/reference/industry_credential_skills.json, through kb/status/commons.json */
    industry_skills: function (M) { var B = M.building || {}; return B.skillsCreds == null ? null : { n: B.skillsCreds, of: B.industry, words: "industry credentials", href: "#commons/lists/credentials/Automotive%20Service%20Excellence" }; },
    /* kb/status/commons.json cr facts, with a signed-in reviewer's newer decisions on top (crNow) */
    cr_wordings_settled: function (M) { var R = crNow(M); return R.settled == null ? null : { n: R.settled, of: R.wordings, words: "wordings", href: "#commons/lists/crs" }; },
    cr_rows_settled: function (M) { var R = crNow(M); return R.settledRows == null ? null : { n: R.settledRows, of: R.rows, words: "rows", href: "#commons/lists/crs" }; },
    /* kb/status/cr_pair_match.json (Sam, 2026-12-16, D11): MAP's distinct (exhibit, wording) pairs against ACE's text on
       the same exhibit, counted by the nightly MAP Custom Report load and built on main; TBA while the file is absent. */
    cr_pairs_matched: function (M) {
      var P = M.pairMatch;
      return P ? { n: P.matched, of: P.map_pairs, words: "MAP pairs", href: "#commons/lists/crs",
        tail: ", " + Math.round(pct(P.matched, P.map_pairs)) + " percent, as of " + P.asOf } : null;
    },
    cr_pairs_open: function (M) {
      var P = M.pairMatch;
      return P ? { n: P.differs + P.ace_missing, words: "MAP pairs",
        parts: [{ n: P.differs, words: "differ from ACE’s text", href: "#commons/lists/crs" },
          { n: P.ace_missing, words: "have no ACE text on their exhibit", href: "#commons/lists/crs" }],
        tail: ", as of " + P.asOf } : null;
    },
    /* kb/status/cdc_integrations.json */
    integrations_live: function (M) { var I = integCounts(M); return I ? { n: I.live, of: I.of, words: "datasets on the integrations list", href: "#collect/integrations" } : null; },
    integrations_not_needed: function (M) { var I = integCounts(M); return I ? { n: I.notNeeded, words: "datasets", href: "#collect/integrations" } : null; },
    integrations_blocked: function (M) { var I = integCounts(M); return I ? { n: I.blocked, words: "datasets", href: "#collect/integrations" } : null; },
    integrations_not_live: function (M) { var I = integCounts(M); return I ? { n: I.of - I.live, words: "datasets", href: "#collect/integrations", tail: I.of > I.live ? " (" + statusWords(I.by) + ")" : "" } : null; },
    /* the goals file's plan.phases over this page's own counts and kb/status/cdc_integrations.json */
    phases_finished: function (M) { var S = phases(M); return S.length && S.every(Boolean) ? { n: S.filter(function (s) { return s.state === "finished"; }).length, of: S.length, words: "phases", href: "#commons/card/plan",
      tail: "; " + ["under way", "not started"].map(function (k) { return fmt(S.filter(function (s) { return s.state === k; }).length) + " " + k; }).join(", ") } : null; },
    phase_1: function (M) { return phaseLine(M, 0); },
    phase_2: function (M) { return phaseLine(M, 1); },
    phase_3: function (M) { return phaseLine(M, 2); }
  };
  function goalSub(M, line) {
    var label = el("span", { cls: "cmf-goal-k", text: line.label + ": " });
    var f = !line.not_measured && GOAL_METRICS[line.metric] ? GOAL_METRICS[line.metric](M) : null;
    if (line.not_measured || !GOAL_METRICS[line.metric])
      return el("li", { cls: "cmf-goal-sub cmf-goal-nm", "data-metric": line.metric || null }, [label, el("span", { cls: "cmf-goal-v", text: NOT_MEASURED })]);
    if (!f) return el("li", { cls: "cmf-goal-sub", "data-metric": line.metric }, [label, el("span", { cls: "cmf-goal-v", text: "TBA" })]);
    /* A measure in parts: each part its own figure and link, joined by "and". */
    if (f.parts) {
      var kids = [];
      /* A part may be a share ("n of m"); a measure may name its own separator and a closing note. */
      f.parts.forEach(function (x, i) {
        var t = fmt(x.n) + (x.of != null ? " of " + fmt(x.of) : "") + " " + x.words;
        if (i) kids.push(f.sep || (i === f.parts.length - 1 ? " and " : ", "));
        kids.push(x.href ? a(x.href, t) : t);
      });
      if (f.tail) kids.push(f.tail);
      return el("li", { cls: "cmf-goal-sub", "data-metric": line.metric }, [label, el("span", { cls: "cmf-goal-v" }, kids)]);
    }
    var fig = f.text != null ? f.text : fmt(f.n) + (f.of != null ? " of " + fmt(f.of) : "") + (f.words ? " " + f.words : "");
    return el("li", { cls: "cmf-goal-sub", "data-metric": line.metric }, [label, el("span", { cls: "cmf-goal-v" }, [f.href ? a(f.href, fig) : fig, f.tail || ""])]);
  }
  /* The goal line and its measures, for one card; null when the goals file holds none for it (or was not read). */
  function goalBlock(M, key, set) {
    var G = M.goals && M.goals[set || "cards"] && M.goals[set || "cards"][key];
    if (!G || !G.goal) return null;
    return el("div", { cls: "cmf-goal", "data-goal": key }, [p([el("strong", { text: "100% means: " }), G.goal], "cmf-goal-l"),
      el("ul", { cls: "cmf-goal-subs", "aria-label": "Measures toward 100%" }, (G.lines || []).filter(Boolean).map(function (l) { return goalSub(M, l); }))]);
  }
  /* Put a card's goal under its headline, replacing the one drawn before (a redraw). */
  function withGoal(M, art) {
    if (!art) return art;
    var old = art.querySelector(".cmf-goal"), g = goalBlock(M, art.getAttribute("data-key")), h = art.querySelector(".cmf-headline");
    if (old) old.parentNode.removeChild(old);
    if (g && h) h.parentNode.insertBefore(g, h.nextSibling);
    return art;
  }
  function cards(M) {
    var P = M.programs, Cl = M.colleges, Co = M.courses, Cd = M.cards, E = exhibitsNow(M), R = crNow(M), X = ASKED.cr, K = M.credentials, B = M.building;
    var NM = needsModel(M), O = NM.outline, top = M.cdc && M.cdc.top, catLeft = NM.catalog.colleges.length;
    /* No COR source: no registry link and no course SLOs on file (S755, Sam 2026-11-29), never the link field alone. */
    var noLink = Cl.cor ? Cl.cor.none : null, corKnown = Cl.cor ? Cl.cor.known : null, corOf = Cl.cor ? Cl.cor.total : Cl.registry;
    var CDC = cdcChecks(M), CV = M.coverage, CVs = CV && CV.split && CV.split.catalog && CV.split.outlines && CV.split.catalog.needed != null ? CV.split : null;
    var collect = [
      ({ key: "colleges", list: "#collect", title: "Colleges and catalogs", pill: "Catalog blocked: " + fmt(Cl.blocked), pillCls: Cl.blocked ? "cmn-pill-needs" : "cmn-pill-done",
        /* Sam, 2026-12-06 ("pool every item statewide"): the headline is the catalog data items collected of those
           needed, four fields pooled; the colleges connected move to the line under it. Without a live coverage block
           the figure reads TBA, never the older colleges-connected headline Sam called a poor indicator (COBIx on #4267). */
        /* Sam, 2026-12-09 (r-split-catalog-headline-sam-2026-12-09): the one pooled share splits into two lines, catalog
           items (programs and program outcomes) and course outline items (course SLOs and objectives); the pooled
           figure stays, small, under them. */
        big: CVs ? fmt(CVs.catalog.collected) + " of " + fmt(CVs.catalog.needed) : "TBA",
        rest: CVs ? [" catalog items collected (" + Math.round(pct(CVs.catalog.collected, CVs.catalog.needed)) + "%): programs and program outcomes"] : [" catalog items collected (the census is not live)"],
        sub: CVs ? ["Course outline items (course SLOs and objectives): " + fmt(CVs.outlines.collected) + " of " + fmt(CVs.outlines.needed) + " (" + Math.round(pct(CVs.outlines.collected, CVs.outlines.needed)) + "%)",
            "#commons/bar/catalogs", "; all four pooled " + fmt(CV.collected) + " of " + fmt(CV.needed) + " (" + Math.round(pct(CV.collected, CV.needed)) + "%); " + COVERAGE_FIELDS.map(function (f) { var x = CV.fields[f[0]] || {}; return f[1].charAt(0).toLowerCase() + f[1].slice(1) + " " + fmt(x.collected) + " of " + fmt(x.needed) + (f[0] === "programs" && x.tail ? " (the tail of " + fmt(x.tail) + " set aside)" : ""); }).join(", ")
              + "; " + fmt(CV.connected) + " of " + fmt(CV.colleges) + " colleges with a saved catalog read"]
          : ["About " + fmt(P.left) + " offered programs still to finish", "#program-requirements/list"],
        after: CVs ? [meter(pct(CVs.catalog.collected, CVs.catalog.needed), fmt(CVs.catalog.collected) + " of " + fmt(CVs.catalog.needed) + " catalog items collected, " + Math.round(pct(CVs.catalog.collected, CVs.catalog.needed)) + " percent"),
          meter(pct(CVs.outlines.collected, CVs.outlines.needed), fmt(CVs.outlines.collected) + " of " + fmt(CVs.outlines.needed) + " course outline items collected, " + Math.round(pct(CVs.outlines.collected, CVs.outlines.needed)) + " percent")] : null,
        defs: [["Why", "each college’s catalog is the source of its program records: how each course counts toward the award, the program total and the catalog year."],
          ["Finished when", "every college’s current catalog and any addendums are collected, read and unblocked, and its course outline source is known."],
          ["Scale", fmt(Cl.total) + " colleges in " + fmt(Cl.districts) + " districts (" + fmt(Cl.districts - 1) + " plus Calbright); some adoption lists add " + fmt(Cl.ce) + " continuing-education campuses."]],
        stages: { Collect: [
          { ref: "catalog", name: "A collected catalog at every college", fig: figOf(Cl.collected, " of " + fmt(Cl.total) + " colleges"), meter: meterOf(Cl.collected, Cl.total, "colleges"),
            line: [fmt(Cl.collected) + " means we have read each college’s catalog and have saved a read of its ", a("#program-requirements/list", "program requirements"),
              ", at least once. Catalog blocked: " + fmt(Cl.blocked) + ". " + (P.left > 0 ? "Still missing: about " + fmt(P.left) + " offered programs left to finish (every college still has some). "
                : "Programs are at their target: none left to finish" + (P.tail ? ", the tail of " + fmt(P.tail) + " set aside" : "") + ". ")
              + (M.oldCatalogs.length ? M.oldCatalogs.map(function (c) { return c.name + "’s saved catalog read is still from the " + c.year.replace("-", "–") + " catalog"; }).join("; ") + ", and " + (M.oldCatalogs.length === 1 ? "it needs" : "they need") + " a re-read for " + M.newestYear.replace("-", "–") + "."
                : "Every saved catalog read is from the " + (M.newestYear ? M.newestYear.replace("-", "–") + " " : "newest ") + "catalog.")],
            extra: [catalogBlock(M, NM)],
            act: [[fmt(Cl.total) + "-college list", "#collect"], ["Colleges not collected yet", "#collect/unread"]] },
          { ref: "outline", name: "A COR source at every college", fig: figOf(corKnown, " of " + fmt(corOf) + " colleges"), meter: meterOf(corKnown, corOf, "colleges"),
            line: ["A COR carries the course’s student learning outcomes and objectives; the ", onPage("courses-data", "Courses data"), " card counts them. A source is known when its SLOs are on file, a link is in the registry, or a route is named on COR still needed."],
            act: [["COR still needed", "#collect/outlines-blocked"], ["Hand over a file or link", "#collect"]] }].concat(CDC.checks) },
        method: (CV ? [p(["The headline pools four fields, every item statewide (ruling, December 6, 2026). The two lines split it (ruling, December 9, 2026): catalog items are programs and program outcomes, read from college catalogs; course outline items are course SLOs and course objectives, read from course outlines of record. Programs count when complete or collected with a gap noted, out of the offered programs: the programs active in COCI less the " + fmt(CV.setAside) + " flagged not in catalog and set aside for the college to confirm (ruling, December 9, 2026: active in COCI, but the college’s current catalog does not print them; marked likely discontinued or found on no page of a whole catalog listing read)" + (CV.tail ? " and less the tail of " + fmt(CV.tail) + " (ruling, December 13, 2026: the programs the nightly gap census still lists, with no course list in the state’s file or no page found; they are set aside from the target and counted beside it)" : "") + ", each at its own college. Program outcomes count out of the same offered programs. A college with a saved catalog read is connected; that is not the same as every program collected. Course SLOs and course objectives each count out of the courses on programs active in COCI. The live read and the nightly gap census supply every figure, and the Commons build adds them up each day and on Refresh. ",
          a("#commons/bar/catalogs", "Open each college’s figures, weakest first"), "."])] : []).concat([p(["“Collected” means we have saved a program-requirements catalog read for the college — the catalog has been read at least once. “Not collected yet” would mean no such saved read exists; today that count is " + fmt(Cl.total - Cl.collected) + ", and catalog blocked is " + fmt(Cl.blocked) + ". Some adoption lists also include " + fmt(Cl.ce) + " continuing-education campuses, which is why ASE coverage uses " + fmt(Cl.total + Cl.ce) + " names. The statewide district count is " + fmt(Cl.districts) + ": " + fmt(Cl.districts - 1) + " districts plus Calbright. Open the ", a("#commons/bar/more", fmt(Cl.total) + "-college list"), " for the college-by-college view."])]).concat(CDC.method),
        links: [[fmt(Cl.total) + "-college list", "#collect"]] }),
      /* One denominator on the card and its job (Sam's card goals, 2026-12-02): the target, every Active program in its
         college's current catalog, leaving out the programs found only on the CO curriculum inventory (COCI). */
      ({ key: "programs", list: "#program-requirements/list", title: "Programs", pill: "In progress",
        big: fmt(P.complete + (P.gapsNoted || 0)) + " of " + fmt(P.target), rest: [" " + CL().of("offered", "programs") + " collected (" + Math.round(pct(P.complete + (P.gapsNoted || 0), P.target)) + "%): complete, or with a gap noted; " + fmt(P.complete) + " of " + fmt(P.target) + " complete"],
        sub: [fmt(P.left) + " of " + fmt(P.target) + " " + CL().of("offered", "programs") + " are not collected yet", "#program-requirements/list", "; " + notInCatalogWords(P) + " (probably inactive at the college), counted beside the bar and never in it; still to pass: " + fmt(P.left) + " " + CL().of("offered", "programs")],
        after: [meter(pct(P.complete, P.target), fmt(P.complete) + " of " + fmt(P.target) + " complete, " + Math.round(pct(P.complete, P.target)) + " percent")],
        defs: [["Why", "each program’s required, list-choice and elective courses, so the units of credit for prior learning a student saves can be shown."],
          ["Finished when", "every offered program has a complete record: " + fmt(P.target) + ", the " + fmt(P.active) + " " + CL().lower("coci_active") + " minus " + fmt(P.notInCatalog || 0) + " not found in the current catalog" + duplicateMinus(P) + "."],
          ["Scale", fmt(P.active) + " " + CL().of("coci_active", "programs") + " at " + fmt(Cl.collected) + " colleges; " + fmt(P.target) + " " + CL().lower("offered") + "."]],
        stages: {
          Collect: [
            { ref: "target", name: "A complete record for every program in the target", fig: figOf(P.complete, " of about " + fmt(P.target)), meter: meterOf(P.complete, P.target, "in the target complete"),
              line: P.left <= 0 ? "The target is met." : "About " + fmt(P.left) + " left" + (P.doneN == null ? "; the date reads TBA." : " at about " + fmt(Math.round(P.rate)) + " a day, the last 14 days' rate: " + longDate(P.doneN) + ", estimated."),
              act: [["The programs list", "#program-requirements/list"], ["College Data Collection", "#collect"]] },
            { ref: "record", name: "A record for every offered program", fig: figOf(P.unread, " with no record yet"),
              line: fmt(P.unread) + " programs active in COCI have no record yet; each college’s catalog read adds them.",
              act: [["Catalogs in progress", "#collect/catalogs_progress"], ["The programs list", "#program-requirements/list"]] }],
          Curate: [
            { ref: "gap", name: "No gap left in a record", fig: figOf(P.gap, " with a gap noted"),
              line: fmt(P.gap) + " programs active in COCI have a gap noted in their record.",
              next: top ? "the top fix, which reaches " + plural(top.n, "college", "colleges") + ": " + top.what + "." : null,
              act: [["The programs list", "#program-requirements/list"]].concat(top ? [["The colleges the top fix reaches", "#collect/fix_" + top.key]] : []) }] },
        method: [p([fmt(P.complete) + " of " + fmt(P.active) + " is the live count of programs active in COCI with a complete record. " + fmt(P.gap) + " have a gap noted; " + fmt(P.unread) + " have no record yet. A wider count of " + fmt(P.wider) + " of " + fmt(P.widerOf) + " adds Approved programs, which are approved but not yet offered (" + fmt(P.approved) + "), and Teachout programs, which are being phased out (" + fmt(P.teachout) + "). The collection target is every offered program: " + fmt(P.active) + " active in COCI minus the " + fmt(P.notInCatalog || 0) + " flagged not in catalog" + duplicateMinus(P) + ", " + fmt(P.target) + " (ruling, December 15, 2026: progress counts against offered programs). " + (P.gapsNoted ? fmt(P.gapsNoted) + " programs collected with a gap noted count as collected, so about " : "That leaves about ") + fmt(P.left) + " remain. The " + fmt(P.notInCatalog || 0) + " not in catalog (set aside, college to confirm; ruling, December 9, 2026) are active in the Chancellor’s Office curriculum inventory, but the college’s current catalog does not print them: each is likely discontinued, or a read of the college’s whole catalog listing found no page for it. They wait for the college to confirm, are counted beside the bar as a flagged count and are never part of that target. The other programs the not-in-catalog rounds flagged stay in the target until the title-suffix fix re-reads them. " + (P.doneN == null ? "" : "On pace, at about " + fmt(Math.round(P.pace)) + " a day, that target finishes " + longDate(P.doneN) + ". ") + "The older 72% “passing” card is cut from this page. ", a("#program-requirements/list", "Open the programs list"), "."]), p([LIVE_WORDS.programs])],
        links: [["Open Programs", "#program-requirements/list"]] }),
      ({ key: "courses-data", list: "#coci-lookup/courses/common", id: "courses-data", title: "Courses data", pill: "In progress",
        big: fmt(Co.slo) + " of " + fmt(Co.active), rest: [" " + CL().coursesOn + " have student learning outcomes"],
        sub: [fmt(Co.active - Co.slo) + " courses have none yet" + (Co.obj != null ? "; " + fmt(Co.obj) + " have objectives" : "") + ". Next: Course outlines (COR): no source found yet", "#collect/outlines-blocked", ". " + catalogCheckedWords(M) + ", so this count is not yet of offered courses"],
        after: [meter(pct(Co.slo, Co.active), fmt(Co.slo) + " of " + fmt(Co.active) + " have SLOs, " + Math.round(pct(Co.slo, Co.active)) + " percent")],
        defs: [["Why", "a course’s student learning outcomes (SLOs) and objectives join the score that places it under its M-ID."],
          ["Finished when", "SLOs and objectives sit on every course on a program active in COCI that can be read automatically; the count of those readable courses is TBA."],
          ["Scale", fmt(Co.active) + " " + CL().coursesOn + " statewide. " + catalogCheckedWords(M) + "."]],
        stages: { Collect: [
          { ref: "slo", name: "SLOs on every course", fig: figOf(Co.slo, " of " + fmt(Co.active)), meter: meterOf(Co.slo, Co.active, "courses with SLOs"),
            line: fmt(Co.sloColleges) + " colleges have any SLOs in the live statewide count. " + growWords(Co, "SLOs", Co.sloGrow),
            next: "the readable-course count, so SLOs and objectives join the collection date.",
            act: [["Outlines to find by hand", "#collect/slos"], ["COR still needed", "#collect/outlines-blocked"]] },
          { ref: "obj", name: "Course objectives on every course", fig: figOf(Co.obj, " of " + fmt(Co.active)), meter: meterOf(Co.obj, Co.active, "courses with objectives"),
            line: fmt(Co.objColleges) + " colleges have objectives in the live statewide count. " + growWords(Co, "Objectives", Co.objGrow),
            act: [["Outlines to find by hand", "#collect/slos"], ["Courses List", "#coci-lookup/courses"]] },
          { ref: "outlines", name: "Every outline a person must find", fig: O ? figOf(O.courses, " at " + plural(O.colleges.length, "college", "colleges") + "; " + fmt(O.handed) + " handed over") : ["TBA"],
            line: huntWords(O) + " A course outline of record (COR) source is known for " + fmt(corKnown) + " of " + fmt(corOf) + " colleges. A bot test found about 43% of colleges readable (range 35–65%)." + (M.laOutlines ? " " + M.laOutlines.page : ""),
            extra: [outlineBlock(M, NM)],
            act: [["COR still needed", "#collect/outlines-blocked"], ["Hand over a file or link", "#collect"]] },
          { ref: "terms", name: "Term reports for the set-aside", fig: figOf(NM.term.handed, " handed over"),
            line: "To set aside courses a college no longer offers, the Commons compares the term course files each college reported to the Chancellor’s Office. Fall 2025 is on hand.",
            extra: [termBlock(M, NM)],
            act: [["Hand over a file or link", "#collect"]] }] },
        method: [p([fmt(Co.active) + " is the number of courses that appear in programs active in COCI statewide. " + fmt(Co.slo) + " of those already have student learning outcomes on file, and " + fmt(Co.obj) + " have course objectives (a course can have both). Those are live statewide counts. A separate Building-line read has " + fmt(M.building.outcomes) + " outcomes from " + fmt(M.building.outcomeCourses) + " courses at " + fmt(M.building.outcomeColleges) + " colleges; it is not the same " + fmt(Co.sloColleges) + "-college live SLO cut. The recent rates are measured from the daily count of those figures, the last 7 days of it: " + (Co.paceFromN == null ? "the count does not yet hold a week, so no rate is measured. "
            : "from " + monthDay(Co.paceFromN) + " to " + monthDay(Co.paceToN) + ", SLOs grew by " + fmt(Co.sloGrow) + " and objectives by " + fmt(Co.objGrow) + ". ")
          + (Co.objDoneN != null && Co.sloDoneN != null ? "If every one of the " + fmt(Co.active) + " were already readable, objectives at about " + fmt(Math.round(Co.objRate)) + " a night would finish around " + longDate(Co.objDoneN) + " (" + fmt(Co.objLeft) + " left), and SLOs at about " + fmt(Math.round(Co.sloRate)) + " a night around " + longDate(Co.sloDoneN) + " (" + fmt(Co.sloLeft) + " left). " : "")
          + "Those dates are not shown, because a finish date should be set only for courses that can already be read automatically, and that readable-course count is not computed yet."]), p([LIVE_WORDS.coursesData])],
        links: [["COR still needed", "#collect/outlines-blocked"], ["Courses List", "#coci-lookup/courses"]] })
    ];
    var unstamped = E.titles != null && E.stamped != null ? E.titles - E.stamped : null;
    var curate = [
      subjectsCard(M),
      checksCard({ key: "courses", list: "#coci-lookup/courses", title: "Courses and M-IDs", pill: "In progress",
        big: fmt(Cd.ready) + " of " + fmt(Cd.total), rest: [" cards the automatic check scores as ready (85 or better of 100)" + rescoreHeadline(Cd.credit)],
        sub: [fmt(Cd.review) + " need review, " + fmt(Cd.repair) + " need repair" + (M.doubtN ? "; " + fmt(M.doubtN) + " in doubt wait on you" : ""), M.doubtN ? "#coci-lookup/list/doubt" : "#coci-lookup/courses"],
        after: [meter(pct(Cd.ready, Cd.total), fmt(Cd.ready) + " of " + fmt(Cd.total) + " ready, " + Math.round(pct(Cd.ready, Cd.total)) + " percent")],
        defs: [["Why", "each common course carries one shared course ID (an M-ID), so a local course at any college points to the same course."],
          ["Finished when", "every card scores 90 or better on the automatic check, and every course on a program active in COCI sits under an M-ID."],
          ["Settled", "90 or better on the automatic check’s 0-100 score, from the data or from a person’s confirm. " + (Cd.at90 == null ? "The count at 90 is TBA" : fmt(Cd.at90) + " cards score 90 or better") + "; the headline counts 85 or better."],
          ["Scale", fmt(Cd.total) + " cards, each one common course and its local courses."],
          ["Owner", "the Courses bot, which also takes the in-doubt cards (the card goals, December 2, 2026)."]],
        stages: {
          Curate: [
            mappedCheck(M),
            { ref: "ready", name: "Every card scores ready", fig: figOf(Cd.ready, " of " + fmt(Cd.total)), meter: meterOf(Cd.ready, Cd.total, "cards ready"),
              line: fmt(Cd.review) + " need review and " + fmt(Cd.repair) + " need repair.",
              extra: rescoreLines(Cd.credit),
              next: "Jev as a second stage, a same-course yes or no on the top candidates; then SLOs and objectives in the score where the outcomes are on file.",
              act: [["The Courses List", "#coci-lookup/courses"]] },
            { ref: "doubt", name: "Every card whose common subject is in doubt ruled on", fig: M.doubtN == null ? ["TBA"] : figOf(M.doubtN, " to rule on"),
              line: "A card lands here when its catalog description points to another common subject, or only its TOP code does. A person assigns each to a common subject in the Courses List's side panel; a ruled card leaves the list at its next build.",
              act: [["Common subject in doubt", "#coci-lookup/list/doubt"]] }],
          Connect: [
            { ref: "mid", name: "Every program course under an M-ID", fig: ["TBA"],
              line: ["A once-through count of program courses with no shared course ID is not counted yet; the Courses List’s ", a("#coci-lookup/list/nomid", "Needs an M-ID filter"),
                " lists them. One known cause: " + fmt(M.missingMembership) + " cards are missing from the published list of which local courses belong to each shared course (a membership fix)."],
              next: "the pile mint’s next wave, 76 tutoring titles that name a subject, assigned under LSKL M9004.",
              act: [["Needs an M-ID filter", "#coci-lookup/list/nomid"]] }] },
        method: [p(["Of the " + fmt(Cd.total) + " cards, " + fmt(Cd.review) + " need review, " + fmt(Cd.repair) + " need repair, and " + fmt(Cd.notReady) + " are not ready. The " + fmt(Cd.ready) + " ready cards are those the automatic check scores 0.85 or better. The M-ID gap is a placeholder; it is not the older 2,362 of 8,912 figure, which this page does not show. " + (M.doubtN ? fmt(M.doubtN) + (M.doubtN === 1 ? " card waits" : " cards wait") + " on a person's ruling in the Common subject in doubt list." : "")]), p([LIVE_WORDS.courses])],
        links: [["Open the Courses List", "#coci-lookup/courses"], ["Needs an M-ID filter", "#coci-lookup/list/nomid"]] }),
      checksCard({ key: "exhibit", list: "#exhibits/list", title: "Exhibit titles", pill: "In progress",
        /* Sam's card goals (2026-12-02): "Drop 'held' from this card"; the held titles stay a job on the Jobs list. */
        big: fmt(E.stamped) + " of " + fmt(E.titles), rest: [" local titles reviewed and filed under one credential name"],
        sub: [fmt(E.noSubject) + " credentials have no common subject code", "#exhibits/list/nosubj"],
        after: [meter(pct(E.stamped, E.titles), fmt(E.stamped) + " of " + fmt(E.titles) + " reviewed, " + Math.round(pct(E.stamped, E.titles)) + " percent")],
        defs: [["Why", "colleges type their own exhibit titles into MAP, and each files under one credential name, so a credential counts once."],
          ["Finished when", "every local title is reviewed and filed under one credential name, and every credential carries a common subject code and skills."],
          ["Scale", fmt(E.titles) + " local titles under " + fmt(E.names) + " credential names."]],
        stages: {
          Curate: [
            { ref: "stamp", name: "A review stamp on every local title", fig: figOf(E.stamped, " of " + fmt(E.titles)), meter: meterOf(E.stamped, E.titles, "titles reviewed"),
              line: "The nightly run applies the rules, then the classifier settles the rest."
                + (E.fresh ? " The count holds " + plural(E.fresh, "title a person named", "titles a person named") + " since the last nightly build, which adds " + (E.fresh === 1 ? "it" : "them") + " to the reference next." : ""),
              next: "the Exhibits rename batch goes to a ruling.",
              act: [["Open Exhibits", "#exhibits/list"], ["Renamed titles", "#commons/lists/exhibits/renamed"]] },
            { ref: "old", name: "Every old title retired", fig: figOf(E.left, " old titles"),
              line: "A local wording the Commons still files under a shared name, though no college’s current MAP exhibit uses it any more; nothing breaks while it stays.",
              act: [["Old titles", "#exhibits/list/left"]] }],
          Connect: [
            { ref: "subject", name: "A common subject code on every credential", fig: figOf(E.noSubject, " with none"),
              line: M.noSubjectWas ? "That list was " + fmt(M.noSubjectWas.n) + " on " + monthDay(M.noSubjectWas.dayN) + "; now " + fmt(E.noSubject) + "." : "",
              act: [["No subject code", "#exhibits/list/nosubj"], ["The subjects list", "#commons/subjects"]] }] },
        method: [p(["The exhibit name list has " + fmt(E.names) + " names, " + fmt(E.names - K.of) + " more than the " + fmt(K.of) + " credentials on the Credentials card. Cleanup lists: ", a("#exhibits/list/nosubj", fmt(E.noSubject) + " with no common subject code"), "; ", a("#exhibits/list/left", fmt(E.left) + " old titles"),
          " (a local wording the Commons still files under a shared name, but no college’s current MAP exhibit uses it any more, usually because the college renamed or retyped it — for example, “Automotive Services Excellence (A5: Brakes) Certificate” sits under “ASE A5 — Brakes,” which current MAP titles already cover; nothing breaks while it stays); and ", a("#exhibits/renamed", fmt(E.renamed) + " renamed titles"),
          ". Of the " + fmt(E.titles) + " local titles, " + fmt(E.stamped) + " carry a review stamp, counting " + fmt(E.backlog) + " titles MAP carries with no entry yet."]), p([LIVE_WORDS.exhibit])],
        links: [["Open Exhibits", "#exhibits/list"], [fmt(E.left) + " old titles", "#exhibits/list/left"], ["No subject code", "#exhibits/list/nosubj"]] })
    ];
    var seg = [["rule", X.rule, "cmf-seg-rule"], ["ace", X.ace, "cmf-seg-ace"], ["cannot", X.cannot, "cmf-seg-cannot"]];
    function share(n) { return (n / X.rows * 100).toFixed(2) + "%"; }
    var crBar = el("div", { cls: "cmf-stack", role: "img", "aria-label": "Of " + fmt(X.rows) + " as of " + X.at + ": " + fmt(X.rule) + " the cleanup rule would settle, " + fmt(X.ace) + " waiting on ACE recommendation text, " + fmt(X.cannot) + " matching cannot clear" },
      seg.map(function (s) { return el("i", { cls: s[2], style: "width:" + (s[1] / X.rows * 100).toFixed(2) + "%" }); }));
    var crLegend = el("ul", { cls: "cmf-crlegend" }, [
      el("li", null, [el("span", { cls: "cmf-swatch cmf-seg-rule", "aria-hidden": "true" }), fmt(X.rule) + " a typographic cleanup rule would settle (" + share(X.rule) + "; a dry run, not yet applied)."]),
      el("li", null, [el("span", { cls: "cmf-swatch cmf-seg-ace", "aria-hidden": "true" }), fmt(X.ace) + " waiting on ACE’s recommendation text (" + share(X.ace) + "), which is saved now; matching it to these rows remains."]),
      el("li", null, [el("span", { cls: "cmf-swatch cmf-seg-cannot", "aria-hidden": "true" }), fmt(X.cannot) + " matching can’t clear (" + share(X.cannot) + "; " + fmt(X.cannotNoExhibit) + " worklist wordings with no exhibit, " + fmt(X.cannotTruncated) + " truncated or run-on, " + fmt(X.cannotNoId) + " with no exhibit id)."])
    ]);
    var skillsLeft = B.industry != null && B.skillsCreds != null ? B.industry - B.skillsCreds : null;
    /* The credit status each list can tell apart, in words (Sam, 2026-12-16: live counts, a list at a time, never one
       sum); a count the status file does not carry reads TBA. */
    function statusWords2(K, B) {
      function v(n) { return typeof n === "number" ? fmt(n) : "TBA"; }
      return "On the CPL list, " + v(K.credit) + " titles are articulated, " + v(K.rec_only) + " have a credit recommendation and no college yet, and " + v(K.potential) + " are potential. In the industry catalog, "
        + v(B.articulated) + " rows are articulated, " + v(B.exhibitOnly) + " have a MAP exhibit no college has articulated, and " + v(B.notInMap) + " are not in MAP.";
    }
    /* The Interconnectivity card's lists: each check's figure is its list's length. The integrations list is read. */
    var IC = integCounts(M);
    var CVC_LIVE = !!(IC && IC.rows.some(function (x) { return x.id === "cvc" && x.status === "live"; }));
    var PRIORITY = [
      "Program Pathways Mapper · the member directory opens on a college (?search=Bakersfield) and allows framing · each college’s own map site refuses automated reading · a program opens by address (Bakersfield: /pathway/welding-to-degree/?pt=map&year=2026), so a chip can link to it · pressing Share or Print answers 403 and then every map refuses that browser until its site data is cleared (checked 2026-11-27, in Firefox and Edge), so a map opens as a link, not in a frame, until PPM says otherwise · an access note was drafted October 17, 2026 and is not recorded as sent",
      CVC_LIVE ? "CVC Exchange · live · CPL Pathways course cards and the course sidebar say Listed on CVC · the visitor’s browser asks CVC’s course search for the one course, and nothing is stored"
        : "CVC Exchange · the students page allows framing · its course search (search.cvc.edu) asks automated readers to stay out, so the address for one course waits on CVC",
      "ASSIST · forbids framing (X-Frame-Options SAMEORIGIN), so it opens as a link until ASSIST names our site in its headers · its public lists of institutions and years answer; articulation agreements need an institutional API key, not yet requested"];
    /* The sign-in line is read from the census's sign-in rows (corCounts signin), never typed in (item 1a). */
    var SIGNIN = ((M.colleges || {}).cor || {}).signin || null;
    var BLOCKED = [
      "MAP CR ID · missing from the MAP report view we sync from · the MAP team is adding it"].concat(
      SIGNIN == null ? ["Curriculum systems behind sign-ins · TBA"]
        : SIGNIN.length ? ["Curriculum systems behind sign-ins (" + signinWords(SIGNIN) + ") · blocked"] : []);
    var APIS = [
      "MAP API, to port credentials and exhibits · planned",
      "Credential Engine ID (CTID) for credentials and credit recommendations · ask the MAP team’s lead for Credential Engine",
      "curriQunet/CurricUNET public report endpoints · work at CCSF",
      "eLumen catalog API (eLumen, a curriculum system some colleges use) · would help"];
    var connect = [
      checksCard({ key: "credentials", list: "#exhibits/list", title: "Credentials", pill: "Design",
        big: fmt(K.credit) + " of " + fmt(K.of), rest: [" credentials with at least one college giving credit"],
        /* Sam's card goals (2026-12-02): skills move to their own measure under the goal, off the headline's line; the
           line under the headline names the biggest gap, which has no count yet. */
        /* Sam, 2026-12-16: a live count in place of "not measured yet". */
        sub: [B.ctid == null || B.industry == null ? "A Credential Engine ID on each credential: TBA" : fmt(B.ctid) + " of " + fmt(B.industry) + " industry catalog rows carry a Credential Engine ID, the stable id", "#exhibits"],
        defs: [["Why", "one list, counted once per credential under one name and issuer, so a student sees how many colleges give credit, never only a yes or a no."],
          ["Finished when", "every credential is counted once, with a stable id, a credit status (potential, has a credit recommendation, or articulated) and skills."],
          /* The two lists are counted separately until they are merged, and never added (Sam, 2026-12-16). */
          ["Scale", "two lists, counted separately until they are merged. The CPL list holds " + fmt(K.of) + " titles across " + fmt(K.lines) + " articulation lines. The industry catalog holds " + fmt(B.industry) + " rows from " + fmt(B.issuers) + " issuers"
            + (B.inMap == null ? "." : ", " + fmt(B.inMap) + " of them in MAP, where the two lists overlap.")],
          ["The list", "will show how many colleges give credit, never only a yes-or-no badge, so a student does not assume their own college gives credit."]],
        stages: {
          Curate: [
            { ref: "colleges", name: "Colleges giving credit, counted once per credential", fig: figOf(K.credit, " of " + fmt(K.of)), meter: meterOf(K.credit, K.of, "credentials with a college giving credit"),
              line: fmt(K.one) + " at one college, " + fmt(K.two5) + " at 2–5, " + fmt(K.six10) + " at 6–10 and " + fmt(K.eleven) + " at 11 or more (max " + K.max + ").",
              act: [["The credential list", "#exhibits/list"]] },
            { ref: "status", name: "Each credential’s credit status", fig: figOf(K.credit, " articulated on the CPL list"),
              line: statusWords2(K, B) + " One count for each credential across both lists waits on a stable credential id and a link from each credential to its exhibits. Proposed: exhibits are the evaluations under each credential (one evaluation can carry one or more credit recommendations).",
              act: [["The credential list", "#exhibits/list"], ["Credit Recommendations", "#commons/lists/crs"]] }],
          Connect: [
            { ref: "skills", name: "Issuer-published skills on each credential", fig: figOf(B.skillsCreds, " of " + fmt(B.industry)), meter: meterOf(B.skillsCreds, B.industry, "industry credentials with skills"),
              line: "Issuer-published skills on " + fmt(B.skillsCreds) + " of " + fmt(B.industry) + " industry credentials so far.",
              next: "the ASE slice’s public copy on the Credential Catalog; then CompTIA, the American Welding Society, NCCER and military.",
              act: [["The ASE credentials", "#commons/lists/credentials/Automotive%20Service%20Excellence"]] }] },
        method: [p([fmt(K.of) + " is the count of titles filed under one name. " + fmt(K.credit) + " of them have at least one college giving credit: " + fmt(K.one) + " at one college, " + fmt(K.two5) + " at 2–5, " + fmt(K.six10) + " at 6–10, and " + fmt(K.eleven) + " at 11 or more (max " + K.max + "), across " + fmt(K.lines) + " articulation lines. " + statusWords2(K, B) + " The two lists are counted separately until they are merged; one count for each credential across both waits on a stable credential id and a link from each credential to its exhibits. ", a("#exhibits/list", "Open the list"), "."])],
        links: [["Open the credential list", "#exhibits/list"]] }),
      checksCard({ key: "cr", list: "#commons/lists/crs", title: "Credit Recommendations", pill: "In progress",
        /* Sam's card goals (2026-12-02): the November 19 settled figure is dropped. Until the cr_inventory table lands, the
           headline is the wordings the Commons tracks (kb/status/commons.json). Under the goal, the pair-match measure
           (Sam, 2026-12-16, D11: cr_pairs_matched and cr_pairs_open over kb/status/cr_pair_match.json). */
        big: R.settled == null ? "TBA" : fmt(R.settled) + " of " + fmt(R.wordings), rest: [" wordings the Commons tracks settled"],
        sub: ["The full inventory’s settled rows wait on the cr_inventory table", "#commons/lists/crs"],
        defs: [["Why", "one wording for each credit recommendation, so the same credit reads the same everywhere."],
          ["Finished when", "every CR row has one settled wording: MAP matches ACE, a logged light fix makes it match, or the difference is recorded with its cause."],
          ["Scale", fmt(X.rows) + " rows as of " + X.at + ": " + fmt(X.pairs) + " exhibit-plus-wording pairs and " + fmt(X.noExhibit) + " worklist wordings with no exhibit."]],
        stages: {
          Curate: [
            { ref: "settled", name: "One settled wording for every row", fig: [NOT_MEASURED], extra: [crBar, crLegend],
              line: "Colleges’ wording kept: a ruling said yes on November 19, and the 36 groups are recorded. In cases like POST Basic Academy the course-number link itself may be wrong, so the rule flags those links for a check.",
              next: "A curator works the top 50 groups first.",
              act: [["Wordings still open", "#commons/lists/crs/open"]] },
            { ref: "rule", name: "The cleanup rule applied", fig: figOf(X.rule, " rows"),
              line: "A typographic cleanup rule would settle them; it ran as a dry run and is not applied yet.",
              act: [["Open Credit Recommendations", "#commons/lists/crs"]] },
            { ref: "cannot", name: "Every row matching cannot clear, settled", fig: figOf(X.cannot, " rows"),
              line: fmt(X.cannotNoExhibit) + " worklist wordings with no exhibit, " + fmt(X.cannotTruncated) + " truncated or run-on, " + fmt(X.cannotNoId) + " with no exhibit id.",
              act: [["Wordings still open", "#commons/lists/crs/open"]] },
            { ref: "tracked", name: "The wordings the Commons tracks", fig: figOf(R.settled, " of " + fmt(R.wordings)), meter: meterOf(R.settled, R.wordings, "wordings settled"),
              line: fmt(R.rule) + " settled by a rule and " + fmt(R.curator) + " more by a curator. " + (R.fresh
                ? "The curator count reads the decisions table, " + plural(R.fresh, "decision", "decisions") + " newer than the last receipt among them."
                : "The count has not moved since " + X.since + ": human credit-recommendation curation is paused, and rule-settled counts grow only when a new rule ships."),
              act: [["Open Credit Recommendations", "#commons/lists/crs"]] }],
          Connect: [
            { ref: "ace", name: "ACE’s recommendation text matched to its rows", fig: figOf(X.ace, " rows wait"),
              line: "ACE’s recommendation text is saved; matching it to these rows remains.",
              next: "match the saved text to these rows.",
              act: [["Wordings still open", "#commons/lists/crs/open"]] }] },
        method: [p([fmt(X.rows) + " is " + fmt(X.pairs) + " exhibit-plus-wording pairs plus " + fmt(X.noExhibit) + " worklist wordings with no exhibit. This is the inventory that rules actually move; it is not in the tracker on main yet. Two other counts measure different things: " + fmt(X.crm) + " is the count in MAP’s Custom Reporting Module, and the Commons page today tracks a narrower set — " + fmt(R.settled) + " of " + fmt(R.wordings) + " wordings settled (" + fmt(R.rule) + " by a rule, " + fmt(R.curator) + " more by a curator). Those " + fmt(R.settled) + " have not moved since " + X.since + " because human credit-recommendation curation is paused, and rule-settled counts only grow when a new rule ships. The credit-recommendation line should later point at this " + fmt(X.rows) + "-row inventory. On the " + fmt(R.groups) + " groups: a ruling said yes on November 19 to keeping the colleges’ wording, and the 36 are recorded; each course-number link is flagged for a check. In the POST Basic Academy group, " + X.post.colleges + " colleges (" + X.post.rows + " rows) wrote “3 hours in Physical Training and Health Education (CSU GE Area E),” linked to C-ID AJ 110, whose official title is “Introduction to Criminal Justice.” In cases like POST Basic Academy the course-number link itself may be wrong, so the rule flags those links for a check. ", a("#commons/lists/crs/open", "Wordings still open"), "."]), p([LIVE_WORDS.cr])],
        links: [["Open Credit Recommendations", "#commons/lists/crs"], ["Name-check groups", "#commons/lists/crs/names"]] }),
      /* Every figure here is a count of a list (Sam's card goals, 2026-12-02: compute from the list, never literals): the
         integrations list (kb/status/cdc_integrations.json, built from kb/cdc_integrations.json) for the headline, the
         pill and the datasets check, and the card's own lists below for its other checks. */
      checksCard({ key: "interconnect", title: "Interconnectivity", pill: IC ? fmt(IC.of - IC.live) + " not live" : "TBA", pillCls: IC && IC.of > IC.live ? "cmn-pill-needs" : "cmn-pill-done",
        big: IC ? fmt(IC.live) + " of " + fmt(IC.of) : "TBA", rest: [" datasets on the integrations list live"],
        sub: [SIGNIN == null ? "Curriculum systems behind sign-ins: TBA" : SIGNIN.length
          ? plural(SIGNIN.length, "curriculum system", "curriculum systems") + " behind sign-ins: " + signinWords(SIGNIN)
          : "No curriculum system behind a sign-in", "#collect/integrations"],
        defs: [["Why", "each connection to another dataset or platform changes the Commons’ pace, its cost and the quality of what it holds."],
          ["Finished when", "every dataset on the integrations list is live or ruled not needed, and nothing on it is blocked."],
          ["Scale", (IC ? plural(IC.of, "dataset", "datasets") + " on the integrations list (" + fmt(IC.live) + " live" + (IC.of > IC.live ? ", " + statusWords(IC.by) : "") + "), " : "the integrations list TBA, ")
            + plural(BLOCKED.length, "blocked connection", "blocked connections") + " and " + plural(APIS.length, "API", "APIs") + " that would help."]],
        stages: { Connect: [
          /* Sam, 2026-11-27: "keep these as priorities on our Connections card", and "when it's all connected properly,
             we should be able to have chips like the cpl chip for each on our cards". What a runner read found that day
             (college-page-read runs 46064228996 and 46064419390, plan kb/college_reads/outside_tools_frame_check.json). */
          { ref: "priorities", name: "Priority connections for CPL Pathways cards", fig: CVC_LIVE ? figOf(PRIORITY.length - 1, " in progress, 1 live") : figOf(PRIORITY.length, " in progress"),
            extra: [el("ul", { cls: "cmf-list" }, PRIORITY.map(function (t) { return el("li", { text: t }); }).concat([
              el("li", { text: "The goal · a chip beside CPL on each course and program card for each one, as each connection comes in" })]))],
            act: [["The APIs", "#collect/apis"], ["Integrations", "#collect/integrations"]] },
          { ref: "blocked", name: "Every blocked connection cleared", fig: figOf(BLOCKED.length, " blocked"),
            extra: [el("ul", { cls: "cmf-list" }, BLOCKED.map(function (t) { return el("li", { text: t }); }))],
            act: [["COR still needed", "#collect/outlines-blocked"], ["Open Credit Recommendations", "#commons/lists/crs"]] },
          /* eLumen guest sign-in is no longer blocked (Sam, 2026-11-29): its line is the registry record's own words. */
          { ref: "elumen", name: "eLumen guest sign-in (eLumen, a curriculum system some colleges use)", fig: M.elumenGuest ? figOf(1, " " + M.elumenGuest.status) : ["TBA"],
            line: M.elumenGuest ? M.elumenGuest.page : "TBA: the eLumen guest sign-in ruling is not in the committed file.",
            act: [["COR still needed", "#collect/outlines-blocked"], ["Integrations", "#collect/integrations"]] },
          M.laOutlines ? { ref: "outlines", name: "Course outline of record (COR) libraries being connected", fig: figOf(M.laOutlines.status === "live" ? 0 : 1, M.laOutlines.status === "live" ? " waiting" : " " + M.laOutlines.status),
            line: [M.laOutlines.page + " ", a(M.laOutlines.url, "The district’s public library"), "."],
            act: [["Integrations", "#collect/integrations"], ["COR still needed", "#collect/outlines-blocked"]] } : null,
          { ref: "apis", name: "APIs that would help", fig: figOf(APIS.length, " to reach"),
            extra: [el("ul", { cls: "cmf-list" }, APIS.map(function (t) { return el("li", { text: t }); }))],
            act: [["The APIs", "#collect/apis"]] },
          { ref: "datasets", name: "Every dataset on the integrations list live", fig: IC ? figOf(IC.live, " of " + fmt(IC.of) + " live") : ["TBA"], meter: IC ? meterOf(IC.live, IC.of, "datasets live") : null,
            extra: IC ? [el("ul", { cls: "cmf-list", id: "cmf-integ-list" }, IC.rows.map(function (x) { return el("li", { "data-integration": x.id, text: x.name + " · " + x.status }); }))] : [],
            line: IC ? "" : "TBA: the integrations list (kb/status/cdc_integrations.json) could not be read.",
            act: [["Integrations", "#collect/integrations"], ["The data dictionary", "#collect/dictionary"]] }] },
        method: [p(["ACE recommendation text, from the CreditRecommendation column, is saved; matching it to its rows remains. That is the " + fmt(X.ace) + "-row wait on the Credit Recommendations card. The MAP CR ID is missing from the MAP report view we sync from; the MAP team is adding it. " + (M.laOutlines ? M.laOutlines.page + " " : "") + "" + (M.elumenGuest ? M.elumenGuest.page + " " : "") + "CourseLeaf CIM at Pasadena sits behind sign-ins. The MAP API would port credentials and exhibits to the MAP team’s new exhibit module; that work is planned. Ask the MAP team’s lead for Credential Engine whether COBI gets Credential Engine IDs (CTIDs) minted under its own org when it publishes, for credentials and for credit recommendations. " + fmt(M.building.ctid) + " of " + fmt(M.building.industry) + " catalog rows have a Credential Engine ID (CTID) today. Public report endpoints for curriQunet/CurricUNET would help; work on those is under way at City College of San Francisco. An eLumen catalog API would also help. The JST education section holds non-military certifications, CCC courses, and assessments; MAP stores that section, and COBI doesn’t use it yet. COCI, the Chancellor’s Office curriculum inventory, is already integrated; ask the Chancellor’s Office for an API or a full extract with SLOs and objectives. Today’s extract has descriptions only: as of " + ASKED.noDescription.at + ", " + fmt(ASKED.noDescription.n) + " courses active in COCI had none, and retired courses are marked inconsistently. A public course outline link is on file for " + fmt(Cl.outlineLinks) + " of " + fmt(Cl.registry) + " colleges. " + fmt(X.cannotNoExhibit) + " worklist wordings have no peer-articulation exhibit ID."])],
        links: [] })
    ];
    /* Item 4 (Sam, 2026-11-21: "check every card sits under the right one"): Credentials and Credit Recommendations are
       curated references, one name per credential and one wording per recommendation, so they sit under Curate;
       Connect keeps the connections to other datasets and platforms. */
    var g = function (c) { return cardLiveFail(M, withGoal(M, c)); };
    /* The three Collect cards (Sam, 2026-12-03, 6:58 AM PT, superseding the Dec 2 "Collect as a bottom bar" reading):
       drawn as cards again, and their specs also feed the Collect view's tabs, which open in a bottom bar on a click. */
    return { specs: collect, collect: collect.map(function (s) { return collectFigure(g(checksCard(s))); }), curate: curate.concat(connect.slice(0, 2)).map(g), connect: connect.slice(2).map(g), plan: g(planCard(M)) };
  }

  function group(id, name, list) {
    return el("section", { cls: "cmf-group", "aria-labelledby": "cmf-g-" + id, "data-group": id, "data-name": name }, [el("h3", { cls: "cmf-group-h", id: "cmf-g-" + id, text: name }),
      el("p", { cls: "cmf-group-total", id: "cmf-gt-" + id, role: "status" }),
      el("div", { cls: "cmf-group-cards" }, list)]);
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
  var CARD_TAB = { colleges: "catalogs", programs: "programs", "courses-data": "outlines" };   /* the tab a Collect card's figure opens */
  /* The tab a Collect card's link opens, from where the link points; null leaves the link alone (another tab's work,
     the card's own fold, a page outside COBI). */
  function cviewTab(href, card) {
    var h = String(href || "");
    if (/^#commons\/bar\//.test(h)) { var v = barParse(h); return v ? (barTabOk(v.tab) ? v : { tab: CARD_TAB[card] || "colleges", sub: "", college: "", tail: "" }) : null; }
    var m = /^#collect\/college\/([^\/?#]+)$/.exec(h);
    if (m) return { tab: CARD_TAB[card] || "colleges", sub: "", college: decodeURIComponent(m[1]), tail: "" };
    if (/^#coci-lookup/.test(h)) return { tab: "outlines", sub: "", college: "", tail: "" };
    if (/^#program-requirements/.test(h)) return { tab: "programs", sub: "", college: "", tail: "" };
    /* Every other College Data Collection address opens the same view in the bar (commons.js collectToBar). */
    if (/^#collect(\/|$)/.test(h)) return barParse(collectToBar(h));
    return null;
  }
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
  /* A Collect card's headline figure is the link to its tab (a figure card opens what it counts, Sam, 2026-11-05). */
  function collectFigure(art) {
    var k = art.getAttribute("data-key"), big = art.querySelector(".cmf-headline .cmf-big");
    if (!CARD_TAB[k] || !big || big.closest("a")) return art;
    var link = el("a", { href: "#commons/bar/" + CARD_TAB[k], cls: "cmf-big-link", "data-cview": CARD_TAB[k] });
    big.parentNode.insertBefore(link, big); link.appendChild(big);
    return art;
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
    return u ? "#" + String(u).replace(/^#/, "") : PAGE.cur && PAGE.cur.key() ? "#commons/card/" + encodeURIComponent(PAGE.cur.key()) : "#commons";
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
    if (k === "outlines") return "Outlines" + (f && f.nothing != null ? ", " + fmt(f.nothing) + " nothing loaded" : "");
    if (k === "sources") return "Sources" + (f ? ", " + fmt(f.rows) : "");
    return "More";
  }
  function barAsOf(M) {
    var ms = stampMs(M.cdcWritten);
    return ms == null ? "As of: TBA" : "As of " + shortDay(ptDay(ms)) + ", " + ptTime(ms) + " PT (kb/status/commons_data.json)";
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
      el("thead", null, [el("tr", null, cols.map(function (c) { return el("th", { scope: "col", text: c[0] }); }))]),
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
    kids.push(a("#commons/bar/colleges/college/" + encodeURIComponent(c.slug), "Open " + c.name + "'s College Data Collection row"));
    return p(kids, "cmf-cview-college-line");
  }
  /* Over College Collections no job is read, so in place of what waits on whom the tab says what 100% means for its card. */
  function barGoal(card) { var G = ((((CBAR.M || {}).goals || {}).cards || {})[card] || {}).goal; return G ? p([el("strong", { text: "100% means:" }), " " + G], "cmn-sub cmf-bargoal") : null; }
  function barMarks(k) { return CBAR.M && CBAR.M.lean ? barGoal(BAR_SPEC[k] || "colleges") : el("p", { cls: "cmf-cardmarks", "data-card-marks": BAR_SPEC[k] || "colleges" }); }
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
      p([el("strong", { text: "Catalog data collected by college, weakest first. " }), "Each cell reads collected of needed."], "cmf-coverage-h"),
      barTable("Catalog data collected by college, weakest first", [["College", "24%"], ["All four", "18%"], ["Programs", "15%"], ["Program outcomes", "15%"], ["Course SLOs", "14%"], ["Course objectives", "14%"]], body)]);
  }
  /* A Collect line's tab: the card's headline, then one row per college (the card keeps its checks, hand-overs and
     goal, so no hand-over is drawn twice). Outlines leads with the colleges that have nothing loaded. */
  function barSpecPanel(M, tab, specs) {
    var o = specs.filter(function (x) { return x.key === BAR_SPEC[tab]; })[0], C = M.cdc;
    if (!o) return [p(["TBA: this tab's figures could not be read."])];
    var kids = [barMarks(tab), p([el("strong", { cls: "cmf-big", text: o.big }), el("span", { cls: "cmf-rest" }, o.rest)], "cmf-headline")];
    if (tab === "outlines" && C && C.nothing) {
      var N = C.nothing;
      kids.push(el("div", { cls: "cmf-cview-nothing cmf-land", "data-nothing": String(N.length) }, [
        p([el("strong", { text: "Nothing loaded: " }), plural(N.length, "college has", "colleges have") + " no SLOs and no objectives loaded on any course in its programs active in COCI" + (N.length ? ":" : ".")]),
        N.length ? el("ul", { cls: "cmf-need-list" }, N.map(function (c) {
          return el("li", { "data-nothing-why": c.why_kind || "unknown", "data-partial": c.partial ? "yes" : null },
            [a(toBar("#collect/college/" + c.slug), c.name, "cmf-need-t"), ": " + c.why + (c.partial ? "; " + c.partial : "") + "."]);
        })) : null]));
    }
    if (!C) return kids.concat([p(["TBA: College Data Collection's own lists could not be loaded on this page."])]);
    var pick = barCollege(M), rows = pick ? [pick] : C.rows;
    function name(r) { return el("th", { scope: "row" }, [a(toBar("#collect/college/" + r.slug), r.name)]); }
    if (tab === "catalogs" && M.coverage) kids.push(coverageTable(M.coverage, pick));
    if (tab === "catalogs") kids.push(barTable("Catalogs by college", [["College", "34%"], ["Catalog", "26%"], ["Catalog year", "14%"], ["Fix", "26%"]],
      rows.map(function (r) { return el("tr", { "data-college": r.slug }, [name(r), el("td", { text: stateWords(r.catalog) }), el("td", { text: r.year || "TBA" }), el("td", { text: r.fix || "" })]); })));
    if (tab === "programs") {
      /* Not complete yet in three columns (S811): what is left to collect, what is collected with its gap noted, and
         what is set aside for the college to confirm, each from the nightly gap census; the line above says its day. */
      var censusMs = C.raw && C.raw.census_live && C.raw.census_live.at ? stampMs(C.raw.census_live.at) : null;
      kids.push(p([el("strong", { text: "Not complete yet, in three groups. " }), "Still to pass has no collected record yet. Collected with a gap has a record with its gap noted. Set aside is active in the state's curriculum inventory and not printed in the college's current catalog, for the college to confirm. The three come from the nightly gap census" + (censusMs != null ? " of " + shortDay(ptDay(censusMs)) : "") + "."], "cmf-notdone-h"));
      kids.push(barTable("Programs by college", [["College", "28%"], [BAR_PROG_COL, "24%"], [BAR_NOT_DONE[0], "16%"], [BAR_NOT_DONE[1], "16%"], [BAR_NOT_DONE[2], "16%"]],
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
    if (!M.cdc || !CDC()) return [p(["TBA: College Data Collection's own lists could not be loaded on this page."])];
    return [el("div", { cls: "cmf-cview-cdc", id: "cmf-cview-cdc-colleges", "data-cdc-host": "colleges" })];
  }
  /* The figures that fold into the Commons cards by each card's mission; a figure no card's mission fits stays in the
     bar (Sam, 2026-12-04). Each folded figure opens what it counts in the bar. Programs active in COCI complete is already the
     Programs card's own headline, from the same program records, so it is drawn once there. */
  var CDC_FOLD = [[/^Collected$/, "colleges"], [/^Not collected yet$/, "colleges"], [/^Collection freshness$/, "colleges"], [/^Needs a .*re-read$/, "colleges"],
    [/^Program requirements passing$/, "programs"], [/^Programs still to pass$/, "programs"],
    [/^Colleges with collected student learning outcomes/, "courses-data"], [/^Student learning outcome \(SLO\) read waiting$/, "courses-data"], [/^APIs connected$/, "interconnect"]];
  var CDC_ON_CARD = /^Programs active in COCI complete$/;
  function cdcFoldCard(label) { var hit = CDC_FOLD.filter(function (f) { return f[0].test(label); })[0]; return hit ? hit[1] : null; }
  function cdcBarTile(t) { return !cdcFoldCard(t.l) && !CDC_ON_CARD.test(t.l); }
  /* What a figure opens in the bar: a figure that counts colleges opens them in the Colleges tab; one of College Data
     Collection's views opens it in More; a figure summed over every college opens its by-college tab. */
  function cdcTileHref(t, f) {
    if (f) return "#commons/bar/colleges/" + f;
    if (t.f) return "#commons/bar/colleges/" + t.f;
    if (t.open && t.open.f) return "#commons/bar/colleges/" + t.open.f;
    if (t.view) return "#commons/bar/more/" + t.view;
    return /program/i.test(t.l) ? "#commons/bar/programs" : "#commons/bar/colleges";
  }
  function cdcFolds(M) {
    var X = CDC(), C = M.cdc, out = {};
    if (!X || !C || !C.cm || typeof X.tiles !== "function") return out;
    var T = [];
    try { T = X.tiles(C.cm).filter(Boolean); } catch (e) {
      /* A fault in tiles() shows as TBA on each card that folds a figure, never as figures that silently vanish. */
      CDC_FOLD.forEach(function (f) { var k = f[1]; if (!out[k]) out[k] = [{ l: "College Data Collection's figures", v: "TBA", tba: true, d: "they could not be drawn" }]; });
      return out;
    }
    T.forEach(function (t) { var k = cdcFoldCard(t.l); if (k) (out[k] = out[k] || []).push(t); });
    return out;
  }
  function cdcFig(t) {
    var kids = [el("span", { cls: "cmf-cdc-l", text: t.l + ": " })];
    if (t.v === "TBA" || t.tba) kids.push(el("span", { text: "TBA" + (t.d ? " (" + t.d + ")" : "") }));
    else if (t.parts) t.parts.forEach(function (q, i) {
      if (i) kids.push(", ");
      var words = fmt(q[1]) + " " + (q[2] || q[0]);
      kids.push(q[1] ? el("a", { href: cdcTileHref(t, q[0]), cls: "cmf-cdc-fig", "data-cview-fold": q[0], text: words }) : el("span", { text: words }));
    });
    else kids.push(el("a", { href: cdcTileHref(t), cls: "cmf-cdc-fig", "data-cview-fold": t.f || t.view || "", text: t.v }));
    return el("li", { "data-cdc-tile": t.l }, kids);
  }
  /* Each card's folded figures, one list under its headline. */
  function foldCdc(cardsEls, M) {
    var F = cdcFolds(M);
    cardsEls.forEach(function (art) {
      var k = art.getAttribute("data-key"), T = F[k];
      if (!T || !T.length || art.querySelector(".cmf-cdc-figs")) return;
      var box = el("div", { cls: "cmf-cdc-figs", "data-cdc-figs": k }, [
        el("p", { cls: "cmf-cdc-h", text: "From College Data Collection" }),
        el("ul", { cls: "cmf-cdc-list" }, T.map(cdcFig))]);
      var h = art.querySelector(".cmf-headline");
      if (h && h.parentNode) h.parentNode.insertBefore(box, h.nextSibling); else art.appendChild(box);
    });
  }
  /* The page gives up the side panel's width while College Data Collection's panel is open beside it. */
  function cdcBeside(w) {
    var pg = document.querySelector(".cmf-page") || document.getElementById("tab-commons");   /* over College Collections, the lists and the bar both give way */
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
    X.embed(host, { route: CBAR.sub, college: CBAR.college ? CBAR.college + (CBAR.tail ? "/" + CBAR.tail : "") : "", fresh: fresh, data: CBAR.M && CBAR.M.cdc ? CBAR.M.cdc.raw : null,
      keep: cdcBarTile, beside: cdcBeside, onAddress: cdcMoved, navOnly: CBAR.tab === "more" && !CBAR.sub });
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
    if (!H) return [p(["TBA: the hunt rows (kb/status/collect_hunts.json) could not be read."])];
    var pick = barCollege(M), rows = pick ? H.rows.filter(function (r) { return r.college === pick.name; }) : H.rows;
    var at = huntAt(H);
    if (at) rows = [at].concat(rows.filter(function (r) { return r !== at; }));   /* the row the address names leads */
    return [at ? p(["Opened at one row, marked below: " + (at.college || "Statewide") + ", " + String(at.kind || "a hunt").replace(/_/g, " ")
        + (at.found_on ? ", found " + longDay(at.found_on) : "") + ". ", a("#commons/bar/sources", "Show every row")], "cmf-hunt-at-line") : null,
      barMarks("sources"),
      p([el("strong", { cls: "cmf-big", text: fmt(H.rows.length) }), el("span", { cls: "cmf-rest" }, [" hunt rows: one per source COBI cannot read, each with its reason, owner and recheck date"])], "cmf-headline"),
      HU ? p(["Reading them frees " + plural(HU.frees, "course", "courses") + "; " + fmt(HU.due) + " due for a recheck" + (HU.due ? " (" + HU.dueBy + ")" : "") + ". ", a(toBar("#collect/hunts"), "Open every hunt row")]) : null,
      pick ? p([plural(rows.length, "row names", "rows name") + " " + pick.name + "."]) : null,
      rows.length ? barTable("Hunt rows", [["College", "20%"], ["Reason", "40%"], ["Owner", "24%"], ["Recheck", "16%"]],
        rows.map(function (r) {
          var here = r === at;
          return el("tr", { id: huntRowId(r.key), "data-hunt": r.key || null, "aria-current": here ? "true" : null, cls: here ? "cmf-hunt-at" : null }, [
            el("th", { scope: "row", id: here ? "cmf-hunt-at-h" : null, tabindex: here ? "-1" : null, text: r.college || "TBA" }), el("td", { text: r.reason || "" }), el("td", { text: r.owner || "" }), el("td", { text: r.recheck_on || "TBA" })]);
        })) : null];
  }
  /* One hunt row's address (#commons/bar/sources/<row key>): a page that names a row (the Exhibits re-analysis, for one)
     opens the Sources tab at it. A key no row holds opens the tab as usual. */
  function huntAt(H) {
    var k = CBAR.tab === "sources" ? CBAR.sub : "";
    return k && H && H.rows ? H.rows.filter(function (r) { return r.key === k; })[0] || null : null;
  }
  function huntRowId(k) { return k ? "cmf-hunt-" + String(k).replace(/[^A-Za-z0-9_-]/g, "-") : null; }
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
  function barMorePanel(M, specs) {
    var c = specs.filter(function (x) { return x.key === "colleges"; })[0];
    var cdc = c ? (c.stages.Collect || []).filter(function (x) { return x && x.ref === "cdc-credentials"; }) : [];
    var Cl = M.colleges || {};
    OPEN["cbar-more"] = OPEN["cbar-more"] || { Collect: true };
    return [p([el("strong", { text: "Credentials: " }), NOT_MEASURED + ". College Data Collection holds no count of credentials by college yet."]),
      cdc.length ? checksBody("cbar-more", { stages: { Collect: cdc } }) : null,
      p([el("strong", { text: "More collection detail. " }), "The ", a("#commons/bar/colleges", fmt(Cl.total) + "-college list"), " sits in the Colleges tab; each view below opens here."], "cmf-line"),
      el("div", { cls: "cmf-cview-cdc", id: "cmf-cview-cdc-more", "data-cdc-host": "more" })];
  }
  function barPanels(M) {
    var specs = cards(M).specs;
    var out = {};
    BAR_TABS.forEach(function (t) {
      var k = t[0], kids = k === "colleges" ? barCollegesPanel(M) : k === "sources" ? barSourcesPanel(M) : k === "more" ? barMorePanel(M, specs) : barSpecPanel(M, k, specs);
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
      /* Each tab leads with its own h3, so a check's h4 follows one (the bar's h2 is the head line). */
      box.appendChild(el("h3", { cls: "cmf-cview-ph", text: t[1] }));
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
    if (drawn || cdcMove || !CDC_TABS[CBAR.tab]) mountCdc();
    drawMarks();
    sizeBar(CBAR.h);
    setBarAddress(!!o.push && !was);
    var f = o.focus || o.focusTab ? document.getElementById("cmf-cview-tab-" + CBAR.tab) : null;
    if (f && f.focus) f.focus();
    else if (CBAR.tab === "sources" && CBAR.sub && drawn) showHuntAt();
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
    drawMarks();
    mountCdc();
    if (fid) { var g = document.getElementById(fid); if (g && g.focus) g.focus(); }
    if (CBAR.open && CBAR.tab === "sources" && CBAR.sub) showHuntAt(true);   /* a redraw keeps the named row in sight */
    return true;
  }

  /* ── the page ── */
  var onResize = null;
  function render(root, M, opts) {
    opts = opts || {};
    ensureCss();
    migrate();
    root.removeAttribute("style");
    root.textContent = "";
    var all = [];
    var C = cards(M);
    all = C.collect.concat(C.curate, C.connect, [C.plan]);
    foldCdc(all, M);
    /* The card collapse (cmf-folded; not the fold in place at #commons/card/<key>, which is navigation). */
    function setFold(card, folded) {
      card.classList.toggle("cmf-folded", folded);
      card._fold.textContent = folded ? "Expand" : "Collapse";
      card._fold.setAttribute("aria-expanded", folded ? "false" : "true");
      card._fold.setAttribute("aria-label", (folded ? "Expand " : "Collapse ") + (card._title || ""));
    }
    function keepOne(c) { keepCardFold("front", c.getAttribute("data-key"), c.classList.contains("cmf-folded")); }
    function syncAll() {
      var btn = head.querySelector("#cmf-all");
      if (btn) btn.textContent = all.every(function (c) { return c.classList.contains("cmf-folded"); }) ? "Expand all" : "Collapse all";
    }
    /* The page's control writes every card's key; after it, a card's own control writes its key alone. */
    var head = header(M, function () {
      var every = all.every(function (c) { return c.classList.contains("cmf-folded"); });
      all.forEach(function (c) { setFold(c, !every); keepOne(c); });
      syncAll();
    });
    function wire(c) {
      c._fold.addEventListener("click", function () { setFold(c, !c.classList.contains("cmf-folded")); keepOne(c); syncAll(); });
      /* A Jobs link that jumps here opens the card first (item 1), and keeps that card expanded. */
      c._unfold = function () { if (c.classList.contains("cmf-folded")) { setFold(c, false); keepOne(c); syncAll(); later(); } };
    }
    all.forEach(function (c) {
      setFold(c, cardCollapsed("front", c.getAttribute("data-key")));
      wire(c);
    });
    var B = M.building;
    var wrap = el("div", { cls: "cmn-wrap cmf" }, [
      head,
      eta(M),
      el("div", { cls: "cmf-groups", id: "cmf-groups" }, [C.collect.length ? group("collect", "Collect", C.collect) : null, group("curate", "Curate", C.curate), group("connect", "Connect", C.connect)]),
      el("div", { cls: "cmf-planrow", id: "cmf-planrow" }, [C.plan]),
      p([el("strong", { text: "Building. " }), "Skills — issuer-published skills on " + fmt(B.skillsCreds) + " credentials so far. Also underway: " + fmt(B.industry) + " industry credentials from " + fmt(B.issuers) + " issuers, and a deeper outcomes read (" + fmt(B.outcomes) + " outcomes from " + fmt(B.outcomeCourses) + " courses at " + fmt(B.outcomeColleges) + " colleges so far)."], "cmf-line"),
      p([el("strong", { text: "More collection detail. " }), "The ", a("#commons/bar/more", fmt(M.colleges.total) + "-college list"), ", districts, the data dictionary, APIs, sharing, and integrations move here from the old College Data Collection page."], "cmf-line"),
      p(["Scorecard (coverage and student outcomes) fills in here once both are built."], "cmf-line cmf-muted")
    ]);
    /* The fold in place (#commons/card/<key>): the page shows the trail and one card, in a view beside the page's
       own; the page is hidden, never removed, so a late live read still redraws a card behind the fold. */
    var foldView = el("section", { cls: "cmn-wrap cmf cmf-foldview", id: "cmf-foldview", hidden: true, "aria-label": "One Commons card" });
    /* The Jobs sidebar comes first in reading order (on a phone it sits above the page); from 900px up it takes the
       right-hand column beside the page. */
    var pageEl = el("div", { cls: "cmn-page cmf-page cmf-withjobs" + (JOBS_W.closed ? " cmf-jobs-off" : "") }, [jobsSidebar(M, opts), el("div", { cls: "cmf-main" }, [wrap, foldView])]);
    CBAR.M = M; CBAR.noted = opts.onBar || null; CBAR.open = false; CBAR.tab = "colleges"; CBAR.sub = ""; CBAR.college = ""; CBAR.tail = ""; CBAR.h = 0;   /* a new draw is a new visit */
    root.appendChild(pageEl);
    /* A Collect card's figure or College Data Collection link opens the Collect detail view in a bottom bar on this page
       (Sam, 2026-12-03, 6:58 AM PT: a click that opens a new view opens it in a side or bottom bar, never another page).
       The card's own title still folds the page to it; an in-page jump and a link outside COBI are left alone. */
    pageEl.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var l = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      var art = l && l.closest(".cmf-card[data-key]");
      if (!art || l.classList.contains("cmf-card-tl") || l.hasAttribute("data-onpage")) return;
      if (!CARD_TAB[art.getAttribute("data-key")] && !l.hasAttribute("data-cview-fold")) return;
      var v = cviewTab(l.getAttribute("href"), art.getAttribute("data-key"));
      if (!v) return;
      e.preventDefault();
      openBar(v.tab, { push: true, focus: true, college: v.college, sub: v.sub || "", tail: v.tail || "" });
    });
    drawMarks();   /* the cards' marks and the column totals, from the Priority List just drawn (PR C2) */
    sizeJobs(pageEl, jobsWidth());
    drawRail(JOBS.items);
    var F = { key: "", mark: null, was: false };
    function byKey(k) { return all.filter(function (c) { return c.getAttribute("data-key") === k; })[0] || null; }
    /* The folded card: open whatever its own Collapse said, its Collapse hidden, its title plain text. */
    function focalize(c) {
      c.classList.add("cmf-focal");
      c.style.minHeight = "";
      var tl = c.querySelector(":scope > .cmf-card-head .cmf-card-tl");
      if (tl) { c._tl = tl; tl.parentNode.replaceChild(document.createTextNode(c._title), tl); }
    }
    function plainAgain(c) {
      c.classList.remove("cmf-focal");
      var h = c.querySelector(":scope > .cmf-card-head .cmf-card-t");
      if (c._tl && h) { h.textContent = ""; h.appendChild(c._tl); }
      c._tl = null;
    }
    function foldTo(key) {
      var c = byKey(key);
      if (!c || !c._list) return false;
      if (F.key === key) return true;
      if (F.key) unfold();
      F.key = key; F.was = c.classList.contains("cmf-folded");
      if (F.was) setFold(c, false);
      F.mark = document.createComment("cmf-fold");
      c.parentNode.insertBefore(F.mark, c);
      foldView.textContent = "";
      foldView.appendChild(el("nav", { cls: "cmf-trail", "aria-label": "Trail" }, [
        /* The trail's first link is the folded view's h2, as the page's own "CPL Commons" is, so the card's h3 follows an
           h2 (npm run a11y, S730: the fold hid the only h2 and the headings skipped h1 to h3). */
        el("h2", { cls: "cmf-trail-h" }, [el("a", { href: "#commons", "data-fold-home": key, text: "CPL Commons: all cards", "aria-label": "Back to every Commons card" })]),
        " ", el("span", { cls: "cmf-trail-here", "aria-current": "page", text: "/ " + c._title }), " ",
        el("a", { href: c._list, cls: "cmf-trail-list", text: "Open the full list", "aria-label": "Open the full " + c._title + " list" })]));
      foldView.appendChild(c);
      wrap.setAttribute("hidden", "");
      foldView.removeAttribute("hidden");
      focalize(c);
      return true;
    }
    function unfold() {
      if (!F.key) return null;
      var c = byKey(F.key);
      if (c) {
        plainAgain(c);
        if (F.mark && F.mark.parentNode) F.mark.parentNode.replaceChild(c, F.mark);
        if (F.was) setFold(c, true);
      }
      wrap.removeAttribute("hidden");
      foldView.setAttribute("hidden", "");
      foldView.textContent = "";
      F.key = ""; F.mark = null;
      later();
      return c;
    }
    PAGE.cur = { to: foldTo, home: unfold, key: function () { return F.key; }, view: foldView };
    /* Equal cards without empty space (COBIx's review of #3554): every expanded card takes the height of the tallest
       one at its clamped length, measured, so the rows line up across Collect / Curate / Connect. A card whose method
       is open grows on its own; a folded card and a phone's single column keep their own height. */
    /* Row by row: the nth card of each group shares a row, so each row takes its own tallest card and the next row
       still starts level across the three columns. */
    var groupsEl = wrap.querySelector(".cmf-groups");
    function tracks(n) {
      var t = n && window.getComputedStyle ? window.getComputedStyle(n).gridTemplateColumns : "";
      return t && t !== "none" ? t.trim().split(/\s+/).length : 0;
    }
    var rows = [];
    for (var rk = 0; rk < Math.max(C.collect.length, C.curate.length, C.connect.length); rk++) rows.push([C.collect[rk], C.curate[rk], C.connect[rk]].filter(Boolean));
    function equalize() {
      all.forEach(function (c) { c.style.minHeight = ""; });
      if (F.key) return;   /* folded to one card: it keeps its own height */
      /* Rows are real only while the groups sit three across, each one card wide; once they wrap (a tablet, a phone)
         or a group goes two cards wide (a very wide screen), cards keep their own height (COBIx on #3554). */
      if (tracks(groupsEl) !== groupsEl.querySelectorAll(".cmf-group").length || !groupsEl.querySelectorAll(".cmf-group-cards").length
        || Array.prototype.some.call(groupsEl.querySelectorAll(".cmf-group-cards"), function (g) { return tracks(g) !== 1; })) return;
      rows.forEach(function (row) {
        var open = row.filter(function (c) { return !c.classList.contains("cmf-folded"); });
        /* A card with a stage open grows on its own; the row keeps the height of its cards at the top section. */
        var basis = open.filter(function (c) { return !c.classList.contains("cmf-unclamped") && !c.querySelector(".cmf-stage-b[aria-expanded='true']"); });
        var max = 0;
        (basis.length ? basis : open).forEach(function (c) { max = Math.max(max, c.offsetHeight || 0); });
        if (max) open.forEach(function (c) { c.style.minHeight = max + "px"; });
      });
    }
    var queued = false;
    function later() {
      if (queued) return;
      queued = true;
      (window.requestAnimationFrame || setTimeout)(function () { queued = false; equalize(); });
    }
    wrap.addEventListener("click", function (e) { if (e.target && e.target.closest && e.target.closest(".cmf-fold, #cmf-all, .cmf-more, .cmf-stage-b, a[data-onpage]")) later(); });
    wrap.addEventListener("toggle", later, true);   // a method toggle does not bubble; the capture phase still sees it
    if (onResize) window.removeEventListener("resize", onResize);   // a redraw replaces the last page's listener
    onResize = later;
    window.addEventListener("resize", onResize);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(later, function () {});
    /* A card drawn again from the model (redrawCards) takes its old one's place: the fold, an open "...(more)" and the
       focus inside it carry over, the stages keep what is open (OPEN), and the rows measure again. A card whose words
       and figures did not change stays as it is. */
    function sig(c) {
      var parts = [];
      Array.prototype.forEach.call(c.querySelectorAll(".cmf-livefail"), function (n) { parts.push(n.getAttribute("data-live-fail") || ""); });
      Array.prototype.forEach.call(c.querySelectorAll(".cmf-headline, .cmf-goal, .cmf-subline, .cmf-body, .cmf-more-body, .cmf-links"), function (n) { parts.push(n.textContent); });
      /* The marks are drawn from the Priority List after the card (drawMarks), never part of what the card's figures say. */
      /* The collapse word names the card's state, never its figures, so it never redraws a card either. */
      Array.prototype.forEach.call(c.querySelectorAll("[aria-label]"), function (n) { if (!n.closest(".cmf-cardmarks") && !n.classList.contains("cmf-fold")) parts.push(n.getAttribute("aria-label")); });
      return parts.join("\n");
    }
    M._swap = function (nu) {
      var k = nu.getAttribute("data-key"), i = -1;
      all.forEach(function (c, j) { if (c.getAttribute("data-key") === k) i = j; });
      var old = i < 0 ? null : all[i];
      /* A page drawn again since (a new boot) has its own cards: a late read for the old one changes nothing. */
      if (!old || !old.parentNode || !document.documentElement.contains(old) || sig(old) === sig(nu)) return false;
      var ob = old.querySelector(":scope > .cmf-x > .cmf-more"), nb = nu.querySelector(":scope > .cmf-x > .cmf-more");
      if (ob && nb && ob.getAttribute("aria-expanded") === "true") nb.click();
      var f = document.activeElement, sel = null;
      if (f && f !== document.body && old.contains(f)) {
        var ac = f.getAttribute("aria-controls");
        sel = f === ob ? nb : f === old._fold ? nu._fold : f.id ? nu.querySelector("#" + f.id.replace(/([^\w-])/g, "\\$1"))
          : ac ? nu.querySelector('[aria-controls="' + ac.replace(/(["\\])/g, "\\$1") + '"]') : null;
      }
      old.parentNode.replaceChild(nu, old);
      all[i] = nu;
      rows.forEach(function (r) { var j = r.indexOf(old); if (j >= 0) r[j] = nu; });
      setFold(nu, old.classList.contains("cmf-folded"));
      wire(nu);
      if (F.key === k) focalize(nu);
      if (sel && sel.focus) sel.focus();
      later();
      return true;
    };
    syncAll();
    later();
    return wrap;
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
    var codesRead = lean ? null : codesLoad(), nosubjRead = lean ? null : nosubjLoad();   /* Sam's subject rulings on no-subject credentials and the worklist they rule on */
    var doubt = readJobs(FILES.doubt);
    var integ = readJson(FILES.integ).then(null, function () { return null; });
    var bots = readJobs(FILES.bots);   /* the Priority List's area bots; none read, the COBI chat line */
    var hunts = readJson(FILES.hunts).then(null, function () { return null; });   /* the Collect hunt rows (Sam, 2026-12-02) */
    if (!lean) misfileRead();   /* the rulings on the courses that may sit under the wrong common subject, the same way */
    if (!lean) foldlookRead();   /* Sam's fold-or-keep rulings on the flagged folds; liveReads puts them and the live saves on the list */
    var goals = readJson(FILES.goals).then(null, function () { return null; });   /* each card's 100 percent means line (Sam, 2026-12-02) */
    var folds = readJobs(FILES.folds);   /* the C-ID/CCN pattern folds (Sam, 2026-12-02) */
    var misfile = readJobs(FILES.misfile);   /* the courses held on Dec 22 (S864) */
    var mapped = readJobs(FILES.mapped);   /* ready to remint as mapped (#4414) */
    var pairs = readJobs(FILES.pairs);   /* the CR card's pair match (D11) */
    if (!lean) foldretireRead();   /* Sam's retire-or-keep rulings on the emptied M-IDs; liveReads puts them and the live saves on the list */
    /* Sam's rulings not yet filed (PR C1): read before the model, so the first draw already leaves them out; the live
       read then marks each applied or waiting and the counts draw again. */
    var ruled = Promise.resolve([]);
    if (!lean) {
      RULED.promise = null;
      ruled = rulingsLoad(rulingsMoved).then(null, function () { return []; });
      CORR.promise = null;   /* Sam's hunt-or-ask rulings for the cor job, read before the first draw */
      ruled = Promise.all([ruled, corRulingsLoad(function () { if (NOW.M) redrawJobs(NOW.M); }).then(null, function () { return []; })]).then(function (r) { return r[0]; });
    }
    return Promise.all([readJson(FILES.program), readJson(FILES.data), lean ? null : readJson(FILES.skills), titles, heldCodes, history, spend, readiness, doubt, integ, bots, ruled, hunts, goals, folds, mapped, pairs, misfile]).then(function (r) {
      var M = model(C, r[0], r[1], r[2], r[3], r[4], r[5], r[6]);
      M._heldFile = r[4] && r[4].totals ? r[4] : null;
      M.laOutlines = laOutlines(r[9]);
      M.elumenGuest = elumenGuest(r[9], r[1]);
      /* Fixes owed reads the doubt list itself, so a carried ruling takes its card off Jobs (owedNow). */
      if (r[8] && Array.isArray(r[8].cards)) { M.doubtFile = r[8].cards.filter(function (c) { return c && c.id; }).map(function (c) { return c.id; }); setDoubt(M, M.doubtFile); M.doubtN = r[8].cards.length; M.doubtBuilt = r[8].generated_at || null; }
      /* The rulings the build already filed (settled) stay Sam's acts on the doubt job, so its marker never waits on a
         live read and never leaves when the file is rebuilt (Sam, 2026-12-03, 5:58 AM PT). */
      M.doubtSettled = r[8] && Array.isArray(r[8].settled) ? r[8].settled.filter(function (x) { return x && x.id && x.at; }) : [];
      M.readiness = subjReadiness(r[7], r[3]);
      M.platforms = {}; M.allColleges = ((r[1] && r[1].colleges) || []).length || null;
      ((r[1] && r[1].colleges) || []).forEach(function (c) { if (c && c.platform) M.platforms[c.platform] = (M.platforms[c.platform] || 0) + 1; });
      M.hunts = huntsOf(r[12]);
      M.huntsFile = r[12] && Array.isArray(r[12].rows) ? r[12] : null;
      M.integ = r[9] && Array.isArray(r[9].integrations) ? r[9] : null;
      M.goals = r[13] && r[13].cards ? r[13] : null;
      M.cdcWritten = r[1] && r[1].written_at || null;   /* the Collect bar's "as of" */
      M._late = { codes: codesRead, nosubj: nosubjRead };
      M.lean = lean;   /* no jobs were read, so nothing drawn from this model may say what waits on a person: AI Assist says it */
      M.folds = foldsOf(r[14]);
      M.misfile = misfileOf(r[17]);
      M.mapped = mappedOf(r[15]);
      M.pairMatch = pairMatchOf(r[16]);
      M.foldsNotApplied = r[7] && r[7].folds_not_applied || null;   /* kb/_mid_readiness.py: folds whose course left its M-ID */
      if (r[10] && Array.isArray(r[10].bots)) BOTS = { scheme: botScheme(r[10].scheme), bots: r[10].bots };
      return M;
    });
  }
  function boot(root, C, opts) {
    opts = opts || {};
    UNDER.address = null; CBAR.host = null;
    return load(C, opts).then(function (M) {
      if (opts.job) { JOBS_OPEN.pick = opts.job; if (typeof opts.job === "number") JOBS_PICK.n = opts.job; }   /* #commons/jobs/<key> (or an older <n>): the job the Priority List selects, expanded; drawJobs resolves a key */
      render(root, M, opts);
      /* The nosubj job reads Sam's rulings from the first draw the build makes, then the live loads on top. */
      M._late.codes.then(function (n) { if (n) { M.codes = n; redrawJobs(M); } });
      M._late.nosubj.then(function (D) {
        if (!D) return null;
        M.nosubj = D; redrawJobs(M);
        return nosubjLive(D).then(function () { M.nosubjLiveError = null; redrawJobs(M); redrawCards(M, ["exhibit"]); },
          function (e) { M.nosubjLiveError = String(e && e.message || e); redrawJobs(M); redrawCards(M, ["exhibit"]); });
      });
      /* The Subjects card's figures, with the live saves on top; a failed read keeps the status files' lines. */
      M.subjectsReady = subjectsLive(M).then(null, function (e) { M.subjectsLiveError = String(e && e.message || e); return null; });
      wireHandover(M, opts);
      PAGE.noted = opts.onCard || null;
      if (opts.bar) { if (!openBar(opts.bar.tab, { college: opts.bar.college || "", sub: opts.bar.sub || "", tail: opts.bar.tail || "" })) setBarAddress(false); }
      else if (opts.card && !foldCard(opts.card)) setFoldAddress("", false);   /* an unknown card, or one with no list: all cards */
      NOW.M = M;
      if (RULED.live) RULED.live.then(rulingsMoved);
      if (opts.focus) { focusJobs(); if (opts.jobView && opts.jobView.view) jobsArrive(typeof opts.job === "string" && jobRef(opts.job).cobi ? opts.job : JOBS_PICK.n, opts.jobView); }
      if (opts.course) openCourse(opts.course);
      var round = liveReads(M);
      return round.held.then(function () { return M; });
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
  /* The live reads behind the Jobs list's held line and the Exhibit titles and Credit Recommendations cards: on the first
     draw, and again on each return to the tab or the browser window (againLive), since a save on the Exhibits or Credit
     Recommendations tab leaves this page drawn; so the figures move the moment the person comes back. One round at a
     time. The held read redraws the held line, the ranked links and the Exhibit titles card; a failed read leaves what
     the last read or the status file gave, named as of its time. The decisions read redraws the Credit Recommendations
     card; a failed one keeps the committed count. */
  var NOW = { M: null };
  function liveReads(M) {
    if (M._round) return M._round;
    var held = heldLive().then(function (L) {
      M.heldLive = L; M.heldLiveError = null;
      redrawJobs(M);   /* the Jobs list takes the live count of titles still to name */
      redrawCards(M, ["exhibit"]);
    }, function (e) { M.heldLiveError = String(e && e.message || e); redrawJobs(M); redrawCards(M, ["exhibit"]); });
    /* The exhibit-title decisions behind the Exhibit titles card's Acted on line; a failed read leaves the held saves. */
    titleActsLive().then(function (T) { M.titleActs = T; redrawJobs(M); redrawCards(M, ["exhibit"]); },
      function (e) { M.titleActsError = String(e && e.message || e); });
    var cr = crLive(M).then(function (F) {
      /* A read that answers null (signed out, or a session gone stale) after a failed one still takes the line off. */
      var failed = !!M.crLiveError;
      M.crLiveError = null;
      if (F) M.crLive = F;
      if (F || failed) redrawCards(M, ["cr"]);
      return F;
    }, function (e) { M.crLiveError = String(e && e.message || e); redrawCards(M, ["cr"]); return null; });
    foldretireLive(M);   /* the foldretire rulings: the file, then kb_curation on top; each redraws the list */
    var doubt = doubtLive(M).then(function (D) {
      M.doubtLiveError = null;
      if (!D) return null;
      var was = M.doubtN;
      M.doubtRuled = D.ruled; M.doubtLast = D.last; M.doubtEach = D.each || []; M.doubtActs = D.acts || [];
      setDoubt(M, D.left);
      redrawJobs(M);   /* the owed job waited for this read */
      if (M.doubtN !== was) { redrawJobs(M); redrawCards(M, ["courses"]); }   /* the job, Ask COBI to find the rulings and the card move together */
      return D;
    }, function (e) { M.doubtLiveError = String(e && e.message || e); redrawJobs(M); redrawCards(M, ["courses"]); return null; });
    misfileLive(M);
    foldlookLive(M);   /* the foldlook rulings: the file, then kb_curation on top; each redraws the list */
    M.ready = held; M.crReady = cr; M.doubtReady = doubt;
    var round = M._round = { held: held, cr: cr, doubt: doubt, done: Promise.all([held, cr, doubt]).then(function () { M._round = null; }) };
    return round;
  }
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
    H.panel.set(H.coursesOf(M.hunt), { host: document.getElementById("tab-commons") || document.body, onAddress: setCourseAddress });
    H.panel.onChange(function () { drawStanding(M); });
    drawStanding(M);
    COURSE.M = M;
  }
  /* A return to the tab, or to the browser window, reads the hand-over counts again, so a hand-over made elsewhere
     takes its item off the lists (item 2). */
  function againLive() {
    if (!document.getElementById("cmf-jobs")) return;
    if (COURSE.M) drawStanding(COURSE.M);
    if (NOW.M) { liveReads(NOW.M); subjectsLive(NOW.M).then(null, function () {}); }
  }
  /* The Refresh button's first half (COBIx's seven-PR note, item 2): every live overlay the page knows, read again at
     once (Sam's rulings not yet filed, the held titles, the doubt list behind Fixes owed, the credit-recommendation
     decisions for a signed-in reviewer, the Subjects card's live figures and the hand-over summary), then every card,
     its goal line, the Collect bar and the Priority List drawn again from the model. A round already reading finishes
     first, so the redraw follows a fresh read. */
  function refreshLive(M) {
    if (!M) return Promise.resolve(null);
    RULED.promise = null;
    var ruled = rulingsLoad(rulingsMoved).then(function () { return RULED.live; }).then(null, function () { return null; });
    var round = (M._round ? M._round.done : Promise.resolve()).then(function () { return liveReads(M).done; });
    var subj = subjectsLive(M).then(null, function (e) { M.subjectsLiveError = String(e && e.message || e); return null; });
    if (COURSE.M) drawStanding(COURSE.M);
    return Promise.all([ruled, round, subj]).then(function () {
      if (NOW.M !== M) return M;
      redrawCards(M, KEYS);
      redrawJobs(M);
      redrawBar(M);
      return M;
    });
  }
  /* The Refresh button's second half answered: the rebuild published newer files, so the tab draws again from them
     (commons.js boot reads commons.json and this page's files once more). */
  function rebuilt() {
    var T = window.CPL_COMMONS;
    if (T && typeof T.boot === "function") return T.boot();
    return null;
  }
  window.addEventListener("cpl-tab-activated", function (e) { if (e && e.detail && e.detail.tab === "commons") againLive(); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") againLive(); });
  function openCourse(key, from) {
    var H = HO();
    if (!H) return false;
    var cur = H.panel.current();
    if (cur && H.courseKey(cur) === String(key)) return true;   /* already open on it: what a person typed stays */
    return H.panel.open(key, from || null);
  }
  function closeCourse() { var H = HO(); if (H && H.panel.isOpen()) H.panel.close(); }
  document.addEventListener("click", function (e) {
    var l = e.target && e.target.closest ? e.target.closest(".cmf a[data-course]") : null;
    if (!l || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (openCourse(l.getAttribute("data-course"), l)) e.preventDefault();
  });

  /* The fold in place (the anchor page, step 3, S729). render() hands PAGE.cur its fold; a title press folds to its
     card and a trail press unfolds, each in place: the address follows (a history entry, so browser Back unfolds), and
     commons.js opens the fold an arrival names and unfolds when the address leaves. Nothing is stored. */
  var PAGE = { cur: null, noted: null };
  function setFoldAddress(key, push) {
    var h = key ? "#commons/card/" + encodeURIComponent(key) : "#commons";
    try {
      if (window.history && location.hash !== h) { if (push && history.pushState) history.pushState(null, "", h); else if (history.replaceState) history.replaceState(null, "", h); }
    } catch (e) { /* the fold still happens */ }
    if (PAGE.noted) PAGE.noted(key || "");
  }
  function foldCard(key, o) {
    o = o || {};
    if (!PAGE.cur || !document.documentElement.contains(PAGE.cur.view) || !PAGE.cur.to(String(key || ""))) return false;
    if (o.push) setFoldAddress(key, true);
    if (o.focus) {
      var t = document.getElementById("cmf-t-" + key);
      if (PAGE.cur.view.scrollIntoView) PAGE.cur.view.scrollIntoView({ block: "start" });
      if (t) { t.setAttribute("tabindex", "-1"); if (t.focus) t.focus(); }
    }
    return true;
  }
  function unfoldCards(o) {
    o = o || {};
    if (!PAGE.cur || !PAGE.cur.key()) return false;
    var c = PAGE.cur.home();
    if (o.push) setFoldAddress("", true);
    if (o.focus && c) {
      var tl = c.querySelector(".cmf-card-tl");
      if (c.scrollIntoView) c.scrollIntoView({ block: "center" });
      if (tl && tl.focus) tl.focus();
    }
    return true;
  }
  function plainClick(e) { return !(e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey); }
  document.addEventListener("click", function (e) {
    var l = e.target && e.target.closest ? e.target.closest(".cmf a[data-fold], .cmf a[data-fold-home]") : null;
    if (!l || !plainClick(e)) return;
    var done = l.hasAttribute("data-fold") ? foldCard(l.getAttribute("data-fold"), { push: true, focus: true }) : unfoldCards({ push: true, focus: true });
    if (done) e.preventDefault();
  });

  /* A link to a card on this page (onPage): jump, never route. */
  document.addEventListener("click", function (e) {
    var l = e.target && e.target.closest ? e.target.closest(".cmf a[data-onpage], .cmf-jobs a[data-onpage], .cmf-bar a[data-onpage]") : null;
    if (!l || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (jump(l.getAttribute("data-onpage"), l.getAttribute("data-onpage-to"), l.getAttribute("data-onpage-ref"), l.hasAttribute("data-onpage-fold"), l.hasAttribute("data-onpage-direct"))) e.preventDefault();
  });

  /* #commons/jobs (and the older #commons/needs-you): the front page with the Jobs sidebar open, its heading focused. */
  function focusJobs() {
    var h = document.getElementById("cmf-jobs-h");
    if (!h) return false;
    setJobsOpen(true, false);
    var sec = document.getElementById("cmf-jobs");
    if (sec && sec.scrollIntoView) sec.scrollIntoView({ block: "start" });
    if (h.focus) h.focus();
    return true;
  }

  /* The way back to the CPL Commons lives in commons_back.js, loaded on every page so an address opened cold carries
     its links without a visit to this tab first. */
  function backMod() { return window.CPL_COMMONS_BACK || null; }
  function placeBack() { var B = backMod(); return B ? B.place() : null; }
  function markBack(href, from) { var B = backMod(); if (B) B.mark(href, from); }

  var TOKENS = [
    "#tab-commons { --cmf-s-programs:var(--seal-blue-text); --cmf-s-skills:#FFB600; --cmf-s-slo:#40B4E5; --cmf-s-obj:#D18A00; --cmf-seg-rule:#40B4E5; --cmf-seg-ace:#C9D4E2; --cmf-seg-cannot:#D18A00; }",
    ":root[data-theme=\"dark\"] #tab-commons { --cmf-seg-ace:var(--border-strong); }",
    "@media (prefers-color-scheme: dark) { :root:not([data-theme=\"light\"]) #tab-commons { --cmf-seg-ace:var(--border-strong); } }"
  ].join("\n");
  var CSS = [
    /* Full window width: no centered cap (the ask's layout), the page's own padding. */
    ".cmf-page { margin:0 -16px; padding:12px 24px 48px; }",
    /* The front page starts near the header so Jobs clears the fold at 1280x900 (the ask's layout rule). */
    "#tab-commons .main-container:has(.cmf-page) { padding-top:8px; }",
    ".cmn-wrap.cmf { max-width:none; gap:20px; }",
    ".cmf-top-row { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:baseline; gap:8px 24px; }",
    ".cmf .cmn-rule { margin:10px 0 10px; }",
    ".cmf .cmn-lede { font-size:1rem; }",
    ".cmf .cmn-sub { margin-top:4px; font-size:.9rem; }",
    ".cmf .cmn-lede { max-width:var(--cpl-measure,none); }",
    ".cmf-eta { background:var(--cmn-surface); border:1px solid var(--cmn-line); border-top:4px solid var(--cmn-gold); border-radius:12px; padding:12px 20px; display:grid; gap:6px; }",
    ".cmf-eta-h { margin:0; font-family:var(--cmn-serif); font-size:1.25rem; color:var(--cmn-heading); }",
    ".cmf-status { margin:0; color:var(--cmn-ink-2); }",
    ".cmf-dates { display:grid; grid-template-columns:repeat(auto-fit, minmax(min(340px, 100%), 1fr)); gap:12px 32px; }",
    ".cmf-eta-col { display:grid; gap:6px; align-content:start; min-width:0; }",
    ".cmf-date { display:grid; gap:4px; align-content:start; min-width:0; }",
    ".cmf-date p { margin:0; }",
    ".cmf-date-l { font-weight:700; color:var(--cmn-heading); }",
    ".cmf-date-v { font-family:var(--cmn-serif); font-size:1.5rem; font-weight:700; color:var(--cmn-title); line-height:1.15; }",
    ".cmf-undated { color:var(--cmn-ink-2); }",
    ".cmf-date-n { color:var(--cmn-ink-2); font-size:.84rem; line-height:1.4; }",
    ".cmf-method > summary, .cmf-tablefold > summary { list-style:none; cursor:pointer; display:inline-flex; align-items:center; min-height:24px; color:var(--cmn-link); text-decoration:underline; text-underline-offset:3px; font-weight:600; font-size:.9rem; }",
    ".cmf-method > summary::-webkit-details-marker, .cmf-tablefold > summary::-webkit-details-marker { display:none; }",
    ".cmf-method > summary:focus-visible, .cmf-tablefold > summary:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; border-radius:2px; }",
    ".cmf-method-body p { margin:6px 0 0; color:var(--cmn-ink-2); font-size:.9rem; }",
    /* The daily chart (item 7): the lines differ by dash pattern and a legend word, never by color alone. */
    ".cmf-chart { margin:0; display:grid; gap:6px; min-width:0; }",
    ".cmf-chart figcaption { color:var(--cmn-ink-2); font-size:.84rem; }",
    ".cmf-plots { display:grid; gap:2px; min-width:0; padding:4px 0; border-radius:4px; cursor:crosshair; }",
    ".cmf-plots:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; }",
    ".cmf-plot { width:100%; height:120px; display:block; overflow:visible; }",
    ".cmf-plot path, .cmf-plot line { vector-effect:non-scaling-stroke; fill:none; }",
    ".cmf-l-actual { stroke:var(--cmf-s-programs); stroke-width:2.5; }",
    ".cmf-dot { fill:var(--cmf-s-programs); }",
    ".cmf-l-need { stroke:var(--cmn-ink-2); stroke-width:2; stroke-dasharray:8 5; }",
    ".cmf-l-trend { stroke:var(--cmn-muted); stroke-width:2; stroke-dasharray:2 4; stroke-linecap:round; }",
    ".cmf-l-course { stroke:var(--mustard-text); stroke-width:1.75; }",
    ".cmf-plot .cmf-dot-course { fill:var(--cmn-surface); stroke:var(--mustard-text); stroke-width:1.5; }",
    ".cmf-l-pace7 { stroke:var(--cmf-s-programs); stroke-width:2; stroke-dasharray:12 3 2 3; }",
    ".cmf-l-today { stroke:var(--cmn-ink-soft, var(--cmn-ink)); stroke-width:1; stroke-dasharray:1 2; opacity:.7; vector-effect:non-scaling-stroke; }",
    ".cmf-l-rule { stroke:var(--cmn-heading); stroke-width:2; }",
    ".cmf-legend .cmf-key-course { border-top:1.75px solid var(--mustard-text); position:relative; }",
    ".cmf-legend .cmf-key-course::after { content:''; position:absolute; left:7px; top:-5.5px; width:7px; height:7px; transform:rotate(45deg); border:1.5px solid var(--mustard-text); background:var(--cmn-surface); box-sizing:border-box; }",
    ".cmf-legend .cmf-key-pace7 { border-top:0; height:2px; background:repeating-linear-gradient(90deg, var(--cmf-s-programs) 0 12px, transparent 12px 15px, var(--cmf-s-programs) 15px 17px, transparent 17px 20px); }",
    ".cmf-legend .cmf-key-rule { width:2px; height:9px; border:0; border-top:0; background:var(--cmn-heading); align-self:center; margin:0 10px; }",
    ".cmf-legend .cmf-key-today { width:1.5px; height:12px; border:0; border-top:0; background:var(--cmn-heading); align-self:center; margin:0 10px; }",
    ".cmf-axis-x2 { position:relative; height:1.3em; }",
    ".cmf-dates.cmf-dates-two { grid-template-columns:repeat(2, minmax(0, 1fr)); gap:8px 16px; }",
    ".cmf-title1 { margin:0; min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1.35; color:var(--cmn-ink); }",
    ".cmf-title-l { font-weight:400; color:var(--cmn-heading); }",
    ".cmf-title-v { font-weight:400; color:var(--cmn-title); }",
    ".cmf-title1 button.cmn-word.cmf-title-table { font-size:.92em; font-weight:400; min-height:0; }",
    "#tab-commons { --cmf-narrow:'Arial Narrow', 'Roboto Condensed', 'Helvetica Neue Condensed', var(--cmn-sans); }",
    ".cmf-eta.cmf-eta-two { padding:8px 12px 10px; gap:4px; }",
    ".cmf-eta-two .cmf-eta-h { font-size:.95rem; }",
    ".cmf-eta-two .cmf-eta-col { gap:1px; }",
    ".cmf-eta-two .cmf-plots { padding:2px 0 0; gap:0; }",
    ".cmf-eta-two .cmf-title1, .cmf-strip, .cmf-dlab, .cmf-eta-two .cmf-axis-x2, .cmf-tip, .cmf-line .cmf-line-dl, .cmf-line .cmf-table { font-family:var(--cmf-narrow); font-stretch:condensed; font-variant-numeric:tabular-nums; }",
    "html.cmf-nonarrow .cmf-eta-two .cmf-title1, html.cmf-nonarrow .cmf-strip, html.cmf-nonarrow .cmf-dlab, html.cmf-nonarrow .cmf-eta-two .cmf-axis-x2, html.cmf-nonarrow .cmf-tip, html.cmf-nonarrow .cmf-line .cmf-line-dl, html.cmf-nonarrow .cmf-line .cmf-table { letter-spacing:-0.02em; }",
    ".cmf-strip { margin:0; min-width:0; font-size:11px; line-height:1.3; color:var(--cmn-ink-2); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }",
    ".cmf-strip b, .cmf-strip .cmf-strip-v { font-weight:400; color:var(--cmn-ink); }",
    ".cmf-dlab { position:absolute; font-size:11px; line-height:1; color:var(--cmn-ink-2); background:var(--cmn-surface); padding:0 2px; transform:translateY(-100%); pointer-events:none; white-space:nowrap; }",
    ".cmf-dlab-at { transform:translateY(-50%); font-weight:400; color:var(--cmn-heading); }",
    ".cmf-eta-two .cmf-axis-x2 { font-size:11px; height:1.25em; }",
    ".cmf-eta-two .cmf-axis { font-size:11px; font-family:var(--cmf-narrow); font-stretch:condensed; font-variant-numeric:tabular-nums; }",
    ".cmf-eta-two .cmf-l-actual { stroke-width:1.5; } .cmf-eta-two .cmf-l-course { stroke-width:1.25; }",
    ".cmf-eta-two .cmf-l-need, .cmf-eta-two .cmf-l-trend, .cmf-eta-two .cmf-l-pace7 { stroke-width:1.25; }",
    ".cmf-eta-two .cmf-dot { r:1.8px; } .cmf-eta-two .cmf-plot .cmf-dot-course { stroke-width:1.1; }",
    ".cmf-eta-two .cmf-star { font-size:.95rem; }",
    ".cmf-grid { stroke:var(--cmn-line-soft); stroke-width:1; }",
    ".cmf-dates.cmf-dates-two { gap:0; border:1px solid var(--cmn-line); border-radius:6px; overflow:hidden; }",
    ".cmf-dates-two > .cmf-eta-col { padding:4px 6px 2px; }",
    ".cmf-dates-two > .cmf-eta-col + .cmf-eta-col { border-left:1px solid var(--cmn-line); }",
    ".cmf-eta.cmf-eta-two { padding:6px 8px 8px; gap:4px; border-radius:8px; }",
    ".cmf-eta-two .cmf-eta-h { font-size:.9rem; line-height:1.2; }",
    ".cmf-eta-two .cmf-plot { height:75px; }",
    ".cmf-stat { width:100%; border-collapse:collapse; font-family:var(--cmf-narrow); font-stretch:condensed; font-variant-numeric:tabular-nums; font-size:11px; line-height:1.25; border:1px solid var(--cmn-line); }",
    ".cmf-stat th, .cmf-stat td { padding:1px 6px; height:18px; text-align:right; white-space:nowrap; border-bottom:1px solid var(--cmn-line-soft); color:var(--cmn-ink); font-weight:400; }",
    ".cmf-stat thead th { color:var(--cmn-muted); font-weight:400; border-bottom:1px solid var(--cmn-line); }",
    ".cmf-stat th[scope=row], .cmf-stat thead th:first-child { text-align:left; }",
    ".cmf-stat th[scope=row] button.cmn-word { font-size:11px; font-weight:400; min-height:24px; font-family:inherit; }",
    ".cmf-stat td.cmf-na { color:var(--cmn-muted); }",
    /* v6 (Sam, 8:55 PM PT): the same content, less vertical padding everywhere. */
    ".cmf-eta.cmf-eta-two { padding:3px 4px 4px; gap:3px; }",
    ".cmf-eta-two .cmf-dates.cmf-dates-two { margin:0; }",
    ".cmf-dates-two > .cmf-eta-col { padding:2px 5px 0; gap:0; }",
    ".cmf-eta-two .cmf-title1 { line-height:1.15; }",
    ".cmf-eta-two .cmf-strip { line-height:1.15; margin:0 0 1px; }",
    ".cmf-eta-two .cmf-plots { padding:0; margin:0; gap:0; }",
    ".cmf-eta-two .cmf-plot { margin:0; display:block; }",
    /* Sam, 9:18 PM PT: the today lines stay inside the plot. */
    ".cmf-eta-two svg.cmf-plot { overflow:hidden; }",
    /* Sam, 9:19 PM PT: the one bold in the widget is the table's ETA dates. */
    ".cmf-eta.cmf-eta-two .cmf-stat td.cmf-eta-cell { font-weight:700 !important; }",
    ".cmf-eta-two .cmf-axis-x2 { height:13px; line-height:13px; margin:0; }",
    ".cmf-eta-two .cmf-statwrap { margin:0; padding:0; }",
    ".cmf-stat th, .cmf-stat td { padding:0 5px; height:17px; line-height:15px; }",
    ".cmf-stat thead th { padding:0 5px; height:16px; }",
    ".cmf-stat th[scope=row] button.cmn-word { padding:0; line-height:15px; outline-offset:-1px; }",
    ".cmf-stat td svg.cmf-spark { height:12px; vertical-align:middle; display:inline-block; }",
    ".cmf-stat .cmf-breadth { line-height:15px; }",
    /* v7 (Sam, 8:59 PM PT): no bold anywhere in the widget; hierarchy by size and color. */
    ".cmf-eta.cmf-eta-two, .cmf-eta.cmf-eta-two * { font-weight:400 !important; }",
    ".cmf-eta-two .cmf-title1 { font-size:12.5px; }",
    /* v9 (Sam, 9:06 PM PT): one size for every word in the widget, the 11px the strip, table and x labels already use. */
    ".cmf-eta.cmf-eta-two .cmf-title1, .cmf-eta.cmf-eta-two .cmf-title1 *, .cmf-eta.cmf-eta-two .cmf-strip, .cmf-eta.cmf-eta-two .cmf-dlab, .cmf-eta.cmf-eta-two .cmf-stat, .cmf-eta.cmf-eta-two .cmf-stat *, .cmf-eta.cmf-eta-two .cmf-axis, .cmf-eta.cmf-eta-two .cmf-axis *, .cmf-eta.cmf-eta-two .cmf-tip, .cmf-eta.cmf-eta-two .cmf-tip * { font-size:10px !important; }",
    /* (Sam, 9:07 PM PT): every word at the x-label size, including the folded daily tables and the asterisk. */
    ".cmf-eta.cmf-eta-two .cmf-tablefold, .cmf-eta.cmf-eta-two .cmf-tablefold *, .cmf-eta.cmf-eta-two .cmf-star { font-size:10px !important; }",
    /* (Sam, 9:10 PM PT): two points smaller on all; 9:11 PM PT: 10px throughout, one size, weight 400. */
    ".cmf-eta.cmf-eta-two, .cmf-eta.cmf-eta-two * { font-size:10px !important; }",
    /* v8 (Sam, 9:02 PM PT): title and stat strip on one line; the strip part stays 11px. */
    ".cmf-title1 .cmf-strip.cmf-strip-in { display:inline; font-size:11px; line-height:inherit; overflow:visible; white-space:nowrap; }",
    ".cmf-spark { width:56px; height:14px; display:block; overflow:visible; }",
    ".cmf-spark path { fill:none; stroke:var(--cmf-s-programs); stroke-width:1; vector-effect:non-scaling-stroke; }",
    ".cmf-breadth { display:inline-flex; align-items:center; gap:4px; }",
    ".cmf-breadth-track { display:inline-block; width:36px; height:5px; background:var(--cmn-track); border:1px solid var(--cmn-line); border-radius:2px; overflow:hidden; }",
    ".cmf-breadth-fill { display:block; height:100%; background:var(--cmf-s-programs); }",
    ".cmf-sr { position:absolute !important; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; border:0; }",
    ".cmf-tip { position:absolute; top:0; z-index:2; display:grid; gap:1px; padding:3px 7px; font-size:.76rem; line-height:1.3; white-space:nowrap; background:var(--cmn-dialog, var(--cmn-surface)); color:var(--cmn-ink); border:1px solid var(--cmn-line); border-radius:6px; pointer-events:none; }",
    ".cmf-tip[hidden] { display:none; }",
    ".cmf-line .cmf-jobs-in { gap:8px; font-size:.86rem; }",
    ".cmf-line-p { margin:0; color:var(--cmn-ink-2); line-height:1.4; }",
    ".cmf-line-h3 { margin:4px 0 0; font-size:.8rem; font-weight:700; color:var(--cmn-heading); }",
    ".cmf-line-dl { margin:0; display:grid; grid-template-columns:auto 1fr; gap:2px 12px; font-variant-numeric:tabular-nums; }",
    ".cmf-line-dl dt { color:var(--cmn-muted); } .cmf-line-dl dd { margin:0; color:var(--cmn-ink); }",
    ".cmf-line .cmf-table { min-width:0; font-size:.8rem; }",
    ".cmf-line .cmf-table th, .cmf-line .cmf-table td { white-space:nowrap; padding:2px 10px 2px 0; }",
    ".cmf-line .cmf-table thead th { position:sticky; top:0; background:var(--cmn-dialog, var(--cmn-surface)); }",
    ".cmf-line .cmf-tablewrap { max-height:46vh; overflow-y:auto; }",
    ".cmf-line-hit th, .cmf-line-hit td { font-weight:700; color:var(--cmn-heading); }",
    ".cmf-line-others { margin:0; font-size:.84rem; color:var(--cmn-muted); }",
    ".cmf-line-others button.cmn-word { font-size:.84rem; }",
    ".cmf-plotbox { position:relative; }",
    ".cmf-star { position:absolute; transform:translate(-50%, -100%); font-weight:700; font-size:1.05rem; line-height:1; color:var(--cmn-heading); pointer-events:none; }",
    ".cmf-legend .cmf-key-star { width:22px; height:auto; border:0; border-top:0; text-align:center; font-weight:700; color:var(--cmn-heading); }",
    ".cmf-axis-x2 span { position:absolute; top:0; white-space:nowrap; }",
    ".cmf-table td.cmf-future, .cmf-table th.cmf-future { color:var(--cmn-ink-2); }",
    ".cmf-b-cost { fill:var(--cmn-accent); }",
    ".cmf-mark { stroke:var(--cmn-heading); stroke-width:1; stroke-opacity:.5; }",
    ".cmf-base { stroke:var(--cmn-line); stroke-width:1; }",
    ".cmf-axis { margin:0; font-size:.76rem; color:var(--cmn-muted); }",
    ".cmf-axis-x { display:flex; justify-content:space-between; }",
    ".cmf-readout { margin:0; font-size:.86rem; color:var(--cmn-ink); min-height:1.4em; font-variant-numeric:tabular-nums; }",
    ".cmf-key { display:inline-block; flex:0 0 auto; width:22px; height:0; border-top:2.5px solid var(--cmf-s-programs); align-self:center; }",
    ".cmf-key-need { border-top:2px dashed var(--cmn-ink-2); }",
    ".cmf-key-trend { border-top:2px dotted var(--cmn-muted); }",
    ".cmf-key-cost { width:10px; height:10px; border:0; background:var(--cmn-accent); border-radius:2px; }",
    ".cmf-legend, .cmf-crlegend { list-style:none; margin:0; padding:0; display:flex; flex-wrap:wrap; gap:2px 16px; font-size:.8rem; color:var(--cmn-ink-2); }",
    ".cmf-crlegend { display:grid; gap:4px; }",
    ".cmf-legend li, .cmf-crlegend li { display:flex; align-items:baseline; gap:6px; }",
    ".cmf-swatch { display:inline-block; flex:0 0 auto; width:10px; height:10px; border-radius:2px; }",
    ".cmf-tablewrap { overflow-x:auto; margin-top:6px; }",
    ".cmf-tablewrap:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; }",
    ".cmf-table { border-collapse:collapse; font-size:.85rem; font-variant-numeric:tabular-nums; min-width:22rem; }",
    ".cmf-table caption { text-align:left; color:var(--cmn-muted); padding-bottom:4px; }",
    ".cmf-table th, .cmf-table td { text-align:left; padding:3px 12px 3px 0; border-bottom:1px solid var(--cmn-line-soft); color:var(--cmn-ink); }",
    /* The Jobs sidebar (S756): beside the page from 900px up, its top row frozen, one scroller; above the page below. */
    ".cmf-withjobs { display:grid; grid-template-columns:minmax(0, 1fr) min(var(--cmf-jobs-w, 480px), calc(100% - 380px)); gap:0 20px; align-items:start; }",
    ".cmf-withjobs > .cmf-main { grid-column:1; grid-row:1; min-width:0; }",
    ".cmf-withjobs.cmf-jobs-off { grid-template-columns:minmax(0, 1fr); }",
    ".cmf-jobs { grid-column:2; grid-row:1; position:sticky; top:8px; max-height:calc(100vh - 16px); display:flex; min-width:0; background:var(--cmn-dialog, var(--cmn-surface)); border:1px solid var(--cmn-line); border-radius:12px; color:var(--cmn-ink); }",
    ".cmf-jobs[hidden] { display:none; }",
    ".cmf-jobs-grip { flex:0 0 12px; align-self:stretch; cursor:col-resize; touch-action:none; background:transparent; border-radius:12px 0 0 12px; }",
    ".cmf-jobs-grip:hover, .cmf-jobs-grip:focus-visible { background:var(--cmn-line); }",
    ".cmf-jobs-grip:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:-2px; }",
    ".cmf-jobs-col { flex:1 1 auto; min-width:0; display:flex; flex-direction:column; max-height:calc(100vh - 16px); }",
    ".cmf-jobs-head { flex:0 0 auto; padding:12px 16px 10px 6px; border-bottom:1px solid var(--cmn-line); display:grid; gap:2px; }",
    ".cmf-jobs-top { display:flex; justify-content:space-between; align-items:baseline; gap:12px; }",
    ".cmf-jobs-path { margin:0; font-size:.85rem; color:var(--cmn-muted); }",
    ".cmf-jobs-h { margin:2px 0 0; font-family:var(--cmn-serif); font-size:clamp(1.15rem, 1rem + .6vw, 1.4rem); color:var(--cmn-heading); }",
    ".cmf-jobs-h:focus { outline:none; } .cmf-jobs-h:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:3px; }",
    ".cmf-jobs-in { flex:1 1 auto; min-height:0; overflow-y:auto; overscroll-behavior:contain; padding:10px 16px 18px 6px; display:grid; gap:10px; align-content:start; }",
    ".cmf-jobs-list { margin:0; padding-left:22px; }",
    /* list-item, not grid: a grid li drops its number, and the mock numbers the jobs (Sam, 2026-11-29). */
    ".cmf-jobs-list li { padding:8px 4px; border-bottom:1px solid var(--cmn-line-soft); display:list-item; min-width:0; overflow-wrap:anywhere; }",
    ".cmf-jobs-list li > * + * { margin-top:2px; } .cmf-jobs-list li::marker { color:var(--cmn-muted); }",
    ".cmf-jobs-list li.cmf-job-on { background:var(--cmn-pill-bg); outline:2px solid var(--cmn-accent); outline-offset:2px; }",
    ".cmf-job-t { font-weight:600; display:inline-block; min-height:24px; line-height:24px; }",
    ".cmf-jobs-list li > div { display:block; }",
    ".cmf-jobs-list li > div.cmf-job-tags { display:flex; }",
    ".cmf-job-m { font-size:.9rem; color:var(--cmn-ink); }",
    ".cmf-job-s { font-size:.85rem; color:var(--cmn-ink-2); }",
    ".cmf-job-tags { display:flex; flex-wrap:wrap; align-items:center; gap:4px 10px; }",
    ".cmf-pill { font-size:.72rem; letter-spacing:.06em; text-transform:uppercase; font-weight:700; padding:1px 6px; border-radius:2px; }",
    ".cmf-pill-collect { background:var(--cmn-pill-bg); color:var(--cmn-pill-fg); } .cmf-pill-curate { background:var(--cmn-ask-bg); color:var(--cmn-ask-fg); } .cmf-pill-connect { background:var(--cmn-done-bg); color:var(--cmn-done-fg); }",
    ".cmf-job-w { font-size:.8rem; font-weight:600; color:var(--cmn-ask-label); }",
    ".cmf-job-v, .cmf-job-o, .cmf-job-r { font-size:.78rem; color:var(--cmn-muted); }",
    /* COBI is working on (Clarity, 2026-12-07): under the numbered list, a real button 44px tall in normal-weight blue at
       body size; its rows unnumbered, the job name the one link in each, nothing shown on hover alone. */
    ".cmf-cobi { margin-top:6px; padding-top:8px; border-top:1px solid var(--cmn-line); }",
    ".cmf-cobi-head { display:flex; flex-wrap:wrap; align-items:center; gap:0 12px; }",
    ".cmf-cobi-h { margin:0; font-family:inherit; font-size:1rem; font-weight:600; color:var(--cmn-heading); }",
    ".cmf-page button.cmn-word.cmf-cobi-fold { display:inline-flex; align-items:center; box-sizing:border-box; min-height:44px; min-width:44px; padding:0 6px; font-size:1rem; font-weight:400; color:var(--cmn-link); }",
    ".cmf-cobi-body[hidden] { display:none; }",
    ".cmf-cobi-lead { margin:2px 0 6px; font-size:.9rem; color:var(--cmn-ink-2); }",
    ".cmf-cobi-list { margin:0; padding:0; list-style:none; }",
    ".cmf-cobi-list > li { padding:8px 4px; border-bottom:1px solid var(--cmn-line-soft); min-width:0; overflow-wrap:anywhere; }",
    ".cmf-cobi-list > li.cmf-job-on { background:var(--cmn-pill-bg); outline:2px solid var(--cmn-accent); outline-offset:2px; }",
    ".cmf-cobi-row { margin:0; font-size:.9rem; color:var(--cmn-ink); }",
    ".cmf-cobi-name { color:var(--cmn-link); font-weight:400; text-decoration:underline; text-underline-offset:3px; }",
    ".cmf-cobi-acts { margin-top:4px; }",
    ".cmf-jobs-empty { margin:0; }",
    ".cmf-jobs .cmn-word { min-height:24px; }",
    /* The Priority List (Sam, 2026-11-30): Detailed View beside the name, the prompt under its own row, a close × on
       every surface, each control a 24px target at least. */
    /* The disclosure sits out of the wrapping row, at the start of its first line (Sam, 2026-12-16): as a flex item it
       took the first line alone whenever the title was too long to fit beside it, and the title dropped below. */
    ".cmf-job-name { display:flex; flex-wrap:wrap; align-items:baseline; gap:2px 10px; position:relative; padding-inline-start:34px; }",
    ".cmf-page .cmf-job-name > button.cmf-job-fold { position:absolute; inset-inline-start:0; top:0; }",
    ".cmf-job-name > .cmf-job-t { min-width:0; overflow-wrap:anywhere; }",
    ".cmf-jobs-list li > div.cmf-job-name { display:flex; }",
    /* Collapsed (Sam, 2026-12-03): the title row and the acted line show; the details hide by class, never removed. */
    ".cmf-jobs-list li.cmf-job-shut > .cmf-job-more { display:none; }",
    ".cmf-page button.cmf-job-fold { all:unset; box-sizing:border-box; display:inline-flex; align-items:center; justify-content:center; min-width:24px; min-height:24px; cursor:pointer; color:var(--cmn-muted); border-radius:4px; align-self:center; }",
    ".cmf-page button.cmf-job-fold::before { content:''; width:0; height:0; border-style:solid; border-width:5px 0 5px 7px; border-color:transparent transparent transparent currentColor; transition:transform .15s; }",
    ".cmf-page button.cmf-job-fold[aria-expanded=true]::before { transform:rotate(90deg); }",
    ".cmf-page button.cmf-job-fold:hover { background:var(--cmn-pill-bg); } .cmf-page button.cmf-job-fold:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; }",
    "@media (prefers-reduced-motion: reduce) { .cmf-page button.cmf-job-fold::before { transition:none; } }",
    ".cmf-page button.cmf-jobs-all { display:inline-block; min-height:24px; line-height:24px; margin-left:auto; white-space:nowrap; }",
    ".cmf-page button.cmf-job-dv, .cmf-page button.cmf-job-pick, .cmf-page button.cmf-rail-n, .cmf-page button.cmf-bar-pick { display:inline-block; min-height:24px; min-width:24px; line-height:24px; }",
    ".cmf-job-x, .cmf-bot-link, .cmf-bar-open, .cmf-bar-full a { display:inline-block; min-height:24px; line-height:24px; }",
    ".cmf-close-x { all:unset; box-sizing:border-box; display:inline-flex; align-items:center; justify-content:center; flex:0 0 auto; min-width:24px; min-height:24px; padding:0 4px; font-size:1.25rem; line-height:1; cursor:pointer; color:var(--cmn-heading); border-radius:4px; }",
    ".cmf-close-x:hover { background:var(--cmn-pill-bg); } .cmf-close-x:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; }",
    ".cmf-prompt { display:grid; gap:6px; margin-top:8px; padding:10px; border:1px solid var(--cmn-line); border-radius:8px; background:var(--cmn-surface); min-width:0; }",
    ".cmf-prompt-top { display:flex; justify-content:space-between; align-items:center; gap:8px; }",
    ".cmf-note-h:focus { outline:none; } .cmf-note-h:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; }",
    ".cmf-prompt .cmf-note-said { margin:0; color:var(--cmn-ask-fg); background:var(--cmn-ask-bg); padding:3px 6px; font-size:.88rem; justify-self:start; }",
    /* The number rail: the list's numbers only, when the window cannot hold the list beside a row's panel. */
    ".cmf-jobs-rail { display:none; }",
    ".cmf-rail .cmf-jobs-col, .cmf-rail .cmf-jobs-grip { display:none; }",
    ".cmf-rail .cmf-jobs-rail { display:flex; flex-direction:column; align-items:center; gap:4px; padding:8px 4px; width:100%; overflow-y:auto; max-height:calc(100vh - 16px); }",
    ".cmf-page button.cmf-rail-n { font-variant-numeric:tabular-nums; display:inline-flex; align-items:center; justify-content:center; min-width:32px; min-height:28px; text-align:center; }",
    ".cmf-rail-n[aria-current='true'] { font-weight:700; background:var(--cmn-pill-bg); outline:2px solid var(--cmn-accent); outline-offset:1px; border-radius:4px; }",
    /* The Detailed View bar: at the foot of the page's column, its full width, as tall as its content. */
    ".cmf-bar { margin-top:18px; display:grid; gap:10px; min-width:0; padding:12px 16px 16px; background:var(--cmn-dialog, var(--cmn-surface)); border:1px solid var(--cmn-line); border-top:4px solid var(--cmn-accent); border-radius:12px; color:var(--cmn-ink); }",
    ".cmf-bar-top { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; }",
    ".cmf-bar-h { margin:2px 0 0; font-family:var(--cmn-serif); font-size:clamp(1.15rem, 1rem + .6vw, 1.4rem); color:var(--cmn-heading); }",
    ".cmf-bar-h:focus { outline:none; } .cmf-bar-h:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:3px; }",
    ".cmf-bar-m { margin:0; color:var(--cmn-ink-2); font-size:.92rem; }",
    ".cmf-bar-body { display:grid; gap:10px; min-width:0; }",
    ".cmf-bar-wrap { max-height:60vh; overflow-y:auto; border:1px solid var(--cmn-line); border-radius:8px; background:var(--cmn-surface); }",
    ".cmf-bar-wrap:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; }",
    ".cmf-bar-list { margin:0; padding:4px 8px 4px 30px; }",
    ".cmf-bar-list li { padding:6px 4px; border-bottom:1px solid var(--cmn-line-soft); overflow-wrap:anywhere; }",
    ".cmf-bar-list li.cmf-bar-on { background:var(--cmn-pill-bg); box-shadow:inset 4px 0 0 var(--cmn-accent); }",
    ".cmf-bar-sub { color:var(--cmn-muted); font-size:.88rem; }",
    ".cmf-bar-full { margin:0; font-size:.9rem; }",
    /* The row panel beside the Priority List: [ main + bar | row panel | Priority List ], never one over the other. */
    ".cmf-rowhost { display:none; }",
    ".cmf-row-on > .cmf-rowhost { display:block; grid-column:2; grid-row:1; min-width:0; position:sticky; top:8px; }",
    ".cmf-withjobs.cmf-row-on { grid-template-columns:minmax(0, 1fr) var(--cmf-row-w, 440px) var(--cmf-list-w, var(--cmf-jobs-w, 480px)); }",
    ".cmf-withjobs.cmf-row-on.cmf-jobs-off { grid-template-columns:minmax(0, 1fr) var(--cmf-row-w, 440px); }",
    ".cmf-row-on > .cmf-jobs { grid-column:3; }",
    /* A course table in the narrow panel keeps room for each header's sort word (a 24px target) and scrolls inside its own box. */
    ".cmf-rowhost .csb-panel table.csb-courses { min-width:40rem; } .cmf-rowhost .csb-courses .csb-c-units { width:4.75rem; } .cmf-rowhost .csb-courses .csb-c-top { width:4.5rem; }",
    ".cmf-rowhost > .csb-panel { position:relative; top:auto !important; right:auto !important; bottom:auto; left:auto; width:auto !important; height:calc(100vh - 16px); z-index:auto; border:1px solid var(--cmn-line); border-radius:12px; box-shadow:none; }",
    ".cmf-note-h { margin:0; font-size:.98rem; color:var(--cmn-heading); overflow-wrap:anywhere; }",
    ".cmf-note-label { margin:0; justify-self:start; font-size:.8rem; color:var(--cmn-ask-fg); background:var(--cmn-ask-bg); padding:3px 6px; }",
    ".cmf-note-acts { margin:0; display:flex; flex-wrap:wrap; gap:6px 14px; align-items:center; font-size:.92rem; }",
    ".cmf-note-acts a { display:inline-block; min-height:24px; line-height:24px; }",
    ".cmf-note-said { color:var(--cmn-muted); font-size:.85rem; }",
    ".cmf-note { margin:0; white-space:pre-wrap; overflow-wrap:anywhere; font-family:var(--cmn-sans); font-size:.9rem; line-height:1.45; border:1px solid var(--cmn-line); padding:10px; background:var(--cmn-surface); color:var(--cmn-ink); min-height:12rem; }",
    ".cmf-note-how { font-size:.85rem; color:var(--cmn-muted); } .cmf-note-how p { margin:6px 0 0; }",
    ".cmf-top-acts { display:inline-flex; gap:16px; align-items:baseline; }",
    "button.cmn-word.cmf-jobs-open[hidden] { display:none; }",
    /* The term hand-over's summary sits between two lines of text: a full 24px row with room around it (axe target-size). */
    "#cmf-term > summary { display:list-item; min-height:24px; line-height:24px; padding:2px 0; margin:4px 0; }",
    "@media (max-width: 899px) { .cmf-withjobs.cmf-row-on, .cmf-withjobs.cmf-row-on.cmf-jobs-off { grid-template-columns:minmax(0, 1fr); } .cmf-row-on > .cmf-jobs { grid-column:1; } .cmf-row-on > .cmf-rowhost { grid-column:1; grid-row:auto; position:static; } .cmf-rowhost > .csb-panel { position:fixed; top:0 !important; right:0 !important; bottom:0; left:0; width:100% !important; height:auto; z-index:1000; border-radius:0; } .cmf-rail .cmf-jobs-rail { flex-direction:row; flex-wrap:wrap; max-height:none; } }",
    "@media (max-width: 899px) { .cmf-withjobs { grid-template-columns:minmax(0, 1fr); } .cmf-jobs { grid-column:1; grid-row:auto; position:static; max-height:none; } .cmf-withjobs > .cmf-main { grid-row:auto; } .cmf-jobs-col { max-height:none; } .cmf-jobs-in { overflow:visible; } .cmf-jobs-grip { display:none; } .cmf-jobs-head, .cmf-jobs-in { padding-left:16px; } }",
    ".cmf-need { display:grid; gap:4px; align-content:start; min-width:0; }",
    ".cmf-need h4 { margin:0; font-size:.98rem; color:var(--cmn-heading); }",
    ".cmf-need p { margin:0; color:var(--cmn-ink-2); font-size:.92rem; }",
    ".cmf-owner { color:var(--cmn-muted); }",
    ".cmf-need-list { list-style:none; margin:0; padding:0; display:grid; gap:6px; }",
    ".cmf-need-list li { display:grid; gap:2px; min-width:0; overflow-wrap:anywhere; }",
    ".cmf-need-t { font-weight:600; }",
    "#cmf-cview th a, #cmf-cview td a { display:inline-block; min-height:24px; line-height:24px; }",
    ".cmf-held { display:grid; gap:4px; }",
    ".cmf-need p.cmf-standing { color:var(--cmn-muted); font-size:.86rem; } .cmf-need p.cmf-standing:empty { display:none; }",
    ".cmf-term-box { margin-top:4px; }",
    ".cmf-saved-list { margin:4px 0 0; padding-left:18px; color:var(--cmn-ink-2); font-size:.88rem; overflow-wrap:anywhere; }",
    ".cmf a, .cmf-jobs a { color:var(--cmn-link); text-underline-offset:3px; }",
    ".cmf a:hover, .cmf-jobs a:hover { color:var(--cmn-heading); }",
    ".cmf a:focus-visible, .cmf button.cmn-word:focus-visible, .cmf-jobs a:focus-visible, .cmf-jobs button.cmn-word:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:3px; border-radius:2px; }",
    ".cmf-need-links a, .cmf-links a, .cmf-need a { display:inline-block; min-height:24px; line-height:24px; }",
    /* The ask's minmax(340px) with COBI's side menu leaves ~950px at 1280, two groups wide; 280px keeps Collect /
       Curate / Connect side by side at 1280, which is what the ask wants, and a phone still gets one column. */
    /* The Collect detail view: a bottom bar under the cards while it is open, the column's full width, its tabs at
       50vh, resizable from the grip on its top edge; it holds the bottom of the window while the page scrolls. Tokens only. */
    ".cmf-cview { position:sticky; bottom:0; z-index:6; margin-top:18px; display:flex; flex-direction:column; min-width:0; box-sizing:border-box; padding:8px 16px 10px; background:var(--cmn-dialog, var(--cmn-surface)); border:1px solid var(--cmn-line); border-top:4px solid var(--cmn-accent); border-radius:12px 12px 0 0; color:var(--cmn-ink); box-shadow:0 -4px 14px var(--cmn-shadow, rgba(0,0,0,.08)); }",
    ".cmf-cdc-figs { display:grid; gap:2px; margin:6px 0 4px; }",
    ".cmf-cdc-h { margin:0; font-size:.85rem; font-weight:600; color:var(--cmn-ink-2); }",
    ".cmf-cdc-list { margin:0; padding-left:1.1rem; display:grid; gap:2px; font-size:.9rem; color:var(--cmn-ink-2); }",
    ".cmf-cdc-fig { color:var(--cmn-link); }",
    ".cmf-cdc-fig:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; }",
    ".cmf-cview-cdc { min-width:0; }",
    /* College Data Collection's side panel beside the view (Sam, 2026-11-23): the page gives up its width; 360px of the
       view always stays; below 900px the panel covers the view. */
    "@media (min-width: 900px) { .cmf-page.cmf-cdd-beside { padding-right:min(var(--cmf-cdd-pw, 480px), calc(100vw - 360px)); box-sizing:border-box; }"
      + " .cmf-cdd-beside .ccol, .cmf-cdd-beside #cmn-over .cmf-cview { margin-right:min(var(--cmf-cdd-pw, 480px), calc(100vw - 360px)); } }",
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
    ".cmf-big-link { color:inherit; text-decoration:underline; text-underline-offset:3px; }",
    ".cmf-big-link:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; }",
    ".cmf-cview-body { flex:1 1 auto; min-height:0; display:flex; flex-direction:column; gap:8px; margin-top:8px; }",
    ".cmf-cview-body[hidden], .cmf-cview-grip[hidden], .cmf-cview-panel[hidden] { display:none; }",
    ".cmf-cview-tabs { flex:none; display:flex; flex-wrap:wrap; gap:4px 18px; }",
    ".cmf-cview-tab[aria-selected='true'] { font-weight:700; text-decoration-thickness:3px; color:var(--cmn-heading); }",
    /* Rows take their content's height and the panel scrolls: an auto row let a table's scroll region (whose least
       height is 0) shrink to nothing once the lines above it filled the panel, and the Sources table never showed. */
    ".cmf-cview-panel { flex:1 1 auto; min-height:0; overflow-y:auto; display:grid; grid-auto-rows:max-content; gap:10px; align-content:start; padding:4px 2px 8px; }",
    ".cmf-cview-ph { margin:0; font-size:1rem; font-family:inherit; color:var(--cmn-heading); }",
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
    ".cmf-groups { display:grid; grid-template-columns:repeat(auto-fit, minmax(min(280px, 100%), 1fr)); gap:20px; align-items:start; }",
    ".cmf-group { display:grid; gap:12px; min-width:0; }",
    /* Bigger Collect / Curate / Connect headers (item 4). */
    ".cmf-group-h { margin:0; padding-bottom:4px; border-bottom:2px solid var(--cmn-gold); font-family:var(--cmn-serif); font-size:clamp(1.35rem, 3vw, 1.7rem); font-weight:700; color:var(--cmn-heading); }",
    ".cmf-group-cards { display:grid; grid-template-columns:repeat(auto-fit, minmax(min(340px, 100%), 1fr)); gap:16px; }",
    ".cmf-dates p.cmf-date-v { margin:0; }",
    ".cmf-card { background:var(--cmn-surface); border:1px solid var(--cmn-line); border-radius:12px; padding:18px 20px; display:flex; flex-direction:column; gap:10px; min-width:0; box-sizing:border-box; }",
    ".cmf-card-head { display:flex; flex-wrap:wrap; align-items:baseline; gap:6px 12px; }",
    ".cmf-card-t { margin:0; flex:1 1 auto; font-family:var(--cmn-serif); font-size:1.25rem; line-height:1.2; color:var(--cmn-heading); }",
    ".cmf-card-tl { display:inline-block; min-height:24px; line-height:24px; color:inherit; text-decoration:underline; text-decoration-thickness:1px; text-underline-offset:4px; }",
    ".cmf-card-tl:hover { text-decoration-thickness:2px; }",
    ".cmf-card-tl:focus-visible { outline:2px solid var(--cmn-heading); outline-offset:2px; }",
    ".cmf-headline { margin:0; color:var(--cmn-ink-2); font-size:.95rem; font-variant-numeric:tabular-nums; }",
    /* PR C2: the line under the headline, the marks (words, never a color alone) and each column's total. */
    ".cmf-subline { margin:4px 0 0; color:var(--cmn-ink-2); font-size:.9rem; }",
    /* Each card's goal (Sam, 2026-12-02): the 100% line, then one plain line per measure; a not-measured line is muted words. */
    ".cmf-goal { margin:6px 0 0; font-size:.9rem; color:var(--cmn-ink-2); }",
    ".cmf-goal-l { margin:0; } .cmf-goal-l strong { color:var(--cmn-heading); }",
    ".cmf-goal-subs { margin:2px 0 0; padding-left:18px; font-variant-numeric:tabular-nums; } .cmf-goal-sub { margin:1px 0; overflow-wrap:anywhere; }",
    ".cmf-goal-nm .cmf-goal-v { color:var(--cmn-muted); font-style:italic; }",
    ".cmf-cardmarks { margin:4px 0 0; display:flex; flex-wrap:wrap; gap:6px; font-size:.8rem; }",
    ".cmf-mark { color:var(--cmn-ask-fg); background:var(--cmn-ask-bg); border-radius:4px; padding:1px 6px; font-weight:600; }",
    /* The state is in the words; the weight only echoes it: needs action reads bold, waits and done read quiet. */
    ".cmf-mark-waits, .cmf-mark-cobi, .cmf-mark-done { color:var(--cmn-ink-2); background:transparent; font-weight:400; padding:1px 0; }",
    ".cmf-mark-done { color:var(--cmn-muted); }",
    ".cmf-job-mark { font-size:.8rem; }",
    ".cmf-job-acted { margin:2px 0 0; font-size:.85rem; color:var(--cmn-ink-2); } .cmf-acted-more summary { cursor:pointer; text-decoration:underline; }",
    ".cmf-mark-none { color:var(--cmn-muted); }",
    ".cmf-group-total { margin:0 0 8px; color:var(--cmn-ink-2); font-size:.9rem; }",
    ".cmf-big { font-family:var(--cmn-serif); font-size:1.75rem; font-weight:700; color:var(--cmn-title); letter-spacing:-0.02em; margin-right:4px; }",
    ".cmf-badge { display:inline-block; margin-left:4px; padding:1px 8px; border-radius:999px; background:var(--cmn-ask-bg); color:var(--cmn-ask-fg); font-size:.76rem; font-weight:700; }",
    ".cmf-x { display:flex; flex-direction:column; gap:10px; min-width:0; }",
    ".cmf-stage-b { font:inherit; letter-spacing:inherit; text-transform:inherit; color:var(--cmn-link); background:none; border:0; padding:0; min-height:24px; line-height:24px; text-decoration:underline; text-underline-offset:3px; cursor:pointer; }",
    ".cmf-stage-b[aria-expanded='false']::after { content:' (show)'; } .cmf-stage-b[aria-expanded='true']::after { content:' (hide)'; }",
    ".cmf-stage-b:focus-visible, .cmf-check:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; border-radius:2px; }",
    ".cmf .cmf-hl { background:var(--cmn-pill-bg); outline:2px solid var(--cmn-accent); outline-offset:2px; border-radius:3px; }",
    ".cmf-check:focus { outline:none; } .cmf-quick { margin:6px 0 2px; } .cmf-quick a { display:inline-block; vertical-align:top; min-height:24px; line-height:24px; }",
    ".cmf-stage { margin:14px 0 6px; font-size:.75rem; letter-spacing:.06em; text-transform:uppercase; color:var(--cmn-muted); border-bottom:2px solid var(--cmn-gold); padding-bottom:4px; }",
    ".cmf-check-h { margin:6px 0 4px; display:flex; flex-wrap:wrap; justify-content:space-between; gap:4px 12px; align-items:baseline; }",
    ".cmf-check-h > strong { color:var(--cmn-heading); }",
    ".cmf-check-fig { font-variant-numeric:tabular-nums; }",
    ".cmf-sub { margin:4px 0; color:var(--cmn-muted); font-size:.85rem; font-variant-numeric:tabular-nums; }",
    ".cmf-list { margin:4px 0; padding-left:18px; } .cmf-list li { margin:2px 0; } .cmf-list strong { color:var(--cmn-heading); }",
    ".cmf-act { margin:6px 0 0; display:flex; flex-wrap:wrap; gap:4px 16px; } .cmf-act-l { color:var(--cmn-muted); } .cmf-act a { display:inline-block; min-height:24px; line-height:24px; }",
    ".cmf-stack { height:10px; border-radius:999px; background:var(--cmn-track); overflow:hidden; display:flex; }",
    ".cmf-stack i { display:block; height:100%; background:var(--cmn-accent); } .cmf-stack-1 { opacity:.6; } .cmf-stack-2 { opacity:.3; }",
    ".cmf-meter { height:8px; border-radius:999px; background:var(--cmn-track); overflow:hidden; }",
    ".cmf-meter i { display:block; height:100%; border-radius:999px; background:var(--cmn-accent); }",
    ".cmf-stack { display:flex; height:10px; border-radius:999px; overflow:hidden; background:var(--cmn-track); }",
    ".cmf-stack i { display:block; height:100%; }",
    ".cmf-seg-settled { background:var(--cmn-accent); } .cmf-seg-rule { background:var(--cmf-seg-rule); } .cmf-seg-ace { background:var(--cmf-seg-ace); } .cmf-seg-cannot { background:var(--cmf-seg-cannot); }",
    /* Six lines, then an ellipsis; the max-height clamps nested lists too. Opening the card's method un-clamps it. */
    ".cmf-body { display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:6; line-clamp:6; overflow:hidden; max-height:calc(6 * 1.5em); line-height:1.5; font-size:.92rem; color:var(--cmn-ink); }",
    ".cmf-body p, .cmf-body ul, .cmf-body h4 { margin:0 0 4px; }",
    ".cmf-body ul { padding-left:18px; }",
    ".cmf-sub { font-size:.88rem; color:var(--cmn-heading); }",
    /* "...(more)" (item 6): an underlined word in the link blue, 24px tall. */
    ".cmf-more { all:unset; box-sizing:border-box; cursor:pointer; align-self:flex-start; min-height:24px; line-height:24px; color:var(--cmn-link); text-decoration:underline; text-underline-offset:3px; font-weight:600; font-size:.9rem; }",
    ".cmf-more:hover { color:var(--cmn-heading); }",
    ".cmf-more:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; border-radius:2px; }",
    ".cmf-more-body p, .cmf-more-body li { margin:6px 0 0; color:var(--cmn-ink-2); font-size:.9rem; }",
    ".cmf-more-body[hidden] { display:none; }",
    ".cmf-curlist { margin:4px 0 0; padding-left:18px; }",
    ".cmf-est { font-family:var(--cmn-sans); font-size:.85rem; font-weight:600; color:var(--cmn-ink-2); }",
    ".cmf-need-head { display:flex; flex-wrap:wrap; align-items:baseline; gap:4px 10px; }",
    ".cmf-need-body { display:grid; gap:4px; }",
    /* The Plan (item 5) and College Data Collection (item 8). */
    ".cmf-checks .cmf-body { display:block; -webkit-line-clamp:unset; line-clamp:none; max-height:none; overflow:visible; }",
    ".cmf-plan .cmf-body { display:block; -webkit-line-clamp:unset; line-clamp:none; max-height:none; overflow:visible; }",
    ".cmf-phases { display:grid; grid-template-columns:repeat(auto-fit, minmax(min(260px, 100%), 1fr)); gap:12px 24px; }",
    ".cmf-phase { min-width:0; } .cmf-phase h4 { margin:0; font-size:1rem; color:var(--cmn-heading); }",
    ".cmf-phase-sub { margin:0 0 4px; color:var(--cmn-muted); font-size:.88rem; }",
    ".cmf-phase-dl { margin:0; } .cmf-phase-dl dt { font-weight:700; color:var(--cmn-heading); font-size:.88rem; margin-top:6px; } .cmf-phase-dl dd { margin:0; }",
    ".cmf-cdc-lines { padding-left:18px; } .cmf-cdc-lines li { margin-bottom:4px; }",
    ".cmf-topfix { margin:0; font-size:.92rem; color:var(--cmn-ink); }",
    ".cmf-stuck { overflow-wrap:anywhere; }",
    ".cmf-unclamped .cmf-body { display:block; -webkit-line-clamp:unset; line-clamp:none; max-height:none; overflow:visible; }",
    ".cmf-links { margin-top:auto; min-height:3.4rem; display:flex; flex-wrap:wrap; align-content:flex-end; gap:4px 18px; font-size:.9rem; border-top:1px solid var(--cmn-line-soft); padding-top:8px; }",
    /* The fold in place: the trail strip, then one card at full width with its whole body. */
    ".cmf-page > [hidden] { display:none !important; }",
    ".cmf-foldview { display:grid; gap:12px; }",
    ".cmf-trail { display:flex; flex-wrap:wrap; align-items:baseline; gap:4px 10px; background:var(--cmn-track); border-radius:8px; padding:6px 12px; font-size:.92rem; }",
    ".cmf-trail a { display:inline-block; min-height:24px; line-height:24px; color:var(--cmn-link); text-decoration:underline; text-underline-offset:3px; font-weight:600; }",
    ".cmf-trail a:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; border-radius:2px; }",
    ".cmf-trail-here { color:var(--cmn-ink-2); }",
    ".cmf-trail-h { margin:0; font:inherit; display:inline; }",
    ".cmf-trail .cmf-trail-list { margin-left:auto; }",
    ".cmf-focal .cmf-fold { display:none; }",
    ".cmf-focal .cmf-body { display:block; -webkit-line-clamp:unset; line-clamp:none; max-height:none; overflow:visible; }",
    "@media (max-width: 560px) { .cmf-trail .cmf-trail-list { margin-left:0; } }",
    /* The card collapse (Sam, 2026-12-06, 8:51 AM PT): a collapsed card is its title, one key count and Expand, a short
       row that never stretches to a tall neighbor. Everything else on the card hides, named here, and any other part
       a later change adds to the card hides with them. */
    ".cmf-card.cmf-folded { min-height:0 !important; align-self:start; gap:4px; }",
    ".cmf-folded .cmf-goal, .cmf-folded .cmf-livefail, .cmf-folded .cmf-cdc-figs, .cmf-folded .cmf-subline, .cmf-folded .cmf-cardmarks, .cmf-folded .cmf-card-acted, .cmf-folded .cmf-x, .cmf-folded .cmf-links, .cmf-folded .cmf-pill, .cmf-folded .cmf-rest { display:none !important; }",
    ".cmf-card.cmf-folded > :not(.cmf-card-head):not(.cmf-headline) { display:none !important; }",
    /* The card's Expand / Collapse and the page's Expand all / Collapse all: underlined words in the link blue, at the
       body size and weight for the page control, each a 44 by 44 pixel target from padding alone. */
    ".cmf button.cmf-fold, .cmf button.cmf-all { display:inline-flex; align-items:center; justify-content:center; box-sizing:border-box; min-height:44px; min-width:44px; padding:0 6px; }",
    ".cmf button.cmf-all { font-weight:400; font-size:1rem; }",
    ".cmf button.cmf-refresh { display:inline-flex; align-items:center; justify-content:center; box-sizing:border-box; min-height:44px; min-width:44px; padding:0 6px; font-weight:400; font-size:1rem; }",
    ".cmf-refresh-line { margin:4px 0 0; color:var(--cmn-ink-2); }",
    ".cmf-park-h { margin:12px 0 4px; font-size:1rem; font-weight:600; }",
    ".cmf-park-list li { overflow-wrap:anywhere; }",
    ".cmf-card { scroll-margin:80px 0 16px; }",
    /* A card a link opened: a static gold ring until the focus leaves it or four seconds pass. */
    ".cmf-card.cmf-jumped { outline:3px solid var(--cmn-gold); outline-offset:2px; }",
    /* Print: what is open prints open, what is collapsed prints collapsed; a title row never splits from its count. */
    "@media print { .cmf-card { break-inside:avoid; min-height:0 !important; } .cmf-card-head, .cmf-headline { break-after:avoid; } .cmf-card.cmf-jumped { outline:none; } .cmf button.cmf-fold, .cmf button.cmf-all { min-height:0; } }",
    ".cmf-line { margin:0; color:var(--cmn-ink-2); max-width:var(--cpl-measure,none); }",
    ".cmf-muted { color:var(--cmn-muted); font-size:.9rem; }",
    ".cmf-livefail { margin:4px 0 0; color:var(--cmn-muted); font-size:.85rem; font-weight:400; }",
    "@media (max-width: 560px) { .cmf-page { margin:0; padding:20px 16px 36px; } .cmf-card { padding:16px; min-height:0; } .cmf-groups { grid-template-columns:minmax(0, 1fr); } .cmf-eta { padding:14px 16px; } }"
  ].join("\n");
  function ensureCss() {
    if (document.getElementById("cmf-css")) return;
    document.head.appendChild(el("style", { id: "cmf-tokens", text: TOKENS }));
    document.head.appendChild(el("style", { id: "cmf-css", text: CSS }));
  }

  window.CPL_COMMONS_FRONT = { boot: boot, over: over, model: model, phaseOne: phaseOne, render: render, migrate: migrate, readFold: readFold, KEYS: KEYS,
    CARD_FOLD: CARD_FOLD, cardFoldKey: cardFoldKey, cardCollapsed: cardCollapsed, keepCardFold: keepCardFold,
    focusJobs: focusJobs, focusNeeds: focusJobs, jobsAddress: jobsAddress, pickJob: function (n) { if (typeof n === "number" || /^\d+$/.test(String(n))) JOBS_PICK.n = JOBS_OPEN.pick = Math.max(1, n | 0); else JOBS_OPEN.pick = String(n || ""); if (NOW.M) redrawJobs(NOW.M); },
    jobsArrive: jobsArrive, JOBS_OPEN: JOBS_OPEN, toggleAll: toggleAll, jobsLeave: jobsLeave, writePrompt: writePrompt, openView: openView, closeBar: closeBar, closePanel: closePanel, closePrompt: closePrompt, nextJob: nextJob,
    layoutFront: layoutFront, botFor: botFor, botHref: botHref, PL: PL, JOB_NAMES: JOB_NAMES, confirmOf: confirmOf, jobItems: jobItems, orderJobs: orderJobs, jobOrder: jobOrder, gateOf: gateOf, orderState: orderState, orderFaults: orderFaults, upstreamOf: upstreamOf, GATE_METRICS: GATE_METRICS, rowActs: rowActs, jobRecheck: jobRecheck, rankOf: rankOf, rankWords: rankWords, rankWho: rankWho, RANK_UNIT: RANK_UNIT, foldsOf: foldsOf, jobNote: jobNote, needsModel: needsModel, setJobsOpen: setJobsOpen, openCourse: openCourse, closeCourse: closeCourse, foldCard: foldCard, unfoldCards: unfoldCards, foldedTo: function () { return PAGE.cur ? PAGE.cur.key() : ""; }, heldLive: heldLive, heldSplit: heldSplit, GOAL_METRICS: GOAL_METRICS, NOT_MEASURED: NOT_MEASURED, cardMarks: cardMarks, drawMarks: drawMarks, JOB_CARD: JOB_CARD, ACT_CARD: ACT_CARD, rulingsLoad: rulingsLoad, rulingsNow: rulingsNow, rulingMark: rulingMark, ruledTail: ruledTail, actDay: actDay, jobActs: jobActs, cardActs: cardActs, jobStates: jobStates, cardStates: cardStates, JOB_STATES: JOB_STATES, nextNeed: nextNeed, RULED: RULED, owedNow: owedNow, owedAsk: owedAsk, jump: jump, placeBack: placeBack, markBack: markBack, BACK: (backMod() || {}).BACK || null, LIVE: LIVE,
    exhibitsNow: exhibitsNow, crNow: crNow, refreshLive: refreshLive, crLive: crLive, crFigures: crFigures, redrawCards: redrawCards, CRL: CRL, LIVE_WORDS: LIVE_WORDS,
    FOLD_KEY: FOLD_KEY, ORDER_KEY: ORDER_KEY, DETAILS_ORDER_KEY: DETAILS_ORDER_KEY, DETAILS_FOLD_KEY: DETAILS_FOLD_KEY, FILES: FILES, ASKED: ASKED,
    openBar: openBar, closeCollectBar: closeCollectBar, barArrive: barArrive, CDC_FOLD: CDC_FOLD, cdcFolds: cdcFolds, cdcBarTile: cdcBarTile, barAddress: barAddress, barFigures: barFigures, redrawBar: redrawBar,
    BAR_TABS: BAR_TABS, BAR_H: BAR_H, CBAR: CBAR, BAR_PROG_COL: BAR_PROG_COL, BAR_NOT_DONE: BAR_NOT_DONE };
  /* scripts/build_priority_items.js writes kb/status/priority_items.json from this same code on main (COBIx, Dec 2). */
  window.CPL_COMMONS_FRONT.foldlook = { FOLDLOOK: FOLDLOOK, key: foldlookKey, split: foldlookSplit, acts: foldlookActs, live: foldlookLive, read: foldlookRead,
    merge: RULES.merge, fileOf: foldRulingsFile, liveOf: foldRulingsLive };
  window.CPL_COMMONS_FRONT.misfile = { MISFILE: MISFILE, of: misfileOf, split: misfileSplit, acts: misfileActs, live: misfileLive, line: misfileLine, ROUND: MISFILE_ROUND };
  window.CPL_COMMONS_FRONT.jobCard = jobCard;
  window.CPL_COMMONS_FRONT.nosubj = { NOSUBJ: NOSUBJ, of: nosubjOf, apply: nosubjApply, figures: nosubjFigures, metric: nosubjMetric, acts: nosubjActs, load: nosubjLoad, live: nosubjLive };
  window.CPL_COMMONS_FRONT.capNames = capNames;
  window.CPL_COMMONS_FRONT.LIVE_FAIL = LIVE_FAIL;
  window.CPL_COMMONS_FRONT.NOW = NOW;   /* the model the page drew last (tests read its live errors) */
  window.CPL_COMMONS_FRONT.PILLARS = PILLARS;
  /* The drop-when-ruled split (Clarity, 2026-12-07): Sam's numbered list and COBI's section. */
  window.CPL_COMMONS_FRONT.droplist = { awaitingSam: awaitingSam, splitJobs: splitJobs, parkedOf: parkedOf, jobRef: jobRef, longDay: longDay, sweepNote: sweepNote,
    cobiPrompt: cobiPrompt, setCobiOpen: setCobiOpen, COBI_SEC: COBI_SEC, COBI_STATE: COBI_STATE, JOBS: JOBS, drawJobs: drawJobs };
  window.CPL_COMMONS_FRONT.foldretire = { FOLDRETIRE: FOLDRETIRE, split: foldretireSplit, acts: foldretireActs, live: foldretireLive, read: foldretireRead,
    merge: RULES.merge, fileOf: foldRulingsFile, liveOf: foldRulingsLive };
  window.CPL_COMMONS_FRONT.SITE = SITE;
})();
