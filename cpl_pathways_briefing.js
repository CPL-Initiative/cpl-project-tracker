// cpl_pathways_briefing.js: a college's page in CPL Pathways as a Word file, for its staff: the header's Briefing.
//
// The file says what the page says, in the page's order and words: each card under its own heading, and after the figures of
// Records to review and Progress the rows they count, read from the same side panel (cpl_pathways_mine.js). A long list
// gives its first ten rows and says how many more the page holds. Nothing is counted or worded a second time here, so what
// the page withholds is withheld in the file, and a note at its top says what <10 means.
//
// cpl_pathways.js loads this file on the first press and calls build(o), a promise of whether a file was made. o:
//   college, page             the college's name, and the address of its page
//   still()                   whether the reader is still on that page
//   jobs()                    a promise of the college's occupations, { block, meta }, false where no list covers it, null
//                             where it did not load (cpl_pathways_occupations.js)
//   loadFile(src, name, done) loads a script once
// Test: tests/cpl_pathways_briefing.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_BRIEFING) return;
  var TEN = 10, WAIT = 60000, STEP = 250;
  // A word that acts is the page's, not the file's: what it opens is printed, or stands at the page's address.
  var ACTS = ".cplps-more, .cplps-tags, button:not(.cplps-t), a.cplpf-go";

  function tidy(s) { return String(s || "").replace(/\s+/g, " ").trim(); }
  function num(n) { return window.CPL_PATHWAYS_SEARCH.rows.num(n); }
  // A confidence bar is a picture beside its word: the file prints what the picture is called, so "Confidence 45 of 100".
  function text(n) {
    var c = n.cloneNode(true);
    each(c.querySelectorAll('[role="img"][aria-label]'), function (x) { x.textContent = x.getAttribute("aria-label").replace(/^confidence /, ""); });
    return tidy(c.textContent);
  }
  function sentence(s) { return !s || /[.!?:]$/.test(s) ? s : s + "."; }
  // A cell with a second line under the first, such as what a kind of credit counts toward.
  function cell(n) { var t = text(n), under = n.querySelector(".cplpm-quiet"), u = under ? text(under) : ""; return u ? sentence(tidy(t.slice(0, -u.length))) + " " + u : t; }
  function each(list, f) { Array.prototype.forEach.call(list || [], f); }

  /* ── The page's nodes as a file's blocks ──
     h2, h3, p (a line), li (b, its name in bold; text; in, its depth), table (rows), link (text, href). */
  function row(li, out) {
    var name = li.querySelector(".cplps-t, strong, .cplpf-word"), says = [], inner = [];
    each(li.querySelectorAll("p"), function (p) {
      if (p.closest(".cplps-more") || p.parentNode.closest("ul") !== li.parentNode || name && p.contains(name)) return;
      says.push(sentence(text(p)));
    });
    each(li.querySelectorAll("ul:not(.cplps-tags) > li"), function (x) { inner.push({ k: "li", text: text(x), in: 1 }); });
    out.push({ k: "li", b: name ? text(name) : "", text: says.filter(Boolean).join(" ") || (name ? "" : text(li)), in: 0 });
    inner.forEach(function (x) { out.push(x); });
  }
  function rest(n, out) { if (n > 0) out.push({ k: "p", text: num(n) + " more on the college\u2019s page.", quiet: true }); }
  function blocks(nodes, out) {
    each(nodes, function (n) {
      var tag = n && n.tagName ? n.tagName.toLowerCase() : "", t;
      if (!tag || n.hidden || n.matches(ACTS)) return;
      if (tag === "dl") { out.push({ k: "table", rows: Array.prototype.map.call(n.children, function (r) { return Array.prototype.map.call(r.children, cell); }) }); return; }
      if (tag === "ul") {
        each(Array.prototype.slice.call(n.children, 0, TEN), function (li) { row(li, out); });
        rest((n.of || n.children.length) - TEN, out);
        return;
      }
      t = text(n);
      // A line that is one word to press says nothing once it cannot be pressed.
      if (!t || tag === "p" && n.children.length === 1 && n.firstChild === n.firstElementChild && /^(a|button)$/i.test(n.firstChild.tagName)) return;
      out.push(/^h\d$/.test(tag) ? { k: "h3", text: t } : { k: "p", text: t });
    });
    return out;
  }

  /* ── The file's parts, in the page's order ── */
  function titleOf(card) { var h = card.querySelector("h3"); return h ? text(h) : ""; }
  function lines(card, out) { each(card.querySelectorAll(".cplpm-line, .cplpm-says, .cplpf-big"), function (p) { if (!p.hidden && text(p)) out.push({ k: "p", text: text(p) }); }); }
  function listCard(l, out) {
    var first = l.all.slice(0, TEN);
    if (l.card.hidden) return;
    if (!first.length) { if (l.card.querySelector(".cplpf-big")) { out.push({ k: "h2", text: "Programs" }); lines(l.card, out); } return; }
    out.push({ k: "h2", text: titleOf(l.card) });
    first.forEach(function (x, i) { row(l.row(x, i), out); });
    rest(l.all.length - TEN, out);
    each(l.also ? l.also() : [], function (li) { row(li, out); });
  }
  /* A card of figures: each figure, then the rows behind it once, however many figures open them. */
  function figureCard(card, figures, S, out) {
    var opened = {};
    out.push({ k: "h2", text: titleOf(card) });
    figures.forEach(function (x) { if (x.n != null) out.push({ k: "li", b: typeof x.n === "number" ? num(x.n) : x.n, text: x.says, in: 0, figure: true }); });
    lines(card, out);
    figures.forEach(function (x) {
      if (x.n == null || opened[x.to]) return;
      opened[x.to] = true;
      var p = S.panel(x.to);
      out.push({ k: "h3", text: p.t });
      blocks(p.kids, out);
    });
  }
  function contactsCard(S, out) {
    var c = S.facts.contacts, rows;
    out.push({ k: "h2", text: titleOf(S.cards.contacts) });
    lines(S.cards.contacts, out);
    if (!c || c.none) return;
    rows = c.filled.map(function (r) { return [r.label, r.name || "", r.email || ""]; })
      .concat(c.blank.map(function (r) { return [r.label, "Open", ""]; }), c.heldBack.map(function (r) { return [r.label, "For signed-in MAP staff", ""]; }));
    if (rows.length) out.push({ k: "table", rows: [["Role", "Name", "Email"]].concat(rows), head: true });
  }
  function jobsPart(college, jobs, out) {
    var J = window.CPL_PATHWAYS_OCCUPATIONS;
    if (jobs === false) return;
    out.push({ k: "h2", text: "Occupations" });
    if (!jobs || !J) { out.push({ k: "p", text: "The occupations did not load." }); return; }
    var steps = J.steps(jobs.block, jobs.meta).filter(function (s) { return s[2].length; });
    out.push({ k: "p", text: J.list({ college: college, block: jobs.block, meta: jobs.meta }).lead("") });
    out.push({ k: "table", rows: [["Next step", "Occupations"]].concat(steps.map(function (s) { return [s[1], num(s[2].length)]; })), head: true });
    steps.forEach(function (s) { if (s[0] === "adopt-now") out.push({ k: "p", b: s[1], text: s[2].join("; ") + "." }); });
  }
  function parts(o, S, lists, jobs) {
    var out = [], funding = S.cards.funding, a = funding.querySelector("a[href]");
    if (lists.lead) out.push({ k: "p", text: lists.lead });
    out.push({ k: "h2", text: titleOf(S.cards.steps) });
    each(S.cards.steps.querySelectorAll(".cplps-rows > li"), function (li) { row(li, out); });
    lines(S.cards.steps, out);
    lists.cards.forEach(function (l) { listCard(l, out); });
    jobsPart(o.college, jobs, out);
    figureCard(S.cards.records, S.records, S, out);
    figureCard(S.cards.progress, S.progress, S, out);
    if (!funding.hidden) { out.push({ k: "h2", text: titleOf(funding) }); lines(funding, out); if (a) out.push({ k: "link", text: text(a), href: a.href }); }
    contactsCard(S, out);
    return out;
  }

  /* ── The Word file, in the look of the college report (college_report_generator.js) ── */
  var LOOK = {
    h2: { size: 26, color: "0A2240", bold: true, before: 300, after: 100 },
    h3: { size: 22, color: "163A5F", bold: true, before: 200, after: 80 },
    li: { size: 22, after: 80 }, p: { size: 22, after: 120 }
  };
  function build(o) {
    var until = Date.now() + WAIT;
    // The page reads in parts: wait for the last of them, and go quietly when the reader has gone on.
    function page() {
      return new Promise(function (ok, no) {
        (function look() {
          var M = window.CPL_PATHWAYS_MINE, C = window.CPL_PATHWAYS_COLLEGE, S, lists;
          if (!o.still()) { ok(null); return; }
          S = M && M.sheet(); lists = C && C.lists();
          if (S && S.college === o.college && lists) ok({ S: S, lists: lists });
          else if (Date.now() > until) no(new Error("the page is still reading"));
          else setTimeout(look, STEP);
        })();
      });
    }
    return Promise.all([page(), o.jobs().catch(function () { return null; }), new Promise(function (ok) { if (window.docx) ok(true); else o.loadFile("docx.min.js", "docx", ok); })]).then(function (got) {
      if (!got[0] || !o.still()) return false;
      if (!got[2]) throw new Error("the Word library did not load");
      return save(o, parts(o, got[0].S, got[0].lists, got[1])).then(function () { return true; });
    });
  }
  function save(o, list) {
    var D = window.docx, day = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }), kids = [];   // en-CA writes it YYYY-MM-DD
    function run(t, look) { return new D.TextRun(Object.assign({ text: t, font: "Calibri", size: 22 }, look)); }
    function para(children, more) { kids.push(new D.Paragraph(Object.assign({ children: children }, more))); }
    function link(t, href) { return new D.ExternalHyperlink({ link: href, children: [run(t, { color: "1F4E9E", underline: {} })] }); }
    para([run(o.college + " \u2014 CPL briefing", { bold: true, size: 36, color: "0A2240" })], { spacing: { after: 100 } });
    para([run("Mapping Articulated Pathways (MAP) platform  |  Generated: " + day + "  |  ", { size: 20, color: "666666", italics: true }), link("The college\u2019s page in CPL Pathways", o.page)], { spacing: { after: 200 } });
    para([run("<10 is not zero: fewer than 10 students stand behind that figure, and it is withheld to protect their privacy.", { size: 18, color: "666666", italics: true })], { spacing: { after: 200 } });
    para([], { border: { bottom: { style: D.BorderStyle.SINGLE, size: 6, color: "C9A84C" } }, spacing: { after: 200 } });
    list.forEach(function (b) {
      var look = LOOK[b.k] || LOOK.p, t = { size: look.size };
      if (b.k === "table") {
        kids.push(new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, rows: b.rows.map(function (r, i) {
          return new D.TableRow({ tableHeader: !!b.head && !i, children: r.map(function (cell, k) {
            return new D.TableCell({ margins: { top: 40, bottom: 40, left: 90, right: 90 }, children: [new D.Paragraph({ children: [run(cell, { size: 20, bold: b.head ? !i : k === 1 })] })] });
          }) });
        }) }));
        para([], { spacing: { after: 160 } });
        return;
      }
      if (look.color) t.color = look.color;
      if (look.bold) t.bold = true;
      if (b.quiet) { t.color = "666666"; t.italics = true; }
      if (b.k === "link") { para([link(b.text, b.href)], { spacing: { after: look.after } }); return; }
      para(b.b ? [run(b.b + (b.figure ? " " : b.text ? ". " : ""), { bold: true })].concat(b.text ? [run(b.text, t)] : []) : [run(b.text, t)],
        Object.assign({ spacing: { before: look.before || 0, after: look.after } }, b.k === "li" ? { bullet: { level: b.in } } : look.bold ? { keepNext: true } : null));
    });
    return D.Packer.toBlob(new D.Document({ sections: [{ properties: { page: { margin: { top: 1000, right: 1000, bottom: 1000, left: 1000 } } }, children: kids }] })).then(function (blob) {
      var a = document.createElement("a"), href = URL.createObjectURL(blob);
      a.href = href;
      // The date leads the name, so the files sort by day where they land.
      a.download = day.replace(/-/g, "") + "_" + o.college.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "") + "_CPL_Briefing.docx";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(href); }, 60000);
    });
  }

  window.CPL_PATHWAYS_BRIEFING = { build: build, _parts: parts, _blocks: blocks };
})();
