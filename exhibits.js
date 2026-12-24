// exhibits.js — the Exhibits tab: what a MAP exhibit is called, what credit it carries, who could adopt it.
//
// Sam, Open Asks Sheet 147 card 1 (2026-10-31, "merge"): one Exhibits tab in the Catalog Commons replaces
// the Common Exhibit Reference and Exhibit Adoption, and Review is built first; the two tabs stay until
// this one carries everything they show. The card is the mock-up at version 26
// (docs/visuals/2026-10-30-cer-exhibits-redesign-mockup.html) and his words on it (2026-10-30): "I do
// like your 3 categories"; "shouldn't the proposed canonical title always be the focus and the differing
// titles below it in small print"; "call it Local titles"; "chip showing the status of CER step" with a
// hover; "the filters for status could be in the higher cards"; "change Accept to Keep Current Title and
// Change the title to Changed to Proposed Title...but what if we want to edit the proposed title?"; "can
// we shoot to a certain exhibit to set the title using a search bar?"; "When college could adopt chips
// clicked they should open with the courses and Request Quick Adopt links". Lane:
// docs/reference/lanes/cer-procedures.md.
//
// What it reads:
//   kb/exhibits_review.json          the held titles, written nightly by kb/_build_exhibits_review.py
//   kb/exhibits_review_courses.json  the courses behind a could-adopt chip, fetched on the first click
//   kb/exhibits_adoption.json        Exhibit Adoption's per-credential view (Sheet 147 step 3), read with the
//                                    List: what each college articulated, the courses each
//                                    could-adopt college already teaches, the exhibits, the field, the peer median
//   map_links.js                     MAP's verified exhibits and who built each, for Request Quick Adopt
//   kb/status/commons.json           the Commons' row for this reference (key "exhibit"), and the run log it names,
//   kb/status/exhibit.json           read for the List's tiles exactly as commons.js reads them, so the
//                                    two pages show the same figures (Sam, 2026-11-01; see "The Commons' row" below)
//   exhibit_title_students()         students per title: an allowed reviewer only, k=10 applied in the
//                                    database (the student-detail ADR), so this page never holds a count
//                                    under ten. Without a reviewer sign-in the queue keeps the builder's
//                                    order, the most widely articulated title first.
// What it writes, signed in as a reviewer: the CER's own kb_curation rows, _UNCLASSIFIED::<local title>
// with unified_title_assignment and issuing_agency_assignment, exactly as the CER's Unclassified Save
// writes them. The nightly fold adds them to the reference. A conflict's Change to Proposed Title clears
// the saved assignment (the CER's "Keep the reference's title"); re-keying a person-reviewed entry stays
// a session's reviewed change.
//
// The buttons, read from Sam's words: the current title is the exhibit's latest decision (its local title,
// or the title a person saved for a conflict); the proposed title is the box, which he may edit first.
//
// The credential's issuer and training sites (Sheet 147's order, step 2): every credential in the reference, from
// credential_reference_data.js (loaded on the first visit to the List) and the live _CREDENTIAL_REVIEW::
// rows, so a save shows at once. The Credentials view held the editor until 2026-11-03, when the List's side panel
// took it and the view retired (Sam, 2026-11-03: the original views retire once the List does what they do;
// #exhibits/credentials opens the List). Sam, 2026-10-30: "the issuer for an electrician apprentice is the
// national trade union and the training site is the local union school house"; "could be multiple
// training sites"; "would want to be able to set and change both issuer and training site from here".
// The editor's Save writes, under _CREDENTIAL_REVIEW::<credential>, issuing_agency_override and
// training_sites_override (a JSON list of {site, college}, college optional), with training_agency_override
// set to the sites joined, so a reader that takes one trainer (the bake, MAP export, the CER tab) stays
// right. kb/_apply_credential_review.py resolves the two the way resolveSites() does here.
//
// Another look (Sam, 2026-10-31, after his pass through Review): "build an audit process as part of the
// overall procedure to look for opportunities to take another look at exhibits that look the same but
// still have differences and things we can fold and correct". kb/_sweep_exhibit_titles.py writes
// kb/exhibits_sweep.json nightly: cards of titles already in the reference, each with its proposed title,
// why, and the local titles it moves. Change to Proposed Title saves each local title's _UNCLASSIFIED::
// assignment and issuer as Review does, and unified_title_supersedes, the title it replaces: the fold
// re-points a title a person approved only while that title still stands. Keep Current Title saves
// title_sweep_kept, the proposal declined, which the sweep never shows again.
//
// Sam, 2026-10-31, at the last card of his pass, a conflict that would not save: "anything with an ASE cert in
// the title should auto-populate the issuer and allow me to accept it. When I enter text in the issuer or
// trainer box, it should search for text matches for existing items and present option to click with each
// text entry". So a conflict card's Change and Keep save the way Another look does, with
// unified_title_supersedes naming the reviewed title (the fold re-points it only while that title still
// stands); a title that is an ASE certification fills its issuer box with ASE until he types his own (a course
// aligned to a test keeps its college or school, Sam's later word that day); and the issuer
// and training-site boxes offer the names already in the reference (kb/exhibits_review.json's issuers and
// sites, and the credential view's rows once read).
//
// Rules (Sam, 2026-10-31: "can you add a link to a view of all the rules used to suggest or fold exhibit
// titles?"): the view lists every procedure in kb/cer_procedures.json (its words, who set it and when, what
// it settled and held on the last procedures run, kb/cer_procedures_out/latest.json) and Another look's
// rules (kb/exhibits_sweep.json), then the rules sent to the routine. Linked from the views row and from
// Another look's rule filter, at #exhibits/rules.
//
// Rules sent to the routine (Sam, Open Asks Sheet 149 card 2, 2026-10-31, "routine": "Can we, should we be able to run this added
// rule from the Exhibits tab rather than a session? ... Or have an agent run the rule and return the results?").
// Teach a rule's Send to the routine writes a request row, _CER_PROCEDURE_REQUEST::<when>-<tag> with
// cer_procedure_request (his words, the example title, the title it should read and its issuer, as JSON).
// The CPL queue routine's first firing of the night (step 7 of docs/reference/scheduled_sessions.md) builds
// the procedure off in kb/cer_procedures.json, merges it, and writes cer_procedure_built back: the dry run of
// kb/_cer_procedures.py --try and the pull request, or why it could not. Turn on and Discard write
// cer_procedure_switch; the routine's next firing sets the procedure on, or takes it out. An off rule
// changes no answer, so nothing reaches a college until Turn on. The view reads the rows (public, as every
// kb_curation row is) and the store, which says whether a procedure is on. Governance: DR-07.
//
// Loaded by the tab's boot block (both HTMLs, Rule 4). First Light tokens only, words for every control.
(function () {
  "use strict";

  var ROOT_ID = "exhibits-root";
  var DATA_URL = "kb/exhibits_review.json";
  var COURSES_URL = "kb/exhibits_review_courses.json";
  var ADOPTION_URL = "kb/exhibits_adoption.json";
  var SUPABASE_URL = "https://hvuwhnbuahrtptokpqfh.supabase.co";
  var UNCLASS_PREFIX = "_UNCLASSIFIED::";
  var FIELD_TITLE = "unified_title_assignment";
  var FIELD_ISSUER = "issuing_agency_assignment";
  var CRED_DATA = "credential_reference_data.js";
  var CRED_PREFIX = "_CREDENTIAL_REVIEW::";
  var FIELD_CRED_ISSUER = "issuing_agency_override";
  var FIELD_FOLD_RESOLUTION = "issuer_resolution";  // a fold's issuer decision (#3116, issuer_resolution.js)
  var FIELD_CRED_TRAINER = "training_agency_override";
  var FIELD_CRED_SITES = "training_sites_override";
  var FIELD_CRED_SUBJ = "subj_override";       // the Common SUBJ the Catalog's editor or the subject fill stored
  /* A credential's cross-referenced common subjects (Sam, 2026-12-07 5:49 AM PT: tag the sheet metal exhibits with
     plumbing too): a JSON array of common subject codes beside subj_override, loaded by
     kb/_exhibit_common_subjects_load.py --filing dec7_2026-12-07. Additive: search and the Common SUBJ filter find a
     credential by it and the row shows it as a secondary chip, but listSubj() and every subject count read the primary
     alone. */
  var FIELD_CRED_XREF = "cross_ref_subjects";
  // The CIP sector(s) a stored filing set, beside subj_override (Exhibits production filing, note 3 of 3, Sam
  // 2026-12-04 5:03 PM PT; kb/_exhibit_cip_fill.py): two-digit codes joined by "; ", and the words that say where
  // they came from. Read before the sector kb/exhibits_adoption.json derives; a hint, never a gate or a filter.
  var FIELD_CRED_CIP = "cip_override";
  var FIELD_CRED_CIP_SOURCE = "cip_source";
  // The List view (Sam, 2026-11-01): a title edited there saves the rename field the reference already reads
  // (credential_reference.js: display-only until the daily dry-run projects it and the reviewed apply re-keys).
  var FIELD_CRED_TITLE = "unified_title_override";
  /* A fold into an existing credential: the rename apply merges only when this names the exact target. */
  var FIELD_MERGE_CONFIRM = "unified_title_merge_confirm";
  // A credential family (Sam, 2026-11-11: each ASE bundle stays its own title and carries the family).
  var FIELD_CRED_FAMILY = "credential_family";
  // Your flag (Sam, 2026-11-01: "a flag for any row that persists until I clear it"): one row per credential, the
  // value the time it was set; clearing writes "" (an upsert, never a delete, so a refused write cannot pass as done).
  var FIELD_LIST_FLAG = "list_flag";
  /* The group a reviewer keeps a credential in under the AI sort (Sam, 2026-11-01: "establish the groups and be able to
     move exhibits out and into more appropriate groups where needed"): the group's name. NO_GROUP takes the credential
     out of every group; "" hands it back to the night's sort. The view lays these over the nightly order, so a kept group
     and a moved title hold through every rebuild. */
  var FIELD_LIST_GROUP = "exhibit_group";
  var NO_GROUP = "_NO_GROUP";
  // Re-analyze my changes: one request row a press, worked by the CPL queue routine (scheduled_sessions step 9).
  var REANALYSIS_PREFIX = "_EXHIBIT_REANALYSIS::";
  var FIELD_REANALYSIS = "exhibit_reanalysis_request";
  var COLLISIONS_URL = "kb/cred_rename_dryrun/collisions.json";
  /* The AI sort's order, built daily by kb/_build_exhibits_ai_sort.py (Sam, 2026-11-01: "sort the list based on your
     understanding of the exhibits (like with like in an alpha-like order)"). */
  var AI_SORT_URL = "kb/exhibits_ai_sort.json";
  /* The Fact Sheet's statewide credentials, from MAP's CCC Collaborative rows: the List's Basis column reads it. */
  var STATEWIDE_RECS = "fact-sheet/statewide_recs.js";
  /* Which certs each canonical title holds, by the industry credential catalog's ids (kb/_build_exhibit_cert_links.py;
     Sam, 2026-11-01: "a separate canonical list of just our certs, apart from how they might be bundled"). */
  var CERT_LINKS_URL = "kb/exhibit_cert_links.json";
  /* The read-only side by side (S678, COBIx's item 7; exhibits/ask-sky-side-by-side.md on #3464): one row per MAP
     exhibit with its local title (never edited), its canonical title, the official source and its CPL type, built by
     kb/_build_side_by_side.py and read the first time a person opens the view. It writes nothing. */
  var EXH_SBS_URL = "kb/exhibit_side_by_side.json";
  var EXH_SBS = { data: null, loading: null, failed: "", open: {} };
  function exhSbsLoad(redraw) {
    if (EXH_SBS.data || EXH_SBS.loading) return;
    EXH_SBS.failed = "";
    EXH_SBS.loading = fetch(EXH_SBS_URL, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error(EXH_SBS_URL + " answered " + r.status);
      return r.json();
    }).then(function (d) { EXH_SBS.data = d || {}; EXH_SBS.loading = null; redraw(); },
      function (e) { EXH_SBS.failed = String((e && e.message) || e); EXH_SBS.loading = null; redraw(); });
  }
  function exhSbsSource(x) {
    var parts = [];
    if (x.o && x.o.length) parts.push(x.o.map(function (c) { return c[0] + (c[1] ? ", issued by " + c[1] : ""); }).join("; ") + ".");
    else if (x.n) parts.push("The official certification name is not on file.");
    if (x.oc && x.oc.length && !(x.o && x.o.length)) {
      var list = x.oc.slice(0, 3).join("; ") + (x.oc.length > 3 ? "; and " + (x.oc.length - 3) + " more" : "");
      parts.push((x.k === "cert-based" ? "It articulates to " : "Official course: ") + list + ".");
    }
    if (!parts.length) parts.push("No official source on file.");
    if (x.a) parts.push(x.a);
    return parts.join(" ");
  }
  function exhSbsType(x) {
    if (!x.t) return "No CPL type on the record or in the exhibit id";
    return x.t + (x.k ? ", " + x.k : "") + (x.ts === "id" ? " (read from the exhibit id; MAP's type is not on the record)" : "");
  }
  /* rows: [{ id, title }] in the order the view holds them; proposed: the Review card's proposed name, when there is one. */
  function exhSbsBody(rows, label, proposed) {
    if (EXH_SBS.failed) return [el("p", { cls: "exh-muted exh-small", text: "The side by side file (" + EXH_SBS_URL + ") did not arrive: " + EXH_SBS.failed + ". Close the view and open it again to try once more." })];
    if (!EXH_SBS.data) return [el("p", { cls: "exh-muted exh-small", text: "Reading the side by side file…" })];
    var by = EXH_SBS.data.exhibits || {};
    var cols = [["MAP exhibit", 14], ["Local title, as the college entered it", 22], [proposed ? "Proposed canonical title" : "Canonical title", 18],
      ["Official source", 30], ["CPL type", 16]];
    var body = el("tbody", null, rows.map(function (m) {
      var x = by[m.id] || {};
      return el("tr", null, [
        el("td", null, [el("a", { href: mapUrl(m.id), target: "_blank", rel: "noopener", cls: "exh-pn-id", text: m.id, "aria-label": m.id + " in MAP (opens a new tab)" })]),
        el("td", { text: m.title || x.l || "" }),
        el("td", { text: proposed || x.c || "Not under a canonical title in the file" }),
        el("td", { text: exhSbsSource(x) }),
        el("td", { text: exhSbsType(x) })
      ]);
    }));
    return [el("div", { cls: "exh-sbs-wrap", role: "region", tabindex: "0", "aria-label": label }, [
      el("table", { cls: "exh-sbs-table" }, [el("colgroup", null, cols.map(function (c) { return el("col", { style: "width:" + c[1] + "%" }); })),
        el("thead", null, [el("tr", null, cols.map(function (c) { return el("th", { scope: "col", text: c[0] }); }))]), body])])];
  }
  var IN_REF = "In the reference";
  var MAP_PAGE = "https://cpldashboardcccco.azurewebsites.net/insights/exhibit-courses";
  var MAP_VIEW = "&View=Non-Military";
  var CHIP_MAX = 10;
  var CONFLICT = "Conflict with the reference";
  var STEPS = ["Proposed", "Wording check", "Two issuers", CONFLICT];
  var SWEEP = "Another look";
  var SWEEP_URL = "kb/exhibits_sweep.json";
  /* The titles beside a Review card and the rename batch (kb/_build_exhibits_related.py; Sam, 2026-11-11). */
  var RELATED_URL = "kb/exhibits_related.json";
  /* The Same subject list beside a Review card (kb/_build_exhibits_review.py; Sam, 3:16 PM PT 2026-11-18). */
  var SUBJECTS_URL = "kb/exhibits_review_subjects.json";
  var RENAME = "Rename batch";
  var RENAMED = "Renamed titles";
  /* A rename batch row skipped: the proposal declined, so the batch does not offer it again. */
  var FIELD_RENAME_KEPT = "cert_rename_kept";
  var FIELD_SUPERSEDES = "unified_title_supersedes";
  var FIELD_KEPT = "title_sweep_kept";
  var ASE_ISSUER = "National Institute for Automotive Service Excellence (ASE)";
  /* The certification itself opens with ASE (ASE A8 — Engine Performance). A course aligned to a test names it in
     parentheses and keeps its college or school as issuer (Sam, 2026-10-31: "Agree on your call on the college as
     issuer"). */
  var ASE_CERT_TITLE = /^\s*(?:ASE\b|Automotive Services? Excellence\b|National Institute for Automotive Service Excellence\b)/i;
  /* The certification named the way Sam ruled on 2026-11-11 (kb/cert_naming.py): its official name first, its code in
     parentheses, "Medium/Heavy Truck Parts Specialist (ASE P1)". The title carries the credential's issuer, ASE (his
     ruling 1 on #3110 the same day, which replaced "keep the college as issuer on the P1 title"); the college that
     gives the credit by its own exam shows on its local exhibit, as that exhibit's assessor. */
  var ASE_CERT_FORM = /\(ASE\s+(?:[A-Z]\d|xEV)\)\s*$/;
  var OPTS_MAX = 8;
  var REQ_PREFIX = "_CER_PROCEDURE_REQUEST::";
  var FIELD_REQ = "cer_procedure_request";
  var FIELD_BUILT = "cer_procedure_built";
  var FIELD_SWITCH = "cer_procedure_switch";
  var PROCEDURES_URL = "kb/cer_procedures.json";
  var PROC_REPORT_URL = "kb/cer_procedures_out/latest.json";
  var PR_BASE = "https://github.com/CPL-Initiative/cpl-project-tracker/pull/";
  var ROUTINE_WHEN = "The CPL queue routine's first run of the night, at 10:12 PM Pacific";
  /* What each CER step means, in a sentence or two (the chip's hover; the mock-up's words). */
  var TIPS = {
    "": "Every held title, most students first.",
    "Proposed": "A rule or the classifier suggested a title, but not surely enough to save it. It waits for a person to keep, change or edit it.",
    "Wording check": "The suggested title is likely right, but a word in it failed a quality check: a leftover course code, a dangling word or a method word. A person confirms it.",
    "Two issuers": "The suggested title would join this exhibit to a credential the reference gives another issuer. A person decides whether they are one credential or two.",
    "Saved, not folded": "A person or a rule saved the title. The nightly run adds it to the reference, and no one needs to act.",
    "In the reference": "Settled. The exhibit sits under its canonical credential, and the tabs and public pages show that name.",
    "Conflict with the reference": "The title saved for this exhibit disagrees with one a person already approved. The nightly run never overwrites a person's decision, so it waits for you.",
    "Rename batch": "Titles in the reference that are not named the way certifications now are: the official name first, the code in parentheses. Nothing is renamed until you approve the batch.",
    "Another look": "Titles already in the reference that still differ from their neighbors: an ASE test to name, Roman numerals, a language level, a course number left in, a level that disagrees, or two titles to combine. Built nightly."
  };

  var state = {
    data: null, error: null, filter: "", cur: 0,
    students: null, studentsWord: "", total: null,
    done: {}, decidedHere: {}, reviewReadErr: "", reviewReading: false, reviewSettled: {}, note: "", courses: null, coursesErr: false, drafts: {}, teachDraft: "",
    // Back (Sam, 2026-10-31): the cards decided or skipped this visit, newest last, as {raw, saved}.
    history: [], bulkAsk: false, bulkBusy: false,
    // Previous and Next move through the cards without writing anything (Sam, 2026-11-22: "a navigation method to advance
    // forward and back without changing any data"): fwd holds the cards Previous stepped back over, newest last.
    fwd: [],
    // Changes this visit (Sam, 2026-11-22: "show a simple list of all session before and after changes at the bottom of
    // the view"), oldest first: {raw, proposed, saved, issuer, choice, sites, at, undone}. A visit's, never stored.
    log: [], credPanel: null, siteMoves: {},
    teach: false, openCollege: null, showAllArt: false, showAllCould: false, showUnder: false,
    view: "list",
    // Rules sent to the routine: the request rows grouped by request, and the procedures store.
    rq: { rows: null, store: null, report: null, error: null, busy: "", note: "" },
    // Public requests to prioritize a credential (Sam, Sheet 162): the Credential Catalog's statewide route, read here.
    pq: { rows: null, error: null, loading: null },
    // Credentials the public added (Sam, 2026-11-06: "yes, build the add your credential route"), decided here.
    cs: { rows: null, error: null, loading: null, busy: "", note: "", mergeFor: "" },
    // Another look: the sweep's cards, decided this visit by card id.
    sw: { data: null, error: null, rule: "", cur: 0, done: {}, saved: {}, drafts: {}, issuers: {}, history: [], bulkAsk: false, bulkBusy: false,
      batchMode: false, batch: null },
    cs: { rows: null, error: null, loading: null, overlay: {}, overlayOk: null,
          drafts: {},
          adopt: null, adoptErr: false, open: null, links: null },
    // Related titles and the rename batch: the file, its titles indexed, and this visit's edits and decisions.
    rel: { data: null, error: null, idx: [], by: {}, all: null, plans: null, act: null, folded: {} },
    // Same subject: the subjects file, read once on the first card that names a subject, and the card showing all.
    ss: { data: null, error: null, loading: null, all: null },
    // The files a title's details read beside a Review card (Sam, 2026-11-12 and 2026-11-21), read once.
    cd: { ready: false, loading: null, err: "", byId: {}, byCourse: {}, topmap: {}, byTitle: {}, members: {}, colleges: [], recs: null },
    det: {},   /* the titles whose details are open beside a Review card, by key; a visit's, never stored */
    rb: { drafts: {}, skip: {}, done: {}, ask: false, busy: false, students: null, studentsWord: "" },
    // The Commons' row and its run log, read fresh each visit (commonsFresh()).
    cm: null
  };

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === "text") e.textContent = attrs[k];
      else if (k === "cls") e.className = attrs[k];
      else e.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    }
    (kids || []).forEach(function (c) {
      if (c != null) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return e;
  }
  function word(text, onClick, attrs) {
    var b = el("button", Object.assign({ type: "button", cls: "exh-w" }, attrs || {}), [text]);
    b.addEventListener("click", onClick);
    return b;
  }
  function fmt(n) { return n == null ? "" : Number(n).toLocaleString("en-US"); }
  /* A time a reader sees, in Pacific time: "2026-10-31T19:47:00Z" -> "Oct 31, 2026, 12:47 PM PT". A bare date, or a
     value that is no time, reads as given. */
  function stamp(v) {
    var s = String(v || "");
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(s)) return s;
    var d = new Date(/(Z|[+-]\d\d:?\d\d)$/.test(s) ? s : s + "Z");
    if (isNaN(d.getTime())) return s;
    try {
      return d.toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", month: "short", day: "numeric", year: "numeric" }) + ", "
        + d.toLocaleTimeString("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit" }) + " PT";
    } catch (e) { return s.slice(0, 16).replace("T", " ") + " UTC"; }
  }
  /* A stamp a reader sees, in Pacific time and words: "8:53 AM PT on November 19" (#3566 item 6: the UTC stamp). */
  function ptStamp(v) {
    var d = new Date(v || "");
    if (!v || isNaN(d.getTime())) return "";
    try {
      return d.toLocaleTimeString("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit" }) + " PT on "
        + d.toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", month: "long", day: "numeric" });
    } catch (e) { return stamp(v); }
  }
  function pct(n, of) { return of ? Math.round(1000 * n / of) / 10 : 0; }
  function college(i) { return ((state.data && state.data.colleges) || [])[i] || ""; }
  function shortName(name) {
    return typeof window.cplCollegeShort === "function" ? (window.cplCollegeShort(name) || name) : name;
  }
  function shortList(idx) {
    var names = (idx || []).map(function (i) { return shortName(college(i)); }).filter(Boolean);
    if (!names.length) return "";
    if (names.length === 1) return names[0];
    if (names.length === 2) return names[0] + " and " + names[1];
    if (names.length === 3) return names[0] + ", " + names[1] + " and " + names[2];
    return names[0] + ", " + names[1] + " and " + (names.length - 2) + " more";
  }
  /* The one MAP address is map_links.js's (CPL_MAP_LINKS.url), which COBI loads first; MAP_PAGE and MAP_VIEW are its
     copy for a page without it, held equal by tests/exhibits.test.js. */
  function mapUrl(id) {
    var L = typeof window !== "undefined" && window.CPL_MAP_LINKS;
    return L && typeof L.url === "function" ? L.url(id) : MAP_PAGE + "?Exhibit=" + encodeURIComponent(id) + MAP_VIEW;
  }
  function whoBuilt(h) { return h.colleges && h.colleges.length ? h.colleges : h.art; }
  /* The name source's level in words (kb/_build_exhibits_review.py name_source): strong, the issuer's own page; partial, a
     sibling exhibit carries it; limited, anything else, including a record whose source is missing or unreadable. Only a
     record the builder marked (an official name or a title in use) gets a line. */
  var NAME_SOURCE_WORDS = { strong: "the issuer's own page names it", partial: "another exhibit in the reference carries it",
    limited: "no issuer page or other exhibit names it yet" };
  function nameSourceLevel(src) {
    var lv = src && typeof src === "object" ? src.level : "";
    return Object.prototype.hasOwnProperty.call(NAME_SOURCE_WORDS, lv) ? lv : "limited";
  }
  function seriesLine(h) {
    var list = (h && Array.isArray(h.series_aliases) ? h.series_aliases : []).filter(function (s) { return typeof s === "string" && s; });
    if (!list.length) return null;
    return el("p", { cls: "exh-muted exh-small exh-series", text: "Exam series: " + list.join(", ")
      + (list.length === 1 ? ", kept as a search alias" : ", kept as search aliases") });
  }
  function nameSourceLine(h) {
    if (!h || !("name_source" in h)) return null;
    var src = h.name_source, lv = nameSourceLevel(src);
    var url = lv === "strong" && src && /^https?:\/\//i.test(src.url || "") ? src.url : "";
    return el("p", { cls: "exh-muted exh-small exh-name-source" }, ["Name source: " + lv + ", " + NAME_SOURCE_WORDS[lv] + ".",
      url ? " " : null, url ? el("a", { href: url, target: "_blank", rel: "noopener", text: "Open the issuer's page" }) : null]);
  }
  /* The issuer a title brings with it: an ASE certification's title names ASE, ahead of the proposal's issuer;
     what a person typed in the box wins over both. */
  function aseIssuer(title) { return ASE_CERT_TITLE.test(title || "") || ASE_CERT_FORM.test(title || "") ? ASE_ISSUER : ""; }
  function issuerFor(title, issuer) { return aseIssuer(title) || issuer || ""; }

  /* ── names to pick from: the issuers and training sites already in the reference ── */
  function nameOptions(kind) {
    var seen = {}, out = [];
    function add(v) {
      v = String(v == null ? "" : v).replace(/\s+/g, " ").trim();
      var k = v.toLowerCase();
      if (v && !seen[k]) { seen[k] = true; out.push(v); }
    }
    var d = state.data || {}, ov = state.cs.overlay || {};
    (d[kind] || []).forEach(add);
    if (kind === "issuers") {
      add(ASE_ISSUER);
      (d.held || []).forEach(function (h) { add(h.issuer); });
      (state.cs.rows || []).forEach(function (r) { add(r.issuer); (r.issuers || []).forEach(add); });
      Object.keys(ov).forEach(function (t) { add(ov[t].issuer); });
    } else {
      (d.held || []).forEach(function (h) { (h.trainers || []).forEach(function (t) { add(String(t).replace(/ \([^)]*\)$/, "")); }); });
      (state.cs.rows || []).forEach(function (r) { add(r.trainer); (credCurrent(r).sites || []).forEach(function (x) { add(x.site); }); });
    }
    return out;
  }
  /* The names holding what was typed: a match at the start of a word first, then the rest, A to Z. */
  function nameMatches(options, typed, max) {
    var q = String(typed || "").replace(/\s+/g, " ").trim().toLowerCase();
    if (q.length < 2) return [];
    var starts = [], inside = [];
    options.forEach(function (o) {
      var l = o.toLowerCase(), i = l.indexOf(q);
      if (i < 0 || l === q) return;
      (i === 0 || /[\s(\/-]/.test(l.charAt(i - 1)) ? starts : inside).push(o);
    });
    function az(a, b) { return a.toLowerCase() < b.toLowerCase() ? -1 : 1; }
    return starts.sort(az).concat(inside.sort(az)).slice(0, max || OPTS_MAX);
  }
  /* A list of matching names under a box, one word each, redrawn as the box is typed in; a click fills the box. */
  function suggest(input, kind, onPick) {
    var id = input.id + "-opts";
    var list = el("ul", { cls: "exh-opts", id: id, "aria-label": kind === "issuers" ? "Issuers in the reference" : "Training sites in the reference" });
    list.hidden = true;
    input.setAttribute("aria-controls", id);
    function close() { list.hidden = true; }
    function draw() {
      while (list.firstChild) list.removeChild(list.firstChild);
      var hits = nameMatches(nameOptions(kind), input.value);
      hits.forEach(function (t, k) {
        var b = el("button", { type: "button", cls: "exh-opt" }, [t]);
        b.addEventListener("mousedown", function (e) { e.preventDefault(); });
        b.addEventListener("click", function () { input.value = t; close(); if (onPick) onPick(t); input.focus(); });
        b.addEventListener("keydown", function (e) {
          var bs = list.querySelectorAll("button");
          if (e.key === "ArrowDown" && bs[k + 1]) { e.preventDefault(); bs[k + 1].focus(); }
          else if (e.key === "ArrowUp") { e.preventDefault(); (bs[k - 1] || input).focus(); }
          else if (e.key === "Escape") { e.preventDefault(); close(); input.focus(); }
        });
        list.appendChild(el("li", null, [b]));
      });
      list.hidden = !hits.length;
    }
    input.addEventListener("input", draw);
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" && !list.hidden) { e.preventDefault(); var f = list.querySelector("button"); if (f) f.focus(); }
      else if (e.key === "Escape") close();
    });
    input.addEventListener("blur", function () {
      setTimeout(function () { if (!list.contains(document.activeElement) && document.activeElement !== input) close(); }, 150);
    });
    return list;
  }

  /* ── the queue ── */
  function studentsOf(h) { return state.students ? state.students[h._i] : null; }
  /* Could adopt names a college only with a course behind it: the aligned identity's, else one mapped to the
     proposed credential (the builder's courses_key). A file built before 2026-10-31 carried Exhibit Adoption's
     TOP and C-ID overlap as a fallback, off every screen since Sam's ruling of 2026-09-24 (Rule 7): never shown. */
  function coursesKey(h) { return h.courses_key || (h.same ? h.aligned_id : ""); }
  function couldOf(h) { return coursesKey(h) ? h.could || [] : []; }
  /* Most students first: a count of ten or more by its size, then the cells under ten, then none. */
  function rank(h) {
    var s = studentsOf(h);
    if (!s) return -1;
    if (s.suppressed) return 5;
    return s.students || 0;
  }
  function shown() {
    if (!state.data) return [];
    var list = state.data.held.filter(function (h) {
      return !state.done[h.raw] && (!state.filter || h.step === state.filter);
    });
    if (state.students) {
      list = list.slice().sort(function (a, b) { return rank(b) - rank(a) || a._i - b._i; });
    }
    return list;
  }
  function stepCount(step) {
    if (!state.data) return 0;
    return state.data.held.filter(function (h) { return !state.done[h.raw] && (!step || h.step === step); }).length;
  }
  /* The held titles, one list (Sam's Commons review, 2026-12-02: the Priority List and the Review tab said 7 while the
     held view's top line said 4). A held title is a card of the review file a person has not decided, conflicts apart
     (they wait in their own list): the rule commons_front.js heldLive counts for the Priority List. Every count of
     held titles on this tab reads this list, and the held view lists its titles. */
  function heldTitles() {
    if (!state.data) return [];
    return state.data.held.filter(function (h) { return !state.done[h.raw] && h.step !== CONFLICT && h.step !== SWEEP; });
  }

  /* ── reads ── */
  function load() {
    return fetch(DATA_URL, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) {
        (d.held || []).forEach(function (h, i) { h._i = i; });
        state.data = d; state.error = null;
        return reconcileReview(d);
      })
      .catch(function (e) { state.error = String(e && e.message || e); state.data = null; });
  }
  /* The review file is built nightly, so a title someone saved since then is still in it, and a reload showed the card
     again (#3223, Sam 2026-11-13: "the reanalysis does know I just relied on them and then brings them back
     endlessly"). The saves are on kb_curation under _UNCLASSIFIED::<raw MAP title>: a card whose raw title carries a
     unified_title_assignment is decided and leaves the queue. A clear deletes the row, so a cleared title stays open.
     A conflict card is a saved title by definition, so it leaves only for a save later than the file (a re-pick
     sends its own reviewed_at). Until the read answers the queue shows no card; a failed read leaves the file's
     cards, says so, and turns off every control that saves a title (one could overwrite a save it cannot see).
     Read on load, on each return to the tab and each time the browser tab comes back into view, one read at a time;
     a clear one of those reads finds reopens a card an earlier read settled. A conflict card exists only because of a
     saved title, so for it no row, or an empty one, is the decision (a clear); for every other step no row means
     open. A read that does not answer within REVIEW_TIMEOUT_MS fails like any other, and a later return starts a
     fresh one; an answer that arrives after that is dropped. */
  var REVIEW_CHUNK = 40, REVIEW_PAGE = 1000, REVIEW_TIMEOUT_MS = 20000, reviewRead = null, reviewGen = 0;
  function reconcileReview(d) {
    if (reviewRead) return reviewRead;
    state.reviewReadErr = "";
    var held = ((d && d.held) || []).filter(function (h) { return h.raw; });
    if (!held.length) return Promise.resolve();
    var key = anonKey();
    if (!key) { state.reviewReadErr = "COBI could not be reached from this page"; return Promise.resolve(); }
    var built = Date.parse(d.written_at || "") || 0, byRaw = {}, gen = ++reviewGen, timer = null;
    held.forEach(function (h) { byRaw[h.raw] = h; });
    var raws = Object.keys(byRaw), chunks = [];
    for (var i = 0; i < raws.length; i += REVIEW_CHUNK) chunks.push(raws.slice(i, i + REVIEW_CHUNK));
    // Range-paged (Rule 10 b), and any chunk that fails fails the whole read, which leaves every card standing.
    function page(url, from, acc) {
      return fetch(url, { headers: { "apikey": key, "Range-Unit": "items", "Range": from + "-" + (from + REVIEW_PAGE - 1) } })
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function (rows) {
          rows = rows || [];
          acc = acc.concat(rows);
          return rows.length < REVIEW_PAGE ? acc : page(url, from + REVIEW_PAGE, acc);
        });
    }
    function readAll() {
      // A title the browser cannot encode throws here, inside the promise, so it fails the read and nothing else.
      return Promise.all(chunks.map(function (c) {
        var quoted = c.map(function (r) { var i = UNCLASS_PREFIX + r; return encodeURIComponent('"' + i.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"'); });
        return page(SUPABASE_URL + "/rest/v1/kb_curation?select=course_id,field,value,reviewed_at&field=eq." + FIELD_TITLE
          + "&course_id=in.(" + quoted.join(",") + ")&order=course_id.asc", 0, []);
      }));
    }
    var late = new Promise(function (resolve, reject) {
      timer = setTimeout(function () { reject(new Error("no answer in " + Math.round(REVIEW_TIMEOUT_MS / 1000) + " seconds")); }, REVIEW_TIMEOUT_MS);
    });
    state.reviewReading = true;
    reviewRead = Promise.race([Promise.resolve().then(readAll), late]).then(function (parts) {
      if (gen !== reviewGen) return;
      var row = {};
      parts.forEach(function (rows) {
        rows.forEach(function (r) {
          var id = r.course_id || "";
          if (r.field === FIELD_TITLE && id.indexOf(UNCLASS_PREFIX) === 0) row[id.slice(UNCLASS_PREFIX.length)] = r;
        });
      });
      held.forEach(function (h) {
        var r = row[h.raw], v = r ? String(r.value || "").trim() : "";
        var settled = h.step === CONFLICT ? (!v || (Date.parse(r.reviewed_at || "") || 0) > built) : !!v;
        if (!settled) {
          /* Each read rebuilds what the reads settled (COBIx on #3260): a title an earlier read settled and someone
             has since cleared, in another browser tab or session, reopens its card without a reload. A card decided
             on this page stays decided; Back is how this page reopens one. */
          if (state.reviewSettled[h.raw] && !state.decidedHere[h.raw]) {
            delete state.reviewSettled[h.raw]; delete state.done[h.raw];
            if ("_fileSaved" in h) { h.saved = h._fileSaved; delete h._fileSaved; }
          }
          return;
        }
        state.done[h.raw] = true; state.reviewSettled[h.raw] = true;
        if (v && h.saved !== v) {  // shown as saved, never the stale proposal (COBIx, #3260)
          if (!("_fileSaved" in h)) h._fileSaved = h.saved;
          h.saved = v;
        }
      });
    }).catch(function (e) { if (gen === reviewGen) state.reviewReadErr = String(e && e.message || e); })
      .then(function () {
        clearTimeout(timer);
        if (gen === reviewGen) { state.reviewReading = false; reviewRead = null; }
      });
    return reviewRead;
  }
  /* The file's tiles less the cards a saved title has settled since it was built (#3223): a settled title is named,
     and leaves the held cards the Aligned course tile counts. */
  function settledCount() {
    return ((state.data && state.data.held) || []).filter(function (h) { return state.reviewSettled[h.raw] && h.step !== CONFLICT; }).length;
  }
  /* Saved and not yet folded: the file's count and every title saved since it was built (#3223). */
  function savedNotFolded() {
    return ((state.data && state.data.tiles && state.data.tiles.saved_not_folded) || 0) + settledCount();
  }
  function namesNow(t) {
    if (!t.names) return null;
    var k = Math.min(settledCount(), t.names.waiting || 0);
    return { n: (t.names.n || 0) + k, of: t.names.of, waiting: (t.names.waiting || 0) - k };
  }
  function alignedNow(d) {
    var t = (d.tiles || {}).aligned, gone = (d.held || []).filter(function (h) { return state.reviewSettled[h.raw]; });
    if (!t) return { n: null, of: null };
    return { n: t.n - gone.filter(function (h) { return h.course; }).length, of: t.of - gone.length };
  }
  /* Why a control that saves a Review title is off, or "": the saved titles are unread, or not read yet. */
  function reviewSaveOff() {
    if (state.reviewReading) return "Saving waits until the saved titles are read.";
    if (state.reviewReadErr) return "Saving a title is off: the titles saved since the file was built could not be read, and a save could replace one. Reload to read them.";
    return "";
  }
  function session() {
    var S = window.CPL_SESSION;
    if (!S || typeof S.ensureFresh !== "function") return Promise.resolve(null);
    return Promise.resolve(S.ensureFresh()).then(function (s) { return s && s.access_token ? s : null; })
      .catch(function () { return null; });
  }
  function headers(sess, extra) {
    var h = { "apikey": anonKey(), "Authorization": "Bearer " + sess.access_token, "Content-Type": "application/json" };
    for (var k in (extra || {})) h[k] = extra[k];
    return h;
  }
  function anonKey() {
    var S = window.CPL_SESSION;
    var h = S && typeof S.authHeaders === "function" ? S.authHeaders() : null;
    return (h && h.apikey) || "";
  }
  /* Students per title, from the reviewer-only function; each title's exhibits counted together, and
     every held exhibit together under "*" for the Students waiting tile. */
  function loadStudents() {
    if (!state.data) return Promise.resolve();
    return session().then(function (sess) {
      if (!sess) { state.students = null; state.total = null; state.studentsWord = "signin"; return; }
      var keys = [], ids = [];
      state.data.held.forEach(function (h) {
        // A title settled since the build waits on no one: it stays out of Students waiting (#3223).
        (h.ids || []).forEach(function (id) { keys.push(String(h._i)); ids.push(id); if (!state.reviewSettled[h.raw]) { keys.push("*"); ids.push(id); } });
      });
      return fetch(SUPABASE_URL + "/rest/v1/rpc/exhibit_title_students", {
        method: "POST", headers: headers(sess), body: JSON.stringify({ p_keys: keys, p_ids: ids })
      }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function (rows) {
          if (!rows.length && ids.length) { state.students = null; state.studentsWord = "refused"; return; }
          var by = {};
          rows.forEach(function (row) {
            if (row.key === "*") state.total = row;
            else by[row.key] = { students: row.students, suppressed: !!row.suppressed };
          });
          state.data.held.forEach(function (h) {
            if (!by[h._i]) by[h._i] = { students: 0, suppressed: false };
          });
          state.students = by; state.studentsWord = "ok"; state.cur = 0;
        })
        .catch(function () { state.students = null; state.studentsWord = "error"; });
    });
  }
  function loadSweep() {
    return fetch(SWEEP_URL, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) { state.sw.data = d; state.sw.error = null; return reconcileSweep(d); })
      .catch(function (e) { state.sw.data = null; state.sw.error = String(e && e.message || e); });
  }
  /* The sweep is built nightly, so a card someone kept or changed since then is still in the file (COBIx on #2923).
     Its saves are on kb_curation: a card whose local titles carry a keep, or a fold off its current title, written
     after the sweep was built is decided, and leaves the queue and the batch. A failed read leaves the file's cards. */
  function reconcileSweep(d) {
    var key = anonKey(), cards = (d && d.cards) || [], since = d && d.generated_at;
    if (!key || !cards.length || !since) return Promise.resolve();
    var byId = {};
    cards.forEach(function (c) { (c.locals || []).forEach(function (l) { byId[UNCLASS_PREFIX + l.raw] = c; }); });
    var ids = Object.keys(byId);
    if (!ids.length) return Promise.resolve();
    var quoted = ids.map(function (i) { return encodeURIComponent('"' + i.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"'); });
    var url = SUPABASE_URL + "/rest/v1/kb_curation?select=course_id,field,value,reviewed_at"
      + "&field=in.(" + [FIELD_KEPT, FIELD_SUPERSEDES].join(",") + ")"
      + "&reviewed_at=gt." + encodeURIComponent(since)
      + "&course_id=in.(" + quoted.join(",") + ")";
    return fetch(url, { headers: { "apikey": key, "Range-Unit": "items", "Range": "0-999" } })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (rows) {
        (rows || []).forEach(function (row) {
          var c = byId[row.course_id];
          if (!c) return;
          if (row.field === FIELD_KEPT || (row.field === FIELD_SUPERSEDES && row.value === c.current)) state.sw.done[c.id] = true;
        });
        state.sw.readErr = "";
      })
      // The file's cards stand, and the view says so: a card decided since the build may show again (#3228).
      .catch(function (e) { state.sw.readErr = String(e && e.message || e); });
  }
  function sweepRule(id) {
    var rules = (state.sw.data && state.sw.data.rules) || [];
    for (var i = 0; i < rules.length; i++) if (rules[i].id === id) return rules[i];
    return { id: id, label: id, tip: "" };
  }
  /* The batch (Sam's Commons rulings, 2026-11-08, #2921 item 2): the Commons' Start opens #exhibits/another-look/batch,
     the first six open cards, fixed for the visit, decided one by one with no bulk acceptance, then a stop. */
  var BATCH_MAX = 6;
  function sweepShown(rule) {
    var d = state.sw.data;
    if (!d) return [];
    if (state.sw.batchMode) {
      if (!state.sw.batch) state.sw.batch = (d.cards || []).filter(function (c) { return !state.sw.done[c.id]; }).slice(0, BATCH_MAX).map(function (c) { return c.id; });
      return (d.cards || []).filter(function (c) { return state.sw.batch.indexOf(c.id) >= 0 && !state.sw.done[c.id]; });
    }
    var r = rule == null ? state.sw.rule : rule;
    return (d.cards || []).filter(function (c) { return !state.sw.done[c.id] && (!r || c.rules[0] === r); });
  }
  function loadCourses() {
    if (state.courses || state.coursesErr) return Promise.resolve();
    return fetch(COURSES_URL, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) { state.courses = d; })
      .catch(function () { state.coursesErr = true; });
  }

  /* Rules sent to the routine: every _CER_PROCEDURE_REQUEST:: row (a handful; one page) and the store. */
  function parseJson(v) {
    if (v == null || v === "") return null;
    if (typeof v === "object") return v;
    try { return JSON.parse(v); } catch (e) { return null; }
  }
  /* Public requests to prioritize a credential's review (Sam, Open Asks Sheet 162, 2026-11-06: "a public request to
     prioritize review of a credential ... without promising any one person that we would evaluate their credential").
     The Credential Catalog's panel writes credential_priority_requests through one INSERT-only function; the team reads
     the rows here, behind the phrase or a reviewer sign-in (the table has no public policy), grouped by credential, most
     asked first. The count is the signal for what to work on next; no reply is owed, and an email a requester left stays
     a count here, never a column. */
  var PQ_URL = SUPABASE_URL + "/rest/v1/credential_priority_requests?select=credential,issuer,college,email,note,source,status,created_at&order=created_at.desc";
  function loadRequests() { return Promise.all([loadPq(), loadSubmissions()]); }
  function loadPq() {
    if (state.pq.loading) return state.pq.loading;
    state.pq.loading = session().then(function (sess) {
      var S = window.CPL_SESSION;
      var h = S && typeof S.authHeaders === "function" ? S.authHeaders({ "Range-Unit": "items", "Range": "0-999" }) : null;
      if (!h) throw new Error("no session");
      if (window.CPL_TEAM_PHRASE && typeof window.CPL_TEAM_PHRASE.decorateHeaders === "function") window.CPL_TEAM_PHRASE.decorateHeaders(h, sess);
      return fetch(PQ_URL, { headers: h });
    })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (rows) { state.pq.rows = Array.isArray(rows) ? rows : []; state.pq.error = null; })
      .catch(function (e) { state.pq.rows = null; state.pq.error = errText(e); })
      .then(function () { state.pq.loading = null; });
    return state.pq.loading;
  }
  /* Credentials the public added from the Catalog when its search found nothing (Sam, 2026-11-06: "yes, build the add
     your credential route"; DR-32). The Catalog writes credential_submissions through one INSERT-only function; the team
     reads the rows here behind the phrase or a reviewer sign-in, and a signed-in reviewer decides each one through
     credential_submission_decide(): Verify (it joins the Catalog as Not yet evaluated), Merge into an existing
     credential, Decline, or Reopen. Each decision keeps the row's prior state in its history. The email is counted,
     never shown. */
  var CS_URL = SUPABASE_URL + "/rest/v1/credential_submissions?select=id,created_at,name,issuer,kind,link,college,email,note,status,merged_into,decided_by,decided_at,decision_note&order=created_at.desc";
  var CS_DECIDE_URL = SUPABASE_URL + "/rest/v1/rpc/credential_submission_decide";
  var CS_STATUS = { "new": "Waiting for the team", verified: "Verified: in the Catalog as Not yet evaluated", merged: "Merged", declined: "Declined" };
  function loadSubmissions() {
    if (state.cs.loading) return state.cs.loading;
    state.cs.loading = session().then(function (sess) {
      var S = window.CPL_SESSION;
      var h = S && typeof S.authHeaders === "function" ? S.authHeaders({ "Range-Unit": "items", "Range": "0-999" }) : null;
      if (!h) throw new Error("no session");
      if (window.CPL_TEAM_PHRASE && typeof window.CPL_TEAM_PHRASE.decorateHeaders === "function") window.CPL_TEAM_PHRASE.decorateHeaders(h, sess);
      return fetch(CS_URL, { headers: h });
    })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (rows) { state.cs.rows = Array.isArray(rows) ? rows : []; state.cs.error = null; })
      .catch(function (e) { state.cs.rows = null; state.cs.error = errText(e); })
      .then(function () { state.cs.loading = null; });
    return state.cs.loading;
  }
  function submissionsOpen() { return (state.cs.rows || []).filter(function (r) { return r.status === "new"; }).length; }
  // A reviewer's decision. The function refuses anyone but a signed-in reviewer; the team phrase reads and does not decide.
  function decideSubmission(id, decision, into) {
    return session().then(function (sess) {
      if (!sess) throw new Error("signin");
      return fetch(CS_DECIDE_URL, { method: "POST", headers: headers(sess),
        body: JSON.stringify({ p_id: id, p_decision: decision, p_merged_into: into || null, p_note: null }) });
    }).then(function (r) {
      if (r.ok) return r.json();
      return r.json().catch(function () { return {}; }).then(function (b) {
        throw new Error(/reviewer sign-in/.test(String(b && b.message || "")) ? "signin" : "HTTP " + r.status);
      });
    });
  }
  function requestsOpen() { return (state.pq.rows || []).filter(function (r) { return !r.status || r.status === "new"; }).length; }
  /* One line per credential: how many asked, how many are still new, the colleges named, how many left an email, first and last. */
  function requestGroups() {
    var by = {}, out = [];
    (state.pq.rows || []).forEach(function (r) {
      var k = String(r.credential || "").toLowerCase();
      var g = by[k];
      if (!g) { g = by[k] = { credential: r.credential, issuer: r.issuer || "", n: 0, open: 0, colleges: {}, emails: 0, first: r.created_at, last: r.created_at, sources: {} }; out.push(g); }
      g.n += 1;
      if (!r.status || r.status === "new") g.open += 1;
      if (r.college) g.colleges[r.college] = true;
      if (r.email) g.emails += 1;
      if (r.source) g.sources[r.source] = true;
      if (!g.issuer && r.issuer) g.issuer = r.issuer;
      if (r.created_at < g.first) g.first = r.created_at;
      if (r.created_at > g.last) g.last = r.created_at;
    });
    out.sort(function (a, b) { return b.n - a.n || (a.last < b.last ? 1 : a.last > b.last ? -1 : 0); });
    return out;
  }
  /* kb_curation's reviewer emails answer a signed-in reviewer's token only (S614, Sam 2026-11-09: "go ahead and close
     the email exposure"). Signed out, a read asks for reviewer_label (a procedure's cohort id, or "a reviewer"),
     copied into reviewer_email so the code below reads one field. */
  function curationWho() {
    var S = window.CPL_SESSION, s = S && typeof S.get === "function" ? S.get() : null;
    var ok = s && s.access_token && (typeof S.isFresh !== "function" || S.isFresh(s));
    return ok ? { cols: "reviewer_email,reviewer_label", auth: { Authorization: "Bearer " + s.access_token } }
              : { cols: "reviewer_label", auth: {} };
  }
  var CURATION_ANON = { cols: "reviewer_label", auth: {} };
  /* One kb_curation read: the url's "{who}" takes curationWho()'s columns. A token the server refuses (401 or 403)
     reads again signed out, and st.W keeps that choice for the read's later pages, so a paged read never mixes a
     token-less page with the email columns (COBIx on #2950). */
  function curationFetch(url, headers, st) {
    st = st || { W: curationWho() };
    var go = function () { return fetch(url.split("{who}").join(st.W.cols), { headers: Object.assign({}, headers, st.W.auth) }); };
    return go().then(function (r) {
      if ((r.status === 401 || r.status === 403) && st.W.auth.Authorization) { st.W = CURATION_ANON; return go(); }
      return r;
    });
  }
  function curationRows(arr) {
    (arr || []).forEach(function (r) { if (r && !r.reviewer_email && r.reviewer_label) r.reviewer_email = r.reviewer_label; });
    return arr;
  }
  function loadRules() {
    var key = anonKey();
    var url = SUPABASE_URL + "/rest/v1/kb_curation?select=course_id,field,value,{who},reviewed_at"
      + "&course_id=like." + encodeURIComponent(REQ_PREFIX) + "%25"
      + "&field=in.(" + [FIELD_REQ, FIELD_BUILT, FIELD_SWITCH].join(",") + ")&order=course_id.asc";
    var rows = key
      ? curationFetch(url, { "apikey": key, "Range-Unit": "items", "Range": "0-999" })
          .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).then(curationRows)
      : Promise.reject(new Error("no key"));
    var store = fetch(PROCEDURES_URL, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) { return d.procedures || []; })
      .catch(function () { return null; });
    var report = fetch(PROC_REPORT_URL, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .catch(function () { return null; });
    store.then(function (st) { state.rq.store = st; });
    report.then(function (rp) { state.rq.report = rp; });
    return Promise.all([rows, store, report]).then(function (got) {
      state.rq.store = got[1]; state.rq.report = got[2]; state.rq.rows = requestRows(got[0], got[1]); state.rq.error = null;
    }).catch(function (e) {
      state.rq.rows = null; state.rq.error = String(e && e.message || e);
      return Promise.all([store, report]).then(function (got) { state.rq.store = got[0]; state.rq.report = got[1]; });
    });
  }
  /* The rows grouped into one record per request, newest first, each with its state. */
  function requestRows(rows, store) {
    var by = {};
    (rows || []).forEach(function (row) {
      var id = row.course_id || "";
      if (id.indexOf(REQ_PREFIX) !== 0) return;
      var r = by[id] = by[id] || { id: id };
      if (row.field === FIELD_REQ) { r.ask = parseJson(row.value) || { words: String(row.value || "") }; r.by = row.reviewer_email || ""; r.at = row.reviewed_at || ""; }
      else if (row.field === FIELD_BUILT) { r.built = parseJson(row.value) || {}; r.builtAt = row.reviewed_at || ""; }
      else if (row.field === FIELD_SWITCH) { r.sw = String(row.value || ""); r.swBy = row.reviewer_email || ""; r.swAt = row.reviewed_at || ""; }
    });
    var procs = {};
    (store || []).forEach(function (p) { if (p && p.request) procs[p.request] = p; });
    return Object.keys(by).map(function (id) { return by[id]; }).filter(function (r) { return r.ask; })
      .map(function (r) { r.proc = procs[r.id] || null; r.state = requestState(r, store != null); return r; })
      .sort(function (a, b) { return a.id < b.id ? 1 : a.id > b.id ? -1 : 0; });
  }
  /* waiting · could-not · built (Turn on or Discard) · turning-on · on · discarding · discarded. The store
     settles on and gone; a switch row shows the choice until the routine carries it out. */
  function requestState(r, storeRead) {
    if (r.proc && r.proc.on) return "on";
    if (r.sw === "on") return "turning-on";
    if (r.sw === "discard") return r.proc ? "discarding" : "discarded";
    if (r.built && r.built.could_not) return "could-not";
    if (r.proc || (r.built && r.built.procedure)) return storeRead || r.proc ? "built" : "built";
    return "waiting";
  }
  function requestsWaitingOnYou() {
    return (state.rq.rows || []).filter(function (r) { return r.state === "built"; }).length;
  }

  /* ── writes: the CER's own kb_curation rows ── */
  function saveRow(sess, raw, field, value) {
    return fetch(SUPABASE_URL + "/rest/v1/kb_curation", {
      method: "POST",
      headers: headers(sess, { "Prefer": "resolution=merge-duplicates,return=minimal" }),
      body: JSON.stringify({ course_id: UNCLASS_PREFIX + raw, field: field, value: value, reviewer_email: sess.email })
    });
  }
  /* A rule sent to the routine: one new request row. The key carries the moment and a tag, so two sends
     never share a row. */
  function sendRequest(words, raw, title, issuer) {
    return session().then(function (sess) {
      if (!sess) throw new Error("signin");
      var when = new Date().toISOString().replace(/\.\d+Z$/, "Z");
      var tag = Math.random().toString(16).slice(2, 6);
      var ask = { words: (words || "").trim(), raw: raw || "", title: title || "", issuer: issuer || "" };
      return fetch(SUPABASE_URL + "/rest/v1/kb_curation", {
        method: "POST", headers: headers(sess, { "Prefer": "return=minimal" }),
        body: JSON.stringify({ course_id: REQ_PREFIX + when + "-" + tag, field: FIELD_REQ,
          value: JSON.stringify(ask), reviewer_email: sess.email })
      });
    }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); });
  }
  /* Turn on or Discard: the request's switch row, replaced by a later choice until the routine acts on it. */
  function switchRequest(id, value) {
    return session().then(function (sess) {
      if (!sess) throw new Error("signin");
      return fetch(SUPABASE_URL + "/rest/v1/kb_curation", {
        method: "POST", headers: headers(sess, { "Prefer": "resolution=merge-duplicates,return=minimal" }),
        body: JSON.stringify({ course_id: id, field: FIELD_SWITCH, value: value, reviewer_email: sess.email })
      });
    }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); });
  }
  function saveAssignment(raw, title, issuer) {
    return session().then(function (sess) {
      if (!sess) throw new Error("signin");
      return Promise.all([saveRow(sess, raw, FIELD_TITLE, title), saveRow(sess, raw, FIELD_ISSUER, issuer)]);
    }).then(function (rs) {
      if (!rs.every(function (r) { return r.ok; })) throw new Error("HTTP " + rs.map(function (r) { return r.status; }).join("/"));
    });
  }
  /* A re-pick over a person-reviewed title (a conflict card): the assignment, its issuer, and the title it
     replaces, as Another look writes them. The fold's revise lane applies it only while that title still
     stands; the time goes with the rows, since an upsert keeps a row's first reviewed_at. */
  function saveRevision(raw, title, issuer, replaces) {
    return session().then(function (sess) {
      if (!sess) throw new Error("signin");
      var at = new Date().toISOString(), id = UNCLASS_PREFIX + raw;
      return postRows(sess, [FIELD_TITLE, FIELD_ISSUER, FIELD_SUPERSEDES].map(function (f, k) {
        return { course_id: id, field: f, value: [title, issuer, replaces][k], reviewer_email: sess.email, reviewed_at: at };
      }));
    });
  }
  function clearAssignment(raw) {
    return session().then(function (sess) {
      if (!sess) throw new Error("signin");
      return fetch(SUPABASE_URL + "/rest/v1/kb_curation?course_id=eq." + encodeURIComponent(UNCLASS_PREFIX + raw),
        { method: "DELETE", headers: headers(sess) });
    }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); });
  }

  /* kb_curation rows posted in batches of 200, each batch an upsert on (course_id, field). */
  function postRows(sess, rows) {
    var chain = Promise.resolve();
    for (var i = 0; i < rows.length; i += 200) {
      (function (part) {
        chain = chain.then(function () {
          return fetch(SUPABASE_URL + "/rest/v1/kb_curation", {
            method: "POST", headers: headers(sess, { "Prefer": "resolution=merge-duplicates,return=minimal" }),
            body: JSON.stringify(part)
          }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); });
        });
      })(rows.slice(i, i + 200));
    }
    return chain;
  }
  /* Accept all proposed titles: the same two rows per title, posted in batches of 100 titles. */
  function saveMany(items) {
    return session().then(function (sess) {
      if (!sess) throw new Error("signin");
      var rows = [];
      items.forEach(function (it) {
        rows.push({ course_id: UNCLASS_PREFIX + it.raw, field: FIELD_TITLE, value: it.title, reviewer_email: sess.email });
        rows.push({ course_id: UNCLASS_PREFIX + it.raw, field: FIELD_ISSUER, value: it.issuer, reviewer_email: sess.email });
      });
      return postRows(sess, rows);
    });
  }
  /* Another look's rows for one card. Change: each local title's assignment and issuer, and the title it
     replaces, so the fold applies it only while that title stands. Keep: the proposal declined; after a
     Change this visit, the assignment goes back to the current title too. */
  /* Each row carries the time: an upsert keeps a row's first reviewed_at, and the fold re-points a title
     only for an assignment newer than the reviewed entry. */
  function sweepRows(email, c, kind, title, issuer, at) {
    var rows = [], when = at || new Date().toISOString();
    var iss = issuer != null ? issuer : sweepIssuer(c, title);
    c.locals.forEach(function (l) {
      var id = UNCLASS_PREFIX + l.raw;
      if (kind === "change") {
        rows.push({ course_id: id, field: FIELD_TITLE, value: title, reviewer_email: email, reviewed_at: when });
        rows.push({ course_id: id, field: FIELD_ISSUER, value: iss, reviewer_email: email, reviewed_at: when });
        rows.push({ course_id: id, field: FIELD_SUPERSEDES, value: c.current, reviewer_email: email, reviewed_at: when });
      } else {
        rows.push({ course_id: id, field: FIELD_KEPT, value: c.proposed, reviewer_email: email, reviewed_at: when });
        if (state.sw.saved[c.id] === "change") {
          rows.push({ course_id: id, field: FIELD_TITLE, value: c.current, reviewer_email: email, reviewed_at: when });
          rows.push({ course_id: id, field: FIELD_SUPERSEDES, value: c.current, reviewer_email: email, reviewed_at: when });
        }
      }
    });
    return rows;
  }
  /* A card's issuer: what was typed in its box, else the ASE test the title names, else the card's own. */
  function sweepIssuer(c, title) {
    var typed = state.sw.issuers[c.id];
    return typed != null ? String(typed).trim() : issuerFor(title, c.issuer);
  }
  function saveSweep(cards, kind, titles) {
    return session().then(function (sess) {
      if (!sess) throw new Error("signin");
      var rows = [];
      cards.forEach(function (c, i) { rows = rows.concat(sweepRows(sess.email, c, kind, titles[i])); });
      return postRows(sess, rows);
    });
  }

  /* ── Related titles, and the rename batch (Sam, 2026-11-11) ──
     The noncredit Automotive cards kept returning to Another look ("Noncredit for AUTO P1"): he went back and forth
     because the card did not show which canonical titles already exist for the same certification. So every Review
     card carries a side panel of the titles in its certification family, each with Use this title, and an exhibit
     based on a certification is named by the certification: its official name first, its code in parentheses,
     "Medium/Heavy Truck Parts Specialist (ASE P1)" (kb/cert_naming.py holds the rule and its notes). A title already
     in the reference under an older form is never renamed from a card: kb/_build_exhibits_related.py lists them in
     one rename batch, which Review shows as one card. Approving it writes each row's unified_title_override (and,
     where two titles are one certification, unified_title_merge_confirm), the rows the credential rename dry-run and
     apply already carry; a skipped row writes cert_rename_kept, the proposal declined. Until a row is decided the
     panel marks its title "Rename pending". An approved rename keeps the old title as a search alias. */
  function loadRelated() {
    return fetch(RELATED_URL, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) {
        var idx = [], by = {};
        (d.titles || []).forEach(function (row) {
          var issuer = row[1] >= 0 ? (d.issuers || [])[row[1]] || "" : "";
          var o = { t: row[0], issuer: issuer, locals: row[2] || 0, adopted: row[3] || 0, proposed: row[4] === 1, aka: row[5] || [], paths: row[6] || [] };
          o.ase = /Automotive Service Excellence/i.test(issuer) || /(?:^|[^A-Za-z])ASE(?![A-Za-z])/.test(o.t);
          o.codes = o.ase ? aseCodesIn(o.t) : [];
          o.words = relWords(o.t + " " + o.aka.join(" "));
          idx.push(o); by[o.t] = o;
        });
        // The credential families (Sam, 2026-11-11: each ASE bundle stays its own title and carries the family; its tests
        // are search aliases). title -> { name, aliases }; name -> member count.
        var fam = {}, famN = {};
        Object.keys(d.families || {}).forEach(function (name) {
          var mem = (d.families[name] || {}).members || {};
          famN[name] = Object.keys(mem).length;
          Object.keys(mem).forEach(function (t) { fam[t] = { name: name, aliases: mem[t] || [] }; });
        });
        state.rel.fam = fam; state.rel.famN = famN;
        state.rel.data = d; state.rel.idx = idx; state.rel.by = by; state.rel.error = null;
        return reconcileRename(d);
      })
      .catch(function (e) { state.rel.data = null; state.rel.idx = []; state.rel.by = {}; state.rel.error = String(e && e.message || e); });
  }
  /* Each local exhibit's CPL path and who assessed the student (Sam's rulings on #3110, 2026-11-11: the canonical
     title carries the credential's issuer, each local exhibit carries its path and assessor). The path is read from
     the MAP exhibit id by kb/exhibit_paths.py; an industry certification or an exam score is assessed by the title's
     issuer, a college's own exam or a portfolio by the college. One line a path: "9 by industry certification,
     assessed by ASE". */
  function shortIssuer(name) {
    var m = /\(([^()]+)\)\s*$/.exec(name || "");
    return m ? m[1] : (name || "");
  }
  function pathLines(paths, issuer) {
    var defs = (state.rel.data && state.rel.data.paths) || {};
    return (paths || []).map(function (p) {
      var d = defs[p[0]] || { words: p[0], assessed_by: "" };
      var who = d.assessed_by === "college" ? "the college"
        : d.assessed_by === "issuer" ? (issuer && issuer !== LOCAL_ISSUER ? shortIssuer(issuer) : "the credential's issuer") : "";
      return fmt(p[1]) + " by " + d.words + (who ? ", assessed by " + who : "");
    });
  }
  function pathsNode(paths, issuer) {
    var lines = pathLines(paths, issuer);
    if (!lines.length) return null;
    return el("span", { cls: "exh-muted exh-small exh-rel-paths" }, ["Local exhibits: " + lines.join("; ")]);
  }
  /* A title's credential family, or null. */
  function famOf(title) { return (state.rel.fam && state.rel.fam[title]) || null; }
  function famCount(name) { return (state.rel.famN && state.rel.famN[name]) || 0; }
  function famWords(name) { var n = famCount(name); return name + ", " + fmt(n) + (n === 1 ? " title" : " titles"); }
  /* The titles a credential carried before a rename or a merge: the List's finder searches them too. */
  function akaOf(title) { var o = state.rel.by && state.rel.by[title]; return o ? o.aka : []; }
  function aseCodesIn(text) {
    var out = [], m, re = /(?:^|[^A-Za-z0-9])([A-Z]\d|xEV)(?![A-Za-z0-9])/g;
    while ((m = re.exec(text || ""))) if (out.indexOf(m[1]) < 0) out.push(m[1]);
    return out;
  }
  var REL_STOP = { and: 1, the: 1, of: 1, "in": 1, "for": 1, to: 1, a: 1, an: 1, by: 1, on: 1, with: 1, or: 1, credit: 1, exam: 1, noncredit: 1,
    certification: 1, certificate: 1, course: 1, level: 1, introduction: 1, intro: 1, basic: 1, advanced: 1 };
  function relWords(text) {
    var out = {}, list = String(text || "").toLowerCase().match(/[a-z][a-z0-9+#]{2,}/g) || [];
    list.forEach(function (w) { if (!REL_STOP[w]) out[w.replace(/(?:es|s)$/, "")] = 1; });
    return out;
  }
  /* The ASE test a card is about: the code its title names, else the one its local title does (AUTO P1, ASE A5). */
  function aseOf(title, raw, issuer) {
    var t = title || "", r = raw || "";
    var isAse = !!aseIssuer(t) || /\(ASE\s/.test(t) || /Automotive Service Excellence/i.test(issuer || "")
      || /(?:^|[^A-Za-z])ASE(?![A-Za-z])/.test(r) || /\bAUTO\w*\s+[A-Z]\d\b/.test(r);
    if (!isAse) return null;
    var m = /\(ASE\s+([A-Z]\d|xEV)/.exec(t) || /^\s*ASE\s+([A-Z]\d|xEV)\b/.exec(t) || /\bAUTO\w*\s+([A-Z]\d)\b/.exec(r)
      || /(?:^|[^A-Za-z])ASE[^A-Za-z0-9]+(?:\w+\s+)?\(?([A-Z]\d)\b/.exec(r);
    return { code: m ? m[1] : "" };
  }
  var LOCAL_ISSUER = "California Community Colleges";
  /* The existing titles beside a card, nearest first. ASE: the same test, then the same series, then ASE's other
     titles. Any other card: the same issuer and shared words, then shared words alone. */
  function relatedFor(title, raw, issuer, skip) {
    var idx = state.rel.idx || [], out = [], fam = aseOf(title, raw, issuer);
    var skipSet = {};
    (skip || []).forEach(function (s) { if (s) skipSet[s] = 1; });
    if (fam) {
      var series = fam.code ? fam.code.charAt(0) : "";
      idx.forEach(function (o) {
        if (!o.ase || skipSet[o.t]) return;
        var tier = fam.code && o.codes.indexOf(fam.code) >= 0 ? 0
          : series && o.codes.some(function (c) { return c.charAt(0) === series; }) ? 1 : 2;
        // The test alone before a bundle that holds it.
        out.push({ o: o, tier: tier, rank: tier === 0 ? o.codes.length : 0 });
      });
      out.sort(function (a, b) { return a.tier - b.tier || a.rank - b.rank || b.o.locals - a.o.locals || lowerCmp(a.o.t, b.o.t); });
      return { family: "ASE", code: fam.code, rows: out,
        tiers: [fam.code ? "The same test, ASE " + fam.code : "", series ? "The same series, ASE " + series : "", "Other ASE titles"] };
    }
    var words = relWords(title), keys = Object.keys(words), iss = (issuer || "").trim();
    var named = iss && iss !== LOCAL_ISSUER;
    idx.forEach(function (o) {
      if (skipSet[o.t]) return;
      var n = 0;
      keys.forEach(function (k) { if (o.words[k]) n++; });
      var same = named && o.issuer === iss;
      var tier = same && n ? 0 : (n >= 2 || (n && n === keys.length)) ? 1 : same ? 2 : -1;
      if (tier >= 0) out.push({ o: o, tier: tier, rank: -n });
    });
    out.sort(function (a, b) { return a.tier - b.tier || a.rank - b.rank || b.o.locals - a.o.locals || lowerCmp(a.o.t, b.o.t); });
    return { family: "", code: "", rows: out, tiers: ["The same issuer, words in common", "Words in common", "The same issuer"] };
  }
  function renamePending(title) {
    var p = state.rel.data && state.rel.data.pending;
    return p && Object.prototype.hasOwnProperty.call(p, title) && !state.rb.done[title] ? { to: p[title] } : null;
  }
  var REL_MAX = 8;

  /* ── Same subject (Sam, 3:16 PM PT 2026-11-18, relayed by COBIx on #3358 comment 6994477511) ──
     The Las Positas card for MAPCXH-HSA(7-1-001, behind ECE 64 Play: Materials and Environments, showed three related
     titles, and Sam suspected a widely used ECE title existed that he could not see without another tab. So a Review
     card's panel lists every C-ID, CCN and M-ID title in the subject of the card's main local course
     (kb/exhibits_review_subjects.json, from the course identity's SUBJ4 and the discipline its identities carry; TOP
     stands in only where nothing else places the course, as a search aid), each with how many colleges hold it in the
     identities map. Likeliest first: the words each title shares with the course's title, its COCI description and its
     units, then with the credit recommendation, then with the card's title; the most colleges breaks a tie. The top
     SS_MAX show, and Show all in this subject the rest. Use this title fills the canonical title box by the panel's
     own path (o.use, the Related titles' Use this title); nothing is written until the card is saved, and Sam's
     curation stays the decision. */
  var SS_MAX = 10;
  var SS_STOP = { hour: 1, unit: 1, through: 1, between: 1, student: 1, will: 1, including: 1, include: 1, use: 1, using: 1,
    this: 1, that: 1, are: 1, from: 1, into: 1, their: 1, other: 1, such: 1, also: 1, how: 1, its: 1, all: 1 };
  var SS_SYS = { "C-ID": "C-ID", "CCN-ID": "CCN", "CCN": "CCN", "M-ID": "M-ID" };
  function loadSubjects() {
    var ss = state.ss;
    if (ss.data || ss.error) return Promise.resolve();
    if (ss.loading) return ss.loading;
    ss.loading = fetch(SUBJECTS_URL, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) { ss.data = (d && d.subjects) || {}; })
      .catch(function (e) { ss.error = String(e && e.message || e); })
      .then(function () { ss.loading = null; });
    return ss.loading;
  }
  /* A word reduced so "Children" meets "Child" and "Developmental" meets "Development". */
  function ssStem(w) {
    if (w === "children") return "child";
    w = w.replace(/ies$/, "y").replace(/(?:es|s)$/, "");
    if (w.length > 6) w = w.replace(/(?:al|ing|ed)$/, "");
    return w;
  }
  function ssWords(text) {
    var out = {}, list = String(text || "").toLowerCase().match(/[a-z][a-z0-9+#]{2,}/g) || [];
    list.forEach(function (w) { if (!REL_STOP[w] && !SS_STOP[w]) { var k = ssStem(w); if (k.length > 2 && !SS_STOP[k]) out[k] = 1; } });
    return out;
  }
  function ssShared(a, b) { var n = 0; for (var k in a) if (b[k]) n++; return n; }
  /* The subject's rows, likeliest first, as { r: [id, title, colleges, lo, hi, system], score }. */
  function ssRanked(h, rows, cardTitle) {
    var c = (h.local_courses || [])[h.subject_course || 0] || [];
    var ct = ssWords(c[2]), cd = ssWords(c[6]), cr = ssWords(c[5]), tw = ssWords(cardTitle || h.title || h.raw);
    var u = typeof c[3] === "number" ? c[3] : null;
    return rows.map(function (r) {
      var w = ssWords(r[1]);
      var fits = u != null && r[3] != null && r[4] != null && r[3] <= u && u <= r[4];
      var score = 8 * ssShared(w, ct) + 3 * ssShared(w, cd) + (fits ? 2 : 0) + 1.5 * ssShared(w, cr) + ssShared(w, tw);
      return { r: r, score: score };
    }).sort(function (a, b) { return b.score - a.score || b.r[2] - a.r[2] || lowerCmp(a.r[1], b.r[1]) || (a.r[0] < b.r[0] ? -1 : a.r[0] > b.r[0] ? 1 : 0); });
  }
  function ssLabel(r) {
    var n = r[2] || 0;
    // Sam, 2026-11-21: the figure says what it counts, the colleges teaching the course.
    return r[1] + " (" + (SS_SYS[r[5]] || r[5] || "M-ID") + " " + r[0] + ") (" + fmt(n) + (n === 1 ? " college teaches the course)" : " colleges teach the course)");
  }
  /* The Same subject section for a Review card, or null when the card names no subject. */
  function sameSubject(o, redraw) {
    var h = o.card;
    if (!h || !h.subject) return null;
    var ss = state.ss;
    var sec = el("section", { cls: "exh-ss", "aria-labelledby": "exh-ss-h" },
      [el("h5", { cls: "exh-rel-tier", id: "exh-ss-h", tabindex: "-1", text: "Same subject: " + h.subject })]);
    if (!ss.data) {
      sec.appendChild(el("p", { cls: "exh-muted exh-small", role: "status", text: ss.error
        ? "The titles in this subject could not be read (" + ss.error + ")." : "Reading the titles in this subject…" }));
      if (!ss.error) loadSubjects().then(redraw);
      return sec;
    }
    /* Look in another subject (Sam, 2026-11-22: "looking at this course under business, but I suspect it should be under
       CIS. Need to be able to change the Subject in the Course Sidebar so I can see if there is a common Introduction to
       Computers course to use"). The pick changes what this panel lists, for the visit; nothing is written until the card
       is saved, and Use this title fills the box as before. */
    var picks = ss.pick || (ss.pick = {}), picked = picks[o.key] && ss.data[picks[o.key]] ? picks[o.key] : h.subject;
    var names = Object.keys(ss.data).filter(function (k) { return k !== h.subject && (ss.data[k].rows || []).length; }).sort(lowerCmp);
    var sel = el("select", { id: "exh-ss-pick", "aria-describedby": "exh-ss-pick-note exh-ss-find-count" });
    /* Find a subject (Sam, 2026-11-22: "the change subjects filter is too limited. I need to see subjects with
       'computer' and 'information tech'"). Every typed word must start a word of the name, so "information tech" finds
       Computer Information Systems and Health Information Technology; this course's subject and the one picked stay. */
    var find = el("input", { id: "exh-ss-find", type: "search", autocomplete: "off", value: ss.find || "",
      "aria-describedby": "exh-ss-find-count", "aria-controls": "exh-ss-pick" });
    var count = el("span", { cls: "exh-muted", id: "exh-ss-find-count", role: "status" });
    function fill() {
      var words = String(ss.find || "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
      var shown = names.filter(function (k) {
        if (k === picked) return true;
        var parts = k.toLowerCase().split(/[^a-z0-9]+/);
        return words.every(function (w) { return parts.some(function (p) { return p.indexOf(w) === 0; }); });
      });
      while (sel.firstChild) sel.removeChild(sel.firstChild);
      [h.subject].concat(shown).forEach(function (k) {
        var op = el("option", { value: k, text: k + (k === h.subject ? " (this course's subject)" : "") });
        if (k === picked) op.selected = true;
        sel.appendChild(op);
      });
      var n = shown.length;
      count.textContent = words.length ? fmt(n) + " of " + fmt(names.length) + " other subjects match" : fmt(names.length) + " other subjects";
    }
    fill();
    find.addEventListener("input", function () { ss.find = find.value; fill(); });
    sel.addEventListener("change", function () { picks[o.key] = sel.value === h.subject ? null : sel.value; ss.all = null; redraw();
      var f = document.getElementById("exh-ss-pick"); if (f) f.focus(); });
    var pickRow = el("p", { cls: "exh-small exh-ss-pickrow" }, [el("label", { "for": "exh-ss-find", text: "Find a subject " }), find,
      el("label", { "for": "exh-ss-pick", text: "Look in the subject " }), sel, count]);
    var pickNote = null;
    if (picked !== h.subject) {
      sec.firstChild.textContent = "Subject: " + picked;
      pickNote = el("p", { cls: "exh-small", id: "exh-ss-pick-note", role: "status", text: "Looking in " + picked + ", beside this course's subject, "
        + h.subject + ". The titles below are ranked against this course; nothing changes until you save the card." });
    }
    var subj = ss.data[picked];
    if (!subj || !(subj.rows || []).length) {
      sec.appendChild(pickRow);
      sec.appendChild(el("p", { cls: "exh-empty exh-small", text: "No C-ID, CCN or M-ID title is on file for this subject yet." }));
      return sec;
    }
    var c = (h.local_courses || [])[h.subject_course || 0] || [];
    var from = [c[1], c[2]].filter(Boolean).join(" ");
    sec.appendChild(el("p", { cls: "exh-muted exh-small", text: (/^TOP /.test(h.subject)
      ? "Placed by the TOP code of " : "From ") + (from || "the card's course") + (c[0] != null && college(c[0]) ? " at " + college(c[0]) : "")
      + ". Likeliest first: the course's title, COCI description and units, then the credit recommendation, then the card's title."
      + (/^TOP /.test(h.subject) ? " A TOP code is a search aid only." : "") }));
    sec.appendChild(pickRow);
    if (pickNote) sec.appendChild(pickNote);
    var ranked = ssRanked(h, subj.rows, o.title.value.trim());
    var showAll = ss.all === o.key, list = showAll ? ranked : ranked.slice(0, SS_MAX);
    var ul = el("ol", { cls: "exh-ss-list", id: "exh-ss-list" });
    list.forEach(function (x) {
      var r = x.r, label = ssLabel(r), dk = "c:" + r[0];
      var li = el("li", null, [detailButton(label, dk, "exh-ss-t", redraw)]);
      if (r[1] === o.title.value.trim()) li.appendChild(el("span", { cls: "exh-muted exh-small", text: "This is the proposed title." }));
      else li.appendChild(word("Use this title", function () { o.use({ t: r[1] }); redraw(); }, { cls: "exh-w exh-small", "aria-label": "Use this title: " + label }));
      if (state.det[dk]) li.appendChild(detailBox(label, dk, function () { return courseTitleDetails(r); }, redraw));
      ul.appendChild(li);
    });
    sec.appendChild(ul);
    var total = subj.total || subj.rows.length;
    if (ranked.length > SS_MAX) {
      sec.appendChild(word(showAll ? "Show the top " + SS_MAX : "Show all " + fmt(ranked.length) + " in this subject", function () {
        ss.all = showAll ? null : o.key; redraw();
        var f = document.getElementById("exh-ss-h"); if (f) f.focus();
      }, { cls: "exh-w exh-small", "aria-controls": "exh-ss-list", "aria-expanded": showAll ? "true" : "false" }));
    }
    if (total > subj.rows.length) sec.appendChild(el("p", { cls: "exh-muted exh-small",
      text: "The list holds the " + fmt(subj.rows.length) + " titles most colleges hold, of " + fmt(total) + " in this subject." }));
    if (names.length < 20) sec.appendChild(el("p", { cls: "exh-muted exh-small", text: "The subjects listed are the ones held cards name today; every other subject joins the list at tonight's rebuild." }));
    return sec;
  }
  /* The side panel. o.title and o.issuer are the card's boxes; o.use(row) fills them. The list follows the title as
     it is edited. */
  function relatedPanel(o) {
    // A Review card's two panels (Sam, 2026-11-21): the related course titles sit in Course details, and this panel is
    // Exhibits, the related exhibit titles. Another look's card keeps the one panel, Related titles.
    var name = o.card ? "Exhibits" : "Related titles";
    var box = el("aside", { cls: "exh-rel" + (o.card ? " exh-xp" : ""), "aria-label": name }, [el("h4", { cls: "exh-q exh-small", text: name })]);
    var body = el("div", { cls: "exh-rel-body" });
    box.appendChild(body);
    function draw() {
      while (body.firstChild) body.removeChild(body.firstChild);
      if (o.card && o.ssHost) {
        // Same subject, the related course titles, draws in the Course details panel and follows the title too.
        while (o.ssHost.firstChild) o.ssHost.removeChild(o.ssHost.firstChild);
        var ssec = sameSubject(o, draw);
        if (ssec) o.ssHost.appendChild(ssec);
      }
      if (!state.rel.data) {
        body.appendChild(el("p", { cls: "exh-muted exh-small", text: state.rel.error
          ? "The titles in the reference could not be read (" + state.rel.error + ")." : "Reading the titles in the reference…" }));
        return;
      }
      var got = relatedFor(o.title.value.trim(), o.raw, o.issuer.value.trim() || o.issuer0, o.skip);
      body.appendChild(el("p", { cls: "exh-muted exh-small", text: got.family
        ? "Canonical titles for " + got.family + (got.code ? " " + got.code : "") + " certifications. Use one for this card, or keep the proposed title."
        : "Canonical titles with the same issuer or the same words. Use one for this card, or keep the proposed title." }));
      if (!got.rows.length) { body.appendChild(el("p", { cls: "exh-empty exh-small", text: "No title in the reference is close to this one." })); return; }
      // Review's panel names the statewide or most-used title and sorts it first (Sam, 2026-11-12).
      var mark = o.actions ? relAligned(got, o.title.value, o.issuer.value.trim() || o.issuer0) : null, all = got.rows;
      if (mark) all = [{ o: mark.o, tier: "mark" }].concat(got.rows.filter(function (x) { return x.o !== mark.o; }));
      var act = o.actions ? relAct(o, got, mark, draw) : null;
      if (act) body.appendChild(relActBar(o, act, draw));
      var rows = state.rel.all === o.key ? all : all.slice(0, REL_MAX), last = -1, ul = null;
      rows.forEach(function (x) {
        if (x.tier !== last) {
          last = x.tier;
          var th = x.tier === "mark" ? (mark.kind === "popular" ? "The most used title" : "The statewide exhibit") : got.tiers[x.tier];
          if (th) body.appendChild(el("h5", { cls: "exh-rel-tier", text: th }));
          ul = el("ul", { cls: "exh-rel-list" });
          body.appendChild(ul);
        }
        var r = x.o, pend = renamePending(r.t);
        var rf = famOf(r.t);
        var sw = o.actions && relStatewide(r.t);
        // An Exhibits row names its colleges, issuer and statewide status (Sam, 2026-11-21).
        var meta = [r.issuer || "No issuer named"].concat(o.card ? [fmt(r.adopted) + (r.adopted === 1 ? " college articulates it" : " colleges articulate it")] : [])
          .concat([fmt(r.locals) + " local title" + (r.locals === 1 ? "" : "s"),
            r.proposed ? "Proposed, not in the reference yet" : "In the reference"]).concat(o.card && !sw ? ["Not statewide"] : []).concat(rf ? ["Family: " + rf.name] : []).join(" · ");
        var why = act ? relWhyNot(r.t, act) : null, can = act && why === "";
        var dk = "x:" + r.t;
        var head = o.card ? detailButton(r.t, dk, "exh-rel-t", draw) : el("b", { cls: "exh-rel-t", text: r.t });
        if (can) {
          var cb = el("input", { type: "checkbox", id: "exh-rel-cb-" + relIdOf(r.t), cls: "exh-rel-cb" });
          cb.checked = !!act.checked[r.t];
          cb.addEventListener("change", function () { if (cb.checked) act.checked[r.t] = true; else delete act.checked[r.t]; act.note = ""; });
          // The title is a control of its own on a Review card, so the checkbox carries its name and sits beside it.
          if (o.card) { cb.setAttribute("aria-label", "Check " + r.t); head = el("span", { cls: "exh-rel-pick" }, [cb, head]); }
          else head = el("label", { cls: "exh-rel-pick", "for": cb.id }, [cb, head]);
        }
        var li = el("li", null, [head]);
        var marks = [];
        if (sw) marks.push("Statewide exhibit");
        if (mark && mark.kind === "popular" && mark.o === r) marks.push("Most used");
        if (marks.length) li.appendChild(el("span", { cls: "exh-rel-mark exh-small", text: marks.join(" · ") }));
        var dup = o.card ? possibleDuplicate(o.title.value.trim(), r.t) : null;
        if (dup) li.appendChild(el("span", { cls: "exh-rel-dup exh-small", text: dupWords(dup) }));
        li.appendChild(el("span", { cls: "exh-muted exh-small", text: meta }));
        var pn = pathsNode(r.paths, r.issuer);
        if (pn) li.appendChild(pn);
        if (pend) li.appendChild(el("span", { cls: "exh-rel-pend exh-small", text: "Rename pending" + (pend.to ? ": " + pend.to : "") }));
        if (act && state.rel.folded[r.t]) li.appendChild(el("span", { cls: "exh-rel-pend exh-small",
          text: "Saved this visit: combines into " + state.rel.folded[r.t] + ". The daily dry run pairs them, and a reviewed apply merges the records." }));
        else if (act && r.t === act.target) li.appendChild(el("span", { cls: "exh-muted exh-small", text: "The checked titles change to this one." }));
        else if (why) li.appendChild(el("span", { cls: "exh-rel-why exh-small", text: why }));
        if (r.t === o.title.value.trim()) li.appendChild(el("span", { cls: "exh-muted exh-small", text: "This is the proposed title." }));
        else li.appendChild(word("Use this title", function () { o.use(r); draw(); }, { cls: "exh-w exh-small", "aria-label": "Use this title: " + r.t }));
        // Sam, 2026-11-12: "i need to be able to use this title on the sidebar candidates that need it". One row,
        // the same confirmation and the same rows as the checked titles.
        if (can && act.ok) li.appendChild(word("Change to " + act.target, function () { relAsk(act, [r.t]); }, { cls: "exh-w exh-small",
          "aria-label": "Change " + r.t + " to " + act.target }));
        if (o.card && state.det[dk]) li.appendChild(detailBox(r.t, dk, function () { return exhibitTitleDetails(r); }, draw));
        ul.appendChild(li);
      });
      if (got.rows.length > REL_MAX) {
        body.appendChild(word(state.rel.all === o.key ? "Show fewer" : "Show all " + fmt(got.rows.length), function () {
          state.rel.all = state.rel.all === o.key ? null : o.key; draw();
        }, { cls: "exh-w exh-small" }));
      }
    }
    o.title.addEventListener("input", draw);
    draw();
    return box;
  }
  function withRelated(cardEl, o) {
    // Two panels beside a Review card, shown together with no switch between them (Sam, 2026-11-21).
    var side = o.top ? el("div", { cls: "exh-side" }, [o.top, relatedPanel(o)]) : relatedPanel(o);
    return el("div", { cls: "exh-with-rel" + (o.top ? " exh-two" : "") }, [cardEl, side]);
  }

  /* ── A title's details, opened in place (Sam, 2026-11-21) ──
     "Clicking any title in either panel opens its details (colleges, units, COCI description, credit recommendations,
     exhibits) without leaving the card." A title in the Course details panel or the Exhibits panel is a button; its
     details open under its own row and the card stays as it is. They read the files Course details already reads
     (statewide_data.js, unified_courses_members.js and the COCI description shard), once, on the first title opened.
     Use this title stays beside each title. */
  function detailId(key) { return "exh-det-" + relIdOf(key); }
  function detailButton(text, key, cls, redraw) {
    var open = !!state.det[key];
    return word(text, function () {
      if (state.det[key]) delete state.det[key]; else {
        state.det[key] = true;
        // A read that failed is tried again when a person opens a title; a draw alone never retries, so it cannot loop.
        if (state.cd.ready && state.cd.err) state.cd.ready = false;
      }
      redraw();
      var b = document.getElementById(detailId(key) + "-b");
      if (b) b.focus();
    }, { cls: "exh-w exh-det-t " + cls, id: detailId(key) + "-b", "aria-expanded": open ? "true" : "false", "aria-controls": open ? detailId(key) : null });
  }
  function detailBox(text, key, build, redraw) {
    var box = el("div", { cls: "exh-det exh-small", id: detailId(key), role: "group", "aria-label": "Details: " + text });
    var cd = state.cd;
    if (!cd.ready) {
      box.appendChild(el("p", { cls: "exh-muted", role: "status", text: "Reading the details…" }));
      loadCourseDetails().then(function () {
        if (!state.det[key]) return;
        // The redraw rebuilds the title's button, so focus goes back to it when it was there.
        var id = detailId(key) + "-b", had = document.activeElement && document.activeElement.id === id;
        redraw();
        var b = had && document.getElementById(id);
        if (b) b.focus();
      });
      return box;
    }
    if (cd.err) box.appendChild(el("p", { cls: "exh-muted", text: "Part of the data could not be read: " + cd.err + "." }));
    build().forEach(function (n) { if (n) box.appendChild(n); });
    return box;
  }
  function detailFacts(pairs) {
    var dl = el("dl", { cls: "exh-cd-facts" });
    pairs.forEach(function (p) { if (p[1]) { dl.appendChild(el("dt", { text: p[0] })); dl.appendChild(el("dd", null, [].concat(p[1]))); } });
    return dl;
  }
  var DET_MAX = 8;
  function detailMore(list, max, one, many) { return list.length > max ? " and " + fmt(list.length - max) + " more " + (list.length - max === 1 ? one : many) : ""; }
  /* Every credit recommendation an exhibit carries for a course, by college and course code: built once. */
  function detailRecs() {
    var cd = state.cd;
    if (cd.recs) return cd.recs;
    var out = {}, seen = {};
    Object.keys(cd.byId).forEach(function (id) {
      var e = cd.byId[id];
      if (seen[e.exhibit_id]) return;
      seen[e.exhibit_id] = 1;
      var recs = e.credit_recs || [], idx = e.adopter_rec_idx || {};
      Object.keys(idx).forEach(function (name) {
        (idx[name] || []).forEach(function (i) {
          var r = recs[i];
          if (!r || !r.course) return;
          var k = cdName(name) + "|" + cdNorm(r.course);
          var ids = e.exhibit_ids && e.exhibit_ids.length ? e.exhibit_ids : [e.exhibit_id];
          (out[k] || (out[k] = [])).push({ title: e.unified_title || e.title, id: ids[0] + (ids.length > 1 ? " and " + (ids.length - 1) + " more" : ""), credit: r.credit || "" });
        });
      });
    });
    cd.recs = out;
    return out;
  }
  /* One of the card's own courses: r = [college, code, title, units, control number, credit recommendation, description].
     Its TOP code, M-ID and control number come from the course file, and the exhibits that award credit for it from
     the exhibit file (the facts the earlier full Course details panel held). */
  function localCourseDetails(r) {
    var cd = state.cd, k = cdName(college(r[0])) + "|" + cdNorm(r[1]), c = cd.byCourse[k];
    var found = detailRecs()[k] || [], titles = [], ts = {};
    found.forEach(function (x) { if (!ts[x.title]) { ts[x.title] = 1; titles.push(x.title + " (" + x.id + ")"); } });
    var out = [detailFacts([
      ["TOP", c && c.p ? c.p + (cd.topmap[c.p] ? ", " + cd.topmap[c.p] : "") : ""],
      ["M-ID", c ? c.mids.join(", ") : ""],
      ["Control number", (c && c.cn) || r[4] || ""],
      ["Exhibits", titles.length ? titles.slice(0, DET_MAX).join("; ") + detailMore(titles, DET_MAX, "exhibit", "exhibits") : "No exhibit on file awards credit for this course."]])];
    if (!c) out.push(el("p", { cls: "exh-muted", text: "This course is not in the course data COBI reads, so its TOP code and M-ID are not listed." }));
    return out;
  }
  /* A course title in Same subject: r = [id, title, colleges, units low, units high, system]. */
  function courseTitleDetails(r) {
    var cd = state.cd, mem = (cd.members[r[0]] || []).filter(function (m) { return m && m.n; });
    var units = r[3] == null ? "" : r[3] === r[4] || r[4] == null ? String(r[3]) : r[3] + " to " + r[4];
    var out = [];
    if (!mem.length) {
      out.push(detailFacts([["Colleges", r[2] ? fmt(r[2]) + (r[2] === 1 ? " college teaches the course" : " colleges teach the course") : ""], ["Units", units]]));
      out.push(el("p", { cls: "exh-muted", text: "The colleges' own courses under " + r[0] + " are not in the course data COBI reads, so its description, credit recommendations and exhibits are not listed here." }));
      return out;
    }
    var who = mem.map(function (m) { return (cd.colleges[m.c] || "A college") + " (" + m.n + ")"; });
    var recs = detailRecs(), found = [], seen = {};
    mem.forEach(function (m) {
      (recs[cdName(cd.colleges[m.c]) + "|" + cdNorm(m.n)] || []).forEach(function (x) {
        var k = x.title + "|" + x.credit;
        if (!seen[k]) { seen[k] = 1; found.push(x); }
      });
    });
    var titles = [], ts = {};
    found.forEach(function (x) { if (!ts[x.title]) { ts[x.title] = 1; titles.push(x.title + " (" + x.id + ")"); } });
    var credits = [], cs = {};
    found.forEach(function (x) { if (x.credit && !cs[x.credit]) { cs[x.credit] = 1; credits.push(x.credit); } });
    var desc = el("span", { text: "" }), first = mem.filter(function (m) { return m.cn; })[0];
    out.push(detailFacts([
      ["Colleges", fmt(mem.length) + ": " + who.slice(0, 12).join("; ") + detailMore(who, 12, "college", "colleges")],
      ["Units", units],
      ["COCI description", first ? desc : "No COCI description on file."],
      ["Credit recommendations", credits.length ? credits.slice(0, DET_MAX).join("; ") + detailMore(credits, DET_MAX, "recommendation", "recommendations") : "No exhibit on file awards credit for this course."],
      ["Exhibits", titles.length ? titles.slice(0, DET_MAX).join("; ") + detailMore(titles, DET_MAX, "exhibit", "exhibits") : "None on file."]]));
    if (first) {
      var key = /^[A-Za-z]/.test(first.n) ? first.n.charAt(0).toUpperCase() : "0";
      var from = " (" + (cd.colleges[first.c] || "a college") + ", " + first.n + ")";
      var put = function () { var d = window.CPL_COCI_DESC && window.CPL_COCI_DESC[key]; desc.textContent = d && d[first.cn] ? d[first.cn] + from : (d ? "No COCI description on file." : ""); };
      if (window.CPL_COCI_DESC && window.CPL_COCI_DESC[key]) put();
      else if (window.CPL_TABS && typeof window.CPL_TABS.loadScript === "function") {
        desc.textContent = "Reading the COCI description…";
        window.CPL_TABS.loadScript("coci_lookup_desc_" + key + ".js", null, put);
      }
    }
    return out;
  }
  /* An exhibit title in the Exhibits panel: r is the related title's row (t, issuer, locals, adopted, proposed). */
  function exhibitTitleDetails(r) {
    var es = state.cd.byTitle[r.t] || [], out = [];
    if (!es.length) {
      out.push(el("p", { cls: "exh-muted", text: r.proposed ? "This title is proposed, so no exhibit sits under it yet."
        : "No exhibit record is on file under this title in the data COBI reads." }));
      return out;
    }
    var colleges = [], seen = {}, credits = [], cs = {}, recN = 0, courses = {}, units = [];
    es.forEach(function (e) {
      (e.adopter_names || []).forEach(function (n) { if (!seen[n]) { seen[n] = 1; colleges.push(n); } });
      (e.credit_recs || []).forEach(function (c) {
        recN++;
        if (c.course) courses[cdNorm(c.course)] = 1;
        if (c.credit && !cs[c.credit]) { cs[c.credit] = 1; credits.push(c.credit); }
      });
      if (typeof e.peer_units_median === "number" && e.peer_units_median > 0) units.push(e.peer_units_median);
    });
    colleges.sort(lowerCmp);
    var recs = es.reduce(function (a, e) { return a.concat(e.exhibit_records || [{ id: e.exhibit_id, title: e.title }]); }, []);
    var ex = el("span", null, []);
    recs.slice(0, DET_MAX).forEach(function (x, i) {
      if (i) ex.appendChild(document.createTextNode("; "));
      ex.appendChild(document.createTextNode((x.title || r.t) + ", "));
      ex.appendChild(el("a", { href: mapUrl(x.id), target: "_blank", rel: "noopener", text: x.id, "aria-label": "Open " + x.id + " in MAP, in a new tab" }));
    });
    if (recs.length > DET_MAX) ex.appendChild(document.createTextNode(detailMore(recs, DET_MAX, "exhibit", "exhibits")));
    out.push(detailFacts([
      ["Colleges", colleges.length ? fmt(colleges.length) + ": " + colleges.slice(0, 12).join("; ") + detailMore(colleges, 12, "college", "colleges") : "No college articulates it yet."],
      ["Issuer", r.issuer || "No issuer named"],
      ["Statewide", relStatewide(r.t) ? "A statewide exhibit" : "Not statewide"],
      ["Units", units.length ? "A college awards " + fmt(Math.max.apply(null, units)) + " units at the median" : ""],
      ["Credit recommendations", credits.length ? fmt(recN) + " on " + fmt(Object.keys(courses).length) + (Object.keys(courses).length === 1 ? " course: " : " courses: ")
        + credits.slice(0, DET_MAX).join("; ") + detailMore(credits, DET_MAX, "recommendation", "recommendations") : "None on file."],
      ["Exhibits", recs.length ? ex : ""]]));
    return out;
  }

  /* ── Possible duplicate (Sam, 2026-11-21) ──
     "'Possible duplicate' note when titles match on known aliases (CDF = CAL FIRE), e.g. MAPICI-CWFA-1-001 Fire CDF
     Academy. Flag only; never merge." Two titles are flagged when they name one agency by two of its known names, or
     read the same once each known name is written one way. Two names of one agency flag a pair only when the rest of
     the two titles shares a word (fire and firefighter count as one), so two programs of one agency are left alone
     (COBIx on #3643, 2026-11-21). The note is words on the card and on the Exhibits row;
     nothing is saved, checked or merged by it. A new agency joins KNOWN_ALIASES with every name it is written under. */
  var KNOWN_ALIASES = [
    { name: "CAL FIRE", was: "CDF", forms: [["CDF", /(?:^|[^A-Za-z])CDF(?![A-Za-z])/], ["CAL FIRE", /(?:^|[^A-Za-z])Cal\s?Fire(?![A-Za-z])/i],
      ["California Department of Forestry", /California Department of Forestry(?:\s+and\s+Fire\s+Protection)?/i]] }
  ];
  function aliasRead(title) {
    var t = String(title || ""), hits = {};
    KNOWN_ALIASES.forEach(function (a, i) {
      a.forms.forEach(function (f) {
        if (!f[1].test(t)) return;
        if (!hits[a.name]) hits[a.name] = f[0];
        t = t.replace(new RegExp(f[1].source, f[1].flags + (f[1].flags.indexOf("g") < 0 ? "g" : "")), " ~" + i + "~ ");
      });
    });
    return { hits: hits, key: (t.toLowerCase().match(/~\d+~|[a-z0-9]+/g) || []).sort().join(" ") };
  }
  var DUP_SMALL = { a: 1, an: 1, and: 1, the: 1, of: 1, "in": 1, "for": 1, to: 1, at: 1, on: 1 };
  function dupRest(key) { return key.split(" ").filter(function (w) { return w && w.charAt(0) !== "~" && !DUP_SMALL[w]; }); }
  function dupShares(a, b) {
    var A = dupRest(a), B = dupRest(b);
    return A.some(function (x) {
      return B.some(function (y) { return x === y || (x.length >= 4 && y.length >= 4 && (x.indexOf(y) === 0 || y.indexOf(x) === 0)); });
    });
  }
  function possibleDuplicate(a, b) {
    if (!a || !b || a === b) return null;
    var A = aliasRead(a), B = aliasRead(b), found = null;
    Object.keys(A.hits).forEach(function (name) {
      if (found || !B.hits[name]) return;
      if (A.key === B.key || (A.hits[name] !== B.hits[name] && dupShares(A.key, B.key))) found = { name: name, a: A.hits[name], b: B.hits[name] };
    });
    return found;
  }
  function dupWords(d) {
    return "Possible duplicate: " + (d.a === d.b ? "both name " + d.name : d.a + " and " + d.b + " are one agency") + ". A flag only; nothing is merged.";
  }
  /* The titles in the reference, or proposed, that a card's title may duplicate. */
  function duplicatesOf(title) {
    return (state.rel.idx || []).filter(function (o) { return possibleDuplicate(title, o.t); });
  }

  /* ── The chips at the top of a Review card (Sam, 2026-11-21) ──
     Cert-based or Course-based says which panel to read first. It follows kb/_build_exhibits_review.py
     course_title_fits (Sam's rule of 2026-11-12): a course's title names the exhibit only when every exhibit behind the
     local title is credit by exam and carries at most one credit recommendation, or the college is the issuer; the
     path is read from the MAP id, as kb/exhibit_paths.py reads it. */
  var EXH_ID_PATH = /^(?:MAP|CPL)(IC|CX|Cx|CBE|SA|PR|MM|O)/;
  var EXH_PATH_KEY = { IC: "ic", CX: "cx", Cx: "cx", CBE: "cx", SA: "sa", PR: "pr", MM: "other", O: "other" };
  var EXH_PATH_WORDS = { ic: "industry certification", cx: "credit by exam", pr: "portfolio", sa: "exam score", other: "another path" };
  function idPath(id) { var m = EXH_ID_PATH.exec(id || ""); return m ? EXH_PATH_KEY[m[1]] : ""; }
  function cardBasis(h, issuer) {
    var paths = {}, recs = {};
    (h.ids || []).forEach(function (id) { var k = idPath(id); if (k) paths[k] = 1; });
    (h.local_courses || []).forEach(function (r) { if (r && r[5]) recs[r[1] + "|" + r[5]] = 1; });
    var keys = Object.keys(paths).sort(), n = Object.keys(recs).length;
    var type = keys.map(function (k) { return EXH_PATH_WORDS[k]; }).join(" and ");
    var cbe = keys.length === 1 && keys[0] === "cx";
    var course = !h.course_title_set_aside && (!keys.length || (cbe && n <= 1) || String(issuer || "").trim() === LOCAL_ISSUER);
    return { cert: !course, type: type };
  }
  function basisChip(b) {
    var label = b.cert ? "Cert-based" : "Course-based";
    var tip = (b.type ? "CPL type: " + b.type + ". " : "") + (b.cert
      ? "The title is the official name of the certification, license or training program. Read the Exhibits panel first."
      : "One course stands behind the exhibit, so the course's title can name it. Read the Course details panel first.");
    return el("span", { cls: "exh-chip exh-chip-key", id: "exh-chip-basis", role: "note", tabindex: "0", "data-tip": tip, "aria-label": label + ". " + tip }, [label]);
  }

  /* ── The statewide or most-used title, and related titles changed from the panel (Sam, 2026-11-12) ──
     "for the firefighter academy example, it should be renamed "Firefighter 1" which is the statewide exhibit ... it
     would be good to see some indication of the alignment with a statewide exhibit ... I would like to be able to
     change all those needing it to firefighter 1 in the sidebar." And: "i need to be able to use this title on the
     sidebar candidates that need it".
     The alignment: among the related titles that share words with the card (an ASE card: the same test), in the
     reference, a statewide exhibit wins (fact-sheet/statewide_recs.js, the List's Basis column's source; the
     reference's own statewide flag stands in when that list did not load), the most local titles, then the most
     colleges, leading. With none statewide, the most used title is named only when it has at least POPULAR_MIN local
     titles and more than every other related title (a tie names none).
     The change: a reference title combines into another reference title with the two rows the rename batch writes for a
     fold (renameRows: unified_title_override and unified_title_merge_confirm, both naming the target, on the title's
     _CREDENTIAL_REVIEW:: key, under the signed-in reviewer), posted by postRows. The daily dry run pairs them and the
     reviewed rename apply merges the records; the old title stays a search alias (kb/credential_aliases.py). Before
     the apply, the List's Edit back to the title's own name clears the rename (the override saved as "", which the dry
     run skips); after it, kb/_cred_rename_undo.py on the apply's receipt. Nothing is checked by default, and a title
     inside a ruled plan, the rename batch, a saved rename or fold, or one other titles wait to combine into, has no
     checkbox and says why; the saved rows are read live before the confirmation is offered and again at the save. */
  var DRYRUN_ALIAS_URL = "kb/cred_rename_dryrun/alias_map.json";
  var POPULAR_MIN = 3;
  function loadRelatedPlans() {
    return fetch(DRYRUN_ALIAS_URL, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) {
        var b = {};
        function block(t, why) { if (t && !b[t]) b[t] = why; }
        var ruled = (d && d.ruled) || {};
        (ruled.applied || []).concat(ruled.held || []).forEach(function (e) {
          block(e.old, "In a ruled plan (" + (e.plan_id || "a decision sheet") + ") that renames it to " + e["new"] + ".");
          block(e["new"], "A ruled plan (" + (e.plan_id || "a decision sheet") + ") renames another title to it.");
        });
        [["renames", "renamed"], ["merges", "combined"]].forEach(function (p) {
          var m = (d && d[p[0]]) || {};
          Object.keys(m).forEach(function (old) {
            block(old, "Saved to be " + p[1] + " into " + m[old] + "; the rename apply carries it.");
            block(m[old], "Another title is saved to be " + p[1] + " into it.");
          });
        });
        ((d && d.held_family) || []).concat((d && d.held_emptied) || []).forEach(function (e) {
          block(e.old, "Saved to combine into " + e.target + "; the rename run holds it (" + String(e.why || "").replace(/^held:\s*/, "") + ").");
        });
        state.rel.plans = { blocked: b, at: d && d._generated_at };
      })
      .catch(function (e) { state.rel.plans = { error: String(e && e.message || e) }; });
  }
  function loadStatewideRecs() {
    if (window.CPL_STATEWIDE_RECS) return Promise.resolve();
    var T = window.CPL_TABS;
    if (!T || typeof T.loadScript !== "function") return Promise.resolve();
    return new Promise(function (res) { T.loadScript(STATEWIDE_RECS, "CPL_STATEWIDE_RECS", res); });
  }
  var swIdx = null;
  function relStatewide(t) {
    var S = window.CPL_STATEWIDE_RECS;
    if (S) return Object.prototype.hasOwnProperty.call(S, t);
    var R = window.CPL_CREDENTIAL_REFERENCE;
    if (!R || !Array.isArray(R.unified_titles)) return false;
    if (!swIdx) { swIdx = {}; R.unified_titles.forEach(function (x) { if (x.statewide) swIdx[x.ut] = 1; }); }
    return !!swIdx[t];
  }
  /* The statewide exhibit or the most used title among the related titles, or null (the S642 review of #3160).
     (a) A card whose own title is in the reference and statewide is that exhibit: { kind: "self" }, nothing else named.
     (b) Otherwise a candidate shares the card's words (an ASE card: the same test), is in the reference, and has the
         card's own issuer; a title from another issuer is never named, however many words it shares (measured: the
         SMART welding card named AWS's SMAW, the UA refrigeration card an ESCO title).
     (c) Several statewide candidates: the leader is named only on a clear lead, at least STATEWIDE_LEAD times the
         local titles of the next one (Firefighter 1, 11, over Firefighter 1A, 2); else none, and the panel still
         marks each one Statewide exhibit.
     (d) None statewide, and the card's title not in the reference: the most used candidate, by the same issuer rule,
         with at least POPULAR_MIN local titles and more than every other candidate. Outside an ASE test, every word of
         the candidate's own title (earlier titles left out) is a word of the card's title; two shared words are not
         enough, and a longer title holding the card's words is another thing (FST 1, the review of #3168).
     (e) Outside an ASE test, a card whose title ends in a course code in parentheses ("Administration of Justice
         (AJ 54)") names only a candidate carrying the same code.
     (f) Levels (levelKey): the card and the candidate name the same levels, roman numerals read as numbers; a card
         naming none reaches a statewide title naming one only through (c)'s lead (Firefighter Academy names
         Firefighter 1; Firefighter 2 never does).
     (g) A card whose own title is in the reference keeps it: only a statewide title with the same words and levels.
     (h) A credit-by-exam card keeps its own issuer (cardIssuerFor): its ASE-form title does not make ASE its issuer.
     Order: local titles descending, colleges descending, the lowercased title by code point (useCmp, lowerCmp).
     ONE rule with the pipeline: kb/title_in_use.py makes the same choice the Review proposal (kb/_build_exhibits_review.py,
     Sam's ruling of 2026-11-12, "suggest the best canonical title based on what's in use"). Both sides read
     tests/fixtures/title_in_use_cases.json (tests/title_in_use_test.py, tests/title_in_use_parity.test.js), which pins
     these constants, REL_STOP and the choices; change both or a test fails. */
  var STATEWIDE_LEAD = 3;
  var PAREN_CODE = /\(\s*([A-Z]{2,6})\s+([A-Z0-9]{1,6})\s*\)\s*$/;
  function parenCode(t) { var m = PAREN_CODE.exec(t || ""); return m ? m[1] + " " + m[2] : ""; }
  /* (f) the levels a title names: a number, a number and one letter A to H ("1A"), a roman numeral I to X read as its
     number ("Firefighter I" is "Firefighter 1"). The same pattern as kb/title_in_use.py _LEVEL; no lookbehind. */
  var LEVEL_TOKEN = /(?:^|[^A-Za-z0-9])(?:(\d+)([A-Ha-h])?|(X|IX|VIII|VII|VI|V|IV|III|II|I))(?![A-Za-z0-9])/g;
  var ROMAN = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10 };
  function levelKey(t) {
    var out = {}, m;
    LEVEL_TOKEN.lastIndex = 0;
    while ((m = LEVEL_TOKEN.exec(t || ""))) {
      out[m[3] ? String(ROMAN[m[3]]) : String(parseInt(m[1], 10)) + (m[2] || "").toUpperCase()] = 1;
    }
    return Object.keys(out).sort().join(" ");
  }
  function wordsKey(t) { return Object.keys(relWords(t)).sort().join(" "); }
  /* (i) kb/title_in_use.py both_halves: a statewide title shares at least half the card's words, and the card more
     than half of the title's (Flux Cored Arc Welding never names Introduction to Gas Tungsten Arc Welding; #4791). */
  function bothHalves(card, cand) {
    var kc = Object.keys(card), n = kc.filter(function (k) { return cand[k]; }).length;
    return !!kc.length && n * 2 >= kc.length && n * 2 > Object.keys(cand).length;
  }
  /* (d) every word of the candidate's own title is a word of the card's. */
  function wordsWithin(card, cand) {
    var kc = Object.keys(cand);
    return !!Object.keys(card).length && !!kc.length && kc.every(function (k) { return card[k]; });
  }
  /* The one order both sides use: local titles descending, colleges descending, then the lowercased title by code
     point (never a locale's collation). */
  /* kb/title_in_use.py in_use: the title in use for a card, under the box's issuer (issuerFor), or under its own
     (ownIssuer, a credit-by-exam card, rule h), where an ASE card names nothing: a precedent sits the other way (a
     credit-by-exam AUTO A1 title is under ASE A1), so where it belongs is Sam's call. */
  function relInUse(title, raw, issuer, ownIssuer) {
    var t = (title || "").trim();
    if (ownIssuer && aseOf(t, raw, issuer)) return null;
    var iss = ownIssuer ? (issuer || "").trim() : (issuerFor(t, issuer).trim() || issuer || "");
    return relAligned(relatedFor(t, raw, iss, []), t, iss);
  }
  /* (h) every exhibit behind the card is credit by exam by its MAP id (kb/exhibit_paths.py: CX, Cx, CBE). */
  function cbeCard(h) {
    var ids = (h && h.ids) || [];
    return ids.length > 0 && ids.every(function (i) { return /^(?:MAP|CPL)(?:CX|Cx|CBE)/.test(i); });
  }
  function lowerCmp(a, b) { a = a.toLowerCase(); b = b.toLowerCase(); return a < b ? -1 : a > b ? 1 : 0; }
  function useCmp(a, b) { return b.o.locals - a.o.locals || b.o.adopted - a.o.adopted || lowerCmp(a.o.t, b.o.t); }
  function relAligned(got, cardTitle, cardIssuer) {
    var t0 = (cardTitle || "").trim(), iss = (cardIssuer || "").trim();
    if (t0 && relInRef(t0) && relStatewide(t0)) return { kind: "self", o: state.rel.by[t0] };
    if (!iss) return null;
    var inRef = relInRef(t0), mine = relWords(t0), mineKey = wordsKey(t0), levels = levelKey(t0);
    var code = got.family ? "" : parenCode(t0);
    var near = got.rows.filter(function (x) {
      return !x.o.proposed && x.o.t !== t0 && x.o.issuer === iss && (got.family ? x.tier === 0 : x.tier <= 1)
        && (!code || parenCode(x.o.t) === code);
    });
    // (f) the same levels; a card naming none may reach a statewide title that names one, under (c)'s lead alone.
    // (i) outside an ASE test, the statewide title holds half the card's words and the card more than half of its own (#4791).
    var sw = near.filter(function (x) { return relStatewide(x.o.t) && (!levels || levelKey(x.o.t) === levels) && (got.family || bothHalves(mine, x.o.words || relWords(x.o.t))); }).sort(useCmp);
    // (g) a card already on a reference title keeps it, unless a statewide title has the same words and levels.
    if (inRef) sw = sw.filter(function (x) { return wordsKey(x.o.t) === mineKey && levelKey(x.o.t) === levels; });
    if (sw.length) {
      if (sw.length > 1 && sw[0].o.locals < STATEWIDE_LEAD * sw[1].o.locals) return null;
      return { kind: "statewide", o: sw[0].o };
    }
    if (inRef) return null;
    var pool = near.filter(function (x) { return levelKey(x.o.t) === levels && (got.family || wordsWithin(mine, relWords(x.o.t))); });
    var top = pool.slice().sort(useCmp)[0];
    if (!top || top.o.locals < POPULAR_MIN) return null;
    if (pool.some(function (x) { return x !== top && x.o.locals >= top.o.locals; })) return null;
    return { kind: "popular", o: top.o };
  }
  function relAlignWords(a) {
    var r = a.o, n = fmt(r.locals) + " local title" + (r.locals === 1 ? "" : "s")
      + (r.adopted ? ", articulated at " + fmt(r.adopted) + " college" + (r.adopted === 1 ? "" : "s") : "");
    if (a.kind === "self") return "This is a statewide exhibit.";
    return a.kind === "statewide" ? "This looks like the statewide exhibit " + r.t + " (" + n + "). "
      : "A popular title for this is " + r.t + " (" + n + "). ";
  }
  function relIdOf(t) { var h = 0; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function relInRef(t) { var x = state.rel.by && state.rel.by[t]; return !!(x && !x.proposed); }
  /* This visit's state for one card's panel: the target, the checks, the confirmation, the live rows. Never stored. */
  function relAct(o, got, mark, redraw) {
    var a = state.rel.act;
    if (!a || a.key !== o.key) a = state.rel.act = { key: o.key, target: "", checked: {}, ask: null, busy: false, note: "", live: null, liveKey: "" };
    var box = o.title.value.trim(), seen = {}, opts = [];
    function add(t) { if (t && !seen[t] && relInRef(t)) { seen[t] = 1; opts.push(t); } }
    if (mark) add(mark.o.t);
    add(box);
    got.rows.forEach(function (x) { add(x.o.t); });
    a.opts = opts;
    // The target is the aligned title when one is named, else the card's title (when it is in the reference), else
    // the reviewer's choice; a choice holds until the reviewer changes it.
    if (a.target && opts.indexOf(a.target) < 0) { a.target = ""; a.picked = false; }
    if (!a.picked) a.target = mark ? mark.o.t : relInRef(box) ? box : "";
    delete a.checked[a.target];
    // The live rows for every title the panel could change, and the target.
    var want = opts.slice().sort(), k = want.join("\u0001");
    if (a.liveKey !== k) { a.liveKey = k; a.live = null; relLiveLoad(want).then(function (live) { if (a.liveKey === k) { a.live = live; redraw(); } }); }
    a.targetWhy = !opts.length ? "No related title is in the reference, so nothing can take the others in."
      : !a.target ? "Choose the title the checked ones change to." : relTargetWhyNot(a.target, a);
    a.ok = !a.targetWhy;
    return a;
  }
  /* The saved rename rows on these titles, and the titles other rows rename or fold into them, read live. */
  var REL_LIVE_CHUNK = 20;
  function relLiveLoad(titles) {
    var key = anonKey();
    if (!key || !titles.length) return Promise.resolve({ error: key ? "" : "no reader key" , override: {}, merge: {}, into: {} });
    function q(t) { return encodeURIComponent('"' + t.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"'); }
    var base = SUPABASE_URL + "/rest/v1/kb_curation?select=course_id,field,value,reviewed_at&field=in.(" + FIELD_CRED_TITLE + "," + FIELD_MERGE_CONFIRM + ")"
      + "&order=course_id.asc,field.asc";
    function paged(url, from, acc) {
      return fetch(url, { headers: { "apikey": key, "Range-Unit": "items", "Range": from + "-" + (from + 999) } })
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function (rows) { acc = acc.concat(rows || []); return rows && rows.length === 1000 ? paged(url, from + 1000, acc) : acc; });
    }
    // In chunks of REL_LIVE_CHUNK titles, so a card with many related titles keeps each URL short; each chunk is
    // Range-paged, and any chunk that fails fails the whole read, which holds every title.
    var reads = [];
    for (var i = 0; i < titles.length; i += REL_LIVE_CHUNK) {
      var part = titles.slice(i, i + REL_LIVE_CHUNK);
      reads.push(paged(base + "&course_id=in.(" + part.map(function (t) { return q(CRED_PREFIX + t); }).join(",") + ")", 0, []));
      reads.push(paged(base + "&value=in.(" + part.map(q).join(",") + ")", 0, []));
    }
    return Promise.all(reads).then(function (got) {
      var out = { error: "", override: {}, merge: {}, into: {} };
      [].concat.apply([], got).forEach(function (row) {
        var t = String(row.course_id || "");
        if (t.indexOf(CRED_PREFIX) !== 0) return;
        t = t.slice(CRED_PREFIX.length);
        var v = row.value || "";
        if (row.field === FIELD_CRED_TITLE && titles.indexOf(t) >= 0) out.override[t] = v;
        if (row.field === FIELD_MERGE_CONFIRM && titles.indexOf(t) >= 0) out.merge[t] = v;
        if (v && v !== t && titles.indexOf(v) >= 0) { (out.into[v] = out.into[v] || {})[t] = 1; }
      });
      return out;
    }).catch(function (e) { return { error: String(e && e.message || e), override: {}, merge: {}, into: {} }; });
  }
  /* Why a related title cannot be checked, in words; "" when it can. */
  function relWhyNot(t, a, live) {
    live = live || a.live;
    if (t === a.target || !relInRef(t)) return null;
    if (state.rel.folded[t]) return null;
    if (!state.rel.plans) return "Reading the ruled plans…";
    if (state.rel.plans.error) return "The ruled plans could not be read (" + state.rel.plans.error + "), so it cannot be changed here.";
    if (renamePending(t)) return "In the rename batch; it is decided there.";
    if (state.rel.plans.blocked[t]) return state.rel.plans.blocked[t];
    var f = famOf(t);
    if (f) return "A member of " + f.name + "; the family's batch names it.";
    if (!live) return "Reading its saved rows…";
    if (live.error) return "Its saved rows could not be read (" + live.error + "), so it cannot be changed here.";
    var v = live.override[t];
    if (v && v !== t) return v === a.target && live.merge[t] === a.target ? "Already saved to combine into " + a.target + "."
      : "Already saved to be renamed " + v + "; the rename apply carries it.";
    // A merge confirm alone, naming another title, is a saved word too: it stays until a person settles it.
    var m = live.merge[t];
    if (m && m !== t && m !== a.target) return "A saved merge confirm combines it into " + m + ", with no rename beside it. It stays until a person "
      + "clears it: in the List, Edit its title to " + m + " and Save, then Edit it back and Save; the second save clears both rows.";
    var n = Object.keys(live.into[t] || {}).length;
    if (n) return fmt(n) + (n === 1 ? " title is" : " titles are") + " saved to combine into it, so it stays until they land.";
    return "";
  }
  function relTargetWhyNot(t, a, live) {
    live = live || a.live;
    if (!state.rel.plans || !live) return "Reading the saved rows…";
    if (state.rel.plans.error) return "The ruled plans could not be read (" + state.rel.plans.error + "), so nothing can be changed here.";
    if (live.error) return "The saved rows could not be read (" + live.error + "), so nothing can be changed here.";
    var b = state.rel.plans.blocked[t];
    if (b && !/into it\.$|to it\.$/.test(b)) return t + " cannot take the others in: " + b;
    var v = live.override[t];
    if (v && v !== t) return t + " is itself saved to be renamed " + v + "; choose that title.";
    var m = live.merge[t];
    if (m && m !== t) return t + " is itself saved to combine into " + m + "; choose that title.";
    if (famOf(t)) return t + " is a family member; its family's batch names it.";
    if (renamePending(t)) return t + " waits in the rename batch; decide it there first.";
    return "";
  }
  function relLocalsOf(t) { var x = state.rel.by && state.rel.by[t]; return x ? x.locals : 0; }
  function relAsk(a, titles) {
    a.note = "";
    if (!titles.length) { a.note = "Check one or more titles first."; render(); relFocus("exh-rel-note"); return; }
    a.ask = titles.slice();
    render();
    relFocus("exh-rel-ask-h");
  }
  function relFocus(id) { var e = document.getElementById(id); if (e) e.focus(); }
  /* The bar above the list: the target, the one control, the note, and the confirmation. */
  function relActBar(o, a, draw) {
    var bar = el("div", { cls: "exh-rel-acts" });
    if (a.opts.length) {
      var sel = el("select", { id: "exh-rel-target", cls: "exh-rel-sel" });
      if (!a.target) sel.appendChild(el("option", { value: "", text: "Choose a title" }));
      a.opts.forEach(function (t) { var op = el("option", { value: t, text: t }); if (t === a.target) op.selected = true; sel.appendChild(op); });
      sel.value = a.target;
      sel.addEventListener("change", function () { a.target = sel.value; a.picked = !!sel.value; a.ask = null; a.note = ""; render(); relFocus("exh-rel-target"); });
      bar.appendChild(el("label", { cls: "exh-small exh-rel-lab", "for": "exh-rel-target" }, ["Change related titles to"]));
      bar.appendChild(sel);
    }
    if (a.ok) bar.appendChild(word("Change the checked titles to " + a.target, function () {
      relAsk(a, Object.keys(a.checked).filter(function (t) { return relWhyNot(t, a) === ""; }));
    }, { cls: "exh-w exh-small", id: "exh-rel-go" }));
    else if (a.targetWhy) bar.appendChild(el("p", { cls: "exh-muted exh-small", text: a.targetWhy }));
    bar.appendChild(el("p", { cls: "exh-status exh-small", id: "exh-rel-note", role: "status", "aria-live": "polite", tabindex: "-1", text: a.note || "" }));
    if (a.ask && a.ask.length) {
      var n = a.ask.length, locals = a.ask.reduce(function (s, t) { return s + relLocalsOf(t); }, 0);
      var box = el("div", { cls: "exh-rel-confirm", role: "group", "aria-labelledby": "exh-rel-ask-h" });
      box.appendChild(el("p", { id: "exh-rel-ask-h", tabindex: "-1", role: "status", "aria-live": "polite", cls: "exh-strong exh-small",
        text: fmt(n) + (n === 1 ? " title, " : " titles, ") + fmt(locals) + " local title" + (locals === 1 ? "" : "s") + ", will combine into " + a.target + "." }));
      box.appendChild(el("ul", { cls: "exh-small exh-rel-asklist" }, a.ask.map(function (t) {
        var k = relLocalsOf(t);
        return el("li", { text: t + ", " + fmt(k) + " local title" + (k === 1 ? "" : "s") + ": combines into " + a.target + "; its name stays a search alias." });
      })));
      box.appendChild(el("p", { cls: "exh-muted exh-small", text: "The daily dry run pairs them and a reviewed rename apply merges the records. "
        + "Nothing a college or a student sees changes until then." }));
      box.appendChild(el("div", { cls: "exh-acts" }, [
        word(a.busy ? "Saving…" : "Save", function () { if (!a.busy) relSave(a); }, a.busy ? { disabled: "disabled", id: "exh-rel-save" } : { id: "exh-rel-save" }),
        word("Cancel", function () { a.ask = null; a.note = "Nothing was saved."; render(); relFocus(a.ok ? "exh-rel-go" : "exh-rel-note"); }, { id: "exh-rel-cancel" })]));
      bar.appendChild(box);
    }
    return bar;
  }
  /* Save: the reviewer signed in, the rows read again, then the rename batch's fold rows for each title. */
  function relSave(a) {
    var titles = a.ask.slice(), target = a.target, ends = {};
    a.busy = true; render(); relFocus("exh-rel-ask-h");
    return session().then(function (sess) {
      if (!sess) throw new Error("signin");
      return relLiveLoad(titles.concat([target]).sort()).then(function (live) {
        var why = relTargetWhyNot(target, a, live);
        if (why) throw new Error("held:" + why);
        titles.forEach(function (t) { var w = relWhyNot(t, a, live); if (w) throw new Error("held:" + t + ": " + w); });
        // The fold's guard on Sam's graded and cert-based groups, read the way foldWrite reads it.
        return foldGate(titles.map(function (t) { return [t, target]; }), "Press Save again", "related").then(function (g) {
          if (g.words) throw new Error("guard:" + g.words);
          // Each title writes the landing title the guard checked, the end of the target's chain of saved renames.
          titles.forEach(function (t, i) { ends[t] = g.ends[i]; });
          var plan = { renames: titles.map(function (t) { return { r: { current: t }, to: ends[t], merge: true }; }), skips: [] };
          return postRows(sess, renameRows(sess.email, plan).concat(foldLogRows(sess.email, g.logs)));
        });
      });
    }).then(function () {
      var land = ends[titles[0]] || target;
      titles.forEach(function (t) {
        var to = ends[t] || target;
        state.rel.folded[t] = to;
        delete a.checked[t];
        if (a.live) { a.live.override[t] = to; a.live.merge[t] = to; }
        listApply({ ut: t }, [[FIELD_CRED_TITLE, to], [FIELD_MERGE_CONFIRM, to]]);
      });
      a.busy = false; a.ask = null;
      a.note = "Saved: " + fmt(titles.length) + (titles.length === 1 ? " title combines" : " titles combine") + " into " + land
        + (land !== target ? ", where " + target + "'s saved rename lands" : "") + ". The daily dry run pairs them and a reviewed rename apply merges the records; each old title stays a search alias. They are in the List's Changed this visit.";
      render(); relFocus("exh-rel-note");
    }).catch(function (e) {
      var m = String(e && e.message || e);
      a.busy = false;
      if (m.indexOf("guard:") === 0) { a.note = m.slice(6); render(); relFocus("exh-rel-note"); return; }
      a.ask = null;
      a.note = m === "signin" ? "Sign in as a reviewer to save. Nothing was saved."
        : m.indexOf("held:") === 0 ? "Nothing was saved: " + m.slice(5) + " The panel shows the rows as they stand now."
        : "The save did not reach the reference (" + m + "). Nothing changed; try again.";
      if (m.indexOf("held:") === 0) { a.liveKey = ""; }
      render(); relFocus("exh-rel-note");
    });
  }

  /* The rename batch. */
  function renameBatches() { return (state.rel.data && state.rel.data.batches) || []; }
  function renameOpen(b) { return (b.rows || []).filter(function (r) { return !state.rb.done[r.current]; }); }
  function renameCount() { return renameBatches().reduce(function (n, b) { return n + renameOpen(b).length; }, 0); }
  function renameTitle(r) { var d = state.rb.drafts[r.current]; return (d != null ? d : r.proposed || "").replace(/\s+/g, " ").trim(); }
  function renameSkipped(r) { var s = state.rb.skip[r.current]; return s != null ? s : false; }
  /* A row is renamed when it has a title to take and is not skipped; a row with no title is left as it is. */
  function renamePlan(b) {
    var open = renameOpen(b), renames = [], skips = [], left = [];
    open.forEach(function (r) {
      var t = renameTitle(r);
      // A skip is saved for every row, one with no proposal too (its keep names the title kept as it is): before #3228
      // a skipped row with no proposal saved nothing and came back with every rebuild.
      if (renameSkipped(r)) skips.push(r);
      else if (t && t !== r.current) renames.push({ r: r, to: t });
      else left.push(r);
    });
    // Two titles that take one name: the certification's own issuer leads, then the most local titles; the rest
    // fold into it on a confirmed merge. A name already in the reference is a merge for every row.
    var groups = {};
    renames.forEach(function (x) { (groups[x.to] = groups[x.to] || []).push(x); });
    Object.keys(groups).forEach(function (to) {
      var have = state.rel.by[to], exists = !!(have && !have.proposed);
      groups[to].sort(function (a, c) {
        return (a.r.issuer !== b.issuer) - (c.r.issuer !== b.issuer) || c.r.locals - a.r.locals || a.r.current.localeCompare(c.r.current);
      }).forEach(function (x, k) { x.merge = exists || k > 0; });
    });
    return { renames: renames, skips: skips, left: left };
  }
  function renameRows(email, plan, at) {
    var rows = [], t0 = at ? new Date(at) : new Date();
    var lead = t0.toISOString(), rest = new Date(t0.getTime() + 1000).toISOString();
    plan.renames.forEach(function (x) {
      var id = CRED_PREFIX + x.r.current, when = x.merge ? rest : lead;
      rows.push({ course_id: id, field: FIELD_CRED_TITLE, value: x.to, reviewer_email: email, reviewed_at: when });
      // The title that leads is saved first, so the dry run renames it and folds the others into it.
      if (x.merge) rows.push({ course_id: id, field: FIELD_MERGE_CONFIRM, value: x.to, reviewer_email: email, reviewed_at: when });
    });
    plan.skips.forEach(function (r) {
      rows.push({ course_id: CRED_PREFIX + r.current, field: FIELD_RENAME_KEPT, value: r.proposed || r.current, reviewer_email: email, reviewed_at: lead });
    });
    return rows;
  }
  function approveRename(b) {
    var plan = renamePlan(b);
    if (!plan.renames.length && !plan.skips.length) { state.note = "Nothing to save: every row is left as it is."; state.rb.ask = false; render(); return Promise.resolve(); }
    state.rb.busy = true; render();
    var held = false;
    return session().then(function (sess) {
      if (!sess) throw new Error("signin");
      // A merge in the batch folds one title into another: the fold's guard on Sam's groups, read the way foldWrite reads it.
      var merges = plan.renames.filter(function (x) { return x.merge; });
      return foldGate(merges.map(function (x) { return [x.r.current, x.to]; }), "Press Save the batch again", "batch").then(function (g) {
        if (g.words) { held = g.words; return null; }
        // Each merge writes the landing title the guard checked, the end of its target's chain of saved renames.
        merges.forEach(function (x, i) { x.to = g.ends[i]; });
        return postRows(sess, renameRows(sess.email, plan).concat(foldLogRows(sess.email, g.logs)));
      });
    }).then(function () {
      if (held) { state.rb.busy = false; state.note = held; render(); return; }
      plan.renames.forEach(function (x) { state.rb.done[x.r.current] = "renamed"; });
      plan.skips.forEach(function (r) { state.rb.done[r.current] = "skipped"; });
      state.rb.busy = false; state.rb.ask = false;
      state.note = "Saved " + fmt(plan.renames.length) + " rename" + (plan.renames.length === 1 ? "" : "s")
        + (plan.skips.length ? " and " + fmt(plan.skips.length) + " skipped" : "") + ". The daily dry run reads them and the rename apply moves "
        + "the reference; each old title stays a search alias. Nothing a college or a student sees has changed yet.";
      render();
    }).catch(function (e) { state.rb.busy = false; failed(e); render(); });
  }
  /* A row decided since the file was built (an override or a skip saved on kb_curation) has left the batch. */
  function reconcileRename(d) {
    var key = anonKey(), since = d && d.generated_at, ids = [], byId = {};
    ((d && d.batches) || []).forEach(function (b) { (b.rows || []).forEach(function (r) { byId[CRED_PREFIX + r.current] = r; }); });
    ids = Object.keys(byId);
    if (!key || !since || !ids.length) return Promise.resolve();
    var quoted = ids.map(function (i) { return encodeURIComponent('"' + i.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"'); });
    var url = SUPABASE_URL + "/rest/v1/kb_curation?select=course_id,field,value,reviewed_at"
      + "&field=in.(" + [FIELD_CRED_TITLE, FIELD_RENAME_KEPT].join(",") + ")"
      + "&reviewed_at=gt." + encodeURIComponent(since) + "&course_id=in.(" + quoted.join(",") + ")";
    return fetch(url, { headers: { "apikey": key, "Range-Unit": "items", "Range": "0-999" } })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (rows) {
        (rows || []).forEach(function (row) {
          var r = byId[row.course_id];
          if (!r || !row.value) return;
          if (row.field === FIELD_CRED_TITLE && row.value !== r.current) state.rb.done[r.current] = "renamed";
          if (row.field === FIELD_RENAME_KEPT && row.value === (r.proposed || r.current)) state.rb.done[r.current] = "skipped";
        });
        state.rb.readErr = "";
      })
      // The file's rows stand, and the batch says so: a decision saved since the build may show again (#3228).
      .catch(function (e) { state.rb.readErr = String(e && e.message || e); });
  }
  /* Students who hold credit under each title in the batch: an allowed reviewer only, k=10 in the database. */
  function loadRenameStudents() {
    var keys = [], ids = [];
    renameBatches().forEach(function (b) {
      (b.rows || []).forEach(function (r) { (r.ids || []).forEach(function (id) { keys.push(r.current); ids.push(id); }); });
    });
    return session().then(function (sess) {
      if (!sess) { state.rb.students = null; state.rb.studentsWord = "signin"; return; }
      if (!ids.length) { state.rb.students = {}; state.rb.studentsWord = "ok"; return; }
      return fetch(SUPABASE_URL + "/rest/v1/rpc/exhibit_title_students", {
        method: "POST", headers: headers(sess), body: JSON.stringify({ p_keys: keys, p_ids: ids })
      }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function (rows) {
          if (!rows.length) { state.rb.students = null; state.rb.studentsWord = "refused"; return; }
          var by = {};
          rows.forEach(function (row) { by[row.key] = { students: row.students, suppressed: !!row.suppressed }; });
          state.rb.students = by; state.rb.studentsWord = "ok";
        });
    }).catch(function () { state.rb.students = null; state.rb.studentsWord = "error"; });
  }
  function renameStudents(r) {
    var w = state.rb.studentsWord;
    if (w !== "ok") return w === "signin" ? "Reviewers only" : w === "refused" ? "Reviewers only" : w === "error" ? "Not read" : "Reading";
    var s = state.rb.students[r.current];
    return !s ? "None" : s.suppressed ? "Fewer than 10" : s.students ? fmt(s.students) : "None";
  }
  function renameTile() {
    var n = renameCount(), have = !!state.rel.data;
    var b = el("button", {
      type: "button", cls: "exh-step", "aria-pressed": state.filter === RENAME ? "true" : "false",
      "data-tip": TIPS[RENAME], "aria-label": RENAME + ", " + (have ? fmt(n) : "not built yet") + ". " + TIPS[RENAME]
    }, [el("span", { cls: "exh-sn", text: have ? fmt(n) : "–" }), el("span", { cls: "exh-sl", text: RENAME })]);
    if (!have) b.disabled = true;
    else b.addEventListener("click", function () { state.filter = RENAME; state.note = ""; state.rb.ask = false; render(); loadRenameStudents().then(render); });
    return b;
  }
  function renameCard(b) {
    var open = renameOpen(b), plan = renamePlan(b), rule = (state.rel.data && state.rel.data.rule) || {};
    var box = el("section", { cls: "exh-card exh-rb", "aria-labelledby": "exh-rb-h-" + b.id });
    box.appendChild(el("h3", { cls: "exh-q", id: "exh-rb-h-" + b.id, text: b.label + " titles to rename (" + fmt(open.length) + ")" }));
    box.appendChild(el("p", { cls: "exh-small" }, ["Titles in the reference that do not read ", el("b", { text: b.format }), ". ",
      rule.words ? el("span", { cls: "exh-muted", text: "Ruling" + (rule.date ? ", " + rule.date : "") + ": “" + rule.words + "”" }) : null]));
    box.appendChild(el("p", { cls: "exh-small exh-muted", text: "Nothing is renamed until you approve. Edit a proposed title, or skip a row, before you do. "
      + "An approved title keeps its old name as a search alias, and its local titles, colleges and students move with it. "
      + "A row with no proposed title names more than one test or no test; it stays as it is unless you write a title. "
      + "A title that combines into another keeps each local exhibit's own path and assessor, shown under it." }));
    if (!open.length) { box.appendChild(el("p", { cls: "exh-empty", text: "Every title in this batch is decided." })); return box; }
    var cols = el("colgroup", null, [["26%"], ["34%"], ["8%"], ["9%"], ["9%"], ["14%"]].map(function (w) { var c = el("col"); c.style.width = w[0]; return c; }));
    var head = el("thead", null, [el("tr", null, ["Current title", "Proposed title", "Local titles", "Colleges", "Students", "Decision"].map(function (h) {
      return el("th", { scope: "col", text: h });
    }))]);
    var tb = el("tbody");
    open.forEach(function (r, i) {
      var inp = el("input", { type: "text", cls: "exh-rb-in", id: "exh-rb-" + b.id + "-" + i, autocomplete: "off",
        "aria-label": "Proposed title for " + r.current, placeholder: "No single certification name" });
      inp.value = state.rb.drafts[r.current] != null ? state.rb.drafts[r.current] : r.proposed || "";
      var skipped = renameSkipped(r);
      var fate = el("span", { cls: "exh-small" });
      function say() {
        var t = renameTitle(r), x = null;
        plan = renamePlan(b);
        plan.renames.forEach(function (p) { if (p.r === r) x = p; });
        // Until the batch is saved nothing is renamed, so the row says what approving will do (#3228: a row read
        // "Renamed" before any save, and Sam took it for a decision that had not held).
        fate.textContent = renameSkipped(r) ? "Skipped: keeps its title"
          : !t || t === r.current ? "Left as it is" : x && x.merge ? "Combines into the title of that name on approval" : "Renames on approval";
      }
      inp.addEventListener("input", function () { state.rb.drafts[r.current] = inp.value; say(); count(); });
      if (skipped) inp.disabled = true;
      say();
      tb.appendChild(el("tr", skipped ? { cls: "exh-rb-skip" } : null, [
        el("th", { scope: "row" }, [el("span", { cls: "exh-rb-cur", text: r.current }),
          el("span", { cls: "exh-muted exh-small", text: r.kind_label + (r.why ? ": " + r.why : "") + (r.issuer ? " · " + r.issuer : "") }),
          pathsNode(r.paths, r.issuer)]),
        el("td", null, [inp]),
        el("td", { text: fmt(r.locals) }),
        el("td", { text: r.adopted ? fmt(r.adopted) + " articulate it" : "None yet" }),
        el("td", { text: renameStudents(r) }),
        el("td", null, [fate, " ", word(skipped ? "Include" : "Skip", function () { state.rb.skip[r.current] = !skipped; state.rb.ask = false; render(); },
          { cls: "exh-w exh-small", "aria-label": (skipped ? "Include " : "Skip ") + r.current })])]));
    });
    box.appendChild(el("div", { cls: "exh-rb-scroll", role: "region", tabindex: "0", "aria-label": b.label + " titles to rename" }, [
      el("table", { cls: "exh-rb-table" }, [cols, head, tb])]));
    var acts = el("div", { cls: "exh-acts" });
    var go = word("", function () { state.rb.ask = true; render(); });
    function count() {
      plan = renamePlan(b);
      go.textContent = "Approve the batch (" + fmt(plan.renames.length) + " rename" + (plan.renames.length === 1 ? "" : "s") + ")";
    }
    count();
    if (!state.rb.ask) acts.appendChild(go);
    else {
      box.appendChild(el("p", { cls: "exh-small", role: "status" }, ["Save " + fmt(plan.renames.length) + " rename" + (plan.renames.length === 1 ? "" : "s")
        + (plan.skips.length ? ", and " + fmt(plan.skips.length) + " skipped so they do not come back" : "") + "? "
        + fmt(plan.renames.filter(function (x) { return x.merge; }).length) + " combine into another title of the same name. "
        + fmt(plan.left.length) + " stay as they are, still in this batch."]));
      acts.appendChild(word(state.rb.busy ? "Saving…" : "Save the batch", function () { if (!state.rb.busy) approveRename(b); }, state.rb.busy ? { disabled: "disabled" } : null));
      acts.appendChild(word("Cancel", function () { state.rb.ask = false; render(); }));
    }
    box.appendChild(acts);
    return box;
  }
  /* The saved decisions could not be read from COBI, so the file's cards or rows stand as built (#3228 fix 1). */
  function unreadNote(built, err, what) {
    return el("p", { cls: "exh-small exh-unread", role: "status", text: "The decisions saved since " + stamp(built)
      + " could not be read from COBI (" + err + "), so a " + what + " decided since then may show again here. Your saves are kept; "
      + "reload to read them, or wait for tonight's rebuild." });
  }
  function renderRename(wrap) {
    var d = state.rel.data, bs = renameBatches();
    wrap.appendChild(el("p", { cls: "exh-muted exh-small", text: "Built " + stamp(d.generated_at) + " from every title in the reference. "
      + "One batch a certification issuer." + ((d.waiting || []).length ? " Waiting until this one is decided: " + d.waiting.join(", ") + "." : "") }));
    if (state.rb.readErr) wrap.appendChild(unreadNote(d.generated_at, state.rb.readErr, "row"));
    wrap.appendChild(el("p", { cls: "exh-status", role: "status", "aria-live": "polite", text: state.note || "" }));
    if (state.rb.studentsWord === "signin" && window.CPL_REVIEWER_SIGNIN && typeof window.CPL_REVIEWER_SIGNIN.mountInto === "function") {
      var mount = el("div", { cls: "exh-signin" });
      wrap.appendChild(mount);
      window.CPL_REVIEWER_SIGNIN.mountInto(mount, { title: "Sign in to approve",
        blurb: "A reviewer's sign-in saves the batch and shows the students on each title.", returnTab: "exhibits" });
    }
    familyExceptionCards().forEach(function (c) { wrap.appendChild(c); });
    if (!bs.length) { wrap.appendChild(el("p", { cls: "exh-empty", text: "No rename batch is built." })); return; }
    bs.forEach(function (b) { wrap.appendChild(renameCard(b)); });
  }
  /* A family's members whose mix the parser cannot code fully, one list for a person to code (Sam's "family as a field",
     as COBIx relayed it on #3110): an "or", or a part ASE does not award, which joins the bundle "with" its ASE tests.
     Each carries the family all the same; the list only asks a person to say what the mix is. */
  function familyExceptionCards() {
    var fams = (state.rel.data && state.rel.data.families) || {}, out = [];
    Object.keys(fams).forEach(function (name, i) {
      var ex = fams[name].exceptions || [];
      if (!ex.length) return;
      var box = el("section", { cls: "exh-card exh-rb exh-famx", "aria-labelledby": "exh-famx-h-" + i });
      box.appendChild(el("h3", { cls: "exh-q", id: "exh-famx-h-" + i, text: name + ": titles to code by hand (" + fmt(ex.length) + ")" }));
      // Sam, 5:38 AM PT 2026-11-13 (#3228): "I would just defer to it's mix as written unless there was an obvious error".
      // Every other member is named from its mix as written (kb/test_mix.py); these are the mixes the parser cannot read.
      box.appendChild(el("p", { cls: "exh-small exh-muted", text: "Each title carries the family. Every other bundle is named from its mix "
        + "as written, a part that is not an ASE test after “with” (ruling, 2026-11-13). The parser cannot read these, for the reason under "
        + "each title, so none is in the batch below; each waits for a person to say what its mix is." }));
      var cols = el("colgroup", null, ["40%", "24%", "18%", "18%"].map(function (w) { var c = el("col"); c.style.width = w; return c; }));
      var head = el("thead", null, [el("tr", null, ["Title", "Its mix as written", "ASE tests", "With"].map(function (h) {
        return el("th", { scope: "col", text: h }); }))]);
      var tb = el("tbody");
      ex.forEach(function (e) {
        tb.appendChild(el("tr", null, [el("th", { scope: "row" }, [el("span", { text: e.title }),
          e.why ? el("span", { cls: "exh-muted exh-small exh-famx-why", text: "Why: " + e.why }) : null]), el("td", { text: e.mix }),
          el("td", { text: (e.tests || []).join(", ") || "None" }), el("td", { text: (e.with || []).join(", ") || "Nothing else" })]));
      });
      box.appendChild(el("div", { cls: "exh-rb-scroll", role: "region", tabindex: "0", "aria-label": name + " titles to code by hand" }, [
        el("table", { cls: "exh-rb-table" }, [cols, head, tb])]));
      out.push(box);
    });
    return out;
  }

  /* ── the actions ── */
  function decided(h, note, saved, info) {
    info = info || {};
    var prev = h.saved || null;
    state.history.push({ raw: h.raw, saved: saved == null ? null : saved, prev: prev, fresh: true });
    state.fwd = [];
    state.log.push({ raw: h.raw, proposed: h.title || "", saved: saved == null ? "" : saved, issuer: info.issuer || "", choice: info.choice || "",
      sites: info.sites || "", prev: prev, at: new Date().toISOString(), undone: false });
    h.saved = saved || h.saved;
    state.done[h.raw] = true; state.decidedHere[h.raw] = true;
    delete state.drafts[h.raw];
    state.teachDraft = "";
    state.note = note;
    state.teach = false; state.openCollege = null;
    state.showAllArt = state.showAllCould = state.showUnder = false;
    render();
    var t = document.getElementById("exh-title");
    if (t) t.focus();
  }
  function failed(e) {
    state.note = e && e.message === "signin"
      ? "Sign in as a reviewer to save."
      : "The save did not reach the reference (" + (e && e.message || "no answer") + "). Nothing changed; try again.";
    render();
  }
  function keepCurrent(h, box, issuer) {
    if (reviewSaveOff()) { state.note = reviewSaveOff(); render(); return; }
    if (h.step === CONFLICT) {
      var kept = h.saved || h.raw.trim();
      saveRevision(h.raw, kept, issuer, h.title)
        .then(function () { return movedSites(h, kept); })
        .then(function (sites) { decided(h, "Saved “" + kept + "” over the reviewed title “" + h.title + "”. The nightly run moves it while that title still stands." + sitesNote(sites), kept, { issuer: issuer, choice: "Kept current title", sites: sites }); })
        .catch(failed);
      return;
    }
    saveAssignment(h.raw, h.raw.trim(), issuer)
      .then(function () { return movedSites(h, h.raw.trim()); })
      .then(function (sites) { decided(h, "Saved “" + h.raw.trim() + "” as its own title. The nightly run adds it to the reference." + sitesNote(sites), h.raw.trim(), { issuer: issuer, choice: "Kept current title", sites: sites }); })
      .catch(failed);
  }
  function changeToProposed(h, box, issuer) {
    if (reviewSaveOff()) { state.note = reviewSaveOff(); render(); return; }
    var title = (box || "").trim();
    if (!title) { state.note = "Write a canonical title first."; render(); return; }
    if (h.step === CONFLICT) {
      if (title !== h.title) {
        saveRevision(h.raw, title, issuer, h.title)
          .then(function () { return movedSites(h, title); })
          .then(function (sites) { decided(h, "Saved “" + title + "” over the reviewed title “" + h.title + "”. The nightly run moves it while that title still stands." + sitesNote(sites), title, { issuer: issuer, choice: "Changed to edited title", sites: sites }); })
          .catch(failed);
        return;
      }
      clearAssignment(h.raw)
        .then(function () { return movedSites(h, title); })
        .then(function (sites) { decided(h, "Cleared the saved assignment; the reference's title “" + title + "” stands." + sitesNote(sites), title, { issuer: issuer, choice: "Cleared the saved assignment", sites: sites }); })
        .catch(failed);
      return;
    }
    saveAssignment(h.raw, title, issuer)
      .then(function () { return movedSites(h, title); })
      .then(function (sites) { decided(h, "Saved “" + title + "”. The nightly run adds it to the reference." + sitesNote(sites), title,
        { issuer: issuer, choice: title === (h.title || "") ? "Changed to proposed title" : "Changed to edited title", sites: sites }); })
      .catch(failed);
  }
  /* The credential a card's title names in the reference, once the credentials are read; null otherwise. */
  function credOf(ut) {
    ut = String(ut || "").trim();
    return ((state.cs && state.cs.rows) || []).filter(function (r) { return r.ut === ut; })[0] || null;
  }
  /* Training sites moved down from the issuer on a card (Sam, 2026-11-22: "I wanted to copy the Issuer down to the
     Training Site and change the Issuer to CCC"): saved with the card's choice, to the credential its saved title names,
     beside the sites it already holds. Resolves to the sites it saved, joined, or "" where none moved. */
  function movedSites(h, savedTitle) {
    var mv = state.siteMoves[h.raw];
    if (!mv || !mv.sites.length) return Promise.resolve("");
    if (!state.cs.rows) return loadCredentials().then(function () { return movedSites(h, savedTitle); }, function () { return "(not saved: the reference could not be read)"; });
    var r = credOf(savedTitle);
    if (!r) { delete state.siteMoves[h.raw]; return Promise.resolve("(not saved: “" + savedTitle + "” is not in the reference yet)"); }
    var cur = credCurrent(r).sites, have = cur.map(function (x) { return x.site.toLowerCase(); });
    var sites = cur.concat(mv.sites.filter(function (x) { return have.indexOf(x.toLowerCase()) === -1; }).map(function (x) { return { site: x }; }));
    return session().then(function (sess) {
      if (!sess) throw new Error("signin");
      return Promise.all([saveCredRow(sess, r.ut, FIELD_CRED_SITES, JSON.stringify(sites)), saveCredRow(sess, r.ut, FIELD_CRED_TRAINER, joinSites(sites))]);
    }).then(function (rs) {
      if (!rs.every(function (x) { return x.ok; })) throw new Error("HTTP " + rs.map(function (x) { return x.status; }).join("/"));
      var o = state.cs.overlay[r.ut] = state.cs.overlay[r.ut] || {}, now = new Date().toISOString();
      o.sites = JSON.stringify(sites); o.sitesAt = now; o.trainer = joinSites(sites); o.trainerAt = now;
      delete state.siteMoves[h.raw];
      return joinSites(sites);
    }, function (e) { return "(not saved: " + (e && e.message || "no answer") + ")"; });
  }
  function sitesNote(sites) {
    if (!sites) return "";
    return /^\(not saved/.test(sites) ? " The training sites were " + sites.slice(1, -1) + "; set them under Training sites." : " Training sites saved: " + sites + ".";
  }
  function resetCard() {
    state.teach = false; state.openCollege = null; state.teachDraft = ""; state.bulkAsk = false;
    state.showAllArt = state.showAllCould = state.showUnder = false;
  }
  function skip(list) {
    if (list[state.cur]) state.history.push({ raw: list[state.cur].raw, skipped: true });
    state.cur = list.length ? (state.cur + 1) % list.length : 0;
    state.note = "";
    resetCard();
    render();
  }
  /* Previous and Next (Sam, 2026-11-22: "The Back button seems to be an Undo button--when I go back it resets the
     recommended title. It's good to have an Undo button but should not be confused with Back. Related to this I need a
     navigation method to advance forward and back without changing any data"). Previous returns to the last card decided
     or skipped this visit, its box holding what was saved for it; Next goes forward again over the cards Previous stepped
     back over, then on to the next card. Neither writes anything: a saved card stays saved until a new choice replaces it.
     Undo (below) is the one that clears a save. */
  function openCard(raw, words) {
    var h = state.data.held.filter(function (x) { return x.raw === raw; })[0];
    if (!h) return null;
    delete state.done[h.raw]; delete state.decidedHere[h.raw];
    var list = shown();
    if (list.indexOf(h) < 0) { state.filter = ""; list = shown(); }
    state.cur = Math.max(0, list.indexOf(h));
    if (h.saved && !state.drafts[h.raw]) state.drafts[h.raw] = { title: h.saved };
    state.note = words;
    resetCard();
    return h;
  }
  function focusTitle() { var t = document.getElementById("exh-title"); if (t) t.focus(); }
  /* A card Previous reopened that holds a save goes back to the done pile when Next moves on from it, as it was. */
  function leaveCard(list) {
    var h = list[state.cur];
    if (!h) return null;
    if (h.saved && state.history.concat(state.fwd).some(function (e) { return e.raw === h.raw && e.saved; })) { state.done[h.raw] = true; delete state.drafts[h.raw]; }
    return h;
  }
  function prevCard() {
    var last = state.history.pop();
    if (!last) return;
    var here = leaveCard(shown());
    if (here) state.fwd.push({ raw: here.raw, saved: here.saved || null, nav: true });
    var h = openCard(last.raw, "");
    if (!h) { render(); return; }
    if (last.saved) h.saved = last.saved;
    state.note = "Previous: “" + h.raw + "”." + (h.saved ? " Saved this visit or earlier as “" + h.saved + "”; nothing changes unless you save again." : " Nothing was saved for it.");
    render(); focusTitle();
  }
  function nextCard(list) {
    var ahead = state.fwd.pop();
    if (!ahead) { skip(list); return; }
    var here = leaveCard(list);
    if (here) state.history.push({ raw: here.raw, saved: here.saved || null, nav: true });
    var h = openCard(ahead.raw, "");
    if (!h) { render(); return; }
    state.note = "Next: “" + h.raw + "”." + (h.saved ? " Saved as “" + h.saved + "”; nothing changes unless you save again." : "");
    render(); focusTitle();
  }
  /* Undo the last save made this visit, where the card held no save before it: its rows are cleared and the card returns
     to the queue as it was built. A save that replaced an earlier one is changed by choosing again, never cleared. */
  function lastUndoable() {
    for (var i = state.log.length - 1; i >= 0; i--) { var e = state.log[i]; if (!e.undone && e.saved && !e.prev && e.choice !== "Cleared the saved assignment") return e; }
    return null;
  }
  function undo() {
    var e = lastUndoable();
    if (!e) return;
    if (reviewSaveOff()) { state.note = reviewSaveOff(); render(); return; }
    clearAssignment(e.raw).then(function () {
      e.undone = true;
      state.history = state.history.filter(function (x) { return x.raw !== e.raw; });
      state.fwd = state.fwd.filter(function (x) { return x.raw !== e.raw; });
      var h = state.data.held.filter(function (x) { return x.raw === e.raw; })[0];
      if (h) { h.saved = null; delete state.drafts[h.raw]; }
      openCard(e.raw, "");
      state.note = "Undone: the save of “" + e.saved + "” for “" + e.raw + "” is cleared, and the card is back as it was built."
        + (e.sites ? " The training sites saved with it stay; change them under Training sites." : "");
      render(); focusTitle();
    }).catch(failed);
  }
  /* ── Another look's actions ── */
  function swDecided(c, kind, title, note) {
    state.sw.history.push({ id: c.id, kind: kind, title: title });
    state.sw.saved[c.id] = kind;
    state.sw.done[c.id] = true;
    delete state.sw.drafts[c.id];
    delete state.sw.issuers[c.id];
    state.sw.bulkAsk = false;
    state.note = note;
    render();
    var t = document.getElementById("exh-sw-title");
    if (t) t.focus();
  }
  function swChange(c, box) {
    var title = (box || "").trim();
    if (!title) { state.note = "Write a canonical title first."; render(); return; }
    if (title === c.current) { swKeep(c); return; }
    saveSweep([c], "change", [title])
      .then(function () {
        swDecided(c, "change", title, "Saved “" + title + "” for " + fmt(c.locals.length) + " local title"
          + (c.locals.length === 1 ? "" : "s") + ". The nightly run moves them while “" + c.current + "” still stands.");
      }).catch(failed);
  }
  function swKeep(c) {
    saveSweep([c], "keep", [c.current])
      .then(function () { swDecided(c, "keep", c.current, "Kept “" + c.current + "”. This proposal will not come back."); })
      .catch(failed);
  }
  function swSkip(list) {
    if (list[state.sw.cur]) state.sw.history.push({ id: list[state.sw.cur].id, skipped: true });
    state.sw.cur = list.length ? (state.sw.cur + 1) % list.length : 0;
    state.note = ""; state.sw.bulkAsk = false;
    render();
  }
  function swBack() {
    var last = state.sw.history.pop();
    if (!last) return;
    var c = ((state.sw.data && state.sw.data.cards) || []).filter(function (x) { return x.id === last.id; })[0];
    if (!c) { render(); return; }
    delete state.sw.done[c.id];
    var list = sweepShown();
    if (list.indexOf(c) < 0) { state.sw.rule = ""; list = sweepShown(); }
    state.sw.cur = Math.max(0, list.indexOf(c));
    state.note = "Back to “" + c.current + "”." + (last.kind === "change" ? " You saved “" + last.title + "”; a new choice replaces it."
      : last.kind === "keep" ? " You kept the current title; a new choice replaces it." : "");
    state.sw.bulkAsk = false;
    render();
  }
  function swAcceptAll(list) {
    var cards = list.slice();
    var titles = cards.map(function (c) { var d = state.sw.drafts[c.id]; return String(d != null ? d : c.proposed).trim(); });
    cards = cards.filter(function (c, i) { return titles[i] && titles[i] !== c.current; });
    titles = titles.filter(function (t, i) { return t && t !== list[i].current; });
    if (!cards.length) return;
    state.sw.bulkBusy = true; render();
    saveSweep(cards, "change", titles).then(function () {
      cards.forEach(function (c, i) {
        state.sw.history.push({ id: c.id, kind: "change", title: titles[i] });
        state.sw.saved[c.id] = "change"; state.sw.done[c.id] = true; delete state.sw.drafts[c.id];
      });
      state.sw.bulkBusy = false; state.sw.bulkAsk = false; state.sw.cur = 0;
      state.note = "Saved the proposed title for " + fmt(cards.length) + " cards. The nightly run moves them. Back returns to them one at a time.";
      render();
    }).catch(function (e) { state.sw.bulkBusy = false; state.sw.bulkAsk = false; failed(e); });
  }

  /* Accept all proposed titles (Sam, 2026-10-31): every title in the list on screen takes its proposed
     title and issuer, a typed edit where there is one. A conflict with the reference stays for a person, and
     a title someone already saved keeps that save: the bulk word never overwrites a person's decision. */
  /* A card whose official name is not on file (kb/_build_exhibits_review.py needs_official_name) is never accepted in
     bulk: its title waits for a person on its own card (the review of #3168). */
  function bulkNoName(list) {
    return list.filter(function (h) { return h.step !== CONFLICT && !h.saved && h.needs_official_name; }).length;
  }
  function bulkItems(list) {
    return list.filter(function (h) { return h.step !== CONFLICT && !h.saved && !h.needs_official_name; }).map(function (h) {
      var d = state.drafts[h.raw] || {};
      var title = String(d.title != null ? d.title : (h.title || "")).trim();
      return { h: h, raw: h.raw, title: title, issuer: String(d.issuer != null ? d.issuer : issuerFor(title, h.issuer)).trim() };
    }).filter(function (it) { return !!it.title; });
  }
  function acceptAll(list) {
    if (reviewSaveOff()) { state.note = reviewSaveOff(); render(); return; }
    var items = bulkItems(list);
    if (!items.length) return;
    state.bulkBusy = true; render();
    saveMany(items).then(function () {
      items.forEach(function (it) {
        state.history.push({ raw: it.raw, saved: it.title });
        it.h.saved = it.title;
        state.done[it.raw] = true; state.decidedHere[it.raw] = true;
        delete state.drafts[it.raw];
      });
      state.bulkBusy = false; state.cur = 0;
      resetCard();
      state.note = "Saved the proposed title for " + fmt(items.length) + " titles. The nightly run adds them to the reference. Back returns to them one at a time.";
      render();
    }).catch(function (e) { state.bulkBusy = false; state.bulkAsk = false; failed(e); });
  }
  function teachText(h, words, box, issuer) {
    return "Add a CER procedure (from the Exhibits tab, " + new Date().toISOString().slice(0, 10) + "): "
      + (words || "").trim() + "\nExample: “" + h.raw + "” should read “" + (box || h.title) + "”"
      + (issuer ? ", issued by " + issuer : "") + ".\nPaste the procedures run's dry run here; no investigation.";
  }
  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return Promise.reject(new Error("no clipboard"));
  }

  /* ── the page ── */
  function tile(label, n, of, words, aside, instead) {
    var kids = [el("span", { cls: "exh-tl", text: label })];
    var tn = el("span", { cls: "exh-tn" }, [el("b", { text: n == null ? (instead || "Could not be read") : fmt(n) })]);
    if (of != null) tn.appendChild(document.createTextNode(" of " + fmt(of)));
    kids.push(tn);
    if (of) {
      var bar = el("span", { cls: "exh-bar", role: "img", "aria-label": pct(n, of) + " percent" });
      var i = el("i"); i.style.width = pct(n, of) + "%"; bar.appendChild(i); kids.push(bar);
    }
    kids.push(el("span", { cls: "exh-tt", text: words }));
    if (aside) kids.push(el("span", { cls: "exh-ts", text: aside }));
    return el("div", { cls: "exh-tile", role: "listitem" }, kids);
  }
  function studentsTile() {
    var t = state.total;
    if (state.studentsWord === "ok" && t) {
      return tile("Students waiting", t.suppressed ? null : t.students, null,
        "students hold credit on titles still held", "Most students first");
    }
    var w = state.studentsWord;
    var why = w === "signin" ? "Sign in as a reviewer to see them"
      : w === "refused" ? "Your sign-in is not a reviewer's" : w === "error" ? "The count did not load" : "";
    var big = w === "signin" || w === "refused" ? "Reviewers only" : w === "error" ? "Could not be read"
      : w === "ok" ? "Too few to show" : "Reading";
    return tile("Students waiting", null, null, "students hold credit on titles still held", why, big);
  }
  /* Sam's Exhibits review list (COBIx, issue comment 6827701373, point 2): the renamed titles a person should look at,
     from kb/credential_aliases.py review_list() by way of the review file. A tile with the count, and the titles in
     plain words under it; a returned title no one acknowledged says so first. */
  var REVIEW_KINDS = [["brought back, not acknowledged", "brought back with no record", "brought back with no record"],
    ["brought back", "brought back", "brought back"], ["dead end", "dead end", "dead ends"], ["dead retire", "dead retire", "dead retires"]];
  function reviewKinds(list) {
    return REVIEW_KINDS.slice(1).map(function (k) {   // the unacknowledged count follows on its own, against its target
      var n = list.filter(function (r) { return r.kind === k[0]; }).length;
      return n ? fmt(n) + " " + (n === 1 ? k[1] : k[2]) : "";
    }).filter(Boolean).join(", ");
  }
  function reviewListTile(d) {
    var list = d.review_list;
    if (!list) return tile("Renamed titles", null, null, "renamed titles a person should look at", "", "Not built yet");
    var t = (d.tiles || {}).review_list || {};
    return tile("Renamed titles", list.length, null, "renamed titles a person should look at",
      reviewKinds(list) + (list.length ? "; " + fmt(t.unacknowledged || 0) + " brought back with no record (target 0)" : ""));
  }
  function reviewListBox(d) {
    var list = d.review_list || [];
    if (!list.length) return null;
    var order = REVIEW_KINDS.map(function (k) { return k[0]; });
    var rows = list.slice().sort(function (a, b) { return order.indexOf(a.kind) - order.indexOf(b.kind); });
    var box = el("details", { cls: "exh-l-rxmore exh-small", id: "exh-renamed", open: state.rlOpen ? true : null }, [
      el("summary", { text: "The " + fmt(list.length) + " renamed title" + (list.length === 1 ? "" : "s") + " to look at" }),
      el("ul", { cls: "exh-l-rxlist", "aria-label": "Renamed titles to look at" }, rows.map(function (r) {
        return el("li", null, [el("span", { cls: "exh-strong", text: r.title }),
          el("span", { cls: "exh-muted", text: ", " + r.kind + ". " }), r.words]);
      }))]);
    box.addEventListener("toggle", function () { state.rlOpen = box.open; });
    return box;
  }
  /* The held view's top line names its titles (Sam, 2026-12-02: "list the titles on the held view"): the count is the
     list's length, so the line and the list cannot disagree, and each title opens its card. */
  function heldListBox() {
    var list = heldTitles();
    if (!list.length) return el("p", { cls: "exh-note", id: "exh-held-list", text: "No title is held for a person." });
    var order = shown();
    return el("div", { cls: "exh-note", id: "exh-held-list" }, [
      el("p", { cls: "exh-strong", id: "exh-held-h", text: "Name the " + fmt(list.length) + " held title" + (list.length === 1 ? "" : "s") + ":" }),
      el("ol", { cls: "exh-l-rxlist", "aria-labelledby": "exh-held-h" }, list.map(function (h) {
        var k = order.indexOf(h);
        return el("li", null, [k < 0 ? el("span", { text: h.raw }) : word(h.raw, function () {
          state.cur = k; state.note = ""; state.openCollege = null; state.teach = false; render();
        }, { cls: "exh-w", "aria-label": "Open the card for " + h.raw }), el("span", { cls: "exh-muted", text: ", " + h.step + (h.why ? ": " + h.why : "") })]);
      }))]);
  }
  function stepTile(step, label) {
    var n = step === "Saved, not folded" ? savedNotFolded() : stepCount(step);
    var b = el("button", {
      type: "button", cls: "exh-step", "aria-pressed": state.filter === step ? "true" : "false",
      "data-tip": TIPS[step], "aria-label": label + ", " + fmt(n) + ". " + TIPS[step]
    }, [el("span", { cls: "exh-sn", text: fmt(n) }), el("span", { cls: "exh-sl", text: label })]);
    if (step === "Saved, not folded") {
      b.disabled = true;
    } else {
      b.addEventListener("click", function () {
        state.filter = step; state.cur = 0; state.note = ""; state.openCollege = null; state.teach = false;
        render();
      });
    }
    return b;
  }
  function sweepTile() {
    var n = sweepShown("").length;
    var b = el("button", {
      type: "button", cls: "exh-step", "aria-pressed": state.filter === SWEEP ? "true" : "false",
      "data-tip": TIPS[SWEEP], "aria-label": SWEEP + ", " + (state.sw.data ? fmt(n) : "not built yet") + ". " + TIPS[SWEEP]
    }, [el("span", { cls: "exh-sn", text: state.sw.data ? fmt(n) : "–" }), el("span", { cls: "exh-sl", text: SWEEP })]);
    if (!state.sw.data) b.disabled = true;
    else b.addEventListener("click", function () {
      state.filter = SWEEP; state.sw.cur = 0; state.sw.rule = ""; state.note = ""; state.sw.bulkAsk = false;
      render();
    });
    return b;
  }
  function sweepRules() {
    var d = state.sw.data;
    var box = el("div", { cls: "exh-views", role: "group", "aria-label": "Another look by rule" });
    [{ id: "", label: "Every rule" }].concat(d.rules || []).forEach(function (r) {
      var n = sweepShown(r.id).length;
      if (r.id && !n && state.sw.rule !== r.id) return;
      var b = word(r.label + " (" + fmt(n) + ")", function () { state.sw.rule = r.id; state.sw.cur = 0; state.note = ""; state.sw.bulkAsk = false; render(); },
        { "aria-pressed": state.sw.rule === r.id ? "true" : "false", title: r.tip || "" });
      if (state.sw.rule === r.id) b.className = "exh-w exh-view-on";
      box.appendChild(b);
    });
    // Sam, 2026-10-31: "a link to a view of all the rules used to suggest or fold exhibit titles".
    box.appendChild(word("Every rule, with its words", function () { state.view = "rules"; state.note = ""; render(); }, { cls: "exh-w" }));
    return box;
  }
  function sweepCard(c, list) {
    var box = el("section", { cls: "exh-card", "aria-label": "Take another look at one title" });
    var row = el("div", { cls: "exh-chiprow" });
    c.rules.forEach(function (id) {
      var r = sweepRule(id);
      row.appendChild(el("span", { cls: "exh-chip", role: "note", tabindex: "0", "data-tip": r.tip || "", "aria-label": r.label + ". " + (r.tip || "") }, [r.label]));
    });
    if (state.sw.saved[c.id]) row.appendChild(el("span", { cls: "exh-muted exh-small", text: state.sw.saved[c.id] === "change" ? "Changed earlier this visit" : "Kept earlier this visit" }));
    box.appendChild(row);

    var canon = el("div", { cls: "exh-canon" });
    canon.appendChild(el("p", { cls: "exh-small" }, [el("span", { cls: "exh-muted", text: "Current title: " }), el("span", { cls: "exh-strong", text: c.current }),
      el("span", { cls: "exh-muted", text: " · " + fmt(c.current_locals) + " local title" + (c.current_locals === 1 ? "" : "s") + (c.issuer ? " · " + c.issuer : "") })]));
    canon.appendChild(el("label", { cls: "exh-muted exh-small", "for": "exh-sw-title", text: "Proposed title (edit it here)" }));
    var title = el("input", { cls: "exh-edit", id: "exh-sw-title", type: "text", autocomplete: "off" });
    title.value = state.sw.drafts[c.id] != null ? state.sw.drafts[c.id] : c.proposed;
    canon.appendChild(title);
    var iss = el("input", { id: "exh-sw-issuer", type: "text", autocomplete: "off", placeholder: "None named" });
    iss.value = sweepIssuer(c, title.value);
    var swAse = el("p", { cls: "exh-muted exh-small", text: "Issuer filled: the title is an ASE certification. Type another to change it." });
    function swShowAse() { swAse.hidden = state.sw.issuers[c.id] != null || !aseIssuer(title.value); }
    function swTyped() { state.sw.issuers[c.id] = iss.value; swShowAse(); }
    iss.addEventListener("input", swTyped);
    title.addEventListener("input", function () {
      state.sw.drafts[c.id] = title.value;
      if (state.sw.issuers[c.id] == null) iss.value = sweepIssuer(c, title.value);
      swShowAse();
    });
    canon.appendChild(el("label", { cls: "exh-inbox", "for": "exh-sw-issuer" }, [el("span", { cls: "exh-pre", text: "Issuer:" }), iss]));
    canon.appendChild(suggest(iss, "issuers", swTyped));
    swShowAse();
    canon.appendChild(swAse);
    canon.appendChild(el("p", { cls: "exh-muted exh-small", text: c.proposed_exists
      ? "Joins the credential already in the reference under this title (" + fmt(c.proposed_locals) + " local title" + (c.proposed_locals === 1 ? "" : "s") + ")."
        + (c.proposed_issuer && c.issuer && c.proposed_issuer !== c.issuer ? " Its issuer is " + c.proposed_issuer + "; this one's is " + c.issuer + "." : "")
      : "A new credential in the reference." }));
    box.appendChild(canon);

    box.appendChild(el("div", { cls: "exh-why" }, [el("h4", { cls: "exh-q exh-small", text: "Why" }),
      el("ul", null, c.why.map(function (w) { return el("li", { text: w }); }))]));
    var locals = el("ul", { cls: "exh-locals" }, c.locals.map(function (l) {
      var meta = [shortListNames(l.colleges), l.course, l.credit].filter(Boolean).join(" · ");
      return el("li", null, [el("b", { text: l.raw }), meta ? el("span", { cls: "exh-muted exh-small", text: " · " + meta }) : null]);
    }));
    box.appendChild(el("div", { cls: "exh-why" }, [el("h4", { cls: "exh-q exh-small", text: "Local titles that move (" + fmt(c.locals.length) + ")" }), locals,
      c.moves_all ? null : el("p", { cls: "exh-muted exh-small", text: "The other " + fmt(c.current_locals - c.locals.length)
        + " under “" + c.current + "” stay where they are." })]));

    var acts = el("div", { cls: "exh-acts" });
    acts.appendChild(word("Change to Proposed Title", function () { swChange(c, title.value); }));
    acts.appendChild(word("Keep Current Title", function () { swKeep(c); }));
    if (state.sw.history.length) acts.appendChild(word("Back", swBack, { "aria-label": "Back to the previous card" }));
    acts.appendChild(word("Skip", function () { swSkip(list); }));
    box.appendChild(acts);
    if (list.length > 1 && !state.sw.batchMode) {
      var bulk = el("div", { cls: "exh-bulk" });
      if (!state.sw.bulkAsk) {
        bulk.appendChild(word("Accept all proposed titles (" + fmt(list.length) + ")", function () { state.sw.bulkAsk = true; render(); },
          { cls: "exh-w exh-small", "aria-expanded": "false" }));
      } else {
        bulk.appendChild(el("p", { cls: "exh-small", role: "status" }, ["Save the proposed title for the " + fmt(list.length)
          + " cards in " + (state.sw.rule ? sweepRule(state.sw.rule).label : "every rule") + "? An edit you typed on a card counts as its proposal. "
          + "Each moves only while its current title still stands."]));
        bulk.appendChild(el("div", { cls: "exh-acts" }, [
          word(state.sw.bulkBusy ? "Saving…" : "Save all " + fmt(list.length), function () { if (!state.sw.bulkBusy) swAcceptAll(list); },
            state.sw.bulkBusy ? { disabled: "disabled" } : null),
          word("Cancel", function () { state.sw.bulkAsk = false; render(); })]));
      }
      box.appendChild(bulk);
    }
    var next = list[state.sw.cur + 1];
    box.appendChild(el("div", { cls: "exh-foot" }, [
      el("span", { text: (state.sw.cur + 1) + " of " + fmt(list.length) + " in " + SWEEP }),
      el("span", { text: next ? "Next: " + next.current + " → " + next.proposed : "" })]));
    return withRelated(box, { key: "s:" + c.id, title: title, issuer: iss, issuer0: c.issuer, raw: (c.locals[0] || {}).raw || "", skip: [c.current],
      use: function (r) {
        title.value = r.t; state.sw.drafts[c.id] = r.t;
        if (r.issuer) { iss.value = r.issuer; state.sw.issuers[c.id] = r.issuer; }
        swShowAse();
        title.focus();
      } });
  }
  function renderBatch(wrap) {
    var list = sweepShown(), size = state.sw.batch ? state.sw.batch.length : 0, decided = size - list.length;
    wrap.appendChild(el("nav", { cls: "exh-trail exh-small", "aria-label": "Where you are" }, [
      el("a", { href: "#commons", text: "CPL Commons" }), " / ", el("a", { href: "#exhibits/another-look", text: "Another look" }), " / ",
      el("span", { "aria-current": "page", text: "Your next batch" })]));
    if (state.sw.cur >= list.length) state.sw.cur = Math.max(0, list.length - 1);
    wrap.appendChild(el("p", { cls: "exh-status", role: "status", "aria-live": "polite", text: state.note || "" }));
    if (!list.length) {
      wrap.appendChild(el("section", { cls: "exh-card exh-batch-done", "aria-label": "The batch is done" }, [
        el("h3", { cls: "exh-q", text: size ? "This batch is done" : "Nothing waits for another look" }),
        el("p", { text: size ? "You decided " + fmt(decided) + " of " + fmt(size) + ". Each choice is saved with your name and the time, "
          + "and the nightly sweep reads it. Stop here." : "Every card the sweep built has been decided." }),
        el("div", { cls: "exh-acts" }, [el("a", { href: "#commons", text: "Back to the Commons" }),
          state.sw.history.length ? word("Back", swBack, { "aria-label": "Back to the last card" }) : null].filter(Boolean))]));
      return;
    }
    wrap.appendChild(el("p", { cls: "exh-small exh-batch-pos" }, ["Card " + fmt(decided + 1) + " of " + fmt(size) + " in this batch. ",
      el("span", { cls: "exh-muted", text: "Keep what works, change what does not, or skip it for now. The batch stops when its cards are decided." })]));
    wrap.appendChild(sweepCard(list[state.sw.cur], list));
  }
  function shortListNames(names) {
    var s = (names || []).map(shortName).filter(Boolean);
    return s.length > 3 ? s.slice(0, 3).join(", ") + " and " + (s.length - 3) + " more" : s.join(", ");
  }
  function renderSweep(wrap) {
    var d = state.sw.data;
    if (state.sw.batchMode) return renderBatch(wrap);
    wrap.appendChild(el("p", { cls: "exh-muted exh-small", text: "Built " + stamp(d.generated_at) + " from every title in the reference. "
      + "Each card names its rule; a change moves its local titles at the nightly run." }));
    if (state.sw.readErr) wrap.appendChild(unreadNote(d.generated_at, state.sw.readErr, "card"));
    wrap.appendChild(sweepRules());
    var list = sweepShown();
    if (state.sw.cur >= list.length) state.sw.cur = Math.max(0, list.length - 1);
    wrap.appendChild(el("p", { cls: "exh-status", role: "status", "aria-live": "polite", text: state.note || "" }));
    if (!list.length) {
      wrap.appendChild(el("p", { cls: "exh-empty", text: "Nothing waits for another look in this rule." }));
      if (state.sw.history.length) wrap.appendChild(el("div", { cls: "exh-acts" }, [word("Back", swBack)]));
      return;
    }
    wrap.appendChild(sweepCard(list[state.sw.cur], list));
  }
  function chips(idx, max, all, onMore, pick) {
    var box = el("span", { cls: "exh-cchips" });
    if (!idx.length) { box.appendChild(el("span", { cls: "exh-muted", text: "None yet" })); return box; }
    (all ? idx : idx.slice(0, max)).forEach(function (i) {
      var name = college(i);
      if (pick) {
        var b = el("button", { type: "button", cls: "exh-cchip", title: name, "aria-controls": "exh-adopt",
          "aria-expanded": state.openCollege === i ? "true" : "false" }, [shortName(name)]);
        b.addEventListener("click", function () { pick(i); });
        box.appendChild(b);
      } else {
        box.appendChild(el("span", { cls: "exh-cchip", title: name, text: shortName(name) }));
      }
    });
    if (idx.length > max) box.appendChild(word(all ? "Show fewer" : "and " + (idx.length - max) + " more", onMore, { cls: "exh-w exh-small" }));
    return box;
  }
  function adoptPanel(h) {
    var i = state.openCollege;
    var box = el("div", { cls: "exh-adopt", id: "exh-adopt" });
    if (i == null) { box.hidden = true; return box; }
    var name = college(i);
    box.appendChild(el("h4", { text: name }));
    var key = coursesKey(h);
    var rows = key && state.courses && state.courses.courses[key] ? state.courses.courses[key][String(i)] || [] : [];
    var lead;
    if (!state.courses && !state.coursesErr) lead = "Reading the courses…";
    else if (state.coursesErr) lead = "The courses could not be read.";
    else if (rows.length && h.same) lead = "Courses aligned to " + h.basis + " at this college:";
    else if (rows.length) lead = "Courses at this college mapped to " + h.title + ":";
    else lead = "No course on file here; the college's faculty choose the course.";
    box.appendChild(el("p", { cls: "exh-muted", text: lead }));
    if (rows.length) box.appendChild(courseList(rows));
    if (h.ids && h.ids.length) {
      var a = el("a", { href: mapUrl(h.ids[0]), target: "_blank", rel: "noopener", text: "Request Quick Adopt in MAP" });
      box.appendChild(el("p", null, [a, ", from " + h.ids[0] + ", " + shortList(whoBuilt(h)) + "’s exhibit"]));
    }
    return box;
  }
  /* [code, title, units] rows; a prescriptive course carries no title. */
  function courseList(rows) {
    return el("ul", null, rows.map(function (r) {
      var u = r[2] ? r[2] + (r[2] === 1 ? " unit" : " units") : "noncredit";
      return el("li", { text: [r[0], r[1]].filter(Boolean).join(" ") + ", " + u });
    }));
  }
  /* ── Course details (Sam, 2026-11-12: "need to see the course details for abt 133 so i can decide what the best
     title should be. i suspect the ag and business tech title is just their area title and not the course title ...
     add a link to course details that opens in sidebar view") ──
     The courses come from files COBI already serves: the exhibit's credit recommendations (course and credit) from
     statewide_data.js (Exhibit Adoption's file), each course's title, units, TOP and M-ID from
     unified_courses_members.js, and its catalog description from the COCI Lookup's shard. Read once, on the first
     press. The panel takes Related titles' place beside the card; Close or Escape gives it back. */
  function cdNorm(code) { return String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); }
  function cdName(n) { return String(n || "").trim().toLowerCase(); }
  function loadCourseDetails() {
    var cd = state.cd;
    if (cd.ready) return Promise.resolve();
    if (cd.loading) return cd.loading;
    cd.loading = new Promise(function (resolve) {
      var T = window.CPL_TABS;
      if (!T || typeof T.loadScript !== "function") { resolve(); return; }
      T.loadScript("statewide_data.js", "CPL_STATEWIDE", function () {
        T.loadScript("unified_courses_members.js", "CPL_UC_MEMBERS", resolve);
      });
    }).then(function () {
      var S = window.CPL_STATEWIDE, M = window.CPL_UC_MEMBERS;
      var byId = {}, byCourse = {};
      ((S && S.exhibits) || []).forEach(function (e) { (e.exhibit_ids || [e.exhibit_id]).forEach(function (id) { if (id) byId[id] = e; }); });
      if (M && M.members) {
        var names = (M.colleges || []).map(cdName);
        Object.keys(M.members).forEach(function (mid) {
          (M.members[mid] || []).forEach(function (m) {
            if (!m || !m.n) return;
            var k = names[m.c] + "|" + cdNorm(m.n);
            var have = byCourse[k] || (byCourse[k] = { n: m.n, t: m.t, u: m.u, p: m.p, cn: m.cn, mids: [] });
            if (have.mids.indexOf(mid) < 0) have.mids.push(mid);
          });
        });
      }
      var byTitle = {};
      ((S && S.exhibits) || []).forEach(function (e) { var t = e.unified_title || e.title; if (t) (byTitle[t] || (byTitle[t] = [])).push(e); });
      cd.byTitle = byTitle; cd.members = (M && M.members) || {}; cd.colleges = (M && M.colleges) || []; cd.recs = null;
      cd.byId = byId; cd.byCourse = byCourse; cd.topmap = (M && M.topmap) || {};
      cd.err = !S ? "the exhibit file (statewide_data.js) did not load" : !M ? "the course file (unified_courses_members.js) did not load" : "";
      cd.ready = true; cd.loading = null;
    });
    return cd.loading;
  }
  /* Course details above Words in common (Sam, 4:57 AM PT 2026-11-13, #3223): "the course details link is very helpful but
     should have the details listed in a section above Words in common on sidebar. the local course title has been the
     most helpful thing for me to see in many of these decisions". The Review file carries each card's local courses
     (kb/_build_exhibits_review.py local_courses), so the section draws with the card and reads nothing more; Course details
     on the card still opens the full panel. Its MAP exhibits too (Sam, 5:04 AM PT: "is there a way to have the source:
     mapid links open to the sidebar ... so the user is not taken out of the tab to get lost?"): each is named here from
     what COBI holds, with Open in MAP, a new tab, for the rest (COBIx: a native summary first, no frame of MAP's page). */
  var THIN_DESC = 80;
  function courseSummary(h, ssHost) {
    var rows = h.local_courses || [];
    // The Course details panel (Sam, 2026-11-21): the card's own courses, then the related course titles (ssHost).
    var box = el("aside", { cls: "exh-rel exh-cdsum", "aria-labelledby": "exh-cdsum-h" });
    box.appendChild(el("h4", { cls: "exh-q exh-small", id: "exh-cdsum-h", text: "Course details" }));
    if (!rows.length) box.appendChild(el("p", { cls: "exh-muted exh-small", text: "No local course is on file for this exhibit in the data COBI reads." }));
    // Each of the card's courses redraws alone, so opening one's details leaves the card and its boxes as they are.
    rows.forEach(function (r) {
      var units = r[3] ? r[3] + (r[3] === 1 ? " unit" : " units") : "Noncredit";
      var sec = el("div", { cls: "exh-cd-course" });
      var dk = "l:" + r[0] + "|" + r[1], name = r[2] || "No course title on file";
      function draw() {
        while (sec.firstChild) sec.removeChild(sec.firstChild);
        sec.appendChild(detailButton(name, dk, "exh-rel-t exh-cd-title", draw));
        sec.appendChild(el("p", { cls: "exh-muted exh-small", text: [college(r[0]), r[1], units].filter(Boolean).join(" · ") }));
        if (r[5]) sec.appendChild(el("p", { cls: "exh-small", text: "Credit recommendation: " + r[5] }));
        var d = r[6] || "";
        if (!d) sec.appendChild(el("p", { cls: "exh-muted exh-small", text: "No COCI description on file." }));
        else {
          sec.appendChild(el("p", { cls: "exh-small exh-cd-desc", text: "COCI description: " + d }));
          // #3219: a COCI description is often unreliable for a noncredit course, and a thin one settles nothing.
          if (!r[3] || d.length < THIN_DESC) sec.appendChild(el("p", { cls: "exh-muted exh-small exh-cd-lead", text: !r[3]
            ? "Read it as a lead only: COCI descriptions of noncredit courses are often out of date or copied from another course."
            : "Read it as a lead only: the description is too short to settle the title." }));
        }
        if (state.det[dk]) sec.appendChild(detailBox(name, dk, function () { return localCourseDetails(r); }, draw));
      }
      draw();
      box.appendChild(sec);
    });
    if (h.ids && h.ids.length) {
      var m = el("div", { cls: "exh-cdsum-map", id: "exh-cdsum-map", tabindex: "-1" }, [el("h5", { cls: "exh-rel-tier", text: "In MAP" })]);
      h.ids.slice(0, 3).forEach(function (id) {
        m.appendChild(el("p", { cls: "exh-small" }, [el("b", { text: id }), " · " + h.raw + ", " + shortList(whoBuilt(h)) + " · ",
          el("a", { href: mapUrl(id), target: "_blank", rel: "noopener", text: "Open in MAP", "aria-label": "Open " + id + " in MAP, in a new tab" })]));
      });
      if (h.ids.length > 3) m.appendChild(el("p", { cls: "exh-muted exh-small", text: "and " + (h.ids.length - 3) + " more exhibits" }));
      box.appendChild(m);
    }
    if (ssHost) box.appendChild(ssHost);
    return box;
  }
  function studentsLine(h) {
    var s = studentsOf(h);
    var many = h.ids && h.ids.length > 1 ? "these exhibits" : "this exhibit";
    if (state.studentsWord === "signin") return "Sign in as a reviewer to see students";
    if (state.studentsWord === "refused") return "Students show to a reviewer's sign-in";
    if (state.studentsWord === "error") return "Students could not be read";
    if (!s) return "Reading students";
    if (s.suppressed) return "Too few students to show";
    if (!s.students) return "No students with credit yet";
    return fmt(s.students) + " students have credit on " + many;
  }

  /* Articulated with: the college course each exhibit credits and its credit recommendation, on the card (Sam,
     2026-11-22: "need to clearly see what college course this is articulated with (the credit recommendation) but don't
     see it. if there is no cr on the exhibit that should be flagged clearly and would not be a valid exhibit and would
     need map team follow up"). h.credit_recs is the exhibits' [course, credit] lines (kb/_build_exhibits_review.py); a
     file built before it named them says nothing, rather than flag a card it cannot judge. */
  function codeNorm(x) { return String(x || "").toUpperCase().replace(/\s+/g, ""); }
  function articulatedWith(h) {
    var lc = h.local_courses || [], crs = Array.isArray(h.credit_recs) ? h.credit_recs : null;
    if (!lc.length && !crs) return null;
    var box = el("div", { cls: "exh-artwith", id: "exh-artwith" }, [el("span", { cls: "exh-cl", text: "Articulated with" })]);
    if (!lc.length && crs && !crs.length) {
      box.appendChild(el("p", { cls: "exh-flag", id: "exh-nocr", role: "note" }, [el("strong", { text: "No credit recommendation is on this exhibit. " }),
        "Without one it does not name the college course a student earns, so it is not a valid exhibit. It needs MAP team follow-up with "
        + (shortList(whoBuilt(h)) || "the college") + " before a title is settled."]));
      return box;
    }
    var ul = el("ul", { cls: "exh-artlist" }), have = {};
    lc.forEach(function (r) {
      have[codeNorm(r[1])] = true;
      var units = r[3] ? r[3] + (r[3] === 1 ? " unit" : " units") : "noncredit";
      ul.appendChild(el("li", null, [el("strong", { text: [shortName(college(r[0])), r[1]].filter(Boolean).join(" ") }), " " + (r[2] || "") + ", " + units + ". ",
        r[5] ? "Credit recommendation: " + r[5] + "." : el("span", { cls: "exh-flag-word", text: "No credit recommendation is on file for this course." })]));
    });
    (crs || []).forEach(function (p) {
      if (have[codeNorm(p[0])]) return;
      ul.appendChild(el("li", null, [el("strong", { text: p[0] || "A course not named" }), ". " + (p[1] ? "Credit recommendation: " + p[1] + ". " : ""),
        el("span", { cls: "exh-muted", text: "This course is not in the articulating college's course list on file." })]));
    });
    box.appendChild(ul);
    return box;
  }
  function card(h, list) {
    var c = el("section", { cls: "exh-card", "aria-label": "Review one title" });
    var chip = el("span", { cls: "exh-chip", id: "exh-chip-step", role: "note", tabindex: "0", "data-tip": TIPS[h.step] || "",
      "aria-label": "CER step: " + h.step + ". " + (TIPS[h.step] || "") }, ["CER step: " + h.step]);
    // The chips every Review card opens with (Sam, 2026-11-21): the basis first, then Statewide and the CPL-AI
    // recommendation where they hold for the title in the box.
    var basis = cardBasis(h, h.issuer);
    var swChip = el("span", { cls: "exh-chip exh-chip-key", id: "exh-chip-sw", role: "note", tabindex: "0",
      "data-tip": "A statewide exhibit carries this title.", "aria-label": "Statewide. A statewide exhibit carries this title." }, ["Statewide"]);
    var caiChip = el("span", { cls: "exh-chip exh-chip-key", id: "exh-chip-cai", role: "note", tabindex: "0" }, ["CPL-AI recommendation"]);
    var row = el("div", { cls: "exh-chiprow" }, [basisChip(basis), swChip, caiChip, chip]);
    if (h.saved) row.appendChild(el("span", { cls: "exh-muted exh-small", text: "Saved earlier as “" + h.saved + "”" }));
    c.appendChild(row);
    if (!CPJ.data && !CPJ.loading && !CPJ.error) listCplAiLoad().then(function () { if (state.view === "review" && CPJ.data) render(); });

    var canon = el("div", { cls: "exh-canon" });
    canon.appendChild(el("label", { cls: "exh-muted exh-small", "for": "exh-title",
      text: "Canonical title, from " + (h.from || "the classifier") + " (edit it here)" }));
    // An edit outlives a re-render (opening a chip, showing more colleges) until the title is decided.
    var draft = state.drafts[h.raw] || {};
    // The title wraps and the box grows to hold it (Sam, 2026-11-21); a title is one line of text, so Enter adds none.
    var title = el("textarea", { cls: "exh-edit", id: "exh-title", rows: "1", autocomplete: "off", spellcheck: "true" });
    title.value = draft.title != null ? draft.title : (h.title || "");
    function fitTitle() { title.style.height = "auto"; if (title.scrollHeight) title.style.height = title.scrollHeight + "px"; }
    title.addEventListener("keydown", function (e) { if (e.key === "Enter") e.preventDefault(); });
    title.addEventListener("input", function () {
      if (/[\r\n]/.test(title.value)) title.value = title.value.replace(/\s*[\r\n]+\s*/g, " ");
      fitTitle();
    });
    canon.appendChild(title);
    (window.requestAnimationFrame || setTimeout)(fitTitle);
    function drawChips() {
      var t = title.value.trim(), cs = listCplAi({ ut: t });
      swChip.hidden = !relStatewide(t);
      caiChip.hidden = !cs.length;
      if (cs.length) {
        var full = cs.map(cplAiSentence).join("; ") + ".";
        caiChip.setAttribute("data-tip", full);
        caiChip.setAttribute("aria-label", "CPL-AI recommendation. " + full);
      }
    }
    title.addEventListener("input", drawChips);
    drawChips();
    // The course title the industry certification rule of November 12 set aside, in one line.
    var aside = h.course_title_set_aside;
    if (aside && aside.title) canon.appendChild(el("p", { cls: "exh-small exh-set-aside", id: "exh-set-aside",
      text: "Course title set aside: " + aside.title + (aside.basis ? " (" + aside.basis + ")" : "") + ". "
        + (/credit recommendations?$/.test(aside.why || "") ? "The exhibit carries " + aside.why : "The exhibit is by " + (aside.why || "a path other than credit by exam"))
        + ", so it takes the credential's official name (the industry certification rule of November 12)." }));
    // Possible duplicate (Sam, 2026-11-21): a flag in words, following the title; nothing merges.
    var dupLine = el("p", { cls: "exh-small exh-dup", id: "exh-dup" });
    function drawDup() {
      var ds = duplicatesOf(title.value.trim());
      dupLine.hidden = !ds.length;
      dupLine.textContent = ds.length ? "Possible duplicate of " + ds.slice(0, 3).map(function (o) { return o.t; }).join("; ")
        + detailMore(ds, 3, "title", "titles") + ": " + dupWords(possibleDuplicate(title.value.trim(), ds[0].t)).replace(/^Possible duplicate: /, "") : "";
    }
    title.addEventListener("input", drawDup);
    drawDup();
    canon.appendChild(dupLine);
    // How well the proposed name is sourced, in words beside it (kb/_build_exhibits_review.py name_source; the S648
    // conductor's d-official-name-source-confidence-s648). It never holds a proposal back; anything unknown reads limited.
    var nameSrc = nameSourceLine(h);
    if (nameSrc) canon.appendChild(nameSrc);
    // A CompTIA exam series the builder took out of the title (cert_naming.series_aside), said in words.
    var series = seriesLine(h);
    if (series) canon.appendChild(series);
    var issuer = el("input", { id: "exh-issuer", type: "text", autocomplete: "off", placeholder: "None named" });
    // The issuer follows the title (an ASE test names ASE) until a person types or picks one.
    var issuerTyped = draft.issuer != null;
    issuer.value = issuerTyped ? draft.issuer : issuerFor(title.value, h.issuer);
    function keepDraft() { var dd = { title: title.value }; if (issuerTyped) dd.issuer = issuer.value; state.drafts[h.raw] = dd; }
    var aseNote = el("p", { cls: "exh-muted exh-small", text: "Issuer filled: the title is an ASE certification. Type another to change it." });
    function showAse() { aseNote.hidden = issuerTyped || !aseIssuer(title.value); }
    issuer.addEventListener("input", function () { issuerTyped = true; keepDraft(); showAse(); });
    canon.appendChild(el("label", { cls: "exh-inbox", "for": "exh-issuer" }, [el("span", { cls: "exh-pre", text: "Issuer:" }), issuer]));
    canon.appendChild(suggest(issuer, "issuers", function () { issuerTyped = true; keepDraft(); showAse(); }));
    showAse();
    canon.appendChild(aseNote);
    /* Training sites, edited on the card (Sam, 2026-11-22: "I wanted to copy the Issuer down to the Training Site and
       change the Issuer to CCC...but not possible from this view. I need to be able to edit directly on the view", and
       "Set them in the List" stranded him in another view: "It should instead open another sidebar"). Move to training
       sites carries the issuer down and empties the issuer for the one that awards the credit; the move is saved with the
       card's choice, to the credential the saved title names. Edit opens the credential's issuer and sites in a side
       panel over this view. */
    // The credentials file is read only when a person asks for it here (Edit, or a save that carries moved sites).
    var cr = credOf(title.value) || (h.exists ? credOf(h.title) : null);
    var canEdit = !!cr || (!state.cs.rows && h.exists);
    var curSites = cr ? credCurrent(cr).sites.map(function (x) { return x.site; }) : (h.trainers || []);
    var mv = state.siteMoves[h.raw];
    var moved = mv && mv.sites.length ? mv.sites : [];
    var siteText = el("span", { cls: "exh-grow", id: "exh-sites-now" }, [curSites.length ? curSites.join("; ") + (moved.length ? "; " : "") : (moved.length ? "" : "None named"),
      moved.length ? el("strong", { text: moved.join("; ") + " (moved from the issuer, saved with your choice)" }) : null]);
    var moveW = word("Move the issuer to training sites", function () {
      var name = issuer.value.trim();
      if (!name) { state.note = "The issuer box is empty, so there is nothing to move."; render(); return; }
      var m2 = state.siteMoves[h.raw] = state.siteMoves[h.raw] || { sites: [] };
      if (m2.sites.indexOf(name) === -1) m2.sites.push(name);
      issuerTyped = true; state.drafts[h.raw] = { title: title.value, issuer: "" };
      state.note = "Moved “" + name + "” to the training sites. Name the issuer that awards the credit, then choose a title; the sites save with it.";
      render();
      var ni = document.getElementById("exh-issuer"); if (ni) ni.focus();
    }, { cls: "exh-w exh-small", id: "exh-move-issuer" });
    var editW = word("Edit training sites", function () {
      var want = (cr && cr.ut) || (credOf(title.value) ? title.value.trim() : h.title);
      state.credPanel = want; render();
      (state.cs.rows ? Promise.resolve() : loadCredentials()).then(function () { render(); var pt = document.getElementById("exh-cp-h"); if (pt) pt.focus(); }, function () { render(); });
    }, state.credPanel ? { cls: "exh-w exh-small", id: "exh-edit-sites", "aria-controls": "exh-credpanel", "aria-haspopup": "dialog" }
      : { cls: "exh-w exh-small", id: "exh-edit-sites", "aria-haspopup": "dialog" });   // aria-controls only names a panel on the page (axe aria-valid-attr-value)
    var undoMove = mv && mv.sites.length ? word("Put it back", function () { var back = mv.sites.pop(); if (!mv.sites.length) delete state.siteMoves[h.raw];
      state.drafts[h.raw] = { title: title.value, issuer: back }; state.note = ""; render(); }, { cls: "exh-w exh-small", id: "exh-move-back" }) : null;
    canon.appendChild(el("div", { cls: "exh-inbox exh-read exh-sitesline" }, [el("span", { cls: "exh-pre", text: "Training site:" }), siteText,
      el("span", { cls: "exh-sitewords" }, [moveW, undoMove ? " " : null, undoMove, " ", canEdit ? editW
        : el("span", { cls: "exh-muted exh-small", text: state.cs.rows ? "the side panel opens once the title joins the reference" : "reading the reference…" })])]));
    var exists = el("p", { cls: "exh-muted exh-small" },
      [h.exists ? "Joins the credential already in the reference under this title." : "A new credential in the reference."]);
    /* The lines about the proposed title (it joins the reference; where its name comes from) show only while the box
       holds that title: one helper for every way the title changes, typed or set in code (the review of #3241). */
    function markTitle(changed) {
      exists.hidden = !!changed || title.value.trim() !== (h.title || "");
      if (nameSrc) nameSrc.hidden = exists.hidden;
    }
    markTitle();
    title.addEventListener("input", function () {
      if (!issuerTyped) issuer.value = issuerFor(title.value, h.issuer);
      keepDraft(); showAse(); markTitle();
    });
    canon.appendChild(exists);
    // Sam, 2026-11-12: a certification, license or training program takes its official name. When the repo holds none
    // for it (kb/_build_exhibits_review.py needs_official_name), the card says so in words.
    if (h.needs_official_name) canon.appendChild(el("p", { cls: "exh-muted exh-small exh-needs-name",
      text: "The issuer's official name for this credential is not on file. Check this title against the issuer's own name." }));
    (h.alternates || []).forEach(function (alt) {
      canon.appendChild(el("p", { cls: "exh-muted exh-small" }, [
        (h.step === CONFLICT ? "The reference also names: " : "Also proposed: ") + alt + " ",
        word("Use it", function () { title.value = alt; keepDraft(); markTitle(true); title.focus(); }, { cls: "exh-w exh-small" })]));
    });
    // The statewide exhibit or the most used title among the related ones (Sam, 2026-11-12), in words; Use it does
    // what the panel's Use this title does. Follows the title as it is edited.
    var align = el("p", { cls: "exh-small exh-align" });
    function drawAlign() {
      while (align.firstChild) align.removeChild(align.firstChild);
      // (h) a credit-by-exam card asks the rule under its own issuer, as the pipeline's proposal does, until a person types one.
      var own = !issuerTyped && cbeCard(h);
      var a = state.rel.data ? relInUse(title.value, h.raw, own ? h.issuer : (issuer.value.trim() || h.issuer), own) : null;
      align.hidden = !a;
      if (!a) return;
      align.appendChild(document.createTextNode(relAlignWords(a)));
      if (a.kind === "self") return;
      align.appendChild(word("Use it", function () { useRow(a.o); title.dispatchEvent(new Event("input")); },
        { cls: "exh-w exh-small", "aria-label": "Use it: " + a.o.t }));
    }
    title.addEventListener("input", drawAlign);
    drawAlign();
    canon.appendChild(align);
    c.appendChild(canon);

    var typed = el("div", { cls: "exh-typed" }, [el("span", { cls: "exh-cl", text: "Local titles" })]);
    var nowLi = el("li", { cls: "exh-now" }, [
      el("span", { cls: "exh-muted", text: "Deciding now, " + shortList(whoBuilt(h)) + ": " }),
      el("strong", { text: h.raw })]);
    if (h.course) nowLi.appendChild(el("span", { cls: "exh-muted", text: " · articulated to " + h.course }));
    typed.appendChild(el("ul", null, [nowLi]));
    var under = el("ul", { cls: "exh-under" });
    var others = h.under || [];
    if (!others.length) under.appendChild(el("li", { text: "No other local titles under it yet" }));
    else {
      if (state.showUnder) others.forEach(function (t) { under.appendChild(el("li", { text: t })); });
      var more = (h.under_count || others.length) - (state.showUnder ? others.length : 0);
      var label = state.showUnder ? (more > 0 ? "and " + more + " more not shown; Show fewer" : "Show fewer") : "and " + (h.under_count || others.length) + " more";
      under.appendChild(el("li", null, [word(label, function () { state.showUnder = !state.showUnder; render(); }, { cls: "exh-w exh-small" })]));
    }
    typed.appendChild(under);
    c.appendChild(typed);
    var aw = articulatedWith(h);
    if (aw) c.appendChild(aw);

    var cc = el("div", { cls: "exh-colleges" });
    cc.appendChild(el("div", { cls: "exh-ccrow" }, [
      el("span", { cls: "exh-cl", text: "Articulated at (" + h.art.length + ")" }),
      chips(h.art, CHIP_MAX, state.showAllArt, function () { state.showAllArt = !state.showAllArt; render(); })]));
    var could = couldOf(h);
    var basis = h.same ? ", same course as " + h.basis : ", teach a course mapped to it";
    cc.appendChild(el("div", { cls: "exh-ccrow" }, [
      el("span", { cls: "exh-cl", text: "Could adopt (" + could.length + ")" + (could.length ? basis : "") }),
      chips(could, CHIP_MAX, state.showAllCould, function () { state.showAllCould = !state.showAllCould; render(); },
        function (i) {
          state.openCollege = state.openCollege === i ? null : i;
          render();
          if (state.openCollege != null && !state.courses) loadCourses().then(render);
        })]));
    cc.appendChild(adoptPanel(h));
    c.appendChild(cc);

    c.appendChild(el("p", { cls: "exh-why", text: studentsLine(h) + " · " + h.why }));
    if (h.ids && h.ids.length) {
      var src = el("p", { cls: "exh-small" }, ["Source: "]);
      h.ids.slice(0, 3).forEach(function (id, k) {
        if (k) src.appendChild(document.createTextNode(", "));
        // Sam, 2026-11-13 (#3223): the id opens its summary in the side panel; Open in MAP there leaves the tab.
        /* Sam, 2026-11-22: "Source (MAP ID link) doesn't work". It focused the Course details panel's In MAP box, which
           is not drawn on every card; where it is not, the id opens the exhibit in MAP in a new tab. */
        src.appendChild(word(id, function () {
          var m = document.getElementById("exh-cdsum-map");
          if (m) { if (m.scrollIntoView) m.scrollIntoView({ block: "center" }); m.focus(); return; }
          window.open(mapUrl(id), "_blank", "noopener");
        }, { cls: "exh-w exh-small", "data-exh-src": id, "aria-controls": "exh-cdsum-map", "aria-label": id + ": shown in the side panel where it is open, else opened in MAP in a new tab" }));
      });
      if (h.ids.length > 3) src.appendChild(document.createTextNode(" and " + (h.ids.length - 3) + " more"));
      // Course details and Exhibits both show beside the card, so the line carries no switch (Sam, 2026-11-21).
      c.appendChild(src);
      // Side by side, read-only: each MAP exhibit behind the card with the proposed name and the official source.
      var sbsBody = el("div", { cls: "exh-sbs-body" }, exhSbsBody(h.ids.map(function (id) { return { id: id, title: h.raw }; }),
        "The MAP exhibits behind " + h.raw + ", side by side", h.title || ""));
      var sbsD = el("details", { cls: "exh-sbs", id: "exh-sbs" }, [el("summary", { text: "Side by side: each exhibit's local title, proposed name, official source and CPL type" }), sbsBody]);
      // Side by side opens expanded (Sam, 2026-11-21); a card a person closed stays closed for the visit.
      // A read that failed is not asked for again on every redraw; closing and opening it asks once more.
      if (EXH_SBS.open[h.raw] !== false) { sbsD.open = true; if (!EXH_SBS.failed) exhSbsLoad(render); }
      sbsD.addEventListener("toggle", function () {
        var was = EXH_SBS.open[h.raw];
        EXH_SBS.open[h.raw] = sbsD.open;
        if (sbsD.open && (was === false || !EXH_SBS.failed)) exhSbsLoad(render);
      });
      c.appendChild(sbsD);
    }

    var acts = el("div", { cls: "exh-acts" });
    // Change to Proposed Title first (Sam, 2026-10-31: "to the left of keep current title").
    var saveOff = reviewSaveOff(), offAttr = saveOff ? { disabled: "disabled", "aria-describedby": "exh-save-off" } : null;
    /* Which title a press saves, said before the press (Sam, 2026-11-22: "When I change the recommended title in it's box,
       it's not clear that when I click Change to Proposed Title that it will save my edited title or the original
       recommended title"): the word reads Change to Edited Title once the box differs from the proposal, and the line
       under the words names exactly what each one saves. */
    var changeW = word("Change to Proposed Title", function () { changeToProposed(h, title.value, issuer.value.trim()); }, Object.assign({ id: "exh-change" }, offAttr || {}));
    acts.appendChild(changeW);
    acts.appendChild(word("Keep Current Title", function () { keepCurrent(h, title.value, issuer.value.trim()); }, Object.assign({ id: "exh-keep" }, offAttr || {})));
    acts.appendChild(word("Teach a rule", function () { state.teach = !state.teach; render(); }, { "aria-expanded": state.teach ? "true" : "false", "aria-controls": "exh-teach" }));
    var saves = el("p", { cls: "exh-small exh-saves", id: "exh-saves", "aria-live": "polite" });
    function drawSaves() {
      var t = title.value.trim(), edited = t !== (h.title || ""), iss = issuer.value.trim();
      changeW.textContent = edited ? "Change to Edited Title" : "Change to Proposed Title";
      while (saves.firstChild) saves.removeChild(saves.firstChild);
      saves.appendChild(document.createTextNode((edited ? "Change to Edited Title saves your edit, " : "Change to Proposed Title saves ")));
      saves.appendChild(el("strong", { text: "“" + (t || "(the box is empty)") + "”" }));
      saves.appendChild(document.createTextNode((iss ? ", issuer " + iss : ", no issuer") + ". Keep Current Title saves "));
      saves.appendChild(el("strong", { text: "“" + (h.step === CONFLICT ? (h.saved || h.raw.trim()) : h.raw.trim()) + "”" }));
      saves.appendChild(document.createTextNode(". " + (edited ? "The proposal was “" + (h.title || "") + "”." : "")));
    }
    title.addEventListener("input", drawSaves);
    issuer.addEventListener("input", drawSaves);
    drawSaves();
    c.appendChild(acts);
    c.appendChild(saves);
    var nav = el("div", { cls: "exh-acts exh-nav", role: "group", "aria-label": "Move between cards without saving" });
    nav.appendChild(el("span", { cls: "exh-muted exh-small", text: "Move without saving:" }));
    if (state.history.length) nav.appendChild(word("Previous", prevCard, { id: "exh-prev", "aria-label": "Previous card, " + state.history[state.history.length - 1].raw + ". Nothing is saved or cleared." }));
    nav.appendChild(word("Next", function () { nextCard(list); }, { id: "exh-next", "aria-label": (state.fwd.length ? "Next card, " + state.fwd[state.fwd.length - 1].raw : "Next card") + ". Nothing is saved." }));
    var un = lastUndoable();
    if (un) nav.appendChild(word("Undo the last save", undo, { id: "exh-undo", "aria-label": "Undo the save of " + un.saved + " for " + un.raw + ": clears it" }));
    c.appendChild(nav);
    if (saveOff) c.appendChild(el("p", { cls: "exh-small exh-muted", id: "exh-save-off", text: saveOff }));
    var many = saveOff ? [] : bulkItems(list), noName = bulkNoName(list);
    var noNameWords = noName ? "The " + fmt(noName) + " whose official name is not on file stay for a card." : "";
    if (many.length > 1) {
      var bulk = el("div", { cls: "exh-bulk" });
      if (!state.bulkAsk) {
        bulk.appendChild(word("Accept all proposed titles (" + fmt(many.length) + ")", function () { state.bulkAsk = true; render(); },
          { cls: "exh-w exh-small", "aria-expanded": "false" }));
        if (noName) bulk.appendChild(el("span", { cls: "exh-muted exh-small exh-bulk-noname", text: " " + noNameWords }));
      } else {
        var steps = {};
        many.forEach(function (it) { steps[it.h.step] = (steps[it.h.step] || 0) + 1; });
        var held = list.length - many.length - noName;
        bulk.appendChild(el("p", { cls: "exh-small", role: "status" }, [
          "Save the proposed title and issuer for the " + fmt(many.length) + " titles in this list ("
          + Object.keys(steps).map(function (k) { return fmt(steps[k]) + " " + k; }).join(", ") + ")? An edit you typed on a card counts as its proposal."
          + (noNameWords ? " " + noNameWords : "")
          + (held ? " The other " + fmt(held) + ", in conflict with the reference or saved earlier, stay as they are." : "")]));
        bulk.appendChild(el("div", { cls: "exh-acts" }, [
          word(state.bulkBusy ? "Saving…" : "Save all " + fmt(many.length), function () { if (!state.bulkBusy) acceptAll(list); },
            state.bulkBusy ? { disabled: "disabled" } : null),
          word("Cancel", function () { state.bulkAsk = false; render(); })]));
      }
      c.appendChild(bulk);
    }
    if (state.teach) {
      var ta = el("textarea", { id: "exh-teach-words", rows: "3", cls: "exh-ta",
        placeholder: "The rule in plain words, as you would tell a session" });
      ta.value = state.teachDraft;
      ta.addEventListener("input", function () { state.teachDraft = ta.value; });
      var out = el("span", { cls: "exh-muted exh-small", "aria-live": "polite" });
      c.appendChild(el("div", { cls: "exh-teach", id: "exh-teach" }, [
        el("label", { "for": "exh-teach-words", cls: "exh-small", text: "Write the rule as you would tell a session. Send to the routine: "
          + ROUTINE_WHEN.charAt(0).toLowerCase() + ROUTINE_WHEN.slice(1) + ", builds it switched off and returns its dry run under Rules, "
          + "where you Turn it on or Discard it. Or copy the message for a session you drive." }),
        ta,
        el("div", { cls: "exh-acts" }, [word(state.rq.busy === "send" ? "Sending…" : "Send to the routine", function () {
          if (state.rq.busy) return;
          if (!ta.value.trim()) { out.textContent = "Write the rule first."; return; }
          state.rq.busy = "send"; out.textContent = "Sending…";
          sendRequest(ta.value, h.raw, title.value, issuer.value.trim()).then(function () {
            state.rq.busy = ""; state.teachDraft = ""; state.teach = false;
            state.note = "Sent to the routine. It waits under Rules until tonight's run builds it.";
            return loadRules();
          }).then(render).catch(function (e) {
            state.rq.busy = "";
            out.textContent = String(e && e.message) === "signin" ? "Sign in as a reviewer to send it, or copy it for a session."
              : "It did not send (" + (e && e.message || e) + "). Copy it for a session instead.";
          });
        }, state.rq.busy ? { disabled: "disabled" } : null), word("Copy for a session", function () {
          copy(teachText(h, ta.value, title.value, issuer.value.trim()))
            .then(function () { out.textContent = "Copied. Paste it into a session."; })
            .catch(function () { ta.value = teachText(h, ta.value, title.value, issuer.value.trim()); ta.select(); out.textContent = "Select and copy the message in the box."; });
        }), out])]));
    }
    var next = list[state.cur + 1];
    c.appendChild(el("div", { cls: "exh-foot" }, [
      el("span", { text: (state.cur + 1) + " of " + fmt(list.length) + (state.filter ? " in " + state.filter : "")
        + (state.students ? " · most students first" : " · most colleges first") }),
      el("span", { text: next ? "Next: " + next.raw + ", " + shortList(whoBuilt(next)) : "" })]));
    var ssHost = el("div", { cls: "exh-ss-host" });
    return withRelated(c, { key: "r:" + h.raw, title: title, issuer: issuer, issuer0: h.issuer, raw: h.raw, skip: [], actions: true, top: courseSummary(h, ssHost), card: h,
      ssHost: ssHost, use: function (r) { useRow(r); drawAlign(); drawChips(); drawDup(); fitTitle(); } });
    function useRow(r) {
      title.value = r.t;
      // The title's own issuer comes with it, as if picked.
      if (r.issuer) { issuer.value = r.issuer; issuerTyped = true; }
      keepDraft(); showAse(); markTitle(true);
      state.note = "";
      title.focus();
    }
  }

  function finder(list) {
    var wrap = el("div", { cls: "exh-finder" });
    wrap.appendChild(el("label", { cls: "exh-muted exh-small", "for": "exh-find", text: "Go to an exhibit" }));
    var input = el("input", { cls: "exh-search", id: "exh-find", type: "search", autocomplete: "off",
      placeholder: "Title, exhibit ID, college or course code", "aria-controls": "exh-results" });
    var results = el("ul", { cls: "exh-results", id: "exh-results", role: "listbox", "aria-label": "Matching exhibits" });
    results.hidden = true;
    function draw() {
      while (results.firstChild) results.removeChild(results.firstChild);
      var q = input.value.trim().toLowerCase();
      if (!q) { results.hidden = true; return; }
      var hits = [];
      list.forEach(function (h, i) {
        var hay = [h.raw, h.title, h.course || "", (h.ids || []).join(" "),
          whoBuilt(h).map(college).join(" "), whoBuilt(h).map(function (k) { return shortName(college(k)); }).join(" ")].join(" ").toLowerCase();
        if (hay.indexOf(q) !== -1) hits.push([h, i]);
      });
      if (!hits.length) {
        results.appendChild(el("li", { cls: "exh-none", text: state.filter
          ? "No held exhibit in " + state.filter + " matches." : "No held exhibit matches. Settled credentials are in Credentials." }));
      }
      hits.slice(0, 40).forEach(function (p) {
        var h = p[0];
        var b = el("button", { type: "button", role: "option" }, [
          el("span", { cls: "exh-rt", text: h.raw }),
          el("span", { cls: "exh-chiprow" }, [
            el("span", { cls: "exh-rm", text: shortList(whoBuilt(h)) + (h.ids && h.ids[0] ? " · " + h.ids[0] : "") + (h.course ? " · " + h.course : "") }),
            el("span", { cls: "exh-chip", text: h.step })])]);
        b.addEventListener("click", function () {
          state.cur = p[1]; state.note = ""; state.openCollege = null; state.teach = false;
          render();
          var t = document.getElementById("exh-title");
          if (t) t.focus();
        });
        results.appendChild(el("li", null, [b]));
      });
      results.hidden = false;
    }
    input.addEventListener("input", draw);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { var first = results.querySelector("button"); if (first) { e.preventDefault(); first.click(); } }
      if (e.key === "Escape") results.hidden = true;
    });
    wrap.appendChild(input);
    wrap.appendChild(results);
    return wrap;
  }

  /* ── The credential's issuer and training sites (the side panel's editor) ── */
  /* One rule with kb/_apply_credential_review.py: a list of {site, college}, blank sites and repeats
     dropped, anything else read as null (ignored, never half-applied). */
  function parseSites(value) {
    var got;
    try { got = JSON.parse(value || ""); } catch (e) { return null; }
    if (!Array.isArray(got)) return null;
    var out = [], seen = {};
    got.forEach(function (x) {
      if (!x || typeof x !== "object" || Array.isArray(x)) return;
      var site = String(x.site == null ? "" : x.site).replace(/\s+/g, " ").trim();
      var col = String(x.college == null ? "" : x.college).replace(/\s+/g, " ").trim();
      var k = site + "\u0000" + col;
      if (!site || seen[k]) return;
      seen[k] = true;
      out.push(col ? { site: site, college: col } : { site: site });
    });
    return out;
  }
  function joinSites(sites) {
    var names = [];
    (sites || []).forEach(function (x) { if (names.indexOf(x.site) === -1) names.push(x.site); });
    return names.join("; ");
  }
  /* The list stands unless a later one-trainer edit (the CER's Trainer box) says something else. */
  function resolveSites(o) {
    if (!o || o.sites == null) return null;
    var sites = parseSites(o.sites);
    if (sites == null) return null;
    if (o.trainer != null && String(o.trainer).replace(/\s+/g, " ").trim() !== joinSites(sites)
        && (o.trainerAt || "") > (o.sitesAt || "")) return null;
    return sites;
  }
  function credName(r) { return r.display_title || r.ut; }
  function credCurrent(r) {
    var o = state.cs.overlay[r.ut] || {};
    var issuer = o.issuer != null ? o.issuer : (r.issuer || "");
    var sites = resolveSites(o);
    if (sites == null && o.trainer != null) sites = o.trainer.trim() ? [{ site: o.trainer.trim() }] : [];
    if (sites == null) sites = r.trainers ? parseSites(JSON.stringify(r.trainers)) || [] : (r.trainer ? [{ site: r.trainer }] : []);
    return { issuer: issuer, sites: sites };
  }
  function credColleges(r) {
    var out = [];
    (r.articulations || []).forEach(function (a) {
      (a.local || []).forEach(function (l) {
        (l.colleges || []).forEach(function (c) { if (c && out.indexOf(c) === -1) out.push(c); });
      });
    });
    return out.sort();
  }
  function credStudents(r) {
    if (r.students_served != null) return { n: r.students_served, word: fmt(r.students_served) };
    if (r.served_suppressed) return { n: 5, word: "Too few" };
    return { n: 0, word: "None yet" };
  }
  /* Exhibit Adoption's per-credential view (kb/exhibits_adoption.json): what each college articulated, the courses
     each could-adopt college already teaches (the M-ID prescriptive layer; never the TOP or C-ID overlap), the
     exhibits, the CIP sector and the peer median. Keyed by the canonical title. */
  function credAdopt(r) {
    var f = state.cs.adopt;
    return f && f.credentials ? f.credentials[r.ut] || null : null;
  }
  function adoptName(i) { return ((state.cs.adopt && state.cs.adopt.colleges) || [])[+i] || ""; }
  function adoptMap(m) {
    var out = {};
    Object.keys(m || {}).forEach(function (k) { var n = adoptName(k); if (n) out[n] = m[k]; });
    return out;
  }
  /* Articulated at: the reference's colleges (a local course under the credential's identity) and, once the
     file is read, every college MAP records articulating it (Exhibit Adoption's adopters, rows with no course
     identity included). */
  function credArt(r) {
    var out = credColleges(r).slice();
    Object.keys(adoptMap((credAdopt(r) || {}).a)).forEach(function (n) { if (out.indexOf(n) === -1) out.push(n); });
    return out.sort();
  }
  /* Who could adopt it: the colleges teaching a mapped course, once the file is read; the articulating
     colleges left out. */
  function credCould(r) {
    var a = credAdopt(r);
    if (!a) return [];
    var art = credArt(r);
    return Object.keys(adoptMap(a.c)).filter(function (n) { return art.indexOf(n) === -1; }).sort();
  }

  function loadCertLinks() {
    return fetch(CERT_LINKS_URL, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { state.cs.certLinks = d && d.links ? d : null; }, function () { state.cs.certLinks = null; });
  }
  function loadCredentials() {
    var cs = state.cs;
    if (cs.rows) return Promise.resolve();
    if (cs.loading) return cs.loading;
    cs.loading = new Promise(function (resolve) {
      var T = window.CPL_TABS;
      if (window.CPL_CREDENTIAL_REFERENCE || !T || typeof T.loadScript !== "function") { resolve(); return; }
      T.loadScript(CRED_DATA, "CPL_CREDENTIAL_REFERENCE", function () {
        if (window.CPL_STATEWIDE_RECS) { resolve(); return; }
        T.loadScript(STATEWIDE_RECS, "CPL_STATEWIDE_RECS", resolve);
      });
    }).then(function () {
      var d = window.CPL_CREDENTIAL_REFERENCE;
      if (!d || !Array.isArray(d.unified_titles)) { cs.error = "the credential file did not load"; return; }
      var rows = d.unified_titles.slice();
      rows.sort(function (a, b) {
        return credStudents(b).n - credStudents(a).n || credColleges(b).length - credColleges(a).length
          || credName(a).toLowerCase().localeCompare(credName(b).toLowerCase());
      });
      cs.rows = rows; cs.generated = d._generated_at; cs.error = null;
      return Promise.all([loadCredOverlay().then(loadAssignments), loadAdoption(), loadLinks(), loadCertLinks()]);
    }).then(function () { cs.loading = null; });
    return cs.loading;
  }
  /* A credential fold's issuer resolution (#3116): the issuer row resolves through issuer_resolution.js, the one
     browser port of kb/fold_issuer.py effective_issuer(). A struck issuer leaves o.issuer unset, so the reference's
     own (folded) issuer shows; the fold's winner shows as the issuer; o.fold drives the editor's plain line. */
  function resolveFoldIssuers(m) {
    var R = (typeof window !== "undefined" && window.CPL_ISSUER_RESOLUTION) || null;
    if (!R) return m;
    Object.keys(m).forEach(function (t) {
      var o = m[t], res = R.parse(o.resolution);
      if (!res) return;
      var got = R.resolve({ issuing_agency_override: { value: o.issuer || "", at: o.issuerAt || "" } }, res);
      if (got.issuer) o.issuer = got.issuer; else delete o.issuer;
      o.fold = got.fold;
    });
    return m;
  }
  /* The editor's plain lines under the issuer: "Set by the fold on <date>", then each stored row it superseded. */
  function foldLines(o) {
    var R = (typeof window !== "undefined" && window.CPL_ISSUER_RESOLUTION) || null;
    if (!R || !o || !o.fold) return [];
    var out = [], line = R.foldLine(o.fold);
    if (line) out.push(line);
    (o.fold.superseded || []).forEach(function (s) {
      if (s.field === "issuing_agency_override")
        out.push("Superseded: " + s.value + (s.at ? ", saved " + String(s.at).slice(0, 10) : ""));
    });
    return out;
  }
  /* A save is the review (Sam's Commons review, 2026-12-02: rows saved since the daily build still read Unreviewed).
     The reference's stamp (curated_by, curated_at) lags a day; the live _CREDENTIAL_REVIEW:: rows carry who saved a
     credential's title, issuer, sites, subject, family or fold, so the newest one stamps the row at once. A cleared
     value (an undo) and a flag or a display group are not reviews. A person's row outranks a cohort's whatever its age:
     a person's save is terminal (CLAUDE.md, Person-settled wins). */
  var FIELD_REVIEWED_MARKER = "reviewed_marker";   // the retired Credential Reference tab's Mark reviewed
  var REVIEW_FIELDS = {};
  [FIELD_TITLE, FIELD_CRED_TITLE, FIELD_CRED_ISSUER, FIELD_CRED_TRAINER, FIELD_CRED_SITES, FIELD_CRED_SUBJ, FIELD_CRED_FAMILY,
    FIELD_MERGE_CONFIRM, FIELD_FOLD_RESOLUTION, FIELD_REVIEWED_MARKER].forEach(function (f) { REVIEW_FIELDS[f] = true; });
  function liveStamp(o, field, value, by, at) {
    if (!REVIEW_FIELDS[field] || !String(value == null ? "" : value).trim() || !by) return;
    var person = !/@bot$/.test(String(by)), was = o.stamp;
    if (was && was.person && !person) return;
    if (was && was.person === person && String(was.at || "") >= String(at || "")) return;
    o.stamp = { by: String(by), at: at || "", person: person };
  }
  /* The title saves on MAP's own titles, read live (S764, Sam's Commons review of 2026-12-02). Two things follow:
     1. A credential a MAP title was saved to is reviewed by that save: a person's assignment stamps it Person, a
        procedure's Cohort, so a row someone saved never reads Unreviewed while the nightly build catches up.
     2. A person's unified_title_supersedes names the title the save replaces (Change to Proposed Title, Another look,
        a conflict card). That title folds into the one saved in its place: its row stops showing on its own and its MAP
        titles count under the successor, while the nightly fold (kb/_fold_unclassified.py, its revise lane) catches
        up. Person-settled wins: only a person's row folds a title, and a title two of his saves send to different
        successors stays as it is (cs.supAmbiguous names it). Both are read-only, Range-paged (Rule 10 b). */
  function readUnclassified(field) {
    var PAGE = 1000, key = anonKey(), out = [];
    var url = SUPABASE_URL + "/rest/v1/kb_curation?select=course_id,value,reviewed_at,{who}&field=eq." + field
      + "&course_id=like." + encodeURIComponent(UNCLASS_PREFIX) + "%25&order=course_id.asc", st = { W: curationWho() };
    /* Signed out the read asks for reviewer_label, never the email (S614); a person's label is not a cohort id, so a
       person's save still reads Person and a procedure's still reads Cohort. */
    function page(from) {
      return curationFetch(url, { "apikey": key, "Range-Unit": "items", "Range": from + "-" + (from + PAGE - 1) }, st)
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function (arr) { out = out.concat(curationRows(arr || [])); return arr && arr.length === PAGE ? page(from + PAGE) : out; });
    }
    return key ? page(0) : Promise.reject(new Error("no key"));
  }
  function loadAssignments() {
    var cs = state.cs;
    return Promise.all([readUnclassified(FIELD_TITLE), readUnclassified(FIELD_SUPERSEDES)]).then(function (got) {
      foldSupersedes(got[0], got[1]);
    }).catch(function () { cs.sup = {}; cs.supAmbiguous = {}; cs.supOk = false; });
  }
  function foldSupersedes(assigned, sups) {
    var cs = state.cs, ov = cs.overlay = cs.overlay || {}, inRef = {}, to = {}, by = {};
    (cs.rows || []).forEach(function (r) { inRef[r.ut] = true; });
    (assigned || []).forEach(function (a) {
      var t = String(a.value || "").trim();
      to[a.course_id] = { t: t, by: a.reviewer_email || "", at: a.reviewed_at || "" };
      if (t && inRef[t]) liveStamp(ov[t] = ov[t] || {}, FIELD_TITLE, t, a.reviewer_email, a.reviewed_at);
    });
    (sups || []).forEach(function (x) {
      var old = String(x.value || "").trim(), a = to[x.course_id];
      if (!old || /@bot$/.test(String(x.reviewer_email || "")) || !a || !a.t || a.t === old) return;
      (by[old] = by[old] || {})[a.t] = true;
    });
    var map = {}, amb = {};
    Object.keys(by).forEach(function (old) {
      var succ = Object.keys(by[old]);
      if (!inRef[old]) return;
      if (succ.length > 1) { amb[old] = succ.sort(); return; }
      if (inRef[succ[0]]) map[old] = succ[0];
    });
    cs.sup = map; cs.supAmbiguous = amb; cs.supOk = true; cs.supRows = null;
  }
  /* Where a superseded title lands: its successor, followed while that one is superseded too (a loop stays put). */
  function supEnd(ut) {
    var m = state.cs.sup || {}, seen = {}, t = ut;
    while (Object.prototype.hasOwnProperty.call(m, t) && !seen[t]) { seen[t] = true; t = m[t]; }
    return seen[t] ? ut : t;
  }
  /* The List's rows: the reference less each title a person's save superseded; each successor carries what folded in. */
  function listVisible() {
    var cs = state.cs, rows = cs.rows || [];
    if (!cs.sup || !Object.keys(cs.sup).length) return rows;
    if (cs.supRows && cs.supRows.of === rows && cs.supRows.sup === cs.sup) return cs.supRows.rows;
    var byUt = {}, out = [];
    rows.forEach(function (r) { byUt[r.ut] = r; r._folded = []; });
    rows.forEach(function (r) {
      var end = supEnd(r.ut);
      if (end !== r.ut && byUt[end]) byUt[end]._folded.push(r);
      else out.push(r);
    });
    cs.supRows = { of: rows, sup: cs.sup, rows: out };
    return out;
  }
  function listRawCount(r) {
    return (r.raw_count || 0) + (r._folded || []).reduce(function (n, x) { return n + listRawCount(x); }, 0);
  }
  /* The live _CREDENTIAL_REVIEW:: rows for the three fields, paginated (PostgREST caps a response at 1,000). */
  function loadCredOverlay() {
    var PAGE = 1000, key = anonKey();
    var url = SUPABASE_URL + "/rest/v1/kb_curation?select=course_id,field,value,reviewed_at,{who}"
      + "&course_id=like." + encodeURIComponent(CRED_PREFIX) + "%25"
      + "&field=in.(" + [FIELD_CRED_ISSUER, FIELD_CRED_TRAINER, FIELD_CRED_SITES, FIELD_CRED_TITLE, FIELD_LIST_FLAG, FIELD_LIST_GROUP, FIELD_MERGE_CONFIRM, FIELD_FOLD_RESOLUTION, FIELD_CRED_SUBJ, FIELD_REVIEWED_MARKER, FIELD_CRED_CIP, FIELD_CRED_CIP_SOURCE, FIELD_CRED_XREF, FIELD_CRED_FAMILY].join(",") + ")"
      + "&order=course_id.asc,field.asc";
    var out = [], st = { W: curationWho() };
    function page(from) {
      return curationFetch(url, { "apikey": key, "Range-Unit": "items", "Range": from + "-" + (from + PAGE - 1) }, st)
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function (arr) { out = out.concat(curationRows(arr || [])); return arr && arr.length === PAGE ? page(from + PAGE) : out; });
    }
    if (!key) { state.cs.overlayOk = false; return Promise.resolve(); }
    return page(0).then(function (rows) {
      var m = {};
      rows.forEach(function (row) {
        var t = (row.course_id || "").slice(CRED_PREFIX.length);
        if (!t) return;
        var o = m[t] = m[t] || {};
        if (row.field === FIELD_CRED_ISSUER) { o.issuer = row.value || ""; o.issuerAt = row.reviewed_at || ""; }
        else if (row.field === FIELD_FOLD_RESOLUTION) o.resolution = row.value || "";
        else if (row.field === FIELD_CRED_TRAINER) { o.trainer = row.value; o.trainerAt = row.reviewed_at || ""; }
        else if (row.field === FIELD_CRED_SITES) { o.sites = row.value || ""; o.sitesAt = row.reviewed_at || ""; }
        else if (row.field === FIELD_CRED_TITLE) o.title = row.value || "";
        else if (row.field === FIELD_LIST_FLAG) o.flag = row.value || "";
        else if (row.field === FIELD_LIST_GROUP) o.group = row.value || "";
        else if (row.field === FIELD_MERGE_CONFIRM) o.merge = row.value || "";
        else if (row.field === FIELD_CRED_SUBJ) o.subj = row.value || "";
        else if (row.field === FIELD_CRED_XREF) o.xref = row.value || "";
        else if (row.field === FIELD_CRED_FAMILY) o.family = row.value || "";
        else if (row.field === FIELD_CRED_CIP) o.cip = row.value || "";
        else if (row.field === FIELD_CRED_CIP_SOURCE) o.cipSource = row.value || "";
        liveStamp(o, row.field, row.value, row.reviewer_email, row.reviewed_at);
      });
      resolveFoldIssuers(m);
      state.cs.overlay = m; state.cs.overlayOk = true;
    }).catch(function () { state.cs.overlayOk = false; });
  }
  function loadAdoption() {
    var cs = state.cs;
    if (cs.adopt) return Promise.resolve();
    return fetch(ADOPTION_URL)
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) { cs.adopt = d && d.credentials ? d : null; cs.adoptErr = !cs.adopt; })
      .catch(function () { cs.adopt = null; cs.adoptErr = true; });
  }
  /* MAP's verified exhibits and who built each (map_links.js reads kb/reference/map_cpl_opportunities_verified.json). */
  function loadLinks() {
    var L = window.CPL_MAP_LINKS;
    if (!L || typeof L.load !== "function") return Promise.resolve();
    return Promise.resolve(L.load()).then(function (ix) { state.cs.links = ix || null; }).catch(function () { state.cs.links = null; });
  }
  /* The verified exhibits of a credential a college built, for its own Request Quick Adopt link. */
  function builtBy(r, name) {
    var ix = state.cs.links;
    if (!ix || !ix.by_title) return [];
    return (ix.by_title[r.ut] || []).filter(function (id) {
      var f = ix.found[String(id).toUpperCase()];
      return f && f.college === name;
    });
  }
  function saveCredRow(sess, ut, field, value) {
    state.cs.who = sess && sess.email || "";
    return fetch(SUPABASE_URL + "/rest/v1/kb_curation", {
      method: "POST",
      headers: headers(sess, { "Prefer": "resolution=merge-duplicates,return=minimal" }),
      // reviewed_at: a save is a new decision with its own stamp, so an issuer saved after a fold decided wins
      // over the fold (issuer_resolution.js); an upsert that kept the old stamp would hide it.
      body: JSON.stringify({ course_id: CRED_PREFIX + ut, field: field, value: value, reviewer_email: sess.email,
                             reviewed_at: new Date().toISOString() })
    });
  }
  /* Many credentials, one field, one request: [[title, value], ...], each an upsert on (course_id, field). */
  function saveCredRows(sess, field, pairs) {
    state.cs.who = sess && sess.email || "";
    return fetch(SUPABASE_URL + "/rest/v1/kb_curation", {
      method: "POST",
      headers: headers(sess, { "Prefer": "resolution=merge-duplicates,return=minimal" }),
      body: JSON.stringify(pairs.map(function (p) { return { course_id: CRED_PREFIX + p[0], field: field, value: p[1], reviewer_email: sess.email, reviewed_at: new Date().toISOString() }; }))
    });
  }

  function credDraft(r) {
    var cs = state.cs;
    if (!cs.drafts[r.ut]) {
      var cur = credCurrent(r);
      cs.drafts[r.ut] = { issuer: cur.issuer, sites: cur.sites.map(function (x) { return { site: x.site, college: x.college || "" }; }) };
    }
    return cs.drafts[r.ut];
  }
  function credSave(r, ui) {
    var cs = state.cs, d = credDraft(r), cur = credCurrent(r);
    ui = ui || credUi(r.ut);
    var issuer = d.issuer.replace(/\s+/g, " ").trim();
    var sites = parseSites(JSON.stringify(d.sites)) || [];
    var writes = [];
    if (issuer !== (cur.issuer || "")) writes.push([FIELD_CRED_ISSUER, issuer]);
    if (JSON.stringify(sites) !== JSON.stringify(cur.sites)) {
      writes.push([FIELD_CRED_SITES, JSON.stringify(sites)]);
      writes.push([FIELD_CRED_TRAINER, joinSites(sites)]);
    }
    var again = ui.pf + "save";
    if (!writes.length) { ui.setNote("Nothing changed."); ui.redraw(again); return Promise.resolve(); }
    return session().then(function (sess) {
      if (!sess) throw new Error("signin");
      return Promise.all(writes.map(function (w) { return saveCredRow(sess, r.ut, w[0], w[1]); }));
    }).then(function (rs) {
      if (!rs.every(function (x) { return x.ok; })) throw new Error("HTTP " + rs.map(function (x) { return x.status; }).join("/"));
      var o = cs.overlay[r.ut] = cs.overlay[r.ut] || {};
      var now = new Date().toISOString();
      writes.forEach(function (w) {
        if (w[0] === FIELD_CRED_ISSUER) { o.issuer = w[1]; o.issuerAt = now; }
        else if (w[0] === FIELD_CRED_TRAINER) { o.trainer = w[1]; o.trainerAt = now; }
        else { o.sites = w[1]; o.sitesAt = now; }
        liveStamp(o, w[0], w[1], state.cs.who, now);
      });
      var one = {}; one[r.ut] = o; resolveFoldIssuers(one);  // a newer row: the person's save wins
      delete cs.drafts[r.ut];
      ui.changed();
      ui.setNote("Saved. The tabs show it now; the daily run writes it into the reference.");
      ui.redraw(again);
    }).catch(function (e) {
      ui.setNote(e && e.message === "signin" ? "Sign in as a reviewer to save."
        : "The save did not reach the reference (" + (e && e.message || "no answer") + "). Nothing changed; try again.");
      ui.redraw(again);
    });
  }
  /* The Review card's way in: the credential a held title joins, in the List's side panel with its issuer and
     training sites open. A title not yet in the reference opens no panel; the List says so. */
  function openCredential(ut) {
    var L = listState();
    state.view = "list"; L.f = ""; L.limit = LIST_LIMIT; L.open = null; L.edit = null;
    L.panel = ut; (L.pnFold || (L.pnFold = {})).edit = true;
    render();
    return loadCredentials().then(function () {
      var inRef = (state.cs.rows || []).some(function (r) { return r.ut === ut; });
      if (!inRef) { L.panel = null; listCellNote("“" + ut + "” is not in the reference yet. The nightly run adds it."); }
      // Focus lands once the List draws, which waits for its engine on a first visit.
      state.listFocus = inRef ? "exh-l-panel-t" : "exh-l-find";
      render();
    });
  }

  /* ── The Commons' row, carried on the tiles above the List (the Credentials view's until it retired) ──
     Sam, 2026-11-01, comparing the Catalog Commons row for the Common Exhibit Reference with these tiles: "I like the
     tiles above the list and thinking you could integrate what's needed into existing tiles and create any others needed
     to capture everything from 1st into Exhibits view." So the row's headline pair, its tests and its known issues join
     What is it called?, and How is it kept? carries its settled procedures, the Decision Sheet Library and the last run.
     The tiles read what commons.js reads: kb/status/commons.json, its row keyed "exhibit", and the run log the row names
     (kb/status/exhibit.json). Nothing is copied by hand, so the two pages agree. A figure that could not be read says so,
     never a zero (the S343 rule). The List draws the same tiles above its table (the Catalog Commons List norms, norm 1:
     docs/kb-notes/reference-catalog-commons-list-norms.md). A count opens the List filtered to it where the List holds a
     filter for it (#exhibits/list/<filter>), else the Exhibits view holding its list (held titles open Review), else
     where the Commons sends it. */
  var COMMONS_URL = "kb/status/commons.json";
  var COMMONS_KEY = "exhibit";
  var RUNLOG_URL = "kb/status/exhibit.json";   /* read directly when the Commons file itself could not be */
  var DECIDER = "a ruling";                /* never a person's name, the same words for every viewer */
  var MACHINE_SLACK = 1.5;                     /* commons.js: a machine stamp older than 1.5 cadences reads stale */
  var SESSION_STALE_HOURS = 7 * 24;            /* commons.js: a run log a week old reads stale */
  /* The Commons' procedures count opens the CER's list; here, the Rules view lists every procedure. */
  var COMMONS_EQUIV = { "#credential-reference/procs": "#exhibits/rules" };
  var ROUTE_WORDS = { held: "Review, every held title", conflict: "Review, Conflict with the reference", "another-look": "Review, Another look",
    credentials: "the List view", rules: "the Rules view", list: "the List view", progress: "the Progress view", queue: "the Queue view", requests: "the Requests view",
    "cpl-ai": "the CPL-AI recommendations view" };

  function commonsFresh() {
    return { row: null, at: null, error: null, Q: null, qErr: null, logFile: null, loading: null, done: false };
  }
  function errText(e) { return e && e.message ? e.message : String(e); }
  /* The Commons' read: a status file must name written_at (commons_progress.js readStatus). */
  function readStatusJson(url) {
    return fetch(url, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error(url + " answered " + r.status);
      return r.json();
    }).then(function (j) {
      if (!j || typeof j !== "object" || !j.written_at) throw new Error(url + " names no written_at");
      return j;
    });
  }
  /* The Commons file through the List engine's one reader where the engine is loaded (the List norms: never a second
     reader), fresh for this read; the tab's own read before the engine arrives. Either way it must name written_at. */
  function readCommonsJson() {
    var CLM = window.CPL_COMMONS_LIST;
    if (!CLM || typeof CLM.readCommons !== "function") return readStatusJson(COMMONS_URL);
    return CLM.readCommons(true).then(function (j) {
      if (!j || !j.written_at) throw new Error(COMMONS_URL + " names no written_at");
      return j;
    });
  }
  function loadCommons() {
    var cm = state.cm = state.cm || commonsFresh();
    if (cm.done) return Promise.resolve();
    if (cm.loading) return cm.loading;
    cm.loading = readCommonsJson().then(function (d) {
      if (!Array.isArray(d.rows)) throw new Error(COMMONS_URL + " is not the Commons' status file");
      var row = d.rows.filter(function (r) { return r && r.key === COMMONS_KEY; })[0];
      if (!row) throw new Error(COMMONS_URL + " has no " + COMMONS_KEY + " row");
      cm.row = row; cm.at = d.written_at; cm.error = null;
      return row.status_file || null;
    }, function (e) {
      cm.row = null; cm.error = errText(e);
      return RUNLOG_URL;
    }).then(function (file) {
      cm.logFile = file;
      if (!file) return null;
      return readStatusJson(file).then(function (Q) { cm.Q = Q; }, function (e) { cm.qErr = errText(e); });
    }).then(function () { cm.done = true; cm.loading = null; });
    return cm.loading;
  }

  /* Ages and states, as commons.js reads them. */
  function cmDate(v) {
    if (!v) return null;
    var d = /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? new Date(v + "T12:00:00Z") : new Date(v);
    return isNaN(d.getTime()) ? null : d;
  }
  /* The Commons' stamp: "Oct 31, 12:32 PM PT" (commons_progress.js stampOf). */
  function cmStamp(v) {
    var d = cmDate(v);
    if (!d) return "";
    return d.toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", month: "short", day: "numeric" }) + ", "
      + d.toLocaleTimeString("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit" }) + " PT";
  }
  function hoursSince(at, now) { var d = cmDate(at); return d ? (now.getTime() - d.getTime()) / 36e5 : null; }
  function cadenceWords(h) {
    if (h == null) return "on dispatch";
    if (h === 24) return "daily";
    if (h === 168) return "weekly";
    return "every " + fmt(h) + " hours";
  }
  function machineState(m, now) {
    if (!m || !m.at) return { key: "unread", word: "Could not be read" };
    var age = hoursSince(m.at, now);
    if (age == null) return { key: "unread", word: "Could not be read" };
    if (m.every_hours == null) return { key: "neutral", word: "on dispatch" };
    return age <= m.every_hours * MACHINE_SLACK ? { key: "ok", word: "current" } : { key: "stale", word: "stale" };
  }
  function sessionState(Q, err, now) {
    if (err) return { key: "unread", word: "Could not be read" };
    if (!Q) return { key: "neutral", word: "no run log" };
    var age = hoursSince(Q.written_at, now);
    if (age == null) return { key: "unread", word: "Could not be read" };
    return age <= SESSION_STALE_HOURS ? { key: "ok", word: "current" } : { key: "stale", word: "stale" };
  }
  function stateWord(s) {
    return el("span", { cls: s.key === "stale" || s.key === "unread" ? "exh-cm-warn" : null, text: s.word });
  }

  /* Where a Commons count opens: the List on one of its filters, an Exhibits view, or the address the Commons gives. */
  function cmTarget(href) {
    var h = COMMONS_EQUIV[href] || href || "";
    var m = /^#exhibits\/([a-z-]+)(?:\/([a-z-]+))?$/.exec(h);
    if (m && m[1] === "list" && m[2] && listFilterLabel(m[2])) return { route: "list", filter: m[2] };
    if (m && MOVED[m[1]]) return { href: MOVED[m[1]] };
    if (m && !m[2] && ROUTES[m[1]]) return { route: m[1] };
    return h ? { href: h } : null;
  }
  function listFilterLabel(id) {
    var f = LIST_FILTERS.filter(function (x) { return x[0] === id; })[0];
    return f ? f[1] : "";
  }
  /* The reference's own list is the List (#exhibits/credentials opens it too), so a count naming it is not a control there. */
  function cmHere(t) {
    if (t.filter) return state.view === "list" && listState().f === t.filter;
    return ROUTES[t.route][0] === state.view;
  }
  function cmGo(route, filter) {
    if (goOut(route)) return;
    var r = ROUTES[route];
    state.view = r[0]; state.filter = r[1]; state.cur = 0; state.note = ""; state.openCollege = null; state.teach = false;
    state.sw.cur = 0; state.sw.rule = ""; state.sw.bulkAsk = false;
    if (r[0] === "list") { var L = listState(); L.f = filter || ""; L.limit = LIST_LIMIT; }
    render();
    if (r[0] === "list" || r[0] === "progress") loadCredentials().then(render);
    if (r[0] === "requests") loadRequests().then(render);
    if (r[0] === "cpl-ai") loadCplAi();
    var h = document.querySelector(".exh-h");
    if (h) { h.setAttribute("tabindex", "-1"); h.focus(); }
  }
  function cmCount(n, href, words) {
    if (n == null) return el("b", { text: "Could not be read" });
    var t = cmTarget(href), about = fmt(n) + " " + (words || "");
    if (t && t.route && !cmHere(t)) {
      return word(fmt(n), function () { cmGo(t.route, t.filter); }, { cls: "exh-w exh-tcount", "aria-label": about + ". Opens "
        + (t.filter ? "the List, filtered to " + listFilterLabel(t.filter) : ROUTE_WORDS[t.route]) });
    }
    if (t && t.href && !t.route) {
      var a = el("a", { href: t.href, cls: "exh-tcount", text: fmt(n), "aria-label": about + ". Opens "
        + (/^#credential-reference/.test(t.href) ? "the Common Exhibit Reference tab" : /^https:\/\//.test(t.href) ? "a new tab" : "its list") });
      if (/^https:\/\//.test(t.href)) { a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener"); }
      return a;
    }
    return el("b", { text: fmt(n) });
  }
  function cmBig(text) { return el("b", { text: text }); }
  /* One tile in the tab's shape: label, number (a node), of, meter, words, asides, and anything more. */
  function cmTile(o) {
    var kids = [el("span", { cls: "exh-tl", text: o.label })];
    if (o.big) {
      var tn = el("span", { cls: "exh-tn" }, [o.big]);
      if (o.of != null && o.n != null) tn.appendChild(document.createTextNode(" of " + fmt(o.of)));
      kids.push(tn);
    }
    if (typeof o.n === "number" && typeof o.of === "number" && o.of > 0) {
      var bar = el("span", { cls: "exh-bar", role: "img", "aria-label": pct(o.n, o.of) + " percent" });
      var i = el("i"); i.style.width = Math.max(0, Math.min(100, pct(o.n, o.of))) + "%"; bar.appendChild(i); kids.push(bar);
    }
    if (o.words) kids.push(el("span", { cls: "exh-tt", text: o.words }));
    (o.asides || []).forEach(function (a) { if (a) kids.push(el("span", { cls: "exh-ts", text: a })); });
    (o.more || []).forEach(function (k) { if (k) kids.push(k); });
    return el("div", { cls: "exh-tile" + (o.cls ? " " + o.cls : ""), role: "listitem" }, kids);
  }
  /* The tile while the Commons is read, or once its file could not be. */
  function cmPending(label, cls) {
    var cm = state.cm;
    if (!cm || !cm.done) return cmTile({ label: label, big: cmBig("Reading"), cls: cls });
    return cmTile({ label: label, big: cmBig("Could not be read"), asides: [cm.error], cls: cls });
  }

  /* What is it called?: the headline pair, its meter and its tests. */
  function cmPairTiles() {
    var cm = state.cm, row = cm && cm.row;
    if (!row) return [cmPending("Review stamp", "exh-wide")];
    var pairs = Array.isArray(row.pair) ? row.pair : [];
    if (!pairs.length) return [cmTile({ label: "Review stamp", big: cmBig("Could not be read"), asides: [row.error], cls: "exh-wide" })];
    return pairs.map(function (p, k) {
      var tests = k === 0 && Array.isArray(row.tests) && row.tests.length
        ? el("span", { cls: "exh-tests", role: "group", "aria-label": "The tests behind the count" },
          row.tests.map(function (t) { return el("span", { cls: "exh-chip", text: t }); })) : null;
      return cmTile({ label: "Review stamp", big: cmCount(p.n, p.open, p.words), n: p.n, of: p.of, words: p.words,
        asides: [p.n == null ? row.error : null], more: [tests], cls: "exh-wide" });
    });
  }
  /* What is it called?: each known issue, its count opening its list, and who owns it. */
  function cmIssueTiles() {
    var cm = state.cm, row = cm && cm.row;
    if (!row) return [cmPending("Known issues")];
    var items = Array.isArray(row.issues) ? row.issues : [];
    if (!items.length) return [cmTile({ label: "Known issues", big: cmBig(row.error ? "Could not be read" : "None known"), asides: [row.error] })];
    return items.map(function (i) {
      return cmTile({ label: "Known issue", big: cmCount(i.n, i.open, i.words), words: i.words,
        asides: [i.owner ? "Owner: " + i.owner : null, i.n == null ? i.error : null] });
    });
  }
  /* How is it kept?: the settled procedures. A procedure with a count takes a tile; one without joins the first. */
  function cmProcTiles() {
    var cm = state.cm, row = cm && cm.row;
    if (!row) return [cmPending("Settled procedures")];
    var items = Array.isArray(row.procedures) ? row.procedures : [];
    if (!items.length) return [cmTile({ label: "Settled procedures", big: cmBig(row.error ? "Could not be read" : "None yet"), asides: [row.error] })];
    var counted = items.filter(function (i) { return "n" in i; });
    var plain = items.filter(function (i) { return !("n" in i); }).map(function (i) { return i.words || ""; });
    if (!counted.length) return [cmTile({ label: "Settled procedures", asides: plain })];
    return counted.map(function (i, k) {
      return cmTile({ label: "Settled procedures", big: cmCount(i.n, i.open, i.words), words: i.words,
        asides: [i.n == null ? i.error : null].concat(k === 0 ? plain : []) });
    });
  }
  function sheetLink(c, node) {
    if (c.link && /^https:\/\//.test(c.link)) {
      node.appendChild(document.createTextNode(" "));
      node.appendChild(el("a", { href: c.link, target: "_blank", rel: "noopener", text: c.link_text || "Open the decision sheet" }));
    } else if (c.view && c.view.href && c.view.text) {
      node.appendChild(document.createTextNode(" "));
      node.appendChild(el("a", { href: c.view.href, text: c.view.text }));
    }
    return node;
  }
  /* How is it kept?: the Decision Sheet Library, the calls the run log carries. The count waiting on Sam is bold and a
     0 is green; answered calls sit under Completed Decision Sheets, one line each that opens (Sam, 2026-11-01). */
  function cmLibraryTile() {
    var cm = state.cm, label = "Decision Sheet Library", cls = "exh-dsl";
    if (!cm || !cm.done) return cmTile({ label: label, big: cmBig("Reading"), cls: cls });
    if (cm.qErr) return cmTile({ label: label, big: cmBig("Could not be read"), asides: [cm.qErr], cls: cls });
    if (!cm.Q) return cmTile({ label: label, big: cmBig("No run log"), cls: cls });
    var calls = Array.isArray(cm.Q.calls) ? cm.Q.calls : [];
    function answered(c) { return !!(c.answer && c.answer.words); }
    var open = calls.filter(function (c) { return !answered(c); }), done = calls.filter(answered);
    var big = el("b", { cls: "exh-waiting" }, open.length ? [fmt(open.length) + " open"] : [el("span", { cls: "exh-zero", text: "0" }), " open"]);
    var more = [];
    if (open.length) more.push(el("ul", { cls: "exh-open" }, open.map(function (c) { return sheetLink(c, el("li", { text: c.title || "" })); })));
    if (done.length) {
      more.push(el("h4", { cls: "exh-dsl-h", text: "Completed Decision Sheets" }));
      more.push(el("ul", { cls: "exh-done" }, done.map(function (c) {
        var why = "Answered" + (c.answer.at ? ", " + c.answer.at : "") + ": " + c.answer.words;
        return el("li", null, [el("details", null, [
          el("summary", { title: (c.title || "") + ". " + why }, [el("span", { cls: "exh-done-line", text: (c.title || "") + " · " + why })]),
          sheetLink(c, el("p", { cls: "exh-done-body", text: c.text || "" }))])]);
      })));
    }
    return cmTile({ label: label, big: big, words: "waiting on " + DECIDER, more: more, cls: cls });
  }
  /* How is it kept?: the last run, the machine stamp against its cadence and the session that wrote the run log. */
  function cmRunTile(now) {
    var cm = state.cm, label = "Last run";
    if (!cm || !cm.done) return cmTile({ label: label, big: cmBig("Reading"), cls: "exh-run" });
    var row = cm.row, m = (row && row.machine) || {}, machine;
    if (row) machine = el("p", null, ["Machine: " + (m.what ? m.what + (m.at ? ", " + cmStamp(m.at) : "") : (row.error || "no stamp")),
      el("span", { cls: "exh-age" }, [" · " + cadenceWords(m.every_hours) + " · "]), stateWord(machineState(m, now))]);
    else machine = el("p", null, ["Machine: ", stateWord({ key: "unread", word: "Could not be read" }), el("span", { cls: "exh-age", text: " " + cm.error })]);
    var ss = sessionState(cm.Q, cm.qErr, now), session;
    if (cm.Q) {
      var who = (cm.Q.session ? "S" + cm.Q.session + " " : "") + (cm.Q.moniker || "a session");
      session = el("p", null, ["Session: " + who + " wrote the run log, " + cmStamp(cm.Q.written_at),
        el("span", { cls: "exh-age" }, [" · each checkpoint · "]), stateWord(ss)]);
    } else {
      session = el("p", null, ["Session: ", stateWord(ss), cm.qErr ? el("span", { cls: "exh-age", text: " " + cm.qErr }) : null]);
    }
    var more = [machine, session];
    if (cm.Q && cm.Q.next_step && cm.Q.next_step.title) more.push(el("p", null, [el("span", { cls: "exh-age", text: "Next: " }), cm.Q.next_step.title]));
    if (cm.at) more.push(el("p", { cls: "exh-age", text: "The Commons' figures, read " + cmStamp(cm.at) }));
    return cmTile({ label: label, more: more, cls: "exh-run" });
  }
  /* The tiles above the List (norm 1). */
  /* The tiles fold behind one word for the visit, and one line of their counts stays above the list (Sam, 2026-11-03:
     "incorporating the list view below the action/metric cards and make that top level collapsible while keeping the
     one-line action/metric links like we do elsewhere", the CSM Workspace's Today line, #2727). The line reads the same
     Commons row the tiles read, and each count opens where its tile's count opens. */
  function credDash(wrap) {
    if (!state.cm) loadCommons().then(function () { if (state.view === "list") render(); });
    // The top's fold is one stored choice for every Commons view (commons_list.js topFolded), read as a visit starts.
    if (state.dashFolded == null && window.CPL_COMMONS_LIST && CPL_COMMONS_LIST.topFolded) state.dashFolded = CPL_COMMONS_LIST.topFolded();
    var folded = !!state.dashFolded;
    wrap.appendChild(cmLine(folded));
    var fold = el("div", { cls: "exh-fold", id: "exh-fold", hidden: folded ? "" : null });
    fold.appendChild(credTiles());
    fold.appendChild(credMoreTiles());
    fold.appendChild(cmKeptGroup());
    wrap.appendChild(fold);
  }
  /* One item of the line: the whole phrase is the control, as on the CSM Workspace; the list it names, when it shows
     here already, reads as plain words. A count that could not be read says so, never a zero (the S343 rule). */
  /* A count on the line opens where its tile's count opens: a route in this tab (not the one the reader is on), or a link. */
  function cmLineControl(href, text) {
    var t = cmTarget(href);
    if (t && t.route && !cmHere(t)) return word(text, function () { cmGo(t.route, t.filter); }, { cls: "exh-w exh-li" });
    if (t && t.href && !t.route) {
      var a = el("a", { href: t.href, cls: "exh-li", text: text });
      if (/^https:\/\//.test(t.href)) { a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener"); }
      return a;
    }
    return null;
  }
  /* The line itself is the List engine's (commons_list.js api.line, one renderer for every List's line), drawn with this
     tab's class names so it looks as it did when Exhibits drew the first (#2736). */
  function cmLine(folded) {
    var cm = state.cm;
    return LIST_ENGINE.line({ row: cm && cm.row, error: cm && cm.done ? (cm.error || "") : null, folded: folded, foldId: "exh-fold", top: [],
      onToggle: function () { state.dashFolded = !state.dashFolded; render(); },
      control: cmLineControl,
      cls: { bar: "exh-linebar", line: "exh-line", sep: "exh-sep", li: "exh-li", w: "exh-w" } });
  }
  function cmKeptGroup() {
    var now = new Date();
    return el("div", { cls: "exh-group" }, [el("h3", { cls: "exh-q", text: "How is it kept?" }),
      el("div", { cls: "exh-dash exh-kept", role: "list", "aria-label": "How is it kept" },
        cmProcTiles().concat([cmLibraryTile(), cmRunTile(now)]))]);
  }

  /* The reference's counts over its credentials, one pass: the tiles and the Progress view's three questions read
     the same figures. A count whose read has not landed is null (adopt: kb/exhibits_adoption.json; links: map_links.js). */
  function credCounts() {
    var cs = state.cs, rows = cs.rows || [];
    var c = { n: cs.rows ? rows.length : null, iss: 0, site: 0, recs: 0, statewide: 0, field: 0, adoptable: 0, shared: 0, could: 0 };
    rows.forEach(function (r) {
      var cur = credCurrent(r);
      if (cur.issuer) c.iss++;
      if (cur.sites.length) c.site++;
      if (r.ccc_rec || r.gen_rec) c.recs++;
      if (r.ccc_rec) c.statewide++;
      var a = credAdopt(r);
      if (a && a.s) c.field++;
      if (credArt(r).length >= 2) c.shared++;
      if (credCould(r).length) c.could++;
      var ix = cs.links;
      if (ix && ix.by_title && (ix.by_title[r.ut] || []).some(function (id) { return ix.found[String(id).toUpperCase()]; })) c.adoptable++;
    });
    if (c.n == null) { c.iss = c.site = c.recs = c.statewide = c.shared = null; }
    if (c.n == null || !cs.adopt) { c.field = c.could = null; }
    if (c.n == null || !cs.links) c.adoptable = null;
    return c;
  }
  function credTiles() {
    var cs = state.cs, rows = cs.rows || [];
    var cc = credCounts(), nIss = cc.iss || 0, nSite = cc.site || 0;
    var group = el("div", { cls: "exh-group" }, [el("h3", { cls: "exh-q", text: "What is it called?" })]);
    group.appendChild(el("div", { cls: "exh-dash", role: "list", "aria-label": "What is it called" }, cmPairTiles().concat([
      tile("Credentials", cs.rows ? rows.length : null, null, "canonical credentials in the reference", "", "Reading"),
      tile("Issuers", cs.rows ? nIss : null, cs.rows ? rows.length : null, "credentials naming an issuing agency", "", "Reading"),
      tile("Training sites", cs.rows ? nSite : null, cs.rows ? rows.length : null, "credentials naming where the training happens",
        "Set them in a credential's panel", "Reading")])));
    /* The known issues take the wider grid: an owner names its reasons, which a narrow tile stacks a word a line. */
    group.appendChild(el("div", { cls: "exh-dash exh-kept", role: "list", "aria-label": "Known issues" }, cmIssueTiles()));
    return group;
  }
  /* What credit does it carry? and Who could adopt it? (mock-up version 26), counted over the reference's credentials. */
  function credMoreTiles() {
    var cs = state.cs, cc = credCounts(), n = cc.n;
    var recs = cc.recs, statewide = cc.statewide, field = cc.field, adoptable = cc.adoptable, shared = cc.shared, could = cc.could;
    var adoptWord = cs.adopt ? null : (cs.adoptErr ? "Could not be read" : "Reading");
    var credit = el("div", { cls: "exh-group" }, [el("h3", { cls: "exh-q", text: "What credit does it carry?" }),
      el("div", { cls: "exh-dash", role: "list", "aria-label": "What credit does it carry" }, [
        tile("Credit recs", n == null ? null : recs, n, "credentials with a credit recommendation in MAP", "", "Reading"),
        tile("Statewide recs", n == null ? null : statewide, n, "credentials with a statewide recommendation", "", "Reading"),
        tile("Field", cs.adopt && n != null ? field : null, cs.adopt ? n : null, "credentials with a CIP sector", "", adoptWord)])]);
    var adopt = el("div", { cls: "exh-group" }, [el("h3", { cls: "exh-q", text: "Who could adopt it?" }),
      el("div", { cls: "exh-dash", role: "list", "aria-label": "Who could adopt it" }, [
        tile("Adoptable", cs.links && n != null ? adoptable : null, cs.links ? n : null,
          "credentials with an exhibit to Request Quick Adopt from", "", cs.rows ? "Not read" : "Reading"),
        tile("Shared", n == null ? null : shared, n, "credentials two or more colleges articulate", "", "Reading"),
        tile("Could adopt", cs.adopt && n != null ? could : null, cs.adopt ? n : null,
          "credentials a college could adopt, teaching a mapped course", "", adoptWord)])]);
    return el("div", { cls: "exh-groups" }, [credit, adopt]);
  }
  function siteRow(r, d, k, colleges, ui) {
    var x = d.sites[k], pf = ui.pf;
    var sel = el("select", { id: pf + "col-" + k, "aria-label": "College for training site " + (k + 1) });
    var opts = [""].concat(colleges);
    if (x.college && opts.indexOf(x.college) === -1) opts.push(x.college);
    opts.forEach(function (c) {
      var o = el("option", { value: c, text: c ? shortName(c) : "Any college" });
      if (c === (x.college || "")) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener("change", function () { x.college = sel.value; });
    var inp = el("input", { id: pf + "site-" + k, type: "text", autocomplete: "off",
      placeholder: "Local school house or training center", "aria-label": "Training site " + (k + 1) });
    inp.value = x.site || "";
    inp.addEventListener("input", function () { x.site = inp.value; });
    var rm = word("Remove", function () {
      d.sites.splice(k, 1); ui.redraw(pf + "add");
    }, { "aria-label": "Remove training site " + (k + 1) });
    return el("div", { cls: "exh-siteitem" }, [el("div", { cls: "exh-siterow" }, [sel, inp, rm]),
      suggest(inp, "sites", function (t) { x.site = t; })]);
  }
  /* The credential's editor, in the List's side panel: the issuer (offering the names already in the reference), the
     issuers the reference holds beside it, and the training sites, each for a college or any college. ui = { pf: the id
     prefix, redraw(focusId), note: the status words, setNote(text), changed() }. The panel's words last the visit with
     the List's state, and a save joins the List's Changed this visit. */
  function credUi(ut) {
    var L = listState(), notes = L.pnNote || (L.pnNote = {});
    return { pf: "exh-pn-", note: notes[ut] || "",
      redraw: function (fid) { redrawList(); var n = fid && document.getElementById(fid); if (n) n.focus(); },
      setNote: function (t) { notes[ut] = t; },
      changed: function () { if (L.changed && L.changed.indexOf(ut) === -1) L.changed.push(ut); } };
  }
  function credEditor(r, ui) {
    var d = credDraft(r), pf = ui.pf, out = [];
    var issuer = el("input", { id: pf + "issuer", type: "text", autocomplete: "off", placeholder: "None named" });
    issuer.value = d.issuer;
    issuer.addEventListener("input", function () { d.issuer = issuer.value; });
    out.push(el("label", { cls: "exh-inbox", "for": pf + "issuer" }, [el("span", { cls: "exh-pre", text: "Issuer:" }), issuer]));
    out.push(suggest(issuer, "issuers", function (t) { d.issuer = t; }));
    foldLines(state.cs.overlay[r.ut]).forEach(function (txt) {
      out.push(el("p", { cls: "exh-muted exh-small exh-fold-line", text: txt }));
    });
    var also = (r.issuers || []).filter(function (x) { return x !== d.issuer.trim() && x !== (r.issuer || ""); });
    if (also.length) out.push(el("p", { cls: "exh-muted exh-small", text: "Also issued by " + also.join(", ")
      + ". The Common Exhibit Reference edits a credential's other issuers." }));
    var fs = el("fieldset", { cls: "exh-sites" }, [el("legend", { cls: "exh-cl", text: "Training sites" })]);
    var colleges = credArt(r);
    if (!d.sites.length) fs.appendChild(el("p", { cls: "exh-muted exh-small", text: "None named" }));
    d.sites.forEach(function (x, k) { fs.appendChild(siteRow(r, d, k, colleges, ui)); });
    fs.appendChild(el("p", { cls: "exh-muted exh-small", text: colleges.length
      ? "Name the college a site trains for, or leave Any college." : "No college articulates it yet, so each site reads Any college." }));
    out.push(fs);
    out.push(el("div", { cls: "exh-acts" }, [
      word("Add a training site", function () {
        d.sites.push({ site: "", college: colleges.length === 1 ? colleges[0] : "" });
        ui.redraw(pf + "site-" + (d.sites.length - 1));
      }, { id: pf + "add" }),
      word("Save", function () { credSave(r, ui); }, { id: pf + "save" })]));
    out.push(el("p", { cls: "exh-status", role: "status", "aria-live": "polite", text: ui.note || "" }));
    return out;
  }
  /* ── List: every credential on one sheet, A to Z (Sam, 2026-11-01) ──
     "a simple exhibit view in small font, alpha order with tight margins and padding. I want to be able to scan
     and correct directly on the view exhibit titles next to their key information, such as status, CIP title,
     Subject, Discipline, issuing agency, CPL types". Fable advised the columns (S540, docs/cer_procedures lessons):
     no TOP column (Rule 7: TOP is last-in-line), the CIP field named as a family read from TOP, never a code;
     the discipline is the M-IDs' own. Edit saves what the side panel's editor saves (issuer, training sites) and the
     rename field the reference already reads (unified_title_override; the daily dry-run checks collisions and a
     reviewed apply re-keys). Re-analyze my changes writes one request row the CPL queue routine works. */
  var LIST_LIMIT = 400;
  var LIST_FILTERS = [
    ["", "All"],
    ["unreviewed", "Unreviewed"],
    ["low", "Low-confidence title"],
    ["flagged", "Quality flag"],
    ["mine", "Your flags"],
    ["selected", "Selected"],
    ["bare", "No articulation"],
    ["nosubj", "No Common SUBJ"],
    ["spacing", "A local title with spacing to correct in MAP"],
    ["changed", "Changed this visit"],
    ["suggested", "Suggested combinations"],
    ["outcomes", "Outcomes match"],
    ["waiting", "Combinations waiting for the apply"],
    ["statewide", "Based on statewide"],
    ["local", "Local only"],
    ["left", "A local exhibit title MAP no longer lists in this exact spelling"],
    ["cplai", "CPL-AI recommendations"]
  ];
  /* Outcomes match (Sam, 2026-11-01: "yes to SLO hints and the nightly harvest"): the credentials whose articulated
     courses' SLOs match a row's at cosine 0.5 or more through distinct courses, from kb/exhibit_slo_neighbors.json
     (kb/_build_exhibit_slo_neighbors.py, daily; a shared course is articulation evidence and never shows as a hint). A
     second signal, never a decider (Rule 7's TOP precedent): the List names the match and its group under the title, a
     reviewer acts on it with Move, and nothing moves by itself. Read once a visit, with the AI sort's order, on the List's
     first draw: the group a hint names is the one the List draws. */
  var SLO_NEIGHBORS_URL = "kb/exhibit_slo_neighbors.json";
  /* CPL-AI on the List (Sam, 2026-11-06: "have the Exhibits List row name its CPL-AI pairs"): kb/cpl_ai/exhibit_join.json's
     by_exhibit (kb/_build_cpl_ai_join.py) names, under a row's title, each CPL-AI certification joined to it, its pairs and
     the colleges holding a Strong evidence course, and opens it in the CPL-AI recommendations view. Read once a page load:
     the snapshot is frozen. A related join says so; it is a lead, never the credential's own. */
  var CPLAI_JOIN_URL = "kb/cpl_ai/exhibit_join.json";
  /* Spacing to correct in MAP (Sam, 2026-12-15: "flag the leading and trailing stuff so i can correct on map"). A local
     title a college typed with a tab, a line break, a non-breaking space, a space at either end, two spaces in a row or
     a space after an opening bracket carries a flag in words naming the fault. The local title is never edited here
     (r-local-exhibit-title-vs-canonical-cer-title-sam-2026-12-15): the flag says what to correct in MAP. The browser port
     of kb/_exhibit_title_spacing.py (spacing_kinds, normalize_title), read off the reference's own local titles, so no
     file is fetched; tests/exhibits_list_spacing.test.js fails when the two disagree on kb/exhibit_title_spacing.json. */
  var SPACING_KINDS = ["tab", "line_break", "nonbreaking_space", "leading", "trailing", "doubled", "after_bracket"];
  var SP_LINE = /[\n\r\v\f\u2028\u2029\u0085]/;
  function spacingFaults(t) {
    t = String(t || "");
    var f = {};
    if (t.indexOf("\t") >= 0) f.tab = 1;
    if (SP_LINE.test(t)) f.line_break = 1;
    for (var i = 0; i < t.length; i++) { var ch = t.charAt(i); if (/\s/.test(ch) && ch !== " " && ch !== "\t" && !SP_LINE.test(ch)) { f.nonbreaking_space = 1; break; } }
    if (/^\s/.test(t)) f.leading = 1;
    if (/\s$/.test(t)) f.trailing = 1;
    if (/\S\s{2,}(?=\S)/.test(t)) f.doubled = 1;
    if (/[(\[{]\s/.test(t)) f.after_bracket = 1;
    return SPACING_KINDS.filter(function (k) { return f[k]; });
  }
  function spacingNormalize(t) { return String(t || "").replace(/\s+/g, " ").trim().replace(/([(\[{]) /g, "$1"); }
  /* The words before a position: its last two words, so "ADJU 222<tab>Profiling" reads "after ADJU 222". */
  function spAfter(t, at) {
    var w = t.slice(0, at).trim().split(/\s+/).filter(Boolean).slice(-2).join(" ");
    return w ? " after " + w : " at the start";
  }
  function spPlace(t, re, one) {
    var g = new RegExp(re.source, "g"), m, at = [];
    while ((m = g.exec(t))) { at.push(m.index); if (!m[0].length) g.lastIndex++; }
    if (!at.length) return one;
    return one + spAfter(t, at[0]) + (at.length > 1 ? " and " + (at.length - 1) + " more" : "");
  }
  function spacingWords(t) {
    t = String(t || "");
    var parts = spacingFaults(t).map(function (k) {
      if (k === "tab") return spPlace(t, /\t/, "a tab");
      if (k === "line_break") return spPlace(t, SP_LINE, "a line break");
      if (k === "nonbreaking_space") return spPlace(t, /[^\S \t\n\r\v\f\u2028\u2029\u0085]/, "a non-breaking space");
      if (k === "leading") return "a space at the start";
      if (k === "trailing") return "a space at the end";
      if (k === "doubled") return spPlace(t.trim(), /\s{2,}/, "two spaces in a row");
      return "a space after an opening bracket";
    });
    return parts.length ? "Spacing to correct in MAP: " + parts.join("; ") : "";
  }
  function listSpacing(r) { return (r.raw_variants || []).map(function (v) { return v.r; }).filter(function (x) { return x && spacingFaults(x).length; }); }
  /* A local title as the college typed it, untouched, and its flag beside it. */
  function spacingItem(t) {
    var w = spacingWords(t);
    return [el("span", { cls: "exh-sp-raw", text: t })].concat(w ? [". ", el("span", { cls: "exh-sp-flag", "data-spacing": spacingFaults(t).join(" "), text: w })] : []);
  }
  var CPJ = { data: null, error: null, loading: null };
  function listCplAiLoad() {
    if (CPJ.data || CPJ.loading) return CPJ.loading || Promise.resolve(CPJ.data);
    CPJ.loading = fetch(CPLAI_JOIN_URL, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) { CPJ.data = d; }, function (e) { CPJ.error = errText(e); })
      .then(function () { CPJ.loading = null; });
    return CPJ.loading;
  }
  function listCplAi(r) { return CPJ.data && CPJ.data.by_exhibit ? CPJ.data.by_exhibit[r.ut] || [] : []; }
  function openCplAi(code, q) {
    state.view = "cpl-ai"; state.cplAiCode = code; state.cplAiQ = q || null; state.note = "";
    if (window.CPL_EXHIBITS_CPLAI) { window.CPL_EXHIBITS_CPLAI.open(code, null, q); state.cplAiCode = undefined; state.cplAiQ = null; }
    render();
    loadCplAi();
    var h = document.querySelector(".exh-h");
    if (h) { h.setAttribute("tabindex", "-1"); h.focus(); }
  }
  function cplAiSentence(c) {
    return c.title + (c.kind === "related" ? " (a related certification)" : "") + ": " + fmt(c.pairs) + " pairs, "
      + fmt(c.strong_colleges) + (c.strong_colleges === 1 ? " college holds" : " colleges hold") + " a Strong evidence course";
  }
  /* The row's line is short, so it reads in the title column; its full sentence is the word's title and label, and the
     side panel spells each out. One certification opens on itself; several open the CPL-AI list searched to this exhibit. */
  function listCplAiLine(r) {
    var cs = listCplAi(r);
    if (!cs.length) return null;
    var pairs = cs.reduce(function (n, c) { return n + c.pairs; }, 0), full = cs.map(cplAiSentence).join("; ");
    var words = "CPL-AI, " + (cs.length > 1 ? fmt(cs.length) + " certifications, " : "") + fmt(pairs) + " pairs"
      + (cs.every(function (c) { return c.kind === "related"; }) ? ", related" : "");
    var b = word(words, function () { if (cs.length === 1) openCplAi(cs[0].code); else openCplAi(null, r.ut); },
      { title: full, "aria-label": "Open in the CPL-AI recommendations: " + full });
    return el("span", { cls: "exh-l-sub exh-l-cai" }, [b]);
  }
  var SLO_SHOW = 3;
  function listSloLoad() {
    var L = listState();
    if (L.sloP) return L.sloP;
    var order = listApi() ? LIST_ENGINE.aiLoad().catch(function () { return null; }) : null;
    L.sloP = Promise.all([fetch(SLO_NEIGHBORS_URL, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }), order])
      .then(function (got) { L.slo = got[0] && got[0].neighbors ? got[0] : false; }, function () { L.slo = false; });
    return L.sloP;
  }
  function listByUt() {
    var cs = state.cs;
    if (cs._byUtFor !== cs.rows) { cs._byUt = {}; (cs.rows || []).forEach(function (r) { cs._byUt[r.ut] = r; }); cs._byUtFor = cs.rows; }
    return cs._byUt;
  }
  /* The group a title sits in now, "" when it stands alone: the List's own grouping (commons_list.js, kept groups over
     the night's order), worked out once a draw; until the order is read, a kept group, then the file's record. */
  function listGroupsNow() {
    var L = listState();
    if (L.sloGi === undefined) {
      L.sloGi = listApi() && LIST_ENGINE.groupIndex ? LIST_ENGINE.groupIndex() : null;
      Promise.resolve().then(function () { L.sloGi = undefined; });
    }
    return L.sloGi;
  }
  function listGroupNow(ut, fileGroup) {
    var gi = listGroupsNow();
    if (gi && gi.by[ut]) { var GR = gi.groups[gi.by[ut].key]; return GR && GR.isGroup ? GR.name : ""; }
    var saved = String(((state.cs.overlay || {})[ut] || {}).group || "").trim();
    if (saved) return saved === NO_GROUP ? "" : saved;
    return fileGroup || "";
  }
  /* A row's hints: each distinct-course neighbor still in the reference that sits outside the row's group. */
  function listOutcomeHints(r) {
    var d = listState().slo, e = d && d.neighbors[r.ut];
    if (!e || !e.n) return [];
    var rows = listByUt(), mine = listGroupNow(r.ut, e.g).toLowerCase();
    return e.n.map(function (x) { return { row: rows[x[0]], score: x[1], group: listGroupNow(x[0], x[2]) }; })
      .filter(function (x) { return x.row && !(mine && x.group.toLowerCase() === mine); });
  }
  function listOutcomeLabel(x) { return listTitle(x.row) + " (" + (x.group || "not in a group") + ")"; }
  function listState() {
    return state.ls || (state.ls = { q: "", f: "", limit: LIST_LIMIT, edit: null, draft: null, changed: [], note: "",
      busy: false, collisions: null, sgDone: {}, sort: [{ col: 0, dir: 1 }], cf: {}, wrap: false, widths: null, sel: {}, open: null, flagBusy: {}, move: null, gEdit: null, gBusy: false });
  }
  /* The columns, each with what it shows (Sam, 2026-11-01: "sometimes I miss good ol' Excel, where I can quickly
     filter any column, sort any way ... use find and replace to fix things on the fly--that freedom is what you're
     doing for me"). One accessor serves the cell, the column's filter, the sort and the download. */
  function listCols() {
    return [
      { h: "Title", w: 17, edit: "title", v: function (r) { return listTitle(r); } },
      { h: "Status", w: 8, v: function (r) { return listStatus(r) + (r.quality_flag ? "; " + String(r.quality_flag).replace(/_/g, " ") : ""); } },
      // The classifier's title confidence, a percent (Sam, 2026-11-01: "add the confidence indicator as a column").
      { h: "Confidence", w: 5, n: true, suffix: "%", v: function (r) { return r.conf_title != null ? Math.round(r.conf_title * 100) : null; } },
      { h: "CPL types", w: 9, v: function (r) { return (r.cpl_types || []).join(", "); } },
      { h: "Issuer", w: 10, edit: "issuer", v: function (r) { return credCurrent(r).issuer || ""; } },
      { h: "Training sites", w: 8, edit: "sites", v: function (r) { return credCurrent(r).sites.map(function (x) { return x.site; }).join("; "); } },
      { h: "Discipline (M-IDs)", w: 9, v: function (r) { return r.disc_modal || ""; } },
      // The primary first; a cross-referenced subject follows in words, so the column's filter finds it, and shows as
      // a secondary chip beside the primary.
      { h: "Common SUBJ", w: 5, v: function (r) { var x = listXref(r); return listSubj(r) + (x.length ? " (cross-reference " + x.join(", ") + ")" : ""); },
        cell: function (r, el) {
          var x = listXref(r);
          if (!x.length) return null;   // the list's own text (the primary alone)
          return [listSubj(r) + " "].concat(x.map(function (c) {
            return el("span", { cls: "exh-cchip exh-xref", title: "Cross-referenced common subject " + c, text: "also " + c });
          }));
        } },
      { h: "CIP family (from TOP)", w: 7, v: listCip },
      { h: "Colleges", w: 5, n: true, v: function (r) { return credColleges(r).length; } },
      { h: "MAP titles", w: 5, n: true, v: listRawCount },
      // Students who hold credit for it (Sam, 2026-11-03, on the side-panel mock): the reference's own count, with a
      // suppressed one reading Too few.
      { h: "Students", w: 5, n: true, v: function (r) { return r.students_served != null ? r.students_served : null; },
        cell: function (r) { return [credStudents(r).word]; } },
      { h: "Basis", w: 5, v: listBasis }
    ];
  }
  /* The certs a title holds or is aligned to, by catalog id, and the words the finder matches them by: each cert's test
     code ("T8") and name ("Preventive Maintenance Inspection"), so a bundle answers to any test inside it. */
  function listCertLink(r) { var d = state.cs.certLinks; return (d && d.links[r.ut]) || null; }
  function listCerts(r) { var l = listCertLink(r); return l ? l.certs : []; }
  function listCertWords(r) {
    var l = listCertLink(r), d = state.cs.certLinks;
    if (!l) return "";
    return l.certs.map(function (id) { var c = d.certs[id] || {}; return [c.code, c.name, c.family ? c.family + " " + c.code : "", id].join(" "); })
      .concat(l.unresolved || []).join(" | ");
  }
  function listCertName(id) { var c = (state.cs.certLinks || {}).certs ? state.cs.certLinks.certs[id] : null; return c ? (c.family ? c.family + " " : "") + c.code + " " + c.name : id; }
  function listColIndex(h) {
    var C = listCols();
    for (var i = 0; i < C.length; i++) if (C[i].h === h) return i;
    return 0;
  }
  /* Based on statewide (Sam, 2026-11-01: "count all canonical exhibit titles that include a statewide as based on a
     statewide, whether local or not. It goes with our adopted or adapted approach"). A credential is based on statewide
     when MAP's CCC Collaborative rows place a statewide exhibit under it: fact-sheet/statewide_recs.js, the Fact Sheet's
     list, names 152 such credentials (2026-11-01). The reference's own statewide flag counts the same set since #2667
     (152, S543), and it stands in only when that list did not load. */
  function listStatewideExhibits(r) {
    var S = window.CPL_STATEWIDE_RECS, recs = S && S[r.ut];
    if (!recs) return [];
    var by = {}, out = [];
    recs.forEach(function (x) { if (!x.id) return; if (!by[x.id]) { by[x.id] = { id: x.id, n: 0 }; out.push(by[x.id]); } by[x.id].n++; });
    return out;
  }
  function listBasis(r) {
    var S = window.CPL_STATEWIDE_RECS;
    return (S ? !!S[r.ut] : !!r.statewide) ? "Statewide" : "Local";
  }
  /* A saved fold is a reviewed row (Sam, 2026-11-11, #3110: he approved 35 folds, opened Folds waiting for the apply,
     and every row read Unreviewed). Saving the decision is the review: a row whose saved rename or fold the reference
     already carries (its title is now an old name of another credential, kb/exhibits_related.json's aka) reads Applied;
     a saved rename or fold the apply has not reached reads Saved, waiting for apply. Only then the reference's stamp. */
  var STATUS_SAVED = "Saved, waiting for apply", STATUS_APPLIED = "Applied";
  function listAppliedTo(ut) {
    var d = state.rel.data;
    if (!d) return "";
    if (state.rel._akaFor !== d) {
      var m = {};
      // A retired name can be an old name of two titles (Elementary French went to Elementary French 1 and 2): keep each.
      (state.rel.idx || []).forEach(function (o) {
        (o.aka || []).forEach(function (a) {
          if (!a || a === o.t) return;
          var to = Object.prototype.hasOwnProperty.call(m, a) ? m[a] : (m[a] = []);
          if (to.indexOf(o.t) < 0) to.push(o.t);
        });
      });
      state.rel._akaTo = m; state.rel._akaFor = d;
    }
    var to = Object.prototype.hasOwnProperty.call(state.rel._akaTo, ut) ? state.rel._akaTo[ut] : null;
    return to ? to.join(" and ") : "";
  }
  function listDecision(r) {
    var to = listAppliedTo(r.ut);
    if (to) return { status: STATUS_APPLIED, to: to };
    var o = (state.cs.overlay || {})[r.ut] || {};
    if (o.title && o.title !== r.ut) return { status: STATUS_SAVED, to: o.title, fold: !!(o.merge && o.merge === o.title) };
    return null;
  }
  /* A title's family, read live (kb_curation credential_family) or from the reference build. The family row comes only from
     a person's decision (Sam's 31 saved folds, read as family tags, #3117), so a title that carries one reads as reviewed:
     the conversion deletes the only rows that stamped it, and it must not fall back to Unreviewed. */
  var STATUS_FAMILY = "Family set";
  function listFamily(r) {
    var o = (state.cs.overlay || {})[r.ut] || {}, f = famOf(r.ut);
    return o.family || (f ? f.name : "");
  }
  function listStatus(r) {
    var dec = listDecision(r);
    if (dec) return dec.status;
    if (listFamily(r)) return STATUS_FAMILY;
    var st = listStamp(r);
    if (!st) return "Unreviewed";
    return st.person ? "Person" : "Cohort";
  }
  /* The stamp a row reads: a live person's save, else the reference's stamp, else a live cohort's save. */
  function listStamp(r) {
    var live = ((state.cs.overlay || {})[r.ut] || {}).stamp || null, by = String(r.curated_by || "");
    var ref = r.curated_at || by ? { by: by, at: r.curated_at || "", person: !/@bot$/.test(by) } : null;
    if (live && live.person) return live;
    return ref || live;
  }
  /* The Common SUBJ, read as the Catalog reads it (credential_reference.js subjOf; Sam, 2026-11-11): a stored
     subj_override on _CREDENTIAL_REVIEW::<title> wins; else every articulation's subject token, M-ID and C-ID
     alike, the Catalog's modal one first, then the rest by count. tests/exhibits_list_subject.test.js holds the two
     readers to one answer. */
  function listSubj(r) {
    var o = (state.cs.overlay || {})[r.ut] || {};
    if (o.subj) return o.subj;
    var counts = {}, order = [], best = "", bestN = 0;
    (r.articulations || []).forEach(function (a) {
      var tok = a && a.cid ? String(a.cid).split(/\s+/)[0] : "";
      if (!/^[A-Za-z][A-Za-z-]{1,7}$/.test(tok)) return;
      if (!counts[tok]) order.push(tok);
      counts[tok] = (counts[tok] || 0) + 1;
      if (counts[tok] > bestN) { bestN = counts[tok]; best = tok; }
    });
    if (!best) return "";
    var rest = order.filter(function (t) { return t !== best; });
    rest.sort(function (a, b) { return counts[b] - counts[a] || order.indexOf(a) - order.indexOf(b); });
    return [best].concat(rest).join(", ");
  }
  /* The cross-referenced common subjects (cross_ref_subjects on _CREDENTIAL_REVIEW::<title>): the stored JSON array,
     read under the field's rules: shaped as a subject code, each once, never the primary. An unreadable value reads
     none. */
  function xrefOf(value, primary) {
    var v;
    try { v = JSON.parse(value || "[]"); } catch (e) { return []; }
    if (!Array.isArray(v)) return [];
    var seen = {}, head = String(primary || "").split(",")[0].trim();
    return v.map(function (c) { return String(c || "").trim().toUpperCase(); }).filter(function (c) {
      if (!/^[A-Z]{2,5}$/.test(c) || c === head || seen[c]) return false;
      seen[c] = true;
      return true;
    });
  }
  function listXref(r) { return xrefOf(((state.cs.overlay || {})[r.ut] || {}).xref, listSubj(r)); }
  /* The CIP family: a stored cip_override on _CREDENTIAL_REVIEW::<title> first (sector codes joined by "; ", each
     named from cip_sectors), else the sector kb/exhibits_adoption.json derives from TOP. */
  function listCip(r) {
    var names = (state.cs.adopt && state.cs.adopt.cip_sectors) || {};
    var stored = String(((state.cs.overlay || {})[r.ut] || {}).cip || "").trim();
    if (stored) {
      return stored.split(/\s*;\s*/).filter(Boolean).map(function (c) { return c + (names[c] ? " " + names[c] : ""); }).join("; ");
    }
    var ad = credAdopt(r);
    if (!ad || !ad.s) return "";
    var name = names[ad.s];
    return ad.s + (name ? " " + name : "");
  }
  function listCipStored(r) { return String(((state.cs.overlay || {})[r.ut] || {}).cip || "").trim() !== ""; }
  function listTitle(r) {
    var o = state.cs.overlay[r.ut] || {};
    return o.title ? o.title : credName(r);
  }
  function listCollision(r) {
    var c = listState().collisions;
    if (!c) return null;
    return c.filter(function (x) { return x.old_unified_title === r.ut; })[0] || null;
  }
  /* Where a credential is articulated, for the finder (Sam, 2026-11-01: find a credential by "college, district, SWP
     region or ASCCC region"). The colleges come from the reference; college_lookup.js, which COBI loads, names each
     college's district, SWP region and ASCCC area. Measured 2026-11-01: all 86 college names in the reference match
     its keys exactly. */
  function listWhere(r) {
    if (r._where != null) return r._where;
    var look = window.CCC_COLLEGE_LOOKUP, parts = [];
    credColleges(r).forEach(function (c) {
      var i = (look && look[c]) || {};
      parts.push(c, i.district || "", i.swRegion || "", i.ascccArea ? "ASCCC Area " + i.ascccArea : "");
    });
    var out = parts.filter(Boolean).join(" | ");
    if (look) r._where = out;
    return out;
  }
  /* Check alignment beside Save (Sam, 2026-11-04: "a Check Alignment button in the code box that fires a little audit
     and recommendation"; "We could use that feature on all our commons list views"). For a credential, alignment is its
     unified title and issuer against the reference: the title another credential already carries (two names, one
     credential, or a collision), the close titles beside it, what colleges wrote for it (raw variants), the noise the
     canonicalization rules strip (.claude/skills/exhibit-canonicalization, Rule 1), and the issuer's spellings across
     the reference. It reads what the List holds; the daily run's collision check and the re-analysis stay the record. */
  function auditNorm(t) {
    return String(t == null ? "" : t).toLowerCase().replace(/\bu\.?\s?s\.?\b/g, "us").replace(/united states/g, "us")
      .replace(/&/g, " and ").replace(/[^a-z0-9+#]+/g, " ").replace(/\b(the|of)\b/g, " ").replace(/\s+/g, " ").trim();
  }
  function auditWords(t) { return auditNorm(t).split(" ").filter(function (w) { return w.length > 1; }); }
  function auditClose(a, b) {
    var A = auditWords(a), B = auditWords(b);
    if (!A.length || !B.length) return 0;
    var inB = {}; B.forEach(function (w) { inB[w] = 1; });
    var both = A.filter(function (w) { return inB[w]; }).length;
    return both / (A.length + B.length - both);
  }
  var AUDIT_NOISE = [
    [/credit\s*by\s*exam|\bcbe\b|portfolio(\s+review)?|industry\s+certification|certificate\s+prep|\bprep\b/i, "a CPL mechanism (the CPL type carries it)"],
    [/\bscore\s*\d|\(\s*score|\bversion\s*\d|\bv\d+(\.\d+)?\b|\beffective\s+(fall|spring|summer|winter)|\bprior\s+(fall|spring|summer)/i, "a score or version note"],
    [/\bat\s+[a-z .'-]+\b(college|university)\b/i, "a college's name"],
    [/[.,;:]\s*$/, "trailing punctuation"],
    [/\s{2,}/, "a double space"]
  ];
  function exhibitAudit(r, d) {
    var rows = state.cs.rows || [], typed = String(d.title || "").replace(/\s+/g, " ").trim(), was = listTitle(r);
    var title = typed || was, issuer = String(d.issuer || "").replace(/\s+/g, " ").trim();
    if (!title) return "Type a title to check it.";
    var facts = [], recs = [], key = auditNorm(title);
    var nColl = function (x) { return credColleges(x).length; };
    // The title another credential carries, or nearly.
    var same = rows.filter(function (x) { return x !== r && auditNorm(listTitle(x)) === key; });
    var close = rows.filter(function (x) { return x !== r && same.indexOf(x) < 0; })
      .map(function (x) { return { x: x, s: auditClose(title, listTitle(x)) }; })
      .filter(function (y) { return y.s >= 0.6; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3);
    if (same.length) facts.push("“" + listTitle(same[0]) + "” is already a credential (" + fmt(nColl(same[0])) + (nColl(same[0]) === 1 ? " college" : " colleges") + ")");
    else facts.push("no other credential carries this title");
    if (close.length) facts.push("close titles: " + close.map(function (y) { return "“" + listTitle(y.x) + "” (" + fmt(nColl(y.x)) + (nColl(y.x) === 1 ? " college" : " colleges") + ")"; }).join(", "));
    // What colleges wrote for this credential.
    var raws = (r.raw_variants || []).map(function (v) { return v.r; }).filter(Boolean);
    if (raws.length) {
      var hit = raws.some(function (x) { return auditNorm(x) === key; });
      facts.push(fmt(raws.length) + (raws.length === 1 ? " college-written title combines" : " college-written titles combine") + " here" + (hit ? ", and one reads this way" : "; none reads this way"));
    }
    // The noise the canonicalization rules strip.
    var noise = AUDIT_NOISE.filter(function (n) { return n[0].test(title); }).map(function (n) { return n[1]; });
    if (noise.length) facts.push("the title carries " + noise.join(" and "));
    // The issuer's spellings across the reference.
    var spell = {}, ikey = auditNorm(issuer), twin = null;
    if (issuer) {
      rows.forEach(function (x) {
        var i = (x === r ? issuer : credCurrent(x).issuer) || "";
        if (i && auditNorm(i) === ikey) spell[i] = (spell[i] || 0) + 1;
      });
      var names = Object.keys(spell).sort(function (a, b) { return spell[b] - spell[a]; });
      facts.push("the issuer “" + issuer + "” names " + fmt(spell[issuer] || 1) + (spell[issuer] === 1 || !spell[issuer] ? " credential" : " credentials")
        + (names.length > 1 ? ", and the reference also spells it " + names.filter(function (n) { return n !== issuer; }).map(function (n) { return "“" + n + "” (" + fmt(spell[n]) + ")"; }).join(", ") : ""));
      // A twin spelling is recommended only when more credentials use it than the one typed.
      if (names.length > 1 && names[0] !== issuer && spell[names[0]] > (spell[issuer] || 0)) twin = names[0];
    } else facts.push("no issuer named");
    // One recommendation, the most pressing first.
    if (same.length) recs.push(typed && typed !== was
      ? "this title is “" + listTitle(same[0]) + "”'s. If they are one credential, combine them (Suggested combinations, or Move); if not, add what tells them apart, a level, an exam or a version"
      : "two credentials carry one title: combine them if they are one, or tell them apart");
    else if (twin) recs.push("spell the issuer “" + twin + "”, as " + fmt(spell[twin]) + " credentials do");
    else if (noise.length) recs.push("drop " + noise[0] + " from the title; the canonicalization rules keep the credential's own name");
    else if (close.length && close[0].s >= 0.75) recs.push("check “" + listTitle(close[0].x) + "”: if it is the same credential, combine one into the other");
    else if (!issuer) recs.push("name the issuer, the body that grants the credential");
    else recs.push("the title and issuer read well against the reference");
    return facts.join("; ") + ". Recommendation: " + recs[0] + ".";
  }
  function listCheckAlignment(r, d) {
    d._hint = exhibitAudit(r, d);
    var hn = document.getElementById("exh-l-edit-hint");
    if (hn) { hn.textContent = d._hint; hn.hidden = false; }
  }
  function listSave(r) {
    var L = listState(), d = L.draft, cur = credCurrent(r), cs = state.cs;
    var title = d.title.replace(/\s+/g, " ").trim(), issuer = d.issuer.replace(/\s+/g, " ").trim();
    /* The row's box holds the site names alone, so a site whose name stands keeps the college it trains for (set in
       the side panel's editor); a new name trains for any college. Repeats pair off in order. */
    var pool = cur.sites.slice();
    var sites = parseSites(JSON.stringify(d.sites.split(";").map(function (x) { return x.replace(/\s+/g, " ").trim(); })
      .filter(Boolean).map(function (x) {
        var k = -1;
        pool.some(function (p, i) { if (p.site === x) { k = i; return true; } return false; });
        var col = k > -1 ? pool.splice(k, 1)[0].college : "";
        return col ? { site: x, college: col } : { site: x };
      }))) || [];
    var writes = [];
    if (!title) { L.note = "A title cannot be empty."; render(); return Promise.resolve(); }
    if (title !== listTitle(r)) writes.push([FIELD_CRED_TITLE, title === r.ut ? "" : title]);
    // An Edit back to the title's own name undoes a fold before the apply: it clears the merge confirm beside the
    // rename too, the same way ("" upserted), so no leftover confirm holds the old target in the Review panel
    // (COBIx on #3160). A lone confirm, with no rename beside it, is left to a person.
    var ov0 = state.cs.overlay[r.ut] || {};
    if (title !== listTitle(r) && title === r.ut && ov0.title && ov0.merge) writes.push([FIELD_MERGE_CONFIRM, ""]);
    if (issuer !== (cur.issuer || "")) writes.push([FIELD_CRED_ISSUER, issuer]);
    var curSites = cur.sites.map(function (x) { return x.site; }).join("; ");
    if (sites.map(function (x) { return x.site; }).join("; ") !== curSites) {
      writes.push([FIELD_CRED_SITES, JSON.stringify(sites)]);
      writes.push([FIELD_CRED_TRAINER, joinSites(sites)]);
    }
    if (!writes.length) { L.edit = null; L.draft = null; L.note = "Nothing changed."; render(); return Promise.resolve(); }
    L.busy = true; render();
    return session().then(function (sess) {
      if (!sess) throw new Error("signin");
      return Promise.all(writes.map(function (w) { return saveCredRow(sess, r.ut, w[0], w[1]); }));
    }).then(function (rs) {
      if (!rs.every(function (x) { return x.ok; })) throw new Error("HTTP " + rs.map(function (x) { return x.status; }).join("/"));
      listApply(r, writes);
      L.busy = false; L.edit = null; L.draft = null;
      L.note = "Saved “" + listTitle(r) + "”." + (writes.some(function (w) { return w[0] === FIELD_CRED_TITLE; })
        ? " The new title shows now; the daily run checks it for a collision, and a reviewed apply renames it in the reference." : "");
      render();
    }).catch(function (e) {
      L.busy = false;
      L.note = e && e.message === "signin" ? "Sign in as a reviewer to save."
        : "The save did not reach the reference (" + (e && e.message || "no answer") + "). Nothing changed; try again.";
      render();
    });
  }
  /* What a saved write means on the row, at once: the same fields the daily run reads back from kb_curation. */
  function listApply(r, writes) {
    var L = listState(), o = state.cs.overlay[r.ut] = state.cs.overlay[r.ut] || {};
    var now = new Date().toISOString();
    writes.forEach(function (w) {
      if (w[0] === FIELD_CRED_ISSUER) { o.issuer = w[1]; o.issuerAt = now; }
      else if (w[0] === FIELD_CRED_TRAINER) { o.trainer = w[1]; o.trainerAt = now; }
      else if (w[0] === FIELD_CRED_SITES) { o.sites = w[1]; o.sitesAt = now; }
      else if (w[0] === FIELD_MERGE_CONFIRM) o.merge = w[1];
      else if (w[0] === FIELD_CRED_TITLE) o.title = w[1];
      liveStamp(o, w[0], w[1], state.cs.who, now);
    });
    var one = {}; one[r.ut] = o; resolveFoldIssuers(one);  // a newer row: the person's save wins
    if (L.changed.indexOf(r.ut) === -1) L.changed.push(r.ut);
  }

  /* Find and replace (Sam, 2026-11-01: "use find and replace to fix things on the fly"): the three columns a reviewer
     can edit, drawn by the shared List (commons_list.js); these are the writes each one needs, the same fields Edit saves. */
  var FR_COLS = [["title", "Title"], ["issuer", "Issuer"], ["sites", "Training sites"]];
  /* The writes one row needs to hold a value: the same fields Edit saves. */
  function frWrites(r, col, value, sites) {
    if (col === "title") return [[FIELD_CRED_TITLE, value === r.ut ? "" : value]];
    if (col === "issuer") return [[FIELD_CRED_ISSUER, value]];
    return [[FIELD_CRED_SITES, JSON.stringify(sites)], [FIELD_CRED_TRAINER, joinSites(sites)]];
  }
  /* One request row a press: the credentials changed this visit and the reader's note. The routine reads every
     change since its last re-analysis from kb_curation itself, so a list left empty still asks for a full pass. */
  function listReanalyze() {
    var L = listState(), note = L.comments || (document.getElementById("exh-l-note") || {}).value || "";
    L.busy = true; render();
    return session().then(function (sess) {
      if (!sess) throw new Error("signin");
      var when = new Date().toISOString();
      return fetch(SUPABASE_URL + "/rest/v1/kb_curation", {
        method: "POST", headers: headers(sess, { "Prefer": "return=minimal" }),
        body: JSON.stringify({ course_id: REANALYSIS_PREFIX + when + "-" + Math.random().toString(36).slice(2, 6),
          field: FIELD_REANALYSIS, reviewer_email: sess.email, reviewed_at: when,
          value: JSON.stringify({ changed: L.changed.slice(0, 200), comments: String(note).trim().slice(0, 4000) }) })
      });
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      L.busy = false; L.comments = "";
      L.note = "Queued with your comments. " + ROUTINE_WHEN + " looks at what changed: the code checks (a rename that collides, an issuer spelled two ways, " +
        "a credential with no CPL type) and Jev's two questions (the same credential under two names? an issuer that is really a training site?). " +
        "Its findings show below once it has run, and anything that needs your word is also a card on the standing decision sheet.";
      render();
    }).catch(function (e) {
      L.busy = false;
      L.note = e && e.message === "signin" ? "Sign in as a reviewer to ask for a re-analysis."
        : "The request did not reach the routine (" + (e && e.message || "no answer") + "). Try again.";
      render();
    });
  }
  /* The last re-analysis, under the box that asks for one (the cer-procedures lane's NEXT, S628): the routine writes
     its findings to kb/exhibits_reanalysis/<date>.json and copies the newest to latest.json, which this reads once a
     visit. What waits on the sender's word comes first; the checks' counts and the routine's notes fold below. */
  var REANALYSIS_URL = "kb/exhibits_reanalysis/latest.json";
  var RX_CHECKS = [["rename_collision", "a rename that collides with an existing title"],
    ["issuer_spellings", "an issuer spelled two ways"], ["stem_issuer_differs", "an issuer that differs from its title's siblings"],
    ["no_cpl_type", "no CPL type"], ["shared_mid_same_issuer", "two credentials sharing an M-ID"]];
  function listReanalysisLoad() {
    var L = listState();
    if (L.rxP) return L.rxP;
    L.rxP = fetch(REANALYSIS_URL, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { L.rx = d && d.summary ? d : false; }, function () { L.rx = false; })
      .then(function () { render(); return L.rx ? Promise.all([rxAfterLoad(L.rx), rxJevHuntLoad(L.rx)]) : null; })
      .then(function () { if (L.rx) render(); });
    return L.rxP;
  }
  /* The exhibit-title decisions saved after the request (a keep, a rename): the re-analysis read only what was saved
     before it, so a decision made after reads as not in it, with its Pacific time. A failed read says so. */
  function rxAfterLoad(d) {
    var L = listState(), key = anonKey();
    if (!d.sent_at || !key) return Promise.resolve();
    var url = SUPABASE_URL + "/rest/v1/kb_curation?select=field,reviewed_at&field=in.(" + [FIELD_KEPT, FIELD_SUPERSEDES].join(",") + ")"
      + "&course_id=like." + encodeURIComponent(UNCLASS_PREFIX) + "%25&reviewed_at=gt." + encodeURIComponent(d.sent_at) + "&order=reviewed_at.desc";
    return fetch(url, { headers: { "apikey": key, "Range-Unit": "items", "Range": "0-999" } })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (rows) {
        rows = (rows || []).filter(function (x) { return x && x.reviewed_at; });
        L.rxAfter = { kept: rows.filter(function (x) { return x.field === FIELD_KEPT; }).length,
          renamed: rows.filter(function (x) { return x.field === FIELD_SUPERSEDES; }).length, latest: rows.length ? rows[0].reviewed_at : "" };
      }, function (e) { L.rxAfter = { error: String(e && e.message || e) }; });
  }
  /* Jev's two questions run on a runner after the findings file lands; until their answers are copied in, the hunt row
     that says why (kb/status/collect_hunts.json, area exhibits, a row naming the re-analysis) is the place to follow. */
  var HUNTS_URL = "kb/status/collect_hunts.json";
  function rxJevHuntLoad(d) {
    var L = listState();
    if (!d.jev || d.jev.run) return Promise.resolve();
    return fetch(HUNTS_URL, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (H) {
      L.rxHunt = ((H && H.rows) || []).filter(function (r) {
        return r && r.key && r.area === "exhibits" && /reanalysis|re-analysis/i.test(r.key + " " + (r.source || ""));
      })[0] || null;
    }, function () { L.rxHunt = null; });
  }
  /* Who ran it, in words a reader knows: a session's working name (S821n) is internal, so a run that names one reads
     as the nightly routine, with its day. */
  function rxRunWords(run) {
    var s = String(run || "").trim();
    if (!s) return "the routine";
    if (!/\bS\d+[a-z]?\b/.test(s)) return s;
    var m = /(\d{4})-(\d{2})-(\d{2})\s*$/.exec(s);
    return "the nightly CPL queue routine" + (m ? " on " + ptStamp(m[1] + "-" + m[2] + "-" + m[3] + "T20:00:00Z").replace(/^.* PT on /, "") : "");
  }
  function listReanalysisPanel() {
    var L = listState(), d = L.rx;
    if (d === undefined) { listReanalysisLoad(); return null; }
    if (!d) return null;
    var s = d.summary || {}, asks = d.for_sam || [];
    var counts = RX_CHECKS.filter(function (c) { return s[c[0]]; }).map(function (c) { return fmt(s[c[0]]) + " with " + c[1]; });
    var head = "The last re-analysis (" + (ptStamp(d.sent_at) || "undated") + " request, run by " + rxRunWords(d.run) + ") looked at "
      + fmt(s.credentials || (d.findings || []).length) + (s.credentials === 1 ? " credential" : " credentials") + ". "
      + (asks.length ? asks.length + (asks.length === 1 ? " needs" : " need") + " your word." : "Nothing needs your word.");
    var kids = [el("p", { cls: "exh-l-rxhead", text: head })];
    var A = L.rxAfter;
    if (A && A.error) kids.push(el("p", { cls: "exh-muted exh-small exh-l-rxafter", text: "The title decisions saved since this request could not be read (" + A.error + ")." }));
    else if (A && (A.kept || A.renamed)) kids.push(el("p", { cls: "exh-small exh-l-rxafter", text: "Not in this re-analysis: "
      + [A.kept ? fmt(A.kept) + (A.kept === 1 ? " title kept" : " titles kept") : "", A.renamed ? fmt(A.renamed) + (A.renamed === 1 ? " title renamed" : " titles renamed") : ""].filter(Boolean).join(" and ")
      + " after its request, the latest at " + ptStamp(A.latest) + "." }));
    if (d.jev && !d.jev.run) {
      var jev = ["Jev's two questions: not in this file yet" + (d.jev.reading ? " (" + String(d.jev.reading).replace(/\.$/, "") + ")" : "") + "."];
      if (L.rxHunt) jev.push(" ", el("a", { href: "#commons/bar/sources/" + encodeURIComponent(L.rxHunt.key), cls: "exh-l-rxhunt", "data-hunt": L.rxHunt.key },
        ["The hunt row that says why" + (L.rxHunt.recheck_on ? ", recheck " + L.rxHunt.recheck_on : "")]), ".");
      kids.push(el("p", { cls: "exh-small exh-l-rxjev" }, jev));
    }
    if (asks.length) kids.push(el("ul", { cls: "exh-l-rxlist" }, asks.map(function (a) {
      return el("li", null, [el("strong", { text: a.credential + ": " }), a.ask + (a.held_because ? " Held: " + a.held_because + "." : "")]);
    })));
    if (d.comments_answer) kids.push(el("p", { cls: "exh-muted exh-small", text: "Your comments: " + d.comments_answer }));
    var more = [el("summary", { text: "What the checks found" + (counts.length ? " (" + counts.length + (counts.length === 1 ? " kind)" : " kinds)") : "") })];
    more.push(el("p", { cls: "exh-small", text: counts.length ? "Of the credentials looked at: " + counts.join("; ") + "." : "No check found anything." }));
    if (d.method) more.push(el("p", { cls: "exh-muted exh-small", text: "How: " + d.method + "." }));
    if ((d.notes || []).length) more.push(el("ul", { cls: "exh-l-rxlist exh-small" }, d.notes.map(function (n) { return el("li", { text: n }); })));
    kids.push(el("details", { cls: "exh-l-rxmore" }, more));
    return el("section", { cls: "exh-l-rx", id: "exh-l-rx", "aria-label": "The last re-analysis" }, kids);
  }
  /* A spelling twin's fold (Sam, 2026-11-01: "what do you think about offering suggested titles based on what you
     see?"). Shown until it is accepted, dismissed for the visit, or the credential already carries a rename. `to` is the
     title the suggestion names, which Accept hands the fold's one choke point; `end` is where the fold lands, for the words. */
  function listSuggest(r) {
    var L = listState(), sg = L.aiData && L.aiData.suggest && L.aiData.suggest[r.ut];
    if (!sg || (L.sgDone || {})[r.ut]) return null;
    var o = state.cs.overlay[r.ut] || {};
    if (o.title) return null;
    var end = listChainEnd(sg.to);
    if (end === r.ut) return null;
    return { to: sg.to, end: end, why: end === sg.to ? sg.why : sg.why + "; " + sg.to + " itself now combines into " + end };
  }
  /* Where a title lands once the pending renames run: follow each credential's saved rename until one has none
     (Sam, 2026-11-01: "for the folds already accepted I would want to be sure that we can fold to better titles").
     The path holds every title from the one named to the end; the fold's choke point reads the same path for the title
     it writes and for the type it guards, so the two cannot disagree. */
  function listChainPath(t) {
    var seen = {}, ov = state.cs.overlay || {}, path = [];
    for (var k = 0; k < 12 && t && !seen[t]; k++) {
      seen[t] = true;
      path.push(t);
      var nx = (ov[t] || {}).title;
      if (!nx || nx === t) break;
      t = nx;
    }
    return path;
  }
  function listChainEnd(t) { var p = listChainPath(t); return p.length ? p[p.length - 1] : t; }
  /* A fold accepted and waiting for the reviewed apply: a rename and a merge confirm naming the same target. */
  function listPendingFold(r) {
    var o = state.cs.overlay[r.ut] || {};
    if (!o.title || !o.merge || o.merge !== o.title) return null;
    return { to: o.title, end: listChainEnd(o.title) };
  }
  /* Where a fold of `from` into the picked title lands, and whether that crosses Sam's graded and cert-based groups
     (2026-11-17). The landing title is the end of the picked title's chain of saved renames, read by listChainPath, the
     resolver the write itself uses. Its type is its own; a pending rename names a title the map does not hold yet, so an
     untyped landing title takes the type of the last typed title along the chain, which reaches back to the picked title. */
  function foldLanding(from, pick) {
    var path = listChainPath(pick), end = path[path.length - 1] || pick, land = typeAlong(path), src = canonType(from);
    if (!src) src = typeAlong(listChainPath(from)).type;
    // The guard fails closed (S679, the second reader's third pass): with the types file unread, or a side that has no
    // CPL type along its chain, the fold is held, never passed for want of a type.
    var held = !LEFT.map ? LEFT_HELD
      : !src ? "This combine is held: " + from + " has no CPL type in the types file, nor does any title its saved renames reach. "
        + "It can be combined once the nightly types file carries it."
      : !land.type ? "This combine is held: " + end + (end !== pick ? " (where " + pick + "'s saved renames land)" : "")
        + " has no CPL type in the types file, nor does any title along its saved renames. It can be combined once the nightly types file carries it."
      : "";
    return { pick: pick, end: end, type: land.type, typedAt: land.at, held: held, cross: held ? null : crossesGroups(src, land.type), key: from + " -> " + end };
  }
  /* The type a chain carries: the last typed title along it, which reaches back to its first title. */
  function typeAlong(path) {
    for (var k = path.length - 1; k >= 0; k--) { var t = canonType(path[k]); if (t) return { type: t, at: path[k] }; }
    return { type: null, at: null };
  }
  /* The second press that overrides the guard is armed per surface and per pair, so a block on one surface never arms a
     press on another. */
  function guardKey(surface, key) { return surface + ": " + key; }
  function foldBlockWords(from, f, again) {
    return "Blocked: " + from + " is " + groupWords(f.cross.a) + " and the combination lands on " + f.end
      + (f.end !== f.pick ? " (" + f.pick + " is saved to become " + f.end + ")" : "") + ", which is " + groupWords(f.cross.b)
      + (f.typedAt !== f.end ? ", the type of " + f.typedAt + ", since " + f.end + " has no CPL type of its own" : "")
      + ". A ruling keeps these apart. " + (again || "Accept again") + " to combine them anyway; that override is logged.";
  }
  function foldOverride(from, f) { return "combine across groups: " + f.cross.a + " into " + f.cross.b + ": " + from + " -> " + f.end; }
  /* THE one place a credential's fold is written (S679, the third round on the graded and cert-based guard): the rename
     and the merge confirm naming the end of the picked title's chain. The List's Accept, the leftover row's Combine and
     Re-point all come here, so the guard reads the title the write lands on, never a title a caller passed along.
     A fold across Sam's groups is blocked on the first try; a second try writes it and logs the override beside it.
     It reads the CPL types file first, so the guard never passes for want of it. Resolves { ok, words, to }. */
  function foldWrite(r, pick, o) {
    o = o || {};
    var from = r.ut;
    return leftMapLoad().then(function () {
      var f = foldLanding(from, pick), writes = [[FIELD_CRED_TITLE, f.end], [FIELD_MERGE_CONFIRM, f.end]], gk = guardKey(o.surface || "accept", f.key);
      if (f.end === from) return { ok: false, words: (f.end === pick ? pick + " is " + from + " itself" : pick + " is already saved to become " + from) + "; pick another title." };
      if (f.held) return { ok: false, held: true, words: f.held };
      if (f.cross && !LEFT.guard[gk]) { LEFT.guard[gk] = true; return { ok: false, blocked: true, words: foldBlockWords(from, f, o.again) }; }
      if (f.cross) writes.push([FIELD_TYPE_OVERRIDE, foldOverride(from, f)]);
      return session().then(function (sess) {
        if (!sess) throw new Error("signin");
        return Promise.all(writes.map(function (w) { return saveCredRow(sess, from, w[0], w[1]); }));
      }).then(function (rs) {
        if (!rs.every(function (x) { return x.ok; })) throw new Error("HTTP " + rs.map(function (x) { return x.status; }).join("/"));
        listApply(r, writes);
        return { ok: true, to: f.end, words: "Saved: " + from + " combines " + (o.straight ? "straight " : "") + "into " + f.end
          + (f.end !== pick ? ", where " + pick + "'s saved rename lands" : "") + ". The daily dry-run pairs them, and a reviewed apply merges the records." };
      }).catch(function (e) {
        return { ok: false, words: e && e.message === "signin" ? "Sign in as a reviewer to " + (o.verb || "accept a combination") + "." : "The combination of " + from
          + " did not reach the reference (" + (e && e.message || "no answer") + "); nothing changed." };
      });
    });
  }
  /* The same guard for a save that folds many titles in one request (the related titles' Save and the rename batch):
     foldLanding reads each pair's landing; any pair that crosses Sam's groups holds the whole save on the first try, and
     a second try writes it with one override row per crossing pair. Resolves { words } to hold, or { logs, ends } to
     write, where ends[i] is the title pair i lands on: the caller writes that title, so the title checked is the title
     written. A pair held for want of a type holds the whole save. */
  function foldGate(pairs, again, surface) {
    return leftMapLoad().then(function () {
      var all = pairs.map(function (p) { return { from: p[0], f: foldLanding(p[0], p[1]) }; });
      var self = all.filter(function (x) { return x.f.end === x.from; })[0], held = all.filter(function (x) { return x.f.held; })[0];
      if (self) return { words: self.f.pick + " is already saved to become " + self.from + ", so " + self.from + " cannot combine into it; nothing was saved." };
      if (held) return { words: held.f.held };
      var cross = all.filter(function (x) { return x.f.cross; });
      var fresh = cross.filter(function (x) { return !LEFT.guard[guardKey(surface, x.f.key)]; });
      if (fresh.length) {
        fresh.forEach(function (x) { LEFT.guard[guardKey(surface, x.f.key)] = true; });
        return { words: foldBlockWords(fresh[0].from, fresh[0].f, again) + (fresh.length > 1 ? " " + fmt(fresh.length - 1) + " more "
          + (fresh.length === 2 ? "combination crosses" : "combinations cross") + " the groups the same way." : "") };
      }
      return { logs: cross.map(function (x) { return [x.from, foldOverride(x.from, x.f)]; }), ends: all.map(function (x) { return x.f.end; }) };
    });
  }
  function foldLogRows(email, logs) {
    var at = new Date().toISOString();
    return logs.map(function (l) { return { course_id: CRED_PREFIX + l[0], field: FIELD_TYPE_OVERRIDE, value: l[1], reviewer_email: email, reviewed_at: at }; });
  }
  /* Re-point a waiting fold at the end of its chain, so the dry-run never holds it as stale. */
  function listRepoint(r, pf) {
    listCellNote("Re-pointing the combination of " + r.ut + " to " + pf.end + "…");
    return foldWrite(r, pf.to, { again: "Press Re-point again", verb: "re-point a combination", straight: true, surface: "repoint" }).then(function (res) {
      if (!res.ok) { listCellNote(res.words); return; }
      listState().cellNote = res.words;
      redrawList();
    });
  }
  /* Accept writes the rename and the merge confirm naming the same target, the pair the rename dry-run needs to fold
     one credential's records into the other; a reviewed apply does the merge. The engine's suggestion slot draws the
     line and its two words, keeps what was accepted or dismissed for the visit, and marks the row changed; this hands
     foldWrite the title the suggestion names (the List norms' step 1, onto Exhibits in S545). */
  function listSuggestAccept(r, sg) { return foldWrite(r, sg.to); }
  function listCellSave(r, kind, inp, label) {
    var cur = credCurrent(r), value = inp.value.replace(/\s+/g, " ").trim(), before = inp.getAttribute("data-was"), sites = null;
    if (kind === "title" && !value) { inp.value = before; listCellNote("A title cannot be empty; " + before + " stays."); return Promise.resolve(); }
    if (kind === "sites") {
      var keep = {};
      cur.sites.forEach(function (x) { if (x.college) keep[x.site] = x.college; });
      sites = value.split(";").map(function (x) { return x.replace(/\s+/g, " ").trim(); }).filter(Boolean)
        .map(function (x) { return keep[x] ? { site: x, college: keep[x] } : { site: x }; });
      value = sites.map(function (x) { return x.site; }).join("; ");
    }
    if (value === before) { inp.value = before; return Promise.resolve(); }
    var name = listTitle(r);
    inp.setAttribute("aria-busy", "true");
    listCellNote("Saving the " + label.toLowerCase() + " of " + name + "…");
    return session().then(function (sess) {
      if (!sess) throw new Error("signin");
      var writes = frWrites(r, kind, value, sites);
      return Promise.all(writes.map(function (w) { return saveCredRow(sess, r.ut, w[0], w[1]); })).then(function (rs) {
        if (!rs.every(function (x) { return x.ok; })) throw new Error("HTTP " + rs.map(function (x) { return x.status; }).join("/"));
        listApply(r, writes);
      });
    }).then(function () {
      inp.value = value; inp.setAttribute("data-was", value); inp.removeAttribute("aria-busy");
      listCellNote("Saved the " + label.toLowerCase() + " of " + name + (kind === "title" ? "; the daily run checks the new title for a collision." : "."));
    }).catch(function (e) {
      inp.value = before; inp.removeAttribute("aria-busy");
      listCellNote(e && e.message === "signin" ? "Sign in as a reviewer to save." : "The " + label.toLowerCase() + " of " + name
        + " did not reach the reference (" + (e && e.message || "no answer") + "); it is back as it was.");
    });
  }
  function listFlag(r) { var o = state.cs.overlay[r.ut]; return o && o.flag ? o.flag : ""; }
  /* Your flag: set writes the time, clear writes "". Both are upserts on (course_id, field). */
  function listSetFlag(r, on) {
    var L = listState(), cs = state.cs;
    L.flagBusy[r.ut] = true;
    var when = on ? new Date().toISOString() : "";
    return session().then(function (sess) {
      if (!sess) throw new Error("signin");
      return saveCredRow(sess, r.ut, FIELD_LIST_FLAG, when);
    }).then(function (x) {
      if (!x.ok) throw new Error("HTTP " + x.status);
      (cs.overlay[r.ut] = cs.overlay[r.ut] || {}).flag = when;
      delete L.flagBusy[r.ut];
      L.note = (on ? "Flagged “" : "Cleared the flag on “") + listTitle(r) + "”.";
      render();
    }).catch(function (e) {
      delete L.flagBusy[r.ut];
      L.note = e && e.message === "signin" ? "Sign in as a reviewer to flag a row."
        : "The flag did not save (" + (e && e.message || "no answer") + "). Nothing changed; try again.";
      render();
    });
  }
  /* A cell's drawer, by column name (the shared List draws the frame and the Close word). */
  function listDrawerFill(r, name, h) {
    var L = h.L, box = h.box, line = h.line, list = h.list, listFilterBy = h.filterBy;
    var ad = credAdopt(r) || {};
    if (name === "Title") {
      line("Local titles in MAP, as colleges typed them:");
      list((r.raw_variants || []).map(function (v) {
        var w = spacingWords(v.r);
        return [el("span", { cls: "exh-sp-raw", text: v.r }), (v.c != null ? " (title " + Math.round(v.c * 100) + "%)" : "") + (v.q ? ", " + String(v.q).replace(/_/g, " ") : "")]
          .concat(w ? [". ", el("span", { cls: "exh-sp-flag", "data-spacing": spacingFaults(v.r).join(" "), text: w })] : []);
      }));
      var cl = listCertLink(r);
      if (cl && (cl.certs.length || (cl.unresolved || []).length)) {
        line(cl.relation === "aligned" ? "Aligned to this test: the college issues the course, and ASE issues only the test."
          : cl.certs.length > 1 ? (cl.rule === "any" ? "Holds any one of these certifications:" : "Holds all of these certifications:")
          : "Holds this certification:");
        list(cl.certs.map(function (id) {
          return [listCertName(id) + " (" + id + ") ", word("Show every exhibit with it", function () {
            L.cert = id; L.f = ""; L.open = null; L.limit = LIST_LIMIT; render(); }, { "aria-label": "Show every exhibit with " + listCertName(id) })];
        }));
        if ((cl.unresolved || []).length) line("Also names, not yet in the cert table: " + cl.unresolved.join("; ") + ".");
      }
      var om = listOutcomeHints(r), se = (listState().slo || {}).neighbors, sh = ((se && se[r.ut]) || {}).s || [];
      if (om.length) {
        line("Outcomes match, by the SLOs of distinct articulated courses (a hint, never a decision):");
        list(om.map(function (x) { return listOutcomeLabel(x) + ", similarity " + x.score.toFixed(2); }));
      }
      if (sh.length) {
        line("Alike through a shared course or identical SLO text, which is articulation evidence and never a hint:");
        list(sh.map(function (x) { return x[0] + ", similarity " + Number(x[1]).toFixed(2) + (x[3] === "text" ? ", identical text" : ", a shared course"); }));
      }
      // The title's drawer shows inside the side panel, whose editor sets the issuer and training sites.
    } else if (name === "Status" || name === "Confidence") {
      var dec = listDecision(r);
      if (dec && dec.status === STATUS_APPLIED) line("Applied: the reference now carries this title as an old name of " + dec.to + ".");
      else if (dec) line("Saved: " + (dec.fold ? "the combination into " : "the rename to ") + dec.to
        + " is the review. The apply runs it with no click from you.");
      else if (listStatus(r) === STATUS_FAMILY) line("Family set: " + listFamily(r) + ", from a person's decision. The title stays its own credential, adopted on its own.");
      else line(listStatus(r) === "Unreviewed" ? "No review stamp yet." : "Reviewed " + (stamp(listStamp(r).at) || "") + " by " +
        (listStatus(r) === "Cohort" ? "the cohort " + listStamp(r).by : "a person") + ".");
      var tags = r.audit_tags || {};
      if (Object.keys(tags).length) { line("The audit's tags:"); list(Object.keys(tags).map(function (k) { return k.replace(/_/g, " ") + ": " + tags[k]; })); }
      if (r.conf_title != null) line("Title confidence " + Math.round(r.conf_title * 100) + "%" + (r.conf_issuer != null ? ", issuer " + Math.round(r.conf_issuer * 100) + "%" : "") + ".");
    } else if (name === "CPL types") {
      line("Show every credential of a type:");
      box.appendChild(el("div", { cls: "exh-l-acts" }, (r.cpl_types || []).map(function (t) { return word(t, function () { listFilterBy(listColIndex("CPL types"), t); }); })));
    } else if (name === "Issuer") {
      var iss = credCurrent(r).issuer || "", norm = function (x) { return String(x || "").toLowerCase().replace(/[^a-z0-9]/g, ""); };
      if (!iss) { line("No issuer named."); }
      else {
        var same = state.cs.rows.filter(function (x) { return (credCurrent(x).issuer || "") === iss; });
        var alike = {};
        state.cs.rows.forEach(function (x) { var i2 = credCurrent(x).issuer || ""; if (i2 && i2 !== iss && norm(i2) === norm(iss)) alike[i2] = (alike[i2] || 0) + 1; });
        line(fmt(same.length) + (same.length === 1 ? " credential names " : " credentials name ") + iss + ".");
        box.appendChild(word("Show them all", function () { listFilterBy(listColIndex("Issuer"), iss); }));
        var ak = Object.keys(alike);
        if (ak.length) { line("Spelled another way:", "warn"); list(ak.map(function (k) { return k + " (" + alike[k] + ")"; })); }
      }
    } else if (name === "Training sites") {
      var sites = credCurrent(r).sites;
      if (!sites.length) line("No training site named.");
      else list(sites.map(function (x) { return x.site + (x.college ? ", " + x.college : ""); }));
    } else if (name === "Discipline (M-IDs)" || name === "Common SUBJ") {
      var arts = (r.articulations || []).filter(function (a) { return name !== "Common SUBJ" || a.sys === "M-ID"; });
      if (!arts.length) line("No M-ID or C-ID carries it yet.");
      list(arts.map(function (a) {
        var loc = (a.local || []).map(function (l) { return [l.subj, l.num].filter(Boolean).join(" ") + (l.t ? " " + l.t : "") +
          (l.colleges && l.colleges.length ? " (" + l.colleges.join(", ") + ")" : ""); }).join("; ");
        return (a.sys ? a.sys + " " : "") + a.cid + (a.title ? ", " + a.title : "") + (a.disc ? " · " + a.disc : "") + (loc ? ". Local: " + loc : "");
      }));
      if (name === "Common SUBJ" && listSubj(r)) box.appendChild(word("Show every credential under " + listSubj(r).split(",")[0], function () { listFilterBy(listColIndex("Common SUBJ"), listSubj(r).split(",")[0]); }));
    } else if (name === "CIP family (from TOP)") {
      if (!listCip(r)) line("No CIP family read.");
      else { line(listCipStored(r) ? "Stored" + (((state.cs.overlay || {})[r.ut] || {}).cipSource ? " (" + state.cs.overlay[r.ut].cipSource + ")" : "") + ", so a hint, never a determination." : "Read from TOP, so a hint, never a determination."); box.appendChild(word("Show every credential in " + listCip(r), function () { listFilterBy(listColIndex("CIP family (from TOP)"), listCip(r)); })); }
    } else if (name === "Colleges") {
      var a = ad.a || {}, c = ad.c || {};
      if (Object.keys(a).length) {
        line("Articulated at:");
        list(Object.keys(a).map(function (k) { var v = a[k]; return adoptName(k) + ": " + fmt(v[0]) + " units" +
          ((v[1] || []).length ? ", " + v[1].map(function (x) { return x[0] + (x[1] ? " (" + x[1] + ")" : ""); }).join("; ") : ""); }));
      } else line("No college has articulated it.");
      if (Object.keys(c).length) {
        line("Could adopt, teaching a course mapped to it:");
        list(Object.keys(c).map(function (k) { return adoptName(k) + ": " + (c[k] || []).map(function (x) { return x[0]; }).join(", "); }));
      }
    } else if (name === "MAP titles") {
      var xs = ad.x || [];
      if (!xs.length) line("No MAP exhibit is read for it.");
      list(xs.map(function (x) { return [el("a", { href: mapUrl(x[0]), target: "_blank", rel: "noopener", text: x[0] }), " " + x[1] + (x[2] != null ? ", " + fmt(x[2]) + " units" : "")]; }));
    } else if (name === "Basis") {
      var sw = listStatewideExhibits(r);
      if (!sw.length) line("No statewide exhibit is part of it, so it counts as local.");
      else {
        line("Based on statewide: it includes " + (sw.length === 1 ? "this statewide exhibit" : "these statewide exhibits")
          + ", which colleges adopt or adapt (CCC Collaborative rows in MAP).");
        list(sw.map(function (x) { return [el("a", { href: mapUrl(x.id), target: "_blank", rel: "noopener", text: x.id }), ", " + fmt(x.n)
          + (x.n === 1 ? " credit recommendation" : " credit recommendations")]; }));
      }
    }
  }
  /* The List is drawn by the Catalog Commons' shared engine, commons_list.js (Sam, 2026-11-01: "I want one now for each
     of our Catalog Commons groups"); this spec is what makes it the Exhibits List. The engine loads on the List's first
     open, as commons_progress.js does for the Progress views. */
  var LIST_ENGINE = null;
  function listSpec() {
    return {
      prefix: "exh-l-", frPrefix: "exh-fr-",
      cls: { w: "exh-w", muted: "exh-muted", small: "exh-small", note: "exh-note", search: "exh-search", on: "exh-view-on", vh: "exh-vh", empty: "exh-empty" },
      noun: { many: "credentials", region: "Every credential, A to Z", keyHeader: "Credential key", file: "exhibits-list",
        placeholder: "Title, local title, issuer, training site, college, district, SWP region, ASCCC area, discipline, subject or CPL type", findLabel: "Find in the list" },
      state: listState, rows: listVisible, cols: listCols,
      panel: { label: function (r) { return "Exhibit: " + listTitle(r); }, body: listPanelBody },
      trail: { home: [["CPL Commons", "#commons"]], name: "Exhibits" },
      key: function (r) { return r.ut; }, title: listTitle, render: function () { render(); }, session: session,
      head: function (wrap) {
        var L = listState(), cs = state.cs;
        credDash(wrap);
        wrap.appendChild(viewsNav());
        if (cs.error) { wrap.appendChild(el("p", { cls: "exh-empty", text: "The credentials could not be read (" + cs.error + ")." })); return false; }
        if (!cs.rows) { wrap.appendChild(el("p", { cls: "exh-empty", text: "Reading the credentials…" })); return false; }
        if (L.collisions == null) {
          L.collisions = [];
          fetch(COLLISIONS_URL, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; })
            .then(function (d) { L.collisions = (d && d.collisions) || []; if (state.view === "list") render(); }).catch(function () {});
        }
        if (!L.sloP) listSloLoad().then(function () { if (state.view === "list") render(); });
        if (!CPJ.data && !CPJ.loading && !CPJ.error) listCplAiLoad().then(function () { if (state.view === "list") render(); });
        if (!LEFT.mp && !LEFT.map && !LEFT.mapErr) leftMapLoad().then(function () { if (state.view === "list") render(); });
        if (L.f === "left") {
          if (!LEFT.by && !LEFT.error) listLeftLoad().then(function () { if (state.view === "list") render(); });
          wrap.appendChild(listLeftNote());
        }
        return true;
      },
      filters: LIST_FILTERS,
      filterPass: function (r, L) {
        if (L.f === "unreviewed" && listStatus(r) !== "Unreviewed") return false;
        if (L.f === "low" && !(r.conf_title != null && r.conf_title < 0.6)) return false;
        if (L.f === "flagged" && !r.quality_flag) return false;
        if (L.f === "bare" && (r.articulations || []).length) return false;
        if (L.f === "nosubj" && listSubj(r)) return false;
        if (L.f === "mine" && !listFlag(r)) return false;
        if (L.f === "outcomes" && !listOutcomeHints(r).length) return false;
        if (L.f === "waiting" && !listPendingFold(r)) return false;
        if (L.f === "statewide" && listBasis(r) !== "Statewide") return false;
        if (L.f === "local" && listBasis(r) !== "Local") return false;
        if (L.f === "left" && !listLeft(r).length) return false;
        if (L.f === "cplai" && !listCplAi(r).length) return false;
        if (L.f === "spacing" && !listSpacing(r).length) return false;
        if (L.cert && listCerts(r).indexOf(L.cert) === -1) return false;
        if (L.fam && !(famOf(r.ut) && famOf(r.ut).name === L.fam)) return false;
        return true;
      },
      /* A filter whose data is still unread shows no count, never a 0 (S343): the suggested folds come with the AI
         sort's file, the outcomes matches with theirs, your flags and the waiting folds with today's saves. */
      uncounted: function (id) {
        var L = listState();
        if (id === "suggested") return !L.aiData;
        if (id === "outcomes") return !(L.slo && L.slo.neighbors);
        if (id === "mine" || id === "waiting") return state.cs.overlayOk !== true;
        /* No Common SUBJ counts the stored subjects too (listSubj reads subj_override first), so it waits for them:
           before they arrive the count is the articulations' alone (1,556 for two to three seconds, then 20, S836n). */
        if (id === "nosubj") return state.cs.overlayOk !== true;
        if (id === "left") return !LEFT.by;
        if (id === "cplai") return !CPJ.data;
        return false;
      },
      onFilter: function (id, api) {
        if (id === "outcomes") return listSloLoad();
        if (id === "left") return listLeftLoad();
        if (id === "cplai") return listCplAiLoad();
        return id === "suggested" && !listState().aiData ? api.aiLoad() : null;
      },
      hay: function (r) {
        var cur = credCurrent(r);
        // The local titles and other issuers too, as the retired Credentials view's search found them.
        return [r.ut, listTitle(r), cur.issuer, (r.issuers || []).join(" "), cur.sites.map(function (x) { return x.site; }).join(" "), (r.cpl_types || []).join(" "),
          r.disc_modal, listSubj(r), listXref(r).join(" "), r.top_modal, r.quality_flag].join(" ") + " | " + listWhere(r) + " | " + listCertWords(r)
          + " | " + (r.raw_variants || []).map(function (v) { return v.r; }).join(" | ")
          // A title it carried before a rename or a merge (Sam, 2026-11-11: an old title stays a search alias).
          + " | " + akaOf(r.ut).join(" | ")
          // Its family and the tests it names, as search aliases ("ASE A4" finds every bundle with A4).
          + " | " + (famOf(r.ut) ? famOf(r.ut).name + " | " + famOf(r.ut).aliases.join(" | ") : "")
          + " | " + listCplAi(r).map(function (c) { return "CPL-AI " + c.title; }).join(" | ");
      },
      afterBar: function (wrap) {
        var L = listState(), cs = state.cs;
        if (cs.overlayOk === false) wrap.appendChild(el("p", { cls: "exh-muted exh-small",
          text: "Today's saves could not be read, so the list shows the reference as of " + (stamp(cs.generated) || "the last daily run") + "." }));
        // The comments box (Sam, 2026-11-01: "add in a comments box to the reanalysis routine where I can add my
        // observations or concerns or opportunities to better inform the reanalysis"). Kept across repaints this visit.
        var box = el("textarea", { id: "exh-l-note", cls: "exh-l-in exh-l-ta", rows: "3", maxlength: "4000",
          placeholder: "Observations, concerns or opportunities: what you were fixing, a pattern you noticed, titles that should combine, an issuer that looks wrong" });
        box.value = L.comments || "";
        box.addEventListener("input", function () { L.comments = box.value; });
        wrap.appendChild(el("div", { cls: "exh-l-re" }, [
          el("label", { cls: "exh-l-relabel", "for": "exh-l-note", text: "Your comments for the re-analysis" }),
          box,
          el("div", { cls: "exh-l-acts" }, [word(L.busy ? "Working…" : "Re-analyze my changes", listReanalyze),
            el("span", { cls: "exh-muted exh-small", text: L.changed.length
              ? fmt(L.changed.length) + " changed this visit go with it" : "With no change this visit, it looks over everything you changed since its last pass" })])]));
        var rx = listReanalysisPanel();
        if (rx) wrap.appendChild(rx);
      },
      beforeTable: function (wrap) {
        var L = listState();
        // The waiting folds, told plainly (#3110 step 2): saved, applied without a click, and gone from here once applied.
        // Worded to hold whether a session or a schedule starts the apply.
        if (L.f === "waiting") wrap.appendChild(el("p", { cls: "exh-note", id: "exh-l-waitline",
          text: "These combinations are saved, the apply runs them without a click from you, and each one leaves this list once it is applied." }));
        if (L.f === "outcomes") {
          var sd = L.slo, sc = (sd && sd.counts) || {};
          wrap.appendChild(el("p", { cls: "exh-note", id: "exh-l-sloline", text: sd === false
            ? "The outcomes matches could not be read; the daily run writes them."
            : !sd ? "Reading the outcomes matches…"
            : "Showing credentials whose articulated courses' SLOs match a credential in another group, at a similarity of "
              + (sd._params && sd._params.threshold || 0.5) + " or more through distinct courses. SLOs are on file for "
              + fmt(sc.colleges) + (sc.colleges === 1 ? " college" : " colleges") + " so far, reaching " + fmt(sc.credentials_reached)
              + " credentials. A hint, never a decision: select a row and Move it if the match is right." }));
        }
        if (L.f === "spacing") wrap.appendChild(listSpacingNote());
        if (L.fam) wrap.appendChild(el("p", { cls: "exh-note", id: "exh-l-famline" }, ["Showing the family " + famWords(L.fam)
          + ". Each title stays its own credential, adopted on its own. ", word("Clear", function () { L.fam = null; L.limit = LIST_LIMIT; render(); })]));
        if (L.cert) wrap.appendChild(el("p", { cls: "exh-note", id: "exh-l-certline" }, ["Showing every exhibit that holds or is aligned to "
          + listCertName(L.cert) + ". ", word("Clear", function () { L.cert = null; L.limit = LIST_LIMIT; render(); })]));
      },
      titleSubs: function (r, L, aiOn) {
        var out = [], o = state.cs.overlay[r.ut] || {}, col = listCollision(r);
        var pf = listPendingFold(r);
        if (pf) out.push(el("span", { cls: "exh-l-sub exh-l-sg" }, pf.end === pf.to
          ? ["combines " + r.ut + " into this credential; waits for the reviewed apply"]
          : [pf.to + " now combines into " + pf.end + ", so this combination would stall. ",
            word("Re-point to " + pf.end, function () { listRepoint(r, pf); }, { "aria-label": "Re-point the combination of " + r.ut + " to " + pf.end })]));
        else if (o.title) out.push(el("span", { cls: "exh-l-sub", text: "renamed from " + r.ut + "; pending the apply" }));
        if (r._folded && r._folded.length) out.push(el("span", { cls: "exh-l-sub exh-l-sup", text: "takes in " + r._folded.map(function (x) { return x.ut; }).join(", ")
          + ", which a person's save replaced with this title; the nightly fold retires " + (r._folded.length === 1 ? "it" : "them") }));
        if ((state.cs.supAmbiguous || {})[r.ut]) out.push(el("span", { cls: "exh-l-sub", text: "a person's saves replace this title with "
          + state.cs.supAmbiguous[r.ut].join(" and ") + ", so it stays until a person picks one" }));
        var fm = famOf(r.ut);
        if (fm) out.push(el("span", { cls: "exh-l-sub exh-l-fam" }, ["Family: ", word(famWords(fm.name), function () {
          L.fam = fm.name; L.f = ""; L.open = null; L.limit = LIST_LIMIT; render(); }, { "aria-label": "Show the family " + fm.name })]));
        if (col) out.push(el("span", { cls: "exh-l-sub", text: "collides with " + (col.proposed_new_title || "an existing title") }));
        var om = listOutcomeHints(r);
        if (om.length) out.push(el("span", { cls: "exh-l-sub exh-l-om", text: "Outcomes match: "
          + om.slice(0, SLO_SHOW).map(listOutcomeLabel).join("; ") + (om.length > SLO_SHOW ? "; " + (om.length - SLO_SHOW) + " more" : "") }));
        var cai = listCplAiLine(r);
        if (cai) out.push(cai);
        var sp = listSpacing(r);
        if (sp.length) out.push(el("span", { cls: "exh-l-sub exh-l-spc", "data-spacing-row": String(sp.length), text: spacingWords(sp[0])
          + (sp.length > 1 ? "; " + (sp.length - 1) + (sp.length === 2 ? " more local title" : " more local titles") + " to correct" : "") }));
        return out;
      },
      drawer: listDrawerFill,
      // The engine draws a spelling twin's fold under its title (with the AI sort on, or under Suggested folds), owns the
      // filter ids suggested, changed and selected, and keeps the visit's changed set that Re-analyze sends.
      suggest: { get: function (r) { var sg = listSuggest(r); return sg ? { text: "combine into " + sg.end, why: sg.why, to: sg.to, end: sg.end } : null; },
        verb: "Accept", accept: listSuggestAccept, label: function (r, sg) { return "Combine " + r.ut + " into " + sg.end; } },
      changed: true,
      flag: { get: listFlag, set: listSetFlag },
      edit: {
        fields: [{ id: "exh-l-t", label: "Title", key: "title" }, { id: "exh-l-i", label: "Issuer", key: "issuer" },
          { id: "exh-l-s", label: "Training sites, separated by ;", key: "sites", ph: "Site; Site" }],
        draft: function (r) {
          var cur = credCurrent(r);
          return { title: listTitle(r), issuer: cur.issuer || "", sites: cur.sites.map(function (x) { return x.site; }).join("; ") };
        },
        save: listSave,
        // A keystroke in the title or issuer box clears an earlier check; Check alignment writes a new one.
        onInput: function (r, key, d) { if (key === "title" || key === "issuer") d._hint = ""; },
        extra: function (r, d, word) {
          return [word("Check alignment", function () { listCheckAlignment(r, d); }, { "aria-label": "Check the alignment of the title and issuer typed for " + listTitle(r) })];
        }
      },
      cellSave: listCellSave,
      fr: {
        cols: FR_COLS, defaultCol: "issuer", rowHeader: "Credential", one: "credential", many: "credentials",
        wholeLabel: function (col) { return col === "sites" ? "Whole site name" : "Whole cell"; },
        change: function (r, col, F, api) {
          var cur = credCurrent(r), before, after, sites = null;
          if (col === "title") { before = listTitle(r); after = api.frClean(api.frSwap(before, F)); return { before: before, after: after, refuseEmpty: true }; }
          if (col === "issuer") { before = cur.issuer || ""; after = api.frClean(api.frSwap(before, F)); return { before: before, after: after }; }
          before = cur.sites.map(function (x) { return x.site; }).join("; ");
          sites = [];
          cur.sites.forEach(function (x) {
            var s = api.frClean(api.frSwap(x.site, F));
            if (s) sites.push(x.college ? { site: s, college: x.college } : { site: s });
          });
          after = sites.map(function (x) { return x.site; }).join("; ");
          return { before: before, after: after, sites: sites, prevSites: cur.sites };
        },
        save: function (sess, r, col, value, sites) {
          var writes = frWrites(r, col, value, sites);
          return Promise.all(writes.map(function (w) { return saveCredRow(sess, r.ut, w[0], w[1]); })).then(function (rs) {
            if (rs.every(function (x) { return x.ok; })) { listApply(r, writes); return true; }
            return false;
          });
        },
        savedTail: function (col, n) { return col === "title" && n ? " The daily run checks each new title for a collision; a reviewed apply renames it in the reference." : ""; }
      },
      groups: {
        url: AI_SORT_URL, none: NO_GROUP, item: "title",
        saved: function (r) { return ((state.cs.overlay || {})[r.ut] || {}).group || ""; },
        save: function (keys, value) {
          var cs = state.cs;
          return session().then(function (sess) {
            if (!sess) throw new Error("signin");
            return saveCredRows(sess, FIELD_LIST_GROUP, keys.map(function (u) { return [u, value]; }));
          }).then(function (x) {
            if (!x.ok) throw new Error("HTTP " + x.status);
            keys.forEach(function (u) { (cs.overlay[u] = cs.overlay[u] || {}).group = value; });
          });
        },
        facts: function (members) {
          var colls = {}, sw = 0;
          members.forEach(function (m) { credColleges(m).forEach(function (c) { colls[c] = 1; }); if (listBasis(m) === "Statewide") sw++; });
          var nc = Object.keys(colls).length;
          return fmt(nc) + " college" + (nc === 1 ? "" : "s") + (sw ? ", " + fmt(sw) + " based on statewide" : "");
        },
        extra: { test: listSuggest, words: function (n) { return fmt(n) + " suggested combination" + (n === 1 ? "" : "s"); } },
        sortLine: function (L) {
          return "AI sort: like with like, the groups A to Z. A group gathers titles that share their subject words once level words (Beginning, 1, II, Advanced) "
            + "are set aside, with discipline and issuer weighing in; built " + (stamp(L.aiData._built_at) || L.aiData._reference_generated_at && stamp(L.aiData._reference_generated_at) || "daily")
            + ". " + (L.aiData.counts && L.aiData.counts.suggested_folds ? fmt(L.aiData.counts.suggested_folds) + " spelling twins carry a suggested combination. " : "")
            + "Select rows to move them to another group; Keep this group fixes a group and its name, and a rename to another group's name joins the two. "
            + "What you keep or move holds through every nightly rebuild. Press a header to sort by it instead.";
        }
      }
    };
  }
  function listApi() {
    if (!LIST_ENGINE && window.CPL_COMMONS_LIST) LIST_ENGINE = window.CPL_COMMONS_LIST.create(listSpec());
    return LIST_ENGINE;
  }
  function renderList(wrap) {
    if (listApi()) {
      LIST_ENGINE.render(wrap);
      var f = state.listFocus && document.getElementById(state.listFocus);
      if (f) { state.listFocus = null; f.focus(); }
      return;
    }
    wrap.appendChild(viewsNav());
    if (state.listFailed) { wrap.appendChild(el("p", { cls: "exh-empty", text: "The list could not be loaded; reload the tab to try again." })); return; }
    wrap.appendChild(el("p", { cls: "exh-empty", text: "Reading the list…" }));
    ensureListEngine();
  }
  /* The shared List engine, loaded once: the List draws with it and the Queue counts the List's filters with it. */
  function ensureListEngine() {
    if (window.CPL_COMMONS_LIST || state.listLoading || state.listFailed || !window.CPL_TABS || !window.CPL_TABS.loadScript) return;
    state.listLoading = true;
    window.CPL_TABS.loadScript("commons_list.js", "CPL_COMMONS_LIST", function () {
      state.listLoading = false;
      if (!window.CPL_COMMONS_LIST) state.listFailed = true;
      if (state.view === "list" || state.view === "queue") render();
    });
  }
  function redrawList() { if (listApi()) LIST_ENGINE.redraw(); else render(); }
  /* ── The side panel (Sam, 2026-11-03: "when you click on an exhibit in the list and open the side bar it shows a list
     (like you've designed) of the folded members"; the mock https://claude.ai/artifact/PJKHZ8QwfyfbRW7U6qwBV4, after
     SkyView's course outline). One line of what the credential is, its members (the MAP exhibits folded under it,
     kb/exhibits_adoption.json's x), and the rest folded below: the credit each college awards, the issuer and training
     sites, and who could adopt it. The issuer and training sites are edited here (credEditor: a site for a college or
     any college, the names already in the reference offered as you type); with the credit lines, each college's own
     exhibit and MAP's Request Quick Adopt line, the panel does what the Credentials view did, and that view retired
     (the List norms, The List is the workspace). Each fold
     keeps its place for the visit, so a sort, an added site or a save does not close it. */
  /* The titles in the reference MAP no longer carries (the auditor's stale_kb_entry, never an unclassified title still in
     MAP), by the credential they fold under: the Commons' keep-or-retire count opens this filter (Sam, 2026-11-04: "the
     links on all surfaces should open to the filtered view of the job needed"). Read only when it is chosen. */
  var LEFT = { by: null, error: null, p: null, cards: null, map: null, mapErr: "", dec: {}, decErr: "", moving: null, act: "", guard: {}, note: "" };
  /* Acting on a title that has left MAP (Sam, 2026-11-17: "Need a way to take action on them"; "These are local exhibit
     titles, right? I don't change those, just canonicalized titles they sit under"; COBIx's item 2 on #3464). Three
     link-only decisions, stored as kb_curation rows `_LEFT_MAP::<raw local title>` + left_map_decision, never as an
     unclassified assignment (the fold would remint articulations): keep, moved:<canonical title>, or removed. The local
     title is never edited. kb/exhibit_left_map.json (kb/_build_left_map.py) carries each title's CPL type, whether anything
     still points at it, its live near-twin and whether Sam reviewed it; the decisions are read live, so a decision drops
     the title from this list the same day. */
  var LEFT_PREFIX = "_LEFT_MAP::", FIELD_LEFT = "left_map_decision", FIELD_TYPE_OVERRIDE = "cpl_type_group_override";
  var LEFT_MAP_URL = "kb/exhibit_left_map.json";
  var LEFT_HELD = "The CPL types did not load, so this combine is held. Try again.";
  function listLeftLoad() {
    if (LEFT.p) return LEFT.p;
    var audit = fetch("kb/exhibit_audit/latest.json", { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("kb/exhibit_audit/latest.json answered " + r.status);
      return r.json();
    });
    LEFT.p = Promise.all([audit, leftMapLoad(), leftDecisionsRead()]).then(function (got) {
      var d = got[0];
      LEFT.cards = [];
      ((d && d.title_cards) || []).forEach(function (c) {
        var t = c.tags || [];
        if (t.indexOf("stale_kb_entry") >= 0 && t.indexOf("unclassified_in_map") < 0) LEFT.cards.push({ raw: String(c.raw_title || ""), ut: c.unified_title });
      });
      leftIndex();
    }, function (e) { LEFT.error = String(e && e.message || e); });
    return LEFT.p;
  }
  /* The CPL types and pointers file, read once a visit when the List first draws, so every canonical title's panel can
     carry its type (Sam: "I need to have the Cpl type for each canon and local title nearby"). */
  function leftMapLoad() {
    if (LEFT.mp) return LEFT.mp;
    LEFT.mp = fetch(LEFT_MAP_URL, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error(LEFT_MAP_URL + " answered " + r.status);
      return r.json();
    }).then(function (j) {
      if (!j || !j.canonicals) throw new Error(LEFT_MAP_URL + " carries no CPL types");
      LEFT.map = j; LEFT.mapErr = "";
    }).catch(function (e) {
      // A miss is not cached: the guard holds every fold while the file is unread (foldLanding), and the next save
      // fetches it again. The List's own draw does not retry, so a missing file never loops.
      LEFT.map = null; LEFT.mapErr = String(e && e.message || e); LEFT.mp = null;
    });
    return LEFT.mp;
  }
  /* The decisions saved so far, read live (anon read, Range-paged): a decided title leaves the list on reload the same day. */
  function leftDecisionsRead() {
    var key = anonKey();
    if (!key) return Promise.resolve();
    function page(from, acc) {
      return fetch(SUPABASE_URL + "/rest/v1/kb_curation?select=course_id,value&field=eq." + FIELD_LEFT + "&course_id=like." + encodeURIComponent(LEFT_PREFIX + "*") + "&order=course_id.asc",
        { headers: { "apikey": key, "Range-Unit": "items", "Range": from + "-" + (from + 999) } })
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function (rows) { acc = acc.concat(rows || []); return (rows || []).length < 1000 ? acc : page(from + 1000, acc); });
    }
    return page(0, []).then(function (rows) {
      rows.forEach(function (x) { var id = String(x.course_id || ""); if (id.indexOf(LEFT_PREFIX) === 0 && x.value) LEFT.dec[id.slice(LEFT_PREFIX.length)] = String(x.value); });
      LEFT.decErr = "";
    }, function (e) { LEFT.decErr = String(e && e.message || e); });
  }
  /* The undecided local exhibit titles, by the canonical CER title each sits under. */
  function leftIndex() {
    var by = {};
    (LEFT.cards || []).forEach(function (c) { if (!LEFT.dec[c.raw]) (by[c.ut] = by[c.ut] || []).push(c.raw); });
    LEFT.by = by;
  }
  function leftInfo(raw) { return (LEFT.map && LEFT.map.titles && LEFT.map.titles[raw]) || null; }
  function canonType(ut) { return (LEFT.map && LEFT.map.canonicals && LEFT.map.canonicals[ut]) || null; }
  function leftOpen() { return (LEFT.cards || []).filter(function (c) { return !LEFT.dec[c.raw]; }); }
  /* Sam's two groups (2026-11-17: "Keep Cx and portfolio together since they function the same and result in a letter
     grade"): graded is Credit By Exam and Portfolio Review; cert-based is Industry Certification, Standardized Assessment,
     Military and Other. Mixing inside a group is fine; a move or combine across them is blocked by default. */
  function groupWords(g) {
    if (g === "mixed") return "a mix of graded and cert-based types";
    return g === "graded" ? "graded (Credit By Exam or Portfolio Review)" : "cert-based (Industry Certification, Standardized Assessment, Military or Other)";
  }
  /* The result would hold both groups: null when either side's type is not recorded or both stay in one group. */
  function crossesGroups(a, b) {
    var x = a && a.group, y = b && b.group, has = {};
    if (!x || !y) return null;
    [x, y].forEach(function (g) { if (g === "mixed") { has.graded = 1; has.cert = 1; } else has[g] = 1; });
    return has.graded && has.cert ? { a: x, b: y } : null;
  }
  function leftSave(raws, value, log) {
    return session().then(function (sess) {
      if (!sess) throw new Error("signin");
      var at = new Date().toISOString(), rows = raws.map(function (raw) {
        return { course_id: LEFT_PREFIX + raw, field: FIELD_LEFT, value: typeof value === "function" ? value(raw) : value, reviewer_email: sess.email, reviewed_at: at };
      });
      if (log) rows.push({ course_id: LEFT_PREFIX + raws[0], field: FIELD_TYPE_OVERRIDE, value: log, reviewer_email: sess.email, reviewed_at: at });
      return postRows(sess, rows);
    }).then(function () {
      raws.forEach(function (raw) { LEFT.dec[raw] = typeof value === "function" ? value(raw) : value; });
      leftIndex();
      LEFT.note = "";
      return true;
    }).catch(function (e) {
      LEFT.note = e && e.message === "signin" ? "Sign in as a reviewer to decide a title." : "The decision did not save (" + (e && e.message || "no answer") + "); nothing changed.";
      return false;
    });
  }
  function leftDone(text) { LEFT.note = text; if (state.view === "list") render(); }
  function listLeft(r) { return (LEFT.by && LEFT.by[r.ut]) || []; }
  function listLeftNote() {
    if (LEFT.error) return el("p", { cls: "exh-empty", role: "alert", text: LEFT.error + ", so this filter shows nothing. Reload the tab to try again." });
    if (!LEFT.by) return el("p", { cls: "exh-muted exh-small", role: "status", text: "Reading the auditor's titles for this filter…" });
    var names = Object.keys(LEFT.by), n = names.reduce(function (t, k) { return t + LEFT.by[k].length; }, 0);
    var box = el("div", { cls: "exh-left-sum", "data-left-summary": "" });
    box.appendChild(el("p", { cls: "exh-muted exh-small", "data-left-count": String(n), text: fmt(n) + (n === 1 ? " local exhibit title MAP no longer lists in this exact spelling has" : " local exhibit titles MAP no longer lists in this exact spelling have") +
      " no decision yet. Each stays under its canonical CER title while it waits; " + fmt(names.length) + (names.length === 1 ? " canonical CER title is" : " canonical CER titles are") + " below. " +
      "Open one to keep each local title under its canonical CER title, move its link to another, or remove its link. The local title itself never changes." }));
    if (LEFT.decErr) box.appendChild(el("p", { cls: "exh-empty", role: "alert", text: "The decisions saved today could not be read (" + LEFT.decErr + "), so a title decided today may still show." }));
    if (LEFT.map) {
      var open = leftOpen(), info = function (c) { return leftInfo(c.raw) || {}; };
      var none = open.filter(function (c) { return !info(c).used; }), used = open.filter(function (c) { return info(c).used; });
      var mine = (LEFT.cards || []).filter(function (c) { return info(c).reviewed; });
      var keepAll = none.filter(function (c) { return info(c).twin && !info(c).reviewed; });
      var dropAll = none.filter(function (c) { return !info(c).twin && !info(c).reviewed; });
      var lonely = dropAll.filter(function (c) { return info(c).only_local; });
      box.appendChild(el("p", { cls: "exh-small", "data-left-split": "" }, ["Local exhibit titles nothing else points to: " + fmt(none.length) + ". Still used somewhere: " + fmt(used.length)
        + " (on a course-credit listing or a Common CR worklist row). Already reviewed by you: " + fmt(mine.length) + ", settled, shown without buttons."]));
      var acts = el("p", { cls: "exh-small" });
      if (keepAll.length) acts.appendChild(word("Keep all " + fmt(keepAll.length) + " under their canonical CER title", function () {
        if (!window.confirm("Keep " + fmt(keepAll.length) + (keepAll.length === 1 ? " local exhibit title under the canonical CER title it sits under? It has" : " local exhibit titles under the canonical CER title each sits under? Each has") + " a title still in MAP beside it and nothing else points to it. The links stay, no local exhibit title changes, and they leave this list.")) return;
        leftSave(keepAll.map(function (c) { return c.raw; }), "keep").then(function (ok) { leftDone(ok ? "Kept " + fmt(keepAll.length) + " under their canonical CER title." : LEFT.note); });
      }, { "data-left-bulk": "keep" }));
      if (keepAll.length && dropAll.length) acts.appendChild(document.createTextNode(" "));
      if (dropAll.length) acts.appendChild(word("Remove all " + fmt(dropAll.length) + " links to their canonical CER title", function () {
        if (!window.confirm("Remove the links of " + fmt(dropAll.length) + " local exhibit titles to their canonical CER title? None has a title still in MAP beside it, and nothing points to it. " + fmt(lonely.length)
          + " of them are the only local exhibit title under their canonical CER title, so that canonical CER title will have no local exhibit title under it; the canonical CER title itself stays and is not renamed. Each local exhibit title stays in the record, unchanged, and links again if a college enters it.")) return;
        leftSave(dropAll.map(function (c) { return c.raw; }), "removed").then(function (ok) { leftDone(ok ? "Removed " + fmt(dropAll.length) + " links; no local exhibit title changed." : LEFT.note); });
      }, { "data-left-bulk": "remove", "data-left-lonely": String(lonely.length) }));
      if (acts.childNodes.length) box.appendChild(acts);
    }
    if (LEFT.note) box.appendChild(el("p", { cls: "exh-small", role: "status", text: LEFT.note }));
    return box;
  }
  /* One local exhibit title's row in the panel: its CPL type, its live twin, the three decisions on its link, and Rename and Combine
     on the canonical title it sits under (none for a title Sam reviewed). Rename and Combine are the List's own title Edit
     and the fold its Accept writes (listCellSave, foldWrite), offered here so the job finishes from the row (S679, the lane's NEXT 2). */
  function leftOpenBox(raw, act) {
    if (LEFT.moving === raw && LEFT.act === act) LEFT.moving = null; else { LEFT.moving = raw; LEFT.act = act; }
    if (state.view === "list") render();
  }
  function leftRow(raw, ut, r) {
    var i = leftInfo(raw) || {}, li = el("li", { "data-left-raw": raw.trim() });
    li.appendChild(el("span", { text: raw.trim() }));
    li.appendChild(el("span", { cls: "exh-muted exh-small", text: " (" + (i.type || "CPL type not recorded") + ")" }));
    if (i.twin) li.appendChild(el("span", { cls: "exh-muted exh-small exh-left-twin", text: ". Still in MAP: " + i.twin.title + " (" + i.twin.how + ")" }));
    if (i.used) li.appendChild(el("span", { cls: "exh-muted exh-small", text: ". Still used on a " + (i.where || []).join(" and a ") }));
    if (i.reviewed) { li.appendChild(el("span", { cls: "exh-muted exh-small", text: ". Reviewed by you, settled." })); return li; }
    var row = el("span", { cls: "exh-left-acts" });
    row.appendChild(document.createTextNode(" "));
    row.appendChild(word("Keep under this canonical CER title", function () { leftSave([raw], "keep").then(function (ok) { leftDone(ok ? "Kept: the local exhibit title " + raw.trim() + " stays under the canonical CER title " + ut + "." : LEFT.note); }); }, { "data-left-act": "keep" }));
    var opened = function (act) { return LEFT.moving === raw && LEFT.act === act ? "true" : "false"; };
    if (!i.used) {
      /* Move and Remove only where nothing uses the title (S679, the conductor's call): a move changes
         kb/unified_titles.json alone, and the articulation rows that carry a used title stay grouped under the old
         canonical title in the reference bake, so the title would sit in two places. */
      row.appendChild(document.createTextNode(" "));
      row.appendChild(word("Move its link to another canonical CER title", function () { leftOpenBox(raw, "move"); }, { "data-left-act": "move", "aria-expanded": opened("move") }));
      row.appendChild(document.createTextNode(" "));
      row.appendChild(word("Remove its link to this canonical CER title", function () {
        if (i.only_local && !window.confirm(raw.trim() + " is the only local exhibit title under " + ut + ". Removing its link leaves that canonical CER title with no local exhibit title; the canonical CER title stays and is not renamed, and the local exhibit title itself does not change.")) return;
        leftSave([raw], "removed").then(function (ok) { leftDone(ok ? "Removed the link: the local exhibit title " + raw.trim() + " no longer sits under the canonical CER title " + ut + ". The local exhibit title itself is unchanged." : LEFT.note); });
      }, { "data-left-act": "remove" }));
    }
    if (r) {
      row.appendChild(document.createTextNode(" "));
      row.appendChild(word("Rename the canonical CER title", function () { leftOpenBox(raw, "rename"); },
        { "data-left-act": "rename", "aria-expanded": opened("rename"), "aria-label": "Rename the canonical CER title " + listTitle(r) }));
      row.appendChild(document.createTextNode(" "));
      row.appendChild(word("Combine the canonical CER title with another", function () { leftOpenBox(raw, "combine"); },
        { "data-left-act": "combine", "aria-expanded": opened("combine"), "aria-label": "Combine the canonical CER title " + listTitle(r) + " with another canonical CER title" }));
    }
    li.appendChild(row);
    if (LEFT.moving === raw) {
      if (LEFT.act === "rename" && r) li.appendChild(leftRenameBox(raw, r));
      else if (LEFT.act === "combine" && r) li.appendChild(leftCombineBox(raw, r));
      else if (!i.used) li.appendChild(leftMoveBox(raw, ut, i));
    }
    return li;
  }
  /* A search box over the canonical titles, each with its CPL type, and one word that acts on the title picked. Move and
     Combine both draw it; each brings its own act and its own guard. */
  function leftPicker(raw, ut, o) {
    var id = "exh-left-dl-" + o.kind + "-" + Math.abs(hashStr(raw)), box = el("div", { cls: "exh-left-move", "data-left-box": o.kind });
    var inp = el("input", { type: "search", list: id, "aria-label": o.label, placeholder: "Search canonical CER titles", cls: "exh-left-q" });
    var dl = el("datalist", { id: id });
    var names = Object.keys((LEFT.map && LEFT.map.canonicals) || {});
    names.forEach(function (n) { if (n !== ut) dl.appendChild(el("option", { value: n, label: n + " (" + canonType(n).type + ")" })); });
    var say = el("p", { cls: "exh-small", role: "status" });
    var go = word(o.go, function () {
      var to = String(inp.value || "").trim();
      if (!to || !canonType(to)) { say.textContent = "Pick a canonical CER title from the list."; return; }
      if (to === ut) { say.textContent = "Pick a canonical CER title other than " + ut + "."; return; }
      o.act(to, say);
    }, { "data-left-go": o.kind === "move" ? "" : o.kind });
    inp.addEventListener("input", function () { var t = canonType(String(inp.value || "").trim()); say.textContent = t ? "CPL type: " + t.type + "." : ""; });
    box.appendChild(inp); box.appendChild(dl); box.appendChild(document.createTextNode(" ")); box.appendChild(go); box.appendChild(say);
    return box;
  }
  /* Move: a move across Sam's two groups is blocked on the first try and goes through only on a second, explicit one that
     names both groups, which is logged. */
  function leftMoveBox(raw, ut, info) {
    return leftPicker(raw, ut, { kind: "move", go: "Move here", label: "Canonical CER title to move the link of " + raw.trim() + " under", act: function (to, say) {
      var cross = crossesGroups(info, canonType(to)), k = guardKey("move", raw + " -> " + to), log = null;
      if (cross && !LEFT.guard[k]) {
        LEFT.guard[k] = true;
        say.textContent = "Blocked: " + raw.trim() + " is " + groupWords(cross.a) + " and " + to + " is " + groupWords(cross.b) + ". A ruling keeps these apart. Press Move here again to move it anyway; that override is logged.";
        return;
      }
      if (cross) log = "move across groups: " + cross.a + " into " + cross.b + ": " + raw.trim() + " -> " + to;
      leftSave([raw], "moved:" + to, log).then(function (ok) { LEFT.moving = null; leftDone(ok ? "Moved: " + raw.trim() + " now sits under " + to + " once the reference is rebuilt tonight." : LEFT.note); });
    } });
  }
  /* Combine: the fold's one choke point (foldWrite), the same one the List's Accept uses. It writes the rename and the
     merge confirm naming the end of the picked title's chain of saved renames and carries the graded and cert-based guard:
     blocked on the first try, logged on the second. Every local title under the canonical goes with it; a reviewed apply
     does the merge. */
  function leftCombineBox(raw, r) {
    var ut = r.ut;
    return leftPicker(raw, ut, { kind: "combine", go: "Combine here", label: "Canonical CER title to combine " + listTitle(r) + " with", act: function (to, say) {
      foldWrite(r, to, { again: "Press Combine here again", surface: "combine" }).then(function (res) {
        if (!res.ok) { say.textContent = res.words; return; }
        LEFT.moving = null;
        leftDone(res.words);
      });
    } });
  }
  /* Rename: the List's title Edit (listCellSave), which saves the new name as the canonical title's rename; the daily run
     checks it for a collision and a reviewed apply renames it in the reference. The local title never changes. */
  function leftRenameBox(raw, r) {
    var cur = listTitle(r), box = el("div", { cls: "exh-left-move", "data-left-box": "rename" });
    var inp = el("input", { type: "text", value: cur, "data-was": cur, "aria-label": "New name for the canonical CER title " + cur, cls: "exh-left-q" });
    var say = el("p", { cls: "exh-small", role: "status" });
    var go = word("Save the name", function () {
      var value = String(inp.value || "").replace(/\s+/g, " ").trim();
      if (!value) { say.textContent = "A title cannot be empty; " + cur + " stays."; inp.value = cur; return; }
      if (value === cur) { say.textContent = cur + " is its name already."; return; }
      listCellSave(r, "title", inp, "Title").then(function () {
        if (inp.getAttribute("data-was") !== value) { say.textContent = leftCellNote() || "The name did not save; " + cur + " stays."; return; }
        LEFT.moving = null;
        leftDone("Renamed: " + cur + " is saved as " + value + ". The daily run checks the new name for a collision; a reviewed apply renames it in the reference.");
      });
    }, { "data-left-go": "rename" });
    box.appendChild(inp); box.appendChild(document.createTextNode(" ")); box.appendChild(go); box.appendChild(say);
    return box;
  }
  function leftCellNote() { return String(((listApi() ? LIST_ENGINE.state() : listState()) || {}).cellNote || ""); }
  function hashStr(t) { var h = 0; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return h; }
  function listPanelBody(r, h) {
    var el2 = h.el, ad = credAdopt(r), cur = credCurrent(r), st = credStudents(r), art = credArt(r), could = credCould(r);
    var cip = listCip(r), n = r.raw_count || 0;
    // The engine's shared parts (commons_list.js h.title, h.meta, h.heading, h.table, h.fold), so every List's panel reads alike.
    var ctype = canonType(r.ut);
    var out = [h.title(listTitle(r)), h.meta([ctype ? "CPL type: " + ctype.type : "", cur.issuer || "No issuer named", cip ? "CIP " + cip : "", n + " MAP title" + (n === 1 ? "" : "s"),
      art.length + " college" + (art.length === 1 ? "" : "s") + " articulate" + (art.length === 1 ? "s" : ""),
      could.length ? could.length + " could adopt" : "", "Students: " + st.word])];
    // Its family (#3117), beside the issuer the fold may have set (#3116): the family names the set, the fold line the issuer.
    var famName = listFamily(r);
    if (famName) out.push(el2("p", { cls: "exh-muted exh-small exh-pn-fam", text: "Family: " + famName
      + ". This title stays its own credential, adopted on its own." }));
    var gone = listLeft(r);
    if (gone.length) {
      out.push(h.heading(gone.length === 1 ? "A local exhibit title MAP no longer lists in this exact spelling" : "Local exhibit titles MAP no longer lists in this exact spelling"));
      out.push(el2("p", { cls: "exh-muted exh-small", text: (gone.length === 1 ? "This local exhibit title stays" : "These local exhibit titles stay") +
        " under this canonical CER title, with no decision yet. Nothing breaks while " + (gone.length === 1 ? "it waits" : "they wait") +
        ". For each, keep it under this canonical CER title, move its link to another, or remove its link. The local title itself never changes." }));
      out.push(el2("ul", { cls: "exh-pn-left" }, gone.map(function (t) { return leftRow(t, r.ut, r); })));
      if (LEFT.note) out.push(el2("p", { cls: "exh-small", role: "status", text: LEFT.note }));
    }
    var cai = listCplAi(r);
    if (cai.length) {
      out.push(h.heading("CPL-AI recommendations"));
      out.push(el2("ul", { cls: "exh-pn-ul" }, cai.map(function (c) {
        return el2("li", null, [word(c.title, function () { openCplAi(c.code); }, { "aria-label": "Open " + c.title + " in the CPL-AI recommendations" }),
          (c.kind === "related" ? " (a related certification)" : "") + ": " + fmt(c.pairs) + " pairs, " + fmt(c.strong) + " with Strong evidence; "
          + fmt(c.strong_colleges) + (c.strong_colleges === 1 ? " college holds" : " colleges hold") + " a Strong evidence course."]);
      })));
    }
    var spl = listSpacing(r);
    if (spl.length) {
      out.push(h.heading(spl.length === 1 ? "A local title with spacing to correct in MAP" : "Local titles with spacing to correct in MAP"));
      out.push(el2("p", { cls: "exh-muted exh-small", text: "The college corrects the spelling in MAP; COBI never edits a local title, and the next data pull brings the corrected one here." }));
      out.push(el2("ul", { cls: "exh-pn-ul exh-pn-sp" }, spl.map(function (t) {
        return el2("li", null, spacingItem(t).concat([" Once corrected it reads “" + spacingNormalize(t) + "”."]));
      })));
    }
    var members = ad && Array.isArray(ad.x) ? ad.x.map(function (x) { return { id: x[0], title: x[1], units: x[2] }; }) : [];
    out.push(h.heading("Members"));
    if (!members.length) {
      out.push(el2("p", { cls: "exh-muted exh-small", text: state.cs.adopt ? "MAP records no exhibit under this name."
        : state.cs.adoptErr ? "The exhibits under this name could not be read." : "Reading the exhibits…" }));
    } else {
      // Each exhibit's number links to it in MAP; the table opens A to Z by local title.
      out.push(h.table({ id: "members", label: "Members of " + listTitle(r), sort: { col: 1, dir: 1 },
        note: "The MAP exhibits combined under this name, as colleges entered them. Press a header to sort; an exhibit's number opens it in MAP.",
        cols: [["id", "Exhibit"], ["title", "Local title"], ["units", "Units", true]],
        rows: members,
        cell: function (m, k) {
          if (k !== "id") return m[k];
          return el2("a", { href: mapUrl(m.id), target: "_blank", rel: "noopener", cls: "exh-pn-id", text: m.id, "aria-label": m.id + " in MAP (opens a new tab)" });
        } }));
      // Side by side: each exhibit's local title, canonical title, official source and CPL type, read-only.
      var sbsRows = members.slice().sort(function (a, b) { return String(a.title).localeCompare(String(b.title)); });
      var sbs = h.fold("sbs", "Side by side: each exhibit's local title, canonical title, official source and CPL type",
        exhSbsBody(sbsRows, "The MAP exhibits under " + listTitle(r) + ", side by side"));
      sbs.classList.add("exh-sbs");
      sbs.addEventListener("toggle", function () { if (sbs.open) exhSbsLoad(redrawList); });
      if (sbs.open) exhSbsLoad(redrawList);
      out.push(sbs);
    }
    // The issuer and training sites, edited in place.
    out.push(h.fold("edit", "Who issues it, and where it is trained: " + (cur.issuer || "no issuer named") + "; "
      + (cur.sites.length ? cur.sites.length + " training site" + (cur.sites.length === 1 ? "" : "s") : "no training site named"),
      credEditor(r, credUi(r.ut))));
    // The rest, folded: its credit, what each college awards (and the exhibit it built), and who could adopt it.
    var more = [];
    var awards = adoptMap(ad && ad.a), names = art.slice().sort(function (a, b) {
      return ((awards[b] || [])[0] || 0) - ((awards[a] || [])[0] || 0) || a.localeCompare(b); });
    more.push(el2("h3", { cls: "exh-pn-q", text: "What credit it carries" }));
    var facts = [[r.ccc_rec ? "Statewide recommendation" : "Credit recommendation", r.ccc_rec || r.gen_rec || "None in MAP"],
      ["CPL type", (r.cpl_types || []).join(", ")], ["Discipline", r.disc_modal || ""]];
    var ids = (r.articulations || []).map(function (a) { return (a.sys ? a.sys + " " : "") + a.cid + (a.title ? ", " + a.title : ""); });
    if (ids.length) facts.push(["Courses", ids.slice(0, 3).join("; ") + (ids.length > 3 ? "; and " + (ids.length - 3) + " more" : "")]);
    facts.forEach(function (f) { if (f[1]) more.push(el2("p", { cls: "exh-small" }, [el2("span", { cls: "exh-muted", text: f[0] + ": " }), f[1]])); });
    if (ad && ad.p != null) more.push(el2("p", { cls: "exh-small", text: "The median articulating college awards " + h.fmt(ad.p) + " units." }));
    more.push(names.length ? el2("ul", { cls: "exh-pn-ul" }, names.map(function (nm) {
      var a = awards[nm], lines = a ? (a[1] || []).map(function (x) { return x[0] + (x[1] ? ", " + x[1] : ""); }).join("; ") : "";
      var li = el2("li", null, [el2("b", { text: nm }), a ? ", " + h.fmt(a[0]) + " units" + (lines ? ": " + lines : "")
        : ", articulates it; MAP lists no credit recommendation line for it"]);
      // The exhibit it built, which another college may Request Quick Adopt from.
      var own = builtBy(r, nm);
      if (own.length) {
        li.appendChild(document.createTextNode(". Its exhibit in MAP: "));
        own.slice(0, 3).forEach(function (id, k) {
          if (k) li.appendChild(document.createTextNode(", "));
          li.appendChild(el2("a", { href: mapUrl(id), target: "_blank", rel: "noopener", text: id, "aria-label": nm + "'s exhibit " + id + " in MAP" }));
        });
      }
      return li;
    })) : el2("p", { cls: "exh-muted exh-small", text: "No college articulates it yet." }));
    if (could.length || state.cs.adoptErr) more.push(el2("h3", { cls: "exh-pn-q", text: "Who could adopt it" }));
    if (could.length) {
      var cmap = adoptMap(ad && ad.c);
      more.push(el2("ul", { cls: "exh-pn-ul" }, could.map(function (nm) {
        var cs = (cmap[nm] || []).map(function (x) { return x[0] + (x[2] != null ? " (" + h.fmt(x[2]) + " units)" : ""); }).join(", ");
        return el2("li", null, [el2("b", { text: nm }), cs ? " already teaches " + cs + "." : ""]);
      })));
    }
    if (state.cs.adoptErr) more.push(el2("p", { cls: "exh-small exh-muted", text: "Who could adopt it could not be read." }));
    // MAP's own line for the credential: its exhibits and the way to Request Quick Adopt (map_links.js).
    var ML = window.CPL_MAP_LINKS;
    if (ML && typeof ML.node === "function") more.push(el2("p", { cls: "exh-small" }, [ML.node(r.ut)]));
    out.push(h.fold("more", "More about this exhibit: its credit and who could adopt it", more));
    return out;
  }
  function listRows() { return listApi() ? LIST_ENGINE.rows() : []; }
  function listCsv(rows) { return listApi() ? LIST_ENGINE.csv(rows) : ""; }
  function listCellNote(text) {
    if (listApi()) { LIST_ENGINE.cellNote(text); return; }
    listState().cellNote = text;
  }

  /* The renamed titles and the rename batch are on the Commons Exhibits list; the word keeps its count here. */
  function renamedWord() {
    var n = state.data && state.data.review_list ? state.data.review_list.length : null;
    var kids = ["Renamed titles ", el("span", { cls: "exh-n", text: n == null ? "" : fmt(n) })];
    return el("a", { cls: "exh-w", href: MOVED.renamed }, kids);
  }
  function viewsNav() {
    function v(id, label, n) {
      var kids = [label + " ", el("span", { cls: "exh-n", text: n == null ? "" : fmt(n) })];
      if (state.view === id) return el("span", { cls: "exh-view-on", "aria-current": "page" }, kids);
      var b = el("button", { type: "button", cls: "exh-w" }, kids);
      b.addEventListener("click", function () {
        state.view = id; state.note = "";
        render();
        if (id === "list" || id === "progress" || id === "queue") loadCredentials().then(render);
        if (id === "requests") loadRequests().then(render);
        if (id === "cpl-ai") loadCplAi();
      });
      return b;
    }
    return el("nav", { cls: "exh-views", "aria-label": "Views" }, [
      v("queue", "Queue", null),
      v("progress", "Progress", null),
      v("list", "List", state.cs.rows ? listVisible().length : null),
      renamedWord(),
      v("rules", "Rules", state.rq.rows ? requestsWaitingOnYou() : null),
      v("requests", "Requests", state.pq.rows ? requestsOpen() + submissionsOpen() : null),
      v("cpl-ai", "CPL-AI recommendations", cplAiCount()),
      el("a", { href: "#exhibit-adoption", text: "The college matrix, in Exhibit Adoption" })]);
  }

  /* ── Progress: the reference opened, in the CPL Commons mock's shape ──
     Sam locked the CPL Commons mock on 2026-11-02 (S552), the Exhibits artboard with it: a progress line, Needs attention
     with an action each, and the three questions with every count over one denominator. The page is drawn by the
     Commons' shared renderer, commons_page.js, so the CR Reference, Subjects and CPL Pathways take the same page next.
     It reads what the tiles read: the Commons' row and run log (loadCommons) and the reference's credentials
     (credCounts), plus the tab's own queues, so the Commons card, the tiles and this page cannot disagree. The headline
     is the Commons row's pair, a title with a review stamp (Sam's keep, Sheets 107 and 108). The tab still opens on
     Review; the Common Exhibits card opens #exhibits/progress. */
  function progressSpec() {
    var cm = state.cm || {}, row = cm.row || null, Q = cm.Q || null, f = row && row.facts || {};
    var pair = row && Array.isArray(row.pair) ? row.pair[0] : null;
    var reading = !cm.done;
    var to = function (href) {
      var t = cmTarget(href);
      if (t && t.route) return function () { cmGo(t.route, t.filter); };
      return null;
    };
    var hrefOf = function (href) { var t = cmTarget(href); return t && !t.route ? t.href : null; };
    var calls = Q && Array.isArray(Q.calls) ? Q.calls : [];
    var open = calls.filter(function (c) { return !(c.answer && c.answer.words); });
    var recently = Q && Array.isArray(Q.changes) && Q.changes[0] && Q.changes[0].text
      ? "Recently: " + String(Q.changes[0].text).trim().replace(/^([^.]*\.)(?=\s|$)[\s\S]*$/, "$1") : "";
    var split = f.person != null && f.cohort != null
      ? fmt(f.person) + " by a person, " + fmt(f.cohort) + " by a procedure in force or a session cohort." : "";
    var callWords = !Q ? "" : open.length
      ? (open.length === 1 ? "One decision waits on a ruling." : fmt(open.length) + " decisions wait on a ruling.")
      : "No decisions wait on a ruling.";

    var items = [];
    if (state.data) {
      var held = heldTitles().length;
      items.push({ n: held, words: held === 1 ? "title the nightly run held for a curator." : "titles the nightly run held for a curator.",
        action: { words: "Review them", go: function () { cmGo("held"); } } });
      var conf = stepCount(CONFLICT);
      items.push({ n: conf, words: conf === 1 ? "saved title disagrees with one a person approved." : "saved titles disagree with one a person approved.",
        action: { words: "Decide them", go: function () { cmGo("conflict"); } } });
    } else if (state.error) items.push({ n: null, words: "held titles: the review file could not be read" });
    if (state.sw.data) {
      var sw = sweepShown("").length;
      items.push({ n: sw, words: sw === 1 ? "title in the reference to take another look at, to combine or correct."
        : "titles in the reference to take another look at, to combine or correct.",
        action: { words: "Take another look", go: function () { cmGo("another-look"); } } });
    }
    (row && row.issues || []).forEach(function (i) {
      if (i.n == null) return;
      /* The held and conflict queues are counted live above once the review file is read; the row's copies are
         the nightly run's, the same titles, so listing both would count them twice (S561). */
      if (state.data && /\/(held|conflict)$/.test(i.open || "")) return;
      var go = to(i.open), href = hrefOf(i.open);
      /* The owner reads as who settles it: "a curator (retire or keep)" says "for a curator to retire or keep". */
      var own = /^(.+?) \((.+)\)$/.exec(i.owner || "");
      items.push({ n: i.n, words: i.words + (own ? ", for " + own[1].replace(/^CPL curator$/, "the CPL curator") + " to " + own[2] + "." : i.owner ? ", for " + i.owner + "." : "."),
        action: { words: "Review the " + fmt(i.n), go: go, href: go ? null : href } });
    });
    if (state.rq.rows) {
      var rq = requestsWaitingOnYou();
      items.push({ n: rq, words: rq === 1 ? "rule built and switched off, waiting for you to turn it on." : "rules built and switched off, waiting for you to turn them on.",
        action: { words: "Open the rules", go: function () { cmGo("rules"); } } });
    }
    if (state.pq.rows) {
      var pq = requestsOpen();
      items.push({ n: pq, words: (pq === 1 ? "public request" : "public requests") + " to prioritize a credential's review, for the Initiative to route to a college or the statewide list; the count is the signal and no reply is owed (ruling, Sheet 162).",
        action: { words: "Read them", go: function () { cmGo("requests"); } } });
    } else if (state.pq.error && state.pq.error !== "no session") items.push({ n: null, words: "public requests to prioritize a credential: could not be read (" + state.pq.error + ")" });
    if (state.cs.rows && submissionsOpen()) {
      var cs = submissionsOpen();
      items.push({ n: cs, words: (cs === 1 ? "credential the public added, waiting" : "credentials the public added, waiting") + " for a reviewer to verify, merge or decline; nothing shows in the Catalog until verified (ruling, 2026-11-06).",
        action: { words: "Decide them", go: function () { cmGo("requests"); } } });
    }
    open.forEach(function (c) {
      items.push({ n: 1, words: "decision waiting on a ruling: " + (c.title || "an open call") + ".",
        action: c.link && /^https:\/\//.test(c.link) ? { words: "Open the decision sheet", href: c.link } : null });
    });

    var procs = row && (row.procedures || []).filter(function (p) { return p.n != null; })[0];
    var sheet = calls.filter(function (c) { return c.link && /^https:\/\//.test(c.link); }).slice(-1)[0];
    /* The views row above already names Review, List and Rules; these are the two it does not. */
    var links = [
      { words: "How it is kept" + (procs ? ": " + fmt(procs.n) + " procedures" : ""), go: function () { cmGo("list"); } },
      sheet ? { words: "Decision record", href: sheet.link } : null
    ].filter(Boolean);

    var cc = credCounts();
    var cred = function (label) { return { label: label, n: null, go: function () { cmGo("list"); } }; };
    var row3 = function (label, n) { var r = cred(label); r.n = n; return r; };
    var groups = [
      { q: "What is it called?", rows: [row3("Issuer named", cc.iss), row3("Training site named", cc.site), row3("Field of study (CIP) assigned", cc.field)] },
      { q: "What credit does it carry?", rows: [row3("Credit recommendation in MAP", cc.recs), row3("Statewide recommendation", cc.statewide)] },
      { q: "Who could adopt it?", rows: [row3("An exhibit to adopt from", cc.adoptable), row3("Articulated by two or more colleges", cc.shared),
        row3("A college could adopt it now", cc.could)] }
    ];
    var ptRead = cm.at ? "Figures read " + cmStamp(cm.at) + "." : "";
    return {
      label: "Common Exhibit Reference", prefix: "exh-pg-", reading: reading || !!state.cs.loading,
      status: open.length ? "Needs you" : "In progress",
      lede: "The Common Exhibit Reference: every credential colleges grant credit for, under one name and issuer.",
      read: ptRead, links: links,
      progress: { n: pair ? pair.n : null, of: pair ? pair.of : null, short: "stamped",
        // Confirmed by a person, beside the stamp (Sheet 160; Sam, S565): a person's stamp is complete here, so no clause.
        confirmed: { n: row && row.facts ? row.facts.confirmed : null },
        words: "college-entered titles carry a review stamp",
        recently: [recently, split].filter(Boolean).join(" "), calls: callWords,
        error: cm.done ? (cm.error || (pair ? null : "the Commons row names no pair")) : null },
      attention: { items: items, next: Q && Q.next_step && Q.next_step.title
        ? Q.next_step.title + (Q.next_step.text ? ". " + Q.next_step.text : "") : "",
        empty: "Nothing in the reference waits on a person." },
      groups: groups, of: cc.n, ofWords: "credentials in the reference",
      foot: "The reference is staging: not yet faculty-published. Needs attention reads this tab's queues live: a title leaves them the moment a person decides it. The CPL Commons card counts the nightly procedures run and lists only the reference's known issues, so its list is shorter and between runs its counts can run behind this page."
    };
  }
  function renderProgress(wrap) {
    wrap.appendChild(viewsNav());
    if (!state.cm || !state.cm.done) loadCommons().then(function () { if (state.view === "progress") render(); });
    if (!state.pq.rows && !state.pq.loading && !state.pq.error) loadRequests().then(function () { if (state.view === "progress") render(); });
    if (!window.CPL_COMMONS_PAGE) {
      if (state.pageFailed) { wrap.appendChild(el("p", { cls: "exh-empty", text: "The Progress view could not be loaded; reload the tab to try again." })); return; }
      wrap.appendChild(el("p", { cls: "exh-empty", text: "Reading the figures…" }));
      if (state.pageLoading || !window.CPL_TABS || !window.CPL_TABS.loadScript) return;
      state.pageLoading = true;
      window.CPL_TABS.loadScript("commons_page.js", "CPL_COMMONS_PAGE", function () {
        state.pageLoading = false;
        if (!window.CPL_COMMONS_PAGE) state.pageFailed = true;
        if (state.view === "progress") render();
      });
      return;
    }
    wrap.appendChild(window.CPL_COMMONS_PAGE.render(progressSpec()));
  }

  /* ── Rules: what each rule sent to the routine would do, and the word that turns it on ── */
  var RQ_WORDS = {
    "waiting": ROUTINE_WHEN + " builds it switched off and writes its dry run here.",
    "could-not": "The routine could not build it.",
    "built": "Built and switched off. Nothing changes until you turn it on.",
    "turning-on": "Turned on. The routine's next run switches it on, and the night's procedures run saves what it settles under its own cohort, so its saves undo together.",
    "on": "On. The nightly procedures run applies it; its saves undo together.",
    "discarding": "Discarded. The routine's next run takes it out.",
    "discarded": "Discarded."
  };
  function dryRunLines(b) {
    var lines = [];
    if (!b || !b.queue) return lines;
    var q = b.queue;
    lines.push("On the queue of " + fmt(q.waiting) + " waiting " + (q.waiting === 1 ? "title" : "titles") + ", it settles "
      + fmt(q.settled) + " and holds " + fmt(q.held) + " for you.");
    if (b.reference) lines.push("In the reference, it reads " + fmt(b.reference.read) + " titles, and " + fmt(b.reference.differ)
      + (b.reference.differ === 1 ? " reads" : " read") + " differently from their canonical title.");
    if (b.reasks != null) lines.push("The classifier asks again about " + fmt(b.reasks) + " titles it was unsure of.");
    return lines;
  }
  function requestCard(r) {
    var ask = r.ask || {};
    var c = el("article", { cls: "exh-card exh-rq", "aria-label": "Rule sent " + stamp(r.at) });
    c.appendChild(el("p", { cls: "exh-rq-words", text: ask.words || "(no words)" }));
    if (ask.raw) c.appendChild(el("p", { cls: "exh-small exh-muted", text: "Example: “" + ask.raw + "” should read “" + (ask.title || "") + "”"
      + (ask.issuer ? ", issued by " + ask.issuer : "") + "." }));
    c.appendChild(el("p", { cls: "exh-small exh-muted", text: "Sent " + stamp(r.at) + (r.by ? " by " + r.by : "") }));
    var b = r.built || {};
    var name = (r.proc && r.proc.name) || b.name;
    if (name) c.appendChild(el("p", { cls: "exh-small" }, [el("b", { text: "The procedure: " }), name
      + (b.procedure || (r.proc && r.proc.id) ? " (" + (b.procedure || r.proc.id) + ")" : "")]));
    var st = el("p", { cls: "exh-rq-state" }, [el("b", { text: { "waiting": "Waiting", "could-not": "Could not build",
      "built": "Ready for you", "turning-on": "Turning on", "on": "On", "discarding": "Discarding", "discarded": "Discarded" }[r.state] + ". " }),
      RQ_WORDS[r.state] + (r.state === "could-not" && b.could_not ? " " + b.could_not : "")]);
    c.appendChild(st);
    var lines = dryRunLines(b);
    if (lines.length && r.state !== "discarded") {
      var dry = el("div", { cls: "exh-rq-dry" }, [el("p", { cls: "exh-small exh-muted", text: "Its dry run" + (b.at ? ", " + stamp(b.at) : "") + ":" })]);
      lines.forEach(function (t) { dry.appendChild(el("p", { text: t })); });
      var ex = (b.queue && b.queue.examples || []).map(function (e) { return e[0] + " → " + e[1]; })
        .concat((b.reference && b.reference.examples || []).map(function (e) { return e[0] + ": " + e[1] + " → " + e[2]; })).slice(0, 8);
      if (ex.length) {
        var ul = el("ul", { cls: "exh-rq-ex", "aria-label": "Examples from the dry run" });
        ex.forEach(function (t) { ul.appendChild(el("li", { text: t })); });
        dry.appendChild(ul);
      }
      c.appendChild(dry);
    }
    if (b.pr) c.appendChild(el("p", { cls: "exh-small" }, [el("a", { href: PR_BASE + encodeURIComponent(b.pr), target: "_blank", rel: "noopener", text: "The pull request that built it" })]));
    if (r.sw && r.swBy && (r.state === "turning-on" || r.state === "discarding" || r.state === "discarded"))
      c.appendChild(el("p", { cls: "exh-small exh-muted", text: (r.sw === "on" ? "Turned on " : "Discarded ") + stamp(r.swAt) + " by " + r.swBy }));
    var acts = [];
    function act(label, value) {
      var busy = state.rq.busy === r.id;
      return word(busy ? "Saving…" : label, function () {
        if (state.rq.busy) return;
        state.rq.busy = r.id; state.rq.note = ""; render();
        switchRequest(r.id, value).then(function () {
          state.rq.busy = "";
          state.rq.note = value === "on" ? "Turned on. The routine switches it on at its next run." : "Discarded. The routine takes it out at its next run.";
          return loadRules();
        }).then(render).catch(function (e) {
          state.rq.busy = "";
          state.rq.note = String(e && e.message) === "signin" ? "Sign in as a reviewer to turn a rule on or discard it." : "It did not save (" + (e && e.message || e) + ").";
          render();
        });
      }, state.rq.busy ? { disabled: "disabled" } : null);
    }
    if (r.state === "built") acts.push(act("Turn on", "on"), act("Discard", "discard"));
    else if (r.state === "turning-on") acts.push(act("Discard instead", "discard"));
    else if (r.state === "discarding") acts.push(act("Turn on instead", "on"));
    if (acts.length) c.appendChild(el("div", { cls: "exh-acts" }, acts));
    return c;
  }
  function procedureCard(p, tally) {
    var src = p.source || {};
    var c = el("article", { cls: "exh-card exh-rq", "aria-label": p.name });
    c.appendChild(el("h4", { cls: "exh-q", text: p.name }));
    c.appendChild(el("p", { cls: "exh-small exh-muted", text: (p.kind === "rule" ? "A rule: it settles a title by itself" : "Guidance the classifier reads")
      + (p.on ? "" : ". Switched off") + (p.request ? ". Sent from this tab" : "") }));
    c.appendChild(el("p", { cls: "exh-rq-words", text: p.rule || "" }));
    var who = src.date || "";   /* a date only: a person's name is never rendered */
    if (who || src.words) c.appendChild(el("p", { cls: "exh-small" }, [el("span", { cls: "exh-muted", text: "Set by a ruling" + (who ? ", " + who : "") + (src.words ? ": " : "") }),
      src.words ? "“" + src.words + "”" : ""]));
    (p.amended || []).forEach(function (m) {
      c.appendChild(el("p", { cls: "exh-small" }, [el("span", { cls: "exh-muted", text: "Amended" + (m.date ? ", " + m.date : "") + (m.words ? ": " : "") }),
        m.words ? "“" + m.words + "”" : ""]));
    });
    if (p.notes && p.notes.length) c.appendChild(ruleNotes(p.notes));
    if (tally) c.appendChild(el("p", { cls: "exh-small exh-muted", text: "On the last run it settled " + fmt(tally.settled) + " and held " + fmt(tally.held) + " for a person." }));
    return c;
  }
  /* A rule's notes (Sam, 2026-11-11: "put this in the rule's notes, not on the card"): a lead line, the points
     numbered, a closing line. */
  function ruleNotes(notes) {
    return el("div", { cls: "exh-small exh-rule-notes" }, [el("h5", { cls: "exh-rel-tier", text: "Notes" }),
      el("p", { text: notes[0] }), el("ol", null, notes.slice(1, -1).map(function (n) { return el("li", { text: n }); })),
      notes.length > 1 ? el("p", { text: notes[notes.length - 1] }) : null]);
  }
  /* Teach a rule, here since the Review card that carried it retired (Commons retirement, item 11): the rule in plain
     words with one title it should change, sent as the same request row the routine reads. */
  function teachForm() {
    var T = state.tf || (state.tf = { words: "", raw: "", title: "", issuer: "", note: "" });
    var out = el("p", { cls: "exh-small", role: "status", "aria-live": "polite", text: T.note });
    function box(id, key, label, area) {
      var n = el(area ? "textarea" : "input", area ? { id: id, rows: "3", cls: "exh-ta" } : { id: id, type: "text", cls: "exh-ta", autocomplete: "off" });
      n.value = T[key];
      n.addEventListener("input", function () { T[key] = n.value; });
      return [el("label", { "for": id, cls: "exh-small", text: label }), n];
    }
    var send = word(state.rq.busy === "teach" ? "Sending…" : "Send to the routine", function () {
      if (state.rq.busy) return;
      if (!T.words.trim()) { out.textContent = T.note = "Write the rule first."; return; }
      state.rq.busy = "teach"; out.textContent = T.note = "Sending…";
      sendRequest(T.words, T.raw.trim(), T.title.trim(), T.issuer.trim()).then(function () {
        state.tf = { words: "", raw: "", title: "", issuer: "", note: "Sent to the routine. It waits here until the next run builds it." };
        state.rq.busy = "";
        return loadRules();
      }).catch(function (e) {
        state.rq.busy = "";
        T.note = String(e && e.message) === "signin" ? "Sign in as a reviewer to send it. Your words are kept here."
          : "It did not send (" + (e && e.message || e) + "). Your words are kept here; try again.";
      }).then(render);
    }, state.rq.busy ? { disabled: "disabled" } : null);
    return el("div", { cls: "exh-teach", id: "exh-teach", role: "group", "aria-labelledby": "exh-teach-h" }, [el("h4", { cls: "exh-q", id: "exh-teach-h", text: "Teach a rule" })]
      .concat(box("exh-teach-words", "words", "The rule in plain words", true),
        box("exh-teach-raw", "raw", "A local title it should change, as the college entered it (optional)"),
        box("exh-teach-title", "title", "What that title should read (optional)"),
        box("exh-teach-issuer", "issuer", "Its issuer (optional)"),
        [el("div", { cls: "exh-acts" }, [send]), out]));
  }
  function renderRules(wrap) {
    wrap.appendChild(viewsNav());
    wrap.appendChild(el("p", { cls: "exh-muted", text: "Every rule that suggests or combines an exhibit title. The procedures run each night, "
      + "in this order, and propose a title for each new exhibit; Another look's rules read the titles already in the reference." }));
    wrap.appendChild(el("p", { cls: "exh-status", role: "status", "aria-live": "polite", text: state.rq.note || "" }));

    var store = state.rq.store, report = state.rq.report || {};
    var tallies = {};
    (report.procedures || []).forEach(function (t) { tallies[t.id] = t; });
    var g1 = el("section", { cls: "exh-group", "aria-labelledby": "exh-rules-procs" }, [el("h3", { cls: "exh-q", id: "exh-rules-procs",
      text: "The procedures: new exhibits" + (store ? " (" + fmt(store.length) + ")" : "") })]);
    if (report._generated_at) g1.appendChild(el("p", { cls: "exh-small exh-muted", text: "Last run " + stamp(report._generated_at) + "." }));
    if (store == null) g1.appendChild(el("p", { cls: "exh-empty", text: "The procedures could not be read." }));
    else {
      var pl = el("div", { cls: "exh-rq-list" });
      store.forEach(function (p) { pl.appendChild(procedureCard(p, tallies[p.id])); });
      if (tallies.classifier) pl.appendChild(procedureCard({ name: "The classifier decides the rest", kind: "guidance", on: true,
        rule: "Every title no rule settles goes to the classifier, which reads the exhibit-canonicalization skill and every procedure above.",
        source: { date: "2026-10-18", words: "have you classify and complete common exhibit titles" } }, tallies.classifier));
      g1.appendChild(pl);
    }
    wrap.appendChild(g1);

    var sw = state.sw.data;
    var g2 = el("section", { cls: "exh-group", "aria-labelledby": "exh-rules-sweep" }, [el("h3", { cls: "exh-q", id: "exh-rules-sweep",
      text: "Another look: titles already in the reference" + (sw && sw.rules ? " (" + fmt(sw.rules.length) + ")" : "") })]);
    if (!sw || !sw.rules) g2.appendChild(el("p", { cls: "exh-empty", text: "Another look's rules could not be read." }));
    else {
      var sl = el("div", { cls: "exh-rq-list" });
      sw.rules.forEach(function (r) {
        var n = (sw.cards || []).filter(function (c) { return c.rules[0] === r.id; }).length;
        var c = el("article", { cls: "exh-card exh-rq", "aria-label": r.label }, [el("h4", { cls: "exh-q", text: r.label }),
          el("p", { cls: "exh-rq-words", text: r.tip || "" })]);
        if (r.words) c.appendChild(el("p", { cls: "exh-small" }, [el("span", { cls: "exh-muted", text: "Ruling, 2026-10-31: " }), "“" + r.words + "”"]));
        if (r.ruling) c.appendChild(el("p", { cls: "exh-small" }, [el("span", { cls: "exh-muted", text: "Ruling" + (r.ruling.date ? ", " + r.ruling.date : "") + ": " }), "“" + r.ruling.words + "”"]));
        if (r.notes && r.notes.length) c.appendChild(ruleNotes(r.notes));
        c.appendChild(el("p", { cls: "exh-small" }, [el("span", { cls: "exh-muted", text: fmt(n) + " card" + (n === 1 ? "" : "s") + " tonight. " }),
          n ? word("Open them", function () { goOut("another-look"); }, { cls: "exh-w exh-small", "aria-label": "Open Another look in the Commons Exhibits list" }) : null]));
        sl.appendChild(c);
      });
      g2.appendChild(sl);
    }
    wrap.appendChild(g2);

    var g3 = el("section", { cls: "exh-group", "aria-labelledby": "exh-rules-sent" }, [el("h3", { cls: "exh-q", id: "exh-rules-sent", text: "Rules sent to the routine" }),
      el("p", { cls: "exh-small exh-muted", text: ROUTINE_WHEN + " builds each one switched off and writes back what it would do. Turn on lets the nightly procedures run apply it." })]);
    if (state.rq.rows == null) g3.appendChild(el("p", { cls: "exh-empty", text: state.rq.error ? "The rules sent could not be read (" + state.rq.error + ")." : "Reading the rules sent…" }));
    else if (!state.rq.rows.length) g3.appendChild(el("p", { cls: "exh-empty", text: "None sent yet. Teach a rule, below, sends one." }));
    else {
      var list = el("div", { cls: "exh-rq-list" });
      state.rq.rows.forEach(function (r) { list.appendChild(requestCard(r)); });
      g3.appendChild(list);
    }
    g3.appendChild(teachForm());
    wrap.appendChild(g3);
    if (state.studentsWord === "signin" && window.CPL_REVIEWER_SIGNIN && typeof window.CPL_REVIEWER_SIGNIN.mountInto === "function") {
      var mount = el("div", { cls: "exh-signin" });
      wrap.appendChild(mount);
      window.CPL_REVIEWER_SIGNIN.mountInto(mount, { title: "Sign in to decide",
        blurb: "A reviewer's sign-in turns a rule sent to the routine on or discards it.", returnTab: "exhibits" });
    }
  }

  /* The Requests view: the public's asks to prioritize a credential, one line per credential, most asked first. */
  function renderRequests(wrap) {
    wrap.appendChild(viewsNav());
    wrap.appendChild(el("p", { cls: "exh-muted", text: "What the public asked the Initiative to prioritize for review, from the Credential Catalog's "
      + "Ask us to prioritize this credential. A ruling of 2026-11-06 (Open Asks Sheet 162): a request helps the Initiative prioritize its work; "
      + "it promises no one an evaluation, which rests with each college's faculty, and no reply is owed. Route a credential to a college that "
      + "already teaches for it, or to the statewide list, and the count beside it is the order." }));
    var groups = state.pq.rows ? requestGroups() : [];
    var g = el("section", { cls: "exh-group", "aria-labelledby": "exh-pq-h" }, [el("h3", { cls: "exh-q", id: "exh-pq-h",
      text: "Requests by credential" + (state.pq.rows ? " (" + fmt(state.pq.rows.length) + " on " + fmt(groups.length) + (groups.length === 1 ? " credential" : " credentials") + ")" : "") })]);
    if (state.pq.rows == null) g.appendChild(el("p", { cls: "exh-empty", text: state.pq.error === "no session" ? "Requests read behind the team phrase or a reviewer sign-in."
      : state.pq.error ? "The requests could not be read (" + state.pq.error + ")." : "Reading the requests…" }));
    else if (!groups.length) g.appendChild(el("p", { cls: "exh-empty", text: "No requests to show. The rows read behind the team phrase or a reviewer sign-in; the Credential Catalog's panel writes them." }));
    else {
      var tb = el("tbody");
      groups.forEach(function (r) {
        var cols = Object.keys(r.colleges).sort();
        tb.appendChild(el("tr", {}, [
          el("th", { scope: "row" }, [el("span", { text: r.credential }), r.issuer ? el("span", { cls: "exh-small exh-muted", text: " " + r.issuer }) : null]),
          el("td", { cls: "exh-num", text: fmt(r.n) + (r.open !== r.n ? " (" + fmt(r.open) + " new)" : "") }),
          el("td", { text: cols.length ? cols.map(function (c) { return typeof window.cplCollegeShort === "function" ? window.cplCollegeShort(c) : c; }).join(", ") : "Statewide only" }),
          el("td", { cls: "exh-num", text: r.emails ? fmt(r.emails) : "0" }),
          el("td", { text: stamp(r.first) }),
          el("td", { text: r.last === r.first ? "" : stamp(r.last) })]));
      });
      var table = el("table", { cls: "exh-pq" }, [
        el("colgroup", {}, [el("col", { style: "width:34%" }), el("col", { style: "width:10%" }), el("col", { style: "width:26%" }), el("col", { style: "width:8%" }), el("col", { style: "width:11%" }), el("col", { style: "width:11%" })]),
        el("thead", {}, [el("tr", {}, [el("th", { scope: "col", text: "Credential" }), el("th", { scope: "col", cls: "exh-num", text: "Requests" }), el("th", { scope: "col", text: "Colleges named" }),
          el("th", { scope: "col", cls: "exh-num", text: "Left an email" }), el("th", { scope: "col", text: "First asked" }), el("th", { scope: "col", text: "Last asked" })])]), tb]);
      g.appendChild(el("div", { cls: "exh-tblwrap", role: "region", "aria-label": "Public requests by credential", tabindex: "0" }, [table]));
      g.appendChild(el("p", { cls: "exh-small exh-muted", text: "An email a requester left is counted, never shown here; the row holds it for the Initiative's records." }));
    }
    wrap.appendChild(g);
    wrap.appendChild(renderSubmissions());
  }

  /* The credentials the public added, newest first: what they named, its issuer and kind, the link to check it against,
     and the decision. Verify, Merge and Decline are a signed-in reviewer's; a decided one can be reopened. */
  function renderSubmissions() {
    var rows = state.cs.rows, open = rows ? submissionsOpen() : 0;
    var g = el("section", { cls: "exh-group", "aria-labelledby": "exh-cs-h" }, [el("h3", { cls: "exh-q", id: "exh-cs-h",
      text: "Credentials the public added" + (rows ? " (" + fmt(rows.length) + (open ? ", " + fmt(open) + " waiting" : "") + ")" : "") })]);
    g.appendChild(el("p", { cls: "exh-small exh-muted", text: "From the Credential Catalog's Add it, when its search finds nothing. Check each against its link. "
      + "Verify adds it to the Catalog as Not yet evaluated, with its asks counted; Merge combines it into a credential the Catalog already holds; "
      + "Decline keeps it out. Nothing a visitor typed shows until verified (ruling, 2026-11-06)." }));
    if (rows == null) {
      g.appendChild(el("p", { cls: "exh-empty", text: state.cs.error === "no session" ? "The added credentials read behind the team phrase or a reviewer sign-in."
        : state.cs.error ? "The added credentials could not be read (" + state.cs.error + ")." : "Reading the added credentials…" }));
      return g;
    }
    if (!rows.length) { g.appendChild(el("p", { cls: "exh-empty", text: "None added yet." })); return g; }
    if (state.cs.note) g.appendChild(el("p", { cls: "exh-small", role: "status", text: state.cs.note }));
    var tb = el("tbody");
    rows.forEach(function (r) {
      var busy = state.cs.busy === r.id;
      function act(label, decision, into) {
        return word(busy ? "Saving…" : label, function () {
          if (state.cs.busy) return;
          state.cs.busy = r.id; state.cs.note = ""; render();
          decideSubmission(r.id, decision, into).then(function (st) {
            state.cs.busy = ""; state.cs.mergeFor = "";
            state.cs.note = r.name + ": " + (CS_STATUS[st] || st) + (st === "verified" ? ". The Catalog shows it on its next read." : ".");
            return loadSubmissions();
          }).then(render).catch(function (e) {
            state.cs.busy = "";
            state.cs.note = String(e && e.message) === "signin" ? "Sign in as a reviewer to decide an added credential; the team phrase reads them." : "It did not save (" + errText(e) + ").";
            render();
          });
        }, { "aria-label": label + ": " + r.name });
      }
      var acts = el("td", { cls: "exh-cs-acts" });
      if (r.status === "new" && state.cs.mergeFor === r.id) {
        var inp = el("input", { type: "text", id: "exh-cs-into-" + r.id, maxlength: "200", "aria-label": "The credential it merges into", placeholder: "The Catalog's name for it" });
        acts.appendChild(inp);
        acts.appendChild(word("Merge", function () {
          var into = (inp.value || "").trim();
          if (into.length < 2) { state.cs.note = "Name the credential it merges into."; render(); return; }
          act("Merge", "merge", into).click();
        }, { "aria-label": "Merge " + r.name }));
        acts.appendChild(word("Cancel", function () { state.cs.mergeFor = ""; render(); }));
      } else if (r.status === "new") {
        acts.appendChild(act("Verify", "verify"));
        acts.appendChild(word("Merge", function () { state.cs.mergeFor = r.id; render(); var i = document.getElementById("exh-cs-into-" + r.id); if (i) i.focus(); }, { "aria-label": "Merge " + r.name + " into a credential" }));
        acts.appendChild(act("Decline", "decline"));
      } else acts.appendChild(act("Reopen", "reopen"));
      var link = /^https?:\/\//i.test(r.link || "") ? el("a", { href: r.link, target: "_blank", rel: "noopener noreferrer", text: "Check it" }) : el("span", { text: "" });
      var st = (CS_STATUS[r.status] || r.status) + (r.status === "merged" && r.merged_into ? " into " + r.merged_into : "")
        + (r.decided_by && r.status !== "new" ? ", " + stamp(r.decided_at) + " by " + r.decided_by : "");
      tb.appendChild(el("tr", {}, [
        el("th", { scope: "row" }, [el("span", { text: r.name }), el("span", { cls: "exh-small exh-muted", text: " " + (r.issuer || "") })]),
        el("td", { text: r.kind || "" }),
        el("td", {}, [link]),
        el("td", { text: r.college ? (typeof window.cplCollegeShort === "function" ? window.cplCollegeShort(r.college) : r.college) : "" }),
        el("td", { text: r.email ? "Yes" : "No" }),
        el("td", { text: stamp(r.created_at) }),
        el("td", { text: st }),
        acts]));
    });
    var table = el("table", { cls: "exh-pq exh-cs" }, [
      el("colgroup", {}, [el("col", { style: "width:22%" }), el("col", { style: "width:9%" }), el("col", { style: "width:7%" }), el("col", { style: "width:11%" }),
        el("col", { style: "width:6%" }), el("col", { style: "width:9%" }), el("col", { style: "width:16%" }), el("col", { style: "width:20%" })]),
      el("thead", {}, [el("tr", {}, [el("th", { scope: "col", text: "Credential" }), el("th", { scope: "col", text: "Kind" }), el("th", { scope: "col", text: "Link" }),
        el("th", { scope: "col", text: "College named" }), el("th", { scope: "col", text: "Left an email" }), el("th", { scope: "col", text: "Added" }),
        el("th", { scope: "col", text: "Decision" }), el("th", { scope: "col", text: "Decide" })])]), tb]);
    g.appendChild(el("div", { cls: "exh-tblwrap", role: "region", "aria-label": "Credentials the public added", tabindex: "0" }, [table]));
    return g;
  }

  /* The CPL-AI recommendations view (Sam, 2026-11-06, SkyLantern: "connect CPL-AI in the Exhibits tab and make sure we
     can host all the data"). exhibits_cpl_ai.js holds the view and reads the hosted snapshot (kb/cpl_ai/hosted/, built by
     kb/_build_cpl_ai_hosted.py); this tab loads it on first open and mounts it on every render. */
  function loadCplAi() {
    var M = window.CPL_EXHIBITS_CPLAI;
    if (M) { if (state.cplAiCode !== undefined) { M.open(state.cplAiCode, null, state.cplAiQ); state.cplAiCode = undefined; state.cplAiQ = null; } return M.load().then(function () { render(); }); }
    if (state.cplAiLoading || !window.CPL_TABS || !window.CPL_TABS.loadScript) return Promise.resolve();
    state.cplAiLoading = true;
    return new Promise(function (resolve) {
      window.CPL_TABS.loadScript("exhibits_cpl_ai.js", "CPL_EXHIBITS_CPLAI", function () { state.cplAiLoading = false; resolve(); });
    }).then(function () { return window.CPL_EXHIBITS_CPLAI ? loadCplAi() : render(); });
  }
  function cplAiCount() {
    var M = window.CPL_EXHIBITS_CPLAI, ix = M && M._state.index;
    return ix ? ix.counts.pairs : null;
  }
  function renderCplAi(wrap) {
    wrap.appendChild(viewsNav());
    var host = el("div", { cls: "exh-group", id: "exh-cplai" });
    wrap.appendChild(host);
    var M = window.CPL_EXHIBITS_CPLAI;
    if (!M) { host.appendChild(el("p", { cls: "exh-empty", text: state.cplAiLoading === false ? "The CPL-AI view could not be loaded." : "Reading the CPL-AI data…" })); return; }
    M.mount(host, { onChange: function () { if (state.view === "cpl-ai") render(); } });
  }

  /* ── Queue: six lenses over the lists this tab already holds (Sam's Commons ruling 1, 2026-11-08, #2921; COBIx's
     filter contract of 16:49Z) ──
     Needs Sam, Ready to check, All, Connections, Later, History, in that order. Each lens is a set of entry points into
     an existing list, counted from the set that list opens: no new store, no second decision screen, no bulk
     acceptance. Review stays the tab's first view and every deep link stays. A read that failed, the classifier's
     errors or a review file gone stale show in their own Blocked on COBI line (Sam, 2026-11-24: Sky is never rendered), never as an empty lens. */
  var QUEUE_LENSES = [
    ["needs-sam", "Waiting on a ruling"], ["ready", "Ready to check"], ["all", "All"],
    ["connections", "Connections"], ["later", "Later"], ["history", "History"]
  ];
  var QUEUE_STALE_HOURS = 48;   /* the review file is rebuilt nightly; two days without a rebuild reads stale */
  function queueLens() {
    var id = state.qLens;
    return QUEUE_LENSES.some(function (l) { return l[0] === id; }) ? id : "needs-sam";
  }
  function queueBlocked() {
    var out = [];
    if (state.error) out.push("The review file could not be read (" + state.error + "), so held titles are not counted.");
    else if (state.reviewReadErr) out.push("The titles saved since the review file was built could not be read from COBI ("
      + state.reviewReadErr + "), so a title decided since then may be counted again.");
    if (state.sw.error) out.push("Another look's file could not be read (" + state.sw.error + ").");
    if (state.cs.error) out.push("The reference's list could not be read (" + state.cs.error + "), so the List's counts are missing.");
    var rp = state.rq.report, cr = rp && rp.classifier_run;
    if (cr && Array.isArray(cr.errors) && cr.errors.length) {
      out.push("Last night's classifier answered " + fmt(cr.answered || 0) + " and reported: " + cr.errors.slice(0, 2).join("; ")
        + (cr.errors.length > 2 ? "; and " + fmt(cr.errors.length - 2) + " more" : "") + ".");
    }
    var at = state.data && Date.parse(state.data.written_at);
    if (at && Date.now() - at > QUEUE_STALE_HOURS * 3600e3) {
      out.push("The review queue was built " + stamp(state.data.written_at) + ", more than two days ago, so its counts may be stale.");
    }
    return out;
  }
  function queueGoReview(step) {
    if (goOut("held")) return;
    state.view = "review"; state.filter = step; state.cur = 0; state.note = ""; state.openCollege = null; state.teach = false;
    state.sw.cur = 0; state.sw.rule = ""; state.sw.bulkAsk = false; state.sw.batchMode = false;
    render();
    var h = document.querySelector(".exh-h");
    if (h) { h.setAttribute("tabindex", "-1"); h.focus(); }
  }
  function queueGoBatch() {
    if (goOut("another-look")) return;
    state.sw.batchMode = true; state.sw.batch = null; state.sw.cur = 0; state.sw.rule = ""; state.sw.bulkAsk = false;
    state.view = "review"; state.filter = SWEEP; state.note = "";
    render();
    var h = document.querySelector(".exh-h");
    if (h) { h.setAttribute("tabindex", "-1"); h.focus(); }
  }
  /* The batch as the Start word opens it: the first six open cards. Counted without touching state.sw.batch, which
     only the batch view itself fixes for the visit. */
  function queueBatchSize() {
    var d = state.sw.data;
    if (!d) return null;
    return Math.min(BATCH_MAX, (d.cards || []).filter(function (c) { return !state.sw.done[c.id]; }).length);
  }
  function queueListCounts() {
    if (!state.cs.rows || !listApi() || typeof LIST_ENGINE.filterCounts !== "function") return null;
    return LIST_ENGINE.filterCounts();
  }
  /* One entry: its count (none while unread, never a 0 standing in for a failed read), its words, and the underlined
     word that opens the list it counts. */
  function queueEntry(n, words, action, go) {
    var kids = [];
    if (n != null) kids.push(el("b", { cls: "exh-qn", text: fmt(n) }), " ");
    kids.push(words);
    if (go) kids.push(" ", word(action, go, { "aria-label": action + ": " + (n != null ? fmt(n) + " " : "") + words }));
    return el("li", { cls: "exh-qe" }, kids);
  }
  function queueListEntry(lc, f, words, action) {
    var n = lc ? lc[f] : null;
    return queueEntry(n == null ? null : n, words + (lc && n == null ? " (counted once the List reads its file)" : ""),
      action, function () { cmGo("list", f); });
  }
  function queueSpec(lens) {
    var lc = queueListCounts(), have = !!state.data, cm = state.cm || {}, Q = cm.Q || null;
    var held = have ? heldTitles().length : null;
    if (lens === "needs-sam") {
      var calls = Q && Array.isArray(Q.calls) ? Q.calls.filter(function (c) { return !(c.answer && c.answer.words); }).length : null;
      return { lead: "The judgments only a person can make, one small batch at a time. Each card says what is decided and on what evidence; Keep holds the title, Change records the correction, and the batch stops after its last card.",
        entries: [
          queueEntry(queueBatchSize(), "Another look cards in your next batch, six at most.", "Start", state.sw.data ? queueGoBatch : null),
          queueEntry(have ? stepCount(CONFLICT) : null, "saved titles that disagree with one a person approved.", "Decide them", have ? function () { cmGo("conflict"); } : null),
          queueEntry(have ? stepCount("Two issuers") : null, "titles with two issuers whose roles the sources do not settle.", "Review them", have ? function () { queueGoReview("Two issuers"); } : null),
          queueEntry(calls, calls === 1 ? "decision about the reference waits on a ruling." : "decisions about the reference wait on a ruling.", "Read them", Q ? function () { cmGo("progress"); } : null)
        ] };
    }
    if (lens === "ready") {
      return { lead: "Machine proposals with enough source evidence to check, and no open question of policy or identity. Checking one approves that title only; it is never faculty approval of credit or a bulk acceptance.",
        entries: [
          queueEntry(have ? stepCount("Proposed") : null, "titles the nightly run proposed a name for.", "Check them", have ? function () { queueGoReview("Proposed"); } : null),
          queueEntry(have ? stepCount("Wording check") : null, "titles held for a wording check.", "Check them", have ? function () { queueGoReview("Wording check"); } : null),
          queueListEntry(lc, "suggested", "suggested combinations in the List.", "Open them")
        ],
        after: [el("h4", { cls: "exh-qh", text: "Waiting on a process, not on a check" }), el("ul", { cls: "exh-ql" }, [
          queueEntry(have ? savedNotFolded() : null, "titles saved and not yet in the reference; the nightly run adds them.", "", null),
          queueListEntry(lc, "waiting", "combinations waiting for the reviewed apply.", "Open them")])] };
    }
    if (lens === "all") {
      return { lead: "The whole reference, searchable, and every title the nightly run held.",
        entries: [
          queueEntry(state.cs.rows ? state.cs.rows.length : null, "credentials in the reference.", "Open the List", function () { cmGo("list"); }),
          queueEntry(held, "titles the nightly run held for a curator.", "Review them", have ? function () { cmGo("held"); } : null)
        ] };
    }
    if (lens === "connections") {
      return { lead: "What links an exhibit to colleges, courses and outcomes. A credential with no articulation is not a defect, and an outcomes match is a lead, never an identity or a credit approval.",
        entries: [
          queueListEntry(lc, "bare", "credentials with no articulation yet.", "Open them"),
          queueListEntry(lc, "outcomes", "credentials whose courses' outcomes match another's.", "Open them"),
          queueListEntry(lc, "cplai", "credentials joined to a CPL-AI recommendation.", "Open them"),
          queueListEntry(lc, "statewide", "credentials based on a statewide articulation.", "Open them"),
          queueListEntry(lc, "local", "credentials articulated locally only.", "Open them")
        ] };
    }
    if (lens === "later") {
      return { lead: "What waits by choice. Local exhibit titles MAP no longer lists in this exact spelling stay under their canonical CER title, so a title that comes back finds its history.",
        entries: [queueListEntry(lc, "left", "canonical CER titles with a local exhibit title MAP no longer lists in this exact spelling and no decision yet.", "Open them")],
        after: [el("p", { cls: "exh-small exh-muted", text: "Park is not yet a lasting status: Skip in Another look sets a card aside for this visit only, and the card returns on the next one." })] };
    }
    var visit = state.sw.history.length;
    return { lead: "What was decided and where it stands. This visit's decisions last only the visit; saved titles and rule runs are the lasting record.",
      entries: [
        queueEntry(visit, visit === 1 ? "Another look decision this visit (this visit only)." : "Another look decisions this visit (this visit only).", "", null),
        queueListEntry(lc, "changed", "credentials changed in the List this visit (this visit only).", "Open them"),
        queueListEntry(lc, "waiting", "combinations saved and waiting for the reviewed apply (saved, not applied).", "Open them"),
        queueEntry(state.rq.rows ? state.rq.rows.length : null, "rule requests and their runs (lasting).", "Open the rules", function () { cmGo("rules"); })
      ] };
  }
  function renderQueue(wrap) {
    wrap.appendChild(viewsNav());
    if (!state.cs.rows && !state.cs.loading && !state.cs.error) loadCredentials().then(function () { if (state.view === "queue") render(); });
    if (!state.cm || !state.cm.done) loadCommons().then(function () { if (state.view === "queue") render(); });
    ensureListEngine();
    var blocked = queueBlocked();
    if (blocked.length) {
      wrap.appendChild(el("div", { cls: "exh-qb", role: "status" }, [el("h3", { cls: "exh-qh", text: "Blocked on COBI" }),
        el("ul", { cls: "exh-ql" }, blocked.map(function (t) { return el("li", { text: t }); }))]));
    }
    var lens = queueLens();
    wrap.appendChild(el("nav", { cls: "exh-views", "aria-label": "Queue" }, QUEUE_LENSES.map(function (l) {
      if (l[0] === lens) return el("span", { cls: "exh-view-on", "aria-current": "true", text: l[1] });
      return word(l[1], function () { state.qLens = l[0]; render(); }, { cls: "exh-w exh-qw" });
    })));
    var spec = queueSpec(lens), name = QUEUE_LENSES.filter(function (l) { return l[0] === lens; })[0][1];
    var sec = el("section", { cls: "exh-qs", "aria-label": name }, [
      el("h3", { cls: "exh-qh", text: name }), el("p", { cls: "exh-small", text: spec.lead }),
      el("ul", { cls: "exh-ql" }, spec.entries)].concat(spec.after || []));
    wrap.appendChild(sec);
  }

  function render() {
    var root = document.getElementById(ROOT_ID);
    if (!root) return;
    ensureCss();
    root.removeAttribute("style");   // the pane's loading placeholder
    while (root.firstChild) root.removeChild(root.firstChild);
    var wrap = el("div", { cls: "exh-wrap" });
    root.appendChild(wrap);
    var head = el("div", { cls: "exh-titlebar" }, [el("h2", { cls: "exh-h", text: "Exhibits" })]);
    wrap.appendChild(head);
    if (state.view === "rules") {
      renderRules(wrap);
      return;
    }
    if (state.view === "requests") {
      renderRequests(wrap);
      return;
    }
    if (state.view === "cpl-ai") {
      renderCplAi(wrap);
      return;
    }
    if (state.view === "progress") {
      renderProgress(wrap);
      return;
    }
    if (state.view === "queue") {
      renderQueue(wrap);
      return;
    }
    if (state.view === "list") {
      if (state.cs.generated) head.appendChild(el("span", { cls: "exh-muted exh-small", text: "Reference built " + stamp(state.cs.generated) }));
      renderList(wrap);
      // A reviewer's sign-in saves from the List: a row's Edit, its side panel, find and replace.
      if (state.studentsWord === "signin" && window.CPL_REVIEWER_SIGNIN && typeof window.CPL_REVIEWER_SIGNIN.mountInto === "function") {
        var lm = el("div", { cls: "exh-signin" });
        wrap.appendChild(lm);
        window.CPL_REVIEWER_SIGNIN.mountInto(lm, { title: "Sign in to edit",
          blurb: "A reviewer's sign-in saves a credential's title, issuer and training sites.", returnTab: "exhibits" });
      }
      return;
    }
    if (state.error || !state.data) {
      wrap.appendChild(el("p", { cls: "exh-empty", text: state.error
        ? "The review file could not be read (" + state.error + ")." : "Reading the review queue…" }));
      return;
    }
    var d = state.data, src = d.sources || {};
    head.appendChild(el("span", { cls: "exh-muted exh-small", text: "The nightly procedures ran at " + (ptStamp(src.procedures_run) || "a time the file does not give")
      + ", and the queue was built at " + (ptStamp(d.written_at) || "a time the file does not give") + "." }));

    if (state.filter === RENAMED || state.filter === RENAME) {
      wrap.appendChild(el("div", { cls: "exh-group" }, [el("h3", { cls: "exh-q", text: "Renamed titles" }),
        el("div", { cls: "exh-dash", role: "list", "aria-label": "Renamed titles" }, [reviewListTile(d)]),
        el("div", { cls: "exh-steps", role: "group", "aria-label": "The rename batch" }, [renameTile()]), reviewListBox(d)]));
      wrap.appendChild(viewsNav());
      if (state.filter === RENAME && state.rel.data) renderRename(wrap);
      return;
    }
    var group = el("div", { cls: "exh-group" }, [el("h3", { cls: "exh-q", text: "What is it called?" })]);
    var t = d.tiles || {}, al = alignedNow(d), named = namesNow(t);
    group.appendChild(el("div", { cls: "exh-dash", role: "list", "aria-label": "What is it called" }, [
      tile("Names", named && named.n, named && named.of, "MAP titles that carry the reference's shared credential name",
        named ? fmt(named.waiting) + " wait for a title" : ""),
      /* No held title left reads in words, never "0 of 0" (Sam's Commons Clarity list, S746 to S747). */
      al.of === 0 ? tile("Aligned course", null, null, "no title is held for a person", "", "None held")
        : tile("Aligned course", al.n, al.of, "held titles articulated to a course that names them", "The course names the proposal"),
      studentsTile(), reviewListTile(d)]));
    var rlBox = reviewListBox(d);
    if (rlBox) group.appendChild(rlBox);
    var steps = el("div", { cls: "exh-steps", role: "group", "aria-label": "Filter the review queue by CER step" },
      [stepTile("", "All held")].concat(STEPS.map(function (s) { return stepTile(s, s); }),
        /* Shown only while a save waits for the nightly run: a standing 0 told the reader nothing (Sam's Commons Clarity
           list, S746 to S747). */
        savedNotFolded() > 0 ? [stepTile("Saved, not folded", "Saved, waiting for the nightly run")] : [], [sweepTile(), renameTile()]));
    group.appendChild(steps);
    if (!state.filter && !state.reviewReading) group.appendChild(heldListBox());
    wrap.appendChild(group);

    wrap.appendChild(viewsNav());

    if (state.filter === SWEEP && state.sw.data) {
      renderSweep(wrap);
      return;
    }
    if (state.filter === RENAME && state.rel.data) {
      renderRename(wrap);
      return;
    }
    // No card until the saved titles are read; the cards stand as built when they could not be read (#3223).
    if (state.reviewReading) {
      wrap.appendChild(el("p", { cls: "exh-empty", role: "status", text: "Reading the saved titles…" }));
      return;
    }
    if (state.reviewReadErr) wrap.appendChild(el("p", { cls: "exh-small exh-unread", role: "status", text: "The titles saved since "
      + stamp(d.written_at) + " could not be read from COBI (" + state.reviewReadErr + "), so a card decided since then may show "
      + "again here. Saving a title is off until a reload reads them." }));
    var list = shown();
    if (state.cur >= list.length) state.cur = Math.max(0, list.length - 1);
    wrap.appendChild(finder(list));
    var status = el("p", { cls: "exh-status", role: "status", "aria-live": "polite", text: state.note || "" });
    wrap.appendChild(status);
    if (state.studentsWord === "signin" && window.CPL_REVIEWER_SIGNIN && typeof window.CPL_REVIEWER_SIGNIN.mountInto === "function") {
      var mount = el("div", { cls: "exh-signin" });
      wrap.appendChild(mount);
      window.CPL_REVIEWER_SIGNIN.mountInto(mount, { title: "Sign in to review",
        blurb: "A reviewer's sign-in saves titles and shows the students on each exhibit.", returnTab: "exhibits" });
    }
    if (!list.length) {
      wrap.appendChild(el("p", { cls: "exh-empty", text: "Nothing waits in this step tonight." }));
      return;
    }
    wrap.appendChild(card(list[state.cur], list));
    if (state.credPanel) wrap.appendChild(credPanel(state.credPanel));
    var lg = sessionLog();
    if (lg) wrap.appendChild(lg);
  }
  /* The credential's issuer and training sites, in a side panel over the Review card (Sam, 2026-11-22: "The See them in
     the List link takes me out of exhibits and drops me in another view and I get stranded with no easy way back to take
     any action. It should instead open another sidebar"). The List's own editor (credEditor), its top row frozen and the
     panel resizable from its left edge (r-sidebars-resize-and-frozen-top-sam-2026-11-22). */
  var CP_KEY = "cplExhCredPanelW", cpMem;
  function cpW() { if (cpMem === undefined) { try { cpMem = parseInt(window.localStorage.getItem(CP_KEY), 10) || null; } catch (e) { cpMem = null; } } return cpMem; }
  function cpSetW(w) { cpMem = w || null; try { if (cpMem) window.localStorage.setItem(CP_KEY, String(cpMem)); else window.localStorage.removeItem(CP_KEY); } catch (e) { /* storage blocked */ } }
  function credPanel(ut) {
    var r = credOf(ut);
    function close() { state.credPanel = null; render(); var b = document.getElementById("exh-edit-sites"); if (b) b.focus(); }
    var body = el("div", { cls: "exh-cp-body" });
    if (!r) body.appendChild(el("p", { cls: "exh-muted exh-small", text: state.cs.rows ? "“" + ut + "” is not in the reference yet; its sites are set once the nightly run adds it." : "Reading the reference…" }));
    else {
      var notes = state.cpNotes || (state.cpNotes = {});
      var ui = { pf: "exh-cp-", note: notes[r.ut] || "",
        redraw: function (fid) { render(); var n = fid && document.getElementById(fid); if (n) n.focus(); },
        setNote: function (t) { notes[r.ut] = t; },
        changed: function () { var cur = credCurrent(r); state.log.push({ raw: "", proposed: "", saved: r.ut, issuer: cur.issuer, choice: "Edited the credential's issuer and training sites",
          sites: cur.sites.map(function (x) { return x.site; }).join("; "), prev: null, at: new Date().toISOString(), undone: false }); } };
      credEditor(r, ui).forEach(function (n) { body.appendChild(n); });
    }
    var grip = el("span", { cls: "exh-cp-grip", id: "exh-cp-grip", role: "separator", tabindex: "0", "aria-orientation": "vertical", "aria-label": "Resize the panel",
      "aria-valuemin": "360", "aria-valuemax": String(Math.max(360, (window.innerWidth || 1280) - 24)) });
    var panel = el("aside", { cls: "exh-cp", id: "exh-credpanel", role: "dialog", "aria-labelledby": "exh-cp-h" }, [grip,
      el("div", { cls: "exh-cp-in" }, [
        el("div", { cls: "exh-cp-head" }, [
          el("div", { cls: "exh-cp-top" }, [el("p", { cls: "exh-muted exh-small exh-cp-eyebrow", text: "Issuer and training sites" }), word("Close", close, { id: "exh-cp-close" })]),
          el("h3", { cls: "exh-q", id: "exh-cp-h", tabindex: "-1", text: r ? r.ut : ut })]),
        body])]);
    function size() { var w = cpW(); panel.style.width = w ? Math.min(w, Math.max(360, (window.innerWidth || 1280) - 24)) + "px" : ""; grip.setAttribute("aria-valuenow", String(w || 560)); }
    function set(w) { cpSetW(Math.max(360, Math.round(w))); size(); }
    grip.addEventListener("keydown", function (e) {
      var now = cpW() || Math.round(panel.getBoundingClientRect().width) || 560;
      if (e.key === "ArrowLeft") set(now + 40); else if (e.key === "ArrowRight") set(now - 40); else if (e.key === "Home") { cpSetW(null); size(); } else return;
      e.preventDefault(); e.stopPropagation();
    });
    grip.addEventListener("pointerdown", function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      var x0 = e.clientX, w0 = cpW() || Math.round(panel.getBoundingClientRect().width) || 560;
      try { grip.setPointerCapture(e.pointerId); } catch (err) { /* an older engine */ }
      function move(ev) { if (ev.pointerId === e.pointerId) set(w0 - (ev.clientX - x0)); }
      function up() { document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", up); grip.removeEventListener("pointermove", move); }
      grip.addEventListener("pointermove", move); document.addEventListener("pointermove", move); document.addEventListener("pointerup", up);
    });
    panel.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.preventDefault(); close(); } });
    size();
    return panel;
  }
  /* Changes this visit, oldest first (Sam, 2026-11-22: "As changes are made, show a simple list of all session before and
     after changes at the bottom of the view--this will be a nice confirmation of what the user intended ... where I can see
     if I applied the changes inconsistently"). A visit's list, never stored; an undone save stays listed, marked undone. */
  function sessionLog() {
    if (!state.log.length) return null;
    var rows = state.log.map(function (e, i) {
      var tm = ""; try { tm = new Date(e.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }); } catch (x) { tm = ""; }
      return el("tr", { "data-undone": e.undone ? "yes" : null }, [
        el("td", { text: String(i + 1) }),
        el("th", { scope: "row", text: e.raw || "(a credential)" }),
        el("td", { text: e.raw ? (e.prev ? "Saved earlier as “" + e.prev + "”" : "Proposed “" + (e.proposed || "none") + "”") : "" }),
        el("td", null, [e.undone ? el("s", { text: e.saved }) : e.saved, e.undone ? " (undone)" : ""]),
        el("td", { text: e.issuer || "None named" }),
        el("td", { text: e.sites || "" }),
        el("td", { text: e.choice + (tm ? ", " + tm : "") })]);
    });
    var cols = el("colgroup", null, ["4%", "26%", "18%", "18%", "12%", "10%", "12%"].map(function (w) { var c = el("col"); c.style.width = w; return c; }));
    return el("section", { cls: "exh-card exh-log", id: "exh-log", "aria-labelledby": "exh-log-h" }, [
      el("h3", { cls: "exh-q", id: "exh-log-h", text: "Changes this visit (" + fmt(state.log.length) + ")" }),
      el("p", { cls: "exh-muted exh-small", text: "Before and after, oldest first, so a choice made one way on one card and another way on the next shows side by side. The list lasts this visit." }),
      el("div", { cls: "exh-rb-scroll", role: "region", tabindex: "0", "aria-label": "Changes this visit" }, [
        el("table", { cls: "exh-rb-table exh-log-table" }, [cols,
          el("thead", null, [el("tr", null, ["#", "Local title, as the college entered it", "Before", "After", "Issuer", "Training sites", "Choice"].map(function (t) { return el("th", { scope: "col", text: t }); }))]),
          el("tbody", null, rows)])])]);
  }

  /* Every local title with spacing to correct in MAP, together, under the filter that counts its canonical CER titles. */
  function listSpacingNote() {
    var rows = (state.cs.rows || []).filter(function (r) { return listSpacing(r).length; });
    var items = [];
    rows.forEach(function (r) { listSpacing(r).forEach(function (t) { items.push({ t: t, ut: listTitle(r) }); }); });
    items.sort(function (a, b) { return a.t < b.t ? -1 : a.t > b.t ? 1 : 0; });
    var n = items.length;
    var box = el("div", { cls: "exh-note exh-l-spnote", id: "exh-l-spline", "data-spacing-count": String(n) });
    box.appendChild(el("p", { text: fmt(n) + (n === 1 ? " local title carries" : " local titles carry") + " spacing to correct in MAP, under "
      + fmt(rows.length) + (rows.length === 1 ? " canonical CER title" : " canonical CER titles") + " below. Each is corrected in MAP; COBI never edits a local title." }));
    box.appendChild(el("details", { cls: "exh-l-rxmore" }, [el("summary", { text: "All " + fmt(n) + (n === 1 ? " local title" : " local titles") + ", A to Z" }),
      el("ul", { cls: "exh-pn-ul exh-pn-sp" }, items.map(function (x) { return el("li", null, spacingItem(x.t).concat([" Under " + x.ut + "."])); }))]));
    return box;
  }

  /* ── the look: First Light tokens only ── */
  var CSS = [
    ".exh-wrap { display:grid; gap:16px; min-width:0; }",
    ".exh-sp-raw { white-space:pre-wrap; overflow-wrap:anywhere; color:var(--text-strong); }",
    ".exh-sp-flag, .exh-l-spc { color:var(--text-strong); font-weight:600; }",
    ".exh-ss-pickrow { display:flex; flex-wrap:wrap; gap:4px 8px; align-items:center; min-width:0; margin:4px 0; }",
    ".exh-ss-pickrow select, .exh-ss-pickrow input { min-height:28px; max-width:100%; min-width:0; font:inherit; }",
    ".exh-ss-pickrow input { width:16ch; }",
    ".exh-saves { margin:4px 0 0; color:var(--text-muted); overflow-wrap:anywhere; }",
    ".exh-artwith { display:grid; gap:4px; min-width:0; }",
    ".exh-artlist { margin:0; padding-left:18px; display:grid; gap:2px; overflow-wrap:anywhere; }",
    ".exh-flag { margin:0; padding:8px 12px; border-left:4px solid var(--red-alert); background:var(--surface-opaque); color:var(--text-strong); overflow-wrap:anywhere; }",
    ".exh-flag-word { font-weight:600; color:var(--text-strong); }",
    ".exh-saves strong { color:var(--text-strong); }",
    ".exh-nav { align-items:baseline; }",
    ".exh-sitesline { flex-wrap:wrap; }",
    ".exh-sitewords { display:inline-flex; flex-wrap:wrap; gap:4px 12px; align-items:baseline; }",
    ".exh-log-table td, .exh-log-table th { overflow-wrap:anywhere; }",
    ".exh-log-table tr[data-undone='yes'] td, .exh-log-table tr[data-undone='yes'] th { color:var(--text-muted); }",
    ".exh-cp { position:fixed; top:0; right:0; bottom:0; z-index:1000; display:flex; width:min(560px, calc(100vw - 24px)); background:var(--surface-opaque); border-left:1px solid var(--border-strong); box-shadow:-12px 0 32px color-mix(in srgb, var(--text-strong) 16%, transparent); color:var(--text-strong); }",
    ".exh-cp-grip { flex:0 0 12px; align-self:stretch; cursor:col-resize; touch-action:none; }",
    ".exh-cp-grip:hover, .exh-cp-grip:focus-visible { background:var(--border-strong); }",
    ".exh-cp-grip:focus-visible { outline:2px solid var(--seal-blue); outline-offset:-2px; }",
    ".exh-cp-in { flex:1 1 auto; min-width:0; overflow-y:auto; overscroll-behavior:contain; display:grid; gap:10px; align-content:start; padding:0 16px 20px 12px; }",
    ".exh-cp-head { position:sticky; top:0; z-index:2; display:grid; gap:4px; margin:0 -16px 0 -12px; padding:calc(12px + env(safe-area-inset-top, 0px)) 16px 8px 12px; background:var(--surface-opaque); border-bottom:1px solid var(--border); }",
    ".exh-cp-top { display:flex; justify-content:space-between; align-items:baseline; gap:12px; }",
    ".exh-cp-eyebrow { margin:0; }",
    ".exh-cp h3:focus-visible { outline:2px solid var(--seal-blue); outline-offset:2px; }",
    ".exh-cp-body { display:grid; gap:8px; min-width:0; }",
    "@media (max-width: 560px) { .exh-cp { width:calc(100vw - 12px) !important; } .exh-cp-grip { display:none; } }",
    ".exh-titlebar { display:flex; flex-wrap:wrap; align-items:baseline; justify-content:space-between; gap:6px 18px; }",
    ".exh-h { margin:0; font-family:var(--f-display, Georgia, serif); color:var(--seal-blue-text); font-size:clamp(1.5rem, 3vw, 2rem); }",
    ".exh-q { margin:0; font-family:var(--f-display, Georgia, serif); color:var(--seal-blue-text); font-size:1.05rem; font-weight:600; }",
    ".exh-muted { color:var(--text-muted); }",
    ".exh-l-rx { display:grid; gap:4px; margin:4px 0 10px; padding:8px 12px; border-left:3px solid var(--border); max-width:var(--cpl-measure,none); }",
    ".exh-l-rxhead { margin:0; font-weight:600; color:var(--text-strong); }",
    ".exh-l-rxlist { margin:0; padding-left:1.2em; display:grid; gap:2px; }",
    ".exh-l-rxmore summary { cursor:pointer; color:var(--seal-blue-text); text-decoration:underline; min-height:24px; }",
    ".exh-l-rxmore summary:focus-visible { outline:2px solid var(--seal-blue-text); outline-offset:2px; }",
    ".exh-small { font-size:.88rem; }",
    ".exh-group { display:grid; gap:8px; }",
    ".exh-tblwrap { overflow-x:auto; max-width:100%; }",
    ".exh-pq { width:100%; border-collapse:collapse; table-layout:fixed; font-size:.92rem; }",
    ".exh-pq th, .exh-pq td { text-align:left; vertical-align:top; padding:6px 8px 6px 0; border-bottom:1px solid var(--border); overflow-wrap:anywhere; }",
    ".exh-pq th[scope=col] { color:var(--text-muted); font-weight:600; font-size:.82rem; }",
    ".exh-pq th[scope=row] { font-weight:600; color:var(--seal-blue-text); }",
    ".exh-pq .exh-num { text-align:right; font-variant-numeric:tabular-nums; }",
    ".exh-cs-acts { display:flex; flex-wrap:wrap; gap:4px 10px; align-items:center; }",
    ".exh-cs-acts input { min-height:28px; width:100%; padding:2px 6px; font:inherit; color:var(--text-body); background:var(--surface); border:1px solid var(--border); border-radius:4px; }",
    "@media (max-width:560px) { .exh-cs { table-layout:auto; min-width:640px; } }",
    ".exh-groups { display:grid; grid-template-columns:repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap:16px; min-width:0; }",
    ".exh-dash, .exh-steps { display:grid; grid-template-columns:repeat(auto-fill, minmax(150px, 1fr)); gap:10px; }",
    ".exh-tile { display:grid; gap:4px; align-content:start; padding:12px 14px; background:var(--surface); border:1px solid var(--border); border-radius:8px; min-width:0; }",
    ".exh-tl { font-size:.75rem; letter-spacing:.08em; text-transform:uppercase; color:var(--text-muted); font-weight:600; }",
    ".exh-tn { color:var(--text-muted); font-variant-numeric:tabular-nums; }",
    ".exh-tn b { font-size:1.35rem; color:var(--text-strong); font-weight:600; }",
    ".exh-bar { height:6px; background:var(--border); border-radius:3px; overflow:hidden; }",
    ".exh-bar i { display:block; height:100%; background:var(--cobalt); }",
    ".exh-tt { font-size:.82rem; color:var(--text-muted); line-height:1.35; }",
    ".exh-ts { font-size:.85rem; color:var(--text-body); }",
    ".exh-step { position:relative; display:grid; gap:2px; text-align:left; padding:8px 12px; background:var(--surface); border:1px solid var(--border); border-radius:8px; font:inherit; color:var(--text-body); cursor:pointer; min-width:0; min-height:24px; }",
    ".exh-step:hover { border-color:var(--border-strong); }",
    ".exh-step[disabled] { cursor:default; }",
    ".exh-sn { font-size:1.25rem; font-weight:600; color:var(--text-strong); font-variant-numeric:tabular-nums; }",
    ".exh-sl { font-size:.88rem; color:var(--cobalt); text-decoration:underline; text-underline-offset:3px; overflow-wrap:anywhere; }",
    ".exh-step[disabled] .exh-sl { color:var(--text-muted); text-decoration:none; }",
    ".exh-step[aria-pressed='true'] { border:2px solid var(--seal-blue-text); padding:7px 11px; background:var(--surface-subtle); }",
    ".exh-step[aria-pressed='true'] .exh-sl { color:var(--text-strong); font-weight:600; text-decoration-thickness:2px; }",
    ".exh-chip { position:relative; display:inline-block; font-size:.75rem; font-weight:600; color:var(--text-muted); border:1px solid var(--border-strong); border-radius:999px; padding:1px 9px; background:var(--surface-subtle); white-space:nowrap; }",
    ".exh-chip[data-tip] { cursor:help; }",
    ".exh-chip[data-tip]:hover::after, .exh-chip[data-tip]:focus-visible::after, .exh-step[data-tip]:hover::after, .exh-step[data-tip]:focus-visible::after { content:attr(data-tip); position:absolute; left:0; top:calc(100% + 6px); z-index:3; width:max-content; max-width:min(300px, 80vw); white-space:normal; font-size:.82rem; font-weight:400; line-height:1.4; color:var(--text-body); background:var(--surface); border:1px solid var(--border-strong); border-radius:6px; padding:8px 10px; }",
    ".exh-views { display:flex; flex-wrap:wrap; gap:6px 22px; align-items:baseline; border-bottom:1px solid var(--border); padding-bottom:8px; font-size:.95rem; }",
    ".exh-linebar { display:flex; flex-wrap:wrap; gap:6px 22px; align-items:baseline; justify-content:space-between; margin:12px 0 10px; }",
    ".exh-line { margin:0; display:flex; flex-wrap:wrap; gap:4px 0; align-items:baseline; color:var(--text-strong); }",
    ".exh-sep { color:var(--text-muted); margin:0 .55em; }",
    ".exh-fold[hidden] { display:none; }",
    ".exh-qs, .exh-qb { margin:12px 0; }",
    ".exh-qb { border-left:3px solid var(--border); padding:4px 0 4px 12px; }",
    ".exh-qh { font-size:1rem; margin:8px 0 4px; color:var(--text-strong); }",
    ".exh-ql { list-style:none; margin:4px 0; padding:0; }",
    ".exh-qe { margin:6px 0; line-height:1.5; }",
    ".exh-qn { font-variant-numeric:tabular-nums; }",
    "button.exh-w.exh-qw { display:inline-block; min-width:24px; text-align:center; }",
    ".exh-view-on { color:var(--text-strong); font-weight:600; text-decoration:underline; text-decoration-thickness:3px; text-decoration-color:var(--seal-blue-text); text-underline-offset:3px; }",
    ".exh-n { color:var(--text-muted); font-weight:400; }",
    ".exh-wrap a { color:var(--cobalt); text-underline-offset:3px; }",
    "button.exh-w { all:unset; cursor:pointer; min-height:24px; color:var(--cobalt); text-decoration:underline; text-underline-offset:3px; }",
    ".exh-acts button.exh-w { font-weight:600; }",
    "button.exh-w:focus-visible, .exh-wrap a:focus-visible, .exh-step:focus-visible, .exh-cchip:focus-visible, .exh-chip:focus-visible, .exh-results button:focus-visible { outline:2px solid var(--seal-blue); outline-offset:2px; }",
    ".exh-finder { position:relative; display:grid; gap:4px; }",
    ".exh-search { min-width:0; padding:8px 12px; border:1px solid var(--border-strong); border-radius:6px; background:var(--surface); color:var(--text-body); font:inherit; }",
    ".exh-results { list-style:none; margin:0; padding:4px 0; position:absolute; top:100%; left:0; right:0; z-index:4; background:var(--surface); border:1px solid var(--border-strong); border-radius:6px; max-height:320px; overflow-y:auto; }",
    ".exh-results[hidden] { display:none; }",
    ".exh-results button { display:grid; gap:2px; width:100%; text-align:left; background:none; border:0; padding:8px 12px; font:inherit; color:var(--text-body); cursor:pointer; }",
    ".exh-results button:hover { background:var(--surface-subtle); }",
    ".exh-rt { color:var(--cobalt); text-decoration:underline; text-underline-offset:3px; overflow-wrap:anywhere; }",
    ".exh-rm { font-size:.82rem; color:var(--text-muted); overflow-wrap:anywhere; }",
    ".exh-none { padding:8px 12px; font-size:.88rem; color:var(--text-muted); }",
    ".exh-status { margin:0; min-height:1.2em; color:var(--text-body); }",
    ".exh-card { background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:clamp(14px, 3vw, 24px); display:grid; gap:14px; min-width:0; }",
    ".exh-chiprow { display:flex; flex-wrap:wrap; gap:6px 10px; align-items:center; }",
    ".exh-canon { display:grid; gap:6px; min-width:0; }",
    ".exh-canon p { margin:0; }",
    ".exh-edit { font-family:var(--f-display, Georgia, serif); font-size:clamp(1.3rem, 2.8vw, 1.8rem); font-weight:700; color:var(--seal-blue-text); background:var(--surface-subtle); border:1px solid var(--border-strong); border-radius:6px; padding:4px 8px; width:100%; min-width:0; box-sizing:border-box; }",
    /* The canonical title wraps and grows to fit (Sam, 2026-11-21): the script sets its height to its text. */
    "textarea.exh-edit { display:block; resize:none; overflow:hidden; line-height:1.25; overflow-wrap:anywhere; min-height:2.2em; }",
    /* Exhibits runs the full width of the window, as the Commons and CPL Pathways do (Sam, 2026-11-21). */
    "#tab-exhibits .main-container { max-width:none; padding-left:clamp(16px, 2vw, 32px); padding-right:clamp(16px, 2vw, 32px); }",
    ".exh-chip-key { color:var(--seal-blue-text); border-color:var(--seal-blue-text); background:var(--surface); }",
    ".exh-chip[hidden] { display:none; }",
    ".exh-set-aside, .exh-dup { color:var(--text-body); overflow-wrap:anywhere; }",
    ".exh-dup, .exh-rel-dup { border-left:3px solid var(--seal-blue-text); padding-left:8px; }",
    ".exh-dup[hidden] { display:none; }",
    ".exh-rel-dup { color:var(--text-body); }",
    ".exh-det-t { text-align:left; font-weight:600; color:var(--text-strong); overflow-wrap:anywhere; }",
    ".exh-det { display:grid; gap:6px; justify-self:stretch; background:var(--surface-subtle); border:1px solid var(--border); border-radius:6px; padding:8px 10px; min-width:0; color:var(--text-body); }",
    ".exh-det p { margin:0; overflow-wrap:anywhere; }",
    ".exh-ss-host { display:grid; gap:8px; min-width:0; }",
    ".exh-card { grid-template-columns:minmax(0, 1fr); }",
    ".exh-sbs, .exh-sbs-body { min-width:0; }",
    ".exh-cdsum, .exh-xp { align-content:start; }",
    ".exh-two > .exh-side { align-items:start; }",
    ".exh-det .exh-cd-facts { grid-template-columns:minmax(0, 1fr); }",
    ".exh-det .exh-cd-facts dt { font-weight:600; margin-top:4px; }",
    ".exh-ss-host:empty { display:none; }",
    "span.exh-rel-pick { display:flex; gap:6px; align-items:flex-start; min-width:0; }",
    ".exh-inbox { display:flex; align-items:center; gap:6px; background:var(--surface-subtle); border:1px solid var(--border-strong); border-radius:6px; padding:3px 8px; min-width:0; font-size:.9rem; }",
    ".exh-inbox.exh-read { border-style:dashed; flex-wrap:wrap; }",
    ".exh-grow { flex:1 1 auto; min-width:0; overflow-wrap:anywhere; }",
    ".exh-pre { color:var(--text-muted); white-space:nowrap; }",
    ".exh-inbox input { flex:1 1 auto; min-width:0; border:0; background:transparent; font:inherit; color:var(--text-body); padding:2px 0; }",
    ".exh-inbox:focus-within { outline:2px solid var(--seal-blue); outline-offset:1px; }",
    ".exh-typed { display:grid; gap:4px; }",
    ".exh-typed ul { list-style:none; margin:0; padding:0; display:grid; gap:2px; font-size:.9rem; }",
    ".exh-now { background:var(--surface-subtle); border-left:3px solid var(--seal-blue-text); padding:4px 8px; color:var(--text-strong); overflow-wrap:anywhere; }",
    ".exh-under li { color:var(--text-muted); padding:0 11px; overflow-wrap:anywhere; }",
    ".exh-cl { font-size:.82rem; color:var(--text-muted); padding-top:3px; }",
    ".exh-colleges { display:grid; gap:8px; min-width:0; }",
    ".exh-ccrow { display:grid; grid-template-columns:minmax(0, 12em) minmax(0, 1fr); gap:4px 12px; align-items:start; }",
    ".exh-cchips { display:flex; flex-wrap:wrap; gap:4px 6px; min-width:0; align-items:center; }",
    ".exh-cchip { font-size:.82rem; color:var(--text-body); border:1px solid var(--border); border-radius:999px; padding:1px 9px; background:var(--surface-subtle); white-space:nowrap; }",
    "button.exh-cchip { font:inherit; font-size:.82rem; min-height:24px; color:var(--cobalt); text-decoration:underline; text-underline-offset:3px; cursor:pointer; }",
    "button.exh-cchip[aria-expanded='true'] { color:var(--text-strong); text-decoration:none; border-color:var(--seal-blue-text); }",
    ".exh-adopt { border-left:3px solid var(--seal-blue-text); background:var(--surface-subtle); padding:8px 12px; display:grid; gap:6px; font-size:.9rem; }",
    ".exh-adopt[hidden] { display:none; }",
    ".exh-adopt h4 { margin:0; font-size:.9rem; color:var(--text-strong); }",
    ".exh-adopt ul { margin:0; padding-left:18px; display:grid; gap:2px; }",
    ".exh-adopt p { margin:0; }",
    ".exh-why { margin:0; color:var(--text-muted); border-left:2px solid var(--border-strong); padding-left:10px; overflow-wrap:anywhere; }",
    ".exh-card > p { margin:0; }",
    ".exh-acts { display:flex; flex-wrap:wrap; gap:8px 22px; align-items:center; }",
    ".exh-opts { list-style:none; margin:-2px 0 4px; padding:6px 12px; background:var(--surface); border:1px solid var(--border); border-radius:6px; max-height:240px; overflow-y:auto; display:grid; gap:2px; }",
    ".exh-opts[hidden] { display:none; }",
    "button.exh-opt { all:unset; cursor:pointer; min-height:24px; font-size:.92rem; color:var(--cobalt); text-decoration:underline; text-underline-offset:3px; overflow-wrap:anywhere; }",
    "button.exh-opt:focus-visible { outline:2px solid var(--seal-blue); outline-offset:2px; }",
    ".exh-rq-list { display:grid; gap:12px; min-width:0; }",
    ".exh-rq { gap:8px; }",
    ".exh-rq p { margin:0; }",
    ".exh-rq-words { color:var(--text-strong); font-size:1.02rem; white-space:pre-wrap; overflow-wrap:anywhere; max-width:var(--cpl-measure,none); }",
    ".exh-rq-dry { display:grid; gap:4px; padding-top:6px; border-top:1px solid var(--border); }",
    ".exh-rq-ex { margin:2px 0 0; padding-left:1.2em; font-size:.88rem; color:var(--text-body); overflow-wrap:anywhere; }",
    ".exh-bulk { display:grid; gap:6px; padding-top:8px; border-top:1px solid var(--border); }",
    ".exh-bulk p { margin:0; color:var(--text-body); max-width:var(--cpl-measure,none); }",
    ".exh-teach { display:grid; gap:6px; border-top:1px solid var(--border); padding-top:10px; }",
    ".exh-ta { font:inherit; color:var(--text-body); background:var(--surface-subtle); border:1px solid var(--border-strong); border-radius:6px; padding:6px 8px; width:100%; box-sizing:border-box; min-width:0; }",
    ".exh-foot { display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px 16px; font-size:.88rem; color:var(--text-muted); }",
    ".exh-foot span { overflow-wrap:anywhere; min-width:0; }",
    ".exh-empty { color:var(--text-muted); margin:0; }",
    ".exh-views button.exh-w { font-size:.95rem; }",
    ".exh-sites { border:0; margin:0; padding:0; display:grid; gap:6px; min-width:0; }",
    ".exh-sites p { margin:0; }",
    ".exh-siterow { display:flex; flex-wrap:wrap; gap:6px 10px; align-items:center; min-width:0; }",
    ".exh-siterow select { flex:1 1 9em; }",
    ".exh-siterow input { flex:3 1 14em; }",
    ".exh-siterow select, .exh-siterow input { min-width:0; font:inherit; font-size:.9rem; color:var(--text-body); background:var(--surface-subtle); border:1px solid var(--border-strong); border-radius:6px; padding:4px 6px; }",
    ".exh-siterow select:focus-visible, .exh-siterow input:focus-visible, .exh-search:focus-visible { outline:2px solid var(--seal-blue); outline-offset:1px; }",
    "@media (max-width: 560px) { .exh-ccrow { grid-template-columns:minmax(0, 1fr); } .exh-dash, .exh-steps { grid-template-columns:repeat(2, minmax(0, 1fr)); } }",
    ".exh-why { display:grid; gap:4px; min-width:0; }",
    /* The Commons' row on the tiles (Sam, 2026-11-01). */
    ".exh-tile.exh-wide { grid-column:1 / -1; }",
    ".exh-kept { grid-template-columns:repeat(auto-fit, minmax(min(100%, 260px), 1fr)); align-items:start; }",
    ".exh-tn .exh-tcount { font-size:1.35rem; font-weight:600; font-variant-numeric:tabular-nums; }",
    /* A one-digit count is a target too: WCAG 2.2's 24px floor (the a11y sweep, 2026-11-03). */
    "button.exh-w.exh-tcount, a.exh-tcount { display:inline-block; min-width:24px; min-height:24px; text-align:start; }",
    ".exh-l-pn-h { margin:0 0 4px; font-family:'Playfair Display', Georgia, serif; font-size:clamp(1.35rem, 2.2vw, 1.8rem); line-height:1.15; color:var(--text-strong); }",
    ".exh-l-pn-meta { margin:0 0 12px; }",
    ".exh-pn-q { margin:14px 0 4px; font-size:1.02rem; color:var(--text-strong); }",
    // An exhibit's number in the panel is its link to MAP: a word in the List's control style, 24px tall.
    "a.exh-pn-id { display:inline-block; min-height:24px; line-height:24px; font-family:ui-monospace, SFMono-Regular, Menlo, monospace; font-size:.8rem; color:var(--cobalt); text-decoration:underline; text-underline-offset:3px; }",
    ".exh-pn-ul { margin:4px 0 0; padding-left:1.1em; font-size:.88rem; display:flex; flex-direction:column; gap:5px; }",
    ".exh-l-pn-edit > .exh-l-pn-fbody { display:grid; gap:8px; margin-top:10px; min-width:0; }",
    ".exh-vh { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; }",
    "a.exh-tcount { text-decoration:underline; text-underline-offset:3px; }",
    ".exh-tile .exh-zero { color:var(--hunter); }",
    ".exh-tests { display:flex; flex-wrap:wrap; gap:6px; padding-top:2px; }",
    ".exh-tile ul { margin:0; padding:0; list-style:none; font-size:.88rem; color:var(--text-body); min-width:0; }",
    ".exh-tile li { margin:0 0 3px; min-width:0; overflow-wrap:anywhere; }",
    ".exh-dsl-h { margin:6px 0 2px; font-size:.78rem; font-weight:700; color:var(--text-strong); }",
    ".exh-done details { min-width:0; }",
    ".exh-done summary { list-style:none; cursor:pointer; min-height:24px; display:flex; align-items:center; min-width:0; }",
    ".exh-done summary::-webkit-details-marker { display:none; }",
    ".exh-done-line { display:block; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; min-width:0; flex:1 1 auto; }",
    ".exh-done summary:hover .exh-done-line { text-decoration:underline; text-underline-offset:2px; }",
    ".exh-done summary:focus-visible { outline:2px solid var(--seal-blue); outline-offset:2px; }",
    ".exh-done details[open] .exh-done-line { white-space:normal; overflow-wrap:anywhere; }",
    ".exh-done-body { margin:0 0 4px; color:var(--text-muted); }",
    ".exh-run p { margin:0; font-size:.88rem; color:var(--text-body); overflow-wrap:anywhere; }",
    ".exh-age { color:var(--text-muted); }",
    ".exh-cm-warn { font-weight:600; color:var(--text-strong); }",
    ".exh-why ul { margin:0; padding-left:1.2em; display:grid; gap:4px; }",
    ".exh-locals li { overflow-wrap:anywhere; }",
    ".exh-strong { color:var(--text-strong); font-weight:600; }",
    /* Related titles: beside the card at desktop widths, under it on a narrow screen. */
    ".exh-with-rel { display:grid; grid-template-columns:minmax(0, 1fr); gap:16px; align-items:start; min-width:0; }",
    "@media (min-width: 980px) { .exh-with-rel { grid-template-columns:minmax(0, 1fr) minmax(260px, 30%); } }",
    /* A Review card's two panels sit beside each other where the window has the room, and stack below that. */
    "@media (min-width: 1400px) { .exh-with-rel.exh-two { grid-template-columns:minmax(0, 1fr) minmax(0, 1.15fr); } .exh-two > .exh-side { grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); } }",
    ".exh-rel { background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:clamp(12px, 2vw, 18px); display:grid; gap:10px; min-width:0; }",
    ".exh-rel-body { display:grid; gap:8px; min-width:0; }",
    ".exh-rel-body p { margin:0; }",
    ".exh-rel-tier { margin:6px 0 0; font-size:.82rem; font-weight:600; color:var(--text-muted); }",
    ".exh-rel-list { list-style:none; margin:0; padding:0; display:grid; gap:10px; }",
    ".exh-rel-list li { display:grid; gap:2px; justify-items:start; padding-bottom:8px; border-bottom:1px solid var(--border); min-width:0; }",
    ".exh-rel-t { color:var(--text-strong); overflow-wrap:anywhere; }",
    /* Same subject (2026-11-18): the subject's C-ID, CCN and M-ID titles above the related ones. */
    ".exh-ss { display:grid; gap:6px; padding-bottom:8px; border-bottom:1px solid var(--border); min-width:0; }",
    ".exh-ss p { margin:0; overflow-wrap:anywhere; }",
    ".exh-ss h5:focus-visible { outline:2px solid var(--seal-blue); outline-offset:2px; }",
    ".exh-ss-list { margin:0; padding-left:1.4em; display:grid; gap:6px; }",
    ".exh-ss-list li { overflow-wrap:anywhere; }",
    ".exh-ss-list li > .exh-w, .exh-ss-list li > .exh-muted { margin-left:6px; }",
    ".exh-ss-t { color:var(--text-strong); }",
    ".exh-rel-paths { overflow-wrap:anywhere; }",
    ".exh-rb-table .exh-rel-paths { display:block; }",
    ".exh-rel-pend { color:var(--text-strong); font-weight:600; overflow-wrap:anywhere; }",
    /* The statewide or most-used mark, the reason a title cannot be checked, and the panel's change bar (2026-11-12). */
    ".exh-rel-mark { color:var(--text-strong); font-weight:600; }",
    ".exh-rel-why { color:var(--text-muted); overflow-wrap:anywhere; }",
    ".exh-rel-pick { display:flex; align-items:flex-start; gap:8px; min-height:24px; cursor:pointer; min-width:0; }",
    ".exh-rel-cb { width:18px; height:18px; margin:2px 0 0; flex:0 0 auto; accent-color:var(--seal-blue); }",
    ".exh-rel-cb:focus-visible, .exh-rel-sel:focus-visible { outline:2px solid var(--seal-blue); outline-offset:2px; }",
    ".exh-rel-acts { display:grid; gap:6px; padding:8px 0; border-top:1px solid var(--border); border-bottom:1px solid var(--border); min-width:0; }",
    ".exh-rel-acts p { margin:0; }",
    ".exh-rel-lab { color:var(--text-muted); }",
    ".exh-rel-sel { min-height:32px; max-width:100%; min-width:0; font:inherit; font-size:.9rem; color:var(--text-body); background:var(--surface-subtle); border:1px solid var(--border-strong); border-radius:6px; padding:2px 6px; }",
    ".exh-rel-confirm { display:grid; gap:6px; border-left:3px solid var(--seal-blue-text); background:var(--surface-subtle); padding:8px 12px; min-width:0; }",
    ".exh-rel-confirm p:focus-visible { outline:2px solid var(--seal-blue); outline-offset:2px; }",
    ".exh-rel-asklist { margin:0; padding-left:1.1em; display:grid; gap:2px; overflow-wrap:anywhere; }",
    ".exh-align { margin:0; color:var(--text-body); overflow-wrap:anywhere; }",
    ".exh-align[hidden] { display:none; }",
    ".exh-cd-course { display:grid; gap:4px; padding-bottom:8px; border-bottom:1px solid var(--border); min-width:0; }",
    ".exh-cd-course p { margin:0; overflow-wrap:anywhere; }",
    ".exh-cd-facts { display:grid; grid-template-columns:max-content minmax(0, 1fr); gap:2px 10px; margin:0; }",
    ".exh-cd-facts dt { color:var(--text-muted); }",
    ".exh-cd-facts dd { margin:0; color:var(--text-body); overflow-wrap:anywhere; }",
    ".exh-cd-desc { color:var(--text-body); }",
    /* The side column on a Review card: Course details above Related titles (issue 3223), and the notes of issue 3228. */
    ".exh-side { display:grid; gap:16px; align-content:start; min-width:0; }",
    ".exh-cdsum-map { display:grid; gap:4px; min-width:0; }",
    ".exh-cdsum-map p { margin:0; overflow-wrap:anywhere; }",
    ".exh-cdsum-map:focus-visible { outline:2px solid var(--seal-blue); outline-offset:2px; }",
    ".exh-unread { margin:0 0 8px; border-left:3px solid var(--seal-blue-text); background:var(--surface-subtle); padding:6px 10px; color:var(--text-body); }",
    ".exh-famx-why { display:block; }",
    ".exh-rule-notes p, .exh-rule-notes ol { margin:4px 0; }",
    ".exh-rb-scroll { overflow-x:auto; min-width:0; }",
    ".exh-rb-table { width:100%; table-layout:fixed; border-collapse:collapse; font-size:.88rem; }",
    ".exh-rb-table th, .exh-rb-table td { text-align:left; vertical-align:top; padding:8px 8px; border-bottom:1px solid var(--border); overflow-wrap:anywhere; font-weight:400; color:var(--text-body); }",
    ".exh-rb-table thead th { font-weight:600; color:var(--text-muted); font-size:.82rem; }",
    ".exh-rb-cur { display:block; color:var(--text-strong); font-weight:600; }",
    ".exh-rb-in { width:100%; box-sizing:border-box; min-height:32px; font:inherit; color:var(--text-body); background:var(--surface-subtle); border:1px solid var(--border-strong); border-radius:6px; padding:4px 8px; }",
    ".exh-rb-in:focus-visible { outline:2px solid var(--seal-blue); outline-offset:1px; }",
    ".exh-rb-skip th .exh-rb-cur, .exh-rb-skip td { color:var(--text-muted); }",
    "@media (max-width: 720px) { .exh-rb-table { min-width:640px; } }",
    ".exh-sbs { margin:8px 0; }",
    ".exh-sbs > summary { cursor:pointer; min-height:24px; line-height:24px; font-size:.86rem; color:var(--text-body); }",
    ".exh-sbs-wrap { overflow-x:auto; border:1px solid var(--border); border-radius:8px; margin:6px 0; }",
    ".exh-sbs-wrap:focus-visible { outline:2px solid var(--seal-blue); outline-offset:1px; }",
    ".exh-sbs-table { width:100%; min-width:720px; table-layout:fixed; border-collapse:collapse; font-size:.8rem; }",
    ".exh-sbs-table th { text-align:left; vertical-align:bottom; padding:5px 6px; font-weight:600; color:var(--text-muted); background:var(--surface-subtle); border-bottom:1px solid var(--border-strong); }",
    ".exh-sbs-table td { vertical-align:top; padding:5px 6px; color:var(--text-body); border-bottom:1px solid var(--border); overflow-wrap:anywhere; }",
    "@media (prefers-reduced-motion: reduce) { .exh-wrap * { transition:none !important; } }"
  ].join("\n");
  function ensureCss() {
    if (document.getElementById("exh-css")) return;
    document.head.appendChild(el("style", { id: "exh-css", text: CSS }));
  }

  var booted = false;
  /* A visit starts on All held at the top (Sam, 2026-10-21: tabs never remember a filter); what was
     saved stays saved. */
  function newVisit() {
    state.filter = ""; state.cur = 0; state.openCollege = null; state.teach = false; state.note = "";
    state.view = "list"; state.rlOpen = false;
    state.sw.rule = ""; state.sw.cur = 0; state.sw.bulkAsk = false; state.sw.batchMode = false; state.sw.batch = null;
    state.ls = null; state.qLens = "";
    state.rb.ask = false; state.rel.all = null; state.rel.act = null; state.rel.folded = {}; state.det = {};
    if (!state.cm || state.cm.done) state.cm = null;   /* the Commons' figures are read again each visit, as the Commons reads them */
    if (!routeFromHash()) loadCredentials().then(render);
    rereadReview();
    render();
  }
  /* The saved titles are read again each visit and each time this browser tab comes back into view, so a title saved
     in another tab or session leaves the queue and one cleared there comes back (#3223, COBIx on #3260). */
  var onTab = false;
  function settledKey() { return Object.keys(state.reviewSettled).sort().join("\n"); }
  function rereadReview() {
    if (!state.data) return Promise.resolve();
    var before = settledKey(), was = shown()[state.cur], at = was && was.raw;
    return reconcileReview(state.data).then(function () {
      // A title settled or reopened on this return moves in or out of Students waiting: read the counts again.
      if (settledKey() !== before) return loadStudents();
    }).then(function () {
      /* The reviewer stays on the card they were on, its Teach draft intact (the reread can reorder the queue, and
         loadStudents starts it at the top). When that card has left the queue, nothing typed for it carries over. */
      if (at != null) {
        var list = shown(), k = -1;
        for (var i = 0; i < list.length; i++) if (list[i].raw === at) { k = i; break; }
        if (k >= 0) state.cur = k;
        else { state.cur = Math.min(state.cur, Math.max(0, list.length - 1)); resetCard(); }
      }
      render();
    });
  }
  /* #exhibits/<route> opens one place, read once per visit (the Commons row's counts link here, the way
     they linked into the retired CER tab): held = Review on all held, conflict = Review on Conflict with
     the reference, credentials = the List (the Credentials view retired into it), rules = the rules sent to the routine, list = the List, and
     list/<filter> the List on that filter. The address is not a remembered filter. */
  var ROUTES = { held: ["review", ""], renamed: ["review", RENAMED], conflict: ["review", CONFLICT], "another-look": ["review", SWEEP], "rename-batch": ["review", RENAME], credentials: ["list", ""],
    rules: ["rules", ""], list: ["list", ""], progress: ["progress", ""], queue: ["queue", ""], requests: ["requests", ""], "cpl-ai": ["cpl-ai", ""] };
  /* Titles waiting and Another look left this tab for the Commons Exhibits list (Commons retirement, item 11). tabs.js
     sends their old addresses there; a word on this tab that opened them goes there too. */
  var MOVED = { held: "#commons/lists/exhibits/titles", conflict: "#commons/lists/exhibits/titles", "another-look": "#commons/lists/exhibits/look",
    renamed: "#commons/lists/exhibits/renamed", "rename-batch": "#commons/lists/exhibits/rename" };
  function goOut(route) {
    if (!MOVED[route]) return false;
    location.hash = MOVED[route];
    return true;
  }
  function routeFromHash() {
    var parts = String(location.hash || "").replace(/^#/, "").split("/");
    var r = parts[0] === "exhibits" && ROUTES[parts[1]];
    if (!r) return false;
    state.view = r[0]; state.filter = r[1];
    /* #exhibits/renamed opens the Review view with its renamed titles shown (the Commons' review-list counts). */
    state.rlOpen = parts[1] === "renamed";
    state.sw.batchMode = parts[1] === "another-look" && parts[2] === "batch";
    if (state.sw.batchMode) { state.sw.batch = null; state.sw.cur = 0; state.sw.rule = ""; state.sw.bulkAsk = false; }
    /* #exhibits/list/<filter> opens the List on one of its filters (a Commons count, norm 1). */
    if (r[0] === "list" && parts[2] && listFilterLabel(parts[2])) listState().f = parts[2];
    if (state.filter === RENAME && state.rel.data) loadRenameStudents().then(render);
    if (r[0] === "queue") { state.qLens = parts[2] || ""; loadCredentials().then(render); }
    if (r[0] === "list" || r[0] === "progress") loadCredentials().then(render);
    if (r[0] === "requests") loadRequests().then(render);
    if (r[0] === "cpl-ai") { state.cplAiCode = parts[2] ? decodeURIComponent(parts[2]) : null; loadCplAi(); }
    return true;
  }
  /* The view a sign-in link returns to (cpl_session.js viewAddress): the address routeFromHash reads, built from
     what is on screen. Reads state.ls without listState(), so asking never creates or consumes List state. */
  if (window.CPL_SESSION && CPL_SESSION.viewAddress) CPL_SESSION.viewAddress("exhibits", function () {
    var v = state.view, f = state.ls && state.ls.f;
    if (v === "list") return "exhibits/list" + (f ? "/" + f : "");
    if (v === "progress" || v === "rules" || v === "requests") return "exhibits/" + v;
    if (v === "queue") return "exhibits/queue/" + queueLens();
    if (v === "cpl-ai") return window.CPL_EXHIBITS_CPLAI ? window.CPL_EXHIBITS_CPLAI.address() : "exhibits/cpl-ai";
    if (v === "review" && state.filter === RENAMED) return "exhibits/renamed";
    if (v === "review") return "exhibits/" + (state.filter === CONFLICT ? "conflict" : state.filter === SWEEP ? (state.sw.batchMode ? "another-look/batch" : "another-look") : state.filter === RENAME ? "rename-batch" : "held");
    return "exhibits";
  });
  function boot() {
    if (booted) return Promise.resolve();
    booted = true;
    if (!routeFromHash()) loadCredentials().then(render);
    render();
    onTab = true;
    window.addEventListener("cpl-tab-activated", function (e) {
      onTab = !!(e && e.detail && e.detail.tab === "exhibits");
      if (onTab) newVisit();
    });
    // Back in view from another browser tab or window: read the saves again; the view and its filter stay.
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && onTab) rereadReview();
    });
    window.addEventListener("cpl-session-changed", function () {
      loadStudents().then(render);
      if (state.filter === RENAME) loadRenameStudents().then(render);
    });
    // The statewide list names the statewide exhibit on a Review card; a script that never answers holds nothing up.
    loadStatewideRecs().then(function () { if (state.view === "review") render(); });
    return Promise.all([load(), loadSweep(), loadRules(), loadRelated(), loadRelatedPlans()]).then(function () {
      render();
      return Promise.all([loadStudents(), state.filter === RENAME ? loadRenameStudents() : null]);
    }).then(render);
  }

  window.CPL_EXHIBITS = {
    boot: boot, render: render, load: load, loadStudents: loadStudents, ensureCss: ensureCss,
    _state: state, _shown: shown, _heldTitles: heldTitles, _teachText: teachText, _TIPS: TIPS,
    _reviewTimeout: function (ms) { REVIEW_TIMEOUT_MS = ms; },
    loadCredentials: loadCredentials, openCredential: openCredential,
    _parseSites: parseSites, _joinSites: joinSites, _resolveSites: resolveSites, _credCurrent: credCurrent,
    _credCould: credCould, _routeFromHash: routeFromHash, loadSweep: loadSweep, _sweepShown: sweepShown, _sweepRows: sweepRows,
    _aseIssuer: aseIssuer, _loadCredOverlay: loadCredOverlay, _listVisible: listVisible, _listRawCount: listRawCount, _listStamp: listStamp, _issuerFor: issuerFor, _nameOptions: nameOptions, _nameMatches: nameMatches, _bulkItems: bulkItems,
    _sweepIssuer: sweepIssuer,
    loadRules: loadRules, _requestRows: requestRows, _requestState: requestState, _sendRequest: sendRequest,
    _switchRequest: switchRequest, _dryRunLines: dryRunLines, _listCsv: listCsv, _listRows: listRows,
    _progressSpec: progressSpec, _credCounts: credCounts, loadCommons: loadCommons,
    _spacingFaults: spacingFaults, _spacingNormalize: spacingNormalize, _spacingWords: spacingWords,
    _listCplAi: listCplAi, _listCplAiLoad: listCplAiLoad, _possibleDuplicate: possibleDuplicate, _cardBasis: cardBasis,
    loadRelated: loadRelated, _relatedFor: relatedFor, _relAligned: relAligned, _relWhyNot: relWhyNot, _POPULAR_MIN: POPULAR_MIN,
    _STATEWIDE_LEAD: STATEWIDE_LEAD, _REL_STOP: REL_STOP, _LOCAL_ISSUER: LOCAL_ISSUER, _relInUse: relInUse, _levelKey: levelKey, _aseOf: aseOf, _renamePlan: renamePlan, _renameRows: renameRows, _nameSourceLine: nameSourceLine, _nameSourceLevel: nameSourceLevel, _seriesLine: seriesLine,
    _renameCount: renameCount, _akaOf: akaOf, _appliedTo: listAppliedTo, _famOf: famOf, _listStatus: listStatus, loadRenameStudents: loadRenameStudents
  };
})();
