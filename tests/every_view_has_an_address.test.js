// Every COBI view a person can switch to inside a tab has an address (SkyJujube, 2026-11-04).
//
// Asked in session, 2026-11-04: "make sure that the sign in link from the emails takes the user back to the view they
// logged in from", then "Should remember to make that fix on all COBI views". A magic link opens a new browser tab, so
// only the address survives the trip. Each tab with more than one view (1) opens the view its address names as a
// visit starts (CPL_SESSION.arrival) and (2) reports the view it shows (CPL_SESSION.viewAddress), as the address (1)
// opens. Only the address carries a view; nothing is stored, so tabs still never remember a filter across visits.
//
// WHAT THIS GUARDS:
//   (A) the keeper's arrival(): the parts after the tab, decoded; null for another tab, a bare tab or a sign-in link;
//   (B) ⭐ every tab below registers both halves under its own id. A tab added to COBI with views joins this list;
//   (C) ⭐ any file that reads an arrival also reports a view, so a new view cannot skip half the pair;
//   (D) no tab writes a view into browser storage for this (the address is the only carrier).
//
// Run from repo root: `npm test` (or `node tests/every_view_has_an_address.test.js`).
const fs = require("fs");
const { JSDOM } = require("jsdom");

const results = [];
function check(name, cond, why) { results.push([name, !!cond, why]); }
const SESSION = fs.readFileSync("cpl_session.js", "utf8");

/* Each tab with views: its id and the module(s) holding the pair. The six Commons tabs reported first (#2775) and
   read their own sub-addresses through routeFromHash, so for them (C) asks only the report. */
const TABS = [
  ["exhibits", ["exhibits.js"]], ["program-requirements", ["program_requirements.js"]],
  ["coci-lookup", ["coci_lookup.js"]],
  ["letters", ["comms.js"]], ["implementation-funding", ["cpl_funding.js"]], ["csm-workspace", ["csm_workspace.js"]],
  ["tmc-builder", ["tmc_builder.js"]], ["exhibit-adoption", ["statewide_interactive.js"]], ["cip-crosswalk", ["cip_crosswalk.js"]],
  ["memory", ["cpl_memory.js"]], ["raci", ["raci.js"]], ["map-users", ["map_users.js"]], ["sierra-training", ["sierra_training.js"]],
  ["cpl-pathways", ["cpl_pathways.js", "cpl_pathways_front.js", "cpl_pathways_guide.js", "cpl_pathways_search.js", "cpl_pathways_requests.js", "cpl_pathways_partner.js", "cpl_pathways_college.js", "cpl_pathways_way.js", "cpl_pathways_certs.js", "cpl_pathways_course.js", "cpl_pathways_list.js", "cpl_pathways_sent.js", "cpl_pathways_taught.js", "cpl_pathways_credential.js", "cpl_pathways_school.js", "cpl_pathways_mine.js", "cpl_pathways_occupations.js", "cpl_pathways_briefing.js"]], ["cpl-news", ["cpl_news.js"]],
  ["nc-learning-partners", ["nc_learning_partners.js"]], ["gr-priorities", ["gr_priorities.js"]], ["commons", ["commons.js"]],
  ["map-data-quality", ["map_data_quality.js", "map_cleanup_views.js"]], ["admin", ["admin.js"]],
  ["activities-projects", ["dashboard_filters.js"]], ["contracts", ["contracts.js"]], ["map-queue", ["map_team_queue.js"]],
  ["first-light", ["first_light_tab.js"]], ["library", ["library.js"]], ["cpl-stories", ["cpl_stories.js"]]
];
const READS_OWN_ROUTE = { "exhibits": 1, "program-requirements": 1, "coci-lookup": 1, "letters": 1, "library": 1 };

