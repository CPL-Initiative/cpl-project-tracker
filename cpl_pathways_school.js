// cpl_pathways_school.js: the classes adult schools and college noncredit programs teach, and where each one leads (Sam,
// 2026-12-30, on One pathway, five views: "one pathway looks like the right idea").
//
// near(credential, college)   what a pathway's Before college stop lists (cpl_pathways_way.js): the schools of the college's
//                             own region that teach toward a credential, adult schools first, then the college's own
//                             noncredit classes, then its neighbors'. { all: classes statewide, here: [{ school, adult, own,
//                             names }] }, or null while the file is read and for a credential no class leads to.
// load()                      a promise of that file. It is a small one (scripts/build_pathways_classes.js), so every pathway
//                             can read it; the rows are cpl_pathways_taught.js's own.
//
// draw(ctx)                   a school's own page, #cpl-pathways/schools/<School>: every class it teaches, the certification
//                             each leads to and the closest college that gives credit for it (its consortium's first, then
//                             its region's, then the most units), and the certifications no college credits yet, to request.
//                             Without a school, #cpl-pathways/schools: every one of them, by region. The rows are the
//                             credentials list's own (cpl_pathways_taught.js), read when the page opens.
//
// Nothing is stored or sent. Test: tests/cpl_pathways_school.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_SCHOOL) return;
  var FILE = "library/adult-ed-cpl-starting-points/classes_by_credential.json";
  var file = null, reading = null, settled = false;

  function load() {
    if (!reading) reading = new Promise(function (done) { done(typeof window.fetch === "function" ? window.fetch(FILE, { cache: "no-cache" }) : null); })
      .then(function (r) { return r && r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (j) { file = j && j.classes && j.schools ? j : null; settled = true; return !!file; });
    return reading;
  }
  /* The miles between two of the file's places, rounded to ten: an adult school's place is its consortium's or its county's
     (scripts/build_pathways_classes.js), so the pages order by it and print none. Null where the file has no place. */
  function miles(a, b) {
    var P = file && file.points || {}, p = P[a], q = P[b];
    if (a === b) return 0;
    return p && q ? Math.round(Math.sqrt(Math.pow((p[0] - q[0]) * 69, 2) + Math.pow((p[1] - q[1]) * 69.2 * Math.cos((p[0] + q[0]) / 114.6), 2)) / 10) * 10 : null;
  }
  var CLOSE = 40, FAR = 1e4;
  function apart(a, b) { var n = miles(a, b); return n === null ? FAR : n; }
  /* The colleges that teach toward a certification no college credits yet, in credit courses: the reader's own first, then the
     closest to them or to a school, then by name. Null until the file is here. */
  function teaches(title, from) {
    var all = file && file.teach, by = all && Object.prototype.hasOwnProperty.call(all, title) ? all[title] : null;
    if (!by) return file ? [] : null;
    return Object.keys(by).map(function (c) { return { college: c, codes: by[c], here: c === from, far: from ? apart(from, c) : FAR }; })
      .sort(function (x, y) { return y.here - x.here || x.far - y.far || x.college.localeCompare(y.college); });
  }
  function words(t) { return String(t || "").toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length > 1; }); }
  function near(credential, college) {
    var rows = file && Object.prototype.hasOwnProperty.call(file.classes, credential) ? file.classes[credential] : null, at = file && (file.colleges || {})[college], by = {}, out = [];
    if (!rows) return null;
    rows.forEach(function (r) {
      var s = file.schools[r[0]], x = by[r[0]];
      if (miles(s[0], college) === null ? at === undefined || s[1] !== at : miles(s[0], college) > CLOSE) return;
      if (!x) out.push(x = by[r[0]] = { school: s[0], adult: !!s[2], own: s[0] === college, far: apart(s[0], college), names: [] });
      if (x.names.indexOf(r[1]) < 0) x.names.push(r[1]);
    });
    // The class whose name says the credential comes first: Emergency Medical Technician before EMT Refresher.
    var said = words(credential);
    function fits(n) { return words(n).filter(function (w) { return said.indexOf(w) >= 0; }).length; }
    out.forEach(function (x) { x.names.sort(function (a, b) { return fits(b) - fits(a) || a.length - b.length || a.localeCompare(b); }); });
    out.sort(function (x, y) { return y.adult - x.adult || y.own - x.own || x.far - y.far || x.school.localeCompare(y.school); });
    return { all: rows.length, here: out };
  }
  /* The schools a search names, each word of it starting a word of the name: { school, adult, region }, adult schools first.
     A word every school carries (adult, school, college) names none. Null while the file is read. */
  var COMMON = /^(adult|adults|school|schools|education|college|colleges|community|center|noncredit|program|programs|class|classes|the|of|at|and|in|for|unified|district)$/;
  function named(said) {
    var typed = words(said).filter(function (w) { return !COMMON.test(w); }), had = {};
    if (!file) return null;
    return !typed.length ? [] : file.schools.filter(function (s) {
      var own = words(s[0]);
      return !had[s[0]] && typed.every(function (w) { return own.some(function (o) { return o.indexOf(w) === 0; }); }) && (had[s[0]] = true);
    }).map(function (s) { return { school: s[0], adult: !!s[2], region: file.regions[s[1]] || "" }; }).sort(function (a, b) { return b.adult - a.adult || a.school.localeCompare(b.school); });
  }

  // ── The pages ──
  var FEW = 12, NAMES = 3, V = null, now = null, made = null;
  function F() { return window.CPL_PATHWAYS_FRAME; }
  function W() { return window.CPL_PATHWAYS_WAY.words; }
  function R() { return window.CPL_PATHWAYS_SEARCH.rows; }
  function C() { return window.CPL_PATHWAYS_CREDENTIAL; }
  function el(t, c, k) { return F().el(t, c, k); }
  function title(n) { return String(n || "").replace(/^\s*AE:\s*/i, "").replace(/\s+/g, " ").trim(); }

  /* Every school and its classes, turned about from the credentials' rows. leads: the certifications a class leads to that a
     college credits; asks: the ones none does yet; a class of neither leads to no single certification. */
  function index(T, D) {
    if (made && made.T === T) return made;
    var by = {}, list = [];
    function put(p, c) {
      var s = by[p.school], k = title(p.name).toLowerCase().replace(/[^a-z0-9]+/g, ""), x, to;
      if (!s) list.push(s = by[p.school] = { school: p.school, adult: p.adult, region: p.region, county: "", joint: "", had: {}, classes: [] });
      s.county = s.county || p.county || ""; s.joint = s.joint || p.joint || "";
      x = s.had[k] || (s.classes.push(s.had[k] = { name: title(p.name), leads: [], asks: [] }), s.had[k]);
      to = c && ((c.a || []).length ? x.leads : x.asks);
      if (to && to.indexOf(c) < 0) to.push(c);
    }
    D.credentials.concat(T.asks).forEach(function (c) { ((T.rows[c.t] || {}).programs || []).forEach(function (p) { put(p, c); }); });
    T.rest.forEach(function (g) { g.programs.forEach(function (p) { put(p, null); }); });
    list.sort(function (a, b) { return b.adult - a.adult || a.school.localeCompare(b.school); });
    return (made = { T: T, by: by, list: list });
  }
  // The Adult Ed page gives a college its short name (Cabrillo), and its links do too.
  function find(S, n) {
    function plain(x) { return String(x || "").toLowerCase().replace(/\b(college|community|the|of)\b/g, "").replace(/[^a-z0-9]/g, ""); }
    return S.by[n] || S.list.filter(function (s) { return !s.adult && plain(s.school) === plain(n); })[0] || null;
  }
  // How close a college stands to a school: itself, its consortium's, near it, or elsewhere in the state.
  function closeTo(s, college) {
    var n = miles(s.school, college);
    return college === s.school ? 3 : s.joint && now.rows.joint(college) === s.joint ? 2 : (n === null ? s.region && now.rows.region(college) === s.region : n <= CLOSE) ? 1 : 0;
  }
  function closest(s, x) {
    var top = null;
    x.leads.forEach(function (c) {
      c.a.forEach(function (a) {
        var n = now.collegeName(a[0]), o = { cred: c, college: n, units: Number(a[1]) || 0, near: closeTo(s, n), far: apart(s.school, n) };
        if (n && (!top || (Math.max(o.near, 1) - Math.max(top.near, 1) || (o.near < 2 && top.far - o.far) || o.units - top.units || top.college.localeCompare(n)) > 0)) top = o;
      });
    });
    return top;
  }
  // The colleges close to a school, by how many of its certifications each gives credit for.
  function colleges(s) {
    var by = {}, out = [], had = [];
    s.classes.forEach(function (x) { x.leads.forEach(function (c) { if (had.indexOf(c) < 0) had.push(c); }); });
    had.forEach(function (c) { c.a.forEach(function (a) {
      var n = now.collegeName(a[0]), near = n && closeTo(s, n);
      if (near) (by[n] || (out.push(by[n] = { college: n, near: near, far: apart(s.school, n), n: 0 }), by[n])).n++;
    }); });
    return out.sort(function (a, b) { return b.near - a.near || a.far - b.far || b.n - a.n || a.college.localeCompare(b.college); });
  }
  function place(s, near, college) { return near === 2 ? "Same consortium" : near === 3 ? "" : now.rows.region(college) || s.region; }
  function kind(s) { return s.adult ? "Adult school" : "Noncredit program"; }

  // The certifications of a class, each opening the route from it; past the third, one press away.
  function leadsTo(s, list) {
    var box = el("ul", "cplpsc-names");
    function add(from, to) { list.slice(from, to).forEach(function (c) { box.appendChild(el("li", null, [F().word(c.t, function () { now.go({ college: "", cred: c.t, school: s.school }); })])); }); }
    add(0, NAMES);
    if (list.length > NAMES) {
      var li = el("li"), more = F().word(R().num(list.length - NAMES) + " more", function () { box.removeChild(li); add(NAMES); box.children[NAMES].querySelector("button").focus(); });
      more.setAttribute("aria-label", more.textContent + " certifications"); li.appendChild(more); box.appendChild(li);
    }
    return box;
  }
  function paintSchool(s) {
    var w = W(), K = C(), credit = [], asks = [], by = {}, other = [], near = colleges(s);
    s.classes.forEach(function (x) {
      if (x.leads.length) credit.push({ x: x, at: closest(s, x) });
      x.asks.forEach(function (c) { (by[c.t] || (asks.push(by[c.t] = { c: c, names: [] }), by[c.t])).names.push(x.name); });
      if (!x.leads.length && !x.asks.length) other.push(x.name);
    });
    credit.sort(function (a, b) { return b.at.near - a.at.near || b.at.units - a.at.units || a.x.name.localeCompare(b.x.name); });
    asks.sort(function (a, b) { return b.names.length - a.names.length || a.c.t.localeCompare(b.c.t); });
    other.sort(function (a, b) { return a.localeCompare(b); });
    if (!V.share) V.share = K.share(V.at);
    R().fill(V.top, []);
    R().fill(V.credit, credit.length ? [R().heading("Classes that lead to CPL")].concat(K.table("Classes that lead to CPL at " + s.school, ["Class", "Certification", "Closest CPL"], credit, FEW, function (r) {
      var a = r.at, says = (a.units ? "Up to " + w.many(a.units, "unit") + " at " : "") + a.college, b = F().word(says, function () { now.go({ college: a.college, cred: a.cred.t }); });
      b.setAttribute("aria-label", says + ": " + a.cred.t);
      return [K.th(r.x.name), K.td([leadsTo(s, r.x.leads)], "Certification"), K.td([b, el("span", "cplpcr-c", place(s, a.near, a.college))], "Closest CPL")];
    })) : []);
    R().fill(V.near, near.length ? [R().heading("Colleges nearby")].concat(K.table("Colleges near " + s.school + " that give CPL", ["College", "Certifications that earn CPL", "Place"], near, 6, function (r) {
      return [K.th([F().word(r.college, function () { now.go({ college: r.college }); })]), K.td(R().num(r.n), "Certifications that earn CPL"), K.td(place(s, r.near, r.college) || "This college", "Place")];
    })) : []);
    asks.forEach(function (r) { r.at = (teaches(r.c.t, s.school) || [])[0] || null; });
    var taught = asks.some(function (r) { return r.at; });
    R().fill(V.asks, asks.length ? [R().heading("No CPL yet")].concat(K.table("Certifications with no CPL yet", ["Certification", "Class"].concat(taught ? ["Taught at"] : [], ["Request"]), asks, FEW, function (r) {
      var b = r.c.ask ? F().word(r.c.ask.review ? "See its review" : "Request", function () { now.request(r.c, b, r.at && !r.c.ask.review ? r.at.college : ""); }) : null;
      if (b) b.setAttribute("aria-label", b.textContent + ": " + r.c.t + (r.at && !r.c.ask.review ? " at " + r.at.college : ""));
      return [K.th([F().word(r.c.t, function () { now.go({ college: "", cred: r.c.t, school: s.school }); })]), K.td(r.names[0] + (r.names.length > 1 ? " and " + w.many(r.names.length - 1, "more class", "more classes") : ""), "Class")]
        .concat(taught ? [K.td(r.at ? [r.at.college, el("span", "cplpcr-c", w.said(K.few(r.at.codes)))] : "", "Taught at")] : [], [K.td(b ? [b] : "", "Request")]);
    })) : []);
    R().fill(V.other, other.length ? [R().heading("Other classes")].concat(K.table("Classes that lead to no single certification", ["Class"], other, FEW, function (n) { return [K.th(n)]; })) : []);
    // Copy link and Print stand in the first card, as on a credential's and a partner's page: above it runs the header's blue.
    ([V.credit, V.near, V.asks, V.other].filter(function (n) { return n.firstChild; })[0] || V.top).appendChild(V.share);
  }
  function lead(s) {
    var n = s.classes.length, c = s.classes.filter(function (x) { return x.leads.length; }).length, w = W();
    return kind(s) + (s.county ? ", " + s.county + " County" : "") + ". " + (c ? (c === n ? (n === 1 ? "Its class leads" : "Its " + R().num(n) + " classes lead") : R().num(c) + " of " + w.many(n, "class", "classes") + (c === 1 ? " leads" : " lead")) + " to CPL." : w.many(n, "class", "classes") + ", none with CPL yet.") + (s.joint ? " " + s.joint + "." : "");
  }
  // Every school by region, and a search on their names, counties and consortiums.
  function paintList(S) {
    var q = V.q.value.trim().toLowerCase(), at = {}, places = [], n = 0;
    S.list.forEach(function (s) {
      if (q && [s.school, s.county, s.joint].join(" ").toLowerCase().indexOf(q) < 0) return;
      var r = s.region || "Other"; n++;
      (at[r] || (places.push(r), at[r] = [])).push(s);
    });
    places.sort(function (a, b) { return /County$|^Other$/.test(a) - /County$|^Other$/.test(b) || a.localeCompare(b); });
    V.count.textContent = q ? W().many(n, "school") : "";
    R().fill(V.list, places.map(function (r) {
      return el("section", "cplpf-box", [R().heading(r), el("ul", "cplpsc-list", at[r].map(function (s) {
        return el("li", null, [F().word(s.school, function () { now.go({ college: "", site: s.school }); }), el("small", null, (s.adult ? "" : "Noncredit, ") + W().many(s.classes.length, "class", "classes"))]);
      }))]);
    }));
  }
  function make() {
    R().ensureCss(); C().css(); ensureCss();
    V = { top: el("div", "cplpsc-top"), find: el("p", "cplpsc-find"), list: el("div"), credit: el("section", "cplpf-box"), near: el("section", "cplpf-box"), asks: el("section", "cplpf-box"), other: el("section", "cplpf-box"), at: el("p", "cplpcr-at"), bar: el("div", "cplpw-gbar-host") };
    V.q = el("input"); V.q.type = "search"; V.q.id = "cplpsc-q"; V.q.autocomplete = "off";
    V.count = el("span", "cplpsc-count"); V.count.setAttribute("role", "status");
    var l = el("label", null, "School or county"); l.setAttribute("for", "cplpsc-q");
    [l, V.q, V.count].forEach(function (k) { V.find.appendChild(k); });
    V.q.addEventListener("input", function () { if (made) paintList(made); });
    V.page = el("div", "cplpf cplps cplpcr cplpsc", [V.top, V.find, V.list, V.credit, V.asks, V.near, V.other, V.at, V.bar]);
  }
  function draw(ctx) {
    var S, s, key, ready = !!(ctx.rows && ctx.data) && settled;
    if (!V) make();
    if (!settled) load().then(function () { if (now) now.again(); });   // the places, for the closest college
    now = ctx; S = ready ? index(ctx.rows, ctx.data) : null; s = S && ctx.site ? find(S, ctx.site) : null;
    key = JSON.stringify([ctx.site, ready, !!ctx.failed]);
    if (V.key !== key) {
      V.key = key;
      [V.top, V.list, V.credit, V.near, V.asks, V.other].forEach(function (n) { R().fill(n, []); });
      V.find.hidden = !S || !!ctx.site;
      if (!S || ctx.site && !s) R().fill(V.credit, [el("p", "cplpf-big", !S && !ctx.failed ? "Reading the schools\u2026" : S ? "No school by this name teaches toward a certification." : "The list of schools did not load.")]);
      else if (s) { ctx.seat(V.bar); paintSchool(s); }
      else paintList(S);
    }
    F().set({ shape: "small", trail: ctx.trail, title: s ? s.school : ctx.site || "Adult schools and noncredit programs", lead: s ? lead(s) : S && !ctx.site ? W().many(S.list.filter(function (x) { return x.adult; }).length, "adult school") + " and " + W().many(S.list.filter(function (x) { return !x.adult; }).length, "college") + " with noncredit classes that lead to certifications." : "", views: false, ask: true, tools: ctx.tools });
    return V.page;
  }
  function ensureCss() {
    if (document.getElementById("cplpsc-css")) return;
    var IN = "#tab-cpl-pathways .cplpsc ", s = document.createElement("style");
    s.id = "cplpsc-css";
    s.textContent = [
      IN + ".cplpsc-names { list-style:none; margin:0; padding:0; } " + IN + ".cplpsc-names li { margin:0 0 4px; }",
      IN + ".cplpsc-list { list-style:none; margin:0; padding:0; columns:3 240px; column-gap:28px; } " + IN + ".cplpsc-list li { break-inside:avoid; padding:6px 0; } " + IN + ".cplpsc-list small { display:block; color:var(--text-muted); }",
      IN + ".cplpsc-find { display:flex; flex-wrap:wrap; align-items:center; gap:8px 12px; margin:14px 0; } " + IN + ".cplpsc-find[hidden] { display:none; } " + IN + ".cplpsc-find label { font-weight:600; } " + IN + ".cplpsc-find input { flex:0 1 320px; min-height:44px; padding:8px 12px; border:1px solid var(--field-edge, var(--text-muted)); border-radius:8px; background:var(--surface-opaque); color:var(--text-body); font:inherit; } " + IN + ".cplpsc-count { color:var(--text-muted); }",
      IN + ".cplpsc-top ~ .cplpf-box .cplpcr-share { padding:12px 0 0; } " + IN + "section:empty { display:none; }"
    ].join("\n");
    document.head.appendChild(s);
  }

  window.CPL_PATHWAYS_SCHOOL = { load: load, placed: function () { return !!(file && file.points); }, apart: apart, near: near, teaches: teaches, named: named, draw: draw, page: function () { return V && V.page; }, index: index };
})();
