/* commons_gather_view.js — Gather, a view of the Collect bar's More tab at #commons/bar/more/gather (retirement item 15).
 *
 * Gather joins the courses whose words match into one common course (commons_gather.js, S725). It was a view of the old Courses and
 * Programs page, which keeps only its lookup of local courses. That page's file (coci_lookup.js) still holds what Gather reads.
 *
 * Collect loads this small file on every visit. The rest (commons_gather.js, the local course list and two course files) loads when
 * the view opens.
 *
 *   view    (the view's name, Collect's model, its host) -> the view's node: a line while it loads, then Gather, or why it did not load.
 *   words   true: what follows the view in its address after a question mark is Gather's own, so a gather can be linked and run again.
 *           Collect keeps those words (host.words, host.setWords), as the address writes them.
 */
(function () {
  "use strict";
  var KEY = "gather", TITLE = "Gather courses";
  var LEDE = "Finds the courses whose titles hold your words, lets you uncheck any that do not belong, and joins the rest into one common course.";
  var api = null, shown = null;
  function wordsOf(address) { var a = String(address || ""), i = a.indexOf("?"); return i < 0 ? "" : a.slice(i); }
  function say(node, role, text) {
    var p = document.createElement("p");
    p.setAttribute("role", role); p.textContent = text;
    node.textContent = ""; node.appendChild(p);
  }
  function reads() { return window.CPL_COCI_LOOKUP_TAB && window.CPL_COCI_LOOKUP_TAB.gather; }
  function load() {
    var T = window.CPL_TABS;
    if (reads()) return reads().ready();
    if (!T || typeof T.loadScript !== "function") return Promise.reject(new Error("no script loader"));
    return new Promise(function (res) { T.loadScript("coci_lookup.js", "CPL_COCI_LOOKUP_TAB", res); }).then(function () {
      if (!reads()) throw new Error("coci_lookup.js did not arrive");
      return reads().ready();
    });
  }
  function make(host) {
    var D = reads().reads();
    D.tab = "commons/bar/more";
    D.hash = host.words;
    D.onAddress = function (address) { if (shown && shown.isConnected) host.setWords(wordsOf(address)); };
    D.signIn = function (mount) {
      var SI = window.CPL_REVIEWER_SIGNIN;
      if (SI && typeof SI.mountInto === "function") SI.mountInto(mount, { title: "Sign in to gather courses", returnTab: "commons",
        blurb: "A reviewer signed in with the magic link saves a gather: one merge or move row per course, each one undoable." });
      else say(mount, "status", "The sign-in box did not load here; sign in from the header, then come back.");
    };
    return window.CPL_COMMONS_GATHER.create(D);
  }
  function view(key, M, host) {
    if (key !== KEY) return null;
    var node = shown = document.createElement("div");
    /* The same words draw the same Gather again (a renewed sign-in), with what the person unchecked. New words are a new gather. */
    if (api && wordsOf(api.address()) !== host.words()) api = null;
    if (api) { api.render(node); return node; }
    say(node, "status", "Loading today's common courses and their local courses…");
    load().then(function () {
      if (node !== shown || !node.isConnected) return;   /* the view was drawn again, or left, while its files loaded */
      api = make(host);
      node.textContent = ""; api.render(node);
      host.setWords(wordsOf(api.address()));   /* the words in Gather's own order, so a link typed in another order is the same gather on the next draw */
    }, function (e) { say(node, "alert", "Gather could not be loaded (" + (e && e.message ? e.message : e) + "). Reload the page to try again."); });
    return node;
  }
  var ext = { id: KEY, views: {}, ledes: {}, view: view, words: true };
  ext.views[KEY] = TITLE; ext.ledes[KEY] = LEDE;
  (window.CPL_CDC_EXT = window.CPL_CDC_EXT || []).push(ext);
  window.CPL_COLLECT_GATHER = { view: view, KEY: KEY, TITLE: TITLE };
})();
