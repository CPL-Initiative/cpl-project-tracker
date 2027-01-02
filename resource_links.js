/* Resource Links, and the window behind What is CPL? (Sam, 2026-12-31: "add a 'What is CPL?' link at the top of most cobi
   views as standard...and make it a popup window that includes some common terms and abbreviations used", "maybe the best
   place for it would be under 'Resource Links' like we have on the public funding page", "just open the CPL Fact sheet in
   the popup with focus on that section").

   One file for every header. COBI's own (cobi_front.js) asks for list(); a page whose header already holds the public
   list (data-cplh-links) gets the first two words added to it by loading this file, and the whole list where that word is
   marked data-cplh-links="all" (the Library's pieces, whose markup holds an older copy: library/piece_header.js marks them
   and loads this file). Any control with data-cpllk="cpl" or "terms" opens the window. The answer is the Fact Sheet's own section, shown from that page, so its words are kept in
   one place; the terms follow it in the same scroll. */
(function () {
  "use strict";
  if (window.CPL_LINKS) return;   // loaded once already: one window, one listener
  var ME = document.currentScript, BASE = ME && ME.src ? ME.src.replace(/resource_links\.js.*$/, "") : "";
  var ASK = [["cpl", "What is CPL?", "Credit for learning gained outside a college class"], ["terms", "Common terms", "Abbreviations and terms used on these pages"]];
  /* The public header's list, in its order, then the two guides a college's staff read most, which stood in My College's own
     Resources until January 1, 2027; the rest of those are on the Fact Sheet. A page of this site is named by its path. */
  var LINKS = [
    ["library/cpl-initiative-overview/", "The CPL Initiative", "The Chancellor\u2019s Office CPL Initiative, in one page"],
    ["fact-sheet/", "CPL Fact Sheet", "Goals, live progress and funding"],
    ["https://map.rccd.edu/", "MAP", "The Mapping Articulated Pathways (MAP) platform, where colleges record the credit they award"],
    ["https://map.rccd.edu/cpllandingpages/", "Find your college", "Each college\u2019s CPL page and the person to contact"],
    ["https://cpldashboardcccco.azurewebsites.net/insights/dashboard", "MAP dashboard", "Live statewide counts of students, units of credit and savings, by college"],
    ["https://creditforbeingyou.org/", "Credit for Being You", "The student portal: add what you have learned and request credit"],
    ["library/", "CPL Library", "Presentations, films, visuals and briefs"],
    ["library/adopt/", "Credential Catalog", "Credentials colleges award credit for, and how to adopt one in MAP"],
    ["https://map.rccd.edu/cpl_implementation_guide/", "Implementation guide", "Steps to start or expand a college\u2019s CPL program"],
    ["https://map.rccd.edu/counselors/", "Counselor resources", "Guides for counselors who advise students on CPL"]
  ];
  // [term, its full name where the term is short for one, its meaning]
  var TERMS = [
    ["ACE", "American Council on Education", "Recommends college credit for military training and workplace courses."],
    ["AP", "Advanced Placement", "College Board courses and exams taken in high school."],
    ["Articulation", "", "A college\u2019s approval that a credential earns credit for one of its courses."],
    ["ASCCC", "Academic Senate for California Community Colleges", "The statewide body of faculty that adopts credit recommendations."],
    ["Cal-GETC", "California General Education Transfer Curriculum", "One general education pattern for transfer to CSU and UC."],
    ["CCC", "California Community Colleges", "The state\u2019s system of 116 colleges."],
    ["CCCCO", "California Community Colleges Chancellor\u2019s Office", "The state office that leads the system."],
    ["CCN", "Common Course Numbering", "The same course number at every California community college."],
    ["C-ID", "Course Identification Numbering System", "One number for comparable courses at different colleges."],
    ["CLEP", "College-Level Examination Program", "College Board exams that can earn credit for what a person already knows."],
    ["COR", "Course outline of record", "The official description of a course, written and approved by a college\u2019s faculty."],
    ["CPL", "Credit for Prior Learning", "College credit for learning gained outside a college class: at work, in the military, in training or by exam."],
    ["Credential", "", "A license, certification, exam or training record that shows learning."],
    ["Credit by exam", "", "Credit for passing a college\u2019s own exam for a course."],
    ["Credit recommendation", "", "The course and units that faculty say a credential is worth."],
    ["Exhibit", "", "A credential\u2019s record in MAP, with the credit recommended for it."],
    ["JST", "Joint Services Transcript", "The record of a service member\u2019s training and experience."],
    ["LWDB", "Local workforce development board", "The regional board that directs public funding for job training."],
    ["MAP", "Mapping Articulated Pathways", "The statewide platform where colleges review, record and award CPL."],
    ["MOS", "Military occupational specialty", "The code for a service member\u2019s job."],
    ["Noncredit", "", "Classes with no tuition and no units, offered by colleges."],
    ["PLO", "Program learning outcome", "A skill or knowledge a student has after finishing a program."],
    ["Portfolio", "", "A collection of a person\u2019s work that faculty assess for credit."],
    ["SLO", "Student learning outcome", "A skill or knowledge a student has after finishing a course."],
    ["Statewide recommendation", "", "Credit that faculty across the state recommend for a credential, for any college to adopt."]
  ];
  var AWAY = '<i class="cpllk-vh"> (opens in a new tab)</i>';   // heard, not seen
  var D = null, frame, body, goal = null, from = null;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function at(url) { return /^https:/.test(url) ? url : BASE + url; }
  function ask(x, cls) { return '<button type="button"' + (cls ? ' class="' + cls + '"' : "") + ' data-cpllk="' + x[0] + '" aria-haspopup="dialog">' + esc(x[1]) + "</button>"; }
  /* The list's items for a header that draws its own panel: cls is that header's class for a word. */
  function list(cls) {
    css();
    return ASK.map(function (x) { return "<li>" + ask(x, cls) + "<span>" + esc(x[2]) + "</span></li>"; }).concat(LINKS.map(function (x) {
      return '<li><a class="' + cls + '" href="' + esc(at(x[0])) + '" target="_blank" rel="noopener">' + esc(x[1]) + AWAY + "</a><span>" + esc(x[2]) + "</span></li>";
    })).join("");
  }

  /* The Fact Sheet's section alone, as tall as its words. Where the page cannot be reached from this one, it stands whole. */
  function dress() {
    var d = null, sec, n;
    try { d = frame.contentDocument; } catch (e) { /* another site's copy */ }
    sec = d && d.getElementById("what-is-cpl");
    if (!sec) { frame.style.height = "70vh"; return; }
    for (n = sec; n.parentNode && n !== d.body; n = n.parentNode) {
      [].forEach.call(n.parentNode.children, function (x) { if (x !== n && !/^(SCRIPT|STYLE|LINK)$/.test(x.tagName)) x.style.setProperty("display", "none", "important"); });
      n.style.cssText += ";margin:0;padding:0;max-width:none;border:0;background:none;box-shadow:none";   // the window is its page now
    }
    d.body.style.cssText += ";margin:0;padding:12px 0 0;min-height:0;background:none"; d.documentElement.style.background = "none";
    n = sec.querySelector("h2");
    if (n) n.style.setProperty("display", "none", "important");   // the window's own title says it
    sec.classList.remove("collapsed");
    tone();
    d.addEventListener("keydown", leave);   // a key pressed inside the section never reaches the window
    [].forEach.call(sec.querySelectorAll("a[href]"), function (a) { a.target = "_blank"; a.rel = "noopener"; });
    fit(sec);
    if (d.defaultView.ResizeObserver) new d.defaultView.ResizeObserver(function () { fit(sec); }).observe(sec);
  }
  /* The section is dark where the window is: its words lighter than its ground. The page's data-theme cannot say, since COBI
     leaves it off while it follows the device. In dark its cards and its note take the window's own ground, which is COBI's gray
     on one page and navy on another. */
  function sum(color) { return (String(color).match(/[\d.]+/g) || []).slice(0, 3).reduce(function (a, n) { return a + Number(n); }, 0); }
  function tone() {
    var c = getComputedStyle(D), dark = sum(c.color) > sum(c.backgroundColor), r = null;
    try { r = frame.contentDocument.documentElement; } catch (e) { /* another site's copy */ }
    if (!r) return;
    r.setAttribute("data-theme", dark ? "dark" : "light");
    r.style.setProperty("--surface", dark ? c.backgroundColor : "");
    r.style.setProperty("--surface-subtle", dark ? "color-mix(in srgb, var(--ink) 4%, var(--surface))" : "");
  }
  function fit(sec) {
    frame.style.height = Math.ceil(sec.getBoundingClientRect().bottom + sec.ownerDocument.defaultView.scrollY + 12) + "px";
    if (goal === "terms") seek();
  }
  function seek() { body.scrollTop = goal === "terms" ? D.querySelector("#cpllk-terms").offsetTop - body.offsetTop : 0; }
  function build() {
    css();
    D = document.createElement("dialog"); D.className = "cpllk"; D.setAttribute("aria-labelledby", "cpllk-h");
    D.innerHTML = '<div class="cpllk-top"><h2 id="cpllk-h" tabindex="-1">What is CPL?</h2>' + '<button type="button" data-cpllk="terms">Common terms</button>'
      + '<a href="' + esc(at("fact-sheet/")) + '" target="_blank" rel="noopener">CPL Fact Sheet' + AWAY + '</a><button type="button" data-cpllk-close>Close</button></div>'
      + '<div class="cpllk-body" tabindex="0" role="region" aria-label="Credit for Prior Learning, and common terms"><iframe title="Credit for Prior Learning, from the CPL Fact Sheet" scrolling="no"></iframe><h3 id="cpllk-terms" tabindex="-1">Common terms</h3><dl>'
      + TERMS.map(function (t) { return "<div><dt>" + esc(t[0]) + "</dt><dd>" + (t[1] ? "<b>" + esc(t[1]) + ".</b> " : "") + esc(t[2]) + "</dd></div>"; }).join("") + "</dl></div>";
    document.body.appendChild(D);
    frame = D.querySelector("iframe"); body = D.querySelector(".cpllk-body");
    frame.addEventListener("load", dress);
    ["wheel", "touchmove", "keydown"].forEach(function (k) { body.addEventListener(k, function () { goal = null; }, { passive: true }); });   // the reader has moved: stay where they are
    D.addEventListener("click", function (e) { if (e.target === D || e.target.closest("[data-cpllk-close]")) shut(); });
    D.addEventListener("keydown", leave);
    D.addEventListener("close", home);
  }
  function shut() { if (D.close) D.close(); else { D.removeAttribute("open"); home(); } }
  /* Escape closes the window alone: what the page has open under it stays. */
  function leave(e) { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); shut(); } }
  /* Focus goes back to the word that opened the window. Where the list that word stands in has shut, it goes to the word that
     opens the list; on a phone COBI's own stands in another list, so the look goes on from there. */
  function home() {
    var i, list, words;
    for (i = 0; i < 4 && from && (list = from.closest("[hidden]")); i++) {
      words = [].slice.call(document.querySelectorAll('[aria-controls="' + list.id + '"]'));
      from = words.filter(function (w) { return w.getClientRects().length; })[0] || words.filter(function (w) { return w.closest("[hidden]"); })[0] || words[0];
    }
    if (from) from.focus({ preventScroll: true });
    from = null;
  }
  function open(part, by) {
    if (!D) build();
    if (!D.open) from = by || document.activeElement;   // the window's own Common terms opens nothing new
    goal = part === "terms" ? "terms" : "cpl";
    // On the Fact Sheet itself the frame's address differs by a word: a browser may leave a page out of a frame of its own.
    if (!frame.getAttribute("src")) frame.src = at("fact-sheet/") + (location.href.split("#")[0] === at("fact-sheet/") ? "?window" : "") + "#what-is-cpl";
    if (!D.open) { if (D.showModal) D.showModal(); else D.setAttribute("open", ""); tone(); }
    seek();
    D.querySelector(goal === "terms" ? "#cpllk-terms" : "#cpllk-h").focus({ preventScroll: true });
  }
  function css() {
    if (document.getElementById("cpllk-css")) return;
    var s = document.createElement("style"), bg = "var(--surface-opaque, var(--card, var(--surface, Canvas)))", ink = "var(--text-body, var(--ink, CanvasText))", strong = "var(--text-strong, var(--heading, var(--ink, CanvasText)))", link = "var(--link-text, var(--cobalt, var(--link, LinkText)))", ring = "var(--link-mark, var(--cobalt, var(--link, LinkText)))", edge = "var(--border, var(--line, GrayText))";
    s.id = "cpllk-css";
    s.textContent = [
      ".cpllk-vh { position:absolute; width:1px; height:1px; margin:-1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }",
      ".cpllk { box-sizing:border-box; width:min(960px, calc(100vw - 32px)); max-width:none; height:min(88vh, 900px); max-height:none; margin:auto; padding:0; border:1px solid " + edge + "; border-radius:12px; background:" + bg + "; color:" + ink + "; font-size:1rem; line-height:1.5; overflow:hidden; }",
      ".cpllk[open] { display:flex; flex-direction:column; } .cpllk::backdrop { background:color-mix(in srgb, CanvasText 45%, transparent); background:light-dark(color-mix(in srgb, CanvasText 45%, transparent), color-mix(in srgb, Canvas 65%, transparent)); }",
      ".cpllk-top { display:flex; flex-wrap:wrap; align-items:baseline; gap:4px 22px; padding:14px 24px 12px; border-bottom:1px solid " + edge + "; }",
      ".cpllk-top h2 { flex:1 1 auto; margin:0; color:" + strong + "; font-size:1.5rem; line-height:1.2; } .cpllk :is(h2, h3):focus { outline:none; }",
      ":is(.cpllk-top, .cplh-nav) :is(button[data-cpllk], button[data-cpllk-close]), .cpllk-top a { min-height:25px; margin:0; padding:0; border:0; background:none; color:" + link + "; font:inherit; font-weight:600; text-align:left; text-decoration:none; cursor:pointer; }",
      ".cplh-nav button[data-cpllk] { color:var(--cplh-link, " + link + "); }",   // as the links beside it
      ":is(.cpllk-top, .cplh-nav) button:is(:hover, :focus-visible), .cpllk-top a:is(:hover, :focus-visible) { text-decoration:underline; text-underline-offset:3px; }",
      ".cpllk :is(button, a, .cpllk-body):focus-visible { outline:2px solid " + ring + "; outline-offset:2px; } .cpllk .cpllk-body:focus-visible { outline-offset:-2px; }",
      ".cpllk-body { flex:1 1 auto; overflow:auto; overscroll-behavior:contain; padding:0 24px 24px; } .cpllk iframe { display:block; width:100%; height:60vh; border:0; }",
      ".cpllk h3 { margin:14px 0 8px; color:" + strong + "; font-size:1.25rem; } .cpllk dl { margin:0; } .cpllk dl > div { display:grid; grid-template-columns:minmax(120px, 200px) minmax(0, 1fr); gap:0 20px; padding:8px 0; border-top:1px solid " + edge + "; } .cpllk dt { color:" + strong + "; font-weight:600; } .cpllk dd { margin:0; }",
      "@media (max-width:560px) { .cpllk { width:100vw; height:100vh; height:100dvh; border:0; border-radius:0; } .cpllk-top { padding:12px 16px 10px; } .cpllk-top h2 { flex-basis:100%; } .cpllk-body { padding:0 16px 20px; } .cpllk dl > div { grid-template-columns:minmax(0, 1fr); } }"
    ].join("\n");
    document.head.appendChild(s);
  }
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-cpllk]"); if (b) open(b.getAttribute("data-cpllk"), b); });
  /* A page whose header already holds the public list. */
  function join() {
    [].forEach.call(document.querySelectorAll("[data-cplh-links]"), function (w) {
      var p = document.getElementById(w.getAttribute("aria-controls")), ul = p && p.querySelector("ul");
      if (!ul || ul.querySelector("[data-cpllk]")) return;
      css();
      if (w.getAttribute("data-cplh-links") === "all") ul.innerHTML = LINKS.map(function (x, i) {
        return '<li><a href="' + esc(at(x[0])) + '" target="_blank" rel="noopener" aria-describedby="cpllk-d' + i + '">' + esc(x[1]) + '</a><span class="cplh-desc" id="cpllk-d' + i + '">' + esc(x[2]) + "</span></li>";
      }).join("");
      ul.insertAdjacentHTML("afterbegin", ASK.map(function (x) { return "<li>" + ask(x) + '<span class="cplh-desc">' + esc(x[2]) + "</span></li>"; }).join(""));
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", join); else join();
  window.CPL_LINKS = { LINKS: LINKS, TERMS: TERMS, list: list, open: open };
})();
