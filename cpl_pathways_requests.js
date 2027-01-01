// cpl_pathways_requests.js: Credit requests, what people have asked colleges to give credit for, as the CPL team reads them.
//
// #cpl-pathways/requests
//   draw(ctx)   the page: each request, newest first, with its college, course, credentials and who asked, and its letter.
//               Under it, in a box of their own, the requests to join the pilot.
//   open()      true where this browser holds the team phrase or a sign-in.
//
// WHY. A credential's page, a course and the Credential Catalog can each ask a college for credit (adopt_panel.js), and the
// request lands in cpl_adoption_interest. The page after it says a person on the CPL team reads it, and until this page no
// view of COBI showed one.
// WHO. A row holds a name and an email. The database gives rows to a reviewer's sign-in or to the team phrase alone, and an
// empty list to anyone else, so the page asks who is reading before it says there are none.
// IN MAP. A request is in MAP once the Catalog's nightly file, read from MAP, holds the credential's credit at that college in
// the course asked. Credit there in other courses leaves it open, and those courses are named.
// PILOT. The CPL Pathways tour ends on a request to join the pilot of the college CPL sites (library/cpl-pathways-tour/, the lead,
// 2027-01-01: "the end of the tour should be an invitation to join the pilot"). It lands in the same table with a program_id that
// begins pilot:, names no course, and is never counted or listed among the credit requests. Its email is counted, never shown
// (ruling of 2026-11-06).
// It reads, and writes nothing. The letter is a person's to send (cpl_letter.js).
// Guarded by tests/cpl_pathways_requests.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_REQUESTS) return;

  var KEY = "cpl_team_pass", FEW = 25, MOST = 1000;
  var COLS = "id,created_at,program_id,program_label,course_code,course_title,credentials,adopter_college,contact_name,contact_email,note";
  var V = null, now = null, rows = null, joins = [], state = "", which = "";   // rows: credit requests; joins: pilot requests; state: "", reading, closed, refused, barred, failed, read

  function F() { return window.CPL_PATHWAYS_FRAME; }
  function W() { return window.CPL_PATHWAYS_WAY.words; }
  function R() { return window.CPL_PATHWAYS_SEARCH.rows; }
  function C() { return window.CPL_PATHWAYS_CREDENTIAL; }
  function el(t, c, k) { return F().el(t, c, k); }

  /* ── Who is reading ── */
  function phrase() { try { return window.localStorage.getItem(KEY) || ""; } catch (e) { return ""; } }
  function signed() { var S = window.CPL_SESSION; try { return !!(S && S.isFresh && S.isFresh()); } catch (e) { return false; } }
  function open() { return !!phrase() || signed(); }
  function heads(ctx, words) {
    var h = signed() ? Object.assign({}, window.CPL_SESSION.authHeaders()) : ctx.db.headers(), p = words === undefined ? phrase() : words;
    if (p) h["x-team-pass"] = p;
    return h;
  }
  function ask(ctx, path, words, body) {
    return window.fetch(ctx.db.url + "/rest/v1/" + path, body ? { method: "POST", headers: Object.assign(heads(ctx, words), { "Content-Type": "application/json" }), body: "{}" } : { headers: heads(ctx, words) })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  }
  // The two checks the rows' own rule makes: the team phrase, or a reviewer's sign-in.
  function allowed(ctx, words) {
    return ask(ctx, "rpc/team_pass_ok", words, true).then(function (ok) { return ok === true || (signed() ? ask(ctx, "rpc/is_allowed_reviewer", words, true).then(function (r) { return r === true; }) : false); });
  }
  function load(ctx, words) {
    state = "reading";
    return allowed(ctx, words).then(function (ok) {
      if (!ok) { state = words !== undefined ? "refused" : signed() ? "barred" : "closed"; return; }
      if (words) try { window.localStorage.setItem(KEY, words); } catch (e) { /* a private window: the phrase lasts the page */ }
      return ask(ctx, "cpl_adoption_interest?select=" + COLS + "&order=created_at.desc&limit=" + MOST, words).then(function (got) { got = got || []; rows = got.filter(function (r) { return !pilot(r); }); joins = got.filter(pilot); state = "read"; });
    }).catch(function () { state = "failed"; }).then(function () { if (now) now.again(); });
  }

  /* ── One request ── */
  function pilot(r) { return /^pilot:/.test(r.program_id || ""); }
  // The form saves the titles in one line, "A | B"; past its limit, "12 exhibits, listed in the note", which no card matches.
  function names(r) { return String(r.credentials || "").split(" | ").map(function (t) { return t.trim(); }).filter(Boolean); }
  function card(name) { return ((now.data || {}).credentials || []).filter(function (c) { return c.t === name; })[0] || null; }
  function giving(name) { var c = card(name); return (c && c.a || []).map(function (a) { return (now.data.colleges[a[0]] || [])[0]; }).filter(Boolean); }
  function same(a, b) { return String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase(); }
  // A course's code however it is written: AJ-162, or MA 10 for MA 010.
  function loose(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "").replace(/([a-z])0+(?=\d)/g, "$1"); }
  // MAP's own line for a credential at the college asked: its courses, and how many more the Catalog left out. Null: none.
  function award(r, name) {
    var c = card(name), a = (c && c.a || []).filter(function (a) { return same((now.data.colleges[a[0]] || [])[0], r.adopter_college); })[0];
    return a ? { codes: C().codes(a[2] || ""), more: (/and (\d+ more)$/.exec(a[2] || "") || [])[1] || "" } : null;
  }
  function asked(r, name) { var a = award(r, name); return !!a && (!r.course_code || a.codes.some(function (c) { return loose(c) === loose(r.course_code); })); }
  function there(r) { return names(r).filter(function (n) { return asked(r, n); }); }
  // The courses MAP holds it in instead: "AUTO B21 and 2 more".
  function instead(r, name) { var a = award(r, name); return !a || asked(r, name) || !a.codes.length ? "" : a.codes.join(", ") + (a.more ? " and " + a.more : ""); }
  function done(r) { var n = names(r).length; return !!n && there(r).length === n; }
  function status(r) { var n = names(r).length, k = there(r).length; return !now.data ? "" : !k ? "Open" : k === n ? "In MAP" : k + " of " + n + " in MAP"; }
  function when(t) { var d = new Date(t); return isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
  function from(r) {
    var mail = el("a", null, r.contact_email || ""); mail.href = "mailto:" + (r.contact_email || "");
    return [r.contact_name ? el("div", null, r.contact_name) : null, r.contact_email ? mail : null, r.note ? el("p", "cplprq-note", r.note) : null].filter(Boolean);
  }
  function letter(r, by) {
    var line = by.closest("tr"), next = line.nextElementSibling;
    if (next && next.classList.contains("cplprq-letter")) { line.parentNode.removeChild(next); by.setAttribute("aria-expanded", "false"); return; }
    Promise.all([now.letter(), now.contacts(r.adopter_college).catch(function () { return null; })]).then(function (got) {
      if (!line.parentNode) return;
      var all = names(r), known = all.filter(card), one = all.length === 1 && known.length ? card(all[0]) : null;   // a name the Catalog lacks has no page
      var cell = el("td", null, [!got[0] ? "The letter did not load. Close and reopen to try again." : got[0].node({ college: r.adopter_college, code: r.course_code || "", title: r.course_title || "", page: now.address(r.adopter_college, known[0]),
        evidence: one ? { url: new URL(now.evidence(one, r.adopter_college, r.course_code), location.href).href, compared: false, confidence: null, draft: true, adopt: !!(one.m || []).length } : null,
        credentials: all.map(function (n) { return { name: n, at: giving(n), here: instead(r, n) }; }) }, got[1] && { email: got[1].coordinator || "" })]);
      cell.colSpan = line.cells.length;
      line.parentNode.insertBefore(el("tr", "cplprq-letter", [cell]), line.nextSibling);
      by.setAttribute("aria-expanded", "true");
    });
  }
  function cells(r) {
    var K = C(), course = [r.course_code, r.course_title].filter(Boolean).join(", "), by = F().word("Draft letter", function () { letter(r, by); });
    by.setAttribute("aria-expanded", "false"); by.setAttribute("aria-label", "Draft letter to " + r.adopter_college + " for " + (r.course_code || r.course_title));
    return [K.th([F().word(r.adopter_college, function () { now.go({ college: r.adopter_college }); })]), K.td(course, "Course"),
      K.td([el("ul", "cplprq-list", names(r).map(function (n) {
        var c = card(n), see = c && F().word("Evidence", function () { now.show(c, r.adopter_college, r.course_code, see); });
        if (see) see.setAttribute("aria-label", "Evidence for " + n + " at " + r.adopter_college);
        return el("li", null, c ? [F().word(n, function () { now.go({ college: r.adopter_college, cred: n }); }), " \u00a0 ", see] : [n]);
      }))], "Credentials"),
      K.td(from(r), "From"), K.td(when(r.created_at), "Date"), K.td([status(r)].concat(names(r).map(function (n) { var t = instead(r, n); return t && el("div", "cplprq-note", "In MAP for " + t); }).filter(Boolean)), "Status"), K.td(done(r) ? "" : [by], "Letter")];
  }

  // Closed for want of a phrase or a sign-in, or by one that does not open the list: 1, or the line that says so.
  function shutBy(st) { return st === "closed" ? 1 : st === "refused" ? "That phrase doesn\u2019t match." : st === "barred" ? "That sign-in isn\u2019t on the reviewers\u2019 list." : 0; }
  // A sign-in made on the page opens the list without another press.
  if (typeof window.addEventListener === "function") window.addEventListener("cpl-session-changed", function () { if (now && shutBy(state) && signed()) load(now); });

  /* ── The page ── */
  function shut(ctx) {
    var i = el("input"), l = el("label", null, "Team phrase"), b = F().next("Open"), f = el("form", "cplprq-shut", [l, i, b]);
    i.type = "password"; i.id = "cplprq-phrase"; i.autocomplete = "current-password"; l.setAttribute("for", i.id); b.type = "submit";
    f.addEventListener("submit", function (e) { e.preventDefault(); if (i.value.trim()) load(ctx, i.value.trim()); });
    // COBI's header, which holds its sign-in, is off here: the same form opens under the phrase, and its link comes back to this page.
    var spot = el("div", "cplprq-sign"), S = window.CPL_REVIEWER_SIGNIN, sign = "a reviewer\u2019s sign-in";
    if (S) {
      sign = F().word(sign, function () { if (!spot.firstChild) { S.mountInto(spot, { title: "Sign in", blurb: "Reviewers only.", returnTab: "cpl-pathways" }); sign.setAttribute("aria-expanded", "true"); } var at = spot.querySelector("input"); if (at) at.focus(); });
      sign.setAttribute("aria-expanded", "false");
    }
    return [el("p", "cplpf-big", ["Requests name the people who asked, so the list opens with the team phrase or ", sign, "."]), f, spot];
  }
  function paint(ctx) {
    var list = (rows || []).filter(function (r) { return !which || (which === "map") === done(r); }), say = el("p", "cplprq-say");
    say.setAttribute("role", "status");
    if (shutBy(state)) { say.textContent = shutBy(state) === 1 ? "" : shutBy(state); return shut(ctx).concat(say); }
    if (state !== "read") { say.textContent = state === "failed" ? "The requests did not load." : "Reading the requests\u2026"; return [say].concat(state === "failed" ? [F().word("Try again", function () { load(ctx); ctx.again(); })] : []); }
    if (!rows.length) { say.textContent = "No requests yet."; return [say]; }
    var pick = el("div", "cplprq-pick", [["", "All"], ["open", "Open"], ["map", "In MAP"]].map(function (o) { var w = F().word(o[1], function () { which = o[0]; V.key = ""; now.again(); }); w.setAttribute("aria-pressed", String(which === o[0])); return w; }));
    pick.setAttribute("role", "group"); pick.setAttribute("aria-label", "Status");
    if (!list.length) say.textContent = which === "map" ? "None is in MAP yet." : "None is open.";
    return [pick, say].concat(list.length ? C().table("Credit requests", ["College", "Course", "Credentials", "From", "Date", "Status", "Letter"], list, FEW, cells) : []);
  }
  // The requests to join the pilot, newest first: who asked, for which college or organization, and when.
  function paintJoins() {
    if (state !== "read" || !joins.length) return [];
    var K = C(), mails = joins.filter(function (r) { return r.contact_email; }).length, head = el("h3", "cplpf-h2", "Pilot requests");
    head.tabIndex = -1;
    return [head, el("p", "cplprq-note", W().many(joins.length, "request") + ". " + R().num(mails) + " left an email, which stays in the record.")]
      .concat(K.table("Pilot requests", ["College or organization", "Name", "Note", "Date"], joins, FEW, function (r) {
        return [K.th(r.adopter_college), K.td(r.contact_name || "", "Name"), K.td(r.note || "", "Note"), K.td(when(r.created_at), "Date")];
      }));
  }
  function toJoins() { var h = V.pilot.querySelector("h3"); if (!h) return; if (V.pilot.scrollIntoView) V.pilot.scrollIntoView({ block: "start" }); h.focus({ preventScroll: true }); }
  function draw(ctx) {
    R().ensureCss(); C().css(); css();
    now = ctx;
    if (!V) V = { page: null, box: el("section", "cplpf-box"), pilot: el("section", "cplpf-box") }, V.page = el("div", "cplpf cplps cplpcr cplprq", [V.box, V.pilot]);
    if (!state) { if (open()) load(ctx); else state = "closed"; }
    var key = [state, which, !!ctx.data, (rows || []).length, joins.length].join("|");
    if (V.key !== key) { V.key = key; R().fill(V.box, paint(ctx)); R().fill(V.pilot, paintJoins()); }
    var n = (rows || []).length, k = state === "read" && ctx.data ? rows.filter(done).length : 0, lead = state === "read" && n ? [W().many(n, "request") + (k ? ", " + R().num(k) + " in MAP" : "") + "."] : [];
    if (!V.pilot.hidden) lead = lead.concat(n ? " " : [], [[W().many(joins.length, "pilot request"), toJoins]], ".");
    F().set({ shape: "small", trail: ctx.trail, title: "Credit requests", lead: lead });
    return V.page;
  }
  function css() {
    if (document.getElementById("cplprq-css")) return;
    var IN = "#tab-cpl-pathways .cplprq ", s = document.createElement("style");
    s.id = "cplprq-css";
    s.textContent = [
      IN + ".cplprq-list { list-style:none; margin:0; padding:0; } " + IN + ".cplprq-note { margin:4px 0 0; color:var(--text-muted); } " + IN + "td a { display:inline-block; min-height:24px; line-height:24px; }",
      IN + ".cplprq-shut { display:flex; flex-wrap:wrap; align-items:center; gap:8px 12px; margin:14px 0; } " + IN + ".cplprq-shut label { font-weight:600; } " + IN + ".cplprq-sign { max-width:440px; } " + IN + ".cplprq-shut input { flex:0 1 280px; min-width:0; min-height:36px; padding:6px 10px; font:inherit; color:var(--text-body); background:var(--surface); border:1px solid var(--text-muted); border-radius:8px; }",
      IN + ".cplprq-pick { display:flex; flex-wrap:wrap; gap:4px 18px; margin:0 0 12px; } " + IN + ".cplprq-pick [aria-pressed=true] { text-decoration:underline; text-underline-offset:4px; } " + IN + ".cplprq-say:empty { display:none; }"
    ].join("\n");
    document.head.appendChild(s);
  }

  window.CPL_PATHWAYS_REQUESTS = { draw: draw, open: open, page: function () { return V && V.page; } };
})();
