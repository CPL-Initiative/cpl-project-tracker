/* adopt_panel.js — one Adopt chip per course and the side panel it opens (CPL-Initiative/cpl-project-tracker
 * issue #3412 item 4, Sam, 2026-11-16).
 *
 * A course that could earn credit for prior learning through one or more exhibits (the Could-adopt and
 * For-consideration titles) gets ONE chip, an underlined word: "<College> and N more give CPL for this course."
 * The named college is the nearest one doing it: a college in the same Strong Workforce region as the program's
 * college first (the region the Credential Catalog's Region filter reads, library/adopt/adopt_data.json
 * colleges[i][3]), then any college; within each, the college on the most of the course's exhibits, ties
 * alphabetical. A course with statewide recommendations and no granting college reads "Request Adopt (N)".
 *
 * The chip opens the form (Sam, 2026-12-27, on the mock of the nine views: "looks beautiful! yes, matching the mock is
 * good"): the course's code and title, one box for each exhibit, the nearest college's first, each "as <college> credits
 * it", then who asks. One press shows each exhibit's issuer, units and granting colleges, from the Catalog (title t,
 * issuer i, median units p, per-college units a). One button sends ONE request for the checked exhibits to the Quick
 * Adopt intake (public cpl_adoption_interest, anon INSERT-only; schema of record kb/supabase_adoption_interest.sql).
 * A press while a request saves sends nothing more, and a request that is not saved leaves the form as it was typed.
 *
 * opts.onSent({ course: { code, title }, exhibits: [titles], college }), when a caller gives one, is called once, after
 * the request is saved, and says what comes next (CPL Pathways opens Request recorded, cpl_pathways_sent.js). It is
 * handed no contact detail. A caller that gives none, or one that fails, leaves the form's own line of thanks.
 *
 * Shared, never copied: CPL Pathways' catalog-record course cards (cpl_pathways.js, into its own side panel) and
 * the CPL Opportunity page (library/cpl-opportunity/, through college_cpl_workbook.js, into this file's panel).
 * DOM is built with createElement/textContent; chipHtml() escapes every value. It writes only the intake row.
 */
