// nc_cip_picker.js — the noncredit category picker on CIP Codes > Review my programs.
//
// WHAT IT DOES. A noncredit program belongs to one of the Chancellor's Office's ten noncredit categories, and the
// category sets its CIP code, its CDCP eligibility and whether it can be CTE. On each noncredit program this draws one
// block: the category its record points to, all ten to choose from, the CIP codes the category allows, and Confirm.
// Spec: docs/noncredit_cip_category_scope.md section 5. Lane: docs/reference/lanes/noncredit-cip-categories.md.
//
// GUARDS (each earned; tests/nc_cip_picker.test.js holds them)
//   * A proposal is computed here and never stored. Only a person's Confirm writes a row (#1192, reverted in #1194).
//   * All ten categories can always be chosen. Two of them name who is served, not what is taught (Substantial
//     Disabilities, Courses for Older Adults), so they are never proposed.
//   * 34.010x sits in Health and Safety and in Parenting: the block names both and picks neither.
//   * A credit code points to Short-Term Vocational, where it is the second code. It does not prove it, so that row
//     has no one-click Confirm: the person opens it and reads the choice.
//   * CTE is stated only once the category is confirmed.
//   * Nothing reaches COCI, and the block says so.
//
// WHERE IT WRITES. public.nc_cip_category_decisions (kb/migrations/2026-11-07_nc_cip_category_decisions.sql; DR-33).
// A reviewer's sign-in writes and the team phrase reads. The name and time come from the sign-in, in the database. A
// change names the save it read (confirmed_at), so two people on one program cannot overwrite each other unseen.
(function () {
  "use strict";
  if (window.CPL_NC_CIP) return;

  var REST = (window.CPL_SUPABASE_URL || "https://hvuwhnbuahrtptokpqfh.supabase.co") + "/rest/v1/nc_cip_category_decisions";
  var CATS = null, LOADING = null;
  var ROWS = {};    // college -> { state: "loading" | "ok" | "signin" | "off" | "error", by: { program_key: row } }
  var DRAFT = {};   // program_key -> { open, category, primary, secondary, note, busy, msg, bad }
  var STV = "short_term_vocational", SEQ = 0;

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in (attrs || {})) {
      if (attrs[k] == null || attrs[k] === false) continue;
      e.setAttribute(k === "cls" ? "class" : k, attrs[k] === true ? "" : attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function code(c) { return el("span", { cls: "cipx-code" }, [c]); }
  function key(p) { return p.college + "|" + p.ctrl; }
  function cat(id) { for (var i = 0; CATS && i < CATS.categories.length; i++) if (CATS.categories[i].id === id) return CATS.categories[i]; return null; }
  function label(id) { var c = cat(id); return c ? c.label : id; }

  /* ── the category list ── */
  function setCategories(d) { CATS = d && d.categories ? d : null; }
  function ready(cb) {
    if (CATS) { cb(true); return; }
    if (!LOADING) LOADING = fetch("kb/noncredit_cip_categories.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).then(setCategories);
    LOADING.then(function () { cb(!!CATS); }, function () { LOADING = null; cb(false); });
  }

  /* ── the proposal: computed from the code the program holds, never stored ── */
  function categoriesOf(c) {
    return CATS.categories.filter(function (k) {
      return !k.population_not_content && k.cips.some(function (x) { return !x.credit_expected && x.codes.indexOf(c) >= 0; });
    }).map(function (k) { return k.id; });
  }
  function propose(c, byCode) {
    var row = c ? byCode[c] : null, kind = row ? row.cat : null;
    if (kind === "Noncredit") {
      var ids = categoriesOf(c);
      if (ids.length === 1) return { why: "code", category: ids[0], primary: c };
      if (ids.length > 1) return { why: "shared", among: ids, primary: c };
      return { why: "offlist" };
    }
    if (kind === "CTE" || kind === "Non-CTE" || kind === "Both") return { why: "credit", category: STV, primary: "32.0111", secondary: c };
    return { why: "none" };
  }

  /* ── the codes a category allows ── */
  function primaries(id, byCode) {
    var k = cat(id), out = [], seen = {};
    if (!k) return out;
    k.cips.forEach(function (x) {
      x.codes.forEach(function (c) { if (!seen[c]) { seen[c] = 1; out.push([c, (x.titles && x.titles[c]) || (byCode[c] || {}).t || x.label]); } });
    });
    if (k.any_noncredit_cip) Object.keys(byCode).sort().forEach(function (c) {
      if (byCode[c].cat === "Noncredit" && !seen[c]) { seen[c] = 1; out.push([c, byCode[c].t]); }
    });
    return out;
  }
  function isCredit(c, byCode) { var r = byCode[c]; return !!r && (r.cat === "CTE" || r.cat === "Non-CTE" || r.cat === "Both"); }
  function secondaries(p) {
    var out = [], seen = {};
    [p.chosen, p.assigned].concat(p.topCodes || []).forEach(function (c) {
      if (c && !seen[c] && isCredit(c, p.byCode)) { seen[c] = 1; out.push([c, p.byCode[c].t]); }
    });
    return out.sort(function (a, b) { return a[0] < b[0] ? -1 : 1; });
  }

  /* ── reading and saving ── */
  function session() {
    var S = window.CPL_SESSION, s = S && S.get ? S.get() : null;
    return s && s.email ? s : null;
  }
  function phrase() { try { return window.localStorage.getItem("cpl_team_pass") || ""; } catch (e) { return ""; } }
  function headers(extra) {
    var h = window.CPL_SESSION && CPL_SESSION.authHeaders ? CPL_SESSION.authHeaders(extra) : (extra || {});
    var t = phrase(); if (t) h["x-team-pass"] = t;
    return h;
  }
  function fresh() { return Promise.resolve(window.CPL_SESSION && CPL_SESSION.ensureFresh ? CPL_SESSION.ensureFresh() : null); }
  function load(college, cb) {
    var R = ROWS[college];
    // A failed read is not tried again by itself: the page redraws after each answer, so a retry here would never stop.
    if (R && R.state !== "signin") return;
    if (!session() && !phrase()) { ROWS[college] = { state: "signin", by: {} }; return; }
    R = ROWS[college] = { state: "loading", by: {} };
    fresh().then(function () {
      return fetch(REST + "?select=*&college=eq." + encodeURIComponent(college), { headers: headers() });
    }).then(function (r) {
      if (r.status === 404) { R.state = "off"; return null; }
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (rows) {
      if (!rows) return;
      rows.forEach(function (x) { R.by[x.program_key] = x; });
      R.state = "ok";
    }).catch(function () { R.state = "error"; }).then(function () { if (cb) cb(); });
  }
  function saved(p) { var R = ROWS[p.college]; return (R && R.by[key(p)]) || null; }
  function state(college) { return (ROWS[college] || {}).state || "signin"; }

  // Resolves to { ok, row } or { ok: false, words }.
  function save(p, pick) {
    var was = saved(p), k = key(p);
    var body = { category: pick.category, primary_cip: pick.primary, secondary_cip: pick.category === STV ? pick.secondary : null,
      coci_cip: p.assigned || null, note: pick.note || null };
    var url = REST, method = "POST";
    if (was) { method = "PATCH"; url += "?program_key=eq." + encodeURIComponent(k) + "&confirmed_at=eq." + encodeURIComponent(was.confirmed_at); }
    else { body.program_key = k; body.college = p.college; body.program_title = p.title; }
    // The table asks who confirmed it; its trigger writes the sign-in over whatever is sent.
    body.confirmed_by = (session() || {}).email;
    return fresh().then(function () {
      return fetch(url, { method: method, headers: headers({ "Content-Type": "application/json", Prefer: "return=representation" }), body: JSON.stringify(body) });
    }).then(function (r) {
      if (r.status === 409) return { moved: true };
      if (r.status === 401 || r.status === 403) return { words: "It did not save. Your sign-in has ended or is not on the reviewer list." };
      if (r.status === 404) return { words: "It did not save. Saving is not turned on yet." };
      if (!r.ok) return { words: "It did not save (HTTP " + r.status + "). Nothing changed." };
      return r.json().then(function (rows) { return rows && rows[0] ? { ok: true, row: rows[0] } : { moved: true }; });
    }, function () { return { words: "It did not save. The page could not reach the database." }; }).then(function (a) {
      if (a.ok) { ROWS[p.college].by[k] = a.row; return a; }
      if (!a.moved) return a;
      return fetch(REST + "?select=*&program_key=eq." + encodeURIComponent(k), { headers: headers() }).then(function (r) { return r.ok ? r.json() : []; }).then(function (rows) {
        if (rows[0]) ROWS[p.college].by[k] = rows[0];
        return { words: "Someone else saved this program first. Their choice is shown; choose again if it should change." };
      }, function () { return { words: "Someone else saved this program first. Reload the page to see their choice." }; });
    });
  }

  /* ── the block on a program ── */
  function options(sel, list, value, first) {
    if (first) sel.appendChild(el("option", { value: "" }, [first]));
    list.forEach(function (o) { sel.appendChild(el("option", { value: o[0], selected: o[0] === value }, [o[1]])); });
    sel.value = value || "";
    return sel;
  }
  function day(ts) { var d = new Date(ts); return isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
  function coded(list) { return list.map(function (o) { return [o[0], o[0] + "  " + o[1]]; }); }

  function whyLine(p, pr) {
    if (pr.why === "code") return ["Your CIP ", code(pr.primary), " is " + label(pr.category) + "."];
    if (pr.why === "shared") return ["Your CIP ", code(pr.primary), " belongs to " + pr.among.map(label).join(" and to ") + ". Choose the one that fits."];
    if (pr.why === "offlist") return ["Your CIP ", code(p.chosen), " is a noncredit code that the Chancellor's Office list does not place in a category."];
    if (pr.why === "credit") return ["You hold a credit CIP, ", code(pr.secondary), ". Short-Term Vocational uses one as its second code. An ESL or Basic Skills program belongs in its own category."];
    return ["COCI has no usable CIP for this program, so nothing points to a category."];
  }
  // Said only of a confirmed row.
  function cteLine(row, byCode) {
    if (row.category !== STV) return "";
    var k = (byCode[row.secondary_cip] || {}).cat;
    return k === "CTE" ? "Its second code is CTE, so this program is CTE." : k === "Non-CTE" ? "Its second code is Non-CTE, so this program is Non-CTE."
      : k === "Both" ? "Its second code can be either CTE or Non-CTE." : "";
  }
  function cdcpLine(id) { var k = cat(id); return k ? (k.cdcp ? "Eligible for CDCP." : "Not a CDCP category.") : ""; }

  function complete(p, d) {
    if (!d.category || !d.primary) return false;
    return d.category !== STV || !!d.secondary;
  }
  function startDraft(p) {
    var row = saved(p), pr = propose(p.chosen, p.byCode);
    var d = row ? { category: row.category, primary: row.primary_cip, secondary: row.secondary_cip, note: row.note }
      : { category: pr.category || "", primary: pr.category ? pr.primary : "", secondary: pr.secondary || "", note: "" };
    return d;
  }
  function choose(p, d, id) {
    var list = primaries(id, p.byCode).map(function (o) { return o[0]; });
    d.category = id;
    // Keep the code the program already holds where the new category allows it; a category with one code needs no choice.
    d.primary = list.indexOf(p.chosen) >= 0 ? p.chosen : list.length === 1 ? list[0] : "";
    if (id === STV && !d.secondary && isCredit(p.chosen, p.byCode)) d.secondary = p.chosen;
  }

  function block(p, onSaved) {
    var host = el("div", { cls: "ncc", "data-key": key(p) });
    function draw(focus) {
      while (host.firstChild) host.removeChild(host.firstChild);
      paint(host, p, draw, onSaved);
      if (focus) { var f = host.querySelector('[data-f="' + focus + '"]'); if (f) f.focus(); }
    }
    draw();
    return host;
  }

  function submit(p, d, draw, onSaved) {
    if (d.busy) return;
    d.busy = true; d.msg = "Saving…"; d.bad = false; draw();
    save(p, d).then(function (a) {
      if (a.ok) { DRAFT[key(p)] = { msg: "Saved.", open: false }; }
      else { d.busy = false; d.msg = a.words; d.bad = true; if (saved(p)) DRAFT[key(p)] = { msg: a.words, bad: true, open: false }; }
      draw("toggle");
      if (onSaved) onSaved();
    });
  }

  function paint(host, p, draw, onSaved) {
    var k = key(p), row = saved(p), pr = propose(p.chosen, p.byCode), d = DRAFT[k] || (DRAFT[k] = {}), st = state(p.college);
    var canSave = !!session() && st === "ok";
    var head = el("div", { cls: "ncc-head" }, [el("span", { cls: "ncc-l" }, ["Noncredit category"])]);
    if (row) head.appendChild(el("span", { cls: "ncc-cat" }, [label(row.category)]));
    else if (pr.category) head.appendChild(el("span", { cls: "ncc-cat" }, [label(pr.category)]));
    else head.appendChild(el("span", { cls: "ncc-none" }, [pr.why === "shared" ? pr.among.map(label).join(" or ") : "Not chosen yet"]));
    head.appendChild(el("span", { cls: "ncc-state" }, [row ? "confirmed" : pr.category ? "proposed" : "needs a choice"]));
    host.appendChild(head);

    if (row) {
      host.appendChild(el("p", { cls: "ncc-p" }, ["CIP ", code(row.primary_cip), row.secondary_cip ? " with second code " : "", row.secondary_cip ? code(row.secondary_cip) : "",
        ". " + cdcpLine(row.category) + " ", cteLine(row, p.byCode)]));
      host.appendChild(el("p", { cls: "ncc-p ncc-muted" }, ["Confirmed by " + row.confirmed_by + (day(row.confirmed_at) ? ", " + day(row.confirmed_at) : "") + ". ",
        p.assigned === row.primary_cip ? "COCI already has this code." : p.assigned ? "COCI has " + p.assigned + " until your college enters the change." : "COCI has no code until your college enters it.",
        row.note ? " Note: " + row.note : ""]));
    } else {
      host.appendChild(el("p", { cls: "ncc-p" }, whyLine(p, pr)));
      if (pr.why === "credit" || (pr.category && pr.primary !== p.assigned))
        host.appendChild(el("p", { cls: "ncc-p ncc-muted" }, ["proposed · CIP " + pr.primary + (pr.secondary ? " with second code " + pr.secondary : "") + " · COCI has " + (p.assigned || "no code")]));
    }

    var acts = el("div", { cls: "ncc-acts" });
    if (!d.open && !row && pr.why === "code" && canSave) {
      var one = el("button", { type: "button", cls: "ncc-go", "data-f": "one", disabled: !!d.busy, "aria-label": "Confirm " + label(pr.category) + " for " + p.title }, ["Confirm"]);
      one.onclick = function () { var s = startDraft(p); DRAFT[k] = s; submit(p, s, draw, onSaved); };
      acts.appendChild(one);
    }
    var tog = el("button", { type: "button", cls: "ncc-link", "data-f": "toggle", "aria-expanded": d.open ? "true" : "false",
      "aria-label": (d.open ? "Close the category choice for " : "Choose the category for ") + p.title }, [d.open ? "Close" : row || pr.why === "code" ? "Change" : "Choose"]);
    tog.onclick = function () {
      if (d.open) { DRAFT[k] = {}; draw("toggle"); return; }
      var s = startDraft(p); s.open = true; DRAFT[k] = s; draw("category");
    };
    acts.appendChild(tog);
    host.appendChild(acts);
    if (d.open) host.appendChild(form(p, d, row, canSave, st, draw, onSaved));
    host.appendChild(el("p", { cls: "ncc-msg" + (d.bad ? " ncc-bad" : ""), role: "status" }, [d.msg || ""]));
  }

  function field(name, words, control) {
    var id = "ncc-" + (++SEQ); control.id = id; control.setAttribute("data-f", name);
    return el("div", { cls: "ncc-field" }, [el("label", { "for": id }, [words]), control]);
  }
  function form(p, d, row, canSave, st, draw, onSaved) {
    var f = el("div", { cls: "ncc-form" });
    var cs = options(el("select", {}), CATS.categories.map(function (c) { return [c.id, c.label]; }), d.category, "Choose a category…");
    cs.onchange = function () { choose(p, d, cs.value); d.msg = ""; draw("category"); };
    f.appendChild(field("category", "Category", cs));
    if (d.category) {
      var k = cat(d.category), list = primaries(d.category, p.byCode);
      f.appendChild(el("p", { cls: "ncc-p ncc-muted" }, [cdcpLine(d.category) + (k.population_not_content ? " This category is about who the program serves, so any noncredit code may fit." : "")]));
      if (list.length === 1) f.appendChild(el("p", { cls: "ncc-p" }, ["CIP ", code(list[0][0]), " " + list[0][1]]));
      else {
        var ps = options(el("select", {}), coded(list), d.primary, "Choose a CIP code…");
        ps.onchange = function () { d.primary = ps.value; draw("primary"); };
        f.appendChild(field("primary", "CIP code", ps));
      }
      if (d.category === STV) {
        var sl = secondaries(p);
        if (sl.length) {
          var ss = options(el("select", {}), coded(sl), d.secondary, "Choose the second code…");
          ss.onchange = function () { d.secondary = ss.value; draw("secondary"); };
          f.appendChild(field("secondary", "Second code: the credit CIP for the subject taught", ss));
        } else f.appendChild(el("p", { cls: "ncc-p" }, ["TOP " + (p.top || "(none)") + " offers no credit CIP to use as the second code."]));
      }
      f.appendChild(el("p", { cls: "ncc-p ncc-muted" }, ["If the right code is not listed, write to ", el("a", { href: "mailto:top2cip@cccco.edu" }, ["top2cip@cccco.edu"]), "."]));
      var note = el("input", { type: "text", maxlength: "300", autocomplete: "off" }); note.value = d.note || "";
      note.oninput = function () { d.note = note.value; };
      f.appendChild(field("note", "Note (optional)", note));
    }
    if (canSave) {
      var go = el("button", { type: "button", cls: "ncc-go", "data-f": "go", disabled: d.busy || !complete(p, d) }, [row ? "Save the change" : "Confirm"]);
      go.onclick = function () { submit(p, d, draw, onSaved); };
      f.appendChild(el("div", { cls: "ncc-acts" }, [go]));
    } else f.appendChild(el("p", { cls: "ncc-p" }, [
      st === "off" ? "Saving is not turned on yet." : st === "loading" ? "Checking what is already confirmed…"
        : !session() ? "Sign in at the top of this list to confirm a category." : "The saved categories did not load, so nothing can be saved. Reload the page."]));
    return f;
  }

  /* ── the line above the list ── */
  function intro(college) {
    var box = el("div", { cls: "ncc-intro" }, [el("p", { cls: "ncc-p" }, [
      "Each noncredit program belongs to one of the Chancellor's Office's ten noncredit categories. Confirm the one your college uses. ",
      "It stays with the program until your college submits a substantial change through COCI. Nothing here reaches COCI: your college enters the code there."])]);
    var st = state(college);
    if (st === "error") box.appendChild(el("p", { cls: "ncc-p ncc-bad" }, ["The confirmed categories did not load. Reload the page before you confirm any."]));
    if (!session()) {
      box.appendChild(el("p", { cls: "ncc-p" }, [phrase() ? "The team phrase shows confirmed categories. Sign in to confirm one." : "Sign in to see confirmed categories and to confirm one."]));
      if (window.CPL_REVIEWER_SIGNIN && typeof CPL_REVIEWER_SIGNIN.mountInto === "function") {
        var m = el("div", {}); box.appendChild(m);
        CPL_REVIEWER_SIGNIN.mountInto(m, { title: "Reviewer sign-in", blurb: "A personal one-time link, emailed to an address on the reviewer list.", returnTab: "cip-crosswalk" });
      }
    }
    return box;
  }

  function css() {
    if (document.getElementById("ncc-css")) return;
    var s = document.createElement("style"); s.id = "ncc-css";
    s.textContent = [
      ".ncc{margin-top:10px;padding:10px 12px;border-left:3px solid var(--cipx-border-strong);background:var(--cipx-surface-sub);border-radius:0 8px 8px 0;}",
      ".ncc-head{display:flex;gap:4px 10px;align-items:baseline;flex-wrap:wrap;}",
      ".ncc-l{font-size:.78rem;color:var(--cipx-muted);}",
      ".ncc-cat{font-weight:700;color:var(--cipx-text);}.ncc-none{color:var(--cipx-text-soft);}",
      ".ncc-state{font-size:.78rem;color:var(--cipx-muted);}",
      ".ncc-p{margin:4px 0 0;font-size:.86rem;line-height:1.5;color:var(--cipx-text-soft);max-width:var(--cpl-measure,none);overflow-wrap:anywhere;}",
      ".ncc-muted{color:var(--cipx-muted);}.ncc-bad{color:var(--cipx-text);font-weight:650;}",
      ".ncc-acts{display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-top:6px;}",
      ".ncc-link{font:inherit;font-size:.86rem;min-height:24px;padding:0;border:0;background:none;color:var(--cipx-link);text-decoration:underline;text-underline-offset:3px;cursor:pointer;}",
      ".ncc-go{font:inherit;font-size:.86rem;font-weight:650;min-height:32px;padding:4px 14px;border:1px solid var(--cipx-text);border-radius:6px;background:var(--cipx-text);color:var(--cipx-surface);cursor:pointer;}",
      ".ncc-go:disabled{background:none;color:var(--cipx-muted);border-color:var(--cipx-border-strong);cursor:default;}",
      ".ncc a{color:var(--cipx-link);}",
      ".ncc-form{margin-top:8px;padding-top:8px;border-top:1px solid var(--cipx-border);}",
      ".ncc-field{margin-top:8px;}.ncc-field label{display:block;font-size:.8rem;color:var(--cipx-text-soft);margin-bottom:3px;}",
      ".ncc-field select,.ncc-field input{font:inherit;font-size:.9rem;width:100%;max-width:560px;min-height:34px;box-sizing:border-box;padding:5px 8px;border:1px solid var(--cipx-muted);border-radius:6px;background:var(--cipx-surface);color:var(--cipx-text);}",
      ".ncc-link:focus-visible,.ncc-go:focus-visible,.ncc-field select:focus-visible,.ncc-field input:focus-visible{outline:2px solid var(--cipx-focus);outline-offset:2px;}",
      ".ncc-msg{margin:4px 0 0;font-size:.84rem;color:var(--cipx-text-soft);}.ncc-msg:empty{display:none;}",
      ".ncc-intro{margin:0 0 12px;}"
    ].join("\n");
    document.head.appendChild(s);
  }
  css();

  window.CPL_NC_CIP = {
    ready: ready, isReady: function () { return !!CATS; }, load: load, block: block, intro: intro,
    isConfirmed: function (college, ctrl) { var R = ROWS[college]; return !!(R && R.by[college + "|" + ctrl]); },
    knows: function (college) { return state(college) === "ok"; },
    _propose: propose, _primaries: primaries, _secondaries: secondaries, _setCategories: setCategories,
    _forget: function () { ROWS = {}; DRAFT = {}; }
  };
})();
