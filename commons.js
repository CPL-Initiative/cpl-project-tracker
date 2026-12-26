// commons.js: the CPL Commons tab. It reads the address and opens the view that answers it: College Collections, the one Commons view
// (commons_canonical_lists.js), for #commons and #commons/lists/...; the Collect bar or a course's panel over it (commons_front.js); and the
// three views with an address of their own, College Data Collection (#collect), the Subjects list (#commons/subjects, until item 14 of
// docs/reference/commons_views_retirement_plan.md) and the decision record (#commons/details/decisions), which this file draws.
//
// What it reads: kb/status/commons.json, written daily by kb/_build_commons_status.py, and each project's run log
// (kb/status/<project>.json), whose calls are the decision record. A figure the builder could not read is null in the file and reads "Could
// not be read", never a zero (the S343 rule). Loaded by the tab's boot block after commons_progress.js (both HTMLs, Rule 4). Tokens only,
// words for every control, no glyphs. Lane: docs/reference/lanes/commons.md.
(function () {
  "use strict";

  var ROOT_ID = "commons-root";
  var STATUS_URL = "kb/status/commons.json";
  var TITLE = "CPL Commons";

  /* Each common reference by the status file's row key, as the decision record names it, in the order its calls are listed. */
  var NAMES = { requirements: "Common Programs", subjects: "Common Subjects", exhibit: "Common Exhibits", cr: "Common Credit Recommendations", course: "Common Courses",
    credentials: "Common Credentials", outcomes: "Common Outcomes", skills: "Common Skills" };
  var ORDER = Object.keys(NAMES);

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

  /* ── the row ── */
  function openLink(href, text, cls) {
    if (!href) return el("span", { cls: cls, text: text });
    var a = el("a", { href: href, cls: cls, text: text });
    if (/^https:\/\//.test(href)) { a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener"); }
    return a;
  }
  function answered(c) { return !!(c.answer && c.answer.words); }
  /* ── the decisions: one list, read by the Priority List build and by the decision record (#3566) ──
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
      var name = NAMES[r.key] || r.title || r.key, Q = S && S[r.key] ? S[r.key].Q : null;
      (Q && Array.isArray(Q.calls) ? Q.calls : []).forEach(function (c, i) {
        if (!c || !c.title) return;
        var item = { key: r.key, name: name, call: c, title: c.title, href: callHref(c), rank: ORDER.indexOf(r.key) * 1000 + i };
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
    wrap.appendChild(el("p", { cls: "cmn-sub" }, [openLink("#commons", "CPL Commons", null)]));
    root.appendChild(el("div", { cls: "cmn-page" }, [wrap]));
    return D;
  }

  /* The view a sign-in link returns to (cpl_session.js viewAddress); the address arrival() below opens. */
  if (window.CPL_SESSION && CPL_SESSION.viewAddress) CPL_SESSION.viewAddress("commons", function () {
    if (SUBJ.on) return window.CPL_COMMONS_SUBJECTS ? CPL_COMMONS_SUBJECTS.address() : "commons/subjects";
    if (LISTS.on) return overAddress() || listsAddress();
    /* The collection view's address is #collect/...; inside the tab it reads commons/collect/..., which arrive() opens. */
    if (DATA.on) return "commons/" + (window.CPL_COMMONS_DATA ? CPL_COMMONS_DATA.address() : "collect");
    if (RECORD.on) return RECORD.id ? "commons/details/decisions/" + RECORD.id : "commons/details/decisions";
    return "commons";
  });
  /* An arrival is read on a visit: the first, one after another tab, or a new address. The header's unlock
     re-fires cpl-tab-activated for the open tab; that is no visit, so a view switched to since stays. */
  var away = true, seenHash = null;
  /* The Subjects list (S694; Sam, 2026-11-20: "don't we need a commons card for subjects to house the common subjects
     and local subject titles we'll be establishing from catalog data?"): #commons/subjects, #commons/subjects/<college
     slug> and #commons/subjects/disagree open it; commons_subjects.js draws it from kb/status/local_subject_titles.json. */
  var SUBJ = { on: false, view: "" };
  /* College Collections, the one Commons view (Sam, 2026-12-25): #commons, and #commons/lists[/<list>[/...]] for a list, a job or a
     filter. Its lists open with the team phrase or a magic link (commons_canonical_lists.js). */
  var LISTS = { on: true, tab: "subjects" };
  /* A part of an address as the words it names ("ASE%20A5" is ASE A5). */
  function plain(x) { try { return decodeURIComponent(x); } catch (e) { return x; } }
  function listsAddress() { return window.CPL_CANONICAL_LISTS ? CPL_CANONICAL_LISTS.address() : "commons/lists"; }
  /* What an address opens over it, the lists left as they are: the Collect bar at the foot of the page
     (#commons/bar/<tab>[/<sub>][/college/<slug>]) or a course's hand-over panel beside it (#commons/course/<control number>). Both are
     commons_front.js's own (over()); each reports where it goes, and Close goes back to the list's address. */
  var OVER = { bar: "", course: "", host: null, fresh: false };
  function overAddress() { return OVER.course ? "commons/course/" + OVER.course : OVER.bar; }
  function showOver(root) {
    /* A link pressed on the page still has the focus: the bar it opens takes it, and Close gives it back. */
    var F = window.CPL_COMMONS_FRONT, link = document.activeElement, pressed = !!link && link.tagName === "A" && link.getAttribute("href") === location.hash;
    if (!OVER.bar && !OVER.course) {   /* the address left them: browser Back, or a list opened by its own link */
      if (F && OVER.host) { F.barArrive(null); F.closeCourse(); }
      return Promise.resolve(null);
    }
    /* Beside the lists, never inside them: the lists draw their whole box again on every press. The box takes no room of its own, so the bar
       stands at the foot of the window over the whole page. */
    if (!OVER.host || !document.documentElement.contains(OVER.host)) { OVER.host = el("div", { id: "cmn-over", cls: "cmf" }); OVER.host.style.display = "contents"; root.parentNode.insertBefore(OVER.host, root.nextSibling); }
    function seen() { seenHash = String(location.hash || ""); }
    return overFiles().then(load).then(function (r) {
      F = window.CPL_COMMONS_FRONT;
      if (!F || !LISTS.on) return null;
      var fresh = OVER.fresh; OVER.fresh = false;
      return F.over(r.data, { host: OVER.host, fresh: fresh, focus: pressed, address: listsAddress, bar: barOf(OVER.bar), onBar: function (h) { OVER.bar = h || ""; seen(); },
        course: OVER.course, onCourse: function (k) { OVER.course = k || ""; seen(); } });
    }).then(null, function (e) {
      notice(OVER.host, "The Collect figures could not be read (" + (e && e.message ? e.message : e) + "). Reload the tab to try again.");
      return null;
    });
  }
  function showLists(root) {
    function go() {
      if (!window.CPL_CANONICAL_LISTS) { notice(root, "College Collections (commons_canonical_lists.js) could not be loaded. Reload the tab to try again."); return null; }
      return CPL_CANONICAL_LISTS.boot(root, LISTS.tab, { noted: function (h) {
        seenHash = h;
        var rest = String(h || "").replace(/^#/, "");
        if (rest.indexOf("commons/lists/") === 0) LISTS.tab = rest.slice("commons/lists/".length).split("/").map(plain).join("/");   /* read as arrive() reads it, so a sign-in opens the same words */
      } });
    }
    if (window.CPL_CANONICAL_LISTS || !(window.CPL_TABS && CPL_TABS.loadScript)) return Promise.resolve(go());
    /* The job table first: the lists page reads an address's job from it (commons_jobs.js). Then Refresh, whose button is left out when
       its file does not load. */
    return need("commons_jobs.js", "CPL_COMMONS_JOBS").then(function () { return need("commons_refresh.js", "CPL_COMMONS_REFRESH"); })
      .then(function () { return need("commons_canonical_lists.js", "CPL_CANONICAL_LISTS"); }).then(go);
  }
  /* A rebuild published newer files: the open bar draws from them now, a closed one at its next opening. A course's panel may hold a note
     someone is typing, so it stays as it is. */
  function againOver() {
    OVER.fresh = true;
    if (OVER.bar && !OVER.course) showOver(document.getElementById(ROOT_ID));
  }
  function showSubjects(root) {
    function go() {
      if (!window.CPL_COMMONS_SUBJECTS) { notice(root, "The Subjects list (commons_subjects.js) could not be loaded. Reload the tab to try again."); return null; }
      return CPL_COMMONS_SUBJECTS.boot(root, SUBJ.view, { noted: function (h) { seenHash = h; } });
    }
    if (!(window.CPL_TABS && CPL_TABS.loadScript) || window.CPL_COMMONS_SUBJECTS && window.CPL_COMMONS_RULINGS) return Promise.resolve(go());
    /* The rulings' marks first (commons_front.js, which reads the job table): on a cold load the lists of held codes and statewide codes
       drew without them (COBIx on #5507). */
    return need("commons_jobs.js", "CPL_COMMONS_JOBS").then(function () { return need("commons_front.js", "CPL_COMMONS_RULINGS"); })
      .then(function () { return need("commons_subjects.js", "CPL_COMMONS_SUBJECTS"); }).then(go);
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
  /* The decision record (#3566, design decision 2): #commons/details/decisions, and
     #commons/details/decisions/<id> for one case (Wave 1 item 5). */
  var RECORD = { on: false, id: "" };
  function need(src, name) {
    if (window[name] || !(window.CPL_TABS && CPL_TABS.loadScript)) return Promise.resolve();
    return new Promise(function (res) { CPL_TABS.loadScript(src, name, function () { res(); }); });
  }
  /* What the Collect bar and a course's panel need, in order: the program-records figure and College Data Collection's own filters, so the
     bar counts exactly what its links open (#3566; Sam, 2026-11-21, item 8), and the hand-over module, which draws the panel. */
  function overFiles() {
    return [["commons_program_records.js", "CPL_PROGRAM_RECORDS"], ["commons_jobs.js", "CPL_COMMONS_JOBS"], ["commons_front.js", "CPL_COMMONS_FRONT"],
      ["commons_handover.js", "CPL_HANDOVER"], ["commons_data.js", "CPL_COMMONS_DATA"]].reduce(function (p, f) { return p.then(function () { return need(f[0], f[1]); }); }, Promise.resolve());
  }
  window.addEventListener("cpl-tab-activated", function (e) { if (e && e.detail && e.detail.tab !== "commons") away = true; });
  /* "commons/bar/<tab>[/<sub>][/college/<slug>[/<tail>]]" as { tab, sub, college, tail }; null for any other address.
     sub is a College Data Collection filter (the Colleges tab) or view (the More tab); tail is what a college's side
     panel shows (a pane or a cause). */
  function barOf(h) {
    var m = /^#?commons\/bar\/([a-z]+)((?:\/[^/]+)*)\/?$/.exec(String(h || ""));
    if (!m) return null;
    var p = m[2].split("/").filter(Boolean).map(plain), i = p.indexOf("college");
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
  /* Wave 1 item 6: retired Commons hashes land on the surviving view. The decision record is kept. */
  function retiredCommonsTo(a) {
    if (!a || !a.length) return null;
    if (a[0] === "details" && a[1] === "decisions") return null;
    if (a[0] === "details" || a[0] === "needs" || a[0] === "build") return "commons";
    if (a[0] === "case" && a[1]) return "commons/details/decisions/" + a.slice(1).map(encodeURIComponent).join("/");
    /* Wave 2 item 8 (S859): the ASE view is folded into the Credentials list, which opens on the words the address names. */
    if (a[0] === "ase") return "commons/lists/credentials/" + encodeURIComponent(a.slice(1).join("/") || "Automotive Service Excellence");
    return null;
  }
  function arrive() {
    var h = String(location.hash || ""), visit = away || h !== seenHash;
    away = false; seenHash = h;
    if (!visit) return false;
    /* Without the keeper (a bare load), the address is read here the way cpl_session.js arrival() reads it. */
    var a = window.CPL_SESSION && CPL_SESSION.arrival ? CPL_SESSION.arrival("commons")
      : /^#commons\//.test(h) ? h.slice(9).split("/").map(plain) : null;
    /* The collection view (#3533): #collect[/...] (the tab router folds it into this tab), and commons/collect[/...],
       the form a sign-in link returns to. An old #commons/data[/...] link was already rewritten to #collect by tabs.js. */
    var cm = h.replace(/^#/, "").match(/^(?:commons\/)?collect(?:\/(.*))?$/);
    /* College Data Collection lives in the Commons bottom bar now: the old address opens the same view there. Where the
       bar cannot load (no commons_front.js and no loader), the page itself still draws, so a view never fails. */
    if ((cm || (a && a[0] === "data")) && (window.CPL_COMMONS_FRONT || (window.CPL_TABS && CPL_TABS.loadScript))) {
      var to = collectToBar(cm ? cm[1] || "" : a.slice(1).join("/"));
      try { if (window.history && history.replaceState) history.replaceState(null, "", "#" + to); } catch (e) { /* the view still opens */ }
      h = "#" + to; seenHash = h; cm = null;
      a = to.split("/").slice(1);
    }
    var retired = retiredCommonsTo(a);
    if (retired) {
      try { if (window.history && history.replaceState) history.replaceState(null, "", "#" + retired); } catch (e) { /* the view still opens */ }
      h = "#" + retired; seenHash = h;
      a = retired === "commons" ? null : retired.split("/").slice(1).map(decodeURIComponent);
    }
    DATA.on = !!cm || !!(a && a[0] === "data");
    SUBJ.on = !cm && !!(a && a[0] === "subjects");
    RECORD.on = !!(a && a[0] === "details" && a[1] === "decisions");
    RECORD.id = RECORD.on && a[2] ? a.slice(2).join("/") : "";
    LISTS.on = !DATA.on && !SUBJ.on && !RECORD.on;   /* College Collections, for every other address */
    OVER.bar = LISTS.on && a && a[0] === "bar" ? "commons/bar/" + a.slice(1).map(encodeURIComponent).join("/") : "";
    OVER.course = LISTS.on && a && a[0] === "course" ? String(a[1] || "") : "";
    if (SUBJ.on) { SUBJ.view = a.slice(1).join("/"); return true; }
    /* The bar and the panel leave the list as it was; every other address names one, or opens the first. */
    if (LISTS.on) { if (!overAddress()) LISTS.tab = (a && a[0] === "lists" ? a.slice(1).join("/") : "") || "subjects"; return true; }
    if (DATA.on) { DATA.filter = cm ? cm[1] || "" : a.slice(1).join("/"); return true; }   // a filter, a college (college/<slug>) or both
    return true;   // the decision record
  }
  /* The keeper announces a renewed or new sign-in (cpl_session.js): read again, so the done marks behind the reviewer
     sign-in reach the band without a reload (Sam, 2026-11-06: the lapsed-token fix "must not have worked for all
     surfaces"). Only once the tab has drawn. */
  var reboot = null;
  window.addEventListener("cpl-session-changed", function () {
    var root = document.getElementById(ROOT_ID);
    if (reboot || !root) return;
    /* The lists hear it themselves and keep the job, the filter and the words in hand; what stands open over them is read again here. */
    if (LISTS.on && window.CPL_CANONICAL_LISTS) { showOver(root); return; }
    DATA.keep = DATA.on;
    reboot = Promise.resolve(boot()).then(function () { reboot = null; DATA.keep = false; }, function () { reboot = null; DATA.keep = false; });
  });
  /* boot() runs once; a later visit reads the address again, and draws the view it names. */
  window.addEventListener("cpl-tab-activated", function (e) {
    if (!(e && e.detail && e.detail.tab === "commons")) return;
    var wasRecord = RECORD.on, wasLists = LISTS.on, root = document.getElementById(ROOT_ID);
    var named = arrive();
    if (DATA.on) { if (named) showData(root); return; }
    if (SUBJ.on) { if (named) showSubjects(root); return; }
    if (LISTS.on) {
      if (!named) return;
      if (!wasLists || !overAddress()) showLists(root);
      showOver(root);
      return;
    }
    if (wasLists) showOver(root);   /* another Commons view: nothing stays open over it */
    if (!wasRecord) boot();
  });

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
    /* The way back (Sam, 2026-11-21, item 9) is commons_back.js, which the page loads itself. commons_front.js loads when the Collect
       bar, a course's panel or an older view asks for it, never on a plain arrival (COBIx, 2026-12-26). */
    if (window.CPL_COMMONS_BACK && CPL_COMMONS_BACK.place) CPL_COMMONS_BACK.place();
    if (DATA.on) return showData(root);
    if (SUBJ.on) return showSubjects(root);
    if (LISTS.on) { var drawn = showLists(root); showOver(root); return drawn; }
    return load().then(function (r) {
      renderDecisions(root, r.data, r.S);
      var h = document.getElementById("cmn-rec-h");
      if (h && h.focus) h.focus();
      return r;
    }, function (e) {
      notice(root, "The decision record could not be read (" + (e && e.message ? e.message : e) + "). Reload the tab to try again.");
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
    ".cmn-sub { margin:6px 0 0; color:var(--cmn-muted); font-size:.95rem; max-width:var(--cpl-measure,none); }",
    ".cmn-cbar { display:inline-flex; align-items:center; gap:6px; vertical-align:middle; font-size:.8rem; font-variant-numeric:tabular-nums; color:var(--cmn-ink-2); }",
    ".cmn-cbar-track { display:inline-block; width:64px; height:6px; border-radius:3px; background:var(--cmn-track); border:1px solid var(--cmn-line); overflow:hidden; }",
    ".cmn-cbar-fill { display:block; height:100%; background:var(--cmn-accent); }",
    ".cmn-cbar-n { min-width:2ch; text-align:right; }",
    // WCAG 2.2 target size: a link in a card's name or its words row is at least 24px tall (the a11y pass, S552).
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
    /* Every list in a Details cell is a grid with one shrinking column, so a completed sheet's line cuts with its
       ellipsis instead of widening the cell past the Last run column and the card (Sam's recording, 2026-11-06). */
    ".cmn-notice { margin:0; color:var(--cmn-ink); }",
    "button.cmn-word { all:unset; cursor:pointer; min-height:24px; color:var(--cmn-link); text-decoration:underline; text-underline-offset:3px; font-weight:600; font-size:.92rem; font-family:inherit; }",
    "button.cmn-word:hover, .cmn-wrap a:hover { color:var(--cmn-heading); }",
    "button.cmn-word:focus-visible, .cmn-wrap a:focus-visible { outline:2px solid var(--cmn-accent); outline-offset:3px; border-radius:2px; }",
    "button.cmn-word[disabled] { color:var(--cmn-muted); text-decoration:none; cursor:default; }",
    ".cmn-wrap a { color:var(--cmn-link); text-underline-offset:3px; }",
    /* The card collapse (Sam, 2026-12-06, 8:51 AM PT): a collapsed first-view card is its title, its key count and
       Expand; a collapsed row is its title, its count line, Expand and the order's Move up / Move down, its links hidden. */
    ".cmn-quiet { color:var(--cmn-muted); }",
    "@media (max-width: 620px) { .cmn-page { margin:0; padding-left:16px; padding-right:16px; } }",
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
    boot: boot, again: againOver, load: load, ensureCss: ensureCss, retiredCommonsTo: retiredCommonsTo, ROOT_ID: ROOT_ID, STATUS_URL: STATUS_URL,
    CSS: CSS, TOKENS: TOKENS, TITLE: TITLE, decisions: decisions, renderDecisions: renderDecisions, FIRST: FIRST, confBar: confBar,
    safeHref: safeHref, barOf: barOf, collectToBar: collectToBar
  };
})();
