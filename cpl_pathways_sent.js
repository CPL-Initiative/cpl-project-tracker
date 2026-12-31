// cpl_pathways_sent.js: Request Adopt beside a program's page, and Request recorded, what a college sees once its request
// is saved (Sam, 2026-12-27, on the mock of the nine views: "looks beautiful! yes, matching the mock is good").
//
// #cpl-pathways/college/<name>/record/<control number>/course/<code>/adopt, and /sent
//   form(t, code, opener)   Request Adopt for a course, in the sidebar beside the page. It is adopt_panel.js's form, the one
//                           every page opens: this file seats it, and opens the page below once the request is saved.
//   page(t, code)           Request recorded, in the place of the program's courses: what was asked, then what is next.
//   of(rec, code)           what this visit sent for the course, { exhibits, college }, or null.
//   lead(k)                 the page's line in the header.
// t is what the page hands over (kit in cpl_pathways_way.js); t.P holds the tab's readers (PARTS in cpl_pathways.js).
//
// WHAT IT SAYS. The course, the exhibits and the college the request named, as they were sent. The form hands over no
// contact detail, so none can show. A person on the CPL team reads each request. COBI sends no mail, and nothing here says
// one was sent. The other courses are the program's own that could take a credential, less those this visit has asked for.
// THE LETTER (2026-12-30) puts the request in words for the college's CPL coordinator. Its reader sends it, or does not.
// WHAT IT KEEPS: that a request was sent, in this page's memory alone. In another visit its address opens the program.
// The same for every reader: a student may ask a college to adopt a credential too (Sam, 2026-12-28).
// Guarded by tests/cpl_pathways_sent.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_SENT) return;

  var IN = "#tab-cpl-pathways .cplpy", FEW = 5, PLAN = "library/cpl-opportunity/?college=";
  var CSS = [
    // The form keeps adopt_panel.js's look. The page's own rule for a field and its label is for a line to type in, not a box.
    IN + " .cplpyc-side .cplpys-form { gap:4px; padding-top:0; font-size:1rem; }",
    IN + " .cplpys-form .cpladp-row input { width:20px; height:20px; min-height:0; margin:2px 0 0; padding:0; }",
    IN + " .cplpys-form .cpladp-row label { font-weight:400; }",
    IN + " .cplpys-form a { text-decoration:none; text-underline-offset:3px; }",   // map_links.js draws its line at rest
    IN + " .cplpys-form a:hover, " + IN + " .cplpys-form a:focus-visible { text-decoration:underline; }",
    IN + " .cplpys dl { display:grid; grid-template-columns:max-content minmax(0, 1fr); gap:6px 26px; margin:10px 0 18px; }",
    IN + " .cplpys .cplpys-next { margin:0 0 30px; }",
    IN + " .cplpys dt { color: var(--text-muted); }",
    IN + " .cplpys dd { margin:0; color: var(--text-strong); overflow-wrap:anywhere; }",
    IN + " .cplpys dd span { display:block; }",
    IN + " .cplpys .cplpf-three { margin:14px 0 20px; }",
    IN + " .cplpys .cplpf-card p .cplpf-word { font-size:inherit; font-weight:600; }",   // in a sentence, a word is the sentence's size
    "@container cplpf (max-width:560px) { " + IN + " .cplpys dl { grid-template-columns:minmax(0, 1fr); gap:0; } " + IN + " .cplpys dd { margin:0 0 10px; } }"
  ].join("\n");
  function ensureCss() {
    window.CPL_PATHWAYS_COURSE.css();   // the sidebar's look is the course's
    if (document.getElementById("cplpys-css")) return;
    var s = document.createElement("style");
    s.id = "cplpys-css"; s.textContent = CSS;
    document.head.appendChild(s);
  }
  function W() { return window.CPL_PATHWAYS_WAY; }

  var sent = {};
  function key(rec, code) { return [rec.college, rec.control_number, code].join("|"); }
  function of(rec, code) { return sent[key(rec, code)] || null; }
  function more(rec) { return W().toAdopt(rec).filter(function (x) { return !of(rec, x.code); }); }

  /* ── Request Adopt ── */
  function form(t, code, opener) {
    ensureCss();
    var k = t.k, rec = t.rec, ask = t.P.request(rec, code), back = k.part.card ? {} : { course: code }, aside = null;
    window.CPL_ADOPT_PANEL.open(opener, ask.m, Object.assign({}, ask.opts, {
      open: function (title, course) {
        var body = t.el("div", "cplpw-cside-body cplpys-form");
        aside = t.P.side(rec, title, "Resize the request", body, opener, { sub: t.el("span", "cplpyc-sub", course), tile: t.card(code), quiet: !opener, closed: function () { k.closePart(back); } });
        if (!aside) return null;
        aside.classList.add("cplpyc-side");
        return body;
      },
      onSent: function (got) {
        sent[key(rec, code)] = { exhibits: got.exhibits, college: got.college };
        // A reader who has closed the form or moved on keeps their place.
        if (aside.isConnected) k.openPart({ course: code, sent: true });
      }
    }));
    return aside;
  }

  /* ── Request recorded ── */
  function lead() { return "The CPL team reads it, then follows up with the college’s curriculum office."; }
  function asked(t, code) {
    var got = of(t.rec, code), title = t.title(code), rows = [];
    function row(name, words) { rows.push(t.el("dt", null, name), t.el("dd", null, words.map(function (w) { return t.el("span", null, w); }))); }
    row("Course", [code + (title ? ", " + title : "")]);
    row(got.exhibits.length === 1 ? "Exhibit" : "Exhibits", got.exhibits.map(window.CPL_PATHWAYS_COURSE.plain));
    row("College", [got.college]);
    var write = t.opens(t.F.next("Draft letter", function () { letter(t, code, write); }));
    return [t.el("h3", "cplpf-h2", "Your request"), t.el("dl", null, rows), t.el("p", "cplpys-next", [t.named(write, "Draft letter to " + got.college)])];
  }
  // The other courses in one sentence, each the word that opens its own form.
  function courses(t, rest) {
    var p = t.el("p"), also = rest.every(function (x) { return x.info.here; });
    function say(all) {
      var list = all || rest.length <= FEW + 1 ? rest : rest.slice(0, FEW), words = list.map(function (x) {
        var b = t.opens(t.F.word(x.code, function () { t.k.openPart({ course: x.code, adopt: true, card: true }, b); }));
        return t.named(b, "Request Adopt for " + x.code);
      });
      if (list.length < rest.length) words.push(t.named(t.F.word(rest.length - FEW + " more", function () { say(true); p.querySelectorAll("button")[FEW].focus(); }), rest.length - FEW + " more courses"));
      t.F.clear(p);
      words.forEach(function (w, i) {
        if (i) p.appendChild(document.createTextNode(i === words.length - 1 ? " and " : ", "));
        p.appendChild(w);
      });
      p.appendChild(document.createTextNode(also ? " could take another credential." : " could take a credential that earns CPL at another college."));
    }
    say(false);
    return p;
  }
  /* ── The letter: the request in words, for its reader to send (cpl_letter.js) ── */
  function letter(t, code, opener) {
    var got = of(t.rec, code), ask = t.P.request(t.rec, code), by = {}, body = t.el("div", "cplpw-cside-body"), p = t.el("p", null, "Reading the contacts…");
    p.setAttribute("role", "status"); body.appendChild(p);
    (ask ? ask.m.items : []).forEach(function (it) { by[it.title] = it.colleges || []; });
    var aside = t.P.side(t.rec, "Letter", "Resize the letter", body, opener, { sub: t.el("span", "cplpyc-sub", got.college) });
    if (!aside) return;   // the same control again closes it
    aside.classList.add("cplpyc-side");
    Promise.all([t.P.letter(), t.P.contacts(got.college)]).then(function (x) {
      if (!x[0]) { p.textContent = "The letter did not load. Close and reopen to try again."; return; }
      body.replaceChild(x[0].node({ college: got.college, code: code, title: t.title(code), page: location.href.replace(/\/sent(\/public)?$/, ""),
        credentials: got.exhibits.map(function (e) { return { name: window.CPL_PATHWAYS_COURSE.plain(e), at: by[e] || [] }; }) }, x[1] && { email: x[1].coordinator || "" }), p);
    });
  }
  function page(t, code) {
    ensureCss();
    var rec = t.rec, rest = more(rec), name = W().words, box = t.el("section", "cplpw-rmain cplpys", asked(t, code)), cards = t.el("ul", "cplpf-three");
    box.setAttribute("aria-label", "Request recorded");
    function toPathway() { t.k.openPart({}); }
    if (rest.length) cards.appendChild(t.F.card([t.named(t.F.word(name.spell(rest.length) + " more " + (rest.length === 1 ? "course" : "courses"), toPathway), name.spell(rest.length) + " more " + (rest.length === 1 ? "course" : "courses") + " on this pathway"), courses(t, rest)]));
    cards.appendChild(t.F.card([t.out(PLAN + encodeURIComponent(rec.college), "College CPL Plan"), t.el("p", null, "One page to share.")]));
    // The Catalog's own list for the college, once it is read. With none, or none to read, the card is left out.
    t.P.adoptFirst(rec.college).then(function (recs) {
      if (recs.length) cards.insertBefore(t.F.card([t.F.word(name.many(recs.length, "credential") + " to adopt first", t.k.toCollege),
        t.el("p", null, window.CPL_PATHWAYS_COURSE.plain(recs[0].t) + (recs.length === 1 ? "." : " leads the list."))]), cards.lastChild);
    });
    [t.el("h3", "cplpf-h2", "Next for " + rec.college), cards, t.words([t.F.word("Back to " + W().head(t.k).name, toPathway)])].forEach(function (n) { box.appendChild(n); });
    return box;
  }

  window.CPL_PATHWAYS_SENT = { form: form, page: page, of: of, lead: lead };
})();