(function () {
  "use strict";

  var SUPABASE_URL = "https://hvuwhnbuahrtptokpqfh.supabase.co";
  // The public key comes from cpl_api.js, which the page loads first. Without that file a call carries no key and is refused.
  function apiHeaders(token, extra) { var A = window.CPL_API; return A ? A.headers(token, extra) : (extra || {}); }
  var INTAKE = SUPABASE_URL + "/rest/v1/cpl_adoption_interest";
  // The intake's column limits (kb/supabase_adoption_interest.sql).
  var MAX = { credentials: 600, precedent: 1200, note: 2000, program_id: 120, program_label: 200, course_title: 200, course_code: 40 };
  var PANEL_ID = "cpladp-panel";

  // ── The Credential Catalog (library/adopt/adopt_data.json) ───────────────────
  var cat = { data: null, error: null, loading: null, byTitle: null, byCollege: null };
  function norm(t) { return String(t == null ? "" : t).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
  function setCatalog(d) {
    cat.data = d && Array.isArray(d.credentials) ? d : null;
    cat.byTitle = null; cat.byCollege = null;
    if (!cat.data && !cat.error) cat.error = "the Credential Catalog holds no credentials";
    relabelAll();
    return cat.data;
  }
  function load(url) {
    if (cat.loading) return cat.loading;
    if (typeof window.fetch !== "function") { cat.error = "this page cannot read the Credential Catalog"; cat.loading = Promise.resolve(null); return cat.loading; }
    cat.loading = window.fetch(url, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(setCatalog, function (e) { cat.error = (e && e.message) || "the read failed"; relabelAll(); return null; });
    return cat.loading;
  }
  /* A caller that reads the Catalog itself (CPL Pathways' loadAdopt) hands its promise over, so the file is read once. */
  function useLoading(p) {
    if (!p || cat.loading) return cat.loading;
    cat.loading = Promise.resolve(p).then(function (d) { return setCatalog(d); }, function (e) { cat.error = (e && e.message) || "the read failed"; return null; });
    return cat.loading;
  }
  function indexes() {
    var D = cat.data;
    if (!D) return null;
    if (!cat.byTitle) {
      cat.byTitle = {};
      D.credentials.forEach(function (c) { var k = norm(c.t); if (k && !cat.byTitle[k]) cat.byTitle[k] = c; });
      cat.byCollege = {};
      (D.colleges || []).forEach(function (c, i) {
        var row = { i: i, name: c[0], region: c[3] || "" };
        [c[0], c[1]].forEach(function (n) { var k = norm(n); if (k && !cat.byCollege[k]) cat.byCollege[k] = row; });
      });
    }
    return cat;
  }
  function regionOf(college) {
    var ix = indexes();
    var row = ix && ix.byCollege[norm(college)];
    return row ? row.region : "";
  }
  function entryFor(title) {
    var ix = indexes();
    return ix ? ix.byTitle[norm(title)] || null : null;
  }

  // ── The model: one course's exhibits ─────────────────────────────────────────
  /* items: [{ title, colleges: [names], kind: "adopt" | "consider", cid, credit, issuer, units, links }]
   * missing: exhibits the build counts that the list does not yet carry (credentials_n beyond credentials);
   * collegesN: the build's count of granting colleges, when it has one. */
  function model(items, extra) {
    /* A page that builds its own cpladp-chip controls and opens its own panel (the CPL Pathways B.S. directory) reaches
       neither chip() nor ownPanel(), so the stylesheet goes in with the model (S747: live, the directory's Request
       Adopt controls and panel rows painted unstyled). */
    ensureCss();
    var seen = {}, out = [];
    (items || []).forEach(function (it) {
      if (!it || !it.title) return;
      var k = norm(it.title);
      if (seen[k]) {
        var was = seen[k];
        (it.colleges || []).forEach(function (c) { if (was.colleges.indexOf(c) < 0) was.colleges.push(c); });
        return;
      }
      var one = Object.assign({}, it, { colleges: (it.colleges || []).slice() });
      seen[k] = one;
      out.push(one);
    });
    extra = extra || {};
    return { items: out, missing: Math.max(0, extra.missing || 0), collegesN: extra.collegesN || 0 };
  }
  /* From a CPL Pathways catalog record's course (display.courses[code]): adopt.credentials and consider. */
  function fromRoep(info) {
    info = info || {};
    var adopt = info.adopt || {}, items = [];
    (adopt.credentials || []).forEach(function (a) {
      if (a && a.credential) items.push({ title: a.credential, colleges: a.colleges || [], kind: "adopt" });
    });
    (info.consider || []).forEach(function (x) {
      if (x && x.credential) items.push({ title: x.credential, colleges: [], kind: "consider", cid: x.cid || "", credit: x.credit || "", collegesN: x.colleges_n || 0 });
    });
    var listed = (adopt.credentials || []).length;
    return model(items, { missing: (adopt.credentials_n || listed) - listed, collegesN: adopt.colleges_n || 0 });
  }
  /* Granting colleges for an item: its own list, else the Catalog's colleges that award it, the home college left out. */
  function grantors(it, home) {
    if ((it.colleges || []).length) return it.colleges;
    var e = entryFor(it.title), D = cat.data;
    if (!e || !D) return [];
    var h = norm(home), out = [];
    (e.a || []).forEach(function (x) {
      var c = (D.colleges || [])[x[0]];
      var name = c && c[0];
      if (name && norm(name) !== h && norm(c[1]) !== h && out.indexOf(name) < 0) out.push(name);
    });
    return out.sort();
  }
  /* The college the chip names (Sam, 2026-11-16 2:21 PM: the program's own region first). */
  function pickCollege(m, home) {
    var count = {};
    m.items.forEach(function (it) {
      grantors(it, home).forEach(function (c) { count[c] = (count[c] || 0) + 1; });
    });
    var names = Object.keys(count);
    if (!names.length) return { name: "", total: 0 };
    function best(list) {
      return list.slice().sort(function (a, b) { return count[b] - count[a] || (a < b ? -1 : a > b ? 1 : 0); })[0];
    }
    var r = regionOf(home);
    var near = r ? names.filter(function (n) { return regionOf(n) === r; }) : [];
    return { name: best(near.length ? near : names), total: Math.max(names.length, m.collegesN || 0), near: !!near.length };
  }
  function exhibitCount(m) { return m.items.length + m.missing; }
  function label(m, home) {
    var p = pickCollege(m, home);
    if (!p.name) return "Request Adopt (" + exhibitCount(m) + ")";
    var more = p.total - 1;
    return more > 0 ? p.name + " and " + more + " more give CPL for this course." : p.name + " gives CPL for this course.";
  }

  // ── The chip ─────────────────────────────────────────────────────────────────
  var CSS_ID = "cpladp-css";
  /* Tokens: COBI's First Light names first, the public library page's names after, never a raw color. */
  var CSS = [
    ".cpladp-chip { display:inline-block; background:none; border:0; padding:0 2px; min-height:24px; font:inherit; font-size:.86rem; font-weight:600; text-align:left; cursor:pointer;",
    "  color: var(--link-text, var(--accent-link, var(--link))); text-decoration:underline; text-decoration-thickness:1px; text-underline-offset:3px; }",
    ".cpladp-chip:hover { text-decoration-thickness:2px; }",
    ".cpladp-chip:focus-visible, .cpladp-panel :is(button, a):focus-visible, .cpladp-list :focus-visible, .cpladp-form :focus-visible { outline:2px solid var(--focus-ring, var(--accent)); outline-offset:2px; }",
    ".cpladp-panel { position:fixed; z-index:9002; top:0; right:0; bottom:0; width:min(520px, 100vw); display:flex; flex-direction:column;",
    "  background: var(--surface-opaque, var(--surface)); color: var(--text-body, var(--ink)); border-left:1px solid var(--border, var(--line)); box-shadow:-8px 0 24px var(--shadow, transparent); }",
    ".cpladp-panel[hidden] { display:none !important; }",
    ".cpladp-head { flex:0 0 auto; display:flex; align-items:flex-start; justify-content:space-between; gap:12px; padding:max(12px, env(safe-area-inset-top, 0px)) 18px 10px; border-bottom:1px solid var(--border, var(--line)); }",
    ".cpladp-head h2 { margin:0; font-size:1.15rem; line-height:1.3; color: var(--text-strong, var(--heading)); }",
    ".cpladp-head h2:focus { outline:none; }",
    ".cpladp-head p { margin:2px 0 0; color: var(--text-body, var(--ink)); overflow-wrap:anywhere; }",
    ".cpladp-word { flex:0 0 auto; background:none; border:0; padding:0 2px; min-height:24px; font:inherit; text-align:left; color: var(--link-text, var(--accent-link, var(--link))); text-decoration:none; text-underline-offset:3px; cursor:pointer; }",
    ".cpladp-word:hover, .cpladp-word:focus-visible { text-decoration:underline; }",
    ".cpladp-details { padding:0; }",
    ".cpladp-body { flex:1 1 auto; overflow:auto; padding:8px 18px 28px; line-height:1.5; }",
    ".cpladp-more, .cpladp-wait { margin:6px 0 10px; font-size:.94rem; color: var(--text-muted, var(--muted)); }",
    ".cpladp-list { border:0; margin:0; padding:0; min-width:0; }",
    ".cpladp-list legend { padding:0; margin:4px 0 0; font-weight:600; color: var(--text-strong, var(--heading)); }",
    ".cpladp-list .cpladp-sr { position:absolute; width:1px; height:1px; margin:0; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }",
    ".cpladp-row { display:grid; grid-template-columns:20px minmax(0, 1fr); gap:4px 10px; padding:10px 0; }",
    ".cpladp-row + .cpladp-row { border-top:1px solid var(--border, var(--line)); }",
    ".cpladp-row input { width:20px; height:20px; margin:2px 0 0; accent-color: var(--accent-link, var(--link-mark, var(--link))); }",
    ".cpladp-row label { min-height:24px; font-weight:400; color: var(--text-strong, var(--heading)); overflow-wrap:anywhere; text-wrap:pretty; cursor:pointer; }",
    ".cpladp-row p, .cpladp-facts { grid-column:2; margin:0; font-size:.94rem; color: var(--text-muted, var(--muted)); overflow-wrap:anywhere; }",
    ".cpladp-facts { display:grid; gap:2px; color: var(--text-body, var(--ink)); }",
    ".cpladp-facts[hidden] { display:none; }",
    ".cpladp-facts .cpladp-unk { color: var(--text-muted, var(--muted)); }",
    ".cpladp-form { display:flex; flex-direction:column; gap:12px; min-width:0; margin-top:12px; }",
    ".cpladp-form label { display:block; font-weight:600; color: var(--text-strong, var(--heading)); }",
    ".cpladp-form input, .cpladp-form textarea { display:block; box-sizing:border-box; width:100%; min-width:0; min-height:46px; margin:5px 0 0; padding:11px 12px; font:inherit; font-weight:400;",
    "  color: var(--text-strong, var(--ink)); background: var(--surface-opaque, var(--surface)); border:1px solid var(--text-muted, var(--muted)); border-radius:8px; }",
    ".cpladp-form textarea { min-height:74px; resize:vertical; }",
    /* The next step: the one filled button. */
    ".cpladp-send { box-sizing:border-box; width:100%; min-height:46px; padding:12px 14px; border:0; border-radius:8px; font:inherit; font-weight:700; line-height:1.35; text-align:center; cursor:pointer;",
    "  color: var(--on-seal-blue, var(--surface)); background: var(--seal-blue, var(--link-mark, var(--link))); }",
    ".cpladp-send:hover { background: var(--lib-primary-hover, var(--seal-blue, var(--link-mark, var(--link)))); }",
    ".cpladp-send[aria-disabled=true] { cursor:wait; opacity:.75; }",
    ".cpladp-err { color: var(--red-alert, var(--heading)); font-weight:600; }",
    ".cpladp-err:empty { margin-top:-12px; }",   // no line, no gap
    ".cpladp-ok { margin-top:14px; font-weight:600; color: var(--text-strong, var(--heading)); }",
    ".cpladp-small { margin:0; font-size:.94rem; color: var(--text-muted, var(--muted)); }",
    "@media print { .cpladp-panel, .cpladp-chip { display:none !important; } }"
  ].join("\n");
  function ensureCss() {
    if (typeof document === "undefined" || document.getElementById(CSS_ID)) return;
    var st = document.createElement("style");
    st.id = CSS_ID;
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  /* A chip element. opts: { home, course: {code, title}, program: {id, label}, open(title, sub, opener) -> body,
   * controls (the panel's id), adopterCollege }. Returns null when the course has nothing to adopt. */
  function chip(m, opts) {
    if (!m || !m.items.length) return null;
    ensureCss();
    var b = el("button", "cpladp-chip", label(m, opts.home));
    b.type = "button";
    b.setAttribute("aria-haspopup", "dialog");
    b.setAttribute("aria-expanded", "false");
    b.setAttribute("aria-controls", opts.controls || PANEL_ID);
    b._cpladp = { m: m, opts: opts };
    b.addEventListener("click", function () { openFor(b, m, opts); });
    return b;
  }
  /* The same chip as an HTML string, for a page that paints with innerHTML; its click is the page's to route. */
  function chipHtml(m, opts) {
    if (!m || !m.items.length) return "";
    ensureCss();
    return '<button type="button" class="cpladp-chip" aria-haspopup="dialog" aria-expanded="false" aria-controls="' + esc(opts.controls || PANEL_ID) + '"'
      + (opts.attrs || "") + ">" + esc(label(m, opts.home)) + "</button>";
  }
  function relabelAll() {
    if (typeof document === "undefined") return;
    var list = document.querySelectorAll(".cpladp-chip");
    for (var i = 0; i < list.length; i++) {
      var c = list[i]._cpladp;
      if (c) list[i].textContent = label(c.m, c.opts.home);
    }
  }

  // ── The panel this file owns (a page without one of its own) ────────────────
  var own = { panel: null, opener: null, refind: null, seq: 0 };
  function ownPanel() {
    if (own.panel) return own.panel;
    ensureCss();
    var p = el("aside", "cpladp-panel");
    p.id = PANEL_ID;
    p.hidden = true;
    p.setAttribute("role", "dialog");
    p.setAttribute("aria-modal", "false");
    p.setAttribute("aria-labelledby", PANEL_ID + "-h");
    var head = el("div", "cpladp-head"), words = el("div");
    var h = el("h2", null, "");
    h.id = PANEL_ID + "-h";
    h.tabIndex = -1;
    words.appendChild(h);
    words.appendChild(el("p", null, ""));
    var close = el("button", "cpladp-word", "Close");
    close.type = "button";
    close.addEventListener("click", closeOwn);
    head.appendChild(words);
    head.appendChild(close);
    p.appendChild(head);
    p.appendChild(el("div", "cpladp-body"));
    p.addEventListener("keydown", function (e) { if (e.key === "Escape") closeOwn(); });
    document.body.appendChild(p);
    own.panel = p;
    return p;
  }
  function openOwn(title, sub, opener, refind) {
    var p = ownPanel();
    if (own.opener && own.opener !== opener && own.opener.setAttribute) own.opener.setAttribute("aria-expanded", "false");
    own.opener = opener || null;
    own.refind = refind || null;
    p.querySelector("h2").textContent = title;
    p.querySelector(".cpladp-head p").textContent = sub || "";
    var body = p.querySelector(".cpladp-body");
    while (body.firstChild) body.removeChild(body.firstChild);
    p.hidden = false;
    try { p.querySelector("h2").focus(); } catch (e) { /* best effort */ }
    return body;
  }
  function closeOwn() {
    if (!own.panel || own.panel.hidden) return;
    own.panel.hidden = true;
    own.seq++;
    var back = own.opener;
    if (!(back && document.contains(back)) && own.refind) back = own.refind();
    own.opener = null; own.refind = null;
    if (back && back.setAttribute) back.setAttribute("aria-expanded", "false");
    if (back && back.focus) { try { back.focus(); } catch (e) { /* best effort */ } }
  }

  // ── The panel's contents ─────────────────────────────────────────────────────
  function fmtUnits(u) { var n = Number(u); return isFinite(n) ? String(Math.round(n * 10) / 10) + (Math.round(n * 10) === 10 ? " unit" : " units") : ""; }
  function unitsWords(it) {
    var e = entryFor(it.title);
    if (e && e.p != null && fmtUnits(e.p) !== "") {
      var n = (e.a || []).length;
      return fmtUnits(e.p) + ", the median across the " + n + (n === 1 ? " college that awards it." : " colleges that award it.");
    }
    if (it.units != null && fmtUnits(it.units) !== "") return fmtUnits(it.units) + ", the median among peer colleges.";
    if (it.credit) return "Units not on file; the statewide recommendation reads: " + it.credit + ".";
    return "";
  }
  // "Ironworker Apprenticeship — Reinforcing" reads with a comma in a sentence. What is sent keeps the title as it is.
  function plain(title) { return String(title || "").replace(/\s*[—:]\s+/g, ", "); }
  /* The exhibits in the order a college reads them, the nearest college's first: those of the college the chip names, then
     those of another college in the home college's region, then the rest, then the recommendations no college grants yet.
     by: the college whose credit the exhibit's line names. */
  function nearestFirst(m, home) {
    var lead = pickCollege(m, home).name;
    return m.items.map(function (it, i) {
      var p = lead && grantors(it, home).indexOf(lead) >= 0 ? { name: lead } : pickCollege({ items: [it] }, home);
      return { it: it, i: i, by: p.name, rank: !p.name ? 3 : p.name === lead ? 0 : p.near ? 1 : 2 };
    }).sort(function (a, b) { return a.rank - b.rank || a.i - b.i; });
  }
  // A recommendation for consideration says so in sight.
  function considers(it, home) {
    if (it.kind !== "consider") return "";
    if (!grantors(it, home).length) return "No college grants it yet; it is a statewide recommendation" + (it.cid ? " for " + it.cid : "") + ".";
    return it.cid ? "A statewide recommendation for " + it.cid + "." : "";
  }
  function facts(it, home) {
    var box = el("div", "cpladp-facts"), e = entryFor(it.title);
    function line(text, unknown) { box.appendChild(el("span", unknown ? "cpladp-unk" : null, text)); }
    var issuer = (e && e.i) || it.issuer || "";
    line(issuer ? "Issuer: " + issuer + "." : "The issuer is not on file.", !issuer);
    var u = unitsWords(it);
    line(u || "The units are not on file.", !u);
    var g = grantors(it, home);
    if (g.length) line("Already gives CPL for it: " + g.join(", ") + ".");
    else if (it.kind !== "consider") line("No granting college is on file.", true);
    var links = typeof it.links === "function" ? it.links(it.title, home) : null;
    if (links) box.appendChild(links);
    return box;
  }
  /* The one intake row for the checked exhibits (pure, so a test can read it). ctx: { program: {id, label},
   * course: {code, title} }; form: { adopter_college, contact_name, contact_email, note }. Returns { body } or
   * { error } — never a row that drops a checked exhibit. */
  function requestBody(ctx, checked, form, home) {
    if (!checked || !checked.length) return { error: "Check at least one exhibit to request." };
    form = form || {};
    var college = String(form.adopter_college || "").trim(), email = String(form.contact_email || "").trim();
    if (college.length < 2) return { error: "Your college is required." };
    if (email.indexOf("@") < 1) return { error: "A work email is required." };
    var titles = checked.map(function (it) { return it.title; });
    var creds = titles.join(" | ");
    var prec = checked.map(function (it) {
      var g = grantors(it, home);
      return it.title + ": " + (g.length ? g.join(", ") : "no granting college on file");
    }).join(" | ");
    var userNote = String(form.note || "").trim(), note = userNote;
    if (creds.length > MAX.credentials || prec.length > MAX.precedent) {
      // One row still: a short count in credentials, the full list in the note, and the precedent as counts.
      var list = "Exhibits requested (" + titles.length + "): " + titles.join(" | ");
      note = list + (userNote ? "\n\n" + userNote : "");
      if (note.length > MAX.note) {
        return { error: "The " + titles.length + " checked exhibits and your note are too long for one request (" + note.length + " of " + MAX.note
          + " characters). Shorten the note or send the exhibits in two requests." };
      }
      creds = titles.length + " exhibits, listed in the note";
      if (prec.length > MAX.precedent) {
        prec = checked.map(function (it) { var n = grantors(it, home).length; return it.title + " (" + n + (n === 1 ? " college)" : " colleges)"); }).join(" | ");
        if (prec.length > MAX.precedent) prec = titles.length + " exhibits; the panel lists the colleges that grant each";
      }
    }
    var prog = ctx.program || {}, course = ctx.course || {};
    return { body: {
      program_id: String(prog.id || "unknown").slice(0, MAX.program_id),
      program_label: String(prog.label || "").slice(0, MAX.program_label) || null,
      course_code: course.code ? String(course.code).slice(0, MAX.course_code) : null,
      course_title: String(course.title || course.code || "(course)").slice(0, MAX.course_title),
      credentials: creds,
      precedent: prec || null,
      adopter_college: college.slice(0, 120),
      contact_name: String(form.contact_name || "").trim().slice(0, 120) || null,
      contact_email: email.slice(0, 200),
      note: note || null,
    } };
  }
  function send(body) {
    return window.fetch(INTAKE, {
      method: "POST",
      headers: apiHeaders(null, { "Content-Type": "application/json", "Prefer": "return=minimal" }),
      body: JSON.stringify(body),
    }).then(function (r) { if (!r.ok) throw new Error("intake " + r.status); return r; });
  }
  var formSeq = 0;
  function paint(body, m, opts) {
    var home = opts.home || "", n = exhibitCount(m), list = nearestFirst(m, home), one = list.length === 1;
    if (m.missing > 0) {
      body.appendChild(el("p", "cpladp-more", m.missing + (m.missing === 1 ? " more exhibit matches" : " more exhibits match") + " this course than this list shows ("
        + n + " in all). The full list arrives with the next catalog display update."));
    }
    if (!cat.data) {
      body.appendChild(el("p", "cpladp-more", cat.error
        ? "The Credential Catalog could not be read (" + cat.error + "), so issuers and units come only from this page's own data."
        : "The Credential Catalog is still loading, so issuers and units come only from this page's own data."));
    }
    // The boxes a caller asks to start checked; a course with one exhibit has nothing to choose, so its box starts checked.
    var on = opts.checked || (one ? [list[0].it.title] : []);
    var id = "cpladp-f" + (++formSeq), fs = el("fieldset", "cpladp-list"), boxes = [], told = [];
    fs.id = id;
    fs.appendChild(el("legend", one ? "cpladp-sr" : null, one ? "The exhibit to request" : "Check the exhibits to request"));
    list.forEach(function (x, i) {
      var row = el("div", "cpladp-row"), cb = document.createElement("input"), lb = el("label"), say = considers(x.it, home), why = facts(x.it, home);
      cb.type = "checkbox";
      cb.id = id + "-x" + i;
      cb.value = String(i);
      cb.checked = on.indexOf(x.it.title) >= 0;
      lb.setAttribute("for", cb.id);
      lb.appendChild(el("span", "cpladp-t", plain(x.it.title)));
      if (x.by) lb.appendChild(document.createTextNode(", as " + x.by + " credits it"));
      row.appendChild(cb);
      row.appendChild(lb);
      if (say) row.appendChild(el("p", null, say));
      row.appendChild(why);
      fs.appendChild(row);
      boxes.push(cb);
      told.push(why);
    });
    // Each exhibit's issuer, units, colleges and MAP page, one press away. Over a list, so the word stays where it was pressed.
    var more = el("button", "cpladp-word cpladp-details");
    more.type = "button";
    more.setAttribute("aria-controls", id);
    function tell(on) {
      told.forEach(function (f) { f.hidden = !on; });
      more.textContent = (on ? "Hide" : "Show") + " issuer, units and colleges";
      more.setAttribute("aria-expanded", on ? "true" : "false");
    }
    more.addEventListener("click", function () { tell(told[0].hidden); });
    tell(false);
    fs.insertBefore(more, one ? null : fs.querySelector(".cpladp-row"));
    body.appendChild(fs);

    var form = el("form", "cpladp-form");
    form.noValidate = true;
    function field(name, words, type, value, fills) {
      var lb = el("label", null, words);
      var i = document.createElement(type === "textarea" ? "textarea" : "input");
      if (type !== "textarea") i.type = type || "text"; else i.rows = 2;
      i.name = name;
      i.setAttribute("maxlength", name === "note" ? "2000" : "200");
      if (fills) i.setAttribute("autocomplete", fills);
      if (value) i.value = value;
      lb.appendChild(i);
      form.appendChild(lb);
      return i;
    }
    var college = field("adopter_college", "Your college (required)", "text", opts.adopterCollege || "", "organization");
    var name = field("contact_name", "Your name", "text", "", "name");
    var email = field("contact_email", "Work email (required)", "email", "", "email");
    var note = field("note", "Anything the team should know", "textarea");
    var go = el("button", "cpladp-send", "Send one request for the checked exhibits");
    go.type = "submit";
    var err = el("span", "cpladp-err", "");
    err.setAttribute("role", "alert");
    form.appendChild(go);
    form.appendChild(err);
    form.appendChild(el("p", "cpladp-small", "The request goes to the CPL team. The public cannot read your contact details."));
    body.appendChild(form);
    var saving = false;
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (saving) return;
      err.textContent = "";
      var checked = boxes.filter(function (b) { return b.checked; }).map(function (b) { return list[Number(b.value)].it; });
      var got = requestBody(opts, checked, { adopter_college: college.value, contact_name: name.value, contact_email: email.value, note: note.value }, home), going;
      if (got.error) { err.textContent = got.error; return; }
      function busy(on) { saving = on; if (on) go.setAttribute("aria-disabled", "true"); else go.removeAttribute("aria-disabled"); }
      function saved() {
        var c = opts.course || {};
        if (typeof opts.onSent === "function") {
          try {
            opts.onSent({ course: { code: c.code || "", title: c.title || "" }, exhibits: checked.map(function (it) { return it.title; }), college: got.body.adopter_college });
            return;
          } catch (e) { /* the request is saved all the same, so the form says it */ }
        }
        var ok = el("p", "cpladp-ok", "Request recorded for " + checked.length + (checked.length === 1 ? " exhibit" : " exhibits") + ". The CPL team will follow up with your curriculum office.");
        ok.setAttribute("role", "status");
        form.parentNode.replaceChild(ok, form);
        boxes.forEach(function (b) { b.disabled = true; });
      }
      function failed() {
        busy(false);
        err.textContent = "The request could not be recorded. Try again, or email the CPL team.";
      }
      busy(true);
      try { going = (opts.send || window.CPL_ADOPT_PANEL.send)(got.body); } catch (e) { failed(); return; }
      going.then(saved, failed);
    });
    return { boxes: boxes, form: form };
  }
  // The course under the form's heading, as its page prints it.
  function courseLine(opts) { var c = opts.course || {}; return [c.code, c.title].filter(Boolean).join(", "); }
  /* Open the form for a model. A caller with its own side panel passes opts.open(title, sub, opener) -> body;
   * otherwise this file's panel opens. opts.sub is said where no course is named. opts.refind() finds the chip again after the page repaints. */
  function openFor(opener, m, opts) {
    ensureCss();
    var title = "Request Adopt", sub = courseLine(opts) || opts.sub || opts.home || "";
    var body = opts.open ? opts.open(title, sub, opener) : openOwn(title, sub, opener, opts.refind);
    if (!body) return Promise.resolve(null);   // the caller's own sidebar shut on a second press
    if (opener && opener.setAttribute) opener.setAttribute("aria-expanded", "true");
    if (!cat.data && cat.loading && !cat.error) {
      var wait = el("p", "cpladp-wait", "Reading the Credential Catalog for issuers and units.");
      body.appendChild(wait);
      var seq = ++own.seq;
      return cat.loading.then(function () {
        if (seq !== own.seq || !wait.parentNode) return null;
        wait.parentNode.removeChild(wait);
        return paint(body, m, opts);
      });
    }
    return Promise.resolve(paint(body, m, opts));
  }

  window.CPL_ADOPT_PANEL = {
    load: load, useLoading: useLoading, setCatalog: setCatalog, catalog: function () { return cat.data; },
    model: model, fromRoep: fromRoep, label: label, pickCollege: pickCollege, regionOf: regionOf, grantors: grantors,
    chip: chip, chipHtml: chipHtml, relabelAll: relabelAll, open: openFor, close: closeOwn,
    requestBody: requestBody, send: send, PANEL_ID: PANEL_ID, MAX: MAX,
  };
})();
