/* college_briefing.js — the college-facing half of the action engine.
 *
 * The MAP Team Queue (map_team_queue.js) answers "what is waiting on ME?" and
 * leads with AGE. This answers the college's question — "what should I do
 * next?" — and leads with OPPORTUNITY. Same engine shape, opposite framing.
 *
 * Three rules this file exists to keep:
 *
 *  1. STRATEGIES ARE SOURCED, NEVER PASTED. The action library is written by
 *     the team in Supabase `cpl_funding_config`, not by a session. We walk
 *     EVERY project in that config (today: cpl-implementation / the $35M IFM;
 *     later: the $50k ESS 25-82 program, which Sam is adding), so a new
 *     funding program's strategies appear here with no code change.
 *
 *  2. A PROGRAM WE COULD NOT READ IS NAMED, NOT SKIPPED. If a project exists
 *     but does not match the shape we understand, it lands in `unread` and the
 *     page says so. Silently rendering nothing is how "not in this dataset"
 *     becomes "zero" — the failure this project keeps re-learning.
 *
 *  3. A STRATEGY WE CANNOT MEASURE SAYS SO. Only some strategies map onto
 *     state we actually hold. Those render as a FRACTION (a checkmark taught
 *     colleges that uploading was the finish line). The rest render as plain
 *     advice marked "not measured here" — never as 0, never as done.
 *
 * Measured strategies are matched by a stable substring of the team's own
 * wording. If the team edits that wording, the match degrades to "not
 * measured" rather than attaching a number to the wrong strategy — the safe
 * direction, and asserted in tests/college_briefing.test.js.
 */
