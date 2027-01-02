/* college_briefing.js — what COBI holds about one college, in four parts other pages draw from:
 *
 *   facts(college)        its credit, benchmarks, drafts, contacts and funding link, for the cards on its page in CPL
 *                         Pathways (cpl_pathways_mine.js). Read, never drawn here.
 *   fundingPanel(el, key) the My CPL Funding block for one institution: the public funding page and Implementation
 *                         Funding (cpl_funding.js).
 *   reportsPanel(el)      a college's expenditure reports, for the people MAP lists as its CPL contacts.
 *   printPanel(el, title) the printer every My CPL Funding view shares.
 *
 * My College was a tab of its own here until January 1, 2027. Its sections are the college's page in CPL Pathways now,
 * and its old addresses open that page (commons_addresses.js).
 *
 * Two rules the funding block keeps:
 *
 *  1. STRATEGIES ARE SOURCED, NEVER PASTED. The action library is written by the team in Supabase `cpl_funding_config`,
 *     not by a session.
 *  2. A STRATEGY WE CANNOT MEASURE SAYS SO. The block is drawn without a college's own figures, so a step that has a
 *     measure says it holds none here, never 0 and never done. Such a step is matched by a stable substring of the
 *     team's own wording: an edit there degrades to plain advice, the safe direction.
 */
