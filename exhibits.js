// exhibits.js — the Exhibits tab: the rules that name an exhibit, what the public asks for, and the CPL-AI recommendations.
//
// The exhibit titles are in CPL Commons, College Collections (#commons/lists/exhibits: commons_canonical_lists.js draws the list,
// commons_jobs.js saves a title, its issuer and its training sites). This tab's own List of them and its side panel were the
// first form of that work (Sam, Open Asks Sheet 147 card 1, 2026-10-31) and left on December 27, 2026 (the Commons retirement
// plan, item 12, part 4; Sam, 2026-12-26: "1. y to all your recs 2. y all"). The rows people saved there stay, with their
// readers. Every old address lands on its new home through commons_addresses.js, which tabs.js reads before a tab opens, so
// none reaches this file. Lane: docs/reference/lanes/commons.md.
//
// The tab opens on Rules. What each view reads:
//   Rules                      kb/cer_procedures.json and its last run (kb/cer_procedures_out/latest.json), Another look's
//                              rules (kb/exhibits_sweep.json), and the rules sent to the routine (kb_curation)
//   Requests                   credential_priority_requests and credential_submissions, behind the team phrase or a sign-in
//   CPL-AI recommendations     exhibits_cpl_ai.js, with its own hosted snapshot
// kb/exhibits_review.json gives the views row its count of renamed titles.
//
// Rules (Sam, 2026-10-31: "can you add a link to a view of all the rules used to suggest or fold exhibit
// titles?"): the view lists every procedure in kb/cer_procedures.json (its words, who set it and when, what
// it settled and held on the last procedures run, kb/cer_procedures_out/latest.json) and Another look's
// rules (kb/exhibits_sweep.json), then the rules sent to the routine. Linked from the views row, at
// #exhibits/rules.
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
  var TITLES = "#commons/lists/exhibits";   // the exhibit titles, in College Collections
  var DATA_URL = "kb/exhibits_review.json";
  var SUPABASE_URL = "https://hvuwhnbuahrtptokpqfh.supabase.co";
  var SWEEP_URL = "kb/exhibits_sweep.json";
  var REQ_PREFIX = "_CER_PROCEDURE_REQUEST::";
  var FIELD_REQ = "cer_procedure_request";
  var FIELD_BUILT = "cer_procedure_built";
  var FIELD_SWITCH = "cer_procedure_switch";
  var PROCEDURES_URL = "kb/cer_procedures.json";
  var PROC_REPORT_URL = "kb/cer_procedures_out/latest.json";
  var PR_BASE = "https://github.com/CPL-Initiative/cpl-project-tracker/pull/";
  var ROUTINE_WHEN = "The CPL queue routine's first run of the night, at 10:12 PM Pacific";

  var state = {
    data: null, view: "rules", signedOut: false,
    // Rules sent to the routine: the request rows grouped by request, and the procedures store (read once it answered).
    rq: { rows: null, store: null, report: null, read: false, error: null, busy: "", note: "" },
    // Public requests to prioritize a credential (Sam, Sheet 162): the Credential Catalog's statewide route, read here.
    pq: { rows: null, error: null, loading: null },
    // Another look's rules, with the cards each one raised last night.
    sw: { data: null, error: null },
    // Credentials the public added in the Credential Catalog, and the decision on each.
    cs: { rows: null, error: null, loading: null, busy: "", note: "", mergeFor: "" }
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

  /* ── reads ── */
  /* The nightly review file, for the count of renamed titles beside its word. */
  function load() {
    return fetch(DATA_URL, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) { state.data = d; state.dataError = null; })
      .catch(function (e) { state.data = null; state.dataError = errText(e); });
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
  /* Rules offers a sign-in to a visitor who holds none: a rule turned on, discarded or taught is a reviewer's. */
  function checkSession() {
    return session().then(function (sess) { state.signedOut = !sess; });
  }
  function errText(e) { return e && e.message ? e.message : String(e); }
  function loadSweep() {
    return fetch(SWEEP_URL, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) { state.sw.data = d; state.sw.error = null; })
      .catch(function (e) { state.sw.data = null; state.sw.error = errText(e); });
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
  /* A faculty member's review of a credential no college credits yet, sent with the request (library/adopt/review.js, Sam
     2026-12-31: "this process should queue up the data needed to port to map to create a new exhibit"). The request's note
     carries it: its link, which opens the review and MAP's filled-in form, the course, the match, and the outcomes met.
     MAP's daily report says when the exhibit stands: the Catalog's file then lists the college under the credential. */
  function facultyReviews() {
    return (state.pq.rows || []).filter(function (r) { return /^Faculty review\n/.test(r.note || ""); }).map(function (r) {
      var l = r.note.split("\n"), at = function (re) { var hit = l.filter(function (x) { return re.test(x); })[0]; return hit ? hit.match(re)[1] : ""; };
      var link = at(/^Link: (library\/adopt\/\?[^\s"<>]+)$/), facts = at(/^(\d+ of \d+ outcomes? met.*)$/);
      return { credential: r.credential, issuer: r.issuer || "", college: r.college || "", link: link, course: at(/^Course: (.+)$/), facts: facts, match: Number(at(/^Match: (\d+)$/)) || 0, date: r.created_at };
    });
  }
  function plainTitle(t) { return String(t || "").replace(/\s*\([^)]*\)\s*$/, "").toLowerCase().replace(/[^a-z0-9+#]+/g, ""); }
  // null until the Catalog's file is read: a status nobody has checked is not shown.
  function reviewInMap(v) {
    var d = state.inMap;
    if (!d || !d.credentials) return null;
    var at = (d.colleges || []).map(function (c) { return c[0]; }).indexOf(v.college);
    return d.credentials.some(function (c) {
      return plainTitle(c.t) === plainTitle(v.credential) && (!v.college || (c.a || []).some(function (a) { return a[0] === at; }));
    });
  }
  function readInMap() {
    if (state.inMap || state.inMapReading) return;
    state.inMapReading = fetch("library/adopt/adopt_data.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { state.inMap = d; }, function () { state.inMap = {}; }).then(function () { state.inMapReading = null; render(); });
  }
  function renderReviews() {
    var rows = facultyReviews();
    if (!rows.length) return null;
    readInMap();
    var tb = el("tbody");
    rows.forEach(function (v) {
      var there = reviewInMap(v), name = v.link ? el("a", { href: v.link, target: "_blank", rel: "noopener", text: v.credential }) : el("span", { text: v.credential });
      tb.appendChild(el("tr", {}, [
        el("th", { scope: "row" }, [name, v.issuer ? el("span", { cls: "exh-small exh-muted", text: " " + v.issuer }) : null]),
        el("td", { text: v.college }), el("td", { text: v.course }), el("td", { text: v.facts }), el("td", { cls: "exh-num", text: String(v.match) }),
        el("td", { text: stamp(v.date) }), el("td", { text: there == null ? "" : there ? "In MAP" : "Open" })]));
    });
    var heads = [["Credential", "24%"], ["College", "14%"], ["Course", "22%"], ["Review", "16%"], ["Match", "7%"], ["Sent", "9%"], ["Status", "8%"]];
    var table = el("table", { cls: "exh-pq" }, [el("colgroup", {}, heads.map(function (h) { return el("col", { style: "width:" + h[1] }); })),
      el("thead", {}, [el("tr", {}, heads.map(function (h) { return el("th", { scope: "col", cls: h[0] === "Match" ? "exh-num" : "", text: h[0] }); }))]), tb]);
    return el("section", { cls: "exh-group", "aria-labelledby": "exh-rv-h" }, [el("h3", { cls: "exh-q", id: "exh-rv-h", text: "Faculty reviews (" + fmt(rows.length) + ")" }),
      el("div", { cls: "exh-tblwrap", role: "region", "aria-label": "Faculty reviews", tabindex: "0" }, [table])]);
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
    store.then(function (st) { state.rq.store = st; state.rq.read = true; });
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

  function viewsNav() {
    function v(id, label, n) {
      var kids = [label + " ", el("span", { cls: "exh-n", text: n == null ? "" : fmt(n) })];
      if (state.view === id) return el("span", { cls: "exh-view-on", "aria-current": "page" }, kids);
      var b = el("button", { type: "button", cls: "exh-w" }, kids);
      b.addEventListener("click", function () {
        state.view = id;
        render();
        if (id === "requests") loadRequests().then(render);
        if (id === "cpl-ai") loadCplAi();
      });
      return b;
    }
    var renamed = state.data && state.data.review_list ? fmt(state.data.review_list.length)
      : state.dataError ? "count could not be read (" + state.dataError + ")" : "";
    return el("nav", { cls: "exh-views", "aria-label": "Views" }, [
      v("rules", "Rules", state.rq.rows ? requestsWaitingOnYou() : null),
      v("requests", "Requests", state.pq.rows ? requestsOpen() + submissionsOpen() : null),
      v("cpl-ai", "CPL-AI recommendations", cplAiCount()),
      el("a", { href: TITLES, text: "The exhibit titles, in College Collections" }),
      el("a", { href: TITLES + "/renamed" }, ["Renamed titles ", el("span", { cls: "exh-n", text: renamed })]),
      el("a", { href: "#exhibit-adoption", text: "The college matrix, in Exhibit Adoption" })]);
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
    if (store == null) g1.appendChild(el("p", { cls: "exh-empty", text: state.rq.read ? "The procedures could not be read." : "Reading the procedures…" }));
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
    if (!sw || !sw.rules) g2.appendChild(el("p", { cls: "exh-empty", text: sw || state.sw.error ? "Another look's rules could not be read." : "Reading Another look's rules…" }));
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
          n ? el("a", { href: TITLES + "/look", text: "Open them", "aria-label": "Open them: Another look, in College Collections" }) : null]));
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
    if (state.signedOut && window.CPL_REVIEWER_SIGNIN && typeof window.CPL_REVIEWER_SIGNIN.mountInto === "function") {
      var mount = el("div", { cls: "exh-signin" });
      wrap.appendChild(mount);
      window.CPL_REVIEWER_SIGNIN.mountInto(mount, { title: "Sign in to decide",
        blurb: "Reviewers only.", returnTab: "exhibits" });
    }
  }

  /* The Requests view: the public's asks to prioritize a credential, one line per credential, most asked first. */
  function renderRequests(wrap) {
    wrap.appendChild(viewsNav());
    wrap.appendChild(el("p", { cls: "exh-muted", text: "What the public asked the Initiative to prioritize for review, from the Credential Catalog's "
      + "Request review. A ruling of 2026-11-06 (Open Asks Sheet 162): a request helps the Initiative prioritize its work; "
      + "it promises no one an evaluation, which rests with each college's faculty, and no reply is owed. Route a credential to a college that "
      + "already teaches for it, or to the statewide list, and the count beside it is the order." }));
    var groups = state.pq.rows ? requestGroups() : [], reviews = renderReviews();
    if (reviews) wrap.appendChild(reviews);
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
    if (M) { if (state.cplAiCode !== undefined) { M.open(state.cplAiCode); state.cplAiCode = undefined; } return M.load().then(function () { render(); }); }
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

  var VIEWS = { rules: renderRules, requests: renderRequests, "cpl-ai": renderCplAi };
  function render() {
    var root = document.getElementById(ROOT_ID);
    if (!root) return;
    ensureCss();
    root.removeAttribute("style");   // the pane's loading placeholder
    while (root.firstChild) root.removeChild(root.firstChild);
    var wrap = el("div", { cls: "exh-wrap" }, [el("div", { cls: "exh-titlebar" }, [el("h2", { cls: "exh-h", text: "Exhibits" })])]);
    root.appendChild(wrap);
    VIEWS[state.view](wrap);
  }

  /* ── the look: First Light tokens only ── */
  var CSS = [
    ".exh-wrap { display:grid; gap:16px; min-width:0; }",
    ".exh-titlebar { display:flex; flex-wrap:wrap; align-items:baseline; justify-content:space-between; gap:6px 18px; }",
    ".exh-h { margin:0; font-family:var(--f-display, Georgia, serif); color:var(--seal-blue-text); font-size:clamp(1.5rem, 3vw, 2rem); }",
    ".exh-q { margin:0; font-family:var(--f-display, Georgia, serif); color:var(--seal-blue-text); font-size:1.05rem; font-weight:600; }",
    ".exh-muted { color:var(--text-muted); }",
    ".exh-small { font-size:.88rem; }",
    ".exh-group { display:grid; gap:8px; }",
    ".exh-tblwrap { overflow-x:auto; max-width:100%; }",
    ".exh-pq { width:100%; border-collapse:collapse; table-layout:fixed; font-size:.92rem; }",
    ".exh-pq th, .exh-pq td { text-align:left; vertical-align:top; padding:6px 8px 6px 0; border-bottom:1px solid var(--border); overflow-wrap:anywhere; }",
    ".exh-pq th[scope=col] { color:var(--text-muted); font-weight:600; font-size:.82rem; }",
    ".exh-pq th[scope=row] { font-weight:600; color:var(--seal-blue-text); }",
    ".exh-pq .exh-num { text-align:right; font-variant-numeric:tabular-nums; }",
    ".exh-cs-acts { display:flex; flex-wrap:wrap; gap:4px 18px; align-items:center; }",
    ".exh-cs-acts input { min-height:28px; width:100%; padding:2px 6px; font:inherit; color:var(--text-body); background:var(--surface); border:1px solid var(--border); border-radius:4px; }",
    "@media (max-width:560px) { .exh-cs { table-layout:auto; min-width:640px; } }",
    ".exh-views { display:flex; flex-wrap:wrap; gap:6px 22px; align-items:baseline; border-bottom:1px solid var(--border); padding-bottom:8px; font-size:.95rem; }",
    ".exh-view-on { color:var(--text-strong); font-weight:600; text-decoration:underline; text-decoration-thickness:3px; text-decoration-color:var(--seal-blue-text); text-underline-offset:3px; }",
    ".exh-n { color:var(--text-muted); font-weight:400; }",
    /* A word that acts or goes is blue, with no line at rest; the line comes back under the pointer and on keyboard focus, and a
       link inside a sentence is bolder (Sam, 2026-12-27: "take off the underlines on the links and just rely on the blue to
       indicate clickable"). The view that is open keeps its line: there it marks a state. */
    ".exh-wrap a { color:var(--link-text); text-decoration:none; text-underline-offset:3px; }",
    ".exh-wrap p a { font-weight:600; }",
    "button.exh-w { all:unset; cursor:pointer; min-height:24px; color:var(--link-text); text-decoration:none; text-underline-offset:3px; }",
    ".exh-wrap a:is(:hover, :focus-visible), button.exh-w:is(:hover, :focus-visible) { text-decoration:underline; }",
    ".exh-acts button.exh-w { font-weight:600; }",
    "button.exh-w:focus-visible, .exh-wrap a:focus-visible { outline:2px solid var(--seal-blue); outline-offset:2px; }",
    ".exh-status { margin:0; min-height:1.2em; color:var(--text-body); }",
    ".exh-card { background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:clamp(14px, 3vw, 24px); display:grid; grid-template-columns:minmax(0, 1fr); gap:14px; min-width:0; }",
    /* Exhibits runs the full width of the window, as the Commons and CPL Pathways do (Sam, 2026-11-21). */
    "#tab-exhibits .main-container { max-width:none; padding-left:clamp(16px, 2vw, 32px); padding-right:clamp(16px, 2vw, 32px); }",
    ".exh-card > p { margin:0; }",
    ".exh-acts { display:flex; flex-wrap:wrap; gap:8px 22px; align-items:center; }",
    ".exh-rq-list { display:grid; gap:12px; min-width:0; }",
    ".exh-rq { gap:8px; }",
    ".exh-rq p { margin:0; }",
    ".exh-rq-words { color:var(--text-strong); font-size:1.02rem; white-space:pre-wrap; overflow-wrap:anywhere; max-width:var(--cpl-measure,none); }",
    ".exh-rq-dry { display:grid; gap:4px; padding-top:6px; border-top:1px solid var(--border); }",
    ".exh-rq-ex { margin:2px 0 0; padding-left:1.2em; font-size:.88rem; color:var(--text-body); overflow-wrap:anywhere; }",
    ".exh-teach { display:grid; gap:6px; border-top:1px solid var(--border); padding-top:10px; }",
    ".exh-ta { font:inherit; color:var(--text-body); background:var(--surface-subtle); border:1px solid var(--border-strong); border-radius:6px; padding:6px 8px; width:100%; box-sizing:border-box; min-width:0; }",
    ".exh-empty { color:var(--text-muted); margin:0; }",
    ".exh-views button.exh-w { font-size:.95rem; }",
    ".exh-rel-tier { margin:6px 0 0; font-size:.82rem; font-weight:600; color:var(--text-muted); }",
    ".exh-rule-notes p, .exh-rule-notes ol { margin:4px 0; }",
    "@media (prefers-reduced-motion: reduce) { .exh-wrap * { transition:none !important; } }"
  ].join("\n");
  function ensureCss() {
    if (document.getElementById("exh-css")) return;
    document.head.appendChild(el("style", { id: "exh-css", text: CSS }));
  }

  var booted = false;
  /* A visit starts on Rules, or on the view its address names (Sam, 2026-10-21: tabs never remember a filter). */
  function newVisit() {
    state.view = "rules";
    routeFromHash();
    render();
  }
  /* #exhibits/<view> opens one view, read once per visit; the address is not remembered. A word that names no view opens Rules. */
  function routeFromHash() {
    var parts = String(location.hash || "").replace(/^#/, "").split("/"), v = parts[1];
    if (parts[0] !== "exhibits" || !Object.prototype.hasOwnProperty.call(VIEWS, v)) return false;
    state.view = v;
    if (v === "requests") loadRequests().then(render);
    if (v === "cpl-ai") { state.cplAiCode = parts[2] ? decodeURIComponent(parts[2]) : null; loadCplAi(); }
    return true;
  }
  /* The view a sign-in link returns to (cpl_session.js viewAddress): the address routeFromHash reads, built from what is on screen. */
  if (window.CPL_SESSION && CPL_SESSION.viewAddress) CPL_SESSION.viewAddress("exhibits", function () {
    if (state.view === "cpl-ai" && window.CPL_EXHIBITS_CPLAI) return window.CPL_EXHIBITS_CPLAI.address();
    return "exhibits/" + state.view;
  });
  function boot() {
    if (booted) return Promise.resolve();
    booted = true;
    routeFromHash();
    render();
    window.addEventListener("cpl-tab-activated", function (e) {
      if (e && e.detail && e.detail.tab === "exhibits") newVisit();
    });
    window.addEventListener("cpl-session-changed", function () {
      checkSession().then(render);
    });
    return Promise.all([load(), loadSweep(), loadRules()]).then(function () {
      render();
      return checkSession();
    }).then(render);
  }

  window.CPL_EXHIBITS = {
    boot: boot, render: render, load: load, ensureCss: ensureCss, _state: state, _routeFromHash: routeFromHash, loadSweep: loadSweep, loadRules: loadRules,
    _requestRows: requestRows, _requestState: requestState, _sendRequest: sendRequest, _switchRequest: switchRequest, _dryRunLines: dryRunLines
  };
})();
