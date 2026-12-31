// cpl_pathways_credential.js: one credential, with the best of every view on one page (Sam, 2026-12-30: "one pathway looks
// like the right idea" and "pick the best features from each view and make sure a version of those are on our views").
//
// #cpl-pathways/credential/<name>, and inside one college #cpl-pathways/college/<College>/credential/<name>; after either,
// /class/<School>, the route from that school's own class: its name first, its region's colleges next, and a page to print
// and hand to the people who finish the class.
//   the route  Class, Certification, Credit, Program, Degree, Work, in the program page's own drawing (Sam's yes to the
//              mock One pathway, five views): each stop opens what it names
//   Credit     the colleges that give credit for it, the picked college first, then its region; then those that teach a
//              course it fits (student, college, standards body)
//   Programs   at a picked college, the programs that credit counts in, or could count in (student, college)
//   Classes    adult schools and noncredit first, the picked college's region first (adult education)
//   Regions    who teaches toward it and who gives credit, by region (employer, workforce board)
//   Skills     as the issuer's exam or standard prints them (employer, standards body)
// One set of data: the Credential Catalog's rows, the Adult Ed page's programs, the pathways' file and the issuers' skills,
// as those pages publish them. It holds no figure of its own and writes nothing.
//
// cpl_pathways.js keeps the address and calls draw(ctx). Of ctx this file reads:
//   name, college, school     the credential's title, the college the page is for and the school the route starts at, or ""
//   credential(name)          the Catalog's record: { t, i, a: [[college, units, courses]], c: [[college, courses]] }, or a
//                             certification no college gives credit for: { t, i, ask }; null where neither holds the name,
//                             undefined while they are read
//   collegeName(k), region(c) a record's college by its number; a college's region, or ""; same(a, b), one college under two spellings
//   far(college)              from a school's own route, how far a college stands from the school (cpl_pathways_school.js), or null
//   classes(name)             { programs: [{ adult, school, name, region, course }] } or null (cpl_pathways_taught.js)
//   skills(record)            a promise of { u, s: [[words, kind, weight]] } or null (library/adopt/credential_skills.json)
//   file()                    a promise of kb/status/program_ladders/search.json, or null
//   countsIn(name), listing(codes)   promises of the college's programs, most courses first
//   credit(record, by), adopt(record, by), evidence(record, course, by), request(record, by)   what each next step opens
//   pick(), trail, tools, go(to), seat(bar)   the College select; the header's; another view; the place of the bar below
// Test: tests/cpl_pathways_credential.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_CREDENTIAL) return;
  var FEW = 6, FEW_SKILLS = 8, V = null, now = null;
  function F() { return window.CPL_PATHWAYS_FRAME; }
  function W() { return window.CPL_PATHWAYS_WAY.words; }
  function R() { return window.CPL_PATHWAYS_SEARCH.rows; }
  function el(t, c, k) { return F().el(t, c, k); }

  // "EMS 50: 3 hours in ...; EMS 51: ...; and 2 more" and "EMS 20, EMS 151": the codes alone, and how many the Catalog left out.
  function rest(list) { return Number((/; and (\d+) more$/.exec(String(list || "")) || [])[1]) || 0; }
  function codes(list) {
    return String(list || "").split(/\s*[;,]\s*/).map(function (x) { return x.split(":")[0].replace(/[\s\u00a0]+/g, " ").trim(); }).filter(function (x, i, all) { return x && !/^and \d+ more$/.test(x) && /\d/.test(x) && all.indexOf(x) === i; }).sort(function (a, b) { return a.localeCompare(b, "en", { numeric: true }); });
  }
  /* What the page says, from the records alone. here: the picked college's own credit; could: the courses it teaches that
     the credential fits; credit: every college that gives credit, the picked one first, then the closest to the school the
     route starts from, then its region, then by units. */
  // Where no college credits it yet: the colleges that credit course credentials in the same work, the most of them first.
  function related(ctx, title, region) {
    var list = ((window.CPL_PATHWAYS_TAUGHT || {}).RELATED || {})[title] || [], by = {}, out = [];
    list.forEach(function (t) {
      var x = ctx.credential(t);
      ((x && x.a) || []).forEach(function (a) {
        var n = ctx.collegeName(a[0]);
        if (!by[n]) out.push(by[n] = { college: n, titles: [], units: 0, near: !!region && ctx.region(n) === region, here: !!ctx.college && ctx.same(n, ctx.college) });
        by[n].titles.push(t); by[n].units += Number(a[1]) || 0;
      });
    });
    return out.sort(function (x, y) { return y.here - x.here || y.titles.length - x.titles.length || y.near - x.near || y.units - x.units || x.college.localeCompare(y.college); });
  }
  function model(ctx, c) {
    var t = ctx.classes(c.t), all = (t && t.programs) || [], own = ctx.school ? all.filter(function (p) { return p.school === ctx.school || ctx.same(p.school, ctx.school); }) : [], rows;
    var region = ctx.college ? ctx.region(ctx.college) : own.length ? own[0].region : "";
    var far = own.length && ctx.far || function () { return 0; };
    rows = (c.a || []).map(function (a) { var n = ctx.collegeName(a[0]); return { college: n, far: far(n), units: Number(a[1]) || 0, codes: codes(a[2]), more: rest(a[2]), near: !!region && ctx.region(n) === region, here: !!ctx.college && ctx.same(n, ctx.college) }; });
    rows.sort(function (x, y) { return y.here - x.here || x.far - y.far || y.near - x.near || y.units - x.units || x.college.localeCompare(y.college); });
    var programs = all.map(function (p) { return { own: own.indexOf(p) >= 0, adult: p.adult, school: p.school, name: p.name, region: p.region, course: p.course || "", near: !!region && p.region === region }; });
    programs.sort(function (x, y) { return y.own - x.own || y.near - x.near || y.adult - x.adult || x.school.localeCompare(y.school) || x.name.localeCompare(y.name); });
    var fits = (c.c || []).map(function (x) { var n = ctx.collegeName(x[0]); return { college: n, far: far(n), codes: codes(x[1]), near: !!region && ctx.region(n) === region, here: !!ctx.college && ctx.same(n, ctx.college) }; });
    fits.sort(function (x, y) { return y.here - x.here || x.far - y.far || y.near - x.near || x.college.localeCompare(y.college); });
    return { title: c.t, issuer: c.i || "", ask: c.ask || null, region: region, school: own.length ? programs[0] : null, credit: rows, related: rows.length ? [] : related(ctx, c.t, region), here: rows[0] && rows[0].here ? rows[0] : null, fits: fits, could: fits[0] && fits[0].here ? fits[0].codes : [],
      classes: programs, adult: programs.filter(function (p) { return p.adult; }).length, regions: regionsOf(ctx, rows, fits, programs, region) };
  }
  // Each region with a class, a college that gives credit or one that could: how many of each, the picked college's first.
  function regionsOf(ctx, credit, fits, classes, mine) {
    var by = {};
    function at(g) { return by[g] || (by[g] = { region: g, classes: 0, credit: 0, fits: 0 }); }
    classes.forEach(function (p) { if (p.region) at(p.region).classes++; });
    [["credit", credit], ["fits", fits]].forEach(function (k) { k[1].forEach(function (r) { var g = ctx.region(r.college); if (g) at(g)[k[0]]++; }); });
    return Object.keys(by).map(function (g) { return by[g]; }).sort(function (x, y) { return (y.region === mine) - (x.region === mine) || y.credit - x.credit || y.classes - x.classes || x.region.localeCompare(y.region); });
  }
  /* Where the credit leads at the picked college: the program that lists the most of its courses (of two alike, the one
     whose pathway goes furthest, then the one whose name says more of the credential's, from its first award: EMT leads to
     Emergency Medical Services), the last degree of that pathway, and the careers it names. list: the
     college's programs with the courses each lists; file: every program in its pathway, a bachelor's that several reach
     named by the others. */
  var RANK = { before: 0, other: 1, certificate: 1, associate: 2, bachelor: 3 };
  function reach(file, college, list, title) {
    var said = wordsIn(title);
    function near(t) { return wordsIn(t).filter(function (x) { return said.indexOf(x) >= 0; }).length; }
    var at = file && Array.isArray(file.rows) ? file.colleges.indexOf(college) : -1, by = {};
    if (at >= 0) file.rows.forEach(function (r) { if (r[0] === at) r[3].forEach(function (s) { if (s[1]) by[s[1]] = { control: s[1], title: s[2], level: file.levels[s[0]] || "other", careers: s[3] || [], row: r }; }); });
    var best = list.map(function (p) {
      var own = by[p.control], way = !own ? [] : own.row[3].map(function (s) { return by[s[1]]; }).concat((own.row[4] || []).map(function (c) { return by[c]; })).filter(Boolean);
      var after = way.filter(function (s) { return RANK[s.level] > RANK[own.level]; }).sort(function (x, y) { return RANK[x.level] - RANK[y.level]; });
      return { program: p, level: own ? own.level : "", next: after, top: after[after.length - 1] || null, work: [own].concat(after.slice().reverse()).filter(function (s) { return s && s.careers.length; })[0] || null };
    }).sort(function (x, y) { return y.program.codes.length - x.program.codes.length || (RANK[(y.top || y).level] || 0) - (RANK[(x.top || x).level] || 0) || near(y.program.title) - near(x.program.title) || (RANK[x.level] || 0) - (RANK[y.level] || 0) || x.program.title.localeCompare(y.program.title); });
    return best[0] || null;
  }
  function wordsIn(t) { return String(t || "").toLowerCase().split(/[^a-z0-9]+/).filter(function (x, i, all) { return x.length > 3 && all.indexOf(x) === i; }); }
  var AWARD = { before: "noncredit program", other: "program", certificate: "certificate", associate: "associate degree", bachelor: "bachelor\u2019s degree" };
  function awardOf(level) { return AWARD[level] || "program"; }
  function shown(t) { var T = window.CPL_PATHWAYS_TAB || {}; return T._shownTitle ? T._shownTitle(t) : t; }
  function some(list, one) { return list.length < 2 ? "" : "and " + W().many(list.length - 1, "more " + one); }
  /* The stops of the route, each with what it opens. to: where the credit leads (reach), undefined while it is read. */
  function stops(m, ctx, to) {
    var w = W(), out = [], c = m.classes[0], n = m.credit.length, p = to && to.program, top = to && to.top, then = to ? to.next.filter(function (s) { return s !== top || s.level !== "bachelor"; }).map(function (s) { return awardOf(s.level); }) : [];
    function stop(name, strong, text, press) { out.push({ name: name, strong: strong, text: text || "", to: !!press, press: press }); }
    function open(control, at) { return function () { ctx.go({ college: ctx.college, control: control, at: at || "" }); }; }
    if (c) stop("Class", c.school, m.school || m.classes.length < 2 ? c.name : some(m.classes, "program"), function () { reveal(V.classes); });
    out.push({ name: "Certification", strong: m.title, text: m.issuer, at: true });
    if (m.here) stop("Credit", m.here.units ? "Up to " + w.amount(m.here.units, null, "units") : "Credit", (m.here.codes.length ? w.said(few(m.here.codes, m.here.more)) + " at " : "At ") + w.short(ctx.college), function () { reveal(V.credit); });
    else if (ctx.college) stop("Credit", "No CPL yet", m.could.length ? w.said(few(m.could)) + (m.could.length === 1 ? " fits it" : " fit it") : "", function () { reveal(V.credit); });
    else stop("Credit", n ? w.many(n, "college") : "No college yet", n ? w.short(m.credit[0].college) + (n > 1 ? " " + some(m.credit, "college") : "") : "", n ? function () { reveal(V.credit); } : null);
    if (!ctx.college) { if (n || m.fits.length) stop("Program", "Pick a college", "", ctx.pick); return out; }
    if (!p) return out;
    if (top || !/^(associate|bachelor)$/.test(to.level)) stop("Program", p.title, w.upper(awardOf(to.level)) + (then.length ? ", then the " + w.said(then.filter(function (x, i) { return then.indexOf(x) === i; })) : ""), open(p.control));
    if (top) stop("Degree", shown(top.title), w.upper(awardOf(top.level)), open(top.control));
    else if (/^(associate|bachelor)$/.test(to.level)) stop("Degree", p.title, w.upper(awardOf(to.level)), open(p.control));
    if (to.work) stop("Work", w.upper(to.work.careers[0]), some(to.work.careers, "career"), open(to.work.control, "career"));
    return out;
  }
  // The first three of more than four. more: the ones the Catalog's own list left out.
  function few(list, more) { return list.length + (more || 0) > 4 ? named(list.slice(0, 3), list.length - Math.min(3, list.length) + (more || 0)) : named(list, more); }
  function named(list, more) { return more && list.length ? list.concat(R().num(more) + " more") : list; }
  // A stop that names a part of this page brings it into sight, with its heading in the keyboard's hands.
  function reveal(part) { var h = part.querySelector("h3"); if (!h) return; h.tabIndex = -1; if (part.scrollIntoView) part.scrollIntoView({ block: "start" }); h.focus({ preventScroll: true }); }
  function paintRoute(m, ctx, to) {
    var had = V.route.contains(document.activeElement), i = had ? [].indexOf.call(V.route.querySelectorAll("button"), document.activeElement) : -1, b;
    if (!V.share) V.share = share();
    R().fill(V.route, [window.CPL_PATHWAYS_WAY.route(stops(m, ctx, to), "The route"), m.school ? el("p", "cplpcr-share", [F().word("All classes at " + m.school.school, function () { ctx.go({ college: "", site: m.school.school }); })]) : null, V.share]);
    if (had && (b = V.route.querySelectorAll("button")[i])) b.focus({ preventScroll: true });
  }
  /* The page to hand on: its address copied, or the page on paper (what stays off it: ensureCss). The browser may refuse
     the clipboard, so the address then stands there to select. */
  function share(line) {
    var said = el("span", "cplpcr-said"), copy = F().word("Copy link", function () {
      var at = window.location.href;
      function shown(t) { said.textContent = t; }
      try { navigator.clipboard.writeText(at).then(function () { shown("Copied"); }, function () { shown(at); }); } catch (e) { shown(at); }
    }), print = F().word("Print", function () { (line || V.at).textContent = window.location.href; if (typeof window.print === "function") window.print(); });
    copy.setAttribute("aria-label", "Copy link to this page"); print.setAttribute("aria-label", "Print this page"); said.setAttribute("role", "status");
    return el("p", "cplpcr-share", [copy, print, said]);
  }
  function lead(m) {
    var n = m.credit.length, f = m.fits.length, w = W();
    var says = m.ask && m.ask.review ? "A college\u2019s record of it is being reviewed." : n ? w.many(n, "college") + (n === 1 ? " gives" : " give") + " credit for it" + (f ? ", and " + R().num(f) + " more could adopt it" : "") + "." : "No California community college gives credit for it yet.";
    return (m.issuer ? m.issuer + ". " : "") + says;
  }
  // The first few rows, and the rest one press away in the same place.
  function table(cap, heads, rows, few, cells) {
    var t = el("table", "cplpcr-t"), body = el("tbody"), box = el("div", "cplpcr-wrap", [t]), more, kids = [box];
    t.appendChild(el("caption", null, cap));
    t.appendChild(el("thead", null, [el("tr", null, heads.map(function (h) { var x = el("th", null, h); x.setAttribute("scope", "col"); return x; }))]));
    t.appendChild(body);
    function add(from, to) { rows.slice(from, to).forEach(function (r) { body.appendChild(el("tr", null, cells(r))); }); }
    add(0, few);
    if (rows.length > few) {
      more = F().word("See all " + R().num(rows.length), function () { add(few); more.parentNode.removeChild(more); var a = body.rows[few].cells[0]; a = a.querySelector("button, a") || a; if (a.tagName === "TH") a.tabIndex = -1; a.focus(); });
      more.setAttribute("aria-label", "See all " + R().num(rows.length) + ": " + cap);
      kids.push(more);
    }
    return kids;
  }
  function td(k, label) { var x = el("td", null, k); x.setAttribute("data-l", label); return x; }
  function th(k) { var x = el("th", null, k); x.setAttribute("scope", "row"); return x; }

  // A list whose file could not be read says so under its own heading.
  function unread(ctx, host, heading, what) {
    if (now === ctx) R().fill(host, [heading, el("p", null, "The " + what + " did not load. Reload to try again.")]);
  }
  // The colleges that already teach toward it, for credit: each can be asked. The list comes with the classes' own file:
  // null where that file could not be read, none where it names no college.
  function paintTeaches(m, ctx, c) {
    var host = el("div", "cplpcr-teach"), ask = m.ask && !m.ask.review, head = el("h4", "cplpf-h3", "Colleges that teach it");
    function failed() { unread(ctx, host, head, "colleges"); }
    ctx.teaches(m.title).then(function (list) {
      if (!list) return failed();
      if (now !== ctx || !list.length) return;
      R().fill(host, [head].concat(table("Colleges that teach toward " + m.title, ["College", "Courses"].concat(ask ? ["Request"] : []), list, FEW, function (r) {
        var b = ask ? F().word("Request", function () { ctx.request(c, b, r.college); }) : null;
        if (b) b.setAttribute("aria-label", "Request: " + m.title + " at " + r.college);
        return [th([F().word(r.college, function () { ctx.go({ college: r.college, cred: m.title }); })]), td(W().said(few(r.codes)), "Courses")].concat(b ? [td([b], "Request")] : []);
      })));
    }, failed);
    return host;
  }
  function paintCredit(m, ctx, c) {
    var kids = [R().heading("Credit")], b, e, w = W();
    if (m.here) {
      b = F().next("Get credit", function () { ctx.credit(c, b); });
      b.setAttribute("aria-label", "Get credit: " + m.title + " at " + ctx.college);
      kids.push(el("p", "cplpf-big", [el("b", null, (m.here.units ? "Up to " + w.amount(m.here.units, null, "units") : "Credit") + " at " + ctx.college), m.here.codes.length ? ": " + w.said(named(m.here.codes, m.here.more)) + "." : "."]), el("p", "cplps-acts", [b]));
    } else if (m.ask) {
      b = F().next(m.ask.review ? "See its review" : "Request", function () { ctx.request(c, b); });
      b.setAttribute("aria-label", b.textContent + ": " + m.title);
      kids.push(el("p", "cplpf-big", m.ask.review ? "A college\u2019s record of it is being reviewed." : "No California community college gives credit for it yet."), el("p", "cplps-acts", [b]));
    } else if (ctx.college && m.could.length) {
      b = F().next("Request Adopt", function () { ctx.adopt(c, b); });
      b.setAttribute("aria-label", "Request Adopt: " + m.title + " at " + ctx.college);
      if (F().say.view === "college") { e = F().word("Evidence", function () { ctx.evidence(c, m.could[0], e); }); e.setAttribute("aria-label", "Evidence: " + m.title + " beside " + m.could[0] + " at " + ctx.college); }
      kids.push(el("p", "cplpf-big", [el("b", null, ctx.college + " gives no credit for it yet."), " It teaches " + w.said(m.could) + "."]), el("p", "cplps-acts", [b, e]));
    } else if (ctx.college) kids.push(el("p", "cplpf-big", ctx.college + " gives no credit for it yet."));
    function rows(cap, list, units) {
      return table(cap, ["College", "Courses"].concat(units ? ["Units"] : []), list, FEW, function (r) {
        return [th([F().word(r.college, function () { ctx.go({ college: r.college, cred: m.title }); })]), td(r.codes.length ? w.said(named(r.codes, r.more)) : "", "Courses")].concat(units ? [td(r.units ? w.amount(r.units, null, "units") : "TBA", "Units")] : []);
      });
    }
    if (!m.credit.length && ctx.teaches) kids.push(paintTeaches(m, ctx, c));
    if (m.related.length) kids = kids.concat([el("h4", "cplpf-h3", "Related credit")], table("Credit related to " + m.title, ["College", "Courses", "Units"], m.related, FEW, function (r) {
      return [th(r.college), td(r.titles.map(function (t) { return el("div", null, [F().word(t, function () { ctx.go({ college: ctx.college, cred: t }); })]); }), "Courses"), td(r.units ? w.amount(r.units, null, "units") : "", "Units")];
    }));
    if (m.credit.length) kids = kids.concat([el("h4", "cplpf-h3", "Colleges that give credit")], rows("Colleges that give credit for " + m.title, m.credit, true));
    if (m.fits.length) kids.push(el("div", "cplpcr-could", [el("h4", "cplpf-h3", "Colleges that could adopt it")].concat(rows("Colleges that could adopt " + m.title, m.fits, false))));
    R().fill(V.credit, kids);
  }
  /* The programs that list the courses, and with them the rest of the route: both wait for the college's own records. */
  function paintPrograms(m, ctx) {
    var ask = !ctx.college ? null : m.here ? ctx.countsIn(m.title) : m.could.length ? ctx.listing(m.could) : null, w = W();
    if (!ask) { R().fill(V.programs, []); return; }
    R().fill(V.programs, [R().heading("Programs"), el("p", "cplpf-quiet", "Reading the programs\u2026")]);
    Promise.all([ask, ctx.file()]).then(function (got) {
      var list = got[0];
      if (now !== ctx) return;
      paintRoute(m, ctx, reach(got[1], ctx.college, list, m.title));
      R().fill(V.programs, [R().heading("Programs")].concat(!list.length ? [el("p", null, "No program on file at " + ctx.college + " lists these courses.")]
        : [el("p", null, (m.here ? "Counts in " : "Could count in ") + w.many(list.length, "program") + " at " + ctx.college + ".")].concat(table("Programs at " + ctx.college, ["Program", "Award", "Courses"], list, FEW, function (p) {
          return [th([F().word(p.title, function () { ctx.go({ college: ctx.college, control: p.control }); })]), td(w.award(p.award) || p.award, "Award"), td(w.said(p.codes), "Courses")];
        }))));
    }, function () {
      if (now === ctx) V.key = null;   // opened again, the page asks again
      unread(ctx, V.programs, R().heading("Programs"), "programs");
    });
  }
  function paintClasses(m, ctx) {
    var w = W(), nc = m.classes.length - m.adult;
    if (!m.classes.length) { R().fill(V.classes, []); return; }
    R().fill(V.classes, [R().heading("Classes"), el("p", null, w.said([m.adult ? w.many(m.adult, "adult ed program") : "", nc ? w.many(nc, "noncredit program") : ""].filter(Boolean)) + (m.classes.length === 1 ? " teaches" : " teach") + " toward it" + (m.region ? ", " + m.region + " first." : "."))]
      .concat(table("Classes toward " + m.title, ["School or college", "Program", "Region"], m.classes, FEW, function (p) {
        return [th([F().word(p.school, function () { ctx.go({ college: ctx.college, cred: m.title, school: p.school }); })]), td([p.name, p.course ? el("span", "cplpcr-c", "Its course: " + p.course) : null].filter(Boolean), "Program"), td(p.region, "Region")];
      })));
  }
  // Who teaches toward it, who gives credit and who could, by region: a workforce board's or an employer's own view of it.
  function paintRegions(m) {
    if (m.regions.length < 2) { R().fill(V.regions, []); return; }
    R().fill(V.regions, [R().heading("Regions")].concat(table(m.title + " by region", ["Region", "Classes", "Give credit", "Could adopt"], m.regions, 12, function (r) {
      return [th(r.region), td(R().num(r.classes), "Classes"), td(R().num(r.credit), "Give credit"), td(R().num(r.fits), "Could adopt")];
    })));
  }
  function paintSkills(m, ctx, c) {
    R().fill(V.skills, []);
    ctx.skills(c).then(function (s) {
      if (now !== ctx || !s || !(s.s || []).length) return;
      var ul = el("ul", "cplpcr-skills"), all = s.s, more, a, kids;
      function add(from, to) { all.slice(from, to).forEach(function (x) { ul.appendChild(el("li", null, [x[0], x[2] ? el("span", "cplpcr-c", String(x[2])) : null].filter(Boolean))); }); }
      add(0, FEW_SKILLS);
      kids = [R().heading("Skills"), ul];
      if (all.length > FEW_SKILLS) { more = F().word("See all " + R().num(all.length), function () { add(FEW_SKILLS); more.parentNode.removeChild(more); }); more.setAttribute("aria-label", "See all " + R().num(all.length) + " skills"); kids.push(more); }
      if (/^https:/.test(s.u || "")) { a = el("a", null, "Source"); a.href = s.u; a.target = "_blank"; a.rel = "noopener"; a.setAttribute("aria-label", "Source of these skills"); kids.push(el("p", "cplpf-quiet", a)); }
      R().fill(V.skills, kids);
    }, function () {});
  }
  function make() {
    R().ensureCss(); ensureCss();
    V = { route: el("section", "cplpy cplpcr-route"), bar: el("div", "cplpw-gbar-host"), at: el("p", "cplpcr-at"), regions: el("section", "cplpf-box cplpcr-regions"), credit: el("section", "cplpf-box"), programs: el("section", "cplpf-box"), classes: el("section", "cplpf-box cplpcr-classes"), skills: el("section", "cplpf-box cplpcr-skillbox") };
    V.page = el("div", "cplpf cplps cplpcr", [V.route, V.credit, V.programs, V.classes, V.regions, V.skills, V.at, V.bar]);
  }
  function draw(ctx) {
    var c = ctx.credential(ctx.name), m, key;
    if (!V) make();
    key = JSON.stringify([ctx.name, ctx.college, ctx.school, c === undefined ? 0 : c ? 1 : 2, !!ctx.classes(ctx.name), !!ctx.far, F().say.view]);
    if (V.key !== key) {
      V.key = key; now = ctx;
      if (!c) { [V.route, V.programs, V.classes, V.regions, V.skills].forEach(function (n) { R().fill(n, []); }); R().fill(V.credit, [el("p", "cplpf-big", c === null ? "The Credential Catalog holds no credential by this name." : "Reading the credential\u2026")]); }
      else { m = V.m = model(ctx, c); ctx.seat(V.bar); paintRoute(m, ctx); paintCredit(m, ctx, c); paintPrograms(m, ctx); paintClasses(m, ctx); paintRegions(m); V.page.classList.toggle("cplpcr-own", !!m.school); paintSkills(m, ctx, c); }
    }
    F().set({ shape: "small", trail: ctx.trail, title: c ? (V.m.school ? V.m.school.school + ": " : "") + c.t : ctx.name, lead: c ? lead(V.m) : "", views: true, ask: true, tools: ctx.tools });
    return V.page;
  }
  function ensureCss() {
    if (document.getElementById("cplpcr-css")) return;
    var IN = "#tab-cpl-pathways .cplpcr ", s = document.createElement("style");
    s.id = "cplpcr-css";
    s.textContent = [
      IN + ".cplpcr-t { width:100%; border-collapse:collapse; table-layout:fixed; } " + IN + ".cplpcr-t :is(th, td) { padding:8px 10px 8px 0; text-align:left; vertical-align:top; border-bottom:1px solid var(--border-subtle); overflow-wrap:break-word; }",
      IN + ".cplpcr-t thead th { color:var(--text-muted); font-weight:600; } " + IN + ".cplpcr-t tbody th { font-weight:600; }",
      IN + ".cplpcr-c { display:block; color:var(--text-muted); }",
      // The heading over a table names it on the page; its caption names it to a screen reader.
      IN + ".cplpcr-t caption { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }",
      IN + ".cplpcr-route { margin:14px 0; border:1px solid var(--border); border-radius:14px; background:var(--surface-opaque); overflow:hidden; } " + IN + ".cplpcr-route .cplpy-path { border-bottom:0; }",
      IN + ".cplpcr-share { display:flex; flex-wrap:wrap; gap:4px 18px; margin:0; padding:0 18px 12px; } " + IN + ".cplpcr-said { color:var(--text-muted); overflow-wrap:anywhere; } " + IN + ".cplpcr-at { display:none; }",
      // The line under each stop stays on a phone and on paper: which courses, which award.
      IN + ".cplpcr-route button.cplpy-at:not([aria-current]) span { display:block; }",
      /* On paper: the route, who gives credit and what it counts toward, with the page's address. The controls stay off it,
         and so does what a college or a workforce board reads; a school's own page leaves the other schools out too. */
      "@media print { " + IN + ":is(.cplpcr-share, .cplpcr-could, .cplps-acts, .cplpf-box > .cplpf-word, .cplpcr-regions, .cplpw-gbar-host), .cplpcr-own :is(.cplpcr-classes, .cplpcr-skillbox), #cpl-pathways-root :is(.cplpf-trail, .cplpf-tools, .cplpf-guide) { display:none !important; } " +
        IN + ".cplpcr-at { display:block; margin:12px 0 0; overflow-wrap:anywhere; } " + IN + ".cplpf-box { padding:0; border:0; margin:14px 0; } " + IN + ":is(tr, li, .cplpcr-route) { break-inside:avoid; } " + IN + ":is(h3, h4) { break-after:avoid; } " + IN + ".cplpcr-t :is(th, td) { padding-top:5px; padding-bottom:5px; } }",
      IN + ".cplpcr-skills { margin:0 0 10px; padding-left:1.2em; line-height:1.5; } " + IN + ".cplpcr-skills .cplpcr-c { display:inline; margin-left:8px; }",
      IN + "a { color:var(--cobalt); font-weight:600; text-decoration:none; } " + IN + "a:is(:hover, :focus-visible) { text-decoration:underline; }",
      "@media (max-width:560px) { " + IN + ".cplpcr-t :is(tbody, tr, th, td) { display:block; width:auto; } " + IN + ".cplpcr-t thead { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); } " + IN + ".cplpcr-t :is(tbody th, td) { border:0; padding:2px 0; } " + IN + ".cplpcr-t tbody tr { padding:10px 0; border-bottom:1px solid var(--border-subtle); } " + IN + ".cplpcr-t td[data-l]:not(:empty, [data-l=Request])::before { content:attr(data-l); display:block; font-size:13px; color:var(--text-muted); } " + IN + ".cplpcr-t td:empty { display:none; } }"
    ].join("\n");
    document.head.appendChild(s);
  }
  window.CPL_PATHWAYS_CREDENTIAL = { few: few, draw: draw, page: function () { return V && V.page; }, model: model, codes: codes, reach: reach, table: table, td: td, th: th, share: share, css: ensureCss };
})();