(function () {
  "use strict";

  var SUPABASE_URL = "https://hvuwhnbuahrtptokpqfh.supabase.co";
  // The public key comes from cpl_api.js, which the page loads first. Without that file a call carries no key and is refused.
  function apiHeaders(token, extra) { var A = window.CPL_API; return A ? A.headers(token, extra) : (extra || {}); }
  var REST = SUPABASE_URL + "/rest/v1";

  // Sam's answer, 2026-08-09: Scenario 1, Year 1. Kept as parameters rather
  // than inlined so changing his mind is a one-line edit, not a rewrite.
  var SCENARIO = "Scenario 1";
  var YEAR = "1";
  /* The one project the funding box on this tab actually models — the money
   * comes from CPL_FUNDING_TAB, which is scoped to it. Its strategies nest
   * inside the funding priorities; ANY OTHER project keeps its own section,
   * so a program the team adds later still appears with no code change. */
  var IMPL_PROJECT = "cpl-implementation";

  // ⚠ THERE WAS A "Your role" PICKER HERE AND IT DID NOTHING (removed
  // 2026-08-17). Six options — Anyone at the college / CPL Coordinator /
  // Counselor / Admissions & Records / Veterans Services / Dean-Administrator —
  // wired to `state.role`, which was assigned on change and READ NOWHERE. Every
  // pick re-rendered the tab and changed not one word of it.
  //
  // That made it worse than clutter: it is a control that PROMISES the page
  // will speak to your job and then silently doesn't, sitting inches above the
  // "I'm a…" chips, which ask the same question and genuinely change Sierra's
  // answer. Two role pickers, one of them a decoy. The chips are the role
  // picker now (cpl_chat.js AUDIENCES).
  //
  // If per-role briefing content is ever wanted, build it against the chips'
  // audience value — do not restore a second, parallel notion of "role".

  /* ── The scope a visitor is here for (Sam, 2026-08-17) ─────────────────────
   * The tab used to open on a title and two dropdowns. It now opens on ONE
   * question — who are you here as — and curates the second list from the
   * answer.
   *
   * ⚠ STRONG WORKFORCE IS LIVE SINCE 2026-09-17; ACADEMIC SENATE IS NOT.
   * The consortium roster is `swp_region_data.js` (117 colleges, 9 regions,
   * resolved from `map_colleges.swp_region`). ASCCC areas A–D exist since
   * 2026-09-24 as college_lookup.js `ascccArea` (provisional, accepted by Sam as
   * the working map; MAP's own export replaces it later) — this scope is not
   * wired to that field yet, so it stays off with its reason.
   *
   * ⚠ THE REGION DATA WE HOLD ELSEWHERE IS A THIRD SCHEME — do not be tempted.
   * `college_geo.region` (Supabase, 120 colleges) is a hand-authored ~10-way
   * macro-region built for Sierra's "which colleges NEAR me" ranking
   * (chatbox/_seed_college_geo.py says so in its docstring). It DISAGREES with
   * the consortia: measured 2026-09-17, its "Bay Area" holds 23 colleges where
   * the consortium has 28, because Strong Workforce puts Monterey, Santa Cruz
   * and San Benito counties in the Bay and the proximity scheme puts them in
   * Central Coast. Behind this label it would mis-group a college's peers in a
   * view people act on — silently, since 23 names look like a complete list.
   *
   * ⚠ THIS BUTTON STAYED OFF FOR A DAY AFTER ITS DATA ARRIVED, still reading
   * "not yet in an export we hold" while the roster sat committed beside it and
   * the crosswalk generator already read it. A disabled control does not notice
   * that its prerequisite landed. When `senate` gets its roster, flip it here in
   * the same change that commits the data. */
  var SCOPES = [
    { k: "college",   label: "My college",                    ready: true },
    { k: "district",  label: "My district",                   ready: true },
    { k: "swp",       label: "My Strong Workforce region",    ready: true },
    { k: "senate",    label: "My Academic Senate region",     ready: false,
      why: "The area list exists (provisional, in college_lookup.js); this scope is not wired to it yet." },
    { k: "statewide", label: "Statewide",                     ready: true }
  ];
  // Scopes that need a second pick. Statewide is the whole set, so it does not.
  function scopeNeedsEntity(k) {
    return k === "college" || k === "district" || k === "swp";
  }
  var SCOPE_KEY = "cplMyCollegeScope.v1";

  // Every collapsible section on the tab, so Expand all / Collapse all can act
  // on the set rather than on whatever happens to be in the DOM. `sierra` is
  // deliberately IN this list — Sam chose the literal reading: Collapse all
  // closes everything, Sierra included. A control that silently exempts one
  // section teaches people it is broken.
  var SECTION_IDS = ["sierra", "start", "opps", "stand", "waiting", "types", "courseshare",
                     "tier", "funding", "advice", "contacts", "resources"];

  var state = {
    college: null, data: null, loading: false, error: null, loadedSignedIn: null,
    // The college's own expenditure reports (the Reporting box's college half,
    // S308): idle | signedout | loading | ready | error, the rows
    // cpl_funding_my_reports() returned, and the session they were read for.
    myReports: "idle", myRows: null, myToken: null, myEmail: null,
    // Which of SCOPES the visitor picked, and — for the scopes that need one —
    // the entity within it. `college` above stays the college-scope selection
    // because everything downstream of it keys on the college NAME.
    scope: null,
    // A choice another tab handed over (restoreScope()), offered as a shortcut on
    // the scope question and read by nothing else. Never seeds `scope`/`college`;
    // the tab always asks first (Sam, 2026-08-21).
    remembered: null,
    // Per-college detail, fetched on selection rather than up front — 123
    // colleges' worth of credential rows is not worth loading to show one.
    detail: null, detailFor: null, detailLoading: false, detailError: null,
    // District filter for the college picker (from the funding roster, which
    // carries a district per college). "" = every college.
    district: "",
    /* The Strong Workforce consortium, by CODE (`Bay`, `IE/D`). Serves two
     * jobs deliberately: it IS the entity when the scope is `swp`, and it is an
     * optional narrowing on the college picker — which is what a facilitator
     * running a consortium meeting actually needs, so she can flip between the
     * region's colleges rather than hunting all 120 by name. */
    swpRegion: "",
    swp: "idle",      // idle | loading | ready | error
    swpData: null,
    // Which collapsible sections the reader has opened, by section id. Sam,
    // 2026-08-12: Sierra AI is the tab; everything under it opens on demand.
    // Held in state rather than read off the DOM because render() rewrites
    // innerHTML — a <details open> that lived only in the markup would snap
    // shut every time the district or college picker changed.
    // Sierra starts OPEN (Sam, 2026-08-17: collapsible but expanded by default);
    // everything else opens on demand. Seeded here rather than in the markup so
    // "expanded by default" survives the first render() rewrite.
    open: { sierra: true },
    // The funding model. Two stages on purpose: the ROSTER (cpl_funding_data.js,
    // ~49KB) powers the district picker as soon as the tab opens; the MODEL
    // (cpl_funding.js, ~370KB) is pulled only when a college is chosen and
    // there is actually a money box to fill.
    roster: "idle",   // idle | loading | ready | error
    funding: "idle",  // idle | loading | ready | error
    // The daily tier classification (live_metrics.json). Its own status field
    // rather than a bare `live == null` check: null is also the FAILED-read
    // value, and a loader keyed on nullness would either never run or run
    // forever depending on how the field was initialised.
    liveState: "idle", // idle | loading | ready | error
    live: null,
    /* The occupation opportunity register — one file per Strong Workforce
     * region (regional_cpl_opportunity_<slug>.js, 120–480KB on the wire). Precomputed rather
     * than matched live: kb/_build_regional_cpl_opportunity.py runs ~20 seconds
     * PER COLLEGE, and the whole point of this section is that someone can flip
     * between colleges in front of a room. Pulled on first open of the section,
     * not on tab open — most visits never scroll to it — and only the picked
     * college's region.
     * ⚠ Its own status field, not a bare `opps == null` check: null is also the
     * failed-read value (see liveState above for the same reasoning). */
    oppsState: "idle", // idle | loading | ready | error | noregion
    opps: null,
    // The region code whose file `opps` holds, or is loading. "" = the picked
    // college belongs to no consortium (Calbright).
    oppsRegion: null,
    // Priority buckets the reader has filtered to. Empty = show everything.
    // Held in state so a render() rewrite does not drop the filter, but the
    // filter itself acts on the DOM — see wireOpps().
    oppsFilter: [],
    // The 2-digit CIP sector the reader has narrowed to; "" is every sector and
    // "none" is the rows whose matched programs carry no CIP. Sam's word for
    // this level is "CIP Sector" — cip_crosswalk.js uses it for the same thing.
    oppsCip: ""
  };

  /* The view a sign-in link returns to (cpl_session.js viewAddress); the address arrive() below opens.
     college-briefing (the scope question) · college-briefing/<college|district|swp|statewide> (the scope, before its
     second pick) · college-briefing/college/<college> · college-briefing/district/<district> ·
     college-briefing/swp/<region code>, each name encoded. A college picked under a district or region narrowing
     returns as the college alone. The address is the only carrier: nothing here is stored (Sam, 2026-10-21). */
  if (window.CPL_SESSION && CPL_SESSION.viewAddress) CPL_SESSION.viewAddress("college-briefing", function () {
    var s = state.scope;
    if (!s && state.college) s = "college";
    if (!s) return "college-briefing";
    var name = s === "college" ? state.college : s === "district" ? state.district : s === "swp" ? state.swpRegion : "";
    return "college-briefing/" + s + (name ? "/" + encodeURIComponent(name) : "");
  });
  /* The scope an address names, waiting for the lists its name is checked against (the colleges, the district
     roster, the consortium roster). Held in memory for this visit only. */
  var pendingArrival = null;
  /* The address this visit already opened. A phrase unlock or a sign-out re-fires cpl-tab-activated on the same
     address, and opening it again would undo a college picked since; visiting another tab ends the visit. */
  var arrivedFrom = null;
  window.addEventListener("cpl-tab-activated", function (e) {
    if (e && e.detail && e.detail.tab !== "college-briefing") arrivedFrom = null;
  });
  function arrive() {
    var h = String(location.hash || "");
    if (h === arrivedFrom) return false;
    arrivedFrom = h;
    var a = window.CPL_SESSION && CPL_SESSION.arrival ? CPL_SESSION.arrival("college-briefing") : null;
    var known = a && SCOPES.some(function (s) { return s.k === a[0] && s.ready; });
    pendingArrival = known ? { scope: a[0], name: a[1] || "" } : null;
    return !!pendingArrival;
  }
  /* Opens the pending scope once its list is read: a name the list does not hold opens the scope's own question,
     which is where a stale link should land. Draws into the tab's own root, never a CPL Pathways host (the roster
     may have been asked for by one). True when it drew; false while a list the name needs is still loading. */
  function ownRoot() { return document.getElementById("college-briefing-root"); }
  function applyArrival() {
    var p = pendingArrival, root = ownRoot();
    if (!p || !root || state.loading) return false;
    var dataDone = !!state.data || !!state.error;
    if (p.scope === "college" && p.name && !dataDone) return false;
    if (p.scope === "district" && p.name && (!dataDone || state.roster === "idle" || state.roster === "loading")) return false;
    if (p.scope === "swp" && p.name && (state.swp === "idle" || state.swp === "loading")) return false;
    pendingArrival = null;
    var name = "";
    if (p.scope === "college" && p.name) {
      var k = choiceKey(p.name), names = (state.data && state.data.colleges) || [];
      for (var i = 0; i < names.length; i++) if (choiceKey(names[i]) === k) { name = names[i]; break; }
    } else if (p.scope === "district" && p.name) {
      var dIdx = districtIndex((state.data && state.data.colleges) || []);
      if (dIdx && dIdx[p.name]) name = p.name;
    } else if (p.scope === "swp" && p.name) {
      if (swpColleges(p.name).length) name = p.name;
    }
    // The address replaces any earlier pick and narrowing, as a shared choice does.
    state.college = null; state.detail = null; state.detailFor = null; state.detailError = null;
    state.district = p.scope === "district" ? name : "";
    state.swpRegion = p.scope === "swp" ? name : "";
    if (p.scope === "college" && name) { state.scope = "college"; selectCollege(name, root); }
    else setScope(p.scope, root);
    return true;
  }

  // MAP's six CPL types, in the order a coordinator thinks about them, with the
  // plain-language name beside MAP's own. Apprenticeship is deliberately NOT
  // here: MAP has no such type, so a type filter returns 0 and reads as "we do
  // none" — it is sourced from apprenticeship_credits instead.
  var CPL_TYPES = [
    { key: "Industry Certification", label: "Industry Certifications" },
    { key: "Credit By Exam",         label: "Credit by Exam" },
    { key: "Standardized Assessment", label: "Standardized Assessment" },
    { key: "Military",               label: "Military" },
    { key: "Portfolio Review",       label: "Portfolio Review" },
    { key: "Other",                  label: "Other" }
  ];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* ── Auth ──────────────────────────────────────────────────────────────────
   * ⚠ THIS TAB SPENT ITS WHOLE LIFE READING A STORAGE KEY NOTHING WRITES.
   * `getSession()` read `localStorage.cpl_team_session` — a string that appeared
   * EXACTLY ONCE in the repo, here, as this read. No module, no sign-in flow and
   * no test ever set it, so it returned null for every visitor, always.
   *
   * That alone is inert. What made it a defect is the pair of consequences:
   *
   *   1. The reviewer session was never seen. The canonical key is `cpl_sb`,
   *      which cpl_session.js (the keeper, #1205) holds continuously fresh for
   *      the other 25 modules. This tab did not read it, so the keeper could not
   *      help it — a magic-link reviewer was, to this file, a logged-out guest.
   *   2. The team phrase never reached the server. `signedIn()` checked
   *      `cpl_team_pass` SEPARATELY, so a phrase holder rendered the tab, but
   *      authHeaders() built its headers from the (always null) session and
   *      attached no `x-team-pass`.
   *
   * Every gated read therefore went out bearing the bare anon key. The gates are
   * `is_allowed_reviewer() OR team_pass_ok()` and BOTH were false, and an
   * RLS-filtered SELECT is not an error — PostgREST answers 200 with `[]`. So
   * map_college_credit_summary, map_college_cr_unit, map_college_goal2 and
   * map_college_contacts all came back as empty arrays that are indistinguishable
   * from "this college has nothing", on every college, for everyone. The public
   * reads beside them (map_colleges, chatbox_credentials, cpl_funding_config)
   * kept working, which is why the tab looked healthy while every MAP figure on
   * it was blank. Sam: "I think all the colleges are coming up blank on this."
   *
   * Fixed by DELEGATING to the two shared modules rather than writing a
   * fourteenth copy of the auth dance — same reasoning as the keeper itself.
   * The inline fallbacks cover a standalone mount (tests, or a load order where
   * this file evaluates first); they read the same canonical keys. */
  var TEAM_PASS_KEY = "cpl_team_pass";
  function isValidJwt(t) {
    return typeof t === "string" && t.split(".").length === 3 && t.length > 40;
  }
  function getSession() {
    // 1. Reviewer magic-link session, via the keeper — it owns `cpl_sb` and
    //    renews it, so asking it is what makes this tab benefit from #1205/#1207.
    try {
      var k = window.CPL_SESSION && window.CPL_SESSION.get();
      if (k && isValidJwt(k.access_token)) {
        return { access_token: k.access_token, email: k.email || "(reviewer)" };
      }
    } catch (e) { /* keeper absent — fall through */ }
    try {
      var raw = localStorage.getItem("cpl_sb") || sessionStorage.getItem("cpl_sb");
      var s = raw ? JSON.parse(raw) : null;
      if (s && isValidJwt(s.access_token)) {
        return { access_token: s.access_token, email: s.email || "(reviewer)" };
      }
    } catch (e) { /* ignore */ }
    // 2. Shared team phrase. A pseudo-session: it sends no bearer, and
    //    the phrase rides in the header (a "Bearer <phrase>" is the classic bug).
    try {
      var p = localStorage.getItem(TEAM_PASS_KEY);
      if (p) return { teamPass: p, email: "(team)" };
    } catch (e) { /* ignore */ }
    return null;
  }
  function signedIn() { return !!getSession(); }

  /* ── Which copy of this tab's data a reader may see (2026-09-17) ──────────
   * Sam opened My College to colleges and the public. Four of the tables
   * behind it stay gated on `is_allowed_reviewer() OR team_pass_ok()`, because
   * three of them cannot be un-gated at all: map_college_cr_unit holds 145,554
   * rows describing exactly ONE student at a named college, course and credit
   * recommendation; map_college_credit_summary publishes exact sub-threshold
   * headcounts; map_college_contacts is a statewide CCC executive directory
   * with emails.
   *
   * So the page reads the `_pub` mirrors when it holds no credential and the
   * bases when it does — the ADR's two objects, not one
   * (adr-student-detail-aggregate-disclosure-control). The mirrors are built by
   * kb/_publish_college_briefing.py with suppression applied BEFORE publishing;
   * nothing on this page re-derives it.
   *
   * ⚠ A SIGNED-IN READER STILL SEES MORE, and that is the point of the split.
   * The public contact row carries the CPL coordinator, the CPL counselor and
   * the landing page — what routes a student to a person. The VPAA, VPSS,
   * articulation officer, faculty lead and certifying official stay behind the
   * gate, and the page SAYS SO rather than rendering a row of blanks: an
   * unexplained gap reads as a college with no staff. */
  var PUBLIC_CONTACT_ROLES = ["cpl_coordinator", "cpl_counselor"];
  /* The address the contact strategy measures ("Ensure a CPL Coordinator and/or Counselor is listed
   * and responsive"). A signed-in reader reads MAP's primary contact, where a student's request is
   * routed. The public row carries no primary contact, so a public reader reads the two roles it does
   * carry, the ones the strategy names. Until S370 the public page read the absent column and told
   * every college "No contact listed in MAP" beside a contacts table listing its coordinator. */
  function measuredContactEmail(r, pub) {
    if (!r) return null;
    return (pub ? (r.cpl_coordinator_email || r.cpl_counselor_email) : r.primary_contact_email) || null;
  }

  // pub: the public mirrors, whoever reads; left out, the reader's own sign-in decides.
  function sources(pub) {
    if (pub == null) pub = !signedIn();
    return {
      pub: pub,
      summary: pub ? "map_college_credit_summary_pub" : "map_college_credit_summary",
      goal2: pub ? "map_college_goal2_pub" : "map_college_goal2",
      contacts: pub ? "map_college_contacts_pub" : "map_college_contacts",
      contactSelect: pub
        ? "college,cpl_coordinator,cpl_coordinator_email,cpl_counselor,cpl_counselor_email,landing_page_url"
        : "college,primary_contact,primary_contact_email,cpl_coordinator,cpl_coordinator_email,"
          + "cpl_counselor,cpl_counselor_email,articulation_officer,articulation_officer_email,"
          + "faculty_lead,faculty_lead_email,certifying_official,certifying_official_email,"
          + "vpaa,vpaa_email,vpss,vpss_email,landing_page_url,last_updated_on",
      /* The published waiting table IS the Needs-Action / articulated>0 slice,
       * already suppressed, so the filters that carve it out of the base must
       * NOT be re-applied here — they would silently drop every remainder row,
       * which carries no cpl_status_plan at all. */
      waiting: pub ? "map_college_cr_waiting_pub" : "map_college_cr_unit",
      waitingQuery: pub
        ? "&select=credit_rec,college_course,course_type,sum_articulated_credits,"
          + "distinct_students,withheld_recommendations"
        : "&cpl_status_plan=eq." + encodeURIComponent("Needs Action")
          + "&sum_articulated_credits=gt.0"
          + "&select=credit_rec,college_course,course_type,sum_articulated_credits,distinct_students"
    };
  }
  function authHeaders() {
    var s = getSession();
    // PostgREST 401s on an empty/garbled Bearer, so a phrase session sends
    // none and unlocks via the header instead.
    var h = apiHeaders(s && s.access_token);
    // team_pass_ok() reads the x-team-pass REQUEST HEADER server-side. The stored
    // phrase rides along even for a JWT session: the gates are OR-predicates, so
    // it is harmless for a reviewer and it un-shadows the phrase for a signed-in
    // NON-reviewer, whose JWT alone fails is_allowed_reviewer().
    try {
      if (window.CPL_TEAM_PHRASE) return window.CPL_TEAM_PHRASE.decorateHeaders(h, s);
    } catch (e) { /* helper absent — fall through */ }
    var p2 = (s && s.teamPass) || null;
    if (!p2) { try { p2 = localStorage.getItem(TEAM_PASS_KEY); } catch (e) {} }
    if (p2) h["x-team-pass"] = p2;
    return h;
  }
  function num(v) { var n = Number(v); return isFinite(n) ? n : null; }
  // ⚠ A WITHHELD FIGURE IS NULL, AND num(null) IS 0. Number(null) is 0, so a
  // figure the summary withholds because fewer than 10 students stand behind it
  // (2026-09-30: each figure now suppresses on its own group, not only on the
  // college's total) would render as a false zero. Summary measures read
  // through this instead; null stays null and renders as withheld.
  function numN(v) { return (v == null || v === "") ? null : num(v); }
  // Sam, 2026-09-30: "when the totals (at any level) are below 10, to show \"<10\" on the views."
  var WITHHELD_NOTE = "Fewer than 10 students stand behind this figure, so it shows as <10 to protect student privacy.";
  function fmt(n) { return n == null ? "—" : Number(n).toLocaleString("en-US"); }
  function pct(a, b) { return (!b || b <= 0 || a == null) ? null : Math.round((a / b) * 1000) / 10; }
  function money(n) {
    if (n == null || !isFinite(n)) return "—";
    return "$" + Math.round(Number(n)).toLocaleString("en-US");
  }

  /* PURE. district -> [MAP college names]. Both sides resolve through
   * cplCollegeShort(), the same crosswalk the money join uses, so a college
   * can never land in one district here and another there. */
  function districtIndex(names) {
    var roster = window.CPL_FUNDING && window.CPL_FUNDING.colleges;
    if (!roster || !names) return null;
    var byShort = {};
    roster.forEach(function (c) { byShort[shortName(c.college)] = c.district || null; });
    var idx = {};
    names.forEach(function (n) {
      var d = byShort[shortName(n)];
      if (!d) return;
      (idx[d] = idx[d] || []).push(n);
    });
    return idx;
  }

  /* PURE. Re-sequence one program's priorities into the curator's display
   * order. `order[i]` is the SOURCE index shown at display position i. Anything
   * malformed — wrong length, out of range, a repeat — returns the natural
   * order rather than dropping or duplicating a priority. */
  function applyPriorityOrder(list, order, removedKeys) {
    // THE SAME RULE AS cpl_funding.js priorityOrder()/orderIsUsable(), keyed by
    // the SOURCE index each entry carries (`key`), never by its place in the
    // list: a scenario can delete a priority and add one since 2026-09-23, so
    // the list's positions stop being source indices. Three refusals return the
    // natural order: a repeat, a value that names no priority this scenario
    // ever held, and a shorter order that is not a prefix of the set. A value
    // naming a DELETED priority is skipped, and a priority the order predates
    // joins at the end ([0, 2, 1] kept its order when P4 arrived, 2026-09-22).
    if (!Array.isArray(order) || !order.length) return list;
    var byKey = {}, removed = {}, seen = {}, maxKept = -1, i, v;
    list.forEach(function (pr) { byKey[Number(pr.key)] = pr; });
    (removedKeys || []).forEach(function (k) { removed[Number(k)] = 1; });
    for (i = 0; i < order.length; i++) {
      v = Number(order[i]);
      if (!(v >= 0) || v !== Math.floor(v) || seen[v]) return list;
      seen[v] = 1;
      if (byKey[v]) { if (v > maxKept) maxKept = v; }
      else if (!removed[v]) return list;
    }
    var out = [];
    for (i = 0; i < order.length; i++) { v = Number(order[i]); if (byKey[v]) out.push(byKey[v]); }
    var rest = list.filter(function (pr) { return !seen[Number(pr.key)]; });
    if (rest.some(function (pr) { return Number(pr.key) < maxKept; })) return list;
    out = out.concat(rest);
    return out.map(function (pr, j) {
      var copy = {}; for (var k in pr) if (Object.prototype.hasOwnProperty.call(pr, k)) copy[k] = pr[k];
      copy.index = j;
      return copy;
    });
  }

  /* ── The strategy library ────────────────────────────────────────────────
   * PURE. config → { programs, unread }. Walks every project so a program the
   * team adds later is picked up without a code change.
   */
  function collectPrograms(config, opts) {
    opts = opts || {};
    var scenario = opts.scenario || SCENARIO;
    var year = String(opts.year || YEAR);
    var programs = [], unread = [];
    var projects = config && config.projects;
    if (!projects || typeof projects !== "object") {
      return { programs: [], unread: [{ id: "(config)", why: "No projects found in cpl_funding_config." }], scenario: scenario, year: year };
    }
    Object.keys(projects).forEach(function (pid) {
      var p = projects[pid] || {};
      var label = p.label || pid;
      var scen = p.scenarios && p.scenarios[scenario];
      if (!scen) {
        unread.push({ id: pid, label: label, why: "No “" + scenario + "” in this program." });
        return;
      }
      var yp = scen.yearPriorities && scen.yearPriorities[year];
      if (!yp || typeof yp !== "object") {
        unread.push({ id: pid, label: label, why: "No Year " + year + " priorities in “" + scenario + "”." });
        return;
      }
      // A priority the scenario DELETED (2026-09-23) keeps its stored row, so
      // the funding tab can restore it; it is not part of the set.
      var removedKeys = Array.isArray(scen.prioRemoved) ? scen.prioRemoved.map(Number) : [];
      var priorities = Object.keys(yp).filter(function (k) {
        return removedKeys.indexOf(Number(k)) < 0;
      }).sort(function (a, b) { return Number(a) - Number(b); }).map(function (k, i) {
        var pr = yp[k] || {};
        // An empty-string strategy is a curator typo, not a strategy. Drop it
        // from the list but COUNT it, so the page never silently shrinks.
        var raw = Array.isArray(pr.strategies) ? pr.strategies : [];
        var kept = raw.filter(function (t) { return String(t || "").trim() !== ""; });
        return {
          index: i,
          key: k,
          share: num(pr.share),
          title: pr.title || null,
          description: pr.description || null,
          metric: pr.metric || null,
          strategies: kept.map(function (t) { return String(t).trim(); }),
          blankCount: raw.length - kept.length
        };
      });
      // DISPLAY ORDER (Sam, 2026-08-20). The curator can drag the priority
      // cards on the Implementation Funding tab into a new order, stored beside
      // the config as a permutation of the source indices. `key` stays the
      // SOURCE index — that is what joins a priority back to the funding module
      // — while `index` becomes the position the curator actually sees, so
      // "priority 2" names the same priority on both tabs.
      priorities = applyPriorityOrder(priorities, scen.priorityOrder, removedKeys);
      var total = priorities.reduce(function (n, pr) { return n + pr.strategies.length; }, 0);
      if (!total) {
        unread.push({ id: pid, label: label, why: "Year " + year + " of “" + scenario + "” has no strategies written yet." });
        return;
      }
      programs.push({ id: pid, label: label, area: p.area || null, priorities: priorities, strategyCount: total });
    });
    return { programs: programs, unread: unread, scenario: scenario, year: year };
  }

  /* ── Measures ────────────────────────────────────────────────────────────
   * PURE. Each entry: a stable substring of the team's own wording, and a fn
   * from the college's measured state to a rendered measure. Returning null
   * means "we hold nothing for this college" — which is NOT the same as zero,
   * and renders differently.
   */
  var MEASURES = [
    {
      match: "act on all jst credit recommendations",
      measure: function (c) {
        if (!c || c.suppressed) return null;
        var dormant = numN(c.dormant_credits), art = numN(c.articulated_waiting);
        if (dormant == null) {
          return { headline: "<10 students", detail: WITHHELD_NOTE, emphasis: "normal", withheld: true };
        }
        return {
          // "units not yet acted on" (Sam, 2026-09-30, sheet 6 card 5): Where you
          // stand keeps "units waiting" for the articulated units alone, so the
          // two figures no longer share one label.
          headline: fmt(dormant) + " units not yet acted on",
          detail: art != null && art > 0
            ? fmt(art) + " of those are already articulated — the credit exists and the exhibit exists; nothing is blocking the award."
            : "Credit students have earned that has not been acted on.",
          emphasis: art != null && art > 0 ? "high" : "normal"
        };
      }
    },
    {
      match: "complete transcribe step in map",
      measure: function (c) {
        if (!c || c.suppressed) return null;
        var applied = numN(c.applied_credits), tr = numN(c.transcribed_credits);
        if (applied == null || tr == null) {
          return { headline: "<10 students", detail: WITHHELD_NOTE, emphasis: "normal", withheld: true };
        }
        if (applied <= 0) return null;
        var p = pct(tr, applied);
        // ⚠️ "Transcribed" in MAP means the COLLEGE MARKED THE STEP DONE — it does
        // NOT mean the credit is on the student's transcript. The college
        // forwards the CPL plan to Admissions & Records, who post it in the
        // college SIS by hand: there is NO SIS integration with MAP (Sam,
        // 2026-08-11), and closing that gap is hard because SIS setups and
        // the coding of transcribed CPL differ markedly college to college.
        // Saying "reached the transcript" asserts something MAP cannot know.
        return {
          headline: fmt(tr) + " of " + fmt(applied) + " applied units marked transcribed in MAP (" + p + "%)",
          detail: p >= 100
            ? "Every applied unit has been marked."
            : fmt(applied - tr) + " applied units have not been marked yet. Forward the student's CPL plan to "
              + "Admissions & Records, who post the credit in your own student system — MAP does not do that for "
              + "you. Marking the step here is what puts these numbers in front of people now rather than a year "
              + "from now.",
          fraction: { n: tr, d: applied, pct: p },
          emphasis: p < 60 ? "high" : "normal"
        };
      }
    },
    {
      match: "cpl coordinator and/or counselor is listed",
      measure: function (c) {
        if (!c) return null;
        if (c.contactEmail) {
          return { headline: "Listed: " + c.contactEmail, detail: "A student request from MAP reaches a real person.", emphasis: "normal" };
        }
        if (c.contactKnown === false) return null;
        return {
          headline: "No contact listed in MAP",
          detail: "A student CPL request from your landing page has nowhere to land.",
          emphasis: "high"
        };
      }
    }
  ];

  function measureFor(text, college) {
    var t = String(text || "").toLowerCase();
    for (var i = 0; i < MEASURES.length; i++) {
      if (t.indexOf(MEASURES[i].match) !== -1) {
        return { measured: true, result: MEASURES[i].measure(college) };
      }
    }
    return { measured: false, result: null };
  }

  /* ── The engine ──────────────────────────────────────────────────────────
   * PURE: (sources, opts) → a rendered briefing model. No fetch, no clock
   * beyond what is passed in — so it is testable against fixtures.
   */
  function buildBriefing(sources, opts) {
    sources = sources || {};
    opts = opts || {};
    var lib = collectPrograms(sources.config || {}, opts);
    var college = sources.college || null;

    var programs = lib.programs.map(function (p) {
      var priorities = p.priorities.map(function (pr) {
        var items = pr.strategies.map(function (text) {
          var m = measureFor(text, college);
          return {
            text: text,
            measured: m.measured,
            // measured-but-null = we understand this strategy but hold nothing
            // for this college (or its figures are suppressed). Distinct from
            // never-measurable, and it renders differently.
            noData: m.measured && !m.result,
            measure: m.result
          };
        });
        return {
          // `key` is the priority's index in the stored config — its IDENTITY.
          // It has to survive this remap: the funding box joins each priority's
          // money to these strategies by identity, so that the join still holds
          // when the cards are shown in a curator's own order (Sam, 2026-08-20).
          key: pr.key,
          index: pr.index, share: pr.share, title: pr.title, description: pr.description,
          metric: pr.metric, blankCount: pr.blankCount, items: items,
          measuredCount: items.filter(function (i) { return i.measure; }).length
        };
      });
      return { id: p.id, label: p.label, priorities: priorities, strategyCount: p.strategyCount };
    });

    var all = [];
    programs.forEach(function (p) {
      p.priorities.forEach(function (pr) {
        pr.items.forEach(function (i) { if (i.measure) all.push({ item: i, program: p.label, priority: pr }); });
      });
    });
    // Lead with opportunity: the biggest concrete thing this college could act
    // on. Never a ranking against other colleges.
    var leads = all.filter(function (x) { return x.item.measure.emphasis === "high"; });

    return {
      scenario: lib.scenario, year: lib.year, programs: programs, unread: lib.unread,
      leads: leads, measuredTotal: all.length,
      strategyTotal: programs.reduce(function (n, p) { return n + p.strategyCount; }, 0)
    };
  }

  /* ── CSS (injected from JS so it covers both HTMLs — Rule 4) ───────────── */
  function ensureCss() {
    if (document.getElementById("cpl-briefing-css")) return;
    var s = document.createElement("style");
    s.id = "cpl-briefing-css";
    s.textContent = [
      "#college-briefing-root,[data-cb-embed]{text-align:left;color:var(--text,var(--text-strong));}",
      ".cb-bar{display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end;margin-bottom:18px;}",
      ".cb-bar label{display:block;font-size:.75rem;color:var(--text-muted);margin-bottom:4px;}",
      ".cb-bar select{padding:7px 10px;border:1px solid var(--border-strong);border-radius:6px;background:var(--surface);color:var(--text,var(--text-strong));min-width:220px;}",
      ".cb-lead{border:1px solid var(--border-strong);border-left:4px solid var(--brand,var(--cobalt));border-radius:8px;padding:14px 16px;margin-bottom:12px;background:var(--surface-subtle);}",
      ".cb-lead h4{margin:0 0 4px;font-size:.95rem;}",
      ".cb-lead .cb-num{font-size:1.35rem;font-weight:700;color:var(--link-text,var(--brand,var(--cobalt)));}",
      ".cb-prog{margin-top:26px;}",
      ".cb-prog>h3{margin:0 0 4px;font-size:1.05rem;}",
      ".cb-pri{border:1px solid var(--border);border-radius:8px;padding:14px 16px;margin:12px 0;background:var(--surface);}",
      ".cb-pri h4{margin:0 0 2px;font-size:.92rem;}",
      ".cb-pri .cb-meta{font-size:.75rem;color:var(--text-muted);margin-bottom:10px;}",
      ".cb-item{padding:9px 0;border-top:1px solid var(--border);}",
      ".cb-item:first-of-type{border-top:0;}",
      ".cb-item .cb-t{font-size:.87rem;}",
      ".cb-item .cb-m{font-size:.82rem;margin-top:3px;color:var(--text,var(--text-strong));}",
      ".cb-item .cb-m b{color:var(--link-text,var(--brand,var(--cobalt)));}",
      ".cb-item .cb-d{font-size:.78rem;color:var(--text-muted);margin-top:2px;}",
      ".cb-flag{display:inline-block;font-size:.68rem;padding:1px 7px;border-radius:10px;border:1px solid var(--border-strong);color:var(--text-muted);margin-left:6px;vertical-align:middle;}",
      ".cb-bfrac{height:5px;border-radius:3px;background:var(--border);margin-top:6px;overflow:hidden;max-width:320px;}",
      ".cb-bfrac>i{display:block;height:100%;background:var(--brand,var(--cobalt));}",
      ".cb-warn{border:1px solid var(--mustard-text);border-radius:8px;padding:12px 14px;margin:14px 0;font-size:.83rem;}",
      ".cb-note{font-size:.78rem;color:var(--text-muted);margin-top:18px;line-height:1.5;}",
      // ── Rework 2026-08-11: steps first, then data, advice last ──
      ".cb-h{margin:26px 0 10px;font-size:1.02rem;color:var(--text-strong);}",
      // Open figures (cpl-figs, the look every COBI view shares, commons_look.js), each above its bar and its own
      // paragraph, so on a phone they stand one under another.
      ".cb-stand{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr));gap:26px 30px;padding-top:16px;}",
      ".cb-box{display:flex;flex-direction:column;gap:7px;min-width:0;}",
      ".cb-box .cpl-figs{display:block;margin:0;}",
      ".cb-lab{font-size:.82rem;color:var(--text-body);line-height:1.45;}",
      ".cb-box .cb-bar{height:6px;margin:0 0 4px;border-radius:3px;background:var(--border);overflow:hidden;padding:0;border:0;min-width:0;}",
      ".cb-box .cb-bar i{display:block;height:100%;background:var(--mustard-fill,#E3B341);border-radius:3px;}",
      ".cb-floor{margin-top:0;margin-bottom:12px;border-left:3px solid var(--crimson,#920000);padding-left:10px;}",
      ".cb-types{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr));gap:12px;}",
      ".cb-type{border:1px solid var(--border);border-radius:9px;padding:14px 15px;background:var(--surface);display:flex;flex-direction:column;gap:9px;}",
      ".cb-type header{display:flex;justify-content:space-between;align-items:baseline;gap:8px;}",
      ".cb-type h4{margin:0;font-size:.94rem;color:var(--text-strong);}",
      ".cb-rows{display:flex;flex-direction:column;gap:6px;font-size:.85rem;}",
      ".cb-r{display:flex;justify-content:space-between;gap:10px;align-items:baseline;}",
      ".cb-r .v{font-weight:700;color:var(--text-strong);font-variant-numeric:tabular-nums;}",
      ".cb-tag{font-size:.66rem;padding:2px 7px;border-radius:999px;border:1px solid var(--border-strong);color:var(--text-muted);white-space:nowrap;}",
      ".cb-tag.sw{border-color:var(--mustard-fill,#E3B341);color:var(--mustard-text,#8B6800);}",
      ".cb-opp{font-size:.81rem;color:var(--text-body);border-top:1px solid var(--border);padding-top:8px;display:flex;flex-direction:column;gap:3px;}",
      ".cb-opp em{font-style:normal;color:var(--text-strong);font-weight:600;}",
      // ── What the waiting credit consists of (2026-08-11) ──
      ".cb-wait{display:flex;flex-direction:column;gap:12px;}",
      ".cb-wrow{border:1px solid var(--border);border-radius:9px;padding:12px 14px;background:var(--surface);}",
      ".cb-whead{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:.87rem;}",
      ".cb-whead .v{color:var(--text-muted);font-size:.8rem;font-variant-numeric:tabular-nums;white-space:nowrap;}",
      ".cb-wrow .cb-bar{height:6px;border-radius:3px;background:var(--surface-muted,#ECE9E2);overflow:hidden;margin:8px 0 0;padding:0;border:0;min-width:0;display:block;}",
      ".cb-wrow .cb-bar i{display:block;height:100%;background:var(--mustard-fill,#E3B341);border-radius:3px;}",
      ".cb-wrecs{font-size:.76rem;color:var(--text-muted);margin-top:8px;line-height:1.5;}",
      ".cb-wrecs span{font-variant-numeric:tabular-nums;}",
      ".cb-good{border-left:3px solid var(--ok,#2f7a3d);padding-left:10px;}",
      // Tier + the five criteria named (carryover item 3).
      ".cb-tier{border:1px solid var(--border);border-radius:9px;padding:13px 15px;background:var(--surface);}",
      ".cb-thead{display:flex;justify-content:space-between;align-items:baseline;gap:10px;}",
      ".cb-thead b{font-size:1.15rem;color:var(--text-strong);}",
      ".cb-thead .v{font-size:.82rem;color:var(--text-muted);font-variant-numeric:tabular-nums;white-space:nowrap;}",
      ".cb-tier p{margin:0 0 9px;font-size:.87rem;line-height:1.6;color:var(--text-body);}",
      ".cb-tier p:last-child{margin-bottom:0;}",
      ".cb-tier p b{color:var(--text-strong);}",
      ".cb-tier em{font-style:normal;color:var(--text-muted);font-variant-numeric:tabular-nums;}",
      // Per-priority split of the allocation cap + the per-pool next step.
      ".cb-plab{font-size:.72rem;text-transform:uppercase;letter-spacing:.04em;color:var(--text-muted);margin-bottom:7px;}",
      ".cb-prios{margin-top:12px;border-top:1px solid var(--border);padding-top:11px;}",
      ".cb-prow{padding:8px 0;border-top:1px solid var(--border);}",
      ".cb-prow:first-of-type{border-top:0;padding-top:0;}",
      // Each priority's award beside its title, a step larger (Sam, 2026-10-15, call 6).
      ".cb-prow .cb-whead{justify-content:flex-start;flex-wrap:wrap;gap:.2em .55em;font-size:1.05rem;}",
      ".cb-prow .cb-whead b{color:var(--text-strong);}",
      ".cb-prow .cb-whead .v{font-weight:600;color:var(--text-strong);font-size:1.05rem;}",
      ".cb-ptarget{font-size:.76rem;color:var(--text-muted);margin-top:3px;line-height:1.45;}",
      ".cb-next{border:1px solid var(--border-strong);border-left:4px solid var(--brand,var(--cobalt));border-radius:8px;padding:13px 15px;margin-top:14px;background:var(--surface-subtle);}",
      ".cb-next ul{margin:0;padding-left:18px;font-size:.84rem;line-height:1.55;}",
      ".cb-next li{margin-bottom:5px;}",
      ".cb-next li:last-child{margin-bottom:0;}",
      // Resources — mirrors the public CPL fact sheet's §resources.
      ".cb-res{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:10px;}",
      ".cb-resi{border:1px solid var(--border);border-radius:8px;padding:11px 13px;background:var(--surface);}",
      // 24px tall (WCAG 2.2 SC 2.5.8): each link stands alone in its card, so
      // the inline-text exception does not cover it (the S308 sweep of My
      // College's seeded view measured them at 15px).
      ".cb-resi a{display:inline-block;min-height:24px;padding:4px 0;box-sizing:border-box;font-size:.86rem;font-weight:600;color:var(--link-text,var(--accent-link,var(--cobalt)));text-decoration:underline;text-underline-offset:2px;}",
      ".cb-resi a:hover{text-decoration:underline;}",
      ".cb-resi div{font-size:.76rem;color:var(--text-muted);margin-top:3px;line-height:1.45;}",
      // ── Funding, district roster, Sierra asks (2026-08-11) ──
      // The two funding boxes stack, and the priorities sit side by side with
      // their steps beneath (Sam, 2026-10-15, call 7): side by side, the open
      // steps left the seed box beside a tall empty column.
      ".cb-fund{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;}",
      // A wrapping row, not a grid: the label spans the row, and a grid's empty
      // third track could never collapse beneath it.
      ".cb-fund .cb-prios{display:flex;flex-wrap:wrap;column-gap:28px;}",
      ".cb-fund .cb-prios > .cb-prow{flex:1 1 320px;min-width:0;}",
      ".cb-fund .cb-prios > .cb-plab{flex:0 0 100%;}",
      // The boxes' tags read as plain words, and the noncredit line carries no
      // red rule: red marks a state to act on (Sam, 2026-10-15, call 7).
      ".cb-tagword{font-size:.82rem;font-weight:400;color:var(--text-muted);}",
      // 24px tall (WCAG 2.2 SC 2.5.8): each link stands alone in its tag, as the resources' do.
      ".cb-tagword a{display:inline-block;min-height:24px;padding:4px 0;box-sizing:border-box;color:var(--link-text,var(--accent-link,var(--cobalt)));text-decoration:underline;text-underline-offset:2px;}",
      ".cb-fbig-k{font-size:.92rem;font-weight:600;color:var(--text-muted);margin-left:.25em;letter-spacing:.01em;}",
      // How to meet it: underlined words, 24px tall (Sam, 2026-10-09: controls are underlined words).
      ".cb-howto{font:inherit;font-size:.95em;font-weight:600;color:var(--link-text,var(--accent-link,var(--cobalt)));background:none;border:0;padding:0 2px;margin-left:.3em;min-height:24px;box-sizing:border-box;text-decoration:underline;text-underline-offset:3px;cursor:pointer;}",
      ".cb-howto:focus-visible{outline:3px solid var(--gold-accent,var(--cobalt));outline-offset:2px;border-radius:2px;}",
      ".cb-ncline{margin:10px 0 12px;}",
      ".cb-fbox{border:1px solid var(--border);border-radius:9px;padding:14px 15px;background:var(--surface);}",
      ".cb-fbox header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:8px;}",
      // The block also renders on the funding explainer (fundingPanel, 2026-09-30),
      // whose page styles every <header> as its masthead strip; the card's own
      // header takes none of it, and the card keeps an opaque face on the page's
      // paper background.
      ".cb-panel .cb-fbox{background:var(--surface-opaque,var(--surface));}",
      ".cb-panel .cb-fbox header{background:none;border:0;padding:0;}",
      ".cb-fbox h4{margin:0;font-size:.94rem;color:var(--text-strong);}",
      ".cb-fbig{font-size:1.6rem;font-weight:700;color:var(--text-strong);line-height:1.1;margin-bottom:6px;font-variant-numeric:tabular-nums;}",
      // The base line and the minimum conditions read as paragraphs (Sam's
      // mockup round, 2026-10-01: no bullets or bold in the prose).
      ".cb-lab.cb-flagp{margin-top:8px;}",
      ".cb-ess-list.cb-conds{margin-top:6px;}",
      ".cb-lab.cb-flagp + .cb-floor{margin-top:10px;}",
      ".cb-ess-list{list-style:none;margin:12px 0 0;padding:0;display:flex;flex-direction:column;gap:9px;}",
      ".cb-ess-list li{display:flex;gap:9px;align-items:flex-start;border-top:1px solid var(--border);padding-top:9px;font-size:.83rem;}",
      ".cb-ess-list li:first-child{border-top:0;padding-top:0;}",
      ".cb-ess-list .cb-num{font-size:.83rem;font-weight:600;color:var(--link-text,var(--brand,var(--cobalt)));margin-top:2px;}",
      ".cb-ess-list .cb-d{font-size:.77rem;color:var(--text-muted);margin-top:2px;line-height:1.45;}",
      // Words, not glyphs (see essMark). Wider than the old 1.5em glyph slot and
      // left-aligned so "Not yet" and "Partial" sit on one line at every size.
      ".cb-ess{flex:0 0 auto;min-width:4.6em;text-align:left;font-weight:700;font-size:.74rem;text-transform:uppercase;letter-spacing:.03em;margin-top:2px;}",
      ".cb-ess.met{color:var(--ok,#2f7a3d);}",
      ".cb-ess.partial{color:var(--mustard-text,#8B6800);}",
      ".cb-ess.not{color:var(--text-muted);}",
      ".cb-ess.pending,.cb-ess.na{color:var(--text-muted);font-weight:600;}",
      // Fixed layout + an explicit colgroup: auto layout parks columns past the
      // wrapper's right edge on some filtered row sets (Session 43 finding).
      ".cb-dist{width:100%;table-layout:fixed;border-collapse:collapse;font-size:.85rem;}",
      ".cb-dist th{text-align:left;font-size:.72rem;color:var(--text-muted);font-weight:600;padding:6px 8px;border-bottom:1px solid var(--border-strong);}",
      ".cb-dist th:not(:first-child),.cb-dist td.n{text-align:right;font-variant-numeric:tabular-nums;}",
      ".cb-dist td{padding:7px 8px;border-bottom:1px solid var(--border);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      // Reported expenditures (the Reporting box's college half, S308): row
      // headers read as body text, the total row carries the weight, and the
      // table scrolls inside its own region on a phone, never the page.
      ".cb-rep-wrap{overflow-x:auto;max-width:100%;}",
      ".cb-rep tbody th{text-align:left;font-size:.85rem;font-weight:400;color:var(--text-body);padding:7px 8px;border-bottom:1px solid var(--border);white-space:normal;}",
      ".cb-rep .cb-rep-tot th,.cb-rep .cb-rep-tot td{font-weight:700;color:var(--text-strong);border-bottom:1px solid var(--border-strong);}",
      ".cb-reports-signin{margin:8px 0 4px;}",
      ".cb-pick{background:none;border:0;padding:2px 0;min-height:24px;box-sizing:border-box;font:inherit;color:var(--link-text,var(--accent-link,var(--cobalt)));text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;cursor:pointer;text-align:left;}",
      ".cb-pick:hover{text-decoration-thickness:2px;}",
      // The landing page link sits in a sentence; the 24px floor (2.5.8) and a long address
      // that wraps rather than pushing a phone page sideways (S370 UI pass).
      ".cb-land{display:inline-block;min-height:24px;padding:3px 0;box-sizing:border-box;overflow-wrap:anywhere;color:var(--link-text,var(--accent-link,var(--cobalt)));}",
      ".cb-roster tr.lead td{font-weight:600;color:var(--text-strong);}",
      // Sierra AI box — first on the tab, holds the pickers and the embedded chat.
      ".cb-assist{border:0;border-radius:0;background:transparent;padding:0;margin-bottom:26px;box-shadow:none;}",
      // (The .cb-assist>header / h3 rules went with the duplicate heading they
      //  styled — the box's title is now the widget's own, hoisted into
      //  .cb-assist-head. See hoistAssistantIntro().)
      ".cb-assist .cb-bar{margin-bottom:0;padding-bottom:12px;border-bottom:1px solid var(--border);}",
      ".cb-assist .cb-asks{margin-top:12px;}",
      ".cb-assist-mount{margin-top:12px;}",
      ".cb-asks{display:flex;flex-wrap:wrap;gap:8px 18px;}",
      ".cb-ask{font:inherit;font-size:.82rem;text-align:left;padding:2px 0;min-height:24px;box-sizing:border-box;border:0;background:none;color:var(--link-text,var(--cobalt));cursor:pointer;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;}",
      ".cb-ask:hover{text-decoration-thickness:2px;}",
      // ── Sierra AI leads the tab (Sam, 2026-08-12), unframed (S405) ─────
      // She still leads, but the weight is her question box now: the one white
      // card, as on the public Sierra page. Sam, 2026-10-17, of the framed box:
      // "looks like the old format still--busy and boxy"; he approved the
      // mock-up with no frame (https://claude.ai/artifact/LQ2wayKDomp3411VZAR74y).
      ".cb-asks-lab{font-size:.72rem;text-transform:uppercase;letter-spacing:.04em;color:var(--text-muted);margin:14px 0 7px;}",
      // ── The hoisted heading slot (2026-08-17) ─────────────────────────────
      // finish() moves cpl_chat.js's OWN .cplchat-intro in here, so the box
      // reads title → what she is → pickers → suggestions → chat. The widget's
      // intro carries its own margins; this only has to stop the first heading
      // pushing an extra 16px down from the top of the box.
      ".cb-assist-head .cplchat-intro h2{margin-top:0;}",
      // The fallback title, shown only if cpl_chat.js never mounted.
      ".cb-assist-fallback{margin:0 0 12px;font-size:1.3rem;letter-spacing:-.01em;color:var(--text-strong);}",
      // Visually hidden, still announced — the "(opens in a new tab)" cue that
      // replaced the ↗ on every resource link. Not display:none, which would
      // take it out of the accessibility tree along with the pixels.
      ".cb-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0;}",

      /* ── The scope picker (Sam, 2026-08-17) ─────────────────────────────
         Words, not glyphs, per the standing rule — and no icons invented for
         the sake of it. First Light's rule is "glass = chrome, opaque = data":
         these are chrome, so they sit on the surface tokens with a cobalt
         (interactive) accent, never a brand fill that would read as a status. */
      ".cb-scope{max-width:760px;margin:8px auto 0;padding:8px 4px 24px;}",
      ".cb-scope-q{margin:0 0 14px;font-size:1.35rem;letter-spacing:-.01em;color:var(--text-strong);font-weight:650;}",
      // The "open what you looked at last time" shortcut. Above the options and
      // visibly a shortcut, not a sixth option — it is a different KIND of
      // answer to the question, and a row of five look-alike buttons with a
      // sixth that behaves differently is how a picker becomes a guess.
      ".cb-scope-again{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:0 0 16px;"
        + "padding-bottom:14px;border-bottom:1px solid var(--border,#d8dde6);}",
      ".cb-scope-again-l{font-size:.78rem;color:var(--text-muted);}",
      /* Controls are underlined words (Sam, 2026-10-09; S370 UI pass): no border, no fill, 24px tall. */
      ".cb-scope-opts{display:flex;flex-direction:column;gap:10px;}",
      ".cb-scope-b{display:flex;align-items:baseline;justify-content:space-between;gap:12px;width:100%;"
        + "text-align:left;padding:2px 0;min-height:24px;box-sizing:border-box;border:0;background:none;"
        + "color:var(--link-text,var(--cobalt));font:inherit;cursor:pointer;}",
      ".cb-scope-b:not([disabled]) .cb-scope-l{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;}",
      ".cb-scope-b:hover:not([disabled]) .cb-scope-l{text-decoration-thickness:2px;}",
      ".cb-scope-b:focus-visible{outline:2px solid var(--focus-ring,var(--brand,var(--cobalt)));outline-offset:2px;}",
      /* A disabled option stays READABLE. Greying it to the point of being hard
         to read hides the one thing it is there to say — that it exists and why
         it is off — so only the affordance is dimmed, not the sentence. */
      ".cb-scope-b[disabled]{cursor:not-allowed;color:var(--text-muted);}",
      ".cb-scope-b[disabled] .cb-scope-l{color:var(--text-muted);}",
      ".cb-scope-l{font-size:1rem;font-weight:600;}",
      ".cb-scope-soon{font-size:.76rem;color:var(--text-muted);white-space:nowrap;}",
      ".cb-scope-note{margin:14px 0 0;font-size:.8rem;color:var(--text-muted);line-height:1.5;}",
      ".cb-back{background:none;border:0;padding:2px 0;margin:0 0 8px;min-height:24px;box-sizing:border-box;"
        + "font:inherit;font-size:.82rem;font-weight:600;color:var(--link-text,var(--accent-link,var(--cobalt)));cursor:pointer;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;}",
      ".cb-back:hover{text-decoration-thickness:2px;}",
      ".cb-welcome-acts .cb-back{margin:0;}",
      ".cb-ent{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(230px,100%),1fr));gap:10px 18px;}",
      ".cb-ent-b{display:flex;flex-direction:column;gap:2px;text-align:left;padding:2px 0;min-height:24px;"
        + "box-sizing:border-box;border:0;background:none;color:var(--link-text,var(--cobalt));font:inherit;font-weight:600;cursor:pointer;}",
      ".cb-ent-l{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;}",
      ".cb-ent-b:hover .cb-ent-l{text-decoration-thickness:2px;}",
      ".cb-ent-n{font-size:.76rem;font-weight:400;color:var(--text-muted);}",

      /* ── The welcome header, which only exists after a choice ───────────── */
      ".cb-welcome{margin:2px 0 14px;}",
      ".cb-embed-none{margin:8px 0;color:var(--text-muted);}",
      ".cb-welcome-row{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;flex-wrap:wrap;}",
      ".cb-welcome-t{margin:0;font-size:1.45rem;letter-spacing:-.015em;color:var(--text-strong);font-weight:650;}",
      ".cb-welcome-acts{display:flex;align-items:center;gap:8px 18px;flex-wrap:wrap;}",
      ".cb-act{padding:2px 0;min-height:24px;box-sizing:border-box;border:0;background:none;color:var(--link-text,var(--cobalt));"
        + "font:inherit;font-size:.82rem;font-weight:600;cursor:pointer;white-space:nowrap;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;}",
      ".cb-act:hover{text-decoration-thickness:2px;}",
      ".cb-act:focus-visible,.cb-back:focus-visible,.cb-ent-b:focus-visible,.cb-pick:focus-visible,.cb-ask:focus-visible"
        + "{outline:2px solid var(--focus-ring,var(--cobalt));outline-offset:2px;border-radius:3px;}",
      ".cb-pdfrow{display:flex;justify-content:flex-end;margin:0 0 8px;}",
      ".cb-act-q{font-size:.78rem;}",
      ".cb-allctl{display:flex;gap:18px;margin:12px 0 0;}",

      /* Sierra is a section now, but she is the PRIMARY one — the summary reads
         at heading scale rather than at the muted scale the others use. */
      ".cb-assist-d>.cb-sum h2{margin:0;font-size:1.15rem;}",
      ".cb-assist-body{padding-top:4px;}",
      /* ── Sierra AI's format, in her seat (S400; Sam, 2026-10-16: My College
         "still has the old format") ───────────────────────────────────────
         Sierra AI over a tab is one column: her name and one control on a
         ruled bar, the role row, the starters, the box, the caution under it.
         Here she sat in three nested cards (.cb-assist, then the <details>
         drawn as a .cb-sec card, then the log's own frame). The <details>
         draws none, and its summary carries her name. Since S405 the .cb-assist
         frame and the summary's rule are gone too: her question box is the one
         card (Sam, 2026-10-17, on the public page's style).
         (0,3,0) selectors, because the .cb-sec rules sit later in this sheet. */
      ".cb-assist>.cb-assist-d.cb-sec{border:0;border-radius:0;background:transparent;margin:0;position:relative;}",
      ".cb-assist>.cb-assist-d>.cb-sum{padding:0 8.5rem 10px 0;border-radius:0;min-height:34px;box-sizing:border-box;align-items:center;}",
      ".cb-assist>.cb-assist-d[open]>.cb-sum{border-bottom:0;margin-bottom:8px;}",
      ".cb-assist .cb-assist-body{padding-top:0;}",
      ".cb-assist .cb-assist-mount{margin-top:0;}",
      /* The one control, Full screen, at the bar's right end where Sierra AI
         puts Back to the tab. cpl_chat.js keeps it a direct child of her box
         (it travels with her to full screen, where her own bar takes it), so it
         is placed here rather than moved: the <details> is its containing block,
         and the control is gone with the section when Collapse all shuts it. */
      ".cb-assist-d .cplchat:not(.cplchat-full)>.cplchat-dockbar{position:absolute;top:0;right:0;margin:0;}",

      /* ── The roll-up (district / statewide) ─────────────────────────────── */
      ".cb-roll.cpl-figs{margin:16px 0 18px;}",

      /* ── Print: the briefing ────────────────────────────────────────────
         The Report button expands every section and prints. Everything outside
         this tab is page chrome and must not be in the document, and the
         controls must not print either — a PDF with a "Collapse all" button on
         it looks like a screenshot, not a briefing. */
      /* Print stays sane if someone hits Ctrl-P — the Report button now builds a
         .docx (Sam, 2026-08-17), so this is no longer the briefing route, just
         basic hygiene: drop the controls and do not split a section across pages. */
      "@media print{",
      "  .cb-welcome-acts,.cb-allctl,.cb-back,.cb-assist-pick,.cb-asks,.cb-asks-lab,"
        + ".cb-assist-mount{display:none !important;}",
      "  .cb-sec{break-inside:avoid;}",
      "}",
      // ── Use the width, and survive a phone (Sam, 2026-08-17) ──────────────
      // The pickers stretch instead of sitting at a 220px minimum that wraps
      // into a ragged column, and the box gives its padding back to content.
      "@media (max-width:640px){",
      "  .cb-assist{margin-bottom:18px;}",
      "  .cb-bar{gap:9px;}",
      "  .cb-bar>div{flex:1 1 100%;min-width:0;}",
      "  .cb-bar select{width:100%;min-width:0;}",
      "  .cb-assist-fallback,.cb-assist-head .cplchat-intro h2{font-size:1.12rem;}",
      "  .cb-sec-b{padding:2px 12px 15px;}",
      "  .cb-sum{padding:12px 13px;gap:9px;}",
      "}",
      // ── Collapsible detail sections ────────────────────────────────────
      // A closed section still has to say something, or "minimal" becomes
      // "blank": the summary line carries this college's own figure, so the
      // whole page is scannable shut and only opens where the reader digs.
      ".cb-sec{border:1px solid var(--border);border-radius:9px;background:var(--surface);margin-bottom:10px;}",
      ".cb-sec[open]{background:var(--surface-subtle);border-color:var(--border-strong);}",
      ".cb-sum{list-style:none;cursor:pointer;padding:13px 16px;display:flex;align-items:baseline;justify-content:space-between;gap:14px;border-radius:9px;}",
      ".cb-sum::-webkit-details-marker{display:none;}",
      ".cb-sum:hover .cb-sum-t{color:var(--link-text,var(--brand,var(--cobalt)));}",
      ".cb-sum:focus-visible{outline:2px solid var(--focus-ring,var(--brand,var(--cobalt)));outline-offset:-2px;}",
      ".cb-sum-t{margin:0;font-size:.97rem;font-weight:600;color:var(--text-strong);display:flex;align-items:baseline;gap:8px;}",
      ".cb-sum-t::before{content:'▸';font-size:.8em;color:var(--text-muted);transition:transform .12s ease;display:inline-block;}",
      ".cb-sec[open] .cb-sum-t::before{transform:rotate(90deg);}",
      ".cb-sum-v{font-size:.82rem;color:var(--text-muted);text-align:right;font-variant-numeric:tabular-nums;}",
      ".cb-sec-b{padding:2px 16px 17px;border-top:1px solid var(--border);margin-top:-1px;}",
      ".cb-sec-b>h3:first-child,.cb-sec-b>.cb-h:first-child{margin-top:14px;}",
      "@media (prefers-reduced-motion:reduce){.cb-sum-t::before{transition:none;}}",
      // Strategies, nested inside the funding priority they belong to.
      ".cb-strat{margin-top:9px;border-top:1px solid var(--border);padding-top:8px;}",
      ".cb-strat>summary{list-style:none;cursor:pointer;font-size:.79rem;color:var(--link-text,var(--accent-link,var(--brand,var(--cobalt))));display:inline-flex;align-items:baseline;gap:6px;}",
      ".cb-strat>summary::-webkit-details-marker{display:none;}",
      ".cb-strat>summary::before{content:'▸';font-size:.85em;display:inline-block;transition:transform .12s ease;}",
      ".cb-strat[open]>summary::before{transform:rotate(90deg);}",
      ".cb-strat>summary:hover{text-decoration:underline;}",
      ".cb-strat>summary:focus-visible{outline:2px solid var(--focus-ring,var(--brand,var(--cobalt)));outline-offset:2px;border-radius:3px;}",
      ".cb-strat ol{margin:9px 0 0;padding-left:19px;font-size:.82rem;line-height:1.5;color:var(--text-body);}",
      ".cb-strat li{margin-bottom:7px;}",
      ".cb-strat li:last-child{margin-bottom:0;}",
      ".cb-strat li .cb-m{font-size:.8rem;margin-top:3px;}",
      ".cb-strat li .cb-d{font-size:.76rem;color:var(--text-muted);margin-top:2px;line-height:1.45;}",

      /* ── The occupation opportunity register ──────────────────────────────
       * Ported from the page kb/_build_regional_cpl_opportunity.py writes, which
       * is Ashley's Cal-JAC-derived layout: one card per occupation, the tier
       * and the fit on the header line, and three columns underneath. Colors
       * are tokens here rather than the standalone page's literals — the
       * standalone file has no token layer to inherit and COBI does. */
      ".cb-opp-tools{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:0 0 14px;}",
      ".cb-opp-tools input[type=search]{flex:1 1 260px;min-width:0;padding:8px 11px;border:1px solid var(--border-strong);border-radius:6px;background:var(--surface);color:var(--text,var(--text-strong));font:inherit;}",
      ".cb-opp-tools input[type=search]:focus-visible{outline:2px solid var(--focus-ring,var(--cobalt));outline-offset:1px;}",
      ".cb-opp-f{font:inherit;font-size:.78rem;padding:5px 11px;border-radius:999px;cursor:pointer;background:var(--surface);color:var(--text-body);border:1px solid var(--border-strong);}",
      ".cb-opp-f:hover{border-color:var(--brand,var(--cobalt));}",
      ".cb-opp-f:focus-visible{outline:2px solid var(--focus-ring,var(--cobalt));outline-offset:2px;}",
      /* The pressed state carries a border weight and a filled background, so
       * the active filter is not signalled by color alone.
       * ⛔ `var(--brand)` ALONE PAINTS NOTHING. COBI defines --brand NOWHERE, on
       * purpose (see the phantom-token block in both HTMLs), so `background:
       * var(--brand)` is invalid at computed-value time and falls to
       * transparent — leaving `--on-accent` WHITE TEXT ON THE PAGE at 1.06:1,
       * and "All N" is pressed by default, so it was the first thing the
       * register painted. Measured in Chromium, 2026-09-17.
       * `--cobalt` is the defined token for this role and it is theme-aware
       * (#0047AB light / #7DA1D4 dark), so the fallback needs no dark rule:
       * white on cobalt is 8.44:1 light, and --on-accent (#141413) on the dark
       * cobalt is 6.95:1. */
      ".cb-opp-f[aria-pressed=true]{background:var(--brand,var(--cobalt));color:var(--on-accent,#fff);border-color:var(--brand,var(--cobalt));font-weight:700;}",
      ".cb-opp-count{font-size:.8rem;color:var(--text-muted);margin-left:auto;}",
      ".cb-opp{border:1px solid var(--border);border-radius:8px;padding:12px 14px;margin:0 0 10px;background:var(--surface);}",
      ".cb-opp[hidden]{display:none;}",
      ".cb-opp-h{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;margin:0 0 9px;}",
      ".cb-opp-h h4{margin:0;font-size:.95rem;flex:1 1 auto;color:var(--text-strong);}",
      ".cb-opp-t{font-size:.7rem;font-weight:700;letter-spacing:.06em;padding:2px 8px;border-radius:4px;white-space:nowrap;border:1px solid var(--border-strong);color:var(--text-body);background:var(--surface-subtle);}",
      /* P0/P1 are the two the meeting acts on, so they carry weight. Everything
       * below them stays quiet on purpose — a page where every tier shouts has
       * no way left to show which two matter. */
      /* ⛔ THESE TWO WERE INVISIBLE. Same undefined-token trap as the pressed
       * filter chip below: neither `--cpl-green` nor `--brand` is defined in
       * COBI's LIGHT theme, so both backgrounds fell to transparent and left
       * `--on-accent` white text on the card. P0 and P1 are the two tiers this
       * comment says carry weight, and they are the two a meeting acts on.
       * `--green-progress` and `--cobalt` are the defined, theme-aware tokens
       * for these roles: white on cobalt is 8.44:1, white on #2C601A is 7.51:1,
       * and in dark `--on-accent` (#141413) sits on the lifted pair. */
      ".cb-opp-t.p0{background:var(--cpl-green,var(--green-progress));color:var(--on-accent,#fff);border-color:transparent;}",
      ".cb-opp-t.p1{background:var(--brand,var(--cobalt));color:var(--on-accent,#fff);border-color:transparent;}",
      ".cb-opp-fit{font-size:.72rem;padding:2px 8px;border-radius:4px;white-space:nowrap;border:1px solid var(--border-strong);color:var(--text-body);}",
      ".cb-opp-soc{font-size:.72rem;color:var(--text-muted);white-space:nowrap;}",
      ".cb-opp-b{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(210px,100%),1fr));gap:12px 18px;}",
      ".cb-opp-b .lbl{font-size:.68rem;letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted);font-weight:700;margin:0 0 5px;}",
      ".cb-opp-b .lbl:not(:first-child){margin-top:11px;}",
      ".cb-chip{display:inline-block;font-size:.76rem;padding:2px 8px;margin:0 4px 4px 0;border-radius:4px;background:var(--surface-subtle);border:1px solid var(--border);color:var(--text-body);}",
      ".cb-chip.ex{background:var(--brand-soft,var(--surface-subtle));}",
      ".cb-opp-none{font-size:.8rem;color:var(--text-muted);font-style:italic;}",
      /* ── The CER heading over its credit recommendations (Sam, 2026-09-17) ──
       * The exhibit name leads and the credit it grants hangs under it, so a
       * reader takes in "which credential" before "how much credit on which
       * course". The rule down the left is what ties the list to its heading
       * once two exhibits sit next to each other. */
      ".cb-cer{margin:0 0 9px;padding-left:9px;border-left:2px solid var(--border-strong);}",
      ".cb-cer:last-child{margin-bottom:0;}",
      ".cb-cer-n{margin:0 0 3px;font-size:.8rem;font-weight:700;color:var(--text-strong);line-height:1.35;}",
      ".cb-recs{list-style:none;margin:0;padding:0;font-size:.76rem;color:var(--text-body);}",
      ".cb-recs li{margin:0 0 2px;line-height:1.4;}",
      ".cb-recs b{font-weight:700;color:var(--text-strong);}",
      /* Word badges, never marks. The border carries the distinction as well as
       * the fill does, so neither reads by color alone. */
      ".cb-tag{display:inline-block;font-size:.66rem;font-weight:700;letter-spacing:.04em;",
      "padding:1px 6px;margin-left:6px;border-radius:3px;white-space:nowrap;vertical-align:1px;",
      "border:1px solid var(--border-strong);background:var(--surface-subtle);color:var(--text-body);}",
      /* ⚠ NO TINTED GROUND UNDER THE STATEWIDE BADGE. `--brand-soft` is the
       * cobalt at .22 alpha, so in dark it lifts the ground TOWARD the text
       * color it sits under: #7DA1D4 on that composite measures 4.34:1, under
       * AA. On the plain subtle ground it is 5.62:1. The badge reads by its
       * color and its border, and it carries the word "Statewide" besides. */
      ".cb-tag.sw{border-color:var(--brand,var(--cobalt));color:var(--link-text,var(--brand,var(--cobalt)));}",
      ".cb-tag.on{border-color:var(--cpl-green,var(--green-progress));color:var(--cpl-green,var(--green-progress));}",
      /* Drafts for the college (sheet 42 card 3). The badge is a word on the
       * plain subtle ground with the body color, the same pair the base .cb-tag
       * already uses, so it adds no new color pair to measure. */
      ".cb-tag.cb-tag-rev{margin-left:0;margin-right:6px;}",
      ".cb-dr-h{margin:14px 0 4px;font-size:.92rem;color:var(--text-strong);}",
      ".cb-dr-m{font-weight:400;color:var(--text-muted);}",
      ".cb-dr{margin:0 0 6px 18px;padding:0;font-size:.86rem;color:var(--text-body);}",
      ".cb-dr li{margin:0 0 4px;line-height:1.45;overflow-wrap:anywhere;}",
      /* The CIP Sector control. `flex-shrink` on the select lets a long family
       * name truncate rather than push the search box off the row. */
      ".cb-opp-cip{display:inline-flex;align-items:center;gap:7px;font-size:.78rem;color:var(--text-muted);}",
      ".cb-opp-cip>span{font-weight:700;white-space:nowrap;}",
      ".cb-opp-cipsel{font:inherit;font-size:.78rem;max-width:min(320px,52vw);padding:5px 8px;",
      "border:1px solid var(--border-strong);border-radius:6px;background:var(--surface);color:var(--text,var(--text-strong));}",
      ".cb-opp-cipsel:focus-visible{outline:2px solid var(--focus-ring,var(--cobalt));outline-offset:1px;}",
      ".cb-opp-ev{font-size:.78rem;color:var(--text-body);margin:0;}",
      ".cb-opp-empty{padding:14px;text-align:center;color:var(--text-muted);font-size:.85rem;}",
      "@media (max-width:560px){.cb-opp-b{grid-template-columns:1fr;}.cb-opp-count{margin-left:0;flex-basis:100%;}}"
    ].join("\n");
    document.head.appendChild(s);
  }

  /* ── The occupation opportunity register ────────────────────────────────
   * "Which of the occupations this region trains for could this college
   * already give credit for?" — the regional crosswalk, rendered per college so
   * a facilitator can flip between them live.
   *
   * ⚠ THESE ROWS ARE MATCHED, NOT RULED, AND THE DIFFERENCE DOES NOT SHOW.
   * The curated lane (kb/delta_offering_map.json) carries a human ruling and a
   * written rationale per occupation; this data carries a token match scored at
   * precision 0.907 / recall 0.51. A matched row and a ruled row paint
   * identically, which is exactly how a reader comes to trust the wrong one —
   * so the caveat sits ABOVE the register rather than under it, and the token
   * the match turned on is printed on every row. Nothing here is a finding
   * until a person confirms it.
   *
   * ⚠ ABSENCE IS NOT A FINDING EITHER. Recall is about half, so an occupation
   * missing from this list is unconfirmed rather than absent — which is why the
   * unmatched occupations are named rather than merely counted. The person in
   * the room is the one who can add what the matcher could not reach. */
  var OPP_FITS = { confirmed: "Confirmed", partial: "Partial", none: "No program match" };
  /* ⚠ THE TIERS ARE FILTERED BY WORD, NEVER BY NUMBER (Sam, 2026-09-17): "Add a
   * CIP Sector filter rather than the numbered P chips". A chip reading "P1 42"
   * makes the reader learn a code to use a control, which is the plain-words
   * rule, and the Delta page he called the good prototype already filters by
   * "Adopt now" and "Build first-in-state". The tier PILL on each card keeps its
   * code — it is a compact marker with the full sentence in its title, and the
   * legend sits in the card — but nothing the reader must click is a number.
   * The full sentence per tier still travels in `meta.priority_labels`. */
  var OPP_TIERS = [
    { key: "P1", word: "Adopt now" },
    { key: "P0", word: "Already yours" },
    { key: "P2", word: "Build first-in-state" },
    { key: "P3", word: "Check the fit" },
    { key: "P4", word: "Build later" }
  ];
  // cip_crosswalk.js's own wording for a program with no CIP. Matched on
  // purpose: the same absence should read the same in both places.
  var OPP_NO_CIP = "No CIP assigned yet";

  /* The register as it stands for the PICKED college. ⚠ `state.opps` can hold
   * another region's file: a reader who opens the section at a Bay college and
   * then picks a San Diego one with the section closed has not triggered a load
   * yet, and reading the Bay file for her would say "not in this set" about a
   * college it was never meant to cover. A region mismatch reads as "idle" —
   * open to load — which is the truth. */
  function oppsView() {
    if (state.college && state.swp === "ready"
        && (regionOfCollege(state.swpData, state.college) || "") !== state.oppsRegion) {
      return { opps: null, st: "idle" };
    }
    return { opps: state.opps, st: state.oppsState };
  }

  function oppsFor() {
    var v = oppsView();
    if (!v.opps || !state.college) return null;
    return v.opps.colleges[state.college] || null;
  }

  /* PURE, and ⚠ NEVER EMPTY IN ANY STATE. sec() drops the value span entirely
   * when this returns "", and a closed drawer with a bare title reads as broken
   * rather than as collapsed — the reader has to open it to find out there was
   * nothing to see. This section has five states where most have two, which is
   * why it is a separate function with its own assertions rather than an inline
   * expression. college_briefing.test.js (P) pins the rendered no-college case;
   * the register's own test walks all five. */
  function oppsSummaryFor(opps, college, oppsState) {
    if (!college) return esc("pick a college");
    if (oppsState === "loading") return esc("loading");
    if (oppsState === "error") return esc("unavailable");
    if (oppsState === "noregion") return esc("no regional list");
    var d = opps && opps.colleges ? opps.colleges[college] : null;
    // "idle" means the drawer has never been opened, so the register has not
    // been fetched — distinct from "fetched, and this college is outside it".
    if (!d) return esc(oppsState === "ready" ? "not in this set" : "open to load");
    var n = {};
    d.rows.forEach(function (r) { n[r.priority] = (n[r.priority] || 0) + 1; });
    // The summary names the two tiers a meeting acts on. The rest are in the
    // section; a closed drawer should answer "is there anything here for me?".
    return esc(((n.P0 || 0) + (n.P1 || 0)) + " to adopt now, " + (n.P2 || 0) + " to build first-in-state");
  }

  function oppsSummary() {
    var v = oppsView();
    return oppsSummaryFor(v.opps, state.college, v.st);
  }

  function oppChips(list, cls) {
    if (!list || !list.length) return '<span class="cb-opp-none">None recorded</span>';
    return list.map(function (t) {
      return '<span class="cb-chip' + (cls ? " " + cls : "") + '">' + esc(t) + "</span>";
    }).join("");
  }

  /* ⚠ THE CER IS A HEADING OVER ITS CREDIT RECOMMENDATIONS, NOT A CHIP BESIDE
   * THEM (Sam, 2026-09-17): "Need to list the MAP exhibit CER names above any of
   * the aligned credit recommendations and note any that are Statewide
   * exhibits/CRs". The flat `exhibits` list said only THAT an exhibit matched;
   * a college in the room needs to see WHAT credit it grants and on which
   * course, and whether the exhibit is one every college can use.
   *
   * ⚠ FALLS BACK TO THE FLAT LIST. `exhibit_detail` arrived on 2026-09-17 and a
   * data file emitted before it carries only `exhibits` — rendering nothing
   * there would report "no credit recommendations" about an occupation that has
   * them, which is the worst of the three outcomes. */
  // The MAP link beside an exhibit this college could adopt (Sam, Open Asks Sheet 134 card 2,
  // 2026-10-27, "build"): map_links.js fills the placeholder with one chip per college that
  // built a verified exhibit of the credential, each opening MAP searched for that ID.
  function mapLinks(title) {
    var M = window.CPL_MAP_LINKS;
    return M && title ? M.placeholder(title) : "";
  }
  function cerBlock(r) {
    var xd = r.exhibit_detail;
    if (!xd || !xd.length) {
      return (r.exhibits && r.exhibits.length)
        ? oppChips(r.exhibits, "ex")
        : '<span class="cb-opp-none">None recorded</span>';
    }
    return xd.map(function (x) {
      var h = '<div class="cb-cer"><p class="cb-cer-n">' + esc(x.cer || "");
      // Words, not marks. "Statewide" is the one a consortium asks about first:
      // an exhibit any college may adopt, against one that a single college
      // built for itself.
      if (x.statewide) h += '<span class="cb-tag sw">Statewide</span>';
      if (x.adopted) h += '<span class="cb-tag on">Already on it</span>';
      h += "</p>";
      var recs = x.recs || [];
      if (!recs.length) {
        h += '<p class="cb-opp-none">No credit recommendation recorded on this exhibit.</p>';
      } else {
        h += '<ul class="cb-recs">' + recs.map(function (c) {
          return "<li><b>" + esc(c.course || "") + "</b>"
            + (c.credit ? " — " + esc(c.credit) : "") + "</li>";
        }).join("") + "</ul>";
      }
      if (!x.adopted) h += mapLinks(x.cer);
      return h + "</div>";
    }).join("");
  }

  // The Adopt link on My College (asked in session, 2026-12-17: My College "has more useful opportunities with adopt
  // recommendation ... both should [have the Could Adopt buttons] now that those are wired in"). An occupation the
  // college could adopt now (P1) or should check the fit of (P3) gets ONE adopt_panel.js chip over the exhibits it is
  // not on yet: the same chip and multi-select panel as CPL Pathways' course cards and the CPL Opportunity page,
  // naming the nearest college that gives the credit, or "Request Adopt (N)". The panel sends one Quick Adopt
  // request. The Credential Catalog is read once, on the first chip; the labels follow when it arrives.
  var ADOPT_CATALOG_URL = "library/adopt/adopt_data.json";
  var ADOPT_TIERS = { P1: true, P3: true };
  var adoptChips = { seq: 0, byKey: {}, wired: false };
  function adoptChipFor(r, college) {
    var P = window.CPL_ADOPT_PANEL;
    if (!P || !college || !ADOPT_TIERS[r.priority]) return "";
    var xd = r.exhibit_detail;
    var titles = xd && xd.length
      ? xd.filter(function (x) { return x && x.cer && !x.adopted; }).map(function (x) { return x.cer; })
      : (r.exhibits || []);
    if (!titles.length) return "";
    var m = P.model(titles.map(function (t) { return { title: t, colleges: [], kind: "consider" }; }));
    var key = "cba" + (++adoptChips.seq);
    adoptChips.byKey[key] = { m: m, college: college, r: r };
    wireAdoptChips();
    return '<p class="cb-adopt">' + P.chipHtml(m, { home: college, attrs: ' data-cb-adopt="' + key + '"' }) + "</p>";
  }
  function relabelAdoptChips() {
    var P = window.CPL_ADOPT_PANEL;
    if (!P || typeof document === "undefined") return;
    var list = document.querySelectorAll("[data-cb-adopt]");
    for (var i = 0; i < list.length; i++) {
      var c = adoptChips.byKey[list[i].getAttribute("data-cb-adopt")];
      if (c) list[i].textContent = P.label(c.m, c.college);
    }
  }
  function wireAdoptChips() {
    if (adoptChips.wired || typeof document === "undefined") return;
    adoptChips.wired = true;
    var P = window.CPL_ADOPT_PANEL;
    if (P && typeof P.load === "function") {
      Promise.resolve(P.load(ADOPT_CATALOG_URL)).then(function () {
        if (typeof setTimeout === "function") setTimeout(relabelAdoptChips, 0); else relabelAdoptChips();
      }, function () {});
    }
    document.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest("[data-cb-adopt]") : null;
      if (!t) return;
      var c = adoptChips.byKey[t.getAttribute("data-cb-adopt")], P2 = window.CPL_ADOPT_PANEL;
      if (!c || !P2) return;
      e.preventDefault();
      var key = t.getAttribute("data-cb-adopt");
      P2.open(t, c.m, { home: c.college, adopterCollege: c.college, sub: c.college,
        course: { code: (c.r.courses || [])[0] || "", title: c.r.occupation || "" },
        program: { id: ("my-college " + c.college).slice(0, 120), label: c.college + " — My College" },
        refind: function () { return document.querySelector('[data-cb-adopt="' + key + '"]'); } });
    });
  }

  function oppRow(r, labels, college) {
    var tier = String(r.priority || "").toLowerCase();
    labels = labels || {};
    var secs = r.cip_sectors || [];
    // Everything the search box matches on, lowercased once at build time so
    // filtering is a substring test rather than a walk of the DOM. The credit
    // recommendations are in here too: a coordinator searches for the course
    // they already teach, and before this they could not reach it.
    var q = [r.occupation, r.soc, r.program_evidence]
      .concat(r.programs || [], r.courses || [], r.exhibits || [],
              (r.exhibit_detail || []).reduce(function (a, x) {
                return a.concat([x.cer]).concat((x.recs || []).map(function (c) {
                  return (c.course || "") + " " + (c.credit || "");
                }));
              }, []))
      .filter(Boolean).join(" ").toLowerCase();
    /* `data-cip` is the filter's whole mechanism: a space-delimited set of
     * 2-digit sectors, or "none" when the matched programs carry no CIP. The
     * sentinel is deliberate — an empty attribute would be indistinguishable
     * from a row the filter should skip, and "no CIP" is a real answer a reader
     * picks on purpose. */
    var h = '<article class="cb-opp" data-tier="' + esc(r.priority || "")
      + '" data-cip="' + esc(secs.length ? secs.join(" ") : "none")
      + '" data-q="' + esc(q) + '">'
      + '<div class="cb-opp-h">'
      + '<span class="cb-opp-t ' + esc(tier) + '" title="' + esc(labels[r.priority] || "") + '">'
      + esc(r.priority || "") + "</span>"
      + "<h4>" + esc(r.occupation || "") + "</h4>"
      + (r.soc ? '<span class="cb-opp-soc">SOC ' + esc(r.soc) + "</span>" : "")
      + '<span class="cb-opp-fit">' + esc(OPP_FITS[r.fit] || r.fit || "") + "</span>"
      + "</div><div class=\"cb-opp-b\">";
    h += '<div><p class="lbl">Programs</p>' + oppChips(r.programs)
      + '<p class="lbl">Courses that carry the content</p>' + oppChips(r.courses) + "</div>";
    h += '<div><p class="lbl">MAP exhibits and what they grant</p>' + cerBlock(r) + adoptChipFor(r, college)
      + '<p class="lbl">What this tier means</p><p class="cb-opp-ev">'
      + esc(labels[r.priority] || "") + "</p></div>";
    h += '<div><p class="lbl">Why this occupation matched</p><p class="cb-opp-ev">'
      + (r.program_evidence
          ? "Matched on <b>" + esc(r.program_evidence) + "</b> in this college's own catalog. Confirm before acting."
          : "No matching term recorded.")
      + "</p>"
      + (r.education ? '<p class="lbl">Typical entry education</p><p class="cb-opp-ev">'
          + esc(r.education) + "</p>" : "")
      + "</div>";
    return h + "</div></article>";
  }

  /* One collapsed drawer of occupation names. Returns "" for an empty list, so
   * a college with nothing in a bucket gets no drawer rather than an open
   * question with no answer under it. */
  function oppDrawer(list, summary, note) {
    if (!list || !list.length) return "";
    return '<details class="cb-strat"><summary>' + list.length + " " + esc(summary)
      + "</summary>" + '<p class="cb-opp-ev" style="margin-top:8px">' + esc(note) + "</p>"
      + '<div style="margin-top:8px">' + oppChips(list) + "</div></details>";
  }

  /* PURE — every input explicit, so the states below can be asserted without
   * standing up a college selection and a Supabase read. `oppsBody()` is the
   * thin wrapper that reads them off `state`. */
  function oppsBodyFor(opps, college, oppsState, filter, cip) {
    filter = filter || [];
    cip = cip || "";
    if (!college) {
      return '<div class="cb-opp-empty">Pick a college above to see what it could already give credit for.</div>';
    }
    if (oppsState === "idle" || oppsState === "loading") {
      return '<div class="cb-opp-empty">Loading the occupation register…</div>';
    }
    /* ⚠ A COLLEGE WITH NO CONSORTIUM IS NOT A COLLEGE WITH NOTHING. The
     * register reads a college against its region's occupation list; Calbright
     * is statewide and online and belongs to no region, so there is no list to
     * read it against. Said as that, never as an empty register. */
    if (oppsState === "noregion") {
      return '<div class="cb-opp-empty">' + esc(college) + " belongs to no regional Strong Workforce "
        + "consortium, so there is no regional occupation list to read it against.</div>";
    }
    if (oppsState === "error" || !opps) {
      return '<div class="cb-opp-empty">The occupation register could not be loaded. '
        + "Everything else on this page is unaffected.</div>";
    }
    var meta = opps.meta || {}, d = (opps.colleges || {})[college] || null;
    /* ⚠ "NOT IN THIS SET" IS NOT "NOTHING TO ADOPT". The register covers one
     * region; a college outside it has been measured against nothing, and
     * rendering that as an empty list would read as a finding about the college.
     * Same failure family the rest of this tab guards: a read we did not make is
     * never a zero. */
    if (!d) {
      return '<div class="cb-opp-empty">' + esc(college) + " is not in "
        + esc(meta.region || "this region") + "'s occupation set, so there is nothing to show here yet. "
        + "The register currently covers " + esc(String((meta.colleges || []).length))
        + " colleges.</div>";
    }
    var acc = meta.accuracy || {};
    var h = '<div class="cb-note"><b>' + esc(acc.precision || "About nine in ten")
      + " of the rows below hold up, and the list finds " + esc(acc.recall || "roughly half")
      + " of what a reviewer finds.</b> Checked against "
      + esc(String(acc.rulings || 139)) + " occupations reviewed by hand at "
      + esc(acc.scored_at || "one college") + ". Read a row as a candidate and a gap as unconfirmed — "
      + "faculty confirm every match before a college acts on it."
      /* ⚠ SAY WHEN THE SCORE TRAVELLED. The figures were measured at one college
       * against ITS region's occupation list; a register for a different region
       * is a different mix of work, so the same matcher can perform differently
       * on it. Derived from the data rather than written in: the scoring college
       * is outside this register exactly when the register does not list it, so
       * the sentence appears on a Bay page and disappears on a Central Valley
       * one with no edit. Quoting a transferred score in silence is the failure
       * this guards. */
      + (acc.scored_at && (meta.colleges || []).indexOf(acc.scored_at) === -1
          ? " That measurement comes from a college outside " + esc(meta.region || "this region")
            + ". Occupation mixes differ by region, so read the figures here as indicative."
          : "")
      + "</div>";

    var counts = {}, cipCounts = {};
    d.rows.forEach(function (r) {
      counts[r.priority] = (counts[r.priority] || 0) + 1;
      var secs = r.cip_sectors && r.cip_sectors.length ? r.cip_sectors : ["none"];
      secs.forEach(function (c) { cipCounts[c] = (cipCounts[c] || 0) + 1; });
    });
    h += '<div class="cb-opp-tools">';
    h += '<button type="button" class="cb-opp-f" data-tier="" aria-pressed="'
      + (filter.length ? "false" : "true") + '">All ' + d.rows.length + "</button>";
    OPP_TIERS.forEach(function (t) {
      if (!counts[t.key]) return;
      h += '<button type="button" class="cb-opp-f" data-tier="' + t.key + '" aria-pressed="'
        + (filter.indexOf(t.key) >= 0 ? "true" : "false") + '">'
        + esc(t.word) + " " + counts[t.key] + "</button>";
    });

    /* ⚠ A SELECT, NOT CHIPS. Eighteen sectors with names as long as
     * "Agricultural/Animal/Plant/Veterinary Science and Related Fields" is a
     * second full row of controls above the content — and a chip row that wraps
     * to three lines is the thing the tier chips were just trimmed for.
     * ⚠ ONLY THE SECTORS PRESENT, each with its count: a control offering a
     * choice that yields nothing is how a reader concludes the page is broken.
     * The labels are baked into the data file so this tab need not pull the
     * 277 KB CIP crosswalk to name fifty families. */
    var cipKeys = Object.keys(cipCounts).filter(function (c) { return c !== "none"; }).sort();
    if (cipKeys.length) {
      var lbl = meta.cip_sector_labels || {};
      h += '<label class="cb-opp-cip"><span>CIP Sector</span>'
        + '<select class="cb-opp-cipsel" aria-label="Narrow this register to one CIP Sector">'
        + '<option value=""' + (cip ? "" : " selected") + ">Every sector ("
        + d.rows.length + ")</option>";
      cipKeys.forEach(function (c) {
        h += '<option value="' + esc(c) + '"' + (cip === c ? " selected" : "") + ">"
          + esc(c + " — " + (lbl[c] || ("CIP sector " + c))) + " (" + cipCounts[c] + ")</option>";
      });
      if (cipCounts.none) {
        h += '<option value="none"' + (cip === "none" ? " selected" : "") + ">"
          + esc(OPP_NO_CIP) + " (" + cipCounts.none + ")</option>";
      }
      h += "</select></label>";
    }

    h += '<input type="search" class="cb-opp-q" placeholder="Search occupation, program, course or credit"'
      + ' aria-label="Search this register">';
    h += '<span class="cb-opp-count" role="status"></span></div>';

    h += '<div class="cb-opp-list">' + d.rows.map(function (r) { return oppRow(r, meta.priority_labels, college); }).join("") + "</div>";

    /* ⚠ WHAT IS NOT LISTED IS STILL NAMED, IN THREE DRAWERS.
     * Sam, 2026-09-17: "No need to list items where the college has no aligned
     * course or program" — so 80% of the rows leave the register. They stay
     * reachable, and they stay SEPARATE, because they are three different facts
     * and one heading would misreport two of them: a statewide credit
     * recommendation the college does not teach toward, an exhibit the college
     * has already adopted with no program found, and an occupation nothing in
     * California covers. Collapsed into one "nothing here" they would read as a
     * finding about the college, which is the failure this whole tab guards. */
    h += oppDrawer(d.not_teaching,
      "occupations with a credit recommendation this college does not teach toward",
      "California holds a credit recommendation for each of these and this college's catalog "
        + "shows no matching program. Recall is " + (acc.recall || "roughly half")
        + ", so read each as a question for the room rather than a settled gap.");
    h += oppDrawer(d.adopted_no_program,
      "occupations this college is already on the exhibit for, with no program found",
      "The matcher reached the exhibit and missed the program. Someone who knows this "
        + "catalog can say in a moment which program belongs here, and that correction is "
        + "worth more than the row would have been.");
    h += oppDrawer(d.unmatched,
      "occupations with no program and no credit recommendation found",
      "Recall is " + (acc.recall || "roughly half") + ", so treat these as unconfirmed "
        + "rather than settled. If this college teaches one of them, that is the matcher "
        + "missing it, not the college lacking it.");
    return h;
  }

  function oppsBody() {
    var v = oppsView();
    return oppsBodyFor(v.opps, state.college, v.st,
      state.oppsFilter, state.oppsCip);
  }

  /* Filtering acts on the DOM, never through render(): a rewrite of innerHTML
   * would drop the search box's focus and caret on every keystroke. */
  function wireOpps(root) {
    var list = root.querySelector(".cb-opp-list");
    if (!list) return;
    var box = root.querySelector(".cb-opp-q");
    var out = root.querySelector(".cb-opp-count");
    var rows = Array.prototype.slice.call(list.querySelectorAll(".cb-opp"));

    var cipSel = root.querySelector(".cb-opp-cipsel");

    function apply() {
      var q = (box && box.value || "").trim().toLowerCase();
      var tiers = state.oppsFilter, cip = state.oppsCip, shown = 0;
      rows.forEach(function (el) {
        var okT = !tiers.length || tiers.indexOf(el.getAttribute("data-tier")) >= 0;
        /* ⚠ PAD BOTH SIDES BEFORE THE SUBSTRING TEST. `data-cip` is a
         * space-delimited SET ("46 47"), so a bare indexOf("4") would match
         * every sector beginning with 4 and a bare indexOf("11") would match
         * "11" inside a longer run. The padding makes it a token test. */
        var okC = !cip
          || (" " + (el.getAttribute("data-cip") || "") + " ").indexOf(" " + cip + " ") >= 0;
        var okQ = !q || (el.getAttribute("data-q") || "").indexOf(q) >= 0;
        var ok = okT && okC && okQ;
        el.hidden = !ok;
        if (ok) shown++;
      });
      if (out) out.textContent = shown === rows.length
        ? rows.length + " occupations"
        : shown + " of " + rows.length + " occupations";
    }

    if (cipSel) cipSel.onchange = function () {
      state.oppsCip = cipSel.value || "";
      apply();
    };

    Array.prototype.forEach.call(root.querySelectorAll(".cb-opp-f"), function (b) {
      b.onclick = function () {
        var t = b.getAttribute("data-tier");
        if (!t) state.oppsFilter = [];
        else {
          var i = state.oppsFilter.indexOf(t);
          if (i >= 0) state.oppsFilter.splice(i, 1); else state.oppsFilter.push(t);
        }
        Array.prototype.forEach.call(root.querySelectorAll(".cb-opp-f"), function (o) {
          var ot = o.getAttribute("data-tier");
          o.setAttribute("aria-pressed",
            (ot ? state.oppsFilter.indexOf(ot) >= 0 : !state.oppsFilter.length) ? "true" : "false");
        });
        apply();
      };
    });
    if (box) box.oninput = apply;
    apply();
  }

  /* ── Render ──────────────────────────────────────────────────────────── */

  /* ⚠ THE PANE'S LOADING PLACEHOLDER IS AN INLINE STYLE, AND INLINE BEATS US.
   * Both mirrored HTMLs ship `#college-briefing-root` with a dashed border, a
   * tinted background, 28px of padding and `text-align:center` — correct for
   * "Loading College Briefing…", and still applied to everything rendered on
   * top of it. Inline styles out-rank any selector, so `#college-briefing-root
   * {text-align:left}` in ensureCss() never won.
   *
   * ⭐ THAT IS WHY THE PROSE LOOKED CENTERED INSIDE A LEFT-ALIGNED PAGE (Sam,
   * 2026-08-21: "narrow paragraphs together with full width content… looks
   * awkward"). Every paragraph with a measure cap — the welcome line, Sierra's
   * own description — rendered its text CENTERED inside a left-anchored box, so
   * it read as a ragged column floating in the middle of a wide tab. The cap
   * was never the problem; the inheritance was.
   *
   * Cleared here rather than in the HTML because the placeholder still has a
   * job before this module loads, and because clearing it in JS is one edit
   * instead of two mirrored ones (Rule 4). Idempotent, and only ever removes
   * the four properties the placeholder sets. */
  function shedPlaceholder(root) {
    if (!root || !root.style || root.getAttribute("data-cb-shed") === "1") return;
    ["border", "background", "color", "padding", "textAlign"].forEach(function (k) {
      try { root.style[k] = ""; } catch (e) { /* jsdom-safe */ }
    });
    root.setAttribute("data-cb-shed", "1");
  }


  /* One collapsible detail section. Sam, 2026-08-12: Sierra AI is the tab and
   * everything under her opens on demand — "a minimal initial view with nested
   * expandable details for the inquisitive".
   *
   * ⚠ A CLOSED SECTION MUST STILL SAY SOMETHING. `summary` carries this
   * college's own figure into the header, so the shut page is a scannable
   * eight-line standing report rather than eight anonymous drawers. Collapsing
   * content is only "minimal" if what remains still informs; otherwise it is
   * just hidden, and a coordinator has to open all of it to find anything.
   *
   * Returns "" for an empty body, so a section with nothing to show never
   * renders as a drawer that opens onto blankness. */
  /* ── Step 1: who are you here as? ─────────────────────────────────────────
   * PURE. No main title above it (Sam, 2026-08-17) — the question IS the page
   * until it is answered, and a title over a single question is furniture.
   * A scope with no data renders DISABLED WITH ITS REASON rather than being
   * hidden: an option that silently is not there reads as "we never thought of
   * that", where a disabled one with a sentence reads as "known, not yet wired"
   * — which is the truth, and it is also how the next person knows to ask. */
  function scopePicker() {
    // A choice another tab handed over (the statewide map's Create Handout), offered
    // by name, so nobody lands on a college without having read its name.
    var last = rememberedLabel();
    var resume = last
      ? '<div class="cb-scope-again"><button type="button" class="cb-act" data-scope-resume="1">'
        + "Open " + esc(last) + "</button>"
        + '<span class="cb-scope-again-l">the college you chose on the statewide map</span></div>'
      : "";
    return '<div class="cb-scope" role="group" aria-label="Choose your view">'
      + '<h2 class="cb-scope-q">What would you like to look at?</h2>'
      + resume
      + '<div class="cb-scope-opts">'
      + SCOPES.map(function (s) {
          if (!s.ready) {
            return '<button type="button" class="cb-scope-b" disabled aria-disabled="true" title="'
              + esc(s.why) + '"><span class="cb-scope-l">' + esc(s.label) + "</span>"
              + '<span class="cb-scope-soon">Not yet available</span></button>';
          }
          return '<button type="button" class="cb-scope-b" data-scope="' + esc(s.k) + '">'
            + '<span class="cb-scope-l">' + esc(s.label) + "</span></button>";
        }).join("")
      + "</div>"
      + '<p class="cb-scope-note">Two regional views are not wired up yet — the groupings live on the MAP '
      + "Dashboard but are not in an export we hold. Hover either one to see what it needs.</p>"
      + "</div>";
  }

  /* ── Step 2: the list curated from that answer ────────────────────────────
   * One list, not two dropdowns. Which list depends entirely on step 1, which
   * is the point: a district office should never scroll 120 colleges to find
   * its district, and a college should never meet a district picker it does not
   * need. */
  function entityPicker(names, dIdx) {
    var scope = state.scope;
    var back = '<button type="button" class="cb-back" data-scope-clear="1">Change view</button>';
    if (scope === "district") {
      var districts = dIdx ? Object.keys(dIdx).sort() : [];
      if (!districts.length) {
        return '<div class="cb-scope">' + back
          + '<h2 class="cb-scope-q">Choose your district</h2>'
          + '<p class="cb-note">'
          + (state.roster === "loading" ? "Loading the district list…"
             : "The district list could not be read, so there is nothing to choose from. "
               + "That is a failed read, not an empty system — try again, or pick a college instead.")
          + "</p></div>";
      }
      return '<div class="cb-scope">' + back
        + '<h2 class="cb-scope-q">Choose your district</h2>'
        + '<div class="cb-ent">'
        + districts.map(function (d) {
            return '<button type="button" class="cb-ent-b" data-district="' + esc(d) + '">'
              + '<span class="cb-ent-l">' + esc(d.replace(/ Community College District$/, " CCD")) + "</span>"
              + '<span class="cb-ent-n">' + dIdx[d].length + " colleges</span></button>";
          }).join("")
        + "</div></div>";
    }
    if (scope === "swp") {
      var R = state.swpData && state.swpData.regions;
      var codes = R ? Object.keys(R).sort(function (a, b) {
        return R[a].name.localeCompare(R[b].name);
      }) : [];
      if (!codes.length) {
        return '<div class="cb-scope">' + back
          + '<h2 class="cb-scope-q">Choose your Strong Workforce region</h2>'
          + '<p class="cb-note">'
          + (state.swp === "loading" ? "Loading the consortium list…"
             : "The consortium list could not be read, so there is nothing to choose from. "
               + "That is a failed read, not an empty system — try again, or pick a college instead.")
          + "</p></div>";
      }
      return '<div class="cb-scope">' + back
        + '<h2 class="cb-scope-q">Choose your Strong Workforce region</h2>'
        + '<div class="cb-ent">'
        + codes.map(function (c) {
            return '<button type="button" class="cb-ent-b" data-swp="' + esc(c) + '">'
              + '<span class="cb-ent-l">' + esc(R[c].name) + "</span>"
              + '<span class="cb-ent-n">' + R[c].colleges.length + " colleges</span></button>";
          }).join("")
        + "</div></div>";
    }
    // College. 120 of them, so this is a SELECT with optional narrowing rather
    // than 120 buttons — a curated list is one you can get through, and a wall
    // of buttons is not.
    // ⚠ TWO NARROWINGS, AND THEY INTERSECT. District and consortium are
    // different groupings of the same colleges, so applying both is meaningful
    // (a district inside a region) and applying either alone is the common
    // case. The consortium one exists because a facilitator running a regional
    // meeting flips between that region's colleges, and picking them out of 120
    // by name is the thing she should not have to do.
    var shown = names;
    if (state.district && dIdx && dIdx[state.district]) shown = dIdx[state.district];
    if (state.swpRegion) {
      var inRegion = swpColleges(state.swpRegion);
      shown = shown.filter(function (n) { return inRegion.indexOf(n) >= 0; });
    }
    var districts2 = dIdx ? Object.keys(dIdx).sort() : [];
    var h = '<div class="cb-scope">' + back + '<h2 class="cb-scope-q">Choose your college</h2><div class="cb-bar cb-bar-pick">';
    if (districts2.length) {
      h += '<div><label for="cb-district">Narrow by district (optional)</label><select id="cb-district">'
        + '<option value="">All districts (' + names.length + " colleges)</option>"
        + districts2.map(function (d) {
            return '<option value="' + esc(d) + '"' + (d === state.district ? " selected" : "") + ">"
              + esc(d.replace(/ Community College District$/, " CCD")) + " (" + dIdx[d].length + ")</option>";
          }).join("")
        + "</select></div>";
    }
    var RR = state.swpData && state.swpData.regions;
    if (RR) {
      var rcodes = Object.keys(RR).sort(function (a, b) {
        return RR[a].name.localeCompare(RR[b].name);
      });
      h += '<div><label for="cb-swp">Narrow by Strong Workforce region (optional)</label>'
        + '<select id="cb-swp">'
        + '<option value="">All regions (' + names.length + " colleges)</option>"
        + rcodes.map(function (c) {
            return '<option value="' + esc(c) + '"' + (c === state.swpRegion ? " selected" : "") + ">"
              + esc(RR[c].name) + " (" + RR[c].colleges.length + ")</option>";
          }).join("")
        + "</select></div>";
    }
    h += '<div><label for="cb-college">College</label><select id="cb-college">'
      + '<option value="">Choose a college…</option>'
      + shown.map(function (n) {
          return '<option value="' + esc(n) + '"' + (n === state.college ? " selected" : "") + ">" + esc(n) + "</option>";
        }).join("")
      + "</select></div></div></div>";
    return h;
  }

  /* PURE. What the tab is currently showing, as a name. Used for the welcome
   * title, the report, and Sierra's context. Statewide has no entity — it is
   * named rather than left blank, because "Welcome" with nothing after it is
   * the shape of a bug. */
  function scopeLabel() {
    if (state.scope === "college") return state.college || null;
    if (state.scope === "district") return state.district || null;
    if (state.scope === "swp") {
      // The consortium's own name, never its code — "Bay Area", never "Bay",
      // and never "IE/D" in a heading someone reads aloud in a meeting.
      return state.swpRegion ? swpName(state.swpRegion) : null;
    }
    if (state.scope === "statewide") return "California Community Colleges";
    return null;
  }
  function scopeReady() {
    if (!state.scope) return false;
    if (!scopeNeedsEntity(state.scope)) return true;
    if (state.scope === "college") return !!state.college;
    if (state.scope === "swp") return !!state.swpRegion;
    return !!state.district;
  }

  /* ── Step 3: the header once a choice is made ─────────────────────────────
   * Sam: the title arrives AFTER the choice. It is a NAME AND ITS CONTROLS and
   * nothing else — no prose. The one sentence it used to carry was struck on
   * 2026-08-21 for describing the assistant that describes itself directly
   * below; see the note where it used to be. */
  function welcomeHead(embed) {
    var name = scopeLabel();
    if (!name) return "";
    /* Embedded in CPL Pathways: its own college line already names the college and carries
       the CPL Visual, the extract and the way to another college. */
    if (embed) {
      return '<div class="cb-welcome cb-welcome-embed"><div class="cb-welcome-row">'
        + '<div class="cb-welcome-acts"><button type="button" class="cb-act" id="cb-report">Create a briefing</button></div></div>'
        + '<div class="cb-allctl"><button type="button" class="cb-act cb-act-q" data-all="open">Expand all</button>'
        + '<button type="button" class="cb-act cb-act-q" data-all="close">Collapse all</button></div>'
        + "</div>";
    }
    var title = state.scope === "statewide" ? "Statewide CPL view" : "Welcome, " + name;
    return '<div class="cb-welcome">'
      + '<div class="cb-welcome-row">'
      + '<h2 class="cb-welcome-t">' + esc(title) + "</h2>"
      + '<div class="cb-welcome-acts">'
      + '<button type="button" class="cb-act" id="cb-report">Create a briefing</button>'
      // Ashley's opportunity workbook and its one-page summary (Sam, 2026-10-20):
      // one college's courses, programs, exhibits and the CPL it could add.
      + (state.scope === "college" && state.college
          ? '<a class="cb-act" id="cb-oppvisual" target="_blank" rel="noopener" href="' + esc(opportunityPageUrl(state.college)) + '">Create My College CPL Plan</a>'
            + '<button type="button" class="cb-act" id="cb-workbook">Download CPL Extract</button>'
            + (window.CPL_TABS && typeof window.CPL_TABS.navigate === "function"
                ? '<button type="button" class="cb-act" id="cb-pathways">Open CPL Pathways</button>' : "")
          : "")
      // Two ways back, because they are different journeys. Switching college is
      // the common one and must not cost a trip through "who are you" — that
      // question is answered once. "Change view" is the rarer, deliberate one.
      + (scopeNeedsEntity(state.scope)
          ? '<button type="button" class="cb-back" data-entity-clear="1">Choose another '
            + (state.scope === "district" ? "district" : "college") + "</button>"
          : "")
      + '<button type="button" class="cb-back" data-scope-clear="1">Change view</button>'
      + "</div></div>"
      /* ⚠ THERE WAS A SENTENCE HERE AND IT SAID WHAT SIERRA ALREADY SAYS
       * (struck 2026-08-21, Sam: "Strike 'Ask Sierra anything about…' It's
       * redundant with the text under the Sierra AI logo"). It read "Ask Sierra
       * anything about CPL at this college, or open a section below for the
       * detail behind it." — three lines above a box whose own first line is
       * "Ask her anything about credit for prior learning."
       *
       * This is #1231's duplicate-description problem for the third time: the
       * tab printed a heading + description, the widget printed its own, #1231
       * removed the tab's copy, and this paragraph grew back one level up. Do
       * not reintroduce a description of Sierra here. If the header needs to
       * point somewhere, point at something Sierra is NOT — and prefer a
       * control to a sentence about one. */
      + '<div class="cb-allctl"><button type="button" class="cb-act cb-act-q" data-all="open">Expand all</button>'
      + '<button type="button" class="cb-act cb-act-q" data-all="close">Collapse all</button></div>'
      + "</div>";
  }

  function sec(id, title, summary, body) {
    if (!body) return "";
    return '<details class="cb-sec" data-sec="' + esc(id) + '"' + (state.open[id] ? " open" : "") + ">"
      + '<summary class="cb-sum"><h3 class="cb-sum-t">' + esc(title) + "</h3>"
      + (summary ? '<span class="cb-sum-v">' + summary + "</span>" : "")
      + "</summary>"
      + '<div class="cb-sec-b">' + body + "</div></details>";
  }

  /* The team's strategies for ONE funding priority, nested inside that
   * priority's row. Sam, 2026-08-12: as a flat list of 22 they "look like a
   * long list of intimidating to-dos" — 19 of which carried a bare "not
   * measured here" flag. Attached to the funding they count toward, in groups of
   * six to ten, they read as what they are: the team's suggestions for this priority.
   *
   * The "not measured here" flag is dropped in this view. It was honest and
   * it was noise: a reader opening a priority wants the advice, and a row of
   * identical disclaimers is what made the list feel like an audit. Measures
   * still show wherever one exists. */
  /* PURE. Is it safe to nest THIS program's strategies inside THOSE funding
   * priority rows? The money is on one side and the advice on the other, and
   * attaching priority 1's steps to priority 3's cap would be silent and
   * wrong in a way a reader would act on — so the join is worth stating.
   *
   * IDENTITY IS THE JOIN (2026-08-20). It used to be POSITION, which held by
   * construction while both sides walked one ordered set — but the curator can
   * now drag the priority cards into their own order, and a reordered pair
   * still holds three entries on each side, so a count gate cannot see it.
   * Each funding priority carries `src`, its index in the stored config, and
   * each program priority carries `key`, the same index; they join exactly, in
   * any display order. Count equality stays as the outer gate, and the
   * fallback to position keeps a funding module that predates `src` working.
   *
   * ⚠ It is deliberately NOT metric equality, which looks stricter and is
   * worse: the funding module loads its Supabase overlay asynchronously, so
   * between `state.funding = "ready"` and onModelChange it is still on the
   * baked defaults and its metric strings legitimately differ from ours. A
   * metric gate would drop the strategies out of the funding box for that
   * window and then move them back — a visible flap caused by a check, not by
   * a fault. Real drift between the two lists is caught in
   * tests/college_briefing.test.js against the SHIPPED config and module,
   * which is where a structural change should fail. */
  function prioritiesAlign(prios, program) {
    if (!prios || !program || !program.priorities) return false;
    var counted = prios.filter(function (p) { return !unlistedAndUnfunded(p, program); });
    if (!counted.length || counted.length !== program.priorities.length) return false;
    // A reorder makes POSITION the wrong join (both lists still hold three
    // entries, so the count gate cannot see it). Where the funding module
    // reports a source index, every priority must resolve through it.
    var withSrc = counted.filter(function (p) { return p && p.src != null; });
    if (!withSrc.length) return true;
    return withSrc.length === counted.length && withSrc.every(function (p) {
      return !!programPriorityFor(program, p, -1);
    });
  }

  /* PURE. A funding priority the stored config does not list and that holds
   * no share — Priority 4, career attainment, from 2026-09-22 until a curator
   * edits it. The model carries it from its baked defaults, so it has no steps
   * to nest and no funding to misattach: it stays out of the count gate above,
   * and out of the funding box, until it is given a share or a config entry.
   * Counting it would have sent every college's steps to the standalone list
   * the day a fourth card appeared. */
  function unlistedAndUnfunded(p, program) {
    if (!p || p.src == null || (Number(p.share) || 0) > 0) return false;
    var listed = program && program.priorities && program.priorities.some(function (pp) {
      return String(pp.key) === String(p.src);
    });
    return !listed;
  }

  /* PURE. The program priority that belongs to THIS funding priority.
   * IDENTITY FIRST: `p.src` is the funding module's source index and `key` is
   * the same index as the config stores it, so they join exactly whatever
   * order the cards are shown in. Position is the fallback for a funding
   * module that predates `src`. */
  function programPriorityFor(program, p, i) {
    if (!program || !program.priorities) return null;
    if (p && p.src != null) {
      for (var j = 0; j < program.priorities.length; j++) {
        if (String(program.priorities[j].key) === String(p.src)) return program.priorities[j];
      }
      return null;
    }
    return program.priorities[i] || null;
  }

  // One through nine spelled out, as the CO style guide asks; figures from 10.
  // `cap` capitalizes a word that opens a label or a sentence.
  function numWord(n, cap) {
    var w = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"][n];
    if (w == null) return String(n);
    return cap ? w.charAt(0).toUpperCase() + w.slice(1) : w;
  }

  function stratHtml(items, label, open) {
    if (!items || !items.length) return "";
    var n = items.length;
    // Sam, 2026-10-01 (mockup card 10): the steps name who suggests them; a
    // college reader does not know "the team". `open`: the funding block's
    // steps arrive open (Sam, 2026-10-15, call 4: "Open one copy").
    return '<details class="cb-strat"' + (open ? " open" : "") + '><summary>' + numWord(n, true) + " " + (n === 1 ? "step" : "steps")
      + " the CPL Initiative suggests" + (label ? " for " + esc(label) : "") + "</summary><ol>"
      + items.map(function (i) {
          var s = "<li>" + esc(i.text);
          if (i.measure) {
            s += '<div class="cb-m"><b>' + esc(i.measure.headline) + "</b></div>";
            if (i.measure.detail) s += '<div class="cb-d">' + esc(i.measure.detail) + "</div>";
          } else if (i.noData) {
            s += '<div class="cb-d">We hold no figure for this college — that is not the same as zero.</div>';
          }
          return s + "</li>";
        }).join("")
      + "</ol></details>";
  }

  function itemHtml(i) {
    var h = '<div class="cb-item"><div class="cb-t">' + esc(i.text);
    if (!i.measured) h += '<span class="cb-flag" title="No measurement exists for this step yet — it is advice, not a score.">not measured here</span>';
    h += "</div>";
    if (i.measure) {
      h += '<div class="cb-m"><b>' + esc(i.measure.headline) + "</b></div>";
      if (i.measure.fraction) {
        var w = Math.max(0, Math.min(100, i.measure.fraction.pct));
        h += '<div class="cb-bfrac"><i style="width:' + w + '%"></i></div>';
      }
      if (i.measure.detail) h += '<div class="cb-d">' + esc(i.measure.detail) + "</div>";
    } else if (i.noData) {
      h += '<div class="cb-d">We hold no figure for this college — that is not the same as zero.</div>';
    }
    return h + "</div>";
  }

  /* ── Per-college detail ──────────────────────────────────────────────────
   * Fetched when a college is picked. Three reads, all of published aggregates
   * — never the student grain, which is reviewer-gated and too slow to
   * aggregate live (measured >60s against a 1.7-5.0s budget).
   *
   * A FAILED READ IS `null`, NEVER 0. Every consumer below distinguishes "we
   * could not read this" from "this college has none", because collapsing them
   * is how a blind spot becomes a reported zero.
   */
  function loadCollege(name, root) {
    var id = state.data && state.data.nameToId && state.data.nameToId[name];
    if (id == null) { state.detail = null; state.detailFor = name; return Promise.resolve(); }
    state.detailLoading = true; state.detailError = null; state.detailFor = name;
    var h = authHeaders();
    var SRC = sources();
    var q = encodeURIComponent('{"' + name.replace(/"/g, '\\"') + '"}');
    return Promise.all([
      jget(REST + "/map_credential_student_rollup?college_id=eq." + id
         + "&select=unified_title,cpl_types,students,students_suppressed,potential_units,"
         + "applied_units,transcribed_units,apprenticeship_units,rows_needs_action", { headers: h }),
      jget(REST + "/chatbox_credentials?adopter_colleges=cs." + q
         + "&select=unified_title,cpl_types,statewide", { headers: h }),
      jget(REST + "/chatbox_credentials?potential_colleges=cs." + q
         + "&select=unified_title,cpl_types,statewide,ccc_rec,adopter_colleges", { headers: h }),
      jget(REST + "/" + SRC.goal2 + "?college_id=eq." + id
         + "&select=dest,rows_n,students,suppressed,reason", { headers: h }),
      readWaiting(id, SRC),
      readDrafts(id)
    ]).then(function (r) {
      state.detail = { rollup: r[0] || [], adopted: r[1] || [], potential: r[2] || [],
                       goal2: r[3] || [], waiting: r[4] || [],
                       // null is a failed read, and the section stays off the page.
                       drafts: r[5] ? collegeDrafts(r[5]) : null };
      state.detailLoading = false;
    }).catch(function (e) {
      state.detail = null; state.detailLoading = false;
      state.detailError = e.message || String(e);
    }).then(function () { if (root) render(root); });
  }

  /* What the "already articulated, waiting" units actually CONSIST of.
   * Same filter as map_college_credit_summary.articulated_waiting
   * (kb/supabase_map_college_credit_summary.sql line 33) so the breakdown
   * sums to the headline exactly — a list that did not reconcile with the
   * number above it would be worse than no list. */
  function readWaiting(id, SRC) {
    return jget(REST + "/" + SRC.waiting + "?college_id=eq." + id + SRC.waitingQuery);
  }
  /* Drafts for the college (Sam, sheet 42 card 3). The harvest keys its
   * program records by the catalog-data name, so the registry turns this
   * college_id into that name first. A college the harvest has not read
   * has no registry match or no items: an empty list, never an error.
   * The items come from program_record_college_items, one row an item the
   * college owns (S386): Cerritos's 577 rows, where every record's display
   * was about 4 MB. */
  function readDrafts(id) {
    return jget(REST + "/program_source_registry?college_id=eq." + id + "&select=college").then(function (rows) {
      if (!rows) return null;
      if (!rows.length) return [];
      return jgetAll(REST + "/program_record_college_items?college=eq." + encodeURIComponent(rows[0].college)
        + "&select=program_title,control_number,award,catalog_year,n,kind,text&order=control_number,n");
    });
  }

  /* ── Drafts for the college, for review ────────────────────────────────
   * The program requirements harvest compares each program's catalog with the
   * state's Program Course File and with MAP, and a place where the college's
   * own records list different courses becomes a draft for the college (Sam,
   * sheet 32 card 2: the harvest tab and My College). On sheet 42 card 3
   * (2026-10-05 20:58Z) he chose "Show them now": a college reads its drafts
   * here, marked for review, while the MAP team decides when to send each one.
   * The facts are the display build's, word for word; this page adds no
   * judgment of its own. The rows are program_record_college_items', one an
   * item, and that view keeps only the gaps the college owns: a gap the reading
   * procedure owns is the MAP team's work and never reaches this page. PURE. */
  function collegeDrafts(rows) {
    var out = [], at = {};
    (rows || []).forEach(function (r) {
      if (!r || !r.text) return;
      var key = r.control_number || "";
      var d = at[key];
      if (!d) {
        d = at[key] = { program: r.program_title || "", award: r.award || "", control_number: key,
                        catalog_year: r.catalog_year || "", items: [] };
        out.push(d);
      }
      d.items.push({ kind: r.kind || "", text: r.text });
    });
    return out;
  }
  /* PURE. The section's summary and body, or null when there is nothing to
   * review (or the read failed). */
  function draftsSection(drafts) {
    if (!drafts || !drafts.length) return null;
    var n = 0;
    drafts.forEach(function (d) { n += d.items.length; });
    var body = '<p class="cb-d"><span class="cb-tag cb-tag-rev">For review</span> '
      + "The MAP team read your catalog for the CPL Initiative and compared each program's requirements with "
      + "the state's Program Course File and with MAP. Each item below is a place where those records list "
      + "different courses. Your curriculum office and articulation officer keep these records, and the MAP "
      + "team will follow up with you on each one.</p>";
    drafts.forEach(function (d) {
      // The heading identifies the program and says nothing of who read its record (Sam, 2026-12-30: "we moved away
      // from defining confirmed programs as human curated and somehow confirmed"). The items' read holds no confidence.
      var meta = [d.award, d.control_number ? "control number " + d.control_number : "",
                  d.catalog_year ? d.catalog_year + " catalog" : ""].filter(Boolean).join(", ");
      body += '<h4 class="cb-dr-h">' + esc(d.program) + (meta ? ' <span class="cb-dr-m">(' + esc(meta) + ")</span>" : "") + "</h4>"
        + '<ul class="cb-dr">' + d.items.map(function (i) {
          return "<li>" + (i.kind ? esc(i.kind) + ": " : "") + esc(i.text) + "</li>";
        }).join("") + "</ul>";
    });
    body += '<p class="cb-note">Beta draft. When you know which record is current, tell the MAP team, and '
      + "CPL Pathways will show your programs as you publish them.</p>";
    var summary = n + (n === 1 ? " item" : " items") + " in " + drafts.length
      + (drafts.length === 1 ? " program" : " programs") + ", for review";
    return { summary: summary, body: body, items: n };
  }

  /* PURE. Roll the per-college reads up per CPL type. Counts are FLOORS: only
   * ~4% of student rows carry a nameable credential, so `students` here is what
   * we can SEE, never a total. That is why `articulated` (from the curated
   * catalog, which is complete) and `students` (from the grain, which is not)
   * are reported side by side rather than as one number. */
  function byCplType(detail) {
    if (!detail) return null;
    var out = CPL_TYPES.map(function (t) {
      var adopted = detail.adopted.filter(function (c) {
        return (c.cpl_types || []).indexOf(t.key) >= 0; });
      var pot = detail.potential.filter(function (c) {
        return (c.cpl_types || []).indexOf(t.key) >= 0; });
      var roll = detail.rollup.filter(function (r) {
        return (r.cpl_types || []).indexOf(t.key) >= 0; });
      var students = 0, seen = false, supp = 0;
      roll.forEach(function (r) {
        if (r.students != null) { students += r.students; seen = true; }
        else if (r.students_suppressed) supp++;
      });
      // Best three adoption candidates, by how many peers already run it —
      // peer adoption is the honest proxy for "well-trodden", and it ranks
      // OPPORTUNITIES, never colleges.
      var cands = pot.slice().sort(function (a, b) {
        return (b.adopter_colleges || []).length - (a.adopter_colleges || []).length;
      }).slice(0, 3).map(function (c) {
        return { title: c.unified_title, peers: (c.adopter_colleges || []).length,
                 statewide: !!c.statewide, rec: c.ccc_rec || null };
      });
      return {
        key: t.key, label: t.label,
        articulated: adopted.length,
        couldAdopt: pot.length,
        couldAdoptStatewide: pot.filter(function (c) { return c.statewide; }).length,
        students: seen ? students : null,
        suppressedCells: supp,
        candidates: cands
      };
    });
    return out;
  }

  /* PURE. The five headline figures. Each carries its own denominator. */
  function standing(summary, detail) {
    if (!summary) return null;
    var elig = numN(summary.dormant_credits), art = numN(summary.articulated_waiting),
        app = numN(summary.applied_credits), tr = numN(summary.transcribed_credits),
        stu = numN(summary.students);
    var appr = null;
    if (detail) {
      appr = 0;
      detail.rollup.forEach(function (r) {
        if (r.apprenticeship_units != null) appr += Number(r.apprenticeship_units) || 0; });
    }
    return { eligible: elig, articulatedWaiting: art, applied: app, transcribed: tr,
             students: stu, apprenticeshipUnits: appr };
  }

  /* ── What the waiting credit actually is ─────────────────────────────────
   * PURE. `articulated_waiting` is the page's lead figure — "the cheapest
   * credit you will ever give a student". This says what it CONSISTS of, and
   * the answer is startlingly uniform.
   *
   * Measured 2026-08-11 across all 64,074 waiting units statewide:
   *   87.7%  Credit for Basic Military Service → a GE area
   *   10.5%  Credit for Basic Military Service → elective
   *    0.6%  Credit for Basic Military Service → a specific course
   *    1.3%  everything else (814 units, 8 colleges, 310 rows)
   * 65 of the 73 colleges with any waiting credit are 100% basic military
   * service; the average college is 96.2%.
   *
   * That matters for the copy. A coordinator reading "already articulated,
   * waiting" pictures a varied pile of CTE certifications and braces for 300
   * judgment calls. It is very nearly one repeated decision — which is the
   * best news on this page, and is only visible if the breakdown is shown.
   *
   * ⚠ SUPPRESSION. map_college_cr_unit carries NO k-anonymity of its own
   * (only map_college_credit_summary applies the k=10 rule). A college whose
   * headline figures are withheld must NOT get a per-recommendation breakdown
   * of the same credit — publishing the parts of a withheld whole hands back
   * exactly what suppression removed. Same failure family as the statewide
   * total minus its published siblings.
   */
  var MIL_PREFIX = "Credit for Basic Military Service";
  var COURSE_TYPE_LABEL = {
    "Credit for Basic Military Service-Area": "Basic training credit → a GE or graduation area",
    "Credit for Basic Military Service-Elective": "Basic training credit → elective credit",
    "Credit for Basic Military Service-Course": "Basic training credit → a specific course",
    "Elective credit": "Elective credit"
  };

  /* One string in the source carries a U+FFFD replacement character ("CSU GE E
   * <?> Lifelong Understanding…") — the original byte was already lost before
   * MAP stored it, so it cannot be recovered here. Render the legible
   * remainder rather than a broken glyph; the stored value is untouched. */
  function cleanText(s) {
    return String(s == null ? "" : s).replace(/�/g, " ").replace(/\s+/g, " ").trim();
  }

  /* A percentage that never rounds UP into a claim it cannot support.
   * 99.76% rounding to "100%" while a non-military row sits visibly above it
   * is a self-contradiction, and it is the same trap the tier block guards
   * against, where a published 25.0% is really 24.96%. 100 is returned only
   * when the share genuinely reaches it. */
  function safePct(x, dp) {
    var f = Math.pow(10, dp || 0), p = (Number(x) || 0) * 100;
    if (p >= 100) return 100;
    return Math.min(100 - 1 / f, Math.round(p * f) / f);
  }

  function waitingBreakdown(detail, summary) {
    if (summary && summary.suppressed) return { suppressed: true };
    if (!detail || !detail.waiting) return null;
    /* ⚠ NO SUMMARY ROW IS NOT A FINISHED QUEUE. A college absent from the
     * credit summary has no measured figures at all, and its `waiting` read
     * comes back empty for the same reason — nothing about it is recorded.
     * Reporting that as "every credit recommendation has been acted on" turns
     * a blind spot into a compliment, which is the "not in this dataset read
     * as zero" failure pointing the other way. Imperial Valley College — 3
     * students on the systemwide dashboard, no credit rows — was being
     * congratulated on a finished queue. */
    if (!summary) return { unmeasured: true };

    /* ⚠ A REMAINDER ROW IS NOT A DATA GAP, AND IT MUST NOT BE GROUPED.
     * The published mirror collapses every sub-threshold recommendation for a
     * college into ONE row carrying their summed credits, no recommendation, no
     * course and no headcount, with `withheld_recommendations` saying how many
     * it stands for (never 1 — a remainder standing for one row IS that row).
     * Fed through the grouping below it would land as "Not categorized" and
     * "(no recommendation named in MAP)", which are this data's words for MAP
     * being blank — a deliberate withholding rendered as somebody's oversight.
     * So it comes out here and is reported as its own line.
     *
     * Its units stay IN the total, because the breakdown sits under the
     * headline figure and a list that does not add up to the number above it is
     * worse than no list. */
    var all = detail.waiting || [];
    var rows = [], withheldUnits = 0, withheldRecs = 0;
    all.forEach(function (r) {
      var n = Number(r.withheld_recommendations) || 0;
      if (n > 0) {
        withheldUnits += Number(r.sum_articulated_credits) || 0;
        withheldRecs += n;
        return;
      }
      rows.push(r);
    });
    if (!all.length) return { empty: true, total: 0, groups: [], withheld: null };
    var by = {}, total = withheldUnits, mil = 0;
    rows.forEach(function (r) {
      var u = Number(r.sum_articulated_credits) || 0;
      if (u <= 0) return;
      total += u;
      var ct = cleanText(r.course_type) || "Not categorized";
      if (ct.indexOf(MIL_PREFIX) === 0) mil += u;
      if (!by[ct]) by[ct] = { type: ct, label: COURSE_TYPE_LABEL[ct] || ct, units: 0, rows: 0, recs: {} };
      by[ct].units += u; by[ct].rows++;
      // A blank credit_rec is a real state in this data (2,111 units across 7
      // colleges statewide) — name it rather than dropping the row.
      var rec = cleanText(r.credit_rec) || "(no recommendation named in MAP)";
      by[ct].recs[rec] = (by[ct].recs[rec] || 0) + u;
    });
    if (!total) return { empty: true, total: 0, groups: [], withheld: null };
    var groups = Object.keys(by).map(function (k) {
      var g = by[k];
      g.share = g.units / total;
      g.top = Object.keys(g.recs).map(function (name) { return { name: name, units: g.recs[name] }; })
        .sort(function (a, b) { return b.units - a.units; }).slice(0, 4);
      delete g.recs;
      return g;
    }).sort(function (a, b) { return b.units - a.units; });
    /* Group shares are of the FULL total, so they deliberately do not sum to 1
     * when something is withheld — the withheld line accounts for the rest. A
     * share renormalized over the visible rows would quietly report the withheld
     * units as not existing. */
    return { suppressed: false, empty: false, total: total, groups: groups,
             withheld: withheldRecs
               ? { units: withheldUnits, recommendations: withheldRecs }
               : null,
             militaryUnits: mil, militaryShare: mil / total };
  }

  /* ── Where this college sits in the three tiers ───────────────────────────
   * PURE. The tier system already exists (Leading 14 / Advancing 89 /
   * Inactive 12, ≥3 of 5 criteria) and is computed by the Cloudflare worker
   * into live_metrics.json. What it has never done is tell a college WHICH of
   * the five it meets — so "Advancing" arrives as a verdict with no next step,
   * and 77% of colleges sit in that one bucket.
   *
   * This turns it into "Advancing — 2 of 5" with the missing three named and
   * the college's own value beside each threshold. Deliberately NOT a
   * percentile: a percentile bar hands a top-5% badge to a 21-student college
   * (Compton 96th on 21 students vs Chaffey 97th on 1,495; 16 colleges tied at
   * exactly zero), so the band below the top is noise dressed as a ranking.
   *
   * ⚠ THE COUNT IS THE WORKER'S, NOT OURS. The emitted `transcriptionRate` is
   * ROUNDED to one decimal while the worker's own criterion tests the
   * UNROUNDED ratio — so recomputing the count here can disagree at the
   * boundary (a true 24.96% rounds to 25.0). `criteriaMetCount` is therefore
   * authoritative for the number, the per-criterion list is for display, and
   * if the two disagree we say so rather than show a list that does not add up
   * to the figure printed above it.
   */
  /* `short` is the mid-sentence form ("500 CPL students"), because the prose
   * reads "at least 500 CPL students (you: 216)" and a capitalised label
   * stranded mid-clause reads like a heading that lost its box.
   *
   * `ratio` is how close the college is, as actual ÷ threshold, so the unmet
   * criteria can be ordered NEAREST FIRST — the difference between a list and
   * a next step. It is a display ordering only: `met` remains the sole
   * authority on whether a criterion is satisfied, and criterion 4 computes
   * from the UNROUNDED ratio for the same reason `met` does.
   *
   * `noun` is what the criterion counts and `need` the number it asks for, for
   * a list that prints the college's own figure beside it.
   *
   * ⚠ THE UNITS ARE MAP'S APPLIED UNITS. The feed's Units field equals the
   * student totals' applied units at every college, and never the units its
   * students are eligible for (2027-01-01: 13 colleges read 0 here while their
   * students are eligible for 403 to 45,402 units). So the word is *applied*
   * (Sam, 2026-12-06: the public term is Applied units, never Eligible units),
   * and a 0 is true: none has been applied yet.
   *
   * `reads` names the figures a criterion is worked out from. */
  var TIER_CRITERIA = [
    { label: "At least 500 CPL students", short: "500 CPL students", noun: "CPL students", need: 500, kind: "size", reads: ["students"],
      get: function (c) { return num(c.students); },
      met: function (c) { return num(c.students) >= 500; },
      ratio: function (c) { return (num(c.students) || 0) / 500; },
      show: function (c) { return fmt(num(c.students)); } },
    { label: "At least 3,000 applied units", short: "3,000 applied units", noun: "Applied units", need: 3000, kind: "size", reads: ["units"],
      get: function (c) { return num(c.units); },
      met: function (c) { return num(c.units) >= 3000; },
      ratio: function (c) { return (num(c.units) || 0) / 3000; },
      show: function (c) { return fmt(Math.round(num(c.units))); } },
    { label: "At least 5 applied units per student", short: "5 applied units per student", noun: "Applied units per student", need: 5, kind: "depth", reads: ["avgUnits"],
      met: function (c) { return num(c.avgUnits) >= 5; },
      ratio: function (c) { return (num(c.avgUnits) || 0) / 5; },
      show: function (c) { return String(Math.round(num(c.avgUnits) * 10) / 10); } },
    { label: "At least 25% of applied units marked transcribed in MAP",
      short: "25% of applied units marked transcribed in MAP", noun: "Applied units marked transcribed in MAP", kind: "mark", reads: ["units", "transcribedUnits"],
      met: function (c) { return num(c.units) > 0 && (num(c.transcribedUnits) / num(c.units)) >= 0.25; },
      ratio: function (c) { return num(c.units) > 0 ? (num(c.transcribedUnits) / num(c.units)) / 0.25 : 0; },
      show: function (c) { return (num(c.transcriptionRate) || 0) + "%"; } },
    { label: "At least 3 transcribed units per student", short: "3 transcribed units per student", noun: "Transcribed units per student", need: 3, kind: "mark", reads: ["avgTranscribed"],
      met: function (c) { return num(c.avgTranscribed) >= 3; },
      ratio: function (c) { return (num(c.avgTranscribed) || 0) / 3; },
      show: function (c) { return String(Math.round(num(c.avgTranscribed) * 100) / 100); } }
  ];
  var TIER_LABEL = { leading: "Leading", advancing: "Advancing", inactive: "Inactive" };

  function tierStanding(live, collegeName) {
    if (!live || !live.tiers || !collegeName) return null;
    var t = live.tiers, found = null, tier = null;
    ["leading", "advancing", "inactive"].forEach(function (k) {
      if (found || !t[k] || !t[k].colleges) return;
      (t[k].colleges || []).forEach(function (c) {
        if (!found && c && c.college === collegeName) { found = c; tier = k; }
      });
    });
    if (!found) return null;
    /* A figure the file does not hold is unknown, and num(null) is 0: every
     * line, the tier's own name among them, would then be built on a zero
     * nobody reported. So a college with one unknown has no standing at all. */
    if (TIER_CRITERIA.some(function (cr) { return cr.reads.some(function (k) { return numN(found[k]) == null; }); })) return null;
    var list = TIER_CRITERIA.map(function (cr) {
      return { label: cr.label, short: cr.short, noun: cr.noun, need: cr.need, kind: cr.kind, met: !!cr.met(found),
               actual: cr.show(found), ratio: cr.ratio(found) };
    });
    var computed = list.filter(function (c) { return c.met; }).length;
    var stated = num(found.criteriaMetCount);
    return {
      tier: tier, label: TIER_LABEL[tier] || tier,
      met: stated == null ? computed : stated,
      total: TIER_CRITERIA.length,
      criteria: list,
      met_list: list.filter(function (c) { return c.met; }),
      // Nearest first — the ordering is the advice.
      missing: list.filter(function (c) { return !c.met; })
                   .sort(function (a, b) { return b.ratio - a.ratio; }),
      // The list is shown only when it reconciles with the worker's own count.
      mismatch: stated != null && stated !== computed
    };
  }

  /* PURE. The goal-2 course share — absorbed from the retired Course Credit
   * tab. It is DEMOTED here on purpose: it divides by credit a college has
   * ALREADY AWARDED, so a small amount awarded perfectly reads 100% and looks
   * finished. Measured 2026-08-11: the 14 colleges at 100% carry 155,153
   * dormant units between them. It is never shown without that context. */
  function courseShare(goal2) {
    if (!goal2 || !goal2.length) return null;
    var tot = 0, course = null, anySupp = false;
    goal2.forEach(function (c) {
      if (c.suppressed) { anySupp = true; return; }
      tot += (c.rows_n || 0);
      if (c.dest === "COURSE") course = c.rows_n || 0;
    });
    if (anySupp || !tot || course == null) return { share: null, suppressed: anySupp };
    return { share: course / tot, suppressed: false, awarded: tot };
  }

  /* ── The college's money ──────────────────────────────────────────────────
   * Two appropriations, and they are not interchangeable:
   *   • the $50,000 ESS 25-82 seed grant — already distributed, Spring 2026
   *   • this college's share of the $35M implementation pool — an allocation
   *     CAP measured against MAP performance, never a check in the mail
   *
   * Both come from cpl_funding.js, which owns the model. NOTHING here
   * re-derives a dollar figure. The allocation is TWO-SIDED and solved as one
   * scalar: colleges below the minimum are pinned up to it, colleges above the
   * maximum are held down to it, and the remainder re-splits over the rest.
   * "size share x pool" reads perfectly plausible and is wrong for every
   * college either bound touches — which is most of the small ones and the six
   * largest. So we call the model and render what it returns.
   */
  function fundingModule() {
    var M = window.CPL_FUNDING_TAB;
    return (M && typeof M._alloc === "function" && typeof M._grant === "function") ? M : null;
  }

  /* The funding roster keys its colleges by SHORT name ("Bakersfield"), the
   * briefing by MAP's full name ("Bakersfield College"). Both sides go through
   * cplCollegeShort() — the curator-owned crosswalk — so the join is one
   * resolver rather than a private guess. Measured 2026-08-11: 115 of 116 MAP
   * colleges resolve to a distinct funding row, 0 collisions on either side,
   * 0 funding rows unreachable. The one residue is Calbright, a NONCREDIT
   * FEEDER that is genuinely not on the 115-college credit roster — handled as
   * its own state below, never as $0. */
  function shortName(name) {
    return (typeof window.cplCollegeShort === "function") ? window.cplCollegeShort(name) : name;
  }

  /* The funding roster's OWN string for a college — which is NOT the same as
   * the canonical short name, and that difference silently unfunded five
   * colleges (found 2026-08-12).
   *
   * The join was only half-normalized. `fundingFor()` sent MAP's full name
   * through cplCollegeShort() and handed the result to cpl_funding.js, whose
   * baseCollege()/_grant() compare it with `c.college` EXACTLY — the raw
   * roster string, never normalized. So it worked for the ~110 colleges whose
   * roster string already equals their canonical short name, and failed for
   * the five where it does not:
   *
   *     MAP name                        canonical      roster string
   *     Mt. San Antonio College         Mt. San Antonio   "Mt San Antonio"
   *     Norco College                   Norco             "Norco College"
   *     Reedley College                 Reedley           "Reedley College"
   *     MiraCosta College               Mira Costa        "MiraCosta"
   *     Los Angeles Southwest College   LA Southwest      "LA Swest"
   *
   * Each of those five rendered "is not on the 115-college funding roster" —
   * telling Mt. SAC, the largest CPL program in the system, that it has no
   * implementation funding. The roster row was there the whole time.
   *
   * CLAUDE.md's rule is right and was applied to one side only: join through
   * cplCollegeShort() on BOTH. We resolve the canonical key back to the
   * roster's own spelling here, in the consumer, rather than normalizing
   * inside cpl_funding.js — the Implementation Funding tab passes roster-raw
   * names internally and works today, so this stays a local fix.
   *
   * The index is rebuilt whenever the roster's length changes, because the
   * roster script loads asynchronously and an index built from an absent
   * roster would otherwise be cached empty forever. */
  var _rosterKeys = null, _rosterKeysN = -1;
  function rosterKey(name) {
    var canon = shortName(name);
    var F = window.CPL_FUNDING, rows = F && F.colleges;
    if (!rows || !rows.length || typeof window.cplCollegeShort !== "function") return canon;
    if (_rosterKeys === null || _rosterKeysN !== rows.length) {
      _rosterKeys = {}; _rosterKeysN = rows.length;
      rows.forEach(function (c) {
        var k = window.cplCollegeShort(c.college);
        // First writer wins, so a later duplicate cannot steal an earlier
        // college's money. The roster is asserted collision-free in the tests.
        if (k && !Object.prototype.hasOwnProperty.call(_rosterKeys, k)) _rosterKeys[k] = c.college;
      });
    }
    return Object.prototype.hasOwnProperty.call(_rosterKeys, canon) ? _rosterKeys[canon] : canon;
  }

  /* Returns null when the model has not loaded — which the caller must render
   * as "not loaded yet", never as "this college gets nothing". An unresolved
   * name and a measured zero are different claims. */
  function fundingFor(name) {
    var M = fundingModule();
    if (!M || !name) return null;
    // The roster's own spelling, not merely the canonical short name — see
    // rosterKey(). Passing the canonical form here unfunded five colleges.
    var key = rosterKey(name);
    var grant = M._grant(key);
    if (!grant) return { key: key, onRoster: false };
    var model = null;
    try { model = M._model(); } catch (e) { /* the model renders its own empty state */ }
    return {
      key: key, onRoster: true, grant: grant,
      floor: model ? model.floor : null,
      cap: model ? model.cap : null,
      // ONE POOL (2026-08-31): the noncredit-only institutions hold ordinary
      // combined awards, so _alloc answers for everyone — earned by
      // origination for the noncredit-only three (no advances, N2 b).
      alloc: M._alloc(key),
      // The per-priority split of that cap. Year 1 is passed EXPLICITLY: the
      // module would otherwise use the Implementation Funding tab's viewed
      // year, and under front-loaded disbursement every year after the first
      // has a zero cap — so a briefing that inherited a Year-2 view would show
      // $0 against all three priorities. Year 1 is also the authoritative set
      // (Sam, 2026-08-09: Year 1 and Year 2 are deliberately identical).
      prios: (typeof M._prios === "function") ? M._prios(key, "1") : null,
      ess: M._ess(key),
      // The noncredit carve-out, kept as its OWN fact rather than folded into
      // `alloc` (Sam: "I want it on the surface the amount admin should give to
      // NC so it doesn't get lumped into the whole"). Null when the module
      // predates the noncredit lane, so an older cached build renders no line
      // rather than a zero that reads like a denial.
      // The award's NONCREDIT SHARE (one pool: a decomposition of the one
      // combined award, restricted to noncredit outcomes — never a second
      // pot's figure).
      nc: (typeof M._ncAward === "function") ? M._ncAward(key) : null,
      // The noncredit outcomes lane (Scenario 4): this institution's outcomes
      // with their targets and actuals, and the lane's mode. Null from an
      // older module, which renders the one noncredit line as before.
      ncPrios: (typeof M._ncPrios === "function") ? M._ncPrios(key, "1") : null,
      ncMode: (typeof M._ncLaneMode === "function") ? M._ncLaneMode() : "origination",
      // The three minimum conditions, each with this institution's state, and the
      // funding its outcomes have demonstrated (Sam's card 8, 2026-10-01). Null
      // from a module that predates the export, so the block shows no list rather
      // than a wrong one.
      cond: (typeof M._conditions === "function") ? M._conditions(key) : null,
      rural: M._isRural(key),
      district: M._district(key)
    };
  }

  /* PURE. The three ESS 25-82 priority outcomes as WHERE YOU ARE, not as
   * ticks. A bare checkmark is what taught colleges that uploading is the
   * finish line, so outcome 2 — the one this page can actually measure —
   * carries the real fraction: how many statewide credit recommendations this
   * college articulates, and how many more are sitting there to adopt. */
  function essProgress(f, detail, essMeta, accessTitle) {
    if (!f || !f.ess) return null;
    var swAdopted = null, swPotential = null;
    if (detail) {
      swAdopted = detail.adopted.filter(function (c) { return c.statewide; }).length;
      swPotential = detail.potential.filter(function (c) { return c.statewide; }).length;
    }
    // The wording is Sam's mockup round (2026-10-01, sheet C5crxcr1KY7t1JgX3HTXMx,
    // cards 3 to 5 and 13): JST spelled out once, the Student CPL Plan said in the
    // CPL Initiative report's own terms, and outcome 3 tied to the measure it
    // counts toward. `step` is the seed line of Do this next. Outcome 2 follows
    // his correction on card 4: colleges adopt or adapt ANY statewide CPL
    // recommendation, for local course, GE area or elective credit.
    return [
      { n: 1, o: f.ess.o1,
        title: "Upload a Joint Services Transcript (JST) for every enrolled veteran",
        frac: null,
        next: "Each JST uploaded creates a Student CPL Plan, which documents each credit the veteran is offered, accepts, and has transcribed.",
        step: "upload a JST to MAP for every enrolled veteran" },
      { n: 2, o: f.ess.o2,
        title: "Adopt or adapt the statewide credit recommendations",
        // ⚠ The 84 is CREDENTIALS, not recommendations (Sam, card 4: "I believe
        // there are more than 84 statewide credit recommendations"). The CER
        // flags 84 credentials statewide; MAP's statewide set carries 354
        // recommendation lines on 134 exhibits (fact-sheet/statewide_recs.js,
        // 2026-10-01). So the fraction counts credentials and says so.
        frac: swAdopted == null ? null : {
          have: swAdopted,
          of: (essMeta && essMeta.n_statewide_credentials) || null,
          available: swPotential
        },
        next: swPotential
          ? "The By CPL type section below ranks the recommendations by how many other colleges have adopted each one."
          : null,
        step: "adopt or adapt any statewide CPL recommendation in MAP for local course, GE area, or elective credit" },
      { n: 3, o: f.ess.o3,
        title: "Proactively identify and serve CPL-eligible students",
        frac: null,
        // The priority that counts every applied unit is named from the live
        // configuration (Scenario 2's Access since Sam's 2026-09-30 save), so a
        // renamed or re-pointed priority never leaves this line stale.
        next: "Next, apply each student's credit in MAP." +
          (accessTitle ? " Every applied unit also counts toward " + accessTitle + " in the implementation funding." : ""),
        step: "identify CPL-eligible students in MAP and apply their credit" }
    ];
  }

  /* PURE. The seed-funding outcome with the most ground still to cover.
   * "not" outranks "partial" — furthest from done first. States the college
   * cannot act on from this page (`na`, and `pending` awaiting confirmation)
   * are never proposed as a next step. Returns null when all three are met,
   * which the caller renders as no seed-funding step rather than a filler. */
  function nextEssOutcome(ess) {
    if (!ess || !ess.length) return null;
    var rank = { not: 0, partial: 1 };
    var open = ess.filter(function (e) { return e.o && rank[e.o.state] != null; });
    if (!open.length) return null;
    open.sort(function (a, b) { return rank[a.o.state] - rank[b.o.state]; });
    return open[0];
  }

  /* PURE. The team's first strategy under the highest-share priority — the
   * single next step for the implementation pool. Read from the curator's own
   * configuration, never authored here: if the team rewrites the strategy this
   * follows it, and if they write none this returns null and the page shows no
   * step rather than inventing one. */
  // ⚠ buildBriefing() carries a priority's strategies as `items` ({text, …});
  // only a hand-built fixture carries the config's `strategies` strings. This
  // read `strategies` alone, so on every real page it found none and the
  // implementation step never rendered (found S310, 2026-10-01). Both shapes.
  function topStrategy(briefing) {
    if (!briefing || !briefing.programs) return null;
    var best = null;
    briefing.programs.forEach(function (prog) {
      (prog.priorities || []).forEach(function (pr) {
        var texts = pr.items ? pr.items.map(function (i) { return i && i.text; }) : (pr.strategies || []);
        texts = texts.filter(function (t) { return t && String(t).trim(); });
        if (!texts.length) return;
        var share = pr.share == null ? -1 : pr.share;
        if (!best || share > best.share) {
          best = { share: share, text: texts[0],
                   priority: pr.title || pr.description || (prog.label + " priority " + (pr.index + 1)) };
        }
      });
    });
    return best;
  }

  /* ── Resources ────────────────────────────────────────────────────────────
   * Mirrors the public CPL fact sheet's §resources (fact-sheet/index.html),
   * re-ordered for a college coordinator: what you DO first, what you read
   * second. All public, all already linked from the fact sheet.
   *
   * ⚠ The fact sheet's first entry is titled "MAP Initiative Website", which
   * the 2026-07-03 naming convention retired — the program is the CPL
   * Initiative and the platform is the MAP platform, and "MAP Initiative" is
   * never used in new writing. Fixed here rather than copied forward; the
   * fact sheet still carries the old title.
   */
  var RESOURCES = [
    ["https://map.rccd.edu/cpl_implementation_guide/", "CPL Implementation & Sustainability Guide",
     "Step-by-step guide for establishing or expanding a college CPL program."],
    ["https://map.rccd.edu/statewidecpl/", "Statewide CPL Credit Recommendations",
     "The faculty-approved opportunities shared across the system — what your college can adopt."],
    ["https://map.rccd.edu/cpllandingpages/", "Find CPL at Your College",
     "The college CPL landing pages, including yours — where a student's request begins."],
    ["https://map.rccd.edu/counselors/", "Counselor Resources Hub",
     "Tools and guides for counselors advising CPL-eligible students."],
    ["https://cpldashboardcccco.azurewebsites.net/insights/dashboard", "MAP CPL Dashboard",
     "Live data on students served, units awarded and savings by college and region."],
    ["https://map.rccd.edu/", "MAP platform website",
     "Central hub for CPL resources, college implementation tools and statewide data."],
    ["https://map.rccd.edu/library", "MAP Resource Library",
     "Full archive of research, training materials and policy briefs."],
    ["https://map.rccd.edu/wp-content/uploads/2025/07/07292025-AB-123-Chaptered-Version.pdf", "Assembly Bill 123 (2025)",
     "The chaptered legislation advancing CPL across the California Community Colleges."],
    ["https://map.rccd.edu/wp-content/uploads/2025/07/credit-for-prior-learning-workplan.pdf", "Vision 2030 CPL Workplan",
     "The implementation roadmap and milestones for CPL across all colleges."],
    ["https://map.rccd.edu/wp-content/uploads/2025/07/vision-2030-report.pdf", "Vision 2030 — July 2025 Edition",
     "The Board of Governors strategic plan; CPL is a central pillar of equity in access."],
    ["https://map.rccd.edu/wp-content/uploads/2025/06/Scaling-Credit-for-Prior-Learning-in-California.pdf",
     "Scaling CPL in California", "Vision 2030 goals, MAP strategy and CPL implementation (2025 edition)."],
    ["https://map.rccd.edu/wp-content/uploads/2024/07/Expected-Economic-Benefits-of-CPL-in-California.pdf",
     "Economic Impact Study", "Beacon Economics (2024): the $32.5B projected economic benefit analysis."],
    ["https://map.rccd.edu/wp-content/uploads/2025/07/2025-CA-Master-Plan-for-Career-Education.pdf",
     "2025 CA Master Plan for Career Education", "The statewide workforce and career-education framework including CPL."],
    ["https://www.asccc.org/pathways-credit", "ASCCC Pathways to Credit",
     "Academic Senate guidance on CPL."],
    ["https://www.wiche.edu/wp-content/uploads/2020/10/PLA-Boost-Report-CAEL-WICHE-Revised-Dec-2020.pdf",
     "CAEL & WICHE — The PLA Boost",
     "The 72-institution study behind “the CPL bump” — the research under the equity and completion figures."]
  ];

  /* `bare` omits the heading — the collapsible section already supplies one,
   * and a second inside the drawer reads as a duplicate. */
  function resourcesHtml(bare) {
    return (bare ? "" : '<h3 class="cb-h">Resources</h3>')
      + '<div class="cb-note" style="margin-top:0">All public. The first four are the ones a coordinator uses; '
      + "the rest is the evidence and policy behind the work.</div>"
      // The trailing ↗ is gone (Sam, 2026-08-17), but the "this leaves the page"
      // cue is NOT — dropping it outright would remove the only warning a
      // keyboard or screen-reader user gets before a new tab steals focus. It
      // becomes a visually-hidden phrase, which is the accessible form the arrow
      // was only gesturing at.
      + '<div class="cb-res">' + RESOURCES.map(function (r) {
          return '<div class="cb-resi"><a href="' + esc(r[0]) + '" target="_blank" rel="noopener">'
            + esc(r[1]) + '<span class="cb-sr">(opens in a new tab)</span></a><div>'
            + esc(r[2]) + "</div></div>";
        }).join("") + "</div>";
  }

  /* The three ESS 25-82 outcomes, marked. WORDS, not glyphs (Sam, 2026-08-17)
   * — and here the glyphs were carrying the whole meaning with no text beside
   * them, so this is the one that mattered: a screen reader announced the
   * partial state as "circle with left half black", and a reader had nothing to
   * hover. The color still does the fast scanning; the word says which state
   * it is. "Not yet" rather than a dash, because an outcome nobody has started
   * is a real state, not a missing value. */
  var ESS_MARKS = { met: "Met", partial: "Partial", not: "Not yet", na: "n/a" };
  function essMark(o) {
    var g = ESS_MARKS[o.state] || "Pending";
    return '<span class="cb-ess ' + esc(o.state) + '">' + g + "</span>";
  }

  /* PURE. Who MAP currently has on file for this college, so the college can
   * keep it current (Sam, 2026-08-11: "we don't want to withhold user contacts
   * in this view… have a section to show who's currently in the system so they
   * can keep things current"). This is the college's OWN roster shown to the
   * college — the `ctx=external` suppression exists for vendor embeds, and does
   * not apply here.
   *
   * MAP stores several of these as multi-value strings; Moreno Valley's primary
   * contact is literally the same address repeated eleven times. So every value
   * is split, trimmed, de-duplicated case-insensitively and re-joined before it
   * reaches the page — otherwise a 300-character run-on prints where a person's
   * name should be. */
  var CONTACT_ROLES = [
    { k: "primary_contact",     e: "primary_contact_email",     label: "Primary contact", lead: true },
    { k: "cpl_coordinator",     e: "cpl_coordinator_email",     label: "CPL coordinator" },
    { k: "cpl_counselor",       e: "cpl_counselor_email",       label: "CPL counselor" },
    { k: "articulation_officer", e: "articulation_officer_email", label: "Articulation officer" },
    { k: "faculty_lead",        e: "faculty_lead_email",        label: "Faculty lead" },
    { k: "certifying_official", e: "certifying_official_email", label: "Certifying official" },
    { k: "vpaa",                e: "vpaa_email",                label: "VP Academic Affairs" },
    { k: "vpss",                e: "vpss_email",                label: "VP Student Services" }
  ];

  function dedupeValue(v) {
    if (v == null) return null;
    var parts = String(v).split(/[,;\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    var seen = {}, out = [];
    parts.forEach(function (x) {
      var k = x.toLowerCase();
      if (seen[k]) return;
      seen[k] = 1; out.push(x);
    });
    return out.length ? out.join(", ") : null;
  }

  /* ⚠ A ROLE THIS READER MAY NOT SEE IS NOT AN EMPTY ROLE. The public contact
   * mirror carries the CPL coordinator, the CPL counselor and the landing page
   * — what routes a student to a person. Every other role is absent from the
   * READ, so classifying it by whether the value is falsy would file it under
   * "Not filled in", and the page would tell a college its VP Academic Affairs
   * is missing when the truth is that we did not ask. Three lists, not two. */
  function contactRoster(row, pub) {
    if (!row) return null;
    var filled = [], blank = [], heldBack = [];
    CONTACT_ROLES.forEach(function (r) {
      if (pub && PUBLIC_CONTACT_ROLES.indexOf(r.k) === -1) { heldBack.push({ label: r.label }); return; }
      var name = dedupeValue(row[r.k]), email = dedupeValue(row[r.e]);
      (name || email ? filled : blank).push({ label: r.label, name: name, email: email, lead: !!r.lead });
    });
    return { filled: filled, blank: blank, heldBack: heldBack,
             landing: row.landing_page_url || null,
             updated: row.last_updated_on || null };
  }

  // goto: the section of this page that holds what the figure counts, when there is one; the figure opens it.
  function standBox(big, of, lab, frac, goto) {
    var w = (frac == null) ? null : Math.max(0, Math.min(1, frac)), tag = goto ? "button" : "div";
    return '<div class="cb-box"><div class="cpl-figs"><' + tag + (goto ? ' type="button" data-goto="' + esc(goto) + '"' : "") + ">"
      + '<span class="n">' + esc(big) + '</span> <span class="l">' + esc(of) + "</span></" + tag + "></div>"
      + (w == null ? "" : '<div class="cb-bar"><i style="width:' + (w * 100).toFixed(1) + '%"></i></div>')
      + '<div class="cb-lab">' + lab + '</div></div>';
  }

  /* PURE. The "Where you stand" section, or null when there is nothing to
   * show. Every figure carries its denominator. Nothing here can reach 100%
   * and stop: the fractions are over the OPPORTUNITY, not over what was
   * already done.
   *
   * ⚠ A NULL FIGURE ON A PUBLISHED ROW IS WITHHELD, NEVER ZERO (2026-09-30).
   * The summary now suppresses each figure on the students behind it, so a
   * college above the 10-student floor can still carry a withheld transcribed
   * or applied figure. It renders as withheld, with the reason.
   *
   * brokenOut: the page also draws the section that breaks out the waiting units, so that figure opens it. */
  function standSection(st, summary, brokenOut) {
    if (summary && summary.suppressed) {
      return { summary: "Withheld", body: '<div class="cb-note">This college has fewer than 10 CPL students, so its figures are withheld. '
        + 'Activity exists — the numbers are not published at that size, to protect student privacy.</div>' };
    }
    if (!st || (st.eligible == null && st.articulatedWaiting == null && st.applied == null
        && st.transcribed == null && st.students == null)) return null;
    function box(v, of, lab, frac, goto) {
      if (v == null) return standBox("<10", "students behind this figure", lab + " " + esc(WITHHELD_NOTE), null);
      return standBox(fmt(v), of, lab, frac, goto);
    }
    var hasElig = st.eligible != null && st.eligible > 0;
    var pctApplied = hasElig && st.applied != null ? (st.applied / st.eligible) : null;
    var body = '<div class="cb-stand">';
    body += box(st.articulatedWaiting, st.eligible != null ? "of " + fmt(st.eligible) + " units" : "units",
      "<b>Already articulated, waiting on a decision.</b> The agreement exists and the credit is mapped — only the award is missing. This is the cheapest credit you will ever give a student.",
      hasElig && st.articulatedWaiting != null ? st.articulatedWaiting / st.eligible : null, brokenOut ? "waiting" : "");
    body += box(st.applied, "units applied",
      "Credit you have put on a student record — the measure the funding formula rewards.",
      pctApplied);
    body += box(st.transcribed, "units marked transcribed",
      "Marked as transcribed <b>in MAP</b> — your record-keeping step, not the posting itself. You forward the "
      + "student's CPL plan to Admissions &amp; Records, who enter the credit in your own student system; there is "
      + "no automatic link between MAP and that system. <b>Never compare this across colleges</b> — some batch-upload "
      + "credit that was already posted (AP/IB/CLEP), so it reflects record-keeping practice as much as outcomes.",
      hasElig && st.transcribed != null ? st.transcribed / st.eligible : null);
    body += box(st.students, "CPL students",
      "Students at this college with prior learning in MAP. Their credit is what every number here is made of.",
      null);
    body += "</div>";
    var head = (st.articulatedWaiting != null ? fmt(st.articulatedWaiting) + " units waiting" : "Units waiting: <10 students")
      + " · " + fmt(st.students) + " CPL students";
    return { summary: esc(head), body: body };
  }

  function typeBox(t) {
    var h = '<div class="cb-type"><header><h4>' + esc(t.label) + "</h4>"
      + (t.couldAdoptStatewide ? '<span class="cb-tag sw">' + t.couldAdoptStatewide + " statewide</span>" : "")
      + "</header><div class=\"cb-rows\">";
    h += '<div class="cb-r"><span>You articulate</span><span class="v">' + t.articulated + "</span></div>";
    h += '<div class="cb-r"><span>You could adopt</span><span class="v">' + t.couldAdopt + "</span></div>";
    // A suppressed cell and an absent one are different facts and must not
    // render alike: "fewer than 10" means real students, "none nameable" means
    // we cannot see any.
    var stu = t.students != null && t.students > 0 ? String(t.students)
            : (t.suppressedCells > 0 ? "fewer than 10" : "none nameable");
    h += '<div class="cb-r"><span>Your students <span class="cb-tag">floor</span></span><span class="v">'
       + esc(stu) + "</span></div>";
    h += "</div>";
    if (t.candidates.length) {
      h += '<div class="cb-opp"><span>Top candidates, by peers already doing it:</span>';
      t.candidates.forEach(function (c) {
        h += "<span><em>" + esc(c.title) + "</em> — " + c.peers + " peer college"
           + (c.peers === 1 ? "" : "s") + (c.statewide ? " · statewide standard" : "") + mapLinks(c.title) + "</span>";
      });
      h += "</div>";
    }
    return h + "</div>";
  }

  /* ── A group view that cannot leak a withheld college ─────────────────────
   * PURE-ish (reads state.data only). District and statewide both land here.
   *
   * ⚠ THE AGGREGATE IS SUMMED OVER THE UNSUPPRESSED ROWS ONLY, AND THAT IS A
   * DISCLOSURE DECISION, NOT A CONVENIENCE. map_college_credit_summary applies
   * k=10 and withholds 13 colleges. If a total included the withheld rows, then
   * for any group the total MINUS the visible rows is exactly the withheld
   * college's figure — and a two-college district would hand it over in one
   * subtraction. Summing only what is already on screen makes that arithmetic
   * return zero by construction. The withheld colleges are COUNTED in the note
   * so the total is never mistaken for the whole group
   * (adr-student-detail-aggregate-disclosure-control).
   *
   * ⚠ And an absent row is not a zero: a college missing from the summary
   * entirely is a dash and is counted separately from a withheld one. Folding
   * the two would turn "we never measured this" into "this college does none". */
  function rollup(group, b) {
    var byName = (state.data && state.data.summaryByName) || {};
    var shownWaiting = 0, shownStudents = 0, withheld = 0, absent = 0, counted = 0;
    var rows = group.slice().sort().map(function (n) {
      var s = byName[n];
      if (!s) { absent++; return { n: n, waiting: "—", stu: "—", k: "" }; }
      if (s.suppressed) { withheld++; return { n: n, waiting: "withheld", stu: "&lt;10", k: "" }; }
      counted++;
      // A college above the floor can still withhold its waiting figure (fewer
      // than 10 students behind it, 2026-09-30): it adds nothing to the total
      // and reads "<10 students", never a zero.
      var w = numN(s.articulated_waiting);
      shownWaiting += w || 0;
      shownStudents += num(s.students) || 0;
      return { n: n, waiting: w == null ? "&lt;10 students" : fmt(w), stu: fmt(num(s.students)),
               k: "c" + (w > 0 ? "w" : "") + (num(s.students) > 0 ? "s" : "") };
    });
    /* An open figure (cpl-figs, commons_look.js). Where the colleges behind a total are some of the list, never all or
       none, the figure is a button that lists just those; pressed again, it lets go. */
    function total(k, big, lab) {
      var n = rows.filter(function (r) { return r.k.indexOf(k) >= 0; }).length, tag = n && n < rows.length ? "button" : "div";
      return "<" + tag + ' class="cb-roll-c"' + (tag === "button" ? ' type="button" aria-pressed="false" data-k="' + k + '"' : "") + ">"
        + '<span class="n cb-roll-n">' + big + '</span> <span class="l cb-roll-l">' + lab + "</span></" + tag + ">";
    }

    var title = state.scope === "district" ? state.district
              : state.scope === "swp" ? swpName(state.swpRegion)
              : "All colleges";
    var h = '<h3 class="cb-h">' + esc(title) + " — " + group.length
      + (group.length === 1 ? " college" : " colleges") + "</h3>";
    h += '<div class="cb-roll cpl-figs">'
      + total("w", fmt(shownWaiting), "units already articulated and waiting")
      + total("s", fmt(shownStudents), "CPL students")
      + total("c", counted + " of " + group.length, "colleges in these totals")
      + "</div>";
    h += '<table class="cb-dist"><colgroup><col style="width:52%"><col style="width:24%"><col style="width:24%"></colgroup>'
      + "<thead><tr><th>College</th><th>Articulated, waiting</th><th>CPL students</th></tr></thead><tbody>"
      + rows.map(function (r) {
          return '<tr data-k="' + r.k + '"><td><button type="button" class="cb-pick" data-college="' + esc(r.n) + '">'
            + esc(r.n) + "</button></td>"
            + '<td class="n">' + r.waiting + '</td><td class="n">' + r.stu + "</td></tr>";
        }).join("")
      + "</tbody></table>";
    h += '<div class="cb-note"><b>The totals above cover the ' + counted + " college"
      + (counted === 1 ? "" : "s") + " listed with figures — nothing else is folded in.</b> "
      + (withheld ? withheld + " college" + (withheld === 1 ? " is" : "s are")
          + " withheld (fewer than 10 CPL students, which is not zero activity) and " +
          (withheld === 1 ? "its figures are" : "their figures are") + " deliberately left out of the "
          + "total, so they cannot be worked out by subtraction. " : "")
      + (absent ? absent + " college" + (absent === 1 ? " is" : "s are")
          + " not in the credit summary at all — a dash is an absent measurement, not a measured zero. " : "")
      + "Pick any college for its full briefing.</div>";
    if (b) {
      h += '<div class="cb-note">Choose a college to see where it stands against the ' + esc(b.strategyTotal)
        + " strategies the team has written for " + esc(b.scenario) + ", Year " + esc(b.year) + ".</div>";
    }
    return h;
  }

  /* ── My CPL Funding, the words (Sam, 2026-10-01) ──────────────────────
   * Sam's verdicts on the language mockup (artifact C5crxcr1KY7t1JgX3HTXMx,
   * sheet 2026-10-01-my-cpl-funding-language). Where he wrote the sentence
   * himself it is here verbatim; the rest is the revision he chose. Two
   * standing rules came with it: the page says "CPL funding" rather than "the
   * funding model" ("as it's finalized, it's no longer a model but now a
   * procedure", card 14), and the seed grant reached colleges "through
   * apportionment" (his words, card 2: the mechanism the ESS 25-82 funds used;
   * the implementation funding is still "allocated").
   * Dates read the CO style guide's way: "Nov. 1, 2026", "June 30, 2028". */
  // The memo and the statute the funding boxes name (Sam, 2026-10-15, call 6).
  // The memo answered 200 as a PDF on 2026-10-15; the statute link is the one
  // the explainer already uses.
  var ESS_MEMO_URL = "https://www.cccco.edu/-/media/CCCCO-Website/docs/memo/ess-25-82-credit-for-prior-learning-funding-a11y.pdf";
  var STATUTE_URL = "https://california.public.law/codes/education_code_section_78093.2";
  var AP_MONTHS = ["Jan.", "Feb.", "March", "April", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];
  function apDate(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ""));
    if (!m) return String(v || "");
    return AP_MONTHS[Number(m[2]) - 1] + " " + Number(m[3]) + ", " + m[1];
  }
  // "a", "a, and b", "a, b, and c": each step is an imperative clause.
  function joinAnd(list) {
    if (list.length < 2) return list[0] || "";
    return list.slice(0, -1).join(", ") + ", and " + list[list.length - 1];
  }
  // The priority that counts every applied CPL unit (`pa_u`), by its live
  // title, or null when no priority measures it.
  function accessPriorityTitle(prios) {
    var hit = (prios || []).filter(function (p) { return p && p.metric_src === "pa_u" && (p.title || p.description); })[0];
    return hit ? (hit.title || hit.description) : null;
  }

  // The minimum conditions in Sam's words (card 8: "Use this language to
  // customize"), keyed by the condition the funding module scores, so the
  // list here, the pie and the drill-in always name the same conditions.
  function condText(it, cond) {
    if (it.kind === "coord") return "A CPL Coordinator (primary CPL contact) is named in MAP";
    if (it.kind === "part") return "College confirmation is recorded";
    if (it.kind === "vetstar") return "At least " + (cond.vetPct || "75%") + " of enrolled veteran JSTs on file in MAP";
    if (it.kind === "exhibits") return "Noncredit certificates posted as exhibits in MAP";
    // The noncredit share's own conditions (Scenario 4).
    if (it.kind === "nc_coord") return "A noncredit CPL coordinator is named and published (attested in COBI until MAP carries the role)";
    if (it.kind === "nc_team") return "The noncredit strike team's attestation is on file for the year";
    return "";
  }
  function conditionsHtml(cond) {
    if (!cond || !cond.items || !cond.items.length) return "";
    var n = cond.items.length;
    // The editable passage speaks of conditions in the plural; one condition
    // keeps the house sentence's singular.
    var h = '<div class="cb-lab cb-flagp">' + (n === 1
      ? "CPL funding requires the following " + numWord(n) + " minimum condition:"
      : mcText("mc_conds", { "condition count": numWord(n) }, "CPL funding requires the following " + numWord(n)
        + " minimum conditions:")) + "</div>";
    h += '<ol class="cb-ess-list cb-conds">';
    // How to meet it after each condition (Sam, 2026-10-15, call 5): the
    // funding module opens its steps, one text on every surface.
    var T = window.CPL_FUNDING_TAB;
    var kinds = T && typeof T.howToKinds === "function" ? T.howToKinds() : [];
    cond.items.forEach(function (it, i) {
      var st = it.pending ? "pending" : it.met ? "met" : "not";
      h += "<li>" + essMark({ state: st }) + "<div>" + (i + 1) + ". " + esc(condText(it, cond))
        + (kinds.indexOf(it.kind) >= 0 ? ' <button type="button" class="cb-howto" data-howto="' + esc(it.kind)
          + '" aria-haspopup="dialog">How to meet it</button>' : "")
        + (it.counts ? '<div class="cb-d">' + esc(it.counts) + "</div>" : "") + "</div></li>";
    });
    h += "</ol>";
    // The noncredit share's own conditions (Scenario 4), for a credit college
    // whose award carries one; a standalone's list above already is this list.
    if (cond.ncItems && cond.ncItems.length) {
      h += '<div class="cb-lab cb-flagp">The noncredit share of the award also requires:</div><ol class="cb-ess-list cb-conds">';
      cond.ncItems.forEach(function (it, i) {
        var st = it.pending ? "pending" : it.met ? "met" : "not";
        h += "<li>" + essMark({ state: st }) + "<div>" + (i + 1) + ". " + esc(condText(it, cond))
          + (kinds.indexOf(it.kind) >= 0 ? ' <button type="button" class="cb-howto" data-howto="' + esc(it.kind)
            + '" aria-haspopup="dialog">How to meet it</button>' : "") + "</div></li>";
      });
      h += "</ol>";
    }
    if (cond.pending) return h + '<div class="cb-lab cb-flagp">The minimum conditions are still loading.</div>';
    // The demonstrated figure is the public one ($1,000 rounding, the funding
    // counts ADR) wherever the block renders: it is a college-facing view.
    return h + '<div class="cb-lab cb-flagp">Current outcomes demonstrate ' + esc(cond.demonstratedWords)
      + " funding, which the college qualifies for" + (cond.blocked ? " once the minimum conditions are met" : "")
      + ". The potential (max) funding remains available within the two-year window.</div>";
  }
  // Do this next, implementation half: what the college still owes the
  // minimum conditions, because all funding waits on them (card 13). Null when
  // nothing is owed or the conditions are still loading.
  function conditionStep(cond, standalone) {
    if (!cond || cond.pending || !cond.blocked) return null;
    var steps = [];
    (cond.items || []).forEach(function (it) {
      if (it.met || it.pending) return;
      if (it.kind === "coord") {
        steps.push(it.missing === "primary" ? "name the college's primary CPL contact in MAP"
          : it.missing === "page" ? "configure the college's CPL landing page in MAP"
          : "name the college's CPL Coordinator (primary CPL contact) in MAP");
      } else if (it.kind === "part") {
        steps.push("confirm the college's participation " + (cond.deadlinePassed ? "now" : "by " + apDate(cond.deadline))
          + (standalone ? ", with the Confirm button on its row under All Institutions" : " on the Implementation Funding tab"));
      } else if (it.kind === "vetstar") {
        steps.push("upload JSTs to MAP for at least " + (cond.vetPct || "75%") + " of enrolled veterans");
      } else if (it.kind === "exhibits") {
        steps.push("post the institution's noncredit certificates as exhibits in MAP");
      }
    });
    return steps.length ? joinAnd(steps) : null;
  }

  /* ── My CPL Funding, the block (Sam, 2026-09-30) ───────────────────────
   * "I really like the simplicity of this view and think it would be nice to
   * add this view as another option on the funding Explainer and Public View."
   * ONE renderer for the block, called by My College (render) and by the
   * funding page's one-institution view (fundingPanel), so the two cannot
   * drift. ctx: { funding, college, f, detail, b, implProg, stratsInline,
   * standalone }. Every figure is the funding module's; nothing here derives
   * one. */
  /* A sentence of the block, from My CPL Funding's text on the funding tab
   * (Sam, 2026-10-15, call 8: editable like the explainer's passages), with
   * this institution's figures filled in. The house wording below is the
   * fallback for a page the funding module has not reached. */
  function mcText(key, figs, fallback) {
    var T = window.CPL_FUNDING_TAB;
    var h = T && typeof T.mcTextHtml === "function" ? T.mcTextHtml(key, figs || {}) : null;
    return h != null ? h : fallback;
  }
  function fundingBlockHtml(ctx) {
    var f = ctx.f, implProg = ctx.implProg, stratsInline = ctx.stratsInline;
    var fundBody = "";
    if (ctx.funding !== "ready" && ctx.funding !== "error") {
      fundBody += '<div class="cb-note">Loading CPL funding…</div>';
    } else if (ctx.funding === "ready" && !f) {
      fundBody += '<div class="cb-note">Loading CPL funding…</div>';
    } else if (ctx.funding === "error") {
      fundBody += "<div class=\"cb-warn\">The CPL funding figures did not load. Reload the page to see the college's funding.</div>";
    } else if (f && !f.onRoster) {
      fundBody += '<div class="cb-note">' + esc(ctx.college) + " is outside the College Implementation Funding roster.</div>";
    } else if (f) {
      // (a) the $50,000 ESS 25-82 seed grant — already distributed
      // The PDF (Sam, 2026-09-30). The funding tab's and the explainer's views
      // carry theirs in their own toolbar, beside the chooser.
      if (!ctx.standalone) {
        fundBody += '<div class="cb-pdfrow" data-noprint="1"><button type="button" class="cb-act" data-cbpdf="1" ' +
          'title="Open a print-ready copy of this funding, then choose Save as PDF">Save as PDF</button></div>';
      }
      fundBody += '<div class="cb-fund">';
      // The tag keeps the distribution date: Sam's opening (card 2) carries
      // the memo and the commitment, not the date.
      // ESS 25-82 links the memo itself (Sam, 2026-10-15, call 6).
      fundBody += '<div class="cb-fbox"><header><h4>2025&ndash;2026 $50K Seed Funding</h4><span class="cb-tagword">'
        + '<a href="' + ESS_MEMO_URL + '" target="_blank" rel="noopener">ESS 25-82</a>, distributed spring 2026</span></header>';
      if (f.grant.declined) {
        fundBody += '<div class="cb-fbig">Declined</div><div class="cb-lab">' +
          mcText("mc_seed_declined", {}, "The college declined this grant pending further review.") + "</div>";
      } else {
        fundBody += '<div class="cb-fbig">' + money(f.grant.amount) + "</div>"
          + '<div class="cb-lab">' + mcText("mc_seed", {}, "Based on the guidance provided in memo ESS 25-82, the "
          + "college received this funding through apportionment with a commitment to achieve the three priority "
          + "outcomes measured by CPL data in the MAP platform.") + "</div>";
      }
      var ess = essProgress(f, ctx.detail, window.CPL_FUNDING_ESS, accessPriorityTitle(f.prios));
      if (ess) {
        fundBody += '<ol class="cb-ess-list">';
        ess.forEach(function (e) {
          fundBody += "<li>" + essMark(e.o) + "<div><b>" + esc(e.title) + "</b>";
          // Credentials, not recommendations (Sam, card 4): the CER flags 84
          // credentials statewide, and they carry more recommendations than that.
          if (e.frac && e.frac.have != null) {
            fundBody += '<div class="cb-num">The college has adopted ' + e.frac.have
              + (e.frac.of ? " of the " + e.frac.of : "") + " credential" + ((e.frac.of || e.frac.have) === 1 ? "" : "s")
              + " with statewide CPL recommendations in MAP"
              + (e.frac.available ? ", and " + e.frac.available + " more " + (e.frac.available === 1 ? "is" : "are") + " available to adopt" : "")
              + ".</div>";
          }
          // The JST figures beside the outcome (Sam, 2026-10-20).
          if (e.o.counts) fundBody += '<div class="cb-num">' + esc(e.o.counts) + "</div>";
          fundBody += '<div class="cb-d">' + esc(e.o.why) + "</div>";
          if (e.next) fundBody += '<div class="cb-d">' + esc(e.next) + "</div>";
          fundBody += "</div></li>";
        });
        fundBody += "</ol>";
      }
      fundBody += "</div>";

      // (b) this college's share of the implementation funding. Sam,
      // 2026-08-11: use the funding tab's own names — "$35M" is his shorthand
      // with the session, not a label a college would recognize. The tag is
      // the dashboard's own term for the figure (Sam's max award, 2026-09-01);
      // "cap" names the $400,000 ceiling.
      // The tag names the statute and links it; "max award" follows the amount
      // it names (Sam, 2026-10-15, call 6).
      fundBody += '<div class="cb-fbox"><header><h4>2026&ndash;2028 College Implementation Funding</h4><span class="cb-tagword">'
        + '<a href="' + STATUTE_URL + '" target="_blank" rel="noopener">Ed. Code &sect;78093.2</a></span></header>';
      if (!f.alloc) {
        fundBody += '<div class="cb-lab">CPL funding lists no allocation for this college.</div>';
      } else {
        fundBody += '<div class="cb-fbig">' + money(f.alloc.total) + ' <span class="cb-fbig-k">max award</span></div>';
        fundBody += '<div class="cb-lab">' + mcText("mc_impl", {}, "Potential (max) funding available for the "
          + "two-year period 2026-28 is allocated based on priority outcomes measured in full-time equivalent students "
          + "(FTES) in MAP. Achievement of the following priority outcomes determines funding.") + "</div>";
        if (f.alloc.floored) {
          fundBody += '<div class="cb-lab cb-flagp">' + mcText("mc_base", { "base award": money(f.floor) },
            "The college qualifies for " + money(f.floor) + " base funding to implement the CPL policies and "
            + "procedures needed to achieve the priority outcomes.") + "</div>";
        }
        // The floor's mirror image. Say where the difference WENT, not just
        // that the college lost it — the same reason the funding explainer
        // names the beneficiary of every amount it shows.
        if (f.alloc.capped && f.cap) {
          fundBody += '<div class="cb-lab cb-flagp">' + mcText("mc_cap", { cap: money(f.cap) },
            "The college's proportional share of the funding exceeds the " + money(f.cap) + " cap, so its funding "
            + "stops at the cap and the difference is redirected to the other colleges. Its targets scale to the cap, "
            + "so it qualifies for funding at the same rate as every college above the base.") + "</div>";
        }
        fundBody += conditionsHtml(f.cond);

        // ── Noncredit funding, stated separately and never added in ─────────
        // The award's NONCREDIT SHARE (one pool, 2026-08-31). Its own line,
        // because noncredit funding folded into a credit total stops being
        // visible as noncredit funding — and it is the noncredit dean who
        // needs to see it. The share is INSIDE the combined figure above.
        if (f.nc != null && f.nc > 0) {
          fundBody += '<div class="cb-note cb-ncline">' + mcText("mc_nc", { "noncredit portion": money(f.nc) },
            "Noncredit portion of the max funding is " + money(f.nc) + ", which is based on CPL FTES that originate "
            + "from the college or district's noncredit program.") + "</div>";
          // The noncredit outcomes (Scenario 4): what releases that share, each
          // with this institution's own target and actual, from the funding
          // module; nothing here multiplies a share by a total.
          if (f.ncMode === "outcomes" && f.ncPrios && f.ncPrios.length) {
            fundBody += '<div class="cb-prios cb-ncprios"><div class="cb-plab">Noncredit outcomes</div>';
            f.ncPrios.forEach(function (p) {
              var one = p.target === 1;
              var unitWord = one && /s$/.test(p.unit || "") ? p.unit.slice(0, -1) : p.unit;
              var tgt = p.targetPending || p.target == null ? "TBA" : fmt(p.target) + " " + unitWord;
              // `actual` is the measured count (0 included) or null while the
              // feed does not carry the measure for this institution.
              var act = p.actual != null
                ? "Actual " + fmt(p.actual) + " " + (p.actual === 1 && /s$/.test(p.unit || "") ? p.unit.slice(0, -1) : p.unit)
                : "Actual: TBA";
              fundBody += '<div class="cb-prow"><div class="cb-whead"><b>' + esc(p.label + (p.title ? " · " + p.title : "")) + "</b>"
                + '<span class="v">' + money(p.cap) + "</span></div>"
                + '<div class="cb-ptarget">Your target: <b>' + esc(tgt) + "</b> · " + esc(act)
                + (p.metric ? " · " + esc(p.metric) : "") + "</div></div>";
            });
            fundBody += "</div>";
          }
        }

        // ── What the max award is FOR — the priorities, each with this
        // college's own target. Caps and targets both come from the funding
        // module; nothing here multiplies a share by a total.
        if (f.prios && f.prios.length) {
          fundBody += '<div class="cb-prios"><div class="cb-plab">Priority outcomes</div>';
          f.prios.forEach(function (p, i) {
            if (unlistedAndUnfunded(p, implProg)) return;
            var name = p.title || p.description || p.label;
            fundBody += '<div class="cb-prow"><div class="cb-whead"><b>' + esc(name) + "</b>"
              + '<span class="v">' + money(p.cap) + "</span></div>";
            fundBody += '<div class="cb-ptarget">Your target: <b>'
              + (p.target != null ? fmt(Math.round(p.target * 10) / 10) + " " + esc(p.unit) : "—")
              + "</b>" + (p.metric ? " · " + esc(p.metric) : "") + "</div>";
            // The team's steps for THIS priority, nested under the funding they
            // count toward (Sam, 2026-08-12). As one flat list of 22 they read as an
            // intimidating audit; six to ten attached to a priority read as
            // advice about that priority.
            var progPrio = stratsInline ? programPriorityFor(implProg, p, i) : null;
            if (progPrio) fundBody += stratHtml(progPrio.items, null, true);
            fundBody += "</div>";
          });
          fundBody += "</div>";
          fundBody += '<div class="cb-lab" style="margin-top:8px;">' + mcText("mc_progress", {},
            "Progress toward each priority goal is measured in FTES and funded up to the cap.") + "</div>";
        }
      }
      fundBody += "</div></div>";

      // ── Do this next ────────────────────────────────────────────────────
      // The minimum conditions lead, because all funding waits on them; when
      // none is owed, the first step the CPL Initiative suggests under the
      // highest-share priority. The seed line names its outcome's own step.
      var nextSeed = nextEssOutcome(ess);
      var implStep = conditionStep(f.cond, ctx.standalone);
      var nextImpl = implStep ? null : topStrategy(ctx.b);
      if (nextSeed || implStep || nextImpl) {
        fundBody += '<div class="cb-next"><div class="cb-plab">Do this next</div><ul>';
        if (implStep) {
          fundBody += "<li>For the implementation funding: " + esc(implStep) + ".</li>";
        } else if (nextImpl) {
          fundBody += "<li>For the implementation funding, under " + esc(nextImpl.priority) + ": "
            + esc(String(nextImpl.text).replace(/[.\s]+$/, "")) + ".</li>";
        }
        if (nextSeed) {
          fundBody += "<li>For the seed funding: " + esc(nextSeed.step
            || nextSeed.title.charAt(0).toLowerCase() + nextSeed.title.slice(1)) + ".</li>";
        }
        fundBody += "</ul></div>";
      }

      // STANDALONE (the funding explainer and the tab's Public view, Sam
      // 2026-09-30): the block sits beside the institution table it was drawn
      // from, so it points there rather than at a tab the reader cannot see.
      fundBody += ctx.standalone
        ? '<div class="cb-note">' + mcText("mc_close", {},
            "CPL funding follows the same procedure for every institution under All Institutions.") + "</div>"
        : '<div class="cb-note">' + mcText("mc_close_mc", {}, "CPL funding follows the same procedure for every "
          + "institution. The Implementation Funding tab shows the full derivation and the year split.") + "</div>";
    }
    return fundBody;
  }

  function render(root) {
    ensureCss();
    shedPlaceholder(root);
    /* ⚠ THE SIGN-IN GATE IS GONE (Sam, 2026-09-17: My College is open to
     * colleges and the public). It used to return a locked banner here, which
     * is why setting the menu audience to Everyone changed nothing a reader
     * could see — the Admin control governs the MENU, and this governed the
     * PAGE.
     *
     * Nothing was un-gated to make this work. sources() points a credential-less
     * reader at the `_pub` mirrors, which carry suppression applied at build
     * time; the bases keep exactly the RLS they had. A reader who holds the team
     * phrase still reads the bases and still sees more. */
    lastRoot = root;
    if (state.loading) { root.innerHTML = '<div style="padding:24px;text-align:center;color:var(--text-muted);">Measuring…</div>'; return; }
    /* Inside CPL Pathways (step 2 of the fold) the host's picker chooses the college, so the
       scope question and the college picker never show here. */
    if (embedded(root) && (state.scope !== "college" || !state.college)) {
      root.innerHTML = '<p class="cb-embed-none">' + esc(embedNote || "Choose a college above to see its My College sections.") + "</p>";
      return;
    }

    var names = (state.data && state.data.colleges) || [];
    var dIdx = districtIndex(names);

    /* ── The two gates before the tab has anything to say ───────────────────
     * Sam, 2026-08-17: the tab opens on the CHOICE, not on a title. Both gates
     * return early with no main title, no Sierra box and no sections — there is
     * nothing yet for any of them to be about. */
    /* A college already chosen IS the college scope. Inferred rather than
     * required, so a deep link, a restored selection or any caller that sets
     * state.college directly lands on the briefing instead of being bounced back
     * to a question it has already answered. */
    if (!state.scope && state.college) state.scope = "college";
    if (!state.scope) { root.innerHTML = scopePicker(); wire(root); return; }
    if (!scopeReady()) { root.innerHTML = entityPicker(names, dIdx); wire(root); return; }

    // Step 3 — the title arrives now that there is something to welcome.
    var h = welcomeHead(embedded(root));

    // ── Sierra AI, first on the tab, holding the pickers ──────────────────
    // Sam, 2026-08-11: the assistant leads and the pickers live inside it.
    //
    // ⚠ THE HEADING AND THE DESCRIPTION LIVE IN THE WIDGET, NOT HERE (Sam,
    // 2026-08-17: "eliminate anything redundant"). This block used to print an
    // <h3>Sierra AI</h3>, a "Answers come from the CPL Initiative records and
    // knowledge base" tag and a four-line purpose paragraph — and then mounted
    // cpl_chat.js directly underneath, which printed its OWN heading and its
    // OWN description. The tab opened with two titles and two descriptions of
    // one assistant. cpl_chat.js build() now carries the single "Sierra AI"
    // heading (with the Whitney mark) and the single description; do not
    // reintroduce one here, or the duplicate comes straight back.
    // The heading slot is hoisted to the TOP of the box and the widget's own
    // intro is moved into it by finish() — the same relocation this file
    // already does with the picker bar, and for the same reason: the markup
    // stays authored in one place while the reading order is the sensible one
    // (title → what she is → pickers → suggestions → the chat itself).
    //
    // It ships with a FALLBACK heading rather than empty, because a failed
    // cpl_chat.js load would otherwise leave the box with no title at all —
    // trading a duplicate heading for a missing one. Exactly one survives:
    // finish() replaces this when, and only when, the real intro arrives.
    // ⚠ SIERRA IS A COLLAPSIBLE SECTION NOW (Sam, 2026-08-17) — expanded by
    // default, and closed by Collapse all like every other. The <summary>
    // carries the SINGLE heading: hoistAssistantIntro() moves the widget's own
    // h2 into it and the description into the body below, so there is still
    // exactly one title for one assistant. Putting the title in the summary and
    // ALSO leaving it in the body is how #1231's duplicate would come back one
    // level up.
    h += '<section class="cb-assist" aria-label="Sierra AI">'
      + '<details class="cb-sec cb-assist-d" data-sec="sierra"' + (state.open.sierra ? " open" : "") + ">"
      + '<summary class="cb-sum" id="cb-assist-sum"><h2 class="cb-assist-fallback">Sierra AI</h2></summary>'
      + '<div class="cb-assist-body">'
      + '<div class="cb-assist-head" id="cb-assist-head"></div>'
      + '<div class="cb-assist-pick" id="cb-assist-pick"></div>'
      /* ⚠ THE SUGGESTED QUESTIONS ARE NO LONGER PRINTED HERE (Sam, 2026-08-21:
       * "My College users select a pre-seeded question and are not prompted for
       * their role — confusing").
       *
       * There were TWO question clusters and the role picker sat between them:
       * this one above the widget, and the widget's own generic starters below
       * its "I'm a…" chips. Clicking one of these with no role chosen called the
       * widget's needAudience(), whose message reads "tap who you are above" —
       * and the chips were BELOW. The sentence was wrong and the reader had two
       * lists to reconcile.
       *
       * They now go to the widget via CPL_CHAT.setSuggestions() (see finish()),
       * which renders ONE cluster in its own slot UNDER the role chips. That
       * also replaces the generic starters, one of which names Riverside City
       * College — fine on the CPL Assistant tab, nonsense on Cabrillo's page. */
      + '<div class="cb-assist-mount" id="cb-assistant-mount"></div>'
      + "</div></details></section>";

    if (state.error) h += '<div class="cb-warn">Could not load everything: ' + esc(state.error) + ". Figures below may be incomplete — treat a missing number as unknown, not zero.</div>";

    var b = state.data && state.data.briefing;
    if (!b) { finish(root, h); return; }

    if (b.unread && b.unread.length) {
      h += '<div class="cb-warn"><b>' + b.unread.length + " funding program" + (b.unread.length === 1 ? "" : "s") + " not read.</b><ul style=\"margin:6px 0 0 18px;\">" +
        b.unread.map(function (u) { return "<li>" + esc(u.label || u.id) + " — " + esc(u.why) + "</li>"; }).join("") +
        "</ul></div>";
    }

    // ── The roll-up views: district and statewide ──────────────────────────
    // scopeReady() has already passed, so reaching here with no college means
    // the reader chose a GROUP. Ordered ALPHABETICALLY, never by the figure:
    // this is a list of work to do, not a league table (and Sam's standing rule
    // is that colleges are never publicly ranked).
    if (!state.college) {
      var group = state.scope === "district" ? (dIdx && dIdx[state.district]) || []
                : state.scope === "swp" ? swpColleges(state.swpRegion)
                : names;
      h += rollup(group, b);
      finish(root, h); return;
    }

    if (b.leads.length) {
      var leadBody = "";
      b.leads.forEach(function (l) {
        leadBody += '<div class="cb-lead"><h4>' + esc(l.item.text) + '</h4><div class="cb-num">' + esc(l.item.measure.headline) + "</div>" +
          (l.item.measure.detail ? '<div class="cb-d">' + esc(l.item.measure.detail) + "</div>" : "") + "</div>";
      });
      // The summary carries the single biggest thing, so the closed row is
      // still the answer to "what should I do?".
      h += sec("start", "Start here", esc(b.leads[0].item.measure.headline), leadBody);
    }

    // ── Drafts for the college, for review (Sam, sheet 42 card 3) ──────────
    var dr = draftsSection(state.detail && state.detail.drafts);
    if (dr) h += sec("drafts", "Your program records, for review", esc(dr.summary), dr.body);

    // ── What this college could already give credit for ───────────────────
    // High on the page on purpose: this is the section a college meeting is
    // actually held to look at, and it reads the same for every college, so a
    // facilitator can flip between them without the page rearranging itself.
    var oppsSum = oppsSummary();
    h += sec("opps", "What you could already give credit for", oppsSum, oppsBody());

    // ── My CPL Funding, on the funding page (Sam, 2026-10-21: "move funding to
    // Implementation Funding") ─────────────────────────────────────────────
    // The block lives with Implementation Funding: its public page draws it for one
    // institution with this file's own renderer (fundingPanel), so the college reads
    // one description in one place. This fold says where and opens it on the college.
    // With the funding page's My Institution view hidden (Sam, 2026-10-27; the switch is
    // cpl_funding.js oneViewOn), the link opens the college's row on its dashboard.
    var oneView = window.CPL_FUNDING_ONE_VIEW === true;
    h += sec("funding", oneView ? "My CPL Funding" : "CPL funding", "on the funding page",
      (oneView
        ? '<p class="cb-note">This college&#39;s funding, the minimum conditions it meets, its targets and its next steps '
          + "are on the CPL funding page, in its My Institution view.</p>"
        : '<p class="cb-note">This college&#39;s max award, the minimum conditions it meets and the funding qualifying '
          + "so far are on the CPL funding page, in its row of the institution table.</p>")
      + '<p class="cb-fundlinks"><a class="cb-act" id="cb-fundpage" target="_blank" rel="noopener" href="'
      + esc(fundingPageUrl(state.college)) + '">' + (oneView ? "Open My CPL Funding" : "Open this college&#39;s funding row")
      + "</a>"
      + "</p>");

    // ── Where you stand ───────────────────────────────────────────────────
    // Every figure carries its denominator. Nothing here can reach 100% and
    // stop: the fractions are over the OPPORTUNITY, not over what was already
    // done.
    var summary = state.data && state.data.summaryByName && state.data.summaryByName[state.college];
    var st = standing(summary, state.detail);
    if (state.detailLoading) {
      h += '<div class="cb-note">Measuring this college…</div>';
    } else if (state.detailError) {
      h += '<div class="cb-warn">Could not read this college\'s detail: ' + esc(state.detailError)
        + '. That is a <b>failed read, not an empty result</b> — nothing below should be taken as "this college has none".</div>';
    }
    // ── Your tier, with the criteria named ────────────────────────────────
    // "Advancing" on its own is a verdict with no next step, and 77% of
    // colleges are in that bucket. Naming the five turns it into a checklist.
    var ts = tierStanding(state.live, state.college);
    if (ts) {
      // Prose, not a checklist (Sam, 2026-08-11). The three tiers are named in
      // the header so the label means something before the reader gets to it —
      // "Advancing" alone is a verdict from an unstated scheme.
      var tierBody = "";
      tierBody += '<div class="cb-note" style="margin-top:-4px">Every college is placed in one of three tiers by the same '
        + "five criteria: <b>Leading</b> meets three or more, <b>Advancing</b> one or two, <b>Inactive</b> has "
        + "essentially no CPL recorded. The five count students, applied units, units per student, and how much "
        + "of that credit is <b>marked transcribed in MAP</b>.</div>";
      tierBody += '<div class="cb-tier">';
      if (ts.mismatch) {
        tierBody += "<p><b>" + esc(ts.label) + "</b> — " + ts.met + " of " + ts.total + " criteria met. The individual "
          + "criteria do not reconcile with that published count here, because the transcription rate is "
          + "published rounded and a borderline college can fall either side of it. Rather than show you a list "
          + "that disagrees with the figure above it, we are holding the list back.</p>";
      } else if (ts.tier === "inactive") {
        tierBody += "<p><b>Inactive</b> is assigned when a college has almost no CPL recorded in MAP at all — fewer than "
          + "ten students and no applied units — rather than by counting the five criteria. It reflects what has "
          + "been <b>recorded</b>, so if CPL is happening here it is not reaching MAP, and that is the thing to "
          + "fix first.</p>";
      } else {
        var mets = ts.met_list, miss = ts.missing;
        tierBody += "<p><b>" + esc(ts.label) + "</b> — ";
        if (mets.length) {
          tierBody += "you meet <b>" + ts.met + " of the " + ts.total + "</b> criteria: "
            + mets.map(function (c) {
                return "at least " + esc(c.short) + " <em>(you: " + esc(c.actual) + ")</em>"; }).join("; ");
        } else {
          // "you meet 0 of the 5" is arithmetic, not a sentence.
          tierBody += "you do not yet meet any of the five";
        }
        tierBody += ".</p>";
        if (miss.length) {
          tierBody += "<p>" + (miss.length === 1 ? "The one you have not reached" : "The " + miss.length
              + " you have not reached, <b>closest first</b>") + ": "
            + miss.map(function (c) {
                return "at least " + esc(c.short) + " <em>(you: " + esc(c.actual) + ")</em>"; }).join("; ")
            + ".</p>";
        } else {
          tierBody += "<p>There is nothing left to reach on this scale — you meet all five.</p>";
        }
      }
      tierBody += "</div>";
      tierBody += '<div class="cb-note" style="margin-top:10px">Two things to hold alongside it. <b>Three of the five are '
        + "size measures</b>, so a small college cannot reach them however well it runs CPL — that is a limit of "
        + "the scheme, not a judgment on you. And the other two count units <b>marked transcribed in MAP</b>, "
        + "which is your own step and entirely within your control — but it also means colleges that batch-upload "
        + "already-posted credit (AP, IB, CLEP) score on them for reasons unrelated to how much CPL they award. "
        + "<b>So it measures you against the same five benchmarks as every other college — "
        + "never against any particular one, and never as a league table.</b></div>";
      // Inactive is assigned by ABSENCE of recorded activity, not by counting
      // the five — so it never carries a score, here or in the body.
      h += sec("tier", "Statewide CPL Benchmarks",
        esc(ts.label) + (ts.tier === "inactive" ? "" : " — " + ts.met + " of " + ts.total + " criteria"),
        tierBody);
    }

    var wb = waitingBreakdown(state.detail, summary);
    var stand = standSection(st, summary, !!wb);
    if (stand) h += sec("stand", "Where you stand", stand.summary, stand.body);

    // ── What the waiting credit is ────────────────────────────────────────
    // Explains the lead figure directly above it. Placed here, not lower down,
    // because "63,991 units already articulated" invites a coordinator to
    // imagine 300 judgment calls when it is very nearly one repeated decision.
    var waitBody = "", waitSum = "";
    if (wb && !wb.suppressed && !wb.empty && !wb.unmeasured) {
      waitSum = fmt(Math.round(wb.total)) + " units"
        + (wb.militaryShare >= 1 ? " · all basic military service" : "");
      waitBody += '<div class="cb-note" style="margin-top:0">These add up to the <b>' + fmt(Math.round(wb.total))
        + " units</b> in the first figure above — same credit, broken out by what it would count toward.</div>";
      waitBody += '<div class="cb-wait">';
      wb.groups.forEach(function (g) {
        var p = safePct(g.share, 1);
        waitBody += '<div class="cb-wrow"><div class="cb-whead"><b>' + esc(g.label) + "</b>"
          + '<span class="v">' + fmt(Math.round(g.units)) + " units · " + p + "%</span></div>"
          + '<div class="cb-bar"><i style="width:' + Math.max(0, Math.min(100, p)) + '%"></i></div>';
        if (g.top.length) {
          waitBody += '<div class="cb-wrecs">Counts toward: '
            + g.top.map(function (t) {
                return esc(t.name) + " <span>(" + fmt(Math.round(t.units)) + ")</span>"; }).join(" · ")
            + "</div>";
        }
        waitBody += "</div>";
      });
      /* The withheld line sits IN the list, as a row, because it is part of the
       * total the reader was just told these add up to. Reporting it under the
       * table, or not at all, turns suppressed credit into credit that does not
       * exist — the "absent read as zero" failure this whole tab is built
       * against. Plain words, no mark: the sentence carries it. */
      if (wb.withheld) {
        var wp = safePct(wb.withheld.units / wb.total, 1);
        waitBody += '<div class="cb-wrow"><div class="cb-whead">'
          + "<b>Withheld to protect small student counts</b>"
          + '<span class="v">' + fmt(Math.round(wb.withheld.units)) + " units · " + wp + "%</span></div>"
          + '<div class="cb-bar"><i style="width:' + Math.max(0, Math.min(100, wp)) + '%"></i></div>'
          + '<div class="cb-wrecs">' + fmt(wb.withheld.recommendations)
          + " credit recommendations, each held by fewer than 10 students at this college. "
          + "They are counted in the total above and named nowhere, so no single one can be "
          + "worked out from what is shown.</div></div>";
      }
      waitBody += "</div>";
      if (wb.militaryShare >= 0.6) {
        var allMil = wb.militaryShare >= 1;
        waitBody += '<div class="cb-note cb-good"><b>' + (allMil ? "All" : safePct(wb.militaryShare) + "%")
          + " of it is credit for basic military service.</b> That is the good news on this page: it is not "
          + "hundreds of separate judgment calls, it is " + (allMil ? "" : "close to ")
          + "<b>one decision applied repeatedly</b> — you have "
          + "already articulated the exhibit, and every one of these students has a DD-214 or JST on file. "
          + "Statewide the pattern is the same: <b>98.8%</b> of all waiting credit is basic military service, and "
          + "65 of the 73 colleges with any are at 100%.</div>";
      }
    } else if (wb && wb.suppressed) {
      waitSum = "withheld";
      waitBody += '<div class="cb-note" style="margin-top:0">Withheld — this college has fewer than 10 CPL students, so its '
        + "figures are not published at that size. Breaking a withheld total into its parts would give back exactly "
        + "what withholding it removed.</div>";
    } else if (wb && wb.unmeasured) {
      waitSum = "no figures held";
      waitBody += '<div class="cb-note" style="margin-top:0"><b>We hold no credit figures for this college.</b> It is not '
        + "in the credit summary at all, so there is nothing here to break down — and that is an <b>absent "
        + "measurement, not a finished queue</b>. If CPL is happening here, it is not reaching MAP, which is the "
        + "thing to fix first.</div>";
    } else if (wb && wb.empty) {
      waitSum = "nothing waiting";
      waitBody += '<div class="cb-note" style="margin-top:0"><b>Nothing is waiting.</b> Every credit recommendation with an '
        + "articulated exhibit behind it has been acted on. That is a finished queue, not a missing measurement — "
        + "33 of the 106 colleges are in this position, including some of the largest CPL programs in the state.</div>";
    }

    h += sec("waiting", "What that waiting credit actually is", waitSum, waitBody);

    // ── By CPL type ───────────────────────────────────────────────────────
    var types = byCplType(state.detail);
    if (types) {
      var typeBody = '<div class="cb-note cb-floor"><b>Read the student counts carefully.</b> A credential name can be '
        + 'attached to only about 4% of student records statewide, so a low count here means <b>we cannot see it</b>, '
        + 'not that the program is inactive. The credential counts beside them come from the curated catalog and '
        + 'are complete.</div>';
      typeBody += '<div class="cb-types">';
      types.forEach(function (t) { typeBody += typeBox(t); });
      typeBody += "</div>";
      var nAd = 0, nOpp = 0;
      types.forEach(function (t) { nAd += (t.articulated || 0); nOpp += (t.couldAdopt || 0); });
      h += sec("types", "By CPL type",
        fmt(nAd) + " articulated · " + fmt(nOpp) + " you could adopt", typeBody);
    }


    // ── Course share — absorbed from the retired Course Credit tab ────────
    var cs = courseShare(state.detail && state.detail.goal2);
    if (cs) {
      var csBody = "";
      if (cs.share == null) {
        csBody += '<div class="cb-note">Some cells are withheld for this college, so the course share is not published — '
          + 'publishing it alongside a hidden cell would hand back what suppression removed.</div>';
      } else {
        csBody += '<div class="cb-note"><b>' + (Math.round(cs.share * 1000) / 10).toFixed(1) + '%</b> of the credit this '
          + 'college has <b>already awarded</b> landed on a real course rather than a generic elective or a GE area — '
          + 'across ' + fmt(cs.awarded) + ' awarded rows.'
          + (st && st.eligible != null
              ? ' It says nothing about the <b>' + fmt(st.eligible) + ' units still waiting</b>, which is the number to act on.'
              : '')
          + (cs.share >= 1 ? ' <b>100% here does not mean finished</b> — it means everything awarded so far went to a course.' : '')
          + "</div>";
      }
      h += sec("courseshare", "Of the credit you have already awarded",
        cs.share == null ? "withheld" : safePct(cs.share, 1) + "% to a real course", csBody);
    }

    // ── Advice — every program the team's config holds ──
    // The implementation strategies sat inside the funding box from 2026-08-12;
    // the box moved to the funding page on 2026-10-21 (it nests them there), so
    // here they are advice beside the rest. Guarantee (c), every project walked
    // and a new program appearing with no code change, holds.
    var restPrograms = b.programs.slice();
    if (restPrograms.length) {
      var advBody = '<div class="cb-note" style="margin-top:0">These are written by the team, not by this page. '
        + "They are advice; the ones we can measure for this college carry a figure.</div>";
      var advCount = 0;
      restPrograms.forEach(function (p) {
        advCount += p.strategyCount;
        advBody += '<div class="cb-prog"><h3>' + esc(p.label) + "</h3>";
        p.priorities.forEach(function (pr) {
          // The pot share is deliberately NOT shown. "50% of the pot" is state
          // allocation logic — true, and nothing a coordinator can act on. Sam,
          // 2026-08-10: "we tend to get buried in rationale rather than just
          // telling them the simple steps."
          advBody += '<div class="cb-pri"><h4>' + esc(pr.title || pr.description || "Priority " + (pr.index + 1)) + "</h4>";
          advBody += '<div class="cb-meta">' + [pr.metric ? "Measured as: " + esc(pr.metric) : null].filter(Boolean).join(" · ");
          if (pr.title && pr.description) advBody += "<br>" + esc(pr.description);
          advBody += "</div>";
          pr.items.forEach(function (i) { advBody += itemHtml(i); });
          advBody += "</div>";
        });
        advBody += "</div>";
      });
      h += sec("advice", "Advice from the team's funding plan",
        esc(advCount + (advCount === 1 ? " step" : " steps")), advBody);
    }

    // ── Current MAP Users and Contacts ─────────────────────────────────────
    var roster = contactRoster(state.data && state.data.raw && state.data.raw.contactRowByName
      && state.data.raw.contactRowByName[state.college], sources().pub);
    if (roster) {
      var contactBody = "";
      contactBody += '<div class="cb-note" style="margin-top:0">This is what MAP shows today. <b>The primary contact is where a '
        + "student's CPL request from your landing page is sent</b> — if that is wrong, the request reaches nobody. "
        + "Update these in MAP; this page reflects whatever is there.</div>";
      contactBody += '<table class="cb-dist cb-roster"><colgroup><col style="width:30%"><col style="width:31%"><col style="width:39%"></colgroup>'
        + "<thead><tr><th>Role</th><th>Name</th><th>Email</th></tr></thead><tbody>";
      roster.filled.forEach(function (r) {
        contactBody += "<tr" + (r.lead ? ' class="lead"' : "") + "><td>" + esc(r.label) + "</td><td>"
          + esc(r.name || "—") + "</td><td>" + esc(r.email || "—") + "</td></tr>";
      });
      contactBody += "</tbody></table>";
      if (roster.blank.length) {
        contactBody += '<div class="cb-note">Not filled in: <b>'
          + roster.blank.map(function (r) { return esc(r.label); }).join("</b>, <b>") + "</b>. "
          + "Blank is not a problem in itself — but a blank primary contact means student requests have nowhere to land.</div>";
      }
      if (roster.heldBack.length) {
        contactBody += '<div class="cb-note">Shown to signed-in MAP staff only: <b>'
          + roster.heldBack.map(function (r) { return esc(r.label); }).join("</b>, <b>") + "</b>. "
          + "These roles are recorded in MAP. This page lists the people a student's CPL request "
          + "should reach, and leaves the rest to staff who sign in.</div>";
      }
      if (roster.landing) {
        contactBody += '<div class="cb-note">Your CPL landing page: <a class="cb-land" href="' + esc(roster.landing)
          + '" target="_blank" rel="noopener">' + esc(roster.landing) + "</a></div>";
      }
      var nFilled = roster.filled.length, nAll = nFilled + roster.blank.length;
      h += sec("contacts", "Current MAP Users and Contacts",
        esc(nFilled + " of " + nAll + " roles filled"), contactBody);
    }

    h += sec("resources", "Resources", esc(RESOURCES.length + " links"), resourcesHtml(true));

    h += '<div class="cb-note">Nothing here is irreversible, and a recommendation ruled Not Applicable can be revisited — '
      + 'ruling one is real work, not a failure. Strategies come from the team’s funding configuration ('
      + esc(b.scenario) + ", Year " + esc(b.year) + "); edit them there and they change here. "
      + "Student figures are withheld below 10 CPL students, to protect student privacy.</div>";

    finish(root, h);
  }

  /* Every exit path from render() goes through here, so the Sierra AI box is
   * assembled once: pickers relocated into it, suggested questions built from
   * this college's own figures, and the shared assistant mounted. */
  /* ⚠ `st` (this college's standing figures) USED to be threaded in here for the
   * suggested questions and is deliberately gone: three of the four call sites
   * passed null for it, so the "units already waiting" question only ever
   * appeared on one path. setAssistantQuestions() derives it from the same two
   * inputs render() uses, via standingFor(). */
  function finish(root, h) {
    /* ⚠ A RE-RENDER THE READER DID NOT ASK FOR MUST NOT TAKE THEIR PLACE IN
     * SIERRA'S BOX. This tab repaints when the roster, the live metrics or the
     * funding model arrive, and when the router re-activates it on hashchange;
     * each repaint rebuilds the box. cpl_chat.js carries the typed text across
     * (mountInto); focus is carried here, because this is where the markup is
     * replaced, so this is the one place that can see it was in the box. */
    var ae = document.activeElement;
    var inBox = !!(ae && ae !== root && root.contains(ae) && ae.classList && ae.classList.contains("cplchat-input"));
    root.innerHTML = h;
    // The pickers move INSIDE the Sierra AI box (Sam: "put all the college
    // selectors in the CPL Assistant box for simplicity"). They are built in
    // the main string, then relocated, so the bar markup stays in one place.
    /* ⚠ `.cb-bar-pick`, NOT `.cb-bar`. This used to grab the first `.cb-bar` in
     * document order, which worked only because the PICKER bar was authored
     * first. The pickers moved to the scope flow's second step (Sam,
     * 2026-08-17), so the first `.cb-bar` in the briefing view is now one of the
     * waiting breakdown's progress bars — and this would have silently torn it
     * out of its table and dropped it into the Sierra box. A positional
     * selector is a bound on the order things happen to be written in.
     * Nothing matches in either step today (step 2 has the bar but no host,
     * step 3 has the host but no bar); the relocation is kept, correctly
     * targeted, so a future layout that does put pickers in the box works. */
    var pickHost = root.querySelector("#cb-assist-pick"), bar = root.querySelector(".cb-bar-pick");
    if (pickHost && bar) pickHost.appendChild(bar);
    /* ⚠ setAssistantQuestions AFTER mountAssistant, NEVER BEFORE: setSuggestions
     * paints into the row build() creates, so handing the list over first would
     * store it and show nothing until the next render. Ordering, not taste.
     *
     * ⚠ AND A WIDGET THAT DID NOT MOUNT MUST NOT SILENTLY COST THE QUESTIONS.
     * Moving them into the assistant means the assistant is now the only thing
     * that can show them — so the no-widget path renders the old cluster, wired
     * to askSierra(), which stashes the question and navigates to the full tab.
     * This file's rule 2: a thing we could not read is NAMED, not skipped. */
    /* ⚠ THE FALLBACK IS GATED ON THE QUESTIONS LANDING, NOT ON THE MOUNT. A
     * chat module that mounts but predates setSuggestions() would otherwise
     * take the mounted branch and show no questions at all — the silent loss
     * this fallback exists to prevent, reintroduced by the gate itself. */
    /* ⚠ SCOPE BEFORE QUESTIONS, AND UNCONDITIONALLY. The `||` below
     * short-circuits, so anything chained onto it is skipped whenever the mount
     * fails — and the scope is the one hand-off that must land on every path,
     * because it is also what DROPS a thread left over from the previous
     * subject. Chaining it would mean a failed mount silently kept RCCD's
     * conversation alive under LACCD's heading, which is the defect itself. */
    var mounted = mountAssistant(root);
    setAssistantScope();
    /* ⚠ A SIERRA TRAINING HAND-OFF CAN OPEN THIS SECTION FROM INSIDE THE MOUNT.
     * "Try it in: My College" is delivered by cpl_chat.js mountInto() into the
     * box just built, and it opens the collapsed Sierra section around it. The
     * <details> toggle event that would tell wire() arrives a task LATER, and a
     * render in between (the roster, live metrics or funding model landing)
     * would read state.open.sierra and shut the section on the question. So the
     * open state is recorded here, synchronously, from the element itself. */
    var sierraSec = root.querySelector('details[data-sec="sierra"]');
    if (sierraSec && sierraSec.open) state.open.sierra = true;
    if (inBox) {
      var box = root.querySelector("#cb-assistant-mount .cplchat-input");
      if (box) { try { box.focus({ preventScroll: true }); } catch (e) { /* hidden pane */ } }
    }
    if (!mounted || !setAssistantQuestions()) fallbackAsks(root);
    hoistAssistantIntro(root);
    wire(root);
  }

  /* The widget's heading + description belong at the TOP of the box, but the
   * widget mounts at the bottom of it (below the pickers and the suggested
   * questions). Rather than fork the intro markup into this file — which is how
   * the tab ended up with two headings and two descriptions in the first place
   * — the real one is MOVED, and this file's fallback heading is dropped only
   * once the move has succeeded.
   *
   * ⚠ Exactly one heading, in every path:
   *   · widget mounted   → its intro is hoisted, the fallback is removed;
   *   · widget missing   → the fallback stays and is the only title;
   *   · re-render        → render() rewrote innerHTML, so this runs from a
   *                        clean box every time and cannot stack copies. */
  /* Sierra became a <details> (Sam, 2026-08-17), which SPLITS the hoist in two:
   * the widget's heading goes into the <summary> — so the section still names
   * itself when collapsed, which is the whole point of a summary — and the rest
   * of its intro goes into the body. Still exactly one title in every path:
   *   · widget mounted → its h2 replaces the fallback IN the summary;
   *   · widget missing → the fallback stays in the summary and is the only one;
   *   · re-render      → render() rewrote innerHTML, so this always starts clean.
   * The description must NOT ride along into the summary: a summary is the
   * collapsed state, and a paragraph there is text you cannot put away. */
  function hoistAssistantIntro(root) {
    var head = root && root.querySelector("#cb-assist-head");
    var sum = root && root.querySelector("#cb-assist-sum");
    var intro = root && root.querySelector("#cb-assistant-mount .cplchat-intro");
    if (!head || !intro) return false;
    var h = intro.querySelector("h1, h2, h3");
    if (h && sum) { sum.textContent = ""; sum.appendChild(h); }   // drops the fallback
    head.textContent = "";
    head.appendChild(intro);        // now description-only, the heading having moved
    return true;
  }

  function selectCollege(name, root) {
    state.college = name || null;
    state.detail = null; state.detailFor = null; state.detailError = null;
    rememberScope();
    recompute(); render(root);
    if (state.college) {
      loadCollege(state.college, root);
      loadFunding(root);
    }
  }

  /* ── The tab ALWAYS asks first (Sam, 2026-08-21) ───────────────────────────
   * "It opens on Cabrillo College now and should rather prompt for a location
   * before populating."
   *
   * ⭐ THE REMEMBERED CHOICE IS NOW A SHORTCUT, NOT A DESTINATION. It used to
   * be restored straight into `state`, so the tab opened already populated for
   * whichever college was last looked at — which is wrong twice over: a shared
   * screen or a second person's turn silently shows someone else's college, and
   * a reader who wants a different one has to notice they are on the wrong page
   * before they can leave it. Opening on the question costs one click and can
   * never show the wrong college.
   *
   * The convenience the old behavior bought is kept explicitly: the scope
   * question carries a "Last time you looked at X — open it again" button, so
   * the daily flow is still one click, but it is a click the reader MAKES
   * rather than one the tab makes for them.
   *
   * `state.remembered` is deliberately a separate field. Nothing downstream
   * reads it; only the picker does, and only to offer the shortcut. Wrapped
   * because storage can be unavailable. */
  /* ── one college choice for My College and CPL Pathways (Sam, 2026-10-21) ──
   * A college picked in either tab is the college the other opens on, while this page is open.
   * The choice lives in memory only, so a new visit still asks first (above). Names are matched
   * through the short-name crosswalk: MAP says "Mt San Antonio College", the catalog "Mt. San
   * Antonio College". The twin of this block is in cpl_pathways.js. */
  var CHOICE_BY = "college-briefing";
  function choiceKey(name) {
    if (!name) return "";
    var f = window.cplCollegeShort;
    var k = typeof f === "function" ? f(String(name), "short") : String(name);
    return String(k || name).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }
  var shareSeen = null;
  function shareChoice() {
    window.CPL_COLLEGE_CHOICE = { college: state.scope === "college" ? (state.college || null) : null, by: CHOICE_BY };
    shareSeen = window.CPL_COLLEGE_CHOICE;
  }
  /* A college CPL Pathways picked since this tab last looked: open it, once the list is read.
     A cleared choice, or this tab's own, leaves the page as it is. */
  function applySharedChoice(root) {
    var C = window.CPL_COLLEGE_CHOICE;
    if (!C || C === shareSeen || !state.data) return;
    shareSeen = C;
    if (!C.college || C.by === CHOICE_BY) return;
    var k = choiceKey(C.college), names = state.data.colleges || [], m = "";
    for (var i = 0; i < names.length; i++) if (choiceKey(names[i]) === k) { m = names[i]; break; }
    if (!m || (state.scope === "college" && state.college === m)) return;
    state.scope = "college";
    state.district = ""; state.swpRegion = "";
    selectCollege(m, root);
  }
  var sharedWired = false;
  function wireSharedChoice() {
    if (sharedWired) return;
    sharedWired = true;
    window.addEventListener("cpl-tab-activated", function (e) {
      if (e && e.detail && e.detail.tab === "college-briefing") {
        var root = document.getElementById("college-briefing-root");
        if (root) applySharedChoice(root);
      }
    });
  }
  function openPathways() {
    shareChoice();
    var T = window.CPL_TABS;
    if (T && typeof T.navigate === "function") T.navigate("cpl-pathways");
  }

  /* The choice lasts the visit and is never stored (Sam, 2026-10-21: "It would be best if tabs
   * didn't remember the previously filtered objects"). The one stored choice My College reads is
   * a hand-off another tab writes just before opening it (the statewide map's Create Handout,
   * marked `handoff`); it is read once and cleared. A choice an earlier build stored is cleared
   * unread. */
  function rememberScope() {
    shareChoice();
  }
  function restoreScope() {
    try {
      var r = JSON.parse(localStorage.getItem(SCOPE_KEY) || "null");
      try { localStorage.removeItem(SCOPE_KEY); } catch (e) { /* private window */ }
      if (!r || !r.scope || r.handoff !== true) return;
      // Only offer a scope that is still READY. A remembered "swp" from a
      // future build must not become a shortcut that lands on a blank screen.
      var known = SCOPES.filter(function (s) { return s.k === r.scope && s.ready; });
      if (!known.length) return;
      // A scope that needs an entity is only a usable shortcut once it HAS one;
      // "open it again" that lands on a second question is not a shortcut.
      if (scopeNeedsEntity(r.scope)
          && !(r.scope === "college" ? r.college : r.district)) return;
      state.remembered = {
        scope: r.scope,
        college: r.scope === "college" ? (r.college || null) : null,
        district: r.scope === "district" ? (r.district || "") : ""
      };
    } catch (e) { /* ignore */ }
  }

  /* PURE. What the remembered choice is called, for the shortcut's label.
   * Returns "" when there is nothing worth offering, so the caller renders
   * nothing rather than a button with a blank name. */
  function rememberedLabel() {
    var r = state.remembered;
    if (!r) return "";
    if (r.scope === "college") return r.college || "";
    if (r.scope === "district") return (r.district || "").replace(/ Community College District$/, " CCD");
    if (r.scope === "statewide") return "the statewide view";
    return "";
  }

  /* Take the shortcut: restore the remembered choice into live state and load.
   * Everything the normal path does, in the order the normal path does it. */
  function resumeRemembered(root) {
    var r = state.remembered;
    if (!r) return;
    state.scope = r.scope;
    state.college = r.college || null;
    state.district = r.district || "";
    state.swpRegion = r.swpRegion || "";
    state.detail = null; state.detailFor = null; state.detailError = null;
    rememberScope();
    recompute(); render(root);
    // Same loads the normal path does, and no others: setScope() pulls nothing
    // for a group scope, so neither does the shortcut into one.
    if (state.college) { loadCollege(state.college, root); loadFunding(root); }
  }

  function setScope(k, root) {
    state.scope = k || null;
    // Clear the entity when the scope changes — a college left selected under
    // the district scope would silently decide what the district view showed.
    if (k !== "college") { state.college = null; state.detail = null; state.detailFor = null; }
    if (k !== "district") state.district = "";
    // The consortium narrowing survives a move to the college scope — it is
    // a filter there, and a facilitator who picked the Bay and then chose
    // "My college" wants the Bay's 28 listed rather than all 120 again.
    if (k !== "swp" && k !== "college") state.swpRegion = "";
    rememberScope();
    recompute(); render(root);
  }

  function setAllSections(open, root) {
    SECTION_IDS.forEach(function (id) { state.open[id] = !!open; });
    render(root);
  }

  /* ── The briefing (Sam, 2026-08-17: "a Report button that creates a briefing";
   *    then, the same day: "Briefing should be docx") ───────────────────────
   *
   * ⭐ READ FROM THE RENDERED DOM, NEVER RE-DERIVE. Every figure in the document
   * is lifted from the section the reader just looked at. A generator that
   * recomputed them would be a SECOND implementation of the tab's arithmetic —
   * the thing the EACR matrix's shared matrixCell() exists to prevent — and the
   * two would eventually disagree, with the document being the copy that leaves
   * the building. It also means the disclosure control comes along for free: a
   * withheld college reads "withheld" on screen, so it reads "withheld" here,
   * and the roll-up total is the same unsuppressed-only sum. Nothing in this
   * function knows what k-anonymity is, and it cannot leak what the tab does not
   * already show.
   *
   * ⚠ A CLOSED SECTION IS STILL IN THE DOM. This reads `details` content
   * regardless of open state, which is why — unlike the print route it replaced
   * — it does NOT have to expand everything first and cannot produce a document
   * of headings with no bodies.
   *
   * Skips the chrome (buttons, the Sierra chat) rather than filtering it out
   * afterwards: a transcript of an empty chat box is not a briefing. */
  var DOCX_SRC = "docx.min.js";
  function ensureDocx(cb) {
    if (window.docx) { cb(true); return; }
    loadScript(DOCX_SRC, "docx", function () { cb(!!window.docx); });
  }

  // PURE. The rendered tab -> an ordered list of blocks the docx builder walks.
  // Separated from the docx call so it is testable without the library present.
  function briefingBlocks(root) {
    var out = [];
    if (!root) return out;
    function textOf(el) {
      var c = el.cloneNode(true);
      // The visually-hidden new-tab cue is for screen readers, not for a
      // printed page where "(opens in a new tab)" is meaningless.
      Array.prototype.forEach.call(c.querySelectorAll(".cb-sr"), function (n) { n.remove(); });
      return (c.textContent || "").replace(/\s+/g, " ").trim();
    }
    function emitTable(el) {
      var rows = Array.prototype.map.call(el.querySelectorAll("tr"), function (tr) {
        return Array.prototype.map.call(tr.querySelectorAll("th, td"), textOf);
      }).filter(function (r) { return r.length; });
      if (rows.length) out.push({ kind: "table", rows: rows });
    }

    /* ⚠ A DISTRICT OR STATEWIDE VIEW HAS NO `details.cb-sec` AT ALL — its whole
     * content is the roll-up (a heading, three stat cards, the college table and
     * the disclosure notes). Walking only the sections produced an EMPTY
     * briefing for two of the three scopes, which the "nothing to put in a
     * briefing yet" guard would have reported as if the college had no data.
     * So this walks the content region in DOCUMENT ORDER over a whitelist,
     * which covers all three scopes with one pass. */
    var SEL = "details.cb-sec, h3.cb-h, .cb-roll-c, table.cb-dist, .cb-note, .cb-warn";
    Array.prototype.forEach.call(root.querySelectorAll(SEL), function (el) {
      // Chrome, and anything a section will emit itself.
      if (el.closest && (el.closest(".cb-assist") || el.closest(".cb-scope"))) return;
      var inSection = el.closest && el.closest("details.cb-sec");
      if (inSection && inSection !== el) return;

      if (el.tagName.toLowerCase() === "table") { emitTable(el); return; }
      if (!inSection) {
        var cls = el.className || "";
        if (/cb-roll-c/.test(cls)) {
          // A stat card is a figure plus its label — keep them together, since
          // "1,051,870" on its own line is not a fact.
          var n = el.querySelector(".cb-roll-n"), l = el.querySelector(".cb-roll-l");
          if (n) out.push({ kind: "lead", text: textOf(n) + (l ? " — " + textOf(l) : "") });
          return;
        }
        var s0 = textOf(el);
        if (s0) out.push({ kind: /cb-h/.test(cls) ? "h2" : "p", text: s0 });
        return;
      }

      // A collapsible section.
      var d = el;
      if (d.getAttribute("data-sec") === "sierra") return;     // an empty chat box is not content
      var t = d.querySelector(".cb-sum-t"), v = d.querySelector(".cb-sum-v");
      out.push({ kind: "h2", text: t ? textOf(t) : (d.getAttribute("data-sec") || "") });
      // ⭐ The summary value is the figure a CLOSED section shows. It is the one
      // line most likely to be the answer, so it leads the section here too.
      if (v && textOf(v)) out.push({ kind: "lead", text: textOf(v) });
      Array.prototype.forEach.call(d.querySelectorAll("h3, h4, p, li, table"), function (n2) {
        var tag = n2.tagName.toLowerCase();
        if (tag === "table") { emitTable(n2); return; }
        if (n2.closest && n2.closest("table")) return;   // already emitted as part of it
        var s = textOf(n2);
        if (s) out.push({ kind: tag === "li" ? "li" : (tag === "p" ? "p" : "h3"), text: s });
      });
    });
    return out;
  }

  /* The CPL opportunity analysis (Ashley and Sam, 2026-10-20). "Create My College CPL Plan"
   * opens the college's shareable page; "Download CPL Extract" builds the same
   * analysis here as an Excel workbook (college_cpl_workbook.js, loaded on first use). */
  var OPP_PAGE = "library/cpl-opportunity/";
  function opportunityPageUrl(college) { return OPP_PAGE + "?college=" + encodeURIComponent(college); }
  /* The funding page's My Institution view for a college, named by the roster's spelling,
     the key the funding module joins on (MAP says "Laney College"; the roster, "Laney"). */
  var FUNDING_PAGE = "funding-model/";
  function fundingPageUrl(college) {
    return FUNDING_PAGE + "?college=" + encodeURIComponent(college ? rosterKey(college) : "") +
      (window.CPL_FUNDING_ONE_VIEW === true ? "&view=one" : "");
  }
  function buildOpportunityExtract(btn) {
    var was = btn.textContent, college = state.college;
    var done = function (msg) {
      btn.disabled = false; btn.textContent = msg || was;
      if (msg) setTimeout(function () { btn.textContent = was; }, 3200);
    };
    btn.disabled = true;
    btn.textContent = "Building… (the first time reads about 45 MB)";
    loadScript("college_cpl_workbook.js", "CPL_COLLEGE_WORKBOOK", function () {
      var W = window.CPL_COLLEGE_WORKBOOK;
      if (!W) { done("Could not load the workbook builder"); return; }
      W.prepare({ college: college, loadScript: loadScript }, function (err, b) {
        if (err || !b) { done("Could not build it: " + (err && err.message || "no data")); return; }
        W.downloadWorkbook(b);
        done("Downloaded");
      });
    });
  }

  function buildBriefingReport(root) {
    var btn = root && root.querySelector("#cb-report");
    var was = btn ? btn.textContent : null;
    if (btn) { btn.disabled = true; btn.textContent = "Building…"; }
    var done = function (msg) {
      if (!btn) return;
      btn.disabled = false; btn.textContent = msg || was;
      if (msg) setTimeout(function () { btn.textContent = was; }, 2600);
    };
    ensureDocx(function (ok) {
      // ⚠ A failure has to SAY so. A button that silently does nothing is the
      // #1166 shape — indistinguishable from one that was never wired.
      if (!ok) { done("Could not load the document builder"); return; }
      var D = window.docx, blocks = briefingBlocks(root);
      if (!blocks.length) { done("Nothing to put in a briefing yet"); return; }

      var name = scopeLabel() || "CPL";
      var title = state.scope === "statewide" ? "Statewide CPL briefing" : name + " — CPL briefing";
      var today = new Date().toISOString().slice(0, 10);
      var kids = [];
      // House style, matching college_report_generator.js: CO navy title, the
      // gold rule, Calibri throughout. One look for anything that leaves here.
      kids.push(new D.Paragraph({
        children: [new D.TextRun({ text: title, bold: true, size: 36, color: "0A2240", font: "Calibri" })],
        spacing: { after: 100 }
      }));
      kids.push(new D.Paragraph({
        children: [new D.TextRun({
          text: "Mapping Articulated Pathways (MAP) platform  |  Generated: " + today
              + "  |  Figures as shown on the My College tab",
          size: 20, color: "666666", font: "Calibri", italics: true
        })],
        spacing: { after: 200 }
      }));
      // ⭐ The suppression note travels WITH the document. On screen the reader
      // has the surrounding page to explain a dash; in a file that reaches a
      // college by email, this line is the only thing standing between "withheld"
      // and someone reading it as zero.
      kids.push(new D.Paragraph({
        children: [new D.TextRun({
          text: "“Withheld” means fewer than 10 CPL students — not zero activity. "
              + "A dash means the college is not in the credit summary at all, which is an absent "
              + "measurement rather than a measured zero. Group totals cover only the colleges "
              + "listed with figures.",
          size: 18, color: "666666", font: "Calibri", italics: true
        })],
        spacing: { after: 200 }
      }));
      kids.push(new D.Paragraph({
        children: [],
        border: { bottom: { style: D.BorderStyle.SINGLE, size: 6, color: "C9A84C" } },
        spacing: { after: 200 }
      }));

      blocks.forEach(function (b) {
        if (b.kind === "table") {
          kids.push(new D.Table({
            width: { size: 100, type: D.WidthType.PERCENTAGE },
            rows: b.rows.map(function (r, i) {
              return new D.TableRow({
                children: r.map(function (cell) {
                  return new D.TableCell({
                    children: [new D.Paragraph({ children: [new D.TextRun({
                      text: cell, bold: i === 0, size: 18, font: "Calibri"
                    })] })]
                  });
                })
              });
            })
          }));
          kids.push(new D.Paragraph({ children: [], spacing: { after: 160 } }));
          return;
        }
        var spec = {
          h2: { size: 26, color: "0A2240", bold: true, before: 300, after: 100 },
          h3: { size: 22, color: "163A5F", bold: true, before: 200, after: 80 },
          lead: { size: 22, color: "0A2240", bold: true, before: 0, after: 120 },
          li: { size: 22, color: null, bold: false, before: 0, after: 80 },
          p: { size: 22, color: null, bold: false, before: 0, after: 120 }
        }[b.kind] || { size: 22, after: 120 };
        var run = { text: b.text, size: spec.size, font: "Calibri" };
        if (spec.bold) run.bold = true;
        if (spec.color) run.color = spec.color;
        var para = { children: [new D.TextRun(run)], spacing: { before: spec.before || 0, after: spec.after } };
        if (b.kind === "li") para.bullet = { level: 0 };
        kids.push(new D.Paragraph(para));
      });

      var doc = new D.Document({
        sections: [{ properties: { page: { margin: { top: 1000, right: 1000, bottom: 1000, left: 1000 } } },
                     children: kids }]
      });
      D.Packer.toBlob(doc).then(function (blob) {
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        /* YYYYMMDD prefix per the vault's mandatory deliverable-naming rule
         * (CPLBrain CLAUDE.md) so briefings sort chronologically wherever they
         * land. NOTE: college_report_generator.js still puts its date at the
         * END — flagged for Sam rather than changed here, since renaming an
         * artifact people already file is his call, not a side effect of this. */
        a.download = today.replace(/-/g, "") + "_"
          + name.replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "") + "_CPL_Briefing.docx";
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        done("Downloaded");
      }).catch(function () { done("Could not build the document"); });
    });
  }

  function wire(root) {
    Array.prototype.forEach.call(root.querySelectorAll("[data-cbpdf]"), function (b) {
      b.onclick = function () {
        var sec = b.closest(".cb-sec-b") || b.parentNode.parentNode;
        printPanel(sec, "My CPL Funding: " + (state.college || ""));
      };
    });
    Array.prototype.forEach.call(root.querySelectorAll("[data-scope]"), function (b) {
      b.onclick = function () { setScope(b.getAttribute("data-scope"), root); };
    });
    Array.prototype.forEach.call(root.querySelectorAll("[data-scope-clear]"), function (b) {
      b.onclick = function () { setScope(null, root); };
    });
    // The shortcut past the question, for whoever was here yesterday.
    Array.prototype.forEach.call(root.querySelectorAll("[data-scope-resume]"), function (b) {
      b.onclick = function () { resumeRemembered(root); };
    });
    // Back to step 2, keeping the scope. Clears the entity AND its detail — a
    // stale detail left behind would render the previous college's figures under
    // the next one's name for as long as the fetch takes.
    Array.prototype.forEach.call(root.querySelectorAll("[data-entity-clear]"), function (b) {
      b.onclick = function () {
        state.college = null; state.district = state.scope === "district" ? "" : state.district;
        state.detail = null; state.detailFor = null; state.detailError = null;
        rememberScope(); recompute(); render(root);
      };
    });
    Array.prototype.forEach.call(root.querySelectorAll("[data-district]"), function (b) {
      b.onclick = function () {
        state.district = b.getAttribute("data-district") || "";
        rememberScope(); recompute(); render(root);
      };
    });
    Array.prototype.forEach.call(root.querySelectorAll("[data-all]"), function (b) {
      b.onclick = function () { setAllSections(b.getAttribute("data-all") === "open", root); };
    });
    var rep = root.querySelector("#cb-report");
    if (rep) rep.onclick = function () { buildBriefingReport(root); };
    var wbk = root.querySelector("#cb-workbook");
    if (wbk) wbk.onclick = function () { buildOpportunityExtract(wbk); };
    var pth = root.querySelector("#cb-pathways");
    if (pth) pth.onclick = function () { openPathways(); };
    // The roster's spelling, which the funding module keys on (MAP says
    // "Laney College"; the roster, "Laney").
    wireHowTo(root, state.college ? rosterKey(state.college) : null, "mycollege");

    var c = root.querySelector("#cb-college"), d = root.querySelector("#cb-district");
    if (c) c.onchange = function () { selectCollege(c.value, root); };
    if (d) d.onchange = function () {
      state.district = d.value || "";
      // Clear a selection the new filter no longer contains, rather than
      // leaving a college on screen that the picker above it does not list.
      if (state.college && state.district) {
        var idx = districtIndex((state.data && state.data.colleges) || []);
        var inDistrict = idx && idx[state.district] && idx[state.district].indexOf(state.college) >= 0;
        if (!inDistrict) { state.college = null; state.detail = null; state.detailFor = null; }
      }
      recompute(); render(root);
    };
    // The consortium narrowing, same contract as the district one above: a
    // selection the new filter no longer contains is cleared rather than left
    // on screen under a picker that does not list it.
    var sw = root.querySelector("#cb-swp");
    if (sw) sw.onchange = function () {
      state.swpRegion = sw.value || "";
      if (state.college && state.swpRegion
          && swpColleges(state.swpRegion).indexOf(state.college) < 0) {
        state.college = null; state.detail = null; state.detailFor = null;
      }
      rememberScope(); recompute(); render(root);
    };
    // The region buttons on the `swp` scope's own second question.
    Array.prototype.forEach.call(root.querySelectorAll("[data-swp]"), function (b) {
      b.onclick = function () {
        state.swpRegion = b.getAttribute("data-swp") || "";
        rememberScope(); recompute(); render(root);
      };
    });
    // Remember which sections the reader opened. render() rewrites innerHTML,
    // so without this a change of role or district would slam every drawer
    // shut under someone mid-read.
    Array.prototype.forEach.call(root.querySelectorAll("details.cb-sec"), function (d) {
      d.addEventListener("toggle", function () {
        var id = d.getAttribute("data-sec");
        if (id) state.open[id] = d.open;
        // The register is the one section whose data is not already in hand.
        // Pulled on open rather than on tab load: most visits never reach it.
        if (id === "opps" && d.open) loadOpps(root);
      });
    });
    // A section restored already-open from the previous render never fires a
    // toggle, so the load has to be re-checked here or the drawer sits on its
    // placeholder forever.
    if (state.open.opps && state.college) loadOpps(root);
    wireOpps(root);
    Array.prototype.forEach.call(root.querySelectorAll(".cb-pick"), function (b) {
      b.onclick = function () { selectCollege(b.getAttribute("data-college"), root); };
    });
    // A figure opens the section that breaks it out.
    Array.prototype.forEach.call(root.querySelectorAll("[data-goto]"), function (b) {
      b.onclick = function () {
        var d = root.querySelector('details[data-sec="' + b.getAttribute("data-goto") + '"]');
        if (!d) return;
        d.open = true;
        if (typeof d.scrollIntoView === "function") d.scrollIntoView({ block: "start" });
        d.querySelector("summary").focus({ preventScroll: true });
      };
    });
    // A roll-up total lists the colleges behind it; pressed again, it lets go.
    var totals = root.querySelectorAll(".cb-roll > button");
    Array.prototype.forEach.call(totals, function (b) {
      b.onclick = function () {
        var on = b.getAttribute("aria-pressed") !== "true", k = b.getAttribute("data-k");
        Array.prototype.forEach.call(totals, function (x) { x.setAttribute("aria-pressed", String(on && x === b)); });
        Array.prototype.forEach.call(root.querySelectorAll(".cb-roll ~ .cb-dist tbody tr"), function (tr) {
          tr.hidden = on && tr.getAttribute("data-k").indexOf(k) < 0;
        });
      };
    });
    // The suggested questions are the assistant's own chips now, so this wires
    // only the FALLBACK cluster fallbackAsks() renders when cpl_chat.js did not
    // mount. Nothing matches on the normal path — kept because the fallback is
    // the one path where the questions still belong to this file.
    Array.prototype.forEach.call(root.querySelectorAll(".cb-ask"), function (b) {
      b.onclick = function () { askSierra(b.getAttribute("data-q")); };
    });
  }

  /* ── Lazy loads: the funding roster, then the funding model ───────────── */
  function loadScript(src, globalName, cb) {
    if (window[globalName]) { cb(); return; }
    if (window.CPL_TABS && typeof window.CPL_TABS.loadScript === "function") {
      window.CPL_TABS.loadScript(src, globalName, cb);
      return;
    }
    var s = document.createElement("script");
    s.src = src; s.onload = cb; s.onerror = cb;
    document.head.appendChild(s);
  }

  /* Stage 1 — the roster alone, for the district picker. */
  function loadRoster(root) {
    if (state.roster !== "idle") return;
    state.roster = "loading";
    loadScript("cpl_funding_data.js", "CPL_FUNDING", function () {
      state.roster = window.CPL_FUNDING ? "ready" : "error";
      // A district the address names waits on this roster (applyArrival draws the tab's own root).
      if (!(applyArrival() && root === ownRoot()) && root) render(root);
    });
  }

  /* The Strong Workforce consortium roster. 3.6KB, so it loads with the tab
   * rather than on demand: the scope question offers it in the first screen,
   * and a button that appears a beat late reads as broken. */
  function loadSwp(root) {
    if (state.swp !== "idle") return;
    state.swp = "loading";
    loadScript("swp_region_data.js", "CPL_SWP_REGIONS", function () {
      var D = window.CPL_SWP_REGIONS;
      state.swpData = (D && D.regions) ? D : null;
      state.swp = state.swpData ? "ready" : "error";
      if (!(applyArrival() && root === ownRoot()) && root) render(root);
    });
  }

  /* PURE. The consortium's colleges, or [] when the roster has not arrived.
   * ⚠ NEVER falls back to another region scheme: a near-miss roster is worse
   * than an empty one, because 23 names look exactly as complete as 28. */
  function swpColleges(code) {
    var R = state.swpData && state.swpData.regions;
    return (R && R[code] && R[code].colleges) || [];
  }

  function swpName(code) {
    var R = state.swpData && state.swpData.regions;
    return (R && R[code] && R[code].name) || code || "";
  }

  /* The daily tier classification, from the same committed live_metrics.json
   * the dashboard KPIs are built from. Same-origin static file, 55KB, no auth.
   * A failed read leaves state.live null and the tier block simply does not
   * render — never a "0 of 5", which would read as a finding about the
   * college. */
  var livePending = null;
  function liveRead() {
    return livePending || (livePending = fetch("live_metrics.json").then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (j) { if (!j) livePending = null; return j; }));
  }
  function loadLive(root) {
    if (state.liveState !== "idle") return;
    state.liveState = "loading";
    liveRead().then(function (j) {
      state.live = j || null;
      state.liveState = j ? "ready" : "error";
      if (root) render(root);
    });
  }

  /* Stage 2 — the model, for the money. We call the module's own boot() via
   * ensureLoaded() rather than re-implementing its load sequence, so this page
   * reads the SAME figures the Implementation Funding tab shows — including the
   * Budget ledger appropriations, which override the baked pool values. The
   * ledger/perf/ESS sidecars land asynchronously, so we subscribe to the
   * module's change notification and re-render when they do; without that the
   * ESS outcomes would sit on "Pending" forever. */
  /* THE MODEL MOVED (a curated edit saved, a scenario published or switched,
   * a Refresh press; Sam, 2026-09-30: "make sure the My College, My CPL
   * Funding block is updated upon funding refresh"). The funding box reads the
   * module fresh on every paint, but the strategies nested under it come from
   * this page's own copy of the config, read once at load, and from the
   * scenario chosen then. After a publish the box showed Scenario 2's funding
   * and dropped every strategy, because Scenario 1's list no longer lined up.
   * So adopt the module's copy and rebuild. Only once the module has read the
   * shared config: before that it holds a default one, and adopting it would
   * drop every strategy on the page. */
  function adoptModelConfig() {
    var M = fundingModule();
    var s = (M && typeof M._scenario === "function") ? M._scenario() : null;
    if (!s || !s.loaded || !s.config || !state.data || !state.data.raw) return;
    state.data.raw.config = s.config;
    recompute();
  }
  /* What this page shows, for the funding tab's Refresh splash. */
  function describeFunding() {
    // My CPL Funding moved to the funding page (2026-10-21); what this page still draws from the
    // model is the steps the CPL Initiative suggests, in Start here and Advice.
    var surface = "My College: suggested steps";
    if (state.funding !== "ready" || !state.college) {
      return { surface: surface, detail: "no college open in this window; it reads the model when one is chosen" };
    }
    var M = fundingModule();
    var s = (M && typeof M._scenario === "function") ? M._scenario() : null;
    return { surface: surface, detail: "redrawn for " + state.college + (s && s.name ? " (" + s.name + ")" : "") };
  }

  /* A PDF of a My CPL Funding view (Sam, 2026-09-30: "add a pdf button on all
   * the My CPL Funding views"). One printer for every view: My College's block,
   * and the funding tab's and the explainer's one-institution view. It opens a
   * print window carrying this page's own stylesheets under the light theme
   * (a PDF reads on paper whatever theme the reader browses in), puts the view
   * in it with every fold open and every control removed, and opens the
   * browser's print dialog, where the reader chooses Save as PDF. Returns
   * false when the browser blocks the window. */
  function printPanel(el, title) {
    if (!el) return false;
    var w = window.open("", "_blank");
    if (!w) return false;
    var head = "";
    Array.prototype.forEach.call(document.querySelectorAll('link[rel="stylesheet"], style'), function (n) {
      head += n.tagName === "LINK" ? '<link rel="stylesheet" href="' + esc(n.href) + '">' : n.outerHTML;
    });
    var body = el.cloneNode(true);
    Array.prototype.forEach.call(body.querySelectorAll("details"), function (d) { d.setAttribute("open", ""); });
    Array.prototype.forEach.call(body.querySelectorAll("button, select, input, textarea, [data-noprint]"), function (n) {
      if (n.parentNode) n.parentNode.removeChild(n);
    });
    // The reader's own calendar day: an evening print in Pacific time is
    // already tomorrow in UTC.
    var now = new Date(), two = function (n) { return (n < 10 ? "0" : "") + n; };
    var asOf = now.getFullYear() + "-" + two(now.getMonth() + 1) + "-" + two(now.getDate());
    var html = '<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8">' +
      '<base href="' + esc(document.baseURI) + '"><title>' + esc(title) + "</title>" + head +
      "<style>@page{margin:14mm}html,body{background:var(--white,#FFFFFF)}body{margin:0;padding:0 2mm}" +
      ".cb-print-h{margin:0 0 4px;font-size:1.3rem}.cb-print-m{margin:0 0 14px;font-size:.85rem;color:var(--text-body,#3A3A36)}</style>" +
      '</head><body><div id="college-briefing-root" class="cb-print">' +
      '<h1 class="cb-print-h">' + esc(title) + "</h1>" +
      // Sam's line (mockup card 15, 2026-10-01): no scenario name, the date in
      // the CO style guide's form.
      '<p class="cb-print-m">CPL potential and current outcomes-based funding as of ' + esc(apDate(asOf)) + ".</p>" +
      body.innerHTML + "</div></body></html>";
    w.document.open();
    w.document.write(html);
    w.document.close();
    if (typeof w.focus === "function") w.focus();
    setTimeout(function () { try { w.print(); } catch (e) { /* the reader closed it */ } }, 500);
    return true;
  }

  /* The block alone, for a page that is not My College: the funding explainer
   * and the Implementation Funding tab's Public view, which offer it beside the
   * institution table (Sam, 2026-09-30). `key` is the funding roster's own
   * name for the institution (the table's). The seed-funding outcomes read
   * without the college's credential detail, which only My College loads, so
   * the one line that needs it (statewide recommendations articulated) is left
   * out rather than shown as zero. Returns false when the model is absent. */
  function fundingPanel(el, key) {
    if (!el) return false;
    ensureCss();
    var M = fundingModule();
    if (!M) { el.innerHTML = '<div class="cb-note">CPL funding has not loaded yet.</div>'; return false; }
    var f = key ? fundingFor(key) : null;
    var s = typeof M._scenario === "function" ? M._scenario() : null;
    var cfg = (s && s.config) || {};
    var b = buildBriefing({ config: cfg, college: null }, { scenario: (s && s.name) || briefingScenario(cfg), year: YEAR });
    var implProg = null;
    b.programs.forEach(function (p) { if (p.id === IMPL_PROJECT) implProg = p; });
    var stratsInline = implProg && f && prioritiesAlign(f.prios, implProg);
    el.innerHTML = '<div class="cb-panel">' + fundingBlockHtml({ funding: "ready", college: key, f: f, detail: null,
      b: b, implProg: implProg, stratsInline: stratsInline, standalone: true }) + "</div>";
    wireHowTo(el, key, "funding");
    return true;
  }
  /* How to meet it, wired by property: a redraw rebuilds the buttons, and the
   * funding module owns the dialog and its text. */
  function wireHowTo(scope, college, surface) {
    var T = window.CPL_FUNDING_TAB;
    if (!T || typeof T.howToOpen !== "function") return;
    Array.prototype.forEach.call(scope.querySelectorAll("[data-howto]"), function (b) {
      b.onclick = function () { T.howToOpen(b.getAttribute("data-howto"), college, { surface: surface, opener: b }); };
    });
  }

  /* A list the reader is using: the focused element is a <select> in this tab.
   * A redraw would replace it, and a replaced list closes in the reader's hand. */
  function selectInUse(root) {
    var ae = root && root.ownerDocument ? root.ownerDocument.activeElement : null;
    return !!(ae && ae.tagName === "SELECT" && root.contains(ae));
  }
  /* The model update's redraw, held until that list loses focus. A choice made
   * on the list redraws the tab by itself and reads the model as it stands, so
   * a list no longer on the page has nothing left to redraw. */
  function holdRedrawForSelect(root) {
    var sel = root.ownerDocument.activeElement;
    if (!sel || sel._cbRedrawHeld) return;
    sel._cbRedrawHeld = true;
    sel.addEventListener("blur", function () {
      sel._cbRedrawHeld = false;
      if (!sel.isConnected || !root.contains(sel)) return;
      if (state.funding === "ready" && scopeReady()) render(root);
    }, { once: true });
  }

  function loadFunding(root) {
    if (state.funding !== "idle") return;
    state.funding = "loading";
    loadScript("cpl_funding.js", "CPL_FUNDING_TAB", function () {
      var M = fundingModule();
      if (!M) { state.funding = "error"; if (root) render(root); return; }
      if (typeof M.onModelChange === "function") {
        M.onModelChange(function () {
          if (state.funding !== "ready" || !root) return;
          adoptModelConfig();
          // ⚠ THE COLLEGE LIST STAYS PUT (Sam, 2026-10-15, call 7: the black
          // box). render() rewrites the whole tab, so a redraw on every model
          // update replaced #cb-college about seven times in the eight seconds
          // after Choose another college, and a list the reader had open
          // vanished under the pointer. The pickers carry nothing the model
          // decides, so a model update redraws only a page that shows the
          // model (scopeReady), and never under a list the reader is using:
          // that redraw waits for the list to lose focus.
          if (!scopeReady()) return;
          if (selectInUse(root)) { holdRedrawForSelect(root); return; }
          render(root);
        }, describeFunding);
      }
      try { M.ensureLoaded(); } catch (e) { /* the model renders its own empty state */ }
      state.funding = "ready";
      if (root) render(root);
    });
  }

  /* PURE. `SD/I` -> `sdi`. kb/_emit_regional_opps_data.py `region_slug()` is
   * the same rule and names the files; the two must change together. */
  function regionSlug(code) {
    return String(code || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  /* PURE. The Strong Workforce region a college belongs to, by exact name —
   * the roster and the picker both carry map_colleges.name. "" when the roster
   * has arrived and the college is in no region; null while it has not. */
  function regionOfCollege(swpData, college) {
    var R = swpData && swpData.regions;
    if (!R) return null;
    for (var code in R) {
      if (Object.prototype.hasOwnProperty.call(R, code)
          && (R[code].colleges || []).indexOf(college) >= 0) return code;
    }
    return "";
  }

  /* The occupation opportunity register. Pulled on first OPEN of its section
   * rather than on college selection, and only the picked college's REGION:
   * one file carries every college in that region, so the next college in the
   * same room costs nothing, and a visitor who never opens the section never
   * pays for it.
   *
   * ⚠ ONE FILE PER REGION (2026-09-30). The register began as the Bay's 28 in
   * one file, and every college outside the Bay read "not in this set" — San
   * Diego City College is how Sam found it. Idempotent per region: render()
   * calls this after every paint, so it returns early once the region's file
   * is loaded or in flight, and re-runs when the reader picks a college in
   * another region or the consortium roster arrives. */
  function loadOpps(root) {
    if (!state.college) return;
    if (state.swp !== "ready") {
      // The region comes from the consortium roster, which loads with the tab;
      // its own callback re-renders, and this runs again from there.
      var waiting = state.swp === "error" ? "error" : "loading";
      if (state.oppsState !== waiting) {
        state.opps = null; state.oppsRegion = null; state.oppsState = waiting;
        if (root) render(root);
      }
      return;
    }
    var code = regionOfCollege(state.swpData, state.college) || "";
    if (state.oppsRegion === code && state.oppsState !== "idle") return;
    state.oppsRegion = code;
    state.opps = null;
    if (!code) {
      state.oppsState = "noregion";
      if (root) render(root);
      return;
    }
    var slug = regionSlug(code), g = "CPL_REGIONAL_OPPS_" + slug.toUpperCase();
    state.oppsState = "loading";
    if (root) render(root);
    // ⚠ A ROOT-LEVEL FILE: the deploy's version manifest covers the root only
    // (scripts/stamp_asset_versions.py), and loadScript appends its stamp.
    loadScript("regional_cpl_opportunity_" + slug + ".js", g, function () {
      // The reader may have moved to another region while this was in flight.
      if (state.oppsRegion !== code) return;
      var D = window[g];
      state.opps = (D && D.colleges) ? D : null;
      state.oppsState = state.opps ? "ready" : "error";
      if (root) render(root);
    });
  }

  /* ── Sierra AI, embedded ──────────────────────────────────────────────────
   * Sam, 2026-08-11: "embed the functionality right on the page… so they can
   * type their question there and not leave the tab." This mounts the SAME
   * assistant cpl_chat.js owns — a box of its own, with this tab's scope,
   * surface and questions — so the audience rules, feedback path and
   * conversation history stay in one file and cannot drift.
   *
   * Without a box here, askSierra() opens Sierra AI over the tab instead
   * (CPL_CHAT.open); the CPL Assistant tab it used to send the reader to
   * retired 2026-10-16 (S398). */
  var SIERRA_Q_KEY = "cplSierraTestQ.v1";
  function chatModule() {
    var C = window.CPL_CHAT;
    return (C && typeof C.mountInto === "function") ? C : null;
  }
  function mountAssistant(root) {
    var C = chatModule(), host = root && root.querySelector("#cb-assistant-mount");
    if (!C || !host) return false;
    // "my-college" is this tab's SURFACE — see cpl_chat.js hostSurface. It is not
    // the scope (that is setAssistantScope, and it changes as the reader picks a
    // college); the surface is constant for this pane.
    try { C.mountInto(host, "my-college"); return true; } catch (e) { return false; }
  }

  /* PURE-ish. This college's five headline figures, from the same two inputs
   * render() uses. Derived here rather than threaded through finish() as a
   * parameter: three of finish()'s four exit paths pass null for it, so a
   * threaded value would silently drop the "units already waiting" question on
   * every path but one. */
  function standingFor(college) {
    var summary = state.data && state.data.summaryByName && state.data.summaryByName[college];
    return standing(summary, state.detail);
  }

  /* The pre-2026-08-21 question cluster, rendered ONLY when cpl_chat.js is not
   * there to hold it. Same markup, same wiring, same askSierra() route — it is
   * the fallback, not a second cluster: nothing calls this while the widget is
   * mounted, so the two can never appear together. */
  function fallbackAsks(root) {
    var mount = root && root.querySelector("#cb-assistant-mount");
    if (!mount || !mount.parentNode) return false;
    // Never beside the widget's own row. Structural, so "the two can never
    // appear together" is enforced rather than reasoned about.
    if (root.querySelector(".cplchat-suggest") || root.querySelector(".cb-asks")) return false;
    /* ⚠ THE SAME scopeQuestions() THE WIDGET GETS — this used to require
     * state.college and re-derive the college list itself, so a district reader
     * whose chat module failed to load saw NO questions at all while a college
     * reader saw four. Two callers deriving one list is how they drift. */
    var qs = scopeQuestions();
    if (!qs.length) return false;
    var box = document.createElement("div");
    box.innerHTML = '<div class="cb-asks-lab">Try one of these</div><div class="cb-asks">'
      + qs.map(function (q) {
          return '<button type="button" class="cb-ask" data-q="' + esc(q) + '">' + esc(q) + "</button>";
        }).join("")
      + "</div>";
    while (box.firstChild) mount.parentNode.insertBefore(box.firstChild, mount);
    return true;
  }

  /* Hand THIS scope's own questions to the assistant, so there is ONE cluster
   * of them and it sits below the role chips (Sam, 2026-08-21). Derived, not a
   * fixed list, so they stay right as a college's position changes.
   *
   * ⚠ A GROUP SCOPE GETS GROUP QUESTIONS — IT MUST NOT PASS null. That is what
   * #1274 did, and null returns the widget to its generic starters, one of
   * which names Riverside City College: correct on the public page and on the
   * CPL Assistant tab, wrong under "Welcome, Los Angeles Community College
   * District" (Sam, 2026-08-21). The list still CHANGES on every scope change,
   * which is the part that mattered — leaving the previous college's questions
   * up would offer advice about a college the reader has navigated away from.
   *
   * Fails soft in both directions: an unmounted or older chat module simply
   * shows its own starters, which is a working assistant with less-tailored
   * suggestions — never a blank box. */
  function setAssistantQuestions() {
    var C = chatModule();
    if (!C || typeof C.setSuggestions !== "function") return false;
    try { return C.setSuggestions(scopeQuestions()); } catch (e) { return false; }
  }

  /* Tell the assistant WHOSE PAGE THIS IS. The questions above say what is worth
   * asking; this says who is being asked about, and they are not the same thing
   * — a reader types their own question far more often than they click a chip,
   * and a typed question carries no scope at all.
   *
   * ⚠ THIS IS WHAT MAKES THE ANSWER MATCH THE HEADING. Sam, 2026-08-22, with
   * LACCD selected: "she configured her response based on RCCD." Nothing had
   * ever told the assistant which institution was selected — not the payload,
   * not the prompt — so the live `sierra_guidance` directive "confine your
   * answers to the selected institution" was an instruction to guess, and the
   * stale thread from a previous scope was the only institution in evidence.
   * cpl_chat.js's setScope() drops that thread on a real change of subject; the
   * label it takes is what the function anchors the answer to.
   *
   * ⚠ THE FULL NAME, NOT THE DISPLAY ABBREVIATION. The picker renders "Los
   * Angeles CCD" and the roster's key is "Los Angeles Community College
   * District"; the function resolves a district by that stem through the same
   * path a typed question uses, so handing over the short form would put a
   * second, weaker matcher in the loop. state.district is already the full name.
   *
   * Fails soft: an older chat module without setScope simply behaves as it does
   * today. Never gates the mount — a scope that cannot be handed over is a
   * less-tailored assistant, not a missing one. */
  function setAssistantScope() {
    var C = chatModule();
    if (!C || typeof C.setScope !== "function") return false;
    try { return C.setScope(scopeReady() ? state.scope : null, scopeLabel()); }
    catch (e) { return false; }
  }
  /* One click, not two. The suggested questions sit above an assistant that is
   * already mounted on this tab, so clicking one fills the box AND sends —
   * matching the assistant's own starter chips. Sam, 2026-08-11: "so they
   * don't have to take 2 steps and get lost."
   *
   * ask() is preferred; prefill() is the fallback for an older chat module and
   * deliberately does NOT send (a reviewer edits a logged question first). If
   * neither has a box to fill, Sierra AI opens over this tab and asks
   * (CPL_CHAT.open). Without even that, the question is stashed under the
   * hand-off key and the #chatbot link carries it to her. */
  function askSierra(question) {
    /* ⚠ SIERRA MAY BE COLLAPSED. Since 2026-08-17 she is a <details>, and
     * Collapse all closes her along with everything else. Prefilling a widget
     * inside a closed section types into a box nobody can see — the exact
     * silent failure #1166 fixed for the Sierra Training hand-off, which
     * targets this very widget. Open the section before handing anything to it.
     * State first, then the live DOM, because a re-render reads the state and
     * anything already on screen does not wait for one. */
    state.open.sierra = true;
    try {
      var d = lastRoot && lastRoot.querySelector('details[data-sec="sierra"]');
      if (d && !d.open) d.open = true;
    } catch (e) { /* not mounted — the state flag still lands */ }
    var C = chatModule();
    if (C && typeof C.ask === "function" && C.ask(question)) return;          // fills + sends
    if (C && typeof C.prefill === "function" && C.prefill(question)) return;  // stays on the tab
    var S = window.CPL_CHAT;                                                    // over the tab, and asks
    if (S && typeof S.open === "function" && S.open({ question: String(question || "").slice(0, 1000), send: true })) return;
    try { sessionStorage.setItem(SIERRA_Q_KEY, String(question || "").slice(0, 1000)); }
    catch (e) { /* storage unavailable — the chat still opens, just unprefilled */ }
    location.hash = "#chatbot";   // the retired tab's address opens Sierra AI and fills her box
  }

  /* PURE. The questions worth asking about THIS college — computed from its own
   * figures, not a fixed list (Sam, 2026-08-11: "questions that would lead them
   * to opportunities at their own college"). Because they are derived, they
   * stay right as a college's position changes and nobody maintains a list.
   * The first is constant and is the one Sam asked for: how are we doing, and
   * what should we do about it. */
  function sierraQuestions(college, detail, standing) {
    if (!college) return [];
    var qs = ["How is " + college + " doing on CPL, and what quick steps do you recommend?"];
    var waiting = standing && standing.articulatedWaiting;
    if (waiting > 0) {
      qs.push("What is the fastest way to award the " + fmt(waiting) + " units already waiting at " + college + "?");
    } else if (standing && standing.eligible > 0) {
      qs.push("Nothing is set up and waiting at " + college + " — where should we look for credit to award?");
    }
    // The single best adoption opportunity, by peers already doing it. Names a
    // COUNT of peer colleges, never the colleges — this page never turns into
    // a comparison of one college against another.
    var best = null;
    if (detail && detail.potential) {
      detail.potential.forEach(function (c) {
        var n = (c.adopter_colleges || []).length;
        if (!best || n > best.peers) best = { title: c.unified_title, peers: n };
      });
    }
    if (best && best.title) {
      qs.push("Should " + college + " add " + best.title + "? " + best.peers + " other colleges already give credit for it.");
    }
    qs.push("Who does a student at " + college + " contact to ask for a credit review?");
    return qs;
  }

  /* PURE. The questions for a scope that is NOT one college — a district, or
   * statewide.
   *
   * ⭐ WHY THIS EXISTS AT ALL (Sam, 2026-08-21, on a screenshot of the LACCD
   * page): "The pre-seeded questions are not adjusted to the selected org. I
   * know this may be due to our joint use of Sierra public use and Sierra My
   * College use." He was exactly right about the cause. #1274 gave a group
   * scope `null`, which returns the widget to its GENERIC starters — and those
   * are the PUBLIC surface's list, one of which names Riverside City College.
   * Fine on the CPL Assistant tab; nonsense under a heading that reads "Welcome,
   * Los Angeles Community College District".
   *
   * The fix is structural, not a better fallback: a host that knows whose page
   * this is ALWAYS owns the questions, in every scope. setAssistantQuestions()
   * no longer passes null, so the generic list is unreachable from this tab and
   * can go on being concrete for the audience it was written for.
   *
   * ⚠ SIERRA HAS NO DISTRICT DIMENSION, so no question here may DEPEND on one.
   * Verified two ways, 2026-08-21: zero columns in the whole public schema are
   * named district (`information_schema.columns … ilike '%district%'` → 0 rows),
   * and districtIndex() above builds the grouping client-side from
   * window.CPL_FUNDING.colleges — the funding roster. The district exists in
   * this browser and nowhere she can read. So "which of my colleges has the
   * most units waiting?" is a question this page can answer and she cannot, and
   * offering it would manufacture the confident-wrong answer this project keeps
   * finding. The district is therefore named only in an ADVISORY question,
   * where a name cannot become a false figure.
   *
   * ⚠ AND NO MEMBER COLLEGE IS SINGLED OUT. The obvious "lead with the college
   * with the most units waiting" orders a reader's own peers by a figure —
   * rollup() right above deliberately sorts alphabetically for that reason, and
   * Sam's standing rule is that colleges are never ranked. The roll-up table
   * already lists every member with its figures and says "Pick any college for
   * its full briefing"; that is the route to a college-shaped question, not a
   * chip that picks one for them.
   *
   * What is left is genuinely answerable: one advisory question naming the org,
   * and the credential + statewide routes, which are live (CRED·VOLUME,
   * CRED·STD) and have no college or district in them. */
  function groupQuestions(scope, label) {
    var qs = [];
    if (scope === "district" && label) {
      qs.push("What should " + label + " do to help its colleges award more CPL?");
    } else if (scope === "statewide") {
      qs.push("How many students has CPL served statewide?");
    }
    qs.push("Which credentials do the most colleges give credit for?");
    qs.push("Which colleges give credit for a real estate license?");
    qs.push("What is Credit for Prior Learning?");
    return qs;
  }

  /* The questions for whatever scope is in force — the ONE place that decides,
   * so the widget cluster and the no-widget fallback can never offer different
   * lists. Returns [] only when no scope is settled, which is a screen with no
   * assistant on it. */
  function scopeQuestions() {
    if (state.college) return sierraQuestions(state.college, state.detail, standingFor(state.college));
    if (!scopeReady()) return [];
    return groupQuestions(state.scope, scopeLabel());
  }

  /* ── The Reporting box's college half (S308, 2026-09-30) ────────────────
   * Sam, open-asks sheet 7 card 1: a person MAP lists as a college's CPL
   * coordinator or primary CPL contact signs in with the email link and reads
   * that college's expenditure reports here, read only, for every college MAP
   * lists the address under. cpl_funding_my_reports() decides who sees what,
   * from the verified session (funding/supabase_cpl_funding_reports.sql); this
   * page only asks, so a reader who edits it gains nothing. The team phrase is
   * not a person, so it does not count here. The categories and the "newest
   * report for a year counts" rule come from cpl_funding.js, the same code the
   * reviewer's box uses. */
  var MY_REPORTS_RPC = REST + "/rpc/cpl_funding_my_reports";
  function personSession() {
    var s = getSession();
    return s && s.access_token ? s : null;
  }
  function loadMyReports(root, done) {
    var s = personSession();
    if (!s) { state.myReports = "signedout"; state.myRows = null; state.myToken = null; state.myEmail = null; return; }
    if (state.myToken === s.access_token && state.myReports !== "error" && state.myReports !== "signedout") return;
    state.myReports = "loading"; state.myToken = s.access_token; state.myEmail = s.email || null;
    return fetch(MY_REPORTS_RPC, { method: "POST", body: "{}", headers: apiHeaders(s.access_token, {
      "Content-Type": "application/json"
    }) })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (rows) { state.myRows = Array.isArray(rows) ? rows : []; state.myReports = "ready"; })
      .catch(function () { state.myRows = null; state.myReports = "error"; })
      .then(function () { if (done) done(); else if (root) render(root); });
  }
  function reportsTableHtml(name, marked, R) {
    var latest = marked.filter(function (x) { return x.latest; })
      .sort(function (a, b) { return a.row.fiscal_year < b.row.fiscal_year ? -1 : 1; });
    var counting = latest.filter(function (x) { return x.counts; });
    var toDate = counting.reduce(function (t, x) { return t + R.total(x.row); }, 0);
    var cols = '<col style="width:' + (latest.length > 2 ? 34 : 44) + '%">' + latest.map(function () { return "<col>"; }).join("");
    var head = '<tr><th scope="col">Category</th>' + latest.map(function (x) {
      return '<th scope="col">' + esc(x.row.fiscal_year) + "</th>";
    }).join("") + "</tr>";
    var body = R.cats.map(function (c) {
      return '<tr><th scope="row">' + esc(c.label) + "</th>" + latest.map(function (x) {
        return '<td class="n">' + (x.counts ? money(Number(x.row[c.k]) || 0) : "—") + "</td>";
      }).join("") + "</tr>";
    }).join("") + '<tr class="cb-rep-tot"><th scope="row">Total</th>' + latest.map(function (x) {
      return '<td class="n">' + (x.counts ? money(R.total(x.row)) : "Withdrawn") + "</td>";
    }).join("") + "</tr>";
    var notes = latest.map(function (x) {
      var r = x.row, on = r.reported_on || String(r.recorded_at || "").slice(0, 10);
      return x.counts
        ? esc(r.fiscal_year) + ": reported by " + esc(r.reported_by || "the college") + (on ? " on " + esc(on) : "") + "."
        : esc(r.fiscal_year) + ": withdrawn" + (on ? " on " + esc(on) : "") + ", so the year counts as unreported.";
    });
    return { summary: money(toDate) + " expended to date", body:
      '<p class="cb-note">Expended to date: <b>' + money(toDate) + "</b>, over " + counting.length + " reported fiscal year"
      + (counting.length === 1 ? "" : "s") + ". A newer report for a year replaces the earlier one.</p>"
      + '<div class="cb-rep-wrap" role="region" aria-label="' + esc("Reported expenditures, " + name) + '" tabindex="0">'
      + '<table class="cb-dist cb-rep"><colgroup>' + cols + "</colgroup><thead>" + head + "</thead><tbody>" + body
      + "</tbody></table></div>"
      + '<p class="cb-note">' + notes.join(" ") + "</p>" };
  }
  function mountReportsSignin(root, returnTab) {
    var el = root.querySelector("#cbReportsSignin");
    if (!el || !window.CPL_REVIEWER_SIGNIN || typeof window.CPL_REVIEWER_SIGNIN.mountInto !== "function") return;
    window.CPL_REVIEWER_SIGNIN.mountInto(el, { title: "Sign in to read your college's reports",
      blurb: "For the CPL contact MAP lists for your college.",
      returnTab: returnTab || "college-briefing" });
  }

  /* ── The college's expenditure reports, on Implementation Funding (Sam, 2026-10-21:
   *    "move funding to Implementation Funding") ─────────────────────────────
   * The college half of the Reporting box (S308) left My College with My CPL Funding.
   * Implementation Funding draws this panel at the top of its 2026-28 Funding view: for a
   * person MAP lists as a college's CPL coordinator or primary CPL contact, every college the
   * address is listed under, read only, through cpl_funding_my_reports() (the function decides
   * who sees what; the panel only asks). opts.invite (the reader came from My College's Open
   * your expenditure reports) shows the panel in every state, the sign-in box included, and the
   * email link returns to opts.returnTab. Without it the panel shows only reports a signed-in
   * person is listed for, so a curator who is no college's contact sees nothing new. */
  var reportNames = {};
  function reportNamesFor(ids, cb) {
    var need = ids.filter(function (id) { return !(id in reportNames); });
    if (!need.length) { cb(); return; }
    jget(REST + "/map_colleges?select=college_id,college_name&college_id=in.(" + need.join(",") + ")")
      .then(function (rows) { (rows || []).forEach(function (r) { reportNames[r.college_id] = r.college_name; }); })
      .catch(function () { /* the panel names the college by its report's own name instead */ })
      .then(cb);
  }
  function reportsPanel(el, opts) {
    if (!el) return false;
    opts = opts || {};
    ensureCss();
    var invite = !!opts.invite, title = "Your college&#39;s expenditure reports";
    var R = window.CPL_FUNDING_TAB && window.CPL_FUNDING_TAB.reports;
    function show(body) {
      el.hidden = false;
      el.innerHTML = '<div class="cb-panel cb-myreports"><h3 class="cb-h">' + title + "</h3>" + body + "</div>";
      if (opts.focus && typeof el.scrollIntoView === "function") { opts.focus = false; el.scrollIntoView({ block: "start" }); }
      return true;
    }
    function hide() { el.hidden = true; el.innerHTML = ""; return false; }
    var s = personSession();
    if (!s) {
      if (!invite) return hide();
      show('<p class="cb-note">Once a year each college reports what it has expended of its CPL implementation '
        + "funding, in eight expenditure categories, and the Chancellor&#39;s Office records the report. The people MAP "
        + "lists as a college&#39;s CPL coordinator or primary CPL contact can read that college&#39;s reports here. "
        + "Sign in with the address MAP lists for you; the email link brings you back to this page.</p>"
        + '<div class="cb-reports-signin" id="cbReportsSignin"></div>');
      mountReportsSignin(el, opts.returnTab);
      return true;
    }
    if (state.myToken !== s.access_token || state.myReports === "idle" || state.myReports === "signedout") {
      var p = loadMyReports(null, function () { if (el.isConnected !== false) reportsPanel(el, opts); });
      if (p && typeof p.then === "function") return invite ? show('<p class="cb-note">Reading your college&#39;s reports…</p>') : hide();
    }
    if (state.myReports === "loading") return invite ? show('<p class="cb-note">Reading your college&#39;s reports…</p>') : hide();
    if (state.myReports === "error" || !R) {
      return invite ? show('<p class="cb-note">The reports did not load. Reload the page to try again.</p>') : hide();
    }
    var rows = state.myRows || [], byId = {}, ids = [];
    rows.forEach(function (r) {
      if (r.college_id == null) return;
      if (!byId[r.college_id]) { byId[r.college_id] = []; ids.push(r.college_id); }
      byId[r.college_id].push(r);
    });
    var who = state.myEmail ? esc(state.myEmail) : "this address";
    if (!ids.length) {
      if (!invite) return hide();
      return show('<p class="cb-note">You are signed in as ' + who + ". MAP does not list this address as the CPL "
        + "coordinator or primary CPL contact for any college. A college updates its contacts in the MAP "
        + "platform&#39;s College Contacts, and this page reads the change after MAP&#39;s nightly sync.</p>");
    }
    var missing = ids.filter(function (id) { return !(id in reportNames); });
    if (missing.length) {
      reportNamesFor(missing, function () {
        missing.forEach(function (id) { if (!(id in reportNames)) reportNames[id] = null; });
        if (el.isConnected !== false) reportsPanel(el, opts);
      });
      return invite ? show('<p class="cb-note">Reading your college&#39;s reports…</p>') : hide();
    }
    var parts = ids.map(function (id) {
      var own = byId[id].filter(function (r) { return r.fiscal_year; });
      var name = reportNames[id] || (own[0] && own[0].college) || "College " + id;
      var body = own.length ? reportsTableHtml(name, R.mark(own), R).body
        : '<p class="cb-note">No expenditure report is recorded yet for ' + esc(name) + ". When the Chancellor&#39;s "
          + "Office records your college&#39;s report for a fiscal year, it shows here.</p>";
      return (ids.length > 1 ? '<h4 class="cb-myrep-h">' + esc(name) + "</h4>" : "") + body;
    });
    return show('<p class="cb-note">Signed in as ' + who + ", whom MAP lists as the CPL coordinator or primary CPL "
      + "contact for " + esc(ids.map(function (id) { return reportNames[id] || "College " + id; }).join(", ")) + ".</p>"
      + parts.join(""));
  }

  /* ── Load ────────────────────────────────────────────────────────────── */
  function jget(url) {
    return fetch(url, { headers: authHeaders() }).then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    }).catch(function () { return null; });
  }
  /* Every row of a read, a page at a time, so PostgREST's 1,000-row cap never
   * passes a short list off as the whole one. null when any page fails. */
  var PAGE = 1000;
  function jgetAll(url) {
    var out = [];
    function page(i) {
      var h = authHeaders();
      h["Range-Unit"] = "items";
      h.Range = (i * PAGE) + "-" + ((i + 1) * PAGE - 1);
      return fetch(url, { headers: h }).then(function (r) {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      }).then(function (rows) {
        out = out.concat(rows || []);
        return (rows || []).length < PAGE ? out : page(i + 1);
      });
    }
    return page(0).catch(function () { return null; });
  }

  function recompute() {
    if (!state.data) return;
    var raw = state.data.raw || {};
    var c = null;
    if (state.college) {
      var id = (raw.nameToId || {})[state.college];
      var s = id != null ? (raw.summaryById || {})[id] : null;
      c = {
        name: state.college,
        suppressed: !!(s && s.suppressed),
        dormant_credits: s ? s.dormant_credits : null,
        articulated_waiting: s ? s.articulated_waiting : null,
        applied_credits: s ? s.applied_credits : null,
        transcribed_credits: s ? s.transcribed_credits : null,
        contactEmail: (raw.contactByName || {})[state.college] || null,
        contactKnown: Object.prototype.hasOwnProperty.call(raw.contactByName || {}, state.college)
      };
    }
    state.data.briefing = buildBriefing({ config: raw.config, college: c }, { scenario: briefingScenario(raw.config), year: YEAR });
  }

  /* WHICH SCENARIO (Sam, 2026-09-23: a new scenario must stay "wired to
   * everything needed"). The funding box reads cpl_funding.js, which follows
   * the scenario THIS BROWSER chose, or the PUBLISHED one for a browser that
   * never chose. The strategies have to come from that same scenario, or a
   * curator working in an unpublished scenario reads one scenario's funding
   * beside another's strategies. Until the model loads, the config's own
   * published name decides; SCENARIO is the last fallback. */
  function briefingScenario(config) {
    var M = fundingModule();
    var s = (M && typeof M._scenario === "function") ? M._scenario() : null;
    if (s && s.project === IMPL_PROJECT && s.name) return s.name;
    return publishedScenarioOf(config) || SCENARIO;
  }
  /* PURE. The flagship project's published scenario, read from the config the
   * same way cpl_funding.js publishedScenario() reads it. */
  function publishedScenarioOf(config) {
    var p = config && config.projects && config.projects[IMPL_PROJECT];
    var scen = p && p.scenarios;
    if (!scen || typeof scen !== "object") return null;
    if (typeof p.published === "string" && scen[p.published]) return p.published;
    if (scen[SCENARIO]) return SCENARIO;
    var names = Object.keys(scen).sort(function (a, b) { return a.localeCompare(b, undefined, { numeric: true }); });
    return names[0] || null;
  }

  /* The colleges, each one's credit summary and its contact row: this page draws from them, and one college's facts
   * (facts, below) come from them without drawing it. One read for each reader, the public mirrors' and a signed-in
   * reader's own; another reader signing in never meets the one before's. A read that failed is asked for again. */
  var baseReads = {};
  function loadBase(SRC) {
    var who = SRC.pub ? "public" : "in " + ((getSession() || {}).email || "");
    Object.keys(baseReads).forEach(function (k) { if (k !== "public" && k !== who) delete baseReads[k]; });
    if (baseReads[who]) return baseReads[who];
    var p = baseReads[who] = Promise.all([
      // entity_kind=neq.test EXCLUDES MAP's sandbox orgs (Sam, 2026-08-13:
      // "the MAP Custom reports mistakenly let our sandbox environment orgs slip
      // into the users and contacts reports and now show up in our drop downs").
      // Seven of them: CabTest / MorTest City / Nortest City / RivTest City /
      // SantTest Ana / Testing College / NORCO College - Syllabus Manager, plus
      // CA MAP INITIATIVE COLLEGE (also tagged test).
      //
      // The flag was NOT missing — map_colleges.entity_kind already carried the
      // right value for every one of them. This consumer simply never read it,
      // which is the same shape as the contacts fossil and the statewide flag:
      // the data was right and nobody asked it. Filtering here, not upstream,
      // because MAP fixing its report would clean map_college_users and
      // map_college_contacts on the daily cron but NOT this lookup table.
      //
      // Deliberately neq.test rather than eq.college: partners (Futuro Health,
      // Launch Apprenticeship) and the two standalone continuing-ed institutions
      // are real entities and stay.
      // `variants` joined 2026-08-21 — see the contact indexing below. It is
      // EMPTY on the two partner rows by design, so a consumer must treat an
      // empty array as "no aliases", never as a failed read.
      jget(REST + "/map_colleges?select=college_id,college_name,variants&entity_kind=neq.test&order=college_name"),
      jget(REST + "/" + SRC.summary + "?select=*"),
      jget(REST + "/" + SRC.contacts + "?select=" + SRC.contactSelect)
    ]).then(function (res) {
      var colleges = res[0] || [], summary = res[1] || [], contacts = res[2] || [];
      if (!(res[0] && res[1] && res[2]) && baseReads[who] === p) delete baseReads[who];
      var nameToId = {}, names = [];
      /* variant spelling -> the canonical map_colleges name. Built from the
       * `variants` column landed 2026-08-21 (kb/college_identity/<date>/). The
       * canonical name NEVER maps through this — a variant must not be able to
       * shadow a real college's own row. */
      var variantToCanon = {};
      colleges.forEach(function (r) {
        nameToId[r.college_name] = r.college_id;
        names.push(r.college_name);
      });
      /* ⚠ A VARIANT MUST NEVER SHADOW ANOTHER COLLEGE'S CANONICAL NAME.
       * Built in a SECOND pass, after every canonical name is known — a single
       * pass cannot know whether a variant it is about to register belongs to a
       * college it has not read yet.
       *
       * The hazard is concrete: "Mission College" is a real college (id 82) and
       * is also a perfectly plausible variant of "Los Angeles Mission College".
       * Let the variant win and Mission College's own CPL coordinator is
       * silently attached to LA Mission — one college's contact answering for
       * another, which is worse than the blank this whole change exists to fix.
       * Caught by tests/college_identity_variants.test.js block (3), which was
       * written before this guard and failed. */
      /* ⚠ AND A VARIANT TWO COLLEGES BOTH CLAIM MUST RESOLVE TO NEITHER.
       * The shadow guard above only catches a variant equal to a CANONICAL
       * name. It cannot see the other collision: two colleges offering the SAME
       * variant. This used to be "first writer wins" — silently, and ordered by
       * college_name, so the alphabetically-earlier college took it.
       *
       * That was harmless only while variants were district-qualified
       * ("LA PIERCE"), which are unique by construction. The moment campus short
       * names exist it is live: FIVE colleges' names reduce to "City College"
       * (Los Angeles, San Diego, Long Beach, Riverside, Santa Barbara), so
       * first-wins would attach San Diego City College's CPL coordinator to
       * Los Angeles City College and report it as a resolved contact.
       * A CONFIDENTLY WRONG CONTACT IS WORSE THAN THE BLANK THIS FIXES.
       *
       * The builder (kb/_build_college_identity_crosswalk.py) already refuses to
       * MINT an ambiguous short name, so today nothing reaches here. This guard
       * exists because a builder guarantee is not a consumer guarantee: this
       * column is also written by hand and by curator rulings, and a consumer
       * that trusts its input is one bad row from a wrong answer.
       * Counted in a pass of its own — a single pass cannot know a later college
       * is about to claim the same variant. */
      var variantClaims = {};
      colleges.forEach(function (r) {
        (r.variants || []).forEach(function (v) {
          if (!v || v === r.college_name || (v in nameToId)) return;
          variantClaims[v] = (variantClaims[v] || 0) + 1;
        });
      });
      colleges.forEach(function (r) {
        (r.variants || []).forEach(function (v) {
          if (!v || v === r.college_name) return;
          if (v in nameToId) return;                 // some college owns this name
          if (variantClaims[v] > 1) return;          // ambiguous — resolves to neither
          if (!(v in variantToCanon)) variantToCanon[v] = r.college_name;
        });
      });
      var summaryById = {};
      summary.forEach(function (r) { summaryById[r.college_id] = r; });
      var contactByName = {}, contactRowByName = {};
      contacts.forEach(function (r) {
        contactByName[r.college] = measuredContactEmail(r, SRC.pub);
        contactRowByName[r.college] = r;
        /* ⭐ AND UNDER EVERY VARIANT OF THAT NAME.
         *
         * Measured 2026-08-21: TWO contact rows are keyed on a name with a
         * TRAILING SPACE — "Cypress College " and "San Jose City College ".
         * Both carry a real primary_contact_email and a named CPL coordinator,
         * and neither exact-matches map_colleges. So this index was built under
         * a key nothing ever looked up, and both colleges rendered as having no
         * contact — silently, because a missing key is indistinguishable from a
         * college that genuinely has none.
         *
         * ⚠ Do NOT "fix" this by trimming the contacts table: it is rebuilt
         * from MAP on the daily cron, so the space returns tomorrow, and a load
         * must reproduce its source rather than improve it. The join is what
         * has to tolerate the variance — which is exactly what map_colleges
         * .variants is for now that it is populated (118 of 128 rows; the two
         * trailing-space spellings are IN it, verified). */
        var canon = variantToCanon[r.college];
        if (canon && canon !== r.college) {
          if (!(canon in contactByName)) contactByName[canon] = measuredContactEmail(r, SRC.pub);
          if (!(canon in contactRowByName)) contactRowByName[canon] = r;
        }
      });
      var summaryByName = {};
      names.forEach(function (n) { summaryByName[n] = summaryById[nameToId[n]] || null; });
      return { pub: SRC.pub, colleges: names, nameToId: nameToId, summaryById: summaryById, summaryByName: summaryByName,
               contactByName: contactByName, contactRowByName: contactRowByName, shut: !summary.length && !contacts.length,
               read: { colleges: !!res[0], summary: !!res[1], contacts: !!res[2] } };
    });
    return p;
  }
  function loadAll() {
    return Promise.all([jget(REST + "/cpl_funding_config?id=eq.default&select=config"), loadBase(sources())]).then(function (got) {
      var cfgRow = got[0] && got[0][0], b = got[1];
      state.data = {
        colleges: b.colleges,
        nameToId: b.nameToId,
        summaryByName: b.summaryByName,
        raw: { config: (cfgRow && cfgRow.config) || {}, nameToId: b.nameToId, summaryById: b.summaryById, contactByName: b.contactByName, contactRowByName: b.contactRowByName }
      };
      if (!got[0]) state.error = "the funding configuration did not load";
      recompute();
      return state.data;
    });
  }

  /* ── One college's facts, for the cards on its page in CPL Pathways (Sam, 2027-01-01: a "homepage for college staff to
   * work on cpl"; drawn by cpl_pathways_mine.js) ─────────────────
   * Read through this page's own sources, so a public reader reads the withheld mirrors and every rule stays here: what
   * is withheld, what a benchmark asks, which roles a public page leaves out. Nothing is drawn and no state of this
   * page moves. A part is null where its read failed, and { none: true } where MAP holds nothing for the college, so
   * neither ever reads as a zero. */
  function facts(college) {
    return Promise.all([factsBase(), liveRead(), new Promise(function (ok) { loadScript("cpl_funding_data.js", "CPL_FUNDING", ok); })]).then(function (got) {
      var b = got[0], live = got[1], SRC = sources(b.pub), name = nameIn(b.colleges, college), id = name ? b.nameToId[name] : null,
        row = name ? b.summaryByName[name] : null, roles = name ? b.contactRowByName[name] : null, roster = window.CPL_FUNDING && window.CPL_FUNDING.colleges,
        credit = b.read.colleges && b.read.summary ? creditFacts(row) : null;
      return Promise.all([
        credit && credit.waiting > 0 ? readWaiting(id, SRC) : null,
        !b.read.colleges ? null : id == null ? [] : readDrafts(id)
      ]).then(function (more) {
        return {
          signedIn: !b.pub,
          withheld: WITHHELD_NOTE,
          credit: credit,
          waiting: more[0] ? waitingFacts(more[0], row) : null,
          military: militaryFacts(window.COLLEGE_ACTIVITY_DATA, college),
          benchmarks: live ? tierStanding(live, nameIn(tierNames(live), college)) || { none: true } : null,
          benchmarksAt: live && live.scraped_at || "",
          drafts: more[1] ? collegeDrafts(more[1]) : null,
          contacts: b.read.colleges && b.read.contacts ? contactRoster(roles, b.pub) || { none: true } : null,
          // A college the funding roster does not hold has no row to open.
          funding: roster && !roster.some(function (c) { return shortName(c.college) === shortName(college); }) ? "" : fundingPageUrl(college)
        };
      });
    });
  }
  /* Signed in, and the gated tables answer with no row at all: they open for the reviewers' list and the team's phrase, and
   * this reader holds neither, so the public mirrors are theirs to read, as they were before the sign-in. */
  function factsBase() {
    return loadBase(sources()).then(function (b) {
      return !b.pub && b.shut && b.read.summary && b.read.contacts ? loadBase(sources(true)) : b;
    });
  }
  // The name one source gives a college that another source writes its own way, "" when it holds none.
  function nameIn(names, college) {
    var k = choiceKey(college);
    return (k && (names || []).filter(function (n) { return choiceKey(n) === k; })[0]) || "";
  }
  function tierNames(live) {
    var out = [], t = live && live.tiers || {};
    Object.keys(TIER_LABEL).forEach(function (k) { ((t[k] || {}).colleges || []).forEach(function (c) { if (c && c.college) out.push(c.college); }); });
    return out;
  }
  /* PURE. A college's credit, each figure null where fewer than 10 students stand behind it. MAP repeats the waiting units
   * inside its applied ones (kb/supabase_map_college_credit_summary.sql, THE COMPLEMENT), so waiting is never counted as
   * given: the figure for what stands on students' plans where the row carries it, else what is left once waiting is taken out, which
   * also holds what is in process. */
  function creditFacts(row) {
    if (!row) return { none: true };
    var waiting = numN(row.articulated_waiting), applied = numN(row.applied_credits), planned = row.applied_in_plan !== undefined;
    return { suppressed: !!row.suppressed, students: row.suppressed ? null : numN(row.students), possible: numN(row.dormant_credits), waiting: waiting,
             given: planned ? numN(row.applied_in_plan) : applied == null || waiting == null ? null : Math.max(0, applied - waiting), planned: planned,
             transcribed: numN(row.transcribed_credits) };
  }
  /* PURE. What the waiting units consist of, and the fewest students they can belong to: one student can stand in many
   * rows, so the largest row's count is a floor, and the rows' sum is no count of students at all. */
  function waitingFacts(rows, row) {
    var b = waitingBreakdown({ waiting: rows }, row) || {}, most = 0;
    rows.forEach(function (r) { most = Math.max(most, Number(r.distinct_students) || 0); });
    return { students: most >= 10 ? most : null, groups: b.groups || [], withheld: b.withheld || null };
  }
  /* PURE. The veterans a college reports, the Joint Services Transcripts it holds in MAP, and whether its default for basic
   * training is set up: the college analysis table's own rows (window.COLLEGE_ACTIVITY_DATA) and its own rule for the
   * default (defaultCreditState in college_activity.js). null where the page carries no row for the college. */
  function militaryFacts(rows, college) {
    var k = choiceKey(college), r = (rows || []).filter(function (x) { return x && choiceKey(x.college) === k; })[0];
    function whole(v) { return typeof v === "number" && v >= 0 ? v : null; }
    if (!r) return null;
    return { vets: whole(r.vets), jst: whole(r.jst), basic: typeof r.default_credit_units !== "number" ? "unknown" : r.no_default_credit === true ? "not"
      : r.default_credit_status === "set_up" ? "set" : "unknown" };
  }

  /* ── My College inside CPL Pathways (Sam, 2026-10-22: "go on step 2") ─────────────────
   * Step 2 of folding My College into CPL Pathways. The one renderer draws into a host the
   * other tab owns, marked data-cb-embed, for the college that tab's picker names. The data
   * loads when the host first asks, which CPL Pathways does only when its My College section
   * is opened. The names are matched through choiceKey, as the shared choice is. */
  var lastRoot = null;
  var embedNote = "";
  var loadingP = null;
  function embedded(root) {
    return !!(root && root.getAttribute && root.getAttribute("data-cb-embed") === "1");
  }
  function embedSelect(host, college) {
    if (!state.data) return;
    var m = nameIn(state.data.colleges, college);
    if (!m) {
      embedNote = college ? "My College holds no record for " + college + "." : "";
      state.scope = null; state.college = null;
      render(host);
      return;
    }
    embedNote = "";
    state.district = ""; state.swpRegion = "";
    if (state.scope === "college" && state.college === m && state.detailFor === m) { render(host); return; }
    state.scope = "college";
    selectCollege(m, host);
  }
  function mountInto(host, college) {
    if (!host) return;
    host.setAttribute("data-cb-embed", "1");
    if (state.data && state.loadedSignedIn === signedIn()) {
      loadRoster(host); loadSwp(host); loadLive(host);
      embedSelect(host, college);
      return Promise.resolve();
    }
    if (!loadingP) {
      state.loading = true;
      loadingP = loadAll().then(function () {
        state.loading = false; state.loadedSignedIn = signedIn();
      }, function (e) {
        state.loading = false; state.error = String(e && e.message || e); state.loadedSignedIn = signedIn();
      }).then(function () { loadingP = null; });
    }
    render(host);
    loadRoster(host); loadSwp(host); loadLive(host);
    return loadingP.then(function () { embedSelect(host, college); });
  }

  function activate() {
    var root = document.getElementById("college-briefing-root");
    if (!root) return;
    if (state.scope === null) restoreScope();
    wireSharedChoice();
    /* The scope the address names (#college-briefing/college/<name>) opens once its list is read, on the first
       visit and a later one. It wins over a college another tab shared, which is marked seen. A bare
       #college-briefing leaves the tab as it is. */
    if (arrive()) shareSeen = window.CPL_COLLEGE_CHOICE || null;
    if (state.data && state.loadedSignedIn === signedIn()) {
      loadRoster(root); loadSwp(root); loadLive(root);
      if (!applyArrival()) render(root);
      applySharedChoice(root); return;
    }
    // No sign-in branch: a public reader loads the `_pub` mirrors through
    // sources(). `loadedSignedIn` above is what reloads from the OTHER source
    // when a reader signs in or out mid-session.
    state.loading = true; render(root);
    // The roster is small and powers the district picker, so it starts now,
    // in parallel with the Supabase reads. The 370KB model waits until a
    // college is actually chosen.
    loadRoster(root);
    loadSwp(root);
    loadLive(root);
    loadAll().then(function () {
      state.loading = false; state.loadedSignedIn = signedIn();
      if (!applyArrival()) render(root);
      applySharedChoice(root);
    }).catch(function (e) {
      state.loading = false; state.error = String(e && e.message || e); state.loadedSignedIn = signedIn();
      if (!applyArrival()) render(root);
    });
  }

  window.CPL_COLLEGE_BRIEFING = {
    activate: activate,
    // Public: My College's sections in another tab's host (step 2 of the fold).
    mountInto: mountInto,
    // Public: what the cards on a college's page in CPL Pathways print, read without drawing anything.
    facts: facts,
    render: render,
    // exposed for tests — all three are pure
    _collectPrograms: collectPrograms,
    _buildBriefing: buildBriefing,
    // Exposed for tests. courseShare in particular carries the suppression
    // logic absorbed from the retired Course Credit tab.
    _courseShare: courseShare,
    // waitingBreakdown carries the suppression guard: map_college_cr_unit has
    // no k-anonymity of its own, so breaking out a withheld college's credit
    // would hand back what suppression removed.
    _waitingBreakdown: waitingBreakdown,
    // Pure. The drafts for the college, for review (Sam, sheet 42 card 3).
    _collegeDrafts: collegeDrafts,
    _draftsSection: draftsSection,
    _jgetAll: jgetAll,
    // Pure. Exposed because the three-way split (filled / blank / held back) is
    // the difference between telling a college its VP is missing and telling it
    // we did not ask.
    _contactRoster: contactRoster,
    _sources: sources,
    _prioritiesAlign: prioritiesAlign,
    // The reorder join (Sam, 2026-08-20). Both pure: applyPriorityOrder puts a
    // program's priorities into the curator's display order, programPriorityFor
    // joins one funding priority back to its own strategies by IDENTITY.
    _applyPriorityOrder: applyPriorityOrder,
    _programPriorityFor: programPriorityFor,
    // Auth seams. Every per-college FIGURE on this tab sits behind
    // `is_allowed_reviewer() OR team_pass_ok()`, and an RLS-filtered SELECT
    // answers 200 + [] rather than 401 — so a credential that never reaches the
    // server is indistinguishable from a college with no data, on every college
    // at once. That is silent by construction and cannot be seen from the
    // rendered page, so it is asserted on the headers instead.
    _scopePicker: scopePicker,
    _entityPicker: entityPicker,
    _welcomeHead: welcomeHead,
    _scopeLabel: scopeLabel,
    _scopeReady: scopeReady,
    _rollup: rollup,
    // PURE. The docx builder reads the RENDERED tab through this, so a test can
    // assert what reaches the document without the docx library present.
    _briefingBlocks: briefingBlocks,
    _SCOPES: SCOPES,
    _SECTION_IDS: SECTION_IDS,
    // PURE. The opportunity register's body, every input explicit, so its
    // states — loading, failed, college-outside-the-set, populated — can be
    // asserted without a college selection and a Supabase read behind them.
    _oppsBodyFor: oppsBodyFor,
    // Exported so the CIP filter is asserted through the DOM path the reader
    // actually uses, rather than through a re-implementation of it in a test.
    _wireOpps: wireOpps,
    _cerBlock: cerBlock,
    _oppDrawer: oppDrawer,
    _oppsSummaryFor: oppsSummaryFor,
    // The per-region register load: which file a college reads, and the state
    // the section shows while it is read. Exported so the file choice is
    // asserted through the code the tab runs, not a copy of its rule.
    _regionSlug: regionSlug,
    _regionOfCollege: regionOfCollege,
    _loadOpps: loadOpps,
    _oppsView: oppsView,
    _oppRow: oppRow,
    _setAllSections: setAllSections,
    _getSession: getSession,
    _authHeaders: authHeaders,
    _rosterKey: rosterKey,
    _nextEssOutcome: nextEssOutcome,
    // The ESS outcome marks are WORDS now, not glyphs — exposed so the test can
    // assert each state stays distinct as well as glyph-free (a strip that
    // collapsed two states into one label would read as glyph-free and be
    // wrong). Pure.
    _essMark: essMark,
    // Resources render inside a collapsible section that only exists once the
    // briefing DATA has landed, so a jsdom load with a never-resolving fetch
    // never sees them. Exposed so the "(opens in a new tab)" cue — which
    // replaced the ↗ and is the only leaves-the-page warning a screen reader
    // gets — is guarded rather than quietly untested. Pure.
    _resourcesHtml: resourcesHtml,
    // The tier count is the WORKER's (criteriaMetCount); the per-criterion
    // list is display only, and `mismatch` fires when the two disagree.
    _tierStanding: tierStanding,
    _topStrategy: topStrategy,
    _cleanText: cleanText,
    _safePct: safePct,
    _RESOURCES: RESOURCES,
    _byCplType: byCplType,
    _standing: standing,
    _standSection: standSection,
    _measureFor: measureFor,
    _measuredContactEmail: measuredContactEmail,
    // Funding / district / Sierra — pure, and the join is the risky one: it
    // decides which college's money is shown, so it is tested against the
    // real rosters rather than a fixture.
    _fundingFor: fundingFor,
    _essProgress: essProgress,
    _districtIndex: districtIndex,
    _shortName: shortName,
    _sierraQuestions: sierraQuestions,
    _groupQuestions: groupQuestions,
    _scopeQuestions: scopeQuestions,
    _dedupeValue: dedupeValue,
    _contactRoster: contactRoster,
    _askSierra: askSierra,
    _SIERRA_Q_KEY: SIERRA_Q_KEY,
    _money: money,
    _state: state,
    // The one college choice shared with CPL Pathways (Sam, 2026-10-21).
    _shared: { apply: applySharedChoice, key: choiceKey },
    _SCENARIO: SCENARIO,
    _briefingScenario: briefingScenario,
    _loadFunding: loadFunding,
    _fundingBlockHtml: fundingBlockHtml,
    _apDate: apDate,
    _stratHtml: stratHtml,
    _conditionStep: conditionStep,
    // Public: the My CPL Funding block for one institution, on any page that
    // has loaded cpl_funding.js (the explainer and the tab's Public view).
    fundingPanel: fundingPanel,
    // The college half of the Reporting box, drawn by Implementation Funding (2026-10-21).
    reportsPanel: reportsPanel,
    // Public: the printer every My CPL Funding view shares.
    printPanel: printPanel,
    _publishedScenarioOf: publishedScenarioOf,
    _YEAR: YEAR
  };

  window.addEventListener("cpl-tab-activated", function (e) {
    if (e && e.detail && e.detail.tab === "college-briefing") activate();
  });
})();
