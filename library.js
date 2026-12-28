// library.js — the Library tab: one record per deck, film and document the CPL
// Initiative makes, with a link to where the file lives.
//
// Sam, 2026-10-05: "I think I may need a COBI tab to store and retrieve artifacts
// like this ppt and video. Advise". He approved the mockup
// (https://claude.ai/artifact/VPpbDp7DD4acvHErVFkCqH) and ruled: build it; approved
// files live in the team Drive folder; drafts stay out of the public tracker repo.
// Sam, 2026-10-07/08: most of the team has no Google account, so the files moved to
// a CPLLibrary folder on the MAP team's SharePoint site (Open Asks Sheet 49: he made
// it; guests allowed; "For now by hand and sync but later automatically so we avoid
// creating different artifact storage solutions.").
//
// A RECORD HOLDS A LINK, NEVER THE BYTES. A session cannot reach Supabase Storage
// (the proxy rejects *.supabase.co, measured again 2026-10-05), so an upload would
// sit where no session can file it or read it. kb/supabase_cpl_library.sql has the
// rest of the reasoning; kb/supabase_nc_artifacts.sql reached it first.
//
// Reads and writes need the team phrase (cpl_team_pass, the Team & RACI unlock):
// RLS on cpl_library is team_pass_ok() or is_allowed_reviewer(). Nothing is ever
// deleted: Retire sets retired_at, and every edit files the row as it was in
// cpl_library_history (a trigger), so any change can be undone from the database.
//
// Needs attention is computed here, from the record, never stored:
//   not filed      — home is not_filed (no link anywhere a session can reach);
//   public, unset  — the file sits in the public tracker repo and Sam has not said
//                    who it is for (seen_by is null);
//   refresh        — refresh_note is set (figures to bring up to date).
//
// Start a piece (Sam, 2026-10-05: "Mockup looks great. Let's go with it."): a brief
// saves a record with status 'requested' and the brief in its `brief` column. Such a
// record lives under In development (Requested, Draft, Approved, Presented) until it
// is approved, and never counts as Not filed: there is nothing to file yet. Copy the
// brief gives the whole paste for a new session; Sam's routine reads Requested
// records too (docs/reference/scheduled_sessions.md). scripts/library_file.py files
// each draft to CPLLibrary/Drafts and writes the receipt that moves it to Draft.
//
// Public library (Sam, 2026-10-20: "Maybe give me a toggle to copy over from the
// Private library to the public one... Copy or move...to save space"). A piece is
// listed, never copied: the same record carries public_listed, and the public page
// (library/index.html) and Sierra read it through cpl_library_public(). Listing takes
// the team phrase or a reviewer sign-in (Sam, 2026-10-23): the switch calls
// cpl_library_set_public(), whose gate is inside it (kb/supabase_cpl_library_public.sql).
//
// Made for an entity (Sam, Open Asks Sheet 120, 2026-10-23): a record says who it is
// made for (for_kind: college, district, agency, vendor, the Chancellor's Office, or a
// typed Other category; for_name: the entity's name, a college's from MAP's list in
// map_colleges so the filter matches the CPL Pathways pick). Both libraries filter on
// them. Make a visual, beside Start a piece, writes a college's record pair in one step
// (the live CPL Opportunity page and its workbook); for any other entity it opens Start
// a piece with the entity set, and the brief's paste names the agency template (the vault builder). Kind
// gained `visual` the same day (Sam, ~20:08Z): a page opened in a browser; `document`
// stays for Word and PDF.
//
// Regenerate (Sam, 2026-10-26: "I want to make sure I can Regenerate a visual when I
// either add a document or note to it ... Also, when I want to generate a new visual
// based on a document I upload"). One button on every record asks for a rebuild: the
// form takes what to change (refresh_note), the documents to work from (`sources`: a
// link, or the document's text pasted in), and, for a piece on the public library,
// whether the draft replaces the public copy at once or waits for Replace the public
// copy. It sets `regen`; the page cannot rebuild a piece, so a session does, in the
// scheduled runs or from Copy the request, and puts the draft's link on the card.
// Start a piece takes documents too. The Microsoft 365 connector waits on RCCD's
// admin approval (Sam, 2026-10-26), so a session reads a public link or pasted text.
//
// Revise from the one box (Sam, 2026-10-29, mockup Version 21: "could be as simple as
// choosing an existing item in the drop box"). The panel finds a piece already here: picked
// by title (each label names its kind), its link pasted, a file named for it dropped, or
// Revise or Edit pressed on its card. Then it asks what to do with it: Revise this piece (the
// instructions become its changes to make, a dropped file or link a document to work from),
// Change its details (the edit form), File a new version of it, or Use it as background for
// something new. Instructions past refresh_note's 600-character cap are kept whole as a
// document to work from. Every rebuild is checked for accessibility before it comes back.
//
// Two publish buttons (Sam, Nov 19, 2026, via COBIx on #3560): "Publish to Internal Library" and "Publish to Public
// Library", with no approval from Sam. Internal has no gate. Public includes Internal, and its one gate is a passing
// accessibility check record for the version the record names now (cpl_library_checks, written only by the check
// run). The separate List publicly step is retired. Each record can be a Template, and templates show first when a
// new draft starts. kb/migrations/2026-11-19_library_publishing_model.sql holds the tables and columns; without them
// the tab still publishes to the Internal Library.
//
// STATIC module, lazy-loaded on first #library open (both HTMLs, Rule 4). It
// injects its own CSS (the ensureCerScopeCss pattern). Tests: tests/library.test.js
(function () {
  "use strict";

  var SUPABASE_URL = "https://hvuwhnbuahrtptokpqfh.supabase.co";
  var SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh2dXdobmJ1YWhydHB0b2twcWZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1NzI0ODEsImV4cCI6MjA5MTE0ODQ4MX0.p0q-93iTM0GkF2z8_q7Vvl1tsX9SFGMM-W7Wdx7WfmM";
  var TABLE_URL = SUPABASE_URL + "/rest/v1/cpl_library";
  var ALT_DRAFT_URL = SUPABASE_URL + "/functions/v1/alt-text-draft";
  var SCRIPT_DRAFT_URL = SUPABASE_URL + "/functions/v1/slide-script-draft";
  // Revise from the card (Sam, 2026-11-05: "Build it"): library-revise-draft drafts the
  // revision of a public page into cpl_library_drafts; library-publish.yml publishes it
  // once someone presses Replace the public copy.
  var REVISE_DRAFT_URL = SUPABASE_URL + "/functions/v1/library-revise-draft";
  // Publish now (Sam, in session, 2026-11-12: "would be nice to have a manual dispatch button in the library for things
  // we need to push right away"): library-publish-now dispatches library-publish.yml on main for a signed-in reviewer.
  var PUBLISH_NOW_URL = SUPABASE_URL + "/functions/v1/library-publish-now";
  var DRAFTS_URL = SUPABASE_URL + "/rest/v1/cpl_library_drafts";
  var PICS_URL = SUPABASE_URL + "/rest/v1/cpl_library_pictures";
  var SET_PUBLIC_URL = SUPABASE_URL + "/rest/v1/rpc/cpl_library_set_public";
  // Replace with a new version (S782): the two database functions and the step's wording and rules
  // (kb/migrations/2026-12-08_library_replace_version.sql; kb/reference/library_replace_config.json).
  var REPLACE_URL = SUPABASE_URL + "/rest/v1/rpc/cpl_library_replace_version";
  var RESTORE_URL = SUPABASE_URL + "/rest/v1/rpc/cpl_library_restore_version";
  var REPLACE_CONFIG_URL = "kb/reference/library_replace_config.json";
  // The publishing model (#3560, Sam's decisions of Nov 19 via COBIx): accessibility check records, one per check of one
  // version of a piece, written only by the check run; and each division's settings (kb/migrations/
  // 2026-11-19_library_publishing_model.sql). The tab reads both and works without them: Internal needs neither.
  var CHECKS_URL = SUPABASE_URL + "/rest/v1/cpl_library_checks";
  var SETTINGS_URL = SUPABASE_URL + "/rest/v1/cpl_library_division_settings";
  // The CPL Initiative's defaults, the seeded 'cobi' row: the standard is Sam's wording (Nov 19, 2026).
  var DEFAULT_SETTINGS = { division: "cobi", division_name: "CPL Initiative", standard: "WCAG 2.1 AA and Section 508",
    reviewer_or_tool: "axe-core automated check", footer_template: "Accessibility: {standard}, checked {date}, report linked.",
    not_certified: "Accessibility: Not yet certified." };
  var PUBLIC_CONFIRM = "This lists it in the Public Library, where anyone can find it.";
  var PUBLIC_PAGE = "https://cpl-initiative.github.io/cpl-project-tracker/library/";
  // The folder a Library Pages address names, or "" when the address is not one (#4456): a record's slug and its
  // folder can differ (the ELL record's slug ends -mw9tepdk; its page lives at library/ell-healthcare-pathways-cpl-
  // starting-points/), so Make the draft reads the folder from the url. Mirrors pagesFolder() in
  // chatbox/supabase/functions/library-revise-draft/page_url.mjs; tests/library_make_draft.test.js holds both to it.
  var FOLDER_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  function pagesFolder(url) {
    var u = String(url == null ? "" : url).trim(), rest = null, m;
    if (u.indexOf(PUBLIC_PAGE) === 0) rest = u.slice(PUBLIC_PAGE.length);
    else if ((m = /^\/?library\/(.*)$/.exec(u))) rest = m[1];
    if (rest == null) return "";
    var folder = rest.split(/[\/?#]/)[0];
    return FOLDER_RE.test(folder) ? folder : "";
  }
  var TEAM_KEY = "cpl_team_pass";
  var AUTHOR_KEY = "cpl_library_author";
  var ROOT_ID = "library-root";
  // Sam's CPLLibrary folder on the MAP team's SharePoint site (2026-10-08), the one
  // place the whole team can open; drafts go in a Drafts folder inside it.
  var LIBRARY_FOLDER = "https://studentrcc.sharepoint.com/:f:/r/sites/MilitaryArticulationPlatform/Shared%20Documents/CCCCO/AI/CPLLibrary";

  // Kind reads "Video" for a film everywhere in the interface (Sam, 2026-12-02, relayed by COBIx); the database value
  // stays kind = film.
  var KIND = { visual: "Visual", deck: "Deck", film: "Video", document: "Document", spreadsheet: "Spreadsheet" };
  var FOR_KIND = { colleges: "All colleges", college: "A specific college", district: "District", agency: "Agency", vendor: "Vendor", co: "Chancellor's Office", community: "Student/Community", other: "Other" };
  var FOR_PLURAL = { colleges: "All colleges", college: "Colleges", district: "Districts", agency: "Agencies", vendor: "Vendors", co: "Chancellor's Office", community: "Students and community", other: "Other" };
  // Student/Community (Sam, S789, 2026-12-10: "add an audience choice \"Student/Community\""): a piece made for
  // students or the public at large; its name is optional (a cohort, a program, a community group).
  var FOR_ORDER = ["colleges", "college", "district", "agency", "vendor", "co", "community", "other"];
  // MAP's list of colleges (map_colleges, the college and district identity lane): the
  // For picker offers these names, so a piece's college matches the CPL Pathways pick.
  var NAMES_URL = SUPABASE_URL + "/rest/v1/map_colleges?select=college_name,entity_kind,district&entity_kind=in.(college,continuing_education)&order=college_name.asc";
  var OPPORTUNITY_PAGE = "https://cpl-initiative.github.io/cpl-project-tracker/library/cpl-opportunity/?college=";
  var DSP_TEMPLATE = "CPLBrain/04-projects/cpl-initiative/dsp-training/20261020_DSP_Credit_Starting_Points.html";
  var AGENCY_BUILDER = "CPLBrain/04-projects/cpl-initiative/agency-visual/build.py";
  var STATUS = { requested: "Requested", draft: "Draft", approved: "Approved", presented: "Presented" };
  var STEPS = ["requested", "draft", "approved", "presented"];
  // Seen by (Sam, 2026-12-12, item 14: "All choice to list of Seen By: All Colleges"): all_colleges is every college;
  // colleges stays the value a college's own pieces carry (its CPL Opportunity pair), so it reads as the colleges a
  // piece is made for. all_colleges needs kb/migrations/2026-12-12_s801_library_seen_all_colleges_template_use.sql; the
  // choice shows once that migration has applied (s801Ready()).
  var SEEN = { team: "Team", colleges: "The colleges it is made for", all_colleges: "All Colleges", "public": "Public" };
  var SEEN_ORDER = ["team", "colleges", "all_colleges", "public"];
  var HOME = {
    // `drive` is the stored value for the team's file home (cpl_library_home_ck);
    // the home itself moved to SharePoint on 2026-10-08, so the words follow the link.
    drive: { label: "Team SharePoint", reach: "The MAP team, on its SharePoint site." },
    google_drive: { label: "Google Drive", reach: "The Library's Google account alone. Copy the file to the SharePoint folder and file that link." },
    public_repo: { label: "Public tracker repo", reach: "Anyone with the link. The tracker repo is public, so the file downloads from github.com without a sign-in." },
    vault: { label: "Vault (private repo)", reach: "People with access to the private CPLBrain repo." },
    web: { label: "Web link", reach: "Whoever the linked site allows." },
    not_filed: { label: "Not filed", reach: "No one can find it from here. It is not in the tracker, the vault or the team SharePoint folder." }
  };
  var FLAGS = {
    not_filed: { word: "Not filed", count: "not filed" },
    public_unset: { word: "Public file, no audience set", count: "public files with no audience set" },
    refresh: { word: "Changes to make", count: "with changes to make" },
    regen: { word: "Rebuild requested", count: "waiting on a rebuild" },
    ready: { word: "Draft ready to review", count: "with a draft to review" },
    kb_note: { word: "No KB note yet", count: "knowledge pieces with no KB note" },
    // Where a file stands in the Library's remediation (S517; Sam, 2026-10-29: "a box to
    // count and filter for the files in remediation or remediated").
    in_remediation: { word: "In remediation", count: "in remediation" },
    remediated: { word: "Remediated", count: "remediated" },
    // Fix 3: the public copy was revised on the card, so the script that rebuilds it is behind it.
    source_behind: { word: "Source behind the page", count: "whose source is behind the public page" }
  };
  var REM_FLAG_ORDER = ["in_remediation", "remediated"];
  var FLAG_ORDER = ["not_filed", "public_unset", "ready", "regen", "refresh", "source_behind", "kb_note"];
  // A document's pasted text, and the whole list, stay under cpl_library_sources_ck.
  var SRC_TEXT_MAX = 60000, SRC_MAX = 20, SRC_BYTES_MAX = 380000;
  // refresh_note's cap in cpl_library_text_ck; longer instructions go whole into the documents.
  var NOTE_MAX = 600;
  var PUBLISH = { show: "Show me the draft first; the public copy stays until I replace it", replace: "Replace the public copy as soon as it is rebuilt" };

  var state = {
    rows: null, loading: false, error: null,
    q: "", kind: "all", seen: "all", status: "all", flag: null,
    open: {}, edit: null, form: null, formFor: null, message: "", msgErr: false, busy: false, retryFor: null, otherWays: {},
    retireAsk: null, dupAsk: null, dupOk: null, moreOpen: false, briefShown: {}, requestShown: {}, pub: null,
    madeFor: "all", forName: "all", make: null, names: null, namesLoading: false, forPick: {},
    view: "list", src: {}, picsFor: {}, pics: { ls: [], cb: [] }, picOpen: null, picEdit: null,
    pick: null, use: null, rem: null, autoDraft: true,
    piece: null, pieceUse: null,
    // Version 22 (Sam, 2026-11-05: "Version 22 looks better"): revising happens on the card
    // (cardBox), a card's own message prints on it (msgFor), and a ready draft's What changed
    // reads the draft once (drafts).
    cardBox: null, msgFor: null, drafts: {}, cbDocs: false, cbName: false,
    // The List (Sam, 2026-11-05: "Add a list view option to the Library just like our CPL Commons list views and the
    // current cards you have can be the sidebar details like in the Commons"): commons_list.js draws it from LIST_SPEC;
    // ls is its state for the visit, engine the instance.
    // Last modified first, as the Cards are (Sam, 2026-11-05: "sort the items in the Library by modified date descending").
    // The list and top (the Team Library mock, Sam, 2026-12-13): Status opens in workflow order, Requested first.
    ls: { sort: [{ col: 1, dir: 1 }], wrap: true }, engine: null, listLoading: false, listErr: null, boxOpen: false,
    // Publish now, per record, for the visit only: { busy, started, said, err, link }.
    pubNow: {},
    // The publishing model (#3560): checks by record and version key (null until read, false when the table is absent),
    // the division settings read, the Public confirmation open on one card ({ id, pics }), and the Template filter.
    checks: null, settings: {}, pubAsk: null, tpl: false,
    // The bottom bar (Sam's approved mock, 2026-12-02): the piece open in it and its mode (view, publish, replace), its
    // height once dragged, the taller full-page bar, the Publish step's fields, the job whose progress it shows, the
    // piece a draft is being made for, and the Cards' one filter.
    // The open piece's sidebar width once dragged (the Team Library mock, 2026-12-13), and the request's two choices
    // (Include a quiz, Keep the document's words as written) ticked on a card before its draft is made, by record.
    sideW: null, reqFlags: {},
    bar: null, barH: null, full: false, pubDraft: null, pubFields: null, job: null, drafting: null, draftJob: null, cfilter: "all", pubOnly: false,
    // Replace with a new version (S782): the panel's draft ({ id, url, label, note, by, title, err }) and its settings
    // (kb/reference/library_replace_config.json; null until read, false when it could not be read).
    rep: null, repCfg: null,
    // A piece address (#library/piece/<id>) read as the tab opens, held until the list loads, then cleared: never stored.
    arrivePiece: null, arriveDraft: false,
    // The draft view (S801, Sam's items 1, 2 and 4, 2026-12-12): the draft shown in the bar, read once per visit by id
    // ({ html, slug, check, err }); its address is #library/piece/<id>/draft.
    draftView: {}, kwPick: true,
    // Edit text (S811): { draft, rec, nonce, edits, saving } while the open draft takes typing; never stored.
    editText: null,
    // The list and top (the Team Library mock, Sam, 2026-12-13): the organization chosen at the top (CPL until a person
    // picks another), the status chip pressed (a step of TRACK by index, or null for All), and the Guide open in the
    // sidebar. Each lasts the visit: nothing is stored (Sam, 2026-10-21), and a new visit starts at CPL and All.
    org: "cpl", chip: null, guide: false
  };

  // ── storage + headers ───────────────────────────────────────────────────────
  function teamPhrase() {
    try { return window.localStorage.getItem(TEAM_KEY) || ""; } catch (e) { return ""; }
  }
  // The Library opens with the team phrase OR a reviewer sign-in (Sam, 2026-12-08 4:45 PM PT): RLS on cpl_library and its
  // drafts, pictures, checks and division settings already allows team_pass_ok() OR is_allowed_reviewer().
  function unlocked() { return !!(teamPhrase() || reviewerToken()); }
  function storedAuthor() {
    try { return window.localStorage.getItem(AUTHOR_KEY) || ""; } catch (e) { return ""; }
  }
  function rememberAuthor(name) {
    try { if (name) window.localStorage.setItem(AUTHOR_KEY, name); } catch (e) { /* private window */ }
  }
  function headers(extra) {
    var h = { apikey: SUPABASE_ANON, Authorization: "Bearer " + SUPABASE_ANON };
    var p = teamPhrase();
    if (p) h["x-team-pass"] = p;
    else { var rt = reviewerToken(); if (rt) h.Authorization = "Bearer " + rt; }  // a reviewer sign-in alone
    if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) h[k] = extra[k];
    return h;
  }

  // The reviewer sign-in (reviewer_signin.js). Listing sends it when there is one, else
  // the team phrase (Sam, 2026-10-23: the team lists its own pieces publicly).
  function reviewerToken() {
    try {
      var s = window.CPL_REVIEWER_SIGNIN && window.CPL_REVIEWER_SIGNIN.getSession();
      return (s && s.access_token) || "";
    } catch (e) { return ""; }
  }

  // ── small helpers ───────────────────────────────────────────────────────────
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
    });
  }
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August",
    "September", "October", "November", "December"];
  function fmtDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
    return m ? (+m[3]) + " " + MONTHS[+m[2] - 1] + " " + m[1] : "";
  }
  function today() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function homeForUrl(url) {
    if (/^https:\/\/[a-z0-9-]+\.sharepoint\.com\//i.test(url)) return "drive";
    if (/^https:\/\/(drive|docs)\.google\.com\//i.test(url)) return "drive";
    if (/^https:\/\/(github\.com|raw\.githubusercontent\.com)\/CPL-Initiative\/cpl-project-tracker\//i.test(url)) return "public_repo";
    // The tracker's own site serves the same public repo (spec item 6, S782): its pages are the public tracker site.
    if (/^https:\/\/cpl-initiative\.github\.io\/cpl-project-tracker\//i.test(url)) return "public_repo";
    if (/^https:\/\/github\.com\/samueltlee\/CPLBrain\//i.test(url)) return "vault";
    return "web";
  }
  // A team-home record that still links Google Drive reads as Google Drive.
  function homeOf(r) {
    if (r.home === "drive" && /^https:\/\/(drive|docs)\.google\.com\//i.test(r.url || "")) return HOME.google_drive;
    return HOME[r.home] || HOME.web;
  }
  function slugFor(title) {
    var base = String(title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "piece";
    return (/^[a-z0-9]/.test(base) ? base : "p-" + base) + "-" + Date.now().toString(36);
  }
  // A piece started from a brief stays In development until it is approved.
  function isDev(r) { return r.status === "requested" || (!!r.brief && r.status === "draft"); }
  function flagsOf(r) {
    var f = [];
    if (r.status === "requested" || isNewPiece(r)) return f;
    if (r.home === "not_filed") f.push("not_filed");
    if (r.home === "public_repo" && !r.seen_by) f.push("public_unset");
    var rs = regenState(r);
    if (rs === "ready") f.push("ready");
    else if (rs) f.push("regen");
    else if (r.refresh_note) f.push("refresh");
    if (currentVersion(r) && currentVersion(r).source_behind) f.push("source_behind");
    if (r.knowledge === true && !r.kb_note) f.push("kb_note");
    if (r.remediation === "in_remediation" || r.remediation === "remediated") f.push(r.remediation);
    return f;
  }
  // The version a record names as its public copy (its status starts "Current").
  function currentVersion(r) {
    // A replace (S782) snapshots the record into versions; a "Current" entry filed before it no longer names the page.
    var v = Array.isArray(r && r.versions) ? r.versions : [];
    for (var i = v.length - 1; i >= 0; i--) {
      if (v[i] && v[i].replaced_at) return null;
      if (v[i] && /^Current/.test(String(v[i].status || ""))) return v[i];
    }
    return null;
  }
  // Where a Regenerate request stands: null when none is open; "waiting" until a
  // session puts a draft on it; "ready" while a draft of a piece with a public copy
  // waits on Replace the public copy; "approved" once replacing is asked for.
  function regenState(r) {
    var g = r && r.regen;
    if (!g || typeof g !== "object" || !g.requested_at) return null;
    if (g.approved_at) return "approved";
    if (g.ready_at) return g.publish === "replace" ? "approved" : "ready";
    return "waiting";
  }
  function flagText(f, r) {
    if (f === "refresh" && r.refresh_note) return "Changes to make: " + r.refresh_note;
    if (f === "regen" && r.refresh_note) return "Rebuild requested: " + r.refresh_note;
    if (f === "source_behind") return "Source behind the page: the public copy was revised on its card, so fold that change into " +
      (r.rebuild_from ? r.rebuild_from.split(" ")[0] : "its source") + " before the next rebuild from source, or the rebuild drops it.";
    if (f === "in_remediation" && !r.url) return "In remediation" + (r.file_name ? " from " + r.file_name : "") + ". The Library keeps the record, not the file: press Finish remediation and choose the file again.";
    if (f === "remediated" && !r.url) return "Remediated. Put the remediated file in the CPLLibrary folder, then press File it and paste its link.";
    return FLAGS[f].word;
  }
  function stamp(iso) {
    var m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(iso || "");
    return m ? fmtDate(m[1]) + ", " + m[2] + " UTC" : fmtDate(iso);
  }
  function sourceList(r) { return Array.isArray(r && r.sources) ? r.sources : []; }
  // SharePoint stays closed to a session until RCCD approves the Microsoft 365 connector (Sam,
  // 2026-11-01, on the IACA request: "build in a note to the user that sharepoint is not
  // currently accessible and offer instructions on what to do instead"). The way around it is a
  // downloaded copy dropped into the one box, whose words this browser reads.
  function isSharePoint(url) { return /^https:\/\/[a-z0-9-]+\.sharepoint\.com\//i.test(String(url || "")); }
  var SP_INSTEAD = "A session cannot open SharePoint yet: RCCD has not approved the Microsoft 365 connector. " +
    "Download a copy of the file from SharePoint, then add that copy in the card's Revise box under Add a document to work from.";
  // A request a run cannot start: no source to rebuild from, no document it can read, and the
  // only file on SharePoint.
  function sharePointOnly(r) {
    var srcs = sourceList(r);
    if (r.rebuild_from) return false;
    if (srcs.some(function (x) { return (x.text && String(x.text).trim()) || (x.url && !isSharePoint(x.url)); })) return false;
    return isSharePoint(r.url) || srcs.some(function (x) { return isSharePoint(x.url); });
  }
  function say(text, isErr) { state.message = text; state.msgErr = !!isErr; state.msgFor = null; state.retryFor = null; }
  // A card's own action answers on that card, where the person is looking (Sam, 2026-11-05).
  function sayOn(id, text, isErr) { say(text, isErr); state.msgFor = id; }
  // What stops Start shows beside Start (Sam, 2026-12-12: his error showed at the foot of the page, by Find a document).
  var PANEL_MSG = "lc-panel";
  function sayPanel(text) { say(text, true); state.msgFor = PANEL_MSG; }
  function statusWord(r) { return r.status ? STATUS[r.status] || r.status : "Not set"; }
  function seenWord(r) { return r.seen_by ? SEEN[r.seen_by] || r.seen_by : "Not set"; }
  // The S801 columns are there once a read row carries template_use (the migration adds it beside All Colleges); until
  // then the new choices stay hidden, so nothing is sent that the table would refuse.
  function s801Ready() {
    return (state.rows || []).some(function (r) { return r && Object.prototype.hasOwnProperty.call(r, "template_use"); });
  }
  // The Seen by choices every form shares; All Colleges once the migration has applied, or on a record that holds it.
  function seenChoices(cur) {
    return SEEN_ORDER.filter(function (k) { return k !== "all_colleges" || s801Ready() || cur === k; })
      .map(function (k) { return [k, SEEN[k]]; });
  }
  function seenOptions(cur, unsetWord) {
    return (unsetWord ? opt("", unsetWord, cur || "") : "") + seenChoices(cur).map(function (x) { return opt(x[0], x[1], cur); }).join("");
  }
  // The newest draft of a piece (Sam, 2026-12-12, items 1 and 2: "the open new draft opened the old one and no other
  // open draft buttons opened the new ver"; "clicking on library doc name should open the most recent draft"). One
  // answer every open control reads: a draft on the record (ready or approved, not yet published) is newer than the
  // page; while changes are being drafted, the draft they build on is; otherwise the page itself.
  function newestDraft(r) {
    var g = (r && r.regen) || {}, rs = regenState(r);
    if ((rs === "ready" || rs === "approved") && (g.draft_id || g.draft_url)) return g.draft_id ? { draft: g.draft_id } : { url: g.draft_url };
    if (rs === "waiting" && (g.based_on_draft || g.based_on_url)) return g.based_on_draft ? { draft: g.based_on_draft } : { url: g.based_on_url };
    return r && r.url ? { url: r.url, page: true } : null;
  }
  // Who a piece is made for, in words: the type (or the typed Other category) and the name.
  function forKindWord(r) { return r.for_kind === "other" ? (r.for_category || "Other") : (FOR_KIND[r.for_kind] || r.for_kind || ""); }
  function forLine(r) {
    if (!r || !r.for_kind) return "";
    return "Made for " + forKindWord(r) + (r.for_name ? " \u00b7 For " + r.for_name : "");
  }
  // The slug a college's CPL Opportunity pair carries (cpl-opportunity-<college>-visual
  // and -workbook, as the first twelve were filed), so a second Make is refused by the
  // table's unique slug rather than filed twice.
  // The knowledge rule (Sam, Open Asks Sheet 121 card 1, 2026-10-23: fold-rule): a piece
  // whose substance is knowledge gets a note in the public CPL Knowledge Base through
  // its curation pipeline, and the record links it; a deck, a film or a data piece
  // does not. A typed note says knowledge on its own.
  function knowledgeValue(sel, note) { return note ? true : sel === "yes" ? true : sel === "no" ? false : null; }
  function knowledgeCell(r) {
    if (r.knowledge === true) {
      return r.kb_note
        ? "Its substance is knowledge; KB note " + (/^https:\/\//.test(r.kb_note)
          ? '<a href="' + esc(r.kb_note) + '" target="_blank" rel="noopener">' + esc(r.kb_note) + "</a>"
          : "<code>" + esc(r.kb_note) + "</code>")
        : esc("Its substance is knowledge and no KB note links it yet: promote it through the curation pipeline, then link the note with Edit.");
    }
    if (r.knowledge === false) return esc("A deck, video or data piece; no KB note needed.");
    return esc("Not set. Say with Edit whether this piece's substance is knowledge.");
  }
  function knowledgeFields(p, r) {
    var k = r && r.knowledge === true ? "yes" : r && r.knowledge === false ? "no" : "";
    return '<div class="lib-field"><label for="' + p + '-knowledge">Knowledge</label><select id="' + p + '-knowledge">' +
      opt("", "Not set", k) + opt("yes", "Yes, its substance is knowledge", k) + opt("no", "No, a deck, video or data piece", k) + "</select>" +
      '<span class="lib-hint">' + esc(KB_WHY) + "</span></div>" +
      '<div class="lib-field wide"><label for="' + p + '-kbnote">KB note</label><input id="' + p + '-kbnote" type="text" maxlength="300" value="' + esc((r && r.kb_note) || "") +
      '" placeholder="The note\'s path in cpl-knowledge-base, or its link"><span class="lib-hint">' + esc(KB_NOTE_WHY) + "</span></div>";
  }
  var KB_HASH = "#library/knowledge-base";
  // Three views, each with an address (every view has one, 2026-11-04): the List (#library, the default, as every Commons
  // List opens first), the Cards (#library/cards) and the Knowledge Base (#library/knowledge-base).
  function viewFromHash() {
    var h = (window.location.hash || "").replace(/^#/, "").split("/");
    if (h[0] === "knowledge-base" || (h[0] === "library" && h[1] === "knowledge-base")) return "kb";
    return h[0] === "library" && h[1] === "cards" ? "cards" : "list";
  }
  function viewHash(v) { return v === "kb" ? KB_HASH : v === "cards" ? "#library/cards" : "#library"; }
  // A piece has an address of its own, #library/piece/<id> (Sam, 2026-12-10: "i published the new exhibit guide view to
  // the private library but don't see how to share a link with the team"). The record's id names it, since a slug can
  // change in its Details; a slug in the address opens the piece too. It opens the List with the piece in the bar.
  function draftFromHash() {
    var h = (window.location.hash || "").replace(/^#/, "").split("/");
    return h[0] === "library" && h[1] === "piece" && !!h[2] && h[3] === "draft";
  }
  function pieceFromHash() {
    var h = (window.location.hash || "").replace(/^#/, "").split("/");
    if (h[0] !== "library" || h[1] !== "piece" || !h[2]) return null;
    try { return decodeURIComponent(h[2]); } catch (e) { return h[2]; }
  }
  function pieceHash(r) { return "#library/piece/" + encodeURIComponent(r.id); }
  function openArrival() {
    var key = state.arrivePiece;
    if (!key || !state.rows) return;
    state.arrivePiece = null;
    var r = state.rows.filter(function (x) { return x.id === key || (x.slug && x.slug === key); })[0];
    // #library/piece/<id>/draft opens the piece's newest draft (item 4); a piece with no draft opens its Details.
    var dr = state.arriveDraft && r ? newestDraft(r) : null;
    state.arriveDraft = false;
    if (r && dr && dr.draft) { openDraft(dr.draft, r.id); return; }
    if (r) openBar(r.id, "view");
    else say("The link names a piece that is not in the Library now; it may have been retired. The list below shows every piece.");
  }
  function setView(v, writeHash) {
    state.view = v === "kb" || v === "cards" ? v : "list";
    if (writeHash) { try { window.history.replaceState(null, "", viewHash(state.view)); } catch (e) { /* a sandboxed frame */ } }
    render();
  }
  if (window.CPL_SESSION && window.CPL_SESSION.viewAddress) window.CPL_SESSION.viewAddress("library", function () {
    var r = state.bar && byId(state.bar.id);
    return (r ? (inDraftView(r) ? draftHash(r) : pieceHash(r)) : viewHash(state.view)).replace(/^#/, "");
  });
  function collegeSlug(name) {
    return String(name || "").toLowerCase().replace(/\s+college$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "college";
  }
  // The duplicate check on a new piece (COBIx relaying Sam, 2026-11-18): a piece already in the Library is a
  // duplicate only when its working title and its occasion both match; the same college alone is not one.
  function normOccasion(o) { return String(o || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
  function isPairTitle(title, college) {
    var t = normTitle(title);
    return !!t && (t === normTitle(college + ": CPL Opportunity Analysis") || t === normTitle(college + ": CPL Opportunity Analysis (workbook)"));
  }
  function duplicateOf(title, occasion) {
    var t = normTitle(title), o = normOccasion(occasion);
    if (!t) return null;
    var hits = (state.rows || []).filter(function (r) { return !r.retired_at && normTitle(r.title) === t && normOccasion(r.occasion) === o; });
    return hits[0] || null;
  }
  // A duplicate is a warning with three ways on, never a refusal: open the piece, add this as a new version of it,
  // or start a separate piece anyway, which takes its own slug.
  function askDuplicate(r) {
    state.busy = false; state.dupOk = null;
    state.dupAsk = { id: r.id, title: r.title, occasion: r.occasion || "" };
    say(""); render();
    var b = document.getElementById("lib-dup-open"); if (b) b.focus();
  }
  function dupAskHtml() {
    var d = state.dupAsk;
    if (!d || !byId(d.id)) return "";
    return '<div class="lib-dup" id="lib-dup" role="group" aria-labelledby="lib-dup-h"><p class="lib-line" id="lib-dup-h">' +
      "<b>" + esc(d.title) + "</b> is already in the Library" + (d.occasion ? ", for " + esc(d.occasion) : "") + ". What would you like to do?</p>" +
      '<p class="lib-dupacts"><button type="button" class="lib-btn" id="lib-dup-open" data-dupopen="' + esc(d.id) + '">Open ' + esc(d.title) + "</button> " +
      '<button type="button" class="lib-btn" id="lib-dup-ver" data-dupver="' + esc(d.id) + '">Add this as a new version of it</button> ' +
      '<button type="button" class="lib-btn" id="lib-dup-go" data-dupgo="1">Start a separate piece anyway</button></p></div>';
  }
  function byId(id) {
    var rows = state.rows || [];
    for (var i = 0; i < rows.length; i++) if (rows[i].id === id) return rows[i];
    return null;
  }

  // ── CSS (injected once; tokens only) ────────────────────────────────────────
  // The Team Library hero's rules (the mock Sam approved, 2026-12-11), named so the stories manager's preview can draw
  // the same hero: cpl_stories.js keeps a copy, and tests/cpl_stories_preview.test.js fails the moment the two differ.
  var HERO_CSS = [
    "#lib-teamhero{position:relative;display:grid;grid-template-columns:58% 42%;grid-template-areas:'text photo' 'sig photo';grid-template-rows:auto 1fr;" +
      "min-height:clamp(380px,30vw,520px);margin:0 0 18px;border-radius:8px;z-index:1;" +
      "background:radial-gradient(circle at 54% 55%,var(--lib-glow),var(--lib-glow-0) 32%),linear-gradient(90deg,var(--lib-wash-top) 0%,var(--lib-wash-top) 51%,var(--lib-page) 72%,var(--lib-hero-end) 100%);}",
    "#lib-teamhero .lib-hero-text{grid-area:text;padding:clamp(28px,4vw,56px) clamp(16px,4vw,40px) 0;align-self:end;}",
    "#lib-teamhero .lib-hero-title{margin:0;font-family:Georgia,'Times New Roman',serif;font-weight:700;color:var(--lib-hero-title);font-size:clamp(2.6rem,1.6rem + 3.4vw,4.1rem);line-height:.98;letter-spacing:-.035em;text-wrap:balance;}",
    "#lib-teamhero .lib-hero-photo{grid-area:photo;position:relative;min-height:100%;}",
    // The hero clips nothing (Sam, 2026-12-12: "Signature is cutoff on bottom--either move it up or have it overlay the
    // section below"): the mark hangs past the hero's lower edge over the section below, and the hero stacks above
    // that section. Each photo keeps the hero's rounded right corners on its own clip.
    "#lib-teamhero .lib-slide{position:absolute;inset:0;overflow:hidden;border-radius:0 8px 8px 0;clip-path:ellipse(67% 60% at 75% 50%);opacity:0;transition:opacity 1.2s ease;}",
    "#lib-teamhero .lib-slide.on{opacity:1;}",
    "#lib-teamhero .lib-slide img{width:100%;height:100%;display:block;object-fit:cover;object-position:var(--dx,50%) var(--dy,30%);transform:scale(var(--ds,1));transform-origin:var(--do,50% 50%);}",
    "#lib-teamhero .lib-slide.contain img{object-fit:contain;object-position:100% 0%;}",
    // A story framed in the manager with Show the whole photo (S822): the photo whole, over a soft blurred copy of itself.
    "#lib-teamhero .lib-slide.fit img{position:relative;object-fit:contain;}",
    "#lib-teamhero .lib-slide.fit img.sh-back{position:absolute;inset:0;object-fit:cover;object-position:50% 50%;transform:scale(1.15);transform-origin:50% 50%;filter:blur(18px) brightness(.8);}",
    "#lib-teamhero .lib-slide.bg-black{background:var(--lib-photo-fill-black);}",
    "#lib-teamhero .lib-slide.bg-kevin{background:var(--lib-photo-fill-kevin);}",
    "#lib-teamhero .lib-hero-pause{position:absolute;z-index:4;right:16px;bottom:16px;min-height:28px;padding:3px 12px;border:0;border-radius:999px;background:var(--lib-chip);color:var(--lib-sig-head);" +
      "font:inherit;font-size:.86rem;text-decoration:underline;text-underline-offset:3px;cursor:pointer;}",
    "#lib-teamhero .lib-hero-pause:focus-visible{outline:2px solid var(--focus-ring);outline-offset:2px;}",
    "#lib-teamhero .lib-sig{grid-area:sig;position:relative;z-index:1;align-self:end;justify-self:end;max-width:34rem;text-align:right;margin-right:max(-44px,-4.4%);" +
      "padding:14px 0 40px clamp(16px,4vw,40px);display:grid;gap:4px;font-family:Georgia,'Times New Roman',serif;}",
    "#lib-teamhero .lib-sig p{margin:0;}",
    "#lib-teamhero .lib-sig .nm{font-size:clamp(1.6rem,1.2rem + 1.2vw,2.3rem);font-weight:700;color:var(--lib-sig-name);line-height:1.05;}",
    "#lib-teamhero .lib-sig .cap{font-size:16px;color:var(--lib-sig-cap);}",
    "#lib-teamhero .lib-sig .hd{font-size:18px;font-style:italic;color:var(--lib-sig-head);}",
    // A story's college logo below the headline (2026-12-15), the rule library/story_hero.js holds for the public heroes.
    "#lib-teamhero .lib-sig .sh-logo{display:block;justify-self:end;height:auto;width:auto;max-height:clamp(40px,2rem + 1.4vw,56px);max-width:min(16rem,100%);" +
      "object-fit:contain;margin-top:4px;padding:var(--lib-logo-pad);border-radius:4px;background:var(--lib-logo-plate);}",
    // The mark sits on the photo's lower edge, on the side nearest the story; its halo is its own, never a box or a fade.
    "#lib-teamhero .lib-markwrap{position:absolute;z-index:3;left:20%;bottom:-22px;pointer-events:none;" +
      "filter:drop-shadow(0 0 2px var(--lib-sig-glow)) drop-shadow(0 0 7px var(--lib-sig-glow)) drop-shadow(0 0 14px var(--lib-sig-glow));}",
    "#lib-teamhero .lib-mark{display:block;width:clamp(200px,19vw,280px);aspect-ratio:1600/484;background:var(--lib-sig-mark);" +
      "-webkit-mask:var(--sigmask) no-repeat center/contain;mask:var(--sigmask) no-repeat center/contain;transform:rotate(-2deg);}",
    "@media (max-width:760px){#lib-teamhero{grid-template-columns:minmax(0,1fr);grid-template-areas:'text' 'photo' 'sig';grid-template-rows:auto 200px auto;min-height:0;}" +
      "#lib-teamhero .lib-hero-text{padding:24px clamp(16px,4vw,40px) 18px;}#lib-teamhero .lib-hero-photo{min-height:200px;}#lib-teamhero .lib-slide{border-radius:0;}" +
      "#lib-teamhero .lib-markwrap{left:16px;bottom:-18px;}#lib-teamhero .lib-mark{width:190px;}" +
      "#lib-teamhero .lib-sig{align-self:start;justify-self:stretch;text-align:left;margin:0;max-width:none;padding:24px clamp(16px,4vw,40px);}#lib-teamhero .lib-sig .sh-logo{justify-self:start;}" +
      "#lib-teamhero .lib-slide img{object-position:var(--dx,50%) var(--py,var(--dy,30%));transform:scale(var(--ps,var(--ds,1)));transform-origin:var(--po,var(--do,50% 50%));}}",
    "@media (prefers-reduced-motion:reduce){#lib-teamhero .lib-slide{transition:none;}#lib-teamhero .lib-hero-pause{display:none;}}"
  ];
  function ensureCss() {
    if (document.getElementById("lib-css")) return;
    var R = "#" + ROOT_ID;
    var css = [
      R + "{text-align:left;color:var(--text-body);}",
      // The List and its side panel share one height and one type (Sam, 2026-11-25: "the libraries sidebar should be
      // same height as the listview and use same font type and size. height should be optimized to window hight").
      // fitList() measures where the List starts and sets --lib-fill-h so both end at the window's foot; each scrolls
      // inside itself. Below 900px the panel covers the view as before (commons_list.js), so the rule stops there.
      R + "{--lib-row-font:.75rem;--lib-row-lh:1.3;}",
      R + " .libl-table{font-size:var(--lib-row-font);line-height:var(--lib-row-lh);}",
      R + " .libl-panel .libl-pbody{font-family:inherit;font-size:var(--lib-row-font);line-height:var(--lib-row-lh);}",
      R + " .libl-panel .libl-pbody :is(p,li,dt,dd,span,a,b,button,label,input,textarea,select,code,td,th,summary){font-size:inherit;}",
      "@media (min-width: 901px){" +
        R + " .libl-wrap{max-height:var(--lib-fill-h,calc(100dvh - 160px));}" +
        R + " .libl-split{align-items:stretch;}" +
        R + " .libl-split > .libl-wrap," + R + " .libl-split > .libl-panel{box-sizing:border-box;height:var(--lib-fill-h,calc(100dvh - 160px));max-height:var(--lib-fill-h,calc(100dvh - 160px));}" +
        R + " .libl-split > .libl-panel{position:relative;top:auto;}" +
      "}",
      // View tabs (Sam's mock, 2026-12-02): real tabs in the Chancellor's Office muted gold, the selected one deeper with
      // a cobalt top accent; dark blue words, normal weight, no underline.
      R + " .lib-views{display:flex;flex-wrap:wrap;align-items:flex-end;gap:4px;margin:0 0 12px;border-bottom:1px solid var(--border);}",
      // The view tabs are plain words, no gold (Sam, 2026-12-11: "Yes lose the gold"): the resting ones underlined in the
      // body ink, the selected one in seal-blue text, bold, with a cobalt bar under it and aria-pressed, so more than color shows it.
      R + " .lib-views button{position:relative;margin:0 0 -1px;padding:6px 10px;min-height:24px;font:inherit;font-weight:400;color:var(--text-body);" +
        "text-decoration:underline;text-underline-offset:3px;cursor:pointer;background:transparent;border:0;border-bottom:3px solid transparent;border-radius:0;}",
      R + " .lib-views button[aria-pressed='true']{color:var(--seal-blue-text);font-weight:700;text-decoration:none;border-bottom-color:var(--cobalt);}",
      R + " .lib-views button:focus-visible{outline:2px solid var(--focus-ring);outline-offset:2px;}",
      R + " .lib-memlink{align-self:center;display:inline-flex;align-items:center;min-height:24px;margin:0 0 4px 12px;color:var(--accent-link);text-decoration:none;}",
      R + " .lib-memlink:hover," + R + " .lib-memlink:focus-visible{text-decoration:underline;}",
      R + " h2.lib-h.lib-top{font-size:32px;line-height:1.2;margin:0 0 12px;}",
      R + " h2.lib-h{font-family:'Playfair Display',Georgia,serif;font-weight:700;color:var(--text-strong);font-size:1.25rem;line-height:1.25;margin:0;text-wrap:balance;}",
      // Compact count boxes (Sam, 2026-10-29: "you can shrink these metric boxes to save real
      // estate"): the count and its words on one line, two groups side by side.
      R + " .lib-attention{display:flex;flex-wrap:wrap;gap:8px 28px;margin:0 0 16px;}",
      R + " .lib-flaggroup{display:grid;gap:6px;min-width:0;}",
      R + " .lib-flaggroup h2.lib-h{font-size:1rem;}",
      R + " .lib-flagrow{display:flex;flex-wrap:wrap;gap:6px;}",
      R + " .lib-flag{display:inline-flex;align-items:baseline;gap:6px;text-align:left;min-height:32px;padding:4px 10px;border:1px solid var(--border-strong);border-radius:6px;background:var(--surface-opaque);color:var(--text-body);font:inherit;cursor:pointer;flex:0 1 auto;min-width:0;}",
      R + " .lib-flag[disabled]{cursor:default;opacity:1;color:var(--text-muted);}",
      R + " .lib-flag:hover{background:var(--surface-subtle);}",
      R + " .lib-flag[aria-pressed=\"true\"]{border-color:var(--cobalt);box-shadow:inset 0 0 0 1px var(--cobalt);}",
      R + " .lib-flag .n{font-family:'Playfair Display',Georgia,serif;font-weight:700;font-size:1.1rem;line-height:1;color:var(--crimson);font-variant-numeric:tabular-nums;}",
      R + " .lib-flag.rem .n{color:var(--text-strong);}",
      R + " .lib-flag .w{font-size:.88rem;}",
      R + " .lib-clear{color:var(--text-muted);margin:0;font-size:.95rem;}",
      R + " .lib-controls{display:flex;flex-wrap:wrap;align-items:end;gap:12px 16px;padding:14px 0 16px;border-top:1px solid var(--border);border-bottom:1px solid var(--border);}",
      R + " .lib-field{display:grid;gap:4px;min-width:0;}",
      R + " .lib-field.grow{flex:1 1 240px;}",
      R + " .lib-field textarea{font:inherit;color:var(--text-body);background:var(--surface-opaque);border:1px solid var(--border-strong);border-radius:6px;padding:7px 10px;width:100%;min-height:96px;resize:vertical;box-sizing:border-box;}",
      R + " .lib-hint{margin:2px 0 0;color:var(--text-muted);font-size:.84rem;}",
      R + " .lib-field label," + R + " .lib-seglabel{font-size:.76rem;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--text-muted);}",
      R + " input[type=search]," + R + " input[type=url]," + R + " input[type=text]," + R + " select{font:inherit;color:var(--text-body);background:var(--surface-opaque);border:1px solid var(--border-strong);border-radius:6px;padding:7px 10px;min-height:36px;width:100%;}",
      R + " .lib-seg{display:inline-flex;flex-wrap:wrap;border:1px solid var(--border-strong);border-radius:6px;overflow:hidden;}",
      R + " .lib-seg button{font:inherit;font-size:.92rem;background:var(--surface-opaque);color:var(--text-body);border:0;border-right:1px solid var(--border);padding:6px 12px;min-height:36px;cursor:pointer;}",
      R + " .lib-seg button:last-child{border-right:0;}",
      R + " .lib-seg button[aria-pressed=\"true\"]{background:var(--cobalt);color:var(--on-accent);font-weight:600;}",
      R + " .lib-btn{display:inline-flex;align-items:center;justify-content:center;min-height:36px;padding:6px 14px;border-radius:6px;border:1px solid var(--border-strong);background:var(--surface-opaque);color:var(--cobalt);font:inherit;font-weight:600;font-size:.92rem;text-decoration:none;cursor:pointer;white-space:nowrap;}",
      R + " .lib-btn:hover{background:var(--surface-subtle);}",
      R + " .lib-resume:focus-within{outline:2px solid var(--cobalt);outline-offset:2px;}",
      R + " .lib-btn.primary{background:var(--cobalt);border-color:var(--cobalt);color:var(--on-accent);}",
      R + " .lib-btn.primary:hover{background:var(--btn-primary-hover);border-color:var(--btn-primary-hover);}",
      R + " .lib-btn[disabled]{opacity:.6;cursor:default;}",
      R + " .lib-pubsum{color:var(--text-muted);}",
      R + " .lib-pubwarn{color:var(--text-body);font-weight:600;}",
      R + " .lib-drafts{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;margin:6px 0 8px;}" + R + " .lib-draftcur{font-weight:600;color:var(--text-body);}",
      R + " .lib-exportsaid{margin:4px 0 0;}" + R + " .lib-exportsaid:empty{display:none;}" + R + " .lib-exportsaid.err{color:var(--red-alert);}",
      // The team-only lock: the plain line where the publish buttons would be, and the confirmation in Details.
      R + " .lib-teamonly{margin:6px 0;color:var(--text-body);font-weight:600;}",
      R + " .lib-lockask{margin:6px 0 0;}",
      R + " .lib-lockq{margin:10px 0;}",
      R + " .lib-confirm{color:var(--text-strong);font-weight:600;}",
      R + " .lib-tpls{margin:.5rem 0;}",
      R + " .lib-check{display:flex;gap:8px;align-items:center;}",
      R + " .lib-line{margin:10px 0 0;color:var(--text-muted);font-size:.9rem;}",
      R + " .lib-msg{margin:10px 0 0;font-weight:600;font-size:.92rem;color:var(--hunter);}",
      R + " .lib-msg.err{color:var(--crimson);}",
      R + " .lib-dup{margin:10px 0 0;padding:10px 12px;border-left:3px solid var(--seal-blue);}",
      R + " .lib-dupacts{margin:6px 0 0;display:flex;flex-wrap:wrap;gap:8px 16px;}",
      R + " .lib-form{margin:14px 0 6px;padding:16px;border:1px solid var(--border-strong);border-radius:8px;background:var(--surface-opaque);}",
      R + " .lib-form p{margin:4px 0 12px;color:var(--text-muted);font-size:.92rem;}",
      R + " .lib-grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));}",
      R + " .lib-grid .wide{grid-column:1/-1;}",
      R + " .lib-actions-row{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;align-items:center;}",
      R + " .lib-group{margin-top:24px;}",
      R + " .lib-ghead{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;margin-bottom:10px;}",
      R + " .lib-ghead .count{color:var(--text-muted);font-size:.9rem;}",
      R + " .lib-items{display:grid;gap:10px;}",
      R + " .lib-item.has-thumb{grid-template-columns:176px minmax(0,1fr) auto;}",
      R + " .lib-size{font-family:inherit;font-size:.92rem;font-weight:400;color:var(--text-muted);white-space:nowrap;margin-left:8px;}",
      R + " .lib-kwline{display:flex;align-items:center;gap:10px;}" + R + " .lib-kwline input{flex:1 1 auto;min-width:0;}",
      R + " .lib-word{display:inline-flex;align-items:center;min-height:24px;padding:0 2px;background:none;border:0;font:inherit;font-weight:600;font-size:.95rem;color:var(--cobalt);text-decoration:underline;text-underline-offset:3px;cursor:pointer;text-align:left;white-space:nowrap;}",
      R + " .lib-word:hover{text-decoration-thickness:2px;}",
      R + " .lib-word:focus-visible{outline:2px solid var(--cobalt);outline-offset:2px;}",
      R + " .lib-word.lead{font-weight:700;font-size:1.05rem;}",
      R + " .lib-word[disabled]{color:var(--text-muted);cursor:default;}",
      // The List's title opens the piece itself (Sam, issue 4456): an underlined word in the title's weight.
      R + " .lib-tbtn{display:inline-block;min-height:24px;padding:0;background:none;border:0;font:inherit;font-weight:700;color:var(--accent-link);text-decoration:underline;text-underline-offset:3px;cursor:pointer;text-align:left;}",
      R + " .lib-tbtn:hover{text-decoration-thickness:2px;}",
      R + " .lib-tbtn:focus-visible{outline:2px solid var(--cobalt);outline-offset:2px;}",
      R + " .lib-other{display:grid;gap:6px;}",
      R + " .lib-state{margin:12px 0 0;padding-top:12px;border-top:1px solid var(--border);display:grid;gap:8px;}",
      R + " .lib-state:focus{outline:none;}",
      R + " .lib-state .now{margin:0;font-weight:600;color:var(--text-strong);}",
      R + " .lib-state .why{margin:0;color:var(--text-muted);font-size:.92rem;}",
      R + " .lib-next{display:flex;flex-wrap:wrap;gap:6px 22px;align-items:baseline;}",
      R + " .lib-next form{display:inline-flex;flex-wrap:wrap;gap:6px 10px;align-items:baseline;margin:0;}",
      R + " .lib-next input{font:inherit;padding:4px 8px;border:1px solid var(--border-strong);border-radius:6px;background:var(--surface-opaque);color:var(--text-body);}",
      R + " .lib-pics{display:grid;gap:8px;}",
      R + " .lib-piclist{list-style:none;margin:0;padding:0;display:grid;gap:16px;}",
      R + " .lib-pic{display:grid;gap:8px;padding:12px;border:1px solid var(--border);border-radius:8px;background:var(--surface-subtle);}",
      R + " .lib-pic p{margin:0;}",
      R + " .lib-pic.out img{opacity:.35;}",
      R + " .lib-picwrap{position:relative;justify-self:start;max-width:100%;touch-action:none;}",
      R + " .lib-picwrap img{display:block;max-width:100%;height:auto;border:1px solid var(--border);}",
      R + " .lib-picsize{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;}",
      R + " .lib-picsize input{width:min(220px,100%);accent-color:var(--cobalt);}",
      R + " .lib-picsize output{min-width:4ch;color:var(--text-muted);font-variant-numeric:tabular-nums;}",
      R + " .lib-picbox{position:absolute;border:2px dashed var(--cobalt);background:color-mix(in srgb,var(--cobalt) 18%,transparent);pointer-events:none;}",
      R + " .lib-picnums{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;}",
      R + " .lib-cbox,.lib-changed{padding:14px;border:1px solid var(--border);border-radius:8px;background:var(--surface-subtle);display:grid;gap:10px;}",
      R + " .lib-cbox h4,.lib-changed h4{margin:0;font-family:'Playfair Display',Georgia,serif;font-size:1.08rem;color:var(--text-strong);}",
      R + " .lib-cbox p,.lib-changed p{margin:0;}",
      R + " .lib-cbox textarea,.lib-cbox input[type=url],.lib-cbox input[type=text]{width:100%;box-sizing:border-box;}",
      R + " .lib-pair{display:grid;grid-template-columns:44px minmax(0,1fr);gap:2px 10px;font-size:.92rem;}",
      R + " .lib-pair b{color:var(--text-muted);font-weight:600;}",
      R + " .lib-pair span{overflow-wrap:anywhere;}",
      R + " .lib-fix{color:var(--crimson);}",
      R + " .lib-recacts{display:flex;flex-wrap:wrap;gap:6px 22px;margin:0 0 10px;}",
      R + " .lib-boxfold{margin:14px 0;}",
      R + " .lib-details dd a{display:inline-flex;align-items:center;min-height:24px;}",
      // Start a New Document is a real button: the next step takes real focus (Sam, 2026-12-13: "I want to use typical
      // buttons for the action items that need the real focus to take the next step").
      R + " .lib-boxfold>summary{cursor:pointer;display:inline-flex;align-items:center;min-height:44px;padding:8px 20px;border:1px solid var(--lib-primary-edge);border-radius:6px;background:var(--lib-primary);color:var(--lib-on-primary);font-weight:600;text-decoration:none;list-style:none;}",
      R + " .lib-boxfold>summary::-webkit-details-marker{display:none;}",
      R + " .lib-boxfold>summary:hover{background:var(--lib-primary-hover);}",
      R + " .lib-boxfold>summary:focus-visible{outline:2px solid var(--cobalt);outline-offset:2px;}",
      R + " .lib-boxfold[open]>summary{margin-bottom:12px;}",
      // More about it: the new piece's optional fields, folded in the panel (2026-11-06).
      R + " .lib-more{margin:10px 0 4px;}",
      R + " .lib-more>summary{cursor:pointer;font-weight:600;color:var(--cobalt);text-decoration:underline;text-underline-offset:3px;min-height:24px;}",
      R + " .lib-more>summary:focus-visible{outline:2px solid var(--cobalt);outline-offset:2px;}",
      R + " .lib-acts .lib-word{justify-content:flex-start;}",
      R + " .lib-item{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 18px;padding:14px;background:var(--surface-opaque);border:1px solid var(--border);border-radius:8px;}",
      R + " .lib-thumb{width:176px;aspect-ratio:16/10;max-width:100%;border-radius:6px;overflow:hidden;border:1px solid var(--border);background:var(--surface-muted);}",
      R + " .lib-thumb img{width:100%;height:100%;object-fit:cover;object-position:center;display:block;}",
      R + " .lib-tile{height:100%;display:grid;align-content:center;justify-items:start;gap:2px;padding:10px 14px;background:var(--surface-subtle);}",
      R + " .lib-tile .big{font-family:'Playfair Display',Georgia,serif;font-weight:700;font-size:1.9rem;line-height:1;color:var(--text-strong);font-variant-numeric:tabular-nums;overflow-wrap:anywhere;}",
      R + " .lib-tile .unit{color:var(--text-muted);font-size:.88rem;}",
      R + " .lib-tile .type{margin-top:6px;font-size:.72rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--seal-blue-text,var(--seal-blue));}",
      R + " .lib-tile.none{background:var(--surface-opaque);}",
      R + " .lib-tile.none .big{font-size:1.15rem;color:var(--crimson);}",
      R + " .lib-body{min-width:0;display:grid;gap:4px;align-content:start;}",
      R + " .lib-kicker{margin:0;font-size:.76rem;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--text-muted);font-variant-numeric:tabular-nums;}",
      R + " h3.lib-title{margin:0;font-family:'Playfair Display',Georgia,serif;font-weight:700;font-size:1.15rem;line-height:1.25;color:var(--text-strong);text-wrap:balance;overflow-wrap:anywhere;}",
      R + " .lib-summary{margin:0;font-size:.95rem;}",
      R + " .lib-for{margin:0;font-size:.92rem;color:var(--text-body);}",
      R + " .lib-for b{font-weight:600;color:var(--text-strong);}",
      R + " .lib-chips{list-style:none;margin:4px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px;}",
      // A status is a plain label, never a pill that reads as a control (Sam, issue 4456, Dec 9, 2026): no border, no fill,
      // no pointer; the labels run as one line split by a middle dot.
      R + " .lib-chips{gap:0 6px;}",
      R + " .lib-chip{font-size:.85rem;font-weight:400;padding:0;border:0;border-radius:0;color:var(--text-muted);background:none;cursor:default;}",
      R + " .lib-chip + .lib-chip::before{content:'\\00B7';margin-right:6px;color:var(--text-muted);}",
      R + " .lib-chip.unset{font-style:italic;}",
      R + " .lib-flags{margin:4px 0 0;padding:0;list-style:none;display:flex;flex-wrap:wrap;gap:4px 14px;}",
      R + " .lib-flags li{color:var(--crimson);font-weight:600;font-size:.88rem;}",
      R + " .lib-acts{display:flex;flex-direction:column;gap:8px;align-items:stretch;}",
      R + " .lib-copyslot:empty{display:none;}",
      R + " .lib-details{grid-column:1/-1;margin-top:8px;padding-top:12px;border-top:1px solid var(--border);}",
      R + " .lib-details dl{margin:0;display:grid;grid-template-columns:minmax(150px,220px) minmax(0,1fr);gap:8px 18px;}",
      R + " .lib-details dt{font-size:.78rem;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--text-muted);padding-top:2px;}",
      R + " .lib-details dd{margin:0;min-width:0;overflow-wrap:anywhere;}",
      R + " .lib-details code{font-size:.86em;background:var(--surface-subtle);padding:1px 4px;border-radius:4px;}",
      R + " .lib-details a{color:var(--cobalt);}",
      R + " .lib-vwrap{overflow-x:auto;}",
      R + " table.lib-versions{width:100%;border-collapse:collapse;table-layout:fixed;font-size:.92rem;}",
      R + " table.lib-versions th," + R + " table.lib-versions td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--border);vertical-align:top;overflow-wrap:anywhere;}",
      R + " table.lib-versions thead th{font-size:.74rem;letter-spacing:.05em;text-transform:uppercase;color:var(--text-muted);background:var(--surface-subtle);}",
      R + " .lib-empty{padding:28px 16px;text-align:center;color:var(--text-muted);border:1px dashed var(--border-strong);border-radius:8px;margin-top:20px;}",
      R + " .lib-form a{color:var(--cobalt);}",
      R + " .lib-dev{margin:18px 0 6px;display:grid;gap:10px;}",
      R + " .lib-devitem{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 18px;padding:14px;background:var(--surface-opaque);border:1px solid var(--border-strong);border-radius:8px;}",
      R + " .lib-devitem p{margin:2px 0 0;}",
      R + " ol.lib-steps{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px;counter-reset:lib-step;}",
      R + " ol.lib-steps li{counter-increment:lib-step;font-size:.8rem;font-weight:600;padding:2px 10px;border-radius:10px;border:1px solid var(--border);color:var(--text-muted);}",
      R + " ol.lib-steps li::before{content:counter(lib-step) \". \";}",
      R + " ol.lib-steps li.done{color:var(--text-body);}",
      R + " ol.lib-steps li.now{border-color:var(--cobalt);color:var(--cobalt);background:var(--surface-subtle);}",
      R + " .lib-progress{margin:10px 0 0;}",
      R + " .lib-progress .lib-bar{display:block;width:100%;max-width:var(--cpl-measure,none);height:6px;margin:8px 0 0;accent-color:var(--cobalt);}",
      "@media (prefers-reduced-motion:reduce){" + R + " .lib-progress .lib-bar{animation:none;}}",
      R + " textarea.lib-brief{width:100%;min-height:170px;margin-top:10px;font:inherit;font-size:.88rem;color:var(--text-body);background:var(--surface-subtle);border:1px solid var(--border-strong);border-radius:6px;padding:8px 10px;}",
      R + " .lib-vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;}",
      // Regenerate: the request's state under the card, and the documents a piece is built from.
      R + " .lib-regen{margin:10px 0 0;padding:8px 12px;border-left:3px solid var(--seal-blue);background:var(--surface-subtle);border-radius:0 6px 6px 0;}",
      R + " .lib-regen p{margin:0;color:var(--text-body);font-size:.92rem;}",
      R + " .lib-inline{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:8px;}",
      R + " .lib-inline label{font-size:.88rem;color:var(--text-muted);}",
      R + " .lib-inline input{font:inherit;color:var(--text-body);background:var(--surface-opaque);border:1px solid var(--border-strong);border-radius:6px;padding:5px 8px;min-width:0;}",
      R + " .lib-srcset{border:1px solid var(--border);border-radius:6px;padding:10px 12px;margin:0;}",
      R + " .lib-srcset legend{font-size:.76rem;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--text-muted);padding:0 4px;}",
      R + " .lib-srcs{margin:4px 0 8px;padding-left:1.2em;}",
      R + " .lib-srcs li{margin:2px 0;font-size:.92rem;}",
      R + " .lib-muted{color:var(--text-muted);}",
      "@media (max-width:560px){" + R + " .lib-devitem{grid-template-columns:minmax(0,1fr);}" + R + " .lib-devitem .lib-acts{flex-direction:row;flex-wrap:wrap;}}",
      R + " :focus-visible{outline:2px solid var(--focus-ring,var(--cobalt));outline-offset:2px;border-radius:4px;}",
      "@media (max-width:760px){" + R + " .lib-item{grid-template-columns:minmax(0,1fr);}" + R + " .lib-item.has-thumb{grid-template-columns:132px minmax(0,1fr);}" + R + " .lib-thumb{width:132px;}" + R + " .lib-acts{grid-column:1/-1;flex-direction:row;flex-wrap:wrap;}}",
      "@media (max-width:560px){" + R + " .lib-item,"+ R + " .lib-item.has-thumb{grid-template-columns:minmax(0,1fr);}" + R + " .lib-thumb{width:100%;max-width:320px;}" + R + " .lib-details dl{grid-template-columns:minmax(0,1fr);gap:2px 0;}" + R + " .lib-details dd{margin-bottom:8px;}" + R + " .lib-seg{width:100%;}" + R + " .lib-seg button{flex:1 1 auto;}}",
      // Create or Remediate a Document (Sam, 2026-10-28; mockup Version 20).
      R + " .lib-panel{display:grid;gap:12px;margin:16px 0 4px;padding:18px;background:var(--surface-opaque);border:1px solid var(--border);border-radius:8px;}",
      R + " .lib-panel h2.lib-h{margin:0;}",
      R + " .lib-drop{display:grid;gap:12px;padding:18px;border:2px dashed var(--border-strong);border-radius:8px;background:var(--surface-subtle);}",
      R + " .lib-drop.over,.lib-cbox.over{border-color:var(--cobalt);}",
      R + " [data-newdrop].over{outline:2px dashed var(--cobalt);outline-offset:4px;}",
      R + " .lib-state label.lib-word{cursor:pointer;}",
      R + " .lib-state label.lib-word:has(+ input:focus-visible){outline:2px solid var(--cobalt);outline-offset:2px;}",
      R + " .lib-dropline{margin:0;font-weight:600;color:var(--text-strong);}",
      R + " .lib-pick{justify-self:start;font-weight:600;color:var(--cobalt);text-decoration:underline;text-underline-offset:3px;cursor:pointer;min-height:24px;}",
      R + " #lc-file:focus-visible + *, .lib-pick:focus-within{outline:2px solid var(--cobalt);outline-offset:2px;}",
      R + " .lib-drop textarea,.lib-drop input[type=url],.lib-drop input[list]{width:100%;box-sizing:border-box;}",
      R + " .lib-piecepick{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:6px 16px;padding-bottom:10px;border-bottom:1px solid var(--border);}",
      R + " .lib-piecepick p{margin:0;}",
      R + " .lib-uses{display:grid;gap:6px;margin:0;padding:10px 14px;border:1px solid var(--border);border-radius:8px;}",
      R + " .lib-uses legend{font-weight:600;color:var(--text-strong);padding:0 4px;overflow-wrap:anywhere;}",
      R + " .lib-panelfoot{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;}",
      R + " .lib-panelfoot .lib-line{flex:1 1 320px;margin:0;}",
      R + " .lib-rem{display:grid;gap:14px;padding:18px;border:1px solid var(--border);border-radius:8px;background:var(--surface-opaque);}",
      R + " .lib-remhead{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:12px;}",
      R + " .lib-remhead .lib-title{overflow-wrap:anywhere;}",
      R + " .lib-remhead > div:first-child{flex:1 1 320px;min-width:0;}",
      R + " .lib-remcols{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px;}",
      // A deck's, document's or workbook's report stacks: Fixed for you is a few lines, so Needs
      // you takes the whole width (Sam, 2026-10-29: "use the full real estate for the side by
      // side of the items").
      R + " .lib-remcols.stack{grid-template-columns:minmax(0,1fr);gap:16px;}",
      R + " h4.lib-remh{margin:0 0 8px;font-family:'Playfair Display',Georgia,serif;font-size:1.05rem;color:var(--text-strong);}",
      R + " .lib-remchecks{margin:0;padding-left:1.1em;display:grid;gap:6px;}",
      R + " .lib-remneeds{list-style:none;margin:0;padding:0;display:grid;gap:12px;}",
      R + " .lib-remneed{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start;min-width:0;}",
      R + " .lib-remneed .lib-hint,.lib-remneed label{overflow-wrap:anywhere;}",
      R + " .lib-remneed .lib-field{flex:1 1 320px;min-width:0;}",
      // The draft shows whole ("fairly large so minimal scrolling is needed"): the box grows
      // to its words where the browser can, and starts four lines tall where it cannot.
      R + " .lib-remneed .lib-field textarea{min-height:6.5em;max-height:22em;field-sizing:content;}",
      // The slide a picture sits on, drawn from its plan (S517); its colors are the file's own.
      R + " .lib-remside{flex:0 0 auto;display:grid;gap:4px;justify-items:start;}",
      R + " .lib-remslide{position:relative;width:280px;max-width:100%;container-type:inline-size;overflow:hidden;border:1px solid var(--border);border-radius:4px;}",
      R + " .lib-rembig{flex:1 1 100%;min-width:0;}",
      R + " .lib-rembig .lib-remslide{width:100%;}",
      R + " .lib-remsh{position:absolute;box-sizing:border-box;overflow:hidden;margin:0;}",
      R + " img.lib-remsh{object-fit:cover;}",
      R + " .lib-remtx{display:flex;flex-direction:column;padding:.5cqw .9cqw;line-height:1.12;font-family:Calibri,Carlito,'Segoe UI',Arial,sans-serif;overflow-wrap:anywhere;}",
      R + " .lib-remtx.ctr{justify-content:center;}",
      R + " .lib-remtx.b{justify-content:flex-end;}",
      R + " .lib-remtx > span{display:block;}",
      R + " .lib-remobj{display:flex;align-items:center;justify-content:center;background:var(--surface-muted);color:var(--text-muted);font-size:5cqw;}",
      R + " .lib-remhit{border:2px solid var(--surface);outline:3px solid var(--focus-ring);outline-offset:0;}",
      // The slides an item names, small, under its words (S518); a crowded slide's wider, for its numbers.
      R + " .lib-remstrip{display:flex;flex-wrap:wrap;gap:10px 12px;list-style:none;margin:8px 0;padding:0;min-width:0;width:100%;}",
      R + " .lib-remstrip > li{display:grid;gap:2px;justify-items:start;width:200px;max-width:100%;margin:0;}",
      R + " .lib-remstrip.wide > li{width:360px;}",
      R + " .lib-remstrip .lib-remslide{width:100%;}",
      R + " .lib-remstrip .lib-remzoom[aria-expanded=true]{color:var(--text-strong);}",
      R + " .lib-remord{position:absolute;min-width:16px;height:16px;padding:0 3px;box-sizing:border-box;border-radius:8px;border:1px solid var(--border-strong);background:var(--surface);color:var(--text-strong);font:600 11px/14px system-ui,sans-serif;text-align:center;}",
      // Progress by kind of fix (Sam, 2026-10-29: "a simple progress bar at the top that showed
      // the different elements you're remediating"); the count says it in words beside the bar.
      // One bar, an equal part per kind of fix (Sam: "a single bar divided into remediation
      // task progress").
      R + " .lib-remprog{display:grid;gap:4px;}",
      R + " .lib-remprog p{margin:0;font-size:.9rem;font-weight:600;color:var(--text-strong);}",
      R + " .lib-remsegs{display:grid;column-gap:3px;row-gap:3px;}",
      R + " .lib-remprog .bar{grid-row:1;display:flex;height:10px;background:var(--surface-muted);border:1px solid var(--border-strong);overflow:hidden;}",
      R + " .lib-remprog .bar.first{border-radius:4px 0 0 4px;}",
      R + " .lib-remprog .bar.last{border-radius:0 4px 4px 0;}",
      R + " .lib-remprog .n{grid-row:2;justify-self:start;text-align:left;}",
      R + " .lib-remprog button.n{background:none;border:0;padding:0;min-height:24px;font:inherit;font-size:.8rem;line-height:1.2;color:var(--cobalt);text-decoration:underline;text-underline-offset:2px;cursor:pointer;}",
      R + " .lib-remprog .bar[data-remgoto]{cursor:pointer;}",
      "@media (max-width:560px){" + R + " .lib-remprog .n{grid-row:auto;grid-column:1/-1;}}",
      // Solid: fixed for you; striped: done by you; gray: left for you. The words say it too.
      R + " .lib-remprog .bar > .auto{display:block;height:100%;background:var(--green-progress);}",
      R + " .lib-remprog .bar > .you{display:block;height:100%;background:repeating-linear-gradient(135deg,var(--green-progress) 0 3px,var(--surface-opaque) 3px 5px);}",
      R + " .lib-remprog .n{font-size:.8rem;line-height:1.2;color:var(--text-muted);font-variant-numeric:tabular-nums;}",
      R + " .lib-remstd{text-transform:none;letter-spacing:0;font-weight:400;}",
      R + " .lib-remzoom{background:none;border:0;padding:0 2px;min-height:24px;font:inherit;font-size:.9rem;font-weight:600;color:var(--cobalt);text-decoration:underline;text-underline-offset:3px;cursor:pointer;}",
      R + " .lib-remneed p{margin:0;}",
      R + " .lib-remthumb{flex:0 0 140px;width:140px;height:96px;object-fit:contain;border-radius:4px;border:1px solid var(--border);background:var(--surface-muted);}",
      R + " span.lib-remthumb{display:flex;align-items:center;justify-content:center;font-size:.8rem;color:var(--text-muted);}",
      R + " .lib-remswatches{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0;}",
      R + " .lib-remswatch{display:inline-block;padding:4px 10px;border:1px solid var(--border);border-radius:4px;font-size:.9rem;}",
      // One card per project (Sam, 2026-10-28; mockup Version 20): a row per piece, its title the link.
      R + " .lib-projhead{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 14px;}",
      R + " .lib-projcount{font-size:.8rem;color:var(--text-muted);white-space:nowrap;}",
      R + " .lib-pieces{list-style:none;margin:6px 0 0;padding:0;border-top:1px solid var(--border);}",
      R + " .lib-piece{display:grid;gap:4px;padding:10px 0;border-bottom:1px solid var(--border);}",
      R + " .lib-piecehead{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:baseline;}",
      R + " .lib-piecename{flex:1 1 240px;min-width:0;overflow-wrap:anywhere;}",
      R + " .lib-piecename a,.lib-piecename b{font-weight:700;}",
      R + " .lib-piece .lib-chips{margin:0;flex:1 1 220px;}",
      R + " .lib-pieceacts{display:flex;flex-wrap:wrap;gap:6px 12px;}",
      R + " .lib-proj{grid-template-columns:minmax(0,1fr);}",
      // ── Sam's approved mock (2026-12-02) ──
      // One common size: all ordinary text is 13px; the Library title alone stays large. A remediation slide keeps the
      // sizes its own file drew.
      // One type style (the Team Library mock, Sam, 2026-12-13): 14px sans throughout the tab; only the Team Library
      // title, in the hero above the root, stays serif.
      R + "{font-size:var(--lib-fs);--lib-fs:14px;--lib-row-font:14px;--lib-row-lh:1.45;}",
      R + " :not(.lib-top):not([style*=cqw]){font-size:var(--lib-fs) !important;}",
      // Everything clickable is normal-weight cobalt; underlined only where it opens a bar.
      R + " .lib-word{font-weight:400;color:var(--accent-link);}",
      R + " .lib-copy{display:inline-flex;align-items:center;min-height:24px;padding:0 2px;background:none;border:0;font:inherit;font-weight:400;color:var(--accent-link);text-decoration:none;cursor:pointer;}",
      // Replace with a new version (S782): its confirm and Restore act in place, so they are blue words with no underline.
      R + " .lib-act{display:inline-flex;align-items:center;min-height:24px;padding:0 2px;background:none;border:0;font:inherit;font-weight:400;color:var(--accent-link);text-decoration:none;cursor:pointer;text-align:left;}",
      R + " .lib-act:hover," + R + " .lib-act:focus-visible{text-decoration:underline;}",
      R + " .lib-act[disabled]{color:var(--text-muted);cursor:default;text-decoration:none;}",
      R + " .lib-rprev{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;}",
      R + " .lib-rcol{display:grid;gap:6px;min-width:0;align-content:start;}",
      R + " .lib-rdoc{width:100%;min-height:200px;max-height:40vh;border:1px solid var(--border);border-radius:6px;background:var(--surface-opaque);}",
      R + " img.lib-rdoc," + R + " video.lib-rdoc{min-height:0;object-fit:contain;}",
      R + " .lib-copy:hover," + R + " .lib-copy:focus-visible{text-decoration:underline;}",
      R + " .lib-toast{color:var(--text-strong);animation:lib-toast 2s ease forwards;}",
      R + " .lib-toast:empty{display:none;}",
      "@keyframes lib-toast{0%{opacity:0}8%{opacity:1}70%{opacity:1}100%{opacity:0}}",
      // Find a document: a box that takes a typed search, a dropped file, or Browse to attach inside it.
      R + " .lib-find{display:grid;gap:4px;flex:2 1 220px;min-width:0;}",
      R + " .lib-find > label{color:var(--text-muted);}",
      R + " .lib-findbox{position:relative;display:flex;align-items:center;min-width:0;border:1px solid var(--border-strong);border-radius:4px;background:var(--surface-opaque);}",
      R + " .lib-findbox input[type=search]{flex:1 1 auto;width:100%;min-width:0;box-sizing:border-box;border:0;background:transparent;padding-right:150px;}",
      R + " .lib-findbox .lib-browse{position:absolute;right:10px;top:50%;transform:translateY(-50%);white-space:nowrap;}",
      R + " .lib-find.over .lib-findbox{border:2px solid var(--cobalt);background:color-mix(in srgb,var(--cobalt) 8%,var(--surface-opaque));}",
      R + " .lib-dropmsg{display:none;margin:0;color:var(--text-strong);}",
      R + " .lib-find.over .lib-dropmsg{display:block;}",
      R + " .lib-top-controls{display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px;margin:0 0 8px;}",
      R + " .lib-onefilter{display:grid;gap:4px;flex:1 1 160px;min-width:0;}",
      R + " .lib-onefilter label{color:var(--text-muted);}",
      R + " .lib-morefilters{margin:4px 0 8px;}",
      R + " .lib-morefilters>summary{cursor:pointer;color:var(--accent-link);min-height:24px;}",
      // The List: full width, titles wrap, a pale cobalt header strip, the first column left and the rest centered.
      R + " .libl-bar{flex-wrap:wrap;align-items:flex-end;}",
      R + " .libl-fselwrap{display:grid;gap:4px;flex:1 1 160px;min-width:0;}",
      R + " .libl-fselwrap label{color:var(--text-muted);}",
      R + " .libl-table thead th{background:var(--lib-head-bg);color:var(--text-strong);border-bottom:1px solid var(--border);}",
      R + " .libl-table th," + R + " .libl-table td{text-align:center;}",
      R + " .libl-table th:first-child," + R + " .libl-table td:first-child{text-align:left;}",
      R + " .libl-sort{color:var(--accent-link);text-decoration:none;font-weight:400;}",
      R + " .libl-tplain{font-weight:700;color:var(--text-strong);}",
      R + " .lib-rowacts{display:flex;flex-wrap:wrap;gap:2px 12px;margin:4px 0 0;}",
      R + " .lib-grouped{margin:0;color:var(--text-muted);}",
      R + " table.lib-versions thead th{background:var(--lib-head-bg);color:var(--text-strong);text-transform:none;letter-spacing:0;}",
      R + " table.lib-versions th," + R + " table.lib-versions td{text-align:center;}",
      R + " table.lib-versions th:first-child," + R + " table.lib-versions td:first-child{text-align:left;}",
      // The bottom bar: slides up over the page's foot, about half the window, resizable; the list stays above it.
      R + ".lib-hasbar{padding-bottom:var(--lib-bar-h,50vh);}",
      R + " .lib-bbar," + R + " .lib-fbar{position:fixed;left:0;right:0;bottom:0;z-index:900;display:flex;flex-direction:column;min-width:0;box-sizing:border-box;" +
        "background:var(--surface-opaque);color:var(--text-body);border-top:1px solid var(--border-strong);box-shadow:0 -6px 18px color-mix(in srgb,var(--text-strong) 14%,transparent);}",
      R + " .lib-bbar{height:var(--lib-bar-h,50vh);min-height:160px;max-height:92vh;}",
      R + " .lib-fbar{height:90vh;z-index:901;}",
      R + " .lib-bgrip{flex:0 0 12px;display:flex;align-items:center;justify-content:center;cursor:ns-resize;touch-action:none;background:var(--surface-subtle);}",
      R + " .lib-bgrip::after{content:'';width:40px;height:3px;border-radius:2px;background:var(--border-strong);}",
      R + " .lib-bgrip:focus-visible{outline:2px solid var(--focus-ring);outline-offset:-2px;}",
      R + " .lib-bhead{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:8px;padding:8px 16px;border-bottom:1px solid var(--border);}",
      R + " .lib-bt{flex:1 1 200px;margin:0;font-family:'Playfair Display',Georgia,serif;font-weight:700;color:var(--text-strong);overflow-wrap:anywhere;line-height:1.2;}",
      R + " .lib-bacts{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center;}",
      R + " .lib-bnote{margin:0;padding:8px 16px 0;}",
      R + " .lib-bbody{flex:1 1 auto;min-height:0;overflow-y:auto;padding:12px 16px 72px;display:grid;gap:10px;align-content:start;}",
      R + " .lib-bbody p{margin:0;}",
      R + " .lib-bwords{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center;}",
      R + " .lib-bpanel{display:grid;gap:10px;padding:12px;border:1px solid var(--border);border-radius:8px;background:var(--surface-subtle);}",
      R + " .lib-bpanel .lib-grid{grid-template-columns:minmax(0,1fr);}",
      R + " .lib-bprev{margin:0;display:grid;grid-template-columns:minmax(110px,160px) minmax(0,1fr);gap:4px 12px;}",
      R + " .lib-bprev dt{color:var(--text-muted);}",
      R + " .lib-bprev dd{margin:0;overflow-wrap:anywhere;}",
      R + " .lib-warn{color:var(--crimson);}",
      R + " .lib-job{display:grid;gap:6px;padding:12px;border:1px solid var(--border);border-radius:8px;background:var(--surface-subtle);}",
      R + " .lib-jobstep{color:var(--text-strong);}",
      R + " .lib-meter{height:8px;border:1px solid var(--border-strong);border-radius:4px;overflow:hidden;background:var(--surface-opaque);}",
      R + " .lib-meter > span{display:block;height:100%;background:var(--cobalt);transition:width .15s linear;}",
      R + " .lib-doc{width:100%;min-height:60vh;border:1px solid var(--border);border-radius:6px;background:var(--surface-subtle);}",
      R + " video.lib-doc{min-height:0;max-height:70vh;}",
      R + " .lib-compact{grid-template-columns:minmax(0,1fr);}",
      "@media (max-width:560px){" + R + " .lib-bbar{max-height:92vh;}" + R + " .lib-bprev{grid-template-columns:minmax(0,1fr);}" +
        R + " .lib-rprev{grid-template-columns:minmax(0,1fr);}" +
        R + " .lib-findbox input[type=search]{padding-right:130px;}}",
      // ── Issue 4501, piece 1 (Sam's rulings 5 and 6, Dec 9, 2026) ──
      // The white-to-light-blue wash is the Library's standing background, copied from library/index.html's body; the
      // Add panel and its inner blocks are white, and the panel's head is the pale-blue strip.
      "#tab-library{background-color:var(--lib-page);background-image:linear-gradient(180deg,var(--lib-wash-top) 0,var(--lib-page) 38rem,var(--lib-page-end) 100%);}",
      R + " .lib-panel{background:var(--surface-opaque);}",
      R + " .lib-panel > h2.lib-h{margin:-18px -18px 0;padding:12px 18px;border-radius:8px 8px 0 0;background:var(--lib-head-bg);border-bottom:1px solid var(--border);}",
      R + " .lib-panel .lib-drop{background:var(--surface-opaque);}",
      // One filled seal-blue button finishes each step of Add, at least 40px tall; every other control there is an
      // underlined word (the house rule, Sam, 2026-10-09).
      R + " .lib-panel .lib-btn{min-height:24px;padding:0 2px;border:0;border-radius:0;background:none;color:var(--accent-link);font-weight:400;" +
        "text-decoration:underline;text-underline-offset:3px;}",
      R + " .lib-panel .lib-btn:hover{background:none;text-decoration-thickness:2px;}",
      R + " .lib-panel .lib-btn[disabled]{color:var(--text-muted);text-decoration:none;}",
      R + " .lib-panel .lib-btn.primary{min-height:40px;padding:8px 18px;border:1px solid var(--lib-primary-edge);border-radius:6px;background:var(--lib-primary);" +
        "color:var(--lib-on-primary);font-weight:600;text-decoration:none;transition:background-color .15s ease;}",
      R + " .lib-panel .lib-btn.primary:hover{background:var(--lib-primary-hover);}",
      R + " .lib-panel .lib-btn.primary[disabled]{background:var(--lib-primary);color:var(--lib-on-primary);}",
      R + " .lib-panel .lib-btn:focus-visible{outline:2px solid var(--focus-ring);outline-offset:2px;}",
      // A phone's tap target is 44px (the acceptance checks of issue 4501).
      "@media (max-width:560px){" + R + " .lib-panel .lib-btn{min-height:44px;}" + R + " .lib-panel .lib-btn.primary{min-height:44px;}}",
      // ── The Team Library (the mock Sam approved, 2026-12-11) ──
      // The hero: the public Library's band, size and curve; the story tight against the photo; the mark on its lower edge.
      HERO_CSS.join("\n"),
      // The section under the list: in the page flow, full width, a 2px seal-blue top border, no grip.
      R + ".lib-hasbar{padding-bottom:0;}",
      R + " .lib-bbar," + R + " .lib-fbar{position:static;height:auto;max-height:none;min-height:0;margin-top:18px;box-shadow:none;border:1px solid var(--border);border-top:2px solid var(--lib-primary);border-radius:0 0 8px 8px;z-index:auto;}",
      R + " .lib-bhead{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:6px 16px;align-items:center;padding:10px 16px;background:var(--lib-head-bg);}",
      R + " .lib-bt .lib-kick{display:block;font-family:inherit;font-weight:600;color:var(--text-muted);letter-spacing:.02em;}",
      R + " .lib-bacts{justify-content:flex-end;}",
      R + " .lib-bbody{overflow:visible;padding:16px;gap:14px;}",
      R + " .lib-pubtag{display:inline-block;margin-left:8px;padding:0 8px;border-radius:999px;border:1px solid var(--border-strong);color:var(--text-muted);font-weight:400;vertical-align:1px;}",
      R + " .lib-pubtag.on{color:var(--text-strong);font-weight:600;}",
      R + " .lib-seltag{display:inline-block;margin-left:6px;font-weight:600;color:var(--text-strong);}",
      R + " .libl-table tr:has(.lib-seltag) td{background:var(--lib-sel-bg);}",
      R + " .libl-table tr:has(.lib-seltag) td:first-child{box-shadow:inset 4px 0 0 var(--lib-primary);}",
      R + " .libl-table tr.lib-rowcur td{background:var(--lib-sel-bg);}",
      R + " .libl-table tr.lib-rowcur td:first-child{box-shadow:inset 4px 0 0 var(--lib-primary);}",
      // The page's Close: a bordered button in a top row that stays in sight while the draft or the full page scrolls.
      R + " .lib-stickytop{position:sticky;top:0;z-index:3;}",
      R + " .lib-closebtn{display:inline-flex;align-items:center;justify-content:center;min-height:32px;padding:4px 14px;border:1px solid var(--lib-primary-edge);border-radius:6px;background:var(--surface-opaque);color:var(--text-strong);font:inherit;font-weight:600;text-decoration:none;cursor:pointer;}",
      R + " .lib-closebtn:hover{background:var(--lib-sel-bg);}",
      R + " .lib-closebtn:focus-visible{outline:2px solid var(--focus-ring);outline-offset:2px;}",
      R + " .lib-rowacts{flex-wrap:nowrap;white-space:nowrap;}",
      R + " .lib-word{display:inline-flex;align-items:center;min-height:24px;padding:0 2px;background:none;border:0;font:inherit;cursor:pointer;text-decoration:underline;text-underline-offset:3px;text-align:left;}",
      R + " .libl-sort{text-decoration:underline;text-underline-offset:3px;font-weight:600;color:var(--text-strong);}",
      R + " .libl-sortstate{display:block;font-weight:400;color:var(--text-muted);}",
      R + " .lib-kwline{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin-top:6px;}",
      R + " .lib-kwlab{color:var(--text-muted);}",
      R + " .lib-kwchips{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:4px 6px;min-width:0;}",
      R + " .lib-kwchips li{display:inline-flex;align-items:center;gap:6px;padding:1px 8px;border-radius:999px;border:1px solid var(--border-strong);background:var(--surface-opaque);color:var(--text-strong);overflow-wrap:anywhere;font-weight:400;}",
      R + " .lib-kwchips li.none{background:none;border:0;color:var(--text-muted);padding:0;}",
      R + " .lib-kwchips.edit{margin:0 0 6px;}",
      R + " .lib-details dl.lib-dets{margin:0 0 4px;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,15rem),1fr));gap:14px 20px;align-items:start;}",
      // The list grows with its rows above the section (no inner scroll), so the open row and the section read together.
      R + " .libl-wrap," + R + " .libl-split > .libl-wrap{max-height:none!important;height:auto!important;}",
      R + " .lib-bt:focus{outline:none;}",
      R + " .lib-detrow{display:grid;grid-template-columns:minmax(0,1fr);gap:4px;align-content:start;min-width:0;}",
      R + " .lib-detrow[hidden]{display:none;}",
      R + " .lib-detrow dt{font-size:.76rem;padding-top:0;}",
      R + " .lib-detrow.lib-detfor," + R + " .lib-detrow.lib-detfor > dd{display:contents;}",
      R + " .lib-dettpl dd{gap:10px;}" + R + " .lib-dettpl .lib-tpluse{max-width:32rem;}",
      R + " .lib-kwmore summary{cursor:pointer;color:var(--accent-link);text-decoration:underline;text-underline-offset:3px;min-height:24px;margin-top:4px;}",
      R + " .lib-dethead{margin:18px 0 6px;padding-top:12px;border-top:1px solid var(--border);font-size:1rem;}",
      R + " .lib-detrow.wide{grid-column:1/-1;}",
      R + " .lib-detrow dt{color:var(--text-muted);}",
      R + " .lib-detrow dd{margin:0;min-width:0;display:grid;gap:4px;overflow-wrap:anywhere;}",
      R + " .lib-dirty{display:grid;gap:10px;margin-top:12px;padding-top:12px;border-top:1px solid var(--border);max-width:40rem;}",
      R + " .lib-dirty[hidden]{display:none;}",
      R + " .lib-detacts{margin-top:14px;}",
      R + " .lib-bpanel .lib-btn{min-height:24px;padding:0 2px;border:0;border-radius:0;background:none;color:var(--accent-link);font-weight:400;text-decoration:underline;text-underline-offset:3px;}",
      R + " .lib-bbar .lib-btn.primary{min-height:40px;padding:8px 18px;border:1px solid var(--lib-primary-edge);border-radius:6px;background:var(--lib-primary);color:var(--lib-on-primary);font-weight:600;text-decoration:none;}",
      R + " .lib-bbar .lib-btn.primary:hover{background:var(--lib-primary-hover);}",
      R + " .lib-clearf{align-self:flex-end;min-height:40px;}",
      "@media (max-width:760px){" + R + " .lib-details dl.lib-dets{grid-template-columns:minmax(0,1fr);}}",
      // Phone: the section fills the screen in place of the hero and the list, Back to list replaces Close, the table
      // reads as one column with its sort words in a line above it, and every word is a 44px target.
      "@media (max-width:560px){" +
        "#tab-library.lib-secopen #lib-teamhero,#tab-library.lib-secopen " + R + " .lib-list,#tab-library.lib-secopen " + R + " .lib-boxfold,#tab-library.lib-secopen " + R + " .lib-views{display:none;}" +
        R + " .lib-bhead{grid-template-columns:minmax(0,1fr);}" + R + " .lib-closeword{display:none;}" + R + " .lib-bacts{justify-content:flex-start;}" +
        R + " .lib-bbar{margin-top:0;}" +
        R + " .lib-rowacts{flex-wrap:wrap;white-space:normal;}" +
        R + " .libl-wrap{overflow-x:visible;max-height:none;}" +
        R + " .libl-table{min-width:0!important;width:100%;}" +
        R + " .libl-table colgroup{display:none;}" +
        R + " .libl-table thead," + R + " .libl-table thead tr{display:flex;flex-wrap:wrap;gap:0 14px;padding:6px 12px;}" +
        R + " .libl-table thead th{display:block;padding:0;border:0;text-align:left;background:none;}" +
        R + " .libl-table thead th .libl-grip{display:none;}" +
        R + " .libl-table," + R + " .libl-table tbody," + R + " .libl-table tbody tr," + R + " .libl-table tbody td{display:block;width:100%;box-sizing:border-box;}" +
        R + " .libl-table tbody tr{border-bottom:1px solid var(--border);padding:6px 0;}" +
        R + " .libl-table tbody td{border:0;padding:2px 12px;text-align:left;}" +
        R + " .libl-table tbody td[data-h]::before{content:attr(data-h) ': ';color:var(--text-muted);}" +
        R + " .lib-word," + R + " .libl-sort{min-height:44px;}" +
      "}",
      // One explanation per control, on hover, focus and a long press; the same words reach a screen reader.
      ".lib-tipbox{position:fixed;z-index:1000;max-width:min(280px,calc(100vw - 16px));padding:6px 10px;border-radius:6px;background:var(--lib-tip-bg);color:var(--lib-tip-fg);" +
        "font:13px/1.4 Inter,ui-sans-serif,system-ui,sans-serif;box-shadow:0 4px 14px color-mix(in srgb,var(--lib-tip-bg) 30%,transparent);pointer-events:none;}",
      ".lib-tipbox[hidden]{display:none;}",
      // S801 (Sam, 2026-12-12). Item 3: while a section is open the List shrinks to a short window of rows that scrolls
      // inside itself, so the section sits right under it (a newer word than the Dec 11 mock's list that grew in full).
      R + ".lib-hasbar .libl-wrap," + R + ".lib-hasbar .libl-split > .libl-wrap{max-height:min(40vh,380px)!important;height:auto!important;overflow-y:auto;}",
      // Item 2: the title is a control, an underlined word that keeps the title's weight.
      R + " .lib-tbtn{display:inline-block;font-weight:600;color:inherit;padding:0;min-height:24px;line-height:inherit;white-space:normal;text-align:left;}",
      // Item 7: the one Open the draft is a clear button with an edge, never a link; the step's own action (Publish,
      // Replace the public copy) stays the one filled button (ruling 5 on issue 4501).
      R + " .lib-btn.lib-opendraft," + R + " .lib-bbar .lib-btn.lib-opendraft," + R + " .lib-bpanel .lib-btn.lib-opendraft{display:inline-flex;align-items:center;min-height:40px;padding:8px 18px;" +
        "border:1px solid var(--lib-primary-edge);border-radius:6px;background:var(--surface-opaque);color:var(--text-strong);font-weight:600;text-decoration:none;}",
      R + " .lib-btn.lib-opendraft:hover{background:var(--lib-sel-bg);}",
      // Item 4: the draft reads in the section, tall enough to read.
      R + " .lib-draftframe{display:block;width:100%;height:75vh;min-height:320px;border:1px solid var(--border);border-radius:6px;background:var(--surface-opaque);}",
      // Item 5: keywords other pieces use, offered as small chips to add.
      R + " .lib-kwpick{list-style:none;margin:4px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:4px 6px;}",
      R + " .lib-kwpick li{display:inline-flex;}",
      R + " .lib-kwpick .lib-word{padding:0 8px;border:1px solid var(--border);border-radius:999px;color:var(--text-strong);}",
      "#lib-tips{display:none;}",
      // ── The open piece (the Team Library mock, 2026-12-13) ──
      // The list's column and the sidebar side by side; the sidebar keeps the window's height beside the list and the
      // draft, its top row frozen while its body scrolls; the list shrinks to a short window while a piece is open.
      R + " .lib-split{display:flex;align-items:flex-start;min-width:0;}",
      R + " .lib-main{flex:1 1 auto;min-width:0;}",
      R + " .lib-bbar.lib-side{position:sticky;top:0;flex:0 0 var(--lib-side-w,440px);width:var(--lib-side-w,440px);min-width:320px;max-width:calc(100% - 360px);" +
        "height:100vh;max-height:100dvh;margin:0 0 0 12px;display:flex;flex-direction:row;border:0;border-left:1px solid var(--border);border-radius:0;background:var(--surface-opaque);box-sizing:border-box;}",
      R + " .lib-sgrip{flex:0 0 10px;align-self:stretch;cursor:col-resize;touch-action:none;background:transparent;}",
      R + " .lib-sgrip:hover," + R + " .lib-sgrip:focus-visible{background:var(--lib-sel-bg);}",
      R + " .lib-sgrip:focus-visible{outline:2px solid var(--focus-ring);outline-offset:-2px;}",
      R + " .lib-sin{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;}",
      R + " .lib-side .lib-bhead{flex:0 0 auto;grid-template-columns:minmax(0,1fr);gap:4px;}",
      R + " .lib-side .lib-bacts{justify-content:flex-start;flex-wrap:wrap;}",
      R + " .lib-side .lib-bbody{flex:1 1 auto;min-height:0;overflow-y:auto;padding:12px 14px 40px;}",
      R + " .lib-side .lib-details dl.lib-dets{grid-template-columns:minmax(0,1fr);}",
      // The four steps: a bar over each word, the step now in bold with the word Now above it.
      R + " .lib-track{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin:0;padding:0;list-style:none;}",
      R + " .lib-track li{padding-top:6px;border-top:4px solid var(--border);color:var(--text-muted);overflow-wrap:anywhere;}",
      R + " .lib-track li.done{border-top-color:var(--lib-primary);color:var(--text-strong);}",
      R + " .lib-track li.now{border-top-color:var(--lib-primary);border-top-width:6px;color:var(--text-strong);font-weight:700;}",
      R + " .lib-stepnow{display:block;font-weight:400;color:var(--text-muted);}",
      // ── Mock 2 (Sam's answers, 2026-12-15) ──
      // Published says where (note 5).
      R + " .lib-stepwhere{display:block;font-size:inherit;font-weight:400;color:var(--text-muted);}",
      // One fact a line, a label and its value in one typeface, size and color (note 7); labels in sentence case (note 9).
      // The label column is the same width in every group. Five things keep their own look: the title, an underlined
      // word, the step now in bold, a box that takes typing, and the Team only tag.
      R + " .lib-side{--lib-lab:min(42%,13rem);}",
      R + " .lib-side dl.lib-facts{display:grid;grid-template-columns:var(--lib-lab) minmax(0,1fr);gap:6px 12px;margin:0;align-items:baseline;}",
      R + " .lib-side dl.lib-facts dd{margin:0;display:flex;flex-wrap:wrap;gap:2px 12px;align-items:baseline;min-width:0;overflow-wrap:anywhere;}",
      R + " .lib-side dl.lib-facts dt," + R + " .lib-side dl.lib-facts dd," + R + " .lib-side .lib-detrow dt," + R + " .lib-side .lib-detrow dt label," +
        R + " .lib-side .lib-detfor .lib-field > label," + R + " .lib-side .lib-rec dt," + R + " .lib-side .lib-rec dd," + R + " .lib-side .lib-dirty label" +
        "{font:inherit;font-size:.95rem;font-weight:400;letter-spacing:0;text-transform:none;color:var(--text-body);padding:0;}",
      R + " .lib-side dl.lib-status{margin-top:12px;}",
      // The groups: a thin line between them and no section labels (note 11).
      R + " .lib-side .lib-grp," + R + " .lib-side .lib-details," + R + " .lib-side .lib-recgrp{margin-top:12px;padding-top:12px;border-top:1px solid var(--border);}",
      R + " .lib-side .lib-grp > * + *{margin-top:8px;}",
      // The form in the same two columns; Seen by, the Public Library question and Made for, then the set, tags and
      // Made by, then Record status, the link and Template, each group after a thin line.
      R + " .lib-side .lib-details dl.lib-dets{grid-template-columns:minmax(0,1fr);gap:10px;}",
      R + " .lib-side .lib-detrow:not(.lib-detfor)," + R + " .lib-side .lib-detfor .lib-field{display:grid;grid-template-columns:var(--lib-lab) minmax(0,1fr);gap:4px 12px;align-items:baseline;}",
      R + " .lib-side .lib-detrow.lib-dettpl > dt{display:none;}",
      R + " .lib-side .lib-detrow.lib-dettpl > dd{grid-column:1/-1;}",
      R + " .lib-side .lib-detrow.lib-grpstart{margin-top:4px;padding-top:12px;border-top:1px solid var(--border);}",
      // The Public Library question on one line with its answer and the word that changes it (note 10).
      R + " .lib-side .lib-detrow.lib-oneline > dd{display:flex;flex-wrap:wrap;gap:2px 12px;align-items:baseline;}",
      R + " .lib-side .lib-detrow.lib-oneline .lib-lockask{flex:1 1 100%;}",
      // Save and Cancel in a bottom row outside the scroller, so they stay in sight (note 13).
      R + " .lib-side .lib-sfoot{flex:0 0 auto;margin:0;max-width:none;padding:10px 14px;border-top:1px solid var(--border);background:var(--surface-opaque);}",
      R + " .lib-side .lib-sfoot .lib-field{display:grid;grid-template-columns:var(--lib-lab) minmax(0,1fr);gap:4px 12px;align-items:baseline;}",
      // Ask Sierra's button sits fixed in the window's bottom right corner, over this row's right end (the scroller
      // had bottom padding to scroll clear of it; a row that stays in sight cannot). While the button shows, Save,
      // Cancel and their note keep to its left.
      "html.sbar-chip-on " + R + " .lib-side .lib-sfoot .lib-bwords{padding-right:150px;}",
      // The handle is in sight at rest (note 15): a short bar on the sidebar's inner edge, a 3:1 mark on the surface.
      R + " .lib-sgrip{position:relative;}",
      R + " .lib-sgrip::before{content:\"\";position:absolute;left:3px;top:50%;width:4px;height:56px;margin-top:-28px;border-radius:2px;background:var(--text-muted);}",
      R + " .lib-sgrip:hover::before," + R + " .lib-sgrip:focus-visible::before{background:var(--lib-primary);}",
      // A phone keeps No copy yet a 44px target, but its extra height overlaps the gap so the Shared drive pair reads as
      // close as the other pairs.
      "@media (max-width:560px){" + R + " .lib-side dl.lib-facts .lib-drivebtn{margin:-10px 0;}}",
      "@media (max-width:420px){" + R + " .lib-side dl.lib-facts," + R + " .lib-side .lib-detrow:not(.lib-detfor)," + R + " .lib-side .lib-detfor .lib-field," + R + " .lib-side .lib-sfoot .lib-field{grid-template-columns:minmax(0,1fr);gap:2px 0;}}",
      // The draft under the list, in the list's column.
      R + " .lib-draftsec{margin-top:18px;border:1px solid var(--border);border-top:2px solid var(--lib-primary);border-radius:0 0 8px 8px;padding:0 0 16px;}",
      R + " .lib-dtop{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 16px;padding:10px 16px;background:var(--lib-head-bg);}",
      R + " .lib-draftsec > p," + R + " .lib-draftsec > .lib-doc," + R + " .lib-draftsec > .lib-dnext{margin:12px 16px 0;}",
      R + " .lib-draftsec .lib-draftframe{width:calc(100% - 32px);height:70vh;}",
      // Fewer scroll bars (Sam, 2026-12-15, on the Module 3.3 mock: "i like seeing the whole draft"). The draft shows at
      // its full length, so the page's own bar reads it (the height comes from the frame by message, fitDraft below);
      // the list folds to the open piece's row; Your next step stays at the window's foot while the draft is read. The
      // sidebar keeps its own bar. A list with no open row in it keeps its short window (the :has guard).
      R + ".lib-hasbar.lib-listfold .libl-wrap:has(tr.lib-rowcur)," + R + ".lib-hasbar.lib-listfold .libl-split > .libl-wrap:has(tr.lib-rowcur){max-height:none!important;overflow-y:visible;}",
      R + ".lib-hasbar.lib-listfold .libl-wrap:has(tr.lib-rowcur) tbody tr:not(.lib-rowcur){display:none;}",
      R + " .lib-listline{margin:6px 0 0;}",
      "@media (min-width:900px) and (min-height:640px){" +
        R + " .lib-draftsec.lib-fitted > .lib-dnext{position:sticky;bottom:0;z-index:3;margin:12px 0 0;padding:10px 16px 12px;background:var(--lib-head-bg);border-top:1px solid var(--border-strong);}" +
        R + " .lib-draftsec.lib-fitted > .lib-dnext .why{display:none;}" +
        R + " .lib-draftsec.lib-fitted > .lib-dnext .lib-state{margin:0;padding:0;border:0;}" +
      "}",
      // Edit text (S811): its words sit under the draft's head, in the section's own margin; Save and Cancel wrap.
      R + " .lib-draftsec > .lib-edittext{margin:12px 16px 0;}",
      R + " .lib-edittext > .lib-line{margin:0 0 6px;max-width:var(--cpl-measure,none);}",
      R + " .lib-draftsec .lib-btn.primary," + R + " .lib-side .lib-btn.primary{min-height:40px;padding:8px 18px;border:1px solid var(--lib-primary-edge);border-radius:6px;background:var(--lib-primary);color:var(--lib-on-primary);font-weight:600;text-decoration:none;}",
      R + " .lib-draftsec .lib-btn.primary:hover," + R + " .lib-side .lib-btn.primary:hover{background:var(--lib-primary-hover);}",
      R + " .lib-flagboxes{display:grid;gap:2px;margin:0 0 10px;}",
      R + " .lib-flagboxes .lib-hint{margin:0 0 6px 26px;}",
      // Ask for changes: one-click fixes, 6px corners like the tags.
      R + " .lib-askchips{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px;}",
      R + " .lib-askchip{min-height:32px;padding:0 10px;border:1px solid var(--border-strong);border-radius:6px;background:var(--surface-opaque);color:var(--text-strong);font:inherit;cursor:pointer;}",
      R + " .lib-askchip[aria-pressed=true]{border-color:var(--lib-primary);font-weight:600;background:var(--lib-sel-bg);}",
      R + " .lib-askchip:focus-visible{outline:2px solid var(--focus-ring);outline-offset:2px;}",
      R + " .lib-kwchips.edit li," + R + " .lib-kwpick .lib-word{border-radius:6px;}",
      R + " .lib-rec{display:grid;grid-template-columns:minmax(0,9em) minmax(0,1fr);gap:6px 12px;margin:0 0 8px;}",
      R + " .lib-rec dd{margin:0;}",
      R + " .lib-moredet summary{cursor:pointer;color:var(--accent-link);text-decoration:underline;text-underline-offset:3px;min-height:24px;}",
      // Below 900px the sidebar covers the list; below 560px it fills the screen and the grip goes.
      "@media (max-width:899px){" + R + " .lib-bbar.lib-side{position:fixed;top:0;right:0;bottom:0;z-index:900;height:auto;max-height:none;margin:0;" +
        "width:min(var(--lib-side-w,440px),calc(100vw - 12px));max-width:calc(100vw - 12px);box-shadow:-12px 0 32px color-mix(in srgb,var(--text-strong) 16%,transparent);}}",
      // The sidebar keeps its Close on a phone (mock 2 note 4): no Back to list stands in for it there.
      "@media (max-width:560px){" + R + " .lib-bbar.lib-side{width:100vw;max-width:100vw;left:0;}" + R + " .lib-sgrip{display:none;}" + R + " .lib-side .lib-closeword{display:inline;}" + R + " .lib-rec{grid-template-columns:minmax(0,1fr);}}",
      // ── The list and top (the Team Library mock, Sam, 2026-12-13) ──
      // One type style: the sans the site sets for body text, on every heading, title and control in the root.
      R + "{font-family:'Source Sans 3',Arial,sans-serif;}",
      R + " :is(h2,h3,h4,h5,h6,.lib-bt,.lib-title,.lib-flag .n,.lib-tile .big,button,input,select,textarea,summary,legend){font-family:inherit !important;}",
      // Choose your Organization, above the hero: a label over a select, in the tab's one type.
      "#lib-orgpick{display:grid;gap:4px;max-width:420px;margin:0 0 12px;font-family:'Source Sans 3',Arial,sans-serif;font-size:14px;color:var(--text-body);}",
      "#lib-orgpick label{font-weight:600;color:var(--text-strong);}",
      "#lib-orgpick select{min-height:36px;padding:4px 8px;font:inherit;color:var(--text-body);background:var(--surface-opaque);border:1px solid var(--border-strong);border-radius:4px;max-width:100%;}",
      "#lib-orgpick select:focus-visible{outline:2px solid var(--focus-ring);outline-offset:2px;}",
      // The action row: Start a New Document, then Find and the Guide; an open box takes the row and Find waits under it.
      R + " .lib-actrow{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px 16px;align-items:end;margin:14px 0;}",
      R + " .lib-actrow:has(> .lib-boxfold[open]){grid-template-columns:minmax(0,1fr);}",
      R + " .lib-actrow > .lib-boxfold{margin:0;min-width:0;}",
      R + " .lib-actfind{display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px 16px;min-width:0;}",
      R + " .lib-actfind .lib-find{flex:1 1 260px;}",
      R + " .lib-guidebtn{align-self:flex-end;min-height:40px;}",
      R + " .lib-guidebtn[aria-expanded=true]{font-weight:700;text-decoration:none;}",
      // The status chips: underlined words, the pressed one bold with a cobalt bar under it and aria-pressed.
      R + " .lib-stchips{display:flex;flex-wrap:wrap;align-items:flex-end;gap:6px 14px;margin:0 0 10px;}",
      R + " .lib-stchip{min-height:24px;padding:2px 2px 3px;background:none;border:0;border-bottom:3px solid transparent;border-radius:0;font:inherit;color:var(--text-body);" +
        "text-decoration:underline;text-underline-offset:3px;cursor:pointer;}",
      R + " .lib-stchip[aria-pressed=true]{color:var(--seal-blue-text);font-weight:700;text-decoration:none;border-bottom-color:var(--cobalt);}",
      R + " .lib-stchip:focus-visible{outline:2px solid var(--focus-ring);outline-offset:2px;}",
      R + " .lib-stchips .libl-fselwrap{flex:0 1 240px;margin-left:auto;}",
      R + " .libl-bar[hidden]{display:none;}",
      // Three columns, left aligned; the row's words wrap inside Next step, so nothing is cut off beside the sidebar.
      R + " .libl-table th," + R + " .libl-table td{text-align:left;}",
      R + " .lib-pmeta{display:block;margin-top:2px;color:var(--text-muted);}",
      R + " .lib-nextw{display:block;color:var(--text-strong);}",
      R + " .libl-table .lib-rowacts{flex-wrap:wrap;white-space:normal;gap:2px 12px;}",
      // The Guide in the sidebar.
      R + " .lib-guidebody{display:grid;gap:10px;align-content:start;}",
      R + " .lib-guidebody p{margin:0;}",
      R + " .lib-guidebody h4{margin:8px 0 0;font-weight:700;color:var(--text-strong);}",
      R + " .lib-guidebody a{color:var(--accent-link);}",
      R + " ol.lib-gsteps{margin:0;padding-left:1.4em;display:grid;gap:6px;}",
      // A phone: the open piece fills the screen in place of the hero and the list, and the chooser goes with them.
      "@media (max-width:560px){#tab-library.lib-secopen #lib-orgpick{display:none;}" + R + " .lib-actrow{grid-template-columns:minmax(0,1fr);}" + R + " .lib-stchip{min-height:44px;}" + R + " .lib-guidebtn{min-height:44px;}}",
      "@media (prefers-reduced-motion:reduce){" + R + " *{transition:none!important;animation:none!important;}}"
    ].join("\n");
    var st = document.createElement("style");
    st.id = "lib-css";
    st.textContent = css;
    document.head.appendChild(st);
  }

  // ── data ────────────────────────────────────────────────────────────────────
  function load() {
    openAtLastRead = unlocked();
    if (!unlocked()) { state.rows = null; state.error = null; render(); return Promise.resolve(); }
    state.loading = true; state.error = null; render();
    var url = TABLE_URL + "?select=*&retired_at=is.null&order=made_on.desc.nullslast,title.asc";
    return window.fetch(url, { headers: headers() }).then(function (res) {
      if (!res.ok) throw new Error("cpl_library answered " + res.status);
      return res.json();
    }).then(function (rows) {
      state.rows = Array.isArray(rows) ? rows : [];
      return Promise.all([loadChecks(), loadReplaceConfig()]);
    }).then(function () {
      state.loading = false; openArrival(); render();
    }).catch(function (e) {
      state.rows = null; state.loading = false;
      state.error = "The Library could not be read (" + (e && e.message ? e.message : "cpl_library") + "). Nothing is shown rather than a partial list.";
      render();
    });
  }
  // The check records and the division settings, read beside the records. Either table absent (the migration not yet
  // applied) or refused leaves the tab working: Publish to Internal Library needs neither, and Publish to Public Library
  // says the check record is not available yet. A check counts only when its row is whole.
  function loadChecks() {
    var get = function (url) {
      return window.fetch(url, { headers: headers() }).then(function (res) { return res.ok ? res.json() : null; }, function () { return null; });
    };
    return Promise.all([
      get(CHECKS_URL + "?select=library_id,version_key,url,standard,checked_at,created_at,tool_or_reviewer,result,findings,report_url&order=checked_at.desc"),
      get(SETTINGS_URL + "?select=division,division_name,standard,reviewer_or_tool,footer_template,not_certified")
    ]).then(function (got) {
      var checks = got[0], sets = got[1];
      if (!Array.isArray(checks)) state.checks = false;
      else {
        // Newest wins per piece, version key and url (#3560 part 2): a check names the url it ran against
        // (cpl_library_checks.url, #3577), and the gate in cpl_library_set_public() matches c.url = l.url. A draft's
        // key is looked up by key alone, since a draft has no address of its own.
        state.checks = {};
        state.draftChecks = {};
        var newer = function (a, b) {
          var ta = Date.parse(a.checked_at), tb = Date.parse(b.checked_at);
          return ta !== tb ? ta > tb : String(a.created_at || "") > String(b.created_at || "");
        };
        checks.forEach(function (c) {
          if (!c || !c.library_id || !c.version_key || (c.result !== "pass" && c.result !== "fail") || !c.checked_at || isNaN(Date.parse(c.checked_at))) return;
          var k = c.library_id + "|" + c.version_key + "|" + (c.url || ""), was = state.checks[k];
          if (!was || newer(c, was)) state.checks[k] = c;
          var d = c.library_id + "|" + c.version_key, wasD = state.draftChecks[d];
          if (/^draft:/.test(c.version_key) && (!wasD || newer(c, wasD))) state.draftChecks[d] = c;
        });
      }
      state.settings = {};
      (Array.isArray(sets) ? sets : []).forEach(function (x) { if (x && x.division && x.standard) state.settings[x.division] = x; });
    });
  }

  // MAP's college list, read once when the For picker first needs it. A failed read
  // leaves the picker as a plain field: the name is still typed, only unchecked.
  function loadNames() {
    if (state.names || state.namesLoading) return Promise.resolve(state.names || []);
    state.namesLoading = true;
    return window.fetch(NAMES_URL, { headers: headers() }).then(function (res) {
      if (!res.ok) throw new Error("map_colleges answered " + res.status);
      return res.json();
    }).then(function (rows) {
      state.namesLoading = false;
      state.names = (Array.isArray(rows) ? rows : []).map(function (r) { return { name: r.college_name, district: r.district || "" }; });
      render();
      return state.names;
    }).catch(function () { state.namesLoading = false; state.names = []; render(); return []; });
  }
  function collegeNames() { return (state.names || []).map(function (n) { return n.name; }); }
  function districtNames() {
    var seen = {}, out = [];
    (state.names || []).forEach(function (n) { if (n.district && !seen[n.district]) { seen[n.district] = true; out.push(n.district); } });
    return out.sort();
  }
  // The college as MAP spells it: an exact match, else one ignoring case and spacing.
  function mapCollege(name) {
    var want = String(name || "").trim(), fold = function (x) { return String(x).toLowerCase().replace(/[^a-z0-9]+/g, ""); };
    var names = collegeNames();
    for (var i = 0; i < names.length; i++) if (names[i] === want) return names[i];
    for (var j = 0; j < names.length; j++) if (fold(names[j]) === fold(want)) return names[j];
    return null;
  }

  // write(url, { method, body }): each caller names its method beside the table
  // address, which is also how kb/_build_dependency_map.py sees the write edge.
  // A refusal's own words: PostgREST sends JSON whose message carries the reason (a trigger's raise, the team-only
  // lock's included), so the person reads the reason itself, never the JSON around it.
  function plainError(t) {
    var text = String(t || "");
    try { var j = JSON.parse(text); if (j && typeof j.message === "string" && j.message) text = j.message + (j.hint ? " " + j.hint : ""); } catch (e) { /* not JSON */ }
    return text.slice(0, 300);
  }
  function write(url, req) {
    state.busy = true; render();
    return window.fetch(url, {
      method: req.method,
      headers: headers({ "Content-Type": "application/json", Prefer: "return=representation" }),
      body: JSON.stringify(req.body)
    }).then(function (res) {
      state.busy = false;
      if (!res.ok) {
        return res.text().then(function (t) {
          var why = res.status === 401 || res.status === 403
            ? "The team phrase was refused. Unlock again at the top right of the page (Account on a phone) and retry."
            : "The write was refused (" + res.status + "). " + plainError(t);
          throw new Error(why);
        });
      }
      return res.json();
    });
  }

  // ── matching + grouping ─────────────────────────────────────────────────────
  // ── Choose your Organization (Sam, 2026-12-13, r-library-choose-organization-sam-2026-12-13) ──
  // The sites of cobi_orgs.js (window.CPL_ORGS.ORGS), read from there and never copied; CPL is first and the default. A
  // piece belongs to an organization through cpl_library.division, the division whose settings it follows (the
  // publishing model, #3560): CPL is the division 'cobi', which every record carries by default, and each other
  // organization is the division of its own id. A record with no division reads as CPL's.
  function orgList() {
    var O = window.CPL_ORGS && window.CPL_ORGS.ORGS;
    return Array.isArray(O) && O.length ? O : [{ id: "cpl", label: "CPL" }];
  }
  function orgDivision(id) { return id === "cpl" ? "cobi" : String(id || "cobi"); }
  function inOrg(r) { return String((r && r.division) || "cobi") === orgDivision(state.org || "cpl"); }
  function orgWord(id) {
    var o = orgList().filter(function (x) { return x.id === id; })[0];
    return o ? o.label + (o.full ? " \u2014 " + o.full : "") : String(id);
  }
  function ensureOrgPick() {
    var hero = document.getElementById("lib-teamhero"), root = document.getElementById(ROOT_ID);
    var anchor = hero || root;
    if (!anchor || !anchor.parentNode) return;
    var box = document.getElementById("lib-orgpick");
    if (!box) {
      box = document.createElement("div");
      box.className = "lib-orgpick";
      box.id = "lib-orgpick";
      box.innerHTML = '<label for="lib-org">Choose your Organization</label><select id="lib-org"></select>';
      anchor.parentNode.insertBefore(box, anchor);
      box.querySelector("select").addEventListener("change", function (e) {
        state.org = e.target.value || "cpl";
        state.chip = null;
        render();
        var again = document.getElementById("lib-org"); if (again) again.focus();
      });
    } else if (box.nextSibling !== anchor) anchor.parentNode.insertBefore(box, anchor);
    var sel = box.querySelector("select");
    sel.innerHTML = orgList().map(function (o) { return opt(o.id, orgWord(o.id), state.org); }).join("");
    sel.value = state.org;
  }

  function matches(r) {
    if (!inOrg(r)) return false;
    if (state.kind !== "all" && r.kind !== state.kind) return false;
    if (state.seen !== "all" && (r.seen_by || "unset") !== state.seen) return false;
    if (state.status !== "all" && (r.status || "unset") !== state.status) return false;
    if (state.flag && flagsOf(r).indexOf(state.flag) < 0) return false;
    if (state.tpl && !r.template) return false;
    if (state.pubOnly && !r.public_listed) return false;
    if (state.madeFor !== "all" && (r.for_kind || "unset") !== state.madeFor) return false;
    if (state.forName !== "all" && (r.for_name || "") !== state.forName) return false;
    if (state.q.trim()) {
      var hay = [r.title, r.project, r.occasion, r.file_name, r.summary, KIND[r.kind], r.made_by, r.version, r.for_name, forKindWord(r)].join(" ").toLowerCase();
      var words = state.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
      for (var i = 0; i < words.length; i++) if (hay.indexOf(words[i]) < 0) return false;
    }
    return true;
  }
  function modified(r) { return String(r.updated_at || r.made_on || r.created_at || ""); }
  function groups(rows) {
    var by = {}, order = [];
    // Last modified first (Sam, 2026-11-05: "sort the items in the Library by modified date
    // descending"). A group sits where its most recently changed piece does.
    rows.slice().sort(function (a, b) {
      var da = modified(a), db = modified(b);
      return da < db ? 1 : da > db ? -1 : String(a.title).localeCompare(String(b.title));
    }).forEach(function (r) {
      var g = r.occasion || "No occasion yet";
      if (!by[g]) { by[g] = []; order.push(g); }
      by[g].push(r);
    });
    return order.map(function (g) { return { name: g, rows: by[g] }; });
  }

  // ── rendering ───────────────────────────────────────────────────────────────
  function thumb(r) {
    if (r.poster) {
      return '<div class="lib-thumb"><img src="' + esc(r.poster) + '" alt="Title frame of ' + esc(r.title) + '" loading="lazy"></div>';
    }
    var m = /^(\S+)\s+(.+)$/.exec(r.extent || "");
    var big = m ? m[1] : (r.file_type || KIND[r.kind] || "").toUpperCase();
    var unit = m ? m[2] : (r.extent || "");
    if (r.home === "not_filed") {
      return '<div class="lib-thumb"><div class="lib-tile none"><span class="big">Not filed</span><span class="unit">' +
        esc(r.extent || "") + '</span><span class="type">' + esc(r.file_type || "") + "</span></div></div>";
    }
    return '<div class="lib-thumb"><div class="lib-tile"><span class="big">' + esc(big) + '</span><span class="unit">' +
      esc(unit) + '</span><span class="type">' + esc(r.file_type || "") + "</span></div></div>";
  }
  // The size and format sit beside the title (Sam, 2026-11-05: "Do we need the One chip? Why not put
  // focus on the title and include any small details needed from the chip next to the title").
  function sizeWord(r) {
    var ext = String(r.extent || "").trim();
    if (ext) ext = ext.charAt(0).toLowerCase() + ext.slice(1);
    var ft = String(r.file_type || "").trim().toUpperCase();
    return [ext, ft].filter(Boolean).join(", ");
  }
  function word(attr, id, label, lead, title) {
    return '<button type="button" class="lib-word' + (lead ? " lead" : "") + '" ' + attr + '="' + esc(id) + '"' + (state.busy ? " disabled" : "") + ">" +
      esc(label) + (title ? '<span class="lib-vh"> ' + esc(title) + "</span>" : "") + "</button>";
  }
  function chip(text, unset) { return '<li class="lib-chip' + (unset ? " unset" : "") + '">' + esc(text) + "</li>"; }

  function details(r) {
    var recActs = '<div class="lib-recacts">' + word("data-edittop", r.id, "Edit the record", false, r.title) +
      (canReplace(r) ? barWord("data-barrep", r.id, "Replace with a new version", "of " + r.title) : "") +
      word("data-fromit", r.id, "Start something new from it") + "</div>" +
      (state.edit === r.id ? editForm(r) : "");
    return recActs + detailsList(r);
  }
  // A time as people read it: the date, then the hour and minute in this browser's time zone.
  function whenWords(iso) {
    var d = iso ? new Date(iso) : null;
    if (!d || !isFinite(d.getTime())) return "";
    var h = d.getHours(), mm = d.getMinutes();
    return MONTHS[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear() + ", " + ((h % 12) || 12) + ":" + (mm < 10 ? "0" : "") + mm + (h < 12 ? " AM" : " PM");
  }
  function addedWords(r) {
    var a = whenWords(r.created_at), e = whenWords(r.updated_at);
    return "Added by " + (r.added_by || "unknown") + (a ? ", " + a : "") + (r.updated_by || e ? "; last edited" + (r.updated_by ? " by " + r.updated_by : "") + (e ? ", " + e : "") : "") + ".";
  }
  function accessWords(r) {
    var st = settingsFor(r), c = latestCheck(r);
    if (!publishingReady()) return "Not yet certified. The check record is not available yet.";
    if (!c) return "Not yet checked against " + st.standard + ".";
    return (c.result === "pass" ? "Passed" : "Did not pass") + " its check against " + c.standard + " (" + c.tool_or_reviewer + ", " + fmtDate(String(c.checked_at).slice(0, 10)) + ").";
  }
  function detailsList(r, inPlace) {
    var home = homeOf(r);
    var where = r.url
      ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(home.label) + "</a>"
      : esc(home.label);
    if (r.file_name) where += ", <code>" + esc(r.file_name) + "</code>";
    // inPlace: the Team Library's one Details section edits Seen by, Made for and Knowledge in its own fields above.
    var rows = [
      ["Where it lives", where],
      ["Who can open it now", esc(home.reach)]
    ].concat(inPlace ? [] : [
      ["Seen by", esc(r.seen_by ? seenWord(r) : "Not set. Sam decides who this is for.")],
      ["Made for", esc(r.for_kind ? forLine(r) : "Not set. Say who this piece is made for with Edit.")]
    ]);
    var empty = [];
    if (!inPlace) rows.push(["Made by", esc(r.made_by || "Not recorded.")]);
    if (r.ruling || !inPlace) rows.push(["Approved", esc(r.ruling || "None recorded.")]); else empty.push("approval");
    if (r.figures || !inPlace) rows.push(["Figures", esc(r.figures || "Not recorded.")]); else empty.push("figures");
    if (!inPlace) rows.push(["Knowledge", knowledgeCell(r)]);
    if (r.refresh_note) rows.push(["Changes to make", esc(r.refresh_note)]);
    if (sourceList(r).length && !inPlace) rows.push(["Documents to work from", srcListHtml(sourceList(r))]);
    if (regenState(r)) rows.push(["Rebuild", regenWords(r)]);
    if (r.rebuild_from || !inPlace) rows.push(["Rebuild from", r.rebuild_from ? "<code>" + esc(r.rebuild_from) + "</code>" : "Not recorded."]); else empty.push("the source it rebuilds from");
    if (empty.length) rows.push(["Not recorded yet", esc(empty.join(", ").replace(/^./, function (c) { return c.toUpperCase(); }) + ".")]);
    if (r.note) rows.push(["Note", esc(r.note)]);
    accessRows(r).forEach(function (x) { rows.push(x); });
    if (lockReady()) rows.push([esc(LOCK_Q), esc(lockRecord(r))]);
    if (!inPlace) rows.push(["Public Library", publicCell(r)]);
    if (!inPlace) rows.push(["Record", esc("Added by " + (r.added_by || "unknown") + (r.updated_by ? "; last edited by " + r.updated_by : "") + ".")]);
    var dl = function (list) { return list.map(function (x) { return "<dt>" + x[0] + "</dt><dd>" + x[1] + "</dd>"; }).join(""); };
    // The open piece's record (the Team Library mock, 2026-12-13): Where it lives, Based on (the documents it is drafted
    // from; Works from in the mock before), Accessibility, and Added and edited with times; the rest folds under More
    // Details.
    var top = inPlace ? [rows[0], ["Based on", sourceList(r).length ? srcListHtml(sourceList(r)) : "Not recorded."],
      ["Accessibility", esc(accessWords(r))], ["Added and edited", esc(addedWords(r))]] : null;
    var html = inPlace ? '<dl class="lib-rec">' + dl(top) + '</dl><details class="lib-moredet"><summary>More details</summary><dl>' + dl(rows.slice(1)) : "<dl>" + dl(rows);
    var vs = Array.isArray(r.versions) ? r.versions : [];
    var hist = state.repCfg ? versionHistory(r) : "";
    if (hist) html += "<dt>" + esc(RW("history_heading")) + "</dt><dd>" + hist + "</dd>";
    else if (vs.length) {
      html += '<dt>Versions and cuts</dt><dd><div class="lib-vwrap" role="region" tabindex="0" aria-label="Versions of ' + esc(r.title) + '">' +
        '<table class="lib-versions"><colgroup><col style="width:38%"><col style="width:18%"><col style="width:20%"><col style="width:24%"></colgroup>' +
        '<thead><tr><th scope="col">Version</th><th scope="col">Date</th><th scope="col">Size</th><th scope="col">Status</th></tr></thead><tbody>' +
        vs.map(function (v) {
          var label = v.url && /^https:\/\//.test(v.url)
            ? '<a href="' + esc(v.url) + '" target="_blank" rel="noopener">' + esc(v.label) + "</a>" : esc(v.label);
          // The current file is marked Current (Sam's mock, 2026-12-02); earlier ones stay listed under it.
          var cur = v === currentVersion(r);
          return '<tr' + (cur ? ' class="lib-vcur"' : "") + '><th scope="row">' + label + (cur ? " \u00b7 Current" : "") + "</th><td>" + esc(filedWhen(v)) + "</td><td>" + esc(v.size || "") + "</td><td>" + esc(cur ? "Current" : v.status || "") + "</td></tr>";
        }).join("") + "</tbody></table></div></dd>";
    }
    html += inPlace ? "</dl></details>" : "</dl>";
    return html;
  }

  // Where a link opens for the public, said before the switch rather than after.
  function publicReach(r) {
    if (!r.url) return "It has no link yet, so it cannot be listed. File it first.";
    if (r.home === "web" && /^https:\/\/claude\.ai\//i.test(r.url)) return "A Claude page opens for the public only once its link is set to public in claude.ai's Share menu.";
    if (r.home === "vault") return "Its link is in the private vault, so the public cannot open it. File a public copy first.";
    if (r.home === "drive") return "Its link is on the team's SharePoint or Drive, which opens only for people it is shared with.";
    return "";
  }
  // ── The publishing model (#3560; Sam's decisions of Nov 19, 2026, via COBIx) ────────────────────────────────────
  // Two buttons, exactly: Publish to Internal Library puts the page at library/<slug>/ for the team, with no gate and no
  // approval from Sam; Publish to Public Library does the same and lists it, and Public always includes Internal. The
  // only gate on listing is a passing accessibility check record for the version the record names now (checkKey).
  // Removing a piece from the Public Library leaves it in the Internal Library. Listing still runs through
  // cpl_library_set_public() and its guards.
  // The migration is in once the records carry its columns and the check records read.
  function publishingReady() {
    return !!(state.checks && (state.rows || []).some(function (r) { return r && Object.prototype.hasOwnProperty.call(r, "publish_target"); }));
  }
  // ── The team-only lock (lane: "Team-only lock"; the server half is #4762) ──────────────────────────────────────────
  // "Can it go in the Public Library?" is answered at Start; No keeps the piece off the Library's pages. The trigger
  // cpl_library_team_only() is the lock: it refuses a listing, publish_target 'public' and a Library Pages url on a No
  // piece, unlists a listed piece set to No, and stamps public_allowed_by and _at from updated_by, so every write of
  // public_allowed sends updated_by. Hiding the publish buttons here is presentation. A record read before the
  // migration applies carries no public_allowed: it reads Yes (the column's default), and the question stays hidden
  // until the records carry the column, so nothing is sent that the table would refuse.
  function lockReady() {
    return (state.rows || []).some(function (r) { return r && Object.prototype.hasOwnProperty.call(r, "public_allowed"); });
  }
  function teamOnly(r) { return !!r && r.public_allowed === false; }
  var TEAM_ONLY_LINE = "Team only: this piece is not published to the Library's pages.";
  var LOCK_Q = "Can it go in the Public Library?";
  // The record's line: the answer, then who set it and when.
  function lockRecord(r) {
    var by = r.public_allowed_by, at = r.public_allowed_at;
    var words = teamOnly(r) ? "Team only" : "Yes, it can go in the Public Library";
    if (!by && !at) return words + (teamOnly(r) ? "." : " (the answer every piece had before the question was asked).");
    return words + (by ? ", set by " + by : ", set") + (at ? ", " + stamp(String(at)) : "") + ".";
  }
  // The Details row: the answer and a word to change it, then the confirmation in place.
  function lockCtl(r) {
    var ask = state.lockAsk && state.lockAsk.id === r.id ? state.lockAsk : null;
    var now = '<span class="lib-lockans" id="le-lock-' + esc(r.id) + '">' + esc(teamOnly(r) ? "No, team only" : "Yes") + "</span>";
    if (!ask) return now + " " + word("data-lockask", r.id, teamOnly(r) ? "Change to Yes" : "Change to No", false, ": " + r.title);
    var text = ask.to
      ? "Allow this piece in the Public Library? Both publish buttons come back, and anyone on the team can then publish it to the Library's pages."
      : "Keep this piece team only? It is not published to the Library's pages, and it comes off the Public Library if it is listed there. " +
        "A page already published stays at its address until you Delete the piece.";
    return now + '<div class="lib-lockask" role="group" aria-labelledby="le-lockq-' + esc(r.id) + '"><p class="lib-line" id="le-lockq-' + esc(r.id) + '">' + esc(text) + "</p>" +
      '<div class="lib-bwords">' + word("data-lockyes", r.id, ask.to ? "Allow it" : "Keep it team only", false, ": " + r.title) + word("data-lockno", r.id, "Cancel") + "</div></div>";
  }
  // The confirmed change: one PATCH of public_allowed with updated_by, so the record says who set it.
  function setLock(id) {
    var r = byId(id), ask = state.lockAsk;
    if (!r || !ask || ask.id !== id) return;
    var n = document.getElementById("le-by");
    var by = storedAuthor() || (n ? n.value.trim() : "");
    if (!by) { sayOn(id, "Add your name, so the record says who set the answer.", true); render(); return; }
    var wasListed = !!r.public_listed;
    write(TABLE_URL + "?id=eq." + encodeURIComponent(id), { method: "PATCH", body: { public_allowed: !!ask.to, updated_by: by } }).then(function () {
      state.lockAsk = null;
      sayOn(id, ask.to ? "It can go in the Public Library now." : "Team only now." + (wasListed ? " It is off the Public Library." : ""));
      return load();
    }).catch(function (e) { state.busy = false; sayOn(id, e.message, true); render(); });
  }
  // The Start form's question: a real choice, with nothing ticked until someone answers.
  function startLockHtml() {
    if (!lockReady()) return "";
    var row = function (v, label) {
      return '<label class="lib-check"><input type="radio" name="lsp-pub" id="lsp-' + v + '" value="' + v + '" required' +
        (state.startPub === (v === "yes") ? " checked" : "") + "> " + esc(label) + "</label>";
    };
    return '<fieldset class="lib-uses lib-lockq" id="lsp-q"><legend>' + esc(LOCK_Q) + ' <span class="lib-hint">(required)</span></legend>' +
      row("yes", "Yes") + row("no", "No, keep it team only") + "</fieldset>";
  }
  function settingsFor(r) { return state.settings[(r && r.division) || "cobi"] || state.settings.cobi || DEFAULT_SETTINGS; }
  // The versions a check covers, the rule the migration's header states for the check run. Listing reads the page's key
  // alone: the page is what the Public Library links, so a pass for a draft never lists a page (second read of #3572).
  // The draft's key speaks only to a new piece's draft, in its Public confirmation.
  // The version keys cpl_library_checks accepts (its version_key check in kb/migrations/2026-11-19_library_publishing_model.sql).
  var KEY_OK = /^(draft:[0-9a-f-]{36}|version:[A-Za-z0-9 ._-]{1,40}|page)$/;
  function pageKey(r) { return r && r.url ? (r.version ? "version:" + r.version : "page") : ""; }
  function draftKey(r) {
    var g = r && r.regen, rs = regenState(r);
    return g && g.draft_id && g.ready_at && (rs === "ready" || rs === "approved") ? "draft:" + g.draft_id : "";
  }
  // What Details shows: the page's check when there is a page, else the draft's.
  function checkKey(r) { return pageKey(r) || draftKey(r); }
  // A page's check counts only at the url the record names now, and only when it ran no earlier than the page last
  // changed (cpl_library.page_changed_at, when the column is there): after a url move the old url's pass offers
  // nothing, and a version relabeled to a key that passed earlier finds no check (#3560 part 2; the same rule as
  // cpl_library_set_public()). A draft's key reads the draft's newest check.
  function latestCheck(r, key) {
    var k = key === undefined ? checkKey(r) : key;
    if (!k || !state.checks) return null;
    if (/^draft:/.test(k)) return (state.draftChecks || {})[r.id + "|" + k] || null;
    if (!r.url) return null;
    var c = state.checks[r.id + "|" + k + "|" + r.url] || null;
    if (c && r.page_changed_at && !isNaN(Date.parse(r.page_changed_at)) && Date.parse(c.checked_at) < Date.parse(r.page_changed_at)) return null;
    return c;
  }
  function publicGate(r, key) {
    if (!publishingReady()) return { ok: false, absent: true, why: "The accessibility check record is not available yet, so the Public Library cannot list it." };
    if (r.remediation === "in_remediation") return { ok: false, why: "It is in remediation. The Public Library lists it once it is remediated and its accessibility check passes." };
    // A version label the check table's key check refuses: the check run skips the page and says why (#3581 second read).
    if ((key === undefined || key === pageKey(r)) && pageKey(r) && !KEY_OK.test(pageKey(r))) {
      return { ok: false, label: true, why: "Its version label, " + String(r.version).trim() + ", cannot carry an accessibility check record. " +
        "Use up to 40 letters, digits, spaces, dots, dashes or underscores in Edit the record, and the next run checks it." };
    }
    var c = latestCheck(r, key === undefined ? pageKey(r) : key);
    if (!c) return { ok: false, why: "Not yet certified. The Public Library lists it once its accessibility check passes." };
    if (c.result !== "pass") return { ok: false, check: c, why: "Its accessibility check of " + fmtDate(String(c.checked_at).slice(0, 10)) + " did not pass" +
      (typeof c.findings === "number" && c.findings > 0 ? " (" + c.findings + (c.findings === 1 ? " finding" : " findings") + ")" : "") +
      ". The Public Library lists it once a new version passes its check." };
    return { ok: true, check: c };
  }
  // A piece someone published to the Public Library that waits on its check.
  function waitsToList(r) { return !!(r && r.publish_target === "public" && !r.public_listed); }
  // A waiting piece says why it waits: a check that did not pass names its date and findings (a fail leaves it in the
  // Internal Library, #3560 part 2), and its report when the check run linked one.
  function waitWords(r, gate) {
    return (gate.check && gate.check.result !== "pass") || gate.label ? "In the Internal Library. " + gate.why
      : "In the Internal Library. The Public Library lists it once its accessibility check passes.";
  }
  function reportLink(c) {
    return c && c.report_url && /^https:\/\//.test(c.report_url) ? ' <a href="' + esc(c.report_url) + '" target="_blank" rel="noopener">The check report</a>' : "";
  }
  // The check run lists a passing piece only when it holds a public summary a person typed (#3581 second read): it
  // never copies the internal summary or the title, so a waiting piece without one says so.
  var NEEDS_SUMMARY = "Its accessibility check passed. The Public Library lists it once it has a public summary: press Publish and add one.";
  function needsSummary(r, gate) { return waitsToList(r) && gate.ok && !String(r.public_summary || "").trim(); }
  // A piece waiting on its first check shows where it is (Sam, 2026-11-26: "when it is being check for accessibility, i
  // need a progress indicator...it's just been stuck there"). library-publish.yml checks on its schedule, every three
  // hours at :41 UTC, so the card names the next run and reads the check records again each minute while it waits.
  var CHECK_CRON_MIN = 41, CHECK_CRON_EVERY_H = 3;
  function nextCheckRun(now) {
    var t = new Date(now || Date.now()), n = new Date(t.getTime());
    n.setUTCMinutes(CHECK_CRON_MIN, 0, 0);
    n.setUTCHours(Math.floor(t.getUTCHours() / CHECK_CRON_EVERY_H) * CHECK_CRON_EVERY_H);
    while (n.getTime() <= t.getTime()) n.setUTCHours(n.getUTCHours() + CHECK_CRON_EVERY_H);
    return n;
  }
  function awaitsFirstCheck(r, gate) {
    return waitsToList(r) && !!r.url && !gate.ok && !gate.check && !gate.label && !gate.absent && r.remediation !== "in_remediation";
  }
  function checkRunWords() {
    var at = nextCheckRun(), mins = Math.max(1, Math.round((at.getTime() - Date.now()) / 60000));
    return { mins: mins, when: at.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) };
  }
  // The public summary can be added while the check waits, so the piece lists the moment it passes.
  function summaryNowBtn(r) {
    return String(r.public_summary || "").trim() ? ""
      : '<div class="lib-actions-row"><button type="button" class="lib-word" data-pubtop="' + esc(r.id) + '"' + (state.busy ? " disabled" : "") +
        '>Add its public summary<span class="lib-vh"> for ' + esc(r.title) + "</span></button></div>";
  }
  function checkProgress(r) {
    var cr = checkRunWords(), mins = cr.mins, when = cr.when;
    var steps = ["Published", "Accessibility check", "Listed in the Public Library"].map(function (w, i) {
      return '<li class="' + (i === 0 ? "done" : i === 1 ? "now" : "") + '"' + (i === 1 ? ' aria-current="step"' : "") + ">" + w + "</li>";
    }).join("");
    return '<div class="lib-progress" data-checkwait="' + esc(r.id) + '" role="status">' +
      '<ol class="lib-steps" aria-label="Where it is">' + steps + "</ol>" +
      '<progress class="lib-bar" aria-label="Waiting for its accessibility check"></progress>' +
      '<p class="lib-line">Waiting for its accessibility check. The next check run starts at ' + esc(when) +
      " (in about " + mins + (mins === 1 ? " minute" : " minutes") + ") and takes a few minutes; this card updates when it finishes.</p>" + summaryNowBtn(r) + "</div>";
  }
  var checkPoll = null;
  function pollChecks() {
    var waiting = (state.rows || []).some(function (r) { return awaitsFirstCheck(r, publicGate(r)); });
    // jsdom (the tests) never re-reads: a live interval keeps Node from exiting, and a test shard then never ends.
    if (/jsdom/i.test((window.navigator && window.navigator.userAgent) || "")) return;
    if (waiting && !checkPoll) {
      checkPoll = setInterval(function () {
        if (document.hidden) return;
        loadChecks().then(render, function () {});
      }, 60000);
    } else if (!waiting && checkPoll) { clearInterval(checkPoll); checkPoll = null; }
  }
  function waitLine(r) {
    var gate = waitsToList(r) && r.url ? publicGate(r) : { ok: true };
    if (awaitsFirstCheck(r, gate)) return checkProgress(r);
    if (r.url && needsSummary(r, gate)) return '<p class="lib-line" data-pubwait="' + esc(r.id) + '">' + esc(NEEDS_SUMMARY) + "</p>";
    return !gate.ok ? '<p class="lib-line" data-pubwait="' + esc(r.id) + '">' + esc(waitWords(r, gate)) +
      (gate.check && gate.check.result !== "pass" ? reportLink(gate.check) : "") + "</p>" : "";
  }
  // Details: the check record for the version the record names now, under Sam's labels.
  function accessRows(r) {
    var st = settingsFor(r), c = latestCheck(r);
    var status = !publishingReady() ? "Not yet certified. The check record is not available yet."
      : !c ? "Not yet certified" : c.result === "pass" ? "Passed its check" : "Did not pass its check";
    return [
      ["Accessibility standard", esc(c ? c.standard : st.standard)],
      ["Check date", esc(c ? fmtDate(String(c.checked_at).slice(0, 10)) : "None recorded.")],
      ["Reviewer or tool", esc(c ? c.tool_or_reviewer : st.reviewer_or_tool)],
      ["Check record", c && c.report_url && /^https:\/\//.test(c.report_url) ? '<a href="' + esc(c.report_url) + '" target="_blank" rel="noopener">The check report</a>' : "None recorded."],
      ["Certification status", esc(status)]
    ];
  }
  function publicCell(r) {
    if (r.public_listed) {
      return "In the Public Library" + (r.listed_at ? " since " + esc(fmtDate(String(r.listed_at).slice(0, 10))) : "") +
        ', where anyone can find it on the <a href="' + PUBLIC_PAGE + '" target="_blank" rel="noopener">Public Library</a> page, and Sierra can link it.' +
        (r.public_summary ? '<br><span class="lib-pubsum">' + esc(r.public_summary) + "</span>" : "") +
        '<div class="lib-actions-row"><button type="button" class="lib-btn" data-unpub="' + esc(r.id) + '"' + (state.busy ? " disabled" : "") + ">Remove from the Public Library</button></div>" +
        '<p class="lib-hint">Removing it leaves it in the Internal Library.</p>';
    }
    if (teamOnly(r)) return esc(TEAM_ONLY_LINE);
    if (!r.url) return esc(draftsOnCard(r) ? "Not listed. Publish to Public Library on its card lists it once its page is up and its accessibility check passes." : publicReach(r));
    var gate = publicGate(r);
    // A piece waiting on its check offers the listing form once the check passes (second read of #3572).
    var firstCheck = awaitsFirstCheck(r, gate);
    if (firstCheck && state.pub !== r.id) {
      return "Waiting for its accessibility check; the next check run starts at " + esc(checkRunWords().when) + "." + summaryNowBtn(r);
    }
    if (!firstCheck && waitsToList(r) && !gate.ok) return esc(waitWords(r, gate)) + (gate.check && gate.check.result !== "pass" ? reportLink(gate.check) : "");
    if (state.pub !== r.id) {
      return (needsSummary(r, gate) ? esc(NEEDS_SUMMARY) : "In the Internal Library.") + '<div class="lib-actions-row"><button type="button" class="lib-btn" data-pub="' + esc(r.id) + '">Publish to Public Library</button></div>';
    }
    var head = '<form class="lib-form" data-pubform="' + esc(r.id) + '"><p class="lib-confirm" data-pubconfirm="' + esc(r.id) + '">' + esc(PUBLIC_CONFIRM) + "</p>";
    var cancel = '<button type="button" class="lib-btn" data-pubcancel="1">Cancel</button>';
    if (gate.absent) return head + '<p class="lib-pubwarn">' + esc(gate.why) + '</p><div class="lib-actions-row">' + cancel + "</div></form>";
    if (!gate.ok) {
      return head + '<p class="lib-pubwarn">' + esc(gate.why) + " It stays in the Internal Library until then.</p>" +
        '<div class="lib-grid">' + pubFields(r) + "</div>" +
        '<div class="lib-actions-row"><button type="submit" class="lib-btn primary"' + (state.busy ? " disabled" : "") + ">Publish to Public Library</button>" + cancel + "</div></form>";
    }
    var claude = r.home === "web" && /^https:\/\/claude\.ai\//i.test(r.url);
    var reach = publicReach(r);
    return head + "<p>The Public Library shows the title, occasion, date, the summary below, its topics and the link, and Sierra can link it. Nothing else leaves COBI.</p>" +
      (reach ? '<p class="lib-pubwarn">' + esc(reach) + "</p>" : "") +
      '<div class="lib-grid">' + pubFields(r) +
      (claude ? '<div class="lib-field wide"><label class="lib-check"><input type="checkbox" id="lp-shared" required> I set its claude.ai link to public in the Share menu</label></div>' : "") +
      "</div>" +
      '<div class="lib-actions-row"><button type="submit" class="lib-btn primary"' + (state.busy ? " disabled" : "") + ">Publish to Public Library</button>" + cancel + "</div></form>";
  }
  // Every publish form carries the Public summary and its topics, certified or not (Sam, 2026-11-25: "can you have
  // library auto add a summary I can edit so if I forget and click publish, we'll still have a summary?"). The summary
  // starts from the internal one; left empty, the form saves the internal summary in its place, so a press never
  // leaves a piece waiting on a summary nobody wrote.
  function pubFields(r) {
    var hint = String(r.summary || "").trim() ? '<p class="lib-hint">Left empty, it takes the internal summary. You can change it on the card later.</p>' : "";
    return '<div class="lib-field wide"><label for="lp-sum">Public summary</label><textarea id="lp-sum" rows="3" maxlength="600">' + esc(String(r.public_summary || r.summary || "").slice(0, 600)) + "</textarea>" + hint + "</div>" +
      '<div class="lib-field wide"><label for="lp-topics">Topics Sierra matches, separated by commas</label><input id="lp-topics" type="text" value="' + esc((r.public_topics || []).join(", ")) + '" placeholder="DSP training, developmental disabilities"></div>';
  }
  // What the form says: the summary typed, else the internal one (600 characters at most, the table's limit), and the topics.
  function readPubFields(r) {
    if (state.pubFields && state.pubFields.id === r.id && !document.getElementById("lp-sum")) return state.pubFields;
    var sum = ((document.getElementById("lp-sum") || {}).value || "").trim() || String(r.summary || "").trim();
    var topics = ((document.getElementById("lp-topics") || {}).value || "").split(",")
      .map(function (t) { return t.trim(); }).filter(Boolean).slice(0, 12);
    return { sum: sum.slice(0, 600), topics: topics };
  }
  // The Public confirmation on a ready draft's card, inside its publish form (so the name and the pictures box stay).
  function draftPublicConfirm(r) {
    var gate = publicGate(r, draftKey(r));
    var note = gate.absent ? gate.why + " Publish to Internal Library publishes it now."
      : (gate.check && gate.check.result !== "pass" ? "Its draft's accessibility check of " + fmtDate(String(gate.check.checked_at).slice(0, 10)) + " did not pass. " : "") +
        "It publishes to the Internal Library now, and the Public Library lists it once its page's accessibility check passes.";
    return '<p class="lib-confirm" data-pubconfirm="' + esc(r.id) + '">' + esc(PUBLIC_CONFIRM) + "</p>" + '<p class="why">' + esc(note) + "</p>" +
      '<button type="submit" class="lib-btn primary"' + (state.busy ? " disabled" : "") + ">" + (gate.absent ? "Publish to Internal Library" : "Publish to Public Library") + "</button>" +
      word("data-pubaskno", r.id, "Cancel", false, "publishing " + r.title);
  }

  // The filer stamps filed_at (ISO, UTC) on each version it files (Sam's call 8).
  function filedWhen(v) {
    var m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(v.filed_at || "");
    return m ? fmtDate(m[1]) + ", " + m[2] + " UTC" : (v.date || "");
  }

  function opt(v, label, cur) { return '<option value="' + esc(v) + '"' + (v === cur ? " selected" : "") + ">" + esc(label) + "</option>"; }

  // The Made for fields every form shares: the type, the typed category when it is
  // Other, and the name (a college's offered from MAP's list). `p` prefixes the ids
  // (la- add, ls- start, le- edit); the type picked since the form opened lives in
  // state.forPick[p], so a repaint shows the fields that type needs.
  function forKindPicked(p, r) { return state.forPick[p] != null ? state.forPick[p] : ((r && r.for_kind) || ""); }
  function forFields(p, r, label) {
    r = r || {};
    var kind = forKindPicked(p, r);
    var sel = '<div class="lib-field"><label for="' + p + '-forkind">' + esc(label || "Made for") + '</label><select id="' + p + '-forkind">' + opt("", "Not set", kind) +
      FOR_ORDER.map(function (k) { return opt(k, FOR_KIND[k], kind); }).join("") + "</select></div>";
    var cat = kind === "other"
      ? '<div class="lib-field"><label for="' + p + '-forcat">Category</label><input id="' + p + '-forcat" type="text" required maxlength="80" value="' + esc(r.for_category || "") + '" placeholder="Foundation, union, school district"></div>'
      : "";
    // Any other kind offers the names already used and takes a new one (Building Trades Meeting, the mock's example).
    var list = kind === "college" ? ' list="lib-names-colleges"' : kind === "district" ? ' list="lib-names-districts"' : kind ? ' list="lib-for-names"' : "";
    // All colleges names no one college, so it asks for no name (Sam, 2026-12-15).
    var name = kind && kind !== "colleges"
      ? '<div class="lib-field"><label for="' + p + '-forname">' + (kind === "college" ? "College" : kind === "district" ? "District" : kind === "community" ? "Cohort or group" : "Name") + '</label><input id="' + p + '-forname" type="text" maxlength="200"' + list + ' value="' + esc(r.for_name || "") + '" placeholder="' + (kind === "college" ? "Start typing the college\'s name" : kind === "community" ? "Optional: a cohort, program or group" : "The entity\'s name") + '"></div>'
      : "";
    return sel + cat + name;
  }
  function readFor(p) {
    var g = function (id) { var n = document.getElementById(id); return n ? n.value.trim() : ""; };
    var kind = g(p + "-forkind") || null;
    var out = { for_kind: kind, for_category: kind === "other" ? (g(p + "-forcat") || null) : null, for_name: kind && kind !== "colleges" ? (g(p + "-forname") || null) : null };
    if (kind === "college" && out.for_name && state.names && state.names.length) out.for_name = mapCollege(out.for_name) || out.for_name;
    return out;
  }
  function forProblem(f) {
    if (f.for_kind === "other" && !f.for_category) return "Type the category for Other, so the filter can offer it again.";
    return "";
  }
  // ── S801 fields (Sam, 2026-12-12) ──
  // Made by (item 9): who made the material, cpl_library.made_by (300 characters). Made for and For stay: they name the
  // audience, a different field.
  function madeByInput(p, v) {
    return '<input id="' + p + '-madeby" type="text" maxlength="300" autocomplete="off" value="' + esc(v || "") + '" placeholder="Who made it: a name, or a name and role" aria-describedby="' + p + '-madeby-h">' +
      '<span class="lib-hint" id="' + p + '-madeby-h">No email or phone number.</span>';
  }
  // Group (item 11): cpl_library.project, offered from the groups already in use; a name typed that no piece has yet
  // starts a new group (CPL Training Modules was the first asked for).
  function groupInput(p, v, asSet) {
    var names = projectNames();
    // In Details it is Part of a set of documents (the Team Library mock, 2026-12-13): optional, the hint in the box.
    if (asSet) return '<input id="' + p + '-project" type="text" list="lib-projects" maxlength="200" autocomplete="off" value="' + esc(v || "") + '" placeholder="Optional. Pick a set, or type a name to start one">';
    return '<input id="' + p + '-project" type="text" list="lib-projects" maxlength="200" autocomplete="off" value="' + esc(v || "") + '" placeholder="CPL Training Modules" aria-describedby="' + p + '-project-h">' +
      '<span class="lib-hint" id="' + p + '-project-h">' + (names.length ? "Pick one of " + names.length + " groups" : "Type a name") + ", or type a new name to start one.</span>";
  }
  // Template (item 10): when the box is ticked, what the template is for (cpl_library.template_use, 200 characters),
  // shown once the S801 migration has applied.
  var TPL_USE_MAX = 200;
  function templateFields(p, r) {
    var on = !!(r && r.template);
    var box = '<label class="lib-check" for="' + p + '-template"><input type="checkbox" id="' + p + '-template" data-tplbox="' + p + '"' + (on ? " checked" : "") +
      "> Template: a starting point for similar pieces</label>";
    if (!s801Ready()) return box;
    return box + '<div class="lib-field lib-tpluse" id="' + p + '-tpluse-w"' + (on ? "" : " hidden") + '><label for="' + p + '-tpluse">What it is a template for</label>' +
      '<input id="' + p + '-tpluse" type="text" maxlength="' + TPL_USE_MAX + '" value="' + esc((r && r.template_use) || "") + '" placeholder="CPL training modules; a college flyer; a board memo"></div>';
  }
  var KB_WHY = "Yes when what it teaches belongs in the public CPL Knowledge Base, the pages Sierra and the team read.";
  var KB_NOTE_WHY = "Once the piece is curated into cpl-knowledge-base, paste the note's path or link.";
  function projectNames() {
    var seen = {};
    (state.rows || []).forEach(function (r) { if (r.project) seen[r.project] = true; });
    return Object.keys(seen).sort();
  }
  function datalists() {
    var list = function (id, names) { return '<datalist id="' + id + '">' + names.map(function (n) { return '<option value="' + esc(n) + '">'; }).join("") + "</datalist>"; };
    var forNames = {};
    (state.rows || []).forEach(function (r) { if (r.for_name && r.for_kind !== "college" && r.for_kind !== "district") forNames[r.for_name] = true; });
    var projects = list("lib-projects", projectNames()) + list("lib-for-names", Object.keys(forNames).sort());
    if (!state.names || !state.names.length) return projects;
    return projects + list("lib-names-colleges", collegeNames()) + list("lib-names-districts", districtNames());
  }

  function editForm(r) {
    var ask = state.retireAsk === r.id;
    return '<form class="lib-form" data-editform="' + esc(r.id) + '"><h3 class="lib-title">Edit this record</h3>' +
      "<p>Each edit keeps the record as it was in the history, so it can be undone.</p>" +
      '<div class="lib-grid">' +
      '<div class="lib-field"><label for="le-status">Status</label><select id="le-status">' +
      opt("", "Not set", r.status || "") + opt("requested", "Requested", r.status) + opt("draft", "Draft", r.status) + opt("approved", "Approved", r.status) + opt("presented", "Presented", r.status) + "</select></div>" +
      '<div class="lib-field"><label for="le-seen">Seen by</label><select id="le-seen">' + seenOptions(r.seen_by || "", "Not set") + "</select></div>" +
      forFields("le", r) +
      '<div class="lib-field"><label for="le-madeby">Made by</label>' + madeByInput("le", r.made_by || "") + "</div>" +
      // Group (Sam, 2026-12-12, item 11; "Grouped with" since 2026-12-02): cpl_library.project; the column keeps its name.
      '<div class="lib-field wide"><label for="le-project">Group</label>' + groupInput("le", r.project || "") + "</div>" +
      (r.url
        ? '<div class="lib-field wide"><label for="le-url">Link to the file</label><input id="le-url" type="url" readonly aria-describedby="le-url-h" value="' + esc(r.url) +
          '"><span class="lib-line" id="le-url-h">' + esc(RW("edit_link_note")) + "</span></div>"
        : draftsOnCard(r) ? ""
        : '<div class="lib-field wide"><label for="le-url">Link to the file</label><input id="le-url" type="url" value="" placeholder="https://studentrcc.sharepoint.com/..."></div>') +
      knowledgeFields("le", r) +
      (publishingReady() ? '<div class="lib-field wide"><span class="lib-seglabel">Template</span>' + templateFields("le", r) +
        "<span class=\"lib-line\">Templates show first when someone starts a new draft.</span></div>" : "") +
      '<div class="lib-field"><label for="le-by">Your name</label><input id="le-by" type="text" required value="' + esc(storedAuthor()) + '"></div>' +
      "</div>" +
      '<div class="lib-actions-row"><button type="submit" class="lib-btn primary"' + (state.busy ? " disabled" : "") + ">Save</button>" +
      '<button type="button" class="lib-btn" data-editcancel="1">Cancel</button>' +
      (ask
        ? '<span>' + esc(deleteAsk(r)) + '</span><button type="button" class="lib-btn" data-retireyes="' + esc(r.id) + '">Delete</button><button type="button" class="lib-btn" data-retireno="1">Keep it</button>'
        : '<button type="button" class="lib-btn" data-retire="' + esc(r.id) + '">Delete</button>') +
      "</div></form>";
  }

  // The card's side column (Version 22): Open, Copy link, Publish to Public Library and Details, as words. Revise and
  // its next steps sit under the card's text (stateBlock); Edit lives in Details, beside the record it edits.
  // Sam's mock (2026-12-02): Open brings the piece up in the bar at the bottom of the page, Publish opens the Publish
  // step there, and Replace with a new version sits beside them; Copy link lives in the bar.
  function sideWords(r) {
    var open = !!state.open[r.id];
    var acts = rowWords(r) + (r.url || draftsOnCard(r) ? "" : word("data-file", r.id, "File it", r.remediation === "remediated"));
    acts += '<button type="button" class="lib-word" data-toggle="' + esc(r.id) + '" aria-expanded="' + open + '" aria-controls="lib-d-' + esc(r.id) + '">' + (open ? "Hide details" : "Details") + "</button>";
    return acts;
  }
  // The card's own flags: the state block already says where a revision stands.
  function cardFlags(r) {
    return flagsOf(r).filter(function (f) { return f !== "ready" && f !== "regen" && f !== "refresh"; });
  }
  function item(r) {
    if (inBar(r)) return compactCard(r, "lib-item");
    var open = !!state.open[r.id];
    var fl = cardFlags(r);
    var kicker = [KIND[r.kind] || r.kind, fmtDate(r.made_on)];
    if (r.version) kicker.push(/^\d+$/.test(r.version) ? "Version " + r.version : r.version);
    var acts = sideWords(r);
    var size = sizeWord(r);
    var chips = chip(r.status ? statusWord(r) : "Status: Not set", !r.status) +
      (r.public_listed ? chip("In the Public Library") : "") + (r.template ? chip("Template") : "") +
      chip("Seen by: " + seenWord(r), !r.seen_by) +
      (r.home === "not_filed" ? "" : chip(homeOf(r).label));
    return '<article class="lib-item' + (r.poster ? " has-thumb" : "") + '" aria-labelledby="lib-t-' + esc(r.id) + '">' + (r.poster ? thumb(r) : "") +
      '<div class="lib-body"><p class="lib-kicker">' + esc(kicker.filter(Boolean).join(" · ")) + "</p>" +
      '<h3 class="lib-title" id="lib-t-' + esc(r.id) + '"><button type="button" class="lib-word lib-tbtn" data-titleopen="' + esc(r.id) + '">' + esc(r.title) +
        '<span class="lib-vh">: ' + esc(titleWhat(r)) + "</span></button>" + publicTag(r) + (size ? ' <span class="lib-size">' + esc(size) + "</span>" : "") + "</h3>" +
      '<p class="lib-grouped">Group: ' + esc(groupedWord(r)) + "</p>" +
      (r.for_kind ? '<p class="lib-for">Made for <b>' + esc(forKindWord(r)) + "</b>" + (r.for_name ? " \u00b7 For <b>" + esc(r.for_name) + "</b>" : "") + "</p>" : "") +
      (r.summary ? '<p class="lib-summary">' + esc(r.summary) + "</p>" : "") +
      '<ul class="lib-chips" aria-label="Record">' + chips + "</ul>" + waitLine(r) +
      (fl.length ? '<ul class="lib-flags" aria-label="Needs attention">' + fl.map(function (f) {
        return "<li>" + esc(flagText(f, r)) + "</li>";
      }).join("") + "</ul>" : "") +
      stateBlock(r) +
      '</div><div class="lib-acts">' + acts + '<span class="lib-copyslot" id="lib-c-' + esc(r.id) + '"></span></div>' +
      '<div class="lib-details" id="lib-d-' + esc(r.id) + '"' + (open ? "" : " hidden") + ">" + (open ? details(r) : "") + "</div></article>";
  }

  function addForm() {
    var f = state.form || {};
    var filing = !!state.formFor;
    return '<form class="lib-form" id="lib-addform"><h2 class="lib-h">' + (filing ? "File " + (f.title ? esc(f.title) : "this piece") : "File a piece already made") + "</h2>" +
      "<p>" + (filing ? "" : "The Library keeps the record and links to the file. ") +
      "Put the file in the team's SharePoint folder first: an approved piece in the " +
      '<a href="' + LIBRARY_FOLDER + '" target="_blank" rel="noopener">CPLLibrary folder</a>, a draft in its Drafts folder. ' +
      "Then paste its link here.</p>" +
      '<div class="lib-grid">' +
      '<div class="lib-field wide"><label for="la-url">Link to the file</label><input id="la-url" type="url" required placeholder="https://studentrcc.sharepoint.com/..." value="' + esc(f.url || "") + '"></div>' +
      (filing ? "" :
        '<div class="lib-field wide"><label for="la-title">Title</label><input id="la-title" type="text" required value="' + esc(f.title || "") + '"></div>' +
        '<div class="lib-field"><label for="la-kind">Kind</label><select id="la-kind">' + opt("visual", "Visual (a page opened in a browser)", f.kind) + opt("deck", "Deck", f.kind) + opt("spreadsheet", "Spreadsheet", f.kind) + opt("film", "Video", f.kind) + opt("document", "Document (Word, PDF)", f.kind) + "</select></div>" +
        '<div class="lib-field"><label for="la-occasion">Occasion</label><input id="la-occasion" type="text" placeholder="Vision 2030 Noncredit Summit" value="' + esc(f.occasion || "") + '"></div>' +
        forFields("la", f) + knowledgeFields("la", f) +
        '<div class="lib-field"><label for="la-seen">Seen by</label><select id="la-seen">' + seenOptions(f.seen_by || "", "Not set") + "</select></div>" +
        '<div class="lib-field"><label for="la-status">Status</label><select id="la-status">' + opt("draft", "Draft", f.status || "draft") + opt("approved", "Approved", f.status) + opt("presented", "Presented", f.status) + "</select></div>") +
      '<div class="lib-field"><label for="la-by">Your name</label><input id="la-by" type="text" required value="' + esc(storedAuthor()) + '"></div>' +
      "</div>" +
      '<div class="lib-actions-row"><button type="submit" class="lib-btn primary"' + (state.busy ? " disabled" : "") + ">" + (filing ? "File it" : "Add") + "</button>" +
      '<button type="button" class="lib-btn" data-formcancel="1">Cancel</button></div></form>';
  }

  // ── Start a piece ───────────────────────────────────────────────────────────
  // The whole paste for a new session (Sam, 2026-09-20: "Hand over the whole
  // paste"): the ask, the command that files the draft, then what a good result is.
  function briefText(r) {
    var b = r.brief || {};
    return "Start a new piece for the CPL Library: record " + r.slug + ".\n" +
      "Kind: " + (KIND[r.kind] || r.kind) + ". Working title: " + r.title + ".\n" +
      "Occasion: " + (r.occasion || "none") + ". Needed by: " + (b.due || "not set") + ". Seen by: " + seenWord(r) + ".\n" +
      "Made for: " + (r.for_kind ? forLine(r) : "no one entity") + ".\n" +
      "It must say: " + (b.say || "") + "\n" +
      "Data and sources: " + (b.sources || "your call; fetch live data first for any CPL figure") + "\n" +
      sourcesText(r) +
      "Length, template or style: " + (b.shape || "your call") + "\n" +
      "Requested by " + (b.requested_by || r.added_by || "the team") + (b.requested_on ? " on " + fmtDate(b.requested_on) : "") + ".\n\n" +
      (r.kind === "visual" && r.for_kind && r.for_kind !== "college"
        ? "Build the page with the agency template: " + AGENCY_BUILDER + " paints a JSON brief in the DSP page's shape (" + DSP_TEMPLATE + "): the meeting, " +
          "the training facts, colleges tiered by fit, what to confirm, next steps, sources; the ELL IET page (CPLBrain/04-projects/cpl-initiative/ell-iet/) is the worked example. " +
          "The entity's own facts come from what was uploaded or a web search, never guessed. Publish it as a Claude page (the builder applies the public header), " +
          "commit the brief and the page's source to the vault beside the work, and file its link here with File it on record " + r.slug + ", which moves the record to Draft.\n"
        : "") +
      "Build it from source in the tracker repo and name the file with today's date code (YYYYMMDD_Title). " +
      "Send me the file. I put it in the Drafts folder of the Library's SharePoint folder (CPLLibrary) " +
      "and paste its link with File it on record " + r.slug + ", which moves the record to Draft.\n" +
      "A good result: the draft opens from the Library, under In development, at step 2, Draft.";
  }

  // ── Changes to make ─────────────────────────────────────────────────────────
  // Sam, 2026-10-25: "before I send out the link to the ELL visual in the Library,
  // I'd like to request some edits from the Library edit form but there's no place
  // for me to enter my comments and then Refresh based on the input. That would be
  // needed for the Coordinator Guide and other visuals as well." The record's
  // refresh_note held figures to bring up to date; it now holds any change a reader
  // asks for. The page cannot rebuild a piece: a session does, from its source,
  // with the paste below or in the scheduled run (scheduled_sessions.md, step 6),
  // and empties the box when the revision is in.
  function requestText(r) {
    var g = r.regen || {}, rs = regenState(r);
    var asked = rs ? [g.requested_by, stamp(g.requested_at)].filter(Boolean).join(", ")
      : [r.updated_by, fmtDate(r.updated_at)].filter(Boolean).join(", ");
    var pub = !!r.public_listed;
    return "Revise a CPL Library piece: record " + r.slug + ", " + r.title + ".\n" +
      "Its link: " + (r.url || "not filed yet") + ".\n" +
      "Its source: " + (r.rebuild_from || "not recorded; find it from the record and the vault, and record it with the revision") + ".\n" +
      "Changes to make" + (asked ? " (" + asked + ")" : "") + ":\n" +
      (r.refresh_note || "None typed: rebuild it from its source, the documents below and the current data.") + "\n" +
      sourcesText(r) + "\n" +
      (rs === "waiting" && (g.based_on_draft || g.based_on_url)
        ? "These are more changes to the draft that is not public yet, not to the public copy: start from " +
          (g.based_on_draft ? "draft " + g.based_on_draft + " (select html from cpl_library_drafts where id = '" + g.based_on_draft + "')" : g.based_on_url) +
          ", which already carries the earlier changes, and keep them.\n"
        : "") +
      (rs === "approved" && g.draft_id
        ? "The draft from the card is approved (" + [g.approved_by, stamp(g.approved_at)].filter(Boolean).join(", ") + "): library-publish.yml publishes it in its next run " +
          "(every three hours); dispatch that workflow to publish it now. Nothing else to do.\n"
        : rs === "approved"
        ? "The draft is approved (" + [g.approved_by, stamp(g.approved_at)].filter(Boolean).join(", ") + "): " + (g.draft_url || "its draft") +
          " replaces the public copy. Rerun scripts/library_page.py from it, add the version to the record, empty Changes to make and clear regen.\n"
        : "Rebuild it from its source with these changes and keep its link. " +
          (pub
            ? (g.publish === "replace"
              ? "The requester asked that it replace the public copy at once: publish the draft, rerun scripts/library_page.py so the Pages copy follows, add the version, empty Changes to make and clear regen. "
              : "It is on the public library, so publish the draft at its own link and put that link on the record (regen.ready_at and regen.draft_url); the public copy stays until someone presses Replace the public copy. ")
            : "Republish a Claude page to the same artifact, add the version to the record, empty Changes to make and clear regen. ") +
          "Record writes go through a committed receipt (Rule 10).\n" +
          // Revise and remediate (Sam, 2026-10-29): every rebuild comes back accessible.
          "Remediate the draft before you hand it over: a page against npm run a11y (add its target to a11y.config.js if it has none); " +
          "a deck, document, workbook or PDF through library_remediate.js's inspect and finish (require it in Node, as tests/library.test.js does), " +
          "answering what it lists (alt text, slide titles, contrast, reading order). Say in the version you add what it fixed.\n") +
      "A good result: the card shows the revision (or its draft, with Replace the public copy), and no longer lists a rebuild as requested.";
  }

  // The documents a piece is built from, in the paste: a link opens as it stands; a
  // pasted text is read from the record (it can run to 60,000 characters).
  function sourcesText(r) {
    var list = sourceList(r);
    if (!list.length) return "";
    var pasted = list.some(function (x) { return !x.url; });
    return "Documents to work from:\n" + list.map(function (x) {
      return "- " + x.title + (x.url ? ": " + x.url : ": text pasted into the record, " + String(x.text || "").length.toLocaleString("en-US") + " characters") +
        (x.added_by ? " (added by " + x.added_by + (x.added_on ? ", " + fmtDate(x.added_on) : "") + ")" : "");
    }).join("\n") + "\n" +
      (pasted ? "Read the pasted text with: select sources from cpl_library where slug = '" + r.slug + "';\n" : "");
  }

  // ── Revise ──────────────────────────────────────────────────────────────────
  // The card's Revise and remediate (Sam, 2026-10-29: "Maybe make Revise 'Revise and
  // Remediate'") opens the one box with this piece picked; its form lives there.
  function reviseBtn(r) {
    if (r.remediation === "in_remediation" && !r.url) return resumeBtn(r);
    return '<button type="button" class="lib-btn' + (regenState(r) ? "" : " primary") + '" data-revise="' + esc(r.id) + '">' +
      (regenState(r) === "ready" ? "Ask for more changes" : REDRAFT) + '<span class="lib-vh"> ' + esc(r.title) + "</span></button>";
  }
  // Finish remediation (S554; Sam, 2026-11-02: the team's remediations sat at In remediation with
  // "no intuitive way" to complete them). A remediation runs in this browser on the person's own
  // copy and the Library keeps only the record, so a record left In remediation is finished by
  // choosing that file again: this chooser opens the report bound to the record it sits on.
  function resumeBtn(r) {
    return '<label class="lib-btn primary lib-resume" for="lib-resume-' + esc(r.id) + '">Finish remediation<span class="lib-vh"> of ' + esc(r.title) + "</span></label>" +
      '<input id="lib-resume-' + esc(r.id) + '" class="lib-vh" type="file" accept="' + REM_ACCEPT + '" data-resume="' + esc(r.id) + '">';
  }
  function resumeFile(id, f) {
    var r = byId(id);
    if (!r || !f) return;
    var ext = extOf(f.name);
    if (!REMEDIABLE[ext]) { say(whyNot(ext), true); render(); return; }
    if (remUnsaved(state.rem) && !window.confirm("Open " + f.name + "? This report's answers are not in a downloaded file yet, and they will go.")) return;
    setPick({ name: f.name, file: f, recordId: r.id, recordTitle: r.title });
    startRemediate(state.pick);
    if (r.file_name && f.name !== r.file_name) { say("This record started from " + r.file_name + ". The report reads " + f.name + ", and its download updates " + r.title + "."); render(); }
    var h = document.getElementById("lib-rem-h"); if (h && h.focus) h.focus();
  }
  function srcWords(x) {
    return x.url
      ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.title) + "</a>"
      : esc(x.title) + ' <span class="lib-muted">(pasted text, ' + esc(String(x.text || "").length.toLocaleString("en-US")) + " characters)</span>";
  }
  function srcListHtml(list) {
    return '<ul class="lib-srcs">' + list.map(function (x) { return "<li>" + srcWords(x) + "</li>"; }).join("") + "</ul>";
  }
  // What the card says while a request is open.
  function regenWords(r) {
    var g = r.regen || {}, rs = regenState(r);
    // A new piece drafts on its card, so its request names no run and no session.
    if (rs === "waiting" && draftsOnCard(r)) {
      return esc((g.based_on_draft ? "Changes to the draft asked by " : "Draft asked by ") + (g.requested_by || "the team") + ", " + stamp(g.requested_at) +
        ". " + draftWord(r) + " makes it right here.");
    }
    if (rs === "waiting" && sharePointOnly(r)) {
      return esc("Rebuild requested by " + (g.requested_by || "the team") + ", " + stamp(g.requested_at) + ". Its file is on SharePoint, which a session cannot open yet: " +
        "RCCD has not approved the Microsoft 365 connector. Download a copy of the file from SharePoint, then press Change what you asked " +
        "and add that copy as a document to work from; the next scheduled run rebuilds it.");
    }
    if (rs === "waiting" && (g.based_on_draft || g.based_on_url)) {
      var pv = r.version && /^\d+$/.test(r.version) ? parseInt(r.version, 10) : null;
      if (isNewPiece(r)) return esc("More changes asked by " + (g.requested_by || "the team") + ", " + stamp(g.requested_at) + ". " + NEXT_DRAFT_NEW + " The draft you have stays in the record." +
        (draftsHere(r) ? "" : " The next scheduled run makes this one; Other ways to make it, below, starts it in a session now."));
      return esc("More changes asked by " + (g.requested_by || "the team") + ", " + stamp(g.requested_at) + ", on top of " +
        (pv ? "Version " + (pv + 1) + ", the draft" : "the draft") + "; its changes are kept. " +
        (pv ? "Version " + pv + " stays public." : "The public copy stays as it is.") +
        (canDraftHere(r) ? "" : " The next scheduled run makes this one; Other ways to make it, below, starts it in a session now."));
    }
    if (rs === "waiting") {
      // Where drafting here works, the card names no session (Sam, #4456): Make the draft, below, is the way.
      if (canDraftHere(r)) return esc("Changes asked by " + (g.requested_by || "the team") + ", " + stamp(g.requested_at) + ".");
      return esc("Rebuild requested by " + (g.requested_by || "the team") + ", " + stamp(g.requested_at) + ". The next scheduled run rebuilds it from its source" +
        (sourceList(r).length ? " and the documents" : "") + " and remediates it; Other ways to make it, below, starts it in a session now.");
    }
    if (rs === "ready") {
      // Name the draft's version (Sam, 2026-11-05: the card said "Version 2" and he read
      // the draft as missing; the number on the card is the public one, the draft is the next).
      var cur = r.version && /^\d+$/.test(r.version) ? parseInt(r.version, 10) : null;
      return (cur ? "Version " + (cur + 1) + " is ready to review" : "A draft is ready") +
        (g.ready_at ? " (" + esc(stamp(g.ready_at)) + ")" : "") +
        // The one Open the draft button sits on the card (item 7), so this line names no second way to it.
        (g.draft_url || g.draft_id ? "" : ": its link is not recorded") +
        (cur ? ". Version " + cur + " stays public until you replace it." : ". The public copy stays as it is until you replace it.");
    }
    if (rs === "approved") {
      return esc((g.approved_by ? "Approved by " + g.approved_by + (g.approved_at ? ", " + stamp(g.approved_at) : "") : "Approved") +
        ". The next scheduled run replaces the public copy with the draft" + (g.draft_id ? " (every three hours)." : "."));
    }
    return "";
  }
  // Make the draft needs a public copy on GitHub Pages to revise from, and something to change. The copy is the folder
  // the record's url names (pagesFolder; #4456), the one library-revise-draft reads, never a folder built from the slug.
  function canDraftHere(r) {
    var pasted = sourceList(r).some(function (x) { return !x.url && x.text; });
    var linkOnly = !!(r.regen && r.regen.based_on_url && !r.regen.based_on_draft);
    return !!(pagesFolder(r.url) && !sharePointOnly(r) && !linkOnly && (r.refresh_note || pasted));
  }
  function g0Replace(r) { return !!(r.regen && r.regen.publish === "replace"); }
  // Make the draft (Sam, #4456, Dec 9, 2026: "Make the draft", a filled button, the only one in its box). The Library's
  // rule, which Sam confirmed the same day: the action that finishes a step is a filled .lib-btn.primary; every other
  // action stays an underlined lib-word.
  var MAKE_DRAFT = "Make the draft";
  // The request's two choices (Sam, 2026-12-13): Include a quiz, and Keep the document's words as written. Ticked here
  // before the draft is made, kept for the visit in state.reqFlags, and sent as booleans (quiz, as_written) on every
  // call to library-revise-draft (plan, part, assemble and a revision); the function stores them on the record's regen,
  // so a later redraft starts from what the record says.
  var QUIZ_SECTION_ID = "h-take-a-quiz";
  // Keep the document's quiz (quiz_keep) and Based on (based_on, a Library piece's id) join them (Sam, 2026-12-15): the
  // quiz is one choice of three, Keep the document's quiz, Write a new quiz or No quiz.
  function savedFlags(r) {
    var g = (r && r.regen) || {}, b = (r && r.brief) || {};
    var keep = g.quiz_keep === true || b.quiz_keep === true;
    return { quiz: !keep && (g.quiz === true || b.quiz === true), quiz_keep: keep, as_written: g.as_written === true || b.as_written === true,
      based_on: g.based_on || b.based_on || null };
  }
  function flagsFor(r) {
    var id = r && r.id, q = id && document.getElementById("dn-quiz-" + id), a = id && document.getElementById("dn-asis-" + id);
    var k = id && document.getElementById("dn-quizkeep-" + id), bo = id && document.getElementById("dn-based-" + id);
    var f = (id && state.reqFlags[id]) || savedFlags(r);
    var keep = k ? !!k.checked : !!f.quiz_keep;
    return { quiz: !keep && (q ? !!q.checked : !!f.quiz), quiz_keep: keep, as_written: a ? !!a.checked : !!f.as_written,
      based_on: bo ? (bo.value || null) : (f.based_on || null) };
  }
  function flagBoxes(r) {
    var f = state.reqFlags[r.id] || savedFlags(r), id = esc(r.id);
    if (state.drafting === r.id || (state.draftJob && state.draftJob.id === r.id))
      return '<p class="lib-line lib-flagwords">Keep the document\'s words as written: ' + (f.as_written ? "Yes" : "No") + " \u00b7 Include a quiz: " + (f.quiz ? "Yes" : "No") +
        (f.quiz_keep ? " \u00b7 Keep the document's quiz: Yes" : "") + (f.based_on && byId(f.based_on) ? " \u00b7 Based on: " + esc(byId(f.based_on).title) : "") + "</p>";
    return '<div class="lib-flagboxes">' +
      '<label class="lib-check" for="dn-quiz-' + id + '"><input type="checkbox" id="dn-quiz-' + id + '" data-reqflag="' + id + '"' + (f.quiz ? " checked" : "") + "> Include a quiz</label>" +
      '<span class="lib-hint">Claude writes a short Take a Quiz section at the end, drawn from the page itself.</span>' +
      '<label class="lib-check" for="dn-asis-' + id + '"><input type="checkbox" id="dn-asis-' + id + '" data-reqflag="' + id + '"' + (f.as_written ? " checked" : "") + "> Keep the document's words as written</label>" +
      '<span class="lib-hint">For contracts, regulations, memos and anything quoted: Claude adds only headings, the contents list and accessibility fixes.</span></div>';
  }
  var REVISE_DRAFT = "Revise the draft";
  // Revise (Sam, 2026-12-15: "rename the Draft button to Revise"): once the Library holds a draft of a new piece, the
  // filled button that drafts reads Revise. Make the draft is the first draft's word only; a piece with a public copy
  // keeps Revise the draft (his ruling of the same day).
  var REVISE = "Revise";
  function hasDraft(r) {
    var g = (r && r.regen) || {};
    return !!(g.draft_id || g.based_on_draft || (Array.isArray(g.earlier) && g.earlier.some(function (e) { return e && e.draft_id; })));
  }
  function draftWord(r) { return isNewPiece(r) ? (hasDraft(r) ? REVISE : MAKE_DRAFT) : REVISE_DRAFT; }
  function makeDraftForm(r) {
    var first = isNewPiece(r) && !regenState(r) && state.drafting !== r.id && !(state.draftJob && state.draftJob.id === r.id);
    return '<form data-draftnowform="' + esc(r.id) + '"' + (first ? ' class="lib-sbform"' : "") + ">" + (first ? draftSettings(r) : flagBoxes(r)) + nameOrField("dn-by-", r.id) +
      '<button type="submit" class="lib-btn primary"' + (state.busy ? " disabled" : "") + ">" + draftWord(r) + "</button></form>";
  }
  // Every choice for a new piece's first draft, once, in its sidebar above Make the draft (Sam, 2026-12-15: "it might
  // make sense to put all the choices needed to draft a new doc into the side bar. Many of the choices are repeated but
  // don't carry over"; the mock he approved the same day). Start asks only for the file, the title, the name and the
  // instructions; what is set here is what the draft uses, saved on the record when Make the draft is pressed.
  function draftSettings(r) {
    var id = esc(r.id), b = r.brief || {}, f = state.reqFlags[r.id] || savedFlags(r);
    var qm = f.quiz_keep ? "keep" : f.quiz ? "new" : "none";
    var radio = function (v, rid, label, hint) {
      return '<label class="lib-check" for="' + rid + id + '"><input type="radio" name="dn-quizmode-' + id + '" id="' + rid + id + '" value="' + v + '" data-reqflag="' + id + '"' +
        (qm === v ? " checked" : "") + "> " + esc(label) + "</label>" + (hint ? '<span class="lib-hint">' + esc(hint) + "</span>" : "");
    };
    var models = pieceLabels().filter(function (x) { return x.id !== r.id; });
    var based = '<div class="lib-field wide"><label for="dn-based-' + id + '">Based on</label><select id="dn-based-' + id + '" data-reqflag="' + id + '" aria-describedby="dn-based-h-' + id + '">' +
      opt("", "No model: the Library's own look", f.based_on || "") + models.map(function (x) { return opt(x.id, x.label, f.based_on || ""); }).join("") + "</select>" +
      '<span class="lib-hint" id="dn-based-h-' + id + '">Claude follows the chosen piece\'s sections, their order and its look; the words still come from your documents. Templates are listed first.</span></div>';
    var held = state.sbPub && Object.prototype.hasOwnProperty.call(state.sbPub, r.id) ? state.sbPub[r.id] : null;
    var answered = !!b.public_answered, pubYes = held === true || (held === null && answered && !teamOnly(r)), pubNo = held === false || (held === null && answered && teamOnly(r));
    var pub = lockReady() ? '<fieldset class="lib-uses lib-lockq" id="dn-pubq-' + id + '"><legend>' + esc(LOCK_Q) + ' <span class="lib-hint">(required)</span></legend>' +
      '<label class="lib-check" for="dn-pubyes-' + id + '"><input type="radio" name="dn-pub-' + id + '" id="dn-pubyes-' + id + '" value="yes"' + (pubYes ? " checked" : "") + "> Yes</label>" +
      '<label class="lib-check" for="dn-pubno-' + id + '"><input type="radio" name="dn-pub-' + id + '" id="dn-pubno-' + id + '" value="no"' + (pubNo ? " checked" : "") + "> No, keep it team only</label></fieldset>" : "";
    var kinds = [["visual", "Visual (a page opened in a browser)"], ["deck", "Deck"], ["spreadsheet", "Spreadsheet"], ["film", "Video"], ["document", "Document (Word, PDF)"]];
    if (r.kind === "keep") kinds.push(["keep", "Keep the original file type"]);
    return '<fieldset class="lib-uses lib-startflags" id="dn-choices-' + id + '"><legend>Before the draft</legend>' +
        '<label class="lib-check" for="dn-asis-' + id + '"><input type="checkbox" id="dn-asis-' + id + '" data-reqflag="' + id + '"' + (f.as_written ? " checked" : "") + "> Keep the document's words as written</label>" +
        '<span class="lib-hint">For a module, contract, regulation, memo or anything quoted: Claude adds only headings, the contents list and accessibility fixes.</span></fieldset>' +
      '<fieldset class="lib-uses" id="dn-quizq-' + id + '"><legend>Quiz</legend>' +
        radio("keep", "dn-quizkeep-", "Keep the document's quiz", "Its questions and answers word for word, made clickable and accessible.") +
        radio("new", "dn-quiz-", "Write a new quiz", "Claude writes a short Take a Quiz section from the page, in place of any quiz the document has.") +
        radio("none", "dn-quiznone-", "No quiz", "") + "</fieldset>" +
      based + pub +
      '<div class="lib-grid">' + forFields("sb", r, "Made for") +
        '<div class="lib-field"><label for="sb-seen">Seen by</label><select id="sb-seen">' + seenOptions(r.seen_by || "team") + "</select></div>" +
        '<div class="lib-field"><label for="sb-kind">Kind</label><select id="sb-kind">' + kinds.map(function (k) { return opt(k[0], k[1], r.kind || "visual"); }).join("") + "</select></div>" +
        '<div class="lib-field"><label for="sb-project">Group</label>' + groupInput("sb", r.project || "") + "</div></div>" +
      '<details class="lib-more" id="sb-more"' + (state.sbMoreOpen ? " open" : "") + '><summary>More about it (optional): occasion, needed by, made by, data and sources, length or style</summary><div class="lib-grid">' +
        '<div class="lib-field"><label for="sb-occasion">Occasion</label><input id="sb-occasion" type="text" value="' + esc(r.occasion || "") + '" placeholder="Vision 2030 Noncredit Summit"></div>' +
        '<div class="lib-field"><label for="sb-due">Needed by</label><input id="sb-due" type="text" value="' + esc(b.due || "") + '" placeholder="The week of the summit"></div>' +
        '<div class="lib-field"><label for="sb-madeby">Made by</label>' + madeByInput("sb", r.made_by || "") + "</div>" +
        '<div class="lib-field wide"><label for="sb-sources">Data and sources</label><input id="sb-sources" type="text" value="' + esc(b.sources || "") + '" placeholder="live_metrics.json, the funding model, last year\'s deck"></div>' +
        '<div class="lib-field wide"><label for="sb-shape">Length or style</label><input id="sb-shape" type="text" value="' + esc(b.shape || "") + '"></div></div></details>' +
      '<div class="lib-field wide"><label for="sb-say">Instructions</label><textarea id="sb-say" rows="3" aria-describedby="sb-say-h">' + esc(b.say || "") + "</textarea>" +
        '<span class="lib-hint" id="sb-say-h">What you typed at Start, carried over. Change it here.</span></div>';
  }
  // Make the draft on the first draft: the choices go on the record (one PATCH, under the name of whoever presses it),
  // then the draft starts with them.
  function saveSettingsThenDraft(id) {
    var r = byId(id);
    if (!r) return;
    var g = function (k) { var n = document.getElementById(k); return n ? n.value.trim() : ""; };
    var n = document.getElementById("dn-by-" + id), by = (n ? n.value.trim() : "") || storedAuthor();
    var focus = function (k) { var x = document.getElementById(k); if (x) x.focus(); };
    if (!by) { sayOn(id, "Add your name, so the record says who asked for the draft.", true); render(); focus("dn-by-" + id); return; }
    var pubPick = document.querySelector('input[name="dn-pub-' + id + '"]:checked');
    if (lockReady() && !pubPick) { sayOn(id, "Answer " + LOCK_Q + " with Yes or No.", true); render(); focus("dn-pubyes-" + id); return; }
    var madeFor = readFor("sb"), fp = forProblem(madeFor);
    // The system is the Chancellor's Office, never a college (Sam, 2026-12-12), here as at Start.
    if (madeFor.for_kind === "college" && isSystemName(madeFor.for_name)) madeFor = { for_kind: "co", for_category: null, for_name: madeFor.for_name };
    if (fp) { sayOn(id, fp, true); render(); return; }
    var say = g("sb-say");
    if (!say && !canDraftNew(Object.assign({}, r, { brief: {} }))) { sayOn(id, "Say in Instructions what the piece must say.", true); render(); focus("sb-say"); return; }
    var flags = flagsFor(r);
    state.reqFlags[id] = flags;
    var brief = Object.assign({}, r.brief || {}, { say: say || null, quiz: flags.quiz, quiz_keep: flags.quiz_keep, as_written: flags.as_written,
      based_on: flags.based_on, public_answered: !!pubPick, due: g("sb-due") || null, sources: g("sb-sources") || null, shape: g("sb-shape") || null });
    var body = { kind: g("sb-kind") || r.kind, seen_by: g("sb-seen") || r.seen_by || "team", occasion: g("sb-occasion") || null,
      for_kind: madeFor.for_kind, for_category: madeFor.for_category, for_name: madeFor.for_name,
      made_by: (g("sb-madeby") || r.made_by || by).slice(0, 300), project: g("sb-project") ? g("sb-project").slice(0, 200) : null, brief: brief, updated_by: by };
    if (pubPick) body.public_allowed = pubPick.value === "yes";
    rememberAuthor(by);
    state.busy = true; render();
    write(TABLE_URL + "?id=eq." + encodeURIComponent(id), { method: "PATCH", body: body })
      .then(function () { state.busy = false; return load(); })
      .then(function () { return draftNow(id, by); })
      .catch(function (e) { state.busy = false; sayOn(id, e.message, true); render(); });
  }
  // Other ways to make it: the session route, kept behind one word (Sam, #4456). Closed where Make the draft works,
  // open where it cannot (a SharePoint-only or link-only source, or no public copy to revise); a press flips it.
  function otherWaysOpen(r, here) { return Object.prototype.hasOwnProperty.call(state.otherWays, r.id) ? !!state.otherWays[r.id] : !here; }
  function otherWaysWord(r, here) {
    return '<button type="button" class="lib-word" data-otherways="' + esc(r.id) + '" aria-expanded="' + (otherWaysOpen(r, here) ? "true" : "false") +
      '" aria-controls="lib-ow-' + esc(r.id) + '">Other ways to make it<span class="lib-vh"> ' + esc(r.title) + "</span></button>";
  }
  function otherWaysHtml(r, here) {
    if (!otherWaysOpen(r, here)) return "";
    return '<div class="lib-other" id="lib-ow-' + esc(r.id) + '"><p class="why">A Claude session can make it instead: Copy for a session copies the request to paste into a new session, and the next scheduled run picks it up as well.</p>' +
      '<div class="lib-next">' + requestWord(r, false, "Copy for a session") + "</div></div>";
  }
  // The card's message line, and Try again under a draft that failed (Sam, #4456).
  function msgHtml(r) {
    // A new piece drafting a part at a time shows one bar on the card, here under Make the draft (Sam, 2026-12-10: "Keep
    // only the one under Make the draft."); the card opened in the bottom bar shows this same one and no second copy.
    if (state.draftJob && state.draftJob.id === r.id) return draftJobProgress(state.draftJob) +
      (state.msgFor === r.id && state.message ? '<p class="lib-msg" role="status">' + esc(state.message) + "</p>" : "");
    if (!(state.msgFor === r.id && state.message && !pubActive(r))) return "";
    return '<p class="lib-msg' + (state.msgErr ? " err" : "") + '" role="status">' + esc(state.message) + "</p>" +
      (state.msgErr && state.retryFor === r.id ? '<div class="lib-next">' + word("data-draftretry", r.id, "Try again", false, "making the draft of " + r.title) + "</div>" : "");
  }
  function draftNow(id, byName, lead) {
    var r = byId(id);
    var fresh = isNewPiece(r) && !regenState(r);
    if (!r || (regenState(r) !== "waiting" && !fresh)) return;
    var n = document.getElementById("dn-by-" + id), by = byName || (n ? n.value.trim() : "") || storedAuthor();
    if (!by) { sayOn(id, "Add your name, so the record says who asked for the draft.", true); render(); return; }
    rememberAuthor(by);
    var flags = flagsFor(r);
    state.reqFlags[id] = flags;
    var h = headers({ "Content-Type": "application/json" }), tok = reviewerToken();
    if (tok && !teamPhrase()) h.Authorization = "Bearer " + tok;
    state.busy = true; state.drafting = id; state.retryFor = null; sayOn(id, (lead ? lead + " " : "") + (isNewPiece(r) ? "Claude is drafting " + r.title + " from its brief and documents." : "Claude is drafting the changes to " + r.title + ". This takes about a minute.")); render(); focusState(id);
    var run = isNewPiece(r) ? draftInParts(id, by, h, flags) : window.fetch(REVISE_DRAFT_URL, { method: "POST", headers: h, body: JSON.stringify({ id: id, by: by, quiz: flags.quiz, as_written: flags.as_written, quiz_keep: !!flags.quiz_keep, based_on: flags.based_on || null }) })
      .then(function (res) { return res.json().then(function (j) { return { ok: res.ok, j: j || {} }; }); });
    return run
      .then(function (o) {
        state.busy = false; state.drafting = null; state.draftJob = null;
        if (!o.ok) throw new Error((o.j.error || "The draft was not made.") + (o.j.summary ? " The model said: " + o.j.summary : ""));
        sayOn(id, "The draft is ready: " + (o.j.summary || "open it to read the changes.") +
          (o.j.google_closed && o.j.google_closed.length ? " Not opened (share it as Anyone with the link, then draft again): " + o.j.google_closed.join("; ") + "." : "") +
          (o.j.new_piece ? " Open it, then publish it to the Internal or the Public Library when it reads right." : o.j.replaces_now ? " It replaces the public copy in the next scheduled run." : " Open it, then Replace the public copy when it reads right."));
        return load().then(function () { focusState(id); });
      // A failed draft says what went wrong and offers Try again, here on the card (Sam, #4456: a failed draft never
      // sends the person to a session; that route stays under Other ways to make it).
      }).catch(function (e) { state.busy = false; state.drafting = null; state.draftJob = null; sayOn(id, e.message, true); state.retryFor = id; render(); focusState(id); });
  }
  // A new piece drafts whole, however long, a part at a time (Sam, 2026-12-10: "i want short or long pieces to draft
  // whole, so as long as we have the progress bar showing how long it might take"). The function plans the page, writes
  // each section in its own call, then assembles and checks the page and stores it; every call answers inside the edge
  // window. The parts wait here, in this tab, until the last step stores the draft, so closing the tab drops them and
  // Make the draft starts again. The bar counts the steps and estimates the time left from the parts already written.
  function draftInParts(id, by, h, flags) {
    var job = state.draftJob = { id: id, phase: "plan", total: 0, done: 0, started: Date.now(), partMs: [] };
    flags = flags || { quiz: false, as_written: false };
    function post(extra) {
      var payload = { id: id, by: by, quiz: !!flags.quiz, as_written: !!flags.as_written, quiz_keep: !!flags.quiz_keep, based_on: flags.based_on || null };
      Object.keys(extra).forEach(function (k) { payload[k] = extra[k]; });
      return window.fetch(REVISE_DRAFT_URL, { method: "POST", headers: h, body: JSON.stringify(payload) })
        .then(function (res) { return res.json().then(function (j) { return { ok: res.ok, j: j || {} }; }); });
    }
    render();
    return post({ step: "plan" }).then(function (o) {
      // A piece the function drafts from an earlier draft answers in one go; its reply is the draft itself.
      if (!o.ok || !o.j.plan) return o;
      var plan = o.j.plan, parts = [];
      job.total = plan.sections.length; job.phase = "part"; job.planMs = Date.now() - job.started; render();
      function next(k) {
        if (k >= plan.sections.length) {
          job.phase = "assemble"; render();
          return post({ step: "assemble", plan: plan, parts: parts });
        }
        var t0 = Date.now();
        // The quiz draws from the page: its part goes with the parts already written (the function checks each).
        var one = { step: "part", plan: plan, index: k };
        if (plan.sections[k] && plan.sections[k].id === QUIZ_SECTION_ID) one.parts = parts.slice(0, k);
        return post(one).then(function (p) {
          if (!p.ok) return p;
          parts[k] = p.j.html; job.done = k + 1; job.partMs.push(Date.now() - t0); render();
          return next(k + 1);
        });
      }
      return next(0);
    });
  }
  // Seconds left: the parts still to write at the average of those written (a minute each until one is), plus the
  // assembly; null while the plan is still coming, since the plan is what says how long the page is.
  function draftSecondsLeft(job) {
    if (!job || job.phase === "plan" || !job.total) return null;
    var per = job.partMs.length ? job.partMs.reduce(function (a, b) { return a + b; }, 0) / job.partMs.length : 60000;
    return Math.round(((job.total - job.done) * per + 15000) / 1000);
  }
  function aboutTime(sec) {
    if (sec == null) return "";
    if (sec < 60) return "under a minute";
    var m = Math.round(sec / 60);
    return "about " + m + " minute" + (m === 1 ? "" : "s");
  }
  function draftJobProgress(job) {
    var steps = job.total + 2, at = job.phase === "plan" ? 0 : job.phase === "assemble" ? job.total + 1 : 1 + job.done;
    var pct = Math.max(5, Math.round(at / steps * 100));
    var label = job.phase === "plan" ? "Planning the page" : job.phase === "assemble" ? "Putting the page together"
      : "Writing part " + Math.min(job.done + 1, job.total) + " of " + job.total;
    var left = draftSecondsLeft(job);
    var note = job.phase === "plan" ? "Claude is reading the brief and the documents and planning the page; the plan says how long it will take."
      : (aboutTime(left) ? aboutTime(left) + " left. " : "") + "Keep this tab open until the draft is stored.";
    return '<div class="lib-job" data-job="redraft" role="status"><p class="lib-jobstep">' + esc(label) + "</p>" +
      '<div class="lib-meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="Drafting, ' +
      esc(label) + '"><span style="width:' + pct + '%"></span></div><p>' + pct + "%</p><p>" + esc(note) + "</p></div>";
  }
  // A draft from the card lives in cpl_library_drafts, behind the team phrase: read it and
  // open it as a page of its own in a new tab.
  // The draft opens inside a sandboxed frame (COBIx on #3077, 2026-11-10): a blob: URL made here takes on this page's
  // origin, so script in a draft built from a pasted document could have read the team phrase and the reviewer token
  // from localStorage. The frame has no allow-same-origin, so its scripts (the theme line, Ask Sierra) run in an opaque
  // origin that can reach neither this page nor its storage; a <base> points its relative links at its Pages folder.
  function draftDoc(html, slug) {
    var base = '<base href="' + esc(PUBLIC_PAGE + (slug || "") + (slug ? "/" : "")) + '" target="_blank">';
    return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, function (h) { return h + base; }) : base + html;
  }
  // The draft opens in the bar on this page, at its own address (Sam, 2026-12-12, item 4: "the draft opens with no url,
  // just About, so it is not shareable for input from team"; r-sbbar-views-sam-2026-12-03: a click that opens a new
  // view opens it in a bar on the page). #library/piece/<id>/draft names the piece, and always opens its newest draft,
  // so the link a teammate is sent still opens the draft to read after another round of changes. The draft keeps its
  // sandbox (COBIx on #3077): a frame with no allow-same-origin, filled by srcdoc, so a draft's scripts reach neither
  // this page nor its storage; a <base> points its relative links at its Pages folder.
  function recordOfDraft(draftId) {
    return (state.rows || []).filter(function (r) {
      var g = r.regen || {};
      return g.draft_id === draftId || g.based_on_draft === draftId ||
        (Array.isArray(g.earlier) && g.earlier.some(function (x) { return x && x.draft_id === draftId; }));
    })[0] || null;
  }
  function draftHash(r) { return pieceHash(r) + "/draft"; }
  function writeHash(h) { try { window.history.replaceState(null, "", h); } catch (e) { /* a sandboxed frame */ } }
  function inDraftView(r) { return !!(r && state.bar && state.bar.id === r.id && state.bar.mode === "draft"); }
  function openDraft(draftId, recId) {
    var r = byId(recId) || recordOfDraft(draftId);
    if (!r) { say("The draft's record is not in the Library now.", true); render(); return Promise.resolve(); }
    if (state.editText && state.editText.draft !== draftId) stopEditText();
    openBar(r.id, "draft");
    state.bar.draft = draftId;
    writeHash(draftHash(r));
    say("");
    var have = state.draftView[draftId];
    if (have && have.html != null) { render(); showBar(); return Promise.resolve(); }
    state.draftView[draftId] = { loading: true };
    render(); showBar();
    return window.fetch(DRAFTS_URL + "?id=eq." + encodeURIComponent(draftId) + "&select=html,slug,library_id", { headers: headers() })
      .then(function (res) { if (!res.ok) throw new Error("The draft could not be read (" + res.status + ")."); return res.json(); })
      .then(function (rows) {
        // The draft as stored stays beside the one shown with its pictures: Edit text works on the stored one.
        if (rows && rows[0]) { rows[0].raw = String(rows[0].html || ""); rows[0].pics = []; }
        if (!rows || !rows[0] || !rows[0].library_id || !FIGURE_RE.test(rows[0].html || "")) { FIGURE_RE.lastIndex = 0; return rows; }
        FIGURE_RE.lastIndex = 0;
        return window.fetch(PICS_URL + "?library_id=eq." + encodeURIComponent(rows[0].library_id) + "&select=n,mime,data,left_out,width,height,shown_pct", { headers: headers() })
          .then(function (res) { return res.ok ? res.json() : []; }, function () { return []; })
          .then(function (pics) { rows[0].pics = pics || []; rows[0].html = draftWithPictures(rows[0].html, pics); return rows; });
      })
      .then(function (rows) {
        if (!rows || !rows[0]) throw new Error("The draft is not there.");
        var v = state.draftView[draftId] = { html: String(rows[0].html || ""), raw: rows[0].raw, pics: rows[0].pics || [], slug: rows[0].slug || "", check: null };
        render();
        // The accessibility note at the foot of the draft (item 8) comes from this check, run on the draft as stored.
        var known = state.drafts[draftId] && state.drafts[draftId].check;
        return (known ? Promise.resolve(known) : checkDraft(v.html)).then(function (c) { v.check = c || { error: "not checked" }; render(); });
      }).catch(function (e) { state.draftView[draftId] = { err: e.message || "The draft could not be read." }; render(); });
  }
  // The certification note at the foot of a Library draft (Sam, 2026-12-12, item 8: "add the accessibility
  // certification note at the bottom of all materials created in library"). The published page carries the line
  // scripts/library_check.py stamps from its own check record (#3560 part 2); a draft carries none until then
  // (library-revise-draft's new_page.mjs strips the starter's), so the draft view stamps the same block from the
  // Library's in-browser check of the draft: what was checked, the date and the standard, or what is left to fix.
  // Shown only: the stored draft is never changed here, and the check run's stamp replaces this block on publish.
  var CHECK_START = "<!-- cpl-library-check: one line from this piece's own accessibility check record (scripts/library_check.py) -->";
  var CHECK_END = "<!-- /cpl-library-check -->";
  var CHECK_STYLE = "<style>.cpl-check-line{max-width:var(--cpl-measure,none);margin:24px auto 0;padding:0 16px 24px;" +
    "font-size:.875rem;line-height:1.5;text-align:center;color:var(--cplh-muted,inherit)}" +
    ".cpl-check-line a{color:var(--cplh-link,inherit);text-decoration:underline}</style>";
  function shortDate(d) { return MONTHS[d.getMonth()].slice(0, 3) + " " + d.getDate() + ", " + d.getFullYear(); }
  function certLine(check, when) {
    var day = shortDate(when || new Date());
    if (!check || check.error) return "Accessibility: Not yet certified. The Library's check of this draft did not finish; it runs again when the page is published.";
    if (check.fix && check.fix.length) return "Accessibility: Not yet certified. The Library's check of this draft on " + day + " found " +
      check.fix.length + (check.fix.length === 1 ? " thing" : " things") + " to fix against WCAG 2.1 AA.";
    return "Accessibility: WCAG 2.1 AA, checked " + day + " in the Team Library: color contrast, alt text, heading order, link and button names, " +
      "target size, and the page's title and language.";
  }
  function withCertLine(html, check, when) {
    var page = String(html || "");
    // A page the check run already stamped keeps its own line from its check record.
    if (/<!-- cpl-library-check:/.test(page)) return page;
    var block = CHECK_START + "\n" + '<div class="cpl-check-line">' + CHECK_STYLE + "<p>" + esc(certLine(check, when)) + "</p></div>\n" + CHECK_END + "\n";
    var marks = ["<!-- Ask Sierra:", "</body>"];
    for (var k = 0; k < marks.length; k++) {
      var i = page.lastIndexOf(marks[k]);
      if (i >= 0) return page.slice(0, i) + (page.slice(0, i).slice(-1) === "\n" ? "" : "\n") + block + page.slice(i);
    }
    return page + "\n" + block;
  }
  function draftViewHtml(r) {
    var id = state.bar && state.bar.draft, v = id && state.draftView[id];
    var n = newestDraft(r), older = !!(n && n.draft && id && n.draft !== id);
    var head = '<p class="lib-line">' + esc(older ? draftLabel(r, id) + " of " + r.title + ", kept on the record." + (isNewPiece(r) ? " Nothing is public until you publish it." : " The public copy stays as it is until you replace it.")
      : isNewPiece(r) ? "Draft " + draftNumber(r) + " of " + r.title + ". Nothing is public until you publish it."
      : publicVersion(r) ? "The draft of Version " + (publicVersion(r) + 1) + ". Version " + publicVersion(r) + " stays public until you replace it."
      : "The draft. The public copy stays as it is until you replace it.") + " Copy link gives the team this draft's address; they need the phrase.</p>" +
      (older ? '<p class="lib-pubwarn">This is an earlier draft; a newer one is on the record. ' +
        '<button type="button" class="lib-word" data-draftopen="' + esc(n.draft) + '" data-draftfor="' + esc(r.id) + '">Open the newest draft<span class="lib-vh"> of ' + esc(r.title) + "</span></button>" +
        (canMakeNewest(r) ? ' <button type="button" class="lib-word" data-makenewest="' + esc(r.id) + '"' + (state.busy ? " disabled" : "") + ">Make this the newest draft<span class=\"lib-vh\"> of " + esc(r.title) + "</span></button>" : "") + "</p>" : "") +
      draftListHtml(r);
    if (!v || v.loading) return head + '<p class="lib-line" role="status">Reading the draft&hellip;</p>';
    if (v.err) return head + '<p class="lib-msg err" role="alert">' + esc(v.err) + "</p>";
    return head + '<iframe class="lib-doc lib-draftframe" id="lib-draftframe" title="The draft of ' + esc(r.title) + '" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"></iframe>' +
      '<p class="lib-hint" id="lib-draftcert" role="status">' + esc(v.check ? certLine(v.check) : "Checking the draft's accessibility\u2026") + "</p>";
  }
  // What COBI shows of a draft, and only here (the stored draft is never changed). An older draft may still carry the
  // Ask Sierra chip a draft no longer gets (Sam, 2026-12-13): COBI shows its own Ask Sierra beside the draft, so the
  // preview drops the chip's note, script and look (the patterns of withoutSierra in library-revise-draft/new_page.mjs).
  // The frame's sandbox has no allow-same-origin, so this page cannot reach into it: a contents link (#id) would follow
  // the frame's <base> out to about:srcdoc or a new tab (Sam's Copy link report). A small script in the preview scrolls
  // to the id inside the frame instead.
  var PREVIEW_SIERRA = [/[ \t]*<!-- Ask Sierra:[\s\S]*?-->[ \t]*\n?/g,
    /[ \t]*<script\b[^>]*\bsrc="[^"]*sierra\/sidebar\.js(?:\?v=[0-9a-f]+)?"[^>]*>\s*<\/script>[ \t]*\n?/gi,
    /<style>:root\{--sierra-bar-bg:[\s\S]*?<\/style>\n?/g];
  var ANCHOR_SCRIPT = '<script data-cpl-anchors>document.addEventListener("click",function(e){' +
    'var a=e.target&&e.target.closest?e.target.closest("a[href]"):null,h=a?a.getAttribute("href")||"":"";' +
    'if(h.charAt(0)!=="#")return;e.preventDefault();var id="";try{id=decodeURIComponent(h.slice(1));}catch(x){id=h.slice(1);}' +
    'var t=id?document.getElementById(id)||document.getElementsByName(id)[0]:null;' +
    'function go(y){try{window.parent.postMessage({type:"cpl-draft-fit",goto:y},"*");}catch(x){}}' +
    'if(!id){window.scrollTo(0,0);go(0);return;}if(!t)return;t.scrollIntoView();go(t.getBoundingClientRect().top+(window.scrollY||0));' +
    'if(t.focus){if(!t.hasAttribute("tabindex"))t.setAttribute("tabindex","-1");try{t.focus({preventScroll:true});}catch(x){t.focus();}}},true);<\/script>';
  // The draft at its full length (Sam, 2026-12-15: "i like seeing the whole draft"). The sandboxed frame cannot be
  // measured from here, so this script in the preview posts the page's height and fitDraft sets the frame to it; the
  // page's own scroll bar then reads the draft. The first answer, and one asked for after the frame widens, is exact
  // (it may be shorter than the frame); after that the script only reports growth (a picture that loads, words typed
  // in Edit text), so a page that fills its window can never set off a loop of shrink and grow.
  var FIT_SCRIPT = '<script data-cpl-fit>(function(){var P=window.parent,E=document.documentElement,last=0,q=0;' +
    'function over(){return E.scrollHeight>E.clientHeight+1;}' +
    'function exact(){var b=document.body,r=b?b.getBoundingClientRect():null,m=b?parseFloat(getComputedStyle(b).marginBottom)||0:0,' +
    'bot=r?r.bottom+(window.scrollY||0)+m:0,sh=E.scrollHeight;return over()||!bot?sh:Math.min(sh,bot);}' +
    'function say(first){q=0;var base=first?exact():(over()?E.scrollHeight:0);if(!first&&base<=last)return;last=base;' +
    'var bar=window.innerHeight-E.clientHeight;try{P.postMessage({type:"cpl-draft-fit",h:Math.ceil(base+(bar>0&&bar<40?bar:0))},"*");}catch(x){}}' +
    'function soon(){if(!q)q=setTimeout(function(){say(false);},60);}' +
    'window.addEventListener("message",function(e){var d=e.data;if(e.source===P&&d&&d.type==="cpl-draft-measure")say(true);});' +
    'window.addEventListener("load",function(){say(true);});' +
    'if(window.ResizeObserver&&document.body)new ResizeObserver(soon).observe(document.body);' +
    'say(true);})();<\/script>';
  function previewDoc(html) {
    var page = String(html || "");
    PREVIEW_SIERRA.forEach(function (re) { page = page.replace(re, ""); });
    var i = page.toLowerCase().lastIndexOf("</body>");
    return i >= 0 ? page.slice(0, i) + ANCHOR_SCRIPT + FIT_SCRIPT + page.slice(i) : page + ANCHOR_SCRIPT + FIT_SCRIPT;
  }
  var FIT_MIN = 320, FIT_MAX = 200000, FIT_STEPS = 60;
  var fitWatch = null;
  // The height a draft was last fitted to stays with its id for the visit, so a repaint (which makes a new frame)
  // gives the new frame that height at once and the page keeps its place.
  function applyFit(f, fit) {
    f.style.height = fit.h + "px";
    f.classList.add("lib-fit");
    var sec = document.getElementById("lib-draftsec");
    if (sec) sec.classList.add("lib-fitted");
  }
  function startFit(f, id) {
    var fit = state.fit && state.fit.id === id ? state.fit : null;
    if (fit) { fit.n = 0; if (fit.h) applyFit(f, fit); }
    if (fitWatch) { try { fitWatch.disconnect(); } catch (e) { /* gone with its frame */ } fitWatch = null; }
    if (!window.ResizeObserver) return;
    // A wider frame holds a shorter page: ask for an exact height again. A narrower one grows by itself.
    var wide = f.clientWidth || 0;
    fitWatch = new window.ResizeObserver(function () {
      var w = f.clientWidth || 0;
      if (w > wide + 24) { try { f.contentWindow.postMessage({ type: "cpl-draft-measure" }, "*"); } catch (e) { /* the frame keeps its height */ } }
      wide = w;
    });
    fitWatch.observe(f);
  }
  function onFitMessage(e) {
    var f = document.getElementById("lib-draftframe"), d = e && e.data, id = state.bar && state.bar.draft;
    if (!f || !id || !d || d.type !== "cpl-draft-fit" || e.source !== f.contentWindow) return;
    if (typeof d.goto === "number" && isFinite(d.goto)) { gotoInDraft(f, d.goto); return; }
    if (typeof d.h !== "number" || !isFinite(d.h)) return;
    var fit = state.fit && state.fit.id === id ? state.fit : (state.fit = { id: id, h: 0, n: 0 });
    if (++fit.n > FIT_STEPS) return;  // a page that grows with its window stops here
    var h = Math.min(FIT_MAX, Math.max(FIT_MIN, Math.ceil(d.h) + 1));
    if (fit.h && h < fit.h && fit.h - h <= 24) h = fit.h;  // a few pixels' difference after a repaint moves nothing
    fit.h = h;
    applyFit(f, fit);
  }
  // A contents link in a full-length draft moves the page, since the draft no longer scrolls inside its frame; the
  // heading lands under the draft's top row, which stays in sight.
  function gotoInDraft(f, y) {
    if (!f.classList.contains("lib-fit") || !window.scrollTo) return;
    var head = document.querySelector("#" + ROOT_ID + " .lib-draftsec .lib-stickytop");
    var top = f.getBoundingClientRect().top + (window.pageYOffset || 0) + Math.max(0, y) - (head ? head.offsetHeight : 0) - 8;
    window.scrollTo(0, Math.max(0, top));
  }
  // Fill the draft frame after a paint; a frame whose page has not changed keeps it. While Edit text is on, the frame
  // holds the marked draft with the words typed so far and the small edit script (editFrameDoc).
  function fillDraftFrame() {
    var f = document.getElementById("lib-draftframe"), r = state.bar && byId(state.bar.id), id = state.bar && state.bar.draft, v = id && state.draftView[id];
    if (!f || !r || !v || v.html == null) return;
    var rec = r;
    var page = editingDraft(id) ? editFrameDoc(v) : previewDoc(v.check ? withCertLine(v.html, v.check) : v.html);
    var doc = draftDoc(page, (rec && pagesFolder(rec.url)) || v.slug);
    if (f.srcdoc !== doc) { f.srcdoc = doc; startFit(f, id); }
  }

  // ── Edit text (Sam, 2026-12-15: "how hard would it be to allow user to edit right in the draft?", then "yes, build
  // it as mocked and add Edit text") ─────────────────────────────────────────────────────────────────────────────────
  // Corrections typed straight into the draft. The frame keeps its sandbox (no allow-same-origin), so this page never
  // reaches into it: the draft as stored is marked here (data-cpl-edit="N" on each heading, paragraph, list item and
  // quiz question or choice), a small script in the srcdoc turns those on for typing and posts their words out by
  // postMessage, and editedPage puts the words back into the stored draft, sanitized. Save stores the result as a new
  // draft row and points the record at it, the same two writes library-revise-draft makes under the team phrase
  // (table:cpl_library_drafts in kb/governance_surface_map.json); Restore points the record back. The public copy is
  // never touched: it stays until someone presses Replace the public copy. Restructuring stays with Ask for changes.
  var EDIT_TAGS = "h1,h2,h3,h4,h5,h6,p,li,legend,label";
  // An element holding any of these is left alone: typing there could drop a control, a picture or a nested block.
  var EDIT_HOLDS = "input,button,select,textarea,iframe,img,picture,svg,video,audio,canvas,object,embed,script,style,form,table,ul,ol,details,fieldset,figure,h1,h2,h3,h4,h5,h6,p,li,div,section,nav";
  var EDIT_SKIP = "script,style,template,noscript,nav,head,.cpl-check-line,[data-cpl-noedit],summary";
  // Marks the editable elements of a parsed draft in document order. The same draft always marks the same way, so
  // the number the frame sends names the same element in this page's own copy of the stored draft.
  function markEditable(doc) {
    var n = 0;
    Array.prototype.forEach.call(doc.querySelectorAll(EDIT_TAGS), function (el) {
      if (el.closest(EDIT_SKIP) || el.closest("[data-cpl-edit]")) return;
      if (el.tagName === "LABEL") {
        // A quiz choice: <label><input type="radio"> words</label>. Its words go in a span of their own, so the
        // radio cannot be typed away; editedPage takes the span off again.
        var kids = Array.prototype.slice.call(el.childNodes), inp = el.querySelector("input");
        if (!inp || inp.parentNode !== el || el.querySelectorAll("*").length !== 1 ||
            kids.slice(0, kids.indexOf(inp)).some(function (k) { return k.nodeType !== 3 || /\S/.test(k.nodeValue); })) return;
        var rest = kids.slice(kids.indexOf(inp) + 1);
        if (!rest.some(function (k) { return /\S/.test(k.textContent || ""); })) return;
        var sp = doc.createElement("span");
        sp.setAttribute("data-cpl-edit", String(n++)); sp.setAttribute("data-cpl-wrap", "");
        rest.forEach(function (k) { sp.appendChild(k); });
        el.appendChild(sp);
        return;
      }
      if (el.querySelector(EDIT_HOLDS) || !/\S/.test(el.textContent || "")) return;
      el.setAttribute("data-cpl-edit", String(n++));
    });
    return n;
  }
  function serializePage(doc, raw) {
    return (/^\s*<!doctype/i.test(raw) ? "<!doctype html>\n" : "") + doc.documentElement.outerHTML;
  }

  // ── The frame-security logic, in one place (COBIx reviews it) ─────────────────────────────────────────────────
  // takeEdits: a message counts only if it comes from the draft frame's own window (e.source), from the sandbox's
  // opaque origin ("null"), carries this edit's one-time nonce, and holds an object of strings keyed by a number.
  // cleanWords: an edited element's words are parsed in an inert document (no script runs, nothing loads), and only
  // plain words come back: the tags the publish allowlist takes for words (a, b, br, em, i, span, strong) or a tag
  // the element already had, and only an attribute the element already carried or an https:, mailto: or #heading link.
  // So a <script>, an on* handler, srcdoc, a style and a javascript:, vbscript: or data: address never come back
  // unless the stored draft already had that exact one there. The page's own scripts are outside the edited elements
  // and stay byte for byte (editedPage splices the words into the stored draft).
  var EDIT_INLINE = { A: 1, B: 1, BR: 1, EM: 1, I: 1, SPAN: 1, STRONG: 1 };
  var EDIT_RUNS = { SCRIPT: 1, STYLE: 1, IFRAME: 1, FRAME: 1, FRAMESET: 1, OBJECT: 1, EMBED: 1, BASE: 1, LINK: 1, META: 1, FORM: 1, SVG: 1, MATH: 1, TEMPLATE: 1, NOSCRIPT: 1 };
  function takeEdits(e, frameWin, nonce) {
    var d = e && e.data;
    if (!frameWin || e.source !== frameWin || e.origin !== "null" || !nonce) return null;
    if (!d || typeof d !== "object" || d.type !== "cpl-edit-text" || d.nonce !== nonce || !d.edits || typeof d.edits !== "object") return null;
    var out = {};
    for (var k in d.edits) {
      if (!Object.prototype.hasOwnProperty.call(d.edits, k)) continue;
      if (!/^\d{1,5}$/.test(k) || typeof d.edits[k] !== "string" || d.edits[k].length > 20000) return null;
      out[k] = d.edits[k];
    }
    return out;
  }
  function cleanWords(el, html) {
    var known = {}, had = {};
    Array.prototype.forEach.call(el.querySelectorAll("*"), function (x) {
      had[x.tagName.toUpperCase()] = 1;
      if (EDIT_RUNS[x.tagName.toUpperCase()]) known["<" + x.outerHTML] = 1;
    });
    [el].concat(Array.prototype.slice.call(el.querySelectorAll("*"))).forEach(function (x) {
      Array.prototype.forEach.call(x.attributes, function (a) { if (!/^(data-cpl-edit|data-cpl-wrap|contenteditable)$/i.test(a.name)) known[a.name + "=" + a.value] = 1; });
    });
    var box = el.cloneNode(false);
    box.innerHTML = html;
    Array.prototype.slice.call(box.querySelectorAll("*")).forEach(function (x) {
      var tag = x.tagName.toUpperCase();
      if (EDIT_RUNS[tag]) { if (!known["<" + x.outerHTML] && x.parentNode) x.parentNode.removeChild(x); return; }
      Array.prototype.slice.call(x.attributes).forEach(function (a) {
        var bare = String(a.value).replace(/[\u0000- \u007f]+/g, "");
        var link = tag === "A" && a.name === "href" && /^(https:|mailto:|#)/i.test(bare);
        if (!known[a.name + "=" + a.value] && !link) x.removeAttribute(a.name);
      });
      // A tag the element never had, beyond plain words, goes; its words stay.
      if (!EDIT_INLINE[tag] && !had[tag] && x.parentNode) { while (x.firstChild) x.parentNode.insertBefore(x.firstChild, x); x.parentNode.removeChild(x); }
    });
    return box.innerHTML;
  }
  // ── end of the frame-security logic ────────────────────────────────────────────────────────────────────────────

  // Where each element's inner words sit in the stored draft's own text, so a save changes those bytes and no
  // others (the publish run compares a draft's scripts and handlers with the page's byte for byte). The source's start
  // tags are walked beside the parsed elements; a draft whose markup does not line up (a tag the parser had to close
  // or move) gives null, and the save is refused rather than rewriting the page.
  var RAW_TEXT = /^(script|style|textarea|title|iframe|noembed|noframes|xmp)$/i;
  var VOID_TAG = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr|param|keygen)$/i;
  function sourceRanges(raw, doc) {
    var re = /<!--[\s\S]*?-->|<![^>]*>|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)(?:\s(?:[^>"']|"[^"]*"|'[^']*')*)?\/?>/g;
    var tags = [], stack = [], m;
    while ((m = re.exec(raw))) {
      if (m[2]) {
        var t = { name: m[2].toLowerCase(), open: m.index + m[0].length, close: -1 };
        if (/^(html|head|body)$/.test(t.name)) continue;
        tags.push(t);
        if (RAW_TEXT.test(t.name)) {
          var end = raw.toLowerCase().indexOf("</" + t.name, re.lastIndex);
          if (end < 0) return null;
          t.close = end; re.lastIndex = end;
        } else if (!VOID_TAG.test(t.name) && !/\/>$/.test(m[0])) stack.push(t);
      } else if (m[1]) {
        var nm = m[1].toLowerCase();
        for (var j = stack.length - 1; j >= 0; j--) if (stack[j].name === nm) { stack[j].close = m.index; stack.length = j; break; }
      }
    }
    var els = Array.prototype.filter.call(doc.querySelectorAll("*"), function (x) { return !/^(html|head|body)$/i.test(x.tagName); });
    var map = new Map(), i = 0;
    for (var k = 0; k < els.length; k++) {
      var nm2 = els[k].tagName.toLowerCase();
      if (els[k].hasAttribute("data-cpl-wrap")) continue;  // the edit's own span: not in the source
      if (tags[i] && tags[i].name === nm2) { map.set(els[k], tags[i]); i++; }
      else if (nm2 !== "tbody") return null;                  // a tbody the parser added is the one gap allowed
    }
    return i === tags.length ? map : null;
  }
  // The stored draft with the typed words in place. keepMarks keeps the marks for the frame (a display copy, never
  // saved); otherwise the words are spliced into the stored text, and nothing outside the edited elements changes.
  function editedPage(raw, edits, keepMarks) {
    raw = String(raw || "");
    var doc = new DOMParser().parseFromString(raw, "text/html"), changed = [], jobs = [];
    markEditable(doc);
    Object.keys(edits || {}).forEach(function (k) {
      var el = doc.querySelector('[data-cpl-edit="' + k + '"]');
      if (!el) return;
      var now = cleanWords(el, edits[k]);
      if (now === el.innerHTML) return;
      var tmp = el.cloneNode(false); tmp.innerHTML = now;
      changed.push({ was: el.textContent, now: tmp.textContent });
      jobs.push({ el: el, html: now });
    });
    if (keepMarks || !jobs.length) {
      jobs.forEach(function (j) { j.el.innerHTML = j.html; });
      return { html: keepMarks ? serializePage(doc, raw) : raw, changed: changed };
    }
    var map = sourceRanges(raw, doc), cuts = [];
    for (var n = 0; n < jobs.length && map; n++) {
      var el = jobs[n].el, wrap = el.hasAttribute("data-cpl-wrap");
      var at = map.get(wrap ? el.parentNode : el), inp = wrap ? map.get(el.parentNode.querySelector("input")) : null;
      var from = wrap ? inp && inp.open : at && at.open, to = at ? at.close : -1;
      if (from == null || to < from) { map = null; break; }
      // The source's own words must parse to what the page shows, or the walk has lost its place.
      var probe = el.cloneNode(false); probe.innerHTML = raw.slice(from, to);
      if (probe.innerHTML !== el.innerHTML) { map = null; break; }
      cuts.push({ from: from, to: to, html: jobs[n].html });
    }
    if (!map) return { html: null, changed: changed };
    cuts.sort(function (a, b) { return b.from - a.from; }).forEach(function (c) { raw = raw.slice(0, c.from) + c.html + raw.slice(c.to); });
    return { html: raw, changed: changed };
  }

  // The script the frame runs while Edit text is on: the marked elements take typing (Enter is refused, a paste comes
  // in as plain words), and every change, and every ask from this page, posts all their words out to this page.
  function editScript(nonce) {
    return '<script data-cpl-edit-script>(function(){var K=' + JSON.stringify(nonce) + ',P=window.parent,t=0,' +
      'els=document.querySelectorAll("[data-cpl-edit]");' +
      'for(var i=0;i<els.length;i++){els[i].setAttribute("contenteditable","true");}' +
      'var st=document.createElement("style");st.textContent="[data-cpl-edit]{outline:1px dashed currentColor;outline-offset:2px;cursor:text}' +
      '[data-cpl-edit]:focus-visible{outline:3px solid currentColor;outline-offset:2px}";document.head.appendChild(st);' +
      'function send(){var o={};for(var j=0;j<els.length;j++)o[els[j].getAttribute("data-cpl-edit")]=els[j].innerHTML;' +
      'P.postMessage({type:"cpl-edit-text",nonce:K,edits:o},"*");}' +
      'document.addEventListener("input",function(){clearTimeout(t);t=setTimeout(send,300);});' +
      'document.addEventListener("keydown",function(e){if(e.key==="Enter"&&e.target.closest&&e.target.closest("[data-cpl-edit]"))e.preventDefault();});' +
      'document.addEventListener("paste",function(e){if(!e.target.closest||!e.target.closest("[data-cpl-edit]"))return;e.preventDefault();' +
      'var s=(e.clipboardData&&e.clipboardData.getData("text/plain"))||"";document.execCommand("insertText",false,s);});' +
      'window.addEventListener("message",function(e){var d=e.data;if(e.source===P&&d&&d.type==="cpl-edit-collect"&&d.nonce===K)send();});' +
      '})();<\/script>';
  }
  function editingDraft(id) { return !!(state.editText && id && state.editText.draft === id); }
  // The frame's page while editing: the stored draft marked, with the words typed so far, its pictures, the preview's
  // anchor script and the edit script. A repaint rebuilds it from here, so typed words survive one.
  function editFrameDoc(v) {
    var page = previewDoc(draftWithPictures(editedPage(v.raw, state.editText.edits, true).html, v.pics));
    var i = page.toLowerCase().lastIndexOf("</body>"), s = editScript(state.editText.nonce);
    return i >= 0 ? page.slice(0, i) + s + page.slice(i) : page + s;
  }
  function editNonce() {
    var a = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(a);
    else for (var i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
    return Array.prototype.map.call(a, function (b) { return (b < 16 ? "0" : "") + b.toString(16); }).join("");
  }
  // Edit text is offered on the newest draft of a piece while it is ready to review (never once Replace is pressed),
  // and while changes are asked but not yet drafted (Sam, 2026-12-15: Module 3.3 read Changes asked, and "I can't find
  // the button to edit a draft directly in text"): there the draft the request builds on takes the typing.
  function editSlot(r, id) {
    var g = (r && r.regen) || {}, rs = regenState(r);
    if (!id) return null;
    if (rs === "ready" && g.draft_id === id) return "draft_id";
    if (rs === "waiting" && g.based_on_draft === id && state.drafting !== r.id && !(state.draftJob && state.draftJob.id === r.id)) return "based_on_draft";
    return null;
  }
  // An earlier draft takes typing too (SC, 2026-12-15: "previously drafted docs don't have the edit button. if those
  // can be added to all library docs, that would be great!"): its words are saved as the newest draft, in the slot the
  // record's newest draft holds now, and the draft that was newest stays in the record's list.
  function newestSlot(r) {
    var g = (r && r.regen) || {}, rs = regenState(r);
    if (rs === "ready" && g.draft_id) return "draft_id";
    if (rs === "waiting" && g.based_on_draft && state.drafting !== r.id && !(state.draftJob && state.draftJob.id === r.id)) return "based_on_draft";
    return null;
  }
  function earlierSlot(r, id) {
    var g = (r && r.regen) || {}, slot = newestSlot(r);
    if (!id || !slot || g[slot] === id) return null;
    return (Array.isArray(g.earlier) ? g.earlier : []).some(function (x) { return x && x.draft_id === id; }) ? slot : null;
  }
  function canEditText(r) {
    var id = state.bar && state.bar.draft, v = id && state.draftView[id];
    return !!(r && inDraftView(r) && (draftNextHere(r) ? editSlot(r, id) : earlierSlot(r, id)) && v && v.raw != null);
  }
  // The drafts a record holds, oldest first: each earlier one by its place in the list, then the newest.
  function draftList(r) {
    var g = (r && r.regen) || {}, n = newestDraft(r), newest = n && n.draft, out = [], seen = {};
    (Array.isArray(g.earlier) ? g.earlier : []).forEach(function (x, i) {
      if (!x || !x.draft_id || x.draft_id === newest || seen[x.draft_id]) return;
      seen[x.draft_id] = true;
      out.push({ id: x.draft_id, n: i + 1, at: x.ready_at || null });
    });
    if (newest) out.push({ id: newest, newest: true });
    return out;
  }
  function draftLabel(r, id) {
    var d = draftList(r).filter(function (x) { return x.id === id; })[0];
    return !d ? "The draft" : d.newest ? "The newest draft" : "Draft " + d.n;
  }
  // Under the draft's first line when the record holds more than one: every draft by number, the open one marked in
  // words, so an earlier draft can be read, exported, edited or made the newest again.
  function draftListHtml(r) {
    var list = draftList(r), open = state.bar && state.bar.draft;
    if (list.length < 2 || editingDraft(open)) return "";
    return '<nav class="lib-drafts" aria-label="The drafts of ' + esc(r.title) + '"><span class="lib-hint">Drafts:</span> ' + list.map(function (d) {
      var name = d.newest ? "The newest" : "Draft " + d.n;
      if (d.id === open) return '<span class="lib-draftcur" aria-current="true">' + esc(name) + " (open)</span>";
      return '<button type="button" class="lib-word" data-draftearlier="1" data-draftopen="' + esc(d.id) + '" data-draftfor="' + esc(r.id) + '">' + esc(name) +
        '<span class="lib-vh"> of ' + esc(r.title) + (d.at ? ", " + esc(stamp(d.at)) : "") + "</span></button>";
    }).join(" ") + "</nav>";
  }
  function canMakeNewest(r) {
    var id = state.bar && state.bar.draft, v = id && state.draftView[id];
    return !!(r && inDraftView(r) && !draftNextHere(r) && earlierSlot(r, id) && v && v.raw != null && !editingDraft(id));
  }
  // The words Edit text, where the open draft can take typing and is not taking it already.
  function editTextWord(r) {
    return canEditText(r) && !editingDraft(state.bar.draft) ? barWord("data-edittext", r.id, "Edit text", "of the draft of " + r.title) : "";
  }
  // Restore is offered on the draft an edit made, while the record still names it.
  function canRestoreEdit(r) {
    var g = (r && r.regen) || {}, e = g.edit, id = state.bar && state.bar.draft;
    if (!r || !e || !e.from || !draftNextHere(r)) return false;
    var slot = editSlot(r, id);
    return !!slot && (e.slot || "draft_id") === slot && (!e.to || e.to === id);
  }
  function startEditText(r) {
    if (!canEditText(r)) return;
    state.editText = { draft: state.bar.draft, rec: r.id, nonce: editNonce(), edits: {}, saving: false, newest: (r.regen || {})[newestSlot(r)] || null };
    sayOn(r.id, "");
    render();
    var f = document.getElementById("lib-draftframe");
    if (f) { try { f.focus(); } catch (e) { /* a frame that cannot take focus */ } }
  }
  function stopEditText() { if (state.editText && state.editText.timer) clearTimeout(state.editText.timer); state.editText = null; }
  // A message from the draft frame: the words typed so far. Anything that is not the frame's own, this edit's, is dropped.
  function onEditMessage(e) {
    var ed = state.editText, f = document.getElementById("lib-draftframe");
    if (!ed) return;
    var got = takeEdits(e, f && f.contentWindow, ed.nonce);
    if (!got) return;
    ed.edits = got;
    if (ed.saving) { clearTimeout(ed.timer); saveEditText(); }
  }
  // Save asks the frame for its words first, so the last keystroke is in; the answer saves.
  function askSaveEditText() {
    var ed = state.editText, f = document.getElementById("lib-draftframe");
    if (!ed || ed.saving || !f || !f.contentWindow) return;
    ed.saving = true;
    ed.timer = setTimeout(function () {
      if (state.editText !== ed) return;
      ed.saving = false; sayOn(ed.rec, "The draft did not answer, so nothing was saved. Press Save again.", true); render();
    }, 5000);
    f.contentWindow.postMessage({ type: "cpl-edit-collect", nonce: ed.nonce }, "*");
  }
  // Two writes, both the team's already: a new cpl_library_drafts row (rows are kept as made), then the record's regen
  // pointed at it, guarded on the draft it was made from so a newer draft that landed meanwhile is never overwritten.
  // The draft before the edit joins regen.earlier, as every earlier draft does, and regen.edit keeps what Restore needs.
  function saveEditText() {
    var ed = state.editText, r = ed && byId(ed.rec), v = ed && state.draftView[ed.draft];
    if (!ed || !r || !v) return Promise.resolve();
    var by = storedAuthor() || signedInName() || "the team", slot = editSlot(r, ed.draft) || earlierSlot(r, ed.draft);
    // The record's newest draft must still be the one it was when the typing began.
    if (!slot || (ed.newest && (r.regen || {})[slot] !== ed.newest)) { ed.saving = false; sayOn(r.id, "A newer draft reached the record while you were editing, so nothing was saved.", true); render(); return Promise.resolve(); }
    var out = editedPage(v.raw, ed.edits, false);
    if (!out.changed.length) { ed.saving = false; sayOn(r.id, "Nothing has changed yet, so there is nothing to save."); render(); return Promise.resolve(); }
    if (out.html == null) { ed.saving = false; sayOn(r.id, "This draft's markup could not be matched to its words, so nothing was saved. Use Ask for changes to make this correction.", true); render(); return Promise.resolve(); }
    var n = out.changed.length, earlier = (r.regen || {})[slot] !== ed.draft;
    var row = { library_id: r.id, slug: v.slug || r.slug, html: out.html, based_on: "draft:" + ed.draft, made_by: by, model: null, edits: n,
      summary: by + " edited the words of " + n + (n === 1 ? " part" : " parts") + (earlier ? " of " + draftLabel(r, ed.draft) : "") + " in the Library.",
      request: { edit_text: true, from_draft: ed.draft, pairs: out.changed.slice(0, 40).map(function (x) { return { was: String(x.was).slice(0, 400), now: String(x.now).slice(0, 400) }; }) } };
    return putNewest(r, slot, ed.draft, row, v, { parts: n }).catch(function (e) { state.busy = false; ed.saving = false; sayOn(r.id, e.message, true); render(); });
  }
  // Make this the newest draft (the way back to an earlier draft, by a person's own press): a copy of the earlier
  // draft becomes the newest, so the record's drafts stay in the order they were made and Restore undoes it.
  function makeNewest(id) {
    var r = byId(id), from = state.bar && state.bar.draft, v = from && state.draftView[from];
    if (!r || !canMakeNewest(r) || state.busy) return Promise.resolve();
    var by = storedAuthor() || signedInName() || "the team", slot = earlierSlot(r, from), was = draftLabel(r, from);
    var row = { library_id: r.id, slug: v.slug || r.slug, html: v.raw, based_on: "draft:" + from, made_by: by, model: null, edits: 0,
      summary: by + " made " + was + " the newest draft again in the Library.", request: { make_newest: true, from_draft: from } };
    state.busy = true; render();
    return putNewest(r, slot, from, row, v, { parts: 0, copyOf: was }).then(function () { state.busy = false; render(); },
      function (e) { state.busy = false; sayOn(r.id, e.message, true); render(); });
  }
  // One new cpl_library_drafts row (rows are kept as made), then the record's regen pointed at it, guarded on the draft
  // that is newest now (cur), so a newer draft that landed meanwhile is never overwritten. src is the draft the row
  // was made from: the newest itself, or an earlier one.
  function putNewest(r, slot, src, row, v, how) {
    var g = r.regen || {}, by = row.made_by, cur = g[slot], newId = null, at = new Date().toISOString(), n = how.parts;
    return write(DRAFTS_URL, { method: "POST", body: row }).then(function (rows) {
      newId = rows && rows[0] && rows[0].id;
      if (!newId) throw new Error("The " + (how.copyOf ? "copy" : "edited draft") + " was not stored.");
      var regen = {};
      Object.keys(g).forEach(function (k) { regen[k] = g[k]; });
      // Changes asked, not yet drafted: the request builds on the new draft from here on. The draft that was newest is
      // already the last of regen.earlier (the request put it there), so the new one joins after it, keeping "the last
      // earlier draft is the one the request builds on"; the request, its note and its choices stay as asked.
      if (slot === "based_on_draft") {
        regen.earlier = (Array.isArray(g.earlier) ? g.earlier : []).slice(-9).concat([{ draft_id: newId, draft_url: null, ready_at: at,
          requested_by: by, note: null, documents: [] }]);
        regen.edit = { from: cur, to: newId, slot: slot, by: by, at: at, parts: n, before: { edit: g.edit || null } };
        if (src !== cur) regen.edit.source = src;
        regen.based_on_draft = newId;
        return write(TABLE_URL + "?id=eq." + encodeURIComponent(r.id) + "&regen->>based_on_draft=eq." + encodeURIComponent(cur), { method: "PATCH", body: { regen: regen, updated_by: by } });
      }
      regen.earlier = (Array.isArray(g.earlier) ? g.earlier : []).slice(-9).concat([{ draft_id: cur, draft_url: null, ready_at: g.ready_at || null,
        requested_by: g.requested_by || null, note: null, documents: [] }]);
      regen.edit = { from: cur, to: newId, slot: slot, by: by, at: at, parts: n, before: { ready_at: g.ready_at || null, drafted_by: g.drafted_by || null, drafted_with: g.drafted_with || null, edit: g.edit || null } };
      if (src !== cur) regen.edit.source = src;
      regen.draft_id = newId; regen.draft_url = null; regen.ready_at = at; regen.drafted_by = by; regen.drafted_with = how.copyOf ? "make-newest" : "edit-text";
      return write(TABLE_URL + "?id=eq." + encodeURIComponent(r.id) + "&regen->>draft_id=eq." + encodeURIComponent(cur), { method: "PATCH", body: { regen: regen, updated_by: by } });
    }).then(function (rows) {
      if (Array.isArray(rows) && !rows.length) throw new Error("A newer draft reached the record meanwhile, so " + (how.copyOf ? "the copy was" : "your words were") + " stored as a draft of their own and the record still names the newer one.");
      stopEditText();
      state.draftView[newId] = { raw: row.html, pics: v.pics, html: draftWithPictures(row.html, v.pics), slug: v.slug, check: null };
      state.drafts[newId] = { summary: row.summary, request: row.request, check: null };
      if (state.bar && state.bar.id === r.id) state.bar.draft = newId;
      var undo = " Restore puts the draft that was newest back.";
      var onTop = isNewPiece(r) ? " The changes you asked for will be made to it." : " The changes you asked for will be made on top of it.";
      sayOn(r.id, how.copyOf ? "A copy of " + how.copyOf + " is the newest draft now." + (slot === "based_on_draft" ? onTop : "") + undo
        : slot === "based_on_draft" ? "Saved as the newest draft." + onTop + " Restore puts the draft before the edit back."
        : "Saved as the newest draft. The public copy stays as it is until you replace it. Restore puts the draft before the edit back.");
      return load().then(function () {
        var nv = state.draftView[newId];
        return checkDraft(nv.html).then(function (c) { nv.check = c || { error: "not checked" }; if (state.drafts[newId]) state.drafts[newId].check = nv.check; render(); });
      });
    });
  }
  // Restore: the record names the draft before the edit again, and its earlier draft list is as it was. The edited
  // draft's row stays in cpl_library_drafts (rows are kept as made), and regen.undone names it.
  function restoreEditText(id) {
    var r = byId(id), g = (r && r.regen) || {}, e = g.edit;
    if (!r || !e || !e.from || !canRestoreEdit(r)) return Promise.resolve();
    var by = storedAuthor() || signedInName() || "the team", regen = {}, b = e.before || {};
    var slot = e.slot || "draft_id", edited = g[slot];
    Object.keys(g).forEach(function (k) { if (k !== "edit") regen[k] = g[k]; });
    var earlier = Array.isArray(g.earlier) ? g.earlier.slice() : [];
    // The ready draft's edit put the draft before it last in the list; the asked-changes edit put the edited one last.
    if (earlier.length && earlier[earlier.length - 1] && earlier[earlier.length - 1].draft_id === (slot === "based_on_draft" ? edited : e.from)) earlier.pop();
    regen.earlier = earlier;
    if (slot === "based_on_draft") regen.based_on_draft = e.from;
    else {
      regen.draft_id = e.from; regen.draft_url = null; regen.ready_at = b.ready_at || g.ready_at;
      regen.drafted_by = b.drafted_by; regen.drafted_with = b.drafted_with;
    }
    if (b.edit) regen.edit = b.edit;
    regen.undone = { draft_id: edited, by: by, at: new Date().toISOString() };
    stopEditText();
    return write(TABLE_URL + "?id=eq." + encodeURIComponent(id) + "&regen->>" + slot + "=eq." + encodeURIComponent(edited), { method: "PATCH", body: { regen: regen, updated_by: by } }).then(function (rows) {
      if (Array.isArray(rows) && !rows.length) throw new Error("A newer draft reached the record, so nothing was restored.");
      if (state.bar && state.bar.id === id && state.bar.mode === "draft") state.bar.draft = e.from;
      sayOn(id, "Restored. The record names the draft before the edit again; the edited draft stays in the record's history.");
      return load().then(function () { if (state.bar && state.bar.id === id && state.bar.mode === "draft") return openDraft(e.from, id); });
    }).catch(function (x) { state.busy = false; sayOn(id, x.message, true); render(); });
  }
  // The words under the draft's head: Edit text, or while editing what to do and Save and Cancel; Restore after an edit.
  function editTextHtml(r) {
    var g = (r && r.regen) || {};
    if (editingDraft(state.bar && state.bar.draft)) {
      return '<div class="lib-edittext" role="group" aria-label="Edit the draft’s text">' +
        '<p class="lib-line" id="lib-edithelp">Type into a heading, a paragraph, a list item or a quiz question or choice; each one you can change is outlined. ' +
        "Save keeps your words as the newest draft and checks its accessibility again. The public copy stays until you replace it. To add, move or cut a section, use Ask for changes.</p>" +
        '<div class="lib-bwords"><button type="button" class="lib-word" data-editsave="' + esc(r.id) + '" aria-describedby="lib-edithelp"' + (state.busy || state.editText.saving ? " disabled" : "") + ">Save</button>" +
        barWord("data-editcancel", r.id, "Cancel", "editing the text") + "</div></div>";
    }
    var restore = canRestoreEdit(r)
      ? barWord("data-editundo", r.id, "Restore", (g.edit.parts ? "the draft before the edit of " : "the draft that was newest before ") + stamp(g.edit.at)) : "";
    return restore ? '<div class="lib-bwords lib-edittext">' + restore + "</div>" : "";
  }
  // Edit text on a published page (SC, 2026-12-15: "previously drafted docs don't have the edit button. if those can
  // be added to all library docs"). A published Library web page with no request open has no draft to type into, so
  // Edit text starts one from the public copy, as library-revise-draft does (the stamps Pages adds and the Ask Sierra
  // chip come off; publishing puts them back), and opens it taking typing. The public copy stays until Replace the
  // public copy. Cancel before any save drops the started draft and puts the record's request back as it was.
  function unstampPage(html) { return String(html || "").replace(/(\.(?:js|mjs|css))\?v=[0-9a-f]{6,16}(?=["'])/g, "$1"); }
  function canEditPublic(r) {
    return !!(r && pagesFolder(r.url) && !regenState(r) && !isNewPiece(r) && !sharePointOnly(r) && r.status !== "requested" && r.remediation !== "in_remediation");
  }
  function editPublicWord(r) { return canEditPublic(r) ? barWord("data-editpublic", r.id, "Edit text", "of " + r.title) : ""; }
  function startedFromPublic(r) {
    var g = (r && r.regen) || {};
    return !!(g.drafted_with === "edit-text-start" && g.draft_id && !g.edit && regenState(r) === "ready");
  }
  function startEditPublic(id) {
    var r = byId(id);
    if (!r || !canEditPublic(r) || state.busy) return Promise.resolve();
    var by = storedAuthor() || signedInName() || "the team", url = PUBLIC_PAGE + pagesFolder(r.url) + "/", newId = null, page = "";
    state.busy = true; sayOn(id, "Starting a draft from the public copy\u2026"); render();
    return window.fetch(url, { cache: "no-store" }).then(function (res) {
      if (!res.ok) throw new Error("The public copy did not open (" + res.status + "), so no draft was started.");
      return res.text();
    }).then(function (html) {
      page = withoutPreviewSierra(unstampPage(html));
      if (!/<\/html>/i.test(page)) throw new Error("The public copy did not read as a whole page, so no draft was started.");
      return write(DRAFTS_URL, { method: "POST", body: { library_id: r.id, slug: r.slug, html: page, based_on: url, made_by: by, model: null, edits: 0,
        summary: by + " started a draft from the public copy to edit its words.", request: { edit_text_start: true, from_url: url } } });
    }).then(function (rows) {
      newId = rows && rows[0] && rows[0].id;
      if (!newId) throw new Error("The draft was not stored.");
      var at = new Date().toISOString(), regen = moreRegen(r, by);
      regen.ready_at = at; regen.draft_id = newId; regen.draft_url = null; regen.drafted_by = by; regen.drafted_with = "edit-text-start";
      regen.started_from = r.regen == null ? null : r.regen;
      // Guarded on no request being open: one that reached the record meanwhile is never overwritten.
      return write(TABLE_URL + "?id=eq." + encodeURIComponent(id) + "&regen->>requested_at=is.null", { method: "PATCH", body: { regen: regen, updated_by: by } });
    }).then(function (rows) {
      if (Array.isArray(rows) && !rows.length) throw new Error("A request reached this piece meanwhile, so the draft you started was stored on its own and the record still names that request. Reload to see it.");
      state.draftView[newId] = { raw: page, pics: [], html: page, slug: r.slug || "", check: null };
      state.full = false;
      return load();
    }).then(function () {
      state.busy = false; sayOn(id, "");
      return openDraft(newId, id);
    }).then(function () {
      var now = byId(id);
      if (now && canEditText(now)) startEditText(now);
      var v = state.draftView[newId];
      if (v && !v.check) checkDraft(v.html).then(function (c) { v.check = c || { error: "not checked" }; var n = document.getElementById("lib-draftcert"); if (n && state.bar && state.bar.draft === newId) n.textContent = certLine(v.check); });
    }).catch(function (e) { state.busy = false; sayOn(id, e.message, true); render(); });
  }
  // Cancel on a draft started from the public copy, before any save: the record's request goes back as it was. The
  // started draft's row stays in cpl_library_drafts (rows are kept as made); the record no longer names it.
  function dropStartedDraft(id) {
    var r = byId(id), g = (r && r.regen) || {};
    if (!r || !startedFromPublic(r) || !state.editText || state.editText.draft !== g.draft_id) return false;
    var by = storedAuthor() || signedInName() || "the team";
    stopEditText();
    write(TABLE_URL + "?id=eq." + encodeURIComponent(id) + "&regen->>draft_id=eq." + encodeURIComponent(g.draft_id), { method: "PATCH", body: { regen: g.started_from == null ? null : g.started_from, updated_by: by } }).then(function () {
      if (state.bar && state.bar.id === id) { leaveDraftHash(); state.bar.mode = "view"; }
      sayOn(id, "Nothing was saved. The public copy stands as it is.");
      return load();
    }).then(function () { focusTitle(id); }).catch(function (e) { state.busy = false; sayOn(id, e.message, true); render(); });
    return true;
  }
  // Export to PDF and Export to Word (SC, 2026-12-15: "i had asked for PDF and Word export buttons, but those don't
  // appear"; Sam's note 14 on mock 2). A draft's page admits no button, so the two are COBI's words: in the top row of
  // every draft, earlier ones too, and of every piece whose page is a Library web page. library_export.js does the
  // work, loaded on the first press: Word is a real .docx built from the page's headings, lists, tables and pictures;
  // PDF is the browser's print window on the page, where Save as PDF keeps it.
  function exportSource(r, where) {
    if (!r) return null;
    if (where === "draft") {
      var id = inDraftView(r) && state.bar.draft, v = id && state.draftView[id];
      return v && v.html != null ? { html: v.html, base: PUBLIC_PAGE + (v.slug || r.slug || "") + "/" } : null;
    }
    return pagesFolder(r.url) ? { url: PUBLIC_PAGE + pagesFolder(r.url) + "/" } : null;
  }
  function exportWords(r, where) {
    if (!exportSource(r, where) || (where === "draft" && editingDraft(state.bar.draft))) return "";
    var of = (where === "draft" ? "this draft of " : "") + r.title;
    return '<button type="button" class="lib-word" data-exportpdf="' + esc(r.id) + '" data-exportfrom="' + where + '">Export to PDF<span class="lib-vh"> ' + esc(of) + "</span></button>" +
      '<button type="button" class="lib-word" data-exportword="' + esc(r.id) + '" data-exportfrom="' + where + '">Export to Word<span class="lib-vh"> ' + esc(of) + "</span></button>";
  }
  function exportSaidHtml(where) { return '<p class="lib-hint lib-exportsaid" role="status" id="lib-exportsaid-' + where + '"></p>'; }
  function loadExport() {
    return (window.CPL_LIBRARY_EXPORT ? Promise.resolve() : loadScript("library_export.js")).then(function () { return window.CPL_LIBRARY_EXPORT; });
  }
  // What COBI shows of a page, without the Ask Sierra chip an older draft may carry.
  function withoutPreviewSierra(html) { var page = String(html || ""); PREVIEW_SIERRA.forEach(function (re) { page = page.replace(re, ""); }); return page; }
  function exportPiece(id, kind, where, btn) {
    var r = byId(id), src = exportSource(r, where), said = document.getElementById("lib-exportsaid-" + where);
    var tell = function (t, err) { if (said) { said.textContent = t; said.classList.toggle("err", !!err); } };
    if (!r || !src || state.exporting) return Promise.resolve();
    state.exporting = true;
    if (btn) btn.setAttribute("aria-disabled", "true");
    tell(kind === "word" ? "Making the Word file\u2026" : "Getting the page ready to print\u2026");
    var page = src.html != null ? Promise.resolve(src.html)
      : window.fetch(src.url, { cache: "no-store" }).then(function (res) { if (!res.ok) throw new Error("The page did not open (" + res.status + "), so nothing was exported."); return res.text(); });
    return Promise.all([page, loadExport(), kind === "word" && !window.docx ? loadScript("docx.min.js") : null]).then(function (got) {
      var X = got[1], html = withoutPreviewSierra(got[0]), base = src.base || src.url;
      if (!X) throw new Error("The export did not load. Reload and try again.");
      if (kind === "word") {
        return X.toDocx(html, { base: base, title: r.title }).then(function (out) {
          var a = document.createElement("a"), u = URL.createObjectURL(out.blob);
          a.href = u; a.download = out.name; document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
          tell("Saved " + out.name + " to your downloads." + (out.picturesLeftOut ? " " + out.picturesLeftOut + (out.picturesLeftOut === 1 ? " picture" : " pictures") + " could not be read, so " + (out.picturesLeftOut === 1 ? "its description stands in its place." : "their descriptions stand in their place.") : "") +
            " The file keeps the page's headings, lists, tables and links; the page's colors and layout stay on the web page.");
        });
      }
      return X.print(html, { base: base, name: X.fileName(r.title, "pdf") }).then(function () {
        tell("Your browser's print window is open. Choose Save as PDF as the printer to keep the file.");
      });
    }).catch(function (e) { tell(e.message || "The export did not finish.", true); })
      .then(function () { state.exporting = false; if (btn) btn.removeAttribute("aria-disabled"); });
  }
  // Open brings the section into view (Sam, 2026-12-12, item 3: "open button on rows does not shrink the listview and
  // take user to bottom section so user doesn't know it's open way down on the bottom of the screen"): the List
  // shrinks to a short window of rows while a section is open (the CSS on .lib-hasbar), its open row scrolled into that
  // window, and the page scrolls to the section's head.
  function showBar() {
    // The draft, when it is open, is the section to bring into view; otherwise the sidebar, which sits beside the list.
    var bar = (state.bar && state.bar.mode === "draft" && document.getElementById("lib-draftsec")) || document.getElementById("lib-bar");
    if (!bar) return;
    var wrap = document.querySelector("#" + ROOT_ID + " .libl-wrap"), row = wrap && wrap.querySelector('[data-baropen="' + state.bar.id + '"]');
    var tr = row && row.closest ? row.closest("tr") : null;
    if (wrap && tr) wrap.scrollTop = Math.max(0, tr.offsetTop - 8);
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (bar.scrollIntoView) { try { bar.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" }); } catch (e) { bar.scrollIntoView(); } }
    focusBar();
  }

  // ── Pictures (Sam, 2026-11-11) ──────────────────────────────────────────────────────────────
  // "the visual didn't include any of the map screenshots from the pdf that the user will need to know how to
  // navigate map", then "it would be even better if you ... just assemble the pics together with the text from the
  // get go". A PDF's pictures are found here, in the browser: pdf.js names where each image sits on its page, the
  // page is drawn at 200 dots an inch and cropped to that place, so a box or arrow the deck drew on top of a screen
  // stays in the picture. Each one is a row of cpl_library_pictures; library-revise-draft shows them to Claude, who
  // places each under the steps it shows. The card shows every picture before publishing: Cover or crop, Leave it out.
  var PIC_MAX = 12, PIC_EDGE = 1600, PIC_B64_MAX = 1300000;
  var FIGURE_RE = /<figure class="shot"><a href="img\/(\d{1,2})\.(webp|png)" target="_blank" rel="noopener"><img src="img\/\1\.\2" alt="[^"<>]*" width="\d{1,5}" height="\d{1,5}" loading="lazy"><\/a><\/figure>/g;
  function mulMatrix(m, t) {
    return [m[0] * t[0] + m[2] * t[1], m[1] * t[0] + m[3] * t[1], m[0] * t[2] + m[2] * t[3], m[1] * t[2] + m[3] * t[3], m[0] * t[4] + m[2] * t[5] + m[4], m[1] * t[4] + m[3] * t[5] + m[5]];
  }
  // Where a page's images sit, in page points from its top left: the pictures worth keeping are between a
  // twenty-fifth and three fifths of the page (a logo is smaller, a background larger).
  function pictureBoxes(ops, OPS, vw, vh) {
    var ctm = [1, 0, 0, 1, 0, 0], stack = [], out = [];
    for (var i = 0; i < ops.fnArray.length; i++) {
      var f = ops.fnArray[i], a = ops.argsArray[i];
      if (f === OPS.save) stack.push(ctm.slice());
      else if (f === OPS.restore) ctm = stack.pop() || ctm;
      else if (f === OPS.transform) ctm = mulMatrix(ctm, a);
      else if (f === OPS.paintImageXObject || f === OPS.paintInlineImageXObject) {
        var w = Math.abs(ctm[0]) + Math.abs(ctm[2]), h = Math.abs(ctm[1]) + Math.abs(ctm[3]);
        var x = Math.min(ctm[4], ctm[4] + ctm[0] + ctm[2]), y = Math.min(ctm[5], ctm[5] + ctm[1] + ctm[3]);
        var share = (w * h) / (vw * vh);
        if (share >= 0.04 && share <= 0.6 && w >= 60 && h >= 40) out.push({ x: x, top: vh - y - h, w: w, h: h });
      }
    }
    return out;
  }
  // The bytes are the type they claim (a WebP opens RIFF, a PNG its own signature), read from the base64's first letters.
  function picLooksRight(mime, b64) { return mime === "image/webp" ? /^UklGR/.test(b64) : mime === "image/png" ? /^iVBORw0KGgo/.test(b64) : false; }
  // A canvas as a picture row's bytes: WebP where the browser writes it, PNG where it does not; smaller if too heavy.
  function encodeCanvas(c) {
    for (var tries = 0; tries < 4; tries++) {
      var u = c.toDataURL("image/webp", 0.9);
      if (u.indexOf("data:image/webp;base64,") !== 0) u = c.toDataURL("image/png");
      var m = /^data:(image\/(?:webp|png));base64,([A-Za-z0-9+/=]+)$/.exec(u);
      if (!m || !picLooksRight(m[1], m[2])) return null;
      if (m[2].length <= PIC_B64_MAX) return { mime: m[1], data: m[2], width: c.width, height: c.height };
      var k = document.createElement("canvas");
      k.width = Math.round(c.width * 0.7); k.height = Math.round(c.height * 0.7);
      k.getContext("2d").drawImage(c, 0, 0, k.width, k.height);
      c = k;
    }
    return null;
  }
  // -> a promise of the file's pictures; never rejects (a file with none, or a reader that cannot say, gives []).
  function readPictures(file, title) {
    if (!file || extOf(file.name) !== "pdf" || !file.arrayBuffer) return Promise.resolve([]);
    var out = [];
    return loadPdfJs().then(function (lib) {
      if (!lib.OPS) return [];
      return file.arrayBuffer().then(function (b) { return lib.getDocument({ data: new Uint8Array(b), isEvalSupported: false }).promise; }).then(function (doc) {
        var step = function (n) {
          if (n > doc.numPages || out.length >= PIC_MAX) return out;
          return doc.getPage(n).then(function (pg) {
            if (!pg.getOperatorList || !pg.getViewport || !pg.render) return null;
            var v1 = pg.getViewport({ scale: 1 });
            return pg.getOperatorList().then(function (ops) {
              var boxes = pictureBoxes(ops, lib.OPS, v1.width, v1.height);
              if (!boxes.length) return null;
              var scale = Math.min(200 / 72, PIC_EDGE / Math.max.apply(null, boxes.map(function (r) { return Math.max(r.w, r.h); })));
              var vp = pg.getViewport({ scale: scale }), c = document.createElement("canvas");
              c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
              return pg.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise.then(function () {
                boxes.forEach(function (r) {
                  if (out.length >= PIC_MAX) return;
                  var pad = 4, k = document.createElement("canvas");
                  var sx = Math.max(0, Math.round((r.x - pad) * scale)), sy = Math.max(0, Math.round((r.top - pad) * scale));
                  k.width = Math.min(c.width - sx, Math.round((r.w + 2 * pad) * scale)); k.height = Math.min(c.height - sy, Math.round((r.h + 2 * pad) * scale));
                  if (k.width < 40 || k.height < 40) return;
                  k.getContext("2d").drawImage(c, sx, sy, k.width, k.height, 0, 0, k.width, k.height);
                  var e = encodeCanvas(k);
                  if (!e) return;
                  e.page = n; e.source_title = String(title || titleFromName(file.name) || file.name).slice(0, 200);
                  e.pic_key = [e.source_title.slice(0, 120), n, e.width, e.height, e.data.length].join("|");
                  out.push(e);
                });
              });
            });
          }).then(function () { return step(n + 1); });
        };
        return step(1);
      });
    }).then(function () { return out; }, function () { return out; });
  }
  function picsWord(n) { return n === 1 ? "1 picture" : n + " pictures"; }
  // Add pictures to a record: the ones it does not already hold, numbered after its last. -> how many were added.
  function savePictures(id, pics, by) {
    if (!id || !pics || !pics.length) return Promise.resolve(0);
    return window.fetch(PICS_URL + "?library_id=eq." + encodeURIComponent(id) + "&select=n,pic_key,left_out", { headers: headers() })
      .then(function (res) { return res.ok ? res.json() : []; })
      .then(function (rows) {
        rows = (Array.isArray(rows) ? rows : []).filter(function (x) { return x && typeof x.n === "number"; });
        var keys = {}, last = 0, live = 0;
        rows.forEach(function (x) { keys[x.pic_key] = true; last = Math.max(last, x.n || 0); if (!x.left_out) live += 1; });
        // Neither a picture the record holds nor the same picture twice in one batch (Sam's PDF, added twice).
        var add = pics.filter(function (x) { if (keys[x.pic_key]) return false; keys[x.pic_key] = true; return true; }).slice(0, Math.max(0, PIC_MAX - live));
        if (!add.length) return 0;
        var body = add.map(function (x, i) {
          return { library_id: id, n: last + i + 1, mime: x.mime, data: x.data, width: x.width, height: x.height, page: x.page || null,
            source_title: x.source_title || null, pic_key: x.pic_key, added_by: by || storedAuthor() || "the team" };
        });
        return window.fetch(PICS_URL, { method: "POST", headers: headers({ "Content-Type": "application/json", Prefer: "return=minimal" }), body: JSON.stringify(body) })
          .then(function (res) { if (!res.ok) return 0; delete state.picsFor[id]; return add.length; });
      }).catch(function () { return 0; });
  }
  // A record's pictures, read once without their bytes for the card's line; with them when the panel opens.
  function loadPics(id, withData) {
    var have = state.picsFor[id];
    if (have && (have.loading || (have.list && (!withData || have.data)))) return;
    state.picsFor[id] = { loading: true, list: have && have.list };
    window.fetch(PICS_URL + "?library_id=eq." + encodeURIComponent(id) + "&select=id,n,mime,width,height,page,source_title,left_out,shown_pct" + (withData ? ",data" : "") + "&order=n.asc", { headers: headers() })
      .then(function (res) { if (!res.ok) throw new Error("The pictures could not be read (" + res.status + ")."); return res.json(); })
      .then(function (rows) { state.picsFor[id] = { list: (Array.isArray(rows) ? rows : []).filter(function (x) { return x && typeof x.n === "number" && x.width > 0 && x.height > 0 && (x.mime === "image/webp" || x.mime === "image/png"); }), data: !!withData }; if (state.picsFor[id].list.length || withData) render(); })
      .catch(function (e) { state.picsFor[id] = { list: [], error: e.message }; });
  }
  function picsOf(r) { var p = state.picsFor[r.id]; return p && p.list ? p.list : []; }
  function livePics(r) { return picsOf(r).filter(function (x) { return !x.left_out; }); }
  function picSrc(x) { return "data:" + x.mime + ";base64," + x.data; }
  // A picture's size on the page (Sam, 2026-12-12, ask (d), then "build it" in S797): shown_pct is 25, 50, 75 or 100
  // percent of the size it shows at by default, which is its own pixels capped at 760 wide and 560 tall (PICTURE_CSS
  // in pictures.mjs). -> the width in pixels to show, or null for the default. scripts/library_publish.py holds the
  // same sum (shown_width); tests/library_picture_size.test.js pins both to the same answers.
  var PIC_SIZES = [25, 50, 75, 100];
  function picPct(x) { var p = x ? parseInt(x.shown_pct, 10) : NaN; return PIC_SIZES.indexOf(p) >= 0 ? p : 100; }
  function shownWidth(x) {
    var p = picPct(x), w = parseInt(x && x.width, 10), h = parseInt(x && x.height, 10);
    if (p === 100 || !(w > 0 && h > 0)) return null;
    return Math.max(1, Math.round(Math.min(w, 760, Math.floor(w * 560 / h)) * p / 100));
  }
  function snapPct(v) { var n = parseFloat(v); return PIC_SIZES.reduce(function (b, p) { return Math.abs(p - n) < Math.abs(b - n) ? p : b; }, 100); }
  // The card's pictures: one line, and a panel that shows each picture whole with what can be done to it.
  function picsBlock(r) {
    if (!(isNewPiece(r) || regenState(r))) return "";
    if (!state.picsFor[r.id]) { loadPics(r.id, false); return ""; }
    var all = picsOf(r), live = livePics(r);
    if (!all.length) return "";
    var open = state.picOpen === r.id, P = state.picsFor[r.id];
    var head = '<p class="why">' + esc(picsWord(live.length) + " from its documents" + (all.length > live.length ? ", " + (all.length - live.length) + " left out" : "") +
      ". Claude places each under the steps it shows. Look at each before you publish: a screen can show a name or an address, and a picture once published stays in the site's history even after it is covered or left out.") + "</p>" +
      '<div class="lib-next">' + word("data-picsopen", r.id, open ? "Close the pictures" : "Check the pictures", false, "of " + r.title) + "</div>";
    if (!open) return '<div class="lib-pics">' + head + "</div>";
    if (!P.data) { loadPics(r.id, true); return '<div class="lib-pics">' + head + '<p class="why" role="status">Reading the pictures\u2026</p></div>'; }
    var ed = state.picEdit && state.picEdit.id === r.id ? state.picEdit : null;
    return '<div class="lib-pics">' + head + '<ul class="lib-piclist">' + all.map(function (x) {
      var name = "Picture " + x.n, from = (x.source_title || "a document") + (x.page ? ", page " + x.page : "");
      var editing = ed && ed.n === x.n;
      return '<li class="lib-pic' + (x.left_out ? " out" : "") + '"><p><b>' + esc(name) + "</b> \u00b7 " + esc(from) + (x.left_out ? " \u00b7 Left out" : "") + "</p>" +
        '<div class="lib-picwrap" data-picarea="' + esc(r.id + ":" + x.n) + '"><img src="' + esc(picSrc(x)) + '" alt="' + esc(name + ", from " + from) + '" width="' + x.width + '" height="' + x.height + '"' +
          (!editing && shownWidth(x) ? ' style="width:' + shownWidth(x) + 'px"' : "") + ">" +
        (editing ? '<div class="lib-picbox" id="pb-' + esc(r.id) + '"></div>' : "") + "</div>" +
        (editing
          ? '<form class="lib-picform" data-picform="' + esc(r.id + ":" + x.n) + '"><p class="why">Drag across the picture, or type the part: each number is a percent of the picture.</p><div class="lib-picnums">' +
            [["l", "From the left"], ["t", "From the top"], ["w", "Width"], ["h", "Height"]].map(function (f) {
              return '<div class="lib-field"><label for="pe-' + f[0] + "-" + esc(r.id) + '">' + f[1] + '</label><input id="pe-' + f[0] + "-" + esc(r.id) + '" data-picnum="' + f[0] + '" type="number" min="0" max="100" step="1" value="' + Math.round(ed[f[0]]) + '"></div>';
            }).join("") + '</div><div class="lib-next"><button type="button" class="lib-word lead" data-piccover="' + esc(r.id + ":" + x.n) + '">Cover this part</button>' +
            '<button type="button" class="lib-word" data-piccrop="' + esc(r.id + ":" + x.n) + '">Keep only this part</button>' + word("data-piccancel", r.id, "Cancel") + "</div></form>"
          : (x.left_out ? "" : picSizeField(r, x, name)) + '<div class="lib-next">' + (x.left_out ? word("data-picback", r.id + ":" + x.n, "Put it back", false, name)
              : word("data-picedit", r.id + ":" + x.n, "Cover or crop", false, name) + word("data-picout", r.id + ":" + x.n, "Leave it out", false, name)) + "</div>") +
        "</li>";
    }).join("") + "</ul></div>";
  }
  // Size on the page: a slider that snaps to 25, 50, 75 and 100 percent; drag it or use the arrow keys, and the
  // size is saved when it is let go. The panel shows the picture at that size, and so do the draft and the page.
  function picSizeField(r, x, name) {
    var key = r.id + ":" + x.n, fid = "ps-" + esc(r.id) + "-" + x.n, p = picPct(x);
    return '<div class="lib-picsize"><label for="' + fid + '">Size on the page<span class="lib-vh"> of ' + esc(name) + '</span></label>' +
      '<input id="' + fid + '" type="range" min="25" max="100" step="25" value="' + p + '" data-picsize="' + esc(key) + '" aria-valuetext="' + p + ' percent"' + (state.busy ? " disabled" : "") + ">" +
      '<output for="' + fid + '" data-picsizeout="' + esc(key) + '">' + p + "%</output></div>";
  }
  function showPicSize(input) {
    var key = input.getAttribute("data-picsize"), id = key.split(":")[0], n = parseInt(key.split(":")[1], 10), x = picRow(id, n);
    var p = snapPct(input.value), root = document.getElementById(ROOT_ID) || document; input.value = p; input.setAttribute("aria-valuetext", p + " percent");
    var out = root.querySelector('[data-picsizeout="' + key + '"]'); if (out) out.textContent = p + "%";
    var im = root.querySelector('[data-picarea="' + key + '"] img'), w = x ? shownWidth({ width: x.width, height: x.height, shown_pct: p }) : null;
    if (im) im.style.width = w ? w + "px" : "";
    return { id: id, n: n, x: x, p: p };
  }
  function savePicSize(input) {
    var s = showPicSize(input);
    if (!s.x || picPct(s.x) === s.p) return;
    patchPic(s.id, s.x, { shown_pct: s.p === 100 ? null : s.p }, "Picture " + s.n + " shows at " + s.p + "% on the page, in the draft and once published.");
  }
  function picRow(id, n) { var r = byId(id); return r ? picsOf(r).filter(function (x) { return x.n === n; })[0] : null; }
  function patchPic(id, x, body, done) {
    body.changed_by = storedAuthor() || "the team";
    return window.fetch(PICS_URL + "?id=eq." + encodeURIComponent(x.id), { method: "PATCH", headers: headers({ "Content-Type": "application/json", Prefer: "return=minimal" }), body: JSON.stringify(body) })
      .then(function (res) {
        if (!res.ok) throw new Error("The picture was not changed (" + res.status + ").");
        Object.keys(body).forEach(function (k) { x[k] = body[k]; });
        sayOn(id, done); render();
      }).catch(function (e) { sayOn(id, e.message, true); render(); });
  }
  function setPicOut(key, out) {
    var id = key.split(":")[0], n = parseInt(key.split(":")[1], 10), x = picRow(id, n);
    if (x) patchPic(id, x, { left_out: !!out }, out ? "Picture " + n + " is left out: the draft and the published page show it nowhere." : "Picture " + n + " is back.");
  }
  function openPicEdit(key) {
    var id = key.split(":")[0], n = parseInt(key.split(":")[1], 10);
    state.picEdit = { id: id, n: n, l: 0, t: 0, w: 100, h: 100 }; render(); drawPicBox();
    var f = document.getElementById("pe-l-" + id); if (f) f.focus();
  }
  function drawPicBox() {
    var ed = state.picEdit, b = ed && document.getElementById("pb-" + ed.id);
    if (!b) return;
    b.style.left = ed.l + "%"; b.style.top = ed.t + "%"; b.style.width = ed.w + "%"; b.style.height = ed.h + "%";
  }
  function clampPicEdit() {
    var ed = state.picEdit, c = function (v, lo, hi) { v = parseFloat(v); return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo; };
    ed.l = c(ed.l, 0, 99); ed.t = c(ed.t, 0, 99); ed.w = c(ed.w, 1, 100 - ed.l); ed.h = c(ed.h, 1, 100 - ed.t);
  }
  // Cover paints the part gray; Keep only this part crops to it. Either way the picture's bytes are rewritten, so
  // what was covered or cut is gone from the record, not hidden.
  function applyPicEdit(key, what) {
    var id = key.split(":")[0], n = parseInt(key.split(":")[1], 10), x = picRow(id, n), ed = state.picEdit;
    if (!x || !x.data || !ed) return;
    clampPicEdit();
    var img = new window.Image();
    img.onload = function () {
      var W = img.naturalWidth || x.width, H = img.naturalHeight || x.height;
      var bx = Math.round(W * ed.l / 100), by = Math.round(H * ed.t / 100), bw = Math.max(1, Math.round(W * ed.w / 100)), bh = Math.max(1, Math.round(H * ed.h / 100));
      var c = document.createElement("canvas"), g;
      if (what === "crop") { c.width = bw; c.height = bh; c.getContext("2d").drawImage(img, bx, by, bw, bh, 0, 0, bw, bh); }
      else { c.width = W; c.height = H; g = c.getContext("2d"); g.drawImage(img, 0, 0); g.fillStyle = "rgb(107,114,128)"; g.fillRect(bx, by, bw, bh); }
      var e = encodeCanvas(c);
      if (!e) { sayOn(id, "The picture could not be rewritten in this browser.", true); render(); return; }
      state.picEdit = null;
      patchPic(id, x, e, what === "crop" ? "Picture " + n + " is cropped to that part." : "That part of picture " + n + " is covered.");
    };
    img.onerror = function () { sayOn(id, "The picture could not be read.", true); render(); };
    img.src = picSrc(x);
  }
  // A draft shows its pictures from the record (they reach library/<slug>/img/ only when published): each figure's
  // address becomes the picture itself, and a figure whose picture was left out is dropped.
  function draftWithPictures(html, pics) {
    var by = {};
    (pics || []).forEach(function (x) { if (!x.left_out && x.data) by[x.n] = x; });
    return String(html || "").replace(FIGURE_RE, function (fig, n) {
      var x = by[parseInt(n, 10)];
      var sw = x ? shownWidth(x) : null;
      return x ? fig.replace(/ src="img\/[^"]*"/, function () { return ' src="' + picSrc(x) + '"'; }).replace(/ href="img\/[^"]*" target="_blank" rel="noopener"/, "")
        .replace(/ loading="lazy">/, sw ? ' loading="lazy" style="width:' + sw + 'px;max-height:none">' : ' loading="lazy">') : "";
    });
  }

  // ── Version 22: a piece's revision lives on its card (Sam, 2026-11-05) ─────────────────────
  // One public copy, at most one draft, and four states the card names in one line: nothing waiting, changes
  // asked, a draft ready, replacing. Under the line sits the one next step for that state, and Revise opens
  // its box right there, never at the top of the tab.
  function publicVersion(r) { return r.version && /^\d+$/.test(r.version) ? parseInt(r.version, 10) : null; }
  function nameOrField(prefix, id) {
    var a = storedAuthor();
    return a ? '<input type="hidden" id="' + prefix + id + '" value="' + esc(a) + '">'
      : '<label for="' + prefix + esc(id) + '">Your name</label><input id="' + prefix + esc(id) + '" type="text" required autocomplete="name">';
  }
  // One clear Open the draft button (Sam, 2026-12-12, item 7: "should be just clear one open the draft button (not the
  // link form)"): a filled button, never an underlined word or a link in a sentence, and it opens the newest draft.
  // A draft stored here opens in the bar at its own address; one known only by its link (a claude.ai page) opens there.
  function openDraftWord(r) {
    var n = newestDraft(r);
    if (!n || n.page) return "";
    // The draft open under the list needs no second Open the draft beside it.
    if (n.draft && inDraftView(r) && state.bar.draft === n.draft) return "";
    if (n.draft) return '<button type="button" class="lib-btn lib-opendraft" data-draftopen="' + esc(n.draft) + '" data-draftfor="' + esc(r.id) + '"' +
      (state.busy ? " disabled" : "") + '>Open the draft<span class="lib-vh"> of ' + esc(r.title) + "</span></button>";
    return '<a class="lib-btn lib-opendraft" href="' + esc(n.url) + '" target="_blank" rel="noopener">Open the draft<span class="lib-vh"> of ' + esc(r.title) + "</span></a>";
  }
  function readyLine(r) {
    var g = r.regen || {}, pv = publicVersion(r);
    return (pv ? "Version " + (pv + 1) + " is ready to review" : "A draft is ready to review") + (g.ready_at ? " (" + stamp(g.ready_at) + ")" : "") + ". " +
      (pv ? "Version " + pv + " stays public until you replace it." : "The public copy stays as it is until you replace it.");
  }
  // A new piece drafts on its card too (Sam, 2026-11-09: "I haven't been able to successfully create a doc from there
  // yet--always need some sort of out side intervention"; 2026-11-10: "all the way to posting in the public library").
  // library-revise-draft writes Draft 1 from the brief and the documents in the public library's look; Publish to
  // Internal Library or Publish to Public Library approves it, and library-publish puts it at library/<slug>/ as Version 1.
  // A new piece Claude drafts and publishes on its card needs no File it or File a new version (Sam, 2026-11-18: "The
  // file it now function does not seem to be necessary"); the In development list keeps File it for a piece a session makes from its copied brief.
  function draftsOnCard(r) { return isNewPiece(r) && canDraftNew(r); }
  // A new piece has no public copy yet. Its record reads Requested, or the Library already holds a draft of it, and
  // then it stays new whatever its status reads (Sam, 2026-12-15: Module 3.3's Status box was saved as Draft, and
  // Revise "did not start the draft process but directed me to a claude session"). library-revise-draft asks the same
  // question with isNewPiece() in page_url.mjs; tests/library_new_piece_by_drafts.test.js holds the two to one answer.
  function holdsDrafts(g) {
    if (!g || typeof g !== "object") return false;
    return !!(g.draft_id || g.based_on_draft || g.new_piece || (Array.isArray(g.earlier) && g.earlier.some(function (e) { return e && e.draft_id; })));
  }
  // The function carries the draft in hand into a new piece's next draft (library-revise-draft, draftInHand; S819).
  var NEXT_DRAFT_NEW = "Claude writes the next draft from the draft you have, with your changes made to it; its other words carry over.";
  function isNewPiece(r) { return !!r && !r.url && (r.status === "requested" || holdsDrafts(r.regen)); }
  // A request on this piece drafts on the page: it has a public copy to revise, or it is a new piece with something
  // to draft from. Where this is true no wording names a session.
  function draftsHere(r) { return canDraftHere(r) || draftsOnCard(r); }
  function googleLink(u) { return /^https:\/\/docs\.google\.com\/(document|presentation|spreadsheets)\/d\//.test(String(u || "")); }
  function canDraftNew(r) {
    return !!((r.brief && r.brief.say) || r.refresh_note || sourceList(r).some(function (x) { return (!x.url && x.text) || googleLink(x.url); }));
  }
  // While a draft is open under the list, the block is shown in two parts (Sam, 2026-12-15: "move all the redrafting
  // choices into the sidebar"). "side" is the sidebar's: Revise, the quiz and words choices, Add a document, Change what
  // you asked, Edit text and the What to change box. "under" is what stays under the draft: the publish steps. With no
  // part the block is whole, as on a card and in a sidebar with no draft open.
  function newPieceBlock(r, part) {
    var rs = regenState(r), g = r.regen || {}, line = "", why = "", next = [], extra = "", other = "";
    var box = state.cardBox && state.cardBox.id === r.id ? state.cardBox : null;
    if (part === "under") { if (!rs || rs === "waiting") return ""; box = null; }
    if (part === "side" && rs === "ready") return sideReady(r, box);
    if (part === "side" && rs === "approved") return "";
    if (!rs || rs === "waiting") {
      if (rs === "waiting" && g.based_on_draft && r.refresh_note) line = esc("Changes to make to the draft: " + r.refresh_note);
      if (canDraftNew(r)) {
        next.push(makeDraftForm(r));
        // A draft that came back with no change, or not at all, can always be asked again in other words (Sam,
        // 2026-11-18: "after the second draft, there was no way to try a new draft by adding more instructions").
        if (rs === "waiting") {
          next.push(word("data-change", r.id, "Change what you asked", false, "for " + r.title));
          if (g.based_on_draft) next.push(openDraftWord(r));
        }
        why = hasDraft(r)
          ? "Revise makes the new draft right here, with a bar that shows the time left, and checks its accessibility. The draft you have stays in the record. Nothing is published until you press Publish to Internal Library or Publish to Public Library."
          : "Make the draft makes the page right here, a part at a time, with a bar that shows the time left: Claude drafts it in the public library's look from the brief and the documents and checks its accessibility. Nothing is published until you press Publish to Internal Library or Publish to Public Library.";
        if (part === "side") { var etw = editTextWord(r); if (etw) next.push(etw); }
      } else why = "Say what it must say (Edit record), or add a document to work from, and Claude drafts it here.";
      // The piece's documents, added on the card itself (Sam's request 71931018 was saved before its PDF was read).
      next.push('<label class="lib-word" for="nd-file-' + esc(r.id) + '">Add a document</label><input id="nd-file-' + esc(r.id) + '" class="lib-vh" type="file" data-newdoc="' + esc(r.id) + '">');
      why += " Drop a Word, PowerPoint or Excel file, a PDF or captions on this card to add its words.";
    } else if (rs === "ready") {
      line = esc("Draft " + draftNumber(r) + " is ready to review" + (g.ready_at ? " (" + stamp(g.ready_at) + ")" : "") + ". Nothing is public yet.");
      // Changes after the first draft (Sam, 2026-11-11: "there doesn't appear to be any way to add new instructions"):
      // Ask for changes opens the card's box, and Claude drafts them on top of this draft.
      // The two publish buttons (#3560). Public opens its confirmation inside the same form, so the name and the
      // pictures box carry over; the form's one submit then publishes to the library the confirmation names.
      var ask = !!(state.pubAsk && state.pubAsk.id === r.id);
      // The order under the draft (the Team Library mock, 2026-12-13): Publish to Internal Library, the one filled
      // button; Ask for changes; Publish to Public Library.
      // Team only (the lock): neither publish button; Ask for changes stays, and one plain line says why.
      if (teamOnly(r)) next.push(openDraftWord(r), '<p class="lib-teamonly">' + esc(TEAM_ONLY_LINE) + "</p>", word("data-revise", r.id, "Ask for changes", false, "to " + r.title));
      else next.push(openDraftWord(r),
        '<form data-regenokform="' + esc(r.id) + '">' + nameOrField("ro-by-", r.id) + picsGate(r, ask && state.pubAsk.pics) +
          (ask ? draftPublicConfirm(r)
            : '<button type="submit" class="lib-btn primary"' + (state.busy ? " disabled" : "") + ">Publish to Internal Library</button>" +
              word("data-revise", r.id, "Ask for changes", false, "to " + r.title) +
              word("data-pubask", r.id, "Publish to Public Library", false, r.title)) + "</form>");
      var askWhy = "Ask for changes says what to add, cut or reword, and " + (isNewPiece(r) ? NEXT_DRAFT_NEW : "Claude drafts it on top of this draft.");
      why = teamOnly(r) ? askWhy : askWhy + " Publish to Internal Library puts the page at its own address on the CPL Initiative's site for the team to share. Publish to Public Library does the same, and the Public Library lists it once its accessibility check passes.";
      if (g.based_on_draft) extra = changedHtml(r);
    } else if (rs === "approved") {
      if (!pubActive(r)) line = esc((g.approved_by ? "Approved by " + g.approved_by + (g.approved_at ? ", " + stamp(g.approved_at) : "") : "Approved") +
        ". The next scheduled run puts it on its page (every three hours), in the Internal Library" +
        (r.publish_target === "public" ? "; the Public Library lists it once its accessibility check passes." : "."));
      next.push(openDraftWord(r), teamOnly(r) ? '<p class="lib-teamonly">' + esc(TEAM_ONLY_LINE) + "</p>" : publishNowWord(r));
    }
    var msg = part === "under" && state.cardBox && state.cardBox.id === r.id ? "" : msgHtml(r);
    return '<div class="lib-state" id="lib-st-' + esc(r.id) + '" tabindex="-1" aria-label="Where ' + esc(r.title) + ' stands"' + (!rs || rs === "waiting" ? ' data-newdrop="' + esc(r.id) + '"' : "") + ">" +
      (line ? '<p class="now">' + line + "</p>" : "") + (why && !box ? '<p class="why">' + esc(why) + "</p>" : "") +
      (box ? cardBoxHtml(r, box) : (next.length ? '<div class="lib-next">' + next.join("") + "</div>" : "") + other) +
      (box ? "" : extra + picsBlock(r) + publishNowSaid(r) + msg) + "</div>";
  }
  // A new piece's drafts count from 1: each earlier draft kept under regen.earlier adds one.
  function draftNumber(r) { var e = r.regen && r.regen.earlier; return (Array.isArray(e) ? e.length : 0) + 1; }
  // A document added on a Requested card: read here, then saved to the record's documents at once.
  function addNewPieceFile(id, file) {
    var r = byId(id);
    if (!isNewPiece(r)) return;
    var name = file.name, ext = extOf(name);
    sayOn(id, "Reading " + name + "\u2026"); render();
    readWords(file).then(function (text) {
      if (!text) { sayOn(id, unreadWords(name, ext) + " Nothing was saved.", true); render(); return; }
      var list = sourceList(r).slice(), words = String(text).slice(0, SRC_TEXT_MAX);
      // The same document dropped again adds its pictures and no second copy of its words.
      var again = list.some(function (x) { return !x.url && x.text === words; });
      if (!again && list.length >= SRC_MAX) { sayOn(id, "A record holds up to " + SRC_MAX + " documents. Remove one first.", true); render(); return; }
      if (!again) list.push({ title: (titleFromName(name) || name).slice(0, 200), url: null, text: words, added_by: storedAuthor() || null, added_on: today() });
      if (JSON.stringify(list).length > SRC_BYTES_MAX) { sayOn(id, "The documents together run past what a record holds. Remove one, or paste the part the piece needs.", true); render(); return; }
      return write(TABLE_URL + "?id=eq." + encodeURIComponent(id), { method: "PATCH", body: { sources: list, updated_by: storedAuthor() || null } }).then(function () {
        return readPictures(file).then(function (pics) { return savePictures(id, pics); });
      }).then(function (added) {
        sayOn(id, "Added " + name + " (" + wordCount(text) + " words read" + (added ? ", " + picsWord(added) + " found" : "") + "). Press " + draftWord(r) + ".");
        return load().then(function () { focusState(id); });
      });
    }, function () { sayOn(id, unreadWords(name, ext) + " Nothing was saved.", true); render(); })
      .catch(function (e) { sayOn(id, e.message, true); render(); });
  }
  // Publish now (Sam, in session, 2026-11-12): an approved draft waits for library-publish.yml's next run (every three
  // hours, at :41). A signed-in reviewer can start that run at once: the page posts to the library-publish-now Edge
  // Function with the reviewer's own session, and the function checks the reviewer and dispatches the workflow on main
  // with a token the browser never holds. The page names no workflow and no ref; the function fixes both. The run
  // publishes only drafts a person approved. Then the page follows the record's own fields for a few minutes and shows
  // the public link once the record carries it. Nothing is stored: the state lasts the visit.
  var PUB_POLL = { ms: 30000, max: 10 };
  var NEXT_RUN = "The page still goes up at the next scheduled run (every three hours).";
  // The card state the publish run picks up (scripts/library_publish.py, due()): a draft from the card, ready and approved.
  function awaitsPublishRun(r) {
    var g = r && r.regen;
    return regenState(r) === "approved" && !!(g && g.draft_id && g.ready_at);
  }
  function publishNowWord(r) {
    if (!awaitsPublishRun(r) || !reviewerToken()) return "";
    var p = state.pubNow[r.id] || {};
    return '<button type="button" class="lib-btn primary" data-pubnow="' + esc(r.id) + '"' + (p.busy ? " disabled" : "") + ">" +
      (p.busy ? "Starting the publish run" : "Publish now") + '<span class="lib-vh"> ' + esc(r.title) + "</span></button>";
  }
  /* One status line per card (#3560, Sam's test of Nov 19): once Publish now is pressed, its line replaces the approval
     line and the approval message, and moves through Publishing, Deploying and Live, or Failed with its reason. */
  function pubActive(r) { var p = r && state.pubNow[r.id]; return !!(p && p.said); }
  function publishNowSaid(r) {
    var p = state.pubNow[r.id];
    if (!p || !p.said) return "";
    return '<p class="lib-msg' + (p.err ? " err" : "") + '" role="status" aria-live="polite" data-pubnowsaid="' + esc(r.id) + '">' + esc(p.said) +
      (p.link ? ' <a href="' + esc(p.link) + '" target="_blank" rel="noopener">' + esc(p.link) + "</a>" : "") + "</p>";
  }
  function publishNowRefusal(status, j) {
    if (status === 429 || (j && j.reason === "too_soon")) {
      return "Failed: a publish run started less than two minutes ago, so no second one was started. If the page is not up in a few minutes, press Publish now again. " + NEXT_RUN;
    }
    // The publish run shares a queue with the daily build and the apply runs; starting it while one of those waits would
    // cancel that one (COBIx on #3171), so the function starts nothing.
    if (status === 409 || (j && j.reason === "busy_behind")) {
      return "Failed: another run is waiting in the same queue as the publish run, and starting one now would cancel it, so nothing was started. Press Publish now again in a few minutes. " + NEXT_RUN;
    }
    if (status === 401) return "Failed: only a signed-in reviewer can start the publish run. Sign in again at the top right of the page (Account on a phone). " + NEXT_RUN;
    /* The function's own reason, named (#3560: a 503 hid that the dispatch token was missing or refused). */
    var reason = j && j.reason ? String(j.reason) : "";
    if (reason === "not_configured") return "Failed: the publish service has no GitHub token set (not_configured). Ask whoever keeps the Work Plan project's Edge Function secrets to set LIBRARY_DISPATCH_TOKEN. " + NEXT_RUN;
    if (reason === "token_refused") return "Failed: GitHub refused the publish service's token (token_refused); it may have expired or lack Actions read and write. Ask whoever keeps the Work Plan project's Edge Function secrets to renew LIBRARY_DISPATCH_TOKEN. " + NEXT_RUN;
    return "Failed: the publish run did not start" + (status ? " (the service answered " + status + (reason ? ", " + reason : "") + ")" : "") + ". " + NEXT_RUN;
  }
  function redrawPublishNow(id) {
    render();
    var b = document.querySelector('[data-pubnow="' + id + '"]');
    if (b && b.focus) b.focus(); else focusState(id);
  }
  function publishNow(id) {
    var r = byId(id), p = state.pubNow[id];
    if (!r || !awaitsPublishRun(r)) return Promise.resolve();
    if (p && p.busy) return Promise.resolve();
    if (p && p.started) {
      p.err = false;
      p.said = "Publishing. The publish run has already started, so pressing again starts nothing.";
      redrawPublishNow(id);
      return Promise.resolve();
    }
    p = state.pubNow[id] = { busy: true, said: "", err: false };
    redrawPublishNow(id);
    var Sx = window.CPL_SESSION;
    var ready = Sx && typeof Sx.ensureFresh === "function" ? Promise.resolve(Sx.ensureFresh()).catch(function () { return null; }) : Promise.resolve(null);
    return ready.then(function () {
      var tok = reviewerToken();
      if (!tok) return { status: 401, j: {} };
      return window.fetch(PUBLISH_NOW_URL, {
        method: "POST",
        headers: { apikey: SUPABASE_ANON, Authorization: "Bearer " + tok, "Content-Type": "application/json" },
        body: "{}"
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (j) { return { status: res.status, j: j || {} }; });
      });
    }).then(function (x) {
      p.busy = false;
      if (x.status === 200 && x.j.ok) {
        p.started = Date.now();
        p.said = x.j.already
          ? "Publishing. A publish run is already waiting, and it publishes this page too."
          : "Publishing. The publish run has started; the page is saved in a few minutes, then the site deploys it.";
        followPublish(id, 0);
      } else {
        p.err = true; p.said = publishNowRefusal(x.status, x.j);
      }
      redrawPublishNow(id);
    }, function () {
      p.busy = false; p.err = true; p.said = "Failed: the publish run did not start because the network failed. " + NEXT_RUN;
      redrawPublishNow(id);
    });
  }
  // Follow the record's own fields until the run moves it (regen cleared, url set), then show its public link. A box or
  // form open on the page is left as it is: the line shows at the next redraw.
  function followPublish(id, n) {
    setTimeout(function () {
      var p = state.pubNow[id];
      if (!p || !document.getElementById(ROOT_ID)) return;
      window.fetch(TABLE_URL + "?id=eq." + encodeURIComponent(id) + "&select=id,url,regen,version,versions,status,home,file_type,made_on,updated_at",
        { headers: headers() }).then(function (res) {
        if (!res.ok) throw new Error("cpl_library answered " + res.status);
        return res.json();
      }).then(function (rows) {
        var fresh = Array.isArray(rows) && rows[0], r = byId(id);
        if (fresh && r) Object.assign(r, fresh);
        if (r && !awaitsPublishRun(r) && r.url) {
          /* Saved is not live: the site's deploy run still has to publish it (#3560: "The page is up" showed while the
             address answered 404). Deploying until the address answers, then Live with its link. */
          p.said = "Deploying. The page is saved; the site is publishing it."; p.link = ""; p.err = false;
          followLive(id, r.url, 0);
        } else if (n + 1 < PUB_POLL.max) { followPublish(id, n + 1); return; }
        else {
          // Following stops, and a press may ask again: the function's own two-minute hold and queue check decide.
          p.started = null;
          p.said = "Publishing. The publish run has not moved the record yet; it may be waiting behind the daily build. The page goes up when it finishes, and the card shows it at your next visit. If it does not, press Publish now again.";
        }
        if (!state.cardBox && !state.edit && !state.form) render();
      }).catch(function () {
        if (n + 1 < PUB_POLL.max) { followPublish(id, n + 1); return; }
        p.started = null;
        if (!state.cardBox && !state.edit && !state.form) render();
      });
    }, PUB_POLL.ms);
  }
  /* Deploying until the page's own address answers (same site, so the status is readable), then Live with the link. */
  var LIVE_POLL = { first: 5000, ms: 20000, max: 18 };
  function followLive(id, url, n) {
    setTimeout(function () {
      var p = state.pubNow[id];
      if (!p || !document.getElementById(ROOT_ID)) return;
      function redraw() { if (!state.cardBox && !state.edit && !state.form) render(); }
      window.fetch(url, { method: "HEAD", cache: "no-store" }).then(function (res) {
        if (res.ok) { p.said = "Live:"; p.link = url; redraw(); return; }
        if (n + 1 < LIVE_POLL.max) { followLive(id, url, n + 1); return; }
        p.said = "Deploying. The site's deploy run is taking longer than usual; the page goes live when it finishes:"; p.link = url; redraw();
      }, function () {
        if (n + 1 < LIVE_POLL.max) { followLive(id, url, n + 1); return; }
        p.said = "Deploying. The page's address could not be checked from here; it goes live when the site's deploy run finishes:"; p.link = url; redraw();
      });
    }, n ? LIVE_POLL.ms : LIVE_POLL.first);
  }
  // The sidebar's part while a ready draft is open under the list: the one filled Revise, which opens What to change
  // here, and Edit text beside it; the publish steps stay under the draft.
  function sideReady(r, box) {
    if (box) return '<div class="lib-state lib-sidestate" id="lib-sst-' + esc(r.id) + '" tabindex="-1" aria-label="Revise ' + esc(r.title) + '">' + cardBoxHtml(r, box) + "</div>";
    var etw = editTextWord(r);
    return '<div class="lib-state lib-sidestate" id="lib-sst-' + esc(r.id) + '" tabindex="-1" aria-label="Revise ' + esc(r.title) + '">' +
      '<div class="lib-next"><button type="button" class="lib-btn primary" data-revise="' + esc(r.id) + '">Revise<span class="lib-vh"> ' + esc(r.title) + "</span></button>" + etw + "</div>" +
      '<p class="why">' + esc("Revise says what to add, cut or reword, and " + (isNewPiece(r) ? NEXT_DRAFT_NEW : "Claude drafts it on top of this draft.") + (etw ? " Edit text lets you type corrections into the draft yourself." : "")) + "</p></div>";
  }
  function stateBlock(r, part) {
    if (isNewPiece(r)) return newPieceBlock(r, part);
    if (r.status === "requested") return "";
    var rs = regenState(r), g = r.regen || {}, box = state.cardBox && state.cardBox.id === r.id ? state.cardBox : null;
    var line = "", why = "", next = [], extra = "", other = "";
    if (part === "under") { if (rs !== "ready" && rs !== "approved") return ""; box = null; }
    if (part === "side" && rs === "ready") return sideReady(r, box);
    if (part === "side" && rs === "approved") return "";
    if (r.remediation === "in_remediation" && !r.url) next.push(resumeBtn(r));
    else if (!rs && r.refresh_note) {
      line = esc("Changes to make: " + r.refresh_note);
      next.push(reviseBtn(r), requestWord(r, false), editPublicWord(r));
    } else if (!rs) {
      next.push(reviseBtn(r), editPublicWord(r));
    } else if (rs === "waiting") {
      line = regenWords(r);
      var here = canDraftHere(r);
      if (here) {
        next.push(makeDraftForm(r), word("data-change", r.id, "Change what you asked"), otherWaysWord(r, true));
        why = "Make the draft makes it right here, in about a minute, and checks its accessibility. " +
          (publicVersion(r) ? "Version " + publicVersion(r) + " stays public until you replace it." : "The public copy stays until you replace it.") +
          (g0Replace(r) ? " This request asked to replace the public copy at once." : "");
      } else {
        next.push(word("data-change", r.id, "Change what you asked"), otherWaysWord(r, false));
      }
      other = otherWaysHtml(r, here);
    } else if (rs === "ready") {
      line = esc(readyLine(r));
      next.push(openDraftWord(r), teamOnly(r) ? '<p class="lib-teamonly">' + esc(TEAM_ONLY_LINE) + "</p>" :
        '<form data-regenokform="' + esc(r.id) + '">' + nameOrField("ro-by-", r.id) + picsGate(r) +
          '<button type="submit" class="lib-btn primary"' + (state.busy ? " disabled" : "") + ">Replace the public copy</button></form>",
        word("data-revise", r.id, "Ask for more changes", false, r.title));
      extra = changedHtml(r);
    } else if (rs === "approved") {
      if (!pubActive(r)) line = regenWords(r);
      next.push(openDraftWord(r), teamOnly(r) ? "" : publishNowWord(r), word("data-keep", r.id, "Keep " + (publicVersion(r) ? "Version " + publicVersion(r) : "the public copy") + " instead"));
    }
    var msg = part === "under" && state.cardBox && state.cardBox.id === r.id ? "" : msgHtml(r);
    return '<div class="lib-state" id="lib-st-' + esc(r.id) + '" tabindex="-1" aria-label="Where ' + esc(r.title) + ' stands">' +
      (line ? '<p class="now">' + line + "</p>" : "") + (why && !box ? '<p class="why">' + esc(why) + "</p>" : "") +
      (box ? cardBoxHtml(r, box) : (next.length ? '<div class="lib-next">' + next.join("") + "</div>" : "") + other) +
      (box ? "" : extra + picsBlock(r) + publishNowSaid(r) + msg) + requestBox(r) + "</div>";
  }
  function requestWord(r, lead, label) {
    return '<button type="button" class="lib-word' + (lead ? " lead" : "") + '" data-request="' + esc(r.id) + '">' +
      esc(state.requestShown[r.id] ? "Copied. Copy again" : (label || "Copy the request")) + "</button>";
  }
  // Can this piece be drafted here, for the box's mode? A draft known only by its claude.ai link, a SharePoint
  // file or a piece with no Pages copy goes to a session.
  function boxDraftsHere(r, mode) {
    // A piece not yet public drafts here from its own draft, or again from its brief.
    if (isNewPiece(r)) return mode === "more" ? !!(r.regen && r.regen.draft_id) : true;
    if (!pagesFolder(r.url) || sharePointOnly(r)) return false;
    var g = r.regen || {};
    if (mode === "more") return !!g.draft_id;
    if (mode === "change") return !(g.based_on_url && !g.based_on_draft);
    return true;
  }
  // Ask for changes on a draft (the Team Library mock, 2026-12-13): one click adds a common fix to What to change, a
  // second click takes it out; the quiz's own fixes show when the draft has a quiz, and Add a quiz when it has none.
  // Add a quiz and Remove the quiz also set the request's quiz flag, sent with the revision.
  var ASK_FIXES = ["Format the contents list as one plain list", "Fix stray codes in the text, such as &#x27;", "Use plainer words"];
  var ASK_QUIZ = ["Make the quiz harder", "Make the quiz easier", "Add a question", "Remove the quiz"];
  var ASK_ADD_QUIZ = "Add a quiz";
  function askChipsOn(r, mode) { return (isNewPiece(r) && mode !== "fresh") || mode === "more"; }
  function askChipHtml(id, text, typed) {
    var on = String(typed || "").indexOf(text + ".") >= 0;
    return '<button type="button" class="lib-askchip" data-askchip="' + esc(id) + '" data-asktext="' + esc(text) + '" aria-pressed="' + on + '">' + esc(text) + "</button>";
  }
  function askChipsHtml(r, typed) {
    var id = r.id, quiz = savedFlags(r).quiz;
    var list = quiz ? ASK_QUIZ : [ASK_ADD_QUIZ];
    return '<p class="lib-hint" id="cb-fix-h-' + esc(id) + '">Click a common fix to add it, or say it in your own words.</p>' +
      '<div class="lib-askchips" role="group" aria-labelledby="cb-fix-h-' + esc(id) + '">' + ASK_FIXES.map(function (t) { return askChipHtml(id, t, typed); }).join("") + "</div>" +
      '<p class="lib-hint" id="cb-quiz-h-' + esc(id) + '">' + (quiz ? "For the quiz:" : "This draft has no quiz:") + "</p>" +
      '<div class="lib-askchips" role="group" aria-labelledby="cb-quiz-h-' + esc(id) + '">' + list.map(function (t) { return askChipHtml(id, t, typed); }).join("") + "</div>";
  }
  // A chip clicked: its words go into What to change, or come out if they are there; the quiz flag follows the words.
  function askChip(btn) {
    var id = btn.getAttribute("data-askchip"), text = btn.getAttribute("data-asktext") + ".", t = document.getElementById("cb-instr-" + id);
    if (!t) return;
    var v = t.value, at = v.indexOf(text);
    if (at >= 0) t.value = (v.slice(0, at) + v.slice(at + text.length)).replace(/\s{2,}/g, " ").trim();
    else t.value = (v.trim() ? v.trim() + " " : "") + text;
    btn.setAttribute("aria-pressed", String(at < 0));
    try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); }
  }
  // The quiz flag a revision sends: the record's, unless What to change adds or removes the quiz.
  function askFlags(r, instr) {
    var f = savedFlags(r), out = { quiz: f.quiz, as_written: f.as_written };
    if (String(instr || "").indexOf("Remove the quiz.") >= 0) out.quiz = false;
    else if (String(instr || "").indexOf(ASK_ADD_QUIZ + ".") >= 0) out.quiz = true;
    return out;
  }
  function cardBoxHtml(r, box) {
    var g = r.regen || {}, pv = publicVersion(r), mode = box.mode, here = boxDraftsHere(r, mode === "fresh" ? "revise" : mode);
    var isNew = isNewPiece(r);
    var head = isNew ? (mode === "fresh" ? "Draft " + r.title + " again, starting over from the brief" : "Changes to Draft " + draftNumber(r) + " of " + r.title)
      : mode === "more" ? "More changes to " + (pv ? "Version " + (pv + 1) + " (the draft)" : "the draft")
      : mode === "change" ? "Change what you asked for " + r.title
      : mode === "fresh" ? REDRAFT + ": " + r.title + ", starting over from " + (pv ? "Version " + pv : "the public copy")
      : REDRAFT + ": " + r.title + (pv ? ", Version " + pv : "");
    var asked = [];
    (Array.isArray(g.earlier) ? g.earlier : []).forEach(function (x) { if (x && x.note) asked.push((x.requested_by || "The team") + ": " + x.note); });
    if (mode === "more" && r.refresh_note) asked.push((g.requested_by || "The team") + ", " + stamp(g.requested_at) + ": " + String(r.refresh_note).replace(/\u2026 The whole instructions are under Documents to work from\.$/, "\u2026"));
    var docs = state.src.cb || [];
    var by = storedAuthor();
    var note = isNew
      ? (mode === "fresh" ? "Claude drafts the page again from the brief, the documents and what you say here, in about a minute. The draft you have stays in the record. Nothing is public until you press Publish it."
                          : NEXT_DRAFT_NEW + " It takes about a minute and checks its accessibility. The draft you have stays in the record. Nothing is public until you press Publish it.")
      : mode === "more"
      ? (here ? "Make the draft makes the new changes right here, on top of the draft, in about a minute and checks its accessibility. The draft you have stays in the record."
              : "A Claude session makes these changes on top of the draft; the request saves now, and the card says when the new draft is back.")
      : here ? "Make the draft makes the changes right here, onto the public page, in about a minute and checks its accessibility. " + (pv ? "Version " + pv + " stays public until you replace it." : "The public copy stays until you replace it.")
      : "A Claude session makes the revision from the piece's source; the request saves now, and the card says when the draft is back. Never add a student's record.";
    return '<form class="lib-cbox" data-cboxform="' + esc(r.id) + '" aria-labelledby="cb-h-' + esc(r.id) + '"><h4 id="cb-h-' + esc(r.id) + '">' + esc(head) + "</h4>" +
      (asked.length ? '<div><p class="why">Asked so far</p>' + asked.map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") + "</div>" : "") +
      '<div class="lib-field"><label for="cb-instr-' + esc(r.id) + '">' + (isNew && mode === "fresh" ? "What to do differently" : "What to change") + '</label><textarea id="cb-instr-' + esc(r.id) + '" rows="3" placeholder="The wording, the figures, the layout, what to add or cut">' +
      esc(box.prefill || (mode === "change" ? (r.refresh_note || "") : "")) + "</textarea></div>" +
      (askChipsOn(r, mode) ? askChipsHtml(r, box.prefill || "") : "") +
      (docs.length ? '<div><p class="why">Documents to work from</p><ul class="lib-srcs">' + docs.map(function (x, i) {
        return "<li>" + srcWords(x) + ' <button type="button" class="lib-word" data-srcdel="cb:' + i + '">Remove<span class="lib-vh"> ' + esc(x.title) + "</span></button></li>";
      }).join("") + "</ul></div>" : "") +
      (state.cbDocs
        ? '<div class="lib-field"><label for="cb-file-' + esc(r.id) + '">Add a document to work from, or drop it on this box: a Word document, a deck, a PDF or a text file is read here</label><input id="cb-file-' + esc(r.id) + '" data-cbfile="' + esc(r.id) + '" type="file"></div>' +
          '<div class="lib-field"><label for="cb-link-' + esc(r.id) + '">or paste its link</label><input id="cb-link-' + esc(r.id) + '" type="url" placeholder="A web page or a Claude page; SharePoint is closed to a session"></div>'
        : '<div class="lib-next">' + word("data-cbdocs", r.id, "Add a document to work from") + "</div>") +
      // What the box just did (a file read, its pictures found, a refusal) shows here, beside the field that caused it
      // (Sam, 2026-11-11: the line sat below the window, "I thought nothing happened when I first clicked", so he
      // added the file twice).
      (state.msgFor === r.id && state.message ? '<p class="lib-msg' + (state.msgErr ? " err" : "") + '" role="status" id="cb-msg-' + esc(r.id) + '">' + esc(state.message) + "</p>" : "") +
      (by && !state.cbName
        ? '<p class="why">as ' + esc(by) + ' <button type="button" class="lib-word" data-cbname="' + esc(r.id) + '">change</button></p>'
        : '<div class="lib-field"><label for="cb-by-' + esc(r.id) + '">Your name</label><input id="cb-by-' + esc(r.id) + '" type="text" required autocomplete="name" value="' + esc(by) + '"></div>') +
      '<div class="lib-next"><button type="submit" class="lib-btn primary"' + (state.busy ? " disabled" : "") + ">" + (here ? draftWord(r) : "Save the request") + "</button>" +
      (mode === "more" ? word("data-startover", r.id, "Start over from " + (isNew ? "the brief" : pv ? "Version " + pv : "the public copy")) : "") +
      word("data-cboxcancel", r.id, "Cancel") + "</div>" +
      '<p class="why">' + esc(note) + "</p></form>";
  }
  // A piece picked anywhere (its card, the finder in the top box, its link or a file named for it) opens its
  // card's box; a card the filters hide is shown first, so the box always lands in view.
  function ensureShown(r) {
    if (isDev(r) || matches(r)) return;
    state.q = ""; state.kind = "all"; state.seen = "all"; state.status = "all"; state.flag = null; state.madeFor = "all"; state.forName = "all"; state.tpl = false;
  }
  function openCardBox(id, mode, prefill) {
    var r = byId(id);
    if (!r) return;
    if (state.piece) clearPiece();
    state.pick = null; state.use = null;
    ensureShown(r);
    // Ask for changes under an open draft keeps the draft open above its box.
    if (state.view === "list" && !inDraftView(r)) openInList(id);
    state.cardBox = { id: id, mode: mode || (regenState(r) === "ready" ? "more" : regenState(r) === "waiting" ? "change" : "revise"), prefill: prefill || "" };
    state.cbDocs = false; state.cbName = false; state.pics.cb = [];
    // More changes start clean: the documents the draft was made from are already in it, and handing them over
    // again would have Claude apply them twice. The record keeps their titles with the earlier draft.
    // A piece not yet public keeps its documents on the record: Start over from the brief drafts from them again.
    state.src.cb = state.cardBox.mode === "more" && !isNewPiece(r) ? [] : sourceList(r).slice();
    say(""); render();
    var t = document.getElementById("cb-instr-" + id);
    if (t) { try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); } if (t.scrollIntoView) t.scrollIntoView({ block: "center" }); }
  }
  function showBoxLine(id) {
    var m = document.getElementById("cb-msg-" + id);
    if (m && m.scrollIntoView) m.scrollIntoView({ block: "nearest" });
  }
  function closeCardBox(focusId) {
    state.cardBox = null; state.src.cb = []; state.pics.cb = []; render();
    // With a draft open the box sat in the sidebar's part (lib-sst-), so the focus returns there.
    var b = focusId && (document.getElementById("lib-sst-" + focusId) || document.getElementById("lib-st-" + focusId)); if (b && b.focus) b.focus();
  }
  function focusState(id) {
    var b = document.getElementById("lib-sst-" + id) || document.getElementById("lib-st-" + id);
    if (b) { if (b.scrollIntoView) b.scrollIntoView({ block: "center" }); if (b.focus) b.focus(); }
  }
  // A document dropped or chosen in the card's box: its words travel with the request.
  function addCardFile(id, file) {
    var name = file.name, ext = extOf(name);
    var take = function (text) {
      if (!String(text || "").trim()) { sayOn(id, unreadWords(name, ext), true); render(); return; }
      var list = (state.src.cb || []).slice(), words = String(text).slice(0, SRC_TEXT_MAX);
      var again = list.some(function (x) { return !x.url && x.text === words; });
      if (!again && list.length >= SRC_MAX) { sayOn(id, "A record holds up to " + SRC_MAX + " documents. Remove one first.", true); render(); return; }
      if (!again) list.push({ title: (titleFromName(name) || name).slice(0, 200), url: null, text: words, added_by: storedAuthor() || null, added_on: today() });
      if (JSON.stringify(list).length > SRC_BYTES_MAX) { sayOn(id, "The documents together run past what a record holds. Remove one, or paste the part the piece needs.", true); render(); return; }
      state.src.cb = list; state.cbDocs = true; sayOn(id, again ? name + " is already here; its words are not added twice." : "Added " + name + " (" + wordCount(text) + " words read). It saves with the request."); render(); showBoxLine(id);
      readPictures(file).then(function (pics) {
        if (!pics.length || !state.cardBox || state.cardBox.id !== id) return;
        var held = {};
        state.pics.cb.forEach(function (x) { held[x.pic_key] = true; });
        var fresh = pics.filter(function (x) { return !held[x.pic_key]; });
        if (!fresh.length) return;
        state.pics.cb = state.pics.cb.concat(fresh).slice(0, PIC_MAX);
        var t = document.getElementById("cb-instr-" + id), typed = t ? t.value : null;
        sayOn(id, "Added " + name + " (" + wordCount(text) + " words read, " + picsWord(pics.length) + " found). They save with the request, and Claude places each picture under the steps it shows."); render();
        var t2 = document.getElementById("cb-instr-" + id); if (t2 && typed !== null) t2.value = typed;
        showBoxLine(id);
      });
    };
    var fail = function () { take(""); };
    sayOn(id, "Reading " + name + "…"); render(); showBoxLine(id);
    readWords(file).then(take, fail);
  }
  // The box's one press: save the request, then draft it here when this piece can be (Fable's advice, Sam's
  // ask: "add a note and click revise and it hands me a revision right there in the Library").
  function submitCardBox(id) {
    var r = byId(id), box = state.cardBox;
    if (!r || !box || box.id !== id) return;
    var g = function (x) { var n = document.getElementById(x + id); return n ? n.value.trim() : ""; };
    var instr = g("cb-instr-"), link = g("cb-link-"), by = g("cb-by-") || storedAuthor(), on = today();
    if (!by) { sayOn(id, "Add your name, so the request says who asked.", true); render(); return; }
    if (link && !/^https:\/\//.test(link)) { sayOn(id, "The link must start with https://.", true); render(); return; }
    var list = (state.src.cb || []).slice();
    if (link) list.push({ title: (titleFromName(link) || link).slice(0, 200), url: link, text: null, added_by: by, added_on: on });
    var here = boxDraftsHere(r, box.mode === "fresh" ? "revise" : box.mode);
    var pasted = list.some(function (x) { return !x.url && x.text; });
    var newPics = state.pics.cb.slice();
    if (here && !instr && !pasted && !newPics.length) { sayOn(id, "Say what to change, or add a document's words, so Claude has something to draft.", true); render(); return; }
    if (!instr && newPics.length && box.mode !== "fresh") instr = "Add the pictures under the steps they show.";
    var note = instr;
    if (note.length > NOTE_MAX) {
      list.push({ title: "Instructions from " + by + ", " + fmtDate(on), url: null, text: note.slice(0, SRC_TEXT_MAX), added_by: by, added_on: on });
      note = note.slice(0, NOTE_MAX - 80).replace(/\s+\S*$/, "") + "… The whole instructions are under Documents to work from.";
    }
    if (list.length > SRC_MAX) { sayOn(id, "A record holds up to " + SRC_MAX + " documents. Remove one first.", true); render(); return; }
    if (JSON.stringify(list).length > SRC_BYTES_MAX) { sayOn(id, "The documents together run past what a record holds. Remove one, or paste the part the piece needs.", true); render(); return; }
    rememberAuthor(by);
    var regen = box.mode === "fresh" ? { requested_at: new Date().toISOString(), requested_by: by, publish: "show" } : moreRegen(r, by);
    // A new piece that starts over keeps the list of its earlier drafts, so the next one is numbered after them.
    if (box.mode === "fresh" && isNewPiece(r)) { var kept = moreRegen(r, by).earlier; if (kept && kept.length) regen.earlier = kept; }
    var flags = askFlags(r, instr);
    regen.quiz = flags.quiz; regen.as_written = flags.as_written;
    state.reqFlags[id] = flags;
    var body = { refresh_note: note || null, sources: list, regen: regen, updated_by: by };
    state.cardBox = null; state.src.cb = []; state.pics.cb = [];
    return write(TABLE_URL + "?id=eq." + encodeURIComponent(id), { method: "PATCH", body: body }).then(function () {
      return savePictures(id, newPics, by);
    }).then(function () {
      return load();
    }).then(function () {
      var fresh = byId(id);
      if (here && fresh && (canDraftHere(fresh) || (isNewPiece(fresh) && regenState(fresh) === "waiting"))) return draftNow(id, by);
      sayOn(id, sharePointOnly(Object.assign({}, r, { sources: list }))
        ? "Saved. " + SP_INSTEAD
        : "Saved. The next scheduled run makes this one; Other ways to make it, on the card, starts it in a session now.");
      render(); focusState(id);
    }).catch(function (e) { state.busy = false; sayOn(id, e.message, true); render(); });
  }
  // Keep the public version instead: an approval taken back before the publish run. The history keeps the row.
  function keepPublic(id) {
    var r = byId(id);
    if (!r || regenState(r) !== "approved") return;
    var regen = {};
    Object.keys(r.regen).forEach(function (k) { if (k !== "approved_at" && k !== "approved_by" && k !== "pictures_checked_by" && k !== "pictures_checked_at") regen[k] = r.regen[k]; });
    regen.publish = "show";
    write(TABLE_URL + "?id=eq." + encodeURIComponent(id), { method: "PATCH", body: { regen: regen, updated_by: storedAuthor() || "the team" } }).then(function () {
      sayOn(id, "Kept. The public copy stays as it is, and the draft stays ready to review."); return load();
    }).then(function () { focusState(id); }).catch(function (e) { state.busy = false; sayOn(id, e.message, true); render(); });
  }

  // What changed in a ready draft: the model's summary, each edit as Was and Now, and the accessibility
  // check run on the draft itself, here in the browser (Fable: "promise a check, not a repair").
  function plainText(h) { return String(h || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim(); }
  function changedHtml(r) {
    var g = r.regen || {};
    if (!g.draft_id) return "";
    var d = state.drafts[g.draft_id];
    if (!d) { loadDraftInfo(g.draft_id); d = { loading: true }; }
    var pv = publicVersion(r);
    var head = '<h4 id="lib-wc-' + esc(r.id) + '">What changed in ' + (pv ? "Version " + (pv + 1) : "the draft") + "</h4>";
    if (d.loading) return '<div class="lib-changed" aria-labelledby="lib-wc-' + esc(r.id) + '">' + head + '<p class="why">Reading the draft&hellip;</p></div>';
    if (d.error) return '<div class="lib-changed" aria-labelledby="lib-wc-' + esc(r.id) + '">' + head + '<p class="why">' + esc(d.error) + "</p></div>";
    var pairs = (d.request && Array.isArray(d.request.pairs) ? d.request.pairs : []);
    var shown = pairs.slice(0, 4).map(function (x) {
      return '<div class="lib-pair"><b>Was</b><span>' + esc(plainText(x.was).slice(0, 240) || "(nothing)") + "</span><b>Now</b><span>" + esc(plainText(x.now).slice(0, 240) || "(removed)") + "</span></div>";
    }).join("");
    var chk = d.check;
    var check = !chk ? '<p class="why">Checking the draft&rsquo;s accessibility&hellip;</p>'
      : chk.error ? '<p class="why">' + esc(chk.error) + "</p>"
      : (chk.fix.length
          ? '<p class="lib-fix"><b>Accessibility: ' + chk.fix.length + " to fix.</b> " + esc(chk.fix.slice(0, 4).join(" ")) + (chk.fix.length > 4 ? " And " + (chk.fix.length - 4) + " more." : "") + "</p>" +
            '<div class="lib-next">' + word("data-fixask", r.id, "Ask for these fixes") + "</div>"
          : "<p><b>Accessibility checked:</b> " + esc(chk.pass.join("; ")) + ".</p>");
    return '<div class="lib-changed" aria-labelledby="lib-wc-' + esc(r.id) + '">' + head +
      (d.summary ? "<p>" + esc(d.summary) + "</p>" : "") +
      shown + (pairs.length > 4 ? '<p class="why">And ' + (pairs.length - 4) + " more changes.</p>" : "") +
      check + '<p class="why">Open the draft to read it. Edit text there corrects its words; to add, move or cut a section, ask for more changes.</p></div>';
  }
  function loadDraftInfo(draftId) {
    if (state.drafts[draftId]) return;
    state.drafts[draftId] = { loading: true };
    window.fetch(DRAFTS_URL + "?id=eq." + encodeURIComponent(draftId) + "&select=id,summary,request,html", { headers: headers() })
      .then(function (res) { if (!res.ok) throw new Error("The draft could not be read (" + res.status + ")."); return res.json(); })
      .then(function (rows) {
        var d = rows && rows[0];
        if (!d) throw new Error("The draft is not there.");
        state.drafts[draftId] = { summary: d.summary || "", request: d.request || {}, check: null };
        render();
        return checkDraft(d.html).then(function (c) { state.drafts[draftId].check = c; render(); });
      }).catch(function (e) { state.drafts[draftId] = { error: e.message || "The draft could not be read." }; render(); });
  }
  // The check runs on the draft drawn in a frame with no scripts, so its own styles decide every color.
  function checkDraft(html) {
    return new Promise(function (done) {
      var f = document.createElement("iframe");
      f.setAttribute("sandbox", "allow-same-origin");
      f.setAttribute("aria-hidden", "true"); f.tabIndex = -1;
      f.style.cssText = "position:absolute;left:-10000px;top:0;width:1280px;height:900px;border:0;visibility:hidden;";
      var finish = function (c) { if (f.parentNode) f.parentNode.removeChild(f); done(c); };
      var timer = setTimeout(function () { finish({ error: "The accessibility check did not finish; open the draft and run npm run a11y on it." }); }, 15000);
      f.onload = function () {
        clearTimeout(timer);
        try { finish(checkDoc(f.contentDocument, f.contentWindow, html)); }
        catch (e) { finish({ error: "The accessibility check could not read the draft." }); }
      };
      // The draft goes in before the frame does, so the one load event is the draft's own, never about:blank's.
      f.srcdoc = String(html || "");
      document.body.appendChild(f);
    });
  }
  function lum(c) {
    var m = /rgba?\(([^)]+)\)/.exec(c || ""); if (!m) return null;
    var v = m[1].split(",").map(function (x) { return parseFloat(x); });
    if (v.length > 3 && v[3] === 0) return null;
    var ch = v.slice(0, 3).map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }
  function bgOf(el, win) {
    for (var n = el; n && n.nodeType === 1; n = n.parentElement) {
      var cs = win.getComputedStyle(n);
      if (cs.backgroundImage && cs.backgroundImage !== "none") return null;
      var c = cs.backgroundColor;
      if (c && !/rgba\([^)]*,\s*0\)$/.test(c) && c !== "transparent") return c;
    }
    return "rgb(255, 255, 255)";
  }
  // What the check measures, in the page's own terms: the title and language, each picture's words, the heading
  // order, each link's name, and every text color against what it sits on (AA: 4.5:1, 3:1 for large text).
  // The text Sierra reads from a page, uncapped (fix 1 of Sam's 2026-11-05 "build fixes 1-3"). The same
  // rules as cpl-chat's libraryPageText and the drafter's sierra_text.mjs; tests/library_revise_draft.test.js
  // holds all three to one answer on a real page.
  var SIERRA_MAX = 34000;
  var SIERRA_ENT = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ", middot: "\u00b7", ndash: "\u2013", mdash: "\u2014", rsquo: "\u2019", lsquo: "\u2018", rdquo: "\u201d", ldquo: "\u201c", hellip: "\u2026" };
  // A numeric reference past U+10FFFF reads as nothing: String.fromCodePoint throws on it (COBIx on #4756).
  function codePoint(n) { return n >= 0 && n <= 0x10FFFF ? String.fromCodePoint(n) : ""; }
  function sierraText(html) {
    var body = String(html || "")
      .replace(/<!-- cpl-public-header:start[\s\S]*?<!-- cpl-public-header:end -->/g, " ")
      .replace(/<header\b[^>]*\bclass="cplh"[\s\S]*?<\/header>/gi, " ")
      .replace(/<!-- cpl-library-check:[\s\S]*?<!-- \/cpl-library-check -->/g, " ")
      .replace(/<(head|script|style|svg|nav|noscript|template)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<\/(p|div|li|h[1-6]|tr|section|article|td|th)>/gi, "$& \n")
      .replace(/<[^>]+>/g, " ")
      .replace(/&#(\d+);/g, function (_m, n) { return codePoint(Number(n)); })
      .replace(/&#x([0-9a-f]+);/gi, function (_m, n) { return codePoint(parseInt(n, 16)); })
      .replace(/&([a-z]+);/gi, function (m, n) { var v = SIERRA_ENT[n.toLowerCase()]; return v === undefined ? m : v; });
    return body.split("\n").map(function (l) { return l.replace(/\s+/g, " ").trim(); }).filter(Boolean).join("\n");
  }
  // A page past SIERRA_MAX whose words must stay as written is read in parts at its own h2 and h3 headings (Sam,
  // Open Asks Sheet 201 card 2, 2026-12-12): each part is whole sections, none past SIERRA_MAX when no one section
  // is, and the parts joined are the page's words unchanged. The same rule as cpl-chat's libraryParts;
  // tests/library_split_long_verbatim.test.js holds the two to one answer. No h2 or h3: one part, the whole text.
  var SIERRA_MARK = "\u0001";
  function sierraParts(html, max) {
    max = max || SIERRA_MAX;
    var body = String(html || "")
      .replace(/<!-- cpl-public-header:start[\s\S]*?<!-- cpl-public-header:end -->/g, " ")
      .replace(/<header\b[^>]*\bclass="cplh"[\s\S]*?<\/header>/gi, " ")
      .replace(/<!-- cpl-library-check:[\s\S]*?<!-- \/cpl-library-check -->/g, " ")
      .replace(/<(head|script|style|svg|nav|noscript|template)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<h([23])\b/gi, "\n" + SIERRA_MARK + "$1<h$1")
      .replace(/<\/(p|div|li|h[1-6]|tr|section|article|td|th)>/gi, "$& \n")
      .replace(/<[^>]+>/g, " ")
      .replace(/&#(\d+);/g, function (_m, n) { return codePoint(Number(n)); })
      .replace(/&#x([0-9a-f]+);/gi, function (_m, n) { return codePoint(parseInt(n, 16)); })
      .replace(/&([a-z]+);/gi, function (m, n) { var v = SIERRA_ENT[n.toLowerCase()]; return v === undefined ? m : v; });
    var blocks = [{ level: 0, heading: "", lines: [] }];
    body.split("\n").forEach(function (l) {
      var mark = l.indexOf(SIERRA_MARK) === 0 ? l.charAt(1) : "";
      if (mark) l = l.slice(2);
      l = l.replace(/\s+/g, " ").trim();
      if (mark) { blocks.push({ level: +mark, heading: l, lines: l ? [l] : [] }); return; }
      if (l) blocks[blocks.length - 1].lines.push(l);
    });
    blocks = blocks.filter(function (b) { return b.level || b.lines.length; });
    var headings = [], parts = [];
    blocks.forEach(function (b) {
      var text = b.lines.join("\n"), cur = parts[parts.length - 1];
      if (cur && (!text || !cur.text || cur.text.length + 1 + text.length <= max)) cur.text += cur.text && text ? "\n" + text : text;
      else parts.push(cur = { text: text, start: b.heading });
      if (b.level && b.heading) headings.push({ level: b.level, text: b.heading, part: parts.length - 1 });
    });
    return { headings: headings, parts: parts };
  }
  // Fix 2: the card's check reads the draft whole. The frame runs no script, so a tabbed page shows
  // every panel and every tab is checked; it adds the WCAG 2.2 target size (24 by 24, the rule
  // npm run a11y applies, with its inline-link exception) and Sierra's count.
  function checkDoc(doc, win, html) {
    var fix = [], pass = [];
    if (!doc || !win) return { error: "The accessibility check could not read the draft." };
    if (!doc.documentElement.getAttribute("lang")) fix.push("The page names no language.");
    if (!(doc.title || "").trim()) fix.push("The page has no title.");
    var imgs = doc.querySelectorAll("img"), bare = 0;
    Array.prototype.forEach.call(imgs, function (i) { if (!i.hasAttribute("alt")) bare += 1; });
    if (bare) fix.push(bare + (bare === 1 ? " picture has" : " pictures have") + " no alt text.");
    else if (imgs.length) pass.push(imgs.length + (imgs.length === 1 ? " picture described" : " pictures described"));
    var hs = doc.querySelectorAll("h1,h2,h3,h4,h5,h6"), last = 0, skip = 0;
    Array.prototype.forEach.call(hs, function (h) { var n = +h.tagName.charAt(1); if (last && n > last + 1) skip += 1; last = n; });
    if (skip) fix.push("The headings skip a level " + skip + (skip === 1 ? " time." : " times."));
    else if (hs.length) pass.push("headings in order");
    var unnamed = 0;
    Array.prototype.forEach.call(doc.querySelectorAll("a[href],button"), function (a) {
      if (!(a.textContent || "").trim() && !a.getAttribute("aria-label") && !a.getAttribute("aria-labelledby") && !a.querySelector("img[alt]:not([alt=''])")) unnamed += 1;
    });
    if (unnamed) fix.push(unnamed + (unnamed === 1 ? " link or button has" : " links or buttons have") + " no name.");
    else pass.push("every link names where it goes");
    var pairs = {}, low = {};
    var walk = doc.createTreeWalker(doc.body || doc.documentElement, 4, null), t;
    while ((t = walk.nextNode())) {
      if (!t.nodeValue || !t.nodeValue.trim()) continue;
      var el = t.parentElement; if (!el || /^(SCRIPT|STYLE|NOSCRIPT|TITLE)$/.test(el.tagName)) continue;
      var cs = win.getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      var bg = bgOf(el, win); if (!bg) continue;
      var a = lum(cs.color), b = lum(bg); if (a === null || b === null) continue;
      var ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      var size = parseFloat(cs.fontSize) || 16, bold = (+cs.fontWeight || 400) >= 700;
      var need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
      var key = cs.color + " on " + bg;
      pairs[key] = true;
      if (ratio < need && !low[key]) low[key] = { ratio: ratio, text: t.nodeValue.trim().slice(0, 40) };
    }
    var lows = Object.keys(low);
    lows.forEach(function (k) { fix.push("“" + low[k].text + "” reads " + low[k].ratio.toFixed(1) + ":1 against its background."); });
    var n = Object.keys(pairs).length;
    if (n && !lows.length) pass.unshift(n + (n === 1 ? " color pair passes" : " color pairs pass") + " AA");
    if (!doc.documentElement.getAttribute("lang") || !(doc.title || "").trim()) { /* listed above */ } else pass.push("its title and language set");
    var small = 0, smallSay = "";
    Array.prototype.forEach.call(doc.querySelectorAll('a[href],button,input:not([type="hidden"]),select,textarea,[role="button"]'), function (el) {
      var b = el.getBoundingClientRect();
      if (b.width === 0 && b.height === 0) return;
      if (el.closest(".skip, .skip-link, .sr-only")) return;
      if (el.tagName === "A" && el.closest("p, li, footer")) return;
      var wrap = el.closest("label");
      if (wrap) { var lb = wrap.getBoundingClientRect(); if (lb.width > 0 && lb.height > 0) b = lb; }
      if (b.width >= 24 && b.height >= 24) return;
      small += 1;
      if (!smallSay) smallSay = "“" + (el.textContent || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 30) + "” is " + Math.floor(b.width) + " by " + Math.floor(b.height * 10) / 10 + "px";
    });
    if (small) fix.push(small + (small === 1 ? " link or button is" : " links or buttons are") + " under 24 by 24px (" + smallSay + ").");
    else pass.push("every link and button at least 24px");
    if (html !== undefined) {
      var n2 = sierraText(html).length, sp = n2 > SIERRA_MAX ? sierraParts(html) : null;
      if (!sp) pass.push("Sierra reads it whole (" + n2.toLocaleString("en-US") + " of " + SIERRA_MAX.toLocaleString("en-US") + " characters)");
      else if (!sp.headings.length) fix.push("Sierra reads " + n2.toLocaleString("en-US") + " characters of its text; past " + SIERRA_MAX.toLocaleString("en-US") + " she skips the middle of the page. Shorten repeated wording to make room.");
      else {
        // A long page with headings: Sierra reads it a part at a time, so it keeps every word (Sheet 201 card 2).
        var big = sp.parts.filter(function (p) { return p.text.length > SIERRA_MAX; })[0];
        var longest = Math.max.apply(null, sp.parts.map(function (p) { return p.text.length; }));
        if (big) fix.push("Sierra reads this page a part at a time at its headings, and the section " + (big.start ? "“" + big.start + "”" : "before the first heading") + " runs " + big.text.length.toLocaleString("en-US") + " characters by itself, past " + SIERRA_MAX.toLocaleString("en-US") + ". Add a heading inside it so she reads every word.");
        else pass.push("Sierra reads it in " + sp.parts.length + " parts at its own headings, every word (the longest " + longest.toLocaleString("en-US") + " of " + SIERRA_MAX.toLocaleString("en-US") + " characters)");
        // The contents list: every h2 of the piece has an id a link in a nav points to (the main headings only, Sam,
        // 2026-12-14).
        var linked = {};
        Array.prototype.forEach.call(doc.querySelectorAll('nav a[href^="#"]'), function (a) { linked[a.getAttribute("href").slice(1)] = true; });
        var mains = Array.prototype.filter.call(doc.querySelectorAll("h2"), function (h) {
          return !h.closest("nav, header.cplh") && (h.textContent || "").trim();
        });
        // Fewer than two main headings: the drafter builds no list (contents.mjs), so none is asked for (COBIx on #4786).
        var missing = mains.length < 2 ? 0 : mains.filter(function (h) { return !(h.id && linked[h.id]); }).length;
        if (missing) fix.push((Object.keys(linked).length ? missing + (missing === 1 ? " heading is" : " headings are") + " missing from the contents list" : "Add a contents list at the top that links each main heading") + ", so a screen reader can move through a page this long.");
        else if (mains.length >= 2) pass.push("a contents list links each main heading");
      }
    }
    return { fix: fix, pass: pass };
  }

  // Under the card: the request's state, and Replace the public copy on a ready draft.
  function regenBox(r) {
    var rs = regenState(r), html = "";
    if (rs) {
      html += '<div class="lib-regen" role="status"><p>' + regenWords(r) + "</p>";
      if (rs === "waiting" && canDraftHere(r)) {
        html += '<form class="lib-inline" data-draftnowform="' + esc(r.id) + '"><label for="dn-by-' + esc(r.id) + '">Your name</label>' +
          '<input id="dn-by-' + esc(r.id) + '" type="text" required value="' + esc(storedAuthor()) + '">' +
          '<button type="submit" class="lib-btn primary"' + (state.busy ? " disabled" : "") + ">" + REVISE_DRAFT + "</button></form>" +
          '<p class="lib-hint">Makes the draft right here, onto the public page, in about a minute. The public copy stays until someone presses Replace the public copy' +
          (g0Replace(r) ? ", except that this request asked to replace it at once." : ".") + "</p>";
      }
      if (rs === "ready") {
        html += '<form class="lib-inline" data-regenokform="' + esc(r.id) + '"><label for="ro-by-' + esc(r.id) + '">Your name</label>' +
          '<input id="ro-by-' + esc(r.id) + '" type="text" required value="' + esc(storedAuthor()) + '">' +
          '<button type="submit" class="lib-btn primary"' + (state.busy ? " disabled" : "") + ">Replace the public copy</button></form>";
      }
      html += "</div>";
    }
    return html;
  }
  // The documents fields of Start a piece (ls). The list being edited lives in
  // state.src[p] until the form saves; the box's own list (pc) has no fields of its own.
  function sourcesFields(p) {
    var list = state.src[p] || [];
    var rows = list.length
      ? '<ul class="lib-srcs">' + list.map(function (x, i) {
          return "<li>" + srcWords(x) + ' <button type="button" class="lib-btn" data-srcdel="' + p + ":" + i + '">Remove<span class="lib-vh"> ' + esc(x.title) + "</span></button></li>";
        }).join("") + "</ul>"
      : '<p class="lib-hint">None yet.</p>';
    return '<fieldset class="lib-field wide lib-srcset"><legend>Documents to work from</legend>' + rows +
      '<div class="lib-grid">' +
      '<div class="lib-field"><label for="' + p + '-stitle">Document title</label><input id="' + p + '-stitle" type="text" maxlength="200" placeholder="DDS DSPT Year 1 student guide" value="' + esc(p === "ls" ? state.titleFill || "" : "") + '"></div>' +
      '<div class="lib-field"><label for="' + p + '-surl">Its link</label><input id="' + p + '-surl" type="url" placeholder="https://..."></div>' +
      '<div class="lib-field wide"><label for="' + p + '-stext">Or paste its text</label><textarea id="' + p + '-stext" rows="4" maxlength="' + SRC_TEXT_MAX + '" aria-describedby="' + p + '-stext-h"></textarea>' +
      '<p class="lib-hint" id="' + p + '-stext-h">A session reads a public link or the text pasted here. It cannot open SharePoint until RCCD approves the Microsoft 365 connector, so for a SharePoint file, paste its text. Never paste a student\'s record.</p></div>' +
      "</div>" +
      '<div class="lib-actions-row"><button type="button" class="lib-btn" data-srcadd="' + p + '">Add this document</button></div></fieldset>';
  }
  function srcTyped(p) {
    var g = function (id) { var n = document.getElementById(p + id); return n ? n.value.trim() : ""; };
    return { title: g("-stitle"), url: g("-surl"), text: g("-stext") };
  }
  function clearSrcFields(p) {
    ["-stitle", "-surl", "-stext"].forEach(function (x) { var n = document.getElementById(p + x); if (n) n.value = ""; });
  }
  // Adds the typed document to the list; returns an error in words, or "".
  function takeSource(p, by) {
    var t = srcTyped(p);
    if (!t.url && !t.text && (!t.title || (p === "ls" && state.titleFill && t.title === state.titleFill))) return "";
    if (!t.title) return "Give the document a title, so the request can name it.";
    if (t.url && !/^https:\/\//.test(t.url)) return "A document's link must start with https://.";
    if (!t.url && !t.text) return "Add the document's link, or paste its text.";
    if (t.text.length > SRC_TEXT_MAX) return "The pasted text runs past " + SRC_TEXT_MAX.toLocaleString("en-US") + " characters. Paste the part the piece needs.";
    var list = (state.src[p] || []).slice();
    if (list.length >= SRC_MAX) return "A record holds up to " + SRC_MAX + " documents. Remove one first.";
    var x = { title: t.title, url: t.url || null, text: t.url ? null : t.text, added_by: by || storedAuthor() || null, added_on: today() };
    list.push(x);
    if (JSON.stringify(list).length > SRC_BYTES_MAX) return "The documents together run past what a record holds. Paste the part the piece needs.";
    state.src[p] = list;
    return "";
  }
  function addSource(p) {
    var byNode = document.getElementById(p + "-by");
    var err = takeSource(p, byNode ? byNode.value.trim() : "");
    if (!err && !srcTyped(p).title && !srcTyped(p).url && !srcTyped(p).text) err = "Type a title and a link, or paste the document's text, then press Add this document.";
    if (err) { say(err, true); render(); return; }
    say("Added. It saves with the request when you press Start.");
    render(); clearSrcFields(p);
    var t = document.getElementById(p + "-stitle"); if (t) t.focus();
  }

  // ── Create or Remediate a Document (Sam, 2026-10-28; mockup Version 20) ─────
  // One place to add, in place of Make a visual, Start a piece and Add to the Library:
  // "we don't need the Add to the Library link at top--drive everyone to one place".
  // Drop or choose a file, or paste a link; say what it is for; write the instructions;
  // Start runs the path the choice names. A record holds a link, never the bytes, so a
  // dropped file is read here in the browser and nothing leaves it until it is filed.
  var EXT_KIND = { pptx: "deck", pptm: "deck", ppsx: "deck", ppt: "deck", key: "deck", odp: "deck", docx: "document", docm: "document", doc: "document", odt: "document", pages: "document", pdf: "document", txt: "document", md: "document", rtf: "document",
    xlsx: "spreadsheet", xlsm: "spreadsheet", xls: "spreadsheet", ods: "spreadsheet", numbers: "spreadsheet", csv: "spreadsheet", mp4: "film", mov: "film", m4v: "film", webm: "film",
    png: "visual", jpg: "visual", jpeg: "visual", gif: "visual", svg: "visual", webp: "visual", html: "visual", htm: "visual" };
  // What remediation reads (S553, Sam: "make sure we can remediate any type of file
  // uploaded"): the OOXML packages, macro-enabled and slideshow ones included, and a PDF.
  // Any other kind says what to do, since a file that is not offered Remediate with no word
  // why reads as the page failing.
  var REMEDIABLE = { pptx: true, pptm: true, ppsx: true, docx: true, docm: true, xlsx: true, xlsm: true, pdf: true };
  var DECK_EXT = { pptx: true, pptm: true, ppsx: true };
  var REM_ACCEPT = ".pptx,.pptm,.ppsx,.docx,.docm,.xlsx,.xlsm,.pdf";
  var WHY_NOT = {
    ppt: "an older PowerPoint file. In PowerPoint choose File, Save As, PowerPoint Presentation (.pptx), then drop that copy.",
    doc: "an older Word file. In Word choose File, Save As, Word Document (.docx), then drop that copy.",
    xls: "an older Excel file. In Excel choose File, Save As, Excel Workbook (.xlsx), then drop that copy.",
    key: "a Keynote file. In Keynote choose File, Export To, PowerPoint, then drop the .pptx.",
    pages: "a Pages file. In Pages choose File, Export To, Word, then drop the .docx.",
    numbers: "a Numbers file. In Numbers choose File, Export To, Excel, then drop the .xlsx.",
    odp: "a LibreOffice deck. Save it as a .pptx (File, Save As) and drop that copy.",
    odt: "a LibreOffice document. Save it as a .docx (File, Save As) and drop that copy.",
    ods: "a LibreOffice workbook. Save it as an .xlsx (File, Save As) and drop that copy.",
    rtf: "rich text. Open it in Word, save it as a .docx, and drop that copy.",
    txt: "plain text, which has no pictures, headings or colors to remediate.", md: "plain text, which has no pictures, headings or colors to remediate.",
    csv: "a plain table. Open it in Excel, save it as an .xlsx, and drop that copy.",
    html: "a web page, which npm run a11y checks in the repo; its remediation is in its own code.", htm: "a web page, which npm run a11y checks in the repo; its remediation is in its own code.",
    png: "a picture. A picture is remediated where it is used: its alt text lives in the deck, document or page that shows it, so drop that file.",
    mp4: "a video. A video needs captions and an audio description, which this page cannot add; file it as is and ask for captions in Instructions."
  };
  WHY_NOT.jpg = WHY_NOT.jpeg = WHY_NOT.gif = WHY_NOT.svg = WHY_NOT.webp = WHY_NOT.png;
  WHY_NOT.mov = WHY_NOT.m4v = WHY_NOT.webm = WHY_NOT.mp4;
  function whyNot(ext) {
    return "Remediation reads a .pptx deck, a .docx document, an .xlsx workbook or a PDF" + (WHY_NOT[ext] ? ". This is " + WHY_NOT[ext] : ext ? ". Save the file as one of those and drop it again." : ".");
  }
  var TEXT_EXT = { txt: true, md: true, csv: true, html: true, htm: true };
  function extOf(name) { var m = /\.([a-z0-9]{1,5})$/i.exec(String(name || "").split(/[?#]/)[0]); return m ? m[1].toLowerCase() : ""; }
  // A file's name as its title: the extension off; a name with spaces stays as written ("Module 3.1 - Leads and
  // Coordinators"), and one with none reads as titleFromName reads it (20261030_Webinar.pptx is Webinar).
  function docTitle(name) {
    var base = String(name || "").split(/[?#]/)[0].replace(/\/+$/, "").split("/").pop() || "";
    var stem = base.replace(/\.[a-z0-9]{1,5}$/i, "").replace(/\s+/g, " ").trim();
    return /\s/.test(stem) ? stem.slice(0, 200) : (titleFromName(name) || stem).slice(0, 200);
  }
  function titleFromName(name) {
    var base = String(name || "").split(/[?#]/)[0].replace(/\/+$/, "").split("/").pop() || "";
    base = decodeURIComponent(base).replace(/\.[a-z0-9]{1,5}$/i, "").replace(/^\d{8}[_-]?/, "").replace(/[_-]+/g, " ").trim();
    return base.length > 2 ? base : "";
  }
  // What the instructions ask to make, read from their words; a visual when they name none.
  // The kind the instructions name first wins (Sam, 2026-11-06: "Create a visual ... documented with an exhibit ... the
  // brainstorming document" read as a Document, because document was tested before visual).
  var KIND_WORDS = [["deck", /\b(deck|slides?|presentation|powerpoint|webinar)\b/], ["film", /\b(video|film|recording)\b/],
    ["spreadsheet", /\b(spreadsheet|workbook|excel)\b/], ["document", /\b(memo|report|document|letter|guide|brief|word)\b/],
    ["visual", /\b(visual|page|infographic|one-pager|poster|chart|graphic)\b/]];
  function kindFromWords(t) {
    t = String(t || "").toLowerCase();
    var best = "visual", at = Infinity;
    KIND_WORDS.forEach(function (k) { var m = k[1].exec(t); if (m && m.index < at) { at = m.index; best = k[0]; } });
    return best;
  }
  // The defaults Sam set (2026-10-28): a deck on the CO template with a speaker script in
  // each slide's notes; a memo or report in the CO styles.
  function defaultShape(kind) {
    return kind === "deck" ? "The Chancellor's Office template, with a speaker script in each slide's notes"
      : kind === "document" ? "The Chancellor's Office styles" : "";
  }
  function setPick(pick) {
    var ext = extOf(pick.name);
    pick.ext = ext;
    pick.kind = pick.link ? (EXT_KIND[ext] || "visual") : (EXT_KIND[ext] || "document");
    state.pick = pick;
    // One door (Sam, 2026-12-12: "eliminate the stand alone remediate choice and have all materials remediated as a
    // part of the procedure"): a file is background for something new by default, and the purpose a person picked for
    // a file stays picked when the same file comes back on a retry (his came back on Remediate, not his choice).
    var chosen = state.useChosen && state.useChosen.name === pick.name ? state.useChosen.use : null;
    // No choice to make (Sam, 2026-12-15): a dropped file is always a document to draft from (File it as is asked a file
    // for a link the Library no longer uses); a pasted link still files as it stands, with its link already in hand.
    state.use = !pick.link ? "background" : chosen === "background" ? chosen : "asis";
    // The titles come from the file's name (Sam, 2026-12-12: "the doc titles in both places it asks for it should be
    // preloaded based on the doc name as uploaded"): a real value to edit, never written over what was typed.
    if (pick.file) {
      var fill = docTitle(pick.name);
      ["ls-title", "ls-stitle"].forEach(function (id) {
        var n = document.getElementById(id), v = n ? n.value.trim() : "";
        if (n && (!v || (state.titleFill && v === state.titleFill))) n.value = fill;
      });
      state.titleFill = fill;
    }
    state.autoDraft = true;
    state.notesMode = "keep";
    state.form = null; state.formFor = null; state.rem = null; say("");
    state.piece = null; state.pieceUse = null; state.edit = null; state.retireAsk = null;
  }
  // A deck's speaker notes (Sam, 2026-10-29: "add a prompt once someone uploads a ppt for
  // revision or remediation ... to ask if they have notes that they want to preserve and
  // the option for you to add a script below or replacing their notes"). Remediation writes
  // Claude's script into each slide's notes; a brief carries the choice to the session.
  var NOTES_CHOICES = [["keep", "Keep my notes as they are"], ["below", "Keep my notes and add Claude's script below them"], ["replace", "Replace my notes with Claude's script"]];
  var NOTES_BRIEF = {
    keep: "The Chancellor's Office template, with the source deck's speaker notes carried over as they are",
    below: "The Chancellor's Office template, with the source deck's speaker notes kept and a speaker script added below them in each slide's notes",
    replace: "The Chancellor's Office template, with a speaker script in each slide's notes in place of the source deck's notes"
  };
  function notesAskHtml(pk) {
    if (!pk || !DECK_EXT[pk.ext]) return "";
    return '<fieldset class="lib-uses" id="lc-notes"><legend>Speaker notes: does the deck have notes you want to keep?</legend>' +
      NOTES_CHOICES.map(function (c) {
        return '<label class="lib-check"><input type="radio" name="lc-notes" id="lc-notes-' + c[0] + '" value="' + c[0] + '"' + ((state.notesMode || "keep") === c[0] ? " checked" : "") + "> " + esc(c[1]) + "</label>";
      }).join("") +
      '<p class="lib-hint">To remediate, Claude drafts each slide\'s script from its words and pictures, and you read each one before you download; a script sends the slide\'s words and notes to Claude, so never ask for one on a deck that shows a student\'s record. As background, the brief carries your choice to the session that makes the new deck.</p></fieldset>';
  }
  // ── A piece already in the Library, picked in the box (Sam, 2026-10-29) ─────
  // Each label names its kind, so a visual and the document it was built from read apart
  // (Sam on Version 21: "I don't know from the title whether it's the visual or whether
  // it's the document").
  function versionWord(r) { return r.version ? (/^\d+$/.test(r.version) ? "Version " + r.version : r.version) : ""; }
  function pieceLabel(r) {
    return r.title + " (" + [KIND[r.kind] || r.kind, versionWord(r)].filter(Boolean).join(", ") + ")";
  }
  function pieceLabels() {
    var seen = {};
    // Templates first (#3560), each named as one; the rest keep their order.
    var live = (state.rows || []).filter(function (r) { return !r.retired_at; });
    return live.filter(function (r) { return r.template; }).concat(live.filter(function (r) { return !r.template; })).map(function (r) {
      var l = r.template ? pieceLabel(r).slice(0, -1) + ", Template)" : pieceLabel(r);
      if (seen[l]) l = l.slice(0, -1) + ", " + fmtDate(r.made_on || r.created_at) + ")";
      seen[l] = true;
      return { id: r.id, label: l };
    });
  }
  function pieceByLabel(v) {
    v = String(v || "").trim().toLowerCase();
    if (!v) return null;
    var hit = pieceLabels().filter(function (x) { return x.label.toLowerCase() === v; })[0];
    if (hit) return byId(hit.id);
    var byTitle = (state.rows || []).filter(function (r) { return !r.retired_at && String(r.title || "").toLowerCase() === v; });
    return byTitle.length === 1 ? byTitle[0] : null;
  }
  // A pasted link that is a piece's own link (its Pages copy included) picks that piece.
  function normLink(u) { return String(u || "").trim().replace(/[?#].*$/, "").replace(/\/index\.html?$/i, "").replace(/\/+$/, "").toLowerCase(); }
  function pieceByLink(link) {
    var n = normLink(link);
    if (!n) return null;
    var slug = (n.match(/\/library\/([a-z0-9-]+)$/) || [])[1];
    return (state.rows || []).filter(function (r) { return !r.retired_at && ((r.url && normLink(r.url) === n) || (slug && r.slug === slug)); })[0] || null;
  }
  // A pasted link that is a piece's own (Sam, 2026-11-09: "I tried adding the link to the previous ELL IEP visual
  // to the new project link box, but it just shot me down to the existing ELL IEP project thinking I was wanting to
  // work on it", and the file he had attached was gone from the request). A person who has picked a file or typed
  // what to make is making something new: the piece becomes a document to work from, the file stays, and nothing
  // jumps. With the box empty, the link still opens the piece's card, which now says how to use it as background.
  function makingNew() {
    var g = function (id) { var n = document.getElementById(id); return n ? n.value.trim() : ""; };
    return !!(state.pick || g("lc-instr") || g("ls-title"));
  }
  function knownLink(r, link) {
    if (!makingNew()) {
      openCardBox(r.id);
      sayOn(r.id, "That link is " + r.title + ", already in the Library, so its card is open to revise it. To use it as background for something new, close this, say what to make in Instructions, then paste the link again.");
      render();
      return;
    }
    var list = (state.src.ls || []).slice();
    if (!list.some(function (x) { return x.url && normLink(x.url) === normLink(link); })) {
      if (list.length >= SRC_MAX) { say("A record holds up to " + SRC_MAX + " documents. Remove one first.", true); render(); return; }
      list.push({ title: (r.title + " (a piece in the Library, to work from)").slice(0, 200), url: link, text: null, added_by: storedAuthor() || null, added_on: today() });
      state.src.ls = list;
    }
    state.moreOpen = true;
    say(r.title + " is already in the Library, so it is added as a document to work from for the new piece" +
      (state.pick ? ", beside " + state.pick.name : "") + ". It is listed under More about it. To revise " + r.title + " itself, find it by its title above.");
    render();
  }
  // A dropped page or picture named for a piece (20261023_ELL_IET_CPL_Starting_Points_2.html)
  // picks it; a deck, document, workbook or PDF goes to remediation, which finds its record itself.
  function normTitle(t) { return String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+(v|version)?\s?\d+$/, ""); }
  function pieceByFileName(name) {
    var t = normTitle(titleFromName(name));
    var hits = (state.rows || []).filter(function (r) { return !r.retired_at && (r.file_name === name || (t && normTitle(r.title) === t)); });
    return hits.length === 1 ? hits[0] : null;
  }
  function setPieceUse(use) {
    var r = byId(state.piece);
    state.pieceUse = use; state.retireAsk = null;
    state.edit = use === "details" ? state.piece : null;
    if (use === "version" && r) { state.form = { title: r.title }; state.formFor = r.id; }
    else if (state.formFor && state.formFor === state.piece) { state.form = null; state.formFor = null; }
  }
  function setPiece(id, use) {
    var r = byId(id);
    if (!r) return;
    state.pick = null; state.use = null; state.rem = null; state.form = null; state.formFor = null;
    state.piece = id; state.src.pc = sourceList(r).slice();
    setPieceUse(use || (r.status === "requested" ? "details" : "revise"));
  }
  // A card's Revise or Edit opens the box at the top of the tab, far from the card (Sam, 2026-11-05: "nothing
  // seemed to happen"): land with the box's heading and the piece's name in view, then the field focused.
  // Both Publish to Public Library buttons land in the form they open (Sam, 2026-11-25: the card's top one "did
  // nothing"). The form sits in Details, below the card's face: focus goes to its Public summary, or to its first
  // button where the check record is absent and the form holds only Cancel, and the form scrolls into view.
  function landOnPubForm(id) {
    var f = document.querySelector('form[data-pubform="' + id + '"]');
    var n = f && (f.querySelector("#lp-sum") || f.querySelector("button"));
    if (n && n.focus) n.focus();
    if (f && f.scrollIntoView) f.scrollIntoView({ block: "nearest" });
  }
  function landOnBox(fieldId) {
    var h = document.getElementById("lib-panel-h"), f = document.getElementById(fieldId);
    if (f && f.focus) { try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); } }
    if (h && h.scrollIntoView) h.scrollIntoView({ block: "start" });
  }
  function clearPiece() {
    if (state.formFor && state.formFor === state.piece) { state.form = null; state.formFor = null; }
    if (state.edit && state.edit === state.piece) { state.edit = null; state.retireAsk = null; }
    state.piece = null; state.pieceUse = null; state.src.pc = [];
  }
  function pieceFound(r) {
    say("This is " + r.title + ", already in the Library. Say what to do with it, then press Start.");
  }
  function pieceMeta(r) {
    return [KIND[r.kind] || r.kind, versionWord(r), r.status ? statusWord(r) : "", r.public_listed ? "In the public library" : ""].filter(Boolean).join(" · ");
  }
  function moreWords(r) {
    var pv = r.version && /^\d+$/.test(r.version) ? parseInt(r.version, 10) : null;
    return "More changes build on " + (pv ? "Version " + (pv + 1) + ", the draft on its card" : "the draft on its card") +
      ", and keep its changes. " + (pv ? "Version " + pv + " stays public" : "The public copy stays") + " until you replace it.";
  }
  function pieceHtml(r) {
    var what = state.pieceUse === "version" ? "File a new version of it: put the new file in the CPLLibrary folder, then paste its link below."
      : state.pieceUse === "background" ? "Start something new from it: say what the new piece is for, and the brief carries this one as a document to work from."
      : "";
    return '<div class="lib-piecepick"><div><p class="lib-kicker">Already in the Library</p><p><b>' + esc(r.title) + "</b> · " + esc(pieceMeta(r)) + "</p>" +
      (what ? '<p class="lib-line">' + esc(what) + "</p>" : "") + "</div>" +
      '<button type="button" class="lib-btn" data-unpiece="1">Clear<span class="lib-vh"> ' + esc(r.title) + "</span></button></div>";
  }
  function pieceHtmlOld(r) {
    var row = function (v, label) {
      return '<label class="lib-check"><input type="radio" name="lc-piece-use" id="lc-pu-' + v + '" value="' + v + '"' + (state.pieceUse === v ? " checked" : "") + "> " + esc(label) + "</label>";
    };
    return '<div class="lib-piecepick"><div><p class="lib-kicker">Already in the Library</p><p><b>' + esc(r.title) + "</b> · " + esc(pieceMeta(r)) + "</p></div>" +
      '<button type="button" class="lib-btn" data-unpiece="1">Clear<span class="lib-vh"> ' + esc(r.title) + "</span></button></div>" +
      '<fieldset class="lib-uses"><legend>What do you want to do with it?</legend>' +
      (r.status === "requested" ? "" : row("revise", regenState(r) === "ready" ? "Ask for more changes to the draft" : "Ask a session to redraft this piece")) +
      row("details", "Change its details: status, who sees it, who it is for, project, link") +
      row("background", "Use it as background for something new") + "</fieldset>" +
      (regenState(r) === "ready" && state.pieceUse === "revise" ? '<p class="lib-line" id="lc-more">' + esc(moreWords(r)) + "</p>" : "");
  }
  function pieceDocsHtml() {
    var list = state.src.pc || [];
    return '<div class="lib-field"><p class="lib-line"><b>Documents to work from</b></p>' + (list.length
      ? '<ul class="lib-srcs">' + list.map(function (x, i) {
          return "<li>" + srcWords(x) + ' <button type="button" class="lib-btn" data-srcdel="pc:' + i + '">Remove<span class="lib-vh"> ' + esc(x.title) + "</span></button></li>";
        }).join("") + "</ul>"
      : '<p class="lib-hint">None yet. Drop a file or paste a link above.</p>') + "</div>";
  }
  // A Word file's words, read here, so a dropped document of instructions reaches the session.
  function loadZip() { return window.JSZip ? Promise.resolve(window.JSZip) : loadScript("jszip.min.js").then(function () { return window.JSZip; }); }
  function readDocxText(file) {
    return loadZip().then(function (JSZip) { return file.arrayBuffer().then(function (b) { return JSZip.loadAsync(b); }); }).then(function (z) {
      var f = z.file("word/document.xml");
      return f ? f.async("string") : "";
    }).then(function (xml) {
      if (!xml) return "";
      var W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
      var d = new DOMParser().parseFromString(xml, "application/xml");
      return Array.prototype.map.call(d.getElementsByTagNameNS(W, "p"), function (p) {
        var out = "";
        Array.prototype.forEach.call(p.getElementsByTagNameNS(W, "*"), function (n) {
          if (n.localName === "t") out += n.textContent;
          else if (n.localName === "tab") out += "\t";
          else if (n.localName === "br") out += "\n";
        });
        return out;
      }).join("\n").replace(/\n{3,}/g, "\n\n").trim();
    });
  }
  // A deck's words, read here (Sam, 2026-11-10: a PDF of a deck dropped as background "apparently didn't upload"):
  // each slide's text and its speaker notes, in slide order.
  function slideNo(p) { var m = /(\d+)\.xml$/.exec(p); return m ? parseInt(m[1], 10) : 0; }
  function xmlText(xml, ns) {
    if (!xml) return "";
    var d = new DOMParser().parseFromString(xml, "application/xml");
    return Array.prototype.map.call(d.getElementsByTagNameNS(ns, "p"), function (p) {
      return Array.prototype.map.call(p.getElementsByTagNameNS(ns, "t"), function (t) { return t.textContent; }).join("");
    }).filter(function (s) { return s.trim(); }).join("\n");
  }
  function readPptxText(file) {
    var A = "http://schemas.openxmlformats.org/drawingml/2006/main";
    return loadZip().then(function (JSZip) { return file.arrayBuffer().then(function (b) { return JSZip.loadAsync(b); }); }).then(function (z) {
      var slides = Object.keys(z.files).filter(function (p) { return /^ppt\/slides\/slide\d+\.xml$/.test(p); }).sort(function (a, b) { return slideNo(a) - slideNo(b); });
      return Promise.all(slides.map(function (p) {
        var notes = z.file("ppt/notesSlides/notesSlide" + slideNo(p) + ".xml");
        return Promise.all([z.file(p).async("string"), notes ? notes.async("string") : ""]).then(function (x) {
          var body = xmlText(x[0], A), said = xmlText(x[1], A).replace(/^\d+$/gm, "").trim();
          return "Slide " + slideNo(p) + "\n" + body + (said ? "\nSpeaker notes: " + said : "");
        });
      }));
    }).then(function (parts) { return parts.join("\n\n").trim(); });
  }
  // A PDF's words, read here with pdf.js (vendored, Apache-2.0, loaded only when a PDF is dropped). A page's text
  // items join in reading order, a line break where pdf.js marks one. A scanned PDF has no words to give.
  function pdfPageText(items) {
    return (items || []).map(function (it) { return String(it && it.str || "") + (it && it.hasEOL ? "\n" : ""); }).join("")
      .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  var PDFJS = "vendor/pdfjs/pdf.min.mjs", PDFJS_WORKER = "vendor/pdfjs/pdf.worker.min.mjs";
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    var base = (document.baseURI || location.href);
    return import(new URL(PDFJS, base).href).then(function (m) {
      m.GlobalWorkerOptions.workerSrc = new URL(PDFJS_WORKER, base).href;
      window.pdfjsLib = m;
      return m;
    });
  }
  function readPdfText(file) {
    return loadPdfJs().then(function (lib) {
      return file.arrayBuffer().then(function (b) { return lib.getDocument({ data: new Uint8Array(b), isEvalSupported: false }).promise; });
    }).then(function (doc) {
      var pages = [];
      for (var i = 1; i <= doc.numPages; i++) pages.push(i);
      return Promise.all(pages.map(function (n) {
        return doc.getPage(n).then(function (pg) { return pg.getTextContent(); }).then(function (tc) { return "Page " + n + "\n" + pdfPageText(tc.items); });
      }));
    }).then(function (parts) { return parts.join("\n\n").trim(); });
  }
  // A workbook's words: each sheet's rows, cells joined by tabs, its shared strings resolved.
  function readXlsxText(file) {
    var S = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
    var parse = function (x) { return new DOMParser().parseFromString(x || "<x/>", "application/xml"); };
    return loadZip().then(function (JSZip) { return file.arrayBuffer().then(function (b) { return JSZip.loadAsync(b); }); }).then(function (z) {
      var ss = z.file("xl/sharedStrings.xml"), wb = z.file("xl/workbook.xml");
      var sheets = Object.keys(z.files).filter(function (p) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(p); }).sort(function (a, b) { return slideNo(a) - slideNo(b); });
      return Promise.all([ss ? ss.async("string") : "", wb ? wb.async("string") : ""].concat(sheets.map(function (p) { return z.file(p).async("string"); }))).then(function (x) {
        var shared = Array.prototype.map.call(parse(x[0]).getElementsByTagNameNS(S, "si"), function (si) {
          return Array.prototype.map.call(si.getElementsByTagNameNS(S, "t"), function (t) { return t.textContent; }).join("");
        });
        var names = Array.prototype.map.call(parse(x[1]).getElementsByTagNameNS(S, "sheet"), function (s) { return s.getAttribute("name"); });
        return x.slice(2).map(function (xml, i) {
          var rows = Array.prototype.map.call(parse(xml).getElementsByTagNameNS(S, "row"), function (row) {
            return Array.prototype.map.call(row.getElementsByTagNameNS(S, "c"), function (c) {
              var t = c.getAttribute("t"), v = c.getElementsByTagNameNS(S, "v")[0], is = c.getElementsByTagNameNS(S, "t")[0];
              if (t === "s" && v) return shared[parseInt(v.textContent, 10)] || "";
              if (t === "inlineStr" && is) return is.textContent;
              return v ? v.textContent : "";
            }).join("\t").replace(/\t+$/, "");
          }).filter(function (s) { return s.trim(); });
          return "Sheet: " + (names[i] || "Sheet " + (i + 1)) + "\n" + rows.join("\n");
        }).join("\n\n").trim();
      });
    });
  }
  // A video's words come from its captions (Sam, 2026-11-10: "need to be able to handle office docs, pdfs, google
  // slides, videos"): a .vtt or .srt file reads as its spoken lines, the cue numbers and times dropped. A video file
  // itself carries no words this page can read; the box asks for its captions or transcript.
  function captionText(t) {
    return String(t || "").replace(/^﻿?WEBVTT[^\n]*\n/, "").split(/\r?\n/).filter(function (l) {
      return l.trim() && !/^\d+$/.test(l.trim()) && !/-->/.test(l) && !/^(NOTE|STYLE|REGION)\b/.test(l);
    }).map(function (l) { return l.replace(/<[^>]+>/g, ""); }).join("\n").trim();
  }
  // The one reader every box uses: Word, PowerPoint and Excel files, a PDF, captions or plain text, as words a draft
  // can work from. Anything else, or a file with no words in it (a scan), resolves to "" and the box says so before it
  // saves. A Google Doc, Slides or Sheet arrives as its link; Claude reads it when it drafts (library-revise-draft).
  var READS = { docx: true, docm: true, pptx: true, pptm: true, ppsx: true, xlsx: true, xlsm: true, pdf: true, vtt: true, srt: true };
  var VIDEO_EXT = { mp4: true, mov: true, m4v: true, webm: true };
  function readsWords(ext) { return !!(READS[ext] || TEXT_EXT[ext]); }
  // The labels this reader adds (Page 3, Slide 2, Sheet: Contacts, Speaker notes:) are not words of the file: a scan's
  // pages read as labels alone, and count as no words.
  function hasWords(t) { return /\S/.test(String(t || "").replace(/^(Page \d+|Slide \d+|Sheet: .*)$/gm, "").replace(/Speaker notes:/g, "")); }
  function readWords(file) {
    return readWordsRaw(file).then(function (t) { return hasWords(t) ? String(t).trim() : ""; });
  }
  function readWordsRaw(file) {
    var ext = extOf(file && file.name);
    if (!file) return Promise.resolve("");
    if ((ext === "docx" || ext === "docm") && file.arrayBuffer) return readDocxText(file);
    if (DECK_EXT[ext] && file.arrayBuffer) return readPptxText(file);
    if ((ext === "xlsx" || ext === "xlsm") && file.arrayBuffer) return readXlsxText(file);
    if (ext === "pdf" && file.arrayBuffer) return readPdfText(file);
    if ((ext === "vtt" || ext === "srt") && file.text) return file.text().then(captionText);
    if (TEXT_EXT[ext] && file.text) return file.text();
    return Promise.resolve("");
  }
  var OLD_OFFICE = { doc: "Word", ppt: "PowerPoint", xls: "Excel" };
  function unreadWords(name, ext) {
    if (VIDEO_EXT[ext]) return name + " is a video, and this page cannot listen to it. Drop its captions file (.vtt or .srt) or a transcript, or paste a public link to the video, and say in the instructions what it covers.";
    if (OLD_OFFICE[ext]) return name + " is an older " + OLD_OFFICE[ext] + " file. Save it from " + OLD_OFFICE[ext] + " as ." + ext + "x and drop that copy.";
    return readsWords(ext)
      ? name + " has no words this page can read (a scanned page is a picture of text). Paste its words into the instructions, or drop a copy saved with its text."
      : name + " is not a file this page can read. Drop it as a Word, PowerPoint or Excel file, a PDF, captions or plain text; paste a Google Docs, Slides or Sheets link; or paste its words into the instructions.";
  }
  // A file dropped while a piece is picked becomes a document to work from.
  function addPieceFile(file) {
    var name = file.name, ext = extOf(name);
    if (state.pieceUse === "version") { say("Put " + name + " in the CPLLibrary folder, or its Drafts folder, then paste its link below."); render(); return; }
    var fail = function () { say(unreadWords(name, ext), true); render(); };
    var take = function (text) {
      if (!String(text || "").trim()) { fail(); return; }
      var list = (state.src.pc || []).slice();
      if (list.length >= SRC_MAX) { say("A record holds up to " + SRC_MAX + " documents. Remove one first.", true); render(); return; }
      list.push({ title: (titleFromName(name) || name).slice(0, 200), url: null, text: String(text).slice(0, SRC_TEXT_MAX), added_by: storedAuthor() || null, added_on: today() });
      if (JSON.stringify(list).length > SRC_BYTES_MAX) { say("The documents together run past what a record holds. Remove one, or paste the part the piece needs into Instructions.", true); render(); return; }
      state.src.pc = list;
      say("Added " + name + " as a document to work from (" + wordCount(text) + " words read). It saves when you press Start.");
      render();
    };
    say("Reading " + name + "…"); render();
    readWords(file).then(take, fail);
  }
  function wordCount(t) { return (String(t || "").match(/\S+/g) || []).length.toLocaleString("en-US"); }
  // A file dropped or chosen: a document for the picked piece, the piece itself when it is
  // named for one, or a new file to remediate, build from or file.
  function takeFile(fl) {
    if (state.piece) { addPieceFile(fl); return; }
    var known = !REMEDIABLE[extOf(fl.name)] && pieceByFileName(fl.name);
    if (known) { openCardBox(known.id); return; }
    setPick({ name: fl.name, file: fl }); render();
    var u0 = document.getElementById("lc-use-" + state.use); if (u0) u0.focus();
  }

  // Starting points (#3560): a new draft offers the templates first, each opening Start something new from it.
  function templatesHtml() {
    var t = (state.rows || []).filter(function (r) { return r.template && !r.retired_at; });
    if (!t.length) return "";
    return '<div class="lib-tpls" role="group" aria-labelledby="lib-tpls-h"><p class="lib-line" id="lib-tpls-h">Start from a template</p><div class="lib-next">' +
      // A template names what it is for, when it says (item 10).
      t.map(function (r) { return word("data-fromit", r.id, r.title + (r.template_use ? " (for " + r.template_use + ")" : ""), false, ": start something new from it"); }).join("") + "</div></div>";
  }
  // One filled button per step of Add (#4501 piece 1, Sam's ruling 5): while a later step is open under the box (the
  // remediation report or the File form), that step's action is the filled one and Start reads as an underlined word.
  function addLaterStep() { return !!(state.rem || state.form); }
  function panelHtml() {
    var pk = state.pick, pr = state.piece ? byId(state.piece) : null, pu = pr ? state.pieceUse : null;
    var useRow = function (v, label) {
      return '<label class="lib-check"><input type="radio" name="lc-use" id="lc-use-' + v + '" value="' + v + '"' + (state.use === v ? " checked" : "") + "> " + esc(label) + "</label>";
    };
    var picked = pk && !pr
      ? '<p class="lib-line" id="lc-picked">' + (pk.file ? "File: " : "Link: ") + "<b>" + esc(pk.name) + "</b>" +
        ' <button type="button" class="lib-btn" data-unpick="1">Clear<span class="lib-vh"> ' + esc(pk.name) + "</span></button></p>" +
        // One road for a dropped file (Sam, 2026-12-15): it is always a document to draft from. File it as is opened the
        // old filing form, which asked a file for a link, and the Library no longer uses links; Keep the document's words
        // as written is how a piece keeps its own words in the Library's view. A pasted link keeps its two choices until
        // the upload-only step drops the link field.
        (pk.link ? '<fieldset class="lib-uses"><legend>' + esc(pk.name) + ": what is it for?</legend>" +
          useRow("background", "Use it as background for something new") + useRow("asis", "File it as is") + "</fieldset>" : "") +
        (pk.file && !REMEDIABLE[pk.ext] ? '<p class="lib-hint" id="lc-whynot">' + esc(whyNot(pk.ext)) + "</p>" : "") +
        // Claude drafts every picture as the file is read (Sam, 2026-10-29: "Can you have it
        // draft from the picture as a default in the remediate process before this even opens
        // up?"), so each picture leaving the browser is said, and can be turned off, here.
        (pk.file && REMEDIABLE[pk.ext] && pk.ext !== "pdf"
          ? '<label class="lib-check"><input type="checkbox" id="lc-autodraft"' + (state.autoDraft ? " checked" : "") + "> Draft every picture's alt text with Claude as it reads. Each picture and the words around it go to Claude; turn this off for a file that shows a student's record.</label>"
          : "") + notesAskHtml(pk)
      : "";
    var takesDocs = !pr || pu === "revise" || pu === "background";
    var inputs = takesDocs
      ? '<p class="lib-dropline">' + (pr ? "Add a document to work from (optional): drop it here" : "Drop a file here: a deck, document, PDF, picture or video") + "</p>" +
        '<label class="lib-pick" for="lc-file">or choose a file</label><input id="lc-file" class="lib-vh" type="file">' +
        '<div class="lib-field"><label for="lc-link">or paste a link</label><input id="lc-link" type="url" placeholder="A SharePoint file, a web page or a Claude page" value="' + esc(pk && pk.link && !pr ? pk.link : "") + '"></div>'
      : "";
    var chooser = pr ? "" : '<div class="lib-field"><label for="lc-piece">Find a piece already here; its card opens to revise it</label><input id="lc-piece" type="text" list="lib-pieces" autocomplete="off" placeholder="Type part of its title"></div>' +
      '<datalist id="lib-pieces">' + pieceLabels().map(function (x) { return '<option value="' + esc(x.label) + '">'; }).join("") + "</datalist>";
    var isNew = pr ? pu === "background" : (!pk || state.use === "background");
    var hint = pu === "revise" ? "What to change: the wording, the figures, the layout, what to add or cut. Leave it empty to rebuild from its source, the documents and the current data."
      : pu === "background" ? "What the new piece is for, who it is for, the focus."
      : "What you need, who it is for, the focus. With no file, say what to make: a visual, deck, document or video.";
    var foot = pu === "revise"
      ? "Claude rebuilds it from its source, your instructions and the documents, checks its accessibility, keeps its link, and puts the draft on its card" +
        (pr.public_listed ? "; the public copy stays until you press Replace the public copy" : "") +
        ". A session reads a public link or a file's words read here, and cannot open SharePoint until RCCD approves the Microsoft 365 connector. Never add a student's record."
      : isNew ? "Start saves it in the Library as Requested" + (pu === "background" || pk ? ", with " + (pr ? pr.title : pk.name) + " as a document to work from" : "") +
        ". Claude then drafts it on its card in the public library's look, a part at a time, with a bar that shows the time left, and checks its accessibility; nothing is public until you publish it. A visual made for a college from no document, with no working title of its own, writes its CPL Opportunity page and workbook at once; one with its own title or a document is a separate piece." +
        (pk && pk.file && REMEDIABLE[pk.ext] ? " To keep " + pk.name + " as it is, made accessible, pick Kind: Keep the original file type under More about it. Remediation runs in this browser; with drafting on, each picture and the words around it go to Claude for its alt text, and nothing else leaves until you file it." : "")
      : "A deck starts on the Chancellor's Office template, with a speaker script in each slide's notes for you to edit; a memo or report starts in the Chancellor's Office styles. Remediation runs in this browser; with drafting on, each picture and the words around it go to Claude for its alt text, and nothing else leaves until you file it.";
    var asks = pu === "details" ? editForm(pr) : pu === "version" ? "" :
      (pr ? pieceDocsHtml() : "") +
      '<div class="lib-field"><label for="lc-instr">Instructions</label><textarea id="lc-instr" rows="4" placeholder="' + esc(hint) + '"></textarea></div>' +
      (pu === "revise" && !storedAuthor() ? '<div class="lib-field"><label for="lc-by">Your name</label><input id="lc-by" type="text" required></div>' : "") +
      (isNew ? newFields() : "") +
      (isNew ? dupAskHtml() : "") +
      '<div class="lib-panelfoot"><p class="lib-line">' + esc(foot) + "</p>" +
      '<button type="button" class="lib-btn' + (addLaterStep() ? "" : " primary") + '" id="lib-go"' + (state.busy ? " disabled" : "") + ">Start</button>" +
      (state.msgFor === PANEL_MSG && state.message ? '<p class="lib-msg' + (state.msgErr ? " err" : "") + '" role="status" id="lc-msg">' + esc(state.message) + "</p>" : "") + "</div>";
    return '<section class="lib-panel" aria-labelledby="lib-panel-h"><h2 class="lib-h" id="lib-panel-h">Create or Remediate a Document</h2>' +
      '<div class="lib-drop" id="lib-drop">' +
      (pr ? pieceHtml(pr) : "") + inputs + chooser + (pr || pk ? "" : templatesHtml()) + picked + asks +
      "</div>" + remHtml() + (state.form ? addForm() : "") + "</section>";
  }
  // ── Remediation (lane NEXT ③): the deck, document, workbook or PDF, read and fixed in this browser ──
  // library_remediate.js does the work over the file's XML (or a PDF's catalog); this draws
  // its report (Fixed for you, Needs you, and since S553 Remediated for you, every draft
  // already applied) and hands the remediated file back.
  function loadScript(src) {
    return new Promise(function (ok, no) {
      var s = document.createElement("script"); s.src = src; s.onload = ok;
      s.onerror = function () { no(new Error("The page could not load " + src + ". Reload and try again.")); };
      document.head.appendChild(s);
    });
  }
  function loadRemediate() {
    if (window.CPL_REMEDIATE && window.JSZip) return Promise.resolve(window.CPL_REMEDIATE);
    return (window.JSZip ? Promise.resolve() : loadScript("jszip.min.js")).then(function () {
      return window.CPL_REMEDIATE ? null : loadScript("library_remediate.js");
    }).then(function () { return window.CPL_REMEDIATE; });
  }
  function remEnv() { return { JSZip: window.JSZip, DOMParser: window.DOMParser, XMLSerializer: window.XMLSerializer }; }
  var THUMB_EXT = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif" };
  function startRemediate(pk) {
    if (!pk.file || !pk.file.arrayBuffer) { say("Choose the file again; this browser could not read it.", true); render(); return; }
    state.form = null; state.formFor = null;
    state.rem = { name: pk.name, recordId: pk.recordId || null, reading: true, answers: {}, media: {}, big: {}, ai: {}, kept: {}, edited: {} };
    say(""); render();
    var buf;
    pk.file.arrayBuffer().then(function (b) { buf = b; return loadRemediate(); }).then(function (R) {
      return R.inspect(buf, pk.name, remEnv()).then(function (session) {
        state.rem = { name: pk.name, recordId: pk.recordId || null, recordTitle: pk.recordTitle || null, buf: buf, report: session.report, session: session, answers: {}, media: {}, big: {}, ai: {}, kept: {}, edited: {}, aiAll: false,
          notesMode: DECK_EXT[pk.ext] && state.notesMode !== "keep" ? state.notesMode : null, scripts: {}, scriptAi: {},
          drafting: state.autoDraft && pk.ext !== "pdf" ? { done: 0, total: 0, failed: 0 } : null };
        // Every draft is an answer from the start (Sam, 2026-11-02): the download carries
        // it unless the person edits it, and the report shows it among what was remediated.
        session.report.needs.forEach(function (n) {
          if (n.type === "alt" || n.type === "title" || n.type === "sheet" || n.type === "doctitle") state.rem.answers[n.id] = { text: n.draft || "", decorative: false, off: !!n.offSlide };
          // An advisory chart item (its values show as labels) waits for a person to tick it.
          if (n.type === "contrast") state.rem.answers[n.id] = { fix: !n.advisory };
          if (n.type === "langfix") state.rem.answers[n.id] = { fix: !!n.fix };
        });
        if (state.rem.drafting && !picNeeds().length) state.rem.drafting = null;
        remRecord(state.rem);
        render();
        var h = document.getElementById("lib-rem-h"); if (h && h.focus) h.focus();
        // A thumbnail of each picture that needs words, so the writer sees what to describe,
        // and the pictures of the slide it sits on (S517); then its QR code, if it is one;
        // then Claude's draft of each picture, before the report opens.
        var want = {};
        session.report.needs.forEach(function (n) {
          if (n.media) want[n.media] = true;
          var pls = n.type === "alt" ? [planFor(session.report, n)] : slidesOf(n).map(function (k) { return planAt(session.report, k); });
          pls.forEach(function (pl) { if (pl) [pl.bgMedia].concat(pl.shapes.map(function (r) { return r.media; })).forEach(function (m) { if (m) want[m] = true; }); });
        });
        var canUrl = !!(window.URL && URL.createObjectURL);
        Promise.all(Object.keys(canUrl ? want : {}).map(function (path) {
          var mt = THUMB_EXT[extOf(path)], f = mt && session.doc.zip.file(path);
          return f ? f.async("uint8array").then(function (u8) {
            if (state.rem && state.rem.session === session) state.rem.media[path] = URL.createObjectURL(new Blob([u8], { type: mt }));
          }) : null;
        })).then(function () {
          if (!state.rem || state.rem.session !== session) return;
          if (canUrl) render();
          return (canUrl ? readQrCodes(session) : Promise.resolve()).then(function () { return draftAll(session); }).then(function () { return draftScripts(session); });
        });
      });
    }).catch(function (e) { state.rem = null; say(e.message, true); render(); });
  }
  // Another file from the report itself (Sam, 2026-10-29: "a selector at the top to go to
  // another file to remediate without leaving the page"): the chooser beside Close.
  function remNextHtml() {
    return '<div class="lib-actions-row"><label class="lib-pick" for="lc-file-next">Remediate another file</label>' +
      '<input id="lc-file-next" class="lib-vh" type="file" accept="' + REM_ACCEPT + '">' +
      '<button type="button" class="lib-btn" data-remclose="1">Close</button></div>';
  }
  // Answers a person gave that are not yet in a downloaded file.
  function remUnsaved(rm) {
    return !!rm && !rm.downloaded && (Object.keys(rm.kept || {}).some(function (k) { return rm.kept[k]; }) || !!rm.touched);
  }
  function remHtml() {
    var rm = state.rem;
    if (!rm) return "";
    if (rm.reading) return '<section class="lib-rem" aria-labelledby="lib-rem-h">' + REM_KICKER + '<h3 class="lib-title" id="lib-rem-h" tabindex="-1">' + esc(rm.name) + '</h3><p class="lib-line" role="status">Reading the file in this browser&hellip;</p></section>';
    if (rm.drafting) {
      var dr = rm.drafting;
      return '<section class="lib-rem" aria-labelledby="lib-rem-h">' + REM_KICKER + '<h3 class="lib-title" id="lib-rem-h" tabindex="-1">' + esc(rm.name) + "</h3>" +
        '<p class="lib-line" role="status">' + esc(dr.total ? "Claude is drafting alt text from each picture and its slide: " + dr.done + " of " + dr.total + " back." : "Reading the pictures and their QR codes in this browser…") + "</p>" +
        '<p class="lib-hint">The report opens with every draft already in the file you download, for you to read and edit.</p>' +
        '<div class="lib-actions-row"><button type="button" class="lib-btn" data-remshow="1">Show the report now</button></div></section>';
    }
    var rep = rm.report, needs = rep.needs, pdf = rep.pdf || null;
    var item = function (n) {
      var a = rm.answers[n.id] || {};
      if (n.type === "alt") {
        var src = n.media && rm.media[n.media];
        var th = src
          ? '<img class="lib-remthumb" src="' + esc(src) + '" alt="The ' + (n.chart ? "chart" : "picture") + (n.slide ? " on slide " + n.slide : "") + ' this text describes">'
          : '<span class="lib-remthumb none" aria-hidden="true">' + esc(n.chart ? "Chart" : n.slide ? "Slide " + n.slide : "Picture") + "</span>";
        // The slide it sits on, to its left (S517), with a word to see it larger.
        var pl = planFor(rm.report, n), sv = pl ? slideSide(rm, n, pl) : { side: "", big: "" };
        return '<li class="lib-remneed" id="lib-remneed-' + esc(n.id) + '" tabindex="-1">' + sv.side + th + '<div class="lib-field"><label for="rm-' + esc(n.id) + '">' + esc(n.label) + '</label>' +
          (n.near ? '<p class="lib-hint">On the slide, ' + esc(n.near.where) + ": “" + esc(n.near.text) + "”</p>" : "") +
          (n.qr ? '<p class="lib-hint">The QR code reads ' + esc(n.qr.length > 160 ? n.qr.slice(0, 159) + "…" : n.qr) + ".</p>" : "") +
          '<textarea id="rm-' + esc(n.id) + '" data-remtext="' + esc(n.id) + '" rows="4" maxlength="400"' + (a.decorative ? " disabled" : "") + ' placeholder="Describe what it shows, or mark it decorative">' + esc(a.text || "") + "</textarea>" +
          '<label class="lib-check"><input type="checkbox" data-remdec="' + esc(n.id) + '"' + (a.decorative ? " checked" : "") + "> Decorative (a screen reader skips it)</label>" +
          (n.media && THUMB_EXT[extOf(n.media)]
            ? '<div class="lib-actions-row"><button type="button" class="lib-btn" data-remai="' + esc(n.id) + '"' + (rm.ai[n.id] === "busy" ? " disabled" : "") + ">" +
              (rm.ai[n.id] === "busy" ? "Reading the picture&hellip;" : (rm.ai[n.id] === "done" ? "Redraft from the " : "Draft from the ") + remPlace(rm)) + "</button></div>"
            : "") +
          (n.fromData ? '<p class="lib-hint">Drafted from the chart\'s own numbers.</p>' : rm.ai[n.id] === "done" ? '<p class="lib-hint">Drafted by Claude from the picture and its slide; it is in the file you download, so edit it if it misses.</p>' :
            a.fromQr ? '<p class="lib-hint">Drafted from the address the QR code reads and the words beside it.</p>' : "") +
          "</div>" + sv.big + "</li>";
      }
      // Any other item on one slide draws that slide to its left; one on several, under its words.
      var one = rep.ext === "pptx" && !n.slides && n.slide ? planAt(rep, n.slide) : null, sd = one ? slideSide(rm, n, one) : { side: "", big: "" };
      var strip = rep.ext === "pptx" && n.slides ? slideStrip(rm, n) : "";
      // A slide's empty title, a sheet left at its default name (a workbook, S514), or a
      // PDF's title (S553). A blank title box beside the slide's own words (Sam, 2026-10-29)
      // gets a draft from them, and goes off the slide so the words do not show twice.
      if (n.type === "title" || n.type === "sheet" || n.type === "doctitle") {
        return '<li class="lib-remneed" id="lib-remneed-' + esc(n.id) + '" tabindex="-1">' + sd.side + '<div class="lib-field"><label for="rm-' + esc(n.id) + '">' +
          (n.type === "doctitle" ? esc(n.label) + ": " + esc(n.text) : esc(n.text) + "; " + esc(n.ask || "type one a screen reader can announce")) + "</label>" +
          '<input id="rm-' + esc(n.id) + '" data-remtext="' + esc(n.id) + '" type="text" maxlength="' + (n.type === "sheet" ? 31 : 200) + '" value="' + esc(a.text || "") + '">' +
          (n.type === "title" ? '<label class="lib-check"><input type="checkbox" data-remoff="' + esc(n.id) + '"' + (a.off ? " checked" : "") + "> Keep the " + (n.missing ? "new " : "") + "title box just off the slide, where a screen reader still reads it" +
            (n.draft ? " (the slide\'s own words show its title)" : "") + "</label>" : "") +
          (n.type === "title" && n.draft ? '<p class="lib-hint">Drafted from the largest words in the slide\'s top half; it is in the file you download, so edit it if it misses.</p>' : "") +
          "</div>" + sd.big + "</li>";
      }
      // A contrast item shows its words both ways, on the fill they sit on (the file's own
      // colors, so these are data, not the page's palette), and offers the passing one.
      if (n.type === "contrast") {
        var swatch = function (fg, label) {
          return '<span class="lib-remswatch" style="color:#' + esc(fg) + ";background:#" + esc(n.bg) + '">' + esc(label) + "</span>";
        };
        return '<li class="lib-remneed" id="lib-remneed-' + esc(n.id) + '" tabindex="-1">' + sd.side + '<div class="lib-field"><p>' + esc(n.text) + "</p>" +
          '<p class="lib-remswatches">' + swatch(n.fg, "As it is") + swatch(n.fix, "With the fix") + "</p>" +
          '<label class="lib-check"><input type="checkbox" data-remfix="' + esc(n.id) + '"' + (a.fix ? " checked" : "") + "> Use #" + esc(n.fix) +
          " instead, the nearest color of the same hue that reads " + esc(n.fixRatio) + ":1</label></div>" + sd.big + "</li>";
      }
      // A PDF whose language is set to another tongue (S513's French TMC): English is written
      // unless the person says the words are in that language.
      if (n.type === "langfix") {
        return '<li class="lib-remneed" id="lib-remneed-' + esc(n.id) + '" tabindex="-1"><div class="lib-field"><p>' + esc(n.text) + "</p>" +
          '<label class="lib-check"><input type="checkbox" data-remfix="' + esc(n.id) + '"' + (a.fix ? " checked" : "") + "> Set it to English (United States); clear this if its words are in " + esc(n.lang) + "</label></div></li>";
      }
      // What only the file it came from can fix (a PDF's tags, its pictures' alt text, a scan's
      // text): the steps, the Library record that may hold the source, and the source file.
      if (n.type === "source") {
        var recs = n.id === "tags" && pdf ? pdfSources(rep) : [];
        var doneWords = { tags: "Done at its source, and the PDF exported again with tags", figs: "Done: the alt text is in the PDF", ocr: "Done: the text is recognized and checked" }[n.id];
        return '<li class="lib-remneed" id="lib-remneed-' + esc(n.id) + '" tabindex="-1"><div class="lib-field"><p>' + esc(n.text) + "</p>" +
          (n.steps ? '<p class="lib-line">' + esc(n.steps) + "</p>" : "") +
          (recs.length ? '<p class="lib-line">In the Library, the record that may hold its source:</p><ul>' + recs.map(function (r) {
            return "<li>" + (r.url ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.title || r.slug) + "</a>" : esc(r.title || r.slug)) +
              (r.rebuild_from ? " (rebuilt from " + esc(r.rebuild_from) + ")" : "") + "</li>";
          }).join("") + "</ul>" : "") +
          (n.ext && REMEDIABLE[n.ext] && document.getElementById("lc-file") ? '<div class="lib-actions-row"><label class="lib-pick" for="lc-file">Choose the source .' + esc(n.ext) + "</label></div>" : "") +
          (doneWords ? '<label class="lib-check"><input type="checkbox" data-remcheck="' + esc(n.id) + '"' + (rm.kept[n.id] ? " checked" : "") + "> " + doneWords + "</label>" : "") +
          "</div></li>";
      }
      // What this page leaves to a person in the program: a box to say it was checked there.
      // A slide's reading order is read here from its numbers (S518), so it can be checked here.
      return '<li class="lib-remneed" id="lib-remneed-' + esc(n.id) + '" tabindex="-1">' + sd.side + '<div class="lib-field"><p>' + esc(n.text) + "</p>" + strip +
        '<label class="lib-check"><input type="checkbox" data-remcheck="' + esc(n.id) + '"' + (rm.kept[n.id] ? " checked" : "") + "> Checked " + (n.type === "order" && strip ? "here or " : "") + "in " + esc(REM_APP[rep.ext] || "its program") + "</label></div>" + sd.big + "</li>";
    };
    // Every draft is already applied (Sam, 2026-11-02: "a full remediation without waiting
    // for confirmation on each element but then present the elements remediated ... for any
    // edits needed"): what still needs a person comes first, then what was remediated, each
    // with its field to edit. A left item's field moves it over at the next repaint.
    var left = needs.filter(function (n) { return remBy(rm, n) === "left"; }), done = needs.filter(function (n) { return remBy(rm, n) !== "left"; });
    var canGo = !(pdf && !pdf.writable);
    var list = function (arr) { return '<ul class="lib-remneeds">' + arr.map(item).join("") + "</ul>"; };
    return '<section class="lib-rem" aria-labelledby="lib-rem-h">' +
      '<div class="lib-remhead"><div>' + REM_KICKER + '<h3 class="lib-title" id="lib-rem-h" tabindex="-1">' + esc(rm.name) + "</h3></div>" +
      remNextHtml() + "</div>" +
      '<div class="lib-remprog" id="lib-remprog">' + progressInner(rm) + "</div>" +
      '<div class="lib-remcols stack"><div><h4 class="lib-remh">Fixed for you (' + rep.fixed.length + ")</h4>" +
      (rep.fixed.length ? "<ul>" + rep.fixed.map(function (f, i) { return '<li id="lib-remfix-' + i + '" tabindex="-1">' + esc(f) + "</li>"; }).join("") + "</ul>" : '<p class="lib-line">Nothing needed fixing.</p>') + "</div>" +
      "<div>" +
      (!needs.length ? '<h4 class="lib-remh">Needs you (0)</h4><p class="lib-line">Nothing. The checks this page runs all pass.</p>'
        : (left.length ? '<h4 class="lib-remh">Needs you (' + left.length + ")</h4>" + list(left) : "") +
          (done.length ? '<h4 class="lib-remh">Remediated for you, to edit as needed (' + done.length + ")</h4>" + list(done) : "")) +
      (needs.some(function (n) { return (n.type === "alt" || n.type === "sheet") && n.draft; }) ? '<p class="lib-hint">A draft comes from the ' + (rep.ext === "xlsx" ? "sheet\'s" : "slide\'s or section\'s") + ' own words and is already in the file you download; edit any that misses.</p>' : "") +
      (picNeeds().length > 1 ? '<div class="lib-actions-row"><button type="button" class="lib-btn" data-remaiall="1"' + (rm.aiAll ? " disabled" : "") + ">" + (rm.aiAll ? "Reading the pictures&hellip;" : "Redraft every picture") + "</button></div>" : "") +
      (picNeeds().length ? '<p class="lib-hint">Each draft sends one picture and its ' + remPlace(rm) + "\'s words to Claude; nothing else in the file leaves this browser. Never use it on a picture of a student\'s record.</p>" : "") +
      "</div></div>" + notesHtml(rm) +
      // The report's one filled button (#4501 piece 1): Download, or File it where a PDF cannot be written; neither once
      // the File form is open below, whose Add then finishes the step.
      '<div class="lib-actions-row">' + (canGo ? '<button type="button" class="lib-btn' + (state.form ? "" : " primary") + '" data-remgo="1"' + (state.busy ? " disabled" : "") + ">Download the remediated file</button>" : "") +
      '<button type="button" class="lib-btn' + (canGo || state.form ? "" : " primary") + '" data-remfile="1">File it in the Library</button></div>' +
      '<p class="lib-hint">' + (pdf
        ? "The title, the language and the title display are written into the PDF here; its tags, which a screen reader follows, come only from the deck or document it was exported from. The Chancellor\'s Office review still decides what is certified."
        : "Save the PDF from PowerPoint, Word or Excel with document structure tags turned on, so the fixes carry into it. The Chancellor\'s Office review still decides what is certified.") + "</p>" +
      "</section>";
  }
  // A PDF's source may be in the Library (S513): the record whose title or file name
  // matches, named on the tags item beside the export steps.
  function stemOf(s) {
    return String(s || "").split(/[?#]/)[0].split("/").pop().replace(/\.[a-z0-9]{1,5}$/i, "")
      .replace(/^\d{8}[_-]?/, "").replace(/_Remediated$/i, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  }
  function pdfSources(rep) {
    var want = [stemOf(rep.name), stemOf(rep.pdf.title)].filter(function (x) { return x.length > 3; });
    if (!want.length) return [];
    return (state.rows || []).filter(function (r) {
      if (r.retired_at) return false;
      var have = [stemOf(r.title), stemOf(r.url)].filter(Boolean);
      return have.some(function (h) { return want.indexOf(h) >= 0; });
    }).slice(0, 3);
  }
  // Progress toward a file a screen reader can follow (Sam, 2026-10-29: "a single bar
  // divided into remediation task progress ... indicate how much you've remediated and how
  // much is left for the user in each of the areas that they have to touch. And then we'll
  // use that to work on ways to automate those user inputs"). One bar, an equal part per
  // area; each part shows what the page fixed itself, what the person has done, and what
  // is left for them. A draft counts as left until a person keeps it (Keep, an edit, or
  // Decorative); a contrast fix the page applies counts as fixed while its box stays on.
  var REM_APP = { pptx: "PowerPoint", docx: "Word", xlsx: "Excel", pdf: "Acrobat" };
  // What a draft reads beside the picture (Sam, 2026-10-29: "If we say from the slide, it
  // implies that it's with the context of the slide"): its slide, section or sheet.
  function remPlace(rm) { return { pptx: "slide", docx: "section", xlsx: "sheet" }[rm && rm.report && rm.report.ext] || "slide"; }
  // The standards beside the Remediation header (Sam, 2026-10-29: "add next to the
  // Remediation header at the top the standards we are looking to comply with"): the
  // Chancellor's Office's 2025 Certificate of Website Accessibility names WCAG 2.2 AA and
  // these Government Code sections; its accessibility page names WCAG 2.1 AA, which 2.2 AA
  // includes.
  var REM_KICKER = '<p class="lib-kicker">Remediation <span class="lib-remstd">designed to meet WCAG 2.2 AA, which includes 2.1 AA, and California Government Code 7405, 11135 and 11546.7</span></p>';
  // Who an item stands with (S553): auto, the page applied its draft or fix; you, the
  // person edited it, or ticked that they checked it; left, it still has no words.
  function remBy(rm, n) {
    var a = rm.answers[n.id] || {}, words = !!(a.text || "").trim();
    if (n.type === "alt") return a.decorative || words ? (rm.edited[n.id] ? "you" : "auto") : "left";
    if (n.type === "title" || n.type === "sheet" || n.type === "doctitle") return words ? (rm.edited[n.id] ? "you" : "auto") : "left";
    if (n.type === "contrast") return a.fix ? "auto" : "left";
    if (n.type === "langfix") return a.fix ? "auto" : "you";
    return rm.kept[n.id] ? "you" : "left";
  }
  // Every check library_remediate.js runs on this kind of file, with its WCAG 2.2
  // criterion (Sam, 2026-10-29: "indicate on the bar other things that you've checked for in
  // remediation to comply with the most current standards"); one with nothing to fix passes.
  function remAreas(rm) {
    var R = window.CPL_REMEDIATE, rep = rm.report, auto = rep.auto || {};
    var list = (R && R.checksFor ? R.checksFor(rep.ext, rep) : []).concat([{ key: "other", name: "Other checks", sc: "", scName: "" }]);
    return list.map(function (c) {
      var a = { key: c.key, name: c.name, sc: c.sc, scName: c.scName, auto: auto[c.key] || 0, you: 0, left: 0 };
      rep.needs.forEach(function (n) {
        if ((R && R.checkOf ? R.checkOf(n) : "other") !== c.key) return;
        a[remBy(rm, n)]++;
      });
      a.total = a.auto + a.you + a.left;
      a.passes = !a.total;
      return a;
    }).filter(function (a) { return a.key !== "other" || a.total; });
  }
  function areaWords(a) {
    if (a.passes) return "passes";
    return [a.auto ? a.auto + " fixed" : "", a.you ? a.you + " by you" : "", a.left ? a.left + " left" : ""].filter(Boolean).join(", ") + (a.left ? "" : ", done");
  }
  // One line above the bar says it all once (Sam, 2026-10-29: "make sure none of the
  // information there is redundant ... maybe just consolidate the two"): the file's size,
  // what is left before the review, what the page fixed, what the person did, what passes.
  // Each check's words are a link to its items, and the bar's part goes there too ("make
  // sure that the bars are clickable"); a passing check has nothing to go to.
  function progressInner(rm) {
    var areas = remAreas(rm), all = 0, auto = 0, you = 0, pass = 0;
    areas.forEach(function (a) { all += a.total; auto += a.auto; you += a.you; if (a.passes) pass++; });
    var pct = function (k, a) { return a.passes ? (k === "auto" ? "100%" : "0%") : Math.round(10000 * a[k] / a.total) / 100 + "%"; };
    var name = function (a) { return a.name + (a.sc ? " (WCAG " + a.sc + ")" : ""); };
    var left = all - auto - you, plural = function (k, one, many) { return k + " " + (k === 1 ? one : many); };
    var parts = [auto ? "the page fixed " + auto : "", you ? "you have done " + you : "", pass ? plural(pass, "check passes", "checks pass") + " with nothing to fix" : ""].filter(Boolean);
    var said = parts.length > 1 ? parts.slice(0, -1).join(", ") + " and " + parts[parts.length - 1] : parts[0] || "";
    var lead = rm.report.extent + ". " + (left ? plural(left, "item is", "items are") + " left for you before the Chancellor's Office review" : "Ready for the Chancellor's Office review") +
      (said ? "; " + said : "") + ". Solid is fixed or passing, striped is yours, gray is left.";
    // The bars share row one and their words row two; on a phone the words take a line each.
    return "<p>" + esc(lead) + "</p>" +
      '<div class="lib-remsegs" role="group" aria-label="Progress by check" style="grid-template-columns:repeat(' + areas.length + ',minmax(0,1fr))">' +
      areas.map(function (a, i) {
        return '<span class="bar' + (i === 0 ? " first" : "") + (i === areas.length - 1 ? " last" : "") + '" aria-hidden="true"' + (a.passes ? "" : ' data-remgoto="' + esc(a.key) + '"') +
          '><span class="auto" style="width:' + pct("auto", a) + '"></span><span class="you" style="width:' + pct("you", a) + '"></span></span>';
      }).join("") +
      areas.map(function (a) {
        var words = esc(name(a)) + ": " + esc(areaWords(a));
        return a.passes ? '<span class="n">' + words + "</span>" : '<button type="button" class="n" data-remgoto="' + esc(a.key) + '">' + words + "</button>";
      }).join("") + "</div>";
  }
  // Where a check's link goes: its first item still left, else its first item, else the
  // line in Fixed for you that says the page fixed it.
  function remGoto(key) {
    var rm = state.rem, R = window.CPL_REMEDIATE;
    if (!rm || !rm.report || !R) return;
    var mine = rm.report.needs.filter(function (n) { return R.checkOf(n) === key; });
    var n = mine.filter(function (x) { return remBy(rm, x) === "left"; })[0] || mine[0];
    var at = n ? document.getElementById("lib-remneed-" + n.id) : rm.report.fixedAt && rm.report.fixedAt[key] != null ? document.getElementById("lib-remfix-" + rm.report.fixedAt[key]) : null;
    if (!at) return;
    if (at.scrollIntoView) at.scrollIntoView({ block: "center" });
    var field = n && (at.querySelector("textarea") || at.querySelector("input") || at.querySelector("button"));
    (field || at).focus();
  }
  // Repaints the progress without a render, so typing keeps its place.
  function paintProgress() {
    var rm = state.rem, el = document.getElementById("lib-remprog");
    if (!rm || !rm.report) return;
    if (el) el.innerHTML = progressInner(rm);
  }
  // The slide a picture sits on, drawn from the plan library_remediate.js reads (S517;
  // Sam, 2026-10-29: "It would be helpful to have a thumbnail of the ppt slide the image
  // came from sitting to the left of the image to remediate"): each shape where it sits,
  // its words at their size, its fill and its picture, and this item's picture outlined.
  // A plan is not PowerPoint's rendering (no theme fonts, effects or crops), and its
  // colors are the file's own, so they are data, as a contrast item's swatches are.
  function planFor(rep, n) {
    var sl = rep && rep.slides && n.slide ? rep.slides[n.slide - 1] : null;
    // Only a slide the picture is found on: one it has no place on would show nothing.
    return sl && sl.plan && sl.plan.shapes.some(function (r) { return r.id != null && r.id === n.shapeId; }) ? sl.plan : null;
  }
  // Every slide an item names (Sam, 2026-10-29: "Is it possible to show the slides next to
  // the problem item with these notes so the ppt doesn't need to be opened separately?"):
  // a slide's empty title, its text below AA, a chart, a slide with no title, a crowded one.
  function planAt(rep, k) {
    var sl = rep && rep.slides && k ? rep.slides[k - 1] : null;
    return sl && sl.plan ? sl.plan : null;
  }
  function slidesOf(n) { return n.slides && n.slides.length ? n.slides : n.slide ? [n.slide] : []; }
  // What the drawing outlines for an item, and what its label says about it.
  function slideLook(n) {
    var ids = n.type === "contrast" && n.runs ? n.runs.map(function (r) { return r.shapeId; }) : n.shapeId ? [n.shapeId] : [];
    var what = n.type === "alt" ? "the " + (n.chart ? "chart" : n.av || "picture") + " outlined" : n.type === "title" && !n.missing ? "its empty title box outlined" : n.type === "title" || n.type === "script" ? "" :
      n.type === "order" ? "each item numbered in the order a screen reader meets it" : n.type === "contrast" && !n.inChart ? "the text below AA outlined" :
      n.inChart || /chart/i.test(n.text || "") ? "the chart outlined" : "";
    return { hits: ids, what: what, order: n.type === "order" };
  }
  var PLAN_ALIGN = { ctr: "center", r: "right", just: "justify", dist: "justify" };
  function planHtml(pl, n, media, slide) {
    var look = slideLook(n), k = slide || n.slide, num = 0;
    var R = window.CPL_REMEDIATE, ink = function (hex) { return /^[0-9A-F]{6}$/i.test(hex || "") ? "#" + hex : ""; };
    var pct = function (v) { return Math.round(v * 10000) / 100 + "%"; };
    var at = function (r) { return "left:" + pct(r.x) + ";top:" + pct(r.y) + ";width:" + pct(r.w) + ";height:" + pct(r.h) + ";"; };
    var text = R && R._ratio && R._ratio(pl.bg, "000000") < R._ratio(pl.bg, "FFFFFF") ? "FFFFFF" : "000000";
    var out = pl.bgMedia && media[pl.bgMedia] ? '<img class="lib-remsh" alt="" src="' + esc(media[pl.bgMedia]) + '" style="left:0;top:0;width:100%;height:100%;">' : "", hit = "";
    pl.shapes.forEach(function (r) {
      var box = at(r);
      if (r.kind === "pic") out += media[r.media] ? '<img class="lib-remsh" alt="" src="' + esc(media[r.media]) + '" style="' + box + '">' : '<span class="lib-remsh lib-remobj" style="' + box + '">' + (r.av ? "Video" : "Picture") + "</span>";
      else if (r.kind !== "text" && r.kind !== "shape") out += '<span class="lib-remsh lib-remobj" style="' + box + '">' + ({ chart: "Chart", table: "Table" }[r.kind] || "Object") + "</span>";
      else {
        out += '<span class="lib-remsh lib-remtx' + (r.anchor === "ctr" ? " ctr" : r.anchor === "b" ? " b" : "") + '" style="' + box + (ink(r.fill) ? "background:" + ink(r.fill) + ";" : "") + '">' +
          (r.paras || []).map(function (p) {
            return '<span style="font-size:' + Math.round(p.sz / pl.wPt * 10000) / 100 + "cqw;color:" + (ink(p.color) || "#" + text) + ";" + (p.b ? "font-weight:700;" : "") +
              (PLAN_ALIGN[p.algn] ? "text-align:" + PLAN_ALIGN[p.algn] + ";" : "") + '">' + esc(p.t) + "</span>";
          }).join("") + "</span>";
      }
      if (r.id != null && look.hits.indexOf(r.id) >= 0) hit += '<span class="lib-remsh lib-remhit" style="' + box + '"></span>';
      // The slide's own words and pictures in the order a screen reader meets them (the
      // file's order); a picture marked decorative and a shape with no words are skipped.
      if (look.order && r.id != null && !r.dec && r.kind !== "shape") hit += '<span class="lib-remord" style="left:' + pct(r.x) + ";top:" + pct(r.y) + ';">' + (++num) + "</span>";
    });
    return '<div class="lib-remslide" role="img" aria-label="Slide ' + esc(k) + " as laid out" + (look.what ? ", " + look.what : "") + '" style="aspect-ratio:' + pl.w + " / " + pl.h + ";background:" + (ink(pl.bg) || "#" + text) + ';">' + out + hit + "</div>";
  }
  // The slide beside an item that names one, with a word to see it larger (as a picture's).
  function slideSide(rm, n, pl) {
    var big = !!rm.big[n.id];
    return {
      side: '<div class="lib-remside">' + (big ? "" : planHtml(pl, n, rm.media)) +
        '<button type="button" class="lib-remzoom" data-remzoom="' + esc(n.id) + '" aria-expanded="' + big + '">' + (big ? "Smaller slide" : "Larger slide") + "</button></div>",
      big: big ? '<div class="lib-rembig">' + planHtml(pl, n, rm.media) + "</div>" : ""
    };
  }
  // Each slide an item names, small, under its words; a slide's number shows it larger.
  function slideStrip(rm, n) {
    var list = slidesOf(n).filter(function (k) { return planAt(rm.report, k); });
    if (!list.length) return "";
    var big = rm.big[n.id];
    return '<p class="lib-hint">Choose a slide\'s number to see it larger.</p><ul class="lib-remstrip' + (n.type === "order" ? " wide" : "") + '">' + list.map(function (k) {
      return "<li>" + planHtml(planAt(rm.report, k), n, rm.media, k) +
        '<button type="button" class="lib-remzoom" data-remzoom="' + esc(n.id) + '" data-remat="' + k + '" aria-expanded="' + (big === k) + '">Slide ' + k + "</button></li>";
    }).join("") + "</ul>" + (big && planAt(rm.report, big) ? '<div class="lib-rembig">' + planHtml(planAt(rm.report, big), n, rm.media, big) + "</div>" : "");
  }
  // A QR code reads its own address (Sam, 2026-10-29: "or just read the url from it and
  // list that in the alt text"). Each picture that needs words is read here, in this
  // browser, by jsQR (jsqr.min.js, Apache 2.0, loaded on demand like jszip.min.js); one
  // that holds a code gets a draft naming where it leads, unless its words were changed.
  function pixelsOf(blob, max) {
    return new Promise(function (ok) {
      var url = URL.createObjectURL(blob), img = new Image();
      img.onload = function () {
        var k = Math.min(1, max / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        var cv = document.createElement("canvas"); cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k));
        var g = cv.getContext("2d");
        URL.revokeObjectURL(url);
        if (!g || !g.getImageData) { ok(null); return; }
        // A code drawn on a see-through ground reads as dark on white, as a phone sees it.
        g.fillStyle = "white"; g.fillRect(0, 0, cv.width, cv.height);
        g.drawImage(img, 0, 0, cv.width, cv.height);
        ok(g.getImageData(0, 0, cv.width, cv.height));
      };
      img.onerror = function () { URL.revokeObjectURL(url); ok(null); };
      img.src = url;
    });
  }
  function readQrCodes(session) {
    var rm = state.rem, list = picNeeds().filter(function (n) { return !n.chart; }), found = 0;
    if (!list.length) return Promise.resolve();
    return (window.jsQR ? Promise.resolve() : loadScript("jsqr.min.js")).then(function () {
      return list.reduce(function (p, n) {
        return p.then(function () {
          var f = session.doc.zip.file(n.media);
          if (state.rem !== rm || !window.jsQR || !f) return null;
          return f.async("uint8array").then(function (u8) { return pixelsOf(new Blob([u8], { type: THUMB_EXT[extOf(n.media)] }), 1000); }).then(function (px) {
            var code = px && window.jsQR(px.data, px.width, px.height);
            if (!code || !code.data || state.rem !== rm) return;
            n.qr = String(code.data); found++;
            var a = rm.answers[n.id] || {};
            if (!a.decorative && !rm.ai[n.id] && (a.text || "") === (n.draft || "")) rm.answers[n.id] = { text: window.CPL_REMEDIATE.qrDraft(n.qr, n.near), decorative: false, fromQr: true };
          }).catch(function () {});
        });
      }, Promise.resolve());
    }).catch(function () {}).then(function () { if (found && state.rem === rm) render(); });
  }
  // Draft from the picture (Sam, 2026-10-29: "We do a lot of MAP screenshots and hoping
  // you can decipher them and at least take a shot at alt text"): the one picture, shrunk
  // to at most 1568 pixels on its long side, goes to alt-text-draft, which asks Claude.
  function picNeeds() {
    var rm = state.rem;
    return rm && rm.report ? rm.report.needs.filter(function (n) { return n.type === "alt" && n.media && THUMB_EXT[extOf(n.media)]; }) : [];
  }
  function shrink(blob, type) {
    return new Promise(function (ok, no) {
      var url = URL.createObjectURL(blob), img = new Image();
      img.onload = function () {
        var max = 1568, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, max / Math.max(w, h));
        var cv = document.createElement("canvas"); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        var out = type === "image/jpeg" ? "image/jpeg" : "image/png";
        var data = cv.toDataURL(out, 0.9);
        ok({ type: out, b64: data.slice(data.indexOf(",") + 1) });
      };
      img.onerror = function () { URL.revokeObjectURL(url); no(new Error("This browser could not open the picture.")); };
      img.src = url;
    });
  }
  // quiet: drafting every picture as the file opens: no message per picture, and a
  // person's own words are never replaced. Resolves true when a draft came back.
  function draftFromPicture(id, quiet) {
    var rm = state.rem, n = rm && rm.report.needs.filter(function (x) { return x.id === id; })[0];
    if (!n || !n.media) return Promise.resolve(false);
    var mt = THUMB_EXT[extOf(n.media)], f = rm.session.doc.zip.file(n.media);
    if (!f || !mt) return Promise.resolve(false);
    var before = (rm.answers[id] || {}).text || "";
    rm.ai[id] = "busy"; if (!quiet) render();
    return f.async("uint8array").then(function (u8) { return shrink(new Blob([u8], { type: mt }), mt); }).then(function (img) {
      var h = { "Content-Type": "application/json", apikey: SUPABASE_ANON, Authorization: "Bearer " + SUPABASE_ANON };
      var tp = teamPhrase(); if (tp) h["x-team-pass"] = tp;
      var tok = reviewerToken(); if (tok) h.Authorization = "Bearer " + tok;
      return window.fetch(ALT_DRAFT_URL, { method: "POST", headers: h,
        body: JSON.stringify({ image: img.b64, media_type: img.type, where: n.label,
          context: (n.context || n.words || "") + (n.qr ? "\nThe QR code in the picture reads: " + n.qr : "") }) });
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (j) {
        if (!res.ok) throw new Error(j.error || "The draft did not come back (" + res.status + ").");
        if (state.rem !== rm) return false;
        var now = rm.answers[id] || {};
        if (quiet && (now.decorative || (now.text || "") !== before)) { delete rm.ai[id]; return false; }
        rm.answers[id] = j.decorative ? { text: "", decorative: true } : { text: j.alt || "", decorative: false };
        rm.ai[id] = "done"; if (!quiet) render();
        return true;
      });
    }).catch(function (e) {
      if (state.rem === rm) { delete rm.ai[id]; if (quiet) rm.lastError = e.message; else { say(e.message, true); render(); } }
      return false;
    });
  }
  // Every picture, four at a time, as the file opens (Sam, 2026-10-29: "Can you have it
  // draft from the picture as a default in the remediate process before this even opens
  // up? And then the user will be looking at what you've drafted for each of these").
  // A QR code the page read keeps its own draft, which names the address it reads.
  function draftAll(session) {
    var rm = state.rem;
    if (!rm || rm.session !== session || !rm.drafting) return Promise.resolve();
    var list = picNeeds().filter(function (n) { return !n.qr; }), next = 0, dr = rm.drafting;
    dr.total = list.length; remRefresh();
    var worker = function () {
      if (state.rem !== rm || next >= list.length) return Promise.resolve();
      var n = list[next++];
      return draftFromPicture(n.id, true).then(function (ok) { dr.done++; if (!ok) dr.failed++; if (rm.drafting) remRefresh(); return worker(); });
    };
    return Promise.all([worker(), worker(), worker(), worker()]).then(function () {
      if (state.rem !== rm) return;
      var opened = !rm.drafting;
      rm.drafting = null;
      var got = dr.total - dr.failed;
      say(dr.total ? (got ? "Claude drafted " + got + (got === 1 ? " picture" : " pictures") + " from the picture and its slide; each is in the file you download, so edit any that misses." : "") +
        (dr.failed ? " " + dr.failed + (dr.failed === 1 ? " draft" : " drafts") + " did not come back" + (rm.lastError ? " (" + rm.lastError + ")" : "") + "; those keep a draft from the " + remPlace(rm) + "'s words, and Draft from the " + remPlace(rm) + " tries again." : "") : "", !got && dr.failed > 0);
      remRefresh();
      if (!opened) { var h = document.getElementById("lib-rem-h"); if (h && h.focus) h.focus(); }
    });
  }
  // A render that keeps the writer's place: drafts arriving while a person types in a
  // field leave the cursor where it was.
  function remRefresh() {
    var a = document.activeElement, id = a && a.id, s0 = null, s1 = null;
    try { s0 = a.selectionStart; s1 = a.selectionEnd; } catch (e) { /* not a text field */ }
    render();
    var b = id && document.getElementById(id);
    if (b && b !== document.activeElement && b.focus) { b.focus(); try { if (s0 != null) b.setSelectionRange(s0, s1); } catch (e) { /* not a text field */ } }
  }
  function draftEveryPicture() {
    var rm = state.rem;
    if (!rm || rm.aiAll) return;
    rm.aiAll = true; render();
    picNeeds().reduce(function (p, n) { return p.then(function () { return draftFromPicture(n.id); }); }, Promise.resolve())
      .then(function () { if (state.rem === rm) { rm.aiAll = false; say("Drafted. Each is in the file you download, so edit any that misses."); render(); } });
  }

  // ── Speaker notes: Claude's script for each slide (S518) ───────────────────────
  // A slide's words, top to bottom, from its plan; its pictures as their alt text says.
  function slideText(rep, k) {
    var pl = planAt(rep, k);
    return pl ? pl.shapes.filter(function (r) { return r.id != null && r.kind === "text" && r.text; })
      .sort(function (a, b) { return Math.abs(a.y - b.y) > 0.03 ? a.y - b.y : a.x - b.x; }).map(function (r) { return r.text; }).join("\n") : "";
  }
  function draftScript(k, quiet) {
    var rm = state.rem;
    if (!rm || !rm.notesMode) return Promise.resolve(false);
    var rep = rm.report, sl = rep.slides[k - 1], before = rm.scripts[k] || "";
    var title = (rm.answers["t" + k] || {}).text || (sl && sl.title) || "";
    var pics = rep.needs.filter(function (n) { return n.type === "alt" && n.slide === k; }).map(function (n) { var a = rm.answers[n.id] || {}; return a.decorative ? "" : a.text || ""; }).filter(Boolean);
    rm.scriptAi[k] = "busy"; if (!quiet) remRefresh();
    var h = { "Content-Type": "application/json", apikey: SUPABASE_ANON, Authorization: "Bearer " + SUPABASE_ANON };
    var tp = teamPhrase(); if (tp) h["x-team-pass"] = tp;
    var tok = reviewerToken(); if (tok) h.Authorization = "Bearer " + tok;
    return window.fetch(SCRIPT_DRAFT_URL, { method: "POST", headers: h, body: JSON.stringify({ deck: titleFromName(rm.name), slide: k, of: rep.slides.length, title: title,
      words: slideText(rep, k), pictures: pics, notes: sl ? sl.notes : "", mode: rm.notesMode }) }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (j) {
        if (!res.ok) throw new Error(j.error || "The script did not come back (" + res.status + ").");
        if (state.rem !== rm) return false;
        // A person's own words are never replaced by a draft arriving behind them.
        if (quiet && (rm.scripts[k] || "") !== before) { rm.scriptAi[k] = "done"; return false; }
        rm.scripts[k] = j.script || ""; rm.scriptAi[k] = "done";
        remRefresh();
        return true;
      });
    }).catch(function (e) {
      if (state.rem === rm) { rm.scriptAi[k] = "failed"; rm.lastScriptError = e.message; if (!quiet) say(e.message, true); remRefresh(); }
      return false;
    });
  }
  // Every slide, four at a time, once the pictures' drafts are in (they describe the pictures).
  function draftScripts(session) {
    var rm = state.rem;
    if (!rm || rm.session !== session || !rm.notesMode) return Promise.resolve();
    var list = rm.report.slides.map(function (s) { return s.n; }), next = 0;
    var worker = function () {
      if (state.rem !== rm || next >= list.length) return Promise.resolve();
      return draftScript(list[next++], true).then(worker);
    };
    return Promise.all([worker(), worker(), worker(), worker()]).then(function () {
      if (state.rem !== rm) return;
      var failed = list.filter(function (k) { return rm.scriptAi[k] === "failed"; }).length;
      say(failed ? failed + (failed === 1 ? " slide's script" : " slides' scripts") + " did not come back" + (rm.lastScriptError ? " (" + rm.lastScriptError + ")" : "") + "; Draft the script tries again." :
        "Claude drafted each slide's script. Read each one before you download.", failed > 0);
      remRefresh();
    });
  }
  function notesHtml(rm) {
    if (!rm.notesMode) return "";
    var rep = rm.report, below = rm.notesMode === "below";
    var clipped = function (t) { return t.length > 300 ? t.slice(0, 299) + "…" : t; };
    return '<div class="lib-remnotes"><h4 class="lib-remh">Speaker notes: Claude\'s script ' + (below ? "below your notes" : "in place of your notes") + " (" + rep.slides.length + ")</h4>" +
      '<p class="lib-hint">At download each script goes into its slide\'s notes, ' + (below ? "below the notes already there" : "replacing the notes there") + ". Read each one; clear a box to leave that slide\'s notes as they are." +
      (rep.notesMaster ? "" : " This deck has no notes page layout, so a slide with no notes yet keeps none; add a note to it in PowerPoint first.") + "</p>" +
      '<ul class="lib-remneeds">' + rep.slides.map(function (sl) {
        var k = sl.n, n = { id: "n" + k, slide: k, type: "script" }, pl = planAt(rep, k), sd = pl ? slideSide(rm, n, pl) : { side: "", big: "" };
        var st = rm.scriptAi[k];
        return '<li class="lib-remneed" id="lib-remnote-' + k + '" tabindex="-1">' + sd.side + '<div class="lib-field"><label for="rs-' + k + '">Slide ' + k + (sl.title ? ", " + esc(sl.title) : "") + ": its script</label>" +
          (sl.notes ? '<p class="lib-hint">' + (below ? "Its notes now" : "The notes it replaces") + ": “" + esc(clipped(sl.notes)) + "”</p>" : "") +
          '<textarea id="rs-' + k + '" data-remscript="' + k + '" rows="5" maxlength="3000" placeholder="' + (st === "busy" || !st ? "Claude is drafting this slide\'s script…" : "Type a script, or leave it empty to keep the notes as they are") + '">' + esc(rm.scripts[k] || "") + "</textarea>" +
          '<div class="lib-actions-row"><button type="button" class="lib-btn" data-remscriptai="' + k + '"' + (st === "busy" ? " disabled" : "") + ">" +
          (st === "busy" ? "Drafting&hellip;" : st === "done" ? "Redraft the script" : "Draft the script") + "</button></div>" +
          (st === "failed" ? '<p class="lib-hint">The draft did not come back. Draft the script tries again.</p>' : "") +
          "</div>" + sd.big + "</li>";
      }).join("") + "</ul></div>";
  }

  // Writes the answers into a fresh read of the original, so pressing it twice never
  // writes a title twice, and hands the file back under the original's name.
  function remGo() {
    var rm = state.rem;
    if (!rm || !rm.buf) return;
    state.busy = true; render();
    loadRemediate().then(function (R) {
      var answers = rm.notesMode ? Object.assign({}, rm.answers, { notes: { mode: rm.notesMode, slides: rm.scripts } }) : rm.answers;
      return R.inspect(rm.buf, rm.name, remEnv()).then(function (fresh) { return R.finish(fresh, answers, "blob"); }).then(function (out) {
        state.busy = false;
        var name = R.outName(rm.name), url = URL.createObjectURL(out.file);
        var a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
        var d = out.done;
        rm.downloaded = true;
        var wrote = [d.title ? "its title" : "", d.lang ? "its language" : "", d.display ? "the title shown in place of the file name" : ""].filter(Boolean);
        var summary = rm.report.ext === "pdf" ? (wrote.length ? "Written into the PDF: " + wrote.join(", ") + "." : "Nothing needed writing into the PDF.")
          : rm.report.fixed.length + " fixes made, " + d.alt + " alt " + (d.alt === 1 ? "text" : "texts") + ", " + d.decorative + " marked decorative, " +
          (rm.report.ext === "xlsx" ? (d.sheets || 0) + (d.sheets === 1 ? " sheet" : " sheets") + " renamed." :
            d.titles + (d.titles === 1 ? " slide title" : " slide titles") + " written, " + d.colors + (d.colors === 1 ? " text color" : " text colors") + " changed" +
            (d.notes ? ", " + d.notes + (d.notes === 1 ? " slide's notes" : " slides' notes") + " given a script" : "") + ".");
        return fileRemediated(rm, name, summary);
      });
    }).catch(function (e) { state.busy = false; say(e.message, true); render(); });
  }

  // In the Library from the start (Sam, 2026-10-29: "better would be to just file it in the
  // Library by default ... there's really no reason to start a file without having it in the
  // library regardless of it's state of remediation or revision"). Remediate writes a Draft
  // record as the file opens, with no link yet (a record holds a link, and this page cannot
  // put the file in SharePoint); the same file opened again finds that record. The download
  // notes what it fixed on the record and opens the record's form for the link.
  function remKind(name) { return EXT_KIND[extOf(name)] || "document"; }
  function remFormFor(rm) {
    state.form = { title: titleFromName(rm.name), kind: remKind(rm.name) };
    state.formFor = rm.recordId || null;
  }
  function remRecord(rm) {
    if (!rm || rm.recordId || !unlocked()) return Promise.resolve();
    var name = rm.name, done = window.CPL_REMEDIATE && window.CPL_REMEDIATE.outName ? window.CPL_REMEDIATE.outName(name) : name;
    var have = (state.rows || []).filter(function (r) { return !r.retired_at && (r.file_name === name || r.file_name === done); })[0];
    if (have) {
      rm.recordId = have.id; rm.recordTitle = have.title;
      if (have.remediation) return Promise.resolve();
      // A piece already in the Library, opened for remediation for the first time.
      have.remediation = "in_remediation";
      return window.fetch(TABLE_URL + "?id=eq." + encodeURIComponent(have.id), { method: "PATCH", headers: headers({ "Content-Type": "application/json", Prefer: "return=minimal" }),
        body: JSON.stringify({ remediation: "in_remediation", updated_by: storedAuthor() || null }) }).catch(function () {});
    }
    var title = titleFromName(name);
    return window.fetch(TABLE_URL, { method: "POST", headers: headers({ "Content-Type": "application/json", Prefer: "return=representation" }), body: JSON.stringify({
      slug: slugFor(title), title: title, kind: remKind(name), status: "draft", seen_by: "team", home: "not_filed", url: null,
      made_on: today(), file_name: name, added_by: storedAuthor() || null, remediation: "in_remediation",
      note: "Remediation started in the Library on " + today() + ". Its link comes when the remediated file is in the CPLLibrary folder."
    }) }).then(function (res) {
      if (!res.ok) throw new Error("the Library record was not written (" + res.status + ")");
      return res.json();
    }).then(function (saved) {
      var row = Array.isArray(saved) ? saved[0] : saved;
      if (state.rem !== rm) return;
      rm.recordId = row && row.id ? row.id : null; rm.recordTitle = title;
      if (row && row.id) (state.rows = state.rows || []).push(row);
    }).catch(function (e) { if (state.rem === rm) rm.recordError = e.message; });
  }
  function fileRemediated(rm, name, summary) {
    var done = function (text, err) {
      remFormFor(rm);
      say("Downloaded " + name + ": " + summary + " " + text, !!err);
      render();
      var u = document.getElementById("la-url"); if (u) u.focus();
    };
    return remRecord(rm).then(function () {
      if (!rm.recordId) { done("The Library record was not written" + (rm.recordError ? " (" + rm.recordError + ")" : "") + "; file it here once the file is in the CPLLibrary folder.", true); return; }
      return write(TABLE_URL + "?id=eq." + encodeURIComponent(rm.recordId), { method: "PATCH", body: {
        file_name: name, updated_by: storedAuthor() || null, remediation: "remediated",
        note: ("Remediated in the Library on " + today() + ": " + summary + " Its link comes when the file is in the CPLLibrary folder.").slice(0, 2000)
      } }).then(function () {
        return load();
      }).then(function () {
        done("It is in the Library as a Draft, " + (rm.recordTitle || titleFromName(rm.name)) + ", with no link yet. Put the file in the CPLLibrary folder, then paste its link here.");
      }).catch(function (e) { done("The Library record was not updated (" + e.message + ").", true); });
    });
  }

  // Start runs the path the choice names: the brief for something new (with the file or
  // link as a document to work from), the filing form for a piece already made.
  function startPanel() {
    if (state.piece) { pieceStart(); return; }
    var n = document.getElementById("lc-instr"), instr = n ? n.value.trim() : "";
    var ln = document.getElementById("lc-link"), link = ln ? ln.value.trim() : "";
    if (link && (!state.pick || state.pick.link !== link)) {
      if (!/^https:\/\//.test(link)) { sayPanel("The link must start with https://."); render(); return; }
      var known = pieceByLink(link);
      if (known) { ln.value = ""; knownLink(known, link); return; }
      // A link given beside a file picked as background is a second document to work from; it never replaces the file.
      if (state.pick && state.pick.file && state.use === "background") {
        var both = (state.src.ls || []).slice();
        if (!both.some(function (x) { return x.url === link; }) && both.length < SRC_MAX) both.push({ title: (titleFromName(link) || link).slice(0, 200), url: link, text: null, added_by: storedAuthor() || null, added_on: today() });
        state.src.ls = both; ln.value = "";
      } else {
        setPick({ name: link, link: link });
        // A link with instructions beside it is something to work from (a Google Slides deck to turn into a visual), not a
        // finished piece to file; File it as is stays one click away.
        if (instr || googleLink(link)) state.use = "background";
      }
    }
    var pk = state.pick;
    var openBrief = function (src, note) { saveNew(src ? [src] : [], note || (src && isSharePoint(src.url) ? SP_INSTEAD : "")); };
    if (!pk) {
      if (!instr) { sayPanel("Drop a file, paste a link, or say in Instructions what to make."); render(); return; }
      openBrief(null); return;
    }
    // Keep the original file type (Sam, 2026-12-12: "if user wants to keep the current format and just remediate, they
    // should be able to pick keep original file type"): the file comes back in its own format, made accessible.
    var kindPick = document.getElementById("ls-kind");
    if (state.use === "background" && kindPick && kindPick.value === "keep") {
      if (pk.file && REMEDIABLE[pk.ext]) { startRemediate(pk); return; }
      sayPanel(pk.file ? whyNot(pk.ext) : "Keep the original file type works on a file you drop or choose: a deck, document, workbook or PDF.");
      render(); return;
    }
    if (state.use === "asis") {
      state.formFor = null;
      state.form = { url: pk.link || "", title: titleFromName(pk.name), kind: pk.kind };
      say(pk.file ? "A record links to its file. Put " + pk.name + " in the CPLLibrary folder, or its Drafts folder, then paste its link here." : "");
      render();
      var u = document.getElementById(pk.link ? "la-title" : "la-url"); if (u) u.focus();
      return;
    }
    if (pk.link) { openBrief({ title: titleFromName(pk.name) || pk.name.slice(0, 200), url: pk.link, text: null, added_by: storedAuthor() || null, added_on: today() }); return; }
    // The file's words go with the request, or nothing is saved (Sam, 2026-11-10: the PDF he dropped "apparently
    // didn't upload, but I wasn't aware"; the record was saved with no document and a note at the end of a long line).
    var stop = function () { state.busy = false; sayPanel(unreadWords(pk.name, pk.ext) + " Nothing was saved."); render(); var g0 = document.getElementById("lib-go"); if (g0) g0.focus(); };
    state.busy = true; say("Reading " + pk.name + "…"); render();
    readWords(pk.file).then(function (text) {
      state.busy = false;
      if (!String(text || "").trim()) { stop(); return; }
      // The file's pictures wait here and are saved with the record when Start makes it.
      state.pics.ls = [];
      readPictures(pk.file).then(function (pics) { state.pics.ls = pics; });
      openBrief({ title: (docTitle(pk.name) || pk.name).slice(0, 200), url: null, text: String(text).slice(0, SRC_TEXT_MAX), added_by: storedAuthor() || null, added_on: today() },
        "Read " + wordCount(text) + " words from " + pk.name + ".");
    }, stop);
  }

  // The names that mean the whole system, typed in For.
  function isSystemName(n) {
    var t = String(n || "").toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[^a-z' ]+/g, " ").replace(/\s+/g, " ").trim();
    return /^(the )?(california community colleges )?chancellor'?s office$/.test(t) || /^(the )?(cccco|ccc co|co|statewide|state|system|systemwide|the system)$/.test(t);
  }
  // Documents to work from on a new piece: the ones Start passes, the list under More about it, or one typed there.
  function startDocs(srcs) {
    var t = srcTyped("ls");
    return !!((srcs && srcs.length) || (state.src.ls || []).length || t.url || t.text);
  }
  // The MAP college a name maps to; with MAP's list unread, the name as typed (makePair checks it again).
  function pairCollege(name) {
    if (!name) return null;
    return state.names && state.names.length ? mapCollege(name) : name;
  }
  /* Start, for a new piece: the record is saved as Requested from the panel, with the documents given (the link or
     file picked, a piece used as background, and any under More about it), and the page takes the person to its card
     with the brief open. A visual made for a college is its record pair at once (makePair). */
  function saveNew(srcs, note) {
    var g = function (id) { var n = document.getElementById(id); return n ? n.value.trim() : ""; };
    var instr = g("lc-instr"), pk = state.pick;
    var kind = g("ls-kind") || (instr ? kindFromWords(instr) : (pk && pk.kind) || "visual");
    var f = { kind: kind, title: g("ls-title"), occasion: g("ls-occasion"), due: g("ls-due"), seen_by: g("ls-seen") || "team",
      say: instr, sources: g("ls-sources"), made_by: g("ls-madeby"), project: g("ls-project"), shape: g("ls-shape") || (pk && DECK_EXT[pk.ext] && kind === "deck" ? NOTES_BRIEF[state.notesMode || "keep"] : defaultShape(kind)), by: g("ls-by") };
    var madeFor = readFor("ls"), fp = forProblem(madeFor);
    // The system is the Chancellor's Office, never a college (Sam, 2026-12-12: "it's not for 1 college; it's for the
    // system so I picked CCCCO"): For typed under College as the CO or the system reads as Made for Chancellor's Office.
    if (madeFor.for_kind === "college" && isSystemName(madeFor.for_name)) {
      madeFor = { for_kind: "co", for_category: null, for_name: madeFor.for_name };
      state.forPick.ls = "co";
      var fk = document.getElementById("ls-forkind"); if (fk) fk.value = "co";
    }
    var focus = function (id) { render(); var n = document.getElementById(id); if (n) n.focus(); };
    if (!f.by) { sayPanel("Add your name, so the request says who asked for it."); focus("ls-by"); return; }
    // The team-only lock: a real answer, Yes or No. A new piece answers it in its sidebar, before Make the draft; a
    // college's CPL Opportunity pair is made from Start, so it answers it in Start's fold.
    var pubPick = document.querySelector('input[name="lsp-pub"]:checked');
    if (pubPick) state.startPub = pubPick.value === "yes";
    var lockOn = lockReady();
    var pairAsk = function () { if (lockOn && typeof state.startPub !== "boolean") { sayPanel("Answer " + LOCK_Q + " with Yes or No."); focus("lsp-yes"); return true; } return false; };
    var lock = lockOn && typeof state.startPub === "boolean" ? { public_allowed: state.startPub, updated_by: f.by } : { updated_by: f.by };
    if (fp) { sayPanel(fp); render(); return; }
    // A college visual is its CPL Opportunity pair only when it carries no working title of its own, or the pair's
    // own title; a piece with its own title (Foothill's Sheet Metal CPL Opportunities, 2026-11-18) is a separate piece
    // under its own slug, and never touches the pair. A separate piece asked for over a duplicate takes the same road.
    var separate = state.dupOk === "go";
    if (f.kind === "keep") { sayPanel("Keep the original file type works on a file you drop or choose: a deck, document, workbook or PDF."); focus("ls-kind"); return; }
    // The pair is for a college visual made from nothing but the data: with a document to work from (Sam's module,
    // 2026-12-12) or a name MAP does not know, it is a piece of its own, which asks for its working title.
    if (f.kind === "visual" && madeFor.for_kind === "college" && !separate && !startDocs(srcs) && pairCollege(madeFor.for_name) &&
        (!f.title || isPairTitle(f.title, madeFor.for_name))) {
      if (pairAsk()) return;
      rememberAuthor(f.by); makePair(madeFor.for_name, f.occasion, f.by, lock); return;
    }
    if (!f.title && f.kind === "visual" && madeFor.for_kind === "college" && !separate && !startDocs(srcs) && !pairCollege(madeFor.for_name)) {
      sayPanel("Pick the college from MAP's list (start typing its name) for its CPL Opportunity page and workbook, or give the piece a working title of its own.");
      focus("ls-forname"); return;
    }
    if (!f.title) { sayPanel("Add a working title."); focus("ls-title"); return; }
    if (!f.say) { sayPanel("Say in Instructions what the piece must say."); focus("lc-instr"); return; }
    var dup = separate ? null : duplicateOf(f.title, f.occasion);
    if (dup) { askDuplicate(dup); return; }
    state.dupOk = null; state.dupAsk = null;
    var have = (state.src.ls || []).slice();
    (srcs || []).forEach(function (x) { if (!have.some(function (y) { return (x.url && y.url === x.url) || (!x.url && y.title === x.title); })) have.unshift(x); });
    state.src.ls = have.slice(0, SRC_MAX);
    var srcErr = takeSource("ls", f.by);
    if (srcErr) { sayPanel(srcErr); render(); return; }
    rememberAuthor(f.by);
    var brief = { say: f.say, requested_by: f.by, requested_on: today() };
    if (f.sources) brief.sources = f.sources;
    if (f.shape) brief.shape = f.shape;
    if (f.due) brief.due = f.due;
    write(TABLE_URL, { method: "POST", body: {
      slug: slugFor(f.title), title: f.title, kind: f.kind, occasion: f.occasion || null,
      status: "requested", seen_by: f.seen_by, home: "not_filed", url: null, added_by: f.by, brief: brief,
      for_kind: madeFor.for_kind, for_category: madeFor.for_category, for_name: madeFor.for_name,
      // Made by (item 9) and Group (item 11): typed, or whoever asked for it as the maker.
      made_by: (f.made_by || f.by).slice(0, 300), project: f.project ? f.project.slice(0, 200) : null,
      sources: state.src.ls || [], updated_by: f.by
    } }).then(function (saved) {
      var row = Array.isArray(saved) ? saved[0] : saved;
      var id = row && row.id;
      if (id) state.briefShown[id] = true;
      // Start's box folds once the piece is saved, so the eye goes to its card in the sidebar (Sam, 2026-12-15).
      state.boxOpen = false;
      var held = state.pics.ls; state.pics.ls = [];
      if (id && held.length) savePictures(id, held, f.by).then(function (n) { if (n) { sayOn(id, picsWord(n) + " found in the document: Claude places each under the steps it shows."); render(); } });
      say("Requested: " + f.title + " (" + (KIND[f.kind] || f.kind) + "). " + (note ? note + " " : "") + "Set its choices in the sidebar, then press Make the draft.");
      // The panel empties for the next piece (render restores typed values, so the fields are cleared first).
      Array.prototype.forEach.call(document.querySelectorAll("[id^='ls-'], #lc-instr, #lc-link"), function (n) { if (n.tagName !== "DETAILS" && n.id !== "ls-by") n.value = n.tagName === "SELECT" ? (n.id === "ls-seen" ? "team" : "") : ""; });
      state.pick = null; state.use = null; state.useChosen = null; state.titleFill = null; state.piece = null; state.pieceUse = null; delete state.forPick.ls; state.src.ls = []; state.moreOpen = false; state.startPub = null; state.startFlags = null;
      return load().then(function () { if (id) draftOnStart(id, f.by, note); });
    }).catch(function (e) { state.busy = false; sayPanel(e.message); render(); });
  }
  // Start drafts at once (Sam, 2026-11-18: "there should be no reason to have to click on the doc in the list and
  // click draft it now in the side bar, it should just draft it once you click start and open the side bar to show
  // you the progress and result"). The piece's card opens beside the list, and its state block shows the progress
  // and then the draft or what stopped it. A piece with nothing to draft from keeps the old road: its brief.
  function draftOnStart(id, by, note) {
    var r = byId(id);
    if (!r || !isNewPiece(r) || !canDraftNew(r)) { goToBrief(id); return; }
    // Start opens the piece's sidebar at its choices and drafts nothing (Sam, 2026-12-15, the sidebar mock: "Pressing
    // Start saves the piece as Requested and opens its sidebar"); Make the draft at the sidebar's foot starts it. This
    // replaces Start drafting at once (Sam, 2026-11-18).
    if (state.view === "list") openInList(id); else state.open[id] = true;
    sayOn(id, "Requested: " + r.title + "." + (note ? " " + note : "") + " Set its choices here, then press Make the draft.");
    render();
    var first = document.getElementById("dn-asis-" + id);
    if (first) { try { first.focus({ preventScroll: true }); } catch (e0) { first.focus(); } }
  }
  function goToBrief(id) {
    var btn = document.querySelector('[data-brief="' + id + '"]');
    if (!btn) return;
    if (btn.scrollIntoView) btn.scrollIntoView({ block: "center" });
    btn.focus();
  }

  // Start on a picked piece. Revise and remediate saves the request on the record: the
  // instructions as its changes to make (whole, as a document, when they run past the column's
  // cap), the documents, and who asked. Background opens the brief with the piece as a source.
  // More changes to a ready draft (Sam, 2026-11-05: "when I clicked Ask for more changes, nothing seemed to happen").
  // A new request on a piece whose draft is ready builds on that draft and never drops it: the draft becomes the
  // request's base (based_on_draft, which library-revise-draft reads in place of the public copy; a draft known only
  // by its link, based_on_url, goes to a session), and every earlier draft stays listed under regen.earlier.
  function moreRegen(r, by) {
    var g = r.regen || {}, out = { requested_at: new Date().toISOString(), requested_by: by, publish: "show" };
    // A new request keeps the record's two choices, so a redraft drafts with them as the first draft did.
    if (typeof g.quiz === "boolean") out.quiz = g.quiz;
    if (typeof g.as_written === "boolean") out.as_written = g.as_written;
    if (regenState(r) !== "ready" && !g.based_on_draft && !g.based_on_url) return out;
    var base = regenState(r) === "ready" ? { draft_id: g.draft_id || null, draft_url: g.draft_url || null } : { draft_id: g.based_on_draft || null, draft_url: g.based_on_url || null };
    if (base.draft_id) out.based_on_draft = base.draft_id; else if (base.draft_url) out.based_on_url = base.draft_url;
    out.earlier = (Array.isArray(g.earlier) ? g.earlier : []).slice(-9);
    if (regenState(r) === "ready") {
      out.earlier.push({ draft_id: base.draft_id, draft_url: base.draft_url, ready_at: g.ready_at || null, requested_by: g.requested_by || null,
        note: r.refresh_note ? String(r.refresh_note).slice(0, NOTE_MAX) : null,
        documents: sourceList(r).map(function (x) { return String(x.title || "").slice(0, 200); }).slice(0, SRC_MAX) });
    }
    return out;
  }
  function pieceStart() {
    var r = byId(state.piece);
    if (!r) { clearPiece(); render(); return; }
    var g = function (id) { var n = document.getElementById(id); return n ? n.value.trim() : ""; };
    var instr = g("lc-instr"), link = g("lc-link"), by = storedAuthor() || g("lc-by"), on = today();
    if (link && !/^https:\/\//.test(link)) { say("The link must start with https://.", true); render(); return; }
    var list = (state.src.pc || []).slice();
    if (link) list.push({ title: (titleFromName(link) || link).slice(0, 200), url: link, text: null, added_by: by || null, added_on: on });
    if (state.pieceUse === "background") {
      var kind = instr ? kindFromWords(instr) : (r.kind || "visual");
      var own = r.url ? [{ title: r.title.slice(0, 200), url: r.url, text: null, added_by: by || null, added_on: on }] : [];
      void kind;
      saveNew(own.concat(list));
      return;
    }
    if (!by) { say("Add your name, so the request says who asked.", true); render(); var bn = document.getElementById("lc-by"); if (bn) bn.focus(); return; }
    var note = instr;
    if (note.length > NOTE_MAX) {
      list.push({ title: "Instructions from " + by + ", " + fmtDate(on), url: null, text: note.slice(0, SRC_TEXT_MAX), added_by: by, added_on: on });
      note = note.slice(0, NOTE_MAX - 80).replace(/\s+\S*$/, "") + "\u2026 The whole instructions are under Documents to work from.";
    }
    if (list.length > SRC_MAX) { say("A record holds up to " + SRC_MAX + " documents. Remove one first.", true); render(); return; }
    if (JSON.stringify(list).length > SRC_BYTES_MAX) { say("The documents together run past what a record holds. Remove one, or paste the part the piece needs into Instructions.", true); render(); return; }
    rememberAuthor(by);
    var id = r.id, name = r.title;
    var body = { refresh_note: note || null, sources: list, regen: moreRegen(r, by), updated_by: by };
    write(TABLE_URL + "?id=eq." + encodeURIComponent(id), { method: "PATCH", body: body }).then(function () {
      say(sharePointOnly(Object.assign({}, r, { sources: list }))
        ? "Requested. " + SP_INSTEAD + " Pick " + name + " there, and the next scheduled run rebuilds it."
        : draftsHere(Object.assign({}, r, body))
        ? "Requested. Press Make the draft on " + name + "'s card, and Claude makes the draft right here; a bar shows the time left."
        : "Requested. The next scheduled run rebuilds " + name + " from its source, your instructions and the documents, checks its accessibility, and puts the draft on its card. Other ways to make it, on the card, starts it in a session now.");
      clearPiece();
      ["lc-instr", "lc-link"].forEach(function (x) { var n = document.getElementById(x); if (n) n.value = ""; });
      return load().then(function () { goToRequest(id); });
    }).catch(function (e) { state.busy = false; say(e.message, true); render(); });
  }

  // The request's two choices asked at Start (Sam, 2026-12-15: "these need to be choices made before clicking start"),
  // beside Can it go in the Public Library?, so the draft that starts on Start already has them. They go on the record's
  // brief (savedFlags reads brief.quiz and brief.as_written) and into state.reqFlags for the draft Start begins.
  /* A new piece's fields, in the panel itself (Sam, 2026-11-06: "it opens up a secondary view and process after clicking
     start. need to simplify and clean this up"): the working title and who asks, with the rest of what the old second
     form asked folded under More about it, every field optional. Start saves the record; nothing opens after it. */
  function newFields() {
    var f = state.newMore || {};
    // Start asks only for the file, the working title, the name and the instructions (Sam, 2026-12-15, the sidebar mock):
    // every other choice is in the new piece's sidebar, above Make the draft. One fold stays: a college's CPL
    // Opportunity page and workbook, made from MAP's data with no document, which is made from Start itself.
    return '<div class="lib-grid">' +
      '<div class="lib-field wide"><label for="ls-title">Working title</label><input id="ls-title" type="text" required placeholder="What colleges can expect from the 2026-27 funding" value="' + esc(state.titleFill || "") + '"></div>' +
      '<div class="lib-field"><label for="ls-by">Your name</label><input id="ls-by" type="text" required value="' + esc(storedAuthor()) + '"></div>' +
      // A dropped file keeps Kind at Start: Keep the original file type remediates the file here, in this browser.
      (state.pick && state.pick.file ? '<div class="lib-field"><label for="ls-kind">Kind</label><select id="ls-kind">' + opt("", "From the instructions", f.kind) +
        opt("visual", "Visual (a page opened in a browser)", f.kind) + opt("deck", "Deck", f.kind) + opt("spreadsheet", "Spreadsheet", f.kind) + opt("film", "Video", f.kind) +
        opt("document", "Document (Word, PDF)", f.kind) + opt("keep", "Keep the original file type", f.kind) + "</select></div>" : "") + "</div>" +
      (state.pick ? "" : '<details class="lib-more" id="ls-more"' + (state.moreOpen || state.forPick.ls ? " open" : "") + '><summary>A college\'s CPL Opportunity page (no document)</summary>' +
        '<p class="lib-hint">Pick A specific college and its name from MAP\'s list, and leave the working title empty: Start makes its CPL Opportunity page and workbook from MAP\'s data.</p>' +
        '<div class="lib-grid">' + forFields("ls", {}) + '<div class="lib-field"><label for="ls-occasion">Occasion</label><input id="ls-occasion" type="text" placeholder="CSM meeting"></div></div>' + startLockHtml() + "</details>");
  }

  // Copy the request, beside Edit on any record with changes to make; once
  // pressed, the paste shows under the card for a reader to select by hand.
  // After a request saves, the page takes the person to the piece they asked about (S554; Sam,
  // 2026-11-02: "had to scroll down the list to find what I was working on"), its Copy the
  // request focused, so the next step is the one under the cursor.
  function goToRequest(id) {
    var btn = document.querySelector('[data-draftnowform="' + id + '"] button[type="submit"]') || document.querySelector('[data-request="' + id + '"]');
    if (!btn) return;
    if (btn.scrollIntoView) btn.scrollIntoView({ block: "center" });
    btn.focus();
  }
  function requestBtn(r) {
    return '<button type="button" class="lib-btn primary" data-request="' + esc(r.id) + '">' +
      (state.requestShown[r.id] ? "Copy again" : "Copy the request") + "</button>";
  }
  function requestBox(r) {
    if ((!r.refresh_note && !regenState(r)) || !state.requestShown[r.id]) return "";
    return '<label class="lib-vh" for="lib-r-' + esc(r.id) + '">The request to paste into a new session</label>' +
      '<textarea class="lib-brief" id="lib-r-' + esc(r.id) + '" readonly>' + esc(requestText(r)) + "</textarea>";
  }

  function devItem(r) {
    if (inBar(r)) return compactCard(r, "lib-devitem");
    var b = r.brief || {};
    var at = STEPS.indexOf(r.status);
    var steps = STEPS.map(function (k, i) {
      return '<li class="' + (i < at ? "done" : i === at ? "now" : "") + '"' + (i === at ? ' aria-current="step"' : "") + ">" + STATUS[k] + "</li>";
    }).join("");
    var kicker = [KIND[r.kind] || r.kind, "seen by " + seenWord(r)];
    if (b.due) kicker.push("needed " + b.due.charAt(0).toLowerCase() + b.due.slice(1));
    var shown = !!state.briefShown[r.id];
    var acts = '<button type="button" class="lib-btn primary" data-brief="' + esc(r.id) + '">' + (shown ? "Copy again" : "Copy the brief") + "</button>";
    // File it is the step the brief's paste names: it links the draft and moves the piece to Draft.
    // Open the draft opens the newest draft (items 1 and 2), never the page a newer draft has passed.
    var dn = newestDraft(r);
    acts += dn && !dn.page ? openDraftWord(r)
      : r.url ? '<a class="lib-btn" href="' + esc(r.url) + '" target="_blank" rel="noopener">Open the page</a>'
      : '<button type="button" class="lib-btn" data-file="' + esc(r.id) + '">File it</button>';
    acts += '<button type="button" class="lib-btn" data-edittop="' + esc(r.id) + '">Edit record</button>' + barOpenWord(r);
    if (r.status === "requested" && r.refresh_note) acts += requestBtn(r);
    return '<article class="lib-devitem" aria-labelledby="lib-t-' + esc(r.id) + '"><div>' +
      '<p class="lib-kicker">' + esc(kicker.join(" · ")) + "</p>" +
      '<h3 class="lib-title" id="lib-t-' + esc(r.id) + '">' + esc(r.title) + "</h3>" +
      (b.say ? "<p>" + esc(b.say) + "</p>" : "") +
      (r.occasion ? '<p class="lib-line">' + esc(r.occasion) + "</p>" : "") +
      '<ol class="lib-steps" aria-label="Where this piece stands">' + steps + "</ol>" +
      (shown ? '<label class="lib-vh" for="lib-b-' + esc(r.id) + '">The brief to paste into a new session</label><textarea class="lib-brief" id="lib-b-' + esc(r.id) + '" readonly>' + esc(briefText(r)) + "</textarea>" : "") +
      (r.refresh_note && r.status === "requested" ? '<p class="lib-line"><b>Changes to make:</b> ' + esc(r.refresh_note) + "</p>" : "") +
      stateBlock(r) +
      (state.edit === r.id ? editForm(r) : "") +
      (sourceList(r).length ? '<div class="lib-line"><b>Documents to work from:</b> ' + srcListHtml(sourceList(r)) + "</div>" : "") +
      regenBox(r) + requestBox(r) +
      '</div><div class="lib-acts">' + acts + "</div>" +
      "</article>";
  }

  function devHtml(rows) {
    var dev = rows.filter(isDev);
    if (!dev.length) return "";
    dev.sort(function (a, b) { return String(b.created_at || "").localeCompare(String(a.created_at || "")); });
    return '<section class="lib-dev" aria-labelledby="lib-dev-h"><div class="lib-ghead"><h2 class="lib-h" id="lib-dev-h">In development</h2><span class="count">' +
      dev.length + (dev.length === 1 ? " piece" : " pieces") + "</span></div>" + dev.map(devItem).join("") + "</section>";
  }

  function registerRows(rows) { return rows.filter(function (r) { return !isDev(r); }); }
  // List and Cards agree (Sam's mock, 2026-12-02): both count every piece, one per record. The Cards list each piece on
  // its own card with Grouped with as metadata; pieces that share a name no longer fold into one card.
  function countLine(all) {
    var rows = (all || []).filter(function (r) { return !r.retired_at; });
    var shown = registerRows(rows).filter(matches).length + rows.filter(isDev).length;
    return shown === rows.length ? rows.length + (rows.length === 1 ? " piece" : " pieces")
      : "Showing " + shown + " of " + rows.length + " pieces";
  }
  // ── The List view (commons_list.js) ──────────────────────────────────────────────────────────
  // One filter (Sam's mock, 2026-12-02: "one filter, and a count"): the workflow states and the public listing first,
  // then the words the List carried before.
  var LIST_FILTERS = [["", "All pieces"], ["st:draft", "Draft"], ["st:approved", "Approved"], ["public", "In the Public Library"],
    ["ready", "Draft to review"], ["asked", "Changes asked"], ["replacing", "Replacing"],
    ["dev", "In development"], ["not_filed", "Not filed"], ["public_unset", "No audience set"], ["kb_note", "No KB note"],
    ["in_remediation", "In remediation"], ["remediated", "Remediated"], ["template", "Templates"]];
  function standsWord(r) {
    var rs = regenState(r);
    // A requested piece whose draft is back reads Draft to review, as its tracker does (Sam, 2026-12-15: Status said
    // Requested under a tracker at Review).
    if (rs === "ready") return "Draft to review";
    if (r.status === "requested") return "Requested";
    if (rs === "approved") return "Replacing the public copy";
    // Who is doing what (mock 2 note 6): a piece the page drafts waits on a press; any other is drafted by COBI's run.
    if (rs === "waiting") return draftsHere(r) ? (draftWord(r) === REVISE ? "Changes asked. Press Revise to make the new draft." : "Changes asked. Make the new draft.") : "Changes asked. COBI is making the new draft.";
    if (r.refresh_note) return "Changes to make";
    if (r.remediation === "in_remediation") return "In remediation";
    if (r.remediation === "remediated" && !r.url) return "Remediated; file it";
    if (r.home === "not_filed") return "Not filed";
    return "";
  }
  function listRowsAll() {
    return (state.rows || []).filter(function (r) { return !r.retired_at && inOrg(r); });
  }
  function kindWord(r) { return KIND[r.kind] || r.kind || ""; }
  // Grouped with (Sam, 2026-12-02): the free-text cpl_library.project, or None.
  function groupedWord(r) { return r && r.project && String(r.project).trim() ? String(r.project).trim() : "None"; }
  // Public is a tag on the title, never a Status value (Sam, 2026-12-02).
  // The Team Library mock (2026-12-11): every title carries its tag, In the Public Library or Team only.
  function publicTag(r) { return r ? '<span class="lib-pubtag' + (r.public_listed ? ' on">In the Public Library' : '">Team only') + "</span>" : ""; }
  // The list as three columns (the Team Library mock, Sam, 2026-12-13): Piece, Status and Next step. It replaces the six
  // columns of 2026-12-02 (Title, Group, Kind, Made for, Status, Updated), whose last columns were cut off beside the open
  // sidebar (#4761). Kind and Group read on the piece's own line under its title. Status is the step of the four-step
  // tracker (trackStep, the one mapping the sidebar's tracker reads) and sorts in workflow order, Requested to Public.
  // Last edited (Sam, 2026-12-14: "make it so I can sort for most recent (by date last edited) items in the list"): the
  // date the record last changed (modified(): updated_at, else made_on, else created_at); its first press sorts newest
  // first (firstDir), a second oldest first. A piece with no date sorts last either way.
  // The widths sum to 50, so the List's floor (12px a unit, commons_list.js) is 600px: beside the open sidebar at a
  // desktop width the table fits its column, and only a narrower column scrolls it inside its own box.
  function listCols() {
    return [
      // The title opens the newest draft (Sam, 2026-12-12, item 2): a button, an underlined word at rest.
      { h: "Piece", w: 22, v: function (r) { return r.title; }, cell: function (r) { return [titleButton(r)]; } },
      { h: "Status", w: 8, v: function (r) { return TRACK[trackStep(r)]; }, sortBy: trackStep },
      { h: "Next step", w: 13, v: nextStepWord, cell: function (r) { return nextStepCell(r); } },
      { h: "Last edited", w: 7, v: function (r) { return fmtDate(modified(r)); }, sortBy: updatedAt, firstDir: -1, sortWords: { asc: "oldest first", desc: "newest first" } }
    ];
  }
  // The next step, in words, for the step a piece is at; what the piece itself says (changes asked, in remediation, not
  // filed) comes first.
  function nextStepWord(r) {
    var stands = standsWord(r), at = trackStep(r);
    if (regenState(r) === "waiting" && !draftsHere(r)) return "Wait for the new draft";
    if (stands && stands !== "Requested" && stands !== "Draft to review") return stands;
    if (at === 0) return "Make the draft";
    if (at === 1) return "Drafting now";
    if (at === 2) return "Review the draft";
    if (r.public_listed) return topicsOf(r).length ? "Nothing needed" : "Add tags";
    if (teamOnly(r)) return "Nothing needed; team only";
    return canPublishNow(r) ? "Publish to the Public Library" : "Nothing needed";
  }
  // The cell: the step in words, then the row's own words (Open; Publish or Take off the Public Library; Replace file).
  function nextStepCell(r) {
    var w = document.createElement("span");
    w.className = "lib-nextw";
    w.textContent = nextStepWord(r);
    var d = document.createElement("div");
    d.className = "lib-rowacts";
    d.innerHTML = rowWords(r, true);
    return [w, d];
  }
  function kindLine(r) { return [kindWord(r), r.project && String(r.project).trim() ? String(r.project).trim() : ""].filter(Boolean).join(" \u00b7 "); }
  function updatedAt(r) { var x = Date.parse(modified(r)); return isFinite(x) ? x : null; }
  function titleWhat(r) {
    var n = newestDraft(r);
    return n && !n.page ? "opens its newest draft" : n ? "opens its page" : "opens its details";
  }
  function titleButton(r) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "lib-word lib-tbtn"; b.setAttribute("data-titleopen", r.id); b.id = "libl-tb-" + r.id;
    b.textContent = r.title;
    var vh = document.createElement("span"); vh.className = "lib-vh"; vh.textContent = ": " + titleWhat(r);
    b.appendChild(vh);
    return b;
  }
  function listPass(r, L) {
    var f = L.f, rs = regenState(r);
    // The status chip pressed above the list (a step of TRACK), beside whatever More filters names.
    if (state.chip != null && trackStep(r) !== state.chip) return false;
    if (!f) return true;
    if (f.indexOf("st:") === 0) return r.status === f.slice(3);
    if (f === "ready") return rs === "ready";
    if (f === "asked") return rs === "waiting" || (!rs && !!r.refresh_note);
    if (f === "replacing") return rs === "approved";
    if (f === "dev") return isDev(r);
    if (f === "public") return !!r.public_listed;
    if (f === "template") return !!r.template;
    return flagsOf(r).indexOf(f) >= 0;
  }
  // The piece's record inside the bottom bar: its state, its next step and its Details. The bar's head carries Open
  // full page and Copy link, and its words carry Publish, so the record keeps File it and the brief.
  // The status a piece shows in its sidebar: one line, in step with the tracker above it.
  function statusLine(r) {
    if (trackStep(r) === 1) return "Drafting";
    return standsWord(r) || statusWord(r);
  }
  // One fact a line (mock 2 note 7, Sam's answer of 2026-12-15): a label and its value share one typeface, size and
  // color, the label column the same width in every group.
  function fact(label, html) { return "<dt>" + label + " </dt><dd>" + html + "</dd>"; }
  // Shared drive (mock 2 note 8, Sam's answer): the copy on the team's drive, or No copy yet. The words Save a copy to a
  // shared drive open what File it opened (paste the link of the copy), and show only where File it showed; the folder
  // chooser (note 16) waits on a drive connection COBI does not have yet.
  function driveFact(r) {
    var has = r.home === "drive" && /^https:\/\//.test(r.url || "");
    var val = has ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(homeOf(r).label) + "</a>" : "No copy yet";
    var can = !(r.url || draftsOnCard(r));
    // The words are the control (note 8: "Press the words"): where the piece can be filed, No copy yet is underlined and
    // opens what File it opened; elsewhere it is plain.
    if (!has && can) val = '<button type="button" class="lib-word lib-drivebtn" data-file="' + esc(r.id) + '"' + (state.busy ? " disabled" : "") + ' aria-label="No copy yet. Save a copy to a shared drive: ' + esc(r.title) + '">No copy yet</button>';
    return fact("Shared drive:", val +
      '<span class="lib-copyslot" id="lib-c-' + esc(r.id) + '"></span>');
  }
  function panelCard(r, noState) {
    // The sidebar (mock 2, Sam's answers of 2026-12-15): the tracker and one Status line; then one fact a line (Kind,
    // Group, Made for, Last edited, Version, Size, Shared drive); then the form. No section labels: a thin line
    // separates the groups (note 11). Seen by is edited in the form, so no chip repeats it; the Public Library tag on
    // the title says what the chip said; the brief is for a piece with no draft yet.
    var size = sizeWord(r), fl = cardFlags(r).filter(function (f) { return f !== "not_filed"; }), rs = regenState(r);
    var words = "";
    if (r.status === "requested" && trackStep(r) < 2 && rs !== "ready") words += word("data-brief", r.id, state.briefShown[r.id] ? "Copied. Copy again" : "Copy the brief", true);
    // Revise (Sam, 2026-12-15: "repurposing the Start or Make the draft button into a Revise button once the draft has
    // been created"): while the draft is open under the list, its next steps sit there, so the sidebar keeps the one
    // filled button that opens What to change for the draft.
    // Every redrafting choice sits here too (Sam, 2026-12-15: "move all the redrafting choices into the sidebar"): the
    // quiz and words boxes, Add a document, Change what you asked, Edit text and the What to change box. While the
    // draft's text is being edited the sidebar offers no second way to change it.
    var revise = noState && !editingDraft(state.bar && state.bar.draft) ? stateBlock(r, "side") : "";
    var ver = r.version ? (/^\d+$/.test(r.version) ? "Version " + r.version : r.version) : "";
    var madeFor = r.for_kind ? forKindWord(r) + (r.for_name ? ", " + r.for_name : "") : "Not set";
    var facts = fact("Kind:", esc(kindWord(r) || "Not set")) + fact("Group:", esc(groupedWord(r))) + fact("Made for:", esc(madeFor)) +
      (modified(r) ? fact("Last edited:", esc(fmtDate(modified(r).slice(0, 10)))) : "") + (ver ? fact("Version:", esc(ver)) : "") +
      (size ? fact("Size:", esc(size)) : "") + driveFact(r);
    // The bar's head names the piece; this heading carries the outline (h2 the tab, h3 the piece, h4 its parts).
    return '<div class="lib-pcard" id="lib-t-' + esc(r.id) + '"><h3 class="lib-vh">' + esc(r.title) + "</h3>" +
      '<dl class="lib-facts lib-status">' + fact("Status:", esc(statusLine(r))) + "</dl>" + revise +
      '<div class="lib-grp">' + (r.summary ? '<p class="lib-summary">' + esc(r.summary) + "</p>" : "") +
      '<dl class="lib-facts">' + facts + "</dl>" + waitLine(r) +
      (fl.length ? '<ul class="lib-flags" aria-label="Needs attention">' + fl.map(function (f) { return "<li>" + esc(flagText(f, r)) + "</li>"; }).join("") + "</ul>" : "") +
      (words ? '<div class="lib-next">' + words + "</div>" : "") +
      (r.status === "requested" && state.briefShown[r.id] ? '<label class="lib-vh" for="lib-b-' + esc(r.id) + '">The brief to paste into a new session</label><textarea class="lib-brief" id="lib-b-' + esc(r.id) + '" readonly>' + esc(briefText(r)) + "</textarea>" : "") +
      "</div>" +
      // While the draft is open under the list, its next steps sit under it there (the Team Library mock, 2026-12-13).
      (noState ? "" : stateBlock(r)) +
      '<div class="lib-details" id="lib-d-' + esc(r.id) + '">' + detailsSection(r) + "</div></div>";
  }
  // ── One Details section (the Team Library mock, 2026-12-11) ──
  // Details and Edit details in one: the fields Edit details changed are edited in place, and Save and Cancel (with Your
  // name, so the history says who changed it) appear only once a field differs from the record. Save writes through
  // submitEdit's PATCH, as Edit details did; the keywords Sierra finds it by write through cpl_library_set_public(), the
  // one path the database takes for a public field (its guard refuses any other), keeping the piece's listing as it is.
  function kwDraft(r) {
    if (!state.kw || state.kw.id !== r.id) state.kw = { id: r.id, list: tagSort(topicsOf(r)) };
    return state.kw.list;
  }
  function kwEditorHtml(r) {
    var list = kwDraft(r);
    return list.length ? '<ul class="lib-kwchips edit" id="le-kwlist" aria-label="Tags on this piece">' + list.map(function (k, n) {
      return "<li><span>" + esc(k) + '</span><button type="button" class="lib-word" data-kwdel="' + n + '">Remove<span class="lib-vh"> ' + esc(k) + "</span></button></li>";
    }).join("") + "</ul>" : "";
  }
  function detRow(label, forId, html, wide, cls) {
    return '<div class="lib-detrow' + (wide ? " wide" : "") + (cls ? " " + cls : "") + '"><dt>' + (forId ? '<label for="' + forId + '">' + label + "</label>" : label) + "</dt><dd>" + html + "</dd></div>";
  }
  function detailsSection(r) {
    var ask = state.retireAsk === r.id;
    var sel = function (id, opts, cur) { return '<select id="' + id + '">' + opts.map(function (o) { return opt(o[0], o[1], cur); }).join("") + "</select>"; };
    // The form, no group headings, in the mock's order (Sam, 2026-12-13): Seen by; Made specifically for; Part of a set of
    // documents; the tag box; Made by. Then Status, the file's link and Template, which the record still needs. The
    // Knowledge Base choice is gone from the form (the record keeps whatever it holds).
    var fields =
      // Mock 2 (Sam's answers, 2026-12-15): labels in sentence case, one look with their values; the Public Library
      // question on one line with its answer and the word that changes it (note 10); a thin line, never a section
      // label, between the groups (note 11); the box that sets the record's status is Record status (note 12).
      detRow("Seen by:", "le-seen", '<select id="le-seen">' + seenOptions(r.seen_by || "", "Not set") + "</select>") +
      (lockReady() ? detRow(LOCK_Q, null, lockCtl(r), false, "lib-oneline") : "") +
      '<div class="lib-detrow lib-detfor"><dt class="lib-vh">Who it is made specifically for</dt><dd>' + forFields("le", r, "Made specifically for:") + "</dd></div>" +
      detRow("Part of a set of documents:", "le-project", groupInput("le", r.project || "", true), false, "lib-grpstart") +
      detRow("Tags:", "le-kwadd",
        '<span class="lib-kwline"><input id="le-kwadd" type="text" autocomplete="off" maxlength="' + KW_BOX_MAX + '" placeholder="Type a tag, then press Add" aria-describedby="le-kw-h">' +
        // An Add word beside the box (Sam, 2026-12-15: "it wasn't clear that i should do that. need an add button").
        '<button type="button" class="lib-word lib-kwaddbtn" data-kwaddbtn="1">Add</button></span>' +
        '<span class="lib-hint" id="le-kw-h">A tag helps Sierra and the team find it. Add, Enter or a comma adds it. Up to ' + KW_MAX + " tags. Sierra also matches the title and whom it was made for.</span>" +
        '<div id="le-kw">' + kwEditorHtml(r) + "</div>" +
        '<div id="le-kwpick">' + kwPickHtml(r) + "</div>", true) +
      detRow("Made by:", "le-madeby", madeByInput("le", r.made_by || "")) +
      detRow("Record status:", "le-status", sel("le-status", [["", "Not set"], ["requested", "Requested"], ["draft", "Draft"], ["approved", "Approved"], ["presented", "Presented"]], r.status || ""), false, "lib-grpstart") +
      // Link to the file (Sam, 2026-12-12, item 15): a piece Claude drafts on its card takes its address when it is
      // published, so it shows no box; a piece made elsewhere keeps the box.
      (r.url
        ? detRow("Link to the file:", "le-url", '<input id="le-url" type="url" readonly aria-describedby="le-url-h" value="' + esc(r.url) + '"><span class="lib-hint" id="le-url-h">' + esc(RW("edit_link_note")) + "</span>", true)
        : draftsOnCard(r) ? ""
        : detRow("Link to the file:", "le-url", '<input id="le-url" type="url" value="" placeholder="https://studentrcc.sharepoint.com/...">', true)) +
      (publishingReady() ? '<div class="lib-detrow wide lib-dettpl"><dt class="lib-vh">Template</dt><dd>' + templateFields("le", r) + "</dd></div>" : "");
    var acts = (r.public_listed ? barWord("data-bartakeoff", r.id, "Take off the Public Library", ": " + r.title) : canPublishNow(r) ? barWord("data-barpub", r.id, "Publish", r.title) : "") +
      (canReplace(r) ? barWord("data-barrep", r.id, "Replace with a new version", "of " + r.title) : "") +
      word("data-fromit", r.id, "Start something new from it") +
      (ask ? '<span>' + esc(deleteAsk(r)) + '</span>' + barWord("data-retireyes", r.id, "Delete", r.title) + barWord("data-retireno", "1", "Keep it")
        : barWord("data-retire", r.id, "Delete", r.title));
    return '<form class="lib-detform" id="le-form" data-editform="' + esc(r.id) + '" novalidate><dl class="lib-dets">' + fields + "</dl></form>" +
      '<div class="lib-bwords lib-detacts">' + acts + "</div>" + '<div class="lib-recgrp">' + detailsList(r, true) + "</div>";
  }
  // Save and Cancel sit in the sidebar's bottom row, outside the scroller, so they stay in sight; they show only once a
  // field differs from the record (mock 2 note 13). They belong to the form by its id.
  function detFootHtml(r) {
    return '<div class="lib-dirty lib-sfoot" id="le-dirty" hidden><div class="lib-field"><label for="le-by">Your name</label><input id="le-by" form="le-form" type="text" required autocomplete="name" value="' + esc(storedAuthor()) + '"></div>' +
      '<div class="lib-bwords"><button type="submit" form="le-form" class="lib-btn primary" id="le-save"' + (state.busy ? " disabled" : "") + ">Save</button>" + barWord("data-detcancel", r.id, "Cancel") +
      '<span class="lib-hint">Each change keeps the record as it was in the history, so it can be undone.</span></div></div>';
  }
  // Save and Cancel show only once a Details field differs from the record (Your name and the keyword box aside).
  function detDirty() {
    var form = document.querySelector("form.lib-detform"), r = form && byId(form.getAttribute("data-editform"));
    if (!r) return false;
    var kwNow = kwDraft(r).join("\u0001") !== tagSort(topicsOf(r)).join("\u0001");
    return kwNow || Array.prototype.some.call(form.querySelectorAll("input:not(#le-by):not(#le-kwadd),select"), function (n) {
      if (n.readOnly) return false;
      return n.type === "checkbox" ? n.checked !== n.defaultChecked : n.tagName === "SELECT" ? !(n.options[n.selectedIndex] || {}).defaultSelected : n.value !== n.defaultValue;
    });
  }
  function paintDirty() {
    var d = document.getElementById("le-dirty");
    if (d) d.hidden = !detDirty();
  }
  // A keyword typed, or several separated by commas or semicolons; each is added once, up to KW_MAX.
  // A tag another piece already uses keeps that piece's spelling (the Team Library mock, 2026-12-13: "an existing
  // spelling wins"), matched without regard to case; the piece's tags read in alphabetical order.
  function tagSort(list) { return list.sort(function (a, b) { return a.localeCompare(b, "en", { sensitivity: "base" }); }); }
  function kwAddWords(r, text) {
    var list = kwDraft(r), known = {};
    (state.rows || []).forEach(function (x) {
      if (!x || x.id === r.id || x.retired_at) return;
      topicsOf(x).forEach(function (k) { var t = String(k).trim().replace(/\s+/g, " "); if (t && !known[t.toLowerCase()]) known[t.toLowerCase()] = t; });
    });
    String(text || "").split(/[,;\n]/).forEach(function (w) {
      var v = w.trim().replace(/\s+/g, " ").slice(0, KW_ONE_MAX);
      if (v && known[v.toLowerCase()]) v = known[v.toLowerCase()];
      var have = list.some(function (x) { return x.toLowerCase() === v.toLowerCase(); });
      if (v && !have && list.length < KW_MAX) list.push(v);
    });
    tagSort(list);
  }
  function kwAdd(input) {
    var r = byId(state.kw && state.kw.id);
    if (!r) return;
    kwAddWords(r, input.value);
    input.value = "";
    kwRepaint(r);
  }
  // The keywords, written through cpl_library_set_public() with the piece's listing unchanged (p_listed is what it is
  // now), so a team-only piece stays team only and a listed one stays listed.
  function saveTopics(r, list, by) {
    var token = reviewerToken();
    return window.fetch(SET_PUBLIC_URL, {
      method: "POST",
      headers: token ? { apikey: SUPABASE_ANON, Authorization: "Bearer " + token, "Content-Type": "application/json" }
                     : headers({ "Content-Type": "application/json" }),
      body: JSON.stringify({ p_slug: r.slug, p_listed: !!r.public_listed, p_topics: list.slice(0, KW_MAX), p_by: by || null })
    }).then(function (res) {
      if (res.ok) return;
      return res.text().then(function (x) {
        throw new Error(/accessibility check record/i.test(x) ? "The keywords were not saved: a listed piece needs a passing accessibility check for the page it names now."
          : /reviewer|team phrase/i.test(x) ? "The keywords need the team phrase or a reviewer sign-in. Enter the phrase, or sign in from About, and try again."
          : "The keywords were not saved (" + res.status + ").");
      });
    });
  }
  function listSpec() {
    return {
      prefix: "libl-", frPrefix: "libl-fr-",
      noun: { many: "pieces", region: "Every piece in the Library", keyHeader: "Piece", file: "cpl-library",
        placeholder: FIND_PLACEHOLDER, findLabel: "Find a document" },
      state: function () { return state.ls; },
      rows: listRowsAll, cols: listCols,
      key: function (r) { return r.id; }, title: function (r) { return r.title; },
      render: render, findWords: true,
      // The quieter List (Sam's mock, 2026-12-02): the finder, one filter and a count over the table; the title bold and
      // no control; Open, Publish and Replace with a new version on each row; no bands, so a piece in no group reads
      // None in its Grouped with column; the newest change first.
      quiet: true, noSelect: true, plainTitle: true, filterSelect: { label: "More filters" },
      filters: LIST_FILTERS, filterPass: listPass,
      // The newest edit first until a person presses a heading (Sam, 2026-12-15: "default sort order should be descending
      // by last updated (most recent)"); a piece with no date sorts last. It replaces Status in workflow order (the Team
      // Library mock, Sam, 2026-12-13).
      sortFor: function () { return [{ col: 3, dir: -1 }]; },
      hay: function (r) { return [r.title, r.project, r.occasion, r.file_name, r.summary, KIND[r.kind], r.made_by, r.version, r.for_name, forKindWord(r), standsWord(r)].join(" "); },
      // After the title: its tag (In the Public Library or Team only), Open while its sidebar is open (mock 2, line 169), its kind and
      // set on a line of their own, then the keywords Sierra finds it by. The row's words sit in Next step (2026-12-13).
      titleSubs: function (r) {
        var tag = document.createElement("span");
        tag.className = "lib-pubtag" + (r.public_listed ? " on" : "");
        tag.textContent = r.public_listed ? "In the Public Library" : "Team only";
        var out = [tag];
        if (inBar(r)) { var s = document.createElement("span"); s.className = "lib-seltag"; s.textContent = "Open"; out.push(s); }
        var kl = kindLine(r);
        if (kl) { var d = document.createElement("span"); d.className = "lib-pmeta"; d.textContent = kl; out.push(d); }
        var k = document.createElement("div");
        k.className = "lib-kwline";
        k.innerHTML = kwLine(r);
        out.push(k);
        return out;
      }
    };
  }
  // The status chips (the Team Library mock, Sam, 2026-12-13): one per step of the tracker and All, each with its count
  // computed from the records loaded for the chosen organization. A chip is a filter: pressing it shows the pieces it
  // counts (a figure opens what it counts, Sam, 2026-11-05); the pressed one says so by aria-pressed and its weight and
  // bar, never by color alone. More filters and Clear filters join the row once the List draws (decorateFind).
  function chipCounts() {
    var n = [0, 0, 0, 0], all = listRowsAll();
    all.forEach(function (r) { n[trackStep(r)] += 1; });
    return { steps: n, all: all.length };
  }
  function chipsHtml() {
    var c = chipCounts();
    var one = function (key, label, count) {
      var on = key === "all" ? state.chip == null : state.chip === key;
      return '<button type="button" class="lib-stchip" data-stchip="' + key + '" aria-pressed="' + on + '">' + esc(label) +
        ' <span class="lib-stn">(' + count + ")</span></button>";
    };
    return '<div class="lib-stchips" id="lib-stchips" role="group" aria-label="Show pieces by status">' +
      TRACK.map(function (w, i) { return one(i, w, c.steps[i]); }).join("") + one("all", "All", c.all) + "</div>";
  }
  function listEngine() {
    if (!state.engine && window.CPL_COMMONS_LIST) state.engine = window.CPL_COMMONS_LIST.create(listSpec());
    return state.engine;
  }
  // Open a piece in the bottom bar, the List's filters cleared so its row is there above it.
  function openInList(id) {
    var L = state.ls;
    L.f = ""; L.q = ""; L.open = null; L.edit = null;
    openBar(id, "view");
  }
  function listHost() {
    if (window.CPL_COMMONS_LIST) return chipsHtml() + '<div id="lib-list" class="lib-list"></div>';
    if (!state.listLoading && !state.listErr) {
      state.listLoading = true;
      var T = window.CPL_TABS;
      var done = function () { state.listLoading = false; if (!window.CPL_COMMONS_LIST) state.listErr = "The List (commons_list.js) could not be loaded. The Cards view reads as usual; reload the tab to try again."; render(); };
      if (T && T.loadScript) T.loadScript("commons_list.js", "CPL_COMMONS_LIST", done);
      else { var sc = document.createElement("script"); sc.src = "commons_list.js"; sc.onload = done; sc.onerror = done; document.head.appendChild(sc); }
    }
    return state.listErr ? '<p class="lib-msg err" role="alert">' + esc(state.listErr) + "</p>" : '<p class="lib-line">Loading the List&hellip;</p>';
  }

  function listHtml(all) {
    var rows = registerRows(all);
    var shown = rows.filter(matches), gs = groups(shown);
    if (!rows.length) return '<p class="lib-empty">The Library is empty. Add the first piece under Create or Remediate a Document.</p>';
    if (!shown.length) return '<p class="lib-empty">Nothing matches these filters. Clear the search or choose All pieces.</p>';
    return gs.map(function (g, i) {
      return '<section class="lib-group" aria-labelledby="lib-g-' + i + '"><div class="lib-ghead"><h2 class="lib-h" id="lib-g-' + i + '">' + esc(g.name) +
        '</h2><span class="count">' + g.rows.length + (g.rows.length === 1 ? " piece" : " pieces") + "</span></div>" +
        '<div class="lib-items">' + g.rows.map(item).join("") + "</div></section>";
    }).join("");
  }
  // Typing in the search box repaints only the list, so the box keeps its caret.
  function renderList() {
    var reg = document.getElementById("lib-register"), cnt = document.getElementById("lib-count");
    if (!reg || !state.rows) { render(); return; }
    reg.innerHTML = listHtml(state.rows);
    if (cnt) cnt.textContent = countLine(state.rows);
  }

  // ── The bottom bar (Sam's approved mock, 2026-12-02) ─────────────────────────────────────────
  // Open brings a piece up in a bar that slides up from the page's foot, about half the window and resizable; the list
  // stays above it, another Open swaps what it shows, and Close puts the list back in full. Open full page lays a
  // taller bar (about 90%) on top of it, never a new browser tab. Copy link copies the address this tab already opens
  // for the view (viewFromHash), not a new route.
  // A published piece's one way in to change it (Sam, 2026-12-15: "it wasn't clear when showing her how to edit a page
  // after it has been drafted and published"): Edit this page, the filled button at the top of its card in the sidebar.
  var REDRAFT = "Edit this page";
  var FIND_PLACEHOLDER = "Find a document, or drop a file";
  var COPY_TOAST = "Link copied to clipboard";
  var TEAM_NOTE = "Team only until published. People need the phrase to open it.";
  var SHARE_NOTE = "Copy link gives the team a link to this piece; they need the phrase.";
  var SAFE_WORDS = "I was careful and only the appropriate staff contact details were included and no student data is included.";
  var BAR_MIN = 160, BAR_STEP = 24;
  var toastTimer = null;
  function inBar(r) { return !!(r && state.bar && state.bar.id === r.id); }
  // Copy link copies the piece's own address, public or team only, so the link opens that piece in the bar; a
  // team-only piece asks for the phrase first, and sign-in returns to the same address.
  function pageLink(r) {
    var l = window.location;
    return l.origin + l.pathname + l.search + (r ? (inDraftView(r) ? draftHash(r) : pieceHash(r)) : viewHash(state.view));
  }
  // The Delete ask (S805; COBIx's follow-up on #4741, S806): a listed piece leaves the Public Library too, and the
  // publish run removes its page, so restoring the record brings back the record and not the page.
  function deleteAsk(r) {
    return "Delete this piece? It leaves the list" + (r.public_listed ? " and the Public Library" : "") +
      "; the history keeps a copy, so it can be restored." +
      (r.public_listed ? " Restoring it does not bring its public page back." : "");
  }

  function barWord(attr, id, label, title, elId) {
    return '<button type="button" class="lib-word" ' + (elId ? 'id="' + esc(elId) + '" ' : "") + attr + '="' + esc(id) + '">' + esc(label) + (title ? '<span class="lib-vh"> ' + esc(title) + "</span>" : "") + "</button>";
  }
  // Details opens the piece's workflow panel in the bar (Sam, #4456: the title opens the piece itself).
  function barOpenWord(r) { return barWord("data-baropen", r.id, "Details", "of " + r.title); }
  function canPublishNow(r) { return !!(r && r.url) && !teamOnly(r) && !r.public_listed && (!waitsToList(r) || publicGate(r).ok) && !isNewPiece(r); }
  function canReplace(r) { return !!(r && r.url) && !draftsOnCard(r) && !isNewPiece(r); }
  // The row's words, on one line (the Team Library mock, 2026-12-11): Open on every piece; Take off the Public Library on
  // a listed piece, or Publish; Replace file on a piece that already has a link and is not waiting on a Claude draft.
  // In the list, Open carries an id, so the focus stays on it across the repaints that follow a press.
  function rowWords(r, inList) {
    var w = barWord("data-baropen", r.id, "Open", r.title, inList ? "libl-ob-" + r.id : "");
    if (r.public_listed) w += barWord("data-bartakeoff", r.id, "Take off the Public Library", ": " + r.title);
    else if (canPublishNow(r)) w += barWord("data-barpub", r.id, "Publish", r.title);
    if (canReplace(r)) w += barWord("data-barrep", r.id, "Replace file", "of " + r.title);
    return w;
  }
  // Sierra matches a piece on its title, whom it was made for and its topics (cpl_library.public_topics, at most 12);
  // the row shows the topics as chips, and Edit keywords opens Details at the keywords field.
  var KW_MAX = 12;
  // The box takes a whole list (Sam, 2026-12-12, item 12: "the sierra read box needs to allow more characters. i got cut
  // off and had to limit"). public_topics caps the count at 12 (cpl_library_public_ck) and not a keyword's length, so a
  // keyword takes up to 200 characters (the cap For and Group carry) and the box twelve of them with their commas.
  var KW_ONE_MAX = 200, KW_BOX_MAX = KW_MAX * (KW_ONE_MAX + 2);
  // The keywords other pieces use (item 5: "the sierra read from box should show small chips of all the other used
  // keywords or phases used by other library items so user can click on those to add or add new ones"): each distinct
  // one once, the most used first, leaving out those this piece already has.
  function otherKeywords(r) {
    var mine = {}, seen = {}, out = [];
    kwDraft(r).forEach(function (k) { mine[k.toLowerCase()] = true; });
    (state.rows || []).forEach(function (x) {
      if (!x || x.id === r.id || x.retired_at) return;
      topicsOf(x).forEach(function (k) {
        var t = String(k).trim().replace(/\s+/g, " "), key = t.toLowerCase();
        if (!t || mine[key]) return;
        if (!seen[key]) { seen[key] = { word: t, n: 0 }; out.push(seen[key]); }
        seen[key].n += 1;
      });
    });
    return out.sort(function (a, b) { return b.n - a.n || a.word.localeCompare(b.word); }).map(function (x) { return x.word; });
  }
  function kwPickHtml(r) {
    var list = otherKeywords(r);
    if (!list.length) return "";
    var full = kwDraft(r).length >= KW_MAX;
    var li = function (k) {
      return '<li><button type="button" class="lib-word" data-kwpick="' + esc(k) + '"' + (full ? " disabled" : "") + ">" + esc(k) + '<span class="lib-vh">: add it</span></button></li>';
    };
    var SHOWN = 8, more = list.slice(SHOWN);
    return '<p class="lib-hint" id="le-kwpick-h">' + (full ? "This piece has " + KW_MAX + " tags, the most it holds; remove one to add another." : "Tags already in use, click to add:") + "</p>" +
      '<ul class="lib-kwpick" aria-labelledby="le-kwpick-h">' + list.slice(0, SHOWN).map(li).join("") + "</ul>" +
      (more.length ? '<details class="lib-kwmore"><summary>Show ' + more.length + " more</summary>" +
        '<ul class="lib-kwpick" aria-label="More tags other pieces use">' + more.map(li).join("") + "</ul></details>" : "");
  }
  function kwRepaint(r) {
    var box = document.getElementById("le-kw"); if (box) box.innerHTML = kwEditorHtml(r);
    var pk = document.getElementById("le-kwpick"); if (pk) pk.innerHTML = kwPickHtml(r);
    paintDirty();
  }
  function topicsOf(r) { return (Array.isArray(r && r.public_topics) ? r.public_topics : []).filter(function (x) { return String(x || "").trim(); }).slice(0, KW_MAX); }
  function kwLine(r) {
    var kw = topicsOf(r);
    return '<span class="lib-kwlab">Sierra finds it by</span>' + barWord("data-barkw", r.id, "Edit keywords", "for " + r.title) +
      '<ul class="lib-kwchips" aria-label="Keywords Sierra finds ' + esc(r.title) + ' by">' +
      (kw.length ? kw.map(function (k) { return "<li>" + esc(k) + "</li>"; }).join("") : '<li class="none">No keywords yet</li>') + "</ul>";
  }
  function compactCard(r, cls) {
    return '<article class="' + cls + ' lib-compact" aria-labelledby="lib-tc-' + esc(r.id) + '"><div class="lib-body"><h3 class="lib-title" id="lib-tc-' + esc(r.id) + '">' +
      esc(r.title) + publicTag(r) + '</h3><p class="lib-line">Open in the sidebar.</p></div></article>';
  }
  // Leaving the draft view puts the address back to the view's own, so a later copy of the address names what shows.
  function leaveDraftHash() {
    if (state.bar && state.bar.mode === "draft" && /^#library\/piece\/[^/]+\/draft$/.test(window.location.hash || "")) writeHash(viewHash(state.view));
  }
  function openBar(id, mode) {
    var r = byId(id);
    if (!r) return;
    state.guide = false;
    if (mode !== "draft") leaveDraftHash();
    if (!state.bar || state.bar.id !== id) { state.full = false; state.pubDraft = null; }
    state.bar = { id: id, mode: mode || "view" };
    if (mode === "publish") { state.pubDraft = pubDraftFor(r); state.pub = null; }
  }
  function closeBar() {
    var id = state.bar && state.bar.id;
    leaveDraftHash();
    stopEditText();
    state.bar = null; state.full = false; state.pubDraft = null;
    if (state.edit === id) state.edit = null;
    if (state.cardBox && state.cardBox.id === id) state.cardBox = null;
    return id;
  }
  function copyCtl(r, where) {
    return '<span class="lib-copywrap"><button type="button" class="lib-copy" data-barcopy="' + esc(r.id) + '" id="lib-copy-' + where + '">' + "Copy link" + "</button>" +
      '<span class="lib-toast" role="status" id="lib-toast-' + where + '"></span></span>';
  }
  function barCopy(btn) {
    var url = pageLink(byId(btn.getAttribute("data-barcopy"))), toast = btn.parentNode && btn.parentNode.querySelector(".lib-toast");
    var done = function () {
      if (!toast) return;
      toast.textContent = "";
      toast.textContent = COPY_TOAST;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.textContent = ""; }, 2000);
    };
    var fallback = function () {
      if (!toast) return;
      toast.innerHTML = '<input type="text" readonly aria-label="Link to copy" value="' + esc(url) + '">';
      var inp = toast.querySelector("input"); inp.focus(); inp.select();
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fallback);
      else fallback();
    } catch (e) { fallback(); }
  }
  // Each part carries its label (Sam, 2026-12-15). The sidebar's card shows the status, the date and the version, so
  // the sidebar's line names only the kind and the group; the full page keeps them all.
  function metaLine(r, withGroup, short) {
    var parts = ["Kind: " + (kindWord(r) || "Not set")];
    if (!short) {
      parts.push("Status: " + statusLine(r));
      if (r.version) parts.push(/^\d+$/.test(r.version) ? "Version " + r.version : r.version);
      if (r.made_on) parts.push(fmtDate(r.made_on));
    }
    if (withGroup) parts.push("Group: " + groupedWord(r));
    return '<p class="lib-bmeta">' + esc(parts.filter(Boolean).join(" · ")) + "</p>";
  }
  // Progress (Sam's mock): a percent and a step, driven by the record's real state. Publish: Checking (its
  // accessibility check, run on a schedule), Publishing (the request in flight), Live on the public Library (listed).
  // Redraft: Sent (the request on the record), Redrafting (a draft being made here), New version ready (on the record).
  function progressHtml(kind, step, extra) {
    var steps = kind === "publish" ? ["Checking", "Publishing", "Live on the public Library"] : ["Sent", "Redrafting", "New version ready"];
    var pct = [20, 60, 100][step];
    return '<div class="lib-job" data-job="' + kind + '" role="status"><p class="lib-jobstep">' + esc(steps[step]) + "</p>" +
      '<div class="lib-meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="' +
      (kind === "publish" ? "Publishing" : "Redrafting") + ", " + esc(steps[step]) + '"><span style="width:' + pct + '%"></span></div>' +
      "<p>" + pct + "%</p>" + (extra || "") + "</div>";
  }
  function publishProgress(r) {
    var j = state.job, mine = j && j.kind === "publish" && j.id === r.id;
    var waiting = r.publish_target === "public" && !r.public_listed;
    if (!mine && !waiting) return "";
    if (r.public_listed) {
      return progressHtml("publish", 2, "<p>It’s live on the public Library.</p>" + (r.url ? '<div class="lib-bwords">' + barWord("data-barfull", r.id, "Open the public page") + "</div>" : ""));
    }
    if (mine && state.busy) return progressHtml("publish", 1);
    var gate = publicGate(r);
    if (waiting && !gate.ok) {
      var when = checkRunWords().when;
      return progressHtml("publish", 0, "<p>Waiting for its accessibility check. The next check run starts at " + esc(when) +
        "; the Public Library lists it when the check passes, and this bar moves on then.</p>");
    }
    return mine && j.err ? '<p class="lib-msg err" role="alert">' + esc(j.err) + "</p>" : progressHtml("publish", 1);
  }
  function redraftProgress(r) {
    // A part-at-a-time draft's bar sits on the card, under Make the draft (msgHtml), never a second copy up here (Sam,
    // 2026-12-10). A new piece drafts in parts, so its message leaves the time to the bar.
    if (state.draftJob && state.draftJob.id === r.id) return "";
    var rs = regenState(r);
    if (!rs) return "";
    if (rs === "ready" || rs === "approved") {
      // The new version opens from the one Open the draft button below (Sam, 2026-12-12, item 7).
      return progressHtml("redraft", 2, "<p>The new version is ready. Open the draft, below, to read it.</p>");
    }
    if (state.drafting === r.id) return progressHtml("redraft", 1, "<p>Claude is drafting it now; this takes about a minute.</p>");
    return progressHtml("redraft", 0, "<p>" + (draftsHere(r) ? "Make the draft, below, makes it right here in about a minute."
      : "COBI is making the new draft from the request; this bar moves on when the draft is on the record.") + "</p>");
  }
  // The Publish step: every field filled in from the record, every field editable, then a preview, the safety box,
  // Publish and Cancel. Publish runs today's path: cpl_library_set_public() when its check has passed, else the piece
  // waits for its check with its public summary saved.
  function guessSummary(r) {
    var s0 = String(r.public_summary || r.summary || "").trim();
    return s0 || ((kindWord(r) ? "A " + kindWord(r).toLowerCase() + " called " : "") + r.title + ".");
  }
  function pubDraftFor(r) {
    return { id: r.id, title: r.title || "", sum: guessSummary(r).slice(0, 600), aud: r.for_kind ? (r.for_name || "") : "",
      owner: r.made_by || "", topics: (r.public_topics || []).join(", "), safe: false, shared: false };
  }
  function hasContact(d) {
    var t = [d.title, d.sum, d.aud, d.owner, d.topics].join(" ");
    return /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(t) || /\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/.test(t);
  }
  function needsShare(r) { return r.home === "web" && /^https:\/\/claude\.ai\//i.test(r.url || ""); }
  function pubReady(r, d) { return !!(d.title.trim() && d.safe && !hasContact(d) && (!needsShare(r) || d.shared)); }
  function prevRows(r, d) {
    return [["Title", d.title], ["Short summary", d.sum], ["Audience", r.for_kind ? d.aud : forLine(r)], ["Owner", d.owner], ["Topics", d.topics]]
      .map(function (x) { return "<dt>" + x[0] + '</dt><dd data-prev="' + x[0] + '">' + esc(String(x[1] || "").trim() || "None") + "</dd>"; }).join("");
  }
  function barPubForm(r) {
    var gate = publicGate(r), d = state.pubDraft && state.pubDraft.id === r.id ? state.pubDraft : (state.pubDraft = pubDraftFor(r));
    var cancel = barWord("data-barmode", "view", "Cancel");
    if (gate.absent) return '<div class="lib-bpanel"><p>' + esc(gate.why) + '</p><div class="lib-bwords">' + cancel + "</div></div>";
    var aud = r.for_kind
      ? '<input id="lb-aud" type="text" maxlength="200" value="' + esc(d.aud) + '">'
      : '<input id="lb-aud" type="text" value="' + esc(forLine(r)) + '" disabled aria-describedby="lb-aud-h"><span class="lib-hint" id="lb-aud-h">Set who it is made for in Details first.</span>';
    var reach = publicReach(r);
    return '<form class="lib-bpanel" data-barpubform="' + esc(r.id) + '" novalidate><p class="lib-jobstep">Publish to the public Library</p>' +
      "<p>Filled in from the document. Check and change anything before you publish. " + esc(PUBLIC_CONFIRM) + "</p>" +
      (gate.ok ? "" : '<p class="lib-hint">Its accessibility check has not passed yet, so it waits for the next check run and lists once the check passes.</p>') +
      (reach ? '<p class="lib-pubwarn">' + esc(reach) + "</p>" : "") +
      '<div class="lib-grid">' +
      '<div class="lib-field"><label for="lb-title">Title</label><input id="lb-title" type="text" maxlength="300" required value="' + esc(d.title) + '"></div>' +
      '<div class="lib-field"><label for="lp-sum">Short summary</label><textarea id="lp-sum" rows="3" maxlength="600">' + esc(d.sum) + "</textarea></div>" +
      '<div class="lib-field"><label for="lb-aud">Audience</label>' + aud + "</div>" +
      '<div class="lib-field"><label for="lb-owner">Owner</label><input id="lb-owner" type="text" maxlength="120" placeholder="First name and role" value="' + esc(d.owner) + '"></div>' +
      '<div class="lib-field"><label for="lp-topics">Topics Sierra matches, separated by commas</label><input id="lp-topics" type="text" value="' + esc(d.topics) + '"></div>' +
      (needsShare(r) ? '<div class="lib-field"><label class="lib-check"><input type="checkbox" id="lp-shared"' + (d.shared ? " checked" : "") + "> I set its claude.ai link to public in the Share menu</label></div>" : "") +
      "</div>" +
      '<p class="lib-jobstep">Preview</p><dl class="lib-bprev" id="lb-prev">' + prevRows(r, d) + "</dl>" +
      '<label class="lib-check" for="lb-safe"><input type="checkbox" id="lb-safe"' + (d.safe ? " checked" : "") + "> " + esc(SAFE_WORDS) + "</label>" +
      '<p class="lib-warn" id="lb-contact"' + (hasContact(d) ? "" : " hidden") + ">This form looks as if it holds a staff contact detail. Remove any email or phone number. Owner is a first name and role only.</p>" +
      '<div class="lib-bwords"><button type="submit" class="lib-btn primary" id="lb-go"' + (pubReady(r, d) && !state.busy ? "" : " disabled") + ">Publish</button>" + cancel + "</div></form>";
  }
  function syncPubForm(form) {
    var id = form.getAttribute("data-barpubform"), r = byId(id), d = state.pubDraft;
    if (!r || !d || d.id !== id) return;
    var v = function (k) { var n = document.getElementById(k); return n ? n.value : ""; };
    d.title = v("lb-title"); d.sum = v("lp-sum"); d.owner = v("lb-owner"); d.topics = v("lp-topics");
    if (r.for_kind) d.aud = v("lb-aud");
    d.safe = !!(document.getElementById("lb-safe") || {}).checked;
    d.shared = !!(document.getElementById("lp-shared") || {}).checked;
    var prev = document.getElementById("lb-prev"); if (prev) prev.innerHTML = prevRows(r, d);
    var warn = document.getElementById("lb-contact"); if (warn) warn.hidden = !hasContact(d);
    var go = document.getElementById("lb-go"); if (go) go.disabled = !pubReady(r, d) || state.busy;
  }
  function barPublish(id) {
    var r = byId(id), d = state.pubDraft;
    if (!r || !d || d.id !== id) return;
    if (!pubReady(r, d)) { sayOn(id, hasContact(d) ? "Remove the contact detail first." : "Tick the box to say no student data and only the right staff contact details are included.", true); render(); return; }
    var patch = {};
    if (d.title.trim() && d.title.trim() !== r.title) patch.title = d.title.trim().slice(0, 300);
    if (d.owner.trim() !== String(r.made_by || "")) patch.made_by = d.owner.trim() ? d.owner.trim().slice(0, 300) : null;
    if (r.for_kind && d.aud.trim() && d.aud.trim() !== String(r.for_name || "")) patch.for_name = d.aud.trim().slice(0, 200);
    state.pubFields = { id: id, sum: (d.sum.trim() || String(r.summary || "").trim()).slice(0, 600),
      topics: d.topics.split(",").map(function (t) { return t.trim(); }).filter(Boolean).slice(0, 12) };
    state.job = { kind: "publish", id: id };
    state.bar.mode = "view";
    var first = Object.keys(patch).length
      ? (patch.updated_by = storedAuthor() || null, write(TABLE_URL + "?id=eq." + encodeURIComponent(id), { method: "PATCH", body: patch }))
      : Promise.resolve();
    state.busy = true; render();
    first.then(function () {
      state.busy = false;
      Object.keys(patch).forEach(function (k) { if (k !== "updated_by") r[k] = patch[k]; });
      if (publicGate(r).ok) setPublic(id, true); else publishPublicPage(id);
    }).catch(function (e) { state.busy = false; state.job.err = e.message; render(); });
  }
  // ── Replace with a new version (docs/reference/library_mock/library-mock-spec.md, "Replace a document
  // (engineering)", items 1-9; S782). A new link goes in place through cpl_library_replace_version(), which snapshots
  // what the record names now into versions; Restore is the same recorded replace through
  // cpl_library_restore_version(). The wording, the hosts a link may come from, the preview rules and the warning text
  // live in kb/reference/library_replace_config.json, read beside the records.
  function loadReplaceConfig() {
    if (state.repCfg) return Promise.resolve();
    return window.fetch(REPLACE_CONFIG_URL, { cache: "no-store" }).then(function (res) { return res && res.ok ? res.json() : null; })
      .then(function (c) {
        state.repCfg = c && !Array.isArray(c) && c.words && Array.isArray(c.allowed_hosts) && c.preview && c.kinds ? c : false;
      }, function () { state.repCfg = false; });
  }
  function RW(k, vars) {
    var c = state.repCfg, t = c && c.words ? c.words[k] : null;
    if (t == null) return "";
    return String(t).replace(/\{(\w+)\}/g, function (m, n) { return vars && vars[n] != null ? String(vars[n]) : m; });
  }
  function urlParts(u) {
    try { var x = new URL(String(u)); return { host: x.hostname.toLowerCase(), path: x.pathname }; } catch (e) { return null; }
  }
  function linkExt(u) {
    var p = urlParts(u), m = p && /\.([a-z0-9]+)$/i.exec(p.path);
    return m ? m[1].toLowerCase() : "";
  }
  function hostAllowed(u) {
    var p = urlParts(u);
    return !!p && (state.repCfg.allowed_hosts || []).some(function (h) {
      h = String(h).toLowerCase();
      return h.charAt(0) === "." ? p.host.length > h.length && p.host.slice(-h.length) === h : p.host === h;
    });
  }
  function pinnedBlob(u) {
    var w = state.repCfg.warnings && state.repCfg.warnings.pinned_blob;
    return !!w && (w.patterns || []).some(function (re) { try { return new RegExp(re).test(String(u)); } catch (e) { return false; } });
  }
  function previewKind(u) {
    var pv = state.repCfg.preview, e = linkExt(u), p = urlParts(u);
    if ((pv.video || []).indexOf(e) >= 0) return "video";
    if ((pv.image || []).indexOf(e) >= 0) return "image";
    if ((pv.page || []).indexOf(e) >= 0 || (p && (pv.page_hosts || []).indexOf(p.host) >= 0 && !state.repCfg.kinds[e])) return "page";
    return "open";
  }
  // The kind a link reads as: a file's extension names one; a page keeps the record's kind (a built page of a video
  // stays a video, as Funding in Motion's n2 page does).
  function detectKind(u, r) {
    var k = state.repCfg.kinds[linkExt(u)];
    return k ? { kind: k, word: KIND[k] || k } : { kind: null, word: RW("kind_page", { kind: kindWord(r) }) };
  }
  // The reviewer sign-in names the person when there is one; otherwise the name typed once in this browser.
  function signedInName() {
    try {
      var s = window.CPL_REVIEWER_SIGNIN && window.CPL_REVIEWER_SIGNIN.getSession();
      return (s && s.access_token && s.user && s.user.email) || "";
    } catch (e) { return ""; }
  }
  function whoName() { return signedInName() || storedAuthor(); }
  function nextLabel(r) {
    var m = /^(.*?)(\d+)$/.exec(String(r.version || "").trim());
    return m ? m[1] + (+m[2] + 1) : RW("version_n", { n: 2 });
  }
  function repDraft(r) {
    if (!state.rep || state.rep.id !== r.id) state.rep = { id: r.id, url: "", label: nextLabel(r), note: "", by: "", title: "", err: "" };
    return state.rep;
  }
  function repProblem(r, d) {
    var u = String(d.url || "").trim();
    if (!u) return RW("need_link");
    if (!/^https:\/\//i.test(u) || !urlParts(u)) return RW("not_https");
    if (!hostAllowed(u)) return RW("bad_host", { hosts: state.repCfg.hosts_words || "" });
    if (u === r.url) return RW("same_link");
    if (!String(d.label || "").trim()) return RW("need_label");
    if (!whoName() && !String(d.by || "").trim()) return RW("need_name");
    return "";
  }
  // What the warning line says while a link is typed: what is wrong with it, and a commit-pinned GitHub link's note.
  function repWarn(r, d) {
    var u = String(d.url || "").trim(), out = [];
    if (!u) return "";
    var p = repProblem(r, { url: u, label: "x", by: "x" });
    if (p) out.push(p);
    if (pinnedBlob(u)) out.push(state.repCfg.warnings.pinned_blob.text);
    return out.join(" ");
  }
  function previewCol(which, u, r, d) {
    var head = '<p class="lib-jobstep">' + esc(RW(which)) + "</p>";
    if (!u) return '<div class="lib-rcol" data-rcol="' + which + '">' + head + "<p>" + esc(RW("new_empty")) + "</p></div>";
    var pk = /^https:\/\//i.test(u) && urlParts(u) ? previewKind(u) : "open", eu = esc(u), name = RW(which) + ": " + r.title, body = "";
    if (pk === "video") body = '<video class="lib-rdoc" controls preload="metadata" src="' + eu + '" aria-label="' + esc(name) + '"></video>';
    else if (pk === "image") body = '<img class="lib-rdoc" alt="' + esc(name) + '" src="' + eu + '">';
    else if (pk === "page") body = '<iframe class="lib-rdoc" title="' + esc(name) + '" src="' + eu + '" loading="lazy" referrerpolicy="no-referrer" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms"></iframe>';
    var kind = which === "now" ? kindWord(r) : detectKind(u, r).word;
    return '<div class="lib-rcol" data-rcol="' + which + '" data-preview="' + pk + '">' + head + body +
      '<p><a href="' + eu + '" target="_blank" rel="noopener">' + esc(pk === "open" ? RW("open_to_check") : RW("open_on_own")) +
      '<span class="lib-vh"> ' + esc(name) + "</span></a></p>" +
      "<p>" + esc(RW("kind_label")) + ": " + esc(kind) + "</p>" +
      (which === "new" && d && d.title ? "<p>" + esc(RW("page_title")) + ": " + esc(d.title) + "</p>" : "") + "</div>";
  }
  // Replace takes a new version's address for now. The Library is going upload-only, files in Supabase Storage and no
  // outside links (Sam, S789, 2026-12-10; docs/reference/lanes/library.md, "Files live in the Library itself"), so the
  // help names the new version, never a link, and this input changes when Storage is built. Before the press it says
  // that a listed piece leaves the Public Library at once and that What changed is kept in Version history only (#4456).
  function replacePanel(r) {
    if (!state.repCfg) {
      if (state.repCfg == null) loadReplaceConfig().then(render);
      return '<div class="lib-bpanel" data-replace="' + esc(r.id) + '"><p class="lib-msg' + (state.repCfg === false ? " err" : "") + '" role="status">' +
        (state.repCfg === false ? "The replace step could not read its settings (kb/reference/library_replace_config.json). Reload the page and try again." : "") +
        '</p><div class="lib-bwords">' + barWord("data-barmode", "view", "Close") + "</div></div>";
    }
    var d = repDraft(r), named = whoName(), warn = repWarn(r, d);
    return '<form class="lib-bpanel" data-repform="' + esc(r.id) + '" data-replace="' + esc(r.id) + '" novalidate>' +
      '<p class="lib-jobstep">' + esc(RW("heading")) + "</p><p>" + esc(RW("intro", { title: r.title })) + "</p>" +
      '<div class="lib-grid"><div class="lib-field"><label for="lr-url">' + esc(RW("link_label")) + "</label>" +
        '<input id="lr-url" type="url" required inputmode="url" value="' + esc(d.url) + '" aria-describedby="lr-url-h lr-warn">' +
        '<span class="lib-hint" id="lr-url-h">' + esc(RW("link_hint", { hosts: state.repCfg.hosts_words || "" })) + "</span></div></div>" +
      '<p class="lib-warn" id="lr-warn" role="status">' + esc(warn) + "</p>" +
      '<div class="lib-rprev" id="lr-prev">' + previewCol("now", r.url, r) + previewCol("new", String(d.url || "").trim(), r, d) + "</div>" +
      '<div class="lib-grid">' +
        '<div class="lib-field"><label for="lr-label">' + esc(RW("label_label")) + '</label><input id="lr-label" type="text" required maxlength="120" value="' + esc(d.label) + '"></div>' +
        '<div class="lib-field"><label for="lr-note">' + esc(RW("note_label")) + '</label><textarea id="lr-note" rows="2" maxlength="600">' + esc(d.note) + "</textarea></div>" +
        (named ? "" : '<div class="lib-field"><label for="lr-by">' + esc(RW("by_label")) + '</label><input id="lr-by" type="text" required autocomplete="name" maxlength="120" value="' +
          esc(d.by) + '" aria-describedby="lr-by-h"><span class="lib-hint" id="lr-by-h">' + esc(RW("by_hint")) + "</span></div>") +
      "</div>" +
      '<p id="lr-say">' + esc(RW("sentence")) + "</p>" +
      (r.public_listed ? '<p class="lib-pubwarn" id="lr-listed">' + esc(RW("listed_sentence")) + "</p>" : "") +
      (d.err ? '<p class="lib-msg err" role="alert" id="lr-err">' + esc(d.err) + "</p>" : "") +
      '<div class="lib-bwords"><button type="submit" class="lib-btn primary" id="lr-go"' + (repProblem(r, d) || state.busy ? " disabled" : "") + ">" +
        esc(r.public_listed ? RW("button_listed") : RW("button")) + "</button>" + barWord("data-barmode", "view", RW("cancel")) + "</div></form>";
  }
  // Typing in the panel updates its draft, its warning, its New column (only when the link changed, so a page in the
  // frame is not reloaded on each key) and whether the button is on.
  function syncRepForm(form) {
    var id = form.getAttribute("data-repform"), r = byId(id), d = state.rep;
    if (!r || !d || d.id !== id || !state.repCfg) return;
    var v = function (k) { var n = document.getElementById(k); return n ? n.value : ""; };
    var was = String(d.url || "").trim();
    d.url = v("lr-url"); d.label = v("lr-label"); d.note = v("lr-note");
    if (document.getElementById("lr-by")) d.by = v("lr-by");
    var u = String(d.url || "").trim();
    if (u !== was) {
      d.title = "";
      var col = form.querySelector('[data-rcol="new"]');
      if (col) col.outerHTML = previewCol("new", u, r, d);
      readPageTitle(r, u);
    }
    var warn = document.getElementById("lr-warn"); if (warn) warn.textContent = repWarn(r, d);
    var go = document.getElementById("lr-go"); if (go) go.disabled = !!repProblem(r, d) || state.busy;
  }
  // The page title, when the browser can read it: a page on this site's own origin.
  function readPageTitle(r, u) {
    if (!urlParts(u) || !/^https:\/\//i.test(u) || previewKind(u) !== "page") return;
    try { if (new URL(u).origin !== window.location.origin) return; } catch (e) { return; }
    window.fetch(u).then(function (res) { return res.ok ? res.text() : ""; }).then(function (t) {
      var m = /<title[^>]*>([^<]*)<\/title>/i.exec(t || ""), d = state.rep;
      if (!m || !d || d.id !== r.id || String(d.url || "").trim() !== u) return;
      d.title = m[1].trim();
      var col = document.querySelector('form[data-repform="' + r.id + '"] [data-rcol="new"]');
      if (col) col.outerHTML = previewCol("new", u, r, d);
    }, function () { /* the title stays unread */ });
  }
  // One call to a Library database function, with the reviewer sign-in when there is one, else the team phrase.
  function libRpc(url, body, refusedKey) {
    var token = reviewerToken();
    if (!token && !teamPhrase()) return Promise.reject(new Error(RW("needs_phrase")));
    state.busy = true; render();
    return window.fetch(url, {
      method: "POST",
      headers: token ? { apikey: SUPABASE_ANON, Authorization: "Bearer " + token, "Content-Type": "application/json" }
                     : headers({ "Content-Type": "application/json" }),
      body: JSON.stringify(body)
    }).then(function (res) {
      state.busy = false;
      if (!res.ok) return res.text().then(function (t) {
        var why = String(t || "");
        try { var j = JSON.parse(why); why = (j && (j.message || j.hint)) || why; } catch (e) { /* plain text */ }
        if (/Someone changed this a moment ago/i.test(why)) throw new Error(RW("stale"));
        if (res.status === 401 || res.status === 403 || /team phrase|reviewer sign-in/i.test(why)) throw new Error(RW("needs_phrase"));
        throw new Error(RW(refusedKey, { status: res.status, why: why.slice(0, 200) }));
      });
      return res.json();
    }, function (e) { state.busy = false; throw e; });
  }
  function submitReplace(id) {
    var r = byId(id), d = state.rep;
    if (!r || !d || d.id !== id || !state.repCfg) return;
    var form = document.querySelector('form[data-repform="' + id + '"]');
    if (form) syncRepForm(form);
    var why = repProblem(r, d);
    if (why) { d.err = why; render(); return; }
    var by = whoName() || String(d.by).trim();
    if (!signedInName() && !storedAuthor()) rememberAuthor(by);
    var u = String(d.url).trim(), dk = detectKind(u, r);
    d.err = "";
    libRpc(REPLACE_URL, { p_id: id, p_expected_url: r.url, p_url: u, p_label: String(d.label).trim(),
      p_note: String(d.note || "").trim() || null, p_by: by, p_kind: dk.kind && dk.kind !== r.kind ? dk.kind : null }, "refused")
      .then(function () {
        state.rep = null;
        if (state.bar && state.bar.id === id) state.bar.mode = "view";
        say(RW("saved"));
        return load();
      }).catch(function (e) { state.busy = false; if (state.rep) state.rep.err = e.message; render(); });
  }
  function restoreVersion(id, idx) {
    var r = byId(id), v = versionsOf(r)[idx];
    if (!r || !v) return;
    var n = document.getElementById("lv-by-" + id), by = whoName() || (n ? n.value.trim() : "");
    if (!by) { say(RW("need_name"), true); render(); return; }
    if (!signedInName() && !storedAuthor()) rememberAuthor(by);
    libRpc(RESTORE_URL, { p_id: id, p_expected_url: r.url, p_index: idx, p_by: by }, "restore_refused").then(function () {
      say(RW("restored", { label: v.label || RW("earlier_version") }));
      return load();
    }).catch(function (e) { state.busy = false; say(e.message, true); render(); });
  }
  function versionsOf(r) { return Array.isArray(r && r.versions) ? r.versions : []; }
  // What the record names now, for the history's Current row: a "Current" entry filed after the last replace, else
  // the label, person and note the last replace gave it, else the record's own version.
  function nowInfo(r) {
    var vs = versionsOf(r), cv = currentVersion(r), last = null;
    for (var i = vs.length - 1; i >= 0; i--) if (vs[i] && vs[i].replaced_at) { last = vs[i]; break; }
    if (cv) return { label: cv.label || "", date: filedWhen(cv), who: cv.by || "", changed: cv.change || "" };
    if (last) return { label: last.new_label || "", date: fmtDate(last.replaced_at), who: last.replaced_by || "", changed: last.note || "" };
    return { label: r.version ? (/^\d+$/.test(r.version) ? RW("version_n", { n: r.version }) : r.version) : "", date: fmtDate(r.made_on), who: "", changed: "" };
  }
  // Version history (item 4): Current first, then each earlier version, newest first, with its date, who put it in
  // place, its label, what changed, Open and Restore. A "Current" entry that a later replace snapshotted again (same
  // link) shows once, as the snapshot.
  function versionHistory(r) {
    var vs = versionsOf(r), cv = currentVersion(r), now = nowInfo(r);
    if (!r.url && !vs.length) return "";
    var cells = function (label, date, who, changed, open, restore, cur) {
      return "<tr" + (cur ? ' class="lib-vcur"' : "") + '><th scope="row">' + label + "</th><td>" + esc(date) + "</td><td>" + esc(who) + "</td><td>" + esc(changed) +
        "</td><td>" + open + "</td><td>" + restore + "</td></tr>";
    };
    var openA = function (u, label) {
      return u && /^https:\/\//.test(u) ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(RW("open")) + '<span class="lib-vh"> ' + esc(label) + "</span></a>" : "";
    };
    var rows = r.url ? cells(esc(now.label ? now.label + " · " + RW("current") : RW("current")), now.date, now.who, now.changed, openA(r.url, now.label || RW("current")), "", true) : "";
    var later = function (i, u) { return vs.slice(i + 1).some(function (x) { return x && x.replaced_at && x.url === u; }); };
    for (var i = vs.length - 1; i >= 0; i--) {
      var v = vs[i];
      if (!v || v === cv) continue;
      if (!v.replaced_at && /^Current/.test(String(v.status || "")) && later(i, v.url)) continue;
      var label = v.label || RW("earlier_version");
      var restore = v.url && /^https:\/\//.test(v.url) && v.url !== r.url
        ? '<button type="button" class="lib-act" data-restore="' + esc(r.id) + '" data-vidx="' + i + '"' + (state.busy ? " disabled" : "") + ">" + esc(RW("restore")) +
          '<span class="lib-vh"> ' + esc(label) + "</span></button>" : "";
      rows += cells(esc(label), filedWhen(v), v.by || "", v.change || (v.replaced_at ? "" : v.status || ""), openA(v.url, label), restore, false);
    }
    var ask = whoName() ? "" : '<div class="lib-field"><label for="lv-by-' + esc(r.id) + '">' + esc(RW("restore_by_label")) + '</label><input id="lv-by-' + esc(r.id) +
      '" type="text" autocomplete="name" maxlength="120"></div>';
    return ask + '<div class="lib-vwrap" role="region" tabindex="0" aria-label="' + esc(RW("history_region", { title: r.title })) + '">' +
      '<table class="lib-versions lib-history"><colgroup><col style="width:24%"><col style="width:14%"><col style="width:14%"><col style="width:24%"><col style="width:12%"><col style="width:12%"></colgroup>' +
      '<thead><tr><th scope="col">' + esc(RW("col_version")) + '</th><th scope="col">' + esc(RW("col_date")) + '</th><th scope="col">' + esc(RW("col_who")) +
      '</th><th scope="col">' + esc(RW("col_changed")) + '</th><th scope="col">' + esc(RW("col_open")) + '</th><th scope="col">' + esc(RW("col_restore")) + "</th></tr></thead><tbody>" +
      rows + "</tbody></table></div>";
  }
  // The section under the list (Sam's ruling 1 on #4501, built from the Team Library mock of 2026-12-11): in the page
  // flow, full width, never fixed over the list and with no grip. Its head has Back to list at the top left, the step
  // and the piece's title, and Close at the top right; Details adds Copy link to this view and Open full page.
  var SECTION_WORDS = { view: "Details", publish: "Publish", replace: "Replace with a new version", takeoff: "Take off the Public Library", draft: "Draft" };
  function takeoffPanel(r) {
    return '<div class="lib-bpanel" data-takeoff="' + esc(r.id) + '"><p>This takes ' + esc(r.title) + " off the Public Library. The team keeps the record, and people need the phrase to open it.</p>" +
      '<div class="lib-bwords"><button type="button" class="lib-btn primary" data-unpub="' + esc(r.id) + '"' + (state.busy ? " disabled" : "") + ">Take off the Public Library</button>" +
      barWord("data-barmode", "view", "Cancel") + "</div></div>";
  }
  // ── The open piece (the Team Library mock Sam approved, 2026-12-13) ──
  // A piece opens in a sidebar beside the list, never over it: it resizes from its inner edge (drag, or the Left and
  // Right arrow keys on the grip; Home returns it to its own width), its top row (the title, Copy link, Close) stays
  // put while its body scrolls, it is never narrower than SIDE_MIN, and a resize stops where VIEW_MIN of the list is
  // left. Below 900px it covers the list, as every sidebar does (r-sidebars-resize-and-frozen-top-sam-2026-11-22).
  var SIDE_MIN = 320, SIDE_DEF = 440, SIDE_STEP = 40, VIEW_MIN = 360, SIDE_COVER = 900;
  function sideAvail() {
    var root = document.getElementById(ROOT_ID), w = root && root.getBoundingClientRect ? root.getBoundingClientRect().width : 0;
    return Math.round(w || window.innerWidth || 1280);
  }
  // The widest the sidebar may be: below 900px the window less a margin (it covers the list there), else what leaves
  // VIEW_MIN of the list beside it; never below SIDE_MIN.
  function sideMax(avail, vw) {
    vw = vw || window.innerWidth || 1280;
    if (vw < SIDE_COVER) return Math.max(SIDE_MIN, vw - 12);
    return Math.max(SIDE_MIN, (avail || sideAvail()) - VIEW_MIN);
  }
  function sideClamp(w, avail, vw) { return Math.max(SIDE_MIN, Math.min(sideMax(avail, vw), Math.round(w))); }
  function sideNow() { return state.sideW || Math.min(SIDE_DEF, sideMax()); }
  function paintSideW() {
    var root = document.getElementById(ROOT_ID);
    if (!root) return;
    if (state.sideW) root.style.setProperty("--lib-side-w", sideClamp(state.sideW) + "px"); else root.style.removeProperty("--lib-side-w");
    var g = root.querySelector("[data-sidegrip]");
    if (g) { g.setAttribute("aria-valuemax", String(sideMax())); g.setAttribute("aria-valuenow", String(Math.min(sideNow(), sideMax()))); }
  }
  function setSideW(w) { state.sideW = w == null ? null : sideClamp(w); paintSideW(); }
  // The four steps a piece moves through, the one it is at marked by a word and aria-current, never by color alone.
  // The last step reads Published, and the line under it says where (mock 2 note 5, Sam's answers of 2026-12-15).
  var TRACK = ["Requested", "Drafting", "Review", "Published"];
  function trackStep(r) {
    var rs = regenState(r);
    if (state.drafting === r.id || (state.draftJob && state.draftJob.id === r.id)) return 1;
    if (rs === "ready") return 2;
    if (rs === "approved" || r.public_listed || r.status === "presented" || (r.url && r.status !== "requested" && r.status !== "draft")) return 3;
    if (r.status === "draft" || (r.url && !rs)) return 2;
    return 0;
  }
  function trackerHtml(r) {
    var at = trackStep(r);
    var whereLine = function () {
      return '<small class="lib-stepwhere">' + (at === 3 ? (r.public_listed ? "in the Public Library" : "in the Team Library") : "Team or Public Library") + "</small>";
    };
    return '<ol class="lib-track" aria-label="Where ' + esc(r.title) + ' stands">' + TRACK.map(function (w, i) {
      // At Review the marker reads Ready for (Sam, 2026-12-15: "Now should be something like Ready").
      return i === at ? '<li class="now" aria-current="step"><span class="lib-stepnow">' + (i === 2 ? "Ready for" : "Now") + "</span>" + esc(w) + (i === 3 ? whereLine() : "") + "</li>"
        : '<li' + (i < at ? ' class="done"' : "") + ">" + esc(w) + '<span class="lib-vh">' + (i < at ? ", done" : ", to come") + "</span>" + (i === 3 ? whereLine() : "") + "</li>";
    }).join("") + "</ol>";
  }
  // ── The Guide (the Team Library mock, Sam, 2026-12-13) ──
  // How the Team Library works, in the same sidebar an open piece uses (its grip, its width, its frozen top row). It
  // takes the place of the Rules for the Library fold that sat under the list; that fold's words are here.
  function guideBtn() {
    return '<button type="button" class="lib-word lib-guidebtn" data-guide="1" aria-expanded="' + !!(state.guide && !state.bar) + '">Guide</button>';
  }
  function guideHtml() {
    var w = Math.min(sideNow(), sideMax());
    var step = function (name, text) { return "<li><b>" + name + ".</b> " + text + "</li>"; };
    return '<aside class="lib-bbar lib-side lib-guide" id="lib-bar" aria-labelledby="lib-bar-t">' +
      '<span class="lib-sgrip" data-sidegrip="1" role="separator" tabindex="0" aria-orientation="vertical" aria-controls="lib-bar"' +
        ' aria-label="Resize the sidebar: drag, or use the Left and Right arrow keys" aria-valuemin="' + SIDE_MIN + '" aria-valuemax="' + sideMax() + '" aria-valuenow="' + w + '"></span>' +
      '<div class="lib-sin"><div class="lib-bhead"><h3 class="lib-bt" id="lib-bar-t" tabindex="-1">How the Team Library works</h3>' +
        '<div class="lib-bacts"><span class="lib-closeword"><button type="button" class="lib-word" data-guideclose="1">Close<span class="lib-vh"> the Guide</span></button></span></div></div>' +
      '<div class="lib-bbody lib-guidebody">' +
        "<p>The Library holds every piece the team makes: pages, decks, documents and films. Each piece keeps one record here and moves through four steps, shown in the Status column and as the tracker at the top of an open piece.</p>" +
        '<ol class="lib-gsteps">' +
          step("Requested", "Press Start a New Document, give the piece a title, and paste or drop what it is based on. Answer the questions it asks first: whether it can go in the Public Library (choose team only for anything sensitive; a team-only piece cannot be published until someone allows it), Keep the document's words as written (for contracts, regulations, memos and quotes) and Include a quiz (a short Take a Quiz section at the end).") +
          step("Drafting", "Press Make the draft. Claude writes the page a part at a time, and a bar shows the time left. Keep the tab open until the draft is stored.") +
          step("Review", "Open the draft to read it under the list. Ask for changes to fix anything: click a common fix or say it in your own words, and Claude drafts the changes on top in about a minute. Every earlier draft stays in the record.") +
          step("Published", "Publish to Internal Library gives the piece its own address for the team. Publish to Public Library lists it where anyone can find it and Sierra can link it.") +
        "</ol>" +
        "<h4>Accessibility</h4>" +
        "<p>Claude checks the accessibility of every piece it drafts. The Public Library lists a piece once a passing accessibility check record exists for that version; until then it stays team only, and people need the phrase to open it. Take off the Public Library takes a piece off the Public Library and leaves it in the Library.</p>" +
        "<h4>Finding a piece</h4>" +
        "<p>Choose your Organization at the top shows that organization's pieces. Use the status chips, the find box, More filters or the column headings to narrow and sort the list. Add tags to a piece so Sierra and the team can find it, and put related pieces in a set of documents. Mark a piece as a Template in its Details, and it shows first when someone starts a new draft.</p>" +
        "<h4>Changing a piece</h4>" +
        "<p>To change a piece already here, press " + esc(REDRAFT) + " on it and say what to change: Claude drafts a web page with a public copy on the piece in about a minute, and a session rebuilds a deck, a document or a file on SharePoint. Each new version is its own file, and the earlier ones stay. With Kind: Keep the original file type, Claude remediates the file itself in this browser; a PDF's pictures come with its words, placed under the steps they show, to cover, crop or leave out before you publish.</p>" +
        "<h4>Where the files live</h4>" +
        "<p>The file lives on the MAP team's SharePoint site: approved pieces in the " +
          '<a href="' + LIBRARY_FOLDER + '" target="_blank" rel="noopener">CPLLibrary folder</a>, drafts in its Drafts folder. The repos keep only the source that rebuilds each piece.</p>' +
        "<h4>The Knowledge Base</h4>" +
        "<p>A piece whose substance is knowledge (a training-facts page, a guide, an explainer's argument) gets a note in the public CPL Knowledge Base through its curation pipeline, and the record links it; a deck, a film or a data piece does not.</p>" +
      "</div></div></aside>";
  }
  function barHtml() {
    if (state.guide && !state.bar) return guideHtml();
    var r = state.bar && byId(state.bar.id);
    if (!r) { state.bar = null; state.full = false; return ""; }
    var mode = state.bar.mode;
    if (mode === "takeoff" && !r.public_listed) mode = state.bar.mode = "view";
    var own = state.message && state.msgFor === r.id ? "" : (state.message && !state.msgFor ? '<p class="lib-msg' + (state.msgErr ? " err" : "") + '" role="status">' + esc(state.message) + "</p>" : "");
    var w = Math.min(sideNow(), sideMax()), dnext = draftNextHere(r);
    return '<aside class="lib-bbar lib-side" id="lib-bar" aria-labelledby="lib-bar-t">' +
      '<span class="lib-sgrip" data-sidegrip="1" role="separator" tabindex="0" aria-orientation="vertical" aria-controls="lib-bar"' +
        ' aria-label="Resize the sidebar: drag, or use the Left and Right arrow keys" aria-valuemin="' + SIDE_MIN + '" aria-valuemax="' + sideMax() + '" aria-valuenow="' + w + '"></span>' +
      '<div class="lib-sin"><div class="lib-bhead">' +
        '<h3 class="lib-bt" id="lib-bar-t" tabindex="-1"><span class="lib-kick">' + esc(SECTION_WORDS[mode === "draft" ? "view" : mode] || "Details") + "</span>" + esc(r.title) + publicTag(r) + "</h3>" +
        '<div class="lib-bacts">' + (mode === "view" || mode === "draft" ? copyCtl(r, "bar") + (r.url ? barWord("data-barfull", r.id, newestDraft(r) && !newestDraft(r).page ? "Open the published page" : "Open full page", "of " + r.title) : "") : "") +
        '<span class="lib-closeword">' + barWord("data-barclose", r.id, "Close", "the sidebar for " + r.title) + "</span></div></div>" +
      // The team-only note is gone from the sidebar (Sam, 2026-12-15); the Team only tag on the title says it.
      '<div class="lib-bbody">' + trackerHtml(r) + (mode === "view" || mode === "draft" ? "" : metaLine(r, true, true)) + own +
        (mode === "draft" ? "" : publishProgress(r) + redraftProgress(r)) +
        (mode === "publish" ? barPubForm(r) : mode === "replace" ? replacePanel(r) : mode === "takeoff" ? takeoffPanel(r) : "") +
        (mode === "view" || mode === "draft" ? panelCard(r, dnext) : "") + "</div>" + (mode === "view" || mode === "draft" ? detFootHtml(r) : "") + "</div></aside>";
  }
  // The draft opens in a section under the list, in the list's column: the list shrinks to a short window above it and
  // the sidebar stays beside both at full height (never a bar of its own). Under the draft, its next steps: Publish to
  // Internal Library (the one filled button), Ask for changes and Publish to Public Library.
  function draftNextHere(r) {
    var n = r && state.bar && state.bar.mode === "draft" && newestDraft(r);
    return !!(n && n.draft && n.draft === state.bar.draft);
  }
  // The page's Close (Sam, 2026-12-15: "The page needs a Close button"): the draft under the list and the full page each
  // keep one bordered Close in a top row that stays in sight while the document scrolls; it returns the focus to the
  // piece's title in the list (data-closeto).
  function closeBtn(attr, val, what, r) {
    return '<button type="button" class="lib-closebtn" ' + attr + '="' + esc(val) + '" data-closeto="' + esc(r.id) + '" aria-label="Close ' + esc(what) + '">Close</button>';
  }
  // The piece's title control in the list (or on its card), else the sidebar's title.
  function focusTitle(id) {
    var t = document.getElementById("libl-tb-" + id);
    if (!t) t = Array.prototype.filter.call(document.querySelectorAll("#" + ROOT_ID + " [data-titleopen]"), function (x) { return x.getAttribute("data-titleopen") === id; })[0];
    if (!t) { focusBar(); return; }
    try { t.focus({ preventScroll: false }); } catch (e) { t.focus(); }
  }
  // The row whose piece is open is marked (Sam, 2026-12-15: "ensure that the selected (clicked on) row maintains focus
  // and the sidebar opens and matches it"): a class and aria-current, beside the word Open, never color alone.
  function markOpenRow(host) {
    var id = state.bar && state.bar.id;
    Array.prototype.forEach.call(host.querySelectorAll("tr.lib-rowcur"), function (tr) { tr.classList.remove("lib-rowcur"); tr.removeAttribute("aria-current"); });
    if (!id) return;
    var t = document.getElementById("libl-tb-" + id), tr = t && t.closest ? t.closest("tr") : null;
    if (tr && host.contains(tr)) { tr.classList.add("lib-rowcur"); tr.setAttribute("aria-current", "true"); }
  }
  // After a press on a row's control, the focus returns to that control once the piece opens (by its id, so it survives
  // the repaints that follow); a control with no id (a card) leaves the focus where showBar put it.
  function refocus(elId) {
    var c = elId && document.getElementById(elId);
    if (!c) return;
    try { c.focus({ preventScroll: true }); } catch (e) { c.focus(); }
  }
  // While a draft is open under the List, the List folds to the open piece's row, so it needs no scroll bar of its
  // own (Sam, 2026-12-15, on the scroll bar mock: "looks good"; a newer word than the Dec 12 short window of rows,
  // which Show the list still brings back). The choice lasts while that piece stays open.
  function listFolded() { return !!(state.bar && state.bar.mode === "draft" && state.view === "list" && state.listOpenFor !== state.bar.id); }
  function listLineHtml() {
    if (!(state.bar && state.bar.mode === "draft") || state.view !== "list") return "";
    return '<p class="lib-hint lib-listline" id="lib-listline" hidden><span id="lib-listsaid" role="status"></span> ' +
      '<button type="button" class="lib-word" id="lib-listfold" data-listfold="1" aria-controls="lib-list"></button></p>';
  }
  function paintListFold() {
    var root = document.getElementById(ROOT_ID), line = document.getElementById("lib-listline"), host = document.getElementById("lib-list");
    if (!root) return;
    var row = host && host.querySelector("tr.lib-rowcur"), fold = listFolded() && !!row;
    root.classList.toggle("lib-listfold", fold);
    if (!line) return;
    line.hidden = !row;  // the open piece is not in the list as filtered: the list keeps its short window, and no line
    if (!row) return;
    var n = host.querySelectorAll("tbody tr").length, b = document.getElementById("lib-listfold"), said = document.getElementById("lib-listsaid");
    if (said) said.textContent = fold ? "Showing the open piece." : "Showing the list.";
    if (b) { b.textContent = fold ? "Show the list (" + n + (n === 1 ? " piece)" : " pieces)") : "Show only the open piece"; b.setAttribute("aria-expanded", String(!fold)); }
  }
  // Show the list and Show only the open piece change the List in place: no repaint, so the open draft keeps its
  // frame, and the draft's head stays where it was in the window.
  function toggleListFold() {
    if (!(state.bar && state.bar.mode === "draft")) return;
    var sec = document.getElementById("lib-draftsec"), was = sec ? sec.getBoundingClientRect().top : 0;
    state.listOpenFor = listFolded() ? state.bar.id : null;
    paintListFold();
    var wrap = document.querySelector("#" + ROOT_ID + " .libl-wrap"), tr = wrap && wrap.querySelector("tr.lib-rowcur");
    if (wrap && tr && !listFolded()) wrap.scrollTop = Math.max(0, tr.offsetTop - 8);
    if (sec && window.scrollBy) window.scrollBy(0, sec.getBoundingClientRect().top - was);
  }
  function draftSecHtml() {
    var r = state.bar && state.bar.mode === "draft" && byId(state.bar.id);
    if (!r) return "";
    // Under the draft: the publish steps. Every redrafting choice is in the sidebar (stateBlock's "side" part).
    var under = draftNextHere(r) && !editingDraft(state.bar.draft) ? stateBlock(r, "under") : "";
    return '<section class="lib-draftsec" id="lib-draftsec" aria-labelledby="lib-draftsec-t">' +
      '<div class="lib-dtop lib-stickytop"><h3 class="lib-bt" id="lib-draftsec-t" tabindex="-1">' + esc(draftNextHere(r) || !state.bar.draft ? (isNewPiece(r) ? "Draft " + draftNumber(r) + " of " : "The draft of ") + r.title : draftLabel(r, state.bar.draft) + " of " + r.title + ", an earlier draft") + "</h3>" +
        // Edit text sits in the top row, which stays in sight while the draft scrolls (Sam, 2026-12-15: "I can't find
        // the button to edit a draft directly in text"), and beside Revise in the sidebar.
        '<div class="lib-bacts">' + editTextWord(r) + exportWords(r, "draft") + copyCtl(r, "draft") + closeBtn("data-barmode", "view", "the draft of " + r.title, r) + "</div></div>" +
      exportSaidHtml("draft") + editTextHtml(r) + draftViewHtml(r) +
      (under ? '<div class="lib-dnext"><p class="lib-hint">Your next step</p>' + under + "</div>" : "") + "</section>";
  }
  // What the taller bar shows: the document itself, in a sandboxed frame (no access to this page or its storage), a
  // player for a video file, or an image; a site that will not show in a frame still opens on its own.
  function docHtml(r) {
    if (!r.url) return '<p class="lib-line">No file is linked yet.</p>';
    if (!/^https:\/\//.test(String(r.url))) return '<p class="lib-line">This file has no https address, so it does not show here.</p>';
    var u = esc(r.url), path = String(r.url).split(/[?#]/)[0];
    var body = /\.(mp4|m4v|webm|mov)$/i.test(path) ? '<video class="lib-doc" controls preload="metadata" src="' + u + '"></video>'
      : /\.(png|jpe?g|gif|webp|svg)$/i.test(path) ? '<img class="lib-doc" alt="' + esc(r.title) + '" src="' + u + '">'
      : '<iframe class="lib-doc" title="' + esc(r.title) + '" src="' + u + '" loading="lazy" referrerpolicy="no-referrer" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms"></iframe>';
    return body + '<p class="lib-line">If it does not show here, its site keeps it out of frames: <a href="' + u + '" target="_blank" rel="noopener">open it on its own site</a>.</p>';
  }
  function fullHtml() {
    var r = state.full && state.bar && byId(state.bar.id);
    if (!r) return "";
    return '<section class="lib-fbar" id="lib-full" aria-labelledby="lib-full-t">' +
      '<div class="lib-bhead lib-stickytop"><h3 class="lib-bt" id="lib-full-t" tabindex="-1">' + esc(r.title) + publicTag(r) + "</h3>" +
        '<div class="lib-bacts">' + editPublicWord(r) + exportWords(r, "full") + copyCtl(r, "full") + closeBtn("data-fullclose", r.id, "the full page of " + r.title, r) + "</div></div>" +
      '<div class="lib-bbody">' + exportSaidHtml("full") + metaLine(r, true) +
        (r.summary ? '<p class="lib-summary">' + esc(r.summary) + "</p>" : "") +
        (r.for_kind ? "<p>Made for: " + esc(forLine(r)) + "</p>" : "") +
        (r.file_name ? "<p>File: " + esc(r.file_name) + "</p>" : "") + docHtml(r) + "</div></section>";
  }
  function barMax() { return Math.round((window.innerHeight || 800) * 0.92); }
  function setBarH(h) {
    h = h == null ? null : Math.max(BAR_MIN, Math.min(barMax(), Math.round(h)));
    state.barH = h;
    var root = document.getElementById(ROOT_ID);
    if (root) { if (h) root.style.setProperty("--lib-bar-h", h + "px"); else root.style.removeProperty("--lib-bar-h"); }
    var g = root && root.querySelector("[data-bargrip]");
    if (g) g.setAttribute("aria-valuenow", String(h || Math.round((window.innerHeight || 800) * 0.5)));
  }
  // The bars sit under the Library's own column, never over the site menu beside it.
  function placeBars() {
    var root = document.getElementById(ROOT_ID);
    if (!root) return;
    // The bars are sections in the page flow now (Sam's ruling 1 on #4501): nothing to place, and no inline width left.
    Array.prototype.forEach.call(root.querySelectorAll(".lib-bbar, .lib-fbar"), function (b) { b.style.left = ""; b.style.right = ""; b.style.width = ""; });
    if (root) return;
    var x = root.getBoundingClientRect ? root.getBoundingClientRect() : null;
    Array.prototype.forEach.call(root.querySelectorAll(".lib-bbar, .lib-fbar"), function (b) {
      if (x && x.width > 0 && window.innerWidth > 560) { b.style.left = Math.max(0, Math.round(x.left)) + "px"; b.style.right = "auto"; b.style.width = Math.round(x.width) + "px"; }
      else { b.style.left = ""; b.style.right = ""; b.style.width = ""; }
    });
  }
  // The List's finder becomes Find a document: a label, the box, Browse to attach inside it, and a drop target. A
  // file dropped or chosen goes to Create or remediate (read in this browser); nothing is uploaded to Storage.
  function findBoxHtml(inputHtml) {
    return '<div class="lib-find" id="lib-find"><label for="' + (inputHtml ? "lib-q" : "libl-find") + '">Find a document</label>' +
      '<div class="lib-findbox">' + (inputHtml || "") + '<span class="lib-browse"><button type="button" class="lib-word" data-browse="1">Browse to attach</button></span>' +
      '<input type="file" id="lib-attach" hidden></div><p class="lib-dropmsg">Drop to add a document</p></div>';
  }
  function decorateFind(host) {
    var q = host && host.querySelector("#libl-find");
    if (!q || q.closest(".lib-find")) return;
    var tmp = document.createElement("div");
    tmp.innerHTML = findBoxHtml("");
    var box = tmp.firstChild;
    q.parentNode.insertBefore(box, q);
    var inner = box.querySelector(".lib-findbox");
    inner.insertBefore(q, inner.firstChild);
    q.removeAttribute("aria-label");
    q.setAttribute("placeholder", FIND_PLACEHOLDER);
    // Clear filters (the Team Library mock, 2026-12-11): the search and the filter back to every piece, any section shut.
    var bar = host.querySelector(".libl-bar");
    if (bar && !bar.querySelector("[data-clearfilters]")) bar.insertAdjacentHTML("beforeend", '<button type="button" class="lib-word lib-clearf" data-clearfilters="1">Clear filters</button>');
    // The list and top (the Team Library mock, Sam, 2026-12-13): Find a document joins the action row before the Guide,
    // and More filters and Clear filters close the status chips' row, so the List's own bar is left empty and hidden.
    // The List keeps its handlers on the nodes it made, and its redraws find More filters by id wherever it sits.
    var act = document.getElementById("lib-actfind"), chips = document.getElementById("lib-stchips");
    if (act) act.insertBefore(box, act.firstChild);
    if (chips && bar) {
      var fl = bar.querySelector("#libl-filters"), clr = bar.querySelector("[data-clearfilters]");
      if (fl) chips.appendChild(fl);
      if (clr) chips.appendChild(clr);
    }
    if (bar && act && !bar.children.length) bar.hidden = true;
  }

  // ── The Team Library hero (Sam's rulings 2 and 3 on #4501; the Team Library mock, 2026-12-11) ──────────────────────
  // The title, Team Library, on the white-to-light-blue wash; the 37 My CPL Story photos cycling in the public Library's
  // curve, 7 seconds each with a 1.2-second fade; each student's story (name, caption, quote) tight against the photo;
  // and the My CPL Story script mark on the photo's lower edge. The stories are read from the story view itself
  // (var S in library/my-cpl-story/index.html), its photos and its mark from its folders, so nothing is copied here but
  // the framing each photo needs in this wider, shorter curve. A hero above the root survives the tab's repaints.
  var STORY_DIR = "library/my-cpl-story/";
  var HERO_MS = 7000;
  // Framing per story key: dy/py the vertical position on desktop and phone, ds/ps a scale on the student and its origin
  // (do), contain to show the whole photo pinned top right on its own edge color (bg). The first eight are COBIx's values
  // in the mock; the rest are measured on the photos (faces kept clear of the mark on the lower edge). The phone values
  // (py) of april, matthewh, connor and joey were re-measured in a 390 by 200 box in S797 (2026-12-12): the earlier
  // ones cut the top of the head; Connor's face fills the box, so the mark meets his left lens at every value.
  // Desktop (dy), S798 (2026-12-12): all 37 photos checked at 1280px for a face under the mark; Jorge, Garet, Corey,
  // Marth, Eric, Connor, David and Doron had a mouth or chin under it and were framed higher (dy 70 to 90%).
  var HERO_FRAME = {
    valencia: { contain: true, ds: "1.2", d0: "100% 0%", bg: "black" },
    ismael: { dy: "62%", py: "55%" }, brody: { dy: "27%", py: "29%" }, luis: { dy: "20%", py: "22%" },
    christian: { dy: "30%", py: "30%" }, randy: { dy: "22%", py: "22%" }, matthewm: { dy: "9%", py: "16%" }, april: { dy: "60%", py: "40%" },
    jorge: { dy: "70%", py: "30%" }, garet: { dy: "70%", py: "22%" }, corey: { dy: "80%", py: "32%" }, koa: { dy: "42%", py: "42%" },
    santiagojr: { dy: "30%", py: "27%", ds: "1.65", ps: "1.65", d0: "56% 38%" }, santiagosr: { dy: "30%", py: "27%", ds: "1.65", ps: "1.65", d0: "28% 38%" },
    nadine: { dy: "12%", py: "15%" }, brandon: { dy: "55%", py: "52%" }, josias: { dy: "20%", py: "22%" }, haley: { dy: "75%", py: "70%" },
    marth: { dy: "90%", py: "42%" }, matthewh: { dy: "22%", py: "16%" }, johnn: { dy: "55%", py: "55%", ds: "1.65", ps: "1.65", d0: "45% 55%" },
    kevin: { contain: true, bg: "kevin" }, eric: { dy: "80%", py: "32%" }, connor: { dy: "90%", py: "28%" },
    julio: { dy: "60%", py: "60%", ds: "1.65", ps: "1.65", d0: "50% 62%" }, david: { dy: "80%", py: "42%" }, joey: { dy: "30%", py: "12%" },
    darrell: { dy: "40%", py: "42%" }, mauricio: { dy: "40%", py: "40%" }, harold: { dy: "60%", py: "55%" }, johnr: { dy: "85%", py: "80%" },
    jason: { dy: "30%", py: "32%" }, rocio: { dy: "40%", py: "42%" }, juan: { dy: "30%", py: "30%" }, sierra: { dy: "75%", py: "70%" },
    doron: { dy: "80%", py: "32%" }, perry: { dy: "75%", py: "70%" }
  };
  var hero = { stories: null, i: 0, timer: null, paused: false, loading: false, failed: false };
  // The story view's caption (#college): the units and their note, then the college; with no unit count, the college.
  function storyCaption(p) {
    // The units as plain text right before the program or pathway (UI spec v8 item 11; library/story_hero.js caption).
    var path = String(p.path || "").trim(), u = p.units ? p.units + " units" : (p.unitsLabel && p.unitsLabel.indexOf("TBD") < 0 ? p.unitsLabel : "");
    if (path) return u ? u + " in " + path : path;
    var lead = p.units ? p.units + " units of CPL" + (p.unitsNote ? " " + p.unitsNote : "") : u;
    return lead ? lead + " at " + p.college : (p.college || "");
  }

  function parseStories(html) {
    var at = String(html || "").indexOf("var S=");
    if (at < 0) return null;
    var line = html.slice(at + 6).split("\n")[0].replace(/;\s*$/, "");
    try {
      var S = JSON.parse(line);
      return Array.isArray(S) ? S.filter(function (p) { return p && p.k && p.photo && !/_cta\./.test(p.photo); }) : null;
    } catch (e) { return null; }
  }
  function heroReduced() { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function heroSign(n) {
    var p = hero.stories && hero.stories[n];
    if (!p) return;
    var set = function (id, v) { var x = document.getElementById(id); if (x) x.textContent = v; };
    set("lib-sig-name", p.name); set("lib-sig-cap", storyCaption(p)); set("lib-sig-head", p.head || "");
    // The name opens the full story (UI spec v8, 2026-12-18, item 12), drawn by the shared hero's popup; the rotation
    // pauses while it is open. Until library/story_hero.js has loaded, the name is plain text.
    var SH = window.CPL_STORY_HERO, nmEl = document.getElementById("lib-sig-name");
    if (SH && SH.nameButton && nmEl) SH.nameButton(nmEl, p, { dir: STORY_DIR, onopen: function () { hero.open = true; heroStop(); }, onclose: function () { hero.open = false; heroPlay(); } });
    // The college logo just after the headline; a story without one gets none, and a logo that fails removes itself.
    var hd = document.getElementById("lib-sig-head"), was = hd && hd.nextElementSibling;
    if (was && was.classList.contains("sh-logo")) was.parentNode.removeChild(was);
    if (hd && p.logo) {
      var img = document.createElement("img");
      img.className = "sh-logo"; img.alt = (p.college || "College") + " logo"; img.decoding = "async";
      img.addEventListener("error", function () { if (img.parentNode) img.parentNode.removeChild(img); });
      img.src = STORY_DIR + p.logo;
      hd.insertAdjacentElement("afterend", img);
    }
  }
  function heroShow(n) {
    var clips = document.querySelectorAll("#lib-teamhero .lib-slide");
    if (!clips.length) return;
    n = ((n % clips.length) + clips.length) % clips.length;
    Array.prototype.forEach.call(clips, function (c, k) { c.classList.toggle("on", k === n); });
    hero.i = n; heroSign(n);
  }
  function heroStop() { if (hero.timer) window.clearInterval(hero.timer); hero.timer = null; }
  function heroPlay() {
    heroStop();
    if (hero.paused || hero.open || heroReduced() || !hero.stories || hero.stories.length < 2) return;
    hero.timer = window.setInterval(function () {
      if (!document.getElementById("lib-teamhero")) { heroStop(); return; }
      heroShow(hero.i + 1);
    }, HERO_MS);
  }
  // A story's framing, as library/story_hero.js framing() holds it for the public heroes: the frame a person set in the
  // My CPL Stories manager rides on the entry (frame: x, y, py, z, fit; S822) and wins over HERO_FRAME; "fit" shows the
  // whole photo over a soft blurred copy of itself. An entry without one is framed by HERO_FRAME, as before.
  function heroNum(v, d, lo, hi) { v = parseFloat(v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; }
  function heroFraming(p) {
    var e = p && p.frame;
    if (e && typeof e === "object") {
      var x = heroNum(e.x, 50, 0, 100), y = heroNum(e.y, 35, 0, 100), py = heroNum(e.py, y, 0, 100), z = heroNum(e.z, 100, 100, 300) / 100;
      // The nudge (UI spec v8): sx, sy move the photo inside its box over a blurred copy (story_hero.js nudge()).
      var sx = heroNum(e.sx, 0, -30, 40), sy = heroNum(e.sy, 0, -40, 40), nd = sx || sy ? "translate:" + sx + "% " + sy + "%" : "";
      return { cls: e.fit ? " fit" : "", back: !!e.fit || !!nd, nudge: nd,
        vars: ["--dx:" + x + "%", "--dy:" + y + "%", "--py:" + py + "%", "--ds:" + z, "--ps:" + z, "--do:" + x + "% " + y + "%", "--po:" + x + "% " + py + "%"] };
    }
    var f = HERO_FRAME[p.k] || {}, v = [];
    if (f.dy) v.push("--dy:" + f.dy);
    if (f.py) v.push("--py:" + f.py);
    if (f.ds) v.push("--ds:" + f.ds);
    if (f.ps) v.push("--ps:" + f.ps);
    if (f.d0) v.push("--do:" + f.d0);
    return { cls: (f.contain ? " contain" : "") + (f.bg ? " bg-" + f.bg : ""), back: false, vars: v };
  }
  // A crop for each view (Sam, 2026-12-18, r-stories-per-view-crop-sam-2026-12-18): a story whose entry carries a Hero
  // header crop (crops.hero_desktop, crops.hero_phone) draws it through library/story_hero.js cropped(), the one copy
  // every hero shares; until that script has loaded, and for a story with no crop, the framing below draws as before.
  function heroSlides() {
    var SH = window.CPL_STORY_HERO, any = false;
    var out = hero.stories.map(function (p, n) {
      var fr = heroFraming(p), vars = fr.vars, src = esc(STORY_DIR + p.photo);
      var old = (fr.back ? '<img class="sh-back" src="' + src + '" alt="" aria-hidden="true" decoding="async" loading="lazy"' +
          (fr.nudge ? ' style="' + HERO_BACK + '"' : "") + ">" : "") +
        '<img src="' + src + '" alt="" decoding="async"' + (n ? ' loading="lazy"' : "") + (fr.nudge ? ' style="position:relative;' + fr.nudge + '"' : "") + ">";
      var crop = SH && SH.cropped ? SH.cropped(p, src, "hero_desktop", "hero_phone", 560, old, n ? ' loading="lazy"' : "") : null;
      if (crop) any = true;
      return '<div class="lib-slide' + fr.cls + (n === hero.i ? " on" : "") + '"' +
        (vars.length ? ' style="' + vars.join(";") + '"' : "") + ">" + (crop || old) + "</div>";
    }).join("");
    if (any) SH.cropCss();
    return out;
  }
  function heroHasCrops() { return (hero.stories || []).some(function (p) { return p && p.crops && typeof p.crops === "object" && (p.crops.hero_desktop || p.crops.hero_phone); }); }
  var HERO_BACK = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 50%;transform:scale(1.15);transform-origin:50% 50%;filter:blur(18px) brightness(.8)";
  function heroFill() {
    var ph = document.getElementById("lib-hero-photo");
    if (!ph || !hero.stories || ph.getAttribute("data-filled")) return;
    ph.setAttribute("data-filled", "1");
    ph.insertAdjacentHTML("afterbegin", heroSlides());
    var pb = document.getElementById("lib-hero-pause");
    if (pb) pb.hidden = hero.stories.length < 2;
    heroShow(hero.i);
    heroPlay();
  }
  function heroPopupJs() {
    if (window.CPL_STORY_HERO || document.getElementById("lib-sh-js")) return;
    var sc = document.createElement("script");
    sc.id = "lib-sh-js"; sc.src = "library/story_hero.js"; sc.async = true;
    sc.onload = function () {
      if (!hero.stories) return;
      // The hero was filled before the shared script arrived: a story with a crop is drawn again, now with its crop.
      var ph = document.getElementById("lib-hero-photo");
      if (ph && ph.getAttribute("data-filled") && heroHasCrops()) {
        Array.prototype.forEach.call(ph.querySelectorAll(".lib-slide"), function (el) { el.parentNode.removeChild(el); });
        ph.insertAdjacentHTML("afterbegin", heroSlides());
        heroShow(hero.i);
      }
      heroSign(hero.i);
    };
    (document.head || document.body).appendChild(sc);
  }
  function heroLoad() {
    heroPopupJs();
    if (hero.stories || hero.loading || hero.failed) return;
    hero.loading = true;
    window.fetch(STORY_DIR + "index.html").then(function (res) { return res.ok ? res.text() : ""; }).then(function (html) {
      hero.loading = false;
      hero.stories = parseStories(html);
      if (!hero.stories || !hero.stories.length) { hero.stories = null; hero.failed = true; return; }
      heroFill();
    }, function () { hero.loading = false; hero.failed = true; });
  }
  var heroWired = false;
  function ensureHero() {
    var root = document.getElementById(ROOT_ID);
    if (!root || !root.parentNode) return;
    var h = document.getElementById("lib-teamhero");
    if (!h) {
      h = document.createElement("header");
      h.className = "lib-teamhero";
      h.id = "lib-teamhero";
      h.innerHTML = '<div class="lib-hero-text"><h2 class="lib-hero-title">Team Library</h2></div>' +
        '<div class="lib-hero-photo" id="lib-hero-photo"><span class="lib-markwrap" aria-hidden="true"><span class="lib-mark"></span></span>' +
        '<button type="button" class="lib-hero-pause" id="lib-hero-pause" hidden>' + (hero.paused ? "Play photos" : "Pause photos") + "</button></div>" +
        '<div class="lib-sig"><p class="nm" id="lib-sig-name"></p><p class="cap" id="lib-sig-cap"></p><p class="hd" id="lib-sig-head"></p></div>';
      h.style.setProperty("--sigmask", "url(" + STORY_DIR + "assets/sam_signature.png)");
      root.parentNode.insertBefore(h, root);
      h.querySelector("#lib-hero-pause").addEventListener("click", function (e) {
        hero.paused = !hero.paused;
        e.currentTarget.textContent = hero.paused ? "Play photos" : "Pause photos";
        if (hero.paused) heroStop(); else heroPlay();
      });
    }
    if (!heroWired) {
      heroWired = true;
      // Cycling pauses while the browser tab is hidden and resumes unless the reader paused it.
      document.addEventListener("visibilitychange", function () { if (document.hidden) heroStop(); else heroPlay(); });
    }
    if (hero.stories) heroFill(); else heroLoad();
    ensureTips();
  }

  // ── One sentence per control (the Team Library mock, 2026-12-11) ──────────────────────────────────────────────────
  // Every button in the Library tab carries one plain sentence saying what it does, worded from the handler it runs. The
  // sentence shows on hover, on keyboard focus and on a long press on a phone, and a screen reader hears it through
  // aria-describedby. A press that showed the sentence does not act; a tap acts as usual.
  var TIP_ATTR = {
    "data-lockask": "Asks you to confirm a change to whether this piece can go in the Public Library.",
    "data-lockyes": "Saves the answer, with your name and the time, on the record.",
    "data-lockno": "Leaves the answer as it is.",
    "data-baropen": "Opens this piece's details.",
    "data-barkw": "Opens this piece's details at its keywords, the words Sierra finds it by, so you can add or remove them.",
    "data-bartakeoff": "Opens the step that takes this piece off the Public Library.",
    "data-barpub": "Opens the Publish step, filled in from the record; a piece is listed once its accessibility check has passed.",
    "data-barrep": "Opens the step to put a new version in place; the current file stays in the history as an earlier version.",
    "data-barback": "Scrolls back up to the row you opened; on a phone it closes the section and returns to that row.",
    "data-barclose": "Closes the sidebar and gives the list its width back.",
    "data-barfull": "Shows the piece itself in a section under this one.",
    "data-fullclose": "Closes the piece's full page and leaves its details open.",
    "data-barcopy": "Copies a link that opens this piece's details; teammates need the phrase to open it.",
    "data-barmode": "Closes this step without saving anything and goes back to the piece's details.",
    "data-edittext": "Lets you type corrections straight into the draft's headings, paragraphs, list items and quiz; nothing is saved until you press Save.",
    "data-editsave": "Saves your corrections as the newest draft and checks its accessibility again; the public copy stays until you replace it.",
    "data-editcancel": "Stops editing and drops what you typed; the draft stays as it was.",
    "data-editundo": "Puts the draft from before the text edit back as the newest draft; the edited one stays in the record's history.",
    "data-editpublic": "Starts a draft from the public copy and lets you type corrections into it; the public copy stays until you replace it.",
    "data-exportpdf": "Opens your browser's print window on this page; choose Save as PDF there to keep the file.",
    "data-exportword": "Saves this page to your downloads as a Word file that keeps its headings, lists, tables and links.",
    "data-makenewest": "Makes a copy of this earlier draft the newest draft; the draft that was newest stays in the record, and Restore undoes it.",
    "data-draftearlier": "Opens this draft under the list to read, export or edit.",
    "data-barpiece": "Opens this piece's details.",
    "data-kwdel": "Takes this tag off the piece; nothing changes until you save.",
    "data-detcancel": "Discards your changes and shows the record as it was.",
    "data-unpub": "Takes the piece off the Public Library; the team keeps the record, and people need the phrase to open it.",
    "data-retire": "Delete: asks first, then takes the piece off the list; the history keeps a copy.",
    "data-retireyes": "Takes the record off the list now; the history keeps it, so it can be brought back.",
    "data-retireno": "Keeps the record on the list.",
    "data-edittop": "Opens the record's fields so you can change them; the history keeps the record as it was.",
    "data-editcancel": "Closes the fields without saving anything.",
    "data-fromit": "Starts a new piece that copies this one's purpose and audience.",
    "data-restore": "Puts this earlier version back as the current one; the history records who did it.",
    "data-browse": "Opens your files, so you can choose one to add or remediate.",
    "data-clearfilters": "Clears the search, the status chip and the filter, and closes any open section.",
    "data-guide": "Opens How the Team Library works in the sidebar beside the list.",
    "data-guideclose": "Closes the Guide and gives the list its width back.",
    "data-stchip": "Shows only the pieces at this step; All shows every piece.",
    "data-view": "Shows the Library in this view.",
    "data-kind": "Shows only pieces of this kind.",
    "data-madefor": "Shows only pieces made for this audience.",
    "data-flag": "Shows only the pieces this count names; press it again to show every piece.",
    "data-toggle": "Shows or hides this piece's details on its card.",
    "data-copy": "Copies the link to the piece's file.",
    "data-file": "Opens the form to file this piece: where its file lives and its link.",
    "data-brief": "Copies the brief a new session needs to make this piece.",
    "data-revise": "Opens a box to say what should change, so Claude or a session redrafts the piece.",
    "data-request": "Opens the request this piece is waiting on.",
    "data-draftopen": "Opens the newest draft in the section under the list, at an address you can copy for the team.",
    "data-titleopen": "Opens this piece's newest draft, or its page when no draft is newer.",
    "data-kwpick": "Adds this tag, used on another piece, to this one.",
    "data-kwaddbtn": "Adds the tag typed in the box.",
    "data-askchip": "Adds these words to What to change; press it again to take them out.",
    "data-draftretry": "Tries the draft again from the same request.",
    "data-change": "Opens the request again, so you can change what you asked for.",
    "data-keep": "Keeps the public copy as it is and closes the draft.",
    "data-startover": "Clears the draft and starts the request again from the start.",
    "data-fixask": "Sends these fixes to the drafter as a new request on the piece.",
    "data-pub": "Opens the form to list this piece in the Public Library.",
    "data-pubtop": "Opens the form to list this piece in the Public Library.",
    "data-pubcancel": "Closes the Publish form without listing anything.",
    "data-pubask": "Asks first, then lists the piece in the Public Library.",
    "data-pubaskno": "Closes the question without listing anything.",
    "data-pubnow": "Publishes the draft now, without waiting for the next scheduled run.",
    "data-picsopen": "Shows or hides the pictures taken from the file, to check each before publishing.",
    "data-picedit": "Opens this picture so you can cover a part of it or keep only a part.",
    "data-picout": "Leaves this picture out of the piece.",
    "data-picback": "Puts this picture back in the piece.",
    "data-piccover": "Covers the part you marked, so it never shows.",
    "data-piccrop": "Keeps only the part you marked.",
    "data-piccancel": "Closes the picture without changing it.",
    "data-picsize": "Sets how big this picture shows on the page: 25, 50, 75 or 100 percent. Drag it or use the arrow keys.",
    "data-otherways": "Shows or hides the other ways to make this draft.",
    "data-srcadd": "Adds this document to the ones the drafter works from.",
    "data-srcdel": "Takes this document off the list the drafter works from.",
    "data-cbdocs": "Opens the place to add a document for the drafter to work from.",
    "data-cbname": "Lets you change the name the request is filed under.",
    "data-cboxcancel": "Closes the box without saving the request.",
    "data-formcancel": "Closes the form without saving anything.",
    "data-dupopen": "Opens the piece that already has this title and occasion.",
    "data-dupver": "Adds what you are making as a new version of the piece that already exists.",
    "data-dupgo": "Starts a separate piece even though one with this title and occasion exists.",
    "data-unpick": "Clears the file you chose.",
    "data-unpiece": "Clears the piece you chose.",
    "data-remgo": "Downloads the remediated file to your computer.",
    "data-remzoom": "Shows this slide larger or smaller.",
    "data-remat": "Shows this slide larger.",
    "data-remshow": "Shows the accessibility report now.",
    "data-remai": "Asks Claude to draft the text this item needs.",
    "data-remaiall": "Asks Claude to draft text for every picture that needs it.",
    "data-remscriptai": "Asks Claude to draft the script for this slide.",
    "data-remfile": "Files the remediated document in the Library as a record.",
    "data-remclose": "Closes the accessibility report; nothing is saved to the Library.",
    "data-newver": "Adds the file as a new version of the piece."
  };
  var TIP_WORD = {
    "Start": "Starts the work this box describes, from your instructions and any file or link you gave.",
    "Save": "Saves your changes to the record; the history keeps the earlier record, so it can be undone.",
    "Publish": "Lists the piece in the Public Library, where anyone can find it and Sierra can link it.",
    "Cancel": "Closes this step without saving anything.",
    "Close": "Closes this without saving anything.",
    "Pause photos": "Stops the student photos from changing.",
    "Play photos": "Starts the student photos changing again, every 7 seconds."
  };
  function tipFor(b) {
    var attrs = b.attributes || [];
    for (var i = 0; i < attrs.length; i++) if (TIP_ATTR[attrs[i].name]) return TIP_ATTR[attrs[i].name];
    if (/(^| )libl-sort( |$)/.test(b.className || "")) {
      var w0 = (b.firstChild && b.firstChild.nodeType === 3 ? b.firstChild.nodeValue : b.textContent).trim();
      return "Sorts the list by " + w0 + "; press it again to reverse the order.";
    }
    var w = (b.firstChild && b.firstChild.nodeType === 3 ? b.firstChild.nodeValue : b.textContent).trim();
    if (TIP_WORD[w]) return TIP_WORD[w];
    if (/^Show [\d,]+ more$/.test(w)) return "Shows the next rows of the list.";
    if (b.type === "submit") return "Saves this form and finishes the step.";
    return "";
  }
  var tip = { box: null, store: null, ids: {}, n: 0, current: null, hideT: null, pressT: null, pressed: false, obs: null };
  function tipId(text) {
    if (!tip.ids[text]) {
      var sp = document.createElement("span");
      sp.id = tip.ids[text] = "lib-tip-" + (++tip.n);
      sp.textContent = text;
      tip.store.appendChild(sp);
    }
    return tip.ids[text];
  }
  // Each Library button gets its sentence; the List's own redraws and every repaint are caught by one observer.
  // A table cell also gets its column's name, which a phone shows before the value.
  function tipAnnotate() {
    var pane = document.getElementById("tab-library");
    if (!pane || !tip.store) return;
    Array.prototype.forEach.call(pane.querySelectorAll("button"), function (b) {
      var t = tipFor(b);
      if (!t) return;
      var id = tipId(t);
      if (b.getAttribute("aria-describedby") !== id) b.setAttribute("aria-describedby", id);
      if (b.getAttribute("data-tipped") !== "1") b.setAttribute("data-tipped", "1");
    });
    Array.prototype.forEach.call(pane.querySelectorAll(".libl-table"), function (tb) {
      var hs = Array.prototype.map.call(tb.querySelectorAll("thead th"), function (th) { var s = th.querySelector(".libl-sort"); return s && s.firstChild ? String(s.firstChild.nodeValue || "").trim() : ""; });
      Array.prototype.forEach.call(tb.querySelectorAll("tbody tr"), function (tr) {
        Array.prototype.forEach.call(tr.children, function (td, k) { if (k && hs[k] && td.getAttribute("data-h") !== hs[k]) td.setAttribute("data-h", hs[k]); });
      });
    });
  }
  function tipShow(b) {
    var id = b.getAttribute("aria-describedby"), sp = id && document.getElementById(id);
    if (!sp || !tip.box) return;
    clearTimeout(tip.hideT); tip.current = b;
    tip.box.textContent = sp.textContent; tip.box.hidden = false;
    var r = b.getBoundingClientRect(), bw = tip.box.offsetWidth, bh = tip.box.offsetHeight;
    var vw = document.documentElement.clientWidth || window.innerWidth || 0, vh = window.innerHeight || 0;
    tip.box.style.left = Math.max(8, Math.min(r.left, vw - bw - 8)) + "px";
    tip.box.style.top = (r.bottom + 6 + bh <= vh - 8 ? r.bottom + 6 : Math.max(8, r.top - bh - 6)) + "px";
  }
  function tipHide(now) {
    clearTimeout(tip.hideT);
    tip.hideT = setTimeout(function () { if (tip.box) tip.box.hidden = true; tip.current = null; }, now ? 0 : 150);
  }
  function ensureTips() {
    var pane = document.getElementById("tab-library");
    if (!pane) return;
    if (!tip.store) {
      tip.store = document.createElement("div"); tip.store.id = "lib-tips"; pane.appendChild(tip.store);
      tip.box = document.createElement("div"); tip.box.className = "lib-tipbox"; tip.box.hidden = true; tip.box.setAttribute("aria-hidden", "true");
      document.body.appendChild(tip.box);
      var tipped = function (e) { return e.target && e.target.closest ? e.target.closest("#tab-library button[data-tipped]") : null; };
      document.addEventListener("mouseover", function (e) { var b = tipped(e); if (b) tipShow(b); });
      document.addEventListener("mouseout", function (e) { if (tipped(e)) tipHide(); });
      document.addEventListener("focusin", function (e) { var b = tipped(e); if (b) tipShow(b); else if (tip.current) tipHide(true); });
      document.addEventListener("focusout", function (e) { if (tipped(e)) tipHide(true); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && tip.box && !tip.box.hidden) tipHide(true); });
      window.addEventListener("scroll", function () { if (tip.current && tip.box && !tip.box.hidden) { if (tip.current.isConnected) tipShow(tip.current); else tipHide(true); } }, { passive: true });
      document.addEventListener("touchstart", function (e) {
        var b = tipped(e); tip.pressed = false;
        if (!b) { if (tip.current) tipHide(true); return; }
        tip.pressT = setTimeout(function () { tip.pressed = true; tipShow(b); }, 500);
      }, { passive: true });
      document.addEventListener("touchend", function () { clearTimeout(tip.pressT); }, { passive: true });
      document.addEventListener("touchmove", function () { clearTimeout(tip.pressT); }, { passive: true });
      document.addEventListener("click", function (e) { if (tip.pressed && tipped(e)) { tip.pressed = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
      document.addEventListener("contextmenu", function (e) { if (tipped(e)) e.preventDefault(); });
      if (window.MutationObserver) {
        tip.obs = new MutationObserver(function () { if (tip.current && !tip.current.isConnected) tipHide(true); tipAnnotate(); });
        tip.obs.observe(pane, { childList: true, subtree: true });
      }
    }
    tipAnnotate();
  }

  function render() {
    var root = document.getElementById(ROOT_ID);
    if (!root) return;
    ensureCss();
    pollChecks();
    root.style.cssText = "";
    root.classList.remove("lib-hasbar");
    root.classList.remove("lib-listfold");
    // The Team Library mock (Sam, 2026-12-11): the hero above the root carries the title, Team Library, with no gold
    // rule and no welcome line; the view tabs follow it.
    ensureHero();
    ensureOrgPick();
    var head = "";
    // Three views as tabs (Sam, Open Asks Sheet 121 card 1, 2026-10-23, and the mock): the List, the Cards and the
    // Knowledge Base reading portal. Memory is the site's own tab, linked, not a second one here.
    head += '<div class="lib-views" role="group" aria-label="Library views">' +
      '<button type="button" data-view="list" aria-pressed="' + (state.view === "list") + '">List</button>' +
      '<button type="button" data-view="cards" aria-pressed="' + (state.view === "cards") + '">Cards</button>' +
      '<button type="button" data-view="kb" aria-pressed="' + (state.view === "kb") + '">Knowledge Base</button>' +
      '<a class="lib-memlink" href="#memory">Memory</a></div>';
    var kbView = document.getElementById("library-kb");
    if (state.view === "kb") {
      root.innerHTML = head + '<p class="lib-line">The team’s reading pages over the public CPL Knowledge Base. A piece whose substance is knowledge links its KB note from its record, and the No KB note filter lists the ones still without one.</p>';
      if (kbView) kbView.hidden = false;
      return;
    }
    if (kbView) kbView.hidden = true;

    if (!unlocked()) {
      root.innerHTML = head;
      if (window.CPL_TEAM_PHRASE && typeof window.CPL_TEAM_PHRASE.lockedBanner === "function") {
        root.appendChild(quietLock(window.CPL_TEAM_PHRASE.lockedBanner({ what: "The Library" })));
      } else {
        root.insertAdjacentHTML("beforeend", '<p class="lib-empty">The Library opens with the team phrase. Unlock at the top right of the page (Account on a phone); a teammate who already has the phrase can give it to you.</p>');
      }
      return;
    }
    if (state.error) { root.innerHTML = head + '<p class="lib-msg err" role="alert">' + esc(state.error) + "</p>"; return; }
    if (!state.rows) { root.innerHTML = head + '<p class="lib-line">Loading the Library&hellip;</p>'; return; }

    var rows = registerRows(state.rows);
    var counts = {};
    FLAG_ORDER.concat(REM_FLAG_ORDER).forEach(function (k) { counts[k] = rows.filter(function (r) { return flagsOf(r).indexOf(k) >= 0; }).length; });
    var flagBtns = FLAG_ORDER.filter(function (k) { return counts[k] > 0; }).map(function (k) {
      return '<button type="button" class="lib-flag" data-flag="' + k + '" aria-pressed="' + (state.flag === k) + '"><span class="n">' +
        counts[k] + '</span><span class="w">' + esc(FLAGS[k].count) + "</span></button>";
    }).join("");
    var remBtns = REM_FLAG_ORDER.map(function (k) {
      return '<button type="button" class="lib-flag rem" data-flag="' + k + '" aria-pressed="' + (state.flag === k) + '"' + (counts[k] ? "" : " disabled") + '><span class="n">' +
        counts[k] + '</span><span class="w">' + esc(FLAGS[k].count) + "</span></button>";
    }).join("");
    var attention = '<div class="lib-attention"><section class="lib-flaggroup" aria-labelledby="lib-att-h"><h2 class="lib-h" id="lib-att-h">Needs attention</h2>' +
      (flagBtns ? '<div class="lib-flagrow">' + flagBtns + "</div>" : '<p class="lib-clear">Nothing. Every piece is filed and has an audience.</p>') + "</section>" +
      '<section class="lib-flaggroup" aria-labelledby="lib-remflags-h"><h2 class="lib-h" id="lib-remflags-h">Remediation</h2><div class="lib-flagrow">' + remBtns + "</div></section></div>";

    var segBtn = function (k, label) { return '<button type="button" data-kind="' + k + '" aria-pressed="' + (state.kind === k) + '">' + label + "</button>"; };
    var forBtn = function (k, label) { return '<button type="button" data-madefor="' + k + '" aria-pressed="' + (state.madeFor === k) + '">' + esc(label) + "</button>"; };
    var presentFor = {}, forNames = {};
    rows.forEach(function (r) { if (r.for_kind) presentFor[r.for_kind] = true; if (r.for_name) forNames[r.for_name] = true; });
    var nameOpts = Object.keys(forNames).sort().map(function (n) { return opt(n, n, state.forName); }).join("");
    var more = '<div class="lib-controls">' +
      '<div class="lib-field"><span class="lib-seglabel" id="lib-kind-l">Kind</span><div class="lib-seg" role="group" aria-labelledby="lib-kind-l">' +
      segBtn("all", "All") + segBtn("visual", "Visuals") + segBtn("deck", "Decks") + segBtn("spreadsheet", "Spreadsheets") + segBtn("film", "Videos") + segBtn("document", "Documents") + "</div></div>" +
      '<div class="lib-field"><span class="lib-seglabel" id="lib-for-l">Made for</span><div class="lib-seg" role="group" aria-labelledby="lib-for-l">' +
      forBtn("all", "All") + FOR_ORDER.filter(function (k) { return k !== "other" || presentFor.other; }).map(function (k) { return forBtn(k, FOR_PLURAL[k]); }).join("") + "</div></div>" +
      '<div class="lib-field"><label for="lib-for">For</label><select id="lib-for">' + opt("all", "Anyone we made something for", state.forName) + nameOpts + "</select></div>" +
      '<div class="lib-field"><label for="lib-seen">Seen by</label><select id="lib-seen">' + opt("all", "Anyone", state.seen) +
      seenChoices(state.seen).map(function (x) { return opt(x[0], x[1], state.seen); }).join("") + opt("unset", "Not set", state.seen) + "</select></div>" +
      '<div class="lib-field"><label for="lib-status">Status</label><select id="lib-status">' + opt("all", "Any", state.status) + opt("draft", "Draft", state.status) +
      opt("approved", "Approved", state.status) + opt("presented", "Presented", state.status) + opt("unset", "Not set", state.status) + "</select></div>" +
      // The Template filter (#3560): templates are starting points for pieces with a similar purpose.
      (publishingReady() ? '<div class="lib-field"><label for="lib-tpl">Templates</label><select id="lib-tpl">' + opt("all", "All pieces", state.tpl ? "only" : "all") +
        opt("only", "Templates only", state.tpl ? "only" : "all") + "</select></div>" : "") +
      "</div>" + attention;
    // The Cards' top (Sam's mock): Find a document, one filter and a count; the rest of the filters fold under More
    // filters, out of the way until wanted.
    var controls = '<section aria-label="Find in the Library"><div class="lib-top-controls">' +
      findBoxHtml('<input id="lib-q" type="search" autocomplete="off" placeholder="' + esc(FIND_PLACEHOLDER) + '" value="' + esc(state.q) + '">') +
      '<div class="lib-onefilter"><label for="lib-cfilter">Filter</label><select id="lib-cfilter">' + opt("all", "All pieces", state.cfilter) +
        opt("draft", "Draft", state.cfilter) + opt("approved", "Approved", state.cfilter) + opt("public", "In the Public Library", state.cfilter) + "</select></div>" + guideBtn() + "</div>" +
      '<details class="lib-morefilters"' + (state.moreFilters ? " open" : "") + '><summary>More filters</summary>' + more + "</details>" +
      '<details class="lib-boxfold" id="lib-boxfold"' + (state.boxOpen || state.pick || state.rem || state.form || state.piece ? " open" : "") + "><summary>Start a New Document</summary>" +
      datalists() + panelHtml() + "</details>" +
      (state.message && !state.msgFor ? '<p class="lib-msg' + (state.msgErr ? " err" : "") + '" role="status">' + esc(state.message) + "</p>" : "");

    controls += '<p class="lib-line" role="status" id="lib-count">' + countLine(state.rows) + "</p></section>";
    var list = devHtml(state.rows) + '<div id="lib-register">' + listHtml(state.rows) + "</div>";
    if (state.view === "list") {
      // The List: the box to create or remediate, then every piece as a row; Open brings a piece up in the bar.
      // The box folds in the List (the Commons' fold): shut until opened, open while something in it is under way.
      var busyBox = !!(state.pick || state.rem || state.form || state.piece);
      // The action row (the Team Library mock, Sam, 2026-12-13): Start a New Document, the one filled button; Find a
      // document; and the Guide. Find moves here from the List's own bar once the List draws (decorateFind). While the
      // box is open it takes the row's width and Find and the Guide wait under it, so the button never moves.
      controls = '<div class="lib-actrow" id="lib-actrow"><details class="lib-boxfold" id="lib-boxfold"' + (state.boxOpen || busyBox ? " open" : "") + '><summary>Start a New Document</summary>' +
        '<section aria-label="Create or remediate">' + datalists() + panelHtml() + "</section></details>" +
        '<div class="lib-actfind" id="lib-actfind">' + guideBtn() + "</div></div>" + '<section aria-label="Messages">' +
        (state.message && !state.msgFor ? '<p class="lib-msg' + (state.msgErr ? " err" : "") + '" role="status">' + esc(state.message) + "</p>" : "") + "</section>";
      list = listHost();
    }

    // A full repaint (a filter click, Retire's question) must not wipe what was
    // typed into an open form. Restore only into the SAME form: the edit ids are
    // shared by every record, so a value typed for one must not land in another.
    var typed = {};
    Array.prototype.forEach.call(root.querySelectorAll("input[id^='la-'],select[id^='la-'],input[id^='le-'],select[id^='le-'],textarea[id^='le-'],input[id^='ls-'],select[id^='ls-'],textarea[id^='ls-'],input[id^='lc-link'],input[id^='lc-by'],textarea[id^='lc-'],input[id^='ro-'],textarea[id^='cb-'],input[id^='cb-link'],input[id^='cb-by']"), function (n) { typed[n.id] = n.value; });
    var sameAdd = painted.formFor === state.formFor && painted.form === !!state.form;
    var sameEdit = painted.edit === state.edit;
    var focusId = document.activeElement && document.activeElement.id;
    // The open Details section edits the record in place, so its typed values survive a repaint like Edit details' did.
    if (state.bar && (state.bar.mode === "view" || state.bar.mode === "draft")) state.edit = state.bar.id;
    if (state.detReset) { Object.keys(typed).forEach(function (id) { if (id.indexOf("le-") === 0) delete typed[id]; }); state.detReset = false; sameEdit = false; }
    // An open piece: the list's column (the list, then the draft when it is open) and the sidebar beside it.
    var side = barHtml();
    root.innerHTML = side ? head + '<div class="lib-split"><div class="lib-main">' + controls + list + listLineHtml() + draftSecHtml() + "</div>" + side + "</div>" + fullHtml()
      : head + controls + list + fullHtml();
    paintSideW();
    var lh = document.getElementById("lib-list"), E = lh && listEngine();
    if (E) { E.render(lh); decorateFind(lh); markOpenRow(lh); fitList(); }
    fillDraftFrame();
    Object.keys(typed).forEach(function (id) {
      if ((id.indexOf("la-") === 0 && !sameAdd) || (id.indexOf("le-") === 0 && !sameEdit) || false) return;
      var n = document.getElementById(id); if (n) n.value = typed[id];
    });
    painted = { form: !!state.form, formFor: state.formFor, edit: state.edit };
    // The list shrinks to a short window only while the draft is open under it; beside the sidebar it keeps its rows.
    if (state.bar && state.bar.mode === "draft") root.classList.add("lib-hasbar");
    paintListFold();
    var pane = document.getElementById("tab-library");
    if (pane) pane.classList.toggle("lib-secopen", !!state.bar);
    paintDirty();
    ensureTips();
    if (focusId) { var again = document.getElementById(focusId); if (again && again.focus) again.focus(); }
  }
  // The Library's lock says one word, Unlock, and who to ask for the phrase (Sam's mock, 2026-12-02). The shared
  // banner keeps its box; its words here say what is locked and who to ask, with no Sign in.
  function quietLock(node) {
    if (!node) return node;
    var head = node.firstChild;
    if (head && head.nodeType === 1) head.textContent = "The Library stays hidden until you unlock it with the team phrase. Ask a teammate who already has the phrase.";
    var box = Array.prototype.filter.call(node.children, function (c) { return !!c.querySelector("input"); })[0];
    while (box && box.nextSibling) node.removeChild(box.nextSibling);   // the line that points to the same box elsewhere
    return node;
  }

  // The List and its side panel fill the window below where the List starts (Sam, 2026-11-25). The height sits on the
  // root, which the List's own redraws leave alone, so opening a row's panel keeps it.
  function fitList() {
    if (!window.document) return;  // a toggle that lands after the page has gone
    var root = document.getElementById(ROOT_ID), w = root && root.querySelector(".libl-wrap");
    if (!w || !window.innerHeight) return;
    var top = w.getBoundingClientRect().top + (window.pageYOffset || 0);
    root.style.setProperty("--lib-fill-h", Math.max(240, Math.floor(window.innerHeight - top - 16)) + "px");
  }

  // ── events (delegated on the root, wired once) ──────────────────────────────
  function readAddForm() {
    var g = function (id) { var n = document.getElementById(id); return n ? n.value.trim() : ""; };
    return { url: g("la-url"), title: g("la-title"), kind: g("la-kind"), occasion: g("la-occasion"),
      seen_by: g("la-seen"), status: g("la-status"), by: g("la-by"), knowledge: g("la-knowledge"), kb_note: g("la-kbnote") };
  }

  function submitAdd() {
    var f = readAddForm();
    if (!/^https:\/\//.test(f.url)) { say("The link must start with https://.", true); render(); return; }
    if (!f.by) { say("Add your name, so the record says who filed it.", true); render(); return; }
    rememberAuthor(f.by);
    var filing = state.formFor;
    var p;
    var drafted = false;
    if (filing) {
      var fr = byId(filing) || {};
      var body = { url: f.url, home: homeForUrl(f.url), updated_by: f.by };
      // A requested piece's first file makes it a Draft, step 2 of In development, as the
      // brief's paste promises; and a record filed without a date takes the day it is filed.
      if (fr.status === "requested") { body.status = "draft"; drafted = true; }
      if (!fr.made_on) body.made_on = today();
      p = write(TABLE_URL + "?id=eq." + encodeURIComponent(filing), { method: "PATCH", body: body });
    } else {
      if (!f.title) { say("Add a title.", true); render(); return; }
      var madeFor = readFor("la"), fp = forProblem(madeFor);
      if (fp) { say(fp, true); render(); return; }
      p = write(TABLE_URL, { method: "POST", body: {
        slug: slugFor(f.title), title: f.title, kind: f.kind || "deck", occasion: f.occasion || null,
        made_on: today(), seen_by: f.seen_by || null, status: f.status || null,
        url: f.url, home: homeForUrl(f.url), added_by: f.by,
        for_kind: madeFor.for_kind, for_category: madeFor.for_category, for_name: madeFor.for_name,
        knowledge: knowledgeValue(f.knowledge, f.kb_note), kb_note: f.kb_note || null
      } });
    }
    p.then(function () {
      say(!filing ? "Added to the Library." : drafted ? "Filed. The record links to the file and is now a Draft, under In development."
        : "Filed. The record now links to the file.");
      if (state.piece) clearPiece();
      state.form = null; state.formFor = null; delete state.forPick.la;
      return load();
    }).catch(function (e) { state.busy = false; say(e.message, true); render(); });
  }

  // The record pair a college's visual is (the first twelve were filed this way by the
  // CPL Opportunity side sessions, 2026-10-21): the live page, and the workbook its
  // Download CPL Extract makes, which is filed once the .xlsx is in SharePoint.
  function collegePair(name, occasion, by) {
    var base = collegeSlug(name), when = today();
    var made = by + ", from the Library tab, " + when;
    var project = name + ": CPL Opportunity Analysis";
    return [{
      slug: "cpl-opportunity-" + base + "-visual", title: name + ": CPL Opportunity Analysis", kind: "visual",
      occasion: occasion || null, made_on: when, version: "1", status: "draft", seen_by: "colleges",
      home: "web", url: OPPORTUNITY_PAGE + encodeURIComponent(name), file_type: "html", extent: "One page",
      summary: name + "'s COCI programs and courses, its MAP exhibits (AP and IB excluded), and the statewide credit recommendations it could adopt, each with a Request Adopt link to MAP.",
      rebuild_from: "cpl-project-tracker/college_cpl_workbook.js and library/cpl-opportunity/index.html (built in the browser from published data); the MAP team's notes for this college in library/cpl-opportunity/notes/" + base + ".json",
      note: "Live page: it rebuilds from the current data on each visit.",
      for_kind: "college", for_name: name, made_by: made, added_by: by, project: project
    }, {
      slug: "cpl-opportunity-" + base + "-workbook", title: name + ": CPL Opportunity Analysis (workbook)", kind: "spreadsheet",
      occasion: occasion || null, made_on: when, version: "1", status: "draft", seen_by: "colleges",
      home: "not_filed", url: null, file_type: "xlsx", extent: "Six tabs",
      summary: "The Excel analysis for " + name + ": Download CPL Extract on its CPL Opportunity page, then file the .xlsx here.",
      rebuild_from: "Download CPL Extract on the " + name + " page (cpl-project-tracker/college_cpl_workbook.js)",
      note: "File it once the .xlsx is in SharePoint CPLLibrary.",
      for_kind: "college", for_name: name, made_by: made, added_by: by, project: project
    }];
  }

  // A college's visual (Sam, Sheet 120 cards 1 and 4): its record pair is written at once.
  function makePair(name, occasion, by, lock) {
    if (!name) { sayPanel("Name the college the visual is for."); render(); return; }
    var college = state.names && state.names.length ? mapCollege(name) : name;
    if (!college) { sayPanel("Pick the college from MAP's list (start typing its name), so the filter matches the CPL Pathways pick."); render(); return; }
    var pair = collegePair(college, occasion, by);
    var have = (state.rows || []).filter(function (r) { return r.slug === pair[0].slug || r.slug === pair[1].slug; });
    // The pair's slugs are fixed, so a second pair would overwrite the first: the person chooses instead.
    if (have.length) { askDuplicate(have.filter(function (r) { return r.slug === pair[0].slug; })[0] || have[0]); return; }
    state.dupOk = null; state.dupAsk = null;
    if (lock) pair.forEach(function (x) { Object.keys(lock).forEach(function (k) { if (lock[k] !== undefined) x[k] = lock[k]; }); });
    write(TABLE_URL, { method: "POST", body: pair[0] }).then(function () {
      return write(TABLE_URL, { method: "POST", body: pair[1] });
    }).then(function () {
      say("Made. " + college + "'s CPL Opportunity page and its workbook are in the Library, Made for College. List the page publicly when it is ready.");
      delete state.forPick.ls; state.src.ls = []; state.startPub = null;
      return load();
    }).catch(function (e) { state.busy = false; sayPanel(e.message); render(); });
  }

  function copyRequest(id) {
    var r = byId(id);
    if (!r) return;
    state.requestShown[id] = true;
    var text = requestText(r);
    var fallback = function () {
      say("Select the request and copy it."); render();
      var t = document.getElementById("lib-r-" + id); if (t) { t.focus(); t.select(); }
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { say("Copied. Paste it into a new session, or leave it for the scheduled run."); render(); }, fallback);
      } else fallback();
    } catch (e) { fallback(); }
  }

  function copyBrief(id) {
    var r = byId(id);
    if (!r) return;
    state.briefShown[id] = true;
    var text = briefText(r);
    var fallback = function () {
      say("Select the brief and copy it."); render();
      var t = document.getElementById("lib-b-" + id); if (t) { t.focus(); t.select(); }
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { say("Copied. Paste it into a new session."); render(); }, fallback);
      } else fallback();
    } catch (e) { fallback(); }
  }

  function submitEdit(id) {
    var g = function (x) { var n = document.getElementById(x); return n ? n.value.trim() : ""; };
    var by = g("le-by"), url = g("le-url");
    if (!by) { say("Add your name, so the history says who changed it.", true); render(); return; }
    if (url && !/^https:\/\//.test(url)) { say("The link must start with https://.", true); render(); return; }
    var madeFor = readFor("le"), fp = forProblem(madeFor);
    if (fp) { say(fp, true); render(); return; }
    rememberAuthor(by);
    var body = { status: g("le-status") || null, seen_by: g("le-seen") || null, updated_by: by,
      for_kind: madeFor.for_kind, for_category: madeFor.for_category, for_name: madeFor.for_name,
      project: g("le-project") || null };
    // The Knowledge Base fields left the Details form (Sam, 2026-12-13): a form without them leaves the record's as they are.
    if (document.getElementById("le-knowledge")) { body.knowledge = knowledgeValue(g("le-knowledge"), g("le-kbnote")); body.kb_note = g("le-kbnote") || null; }
    // Made by (item 9) when the form shows it.
    if (document.getElementById("le-madeby")) body.made_by = g("le-madeby") || null;
    // A record with a link keeps it: the field is read-only, and Replace with a new version changes the file (S782).
    // A piece with no box (it drafts on its card, item 15) sends no url at all.
    var lu = document.getElementById("le-url");
    if (lu && !lu.readOnly) { body.url = url || null; body.home = url ? homeForUrl(url) : "not_filed"; }
    var tpl = document.getElementById("le-template");
    if (tpl) body.template = !!tpl.checked;
    // What a template is for (item 10), once the column exists; cleared when the box is not ticked.
    if (tpl && document.getElementById("le-tpluse")) body.template_use = tpl.checked ? (g("le-tpluse").slice(0, TPL_USE_MAX) || null) : null;
    // A piece started as a brief has no date until it is made; one that moves past Requested
    // without one takes today's, so it sorts with its peers rather than last.
    var r = byId(id) || {};
    if (!r.made_on && body.status && body.status !== "requested") body.made_on = today();
    // The one Details section: the record's fields PATCH only when one of them changed, and the keywords Sierra finds it
    // by go through cpl_library_set_public() only when they changed.
    var inPlace = !!document.querySelector('form.lib-detform[data-editform="' + id + '"]');
    var kw = inPlace && state.kw && state.kw.id === id ? state.kw.list.slice() : null;
    var kwChanged = !!kw && kw.join("\u0001") !== tagSort(topicsOf(r)).join("\u0001");
    var fieldsChanged = !inPlace || Array.prototype.some.call(document.querySelectorAll('form.lib-detform input:not(#le-by):not(#le-kwadd),form.lib-detform select'), function (n) {
      if (n.readOnly) return false;
      return n.type === "checkbox" ? n.checked !== n.defaultChecked : n.tagName === "SELECT" ? !(n.options[n.selectedIndex] || {}).defaultSelected : n.value !== n.defaultValue;
    });
    var first = fieldsChanged ? write(TABLE_URL + "?id=eq." + encodeURIComponent(id), { method: "PATCH", body: body }) : Promise.resolve();
    first.then(function () { return kwChanged ? saveTopics(r, kw, by) : null; }).then(function () {
      say("Saved. The earlier version is in the history.");
      state.edit = inPlace ? id : null; state.retireAsk = null; state.kw = null; state.detReset = true; delete state.forPick.le; clearPiece();
      return load();
    }).catch(function (e) { state.busy = false; say(e.message, true); render(); });
  }

  // Replace the public copy: the draft on the card becomes the public copy in the next
  // run. The request keeps everything it had and gains who approved it, and when.
  // A draft with pictures is published only once someone says they looked at them (a screen can show a name).
  function picsGate(r, ticked) {
    return livePics(r).length ? '<label class="lib-check" for="ro-pics-' + esc(r.id) + '"><input type="checkbox" id="ro-pics-' + esc(r.id) + '"' + (ticked ? " checked" : "") + "> I checked each picture: no name, personal address or student record shows</label>" : "";
  }
  // Publish to Internal Library or Publish to Public Library on a new piece's ready draft (#3560), and Replace the public
  // copy on a revision. No approval from Sam: whoever presses it approves the draft for the publish run, and the record
  // keeps the library it was published to (publish_target). A new piece then starts the publish run at once for a
  // signed-in reviewer (COBIx on #3560: no second press), through Publish now's own holds.
  function approveRegen(id, target) {
    var r = byId(id);
    if (!r || regenState(r) !== "ready") return;
    var pk = document.getElementById("ro-pics-" + id);
    if (pk && !pk.checked) { sayOn(id, "Check the pictures first, then tick the box beside " + (isNewPiece(r) ? (target === "public" ? "Publish to Public Library" : "Publish to Internal Library") : "Replace the public copy") + ".", true); render(); return; }
    var n = document.getElementById("ro-by-" + id), by = (n ? n.value.trim() : "") || storedAuthor();
    if (!by) { sayOn(id, "Add your name, so the record says who approved the draft.", true); render(); return; }
    rememberAuthor(by);
    var regen = {};
    Object.keys(r.regen).forEach(function (k) { regen[k] = r.regen[k]; });
    regen.approved_at = new Date().toISOString(); regen.approved_by = by;
    // The tick is recorded with the approval (COBIx on #3095): library_publish.py publishes pictures only with it.
    if (pk && pk.checked) { regen.pictures_checked_by = by; regen.pictures_checked_at = regen.approved_at; }
    var fresh = isNewPiece(r), toPublic = fresh && target === "public" && publishingReady();
    var body = { regen: regen, updated_by: by };
    if (fresh && publishingReady()) body.publish_target = toPublic ? "public" : "internal";
    state.pubAsk = null;
    write(TABLE_URL + "?id=eq." + encodeURIComponent(id), { method: "PATCH", body: body }).then(function () {
      sayOn(id, !fresh ? "Approved. The draft becomes the public copy within three hours."
        : toPublic ? "Published to the Public Library. It goes up on its own page within three hours, in the Internal Library, and the Public Library lists it once its accessibility check passes."
        : "Published to the Internal Library. It goes up on its own page within three hours.");
      return load().then(function () {
        focusState(id);
        if (fresh && reviewerToken() && awaitsPublishRun(byId(id))) return publishNow(id);
      });
    }).catch(function (e) { state.busy = false; sayOn(id, e.message, true); render(); });
  }
  // Publish to Public Library on a piece already on its page (#3560): with a passing check for the version it names
  // now, it lists through cpl_library_set_public(); without one, the record keeps the choice and the piece stays in
  // the Internal Library until its check passes. The tables absent, nothing is written.
  function publishPublicPage(id) {
    var r = byId(id);
    if (!r || !r.url || r.public_listed) return;
    var gate = publicGate(r);
    if (gate.absent) { say(gate.why, true); render(); return; }
    if (gate.ok) { setPublic(id, true); return; }
    var by = storedAuthor() || null, pf = readPubFields(r), token = reviewerToken();
    write(TABLE_URL + "?id=eq." + encodeURIComponent(id), { method: "PATCH", body: { publish_target: "public", updated_by: by } }).then(function () {
      // The summary and topics change only inside cpl_library_set_public() (cpl_library_guard_public refuses a PATCH).
      // Called with p_listed false it needs no check record and leaves the piece unlisted; the check run lists it with
      // this summary once its check passes.
      if (!pf.sum || (!token && !teamPhrase())) return;
      return window.fetch(SET_PUBLIC_URL, {
        method: "POST",
        headers: token ? { apikey: SUPABASE_ANON, Authorization: "Bearer " + token, "Content-Type": "application/json" }
                       : headers({ "Content-Type": "application/json" }),
        body: JSON.stringify({ p_slug: r.slug, p_listed: false, p_summary: pf.sum, p_topics: pf.topics, p_by: by })
      }).then(function (res) {
        if (!res.ok) return res.text().then(function (t) { throw new Error("It waits for its check, but the public summary was refused (" + res.status + "). " + String(t || "").slice(0, 200)); });
      });
    }).then(function () {
      say("Saved. It stays in the Internal Library, and the Public Library lists it once its accessibility check passes.");
      state.pub = null;
      return load();
    }).catch(function (e) { state.busy = false; say(e.message, true); render(); });
  }

  function setPublic(id, listed) {
    var r = byId(id);
    if (!r) return;
    var token = reviewerToken();
    if (!token && !teamPhrase()) { say("Listing in the public library needs the team phrase or your reviewer sign-in. Enter the phrase, or sign in at the top right of the page (Account on a phone), then try again.", true); render(); return; }
    var body = { p_slug: r.slug, p_listed: listed, p_by: storedAuthor() || null };
    if (listed) {
      var pf = readPubFields(r), sum = pf.sum, topics = pf.topics;
      var shared = document.getElementById("lp-shared");
      if (!sum) { say("Add a public summary. It is what the public page and Sierra show.", true); render(); return; }
      if (shared && !shared.checked) { say("Set the claude.ai link to public first, then tick the box.", true); render(); return; }
      body.p_summary = sum; body.p_topics = topics;
      // The one gate on the Public Library (#3560): a passing check record for the version the record names now.
      var gate = publicGate(r);
      if (!gate.ok) { say(gate.why, true); render(); return; }
    }
    // Public includes Internal: the record keeps the choice first, so a listing refused below still leaves it waiting.
    var first = listed && publishingReady() && r.publish_target !== "public"
      ? write(TABLE_URL + "?id=eq." + encodeURIComponent(id), { method: "PATCH", body: { publish_target: "public", updated_by: storedAuthor() || null } })
      : Promise.resolve();
    first.then(function () {
      state.busy = true; render();
      return window.fetch(SET_PUBLIC_URL, {
        method: "POST",
        headers: token ? { apikey: SUPABASE_ANON, Authorization: "Bearer " + token, "Content-Type": "application/json" }
                       : headers({ "Content-Type": "application/json" }),
        body: JSON.stringify(body)
      });
    }).then(function (res) {
      state.busy = false;
      if (!res.ok) return res.text().then(function (t) {
        throw new Error(/accessibility check record/i.test(t) ? "The database refused the listing: the Public Library lists a piece only with a passing accessibility check record for the page it names now." : /reviewer|team phrase/i.test(t) ? "The database wants the team phrase or a reviewer sign-in for this. Enter the phrase, or sign in from About, and try again." : "The listing was refused (" + res.status + "). " + String(t || "").slice(0, 200));
      });
      say(listed ? "Published to the Public Library. Anyone can find it there now, and Sierra can link it."
        : "Removed from the Public Library. It stays in the Internal Library.");
      state.pub = null;
      return load();
    }).catch(function (e) { state.busy = false; say(e.message, true); render(); });
  }

  // Delete (Sam, 2026-12-13: "i need a way to delete a document from the list"; "delete should wipe it (the same
  // version) from the public library as well"). A listed piece comes off the Public Library first, through
  // cpl_library_set_public() as Take off does; then retired_at takes it off the list. The history keeps the record,
  // so a delete can be undone, and the publish run removes a deleted piece's public page.
  function retire(id) {
    var r = byId(id);
    var by = (document.getElementById("le-by") || {}).value || storedAuthor();
    if (!by) { say("Add your name, so the history says who deleted it.", true); render(); return; }
    rememberAuthor(by);
    var wasPublic = !!(r && r.public_listed);
    var unlist = wasPublic ? (function () {
      var token = reviewerToken();
      return window.fetch(SET_PUBLIC_URL, {
        method: "POST",
        headers: token ? { apikey: SUPABASE_ANON, Authorization: "Bearer " + token, "Content-Type": "application/json" }
                       : headers({ "Content-Type": "application/json" }),
        body: JSON.stringify({ p_slug: r.slug, p_listed: false, p_by: by })
      }).then(function (res) {
        if (!res.ok) return res.text().then(function (t) { throw new Error("The piece could not come off the Public Library, so it was not deleted: " + (t || res.status)); });
      });
    })() : Promise.resolve();
    state.busy = true;
    unlist.then(function () {
      return write(TABLE_URL + "?id=eq." + encodeURIComponent(id), { method: "PATCH",
        body: { retired_at: new Date().toISOString(), updated_by: by } });
    }).then(function () {
      state.busy = false;
      say(wasPublic ? "Deleted. It left the list and the Public Library; its public page goes at the next publish run. The history keeps a copy."
                    : "Deleted. It left the list, and the history keeps a copy.");
      state.edit = null; state.retireAsk = null; state.open[id] = false; clearPiece();
      return load();
    }).catch(function (e) { state.busy = false; say(e.message, true); render(); });
  }

  function copyLink(btn, id) {
    var r = byId(id), slot = document.getElementById("lib-c-" + id);
    if (!r || !r.url) return;
    var done = function () { btn.textContent = "Copied"; setTimeout(function () { btn.textContent = "Copy link"; }, 1800); };
    var fallback = function () {
      if (!slot) return;
      slot.innerHTML = '<input type="text" readonly aria-label="Link to copy" value="' + esc(r.url) + '">';
      var inp = slot.querySelector("input"); inp.focus(); inp.select();
      btn.textContent = "Select and copy";
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(r.url).then(done, fallback);
      else fallback();
    } catch (e) { fallback(); }
  }

  function focusBar() { var t = (state.bar && state.bar.mode === "draft" && document.getElementById("lib-draftsec-t")) || document.getElementById("lib-bar-t"); if (t) { try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); } } }
  var painted = { form: false, formFor: null, edit: null };
  var wired = false;
  function wire(root) {
    if (wired) return;
    wired = true;
    // Drag across a picture being covered or cropped: the part follows the pointer, and the numbers follow the part.
    var picDrag = null;
    var picAt = function (e, area) {
      var b = area.getBoundingClientRect();
      return { x: Math.min(100, Math.max(0, (e.clientX - b.left) / (b.width || 1) * 100)), y: Math.min(100, Math.max(0, (e.clientY - b.top) / (b.height || 1) * 100)) };
    };
    var picMove = function (e) {
      if (!picDrag || !state.picEdit) return;
      var at = picAt(e, picDrag.area), ed = state.picEdit;
      ed.l = Math.min(picDrag.x, at.x); ed.t = Math.min(picDrag.y, at.y); ed.w = Math.max(1, Math.abs(at.x - picDrag.x)); ed.h = Math.max(1, Math.abs(at.y - picDrag.y));
      drawPicBox();
      ["l", "t", "w", "h"].forEach(function (k) { var f = document.getElementById("pe-" + k + "-" + ed.id); if (f) f.value = Math.round(ed[k]); });
    };
    root.addEventListener("pointerdown", function (e) {
      var area = e.target.closest ? e.target.closest("[data-picarea]") : null, ed = state.picEdit;
      if (!area || !ed || area.getAttribute("data-picarea") !== ed.id + ":" + ed.n) return;
      e.preventDefault();
      var at = picAt(e, area); picDrag = { area: area, x: at.x, y: at.y };
    });
    root.addEventListener("pointermove", picMove);
    root.addEventListener("pointerup", function (e) { picMove(e); picDrag = null; });
    root.addEventListener("input", function (e) {
      if (e.target.closest && e.target.closest("form.lib-detform") && e.target.id !== "le-by" && e.target.id !== "le-kwadd") paintDirty();
      var pf = e.target.closest ? e.target.closest("form[data-barpubform]") : null;
      if (pf) { syncPubForm(pf); return; }
      var rf = e.target.closest ? e.target.closest("form[data-repform]") : null;
      if (rf) { syncRepForm(rf); return; }
      if (e.target.getAttribute && e.target.getAttribute("data-picsize")) { showPicSize(e.target); return; }
      if (e.target.getAttribute && e.target.getAttribute("data-picnum") && state.picEdit) { state.picEdit[e.target.getAttribute("data-picnum")] = parseFloat(e.target.value) || 0; clampPicEdit(); drawPicBox(); return; }
      if (e.target.id === "lib-q") { state.q = e.target.value; renderList(); }
      else if (e.target.id === "lc-piece") {
        var pr0 = pieceByLabel(e.target.value);
        if (pr0) { e.target.value = ""; openCardBox(pr0.id); }
      }
      else if (e.target.id === "lc-link" && !state.piece) {
        var pl = pieceByLink(e.target.value);
        if (pl) { var lv = e.target.value.trim(); e.target.value = ""; knownLink(pl, lv); }
      }
      else if (e.target.getAttribute && e.target.getAttribute("data-remscript") && state.rem) {
        state.rem.scripts[e.target.getAttribute("data-remscript")] = e.target.value; state.rem.touched = true;
      }
      else if (e.target.getAttribute && e.target.getAttribute("data-remtext") && state.rem) {
        var k0 = e.target.getAttribute("data-remtext");
        state.rem.answers[k0] = state.rem.answers[k0] || {}; state.rem.answers[k0].text = e.target.value; state.rem.answers[k0].fromQr = false; state.rem.touched = true;
        state.rem.edited[k0] = true;
        paintProgress();
      }
    });
    // The List's box fold: a toggle does not bubble, so it is caught on the way down.
    root.addEventListener("toggle", function (e) {
      if (e.target && e.target.id === "lib-boxfold") {
        state.boxOpen = e.target.open;
        // Starting a new document closes the sidebar of the piece open before it (Sam, 2026-12-15).
        if (e.target.open && (state.bar || state.guide)) { closeBar(); state.guide = false; render(); }
      }
      if (e.target && e.target.id === "ls-more") state.moreOpen = e.target.open;
      if (e.target && e.target.classList && e.target.classList.contains("lib-morefilters")) state.moreFilters = e.target.open;
    }, true);
    root.addEventListener("change", function (e) {
      // Ticking Template shows the field that says what it is a template for (item 10).
      var tb = e.target.getAttribute && e.target.getAttribute("data-tplbox");
      if (tb) { var tw = document.getElementById(tb + "-tpluse-w"); if (tw) { tw.hidden = !e.target.checked; if (e.target.checked) { var tu = document.getElementById(tb + "-tpluse"); if (tu) tu.focus(); } } }
      if (e.target.closest && e.target.closest("form.lib-detform") && e.target.id !== "le-by" && e.target.id !== "le-kwadd") paintDirty();
      // The Start form's team-only question, kept for the visit so a repaint shows the answer given.
      if (e.target.name === "lsp-pub") { state.startPub = e.target.value === "yes"; return; }
      // The sidebar's answer to it, kept for the visit the same way.
      if (/^dn-pub-/.test(e.target.name || "")) { (state.sbPub = state.sbPub || {})[e.target.name.slice(7)] = e.target.value === "yes"; return; }
      // Include a quiz and Keep the document's words as written, kept for the visit so a repaint shows them as ticked.
      var rf0 = e.target.getAttribute && e.target.getAttribute("data-reqflag");
      if (rf0) { var rr0 = byId(rf0); if (rr0) state.reqFlags[rf0] = flagsFor(rr0); return; }
      if (e.target.id === "le-knowledge") {
        var kbRow = document.getElementById("le-kbnote-row"), kbIn = document.getElementById("le-kbnote");
        if (kbRow) kbRow.hidden = e.target.value !== "yes" && !(kbIn && kbIn.value);
      }
      var pf2 = e.target.closest ? e.target.closest("form[data-barpubform]") : null;
      if (pf2) { syncPubForm(pf2); return; }
      if (e.target.getAttribute && e.target.getAttribute("data-picsize")) { savePicSize(e.target); return; }
      // Browse to attach: the file goes to Create or remediate, read in this browser; nothing is uploaded.
      if (e.target.id === "lib-attach") {
        var af = e.target.files && e.target.files[0];
        e.target.value = "";
        if (af) { state.boxOpen = true; takeFile(af); }
        return;
      }
      if (e.target.id === "lib-cfilter") {
        state.cfilter = e.target.value;
        state.status = e.target.value === "draft" || e.target.value === "approved" ? e.target.value : "all";
        state.pubOnly = e.target.value === "public";
        render(); var cf = document.getElementById("lib-cfilter"); if (cf) cf.focus();
        return;
      }
      if (e.target.getAttribute && e.target.getAttribute("data-cbfile") && e.target.files && e.target.files[0]) { addCardFile(e.target.getAttribute("data-cbfile"), e.target.files[0]); return; }
      if (e.target.getAttribute && e.target.getAttribute("data-newdoc") && e.target.files && e.target.files[0]) { addNewPieceFile(e.target.getAttribute("data-newdoc"), e.target.files[0]); return; }
      if (e.target.id === "lib-seen") { state.seen = e.target.value; render(); }
      else if (e.target.id === "lib-status") { state.status = e.target.value; render(); }
      else if (e.target.id === "lib-tpl") { state.tpl = e.target.value === "only"; render(); }
      else if (e.target.id === "lib-for") { state.forName = e.target.value; render(); }
      else if (e.target.id === "lc-file-next") {
        var nf = e.target.files && e.target.files[0];
        if (!nf) return;
        if (!REMEDIABLE[extOf(nf.name)]) { say(whyNot(extOf(nf.name)), true); render(); return; }
        if (remUnsaved(state.rem) && !window.confirm("Open " + nf.name + "? This report's answers are not in a downloaded file yet, and they will go.")) { e.target.value = ""; return; }
        setPick({ name: nf.name, file: nf });
        startRemediate(state.pick);
      }
      else if (e.target.getAttribute && e.target.getAttribute("data-resume")) {
        var rf = e.target.files && e.target.files[0], rid = e.target.getAttribute("data-resume");
        e.target.value = "";
        resumeFile(rid, rf);
      }
      else if (e.target.id === "lc-file") {
        var fl = e.target.files && e.target.files[0];
        if (fl) takeFile(fl);
      }
      else if (e.target.name === "lc-piece-use") {
        setPieceUse(e.target.value); render();
        var pu0 = document.getElementById("lc-pu-" + e.target.value); if (pu0) pu0.focus();
      }
      // The choice shows or hides a new piece's fields and changes what Start does, so the panel repaints (2026-11-06).
      else if (e.target.name === "lc-use") { state.use = e.target.value; state.useChosen = state.pick ? { name: state.pick.name, use: state.use } : null; render(); }
      else if (e.target.name === "lc-notes") { state.notesMode = e.target.value; }
      else if (e.target.id === "lc-autodraft") { state.autoDraft = e.target.checked; }
      else if (e.target.getAttribute && e.target.getAttribute("data-remoff") && state.rem) {
        var k2 = e.target.getAttribute("data-remoff");
        state.rem.answers[k2] = state.rem.answers[k2] || {}; state.rem.answers[k2].off = e.target.checked; state.rem.touched = true;
      }
      else if (e.target.getAttribute && e.target.getAttribute("data-remcheck") && state.rem) { state.rem.kept[e.target.getAttribute("data-remcheck")] = e.target.checked; paintProgress(); }
      else if (e.target.getAttribute && e.target.getAttribute("data-remdec") && state.rem) {
        var k1 = e.target.getAttribute("data-remdec");
        state.rem.answers[k1] = state.rem.answers[k1] || {}; state.rem.answers[k1].decorative = e.target.checked; state.rem.edited[k1] = true; state.rem.touched = true;
        render(); var cb = root.querySelector('[data-remdec="' + k1 + '"]'); if (cb) cb.focus();
      }
      else if (e.target.getAttribute && e.target.getAttribute("data-remfix") && state.rem) {
        var k2 = e.target.getAttribute("data-remfix");
        state.rem.answers[k2] = { fix: e.target.checked }; state.rem.touched = true; paintProgress();
      }
      else if (/^(la|ls|le|sb)-forkind$/.test(e.target.id || "")) {
        // The type picked decides which fields follow it; repaint, keeping the caret's owner.
        var pfx = e.target.id.slice(0, 2);
        state.forPick[pfx] = e.target.value;
        if (e.target.value === "college" || e.target.value === "district") loadNames();
        render();
        var again = document.getElementById(pfx + "-forkind"); if (again) again.focus();
      }
    });
    // Two drop targets: the top box, and a card's Revise box (Sam, 2026-11-10: "I can drop files when starting at
    // the beginning, but not when revising"; the card's box had no drop target, so the browser took the file).
    // Find a document (Sam's mock, 2026-12-02) is a third: it highlights and says "Drop to add a document" while a file
    // is over it, and a file dropped there goes to Create or remediate, read in this browser (no Storage upload).
    var dropOf = function (e) { return e.target.closest && (e.target.closest("#lib-drop") || e.target.closest("form[data-cboxform]") || e.target.closest("[data-newdrop]") || e.target.closest(".lib-find")); };
    root.addEventListener("dragover", function (e) {
      var d = dropOf(e); if (d) { e.preventDefault(); d.classList.add("over"); }
    });
    root.addEventListener("dragleave", function (e) {
      var d = dropOf(e); if (d) d.classList.remove("over");
    });
    root.addEventListener("drop", function (e) {
      var d = dropOf(e);
      if (!d) return;
      e.preventDefault(); d.classList.remove("over");
      var fl = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (!fl) return;
      if (d.getAttribute("data-cboxform")) addCardFile(d.getAttribute("data-cboxform"), fl);
      else if (d.getAttribute("data-newdrop")) addNewPieceFile(d.getAttribute("data-newdrop"), fl);
      else { if (d.classList.contains("lib-find")) state.boxOpen = true; takeFile(fl); }
    });
    root.addEventListener("submit", function (e) {
      e.preventDefault();
      var v0;
      if (e.target.id === "lib-addform") submitAdd();
      else if (e.target.getAttribute("data-editform")) submitEdit(e.target.getAttribute("data-editform"));
      else if (e.target.getAttribute("data-pubform")) publishPublicPage(e.target.getAttribute("data-pubform"));
      else if ((v0 = e.target.getAttribute("data-barpubform"))) barPublish(v0);
      else if ((v0 = e.target.getAttribute("data-repform"))) submitReplace(v0);
      else if ((v0 = e.target.getAttribute("data-regenokform"))) approveRegen(v0, state.pubAsk && state.pubAsk.id === v0 ? "public" : "internal");
      else if (e.target.getAttribute("data-draftnowform")) {
        var dnId = e.target.getAttribute("data-draftnowform");
        if (e.target.classList.contains("lib-sbform")) saveSettingsThenDraft(dnId); else draftNow(dnId);
      }
      else if (e.target.getAttribute("data-cboxform")) submitCardBox(e.target.getAttribute("data-cboxform"));
    });
    root.addEventListener("click", function (e) {
      var go = e.target.closest ? e.target.closest("[data-remgoto]") : null;
      if (go && root.contains(go)) { remGoto(go.getAttribute("data-remgoto")); return; }
      var b = e.target.closest ? e.target.closest("button") : null;
      if (!b || !root.contains(b)) return;
      var v;
      if ((v = b.getAttribute("data-askchip"))) { askChip(b); return; }
      // A status chip filters the list to the step it counts; All, or the chip already pressed, shows every piece.
      if ((v = b.getAttribute("data-stchip"))) {
        state.chip = v === "all" || String(state.chip) === v ? null : +v;
        state.ls.limit = undefined;
        render();
        var cb = document.querySelector('[data-stchip="' + (state.chip == null ? "all" : state.chip) + '"]'); if (cb) cb.focus();
        return;
      }
      // The Guide opens How the Team Library works in the sidebar, in place of an open piece (one sidebar at a time).
      if (b.getAttribute("data-guide")) { closeBar(); state.guide = true; render(); focusBar(); return; }
      if (b.getAttribute("data-guideclose")) { state.guide = false; render(); var gb = root.querySelector("[data-guide]"); if (gb) gb.focus(); return; }
      if ((v = b.getAttribute("data-baropen"))) {
        if (state.view === "list") openInList(v); else openBar(v, "view");
        say(""); render(); showBar(); refocus(b.id);
      }
      // The title opens the piece's newest draft (Sam, 2026-12-12, item 2), or its page when no draft is newer, or its
      // Details when it has neither yet.
      else if ((v = b.getAttribute("data-titleopen"))) {
        var tr0 = byId(v), tn = tr0 && newestDraft(tr0);
        var pressed = b.id;
        if (tn && tn.draft) { if (state.view === "list") { state.ls.f = ""; state.ls.q = ""; } openDraft(tn.draft, v); refocus(pressed); }
        // A file that opens on its own site still opens its piece in the sidebar, so the sidebar matches the row pressed.
        else if (tn && tn.url && !tn.page) {
          window.open(tn.url, "_blank", "noopener");
          if (state.view === "list") openInList(v); else openBar(v, "view");
          say(""); render(); refocus(pressed);
        }
        else {
          if (state.view === "list") openInList(v); else openBar(v, "view");
          if (tn && tn.page) state.full = true;
          say(""); render(); showBar(); refocus(pressed);
        }
      }
      // Edit keywords opens Details at the keywords field (the Team Library mock, 2026-12-11).
      else if ((v = b.getAttribute("data-barkw"))) {
        if (state.view === "list") openInList(v); else openBar(v, "view");
        say(""); render();
        var kwIn = document.getElementById("le-kwadd");
        if (kwIn) { if (kwIn.scrollIntoView) kwIn.scrollIntoView({ block: "center" }); try { kwIn.focus({ preventScroll: true }); } catch (e1) { kwIn.focus(); } }
      }
      else if (b.getAttribute("data-clearfilters")) {
        var CL0 = state.ls; CL0.f = ""; CL0.q = ""; CL0.limit = undefined; state.chip = null; closeBar(); state.guide = false; say(""); render();
        var qf = document.getElementById("libl-find"); if (qf) qf.focus();
      }
      else if ((v = b.getAttribute("data-bartakeoff"))) { openBar(v, "takeoff"); say(""); render(); showBar(); }
      // Back to list: on a desktop it scrolls up to the row and leaves the section open; on a phone it closes the section.
      else if ((v = b.getAttribute("data-barback"))) {
        var phone = window.matchMedia && window.matchMedia("(max-width: 560px)").matches;
        if (phone) { closeBar(); render(); }
        var rowOpen = root.querySelector('#lib-list [data-baropen="' + v + '"]');
        if (rowOpen) { if (rowOpen.scrollIntoView) rowOpen.scrollIntoView({ block: "center" }); try { rowOpen.focus({ preventScroll: true }); } catch (e2) { rowOpen.focus(); } }
      }
      else if ((v = b.getAttribute("data-kwdel"))) {
        var kr = byId(state.kw && state.kw.id);
        if (kr) {
          var kn = +v, kl = kwDraft(kr); kl.splice(kn, 1);
          kwRepaint(kr);
          var nx = document.querySelector('[data-kwdel="' + Math.min(kn, kl.length - 1) + '"]') || document.getElementById("le-kwadd"); if (nx) nx.focus();
        }
      }
      // The Add word beside the tag box adds what is typed there; the box keeps the focus for the next.
      else if (b.getAttribute("data-kwaddbtn")) {
        var ka = document.getElementById("le-kwadd");
        if (ka) { kwAdd(ka); var ka2 = document.getElementById("le-kwadd"); if (ka2) { try { ka2.focus({ preventScroll: true }); } catch (e5) { ka2.focus(); } } }
      }
      // A keyword another piece uses, added with one press (item 5); the box keeps the focus for the next.
      else if ((v = b.getAttribute("data-kwpick"))) {
        var pr0 = byId(state.kw && state.kw.id);
        if (pr0) { kwAddWords(pr0, v); kwRepaint(pr0); var ki = document.getElementById("le-kwadd"); if (ki) { try { ki.focus({ preventScroll: true }); } catch (e4) { ki.focus(); } } }
      }
      else if ((v = b.getAttribute("data-detcancel"))) { state.kw = null; state.retireAsk = null; state.detReset = true; delete state.forPick.le; render(); focusBar(); }
      else if ((v = b.getAttribute("data-barpub"))) { openBar(v, "publish"); say(""); render(); showBar(); var bt = document.getElementById("lb-title"); if (bt) { try { bt.focus({ preventScroll: true }); } catch (e3) { bt.focus(); } } }
      else if ((v = b.getAttribute("data-barrep"))) { openBar(v, "replace"); say(""); render(); showBar(); }
      else if ((v = b.getAttribute("data-barmode"))) { var bmTo = b.getAttribute("data-closeto"); if (state.bar) { if (v !== "draft") { leaveDraftHash(); stopEditText(); } state.bar.mode = v; } render(); if (bmTo) focusTitle(bmTo); else focusBar(); }
      else if ((v = b.getAttribute("data-edittext"))) startEditText(byId(v));
      else if ((v = b.getAttribute("data-editpublic"))) startEditPublic(v);
      else if ((v = b.getAttribute("data-exportpdf"))) exportPiece(v, "pdf", b.getAttribute("data-exportfrom"), b);
      else if ((v = b.getAttribute("data-exportword"))) exportPiece(v, "word", b.getAttribute("data-exportfrom"), b);
      else if ((v = b.getAttribute("data-makenewest"))) makeNewest(v);
      else if (b.getAttribute("data-editsave")) askSaveEditText();
      else if ((v = b.getAttribute("data-editcancel")) && dropStartedDraft(v)) { /* the started draft is dropped */ }
      else if ((v = b.getAttribute("data-editcancel"))) { stopEditText(); sayOn(v, "Nothing was saved; the draft is as it was."); render(); var et = document.querySelector("[data-edittext]"); if (et) et.focus(); }
      else if ((v = b.getAttribute("data-editundo"))) restoreEditText(v);
      else if ((v = b.getAttribute("data-barclose"))) { var gone = closeBar(); render(); var back = gone && root.querySelector('[data-baropen="' + gone + '"]'); if (back) back.focus(); }
      else if ((v = b.getAttribute("data-barpiece"))) {
        var pr = byId(v);
        if (state.view === "list") openInList(v); else openBar(v, "view");
        say("");
        if (pr && pr.url) { state.full = true; render(); var pt = document.getElementById("lib-full-t"); if (pt) pt.focus(); } else { render(); focusBar(); }
      }
      else if ((v = b.getAttribute("data-barfull"))) { if (!state.bar || state.bar.id !== v) openBar(v, "view"); state.full = true; render(); var ft = document.getElementById("lib-full-t"); if (ft) ft.focus(); }
      else if (b.getAttribute("data-fullclose")) { var fcTo = b.getAttribute("data-closeto"); state.full = false; render(); if (fcTo) focusTitle(fcTo); else focusBar(); }
      else if (b.getAttribute("data-barcopy")) barCopy(b);
      else if ((v = b.getAttribute("data-restore"))) restoreVersion(v, +b.getAttribute("data-vidx"));
      else if (b.getAttribute("data-browse")) { var at0 = document.getElementById("lib-attach"); if (at0) at0.click(); }
      else if ((v = b.getAttribute("data-kind"))) { state.kind = v; render(); }
      else if ((v = b.getAttribute("data-madefor"))) { state.madeFor = v; render(); }
      else if ((v = b.getAttribute("data-flag"))) { state.flag = state.flag === v ? null : v; render(); }
      else if ((v = b.getAttribute("data-draftopen"))) openDraft(v, b.getAttribute("data-draftfor"));
      else if ((v = b.getAttribute("data-picsopen"))) { state.picOpen = state.picOpen === v ? null : v; state.picEdit = null; render(); }
      else if ((v = b.getAttribute("data-picout"))) setPicOut(v, true);
      else if ((v = b.getAttribute("data-picback"))) setPicOut(v, false);
      else if ((v = b.getAttribute("data-picedit"))) openPicEdit(v);
      else if ((v = b.getAttribute("data-piccover"))) applyPicEdit(v, "cover");
      else if ((v = b.getAttribute("data-piccrop"))) applyPicEdit(v, "crop");
      else if (b.getAttribute("data-piccancel")) { state.picEdit = null; render(); }
      else if ((v = b.getAttribute("data-lockask"))) { var lr = byId(v); state.lockAsk = lr ? { id: v, to: teamOnly(lr) } : null; render(); var ly = document.querySelector('[data-lockyes="' + v + '"]'); if (ly) ly.focus(); }
      else if ((v = b.getAttribute("data-lockyes"))) setLock(v);
      else if ((v = b.getAttribute("data-lockno"))) { state.lockAsk = null; render(); var la = document.querySelector('[data-lockask="' + v + '"]'); if (la) la.focus(); }
      else if (b.id === "lib-go") { state.dupAsk = null; state.dupOk = null; startPanel(); }
      else if ((v = b.getAttribute("data-dupopen"))) { state.dupAsk = null; state.dupOk = null; openCardBox(v); }
      else if ((v = b.getAttribute("data-dupver"))) { state.dupAsk = null; state.dupOk = null; setPiece(v, "version"); say(""); render(); landOnBox("la-url"); }
      else if (b.getAttribute("data-dupgo")) { state.dupAsk = null; state.dupOk = "go"; startPanel(); }
      else if (b.getAttribute("data-remgo")) remGo();
      else if ((v = b.getAttribute("data-remscriptai")) && state.rem) draftScript(+v, false);
      else if ((v = b.getAttribute("data-remai"))) draftFromPicture(v);
      else if (b.getAttribute("data-remaiall")) draftEveryPicture();
      else if (b.getAttribute("data-remshow") && state.rem) { state.rem.drafting = null; remRefresh(); var h1 = document.getElementById("lib-rem-h"); if (h1) h1.focus(); }
      else if ((v = b.getAttribute("data-remzoom")) && state.rem) {
        var at0 = +b.getAttribute("data-remat") || 0;
        state.rem.big[v] = at0 ? (state.rem.big[v] === at0 ? 0 : at0) : !state.rem.big[v]; render();
        var z0 = root.querySelector('[data-remzoom="' + v + '"]' + (at0 ? '[data-remat="' + at0 + '"]' : "")); if (z0) z0.focus();
      }
      else if (b.getAttribute("data-remclose")) { state.rem = null; render(); var g0 = document.getElementById("lib-go"); if (g0) g0.focus(); }
      else if (b.getAttribute("data-remfile")) {
        var rn0 = state.rem ? state.rem.name : "";
        state.form = { title: titleFromName(rn0), kind: EXT_KIND[extOf(rn0)] || "document" }; state.formFor = (state.rem && state.rem.recordId) || null;
        say("Download the remediated file, put it in the CPLLibrary folder, then paste its link here."); render();
        var u3 = document.getElementById("la-url"); if (u3) u3.focus();
      }
      else if (b.getAttribute("data-unpick")) {
        // The titles the file filled go with it; a title the person typed stays.
        ["ls-title", "ls-stitle"].forEach(function (id) { var n = document.getElementById(id); if (n && state.titleFill && n.value.trim() === state.titleFill) n.value = ""; });
        state.pick = null; state.use = null; state.rem = null; state.titleFill = null; say(""); render();
        var lk = document.getElementById("lc-link"); if (lk) { lk.value = ""; lk.focus(); }
      }
      else if ((v = b.getAttribute("data-brief"))) copyBrief(v);
      else if ((v = b.getAttribute("data-request"))) copyRequest(v);
      else if ((v = b.getAttribute("data-otherways"))) { state.otherWays[v] = b.getAttribute("aria-expanded") !== "true"; render(); var ow = root.querySelector('[data-otherways="' + v + '"]'); if (ow) ow.focus(); }
      else if ((v = b.getAttribute("data-draftretry"))) draftNow(v);
      else if ((v = b.getAttribute("data-revise"))) openCardBox(v);
      else if ((v = b.getAttribute("data-change"))) openCardBox(v, "change");
      else if ((v = b.getAttribute("data-startover")) && state.cardBox) { state.cardBox.mode = "fresh"; render(); var so = document.getElementById("cb-instr-" + v); if (so) so.focus(); }
      else if ((v = b.getAttribute("data-cboxcancel"))) closeCardBox(v);
      else if ((v = b.getAttribute("data-cbdocs"))) { state.cbDocs = true; render(); var cf = document.getElementById("cb-file-" + v); if (cf) cf.focus(); }
      else if ((v = b.getAttribute("data-cbname"))) { state.cbName = true; render(); var cn = document.getElementById("cb-by-" + v); if (cn) cn.focus(); }
      else if ((v = b.getAttribute("data-pubnow"))) publishNow(v);
      else if ((v = b.getAttribute("data-pubask"))) {
        // The Public confirmation keeps the pictures box as it was ticked.
        var pt = document.getElementById("ro-pics-" + v);
        state.pubAsk = { id: v, pics: !!(pt && pt.checked) }; render();
        var pc = root.querySelector('[data-regenokform="' + v + '"] button[type="submit"]'); if (pc) pc.focus();
      }
      else if ((v = b.getAttribute("data-pubaskno"))) {
        state.pubAsk = null; render();
        var pa = root.querySelector('[data-pubask="' + v + '"]'); if (pa) pa.focus();
      }
      else if ((v = b.getAttribute("data-keep"))) keepPublic(v);
      else if ((v = b.getAttribute("data-fixask"))) {
        var fr = byId(v), fd = fr && fr.regen && state.drafts[fr.regen.draft_id];
        openCardBox(v, "more", fd && fd.check && fd.check.fix.length ? "Fix what the accessibility check found: " + fd.check.fix.join(" ") : "");
      }
      else if ((v = b.getAttribute("data-newver"))) { setPiece(v, "version"); say(""); render(); landOnBox("la-url"); }
      else if ((v = b.getAttribute("data-fromit"))) { setPiece(v, "background"); say(""); render(); landOnBox("lc-instr"); }
      else if (b.getAttribute("data-unpiece")) {
        clearPiece(); say(""); render();
        var cp = document.getElementById("lc-piece"); if (cp) cp.focus();
      }
      else if ((v = b.getAttribute("data-srcadd"))) addSource(v);
      else if ((v = b.getAttribute("data-srcdel"))) {
        var parts = v.split(":"), lst = (state.src[parts[0]] || []).slice();
        lst.splice(+parts[1], 1); state.src[parts[0]] = lst; say("Removed. The record keeps it until the form saves."); render();
        var st2 = document.getElementById(parts[0] + "-stitle"); if (st2) st2.focus();
      }
      else if (b.getAttribute("data-formcancel")) { if (state.piece) clearPiece(); state.form = null; state.formFor = null; render(); var a = document.getElementById("lib-go"); if (a) a.focus(); }
      else if ((v = b.getAttribute("data-file"))) {
        var r = byId(v);
        clearPiece();
        state.form = { title: r ? r.title : "" }; state.formFor = v; say(""); render();
        var u2 = document.getElementById("la-url"); if (u2) u2.focus();
      }
      else if ((v = b.getAttribute("data-toggle"))) {
        state.open[v] = !state.open[v]; render();
        var t = root.querySelector('[data-toggle="' + v + '"]'); if (t) t.focus();
      }
      else if ((v = b.getAttribute("data-copy"))) copyLink(b, v);
      else if ((v = b.getAttribute("data-edittop"))) {
        // Edit the record opens its form inside the card's Details (Version 22): the record's form sits beside
        // the record it edits, and Revise stays the one thing on the card's face.
        if (state.piece) clearPiece();
        if (state.bar && state.bar.id === v) state.bar.mode = "view";
        state.open[v] = true; state.edit = v; state.retireAsk = null; say(""); render();
        var es = document.getElementById("le-status"); if (es) es.focus();
      }
      else if ((v = b.getAttribute("data-pubtop"))) { state.pub = v; state.open[v] = true; say(""); render(); landOnPubForm(v); }
      else if (b.getAttribute("data-editcancel")) {
        var was = state.edit;
        state.edit = null; state.retireAsk = null; clearPiece(); render();
        var ec = was && root.querySelector('[data-toggle="' + was + '"]'); if (ec) ec.focus();
      }
      else if ((v = b.getAttribute("data-retire"))) { state.retireAsk = v; render(); }
      else if (b.getAttribute("data-retireno")) { state.retireAsk = null; render(); }
      else if ((v = b.getAttribute("data-retireyes"))) retire(v);
      else if ((v = b.getAttribute("data-pub"))) { state.pub = v; say(""); render(); landOnPubForm(v); }
      else if (b.getAttribute("data-pubcancel")) { state.pub = null; render(); }
      else if ((v = b.getAttribute("data-unpub"))) { if (state.bar && state.bar.id === v) state.bar.mode = "view"; setPublic(v, false); }
      else if ((v = b.getAttribute("data-view"))) setView(v, true);
      else if (b.getAttribute("data-listfold")) toggleListFold();
    });
    window.addEventListener("resize", fitList);
    window.addEventListener("message", onEditMessage);
    window.addEventListener("message", onFitMessage);
    window.addEventListener("resize", placeBars);
    window.addEventListener("resize", paintSideW);
    // The open piece's sidebar resizes from its inner (left) edge, so a drag to the left widens it.
    root.addEventListener("pointerdown", function (e) {
      var g = e.target.closest ? e.target.closest("[data-sidegrip]") : null;
      if (!g || (e.button !== undefined && e.button !== 0)) return;
      e.preventDefault();
      var side = document.getElementById("lib-bar"), startX = e.clientX;
      var startW = (side && side.getBoundingClientRect().width) || sideNow();
      try { g.setPointerCapture(e.pointerId); } catch (err) { /* an older engine */ }
      var move = function (ev) { setSideW(startW - (ev.clientX - startX)); };
      var up = function () { document.removeEventListener("pointermove", move); ["pointerup", "pointercancel"].forEach(function (t) { document.removeEventListener(t, up); }); };
      document.addEventListener("pointermove", move);
      ["pointerup", "pointercancel"].forEach(function (t) { document.addEventListener(t, up); });
    });
    // The bar resizes from its top edge: drag it, or focus it and use the arrow keys (Home returns it to half the
    // window). Escape closes the taller bar first, then the bar.
    root.addEventListener("pointerdown", function (e) {
      var g = e.target.closest ? e.target.closest("[data-bargrip]") : null;
      if (!g || (e.button !== undefined && e.button !== 0)) return;
      e.preventDefault();
      var bar = document.getElementById("lib-bar"), startY = e.clientY;
      var startH = (bar && bar.getBoundingClientRect().height) || state.barH || Math.round((window.innerHeight || 800) * 0.5);
      var move = function (ev) { setBarH(startH + (startY - ev.clientY)); };
      var up = function () { document.removeEventListener("pointermove", move); ["pointerup", "pointercancel"].forEach(function (t) { document.removeEventListener(t, up); }); };
      document.addEventListener("pointermove", move);
      ["pointerup", "pointercancel"].forEach(function (t) { document.addEventListener(t, up); });
    });
    root.addEventListener("keydown", function (e) {
      // Enter or a comma adds what is typed in the tag box as a tag.
      if (e.target && e.target.id === "le-kwadd" && (e.key === "Enter" || e.key === ",")) { e.preventDefault(); kwAdd(e.target); return; }
      var sg = e.target.closest ? e.target.closest("[data-sidegrip]") : null;
      if (sg) {
        if (e.key === "ArrowLeft") setSideW(sideNow() + SIDE_STEP);
        else if (e.key === "ArrowRight") setSideW(sideNow() - SIDE_STEP);
        else if (e.key === "Home") setSideW(null);
        else return;
        e.preventDefault(); return;
      }
      var g = e.target.closest ? e.target.closest("[data-bargrip]") : null;
      if (g) {
        var now = state.barH || Math.round((window.innerHeight || 800) * 0.5);
        if (e.key === "ArrowUp") setBarH(now + BAR_STEP);
        else if (e.key === "ArrowDown") setBarH(now - BAR_STEP);
        else if (e.key === "Home") setBarH(null);
        else return;
        e.preventDefault(); return;
      }
      if (e.key === "Escape" && state.guide && !state.bar && e.target.closest && e.target.closest("#lib-bar")) {
        state.guide = false; render(); var gb0 = root.querySelector("[data-guide]"); if (gb0) gb0.focus(); return;
      }
      if (e.key !== "Escape" || !state.bar) return;
      if (e.target.closest && e.target.closest("#lib-full")) { state.full = false; render(); focusBar(); }
      else if (e.target.closest && e.target.closest("#lib-bar")) { var gone = closeBar(); render(); var back = gone && root.querySelector('[data-baropen="' + gone + '"]'); if (back) back.focus(); }
    });
    // The box above the List folds open and shut without a render, and the List's top moves with it.
    root.addEventListener("toggle", fitList, true);
    window.addEventListener("hashchange", function () {
      var v = viewFromHash();
      if (v !== state.view && document.getElementById(ROOT_ID)) setView(v, false);
    });
    window.addEventListener("cpl-tab-activated", function (e) {
      // A pick lasts the visit (Sam, 2026-10-21): the Template filter and an open Public confirmation start clear.
      // The List's search, filter and sort start clear too, and no section stays open from the last visit.
      if (e && e.detail && e.detail.tab === "library") {
        state.view = viewFromHash(); state.tpl = false; state.pubAsk = null;
        state.ls.f = ""; state.ls.q = ""; state.ls.sortMine = false; closeBar(); state.kw = null;
        // A piece address opens its piece on this visit too; a plain #library opens none (Sam, 2026-12-15).
        state.arrivePiece = pieceFromHash(); state.arriveDraft = draftFromHash();
        // The organization, the status chip and the Guide start fresh on each visit too (2026-12-13).
        state.org = "cpl"; state.chip = null; state.guide = false;
        load();
      }
    });
  }

  // ── Ask Sierra beside the tab (Sam, 2026-10-24: "Library and more importantly on the
  // public library site") ──────────────────────────────────────────────────────
  // sierra/sidebar.js, the chip and side bar the public library carries, loaded on the
  // first visit to this tab and shown on this tab alone: every other tab hides the chip
  // and shuts an open bar. Its tokens take First Light's roles, set on the bar's own
  // elements so no :root changes in either HTML.
  // The tabs that show the chip name themselves in one registry (CPL Pathways joined, Sam 2026-11-16: "Add Sierra
  // bubble on bottom right"), and every such tab asks the same question of the tab now showing, so no tab's listener
  // undoes another's (cpl_pathways.js reads it too).
  var SIERRA_TABS = window.CPL_SIERRA_TABS = window.CPL_SIERRA_TABS || {};
  SIERRA_TABS.library = true;
  function onSierraTab() {
    return !!(window.CPL_TABS && typeof window.CPL_TABS.current === "function" && SIERRA_TABS[window.CPL_TABS.current()]);
  }
  function showSierraBar() {
    if (window.CPL_SIERRA_BAR && typeof window.CPL_SIERRA_BAR.setChip === "function") window.CPL_SIERRA_BAR.setChip(onSierraTab());
  }
  function ensureSierraBar() {
    if (!document.getElementById("lib-sbar-css")) {
      var st = document.createElement("style");
      st.id = "lib-sbar-css";
      st.textContent = ".sbar,.sbar-chip{--sierra-bar-bg:var(--surface-opaque);--sierra-bar-ink:var(--text-body);" +
        "--sierra-bar-heading:var(--text-strong);--sierra-bar-link:var(--accent-link);--sierra-bar-line:var(--border);" +
        "--sierra-bar-focus:var(--focus-ring);--sierra-bar-chip-bg:var(--seal-blue);--sierra-bar-chip-ink:var(--on-seal-blue);" +
        "--sierra-bar-shadow:color-mix(in srgb,var(--text-strong) 16%,transparent);" +
        "--sierra-bar-head-font:'Playfair Display',Georgia,serif;}";
      document.head.appendChild(st);
    }
    if (window.CPL_SIERRA_BAR) return showSierraBar();
    if (window.CPL_TABS && typeof window.CPL_TABS.loadScript === "function") {
      window.CPL_TABS.loadScript("sierra/sidebar.js", "CPL_SIERRA_BAR", showSierraBar);
    }
  }
  // A reviewer sign-in (or sign-out) made while the Library is on screen re-reads it only when it changes whether the
  // Library is open, so no reload is needed and an hourly token refresh does not redraw the tab under a person typing.
  var openAtLastRead = null;
  window.addEventListener("cpl-session-changed", function () {
    try {
      var cur = window.CPL_TABS && typeof window.CPL_TABS.current === "function" ? window.CPL_TABS.current() : null;
      if (cur !== "library" || !document.getElementById(ROOT_ID)) return;
      if (unlocked() === openAtLastRead) return;
      load();
    } catch (e) { /* the next visit to the tab reads it */ }
  });
  window.addEventListener("cpl-tab-activated", function (e) {
    if (e && e.detail && e.detail.tab === "library") ensureSierraBar();
    else showSierraBar();
  });

  function activate() {
    var root = document.getElementById(ROOT_ID);
    if (!root) return;
    wire(root);
    ensureSierraBar();
    state.view = viewFromHash();
    state.arrivePiece = pieceFromHash();
    state.arriveDraft = draftFromHash();
    // A plain arrival (#library, or a view with no piece in it) opens no sidebar and no draft for any row (Sam,
    // 2026-12-15: "the sidebar does not open for a particular row when the page is first loaded").
    if (!state.arrivePiece) { closeBar(); state.guide = false; }
    var loaded = load();
    Promise.resolve(loaded).then(takeHandoff, function () {});
    return loaded;
  }
  // A report handed over by another tab (the College Activity report, S825): read once and cleared, never stored. The
  // file goes into Start a New Document as a document to draft from, the same road a dropped file takes, and the person
  // presses Start; nothing is written until they do.
  function takeHandoff() {
    var h = window.CPL_LIBRARY_HANDOFF;
    if (!h || !h.file || !document.getElementById(ROOT_ID)) return;
    window.CPL_LIBRARY_HANDOFF = null;
    state.boxOpen = true;
    takeFile(h.file);
    if (h.note) say(h.note);
    render();
  }

  window.CPL_LIBRARY = {
    _nextCheckRun: nextCheckRun,
    activate: activate,
    takeHandoff: takeHandoff,
    render: render,
    load: load,
    _state: state,
    _publishPoll: PUB_POLL, _livePoll: LIVE_POLL,
    _pictureBoxes: pictureBoxes,
    _draftWithPictures: draftWithPictures,
    _shownWidth: shownWidth,
    _flagsOf: flagsOf,
    _collegePair: collegePair,
    _kindFromWords: kindFromWords,
    _defaultShape: defaultShape,
    _isDev: isDev,
    _briefText: briefText,
    _homeForUrl: homeForUrl,
    _homeOf: homeOf,
    _slugFor: slugFor,
    _forLine: forLine,
    _collegeSlug: collegeSlug,
    _collegePair: collegePair,
    _viewFromHash: viewFromHash,
    _knowledgeValue: knowledgeValue,
    _regenState: regenState, _goToRequest: goToRequest,
    _sharePointOnly: sharePointOnly,
    _regenWords: regenWords, _canDraftHere: canDraftHere, _isNewPiece: isNewPiece, _draftsHere: draftsHere, _standsWord: standsWord, _pagesFolder: pagesFolder, _draftNow: draftNow, _draftSecondsLeft: draftSecondsLeft, _openDraft: openDraft,
    _checkDoc: checkDoc,
    _sierraText: sierraText, _sierraParts: sierraParts,
    _requestText: requestText,
    _sourcesText: sourcesText,
    _ensureSierraBar: ensureSierraBar,
    _newestDraft: newestDraft, _certLine: certLine, _withCertLine: withCertLine, _otherKeywords: otherKeywords, _kwBoxMax: function () { return KW_BOX_MAX; },
    _sideClamp: sideClamp, _previewDoc: previewDoc,
    _export: { words: exportWords, source: exportSource, piece: exportPiece },
    _editPublic: { can: canEditPublic, word: editPublicWord, start: startEditPublic, unstamp: unstampPage, withoutSierra: withoutPreviewSierra, started: startedFromPublic },
    _editText: { mark: markEditable, take: takeEdits, clean: cleanWords, page: editedPage, script: editScript, state: function () { return state.editText; }, onMessage: onEditMessage },
    _pageLink: pageLink, _safeWords: SAFE_WORDS, _copyToast: COPY_TOAST, _teamNote: TEAM_NOTE, _shareNote: SHARE_NOTE,
    _replaceConfigUrl: REPLACE_CONFIG_URL, _currentVersion: currentVersion,
    _hero: { show: heroShow, stop: heroStop, state: hero, slides: heroSlides, framing: heroFraming, frame: HERO_FRAME, css: HERO_CSS, caption: storyCaption, parse: parseStories }, _tipFor: tipFor
  };
})();
