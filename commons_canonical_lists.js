/* commons_canonical_lists.js — Commons Canonical Lists.
 *
 * #commons/lists and #commons/lists/<tab> open the fifteen collection lists.
 * The view stays closed until a COBI team phrase (localStorage cpl_team_pass,
 * CPL_TEAM_PHRASE) or a magic-link session (cpl_session.js / sessionStorage
 * cpl_sb) is present. It does not invent a password. Reads use
 * CPL_SESSION.authHeaders and CPL_TEAM_PHRASE.decorateHeaders, the same pair
 * the other team views use. Curate confirms stay in this page visit; nothing
 * is written to kb_curation.
 *
 * Counts on a tab are the rows that source returned. A figure that is not
 * that payload says "as of" with the read it came from. Personal reviewer
 * names and email addresses are not shown.
 *
 * Every class and id here starts "ccol". The Courses list (coci_lookup.js) owns
 * "ccl-"; the two sheets sharing it broke that list (tests/commons_lists_own_styles.test.js).
 */
(function () {
  "use strict";

  var REST = "https://hvuwhnbuahrtptokpqfh.supabase.co/rest/v1/";
  /* Used only when cpl_session.js has not loaded (a bare test). */
  // The public key comes from cpl_api.js, which the page loads first. Without that file a call carries no key and is refused.
  function apiHeaders(token, extra) { var A = window.CPL_API; return A ? A.headers(token, extra) : (extra || {}); }
  var PAGE = 40;
  /* The cards in their standard order: Programs before Subjects, Exhibits before Credit Recs, Connections last
     (Sam, 2026-12-24). Learning partner offerings opens inside the Credentials card (Sam, same day), at its own address, and the
     local subject codes with courses held open inside the Subjects card: they are a college's own codes, never common subjects. */
  var TABS = ["programs", "subjects", "courses", "exhibits", "crs", "credentials", "course_slos", "program_plos", "skills", "ppm", "agency_issuers", "training_agencies", "connections"];
  /* One SLO card and one PLO card, each with a tab for each college's own and a tab for the unique statements (Sam, 2026-12-26). */
  var INSIDE = { offerings: "credentials", local_codes: "subjects", noncredit_titles: "subjects", held_codes: "subjects", slos: "course_slos", plos: "program_plos" };
  var LISTS = TABS.concat(Object.keys(INSIDE));
  function cardOf(tab) { return INSIDE[tab] || tab; }
  function partLabel(tab) { return META[tab].part || META[tab].label; }   /* a list's own name inside its card */
  var SERVER = { programs: 1, slos: 1, course_slos: 1, plos: 1, program_plos: 1 };
  /* Wave 2 PR 9: the Common CR Reference's queue, now filters on this list. Ids are the old
     #cr-reference/<id> addresses, so a bookmark lands on the same rows. */
  var CR_FILTERS = [
    { id: "todo", label: "Needs a decision" },
    { id: "suggested", label: "Suggested groups" },
    { id: "auto", label: "Folded by rule" },
    { id: "held", label: "Held by screen" },
    { id: "done", label: "Decided" },
    { id: "open", label: "No rule or decision" },
    { id: "names", label: "Name to check" },
    { id: "solo", label: "Single wording" },
    { id: "flagged", label: "Your flags" }
  ];
  /* Learning partner offerings: who teaches each program. The national online catalog listings (ed2go, UGotClass) that
     schools resell start hidden, with a filter that shows them (Sam, 2026-12-21). */
  var OFFER_FILTERS = [
    { id: "adult_school", label: "Adult schools" },
    { id: "rop", label: "ROPs" },
    { id: "college_noncredit", label: "College noncredit" },
    { id: "outside_provider", label: "Outside providers" },
    { id: "not_recorded", label: "Not recorded" },
    { id: "credential", label: "Credential matched" },
    { id: "national_online_catalog", label: "Online catalogs" }
  ];
  var OFFER_WORD = { adult_school: "Adult school", rop: "ROP", college_noncredit: "College noncredit", outside_provider: "Outside provider",
    not_recorded: "Not recorded", national_online_catalog: "National online catalog" };
  var OFFER_WHY = { stated_credential: "The school's record names the credential.", program_name: "The program's name matches the credential.",
    same_title: "Most programs with this title match the credential.", no_match: "No credential matched yet." };
  /* A tab with filter words of its own: the words, their group's name, and the word for no filter. A filter's rows are the ones its
     own test picks (is), the ones a file built as the site deploys names (file: markRows), or the ones the list marked as it was built (r.queues). A key number counts through the same rule its
     address opens, so the number and the list always agree (Sam, 2026-11-05: a figure opens what it counts). */
  function statusIs(re) { return function (r) { return re.test(r.statusRaw || ""); }; }
  function noSkills(r) { return /^(In MAP, articulated|In MAP, no credit yet|Not in MAP)$/.test(r.statusRaw || "") && !((r.narrative || {}).skills || []).length; }
  function asks(type) { return function (r) { return (r.mq.types || []).indexOf(type) >= 0; }; }
  /* How the MAP exhibits under a title give credit, by the codes of kb/exhibits_related.json: a quiet chip each, the most used first, and a
     filter each (Sam, 2026-12-26). The chip says the method, so a title need not. */
  var PATHS = { ic: "Industry cert", cx: "Credit by exam", pr: "Portfolio", sa: "Exam score", other: "Other path" };
  function pathsOf(r) { return ((state.exhFacts || {})[r.title] || {}).by || []; }
  function pathWord(code) { return PATHS[code] || ((state.exhPaths || {})[code] || {}).words || code; }
  /* A title waiting for a rename can stand twice, on its own row and on its waiting row: a filter shows and counts it once. */
  function hasPath(code) { return function (r) { return !r.again && pathsOf(r).some(function (p) { return p[0] === code; }); }; }
  var QUEUES = {
    subjects: { list: [{ id: "look", label: "To look at", is: function (r) { return (r.mq.gaps || []).length > 0; } }, { id: "masters", label: "Master’s degree", is: asks("masters") },
      { id: "specific", label: "Specific degree", is: asks("specific") }, { id: "anydegree", label: "Any degree", is: asks("any") }, { id: "noncredit", label: "Noncredit", is: function (r) { return !!r.mq.noncredit; } }],
      name: "Show", all: "All common subjects" },
    local_codes: { list: [{ id: "open", label: "Not curated", is: function (r) { return r.open; } },
      { id: "elsewhere", label: "Name points elsewhere", is: function (r) { return !!r.elsewhere; } },
      { id: "none", label: "Not a subject", is: function (r) { return r.none; } }, { id: "noncredit", label: "Noncredit only", is: function (r) { return !r.credit && r.noncredit > 0; } },
      { id: "catalog", label: "Catalog only", is: function (r) { return r.side === "catalog"; } }, { id: "state", label: "State list only", is: function (r) { return r.side === "state"; } }],
      of: { under: { is: function (r, v) { return r.common === v; }, label: function (r) { return "Under " + r.stands; } }, at: { code: true, is: function (r, v) { return r.slug === v; }, label: function (r) { return r.college; } } },
      name: "Show", all: "All local subject codes" },
    noncredit_titles: { list: [{ id: "none", label: "No common subject", is: function (r) { return !r.common; } }, { id: "shared", label: "Shared titles", is: function (r) { return r.at > 1; } }],
      of: { under: { is: function (r, v) { return r.common === v; }, label: function (r) { return "Under " + r.stands; } } }, name: "Show", all: "All noncredit titles" },
    courses: { list: [{ id: "nodesc", label: "No description yet", file: true }], name: "Show", all: "All common courses" },
    crs: { list: CR_FILTERS, name: "Queue", all: "All queues" },
    offerings: { list: OFFER_FILTERS.concat([{ id: "unmatched", label: "No credential matched", is: function (r) { return !r.credential && inQueue("offerings", r, "all"); } }]), name: "Show", all: "All but online catalogs" },
    credentials: { list: [{ id: "taught", label: "Taught by learning partners" }, { id: "noskills", label: "No issuer skills", is: noSkills },
      { id: "inmapnoskills", label: "In MAP, no skills", is: function (r) { return noSkills(r) && /^In MAP/.test(r.statusRaw); } }], name: "Show", all: "All credentials" },
    ppm: { list: [{ id: "unasked", label: "Not asked yet", is: statusIs(/not yet asked/) }, { id: "refused", label: "Refuse COBI’s reader", is: statusIs(/refuses/) }], name: "Show", all: "All mappers" },
    agency_issuers: { list: [{ id: "notinmap", label: "Not in MAP", is: statusIs(/^Not in MAP/) }], name: "Show", all: "All issuers" },
    training_agencies: { list: [{ id: "nocredit", label: "No credit yet", is: statusIs(/no articulation/) }, { id: "unnamed", label: "Name no agency", is: statusIs(/^Placeholder/) }], name: "Show", all: "All training agencies" },
    connections: { list: [{ id: "live", label: "Live" }, { id: "todo", label: "Not live yet" }], name: "Show", all: "All connections" },
    exhibits: { list: [{ id: "titles", label: "Waiting for a title" }, { id: "look", label: "Another look" },
      { id: "rename", label: "Waiting for a rename" }, { id: "renamed", label: "Past names" }, { id: "waiting", label: "Combinations waiting" },
      { id: "open", label: "Local titles not reviewed", is: function (r) { return r.openTitles > 0; } },
      { id: "nocredit", label: "No credit in MAP", file: true }, { id: "noagency", label: "No issuing agency", file: true },
      { id: "nosubject", label: "No common subject", is: function (r) { return !r.pending && !r.record && !r.primary && !state.subjUnread; } },
      { id: "statewide", label: "Statewide credit recommendation", file: true }, { id: "flagged", label: "Reads like a course title", is: function (r) { return !!r.flagged; } },
      { id: "low", label: "Confidence below 60", is: function (r) { return r.least < 60; } },
      { id: "spacing", label: "Spacing to correct in MAP", is: function (r) { return !!(r.spacing && r.spacing.length); } }], name: "Show", all: "All exhibits", menus: true }
  };
  Object.keys(PATHS).forEach(function (c) { QUEUES.exhibits.list.push({ id: "path/" + c, label: PATHS[c], kind: "CPL type", is: hasPath(c) }); });
  /* A filter with a value in its address: under/ARTS is one common subject's codes, at/foothill one college's, at/foothill/AHS that code alone. */
  function queueOf(tab, id) {
    var p = String(id || "").split("/"), F = p[1] && QUEUES[tab] && QUEUES[tab].of && QUEUES[tab].of[p[0]], code = p.slice(2).join("/");
    if (!F || (code && !F.code)) return null;
    return { v: p[1], code: code, words: (code ? code + ", " : "") + p[1], is: !code ? F.is : function (r, v) { return F.is(r, v) && r.code === code; },
      label: !code ? F.label : function (r) { return r.code + ", " + F.label(r); } };
  }
  function queueIs(tab, id) {
    if (QUEUES[tab] && QUEUES[tab].menus && picksOf(id).length > 1) return picksOf(id).every(function (x) { return queueIs(tab, x); });
    return !!queueOf(tab, id) || !!QUEUES[tab] && QUEUES[tab].list.some(function (f) { return f.id === id; });
  }
  /* Several filters at once on a list whose filters stand in drop-downs (Sam, 2026-12-29: "a multi-select drop down"): their ids joined
     by "+", in the address too. Picks in one drop-down widen the list, and the drop-downs narrow each other. */
  function picksOf(id) { return String(id || "").split("+").filter(function (x) { return x && x !== "all"; }); }
  function inQueue(tab, r, id) {
    /* A past name is a record, never work: it shows under Past names alone, and no count of exhibits takes it in (Sam, 2026-12-29:
       "Shouldn't we be clear that they are only on here in case something needs to be restored?"). */
    if (pastName(tab, r) && picksOf(id).indexOf("renamed") < 0) return false;
    if (QUEUES[tab] && QUEUES[tab].menus && picksOf(id).length > 1) {
      var by = {};
      picksOf(id).forEach(function (p) {
        var k = (QUEUES[tab].list.filter(function (x) { return x.id === p; })[0] || {}).kind || "";
        by[k] = by[k] || inQueue(tab, r, p);
      });
      return Object.keys(by).every(function (k) { return by[k]; });
    }
    var O = queueOf(tab, id);
    if (O) return O.is(r, O.v);
    if (id === "all") return !(tab === "offerings" && r.queues && r.queues.national_online_catalog);
    var f = QUEUES[tab] && QUEUES[tab].list.filter(function (x) { return x.id === id; })[0];
    return f && f.is ? f.is(r) : !!(r.queues && r.queues[id]);
  }
  /* A row of the table as a row of a spreadsheet: its title, the small words under it, then each column's words. */
  function sheetWords(n) {
    var kids = [].filter.call(n.childNodes, function (k) { return String(k.textContent || "").trim(); });
    return kids.length > 1 ? kids.map(sheetWords).join("; ") : kids.length && kids[0].nodeType === 1 ? sheetWords(kids[0]) : String(n.textContent || "").trim();
  }
  function sheetCells(tr) {
    var title = tr.querySelector(".ccol-item-btn"), first = tr.children[0], under = first.cloneNode(true), own = under.querySelector(".ccol-item-btn");
    own.parentNode.removeChild(own);
    return [title.textContent, sheetWords(under)].concat([].slice.call(tr.children, 1).map(function (td) { return sheetWords(td).replace(/^—$/, ""); }));
  }
  function sheetHeads(hr) { return ["Item", "Under it"].concat([].slice.call(hr.children, 1).map(function (th) { return sheetWords(th); })); }
  /* Text a spreadsheet would read as a formula is marked as text; the mark at the front of the file keeps é and – as they are. */
  function saveSheet(name, heads, rows) {
    function q(v) { v = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
    var text = "\ufeff" + [heads].concat(rows).map(function (r) { return r.map(q).join(","); }).join("\r\n") + "\r\n";
    try {
      var url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" })), a = el("a", { href: url, download: name + "-" + new Date().toISOString().slice(0, 10) + ".csv" });
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
      return "Downloaded " + fmt(rows.length) + (rows.length === 1 ? " row." : " rows.");
    } catch (e) { return "This browser could not make the file."; }
  }
  /* The jobs' own table (commons_jobs.js): each job's home list, its items and its prompt. */
  function jobTable() { return window.CPL_COMMONS_JOBS || null; }
  function jobIs(tab, id) { var e = jobTable() && jobTable().entry(id); return !!e && e.list === tab; }
  /* The job's row codes, or null when this list cannot show its items as rows. */
  function jobRows() { var r = jobShows(); return r && r.by || null; }
  /* What the list beside a job shows: the job's rows, or the item's own where a round works a group of courses at a time. */
  function jobShows() {
    var r = state.job && state.jobRead[state.job] || null, st = state.round, x = r && st && st.job === state.job && !st.loading && st.K.shows && st.i < st.end ? st.items[st.i] : null;
    if (!x) return r;
    var got = st.K.shows(x), by = {};
    got.ids.forEach(function (id) { by[id] = true; });
    return { by: by, n: got.ids.length, words: got.words };
  }
  function readJob(id) {
    return jobTable().read(id, getJSON).then(function (r) {
      var by = null;
      if (r.keys) { by = {}; r.keys.forEach(function (k) { by[k] = true; }); }
      state.jobRead[id] = { by: by, n: r.keys ? r.keys.length : 0, items: r.items, words: r.words, failed: !!r.failed, round: r.round, find: r.find, D: r.D, offline: r.offline };
      if (state.round && state.round.job === id) state.round = null;
      if (state.host && state.job === id) paint();
    });
  }
  /* back: the job is on already and only its panel returns, so the list keeps what the person searched for. */
  function startJob(id, back) {
    if (!back) { state.job = id; state.seek = ""; state.query = state.words = ""; state.statusFilter = state.queueFilter = "all"; state.visible = PAGE; }
    state.curateOpen = false;
    delete state.picked[state.tab];
    state.desk = "assist"; state.ai = { scope: cardOf(state.tab), pillar: "", who: "", all: false, prompt: false, said: "", view: "job", job: id };
    if (!state.jobRead[id] || state.jobRead[id].failed) readJob(id);
  }
  /* Clear the job filter: the whole list again, and the desk back on its jobs. */
  function clearJob() {
    state.job = state.seek = ""; state.visible = PAGE;
    if (state.ai && state.ai.view) { state.ai.view = ""; state.ai.job = ""; }
    noteAddress();
  }
  /* ── The job's items as a table (Sam, 2027-01-01): #, Code, Recommended pick, Page pick. The recommendation has its own
     column, and a flag marks where it differs from the page's pick. Evidence sits in a list under the table, not in more columns.
     A local code's row opens its courses, grouped by the common subject of the M-ID card each course sits on. Read only. */
  var JOBT = { open: {}, files: {} };
  var CODE_JOBS = { codes: 1, codenames: 1 };
  function jobCodeOf(names, n) {
    n = String(n || "").trim();
    if (!n) return { code: "", name: "" };
    if (names[n]) return { code: names[n].split(" ")[0], name: n };
    var m = n.match(/^([A-Z][A-Z0-9]{1,5})\b\s*(.*)$/);
    if (m) return { code: m[1], name: m[2] };
    return { code: "", name: n };
  }
  function jobRec(st, x) {
    var r = (x.reads || [])[0];
    /* A local code's recommendation is the statewide call for its letters (kb/status/statewide_subject_codes.json, recommend),
       which can differ from the subject the page shows for the code at that college. */
    if (st.job === "codes") {
      var call = ((x.open || [])[0] || {}).call, rc = call && call.recommend;
      if (rc && rc.common) return { code: rc.common, name: rc.discipline || "", conf: rc.confidence == null ? null : Math.round(100 * rc.confidence), why: rc.why };
    }
    if (st.job === "nosubj") return x.guess ? { name: x.guess, conf: null, why: "A guess from the title's words" } : null;
    if (!r) return x.guess ? { name: x.guess, conf: null } : null;
    if (r.ruling === "keep") return { keep: true, name: x.now || "", conf: r.conf, why: r.why };
    if (st.job === "confirm") return { keep: true, name: x.now || x.title || "", conf: r.conf, why: r.why, text: "Confirm" };
    if (r.ruling === "retire") return { text: "Retire it", conf: r.conf, why: r.why };
    var to = (r.to || []).filter(Boolean);
    if (!to.length && r.ruling) return { text: r.ruling, conf: r.conf, why: r.why };
    return to.length ? { name: to[0], also: to.slice(1), conf: r.conf, why: r.why, ruling: r.ruling } : null;
  }
  function jobPage(st, x) {
    if (CODE_JOBS[st.job]) {
      var seen = {}, out = [];
      (x.open || []).forEach(function (o) {
        var t = o.now || "";
        if (!seen[t]) { seen[t] = { text: t, n: 0, code: (t.match(/^under (\S+)/) || [])[1] || "", conf: null }; out.push(seen[t]); }
        seen[t].n += 1;
        /* For the names job, o.pick is the other subject the name points to, so its score is not the page's. */
        var c = st.job !== "codenames" && o.pick ? o.pick.conf : null;
        if (c != null && /^under /.test(t)) seen[t].conf = seen[t].conf == null ? c : Math.min(seen[t].conf, c);
      });
      return out;
    }
    return [{ text: x.now || "", code: "", name: x.now || "", conf: null }];
  }
  function jobDiffers(st, x, rec, page) {
    if (!rec) return false;
    if (CODE_JOBS[st.job]) {
      var rc = rec.code || jobCodeOf(st.names, rec.name).code;
      return page.some(function (p) { return !p.code || p.code !== rc; });
    }
    if (rec.keep) return false;
    if (st.job === "nosubj") return false;
    var a = jobCodeOf(st.names, rec.name || rec.text).name || rec.text, b = x.now || "";
    return String(a).toLowerCase() !== String(b).toLowerCase();
  }
  function differsFlag() {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 16 16"); svg.setAttribute("width", "14"); svg.setAttribute("height", "14");
    svg.setAttribute("aria-hidden", "true"); svg.setAttribute("focusable", "false"); svg.setAttribute("class", "ccol-jobt-flag");
    var p = document.createElementNS(ns, "path");
    p.setAttribute("d", "M8 1.8 14.6 13.6H1.4Z M8 6v3.6 M8 11.4v.2");
    p.setAttribute("fill", "none"); p.setAttribute("stroke", "currentColor"); p.setAttribute("stroke-width", "1.3"); p.setAttribute("stroke-linejoin", "round"); p.setAttribute("stroke-linecap", "round");
    svg.appendChild(p);
    return el("span", { class: "ccol-jobt-diff", role: "img", "aria-label": "Differs from page", title: "Differs from page" }, [svg]);
  }
  /* A local code's courses: kb/status/subject_courses/<college>.json, the course list the local-code details already read.
     Each course there carries the M-ID card it sits on (mid); a course with no mid sits on no card yet. */
  function jobCourseFile(slug) {
    if (!slug) return null;
    var C = JOBT.files[slug];
    if (C) return C;
    C = JOBT.files[slug] = { state: "loading" };
    getJSON("kb/status/subject_courses/" + slug + ".json").then(function (d) { C.d = d; C.state = "in"; }, function () { C.state = "failed"; })
      .then(function () { if (state.host) paint(); });
    return C;
  }
  function jobCodeCourses(x) {
    var out = [], waiting = false, failed = false, asked = 0;
    (x.open || []).forEach(function (o) {
      var C = jobCourseFile(o.slug);
      if (!C) return;
      asked += 1;
      if (C.state === "loading") { waiting = true; return; }
      if (C.state === "failed") { failed = true; return; }
      var at = {};
      (C.d.columns || []).forEach(function (k, i) { at[k] = i; });
      ((C.d.codes || {})[o.code] || []).forEach(function (c) {
        var mid = String(c[at.mid] || "").trim();
        out.push({ n: String(o.code || "") + " " + String(c[at.number] == null ? "" : c[at.number]).trim(), t: c[at.title] || "", mid: mid,
          group: mid ? mid.split(/\s+/)[0].toUpperCase() : "No card yet", college: o.college });
      });
    });
    if (!asked) return [];
    if (waiting) return null;
    if (failed && !out.length) return "failed";
    return out;
  }
  function jobCourseGroups(list) {
    var by = {};
    (Array.isArray(list) ? list : []).forEach(function (c) { var g = c.group || "No card yet"; (by[g] = by[g] || []).push(c); });
    return Object.keys(by).map(function (g) { return { g: g, list: by[g].sort(function (a, b) { return a.n.localeCompare(b.n, "en", { numeric: true }); }) }; })
      .sort(function (a, b) { return b.list.length - a.list.length || (a.g < b.g ? -1 : 1); });
  }
  function jobTableNode() {
    var id = state.job, st = state.round;
    if (!id || !roundOf(id)) return null;
    if (!st || st.job !== id || st.loading) return el("p", { class: "ccol-src", text: "Reading the job's items…" });
    var items = st.found ? st.items : st.items.slice(st.from, st.end);
    if (!items.length) return el("p", { class: "ccol-src", id: "ccol-job-table", text: "No item of this job is waiting, so there is no table of recommendations." });
    var codeJob = !!CODE_JOBS[id];
        var box = el("section", { class: "ccol-jobt", id: "ccol-job-table", "aria-label": "The job's items" });
    var it = jobHere(id);
    box.appendChild(el("h4", { class: "ccol-jobt-h", text: (it && it.name ? it.name : "This job") + ": " + fmt(items.length) + (items.length === 1 ? " item" : " items") }));
    var wrap = el("div", { class: "ccol-jobt-wrap", tabindex: "0", role: "region", "aria-label": "The job's items table" });
    var table = el("table", { class: "ccol-table ccol-wrap ccol-jobt-table" });
    var cols = [["num", "4%"], ["code", "30%"], ["rec", "36%"], ["page", "30%"]];
    var colg = el("colgroup");
    cols.forEach(function (c) { colg.appendChild(el("col", state.widths["job" + c[0]] ? { style: "width:" + state.widths["job" + c[0]] + "px" } : { style: "width:" + c[1] })); });
    table.appendChild(colg);
    var hr = el("tr");
    [["num", "#"], ["code", "Code"], ["rec", "Recommended pick"], ["page", "Page pick"]].forEach(function (c) {
      var cell = el("th", { scope: "col", class: c[0] === "code" ? "ccol-item" : "" });
      var w = el("div", { style: "position:relative;padding-right:12px" }, [el("span", { text: c[1] })]);
      w.appendChild(grip("job" + c[0], c[1]));
      cell.appendChild(w);
      hr.appendChild(cell);
    });
    table.appendChild(el("thead", {}, [hr]));
    var tb = el("tbody"), evidence = [];
    items.forEach(function (x, i) {
      var rec = jobRec(st, x), page = jobPage(st, x), differs = jobDiffers(st, x, rec, page);
      var tr = el("tr", { "data-job-item": x.key });
      tr.appendChild(el("td", { class: "ccol-jobt-n", text: String(i + 1) }));
      var codeTd = el("td", { class: "ccol-left" });
      if (codeJob) {
        codeTd.appendChild(el("span", { class: "ccol-jobt-code", text: x.code || x.key }));
        if (x.name) codeTd.appendChild(document.createTextNode(" " + x.name));
        var courses = jobCodeCourses(x), groups = Array.isArray(courses) ? jobCourseGroups(courses) : null;
        if (groups && groups.length) codeTd.appendChild(el("span", { class: "ccol-code ccol-under ccol-jobt-groups", text: groups.map(function (g) { return g.g + " " + g.list.length; }).join(" · ") }));
        (x.open || []).forEach(function (o) { codeTd.appendChild(el("span", { class: "ccol-code ccol-under", text: o.college + (x.open.length > 1 || !groups ? ", " + fmt(o.n) + (o.n === 1 ? " course" : " courses") : "") })); });
        var openKey = id + "|" + x.key, isOpen = !!JOBT.open[openKey];
        var b = el("button", { type: "button", class: "ccol-word ccol-jobt-open", "aria-expanded": isOpen ? "true" : "false", text: isOpen ? "Hide courses" : "Show courses" });
        b.addEventListener("click", function () { JOBT.open[openKey] = !isOpen; paint(); });
        codeTd.appendChild(el("div", {}, [b]));
      } else {
        codeTd.appendChild(el("span", { class: "ccol-jobt-code", text: x.key }));
        if (x.title && x.title !== x.key) codeTd.appendChild(el("span", { class: "ccol-code ccol-under", text: x.title }));
      }
      tr.appendChild(codeTd);
      var recTd = el("td", { class: "ccol-left" });
      if (!rec) recTd.textContent = "No recommendation";
      else if (rec.keep) { recTd.appendChild(document.createTextNode((rec.text || "Keep") + " ")); recTd.appendChild(el("strong", { class: "ccol-jobt-rec", text: jobCodeOf(st.names, rec.name).code || rec.name })); }
      else if (rec.text && !rec.name) recTd.appendChild(el("strong", { class: "ccol-jobt-rec", text: rec.text }));
      else {
        var rc = rec.code ? { code: rec.code, name: rec.name } : jobCodeOf(st.names, rec.name);
        recTd.appendChild(el("strong", { class: "ccol-jobt-rec", text: rc.code || rc.name }));
        if (rc.code && rc.name) recTd.appendChild(document.createTextNode(" " + rc.name));
        if (rec.also && rec.also.length) recTd.appendChild(el("span", { class: "ccol-code ccol-under", text: "Also: " + rec.also.join(", ") }));
      }
      if (rec && rec.conf != null) recTd.appendChild(el("span", { class: "ccol-code", text: String(Math.round(rec.conf)) }));
      tr.appendChild(recTd);
      var pageTd = el("td", { class: "ccol-left" });
      if (differs) pageTd.appendChild(differsFlag());
      page.forEach(function (p, k) {
        var t = codeJob ? (p.code ? p.code + (p.conf != null ? " " + Math.round(p.conf) : "") + (/^under /.test(p.text) ? "" : "") : p.text || "no common subject yet") : (p.text || "None yet");
        if (codeJob && p.code) t = p.code + (p.conf != null ? " " + Math.round(p.conf) : "");
        var pre = k ? "; " : differs ? " " : !rec ? "" : codeJob ? (p.code ? "Same " : "") : p.text ? "Same " : "";
        pageTd.appendChild(el("span", { class: differs ? "" : "ccol-jobt-same", text: pre + t }));
      });
      if (!page.length) pageTd.appendChild(document.createTextNode("None yet"));
      tr.appendChild(pageTd);
      tb.appendChild(tr);
      if (codeJob && JOBT.open[id + "|" + x.key]) {
        var dr = el("tr", { class: "ccol-jobt-detail" }), dd = el("td", { colspan: "4" });
        var courses2 = jobCodeCourses(x);
        if (courses2 == null) dd.appendChild(el("p", { class: "ccol-src", text: "Reading the courses…" }));
        else if (courses2 === "failed") dd.appendChild(el("p", { class: "ccol-err", text: "The courses could not be read." }));
        else if (!courses2.length) dd.appendChild(el("p", { class: "ccol-src", text: "No course list is on file for this code." }));
        else jobCourseGroups(courses2).forEach(function (g) {
          dd.appendChild(el("p", { class: "ccol-jobt-gh", text: (g.g === "No card yet" ? "No card yet" : g.g) + " (" + g.list.length + ")" }));
          dd.appendChild(el("ul", { class: "ccol-jobt-cl" }, g.list.map(function (c) { return el("li", { text: c.n + " " + c.t + (x.open.length > 1 ? " (" + c.college + ")" : "") }); })));
        });
        dr.appendChild(dd);
        tb.appendChild(dr);
      }
      var why = rec && rec.why;
      if (why || (codeJob && x.also && x.also.length)) evidence.push({ n: i + 1, key: x.key, why: why, also: codeJob ? x.also : null });
    });
    table.appendChild(tb);
    wrap.appendChild(table);
    box.appendChild(wrap);
    if (evidence.length) {
      box.appendChild(el("p", { class: "ccol-jobt-eh", text: "Evidence" }));
      box.appendChild(el("ol", { class: "ccol-jobt-ev" }, evidence.map(function (e) {
        return el("li", { value: String(e.n) }, [el("span", { text: e.key + ": " + (e.why || "") + (e.also && e.also.length ? (e.why ? ". " : "") + "Other names for this code: " + e.also.slice(0, 3).map(function (t) { return t[0]; }).join(", ") : "") })]);
      })));
    }
    box.appendChild(el("p", { class: "ccol-src ccol-jobt-note", text: "The flag marks a recommendation that differs from the page's pick. Scores are out of 100." + (codeJob ? " The courses come from each college's course list, grouped by the common subject of the M-ID card each course sits on. A course on no M-ID card is under No card yet." : "") }));
    return box;
  }

  /* Over a list a job filters: which job, how many rows, and the way back to the whole list. */
  function jobLine(rows) {
    var it = state.job && jobHere(state.job), r = jobShows();
    if (!state.job) return null;
    /* Until the Priority List file is in, the job has no name here and nothing is said about it. */
    var name = it ? (it.list_n ? "job " + it.list_n + ", " : "") + it.name : PRIO.data ? "a job that is no longer on the Priority List" : "this job";
    /* An item the list does not carry is counted here, never dropped in silence. */
    var here = r && r.by ? bagFor(state.tab).rows.filter(function (x) { return r.by[x.code || x.title]; }).length : 0, off = r && r.by && bagFor(state.tab).rows.length ? r.n - here : 0;
    var said = !r ? "Reading " + name + "…" : r.failed ? "Could not read " + name + ". The whole list shows." : r.by
      ? "Filtered to " + name + ": " + fmt(rows.length) + (rows.length === 1 ? " row" : " rows") + (r.words ? ", " + r.words : "") + "." + (off > 0 ? " " + fmt(off) + (off === 1 ? " more is" : " more are") + " not on this list now." : "")
      : "Working on: " + name + ". This list is not filtered.";
    return el("p", { class: "ccol-src", id: "ccol-job-line", role: "status" }, [said + " ", wordBtn(r && r.by ? "Clear job filter" : "Close job", function () { clearJob(); repaint("#ccol-ai-open"); }, { id: "ccol-job-clear" }),
      /* A row's Details or Curate takes the panel's place, so the way back to the job stays on the page. */
      state.desk === "assist" && state.ai.view && state.ai.job === state.job ? null : wordBtn("Show job", function () {
        startJob(state.job, true);
        repaint("#ccol-desk-h");
      }, { id: "ccol-job-show" })]);
  }
  var FILTERS = { course_slos: 1, program_plos: 1 };
  var SUBJECT_COL = { courses: 1, crs: 1, exhibits: 1, programs: 1, course_slos: 1, program_plos: 1 };
  /* TOP area to a Common SUBJ, display only. TOP never decides a discipline;
     the column says so. The map is the one the approved list mock used. */
  var TOP_TO_SUBJ = {
    "0430": "BIOT", "0501": "BUSI", "0509": "BUSI", "0614": "MULT", "0702": "ITIS", "0707": "COMP",
    "0708": "ITIS", "0835": "KINE", "0936": "GRPH", "0948": "AUTO", "0953": "ARCH", "0956": "MFGT",
    "1004": "MUSI", "1105": "SPAN", "1108": "JAPN", "1208": "MEDA", "1213": "CVTE", "1230": "NRSR",
    "1250": "EMST", "1306": "CULN", "1509": "PHIL", "2105": "CRIM", "2203": "ETHS", "3007": "COSM",
    "3020": "AVIA", "4903": "HUMA", "4930": "IDST"
  };

  var META = {
    subjects: {
      label: "Subjects",
      mission: "Local subject codes aligned under common subjects to support finding, comparing and crediting courses throughout the system",
      canonical: "Yes. Every subject is curated.",
      source: "COBI's subject list",
      about: "One row for each discipline. Curated means it has its own four-letter common subject code.",
      caption: "",
      relies: "Numbering common courses, placing courses and credit recommendations under a subject, matching the state's faculty discipline list, and the order of work on the Priority List."
    },
    courses: {
      label: "Courses",
      mission: "Local course outlines of record (CORs) aligned as equivalent courses to support recommended adoption and credit throughout the system",
      codeLabel: "M-ID",
      canonical: "Yes, still being reviewed.",
      source: "COBI's common course list",
      about: "Local courses with no common course are not on it.",
      caption: "M-ID courses only, like HIST M1129. C-IDs (ENGL 100) and CCNs (ENGL C1000) are not on this list.",
      relies: "Creating and renumbering common courses, the articulations CPL Pathways suggests a college adopt, matching credit recommendations to courses, statewide counts of articulations, and attaching outcome statements to a course."
    },
    crs: {
      label: "Credit Recs",
      mission: "Credit recommendations (CRs), the course credits each exhibit merits, aligned with common courses to support faculty approval and credit throughout the system",
      codeLabel: "Group key",
      canonical: "Yes, the rows a reviewer confirmed.",
      source: "COBI's daily worklist and reviewers' decisions",
      about: "One row for each group of like recommendations, built daily.",
      caption: "",
      relies: "Matching MAP exhibits to college courses, the articulations CPL Pathways suggests a college adopt, and linking military and industry training to common courses."
    },
    exhibits: {
      label: "Exhibits",
      mission: "CPL exhibits built by college CPL teams, aligned under common titles to support adoption of approved credit throughout the system",
      canonical: "Yes, the Common Exhibit Reference.",
      source: "COBI's common exhibit titles",
      about: "One row for each common title, with the local MAP titles filed under it. Titles waiting for a name, a rename or another look are rows too. Past names are not counted.",
      caption: "",
      relies: "Statewide counts of what colleges have articulated, the articulations CPL Pathways suggests a college adopt, and linking industry and military credentials to credit recommendations."
    },
    credentials: {
      label: "Credentials",
      mission: "Licenses, certifications and training matched to issuers, skills and credit to support recognition of what people have already earned",
      codeLabel: "Catalog ID",
      canonical: "A catalog, with names as each issuer publishes them.",
      source: "COBI's industry credential catalog",
      about: "Industry credentials, the ASE tests colleges use in MAP, and what learning partners teach.",
      caption: "",
      relies: "Matching a credential's skills to courses, linking credentials to MAP exhibits, the articulations CPL Pathways suggests a college adopt, and lining credentials up with workforce certifications."
    },
    programs: {
      label: "Programs",
      mission: "Local degree and certificate programs collected with their requirements and outcomes to support informed choices and completion throughout the system",
      canonical: "Not yet. Each college's own titles.",
      source: "COCI, the state's program inventory",
      caption: "Programs active in COCI. Common subject is a hint from the TOP code.",
      relies: "Mapping a program's required courses and pathway, applying CPL credit toward a degree or certificate, attaching program outcomes, and comparing programs across colleges."
    },
    slos: {
      label: "Unique SLOs", readOnly: true, uses: "Courses", read: "courses",
      mission: "Student learning outcomes (SLOs) consolidated to their most basic forms to support course alignment and credit throughout the system",
      canonical: "No. Each college's own statements.",
      source: "College catalogs and course outlines",
      about: "Each statement once. Wordings that differ only in capitals, spacing, a list mark or end punctuation are one statement. Counted each night.",
      caption: "",
      relies: "Comparing what a course teaches with what a credential covers, the evidence faculty review for CPL, and checking that course outlines are complete."
    },
    course_slos: {
      label: "SLOs", part: "Local course SLOs", readOnly: true,
      mission: "Student learning outcomes (SLOs) written by local faculty, collected course by course to support credit for learning gained anywhere",
      canonical: "No. Each college's own statements.",
      source: "College catalogs and course outlines",
      caption: "Only courses with SLOs on file.",
      relies: "Attaching outcome statements to a course, comparing what a course teaches with what a credential covers, the evidence faculty review for CPL, and checking that course outlines are complete."
    },
    plos: {
      label: "Unique PLOs", readOnly: true, uses: "Programs", read: "programs",
      mission: "Program learning outcomes (PLOs) consolidated to their most basic forms to support program alignment and career attainment throughout the system",
      canonical: "No. Each college's own statements.",
      source: "COBI's program records, read from college catalogs",
      about: "Each statement once. Wordings that differ only in capitals, spacing, a list mark or end punctuation are one statement. Counted each night.",
      caption: "",
      relies: "Lining CPL up with a program's outcomes, checking degree and certificate outcomes, and matching credential skills to programs."
    },
    program_plos: {
      label: "PLOs", part: "Local program PLOs", readOnly: true,
      mission: "Program learning outcomes (PLOs) written by local faculty, collected program by program to support clear paths from college to career",
      canonical: "No. Each college's own statements.",
      source: "COBI's program records, read from college catalogs",
      caption: "Only programs with PLOs on file.",
      relies: "Attaching outcomes to a program, lining CPL up with a program's outcomes, checking degree and certificate outcomes, and matching credential skills to programs."
    },
    skills: {
      label: "Skills",
      mission: "Skills drawn from the issuers' own standards and matched to credentials to support course credit, hiring and career growth",
      canonical: "No. Each issuer's own wording.",
      source: "The issuers' own published standards",
      about: "Each line as its issuer published it.",
      caption: "",
      relies: "Matching credential skills to courses, comparing industry training with college courses, and sorting skills into one shared set of terms for CPL Pathways."
    },
    ppm: {
      label: "PPM",
      mission: "Program maps drawn by colleges in the Program Pathways Mapper (PPM), connected to courses and credit to support planning term by term",
      codeLabel: "Entry point",
      canonical: "No separate list.",
      source: "The PPM member list and COBI's program sources",
      about: "The PPM member list, and Napa Valley College.",
      caption: "Colleges with a Program Pathways Mapper, as of December 18, 2026.",
      relies: "Mapping a program's courses and their order, and how COBI collects each college's program information."
    },
    agency_issuers: {
      label: "Agency Issuers",
      mission: "Issuing agencies matched to the credentials they stand behind to support trusted recognition and credit throughout the system",
      canonical: "No. Names as each issuer publishes them.",
      source: "The industry credential catalog and MAP exhibits",
      about: "Agencies in the credential catalog or on a MAP exhibit. ROPs, adult schools and placeholders are left out too.",
      caption: "Schools and districts are left out.",
      relies: "Matching credentials and their skills, linking credentials to MAP exhibits, the articulations CPL Pathways suggests a college adopt, and looking up licensing boards."
    },
    training_agencies: {
      label: "Training Agencies",
      mission: "Training partners matched to the credentials they prepare people for to support credit for learning outside the classroom",
      canonical: "No. Names as they appear on MAP exhibits.",
      source: "MAP exhibits",
      about: "High schools, districts, ROPs, apprenticeship sponsors, academies and a few placeholders.",
      caption: "Names on MAP exhibits, as of December 18, 2026.",
      relies: "Telling the agency that issues a credential apart from the one that trains for it, articulating apprenticeships and academies, and credit by exam with high schools and ROPs."
    },
    connections: {
      label: "Connections",
      mission: "Partner systems, from COCI to the Program Pathways Mapper, connected to support shared data and clear pathways throughout the system",
      readOnly: true,
      find: "Find a connection or its owner",
      canonical: "Yes.",
      source: "COBI's record of its connections",
      about: "Systems that share data with COBI, or could.",
      caption: "",
      relies: "How quickly the Commons can collect, what collecting costs, and how much still has to be gathered by hand."
    },
    offerings: {
      label: "Learning partner offerings (CAEP)",
      readOnly: true,
      find: "Find a program, school, county or credential",
      canonical: "No. Each school's own names.",
      source: "California Adult Education Program (CAEP), November 23, 2026",
      about: "Adult school, ROP and college noncredit programs. A credential shows where the school's record names it or the program's name matches it. Listings resold from national online catalogs show under Online catalogs.",
      caption: "Career programs reported to the California Adult Education Program, as of November 23, 2026.",
      relies: "Finding which learning partner prepares students for a credential, and which partner's program could carry college credit."
    },
    local_codes: {
      label: "Local subject codes",
      late: true,   /* its files are 7.6 MB, so they are read once someone opens it; its count comes with the Subjects list */
      readOnly: true,
      find: "Find a code, name, college or common subject",
      canonical: "No. Each college's own codes.",
      source: "College catalogs and the state course list",
      about: "One code can mean different subjects at different colleges.",
      caption: "One row per code per college.",
      relies: "Placing each local course under a common subject, which decides the common course it can join."
    },
    noncredit_titles: {
      label: "Noncredit subject titles",
      readOnly: true,
      find: "Find a title, code or college",
      canonical: "No. Each program's own titles.",
      source: "The catalogs of the large noncredit programs",
      about: "A title that several programs print is one row.",
      caption: "Large noncredit programs only.",
      relies: "Giving a noncredit course its subject. The state keeps noncredit disciplines apart from credit ones."
    },
    held_codes: {
      label: "Local subject codes, held",
      readOnly: true,
      find: "Find a code, college or course title",
      canonical: "No. Each college's own codes.",
      source: "The local courses COBI holds",
      about: "The title of such a course does not say what it teaches.",
      caption: "Practicum, seminar and like courses, held without an M-ID. A common subject does not release them.",
      relies: "Seeing which colleges and codes hold these courses before a rule for their titles is set."
    }
  };

  var GLOSSARY = [
    { re: "cross-listed disciplines|cross-listing|cross-listed|secondary subjects|secondary subject", def: "Additional disciplines that also teach this common course or credit recommendation at some colleges, kept beside the common subject so no department loses coverage." },
    { re: "\\bsplit\\b", def: "Held back from merging into one common course or credit recommendation because colleges teach different content under a similar title." },
    { re: "CPL Pathways Adopt", def: "The COBI view that shows a college which articulated credentials and courses it already offers locally and can adopt for credit for prior learning." },
    { re: "Common SUBJ|Common subject", def: "COBI's 4-letter subject code for a discipline (for example, HIST). An M-ID starts with its common subject." },
    { re: "Credit Recs|Common CRs|Common CR", def: "Common credit recommendation: a common statement of college credit for military, industry, or exam learning." },
    { re: "Auditor score", def: "An automated 0.00 to 1.00 score of how cleanly local courses sit inside a common course. This list shows a score only when a source row carries one." },
    { re: "Proposed title", def: "A name proposed for an item that is not curated yet. It shows only when it differs from the item's own name." },
    { re: "TOP codes|TOP code|TOP category|TOP area", def: "Taxonomy of Programs: the California Community Colleges' classification code for courses and programs. It is informational and never decides a discipline." },
    { re: "Batch-1", def: "The first cohort of common courses reviewed ahead of an M-ID Remint." },
    { re: "M-IDs|M-ID", def: "A MAP common course id (for example, HIST M1129). It starts with M and four digits. M9xxx is noncredit." },
    { re: "CCNs|CCN", def: "Common Course Numbering. Spot a CCN by C and four digits (for example, ENGL C1000)." },
    { re: "C-IDs|C-ID", def: "Course Identification Numbering System. Spot a C-ID by a subject code plus a 3-digit number with no C or M prefix (for example, ENGL 100)." },
    { re: "Remint|remint", def: "The process for minting, rekeying, or splitting M-IDs after discipline confirmations and quality checks." },
    { re: "\\bCOCI\\b", def: "Chancellor's Office Curriculum Inventory: the official statewide database of active California community college courses and programs." },
    { re: "\\bMAP\\b", def: "Mapping Articulated Pathways, the statewide platform for articulating military, industry, and exam learning into community college credit." },
    { re: "\\bMQ\\b", def: "Minimum Qualifications: the official list of academic and vocational disciplines used for faculty hiring and subject boundaries." },
    { re: "\\bSLOs\\b|\\bSLO\\b", def: "Student learning outcomes: course-level statements of what a student can demonstrate after completing a course." },
    { re: "\\bPLOs\\b|\\bPLO\\b", def: "Program learning outcomes: statements of what a graduate can do after completing a degree or certificate." },
    { re: "\\bCOR\\b", def: "Course outline of record: a college's official document for a course, including content, units, and student learning outcomes." },
    { re: "\\bCTID\\b", def: "Credential Transparency Identifier: a unique id for a credential in the Credential Engine Registry." },
    { re: "\\bPPM\\b", def: "Program Pathways Mapper: the California Community Colleges visual map of term-by-term course sequences." }
  ];
  var GLOSSARY_RE = new RegExp("(" + GLOSSARY.map(function (g) { return g.re; }).join("|") + ")", "g");

  var state = {
    unmarked: {},
    tab: "subjects",
    stay: {},   /* card -> the higher-priority job the person chose to leave for this visit */
    query: "",
    seek: "",   /* the words a round's finder opened on, kept in the address */
    statusFilter: "all",
    queueFilter: "all",
    job: "",       /* the Priority List job this list is filtered to: #commons/lists/<list>/job/<id> */
    jobRead: {},   /* job -> its items, read from the files commons_jobs.js names */
    round: null,   /* the job round in hand: its items, where it stands, and what this visit saved */
    wrap: true,   /* Narrow panes: text wraps instead of ending in an ellipsis (Sam, 2027-01-01). Wrap text still turns it off. */
    sortCol: null,
    sortDir: 1,
    college: "all",
    subject: "all",
    visible: PAGE,
    picked: {},
    curateOpen: false,
    curated: {},
    held: {},
    readOff: {},
    msg: {},
    busy: {},
    editing: null,
    editingNote: null,
    draft: "",
    draft2: "",
    draftNote: "",
    assist: null,
    widths: { item: null, subject: null, proposed: null, side: 420 },
    hidden: {},
    bags: {},
    colleges: null,
    subjCodes: null,
    tip: null,
    desk: "",         /* the page's own sidebar: "assist", "arrange" or none */
    deskSaid: "",
    ai: { scope: "", pillar: "", who: "", all: false, prompt: false, said: "" },
    layout: null,
    host: null,
    noted: null
  };

  function session() {
    var magic = null, phrase = null;
    try {
      if (window.CPL_SESSION && typeof CPL_SESSION.get === "function") magic = CPL_SESSION.get();
    } catch (e) { magic = null; }
    if (!magic) {
      try {
        var s = JSON.parse(sessionStorage.getItem("cpl_sb") || "null");
        if (s && typeof s.access_token === "string" && s.access_token.split(".").length === 3 && s.access_token.length > 40) magic = s;
      } catch (e2) { magic = null; }
    }
    try {
      if (window.CPL_TEAM_PHRASE && typeof CPL_TEAM_PHRASE.session === "function") phrase = CPL_TEAM_PHRASE.session();
    } catch (e3) { phrase = null; }
    if (!phrase) {
      try {
        var p = localStorage.getItem("cpl_team_pass");
        if (p) phrase = { teamPass: p, email: "(team)" };
      } catch (e4) { phrase = null; }
    }
    if (!magic && !phrase) return null;
    return { magic: magic, phrase: phrase };
  }

  function headers(extra) {
    var h;
    if (window.CPL_SESSION && typeof CPL_SESSION.authHeaders === "function") h = CPL_SESSION.authHeaders(extra || {});
    else {
      var tok = session() && session().magic && session().magic.access_token;
      h = apiHeaders(tok);
      if (extra) Object.keys(extra).forEach(function (k) { h[k] = extra[k]; });
    }
    if (window.CPL_TEAM_PHRASE && typeof CPL_TEAM_PHRASE.decorateHeaders === "function") {
      CPL_TEAM_PHRASE.decorateHeaders(h, CPL_TEAM_PHRASE.session ? CPL_TEAM_PHRASE.session() : null);
    } else if (session() && session().phrase && session().phrase.teamPass) h["x-team-pass"] = session().phrase.teamPass;
    return h;
  }

  function readBody(r) {
    if (r.text) return r.text().then(function (t) {
      if (!t) return [];
      try { return JSON.parse(t); } catch (e) { return t; }
    });
    if (r.json) return r.json();
    return Promise.resolve([]);
  }
  function totalOf(r) {
    var cr = "";
    try { cr = r.headers && r.headers.get ? (r.headers.get("content-range") || r.headers.get("Content-Range") || "") : ""; } catch (e) { cr = ""; }
    var m = /\/(\d+)\s*$/.exec(cr);
    return m ? +m[1] : null;
  }
  /* A rebuild published newer files (rebuilt(), below): the reads after it go past every cache. */
  var READ = { tag: "" };
  function stamped(url) { return READ.tag ? url + (url.indexOf("?") < 0 ? "?" : "&") + READ.tag : url; }
  function getJSON(url) {
    return fetch(stamped(url)).then(function (r) {
      if (!r.ok) throw new Error(url + " (" + r.status + ")");
      return readBody(r);
    });
  }
  function fetchText(url) {
    return fetch(stamped(url)).then(function (r) {
      if (!r.ok) throw new Error(url + " (" + r.status + ")");
      if (r.text) return r.text().then(function (t) {
        if (t) return t;
        return readBody(r).then(function (j) { return typeof j === "string" ? j : JSON.stringify(j); });
      });
      return readBody(r).then(function (j) { return typeof j === "string" ? j : JSON.stringify(j); });
    });
  }
  function restGet(path, opts) {
    opts = opts || {};
    var h = headers();
    if (opts.count) h.Prefer = "count=exact";
    if (opts.range) h.Range = opts.range;
    return inTime(function (signal) {
      return fetch(REST + path, { headers: h, signal: signal }).then(function (r) {
        return readBody(r).then(function (body) {
          if (!r.ok) {
            var msg = body && body.message ? body.message : ("The read failed (" + r.status + ")");
            var err = new Error(msg);
            err.status = r.status;
            throw err;
          }
          return { rows: Array.isArray(body) ? body : [], total: totalOf(r) };
        });
      });
    });
  }
  /* A read has 20 seconds. The database cuts its own statements at 8, so past that no answer is coming: on 2026-12-29 it stopped
     answering, and the program outcomes said "Loading…" for as long as the page stood open (Sam: "plos stuck loading after a few
     minutes..."). The list then says so and offers Try again. */
  var READ_MS = 20000;
  function inTime(read) {
    var ctl = typeof AbortController === "function" ? new AbortController() : null, t = 0;
    return new Promise(function (yes, no) {
      t = setTimeout(function () { no(new Error("timeout")); if (ctl) ctl.abort(); }, READ_MS);
      read(ctl ? ctl.signal : undefined).then(yes, no);
    }).then(function (x) { clearTimeout(t); return x; }, function (e) { clearTimeout(t); throw e; });
  }

  function esc(s) { return String(s == null ? "" : s); }
  function cleanDetail(s) {
    return esc(s)
      .replace(/ \(403\)$/, "")
      .replace(/Confirmed by Sam/gi, "Confirmed by reviewer")
      .replace(/Sam Lee\s+(bulk|batch)\s+confirm/gi, "Reviewer $1 confirm")
      .replace(/Sam Lee\s+ruling/gi, "Reviewer ruling")
      .replace(/Sam Lee/gi, "Reviewer")
      .replace(/\bby Sam\b/gi, "by reviewer")
      .replace(/Settled,\s*confirmed by a person/gi, "Confirmed by reviewer")
      .replace(/Settled,\s*on the authority rule/gi, "On the authority rule")
      .replace(/\bSettled\b/gi, "Curated")
      /* A working text names the pull request or the memory row it came from. A reader has no use for them, and COBIx is an internal name. */
      .replace(/\bSam['’]s (ruling|decision|call|word)/g, "A reviewer's $1")
      .replace(/\s*\((?:#\d{3,5}|[a-z]+-[a-z0-9-]+-\d{4}-\d\d-\d\d)\)/g, "")
      .replace(/,\s*#\d{3,5}(?=\))/g, "")
      .replace(/\bCOBIx\b/g, "COBI")
      .replace(/[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}/gi, "Reviewer");
  }
  /* A subject's working note also names its session, as (S749). Notes only: in a course's title, (S130) is the fire service's own number. */
  function plainNote(s) { return cleanDetail(s).replace(/\s*\(S[5-9]\d\dn?\)/g, ""); }
  /* Who checked a common exhibit title: COBI alone, a rule or batch a person approved, or a person. */
  var EXH_BY = ["", "AI-checked", "Stamped by a procedure", "Reviewed by a person"];
  function baseStatus(raw) {
    var s = esc(raw).trim();
    if (/^Settled\b/.test(s) || s === "Confirmed by reviewer" || s === "Confirmed by Sam" ||
        s === "Not a topic" || s === "Batch-1 confirmed" || s === "Discipline confirmed" || s === "Reviewed by a person" ||
        s === "AI-checked" || s === "Stamped by a procedure" || s === "In MAP, articulated" || s === "In MAP") return "Curated";
    return "Not curated";
  }
  function alphaKey(s) { return esc(s).trim().replace(/^[^0-9A-Za-z]+/, "").toLowerCase(); }
  function syntheticTitle(tab, row) {
    if (row.pending) return esc(row.pending.proposed);
    var raw = esc(row.title).trim();
    var cleaned = raw
      .replace(/^\d{1,3}(?:[.)]\s+|\s+-\s+)/, "")   // a list's own number ("1. Welding"), never a number of the title's (2-D, 15-Hour)
      .replace(/\s+/g, " ")
      .replace(/\s*…$/, "")
      .trim();
    if (cleaned.length) cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    if (cleaned.length > 82) cleaned = cleaned.slice(0, 79).replace(/\s+\S*$/, "") + "…";
    return cleaned;
  }
  /* uid sets apart a waiting row whose words match a row already in the list (an Another look card is titled by the
     canonical title it asks about). */
  function rowKey(tab, row) { return tab + "|" + esc(row.title) + "|" + esc(row.code) + (row.uid ? "|" + row.uid : ""); }
  function pastName(tab, row) { return tab === "exhibits" && !!row.record; }
  function pastOnly(tab) { return tab === "exhibits" && String(picksOf(state.queueFilter)) === "renamed"; }
  function rowStatus(tab, row) { return pastName(tab, row) ? "Past name" : row.record || state.curated[rowKey(tab, row)] ? "Curated" : baseStatus(row.statusRaw); }
  /* A proposed title is a name that differs from the item's own. A row whose name only waits for a check proposes nothing (Sam's picture of
     3D Animation 1, 2026-12-26), and a long name cut short is no proposal. A row that waits on a question keeps the name it asks about. */
  function rowProposed(tab, row) {
    if (pastName(tab, row)) return row.now || "";
    var t = rowStatus(tab, row) === "Curated" ? "" : syntheticTitle(tab, row), own = esc(row.title).trim();
    return !row.pending && (t === own || (/…$/.test(t) && own.indexOf(t.slice(0, -1)) === 0)) ? "" : t;
  }
  function rowTitle(tab, row) { return state.curated[rowKey(tab, row)] || esc(row.title); }

  /* ── Durable saves (Commons views retirement plan, P0.3) ──────────────────────────────────────────────────
     Subjects and CRs save through CPL_COMMONS_SAVE (commons_save.js), the one writer. Each tab's adapter turns a
     press into rows and never fetches. The shapes are the legacy writers' own, so the daily builds fold them
     unchanged: Subjects is CSR's _CANON_SUBJ4::<discipline> canonical_subj4 (canonical_subj4.js), CRs is the
     cr_reference_decisions row (cr_reference.js saveDecision). A Hold is a list_hold save under the tab's key.
     Wave 2 PR 7: the Subjects adapter also writes CSR's note field, canonical_subj4_notes, under the same key.
     validated_at and validated_by stay on the row for read-back; the validate control left CSR on Sheet 99.
     Wave 2 PR 9: a CR confirm, edit, or Not a topic writes the decision row the old tab wrote
     (group_key, decision, canonical, members, excluded, note). updated_by and updated_at are stamped
     by commons_save.js. A flag is a list_flag on the group's first wording, the old list's key.
     confirm(), edit(), aside(), and flag() never fetch and never open a dialog.
     Wave 3 item 11: Exhibits saves the titles that wait for a person, with the rows the Exhibits tab's Review wrote, so
     kb/_fold_unclassified.py folds them unchanged. Only a row carrying `pending` saves here; a title already in the
     reference is renamed, joined or given its agency and training sites in the title editor (commons_jobs.js, titles).
     The other tabs keep their in-page marks until their own retirement PR gives them an adapter. */
  var SUBJ4_RE = /^[A-Z]{4}$/;
  function otherOwners(code, discipline) {
    var rows = (state.bags && state.bags.subjects && state.bags.subjects.rows) || [];
    return rows.filter(function (r) { return esc(r.title) !== discipline && esc(r.code) === code; }).map(function (r) { return esc(r.title); });
  }
  function canonCollision(row, code) {
    if (!code) return "";
    var own = otherOwners(code, esc(row.title));
    if (!own.length) return "";
    if (typeof window.confirm === "function" && window.confirm(
      code + " is already the common subject code of " + own.join(" and ") +
      ".\n\nTwo disciplines on one code will collide when courses are renumbered. Save anyway?") === false) return "declined";
    return "";
  }
  /* ── Exhibits: the titles that wait for a person ── */
  var EXH_PREFIX = "_UNCLASSIFIED::", EXH_HOLD = "_EXHIBIT_LIST::";
  var EXH_TITLE = "unified_title_assignment", EXH_ISSUER = "issuing_agency_assignment",
    EXH_SUPERSEDES = "unified_title_supersedes", EXH_KEPT = "title_sweep_kept";
  /* A title already in the reference that waits for a new name (kb/exhibits_related.json, one batch an issuer). Its rows
     are the credential override the daily rename dry run reads, and the keep that takes it out of the next batch. */
  var CRED_SUBJ = "subj_override", CRED_PREFIX = "_CREDENTIAL_REVIEW::", CRED_TITLE = "unified_title_override", CRED_KEPT = "cert_rename_kept", CRED_JOIN = "unified_title_merge_confirm";
  var EXH_CONFLICT = "Conflict with the reference";
  /* An ASE certification's title brings ASE as its issuer: the two patterns kb/title_in_use.py reads too. */
  var ASE_ISSUER = "National Institute for Automotive Service Excellence (ASE)";
  var ASE_CERT_TITLE = /^\s*(?:ASE\b|Automotive Services? Excellence\b|National Institute for Automotive Service Excellence\b)/i;
  var ASE_CERT_FORM = /\(ASE\s+(?:[A-Z]\d|xEV)\)\s*$/;
  function exhIssuer(title, issuer) { return ASE_CERT_TITLE.test(title) || ASE_CERT_FORM.test(title) ? ASE_ISSUER : esc(issuer); }
  /* One decided title: its assignment and issuer for each local title, and, over a title a person reviewed, the title
     it replaces. Every row is stamped: the fold moves a reviewed title only for a save newer than its review. */
  function exhRows(p, title, issuer, supersedes) {
    var out = [];
    p.raws.forEach(function (raw) {
      out.push({ course_id: EXH_PREFIX + raw, field: EXH_TITLE, value: title, stamp: true });
      out.push({ course_id: EXH_PREFIX + raw, field: EXH_ISSUER, value: issuer, stamp: true });
      if (supersedes != null) out.push({ course_id: EXH_PREFIX + raw, field: EXH_SUPERSEDES, value: supersedes, stamp: true });
    });
    return out;
  }
  /* Why a press may not save now, or "". A save made before the saved titles are read could replace one unseen. */
  function exhStop(row) {
    if (!row.pending) return "Already in the reference. To change it, use Edit this title in its details.";
    var off = state.readOff.exhibits;
    if (off === "reading") return "Saving waits until the saved titles are read.";
    if (off) return "Saving is off: the latest saves could not be read. Reload to try again.";
    return "";
  }
  /* A rename needs a name of its own. One the reference holds, or one another title here was just given, would combine
     two titles, which is a join, in the title editor. */
  function exhNameTaken(row, title) {
    var rows = (state.bags && state.bags.exhibits && state.bags.exhibits.rows) || [];
    return !!(state.exhTitles && state.exhTitles[title]) || rows.some(function (r) {
      return r !== row && r.pending && r.pending.kind === "rename" && (state.curated[rowKey("exhibits", r)] || r.savedTitle) === title;
    });
  }
  function exhRename(row, title) {
    var p = row.pending;
    if (title === p.current) return exhKept(row);
    if (exhNameTaken(row, title)) return { error: title + " is already in the reference. To join the two, use Edit this title." };
    return { put: [{ course_id: CRED_PREFIX + p.current, field: CRED_TITLE, value: title, stamp: true }], shown: title };
  }
  function exhKept(row) {
    var p = row.pending;
    if (p.kind === "rename") return { put: [{ course_id: CRED_PREFIX + p.current, field: CRED_KEPT, value: p.proposed || p.current, stamp: true }], shown: p.current };
    return { put: p.raws.map(function (raw) { return { course_id: EXH_PREFIX + raw, field: EXH_KEPT, value: p.proposed, stamp: true }; }), shown: p.current };
  }
  function exhSave(row, title, issuer) {
    if (row.pending.kind === "rename") return exhRename(row, title);
    var p = row.pending, iss = issuer == null ? exhIssuer(title, p.issuer) : esc(issuer).trim();
    return { put: exhRows(p, title, iss, p.current || null), shown: title };
  }
  var ADAPTERS = {
    exhibits: {
      saves: function (row) { return !!row.pending; },
      key: function (row) { return row.pending && row.pending.kind === "rename" ? CRED_PREFIX + row.pending.current : row.pending && row.pending.raws.length === 1 ? EXH_PREFIX + row.pending.raws[0] : EXH_HOLD + esc(row.uid); },
      holdKey: function (row) { return EXH_HOLD + esc(row.uid); },
      confirmLabel: "Use proposed title",
      confirmAllLabel: function (n) { return n === 1 ? "Use proposed title" : "Use " + n + " proposed titles"; },
      asideLabel: "Keep current title",
      /* A conflict, a title someone already saved, and a name with no official source each wait for their own press. */
      bulk: function (row) { var p = row.pending; return !!p && p.kind !== "title" || (!!p && !p.conflict && !p.saved && !p.needsName); },
      confirm: function (row) {
        var stop = exhStop(row);
        if (stop) return { error: stop };
        if (!row.pending.proposed) return { error: "No title is proposed. Use Edit to type one." };
        return exhSave(row, row.pending.proposed);
      },
      edit: function (row, text, issuer) {
        var stop = exhStop(row), title = esc(text).replace(/\s+/g, " ").trim(), p = row.pending;
        if (stop) return { error: stop };
        if (!title) return { error: "Type a title first." };
        if (p.kind === "look" && title === p.current) return exhKept(row);
        return exhSave(row, title, issuer);
      },
      aside: function (row) {
        var stop = exhStop(row), p = row.pending;
        if (stop) return { error: stop };
        if (p.kind !== "title") return exhKept(row);
        return exhSave(row, p.saved || p.raws[0].trim());
      },
      hold: function (row, note) {
        if (!row.pending) return { error: exhStop(row) };
        return { put: [saver().holdRow(EXH_HOLD + esc(row.uid), note)] };
      },
      /* A first title is taken back whole. Over a reviewed title the earlier rows are written again, with nothing
         superseded, so the reference reads as it did and the card stays open. */
      undo: function (row, kind, plan) {
        var p = row.pending, keptOnly = plan && plan.put && plan.put[0] && plan.put[0].field === EXH_KEPT;
        function keys(fields) {
          var out = [];
          p.raws.forEach(function (raw) { fields.forEach(function (f) { out.push({ course_id: EXH_PREFIX + raw, field: f }); }); });
          return out;
        }
        if (p.kind === "rename") return { take: [{ course_id: CRED_PREFIX + p.current, field: (plan && plan.put && plan.put[0] || {}).field || CRED_TITLE }] };
        if (p.kind === "look" && (kind === "aside" || keptOnly)) return { take: keys([EXH_KEPT]) };
        if (p.kind === "look" || p.conflict) return { put: exhRows(p, p.kind === "look" ? p.current : p.saved, esc(p.issuer), "") };
        return { take: keys([EXH_TITLE, EXH_ISSUER]) };
      },
      read: function (rows) { return readExhibitSaves(rows || []); },
      settle: settleExhibits,
      editLabel: "Common title",
      editValue: function (row) { return row.pending ? row.pending.proposed || row.pending.current || row.pending.raws[0].trim() : ""; },
      /* A rename carries the title's name only; its issuer stays as the reference has it. */
      secondLabel: function (row) { return row.pending && row.pending.kind === "rename" ? "" : "Issuer"; },
      secondValue: function (row) { return row.pending ? exhIssuer(row.pending.proposed, row.pending.issuer) : ""; }
    },
    subjects: {
      key: function (row) { return "_CANON_SUBJ4::" + esc(row.title); },
      confirm: function (row) {
        var code = esc(row.code).trim();
        if (!SUBJ4_RE.test(code)) return { error: "No common subject code to confirm. Use Edit to add one." };
        return { put: [{ course_id: ADAPTERS.subjects.key(row), field: "canonical_subj4", value: code }], shown: code };
      },
      edit: function (row, text) {
        var code = esc(text).trim().toUpperCase();
        if (!SUBJ4_RE.test(code)) return { error: "A common subject code is four capital letters, like ENGL." };
        return { put: [{ course_id: ADAPTERS.subjects.key(row), field: "canonical_subj4", value: code }], shown: code };
      },
      note: function (row, text) {
        return { put: [{ course_id: ADAPTERS.subjects.key(row), field: "canonical_subj4_notes", value: String(text == null ? "" : text) }], shown: String(text == null ? "" : text) };
      },
      hold: function (row, note) { return { put: [saver().holdRow(ADAPTERS.subjects.key(row), note)] }; },
      read: function () { return readCuration("_CANON_SUBJ4::", ["canonical_subj4", "canonical_subj4_notes", "validated_at", "validated_by", "list_hold"]); },
      editLabel: "Common subject code",
      editValue: function (row) { return esc(row.code); }
    },
    crs: {
      key: function (row) { return esc(row.code); },
      holdKey: function (row) { return "_CR_LIST::" + esc(row.code); },
      confirm: function (row) {
        if (!esc(row.code)) return { error: "This row has no group key to save under." };
        return { decide: [crPayload(row, "confirmed", esc(row.title))], shown: esc(row.title) };
      },
      edit: function (row, text) {
        var t = esc(text).trim();
        if (!t) return { error: "Type the wording first." };
        if (!esc(row.code)) return { error: "This row has no group key to save under." };
        return { decide: [crPayload(row, "confirmed", t)], shown: t };
      },
      aside: function (row) {
        if (!esc(row.code)) return { error: "This row has no group key to save under." };
        return { decide: [crPayload(row, "not_a_topic", esc(row.title))], shown: esc(row.title) };
      },
      flag: function (row, on) {
        var rec = (row.cr && row.cr.own && row.cr.own[0]) || "";
        if (!rec) return { error: "This group has no wording to flag." };
        return { put: [{ course_id: "_CR_LIST::" + rec, field: "list_flag", value: on ? new Date().toISOString() : "" }] };
      },
      hold: function (row, note) { return { put: [saver().holdRow(ADAPTERS.crs.holdKey(row), note)] }; },
      read: function () { return readCuration("_CR_LIST::", ["list_hold", "list_flag"]); },
      editLabel: "Common wording",
      editValue: function (row) { return syntheticTitle("crs", row) || esc(row.title); }
    }
  };
  function saver() { return window.CPL_COMMONS_SAVE || null; }
  function adapterFor(tab) {
    var a = ADAPTERS[tab], S = saver();
    if (!a || !S) return null;
    if (!a._checked) { S.adapter(a); a._checked = true; }
    return a;
  }
  /* A tab may save some of its rows only (Exhibits: the waiting ones). The rest keep the read-only round. */
  function savesRow(tab, row) { var a = ADAPTERS[tab]; return !!a && (!a.saves || a.saves(row)); }
  function bulkOk(a, row) { return !a.confirm(row).error && (!a.bulk || a.bulk(row)); }
  function loadSaver() {
    if (saver()) return Promise.resolve(saver());
    return new Promise(function (res) {
      function done() { res(saver()); }
      if (window.CPL_TABS && CPL_TABS.loadScript) { CPL_TABS.loadScript("commons_save.js", "CPL_COMMONS_SAVE", done); return; }
      var sc = document.createElement("script");
      sc.src = courseAsset("commons_save.js");
      sc.onload = done; sc.onerror = done;
      document.head.appendChild(sc);
    });
  }
  /* Live saves under one key prefix, Range-paginated (Rule 10 b). reviewer_label, never reviewer_email: the anon
     key cannot read the email (tests/kb_curation_no_anon_email.test.js). */
  function readCuration(prefix, fields) {
    var out = [], size = 1000;
    function page(from) {
      var q = "kb_curation?select=course_id,field,value,reviewed_at,reviewer_label&course_id=like." + encodeURIComponent(prefix) + "*" +
        "&field=in.(" + fields.join(",") + ")&order=course_id,field";
      return restGet(q, { range: from + "-" + (from + size - 1) }).then(function (res) {
        var rows = res.rows || [];
        out = out.concat(rows);
        return rows.length === size ? page(from + size) : out;
      });
    }
    return page(0);
  }
  /* Every saved name and combination, for the Combinations waiting filter alone. It is the one wide read here, so it never turns saving off:
     a failure, or no answer in 10 seconds, only leaves that filter out until the next opening. */
  function readJoins() {
    var timer = null, late = new Promise(function (ok) { timer = setTimeout(function () { ok([]); }, 10000); });
    return Promise.race([readCuration(CRED_PREFIX, [CRED_TITLE, CRED_JOIN]).catch(function () { return []; }), late])
      .then(function (rows) { clearTimeout(timer); return rows; });
  }
  /* The live saves behind the waiting exhibit titles (their own keys only, 40 to a request), the holds, and the combinations. A read of the
     first two with no answer in 20 seconds fails, and a failed read turns saving off (exhStop). */
  function readExhibitSaves(rows) {
    var ids = [], jobs = [readCuration(EXH_HOLD, ["list_hold"]), readJoins()], timer = null;
    rows.forEach(function (r) {
      if (!r.pending) return;
      if (r.pending.kind === "rename") ids.push(CRED_PREFIX + r.pending.current);
      else r.pending.raws.forEach(function (raw) { ids.push(EXH_PREFIX + raw); });
    });
    for (var i = 0; i < ids.length; i += 40) {
      var list = ids.slice(i, i + 40).map(function (id) { return encodeURIComponent('"' + id.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"'); });
      jobs.push(restGet("kb_curation?select=course_id,field,value,reviewed_at,reviewer_label&course_id=in.(" + list.join(",") + ")&field=in.(" +
        [EXH_TITLE, EXH_SUPERSEDES, EXH_KEPT, CRED_TITLE, CRED_KEPT].join(",") + ")&order=course_id,field", { range: "0-999" }).then(function (res) { return res.rows || []; }));
    }
    var late = new Promise(function (ok, no) { timer = setTimeout(function () { no(new Error("no answer")); }, 20000); });
    return Promise.race([Promise.all(jobs), late]).then(function (parts) { clearTimeout(timer); return [].concat.apply([], parts); },
      function (e) { clearTimeout(timer); throw e; });
  }
  /* A waiting title someone decided since the nightly files were built is decided here too. */
  function settleExhibits(rows, live) {
    var by = {};
    live.forEach(function (r) { by[r.course_id + "|" + r.field] = r; });
    function at(r) { return (r && Date.parse(r.reviewed_at || "")) || 0; }
    rows.forEach(function (row) {
      var p = row.pending, done = false, title = "";
      if (!p) return;
      if (p.kind === "rename") {
        var name = by[CRED_PREFIX + p.current + "|" + CRED_TITLE], keep = by[CRED_PREFIX + p.current + "|" + CRED_KEPT];
        if (at(name) > p.built && esc(name.value) && esc(name.value) !== p.current) { done = true; title = row.savedTitle = esc(name.value); }
        else if (at(keep) > p.built && esc(keep.value) === (p.proposed || p.current)) { done = true; title = p.current; }
      } else if (p.kind === "look") {
        done = p.raws.some(function (raw) {
          var kept = by[EXH_PREFIX + raw + "|" + EXH_KEPT], sup = by[EXH_PREFIX + raw + "|" + EXH_SUPERSEDES], t = by[EXH_PREFIX + raw + "|" + EXH_TITLE];
          if (at(kept) > p.built && esc(kept.value)) { title = p.current; return true; }
          if (at(sup) > p.built && esc(sup.value) === p.current) { title = t ? esc(t.value) : ""; return true; }
          return false;
        });
      } else {
        var saved = by[EXH_PREFIX + p.raws[0] + "|" + EXH_TITLE], v = saved ? esc(saved.value).trim() : "";
        /* Undo writes the saved title again and clears the title it replaced, so its new time decides nothing. */
        var over = by[EXH_PREFIX + p.raws[0] + "|" + EXH_SUPERSEDES], undone = !!over && !esc(over.value) && v === p.saved.trim();
        done = p.conflict ? (!v || (at(saved) > p.built && !undone)) : !!v;
        title = v || p.current || "";
      }
      if (!done) return;
      row.statusRaw = "Reviewed by a person";
      row.queues = {};
      if (title) row.fields = [{ label: "Saved title", value: title }].concat(row.fields || []);
    });
    /* A combination a person saved, not yet joined by the build: its title is still listed here. A title that belongs to a family of that
       name stays its own title (Sam, 2026-11-11: each ASE bundle does), so it never waits. */
    rows.forEach(function (row) {
      var join = by[CRED_PREFIX + row.title + "|" + CRED_JOIN], name = by[CRED_PREFIX + row.title + "|" + CRED_TITLE], to = join ? esc(join.value).trim() : "";
      if (row.pending || !to || !name || esc(name.value).trim() !== to || to === row.title || (state.famOf || {})[row.title] === to) return;
      row.queues = Object.assign({}, row.queues, { waiting: true });
      row.fields = [{ label: "Combination waiting", value: "Saved as one title with " + to + ". The nightly build joins them." }].concat(row.fields || []);
    });
  }
  function holdNote(v) {
    var o = v;
    if (typeof v === "string") { try { o = JSON.parse(v); } catch (e) { o = { note: v }; } }
    return o && typeof o === "object" ? (o.note || "held") : "held";
  }
  /* Person-settled read-back: the live saves decide Curated and Held, whatever the baked file says. A person's
     save outranks any machine row (CPL_COMMONS_SAVE.settled). */
  function applyLive(tab, rows) {
    var a = ADAPTERS[tab], S = saver();
    if (!a || !S || !rows) return Promise.resolve(rows);
    var saves = {};
    if (a.settle) state.readOff[tab] = "reading";
    return a.read(rows).then(function (live) {
      if (a.settle) { state.readOff[tab] = ""; a.settle(rows, live || []); }
      (live || []).forEach(function (r) { var k = r.course_id + "|" + r.field; (saves[k] = saves[k] || []).push(r); });
      rows.forEach(function (row) {
        var rk = rowKey(tab, row);
        var hk = (a.holdKey ? a.holdKey(row) : a.key(row)) + "|list_hold";
        var hold = S.settled(saves[hk] || []);
        if (hold && String(hold.row.value || "") !== "") state.held[rk] = holdNote(hold.row.value);
        if (tab === "subjects") {
          var won = S.settled(saves[a.key(row) + "|canonical_subj4"] || []);
          if (won && won.person && SUBJ4_RE.test(esc(won.row.value))) {
            row.code = row.primary = esc(won.row.value);
            row.statusRaw = "Settled, confirmed by a person";
          }
          var noted = S.settled(saves[a.key(row) + "|canonical_subj4_notes"] || []);
          if (noted && noted.row && noted.row.value != null) row.note = String(noted.row.value);
        }
      });
      if (tab === "crs") {
        var flags = {};
        (live || []).forEach(function (r) {
          if (r.field === "list_flag" && String(r.value || "") !== "") flags[r.course_id] = 1;
        });
        rows.forEach(function (row) {
          var own = (row.cr && row.cr.own) || [];
          row.flagged = own.some(function (rec) { return flags["_CR_LIST::" + rec]; });
          if (row.queues) row.queues.flagged = !!row.flagged;
        });
      }
      return rows;
    }, function () { if (a.settle) state.readOff[tab] = "failed"; return rows; });
  }
  function fmt(n) {
    if (n == null || n === "") return "";
    var x = Number(n);
    if (!isFinite(x)) return esc(n);
    return String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function entryLabel(url) {
    var m = /^https?:\/\/([^/?#]+)([^?#]*)/i.exec(url || "");
    if (!m) return url || "";
    return m[1].replace(/^www\./i, "") + (m[2] || "").replace(/\/+$/, "");
  }
  function subjOfTop(code) {
    var four = esc(code).slice(0, 4);
    return TOP_TO_SUBJ[four] || "";
  }
  function commonSubject(tab, row) {
    if (tab === "courses") {
      var primary = esc(row.primary);
      var sec = esc(row.secondary);
      return primary ? (sec ? primary + " (+ " + sec + ")" : primary) : "—";
    }
    if (tab === "crs") {
      var p = esc(row.primary), s = esc(row.secondary);
      return p ? (s ? p + " (+ " + s + ")" : p) : "—";
    }
    if (tab === "exhibits" && row.record) return "—";
    if (tab === "exhibits") {
      var code = esc(row.primary), called = (state.subjNames || {})[code], more = esc(row.secondary);
      return code ? code + (called ? " " + called : "") + (more ? " (+ " + more + ")" : "") : state.subjUnread ? "Not read" : "None yet";
    }
    if (tab === "programs" || tab === "program_plos") {
      var top = esc(row.topTitle || row.subject);
      var hint = subjOfTop(row.topCode || "");
      if (top && hint) return top + " (" + hint + ")";
      return top || hint || "—";
    }
    if (tab === "course_slos") return esc(row.subject) || "—";
    return "";
  }
  function lookupGlossary(word) {
    var i;
    for (i = 0; i < GLOSSARY.length; i++) {
      if (new RegExp("^(?:" + GLOSSARY[i].re + ")$").test(word)) return GLOSSARY[i].def;
    }
    return null;
  }

  function field(label, value) {
    var v = cleanDetail(value);
    if (!esc(v).trim()) return null;
    return { label: label, value: v };
  }
  function fieldsOf(pairs) {
    return pairs.map(function (p) { return field(p[0], p[1]); }).filter(Boolean);
  }
  /* The registry file's own labels, in the page's words; "" leaves one out. Its words for a file or a run are left out of the values too. */
  var REG_LABEL = { "Entry-point link": "", "Entry-point link basis": "", "Registry sequence source": "", "Last reader check": "", "Recorded in": "", "PPM mapper host (registry sequence_host)": "Mapper host", "Host listed on the PPM member list": "Host on the member list",
    "On PPM member list (programmapper.org/ppm-schools, copied Oct 21, 2026)": "On the PPM member list", "Mapper access for COBI's reader": "Access for COBI's reader", "Reader note": "Note", "Active COCI programs at this college": "Active COCI programs",
    "Issuer name variants in COBI": "Other names in COBI", "MAP exhibits naming this issuer": "MAP exhibits", "MAP exhibits naming this trainer": "MAP exhibits", "Adopting colleges (chatbox_credentials)": "Adopting colleges" };
  function fromArrays(pack) {
    var L = pack.L || [];
    return (pack.R || []).map(function (r) {
      var f = [];
      var i;
      for (i = 0; i < L.length; i++) {
        var v = r[5 + i];
        if (v == null || v === "") continue;
        var label = L[i] in REG_LABEL ? REG_LABEL[L[i]] : L[i];
        if (label) f.push({ label: label, value: cleanDetail(v).replace(/ \((?:kb\/|registry )[^)]*\)/g, "") });
      }
      var code = r[2] == null ? "" : String(r[2]);
      return {
        title: r[0] == null ? "" : String(r[0]),
        statusRaw: r[1] == null ? "" : String(r[1]),
        code: code,
        also: r[3] == null ? "" : String(r[3]),
        primary: r[4] == null ? "" : String(r[4]),
        secondary: r[3] == null ? "" : String(r[3]),
        entryUrl: /^https?:/i.test(code) ? code : "",
        fields: f
      };
    });
  }

  /* What the Minimum Qualifications handbook (20th edition) says of each discipline, by its common subject code: kb/status/mq_view.json. The
     handbook prints four codes under two names; the row that carries our name stands for the code. */
  var MQ_VIEW = "kb/status/mq_view.json";
  var MQ_RULE = { license_53410_1: "A license can stand in for a degree", credential_required: "A credential is required", noncredit_53412: "Its own rule for noncredit",
    apprenticeship_53413: "Apprenticeship instructors have their own rule", dsps_53414: "Disabled student programs and services have their own rule",
    learning_assistance_53415: "Learning assistance has its own rule", work_experience_53416: "Work experience has its own rule", licensed_occupations_53417: "A licensed occupation" };
  function handbook(file) {
    var by = {};
    ((file && file.rows) || []).forEach(function (r) {
      var at = by[r.code] = by[r.code] || { names: [], row: r, types: [] };
      at.names.push(r.name);
      at.types = at.types.concat(r.types || []);   /* a subject the handbook lists twice is on both lists */
      if (r.name === r.our_name) at.row = r;
    });
    return function (code, name) {
      var at = by[code]; if (!at) return { row: {}, fields: [] };
      var types = (at.row.types || []).concat(at.types), r = Object.assign({}, at.row, { types: types.filter(function (t, i) { return types.indexOf(t) === i; }) }), P = file.provisions || {}, rules = r.provisions || [];
      /* What a rule says of this discipline: the license or the certificate it names, or only the section that holds it. */
      function own(k) { var d = (P[k] && P[k].disciplines || {})[r.name] || ""; return (MQ_RULE[k] || P[k] && P[k].words || k) + (d && !/^53\d{3}/.test(d) ? ": " + d : ""); }
      function section(k) { return /^CCR/.test(P[k] && P[k].section || "") ? P[k].section : ""; }
      return { row: r, fields: [
        ["Name in the handbook", at.names.filter(function (n) { return n !== name; }).join("; ")],
        ["Areas included", r.areas || ""],
        ["Minimum qualification", (r.types || []).map(function (t) { return file.types[t]; }).join(". Also: ")],
        ["Title 5 rule", rules.map(own).join("; ")],
        ["Title 5 section", r.cite || rules.map(section).filter(Boolean).join("; ")],
        ["State noncredit categories", (r.noncredit_categories || []).join(", ")],
        ["To look at", (r.gaps || []).join(" ")]
      ] };
    };
  }
  function loadSubjects() {
    return Promise.all([
      getJSON("kb/discipline_canonical_subj4.json"),
      getJSON("kb/reference/subject_synthesized_drafts.json").catch(function () { return {}; }),
      getJSON("kb/top_cip_map.json").catch(function () { return {}; }),
      getJSON("kb/reference/cip_families_2020.json").catch(function () { return {}; }),
      fetchText("unified_courses_index.js").catch(function () { return ""; }),
      filterFile(),
      getJSON(MQ_VIEW).catch(function () { return null; })
    ]).then(function (three) {
      var says = handbook(three[6]);
      var cipFam = (three[3] && three[3].families) || {}, own = (three[5] || {}).subjects || {}, localCodes = own.local_codes;
      META.local_codes.asOfCount = own.local_codes_all;
      // Common courses by subject prefix and kind: C-IDs, CCNs and M-IDs (Sam, 2026-12-19).
      var byPrefix = {};
      try {
        var t = String(three[4] || ""), at = t.indexOf("[");
        if (at >= 0) JSON.parse(t.slice(at).replace(/;\s*$/, "")).forEach(function (r) {
          if (!r || !r[0]) return;
          var kind = r[3] === "Course" ? "mid" : r[3] === "C-ID" ? "cid" : r[3] === "CCN-ID" ? "ccn" : "";
          if (!kind) return;
          var pre = String(r[0]).split(/\s+/)[0];
          byPrefix[pre] = byPrefix[pre] || { mid: 0, cid: 0, ccn: 0 };
          byPrefix[pre][kind] += 1;
        });
      } catch (e) { byPrefix = {}; }
      var j = three[0] || {};
      var drafts = (three[1] && three[1].subjects) || {};
      var cipMap = (three[2] && three[2].map) || {};
      var discs = j.disciplines || {};
      state.subjCodes = Object.keys(discs).map(function (name) { return discs[name].canonical_subj4; }).filter(Boolean);
      state.subjCodes = state.subjCodes.filter(function (c, i) { return state.subjCodes.indexOf(c) === i; }).sort();
      var codeCount = {};
      Object.keys(discs).forEach(function (name) {
        var c = esc((discs[name] || {}).canonical_subj4);
        if (c) codeCount[c] = (codeCount[c] || 0) + 1;
      });
      var rows = Object.keys(discs).map(function (name) {
        var d = discs[name] || {};
        var who = esc(d.reviewed_by);
        var person = who && !/@bot\b/i.test(who) && !/^csr-/i.test(who);
        /* A code two disciplines share is not settled: Curate still has to confirm or change it, and Confirm
           as it stands then asks before the write (COBIx, #5249). Production held 0 shared codes on 2026-12-21. */
        var shared = d.canonical_subj4 && codeCount[d.canonical_subj4] > 1;
        var raw = (!d.canonical_subj4 || shared) ? "Needs review" : (person ? "Settled, confirmed by a person" : "Settled, on the authority rule");
        var dr = drafts[name] || {};
        var top6 = d.top_modal_6digit || "";
        var cip = top6 && cipMap[top6] ? cipMap[top6] : null;
        var prefixes = [d.canonical_subj4].concat(d.cid_subject_codes || [], d.ccn_subject_code ? [d.ccn_subject_code] : []).filter(Boolean);
        var cc = { mid: 0, cid: 0, ccn: 0 };
        prefixes.filter(function (x, i) { return prefixes.indexOf(x) === i; }).forEach(function (x) {
          var c = byPrefix[x]; if (!c) return; cc.mid += c.mid; cc.cid += c.cid; cc.ccn += c.ccn;
        });
        var ccTotal = cc.mid + cc.cid + cc.ccn;
        var ccText = Object.keys(byPrefix).length ? fmt(ccTotal) + ": " + fmt(cc.cid) + " C-ID" + (cc.cid === 1 ? "" : "s") + ", " + fmt(cc.ccn) + " CCN" + (cc.ccn === 1 ? "" : "s") + ", " + fmt(cc.mid) + " M-ID" + (cc.mid === 1 ? "" : "s") : (d.total_mids != null ? fmt(d.total_mids) + " M-IDs" : "");
        var fam = cip ? String(cip.cip).slice(0, 2) : "";
        var variants = d.local_subject_variants || {};
        var vk = Object.keys(variants).sort(function (a, b) { return variants[b] - variants[a]; });
        var basis = [];
        basis.push(name + " is on the state's Minimum Qualifications list for faculty. Each discipline there gets one common subject code.");
        if (d.canonical_subj4) basis.push("Code " + d.canonical_subj4 + ": " + (plainNote(d.basis_words) || "chosen by the Common Subjects Reference") + ".");
        basis.push((d.cid_subject_codes || []).length || d.ccn_subject_code
          ? "Statewide codes: " + [(d.cid_subject_codes || []).length ? "C-ID " + d.cid_subject_codes.join(", ") : "", d.ccn_subject_code ? "CCN " + d.ccn_subject_code : ""].filter(Boolean).join("; ") + "."
          : "No C-ID or CCN subject code yet.");
        if (vk.length) basis.push("Local subject codes, with their courses: " + vk.slice(0, 6).map(function (k) { return k + " " + fmt(variants[k]); }).join(", ") + (vk.length > 6 ? ", and " + fmt(vk.length - 6) + " more" : "") + ".");
        if (top6) basis.push("Most common TOP code: " + top6 + (d.top_modal_title ? " " + d.top_modal_title : "") + ". TOP and CIP never decide the subject.");
        if (d.reviewed_at) basis.push((person ? "Confirmed by a person on " : "Accepted in a reviewed batch on ") + d.reviewed_at.slice(0, 10) + ".");
        var narrative = { noSlos: true };
        if (dr.description) { narrative.description = dr.description; narrative.descriptionSource = "Synthesized draft. " + (dr.description_from || ""); }
        if (dr.plos && dr.plos.length) narrative.plos = dr.plos.map(function (t, i) { return { text: t, source: i === dr.plos.length - 1 ? "Synthesized draft. " + (dr.plos_from || "") : "" }; });
        if (dr.skills && dr.skills.length) narrative.skills = [{ text: dr.skills.join(" · "), source: "Synthesized draft. " + (dr.skills_from || "") }];
        var mq = says(d.canonical_subj4, name);
        return {
          title: name,
          statusRaw: raw, mq: mq.row,
          code: d.canonical_subj4 || "", localCodes: localCodes ? localCodes[d.canonical_subj4] || 0 : null, noncreditTitles: (own.noncredit_titles || {})[d.canonical_subj4] || 0,
          primary: d.canonical_subj4 || "",
          note: plainNote(d._notes),
          secondary: "",
          noSlos: true,
          narrative: narrative,
          basis: basis,
          fields: fieldsOf([
            ["Reviewed on", (d.reviewed_at || "").slice(0, 10)],
            ["Common courses", ccText],
            ["Local courses", d.local_subject_total != null ? fmt(d.local_subject_total) : ""],
            ["CIP sector", fam ? fam + (cipFam[fam] ? " " + cipFam[fam] : "") : ""],
            ["CIP code", cip ? cip.cip + " " + cip.title + " (" + Math.round((cip.share || 0) * 100) + "% of " + fmt(cip.programs || 0) + " programs with this TOP code)" : ""],
            ["TOP code", top6 ? top6 + (d.top_modal_title ? " " + d.top_modal_title : "") : ""],
            ["TOP category", d.top_category_title ? (d.top_category_2digit ? d.top_category_2digit + " " : "") + d.top_category_title : ""],
            ["C-ID subject codes", (d.cid_subject_codes || []).join(", ")]
          ].concat(mq.fields))
        };
      });
      return { rows: rows, total: rows.length };
    });
  }

  function courseRow(r) {
    var id = esc(r[0]);
    var prefix = id.split(/\s+/)[0] || "";
    return {
      title: r[1] || id,
      statusRaw: "Needs review",
      code: id,
      primary: /^[A-Z]{2,4}$/.test(prefix) ? prefix : "",
      secondary: "",
      fields: fieldsOf([
        ["M-ID", id],
        ["Units", r[4] == null ? "" : String(r[4])],
        ["Local subject codes", r[2] || ""]
      ])
    };
  }
  function parseCourseIndex(text) {
    var i = String(text).indexOf("[");
    if (i < 0) return [];
    var data = JSON.parse(String(text).slice(i).replace(/;\s*$/, ""));
    return data.filter(function (r) { return r && r[3] === "Course"; }).map(courseRow);
  }
  /* Course files come through COBI's own loader so a deploy's stamp (CPL_TABS.assetUrl,
   * scripts/stamp_asset_versions.py) keeps a cached copy from outliving a deploy. This view
   * loads them itself and never waits on another tab to have loaded them (retirement plan P0.1). */
  function courseAsset(src) {
    try { if (window.CPL_TABS && CPL_TABS.assetUrl) return CPL_TABS.assetUrl(src); } catch (e) { /* fail open */ }
    return src;
  }
  var detailsWaiters = null;
  function loadCourseDetails(cb) {
    if (window.CPL_UC_DETAILS) { cb(); return; }
    if (detailsWaiters) { detailsWaiters.push(cb); return; }
    detailsWaiters = [cb];
    function done() {
      var list = detailsWaiters || [];
      detailsWaiters = null;
      if (!window.CPL_UC_DETAILS) window.CPL_UC_DETAILS = {};
      list.forEach(function (f) { try { f(); } catch (e) { /* one waiter never blocks the rest */ } });
    }
    if (window.CPL_TABS && CPL_TABS.loadScript) { CPL_TABS.loadScript("unified_courses_details.js", "CPL_UC_DETAILS", done); return; }
    var s = document.createElement("script");
    s.src = courseAsset("unified_courses_details.js");
    s.onload = done; s.onerror = done;
    document.head.appendChild(s);
  }
  /* The rows two key numbers count, by name (kb/_build_commons_filters.py). Read with the list; a file that cannot be read is said beside
     its filter, and the filter shows no count, so it never reads as none. */
  var FILTER_FILE = "kb/status/commons_filters.json";
  function filterFile() { return getJSON(FILTER_FILE).catch(function () { return null; }); }
  function markRows(tab, rows, file, nameOf) {
    return file.then(function (f) {
      state.unmarked[tab] = !(f && f[tab]);
      if (f && f[tab]) Object.keys(f[tab]).forEach(function (id) {
        var on = {};
        f[tab][id].forEach(function (x) { on[x] = 1; });
        rows.forEach(function (r) { if (on[nameOf(r)] === 1) (r.queues = r.queues || {})[id] = 1; });
      });
      return rows;
    });
  }
  function filterUnread(tab) {
    return !!state.unmarked[tab] && !!QUEUES[tab] && QUEUES[tab].list.some(function (f) { return f.file && picksOf(state.queueFilter).indexOf(f.id) >= 0; });
  }
  function loadCourses() {
    var file = filterFile();
    return fetchText(courseAsset("unified_courses_index.js")).then(function (text) {
      return markRows("courses", parseCourseIndex(text), file, function (r) { return r.code; });
    }).then(function (rows) { return { rows: rows, total: rows.length }; });
  }
  function enrichCourses(rows) {
    var ids = rows.map(function (r) { return r.code; }).filter(Boolean);
    if (!ids.length) return Promise.resolve();
    var q = "kb_curation?select=course_id,field,value&field=in.(cross_listed_disciplines,discipline)&course_id=in.(" +
      ids.map(function (id) { return '"' + id.replace(/"/g, "") + '"'; }).join(",") + ")";
    return restGet(q).then(function (res) {
      var by = {};
      (res.rows || []).forEach(function (row) {
        if (!row || !row.course_id) return;
        by[row.course_id] = by[row.course_id] || {};
        by[row.course_id][row.field] = row.value;
      });
      rows.forEach(function (r) {
        var hit = by[r.code];
        if (!hit) return;
        if (hit.cross_listed_disciplines) r.secondary = cleanDetail(hit.cross_listed_disciplines);
        if (hit.discipline || hit.cross_listed_disciplines) r.statusRaw = "Discipline confirmed";
      });
    }).catch(function () { /* the course list still draws; the cross-list read is named in the source line */ });
  }

  /* A read that never answers must not leave "Reading this list" up (the old tab's deadline, COBIx #2921). */
  function crTimed(url, what, head) {
    var ms = Number(window.CPL_READ_TIMEOUT_MS) > 0 ? Number(window.CPL_READ_TIMEOUT_MS) : 45000;
    var ctl = typeof AbortController === "function" ? new AbortController() : null;
    return new Promise(function (resolve, reject) {
      var settled = false;
      var timer = setTimeout(function () {
        if (ctl) { try { ctl.abort(); } catch (e) { /* already settled */ } }
        fail(new Error(what + " did not answer within " + Math.round(ms / 1000) + " seconds. Reload to try again."));
      }, ms);
      function ok(v) { if (settled) return; settled = true; clearTimeout(timer); resolve(v); }
      function fail(e) { if (settled) return; settled = true; clearTimeout(timer); reject(e); }
      fetch(url, { headers: head || headers(), signal: ctl ? ctl.signal : undefined }).then(function (r) {
        if (!r.ok) throw new Error(what + " (" + r.status + ")");
        return readBody(r).then(function (body) { return { rows: Array.isArray(body) ? body : [], body: body }; });
      }).then(ok, function (e) {
        fail(e && e.name === "AbortError"
          ? new Error(what + " did not answer within " + Math.round(ms / 1000) + " seconds. Reload to try again.")
          : e);
      });
    });
  }
  function crPayload(row, decision, canonical) {
    return {
      group_key: esc(row.code),
      decision: decision,
      canonical: canonical,
      members: (row.members || []).slice(),
      excluded: (row.excluded || []).slice(),
      note: row.note ? String(row.note) : null
    };
  }
  function crSettles(decision) { return decision === "confirmed" || decision === "not_a_topic"; }
  function crStatus(decision, auto) {
    if (decision === "confirmed") return "Confirmed by reviewer";
    if (decision === "not_a_topic") return "Not a topic";
    if (decision === "split") return "Split";
    if (decision === "deferred") return "Needs review";
    if (auto) return "Folded by a rule";
    return "Needs review";
  }
  function crQueue(row, named) {
    var c = row.cr || {};
    var decision = c.decision && c.decision !== "cleared" ? c.decision : "";
    var added = (c.members || []).filter(function (rec) { return (c.own || []).indexOf(rec) < 0; });
    var needs = c.wordings > 1 || added.length > 0;
    var settles = crSettles(decision);
    var open = !c.acts_automatically && !settles && (c.own || []).some(function (rec) { return !named[rec]; });
    return {
      todo: needs && !decision,
      suggested: !!(c.acts_automatically && needs && !decision),
      auto: !!(c.acts_automatically && needs),
      held: (c.screens || []).length > 0,
      done: !!decision,
      open: open,
      names: !!(c.official_id && c.title_divergent && !settles),
      solo: !needs,
      flagged: !!row.flagged
    };
  }
  function crNamed(rows) {
    var named = {};
    rows.forEach(function (row) {
      var c = row.cr;
      if (!c || !crSettles(c.decision)) return;
      var ex = c.excluded || [];
      (c.members || []).forEach(function (rec) { if (ex.indexOf(rec) < 0) named[rec] = 1; });
    });
    return named;
  }
  function crStampQueues(rows) {
    var named = crNamed(rows);
    state.crNamed = named;
    rows.forEach(function (row) { row.queues = crQueue(row, named); });
    return rows;
  }
  function crGroupRow(g, live) {
    var d = live || null;
    var decision = "";
    if (d) decision = d.decision && d.decision !== "cleared" ? d.decision : "";
    else if (g.decision && g.decision !== "cleared") decision = g.decision;
    var canonical = (d && d.canonical) || g.canonical || g.modal_wording || g.key || "";
    var own = (g.members || []).map(function (m) { return m && m.rec ? m.rec : ""; }).filter(Boolean);
    var members = d && Array.isArray(d.members) && d.members.length ? d.members.slice() : own.slice();
    var excluded = d && Array.isArray(d.excluded) ? d.excluded.slice() : [];
    var note = d && d.note != null ? cleanDetail(d.note) : "";
    var subj = (g.recommended_subject && g.recommended_subject.subject) || g.primary_subject || "";
    var sec = (g.secondary_subjects || []).filter(Boolean).join(", ");
    var cid = g.cid || "";
    return {
      title: canonical,
      statusRaw: crStatus(decision, !!g.acts_automatically && !decision),
      code: g.key || "",
      primary: subj,
      secondary: sec,
      members: members,
      excluded: excluded,
      note: note,
      cr: {
        acts_automatically: !!g.acts_automatically,
        wordings: g.wordings || own.length,
        screens: g.screens_objecting || [],
        official_id: g.official_id || "",
        title_divergent: !!g.title_divergent,
        own: own,
        decision: decision,
        members: members,
        excluded: excluded
      },
      fields: fieldsOf([
        ["Group key", g.key || ""],
        ["Wordings", g.wordings != null ? fmt(g.wordings) : ""],
        ["Articulations", g.rows != null ? fmt(g.rows) : ""],
        ["Colleges", g.colleges != null ? fmt(g.colleges) : ""],
        ["Recommended units", g.recommended_units || ""],
        ["Common subject", subj],
        ["C-ID", cid],
        ["Saved note", note],
        ["Reason for this group", g.rung_why || ""]
      ])
    };
  }
  function loadCrDecisions() {
    if (!session()) return Promise.resolve({ by: {}, mode: "baked" });
    var by = {}, size = 1000;
    function page(from) {
      var q = "cr_reference_decisions?select=group_key,decision,canonical,members,excluded,note,updated_by,updated_at&order=group_key";
      var h = headers();
      h.Range = from + "-" + (from + size - 1);
      return crTimed(REST + q, "The curators' decisions", h).then(function (pack) {
        var rows = pack.rows || [];
        rows.forEach(function (r) { if (r && r.group_key) by[r.group_key] = r; });
        if (rows.length === size) return page(from + size);
        return { by: by, mode: rows.length || from ? "live" : "baked" };
      });
    }
    return page(0).then(function (pack) { return pack; }, function () { return { by: by, mode: "failed" }; });
  }
  function loadCrs() {
    return crTimed("kb/cr_reference_worklist.json", "It").then(function (pack) {
      var W = pack.body || {};
      var groups = W.groups || [];
      if (!Array.isArray(groups)) throw new Error("The credit recommendation worklist has no groups.");
      return loadCrDecisions().then(function (dec) {
        var rows = groups.map(function (g) { return crGroupRow(g, dec.by[g.key] || null); });
        crStampQueues(rows);
        var error = "";
        if (dec.mode === "failed") error = "The latest decisions could not be read, so some may not show. Reload to try again.";
        return { rows: rows, total: rows.length, error: error };
      });
    }).catch(function (e) {
      throw new Error("Could not load the credit recommendation worklist. " + (/did not answer/.test(e && e.message) ? e.message : "Reload to try again."));
    });
  }

  /* The titles that wait for a person: the held local titles (kb/exhibits_review.json) and the nightly check's cards
     (kb/exhibits_sweep.json). A file that does not load is named above the list, and the reference still draws. */
  function exhibitWaiting() {
    state.exhibitErr = "";
    function read(url, what) {
      return getJSON(url).then(function (d) { return d && typeof d === "object" ? d : {}; }, function () {
        state.exhibitErr += (state.exhibitErr ? " " : "") + what + " could not be read and are missing here. Reload to try again.";
        return {};
      });
    }
    return Promise.all([read("kb/exhibits_review.json", "Titles waiting for a common title"),
      read("kb/exhibits_sweep.json", "Another look titles"),
      read("kb/exhibits_related.json", "Titles waiting for a rename")]).then(function (got) {
      var rows = [], names = got[0].colleges || [], built = Date.parse(got[0].written_at || "") || 0, swept = Date.parse(got[1].generated_at || "") || 0;
      (got[0].held || []).forEach(function (h) {
        if (!h || !esc(h.raw).trim()) return;
        var conflict = h.step === EXH_CONFLICT;
        rows.push({ title: h.raw, uid: "title:" + h.raw, code: "", primary: esc(h.subject), queues: { titles: true },
          statusRaw: conflict ? "Waiting: a saved title and the reference disagree" : "Waiting for a title" + (h.why ? ": " + h.why : ""),
          pending: { kind: "title", raws: [h.raw], proposed: esc(h.title).trim(), issuer: esc(h.issuer), conflict: conflict, saved: esc(h.saved),
            current: conflict ? esc(h.title).trim() : "", needsName: !!h.needs_official_name, built: built },
          behind: { courses: h.local_courses || [], colleges: names, ids: h.ids || [] },
          fields: fieldsOf([
            ["Proposed issuer", h.issuer],
            ["Source of the proposal", h.from],
            ["Official name", h.needs_official_name ? "No issuer page on file names it yet. Check the name before you save it." : ""],
            ["Earlier saved title", h.saved],
            ["Colleges", ((h.colleges && h.colleges.length ? h.colleges : h.art) || []).map(function (i) { return names[i] || ""; }).filter(Boolean).join(", ")],
            ["Credit recommendations", (h.local_courses || []).length ? "" : (h.credit_recs || []).map(function (c) { return [].concat(c).filter(Boolean).join(": "); }).join("; ")]
          ]) });
      });
      (got[1].cards || []).forEach(function (c) {
        var raws = ((c && c.locals) || []).map(function (l) { return l.raw; }).filter(Boolean);
        if (!raws.length || !c.current) return;
        var where = {};
        c.locals.forEach(function (l) { (l.colleges || []).forEach(function (n) { where[n] = 1; }); });
        rows.push({ title: c.current, uid: "look:" + c.id, code: "", primary: "", queues: { look: true },
          statusRaw: "Another look" + (c.why && c.why.length ? ": " + c.why.join("; ") : ""),
          pending: { kind: "look", raws: raws, proposed: esc(c.proposed).trim(), issuer: esc(c.issuer), current: esc(c.current), built: swept },
          fields: fieldsOf([
            ["Issuer", c.issuer],
            ["Local titles to move", raws.join("; ")],
            ["Proposed title on file", c.proposed_exists ? "Yes, with " + fmt(c.proposed_locals) + " local title" + (c.proposed_locals === 1 ? "" : "s") : "No, it is new"],
            ["Colleges", Object.keys(where).sort().join(", ")],
            ["Credit recommendations", c.locals.map(function (l) { return [l.course, l.credit].filter(Boolean).join(": "); }).filter(Boolean).join("; ")]
          ]) });
      });
      return rows.concat(renameRows(got[2]), renamedRows(got[0].review_list));
    });
  }
  /* ── Possible duplicate (Sam, 2026-11-21) ──
     "'Possible duplicate' note when titles match on known aliases (CDF = CAL FIRE), e.g. MAPICI-CWFA-1-001 Fire CDF
     Academy. Flag only; never merge." Two titles are flagged when they name one agency by two of its known names and
     share a word beside it (fire and firefighter count as one), or read the same once each known name is written one
     way. Words in Details only; nothing is saved or merged by it. A new agency joins KNOWN_ALIASES with every name it is
     written under. */
  var KNOWN_ALIASES = [
    { name: "CAL FIRE", forms: [["CDF", /(?:^|[^A-Za-z])CDF(?![A-Za-z])/g], ["CAL FIRE", /(?:^|[^A-Za-z])Cal\s?Fire(?![A-Za-z])/gi],
      ["California Department of Forestry", /California Department of Forestry(?:\s+and\s+Fire\s+Protection)?/gi]] }
  ];
  var DUP_SMALL = { a: 1, an: 1, and: 1, the: 1, of: 1, "in": 1, "for": 1, to: 1, at: 1, on: 1 };
  function aliasRead(title) {
    var t = String(title || ""), hits = {};
    KNOWN_ALIASES.forEach(function (a, i) {
      a.forms.forEach(function (f) {
        var was = t;
        t = t.replace(f[1], " ~" + i + "~ ");
        if (t !== was && !hits[a.name]) hits[a.name] = f[0];
      });
    });
    return { hits: hits, key: (t.toLowerCase().match(/~\d+~|[a-z0-9]+/g) || []).sort().join(" ") };
  }
  function dupRest(key) { return key.split(" ").filter(function (w) { return w && w.charAt(0) !== "~" && !DUP_SMALL[w]; }); }
  function possibleDuplicate(a, b) {
    if (!a || !b || a === b) return null;
    var A = aliasRead(a), names = Object.keys(A.hits);
    if (!names.length) return null;
    var B = aliasRead(b), restB = dupRest(B.key), found = null;
    names.forEach(function (name) {
      if (found || !B.hits[name]) return;
      var shares = dupRest(A.key).some(function (x) {
        return restB.some(function (y) { return x === y || (x.length >= 4 && y.length >= 4 && (x.indexOf(y) === 0 || y.indexOf(x) === 0)); });
      });
      if (A.key === B.key || (A.hits[name] !== B.hits[name] && shares)) found = { name: name, a: A.hits[name], b: B.hits[name] };
    });
    return found;
  }
  /* The reference's titles, and the other waiting proposals, that this waiting row's title may duplicate. */
  function duplicateWords(row) {
    var P = row.pending, title = P.proposed || P.current || row.title, seen = {}, hit = null;
    if (!Object.keys(aliasRead(title).hits).length) return "";
    var rows = (state.bags && state.bags.exhibits && state.bags.exhibits.rows) || [];
    var out = Object.keys(state.exhTitles || {}).concat(rows.map(function (r) { return r === row ? "" : r.pending ? r.pending.proposed : r.title; })).filter(function (t) {
      if (!t || seen[t] || t === row.title || t === P.current) return false;
      seen[t] = 1;
      var d = possibleDuplicate(title, t);
      if (d && !hit) hit = d;
      return !!d;
    });
    if (!hit) return "";
    return out.slice(0, 3).join("; ") + (out.length > 3 ? "; and " + fmt(out.length - 3) + " more" : "") + ". "
      + (hit.a === hit.b ? "Both name " + hit.name : hit.a + " and " + hit.b + " are one agency") + ". A flag only; nothing is merged.";
  }
  /* The local courses a waiting title was articulated to, with the college's own course title and the COCI description
     (Sam, 2026-11-13: "the local course title has been the most helpful thing for me to see in many of these decisions"),
     and the MAP exhibits behind it. The review file carries both, so nothing more is read. */
  var THIN_DESC = 80;
  function coursesBlock(b) {
    var box = el("div", { "data-courses": "" });
    b.courses.forEach(function (c) {
      var units = c[3] ? c[3] + (c[3] === 1 ? " unit" : " units") : "Noncredit", d = esc(c[6]);
      box.appendChild(el("p", { class: "ccol-dd" }, [el("strong", { text: esc(c[2]) || "No course title on file" }),
        el("span", { text: "\n" + [b.colleges[c[0]] || "", c[1], units].filter(Boolean).join(", ") + (c[5] ? "\nCredit recommendation: " + c[5] : "")
          + "\n" + (d ? "Catalog description: " + d : "No catalog description on file.")
          + (d && !c[3] ? "\nA lead only: noncredit descriptions are often out of date or copied."
            : d && d.length < THIN_DESC ? "\nA lead only: too short to settle the title." : "") })]));
    });
    return box;
  }
  /* The site an address is on, for a link's words: some catalog addresses run to 161 characters. */
  function siteOf(u) { return String(u).replace(/^https?:\/\/(www\.)?/i, "").split(/[/?#]/)[0]; }
  /* The courses a college files under one code of its own, from that college's file, read when a code's details first ask for it. The file
     also names the common course each one stands on (`mid`), which this view does not show. */
  var CODE_COURSES = {}, FIRST_COURSES = 40;
  /* A common course's local courses, from today's build (unified_courses_members.js). It is 14 MB, so it loads when a reader presses for it,
     once a visit; after that every course shows its own at once. The rounds send a reader here ("under Local courses"), and until retirement
     item 15 only the old Courses List showed them. */
  var MEMBERS = { state: "", all: "" };
  function loadMembers() {
    function done() { MEMBERS.state = window.CPL_UC_MEMBERS && window.CPL_UC_MEMBERS.members ? "in" : "failed"; if (state.host) paint(); }
    MEMBERS.state = "loading";
    if (window.CPL_TABS && CPL_TABS.loadScript) CPL_TABS.loadScript("unified_courses_members.js", "CPL_UC_MEMBERS", done);
    else {
      var s = document.createElement("script");
      s.src = courseAsset("unified_courses_members.js"); s.onload = done; s.onerror = done;
      document.head.appendChild(s);
    }
    paint();
  }
  function memberCourses(r) {
    var M = window.CPL_UC_MEMBERS, box = el("div", { "data-member-courses": "" }), at = {}, all, L;
    function say(t) { box.appendChild(el("p", { class: "ccol-dd", text: t })); return box; }
    if (!M || !M.members) {
      if (MEMBERS.state === "loading") return say("Reading the local courses…");
      if (MEMBERS.state === "failed") say("The local courses could not be read.");
      box.appendChild(wordBtn(MEMBERS.state === "failed" ? "Try again" : "Show local courses", loadMembers, { id: "ccol-course-members" }));
      return box;
    }
    all = (M.members[r.code] || []).map(function (c) { return { at: (M.colleges || [])[c.c] || "College not named", code: c.n || "", title: c.t || "", units: c.u }; })
      .sort(function (a, b) { return a.at.localeCompare(b.at) || a.code.localeCompare(b.code, "en", { numeric: true }); });
    if (!all.length) return say("No local courses today.");
    all.forEach(function (c) { at[c.at] = 1; });
    say(fmt(all.length) + (all.length === 1 ? " local course" : " local courses") + " at " + fmt(Object.keys(at).length) + (Object.keys(at).length === 1 ? " college." : " colleges."));
    L = MEMBERS.all === r.code ? all : all.slice(0, FIRST_COURSES);
    L.forEach(function (c) { say(c.at + ": " + esc((c.code + " " + c.title).trim()) + (c.units ? ", " + c.units + (c.units === 1 ? " unit" : " units") : "")); });
    if (L.length < all.length) box.appendChild(wordBtn("Show all " + fmt(all.length), function () { MEMBERS.all = r.code; paint(); }, { id: "ccol-course-members-all", "aria-label": "Show all " + fmt(all.length) + " local courses" }));
    return box;
  }
  function codeCourses(r) {
    var C = CODE_COURSES[r.slug], box = el("div", { "data-code-courses": "" }), at = {}, all, L;
    if (!C) {
      C = CODE_COURSES[r.slug] = {};
      getJSON("kb/status/subject_courses/" + r.slug + ".json").then(function (d) { C.d = d; }, function () { C.failed = true; }).then(function () { if (state.host) paint(); });
    }
    function say(t) { box.appendChild(el("p", { class: "ccol-dd", text: t })); return box; }
    if (C.failed) return say("The course list could not be read. Press Refresh to try again.");
    if (!C.d) return say("Reading the courses…");
    (C.d.columns || []).forEach(function (k, i) { at[k] = i; });
    all = (C.d.codes || {})[r.code] || []; L = C.all === r.code ? all : all.slice(0, FIRST_COURSES);
    if (!all.length) return say("No course list is on file for this code.");
    L.forEach(function (c) {
      box.appendChild(el("p", { class: "ccol-dd", text: r.code + " " + c[at.number] + " " + esc(c[at.title]) + (/^[NE]$/.test(c[at.band]) ? ", noncredit" : "") +
        (c[at.cid] ? ", C-ID " + c[at.cid] : "") + (c[at.ccn] ? ", common course number " + c[at.ccn] : "") }));
    });
    if (L.length < all.length) {
      var more = el("button", { type: "button", class: "ccol-word", id: "ccol-code-all", text: "Show all " + fmt(all.length), "aria-label": "Show all " + fmt(all.length) + " courses" });
      more.addEventListener("click", function () { C.all = r.code; paint(); });
      box.appendChild(more);
    }
    return box;
  }
  function mapIdsBlock(ids) {
    var L = window.CPL_MAP_LINKS, box = el("div", { "data-map-ids": "" });
    ids.slice(0, 5).forEach(function (id) {
      var p = el("p", { class: "ccol-dd" });
      if (L && typeof L.url === "function") {
        p.appendChild(el("a", { href: L.url(id), target: "_blank", rel: "noopener noreferrer", text: id, "aria-label": "Open " + id + " in MAP, opens in a new tab" }));
      } else p.textContent = id;
      box.appendChild(p);
    });
    if (ids.length > 5) box.appendChild(el("p", { class: "ccol-dd", text: "and " + fmt(ids.length - 5) + " more" }));
    return box;
  }
  /* The MAP titles a title holds, each with how sure COBI is of its place (0 to 100), or that a person has curated it. */
  /* What to correct in MAP in a title's spacing, and where, so the exact title can be found there (Sam, 2026-12-15: "flag the leading and
     trailing stuff so i can correct on map"). The title is never changed here. The kinds are those of kb/_exhibit_title_spacing.py. */
  function spacingOf(t) {
    var inside = t.trim();
    function at(re, what, s) {
      var hits = [], m; while ((m = re.exec(s))) hits.push(m.index);
      var before = hits.length ? s.slice(0, hits[0]).trim().split(/\s+/).filter(Boolean).slice(-2).join(" ") : "";
      return !hits.length ? "" : what + (before ? " after " + before : " at the start") + (hits.length > 1 ? " and " + (hits.length - 1) + " more" : "");
    }
    return [at(/\t/g, "a tab", t), at(/[\n\r\v\f\u2028\u2029\u0085]/g, "a line break", t), at(/[^\S \t\n\r\v\f\u2028\u2029\u0085]/g, "a non-breaking space", t), /^\s/.test(t) ? "a space at the start" : "",
      /\s$/.test(t) ? "a space at the end" : "", at(/\s{2,}/g, "two spaces in a row", inside), /[(\[{]\s/.test(t) ? "a space after an opening bracket" : ""].filter(Boolean);
  }
  function spacingList(list) {
    return el("div", {}, list.map(function (x) { return el("p", { class: "ccol-dd", style: "white-space:pre-wrap" }, [x.title, el("span", { class: "ccol-code", text: " (" + x.at + ")" })]); }));
  }
  function localTitles(list) {
    var box = el("div", {});
    list.slice(0, 8).forEach(function (x) {
      box.appendChild(el("p", { class: "ccol-dd" }, [x.title, el("span", { class: "ccol-code", text: x.curated ? "(curated)" : x.sure == null ? "" : "(COBI is " + x.sure + " sure)" })]));
    });
    if (list.length > 8) box.appendChild(el("p", { class: "ccol-dd", text: "and " + fmt(list.length - 8) + " more" }));
    return box;
  }
  /* The reference's titles not named the way certifications now are, one batch an issuer, and any family title whose mix
     the parser cannot read, which waits for a person to name it. */
  function renameRows(rel) {
    var built = Date.parse(rel.generated_at || "") || 0, out = [], rule = rel.rule || {};
    state.exhTitles = {};
    state.exhFacts = {};
    state.exhPaths = rel.paths || {};
    (rel.titles || []).forEach(function (t) {
      state.exhTitles[t[0]] = 1;
      state.exhFacts[t[0]] = { issuer: esc((rel.issuers || [])[t[1]]), colleges: Number(t[3]) || 0, earlier: t[5] || [], saved: Number(t[7]) || 0,
        by: (t[6] || []).filter(function (p) { return p[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }) };
    });
    function add(r, why, fields) {
      if (!r.current) return;
      out.push({ title: r.current, uid: "rename:" + r.current, code: "", primary: "", queues: { rename: true },
        statusRaw: "Waiting for a rename" + (why ? ": " + why : ""),
        pending: { kind: "rename", raws: [], proposed: esc(r.proposed).trim(), issuer: esc(r.issuer), current: r.current, built: built },
        fields: fieldsOf([["Issuer", r.issuer]].concat(fields, [
          ["Effect of a rename", "The old title still finds it. Its local titles, colleges and students move with it."]])) });
    }
    (rel.batches || []).forEach(function (b) {
      (b.rows || []).forEach(function (r) {
        add(r, esc(r.kind_label).toLowerCase() + (r.why ? ", " + r.why : ""), [
          ["Issuer's title format", b.format],
          ["Ruling", rule.words ? (rule.date ? rule.date + ": " : "") + rule.words : ""],
          ["Local titles", fmt(r.locals)],
          ["Colleges with credit", r.adopted ? fmt(r.adopted) : "None in MAP"]]);
      });
    });
    state.famOf = {};
    Object.keys(rel.families || {}).forEach(function (name) {
      Object.keys(rel.families[name].members || {}).forEach(function (t) { state.famOf[t] = name; });
      (rel.families[name].exceptions || []).forEach(function (e) {
        add({ current: e.title, proposed: "", issuer: rel.families[name].issuer }, "its tests could not be read" + (e.why ? ", " + e.why : ""), [
          ["Family", name], ["Tests as written", e.mix], ["ASE tests", (e.tests || []).join(", ")], ["With", (e.with || []).join(", ")]]);
      });
    });
    return out;
  }
  /* Past names (kb/credential_aliases.py review_list(), by way of the review file): titles renamed once, each with its name in use today.
     A record kept in case one needs to come back, so it saves nothing. */
  function renamedRows(list) {
    return (list || []).filter(function (r) { return r && r.title; }).map(function (r) {
      return { title: r.title, uid: "renamed:" + r.title, code: "", primary: "", queues: { renamed: true }, record: "COBI's record of past names", now: r.now || "",
        statusRaw: "Past name", fields: fieldsOf([["Name change", r.words]]) };
    });
  }
  /* An exhibit's common subject (Sam, 2026-12-29: "are there really no common subjects for these?"): the one saved on its title, read
     live, else the subjects of the courses colleges give credit for, from the filter file. The cell reads the code and its name together. A
     read that fails, or has no answer in 15 seconds, is said above the list and the cells say so; it is never shown as having none. */
  function exhibitSubjects(file) {
    var timer = null, late = new Promise(function (ok, no) { timer = setTimeout(function () { no(new Error("no answer")); }, 15000); }), unread = false, names = {};
    var saved = Promise.race([readCuration(CRED_PREFIX, [CRED_SUBJ]), late]).then(function (rows) {
      var by = {};
      rows.forEach(function (x) { if (esc(x.value).trim()) by[String(x.course_id).slice(CRED_PREFIX.length)] = esc(x.value).trim(); });
      return by;
    }, function () { unread = true; return {}; });
    var named = getJSON("kb/discipline_canonical_subj4.json").then(function (d) {
      var all = (d && d.disciplines) || {}, twice = {};
      Object.keys(all).forEach(function (n) { var c = all[n] && all[n].canonical_subj4; if (!c) return; if (names[c]) twice[c] = 1; names[c] = n; });
      Object.keys(twice).forEach(function (c) { delete names[c]; });   /* a code two subjects share stands alone */
    }, function () { names = {}; });
    return Promise.all([saved, file, named]).then(function (got) {
      clearTimeout(timer);
      var mine = got[0], courses = got[1] && got[1].exhibit_subjects;
      state.subjNames = names;
      state.subjUnread = unread || !courses;
      if (state.subjUnread) state.exhibitErr += (state.exhibitErr ? " " : "") + "Some common subjects could not be read. Reload to try again.";
      return function (row) {
        var c = (courses || {})[row.title] || [], first = mine[row.title] || c[0] || "";
        if (!row.primary) row.primary = first;
        row.secondary = c.filter(function (x) { return x !== row.primary; }).join(", ");
      };
    });
  }
  function loadExhibits() {
    var file = filterFile(), subjects = exhibitSubjects(file);
    return Promise.all([getJSON("kb/unified_titles.json"), exhibitWaiting(), subjects.then(null, function () { return null; })]).then(function (got) {
      var j = got[0], waiting = got[1], giveSubject = got[2];
      var by = {};
      Object.keys(j || {}).forEach(function (local) {
        if (local.charAt(0) === "_") return;
        var rec = j[local];
        if (!rec || typeof rec !== "object" || !rec.unified_title) return;
        var u = rec.unified_title;
        if (!by[u]) by[u] = { title: u, n: 0, open: 0, flagged: false, discipline: "", least: 100, locals: [], spacing: [] };
        by[u].n += 1;
        var sure = rec.reviewed_at || typeof rec.confidence_title !== "number" ? null : Math.round(rec.confidence_title * 100);
        if (sure != null && sure < by[u].least) by[u].least = sure;
        by[u].locals.push({ title: local.trim(), sure: sure, curated: !!rec.reviewed_at });
        var at = spacingOf(local); if (at.length) by[u].spacing.push({ title: local, at: at.join("; ") });
        if (rec.reviewed_at) by[u].by = Math.max(by[u].by || 0, rec.review_kind === "ai_checked" ? 1 : /@bot$/i.test(rec.reviewed_by || "") ? 2 : 3); else by[u].open += 1;
        if (rec.quality_flag) by[u].flagged = true;
      });
      var rows = Object.keys(by).map(function (u) {
        var g = by[u], F = (state.exhFacts || {})[u] || {};
        g.locals.sort(function (a, b) { return (a.sure == null ? 101 : a.sure) - (b.sure == null ? 101 : b.sure) || (a.title < b.title ? -1 : 1); });
        return {
          title: u, locals: F.saved ? g.locals.map(function (x) { return { title: x.title, sure: null, curated: x.curated }; }) : g.locals, spacing: g.spacing, flagged: g.flagged, least: g.least, finds: g.locals.map(function (x) { return x.title; }).join(" "),
          statusRaw: EXH_BY[Math.max(g.by || 0, F.saved ? F.saved + 1 : 0)] ||
            (g.locals.some(function (x) { return x.sure != null; }) ? "COBI is " + g.least + "% sure of this name, and no one" : "No one") + " has checked it yet",
          openTitles: F.saved ? 0 : g.open,
          code: "",
          primary: g.discipline || "",
          fields: fieldsOf([
            ["Issuer", F.issuer || (F.colleges == null ? "" : "None on file")],
            ["Colleges with credit", F.colleges == null ? "" : F.colleges ? fmt(F.colleges) : "None in MAP"],
            ["Earlier names", (F.earlier || []).join("; ")],
            ["Local MAP titles", fmt(g.n)],
            ["Local titles not reviewed", g.open && !F.saved ? fmt(g.open) : ""],
            ["Quality flag", g.flagged ? "A MAP title here reads like a course, not a credential" : ""]
          ])
        };
      });
      /* The list's own count is the reference's titles; the waiting rows are beside them, never in it. */
      return markRows("exhibits", rows, file, function (r) { return r.title; }).then(function () {
        waiting.forEach(function (r) { r.again = !!by[r.title]; });
        if (giveSubject) waiting.concat(rows).forEach(giveSubject);
        return { rows: waiting.concat(rows), total: rows.length + waiting.length, inList: rows.filter(function (r) { return !r.record; }).length };
      });
    });
  }

  function skillLines(block) {
    var out = [];
    if (!block) return out;
    var domains = block.domains || block.s || [];
    domains.forEach(function (d) {
      if (!d) return;
      var text = typeof d === "string" ? d : (d.domain || d[0] || "");
      if (!esc(text).trim()) return;
      out.push({ text: text, source: block.source_url || block.u || "The issuer's published standards" });
    });
    return out;
  }
  function loadCredentials() {
    return Promise.all([
      getJSON("kb/it_ai_credential_catalog.json"),
      getJSON("library/adopt/credential_skills.json").catch(function () { return { skills: {} }; }),
      aseRows(),
      taughtCredentials()
    ]).then(function (pair) {
      var cat = pair[0] || {}, extra = (pair[1] && pair[1].skills) || {};
      var rows = (cat.credentials || []).map(function (c) {
        var more = extra[window.CPL_CREDENTIAL_KEY.key(c.issuer, c.name)];
        var skills = skillLines(c.skills);
        if (more) skillLines(more).forEach(function (s) { skills.push({ text: s.text, source: more.u || "The issuer's published standards" }); });
        var articulated = c.map_status === "articulated";
        return {
          title: c.name || c.id || "",
          statusRaw: articulated ? "In MAP, articulated" : c.map_status === "not in MAP" ? "Not in MAP" : "In MAP, no credit yet",
          code: c.id || "",
          also: c.issuer || "",
          narrative: { skills: skills },
          fields: fieldsOf([
            ["Catalog ID", c.id || ""],
            ["Issuer", c.issuer || ""],
            ["Parent organization", c.parent_organization || ""],
            ["Kind", c.kind || ""],
            ["Domain", c.domain || ""],
            ["CIP", c.cip && c.cip.code ? (c.cip.code + " " + (c.cip.title || "")) : ""],
            ["MAP status", c.map_status || ""],
            ["CTID", c.ctid || ""]
          ])
        };
      });
      rows = rows.concat(pair[2]);
      rows = rows.concat(placeTaught(rows, pair[3]));
      return { rows: rows, total: rows.length };
    });
  }
  /* The credentials learning partners teach, inside Credentials (Sam, 2026-12-24: "integrate all these in credentials").
     Each program's record names the credential it matches. That name joins a catalog row only when exactly one row has
     the same name; any other stands as a row of its own, like the ASE titles, and is never guessed onto one. Listings
     resold from the national online catalogs are left out, as the partner list leaves them out until asked. */
  function taughtCredentials() {
    return offeringRows().then(function (rows) {
      var by = {};
      rows.forEach(function (r) {
        if (inQueue("offerings", r, "all")) r.credentials.forEach(function (c) { (by[c] = by[c] || []).push(r); });
      });
      state.partnerError = "";
      return by;
    }, function () {
      state.partnerError = "The learning partner programs could not be read. Reload to try again.";
      return {};
    });
  }
  function placeTaught(rows, by) {
    var named = {}, added = [];
    rows.forEach(function (r) { var k = esc(r.title).trim().toLowerCase(); (named[k] = named[k] || []).push(r); });
    Object.keys(by).sort().forEach(function (c) {
      var same = named[c.trim().toLowerCase()] || [], row = same.length === 1 ? same[0] : null;
      if (!row) {
        row = { title: c, statusRaw: "Named in learning partner records", code: "", also: "", partner: true, narrative: {}, fields: [] };
        added.push(row);
      }
      row.taught = by[c];
      row.queues = { taught: 1 };
    });
    return added;
  }
  /* Open one row of a list, whichever list is on screen. */
  function openRow(tab, find) {
    var bag = bagFor(tab);
    (bag.ready && !bag.error ? Promise.resolve() : loadTab(tab, false)).then(function () {
      var row = bagFor(tab).rows.filter(find)[0];
      openList(tab);
      if (!row) return;
      state.query = esc(row.title);
      pick(row);
      focusRow();
    });
  }
  function focusRow() {
    var b = state.host && state.host.querySelector('.ccol-table tr[aria-current="true"] .ccol-item-btn');
    if (b) b.focus();
  }
  function taughtBlock(list) {
    var box = el("div", { "data-taught": "" }), schools = {};
    list.forEach(function (r) { schools[r.school] = 1; });
    var n = Object.keys(schools).length;
    box.appendChild(el("p", { class: "ccol-dd", text: fmt(list.length) + (list.length === 1 ? " program" : " programs") + " at " + fmt(n) + (n === 1 ? " school" : " schools") }));
    var ul = el("ul", { class: "ccol-taught" });
    function add(rows) {
      rows.forEach(function (r) {
        ul.appendChild(el("li", {}, [wordBtn(r.title, function () { openRow("offerings", function (x) { return x.code === r.code; }); }),
          el("span", { class: "ccol-code", text: [r.school, r.county ? r.county + " County" : "", r.taughtBy].filter(Boolean).join(" · ") })]));
      });
    }
    var sorted = list.slice().sort(function (a, b) { return a.school.localeCompare(b.school) || a.title.localeCompare(b.title); });
    add(sorted.slice(0, 8));
    box.appendChild(ul);
    if (sorted.length > 8) {
      var all = wordBtn("Show all " + fmt(sorted.length), function () {
        add(sorted.slice(8));
        all.remove();
        ul.children[8].querySelector("button").focus();
      });
      box.appendChild(all);
    }
    return box;
  }
  /* The ASE titles colleges use in MAP, each a row whose sidebar shows every college's credit state (Wave 2 item 8 folded
     #commons/ase in here). They stand beside the catalog's own ASE tests, never matched to them: the two name the tests
     differently, and a bundle (A4 + A5) has no catalog row. */
  function loadAse() {
    if (window.CPL_COMMONS_ASE || !(window.CPL_TABS && CPL_TABS.loadScript)) return Promise.resolve(window.CPL_COMMONS_ASE || null);
    return new Promise(function (res) { CPL_TABS.loadScript("commons_ase.js", "CPL_COMMONS_ASE", function () { res(window.CPL_COMMONS_ASE || null); }); });
  }
  function aseRows() {
    return loadAse().then(function (A) {
      if (!A) throw new Error("commons_ase.js did not load");
      return getJSON(A.FILES.related).then(function (rel) {
        return A.titles(rel).map(function (t) {
          return { title: t.title, statusRaw: "In the credential reference", code: "", also: t.issuer, ase: true, narrative: {},
            fields: fieldsOf([["Issuer", t.issuer], ["Also known as", t.earlier.join("; ")]]) };
        });
      });
    }).then(function (rows) { state.aseError = ""; return rows; }, function () {
      state.aseError = "The ASE titles could not be read. Reload to try again.";
      return [];
    });
  }
  /* The credit section of an open ASE row. Its files (about 7 MB) are read once, on the first ASE row opened. */
  function aseBlock(row) {
    var box = el("div", { "data-ase": "" }, [el("p", { class: "ccol-dd ccol-empty", role: "status", text: "Reading each college's credit…" })]);
    var A = window.CPL_COMMONS_ASE;
    A.ready().then(function (M) {
      box.textContent = "";
      box.appendChild(A.section(M, row.title) || el("p", { class: "ccol-dd ccol-empty", text: "No college credit on file." }));
    }, function () {
      box.textContent = "";
      box.appendChild(el("p", { class: "ccol-dd ccol-empty", role: "status", text: "Each college's credit could not be read. Open the row again to retry." }));
    });
    return box;
  }

  function programRow(r) {
    return {
      title: r.program_title || "",
      statusRaw: "Local title, no common program yet",
      code: r.control_number || "",
      college: r.college || "",
      topCode: r.top_code || "",
      topTitle: r.top_title || "",
      subject: r.top_title || "",
      fields: fieldsOf([
        ["College", r.college || ""],
        ["Award", r.award || ""],
        ["Control number", r.control_number || ""],
        ["TOP code", r.top_code || ""],
        ["TOP area", r.top_title || ""]
      ])
    };
  }
  function loadPrograms(ctx) {
    var off = ctx.offset || 0;
    var q = "coci_college_programs?select=college,program_title,award,top_code,top_title,control_number,status&status=eq.Active&order=program_title.asc";
    if (ctx.query) q += "&program_title=ilike.*" + encodeURIComponent(ctx.query) + "*";
    return restGet(q, { count: true, range: off + "-" + (off + PAGE - 1) }).then(function (res) {
      return { rows: res.rows.map(programRow), total: res.total, done: res.rows.length < PAGE };
    });
  }

  /* Where a statement comes from, in words: the college, its course and the document read. */
  function outcomeSource(c) { return [[c.college, c.course_code].filter(Boolean).join(" "), String(c.source_kind || "").replace(/_/g, " ")].filter(Boolean).join(", "); }
  function sloRowsFromCourses(list) {
    var rows = [];
    (list || []).forEach(function (c) {
      var outs = Array.isArray(c.outcomes) ? c.outcomes : [];
      var source = outcomeSource(c);
      outs.forEach(function (text) {
        if (!esc(text).trim()) return;
        rows.push({
          title: text,
          statusRaw: "Raw local statement",
          code: c.course_code || "",
          also: c.college || "",
          college: c.college || "",
          narrative: { slos: [{ text: text, source: source }] },
          usedBy: [[c.course_code, c.course_title, c.college].filter(Boolean).join(", ")],
          fields: fieldsOf([
            ["College", c.college || ""],
            ["Course code", c.course_code || ""],
            ["Course title", c.course_title || ""]
          ])
        });
      });
    });
    return rows;
  }
  function courseSloRow(c) {
    var outs = Array.isArray(c.outcomes) ? c.outcomes : [];
    var source = outcomeSource(c);
    var prefix = (esc(c.course_code).match(/^[A-Za-z]+/) || [""])[0].toUpperCase();
    return {
      title: c.course_title || c.course_code || "",
      statusRaw: "Raw local course SLOs",
      code: c.course_code || "",
      college: c.college || "",
      subject: prefix,
      narrative: { slos: outs.filter(function (t) { return esc(t).trim(); }).map(function (t) { return { text: t, source: source }; }) },
      fields: fieldsOf([
        ["College", c.college || ""],
        ["Course code", c.course_code || ""],
        ["Local subject code", prefix]
      ])
    };
  }
  function outcomeQuery(ctx, withTitle) {
    var q = "course_outcomes?select=id,college,course_code,course_title,outcomes,source_kind&kind=eq.slo&order=id.asc";
    if (ctx.college && ctx.college !== "all") q += "&college=eq." + encodeURIComponent(ctx.college);
    if (ctx.subject && ctx.subject !== "all") q += "&course_code=like." + encodeURIComponent(ctx.subject) + "*";
    if (ctx.query) q += "&or=(course_code.ilike.*" + encodeURIComponent(ctx.query) + "*,course_title.ilike.*" + encodeURIComponent(ctx.query) + "*)";
    return q;
  }
  /* The two unique lists read outcome_statements: each statement once, the most used first, folded in the database each night
     (kb/migrations/2026-12-30_s881_outcome_statements.sql). Where the database has no such table yet, they show what they showed
     before it, one row for each course or program (perRow). */
  function perRow(tab) { return !!META[tab].uses && !!state.noStatements; }
  function loadStatements(kind, ctx, before) {
    if (state.noStatements) return before(ctx);
    var off = ctx.offset || 0;
    var q = "outcome_statements?select=statement_key,statement,used_in,colleges,first_names&kind=eq." + kind + "&order=used_in.desc,sort_text.asc,statement_key.asc";
    if (ctx.query) q += "&statement=ilike.*" + encodeURIComponent(ctx.query) + "*";
    return restGet(q, { count: !off, range: off + "-" + (off + PAGE - 1) }).then(function (res) {
      return { total: res.total, done: res.rows.length < PAGE, rows: res.rows.map(function (s) {
        return { title: s.statement, uid: s.statement_key, code: "", statusRaw: "", kind: kind, n: s.used_in, colleges: s.colleges, first: (s.first_names || []).map(usedName), fields: [] };
      }) };
    }, function (e) {
      if (off || !(e.status === 404 || /outcome_statements.*does not exist|could not find the table/i.test(e.message || ""))) throw e;
      state.noStatements = true;
      return before(ctx);
    });
  }
  function usedName(parts) { return parts.filter(Boolean).join(", "); }
  /* Everything that uses a statement, by name, a page at a time: the table keeps which courses or programs they are, and their own
     records name them. A statement of a few courses needs no read, for its row came with them all. */
  var USED_PAGE = 100;
  function readUsed(row, more) {
    var u = row.used;
    if (u && (u.busy || !more)) return;
    if (!u) u = row.used = { ids: null, at: 0, names: [], gone: 0 };
    u.busy = true; u.failed = false;
    var slo = row.kind === "slo";
    (u.ids ? Promise.resolve() : restGet("outcome_statements?select=used_ids&kind=eq." + row.kind + "&statement_key=eq." + encodeURIComponent(row.uid)).then(function (res) {
      u.ids = (res.rows[0] || {}).used_ids || [];
    })).then(function () {
      var ids = u.ids.slice(u.at, u.at + USED_PAGE);
      if (!ids.length) return;
      return restGet(slo ? "course_outcomes?select=id,college,course_code,course_title&kind=eq.slo&id=in.(" + ids.join(",") + ")"
        : "program_requirement_records?select=college,program_title,award,control_number,plo_flag:checks->plo_handover->>flag&control_number=in.(" +
          ids.map(function (x) { return encodeURIComponent('"' + String(x[1]).replace(/["\\]/g, "") + '"'); }).join(",") + ")").then(function (res) {
        var by = {};
        res.rows.forEach(function (x) { by[slo ? x.id : x.college + "|" + x.control_number] = x; });
        ids.forEach(function (id) {
          var x = by[slo ? id : id.join("|")];
          if (!x) { u.gone += 1; return; }   /* taken out since last night's count */
          u.names.push({ text: usedName(slo ? [x.course_code, x.course_title, x.college] : [x.program_title, x.award, x.college]), college: x.college, setBy: slo ? "" : setBy(x) });
        });
        u.at += ids.length;
      });
    }).then(function () { u.busy = false; }, function () { u.busy = false; u.failed = true; }).then(function () {
      if (state.host && META[state.tab].uses && state.picked[state.tab] === rowKey(state.tab, row)) paint();
    });
  }
  function usedWords(row, n) { var w = row.kind === "slo" ? "course" : "program"; return fmt(n) + " " + w + (n === 1 ? "" : "s"); }
  function usedBlock(tab, row) {
    if (row.kind === "plo" || row.n > row.first.length) readUsed(row);   /* a program's record also says who set its list */
    var u = row.used, whole = !!u && !!u.names.length, names = whole ? u.names : row.first.map(function (t) { return { text: t }; });
    var box = el("div", { class: "ccol-block", "data-outcome": tab }), left = u && u.ids ? u.ids.length - u.at : 0;
    box.appendChild(el("div", { class: "ccol-dt", id: "ccol-used-h", tabindex: "-1", text: "Used by" }));
    box.appendChild(el("p", { class: "ccol-src", text: usedWords(row, row.n) + " at " + fmt(row.colleges) + (row.colleges === 1 ? " college" : " colleges") }));
    var list = el("ul", { class: "ccol-dd", id: "ccol-used" });
    names.forEach(function (x, i) {
      var next = names[i + 1], last = x.setBy && !(next && next.setBy && next.college === x.college);   /* said once, under the last of a department's programs */
      list.appendChild(el("li", {}, [x.text, last ? el("span", { class: "ccol-src ccol-under", text: x.setBy }) : null]));
    });
    box.appendChild(list);
    if (u && u.failed) box.appendChild(el("p", { class: "ccol-err" }, [el("span", { role: "status", text: "The full list could not be read." }), " ", wordBtn("Try again", function () { readUsed(row, true); paint(); }, { id: "ccol-used-again" })]));
    else if (u && u.busy) { if (row.n > names.length) box.appendChild(el("p", { class: "ccol-src", role: "status", text: "Reading the rest…" })); }
    else if (left > 0) box.appendChild(wordBtn("Show more (" + fmt(left) + ")", function () { state.land = "ccol-used-h"; readUsed(row, true); paint(); }, { id: "ccol-used-more" }));
    if (u && !left && u.gone) box.appendChild(el("p", { class: "ccol-src", text: usedWords(row, u.gone) + " no longer on file." }));
    return box;
  }
  /* The count of a statement's courses or programs: its first names on hover and on focus, all of them in the sidebar on a press. */
  function countBtn(row) {
    var b = wordBtn(fmt(row.n), function (e) { e.stopPropagation(); hideTip(); state.land = "ccol-used-h"; pick(row); }, { "aria-label": usedWords(row, row.n), "data-count": row.uid, id: "ccol-n-" + row.uid });
    function show() {
      var at = b.getBoundingClientRect(), rest = row.n - row.first.length;
      state.tip = { label: usedWords(row, row.n), lines: row.first.concat(rest > 0 ? ["and " + fmt(rest) + " more"] : []), x: at.left, y: at.bottom + 6, top: at.top, of: b };
      b.setAttribute("aria-describedby", "ccol-tip");
      paintTip();
    }
    function hide() { b.removeAttribute("aria-describedby"); hideTip(); }
    b.addEventListener("mouseenter", show); b.addEventListener("focus", show);
    b.addEventListener("mouseleave", hide); b.addEventListener("blur", hide);
    b.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });
    return b;
  }
  function loadSlos(ctx) { return loadStatements("slo", ctx, loadSloRows); }
  function loadPlos(ctx) { return loadStatements("plo", ctx, loadPloRows); }
  function loadSloRows(ctx) {
    var off = ctx.offset || 0;
    var count = !!(ctx.college && ctx.college !== "all" && (!ctx.subject || ctx.subject === "all") && !ctx.query);
    return restGet(outcomeQuery(ctx), { count: count, range: off + "-" + (off + 24) }).then(function (res) {
      var rows = sloRowsFromCourses(res.rows);
      return { rows: rows, total: res.total, step: 25, done: res.rows.length < 25 };
    });
  }
  function loadCourseSlos(ctx) {
    var off = ctx.offset || 0;
    var count = !!(ctx.college && ctx.college !== "all" && (!ctx.subject || ctx.subject === "all") && !ctx.query);
    return restGet(outcomeQuery(ctx), { count: count, range: off + "-" + (off + PAGE - 1) }).then(function (res) {
      return { rows: res.rows.map(courseSloRow), total: res.total, done: res.rows.length < PAGE };
    });
  }

  /* A list the college sets for a department, filed on each of its programs under this flag (kb/_program_outcomes_add.py,
     S880): the details say so beside the outcomes. */
  var PLO_READ = "college,program_title,award,control_number,plos:record->program->outcomes,plo_flag:checks->plo_handover->>flag";
  function setBy(rec) {
    return rec.plo_flag === "outcomes_set_by_the_department" ? "Set by the department for all its programs." : "";
  }
  function ploStatements(rec) {
    var list = rec.plos;
    if (!Array.isArray(list) && rec.record && rec.record.program) list = rec.record.program.outcomes;
    return Array.isArray(list) ? list.filter(function (t) { return esc(t).trim(); }) : [];
  }
  function loadPloRows(ctx) {
    var off = ctx.offset || 0;
    var q = "program_requirement_records?select=" + PLO_READ + "&order=control_number.asc";
    if (ctx.query) q += "&program_title=ilike.*" + encodeURIComponent(ctx.query) + "*";
    return restGet(q, { count: !ctx.query, range: off + "-" + (off + PAGE - 1) }).then(function (res) {
      var rows = [];
      res.rows.forEach(function (rec) {
        var source = [rec.college, "program record"].filter(Boolean).join(", ");
        ploStatements(rec).forEach(function (text) {
          rows.push({
            title: text,
            statusRaw: "Raw local statement",
            code: rec.control_number || "",
            college: rec.college || "",
            narrative: { plos: [{ text: text, source: source }] },
            usedBy: [[rec.program_title, rec.award, rec.college].filter(Boolean).join(", ")],
            setBy: setBy(rec),
            fields: fieldsOf([
              ["College", rec.college || ""],
              ["Program", rec.program_title || ""],
              ["Award", rec.award || ""],
              ["Control number", rec.control_number || ""]
            ])
          });
        });
      });
      return { rows: rows, total: res.total, done: res.rows.length < PAGE };
    });
  }
  function loadProgramPlos(ctx) {
    var off = ctx.offset || 0;
    var q = "program_requirement_records?select=" + PLO_READ + "&order=program_title.asc";
    if (ctx.college && ctx.college !== "all") q += "&college=eq." + encodeURIComponent(ctx.college);
    if (ctx.subject && ctx.subject !== "all") {
      var pref = null;
      Object.keys(TOP_TO_SUBJ).forEach(function (k) { if (TOP_TO_SUBJ[k] === ctx.subject) pref = k; });
      if (pref) q += "&control_number=not.is.null";
      ctx._topPrefix = pref;
    }
    if (ctx.query) q += "&program_title=ilike.*" + encodeURIComponent(ctx.query) + "*";
    return restGet(q, { count: true, range: off + "-" + (off + PAGE - 1) }).then(function (res) {
      var rows = res.rows.filter(function (rec) { return ploStatements(rec).length; }).map(function (rec) {
        var source = [rec.college, "program record"].filter(Boolean).join(", ");
        return {
          title: rec.program_title || "",
          statusRaw: "Raw local program PLOs",
          code: rec.control_number || "",
          college: rec.college || "",
          subject: "",
          narrative: { plos: ploStatements(rec).map(function (t) { return { text: t, source: source }; }) },
          setBy: setBy(rec),
          fields: fieldsOf([
            ["College", rec.college || ""],
            ["Award", rec.award || ""],
            ["Control number", rec.control_number || ""]
          ])
        };
      });
      return attachTops(rows).then(function () {
        if (ctx._topPrefix) rows = rows.filter(function (r) { return esc(r.topCode).indexOf(ctx._topPrefix) === 0; });
        return { rows: rows, total: ctx._topPrefix ? null : res.total, done: res.rows.length < PAGE };
      });
    });
  }
  function attachTops(rows) {
    var ids = rows.map(function (r) { return r.code; }).filter(Boolean);
    if (!ids.length) return Promise.resolve();
    var q = "coci_college_programs?select=control_number,top_code,top_title&status=eq.Active&control_number=in.(" +
      ids.map(function (id) { return '"' + String(id).replace(/"/g, "") + '"'; }).join(",") + ")";
    return restGet(q).then(function (res) {
      var by = {};
      (res.rows || []).forEach(function (r) { if (r.control_number) by[r.control_number] = r; });
      rows.forEach(function (row) {
        var hit = by[row.code];
        if (!hit) return;
        row.topCode = hit.top_code || "";
        row.topTitle = hit.top_title || "";
        row.subject = hit.top_title || "";
        row.fields.push.apply(row.fields, fieldsOf([["TOP code", hit.top_code || ""], ["TOP area", hit.top_title || ""]]));
      });
    }).catch(function () { return null; });
  }

  function loadSkills() {
    return getJSON("library/adopt/credential_skills.json").then(function (j) {
      var seen = {};
      var rows = [];
      var skills = j.skills || {};
      Object.keys(skills).forEach(function (key) {
        var rec = skills[key] || {};
        (rec.s || []).forEach(function (line) {
          var text = line && line[0];
          if (!esc(text).trim() || seen[text]) return;
          seen[text] = 1;
          rows.push({
            title: text,
            statusRaw: "Issuer wording",
            code: "",
            narrative: { skills: [{ text: text, source: rec.u ? ("Issuer text, " + rec.u) : "The issuer's published standards" }] },
            fields: fieldsOf([
              ["Credential", key.replace("|", ", ")],
              ["Issuer page", rec.u || ""]
            ])
          });
        });
      });
      return { rows: rows, total: rows.length };
    });
  }

  /* A program's description, as the school wrote it with staff names taken out (Sam, 2026-12-22). They are read when a
     row is opened, not with the list. */
  var offerText = null, offerAsked = false;
  function ensureOfferText() {
    if (offerAsked) return;
    offerAsked = true;
    getJSON("kb/caep_descriptions.json").then(function (j) { offerText = j; }, function () { offerText = { failed: true }; })
      .then(function () {
        if (!state.host || state.tab !== "offerings") return;
        var on = document.activeElement, held = !!on && on.classList.contains("ccol-item-btn");
        paint();
        if (held) focusRow();
      });
  }
  function offerDescription(id) {
    if (!offerText) return "Loading…";
    if (offerText.failed) return "The descriptions could not be read. Reload to try again.";
    return offerText.of[id] == null ? "None on file." : offerText.texts[offerText.of[id]];
  }

  function loadConnections() {
    function cap(w) { w = String(w || ""); return w.charAt(0).toUpperCase() + w.slice(1); }
    return getJSON("kb/status/cdc_integrations.json").then(function (j) {
      var rows = j.integrations.map(function (x) {
        var live = x.status === "live";
        return {
          title: esc(x.name), statusRaw: "", code: x.id, stands: cap(x.status), owner: x.owner_role || "Not named",
          queues: live ? { live: 1 } : x.status === "not needed" ? {} : { todo: 1 },
          fields: fieldsOf([
            ["Status", cap(x.status)],
            [live ? "Work it replaces" : "Work it would replace", x.replaces],
            ["Owner", x.owner_role],
            ["Covers", { statewide: "Statewide", district: "One district", per_college: "Each college on its own" }[x.scope] || ""],
            ["Update schedule", x.cadence],
            ["Agreement", x.agreement_name ? x.agreement_name + " (" + x.agreement_status + ")" : ""]
          ])
        };
      });
      return { rows: rows, total: rows.length };
    });
  }

  var offerRows = null;
  function offeringRows() {
    if (!offerRows) {
      offerRows = readOfferings();
      offerRows.catch(function () { offerRows = null; });
    }
    return offerRows;
  }
  function loadOfferings() {
    return offeringRows().then(function (rows) { return { rows: rows, total: rows.length }; });
  }
  /* The local subject codes with courses held (kb/_held_subject_codes.py), the most courses first. Read-only. */
  function loadLocalCodes() {
    var L = (jobTable() || {}).localCodes;
    if (!L) return Promise.reject(new Error("no rule"));
    return Promise.all(L.files.map(getJSON)).then(function (a) {
      var F = {}; L.files.forEach(function (f, i) { F[f] = a[i]; });
      var rows = L.rows(F).map(function (c) {
        var stands = c.none ? "Not a subject" : c.common ? c.common + (c.subject ? " " + c.subject : "") : c.credit ? "None yet" : c.noncredit ? "None, noncredit only" : "None yet";
        return {
          title: c.code + (c.name ? " · " + c.name : ""), uid: "local:" + c.slug + "|" + c.code, code: c.code, college: c.college, slug: c.slug, common: c.common, address: c.address, statusRaw: "", stands: stands, sure: c.sure, n: c.credit + c.noncredit + c.catalog,
          credit: c.credit, noncredit: c.noncredit, side: c.side, none: c.none, open: c.open, elsewhere: c.elsewhere,
          fields: fieldsOf([
            ["Local subject code", c.code],
            ["College", c.college],
            ["Printed name", c.name],
            ["Source of the name", c.nameFrom],
            ["Common subject", c.none ? "None. It is marked as not a subject." : c.common ? c.common + " " + c.subject + (c.open ? ", not curated" : "") : ""],
            ["Source of the common subject", c.from],
            ["Same name elsewhere", c.elsewhere ? fmt(c.elsewhere.n) + " colleges file this name under " + c.elsewhere.code + " " + c.elsewhere.subject + ", and " + fmt(c.elsewhere.own) + " under " + c.common : ""],
            ["Confidence", c.sure == null ? "" : c.sure + " of 100"],
            ["Credit courses", c.credit ? fmt(c.credit) : ""],
            ["Noncredit courses", c.noncredit ? fmt(c.noncredit) : ""],
            ["Catalog courses", c.catalog ? fmt(c.catalog) : ""],
            ["Listed in", c.side === "both" ? "Catalog and state list" : c.side === "catalog" ? "Catalog only" : "State list only"]
          ])
        };
      });
      return { rows: rows, total: rows.length };
    });
  }
  /* The titles noncredit programs print over their courses (kb/status/noncredit_subject_titles.json; Sam, 2026-11-22: the 114 stand). Read-only. */
  function loadNoncreditTitles() {
    return getJSON("kb/status/noncredit_subject_titles.json").then(function (j) {
      var names = {}; (j.programs || []).forEach(function (p) { names[p.slug] = p.college; });
      var rows = j.titles.map(function (t) {
        var stands = t.common_code ? t.common_code + " " + String(t.mq_discipline || "") : "None yet";
        return { title: t.title, uid: "noncredit:" + t.title, code: t.common_code || "", common: t.common_code || "", statusRaw: "", stands: stands.trim(), at: t.programs,
          fields: fieldsOf([
            ["Common subject", t.common_code ? stands.trim() : ""],
            ["State noncredit categories", (t.categories || []).map(function (c) { return c[0] + " (" + fmt(c[1]) + ")"; }).join("; ")],
            ["Headings as printed", (t.printed_as || []).join("; ")],
            ["Printed in", (t.members || []).map(function (m) { return (names[m.college] || m.college) + ", " + m.code + ": " + m.heading; }).join("; ")]
          ]) };
      });
      return { rows: rows, total: rows.length };
    });
  }
  function loadHeldCodes() {
    return getJSON("kb/status/held_subject_codes.json").then(function (j) {
      var rows = j.codes.map(function (c) {
        var name = esc((c.printed_names || [])[0]), g = c.suggestion;
        return {
          title: esc(c.code) + (name ? " · " + name : ""), uid: "held:" + c.key, code: esc(c.code), statusRaw: "", held: c.held, at: c.colleges.length,
          fields: fieldsOf([
            ["Local subject code", c.code],
            ["Printed names", (c.printed_names || []).join("; ")],
            ["Courses held", fmt(c.held)],
            ["Colleges", c.colleges.map(function (x) { return x.college + " (" + fmt(x.held) + ")"; }).join("; ")],
            ["Examples", (c.examples || []).map(function (x) { return x.title + ", " + x.college; }).join("; ")],
            ["Common subject of its other courses", g && g.subj4 ? g.subj4 + ", " + Math.round(100 * g.share) + "% of " + fmt(g.votes) + " courses" : ""]
          ])
        };
      });
      if (rows.length !== j.totals.codes) throw new Error("the count is off");
      return { rows: rows, total: rows.length };
    });
  }
  function readOfferings() {
    return getJSON("kb/caep_offerings.json").then(function (j) {
      var F = j.fields, T = j.tables;
      var rows = j.rows.map(function (raw) {
        var o = {}, q = {};
        F.forEach(function (f, i) { o[f] = T[f] ? T[f][raw[i]] : raw[i]; });
        q[o.taught_by] = 1;
        if (o.credentials.length) q.credential = 1;
        return {
          title: esc(o.program),
          statusRaw: "",
          code: o.id,
          queues: q,
          school: esc(o.institution),
          county: esc(o.county),
          taughtBy: OFFER_WORD[o.taught_by] || o.taught_by,
          credential: o.credentials.join("; "),
          credentials: o.credentials,
          sure: o.credentials.length ? o.match_confidence : null,
          fields: fieldsOf([
            ["School or college", o.institution],
            ["Taught by", OFFER_WORD[o.taught_by] || o.taught_by],
            ["Provider", o.provider],
            ["Match", OFFER_WHY[o.match_flag] || o.match_flag],
            ["Credential, as recorded", o.credential_stated],
            ["Hours", o.hours],
            ["Area of study", o.cip_title],
            ["Consortium", o.consortium],
            ["County", o.county],
            ["Record", o.id]
          ])
        };
      });
      if (rows.length !== j.count) throw new Error("the count is off");
      return rows;
    });
  }

  var registryPromise = null;
  function registry() {
    if (!registryPromise) registryPromise = getJSON("kb/status/canonical_lists_registry.json");
    return registryPromise;
  }
  function loadRegistry(key) {
    return registry().then(function (j) {
      var part = j[key] || { L: [], R: [] }, rows = fromArrays(part);
      return { rows: rows, total: rows.length, asOf: part.as_of || "", waiting: part.waiting || {} };
    });
  }
  /* The day of the data a built list was read from, before its caption. A list compiled by hand says its day in the caption. */
  function asOfDay(iso) {
    var t = new Date(iso || NaN);
    return isNaN(t) ? "" : "As of " + t.toLocaleString("en-US", { timeZone: "America/Los_Angeles", month: "long", day: "numeric", year: "numeric" }) + ". ";
  }
  /* The credentials whose source names a parent organization alone, once each organization, after the caption; "" for none. */
  function waitingWords(waiting) {
    return Object.keys(waiting || {}).filter(function (org) { return waiting[org] > 0; }).map(function (org) {
      var n = waiting[org];
      return " " + fmt(n) + (n === 1 ? " credential" : " credentials") + " of the " + org + (n === 1 ? " has" : " have") + " no issuer yet.";
    }).join("");
  }
  function loadColleges() {
    if (state.colleges) return Promise.resolve(state.colleges);
    return restGet("program_source_registry?select=college&order=college.asc", { range: "0-199" }).then(function (res) {
      state.colleges = (res.rows || []).map(function (r) { return r.college; }).filter(Boolean);
      return state.colleges;
    }).catch(function () { state.colleges = []; return state.colleges; });
  }

  // Every tab shows its count (Sam, 2026-12-19): the count a read returned, or
  // the dated database count a tab names, never a guess.
  /* The outcome tables are too large to count on each visit, so their cards read the daily live count (priority_items.json). */
  function onFile(key) { var n = ((PRIO.data || {}).on_file || {})[key]; return n == null ? null : n; }
  /* The database counts the courses or programs a list of statements is read from, never the statements, so such a list
     prints that number only beside the word for it (META.read) while it holds a row for each of them (perRow). */
  function tabCount(key) {
    var b = bagFor(key);
    if (b.inList != null) return fmt(b.inList);
    if (b.total != null) return fmt(b.total);
    if (META[key].asOfCount) return fmt(META[key].asOfCount);
    if (onFile(key) != null) return fmt(onFile(key));
    if (b.ready && !b.error) return fmt(b.rows.length) + (SERVER[key] && !b.done ? "+" : "");
    return b.error ? "?" : "…";
  }
  function readFrom(key, n) { return "read from " + fmt(n) + " " + (n === 1 ? META[key].read.slice(0, -1) : META[key].read); }
  var prefetching = false;
  function prefetchCounts() {
    if (prefetching) return;
    prefetching = true;
    var keys = LISTS.filter(function (k) { return !bagFor(k).ready; });
    (function next() {
      var k = keys.shift();
      if (!k) return;
      if (bagFor(k).ready || bagFor(k).loading || META[k].late && META[k].asOfCount) return next();
      loadTab(k, false).then(function () {
        if (state.host) paintTabs();
        /* The person reached this list while it was still loading here: draw it now, on the row its address names. */
        if (state.host && state.tab === k) openWords().then(paint);
        next();
      }, next);
    })();
  }
  function paintTabs() {
    var host = state.host;
    if (!host || !host.querySelectorAll) return;
    LISTS.forEach(function (k) {
      var part = host.querySelector('[data-part="' + k + '"] span');
      if (part && perRow(k)) part.parentNode.textContent = partLabel(k);
      else if (part) part.textContent = tabCount(k);
      var pill = host.querySelector("#ccol-tab-" + k + " .ccol-pill");
      if (pill) pill.textContent = tabCount(k);
    });
    paintKeys();
  }

  function bagFor(tab) {
    if (!state.bags[tab]) state.bags[tab] = { rows: [], total: null, offset: 0, done: false, error: "", loading: false, ready: false };
    return state.bags[tab];
  }
  function ctxNow() {
    return { offset: 0, college: state.college, subject: state.subject, query: state.query.trim() };
  }
  function loadTab(tab, append) {
    var bag = bagFor(tab);
    if (bag.loading || !session()) return Promise.resolve(bag);   /* signed out, no list is read: the lock stands in its place */
    if (!append) {
      bag.rows = []; bag.offset = 0; bag.done = false; bag.error = ""; bag.total = bag.inList = null; bag.ready = false;
    }
    if (bag.done && append) return Promise.resolve(bag);
    bag.loading = true;
    if (state.host && state.tab === tab) paint();
    var ctx = ctxNow();
    ctx.offset = bag.offset;
    var job;
    if (tab === "subjects") job = loadSubjects();
    else if (tab === "courses") job = loadCourses();
    else if (tab === "crs") job = loadCrs(ctx);
    else if (tab === "exhibits") job = loadExhibits();
    else if (tab === "credentials") job = loadCredentials();
    else if (tab === "programs") job = loadPrograms(ctx);
    else if (tab === "slos") job = loadSlos(ctx);
    else if (tab === "course_slos") job = loadCourseSlos(ctx);
    else if (tab === "plos") job = loadPlos(ctx);
    else if (tab === "program_plos") job = loadProgramPlos(ctx);
    else if (tab === "skills") job = loadSkills();
    else if (tab === "offerings") job = loadOfferings();
    else if (tab === "local_codes") job = loadLocalCodes();
    else if (tab === "noncredit_titles") job = loadNoncreditTitles();
    else if (tab === "held_codes") job = loadHeldCodes();
    else if (tab === "connections") job = loadConnections();
    else job = loadRegistry(tab);
    if (ADAPTERS[tab]) {
      /* The list draws first; the live saves read back after and repaint, so a slow read never holds the list. */
      job = job.then(function (res) {
        var rows = res.rows || [];
        loadSaver().then(function (S) {
          if (!S) return null;
          return applyLive(tab, rows).then(function () { if (state.host && state.tab === tab) paint(); });
        });
        return res;
      });
    }
    return job.then(function (res) {
      bag.loading = false;
      bag.ready = true;
      bag.error = res.error || "";
      bag.rows = append ? bag.rows.concat(res.rows || []) : (res.rows || []);
      bag.offset += SERVER[tab] ? res.step || PAGE : (res.rows || []).length;
      if (res.total != null) bag.total = res.total;
      bag.asOf = res.asOf || "";
      bag.waiting = res.waiting || null;
      if (res.inList != null) bag.inList = res.inList;
      else if (!SERVER[tab]) bag.total = bag.rows.length;
      if (tab === "exhibits" && bag.total != null) bag.total = bag.rows.filter(function (r) { return !pastName(tab, r); }).length;
      bag.done = SERVER[tab] ? !!res.done : true;
      return bag;
    }).catch(function (e) {
      bag.loading = false;
      bag.ready = true;
      bag.error = /canceling statement/i.test(e.message || "") ? "This list took too long to read." + (FILTERS[tab] ? " Choose a college." : "")
        : /timeout/i.test(e.message || "") ? "The database did not answer in time."
        : /^Could not load /.test(e.message) ? e.message : "This list could not be read.";
      return bag;
    });
  }

  function shownRows() {
    var tab = state.tab;
    var bag = bagFor(tab);
    var q = state.query.trim().toLowerCase(), only = jobRows();
    var rows = bag.rows.filter(function (r) {
      if (only && !only[r.code || r.title]) return false;
      var st = rowStatus(tab, r);
      if (state.statusFilter !== "all" && st !== state.statusFilter) return false;
      if (QUEUES[tab] && !inQueue(tab, r, state.queueFilter)) return false;
      if (FILTERS[tab] && state.college !== "all" && SERVER[tab] && r.college && r.college !== state.college) return false;
      if (FILTERS[tab] && state.subject !== "all" && r.subject && r.subject !== state.subject && esc(r.topCode).indexOf(Object.keys(TOP_TO_SUBJ).filter(function (k) { return TOP_TO_SUBJ[k] === state.subject; })[0] || "\u0000") !== 0) {
        if (tab === "course_slos" && r.subject !== state.subject) return false;
      }
      if (!q || SERVER[tab]) {
        if (!q) return true;
        if (SERVER[tab]) {
          return (esc(r.title) + " " + esc(r.code) + " " + esc(r.college)).toLowerCase().indexOf(q) >= 0;
        }
      }
      var blob = [r.title, r.code, r.also, r.finds, r.primary, r.secondary, r.college, r.statusRaw, rowProposed(tab, r), commonSubject(tab, r)]
        .concat((r.fields || []).map(function (f) { return f.value; })).join(" ").toLowerCase();
      return blob.indexOf(q) >= 0;
    });
    rows.sort(function (a, b) {
      function val(r) {
        if (state.sortCol === "item") return alphaKey(rowTitle(tab, r));
        if (state.sortCol === "subject") {
          var s = commonSubject(tab, r);
          return alphaKey(s === "—" ? "\uffff" : s);
        }
        if (state.sortCol === "proposed") return alphaKey(rowProposed(tab, r) || "\uffff");
        if (state.sortCol === "status") return alphaKey(rowStatus(tab, r));
        if (state.sortCol === "taught") return alphaKey(r.taughtBy || "\uffff");
        if (state.sortCol === "stands" || state.sortCol === "owner") return alphaKey(r[state.sortCol] || "\uffff");
        if (state.sortCol === "credential") return alphaKey(r.credential || "\uffff");
        if (state.sortCol === "held" || state.sortCol === "at" || state.sortCol === "n") return String(1e6 - r[state.sortCol]).padStart(7, "0");
        if (state.sortCol === "sure") return String(100 - (r.sure == null ? -1 : r.sure)).padStart(3, "0");
        return alphaKey(rowTitle(tab, r));
      }
      if (state.sortCol == null && tab === "held_codes" && a.held !== b.held) return b.held - a.held;   /* the most courses first */
      if (state.sortCol == null && META[tab].uses && !perRow(tab)) return 0;   /* the database's own order, the most used first */
      if (state.sortCol == null) return alphaKey(rowTitle(tab, a)).localeCompare(alphaKey(rowTitle(tab, b)));
      var primary = val(a).localeCompare(val(b));
      if (primary !== 0) return primary * state.sortDir;
      return alphaKey(rowTitle(tab, a)).localeCompare(alphaKey(rowTitle(tab, b)));
    });
    return rows;
  }

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      if (k === "class") n.className = attrs[k];
      else if (k === "text") n.textContent = attrs[k] == null ? "" : String(attrs[k]);
      else if (attrs[k] != null && attrs[k] !== false) n.setAttribute(k, String(attrs[k]));
    });
    (kids || []).forEach(function (c) {
      if (c == null || c === false) return;
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  function glossaryNode(text) {
    var frag = document.createDocumentFragment();
    var parts = esc(text).split(GLOSSARY_RE);
    if (parts.length === 1) { frag.appendChild(document.createTextNode(esc(text))); return frag; }
    parts.forEach(function (part) {
      if (!part) return;
      var def = lookupGlossary(part);
      if (!def) { frag.appendChild(document.createTextNode(part)); return; }
      var s = el("span", { class: "ccol-term", tabindex: "0", "data-tip": def, text: part });
      s.addEventListener("mouseenter", showTip);
      s.addEventListener("focus", showTip);
      s.addEventListener("mouseleave", hideTip);
      s.addEventListener("blur", hideTip);
      frag.appendChild(s);
    });
    return frag;
  }
  function showTip(e) {
    var t = e.currentTarget;
    var rect = t.getBoundingClientRect();
    state.tip = { label: t.textContent, text: t.getAttribute("data-tip"), x: Math.max(12, rect.left), y: rect.bottom + 6 };
    paintTip();
  }
  function hideTip() { state.tip = null; paintTip(); }
  function paintTip() {
    var old = document.getElementById("ccol-tip");
    if (old) old.parentNode.removeChild(old);
    if (state.tip && state.tip.of && !state.tip.of.isConnected) state.tip = null;   /* a repaint took its number away */
    if (!state.tip) return;
    var tip = el("div", { id: "ccol-tip", class: "ccol-tip", role: "tooltip" });
    tip.style.left = state.tip.x + "px";
    tip.style.top = state.tip.y + "px";
    tip.appendChild(el("div", { class: "ccol-tip-l", text: state.tip.label }));
    if (state.tip.lines) state.tip.lines.forEach(function (t) { tip.appendChild(el("div", { text: t })); });
    else tip.appendChild(el("div", { text: state.tip.text }));
    document.body.appendChild(tip);
    if (!state.tip.lines) return;
    /* A list of names is long and its column stands at the right, so it is kept inside the window: above its number where it would not fit below. */
    tip.style.left = "12px";   /* measured at the width it can have, not the width its number leaves it */
    tip.style.left = Math.max(12, Math.min(state.tip.x, window.innerWidth - tip.offsetWidth - 12)) + "px";
    if (state.tip.y + tip.offsetHeight > window.innerHeight) tip.style.top = Math.max(12, state.tip.top - tip.offsetHeight - 6) + "px";
  }

  /* The light (Sam, 2026-12-26). On the CO blue band it falls from the corner where the title stands: "the light coming down from the
     college collections corner". A chosen card carries "a milder version of the same thing", in the CO yellow. Each is layers over one flat color, which
     stays exact underneath: where the light lands, a fade back to that color, a glow in the corner, the rays, a soft halo. A number is a
     share in percent; a ray is [degrees from level, share]; a size is [across, down]. The words stand on it, so
     tests/cc_one_view.test.js works out from these same numbers how readable each stays. */
  var RAYS = [[0, 0], [3, 16], [6, 46], [9, 20], [13.5, 92], [18, 34], [23, 100], [28.5, 28], [34, 66], [40, 16], [47, 46], [55, 10], [63, 24], [74, 0]];
  var LIGHT = {
    band: { base: "--seal-blue", beam: "--cmn-beam", soft: "--cmn-beam-deep", at: [-20, -46], rays: 47, halo: ["62%", "300px", 40], fade: ["124%", "560px", 12, 30, 90], glow: ["158px", "92px", 95], land: [54, 95] },
    card: { base: "--cmn-card-sun", beam: "--cmn-card-beam", soft: "--cmn-card-beam", at: [-16, -34], rays: 26, halo: ["80%", "130%", 30], fade: ["112%", "210%", 10, 40, 100] },
    assist: { base: "--cmn-sun", beam: "--cmn-sun-beam", soft: "--cmn-sun-beam", at: [-10, -16], rays: 62, halo: ["78%", "150%", 58], fade: ["118%", "260%", 12, 34, 96] },
    vision: { base: "--cmn-surface", beam: "--cmn-card-beam", soft: "--cmn-card-beam", at: [-30, -60], rays: 24, halo: ["72%", "260px", 26], fade: ["100%", "420px", 8, 45, 100] }
  };
  /* The schematic takes the header's beam without the pool it leaves on the band's floor. */
  LIGHT.how = Object.keys(LIGHT.band).reduce(function (o, k) { if (k !== "land") o[k] = LIGHT.band[k]; return o; }, {});
  function lightOver(L, k) {
    function mix(name, share) { return "color-mix(in srgb,var(" + name + ") " + Math.round(share * 10) / 10 + "%,transparent)"; }
    function pool(size, at, stops) { return "radial-gradient(ellipse " + size[0] + " " + size[1] + " at " + at + "," + stops.join(",") + ")"; }
    var from = L.at[0] + "px " + L.at[1] + "px", out = [];
    if (L.land) out.push(pool(["32%", "28px"], L.land[0] + "% calc(100% - 60px)", [mix(L.beam, L.land[1] * k), mix(L.soft, L.land[1] * k * 0.6) + " 45%", mix(L.soft, 0) + " 100%"]));
    out.push(pool(L.fade, from, [mix(L.base, 0) + " " + L.fade[2] + "%", mix(L.base, L.fade[3]) + " 45%", mix(L.base, L.fade[4]) + " 100%"]));
    if (L.glow) out.push(pool(L.glow, "0 -10px", ["color-mix(in srgb,color-mix(in srgb,var(" + L.beam + ") 41%,var(--on-seal-blue)) " + L.glow[2] * k + "%,transparent)", mix(L.beam, L.glow[2] * k * 0.62) + " 34%", mix(L.beam, 0) + " 100%"]));
    out.push("conic-gradient(from 90deg at " + from + "," + RAYS.map(function (r) { return mix(L.beam, L.rays * k * r[1] / 100) + " " + r[0] + "deg"; }).join(",") + "," + mix(L.beam, 0) + " 74deg)");
    out.push(pool(L.halo, "0 0", [mix(L.soft, L.halo[2] * k), mix(L.soft, 0) + " 100%"]));
    return out.join(",");   /* an image only: the flat color is the rule's own background, so it shows even where a layer cannot be drawn */
  }
  /* The Chancellor's Office seal, ghosted in the band's upper left corner (Sam, 2026-12-26: "barely visible so it doesn obstruct anything but is a
     subtle CO marker", "bring it down and over a bit more", "left corner looks even better!"). Its file is white on nothing, so the band shows
     through. ink is its strongest share in percent, which tests/cc_one_view.test.js lays over the light before it reads each word. wide and phone
     are its size and how far it hangs off the corner, across and down. */
  var SEAL = { file: "commons_seal.svg", ink: 7.5, wide: [590, -171, -183], phone: [420, -122, -130] };
  function sealed(k, at) {
    var L = LIGHT.band, rest = 3 + (L.land ? 1 : 0) + (L.glow ? 1 : 0), each = function (w) { return new Array(rest + 1).join("," + w); };
    return "background-image:url(" + SEAL.file + ")," + lightOver(L, k) + ";background-repeat:no-repeat;background-size:" + at[0] + "px " + at[0] + "px" + each("auto") +
      ";background-position:" + at[1] + "px " + at[2] + "px" + each("0 0") + ";";
  }
  function ensureCss() {
    if (document.getElementById("ccol-css")) return;
    var css = [
      ".ccol{font-family:'Source Sans 3',var(--cmn-sans),sans-serif;color:var(--cmn-ink);background:linear-gradient(180deg,var(--cmn-surface) 0%,var(--cmn-page) 35%,var(--cmn-head-bg) 100%);border-radius:12px;padding:16px clamp(10px,2vw,24px) 24px;}",
      ".ccol h2,.ccol h3{font-family:'Playfair Display',Georgia,serif;font-weight:700;color:var(--seal-blue-text);}",
      ".ccol-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 16px;margin:0 0 10px;}",
      ".ccol-head h2{margin:0;}",
      ".ccol-head-acts{display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px;}",
      ".ccol-hid{flex:1 1 100%;margin:0;font-size:13px;color:var(--cmn-muted);}",
      ".ccol-panel-top{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 16px;}",
      ".ccol-panel-top h3{margin-bottom:4px;}",
      ".ccol-frame{display:flex;align-items:flex-start;}",
      ".ccol-main{flex:1 1 0%;min-width:0;container-type:inline-size;}",
      ".ccol-kn{margin:0 0 4px;font-size:12px;line-height:16px;}",
      "a.ccol-kn-n+span,.ccol-kn-p+span{padding-top:4px;}",
      ".ccol-kn-p{display:block;min-height:24px;line-height:24px;}",
      ".ccol-kn:has(.ccol-kn-n,.ccol-kn-p){display:grid;grid-template-columns:44px minmax(0,1fr);gap:0 4px;align-items:start;}",
      ".ccol-kn-n{display:block;justify-self:start;min-height:24px;min-width:24px;font-size:inherit;line-height:24px;font-weight:400;color:var(--cmn-link);text-decoration:underline;text-underline-offset:3px;}",
      ".ccol-desk-top{display:flex;align-items:center;justify-content:space-between;gap:12px;}",
      ".ccol-desk-top h3{margin:0;font-size:16px;}",
      ".ccol-ai-picks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0 0 8px;}",
      ".ccol-ai-pick span{display:block;font-size:12px;color:var(--cmn-muted);}",
      ".ccol-ai-pick input{font:inherit;width:100%;box-sizing:border-box;min-height:32px;padding:2px 8px;border:1px solid var(--cmn-muted);border-radius:6px;background:var(--cmn-surface);color:inherit;}",
      ".ccol-swap-in{grid-column:1/-1;}",
      ".ccol-swap-tick{display:flex;gap:8px;align-items:flex-start;min-height:24px;}",
      ".ccol-swap-tick input{width:20px;height:20px;margin:2px 0 0;flex:none;accent-color:var(--cmn-accent);}",
      ".ccol-swap-tick span span{display:block;overflow-wrap:anywhere;}",
      ".ccol-swap-list{list-style:none;margin:10px 0 0;padding:0;}",
      ".ccol-swap-list li{padding:8px 0;border-top:1px solid var(--cmn-line);}",
      ".ccol-swap-list p{margin:2px 0 0 28px;}",
      ".ccol-swap-list p:empty{display:none;}",
      ".ccol-swap-was{color:var(--cmn-muted);}",
      ".ccol-ai-pick select{font:inherit;width:100%;min-height:32px;border:1px solid var(--cmn-muted);border-radius:6px;background:var(--cmn-surface);color:inherit;}",
      "#ccol-ai-list{margin:0 0 8px;padding-left:28px;line-height:1.45;}#ccol-ai-list>[data-kind=number]{list-style:none;}.ccol-ai-size{font-weight:600;}#ccol-ai>.ccol-ai-picks>:first-child{grid-column:1/-1;}",
      "#ccol-ai-list li{margin:0 0 12px;}",
      ".ccol-ai-name{font-weight:700;}",
      ".ccol-ai-acted{margin:4px 0 0;}.ccol-ai-acted ul,.ccol-ai-jobs [data-parked],#ccol-ai [data-parked]{margin:4px 0 0;padding-left:18px;}.ccol-ai-acted li,#ccol-ai [data-parked] li{margin:0 0 4px;}",
      ".ccol-ai-sec{border-top:1px solid var(--cmn-line);margin:12px 0 0;padding:8px 0 0;}.ccol-ai-sech{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 14px;}.ccol-ai-sech h4{margin:0;font:inherit;font-weight:700;}",
      ".ccol-ai-jobs{list-style:none;margin:0;padding:0;}.ccol-ai-jobs>li{margin:0 0 12px;}",
      "#ccol-ai-list .ccol-src{margin:0;}",
      ".ccol-ai-acts{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;margin:6px 0 0;}",
      ".ccol .ccol-next{display:inline-flex;align-items:center;min-height:28px;box-sizing:border-box;padding:4px 12px;border:1px solid var(--seal-blue);border-radius:6px;background:var(--seal-blue);color:var(--white,#fff);font:inherit;font-weight:600;text-decoration:none;cursor:pointer;}",
      ".ccol-ai-said{margin:8px 0 0;}.ccol-hand{margin:14px 0 8px;}.ccol-hand>.ccol-src{margin:2px 0 0;}.ccol-hand>.cho-box{margin-top:6px;}#ccol-ai-items{margin:0 0 8px;padding-left:22px;}#ccol-ai-items li{margin:0 0 6px;}#ccol-ai-items .ccol-src{margin:0;}",
      "#ccol-ai-list ul{margin:0;padding-left:18px;}#ccol-ai-list ul li{margin:0;}",
      ".ccol-ai-first{margin:0 0 12px;padding:0 0 8px;border-bottom:1px solid var(--cmn-line);line-height:1.45;}",
      ".ccol-ai-first span{display:flex;gap:16px;}",
      ".ccol-ai-go{display:inline-block;min-height:24px;line-height:24px;color:var(--cmn-link);text-decoration:underline;text-underline-offset:2px;}",
      ".ccol-arr{list-style:none;margin:0 0 8px;padding:0;}",
      ".ccol-arr li{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:2px 12px;padding:4px 0;border-bottom:1px solid var(--cmn-line-soft);}",
      ".ccol-arr-n{flex:1 1 140px;}",
      ".ccol-arr-b{display:flex;gap:12px;}",
      ".ccol-arr-b .ccol-word{min-width:28px;}",
      ".ccol-word[disabled]{color:var(--cmn-muted);text-decoration:none;cursor:default;}",
      ".ccol-parts{display:flex;flex-wrap:wrap;gap:4px 16px;margin:0 0 6px;}",
      ".ccol-parts span{font-weight:400;}",
      ".ccol-taught{list-style:none;margin:4px 0;padding:0;}",
      ".ccol-taught li{margin:0 0 6px;}",
      "[data-taught] .ccol-word{text-align:left;padding-left:0;padding-right:0;}",
      ".ccol-taught .ccol-code{display:block;margin:0;}",
      ".ccol-cap{font-size:13px;color:var(--cmn-muted);line-height:1.45;margin:0 0 8px;}",
      ".ccol-tools{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin:4px 0 8px;}",
      ".ccol-find{flex:1 1 280px;max-width:520px;font:inherit;font-size:14px;padding:6px 8px;border:1px solid var(--cmn-line);border-radius:6px;background:var(--cmn-surface);color:inherit;}",
      ".ccol-word{font:inherit;font-size:13px;background:none;border:none;padding:0 2px;cursor:pointer;color:var(--cmn-link);text-decoration:underline;text-underline-offset:2px;min-height:24px;min-width:24px;}",
      /* A trial on this page alone (Sam, 2026-12-24): "we could get away with just the blue font and no underline to
         indicate clickable. let's try". The underline comes back under the pointer and on focus. */
      ".ccol :is(.ccol-word,.ccol-kn-n,.ccol-ai-go,.ccol-item-btn,.ccol-dd a):not(:hover):not(:focus-visible),#tab-commons:has(.ccol) .cpl-back-needs a:not(:hover):not(:focus-visible){text-decoration:none;}",
      ".ccol-word[aria-pressed=true]{color:inherit;text-decoration:none;font-weight:600;}",
      ".ccol-curate{font:inherit;font-size:13px;font-weight:600;padding:7px 16px;margin-left:6px;border-radius:6px;cursor:pointer;border:1px solid var(--seal-blue);background:var(--seal-blue);color:var(--on-seal-blue);min-height:32px;}",
      ".ccol-note{font-size:12px;color:var(--cmn-muted);display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;margin:0 0 6px;}",
      ".ccol-cols{display:inline-flex;flex-wrap:wrap;gap:4px 14px;align-items:center;}",
      ".ccol-split{display:flex;flex-wrap:nowrap;align-items:flex-start;gap:0;}",
      ".ccol-scroller{flex:1 1 0%;min-width:min(320px,calc(100% - 254px));border:1px solid var(--cmn-line);border-radius:6px;overflow:auto;max-height:75vh;}",
      ".ccol-table{width:100%;table-layout:fixed;border-collapse:collapse;font-size:12px;line-height:1.35;}",
      ".ccol-table th{position:sticky;top:0;z-index:1;background:var(--cmn-head-bg);color:var(--cmn-heading);text-align:center;font-weight:700;padding:6px 8px;border-bottom:1px solid var(--cmn-line);}",
      ".ccol-table th button{font-weight:700;}",
      ".ccol-table th.ccol-item{text-align:left;}",
      ".ccol-tagged,.ccol-chips{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;min-width:0;}.ccol-chips{gap:0 6px;}.ccol-tagged>.ccol-item-btn{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:inherit;}.ccol-chip{position:relative;padding:0 7px;background:none;color:var(--cmn-ink-2);font-size:11px;font-weight:400;line-height:24px;white-space:nowrap;text-decoration:none;}.ccol-chip::after{content:'';position:absolute;inset:2px 0;border:1px solid var(--border-strong);border-radius:3px;pointer-events:none;}a.ccol-chip:hover{text-decoration:underline;}.ccol-chip:focus-visible{outline:2px solid var(--cmn-link);outline-offset:2px;}.ccol-side-chips{padding:0 16px 10px;}",
      ".ccol-table tbody tr{background:var(--cmn-surface);}",
      ".ccol-table td{padding:3px 8px;border-bottom:1px solid var(--cmn-line-soft);vertical-align:middle;}",
      ".ccol-nowrap td{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      /* A heading takes a second line rather than lose its end: Common subject, Courses held. */
      ".ccol-table th{white-space:normal;overflow:hidden;line-height:1.25;}.ccol-table th:not(.ccol-item){padding-left:4px;padding-right:4px;}",
      "@media(max-width:1100px){.ccol-table th:not(.ccol-item){padding-left:2px;padding-right:2px;}.ccol-table th .ccol-word{font-size:12px;padding:0;}}",
      ".ccol-wrap td{white-space:normal;overflow-wrap:break-word;vertical-align:top;}",
      ".ccol-jobt{margin:8px 0 12px;min-width:0;max-width:100%;}.ccol-jobt-h{margin:0 0 6px;font-size:15px;color:var(--cmn-heading);}.ccol-jobt-wrap{max-width:100%;overflow-x:auto;min-width:0;}",
      ".ccol-jobt-table{width:100%;table-layout:fixed;}.ccol-jobt-table td,.ccol-jobt-table th{overflow-wrap:break-word;vertical-align:top;}.ccol-jobt-n{font-weight:400;}.ccol-jobt-code{font-weight:400;}.ccol-jobt-rec{font-weight:700;}",
      ".ccol-jobt-diff{display:inline-flex;align-items:center;color:#9C1219;vertical-align:-2px;margin-right:2px;}.ccol-jobt-flag{display:block;}.ccol-jobt-open{margin-top:2px;}",
      ".ccol-jobt-detail td{background:var(--cmn-surface);padding:6px 10px 8px 18px;}.ccol-jobt-gh{margin:6px 0 2px;font-weight:600;}.ccol-jobt-cl{margin:0 0 4px;padding-left:18px;}.ccol-jobt-cl li{overflow-wrap:break-word;}",
      ".ccol-jobt-eh{margin:8px 0 2px;font-weight:600;font-size:13px;}.ccol-jobt-ev{margin:0 0 4px;padding-left:22px;font-size:12px;}.ccol-jobt-ev li{overflow-wrap:anywhere;}.ccol-jobt-note{font-size:12px;}",
      /* Narrow panes (Sam, 2027-01-01): the table fills its box, cells wrap instead of clipping, and nothing pushes the table past its box. */
      ".ccol-scroller{max-width:100%;min-width:0;}.ccol-table{max-width:100%;}.ccol-table td,.ccol-table th{overflow-wrap:break-word;min-width:0;}",
      ".ccol-wrap td .ccol-item-btn,.ccol-wrap td .ccol-code,.ccol-wrap td a{white-space:normal;overflow-wrap:break-word;max-width:100%;}",
      ".ccol-wrap .ccol-under{overflow:visible;text-overflow:clip;white-space:normal;}",
      ".ccol-sumwrap{overflow-x:auto;max-width:100%;min-width:0;}.ccol-sum{min-width:0;}.ccol-sum th,.ccol-sum td{white-space:normal;overflow-wrap:break-word;}",
      ".ccol-item-btn{font:inherit;background:none;border:none;padding:0;margin:0;color:var(--cmn-link);text-decoration:underline;text-underline-offset:2px;cursor:pointer;text-align:left;min-height:24px;min-width:24px;}",
      ".ccol-code{color:var(--cmn-muted);margin-left:6px;}.ccol-under{display:block;margin-left:0;overflow:hidden;text-overflow:ellipsis;}",
      ".ccol-center{text-align:center;}",
      ".ccol-left{text-align:left;}",
      ".ccol-grip{position:absolute;top:-4px;right:-8px;width:16px;height:calc(100% + 8px);cursor:col-resize;touch-action:none;border-right:1px solid var(--cmn-line);}",
      ".ccol-sidegrip{flex:0 0 14px;align-self:stretch;cursor:col-resize;touch-action:none;display:flex;align-items:center;justify-content:center;}",
      ".ccol-sidegrip i{width:2px;height:48px;border-radius:2px;background:var(--cmn-line);display:block;}",
      /* In a small window the panel gives way first, down to 240px, so the list and the panel always fit side by side (grip 14px). */
      ".ccol-frame>.ccol-main{min-width:min(360px,calc(100% - 254px));}",
      ".ccol-side{min-width:240px;position:sticky;top:8px;border:1px solid var(--cmn-line);border-radius:10px;overflow:hidden;max-height:calc(100vh - 16px);display:flex;flex-direction:column;background:var(--cmn-surface);}",
      ".ccol-side-h{padding:8px 12px;border-bottom:1px solid var(--cmn-line);background:var(--cmn-head-bg);font-family:'Playfair Display',Georgia,serif;font-weight:700;font-size:15px;color:var(--seal-blue-text);}",
      ".ccol-side-b{padding:12px 16px 16px;overflow:auto;font-size:13px;}",
      ".ccol-dt{font-size:11px;font-weight:600;color:var(--cmn-muted);margin:0 0 2px;}",
      ".ccol-dd{margin:0 0 8px;line-height:1.45;overflow-wrap:anywhere;white-space:pre-line;}",
      ".ccol ul.ccol-dd{padding-left:18px;}",
      ".ccol-fact{display:grid;grid-template-columns:minmax(84px,40%) minmax(0,1fr);column-gap:12px;align-items:baseline;margin:0 0 6px;}.ccol-fact>.ccol-dt,.ccol-fact>.ccol-dd{margin:0;}.ccol-fact>.ccol-dt{font-size:12px;font-weight:400;}.ccol-fact .ccol-word{height:auto;padding:0;text-align:left;white-space:normal;}",
      ".ccol-long{margin:12px 0 0;}.ccol-long>.ccol-dt{font-size:12px;}.ccol-about{margin:14px 0 0;padding:8px 0 0;border-top:1px solid var(--cmn-line);}.ccol-about>summary{cursor:pointer;font-size:12px;color:var(--cmn-link);line-height:24px;}.ccol-about[open]>summary{margin:0 0 6px;}",
      ".ccol-dd a{display:inline-block;min-height:24px;line-height:24px;color:var(--cobalt);text-decoration:underline;text-underline-offset:3px;}",
      ".ccol-src{font-size:12px;color:var(--cmn-muted);margin:2px 0 6px;}",
      ".ccol-empty{color:var(--cmn-muted);}",
      ".ccol-term{border-bottom:1px dotted var(--seal-blue-text);cursor:help;}",
      ".ccol-tip{position:fixed;max-width:300px;z-index:9999;pointer-events:none;background:var(--seal-blue);color:var(--on-seal-blue);padding:8px 11px;border-radius:7px;font-size:12px;line-height:1.4;font-family:'Source Sans 3',sans-serif;}",
      ".ccol-tip-l{font-weight:700;margin-bottom:2px;}",
      ".ccol-more{display:flex;justify-content:center;padding:8px 10px;}",
      ".ccol-act{font:inherit;font-size:12px;font-weight:600;padding:4px 10px;border-radius:6px;cursor:pointer;border:1px solid var(--seal-blue);background:var(--seal-blue);color:var(--on-seal-blue);}",
      ".ccol-act.ccol-quiet{background:var(--cmn-surface);color:inherit;border-color:var(--cmn-line);}",
      ".ccol-prompt{white-space:pre-wrap;word-break:break-word;max-height:180px;overflow:auto;background:var(--cmn-head-bg);border:1px solid var(--cmn-line);border-radius:6px;padding:6px 8px;margin:0 0 8px;}",
      ".ccol-prompt:empty{display:none;}",
      ".ccol-round{border:1px solid var(--cmn-line);border-radius:8px;padding:8px 10px;margin:0 0 8px;}",
      ".ccol-round:focus-visible{outline:2px solid var(--seal-blue);outline-offset:2px;}",
      "#ccol-round{margin:8px 0 14px;line-height:1.45;}#ccol-round p{margin:0 0 6px;}.ccol-round-of{margin:0 0 8px;padding-left:18px;}",
      ".ccol-round-read{display:flex;align-items:center;gap:10px;margin:0 0 6px;}.ccol-round-read>:first-child{flex:0 0 auto;}.ccol-round-read>:last-child{min-width:0;}",
      ".ccol .ccol-next[disabled]{background:var(--cmn-head-bg);border-color:var(--cmn-line);color:var(--cmn-muted);cursor:default;}",
      "#ccol-round .ccol-next{height:auto;text-align:left;}.ccol-lookup{align-items:center;margin:0 0 8px;}.ccol-lookup .ccol-find{flex:1 1 9ch;min-width:9ch;max-width:16ch;}.ccol-lookup.ccol-long .ccol-find{flex-basis:24ch;max-width:52ch;}.ccol-round-form{margin:8px 0 0;}.ccol-round-form .ccol-ai-pick{display:block;margin:0 0 8px;}.ccol-round-form .ccol-find{box-sizing:border-box;width:100%;max-width:none;}",
      ".ccol-card{border:1px solid var(--cmn-line);border-radius:8px;padding:8px 10px;margin:0 0 8px;}",
      /* AI Assist leads each Curate card as a filled Chancellor's Office blue button (Sam, 2026-12-22: he could not
         find the underlined word at the card's foot). White on --seal-blue is 12.9:1; the border takes
         --seal-blue-text so the edge and focus ring read 5.6:1 on the dark card, where the navy alone reads 1.15:1. */
      ".ccol-card-top{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;margin:0 0 6px;}",
      ".ccol-card-top .ccol-src{margin:0;flex:1 1 auto;}",
      ".ccol-assist{font:inherit;font-size:13px;font-weight:700;padding:6px 14px;min-height:32px;border-radius:6px;cursor:pointer;border:1px solid var(--seal-blue-text);background:var(--seal-blue);color:var(--on-seal-blue);}",
      ".ccol-assist:hover{text-decoration:underline;text-underline-offset:3px;box-shadow:0 0 0 2px var(--cmn-surface),0 0 0 4px var(--seal-blue-text);}",
      ".ccol-menu{position:relative;}.ccol-menu-b{font:inherit;font-size:13px;text-align:left;padding:6px 30px 6px 12px;min-height:32px;max-width:320px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border:1px solid var(--border-strong);border-radius:6px;background:var(--cmn-surface);color:var(--cmn-ink-2);cursor:pointer;}",
      ".ccol-menu-b::after{content:'';position:absolute;right:13px;top:12px;width:6px;height:6px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:rotate(45deg);pointer-events:none;}.ccol-menu-b:hover{border-color:var(--seal-blue-text);}.ccol-menu-k{color:var(--cmn-muted);}",
      ".ccol-menu-l{position:absolute;z-index:30;top:calc(100% + 4px);left:0;width:max-content;min-width:100%;max-width:min(340px,88vw);max-height:min(420px,60vh);overflow:auto;padding:6px;border:1px solid var(--border-strong);border-radius:8px;background:var(--surface-opaque);box-shadow:0 10px 28px rgba(0,20,50,.18);}",
      ".ccol-menu-l label{display:flex;align-items:center;gap:8px;min-height:30px;padding:2px 8px;border-radius:5px;font-size:13px;cursor:pointer;}.ccol-menu-l label:hover{background:var(--cmn-head-bg);}.ccol-menu-l input{width:16px;height:16px;margin:0;flex:none;}.ccol-menu-n{margin-left:auto;padding-left:16px;color:var(--cmn-muted);font-variant-numeric:tabular-nums;}",
      ".ccol-assist.ccol-second{background:none;color:var(--seal-blue-text);font-weight:600;padding:7px 16px;}",
      ".ccol .ccol-assist:focus-visible{outline:3px solid var(--seal-blue-text);outline-offset:3px;}",
      ".ccol-sumwrap{overflow-x:auto;max-width:100%;}",
      ".ccol-sum{width:100%;min-width:0;table-layout:fixed;overflow-wrap:anywhere;border-collapse:collapse;font-size:13px;margin-top:8px;}",
      ".ccol-sum th,.ccol-sum td{border-bottom:1px solid var(--cmn-line);padding:6px 8px;text-align:left;vertical-align:top;}",
      ".ccol-sum th{font-weight:700;}",
      ".ccol-err{color:var(--cmn-ask-fg);background:var(--cmn-ask-bg);padding:8px 10px;border-radius:6px;}",
      ".ccol-err .ccol-word{color:inherit;font-weight:600;}",   /* the link blue is 1.36:1 on the dark notice's amber */
      ".ccol-table tr[aria-current=true]{background:var(--cmn-head-bg);}",
      ".ccol :focus-visible{outline:2px solid var(--cmn-accent);outline-offset:2px;}",
      /* The debut look (Sam, 2026-12-24): a masthead, the cards as one sheet rising out of it, AI Assist the only gold. */
      ".ccol{background:var(--cmn-surface);padding:0 32px 36px;}",
      ".ccol:not(:has(.ccol-head)){padding-top:16px;}",
      ".ccol-head{margin:0 -32px;padding:28px 32px 92px;background:var(--seal-blue);color:var(--on-seal-blue);border-radius:12px 12px 0 0;}",
      ".ccol .ccol-head h2{font-size:38px;line-height:1.1;color:var(--on-seal-blue);}",
      /* COBI's one row stands over this band (cobi_front.js, BARE). The band slides up under it, to the window's edges, so the two are one blue
         block and the light and the seal start in the window's own corner, behind the row's words. --cfr-row is how high the row stands. 16px is
         the room commons.js keeps at the sides: the bottom bar still has it, and the block's own margin is what makes room for a side panel. */
      "html.cfr-on[data-cfr-bare=row] #tab-commons>:has(.ccol-head){margin-top:calc(-1*var(--cfr-row,0px));padding-top:0;}html.cfr-on[data-cfr-bare=row] #commons-root:has(.ccol-head){margin:0 -16px;}html.cfr-on[data-cfr-bare=row] :is(.ccol,.ccol-head){border-radius:0;}html.cfr-on[data-cfr-bare=row] .ccol-head{padding-top:calc(var(--cfr-row,0px) + 10px);}",
      ".ccol-stamp{margin:4px 0 0;font-size:13px;color:color-mix(in srgb,var(--on-seal-blue) 82%,var(--seal-blue));outline:none;}",
      ".ccol-main{position:relative;}.ccol-why{position:absolute;z-index:30;box-sizing:border-box;padding:12px 16px 14px;border-radius:8px;background-color:var(--cmn-card-sun);color:var(--cmn-ink);font-size:14px;line-height:21px;box-shadow:0 14px 28px color-mix(in srgb,var(--seal-blue) 22%,transparent);}.ccol-why[hidden],.ccol-for{display:none;}@media (hover:none){.ccol-for:not(:empty){display:block;}}",
      "#ccol-vision-open{text-decoration:underline;text-underline-offset:3px;font-size:inherit;}.ccol-vision{box-sizing:border-box;width:min(760px,calc(100vw - 32px));max-height:calc(100dvh - 32px);overflow:hidden;margin:auto;padding:0;border:0;border-radius:12px;background-color:var(--cmn-surface);color:var(--cmn-ink);box-shadow:0 24px 64px color-mix(in srgb,var(--seal-blue) 40%,transparent);}.ccol-vision::backdrop{background:color-mix(in srgb,var(--seal-blue) 45%,transparent);}",
      ".ccol-vision>div{background-image:" + lightOver(LIGHT.vision, 1) + ";display:flex;flex-direction:column;box-sizing:border-box;max-height:calc(100dvh - 32px);padding:24px 0 0;}.ccol-vision-top{padding:0 32px 10px;display:flex;align-items:baseline;justify-content:space-between;gap:16px;}.ccol-vision h3{margin:0;font-family:'Playfair Display',Georgia,serif;font-size:28px;line-height:36px;font-weight:700;color:var(--seal-blue-text);}.ccol-vision-body{overflow:auto;min-height:0;padding:0 32px 22px;}.ccol-vision-body:focus-visible{outline:2px solid var(--seal-blue-text);outline-offset:-3px;}.ccol-vision h4{margin:0;font-size:14px;line-height:22px;font-weight:600;color:var(--cmn-muted);}.ccol-vision section+section{margin-top:14px;padding-top:13px;border-top:1px solid var(--cmn-line);}.ccol-vision a{color:var(--seal-blue-text);text-decoration:underline;text-underline-offset:3px;}.ccol-vision p{margin:9px 0 0;font-size:16px;line-height:25px;}.ccol-vision p,.ccol-vision li{text-wrap:pretty;}.ccol-vision ul{list-style:none;margin:9px 0 0;padding:0;}.ccol-vision li{margin:0 0 5px;font-size:16px;line-height:24px;}.ccol-vision strong{font-weight:600;color:var(--seal-blue-text);}.ccol-vision .ccol-vision-lead{margin-top:4px;font-size:20px;line-height:29px;font-weight:600;color:var(--seal-blue-text);}@media (max-width:560px){.ccol-vision>div{padding-top:18px;}.ccol-vision-top{padding:0 18px 8px;}.ccol-vision-body{padding:0 18px 22px;}}",
      ".ccol-intro{margin:6px 0 0;font-size:15px;color:var(--on-seal-blue);}",
      /* The light over the CO blue, and a milder one on the chosen card (LIGHT, below). */
      /* The light's own colors, beside the Commons' palette in commons.js and never in it: only this page draws them. */
      "#tab-commons{--cmn-beam:#5C9CE4;--cmn-beam-deep:#1671D9;--cmn-card-sun:#FFF8E6;--cmn-card-beam:#F4B300;--cmn-sun:#F6EBCB;--cmn-sun-beam:#E3B341;}",
      ":root[data-theme=\"dark\"] #tab-commons{--cmn-card-sun:#2B2618;--cmn-card-beam:#6B5010;}",
      "@media (prefers-color-scheme:dark){:root:not([data-theme=\"light\"]) #tab-commons{--cmn-card-sun:#2B2618;--cmn-card-beam:#6B5010;}}",
      ".ccol-head{" + sealed(1, SEAL.wide) + "}@media (max-width:1180px){.ccol-head{" + sealed(0.5, SEAL.wide) + "}}@media (max-width:560px){.ccol-head{" + sealed(0.5, SEAL.phone) + "}}",
      ".ccol .ccol-lc:has(>[aria-current=true]){background-color:var(--cmn-card-sun);background-image:" + lightOver(LIGHT.card, 1) + ";}",
      ".ccol-head .ccol-word,.ccol-head .ccol-hid{color:var(--on-seal-blue);font-size:14px;}",
      ".ccol .ccol-head :focus-visible{outline-color:var(--on-seal-blue);}",
      "#ccol-ai-open{font-size:14px;line-height:20px;font-weight:600;letter-spacing:.01em;min-height:0;padding:7px 19px;border:0;border-radius:8px;background-color:var(--cmn-sun);background-image:" + lightOver(LIGHT.assist, 1) + ";color:var(--seal-blue);}",
      ".ccol-frame{position:relative;}",
      /* The page's white steps up into the masthead to carry the Phase 1 line; the figures stand open beneath it. */
      ".ccol-phase{position:relative;margin:-64px 0 0;padding:10px 16px 30px;background:var(--cmn-surface);border-radius:8px 8px 0 0;font-size:14px;color:var(--cmn-ink);}",
      ".ccol-phase-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px 22px;}.ccol-phase-row strong{color:var(--seal-blue-text);}",
      ".ccol-phase-part{display:flex;flex:1 1 360px;align-items:center;gap:4px 12px;min-width:min-content;}.ccol-phase-w{white-space:nowrap;}.ccol-phase-short{display:none;}",
      "@media (max-width:480px){.ccol-phase-part{flex-wrap:wrap;min-width:0;}}",
      ".ccol-phase-bar{display:flex;gap:2px;flex:1 1 90px;min-width:60px;height:6px;border-radius:3px;overflow:hidden;background:var(--cmn-line);}",
      ".ccol-phase-bar i{display:block;height:6px;}.ccol-phase-before{background:var(--seal-blue-text);}.ccol-phase-late{background:color-mix(in srgb,var(--seal-blue-text) 55%,var(--cmn-surface));}",
      ".ccol-phase-details{margin-top:10px;padding-top:10px;border-top:1px solid var(--cmn-line);}.ccol-phase-details p{margin:8px 0 0;}.ccol-phase-asof{color:var(--cmn-ink-2);}",
      ".ccol-phase-scroll{overflow-x:auto;}.ccol-phase-table{width:100%;border-collapse:collapse;font-size:14px;}.ccol-phase-table th,.ccol-phase-table td{padding:6px 8px;text-align:left;vertical-align:top;border-bottom:1px solid var(--cmn-line);}",
      ".ccol-phase-table thead th{font-weight:700;border-bottom:2px solid var(--seal-blue-text);}.ccol-phase-table tbody th{font-weight:400;}.ccol-phase-table td{white-space:nowrap;}",
      "@media (max-width:900px){.ccol-phase{padding:10px 12px;}.ccol-phase-part{flex:1 1 100%;}.ccol-phase-table{min-width:760px;}}",
      ".ccol-phase-figs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:12px 32px;margin-top:14px;}.ccol-phase-fig{margin:0;min-width:0;}.ccol-phase-fig figcaption{font-weight:700;color:var(--seal-blue-text);}",
      ".ccol-phase-fig p.ccol-phase-scale,.ccol-phase-fig p.ccol-phase-days,.ccol-phase-fig p.ccol-phase-say{margin:2px 0 4px;color:var(--cmn-ink-2);}.ccol-phase-days{display:flex;justify-content:space-between;}",
      ".ccol-phase-plot{display:block;width:100%;height:96px;overflow:visible;}.ccol-phase-plot *{vector-effect:non-scaling-stroke;fill:none;}.ccol-phase-line{stroke:var(--seal-blue-text);stroke-linecap:round;stroke-width:2;stroke-linejoin:round;}",
      ".ccol-phase-base{stroke:var(--cmn-line);stroke-width:1;}.ccol-phase-need{stroke:var(--cmn-ink-2);stroke-width:1.5;stroke-dasharray:6 4;}.ccol-phase-hair{stroke:var(--cmn-ink-2);stroke-width:1;}",
      ".ccol-phase-fold{margin-top:6px;}.ccol-phase-fold summary{cursor:pointer;color:var(--seal-blue-text);min-height:24px;}.ccol-phase-daily{max-width:560px;min-width:0;}",
      "@media (max-width:560px){.ccol-phase-row{gap:2px 12px;}.ccol-phase-long{display:none;}.ccol-phase-short{display:inline;min-width:16.5em;}}",
      /* Each list is an open figure, as on COBI's own page (December 31, 2026): its count and its title in one row of the display serif, 247
         Subjects, then how far along it is, with no sheet, hairline or shadow. Both keep the regular weight of December 24's "no bold on numbers";
         Playfair is loaded from 600 up, so they draw as COBI's figures do. The list in use keeps its light and a bar under the pair.
         Every card has one width, so a size taken from the card (cqi) is one size for them all. The longest pair, 75 Training Agencies, is
         9.25em wide, and 175 would make it 9.6em, so a size of the card's width over 9.9 holds each pair in one row. A phone's card would take
         that under 21px: the size stops there, a title that does not fit goes beneath its figure, and 8.1 keeps the longest title whole. */
      ".ccol-tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px 12px;align-items:stretch;list-style:none;margin:2px -12px 28px;padding:0;}",
      "@container (max-width:1000px){.ccol-tabs{grid-template-columns:repeat(3,minmax(0,1fr));}}",
      "@container (max-width:560px){.ccol-tabs{grid-template-columns:repeat(2,minmax(0,1fr));}}",
      ".ccol-lc{position:relative;container-type:inline-size;display:grid;grid-template-columns:minmax(0,1fr) 28px;align-content:start;box-sizing:border-box;min-width:0;margin:0;padding:12px 12px 14px;border-radius:8px;cursor:pointer;}.ccol-lc:focus{outline:none;}",
      ".ccol-lc>.ccol-tab{grid-column:1/-1;grid-row:1;}.ccol-lc>.ccol-prog{grid-column:1/-1;grid-row:2;}.ccol-lc>.ccol-open{grid-column:2;grid-row:2;}.ccol-lc>.ccol-keys{grid-column:1/-1;grid-row:3;}",
      ".ccol-tab{display:block;width:fit-content;max-width:100%;min-height:24px;min-width:0;padding:0 0 5px;border:0;border-bottom:3px solid transparent;border-radius:0;background:none;font-family:'Playfair Display',Georgia,serif;font-size:min(2.6rem,max(100cqi/9.9,min(100cqi/8.1,21px)));font-weight:400;line-height:1.15;letter-spacing:-.012em;font-variant-numeric:lining-nums;color:var(--cmn-heading);text-align:left;cursor:pointer;}",
      ".ccol-tab[aria-current=true]{border-bottom-color:var(--cmn-link);}",
      ".ccol-lc:hover>.ccol-tab,.ccol-tab:focus-visible{text-decoration:underline;text-decoration-thickness:1.5px;text-underline-offset:4px;}",
      ".ccol-tab>span{white-space:nowrap;}.ccol-pill{color:var(--cmn-link);}",
      ".ccol-prog{min-height:28px;margin:0;padding:3px 28px 0 0;font-size:13px;line-height:18px;color:var(--cmn-ink-2);}",
      ".ccol-prog i{display:block;height:3px;margin:9px -28px 0 0;border-radius:2px;background:color-mix(in srgb,var(--seal-blue-text) 16%,transparent);}",
      ".ccol-prog b{display:block;height:3px;border-radius:2px;background:var(--seal-blue-text);}",
      ".ccol-open{position:relative;width:28px;height:24px;padding:0;border:0;background:none;cursor:pointer;}",
      ".ccol-open::before{content:'';position:absolute;right:4px;top:7px;width:7px;height:7px;border:solid var(--cmn-muted);border-width:0 1.5px 1.5px 0;transform:rotate(45deg);transition:transform .15s;}",
      ".ccol-open:hover::before{border-color:var(--seal-blue-text);}",
      ".ccol-open[aria-expanded=true]::before{transform:translateY(4px) rotate(225deg);}",
      ".ccol-keys{padding:10px 0 0;}.ccol-kn{font-size:13px;line-height:18px;}.ccol-kn:has(.ccol-kn-n,.ccol-kn-p){grid-template-columns:52px minmax(0,1fr);}",
      ".ccol-panel-top h3{font-size:24px;}",
      ".ccol-scroller{border:0;border-radius:0;}.ccol-table{font-size:13px;}.ccol-table td{padding:5px 12px;}.ccol-table th{background:var(--cmn-surface);border-bottom:2px solid var(--seal-blue-text);padding:8px 12px;}",
      "@container (max-width:640px){.ccol-table td,.ccol-table th,.ccol-table th:not(.ccol-item){padding-left:4px;padding-right:4px;}}",
      /* Narrow panes: the confidence bar gives up track width so its number stays inside the cell (Sam, 2027-01-01). */
      ".ccol-table .cmn-cbar{max-width:100%;min-width:0;}.ccol-table .cmn-cbar-track{flex:0 1 64px;width:64px;min-width:14px;box-sizing:border-box;}.ccol-table .cmn-cbar-n{flex:none;}",
      ".ccol-side-h{background:none;font-size:18px;padding:12px 16px 8px;border:0;}",
      "@media (max-width:900px){.ccol{padding:0 14px 24px;}.ccol-head{margin:0 -14px;padding:22px 16px 86px;}.ccol .ccol-head h2{font-size:32px;}.ccol-phase{padding-bottom:10px;}.ccol-tabs{margin:12px -8px 24px;gap:6px 4px;}.ccol-lc{padding:10px 8px 12px;}}",
      "@media (prefers-reduced-motion:reduce){.ccol-open::before{transition:none;}}",
      /* Under 575px the list and its details cannot stand side by side (320, 14 and 240px), so the details go beneath, as in a small window. */
      "@container (max-width:574px){.ccol-split{flex-wrap:wrap;}.ccol-split>.ccol-sidegrip{display:none;}.ccol-split>.ccol-scroller{flex:1 1 100%;min-width:0;}",
      ".ccol-split>.ccol-side{position:static;flex:1 1 100% !important;width:100% !important;min-width:0;max-width:none;margin-top:12px;}}",
      "@media (max-width:900px){.ccol-frame{flex-direction:column-reverse;align-items:stretch;}.ccol-frame>.ccol-sidegrip{display:none;}.ccol-frame>.ccol-side{margin:0 0 12px;}.ccol-frame>.ccol-main{flex:none;min-width:0;}.ccol-split{flex-wrap:wrap;}.ccol-side{min-width:0;position:static;flex:1 1 100% !important;width:100% !important;max-width:none;}.ccol-scroller{min-width:0;flex:1 1 100%;}}",
      /* The menu button is fixed over the top left at this width (index.html .cpl-hamburger), so the title starts beside it. */
      "@media (max-width:900px){.ccol-side-h.ccol-desk-top{padding-left:48px;}}",
      "@media (prefers-reduced-motion:reduce){.ccol-side,.ccol-scroller{scroll-behavior:auto;}}"
    ].join("\n");
    var s = el("style", { id: "ccol-css", text: css });
    document.head.appendChild(s);
  }

  function setHash(tab) {
    var next = "#commons/lists/" + tab;
    if (String(location.hash || "") === next) return;
    try {
      if (history.pushState) history.pushState(null, "", next);
      else location.hash = next;
    } catch (e) { location.hash = next; }
    if (state.noted) state.noted(next);
  }
  /* The job in hand as an address names it, with the item looked up in it: for the address, for Refresh and for a new sign-in. */
  function jobTail() { return state.job ? "/job/" + state.job + (state.seek ? "/" + encodeURIComponent(state.seek) : "") : ""; }
  function address() {
    var tab = state.tab || "subjects";
    if (state.how) return "commons/lists/procedures";
    if (state.deck) return "commons/lists/slides" + (state.deck !== "cover" ? "/" + state.deck : "");
    var tail = jobTail(), A = state.desk === "assist" && state.ai;
    if (tail) return "commons/lists/" + tab + tail;
    if (QUEUES[tab] && state.queueFilter && state.queueFilter !== "all") tail = "/" + state.queueFilter.split("/").map(encodeURIComponent).join("/");
    else if (state.words) tail = "/" + encodeURIComponent(state.words);
    if (!tail && A && !A.scope && !A.view && tab === shownLists()[0]) return "commons/lists/assist";
    return "commons/lists/" + tab + tail;
  }
  function noteAddress() {
    var next = "#" + address();
    if (String(location.hash || "") === next) return;
    try {
      if (history.replaceState) history.replaceState(null, "", next);
      else location.hash = next;
    } catch (e) { location.hash = next; }
    if (state.noted) state.noted(next);
  }
  /* #commons/lists/<tab>/<words> puts the words in Find, and opens the row they name when one does. An older ASE title
     is read as the title it became. The words last while the address does; a tab press or a typed Find drops them. */
  function openWords() {
    var tab = state.tab, words = state.words, rows = bagFor(tab).rows;
    if (!words) return Promise.resolve();
    /* a row answers to its title, and a course to its shared ID, which outlives a new title */
    function named(t) { return rows.filter(function (r) { return esc(r.title) === t; })[0] || (tab === "courses" && rows.filter(function (r) { return esc(r.code) === t; })[0]); }
    function open(row) { state.words = state.query = esc(row.title); state.picked[tab] = rowKey(tab, row); }
    if (named(words)) { open(named(words)); return Promise.resolve(); }
    var A = window.CPL_COMMONS_ASE;
    if (tab !== "credentials" || !A) return Promise.resolve();
    return A.liveTitle(words, rows.filter(function (r) { return r.ase; }).map(function (r) { return r.title; })).then(function (now) {
      if (state.words !== words || now === words || !named(now)) return;
      open(named(now));
      var h = "#" + address();
      try { if (window.history && history.replaceState) history.replaceState(null, "", h); } catch (e) { /* the row still opens */ }
      if (state.noted) state.noted(h);
    });
  }

  function statusCounts(rows) {
    var c = { Curated: 0, "Not curated": 0 };
    rows.forEach(function (r) { if (!pastName(state.tab, r)) c[rowStatus(state.tab, r)] += 1; });
    return c;
  }
  function uncurated(rows) {
    var tab = state.tab;
    var pending = rows.filter(function (r) { return rowStatus(tab, r) === "Not curated"; });
    var active = pending.filter(function (r) { return !state.held[rowKey(tab, r)]; });
    var held = pending.filter(function (r) { return state.held[rowKey(tab, r)]; });
    var a = ADAPTERS[tab];
    if (a && a.saves) {   // what a press can decide comes first
      active = active.filter(a.saves).concat(active.filter(function (r) { return !a.saves(r); }));
    }
    return active.concat(held);
  }

  /* What each outcome tab's details hold (Sam, 2026-12-26: "different sidebar details that are appropriate to each view"): a course or a
     program lists its own statements, and a unique statement names where it is used. */
  var OUTCOME = { course_slos: "SLOs", program_plos: "PLOs", slos: "Used by", plos: "Used by" };
  function outcomeBlocks(tab, row) {
    if (row.kind) return [usedBlock(tab, row)];
    var n = row.narrative || {}, own = n.slos || n.plos || [], box = el("div", { class: "ccol-block", "data-outcome": tab });
    box.appendChild(el("div", { class: "ccol-dt" }, [glossaryNode(OUTCOME[tab])]));
    if (row.usedBy) row.usedBy.forEach(function (u) { box.appendChild(el("p", { class: "ccol-dd", text: u })); });
    else if (own.length) box.appendChild(el("ul", { class: "ccol-dd" }, own.map(function (it) { return el("li", { text: it.text }); })));
    else box.appendChild(el("p", { class: "ccol-dd ccol-empty", text: "None on file." }));
    if (row.setBy) box.appendChild(el("p", { class: "ccol-src", text: row.setBy }));
    if (own.length && own[0].source) box.appendChild(el("p", { class: "ccol-src", text: "Source: " + own[0].source }));
    return [box];
  }
  function narrativeBlocks(row) {
    if (OUTCOME[state.tab]) return outcomeBlocks(state.tab, row);
    var n = row.narrative || {};
    if (pastName(state.tab, row)) return [];
    if (state.tab === "exhibits" && !n.description && ![n.slos, n.plos, n.skills].some(function (x) { return x && x.length; }))
      return [el("p", { class: "ccol-dd ccol-long ccol-empty", text: "No description, outcomes or skills on file yet." })];
    var blocks = [];
    function lines(title, items, empty) {
      var box = el("div", { class: "ccol-block" });
      box.appendChild(el("div", { class: "ccol-dt" }, [glossaryNode(title)]));
      if (!items || !items.length) box.appendChild(el("p", { class: "ccol-dd ccol-empty", text: empty }));
      else items.forEach(function (it) {
        box.appendChild(el("p", { class: "ccol-dd", text: it.text }));
        if (it.source) box.appendChild(el("p", { class: "ccol-src", text: "Source: " + it.source }));
      });
      return box;
    }
    var desc = n.description ? [{ text: n.description, source: n.descriptionSource || "Synthesized description" }] : [];
    blocks.push(lines(/^Draft /.test(n.descriptionSource || "") ? "Description, a draft" : "Description", desc, "None on file."));
    if (!row.noSlos) blocks.push(lines("SLOs", n.slos, "None on file."));
    blocks.push(lines("PLOs", n.plos, "None on file."));
    blocks.push(lines("Skills", n.skills, "None on file."));
    if (n.draftNote) blocks.push(el("p", { class: "ccol-src", text: n.draftNote }));
    return blocks;
  }
  function ensureCourseNarrative(row) {
    if (state.tab !== "courses" || !row || row._asked) return;
    if (!window.CPL_UC_DETAILS) {
      loadCourseDetails(function () { if (!row._asked) ensureCourseNarrative(row); });
      return;
    }
    row._asked = true;
    if (window.CPL_UC_DETAILS && window.CPL_UC_DETAILS[row.code] && window.CPL_UC_DETAILS[row.code].d) {
      var det = window.CPL_UC_DETAILS[row.code];
      row.narrative = row.narrative || {};
      row.narrative.description = det.d;
      row.narrative.descriptionSource = det.s ? det.s + "." : "";
      if (state.picked[state.tab] === rowKey(state.tab, row)) paint();
    }
  }

  function sortPress(col) {
    if (state.sortCol !== col) { state.sortCol = col; state.sortDir = 1; }
    else if (state.sortDir === 1) state.sortDir = -1;
    else { state.sortCol = null; state.sortDir = 1; }
    paint();
  }
  /* A number column sorts highest first. */
  var NUMBER_COL = { sure: 1, held: 1, at: 1, n: 1 };
  function headerBtn(col, label) {
    var b = el("button", { type: "button", class: "ccol-word", text: label + (state.sortCol !== col ? "" : NUMBER_COL[col] ? (state.sortDir === 1 ? " (highest first)" : " (lowest first)") : state.sortDir === 1 ? " (A to Z)" : " (Z to A)") });
    b.addEventListener("click", function () { sortPress(col); });
    return b;
  }
  // Columns a reader can hide on a tab (Sam, 2026-12-19). Item always stays.
  // Proposed title starts hidden on Subjects, where every row is curated.
  var COL_MIN = 24, COL_MAX = 2000;
  var PAST_WORDS = "A record only, in case a name needs to be restored. Nothing to do here.";
  var COL_LABEL = { subject: "Subject", proposed: "Proposed title", status: "Status" };
  function colHidden(tab, col) {
    var h = state.hidden[tab];
    if (h && Object.prototype.hasOwnProperty.call(h, col)) return !!h[col];
    return tab === "subjects" && col === "proposed";
  }
  function hideableCols(tab) {
    var c = [];
    if (META[tab].readOnly) return OUTCOME[tab] && SUBJECT_COL[tab] ? ["subject"] : c;
    if (SUBJECT_COL[tab]) c.push("subject");
    c.push("proposed", "status");
    return c;
  }

  function gripWidth(col) { return { item: 360, subject: 160, status: 120, sure: 120 }[col] || (/^sum/.test(col) ? 200 : 280); }
  function grip(col, label) {
    var g = el("span", { class: "ccol-grip", "data-grip": col, role: "separator", "aria-orientation": "vertical", "aria-label": "Resize the " + (label || col) + " column", tabindex: "0", title: "Drag to resize",
      "aria-valuemin": String(COL_MIN), "aria-valuemax": String(COL_MAX), "aria-valuenow": String(Math.round(state.widths[col] != null ? state.widths[col] : gripWidth(col))) });
    function width() {
      if (state.widths[col] != null) return state.widths[col];
      var cell = g.closest ? g.closest("th") : null;
      if (cell && cell.offsetWidth) return cell.offsetWidth;
      return gripWidth(col);
    }
    function set(w) {
      // Sam, 2026-12-19: a column resizes to any width, down to a sliver.
      state.widths[col] = Math.max(COL_MIN, Math.min(w, COL_MAX));
      paint();
    }
    /* A paint replaces this handle, so the page holds the drag, and the new handle takes the focus back. */
    g.addEventListener("pointerdown", function (e) {
      var x = e.clientX, w = width();
      function move(ev) { set(w + (ev.clientX - x)); }
      function up() { ["pointerup", "pointercancel"].forEach(function (n) { document.removeEventListener(n, up); }); document.removeEventListener("pointermove", move); }
      document.addEventListener("pointermove", move);
      ["pointerup", "pointercancel"].forEach(function (n) { document.addEventListener(n, up); });
      e.preventDefault();
    });
    g.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      set(width() + (e.key === "ArrowLeft" ? -24 : 24));
      var now = state.host && state.host.querySelector('[data-grip="' + col + '"]');
      if (now) now.focus();
    });
    return g;
  }

  /* ── The page's own tools: key numbers, AI Assist and Arrange lists (Sam, 2026-12-24) ──
     "an AI Assist button at the page level that allows for ai prioritization of what needs curation or collection or
     connection attention next AND allows for the AI assist to be limited to the card I'm on"; "more key numbers for each
     card if I expand ... only key metrics that we prioritize"; "Allow me to reorder the cards and show or hide them".
     Every figure is read, never typed: kb/status/priority_items.json (the Priority List and each goal's measure, rebuilt on
     main after each merge) or the rows this page loaded. The order is the Priority List's own, the job that reaches the most
     courses of active programs first (Sam, 2026-12-31), then the key numbers no job covers: set rules, no model call (Commons
     views retirement plan, P0.4, section 3b). */
  var PRIORITY = "kb/status/priority_items.json", LAYOUT_KEY = "cplCommons.listsLayout.v1";
  var PRIO = { data: null, error: "", asked: null };
  var PILLARS = ["Collect", "Curate", "Connect"];
  /* A key number: its words (w, and o for one), what it needs (p), where its items are (href), the job that already
     covers it (by), none when no list holds what it counts, so the figure is plain (Sam, 2026-11-05), and its source: a goal line (card + metric, left = the total less what is done), a stage gate
     (gate), a job's own count (job, or the figure re finds in its metric), or this page's rows (live). */
  var KEYS = {
    subjects: [
      { job: "confirm", w: "common courses with a discipline to confirm", o: "common course with a discipline to confirm", p: "Curate", href: "#commons/lists/courses/job/confirm", by: "confirm" },
      { card: "subjects", metric: "courses_held_for_code", w: "practicum, seminar and like courses held", o: "practicum, seminar or like course held", p: "Curate", href: "#commons/lists/held_codes" }],
    courses: [
      { card: "courses", metric: "cards_ready", left: true, w: "common courses to bring to a confidence score >85%", o: "common course to bring to a confidence score >85%", p: "Curate", href: "#commons/lists/courses/job/remint", by: "remint" },
      { card: "courses", metric: "cards_in_doubt", w: "common courses waiting on a person", o: "common course waiting on a person", p: "Curate", href: "#commons/lists/courses/job/confirm", by: "confirm" },
      { card: "courses", metric: "cards_blank_description", w: "common courses with no description", o: "common course with no description", p: "Collect", href: "#commons/lists/courses/nodesc" }],
    crs: [
      { live: function () { return queued("crs", "todo"); }, w: "groups that need a decision", o: "group that needs a decision", p: "Curate", href: "#commons/lists/crs/todo" },
      { card: "cr", metric: "cr_pairs_open", w: "ACE recommendations that do not match ACE’s text", o: "ACE recommendation that does not match ACE’s text", p: "Curate", href: "" }],
    exhibits: [
      { card: "exhibit", metric: "titles_filed", left: true, w: "exhibit titles to completion", o: "exhibit title to completion", p: "Curate", href: "#commons/lists/exhibits/open" },
      { live: function () { return queued("exhibits", "titles"); }, w: "titles waiting for a common title", o: "title waiting for a common title", p: "Curate", href: "#commons/lists/exhibits/titles", by: "exhibit" },
      { card: "exhibit", metric: "credentials_no_subject", w: "credentials with no common subject", o: "credential with no common subject", p: "Curate", href: "#commons/lists/exhibits/job/nosubj", by: "nosubj" }],
    credentials: [
      { gate: "credentials", left: true, w: "credentials in MAP with no issuer skills", o: "credential in MAP with no issuer skills", p: "Collect", href: "#commons/lists/credentials/inmapnoskills", by: "skills" },
      { card: "credentials", metric: "credentials_with_credit", left: true, w: "credentials with no credit in MAP", o: "credential with no credit in MAP", p: "Connect", href: "#commons/lists/exhibits/nocredit" },
      { live: function () { return counted("offerings", "unmatched"); }, w: "learning partner programs with no credential matched", o: "learning partner program with no credential matched", p: "Connect", href: "#commons/lists/offerings/unmatched" }],
    programs: [
      { card: "programs", metric: "programs_neither", w: "programs still to collect", o: "program still to collect", p: "Collect", href: "#commons/lists/programs/job/programs", by: "programs" },
      { card: "colleges", metric: "catalogs_read_in_full", left: true, w: "colleges with programs left to collect", o: "college with programs left to collect", p: "Collect", href: "#commons/lists/programs/job/topfix", by: "topfix" }],
    course_slos: [
      { card: "courses-data", metric: "slo_courses", left: true, w: "courses with no SLOs yet", o: "course with no SLOs yet", p: "Collect", href: "#commons/lists/course_slos/job/slos", by: "slos" },
      { card: "courses-data", metric: "objective_courses", left: true, w: "courses with no objectives yet", o: "course with no objectives yet", p: "Collect", href: "#commons/lists/course_slos/job/objectives", by: "objectives" },
      { card: "colleges", metric: "outline_sources", left: true, w: "colleges with no course outline source", o: "college with no course outline source", p: "Collect", href: "#commons/lists/course_slos/job/cor", by: "cor" }],
    program_plos: [
      { job: "plos", w: "programs with no outcomes yet", o: "program with no outcomes yet", p: "Collect", href: "#commons/lists/program_plos/job/plos", by: "plos" }],
    skills: [
      { card: "credentials", metric: "industry_skills", left: true, w: "industry credentials with no issuer skills", o: "industry credential with no issuer skills", p: "Collect", href: "#commons/lists/credentials/noskills", by: "skills" }],
    ppm: [
      { live: function () { return counted("ppm", "unasked"); }, w: "mappers COBI has not asked yet", o: "mapper COBI has not asked yet", p: "Collect", href: "#commons/lists/ppm/unasked" },
      { live: function () { return counted("ppm", "refused"); }, w: "mappers that refuse COBI’s reader", o: "mapper that refuses COBI’s reader", p: "Collect", href: "#commons/lists/ppm/refused" }],
    agency_issuers: [
      { live: function () { return counted("agency_issuers", "notinmap"); }, w: "issuers with no exhibit in MAP", o: "issuer with no exhibit in MAP", p: "Connect", href: "#commons/lists/agency_issuers/notinmap" }],
    training_agencies: [
      { live: function () { return counted("training_agencies", "nocredit"); }, w: "training agencies with no credit yet", o: "training agency with no credit yet", p: "Connect", href: "#commons/lists/training_agencies/nocredit" },
      { live: function () { return counted("training_agencies", "unnamed"); }, w: "entries that name no agency", o: "entry that names no agency", p: "Curate", href: "#commons/lists/training_agencies/unnamed" }],
    connections: [
      { live: function () { return queued("connections", "todo"); }, w: "connections not live yet", o: "connection not live yet", p: "Connect", href: "#commons/lists/connections/todo" }]
  };
  /* The lists a job belongs to: by job where its card is wider or narrower than one list, else by its card. A job with
     no list here (a source behind a sign-in) shows under All lists only. */
  var JOB_LISTS = { confirm: ["courses", "subjects"], nosubj: ["exhibits", "subjects"], skills: ["credentials", "skills"], stuck: ["course_slos", "slos"],
    hunts: ["course_slos", "slos", "programs"], cor: ["course_slos", "slos"], topfix: ["programs"], objectives: ["course_slos", "slos"], slos: ["course_slos", "slos"], plos: ["program_plos", "plos", "programs"], terms: ["courses"] };
  var CARD_LISTS = { colleges: ["programs"], programs: ["programs"], "courses-data": ["course_slos", "slos"], subjects: ["subjects"], courses: ["courses"], exhibit: ["exhibits"], credentials: ["credentials"], cr: ["crs"] };
  /* The work card each list belongs to, for its stage in the order of operations. */
  var LIST_CARD = { programs: "programs", subjects: "subjects", courses: "courses", exhibits: "exhibit", crs: "cr", credentials: "credentials", skills: "credentials", course_slos: "courses-data", connections: "interconnect" };
  function jobLists(it) { return JOB_LISTS[it.id] || CARD_LISTS[it.card] || []; }

  function queued(tab, q) {
    var b = bagFor(tab);
    return b.ready && !b.error ? { n: b.rows.filter(function (r) { return inQueue(tab, r, q); }).length } : null;
  }
  /* The same count for a list that always holds rows: a read that held none counts as unread. */
  function counted(tab, q) { return bagFor(tab).rows.length ? queued(tab, q) : null; }
  /* Rows by the status the list was built with; null until the list is read, and when the read held no row. */
  function withStatus(tab, re) {
    var b = bagFor(tab);
    return b.ready && !b.error && b.rows.length ? { n: b.rows.filter(function (r) { return re.test(r.statusRaw || ""); }).length, of: b.rows.length } : null;
  }
  function goalLine(card, metric) {
    var c = ((PRIO.data || {}).card_items || []).filter(function (x) { return x.card === card; })[0];
    return c && c.lines.filter(function (l) { return l.metric === metric; })[0];
  }
  function jobOf(id) { return ((PRIO.data || {}).items || []).filter(function (x) { return x.id === id; })[0]; }
  /* A job whose round can look a code up opens when it is off the Priority List too, so a finished job still corrects one. It has no number. */
  function jobHere(id) {
    var e = jobTable() && jobTable().entry(id), K = roundOf(id), b = e && listBot(e.list);
    return jobOf(id) || (PRIO.data && e && e.name && (e.box || K && K.find) ? { id: id, name: e.name, pillar: "Curate", list: "", owner_bot: b ? { area: b.area } : null } : undefined);
  }
  /* A key number's figure: { n, done } where n is null when its source is unread, never a zero. */
  function figureOf(q) {
    var v = null, m;
    if (q.live) v = q.live();
    else if (q.job) {
      m = jobOf(q.job);
      if (m && q.re) { m = q.re.exec(m.metric || ""); v = m && { n: Number(m[1].replace(/,/g, "")) }; }
      /* a job off the list is a job done, once the list is read */
      else if (PRIO.data && !q.re) v = { n: m ? m.n : 0 };
    } else if (q.gate) v = (((PRIO.data || {}).order_of_operations || {}).gates || {})[q.gate];
    else v = goalLine(q.card, q.metric);
    if (!v || typeof v.n !== "number" || (q.left && typeof v.of !== "number")) return { n: null, done: "" };
    return q.left ? { n: Math.max(0, v.of - v.n), done: fmt(v.n) + " of " + fmt(v.of) + " done" } : { n: v.n, done: "" };
  }
  function keyNumbers(tab) {
    return (KEYS[tab] || []).map(function (q) {
      var f = figureOf(q);
      /* A job off the Priority List has no items to show, so its number opens the whole list. */
      var href = q.by && PRIO.data && !jobOf(q.by) && /\/job\//.test(q.href) ? "#commons/lists/" + tab : q.href;
      return { n: f.n, done: f.done, words: f.n === 1 ? q.o : q.w, pillar: q.p, href: href, by: q.by || "" };
    });
  }
  function asOfWords() {
    var t = PRIO.data && new Date(PRIO.data.generated_at);
    if (!t || isNaN(t)) return "";
    return "Priority List figures as of " + t.toLocaleString("en-US", { timeZone: "America/Los_Angeles", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) + " PT.";
  }
  /* Open <area> bot, beside every Copy prompt (Sam, 2026-12-25: "include a buttons to open the correct bot so I can paste prompt and
     work"). One press copies the prompt, then opens the bot it is pasted into. A list or job nobody owns shows no button. */
  var AREA = { reg: null, asked: null };
  function loadBots() {   /* one read a visit; a read that fails is asked for again the next time AI Assist opens */
    if (AREA.reg || !jobTable()) return Promise.resolve();
    return AREA.asked || (AREA.asked = getJSON(jobTable().BOTS).then(function (j) { AREA.reg = j; }).catch(function () { AREA.asked = null; }));
  }
  function listBot(list) { return jobTable() && jobTable().listBot(AREA.reg, cardOf(list), LIST_CARD[cardOf(list)]); }
  function botName(list) { var b = listBot(list); return b ? "the " + b.area + " bot" : "the area bot"; }
  function botLink(b, text, say, id) {
    if (!b || !b.href) return null;
    var a = el("a", { class: "ccol-ai-go", "data-bot": b.area, href: b.href, text: "Open " + b.area + " bot" });
    if (id) a.id = id;
    a.addEventListener("click", function (e) {
      var clip = typeof navigator !== "undefined" && navigator.clipboard;
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!clip || !clip.writeText) { say("Select the prompt and copy it. Then paste it in the " + b.area + " bot."); return; }
      e.preventDefault();
      function open() { window.location.href = b.href; }
      clip.writeText(text()).then(function () { say("Copied. Paste it in the " + b.area + " bot."); open(); }, function () { say("Copy was blocked. Select the prompt and copy it. Then paste it in the " + b.area + " bot."); open(); });
    });
    return a;
  }
  function loadPriority() {
    var bots = loadBots();
    if (!PRIO.asked) PRIO.asked = getJSON(PRIORITY).then(function (j) {
      if (!j || !Array.isArray(j.items) || !Array.isArray(j.card_items)) throw new Error("shape");
      return bots.then(function () {
        if (jobTable()) j.items = jobTable().current(j.items);
        PRIO.data = j; PRIO.error = "";
      });
    }).catch(function () { PRIO.asked = null; PRIO.error = "The Priority List could not be read. Reload to try again."; })
      .then(function () { paintKeys(); });
    return PRIO.asked;
  }

  /* The arrangement: this browser's, by list. An unknown list is dropped and a new one joins at the end. */
  function readLayout() {
    var j = null;
    try { j = JSON.parse(localStorage.getItem(LAYOUT_KEY) || "null"); } catch (e) { /* no storage, or damaged: the standard arrangement */ }
    function known(a) { return (Array.isArray(a) ? a : []).filter(function (k, i, all) { return TABS.indexOf(k) >= 0 && all.indexOf(k) === i; }); }
    var order = known(j && j.order), hidden = known(j && j.hidden);
    if (hidden.length >= TABS.length) hidden = [];
    return { order: order.concat(TABS.filter(function (k) { return order.indexOf(k) < 0; })), hidden: hidden, open: known(j && j.open) };
  }
  function layout() { return state.layout || (state.layout = readLayout()); }
  function keepLayout() {
    var L = layout();
    try {
      if (L.order.join() === TABS.join() && !L.hidden.length && !L.open.length) localStorage.removeItem(LAYOUT_KEY);
      else localStorage.setItem(LAYOUT_KEY, JSON.stringify(L));
    } catch (e) { /* it lasts this visit */ }
  }
  function shownLists() { var L = layout(); return L.order.filter(function (k) { return L.hidden.indexOf(k) < 0; }); }
  function toggle(a, k) { var i = a.indexOf(k); if (i < 0) a.push(k); else a.splice(i, 1); }
  /* paint() draws the page again, so the control just used takes the focus back. */
  function repaint(sel) {
    paint();
    var n = sel && state.host && (state.host.querySelector(sel) || (/^#ccol-round/.test(sel) ? state.host.querySelector("#ccol-round") : null));   /* a menu with one choice is not drawn */
    if (n) n.focus();
  }
  function wordBtn(text, on, attrs) {
    var b = el("button", Object.assign({ type: "button", class: "ccol-word", text: text }, attrs || {}));
    b.addEventListener("click", on);
    return b;
  }

  /* One small size for the figure and its words, nothing else on the card (Sam, 2026-12-24: "smaller font on metrics--
     keeping all the same size. I want as clea a looks as possible"). What is done, and AI Assist for one list, are in
     AI Assist and beside the open list's name. */
  function keyBody(key) {
    var L = keyNumbers(key), box = el("div", { class: "ccol-keys", id: "ccol-keys-" + key, role: "group", "aria-label": "Numbers for " + META[key].label });
    if (!L.length) box.appendChild(el("p", { class: "ccol-kn", text: "No numbers set for this list yet." }));
    L.forEach(function (q) {
      box.appendChild(el("p", { class: "ccol-kn" }, [
        !q.href ? el("span", { class: "ccol-kn-p", text: q.n == null ? "TBA" : fmt(q.n) }) : goes(el("a", { class: "ccol-kn-n", href: q.href, text: q.n == null ? "TBA" : fmt(q.n), "aria-label": (q.n == null ? "TBA" : fmt(q.n)) + " " + q.words })),
        " ", el("span", { text: q.words })]));
    });
    return box;
  }
  /* How far along a list is, from the Priority List's own measures or the list's own rows; an unread measure shows nothing. The words say what
     was counted, since that is not always the count beside the name (Sam, 2026-12-24: the debut look). */
  var PROGRESS = {
    programs: ["programs", "programs_collected", "collected"], courses: ["courses", "cards_ready", "confidence score >85%"],
    exhibits: ["exhibit", "titles_filed", "of titles filed"], crs: ["cr", "cr_rows_settled", "curated, local and statewide"],
    credentials: ["credentials", "credentials_with_credit", "of CPL list earns credit"], course_slos: ["courses-data", "slo_courses", "of courses collected"],
    skills: ["credentials", "industry_skills", "have issuer skills"], connections: ["interconnect", "integrations_live", "live"],
    /* Every card has its number (Sam, 2026-12-25: "Make sure subjects and other blank details cards have numbers"). */
    slos: ["courses-data", "slo_courses", "of courses collected"],
    subjects: [function () {
      var all = goalLine("courses", "cards_ready"), doubt = goalLine("courses", "cards_in_doubt");
      return all && doubt && typeof doubt.n === "number" ? { n: all.of - doubt.n, of: all.of } : null;
    }, null, "of courses confirmed"],
    plos: [ploCoverage, null, "of programs collected"], program_plos: [ploCoverage, null, "of programs collected"],
    ppm: [function () {
      var b = bagFor("ppm"), all = goalLine("colleges", "catalogs_collected");
      return b.ready && !b.error && b.rows.length && all ? { n: b.rows.length, of: all.of } : null;
    }, null, "of colleges have one"],
    agency_issuers: [function () { return withStatus("agency_issuers", /^In MAP/); }, null, "are in MAP"],
    training_agencies: [function () { return withStatus("training_agencies", /exhibits articulated/); }, null, "have credit"]
  };
  /* Programs with their outcomes on file. Both figures come with the Priority List (scripts/build_priority_items.js, coverage). */
  function ploCoverage() {
    var c = ((PRIO.data || {}).coverage || {}).plos;
    return c && c.needed ? { n: c.collected, of: c.needed } : null;
  }
  function progressLine(key) {
    var p = PROGRESS[key], l = p && (typeof p[0] === "function" ? p[0]() : goalLine(p[0], p[1]));
    if (!l || l.n == null || !l.of) return el("div", { class: "ccol-prog", "data-prog": key });
    var pc = Math.floor(100 * l.n / l.of);
    return el("div", { class: "ccol-prog", "data-prog": key, title: fmt(l.n) + " of " + fmt(l.of) }, [
      el("span", { text: pc + "% " + p[2] }), el("i", { "aria-hidden": "true" }, [el("b", { style: "width:" + pc + "%" })])]);
  }
  /* A small arrow in place of the word Numbers on every card (Sam, 2026-12-24: "a more elegant way with a muted glyph"). */
  function openBtn(key) {
    var b = el("button", { type: "button", class: "ccol-open", "data-keys": key, "aria-expanded": "false",
      "aria-label": "Numbers for " + META[key].label, title: "Show numbers" });
    b.addEventListener("click", function () {
      var L = layout(), row = cardRows().filter(function (r) { return r.some(function (li) { return listOf(li) === key; }); })[0] || [], names = row.map(listOf);
      L.open = b.getAttribute("aria-expanded") === "true" ? L.open.filter(function (k) { return names.indexOf(k) < 0; }) : L.open.concat(key);
      keepLayout(); settleRows(); b.focus();
    });
    return b;
  }
  function listOf(li) { return li.getAttribute("data-list"); }
  /* The cards as they are drawn, row by row. Nothing measured yet (a hidden tab) makes each card its own row. */
  function cardRows() {
    var ul = state.host && state.host.querySelector(".ccol-tabs"), rows = [], at = null;
    [].forEach.call(ul ? ul.children : [], function (li) {
      if (!rows.length || !li.offsetWidth || li.offsetTop !== at) rows.push([]);
      at = li.offsetTop;
      rows[rows.length - 1].push(li);
    });
    return rows;
  }
  function showNumbers(li, on) {
    var b = li.querySelector(".ccol-open"), body = li.querySelector(".ccol-keys");
    if (on) li.setAttribute("data-open", "true"); else li.removeAttribute("data-open");
    b.setAttribute("aria-expanded", on ? "true" : "false");
    b.title = on ? "Hide numbers" : "Show numbers";
    if (on && !body) li.appendChild(keyBody(listOf(li)));
    if (!on && body) li.removeChild(body);
  }
  /* A card that opens makes its whole row tall, so a row opens and closes together and every card in it shows its numbers. Open rows
     share one height and a row with nothing open stays short (Sam, 2026-12-24: "if one box is expanded and all others are as a result,
     their details should be readable"). Only the cards a person opened are saved: which cards sit beside them depends on the width. */
  var stood = { open: [], rows: "" };   /* the cards showing their numbers, and the rows' heights, after the last drawing */
  function settleRows() {
    var open = layout().open, rows = cardRows(), ul = rows.length && rows[0][0].parentNode;
    if (!ul) return;
    var on = rows.map(function (row) { return row.some(function (li) { return open.indexOf(listOf(li)) >= 0; }); });
    rows.forEach(function (row, i) { row.forEach(function (li) { showNumbers(li, on[i]); }); });
    ul.style.gridTemplateRows = rows[0][0].offsetWidth ? on.map(function (x) { return x ? "1fr" : "auto"; }).join(" ") : "";
    stood = { open: [].concat.apply([], rows.filter(function (row, i) { return on[i]; })).map(listOf), rows: ul.style.gridTemplateRows };
    var all = state.host.querySelector("#ccol-keys-all");
    if (all) all.textContent = on.every(Boolean) ? "Hide numbers" : "Show numbers";
  }
  /* The width decides which cards share a row, so a new width settles them again (the window, or a panel beside the page). */
  var rowWatch = null;
  function watchRows() {
    var ul = state.host && state.host.querySelector(".ccol-tabs"), was = ul && ul.offsetWidth;
    if (rowWatch) rowWatch.disconnect();
    if (!ul || typeof window.ResizeObserver !== "function") return;
    rowWatch = new window.ResizeObserver(function () {
      if (ul.offsetWidth === was) return;
      was = ul.offsetWidth;
      window.requestAnimationFrame(settleRows);
    });
    rowWatch.observe(ul);
  }
  /* What each card is for, shown when a mouse rests on it or the keyboard reaches it (Sam, 2026-12-26: "a hover over with our mission/goal
     statement for each card"). One panel under the card, outside the cards' own box, which clips; Escape puts it away, and it stays while
     the mouse is on it. The words are in each title's description too, and above the list where there is no mouse. */
  var whyWait = 0;
  function whyPanel() { return state.host && state.host.querySelector ? state.host.querySelector("#ccol-why") : null; }
  function hideWhy() { clearTimeout(whyWait); var n = whyPanel(), was = !!n && !n.hidden; if (n) n.hidden = true; return was; }
  function showWhy(li, wait) {
    clearTimeout(whyWait);
    whyWait = setTimeout(function () {
      var n = whyPanel(), key = li.isConnected && listOf(li);
      if (!n || !key || !META[key].mission) return;
      n.textContent = META[key].mission;
      var a = li.getBoundingClientRect(), p = n.parentNode.getBoundingClientRect();
      n.style.left = (a.left - p.left) + "px"; n.style.top = (a.bottom - p.top) + "px"; n.style.width = a.width + "px";
      n.hidden = false;
    }, wait);
  }
  function whyNode() {
    var n = el("div", { class: "ccol-why", id: "ccol-why", "aria-hidden": "true", hidden: "" });
    n.addEventListener("pointerenter", function () { clearTimeout(whyWait); });
    n.addEventListener("pointerleave", hideWhy);
    return n;
  }
  function watchWhy(ul) {
    function card(e) { return e.target.closest ? e.target.closest(".ccol-lc") : null; }
    ul.addEventListener("pointerover", function (e) { var li = card(e); if (li && e.pointerType === "mouse" && !li.contains(e.relatedTarget)) { hideWhy(); showWhy(li, 450); } });
    ul.addEventListener("pointerout", function (e) { var li = card(e); if (li && !li.contains(e.relatedTarget)) { clearTimeout(whyWait); whyWait = setTimeout(hideWhy, 160); } });
    ul.addEventListener("focusin", function (e) { if (e.target.matches(".ccol-tab:focus-visible")) showWhy(card(e), 0); });
    ul.addEventListener("focusout", hideWhy);
    ul.addEventListener("click", hideWhy);
    ul.addEventListener("keydown", function (e) { if (e.key === "Escape" && hideWhy()) { e.preventDefault(); e.stopPropagation(); } });
  }
  /* The vision for the whole endeavor (Sam, 2026-12-26: "I want to build a sense of hope", "I want the limelight on others", "lead the card
     with the vision 2030 and follow with the work underway"). It opens on 2030 in his words, then grants why people doubted and names whose
     work it rests on, and ends with what is on file today, counted from the cards. The one figure typed here is Beacon Economics' own
     ("nearly 6.5 million", Expected Economic Benefits of Credit for Prior Learning in California, June 2024), linked to the study. */
  var SUBTITLE = "Curated statewide instructional data supporting CPL and credit mobility everywhere.";   /* Sam's words, 2026-12-26 */
  var VISION = {
    aheadTitle: "Looking ahead to 2030",
    lead: "Clear and connected pathways at every college, embedded with links to all opportunities inside and outside the system.",
    access: "Complete visibility and one-stop access to the opportunities and services each person needs, from exploration to application to credit optimization and transfer, all leading to career attainment.",
    people: ["Beacon Economics", " estimates that nearly 6.5 million working Californians could benefit from credit for prior learning (CPL). Its jumpstart, savings and respect open a college-to-career pathway, even for those who always said \u201ccollege isn\u2019t for me.\u201d"],
    study: "https://map.rccd.edu/wp-content/uploads/2024/07/Expected-Economic-Benefits-of-CPL-in-California.pdf",
    employers: "Colleges, employers and agencies are more connected than ever: hiring is informed by skills, and colleges better meet employers\u2019 needs as AI and mechanization rapidly change the workplace.",
    nowTitle: "The work underway",
    aim: "Connecting what California teaches so that everything a person learns can count, wherever they learned it.",
    before: "For years this looked out of reach: too many courses, too many separate systems, too much never collected. All that time, people across the state were building it:",
    work: [["Local faculty", "writing every course, and curriculum committees reviewing and approving each one"],
      ["COCI", "keeping the statewide record of courses and programs"],
      ["The Program Pathways Mapper", "charting programs term by term"],
      ["The California Virtual Campus", "opening classes at one college to students at another"],
      ["College CPL teams", "turning experience into credit"],
      ["Adult schools, high schools, noncredit, not-for-credit and regional occupational programs", "preparing people every day"],
      ["State and local agencies in labor, workforce, finance and government operations", "opening the way to work"]],
    after: "Bringing their work together here, for everyone to see and use"
  };
  /* A figures file the last publish built. Where it is not there, null: the page then leaves its figures out. */
  function published(file) { return Promise.resolve().then(function () { return fetch("kb/status/" + file + ".json"); }).then(function (r) { return r && r.ok ? r.json() : null; }).catch(function () { return null; }); }
  /* The statement's last line carries the counts of the last publish, the same for everyone (Sam, 2026-12-26). No file, no counts. */
  function visionNow(got) {
    function n(id, key) { var p = ((got || {}).pairs || []).filter(function (x) { return x.id === id; })[0]; return p && typeof p[key] === "number" ? fmt(p[key]) : ""; }
    var L = [n("programs", "n"), n("courses", "n"), n("slos", "raw")];
    return L.every(Boolean) ? ": " + L[0] + " programs, " + L[1] + " common courses and " + L[2] + " learning outcomes written by local faculty, with more checked every day." : ".";
  }
  function openVision() {
    var old = document.getElementById("ccol-vision"), last;
    if (old) old.parentNode.removeChild(old);
    var d = el("dialog", { class: "ccol-vision", id: "ccol-vision", "aria-labelledby": "ccol-vision-h" });
    function done() { if (d.parentNode) d.parentNode.removeChild(d); var b = document.getElementById("ccol-vision-open"); if (b) b.focus(); }
    function shut() { if (typeof d.close === "function" && d.open) d.close(); else done(); }
    function part(id, title, kids) { return el("section", { "aria-labelledby": id }, [el("h4", { id: id, text: title })].concat(kids)); }
    function p(text, cls) { return el("p", cls ? { class: cls, text: text } : { text: text }); }
    d.appendChild(el("div", {}, [el("div", { class: "ccol-vision-top" }, [el("h3", { id: "ccol-vision-h", text: "Vision Statement" }), wordBtn("Close", shut)]),
      el("div", { class: "ccol-vision-body", role: "region", tabindex: "0", "aria-labelledby": "ccol-vision-h" }, [
        part("ccol-vision-ahead", VISION.aheadTitle, [p(VISION.lead, "ccol-vision-lead"), p(VISION.access),
          el("p", {}, [el("a", { href: VISION.study, target: "_blank", rel: "noopener", text: VISION.people[0] }), document.createTextNode(VISION.people[1])]),
          p(VISION.employers)]),
        part("ccol-vision-now", VISION.nowTitle, [p(VISION.aim), p(VISION.before),
          el("ul", {}, VISION.work.map(function (w) { return el("li", {}, [el("strong", { text: w[0] }), document.createTextNode(" " + w[1])]); })),
          last = p(VISION.after + visionNow())])])]));
    published("deck_numbers").then(function (got) { last.textContent = VISION.after + visionNow(got); });
    d.addEventListener("close", done);
    d.addEventListener("click", function (e) { if (e.target === d) shut(); });
    (state.host.closest("#tab-commons") || document.body).appendChild(d);
    if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
  }
  /* Procedures, one drawing; the database schema beside it is a slide since 2026-12-27 (Sam, 2026-12-26: "a visual schematic ... showing the tech stack and procedures"; "add a button to it on the CC header").
     commons_how.js draws it and is read on the press. #commons/lists/procedures is its own address, so the link can be sent to a reader. */
  function onPress(file, name, done) {
    if (window[name]) { done(); return; }
    if (window.CPL_TABS && CPL_TABS.loadScript) { CPL_TABS.loadScript(file, name, done); return; }
    var sc = document.createElement("script"); sc.src = file; sc.onload = done; sc.onerror = done; document.head.appendChild(sc);
  }
  function openHow() {
    function show() {
      if (!state.how) return;
      if (!window.CPL_COMMONS_HOW) { state.how = false; noteAddress(); return; }
      CPL_COMMONS_HOW.open({ host: state.host.closest("#tab-commons"), light: lightOver(LIGHT.how, 1), deck: function (slide) { openDeck(slide); }, closed: function (left) {
        state.how = false; if (left) return;   /* the reader went somewhere else: that address stands */
        noteAddress();
        var b = document.getElementById("ccol-how-open"); if (b) b.focus();
      } });
    }
    state.how = true; noteAddress();
    onPress("commons_how.js", "CPL_COMMONS_HOW", show);
  }
  /* The same story as slides (Sam, 2026-12-26: "add a slide deck button to a deck based on all this. start with vision and basics and move progressively to
     technical"). commons_deck.js draws them from the words above, from the drawings' own and from the figures counted at publish; each slide has its address,
     #commons/lists/slides/<word>. */
  /* The address of an outcome's source where any reader may open it, else "" and the source is named without a link
     (outline_links.js). A page that has not read that list links no report. */
  function sourcePage(url) { var L = window.CPL_OUTLINE_LINKS; return L ? L.page(url) : /[?&]reportId=/i.test(url || "") ? "" : url || ""; }
  var deckTurn = 0;   /* the newest opening of the deck: an older one whose files come late is never shown over it */
  function openDeck(slide) {
    var turn = ++deckTurn;
    /* The learning outcomes of the example slide's courses, from the college's own syllabi. */
    function outcomes(college, codes) {
      return restGet("course_outcomes?select=course_code,kind,outcomes,fingerprint,source_url,read_run,loaded_at&college=eq." + encodeURIComponent(college) + "&course_code=in.(" + encodeURIComponent(codes.map(function (c) { return '"' + c + '"'; }).join(",")) + ")&order=loaded_at.desc,id.desc")   /* the newest read of each course (outcome_read_order.js); of its lists, the last one filed */
        .then(function (r) { var by = {}, rows = (r.rows || r.body || r || []).filter(function (x) { return (x.outcomes || []).length; });
          [].concat.apply([], codes.map(function (c) { return window.CPL_OUTCOME_ORDER.current(rows.filter(function (x) { return x.course_code === c; })); })).reverse().forEach(function (x) { var L = x.outcomes.map(function (y) { return typeof y === "string" ? y : y.text || ""; }).filter(Boolean); if (!L.length) return;
          var c = by[x.course_code] = by[x.course_code] || { said: [], aims: [], at: "" }; if (x.kind === "objective") c.aims = L; else { c.said = L; c.at = (/^https:.+/.exec(sourcePage(x.source_url)) || [""])[0]; } }); return by; });
    }
    function show(got) {
      var numbers = got[0];
      if (turn !== deckTurn || !state.deck) return;
      if (!window.CPL_COMMONS_DECK || !window.CPL_COMMONS_HOW) { state.deck = ""; noteAddress(); return; }
      CPL_COMMONS_DECK.open({ host: state.host.closest("#tab-commons"), light: lightOver(LIGHT.how, 1), at: state.deck, how: CPL_COMMONS_HOW, vision: VISION, numbers: numbers, example: got[1], deck: got[2], bridge: got[3], outcomes: outcomes, subtitle: SUBTITLE,
        cards: function () { return shownLists().filter(function (k) { return META[k].mission; }).map(function (k) { var n = session() ? tabCount(k) : ""; return { key: k, name: META[k].label, line: META[k].mission + ".", count: /^[1-9]/.test(n) ? n : "" }; }); },
        draw: function () { openHow(); }, moved: function (key) { state.deck = key; noteAddress(); }, closed: function (left) {
          state.deck = ""; if (left) return;
          noteAddress();
          var b = document.getElementById("ccol-deck-open"); if (b) b.focus();
        } });
    }
    state.deck = slide || "cover"; noteAddress();
    onPress("commons_how.js", "CPL_COMMONS_HOW", function () { onPress("commons_deck.js", "CPL_COMMONS_DECK", function () {
      Promise.all(["how_numbers", "deck_example", "deck_numbers", "deck_bridge"].map(published)).then(show);   /* no file, no slide */
    }); });
  }

  /* A chip is a link that looks like a tag: a press opens the list at that filter and never chooses the row under it. A path the table has no
     filter for still shows, by the file's own word, as plain text. */
  var pathN = {};   /* each filter's count is taken once a drawing: 3,000 rows would ask for it 5,000 times */
  function pathChips(r, counts) {
    return el("span", { class: "ccol-chips" }, pathsOf(r).map(function (p) {
      if (!PATHS[p[0]]) return el("span", { class: "ccol-chip", text: pathWord(p[0]) + (counts ? " " + fmt(p[1]) : "") });
      var id = "path/" + p[0], q = pathN[id] || (pathN[id] = counted("exhibits", id)), n = q && q.n;
      var a = el("a", { class: "ccol-chip", href: "#commons/lists/exhibits/" + id, "aria-label": "Filter: " + PATHS[p[0]] + (n == null ? "" : ", " + fmt(n) + (n === 1 ? " title" : " titles")) + (counts ? "; " + fmt(p[1]) + " here" : ""),
        text: PATHS[p[0]] + (counts ? " " + fmt(p[1]) : "") });
      a.addEventListener("click", function (e) { e.stopPropagation(); });
      return a;
    }));
  }
  function listCards(tab) {
    /* A card is drawn as it stood, and settleRows opens and closes rows once the page has a width. Drawn closed for an instant at each late
       read, the cards made the browser move the page down by their height, and a list's heading left the screen (#5859). */
    var ul = el("ul", { class: "ccol-tabs", "aria-label": "Lists" });
    shownLists().forEach(function (key) {
      var on = key === cardOf(tab);
      var b = el("button", { type: "button", class: "ccol-tab", id: "ccol-tab-" + key, "aria-current": on ? "true" : null, "aria-controls": "ccol-panel", "aria-describedby": META[key].mission ? "ccol-for-" + key : null });
      if (session()) { b.appendChild(el("span", { class: "ccol-pill", text: tabCount(key) })); b.appendChild(document.createTextNode(" ")); }   /* the count is of the list a sign-in opens */
      b.appendChild(el("span", { class: "ccol-name", text: META[key].label }));
      b.addEventListener("click", function () { openList(key); });
      var li = el("li", { class: "ccol-lc", "data-list": key, tabindex: "-1" }, [b, progressLine(key), openBtn(key), META[key].mission ? el("span", { id: "ccol-for-" + key, hidden: "", text: META[key].mission }) : null].filter(Boolean));
      /* The whole card selects its list; its title, arrow and numbers keep their own press. tabindex -1 lets a mouse press
         land on the card, so the title's keyboard ring stays off after it; the Tab key still goes to the title. */
      li.addEventListener("click", function (e) { if (!e.target.closest("a,button")) openList(key); });
      if (stood.open.indexOf(key) >= 0) showNumbers(li, true);
      ul.appendChild(li);
    });
    ul.style.gridTemplateRows = stood.rows;
    watchWhy(ul);
    return ul;
  }
  /* The figures alone, when a read lands: no focus moves and no typing is lost. */
  function paintKeys() {
    var host = state.host;
    if (!host || !host.querySelectorAll) return;
    function swap(old, now) { if (old && old.textContent !== now.textContent && !old.contains(document.activeElement)) old.parentNode.replaceChild(now, old); }
    shownLists().forEach(function (k) { swap(host.querySelector('[data-prog="' + k + '"]'), progressLine(k)); });
    shownLists().forEach(function (k) { var old = host.querySelector("#ccol-keys-" + k); if (old) swap(old, keyBody(k)); });
    if (state.desk === "assist") swap(host.querySelector("#ccol-ai"), assistDesk());
    swap(host.querySelector("#ccol-phase"), phaseBar());
    swap(host.querySelector("#ccol-goal"), goalNode(state.tab));
    if (state.job) swap(host.querySelector("#ccol-job-line"), jobLine(shownRows()));
  }
  /* ── Phase 1, one slim bar under the masthead (Sam, 2026-12-24: "a magic progress bar at the top that showed where we've
     been, are going, and eta") ──
     Every figure is commons_front.js phaseOne's, which scripts/build_priority_items.js writes into
     kb/status/priority_items.json as `phase1`, so this bar and the Priority List cannot disagree. A bar has three parts: done before, done in
     the last 14 days (the days its date is worked out from) and left. A figure the file does not hold reads TBA. */
  function phaseDay(iso, short) {
    var t = new Date(String(iso || "").slice(0, 10) + "T12:00:00Z");
    return !iso || isNaN(t) ? "TBA" : t.toLocaleDateString("en-US", { timeZone: "UTC", year: "numeric", month: short ? "short" : "long", day: "numeric" });
  }
  function phaseOf(l) {
    var known = !!l && typeof l.n === "number" && l.of > 0, late = known && l.done14 > 0 ? Math.min(l.n, l.done14) : 0;
    var share = known ? (Math.round(l.n / l.of * 1000) / 10).toFixed(1) + "%" : "TBA";
    return { known: known, share: share, before: known ? (l.n - late) / l.of * 100 : 0, late: known ? late / l.of * 100 : 0,
      words: known ? fmt(l.n) + " of " + fmt(l.of) + " " + l.unit + " (" + share + ")" : "TBA" };
  }
  function phasePart(name, l) {
    var f = phaseOf(l), eta = l && l.eta ? phaseDay(l.eta) : "TBA";
    return el("div", { class: "ccol-phase-part" }, [
      el("span", { class: "ccol-phase-w ccol-phase-long", text: name + ": " + (f.known ? f.words + ", " : "") + "ETA " + eta }),
      /* A phone shows the share and the date; the count is in the bar's own name and in Details. */
      el("span", { class: "ccol-phase-w ccol-phase-short", text: name + ": " + (f.known ? f.share + ", " : "") + "ETA " + eta }),
      el("span", { class: "ccol-phase-bar", role: "img", "aria-label": name + " progress: " + f.words + (f.known ? ", " + (l.done14 == null ? "" : fmt(l.done14) + " done in the last 14 days, ") + fmt(l.left) + " left" : "") + "." }, [
        el("i", { class: "ccol-phase-before", style: "width:" + f.before.toFixed(2) + "%" }), el("i", { class: "ccol-phase-late", style: "width:" + f.late.toFixed(2) + "%" })])]);
  }
  function phaseBar() {
    var P = (PRIO.data || {}).phase1 || null, open = !!P && !!state.phaseOpen;
    function line(k) { return ((P && P.lines) || []).filter(function (l) { return l.key === k; })[0]; }
    return el("section", { class: "ccol-phase", id: "ccol-phase", "aria-label": "Phase 1 progress" }, [
      el("div", { class: "ccol-phase-row" }, [el("strong", { text: "Phase 1" }), phasePart("Collect", line("programs")), phasePart("Curate", line("curate")),
        P ? wordBtn(open ? "Close details" : "Details", function () {
          state.phaseOpen = !open;
          var old = state.host.querySelector("#ccol-phase"), now = phaseBar();
          old.parentNode.replaceChild(now, old);
          now.querySelector("#ccol-phase-more").focus();
        }, { id: "ccol-phase-more", "aria-expanded": open ? "true" : "false", "aria-controls": "ccol-phase-details" }) : null]),
      open ? phaseDetails(P) : null]);
  }
  /* One line's last 30 days: a solid line, the pace its date needs dashed, one axis. A day whose count changed because the
     counting rule changed is no day's work, so the line leaves it out and the words over the chart name it. The pointer or the
     arrow keys read one day; the table holds them all. */
  function phaseChart(title, noun, D, need) {
    var NS = "http://www.w3.org/2000/svg", W = 600, H = 96, n = D.length, at = n - 1;
    var plain = D.filter(function (d) { return typeof d.n === "number" && !d.change; }).map(function (d) { return d.n; });
    var top = Math.max.apply(null, plain.concat([typeof need === "number" ? need : 0, 1]));
    function x(i) { return (i + 0.5) * W / n; }
    function y(v) { return H - Math.min(v, top) / top * (H - 6); }
    function mark(tag, cls, a) { var m = document.createElementNS(NS, tag); m.setAttribute("class", cls); Object.keys(a).forEach(function (k) { m.setAttribute(k, a[k]); }); return m; }
    var svg = mark("svg", "ccol-phase-plot", { viewBox: "0 0 " + W + " " + H, preserveAspectRatio: "none", "aria-hidden": "true" }), path = "", pen = false;
    svg.appendChild(mark("line", "ccol-phase-base", { x1: 0, x2: W, y1: H, y2: H }));
    if (typeof need === "number") svg.appendChild(mark("line", "ccol-phase-need", { x1: 0, x2: W, y1: y(need), y2: y(need) }));
    D.forEach(function (d, i) { if (typeof d.n !== "number" || d.change) { pen = false; return; } path += (pen ? "L" : "M") + x(i).toFixed(1) + " " + y(d.n).toFixed(1) + (pen ? "" : "h0"); pen = true; });
    svg.appendChild(mark("path", "ccol-phase-line", { d: path }));
    var hair = mark("line", "ccol-phase-hair", { y1: 0, y2: H });
    svg.appendChild(hair);
    var say = el("p", { class: "ccol-phase-say", "aria-live": "polite" });
    function read(i) {
      at = Math.max(0, Math.min(n - 1, i));
      hair.setAttribute("x1", x(at)); hair.setAttribute("x2", x(at));
      var d = D[at];
      say.textContent = phaseDay(d.day) + ": " + (typeof d.n === "number" ? fmt(d.n) + " " + noun : "no count") + (d.change ? ", with a change that day in what is counted" : "") + ".";
    }
    var plot = el("div", { class: "ccol-phase-chart", tabindex: "0", role: "group", "aria-label": title + ", " + phaseDay(D[0].day) + " to " + phaseDay(D[n - 1].day) + ". The left and right arrow keys read one day at a time." }, [svg]);
    plot.addEventListener("pointermove", function (e) { var r = plot.getBoundingClientRect(); if (r.width) read(Math.floor((e.clientX - r.left) / r.width * n)); });
    plot.addEventListener("keydown", function (e) {
      var to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: n - 1 }[e.key];
      if (to != null) { e.preventDefault(); read(to); }
    });
    read(at);
    var off = D.filter(function (d) { return d.change; }).map(function (d) { return phaseDay(d.day, true); });
    return el("figure", { class: "ccol-phase-fig" }, [el("figcaption", { text: title }),
      el("p", { class: "ccol-phase-scale", text: "Peak " + fmt(top) + " a day." + (typeof need === "number" ? " Dashed: " + fmt(need) + " a day needed." : "") + (off.length ? " Left out: " + off.join(" and ") + ", when the count changed." : "") }), plot,
      el("p", { class: "ccol-phase-days" }, [el("span", { text: phaseDay(D[0].day, true) }), el("span", { text: phaseDay(D[n - 1].day, true) })]), say]);
  }
  function phaseCharts(P) {
    var C = (P.daily || {}).collect || [], U = (P.daily || {}).curate || [], by = {}, days = [];
    function need(k) { return ((P.lines || []).filter(function (l) { return l.key === k; })[0] || {}).need; }
    [["c", C], ["u", U]].forEach(function (g) { g[1].forEach(function (d) { if (!by[d.day]) { by[d.day] = {}; days.push(d.day); } by[d.day][g[0]] = d; }); });
    function cell(d) { return el("td", { text: !d || typeof d.n !== "number" ? "No count" : fmt(d.n) + (d.change ? ", with a counting change" : "") }); }
    if (!days.length) return null;
    return el("div", {}, [el("div", { class: "ccol-phase-figs" }, [C.length ? phaseChart("Programs collected each day", "programs collected", C, need("programs")) : null,
      U.length ? phaseChart("Items curated each day", "items curated", U, need("curate")) : null]),
      el("details", { class: "ccol-phase-fold" }, [el("summary", { text: "Daily figures" }), el("div", { class: "ccol-phase-scroll", role: "region", "aria-label": "Daily figures", tabindex: "0" }, [el("table", { class: "ccol-phase-table ccol-phase-daily" }, [
        el("thead", {}, [el("tr", {}, ["Day", "Programs collected", "Items curated"].map(function (h) { return el("th", { scope: "col", text: h }); }))]),
        el("tbody", {}, days.sort().reverse().map(function (k) { return el("tr", {}, [el("th", { scope: "row", text: phaseDay(k, true) }), cell(by[k].c), cell(by[k].u)]); }))])])])]);
  }
  function phaseDetails(P) {
    function num(v, after) { return typeof v === "number" ? fmt(v) + (after || "") : "TBA"; }
    function stamp(iso) {
      var t = new Date(iso);
      return !iso || isNaN(t) ? "TBA" : t.toLocaleString("en-US", { timeZone: "America/Los_Angeles", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) + " PT";
    }
    var heads = ["Line", "Done", "Left", "Last 14 days", "Last 7 days", "Needed", "ETA"];
    return el("div", { class: "ccol-phase-details", id: "ccol-phase-details" }, [
      el("div", { class: "ccol-phase-scroll", role: "region", "aria-label": "Phase 1, line by line", tabindex: "0" }, [el("table", { class: "ccol-phase-table" }, [
        el("thead", {}, [el("tr", {}, heads.map(function (h) { return el("th", { scope: "col", text: h }); }))]),
        el("tbody", {}, (P.lines || []).map(function (l) {
          return el("tr", { "data-line": l.key }, [el("th", { scope: "row", text: l.words })].concat([phaseOf(l).words, num(l.left), num(l.done14, " done"), num(l.p7, " a day"), num(l.need, " a day"), phaseDay(l.eta, true)]
            .map(function (t) { return el("td", { text: t }); })));
        }))])]),
      phaseCharts(P),
      el("p", { text: "Collect. " + ((P.notes || {}).collect || "TBA") }), el("p", { text: "Curate. " + ((P.notes || {}).curate || "TBA") + " Lists: exhibit titles, common courses, credit recommendations and common subjects." }),
      el("p", { class: "ccol-phase-asof", text: "Dates estimated from the last 14 days. Collect counted " + (P.census_at ? stamp(P.census_at) : phaseDay(P.collect_day)) + "; Curate, " + phaseDay(P.curate_day) + "." }),
      /* Phase 1 is the first of three; the plan and the bar's own card hold the other two. */
      el("p", {}, ["All three phases: ", el("a", { class: "ccol-word", href: "library/college-collections-plan/", text: "College Collections Plan" }), " · ",
        el("a", { class: "ccol-word", href: "#commons/bar/more/eta", text: "Collection ETA" })])]);
  }
  /* ── Refresh (commons_refresh.js; COBIx's seven-PR note, item 2, moved here from the front page this view replaced) ──
     A press reads the Priority List and the open list again, then, for a signed-in reviewer, asks for a rebuild of the committed files and
     says how it goes. One button and one line for the visit, set back in place at each drawing, so what the line says stays. */
  var REFRESH = { btn: null, line: null };
  function refreshParts() {
    var R = window.CPL_COMMONS_REFRESH;
    if (REFRESH.btn || !R || typeof R.mount !== "function") return REFRESH;
    REFRESH.btn = el("button", { type: "button", class: "ccol-word", id: "ccol-refresh", "aria-describedby": "ccol-stamp", text: "Refresh" });
    REFRESH.line = el("p", { class: "ccol-stamp", id: "ccol-stamp", role: "status", "aria-live": "polite", tabindex: "-1" }, [el("span", { "data-refresh-msg": "" })]);
    R.mount(REFRESH.btn, REFRESH.line, { overlays: readAgain, onRebuilt: rebuilt }).then(null, function () { return null; });
    return REFRESH;
  }
  /* Every other list reads again at its next opening. */
  function forget(all) { Object.keys(state.bags).forEach(function (k) { var b = state.bags[k]; if (k !== state.tab) b.ready = false; else if (all) b.old = true; }); PRIO.asked = null; CODE_COURSES = {}; }
  /* The open list reads again where it stands: its filter, its words, the job in hand and an open AI Assist stay. */
  function readAgain() {
    var had = document.activeElement === REFRESH.btn, words = state.words;
    forget(false);
    if (session() && !state.job) bagFor(state.tab).ready = false;
    var list = bootList(state.host, state.tab + jobTail(), { noted: state.noted, again: true });
    return Promise.all([PRIO.asked, list]).then(function () {
      state.words = words;
      if (had && !(document.activeElement && document.activeElement.closest(".ccol"))) REFRESH.line.focus();   /* the button waits, disabled, while a rebuild runs */
    });
  }
  /* The rebuild is published, about 20 minutes after the press, so someone may be typing: the figures move and nothing else is redrawn. The open
     list reads its files again when it is next opened, and so do the Collect bar's. */
  function rebuilt() {
    READ.tag = "r=" + Date.now();
    forget(true);
    if (window.CPL_COMMONS && CPL_COMMONS.again) CPL_COMMONS.again();
    return loadPriority();
  }
  function deskHead(tab) {
    var L = layout(), R = refreshParts();
    var ai = el("button", { type: "button", class: "ccol-assist", id: "ccol-ai-open", "aria-expanded": state.desk === "assist" ? "true" : "false", text: "AI Assist" });
    ai.addEventListener("click", function () { openAssist(cardOf(state.tab)); });   /* it starts on the open card; "Look at" widens it */
    return el("div", { class: "ccol-head" }, [el("div", {}, [el("h2", { id: "ccol-h", text: "College Collections" }),
      el("p", { class: "ccol-intro" }, [SUBTITLE + " ", wordBtn("Vision Statement", openVision, { id: "ccol-vision-open", "aria-haspopup": "dialog" })]), R.line]), el("span", { class: "ccol-head-acts" }, [
      wordBtn("Procedures", function () { openHow(); }, { id: "ccol-how-open", "aria-haspopup": "dialog" }),
      wordBtn("Slide deck", function () { openDeck(); }, { id: "ccol-deck-open", "aria-haspopup": "dialog" }),
      wordBtn("Show numbers", function () {
        L.open = [].every.call(state.host.querySelectorAll(".ccol-lc"), function (li) { return li.hasAttribute("data-open"); }) ? [] : TABS.slice();
        keepLayout(); settleRows();
      }, { id: "ccol-keys-all" }),
      wordBtn("Arrange lists", function () { state.desk = "arrange"; state.deskSaid = ""; repaint("#ccol-desk-h"); }, { id: "ccol-arrange", "aria-expanded": state.desk === "arrange" ? "true" : "false" }), R.btn, ai]),
      L.hidden.length ? el("p", { class: "ccol-hid" }, [fmt(L.hidden.length) + (L.hidden.length === 1 ? " list hidden: " : " lists hidden: ") + L.hidden.map(function (k) { return META[k].label; }).join(", ") + ". ",
        wordBtn("Show all lists", function () { L.hidden = []; keepLayout(); repaint("#ccol-arrange"); })]) : null]);
  }

  /* AI Assist: the Priority List's open jobs in its order, then each key number above zero that no open job covers. A job's stage,
     and that it is the stage's gate until it is met, is a label on its row and never its place (Sam, 2026-12-31). */
  function stageOf(it) {
    var o = it.order || {};
    return o.stage == null || !o.stage_name ? "" : "Stage " + o.stage + (o.gate_job && !o.gate_met ? " gate" : "") + ": " + o.stage_name;
  }
  /* The job that needs a person and reaches the most courses, when it is off this card (Sam, 2026-12-24, by COBIx: a small
     optional line, never a picker). */
  function jobBefore(scope) {
    var J = jobTable(), first = J && LIST_CARD[scope] && ((PRIO.data || {}).items || []).filter(function (x) { return J.waitsOn(x) === "person"; })[0], on = first ? jobLists(first) : [];
    return on.length && first.size && on.indexOf(scope) < 0 && state.stay[scope] !== first.id ? { id: first.id, name: first.name, to: on[0], why: J.sizeSaid(first) + "." } : null;
  }
  function assistItems(scope, pillar, who) {
    var out = [], unread = 0, seen = {}, held = {}, J = jobTable();
    ((PRIO.data || {}).items || []).forEach(function (it) {
      /* A job two parties share counts and lists under each, and under one of them it says that party's courses (Sam, 2026-12-31). */
      var on = jobLists(it), by = J ? J.holders(it) : [], waits = who || by[0] || "";
      if ((scope && on.indexOf(scope) < 0) || (pillar && it.pillar !== pillar)) return;
      by.forEach(function (w) { held[w] = (held[w] || 0) + 1; });
      if (who && by.indexOf(who) < 0) return;
      out.push({ kind: "job", id: it.id, n: it.list_n, name: it.name, metric: it.metric, lines: it.metric_lines, pillar: it.pillar, lists: on, acts: it.sam_acted || [], parked: it.parked || [], waits: waits,
        who: J && J.WAITS[waits] || "", size: J ? (who ? J.sizeFor(it, who) : J.sizeSaid(it)) : "", from: J ? J.sizeFrom(it) : "", shares: J ? J.shares(it) : [], why: "", stage: stageOf(it), href: J ? J.address(it.id) : "", bot: J ? J.bot(it).area : "" });
    });
    if (who) return { items: out, unread: 0, held: held };   /* a key number waits on nobody yet */
    layout().order.forEach(function (k) {
      if (scope && k !== scope) return;
      keyNumbers(k).forEach(function (q) {
        if (pillar && q.pillar !== pillar) return;
        if (q.n == null) { unread++; return; }
        if (!q.n || (q.by && jobOf(q.by)) || seen[q.words]) return;
        seen[q.words] = true;
        out.push({ kind: "number", id: k + ":" + q.words, name: fmt(q.n) + " " + q.words, metric: q.done, pillar: q.pillar, lists: [k], who: "", why: "No job covers this yet.", href: q.href });
      });
    });
    return { items: out, unread: unread, held: held };
  }
  function listWords(ks) { return ks.map(function (k) { return META[k].label; }).join(", "); }
  function absolute(h) { return !h ? "" : h.charAt(0) === "#" ? "https://cpl-initiative.github.io/cpl-project-tracker/" + h : h; }
  function deskPrompt(L) {
    var A = state.ai, X = assist(), lines = ["AI Assist on the CPL Commons canonical lists, " + (A.scope ? META[A.scope].label : "all lists") + (A.pillar ? ", " + A.pillar + " only" : "") + (A.who ? ", " + jobTable().WAITS[A.who] + " only" : "") + ": what needs attention next?",
      "Page: " + absolute("#commons/lists" + (A.scope ? "/" + A.scope : "")), asOfWords(), "Numbers:"];
    (A.scope ? [A.scope] : layout().order).forEach(function (k) {
      var K = keyNumbers(k).filter(function (q) { return !A.pillar || q.pillar === A.pillar; });
      if (K.length) lines.push("- " + META[k].label + ": " + K.map(function (q) { return (q.n == null ? "TBA" : fmt(q.n)) + " " + q.words + (q.done ? " (" + q.done + ")" : ""); }).join("; "));
    });
    lines.push("Open work, the job that reaches the most courses on programs active in COCI first:");
    L.items.forEach(function (x) {
      lines.push((x.n ? x.n + ". " : "- ") + x.name + " [" + [x.size, x.who, x.pillar, listWords(x.lists), x.stage].filter(Boolean).join("; ") + "]" + (x.metric ? ": " + x.metric + "." : "") + (x.from ? " " + x.from : "") + (x.why ? " " + x.why : "")
        + (x.shares || []).map(function (h) { return " " + h.words + (h.lines.length ? " (" + h.lines.join("; ") + ")" : "") + "."; }).join("") + (x.href ? " " + absolute(x.href) : ""));
    });
    if (!L.items.length) lines.push("None.");
    lines.push("Check this order against the figures and the records behind them. Give me the three to do next and why, what can wait, and what COBI can do without me. Say where you disagree with the page's order.",
      X && X.LIGHTNING || "Go one item at a time. Give me your call and the evidence; I answer keep / change / skip. Nothing goes live without me.");
    return lines.filter(Boolean).join("\n");
  }
  function openAssist(scope) {
    state.desk = "assist"; state.ai = { scope: scope, pillar: "", who: "", all: false, prompt: false, said: "" };
    repaint("#ccol-desk-h");
    if (!AREA.reg) loadBots().then(function () { if (AREA.reg) paintKeys(); });
  }
  /* A long measure comes as lines (commons_front.js metricLines): each stands on its own, and a list of reasons is a list. */
  function metricNode(x) {
    if (!x.lines || !x.lines.length) return x.metric ? el("div", { text: x.metric + (/[.)]$/.test(x.metric) ? "" : ".") }) : null;
    return el("div", { class: "ccol-ai-lines" }, x.lines.map(function (l) {
      return Array.isArray(l) ? el("ul", {}, l.map(function (t) { return el("li", { text: t }); })) : el("div", { text: l });
    }));
  }
  /* Who holds each share of a job, and the requests on record with their dates (Sam, 2026-12-31). One share says only its requests,
     as the row's own line says the rest; brief leaves the names to the job's parked groups. */
  function sharesNode(x, brief) {
    var S = x.shares || [], kids = [];
    S.forEach(function (h) {
      if (S.length > 1) kids.push(el("div", { "data-share": h.who, text: h.words }));
      if (h.lines.length && !brief) kids.push(el("ul", {}, h.lines.map(function (t) { return el("li", { text: t }); })));
    });
    return kids.length ? el("div", { class: "ccol-ai-lines", "data-shares": x.id }, kids) : null;
  }
  /* What the Priority List sidebar held for each job (Sam, 2026-12-25, brief item 15): the latest act and the ones before it, and what
     is settled or parked, with where it lies. An old Collect address opens its table in the Collect bar. */
  var EARLIER = 20;
  function foldBtn(id, what, words, extra) {
    var A = state.ai, F = A.folds = A.folds || {};
    return wordBtn(words[F[id] ? 1 : 0], function () { F[id] = !F[id]; repaint("#" + id); }, Object.assign({ id: id, "aria-expanded": F[id] ? "true" : "false", "aria-label": words[F[id] ? 1 : 0] + ": " + what }, extra));
  }
  function actedNode(x) {
    var acts = x.sam_acted || x.acts || [], id = "ccol-acts-" + x.id, open = ((state.ai || {}).folds || {})[id], rest = acts.slice(1, 1 + EARLIER), more = acts.length - 1 - rest.length;
    if (!acts.length) return null;
    return el("div", { class: "ccol-ai-acted", "data-acted": acts[0].date }, [el("div", { text: "Acted on this " + phaseDay(acts[0].date, true) + ": " + acts[0].what + "." }),
      rest.length ? foldBtn(id, x.name, ["Earlier actions", "Hide earlier actions"]) : null,
      open ? el("ul", {}, rest.map(function (a) { return el("li", { text: phaseDay(a.date, true) + ": " + a.what }); })) : null,
      open && more > 0 ? el("p", { class: "ccol-src", text: "And " + fmt(more) + " before these." }) : null]);
  }
  function parkedNode(x) {
    var C = window.CPL_COMMONS, O = window.CPL_COMMONS_ADDRESSES;
    if (!jobTable()) return null;
    return el("ul", { "data-parked": x.id }, x.parked.map(function (g) {
      var to = String(g.to || (jobOf(x.id) || {}).to || "");   /* a group with no view of its own opens its job's */
      if (/^#collect(\/|$)/.test(to)) to = C && C.collectToBar ? "#" + C.collectToBar(to) : "";
      else to = O && O.home(to) || to;
      return el("li", { "data-park": g.k, "data-status": g.status }, [jobTable().parked(x.id, g) + " ", to.charAt(0) === "#" ? goes(el("a", { class: "ccol-ai-go", href: to, text: "Open the view", "aria-label": "Open the view: " + x.name })) : null]);
    }));
  }
  /* A section under the numbered jobs, closed until a person opens it. */
  function deskSection(id, title, body) {
    return el("section", { class: "ccol-ai-sec", id: id, "aria-labelledby": id + "-h" }, [el("div", { class: "ccol-ai-sech" }, [el("h4", { id: id + "-h", text: title }), foldBtn(id + "-b", title, ["Show", "Hide"])]),
      state.ai.folds[id + "-b"] ? el("div", {}, [body()]) : null]);
  }
  function countOf(n, one, many) { return fmt(n) + " " + (n === 1 ? one : many); }
  /* A job's size and who it waits on. What the size counts, and from how much of the job, is behind the hover. */
  function sizeNode(x) {
    if (!x.size && !x.who) return null;
    return el("div", { class: "ccol-ai-size" }, [x.size ? el("span", { title: "Courses on programs active in COCI that the job adds data to or connects." + (x.from ? " " + x.from : ""), text: x.size }) : null, [x.size ? " · " : "", x.who].join("")]);
  }
  /* A job's two actions, and no link to an old view (Sam, 2026-12-25): its list, filtered to it, with the job beside it;
     or the prompt for the bot that owns it. */
  function jobActs(x) {
    if (!x.href) return null;
    return el("div", { class: "ccol-ai-acts" }, [goes(el("a", { class: "ccol-ai-go ccol-next", href: x.href, text: "Work it here", "aria-label": "Work it here: " + x.name })), promptBtn(x.id, x.bot, x.name)]);
  }
  function promptBtn(id, area, name) {
    return wordBtn("Prompt " + area + " bot", function () { var A = state.ai; A.view = "prompt"; A.job = id; A.said = ""; repaint("#ccol-desk-h"); }, { "data-prompt": id, "aria-label": "Prompt " + area + " bot: " + name });
  }
  function deskTitle() {
    var A = state.ai || {}, it = A.job && jobHere(A.job);
    if (state.desk !== "assist") return "Arrange lists";
    return A.view === "prompt" && it ? "Prompt " + jobTable().bot(it).area + " bot" : A.view ? "Work it here" : "Next priorities";
  }
  /* ── The job round (step 4b): one item of the job beside its list, ten to a batch, the most confident first. The answers, their
     words and the saved row are the job's own (commons_jobs.js rounds); saving, holding and taking back are commons_save.js. Nothing
     saves without a press, and each press reads the latest rulings first, so a ruling someone saved meanwhile always stands. ── */
  function roundOf(id) { var J = jobTable(); return J && J.rounds && J.rounds[id] || null; }
  function startRound(id) {
    var K = roundOf(id), r = state.jobRead[id], st = state.round = { job: id, K: K, D: r.D, items: r.round, held: [], skipped: [], names: {}, i: 0, from: 0, end: 0, log: [], msg: "", edit: null, busy: false, loading: true };
    /* The holds, the common subjects and the courses saved already are read beside the items. Without the holds a held course only shows again. */
    function safe(p, miss) { return p.then(function (v) { return v; }, function () { return miss; }); }
    Promise.all([safe(loadSaver().then(function () { return readCuration(K.hold, ["list_hold"]); }), []), safe(getJSON("kb/discipline_canonical_subj4.json"), {}), K.start ? safe(K.start(st.items), null) : null]).then(function (got) {
      var by = {}, saved = got[2];
      got[0].forEach(function (x) { if (String(x.value || "") !== "") by[x.course_id] = holdNote(x.value); });
      Object.keys(got[1].disciplines || {}).sort().forEach(function (n) { var c = got[1].disciplines[n].canonical_subj4; st.names[n] = (c ? c + " " : "") + n; });
      if (saved) { st.live = saved.live; st.items = st.items.map(function (x) { return K.less(x, saved.full, saved.part); }).filter(Boolean).sort(K.order); roundRows(st, Object.keys(saved.full), false); }
      else if (K.start) r.offline = true;
      st.items = st.items.filter(function (x) { x.held = by[K.hold + x.key] || ""; if (x.held) st.held.push(x); return !x.held; });
      st.end = Math.min(10, st.items.length); st.loading = false;
      if (state.round === st && state.seek && K.find) roundSeek(st, state.seek, true);
      if (state.round === st && state.host) paint();
    });
    return st;
  }
  function roundName(st) { return function (n) { return st.names[n] || n; }; }
  function roundSaid(st, x, ans, K) { return (K || st.K).said(x, ans, roundName(st)); }
  /* Rows leave the list beside the round as their courses are settled; the ones that did are the answer, for Undo to bring back. */
  function roundRows(st, keys, open) {
    var r = state.jobRead[st.job];
    return !r || !r.by ? [] : keys.filter(function (k) {
      if (!!r.by[k] === open) return false;
      if (open) r.by[k] = true; else delete r.by[k];
      r.n += open ? 1 : -1;
      return true;
    });
  }
  /* One step. The entry keeps the queue as it was (its arrays are replaced, never changed), so Undo puts it back whole. left is what
     a save leaves of the item: it stays in hand, or waits its turn after this batch. */
  function roundOn(st, kind, said, more, left, stay) {
    st.log = st.log.concat(Object.assign({ kind: kind, was: { items: st.items, i: st.i, from: st.from, end: st.end, held: st.held, skipped: st.skipped } }, more));
    if (left && stay) st.items = st.items.slice(0, st.i).concat(left, st.items.slice(st.i + 1));
    else { if (left) st.items = st.items.slice(0, st.end).concat(st.items.slice(st.end).concat(left).sort(st.K.order)); st.i++; }
    st.edit = null; st.msg = said;
  }
  function roundSend(st, go) {
    st.busy = true; st.msg = "Saving…"; repaint("#ccol-round");
    return go().then(function () { st.busy = false; repaint("#ccol-round"); }, function () {
      st.busy = false; st.msg = "Not saved. COBI’s records could not be reached. Try again."; repaint("#ccol-round");
    });
  }
  /* sub is the one course a confirm's Change works on: it takes the doubt round's answers, and the round stays on its subject. */
  /* An item looked up again after a save or an Undo shows where it stands now, not what the round read when it opened (COBIx on #5494). A row
     with no value is gone. When only part of a save came back, the page cannot tell which, so it reads the answers again. */
  function roundLive(st, rows) {
    if (!st.live) return;
    if (!rows) { st.K.start(st.items).then(function (s) { if (s && s.live) st.live = s.live; }, function () { return null; }); return; }
    rows.forEach(function (w) { if (w.value == null) delete st.live[w.course_id]; else st.live[w.course_id] = typeof w.value === "string" ? w.value : JSON.stringify(w.value); });   /* as commons_save.js files it */
  }
  function roundSave(ans, sub) {
    var st = state.round, x = st.items[st.i], it = sub || x, K = sub ? sub.round : st.K, lack = K.lacks ? K.lacks(it, ans) : "";
    if (lack) { st.msg = lack; repaint("#ccol-round"); return Promise.resolve(); }
    return roundSend(st, function () {
      /* The one course's own rulings are the round's, unless its answers belong to another round (a confirm's do). */
      var own = !sub || K.rule === st.K.rule;
      return K.check(it, ans, own ? st.D : null, Object.keys(st.names), roundName(st)).then(function (got) {
        var one = {}; one[it.key] = true;
        function rest(rows) { return st.K.rest ? st.K.rest(x, sub ? { full: one } : got, rows) : { item: null, gone: [it.key] }; }
        if (got.D && own) st.D = got.D;
        /* A stop that another answer gets past keeps the item in hand, with what was typed (COBIx on #5529). */
        if (got.stay) { st.msg = got.stop; return; }
        if (got.ruled || got.stop) {
          var L = rest([]);
          roundRows(st, L.gone, false);
          roundOn(st, "seen", got.stop || "Not saved: someone ruled on " + it.key + " after this page opened (" + roundSaid(st, it, got.ruled, K) + "). That ruling stands.", {}, L.item, !!sub);
          return;
        }
        var clear = x.held && !sub ? [{ course_id: st.K.hold + x.key, field: "list_hold", value: "", stamp: got.rows[0].stamp }] : [];
        return saver()[got.how](got.how === "put" ? got.rows.concat(clear) : got.rows).then(function (res) {
          var adds = got.how !== "put";
          if (!res.ok && !(adds && res.saved)) { st.msg = refusalText(res); return; }
          /* A save that stopped part way leaves the item in hand, so its hold stays too (COBIx on #5483). */
          var freed = clear.length > 0 && !(adds && res.refused), again = got.again || [], landed = (adds ? res.rows : got.rows).map(function (w) {
            function same(y) { return y.course_id === w.course_id && y.field === w.field; }
            var r = (res.rows || []).filter(same)[0], sent = got.rows.filter(same)[0];
            return Object.assign({ course_id: w.course_id, field: w.field, at: r && r.reviewed_at }, sent && sent.was != null ? { value: sent.was } : {});   /* a replaced row gets its earlier value back on Undo */
          }), L = rest(sub ? [] : landed);
          roundLive(st, landed.map(function (w) { return { course_id: w.course_id, value: (got.rows.filter(function (y) { return y.course_id === w.course_id && y.field === w.field; })[0] || {}).value }; }));
          res.kept = (res.kept || 0) + (got.kept || 0);
          roundOn(st, "save", K.after(it, ans, res, roundName(st), got), { x: x, note: freed ? x.held : "", off: roundRows(st, L.gone, false), again: again,
            take: landed.filter(function (w) { return !again.some(function (g) { return g.course_id === w.course_id && g.field === w.field; }); }) }, L.item, !!sub || res.refused > 0 || !!L.stay);
          if (adds && freed) return saver().put(clear);
        });
      });
    });
  }
  function roundHold() {
    var st = state.round, x = st.items[st.i], note = typeof window.prompt === "function" ? window.prompt("Reason for holding it (optional)", "") : "";
    if (note === null) return Promise.resolve();
    var row = saver().holdRow(st.K.hold + x.key, note || "held");
    return roundSend(st, function () {
      return saver().put([row]).then(function (res) {
        if (!res.ok) { st.msg = refusalText(res); return; }
        roundOn(st, "hold", "On hold: " + x.key + ".", { x: x, note: x.held || "", take: [{ course_id: row.course_id, field: row.field }] });
        st.held = st.held.concat(x); x.held = note || "held";
      });
    });
  }
  function roundSkip() { var st = state.round, x = st.items[st.i]; roundOn(st, "skip", ""); st.skipped = st.skipped.concat(x); repaint("#ccol-round"); }
  /* Undo takes back this person's own last save, or steps back from a skip. What the save replaced, and a hold it cleared, is filed again. */
  function roundUndo() {
    var st = state.round, e = st.log[st.log.length - 1];
    if (!e) return Promise.resolve();
    function back(said) { st.log = st.log.slice(0, -1); Object.assign(st, e.was); st.edit = null; st.msg = said; }
    if (!e.take) { back(""); repaint("#ccol-round"); return Promise.resolve(); }
    return roundSend(st, function () {
      return saver().take(e.take).then(function (res) {
        if (!res.ok || !res.taken) { st.msg = res.ok ? refusalText({ reason: "nothing_of_yours" }) : refusalText(res); return; }
        back(res.taken < e.take.length ? "Undone for " + fmt(res.taken) + " of " + fmt(e.take.length) + (e.take.some(function (k) { return k.value !== undefined; }) ? ". Someone changed the save since, so the others stay." : ". The others changed since, so they stay.") : "Undone.");
        roundRows(st, e.off || [], true);
        /* A row saved twice in this round has a new time now, so the older save's Undo looks for that one. */
        (res.rows || []).forEach(function (r) { st.log.forEach(function (o) { (o.take || []).forEach(function (k) { if (k.course_id === r.course_id && k.field === r.field) k.at = r.reviewed_at; }); }); });
        roundLive(st, res.taken === e.take.length ? e.take : null);
        if (e.kind === "hold") e.x.held = e.note;
        /* What the save replaced goes back only when the whole save came back: a part someone changed since is theirs (COBIx on #5483). */
        var again = (res.taken === e.take.length && e.again || []).concat(e.note ? [saver().holdRow(st.K.hold + e.x.key, e.note)] : []);
        if (again.length) return saver().put(again);
      });
    });
  }
  function roundFresh(st, list) { st.items = list; st.i = st.from = 0; st.end = Math.min(10, list.length); st.log = []; st.msg = ""; }
  function roundAgain(list) { roundFresh(state.round, list); repaint("#ccol-round"); }
  /* A round that can look an item up shows the ones that fit in place of its list. Going back reads the list and its saves afresh. */
  function roundSeek(st, text, quiet) {
    var got = String(text || "").trim() ? state.jobRead[st.job].find(text, st.live) : [];
    st.sought = String(text || "").trim();
    if (got.then) return roundWait(st, st.sought, got, quiet);
    if (!got.length) { st.msg = st.sought ? "No local code with credit courses starts with " + st.sought + "." : ""; return false; }
    state.seek = st.found = st.sought; roundFresh(st, got);
    return true;
  }
  /* A round that reads its items when someone looks one up: the box stays until they arrive. quiet is an arrival by address, which moves no focus. */
  function roundWait(st, sought, got, quiet) {
    st.busy = true; st.msg = "Reading " + (st.K.reads || "the common courses") + ".";
    got.then(null, function () { return null; }).then(function (g) {
      st.busy = false;
      if (state.round !== st || st.sought !== sought) return;
      if (g && g.items.length) { state.seek = st.found = sought; roundFresh(st, g.items); st.msg = g.n > g.items.length ? "The first " + fmt(g.items.length) + " of " + fmt(g.n) + " that match. Add a word to narrow it." : ""; }
      else st.msg = g ? st.K.none(sought) : "T" + (st.K.reads || "the common courses").slice(1) + " could not be read. Press Find to try again.";
      noteAddress();
      if (!state.host) return;
      if (quiet) paint(); else repaint(g && g.items.length ? "#ccol-round" : "#ccol-find");
    });
    return false;
  }
  function roundFind(st, text) { var got = roundSeek(st, text); noteAddress(); repaint(got ? "#ccol-round" : "#ccol-find"); }
  function findForm(st) {
    var box = el("input", { type: "text", class: "ccol-find", id: "ccol-find", value: st.sought || "", autocomplete: "off" }), go = el("button", { type: "submit", class: "ccol-word", text: "Find" });
    var f = el("form", { class: "ccol-ai-acts ccol-lookup" + (st.K.ask ? " ccol-long" : "") }, [el("label", { for: "ccol-find", text: st.K.find }), box, go,
      st.found && !st.K.ask ? wordBtn("Back to the list", function () { state.round = null; state.seek = ""; noteAddress(); repaint("#ccol-round"); }, { id: "ccol-find-back" }) : null]);
    f.addEventListener("submit", function (ev) { ev.preventDefault(); if (!st.busy) roundFind(st, box.value); });
    return f;
  }
  /* The next job that needs a person, in the Priority List's order; after the last one, the first. */
  function nextJob(it) {
    var L = ((PRIO.data || {}).items || []).filter(function (x) { return x.list === "sam" && jobTable().address(x.id); }), at = L.map(function (x) { return x.id; }).indexOf(it.id), n = L[at + 1] || L[0];
    return n && n.id !== it.id ? el("a", { class: "ccol-ai-go ccol-next", id: "ccol-round-job", href: jobTable().address(n.id), text: "Next job", "aria-label": "Next job: " + n.name }) : null;
  }
  /* A read as an answer. A split needs a subject for each course, so it opens the form instead of saving. A confirm's Change starts
     from one course of the subject, with no answer filled in. */
  function roundEdit(st, x, ans) {
    editFrom(st, x, ans);
    st.msg = ""; repaint(st.K.one && x.open.length > 1 ? "#ccol-round-course" : "#ccol-round-answer");
  }
  function editFrom(st, x, ans) {
    var to = ans.to || [], one = !!st.K.one && !(st.K.all && x.open.length > 1), first = one ? st.K.one(x, x.open[0].id, function () { return ""; }).other : x.other;
    st.edit = { ruling: first || ans.ruling, to: to.slice(0, 1), secondary: [], words: "", lines: {}, of: (x.courses || []).map(function () { return ans.ruling === "split" ? "" : to[0] || x.now; }), keeps: ans.ruling === "split" ? to[0] : "", hint: ans.ruling === "split" ? to : [],
      course: one ? x.open[0].id : "" };
  }
  /* The form's answer in the shape the job saves; a split's subjects run in the order of its courses, the one that keeps the number first. */
  function roundAnswer(st, x) {
    var E = st.edit, ans = { ruling: E.ruling, to: E.to.filter(Boolean), secondary: E.ruling === "move" ? E.secondary.filter(Boolean) : [], words: E.words.trim() };
    if (E.ruling === "name") ans.name = (E.name == null ? x.name || "" : E.name).trim().replace(/\s+/g, " ");
    if ((st.K.lines || {})[E.ruling]) ans.lines = (E.lines[E.ruling] || (x.lines || {})[E.ruling] || []).map(function (n) { return n.trim().replace(/\s+/g, " "); }).filter(function (n, i, all) { return n && all.indexOf(n) === i; });
    if (E.ruling === "split") {
      var subs = E.of.filter(function (n, i, all) { return n && all.indexOf(n) === i; }), keeps = subs.indexOf(E.keeps) >= 0 ? E.keeps : subs[0];
      ans.to = subs.filter(function (n) { return n === keeps; }).concat(subs.filter(function (n) { return n !== keeps; }));
      ans.parts = ans.to.map(function (n) { return { subject: n, keeps_number: n === keeps, courses: x.courses.filter(function (c, i) { return E.of[i] === n; }).map(function (c) { return c.college + " " + c.code; }) }; });
    }
    return ans;
  }
  /* An answer of one or more names, each in a box of its own, with an empty one after the last. The names already on file are offered as you type. */
  function lineBoxes(box, E, it, L, typed) {
    var own = E.lines[E.ruling] = E.lines[E.ruling] || (it.lines[E.ruling] || []).slice(), many = own.filter(Boolean).length + 1, known = el("datalist", { id: "ccol-round-known" });
    (it.ref[L.known] || []).forEach(function (n) { known.appendChild(el("option", { value: n })); });
    box.appendChild(known);
    function line(i) {
      var n = el("input", { class: "ccol-find", id: "ccol-round-line-" + i, list: "ccol-round-known", autocomplete: "off", maxlength: "160", value: own[i] || "" });
      n.addEventListener("input", function () { own[i] = n.value; if (i === many - 1 && n.value) { many++; row.parentNode.insertBefore(line(i + 1), row.nextSibling); } typed(); });
      var row = el("label", { class: "ccol-ai-pick" }, [el("span", { text: i ? L.more : L.label }), n]);
      return row;
    }
    for (var i = 0; i < many; i++) box.appendChild(line(i));
  }
  function roundForm(st, x, press, titleOf) {
    var E = st.edit, sub = st.K.one && (E.course || !st.K.all) ? st.K.one(x, E.course, titleOf) : null, it = sub || x, K = sub ? sub.round : st.K, box = el("div", { class: "ccol-round-form", role: "group", "aria-label": "Your answer" }), subjects = [["", "Choose a common subject"]].concat(Object.keys(st.names).map(function (n) { return [n, st.names[n]]; }));
    function pick(id, label, opts, val, on) {
      var s = el("select", { id: id, "aria-label": label });
      /* A third word on a choice is the heading it stands under. */
      opts.forEach(function (o) { (!o[2] ? s : s.lastChild && s.lastChild.label === o[2] ? s.lastChild : s.appendChild(el("optgroup", { label: o[2] }))).appendChild(el("option", { value: o[0], text: o[1] })); });
      s.value = val || "";
      s.addEventListener("change", function () { on(s.value); st.msg = ""; repaint("#" + id); });
      box.appendChild(el("label", { class: "ccol-ai-pick" }, [el("span", { text: label }), s]));
    }
    if (st.K.one && x.open.length > 1) {
      var all = st.K.all ? [["", x.open.length === 2 ? "Both courses" : "All " + x.open.length + " courses"]] : [];
      box.appendChild(el("p", { text: all.length ? "One answer for all, or choose one course." : "The other courses stay in this item." }));
      pick("ccol-round-course", "Course", all.concat(x.open.map(function (c) { return [c.id, c.name || c.id + " " + titleOf(c.id)]; })), E.course, function (v) { E.course = v; if (st.K.all) E.ruling = v ? st.K.one(x, v, titleOf).other : x.other; });
    }
    var own = it.answers || K.answers;
    if (!own.some(function (a) { return a[0] === E.ruling; })) E.ruling = own[0][0];   /* the course chosen may allow fewer answers (COBIx on #5489) */
    if (own.length > 1) pick("ccol-round-answer", "Your answer", own, E.ruling, function (v) { E.ruling = v; });
    var into = (K.into || {})[E.ruling];
    if (into) {
      var places = into.of(it);
      if (!places.some(function (o) { return o[0] === E.to[0]; })) E.to = [];
      pick("ccol-round-to", into.label, [["", "Choose one"]].concat(places), E.to[0], function (v) { E.to = [v]; });
    }
    if (E.ruling === "move") {
      pick("ccol-round-to", K.to || "Move it to", subjects, E.to[0], function (v) { E.to = [v]; if (E.secondary[0] === v) E.secondary = []; });
      if (K.second) pick("ccol-round-also", "Also list it under (optional)", [["", "No second subject"]].concat(subjects.slice(1).filter(function (o) { return o[0] !== E.to[0]; })), E.secondary[0], function (v) { E.secondary = [v]; });
    }
    if (E.ruling === "name") {
      var nm = el("input", { class: "ccol-find", id: "ccol-round-name", maxlength: "100", value: E.name == null ? it.name || "" : E.name });
      nm.addEventListener("input", function () { E.name = nm.value; typed(); });
      if (K.names) { nm.setAttribute("list", "ccol-round-known"); nm.setAttribute("maxlength", "160"); box.appendChild(el("datalist", { id: "ccol-round-known" }, it.ref[K.names].map(function (n) { return el("option", { value: n }); }))); }
      box.appendChild(el("label", { class: "ccol-ai-pick" }, [el("span", { text: K.nameIs || "Its name at " + ((it.open || []).length > 1 ? "these " + it.open.length + " colleges" : "this college") }), nm]));
    }
    if ((K.lines || {})[E.ruling]) lineBoxes(box, E, it, K.lines[E.ruling], typed);
    if (E.ruling === "crosslist") pick("ccol-round-to", "Also list it under", subjects, E.to[0], function (v) { E.to = [v]; });
    if (E.ruling === "split") {
      if (E.hint.length) box.appendChild(el("p", { class: "ccol-src", text: "Suggested subjects: " + E.hint.map(function (n) { return st.names[n] || n; }).join(", ") + "." }));
      x.courses.forEach(function (c, i) { pick("ccol-round-of-" + i, c.college + " " + c.code + ", " + c.title, subjects, E.of[i], function (v) { E.of[i] = v; }); });
      var ans = roundAnswer(st, x);
      if (ans.to.length > 1) pick("ccol-round-keeps", "The subject that keeps the number " + x.key, ans.to.map(function (n) { return [n, st.names[n] || n]; }), ans.to[0], function (v) { E.keeps = v; });
    }
    var reach = K.reach ? el("div", { class: "ccol-round-reach", role: "status" }) : null, save;
    if (reach) box.appendChild(reach);
    var why = el("input", { class: "ccol-find", id: "ccol-round-why", value: E.words });
    why.addEventListener("input", function () { E.words = why.value; });
    box.appendChild(el("label", { class: "ccol-ai-pick" }, [el("span", { text: K.why && K.why(E.ruling) || "Reason (optional)" }), why]));
    /* Typing repaints nothing, so the button's words, and what the round shows beside them, follow each letter typed. The press reads the form again. */
    function typed() {
      var ans = roundAnswer(st, x);
      save.textContent = lacks(ans) ? "Save" : "Save: " + roundSaid(st, it, ans, K);
      if (reach) { reach.textContent = ""; K.reach(it, ans).forEach(function (t) { reach.appendChild(el("p", { text: t })); }); }
    }
    function lacks(ans) { return K.lacks(it, ans) || (E.ruling === "split" && E.of.some(function (n) { return !n; }) ? "Give every course a subject." : ""); }
    save = press("Save", "a", function () { var ans = roundAnswer(st, x), miss = lacks(ans); if (miss) { st.msg = miss; repaint(E.ruling === "name" ? "#ccol-round-name" : (K.lines || {})[E.ruling] ? "#ccol-round-line-0" : x.start || into ? "#ccol-round-to" : "#ccol-round-answer"); } else roundSave(ans, sub); }, true);
    typed();
    box.appendChild(el("div", { class: "ccol-ai-acts" }, [save, x.start ? null : press("Cancel", "", function () { st.edit = null; st.msg = ""; repaint("#ccol-round"); })]));
    return box;
  }
  function roundView(it) {
    var st = state.round && state.round.job === it.id ? state.round : startRound(it.id), K = st.K, box = el("section", { class: "ccol-round", id: "ccol-round", tabindex: "0", "aria-label": "Lightning round" });
    function say(text, cls) { if (text) box.appendChild(el("p", { class: cls || "ccol-src", role: "status", text: text })); }
    if (st.loading) { say("Reading the items…"); return box; }
    var S = saver(), can = !!S && S.standing() === "signed_in", x = st.i < st.end ? st.items[st.i] : null, left = st.items.length - st.i;
    /* save: true for a press that writes, so it waits for a signed-in reviewer. */
    function press(text, key, go, save, main) {
      var b = el("button", { type: "button", class: main ? "ccol-next" : "ccol-word", text: text, "aria-keyshortcuts": key || null, title: key ? "Key: " + key : null, disabled: st.busy || (save && !can) ? "" : null });
      b.addEventListener("click", go);
      return b;
    }
    var undo = st.log.length ? press("Undo", "u", roundUndo) : null;
    if (K.find && state.jobRead[it.id].find) box.appendChild(findForm(st));
    say(st.msg);
    if (!x) {
      var did = st.log.filter(function (e) { return e.was.i >= st.from; }), n = function (kind) { return fmt(did.filter(function (e) { return e.kind === kind; }).length); };
      if (did.length) box.appendChild(el("p", { text: "This batch: " + n("save") + " saved, " + n("hold") + " on hold, " + n("skip") + " skipped." }));
      if (!left) box.appendChild(el("p", { text: K.ask ? K.ask : st.skipped.length || st.held.length ? "No other " + K.noun + " is waiting." : "Every " + K.noun + " in this job has a ruling." }));
      box.appendChild(el("div", { class: "ccol-ai-acts" }, [left ? press("Next " + Math.min(10, left), "", function () { st.from = st.i; st.end = Math.min(st.i + 10, st.items.length); st.msg = ""; repaint("#ccol-round"); }, false, true) : K.ask ? null : nextJob(it),
        !left && st.skipped.length ? press("Review skipped (" + fmt(st.skipped.length) + ")", "", function () { var L = st.skipped; st.skipped = []; roundAgain(L); }) : null,
        !left && st.held.length ? press("Review holds (" + fmt(st.held.length) + ")", "", function () { var L = st.held; st.held = []; roundAgain(L); }) : null, undo]));
    } else {
      box.appendChild(el("p", { class: "ccol-src", text: "Item " + fmt(st.i - st.from + 1) + " of " + fmt(st.end - st.from) + (st.found ? " for " + st.found + "." : " in this batch. " + fmt(left) + (left === 1 ? " " + K.noun + " waits." : " " + K.noun + "s wait.")) + (st.held.length ? " " + fmt(st.held.length) + " on hold." : "") }));
      var titles = {}, titleOf = function (id) { return titles[id] || ""; };
      bagFor(state.tab).rows.forEach(function (r) { titles[r.code] = r.title; titleOf.known = true; });
      box.appendChild(el("div", { class: "ccol-ai-name", text: x.key === x.title ? x.title : x.key + " " + (x.title || titleOf(x.key)) }));
      box.appendChild(el("p", { text: K.line(x, roundName(st), titleOf) + (x.held ? " On hold: " + x.held + "." : "") }));
      var facts = K.facts(x, titleOf);
      facts.forEach(function (f) {
        if (!f.label) { f.lines.forEach(function (t) { box.appendChild(el("p", { text: t })); }); return; }
        if (facts.length > 1 || K.shows || f.named) box.appendChild(el("p", { class: "ccol-src", text: f.label + ":" }));
        box.appendChild(el("ul", { class: "ccol-round-of", "aria-label": f.label }, f.lines.map(function (t) { return el("li", { text: t }); })));
      });
      if (x.reads.length > 1) box.appendChild(el("p", { text: x.two || K.two }));
      x.reads.forEach(function (r) { var w = roundSaid(st, x, r); box.appendChild(el("div", { class: "ccol-round-read" }, [bar100(r.conf, w), el("span", { text: w.charAt(0).toUpperCase() + w.slice(1) + "." + (r.why ? " " + r.why + "." : "") })])); });
      if (x.start && !st.edit) editFrom(st, x, x.start);
      if (st.edit) box.appendChild(roundForm(st, x, function (t, k, go, main) { return press(t, k, go, !!main, !!main); }, titleOf));
      if (x.start) {
        box.appendChild(el("div", { class: "ccol-ai-acts" }, [press("Skip", "s", roundSkip), press("Hold", "h", roundHold, true), undo]));
        if (K.note) box.appendChild(el("p", { class: "ccol-src", text: K.note }));
      } else if (!st.edit) {
        var acts = x.reads.map(function (r, i) {
          return r.ruling === "split" ? press("Split it", i ? "" : "a", function () { roundEdit(st, x, r); }, true, !i) : press("Save: " + roundSaid(st, x, r), i ? "" : "a", function () { roundSave(r); }, true, !i);
        });
        box.appendChild(el("div", { class: "ccol-ai-acts" }, acts));
        box.appendChild(el("div", { class: "ccol-ai-acts" }, [press(K.one && !K.all && x.open.length > 1 ? "Change one course" : "Change", "c", function () { roundEdit(st, x, x.reads[0]); }, true), press("Skip", "s", roundSkip), press("Hold", "h", roundHold, true), undo]));
        if (K.note) box.appendChild(el("p", { class: "ccol-src", text: K.note }));
      }
      if (state.jobRead[it.id].offline) say("The latest rulings could not be read, so a " + K.noun + " already ruled on may show. Each save checks first.");
      if (!S) say("Saving is off. Reload to try again.", "ccol-err");
      else if (!can) box.appendChild(signInBlock());
    }
    box.addEventListener("keydown", function (ev) {
      if (ev.ctrlKey || ev.metaKey || ev.altKey || (ev.target && /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName))) return;
      var k = String(ev.key || "").toLowerCase(), b = /^[acshu]$/.test(k) && box.querySelector('[aria-keyshortcuts="' + k + '"]:not([disabled])');
      if (b) { ev.preventDefault(); b.click(); }
    });
    return box;
  }
  /* The desk's other two states: one job, worked here, and the prompt for its bot (the mock Sam approved, 2026-12-25). */
  /* A job that is a hand-over holds its box here: a term report is a course file for one term (Sam, 2026-11-20). The box stood on the Commons'
     old front page, so once College Collections took that page's place nobody could hand one over. It is built once for the visit, so a
     repaint keeps the file or the words a person has started. */
  var HANDS = { terms: { name: "Hand over a term report", subject: { subject_kind: "dataset", dataset: "term_reports" }, apis: [{ which: "term_report", dataset: "term_reports" }] } };
  function handNode(id) {
    var h = HANDS[id], kept = state.handBox || (state.handBox = {}), S = window.CPL_SESSION, who = S && S.get ? S.get() : null;
    var at = id + "|" + (who && who.email || "");   /* a sign-in or a sign-out draws its own */
    if (!h || kept[at]) return h ? kept[at] : null;
    var say = el("p", { class: "ccol-src", role: "status", text: "Opening the hand-over box…" }), stood = el("p", { class: "ccol-src", "data-standing": "", hidden: "" });
    var node = kept[at] = el("div", { class: "ccol-hand", id: "ccol-hand-" + id }, [el("div", { class: "ccol-ai-name", text: h.name }), stood, say]);
    /* How many are handed over and where each stands, for a visitor too; the box names each one to a reviewer. */
    function standing() {
      window.CPL_HANDOVER.summary().then(function (rows) {
        var said = window.CPL_HANDOVER.standing(rows, h.subject);
        stood.textContent = said.length ? "Handed over: " + said.join("; ") + "." : "";
        stood.hidden = !said.length;
      });
    }
    function done() {
      var H = window.CPL_HANDOVER;
      if (H) { node.replaceChild(H.box(h.subject, { apiHeading: "h4", apis: h.apis, onChange: standing }), say); standing(); return; }
      delete kept[at];   /* asked for again at the next repaint */
      say.className = "ccol-err"; say.textContent = "The hand-over box could not be loaded. Reload to try again.";
    }
    if (!window.CPL_HANDOVER && window.CPL_TABS && CPL_TABS.loadScript) CPL_TABS.loadScript("commons_handover.js", "CPL_HANDOVER", done);
    else done();
    return node;
  }
  /* Find and replace across the exhibit titles on the list, kept from the old Exhibits list (Sam, 2026-11-01 and 2026-12-26). Every change is on
     the screen with its own tick before anything saves; each one then passes the title editor's checks, one title at a time, and Undo gives back
     what this press replaced. The fields stay as typed for the visit. */
  var SWAP_MOST = 200, SWAP_IN = [["name", "Titles"], ["agency", "Issuing agencies"], ["school", "Training sites"]];
  function swapNode() {
    var F = state.swap || (state.swap = { col: "name", find: "", rep: "", mcase: false, whole: false, plan: null, said: "", busy: false, took: [] });
    var T = jobTable().titles.swap, S = saver(), can = !!S && S.standing() === "signed_in", titles = state.listed || [];
    var box = el("section", { class: "ccol-round", id: "ccol-swap", tabindex: "0", "aria-label": "Find and replace" }), say = el("p", { class: "ccol-src", id: "ccol-swap-said", role: "status", text: F.said });
    function field(id, label, value, on) {
      var i = el("input", { type: "text", id: id, value: value, autocomplete: "off" });
      i.addEventListener("input", function () { on(i.value); });
      return el("label", { class: "ccol-ai-pick" }, [el("span", { text: label }), i]);
    }
    function tick(id, label, on, set) {
      var i = el("input", { type: "checkbox", id: id }); i.checked = on;
      i.addEventListener("change", function () { set(i.checked); });
      return el("label", { class: "ccol-swap-tick" }, [i, el("span", { text: label })]);
    }
    function press(id, text, go, off, main) { var b = el("button", { type: "button", class: main ? "ccol-next" : "ccol-word", id: id, text: text, disabled: F.busy || off ? "" : null }); b.addEventListener("click", go); return b; }
    function done(text) { F.busy = false; F.said = text; if (state.swap === F) repaint("#ccol-swap"); }
    function named(n) { return fmt(n) + (n === 1 ? " title" : " titles"); }
    function lost() { done("COBI’s records could not be read. Try again."); }
    function show() {
      if (!F.find) return done("Type the words to find.");
      F.busy = true; F.plan = null; F.took = []; F.said = "Reading the titles…"; repaint("#ccol-swap");
      return loadSaver().then(function () { return T.items(titles); }).then(function (items) {
        F.plan = T.rows(items, F); F.plan.forEach(function (r) { r.on = !r.lack; });
        done(F.plan.length ? named(F.plan.length) + " would change." + (F.plan.length > SWAP_MOST ? " The first " + fmt(SWAP_MOST) + " show. Save them, then show changes again." : "") : "No match in " + (titles.length === 1 ? "this title." : "these " + fmt(titles.length) + " titles."));
      }).catch(lost);
    }
    function mine() { return (F.plan || []).slice(0, SWAP_MOST).filter(function (r) { return r.on && !r.lack && !r.saved; }); }
    function save() {
      var go = mine(), n = 0, stopped = 0;
      F.busy = true; F.took = []; F.said = "Saving…"; repaint("#ccol-swap");
      function end(more) { done("Saved " + fmt(n) + " of " + fmt(go.length) + "." + (stopped ? " " + named(stopped) + (stopped === 1 ? " was" : " were") + " not saved, for the reason beside " + (stopped === 1 ? "it." : "each.") : "") + (more || "")); }
      function next(i) {
        if (i >= go.length) return end();
        var r = go[i], at = document.getElementById("ccol-swap-said"); r.stop = "";
        if (at) at.textContent = "Saving " + fmt(i + 1) + " of " + fmt(go.length) + "…";
        return T.check(r.item, r.ans).then(function (got) {
          if (got.stop) { r.stop = got.stop; stopped++; return next(i + 1); }
          return saver().put(got.rows).then(function (res) {
            if (!res.ok) { r.stop = refusalText(res); stopped++; return end(i + 1 < go.length ? " The rest were not tried." : ""); }
            r.saved = true; n++;
            F.took = F.took.concat(got.rows.map(function (w) {
              var back = (res.rows || []).filter(function (y) { return y.course_id === w.course_id && y.field === w.field; })[0];
              return Object.assign({ course_id: w.course_id, field: w.field, at: back && back.reviewed_at, of: r, now: w.value }, w.was != null ? { value: w.was } : {});
            }));
            return next(i + 1);
          });
        });
      }
      return next(0).catch(function () { end(" The page could not reach COBI’s records, so the rest were not tried."); });
    }
    /* One title after another, so a title someone has saved since stays as they left it and every other one still goes back. A title's rows go back together or not at all. */
    function undo() {
      var titles = F.took.map(function (k) { return k.of; }).filter(function (r, i, a) { return a.indexOf(r) === i; }), n = 0, stay = 0;
      F.busy = true; F.said = "Taking it back…"; repaint("#ccol-swap");
      function end(why) {
        var one = stay === 1, more = titles.length - n - stay;
        done((n === titles.length ? "Undone. Each title is as it was." : n ? "Undone for " + fmt(n) + " of " + fmt(titles.length) + " titles." : "Nothing was taken back.") +
          (stay ? " Someone has saved " + (titles.length === 1 ? "this title" : one ? "one of them" : fmt(stay) + " of them") + " since, so " + (one ? "it stays." : "they stay.") : "") +
          (why ? " " + why + (more ? " Press Undo again for the " + (more === 1 ? "one" : fmt(more)) + " left." : "") : ""));
      }
      function next(i) {
        if (i >= titles.length) return end();
        var r = titles[i], keys = F.took.filter(function (k) { return k.of === r; });
        function over(back) {
          F.took = F.took.filter(function (k) { return k.of !== r; }); r.saved = false;
          if (back) n++; else { stay++; r.stop = "Someone has saved this title since, so it stays."; }
          return next(i + 1);
        }
        return T.stands(r.item, keys).then(function (ours) {
          if (!ours) return over(false);
          return saver().take(keys.map(function (k) { var o = Object.assign({}, k); delete o.of; delete o.now; return o; })).then(function (res) {
            return !res.ok && res.reason !== "nothing_of_yours" ? end(refusalText(res)) : over(res.ok && res.taken >= keys.length);
          });
        });
      }
      return next(0).catch(function () { end("The page could not reach COBI\u2019s records."); });
    }
    var pick = el("select", { id: "ccol-swap-in", "aria-label": "Look in" });
    SWAP_IN.forEach(function (o) { pick.appendChild(el("option", { value: o[0], text: o[1] })); }); pick.value = F.col;
    pick.addEventListener("change", function () { F.col = pick.value; });
    box.appendChild(el("p", { text: "Covers the " + (titles.length === 1 ? "one title" : fmt(titles.length) + " titles") + " the list shows." }));
    box.appendChild(el("div", { class: "ccol-ai-picks" }, [el("label", { class: "ccol-ai-pick ccol-swap-in" }, [el("span", { text: "Look in" }), pick]), field("ccol-swap-find", "Find", F.find, function (v) { F.find = v; }), field("ccol-swap-rep", "Replace with", F.rep, function (v) { F.rep = v; })]));
    box.appendChild(el("div", { class: "ccol-ai-acts" }, [tick("ccol-swap-case", "Match capitals", F.mcase, function (v) { F.mcase = v; }), tick("ccol-swap-whole", "Whole value only", F.whole, function (v) { F.whole = v; })]));
    var ready = mine().length;
    box.appendChild(el("div", { class: "ccol-ai-acts" }, [ready ? press("ccol-swap-save", "Save " + (ready === 1 ? "this change" : fmt(ready) + " changes"), save, !can, true) : null,
      press("ccol-swap-show", "Show changes", show, !titles.length, !ready), F.took.length ? press("ccol-swap-undo", "Undo replace", undo) : null]));
    box.appendChild(say);
    if (F.plan && F.plan.length) box.appendChild(el("ul", { class: "ccol-swap-list", "aria-label": "The changes" }, F.plan.slice(0, SWAP_MOST).map(function (r, i) {
      var t = el("input", { type: "checkbox", id: "ccol-swap-" + i, disabled: r.lack || r.saved || F.busy ? "" : null }), name = r.item.key;
      t.checked = !!r.on && !r.lack; t.addEventListener("change", function () { r.on = t.checked; repaint("#ccol-swap-" + i); });
      return el("li", {}, [el("label", { class: "ccol-swap-tick" }, [t, el("span", {}, [F.col === "name" ? null : el("span", { class: "ccol-ai-name", text: name }), el("span", { class: "ccol-swap-was", text: "Now: " + r.was }), el("span", { class: "ccol-swap-now", text: "After: " + (r.now || "nothing") })])]),
        el("p", { class: r.stop ? "ccol-err" : "ccol-src", text: r.saved ? "Saved." : r.stop || r.lack || (F.col === "name" && /^join it to /.test(T.said(r.item, r.ans)) ? "This will " + T.said(r.item, r.ans) + "." : "") })]);
    })));
    if (!S) box.appendChild(el("p", { class: "ccol-err", role: "status", text: "Saving is off. Reload to try again." }));
    else if (!can) box.appendChild(signInBlock());
    return box;
  }
  function jobDesk() {
    var A = state.ai, J = jobTable(), it = jobHere(A.job), box = el("div", { id: "ccol-ai", "data-view": A.view, "data-job": A.job });
    box.appendChild(wordBtn("Back to jobs", function () { A.view = A.job = A.said = ""; repaint("#ccol-desk-h"); }, { id: "ccol-ai-back" }));
    if (!it) { box.appendChild(el("p", { class: PRIO.error ? "ccol-err" : "ccol-src", role: "status", text: PRIO.error || (PRIO.data ? "This job is not on the Priority List now." : "Reading the Priority List…") })); return box; }
    var b = J.bot(it), r = state.jobRead[it.id];
    box.appendChild(el("div", { class: "ccol-ai-name", text: (it.list_n ? "Job " + it.list_n + ": " : "") + it.name }));
    if (it.list) box.appendChild(sizeNode({ size: J.sizeSaid(it), who: J.WAITS[J.waitsOn(it)] }));
    box.appendChild(el("div", { class: "ccol-src", text: [it.pillar, it.list ? stageOf(it) : "not on the Priority List now", b.area + " bot"].filter(Boolean).join(" · ") }));
    if (A.view === "prompt") {
      var text = J.prompt(it);
      box.appendChild(el("pre", { class: "ccol-prompt", id: "ccol-ai-prompt", tabindex: "0", role: "region", "aria-label": "The prompt for the " + b.area + " bot", text: text }));
      box.appendChild(el("div", { class: "ccol-ai-acts" }, [el("button", { type: "button", class: "ccol-next", id: "ccol-ai-copy", text: "Copy prompt" }),
        botLink(b, function () { return text; }, function (w) { A.said = w; if (state.desk === "assist" && state.ai === A) repaint("#ccol-ai-bot"); }, "ccol-ai-bot")]));
      box.querySelector("#ccol-ai-copy").addEventListener("click", function () {
        var clip = typeof navigator !== "undefined" && navigator.clipboard;
        function said(w) { A.said = w; if (state.desk === "assist" && state.ai === A) repaint("#ccol-ai-copy"); }
        said("Select the prompt above and copy it.");
        if (clip && clip.writeText) clip.writeText(text).then(function () { said("Copied. Paste it in the " + b.area + " bot."); }, function () { /* the prompt stays on the page to select */ });
      });
      if (A.said) box.appendChild(el("p", { class: "ccol-src", role: "status", text: A.said }));
      return box;
    }
    if (roundOf(it.id) && !(r && (r.failed || !r.round))) {
      box.appendChild(r && r.round ? roundView(it) : el("p", { class: "ccol-src", role: "status", text: "Reading the items…" }));
      box.appendChild(el("div", { class: "ccol-ai-name", text: "About this job" }));
    }
    box.appendChild(metricNode({ metric: it.metric, lines: it.metric_lines }) || el("span"));
    var held = sharesNode({ id: it.id, shares: J.shares(it) }, (it.parked || []).length > 0), from = J.sizeFrom(it);
    if (held) box.appendChild(held);
    if (from) box.appendChild(el("p", { class: "ccol-src", text: from }));
    [["Start with", "Start with"], ["Next need", "Next"], ["I can rule on", "Ready for a person's ruling"], ["Holds", "On hold"]].forEach(function (k) {
      /* The round itself starts with its first item, so the line that names one is left to the jobs without a round. */
      var w = k[0] === "Start with" && r && r.round ? "" : J.said(it, k[0]); if (w && w !== "None.") box.appendChild(el("p", { class: "ccol-ai-said" }, [el("strong", { text: k[1] + ": " }), w]));
    });
    var hand = it.id === "replace" ? swapNode() : handNode(it.id); if (hand) box.appendChild(hand);
    var acted = actedNode(it); if (acted) box.appendChild(acted);
    if ((it.parked || []).length) { box.appendChild(el("div", { class: "ccol-ai-name", text: "Done and parked" })); box.appendChild(parkedNode(it)); }
    if (r && r.failed) box.appendChild(el("p", { class: "ccol-err", role: "status", text: "This job's items could not be read. Reload to try again." }));
    if (r && r.items.length && !r.round) {   /* a round walks its items itself, in its own order */
      var shown = A.all ? r.items : r.items.slice(0, 10);
      box.appendChild(el("p", { class: "ccol-src", text: "Showing " + fmt(shown.length) + " of " + fmt(r.items.length) + "." }));
      box.appendChild(el("ol", { id: "ccol-ai-items" }, shown.map(function (x) { return el("li", { "data-item": x.key }, [el("div", { text: x.title }), x.note ? el("div", { class: "ccol-src", text: x.note }) : null]); })));
      if (r.items.length > shown.length) box.appendChild(wordBtn("Show all " + fmt(r.items.length), function () { A.all = true; repaint("#ccol-ai-back"); }, { id: "ccol-ai-all" }));
    }
    box.appendChild(el("div", { class: "ccol-ai-acts" }, [promptBtn(it.id, b.area, it.name)]));
    return box;
  }
  function assistDesk() {
    if (state.ai.view && jobTable()) return jobDesk();
    var A = state.ai, J = jobTable(), L = assistItems(A.scope, A.pillar, A.who), box = el("div", { id: "ccol-ai" });
    function choose(id, label, opts, val, on) {
      var s = el("select", { id: id, "aria-label": label });
      opts.forEach(function (o) { s.appendChild(el("option", { value: o[0], text: o[1] })); });
      s.value = val;
      s.addEventListener("change", function () { on(s.value); A.all = A.prompt = false; A.said = ""; repaint("#" + id); });
      return el("label", { class: "ccol-ai-pick" }, [el("span", { text: label }), s]);
    }
    box.appendChild(el("div", { class: "ccol-ai-picks" }, [
      choose("ccol-ai-scope", "Look at", [["", "All lists"]].concat(layout().order.map(function (k) { return [k, META[k].label]; })), A.scope, function (v) { A.scope = v; }),
      choose("ccol-ai-pillar", "Needs", [["", "Any attention"]].concat(PILLARS.map(function (p) { return [p, p]; })), A.pillar, function (v) { A.pillar = v; }),
      J ? choose("ccol-ai-who", "Waits on", [["", "Anyone"]].concat(Object.keys(J.WAITS).map(function (k) { return [k, J.WAITS[k] + (PRIO.data ? " (" + fmt(L.held[k] || 0) + ")" : "")]; })), A.who, function (v) { A.who = v; }) : null]));
    if (PRIO.error) box.appendChild(el("p", { class: "ccol-err", role: "status", text: PRIO.error }));
    else if (!PRIO.data) { box.appendChild(el("p", { class: "ccol-src", role: "status", text: "Reading the Priority List…" })); return box; }
    var before = jobBefore(A.scope);
    if (before) box.appendChild(el("p", { class: "ccol-ai-first", "data-first": before.id }, ["Higher-priority job first? " + before.name + ". " + before.why, el("span", {}, [
      wordBtn("Switch", function () { A.scope = before.to; A.pillar = ""; A.all = A.prompt = false; A.said = ""; repaint("#ccol-desk-h"); }, { id: "ccol-ai-switch", "aria-label": "Switch to " + before.name }),
      wordBtn("Stay here", function () { state.stay[A.scope] = before.id; repaint("#ccol-desk-h"); }, { id: "ccol-ai-stay" })])]));
    /* One list in one order: a job keeps its place in the whole list when the picks above leave some out. */
    var all = L.items, parked = all.filter(function (x) { return (x.parked || []).length; }), sized = all.some(function (x) { return x.size; });
    var shown = A.all ? all : all.slice(0, 5), groups = parked.reduce(function (n, x) { return n + x.parked.length; }, 0);
    box.appendChild(el("p", { class: "ccol-src", role: "status", text: all.length ? "Showing " + fmt(shown.length) + " of " + fmt(all.length) + (sized ? ", most courses first." : ".") : L.unread || PRIO.error ? "Nothing to show from the figures this page could read."
      : A.who === "person" ? "Nothing here waits on a person." : A.who === "college" ? "Nothing here waits on a college." : "Nothing is waiting here." }));
    function itemLi(x) {   /* a job in shares says who holds each; its other lines are in its own view */
      return el("li", { "data-ai": x.id, "data-kind": x.kind, "data-waits": x.waits || null, value: x.n || null }, [el("div", { class: "ccol-ai-name", text: x.name }), sizeNode(x),
        el("div", { class: "ccol-src", text: [x.pillar, A.scope ? "" : listWords(x.lists), x.stage].filter(Boolean).join(" · ") }),
        metricNode(x.shares && x.shares.length > 1 && x.lines ? { lines: x.lines.slice(0, 1) } : x), sharesNode(x), x.why ? el("div", { text: x.why }) : null, x.kind === "job" ? actedNode(x) : null,
        x.kind === "job" ? jobActs(x) : x.href ? goes(el("a", { class: "ccol-ai-go", href: x.href, text: "Open the list", "aria-label": "Open: " + x.name })) : null]);
    }
    box.appendChild(el("ol", { id: "ccol-ai-list" }, shown.map(itemLi)));
    if (all.length > shown.length) box.appendChild(wordBtn("Show all " + fmt(all.length), function () { A.all = true; repaint("#ccol-desk-h"); }, { id: "ccol-ai-all" }));
    if (parked.length) box.appendChild(deskSection("ccol-ai-park", "Done and parked: " + countOf(groups, "group", "groups") + " on " + countOf(parked.length, "job", "jobs"),
      function () { return el("ul", { class: "ccol-ai-jobs" }, parked.map(function (x) { return el("li", { "data-ai": x.id }, [el("div", { class: "ccol-ai-name", text: x.name }), parkedNode(x)]); })); }));
    if (L.unread) box.appendChild(el("p", { class: "ccol-src", text: fmt(L.unread) + (L.unread === 1 ? " number is" : " numbers are") + " TBA: not read yet." }));
    var owner = A.scope ? listBot(A.scope) : null, chat = owner ? "in the " + owner.area + " bot" : "into a Claude chat";
    box.appendChild(el("p", { class: "ccol-src", text: asOfWords() }));
    var acts = box.appendChild(el("div", { class: "ccol-ai-acts" }));
    acts.appendChild(wordBtn("Copy prompt", function () {
      A.prompt = true; A.said = "Select the prompt below and copy it.";
      var t = deskPrompt(L), clip = typeof navigator !== "undefined" && navigator.clipboard;
      repaint("#ccol-ai-copy");
      if (clip && clip.writeText) clip.writeText(t).then(function () { A.said = "Copied. Paste it " + chat + "."; if (state.desk === "assist" && state.ai === A) repaint("#ccol-ai-copy"); }, function () { /* the prompt shows below */ });
    }, { id: "ccol-ai-copy" }));
    var own = botLink(owner, function () { return deskPrompt(L); }, function (w) { A.prompt = true; A.said = w; if (state.desk === "assist" && state.ai === A) repaint("#ccol-ai-listbot"); }, "ccol-ai-listbot");
    if (own) acts.appendChild(own);
    if (A.prompt) {
      box.appendChild(el("p", { class: "ccol-src", role: "status", text: A.said }));
      box.appendChild(el("pre", { class: "ccol-prompt", id: "ccol-ai-prompt", tabindex: "0", role: "region", "aria-label": "The prompt", text: deskPrompt(L) }));
    }
    return box;
  }

  function arrangeDesk() {
    var L = layout(), box = el("div", { id: "ccol-arr" }), shown = shownLists().length;
    box.appendChild(el("p", { class: "ccol-src", text: "Saved in this browser only." }));
    function done(sel, said) { state.deskSaid = said; keepLayout(); repaint(sel); }
    function at(k, to) { return '[data-arr="' + k + ":" + to + '"]:not([disabled])'; }
    var ol = el("ol", { class: "ccol-arr" });
    L.order.forEach(function (k, i) {
      var hid = L.hidden.indexOf(k) >= 0, name = META[k].label;
      function move(to, verb) {
        var off = to < 0 || to >= L.order.length || to === i;
        return wordBtn(verb, function () {
          L.order.splice(i, 1); L.order.splice(to, 0, k);
          done(at(k, verb.toLowerCase()) + "," + at(k, verb === "Down" ? "up" : "down"), name + " is now " + (to + 1) + " of " + L.order.length + ".");
        }, { "data-arr": k + ":" + verb.toLowerCase(), "aria-label": verb + ": " + name, disabled: off ? "" : null });
      }
      ol.appendChild(el("li", { "data-arr-list": k }, [el("span", { class: "ccol-arr-n", text: name + (hid ? " (hidden)" : "") }), el("span", { class: "ccol-arr-b" }, [move(0, "Top"), move(i - 1, "Up"), move(i + 1, "Down"),
        wordBtn(hid ? "Show" : "Hide", function () { toggle(L.hidden, k); done(at(k, "hide"), name + (hid ? " shows again." : " is hidden.")); },
          { "data-arr": k + ":hide", "aria-label": (hid ? "Show: " : "Hide: ") + name, disabled: !hid && shown === 1 ? "" : null })])]));
    });
    box.appendChild(ol);
    box.appendChild(wordBtn("Reset arrangement", function () { L.order = TABS.slice(); L.hidden = []; done("#ccol-arr-reset", "The standard arrangement is back."); }, { id: "ccol-arr-reset", "aria-label": "Reset arrangement: the standard order, with every list showing" }));
    box.appendChild(el("p", { class: "ccol-src", role: "status", id: "ccol-arr-said", text: state.deskSaid || "" }));
    return box;
  }
  function closeDesk() { var from = state.desk; state.desk = ""; if (location.hash === "#commons/lists/assist") noteAddress(); repaint(from === "arrange" ? "#ccol-arrange" : "#ccol-ai-open"); }
  function deskPanel() {
    var ai = state.desk === "assist", aside = el("aside", { class: "ccol-side", id: "ccol-desk", "aria-labelledby": "ccol-desk-h" });
    aside.style.width = state.widths.side + "px";
    aside.style.flex = "0 1 " + state.widths.side + "px";
    aside.appendChild(el("div", { class: "ccol-side-h ccol-desk-top" }, [el("h3", { id: "ccol-desk-h", tabindex: "-1", text: deskTitle() }), wordBtn("Close", closeDesk, { id: "ccol-desk-close" })]));
    aside.appendChild(el("div", { class: "ccol-side-b" }, [ai ? assistDesk() : arrangeDesk()]));
    aside.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.preventDefault(); closeDesk(); } });
    return aside;
  }

  /* The sidebar's width: at least 280px, and 360px of the view is always left beside it. */
  function clampSide(w) {
    var room = state.host ? state.host.clientWidth : 0;
    return Math.max(280, Math.min(760, room ? room - 420 : 760, w));
  }
  function sideGripEl() {
    var sideGrip = el("div", { class: "ccol-sidegrip", role: "separator", "aria-orientation": "vertical", "aria-label": "Resize sidebar", tabindex: "0", title: "Drag to resize sidebar",
      "aria-valuemin": "280", "aria-valuemax": "760", "aria-valuenow": String(Math.round(state.widths.side)) });
    sideGrip.appendChild(el("i"));
    var sideDrag = null;
    sideGrip.addEventListener("pointerdown", function (e) {
      sideDrag = { x: e.clientX, w: state.widths.side };
      if (sideGrip.setPointerCapture) try { sideGrip.setPointerCapture(e.pointerId); } catch (err) { /* optional */ }
      e.preventDefault();
    });
    sideGrip.addEventListener("pointermove", function (e) {
      if (!sideDrag) return;
      state.widths.side = clampSide(sideDrag.w - (e.clientX - sideDrag.x));
      var aside = state.host.querySelector(".ccol-side");
      if (aside) { aside.style.width = state.widths.side + "px"; aside.style.flex = "0 1 " + state.widths.side + "px"; }
    });
    sideGrip.addEventListener("pointerup", function () { sideDrag = null; });
    sideGrip.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") state.widths.side = clampSide(state.widths.side + 24);
      if (e.key === "ArrowRight") state.widths.side = clampSide(state.widths.side - 24);
      paint();
    });
    return sideGrip;
  }
  function openList(key) {
    if (state.desk === "assist" && state.ai.scope) state.ai = { scope: cardOf(key), pillar: state.ai.pillar, who: state.ai.who, all: false, prompt: false, said: "" };   /* AI Assist follows the list */
    state.tab = key;
    state.query = state.words = state.job = "";
    state.statusFilter = "all";
    state.queueFilter = "all";
    state.college = "all";
    state.subject = "all";
    state.visible = PAGE;
    state.curateOpen = false;
    state.editing = null;
    if (state.sortCol === "subject" && !SUBJECT_COL[key]) state.sortCol = null;
    /* A read-only list has columns of its own, and no proposed title or status: a sort stays only where its column does. */
    if (META[key].readOnly ? state.sortCol !== "item" : /^(taught|credential|sure|stands|owner|held|at|n)$/.test(state.sortCol)) state.sortCol = null;
    setHash(key);
    if (bagFor(key).old) { bagFor(key).old = bagFor(key).ready = false; }
    if (session() && !bagFor(key).ready) loadTab(key, false).then(paint);
    else paint();
    var b = state.host && state.host.querySelector(INSIDE[key] ? '[data-part="' + key + '"]' : "#ccol-tab-" + key);
    if (b) b.focus();
  }

  /* A read that lands later draws the page again: what had the focus keeps it, its caret too, and a job or a list opened from the page lands on its
     heading, on the first screen: with the cards' numbers showing, the list stands far below them (the click-through, 2026-12-25). */
  function paint() {
    pathN = {};
    var on = document.activeElement, id = on && on.id && state.host && state.host.contains(on) ? on.id : "", caret = null;
    if (id) try { caret = on.selectionStart; } catch (e) { /* not a text box */ }
    var top = headTop();
    draw(); settleRows(); watchRows(); keepHead(top);
    var landed = !!state.land, to = state.land || id, n = to && (!document.activeElement || document.activeElement === document.body) ? document.getElementById(to) : null;
    if (!n || !state.host.contains(n)) return;
    state.land = "";
    n.focus({ preventScroll: true });
    if (landed) onScreen(n);
    if (caret != null && n.setSelectionRange) try { n.setSelectionRange(caret, caret); } catch (e) { /* not a text box */ }
  }
  /* A reader past the cards keeps the place: the list's heading stands after a drawing where it stood before it, whatever is above it now. */
  function headTop() {
    var h = document.getElementById("ccol-panel-h"), t = h && window.scrollY > 0 ? h.getBoundingClientRect().top : null;
    return t !== null && t < window.innerHeight / 2 ? t : null;
  }
  function keepHead(was) {
    var h = document.getElementById("ccol-panel-h"), off = was !== null && h ? h.getBoundingClientRect().top - was : 0;
    if (Math.abs(off) > 1) window.scrollBy(0, off);
  }
  /* A heading above the screen, or in its last quarter, moves to the top of it; one already in sight stays where it is. */
  function onScreen(n) {
    var r = n.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight * 0.75) window.scrollBy(0, r.top - 16);
  }
  /* A number or a link pressed while its address is already open changes no address, so it lands on its heading here, or on the open
     tab of the Collect bar. Every link this page draws to a view of its own goes through this. */
  function goes(a) {
    a.addEventListener("click", function (e) {
      if (a.getAttribute("href") !== location.hash || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      var tab = /^#commons\/bar(\/|$)/.test(location.hash) ? document.querySelector('#cmf-cview [role="tab"][aria-selected="true"]') : null;
      e.preventDefault();
      if (tab) { tab.focus(); return; }
      if (state.job) startJob(state.job);   /* its panel may have been closed since */
      state.land = state.job ? "ccol-desk-h" : "ccol-panel-h";
      paint();
    });
    return a;
  }
  /* The card's line above its list, for a phone or a tablet, where nothing hovers. */
  function forNode(tab) { return el("p", { class: "ccol-cap ccol-for", text: META[cardOf(tab)].mission || "" }); }
  /* What 100% means for the card this list stands for (Sam, 2026-12-02: on every card), in the words of kb/reference/commons_card_goals.json,
     which come with the Priority List. It is a method note, so it stands in the details, under About this list (Sam, 2026-12-29: "Put method
     notes behind a hover or the sidebar"). A list with no card of its own says nothing. */
  function goalNode(tab) {
    var card = LIST_CARD[cardOf(tab)], P = PRIO.data || {};
    var has = card && ((P.order_of_operations || {}).cards || []).concat(P.card_items || []).filter(function (c) { return c.card === card && c.goal; })[0];
    return el("div", { class: "ccol-long", id: "ccol-goal", hidden: has ? null : "" }, has ? [el("div", { class: "ccol-dt", text: "100% means" }), el("p", { class: "ccol-dd", text: has.goal })] : []);
  }
  /* What stands where the list would, for a visitor with no team phrase and no sign-in. */
  function lockNode() {
    if (window.CPL_TEAM_PHRASE && typeof CPL_TEAM_PHRASE.lockedBanner === "function") return CPL_TEAM_PHRASE.lockedBanner({
      what: "This list" });
    /* With no Unlock box beside it, the line says where the two keys are, in the words every other locked page uses. */
    return el("p", { "data-tp-locked": "", text: "This list is team only. Enter the team phrase, or sign in, at the top right of the page (Account on a phone)." });
  }
  /* The filters of a long list, one drop-down of tick boxes a kind. Its button says what is picked, each box its count; a kind with
     nothing to show has no drop-down. It stays open while a person ticks, and closes on Escape, on its button, or on a press outside. */
  function pickMenus(tab, bag) {
    var Q = QUEUES[tab], kinds = {}, order = [], on = picksOf(state.queueFilter);
    Q.list.forEach(function (f) {
      var n = bag.rows.filter(function (r) { return inQueue(tab, r, f.id); }).length, k = f.kind || Q.name;
      if (!n && on.indexOf(f.id) < 0) return;
      if (!kinds[k]) order.push(k);
      (kinds[k] = kinds[k] || []).push({ id: f.id, label: f.label, n: f.file && state.unmarked[tab] ? null : n });
    });
    function set(next, back) {
      state.queueFilter = next.length ? next.join("+") : "all";
      state.visible = PAGE;
      state.words = "";
      noteAddress();
      paint();
      var at = back && state.host && state.host.querySelector(back);
      if (at) at.focus();
    }
    var out = order.map(function (k, i) {
      var id = "ccol-menu-" + i, open = state.menu === k, mine = kinds[k].filter(function (f) { return on.indexOf(f.id) >= 0; });
      var btn = el("button", { type: "button", class: "ccol-menu-b", id: id + "-b", "aria-expanded": open ? "true" : "false", "aria-controls": id }, [el("span", { class: "ccol-menu-k", text: k + ": " }),
        mine.length ? mine[0].label + (mine.length > 1 ? " and " + (mine.length - 1) + " more" : "") : k === Q.name ? Q.all : "Any"]);
      function turn(to) { state.menu = to; paint(); var b = state.host.querySelector("#" + id + "-b"); if (b) b.focus(); }
      btn.addEventListener("click", function () { turn(open ? "" : k); });
      var box = el("div", { class: "ccol-menu" }, [btn]);
      if (open) {
        var list = el("div", { class: "ccol-menu-l", id: id, role: "group", "aria-label": k });
        kinds[k].forEach(function (f, j) {
          var tick = el("input", { type: "checkbox", id: id + "-" + j, "data-pick": f.id });
          tick.checked = on.indexOf(f.id) >= 0;
          tick.addEventListener("change", function () { set(tick.checked ? on.concat([f.id]) : on.filter(function (x) { return x !== f.id; }), "#" + id + "-" + j); });
          list.appendChild(el("label", { for: id + "-" + j }, [tick, el("span", { text: f.label }), el("span", { class: "ccol-menu-n", text: f.n == null ? "" : fmt(f.n) })]));
        });
        box.appendChild(list);
        box.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.stopPropagation(); turn(""); } });
        if (!state.menuShut) {
          state.menuShut = function (e) { if (state.menu && !(e.target.closest && e.target.closest(".ccol-menu"))) { state.menu = ""; paint(); } };
          document.addEventListener("click", state.menuShut);
        }
      }
      return box;
    });
    if (on.length) out.push(wordBtn("Clear filters", function () { state.menu = ""; set([], ".ccol-menu-b"); }, { id: "ccol-menu-clear" }));
    return out;
  }
  function draw() {
    var host = state.host;
    if (!host) return;
    ensureCss();
    host.textContent = "";
    var root = el("div", { class: "ccol", "data-ccol-root": "1" });
    host.appendChild(root);
    var tab = state.tab;
    var meta = META[tab];
    var bag = bagFor(tab);
    root.appendChild(deskHead(tab));
    root.appendChild(phaseBar());
    var frame = el("div", { class: "ccol-frame" }), main = el("div", { class: "ccol-main" });
    root.appendChild(frame);
    frame.appendChild(main);
    main.appendChild(listCards(tab));
    main.appendChild(whyNode());
    var panel = el("div", { id: "ccol-panel", role: "region", "aria-labelledby": "ccol-panel-h" });
    main.appendChild(panel);
    if (!session()) {
      panel.appendChild(el("div", { class: "ccol-panel-top" }, [el("h3", { id: "ccol-panel-h", tabindex: "-1", text: partLabel(tab) })]));
      panel.appendChild(forNode(tab));
      panel.appendChild(lockNode());
      if (state.desk) { frame.appendChild(sideGripEl()); frame.appendChild(deskPanel()); }
      return;
    }
    panel.appendChild(el("div", { class: "ccol-panel-top" }, [el("h3", { id: "ccol-panel-h", tabindex: "-1", text: partLabel(tab) })]));
    var parts = [cardOf(tab)].concat(Object.keys(INSIDE).filter(function (k) { return INSIDE[k] === cardOf(tab); }));
    if (parts.length > 1) panel.appendChild(el("div", { class: "ccol-parts", role: "group", "aria-label": "Lists in " + META[cardOf(tab)].label }, parts.map(function (k) {
      var b = el("button", { type: "button", class: "ccol-word", "data-part": k, "aria-pressed": k === tab ? "true" : "false" }, perRow(k) ? [partLabel(k)] : [partLabel(k) + " (", el("span", { text: tabCount(k) }), ")"]);
      b.addEventListener("click", function () { openList(k); var n = state.host.querySelector('[data-part="' + k + '"]'); if (n) n.focus(); });
      return b;
    })));
    if (meta.caption) panel.appendChild(el("p", { class: "ccol-cap" }, [glossaryNode(asOfDay(bag.asOf) + meta.caption + waitingWords(bag.waiting))]));
    if (perRow(tab)) panel.appendChild(el("p", { class: "ccol-cap", text: "One row per " + meta.read.slice(0, -1) + ", so a statement can repeat." }));
    panel.appendChild(forNode(tab));
    if (bag.error || !bag.ready && !bag.loading) {
      panel.appendChild(el("div", { class: "ccol-err" }, [el("span", { role: "status", text: bag.error || "This list has not loaded." }), " ",
        wordBtn("Try again", function () { loadTab(tab, false).then(function () { if (state.tab === tab) paint(); }); paint(); }, { id: "ccol-again" })]));
    }
    if (bag.ready && filterUnread(tab)) panel.appendChild(el("p", { class: "ccol-err", role: "status", text: "This filter could not be read. Reload to try again." }));
    if (tab === "credentials" && state.aseError) panel.appendChild(el("p", { class: "ccol-err", role: "status", text: state.aseError }));
    if (tab === "credentials" && state.partnerError) panel.appendChild(el("p", { class: "ccol-err", role: "status", text: state.partnerError }));
    if (tab === "exhibits" && state.exhibitErr) panel.appendChild(el("p", { class: "ccol-err", role: "status", text: state.exhibitErr }));
    if (!bag.ready && bag.loading) panel.appendChild(el("p", { class: "ccol-cap", text: "Reading this list…" }));

    var rowsAll = shownRows();
    var counts = statusCounts(bag.rows);
    if (tab === "courses") {
      var need = rowsAll.slice(0, state.visible).filter(function (r) { return !r._enriched; });
      if (need.length) {
        need.forEach(function (r) { r._enriched = true; });
        enrichCourses(need).then(function () { if (state.tab === "courses" && state.host) paint(); });
      }
    }
    var tools = el("div", { class: "ccol-tools" });
    var find = el("input", { class: "ccol-find", type: "search", value: state.query, "aria-label": "Find in " + partLabel(tab), placeholder: meta.find || ("Find in " + partLabel(tab).replace(/\b[A-Z][a-z]+\b/g, function (x) { return x.toLowerCase(); })) });
    find.addEventListener("input", function () {
      state.query = find.value;
      state.words = "";
      state.visible = PAGE;
      var pos = find.selectionStart;
      var refocus = function () {
        var again = state.host && state.host.querySelector(".ccol-find");
        if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (e) { /* the box may not support a caret */ } }
      };
      if (SERVER[tab]) loadTab(tab, false).then(function () { paint(); refocus(); });
      else { paint(); refocus(); }
    });
    tools.appendChild(find);
    // A list that has not been read has no count: "All (0)" said that nothing was there (Sam's picture of the PLOs, 2026-12-29).
    var held = bag.ready && !bag.error;
    function statusBtn(id, label, n) {
      var b = el("button", { type: "button", class: "ccol-word", "aria-pressed": state.statusFilter === id ? "true" : "false", text: label + (n == null || !held ? "" : " (" + fmt(n) + ")") });
      b.addEventListener("click", function () { state.statusFilter = id; state.visible = PAGE; paint(); });
      tools.appendChild(b);
    }
    if (!meta.readOnly) statusBtn("all", "All", bag.total != null ? bag.total : bag.rows.length);
    if (counts.Curated) statusBtn("Curated", "Curated", counts.Curated);
    if (!meta.readOnly && counts["Not curated"] || state.statusFilter === "Not curated") statusBtn("Not curated", "Not curated", counts["Not curated"]);
    if (QUEUES[tab] && QUEUES[tab].menus) pickMenus(tab, bag).forEach(function (m) { tools.appendChild(m); });
    else if (QUEUES[tab]) {
      var Q = QUEUES[tab];
      var qCounts = {};
      Q.list.forEach(function (f) { qCounts[f.id] = 0; });
      bag.rows.forEach(function (r) {
        Q.list.forEach(function (f) { if (inQueue(tab, r, f.id)) qCounts[f.id] += 1; });
      });
      var qrow = el("div", { class: "ccol-tools", role: "group", "aria-label": Q.name });
      function qBtn(id, label, n) {
        var b = el("button", { type: "button", class: "ccol-word", "aria-pressed": state.queueFilter === id ? "true" : "false", text: label + (n == null || !held ? "" : " (" + fmt(n) + ")") });
        b.addEventListener("click", function () {
          state.queueFilter = tab === "credentials" && state.queueFilter === id ? "all" : id;
          state.visible = PAGE;
          state.words = "";
          noteAddress();
          paint();
        });
        qrow.appendChild(b);
      }
      if (tab === "credentials") qrow = tools;
      else qBtn("all", Q.all, bag.rows.filter(function (r) { return inQueue(tab, r, "all"); }).length);
      var kinds = {}, main = qrow;
      Q.list.forEach(function (f) {
        qrow = f.kind ? kinds[f.kind] || (kinds[f.kind] = el("div", { class: "ccol-tools", role: "group", "aria-label": f.kind }, [el("span", { class: "ccol-cap", text: f.kind + ":" })])) : main;
        if (qCounts[f.id] || state.queueFilter === f.id) qBtn(f.id, f.label, f.file && state.unmarked[tab] ? null : qCounts[f.id]);
      });
      qrow = main;
      var one = queueOf(tab, state.queueFilter), ofIt = one ? bag.rows.filter(function (r) { return one.is(r, one.v); }) : [];
      if (one) qBtn(state.queueFilter, ofIt[0] ? one.label(ofIt[0]) : one.words, ofIt.length);
    }
    var queue = uncurated(SERVER[tab] ? bag.rows : rowsAll);
    var cur = el("button", { type: "button", class: "ccol-curate", text: state.curateOpen && !state.desk ? "Close Curate" : "Curate" + (held ? " (" + fmt(queue.length) + ")" : "") });
    cur.addEventListener("click", function () { state.curateOpen = !(state.curateOpen && !state.desk); state.desk = ""; paint(); });
    if (!meta.readOnly && !pastOnly(tab)) tools.appendChild(cur);   /* nothing to curate among past names */
    /* Beside Curate, a button like it and outlined, for Curate is the one filled step (Sam, 2026-12-29). */
    var assistBtn = el("button", { type: "button", class: "ccol-assist ccol-second", "data-assist": cardOf(tab), text: "AI Assist", "aria-label": "AI Assist for this list" });
    assistBtn.addEventListener("click", function () { openAssist(cardOf(tab)); });
    if (!pastOnly(tab)) tools.appendChild(assistBtn);
    if (state.job) panel.appendChild(jobLine(rowsAll));
    if (state.job) { var jt = jobTableNode(); if (jt) panel.appendChild(jt); }
    panel.appendChild(tools);
    if (qrow && qrow !== tools) panel.appendChild(qrow);
    Object.keys(kinds || {}).forEach(function (k) { if (kinds[k].querySelector("button")) panel.appendChild(kinds[k]); });

    if (FILTERS[tab]) {
      var filters = el("div", { class: "ccol-tools" });
      var col = el("select", { "aria-label": "Filter by college" });
      col.appendChild(el("option", { value: "all", text: "All colleges" + (state.colleges && state.colleges.length ? " (" + state.colleges.length + ")" : "") }));
      (state.colleges || []).forEach(function (c) { col.appendChild(el("option", { value: c, text: c })); });
      col.value = state.college;
      col.addEventListener("change", function () { state.college = col.value; state.visible = PAGE; loadTab(tab, false).then(paint); });
      filters.appendChild(el("label", { text: "College " }, [col]));
      var sub = el("select", { "aria-label": "Filter by subject" });
      sub.appendChild(el("option", { value: "all", text: "All subjects" }));
      (state.subjCodes || []).forEach(function (c) { sub.appendChild(el("option", { value: c, text: c })); });
      sub.value = state.subject;
      sub.addEventListener("change", function () { state.subject = sub.value; state.visible = PAGE; loadTab(tab, false).then(paint); });
      filters.appendChild(el("label", { text: "Subject " }, [sub]));
      if (state.college !== "all" || state.subject !== "all") {
        var clear = el("button", { type: "button", class: "ccol-word", text: "Clear filters" });
        clear.addEventListener("click", function () { state.college = "all"; state.subject = "all"; state.visible = PAGE; loadTab(tab, false).then(paint); });
        filters.appendChild(clear);
      }
      panel.appendChild(filters);
    }

    var note = el("div", { class: "ccol-note" });
    var shown = rowsAll.slice(0, state.visible);
    if (held) note.appendChild(el("span", { text: "Showing " + fmt(shown.length) + " of " + fmt(rowsAll.length) + " loaded" + (bag.total == null ? "" : perRow(tab) ? ", " + readFrom(tab, bag.total) : bag.total > rowsAll.length ? ", " + fmt(bag.total) + " in all" : "") + "." }));
    if (state.sortCol) {
      var clearSort = el("button", { type: "button", class: "ccol-word", text: "Clear sort" });
      clearSort.addEventListener("click", function () { state.sortCol = null; state.sortDir = 1; paint(); });
      note.appendChild(clearSort);
    }
    var wrap = el("button", { type: "button", class: "ccol-word", "aria-pressed": state.wrap ? "true" : "false", text: "Wrap text" });
    wrap.addEventListener("click", function () { state.wrap = !state.wrap; paint(); });
    note.appendChild(wrap);
    /* The rows as they are filtered and sorted, in the columns on show (Sam, 2026-12-26, kept from the old Exhibits list). */
    if (rowsAll.length) {
      var sheet = el("button", { type: "button", class: "ccol-word", id: "ccol-download", text: "Download CSV (" + fmt(rowsAll.length) + ")" }), got = el("span", { role: "status" });
      sheet.addEventListener("click", function () {
        got.textContent = saveSheet("college-collections-" + tab.replace(/_/g, "-"), sheetHeads(hr), rowsAll.map(function (r) { return sheetCells(rowTr(r)); }));
      });
      note.appendChild(sheet); note.appendChild(got);
      if (tab === "exhibits" && !pastOnly(tab)) note.appendChild(el("a", { class: "ccol-word", id: "ccol-replace", href: "#commons/lists/exhibits/job/replace", text: "Find and replace" }));
    }
    if (tab === "exhibits") state.listed = rowsAll.filter(function (r) { return !r.pending; }).map(function (r) { return r.title; });
    var cols = el("span", { class: "ccol-cols", role: "group", "aria-label": "Columns" });
    if (hideableCols(tab).length) cols.appendChild(el("span", { text: "Columns:" }));
    hideableCols(tab).forEach(function (col) {
      if (pastOnly(tab) && col === "subject") return;   /* a past name has none */
      var off = colHidden(tab, col);
      var label = (col === "subject" && !FILTERS[tab]) ? "Common subject" : pastOnly(tab) && col === "proposed" ? "Name in use today" : COL_LABEL[col];
      var b = el("button", { type: "button", class: "ccol-word", text: (off ? "Show " : "Hide ") + label });
      b.addEventListener("click", function () {
        state.hidden[tab] = state.hidden[tab] || {};
        state.hidden[tab][col] = !off;
        paint();
      });
      cols.appendChild(b);
    });
    note.appendChild(cols);
    if (tab === "exhibits" && picksOf(state.queueFilter).indexOf("renamed") >= 0) panel.appendChild(el("p", { class: "ccol-cap", id: "ccol-past", text: PAST_WORDS }));
    panel.appendChild(note);

    var split = el("div", { class: "ccol-split" });
    var scroller = el("div", { class: "ccol-scroller", tabindex: "0", role: "region", "aria-label": partLabel(tab) + " table" });
    scroller.addEventListener("scroll", function () {
      if (scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight > 120) return;
      more();
    });
    var table = el("table", { class: "ccol-table " + (state.wrap ? "ccol-wrap" : "ccol-nowrap") });
    var colg = el("colgroup");
    var showSubject = SUBJECT_COL[tab] && !colHidden(tab, "subject") && !pastOnly(tab);
    var showProposed = !meta.readOnly && !colHidden(tab, "proposed");
    var showStatus = !meta.readOnly && !colHidden(tab, "status");
    function px(w) { return typeof w === "number" ? w + "px" : w; }
    /* The mappers list has four columns: its shares used to add up to 110%, which left its Status none. */
    var itemDefault = tab === "ppm" ? "34%" : tab === "exhibits" ? (showSubject ? "37%" : "40%") : OUTCOME[tab] ? (meta.uses ? "84%" : "80%") : meta.readOnly ? "39%" : showProposed ? (SUBJECT_COL[tab] ? "38%" : "44%") : (showSubject ? "60%" : "75%");
    colg.appendChild(el("col", state.widths.item || !(state.widths.status || state.widths.sure) ? { style: "width:" + px(state.widths.item || itemDefault) } : {}));
    if (showStatus) colg.appendChild(el("col", { style: "width:" + px(state.widths.status || "20%") }));
    if (showSubject) colg.appendChild(el("col", { style: "width:" + px(state.widths.subject || (tab === "exhibits" ? "23%" : OUTCOME[tab] ? "20%" : "18%")) }));
    var showUses = !!meta.uses && !perRow(tab);
    if (showUses) colg.appendChild(el("col", { style: "width:" + px(state.widths.n || "16%") }));
    if (tab === "ppm") colg.appendChild(el("col", { style: "width:20%" }));
    if (tab === "connections") {
      colg.appendChild(el("col", { style: "width:" + px(state.widths.stands || "20%") }));
      colg.appendChild(el("col", state.widths.owner ? { style: "width:" + px(state.widths.owner) } : {}));
    }
    if (tab === "offerings") {
      colg.appendChild(el("col", { style: "width:" + px(state.widths.sure || "14%") }));
      colg.appendChild(el("col", { style: "width:" + px(state.widths.taught || "19%") }));
      colg.appendChild(el("col", state.widths.credential ? { style: "width:" + px(state.widths.credential) } : {}));
    }
    if (tab === "local_codes") [["sure", "16%"], ["stands", "27%"]].forEach(function (w) { colg.appendChild(el("col", { style: "width:" + px(state.widths[w[0]] || w[1]) })); });
    if (tab === "local_codes") colg.appendChild(el("col", state.widths.n ? { style: "width:" + px(state.widths.n) } : {}));
    if (tab === "noncredit_titles") [["stands", "42%"], ["at", "17%"]].forEach(function (w) { colg.appendChild(el("col", { style: "width:" + px(state.widths[w[0]] || w[1]) })); });
    if (tab === "held_codes") ["held", "at"].forEach(function (k) { colg.appendChild(el("col", { style: "width:" + px(state.widths[k] || "18%") })); });
    if (showProposed) colg.appendChild(el("col", state.widths.proposed ? { style: "width:" + px(state.widths.proposed) } : {}));
    table.appendChild(colg);
    var thead = el("thead");
    var hr = el("tr");
    function th(cls, col, label, left) {
      var cell = el("th", { scope: "col", class: cls || "", "aria-sort": state.sortCol !== col ? "none" : (state.sortDir === 1) === !NUMBER_COL[col] ? "ascending" : "descending" });
      var wrapH = el("div", { style: "position:relative;padding-right:12px" });
      wrapH.appendChild(headerBtn(col, label));
      wrapH.appendChild(grip(col, { sure: "Confidence", stands: "Status", owner: "Owner", n: label }[col] || ""));
      cell.appendChild(wrapH);
      return cell;
    }
    hr.appendChild(th("ccol-item", "item", "Item"));
    if (showStatus) hr.appendChild(th("", "status", "Status"));
    if (showSubject) hr.appendChild(th("", "subject", FILTERS[tab] ? "Subject" : "Common subject"));
    if (tab === "ppm") {
      var ep = el("th", { scope: "col", text: "" });
      ep.appendChild(glossaryNode("Entry point"));
      hr.appendChild(ep);
    }
    if (tab === "connections") {
      hr.appendChild(th("", "stands", "Status"));
      hr.appendChild(th("", "owner", "Owner"));
    }
    if (tab === "offerings") {
      hr.appendChild(th("", "sure", "Confidence"));
      hr.appendChild(th("", "taught", "Taught by"));
      hr.appendChild(th("", "credential", "Credential"));
    }
    if (tab === "local_codes") { hr.appendChild(th("", "sure", "Confidence")); hr.appendChild(th("", "stands", "Common subject")); hr.appendChild(th("", "n", "Courses")); }
    if (tab === "noncredit_titles") { hr.appendChild(th("", "stands", "Common subject")); hr.appendChild(th("", "at", "Programs")); }
    if (tab === "held_codes") { hr.appendChild(th("", "held", "Courses held")); hr.appendChild(th("", "at", "Colleges")); }
    if (showUses) hr.appendChild(th("", "n", meta.uses));
    if (showProposed) hr.appendChild(th("", "proposed", pastOnly(tab) ? "Name in use today" : "Proposed title"));
    thead.appendChild(hr);
    table.appendChild(thead);
    var tb = el("tbody");
    function rowTr(r) {
      var k = rowKey(tab, r);
      var active = state.picked[tab] === k;
      var tr = el("tr", { "aria-current": active ? "true" : false });
      tr.addEventListener("click", function () { pick(r); });
      var td = el("td", { class: "ccol-left" });
      var btn = el("button", { type: "button", class: "ccol-item-btn", text: rowTitle(tab, r) });
      btn.addEventListener("click", function (e) { e.stopPropagation(); pick(r); });
      /* The chips stand beside the title where both fit and drop under it where they do not, so a narrow column never hides one. */
      td.appendChild(tab === "exhibits" && pathsOf(r).length ? el("div", { class: "ccol-tagged" }, [btn, pathChips(r)]) : btn);
      if (r.code && (tab === "courses" || tab === "credentials")) td.appendChild(el("span", { class: "ccol-code", text: r.code }));
      if (tab === "credentials" && r.taught) td.appendChild(el("span", { class: "ccol-code", text: fmt(r.taught.length) + (r.taught.length === 1 ? " program" : " programs") }));
      if (!SUBJECT_COL[tab] && r.also) td.appendChild(el("span", { class: "ccol-code", text: "Also: " + r.also }));
      if (FILTERS[tab] && (r.college || r.code)) td.appendChild(el("span", { class: "ccol-code", text: [r.college, r.code].filter(Boolean).join(" · ") }));
      if (tab === "offerings") td.appendChild(el("span", { class: "ccol-code", text: [r.school, r.county ? r.county + " County" : ""].filter(Boolean).join(" · ") }));
      tr.appendChild(td);
      if (showStatus) tr.appendChild(el("td", { class: "ccol-center", text: rowStatus(tab, r) }));
      if (tab === "connections") {
        tr.appendChild(el("td", { class: "ccol-left", text: r.stands }));
        tr.appendChild(el("td", { class: "ccol-left", text: r.owner }));
      }
      if (tab === "offerings") {
        tr.appendChild(el("td", { class: "ccol-center" }, [r.sure == null ? "—" : bar100(r.sure, r.credential)]));
        tr.appendChild(el("td", { class: "ccol-left", text: r.taughtBy }));
        tr.appendChild(el("td", { class: "ccol-left", text: r.credential || "None yet" }));
      }
      if (tab === "local_codes") {
        td.appendChild(el("span", { class: "ccol-code ccol-under", text: r.college }));
        tr.appendChild(el("td", { class: "ccol-center" }, [r.sure == null ? "—" : bar100(r.sure, r.stands)]));
        tr.appendChild(el("td", { class: "ccol-left" }, [r.stands, r.open && r.common ? el("span", { class: "ccol-code ccol-under", text: "Not curated" }) : null]));
        tr.appendChild(el("td", { class: "ccol-center", text: fmt(r.n) }));
      }
      if (tab === "noncredit_titles") { tr.appendChild(el("td", { class: "ccol-left", text: r.stands })); tr.appendChild(el("td", { class: "ccol-center", text: fmt(r.at) })); }
      if (tab === "held_codes") [r.held, r.at].forEach(function (n) { tr.appendChild(el("td", { class: "ccol-center", text: fmt(n) })); });
      if (showSubject) tr.appendChild(el("td", { class: "ccol-center", text: commonSubject(tab, r) }));
      if (tab === "ppm") {
        var linkTd = el("td");
        if (r.entryUrl) {
          var a = el("a", { href: r.entryUrl, target: "_blank", rel: "noopener noreferrer", text: entryLabel(r.entryUrl) });
          a.setAttribute("aria-label", entryLabel(r.entryUrl) + ", opens in a new tab");
          a.addEventListener("click", function (e) { e.stopPropagation(); });
          linkTd.appendChild(a);
        } else linkTd.textContent = "—";
        tr.appendChild(linkTd);
      }
      if (showUses) tr.appendChild(el("td", { class: "ccol-center" }, [countBtn(r)]));
      if (showProposed) tr.appendChild(el("td", { class: "ccol-left", text: rowProposed(tab, r) || "—" }));
      return tr;
    }
    shown.forEach(function (r) { tb.appendChild(rowTr(r)); });
    table.appendChild(tb);
    scroller.appendChild(table);
    var remaining = rowsAll.length - shown.length;
    if (held && (remaining > 0 || SERVER[tab] && !bag.done)) {
      var moreWrap = el("div", { class: "ccol-more" });
      var moreBtn = el("button", { type: "button", class: "ccol-act ccol-quiet", text: bag.loading ? "Loading…" : "Load " + PAGE + " more" });
      moreBtn.addEventListener("click", function () { more(); });
      moreWrap.appendChild(moreBtn);
      scroller.appendChild(moreWrap);
    }
    if (!shown.length && bag.ready && !bag.error) scroller.appendChild(el("p", { class: "ccol-cap", text: "No rows match. Clear the find box or a filter." }));
    split.appendChild(scroller);

    /* AI Assist and Arrange lists take the sidebar's place beside the whole page; one sidebar at a time. */
    if (state.desk) {
      frame.appendChild(sideGripEl());
      frame.appendChild(deskPanel());
    } else {
      split.appendChild(sideGripEl());
      split.appendChild(sidebar(tab, meta, shown, queue));
    }
    panel.appendChild(split);

    panel.appendChild(el("h3", { text: "COBI Collections (current status)" }));
    var sum = el("table", { class: "ccol-sum" });
    var sh = el("thead");
    var shr = el("tr");
    var sumCols = el("colgroup");
    ["List", "In COBI", "Official list", "Source"].forEach(function (h, i) {
      var w = state.widths["sum" + i];
      sumCols.appendChild(el("col", w || i < 3 ? { style: "width:" + px(w || ["20%", "16%", "24%"][i]) } : {}));
      shr.appendChild(el("th", { scope: "col" }, [el("div", { style: "position:relative;padding-right:12px" }, [el("span", { text: h }), grip("sum" + i, h)])]));
    });
    sum.appendChild(sumCols);
    sh.appendChild(shr);
    sum.appendChild(sh);
    var sb = el("tbody");
    LISTS.forEach(function (key) {
      var b = bagFor(key);
      var m = META[key];
      var count = b.inList != null ? fmt(b.inList) : b.total != null ? (perRow(key) ? readFrom(key, b.total) : fmt(b.total)) : onFile(key) != null ? fmt(onFile(key)) : (b.ready ? fmt(b.rows.length) : "Not loaded");
      var tr = el("tr");
      tr.appendChild(el("th", { scope: "row", text: m.label }));
      tr.appendChild(el("td", { text: count }));
      tr.appendChild(el("td", { text: m.canonical }));
      tr.appendChild(el("td", { text: m.source }));
      sb.appendChild(tr);
    });
    sum.appendChild(sb);
    var region = el("div", { role: "region", "aria-label": "COBI Collections current status", class: "ccol-sumwrap", tabindex: "0" });
    region.appendChild(sum);
    panel.appendChild(region);
    paintTip();
  }

  function more() {
    var tab = state.tab;
    var bag = bagFor(tab);
    var all = shownRows();
    if (state.visible < all.length) { state.visible += PAGE; paint(); return; }
    if (SERVER[tab] && !bag.done && !bag.loading) {
      state.visible += PAGE;
      loadTab(tab, true).then(paint);
    }
  }
  function pick(row) {
    state.picked[state.tab] = rowKey(state.tab, row);
    state.curateOpen = false;
    state.desk = "";   /* the row's Details take the sidebar */
    ensureCourseNarrative(row);
    paint();
  }
  /* A Curate card's top row: its number (and hold) on the left, AI Assist as the card's first control (Sam,
     2026-12-22). The button runs startAssist exactly as the old word did. */
  function cardTop(card, srcText, tab, r, queue, withAssist) {
    var top = el("div", { class: "ccol-card-top" });
    top.appendChild(el("div", { class: "ccol-src", text: srcText }));
    if (withAssist) {
      var ai = el("button", { type: "button", class: "ccol-assist", text: "AI Assist" });
      ai.addEventListener("click", function () { startAssist(tab, r, queue); });
      top.appendChild(ai);
    }
    card.appendChild(top);
  }
  /* Curate for a tab with an adapter: every press is a save. Confirm keeps the item as it stands; a cleaned-up
     title or a code only goes in through Edit, saved when the person presses Save (plan section 3a). */
  function curateDurable(tab, A, batch, queue, body) {
    var signed = saver().standing() === "signed_in";
    if (!signed) body.appendChild(signInBlock());
    if (!batch.length) { body.appendChild(el("p", { class: "ccol-empty", text: "Everything loaded in this list is curated." })); return; }
    var bar = el("div", { class: "ccol-tools" });
    bar.appendChild(el("span", { text: "Next " + batch.length + " of " + queue.length + " to curate" }));
    var confirmable = batch.filter(function (r) { return bulkOk(A, r) && !state.held[rowKey(tab, r)]; });
    if (signed && confirmable.length) {
      var all = el("button", { type: "button", class: "ccol-act", text: A.confirmAllLabel ? A.confirmAllLabel(confirmable.length) : "Confirm " + confirmable.length + " as is" });
      all.addEventListener("click", function () { act(tab, confirmable, "confirm"); });
      bar.appendChild(all);
    }
    body.appendChild(bar);
    if (A.settle && state.readOff[tab] === "failed") body.appendChild(el("p", { class: "ccol-err", role: "status", text: exhStop({ pending: {} }) }));
    batch.forEach(function (r, idx) {
      var rk = rowKey(tab, r), may = savesRow(tab, r);
      var card = el("div", { class: "ccol-card", "data-ccol-card": rk });
      cardTop(card, "#" + (idx + 1) + (state.held[rk] ? " · held: " + state.held[rk] : ""), tab, r, queue,
              (signed || !may) && state.editing !== rk && state.editingNote !== rk);
      card.appendChild(el("div", { text: esc(r.title) + (esc(r.code) && tab === "subjects" ? " · " + esc(r.code) : "") }));
      if (r.pending) waitingLines(r).forEach(function (n) { card.appendChild(n); });
      if (!may) card.appendChild(el("p", { class: "ccol-cap", text: A.confirm(r).error }));
      else if (signed && state.editing === rk) {
        var input = el("input", { class: "ccol-find", value: state.draft, "aria-label": A.editLabel });
        input.addEventListener("input", function () { state.draft = input.value; });
        card.appendChild(input);
        var second2 = A.secondLabel ? A.secondLabel(r) : "";
        if (second2) {
          var second = el("input", { class: "ccol-find", value: state.draft2, "aria-label": second2 });
          second.addEventListener("input", function () { state.draft2 = second.value; });
          card.appendChild(second);
        }
        var save = el("button", { type: "button", class: "ccol-act", text: "Save" });
        save.addEventListener("click", function () { act(tab, [r], "edit", state.draft, second2 ? state.draft2 : null); });
        var cancel = el("button", { type: "button", class: "ccol-act ccol-quiet", text: "Cancel" });
        cancel.addEventListener("click", function () { state.editing = null; paint(); });
        card.appendChild(save);
        card.appendChild(cancel);
      } else if (signed && state.editingNote === rk) {
        var nIn = el("input", { class: "ccol-find", value: state.draftNote || "", "aria-label": "Note" });
        nIn.addEventListener("input", function () { state.draftNote = nIn.value; });
        card.appendChild(nIn);
        var nSave = el("button", { type: "button", class: "ccol-act", text: "Save note" });
        nSave.addEventListener("click", function () { act(tab, [r], "note", state.draftNote); });
        var nCancel = el("button", { type: "button", class: "ccol-act ccol-quiet", text: "Cancel" });
        nCancel.addEventListener("click", function () { state.editingNote = null; paint(); });
        card.appendChild(nSave);
        card.appendChild(nCancel);
      } else if (signed) {
        var ok = el("button", { type: "button", class: "ccol-act", text: A.confirmLabel || "Confirm as is" });
        if (A.confirm(r).error || state.busy[rk]) ok.disabled = true;
        ok.addEventListener("click", function () { act(tab, [r], "confirm"); });
        var edit = el("button", { type: "button", class: "ccol-act ccol-quiet", text: "Edit" });
        edit.addEventListener("click", function () { state.editing = rk; state.draft = A.editValue(r); state.draft2 = A.secondValue ? A.secondValue(r) : ""; paint(); });
        card.appendChild(ok);
        card.appendChild(edit);
        if (typeof A.aside === "function") {
          var asideBtn = el("button", { type: "button", class: "ccol-word", text: A.asideLabel || "Not a topic" });
          asideBtn.addEventListener("click", function () { act(tab, [r], "aside"); });
          card.appendChild(asideBtn);
        }
        if (tab === "crs" && typeof A.flag === "function") {
          var flagged = !!r.flagged;
          var flagBtn = el("button", { type: "button", class: "ccol-word", text: flagged ? "Clear flag" : "Flag" });
          flagBtn.addEventListener("click", function () { act(tab, [r], "flag", flagged ? "" : "on"); });
          card.appendChild(flagBtn);
        }
        if (tab === "subjects" && typeof A.note === "function") {
          var noteBtn = el("button", { type: "button", class: "ccol-act ccol-quiet", text: "Note" });
          noteBtn.addEventListener("click", function () { state.editingNote = rk; state.draftNote = esc(r.note); paint(); });
          card.appendChild(noteBtn);
        }
        if (state.held[rk]) {
          var back = el("button", { type: "button", class: "ccol-word", text: "Take back hold" });
          back.addEventListener("click", function () { takeHold(tab, r); });
          card.appendChild(back);
        } else {
          var hold = el("button", { type: "button", class: "ccol-word", text: "Hold" });
          hold.addEventListener("click", function () {
            var note = typeof window.prompt === "function" ? window.prompt("Reason for holding it (optional)", "") : "";
            if (note === null) return;
            act(tab, [r], "hold", note || "held");
          });
          card.appendChild(hold);
        }
      }
      if (state.msg[rk]) card.appendChild(el("p", { class: "ccol-cap", role: "status", text: state.msg[rk] }));
      body.appendChild(card);
    });
  }
  /* What a waiting exhibit card shows beside its title: the proposal and why it waits, before any press. */
  function waitingLines(r) {
    var p = r.pending, iss = exhIssuer(p.proposed, p.issuer);
    return [el("p", { class: "ccol-dd", text: p.proposed ? "Proposed: " + p.proposed + (iss ? " · " + iss : "") : "No title is proposed." }),
      el("p", { class: "ccol-cap", text: cleanDetail(r.statusRaw) + "." + (p.needsName ? " No issuer page on file names it yet." : "") })];
  }
  function refusalText(res) {
    var r = res && res.reason;
    if (r === "signed_out" || r === "phrase_only") return saver().SIGN_IN_TEXT;
    if (r === "lapsed") return "Your sign-in ended. Sign in again, then press it once more. Nothing was saved.";
    if (r === "nothing_of_yours") return "There was no save of yours to take back.";
    if (r === "empty") return "Nothing to save.";
    return "Not saved. The server did not accept it, so nothing changed.";
  }
  /* What a saved press changes on the page at once; the next load reads it back from the live rows. */
  function markSaved(tab, row, kind, plan, note) {
    var rk = rowKey(tab, row);
    if (kind === "hold") { state.held[rk] = note || "held"; return; }
    if (kind === "flag") {
      row.flagged = !!(plan.put && plan.put[0] && plan.put[0].value);
      if (row.queues) row.queues.flagged = !!row.flagged;
      return;
    }
    if (tab === "subjects" && kind === "note") { row.note = plan.shown; return; }
    delete state.held[rk];
    if (tab === "subjects") { row.code = row.primary = plan.shown; row.statusRaw = "Settled, confirmed by a person"; }
    else state.curated[rk] = plan.shown;
    if (row.pending) row.queues = {};
    if (tab === "crs" && row.cr && (kind === "confirm" || kind === "edit" || kind === "aside")) {
      row.cr.decision = kind === "aside" ? "not_a_topic" : "confirmed";
      row.statusRaw = kind === "aside" ? "Not a topic" : "Confirmed by reviewer";
      if (plan.decide && plan.decide[0]) {
        row.members = plan.decide[0].members;
        row.excluded = plan.decide[0].excluded;
        row.cr.members = plan.decide[0].members;
        row.cr.excluded = plan.decide[0].excluded;
      }
      if (row.queues) {
        row.queues.todo = false;
        row.queues.suggested = false;
        row.queues.open = false;
        row.queues.names = false;
        row.queues.done = true;
      }
    }
  }
  function withHoldCleared(tab, row, plan) {
    var a = adapterFor(tab);
    if (!state.held[rowKey(tab, row)]) return plan;
    return Object.assign({}, plan, { put: (plan.put || []).concat([{ course_id: a.holdKey ? a.holdKey(row) : a.key(row), field: "list_hold", value: "" }]) });
  }
  function sendPlans(tab, plans) {
    var S = saver(), puts = [], decides = [];
    plans.forEach(function (p) { puts = puts.concat(p.put || []); decides = decides.concat(p.decide || []); });
    var jobs = [];
    if (puts.length) jobs.push(S.put(puts));
    if (decides.length) jobs.push(S.decide("cr_reference_decisions", decides));
    return Promise.all(jobs).then(function (all) {
      var bad = all.filter(function (r) { return !r.ok; })[0];
      return bad || all[0] || { ok: false, reason: "empty" };
    });
  }
  function act(tab, rows, kind, text, second) {
    var a = adapterFor(tab);
    var plans = [], keep = [];
    rows.forEach(function (r) {
      var plan = kind === "confirm" ? a.confirm(r) : (kind === "edit" ? a.edit(r, text, second) : (kind === "note" && a.note ? a.note(r, text) : (kind === "aside" && a.aside ? a.aside(r) : (kind === "flag" && a.flag ? a.flag(r, text === "on") : a.hold(r, text || "")))));
      if (plan.error) { state.msg[rowKey(tab, r)] = plan.error; return; }
      /* Collision confirm is a save-time dialog. confirm()/edit() stay side-effect-free so paint() and AI Assist
         can ask whether a row is confirmable without popping window.confirm (COBIx, #5249). */
      if (tab === "subjects" && (kind === "confirm" || kind === "edit")) {
        var code = kind === "edit" ? esc(text).trim().toUpperCase() : esc(r.code).trim();
        if (canonCollision(r, code) === "declined") { state.msg[rowKey(tab, r)] = "The code did not change."; return; }
      }
      /* A Confirm or Edit settles a held row, so the same batch files an empty hold for this person. The newest
         person's hold is the one that counts and an empty one reads as no hold, so the row stops showing held
         on the next load even when someone else held it, and nothing is deleted. */
      if (kind !== "hold" && kind !== "note" && kind !== "flag") plan = withHoldCleared(tab, r, plan);
      plans.push(plan); keep.push(r);
    });
    if (!plans.length) { paint(); return Promise.resolve(); }
    keep.forEach(function (r) { var rk = rowKey(tab, r); state.busy[rk] = true; state.msg[rk] = "Saving…"; });
    paint();
    return sendPlans(tab, plans).then(function (res) {
      keep.forEach(function (r, i) {
        var rk = rowKey(tab, r);
        state.busy[rk] = false;
        if (res.ok) { markSaved(tab, r, kind, plans[i], text); state.msg[rk] = kind === "hold" ? "Held. Saved." : (kind === "flag" ? (text === "on" ? "Flagged. Saved." : "Flag cleared. Saved.") : "Saved."); }
        else state.msg[rk] = refusalText(res);
        if (res.ok && kind === "note") state.editingNote = null;
      });
      if (res.ok) state.editing = null;
      paint();
    });
  }
  /* AI Assist, step 1 (Commons views retirement plan P0.4, section 3b): group like items from rules, then a
     lightning round in this sidebar, one item at a time. No model call: the group comes from commons_assist.js
     (token Jaccard >= 0.6 AND the tab's same-tab signal, seed-centered, at most 25), and Copy prompt hands the whole
     group to an outside bot. Every save goes through CPL_COMMONS_SAVE as the signed-in person, never a bot cohort.
     An assisted save also files one row under its own prefix, _ASSIST::<tab>::<key> field assist_via, value
     { via: "ai-assist", score, seed, at }, so an audit can tell assisted saves apart and no build that reads the
     tab's own key ever sees it. */
  var ASSIST_SIGNAL = {
    /* Subjects has no same-tab signal for a discipline still to curate: the code is the thing being decided, and
       every discipline with one is already settled (247 of 247 on 2026-12-20). The round holds the seed alone. */
    subjects: { label: "a shared signal", none: "Subjects has no signal to group disciplines by, so the round holds this one alone.",
      title: function (r) { return esc(r.title); },
      related: function () { return null; } },
    crs: { label: "the same topic family",
      title: function (r) { return assist().topic(esc(r.title)); },
      related: function (seed, items) {
        var X = assist(), t = ASSIST_SIGNAL.crs.title;
        var fam = X.familyOf(t(seed), items.map(t));
        return function (r) { return fam(t(r)); };
      } },
    /* P0.4c (S847): the tabs without a save adapter group too, and their round is read-only: Copy prompt is the
       action. A signal() string groups items that share it; an empty one holds the seed alone. TOP is never a
       signal (Rule 7). Courses: the M-ID's code family. Credentials: the issuer. Exhibits: the issuer, where the
       classified exhibit records (kb/cer_classified.json) name exactly one for the unified title. */
    courses: { label: "the same code family", none: "This course has no code family to group by, so the round holds it alone.",
      title: function (r) { return esc(r.title); },
      signal: function (r) { return esc(r.primary); },
      detail: function (r) { return esc(r.code); } },
    credentials: { label: "the same issuer", none: "This credential names no issuer, so the round holds it alone.",
      title: function (r) { return esc(r.title); },
      signal: function (r) { return esc(r.also).trim().toLowerCase(); },
      detail: function (r) { return esc(r.also); } },
    exhibits: { label: "the same issuer", none: "No classified record names one issuer for this exhibit, so the round holds it alone.",
      title: function (r) { return (r.pending && r.pending.proposed) || esc(r.title); },
      prepare: function () { return exhibitIssuers(); },
      signal: function (r) { return r.pending ? esc(r.pending.issuer) : (state.exhibitIssuers && state.exhibitIssuers[esc(r.title)]) || ""; },
      detail: function (r) {
        if (r.pending) return "proposed: " + (r.pending.proposed || "none") + "; issuer: " + (r.pending.issuer || "none");
        return (state.exhibitIssuers && state.exhibitIssuers[esc(r.title)]) || "";
      } }
  };
  /* Every other tab has no second signal yet, and shared words alone never group (COBIx's guard on #5140). */
  var ASSIST_NONE = { label: "a shared signal", none: "This list has no signal to group by yet, so the round holds this item alone.",
    title: function (r) { return esc(r.title); }, related: function () { return null; } };
  function assistSignal(tab) { return ASSIST_SIGNAL[tab] || ASSIST_NONE; }
  /* The unified exhibit title's issuer, read once, on the first AI Assist press on Exhibits: kept only where the
     classified records give one issuer (2026-12-20: 842 of 3,193 titles; 31 name two or more and stay out). */
  function exhibitIssuers() {
    if (state.exhibitIssuers) return Promise.resolve(state.exhibitIssuers);
    return getJSON("kb/cer_classified.json").then(function (j) {
      var by = {}, recs = (j && j.records) || {};
      Object.keys(recs).forEach(function (k) {
        var r = recs[k], u = r && esc(r.unified_title), iss = r && esc(r.issuing_agency).trim();
        if (!u || !iss) return;
        (by[u] = by[u] || {})[iss] = true;
      });
      var out = {};
      Object.keys(by).forEach(function (u) { var names = Object.keys(by[u]); if (names.length === 1) out[u] = names[0]; });
      state.exhibitIssuers = out;
      return out;
    }).catch(function () { state.exhibitIssuers = {}; return state.exhibitIssuers; });
  }
  function assist() { return window.CPL_COMMONS_ASSIST || null; }
  function loadAssist() {
    var X = assist();
    if (X && X.foldsReady()) return Promise.resolve(X);
    return new Promise(function (res) {
      function done() {
        var Y = assist();
        if (!Y) { res(null); return; }
        Y.loadFolds(courseAsset(Y.FOLDS_PATH)).then(function (ok) { res(ok ? Y : null); });
      }
      if (X) { done(); return; }
      if (window.CPL_TABS && CPL_TABS.loadScript) { CPL_TABS.loadScript("commons_assist.js", "CPL_COMMONS_ASSIST", done); return; }
      var sc = document.createElement("script");
      sc.src = courseAsset("commons_assist.js");
      sc.onload = done; sc.onerror = done;
      document.head.appendChild(sc);
    });
  }
  function assistKey(tab, row) { var a = ADAPTERS[tab]; return "_ASSIST::" + tab + "::" + (a.holdKey ? a.holdKey(row) : a.key(row)); }
  /* Seed a group from one item and open the round. The pool is the tab's Curate queue as loaded: uncurated,
     unheld rows only. */
  function startAssist(tab, seed, queue) {
    var saves = savesRow(tab, seed);
    state.assist = { tab: tab, readOnly: !saves, loading: true, members: [], i: 0, log: [], msg: "", rest: false, error: "" };
    paint();
    return Promise.all([loadAssist(), loadBots()]).then(function (got) {
      var X = got[0], st = state.assist;
      if (!st || st.tab !== tab) return;
      st.loading = false;
      if (!X) { st.error = "The grouping rules did not load. Reload to try again."; paint(); return; }
      var sig = assistSignal(tab);
      return (sig.prepare ? sig.prepare() : Promise.resolve()).then(function () {
        if (state.assist !== st) return;
        var pool = queue.filter(function (r) { return !state.held[rowKey(tab, r)] && savesRow(tab, r) === saves; });
        var opts = { title: sig.title, key: function (r) { return rowKey(tab, r); } }, alone;
        if (sig.signal) { opts.signal = sig.signal; alone = !sig.signal(seed); }
        else { var related = sig.related(seed, pool); opts.related = related || function () { return false; }; alone = !related; }
        st.seedTitle = esc(seed.title);
        st.members = X.group(seed, pool, opts);
        if (alone) st.msg = sig.none || "Nothing to group by, so the round holds this item alone.";
        paint();
      });
    });
  }
  function assistPrompt(tab) {
    var st = state.assist, sig = assistSignal(tab);
    return assist().prompt(partLabel(tab), st.members, { title: function (r) { return esc(r.title); }, signalLabel: sig.label,
      detail: function (r) { return tab === "subjects" ? (esc(r.code) ? "code " + esc(r.code) : "no code yet") : (sig.detail ? sig.detail(r) : ""); } });
  }
  function copyAssist(tab, pre, said) {
    var text = assistPrompt(tab), Cb = navigator.clipboard;
    pre.textContent = text;
    if (Cb && Cb.writeText) {
      Cb.writeText(text).then(function () { said.textContent = "Copied. Paste it in " + botName(tab) + " and take the lightning round from there."; },
        function () { said.textContent = "Copy was blocked. Select the prompt below and copy it."; });
    } else said.textContent = "Select the prompt below and copy it.";
  }
  /* One press in the round. kind: accept (Confirm as is), change (Edit with the typed text), aside (Keep the
     current title, where the tab has it), hold, skip. */
  function assistAct(tab, kind, text, second) {
    var st = state.assist, m = st.members[st.i];
    if (!m) return Promise.resolve();
    if (kind === "skip") { st.log.push({ kind: "skip", i: st.i }); st.i++; st.editing = false; paint(); return Promise.resolve(); }
    var a = adapterFor(tab), r = m.item, rk = rowKey(tab, r);
    var plan = kind === "accept" ? a.confirm(r) : (kind === "change" ? a.edit(r, text, second) : (kind === "aside" ? a.aside(r) : a.hold(r, text || "held")));
    if (plan.error) { st.msg = plan.error; paint(); return Promise.resolve(); }
    if (tab === "subjects" && (kind === "accept" || kind === "change")) {
      var code = kind === "change" ? esc(text).trim().toUpperCase() : esc(r.code).trim();
      if (canonCollision(r, code) === "declined") { st.msg = "The code did not change."; paint(); return Promise.resolve(); }
    }
    if (kind !== "hold") plan = withHoldCleared(tab, r, plan);
    var before = { code: r.code, primary: r.primary, statusRaw: r.statusRaw, queues: r.queues, curated: state.curated[rk], held: state.held[rk] };
    st.busy = true; st.msg = "Saving…"; paint();
    return sendPlans(tab, [plan]).then(function (res) {
      st.busy = false;
      if (!res.ok) { st.msg = refusalText(res); paint(); return; }
      var saveKind = { hold: "hold", accept: "confirm", aside: "aside" }[kind] || "edit";
      markSaved(tab, r, saveKind, plan, text);
      var entry = { kind: saveKind, i: st.i, row: r, before: before, plan: plan };
      st.log.push(entry); st.i++; st.editing = false;
      st.msg = kind === "hold" ? "Held. Saved." : "Saved.";
      paint();
      if (saveKind === "hold") return;
      return saver().put([{ course_id: assistKey(tab, r), field: "assist_via",
        value: { via: "ai-assist", score: m.score, seed: st.seedTitle, at: new Date().toISOString() } }]).then(function (v) {
        entry.via = !!v.ok;
        if (!v.ok) { st.msg = "Saved. The note that AI Assist helped did not save."; paint(); }
      });
    });
  }
  /* Accept the rest: the remaining values are shown first, then saved in one batch. */
  function assistRest(tab) {
    var st = state.assist, a = adapterFor(tab);
    var rest = st.members.slice(st.i).filter(function (m) { return bulkOk(a, m.item); });
    if (!rest.length) return Promise.resolve();
    var befores = rest.map(function (m) { var r = m.item, rk = rowKey(tab, r);
      return { code: r.code, primary: r.primary, statusRaw: r.statusRaw, queues: r.queues, curated: state.curated[rk], held: state.held[rk] }; });
    st.busy = true; paint();
    return act(tab, rest.map(function (m) { return m.item; }), "confirm").then(function () {
      st.busy = false; st.rest = false;
      var saved = rest.filter(function (m) { return state.msg[rowKey(tab, m.item)] === "Saved."; });
      var entries = saved.map(function (m) { var e = { kind: "confirm", i: st.members.indexOf(m), row: m.item, batch: true,
        before: befores[rest.indexOf(m)] }; st.log.push(e); return e; });
      st.i = st.members.length;
      st.msg = saved.length === rest.length ? "Saved " + saved.length + "." : "Saved " + saved.length + " of " + rest.length + "; the rest show why on their cards.";
      paint();
      if (!saved.length) return;
      return saver().put(saved.map(function (m) { return { course_id: assistKey(tab, m.item), field: "assist_via",
        value: { via: "ai-assist", score: m.score, seed: st.seedTitle, at: new Date().toISOString(), batch: true } }; })).then(function (v) {
        entries.forEach(function (e) { e.via = !!v.ok; });
        if (!v.ok) { st.msg += " The note that AI Assist helped did not save."; paint(); }
      });
    });
  }
  /* Undo the last press. A skip steps back. A Subjects code or any hold is taken back (only the reviewer's own
     rows are deleted). A CR confirm is a cr_reference_decisions row, which this page does not delete, so it is
     changed with Edit instead and Undo says so. */
  function assistUndo(tab) {
    var st = state.assist, e = st.log[st.log.length - 1];
    if (!e) return Promise.resolve();
    if (e.kind === "skip") { st.log.pop(); st.i = e.i; st.msg = ""; paint(); return Promise.resolve(); }
    if (tab === "crs" && e.kind !== "hold") { st.msg = "A CR confirm cannot be undone here. Change it with Edit in Curate."; paint(); return Promise.resolve(); }
    var a = adapterFor(tab), r = e.row, rk = rowKey(tab, r);
    var via = { course_id: assistKey(tab, r), field: "assist_via" };
    var back = e.kind !== "hold" && a.undo ? a.undo(r, e.kind, e.plan) : null;
    var keys = e.kind === "hold" ? [{ course_id: a.holdKey ? a.holdKey(r) : a.key(r), field: "list_hold" }]
      : back ? (back.take || []).concat(via) : [{ course_id: a.key(r), field: "canonical_subj4" }, via];
    st.busy = true; paint();
    var job = back && back.put ? saver().put(back.put).then(function (res) { if (res.ok) saver().take([via]); return res; }) : saver().take(keys);
    return job.then(function (res) {
      st.busy = false;
      if (!res.ok) { st.msg = refusalText(res); paint(); return; }
      st.log.pop();
      /* The save cleared a hold (withHoldCleared), so Undo files that hold again under this person. */
      if (e.kind !== "hold" && e.before && e.before.held) saver().put([saver().holdRow(a.holdKey ? a.holdKey(r) : a.key(r), e.before.held)]);
      if (e.before) { r.code = e.before.code; r.primary = e.before.primary; r.statusRaw = e.before.statusRaw; if (e.before.queues) r.queues = e.before.queues;
        if (e.before.curated) state.curated[rk] = e.before.curated; else delete state.curated[rk];
        if (e.before.held) state.held[rk] = e.before.held; else delete state.held[rk]; }
      else { delete state.curated[rk]; delete state.held[rk]; }
      if (!e.batch) st.i = e.i;
      st.msg = "Undone.";
      paint();
    });
  }
  // score is 0-100 (commons_assist.js rounds j * 100); confBar takes 0-1 and multiplies by 100.
  function bar100(score, about) {
    var C = window.CPL_COMMONS;
    if (C && typeof C.confBar === "function") { try { var n = C.confBar(score / 100, about || "Match with the item you started from"); if (n && n.nodeType) return n; } catch (e) { /* fall back to the number */ } }
    return el("span", { class: "ccol-cap", text: (about ? "Confidence " : "Match ") + score + " of 100" });
  }
  /* P0.4c: a tab with no save adapter gets the group and Copy prompt; nothing in it saves from the page. */
  function assistReadOnly(tab, body) {
    var st = state.assist;
    var head = el("div", { class: "ccol-tools" });
    var close = el("button", { type: "button", class: "ccol-word", text: "Back to Curate" });
    close.addEventListener("click", function () { state.assist = null; paint(); });
    head.appendChild(el("span", { text: "AI Assist" }));
    head.appendChild(close);
    body.appendChild(head);
    if (st.loading) { body.appendChild(el("p", { class: "ccol-empty", role: "status", text: "Grouping like items." })); return; }
    if (st.error) { body.appendChild(el("p", { class: "ccol-empty", role: "status", text: st.error })); return; }
    var n = st.members.length, sig = assistSignal(tab);
    body.appendChild(el("p", { class: "ccol-cap", text: n + " like item" + (n === 1 ? "" : "s") + ", grouped by shared words and " + sig.label + "." }));
    if (st.msg) body.appendChild(el("p", { class: "ccol-cap", role: "status", text: st.msg }));
    body.appendChild(el("p", { class: "ccol-cap", text: "This group does not save here. Copy the prompt to work it with " + botName(tab) + "." }));
    var said = el("p", { class: "ccol-cap", role: "status" }), pre = el("pre", { class: "ccol-cap ccol-prompt" });
    var cp = el("button", { type: "button", class: "ccol-act", text: "Copy prompt" });
    cp.addEventListener("click", function () { copyAssist(tab, pre, said); });
    body.appendChild(el("p", { class: "ccol-ai-acts" }, [cp, botLink(listBot(tab), function () { return assistPrompt(tab); }, function (w) { pre.textContent = assistPrompt(tab); said.textContent = w; })]));
    body.appendChild(said);
    body.appendChild(pre);
    var list = el("ol", { class: "ccol-round", "aria-label": "The group" });
    st.members.forEach(function (m, i) {
      var li = el("li");
      var d = sig.detail ? sig.detail(m.item) : "";
      li.appendChild(el("div", { text: esc(m.item.title) + (d ? " · " + d : "") }));
      li.appendChild(bar100(m.score));
      list.appendChild(li);
    });
    body.appendChild(list);
  }
  function assistPanel(tab, body) {
    var st = state.assist, signed = saver().standing() === "signed_in", a = adapterFor(tab);
    var head = el("div", { class: "ccol-tools" });
    var close = el("button", { type: "button", class: "ccol-word", text: "Back to Curate" });
    close.addEventListener("click", function () { state.assist = null; paint(); });
    head.appendChild(el("span", { text: "AI Assist" }));
    head.appendChild(close);
    body.appendChild(head);
    if (st.loading) { body.appendChild(el("p", { class: "ccol-empty", role: "status", text: "Grouping like items." })); return; }
    if (st.error) { body.appendChild(el("p", { class: "ccol-empty", role: "status", text: st.error })); return; }
    var n = st.members.length;
    body.appendChild(el("p", { class: "ccol-cap", text: n + " like item" + (n === 1 ? "" : "s") + ", grouped by shared words and " + assistSignal(tab).label + "." }));
    var said = el("p", { class: "ccol-cap", role: "status" }), pre = el("pre", { class: "ccol-cap ccol-prompt" });
    var cp = el("button", { type: "button", class: "ccol-word", text: "Copy prompt" });
    cp.addEventListener("click", function () { copyAssist(tab, pre, said); });
    body.appendChild(el("p", { class: "ccol-ai-acts" }, [cp, botLink(listBot(tab), function () { return assistPrompt(tab); }, function (w) { pre.textContent = assistPrompt(tab); said.textContent = w; })]));
    body.appendChild(said);
    body.appendChild(pre);
    if (!signed) body.appendChild(signInBlock());
    var round = el("div", { class: "ccol-round", role: "group", "aria-label": "Lightning round", tabindex: "0" });
    if (st.i >= n) {
      round.appendChild(el("p", { class: "ccol-empty", text: "Round done. " + st.log.filter(function (e) { return e.kind !== "skip"; }).length + " saved or held." }));
      var undoLast = el("button", { type: "button", class: "ccol-word", text: "Undo", "aria-keyshortcuts": "u", title: "Key: u" });
      if (st.busy || !st.log.length) undoLast.disabled = true;
      undoLast.addEventListener("click", function () { assistUndo(tab); });
      round.appendChild(undoLast);
    } else if (st.rest) {
      var rest = st.members.slice(st.i).filter(function (m) { return bulkOk(a, m.item); });
      round.appendChild(el("p", { text: rest.length + (a.asideLabel ? " to take their proposed titles" : " to save as is") }));
      var ul = el("ul", { class: "ccol-cap" });
      rest.forEach(function (m) { ul.appendChild(el("li", { text: esc(m.item.title) + (tab === "subjects" ? " · " + esc(m.item.code) : (m.item.pending ? " becomes " + m.item.pending.proposed : "")) })); });
      round.appendChild(ul);
      var go = el("button", { type: "button", class: "ccol-act", text: "Save these " + rest.length });
      if (!rest.length || st.busy || !signed) go.disabled = true;
      go.addEventListener("click", function () { assistRest(tab); });
      var no = el("button", { type: "button", class: "ccol-word", text: "Back to the round" });
      no.addEventListener("click", function () { st.rest = false; paint(); });
      round.appendChild(go); round.appendChild(no);
    } else {
      var m = st.members[st.i], r = m.item, label2 = a.secondLabel ? a.secondLabel(r) : "";
      round.appendChild(el("div", { class: "ccol-src", text: "Item " + (st.i + 1) + " of " + n }));
      round.appendChild(el("div", { text: esc(r.title) + (tab === "subjects" && esc(r.code) ? " · " + esc(r.code) : "") }));
      if (r.pending) waitingLines(r).forEach(function (x) { round.appendChild(x); });
      round.appendChild(bar100(m.score));
      if (st.editing) {
        var input = el("input", { class: "ccol-find", value: st.draft, "aria-label": a.editLabel });
        input.addEventListener("input", function () { st.draft = input.value; });
        input.addEventListener("keydown", function (ev) { if (ev.key === "Enter") assistAct(tab, "change", st.draft, label2 ? st.draft2 : null); });
        round.appendChild(input);
        if (label2) {
          var in2 = el("input", { class: "ccol-find", value: st.draft2, "aria-label": label2 });
          in2.addEventListener("input", function () { st.draft2 = in2.value; });
          round.appendChild(in2);
        }
        var sv = el("button", { type: "button", class: "ccol-act", text: "Save" });
        sv.addEventListener("click", function () { assistAct(tab, "change", st.draft, label2 ? st.draft2 : null); });
        var cn = el("button", { type: "button", class: "ccol-word", text: "Cancel" });
        cn.addEventListener("click", function () { st.editing = false; paint(); });
        round.appendChild(sv); round.appendChild(cn);
      } else {
        var acts = el("div", { class: "ccol-tools" });
        function btn(label, key, fn, off, cls) {
          var b = el("button", { type: "button", class: cls || "ccol-word", text: label, "aria-keyshortcuts": key, title: "Key: " + key });
          if (off) b.disabled = true;
          b.addEventListener("click", fn);
          acts.appendChild(b);
        }
        var busy = st.busy || !signed;
        btn("Accept", "a", function () { assistAct(tab, "accept"); }, busy || !!a.confirm(r).error, "ccol-act");
        btn("Change", "c", function () { st.editing = true; st.draft = a.editValue(r); st.draft2 = a.secondValue ? a.secondValue(r) : ""; paint(); }, busy);
        if (a.asideLabel) btn(a.asideLabel, "k", function () { assistAct(tab, "aside"); }, busy || !!a.aside(r).error);
        btn("Skip", "s", function () { assistAct(tab, "skip"); }, st.busy);
        btn("Hold", "h", function () {
          var note = typeof window.prompt === "function" ? window.prompt("Reason for holding it (optional)", "") : "";
          if (note === null) return;
          assistAct(tab, "hold", note || "held");
        }, busy);
        btn("Undo", "u", function () { assistUndo(tab); }, st.busy || !st.log.length);
        if (n - st.i > 1) btn("Accept the rest", "r", function () { st.rest = true; paint(); }, busy);
        round.appendChild(acts);
      }
    }
    if (st.msg) round.appendChild(el("p", { class: "ccol-cap", role: "status", text: st.msg }));
    round.addEventListener("keydown", function (ev) {
      if (ev.target && /^(INPUT|TEXTAREA)$/.test(ev.target.tagName)) return;
      var k = (ev.key || "").toLowerCase(), want = { a: "Accept", c: "Change", s: "Skip", h: "Hold", u: "Undo", r: "Accept the rest", k: a.asideLabel }[k];
      if (!want) return;
      var b = Array.prototype.filter.call(round.querySelectorAll("button"), function (x) { return x.textContent === want && !x.disabled; })[0];
      if (b) { ev.preventDefault(); b.click(); }
    });
    body.appendChild(round);
  }
  function takeHold(tab, row) {
    var a = adapterFor(tab), rk = rowKey(tab, row);
    var key = a.holdKey ? a.holdKey(row) : a.key(row);
    state.busy[rk] = true; paint();
    return saver().take([{ course_id: key, field: "list_hold" }]).then(function (res) {
      state.busy[rk] = false;
      if (res.ok) { delete state.held[rk]; state.msg[rk] = "Hold taken back."; }
      else state.msg[rk] = refusalText(res);
      paint();
    });
  }
  function signInBlock() {
    var box = el("div", { class: "ccol-card", "data-ccol-signin": "1" });
    box.appendChild(el("p", { class: "ccol-dd", text: saver().SIGN_IN_TEXT }));
    var spot = el("div");
    box.appendChild(spot);
    if (window.CPL_REVIEWER_SIGNIN && typeof CPL_REVIEWER_SIGNIN.mountInto === "function") {
      try { CPL_REVIEWER_SIGNIN.mountInto(spot, { title: "Sign in to save", blurb: "Reviewers only.", returnTab: "commons" }); } catch (e) { /* the header control still signs in */ }
    } else spot.appendChild(el("p", { class: "ccol-cap", text: "Sign in at the top of the page." }));
    return box;
  }

  function sidebar(tab, meta, shown, queue) {
    var aside = el("aside", { class: "ccol-side", "aria-label": state.curateOpen ? "Curate" : "Details" });
    aside.style.width = state.widths.side + "px";
    aside.style.flex = "0 1 " + state.widths.side + "px";
    if (state.curateOpen && !meta.readOnly) {
      var head = el("div", { class: "ccol-side-h" });
      head.appendChild(document.createTextNode("Curate · " + partLabel(tab) + " (" + queue.length + " left)"));
      var back = el("button", { type: "button", class: "ccol-word", text: "Details" });
      back.addEventListener("click", function () { state.curateOpen = false; paint(); });
      head.appendChild(back);
      aside.appendChild(head);
      var body = el("div", { class: "ccol-side-b" });
      var batch = queue.slice(0, 10);
      var A = adapterFor(tab);
      if (state.assist && state.assist.tab === tab && (A || !ADAPTERS[tab])) {
        if (A && !state.assist.readOnly) assistPanel(tab, body); else assistReadOnly(tab, body);
        aside.appendChild(body);
        return aside;
      }
      if (A) {
        curateDurable(tab, A, batch, queue, body);
        aside.appendChild(body);
        return aside;
      }
      if (ADAPTERS[tab]) {
        /* A tab that saves live never falls through to the in-memory panel below: until commons_save.js is
           here, Curate shows that it is loading, and if it cannot load, says so (COBIx on #5147). */
        if (state.saverFailed) {
          body.appendChild(el("p", { class: "ccol-empty", role: "status",
            text: "The save tools did not load. Reload to try again." }));
        } else {
          body.appendChild(el("p", { class: "ccol-empty", role: "status", text: "Loading the save tools." }));
          loadSaver().then(function (S) {
            if (!S) state.saverFailed = true;
            if (state.host && state.tab === tab) paint();
          });
        }
        aside.appendChild(body);
        return aside;
      }
      if (!batch.length) body.appendChild(el("p", { class: "ccol-empty", text: "Everything loaded in this list is curated." }));
      else {
        var bar = el("div", { class: "ccol-tools" });
        bar.appendChild(el("span", { text: "Next " + batch.length + " of " + queue.length + " to curate" }));
        var all = el("button", { type: "button", class: "ccol-act", text: "Confirm all " + batch.length });
        all.addEventListener("click", function () {
          batch.forEach(function (r) { state.curated[rowKey(tab, r)] = rowProposed(tab, r) || r.title; });
          state.editing = null;
          paint();
        });
        bar.appendChild(all);
        body.appendChild(bar);
        batch.forEach(function (r, idx) {
          var rk = rowKey(tab, r);
          var card = el("div", { class: "ccol-card" });
          cardTop(card, "#" + (idx + 1) + (state.held[rk] ? " · held" : "") + (rowProposed(tab, r) && rowProposed(tab, r) !== r.title ? " · Raw: " + r.title : ""), tab, r, queue, state.editing !== rk);
          if (state.editing === rk) {
            var input = el("input", { class: "ccol-find", value: state.draft, "aria-label": "Canonical title" });
            input.addEventListener("input", function () { state.draft = input.value; });
            card.appendChild(input);
            var save = el("button", { type: "button", class: "ccol-act", text: "Save & Curate" });
            save.addEventListener("click", function () {
              state.curated[rk] = (state.draft || rowProposed(tab, r) || r.title).trim();
              state.editing = null;
              paint();
            });
            var cancel = el("button", { type: "button", class: "ccol-act ccol-quiet", text: "Cancel" });
            cancel.addEventListener("click", function () { state.editing = null; paint(); });
            card.appendChild(save);
            card.appendChild(cancel);
          } else {
            card.appendChild(el("div", { text: rowProposed(tab, r) || r.title }));
            var ok = el("button", { type: "button", class: "ccol-act", text: "Confirm" });
            ok.addEventListener("click", function () { state.curated[rk] = rowProposed(tab, r) || r.title; paint(); });
            var edit = el("button", { type: "button", class: "ccol-act ccol-quiet", text: "Edit" });
            edit.addEventListener("click", function () { state.editing = rk; state.draft = rowProposed(tab, r) || r.title; paint(); });
            var hold = el("button", { type: "button", class: "ccol-word", text: "Hold" });
            hold.addEventListener("click", function () { state.held[rk] = true; state.editing = null; paint(); });
            card.appendChild(ok);
            card.appendChild(edit);
            card.appendChild(hold);
          }
          body.appendChild(card);
        });
      }
      aside.appendChild(body);
      return aside;
    }
    var selected = null;
    shown.forEach(function (r) { if (rowKey(tab, r) === state.picked[tab]) selected = r; });
    if (!selected && shown.length) selected = shown[0];
    if (!selected) {
      aside.appendChild(el("div", { class: "ccol-side-b ccol-empty", text: "Open a row for its details." }));
      return aside;
    }
    if (!state.picked[tab]) state.picked[tab] = rowKey(tab, selected);
    ensureCourseNarrative(selected);
    if (tab === "offerings") ensureOfferText();
    aside.appendChild(el("div", { class: "ccol-side-h", text: rowTitle(tab, selected) }));
    if (tab === "exhibits" && pathsOf(selected).length) aside.appendChild(el("div", { class: "ccol-side-chips" }, [pathChips(selected, true)]));
    var body2 = el("div", { class: "ccol-side-b" });
    /* AI Assist leads the Details card of any row still to curate (Sam, 2026-12-22: one press from the table, no
       Curate first). It shows where a Curate card would show it: signed in on a tab that saves, always on a
       read-only one; the press opens Curate on the round, so the save guard and Copy prompt stand as they are. */
    var dA = adapterFor(tab), dKey = rowKey(tab, selected);
    if (!meta.readOnly && (dA && savesRow(tab, selected) ? saver().standing() === "signed_in" : dA || !ADAPTERS[tab]) &&
        queue.some(function (r) { return rowKey(tab, r) === dKey; })) {
      var dTop = el("div", { class: "ccol-card-top ccol-side-assist" });
      var dAi = el("button", { type: "button", class: "ccol-assist", text: "AI Assist" });
      dAi.addEventListener("click", function () { state.curateOpen = true; startAssist(tab, selected, queue); });
      dTop.appendChild(dAi);
      body2.appendChild(dTop);
    }
    var said = {}, into = body2;
    function addItem(label, value, node) {
      if (!node && said[label] === value) return;   /* a label and its value stand once */
      if (!node) said[label] = value;
      /* A short value stands on its name's line (Sam, 2026-12-29: "keeping title and sort data on same line where possible"). */
      var words = node ? (node.classList.contains("ccol-dd") && node.tagName === "P" ? node.textContent : null) : String(value);
      var block = el("div", { class: words != null && words.length <= 64 && words.indexOf("\n") < 0 ? "ccol-fact" : "ccol-long" });
      block.appendChild(el("div", { class: "ccol-dt" }, [glossaryNode(label)]));
      if (node) block.appendChild(node);
      else block.appendChild(el("p", { class: "ccol-dd", text: value }));
      into.appendChild(block);
    }
    if (tab === "offerings" && selected.credentials.length) addItem("Credential", "", el("div", {}, selected.credentials.map(function (c) {
      return wordBtn(c, function () { openRow("credentials", function (x) { return x.taught && x.taught.some(function (y) { return y.code === selected.code; }) && esc(x.title).trim().toLowerCase() === c.trim().toLowerCase(); }); });
    })));
    if (tab === "offerings") addItem("Description", "", el("p", { class: "ccol-dd", style: "white-space:pre-line", text: offerDescription(selected.code) }));
    if (!meta.readOnly) addItem("Status", rowStatus(tab, selected));
    if (pastName(tab, selected)) addItem("Name in use today", selected.now ? "" : "None", !selected.now ? null : el("p", { class: "ccol-dd" }, [wordBtn(selected.now, function () {
      openRow("exhibits", function (x) { return !x.record && !x.pending && x.title === selected.now; });
    })]));
    else if (!meta.readOnly && rowProposed(tab, selected)) addItem("Proposed title", rowProposed(tab, selected));
    // Sam, 2026-12-19: Subjects shows no Detail line; Status says all a reader needs.
    if (tab !== "subjects" && !meta.readOnly && !pastName(tab, selected)) addItem("Detail", state.curated[rowKey(tab, selected)] ? "Curated in this session" : cleanDetail(selected.statusRaw));
    if (selected.entryUrl && meta.codeLabel) {
      var a = el("a", { href: selected.entryUrl, target: "_blank", rel: "noopener noreferrer", text: entryLabel(selected.entryUrl) });
      a.setAttribute("aria-label", entryLabel(selected.entryUrl) + ", opens in a new tab");
      var p = el("p", { class: "ccol-dd" });
      p.appendChild(a);
      addItem(meta.codeLabel, "", p);
    } else if (selected.code && meta.codeLabel) addItem(meta.codeLabel, selected.code);
    if (tab === "exhibits" && !selected.record) addItem("Common subject", commonSubject(tab, selected));
    else if (selected.primary) addItem("Common subject", selected.primary);
    if (tab === "courses" && selected.code && jobTable()) body2.appendChild(el("p", { class: "ccol-dd ccol-long" }, [goes(el("a", { class: "ccol-ai-go", id: "ccol-course-round", href: jobTable().address("course") + "/" + encodeURIComponent(selected.code),
      text: "Edit this course", "aria-label": "Edit this course: its common subject or its name" }))]));
    if (tab === "subjects" && selected.note) addItem("Note", selected.note);
    if (selected.secondary && tab !== "exhibits") addItem("Secondary subjects", selected.secondary);
    if (tab === "credentials" && selected.taught) addItem("Learning partners", "", taughtBlock(selected.taught));
    if (selected.ase) addItem("Credit by college", "", aseBlock(selected));
    else if ((!meta.readOnly || OUTCOME[tab]) && !selected.pending && !selected.partner && tab !== "exhibits") narrativeBlocks(selected).forEach(function (n) { body2.appendChild(n); });
    if (!selected.usedBy) (selected.fields || []).forEach(function (f) {   // Used by says them already
      if (f.label === "Reviewed by" || /email/i.test(f.label)) return;
      addItem(f.label, f.value);
    });
    /* The one thing to do here stands under the facts, on a line of its own. A past name is a record, so it has none. */
    if (tab === "exhibits" && !selected.pending && !selected.record && jobTable()) body2.appendChild(el("p", { class: "ccol-dd ccol-long" }, [goes(el("a", { class: "ccol-ai-go", id: "ccol-title-round",
      href: jobTable().address("title") + "/" + encodeURIComponent(selected.title), text: "Edit this title", "aria-label": "Edit this title: its name, its issuing agency or where it is taught" }))]));
    if (tab === "exhibits" && selected.spacing && selected.spacing.length) addItem("Spacing to correct in MAP", "", spacingList(selected.spacing));
    if (tab === "exhibits" && selected.locals) addItem("MAP titles, least sure first", "", localTitles(selected.locals));
    /* An exhibit holds no description, outcome or skill of its own, so what it does hold comes first. */
    if (tab === "exhibits" && !selected.pending && !meta.readOnly) narrativeBlocks(selected).forEach(function (n) { body2.appendChild(n); });
    if (tab === "exhibits" && selected.pending) {
      var dup = duplicateWords(selected), behind = selected.behind;
      if (dup) addItem("Possible duplicate", dup);
      if (behind && behind.courses.length) addItem("Courses behind this title", "", coursesBlock(behind));
      if (behind && behind.ids.length) addItem("In MAP", "", mapIdsBlock(behind.ids));
    }
    if (tab === "courses" && selected.code) {
      addItem("Local courses", "", memberCourses(selected));
      /* SkyView stays (Sam, 2026-12-25). */
      addItem("Outline", "", el("p", { class: "ccol-dd" }, [el("a", { href: "prototype/skyview.html#outline/" + encodeURIComponent(selected.code), target: "_blank", rel: "noopener", text: "Open in SkyView",
        "aria-label": "Open " + selected.code + " in SkyView, opens in a new tab" })]));
    }
    if (tab === "local_codes") {
      if (selected.address) addItem("Catalog page", "", el("p", { class: "ccol-dd" }, [el("a", { href: selected.address, target: "_blank", rel: "noopener noreferrer", text: siteOf(selected.address), "aria-label": siteOf(selected.address) + ", " + selected.college + "'s catalog page for " + selected.code + ", opens in a new tab" })]));
      if (selected.credit) body2.appendChild(el("p", { class: "ccol-dd ccol-long" }, [goes(el("a", { class: "ccol-ai-go", id: "ccol-code-round", href: jobTable().address("codes") + "/" + encodeURIComponent(selected.code + ", " + selected.college),
        text: "Edit this code", "aria-label": "Edit this code: its common subject or its name" }))]));
      if (selected.common) body2.appendChild(el("p", { class: "ccol-dd ccol-long" }, [goes(el("a", { class: "ccol-ai-go", href: "#commons/lists/local_codes/under/" + selected.common, text: "See all " + selected.common + " codes" }))]));
      addItem("Courses", "", codeCourses(selected));
    }
    if (tab === "subjects" && selected.localCodes === 0) addItem("Local subject codes", "None yet.");
    if (tab === "subjects" && selected.noncreditTitles) addItem("Noncredit subject titles", "", el("p", { class: "ccol-dd" }, [goes(el("a", { class: "ccol-ai-go", id: "ccol-subject-noncredit", href: "#commons/lists/noncredit_titles/under/" + selected.code,
      text: fmt(selected.noncreditTitles) + (selected.noncreditTitles === 1 ? " title" : " titles"), "aria-label": fmt(selected.noncreditTitles) + (selected.noncreditTitles === 1 ? " title" : " titles") + ", the noncredit subject titles under " + selected.code }))]));
    if (tab === "noncredit_titles" && selected.common) body2.appendChild(el("p", { class: "ccol-dd ccol-long" }, [goes(el("a", { class: "ccol-ai-go", href: "#commons/lists/noncredit_titles/under/" + selected.common, text: "See all " + selected.common + " titles" }))]));
    if (tab === "subjects" && selected.localCodes) addItem("Local subject codes", "", el("p", { class: "ccol-dd" }, [goes(el("a", { class: "ccol-ai-go", id: "ccol-subject-codes", href: "#commons/lists/local_codes/under/" + selected.code,
      text: fmt(selected.localCodes) + (selected.localCodes === 1 ? " code" : " codes"), "aria-label": fmt(selected.localCodes) + (selected.localCodes === 1 ? " code" : " codes") + ", the local subject codes under " + selected.code }))]));
    /* The same for every row of the list, so it folds away under the row's own facts. */
    into = el("details", { class: "ccol-about" }, [el("summary", { text: "About this list" })]);
    body2.appendChild(into);
    if (meta.about && !perRow(tab)) addItem("Contents", meta.about);
    into.appendChild(goalNode(tab));
    addItem("Official list", selected.partner ? "No. Learning partner programs are matched to this name; no catalog entry has it." : meta.canonical);
    addItem("Source", selected.partner ? META.offerings.source : selected.ase ? "COBI's credential reference" :
      selected.pending ? { look: "The nightly title check", rename: "Titles waiting for a rename" }[selected.pending.kind] || "Titles waiting for review" : selected.record || meta.source);
    /* Sam, 2026-11-04: a simple explanation of a common subject, "available by link on our subjects common view". */
    if (tab === "subjects") addItem("Explainer", "", el("p", { class: "ccol-dd" }, [el("a", { href: "prototype/common_subj_explainer.html", target: "_blank", rel: "noopener", text: "Common subjects", "aria-label": "Common subjects, the explainer, opens in a new tab" })]));
    addItem("Work that depends on this list", meta.relies);
    if (selected.basis && selected.basis.length) {
      var bnode = el("div");
      selected.basis.forEach(function (line) { bnode.appendChild(el("p", { class: "ccol-dd", text: line })); });
      addItem("Basis", "", bnode);
    }
    aside.appendChild(body2);
    return aside;
  }

  /* Four addresses name no list. #commons/lists/procedures opens the schematic over the first list, and #commons/lists/slides/<word> the slides. #commons/lists/job/<id> opens a job on the list that carries it; an older #commons/jobs/<n> is the nth
     job, read once the Priority List is in. #commons/lists/assist opens AI Assist on every list, and so does a job
     nobody knows. */
  function boot(root, tab, opts) {
    var p = String(tab || "").split("/"), at = location.hash, how = document.getElementById("commons-how"), deck = document.getElementById("commons-deck");
    if (p[0] === "slides" && deck) { CPL_COMMONS_DECK.go(p[1]); return null; }
    if (deck) CPL_COMMONS_DECK.away();
    else if (p[0] !== "slides" && state.deck) { state.deck = ""; deckTurn += 1; }   /* gone elsewhere while the deck was still loading: it stays shut */
    if (p[0] === "slides") { if (how) CPL_COMMONS_HOW.away(); return Promise.resolve(bootList(root, shownLists()[0], opts)).then(function (v) { openDeck(p[1]); return v; }); }
    if (p[0] === "procedures" && how) return null;   /* it is open */
    if (p[0] === "procedures") return Promise.resolve(bootList(root, shownLists()[0], opts)).then(function (v) { openHow(); return v; });
    if (how) CPL_COMMONS_HOW.away();   /* Back, or another address, puts it away */
    function jobAt(id) { var to = jobTable() ? jobTable().address(id) : ""; return to ? to.slice("#commons/lists/".length) : "assist"; }
    function open(to) { return Promise.resolve(to === "assist" ? boot(root, to, opts) : bootList(root, to, opts)).then(function (v) { if (location.hash === at) noteAddress(); return v; }); }
    if (p[0] === "job" && /^\d+$/.test(p[1] || "")) return loadPriority().then(function () {
      var it = ((PRIO.data || {}).items || []).filter(function (x) { return x.list_n === Number(p[1]); })[0];
      return location.hash === at ? open(it ? jobAt(it.id) : "assist") : null;
    });
    var was = jobTable() && jobTable().RENAMED || {}, old = p[0] === "job" ? p[1] : p[1] === "job" ? p[2] : "";   /* a job that is now several opens the first of them */
    if (old && Object.prototype.hasOwnProperty.call(was, old)) return open(jobAt(old));
    if (p[0] === "job") return open(jobAt(p[1]));
    if (p[0] !== "assist") return bootList(root, tab, opts);
    if (state.desk !== "assist" || !state.ai || state.ai.scope || state.ai.view) { state.desk = "assist"; state.ai = { scope: "", pillar: "", who: "", all: false, prompt: false, said: "" }; }
    return bootList(root, shownLists()[0], opts);
  }
  function bootList(root, tab, opts) {
    state.host = root;
    root.removeAttribute("style");   // the "Loading" placeholder's own look: a dashed frame and centered text
    state.noted = opts && opts.noted;
    var parts = (tab || shownLists()[0]).split("/"), next = parts[0], words = parts.slice(1).join("/");
    if (LISTS.indexOf(next) < 0) { next = "subjects"; words = ""; }
    var job = parts[1] === "job" && jobIs(next, parts[2]) ? parts[2] : "";
    if (parts[1] === "job") words = "";
    var queueWord = queueIs(next, words) ? words : "";
    if (queueWord) words = "";
    var changed = state.tab !== next || (!!SERVER[next] && !!words && words !== state.query);
    if (state.tab !== next && !words) state.query = "";
    state.tab = next;
    state.words = words;
    var pressed = !(opts && opts.again) && root.contains(document.activeElement) ? document.activeElement : null;
    var seek = job ? parts.slice(3).join("/") : "";
    try { seek = decodeURIComponent(seek); } catch (e) { /* words typed with a bare percent sign stay as they are */ }
    if (job && (state.job !== job || seek !== state.seek)) {
      if (pressed) state.land = "ccol-desk-h";
      startJob(job); state.seek = seek;
      if (state.round && (state.round.found || "") !== seek) state.round = null;   /* an item looked up before gives way to what this address names */
    }
    else if (!job) { state.job = state.seek = ""; if (pressed && pressed.tagName === "A") state.land = "ccol-panel-h"; }
    if (QUEUES[next]) {
      state.queueFilter = queueWord || (opts && opts.again && state.queueFilter) || "all";
      if (queueWord) { state.statusFilter = "all"; state.curateOpen = false; state.visible = PAGE; }
    } else state.queueFilter = "all";
    if (words) { state.query = words; state.statusFilter = "all"; state.curateOpen = false; state.visible = PAGE; delete state.picked[next]; }
    /* Signed out, the page still says how the work stands (draw()): only the lists wait for the team phrase or a magic link. */
    if (!session()) { loadPriority(); paint(); return Promise.resolve(null); }
    loadPriority();
    if (FILTERS[state.tab] && !state.colleges) loadColleges().then(function () { if (state.host) paint(); });
    if (!state.subjCodes && FILTERS[state.tab]) loadSubjects().catch(function () { return null; });
    var bag = bagFor(state.tab);
    if (!bag.ready || changed) return loadTab(state.tab, false).then(openWords).then(function () { paint(); prefetchCounts(); return true; });
    /* Back on a list whose nightly files hold waiting titles: read the saves again, so a title decided meanwhile, here
       or by someone else, is not offered twice. */
    var A = adapterFor(state.tab), at = state.tab;
    if (A && A.settle) applyLive(at, bag.rows).then(function () { if (state.host && state.tab === at) paint(); });
    return openWords().then(function () { paint(); prefetchCounts(); return true; });
  }

  /* Signing in on a filtered address, or on one that names a row, opens what it asked for: the job in hand and the filter stay, and the words
     an address named go as words. Nothing is read back from the address, whose parts are encoded. */
  function bootAgain() {
    var words = !bagFor(state.tab).ready && state.words;
    boot(state.host, state.tab + (words ? "/" + words : jobTail()), { noted: state.noted, again: true });
  }
  /* Every public page's header is drawn from these same numbers: scripts/build_public_band.js asks for them here and stops. A page has no module, so
     nothing changes on one. */
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { RAYS: RAYS, LIGHT: LIGHT, lightOver: lightOver, SEAL: SEAL, sealed: sealed };
    if (typeof window === "undefined") return;
  }
  window.addEventListener("cpl-team-pass-unlocked", function () {
    if (state.host) bootAgain();
  });
  window.addEventListener("cpl-session-changed", function () {
    if (state.host) bootAgain();
  });

  window.CPL_CANONICAL_LISTS = { sheet: saveSheet,
    boot: boot,
    _spacing: spacingOf,
    address: address,
    /* What the page made of its address: the list, its filter, its job, or words it only searches for (the link map). */
    opened: function () { return { list: state.tab, filter: state.queueFilter === "all" ? "" : state.queueFilter, job: state.job, onList: !!(state.job && jobHere(state.job)), words: state.words, desk: state.desk }; },
    baseStatus: baseStatus,
    cleanDetail: cleanDetail,
    parseCourseIndex: parseCourseIndex,
    commonSubject: commonSubject,
    KEYS: KEYS,
    keyNumbers: keyNumbers,
    assistItems: assistItems,
    LAYOUT_KEY: LAYOUT_KEY,
    LIGHT: LIGHT, RAYS: RAYS, SEAL: SEAL,
    TABS: TABS,
    LISTS: LISTS
  };
})();
