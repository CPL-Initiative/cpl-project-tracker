/* A partner's own path through CPL Pathways: #cpl-pathways/partner/cal-jac (Sam, 2026-12-31: "see if you can include a
   Cal-JAC path with it", then "our fire statewides include some cal-jac certs and CRs"). The first is the firefighters'
   apprenticeship committee: its academy, the list departments hire from and the apprenticeship, each linked to the page
   that says so; then what colleges do with its certificates, read from the Credential Catalog's file by the issuer's
   name, with the statewide recommendations beside them. Another partner is one more entry in the data file,
   cpl_pathways_partner_facts.js, which holds every fact, its page and the day it was read.

   A partner's facts are the partner's: every stage names its page, and `read` the day its words were read. No figure on
   CPL is written here. It borrows the credential page's table, route and share line (cpl_pathways_credential.js). */
(function () {
  "use strict";
  var PATHS = window.CPL_PARTNER_PATHS || {};   // cpl_pathways_partner_facts.js, loaded first
  var FEW = 6, V = null;
  function F() { return window.CPL_PATHWAYS_FRAME; }
  function C() { return window.CPL_PATHWAYS_CREDENTIAL; }
  function W() { return window.CPL_PATHWAYS_WAY.words; }
  function R() { return window.CPL_PATHWAYS_SEARCH.rows; }
  function el(t, c, k) { return F().el(t, c, k); }
  function out(text, url) { var a = el("a", null, text); a.href = url; a.target = "_blank"; a.rel = "noopener"; return a; }
  function units(n) { return n ? W().amount(n, null, "units") : "Units not listed"; }

  // One recommendation, its units after its course: "7.5-14 hours in Emergency Medical Technician" is a course and a range.
  function said(r) {
    var x = /^([\d.]+)(?:-([\d.]+))? hours? in (.+)$/.exec(r.t);
    return x ? x[3] + ", " + (x[2] ? x[1] + " to " + units(Number(x[2])) : units(Number(x[1]))) : r.t + (r.u ? ", " + units(Number(r.u)) : "");
  }

  function model(ctx, P) {
    var by = {}, D = ctx.data, certs = (D.credentials || []).filter(function (c) { return String(c.i || "").indexOf(P.issuer) >= 0; }).map(function (c) {
      return { t: c.t, recs: (ctx.statewide || {})[c.t] || [],
        give: (c.a || []).map(function (a) { return { college: ctx.collegeName(a[0]), units: Number(a[1]) || 0 }; }).filter(function (x) { return x.college; }),
        fit: (c.c || []).map(function (x) { return { college: ctx.collegeName(x[0]), codes: C().codes(x[1]) }; }).filter(function (x) { return x.college; }) };
    });
    certs.sort(function (a, b) { return b.give.length - a.give.length || a.t.localeCompare(b.t); });
    certs.forEach(function (c) { c.give.forEach(function (g) { (by[g.college] || (by[g.college] = { college: g.college, list: [] })).list.push({ t: c.t, units: g.units }); }); });
    var colleges = Object.keys(by).map(function (k) { return by[k]; });
    colleges.sort(function (a, b) { return b.list.length - a.list.length || a.college.localeCompare(b.college); });
    return { certs: certs, colleges: colleges, top: colleges.reduce(function (n, c) { return Math.max.apply(null, [n].concat(c.list.map(function (x) { return x.units; }))); }, 0) };
  }
  function reveal(part) { var h = part.querySelector("h3"); if (!h) return; h.tabIndex = -1; if (part.scrollIntoView) part.scrollIntoView({ block: "start" }); h.focus({ preventScroll: true }); }
  function program(ctx, P) { var d = P.degree; return d && ctx.rows.filter(function (r) { return r.college === d.college && r.control === d.control; })[0] || null; }

  function stops(ctx, P, m) {
    var list = P.stages.filter(function (s) { return s.stop; }).map(function (s) { return { name: s.stop[0], strong: s.t, text: s.stop[1], to: true, press: function () { reveal(V.before); } }; });
    if (!m) return list;
    list.push({ name: "Certificate", strong: "Journeyperson", text: W().many(m.certs.length, "certificate"), to: true, press: function () { reveal(V.certs); } });
    list.push({ name: "CPL", strong: m.top ? "Up to " + units(m.top) : "No college yet", text: m.colleges.length ? W().many(m.colleges.length, "college") : "", to: true, press: function () { reveal(m.colleges.length ? V.colleges : V.certs); } });
    if (program(ctx, P)) {
      list.push({ name: "College program", strong: P.degree.title, text: W().short(P.degree.college), to: true, press: function () { ctx.go({ college: P.degree.college, control: P.degree.control }); } });
      list.push({ name: "Bachelor\u2019s degree", strong: P.degree.then, text: W().short(P.degree.college), to: true, press: function () { reveal(V.degree); } });
    }
    return list;
  }
  function paintBefore(P) {
    R().fill(V.before, [R().heading("Before college"), el("dl", "cplppt-dl", [].concat.apply([], P.stages.map(function (s) { return [el("dt", null, [out(s.t, s.at)]), el("dd", null, s.say)]; }))),
      el("p", "cplpf-quiet", ["As of " + P.read + ". Confirm dates and rules with ", out(P.name, P.home), "."])]);
  }
  // Whom a college asks about a certificate: the partner's own office, from its contact page.
  function contact(P) {
    var K = P.contact, mail; if (!K) return [];
    mail = el("a", null, K.email); mail.href = "mailto:" + K.email;
    return [el("p", "cplpf-quiet", [(P.outlines ? "Outlines: " + P.outlines.source + ". " : "") + "Contact for colleges: ", mail, ", " + K.phone + ". " + K.ask])];
  }
  function lines(list) { return el("ul", "cplppt-in", list.map(function (x) { return el("li", null, x); })); }
  // The partner's own outline of a certificate, met by its whole name: Paramedic Journeyperson is inside another's.
  function bare(t) { return String(t || "").toLowerCase().replace(/ certificate$/, "").replace(/[^a-z]/g, ""); }
  function outline(P, title) {
    var O = P.outlines, o = O && O.certs.filter(function (x) { return bare(x.match) === bare(title); })[0], a;
    if (!o) return "";
    a = out("Page " + o.page, O.at + "#page=" + o.page);
    a.className = "cplppt-page";
    a.setAttribute("aria-label", "Page " + o.page + ", the training outline of the " + title + ", opens in a new tab");
    return [a, ": " + o.academy.toLocaleString("en-US") + " academy hours, " + o.work.toLocaleString("en-US") + " hours at work, " + o.months + " months"];
  }
  function paintCerts(ctx, m, P) {
    R().fill(V.certs, [R().heading("Certificates")].concat(!m.certs.length ? [el("p", null, "The Credential Catalog holds none by this name.")]
      : C().table("Certificates, with their statewide recommendation and the colleges that give CPL", ["Certificate", "Training outline", "Statewide recommendation", "CPL", "Courses that fit"], m.certs, FEW, function (c) {
        return [C().th([F().word(c.t, function () { ctx.go({ college: "", cred: c.t }); })]),
          C().td(outline(P, c.t) || "Not on file", "Training outline"),
          C().td(c.recs.length ? [lines(c.recs.map(said))] : ctx.statewide ? "None yet" : "\u2026", "Statewide recommendation"),
          C().td(c.give.length ? W().many(c.give.length, "college") : "No college yet", "CPL"),
          C().td(c.fit.length ? W().many(c.fit.length, "more college") : "", "Courses that fit")];
      })).concat(contact(P)));
  }
  function paintColleges(ctx, m) {
    R().fill(V.colleges, !m.colleges.length ? [] : [R().heading("Colleges that give CPL")].concat(C().table("Colleges that give CPL for a certificate", ["College", "Certificates"], m.colleges, FEW, function (c) {
      return [C().th([F().word(c.college, function () { ctx.go({ college: c.college }); })]),
        C().td([lines(c.list.map(function (x) {
          var b = F().word(x.t, function () { ctx.go({ college: c.college, cred: x.t }); });
          b.setAttribute("aria-label", x.t + " at " + c.college);
          return [b, x.units ? ", up to " + units(x.units) : ""];
        }))], "Certificates")];
    })));
  }
  function paintDegree(ctx, P, m) {
    var d = P.degree, p = program(ctx, P);
    if (!p) { R().fill(V.degree, []); return; }
    var fit = [], none;
    m.certs.forEach(function (c) {
      var g = c.give.filter(function (x) { return x.college === d.college; })[0], f = c.fit.filter(function (x) { return x.college === d.college; })[0];
      if (g || f) fit.push({ t: c.t, units: g ? g.units : null, codes: f ? f.codes : [] });
    });
    none = fit.length && fit.every(function (x) { return x.units === null; });
    R().fill(V.degree, [R().heading("Bachelor\u2019s degree"),
      el("p", null, [F().word(d.title + " at " + d.college, function () { ctx.go({ college: d.college, control: d.control }); }), " continues to the bachelor\u2019s degree in " + d.then + "." + (none ? " Its courses fit " + W().many(fit.length, "certificate") + ", with no CPL for them yet." : "")])
    ].concat(!fit.length ? [] : C().table("Certificates at " + d.college, ["Certificate", "Courses", "CPL"], fit, FEW, function (x) {
      var b = F().word(x.t, function () { ctx.go({ college: d.college, cred: x.t }); });
      b.setAttribute("aria-label", x.t + " at " + d.college);
      return [C().th([b]), C().td(W().said(x.codes), "Courses"), C().td(x.units === null ? "None yet" : "Up to " + units(x.units), "CPL")];
    })));
  }
  function draw(ctx) {
    var P = PATHS[ctx.partner], m, key;
    if (!V) {
      R().ensureCss(); C().css(); ensureCss();
      V = { route: el("section", "cplpy cplpcr-route"), before: el("section", "cplpf-box"), certs: el("section", "cplpf-box cplppt-certs"), colleges: el("section", "cplpf-box"), degree: el("section", "cplpf-box cplppt-degree") };
      V.page = el("div", "cplpf cplps cplpcr cplppt", [V.route, V.before, V.certs, V.colleges, V.degree]);
    }
    key = JSON.stringify([ctx.partner, !!ctx.data, ctx.failed, !!ctx.statewide, !!(P && program(ctx, P))]);
    if (V.key !== key) {
      V.key = key;
      if (!P) { [V.route, V.before, V.colleges, V.degree].forEach(function (n) { R().fill(n, []); }); R().fill(V.certs, [el("p", "cplpf-big", "No partner\u2019s path has this name.")]); }
      else {
        m = ctx.data ? model(ctx, P) : null;
        if (!V.share) V.share = C().share();
        R().fill(V.route, [window.CPL_PATHWAYS_WAY.route(stops(ctx, P, m), "The path"), V.share]);
        paintBefore(P);
        if (m) { paintCerts(ctx, m, P); paintColleges(ctx, m); paintDegree(ctx, P, m); }
        else { [V.colleges, V.degree].forEach(function (n) { R().fill(n, []); }); R().fill(V.certs, [R().heading("Certificates"), el("p", "cplpf-quiet", ctx.failed ? "The certificates did not load. Reload to try again." : "Reading the certificates\u2026")]); }
      }
    }
    F().set({ shape: "small", trail: ctx.trail, title: P ? P.name : "Partner", lead: P ? P.full + ". " + P.lead : "", views: true, ask: true, tools: ctx.tools });
    return V.page;
  }
  function ensureCss() {
    if (document.getElementById("cplppt-css")) return;
    var IN = "#tab-cpl-pathways .cplppt ", s = document.createElement("style");
    s.id = "cplppt-css";
    s.textContent = [
      IN + ".cplppt-dl { display:grid; grid-template-columns:minmax(170px, 240px) minmax(0, 1fr); gap:10px 18px; margin:0 0 10px; line-height:1.5; } " + IN + ".cplppt-dl :is(dt, dd) { margin:0; } " + IN + ".cplppt-dl dt a { display:inline-block; min-height:24px; }",
      IN + ".cplppt-certs th:nth-child(1) { width:21%; } " + IN + ".cplppt-certs th:nth-child(2) { width:22%; } " + IN + ".cplppt-certs th:nth-child(3) { width:33%; } " + IN + ".cplppt-certs th:nth-child(n+4) { width:12%; }",
      IN + ".cplppt-page { display:inline-block; min-height:24px; line-height:24px; } " + IN + ".cplppt-in { list-style:none; margin:0; padding:0; } " + IN + ".cplppt-in li { padding:0 0 4px; }",
      "@media (max-width:560px) { " + IN + ".cplppt-certs th:nth-child(n) { width:auto; } " + IN + ".cplppt-dl { grid-template-columns:minmax(0, 1fr); gap:2px; } " + IN + ".cplppt-dl dd { padding-bottom:10px; } " + IN + ":is(.cplppt-certs, .cplppt-degree) td[data-l]:not(:empty)::before { content:attr(data-l); display:block; font-size:13px; color:var(--text-muted); } }"
    ].join("\n");
    document.head.appendChild(s);
  }
  window.CPL_PATHWAYS_PARTNER = { PATHS: PATHS, draw: draw, model: model, page: function () { return V && V.page; } };
})();
