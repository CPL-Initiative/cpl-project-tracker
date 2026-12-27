// commons_data.js — the Commons data dashboard (#3215): slice 1, the statewide tiles and the college list; slice 2, a
// college's row that opens in place and the same college in a side panel; slice 3, the overall bar and the live counts
// (the builder's "live" and "overall" keys, basis live, each figure with its date in words and TBA until the first live
// read), the data dictionary (#collect/dictionary, the "dictionary" key), the API checklist (#collect/apis,
// the "apis" key; an unverified status never counts as connected), the district roll-up (#collect/districts,
// S648), the catalog platform filter, and one "Coming next"
// section naming what the mock shows beyond these, each with what it waits on.
//
// Sam, 2026-11-13, relayed by COBIx on #3215: a Commons dashboard for each college's datasets we pull, how complete
// and how trustworthy each one is, what is in the way and who can help, in the Funding Follow-up Dashboard's pattern
// (csm_workspace.js: figures across the top, each the button that opens the list it counts; a college list under
// them; a side panel). Slice 1 drew the figures and the list. Slice 2 opens a college's row in place (each dataset the
// builder holds for it, with its bar, stamp and gaps) and draws the same college in a side panel (datasets grouped as
// the mock groups them, dates, gaps, asks, cost, sources; TBA with its reason where no committed file supplies one).
// Still to come (the page's own "Coming next" section): AI workers, integrations per college, the College view
// (internal only), the JST funnel, and the per-college reads of PPM, descriptions, MIS and COE.
//
// What it reads, committed files the site already serves (it WRITES NOTHING):
//   kb/status/commons_data.json   built by kb/_build_commons_data_status.py from the identity crosswalk, the harvest's
//                                 committed per-college files (through the gap census's own functions), the SLO
//                                 queue, the source scouts and any committed spot-check receipt.
//   kb/status/commons_data_programs/<slug>.json   the same builder's per-college list of the programs still to pass,
//                                 each with its cause, lever and catalog page (S649); read only when that college's row
//                                 or panel opens, so a cause opens its programs at .../college/<slug>/cause/<key>.
// A figure the file marks TBA reads TBA, with its reason; nothing here is estimated or carried from the mock.
//
// Loaded by commons.js when the address names it (#collect, #collect/<filter>, the platform filter at
// #collect[/<filter>]/platform/<key>, a college's panel at #collect[/<filter>][/platform/<key>]/college/<slug>,
// and the two views at #collect/dictionary and #collect/apis). The view, the filter, the platform and the
// panel's college last the visit and live only in the address; the sort, the search, the open row and the panel's width last the visit. Tokens only (the tab's --cmn roles), words
// for every control, no glyphs.
(function () {
  "use strict";

  var FILE = "kb/status/commons_data.json";
  var GITHUB_REPO = "https://github.com/cpl-initiative/cpl-project-tracker/";
  /* The view's name (Sam, Nov 13, 5:56 AM PT, on #3229: "rename it College Data Collection"). */
  var TITLE = "College Data Collection";
  var TZ = "America/Los_Angeles";

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] == null) continue;
      if (k === "text") e.textContent = attrs[k];
      else if (k === "cls") e.className = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) {
      if (c != null) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return e;
  }
  function fmt(n) { return n == null ? "" : Number(n).toLocaleString("en-US"); }
  function plural(n, one, many) { return fmt(n) + " " + (Number(n) === 1 ? one : many); }
  function pct(n, d) { return n == null || !d ? null : n / d; }
  /* A file path is for the team, folded under a word, never in the line a reader sees first (COBIx on #3510, A5). */
  function teamFiles(label, text) {
    return el("details", { cls: "cdd-src cdd-files", "data-team-files": "" }, [el("summary", { text: "For the team: " + label.charAt(0).toLowerCase() + label.slice(1) }), el("p", { text: text })]);
  }
  function day(v) {
    if (!v) return "";
    var d = new Date(v);
    if (isNaN(d.getTime())) return "";
    try { return d.toLocaleDateString("en-US", { timeZone: TZ, month: "short", day: "numeric", year: "numeric" }); }
    catch (e) { return d.toISOString().slice(0, 10); }
  }
  /* The age cue, from the thresholds the builder writes (rule.age_days), never restated here. */
  function age(v, rule, now) {
    if (!v) return null;
    var t = new Date(v).getTime();
    if (isNaN(t)) return null;
    var a = ((rule && rule.age_days) || {}), days = ((now || new Date()).getTime() - t) / 86400000;
    if (a.fresh != null && days <= a.fresh) return "fresh";
    if (a.recent != null && days <= a.recent) return "recent";
    return "stale";
  }
  /* The SLO read queue's state in words (COBIx on #3510, A5): "held" is an insider word, said as paused. */
  function sloState(st) { return st === "held" ? "paused" : st === "none" ? "has nothing to read" : String(st || ""); }
  /* Loaded outranks a note (S761; Sam, 2026-12-01: "Load, don't hold"; kb/loaded_outranks_notes.py): the live counts of
     SLO and objective courses on the college's programs active in COCI, misfiled rows already left out by the live read. A queue
     row speaks for a college only while nothing is loaded; beside loaded courses it is an old verdict to review. */
  function outlineCounts(M, c) {
    var lv = liveOf(M, c), pc = (lv && lv.program_courses) || {}, oc = (lv && lv.outcomes) || {};
    return { of: pc.active_courses, slo: oc.slo_courses_on_active || 0, obj: oc.objective_courses_on_active || 0, live: !!lv };
  }
  function loadedOn(M, c) { var n = outlineCounts(M, c); return n.slo > 0 || n.obj > 0; }
  /* A date-only "on" is read at noon UTC, so the Pacific day stays the day the note was written. */
  function oldVerdict(q) { var bits = [q.on ? day(/^\d{4}-\d\d-\d\d$/.test(q.on) ? q.on + "T12:00:00Z" : q.on) : "", /^S\d+\w*$/.test(q.by || "") ? q.by : ""].filter(Boolean); return "loaded; old verdict to review" + (bits.length ? " (" + bits.join(", ") + ")" : ""); }   /* q.by shows only as a session id, never a person */
  function costPer(c) { return c.cost_usd != null && c.passed_at_read ? c.cost_usd / c.passed_at_read : null; }
  /* A stamp in Pacific time with its hour; a bare date (the SLO queue's "on") is a calendar day and is shown as one. */
  function when(v) {
    if (!v) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(v))) {
      try { return new Date(v + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" }); } catch (e) { return String(v); }
    }
    var d = new Date(v);
    if (isNaN(d.getTime())) return "";
    try { return d.toLocaleString("en-US", { timeZone: TZ, month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) + " PT"; }
    catch (e) { return d.toISOString().slice(0, 16).replace("T", " ") + " UTC"; }
  }
  /* A college's address word: its name, lowercased, accents dropped, words joined by hyphens (Cañada College is
     canada-college). Names are unique in the crosswalk, so the word is too. */
  function slugOf(c) {
    var n = String((c && c.name) || "");
    try { n = n.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); } catch (e) { /* an old engine keeps the accent */ }
    return n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }
  function bySlug(M, slug) { return slug ? M.colleges.filter(function (c) { return slugOf(c) === slug; })[0] || M.colleges.filter(function (c) { return c.slug === slug; })[0] || null : null; }
  function byId(M, id) { return id == null ? null : M.colleges.filter(function (c) { return String(c.id) === String(id); })[0] || null; }
  var PLATFORMS = { courseleaf: "CourseLeaf", acalog: "Acalog", curriqunet: "CurriQunet", elumen: "eLumen", coursedog: "Coursedog",
    smartcatalog: "SmartCatalog", custom_html: "The college's own web pages", pdf: "PDF" };
  function words(v) { return String(v == null ? "" : v).replace(/_/g, " "); }
  function platformWord(v) { return v ? (PLATFORMS[v] || words(v)) : ""; }
  function minutes(sec) { return sec == null ? "" : (sec < 90 ? Math.round(sec) + " seconds" : Math.round(sec / 60) + " minutes"); }

  /* ── the filters each figure opens: one predicate, so the figure counts exactly the list it opens ── */
  var FILTERS = {
    all: { word: "All colleges", test: function () { return true; } },
    /* Collected: a committed program-requirements capture with its records (Sam, Nov 13, #3229: "instead of
       Harvested, let's use the word Collected"; the builder's field keeps its name, harvested). */
    collected: { word: "Collected", test: function (c) { return c.harvested; } },
    unread: { word: "Not collected yet", test: function (c) { return !c.harvested; } },
    /* Collected, but the capture read an older catalog year than the newest any capture read (#3229's table). */
    reread: { word: "Needs a re-read for the newest catalog", test: function (c, M) { var y = newestYear(M || VIEW.M); return !!(c.harvested && y && c.catalog_year && c.catalog_year < y); } },
    /* Collection freshness, from each capture's start and the builder's own thresholds (rule.age_days). */
    fresh: { word: "Collected within a week", test: function (c, M) { return ageOf(c, M) === "fresh"; } },
    recent: { word: "Collected within a month", test: function (c, M) { return ageOf(c, M) === "recent"; } },
    stale: { word: "Collected more than a month ago", test: function (c, M) { return ageOf(c, M) === "stale"; } },
    gaps: { word: "Programs still to pass", test: function (c) { return c.harvested && prOf(c).gap > 0; } },
    slo: { word: "SLO read waiting", test: function (c, M) { return !!c.slo_queue && !loadedOn(M || VIEW.M, c); } },
    scouted: { word: "Catalog websites pre-checked", test: function (c) { return !!c.scout; } },
    noncredit: { word: "Continuing education", test: function (c) { return c.kind === "continuing_education"; } },
    strong: { word: "Confidence strong", test: function (c) { return level(c) === "strong"; } },
    partial: { word: "Confidence partial", test: function (c) { return level(c) === "partial"; } },
    limited: { word: "Confidence limited", test: function (c) { return level(c) === "limited"; } },
    overall: { word: "Colleges with an overall bar", test: function (c, M) { return !!overallOf(M || VIEW.M, c); } },
    /* Program pathway maps (#3310, COBIx's review of #3316): the colleges whose term-by-term maps are committed, and
       the colleges by mapState, so the statewide line's counts each open what they count. */
    maps: { word: "Program maps held", test: function (c) { return ((c.collection || {}).maps || {}).held > 0; } },
    /* Held by mapState (the mapper's member list or a registry map source) with no map committed yet, so the four
       counts on the statewide line add up to every college (COBIx, 18:26Z on #3316). */
    maps_published: { word: "Program maps: published, not yet committed", test: function (c, M) { return mapState(M || VIEW.M, c) === "held" && !(((c.collection || {}).maps || {}).held > 0); } },
    maps_none: { word: "Program maps: none found when looked for", test: function (c, M) { return mapState(M || VIEW.M, c) === "none"; } },
    maps_unknown: { word: "Program maps: not looked for yet", test: function (c, M) { return mapState(M || VIEW.M, c) === "unknown"; } },
    /* The Collect bar's counts (Sam, 2026-11-21, item 8): each count opens this list filtered to the colleges it counts,
       through these words. One predicate a word, so the count and the list agree. */
    catalogs_done: { word: "Catalogs: every program active in COCI collected", test: function (c, M) { return catalogState(M || VIEW.M, c) === "done"; } },
    catalogs_progress: { word: "Catalogs: programs still to pass", test: function (c, M) { return catalogState(M || VIEW.M, c) === "progress"; } },
    catalogs_stuck: { word: "Catalogs: waiting on a person or a fix", test: function (c, M) { return catalogState(M || VIEW.M, c) === "stuck"; } },
    outlines_done: { word: "Course outlines: SLOs and objectives on every course", test: function (c, M) { return outlineState(M || VIEW.M, c) === "done"; } },
    outlines_progress: { word: "Course outlines: in progress", test: function (c, M) { return outlineState(M || VIEW.M, c) === "progress"; } },
    outlines_stuck: { word: "Course outlines: nothing loaded and no read can run", test: function (c, M) { return outlineState(M || VIEW.M, c) === "stuck"; } }
  };
  /* A college's catalog state: done when every program in its count passes; stuck when no catalog is collected or the
     scout found the catalog blocked (the fix is the scout's challenge); otherwise in progress. */
  function catalogState(M, c) {
    if (!c) return "";
    if (!c.harvested || (c.scout && c.scout.recommendation === "blocked")) return "stuck";
    var P = prOf(c);
    return P.gap === 0 ? "done" : "progress";
  }
  /* A college's course outline state, from the database count, loaded counts first (S761; the same rule as
     kb/loaded_outranks_notes.py state()): done when SLOs and objectives sit on every course in its programs active in COCI;
     progress when any are loaded; stuck when nothing is loaded and no read can run: its SLO read has nothing to read
     or is paused (the file's own reason is the fix), or the nightly scheduler has no read to run there (#4478: the
     builder's slo_next, from scripts/next_slo_colleges.py, runnable when it names a trigger file). */
  function outlineState(M, c) {
    if (!c) return "";
    var n = outlineCounts(M, c), q = c.slo_queue, nx = c.slo_next;
    if (n.of > 0 && n.slo >= n.of && n.obj >= n.of) return "done";
    if (n.slo > 0 || n.obj > 0) return "progress";
    if (q && (q.state === "none" || q.state === "held")) return "stuck";
    if (nx && nx.runnable === false) return "stuck";
    return "progress";
  }
  /* The fix a stuck college waits on, in the file's own words. */
  function stuckFix(c, dataset) {
    /* The reason's first clause: the panel holds the rest. */
    if (dataset === "outlines") { var why = (c.slo_queue && c.slo_queue.why) || (c.slo_next && c.slo_next.runnable === false && c.slo_next.why) || ""; return why ? String(why).split(/[;:(]/)[0].trim() : ""; }
    if (!c.harvested) return "no catalog collected yet";
    /* The scout writes "none" where it looked and found no wall, so that college waits on no fix here. */
    var wall = c.scout && c.scout.challenge;
    return wall && wall !== "none" ? "a " + words(wall) + " blocks our reader at the catalog" : "";
  }
  /* A fix word (fix_<lever key>): the colleges a fix in the rule's lever list reaches (Sam's item 8 top line). */
  function filterOf(k) {
    if (own(FILTERS, k)) return FILTERS[k];
    var m = /^fix_([a-z_]+)$/.exec(String(k || "")), L = m && (((VIEW.M || {}).rule || {}).levers || {});
    if (!m || !L || !own(L, m[1])) return null;
    var key = m[1];
    return { word: "Colleges this fix reaches: " + L[key].what, test: function (c) { return (leversOf(c)[key] || 0) > 0; } };
  }
  /* A college's program-maps state, the one rule the statewide line and the Program pathway maps card share (the card
     reads it through its helpers): held when the mapper member list names the college, the registry holds a map source
     or a map is committed; none when the registry's reader looked and found none; otherwise unknown. */
  function mapState(M, c) {
    var k = (c && c.collection) || {}, g = ((liveOf(M, c) || {}).registry) || null;
    var reg = !g || g.row === false ? "unknown" : g.sequence_source ? "held" : g.sequence_checked ? "none" : "unknown";
    return k.ppm_member || reg === "held" || ((k.maps || {}).held) ? "held" : reg === "none" ? "none" : "unknown";
  }
  /* The level the builder wrote from the rule (rule.confidence); the page never derives one of its own. */
  function level(c) { return c && c.confidence ? c.confidence.level : null; }
  var LEVEL_RANK = { strong: 3, partial: 2, limited: 1 };
  var FILTER_SORT = { gaps: { k: "gap", d: -1 }, unread: { k: "name", d: 1 }, overall: { k: "overall", d: 1 } };
  /* An old address keeps working: #collect/harvested opens the Collected list. */
  var FILTER_ALIAS = { harvested: "collected" };
  function ageOf(c, M) { return c && c.harvested && c.read_at ? age(c.read_at, (M || VIEW.M || {}).rule, VIEW.now) : null; }
  /* The newest catalog year any committed capture read ("2026-2027"), the year a re-read is measured against. */
  function newestYear(M) {
    var y = "";
    ((M && M.colleges) || []).forEach(function (c) { if (c.harvested && c.catalog_year && c.catalog_year > y) y = c.catalog_year; });
    return y;
  }
  /* "2026-2027" as "2026-27". */
  function yearWords(y) { var m = /^(\d{4})-\d{2}(\d{2})$/.exec(String(y || "")); return m ? m[1] + "-" + m[2] : String(y || ""); }
  /* The confidence mix in words, the way a completeness figure carries it beside itself (Sam, Nov 13, #3229 comment
     6857124403: "upfocus the confidence and completeness indicators"): each level is a word, never a color alone. */
  function confWords(M) {
    var n = function (k) { return listFor(M, k).length; };
    var parts = [["limited", n("limited")], ["partial", n("partial")], ["strong", n("strong")]].filter(function (p) { return p[1]; })
      .sort(function (a, b) { return b[1] - a[1]; });
    if (!parts.length || (M.tba || {}).confidence) return "";
    return "Confidence: " + parts.map(function (p, i) { return p[0] + " at " + (i ? fmt(p[1]) : plural(p[1], "college", "colleges")); }).join(", ");
  }

  function model(data) {
    data = data || {};
    var colleges = Array.isArray(data.colleges) ? data.colleges : [];
    var obj = function (v) { return v && typeof v === "object" && !Array.isArray(v) ? v : {}; };
    return { colleges: colleges, statewide: data.statewide || {}, rule: data.rule || {}, tba: data.tba || {},
      sources: data.sources || {}, written: data.written_at || "", fields: data.fields || {},
      live: obj(data.live), overall: obj(data.overall), dictionary: obj(data.dictionary), apis: obj(data.apis), census_live: obj(data.census_live),
      collection: obj(data.collection),   // the college cards' statewide facts (#3310)
      blocked: data.blocked_hunt && typeof data.blocked_hunt === "object" ? data.blocked_hunt : null,
      cor: data.cor_needed && typeof data.cor_needed === "object" && Array.isArray(data.cor_needed.groups) ? data.cor_needed : null };
  }
  function listFor(M, filter) {
    var f = filterOf(filter) || FILTERS.all;
    return M.colleges.filter(function (c) { return f.test(c, M); });
  }

  /* ── slice 3: the live read (the builder's "live" and "overall" keys, basis live) ──
     Its figures always carry their basis and date in words, apart from the committed files' figures, and read TBA
     until the first live read. A read the builder kept after a later attempt failed says so, with the earlier date. */
  function liveRead(M) {
    var L = M.live || {}, O = M.overall || {};
    return L.basis === "live" && L.state === "read" && !!L.read_at && O.state === "read";
  }
  function attemptFailed(M) { var a = (M.live || {}).last_attempt; return a && a.ok === false ? a : null; }
  /* "live read, Nov 13, 2026", the basis and date every live figure carries. */
  function liveWords(M) { return "database count, " + (day((M.live || {}).read_at) || "on a date the file does not give"); }
  /* What a reader needs beside a live figure: the earlier read's date when the builder kept it. */
  function keptWords(M) {
    var a = attemptFailed(M);
    if (!a || !liveRead(M)) return "";
    return "The latest database count" + (a.at ? ", " + day(a.at) + "," : "") + " did not complete (" + words(a.error_class || "other") + "); these figures are from the earlier read of " + day(M.live.read_at) + ".";
  }
  /* Why a live figure reads TBA. */
  function liveReason(M) {
    var a = attemptFailed(M);
    return "The database count has not run yet." + (a ? " Its last attempt" + (a.at ? ", " + day(a.at) + "," : "") + " did not complete (" + words(a.error_class || "other") + ")." : "");
  }
  function overallOf(M, c) {
    if (!liveRead(M) || !c) return null;
    var o = ((M.overall || {}).colleges || {})[String(c.id)];
    return o && typeof o.value === "number" ? o : null;
  }
  function liveOf(M, c) {
    if (!liveRead(M) || !c) return null;
    return ((M.live || {}).colleges || {})[String(c.id)] || null;
  }
  var MISSING = "The database count holds no counts for this college.";
  var NO_COUNT = "The database count holds this college but no count for this figure.";
  function liveSrc(M, k) { return ((M.live || {}).tables || {})[k] || "the live counts"; }
  function pc(v) { return v == null ? "" : Math.round(v * 100) + "%"; }
  /* A registry boolean in words: the registry records a link only when one is seen, so the word is "held". */
  function heldWord(v) { return v ? "held" : "not held"; }

  /* ── slice 3: the catalog platform each harvested college's capture read (shareable), a filter of words ── */
  function platformsOf(M, filter) {
    var n = {};
    (filter ? listFor(M, filter) : M.colleges).forEach(function (c) { if (c.platform) n[c.platform] = (n[c.platform] || 0) + 1; });
    return Object.keys(n).sort(function (a, b) { return n[b] - n[a] || platformWord(a).localeCompare(platformWord(b)); }).map(function (k) { return [k, n[k]]; });
  }

  /* The figures across the top. A figure that counts colleges is the button that opens them; a figure summed over
     many colleges stays plain (CLAUDE.md: a figure card opens what it counts); an unread figure reads TBA. */
  /* The order is Sam's (Nov 13, #3229): what is collected, then how confident we are and how complete it is, each
     completeness figure with its confidence beside it; then what is still in the way; then the team's own figures.
     Every card carries a one-line definition under its number. A card whose count is zero and says nothing (Not
     collected yet, a re-read nobody needs) is left out, so no card can empty the list. */
  function tiles(M) {
    var S = M.statewide, n = function (k) { return listFor(M, k).length; };
    var p = pct(S.passing, S.programs), cp = S.cost_receipts && S.passed_at_read ? S.cost_usd / S.passed_at_read : null;
    var conf = confWords(M), ny = newestYear(M);
    return [
      { f: "collected", v: fmt(n("collected")) + " of " + fmt(n("all")), l: "Collected",
        d: "A committed program-requirements capture with its records is on file. " + plural(n("all") - n("noncredit"), "college", "colleges") + " and " + plural(n("noncredit"), "continuing-education campus", "continuing-education campuses") + ", in " + plural(S.districts, "district", "districts") + "." },
      n("unread") ? { f: "unread", v: fmt(n("unread")), l: "Not collected yet", d: "No committed capture yet; shown as not collected, never as zero complete." } : null,
      M.tba.confidence ? { v: "TBA", l: "Confidence", d: M.tba.confidence, tba: true }
        /* The card's line is the builder's (rule.confidence_card), written from the same thresholds as each level. */
        : { l: "Confidence", parts: [["strong", n("strong")], ["partial", n("partial")], ["limited", n("limited")]],
          d: (M.rule || {}).confidence_card || (M.rule || {}).confidence || "The level the builder writes for each college from its spot-check receipts." },
      /* Two bases sit side by side, so each definition starts with its own: the captures list every program the
         collection reads (Active, Active - Teachout Only and Approved: STATUS_FILTER in kb/_program_requirements_college.py),
         and the live card beside it counts programs active in COCI only. */
      p == null ? { v: "TBA", l: "Program requirements passing", d: "No committed capture lists a program yet.", tba: true }
        : { v: Math.round(p * 100) + "%", l: "Program requirements passing", conf: conf,
          d: "Of the " + fmt(S.programs) + " programs listed in the committed captures, " + fmt(S.passing) + " pass the machine checks: coverage, nothing invented, units equal or unstated. The captures list Active, Teachout and Approved programs; the Programs active in COCI card counts programs active in COCI only." },
      activeTile(M, conf),
      overallTile(M, conf),
      /* It counts programs, so the card stays plain; the word inside it opens the colleges that hold them. */
      censusTile(M, n),
      /* Without the builder's thresholds every capture would read stale, so the card reads TBA with its reason. */
      freshWords(M) ? { l: "Collection freshness", parts: [["fresh", n("fresh"), "fresh"], ["recent", n("recent"), "recent"], ["stale", n("stale"), "stale"]], d: freshWords(M) }
        : { v: "TBA", l: "Collection freshness", d: "The file gives no freshness thresholds (rule.age_days), so no capture's age is read.", tba: true },
      ny && n("reread") ? { f: "reread", v: fmt(n("reread")), l: "Needs a " + yearWords(ny) + " re-read", d: "Collected, but the committed capture read an earlier catalog year." } : null,
      slosTile(M),
      { f: "slo", v: fmt(n("slo")), l: "Student learning outcome (SLO) read waiting", d: "Colleges with no SLOs or objectives loaded on their programs active in COCI, because their pages print none, the read is paused, or it waits on a reader." },
      /* #4478 (Sam, 2026-12-09): plain words, the share of every college, and the day of the last check. */
      (function () { var last = M.colleges.reduce(function (m, c) { var t = c.scout && c.scout.checked_at; return t && t > m ? t : m; }, "");
        return { f: "scouted", v: fmt(n("scouted")) + " of " + fmt(M.colleges.length), l: "Catalog websites pre-checked",
          d: "Colleges whose catalog website was checked ahead of a collection wave (" + (S.scout_barrier ? fmt(S.scout_barrier) + " blocked" : "none blocked") + ")" + (last ? ", last checked " + when(last) : "") + ". Not a completeness score." }; })(),
      cp == null ? { v: "TBA", l: "Read cost per passing program", d: "No committed read receipt carries a cost yet.", tba: true }
        : { v: "$" + cp.toFixed(3), l: "Read cost per passing program", d: costWords(S) },
      apiTile(M)
    ];
  }
  /* The cost card's line (COBIx on #3510, A3 and A4): two totals side by side, so it says what each counts, defines
     "receipts" and "runs" in the same sentence, says why the totals differ, and writes the date in words. */
  function costWords(S) {
    var usd = function (v) { return "$" + Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    var out = "Dollars spent reading the colleges' catalogs, divided by the programs that passed the machine checks when they were read: " + usd(S.cost_usd) +
      " over " + fmt(S.passed_at_read) + " programs, from " + fmt(S.cost_receipts) + " receipts (the record each college's read files, with what its records cost).";
    if (S.spent_usd == null) return out + " What the reading jobs paid themselves: TBA.";
    return out + " What the reading jobs paid themselves: " + usd(S.spent_usd) + " over " + fmt(S.spent_runs) + " runs (each run is one reading job, with its own cost), since " +
      (when(S.spent_since) || "a date the file does not give") + ". The totals differ because the receipts keep the cost of every record on file, whichever job paid for it, while the runs count only the jobs since that date, and a job that only rechecks records it already holds costs nothing.";
  }
  /* Active programs with a passing record, of the Active programs: the live table's completeness count, basis live,
     with its confidence beside it (Sam's direction on #3229: a completeness count with its confidence level beside it). A figure
     summed over every college stays plain. */
  /* Programs still to pass, on the gap census's live base where it holds the colleges (review of #3261, round 2): the
     figure equals the census's gap, and each college's causes sum to its share. */
  function censusTile(M, n) {
    var CL = M.census_live || {}, S0 = M.statewide;
    var open = n("gaps") ? { f: "gaps", word: "Their " + plural(n("gaps"), "college", "colleges") + ", most first" } : null;
    if (CL.basis === "live" && CL.colleges)
      return { v: fmt(CL.gap), l: "Programs still to pass", open: open,
        d: "Of the " + fmt(CL.programs) + " programs active in COCI in the gap census's database count (" + (when(CL.at) || "on a date the file does not give") + "), those without a passing record; each college's causes sum to its figure." +
          (CL.colleges < S0.harvested ? " " + plural(S0.harvested - CL.colleges, "college reads", "colleges read") + " from the committed captures." : "") };
    return { v: fmt(S0.gap), l: "Programs still to pass", open: open,
      d: "Of the " + fmt(S0.programs) + " programs listed in the committed captures, those that do not yet pass the machine checks." };
  }
  /* The program-records figure the Collect bar and the Priority List show (#3566: "#collect shows the same program-records date
     and count as Commons"): the headline's count, computed once in commons_program_records.js from the file the ETA
     clock reads. null when either is not loaded, and the tile then reads the live table as before. */
  function programRecords() {
    var PRG = window.CPL_PROGRAM_RECORDS, E = window.CPL_COMMONS_ETA, pr = E && E.ST ? E.ST.pr : null;
    return PRG && pr ? PRG.compute(pr) : null;
  }
  function activeTile(M, conf) {
    var R = programRecords();
    if (R) return { v: fmt(R.complete) + " of " + fmt(R.active), l: "Programs active in COCI complete", conf: conf,
      d: "Of the " + fmt(R.active) + " programs active in COCI, those with a complete program record on " + when(R.day) + ", the daily count the CPL Commons page and the ETA clock read." };
    var st = (M.live || {}).statewide || {}, pr = st.programs || {}, rc = st.records || {};
    if (!liveRead(M)) return { v: "TBA", l: "Programs active in COCI complete", d: liveReason(M), tba: true };
    if (pr.active == null || rc.active_passing == null) return { v: "TBA", l: "Programs active in COCI complete", d: "The database count holds no statewide count of programs active in COCI.", tba: true };
    return { v: fmt(rc.active_passing) + " of " + fmt(pr.active), l: "Programs active in COCI complete", conf: conf, basis: liveWords(M),
      d: "Of the " + fmt(pr.active) + " programs active in COCI, " + liveWords(M) + ", those with a passing record in the live program requirements table." + (keptWords(M) ? " " + keptWords(M) : "") };
  }
  /* Collection freshness's line, from the builder's thresholds; without them it names no day count. */
  function freshWords(M) {
    var a = (M.rule || {}).age_days;
    if (!a || a.fresh == null || a.recent == null) return "";
    return "From each capture's start: fresh within " + a.fresh + " days, recent within " + a.recent + ", stale after.";
  }
  /* The statewide overall figure: the mean of the colleges' overall bars, basis live; it opens those colleges,
     lowest first. Until the first live read it reads TBA and says why. */
  function overallTile(M, conf) {
    var st = (M.overall || {}).statewide || {};
    if (!liveRead(M) || st.mean == null) return { v: "TBA", l: "Overall completeness", d: liveReason(M), tba: true };
    return { f: "overall", v: pc(st.mean), l: "Overall completeness", basis: liveWords(M), conf: conf,
      d: "The mean of " + fmt(st.colleges) + " colleges' overall bars, " + liveWords(M) + ". " + (keptWords(M) ? keptWords(M) + " " : "") + "Opens them, lowest first." };
  }
  /* The API checklist's figure: connected, of the APIs a connection is needed for. A status the builder reads
     unverified never counts as connected. It opens the checklist. */
  function apiCount(M) {
    var rows = Array.isArray((M.apis || {}).rows) ? M.apis.rows : [];
    var need = rows.filter(function (r) { return r.needed === "yes"; });
    return { rows: rows, need: need.length, connected: need.filter(function (r) { return r.status === "connected"; }).length,
      unverified: rows.filter(function (r) { return r.status === "unverified"; }).length };
  }
  /* Colleges whose course SLOs the live read holds (Sam, in session, S649: "need a link to show the colleges with
     collected slos"). It opens their view. */
  function slosTile(M) {
    var R = slosRows(M);
    if (!liveRead(M)) return { v: "TBA", l: "Colleges with collected student learning outcomes (SLOs)", d: liveReason(M), tba: true };
    var so = R.filter(function (r) { return r.slo; }).length, ob = R.filter(function (r) { return r.obj; }).length;
    return { view: "slos", v: fmt(so) + " of " + fmt(M.colleges.length), l: "Colleges with collected student learning outcomes (SLOs)", basis: liveWords(M),
      d: "Colleges whose course SLOs the " + liveWords(M) + " holds; " + plural(ob, "college holds", "colleges hold") + " objectives too. Opens them." };
  }
  function apiTile(M) {
    var a = apiCount(M);
    if (!a.rows.length) return { v: "TBA", l: "APIs connected", d: M.tba.apis || "The API checklist is not in the file yet.", tba: true };
    return { view: "apis", v: fmt(a.connected) + " of " + fmt(a.need), l: "APIs connected",
      d: "Connected, of the APIs a connection is needed for" + (a.unverified ? "; " + fmt(a.unverified) + " read unverified, since the repo holds no evidence for the status claimed" : "") + ". Opens the checklist." };
  }

  /* ── the list's columns, each with its sort key ── */
  var COLUMNS = [
    { k: "name", label: "College", d0: 1, val: function (c) { return c.name; } },
    { k: "overall", label: "Overall", d0: 1, val: function (c) { var o = overallOf(VIEW.M, c); return o ? o.value : -1; } },
    /* Sam, in session, S649: "add an slo/objective progress bar to the top row". Sorts on the SLO share. */
    { k: "out", label: "Student learning outcomes (SLOs) and objectives", d0: 1, val: function (c) { var o = outcomeShares(VIEW.M, c); return o ? o.slo : -1; } },
    { k: "pr", label: "Program requirements", d0: 1, val: function (c) { var P = prOf(c); return c.harvested ? pct(P.passing, P.programs) || 0 : -1; } },
    { k: "gap", label: "Still to pass", d0: -1, val: function (c) { return c.harvested ? prOf(c).gap : -1; } },
    { k: "read", label: "Last read", d0: -1, val: function (c) { return c.read_at ? new Date(c.read_at).getTime() : 0; } },
    { k: "cost", label: "Read cost per passing program", d0: -1, val: function (c) { var v = costPer(c); return v == null ? -1 : v; } },
    { k: "conf", label: "Confidence", d0: -1, val: function (c) { return LEVEL_RANK[level(c)] || 0; } }
  ];
  var SORT_WORDS = { 1: { name: "A to Z", other: "low first" }, "-1": { name: "Z to A", other: "high first" } };

  var PW = { min: 300, max: 900, start: 480, step: 20 };   // the panel's width in px (Sam, 1:52 AM PT: 300 to 900; double-click resets)
  /* sort null means the default, resolved when the list draws (defaultSort); a person's own sort lasts the visit. */
  var S = { words: "", view: "", filter: "all", platform: "", district: "", sort: null, q: "", open: null, panel: null, cause: null, pane: null, pw: PW.start };
  /* The list opens highest completeness first (Sam, 2026-11-14, #3310: "Opening the dashboard should show progress
     first"): the overall bar where the live read holds one, else program requirements passing. A sort is never stored. "auto" marks the default, so the words above the list say so and
     a heading's first click starts a person's own sort. */
  /* Courses with SLOs, and with objectives, of the courses on the college's Active programs: the live read's counts. */
  /* A college whose course outlines print no objectives (the builder's objectives_printed false: every committed read
     is on an outline system that prints none, and none was found) says so in words, never a missing figure (S649). */
  var NO_OBJ_SHORT = "Objectives: its course outlines print none";
  var NO_OBJ = "This college's course outlines print no objectives, so there are none to collect; the SLOs are read from the same outlines.";
  /* The SLO word says what is there: "not read yet" when the live read holds no SLO or objective course. */
  function sloWord(M, c) {
    var lo = ((liveOf(M, c) || {}).outcomes) || {};
    return lo.slo_courses || lo.objective_courses ? "Course SLOs and objectives collected" : "Course SLOs and objectives: not read yet";
  }
  function outcomeShares(M, c) {
    var lv = M ? liveOf(M, c) : null, lo = (lv && lv.outcomes) || {}, lc = (lv && lv.program_courses) || {};
    if (!lv || !lc.active_courses) return null;
    return { slo: Math.min(1, (lo.slo_courses_on_active || 0) / lc.active_courses), obj: Math.min(1, (lo.objective_courses_on_active || 0) / lc.active_courses),
      sloN: lo.slo_courses_on_active || 0, objN: lo.objective_courses_on_active || 0, den: lc.active_courses };
  }
  function defaultSort(M) { return liveRead(M) ? { k: "overall", d: -1, auto: true } : { k: "pr", d: -1, auto: true }; }
  /* The three views beside the college list (slice 3; the districts S648), each at its own address. */
  /* "outlines-blocked" (#3533; rebuilt S755, Sam 2026-11-29): COR still needed, every college by what its course outline
     of record (COR) still needs, from the "cor_needed" key kb/_cor_still_needed.py writes. The address stays. */
  var VIEWS = { districts: "Colleges by district", slos: "Colleges with collected SLOs", dictionary: "The data dictionary", apis: "The API checklist",
    "outlines-blocked": "COR still needed" };
  /* Modules beside this file (#3310): each registers on window.CPL_CDC_EXT with its views (added to VIEWS, so each has
     its own address), ledes, ready (it reads its own file), view, panel (sections on a college's panel) and statewide
     (a card on the list's page). A module that fails to load leaves the page as it was. */
  /* commons_eta_clock.js (#3360) adds the ETA clock at #collect/eta; while it is a preview it lists the view in
     "unlisted", so the address opens it and the menu does not show it. */
  /* commons_program_records.js first: the ETA clock and the Active programs tile read the program-records figure it
     computes, the same one the Collect bar and the Priority List show (#3566). It registers no view. */
  var EXT_FILES = [["commons_program_records.js", "CPL_PROGRAM_RECORDS"], ["commons_data_sharing.js", "CPL_CDC_SHARING"], ["commons_data_integrations.js", "CPL_CDC_INTEGRATIONS"], ["commons_eta_clock.js", "CPL_COMMONS_ETA"], ["commons_hunts.js", "CPL_COLLECT_HUNTS"], ["commons_gather_view.js", "CPL_COLLECT_GATHER"]];
  function exts() { return Array.isArray(window.CPL_CDC_EXT) ? window.CPL_CDC_EXT.filter(Boolean) : []; }
  /* What a module may call: go to a view, open a pane of its own in the side panel (the ETA clock's card, #3360), and
     read and set the words its view keeps in the address after a question mark (Gather: words: true). */
  function extHost() { return { go: go, words: function () { return S.words; }, setWords: function (w) { S.words = w || ""; setAddress(); }, openPane: function (pane, fromEl) { openPane(null, pane, fromEl); } }; }
  /* A module's own panes (x.panes): each a word of the address with no college, drawn by the module (#3360). */
  function extPane(k) { var hit = null; exts().forEach(function (x) { if (!hit && x.panes && typeof x.panes[k] === "function") hit = x.panes[k]; }); return hit; }
  function loadExts() {
    var T = window.CPL_TABS;
    /* One after another, so the views' menu keeps the order EXT_FILES gives. */
    return EXT_FILES.reduce(function (p, f) {
      return p.then(function () { return window[f[1]] || !(T && T.loadScript) ? null : new Promise(function (res) { T.loadScript(f[0], f[1], res); }); });
    }, Promise.resolve()).then(function () {
      return Promise.all(exts().map(function (x) {
        Object.keys(x.views || {}).forEach(function (k) { if (!own(VIEWS, k)) VIEWS[k] = x.views[k]; });
        Object.keys(x.panes || {}).forEach(function (k) { if (!own(PANES, k)) PANES[k] = 0; });
        return x.ready ? Promise.resolve(x.ready(window.fetch)).catch(function () { return null; }) : null;
      }));
    }).catch(function () { return null; });
  }
  function extCall(name, args) {
    return exts().reduce(function (out, x) {
      if (typeof x[name] !== "function") return out;
      try { var r = x[name].apply(x, args); return out.concat(r == null ? [] : r); } catch (e) { return out; }
    }, []);
  }
  /* What a link opens in the side panel (Sam, in session, S649: "all links should open to the sidebar instead on new
     tab ... give the option to go to new tab from the sidebar"). Each is a word in the address after the college (or
     after a view): one that names an item takes it as the next word, a safe word (a control number, a key, a slug),
     never a URL, since the arrival splits the address on "/". */
  /* handover (Sam, 2026-11-20, "hand it over in place"): the college's own panel at the place to act, with the drop
     box, Try the link and the API procedure boxes (commons_handover.js). */
  /* outline (S712): one of the course outlines to find by hand, on the SLOs view: its hand-over box, with Previous and
     Next through the list (#collect/slos/outline/<college slug>-<course code>). */
  var PANES = { catalog: 0, scout: 0, capture: 0, run: 0, pathways: 0, slos: 0, plos: 0, handover: 0, program: 1, source: 1, entry: 1, outline: 1 };
  function paneRoute(p) { return p ? "/" + p.k + (PANES[p.k] && p.a ? "/" + p.a : "") : ""; }
  function listRoute(filter, platform, district) {
    return (filter && filter !== "all" ? "/" + filter : "") + (platform ? "/platform/" + platform : "") + (district ? "/district/" + district : "");
  }
  /* A district's address word, the way a college's is made. */
  function districtSlug(name) { return slugOf({ name: name }); }
  function districtName(M, slug) {
    var c = slug ? M.colleges.filter(function (x) { return x.district && districtSlug(x.district) === slug; })[0] : null;
    return c ? c.district : "";
  }
  function viewTail() {
    var vc = VIEW.M && S.panel != null ? byId(VIEW.M, S.panel) : null;
    return (vc ? "/college/" + slugOf(vc) : "") + (S.pane ? paneRoute(S.pane) : "");
  }
  function address() {
    if (EMBED.on) return embedAddress();
    /* A college opened from a view keeps the view under it (review of #3261): .../<view>/college/<slug>/<pane>. */
    if (S.view) return "collect/" + S.view + viewTail() + S.words;
    var a = "collect" + listRoute(S.filter, S.platform, S.district);
    var c = VIEW.M ? byId(VIEW.M, S.panel) : null;
    if (!c) return a + (S.pane ? paneRoute(S.pane) : "");
    return a + "/college/" + slugOf(c) + (S.pane ? paneRoute(S.pane) : S.cause && causesOf(c)[S.cause] ? "/cause/" + S.cause : "");
  }
  /* What the address after #collect names: a view (dictionary, apis), or the list's filter, then its catalog
     platform (platform/<key>), then a college (college/<slug>), then one of its causes (cause/<key>, the panel opened
     at that cause's programs, S649), or what one of its links opens (a word of PANES, S649), each optional. A view
     (districts, slos, dictionary, apis) takes a pane that needs no college (source/<key>, entry/<slug>). */
  function parseRoute(route) {
    /* What follows a question mark is a view's own words, kept as written; its module reads them (Gather). */
    var h = String(route || ""), q = h.indexOf("?");
    var p = (q < 0 ? h : h.slice(0, q)).split("/").filter(Boolean), out = { words: q < 0 ? "" : h.slice(q), view: "", filter: "all", platform: "", college: "", district: "", cause: "", pane: null };
    var i = 0;
    /* Own keys only: an inherited name (constructor, toString) is no view, pane or filter (COBIx on #3261). */
    if (p[0] && own(VIEWS, p[0])) { out.view = p[0]; i = 1; }
    else if (!(p[0] === "college" || p[0] === "platform" || p[0] === "district" || (p[0] && own(PANES, p[0])))) { out.filter = p[0] || "all"; i = 1; }
    while (i < p.length) {
      var w = p[i];
      if (own(PANES, w)) { out.pane = { k: w, a: PANES[w] ? p[i + 1] || "" : "" }; i += PANES[w] ? 2 : 1; continue; }
      /* A word the address does not know (toString, a typo) is dropped, and the address repaired. */
      if (!(w === "college" || w === "cause" || (!out.view && (w === "platform" || w === "district")))) { out.junk = true; i += 1; continue; }
      if (p[i] === "college") out.college = p[i + 1] || "";
      else if (!out.view) {
        if (p[i] === "platform") out.platform = p[i + 1] || "";
        else if (p[i] === "district") out.district = p[i + 1] || "";
        else if (p[i] === "cause") out.cause = p[i + 1] || "";
      }
      i += 2;
    }
    return out;
  }

  /* The list's order in words: the default says what "highest completeness" reads from and where the colleges with no
     value go; a person's own order says it lasts the visit. */
  function sortWords(M) {
    var s = S.sort || defaultSort(M);
    var col = COLUMNS.filter(function (c) { return c.k === s.k; })[0] || COLUMNS[0];
    if (s.auto && s.k === "overall") return "Sorted highest overall completeness first (" + liveWords(M) + "); a college the database count does not hold comes last. A column heading sorts another way for this visit.";
    if (s.auto) return "Sorted highest program requirements passing first, colleges not collected yet at the bottom. A column heading sorts another way for this visit.";
    var by = "Sorted by " + col.label.toLowerCase() + ", " + (col.k === "name" ? SORT_WORDS[String(s.d)].name : SORT_WORDS[String(s.d)].other);
    if (s.card) return by + ", as its card opens the list" + noValueWords(col, s.d) + ". Show all colleges returns to highest completeness first.";
    return by + ", for this visit" + noValueWords(col, s.d) + ". A new visit opens highest completeness first.";
  }
  /* Where the colleges with no value for the column go, as sorted() places them: the overall bar's always last; every
     other column's missing value sorts as the lowest. */
  function noValueWords(col, d) {
    if (col.k === "name") return "";
    if (col.k === "overall") return "; colleges the database count does not hold last";
    return "; colleges with no value " + (d === 1 ? "first" : "last");
  }
  function sorted(M, list) {
    var col = COLUMNS.filter(function (c) { return c.k === S.sort.k; })[0] || COLUMNS[0];
    /* A college the live read does not hold has no overall value: it goes last in either direction, never first. */
    var last = col.k === "overall";
    return list.slice().sort(function (a, b) {
      var x = col.val(a), y = col.val(b);
      if (last && (x < 0 || y < 0)) return x < 0 && y < 0 ? a.name.localeCompare(b.name) : x < 0 ? 1 : -1;
      var r = typeof x === "string" ? x.localeCompare(String(y)) : x - y;
      return r * S.sort.d || a.name.localeCompare(b.name);
    });
  }
  function searched(list) {
    var q = S.q.trim().toLowerCase();
    if (!q) return list;
    return list.filter(function (c) { return (c.name + " " + (c.district || "")).toLowerCase().indexOf(q) >= 0; });
  }

  function meter(v) {
    var m = el("span", { cls: "cdd-meter", "aria-hidden": "true" });
    var i = el("i");
    i.style.width = Math.round(Math.max(0, Math.min(1, v)) * 100) + "%";
    m.appendChild(i);
    return m;
  }
  function row(M, c, now) {
    var pr = el("td", { "data-label": "Program requirements" });
    if (c.harvested) {
      var P0 = prOf(c), v = pct(P0.passing, P0.programs);
      pr.appendChild(el("span", { cls: "cdd-pr" }, [meter(v || 0), el("span", { cls: "cdd-n", text: (v == null ? "None listed" : Math.round(v * 100) + "%") }),
        el("span", { cls: "cdd-of", text: fmt(P0.passing) + " of " + fmt(P0.programs) + " " + prWords(P0) })]));
    } else pr.appendChild(el("span", { cls: "cdd-unread", text: "Not collected yet" }));
    var a = age(c.read_at, M.rule, now);
    var read = el("td", { "data-label": "Last read" }, c.read_at ? [day(c.read_at), el("span", { cls: "cdd-age", text: ", " + a }),
      c.read_kind === "capture_preview" ? el("span", { cls: "cdd-of", text: "Read on a pull request branch" }) : null] : [el("span", { cls: "cdd-quiet", text: "Not yet" })]);
    var cp = costPer(c);
    var flags = [];
    if (c.slo_queue) flags.push(loadedOn(M, c) ? "SLOs " + oldVerdict(c.slo_queue) : "SLO read " + sloState(c.slo_queue.state));
    if (c.scout) flags.push("Scouted: " + String(c.scout.recommendation || "").replace(/_/g, " ") + (c.scout.challenge && c.scout.challenge !== "none" ? ", " + c.scout.challenge : ""));
    var open = String(S.open) === String(c.id);
    var word = el("button", { type: "button", cls: "cmn-word cdd-name", "data-expand": String(c.id), "aria-expanded": open ? "true" : "false",
      "aria-controls": "cdd-more-" + c.id, text: c.name });
    /* With the panel open, a college's word replaces the panel's contents with that college (#3310); otherwise it
       opens the row in place. */
    word.addEventListener("click", function () { if (S.panel != null && VIEW.panel && !VIEW.panel.hasAttribute("hidden")) openPanel(c.id, '[data-expand="' + c.id + '"]'); else toggleRow(c.id); });
    /* Sam, in session, S661: every college row carries CPL Pathways, opening in the side panel: "such a perfect way to
       visualize all the cdc and cpl commons data in use at a specific college for a specific program with specific
       courses and embedded cpl and credential data--brings it all into perspective, the vision made real." */
    var pw = paneWord("CPL Pathways", { k: "pathways" }, c.id, "cdd-rowpath");
    pw.setAttribute("aria-label", "CPL Pathways for " + c.name);
    var name = el("th", { scope: "row", "data-label": "College" }, [word, pw, el("span", { cls: "cdd-dist", text: c.district || "" }),
      flags.length ? el("span", { cls: "cdd-flags", text: flags.join("; ") }) : null]);
    var ov = overallOf(M, c);
    var ovCell = el("td", { "data-label": "Overall", cls: ov ? null : "cdd-quiet" }, ov
      ? [el("span", { cls: "cdd-pr" }, [meter(ov.value), el("span", { cls: "cdd-n", text: pc(ov.value) }), el("span", { cls: "cdd-of", text: cap(liveWords(M)) })])]
      : [liveRead(M) ? "Not in the database count" : "TBA"]);
    var os = outcomeShares(M, c);
    var outCell = el("td", { "data-label": "Student learning outcomes (SLOs) and objectives", cls: os ? "cdd-outs" : "cdd-quiet" }, os
      ? [el("span", { cls: "cdd-pr" }, [meter(os.slo), el("span", { cls: "cdd-n", text: pc(os.slo) }), el("span", { cls: "cdd-of", text: "SLOs" })]),
        c.objectives_printed === false && !os.objN ? el("span", { cls: "cdd-of", "data-noobj": "true", text: NO_OBJ_SHORT })
          : el("span", { cls: "cdd-pr" }, [meter(os.obj), el("span", { cls: "cdd-n", text: pc(os.obj) }), el("span", { cls: "cdd-of", text: "Objectives" })])]
      : [liveRead(M) ? "Not in the database count" : "TBA"]);
    return el("tr", { "data-college": c.name, "data-id": String(c.id), cls: open ? "cdd-open" : null }, [name, ovCell, outCell, pr,
      el("td", { "data-label": "Still to pass", cls: "cdd-num", text: c.harvested ? fmt(prOf(c).gap) : "" }),
      read,
      el("td", { "data-label": "Read cost per passing program", cls: "cdd-num", text: cp == null ? "" : "$" + cp.toFixed(3) }),
      el("td", { "data-label": "Confidence", cls: c.confidence ? "" : "cdd-quiet" }, c.confidence
        ? [el("span", { cls: "cdd-level", text: c.confidence.level.charAt(0).toUpperCase() + c.confidence.level.slice(1) }), " ", el("span", { cls: "cdd-of", text: c.confidence.why })]
        : ["TBA"])]);
  }


  /* ── slice 2: one college, dataset by dataset, from what the builder holds for it ──
     Each dataset says whether the builder holds anything for this college (held). The row shows the held ones; the
     panel shows every one the mock's panel shows, and a figure no committed file supplies reads TBA with the
     builder's reason (M.tba), never a mock number. The overall bar, Teachout and Approved, AI workers, integrations,
     the API checklist and the JST funnel join here in later slices. */
  /* The panel's groups; "Collected" was "Harvested" (Sam, Nov 13, #3229). */
  var GROUPS = ["Collected", "Connected"];
  var CHECK_WORDS = { coverage: "coverage", invented: "a course invented", arithmetic: "units arithmetic", repeated: "a course repeated", outcomes: "outcomes" };
  /* The cause table, its lists and the asks read the gap census's own counts (census_causes: its live read where it
     holds the college, else the committed files, as census_basis says), so a cause's list equals its count (review of
     #3261). A row without them (an older file) falls back to the committed causes. */
  /* The program requirements figures on one base (review of #3261, round 2; d-data-collection-two-bases-s648): where
     the gap census's live read holds the college, programs active in COCI, passing now and still to pass all come from it, so
     the causes sum to the figure above them; elsewhere the capture's own figures, each labeled with its base. */
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function prOf(c) {
    if (c && c.census_programs != null && c.census_gap != null)
      return { programs: c.census_programs, passing: c.census_passing, gap: c.census_gap, live: true, at: (c.census_basis || {}).at || "" };
    return { programs: c ? c.programs : null, passing: c ? c.passing : null, gap: c ? c.gap : null, live: false, at: "" };
  }
  function prWords(P) { return P.live ? "Programs active in COCI, gap census database count" + (P.at ? " of " + when(P.at.slice(0, 10)) : "") : "listed programs, committed captures"; }
  function causesOf(c) { return (c && (c.census_causes || c.causes)) || {}; }
  function leversOf(c) { return (c && (c.census_levers || c.levers)) || {}; }
  function censusWords(c) {
    var b = (c && c.census_basis) || {};
    if (b.basis === "live") return "From the database check" + (censusDay(c) ? " of " + censusDay(c) : "") + ": the gap census's database count of our saved program records in the database. That check did not read the college's catalog again. These are the programs still to pass at this college, by cause, the same counts its lists hold.";
    return "From the committed files only: the gap census's database count does not hold this college, so these causes can differ from its counts.";
  }
  function causeWord(M, k) { return ((M.rule || {}).causes || {})[k] || words(k); }
  /* Commons Clarity's units ride-along with Sam (#3461, page findings 1 to 4 and 6, S678). */
  /* The day of the gap census's live read: the database check of our saved program records. The census writes
     "2026-11-13 18:04Z", which some browsers will not parse, so the day is read from its date alone. */
  function censusDay(c) {
    var b = (c && c.census_basis) || {}, m = /^(\d{4}-\d{2}-\d{2})/.exec(String(b.at || ""));
    return b.basis === "live" && m ? day(m[1] + "T12:00:00Z") : "";
  }
  /* "Live" in the census's words ("live, units unequal") means the database check, and a reader took it for the
     college's live catalog (finding 2): the word names the check and its day. */
  function causeSaid(M, k, c) {
    var w = causeWord(M, k);
    if (!/^live, /i.test(w)) return cap(w);
    var d = censusDay(c);
    return cap(w.replace(/^live, /i, "")) + " at the database check" + (d ? " of " + d : "");
  }
  /* A figure pair as the page prints it: "56 units", "60 to 61 units". */
  function amount(pair, unit) {
    if (!pair || pair[0] == null) return "";
    var lo = pair[0], hi = pair[1] == null ? lo : pair[1];
    return fmt(lo) + (hi !== lo ? " to " + fmt(hi) : "") + " " + unit;
  }
  /* The two unit figures a units cause rests on (finding 3), from the builder's units entry. */
  function unitsSaid(r) {
    var u = r && r.units;
    if (!u) return "";
    var unit = u.measure === "hours" ? "hours" : "units", deg = u.against === "degree";
    var ours = (deg ? "Our lists and general education add up to " : "Our lists add up to ") + amount(u.sum, unit);
    var theirs = "the catalog prints " + amount(u.printed, unit) + (deg ? " for the degree" : "");
    if (u.status === "equal" && u.printed) return "Our saved lists now add up to the catalog's " + amount(u.printed, unit) +
      (deg ? " for the degree" : "") + ". The database still holds the older check until a team session reloads the record.";
    if (!u.sum) return "The catalog prints " + amount(u.printed, unit) + (deg ? " for the degree" : "") + "; our lists cannot be added up yet, because a course in them has no units.";
    if (!u.printed) return ours + "; the catalog prints no total to check them against.";
    return ours + "; " + theirs + ".";
  }
  /* COCI's award names carry the state's size band for the award ("requiring 16S/24Q to fewer than 30S/45Q units"),
     which a reader took for the program's own units (finding 6). The award reads alone, and the band in words. */
  function awardName(a) { return String(a || "").replace(/\s+requiring\s+.*$/i, ""); }
  function awardBand(a) {
    var m = /\s+requiring\s+(.+?)\s+units?\s*$/i.exec(String(a || ""));
    if (!m) return "";
    var b = m[1], r = /^(\d+(?:\.\d+)?)S\/(\d+(?:\.\d+)?)Q to fewer than (\d+(?:\.\d+)?)S\/(\d+(?:\.\d+)?)Q$/i.exec(b),
      plus = /^(\d+(?:\.\d+)?)\+S\/(\d+(?:\.\d+)?)\+Q$/i.exec(b);
    var said = r ? r[1] + " to fewer than " + r[3] + " semester units (" + r[2] + " to fewer than " + r[4] + " quarter units)"
      : plus ? plus[1] + " or more semester units (" + plus[2] + " or more quarter units)" : b + " units";
    return "The state sets this award's size band at " + said + ". The program's own units are the catalog's figure.";
  }
  /* Who acts on a correction-rule lever, and whether the college has rules of its own yet (finding 4). */
  var CORRECTION_LEVERS = { reconcile_steps: 1, ge_units_steps: 1, reconcile_then_load: 1 };
  function leverSaid(lw, r, P, c) {
    if (!lw || !lw.what) return "";
    var none = r && CORRECTION_LEVERS[r.lever] && P && P.correction === false;
    return "What would move it: " + lw.what + (lw.kind ? " (" + lw.kind + ")" : "") + "." +
      (none ? " " + c.name + " has no correction rules of its own on file yet." : "");
  }
  function tbaOf(M, k) { return (M.tba || {})[k] || ""; }
  /* The scout file's name, from the builder's own source line (the page names no internal folder of its own). */
  function scoutFile(M, c) { return String((M.sources || {}).scouts || "").replace(/[^/]*$/, "") + (c.scout.wave || "scout") + ".json"; }
  function datasets(M, c) {
    var L = [];
    var pr = { key: "pr", group: "Collected", label: "Program requirements", held: !!c.harvested,
      src: "" };
    if (c.harvested) {
      var P = prOf(c), v = pct(P.passing, P.programs);
      pr.src = P.live ? "the gap census's database count (kb/status/harvest_gap_census.json, " + P.at + ") for programs active in COCI, passing now, still to pass and each cause; kb/program_requirements_college/" + c.slug + "/ for the capture's own figures"
        : "kb/program_requirements_college/" + (c.slug || "<slug>") + "/ (capture and summary) for every figure; causes through the gap census's committed-files functions";
      pr.num = P.passing; pr.den = P.programs; pr.value = v == null ? "None listed" : Math.round(v * 100) + "%";
      pr.note = fmt(P.passing) + " of " + fmt(P.programs) + " " + prWords(P) + ", pass the machine checks";
      /* The figures above the causes share the causes' base; the capture's own counts follow under their own label. */
      pr.lines = (P.live ? [["Programs active in COCI (gap census database count)", fmt(P.programs)], ["Passing now (gap census database count)", fmt(P.passing)], ["Still to pass (gap census database count)", fmt(P.gap)]]
        : [["Passing now (committed captures)", fmt(P.passing)], ["Still to pass (committed captures)", fmt(P.gap)]])
        .concat([["Listed by the capture (Active, Teachout and Approved)", fmt(c.programs)], c.listed_closed != null ? ["With a closed course list (the capture)", fmt(c.listed_closed)] : null,
        c.found != null ? ["Programs whose page the capture found", fmt(c.found)] : null, c.extracted != null ? ["Records extracted (the capture; a reread can add some)", fmt(c.extracted)] : null].filter(Boolean));
      var CC = causesOf(c);
      pr.causes = Object.keys(CC).sort(function (a, b) { return CC[b] - CC[a] || a.localeCompare(b); })
        .map(function (k) { return [causeSaid(M, k, c), CC[k], k]; });
      /* Records failing each machine check, from the capture's committed summary (failed_checks); a record can fail
         more than one, so these do not sum to the programs still to pass. Only the checks that failed any. */
      var fc = c.failed_checks || {}, fk = Object.keys(fc).filter(function (k) { return fc[k] > 0; }).sort(function (a, b) { return fc[b] - fc[a] || a.localeCompare(b); });
      if (fk.length) pr.fails = el("div", { cls: "cdd-part", "data-part": "fails" }, [el("p", { cls: "cdd-partname", text: "Records failing each machine check, of the " + (c.extracted != null ? fmt(c.extracted) + " " : "") + "records extracted as the capture read them (a record can fail more than one)" }),
        dl(fk.map(function (k) { return [cap(CHECK_WORDS[k] || words(k)), fmt(fc[k])]; }))]);
      pr.stamp = { at: c.read_at, kind: c.read_kind === "capture_preview" ? "read, on a pull request branch" : "read" };
      /* The completeness figure carries its confidence beside it, as a word (Sam, Nov 13, #3229). */
      if (level(c)) pr.conf = "Confidence: " + level(c);
    } else pr.state = "Not collected yet";
    /* The live counts for this college (basis live, its own date), apart from the committed files' figures above. */
    var lv = liveOf(M, c), lp = (lv && lv.programs) || {}, lr = (lv && lv.records) || {}, lc = (lv && lv.program_courses) || {},
      lo = (lv && lv.outcomes) || {}, lg = (lv && lv.registry) || {};
    /* A completed live read that holds no counts for this college is its own case, with its own reason. */
    var gone = !lv && liveRead(M) ? MISSING : "";
    var liveAt = lv ? { at: M.live.read_at, kind: "database count" } : null;
    if (lv) {
      pr.live = { title: "From the " + liveWords(M), lines: [["Programs active in COCI", fmt(lp.active)], ["Teachout programs (apart from Active)", fmt(lp.teachout)],
        ["Approved programs (apart from Active)", fmt(lp.approved)], ["Program records on file", fmt(lr.total)], ["Programs active in COCI with a passing record", fmt(lr.active_passing)],
        ["Courses on programs active in COCI", fmt(lc.active_courses)]] };
      /* Records a person confirmed is left out: Sam's direction (Nov 13, #3229) allows a quiet team date at most, never
         a count of person review. */
      pr.held = true; pr.src += "; live: " + liveSrc(M, "programs") + "; " + liveSrc(M, "records");
      pr.liveStamp = liveAt;
    } else pr.later = [["Teachout and Approved programs", "TBA", gone || liveReason(M)]];
    L.push(pr);

    var slo = { key: "slo", group: "Collected", label: "Course student learning outcomes (SLOs)", held: !!c.slo_queue, src: "kb/course_outcomes/queue.json", tba: lv ? "" : gone || tbaOf(M, "slo") };
    if (c.slo_queue && lv && loadedOn(M, c)) {
      /* Live counts on the card outrank the queue row (S761): no paused or held word beside loaded courses. */
      slo.state = "SLOs " + oldVerdict(c.slo_queue);
      slo.note = c.slo_queue.why ? "The old verdict said: " + c.slo_queue.why : "";
      if (c.slo_queue.on) slo.stamp = { at: c.slo_queue.on, kind: "old verdict" };
    } else if (c.slo_queue) {
      slo.state = "SLO read " + sloState(c.slo_queue.state);
      slo.note = c.slo_queue.why || "";
      if (c.slo_queue.on) slo.stamp = { at: c.slo_queue.on, kind: "queued" };
    }
    /* A live figure: courses with the outcome, of the courses on the college's Active programs. */
    function liveCourses(d, n, all, at, what) {
      d.held = true; d.basis = cap(liveWords(M));
      d.liveStamp = at ? { at: at, kind: "loaded" } : liveAt;
      if (n == null || lc.active_courses == null) d.tba = NO_COUNT;
      else {
        d.num = n; d.den = lc.active_courses;
        d.value = d.den ? pc(pct(d.num, d.den)) : "None listed";
        d.liveNote = fmt(n) + " of " + fmt(lc.active_courses) + " courses on programs active in COCI have " + what + (all == null ? "" : "; " + fmt(all) + " courses in all");
      }
      d.src = (d.src ? d.src + "; " : "") + "live: " + liveSrc(M, "outcomes") + "; " + liveSrc(M, "program_courses");
    }
    if (lv) liveCourses(slo, lo.slo_courses_on_active, lo.slo_courses, lo.slo_loaded_at, "SLOs");
    /* A figure opens what it counts (S649): the college's SLO and objective courses, in the panel. */
    if (slo.held) slo.word = [lo.slo_courses || lo.objective_courses ? "The SLO and objective courses collected for " + c.name : "SLOs and objectives for " + c.name + ": not read yet", { k: "slos" }];
    L.push(slo);
    var plo = { key: "plo", group: "Collected", label: "Program PLOs", tba: gone || tbaOf(M, "plo") };
    if (lv) {
      plo.held = true; plo.tba = ""; plo.basis = cap(liveWords(M)); plo.src = "live: " + liveSrc(M, "records"); plo.liveStamp = liveAt;
      if (lr.active_with_plos == null || lp.active == null) plo.tba = NO_COUNT;
      else {
        plo.num = lr.active_with_plos; plo.den = lp.active;
        plo.value = plo.den ? pc(pct(plo.num, plo.den)) : "None listed";
        plo.liveNote = fmt(lr.active_with_plos) + " of " + fmt(lp.active) + " programs active in COCI carry PLOs in their record";
      }
    }
    if (plo.held) plo.word = ["The program PLOs collected for " + c.name, { k: "plos" }];
    L.push(plo);
    var obj = { key: "obj", group: "Collected", label: "Course objectives", tba: gone || tbaOf(M, "objectives") };
    if (lv) { obj.tba = ""; liveCourses(obj, lo.objective_courses_on_active, lo.objective_courses, lo.objective_loaded_at, "objectives"); }
    if (c.objectives_printed === false && !lo.objective_courses) { obj.held = true; obj.num = null; obj.den = null; obj.tba = ""; obj.state = "None printed"; obj.note = NO_OBJ; }
    if (obj.held) obj.word = [lo.slo_courses || lo.objective_courses ? "The SLO and objective courses collected for " + c.name : "SLOs and objectives for " + c.name + ": not read yet", { k: "slos" }];
    L.push(obj);

    var cat = { key: "cat", group: "Collected", label: "Catalog source", held: !!(c.platform || c.scout || lv), tba: lv ? "" : gone || tbaOf(M, "catalog_registry"),
      src: (c.platform ? "the capture's own record of its catalog" : "") + (c.platform && c.scout ? "; " : "") + (c.scout ? scoutFile(M, c) : "") };
    /* Each source keeps its own lines and its own stamp (the capture's read, the scout's check), so an age cue never
       dates a line another source wrote; where they disagree, both show, labeled. */
    cat.parts = [];
    if (c.platform || c.catalog_year) cat.parts.push({ key: "capture", title: "What the capture read",
      lines: [c.platform ? ["Catalog platform", platformWord(c.platform)] : null, c.catalog_year ? ["Catalog year", c.catalog_year] : null].filter(Boolean),
      pane: isHttp(c.catalog_url) ? { k: "catalog" } : null, linkWord: isHttp(c.capture_root) && c.capture_root !== c.catalog_url ? "The college's catalog" : "The catalog the capture read", stamp: c.read_at ? { at: c.read_at, kind: "read" } : null });
    if (c.scout) {
      var sc = c.scout;
      cat.parts.push({ key: "scout", title: "What the source scout found",
        lines: [sc.platform ? ["Catalog platform", platformWord(sc.platform)] : null, sc.catalog_year ? ["Catalog year", sc.catalog_year] : null,
          ["Recommends", words(sc.recommendation) + (sc.challenge && sc.challenge !== "none" ? "; " + words(sc.challenge) : "; no access barrier")]].filter(Boolean),
        pane: isHttp(sc.catalog_url) ? { k: "scout" } : null, linkWord: "The catalog the scout found", stamp: sc.checked_at ? { at: sc.checked_at, kind: "scouted" } : null });
      if (c.platform && ((sc.platform && sc.platform !== c.platform) || (sc.catalog_year && c.catalog_year && sc.catalog_year !== c.catalog_year)))
        cat.differ = "The scout found a different " + [sc.platform && sc.platform !== c.platform ? "platform" : null,
          sc.catalog_year && c.catalog_year && sc.catalog_year !== c.catalog_year ? "catalog year" : null].filter(Boolean).join(" and ") + " than the capture read.";
    }
    if (lv) cat.parts.push({ key: "registry", title: "What the program source registry holds (" + liveWords(M) + ")",
      lines: lg.row === false ? [["Registry row", "No registry row for this college"]]
        : [["Catalog link", heldWord(lg.catalog_link)], ["Curriculum view", heldWord(lg.course_outline_link)]],   // the pathway source: its own card (#3310)
      stamp: { at: M.live.read_at, kind: "database count" } });
    if (lv) cat.src = (cat.src ? cat.src + "; " : "") + "live: " + liveSrc(M, "registry");
    L.push(cat);
    L.push({ key: "desc", group: "Connected", label: "Course descriptions", tba: tbaOf(M, "descriptions") });
    L.push({ key: "cpl", group: "Connected", label: "CPL and MAP", tba: tbaOf(M, "cpl") });
    L.push({ key: "mis", group: "Connected", label: "COMIS and MIS", tba: tbaOf(M, "mis") });
    L.push({ key: "coe", group: "Connected", label: "COE labor market (regional)", tba: tbaOf(M, "coe") });
    return L;
  }
  /* The open gaps and barriers the builder holds for this college: the census's causes, the scout's barrier, the SLO
     queue, and what the spot-check found. */
  function gaps(M, c) {
    var G = [];
    var CC = causesOf(c);
    Object.keys(CC).sort(function (a, b) { return CC[b] - CC[a] || a.localeCompare(b); }).forEach(function (k) {
      /* Each names its dataset: a reader arriving from the SLO card read the units causes as SLO problems (finding 1). */
      G.push("Program requirements, " + causeSaid(M, k, c).replace(/^./, function (x) { return x.toLowerCase(); }) + ": " + fmt(CC[k]) + " program" + (CC[k] === 1 ? "" : "s"));
    });
    if (c.scout && ((c.scout.challenge && c.scout.challenge !== "none") || c.scout.recommendation === "blocked"))
      G.push("Source scout: " + words(c.scout.challenge && c.scout.challenge !== "none" ? c.scout.challenge : c.scout.recommendation) + " (recommends " + words(c.scout.recommendation) + ")");
    if (c.slo_queue && !loadedOn(M, c)) G.push("Course SLOs, SLO read " + sloState(c.slo_queue.state) + (c.slo_queue.why ? ": " + c.slo_queue.why : ""));
    var sp = c.spot_check;
    if (sp && sp.held) G.push("Display held: " + sp.differs + " spot-checked records differ from the catalog");
    else if (sp && sp.differs === 1) G.push("One spot-checked record differs from the catalog");
    if (sp && sp.unreachable) G.push(sp.unreachable + " spot-checked page" + (sp.unreachable === 1 ? "" : "s") + " could not be reached");
    return G;
  }
  /* The asks: each lever the gap census names for this college's programs, in its own words; and the spot-check
     COBIx makes of five records per college (the contract on #3111, kb/spot_checks/README.md) where none is filed. */
  function asks(M, c) {
    var A = [], LW = (M.rule || {}).levers || {};
    var LV0 = leversOf(c);
    Object.keys(LV0).forEach(function (k) {
      var w = LW[k] || {};
      A.push({ text: (w.what || words(k)).replace(/^./, function (x) { return x.toUpperCase(); }), detail: fmt(LV0[k]) + " program" + (LV0[k] === 1 ? "" : "s") + (w.kind ? ", " + w.kind : ""), owner: null });
    });
    if (c.harvested && !c.spot_check) A.push({ text: "Team-internal: COBI spot-checks five records against the catalog", detail: "the spot-check contract on #3111", owner: "COBI" });
    return A;
  }
  function stampLine(st, now) {
    if (!st || !st.at) return el("span", { cls: "cdd-stampline", text: "Not yet" });
    var a = age(st.at, VIEW.M && VIEW.M.rule, now);
    return el("span", { cls: "cdd-stampline", text: "Updated " + when(st.at) + " (" + st.kind + ")" + (a ? ", " + a : "") });
  }
  /* A value that is a figure ("144", "$3.83", "67%", "40 minutes") never breaks inside itself (S648). */
  var FIGURE = /^\$?[\d,.]+%?( (seconds|minutes))?$/;
  function dl(lines) {
    return el("dl", { cls: "cdd-dl" }, [].concat.apply([], lines.map(function (l) {
      return [el("dt", { text: l[0] }), el("dd", { cls: FIGURE.test(String(l[1] == null ? "" : l[1]).trim()) ? "cdd-ddn" : null, text: l[1] })];
    })));
  }
  /* Every link on the page opens its content in the side panel (Sam, in session, S649, reversing #3257's links that
     opened a new tab); the panel carries one control, "Open in a new tab", for the same place. A word here is a button
     naming its pane; cid is the college it belongs to, or null for a view's own source. */
  function paneWord(word, pane, cid, cls) {
    var b = el("button", { type: "button", cls: "cmn-word cdd-paneword" + (cls ? " " + cls : ""), "data-pane": pane.k + (pane.a ? "/" + pane.a : ""), text: word });
    b.addEventListener("click", function () { openPane(cid, pane, b); });
    return b;
  }
  function isHttp(u) { return /^https?:\/\//i.test(String(u || "")); }
  function repoHref(path) { return GITHUB_REPO + (/\/$/.test(path) ? "tree/main/" : "blob/main/") + path; }
  function repoPath(s) { var m = /^((?:kb|docs|scripts|tests)\/[^\s<>*]*)(.*)$/.exec(String(s || "")); return m ? { path: m[1], rest: m[2] } : null; }
  function actionsHref(run) { return /^\d+$/.test(String(run || "")) ? GITHUB_REPO.replace(/\/$/, "") + "/actions/runs/" + run : null; }
  function pathwaysHref(c) { return "#cpl-pathways/college/" + encodeURIComponent(c.name); }
  /* Still to pass, by cause: a small table, most programs first (S648; it was one long sentence). Each cause is the
     word that opens its programs (S649, Sam on #3229: "make sure any card that has what looks like a link opens up to
     something"): in the opened row it opens the side panel at that cause; in the panel it shows or hides the list
     below the table. The panel's cause is in the address, #collect/college/<slug>/cause/<key>. */
  function causeTable(d, c, inPanel) {
    var rows = d.causes.map(function (x) {
      var k = x[2], on = !!inPanel && S.cause === k;
      var w = c && k ? el("button", { type: "button", cls: "cmn-word cdd-cause", "data-cause": k, text: cap(x[0]) }) : null;
      if (w && inPanel) { w.setAttribute("aria-expanded", on ? "true" : "false"); w.setAttribute("aria-controls", "cdd-cprogs"); }
      if (w) w.addEventListener("click", function () { if (inPanel) pickCause(c, on ? null : k, k); else openPanel(c.id, '[data-expand="' + c.id + '"]', k); });
      return el("tr", { cls: on ? "cdd-on" : null }, [el("th", { scope: "row" }, [w || cap(x[0])]), el("td", { cls: "cdd-num", text: fmt(x[1]) })]);
    });
    var t = el("table", { cls: "cdd-causes", "data-causes": "true" }, [el("caption", { text: "Program requirements still to pass, by cause" }),
      el("thead", null, [el("tr", null, [el("th", { scope: "col", text: "Cause" }), el("th", { scope: "col", cls: "cdd-num", text: "Programs" })])]),
      el("tbody", null, rows)]);
    if (!c) return t;
    var note = el("p", { cls: "cdd-of", text: inPanel ? "A cause shows its programs below it; a program opens what we hold about it and the page the capture matched to it, where there is one."
      : "A cause opens its programs in the side panel." });
    return el("div", { cls: "cdd-causebox" }, [t, el("p", { cls: "cdd-of", "data-census-basis": ((c.census_basis || {}).basis || "committed files only"), text: censusWords(c) }), note,
      inPanel && S.cause && causesOf(c)[S.cause] ? causePrograms(c, S.cause) : null]);
  }

  /* ── each cause's programs (S649; COBIx's item 1 on #3229) ──
     The builder writes one small file per college (kb/status/commons_data_programs/<slug>.json, named in the row's
     programs_file); the page reads a college's file only when its row or its panel opens, once a visit. */
  var PROGS = {};
  function loadPrograms(c) {
    if (!c || !c.programs_file || (PROGS[c.programs_file] && PROGS[c.programs_file].state !== "error")) return;   // an error retries (COBIx on #3261)
    var key = c.programs_file;
    PROGS[key] = { state: "loading" };
    var p;
    try { p = fetch(key, { cache: "no-store" }); } catch (e) { p = Promise.reject(e); }
    Promise.resolve(p).then(function (r) {
      if (!r || !r.ok) throw new Error(key + " answered " + (r ? r.status : "nothing"));
      return r.json();
    }).then(function (j) { PROGS[key] = { state: "ok", rows: (j && Array.isArray(j.programs)) ? j.programs : [],
      correction: j && typeof j.correction_rules === "boolean" ? j.correction_rules : null }; },
      function () { PROGS[key] = { state: "error" }; })
      .then(function () { redrawFor(c); });
  }
  /* A list that arrives after its college opened draws in place; the focus stays on the word it was on. */
  function redrawFor(c) {
    if (!VIEW.root || !VIEW.M || !onData()) return;
    var a = document.activeElement, sel = null;
    if (a && a.getAttribute) {
      if (a.getAttribute("data-cause")) sel = '[data-cause="' + a.getAttribute("data-cause") + '"]';
      else if (a.getAttribute("data-expand")) sel = '[data-expand="' + a.getAttribute("data-expand") + '"]';
      else if (a.id) sel = "#" + a.id;
      if (sel && VIEW.panel && VIEW.panel.contains(a)) sel = "#cdd-panel " + sel;
    }
    if (String(S.panel) === String(c.id)) drawPanel();
    else if (String(S.open) === String(c.id) && VIEW.drawBody) VIEW.drawBody();
    else return;
    var b = sel && VIEW.root.querySelector(sel);
    if (b && b.focus) b.focus();
  }
  /* What the committed files hold about a college's outcomes (the builder's <slug>.outcomes.json): PLO text per
     program, SLO and objective courses by subject. Read only when its pane opens. */
  var OUTS = {};
  function loadOutcomes(c) {
    if (!c || !c.outcomes_file || (OUTS[c.outcomes_file] && OUTS[c.outcomes_file].state !== "error")) return;
    var key = c.outcomes_file;
    OUTS[key] = { state: "loading" };
    var p;
    try { p = fetch(key, { cache: "no-store" }); } catch (e) { p = Promise.reject(e); }
    Promise.resolve(p).then(function (r) {
      if (!r || !r.ok) throw new Error(key + " answered " + (r ? r.status : "nothing"));
      return r.json();
    }).then(function (j) { OUTS[key] = { state: "ok", d: j || {} }; }, function () { OUTS[key] = { state: "error" }; })
      .then(function () { if (String(S.panel) === String(c.id) && S.pane) redrawFor(c); });
  }
  /* ── The SLO drill (Sam, Nov 16, relayed by COBIx on #3412, item 2): a subject row of the SLO pane opens to its
     courses, and a course to its SLO and objective text. The words come from the public course_outcomes table, the
     same fields and the same "newest read of each kind" rule CPL Pathways' outcome panel uses (cpl_pathways.js
     OUT_SELECT, currentOutcomeRows), copied here because that module never loads on the Commons; paged 500 rows at a
     time as its roepGetAll pages. The college's rows are read once, when its first subject opens, and kept for the
     visit; nothing is written, and no outcome text reaches a committed file. A course meets its subject by the
     builder's own key (kb/_build_commons_data_status.py course_key, subject_of). ── */
  var OUT_SELECT = "course_code,course_title,kind,heading,lead,outcomes,shape,fingerprint,source_url,source_kind,source_system,read_run,loaded_at";
  var OUT_SOURCE = { course_outline: "the course outline of record", catalog: "the catalog's course page" };
  var OUT_KIND = { slo: "Student learning outcomes", objective: "Course objectives" };
  var OUT_PAGE = 500;
  var REST = (window.CPL_SUPABASE_URL || "https://hvuwhnbuahrtptokpqfh.supabase.co") + "/rest/v1";
  var DRILL = {}, DOPEN = {};
  function courseKey(code) { return String(code || "").replace(/[\s-]+/g, "").toUpperCase(); }
  function subjectOf(key) { var m = /^[A-Z&/]+/.exec(key); return m ? m[0] : "(no subject)"; }
  /* A public read: the anon key, from the one session module, whatever the session holds. */
  function restHeaders(extra) {
    var Sx = window.CPL_SESSION, h = Sx && typeof Sx.authHeaders === "function" ? Sx.authHeaders(extra) : (extra || {});
    if (h.apikey) h.Authorization = "Bearer " + h.apikey;
    return h;
  }
  function restGetAll(path) {
    function page(from) {
      var p;
      try { p = fetch(REST + path, { headers: restHeaders({ "Range-Unit": "items", Range: from + "-" + (from + OUT_PAGE - 1) }) }); } catch (e) { p = Promise.reject(e); }
      return Promise.resolve(p).then(function (r) {
        if (!r || !r.ok) throw new Error("course_outcomes answered " + (r ? r.status : "nothing"));
        return r.json();
      }).then(function (rows) { return rows || []; });
    }
    /* One page after another, over the path's own order, until a short page; a failed page fails the read. A
       college's outlines run to a few thousand rows, so the waves CPL Pathways reads 17,000 records with are left out. */
    var out = [];
    function next(from) {
      return page(from).then(function (rows) { out = out.concat(rows); return rows.length < OUT_PAGE ? out : next(from + OUT_PAGE); });
    }
    return next(0);
  }
  /* The newest read of each kind, one row per printed list (cpl_pathways.js currentOutcomeRows). */
  // The newer read wins by its date, never by the run number's size (Sam, 2026-11-30, r-cor-read-ranking-newer-read-wins-
  // sam-2026-11-30): a 14-digit Grok run must not outrank a later tracker reread. The table keeps no read date, so the
  // row's loaded_at stands for it; the run number breaks a tie. Returns the read_run of the newest read among rows.
  function newestReadRun(rows) {
    var best = null;
    rows.forEach(function (r) {
      var t = Date.parse(r.loaded_at || ""), k = [isNaN(t) ? -Infinity : t, Number(r.read_run) || 0];
      if (!best || k[0] > best[0] || (k[0] === best[0] && k[1] > best[1])) best = k;
    });
    return best ? best[1] : 0;
  }
  function currentOutcomeRows(rows) {
    var top = {}, seen = {};
    ["slo", "objective"].concat(rows.map(function (r) { return r.kind || "slo"; })).forEach(function (k) {
      if (!(k in top)) top[k] = newestReadRun(rows.filter(function (r) { return (r.kind || "slo") === k; }));
    });
    return rows.filter(function (r) {
      var k = r.kind || "slo", f = k + "|" + r.fingerprint;
      if ((Number(r.read_run) || 0) !== top[k] || seen[f]) return false;
      seen[f] = true;
      return true;
    });
  }
  /* The college's rows grouped by subject, then by course, each course holding its current lists, SLOs first. */
  function drillGroup(rows) {
    var byCourse = {};
    rows.forEach(function (r) {
      var k = courseKey(r.course_code);
      if (!k) return;
      (byCourse[k] = byCourse[k] || { key: k, code: r.course_code, title: r.course_title || "", rows: [] }).rows.push(r);
      if (!byCourse[k].title && r.course_title) byCourse[k].title = r.course_title;
    });
    var bySubj = {};
    Object.keys(byCourse).sort().forEach(function (k) {
      var co = byCourse[k];
      co.cur = currentOutcomeRows(co.rows).filter(function (r) { return (r.outcomes || []).length; })
        .sort(function (a, b) { return (a.kind === "objective" ? 1 : 0) - (b.kind === "objective" ? 1 : 0); });
      co.slo = co.cur.filter(function (r) { return r.kind !== "objective"; }).length;
      co.obj = co.cur.length - co.slo;
      delete co.rows;
      (bySubj[subjectOf(k)] = bySubj[subjectOf(k)] || []).push(co);
    });
    return bySubj;
  }
  function loadDrill(c) {
    var D = DRILL[c.name];
    if (D && D.state !== "error") return;
    DRILL[c.name] = { state: "loading" };
    restGetAll("/course_outcomes?select=" + OUT_SELECT + "&kind=in.(slo,objective)&college=eq." + encodeURIComponent(c.name) + "&order=id")
      .then(function (rows) { DRILL[c.name] = { state: "ok", bySubj: drillGroup(rows || []) }; },
        function (e) { DRILL[c.name] = { state: "error", why: (e && e.message) || "no answer" }; })
      .then(function () { paintDrill(c); });
  }
  function drillOpen(c) { return DOPEN[c.id] || (DOPEN[c.id] = { subj: {}, course: {} }); }
  function domId(s) { return String(s).replace(/[^A-Za-z0-9]/g, function (ch) { return "_" + ch.charCodeAt(0).toString(16); }); }
  function listsWords(co) {
    return [co.slo ? plural(co.slo, "SLO list", "SLO lists") : "no SLO list", co.obj ? plural(co.obj, "objective list", "objective lists") : "no objective list"].join(", ");
  }
  function outBlock(o) {
    var items = o.outcomes || [], kw = OUT_KIND[o.kind] || OUT_KIND.slo;
    var list = o.shape === "paragraph" && items.length === 1 ? el("p", { text: items[0] })
      : el("ol", null, items.map(function (t) { return el("li", { text: t }); }));
    return el("section", { cls: "cdd-outblock", "data-kind": o.kind || "slo" }, [el("h5", { text: kw + " (" + fmt(items.length) + ")" }),
      o.heading && String(o.heading).toLowerCase() !== kw.toLowerCase() ? el("p", { cls: "cdd-of", text: "Printed under " + o.heading }) : null,
      o.lead ? el("p", { text: o.lead }) : null, list,
      el("p", { cls: "cdd-of", text: "As printed in " + (OUT_SOURCE[o.source_kind] || "the college's page") + (o.source_system ? " (" + o.source_system + ")" : "") + (o.loaded_at ? ", read " + day(o.loaded_at) : "") + "." })]);
  }
  function courseText(co) {
    return co.cur.length ? co.cur.map(outBlock) : [el("p", { cls: "cdd-of", "data-drill-empty": "course", text: "No SLO or objective text is collected for " + co.code + " yet." })];
  }
  /* The courses of one subject: each course's name opens its text below it. */
  function subjCourses(c, subj, sid) {
    var D = DRILL[c.name], st = drillOpen(c);
    if (!D || D.state === "loading") return [el("p", { cls: "cdd-of", role: "status", text: "Reading the course outlines." })];
    if (D.state === "error") return [el("p", { cls: "cdd-state", text: "The course outlines could not be read (" + D.why + "). The counts above stand; open the subject again to retry." })];
    var cos = D.bySubj[subj] || [];
    if (!cos.length) return [el("p", { cls: "cdd-of", "data-drill-empty": "subject", text: "No " + subj + " course has collected SLO or objective text in the live table yet." })];
    return [el("ul", { cls: "cdd-drill" }, cos.map(function (co, j) {
      var cid = sid + "-c" + j, open = !!st.course[subj + "|" + co.key];
      var b = el("button", { type: "button", cls: "cmn-word", id: cid + "-b", "data-course": co.code, "aria-expanded": open ? "true" : "false", "aria-controls": cid,
        text: co.code + (co.title ? " " + co.title : "") });
      var box = el("div", { cls: "cdd-drill-text", id: cid, role: "region", "aria-label": co.code + " SLOs and objectives" }, open ? courseText(co) : []);
      if (!open) box.setAttribute("hidden", "");
      b.addEventListener("click", function () {
        var now = !st.course[subj + "|" + co.key];
        st.course[subj + "|" + co.key] = now;
        b.setAttribute("aria-expanded", now ? "true" : "false");
        box.textContent = "";
        if (now) { courseText(co).forEach(function (n) { box.appendChild(n); }); box.removeAttribute("hidden"); }
        else box.setAttribute("hidden", "");
      });
      return el("li", { "data-course-row": co.code }, [b, el("span", { cls: "cdd-of", text: " " + listsWords(co) }), box]);
    }))];
  }
  /* The rows already drawn take the read in place, so the focus and the scroll stay where they were. */
  function paintDrill(c) {
    if (!VIEW.panel || String(S.panel) !== String(c.id)) return;
    Array.prototype.forEach.call(VIEW.panel.querySelectorAll("tr.cdd-subj-more[data-subj]"), function (tr) {
      if (tr.hasAttribute("hidden")) return;
      var td = tr.firstChild;
      td.textContent = "";
      subjCourses(c, tr.getAttribute("data-subj"), tr.id).forEach(function (n) { td.appendChild(n); });
    });
  }
  function subjRows(c, r, i) {
    var st = drillOpen(c), sid = "cdd-sx-" + i + "-" + domId(r.subject), open = !!st.subj[r.subject];
    var b = el("button", { type: "button", cls: "cmn-word", id: sid + "-b", "data-subj": r.subject, "aria-expanded": open ? "true" : "false", "aria-controls": sid, text: r.subject });
    var more = el("tr", { cls: "cdd-subj-more", id: sid, "data-subj": r.subject }, [el("td", { colspan: "3" }, open ? subjCourses(c, r.subject, sid) : [])]);
    if (!open) more.setAttribute("hidden", "");
    b.addEventListener("click", function () {
      var now = !st.subj[r.subject];
      st.subj[r.subject] = now;
      b.setAttribute("aria-expanded", now ? "true" : "false");
      var td = more.firstChild;
      td.textContent = "";
      if (!now) { more.setAttribute("hidden", ""); return; }
      more.removeAttribute("hidden");
      loadDrill(c);
      subjCourses(c, r.subject, sid).forEach(function (n) { td.appendChild(n); });
    });
    return [el("tr", null, [el("th", { scope: "row" }, [b]), el("td", { cls: "cdd-num", text: fmt(r.slo_courses) }), el("td", { cls: "cdd-num", text: fmt(r.objective_courses) })]), more];
  }
  function pickCause(c, k, from) {
    S.cause = k; S.pane = null;
    drawPanel();
    setAddress();
    var b = VIEW.panel && (VIEW.panel.querySelector('[data-cause="' + (from || k || "") + '"]') || VIEW.panel.querySelector("#cdd-panel-h"));
    if (b && b.focus) b.focus();
  }
  function causePrograms(c, k) {
    var M = VIEW.M, n = causesOf(c)[k] || 0, LW = (M.rule || {}).levers || {};
    var head = el("h4", { id: "cdd-cprogs-h", text: "Program requirements, " + causeSaid(M, k, c).replace(/^./, function (x) { return x.toLowerCase(); }) + ": " + plural(n, "program", "programs") });
    var P = c.programs_file ? PROGS[c.programs_file] : null, body;
    if (!c.programs_file) body = el("p", { cls: "cdd-of", text: "The committed files hold no program list for this college." });
    else if (!P || P.state === "loading") body = el("p", { cls: "cdd-of", role: "status", text: "Reading the programs." });
    else if (P.state === "error") body = el("p", { cls: "cdd-state", text: "The program list could not be read (" + c.programs_file + "). The count above stands." });
    else {
      var rows = P.rows.filter(function (r) { return r.cause === k; });
      body = rows.length ? el("ul", { cls: "cdd-progs" }, rows.map(function (r) {
        var t = r.title || ("Program " + r.cn);
        var lw = LW[r.lever] || {};
        var us = unitsSaid(r), band = awardBand(r.award), mv = leverSaid(lw, r, P, c);
        return el("li", { "data-cn": r.cn }, [r.url ? paneWord(t, { k: "program", a: r.cn }, c.id) : el("span", { cls: "cdd-ptitle", text: t }),
          el("span", { cls: "cdd-of", text: [awardName(r.award), "control number " + r.cn, r.url ? null : "no catalog page found"].filter(Boolean).join("; ") }),
          us ? el("span", { cls: "cdd-of cdd-units", "data-units": "true", text: us }) : null,
          band ? el("span", { cls: "cdd-of", "data-band": "true", text: band }) : null,
          mv ? el("span", { cls: "cdd-of", "data-lever": r.lever || "", text: mv }) : null]);
      })) : el("p", { cls: "cdd-of", text: "The program list holds none for this cause; the list and the count were built on different days." });
    }
    return el("section", { cls: "cdd-cprogs", id: "cdd-cprogs", "aria-labelledby": "cdd-cprogs-h", "data-cause-programs": k }, [head, body]);
  }
  function bar(d) {
    var v = pct(d.num, d.den);
    var note = d.liveNote || d.note;
    return el("span", { cls: "cdd-pr" }, [meter(v || 0), el("span", { cls: "cdd-n", text: d.value || (v == null ? "" : Math.round(v * 100) + "%") }),
      d.conf ? el("span", { cls: "cdd-conf", text: d.conf }) : null, note ? el("span", { cls: "cdd-of", text: note }) : null]);
  }
  /* What a dataset's live part adds below its committed-file lines: the basis in words, the live lines, its stamp. */
  function liveBits(d, now) {
    var out = [];
    if (d.basis) out.push(el("p", { cls: "cdd-basis", text: d.basis }));
    if (d.live) out.push(el("div", { cls: "cdd-part", "data-part": "live" }, [el("p", { cls: "cdd-partname", text: d.live.title }), dl(d.live.lines)]));
    if (d.liveStamp !== undefined) out.push(stampLine(d.liveStamp, now));
    return out;
  }
  function tba(reason) { return el("p", { cls: "cdd-tbaline" }, [el("strong", { text: "TBA. " }), reason || ""]); }
  /* A dataset read from more than one source: each part's lines, link and stamp together, and the disagreement. */
  function parts(d, now, c) {
    var out = (d.parts || []).map(function (p) {
      return el("div", { cls: "cdd-part", "data-part": p.key }, [el("p", { cls: "cdd-partname", text: p.title }), dl(p.lines),
        p.pane && c ? el("p", { cls: "cdd-of" }, [paneWord(p.linkWord, p.pane, c.id)]) : null, stampLine(p.stamp, now)]);
    });
    if (d.differ) out.push(el("p", { cls: "cdd-state", "data-differ": "true", text: d.differ }));
    return out;
  }

  /* The row, opened in place: the datasets the builder holds for this college and nothing else, the spot-check, the
     read's cost, the open gaps; a word opens the same college in the side panel. */
  function detail(M, c, now) {
    var cards = datasets(M, c).filter(function (d) { return d.held; }).map(function (d) {
      return el("section", { cls: "cdd-card", "data-ds": d.key, "aria-label": d.label }, [el("h4", { text: d.label }),
        d.den != null ? bar(d) : d.basis && d.tba ? tba(d.tba) : null, d.state ? el("p", { cls: "cdd-state", text: d.state }) : null,
        d.state && d.note ? el("p", { cls: "cdd-of", text: d.note }) : null,
        d.lines && d.lines.length ? dl(d.lines) : null,
        d.causes && d.causes.length ? causeTable(d, c, false) : null, d.fails ? d.fails : null]
        .concat(!d.parts && (d.stamp || d.liveStamp === undefined) ? [stampLine(d.stamp, now)] : [], liveBits(d, now), d.parts ? parts(d, now, c) : [], d.word ? [el("p", { cls: "cdd-of cdd-dsword" }, [paneWord(d.word[0], d.word[1], c.id)])] : []));
    });
    /* The row leads with the confidence level, then completeness (the overall bar), then each dataset (Sam, Nov 13,
       #3229 comment 6857124403, point 3). */
    var ov = overallOf(M, c);
    if (ov) cards.unshift(el("section", { cls: "cdd-card", "data-ds": "overall", "aria-label": "Overall" }, overallBits(M, ov, false, c)));
    if (c.spot_check || c.confidence) {
      var sp = c.spot_check;
      cards.unshift(el("section", { cls: "cdd-card", "data-ds": "confidence", "aria-label": "Confidence" }, [el("h4", { text: "Confidence" }),
        c.confidence ? el("p", { cls: "cdd-state", text: cap(c.confidence.level) }) : null,
        c.confidence ? el("p", { cls: "cdd-of", text: c.confidence.why }) : null,
        sp ? dl([["Spot-check", fmt(sp.agrees) + " agree, " + fmt(sp.differs) + " differ, " + fmt(sp.unreachable) + " unreachable"]]) : null,
        /* With no spot-check there is no date to give: the card says what each level rests on, in the builder's words
           (rule.confidence_card), never a bare "Not yet" (S648). */
        sp ? stampLine({ at: sp.checked_at, kind: "spot-checked" }, now)
          : (M.rule || {}).confidence_card ? el("p", { cls: "cdd-of", "data-levels": "true", text: M.rule.confidence_card }) : null]));
    }
    if (c.cost_usd != null) {
      var cp = costPer(c);
      cards.push(el("section", { cls: "cdd-card", "data-ds": "cost", "aria-label": "Read cost" }, [el("h4", { text: "Read cost" }),
        dl([["Cost of the last read", "$" + Number(c.cost_usd).toFixed(2)], cp == null ? null : ["Per passing program", "$" + cp.toFixed(3)],
          c.read_seconds != null ? ["Page-finding time (the capture, before the paid read)", minutes(c.read_seconds)] : null].filter(Boolean))]));
    }
    var G = gaps(M, c);
    var openP = el("button", { type: "button", cls: "cmn-word", "data-panel-open": String(c.id), text: "Open " + c.name + " in the side panel" });
    openP.addEventListener("click", function () { openPanel(c.id, '[data-panel-open="' + c.id + '"]'); });
    /* The college's sources, each opening in the side panel (S649): the catalog the capture read, what the capture
       holds, the paid read, and the college's CPL Pathways view in COBI (Sam, in session: "Need a link to the colleges
       CPL Pathways cobi page"). */
    var srcs = sourceWords(c);
    var box = el("div", { cls: "cdd-more-in" }, [
      srcs.length ? el("p", { cls: "cdd-srcrow", "data-sources": "true" }, [el("span", { cls: "cdd-partname", text: "Sources:" })].concat(srcs)) : null,
      cards.length ? el("div", { cls: "cdd-ds" }, cards) : el("p", { cls: "cdd-of", text: "Not collected yet: no committed file holds a dataset for this college." }),
      el("div", { cls: "cdd-gapbox" }, [el("h4", { text: "Open gaps" }),
        G.length ? el("ul", { cls: "cdd-gaps" }, G.map(function (g) { return el("li", { text: g }); })) : el("p", { cls: "cdd-of", text: c.harvested ? "None recorded in the committed files." : "Not collected yet." })]),
      el("p", { cls: "cdd-more-act" }, [openP])
    ]);
    return el("tr", { cls: "cdd-more", id: "cdd-more-" + c.id, "data-more": String(c.id) }, [el("td", { colspan: String(COLUMNS.length) }, [box])]);
  }
  function sourceWords(c) {
    return [isHttp(c.catalog_url) ? paneWord("The catalog", { k: "catalog" }, c.id) : null,
      c.harvested ? paneWord("What the capture holds", { k: "capture" }, c.id) : null,
      actionsHref(c.run) ? paneWord("The paid read", { k: "run" }, c.id) : null,
      paneWord("CPL Pathways", { k: "pathways" }, c.id)].filter(Boolean);
  }
  /* A college's overall bar and its four parts, with its basis and date in words (never beside a committed figure).
     The SLO and PLO parts open what is collected, in the panel (Sam, in session, S649). */
  function overallBits(M, ov, noHead, c) {
    var p = ov.parts || {};
    return [noHead ? null : el("h4", { text: "Overall" }),
      el("span", { cls: "cdd-pr" }, [meter(ov.value), el("span", { cls: "cdd-n", text: pc(ov.value) }),
        el("span", { cls: "cdd-of", text: "Catalog source, program requirements and outcomes (SLOs and PLOs averaged), averaged" })]),
      dl([["Catalog source", pc(p.catalog)], ["Program requirements passing", pc(p.requirements)], ["Course student learning outcomes (SLOs)", pc(p.slos)], ["Program learning outcomes (PLOs)", pc(p.plos)]]),
      c ? el("p", { cls: "cdd-of cdd-dsword" }, [paneWord(sloWord(M, c), { k: "slos" }, c.id), paneWord("Program PLOs collected", { k: "plos" }, c.id)]) : null,
      el("p", { cls: "cdd-basis", text: cap(liveWords(M)) }),
      keptWords(M) ? el("p", { cls: "cdd-of", "data-kept": "true", text: keptWords(M) }) : null].filter(Boolean);
  }
  function cap(s) { s = String(s || ""); return s.charAt(0).toUpperCase() + s.slice(1); }
  function toggleRow(id) {
    S.open = String(S.open) === String(id) ? null : id;
    if (S.open != null && VIEW.M) loadPrograms(byId(VIEW.M, S.open));
    if (VIEW.drawBody) VIEW.drawBody();
    var w = VIEW.root && VIEW.root.querySelector('[data-expand="' + id + '"]');
    if (w && w.focus) w.focus();
  }

  /* ── what each word opens in the side panel (S649) ──
     For an outside site (most college catalogs refuse to be shown inside another page) the panel shows what we hold
     about it: its title, its address in words, when it was read; "Open in a new tab" goes to the site. For a COBI
     place the panel shows its content, and "Open in a new tab" opens the same address. Never a blank frame. */
  var SOURCE_KEYS = ["census", "slo_queue", "scout", "spot", "universe"];
  function sourceOf(M, c, k) {
    var S0 = M.sources || {}, sp = c && c.spot_check, rp;
    if (k === "census") rp = repoPath(S0.census);
    else if (k === "slo_queue") rp = c && c.slo_queue ? repoPath(S0.slo_queue) : null;
    else if (k === "scout") rp = c && c.scout ? repoPath(scoutFile(M, c)) : null;
    else if (k === "spot") rp = sp && sp.file ? repoPath(sp.file) : null;
    else if (k === "universe") rp = repoPath(S0.universe);
    else if (k === "dictionary") rp = repoPath(String((M.dictionary || {}).source || "docs/reference/data_dictionary.md").split("#")[0]);
    else if (k === "apis") rp = repoPath(String((M.apis || {}).source || "docs/reference/data_dictionary.md").split("#")[0]);
    if (!rp) return null;
    var W = { census: ["The gap census", "The script that gives every program still to pass one cause and one lever, read through its committed-files functions."],
      slo_queue: ["The SLO read queue", "The colleges whose course SLO read is held, has nothing to read, or waits on a parser, with why."],
      scout: ["The source scout's file", "What the source scout found at the college's catalog host ahead of a collection wave."],
      spot: ["The spot-check receipt", "COBI's check of five records against the catalog" + (sp && sp.pr ? ", filed on pull request " + sp.pr : "") + "."],
      universe: ["The college identity crosswalk", "Every college and continuing-education campus, by district: the page's universe."],
      dictionary: ["The data dictionary", "The doc the dictionary view is parsed from: every dataset, its owner, how we get it and what would improve it."],
      apis: ["The API checklist", "The checklist section of the data dictionary: each API, whether a connection is needed, its status and evidence."] }[k];
    return { word: W[0], about: W[1], path: rp.path };
  }
  function PANE_OK(M, c, p) {
    if (!p || !own(PANES, p.k)) return false;
    if (p.k === "source") return !!sourceOf(M, c, p.a);
    if (p.k === "entry") return !c && ((M.dictionary || {}).datasets || []).some(function (x) { return x.link && slugOf({ name: x.name }) === p.a; });
    /* The list loads after the view draws, so an address can name a course before the list is read; once it is read,
       a course the list no longer holds is repaired out of the address. */
    if (p.k === "outline") return !c && S.view === "slos" && /^[a-z0-9-]+$/.test(String(p.a || "")) && (HUNT.state !== "ok" || !!huntRow(p.a));
    if (extPane(p.k)) return !c;
    if (!c) return false;
    if (p.k === "catalog") return isHttp(c.catalog_url);
    if (p.k === "scout") return !!(c.scout && isHttp(c.scout.catalog_url));
    if (p.k === "capture") return !!c.harvested;
    if (p.k === "run") return !!actionsHref(c.run);
    if (p.k === "program") return !!(c.programs_file && p.a);
    return true;   // pathways, slos, plos, handover
  }
  /* The hand-over pane (d-college-opens-cdc-panel-2026-11-20: this panel, never a second one). commons_handover.js
     draws it; the module loads the first time the pane opens, then the panel draws again. */
  function handoverPane(M, c) {
    var HO = window.CPL_HANDOVER, title = "Hand over course outlines";
    if (HO && typeof HO.collegePane === "function") {
      try { return HO.collegePane(M, c, { datasets: datasets, onChange: refreshTodo }); }
      catch (e) { return { title: title, kids: [tba("This pane could not be drawn.")] }; }
    }
    if (window.CPL_TABS && window.CPL_TABS.loadScript && !handoverPane.asked) {
      handoverPane.asked = true;
      window.CPL_TABS.loadScript("commons_handover.js", "CPL_HANDOVER", function () { if (S.pane && S.pane.k === "handover" && VIEW.panel) drawPanel(); });
      return { title: title, kids: [el("p", { cls: "cdd-of", role: "status", text: "Opening the hand-over." })] };
    }
    return { title: title, kids: [tba("The hand-over (commons_handover.js) could not be loaded. Reload the tab to try again.")] };
  }
  /* The word that opens it, by the college's name as the hunt file gives it. */
  function handoverWord(M, name, word) {
    var c = M.colleges.filter(function (x) { return x.name === name; })[0];
    return c ? paneWord(word, { k: "handover", a: "" }, c.id) : null;
  }
  function paneView(M, c, p) {
    if (extPane(p.k)) { try { return extPane(p.k)(M, extHost()); } catch (e) { return { title: "Not drawn", kids: [tba("This pane could not be drawn.")] }; } }
    var LW = (M.rule || {}).levers || {};
    var outside = "A college's site usually refuses to be shown inside another page, so this panel shows what we hold about it.";
    if (p.k === "outline") return outlinePane(M, p.a);
    if (p.k === "source" || p.k === "entry") {
      var src = p.k === "source" ? sourceOf(M, c, p.a) : null, ent = null;
      if (p.k === "entry") ent = ((M.dictionary || {}).datasets || []).filter(function (x) { return slugOf({ name: x.name }) === p.a; })[0];
      /* The entry's own words, as the builder parsed them; a source says in words what its file is. Neither sends a
         reader to a code, data or markdown file on GitHub (review of #3261); the new tab opens this same pane. */
      if (ent) return { title: "The " + ent.name + " entry", basis: "From the data dictionary, as the builder parsed it.",
        kids: [el("dl", { cls: "cdd-dl" }, [el("dt", { text: "Stage" }), el("dd", { text: ent.stage || "TBA" }), el("dt", { text: "Owner or steward" }), docText("dd", ent.owner || "TBA"),
          el("dt", { text: "How we get it today" }), docText("dd", ent.procedure_today || "TBA"), el("dt", { text: "Planned improvement" }), docText("dd", ent.planned_improvement || "TBA")])] };
      if (!src) return { title: "Not found", kids: [el("p", { cls: "cdd-state", text: "This source is not in the file." })] };
      return { title: src.word, basis: "A file the team keeps in the repository.",
        kids: [el("p", { cls: "cdd-of", text: src.about }), dl([["The file", src.path]])] };
    }
    if (p.k === "catalog") {
      /* The displayed link and the capture root are two fields (S650, COBIx on #3229): where they differ, the panel
         names the file the capture read, and each check's result reads in the builder's words ("unreachable from
         here" for the checker's own egress, never a dead link). */
      var split = isHttp(c.capture_root) && c.capture_root !== c.catalog_url;
      var chk = {};
      (c.catalog_checks || []).forEach(function (k) { chk[k.url] = k; });
      var said = function (u) { var k = chk[u]; return k ? "; " + k.result + " when checked " + when(k.checked_at) : ""; };
      return { title: split ? "The college's catalog" : "The catalog the capture read", tab: c.catalog_url, basis: outside,
        kids: [dl([["Address", c.catalog_url + said(c.catalog_url)],
          split ? ["The file the capture read", c.capture_root + said(c.capture_root)] : null,
          isHttp(c.catalog_now) && c.catalog_now !== c.capture_root ? ["The catalog file the page links to now", c.catalog_now + said(c.catalog_now)] : null,
          c.platform ? ["Catalog platform", platformWord(c.platform)] : null, c.catalog_year ? ["Catalog year", c.catalog_year] : null,
          ["Read", c.read_at ? when(c.read_at) : "Not yet"]].filter(Boolean))] };
    }
    if (p.k === "scout") { var sc = c.scout; return { title: "The catalog the scout found", tab: sc.catalog_url, basis: outside,
      kids: [dl([["Address", sc.catalog_url], sc.platform ? ["Catalog platform", platformWord(sc.platform)] : null, sc.catalog_year ? ["Catalog year", sc.catalog_year] : null,
        ["Recommends", words(sc.recommendation)], ["Scouted", sc.checked_at ? when(sc.checked_at) : "Not yet"]].filter(Boolean))] }; }
    if (p.k === "run") { var cp = costPer(c); return { title: "The paid read", tab: actionsHref(c.run), basis: "The GitHub Actions run that read this college's programs; the new tab opens its log.",
      kids: [dl([["Run", String(c.run)], ["Read", c.read_at ? when(c.read_at) : "Not yet"], c.cost_usd != null ? ["Cost of the read", "$" + Number(c.cost_usd).toFixed(2)] : null,
        cp == null ? null : ["Per passing program", "$" + cp.toFixed(3)], c.found != null ? ["Programs whose page the capture found", fmt(c.found)] : null,
        c.extracted != null ? ["Records extracted", fmt(c.extracted)] : null, c.read_seconds != null ? ["Page-finding time", minutes(c.read_seconds)] : null].filter(Boolean))] }; }
    if (p.k === "pathways") { var ph = pathwaysHref(c);
      /* The panel frames the college's own CPL Pathways view, without COBI's header and menu (cobi_framed.js), so the
         collection, the Commons and the college's credit for prior learning read together (Sam, S661). */
      var src = (location.pathname || "index.html") + "?framed=1" + ph;
      return { title: "CPL Pathways", tab: ph, basis: "A view in COBI, framed here. Open in a new tab gives CPL Pathways the whole window.",
        kids: [el("p", { cls: "cdd-of", text: "CPL Pathways shows " + c.name + "'s programs, their courses, and the credit for prior learning and credentials a student could use toward them." }),
          el("iframe", { cls: "cdd-pwframe", src: src, title: "CPL Pathways for " + c.name, loading: "lazy", "data-pathways-frame": "true" })] }; }
    if (p.k === "capture") {
      var d = datasets(M, c)[0];
      return { title: "What the capture holds", basis: "From the committed files: the college's capture, its records and the gap census.",
        kids: [dl((d.lines || []).concat([c.platform ? ["Catalog platform", platformWord(c.platform)] : null, c.catalog_year ? ["Catalog year", c.catalog_year] : null,
          ["Read", c.read_at ? when(c.read_at) : "Not yet"]].filter(Boolean))),
          d.causes && d.causes.length ? causeTable(d, c, true) : el("p", { cls: "cdd-of", text: "Every program the capture listed passes." })] };
    }
    if (p.k === "program") {
      var P = c.programs_file ? PROGS[c.programs_file] : null, r = P && P.state === "ok" ? P.rows.filter(function (x) { return x.cn === p.a; })[0] : null;
      if (!r) return { title: "Program " + p.a, kids: [el("p", { cls: P && P.state === "ok" ? "cdd-state" : P && P.state === "error" ? "cdd-state" : "cdd-of", role: "status", "data-program-state": P ? P.state : "none",
        text: !c.programs_file ? "The committed files hold no program list for this college."
          : !P || P.state === "loading" ? "Reading the program."
          : P.state === "error" ? "The program list could not be read (" + c.programs_file + "), so this program cannot be shown. The counts beside its cause stand."
          : (c.census_basis || {}).basis === "live" ? "The gap census's database count does not list program " + p.a + " as still to pass at " + c.name + "."
          : "The program list holds no program " + p.a + "." })] };
      var lw = LW[r.lever] || {};
      /* The capture matched this page to the program; a match can be wrong (review of #3261: one program opened
         another's page), so the pane says matched, never that the page is the program's. */
      return { title: r.title || "Program " + r.cn, tab: isHttp(r.url) ? r.url : null, basis: outside,
        kids: [dl([["Award", awardName(r.award) || "TBA"], awardBand(r.award) ? ["The state's size band", awardBand(r.award)] : null, ["Control number", r.cn],
          ["Still to pass because", "Program requirements: " + causeSaid(M, r.cause, c).replace(/^./, function (x) { return x.toLowerCase(); })],
          unitsSaid(r) ? ["Units", unitsSaid(r)] : null,
          lw.what ? ["What would move it", leverSaid(lw, r, P, c).replace(/^What would move it: /, "").replace(/^./, function (x) { return x.toUpperCase(); })] : null, ["The page the capture matched", r.url || "No catalog page found"]].filter(Boolean)),
          r.url ? el("p", { cls: "cdd-of", text: "The capture matched this page to the program by its title and award. A match can be wrong; the new tab shows the page itself." }) : null].filter(Boolean) };
    }
    if (p.k === "slos" || p.k === "plos") return outcomesPane(M, c, p.k);
    if (p.k === "handover") return handoverPane(M, c);
    return { title: "Not found", kids: [] };
  }
  function outcomesPane(M, c, k) {
    var lv = liveOf(M, c), lo = (lv && lv.outcomes) || {}, lc = (lv && lv.program_courses) || {}, lr = (lv && lv.records) || {}, lp = (lv && lv.programs) || {};
    var O = c.outcomes_file ? OUTS[c.outcomes_file] : null, kids = [];
    var wait = !c.outcomes_file ? el("p", { cls: "cdd-of", text: "The committed files hold no " + (k === "slos" ? "course outline read" : "program record with PLOs") + " for this college." })
      : !O || O.state === "loading" ? el("p", { cls: "cdd-of", role: "status", text: "Reading what is collected." })
      : O.state === "error" ? el("p", { cls: "cdd-state", text: "The outcomes file could not be read (" + c.outcomes_file + "). The live counts above stand." }) : null;
    if (k === "slos") {
      kids.push(el("h3", { text: "From the " + liveWords(M) }));
      kids.push(lv ? dl([["Courses with SLOs on programs active in COCI", fmt(lo.slo_courses_on_active) + " of " + fmt(lc.active_courses)], ["Courses with SLOs, in all", fmt(lo.slo_courses)],
        ["SLOs loaded", lo.slo_loaded_at ? when(lo.slo_loaded_at) : "Not yet"], ["Courses with objectives on programs active in COCI", fmt(lo.objective_courses_on_active) + " of " + fmt(lc.active_courses)],
        ["Courses with objectives, in all", fmt(lo.objective_courses)], ["Objectives loaded", lo.objective_loaded_at ? when(lo.objective_loaded_at) : "Not yet"]])
        : tba(liveRead(M) ? "The database count holds no counts for this college." : liveReason(M)));
      if (c.objectives_printed === false && !lo.objective_courses) kids.push(el("p", { cls: "cdd-of", "data-noobj": "true", text: NO_OBJ }));
      if (lv && !lo.slo_courses && !lo.objective_courses) kids.push(el("p", { cls: "cdd-state", text: "Not read yet: the SLO read has not reached " + c.name + (c.slo_queue ? " (SLO read " + sloState(c.slo_queue.state) + (c.slo_queue.why ? ": " + c.slo_queue.why : "") + ")" : "") + "." }));
      kids.push(el("h3", { text: "By subject, from the committed course outline reads" }));
      var cs = O && O.state === "ok" ? (O.d.courses || {}) : null;
      if (wait) kids.push(wait);
      else if (!cs || !(cs.by_subject || []).length) kids.push(el("p", { cls: "cdd-of", text: "No committed course outline read names this college yet." }));
      else {
        kids.push(el("p", { cls: "cdd-of", text: fmt(cs.slo_courses) + " courses with SLOs and " + fmt(cs.objective_courses) + " with objectives, read " + (cs.read_at ? when(cs.read_at) : "on a date the file does not give") + ". A subject opens to its courses, read from the live table, and a course's name shows its SLOs and objectives." }));
        kids.push(el("p", { cls: "cdd-of", "data-subject-note": "true", text: "A district-wide outline counts once for each college that names it, and a course counts here whether or not it sits on a program active in COCI, so this total can differ from the live figure above." }));
        kids.push(el("div", { cls: "cdd-wrap", role: "region", "aria-label": "SLO and objective courses by subject", tabindex: "0" }, [el("table", { cls: "cdd-causes cdd-subj" }, [
          el("caption", { text: "Courses by subject" }),
          el("thead", null, [el("tr", null, [el("th", { scope: "col", text: "Subject" }), el("th", { scope: "col", cls: "cdd-num", text: "With student learning outcomes (SLOs)" }), el("th", { scope: "col", cls: "cdd-num", text: "With objectives" })])]),
          el("tbody", null, [].concat.apply([], cs.by_subject.map(function (r, i) { return subjRows(c, r, i); })))])]));
      }
      kids.push(el("h3", { id: "cdd-plo-h", text: "Program learning outcomes" }));
      ploBody(M, c, O, lv, lr).forEach(function (n) { kids.push(n); });
      var vw = el("button", { type: "button", cls: "cmn-word", "data-view": "slos", text: "Every college with collected SLOs" });
      vw.addEventListener("click", function () { S.panel = null; S.pane = null; go("slos"); });
      kids.push(el("p", { cls: "cdd-of" }, [vw]));
      return { title: "Course SLOs and objectives", basis: "A view in COBI, from the database count and the committed course outline reads.", kids: kids };
    }
    kids.push(el("h3", { text: "From the " + liveWords(M) }));
    kids.push(lv ? dl([["Programs active in COCI whose record carries PLOs", fmt(lr.active_with_plos) + " of " + fmt(lp.active)]])
      : tba(liveRead(M) ? "The database count holds no counts for this college." : liveReason(M)));
    kids.push(el("h3", { text: "Each program's PLOs, from the committed records" }));
    ploBody(M, c, O, lv, lr).forEach(function (n) { kids.push(n); });
    return { title: "Program PLOs", basis: "A view in COBI, from the database count and the committed program records.", kids: kids };
  }
  /* Each program's PLOs from the college's committed outcomes file, the one list both panes draw (#3412, item 3: the
     SLO pane reaches PLOs too, from the same file; no second store). */
  function ploBody(M, c, O, lv, lr) {
    var out = [];
    if (!c.outcomes_file) return [el("p", { cls: "cdd-of", text: "The committed files hold no program record with PLOs for this college." })];
    if (!O || O.state === "loading") return [el("p", { cls: "cdd-of", role: "status", text: "Reading what is collected." })];
    if (O.state === "error") return [el("p", { cls: "cdd-state", text: "The outcomes file could not be read (" + c.outcomes_file + "). The live counts above stand." })];
    var pl = O.d.programs || [];
    if (!pl.length) return [el("p", { cls: "cdd-of", text: "No committed record carries PLOs for this college." })];
    out.push(el("p", { cls: "cdd-of", text: plural(pl.length, "program carries", "programs carry") + " PLOs in its filed record, in the record's own words. A program's name shows them." }));
    if (lv && lr.active_with_plos != null && lr.active_with_plos !== pl.length)
      out.push(el("p", { cls: "cdd-of", "data-plo-gap": "true", text: fmt(lr.active_with_plos) + " programs active in COCI carry PLOs in the live table; the committed records hold the words for " + fmt(pl.length) + " programs. The rest were loaded from reads whose records are not committed here, or are not Active." }));
    out.push(el("div", { cls: "cdd-plos" }, pl.map(function (r) {
      return el("details", { cls: "cdd-plo", "data-cn": r.cn }, [el("summary", { text: (r.title || "Program " + r.cn) + (r.award ? ", " + r.award : "") + " (" + plural(r.outcomes.length, "PLO", "PLOs") + ")" }),
        r.set_by === "department" ? el("p", { cls: "cdd-of", text: "Set by the department for all its programs." }) : null,
        el("ol", null, r.outcomes.map(function (o) { return el("li", { text: o }); }))]);
    })));
    return out;
  }

  /* ── Colleges with collected SLOs (S649; Sam, in session: "need a link to show the colleges with collected slos").
     From the live read: each college whose course SLOs or objectives it holds. ── */
  function slosRows(M) {
    var out = [];
    M.colleges.forEach(function (c) {
      var lv = liveOf(M, c), lo = (lv && lv.outcomes) || {};
      if (!lv || !(lo.slo_courses || lo.objective_courses)) return;
      out.push({ c: c, slo: lo.slo_courses || 0, sloA: lo.slo_courses_on_active || 0, obj: lo.objective_courses || 0, objA: lo.objective_courses_on_active || 0,
        den: ((lv.program_courses || {}).active_courses) || 0, at: lo.slo_loaded_at || lo.objective_loaded_at || null, objAt: lo.objective_loaded_at || null });
    });
    return out.sort(function (a, b) { return b.slo - a.slo || a.c.name.localeCompare(b.c.name); });
  }
  function slosView(M) {
    var sec = el("section", { cls: "cdd-view", id: "cdd-slos", "aria-labelledby": "cdd-h" });
    if (!liveRead(M)) { sec.appendChild(tba(liveReason(M))); return sec; }
    var R = slosRows(M), so = R.filter(function (r) { return r.slo; }).length, ob = R.filter(function (r) { return r.obj; }).length;
    var np = R.filter(function (r) { return r.c.objectives_printed === false && !r.obj; }).length;
    sec.appendChild(el("p", { cls: "cdd-sortline", id: "cdd-slos-sum", text: plural(so, "college holds", "colleges hold") + " course SLOs and " + plural(ob, "college holds", "colleges hold") + " objectives, " + liveWords(M) +
      (np ? "; the course outlines of " + plural(np, "college", "colleges") + " print no objectives" : "") +
      ". The other " + plural(M.colleges.length - R.length, "college has", "colleges have") + " not been read yet. Most SLO courses first; a college's name opens what is collected for it." }));
    var body = el("tbody", null, R.map(function (r) {
      var w = el("button", { type: "button", cls: "cmn-word cdd-name", "data-slos-college": slugOf(r.c), text: r.c.name });
      w.addEventListener("click", function () { openPane(r.c.id, { k: "slos" }, w); });
      return el("tr", { "data-slos-row": r.c.name }, [el("th", { scope: "row", "data-label": "College" }, [w, el("span", { cls: "cdd-dist", text: r.c.district || "" })]),
        el("td", { "data-label": "Courses with student learning outcomes (SLOs)", cls: "cdd-num", text: fmt(r.slo) }),
        el("td", { "data-label": "On programs active in COCI" }, [el("span", { cls: "cdd-pr" }, [meter(r.den ? Math.min(1, r.sloA / r.den) : 0), el("span", { cls: "cdd-n", text: r.den ? pc(Math.min(1, r.sloA / r.den)) : "" }), el("span", { cls: "cdd-of", text: fmt(r.sloA) + " of " + fmt(r.den) + " courses" })])]),
        r.c.objectives_printed === false && !r.obj ? el("td", { "data-label": "Courses with objectives", cls: "cdd-of", "data-noobj": "true", text: "Outlines print none" })
          : el("td", { "data-label": "Courses with objectives", cls: "cdd-num", text: fmt(r.obj) }),
        el("td", { "data-label": "Loaded" }, [r.at ? day(r.at) : el("span", { cls: "cdd-quiet", text: "Not yet" }), r.objAt && r.objAt !== r.at ? el("span", { cls: "cdd-of", text: "Objectives " + day(r.objAt) }) : null])]);
    }));
    var table = el("table", { cls: "cdd-table", id: "cdd-slos-table" }, [
      el("caption", { cls: "cdd-sr", text: "Each college with collected SLOs or objectives: its courses with SLOs, the share on programs active in COCI, its courses with objectives, and when they were loaded" }),
      el("colgroup", null, [el("col", { cls: "cdd-c-sname" }), el("col", { cls: "cdd-c-sn" }), el("col", { cls: "cdd-c-sact" }), el("col", { cls: "cdd-c-sn" }), el("col", { cls: "cdd-c-sat" })]),
      el("thead", null, [el("tr", null, ["College", "Courses with student learning outcomes (SLOs)", "On programs active in COCI", "Courses with objectives", "Loaded"].map(function (h) { return el("th", { scope: "col", text: h }); }))]), body]);
    sec.appendChild(el("div", { cls: "cdd-wrap", role: "region", "aria-label": VIEWS.slos, tabindex: "0" }, [table]));
    /* Closed (Sam, 2026-11-29, S755): the COR routes at #collect/outlines-blocked replace the hand-hunt. Collapsed and
       still reachable; an address naming one of its courses opens it. */
    var hd = el("details", { cls: "cdd-closed", "data-closed-note": "outline-hunt" }, [
      el("summary", { text: "Course outlines to find by hand (November 23): closed" }),
      el("p", { cls: "cdd-src", text: "Closed on November 29, 2026: the COR routes on COR still needed replace this list." }), huntSection()]);
    if (S.pane && S.pane.k === "outline") hd.open = true;
    sec.appendChild(hd);
    loadHunt();
    return sec;
  }
  /* ── Course outlines to find by hand (Sam, 2026-11-23, S711): "a prioritized list of 50 course cors to manually find
     and drop to you later for SLOs and objectives that would strengthen the mid analysis for the top 50 most impactful
     courses ... not cid or ccn courses ... Probably needing the CTE courses that are common and don't already have
     cid." kb/_outline_hunt.py ranks them from the outcomes comparison; the page reads its file when this view opens,
     once a visit (an error retries). ── */
  var HUNT_FILE = "kb/status/outline_hunt.json", HUNT = { state: null };
  function loadHunt() {
    if (HUNT.state === "loading" || HUNT.state === "ok") return;
    HUNT = { state: "loading" };
    var p;
    try { p = fetch(HUNT_FILE, { cache: "no-store" }); } catch (e) { p = Promise.reject(e); }
    Promise.resolve(p).then(function (r) {
      if (!r || !r.ok) throw new Error(HUNT_FILE + " answered " + (r ? r.status : "nothing"));
      return r.json();
    }).then(function (j) { HUNT = { state: "ok", d: j || {} }; }, function () { HUNT = { state: "error" }; })
      .then(function () {
        var old = VIEW.root && VIEW.root.querySelector("#cdd-hunt");
        if (old && old.parentNode) old.parentNode.replaceChild(huntSection(), old);
        if (S.pane && S.pane.k === "outline" && VIEW.panel) {
          /* A course the read list does not hold leaves the address, and the panel closes. */
          if (HUNT.state === "ok" && !huntRow(S.pane.a)) { S.pane = null; setAddress(); }
          drawPanel();
        }
      });
  }
  function huntSection() {
    var sec = el("section", { cls: "cdd-hunt", id: "cdd-hunt", "aria-labelledby": "cdd-hunt-h" });
    sec.appendChild(el("h3", { id: "cdd-hunt-h", cls: "cdd-h3", text: "Course outlines to find by hand: the 50 that strengthen the M-ID comparison most" }));
    if (HUNT.state === "error") { sec.appendChild(el("p", { cls: "cdd-of", text: "The list could not be read. Open this view again to retry." })); return sec; }
    if (HUNT.state !== "ok") { sec.appendChild(el("p", { cls: "cdd-of", text: "Reading the list…" })); return sec; }
    var d = HUNT.d, R = Array.isArray(d.courses) ? d.courses : [], src = d._sources || {};
    sec.appendChild(el("p", { cls: "cdd-sortline", id: "cdd-hunt-sum", text: "The outcomes comparison reads an M-ID once two districts' outlines print its outcomes. " +
      "These are CTE M-IDs, none a C-ID or CCN course, shared by the most districts and one outline short of that. Find each course's outline of record and hand it over on its row: " +
      "a PDF, a saved page or a link, signed in. A session loads what is handed over, or what you drop into a session, and the comparison then reruns on it. The list comes from the comparison of " + (src.compare_date ? dayWords(src.compare_date) : "its last run") +
      " and rebuilds after the next one, so a found outline drops off." }));
    if (!R.length) { sec.appendChild(el("p", { cls: "cdd-of", text: "No course is waiting on a find." })); return sec; }
    var body = el("tbody", null, R.map(function (r) {
      return el("tr", { "data-hunt-row": r.rank }, [
        el("td", { "data-label": "Rank", cls: "cdd-num", text: String(r.rank) }),
        el("th", { scope: "row", "data-label": "Course to find" }, [huntWord(r), el("span", { cls: "cdd-dist", text: r.course_title || "" }),
          el("span", { cls: "cdd-dist cdd-hunt-have", "data-hunt-have": huntKey(r), text: huntHave(r) })]),
        el("td", { "data-label": "M-ID" }, [el("span", { text: r.mid }), el("span", { cls: "cdd-of", text: r.mid_title || "" })]),
        el("td", { "data-label": "Districts that teach it", cls: "cdd-num", text: fmt(r.districts) }),
        el("td", { "data-label": "Why this one", cls: "cdd-of", text: String(r.why || "").charAt(0).toUpperCase() + String(r.why || "").slice(1) + (r.college_read ? "" : "; the reader has not read this college yet") })]);
    }));
    var table = el("table", { cls: "cdd-table", id: "cdd-hunt-table" }, [
      el("caption", { cls: "cdd-sr", text: "The course outlines to find by hand, most useful first: the course, its M-ID, the districts that teach it, and why it is on the list" }),
      el("colgroup", null, [el("col", { cls: "cdd-c-hr" }), el("col", { cls: "cdd-c-hc" }), el("col", { cls: "cdd-c-hm" }), el("col", { cls: "cdd-c-hd" }), el("col", { cls: "cdd-c-hw" })]),
      el("thead", null, [el("tr", null, ["Rank", "Course to find", "M-ID", "Districts that teach it", "Why this one"].map(function (h) { return el("th", { scope: "col", text: h }); }))]), body]);
    sec.appendChild(el("div", { cls: "cdd-wrap", role: "region", "aria-label": "Course outlines to find by hand", tabindex: "0" }, [table]));
    huntSummary();
    return sec;
  }
  /* ── one course of the list, handed over in place (S712; r-hand-over-in-place-sam-2026-11-20: "need to be able to do
     this for all our commons datasets"). The course's word opens its pane: why it is on the list, then the hand-over
     box (commons_handover.js) with Previous and Next, so the 50 can be worked one after another. A save steps to the
     next course and says what was saved. ── */
  function huntKey(r) { return slugOf({ name: r.college }) + "-" + String(r.code || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
  function huntRows() { return HUNT.state === "ok" && Array.isArray((HUNT.d || {}).courses) ? HUNT.d.courses : []; }
  function huntRow(key) { return huntRows().filter(function (r) { return huntKey(r) === String(key); })[0] || null; }
  function huntSubject(r) {
    return { subject_kind: "course", dataset: "course_outlines", college: r.college, course_code: r.code, course_title: r.course_title || "", mid_card: r.mid || "" };
  }
  function huntWord(r) {
    var b = paneWord(r.college + " " + r.code, { k: "outline", a: huntKey(r) }, null, "cdd-hunt-open");
    b.setAttribute("data-hunt-open", huntKey(r));
    return b;
  }
  /* What has been handed over for the course, in words, once the counts are read; nothing before. */
  function huntHave(r) {
    var HO = window.CPL_HANDOVER, rows = HO && HO._state && HO._state.summary ? HO._state.summary.rows : null;
    if (!HO || !rows) return "";
    var s = HO.standing(rows, huntSubject(r), "course_outlines");
    return s.length ? "Handed over: " + s.join("; ") + "." : "";
  }
  function huntSummary(force) {
    var HO = window.CPL_HANDOVER;
    if (!HO) {
      if (window.CPL_TABS && window.CPL_TABS.loadScript && !huntSummary.asked) {
        huntSummary.asked = true;
        window.CPL_TABS.loadScript("commons_handover.js", "CPL_HANDOVER", function () { huntSummary(); if (S.pane && S.pane.k === "outline" && VIEW.panel) drawPanel(); });
      }
      return;
    }
    Promise.resolve(HO.summary(force)).then(function () {
      huntRows().forEach(function (r) {
        var n = VIEW.root && VIEW.root.querySelector('[data-hunt-have="' + huntKey(r) + '"]');
        if (n) n.textContent = huntHave(r);
      });
    }, function () { /* the counts stay as they were */ });
  }
  var HUNT_CARRY = { text: "" };
  function outlinePane(M, key) {
    var title = "Course outline to find";
    if (HUNT.state !== "ok") {
      loadHunt();
      return { title: title, kids: [el("p", { cls: "cdd-of", role: "status", text: HUNT.state === "error" ? "The list could not be read. Open this view again to retry." : "Reading the list…" })] };
    }
    var R = huntRows(), r = huntRow(key), at = R.indexOf(r);
    if (!r) return { title: title, kids: [el("p", { cls: "cdd-of", text: "The list no longer holds this course: its outline may have been read. The list above holds the courses still to find." })] };
    function step(d) {
      var n = R[(at + d + R.length) % R.length];
      /* Close returns the focus to the row of the course the panel shows. */
      var word = VIEW.root && VIEW.root.querySelector('[data-hunt-open="' + huntKey(n) + '"]');
      openPane(null, { k: "outline", a: huntKey(n) }, word || VIEW.fromEl);
    }
    var prev = el("button", { type: "button", cls: "cmn-word", id: "cdd-hunt-prev", text: "Previous" }), next = el("button", { type: "button", cls: "cmn-word", id: "cdd-hunt-next", text: "Next" });
    prev.addEventListener("click", function () { step(-1); });
    next.addEventListener("click", function () { step(1); });
    var carry = HUNT_CARRY.text; HUNT_CARRY.text = "";
    var kids = [
      el("p", { cls: "cdd-of" }, [el("span", { id: "cdd-hunt-pos", text: "Course " + (at + 1) + " of " + R.length + ". " }), prev, " ", next]),
      carry ? el("p", { cls: "cdd-of", role: "status", "data-carried": "", text: carry }) : null,
      dl([["M-ID", r.mid + (r.mid_title ? ", " + r.mid_title : "")], ["Districts that teach it", fmt(r.districts)],
        ["Districts whose outlines print its outcomes", fmt(r.districts_with_text)],
        ["Why this one", String(r.why || "").charAt(0).toUpperCase() + String(r.why || "").slice(1) + "."],
        ["Our reader", r.college_read ? "Read " + r.college + "'s outlines and found no outcome text for this course." : "Has not read " + r.college + "'s outlines yet."]])
    ].filter(Boolean);
    var HO = window.CPL_HANDOVER;
    if (HO && typeof HO.box === "function") {
      var subject = huntSubject(r);
      try {
        kids.push(HO.box(subject, {
          afterSave: function (saved) { HUNT_CARRY.text = saved || "Saved " + r.code + " under your name."; step(1); },
          onChange: function () { huntSummary(); }
        }));
      } catch (e) { kids.push(tba("The hand-over box could not be drawn.")); }
    } else {
      huntSummary();
      kids.push(el("p", { cls: "cdd-of", role: "status", text: window.CPL_TABS && window.CPL_TABS.loadScript ? "Opening the hand-over." : "The hand-over (commons_handover.js) could not be loaded. Reload the tab to try again." }));
    }
    return { title: r.college + " " + r.code + (r.course_title ? ", " + r.course_title : ""), basis: "From " + HUNT_FILE + ", the list the outcomes comparison ranks.", kids: kids };
  }

  /* ── the side panel: the same college beside the list (the Funding Follow-up Dashboard's drawer: its heading takes
     the focus on open, Escape closes it and the focus returns to the word that opened it); a non-modal dialog, so the
     page beside it stays live (#3310). Its width lasts the visit; nothing is stored. ── */
  /* Sam's blocked-catalog hunt (S678, #3464 item 8: "Make sure those blocked catalogs and cors are on my cdc to do"; "To
     do should be on both cdc and commons"): the one to-do, from the same file the Commons' Waiting on a person list
     reads (kb/_blocked_catalogs.py). A college leaves it once its catalog or outlines are filed; none left, no block. */
  /* A day written in words (Nov 20, 2026), as this page writes every date; "" when it is no day. */
  function dayWords(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || ""));
    return m ? ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(m[2]) - 1] + " " + Number(m[3]) + ", " + m[1] : String(v || "");
  }
  /* Item 11 (Sam, 2026-11-21: "make sure everything on cdc is wired correctly to update as needed"): the live
     hand-over counts (commons_handover.js summary(), counts only) take a still-taught course a person handed over off
     the to-do at once; one our reader could not read, or that met a bot check, still waits. */
  function liveDone() {
    var H = window.CPL_HANDOVER, rows = H && H._state && H._state.summary && H._state.summary.rows, out = {};
    (rows || []).forEach(function (r) {
      if (r && r.subject_kind === "course" && r.status !== "could_not_read" && r.status !== "bot_check") out[(r.college || "") + "|" + (r.course_code || "")] = true;
    });
    return out;
  }
  /* The to-do drawn again in place from the file and the live counts: after a hand-over, on a return to the tab. */
  function refreshTodo() {
    if (!VIEW.root || !VIEW.M) return;
    var old = VIEW.root.querySelector("#cdd-blocked");
    if (!old || !old.parentNode) return;
    var nu = blockedTodo(VIEW.M);
    if (nu) old.parentNode.replaceChild(nu, old);
  }
  function liveRefresh(force) {
    var H = window.CPL_HANDOVER;
    if (!H || typeof H.summary !== "function" || !onData()) return;
    H.summary(!!force).then(refreshTodo, function () {});
  }
  window.addEventListener("cpl-tab-activated", function (e) { if (e && e.detail && e.detail.tab === "commons") liveRefresh(true); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") liveRefresh(true); });
  function blockedTodo(M) {
    var b0 = M.blocked, done = liveDone(), b = b0;
    if (b0 && Array.isArray(b0.colleges) && Array.isArray(b0.courses) && Object.keys(done).length) {
      /* A copy with the live hand-overs off the still-taught lists; the file's own block is never changed. A college
         with none left reads as filed. */
      var gone = 0;
      b = Object.assign({}, b0, { colleges: b0.colleges.map(function (c) {
        if (!c.hunted || c.filed) return c;
        var left = (c.still_taught || []).filter(function (x) { if (done[c.college + "|" + x.course]) { gone++; return false; } return true; });
        return Object.assign({}, c, { still_taught: left, filed: !left.length });
      }) });
      b.still_taught_open = Math.max(0, (b0.still_taught_open || 0) - gone);
      b.open = b.colleges.filter(function (c) { return c.hunted && !c.filed; }).length;
    }
    /* A course a person answered is off the to-do and stays on this page (S693; the second read of pull request 3613 found the
       page saying no college is on the list while 12 answered courses sat in the file). */
    var answered = b && Array.isArray(b.colleges) ? b.colleges.filter(function (c) { return (c.answered || []).length; }) : [];
    if (!b || !Array.isArray(b.colleges) || (!b.open && !answered.length)) return null;
    /* Sam, 2026-11-20 (his work order): blocked outlines are a priority only for the courses still taught, and those
       are named here. Once the hunt file lists its courses, a college is on the to-do only while it has one. */
    var listed = Array.isArray(b.courses);
    var open = b.colleges.filter(function (c) { return !c.filed && (!listed || c.hunted); });
    var aside = listed ? b.colleges.filter(function (c) { return !c.hunted && !(c.answered || []).length; }) : [];
    var sec = el("section", { cls: "cdd-psec cdd-todo", id: "cdd-blocked", "aria-labelledby": "cdd-blocked-h", "data-todo": "blocked-catalogs" });
    sec.appendChild(el("h3", { id: "cdd-blocked-h", cls: "cdd-h3", text: (b.open ? "To do: " : "") + (b.title || "The November 20 outline hand-hunt (closed)") }));
    if (!b.open) {
      sec.appendChild(el("p", { cls: "cdd-src", "data-todo-none": "", text: "No still-taught course waits on an outline from a person." }));
    } else if (listed) {
      sec.appendChild(el("p", { cls: "cdd-src", text: fmt(b.still_taught_open) + (b.still_taught_open === 1 ? " course still taught at " : " courses still taught at ")
        + fmt(open.length) + (open.length === 1 ? " college needs its course outline. " : " colleges need their course outline. ")
        + "The outline reader cannot reach these colleges' outlines, so a person fetches each one. Blocked outlines for courses no longer taught are set aside." }));
      sec.appendChild(el("p", { cls: "cdd-src cdd-todo-send", text: "Send the PDF to COBI in your Grok Bot chat." }));
    } else {
      sec.appendChild(el("p", { cls: "cdd-src", text: fmt(open.length) + " of " + fmt(b.colleges.length) + " colleges still to find, " + fmt(b.local_courses_open)
        + " local courses in all; " + (b.still_taught_total != null ? fmt(b.still_taught_total) + " of them are still taught, and only those are hunted. " : "")
        + "Send the PDF to COBI in your Grok Bot chat." }));
    }
    if (b.open) sec.appendChild(teamFiles("Where a session files it", b.file_in || "kb/hand_filed_catalogs/outlines"));
    var ul = el("ul", { cls: "cdd-todo-list" });
    open.forEach(function (c) {
      /* Sam, 2026-11-20: an outline or catalog address here is a link that opens in a new tab. It is his exception to
         this page's rule that a link opens in the side panel (d-data-collection-links-open-in-panel-s649); the link's
         words are the address itself, so it says where it goes. */
      var kids = [el("strong", { text: c.college }), ". Its catalog, in a new tab: ",
        /^https?:\/\//i.test(c.catalog_url || "") ? el("a", { cls: "cdd-todo-out", href: c.catalog_url, target: "_blank", rel: "noopener", text: c.catalog_url }) : "TBA"];
      if (listed) kids.push(el("ul", { cls: "cdd-todo-courses" }, (c.still_taught || []).map(function (x) {
        return el("li", { "data-todo-course": x.control_number || null }, [x.course + ", " + x.title]);
      })));
      else kids.push(" " + fmt(c.local_courses) + " local courses, " + (c.reason || "the site blocks automated reading") + ".");
      /* Hand it over in place (Sam, 2026-11-20): each college on the to-do opens its own panel at the place to act. */
      var hw = handoverWord(M, c.college, "Hand over its outlines");
      if (hw) kids.push(el("p", { cls: "cdd-of cdd-dsword" }, [hw]));
      ul.appendChild(el("li", { "data-todo-college": c.slug }, kids));
    });
    if (open.length) sec.appendChild(ul);
    if (answered.length) {
      var nAns = answered.reduce(function (n, c) { return n + c.answered.length; }, 0);
      sec.appendChild(el("p", { cls: "cdd-src", "data-todo-answered-h": "", text: "Answered by a person, and off the to-do: " + fmt(nAns) + (nAns === 1 ? " course at " : " courses at ")
        + fmt(answered.length) + (answered.length === 1 ? " college. " : " colleges. ") + "Each course's outcomes are still missing until its outline is in hand." }));
      sec.appendChild(el("ul", { cls: "cdd-todo-list", "data-todo-answered": "" }, answered.map(function (c) {
        var kids = [el("strong", { text: c.college }), ".", el("ul", { cls: "cdd-todo-courses" }, c.answered.map(function (x) {
          return el("li", { "data-todo-course": x.control_number || null }, [x.course + ", " + x.title + ": " + (x.what || "answered")
            + (x.on ? " (" + dayWords(x.on) + ")" : "") + "."]);   /* x.by is never rendered: no person is named */
        }))];
        var hw = handoverWord(M, c.college, "Hand over more for it");
        if (hw) kids.push(el("p", { cls: "cdd-of cdd-dsword" }, [hw]));
        return el("li", { "data-todo-college": c.slug }, kids);
      })));
    }
    /* Sam, 2026-12-02 (it supersedes the Nov 20 "not a priority" half): nothing blocked is set aside. A college off the
       to-do whose outlines are not filed is a ranked row on the Collect hunt list (kb/_blocked_catalogs.py hunt_rows()),
       below the catalog and program hunts. */
    if (aside.length) sec.appendChild(el("p", { cls: "cdd-src", "data-todo-aside": "", text: "No still-taught course waits at "
      + aside.map(function (c) { return c.college; }).join(aside.length === 2 ? " or " : ", ") + "." }));
    var onHunt = b.colleges.filter(function (c) { return c.hunt_row != null ? c.hunt_row : !c.filed && listed && !c.hunted; });
    if (onHunt.length) sec.appendChild(el("p", { cls: "cdd-src", "data-todo-hunts": "" }, [(onHunt.length === 1 ? "This college's" : "These colleges'")
      + " blocked outlines are rows on the Collect hunt list, ranked below the catalog and program hunts, with an owner and a recheck date: "
      + onHunt.map(function (c) { return c.college; }).join(", ") + ". ", el("a", { href: "#collect/hunts", text: "Sources COBI cannot read" }), "."]));
    if (!listed) sec.appendChild(el("p", { cls: "cdd-src", text: "The course-by-course list, still-taught courses first: TBA until the hunt list is filed with the courses." }));
    return sec;
  }

  function section(h, kids) { return el("section", { cls: "cdd-psec" }, [el("h3", { text: h })].concat(kids)); }
  /* ── COR still needed (Sam, 2026-11-29, S755) ── kb/_cor_still_needed.py computes the groups and their colleges from
     kb/cor_routes.json (who chose each curated route, and when) and the committed facts; the page only draws them.
     Every college sits in exactly one group. The November 20 hand-hunt follows, closed. */
  function corView(M) {
    var C = M.cor, sec = el("section", { cls: "cdd-view cdd-cor", id: "cdd-cor", "aria-labelledby": "cdd-h" });
    if (!C) { sec.appendChild(tba("The COR groups are not in the committed file yet.")); return sec; }
    var H = C.headline || {};
    sec.appendChild(el("p", { cls: "cdd-sortline", id: "cdd-cor-sum", text: "SLOs are on file for " + fmt(H.slo_on_active) + " and objectives for " + fmt(H.obj_on_active) + " of the " + fmt(H.active) + " courses on programs active in COCI, "
      + liveWords(M) + ". Course SLOs are on file at " + fmt(H.slo_colleges) + " of " + fmt(H.colleges) + " colleges, and objectives at " + fmt(H.obj_colleges) + ". "
      + "Each row counts the courses on the college's programs active in COCI, from the same database count. Hand over a COR file or link on a college's row." }));
    var nav = el("ul", { cls: "cdd-cor-nav", "aria-label": "The groups" });
    C.groups.forEach(function (g) {
      if (!g.count) return;
      var a = el("a", { href: "#cdd-cor-" + g.id, "data-cor-jump": g.id, text: g.title + " (" + fmt(g.count) + ")" });
      a.addEventListener("click", function (e) {
        var t = VIEW.root && VIEW.root.querySelector("#cdd-cor-h-" + g.id);
        e.preventDefault();   // the page's own address stays #collect/outlines-blocked
        if (t) { if (t.scrollIntoView) t.scrollIntoView(); if (t.focus) t.focus(); }
      });
      nav.appendChild(el("li", null, [a]));
    });
    sec.appendChild(nav);
    C.groups.forEach(function (g) {
      if (!g.count) return;
      var gs = el("section", { cls: "cdd-psec cdd-cor-g", id: "cdd-cor-" + g.id, "data-cor-group": g.id, "aria-labelledby": "cdd-cor-h-" + g.id });
      gs.appendChild(el("h3", { id: "cdd-cor-h-" + g.id, cls: "cdd-h3", tabindex: "-1", text: g.title }));
      gs.appendChild(el("p", { cls: "cdd-src", "data-cor-figures": g.id, text: plural(g.count, "college", "colleges") + ", " + plural(g.courses, "course", "courses") + " in programs active in COCI." }));
      gs.appendChild(el("p", { cls: "cdd-src", "data-cor-next": g.id }, [el("strong", { text: "Next step: " }), g.next || "TBA"]));
      var body = el("tbody", null, g.colleges.map(function (r) {
        var c = byId(M, r.id), w = c ? el("button", { type: "button", cls: "cmn-word cdd-name", "data-cor-college": r.slug || String(r.id), text: r.college }) : el("span", { text: r.college });
        if (c) w.addEventListener("click", function () { openPanel(c.id, null); });
        var what = [r.figures || "", r.note || "", r.route ? "Route: " + r.route + (r.confidence != null ? " (confidence " + r.confidence + " of 100)." : ".") : ""].filter(Boolean).join(" ");
        var hw = c ? handoverWord(M, r.college, "Hand over a COR") : null;
        return el("tr", { "data-cor-row": r.college }, [
          el("th", { scope: "row", "data-label": "College" }, [w, r.system ? el("span", { cls: "cdd-dist", text: r.system }) : null]),
          el("td", { "data-label": "Courses on programs active in COCI", cls: "cdd-num", text: r.courses == null ? "TBA" : fmt(r.courses) }),
          el("td", { "data-label": "Courses with SLOs", cls: "cdd-num", text: fmt(r.slo) }),
          el("td", { "data-label": "Courses with objectives", cls: "cdd-num", text: fmt(r.obj) }),
          el("td", { "data-label": "What is known", cls: "cdd-of" }, [what, r.url && isHttp(r.url) ? el("span", { cls: "cdd-dist", text: r.url }) : null,
            hw ? el("span", { cls: "cdd-dsword" }, [hw]) : null])]);
      }));
      var table = el("table", { cls: "cdd-table cdd-cor-table" }, [
        el("caption", { cls: "cdd-sr", text: g.title + ": each college, its courses on programs active in COCI, its courses with SLOs and with objectives, and what is known" }),
        el("colgroup", null, [el("col", { cls: "cdd-c-cc" }), el("col", { cls: "cdd-c-cn" }), el("col", { cls: "cdd-c-cn" }), el("col", { cls: "cdd-c-cn" }), el("col", { cls: "cdd-c-cw" })]),
        el("thead", null, [el("tr", null, ["College", "Courses on programs active in COCI", "Courses with SLOs", "Courses with objectives", "What is known"].map(function (h) { return el("th", { scope: "col", text: h }); }))]), body]);
      gs.appendChild(el("div", { cls: "cdd-wrap", role: "region", "aria-label": g.title, tabindex: "0" }, [table]));
      sec.appendChild(gs);
    });
    var props = C.proposed_registry || [];
    if (props.length) sec.appendChild(teamFiles("Registry values proposed", fmt(props.length) + " COR links or routes wait to be written to the source registry with a receipt: "
      + props.map(function (r) { return r.college + " (" + (r.cor_url || r.cor_route || "") + ")"; }).join("; ") + ". The curated groups live in kb/cor_routes.json."));
    /* The November 20 hand-hunt, closed (Sam, 2026-11-29): one line, collapsed, still reachable. */
    var todo = blockedTodo(M);
    sec.appendChild(el("details", { cls: "cdd-closed", "data-closed-note": "hand-hunt" }, [
      el("summary", { text: "The November 20 outline hand-hunt: closed" }),
      el("p", { cls: "cdd-src", text: "Closed on November 29, 2026: the COR routes above replace it." })].concat(todo ? [todo] : [])));
    return sec;
  }

  /* The panel's further cards, each module its own file (#3310: How it's collected, Program pathway maps, Data
     sources in commons_data_cards.js). A module loads the first time a panel draws, then the panel draws again; it
     gets this module's helpers, so the look, the dates and the words stay one. Add a module with one row here. */
  var CARD_MODULES = [["commons_data_cards.js", "CPL_COMMONS_DATA_CARDS"]];
  function moreCards(M, c) {
    var H = { el: el, section: section, dl: dl, when: when, day: day, fmt: fmt, liveOf: liveOf, liveRead: liveRead, liveWords: liveWords,
      platformWord: platformWord, paneWord: paneWord, mapState: mapState, slugOf: slugOf };
    return [].concat.apply([], CARD_MODULES.map(function (m) {
      var mod = window[m[1]];
      /* A card module that throws says so, quietly, on the panel and in the console (COBIx's review of #3316): a
         broken card never reads as a college with nothing to show. */
      if (mod && mod.sections) {
        try { return mod.sections(M, c, H) || []; }
        catch (e) {
          try { if (window.console && console.warn) console.warn("College Data Collection: " + m[0] + " could not draw its cards for " + c.name, e); } catch (w) { /* no console */ }
          return [el("p", { cls: "cdd-of", "data-card-error": m[0], text: "This card could not be shown." })];
        }
      }
      if (window.CPL_TABS && window.CPL_TABS.loadScript && !moreCards[m[0]]) {
        moreCards[m[0]] = true;
        window.CPL_TABS.loadScript(m[0], m[1], function () { if (window[m[1]] && S.panel != null && VIEW.panel && !S.pane) drawPanel(); });
      }
      return [];
    }));
  }
  function panelBody(M, c, now) {
    var sp = c.spot_check, out = [];
    var ov = overallOf(M, c);
    /* Confidence first, then completeness, as in the opened row (Sam, Nov 13, #3229). */
    out.push(section("Confidence", c.confidence ? [el("p", { cls: "cdd-state", text: cap(c.confidence.level) }), el("p", { cls: "cdd-of", text: c.confidence.why })]
      : [tba("Not collected yet: confidence starts with the first collection.")]));
    out.push(section("Overall", ov ? overallBits(M, ov, true, c)
      : [tba(liveRead(M) ? "The database count holds no counts for this college." : liveReason(M) + (tbaOf(M, "overall") ? " " + tbaOf(M, "overall") : ""))]));
    GROUPS.forEach(function (g) {
      var ds = datasets(M, c).filter(function (d) { return d.group === g; });
      out.push(section(g, ds.map(function (d) {
        var kids = [el("h4", { text: d.label })];
        if (d.den != null) kids.push(bar(d));
        if (d.state) kids.push(el("p", { cls: "cdd-state", text: d.state }));
        if (d.state && d.note) kids.push(el("p", { cls: "cdd-of", text: d.note }));
        if (d.den == null && d.tba) kids.push(tba(d.tba));
        if (d.lines && d.lines.length) kids.push(dl(d.lines));
        if (d.causes && d.causes.length) kids.push(causeTable(d, c, true));
        if (d.fails) kids.push(d.fails);
        (d.later || []).forEach(function (x) { kids.push(el("p", { cls: "cdd-tbaline" }, [el("strong", { text: x[0] + ": " + x[1] + ". " }), x[2]])); });
        /* The committed lines' stamp sits under them, before the live block and its own stamp. */
        if (!d.parts && (d.stamp || (d.held && d.liveStamp === undefined))) kids.push(stampLine(d.stamp, now));
        kids = kids.concat(liveBits(d, now));
        if (d.parts) kids = kids.concat(parts(d, now, c));
        if (d.word) kids.push(el("p", { cls: "cdd-of cdd-dsword" }, [paneWord(d.word[0], d.word[1], c.id)]));
        /* Hand it over in place (Sam, 2026-11-20): the place to act sits with the outlines it serves. */
        if (d.key === "slo") kids.push(el("p", { cls: "cdd-of cdd-dsword", "data-handover-word": "" }, [paneWord("Hand over this college's course outlines, a link or an API", { k: "handover", a: "" }, c.id)]));
        if (d.src && d.held) kids.push(el("p", { cls: "cdd-src", text: "Source: " + d.src }));
        return el("div", { cls: "cdd-pds", "data-ds": d.key }, kids);
      })));
    });
    out = out.concat(moreCards(M, c));
    /* Dates: when the collection was read, spot-checked and scouted. Whether a person confirmed a record is never a
       headline (Sam, Nov 13, #3229: "downfocus on whether something has been reviewed"): the load time and the
       person-confirmed count sit in one quiet team-internal line under the dates. */
    var dates = [["Last read", c.read_at ? when(c.read_at) + (c.read_kind === "capture_preview" ? " (on a pull request branch)" : "") : "Not yet"],
      ["Last spot-checked", sp && sp.checked_at ? when(sp.checked_at) : "Not yet"],
      ["Last scouted", c.scout && c.scout.checked_at ? when(c.scout.checked_at) : "Not yet"]];
    out.push(section("Dates", [dl(dates), el("p", { cls: "cdd-src", "data-team": "dates", text: "For the team: last loaded, TBA. " + tbaOf(M, "loaded") })]));
    var G = gaps(M, c);
    out.push(section("Known gaps and barriers", [G.length ? el("ul", { cls: "cdd-gaps" }, G.map(function (g) { return el("li", { text: g }); }))
      : el("p", { cls: "cdd-of", text: c.harvested ? "None recorded in the committed files." : "Not collected yet." })]));
    /* The asks are the MAP team's and COBIx's work, never the college's (Sam, Nov 13, #3229: "steer away from anything
       that could be construed as an expectation to do double work"). */
    var A = asks(M, c);
    out.push(section("Team asks", [el("p", { cls: "cdd-src", "data-team": "asks", text: "Work for the MAP team and COBI. Nothing here asks the college to do anything." }),
      A.length ? el("ul", { cls: "cdd-gaps" }, A.map(function (a) {
        return el("li", null, [el("span", { cls: "cdd-ask", text: a.text }), el("span", { cls: "cdd-of", text: a.detail + (a.owner ? ". Owner: " + a.owner : ". Owner: TBA") })]);
      })) : el("p", { cls: "cdd-of", text: "None on file." }), tbaOf(M, "owners") ? el("p", { cls: "cdd-src", text: tbaOf(M, "owners") }) : null]));
    if (c.cost_usd != null) {
      var cp = costPer(c);
      out.push(section("Cost and run", [dl([["Cost of the last read", "$" + Number(c.cost_usd).toFixed(2)], cp == null ? null : ["Per passing program at read time", "$" + cp.toFixed(3)],
        c.run ? ["Actions run of the paid read", String(c.run)] : null,
        c.read_seconds != null ? ["Page-finding time (the capture, before the paid read)", minutes(c.read_seconds)] : null].filter(Boolean))]));
    }
    /* Each source opens in this panel (S649); the capture's folder is what the capture holds, never a GitHub page. */
    var src = sourceWords(c).concat(SOURCE_KEYS.filter(function (k) { return sourceOf(M, c, k); }).map(function (k) { return paneWord(sourceOf(M, c, k).word, { k: "source", a: k }, c.id); }));
    if (sp && sp.settled_later) src.push(el("span", { text: "A later settlement beside the spot-check receipt" }));
    out = out.concat(extCall("panel", [M, c, extHost()]));
    out.push(section("Sources", [el("ul", { cls: "cdd-srcs" }, src.map(function (s) { return el("li", null, [s]); }))]));
    return out;
  }
  /* The panel is a non-modal dialog (Sam, 2026-11-14, #3310: a click on the main page did nothing until he closed
     the panel). It was aria-modal and set inert on every sibling up to the body (COBIx on PR 3231), so the list, the
     figures and the site's menu took no click while it was open. Now the page stays live beside it: a figure applies
     its filter, a heading sorts, a college's word replaces the panel's contents, and Tab moves on out of the panel.
     Escape still closes it wherever the focus is. Idempotent: removes the document's Escape. */
  function releasePage() {
    document.removeEventListener("keydown", onDocKey, true);
  }
  /* Escape closes the panel wherever the focus is, a click on its plain text included (the focus is then the body). */
  function onDocKey(e) {
    if (e.key !== "Escape" || S.panel == null) return;
    e.preventDefault(); e.stopPropagation(); closePanel();
  }
  /* Leaving the data view by any path (another tab, #commons, #commons/ase, browser Back from an open panel) releases
     the page: commons.js draws another view into the root without telling this module. */
  function onData() { return (EMBED.on && /^#?commons\/bar\/(colleges|more)(\/|$)/.test(String(location.hash || ""))) || /^#?(?:commons\/(?:data|collect)|collect)(\/|$)/.test(String(location.hash || "")); }   /* the old #commons/data too: tabs.js rewrites it, a bare load may not */
  function leave() { if (!onData()) { S.panel = null; S.cause = null; S.pane = null; S.rowsOnly = false; releasePage(); } }
  window.addEventListener("cpl-tab-activated", leave);
  window.addEventListener("hashchange", leave);
  function panelShell() {
    var box = el("aside", { cls: "cdd-panel" + (EMBED.on ? " cdd-panel-beside" : ""), id: "cdd-panel", role: "dialog", "aria-labelledby": "cdd-panel-h", hidden: "" });
    VIEW.panel = box;
    return box;
  }
  function drawPanel(now) {
    var box = VIEW.panel, M = VIEW.M;
    if (!box || !M) return;
    var c = byId(M, S.panel);
    box.textContent = "";
    if (!c && !S.pane) { box.setAttribute("hidden", ""); releasePage(); embedBeside(); return; }
    box.removeAttribute("hidden");
    document.removeEventListener("keydown", onDocKey, true);
    document.addEventListener("keydown", onDocKey, true);
    box.style.setProperty("--cdd-pw", S.pw + "px");
    var grip = el("div", { cls: "cdd-grip", role: "separator", "aria-orientation": "vertical", "aria-label": "Panel width", tabindex: "0",
      "aria-valuemin": String(PW.min), "aria-valuemax": String(PW.max), "aria-valuenow": String(S.pw), "aria-valuetext": S.pw + " pixels wide" });
    wireGrip(grip, box);
    var close = el("button", { type: "button", cls: "cmn-word", id: "cdd-panel-close", text: "Close" });
    close.addEventListener("click", function () { closePanel(); });
    var pv = S.pane ? paneView(M, c, S.pane) : null;
    var head = el("div", { cls: "cdd-panel-top" }, [el("div", null, [el("h2", { id: "cdd-panel-h", tabindex: "-1", text: pv ? pv.title : c.name }),
      el("p", { cls: "cdd-of", text: pv ? (c ? c.name : TITLE) : (c.district || "") + (c.kind === "continuing_education" ? "; a continuing-education campus" : "") })]), close]);
    var top = [head];
    if (pv) {
      /* One control to the same place in a new tab, for the bigger view; back to the college where there is one. */
      var acts = [];
      if (c) {
        var back = el("button", { type: "button", cls: "cmn-word", id: "cdd-pane-back", text: "Back to " + c.name });
        back.addEventListener("click", function () { S.pane = null; drawPanel(); setAddress(); var h = VIEW.panel.querySelector("#cdd-panel-h"); if (h && h.focus) h.focus(); });
        acts.push(back);
      }
      var nt = pv.tab || ("#" + address());
      acts.push(el("a", { cls: "cdd-newtab", href: nt, target: "_blank", rel: "noopener noreferrer", "data-newtab": "true", text: "Open in a new tab" }));
      top.push(el("p", { cls: "cdd-paneacts" }, acts));
    }
    /* The top row, Close and the pane's own words with it, stays at the top while the body scrolls (Sam, 2026-11-22,
       r-sidebars-resize-and-frozen-top-sam-2026-11-22: "a rule to apply to all side bars"). */
    var inner = el("div", { cls: "cdd-panel-in" }, [el("div", { cls: "cdd-panel-head", id: "cdd-panel-head" }, top)].concat([el("p", { cls: "cdd-src" }, [pv ? pv.basis || "" : "From the committed files, built " + (day(M.written) || "on a date the file does not give") + ".",
      el("span", { cls: "cdd-gripnote", text: " Drag the edge or use the arrow keys on it to change the width; double-click it to reset." })])])
      .concat(pv ? pv.kids : panelBody(M, c, now || VIEW.now)));
    box.appendChild(grip);
    box.appendChild(inner);
    embedBeside();
  }
  function setWidth(w, box) {
    var room = (window.innerWidth || PW.max) - 24;
    S.pw = Math.round(Math.max(PW.min, Math.min(PW.max, Math.min(room, w))));
    box.style.setProperty("--cdd-pw", S.pw + "px");
    embedBeside();
    var g = box.querySelector(".cdd-grip");
    if (g) { g.setAttribute("aria-valuenow", String(S.pw)); g.setAttribute("aria-valuetext", S.pw + " pixels wide"); }
  }
  function wireGrip(grip, box) {
    grip.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") setWidth(S.pw + PW.step, box);
      else if (e.key === "ArrowRight") setWidth(S.pw - PW.step, box);
      else if (e.key === "Home") setWidth(PW.min, box);
      else if (e.key === "End") setWidth(PW.max, box);
      else if (e.key === "Enter") setWidth(PW.start, box);
      else return;
      e.preventDefault();
    });
    grip.addEventListener("dblclick", function () { setWidth(PW.start, box); });
    grip.addEventListener("pointerdown", function (e) {
      var x0 = e.clientX, w0 = S.pw;
      try { grip.setPointerCapture(e.pointerId); } catch (er) { /* jsdom */ }
      function move(ev) { setWidth(w0 - (ev.clientX - x0), box); }
      function up() { grip.removeEventListener("pointermove", move); grip.removeEventListener("pointerup", up); grip.removeEventListener("pointercancel", up); }
      grip.addEventListener("pointermove", move); grip.addEventListener("pointerup", up); grip.addEventListener("pointercancel", up);
      e.preventDefault();
    });
  }
  function setAddress() {
    if (EMBED.on) { if (EMBED.onAddress) EMBED.onAddress(address()); return; }
    var h = "#" + address();
    try { if (window.history && history.replaceState && location.hash !== h) history.replaceState(null, "", h); } catch (e) { /* the view still draws */ }
    if (VIEW.noted) VIEW.noted(String(location.hash || ""));
  }
  /* A word's pane: the college's panel showing what the word names (or a view's source with no college). */
  function openPane(cid, pane, fromEl) {
    /* A word inside the panel keeps the word that opened the panel as the place the focus returns to on Close. */
    var inside = fromEl && VIEW.panel && VIEW.panel.contains(fromEl) && String(S.panel) === String(cid);
    if (!inside) { VIEW.from = null; VIEW.fromEl = fromEl || null; }
    S.panel = cid; S.pane = pane; S.cause = null;
    var c = VIEW.M ? byId(VIEW.M, cid) : null;
    if (c && (pane.k === "program" || pane.k === "capture")) loadPrograms(c);
    if (c && (pane.k === "slos" || pane.k === "plos")) loadOutcomes(c);
    drawPanel();
    setAddress();
    var h = VIEW.panel && VIEW.panel.querySelector("#cdd-panel-h");
    if (h && h.focus) h.focus();
  }
  function openPanel(id, from, cause) {
    S.panel = id; VIEW.from = from || null; VIEW.fromEl = null; S.cause = cause || null; S.pane = null;
    if (VIEW.M) loadPrograms(byId(VIEW.M, id));
    drawPanel();
    setAddress();
    var h = VIEW.panel && VIEW.panel.querySelector("#cdd-panel-h");
    if (h && h.focus) h.focus();
  }
  function closePanel() {
    var id = S.panel;
    var fromEl = VIEW.fromEl && VIEW.root && VIEW.root.contains(VIEW.fromEl) && !(VIEW.panel && VIEW.panel.contains(VIEW.fromEl)) ? VIEW.fromEl : null;
    S.panel = null; S.cause = null; S.pane = null;
    drawPanel();
    setAddress();
    var vc0 = VIEW.M ? byId(VIEW.M, id) : null;
    var back = fromEl || (VIEW.from && VIEW.root && VIEW.root.querySelector(VIEW.from)) || (VIEW.root && VIEW.root.querySelector('[data-expand="' + id + '"]'))
      || (vc0 && VIEW.root && VIEW.root.querySelector('[data-slos-college="' + slugOf(vc0) + '"]'));
    VIEW.from = null; VIEW.fromEl = null;
    if (back && back.focus) back.focus();
  }

  var VIEW = { root: null, M: null, noted: null, now: null, panel: null, from: null, fromEl: null, drawBody: null };
  function render(root, M, route, now) {
    releasePage();   // a redraw (a new address, a figure, another view) starts with no panel Escape until the panel draws
    VIEW.root = root; VIEW.M = M; VIEW.now = now || VIEW.now || new Date();
    ensureCss();
    var R = parseRoute(route), pcol = bySlug(M, R.college);
    S.view = R.view;
    S.words = R.words && exts().some(function (x) { return x.words && own(x.views || {}, R.view); }) ? R.words : "";
    S.panel = pcol ? pcol.id : null;
    S.cause = pcol && R.cause && causesOf(pcol)[R.cause] ? R.cause : null;
    if (pcol) loadPrograms(pcol);
    /* An address naming a cause the college does not hold opens the college alone, and says so in the address. */
    var fixCause = !!(pcol && R.cause && !S.cause);
    /* A pane from the address: a college's needs its college; a view's own source needs none. */
    S.pane = R.pane && (pcol ? PANE_OK(M, pcol, R.pane) : !R.college && PANE_OK(M, null, R.pane)) ? R.pane : null;
    if (R.pane && !S.pane) fixCause = true;
    if (pcol && S.pane && (S.pane.k === "slos" || S.pane.k === "plos")) loadOutcomes(pcol);
    var rf = own(FILTER_ALIAS, R.filter) ? FILTER_ALIAS[R.filter] : R.filter, f = filterOf(rf) ? rf : "all";
    /* A filter word the page does not know is repaired in the address, never kept. */
    var fixFilter = (!R.view && R.filter && R.filter !== "all" && f === "all") || !!R.junk || R.words !== S.words;
    /* A card sets its own order (card: true) and the order lasts only while its card's list shows: on a filter change
       the default or a card's order gives way to the new card's, or to the default. A heading's order is the person's
       and stays for the visit. */
    if (f !== S.filter) {
      S.filter = f;
      if (!S.sort || S.sort.auto || S.sort.card) S.sort = FILTER_SORT[f] ? { k: FILTER_SORT[f].k, d: FILTER_SORT[f].d, card: true } : null;
    }
    if (!S.sort) S.sort = defaultSort(M);
    S.platform = platformsOf(M).some(function (p) { return p[0] === R.platform; }) ? R.platform : "";
    S.district = districtName(M, R.district) ? R.district : "";
    root.removeAttribute("style");
    root.textContent = "";
    /* Embedded in the CPL Commons bottom bar (Sam, 2026-12-04, 7:30 AM PT): the list, its rows and the side panel, with
       none of this page's own chrome; the bar holds the address. */
    var emb = EMBED.on && root === EMBED.host;
    var wrap = el("div", { cls: "cmn-wrap cdd" + (emb ? " cdd-embed" : "") });
    if (emb) return renderEmbed(root, wrap, M, fixCause || fixFilter);
    wrap.appendChild(el("p", { cls: "cdd-trail" }, [el("a", { href: "#commons", text: "CPL Commons" }), " / ",
      S.view ? el("a", { href: "#collect", text: TITLE }) : el("span", { text: TITLE }), S.view ? " / " : null, S.view ? el("span", { text: VIEWS[S.view] }) : null]));
    wrap.appendChild(el("header", { cls: "cmn-top" }, [
      el("h2", { cls: "cmn-title", id: "cdd-h", text: S.view ? VIEWS[S.view] : TITLE }),
      el("div", { cls: "cmn-rule", "aria-hidden": "true" }),
      el("p", { cls: "cmn-lede", text: S.view === "districts" ? "Each district's colleges together: how many are collected, how complete their collection is and how confident we are in it, from the same figures as the college list."
        : S.view === "slos" ? "The colleges whose course SLOs or objectives the database count holds: how many courses, how many sit on programs active in COCI, and when each was loaded."
        : S.view === "dictionary" ? "Every dataset College Data Collection tracks: who holds it, how we get it today, what would improve it, how far it has come, and the evidence for each claim."
        : S.view === "apis" ? "Each API the datasets would connect through: who holds it, whether a connection is needed, its status and the evidence for that status."
        : S.view === "outlines-blocked" ? "Every college by what its course outline of record (COR) still needs. A COR is a college's approved outline for a course, and it carries the course's student learning outcomes (SLOs) and objectives. Each group names its colleges, their courses on programs active in COCI and the next step."
        : S.view ? exts().map(function (x) { return (x.ledes || {})[S.view]; }).filter(Boolean)[0] || ""
        : "Every college and continuing-education campus: what we have collected for it, how complete it is, how confident we are in it, and what is in the way." })
    ]));
    wrap.appendChild(viewNav());
    /* Collapse all but the college rows (Sam, 2026-11-21, item 10): one word at the top that closes every section
       above and around the list (the band, the figures, the to-do, the notes) and keeps the rows and their filter
       controls. It lasts the visit (S.rowsOnly) and is never stored. */
    if (!S.view) {
      var only = el("button", { type: "button", cls: "cmn-word cdd-rowsonly", id: "cdd-rowsonly", "aria-expanded": S.rowsOnly ? "false" : "true",
        text: S.rowsOnly ? "Expand all" : "Collapse all but the college rows" });
      only.addEventListener("click", function () {
        S.rowsOnly = !S.rowsOnly;
        wrap.classList.toggle("cdd-rows-only", S.rowsOnly);
        only.textContent = S.rowsOnly ? "Expand all" : "Collapse all but the college rows";
        only.setAttribute("aria-expanded", S.rowsOnly ? "false" : "true");
      });
      wrap.appendChild(el("p", { cls: "cdd-rowsonly-line" }, [only]));
      if (S.rowsOnly) wrap.classList.add("cdd-rows-only");
    }
    if (S.view) {
      wrap.appendChild(S.view === "districts" ? districtsView(M) : S.view === "slos" ? slosView(M) : S.view === "dictionary" ? dictionaryView(M) : S.view === "apis" ? apisView(M)
        : S.view === "outlines-blocked" ? corView(M)
        : extCall("view", [S.view, M, extHost()])[0] || tba("This view could not be drawn."));
      var vpage = el("div", { cls: "cmn-page" }, [wrap, panelShell()]);
      root.appendChild(vpage);
      drawPanel(VIEW.now);   // no college on a view: the panel stays hidden and the page live, unless a source is open
      if (S.view === "outlines-blocked") liveRefresh(false);
      if (fixCause || fixFilter) setAddress();
      return vpage;
    }
    /* A module's band at the top of the list (the College Collections ETA, #3360). */
    extCall("top", [M, extHost()]).forEach(function (n) { wrap.appendChild(n); });
    wrap.appendChild(el("p", { cls: "cdd-stamp", id: "cdd-stamp" }, [el("strong", { text: "From the committed files. " }),
      "These figures were gathered " + (day(M.written) || "on a date the file does not give") + "; the Dashboard last updated date in the page header is when the whole site was last published. A program count here is the programs each college's capture listed; the Program Requirements tab counts the programs active in COCI. Dates are Pacific time.",
      el("span", { cls: "cdd-stamp-live", id: "cdd-stamp-live" }, [el("strong", { text: "From the database count. " }), "COBI counts the program and course tables in its database each night. ",
        liveRead(M) ? "The overall bar and every figure marked live come from the " + liveWords(M) + ", kept apart from the committed files' figures." + (keptWords(M) ? " " + keptWords(M) : "")
          : "The overall bar and the live counts read TBA. " + liveReason(M)])]));

    wrap.appendChild(tileGrid(M));

    var hunt = blockedTodo(M);
    if (hunt) wrap.appendChild(hunt);
    wrap.appendChild(listSection(M));
    extCall("statewide", [M, extHost()]).forEach(function (n) { wrap.appendChild(n); });
    wrap.appendChild(notes(M));
    wrap.appendChild(comingNext(M));
    var page = el("div", { cls: "cmn-page" }, [wrap, panelShell()]);   // the panel beside the wrapper, which stays live while it is open (#3310)
    root.appendChild(page);
    drawPanel(VIEW.now);
    liveRefresh(false);   // the to-do takes the live hand-over counts (item 11)
    if (fixCause || fixFilter) setAddress();
    return page;
  }

  /* The college list: its search, its order in words, the platform words, and a row per college that opens in place.
     The page and the CPL Commons bottom bar draw it from this one function. */
  function listSection(M) {
    var list = el("section", { cls: "cdd-list", "aria-labelledby": "cdd-list-h" });
    list.appendChild(el("h3", { id: "cdd-list-h", cls: "cdd-h3", tabindex: "-1", text: "Colleges" }));
    var search = el("input", { type: "search", id: "cdd-q", cls: "cdd-q", autocomplete: "off", value: S.q });
    var shown = el("p", { cls: "cdd-shown", id: "cdd-shown", role: "status" });
    var clear = el("button", { type: "button", cls: "cmn-word", id: "cdd-all", text: "Show all colleges" });
    clear.addEventListener("click", function () { pick("all"); });
    list.appendChild(el("div", { cls: "cdd-tools" }, [el("label", { "for": "cdd-q", cls: "cdd-label", text: "Find a college or district" }), search, shown, S.filter !== "all" || S.platform || S.district ? clear : null]));
    /* The order in words, above the list, announced when it changes (role status). */
    var sortLine = el("p", { cls: "cdd-sortline", id: "cdd-sortline", role: "status" });
    list.appendChild(sortLine);
    var plats = platformControl(M);
    if (plats) list.appendChild(plats);
    var body = el("tbody");
    var head = el("tr");
    var table = el("table", { cls: "cdd-table", id: "cdd-colleges" }, [
      el("caption", { cls: "cdd-sr", text: "Each college: its overall completeness (database count), its courses with SLOs and with objectives (database count), its collected program requirements, programs still to pass, last read, read cost and confidence" }),
      el("colgroup", null, [el("col", { cls: "cdd-c-name" }), el("col", { cls: "cdd-c-ov" }), el("col", { cls: "cdd-c-out" }), el("col", { cls: "cdd-c-pr" }), el("col", { cls: "cdd-c-gap" }), el("col", { cls: "cdd-c-read" }), el("col", { cls: "cdd-c-cost" }), el("col", { cls: "cdd-c-conf" })]),
      el("thead", null, [head]), body
    ]);
    function drawHead() {
      head.textContent = "";
      COLUMNS.forEach(function (col) {
        if (col.nosort) { head.appendChild(el("th", { scope: "col", cls: "cdd-hd", text: col.label })); return; }
        var on = S.sort.k === col.k;
        /* The default order is no click of the person's: a first click on its column starts their own sort, low first. */
        var mine = on && !S.sort.auto && !S.sort.card;
        var b = el("button", { type: "button", cls: "cmn-word cdd-sort", "data-sort": col.k, text: col.label });
        /* The approved header (Sam, 2026-12-16): the column's word, one small arrow on the sorted column drawn by CSS from
           data-d, and the order's words for a screen reader only (the line above the list says them for everyone). */
        if (on) {
          b.appendChild(el("span", { cls: "cdd-sr", text: " (" + (col.k === "name" ? SORT_WORDS[String(S.sort.d)].name : SORT_WORDS[String(S.sort.d)].other) + ")" }));
          b.appendChild(el("span", { cls: "cdd-dir", "aria-hidden": "true", "data-d": S.sort.d === 1 ? "\u25B2" : "\u25BC" }));
        }
        b.addEventListener("click", function () {
          /* Three presses a column (Sam, 2026-12-16): its first direction, the other, then the order the list opened in
             (its card's order, or the default). */
          if (!mine) S.sort = { k: col.k, d: col.d0 };
          else if (S.sort.d === col.d0) S.sort = { k: col.k, d: -col.d0 };
          else S.sort = FILTER_SORT[S.filter] ? { k: FILTER_SORT[S.filter].k, d: FILTER_SORT[S.filter].d, card: true } : defaultSort(M);
          drawHead(); drawBody();
          /* The header row is drawn again: the focus returns to the same column's new word, never to the body. */
          var again = head.querySelector('button.cdd-sort[data-sort="' + col.k + '"]');
          if (again && again.focus) again.focus();
        });
        head.appendChild(el("th", { scope: "col", cls: "cdd-hd", "aria-sort": on ? (S.sort.d === 1 ? "ascending" : "descending") : "none" }, [b]));
      });
    }
    function drawBody() {
      body.textContent = "";
      var base = listFor(M, S.filter).filter(function (c) { return (!S.platform || c.platform === S.platform) && (!S.district || (c.district && districtSlug(c.district) === S.district)); }),
        L = sorted(M, searched(base));
      L.forEach(function (c) {
        body.appendChild(row(M, c, VIEW.now));
        if (String(S.open) === String(c.id)) body.appendChild(detail(M, c, VIEW.now));
      });
      if (!L.length) body.appendChild(el("tr", null, [el("td", { colspan: String(COLUMNS.length), text: "No college matches." })]));
      shown.textContent = "Showing " + fmt(L.length) + " of " + fmt(M.colleges.length) + (S.filter !== "all" ? ": " + filterOf(S.filter).word : "")
        + (S.platform ? (S.filter !== "all" ? "; " : ": ") + "catalog platform " + platformWord(S.platform) : "")
        + (S.district ? (S.filter !== "all" || S.platform ? "; " : ": ") + districtName(M, S.district) : "");
      /* Set only when the words change, so typing in the search never re-announces the order. */
      var sw = sortWords(M);
      if (sortLine.textContent !== sw) sortLine.textContent = sw;
    }
    search.addEventListener("input", function () { S.q = search.value || ""; drawBody(); });
    VIEW.drawBody = drawBody;
    drawHead(); drawBody();
    list.appendChild(el("div", { cls: "cdd-wrap", role: "region", "aria-label": "Colleges", tabindex: "0" }, [table]));
    return list;
  }
  /* The statewide figures, each the button that opens what it counts. keep, when given, is the test a figure passes to
     be drawn (the CPL Commons bottom bar draws only the ones no Commons card carries). */
  function tileGrid(M, keep) {
    var grid = el("div", { cls: "cdd-tiles", role: "group", "aria-label": "Statewide figures" });
    tiles(M).filter(Boolean).concat(extCall("tiles", [M, extHost()])).filter(function (t) { return !keep || keep(t); }).forEach(function (t) {
      var kids = [el("span", { cls: "cdd-v" + (t.v === "TBA" ? " cdd-tba" : ""), text: t.v }), el("span", { cls: "cdd-l", text: t.l }),
        t.conf ? el("span", { cls: "cdd-conf", text: t.conf }) : null, t.d ? el("span", { cls: "cdd-d", text: t.d }) : null];
      if (t.parts) {
        /* One card, several counts: each count is the word that opens the colleges it counts (a button may not hold
           another, so the card is a group of them). */
        var line = el("span", { cls: "cdd-v cdd-vparts" });
        t.parts.forEach(function (p, i) {
          if (i) line.appendChild(document.createTextNode(", "));
          /* A zero count is plain text: a word that opened it would empty the list. */
          if (!p[1]) { line.appendChild(el("span", { cls: "cdd-partz", "data-zero": p[0], text: "0 " + (p[2] || p[0]) })); return; }
          var pb = el("button", { type: "button", cls: "cmn-word cdd-partw", "data-filter": p[0], "aria-pressed": S.filter === p[0] ? "true" : "false",
            text: fmt(p[1]) + " " + (p[2] || p[0]) });
          pb.addEventListener("click", function () { pick(p[0]); });
          line.appendChild(pb);
        });
        grid.appendChild(el("div", { cls: "cdd-tile cdd-split", role: "group", "aria-label": t.l, "data-tile": t.l }, [line].concat(kids.slice(1))));
      } else if (t.open) {
        /* A figure summed over many colleges stays plain; the underlined word in it opens the colleges that hold it. */
        var ow = el("button", { type: "button", cls: "cmn-word cdd-openw", "data-filter": t.open.f, "aria-pressed": S.filter === t.open.f ? "true" : "false", text: t.open.word });
        ow.addEventListener("click", function () { pick(t.open.f); });
        grid.appendChild(el("div", { cls: "cdd-tile", "data-tile": t.l }, kids.concat([el("span", { cls: "cdd-d" }, [ow])])));
      } else if (t.f && !listFor(M, t.f).length) {
        /* A card whose count is zero would open an empty list: it draws plain (review of #3257). */
        grid.appendChild(el("div", { cls: "cdd-tile", "data-tile": t.l, "data-zero": t.f }, kids));
      } else if (t.f) {
        var b = el("button", { type: "button", cls: "cdd-tile cdd-open", "data-filter": t.f, "aria-pressed": S.filter === t.f ? "true" : "false" }, kids);
        b.addEventListener("click", function () { pick(t.f); });
        grid.appendChild(b);
      } else if (t.pane) {
        /* A card whose figure is a module's: it opens that module's pane in the side panel (#3360). */
        var tp = el("button", { type: "button", cls: "cdd-tile cdd-open", "data-pane-tile": t.pane.k }, kids);
        tp.addEventListener("click", function () { openPane(null, t.pane, tp); });
        grid.appendChild(tp);
      } else if (t.view) {
        var v = el("button", { type: "button", cls: "cdd-tile cdd-open", "data-view": t.view }, kids);
        v.addEventListener("click", function () { go(t.view); });
        grid.appendChild(v);
      } else grid.appendChild(el("div", { cls: "cdd-tile", "data-tile": t.l }, kids));
    });
    return grid;
  }
  /* ── College Data Collection inside the CPL Commons bottom bar (Sam, 2026-12-04, 7:30 AM PT, verbatim: "Fold the
     College Data Collection page's best metric cards into the CPL Commons cards wherever they fit a card's mission.
     Show its college list rows in the Commons bottom bar, and keep its ETA widgets but start them collapsed when the
     bar opens. Collect stays a column beside Curate and Connect, and any click that opens a new view opens it in a
     side or bottom bar on the page.") ──
     embed(host, o) draws the college list (the same listSection, rows that open in place, the same side panel) or one
     of this page's views into host, a tab of the bar. The bar owns the address: every move reports
     commons/bar/colleges[/<filter>][/college/<slug>] or commons/bar/more/<view>[/college/<slug>] through o.onAddress,
     and the side panel opens beside the view through o.beside(width), never over it. The ETA widgets sit in a
     disclosure that starts collapsed on every open of the bar (o.fresh). Nothing is stored (Sam, 2026-10-21). */
  var EMBED = { on: false, host: null, onAddress: null, beside: null, keep: null, eta: false };
  function embed(host, o) {
    o = o || {};
    if (!host) return Promise.resolve(null);
    if (EMBED.on && EMBED.host !== host && VIEW.panel && VIEW.panel.parentNode) VIEW.panel.parentNode.removeChild(VIEW.panel);
    EMBED.on = true; EMBED.host = host; EMBED.onAddress = o.onAddress || null; EMBED.beside = o.beside || null; EMBED.keep = o.keep || null; EMBED.navOnly = !!o.navOnly;
    if (o.fresh) {
      EMBED.eta = false;
      S.q = ""; S.filter = ""; S.view = ""; S.platform = ""; S.district = ""; S.sort = null; S.open = null; S.panel = null; S.cause = null; S.pane = null; S.pw = PW.start;
    }
    var route = String(o.route || "").replace(/^\/+|\/+$/g, "") + (o.college ? (o.route ? "/" : "") + "college/" + o.college : "");
    if (VIEW.M && cache) { render(host, VIEW.M, route, new Date()); return Promise.resolve(VIEW.M); }
    host.textContent = "Reading the " + TITLE + " list…";
    cache = cache || (o.data ? loadExts().then(function () { return model(o.data); }) : load());
    return cache.then(function (M) {
      if (!EMBED.on || EMBED.host !== host) return null;
      render(host, M, route, new Date());
      return M;
    }, function (e) {
      cache = null;
      host.textContent = "The " + TITLE + " list could not be read (" + (e && e.message ? e.message : e) + "). Reload the tab to try again.";
      return null;
    });
  }
  /* The bar closed or moved to a tab with no list: the side panel leaves with it and the view takes its width back. */
  function unembed() {
    if (!EMBED.on) return false;
    S.panel = null; S.cause = null; S.pane = null; S.open = null;
    if (VIEW.panel && VIEW.panel.parentNode) VIEW.panel.parentNode.removeChild(VIEW.panel);
    VIEW.panel = null; VIEW.root = null;
    releasePage();
    var b = EMBED.beside;
    EMBED.on = false; EMBED.host = null; EMBED.onAddress = null; EMBED.beside = null; EMBED.keep = null;
    if (b) b(0);
    return true;
  }
  function embedAddress() {
    var c = VIEW.M ? byId(VIEW.M, S.panel) : null;
    var head = "commons/bar/" + (S.view ? "more/" + S.view : "colleges" + listRoute(S.filter, S.platform, S.district));
    if (!c) return head + (S.pane ? paneRoute(S.pane) : "") + S.words;
    return head + "/college/" + slugOf(c) + (S.pane ? paneRoute(S.pane) : S.cause && causesOf(c)[S.cause] ? "/cause/" + S.cause : "");
  }
  /* The side panel beside the view: the host gives up the panel's width while it is open (o.beside). */
  function embedBeside() {
    if (!EMBED.on || !EMBED.beside) return;
    var open = !!(VIEW.panel && !VIEW.panel.hasAttribute("hidden"));
    EMBED.beside(open ? S.pw : 0);
  }
  function renderEmbed(root, wrap, M, fix) {
    /* The More tab with no view named: this page's views as words, each opening in the tab. */
    if (EMBED.navOnly && !S.view && S.panel == null) wrap.appendChild(viewNav());
    else if (S.view) {
      wrap.appendChild(viewNav());
      wrap.appendChild(S.view === "districts" ? districtsView(M) : S.view === "slos" ? slosView(M) : S.view === "dictionary" ? dictionaryView(M) : S.view === "apis" ? apisView(M)
        : S.view === "outlines-blocked" ? corView(M)
        : extCall("view", [S.view, M, extHost()])[0] || tba("This view could not be drawn."));
    } else {
      /* The ETA widgets, kept and collapsed each time the bar opens: one word opens them. */
      var etaKids = extCall("top", [M, extHost()]);
      if (etaKids.length) {
        var etaBox = el("div", { cls: "cdd-eta-fold", id: "cdd-eta-fold", hidden: EMBED.eta ? null : "" }, etaKids);
        var etaWord = el("button", { type: "button", cls: "cmn-word cdd-eta-toggle", id: "cdd-eta-toggle", "aria-controls": "cdd-eta-fold",
          "aria-expanded": EMBED.eta ? "true" : "false", text: EMBED.eta ? "Hide the Collection ETA" : "Show the Collection ETA" });
        etaWord.addEventListener("click", function () {
          EMBED.eta = !EMBED.eta;
          if (EMBED.eta) etaBox.removeAttribute("hidden"); else etaBox.setAttribute("hidden", "");
          etaWord.setAttribute("aria-expanded", EMBED.eta ? "true" : "false");
          etaWord.textContent = EMBED.eta ? "Hide the Collection ETA" : "Show the Collection ETA";
        });
        wrap.appendChild(el("div", { cls: "cdd-eta-disclosure" }, [etaWord, etaBox]));
      }
      if (EMBED.keep) wrap.appendChild(tileGrid(M, EMBED.keep));
      wrap.appendChild(listSection(M));
    }
    root.appendChild(wrap);
    root.appendChild(panelShell());
    drawPanel(VIEW.now);
    if (fix) setAddress();
    return root;
  }

  /* The three views of the dashboard, as words: the list, the dictionary, the checklist. */
  function viewNav() {
    var items = [["", "The college list"], ["districts", VIEWS.districts], ["slos", VIEWS.slos], ["dictionary", VIEWS.dictionary], ["apis", VIEWS.apis]]
      .concat(exts().reduce(function (a, x) { return a.concat(Object.keys(x.views || {}).filter(function (k) { return !(x.unlisted || {})[k] || S.view === k; }).map(function (k) { return [k, VIEWS[k] || x.views[k]]; })); }, []));
    return el("nav", { cls: "cdd-views", "aria-label": "College Data Collection views" }, items.map(function (it) {
      var on = (S.view || "") === it[0];
      var a = el("a", { href: EMBED.on ? "#commons/bar/" + (it[0] ? "more/" + it[0] : "colleges") : "#collect" + (it[0] ? "/" + it[0] : ""), cls: "cdd-viewword", "data-goto": it[0] || "list", "aria-current": on ? "page" : null, text: it[1] });
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;   // a new window opens the address itself
        e.preventDefault(); go(it[0]);
      });
      return a;
    }));
  }
  /* The list's catalog platform filter: each platform the captures read, as a word with its count; it lives only in
     the address and the visit. */
  function platformControl(M) {
    /* Each word's figure counts within the active filter, the list it opens; the chosen word stays even at zero. */
    var P = platformsOf(M, S.filter);
    if (S.platform && !P.some(function (p) { return p[0] === S.platform; })) P.push([S.platform, 0]);
    if (!P.length) return null;
    var kids = [el("span", { cls: "cdd-label", id: "cdd-plat-l", text: "Catalog platform" })];
    [["", "Any", null]].concat(P.map(function (p) { return [p[0], platformWord(p[0]), p[1]]; })).forEach(function (p) {
      var b = el("button", { type: "button", cls: "cmn-word cdd-plat", "data-platform": p[0] || "any", "aria-pressed": S.platform === p[0] ? "true" : "false",
        text: p[1] + (p[2] != null ? " (" + fmt(p[2]) + ")" : "") });
      b.addEventListener("click", function () { choosePlatform(p[0]); });
      kids.push(b);
    });
    return el("div", { cls: "cdd-plats", role: "group", "aria-labelledby": "cdd-plat-l" }, kids);
  }
  function choosePlatform(key) {
    if (!VIEW.root || !VIEW.M) return;
    var y = window.scrollY;
    render(VIEW.root, VIEW.M, listRoute(S.filter, key, S.district).replace(/^\//, ""));
    setAddress();
    try { if (window.scrollTo && y) window.scrollTo(0, y); } catch (e) { /* jsdom */ }
    var b = VIEW.root.querySelector('.cdd-plat[data-platform="' + (key || "any") + '"]');
    if (b && b.focus) b.focus();
  }
  /* Another view of the dashboard: drawn at once, its address replacing the last; the panel never follows. */
  function go(view) {
    if (!VIEW.root || !VIEW.M) return;
    render(VIEW.root, VIEW.M, view || "");
    setAddress();
    try { if (window.scrollTo && window.scrollY) window.scrollTo(0, 0); } catch (e) { /* jsdom */ }
    var h = VIEW.root.querySelector("#cdd-h");
    if (h) { h.setAttribute("tabindex", "-1"); if (h.focus) h.focus(); }
  }

  /* Text from the dictionary doc, drawn as text: a `code span` becomes <code>, a *mark* loses its asterisks. Nothing
     from the file is ever parsed as HTML. */
  function docText(tag, s, cls) {
    var e = el(tag, cls ? { cls: cls } : null);
    String(s == null ? "" : s).split("`").forEach(function (part, i) {
      if (!part) return;
      e.appendChild(i % 2 ? el("code", { text: part }) : document.createTextNode(part.replace(/\*([^*]+)\*/g, "$1")));
    });
    return e;
  }
  function evidenceWord(s) {
    var p = String(s || "").split("::");
    return p.length > 1 ? p[0] + ", at " + p.slice(1).join(" ").replace(/^#+\s*/, "") : p[0];
  }
  /* Evidence in kinds, said apart: what the repo holds and a reader can check, what the doc family only cites, and
     what is named but missing. */
  function evidenceBits(x) {
    var cited = Array.isArray(x.evidence_cited) ? x.evidence_cited : [], missing = Array.isArray(x.evidence_missing) ? x.evidence_missing : [];
    var repo = (Array.isArray(x.evidence) ? x.evidence : []).filter(function (e) { return cited.indexOf(e) < 0 && missing.indexOf(e) < 0; });
    var out = [];
    function group(title, kind, L) {
      out.push(el("div", { cls: "cdd-ev", "data-evidence": kind }, [el("p", { cls: "cdd-partname", text: title + " (" + fmt(L.length) + ")" }),
        L.length ? el("ul", { cls: "cdd-srcs" }, L.map(function (e) { return el("li", { text: evidenceWord(e) }); })) : el("p", { cls: "cdd-of", text: "None." })]));
    }
    group("Verifiable in the repo", "repo", repo);
    group("Cited, outside the repo's checks", "cited", cited);
    if (missing.length) group("Named but not found in the repo", "missing", missing);
    return out;
  }
  function unverifiedWords(x) {
    var w = [];
    if (x.repo_verifiable === false) w.push("Unverified: nothing in the repo outside the doc family backs this entry.");
    if (x.unverified_claims) w.push(fmt(x.unverified_claims) + " claim" + (x.unverified_claims === 1 ? " in this entry is" : "s in this entry are") + " marked unverified in the doc.");
    return w.join(" ");
  }
  var GITHUB = GITHUB_REPO + "blob/main/";
  function dictionaryView(M) {
    var D = M.dictionary || {}, L = Array.isArray(D.datasets) ? D.datasets : [];
    var sec = el("section", { cls: "cdd-view", id: "cdd-dict", "aria-labelledby": "cdd-h" });
    if (!L.length) { sec.appendChild(tba("The data dictionary is not in the file yet.")); return sec; }
    var groups = [];
    L.forEach(function (x) { if (groups.indexOf(x.group || "Other") < 0) groups.push(x.group || "Other"); });
    var src = String(D.source || "docs/reference/data_dictionary.md");
    sec.appendChild(el("p", { cls: "cdd-src" }, ["Parsed from ", paneWord(src.split("#")[0], { k: "source", a: "dictionary" }, null),
      " by the College Data Collection builder: " + fmt(L.length) + " datasets in " + fmt(groups.length) + " groups, as the doc groups them."]));
    if (Array.isArray(D.errors) && D.errors.length) sec.appendChild(el("p", { cls: "cdd-state", text: "The builder could not read all of the doc: " + D.errors.join("; ") }));
    groups.forEach(function (g) {
      var gid = "cdd-dg-" + slugOf({ name: g });
      /* The doc's group "Harvested" reads Collected on the page (Sam, Nov 13, #3229); the doc keeps its own word. */
      var gs = el("section", { cls: "cdd-dgroup", "data-group": g, "aria-labelledby": gid }, [el("h3", { cls: "cdd-h3", id: gid, text: g === "Harvested" ? "Collected" : g })]);
      L.filter(function (x) { return (x.group || "Other") === g; }).forEach(function (x) {
        var uv = unverifiedWords(x);
        gs.appendChild(el("article", { cls: "cdd-entry", "data-dataset": x.name, "aria-label": x.name }, [
          el("h4", { text: x.name }),
          uv ? el("p", { cls: "cdd-unv", "data-unverified": "true", text: uv }) : null,
          el("dl", { cls: "cdd-dl" }, [el("dt", { text: "Stage" }), el("dd", { text: x.stage || "TBA" }), el("dt", { text: "Owner or steward" }), docText("dd", x.owner || "TBA"),
            el("dt", { text: "How we get it today" }), docText("dd", x.procedure_today || "TBA"), el("dt", { text: "Planned improvement" }), docText("dd", x.planned_improvement || "TBA")]),
          x.link ? el("p", { cls: "cdd-of" }, [paneWord("The entry in the data dictionary", { k: "entry", a: slugOf({ name: x.name }) }, null)]) : null
        ].concat(evidenceBits(x))));
      });
      sec.appendChild(gs);
    });
    return sec;
  }
  var API_WORDS = { connected: "connected", "in progress": "in progress", in_progress: "in progress", configured: "in progress", "in talks": "in progress",
    planned: "planned", "not needed": "not needed", unverified: "unverified" };
  function apiStatus(r) {
    if (r.status === "unverified") return "unverified";
    if (r.needed === "no" && r.status !== "connected") return "not needed";
    return API_WORDS[r.status] || "unverified";
  }
  function apisView(M) {
    var a = apiCount(M), sec = el("section", { cls: "cdd-view", id: "cdd-apis", "aria-labelledby": "cdd-h" });
    if (!a.rows.length) { sec.appendChild(tba("The API checklist is not in the file yet.")); return sec; }
    sec.appendChild(el("p", { cls: "cdd-stamp", id: "cdd-api-sum" }, [el("strong", { text: fmt(a.connected) + " of " + fmt(a.need) + " connected. " }),
      "Connected, of the APIs a connection is needed for. A status reads unverified when the repo holds no evidence for it beyond the doc family's citation; an unverified API never counts as connected. Parsed from ",
      paneWord("the checklist in the data dictionary", { k: "source", a: "apis" }, null), "."]));
    var NEED = { yes: "Needed", no: "Not needed", unknown: "Unknown" };
    var body = el("tbody", null, a.rows.map(function (r) {
      var st = apiStatus(r);
      return el("tr", { "data-api": r.api, "data-status": st }, [
        el("th", { scope: "row", "data-label": "API" }, [el("span", { cls: "cdd-name", text: r.api }), r.priority ? el("span", { cls: "cdd-of", text: "Priority" }) : null, r.note ? docText("span", r.note, "cdd-of") : null]),
        el("td", { "data-label": "Who holds it", text: r.holder || "TBA" }),
        el("td", { "data-label": "Connection needed", text: NEED[r.needed] || "Unknown" }),
        el("td", { "data-label": "Status" }, [el("span", { cls: "cdd-level", text: cap(st) }),
          st === "unverified" && r.claimed ? el("span", { cls: "cdd-of", text: "Claimed " + words(r.claimed) + "; no evidence for it in the repo" }) : null]),
        el("td", { "data-label": "Evidence" }, evidenceBits(r))
      ]);
    }));
    var table = el("table", { cls: "cdd-table cdd-apitable", id: "cdd-api-table" }, [
      el("caption", { cls: "cdd-sr", text: "Each API: who holds it, whether a connection is needed, its status and its evidence" }),
      el("colgroup", null, [el("col", { cls: "cdd-c-api" }), el("col", { cls: "cdd-c-holder" }), el("col", { cls: "cdd-c-need" }), el("col", { cls: "cdd-c-status" }), el("col", { cls: "cdd-c-ev" })]),
      el("thead", null, [el("tr", null, ["API", "Who holds it", "Connection needed", "Status", "Evidence"].map(function (h) { return el("th", { scope: "col", text: h }); }))]), body]);
    sec.appendChild(el("div", { cls: "cdd-wrap", role: "region", "aria-label": "The API checklist", tabindex: "0" }, [table]));
    return sec;
  }

  /* The district roll-up (S648, a planned item whose source exists: each college's district is in the crosswalk the
     builder reads). Each figure is summed from that district's colleges, the same figures the college list shows; the
     district's name is the word that opens the list searched to its colleges. Nothing is stored. */
  function districtRows(M) {
    var by = {};
    M.colleges.forEach(function (c) {
      var k = c.district || "No district on file";
      var d = by[k] || (by[k] = { name: k, none: !c.district, colleges: 0, collected: 0, programs: 0, passing: 0, ov: [], levels: {} });
      d.colleges++;
      if (c.harvested) { d.collected++; d.programs += c.programs || 0; d.passing += c.passing || 0; }
      var o = overallOf(M, c); if (o) d.ov.push(o.value);
      if (level(c)) d.levels[level(c)] = (d.levels[level(c)] || 0) + 1;
    });
    return Object.keys(by).map(function (k) {
      var d = by[k]; d.mean = d.ov.length ? d.ov.reduce(function (a, b) { return a + b; }, 0) / d.ov.length : null; return d;
    });
  }
  function districtsView(M) {
    var sec = el("section", { cls: "cdd-view", id: "cdd-districts", "aria-labelledby": "cdd-h" });
    var R = districtRows(M).sort(function (a, b) {
      var x = a.mean == null ? 2 : a.mean, y = b.mean == null ? 2 : b.mean;
      return x - y || a.name.localeCompare(b.name);
    });
    sec.appendChild(el("p", { cls: "cdd-sortline", id: "cdd-dist-sum", text: fmt(R.length) + " districts, lowest overall completeness first (" + (liveRead(M) ? liveWords(M) : "the database count has not run yet") +
      "); a district the database count does not hold comes last. A district's name opens the college list at its colleges." }));
    var body = el("tbody", null, R.map(function (d) {
      /* The name opens exactly its colleges (the district is in the address, district/<slug>); the bucket of colleges
         with no district has no address, so it stays plain text. */
      var w = d.none ? el("span", { cls: "cdd-name", text: d.name })
        : el("button", { type: "button", cls: "cmn-word cdd-name", "data-district": d.name, text: d.name });
      if (!d.none) w.addEventListener("click", function () { openDistrict(d.name); });
      var lv = ["limited", "partial", "strong"].filter(function (k) { return d.levels[k]; }).map(function (k) { return k + " " + fmt(d.levels[k]); }).join(", ");
      return el("tr", { "data-district-row": d.name }, [
        el("th", { scope: "row", "data-label": "District" }, [w]),
        el("td", { "data-label": "Colleges", cls: "cdd-num", text: fmt(d.colleges) }),
        el("td", { "data-label": "Collected", cls: "cdd-num", text: fmt(d.collected) + " of " + fmt(d.colleges) }),
        el("td", { "data-label": "Program requirements passing" }, d.programs ? [el("span", { cls: "cdd-pr" }, [meter(d.passing / d.programs), el("span", { cls: "cdd-n", text: pc(d.passing / d.programs) }),
          el("span", { cls: "cdd-of", text: fmt(d.passing) + " of " + fmt(d.programs) + " listed programs" })])] : [el("span", { cls: "cdd-quiet", text: "Not collected yet" })]),
        el("td", { "data-label": "Overall, mean of its colleges" }, d.mean == null ? [el("span", { cls: "cdd-quiet", text: liveRead(M) ? "Not in the database count" : "TBA" })]
          : [el("span", { cls: "cdd-pr" }, [meter(d.mean), el("span", { cls: "cdd-n", text: pc(d.mean) }), el("span", { cls: "cdd-of", text: "Of " + plural(d.ov.length, "college", "colleges") })])]),
        el("td", { "data-label": "Confidence" }, [lv ? cap(lv) : el("span", { cls: "cdd-quiet", text: "TBA" })])
      ]);
    }));
    var table = el("table", { cls: "cdd-table", id: "cdd-dist-table" }, [
      el("caption", { cls: "cdd-sr", text: "Each district: its colleges, how many are collected, program requirements passing, the mean overall bar, and the confidence levels of its colleges" }),
      el("colgroup", null, [el("col", { cls: "cdd-c-dname" }), el("col", { cls: "cdd-c-dn" }), el("col", { cls: "cdd-c-dcol" }), el("col", { cls: "cdd-c-dpr" }), el("col", { cls: "cdd-c-dov" }), el("col", { cls: "cdd-c-dconf" })]),
      el("thead", null, [el("tr", null, ["District", "Colleges", "Collected", "Program requirements passing", "Overall, mean of its colleges", "Confidence"].map(function (h) { return el("th", { scope: "col", text: h }); }))]), body]);
    sec.appendChild(el("div", { cls: "cdd-wrap", role: "region", "aria-label": "Colleges by district", tabindex: "0" }, [table]));
    return sec;
  }

  /* A district's colleges: the list at #collect/district/<slug>, the search cleared, the focus on its heading. */
  function openDistrict(name) {
    if (!VIEW.root || !VIEW.M) return;
    S.q = "";
    render(VIEW.root, VIEW.M, "district/" + districtSlug(name));
    setAddress();
    try { if (window.scrollTo && window.scrollY) window.scrollTo(0, 0); } catch (e) { /* jsdom */ }
    var h = VIEW.root.querySelector("#cdd-list-h");
    if (h && h.focus) h.focus();
  }

  /* What the mock shows beyond these views, each in one line with what it waits on: the builder's own reason where
     the file holds one, and the dictionary's stage where the doc names the dataset. No empty panel. */
  /* The statewide program-maps line (COBIx's review of #3316): the committed maps (collection.maps.held), then the
     colleges that publish maps not yet committed, none found when looked for, and not looked for yet. The four college
     counts add up to every college, and each count is the word that opens the colleges it counts. A zero count is
     plain text, since its list would be empty. The words match the Program pathway maps card. */
  function mapsLine(M) {
    var held = ((M.collection || {}).maps || {}).held || 0;
    function n(f) { return listFor(M, f).length; }
    function word(f, text) {
      if (!n(f)) return el("span", { "data-zero": f, text: text });
      var b = el("button", { type: "button", cls: "cmn-word", "data-filter": f, text: text });
      b.addEventListener("click", function () { pick(f); });
      return b;
    }
    return el("span", { "data-maps-line": "true" }, [
      word("maps", fmt(held) + " term-by-term " + (held === 1 ? "map" : "maps") + " committed, at " + plural(n("maps"), "college", "colleges")),
      "; ", word("maps_published", plural(n("maps_published"), "college", "colleges") + " publish maps not yet committed"),
      "; ", word("maps_none", plural(n("maps_none"), "college", "colleges") + " none found when looked for"),
      "; ", word("maps_unknown", plural(n("maps_unknown"), "college", "colleges") + " not looked for yet"),
      ". Each college's Program pathway maps card says where and on what platform."]);
  }
  function comingNext(M) {
    var D = Array.isArray((M.dictionary || {}).datasets) ? M.dictionary.datasets : [];
    function stage(name) { var x = D.filter(function (d) { return d.name === name; })[0]; return x && x.stage ? " Dictionary stage: " + x.stage + "." : ""; }
    var items = [
      ["The College view", "Internal only: one college's page in plain words, drawn from the fields the builder flags shareable. It waits on a review; it has no share link and nothing goes to a college."],
      ["AI workers per college", "Waits on a committed record of each worker and the colleges it serves; the district bots wait on the district profiles."],
      /* Sam, Nov 13, 7:13 AM PT, on #3229: a long-term direction, recorded here and not built. */
      ["A signed-in Sierra where college staff may direct changes", "College staff could give directions for procedure and rule changes that improve the accuracy, completeness, connectivity and visibility of their college's collection. Waits on Sierra's sign-in and access controls; a long-term direction, not built in this slice."],
      /* S649: each cause opens its programs, and each program its own catalog page; what remains is the registry's. */
      ["Curriculum view and pathway source links per college", "The live registry says whether each is on record, never its address. Waits on the database count carrying the links themselves; the catalog the capture read opens from the row, and each program still to pass opens its own catalog page from its cause."],
      ["The JST funnel",(tbaOf(M, "jst") || "Waits on an authorized-student feed.") + stage("JST authorizations")],
      ["SIS and curriculum system tiles", "Wait on the district profiles; a college's system stays unknown until its profile names it."],
      ["Program pathway maps per college", mapsLine(M)],
      ["Course descriptions per college", (tbaOf(M, "descriptions") || "Waits on the description classifier's counts.") + stage("Course descriptions")],
      ["MIS course matches per college", (tbaOf(M, "mis") || "Waits on a join of the committed MIS course file to each college.") + stage("COMIS / MIS data")],
      ["COE regional demand per college", (tbaOf(M, "coe") || "Waits on a per-college read of the regional crosswalk.") + stage("COE labor market data")]
    ];
    var planned = D.filter(function (d) { return d.group === "Planned"; });
    if (planned.length) items.push(["Planned datasets", "Each waits on a connection, at its dictionary stage: " + planned.map(function (d) { return d.name + " (" + (d.stage || "TBA") + ")"; }).join("; ") + "."]);
    return el("section", { cls: "cdd-notes cdd-next", id: "cdd-next", "aria-labelledby": "cdd-next-h" }, [
      el("h3", { id: "cdd-next-h", cls: "cdd-h3", text: "Coming next" }),
      el("ul", null, items.map(function (it) { return el("li", { "data-next": it[0] }, [el("strong", { text: it[0] + ". " }), it[1]]); }))
    ]);
  }

  function notes(M) {
    var R = M.rule || {}, items = [];
    if (R.basis) items.push("Basis: " + R.basis + ".");
    if (R.passing) items.push("Passing: " + R.passing + ".");
    var O = M.overall || {}, LR = (M.live || {}).rule || {};
    if (O.rule || R.overall) items.push("Overall completeness: " + (O.rule || R.overall) + ".");
    items.push("Database count: " + (liveRead(M) ? "COBI's nightly count of its program and course tables, last taken " + day(M.live.read_at) + "." + (keptWords(M) ? " " + keptWords(M) : "") : liveReason(M)));
    if (LR.registry) items.push("Registry: a link reads on record when the registry records one, since it records a link only when one is seen.");
    if (R.confidence) items.push("Confidence: " + R.confidence + ".");
    if (R.age_days) items.push("Age: fresh within " + R.age_days.fresh + " days, recent within " + R.age_days.recent + ", stale after.");
    var src = Object.keys(M.sources).map(function (k) { return M.sources[k]; });
    return el("section", { cls: "cdd-notes", id: "cdd-notes", "aria-labelledby": "cdd-notes-h" }, [
      el("h3", { id: "cdd-notes-h", cls: "cdd-h3", text: "How these figures are read" }),
      el("ul", null, items.map(function (t) { return el("li", { text: t }); })),
      teamFiles("The files behind these figures", src.join("; ") + "."),
      el("p", { cls: "cdd-src", text: "A college's name opens its row: each dataset the committed files hold for it, with its bar, its date and its open gaps. The row opens the same college in a side panel, with every dataset College Data Collection tracks; one with no committed source reads TBA and says why." })
    ]);
  }

  /* A figure's click: draw its list and put the filter in the address, the only place it lives. */
  function pick(filter) {
    if (!VIEW.root || !VIEW.M) return;
    var y = window.scrollY;
    render(VIEW.root, VIEW.M, filter);
    if (EMBED.on) setAddress();
    else {
      var h = "#" + address();
      try { if (window.history && history.replaceState && location.hash !== h) history.replaceState(null, "", h); } catch (e) { /* the view still draws */ }
      if (VIEW.noted) VIEW.noted(String(location.hash || ""));
    }
    try { if (window.scrollTo && y) window.scrollTo(0, y); } catch (e) { /* jsdom */ }
    /* All colleges has no card since #3229: the focus goes to the list's heading, never lost to the body. */
    var t = VIEW.root.querySelector('.cdd-tiles [data-filter="' + S.filter + '"]') || VIEW.root.querySelector("#cdd-list-h");
    if (t && t.focus) t.focus();
  }

  function load() {
    var ext = loadExts();
    return fetch(FILE, { cache: "no-store" }).then(function (r) {
      if (!r || !r.ok) throw new Error(FILE + " answered " + (r ? r.status : "nothing"));
      return r.json();
    }).then(function (d) { return ext.then(function () { return model(d); }); });
  }
  var cache = null;
  /* An address that names a college opens its panel; the panel's heading takes the focus, as a click would give it. */
  function focusArrival() {
    var h = S.panel != null && VIEW.panel && VIEW.panel.querySelector("#cdd-panel-h");
    if (h && h.focus) h.focus();
  }
  function boot(root, filter, opts) {
    opts = opts || {};
    VIEW.noted = opts.noted || null;
    if (!root) return Promise.resolve(null);
    /* A session renewal mid-visit (opts.keep) draws the view as it stands: the person's own sort and search last the
       visit. A new visit starts fresh: nothing is remembered, the order back to its default. */
    var keep = opts.keep ? { q: S.q, sort: S.sort && !S.sort.auto && !S.sort.card ? S.sort : null } : null;
    S.q = ""; S.filter = ""; S.view = ""; S.platform = ""; S.district = ""; S.sort = null; S.open = null; S.panel = null; S.pw = PW.start;
    if (keep) { S.q = keep.q || ""; S.sort = keep.sort; }
    if (VIEW.M && cache) { render(root, VIEW.M, filter, new Date()); focusArrival(); return Promise.resolve(VIEW.M); }
    root.textContent = "Reading the " + TITLE + "…";
    cache = cache || load();
    return cache.then(function (M) {
      render(root, M, filter, new Date());
      focusArrival();
      return M;
    }, function (e) {
      cache = null;
      root.textContent = "The " + TITLE + " could not be read (" + (e && e.message ? e.message : e) + "). Reload the tab to try again.";
      return null;
    });
  }

  var CSS = [
    ".cmn-wrap.cdd { grid-template-columns:minmax(0, 1fr); }",
    /* The blocked to-do names each catalog address as words; a long one breaks rather than widening a phone's page (issue 3533). */
    ".cdd-todo, .cdd-todo * { min-width:0; overflow-wrap:anywhere; }",
    ".cdd-todo-courses { margin:4px 0 0; padding-left:18px; }",
    ".cdd-todo-send { font-weight:700; color:var(--cmn-heading); }",
    ".cdd-todo-out { color:var(--cmn-link); text-underline-offset:3px; display:inline-block; min-height:24px; line-height:24px; }",
    ".cdd-todo-out:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; border-radius:2px; }",
    ".cdd > * { min-width:0; }",
    ".cdd .cdd-trail { margin:0; color:var(--cmn-muted); font-size:.92rem; }",
    ".cdd .cdd-trail a { display:inline-block; min-height:24px; line-height:24px; }",
    ".cdd-stamp { margin:0; color:var(--cmn-ink-2); background:var(--cmn-surface); border:1px solid var(--cmn-line); border-left:4px solid var(--cmn-gold); border-radius:12px; padding:12px 16px; max-width:var(--cpl-measure,none); }",
    ".cdd-stamp strong { color:var(--cmn-heading); }",
    ".cdd-tiles { display:grid; grid-template-columns:repeat(auto-fill, minmax(min(100%, 13.5rem), 1fr)); gap:12px; }",
    ".cdd-tile { all:unset; box-sizing:border-box; display:flex; flex-direction:column; gap:2px; min-width:0; padding:12px 14px; background:var(--cmn-surface); border:1px solid var(--cmn-line); border-left:3px solid var(--cmn-line); border-radius:0 10px 10px 0; color:var(--cmn-ink); font-family:inherit; }",
    "button.cdd-tile { cursor:pointer; }",
    "button.cdd-tile .cdd-l { color:var(--cmn-link); text-decoration:underline; text-underline-offset:3px; }",
    "button.cdd-tile:hover .cdd-l { color:var(--cmn-heading); }",
    "button.cdd-tile[aria-pressed=\"true\"] { border-left-color:var(--cmn-accent); background:var(--cmn-pill-bg); }",
    "button.cdd-tile[aria-pressed=\"true\"] .cdd-l { text-decoration-thickness:3px; color:var(--cmn-heading); }",
    "button.cdd-tile:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; }",
    ".cdd-v { font-family:var(--cmn-serif); font-size:1.7rem; line-height:1.15; font-weight:700; color:var(--cmn-title); font-variant-numeric:tabular-nums; }",
    ".cdd-v.cdd-tba { color:var(--cmn-muted); }",
    ".cdd-l { font-weight:700; font-size:.92rem; color:var(--cmn-heading); }",
    ".cdd-d { font-size:.84rem; color:var(--cmn-muted); line-height:1.4; overflow-wrap:anywhere; }",
    /* Issue 3229: a completeness figure's confidence, in words, beside it; a card of several counts, each a word. */
    ".cdd-conf { display:block; font-size:.84rem; font-weight:600; color:var(--cmn-ink-2); line-height:1.4; }",
    ".cdd-pr .cdd-conf { grid-column:1 / -1; }",
    ".cdd-vparts { display:block; font-size:1.2rem; line-height:1.35; }",
    ".cdd-vparts button.cdd-partw { display:inline-block; min-height:24px; font-family:var(--cmn-serif); font-size:1.2rem; font-weight:700; line-height:1.3; }",
    ".cdd-vparts button.cdd-partw[aria-pressed=\"true\"] { color:var(--cmn-heading); text-decoration-thickness:3px; }",
    ".cdd-vparts .cdd-partz { font-family:var(--cmn-serif); font-size:1.2rem; font-weight:700; line-height:1.3; color:var(--cmn-muted); }",
    "button.cdd-openw[aria-pressed=\"true\"] { color:var(--cmn-heading); text-decoration-thickness:3px; }",
    ".cdd-list > .cdd-h3:focus { outline:none; } .cdd-list > .cdd-h3:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:3px; }",
    ".cdd-list { display:grid; gap:12px; }",
    ".cdd-h3 { margin:0; font-family:var(--cmn-serif); font-size:1.25rem; color:var(--cmn-heading); }",
    ".cdd-tools { display:flex; flex-wrap:wrap; align-items:center; gap:8px 16px; }",
    ".cdd-label { font-weight:700; color:var(--cmn-heading); }",
    ".cdd-q { font:inherit; min-height:32px; flex:1 1 14rem; min-width:0; max-width:28rem; padding:4px 8px; border:1px solid var(--cmn-muted); border-radius:6px; background:var(--cmn-surface); color:var(--cmn-ink); }",
    ".cdd-q:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; }",
    ".cdd-rowsonly-line { margin:0; }",
    ".cdd-rows-only > :not(.cdd-trail):not(.cmn-top):not(.cdd-views):not(.cdd-rowsonly-line):not(.cdd-list) { display:none; }",
    ".cdd-shown { margin:0; color:var(--cmn-muted); font-size:.9rem; font-variant-numeric:tabular-nums; }",
    ".cdd-sortline { margin:0; color:var(--cmn-ink-2); font-size:.9rem; max-width:var(--cpl-measure,none); }",
    ".cdd-wrap { container:cddlist / inline-size; overflow-x:auto; background:var(--cmn-surface); border:1px solid var(--cmn-line); border-radius:12px; }",
    ".cdd-wrap:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; }",
    ".cdd-table { width:100%; border-collapse:collapse; table-layout:fixed; font-size:.93rem; }",
    ".cdd-table th, .cdd-table td { text-align:left; vertical-align:top; padding:9px 12px; border-bottom:1px solid var(--cmn-line-soft); color:var(--cmn-ink); overflow-wrap:break-word; }",
    ".cdd-table thead th { font-size:.8rem; font-weight:700; vertical-align:bottom; }",
    ".cdd-table thead button.cmn-word { font-size:.82rem; }",
    /* The approved table header on the college list (Sam, 2026-12-16, S823: "maybe no bold on headers"): centered, the
       light blue band, plain dark blue words at normal weight, gentle gray lines, no gold; one small arrow. */
    ".cdd-table thead th.cdd-hd { text-align:center; background:var(--cmn-head-bg, var(--lib-head-bg)); color:var(--cmn-heading); font-weight:400; border-left:1px solid var(--cmn-line); border-right:1px solid var(--cmn-line); }",
    ".cdd-table thead th.cdd-hd button.cdd-sort { color:inherit; font-weight:400; text-align:center; text-decoration:none; }",
    ".cdd-dir { font-size:.6rem; margin-left:5px; color:inherit; } .cdd-dir::after { content:attr(data-d); }",
    ".cdd-table tbody th { font-weight:400; }",
    ".cdd-name { display:block; font-weight:700; color:var(--cmn-heading); }",
    ".cdd-dist, .cdd-of, .cdd-flags { display:block; font-size:.84rem; color:var(--cmn-muted); }",
    ".cdd-num { font-variant-numeric:tabular-nums; }",
    ".cdd-pr { display:grid; grid-template-columns:minmax(0, 1fr) auto; align-items:center; gap:2px 10px; }",
    ".cdd-pr .cdd-of { grid-column:1 / -1; }",
    ".cdd-meter { display:block; height:8px; border-radius:999px; background:var(--cmn-track); overflow:hidden; box-sizing:border-box; border:1px solid var(--cmn-muted); }",
    ".cdd-meter i { display:block; height:100%; background:var(--cmn-accent); border-radius:999px; }",
    ".cdd-n { font-weight:700; font-variant-numeric:tabular-nums; color:var(--cmn-heading); }",
    ".cdd-unread { font-weight:600; color:var(--cmn-ask-label); }",
    ".cdd-age { color:var(--cmn-muted); }",
    ".cdd-quiet { color:var(--cmn-muted); }",
    ".cdd-c-name { width:16%; } .cdd-c-ov { width:12%; } .cdd-c-out { width:13%; } .cdd-c-pr { width:16%; } .cdd-c-gap { width:7%; } .cdd-c-read { width:11%; } .cdd-c-cost { width:10%; } .cdd-c-conf { width:15%; }",
    /* Sam, in session, S649: "use the full width of the window"; prose keeps its measure (--cpl-measure). */
    ".cmn-wrap.cdd { max-width:none; }",
    "td.cdd-outs { } td.cdd-outs .cdd-pr + .cdd-pr { margin-top:4px; }",
    ".cdd-c-sname { width:30%; } .cdd-c-sn { width:15%; } .cdd-c-sact { width:24%; } .cdd-c-sat { width:16%; }",
    ".cdd-c-hr { width:7%; } .cdd-c-hc { width:30%; } .cdd-c-hm { width:24%; } .cdd-c-hd { width:12%; } .cdd-c-hw { width:27%; }",
    ".cdd-hunt { margin-top:24px; }",
    ".cdd-c-cc { width:24%; } .cdd-c-cn { width:12%; } .cdd-c-cw { width:40%; }",
    ".cdd-cor-nav { display:flex; flex-wrap:wrap; gap:4px 16px; list-style:none; padding:0; margin:8px 0 16px; }",
    ".cdd-cor-g { margin-top:20px; } .cdd-closed { margin-top:24px; } .cdd-closed > summary { cursor:pointer; }",
    ".cdd-paneacts { display:flex; flex-wrap:wrap; gap:8px 18px; align-items:center; margin:0; }",
    ".cdd-paneacts a.cdd-newtab { color:var(--cmn-link); text-decoration:underline; text-underline-offset:3px; min-height:24px; display:inline-flex; align-items:center; }",
    ".cdd-panel h3 { margin:12px 0 4px; font-size:1rem; color:var(--cmn-heading); }",
    ".cdd-plos { display:grid; gap:6px; } details.cdd-plo summary { cursor:pointer; min-height:24px; color:var(--cmn-ink); }",
    "tr.cdd-subj-more > td { padding:2px 0 8px 12px; }",
    "ul.cdd-drill { list-style:none; margin:0; padding:0; display:grid; gap:4px; }",
    ".cdd-drill-text { margin:4px 0 8px 12px; padding-left:10px; border-left:2px solid var(--cmn-line); display:grid; gap:6px; }",
    ".cdd-outblock h5 { margin:2px 0; font-size:.86rem; color:var(--cmn-heading); }",
    ".cdd-outblock ol { margin:2px 0 4px; padding-left:22px; display:grid; gap:4px; font-size:.9rem; color:var(--cmn-ink-2); }",
    ".cdd-outblock p { margin:2px 0; font-size:.9rem; color:var(--cmn-ink-2); }",
    "details.cdd-plo ol { margin:4px 0 6px; padding-left:22px; display:grid; gap:4px; font-size:.9rem; color:var(--cmn-ink-2); }",
    ".cdd-dsword { margin-top:6px; display:flex; flex-wrap:wrap; gap:4px 16px; align-items:center; }",
    ".cdd-level { display:block; font-weight:700; color:var(--cmn-heading); }",
    ".cdd-notes { background:var(--cmn-surface); border:1px solid var(--cmn-line); border-radius:12px; padding:16px 20px; display:grid; gap:8px; }",
    ".cdd-notes ul { margin:0; padding-left:20px; display:grid; gap:4px; color:var(--cmn-ink-2); }",
    ".cdd-src { margin:0; color:var(--cmn-muted); font-size:.88rem; overflow-wrap:anywhere; }",
    ".cdd-sr { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; border:0; }",
    /* slice 2: the row opened in place */
    ".cdd-table tbody th .cdd-name { display:inline-block; text-align:left; font-size:inherit; font-weight:700; }",
    ".cdd-table tr.cdd-open > th, .cdd-table tr.cdd-open > td { background:var(--cmn-pill-bg); border-bottom-color:var(--cmn-pill-bg); }",
    ".cdd-table tr.cdd-more > td { background:var(--cmn-page); padding:12px 14px 16px; }",
    ".cdd-more-in { display:grid; gap:12px; }",
    /* S648: columns, so the short cards stack beside the long Program requirements card instead of each grid row
       taking the height of its tallest card; at most three, each at least 16rem, one under that. */
    ".cdd-ds { columns:3 16rem; column-gap:10px; }",
    ".cdd-card { min-width:0; display:grid; gap:4px; align-content:start; break-inside:avoid; margin:0 0 10px; background:var(--cmn-surface); border:1px solid var(--cmn-line); border-radius:10px; padding:10px 12px; }",
    "table.cdd-causes { width:100%; border-collapse:collapse; font-size:.86rem; table-layout:auto; }",
    "table.cdd-causes caption { text-align:left; font-weight:700; font-size:.84rem; color:var(--cmn-ink-2); padding:4px 0 2px; }",
    "table.cdd-causes th, table.cdd-causes td { text-align:left; vertical-align:top; padding:2px 0; border-bottom:1px solid var(--cmn-line-soft); font-weight:400; color:var(--cmn-ink); overflow-wrap:break-word; }",
    "table.cdd-causes thead th { color:var(--cmn-muted); font-size:.8rem; font-weight:700; }",
    "table.cdd-causes .cdd-num { text-align:right; padding-left:12px; width:1%; }",
    /* Each cause's programs (S649): the cause word wraps like prose; the open one carries the pressed weight. */
    "table.cdd-causes button.cdd-cause { min-height:24px; text-align:left; font-size:inherit; overflow-wrap:break-word; }",
    "table.cdd-causes tr.cdd-on button.cdd-cause { text-decoration-thickness:3px; color:var(--cmn-heading); font-weight:700; }",
    ".cdd-causebox > .cdd-of { margin:4px 0 0; font-size:.82rem; }",
    ".cdd-cprogs { margin-top:10px; padding-top:8px; border-top:1px solid var(--cmn-line); min-width:0; }",
    ".cdd-cprogs h4 { margin:0 0 6px; }",
    "ul.cdd-progs { margin:0; padding-left:20px; display:grid; gap:8px; font-size:.9rem; color:var(--cmn-ink); }",
    "ul.cdd-progs > li { min-width:0; overflow-wrap:anywhere; }",
    "ul.cdd-progs > li > .cdd-of { display:block; font-size:.82rem; }",
    ".cdd-srcrow { margin:0; display:flex; flex-wrap:wrap; gap:2px 16px; font-size:.88rem; }",
    /* A link's text is a long path or address: it may break anywhere, or it widens the opened row past the list's box
       at phone width (the PR review, S648: 117 of 118 rows at 320 with break-word; 0 with anywhere). */
    ".cdd a[target] { overflow-wrap:anywhere; }",
    ".cdd-card h4, .cdd-gapbox h4, .cdd-pds h4 { margin:0; font-size:.95rem; color:var(--cmn-heading); }",
    ".cdd-state { margin:0; font-weight:700; color:var(--cmn-heading); }",
    ".cdd-card .cdd-of, .cdd-panel .cdd-of { margin:0; }",
    /* S648, Sam's Skyline screenshot: the label column was minmax(0, auto), which grows to a long label's full width
       before the value column gets any, and the value inherited overflow-wrap:anywhere, so 144 broke one digit a line.
       Now the label takes the rest and wraps at its words; the value column sizes to its content (capped at 60%, where
       a long value wraps at its words) and a figure never breaks (cdd-ddn: nowrap). */
    "dl.cdd-dl { margin:0; display:grid; grid-template-columns:minmax(0, 1fr) fit-content(60%); gap:2px 12px; font-size:.86rem; }",
    "dl.cdd-dl dt { color:var(--cmn-muted); overflow-wrap:break-word; } dl.cdd-dl dd { margin:0; min-width:0; color:var(--cmn-ink); font-variant-numeric:tabular-nums; overflow-wrap:break-word; }",
    "dl.cdd-dl dd.cdd-ddn { white-space:nowrap; text-align:right; }",
    ".cdd-n, .cdd-num, .cdd-nowrap { white-space:nowrap; }",
    ".cdd-stampline { display:block; font-size:.84rem; color:var(--cmn-muted); }",
    ".cdd-part { display:grid; gap:2px; padding-top:4px; }",
    ".cdd-partname { margin:0; font-size:.84rem; font-weight:700; color:var(--cmn-ink-2); }",
    ".cdd-gapbox { display:grid; gap:4px; }",
    "ul.cdd-gaps, ul.cdd-srcs { margin:0; padding-left:20px; display:grid; gap:4px; color:var(--cmn-ink-2); font-size:.9rem; }",
    "ul.cdd-gaps li > span { display:block; }",
    ".cdd-ask { color:var(--cmn-ink); }",
    ".cdd-more-act { margin:0; }",
    ".cdd-tbaline { margin:0; font-size:.88rem; color:var(--cmn-ink-2); }",
    ".cdd-pwframe { width:100%; height:min(72vh, 900px); border:1px solid var(--cmn-line); border-radius:8px; background:var(--cmn-surface); }",
    ".cdd-table th .cdd-rowpath { display:inline-block; margin-left:8px; font-size:.8rem; }",
    ".cdd-tbaline strong { color:var(--cmn-heading); }",
    /* slice 2: the side panel, the Funding Follow-up Dashboard's drawer in the Commons look. Opaque in both themes
       (--cmn-dialog; the dark --cmn-surface is glass), and above the site header (z-index 100 to 201), as a dialog is. */
    ".cdd-panel { position:fixed; top:0; right:0; bottom:0; z-index:1000; display:flex; width:min(var(--cdd-pw, 480px), calc(100vw - 24px)); background:var(--cmn-dialog); border-left:1px solid var(--cmn-line); box-shadow:-12px 0 32px color-mix(in srgb, var(--cmn-heading) 16%, transparent); color:var(--cmn-ink); }",
    ".cdd-panel[hidden] { display:none; }",
    /* In the CPL Commons bottom bar: the panel stands beside the view, which gives up its width, and stops where 360px
       of the view is left (Sam, 2026-11-23 and 11-24); below 900px it covers the view. */
    "@media (min-width: 900px) { .cdd-panel.cdd-panel-beside { width:min(var(--cdd-pw, 480px), calc(100vw - 360px)); } }",
    ".cmn-wrap.cdd.cdd-embed { padding:0; gap:12px; }",
    ".cdd-eta-disclosure { display:grid; gap:8px; justify-items:start; }",
    ".cdd-eta-fold { width:100%; }",
    ".cdd-eta-fold[hidden] { display:none; }",
    ".cdd-grip { flex:0 0 14px; cursor:col-resize; touch-action:none; display:flex; align-items:center; justify-content:center; }",
    ".cdd-grip::after { content:\"\"; width:4px; height:48px; border-radius:4px; background:var(--cmn-line); }",
    ".cdd-grip:hover::after { background:var(--cmn-accent); }",
    ".cdd-grip:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:-2px; }",
    ".cdd-grip:focus-visible::after { background:var(--cmn-accent); }",
    ".cdd-panel-in { flex:1 1 auto; min-width:0; overflow-y:auto; overscroll-behavior:contain; display:grid; gap:14px; align-content:start; padding:0 max(18px, env(safe-area-inset-right, 0px)) 24px 4px; }",
    ".cdd-panel-head { position:sticky; top:0; z-index:2; display:grid; gap:8px; margin:0 calc(-1 * max(18px, env(safe-area-inset-right, 0px))) 0 -4px; padding:calc(18px + env(safe-area-inset-top, 0px)) max(18px, env(safe-area-inset-right, 0px)) 10px 4px; background:var(--cmn-dialog, var(--cmn-surface)); border-bottom:1px solid var(--cmn-line); }",
    ".cdd-panel-top { display:flex; justify-content:space-between; align-items:baseline; gap:12px; }",
    ".cdd-panel-top h2 { margin:0; font-family:var(--cmn-serif); font-size:clamp(1.15rem, 1rem + .6vw, 1.4rem); color:var(--cmn-title); }",
    ".cdd-panel-top h2:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:3px; border-radius:2px; }",
    ".cdd-psec { display:grid; gap:8px; border-top:1px solid var(--cmn-line-soft); padding-top:10px; }",
    ".cdd-psec > h3 { margin:0; font-family:var(--cmn-serif); font-size:1.05rem; color:var(--cmn-heading); }",
    ".cdd-pds { display:grid; gap:4px; padding:4px 0 6px; }",
    ".cdd-panel a { color:var(--cmn-link); } .cdd-panel a:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; }",
    /* slice 3: the live basis, the views, the platform words, the dictionary and the API checklist */
    ".cdd-stamp-live { display:block; margin-top:6px; }",
    ".cdd-basis { margin:0; font-size:.84rem; font-weight:600; color:var(--cmn-ink-2); }",
    ".cdd-views { display:flex; flex-wrap:wrap; gap:4px 20px; }",
    ".cdd-views a { display:inline-block; min-height:24px; line-height:24px; color:var(--cmn-link); font-weight:600; text-decoration:underline; text-underline-offset:3px; }",
    ".cdd-views a[aria-current=\"page\"] { color:var(--cmn-heading); text-decoration-thickness:3px; }",
    ".cdd-plats { display:flex; flex-wrap:wrap; align-items:center; gap:4px 14px; }",
    "button.cdd-plat[aria-pressed=\"true\"] { color:var(--cmn-heading); text-decoration-thickness:3px; }",
    ".cdd-view { display:grid; gap:14px; min-width:0; }",
    ".cdd-dgroup { display:grid; gap:10px; min-width:0; }",
    ".cdd-view > *, .cdd-dgroup > *, .cdd-entry > *, .cdd-notes li { min-width:0; overflow-wrap:anywhere; }",
    ".cdd-entry { display:grid; gap:6px; min-width:0; background:var(--cmn-surface); border:1px solid var(--cmn-line); border-radius:12px; padding:12px 16px; }",
    ".cdd-entry h4 { margin:0; font-size:1rem; color:var(--cmn-heading); }",
    ".cdd-unv { margin:0; font-weight:700; color:var(--cmn-ask-label); }",
    ".cdd-ev { display:grid; gap:2px; }",
    /* The API checklist's evidence paths break anywhere, so its table never scrolls sideways (the PR review, S648). */
    ".cdd-ev, .cdd-ev > *, ul.cdd-srcs > li { min-width:0; overflow-wrap:anywhere; }",
    /* A dictionary entry's labels are short words beside long prose: the prose takes the rest of the width. */
    ".cdd-entry dl.cdd-dl { grid-template-columns:max-content minmax(0, 1fr); }",
    ".cdd code { font-size:.86em; overflow-wrap:anywhere; }",
    ".cdd-c-dname { width:26%; } .cdd-c-dn { width:9%; } .cdd-c-dcol { width:11%; } .cdd-c-dpr { width:20%; } .cdd-c-dov { width:18%; } .cdd-c-dconf { width:16%; }",
    ".cdd-c-api { width:28%; } .cdd-c-holder { width:18%; } .cdd-c-need { width:11%; } .cdd-c-status { width:13%; } .cdd-c-ev { width:30%; }",
    ".cdd-apitable .cdd-ev .cdd-partname { font-size:.8rem; }",
    "@media (prefers-reduced-motion: no-preference) { .cdd-grip::after { transition:background-color .15s ease; } }",
    "@media (prefers-reduced-motion: no-preference) { button.cdd-tile { transition:background-color .15s ease; } }",
    /* One column under 560px: each college becomes a block with its labels, and the sort words wrap above. */
    /* S648: the list's table is a block per college whenever its own box is under 760px (a container query), so a
       narrow main column beside the side menu never squeezes a figure or a heading word to one character a line. */
    "@container cddlist (max-width: 760px) {",
    "  .cdd-table, .cdd-table > tbody, .cdd-table > tbody > tr, .cdd-table > tbody > tr > td, .cdd-table > tbody > tr > th { display:block; width:auto; }",
    "  .cdd-table > colgroup { display:none; }",
    "  .cdd-table > thead > tr { display:flex; flex-wrap:wrap; gap:4px 14px; padding:10px 12px; border-bottom:1px solid var(--cmn-line); }",
    "  .cdd-table > thead > tr > th { display:block; padding:0; border:0; }",
    "  .cdd-table > tbody > tr { padding:10px 12px; border-bottom:1px solid var(--cmn-line); }",
    "  .cdd-table > tbody > tr > th, .cdd-table > tbody > tr > td { padding:3px 0; border:0; }",
    "  .cdd-table > tbody > tr > td::before { content:attr(data-label); display:block; font-size:.78rem; font-weight:700; color:var(--cmn-muted); }",
    "  .cdd-table > tbody > tr > td:empty { display:none; }",
    "  .cdd-table tr.cdd-more > td::before { content:none; }",
    "}",
    "@media (max-width: 560px) {",
    "  .cdd-entry dl.cdd-dl { grid-template-columns:minmax(0, 1fr); } .cdd-entry dl.cdd-dl dd { margin-bottom:6px; }",
    "  .cdd-panel { width:100vw; border-left:0; }",
    "  .cdd-grip, .cdd-gripnote { display:none; }",
    "  .cdd-panel-in { padding:0 16px 24px; }",
    "  .cdd-panel-head { margin:0 -16px; padding:calc(14px + env(safe-area-inset-top, 0px)) 16px 10px; }",
    "}"
  ].join("\n");
  function ensureCss() {
    if (document.getElementById("cdd-css")) return;
    document.head.appendChild(el("style", { id: "cdd-css", text: CSS }));
  }

  window.CPL_COMMONS_DATA = {
    embed: embed, unembed: unembed, tileGrid: tileGrid,
    boot: boot, render: render, model: model, listFor: listFor, tiles: tiles, address: address, pick: pick, load: load, age: age,
    datasets: datasets, gaps: gaps, asks: asks, apiCount: apiCount, parseRouteViews: VIEWS, go: go, slugOf: slugOf, parseRoute: parseRoute, openPanel: openPanel, closePanel: closePanel, PW: PW,
    FILE: FILE, FILTERS: FILTERS, filterOf: filterOf, catalogState: catalogState, outlineState: outlineState, stuckFix: stuckFix, leversOf: leversOf, COLUMNS: COLUMNS, CSS: CSS, _state: S,
    _reset: function () { unembed(); cache = null; VIEW.M = null; S.filter = "all"; S.view = ""; S.platform = ""; S.district = ""; S.q = ""; S.sort = null; S.open = null; S.panel = null; S.cause = null; S.pane = null; S.rowsOnly = false; S.pw = PW.start; PROGS = {}; OUTS = {}; DRILL = {}; DOPEN = {}; }
  };
})();
