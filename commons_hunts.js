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
  var TITLE = "Sources COBI cannot read";
  var KIND = {
    outline_source: "No machine route to its course outlines",
    outline_reread: "Outlines loaded, courses left, no reread to offer",
    outline_verdict: "Held by a recorded verdict",
    outline_read_fault: "Its newest read has pages that did not answer",
    outline_no_gain: "Three rereads in a row found nothing new",
    outline_elumen_guest: "eLumen trial shell, read as Sam's delegate",
    outline_trial_blocked: "Its pages refuse a machine read",
    outline_by_hand: "Outlines to find by hand"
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
  /* The other units the rows free, beside the courses: "and 349 credentials, 31,055 CR rows". */
  function unitsTail(D) {
    var u = (D.totals || {}).frees_by_unit || {}, parts = [];
    Object.keys(u).forEach(function (k) { if (k !== "courses" && k !== "other" && u[k] > 0) parts.push(fmt(u[k]) + " " + k); });
    return parts.length ? ", and " + parts.join(", ") : "";
  }
  function td(label, kids) { return el("td", { "data-label": label }, Array.isArray(kids) ? kids : [kids]); }

  function view(key) {
    if (key !== VIEW_KEY) return null;
    var sec = el("section", { cls: "cdd-view hunt-view", id: "hunt-view", "data-cdc-ext": "hunts", "aria-labelledby": "cdd-h" });
    var D = ST.data;
    if (!D) {
      sec.appendChild(el("p", { cls: "cdd-of", text: "The hunt list could not be read" + (ST.error ? " (" + ST.error + ")" : "") + ". Reload the tab to try again." }));
      return sec;
    }
    var t = today(), rows = D.rows || [];
    var due = rows.filter(function (r) { return !r.recheck_on || r.recheck_on <= t; }).length;
    sec.appendChild(el("p", { cls: "cdd-src", text: plural(rows.length, "source", "sources") + " COBI cannot read; reading them frees "
      + plural((D.totals || {}).frees || 0, "course", "courses") + unitsTail(D) + ". " + plural(due, "row is", "rows are") + " due for a recheck. Built by kb/_collect_hunts.py from committed files and the area bots' seeds; the largest first." }));
    sec.appendChild(el("p", { cls: "cdd-of", text: "To clear a row: paste a URL, name a contact, say it needs a sign-in, or say there is no source, in this job's note on the Jobs list. A row leaves when a read succeeds or you resolve it. Nothing goes to a college from COBI." }));
    var table = el("table", { cls: "cdd-table hunt-table", id: "hunt-table" }, [
      el("caption", { cls: "cdd-sr", text: "Each source COBI cannot read: the college, what it holds, the reason, the date found, the recheck date and what reading it frees" }),
      el("colgroup", null, ["hunt-c-college", "hunt-c-kind", "hunt-c-reason", "hunt-c-date", "hunt-c-date", "hunt-c-frees"].map(function (c) { return el("col", { cls: c }); })),
      el("thead", null, [el("tr", null, ["College", "What is missing", "Reason", "Found", "Recheck", "Frees"].map(function (h) { return el("th", { scope: "col", text: h }); }))]),
      el("tbody", null, rows.map(function (r) {
        var isDue = !r.recheck_on || r.recheck_on <= t;
        return el("tr", { "data-hunt": r.key, "data-kind": r.kind, "data-due": isDue ? "yes" : "no" }, [
          el("th", { scope: "row", "data-label": "College" }, [r.college, el("span", { cls: "cdd-of", text: "Owner: " + (r.owner || "COBI") })]),
          td("What is missing", [KIND[r.kind] || r.kind, el("span", { cls: "cdd-of", text: r.source })]),
          td("Reason", [r.reason, (r.examples || []).length ? el("span", { cls: "cdd-of hunt-ex", text: "For example: " + r.examples.join("; ") }) : null]),
          td("Found", r.found_on || "Not recorded"),
          td("Recheck", el("span", { cls: isDue ? "hunt-due" : "", text: recheckWord(r, t) })),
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
    }).then(function (d) { ST.data = d && Array.isArray(d.rows) ? d : null; ST.error = ST.data ? "" : "an empty file"; return ST.data; },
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
