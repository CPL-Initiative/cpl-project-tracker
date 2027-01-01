// commons_hunts.js — the Collect hunt rows at #collect/hunts (S763; Sam, 2026-12-02, 3:31, 4:37 and 4:38 AM PT).
//
// Sam's words, relayed by COBIx: "We don't want any rules that cause sources to go silent or dormant or on hold and
// then forgotten." Anything COBI cannot reach or read by machine gets a visible hunt row, ranked by how many courses or
// records it would free, with the source, the reason it cannot be read, the date found and a recheck date. A row
// leaves only when a read succeeds or Sam resolves it.
//
// It reads kb/status/collect_hunts.json, which kb/_collect_hunts.py builds from committed files, and WRITES NOTHING. A
// hand-over goes in the Jobs list's note for this job, as for every other Collect job. commons_data.js loads this
// module and calls it through window.CPL_CDC_EXT. Tokens only (the tab's --cmn roles), words for every control.
(function () {
  "use strict";

  var FILE = "kb/status/collect_hunts.json";
  var VIEW_KEY = "hunts";
  var TITLE = "Sources COBI cannot read yet";
  var KIND = {
    outline_source: "No machine route to its course outlines",
    outline_source_found: "A source found, its outlines not loaded yet",
    outline_reread: "Outlines loaded, courses left, no reread to offer",
    outline_verdict: "Held by a recorded verdict",
    outline_read_fault: "Its newest read has pages that did not answer",
    outline_no_gain: "Three rereads in a row found nothing new",
    outline_elumen_guest: "eLumen trial shell, read as the CPL curator's delegate",
    outline_trial_blocked: "Its pages refuse a machine read",
    outline_trial_quiet: "Its trial pages print no SLOs (a reader check)",
    outline_index: "A public outline site, its course index not built yet",
    outline_not_public: "Its outline report is not public",
    outline_source_blocked: "Its outlines are closed to automated reading",
    outline_no_objectives: "Its outlines print no objectives",
    outline_read_remainder: "Its outlines are read, some courses left",
    exhibit_no_signal: "Credentials with no subject signal",
    subject_noncredit_category: "A noncredit code that needs a ruling",
    cr_map_cr_id: "MAP's CR ID, not yet in its report",
    cr_ace_military_guide: "The ACE Military Guide, not readable by machine",
    programs_lookup_held: "Program lookup held at these colleges",
    programs_lookup_off: "Program lookup off at these colleges",
    programs_no_current_catalog: "Programs with no 2025-26 catalog",
    programs_old_edition: "A catalog link to an older edition",
    programs_addenda_unread: "Catalog addenda not read",
    programs_held_for_person: "Program records held for a person",
    programs_ccsf_held: "City College of San Francisco programs held",
    programs_collection_lane: "Colleges held in the collection lane",
    programs_named_holds: "Program holds named in the lane",
    programs_rule_a_recall: "The page check refuses right pages (a reader fix)",
    programs_read_failed: "A catalog read that failed",
    programs_unlanded_branch: "A filed read with no land PR",
    programs_finder_not_found: "Programs the page finder found no page for",
    outline_by_hand: "Outlines to find by hand",
    outline_blocked_site: "Course outlines behind a bot check",
    programs_blocked_site: "Program pages the college's site blocks"
  };
  var ST = { data: null, error: "" };

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] == null) continue;
      if (k === "text") e.textContent = attrs[k];
      else if (k === "cls") e.className = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function fmt(n) { return Number(n || 0).toLocaleString("en-US"); }
  function plural(n, one, many) { return fmt(n) + " " + (n === 1 ? one : many); }
  function today() { return new Date().toISOString().slice(0, 10); }
  function recheckWord(r, t) {
    if (!r.recheck_on) return "Due now (no date recorded)";
    return r.recheck_on <= t ? "Due since " + r.recheck_on : r.recheck_on;
  }
  /* A row that names a job of its own ("job") stands on the Priority List by itself (commons_front.js), so this view leaves it out, and
     its count with it. */
  function sources(d) {
    var own = d.rows.filter(function (r) { return r.job; }), T = d.totals || {}, u = Object.assign({}, T.frees_by_unit);
    own.forEach(function (r) {
      var k = Object.keys(u).filter(function (x) { return String((r.frees || {}).what || "").indexOf(x) === 0; })[0];
      if (k) u[k] -= r.frees.n;
    });
    return own.length ? Object.assign({}, d, { rows: d.rows.filter(function (r) { return !r.job; }), totals: Object.assign({}, T, { frees_by_unit: u }) }) : d;
  }
  /* The other units the rows free, beside the courses: "and 349 credentials, 31,055 CR rows". */
  function unitsTail(D) {
    var u = (D.totals || {}).frees_by_unit || {}, parts = [];
    Object.keys(u).forEach(function (k) { if (k !== "courses" && k !== "other" && u[k] > 0) parts.push(fmt(u[k]) + " " + k); });
    return parts.length ? ", and " + parts.join(", ") : "";
  }
  /* "Sky" is an internal name; a rendered owner says COBI (CLAUDE.md naming; approved for pages, S764). */
  function who(o) { return String(o || "COBI").replace(/\bSky\b/g, "COBI"); }
  /* A kind with no label above reads in plain words from its key, never as the raw key. */
  function kindWord(k) { return KIND[k] || String(k || "").replace(/_/g, " ").replace(/^./, function (c) { return c.toUpperCase(); }); }
  /* A seed folded into this row (kb/_collect_hunts.py `also`): its source, reason, owner and recheck, so none vanishes. */
  function alsoLines(r, t) {
    return (r.also || []).map(function (a) {
      return el("span", { cls: "cdd-of hunt-also", "data-also": a.key || "" }, ["Also: " + (a.source || "") + ". " + (a.reason || "") + " Owner: " + who(a.owner)
        + "; recheck " + (a.recheck_on ? (a.recheck_on <= t ? "due since " + a.recheck_on : a.recheck_on) : "due now (no date recorded)") + "."]);
    });
  }
  /* A count of rows by kind, largest first, in the view's own words (COBIx, 2026-12-02: a due count names its sources). */
  function breakdown(rs) {
    var n = {};
    rs.forEach(function (r) { n[r.kind] = (n[r.kind] || 0) + 1; });
    return Object.keys(n).sort(function (a, b) { return n[b] - n[a] || (a < b ? -1 : 1); }).map(function (k) { return fmt(n[k]) + " " + kindWord(k).toLowerCase(); }).join("; ");
  }
  function td(label, kids) { return el("td", { "data-label": label }, Array.isArray(kids) ? kids : [kids]); }

  function view(key) {
    if (key !== VIEW_KEY) return null;
    var sec = el("section", { cls: "cdd-view hunt-view", id: "hunt-view", "data-cdc-ext": "hunts", "aria-labelledby": "cdd-h" });
    var D = ST.data;
    if (!D) {
      sec.appendChild(el("p", { cls: "cdd-of", text: "The sources could not be read. Reload to try again." }));
      return sec;
    }
    var t = today(), rows = D.rows || [];
    var dueRows = rows.filter(function (r) { return !r.recheck_on || r.recheck_on <= t; }), due = dueRows.length;
    var moved = rows.filter(function (r) { return r.recheck_was; });
    sec.appendChild(el("p", { cls: "cdd-src", text: plural(rows.length, "source", "sources") + " COBI cannot read yet; reading them frees "
      + plural((D.totals || {}).frees || 0, "course", "courses") + unitsTail(D) + ". " + plural(due, "row is", "rows are") + " due for a recheck"
      + (due ? " (" + breakdown(dueRows) + ")" : "") + "."
      + (moved.length ? " " + plural(moved.length, "row's", "rows'") + " recheck passed with no outcome recorded (" + breakdown(moved) + ")." : "") }));
    sec.appendChild(el("p", { cls: "cdd-of", text: "To clear a row, add its URL, a contact, \"needs a sign-in\" or \"no source\" to this job's note." }));
    var table = el("table", { cls: "cdd-table hunt-table", id: "hunt-table" }, [
      el("caption", { cls: "cdd-sr", text: "Each source COBI cannot read yet: the college, what it holds, the reason, the date found, the recheck date and what reading it frees" }),
      el("colgroup", null, ["hunt-c-college", "hunt-c-kind", "hunt-c-reason", "hunt-c-date", "hunt-c-date", "hunt-c-frees"].map(function (c) { return el("col", { cls: c }); })),
      el("thead", null, [el("tr", null, ["College", "Missing item", "Reason", "Found", "Recheck", "Frees"].map(function (h) { return el("th", { scope: "col", text: h }); }))]),
      el("tbody", null, rows.map(function (r) {
        var isDue = !r.recheck_on || r.recheck_on <= t;
        return el("tr", { "data-hunt": r.key, "data-kind": r.kind, "data-due": isDue ? "yes" : "no" }, [
          el("th", { scope: "row", "data-label": "College" }, [r.college, el("span", { cls: "cdd-of", text: "Owner: " + who(r.owner) })]),
          td("Missing item", [kindWord(r.kind), el("span", { cls: "cdd-of", text: r.source }), r.pillar === "Build" ? el("span", { cls: "cdd-of", text: "A build item for COBI" }) : null]),
          td("Reason", [r.reason, (r.examples || []).length ? el("span", { cls: "cdd-of hunt-ex", text: "For example: " + r.examples.join("; ") }) : null,
            r.examples_note ? el("span", { cls: "cdd-of hunt-exnote", text: "Examples: " + r.examples_note }) : null,
            r.note ? el("span", { cls: "cdd-of hunt-note", text: "Note: " + r.note }) : null,
            r.if_recheck_fails ? el("span", { cls: "cdd-of hunt-fails", text: "If the recheck fails: " + r.if_recheck_fails + "." }) : null]
            .concat((r.counts || []).map(function (c) {   /* each count beside its own source (S764) */
              return el("span", { cls: "cdd-of hunt-count", "data-count": c.label || "" }, [(c.label || "Count") + ": " + (c.count == null ? "TBA" : fmt(c.count)) + " (" + (c.source || "source not recorded") + ")."]);
            }), r.counts_note ? [el("span", { cls: "cdd-of hunt-count-note", text: r.counts_note })] : [], alsoLines(r, t))),
          td("Found", r.found_on || "Not recorded"),
          td("Recheck", [el("span", { cls: isDue ? "hunt-due" : "", text: recheckWord(r, t) }),
            r.recheck_was ? el("span", { cls: "cdd-of hunt-was", text: "The recheck of " + r.recheck_was + " passed: " + (r.recheck_cause || "outcome not recorded") + "." }) : null,
            r.recheck_basis ? el("span", { cls: "cdd-of hunt-basis", text: "Default date" }) : null]),
          td("Frees", r.frees.n ? fmt(r.frees.n) + " " + (r.frees.what || "items") : "Not counted" + (r.frees.what ? " (" + r.frees.what + ")" : ""))]);
      }))]);
    sec.appendChild(el("div", { cls: "cdd-wrap", role: "region", "aria-label": TITLE, tabindex: "0" }, [table]));
    return sec;
  }

  function ready(fetcher) {
    var f = fetcher || window.fetch;
    if (ST.data) return Promise.resolve(ST.data);
    if (typeof f !== "function") { ST.error = "no fetch"; return Promise.resolve(null); }
    return Promise.resolve().then(function () { return f(FILE, { cache: "no-store" }); }).then(function (r) {
      if (!r || !r.ok) throw new Error(FILE + " answered " + (r ? r.status : "nothing"));
      return r.json();
    }).then(function (d) { ST.data = d && Array.isArray(d.rows) ? sources(d) : null; ST.error = ST.data ? "" : "an empty file"; return ST.data; },
      function (e) { ST.data = null; ST.error = e && e.message ? e.message : String(e); return null; });
  }

  var CSS = [
    ".hunt-view { display:grid; gap:12px; }",
    ".hunt-table tbody th { font-weight:700; }",
    ".hunt-c-college { width:18%; } .hunt-c-kind { width:22%; } .hunt-c-reason { width:30%; } .hunt-c-date { width:10%; } .hunt-c-frees { width:10%; }",
    ".hunt-due { font-weight:700; }"
  ].join("\n");
  function ensureCss() {
    if (document.getElementById("hunt-css")) return;
    document.head.appendChild(el("style", { id: "hunt-css", text: CSS }));
  }

  var EXT = {
    id: "hunts",
    views: { hunts: TITLE },
    ledes: { hunts: "Every source COBI cannot reach or read by machine, with its reason, the date found and a recheck date, the source that frees the most courses first." },
    ready: function (f) { ensureCss(); return ready(f); },
    view: function (key, M, host) { ensureCss(); return view(key, M, host); }
  };
  window.CPL_CDC_EXT = Array.isArray(window.CPL_CDC_EXT) ? window.CPL_CDC_EXT : [];
  if (!window.CPL_CDC_EXT.some(function (x) { return x && x.id === EXT.id; })) window.CPL_CDC_EXT.push(EXT);
  window.CPL_COLLECT_HUNTS = { FILE: FILE, VIEW: VIEW_KEY, TITLE: TITLE, KIND: KIND, ext: EXT, _state: ST,
    _reset: function () { ST.data = null; ST.error = ""; } };
})();
