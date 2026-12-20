// commons.js — the CPL Commons tab: every common reference on one page, the first view a card per reference.
//
// Sam, 2026-10-18 ~14:28Z: "It all needs to culminate in a 'Commons' dash that brings all the
// efforts together and places them in some order of priority and completion and known issues and
// settled procedures". Open Asks Sheet 95 card 1 (14:43Z): "Yes, and include Common Subjects in
// the mix." 2026-11-02 (S551): "the initial view is not so friendly--big boxes with obtuse item
// descriptions and taking up too much space with decision sheet descriptions that have already been
// closed ... 1 card for each major effort in the Commons with the most important items needing
// attention or recognition getting focus, metrics, and links." The mock he locked
// (https://claude.ai/artifact/TG8LPUBATV8WFfrmvPwKEG, version 10; S552: "Let's go with these designs
// for now ... let's go with CPL Commons for now") is the first view here: the decisions waiting on
// him first, then one card per common reference (its headline pair, Recently, Next, its words to
// open), in Malone's CPL/AI look (Open Asks Sheet 158 card 2, "malone": the one COBI tab in that
// look). The rows of 2026-10-18 (known issues, settled procedures, the Decision Sheet Library, the
// last run, with Sam's order and fold) stay as Details, one word away. Lane: docs/reference/lanes/commons.md.
//
// What it reads:
//   kb/status/commons.json      the machine side of every row, written daily by
//                               kb/_build_commons_status.py from the committed files: the
//                               complete pair and the test behind it, the known issues each
//                               naming its owner, the settled procedures, the machine stamp;
//                               since S552 also `building`, the three references with a count
//                               and no definition of complete yet (credentials, outcomes, skills).
//   kb/status/<project>.json    the session side, where a project keeps a run log (written at
//                               checkpoints, scripts/queue_status.py): the session stamp, the
//                               next step, the calls waiting on Sam. A project without one
//                               reads "no run log".
// A figure the builder could not read is null in the file and reads "Could not be read" here,
// never a zero (the S343 rule). A stamp past its cadence reads stale.
//
// The order and the fold of the Details rows are Sam's and stay in this browser (localStorage); the
// first view's filter lasts the visit (tabs never remember a filter, Sam 2026-10-21). Loaded by the
// tab's boot block after commons_progress.js (both HTMLs, Rule 4), whose date and number helpers
// this reuses. Tokens only, words for every control, no glyphs.
(function () {
  "use strict";

  var ROOT_ID = "commons-root";
  var STATUS_URL = "kb/status/commons.json";
  /* The earlier first view, now at #commons/details, keeps its rows' order and fold under its own keys (moved once from
     cplCommons.order.v1 / cplCommons.fold.v1 by commons_front.js, whose card fold keeps cplCommons.fold.v1, #3533). */
  var ORDER_KEY = "cplCommons.detailsOrder.v1";
  var FOLD_KEY = "cplCommons.detailsFold.v1";
  var FRONT_FOLD_KEY = "cplCommons.fold.v1";
  /* The card collapse (Sam, 2026-12-06, 8:51 AM PT): one key per card, cplCommons.cardFold.v2.<scope>.<key> (scope
     details for this page's first-view cards, detailsRow for the Details rows), "collapsed" or "expanded"; a missing
     key reads collapsed. commons_front.js keeps the front page's under the same prefix. */
  var CARD_FOLD = "cplCommons.cardFold.v2.";
  var DECIDER = "a ruling";   /* neutral on every page: no person is named (the same words for every viewer) */
  var SESSION_STALE_HOURS = 7 * 24;   /* the run log is written at checkpoints; a week without one reads stale */
  var MACHINE_SLACK = 1.5;            /* a machine stamp older than 1.5 cadences reads stale */
  var TITLE = "CPL Commons";

  /* The cards' words (the locked mock): one per common reference, keyed by the status file's row key. The figures,
     the calls, Recently and Next come from the files; only the name, the one-line what and the opening words live here. */
  var CARDS = {
    requirements: { name: "Common Programs", what: "What each college program requires, read from its catalog.",
      links: [{ href: "#program-requirements/list", text: "CPL Pathways" }] },
    subjects: { name: "Common Subjects", what: "One shared subject code for each discipline, the key every common course sits under." },
    exhibit: { name: "Common Exhibits", what: "Every credential colleges grant credit for, under one name and issuer." },
    cr: { name: "Common Credit Recommendations", what: "One wording for each credit recommendation, so the same credit reads the same everywhere." },
    course: { name: "Common Courses", what: "Local courses grouped into shared common courses, worked on the Courses List or in SkyView." },
    credentials: { name: "Common Credentials", what: "Certifications and badges as their issuers publish them, with the skills each names, linked to exhibits." },
    outcomes: { name: "Common Outcomes", what: "Each course’s learning outcomes and objectives, read from its course outline of record (COR)." },
    skills: { name: "Common Skills", status: "Starting",
      what: "Skills and competencies tied to certifications and courses, validated by faculty as they articulate, and shown on each Career Passport." }
  };
  var ORDER = ["requirements", "subjects", "exhibit", "cr", "course", "credentials", "outcomes", "skills"];

  /* The one queue (Sam, 2026-11-04, S573: the routines carry the volume and "queue human decisions only when
     needed"). The status file's queue groups every known issue a person must see by its reason; everything else
     the routines carry. The words for each reason live here; the builder carries only the key. */
  var REASONS = {
    no_procedure: { title: "No procedure covers it yet", who: "A person decides it, then teaches the rule so the daily check handles the next one." },
    unsure: { title: "A procedure is unsure", who: "A person confirms it or fixes it; a note settles a difference for good." },
    reaches: { title: "It moves items another reference relies on", who: "The lead decides, and the move happens in one planned window." },
    keep_call: { title: "It is a keep, retire or rename call on a canonical title", who: "A curator decides, or the lead where a ruling stands. A local title never changes: the call is on the canonical title, or on a local title's link to it." },
    unsorted: { title: "Not yet sorted", who: "An issue that names no reason. Give it one in the Commons builder." },
    stalled: { title: "A routine has stalled", who: "The team looks at why, then restarts the routine or gives its backlog a procedure." }
  };
  /* A stalled routine (the path mock's build, S624): the builder names a routine whose stamp is past its cadence
     (stopped) and a routine's backlog that counts as many items as it did a week before (not_shrinking). The box
     draws only when the file carries one, so a quiet week adds nothing to the page. */
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function dayWords(v) {   /* the history's day key, YYYY-MM-DD, in the stamp's own short form */
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || "");
    return m && MONTHS[+m[2] - 1] ? MONTHS[+m[2] - 1] + " " + (+m[3]) : (v || "the earlier reading");
  }
  function stalledItem(i) {
    var name = (CARDS[i.ref] && CARDS[i.ref].name) || i.title || i.ref;
    var head = el("span", { cls: "cmn-queue-ref", text: name + ": " });
    if (i.kind === "stopped") {
      return el("li", { "data-stalled": "stopped" }, [head, openLink(i.open, i.what || "its routine"),
        " last ran " + (stampOf(i.since) || "at a time the file does not give") + "; it runs " + cadenceWords(i.every_hours) + "."]);
    }
    var moved = typeof i.was === "number" && i.n > i.was ? "up from " + fmt(i.was) + " on " : "the same count as on ";
    return el("li", { "data-stalled": "not_shrinking" }, [head, count(i.n, i.open), " " + (i.words || "") + ", " + moved + dayWords(i.since) + "."]);
  }

  function P() { return window.CPL_COMMONS_PROGRESS || null; }

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] == null) continue;
      if (k === "text") e.textContent = attrs[k];
      else if (k === "cls") e.className = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) {
      if (c != null) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return e;
  }
  function fmt(n) { return n == null || n === "" ? "" : (Math.round(Number(n) * 10) / 10).toLocaleString("en-US"); }
  function toDate(v) {
    var p = P();
    if (p && p.toDate) return p.toDate(v);
    if (!v) return null;
    var d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  }
  function stampOf(v) {
    var p = P(), d = toDate(v);
    if (!d) return "";
    if (p && p.stampOf) return p.stampOf(v);
    return d.toISOString().slice(0, 16).replace("T", " ") + "Z";
  }
  function store(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return Array.isArray(v) ? v : fallback; } catch (e) { return fallback; }
  }
  function keep(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  function rawGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function rawPut(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function foldKey(scope, key) { return CARD_FOLD + scope + "." + key; }
  function isCollapsed(scope, key) { return rawGet(foldKey(scope, key)) !== "expanded"; }
  function keepFold(scope, key, collapsed) { rawPut(foldKey(scope, key), collapsed ? "collapsed" : "expanded"); }
  /* cplCommons.detailsFold.v1, once: a non-empty array of row keys is a person's choice (those collapsed, the rest
     expanded); [] or anything else reads as no choice, so every row opens collapsed. Then the old key goes. */
  function migrateRows(keys) {
    if (rawGet(FOLD_KEY) == null) return;
    var kept = store(FOLD_KEY, []).filter(function (k) { return keys.indexOf(k) >= 0; });
    if (kept.length) keys.forEach(function (k) { if (rawGet(foldKey("detailsRow", k)) == null) keepFold("detailsRow", k, kept.indexOf(k) >= 0); });
    rawPut(FOLD_KEY, null);
  }

  /* ── ages and states ── */
  function hoursSince(at, now) {
    var d = toDate(at);
    return d ? (now.getTime() - d.getTime()) / 36e5 : null;
  }
  function cadenceWords(h) {
    if (h == null) return "on dispatch";
    if (h === 24) return "daily";
    if (h === 168) return "weekly";
    return "every " + fmt(h) + " hours";
  }
  /* The machine stamp against its declared cadence: current, stale, or not read. */
  function machineState(m, now) {
    if (!m || !m.at) return { key: "unread", word: "Could not be read" };
    var age = hoursSince(m.at, now);
    if (age == null) return { key: "unread", word: "Could not be read" };
    if (m.every_hours == null) return { key: "neutral", word: "on dispatch" };
    return age <= m.every_hours * MACHINE_SLACK ? { key: "ok", word: "current" } : { key: "stale", word: "stale" };
  }
  /* The session stamp: a run log read against a weekly check, or the lack of one. */
  function sessionState(Q, err, now) {
    if (err) return { key: "unread", word: "Could not be read" };
    if (!Q) return { key: "neutral", word: "no run log" };
    var age = hoursSince(Q.written_at, now);
    if (age == null) return { key: "unread", word: "Could not be read" };
    return age <= SESSION_STALE_HOURS ? { key: "ok", word: "current" } : { key: "stale", word: "stale" };
  }
  function stateChip(s) { return el("span", { cls: "cmn-state cmn-state-" + s.key, text: s.word }); }

  /* ── the row ── */
  function openLink(href, text, cls) {
    if (!href) return el("span", { cls: cls, text: text });
    var a = el("a", { href: href, cls: cls, text: text });
    if (/^https:\/\//.test(href)) { a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener"); }
    return a;
  }
  function count(n, href, cls) {
    return n == null ? el("span", { cls: "cmn-unread", text: "Could not be read" }) : openLink(href, fmt(n), cls);
  }
  function pairBlock(row) {
    var pairs = Array.isArray(row.pair) ? row.pair : [];
    var kids = pairs.map(function (p) {
      var line = el("p", { cls: "cmn-n" }, [count(p.n, p.open, "cmn-big")]);
      if (p.of != null) { line.appendChild(el("small", { text: " of " })); line.appendChild(document.createTextNode(fmt(p.of) + " ")); }
      else line.appendChild(document.createTextNode(" "));
      if (p.words) line.appendChild(el("small", { text: p.words }));
      if (p.n == null && row.error) line.appendChild(el("small", { cls: "cmn-why", text: " " + row.error }));
      return line;
    });
    var first = pairs[0];
    if (first && typeof first.n === "number" && typeof first.of === "number" && first.of > 0) {
      var pct = Math.max(0, Math.min(100, first.n / first.of * 100));
      var meter = el("div", { cls: "cmn-meter", role: "img", "aria-label": fmt(first.n) + " of " + fmt(first.of) + (first.words ? " " + first.words : "") });
      var bar = el("i"); bar.style.width = (Math.round(pct * 10) / 10) + "%"; meter.appendChild(bar);
      kids.push(meter);
    }
    if (Array.isArray(row.tests) && row.tests.length) {
      kids.push(el("p", { cls: "cmn-tests" }, row.tests.map(function (t) { return el("span", { cls: "cmn-test", text: t }); })));
    }
    return el("div", { cls: "cmn-pair" }, kids);
  }
  function cell(title, kids) { return el("div", { cls: "cmn-cell" }, [el("h4", { text: title })].concat(kids)); }
  function issuesCell(row) {
    var items = Array.isArray(row.issues) ? row.issues : [];
    if (!items.length) return cell("Known issues", [el("p", { cls: "cmn-quiet", text: row.error ? "Could not be read" : "None known" })]);
    return cell("Known issues", [el("ul", null, items.map(function (i) {
      var li = el("li", null, [count(i.n, i.open, "cmn-count"), " " + (i.words || "")]);
      if (i.owner) li.appendChild(el("span", { cls: "cmn-owner", text: " · " + i.owner }));
      /* Sam, 2026-12-02: a waiting row shows its recheck date beside its owner (kb/_build_commons_status.py). */
      if (i.recheck_on) li.appendChild(el("span", { cls: "cmn-owner cmn-recheck", text: " · recheck " + i.recheck_on }));
      return li;
    }))]);
  }
  function proceduresCell(row) {
    var items = Array.isArray(row.procedures) ? row.procedures : [];
    if (!items.length) return cell("Settled procedures", [el("p", { cls: "cmn-quiet", text: row.error ? "Could not be read" : "None yet" })]);
    return cell("Settled procedures", [el("ul", null, items.map(function (i) {
      return "n" in i ? el("li", null, [count(i.n, i.open, "cmn-count"), " " + (i.words || "")]) : el("li", { text: i.words || "" });
    }))]);
  }
  function answered(c) { return !!(c.answer && c.answer.words); }
  function openCalls(Q) { return (Q && Array.isArray(Q.calls) ? Q.calls : []).filter(function (c) { return !answered(c); }); }
  /* The calls in the project's run log, as its last checkpoint left them. */
  /* How many calls wait on Sam, in bold; a 0 in green (Sam, 2026-11-01: "bold the label that notes how many I have
     waiting on me and if it's 0, make the 0 green"). */
  function waitingCount(n) {
    if (n) return el("p", { cls: "cmn-waiting" }, [stateChip({ key: "open", word: n + " open" })]);
    return el("p", { cls: "cmn-waiting" }, [el("span", { cls: "cmn-state cmn-state-ok" }, [el("span", { cls: "cmn-zero", text: "0" }), " open"])]);
  }
  function sheetLink(c, node) {
    if (c.link && /^https:\/\//.test(c.link)) { node.appendChild(document.createTextNode(" ")); node.appendChild(openLink(c.link, c.link_text || "Open the decision sheet")); }
    else if (c.view && c.view.href && c.view.text) { node.appendChild(document.createTextNode(" ")); node.appendChild(openLink(c.view.href, c.view.text)); }
    return node;
  }
  function callsCell(Q, err) {
    var kids;
    if (err) kids = [el("p", null, [stateChip({ key: "unread", word: "Could not be read" }), el("span", { cls: "cmn-why", text: " " + err })])];
    else if (!Q) kids = [el("p", null, [stateChip({ key: "neutral", word: "no run log" })])];
    else {
      var calls = Array.isArray(Q.calls) ? Q.calls : [];
      var open = openCalls(Q), done = calls.filter(answered);
      kids = [waitingCount(open.length)];
      if (open.length) kids.push(el("ul", null, open.map(function (c) { return sheetLink(c, el("li", { text: c.title || "" })); })));
      /* Answered on its sheet: the call stays listed under Completed Decision Sheets (Sam, 2026-11-01), one line each,
         cut with an ellipsis; pressing the line opens his words and the sheet's link. */
      if (done.length) {
        kids.push(el("h5", { cls: "cmn-done-h", text: "Completed Decision Sheets" }));
        kids.push(el("ul", { cls: "cmn-done" }, done.map(function (c) {
          var why = "Answered" + (c.answer.at ? ", " + c.answer.at : "") + ": " + c.answer.words;
          return el("li", null, [el("details", null, [
            el("summary", { title: (c.title || "") + ". " + why }, [el("span", { cls: "cmn-done-line", text: (c.title || "") + " · " + why })]),
            sheetLink(c, el("p", { cls: "cmn-done-body" }))])]);
        })));
      }
    }
    // Sam, 2026-11-01: "Change the Decisions Waiting on Sam label to Decision Sheet Library and bold the label that notes
    // how many I have waiting on me." The cell lists the calls each decision sheet carried, answered or open.
    return cell("Decision Sheet Library", kids);
  }
  /* ── the decisions: one list, read by the front page's Needs you and by the decision record (#3566) ──
     Every call the run logs hold, open or decided, across the references, after the done marks are applied (load()).
     A call is decided when it carries an answer; a decided call is never shown as open. FIRST names the asks that lead
     Decisions waiting (the conductor's call on #3566, design decision 1: the college wording rule, the one open call that
     can put a date back on the curation clock). The rest keep the references' order, then the run log's. */
  var FIRST = ["cr-college-wording-rule"];
  /* A call's address, only when it is a COBI address or https (the check program_requirements.js makes): a status file
     that carried javascript: or any other scheme renders as words, never a live link (COBIx's review of #3570, item 1). */
  function safeHref(h) { return typeof h === "string" && (/^#[A-Za-z0-9_.~\/-]+$/.test(h) || /^https:\/\//.test(h)) ? h : null; }
  function callHref(c) {
    return (c && c.view && safeHref(c.view.href)) || (c && safeHref(c.link) && /^https:\/\//.test(c.link) ? c.link : null);
  }
  /* marksRead: whether the done marks (queue_todo_done) were read. They are read behind a reviewer sign-in only, so a
     call closed by Mark done still reads as waiting for anyone else, and the page says so (COBIx's review of #3570). */
  function decisions(data, S, marksRead) {
    var rows = (data && Array.isArray(data.rows) ? data.rows : []).concat(data && Array.isArray(data.building) ? data.building : []);
    var open = [], decided = [];
    rows.forEach(function (r) {
      var spec = CARDS[r.key] || { name: r.title || r.key }, Q = S && S[r.key] ? S[r.key].Q : null;
      (Q && Array.isArray(Q.calls) ? Q.calls : []).forEach(function (c, i) {
        if (!c || !c.title) return;
        var item = { key: r.key, name: spec.name, call: c, title: c.title, href: callHref(c), rank: ORDER.indexOf(r.key) * 1000 + i };
        if (answered(c)) decided.push(item); else open.push(item);
      });
    });
    function first(x) { var k = FIRST.indexOf(x.call.todo_id); return k < 0 ? FIRST.length : k; }
    open.sort(function (a, b) { return first(a) - first(b) || a.rank - b.rank; });
    decided.sort(function (a, b) { var x = String(b.call.answer.at || ""), y = String(a.call.answer.at || ""); return x < y ? -1 : x > y ? 1 : a.rank - b.rank; });
    return { open: open, decided: decided, marksRead: !!marksRead,
      marksUnread: !marksRead && open.some(function (x) { return !!x.call.todo_id; }) };
  }
  /* The line under Decisions waiting when the marks were not read, with the reviewer sign-in the tabs already use. */
  function marksNote(D, cls) {
    if (!D || !D.marksUnread) return null;
    var box = el("div", { cls: cls || "cmn-marks", "data-marks": "unread" }, [
      el("p", { cls: "cmn-quiet", text: "Signing in as a reviewer also hides the items already marked done." })]);
    var host = el("div", { cls: "cmn-marks-signin" });
    box.appendChild(host);
    if (window.CPL_REVIEWER_SIGNIN && typeof CPL_REVIEWER_SIGNIN.mountInto === "function")
      CPL_REVIEWER_SIGNIN.mountInto(host, { title: "Reviewer sign-in", blurb: "A personal one-time link, emailed to an address on the reviewer list.", returnTab: "commons" });
    return box;
  }
  function longDay(v) {
    if (!/^\d{4}-\d{2}-\d{2}/.test(String(v || ""))) return String(v || "");
    return new Date(String(v).slice(0, 10) + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  }
  /* The decision record at #commons/details/decisions: the decisions waiting, then every decision made, newest first,
     each once, with Change it beside it. A decided call shows here and nowhere as open. */
  function renderDecisions(root, data, S) {
    root.removeAttribute("style");
    root.textContent = "";
    var D = decisions(data, S, S && S.__marksRead);
    var wrap = el("div", { cls: "cmn-wrap cmn-rec" });
    wrap.appendChild(el("header", { cls: "cmn-top" }, [
      el("div", { cls: "cmn-top-row" }, [el("h2", { cls: "cmn-title", id: "cmn-rec-h", tabindex: "-1", text: "Decision record" })]),
      el("div", { cls: "cmn-rule", "aria-hidden": "true" }),
      el("p", { cls: "cmn-lede", text: "Every decision the Commons has asked of you: the ones waiting first, then the ones made, newest first. A decision stands until you change it." })
    ]));
    var waitList = D.open.length ? el("ul", { cls: "cmn-rec-list", id: "cmn-rec-open" }, D.open.map(function (x) {
      var c = x.call;
      return el("li", { "data-todo": c.todo_id || null }, [
        el("p", { cls: "cmn-rec-t" }, [x.name + ": ", openLink(x.href, c.title, null)]),
        c.text ? el("p", { cls: "cmn-rec-why", text: c.text }) : null,
        c.if_no_reply ? el("p", { cls: "cmn-rec-why", text: "Until you answer: " + c.if_no_reply }) : null
      ].filter(Boolean));
    })) : el("p", { cls: "cmn-quiet", id: "cmn-rec-open", text: "None waiting." });
    wrap.appendChild(el("section", { cls: "cmn-rec-sec", "aria-labelledby": "cmn-rec-open-h" }, [el("h3", { id: "cmn-rec-open-h", text: "Decisions waiting" }), waitList, marksNote(D)].filter(Boolean)));
    var doneList = D.decided.length ? el("ul", { cls: "cmn-rec-list", id: "cmn-rec-done" }, D.decided.map(function (x) {
      var c = x.call, a = c.answer;
      var change = x.href ? openLink(x.href, "Change it", "cmn-rec-change") : null;
      if (change) change.setAttribute("aria-label", "Change it: " + c.title);
      return el("li", { "data-todo": c.todo_id || null }, [
        el("p", { cls: "cmn-rec-t" }, [x.name + ": " + c.title]),
        el("p", { cls: "cmn-rec-why", text: "Decided" + (a.by ? " by " + a.by : "") + (a.at ? " on " + longDay(a.at) : "") + ": " + a.words }),
        change ? el("p", { cls: "cmn-rec-acts" }, [change]) : null
      ].filter(Boolean));
    })) : el("p", { cls: "cmn-quiet", id: "cmn-rec-done", text: "No decision is on file yet." });
    wrap.appendChild(el("section", { cls: "cmn-rec-sec", "aria-labelledby": "cmn-rec-done-h" }, [el("h3", { id: "cmn-rec-done-h", text: "Decided" }), doneList]));
    wrap.appendChild(el("p", { cls: "cmn-sub" }, [openLink("#commons/details", "Every reference's details", null)]));
    root.appendChild(el("div", { cls: "cmn-page" }, [wrap]));
    return D;
  }
  function runCell(row, Q, err, now) {
    var m = row.machine || {}, ms = machineState(m, now);
    var machine = el("p", { cls: "cmn-stamp" }, [
      el("span", null, ["Machine: ", m.what ? m.what + (m.at ? ", " + stampOf(m.at) : "") : (row.error ? row.error : "no stamp")]),
      el("span", { cls: "cmn-age" }, [cadenceWords(m.every_hours) + " · ", stateChip(ms)])
    ]);
    var ss = sessionState(Q, err, now), session;
    if (Q) {
      var who = (Q.session ? "S" + Q.session + " " : "") + (Q.moniker || "a session");
      session = el("p", { cls: "cmn-stamp" }, [
        el("span", null, ["Session: " + who + " wrote the run log, " + stampOf(Q.written_at)]),
        el("span", { cls: "cmn-age" }, ["each checkpoint · ", stateChip(ss)])
      ]);
    } else {
      session = el("p", { cls: "cmn-stamp" }, [el("span", null, ["Session: ", stateChip(ss)])]);
    }
    var kids = [machine, session];
    if (Q && Q.next_step && Q.next_step.title) kids.push(el("p", { cls: "cmn-next" }, [el("span", { cls: "cmn-owner", text: "Next: " }), Q.next_step.title]));
    return cell("Last run", kids);
  }
  function rowItem(row, S, now) {
    var key = row.key, Q = S && S[key] ? S[key].Q : null, err = S && S[key] ? S[key].error : null;
    var title = row.title || key;
    var acts = (Array.isArray(row.links) ? row.links : []).map(function (l) { return openLink(l.href, l.text); });
    acts.push(el("button", { cls: "cmn-word cmn-up", type: "button", "aria-label": "Move " + title + " up", text: "Move up" }));
    acts.push(el("button", { cls: "cmn-word cmn-down", type: "button", "aria-label": "Move " + title + " down", text: "Move down" }));
    acts.push(el("button", { cls: "cmn-word cmn-fold", type: "button", "aria-expanded": "true", "aria-controls": "cmn-detail-" + key,
      "aria-label": "Collapse " + title, text: "Collapse" }));
    var head = el("header", { cls: "cmn-head" }, [
      el("span", { cls: "cmn-pos", "aria-hidden": "true", text: "" }),
      el("h3", { text: title, tabindex: "-1" }),
      el("span", { cls: "cmn-acts" }, acts)
    ]);
    var detail = el("div", { cls: "cmn-detail", id: "cmn-detail-" + key }, [
      el("div", { cls: "cmn-cells" }, [issuesCell(row), proceduresCell(row), callsCell(Q, err), runCell(row, Q, err, now)])
    ]);
    var li = el("li", { cls: "cmn-ref", "data-key": key }, [head, pairBlock(row), detail]);
    return li;
  }

  /* ── the list: order and fold ── */
  function keys(list) { return Array.prototype.map.call(list.children, function (li) { return li.getAttribute("data-key"); }); }
  function renumber(list) {
    var items = list.children;
    Array.prototype.forEach.call(items, function (li, i) {
      li.querySelector(".cmn-pos").textContent = String(i + 1);
      li.querySelector(".cmn-up").disabled = i === 0;
      li.querySelector(".cmn-down").disabled = i === items.length - 1;
    });
  }
  function applyOrder(list, order, start) {
    var by = {};
    Array.prototype.forEach.call(list.children, function (li) { by[li.getAttribute("data-key")] = li; });
    order.filter(function (k) { return by[k]; }).forEach(function (k) { list.appendChild(by[k]); });
    start.forEach(function (k) { if (order.indexOf(k) < 0 && by[k]) list.appendChild(by[k]); });
    renumber(list);
  }
  function setFold(li, collapsed) {
    li.querySelector(".cmn-detail").hidden = collapsed;
    li.classList.toggle("cmn-collapsed", collapsed);
    var b = li.querySelector(".cmn-fold"), title = li.querySelector("h3").textContent;
    b.setAttribute("aria-expanded", collapsed ? "false" : "true");
    b.setAttribute("aria-label", (collapsed ? "Expand " : "Collapse ") + title);
    b.textContent = collapsed ? "Expand" : "Collapse";
  }
  function folded(list) {
    return Array.prototype.filter.call(list.children, function (li) { return li.classList.contains("cmn-collapsed"); })
      .map(function (li) { return li.getAttribute("data-key"); });
  }

  /* The Details: the rows of 2026-10-18, with Sam's order and fold, under the cards. The page's one Expand all /
     Collapse all (in the title row) reaches these rows too; the bar keeps only the order's reset. */
  function renderRows(host, data, S, now, onFold) {
    var rows = data && Array.isArray(data.rows) ? data.rows : [];
    var start = rows.map(function (r) { return r.key; });
    var reset = el("button", { cls: "cmn-word", type: "button", id: "cmn-reset", text: "Back to the starting order" });
    var bar = el("div", { cls: "cmn-bar", role: "group", "aria-label": "The controls for the list" }, [
      el("span", { cls: "cmn-note", text: data && data.written_at ? "Figures read " + stampOf(data.written_at) : "" }), reset
    ]);
    var list = el("ol", { cls: "cmn-list", id: "cmn-refs", "aria-label": "The common references, in curation order" },
      rows.map(function (r) { return rowItem(r, S, now); }));
    host.appendChild(bar);
    host.appendChild(list);

    applyOrder(list, store(ORDER_KEY, start), start);
    migrateRows(start);
    Array.prototype.forEach.call(list.children, function (li) { setFold(li, isCollapsed("detailsRow", li.getAttribute("data-key"))); });

    list.addEventListener("click", function (e) {
      var b = e.target.closest("button.cmn-word");
      if (!b) return;
      var li = b.closest(".cmn-ref");
      if (b.classList.contains("cmn-fold")) {
        setFold(li, !li.classList.contains("cmn-collapsed"));
        keepFold("detailsRow", li.getAttribute("data-key"), li.classList.contains("cmn-collapsed"));
        if (onFold) onFold();
        b.focus();
        return;
      }
      if (b.classList.contains("cmn-up") && li.previousElementSibling) list.insertBefore(li, li.previousElementSibling);
      else if (b.classList.contains("cmn-down") && li.nextElementSibling) list.insertBefore(li.nextElementSibling, li);
      renumber(list);
      keep(ORDER_KEY, keys(list));
      b.focus();
    });
    reset.addEventListener("click", function () { applyOrder(list, start, start); keep(ORDER_KEY, start); });
    return list;
  }

  /* ── the first view: a card per common reference ── */
  function firstSentence(t) {
    t = String(t || "").trim();
    var m = t.match(/^[^.]*\.(?=\s|$)/);
    return m ? m[0] : t;
  }
  function capFirst(t) { t = String(t || ""); return t.charAt(0).toUpperCase() + t.slice(1); }
  /* One card's facts, from the row (the machine side), its run log (the session side) and the words above. */
  function cardModel(row, S, building) {
    var spec = CARDS[row.key] || { name: row.title || row.key, what: "" };
    var Q = S && S[row.key] ? S[row.key].Q : null, err = S && S[row.key] ? S[row.key].error : null;
    var pair = (Array.isArray(row.pair) ? row.pair : [])[0] || {};
    var open = openCalls(Q);
    var unread = pair.n == null;
    var kind = open.length ? "needs" : (building ? "build" : "progress");
    var pct = typeof pair.n === "number" && typeof pair.of === "number" && pair.of > 0 ? Math.max(0, Math.min(100, pair.n / pair.of * 100)) : null;
    /* Complete (Sam's Commons rulings, 2026-11-08, #2921 item 3): every item of the headline pair is done and nothing
       waits on him. A reference's repair jobs stay in its issues; the word names the milestone, not the lane. */
    var complete = !unread && !open.length && !building && pct === 100;
    var status = unread ? "Could not be read" : open.length ? "Needs you" : building ? (spec.status || "Building") : complete ? "Complete" : "In progress";
    var recent = "";
    if (Q && Array.isArray(Q.changes) && Q.changes[0] && Q.changes[0].text) recent = firstSentence(Q.changes[0].text);
    else if (row.machine && row.machine.what && row.machine.at) recent = capFirst(row.machine.what) + ", " + stampOf(row.machine.at);
    var next = Q && Q.next_step && Q.next_step.title ? Q.next_step.title : "";
    var links = Array.isArray(spec.links) && spec.links.length ? spec.links : (Array.isArray(row.links) ? row.links : []);
    var home = links[0] ? links[0].href : row.tab;
    return { key: row.key, name: spec.name, what: spec.what, row: row, Q: Q, err: err, pair: pair, open: open, unread: unread,
      kind: kind, status: status, complete: complete, pct: pct, recent: recent, next: next, links: links, home: home };
  }
  /* Your decisions first, then by how far along, then the ones being built, in the mock's order inside a tie. */
  function sortCards(cards) {
    var rank = function (c) { return c.kind === "needs" ? 0 : c.kind === "progress" ? 1 : 2; };
    return cards.slice().sort(function (a, b) {
      if (rank(a) !== rank(b)) return rank(a) - rank(b);
      if (a.kind === "needs" && a.open.length !== b.open.length) return b.open.length - a.open.length;
      if (a.kind !== "build" && (a.pct != null || b.pct != null)) {
        if (a.pct == null) return 1;
        if (b.pct == null) return -1;
        if (a.pct !== b.pct) return b.pct - a.pct;
      }
      return ORDER.indexOf(a.key) - ORDER.indexOf(b.key);
    });
  }
  function callNode(c) {
    var href = c.link && /^https:\/\//.test(c.link) ? c.link : (c.view && c.view.href ? c.view.href : null);
    return openLink(href, c.title || "", null);
  }
  /* A first-view card's collapse (Sam, 2026-12-06): collapsed, the card is its title, its key count and Expand. */
  function setCardFold(art, collapsed) {
    art.classList.toggle("cmn-card-collapsed", collapsed);
    var b = art.querySelector(".cmn-cardfold");
    b.textContent = collapsed ? "Expand" : "Collapse";
    b.setAttribute("aria-expanded", collapsed ? "false" : "true");
    b.setAttribute("aria-label", (collapsed ? "Expand " : "Collapse ") + (art.getAttribute("data-name") || ""));
  }
  function cardNode(c, onRecord, onFold) {
    var fold = el("button", { cls: "cmn-word cmn-cardfold", type: "button", "aria-expanded": "false", "aria-controls": "cmn-card-" + c.key, text: "Expand" });
    var head = el("div", { cls: "cmn-card-head" }, [
      el("h3", { cls: "cmn-card-name" }, [openLink(c.home, c.name, null)]),
      el("span", { cls: "cmn-pill" + (c.kind === "needs" ? " cmn-pill-needs" : c.complete ? " cmn-pill-done" : ""), text: c.status }),
      fold
    ]);
    var n = el("p", { cls: "cmn-card-n" });
    if (c.unread) {
      n.appendChild(el("span", { cls: "cmn-unread", text: "Could not be read" }));
      if (c.row.error) n.appendChild(el("span", { cls: "cmn-why", text: " " + c.row.error }));
    } else {
      n.appendChild(el("span", { cls: "cmn-card-big", text: fmt(c.pair.n) }));
      var words = (c.pair.of != null ? " of " + fmt(c.pair.of) : "") + (c.pair.words ? " " + c.pair.words : "");
      n.appendChild(document.createTextNode(words));
    }
    var figure = el("div", { cls: "cmn-card-figure" }, [n]);
    if (c.pct != null) {
      var meter = el("div", { cls: "cmn-meter cmn-card-meter", role: "img", "aria-label": Math.round(c.pct) + " percent" });
      var bar = el("i"); bar.style.width = (Math.round(c.pct * 10) / 10) + "%"; meter.appendChild(bar);
      figure.appendChild(meter);
    }
    /* A card draws its first pair only. A person's confirm is a score input on the back end, never a count on the
       front (Sam, 2026-11-30, 6:45 AM PT ruling; S758), so a second pair a status file still carries is not drawn. */
    var lines = el("div", { cls: "cmn-card-lines" });
    if (c.open.length) {
      var ask = el("p", { cls: "cmn-card-ask" }, [el("span", { cls: "cmn-card-label cmn-card-label-ask", text: "Your decision " }), callNode(c.open[0])]);
      if (c.open.length > 1) ask.appendChild(document.createTextNode(" and " + (c.open.length - 1) + " more"));
      lines.appendChild(ask);
    }
    if (c.recent) lines.appendChild(el("p", null, [el("span", { cls: "cmn-card-label", text: "Recently " }), c.recent]));
    if (c.next) lines.appendChild(el("p", null, [el("span", { cls: "cmn-card-label", text: "Next " }), c.next]));
    var acts = c.links.map(function (l) { return openLink(l.href, l.text, null); });
    var record = el("button", { cls: "cmn-word cmn-record", type: "button", "data-key": c.key, "aria-label": "Decision record for " + c.name, text: "Decision record" });
    record.addEventListener("click", function () { onRecord(c.key); });
    acts.push(record);
    var art = el("article", { cls: "cmn-card cmn-card-" + c.kind, "data-card": c.key, "data-kind": c.kind, "data-name": c.name, id: "cmn-card-" + c.key }, [
      head, el("p", { cls: "cmn-card-what", text: c.what }), figure, lines, el("div", { cls: "cmn-card-links" }, acts)
    ]);
    setCardFold(art, isCollapsed("details", c.key));
    fold.addEventListener("click", function () {
      setCardFold(art, !art.classList.contains("cmn-card-collapsed"));
      keepFold("details", c.key, art.classList.contains("cmn-card-collapsed"));
      if (onFold) onFold();
    });
    return art;
  }
  function countWords(n) {
    var w = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
    return n < w.length ? w[n] : String(n);
  }

  /* Mark done, on a to-do in the band: a note and the word, for a signed-in reviewer; signed out, where to sign in. */
  function todoControl(card, call, after) {
    var box = el("div", { cls: "cmn-todo" });
    if (!reviewer()) {
      box.appendChild(el("p", { cls: "cmn-todo-note", text: "Mark done opens once you sign in as a reviewer, from the sign-in link emailed to you." }));
      return box;
    }
    var id = "cmn-todo-" + String(call.todo_id).replace(/[^a-z0-9-]/gi, "");
    var det = el("details", { cls: "cmn-todo-det" });
    det.appendChild(el("summary", { text: "Mark done" }));
    var note = el("textarea", { id: id + "-note", rows: "2", maxlength: "2000", cls: "cmn-todo-text" });
    var go = el("button", { cls: "cmn-word", type: "button", text: "Save, it is done" });
    var status = el("p", { cls: "cmn-todo-note", role: "status" });
    det.appendChild(el("label", { "for": id + "-note", cls: "cmn-todo-note" }, ["What you did, or what the queue should do next (optional). The next scheduled session reads it first."]));
    det.appendChild(note);
    det.appendChild(el("p", { cls: "cmn-todo-row" }, [go]));
    det.appendChild(status);
    go.addEventListener("click", function () {
      go.disabled = true;
      status.textContent = "Saving…";
      var Q = card.Q;
      postTodoDone(projectOf(card.key, Q), call, note.value).then(function (row) {
        var s = session();
        call.answer = { by: (row && row.by_email) || (s && s.email) || "", at: new Date().toISOString().slice(0, 10),
          words: "Marked done" + (note.value.trim() ? ": " + note.value.trim() : "."), todo: true };
        after();
      }, function (e) {
        go.disabled = false;
        status.textContent = e && (e.status === 401 || e.status === 403)
          ? "Not saved. Your account is not on the reviewer list, or the session expired; sign in again."
          : "Not saved: " + (e && e.message ? e.message : "the save failed") + ".";
      });
    });
    box.appendChild(det);
    return box;
  }
  function queueItem(i) {
    var name = (CARDS[i.ref] && CARDS[i.ref].name) || i.title || i.ref;
    return el("li", null, [el("span", { cls: "cmn-queue-ref", text: name + ": " }), count(i.n, i.open), " " + (i.words || "")]);
  }
  /* Each card's items in the order the work goes (Sam, 2026-11-04: "put the procedural things to act in a process order
     within their cards"): the subjects first, the key every M-ID is minted under, then the courses minted under them,
     the exhibits, their credit recommendations, and the programs those courses and credits count toward. Inside one
     reference the status file's order stands. */
  var PROCESS_ORDER = ["subjects", "course", "exhibit", "cr", "requirements"];
  function inProcessOrder(items) {
    function at(i) { var k = PROCESS_ORDER.indexOf(i.ref); return k < 0 ? PROCESS_ORDER.length : k; }
    return items.map(function (i, n) { return { i: i, n: n }; })
      .sort(function (a, b) { return at(a.i) - at(b.i) || a.n - b.n; }).map(function (x) { return x.i; });
  }
  /* A top card's explainer, folded by default to save room (Sam, S661: "Save real estate on cpl commons by default
     collapsing the text explainer part of the top cards"): one word opens it for the visit; nothing is stored. */
  function explainer(id, text) {
    var p = el("p", { cls: "cmn-sub cmn-explain", id: id, hidden: "", text: text });
    var b = el("button", { type: "button", cls: "cmn-word cmn-explain-word", "aria-expanded": "false", "aria-controls": id, text: "About this" });
    b.addEventListener("click", function () {
      var open = p.hasAttribute("hidden");
      if (open) p.removeAttribute("hidden"); else p.setAttribute("hidden", "");
      b.setAttribute("aria-expanded", open ? "true" : "false");
    });
    return el("div", { cls: "cmn-explain-box" }, [b, p]);
  }
  function queueSection(q) {
    if (!q || !Array.isArray(q.reasons)) return null;
    var groups = q.reasons.slice();
    if (Array.isArray(q.unsorted) && q.unsorted.length) groups.push({ key: "unsorted", items: q.unsorted });
    var boxes = groups.map(function (g) {
      var w = REASONS[g.key] || { title: g.key, who: "" };
      var items = inProcessOrder(Array.isArray(g.items) ? g.items : []);
      return el("div", { cls: "cmn-reason", "data-reason": g.key }, [
        el("h4", { cls: "cmn-reason-h", text: w.title }),
        el("p", { cls: "cmn-reason-who", text: w.who }),
        items.length ? el("ol", { cls: "cmn-steps" }, items.map(queueItem)) : el("p", { cls: "cmn-quiet", text: "Nothing waits here." })
      ]);
    });
    var stalled = Array.isArray(q.stalled) ? q.stalled : [];
    if (stalled.length) {
      boxes.push(el("div", { cls: "cmn-reason", "data-reason": "stalled" }, [
        el("h4", { cls: "cmn-reason-h", text: REASONS.stalled.title }),
        el("p", { cls: "cmn-reason-who", text: REASONS.stalled.who }),
        el("ol", { cls: "cmn-steps" }, inProcessOrder(stalled).map(stalledItem))
      ]));
    }
    var carried = Array.isArray(q.carried) ? q.carried : [];
    /* Folded (#2921, the first view leads with one small batch): the pools stay one word away, never on the first screen. */
    var pooled = 0;
    groups.forEach(function (g) { (g.items || []).forEach(function (i) { if (typeof i.n === "number") pooled += i.n; }); });
    return el("section", { cls: "cmn-queue", "aria-labelledby": "cmn-queue-h" }, [
      el("h3", { id: "cmn-queue-h", cls: "cmn-band-h", text: "Waiting on a person" }),
      explainer("cmn-queue-x", "A person sees an item only for one of four reasons, or when a routine stalls. The routines carry the rest. Each card lists its items in the order the work goes: subjects, then courses, exhibits, credit recommendations and programs."),
      el("details", { cls: "cmn-fold" }, [
        el("summary", { cls: "cmn-fold-word", text: "Show the " + fmt(pooled) + " items in the pools" + (stalled.length ? ", " + fmt(stalled.length) + (stalled.length === 1 ? " stalled routine" : " stalled routines") : "") + (carried.length ? ", and what the routines carry" : "") }),
        el("div", { cls: "cmn-queue-grid" }, boxes),
        carried.length ? el("div", { cls: "cmn-carried" }, [el("h4", { cls: "cmn-reason-h", text: "The routines carry" }), el("ul", null, inProcessOrder(carried).map(queueItem))]) : null
      ].filter(Boolean))
    ]);
  }

  /* The confidence count (Sam, 2026-11-04, S573): what a person did with each procedure's work afterward. */
  var CONF_UNIT = { exhibit: "titles the procedures placed", subjects: "picks the nightly confirm settled", cr: "groups a rung 1 to 4 rule folded" };
  function procName(n) { n = String(n || "").replace(/-/g, " "); return n === "classifier" ? "the classifier" : n; }
  function rate(n, of) { return of ? Math.round(100 * (n || 0) / of) + "%" : "0%"; }
  function confidenceSection(list) {
    if (!Array.isArray(list) || !list.length) return null;
    var fold = el("details", { cls: "cmn-fold", id: "cmn-conf-fold" }, [el("summary", { cls: "cmn-fold-word", text: "Show each procedure's count" })]);
    var kids = [
      el("h3", { id: "cmn-conf-h", cls: "cmn-band-h", text: "How far to trust the procedures" }),
      explainer("cmn-conf-x", "A procedure earns trust by what a person does with its work afterward. A result a person keeps, or renames with its whole family, counts for it; a result a person moves elsewhere counts against it.")
    ];
    list.forEach(function (c) {
      var name = (CARDS[c.ref] && CARDS[c.ref].name) || c.ref;
      var head = el("h4", { cls: "cmn-reason-h", text: name + ": " + (CONF_UNIT[c.ref] || "results the procedures settled") });
      if (c.error || !c.total) { fold.appendChild(el("div", { cls: "cmn-conf-ref" }, [head, el("p", { cls: "cmn-unread", text: "Could not be read" })])); return; }
      var t = c.total;
      var wide = typeof t.widened === "number";   /* a count that separates a result a person widened (the CR rungs) */
      /* Rates of the sample already reviewed lead (Sam, 2026-11-30, 11:59 AM PT, call 4); how many were reviewed
         follows as the sample's size, never as a progress line. */
      var line = t.looked
        ? "Of the reviewed sample of " + fmt(t.looked) + ": " + rate(t.kept, t.looked) + " kept, " + rate(t.renamed, t.looked) + " renamed with their family, "
          + rate(t.moved, t.looked) + " moved elsewhere."
          + (wide ? " " + rate(t.widened, t.looked) + " kept with wordings a person added, which the rule had left in another group." : "")
        : "No reviewed sample to rate.";
      var extra = [];
      if (t.by_procedure) extra.push(fmt(t.by_procedure) + " later revised by another procedure");
      if (t.left) extra.push(fmt(t.left) + " left the reference");
      var cols = ["Procedure", "Kept"].concat(wide ? ["Kept, wordings added"] : [], ["Renamed with its family", "Moved elsewhere", "Reviewed sample", "Placed"]);
      var table = el("table", { cls: "cmn-conf-table" }, [
        el("thead", null, [el("tr", null, cols.map(function (h) { return el("th", { scope: "col", text: h }); }))]),
        el("tbody", null, (c.procedures || []).map(function (p) {
          return el("tr", null, [el("th", { scope: "row", text: procName(p.name) })].concat(
            [p.kept].concat(wide ? [p.widened] : [], [p.renamed, p.moved]).map(function (n) { return el("td", { text: p.looked ? rate(n, p.looked) : "None reviewed" }); })
              .concat([p.looked, p.placed].map(function (n) { return el("td", { text: fmt(n || 0) }); }))));
        }))
      ]);
      fold.appendChild(el("div", { cls: "cmn-conf-ref" }, [head, el("p", { cls: "cmn-conf-line", text: line + (extra.length ? " " + capFirst(extra.join("; ")) + "." : "") }),
        el("div", { cls: "cmn-conf-wrap", role: "region", tabindex: "0", "aria-label": name + ": each procedure's results" }, [table])]));
    });
    kids.push(fold);
    return el("section", { cls: "cmn-queue cmn-conf", id: "cmn-conf", "aria-labelledby": "cmn-conf-h" }, kids);
  }

  /* Your next batch (Sam's Commons rulings, 2026-11-08, #2921 items 1 and 2; COBIx's first-view mock): the page opens
     on one small batch a person can finish, with what the answers teach and when to stop. The batch is Another look
     in Exhibits, so Start opens that batch there (#exhibits/another-look/batch, the same six at most, then a stop) and
     nothing here duplicates its cards or its saves. */
  /* The ordered batches (COBIx on #2921, 2026-11-09, asks 1 to 3; #2963 step 1): Another look, then each decision a
     run log holds open, then the queue's jobs Sam carries (kb/_build_commons_status.py batches()). The first view
     shows the first one not done. Another look counts itself from the saves (the kb_curation keys its cards name,
     read the way exhibits.js reconcileSweep reads them), so deciding the last card closes it here without waiting
     for the night's build; a decision closes when its call is answered. When none is left the page says so. */
  var BATCH = { decided: {}, ruled: {}, pick: {}, note: {}, said: {}, busy: false, pin: null, data: null };
  function batchList(data) {
    if (data && Array.isArray(data.batches)) return data.batches.filter(function (b) { return b && !b.error && b.kind; });
    var nb = data && data.next_batch;
    if (nb && !nb.error && nb.n) return [nb];
    return null;
  }
  function batchKey(b) { return (b.kind || "") + "|" + (b.at || b.title || ""); }
  function batchDone(b, openTitles) {
    if (b.kind === "another-look") { var d = BATCH.decided[batchKey(b)]; return d != null && d >= b.n; }
    if (b.kind === "decision") return !openTitles[b.title];
    if (b.kind === "case") return !!BATCH.ruled[b.id];
    return false;
  }
  function batchHead(b) { return b.kind === "job" ? capFirst(fmt(b.n) + " " + (b.words || "")) : b.title; }
  function batchMeta(b) {
    if (b.kind === "another-look") {
      var d = BATCH.decided[batchKey(b)];
      return (d ? fmt(d) + " of " + fmt(b.n) + " decided. " : "") + fmt(b.n) + (b.n === 1 ? " card" : " cards")
        + " as of last night's sweep; Start counts again. " + (b.stop || "");
    }
    /* A real ask is plain (Sam, 2026-11-16, issue #3358): the default already chosen, and it stands unless he changes it. */
    if (b.kind === "decision") return (b.chosen ? "We went with this: " + b.chosen + " " : "") + (b.stop || "It stands unless you change it.");
    return "In the " + (b.title || "reference") + ". Each ruling saves where you make it.";
  }
  function nextBatchSection(b, opts) {
    opts = opts || {};
    if (opts.unread) return el("section", { cls: "cmn-next", id: "cmn-next-sec", "aria-labelledby": "cmn-next-h" }, [
      el("div", { cls: "cmn-next-text" }, [
        el("p", { cls: "cmn-kicker", text: "Your next batch" }),
        el("h3", { id: "cmn-next-h", cls: "cmn-next-h", text: "Your next batch could not be read" }),
        el("p", { cls: "cmn-next-meta", text: "The Commons' status file carries no batch" + (opts.error ? " (" + opts.error + ")" : "") + ". The rest of the page reads as usual." })
      ])
    ]);
    var done = doneLine(opts.justDone);
    if (!b && !opts.empty) return null;
    var text = !b
      ? [el("p", { cls: "cmn-kicker", text: "Your next batch" }), done,
         el("h3", { id: "cmn-next-h", cls: "cmn-next-h", text: "Nothing waits on you in a batch" }),
         el("p", { cls: "cmn-next-meta", text: "Every batch is decided. The routines carry the rest, and the next build brings any new batch." })]
      : [el("p", { cls: "cmn-kicker", text: "Your next batch" }), done,
         el("h3", { id: "cmn-next-h", cls: "cmn-next-h", text: batchHead(b) }),
         b.teaches ? el("p", { cls: "cmn-next-teach", text: b.teaches }) : null,
         el("p", { cls: "cmn-next-meta", text: batchMeta(b) })];
    return el("section", { cls: "cmn-next", id: "cmn-next-sec", "aria-labelledby": "cmn-next-h", "data-kind": b ? b.kind : "none" }, [
      el("div", { cls: "cmn-next-text" }, text.filter(Boolean)),
      b && b.open ? openLink(b.open, b.kind === "decision" ? "Change it" : "Start", "cmn-start") : null
    ].filter(Boolean));
  }
  /* The section for the list as it stands: the first batch not done, and a line for an Another look batch this
     visit's count closed. */
  function batchSection(data, openTitles) {
    BATCH.data = data;
    var list = batchList(data);
    if (list === null) {
      var err = data && ((data.next_batch && data.next_batch.error) || (data.batches && data.batches.error));
      return nextBatchSection(null, { unread: true, error: err || "" });
    }
    var next = null, justDone = null;
    /* A bookmarked #commons/case/<id> still opens that case first, open or ruled. The builder now emits
       #commons/details/decisions/<id>, which opens the decision record. */
    var pinned = BATCH.pin ? list.filter(function (b) { return b.kind === "case" && b.id === BATCH.pin; })[0] : null;
    list.forEach(function (b) {
      if (next) return;
      if (batchDone(b, openTitles)) {
        if (b.kind === "another-look") justDone = { kind: "another-look", n: b.n };
        if (b.kind === "case" && BATCH.ruled[b.id] && BATCH.ruled[b.id].here) justDone = { kind: "case", b: b };
        return;
      }
      next = b;
    });
    if (pinned) next = pinned;
    if (next && next.kind === "case") {
      var c = caseOf(data, next.id);
      if (c) return caseSection(c, justDone);
    }
    return nextBatchSection(next, { justDone: justDone, empty: list.length > 0 || !!justDone });
  }
  function caseOf(data, id) {
    var d = data && Array.isArray(data.docket) ? data.docket : [];
    for (var i = 0; i < d.length; i++) if (d[i].id === id) return d[i];
    return null;
  }
  function choiceWords(c, v) {
    var ch = (c.choices || []).filter(function (x) { return x.value === v; })[0];
    return ch ? ch.words : v;
  }
  /* The line above the next batch: what the last one finished. */
  function doneLine(j) {
    if (!j) return null;
    var text = j.kind === "case"
      ? "Ruled: " + choiceWords(caseOf(BATCH.data, j.b.id) || {}, BATCH.ruled[j.b.id].choice) + ". The processor carries it out and keeps a record that can undo it."
      : "Done: you decided " + fmt(j.n) + " of " + fmt(j.n) + (j.n === 1 ? " exhibit title" : " exhibit titles") + ". The nightly sweep learns from them tonight.";
    var line = el("p", { cls: "cmn-next-done", role: "status", text: text });
    return j.kind === "case" ? el("div", null, [line, processNow()]) : line;
  }
  /* "Process my rulings now" (#2963 step 3): the Docket's processor runs at 05:33 UTC; a reviewer who has ruled can run
     it at once. The page posts to the docket-process Edge Function with the reviewer's own session; the function checks
     the reviewer and dispatches docket-process.yml with a token the browser never holds. Signed out, there is no word. */
  var PROCESS = { said: "", busy: false };
  function processNow() {
    if (!reviewer()) return null;
    var b = el("button", { type: "button", cls: "cmn-word cmn-process", text: PROCESS.busy ? "Asking the processor…" : "Process my rulings now" });
    if (PROCESS.busy) b.setAttribute("disabled", "disabled");
    b.addEventListener("click", function () { runProcessor(); });
    return el("p", { cls: "cmn-process-row" }, [b, " ", el("span", { cls: "cmn-process-said", role: "status", "aria-live": "polite",
      text: PROCESS.said || "Otherwise the processor carries rulings out at 05:33 UTC." })]);
  }
  var FN_BASE = (window.CPL_SUPABASE_URL || "https://hvuwhnbuahrtptokpqfh.supabase.co") + "/functions/v1";
  function runProcessor() {
    if (PROCESS.busy) return Promise.resolve();
    PROCESS.busy = true; PROCESS.said = ""; redrawBatch();
    var Sx = window.CPL_SESSION;
    var ready = Sx && typeof Sx.ensureFresh === "function" ? Promise.resolve(Sx.ensureFresh()) : Promise.resolve(null);
    return ready.then(function () {
      return fetch(FN_BASE + "/docket-process", { method: "POST", headers: sessionHeaders({ "Content-Type": "application/json" }), body: "{}" });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j || {} }; });
    }).then(function (x) {
      PROCESS.busy = false;
      PROCESS.said = x.status === 200 && x.j.ok
        ? (x.j.already ? "A run is already queued; it carries out every ruling saved before it starts." : "Queued. The processor runs within a few minutes, keeps a record of each ruling that can undo it, and marks its case done.")
        : x.status === 401 ? "Not run: only a reviewer on the list can run the processor. Sign in again and try once more."
        : x.status === 503 ? "Not run: the processor's key is not set here. The 05:33 UTC run carries the rulings out."
        /* The shared queue (S643): the function starts nothing while another run waits in the queue it shares, since
           starting one would cancel that run, and nothing when it cannot read the queue. */
        : x.status === 409 && x.j.reason === "busy_behind" ? "Not run: another job is waiting in the same queue, and starting the processor now would cancel it. Press Process my rulings now again in a few minutes. Otherwise the next scheduled run, at 05:33 UTC, carries the rulings out."
        : x.j.reason === "queue_unread" ? "Not run: the processor could not read the queue it shares with other jobs, so it started nothing. The next scheduled run, at 05:33 UTC, carries the rulings out."
        : "Not run: the processor answered " + x.status + ". The 05:33 UTC run carries the rulings out.";
      redrawBatch();
    }, function (e) {
      PROCESS.busy = false; PROCESS.said = "Not run: " + ((e && e.message) || "the network failed") + ". The 05:33 UTC run carries the rulings out."; redrawBatch();
    });
  }
  /* A Docket case, ruled in place (#2963 step 2): what it decides, the evidence and its links, the choices as words,
     a reason, and Save the ruling. The ruling saves to kb_curation (`_DOCKET::<id>`, field docket_ruling) under the
     reviewer's own name; signed out, the case reads and points at its sheet. Every case is shown to any signed-in
     reviewer, marked for its addressee, until the per-reviewer table of step 4. */
  function caseSection(c, justDone) {
    var R = BATCH.ruled[c.id], who = reviewer(), id = c.id;
    var kids = [el("p", { cls: "cmn-kicker", text: "Your next batch" + (c.addressee ? ", for " + capFirst(c.addressee) : "") }), doneLine(justDone),
      el("h3", { id: "cmn-next-h", cls: "cmn-next-h", text: c.decides }),
      (c.evidence || [])[0] ? el("p", { cls: "cmn-next-teach", text: c.evidence[0] }) : null];
    var more = (c.evidence || []).slice(1), links = c.links || [];
    if (more.length || links.length) {
      kids.push(el("details", { cls: "cmn-case-ev" }, [el("summary", { cls: "cmn-word", text: "The evidence" })]
        .concat(more.map(function (t) { return el("p", { text: t }); }))
        .concat(links.length ? [el("ul", { cls: "cmn-case-links" }, links.map(function (l) { return el("li", null, [openLink(l.href, l.text)]); }))] : [])));
    }
    kids.push(el("p", { cls: "cmn-next-meta", text: (c.size && c.size.n ? fmt(c.size.n) + " " + (c.size.unit || "items") + ". " : "")
      + "On no ruling: " + (c.no_reply || "nothing changes.") }));
    if (R) {
      kids.push(el("p", { cls: "cmn-case-ruled", role: "status", text: "Ruled: " + choiceWords(c, R.choice) + (R.at ? " on " + String(R.at).slice(0, 10) : "")
        + ". The processor carries it out and keeps a record that can undo it." }), processNow());
      return el("section", { cls: "cmn-next cmn-case", id: "cmn-next-sec", "aria-labelledby": "cmn-next-h", "data-kind": "case", "data-case": id },
        [el("div", { cls: "cmn-next-text" }, kids.filter(Boolean))]);
    }
    if (!who) {
      kids.push(el("p", { cls: "cmn-next-meta" }, ["Sign in as a reviewer to rule here, or answer on ",
        c.sheet ? openLink(c.sheet, "its decision sheet") : "its decision sheet", "."]));
      return el("section", { cls: "cmn-next cmn-case", id: "cmn-next-sec", "aria-labelledby": "cmn-next-h", "data-kind": "case", "data-case": id },
        [el("div", { cls: "cmn-next-text" }, kids.filter(Boolean))]);
    }
    var pick = BATCH.pick[id];
    var group = el("div", { cls: "cmn-case-choices", role: "group", "aria-label": "Your ruling" }, (c.choices || []).map(function (ch) {
      var b = el("button", { type: "button", cls: "cmn-word cmn-case-choice", "aria-pressed": pick === ch.value ? "true" : "false",
        "data-value": ch.value, text: ch.words + (ch.recommended ? " (recommended)" : "") });
      b.addEventListener("click", function () { BATCH.pick[id] = ch.value; BATCH.said[id] = ""; redrawBatch(); });
      return b;
    }));
    var plan = pick && c.plan_words && c.plan_words[pick] ? el("p", { cls: "cmn-next-meta", text: c.plan_words[pick] }) : null;
    var note = el("textarea", { id: "cmn-case-note", cls: "cmn-case-note", rows: "2" });
    note.value = BATCH.note[id] || "";
    note.addEventListener("input", function () { BATCH.note[id] = note.value; });
    var save = el("button", { type: "button", cls: "cmn-word cmn-case-save", text: BATCH.busy ? "Saving…" : "Save the ruling" });
    if (!pick || BATCH.busy) save.setAttribute("disabled", "disabled");
    save.addEventListener("click", function () { saveRuling(c); });
    kids.push(group, plan, el("label", { "for": "cmn-case-note", cls: "cmn-case-lbl", text: "Your reason, if any" }), note,
      el("div", { cls: "cmn-case-acts" }, [save, c.sheet ? openLink(c.sheet, "Its decision sheet") : null].filter(Boolean)),
      el("p", { cls: "cmn-case-said", role: "status", "aria-live": "polite", text: BATCH.said[id] || "" }));
    return el("section", { cls: "cmn-next cmn-case", id: "cmn-next-sec", "aria-labelledby": "cmn-next-h", "data-kind": "case", "data-case": id },
      [el("div", { cls: "cmn-next-text" }, kids.filter(Boolean))]);
  }
  var lastOpenTitles = {};
  function redrawBatch() {
    var old = document.getElementById("cmn-next-sec"), fresh = batchSection(BATCH.data, lastOpenTitles);
    if (old && fresh) old.parentNode.replaceChild(fresh, old);
    else if (old) old.parentNode.removeChild(old);
  }
  var RULING_PREFIX = "_DOCKET::", RULING_FIELD = "docket_ruling";
  function saveRuling(c) {
    var choice = BATCH.pick[c.id];
    if (!choice || BATCH.busy) return Promise.resolve();
    BATCH.busy = true; BATCH.said[c.id] = "Saving…"; redrawBatch();
    var Sx = window.CPL_SESSION;
    var ready = Sx && typeof Sx.ensureFresh === "function" ? Promise.resolve(Sx.ensureFresh()) : Promise.resolve(null);
    return ready.then(function () {
      var s = reviewer();
      if (!s || !s.email) { var e = new Error("your sign-in has ended; sign in again, then save"); throw e; }
      var value = JSON.stringify({ "case": c.id, choice: choice, note: String(BATCH.note[c.id] || "").trim() });
      return fetch(REST + "/kb_curation?on_conflict=course_id,field", { method: "POST",
        headers: sessionHeaders({ "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" }),
        body: JSON.stringify({ course_id: RULING_PREFIX + c.id, field: RULING_FIELD, value: value, reviewer_email: s.email }) });
    }).then(function (r) {
      BATCH.busy = false;
      if (!r.ok) { BATCH.said[c.id] = "Not saved: the server answered " + r.status + ". Only a reviewer on the list may rule."; redrawBatch(); return; }
      BATCH.ruled[c.id] = { choice: choice, at: new Date().toISOString(), here: true };
      if (BATCH.pin === c.id) BATCH.pin = null;
      redrawBatch();
    }, function (e) {
      BATCH.busy = false; BATCH.said[c.id] = "Not saved: " + ((e && e.message) || "the network failed") + "."; redrawBatch();
    });
  }
  /* The rulings already saved, read with no email asked for (anon reads every column but reviewer_email). */
  function readRulings() {
    var h = sessionHeaders({ "Range-Unit": "items", "Range": "0-999" });
    if (!h || !h.apikey) return Promise.resolve();
    return fetch(REST + "/kb_curation?select=course_id,value,reviewed_at&field=eq." + RULING_FIELD + "&course_id=like."
      + encodeURIComponent(RULING_PREFIX) + "*", { headers: h })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (rows) {
        (rows || []).forEach(function (row) {
          var v; try { v = JSON.parse(row.value); } catch (e) { return; }
          var id = String(row.course_id || "").slice(RULING_PREFIX.length);
          if (v && v.choice && !(BATCH.ruled[id] && BATCH.ruled[id].here)) BATCH.ruled[id] = { choice: v.choice, at: row.reviewed_at };
        });
      }, function () { /* the cases stay open */ });
  }
  /* How many of an Another look batch's cards are decided: the saves written since the sweep was built (a keep, or
     a fold off the card's current title), and any this visit's Exhibits marked. Null when nothing can be read. */
  function countDecided(b) {
    var cards = Array.isArray(b.cards) ? b.cards : [];
    if (!cards.length) return Promise.resolve(null);
    var X = window.CPL_EXHIBITS, seen = X && X._state && X._state.sw && X._state.sw.done || {};
    var decided = {}, byKey = {};
    cards.forEach(function (c) {
      if (c.id && seen[c.id]) decided[c.id] = true;
      (c.keys || []).forEach(function (k) { byKey[k] = c; });
    });
    var keys = Object.keys(byKey), h = sessionHeaders({ "Range-Unit": "items", "Range": "0-999" });
    var count = function () { return Object.keys(decided).length; };
    if (!keys.length || !b.at || !h || !h.apikey) return Promise.resolve(Object.keys(seen).length ? count() : null);
    var quoted = keys.map(function (k) { return encodeURIComponent('"' + k.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"'); });
    var url = REST + "/kb_curation?select=course_id,field,value,reviewed_at&field=in.(title_sweep_kept,unified_title_supersedes)"
      + "&reviewed_at=gt." + encodeURIComponent(b.at) + "&course_id=in.(" + quoted.join(",") + ")";
    return fetch(url, { headers: h }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (rows) {
        (rows || []).forEach(function (row) {
          var c = byKey[row.course_id];
          if (c && (row.field === "title_sweep_kept" || (row.field === "unified_title_supersedes" && row.value === c.current))) decided[c.id] = true;
        });
        return count();
      }, function () { return Object.keys(seen).length ? count() : null; });
  }
  /* Count every Another look batch, then redraw the section in place. Runs after the page draws and on each visit. */
  var batchRefresh = null;
  function refreshBatches(data, openTitles) {
    var list = batchList(data) || [];
    lastOpenTitles = openTitles; BATCH.data = data;
    var counts = list.filter(function (b) { return b.kind === "another-look"; }).map(function (b) {
      return countDecided(b).then(function (n) { if (n != null) BATCH.decided[batchKey(b)] = n; });
    });
    if (list.some(function (b) { return b.kind === "case"; })) counts.push(readRulings());
    return Promise.all(counts).then(redrawBatch);
  }
  /* The first view's filter word (All, Needs you, Building): it lasts the visit and is never stored. An address
     names it (#commons/needs, #commons/build); the bare #commons is All. */
  var SHOWS = ["all", "needs", "build"];
  var show = "all";
  var redraw = null;
  /* The view a sign-in link returns to (cpl_session.js viewAddress); the address arrival() below opens. */
  if (window.CPL_SESSION && CPL_SESSION.viewAddress) CPL_SESSION.viewAddress("commons", function () {
    if (ASE.on) return window.CPL_COMMONS_ASE ? CPL_COMMONS_ASE.address() : "commons/ase";
    if (SUBJ.on) return window.CPL_COMMONS_SUBJECTS ? CPL_COMMONS_SUBJECTS.address() : "commons/subjects";
    if (LISTS.on) return window.CPL_CANONICAL_LISTS ? CPL_CANONICAL_LISTS.address() : "commons/lists";
    /* The collection view's address is #collect/...; inside the tab it reads commons/collect/..., which arrive() opens. */
    if (DATA.on) return "commons/" + (window.CPL_COMMONS_DATA ? CPL_COMMONS_DATA.address() : "collect");
    /* A card the page is folded to (#commons/card/<key>), unless a course's panel is open over it. */
    /* The Collect detail view open at a tab (#commons/bar/<tab>[/college/<slug>]), unless a course's panel is open over it. */
    if (FRONT.on && FRONT.bar && !FRONT.course) return FRONT.bar;
    if (FRONT.on && FRONT.card && !FRONT.course) return "commons/card/" + FRONT.card;
    if (FRONT.on) return FRONT.course ? "commons/course/" + FRONT.course : FRONT.focus ? (window.CPL_COMMONS_FRONT && CPL_COMMONS_FRONT.jobsAddress ? CPL_COMMONS_FRONT.jobsAddress() : "commons/jobs") : "commons";
    if (RECORD.on) return RECORD.id ? "commons/details/decisions/" + RECORD.id : "commons/details/decisions";
    if (BATCH.pin) return "commons/case/" + BATCH.pin;
    return show === "all" ? "commons/details" : "commons/" + show;
  });
  /* Opens the filter word the address names; anything unknown leaves the view as it is. */
  /* An arrival is read on a visit: the first, one after another tab, or a new address. The header's unlock
     re-fires cpl-tab-activated for the open tab; that is no visit, so a view switched to since stays. */
  var away = true, seenHash = null;
  /* The first slice of the Commons plan (#3111, the v2 Agreed final): ASE, where a certification can count at every
     college. #commons/ase and #commons/ase/<title> open it; commons_ase.js draws it, read-only. */
  var ASE = { on: false, title: "" };
  function showAse(root) {
    function go() {
      if (!window.CPL_COMMONS_ASE) { notice(root, "The ASE slice (commons_ase.js) could not be loaded. Reload the tab to try again."); return null; }
      return CPL_COMMONS_ASE.boot(root, ASE.title, { noted: function (h) { seenHash = h; } });
    }
    if (window.CPL_COMMONS_ASE || !(window.CPL_TABS && CPL_TABS.loadScript)) return Promise.resolve(go());
    return new Promise(function (res) { CPL_TABS.loadScript("commons_ase.js", "CPL_COMMONS_ASE", function () { res(go()); }); });
  }
  /* The Subjects list (S694; Sam, 2026-11-20: "don't we need a commons card for subjects to house the common subjects
     and local subject titles we'll be establishing from catalog data?"): #commons/subjects, #commons/subjects/<college
     slug> and #commons/subjects/disagree open it; commons_subjects.js draws it from kb/status/local_subject_titles.json. */
  var SUBJ = { on: false, view: "" };
  /* Canonical lists (#commons/lists and #commons/lists/<tab>). Team phrase or magic link, in the list module. */
  var LISTS = { on: false, tab: "" };
  function showLists(root) {
    function go() {
      if (!window.CPL_CANONICAL_LISTS) { notice(root, "Canonical lists (commons_canonical_lists.js) could not be loaded. Reload the tab to try again."); return null; }
      return CPL_CANONICAL_LISTS.boot(root, LISTS.tab, { noted: function (h) { seenHash = h; } });
    }
    if (window.CPL_CANONICAL_LISTS || !(window.CPL_TABS && CPL_TABS.loadScript)) return Promise.resolve(go());
    return new Promise(function (res) { CPL_TABS.loadScript("commons_canonical_lists.js", "CPL_CANONICAL_LISTS", function () { res(go()); }); });
  }
  function showSubjects(root) {
    function go() {
      if (!window.CPL_COMMONS_SUBJECTS) { notice(root, "The Subjects list (commons_subjects.js) could not be loaded. Reload the tab to try again."); return null; }
      return CPL_COMMONS_SUBJECTS.boot(root, SUBJ.view, { noted: function (h) { seenHash = h; } });
    }
    if (window.CPL_COMMONS_SUBJECTS || !(window.CPL_TABS && CPL_TABS.loadScript)) return Promise.resolve(go());
    return new Promise(function (res) { CPL_TABS.loadScript("commons_subjects.js", "CPL_COMMONS_SUBJECTS", function () { res(go()); }); });
  }
  /* The Commons data dashboard (#3215, slice 1): each college's datasets, how far each has come, what is in the way.
     #collect, #collect/<filter> and #collect[/<filter>]/college/<slug> (slice 2: that college's side
     panel) open it; commons_data.js draws it from kb/status/commons_data.json. */
  var DATA = { on: false, filter: "", keep: false };
  function showData(root) {
    function go() {
      if (!window.CPL_COMMONS_DATA) { notice(root, "College Data Collection (commons_data.js) could not be loaded. Reload the tab to try again."); return null; }
      /* The view reports each address it moves to (a filter, a panel opened or closed); DATA.filter follows it, so a
         session renewal's redraw opens the view as it stands, never the arrival's stale college (#3231 review). */
      /* A session renewal's redraw keeps the person's own sort and search for the visit (DATA.keep, set by the
         cpl-session-changed listener); any other draw is a new visit and starts fresh. */
      var keep = DATA.keep; DATA.keep = false;
      return CPL_COMMONS_DATA.boot(root, DATA.filter, { keep: keep, noted: function (h) { seenHash = h; DATA.filter = String(h || "").replace(/^#?(?:commons\/)?collect\/?/, ""); } });
    }
    if (window.CPL_COMMONS_DATA || !(window.CPL_TABS && CPL_TABS.loadScript)) return Promise.resolve(go());
    return new Promise(function (res) { CPL_TABS.loadScript("commons_data.js", "CPL_COMMONS_DATA", function () { res(go()); }); });
  }
  /* The CPL Commons front page (#3533): the bare #commons. commons_front.js draws it from the status file this tab
     already reads and three committed files of its own. The earlier first view (the docket, the batches, the decision
     record) stays one address away at #commons/details, and its filter words (#commons/needs, #commons/build) and
     bookmarked cases (#commons/case/<id>) still open it as an alias. */
  /* #commons/jobs (S756; #commons/jobs/<n> holds the job the note column shows, and the older #commons/needs-you still
     arrives there) opens the front page with the Jobs sidebar open and focused (FRONT.focus). The front page reads the same
     run logs and done marks as the decision record (load()), so its Decisions waiting is decisions()'s open list. */
  /* #commons/course/<control number> opens the front page with that course's hand-over panel beside it
     (commons_handover.js; Sam, 2026-11-20: a course opens in place, at an address of its own). */
  /* #commons/card/<key> opens the front page folded to that card under its trail (the anchor page, step 3, S729). */
  /* #commons/jobs/<n>/view[/<item>[/panel[/<college>/<code>]]] (Sam, 2026-11-30, the Priority List): job n's Detailed
     View bar, its selected item and its row panel, so a reload keeps the place (FRONT.view). */
  /* #commons/bar/<tab>[/college/<slug>] opens the front page with the Collect detail view open at that tab in a bottom
     bar (Sam, 2026-12-03, 6:58 AM PT: a click that opens a new view opens it in a side or bottom bar on the page);
     FRONT.bar holds the address the view last reported. */
  var FRONT = { on: true, focus: "", job: 0, course: "", card: "", view: null, bar: "" };
  /* The decision record (#3566, design decision 2): #commons/details/decisions, and
     #commons/details/decisions/<id> for one case (Wave 1 item 5). */
  var RECORD = { on: false, id: "" };
  function need(src, name) {
    if (window[name] || !(window.CPL_TABS && CPL_TABS.loadScript)) return Promise.resolve();
    return new Promise(function (res) { CPL_TABS.loadScript(src, name, function () { res(); }); });
  }
  function showFront(root) {
    function go() {
      if (!window.CPL_COMMONS_FRONT || !window.CPL_PROGRAM_RECORDS) { notice(root, "The CPL Commons page (commons_front.js) could not be loaded. Reload the tab to try again."); return null; }
      return load().then(function (r) {
        var D = decisions(r.data, r.S, r.S.__marksRead);
        return CPL_COMMONS_FRONT.boot(root, r.data, { decisions: D, marksNote: function () { return marksNote(D, "cmf-marks"); }, focus: FRONT.focus, job: FRONT.job,
          /* The panel reports each course it opens and its close, so the address a sign-in link returns to follows it. */
          course: FRONT.course, onCourse: function (k) { FRONT.course = k || ""; seenHash = String(location.hash || ""); },
          card: FRONT.card, onCard: function (k) { FRONT.card = k || ""; seenHash = String(location.hash || ""); },
          bar: barOf(FRONT.bar), onBar: function (h) { FRONT.bar = h || ""; if (h) FRONT.card = ""; seenHash = String(location.hash || ""); },
          /* The Priority List moves the address as its bar and panel open and close; the next visit compares against it. */
          jobView: FRONT.view, onJobs: function () { seenHash = String(location.hash || ""); } });
      }).then(null, function (e) {
        notice(root, "The Commons' figures could not be read (" + (e && e.message ? e.message : e) + "). Reload the tab to try again.");
        return null;
      });
    }
    /* The program-records figure first: the front page and #collect compute it in one place (#3566). */
    /* The hand-over module before the page draws, so each course and college in Needs you is a link; if it fails to
       load, the page draws without it. */
    return need("commons_program_records.js", "CPL_PROGRAM_RECORDS").then(function () { return need("commons_front.js", "CPL_COMMONS_FRONT"); })
      .then(function () { return need("commons_handover.js", "CPL_HANDOVER"); })
      /* College Data Collection's own filters, so the front page's College Data Collection card counts exactly the
         lists its links open (Sam, 2026-11-21, item 8); without it the card reads TBA. */
      .then(function () { return need("commons_data.js", "CPL_COMMONS_DATA"); })
      /* The Refresh button (commons_refresh.js; COBIx's seven-PR note, item 2); without it the page draws with no button. */
      .then(function () { return need("commons_refresh.js", "CPL_COMMONS_REFRESH"); }).then(go);
  }
  window.addEventListener("cpl-tab-activated", function (e) { if (e && e.detail && e.detail.tab !== "commons") away = true; });
  /* "commons/bar/<tab>[/<sub>][/college/<slug>[/<tail>]]" as { tab, sub, college, tail }; null for any other address.
     sub is a College Data Collection filter (the Colleges tab) or view (the More tab); tail is what a college's side
     panel shows (a pane or a cause). */
  function barOf(h) {
    var m = /^#?commons\/bar\/([a-z]+)((?:\/[^/]+)*)\/?$/.exec(String(h || ""));
    if (!m) return null;
    var p = m[2].split("/").filter(Boolean).map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } }), i = p.indexOf("college");
    return { tab: m[1], sub: (i < 0 ? p : p.slice(0, i)).join("/"), college: i < 0 ? "" : p[i + 1] || "", tail: i < 0 ? "" : p.slice(i + 2).join("/") };
  }
  /* An old College Data Collection address (#collect[/...]) as the same view in the Commons bottom bar (Sam, 2026-12-04,
     7:30 AM PT: any click that opens a new view opens it in a side or bottom bar on the page), so no link breaks. The
     hunt rows open in Sources; a College Data Collection view in More; the list, a filter, a college and its panes in
     Colleges. */
  var COLLECT_MORE = /^(districts|slos|dictionary|apis|outlines-blocked|integrations|sharing|eta)$/;
  function collectToBar(rest) {
    var p = String(rest || "").replace(/^#?(?:commons\/)?(?:collect|data)\/?/, "").split("/").filter(Boolean);
    if (p[0] === "hunts") return "commons/bar/sources";
    if (p[0] === "clock") p = ["eta"].concat(p.slice(1));
    if (p[0] && COLLECT_MORE.test(p[0])) return "commons/bar/more/" + p.join("/");
    return "commons/bar/colleges" + (p.length ? "/" + p.join("/") : "");
  }
  function arrive() {
    var h = String(location.hash || ""), visit = away || h !== seenHash;
    away = false; seenHash = h;
    if (!visit) return false;
    /* Without the keeper (a bare load), the address is read here the way cpl_session.js arrival() reads it. */
    var a = window.CPL_SESSION && CPL_SESSION.arrival ? CPL_SESSION.arrival("commons")
      : /^#commons\//.test(h) ? h.slice(9).split("/").map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } }) : null;
    /* The collection view (#3533): #collect[/...] (the tab router folds it into this tab), and commons/collect[/...],
       the form a sign-in link returns to. An old #commons/data[/...] link was already rewritten to #collect by tabs.js. */
    var cm = h.replace(/^#/, "").match(/^(?:commons\/)?collect(?:\/(.*))?$/);
    /* College Data Collection lives in the Commons bottom bar now: the old address opens the same view there. Where the
       front page cannot load (no commons_front.js and no loader), the page itself still draws, so a view never fails. */
    if ((cm || (a && a[0] === "data")) && (window.CPL_COMMONS_FRONT || (window.CPL_TABS && CPL_TABS.loadScript))) {
      var to = collectToBar(cm ? cm[1] || "" : a.slice(1).join("/"));
      try { if (window.history && history.replaceState) history.replaceState(null, "", "#" + to); } catch (e) { /* the view still opens */ }
      h = "#" + to; seenHash = h; cm = null;
      a = to.split("/").slice(1);
    }
    ASE.on = !!(a && a[0] === "ase");
    DATA.on = !!cm || !!(a && a[0] === "data");
    SUBJ.on = !cm && !!(a && a[0] === "subjects");
    LISTS.on = !cm && !!(a && a[0] === "lists");
    FRONT.on = !ASE.on && !DATA.on && !SUBJ.on && !LISTS.on && (!a || a[0] === "jobs" || a[0] === "needs-you" || a[0] === "course" || a[0] === "card" || a[0] === "bar");
    FRONT.focus = FRONT.on && a && (a[0] === "jobs" || a[0] === "needs-you") ? "jobs" : "";
    /* #commons/jobs/<key> (Clarity, 2026-12-07), or an older #commons/jobs/<n> read against Sam's list as it stands.
       A job key must keep the shape this test reads (lowercase letter, then lowercase letters, digits or hyphens), or its
       address stops opening it. */
    FRONT.job = FRONT.focus && a[0] === "jobs" ? (/^\d+$/.test(a[1] || "") ? +a[1] : /^[a-z][a-z0-9-]*$/.test(a[1] || "") ? a[1] : 0) : 0;
    FRONT.view = FRONT.job && a[2] === "view" ? { view: true, item: a[3] || "", panel: a[4] === "panel", at: a[4] === "panel" ? a[5] || "" : "", code: a[4] === "panel" ? a.slice(6).join("/") : "" } : null;
    FRONT.course = FRONT.on && a && a[0] === "course" ? String(a[1] || "") : "";
    FRONT.card = FRONT.on && a && a[0] === "card" ? String(a[1] || "") : "";
    FRONT.bar = FRONT.on && a && a[0] === "bar" ? "commons/bar/" + a.slice(1).map(encodeURIComponent).join("/") : "";
    RECORD.on = !!(a && a[0] === "details" && a[1] === "decisions");
    RECORD.id = RECORD.on && a[2] ? a.slice(2).join("/") : "";
    if (ASE.on) { ASE.title = a.slice(1).join("/"); return true; }
    if (SUBJ.on) { SUBJ.view = a.slice(1).join("/"); return true; }
    if (LISTS.on) { LISTS.tab = a.slice(1).join("/") || "subjects"; return true; }
    if (DATA.on) { DATA.filter = cm ? cm[1] || "" : a.slice(1).join("/"); return true; }   // a filter, a college (college/<slug>) or both
    if (FRONT.on) return !!a;
    if (a && a[0] === "details") return true;
    /* Bookmarked #commons/case/<id> stays an alias: it still opens that case. */
    if (a && a[0] === "case" && a[1]) { BATCH.pin = a.slice(1).join("/"); return true; }
    if (a && SHOWS.indexOf(a[0]) >= 0) { show = a[0]; return true; }
    return false;
  }
  /* The keeper announces a renewed or new sign-in (cpl_session.js): read again, so the done marks behind the reviewer
     sign-in reach the band without a reload (Sam, 2026-11-06: the lapsed-token fix "must not have worked for all
     surfaces"). Only once the tab has drawn. */
  var reboot = null;
  window.addEventListener("cpl-session-changed", function () {
    if ((!redraw && !ASE.on && !DATA.on && !SUBJ.on && !LISTS.on && !FRONT.on && !RECORD.on) || reboot || !document.getElementById(ROOT_ID)) return;
    DATA.keep = DATA.on;
    reboot = Promise.resolve(boot()).then(function () { reboot = null; DATA.keep = false; }, function () { reboot = null; DATA.keep = false; });
  });
  /* boot() runs once; a later visit on an address that names a filter word redraws the cards on it. */
  window.addEventListener("cpl-tab-activated", function (e) {
    if (!(e && e.detail && e.detail.tab === "commons")) return;
    var wasAse = ASE.on || DATA.on || SUBJ.on || LISTS.on, wasFront = FRONT.on, wasRecord = RECORD.on, hadCourse = FRONT.course, hadCard = FRONT.card, hadBar = FRONT.bar, root = document.getElementById(ROOT_ID);
    var named = arrive();
    if (ASE.on) { if (named) showAse(root); return; }
    if (DATA.on) { if (named) showData(root); return; }
    if (SUBJ.on) { if (named) showSubjects(root); return; }
    if (LISTS.on) { if (named) showLists(root); return; }
    if (wasAse || FRONT.on !== wasFront || RECORD.on !== wasRecord) { boot(); return; }
    /* #commons/jobs on the front page already drawn: open and focus the Jobs sidebar, no redraw. */
    /* A course's address on the front page already drawn opens its panel, and leaving that address (browser Back)
       closes it; neither redraws the page. */
    if (FRONT.on) {
      var F = window.CPL_COMMONS_FRONT;
      if (F && named && FRONT.course && F.openCourse) F.openCourse(FRONT.course);
      else if (F && hadCourse && !FRONT.course && F.closeCourse) F.closeCourse();
      /* A card's address folds the page to it; leaving that address (browser Back, a link home) unfolds every card. */
      if (F && named && FRONT.card && F.foldCard) F.foldCard(FRONT.card);
      else if (F && hadCard && !FRONT.card && F.unfoldCards) F.unfoldCards();
      /* The Collect detail view's address opens it at its tab; leaving that address (browser Back) closes it. */
      if (F && named && FRONT.bar && F.barArrive) F.barArrive(barOf(FRONT.bar));
      else if (F && hadBar && !FRONT.bar && F.barArrive) F.barArrive(null);
      if (F && named && FRONT.focus) {
        if (F.jobsArrive) F.jobsArrive(FRONT.job, FRONT.view);
        else { if (FRONT.job && F.pickJob) F.pickJob(FRONT.job); F.focusJobs(); }
      } else if (F && named && !FRONT.course && !FRONT.card && !FRONT.bar && F.jobsLeave) F.jobsLeave();   /* Back to the bare #commons closes the bar */
      return;
    }
    if (RECORD.on) return;
    if (named && redraw) redraw();
    /* each visit counts the batch again, so one finished in Exhibits reads done on the way back (#2963 step 1) */
    if (batchRefresh) batchRefresh();
  });

  function render(root, data, S, now) {
    now = now || new Date();
    root.removeAttribute("style");
    root.textContent = "";
    var rows = data && Array.isArray(data.rows) ? data.rows : [];
    var building = data && Array.isArray(data.building) ? data.building : [];
    var cards = sortCards(rows.map(function (r) { return cardModel(r, S, false); })
      .concat(building.map(function (r) { return cardModel(r, S, true); })));
    var page = el("div", { cls: "cmn-page" });
    var wrap = el("div", { cls: "cmn-wrap" });
    page.appendChild(wrap);

    /* the header */
    var detailsBtn = el("button", { cls: "cmn-word", type: "button", id: "cmn-details-word", "aria-expanded": "false", "aria-controls": "cmn-details", text: "Details" });
    /* The page's one Expand all / Collapse all: every first-view card and, while the Details are open, every row. */
    var allBtn = el("button", { cls: "cmn-word cmn-all", type: "button", id: "cmn-all", "aria-controls": "cmn-cards cmn-refs", text: "Expand all" });
    wrap.appendChild(el("header", { cls: "cmn-top" }, [
      el("div", { cls: "cmn-top-row" }, [el("h2", { cls: "cmn-title", text: TITLE }), el("span", { cls: "cmn-top-acts" }, [allBtn, " ", detailsBtn])]),
      el("div", { cls: "cmn-rule", "aria-hidden": "true" }),
      el("p", { cls: "cmn-lede", text: countWords(cards.length).replace(/^./, function (ch) { return ch.toUpperCase(); }) + " common references the California Community Colleges keep together for credit for prior learning." }),
      el("p", { cls: "cmn-sub" }, ["Each college keeps its own catalog. The Commons gives every college one shared name to point to and shows how its own version lines up with it. ",
        el("span", { cls: "cmn-note", text: data && data.written_at ? "Figures read " + stampOf(data.written_at) + "." : "" })]),
      el("p", { cls: "cmn-sub", id: "cmn-ase-line" }, ["The first slice a student sees: ", el("a", { href: "#commons/ase", text: "where an ASE certification can count" }), ", at every college."]),
      el("p", { cls: "cmn-sub", id: "cmn-data-line" }, ["What we have collected for each college, how complete it is, how confident we are in it and what is in the way: ", el("a", { href: "#collect", text: "College Data Collection" }), "."])
    ]));

    /* The Commons Curation ETA tops the tab (Sam, S661: "Add the new widget to the top of cpl commons"). It loads with
       its module; a module that fails to load leaves the page as it was. */
    var curHost = el("div", { id: "cmn-cur" });
    wrap.appendChild(curHost);
    (function () {
      function put() { if (window.CPL_COMMONS_CURATION_ETA) curHost.appendChild(window.CPL_COMMONS_CURATION_ETA.band(data)); }
      if (window.CPL_COMMONS_CURATION_ETA || !(window.CPL_TABS && CPL_TABS.loadScript)) put();
      else CPL_TABS.loadScript("commons_curation_eta.js", "CPL_COMMONS_CURATION_ETA", put);
    })();

    /* the decisions waiting on Sam: the band below lists them, and a decision batch closes once its call is answered */
    var waiting = [], openTitles = {};
    /* In the decision record's order (decisions(): the college wording rule first, #3566), each beside its card. */
    var byKey = {};
    cards.forEach(function (c) { byKey[c.key] = c; c.open.forEach(function (call) { if (call.title) openTitles[call.title] = true; }); });
    decisions(data, S).open.forEach(function (x) { if (byKey[x.key]) waiting.push({ card: byKey[x.key], call: x.call }); });

    /* the one small batch */
    lastOpenTitles = openTitles;
    var batch = batchSection(data, openTitles);
    if (batch) wrap.appendChild(batch);
    batchRefresh = function () { return refreshBatches(data, openTitles); };

    /* the decisions waiting on Sam, next */
    if (waiting.length) {
      wrap.appendChild(el("section", { cls: "cmn-band", "aria-labelledby": "cmn-band-h" }, [
        el("h3", { id: "cmn-band-h", cls: "cmn-band-h", text: waiting.length === 1 ? "One decision waits on you" : capFirst(countWords(waiting.length)) + " decisions wait on you" }),
        el("ul", { cls: "cmn-band-list" }, waiting.map(function (w) {
          var li = el("li", null, [w.card.name + ": ", callNode(w.call)]);
          if (w.call.todo_id) li.appendChild(todoControl(w.card, w.call, function () { render(root, data, S, now); }));
          return li;
        }))
      ]));
    }

    /* the one queue: what waits on a person, by reason, and what the routines carry */
    var queue = queueSection(data && data.queue);
    if (queue) wrap.appendChild(queue);

    /* the filter words: the visit's, never remembered (show lives at module scope, read from the address) */
    var grid = el("div", { cls: "cmn-grid", id: "cmn-cards" });
    var filterBtns = [["all", "All " + countWords(cards.length)], ["needs", "Needs you"], ["build", "Building"]].map(function (f) {
      var b = el("button", { cls: "cmn-word cmn-filter", type: "button", "data-show": f[0], "aria-pressed": f[0] === show ? "true" : "false", text: f[1] });
      return b;
    });
    var filterRow = el("div", { cls: "cmn-filter-row" }, [
      el("div", { cls: "cmn-filters", role: "group", "aria-label": "Show" }, [el("span", { cls: "cmn-filter-label", text: "Show" })].concat(filterBtns)),
      el("p", { cls: "cmn-sort-note", text: "Your decisions first, then by how far along" })
    ]);
    wrap.appendChild(filterRow);
    wrap.appendChild(grid);

    /* the details: the rows, one word away */
    var details = el("section", { cls: "cmn-details", id: "cmn-details", "aria-label": "Details: the rows, their known issues, settled procedures, Decision Sheet Library, last run and how far to trust the procedures" });
    details.hidden = true;
    var list = renderRows(details, data, S, now, syncAll);
    function foldables() {
      var arts = Array.prototype.slice.call(grid.querySelectorAll(".cmn-card[data-card]"));
      return details.hidden ? arts : arts.concat(Array.prototype.slice.call(list.children));
    }
    function isShut(n) { return n.classList.contains("cmn-card-collapsed") || n.classList.contains("cmn-collapsed"); }
    function syncAll() { allBtn.textContent = foldables().every(isShut) ? "Expand all" : "Collapse all"; }
    /* It writes every card's key on the page (the cards a filter hides too) and, while the Details are open, every row's. */
    allBtn.addEventListener("click", function () {
      var shut = !foldables().every(isShut);
      cards.forEach(function (c) { keepFold("details", c.key, shut); });
      Array.prototype.forEach.call(grid.querySelectorAll(".cmn-card[data-card]"), function (art) { setCardFold(art, shut); });
      if (!details.hidden) Array.prototype.forEach.call(list.children, function (li) { setFold(li, shut); keepFold("detailsRow", li.getAttribute("data-key"), shut); });
      syncAll();
    });
    /* How far to trust the procedures is a team table, off the first view (Sam, 2026-11-30, 11:59 AM PT, call 4):
       it sits in the details, one word away. */
    var conf = confidenceSection(data && data.confidence);
    if (conf) details.appendChild(conf);
    function openDetails(key) {
      details.hidden = false;
      detailsBtn.setAttribute("aria-expanded", "true");
      detailsBtn.textContent = "Hide details";
      syncAll();
      if (key) {
        var li = list.querySelector('.cmn-ref[data-key="' + key + '"]');
        if (li) {
          if (li.classList.contains("cmn-collapsed")) { setFold(li, false); keepFold("detailsRow", key, false); }
          var h = li.querySelector("h3");
          if (h) { if (h.scrollIntoView) h.scrollIntoView({ block: "start" }); h.focus(); }
        }
      }
    }
    function closeDetails() {
      details.hidden = true;
      detailsBtn.setAttribute("aria-expanded", "false");
      detailsBtn.textContent = "Details";
      syncAll();
    }
    detailsBtn.addEventListener("click", function () { if (details.hidden) openDetails(null); else closeDetails(); });

    function draw() {
      grid.textContent = "";
      cards.filter(function (c) { return show === "all" || c.kind === show; })
        .forEach(function (c) { grid.appendChild(cardNode(c, openDetails, syncAll)); });
      filterBtns.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-show") === show ? "true" : "false"); });
      if (!grid.children.length) grid.appendChild(el("p", { cls: "cmn-quiet cmn-empty", text: show === "needs" ? "Nothing waits on you." : "Nothing is being built." }));
      syncAll();
    }
    filterBtns.forEach(function (b) { b.addEventListener("click", function () { show = b.getAttribute("data-show"); draw(); }); });
    redraw = draw;
    draw();

    /* the foot */
    var record = el("button", { cls: "cmn-word", type: "button", id: "cmn-record-word", text: "Read the decision record" });
    record.addEventListener("click", function () { openDetails(null); });
    wrap.appendChild(el("footer", { cls: "cmn-foot" }, [
      el("span", { text: "Every common reference is staging until faculty publish it." }),
      el("span", null, ["Settled decisions stay on file. ", record])
    ]));
    wrap.appendChild(details);
    root.appendChild(page);
    return list;
  }

  function notice(root, text) {
    root.removeAttribute("style");
    root.textContent = "";
    root.appendChild(el("div", { cls: "cmn-page" }, [el("div", { cls: "cmn-wrap" }, [el("h2", { cls: "cmn-title", text: TITLE }), el("p", { cls: "cmn-notice", text: text })])]));
  }

  /* ── reads ── */
  function readJson(url) {
    return fetch(url, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error(url + " answered " + r.status);
      return r.json();
    });
  }
  function readStatus(url) {
    var p = P();
    return p && p.readStatus ? p.readStatus(url) : readJson(url).then(function (j) {
      if (!j || !j.written_at) throw new Error(url + " names no written_at");
      return j;
    });
  }
  /* ── a to-do closes here too (Sam, 2026-11-02: "There is one decision in the queue that doesn't give me a way to
        close it, just links to review."). A run-log call carrying `todo_id` is a to-do Sam marks done
        (program_requirements.js callDone, S527). The Commons read only the run logs, so a to-do he had marked done
        on Program Requirements still read as waiting here, and the band offered a link and nothing else. For a
        signed-in reviewer it now reads the marks (queue_todo_done, authenticated read) and a standing mark answers its
        call with his words; an open to-do offers Mark done in the band, through the same one RPC
        (rpc/queue_todo_done_add, chatbox/supabase_queue_todo_done.sql), which the scheduled session reads first. ── */
  var REST = (window.CPL_SUPABASE_URL || "https://hvuwhnbuahrtptokpqfh.supabase.co") + "/rest/v1";
  function session() {
    var Sx = window.CPL_SESSION;
    if (!Sx || typeof Sx.get !== "function") return null;
    var s = Sx.get();
    return s && s.email && (typeof Sx.isFresh !== "function" || Sx.isFresh(s)) ? s : null;
  }
  /* A reviewer who can save: a fresh session, or one whose token lapsed and can renew (the save renews it first).
     The header reads Signed in through the hour a token lasts and after it; the card had read a lapsed token as signed
     out and offered only the sign-in line (Sam's recording, 2026-11-06). */
  function reviewer() {
    var Sx = window.CPL_SESSION;
    if (!Sx || typeof Sx.get !== "function") return null;
    var s = Sx.get();
    return s && s.email && ((typeof Sx.isFresh !== "function" || Sx.isFresh(s)) || s.refresh_token) ? s : null;
  }
  function sessionHeaders(extra) {
    var Sx = window.CPL_SESSION;
    return Sx && typeof Sx.authHeaders === "function" ? Sx.authHeaders(extra) : (extra || {});
  }
  function projectOf(key, Q) { return (Q && Q.project) || key; }
  /* The marks read behind a reviewer sign-in (queue_todo_done_reviewer_read). A lapsed token renews first: the card had
     read a lapsed token as signed out, so Sam's Monterey mark (saved on CPL Pathways, 19:29Z 2026-11-06) never reached
     the band and the call kept waiting. */
  function readTodoMarks() {
    if (!reviewer()) return Promise.resolve(null);
    var Sx = window.CPL_SESSION;
    var ready = Sx && typeof Sx.ensureFresh === "function" ? Promise.resolve(Sx.ensureFresh()) : Promise.resolve(null);
    return ready.then(function () {
      return fetch(REST + "/queue_todo_done?select=project,todo_id,note,reopen,by_email,at&order=id.desc", { headers: sessionHeaders() });
    }).then(function (r) { return r && r.ok ? r.json() : null; }, function () { return null; });
  }
  /* The newest mark on each to-do wins; a done one answers its call (by, at, words), a reopen leaves it open. */
  function applyTodoMarks(S, marks) {
    if (!Array.isArray(marks)) return;
    var latest = {};
    marks.forEach(function (m) { var k = m.project + "|" + m.todo_id; if (!(k in latest)) latest[k] = m; });
    Object.keys(S).forEach(function (key) {
      var Q = S[key] && S[key].Q;
      (Q && Array.isArray(Q.calls) ? Q.calls : []).forEach(function (c) {
        if (!c.todo_id || answered(c)) return;
        var m = latest[projectOf(key, Q) + "|" + c.todo_id];
        if (m && !m.reopen) c.answer = { by: m.by_email || "", at: String(m.at || "").slice(0, 10),
          words: "Marked done" + (m.note ? ": " + String(m.note).trim() : "."), todo: true };
      });
    });
  }
  function postTodoDone(project, c, note) {
    var Sx = window.CPL_SESSION;
    var ready = Sx && typeof Sx.ensureFresh === "function" ? Promise.resolve(Sx.ensureFresh()) : Promise.resolve(null);
    return ready.then(function () {
      return fetch(REST + "/rpc/queue_todo_done_add", { method: "POST", headers: sessionHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ p_project: project, p_todo_id: c.todo_id, p_note: note || null, p_reopen: false }) });
    }).then(function (r) {
      if (r.ok) return r.json().catch(function () { return {}; });
      var e = new Error("the save answered " + r.status); e.status = r.status; throw e;
    });
  }
  function load() {
    return readJson(STATUS_URL).then(function (data) {
      if (!data || !Array.isArray(data.rows) || !data.written_at) throw new Error(STATUS_URL + " is not the Commons' status file");
      var rows = data.rows.concat(Array.isArray(data.building) ? data.building : []);
      return Promise.all(rows.map(function (r) {
        if (!r.status_file) return { Q: null, error: null };
        return readStatus(r.status_file).then(function (Q) { return { Q: Q, error: null }; },
          function (e) { return { Q: null, error: e && e.message ? e.message : String(e) }; });
      })).then(function (st) {
        var S = {};
        rows.forEach(function (r, i) { S[r.key] = st[i]; });
        return readTodoMarks().then(function (marks) {
          applyTodoMarks(S, marks);
          /* Not a row key: decisions() and the record read it to say whether Mark done's closings are counted. */
          Object.defineProperty(S, "__marksRead", { value: Array.isArray(marks), enumerable: false });
          return { data: data, S: S };
        });
      });
    });
  }

  function boot() {
    ensureCss();
    var root = document.getElementById(ROOT_ID);
    if (!root) return null;
    if (!P()) {
      notice(root, "The Commons' shared module (commons_progress.js) could not be loaded. Reload the tab to try again.");
      return null;
    }
    root.textContent = "Reading the Commons…";
    arrive();
    /* The way back (Sam, 2026-11-21, item 9): commons_front.js places "Back to CPL Commons" on College Data Collection
       and every Commons view, so it loads on any arrival, not only the front page's. */
    need("commons_front.js", "CPL_COMMONS_FRONT").then(function () { if (window.CPL_COMMONS_FRONT && CPL_COMMONS_FRONT.placeBack) CPL_COMMONS_FRONT.placeBack(); });
    if (ASE.on) return showAse(root);
    if (DATA.on) return showData(root);
    if (SUBJ.on) return showSubjects(root);
    if (LISTS.on) return showLists(root);
    if (FRONT.on) return showFront(root);
    if (RECORD.on) return load().then(function (r) {
      renderDecisions(root, r.data, r.S);
      var h = document.getElementById("cmn-rec-h");
      if (h && h.focus) h.focus();
      return r;
    }, function (e) {
      notice(root, "The decision record could not be read (" + (e && e.message ? e.message : e) + "). Reload the tab to try again.");
      return null;
    });
    return load().then(function (r) {
      render(root, r.data, r.S, new Date());
      return Promise.resolve(batchRefresh && batchRefresh()).then(function () { return r; }, function () { return r; });
    }, function (e) {
      notice(root, "The Commons' figures could not be read (" + (e && e.message ? e.message : e) + "). Reload the tab to try again.");
      return null;
    });
  }

  /* ── the look: Malone's CPL/AI look, the one COBI tab in it (Sam, Open Asks Sheet 158 card 2, 2026-11-02).
        Every rule below uses a --cmn token; the tokens themselves are defined once in TOKENS, the light values
        Malone's and the dark ones mapped onto First Light's dark roles, so dark mode invents no color. ── */
  var CSS = [
    // The full width (Sam, 2026-11-01: "Make Catalog Commons use full width as well"): the tab drops COBI's 1400px
    // main column and its own 1080px cap, as the Lists do.
    "#tab-commons .main-container { max-width:none; padding-left:16px; padding-right:16px; }",
    ".cmn-page { font-family:var(--cmn-sans); color:var(--cmn-ink); background:linear-gradient(180deg, var(--cmn-surface) 0, var(--cmn-page) 26rem, var(--cmn-page-end) 100%); margin:0 -16px; padding:32px clamp(16px, 4vw, 48px) 48px; font-size:16px; line-height:1.55; }",
    ".cmn-wrap { display:grid; gap:24px; max-width:1240px; margin:0 auto; }",
    ".cmn-top { display:grid; gap:0; }",
    ".cmn-top-row { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:baseline; gap:8px 24px; }",
    ".cmn-title { margin:0; font-family:var(--cmn-serif); font-weight:700; color:var(--cmn-title); font-size:clamp(2rem, 1.5rem + 1.8vw, 3rem); line-height:1; letter-spacing:-0.03em; }",
    ".cmn-rule { width:66px; height:4px; background:var(--cmn-gold); margin:16px 0 14px; }",
    ".cmn-lede { margin:0; color:var(--cmn-ink-2); font-size:1.1rem; }",
    ".cmn-explain-box { display:grid; gap:4px; justify-items:start; }",
    ".cmn-explain-word { font-size:.82rem; }",
    ".cmn-sub { margin:6px 0 0; color:var(--cmn-muted); font-size:.95rem; max-width:var(--cpl-measure,none); }",
    ".cmn-sub .cmn-note { font-variant-numeric:tabular-nums; }",
    ".cmn-band { background:var(--cmn-surface); border:1px solid var(--cmn-line); border-top:4px solid var(--cmn-gold); border-radius:12px; padding:18px 22px; display:grid; gap:10px; }",
    ".cmn-band-h { margin:0; font-family:var(--cmn-serif); font-size:1.2rem; color:var(--cmn-heading); }",
    ".cmn-band-list { margin:0; padding-left:20px; display:grid; gap:6px; }",
    ".cmn-todo { margin:4px 0 2px; }",
    ".cmn-todo-det > summary { list-style:none; cursor:pointer; display:inline-flex; align-items:center; min-height:24px; color:var(--cmn-link); text-decoration:underline; text-underline-offset:3px; font-weight:600; font-size:.92rem; }",
    ".cmn-todo-det > summary:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; border-radius:3px; }",
    ".cmn-todo-det > summary::-webkit-details-marker { display:none; }",
    ".cmn-todo-note { margin:4px 0; color:var(--cmn-muted); font-size:.88rem; }",
    ".cmn-todo-text { display:block; width:100%; max-width:40rem; box-sizing:border-box; font:inherit; font-size:.92rem; padding:6px 8px; border:1px solid var(--cmn-line); border-radius:6px; background:var(--cmn-surface); color:var(--cmn-ink); }",
    ".cmn-todo-row { margin:6px 0 0; }",
    ".cmn-filter-row { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:baseline; gap:10px 20px; }",
    ".cmn-filters { display:flex; flex-wrap:wrap; align-items:baseline; gap:4px 18px; }",
    ".cmn-filter-label, .cmn-sort-note { color:var(--cmn-muted); font-size:.9rem; margin:0; }",
    "button.cmn-filter[aria-pressed=\"true\"] { color:var(--cmn-heading); font-weight:700; text-decoration-thickness:3px; }",
    ".cmn-grid { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:16px; }",
    ".cmn-queue { background:var(--cmn-surface); border:1px solid var(--cmn-line); border-radius:12px; padding:18px 22px; display:grid; gap:12px; }",
    ".cmn-queue-grid { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:12px; }",
    ".cmn-reason { border:1px solid var(--cmn-line-soft); border-radius:10px; padding:12px 14px; display:grid; gap:6px; align-content:start; min-width:0; }",
    ".cmn-reason-h { margin:0; font-size:.98rem; font-weight:700; color:var(--cmn-heading); }",
    ".cmn-reason-who { margin:0; color:var(--cmn-muted); font-size:.88rem; }",
    ".cmn-reason ul, .cmn-reason ol, .cmn-carried ul { margin:0; padding-left:22px; display:grid; gap:4px; font-size:.92rem; font-variant-numeric:tabular-nums; }",
    ".cmn-reason a, .cmn-carried a { display:inline-block; min-height:24px; line-height:24px; font-weight:700; }",
    ".cmn-queue-ref { color:var(--cmn-ink-2); font-weight:600; }",
    ".cmn-carried { border-top:1px solid var(--cmn-line-soft); padding-top:10px; display:grid; gap:6px; }",
    ".cmn-conf-ref { display:grid; gap:6px; min-width:0; }",
    ".cmn-cbar { display:inline-flex; align-items:center; gap:6px; vertical-align:middle; font-size:.8rem; font-variant-numeric:tabular-nums; color:var(--cmn-ink-2); }",
    ".cmn-cbar-track { display:inline-block; width:64px; height:6px; border-radius:3px; background:var(--cmn-track); border:1px solid var(--cmn-line); overflow:hidden; }",
    ".cmn-cbar-fill { display:block; height:100%; background:var(--cmn-accent); }",
    ".cmn-cbar-n { min-width:2ch; text-align:right; }",
    ".cmn-conf-line { margin:0; color:var(--cmn-ink-2); font-size:.93rem; font-variant-numeric:tabular-nums; }",
    ".cmn-conf-wrap { overflow-x:auto; border:1px solid var(--cmn-line-soft); border-radius:10px; }",
    ".cmn-conf-table { width:100%; border-collapse:collapse; font-size:.9rem; font-variant-numeric:tabular-nums; }",
    ".cmn-conf-table th, .cmn-conf-table td { text-align:left; padding:6px 10px; border-bottom:1px solid var(--cmn-line-soft); color:var(--cmn-ink); }",
    ".cmn-conf-table thead th { font-size:.75rem; letter-spacing:.04em; text-transform:uppercase; color:var(--cmn-muted); font-weight:700; }",
    ".cmn-conf-table tbody th { font-weight:600; }",
    ".cmn-conf-wrap:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; }",
    ".cmn-card { background:var(--cmn-surface); border:1px solid var(--cmn-line); border-radius:12px; padding:20px 22px; display:flex; flex-direction:column; gap:12px; min-width:0; }",
    ".cmn-card-needs { border-top:4px solid var(--cmn-gold); }",
    ".cmn-card-head { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; }",
    ".cmn-card-name { margin:0; font-family:var(--cmn-serif); font-size:1.3rem; line-height:1.2; color:var(--cmn-heading); }",
    ".cmn-card-name a { color:inherit; display:inline-block; min-height:24px; }",
    // WCAG 2.2 target size: a link in a card's name or its words row is at least 24px tall (the a11y pass, S552).
    ".cmn-card-links a, .cmn-acts a, .cmn-band-list a, .cmn-card-ask a { display:inline-block; min-height:24px; line-height:24px; }",
    ".cmn-pill { display:inline-block; white-space:nowrap; padding:3px 10px; border-radius:999px; background:var(--cmn-pill-bg); color:var(--cmn-pill-fg); font-size:.78rem; font-weight:700; }",
    ".cmn-pill-needs { background:var(--cmn-ask-bg); color:var(--cmn-ask-fg); }",
    ".cmn-pill-done { background:var(--cmn-done-bg); color:var(--cmn-done-fg); }",
    ".cmn-next { background:var(--cmn-surface); border:1px solid var(--cmn-line); border-left:4px solid var(--cmn-accent); border-radius:12px; padding:18px 22px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px 24px; }",
    ".cmn-next-text { flex:1 1 320px; display:grid; gap:4px; }",
    ".cmn-kicker { margin:0; font-size:.78rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:var(--cmn-muted); }",
    ".cmn-next-h { margin:0; font-family:var(--cmn-serif); font-size:clamp(1.3rem, 1.1rem + 1vw, 1.7rem); color:var(--cmn-heading); }",
    ".cmn-next-teach, .cmn-next-meta { margin:0; color:var(--cmn-ink-2); }",
    ".cmn-next-meta { color:var(--cmn-muted); font-size:.92rem; }",
    ".cmn-next-done { margin:0 0 4px; color:var(--cmn-ink); font-weight:600; }",
    ".cmn-case-ev > summary { list-style:none; cursor:pointer; display:inline-flex; align-items:center; min-height:24px; color:var(--cmn-link); text-decoration:underline; text-underline-offset:3px; }",
    ".cmn-case-ev > summary::-webkit-details-marker { display:none; }",
    ".cmn-case-ev p, .cmn-case-links { margin:6px 0 0; color:var(--cmn-ink-2); }",
    ".cmn-case-links a { display:inline-block; min-height:24px; line-height:24px; color:var(--cmn-link); }",
    ".cmn-case-choices { display:flex; flex-wrap:wrap; gap:6px 18px; margin-top:8px; }",
    ".cmn-case-choice[aria-pressed=\"true\"] { font-weight:700; color:var(--cmn-heading); text-decoration-thickness:2px; }",
    ".cmn-case-lbl { display:block; margin-top:8px; color:var(--cmn-ink-2); font-size:.92rem; }",
    ".cmn-case-note { width:100%; max-width:var(--cpl-measure,none); box-sizing:border-box; font:inherit; padding:6px 8px; border:1px solid var(--cmn-line); border-radius:8px; background:var(--cmn-surface); color:var(--cmn-ink); }",
    ".cmn-case-acts { display:flex; flex-wrap:wrap; gap:6px 18px; align-items:center; margin-top:6px; }",
    ".cmn-case-acts a { color:var(--cmn-link); min-height:24px; line-height:24px; display:inline-block; }",
    ".cmn-case-save[disabled] { color:var(--cmn-muted); cursor:not-allowed; }",
    ".cmn-case-said, .cmn-case-ruled { margin:4px 0 0; color:var(--cmn-ink); min-height:1em; }",
    ".cmn-process-row { margin:4px 0 0; color:var(--cmn-ink-2); font-size:.92rem; }",
    ".cmn-process[disabled] { color:var(--cmn-muted); cursor:not-allowed; }",
    ".cmn-start { color:var(--cmn-link); font-weight:700; font-size:1.1rem; text-decoration:underline; text-underline-offset:3px; display:inline-block; min-height:24px; line-height:24px; }",
    ".cmn-fold > summary { list-style:none; }",
    ".cmn-fold > summary::-webkit-details-marker { display:none; }",
    ".cmn-fold > summary { cursor:pointer; color:var(--cmn-link); text-decoration:underline; text-underline-offset:3px; min-height:24px; line-height:24px; }",
    ".cmn-fold[open] > summary { margin-bottom:12px; }",
    ".cmn-card-what { margin:0; color:var(--cmn-muted); font-size:.92rem; line-height:1.45; }",
    ".cmn-card-figure { display:grid; gap:6px; }",
    ".cmn-card-n { margin:0; font-size:.95rem; color:var(--cmn-ink-2); font-variant-numeric:tabular-nums; }",
    ".cmn-card-big { font-family:var(--cmn-serif); font-size:1.9rem; font-weight:700; color:var(--cmn-title); letter-spacing:-0.02em; }",
    ".cmn-card-meter { height:8px; border-radius:999px; background:var(--cmn-track); max-width:none; }",
    ".cmn-card-meter i { border-radius:999px; background:var(--cmn-accent); }",
    ".cmn-card-lines { border-top:1px solid var(--cmn-line-soft); padding-top:12px; display:grid; gap:8px; font-size:.9rem; }",
    ".cmn-card-lines p { margin:0; overflow-wrap:anywhere; }",
    ".cmn-card-label { font-weight:700; color:var(--cmn-heading); }",
    ".cmn-card-label-ask { color:var(--cmn-ask-label); }",
    ".cmn-card-links { margin-top:auto; display:flex; flex-wrap:wrap; gap:6px 18px; font-size:.9rem; }",
    ".cmn-foot { border-top:1px solid var(--cmn-line); padding-top:16px; display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px 24px; color:var(--cmn-muted); font-size:.88rem; }",
    ".cmn-details { display:grid; gap:18px; border-top:1px solid var(--cmn-line); padding-top:24px; }",
    ".cmn-details[hidden] { display:none; }",
    /* The decision record (issue 3566): the decisions waiting, then the ones made, each once. */
    ".cmn-rec-sec { display:grid; gap:8px; }",
    ".cmn-rec-sec h3 { margin:0; font-family:var(--cmn-serif); font-size:1.2rem; color:var(--cmn-heading); }",
    ".cmn-rec-list { list-style:none; margin:0; padding:0; display:grid; gap:10px; }",
    ".cmn-rec-list li { background:var(--cmn-surface); border:1px solid var(--cmn-line); border-radius:10px; padding:12px 16px; display:grid; gap:4px; min-width:0; overflow-wrap:anywhere; }",
    ".cmn-rec-list p { margin:0; }",
    ".cmn-rec-t { color:var(--cmn-heading); font-weight:600; }",
    ".cmn-rec-why { color:var(--cmn-ink-2); font-size:.92rem; max-width:var(--cpl-measure,none); }",
    ".cmn-rec a { display:inline-block; min-height:24px; line-height:24px; }",
    ".cmn-rec-h:focus, #cmn-rec-h:focus { outline:none; }",
    ".cmn-empty { margin:0; }",
    ".cmn-waiting .cmn-state { font-weight:700; }",
    ".cmn-waiting .cmn-zero { color:var(--hunter); }",
    ".cmn-done-h { margin:10px 0 4px; font-size:.78rem; font-weight:700; color:var(--cmn-heading); }",
    /* Every list in a Details cell is a grid with one shrinking column, so a completed sheet's line cuts with its
       ellipsis instead of widening the cell past the Last run column and the card (Sam's recording, 2026-11-06). */
    ".cmn-done { list-style:none; padding:0; margin:0; grid-template-columns:minmax(0, 1fr); }",
    ".cmn-cell { grid-template-columns:minmax(0, 1fr); }",
    ".cmn-done li, .cmn-done details, .cmn-done summary { min-width:0; }",
    ".cmn-done li { margin:0 0 2px; }",
    ".cmn-done summary { list-style:none; cursor:pointer; min-height:24px; display:flex; align-items:center; }",
    ".cmn-done summary::-webkit-details-marker { display:none; }",
    ".cmn-done-line { display:block; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; min-width:0; flex:1 1 auto; }",
    ".cmn-done summary:hover .cmn-done-line { text-decoration:underline; text-underline-offset:2px; }",
    ".cmn-done summary:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:2px; border-radius:2px; }",
    ".cmn-done details[open] .cmn-done-line { white-space:normal; }",
    ".cmn-done-body { margin:0 0 4px; }",
    ".cmn-bar { display:flex; gap:18px; flex-wrap:wrap; align-items:baseline; border-bottom:1px solid var(--cmn-line); padding-bottom:10px; }",
    ".cmn-bar .cmn-note { flex:1 1 240px; font-size:.9rem; color:var(--cmn-muted); font-variant-numeric:tabular-nums; }",
    ".cmn-notice { margin:0; color:var(--cmn-ink); }",
    "button.cmn-word { all:unset; cursor:pointer; min-height:24px; color:var(--cmn-link); text-decoration:underline; text-underline-offset:3px; font-weight:600; font-size:.92rem; font-family:inherit; }",
    "button.cmn-word:hover, .cmn-wrap a:hover { color:var(--cmn-heading); }",
    "button.cmn-word:focus-visible, .cmn-wrap a:focus-visible, .cmn-ref h3:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:3px; border-radius:2px; }",
    "button.cmn-word[disabled] { color:var(--cmn-muted); text-decoration:none; cursor:default; }",
    ".cmn-list { display:grid; gap:14px; list-style:none; margin:0; padding:0; }",
    ".cmn-ref { background:var(--cmn-surface); border:1px solid var(--cmn-line); border-radius:12px; padding:16px 18px; display:grid; gap:14px; min-width:0; }",
    ".cmn-head { display:flex; flex-wrap:wrap; gap:6px 16px; align-items:baseline; }",
    ".cmn-pos { font-variant-numeric:tabular-nums; color:var(--cmn-muted); font-weight:600; min-width:1.4em; }",
    ".cmn-head h3 { flex:1 1 240px; margin:0; font-family:var(--cmn-serif); font-size:1.25rem; color:var(--cmn-heading); }",
    ".cmn-acts { display:flex; gap:16px; flex-wrap:wrap; font-size:.92rem; }",
    ".cmn-wrap a { color:var(--cmn-link); text-underline-offset:3px; }",
    ".cmn-pair { display:grid; gap:6px; }",
    ".cmn-n { margin:0; font-size:clamp(1.3rem, 2.6vw, 1.7rem); font-family:var(--cmn-serif); color:var(--cmn-title); font-variant-numeric:tabular-nums; line-height:1.15; }",
    ".cmn-n small { font-size:.95rem; color:var(--cmn-muted); font-weight:400; font-family:var(--cmn-sans); }",
    ".cmn-n .cmn-big { font-weight:700; }",
    ".cmn-unread { color:var(--mustard-text); font-weight:600; }",
    ".cmn-why { color:var(--cmn-muted); font-size:.85rem; font-family:var(--cmn-sans); }",
    ".cmn-meter { height:6px; border-radius:3px; background:var(--cmn-track); overflow:hidden; max-width:520px; }",
    ".cmn-meter i { display:block; height:100%; background:var(--cmn-accent); }",
    ".cmn-tests { margin:0; display:flex; gap:6px; flex-wrap:wrap; }",
    ".cmn-test { display:inline-block; font-size:.8rem; padding:1px 8px; border-radius:10px; background:var(--cmn-pill-bg); color:var(--cmn-pill-fg); }",
    ".cmn-detail { display:grid; gap:14px; }",
    ".cmn-detail[hidden] { display:none; }",
    /* The card collapse (Sam, 2026-12-06, 8:51 AM PT): a collapsed first-view card is its title, its key count and
       Expand; a collapsed row is its title, its count line, Expand and the order's Move up / Move down, its links hidden. */
    ".cmn-card-collapsed { gap:6px; align-self:start; }",
    ".cmn-card-collapsed .cmn-pill, .cmn-card-collapsed .cmn-card-what, .cmn-card-collapsed .cmn-card-meter, .cmn-card-collapsed .cmn-card-lines, .cmn-card-collapsed .cmn-card-links, .cmn-card-collapsed .cmn-why { display:none !important; }",
    ".cmn-collapsed .cmn-acts > :not(button), .cmn-collapsed .cmn-meter, .cmn-collapsed .cmn-tests, .cmn-collapsed .cmn-pair > .cmn-n ~ .cmn-n { display:none !important; }",
    ".cmn-top-acts { display:inline-flex; flex-wrap:wrap; gap:4px 16px; align-items:center; }",
    ".cmn-wrap button.cmn-cardfold, .cmn-wrap button.cmn-all, .cmn-wrap button.cmn-fold { display:inline-flex; align-items:center; justify-content:center; box-sizing:border-box; min-height:44px; min-width:44px; padding:0 6px; }",
    ".cmn-wrap button.cmn-all { font-weight:400; font-size:1rem; }",
    "@media print { .cmn-card, .cmn-ref { break-inside:avoid; } .cmn-card-head, .cmn-head { break-after:avoid; } }",
    ".cmn-cells { display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:14px 18px; border-top:1px solid var(--cmn-line-soft); padding-top:12px; }",
    ".cmn-cell { display:grid; gap:6px; min-width:0; align-content:start; }",
    ".cmn-cell h4 { margin:0; font-size:.8rem; font-weight:700; letter-spacing:.04em; text-transform:uppercase; color:var(--cmn-muted); }",
    ".cmn-cell ul { margin:0; padding:0; list-style:none; display:grid; gap:5px; }",
    ".cmn-cell li, .cmn-cell p { margin:0; font-size:.93rem; overflow-wrap:anywhere; color:var(--cmn-ink); }",
    ".cmn-count { font-variant-numeric:tabular-nums; font-weight:600; }",
    ".cmn-owner, .cmn-quiet { color:var(--cmn-muted); }",
    ".cmn-stamp { display:grid; gap:4px; font-size:.9rem; }",
    ".cmn-age { color:var(--cmn-muted); }",
    ".cmn-next { font-size:.9rem; }",
    ".cmn-state { display:inline-block; font-size:.8rem; padding:1px 8px; border-radius:10px; background:var(--cmn-pill-bg); color:var(--cmn-pill-fg); }",
    ".cmn-state-ok { background:var(--cpl-green-soft); color:var(--success-text); }",
    ".cmn-state-stale, .cmn-state-open { background:var(--cmn-ask-bg); color:var(--cmn-ask-fg); }",
    ".cmn-state-unread { background:var(--surface-muted); color:var(--danger-text); }",
    "@media (prefers-reduced-motion: no-preference) { .cmn-ref h3 { scroll-margin-top:16px; } }",
    "@media (max-width: 1040px) { .cmn-grid { grid-template-columns:repeat(2, minmax(0, 1fr)); } }",
    "@media (max-width: 900px) { .cmn-cells { grid-template-columns:repeat(2, minmax(0, 1fr)); } }",
    "@media (max-width: 620px) { .cmn-queue-grid { grid-template-columns:minmax(0, 1fr); } .cmn-queue { padding:16px; } }",
    "@media (max-width: 620px) { .cmn-grid { grid-template-columns:minmax(0, 1fr); } .cmn-page { margin:0; padding-left:16px; padding-right:16px; } }",
    "@media (max-width: 560px) { .cmn-cells { grid-template-columns:minmax(0, 1fr); } .cmn-ref { padding:14px; } .cmn-card { padding:16px; } }"
  ].join("\n");
  /* The tab's tokens: Malone's CPL/AI palette in the light theme (the public library page's values), and in the dark
     theme every role mapped onto a First Light dark token, so no color is invented there (Rule 4 holds: the dark
     roles live in both HTMLs' :root). */
  var TOKENS = [
    "#tab-commons { --cmn-page:#F5FAFF; --cmn-page-end:#EEF6FB; --cmn-surface:#FFFFFF; --cmn-ink:#17243B; --cmn-ink-2:#3E4C61; --cmn-muted:#58677D; --cmn-heading:#082B61; --cmn-title:#072C66; --cmn-link:#0D5BC6; --cmn-accent:#1671D9; --cmn-gold:#F4B300; --cmn-line:#D9E4EF; --cmn-line-soft:#E8EEF5; --cmn-track:#E3ECF5; --cmn-pill-bg:#EAF4FE; --cmn-head-bg:#E6EEF7; --cmn-pill-fg:#355A80; --cmn-ask-bg:#FFF4D6; --cmn-ask-fg:#5C4000; --cmn-ask-label:#5C4000; --cmn-done-bg:#E3F4EA; --cmn-done-fg:#1E5B37; --cmn-dialog:#FFFFFF; --cmn-serif:Georgia,'Times New Roman',serif; --cmn-sans:Inter,ui-sans-serif,system-ui,sans-serif; }",
    ":root[data-theme=\"dark\"] #tab-commons { --cmn-page:var(--surface-muted); --cmn-page-end:var(--surface-muted); --cmn-surface:var(--surface); --cmn-ink:var(--text-body); --cmn-ink-2:var(--text-body); --cmn-muted:var(--text-muted); --cmn-heading:var(--text-strong); --cmn-title:var(--text-strong); --cmn-link:var(--cobalt); --cmn-accent:var(--cobalt); --cmn-gold:var(--gold-accent); --cmn-line:var(--border); --cmn-line-soft:var(--border); --cmn-track:var(--surface-muted); --cmn-pill-bg:var(--surface-muted); --cmn-head-bg:var(--lib-head-bg); --cmn-pill-fg:var(--text-body); --cmn-ask-bg:var(--mustard-fill); --cmn-ask-fg:var(--on-mustard); --cmn-ask-label:var(--mustard-text); --cmn-done-bg:var(--surface-muted); --cmn-done-fg:var(--text-strong); --cmn-dialog:var(--surface-opaque); }",
    "@media (prefers-color-scheme: dark) { :root:not([data-theme=\"light\"]) #tab-commons { --cmn-page:var(--surface-muted); --cmn-page-end:var(--surface-muted); --cmn-surface:var(--surface); --cmn-ink:var(--text-body); --cmn-ink-2:var(--text-body); --cmn-muted:var(--text-muted); --cmn-heading:var(--text-strong); --cmn-title:var(--text-strong); --cmn-link:var(--cobalt); --cmn-accent:var(--cobalt); --cmn-gold:var(--gold-accent); --cmn-line:var(--border); --cmn-line-soft:var(--border); --cmn-track:var(--surface-muted); --cmn-pill-bg:var(--surface-muted); --cmn-head-bg:var(--lib-head-bg); --cmn-pill-fg:var(--text-body); --cmn-ask-bg:var(--mustard-fill); --cmn-ask-fg:var(--on-mustard); --cmn-ask-label:var(--mustard-text); --cmn-done-bg:var(--surface-muted); --cmn-done-fg:var(--text-strong); --cmn-dialog:var(--surface-opaque); } }"
  ].join("\n");
  var FONT_HREF = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap";
  function ensureCss() {
    if (document.getElementById("cmn-css")) return;
    document.head.appendChild(el("style", { id: "cmn-tokens", text: TOKENS }));
    document.head.appendChild(el("style", { id: "cmn-css", text: CSS }));
    if (!document.getElementById("cmn-font")) document.head.appendChild(el("link", { id: "cmn-font", rel: "stylesheet", href: FONT_HREF }));
  }

  /* The one confidence indicator (Sam, S722, 2026-11-24: "lets start to regularize our use of confidence indicators. I
     think a simple bar from 0-100 is the most recognizable and quickly understood indicator--better that high, medium,
     low or others"). A value from 0 to 1 draws a bar on a 0-100 track with its number beside it; a missing value draws
     nothing. The number is the word, so color never carries it alone. */
  function confBar(v, about) {
    if (v == null || isNaN(v)) return null;
    var n = Math.max(0, Math.min(100, Math.round(Number(v) * 100 + 1e-9)));
    var bar = el("span", { cls: "cmn-cbar", role: "img", "aria-label": (about ? about + ": " : "") + "confidence " + n + " of 100", "data-conf": String(n) }, [
      el("span", { cls: "cmn-cbar-track", "aria-hidden": "true" }, [el("span", { cls: "cmn-cbar-fill" })]),
      el("span", { cls: "cmn-cbar-n", "aria-hidden": "true", text: String(n) })]);
    bar.querySelector(".cmn-cbar-fill").style.width = n + "%";
    return bar;
  }
  window.CPL_COMMONS = {
    boot: boot, render: render, load: load, ensureCss: ensureCss, cardModel: cardModel, sortCards: sortCards,
    machineState: machineState, sessionState: sessionState, cadenceWords: cadenceWords, fmt: fmt,
    queueSection: queueSection, REASONS: REASONS, confidenceSection: confidenceSection, nextBatchSection: nextBatchSection, batchSection: batchSection, caseSection: caseSection, saveRuling: saveRuling, runProcessor: runProcessor, PROCESS: PROCESS, batchList: batchList, countDecided: countDecided, BATCH: BATCH,
    ROOT_ID: ROOT_ID, STATUS_URL: STATUS_URL, ORDER_KEY: ORDER_KEY, FOLD_KEY: FOLD_KEY, FRONT_FOLD_KEY: FRONT_FOLD_KEY, showFront: showFront, CSS: CSS, TOKENS: TOKENS, CARDS: CARDS, TITLE: TITLE,
    decisions: decisions, renderDecisions: renderDecisions, FIRST: FIRST, confBar: confBar, safeHref: safeHref,
    barOf: barOf, collectToBar: collectToBar
  };
})();