(function () {
  "use strict";

  var SUPABASE_URL = "https://hvuwhnbuahrtptokpqfh.supabase.co";
  // The public key comes from cpl_api.js, which the page loads first. Without that file a call carries no key and is refused.
  function apiHeaders(token, extra) { var A = window.CPL_API; return A ? A.headers(token, extra) : (extra || {}); }
  var REST = SUPABASE_URL + "/rest/v1";

  // Sam's answer, 2026-08-09: Scenario 1, Year 1, until the configuration names another.
  var SCENARIO = "Scenario 1";
  var YEAR = "1";
  /* The one project the funding block models: the money comes from
   * CPL_FUNDING_TAB, which is scoped to it, and its strategies nest inside the
   * funding priorities. */
  var IMPL_PROJECT = "cpl-implementation";

  // The college's own expenditure reports: loading | ready | error once asked for, the rows cpl_funding_my_reports()
  // returned, and the session they were read for.
  var state = { myReports: null, myRows: null, myToken: null, myEmail: null };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* ── Auth ──────────────────────────────────────────────────────────────────
   * Delegated to the two shared modules (cpl_session.js, team_phrase.js); the fallbacks below read the same keys for a
   * page that loads this file alone. ⚠ A gated read that goes out with the bare public key is NO ERROR: the tables open on
   * `is_allowed_reviewer() OR team_pass_ok()`, and PostgREST answers 200 with [], which no reader can tell from a college
   * with nothing. This file once read a storage key nothing writes, and every figure of every college came up blank. */
  var TEAM_PASS_KEY = "cpl_team_pass";
  function isValidJwt(t) {
    return typeof t === "string" && t.split(".").length === 3 && t.length > 40;
  }
  function getSession() {
    // 1. Reviewer magic-link session, via the keeper — it owns `cpl_sb` and
    //    renews it.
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

  /* ── Which copy of a college's data a reader may see (2026-09-17) ──────────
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
   * nothing here re-derives it.
   *
   * ⚠ A SIGNED-IN READER STILL SEES MORE, and that is the point of the split.
   * The public contact row carries the CPL coordinator, the CPL counselor and
   * the landing page — what routes a student to a person. The VPAA, VPSS,
   * articulation officer, faculty lead and certifying official stay behind the
   * gate, and the page SAYS SO rather than rendering a row of blanks: an
   * unexplained gap reads as a college with no staff. */
  var PUBLIC_CONTACT_ROLES = ["cpl_coordinator", "cpl_counselor"];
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
  function money(n) {
    if (n == null || !isFinite(n)) return "—";
    return "$" + Math.round(Number(n)).toLocaleString("en-US");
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
   * PURE. The programs a scenario's year holds steps for, each with its priorities in the curator's order. Every project in
   * the configuration is walked, so a program the team adds later is read without a code change; one that holds no steps
   * for that year is left out. */
  function collectPrograms(config, opts) {
    opts = opts || {};
    var scenario = opts.scenario || SCENARIO;
    var year = String(opts.year || YEAR);
    var programs = [];
    var projects = config && config.projects;
    if (!projects || typeof projects !== "object") return programs;
    Object.keys(projects).forEach(function (pid) {
      var p = projects[pid] || {};
      var scen = p.scenarios && p.scenarios[scenario];
      var yp = scen && scen.yearPriorities && scen.yearPriorities[year];
      if (!yp || typeof yp !== "object") return;
      // A priority the scenario DELETED (2026-09-23) keeps its stored row, so
      // the funding tab can restore it; it is not part of the set.
      var removedKeys = Array.isArray(scen.prioRemoved) ? scen.prioRemoved.map(Number) : [];
      var priorities = Object.keys(yp).filter(function (k) {
        return removedKeys.indexOf(Number(k)) < 0;
      }).sort(function (a, b) { return Number(a) - Number(b); }).map(function (k, i) {
        var pr = yp[k] || {};
        return {
          index: i,
          key: k,
          share: num(pr.share),
          title: pr.title || null,
          description: pr.description || null,
          // An empty string is a curator's typo, not a step.
          items: (Array.isArray(pr.strategies) ? pr.strategies : []).map(function (t) { return String(t || "").trim(); })
            .filter(Boolean).map(function (t) { return { text: t, measured: isMeasured(t) }; })
        };
      });
      // DISPLAY ORDER (Sam, 2026-08-20). The curator can drag the priority
      // cards on the Implementation Funding tab into a new order, stored beside
      // the config as a permutation of the source indices. `key` stays the
      // SOURCE index — that is what joins a priority back to the funding module
      // — while `index` becomes the position the curator actually sees, so
      // "priority 2" names the same priority on both tabs.
      priorities = applyPriorityOrder(priorities, scen.priorityOrder, removedKeys);
      if (!priorities.some(function (pr) { return pr.items.length; })) return;
      programs.push({ id: pid, label: p.label || pid, priorities: priorities });
    });
    return programs;
  }

  /* The steps a college's own figures answer, by a stable substring of the team's own wording. The college's page in CPL
   * Pathways prints those figures; this block is drawn without them and says so at the step. */
  var MEASURED_STEPS = ["act on all jst credit recommendations", "complete transcribe step in map", "cpl coordinator and/or counselor is listed"];
  function isMeasured(text) {
    var t = text.toLowerCase();
    return MEASURED_STEPS.some(function (m) { return t.indexOf(m) !== -1; });
  }

  /* ── CSS (injected from JS so it covers both HTMLs — Rule 4) ───────────── */
  function ensureCss() {
    if (document.getElementById("cpl-briefing-css")) return;
    var s = document.createElement("style");
    s.id = "cpl-briefing-css";
    s.textContent = [
      // The printer's page wraps its copy in this id.
      "#college-briefing-root{text-align:left;color:var(--text,var(--text-strong));}",
      ".cb-note{font-size:.78rem;color:var(--text-muted);margin-top:18px;line-height:1.5;}",
      ".cb-h{margin:26px 0 10px;font-size:1.02rem;color:var(--text-strong);}",
      ".cb-lab{font-size:.82rem;color:var(--text-body);line-height:1.45;}",
      ".cb-whead{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:.87rem;}",
      ".cb-whead .v{color:var(--text-muted);font-size:.8rem;font-variant-numeric:tabular-nums;white-space:nowrap;}",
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
      // The two funding boxes stack, and the priorities sit side by side with
      // their steps beneath (Sam, 2026-10-15, call 7).
      ".cb-fund{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;}",
      // A wrapping row, not a grid: the label spans the row, and a grid's empty
      // third track could never collapse beneath it.
      ".cb-fund .cb-prios{display:flex;flex-wrap:wrap;column-gap:28px;}",
      ".cb-fund .cb-prios > .cb-prow{flex:1 1 320px;min-width:0;}",
      ".cb-fund .cb-prios > .cb-plab{flex:0 0 100%;}",
      // The boxes' tags read as plain words (Sam, 2026-10-15, call 7), each link 24px tall (WCAG 2.2 SC 2.5.8).
      ".cb-tagword{font-size:.82rem;font-weight:400;color:var(--text-muted);}",
      ".cb-tagword a{display:inline-block;min-height:24px;padding:4px 0;box-sizing:border-box;color:var(--link-text,var(--accent-link,var(--cobalt)));text-decoration:underline;text-underline-offset:2px;}",
      ".cb-fbig-k{font-size:.92rem;font-weight:600;color:var(--text-muted);margin-left:.25em;letter-spacing:.01em;}",
      // How to meet it: underlined words, 24px tall (Sam, 2026-10-09: controls are underlined words).
      ".cb-howto{font:inherit;font-size:.95em;font-weight:600;color:var(--link-text,var(--accent-link,var(--cobalt)));background:none;border:0;padding:0 2px;margin-left:.3em;min-height:24px;box-sizing:border-box;text-decoration:underline;text-underline-offset:3px;cursor:pointer;}",
      ".cb-howto:focus-visible{outline:3px solid var(--gold-accent,var(--cobalt));outline-offset:2px;border-radius:2px;}",
      ".cb-ncline{margin:10px 0 12px;}",
      ".cb-fbox{border:1px solid var(--border);border-radius:9px;padding:14px 15px;background:var(--surface);}",
      ".cb-fbox header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:8px;}",
      // The funding page styles every <header> as its masthead strip; the card's own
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
      ".cb-ess-list{list-style:none;margin:12px 0 0;padding:0;display:flex;flex-direction:column;gap:9px;}",
      ".cb-ess-list li{display:flex;gap:9px;align-items:flex-start;border-top:1px solid var(--border);padding-top:9px;font-size:.83rem;}",
      ".cb-ess-list li:first-child{border-top:0;padding-top:0;}",
      ".cb-ess-list .cb-num{font-size:.83rem;font-weight:600;color:var(--link-text,var(--brand,var(--cobalt)));margin-top:2px;}",
      ".cb-ess-list .cb-d{font-size:.77rem;color:var(--text-muted);margin-top:2px;line-height:1.45;}",
      // Words, not glyphs (see essMark), left-aligned so "Not yet" and "Partial" sit on one line at every size.
      ".cb-ess{flex:0 0 auto;min-width:4.6em;text-align:left;font-weight:700;font-size:.74rem;text-transform:uppercase;letter-spacing:.03em;margin-top:2px;}",
      ".cb-ess.met{color:var(--ok,#2f7a3d);}",
      ".cb-ess.partial{color:var(--mustard-text,#8B6800);}",
      ".cb-ess.not{color:var(--text-muted);}",
      ".cb-ess.pending,.cb-ess.na{color:var(--text-muted);font-weight:600;}",
      // Fixed layout + an explicit colgroup: auto layout parks columns past the
      // wrapper's right edge on some row sets (Session 43 finding).
      ".cb-dist{width:100%;table-layout:fixed;border-collapse:collapse;font-size:.85rem;}",
      ".cb-dist th{text-align:left;font-size:.72rem;color:var(--text-muted);font-weight:600;padding:6px 8px;border-bottom:1px solid var(--border-strong);}",
      ".cb-dist th:not(:first-child),.cb-dist td.n{text-align:right;font-variant-numeric:tabular-nums;}",
      ".cb-dist td{padding:7px 8px;border-bottom:1px solid var(--border);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      // Reported expenditures (S308): row headers read as body text, the total row
      // carries the weight, and the table scrolls inside its own region on a phone, never the page.
      ".cb-rep-wrap{overflow-x:auto;max-width:100%;}",
      ".cb-rep tbody th{text-align:left;font-size:.85rem;font-weight:400;color:var(--text-body);padding:7px 8px;border-bottom:1px solid var(--border);white-space:normal;}",
      ".cb-rep .cb-rep-tot th,.cb-rep .cb-rep-tot td{font-weight:700;color:var(--text-strong);border-bottom:1px solid var(--border-strong);}",
      // The steps, nested inside the funding priority they belong to.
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
      ".cb-strat li .cb-d{font-size:.76rem;color:var(--text-muted);margin-top:2px;line-height:1.45;}",
      "@media (prefers-reduced-motion:reduce){.cb-strat>summary::before{transition:none;}}"
    ].join("\n");
    document.head.appendChild(s);
  }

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
   * between its loading and onModelChange it is still on the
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
          return "<li>" + esc(i.text)
            + (i.measured ? '<div class="cb-d">We hold no figure for this college — that is not the same as zero.</div>' : "") + "</li>";
        }).join("")
      + "</ol></details>";
  }

  /* What the "already articulated, waiting" units actually CONSIST of.
   * Same filter as map_college_credit_summary.articulated_waiting
   * (kb/supabase_map_college_credit_summary.sql line 33) so the breakdown
   * sums to the headline exactly — a list that did not reconcile with the
   * number above it would be worse than no list. */
  function readWaiting(id, SRC) {
    return jget(REST + "/" + SRC.waiting + "?college_id=eq." + id + SRC.waitingQuery);
  }
  // Where the credit a college has given landed: on a course, an area or an elective.
  function readCourseShare(id, SRC) {
    return jget(REST + "/" + SRC.goal2 + "?college_id=eq." + id + "&select=dest,rows_n,suppressed");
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
   * sheet 32 card 2). On sheet 42 card 3
   * (2026-10-05 20:58Z) he chose "Show them now": a college reads its drafts
   * here, marked for review, while the MAP team decides when to send each one.
   * The facts are the display build's, word for word; this file adds no
   * judgment of its own. The rows are program_record_college_items', one an
   * item, and that view keeps only the gaps the college owns: a gap the reading
   * procedure owns is the MAP team's work and never reaches the college. PURE. */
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
    var by = {}, total = withheldUnits;
    rows.forEach(function (r) {
      var u = Number(r.sum_articulated_credits) || 0;
      if (u <= 0) return;
      total += u;
      var ct = cleanText(r.course_type) || "Not categorized";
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
               : null };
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
   * ticks: a bare checkmark is what taught colleges that uploading is the
   * finish line. */
  function essProgress(f, accessTitle) {
    if (!f || !f.ess) return null;
    // The wording is Sam's mockup round (2026-10-01, sheet C5crxcr1KY7t1JgX3HTXMx,
    // cards 3 to 5 and 13): JST spelled out once, the Student CPL Plan said in the
    // CPL Initiative report's own terms, and outcome 3 tied to the measure it
    // counts toward. `step` is the seed line of Do this next. Outcome 2 follows
    // his correction on card 4: colleges adopt or adapt ANY statewide CPL
    // recommendation, for local course, GE area or elective credit.
    return [
      { n: 1, o: f.ess.o1,
        title: "Upload a Joint Services Transcript (JST) for every enrolled veteran",
        next: "Each JST uploaded creates a Student CPL Plan, which documents each credit the veteran is offered, accepts, and has transcribed.",
        step: "upload a JST to MAP for every enrolled veteran" },
      { n: 2, o: f.ess.o2,
        title: "Adopt or adapt the statewide credit recommendations",
        step: "adopt or adapt any statewide CPL recommendation in MAP for local course, GE area, or elective credit" },
      { n: 3, o: f.ess.o3,
        title: "Proactively identify and serve CPL-eligible students",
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
   * cannot act on (`na`, and `pending` awaiting confirmation)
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
  function topStrategy(programs) {
    var best = null;
    (programs || []).forEach(function (prog) {
      prog.priorities.forEach(function (pr) {
        if (!pr.items.length) return;
        var share = pr.share == null ? -1 : pr.share;
        if (!best || share > best.share) {
          best = { share: share, text: pr.items[0].text,
                   priority: pr.title || pr.description || (prog.label + " priority " + (pr.index + 1)) };
        }
      });
    });
    return best;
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
  function conditionStep(cond) {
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
          + ", with the Confirm button on its row under All Institutions");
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
   * ctx: { college, f, programs, implProg, stratsInline }. Every figure is the funding module's; nothing here derives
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
    if (!f) {
      fundBody += '<div class="cb-note">Loading CPL funding…</div>';
    } else if (!f.onRoster) {
      fundBody += '<div class="cb-note">' + esc(ctx.college) + " is outside the College Implementation Funding roster.</div>";
    } else {
      // (a) the $50,000 ESS 25-82 seed grant — already distributed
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
      var ess = essProgress(f, accessPriorityTitle(f.prios));
      if (ess) {
        fundBody += '<ol class="cb-ess-list">';
        ess.forEach(function (e) {
          fundBody += "<li>" + essMark(e.o) + "<div><b>" + esc(e.title) + "</b>";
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
      var implStep = conditionStep(f.cond);
      var nextImpl = implStep ? null : topStrategy(ctx.programs);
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

      // The block sits beside the institution table it was drawn from, so it points there (Sam, 2026-09-30).
      fundBody += '<div class="cb-note">' + mcText("mc_close", {},
        "CPL funding follows the same procedure for every institution under All Institutions.") + "</div>";
    }
    return fundBody;
  }

  function choiceKey(name) {
    if (!name) return "";
    var f = window.cplCollegeShort;
    var k = typeof f === "function" ? f(String(name), "short") : String(name);
    return String(k || name).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }

  /* The funding page's My Institution view for a college, named by the roster's spelling,
     the key the funding module joins on (MAP says "Laney College"; the roster, "Laney"). */
  var FUNDING_PAGE = "funding-model/";
  function fundingPageUrl(college) {
    return FUNDING_PAGE + "?college=" + encodeURIComponent(college ? rosterKey(college) : "") +
      (window.CPL_FUNDING_ONE_VIEW === true ? "&view=one" : "");
  }

  /* ── A script loaded once ───────────── */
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

  /* The daily benchmarks, from the same committed live_metrics.json the dashboard KPIs are built from. Same-origin static
   * file, no sign-in. A failed read is null, never a "0 of 5", which would read as a finding about the college. */
  var livePending = null;
  function liveRead() {
    return livePending || (livePending = fetch("live_metrics.json").then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (j) { if (!j) livePending = null; return j; }));
  }

  /* A PDF of a My CPL Funding view (Sam, 2026-09-30: "add a pdf button on all
   * the My CPL Funding views"). One printer for the funding tab's and the
   * public page's one-institution view. It opens a print window carrying this page's own stylesheets under the light theme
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

  /* The block, for the public funding page and the Implementation Funding tab's Public view, which offer it beside the
   * institution table (Sam, 2026-09-30). `key` is the funding roster's own name for the institution (the table's). Returns
   * false when the model is absent. */
  function fundingPanel(el, key) {
    if (!el) return false;
    ensureCss();
    var M = fundingModule();
    if (!M) { el.innerHTML = '<div class="cb-note">CPL funding has not loaded yet.</div>'; return false; }
    var f = key ? fundingFor(key) : null;
    var s = typeof M._scenario === "function" ? M._scenario() : null;
    var cfg = (s && s.config) || {};
    var programs = collectPrograms(cfg, { scenario: (s && s.name) || briefingScenario(cfg), year: YEAR });
    var implProg = programs.filter(function (p) { return p.id === IMPL_PROJECT; })[0] || null;
    el.innerHTML = '<div class="cb-panel">' + fundingBlockHtml({ college: key, f: f, programs: programs, implProg: implProg,
      stratsInline: !!(implProg && f && prioritiesAlign(f.prios, implProg)) }) + "</div>";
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

  /* ── A college's expenditure reports (S308, 2026-09-30) ────────────────
   * Sam, open-asks sheet 7 card 1: a person MAP lists as a college's CPL
   * coordinator or primary CPL contact signs in with the email link and reads
   * that college's expenditure reports, read only, for every college MAP
   * lists the address under. Implementation Funding draws the panel at the top of its 2026-28 Funding view (Sam,
   * 2026-10-21: "move funding to Implementation Funding"). cpl_funding_my_reports() decides who sees what,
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
  function loadMyReports(s, done) {
    state.myReports = "loading"; state.myToken = s.access_token; state.myEmail = s.email || null;
    return fetch(MY_REPORTS_RPC, { method: "POST", body: "{}", headers: apiHeaders(s.access_token, {
      "Content-Type": "application/json"
    }) })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (rows) { state.myRows = Array.isArray(rows) ? rows : []; state.myReports = "ready"; })
      .catch(function () { state.myRows = null; state.myReports = "error"; })
      .then(done);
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
    return '<p class="cb-note">Expended to date: <b>' + money(toDate) + "</b>, over " + counting.length + " reported fiscal year"
      + (counting.length === 1 ? "" : "s") + ". A newer report for a year replaces the earlier one.</p>"
      + '<div class="cb-rep-wrap" role="region" aria-label="' + esc("Reported expenditures, " + name) + '" tabindex="0">'
      + '<table class="cb-dist cb-rep"><colgroup>' + cols + "</colgroup><thead>" + head + "</thead><tbody>" + body
      + "</tbody></table></div>"
      + '<p class="cb-note">' + notes.join(" ") + "</p>";
  }
  var reportNames = {};
  function reportNamesFor(ids, cb) {
    var need = ids.filter(function (id) { return !(id in reportNames); });
    if (!need.length) { cb(); return; }
    jget(REST + "/map_colleges?select=college_id,college_name&college_id=in.(" + need.join(",") + ")")
      .then(function (rows) { (rows || []).forEach(function (r) { reportNames[r.college_id] = r.college_name; }); })
      .catch(function () { /* the panel names the college by its report's own name instead */ })
      .then(cb);
  }
  // Drawn for a signed-in person MAP lists for a college, and hidden for everyone else, so a curator who is no college's
  // contact sees nothing new. The tab redraws while the reports load, so they go to the panel asked for last.
  var reportsAt = null;
  function reportsPanel(el) {
    if (!el) return false;
    var R = window.CPL_FUNDING_TAB && window.CPL_FUNDING_TAB.reports, s = personSession();
    function again() { if (reportsAt.isConnected !== false) reportsPanel(reportsAt); }
    reportsAt = el;
    el.hidden = true; el.innerHTML = "";
    if (!s) return false;
    if (state.myToken !== s.access_token) { loadMyReports(s, again); return false; }
    if (state.myReports !== "ready" || !R) return false;
    var byId = {}, ids = [];
    (state.myRows || []).forEach(function (r) {
      if (r.college_id == null) return;
      if (!byId[r.college_id]) { byId[r.college_id] = []; ids.push(r.college_id); }
      byId[r.college_id].push(r);
    });
    if (!ids.length) return false;
    var missing = ids.filter(function (id) { return !(id in reportNames); });
    if (missing.length) {
      reportNamesFor(missing, function () {
        missing.forEach(function (id) { if (!(id in reportNames)) reportNames[id] = null; });
        again();
      });
      return false;
    }
    var parts = ids.map(function (id) {
      var own = byId[id].filter(function (r) { return r.fiscal_year; });
      var name = reportNames[id] || (own[0] && own[0].college) || "College " + id;
      var body = own.length ? reportsTableHtml(name, R.mark(own), R)
        : '<p class="cb-note">No expenditure report is recorded yet for ' + esc(name) + ". When the Chancellor&#39;s "
          + "Office records your college&#39;s report for a fiscal year, it shows here.</p>";
      return (ids.length > 1 ? '<h4 class="cb-myrep-h">' + esc(name) + "</h4>" : "") + body;
    });
    ensureCss();
    el.hidden = false;
    el.innerHTML = '<div class="cb-panel cb-myreports"><h3 class="cb-h">Your college&#39;s expenditure reports</h3>'
      + '<p class="cb-note">Signed in as ' + (state.myEmail ? esc(state.myEmail) : "this address")
      + ", whom MAP lists as the CPL coordinator or primary CPL "
      + "contact for " + esc(ids.map(function (id) { return reportNames[id] || "College " + id; }).join(", ")) + ".</p>"
      + parts.join("") + "</div>";
    return true;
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

  /* Who reads. A sign-in and the team's phrase each open the gated tables, so a reader who adds the phrase to a sign-in is
   * another reader: kept under the sign-in alone, their reads stayed the public ones after the unlock. */
  function readerName() {
    var s = getSession() || {}, phrase = s.teamPass;
    if (!phrase) { try { phrase = localStorage.getItem(TEAM_PASS_KEY); } catch (e) { /* ignore */ } }
    return (s.email || "") + (phrase ? " with the phrase" : "");
  }
  /* The colleges, each one's credit summary and its contact row: one college's facts (facts, below) come from them. One
   * read for each reader, the public mirrors' and a signed-in reader's own; another reader signing in never meets the one
   * before's. A read that failed is asked for again. */
  var baseReads = {};
  function loadBase(SRC) {
    var who = SRC.pub ? "public" : "in " + readerName();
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
      var contactRowByName = {};
      contacts.forEach(function (r) {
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
          if (!(canon in contactRowByName)) contactRowByName[canon] = r;
        }
      });
      var summaryByName = {};
      names.forEach(function (n) { summaryByName[n] = summaryById[nameToId[n]] || null; });
      return { pub: SRC.pub, colleges: names, nameToId: nameToId, summaryByName: summaryByName,
               contactRowByName: contactRowByName, shut: !summary.length && !contacts.length,
               read: { colleges: !!res[0], summary: !!res[1], contacts: !!res[2] } };
    });
    return p;
  }

  /* ── One college's facts, for the cards on its page in CPL Pathways (Sam, 2027-01-01: a "homepage for college staff to
   * work on cpl"; drawn by cpl_pathways_mine.js) ─────────────────
   * A public reader reads the withheld mirrors, and every rule stays here: what is withheld, what a benchmark asks, which
   * roles a public page leaves out. Nothing is drawn. A part is null where its read failed, and { none: true } where MAP
   * holds nothing for the college, so neither ever reads as a zero. */
  function facts(college) {
    return Promise.all([factsBase(), liveRead(), new Promise(function (ok) { loadScript("cpl_funding_data.js", "CPL_FUNDING", ok); })]).then(function (got) {
      var b = got[0], live = got[1], SRC = sources(b.pub), name = nameIn(b.colleges, college), id = name ? b.nameToId[name] : null,
        row = name ? b.summaryByName[name] : null, roles = name ? b.contactRowByName[name] : null, roster = window.CPL_FUNDING && window.CPL_FUNDING.colleges,
        credit = b.read.colleges && b.read.summary ? creditFacts(row) : null;
      return Promise.all([
        credit && credit.waiting > 0 ? readWaiting(id, SRC) : null,
        !b.read.colleges ? null : id == null ? [] : readDrafts(id),
        credit && !credit.none && !credit.suppressed && credit.given !== 0 ? readCourseShare(id, SRC) : null
      ]).then(function (more) {
        return {
          signedIn: !b.pub,
          withheld: WITHHELD_NOTE,
          credit: credit,
          waiting: more[0] ? waitingFacts(more[0], row) : null,
          share: shareFacts(more[2]),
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
  /* PURE. The share of the credit given that landed on a course: withheld where any cell is, since the share beside a hidden
   * cell would hand it back, and null where there is none to give. */
  function shareFacts(rows) {
    var c = courseShare(rows);
    return !c ? null : c.suppressed ? { withheld: true } : c.share == null ? null : { pct: safePct(c.share, 1) };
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

  window.CPL_COLLEGE_BRIEFING = {
    // Public: what the cards on a college's page in CPL Pathways print, read without drawing anything.
    facts: facts,
    // Public: the My CPL Funding block for one institution, on a page that has loaded cpl_funding.js.
    fundingPanel: fundingPanel,
    // Public: a college's expenditure reports, drawn by Implementation Funding (2026-10-21).
    reportsPanel: reportsPanel,
    // Public: the printer every My CPL Funding view shares.
    printPanel: printPanel,
    // For the tests. Each is pure but the two sign-in readers and the paged read.
    _sources: sources, _getSession: getSession, _authHeaders: authHeaders, _jgetAll: jgetAll,
    _tierStanding: tierStanding, _waitingBreakdown: waitingBreakdown, _courseShare: courseShare, _safePct: safePct,
    _cleanText: cleanText, _collegeDrafts: collegeDrafts, _contactRoster: contactRoster, _dedupeValue: dedupeValue,
    _rosterKey: rosterKey, _shortName: shortName, _fundingFor: fundingFor, _fundingBlockHtml: fundingBlockHtml,
    _collectPrograms: collectPrograms, _applyPriorityOrder: applyPriorityOrder, _programPriorityFor: programPriorityFor,
    _prioritiesAlign: prioritiesAlign, _essProgress: essProgress, _nextEssOutcome: nextEssOutcome, _essMark: essMark,
    _topStrategy: topStrategy, _conditionStep: conditionStep, _stratHtml: stratHtml, _money: money, _apDate: apDate,
    _briefingScenario: briefingScenario, _publishedScenarioOf: publishedScenarioOf, _state: state
  };
})();
