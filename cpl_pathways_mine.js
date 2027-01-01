// cpl_pathways_mine.js: the cards of a college's own staff, on the college's page in CPL Pathways (Sam, 2027-01-01, on My
// College: "originally intended to serve as a homepage for college staff to work on cpl").
//
// #cpl-pathways/college/<name>, View as College. The student's page and a partner's draw none of them. Next steps comes
// first; then the credentials and the programs to adopt (cpl_pathways_college.js); then Records to review, Progress, CPL
// funding and MAP contacts.
//
// EVERY FIGURE IS COMPUTED AND OPENS WHAT IT COUNTS, in the side panel beside the page. A step shows only where it fits the
// college and its source has answered. What did not load is said once, in its card, and never reads as nothing left. A
// figure withheld for fewer than 10 students reads <10, never 0.
//
// Beside what every part of that page reads of ctx, this file reads:
//   facts()                   My College's facts for the college (college_briefing.js, facts): undefined while they are
//                             read, null where that file did not load
//   panel                     open(title, line, opener), close(), and over(): whether the panel covers the page
//   cplPage(host, opener, t)  the college's CPL page in the bottom bar, under the title t
// Test: tests/cpl_pathways_mine.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_MINE) return;
  var STEPS = 5, FEW = 20;
  var MAP = "https://mappingarticulatedpathways.azurewebsites.net/modules/security/Login.aspx";   // where a college signs in to MAP
  var FAILED = "Part of this did not load. Reload to try again.";
  var IN = "#tab-cpl-pathways .cplpc", SIDE = ".cplpw-panel .cplpm";
  var CSS = [
    IN + " a.cplpf-go { text-decoration:none; }",
    IN + " .cplpm-figs { list-style:none; margin:10px 0 0; padding:0; display:flex; flex-wrap:wrap; gap:14px 44px; }",
    IN + " .cplpm-figs[hidden], " + IN + " .cplpm-says[hidden] { display:none; }",
    IN + " .cplpm-fig b { display:block; font:700 2rem/1.15 \"Playfair Display\", Georgia, serif; color:var(--seal-blue-text); }",
    IN + " .cplpm-fig span { font-weight:600; }",
    IN + " .cplpm-fig:hover, " + IN + " .cplpm-fig:focus-visible { text-decoration:none; }",
    IN + " .cplpm-fig:hover span, " + IN + " .cplpm-fig:focus-visible span { text-decoration:underline; text-underline-offset:3px; }",
    IN + " .cplpm-says { margin:12px 0 0; }",
    IN + " .cplpm-line { margin:8px 0 0; overflow-wrap:anywhere; }",
    IN + " .cplpm-two .cplps-more { margin-top:12px; }",
    IN + " .cplpm-two { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:0 20px; }",
    IN + " .cplpm-two[hidden] { display:none; }",
    IN + " .cplpm-two .cplpf-box:only-child, " + IN + " .cplpm-two .cplpf-box[hidden] + .cplpf-box { grid-column:1 / -1; }",
    "@container cplpf (max-width:760px) { " + IN + " .cplpm-two { grid-template-columns:minmax(0, 1fr); } }",
    /* In the side panel, which stands on the page's own body: the words that act look as they do on the page. */
    SIDE + " { display:grid; grid-template-columns:minmax(0, 1fr); gap:14px; padding-top:10px; }",
    SIDE + " p { margin:0; overflow-wrap:anywhere; }",
    SIDE + " .cplpf-word { display:inline-block; min-width:24px; min-height:24px; margin:0; padding:0; border:0; background:none; font:inherit; font-weight:600; color:var(--link-text, var(--cobalt)); text-align:left; text-decoration:none; text-underline-offset:3px; overflow-wrap:anywhere; cursor:pointer; }",
    SIDE + " .cplpf-word:hover, " + SIDE + " .cplpf-word:focus-visible { text-decoration:underline; }",
    SIDE + " .cplpf-word:focus-visible { outline:2px solid var(--focus-ring, var(--cobalt)); outline-offset:2px; }",
    SIDE + " .cplpf-word[hidden] { display:none; }",
    SIDE + " ul { list-style:none; margin:0; padding:0; }",
    SIDE + " .cplps-rows > li { margin:0; padding:11px 0; border-top:1px solid var(--border); }",
    SIDE + " .cplps-rows > li:first-child { padding-top:0; border-top:0; }",
    SIDE + " .cplps-rows strong { display:block; color:var(--text-strong); }",
    SIDE + " .cplps-rows li li { margin:4px 0 0; padding-left:14px; border-left:2px solid var(--border); }",
    SIDE + " .cplps-more { display:flex; flex-wrap:wrap; gap:4px 20px; }",
    SIDE + " .cplpm-quiet { font-size:.92rem; color:var(--text-muted); }",
    SIDE + " h3 { margin:6px 0 0; }",
    SIDE + " dl { margin:0; }",
    SIDE + " dl > div { display:grid; grid-template-columns:minmax(0, 1fr) auto; gap:2px 16px; padding:9px 0; border-top:1px solid var(--border); }",
    SIDE + " dl > div:first-child { border-top:0; }",
    SIDE + " dt { overflow-wrap:anywhere; }",
    SIDE + " dt .cplpm-quiet { display:block; }",
    SIDE + " dd { margin:0; font-weight:700; color:var(--text-strong); font-variant-numeric:tabular-nums; text-align:right; }",
    SIDE + " dl.met > div { grid-template-columns:minmax(0, 1fr) auto 4.5em; }",
    SIDE + " dd.says { font-weight:400; color:var(--text-body); text-align:left; }"
  ].join("\n");
  function kit() { return window.CPL_PATHWAYS_FRAME; }
  function words() { return window.CPL_PATHWAYS_WAY.words; }
  function K() { return window.CPL_PATHWAYS_SEARCH.rows; }
  function el(tag, cls, kids) { return kit().el(tag, cls, kids); }
  function num(n) { return K().num(n); }
  function many(n, one, more) { return words().many(n, one, more); }
  // A figure of people: null is withheld, and so is a count under ten that a file carries plain.
  function small(n) { return n == null || n > 0 && n < 10 ? "<10" : num(n); }

  var V = null, now = null, at = null;   // now: the last ctx; at: what the cards on screen are drawn from
  function ensureCss() {
    if (document.getElementById("cplpm-css")) return;
    var st = document.createElement("style");
    st.id = "cplpm-css"; st.textContent = CSS;
    document.head.appendChild(st);
  }
  function make() {
    ensureCss();
    V = { steps: el("section", "cplpf-box"), records: el("section", "cplpf-box"), progress: el("section", "cplpf-box"), funding: el("section", "cplpf-box"), contacts: el("section", "cplpf-box"), bar: el("div", "cplpw-gbar-host") };
    V.two = el("div", "cplpm-two", [V.funding, V.contacts]);
    return V;
  }

  /* ── What the cards say, as plain lists ── */
  /* The next steps, in the order ruled (Sam, 2027-01-01), five at most: { t, who, says, to }. says is the line's parts, a
     figure in a list of its own; to is what both controls of a row do: adopt, map, or the name of a panel. */
  function steps(o) {
    var W = words(), f = o.facts || {}, c = (o.recs || [])[0], credit = f.credit || {}, m = f.military || {}, open = f.signedIn && (f.contacts || {}).blank || [], items = drafted(f), out = [], n;
    if (c) out.push({ t: "Adopt " + c.t, who: c.i, says: [W.short(o.college) + " teaches " + K().taught(c.course) + ". ", [many(c.n, "college")], c.n === 1 ? " gives CPL." : " give CPL."], to: "adopt" });
    if (credit.waiting > 0) {
      n = f.waiting && f.waiting.students;
      out.push({ t: "Review waiting credit", who: "Students", says: [[many(credit.waiting, "unit")]].concat(n ? [" for ", ["at least " + num(n) + " students"]] : [], credit.waiting === 1 ? " needs a decision." : " need a decision."), to: "credit" });
    }
    if (m.vets > 0 && m.jst != null && m.jst < m.vets) {
      out.push({ t: "Upload Joint Services Transcripts", who: "Veterans", says: m.vets < 10 ? ["Some veterans have none in MAP."] : [[small(m.jst) + " of " + num(m.vets) + " veterans"], m.jst === 1 ? " has one in MAP." : " have one in MAP."], to: "map" });
    }
    if (m.basic === "not") out.push({ t: "Set the basic training default", who: "Veterans", says: ["Not set up yet."], to: "map" });
    if (o.low) out.push({ t: "Review program records", who: "Catalog", says: [[many(o.low, "program")], o.low === 1 ? " has low confidence." : " have low confidence."], to: "low" });
    else if (o.absent.length) out.push({ t: "Review program records", who: "Catalog", says: [[many(o.absent.length, "program")], o.absent.length === 1 ? " is not in the current catalog." : " are not in the current catalog."], to: "absent" });
    else if (items.n) out.push({ t: "Review program records", who: "Catalog", says: [[many(items.n, "item")], " in " + many(items.programs, "program") + (items.n === 1 ? " needs review." : " need review.")], to: "items" });
    if (open.length) {
      out.push({ t: "Fill open MAP roles", who: "Contacts", says: [[many(open.length, "role")], (open.length === 1 ? " is open" : " are open") + (open.length < 4 ? ": " + W.said(open.map(function (r) { return role(r.label); })) : "") + "."], to: "map" });
    }
    return out.slice(0, STEPS);
  }
  // A role inside a sentence: CPL coordinator and VP Academic Affairs keep their capitals.
  function role(label) { return /^[A-Z]{2}/.test(label) ? label : words().lower(label); }
  function drafted(f) {
    var n = 0, list = f && f.drafts || [];
    list.forEach(function (d) { n += d.items.length; });
    return { n: n, programs: list.length };
  }
  // Something a step would read did not load, so the list may lack one.
  function unread(o) {
    var f = o.facts;
    return !!(o.failed || o.noCreds || f === null || f && (!f.credit || !f.drafts || f.signedIn && !f.contacts));
  }
  /* A card's figures: { to, n, says }, n null where its source did not load and undefined while it is read. */
  function records(o) {
    var f = o.facts, items = drafted(f);
    return [
      { to: "low", n: o.failed ? null : o.low, says: o.low === 1 ? "program with low confidence" : "programs with low confidence" },
      { to: "fails", n: !o.review ? 0 : o.failed ? null : o.fails && o.fails.length, says: o.fails && o.fails.length === 1 ? "program that fails a check" : "programs that fail a check" },
      { to: "absent", n: o.failed ? null : o.absent.length, says: "not in the current catalog" },
      { to: "items", n: f === undefined ? undefined : f && f.drafts ? items.n : null, says: (items.n === 1 ? "item in " : "items in ") + many(items.programs, "program") }
    ].filter(function (x) { return x.n !== 0; });
  }
  function progress(o) {
    var f = o.facts, out = [], credit = f && f.credit, m = f && f.military, b = f && f.benchmarks;
    function put(to, n, says, hover) { out.push({ to: to, n: n, says: says, hover: hover || "" }); }
    function units(n, of, hover) { if (n == null) put("credit", "<10", "students with units " + of, f.withheld); else put("credit", n, (n === 1 ? "unit " : "units ") + of, hover); }
    if (f === undefined || f === null || !credit) put("credit", f === undefined ? undefined : null, "");
    else if (!credit.none) put("credit", credit.students == null ? "<10" : credit.students, credit.students === 1 ? "CPL student" : "CPL students", credit.students == null ? f.withheld : "");
    put("here", o.noCreds ? null : o.here ? o.here.length : undefined, o.here && o.here.length === 1 ? "credential with CPL" : "credentials with CPL");
    if (credit && !credit.none) { units(credit.waiting, "waiting"); units(credit.given, "given", credit.planned ? "" : "Units in process among them."); }
    if (m && m.jst != null && m.vets >= 10 && m.jst < m.vets) put("jst", m.jst > 0 && m.jst < 10 ? "<10" : Math.round(100 * m.jst / m.vets) + "%", "veterans with a transcript");
    else if (m && m.jst >= 10) put("jst", m.jst, "Joint Services Transcripts");
    if (f && !b) put("tier", null, ""); else if (b && !b.none) put("tier", b.label, "statewide benchmarks");
    return out;
  }
  function roster(c) {
    var names = c.filled.map(function (r) { return role(r.label); }), lead = c.blank.filter(function (r) { return r.lead; })[0];
    if (c.heldBack.length) return [[names.length ? words().upper(words().said(names)) + " listed." : "No CPL coordinator or counselor listed."], " Students’ CPL requests go to the primary contact."];
    return [[c.filled.length + " of " + many(c.filled.length + c.blank.length, "role") + " filled."], lead ? " Students’ CPL requests go to the primary contact, and that role is open." : " Students’ CPL requests go to the primary contact."];
  }

  /* ── The cards ── */
  function parts(says) { return says.map(function (x) { return Array.isArray(x) ? el("b", null, x) : x; }); }
  function aside(b, open) {
    b.setAttribute("aria-haspopup", "dialog"); b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", "cplpw-panel");
    b.addEventListener("click", function () { open(b); });
    return b;
  }
  function out(cls, t, name) {
    var a = el("a", cls, t);
    a.href = MAP; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.setAttribute("aria-label", name + " (opens in a new tab)");
    return a;
  }
  function see(name) { return function (b) { var p = PANELS[name](at), F = kit(); now.panel.open(p.t, now.college, b).appendChild(F.el("div", "cplpm", p.kids)); }; }
  /* One step: its title and its control do the same thing, and the first one's control is the page's filled button. */
  function step(s, first) {
    var F = kit(), ask = s.to === "adopt", does = ask ? "Request Adopt" : s.to === "map" ? "Open MAP" : "Review", title, go;
    if (s.to === "map") {
      title = out("cplpf-word cplps-t", s.t, s.t + " in MAP"); go = out(first ? "cplpf-go" : "cplpf-word", does, does + ": " + s.t);
    } else {
      var open = ask ? function (b) { now.adopt(at.recs[0], b); } : see(s.to);
      title = aside(F.word(s.t), open); title.className += " cplps-t";
      go = aside((first ? F.next : F.word)(does), open);
      go.setAttribute("aria-label", does + ": " + (ask ? at.recs[0].t : s.t));
    }
    return el("li", null, [el("div", null, [title, s.who ? el("p", null, s.who) : null]), el("p", null, parts(s.says)), go]);
  }
  function quiet(t) { var p = el("p", "cplpf-quiet cplpm-says", t); p.setAttribute("role", "status"); return p; }
  // A card is drawn again only when what it says has changed, so a press and the keyboard keep their place.
  function card(host, says, paint) {
    var key = JSON.stringify(says);
    if (host.said === key) return;
    host.said = key;
    K().fill(host, paint());
  }
  function paintSteps() {
    card(V.steps, [at.college, at.wait, at.wait || steps(at), unread(at)], function () {
      var list = at.wait ? [] : steps(at), ul = el("ul", "cplps-rows"), gap = !at.wait && unread(at);
      list.forEach(function (s, i) { ul.appendChild(step(s, !i)); });
      return [K().heading("Next steps"), list.length ? ul : null, at.wait ? quiet("Reading…") : gap ? quiet(FAILED) : list.length ? null : el("p", "cplpm-line", "No open steps.")];
    });
  }
  /* The figures of a card: each one button, and what has not landed or did not load as one line under them. A figure that
     stays the same keeps its own button, so the one the keyboard is on never goes as another lands. */
  function figures(host, title, list, none) {
    var F = kit(), ul = host.querySelector(".cplpm-figs"), line = host.querySelector(".cplpm-says"), had = host.figs || {}, kept = {}, place = 0, says;
    if (!ul) { ul = el("ul", "cplpm-figs"); line = quiet(""); K().fill(host, [K().heading(title), ul, line]); }
    list.forEach(function (x) {
      if (x.n == null) return;
      var n = typeof x.n === "number" ? num(x.n) : x.n, key = [at.college, x.to, n, x.says].join("|"), li = had[key];
      if (!li) { li = el("li", null, [aside(F.word([el("b", null, n), " ", el("span", null, x.says)]), see(x.to))]); li.firstChild.className += " cplpm-fig"; if (x.hover) li.firstChild.title = x.hover; }
      kept[key] = li;
      if (ul.children[place] !== li) ul.insertBefore(li, ul.children[place] || null);
      place++;
    });
    while (ul.children.length > place) ul.removeChild(ul.lastChild);
    host.figs = kept;
    says = list.some(function (x) { return x.n === undefined; }) ? "Reading…" : list.some(function (x) { return x.n === null; }) ? FAILED : place ? "" : none;
    if (line.textContent !== says) line.textContent = says;
    ul.hidden = !place; line.hidden = !says;
  }
  function paintTwo() {
    var W = words(), f = at.facts, c = f && f.contacts, name = W.of(W.short(at.college)), landed = f !== undefined;
    card(V.funding, [at.college, f && f.funding], function () {
      if (!f || !f.funding) return [];
      var a = el("a", "cplpf-word", "Open " + name + " funding");
      a.href = f.funding; a.target = "_blank"; a.rel = "noopener noreferrer"; a.setAttribute("aria-label", a.textContent + " (opens in a new tab)");
      return [K().heading("CPL funding"), el("p", "cplpm-line", name + " max award, its conditions and the funding that counts so far."), el("p", "cplps-more", [a])];
    });
    card(V.contacts, [at.college, landed, c], function () {
      if (!landed) return [];
      if (!c || c.none) return [K().heading("MAP contacts"), c ? el("p", "cplpm-line", "No contacts in MAP yet.") : quiet(FAILED)];
      var more = el("p", "cplps-more", [aside(kit().word("See contacts"), see("contacts"))]), page;
      if (c.landing) {
        page = kit().word(name + " CPL page", function () { now.cplPage(V.bar, page, name + " CPL page"); });
        page.setAttribute("aria-expanded", "false"); page.setAttribute("aria-controls", "cplpw-gbar");
        more.appendChild(page);
      }
      return [K().heading("MAP contacts"), el("p", "cplpm-line", parts(roster(c))), more];
    });
    V.two.hidden = V.funding.hidden && V.contacts.hidden;
  }

  /* ── The side panel: what each figure counts ── */
  function leave(to) { return function () { now.panel.close(); now.go(Object.assign({ college: now.college }, to)); }; }
  // A program of this college opens its page; the panel stays beside it, and where it covers the page it goes.
  function program(title, control) {
    return kit().word(title, function () { if (now.panel.over()) now.panel.close(); now.go({ college: now.college, control: control }); });
  }
  function meta(award, control, year) { return [award ? K().called(award) : "", control ? "control number " + control : "", year ? year + " catalog" : ""].filter(Boolean).join(", "); }
  function bar(n, says) { return el("p", null, [window.CPL_PATHWAYS_TAB.parts.confidence(n), says && says.length ? ". " + says.join(" ") : ""]); }
  function listed(list, draw, more) {
    var l = K().listed(list, FEW, draw);
    (more || []).forEach(function (w) { l.more.appendChild(w); });
    l.ul.of = list.length;   // how many it holds in all, for the briefing
    return [l.ul, l.more];
  }
  // What each row counts, its figure, and for a benchmark whether it is met.
  function pairs(rows) {
    rows = rows.filter(Boolean);
    return el("dl", rows.length && rows[0].length > 2 ? "met" : null, rows.map(function (r) { return el("div", null, r.map(function (x, i) { return el(i ? "dd" : "dt", i > 1 ? "says" : null, x); })); }));
  }
  function low(a, b) { return (a.low || a).bar - (b.low || b).bar || a.title.localeCompare(b.title); }
  function failed(name, checks) {
    return name === "courses" ? "A course on the state’s list is missing." : name === "off-list" ? "A course is not on the state’s list."
      : checks.arithmetic === "unequal" ? "The units differ from the printed total." : checks.arithmetic === "incomplete" ? "The units cannot be added up." : "The units were not measured.";
  }
  var PANELS = {
    low: function (o) {
      return { t: "Programs with low confidence", kids: listed(o.rows.filter(function (r) { return r.low; }).sort(low), function (r) {
        return el("li", null, [program(r.title, r.control), el("p", null, meta(r.award, r.control)), bar(r.low.bar, r.low.says)]);
      }, [kit().word("See as a list", leave({ f: "low" }))]) };
    },
    fails: function (o) {
      var line = el("p", "cplpw-colstat"), by = {};
      o.rows.forEach(function (r) { by[r.control] = r; });
      o.review.paint(line, o.checked);
      return { t: "Programs that fail a check", kids: [line].concat(listed(o.fails.slice().sort(function (a, b) { return by[a.control_number].title.localeCompare(by[b.control_number].title); }), function (r) {
        var p = by[r.control_number];
        return el("li", null, [program(p.title, p.control), el("p", null, meta(p.award, p.control)), el("p", null, o.review.checks(r).map(function (c) { return failed(c, r.checks || {}); }).join(" "))]);
      }, [kit().word("See as a list", leave({ f: "fail" }))])) };
    },
    absent: function (o) {
      return { t: "Not in the current catalog", kids: [el("p", "cplpm-quiet", "Active on the state’s list, and in no other figure on this page.")].concat(listed(o.absent.slice().sort(low), function (a) {
        return el("li", null, [el("strong", null, a.title), el("p", null, meta(a.award, a.control)), bar(a.bar, a.says)]);
      })) };
    },
    items: function (o) {
      var own = {};
      o.rows.forEach(function (r) { own[r.control] = true; });
      return { t: "Program items for review", kids: [el("p", "cplpm-quiet", "Places where the catalog, the state’s list and MAP differ.")].concat(listed(o.facts.drafts, function (d) {
        return el("li", null, [own[d.control_number] ? program(d.program, d.control_number) : el("strong", null, d.program), el("p", null, meta(d.award, d.control_number, d.catalog_year)),
          el("ul", null, d.items.map(function (i) { return el("li", null, (i.kind ? i.kind + ": " : "") + i.text); }))]);
      })) };
    },
    credit: function (o) {
      var c = o.facts.credit, w = o.facts.waiting, share = o.facts.share, held = [c.students, c.possible, c.waiting, c.given, c.transcribed].some(function (n) { return n == null; });
      function n(v) { return v == null ? "<10" : num(v); }
      // What a kind of waiting credit would count toward, its largest recommendations first.
      function toward(g) { return g.top && g.top.length ? el("span", "cplpm-quiet", "Counts toward " + g.top.map(function (t) { return t.name + " (" + num(t.units) + ")"; }).join(", ")) : null; }
      return { t: "Students and credit", kids: [
        pairs([["CPL students", n(c.students)], ["Units not yet acted on", n(c.possible)], ["Units waiting for a decision", n(c.waiting)], [c.planned ? "Units given" : "Units given or in process", n(c.given)], ["Units marked transcribed in MAP", n(c.transcribed)],
          share ? ["Credit given for a course, not an area or elective", share.withheld ? "Withheld" : share.pct + "%"] : null]),
        held ? el("p", "cplpm-quiet", o.facts.withheld) : null
      ].concat(w && w.groups.length ? [el("h3", null, "Waiting for a decision"), pairs(w.groups.map(function (g) { return [[g.label, toward(g)], many(g.units, "unit")]; }).concat(w.withheld ? [["Withheld, fewer than 10 students each", many(w.withheld.units, "unit")]] : []))] : [],
        [el("p", null, [out("cplpf-word", "Open MAP", "Open MAP")])]) };
    },
    here: function (o) {
      if (!o.here.length) return { t: "Credentials with CPL", kids: [el("p", null, "No credentials with CPL yet."), el("p", "cplps-more", [kit().word("See all credentials", leave({ lens: "creds" }))])] };
      return { t: "Credentials with CPL", kids: listed(o.here.slice().sort(function (a, b) { return a.t.localeCompare(b.t); }), function (c) {
        return el("li", null, [kit().word(c.t, function () { if (now.panel.over()) now.panel.close(); now.go({ college: now.college, cred: c.t }); }), el("p", null, [c.i, c.course ? K().taught(c.course) : ""].filter(Boolean).join(". "))]);
      }, [kit().word("See all credentials", leave({ lens: "creds" }))]) };
    },
    jst: function (o) {
      var m = o.facts.military, basic = { not: "Not set up yet", set: "Set up" }[m.basic];
      return { t: "Veterans and transcripts", kids: [pairs([m.vets == null ? null : ["Veterans", small(m.vets)], ["Joint Services Transcripts in MAP", small(m.jst)], basic ? ["Basic training default", basic] : null]), el("p", null, [out("cplpf-word", "Open MAP", "Open MAP")])] };
    },
    tier: function (o) {
      var b = o.facts.benchmarks, d = new Date(o.facts.benchmarksAt), day = isNaN(d) ? "" : d.toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", month: "long", day: "numeric", year: "numeric" });
      return { t: "Statewide benchmarks", kids: [el("p", null, [el("b", null, b.label), ": " + b.met + " of " + b.total + " met."]),
        // A list that does not add up to the count above it is not shown.
        b.mismatch ? null : pairs(b.criteria.map(function (c) {
          return [c.noun, (c.kind === "size" && /^[1-9]$/.test(c.actual) ? "<10" : c.actual) + (c.met || c.need == null ? "" : " of " + num(c.need)), c.met ? "Met" : "Not yet"];
        })), day ? el("p", "cplpm-quiet", "As of " + day + ".") : null] };
    },
    contacts: function (o) {
      var c = o.facts.contacts;
      function roles(list) { return el("ul", null, list.map(function (r) { return el("li", null, r.label); })); }
      return { t: "MAP contacts", kids: [
        c.filled.length ? el("ul", "cplps-rows", c.filled.map(function (r) {
          var mail = /^[^\s@,;]+@[^\s@,;]+$/.test(r.email || "") ? el("a", "cplpf-word", r.email) : r.email || null;
          if (mail && mail.nodeType) mail.href = "mailto:" + r.email;
          return el("li", null, [el("strong", null, r.label), r.name ? el("p", null, r.name) : null, mail ? el("p", null, [mail]) : null]);
        })) : null
      ].concat(c.blank.length ? [el("h3", null, c.blank.length === 1 ? "Open role" : "Open roles"), roles(c.blank)] : [], c.heldBack.length ? [el("h3", null, "For signed-in MAP staff"), roles(c.heldBack)] : [],
        [el("p", null, [out("cplpf-word", "Update in MAP", "Update in MAP")])]) };
    }
  };

  /* ── The page's draw ──
     o: { on, college, rows, absent, low, set, failed, reading }. on is false for a student, a partner and a page with no college. */
  function draw(ctx, o) {
    var own = {}, read;
    now = ctx;
    if (!o.on) {
      [V.steps, V.records, V.progress, V.funding, V.contacts].forEach(function (x) { x.said = null; x.figs = null; K().fill(x, []); });
      V.two.hidden = true; V.read = at = null; kit().clear(V.bar);
      return;
    }
    if (!at || at.college !== o.college) kit().clear(V.bar);
    at = { college: o.college, rows: o.rows, absent: o.absent, low: o.low, failed: o.failed, recs: o.set && o.set.recs, here: o.set && o.set.here, noCreds: !o.set && ctx.creditFailed(), facts: ctx.facts(), review: ctx.review };
    at.wait = !!(o.reading || !o.set && !at.noCreds || at.facts === undefined);
    if (ctx.review) {
      o.rows.forEach(function (r) { own[r.control] = true; });
      read = V.read;
      if (!read || read.college !== o.college) {
        read = V.read = { college: o.college, got: undefined };
        ctx.review.read().then(function (got) { read.got = got; }, function () { read.got = null; }).then(function () { if (V.read === read) now.again(); });
      }
      at.checked = read.got;
      at.fails = read.got && read.got.records.filter(function (r) { return own[r.control_number] && ctx.review.fails(r); });
    } else V.read = null;
    paintSteps();
    figures(V.records, "Records to review", o.reading ? [{ to: "low" }] : records(at), o.rows.length || o.absent.length ? "No records to review." : "No program records yet.");
    figures(V.progress, "Progress", progress(at), "No progress in MAP yet.");
    paintTwo();
  }

  // Nodes for the side panel in this file's styles, for another of the page's files.
  function side(kids) { ensureCss(); return el("div", "cplpm", kids); }
  /* What these cards say and the rows behind each figure, for the briefing (cpl_pathways_briefing.js): null while a part of
     them is read. */
  function sheet() {
    if (!at || at.wait || at.review && at.checked === undefined) return null;
    return { college: at.college, cards: V, records: records(at), progress: progress(at), panel: function (name) { return PANELS[name](at); }, facts: at.facts || {}, gap: unread(at) };
  }

  window.CPL_PATHWAYS_MINE = { parts: function () { return V || make(); }, draw: draw, side: side, sheet: sheet, _steps: steps, _records: records, _progress: progress };
})();