(function () {
  // ── (A) the keeper ───────────────────────────────────────────────────────
  function at(hash) {
    const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://example.org/index.html" + hash, runScripts: "outside-only" });
    const w = dom.window, bag = () => { const o = {}; return { getItem: (k) => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v); }, removeItem: (k) => { delete o[k]; } }; };
    Object.defineProperty(w, "localStorage", { value: bag(), configurable: true });
    Object.defineProperty(w, "sessionStorage", { value: bag(), configurable: true });
    w.fetch = () => Promise.resolve({ ok: false, status: 400 });
    w.eval(SESSION);
    return w;
  }
  check("(A) ⭐ the parts after the tab", JSON.stringify(at("#csm-workspace/due").CPL_SESSION.arrival("csm-workspace")) === '["due"]');
  check("(A) several parts, decoded", JSON.stringify(at("#cpl-pathways/college/Santa%20Ana%20College").CPL_SESSION.arrival("cpl-pathways")) === '["college","Santa Ana College"]');
  check("(A) a bare tab has no view", at("#csm-workspace").CPL_SESSION.arrival("csm-workspace") === null);
  check("(A) another tab's address is not this tab's", at("#csm-workspace-old/due").CPL_SESSION.arrival("csm-workspace") === null);
  check("(A) a sign-in link is never a view", at("#access_token=x.y.z").CPL_SESSION.arrival("access_token=x.y.z") === null);

  // ── (B), (C), (D) every tab ──────────────────────────────────────────────
  TABS.forEach(function (t) {
    const id = t[0], srcs = t[1].map((f) => fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "");
    const all = srcs.join("\n");
    const reports = new RegExp("CPL_SESSION\\.viewAddress\\(\\s*(?:[\"']" + id.replace(/-/g, "\\-") + "[\"']|[A-Z_]+)").test(all);
    const reads = READS_OWN_ROUTE[id] || new RegExp("CPL_SESSION\\.arrival\\(\\s*(?:[\"']" + id.replace(/-/g, "\\-") + "[\"']|[A-Z_]+)").test(all);
    check("(B) ⭐ " + id + " reports the view it shows", reports, t[1].join(", "));
    check("(B) ⭐ " + id + " opens the view its address names", reads, t[1].join(", "));
    check("(D) " + id + " keeps no view in browser storage for the return",
      !/(local|session)Storage\.setItem\([^)]*(?:view_?addr|return_?view|cpl_view)/i.test(all));
  });
  // (E) CPL Pathways (Sam, 2026-12-27): the bare address is its front page, #cpl-pathways/guide is Sierra's guide, and each
  // list of the whole state has its own. A search is /search/<words> and a college's page /college/<name>, each with its
  // List at /programs; the page as its own staff read it is at /mine, and its occupations at /occupations. A credential's page is at /credential/<title>, with its college before it. The schools are at /schools, and one school's classes at /schools/<School>. The team's requests are at /requests, and a partner's own path at /partner/<name>. A program's page is at its control number, and each stop of its pathway without a record of its own
  // adds its word (/before, /apprenticeship, /bachelor, /career). A course of it is /course/<code>, Get credit /credit after
  // either, the list to take along /list, and, after a course, Request Adopt /adopt and what follows it /sent. The round
  // trips are in tests/cpl_pathways_address.test.js, _front, _guide, _search, _college, _way and _sent; the views write no
  // address themselves, so there is one writer.
  const PATHS = fs.readFileSync("cpl_pathways.js", "utf8"), PVIEWS = ["frame", "front", "guide", "search", "college", "way", "course", "list", "sent", "credential", "school", "mine", "occupations", "briefing"].map((f) => fs.readFileSync("cpl_pathways_" + f + ".js", "utf8")).join("\n");
  check("(E) ⭐ cpl-pathways/guide opens from its arrival and reports its address",
    /spot = plan\.words\.guide \? "guide" : any \? "list" : "front";/.test(PATHS) && /if \(\/\^\(front\|guide\)\$\/\.test\(viewUp\(\)\)\) return "cpl-pathways" \+ \(spot === "guide" \? "\/guide" : ""\);/.test(PATHS));
  check("(E) ⭐ a search, a college's page and the List of each open from their addresses and report themselves",
    /pickedCollege = plan\.college \|\| "";/.test(PATHS) && /openList\(pickedCollege, \{ words: plan\.search, f: plan\.f, [^}]*list: !!plan\.words\.programs \}, true\);/.test(PATHS)
    && /if \(pickedCollege\) p\.push\("college", pickedCollege\);/.test(PATHS) && /return \["search", q\]\.concat\([^;]*L\.list && viewOf\("search"\) \? \["programs"\] : \[\]\);/.test(PATHS));
  check("(E) ⭐ a credential's page, and a school's own route on it, open from their addresses and report themselves",
    /openList\(pickedCollege, \{[^}]*cred: plan\.credential, school: plan\.school,/.test(PATHS)
    && /if \(w === "class" && v && plan\.credential\) \{ plan\.school = v; i\+\+; continue; \}/.test(PATHS)
    && /if \(L\.cred\) return \["credential", L\.cred\]\.concat\(L\.school \? \["class", L\.school\] : \[\]\);/.test(PATHS));
  check("(E) ⭐ a college's page as its own staff read it, and its occupations, open from their addresses and report themselves",
    /if \(plan\.words\.staff && !plan\.record && !plan\.pathway\) asStaff\(\);/.test(PATHS) && /if \(viewUp\(\) === "college" && checksShow\(\)\) p\.push\("mine"\);/.test(PATHS)
    && /if \(L\.lens === "jobs"\) return \["occupations"\]\.concat\(filterOn\(L\) \|\| \[\]\);/.test(PATHS));
  const WAYS = fs.readFileSync("cpl_pathways_way.js", "utf8");
  check("(E) ⭐ a stop of a pathway opens from its address and reports itself",
    /if \(\/\^\(before\|apprenticeship\|bachelor\|career\)\$\/\.test\(w\) && plan\.record\) plan\.at = w;/.test(PATHS) && /if \(wayAt\) p\.push\(wayAt\);/.test(PATHS)
    && ["before", "apprenticeship", "career"].every((s) => WAYS.includes('{ stop: "' + s + '" }')) && /h && !p\.control \? \{ stop: l \}/.test(WAYS));
  check("(E) ⭐ a course, Get credit, the list, Request Adopt and what follows it open from their addresses and report themselves",
    /if \(w === "course" && v\) \{ plan\.course = v; i\+\+; continue; \}/.test(PATHS) && /if \(\/\^\(credit\|list\|adopt\|sent\)\$\/\.test\(w\)\) plan\[w\] = true;/.test(PATHS)
    && /if \(part\.course\) p\.push\("course", part\.course\);/.test(PATHS) && /\["credit", "list", "adopt", "sent"\]\.forEach\(function \(w\) \{ if \(part\[w\]\) p\.push\(w\); \}\);/.test(PATHS));
  check("(E) the views keep no view, answer, tick or college in browser storage, and write no address", !/(local|session)Storage|location\.hash\s*=/.test(PVIEWS)
    && (PVIEWS.match(/(push|replace)State\([^;]*;/g) || []).every((x) => /, location\.href\);$/.test(x)));
  // (E) a Library piece (Sam, 2026-12-10): #library/piece/<id> opens the List with the piece in the bar, and the tab
  // reports it while the piece is open. The round trip is in tests/library_piece_address.test.js.
  const LIB = fs.readFileSync("library.js", "utf8");
  check("(E) ⭐ library/piece/<id> opens from its address and reports itself",
    /h\[1\] !== "piece"/.test(LIB) && /state\.arrivePiece = pieceFromHash\(\);/.test(LIB) && /return \(r \? \(inDraftView\(r\) \? draftHash\(r\) : pieceHash\(r\)\) : viewHash\(state\.view\)\)\.replace/.test(LIB));
  // A piece's draft (Sam, 2026-12-12, S801 item 4): #library/piece/<id>/draft opens its newest draft in the section and
  // reports itself; the round trip is in tests/library_s801_fixes.test.js.
  check("(E) ⭐ library/piece/<id>/draft opens from its address", /state\.arriveDraft = draftFromHash\(\);/.test(LIB) && /function draftHash\(r\) \{ return pieceHash\(r\) \+ "\/draft"; \}/.test(LIB));
  // (E) a My CPL Stories audience gallery (S839, item G): #cpl-stories/cards/<audience> opens the Cards gallery on that
  // audience and reports itself while it shows; the round trip is in tests/cpl_stories_org_audience.test.js.
  const STORIES = fs.readFileSync("cpl_stories.js", "utf8");
  check("(E) ⭐ cpl-stories/cards/<audience> opens from its address and reports itself",
    /state\.aud = state\.view === "cards" && a\[1\] && AUD_RE\.test\(a\[1\]\) \? a\[1\] : "";/.test(STORIES) &&
    /return TAB \+ "\/cards" \+ \(state\.aud \? "\/" \+ encodeURIComponent\(state\.aud\) : ""\);/.test(STORIES));
  // (E) the Commons' sub-views (#commons/lists, #collect, #3215): commons.js opens each from its arrival and
  // reports its address; the round trip itself is in tests/commons_ase.test.js (the Credentials list's rows) and tests/commons_data.test.js.
  const COMMONS = fs.readFileSync("commons.js", "utf8");
  check("(E) ⭐ commons/lists opens from its arrival and reports its address, and the retired commons/ase leads to it",
    /a\[0\] === "lists"/.test(COMMONS) && /CPL_CANONICAL_LISTS\.address\(\) : "commons\/lists"/.test(COMMONS)
    && /a\[0\] === "ase"\) return "commons\/lists\/credentials\//.test(COMMONS));
  const OLDAT = require("../commons_addresses.js"), TABSJS = fs.readFileSync("commons_addresses.js", "utf8") + "\n" + fs.readFileSync("tabs.js", "utf8");
  check("(E) ⭐ a Common Subjects Reference bookmark rewrites to #commons/lists/subjects",
    OLDAT.lands("#canonical-subj4/list") === "#commons/lists/subjects" && /A\.lands\(location\.hash\)/.test(TABSJS));
  check("(E) ⭐ a Common CR Reference bookmark rewrites to #commons/lists/crs, and a queue filter keeps its place",
    OLDAT.lands("#cr-reference/open") === "#commons/lists/crs/open" && OLDAT.lands("#cr-reference/progress") === "#commons/lists/crs");
  check("(E) ⭐ #commons/lists/subjects is the Subjects list address",
    /LISTS\.tab/.test(COMMONS) && /commons\/lists/.test(fs.readFileSync("commons_canonical_lists.js", "utf8")));
  check("(E) the retired CSR tab is gone from both HTMLs",
    ["index.html", "CPL_Dashboard.html"].every((f) => fs.readFileSync(f, "utf8").indexOf('data-tab="canonical-subj4"') < 0));
  /* #3533: the collection view moved from #commons/data to #collect (tabs.js folds it into this tab and rewrites the old
     address); commons.js opens #collect and the old data word from the arrival, and reports commons/collect/... */
  check("(E) ⭐ collect opens from its arrival and reports its address",
    /a\[0\] === "data"/.test(COMMONS) && /\(\?:commons\\\/\)\?collect/.test(COMMONS)
    && /"commons\/" \+ \(window\.CPL_COMMONS_DATA \? CPL_COMMONS_DATA\.address\(\) : "collect"\)/.test(COMMONS));
  // (E) slice 2 of #3215: a college's side panel has an address too, #collect[/<filter>]/college/<slug>. commons.js
  // hands the data view the whole rest of its arrival (not only the filter), and the view names the college in its report.
  const DATAJS = fs.readFileSync("commons_data.js", "utf8");
  check("(E) ⭐ collect hands its view the whole arrival, so a college's panel opens from its address",
    /DATA\.filter = cm \? cm\[1\] \|\| "" : a\.slice\(1\)\.join\("\/"\)/.test(COMMONS) && /"\/college\/" \+ slugOf\(c\)/.test(DATAJS) && /p\[0\] === "college"/.test(DATAJS));
  // (E) slice 3 of #3215: the data dictionary and the API checklist are views of their own, #collect/dictionary and
  // #collect/apis: the view reads them first from the arrival and names them in its report; the catalog platform
  // filter lives in the address too (platform/<key>). The round trips are in tests/commons_data.test.js (10).
  check("(E) ⭐ collect/dictionary and collect/apis open from their arrival and report themselves",
    /dictionary: "The data dictionary", apis: "The API checklist"/.test(DATAJS) && /if \(p\[0\] && own\(VIEWS, p\[0\]\)\) \{ out\.view = p\[0\]/.test(DATAJS) && /if \(S\.view\) return "collect\/" \+ S\.view/.test(DATAJS));
  // S648: the district roll-up is a view of its own (#collect/districts), and a district's colleges open at
  // #collect/district/<slug>; the round trips are in tests/commons_data_controls.test.js (districts 2, 3).
  check("(E) ⭐ collect/districts opens from its arrival, and a district's colleges carry it in the address",
    /districts: "Colleges by district"/.test(DATAJS) && /"\/district\/" \+ district/.test(DATAJS) && /p\[i\] === "district"/.test(DATAJS));
  // S649: Colleges with collected SLOs is a view of its own (#collect/slos); each link opens the side panel at an
  // address of its own (.../college/<slug>/<pane>[/<key>], or a view's source at <view>/source/<key>); the round trips
  // are in tests/commons_data_controls.test.js (panes).
  check("(E) collect/slos and every pane of the side panel carry their address",
    /slos: "Colleges with collected SLOs"/.test(DATAJS) && /function paneRoute\(p\)/.test(DATAJS) && /if \(own\(PANES, w\)\) \{ out\.pane =/.test(DATAJS));
  check("(E) collect carries its catalog platform in the address", /"\/platform\/" \+ platform/.test(DATAJS) && /p\[i\] === "platform"/.test(DATAJS));
  // Hand it over in place (2026-11-20, commons_handover.js): a course's panel opens over the lists from #commons/course/<control number>,
  // the Collect detail view (Sam, 2026-12-03, 6:58 AM PT) from #commons/bar/<tab>[/college/<slug>], and a college's hand-over pane inside it.
  // The round trips are in tests/cc_one_view.test.js and tests/commons_handover.test.js.
  check("(E) ⭐ commons/course/<control number> opens from its arrival and reports its address",
    /a\[0\] === "course" \? String\(a\[1\]/.test(COMMONS) && /return OVER\.course \? "commons\/course\/" \+ OVER\.course : OVER\.bar;/.test(COMMONS));
  check("(E) ⭐ commons/bar/<tab> opens from its arrival and reports its address",
    /a\[0\] === "bar" \? "commons\/bar\/"/.test(COMMONS) && /if \(LISTS\.on\) return overAddress\(\) \|\| listsAddress\(\);/.test(COMMONS));
  // The old Subjects page is gone (retirement item 14 of docs/reference/commons_views_retirement_plan.md): every address it had opens a list of
  // College Collections, from one row of commons_addresses.js. Each landing is in tests/old_addresses_land.test.js.
  const lands = require("../commons_addresses.js").lands, HAD = ["", "/all", "/mq", "/held", "/statewide", "/disagree", "/noncredit", "/rapid", "/cerritos", "/cerritos/MATH"];
  check("(E) ⭐ commons/subjects and every view it had open a list of College Collections",
    HAD.every((v) => /^#commons\/lists\/(subjects|local_codes|noncredit_titles)/.test(lands("commons/subjects" + v) || "")), HAD.map((v) => lands("commons/subjects" + v)).join(" "));
  const LISTSJS = fs.readFileSync("commons_canonical_lists.js", "utf8");
  check("(E) ⭐ commons/lists[/<tab>] opens from its arrival and reports its address",
    /a\[0\] === "lists"/.test(COMMONS) && /CPL_CANONICAL_LISTS\.address\(\) : "commons\/lists"/.test(COMMONS)
    && /return "commons\/lists\/" \+ tab \+ tail/.test(LISTSJS)
    && /state\.queueFilter/.test(LISTSJS));
  check("(E) a college's hand-over pane carries its address", /handover: 0/.test(DATAJS) && /p\.k === "handover"/.test(DATAJS));
  // #3310: a module beside commons_data.js adds its views to VIEWS, so each opens from #collect/<view> by the
  // same parser; Data elements and sharing is the first (#collect/sharing). The round trip is in
  // tests/commons_data_sharing.test.js (6).
  const SHARE = fs.readFileSync("commons_data_sharing.js", "utf8");
  check("(E) ⭐ collect/sharing (and any module's view) joins VIEWS, so it opens from its arrival and reports itself",
    /if \(!own\(VIEWS, k\)\) VIEWS\[k\] = x\.views\[k\]/.test(DATAJS) && /views: \{ sharing: TITLE \}/.test(SHARE));
  // #3310 item 5: the statewide integration view, #collect/integrations, by the same hook; the round trip is in
  // tests/commons_data_integrations.test.js (4).
  const INTEG = fs.readFileSync("commons_data_integrations.js", "utf8");
  check("(E) ⭐ collect/integrations joins VIEWS through the module hook, so it opens from its arrival",
    /views: \{ integrations: TITLE \}/.test(INTEG) && /"commons_data_integrations\.js", "CPL_CDC_INTEGRATIONS"/.test(DATAJS));
  // #3360: the ETA clock, #collect/eta, by the same hook (a preview: in no menu yet); the round trip is in
  // tests/commons_eta_clock.test.js (3).
  const ETA = fs.readFileSync("commons_eta_clock.js", "utf8");
  check("(E) ⭐ collect/eta joins VIEWS through the module hook, so it opens from its arrival",
    /ext\.views\[VIEW_KEY\] = TITLE/.test(ETA) && /var VIEW_KEY = "eta"/.test(ETA) && /"commons_eta_clock\.js", "CPL_COMMONS_ETA"/.test(DATAJS));
  const files = fs.readdirSync(".").filter((f) => /\.js$/.test(f) && f !== "cpl_session.js");
  files.forEach(function (f) {
    const s = fs.readFileSync(f, "utf8");
    if (/CPL_SESSION\.arrival\(/.test(s)) check("(C) ⭐ " + f + " reads an arrival, so it reports a view too", /CPL_SESSION\.viewAddress\(/.test(s));
  });

  let pass = 0;
  for (const [n, ok, why] of results) {
    console.log((ok ? "PASS" : "FAIL") + "  " + n + (!ok && why ? "  — " + why : ""));
    if (ok) pass++;
  }
  console.log(`\n${pass}/${results.length} checks passed`);
  process.exit(pass === results.length ? 0 : 1);
})();
