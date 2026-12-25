/* commons_back.js — the way back to the CPL Commons (#3566, design decision 4; the ruling of 2026-11-21, item 9: "make sure I
 * can always get back to commons from any surface").
 *
 * A link on the Commons front page, one of its cards, or College Data Collection marks the tab it opens; that tab then
 * carries one link at its top until the person leaves it or returns to the front page: "Back to Priority List" when the
 * Priority List opened it, else "Back to CPL Commons". College Data Collection (#collect), every Commons view under
 * #commons/ and Exhibits (#exhibits) carry "Back to CPL Commons" however they were reached, and the Priority List jobs
 * that are also card pages (ALSO_JOBS) carry "Back to Priority List" beside it.
 *
 * Loaded on every page, not with the Commons tab: an address opened cold (a bookmark, a shared link, a reload of
 * #exhibits/held) never boots the Commons tab, and the links must not depend on a visit to it first. Every link on a
 * cold load follows from the address alone, and a click's mark lives in this page's memory only: nothing is stored
 * (tabs never remember, the ruling of 2026-10-21). The link sits in the tab's pane, before its main container, so a view that
 * redraws its own root keeps it, and it comes first in the pane's tab order. */
(function () {
  "use strict";
  if (window.CPL_COMMONS_BACK) return;

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === "text") e.textContent = attrs[k]; else if (k === "cls") e.className = attrs[k]; else e.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function a(href, text) { return el("a", { href: href, text: text }); }

  var BACK = { tab: null, from: "", id: "cpl-back-needs" };
  function tabOf(h) {
    var t = String(h || "").replace(/^#/, "").split("/")[0];
    return t === "collect" ? "commons" : t;
  }
  /* College Collections is the Commons (Sam, 2026-12-25): its lists, and the bar or a course's panel over them, are the page a link
     goes back to, never a view to come back from. */
  function atFront(h) { return /^#?(commons\/?|commons\/(?:lists|bar|course|front|jobs|needs-you|card)(\/.*)?)?$/.test(String(h || "")); }
  /* Exhibits and the Common subject in doubt list are Priority List jobs as well as card pages, so they carry both ways
     back, the Commons first (the Commons review of 2026-12-02: "Add a link back to the Priority List on both"). */
  var ALSO_JOBS = /^(exhibits(\/|$)|coci-lookup\/list\/doubt$)/;
  /* College Data Collection, a Commons view other than the front page, or Exhibits, the Exhibit titles card's own page
     (the Commons Clarity list, S746 to S747: "the Exhibits pages lack back links"). */
  function commonsView(h) {
    var s = String(h || "").replace(/^#/, "");
    return /^(commons\/)?collect(\/|$)/.test(s) || (/^commons\/./.test(s) && !atFront(s)) || /^exhibits(\/|$)/.test(s) || ALSO_JOBS.test(s);
  }
  function placeBack() {
    var old = document.getElementById(BACK.id), h = location.hash || "", t = tabOf(h);
    if (BACK.tab && (t !== BACK.tab || atFront(h))) { BACK.tab = null; BACK.from = ""; }
    var tab = BACK.tab, from = BACK.from;
    if (!tab && commonsView(h)) { tab = tabOf(h); from = "commons"; }
    if (from === "commons" && ALSO_JOBS.test(h.replace(/^#/, ""))) from = "commons-jobs";
    if (!tab) { watchBack(null); if (old) old.parentNode.removeChild(old); return null; }
    var pane = document.getElementById("tab-" + tab);
    if (!pane) return null;
    watchBack(pane);
    if (old && old.parentNode && pane.contains(old) && old.getAttribute("data-back") === from) return old;
    if (old && old.parentNode) old.parentNode.removeChild(old);
    ensureBackCss();
    var links = from === "jobs" ? [a("#commons/lists/assist", "Back to Priority List")] : [a("#commons", "Back to CPL Commons")];
    if (from === "commons-jobs") links.push(document.createTextNode(" · "), a("#commons/lists/assist", "Back to Priority List"));
    var nav = el("nav", { id: BACK.id, cls: "cpl-back-needs", "data-back": from, "aria-label": from === "jobs" ? "Back to the Commons Priority List"
      : from === "commons-jobs" ? "Back to the CPL Commons or its Priority List" : "Back to the CPL Commons" }, links);
    var main = pane.querySelector(":scope > .main-container");
    pane.insertBefore(nav, main || pane.firstChild);
    return nav;
  }
  /* A tab that draws itself on arrival (Courses and Programs, Programs, the Common Subjects Reference) can clear its
     pane and take the link with it (S723, 2026-11-24: "there's no link back to commons, so user gets stranded").
     While the link applies, a watch on that pane puts it back whenever it goes. */
  var BACK_WATCH = { obs: null, pane: null };
  function watchBack(pane) {
    if (BACK_WATCH.pane === pane) return;
    if (BACK_WATCH.obs) BACK_WATCH.obs.disconnect();
    BACK_WATCH.obs = null; BACK_WATCH.pane = pane;
    if (!pane || typeof window.MutationObserver !== "function") return;
    BACK_WATCH.obs = new MutationObserver(function () { if (!document.getElementById(BACK.id)) placeBack(); });
    BACK_WATCH.obs.observe(pane, { childList: true, subtree: true });
  }
  function markBack(href, from) { BACK.tab = tabOf(href); BACK.from = from || "jobs"; }
  document.addEventListener("click", function (e) {
    /* Every Commons view, not only the front page and College Data Collection (S723). */
    var l = e.target && e.target.closest ? e.target.closest("#tab-commons a[href^='#'], .cmf a[href^='#'], .cdd a[href^='#']") : null;
    if (!l || l.hasAttribute("data-onpage")) return;
    var href = l.getAttribute("href");
    if (atFront(href)) return;
    var from = l.closest(".cmf-jobs, .cmf-bar") ? "jobs" : "commons";
    /* A link inside College Data Collection keeps the mark Jobs gave it while it stays in the Commons tab. */
    if (from === "commons" && BACK.tab && BACK.tab === tabOf(href)) return;
    markBack(href, from);
    /* the hash change that follows places it; a link to the address already open places it now */
    if (location.hash === href) placeBack();
  }, true);
  window.addEventListener("hashchange", placeBack);
  window.addEventListener("cpl-tab-activated", function () { placeBack(); });
  /* A cold load: the pane may already be in the page, and its tab's activation may have fired before this file ran. */
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { placeBack(); });
  else placeBack();

  var BACK_CSS = [
    ".cpl-back-needs { max-width:1400px; margin:0 auto; padding:12px 2rem 0; box-sizing:border-box; font-size:.95rem; }",
    ".cpl-back-needs a { display:inline-block; min-height:24px; line-height:24px; color:var(--cobalt); text-decoration:underline; text-underline-offset:3px; font-weight:600; }",
    ".cpl-back-needs a:hover { text-decoration-thickness:2px; }",
    ".cpl-back-needs a:focus-visible { outline:2px solid var(--seal-blue); outline-offset:2px; border-radius:2px; }",
    "#tab-commons .cpl-back-needs a { color:var(--cmn-link); }",
    "#tab-commons .cpl-back-needs a:focus-visible { outline-color:var(--cmn-accent); }",
    /* below 900px the menu button sits at the top left, over whatever scrolls under it */
    "@media (max-width: 900px) { .cpl-back-needs { padding:12px 16px 0 60px; } }"
  ].join("\n");
  function ensureBackCss() {
    if (document.getElementById("cpl-back-needs-css")) return;
    document.head.appendChild(el("style", { id: "cpl-back-needs-css", text: BACK_CSS }));
  }

  window.CPL_COMMONS_BACK = { place: placeBack, mark: markBack, BACK: BACK, ALSO_JOBS: ALSO_JOBS, commonsView: commonsView, atFront: atFront };
})();
