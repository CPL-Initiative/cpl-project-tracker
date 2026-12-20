/* AI Assist, step 1: group like items in the page, from rules (Commons views retirement plan, P0.4, section 3b).
   No model call. Clicking AI Assist on an item seeds a group: the eligible items on the same tab whose normalized
   titles overlap the seed's at a token Jaccard of at least 0.6 AND share the tab's same-tab signal (the same code
   family, issuer or CR topic family). Never Jaccard alone: two- and three-word titles collide at 0.6 (COBIx).
   Seed-centered, so a group cannot chain or drift. At most 25 items, the seed first, then by score.
   TOP is never a grouping signal (CLAUDE.md Rule 7): a caller's signal() must not read it.
   The abbreviation table is kb/title_abbreviations.json, the same file kb/_build_cr_reference.py reads. */
(function () {
  "use strict";
  var THRESHOLD = 0.6, CAP = 25;
  var FOLDS_PATH = "kb/title_abbreviations.json";
  var LIGHTNING = "Go one item at a time. Give me your call and the evidence; I answer keep / change / skip. Nothing goes live without me.";
  var STRUCTURAL = /\b(the|a|an|of|for|to|in|and)\b/g;

  /* The JSON's patterns compiled as the build compiles them: case-insensitive, every match replaced. */
  function compile(table) {
    var list = (table && table.folds) || [];
    return list.map(function (f) { return [new RegExp(f.pattern, "gi"), f.replace]; });
  }
  var folds = null;
  function setFolds(table) { folds = compile(table); return folds; }
  /* Resolves true once the table is read, false if it could not be; a caller says so rather than grouping silently
     without it. */
  function loadFolds(url) {
    if (folds) return Promise.resolve(true);
    if (typeof fetch !== "function") return Promise.resolve(false);
    return fetch(url || FOLDS_PATH, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) return false;
      return r.json().then(function (j) { setFolds(j); return true; });
    }).catch(function () { return false; });
  }
  function foldsReady() { return !!folds; }

  function fold(text) {
    var t = String(text || "").toLowerCase();
    (folds || []).forEach(function (f) { t = t.replace(f[0], f[1]); });
    return t;
  }
  /* The JS twin of _build_cr_reference.py topic_key: fold, drop parentheticals, punctuation to space, drop the
     structural words, collapse spaces. */
  function norm(text) {
    var t = fold(text);
    t = t.replace(/\(.*?\)/g, " ");
    t = t.replace(/[^a-z0-9]+/g, " ");
    t = t.replace(STRUCTURAL, " ");
    return t.replace(/\s+/g, " ").trim();
  }
  function tokens(text) {
    var out = {};
    norm(text).split(" ").forEach(function (w) { if (w) out[w] = true; });
    return out;
  }
  function jaccard(a, b) {
    var inter = 0, n = 0, k;
    for (k in a) { n++; if (b[k]) inter++; }
    for (k in b) if (!a[k]) n++;
    return n ? inter / n : 0;
  }

  /* The topic half of a credit recommendation, as kb/_build_cr_reference.py parse_rec reads it: "3 hours in X"
     and "3.0 semester units in X" give X. A text that does not fit the shape is its own topic. */
  var NUM = "\\d+(?:\\.\\d+)?";
  var SHAPE = new RegExp("^\\s*" + NUM + "(?:\\s*(?:-|\u2013|\u2014|to|or)\\s*" + NUM + ")?\\s*(?:hours?|units?|credits?|semester\\s+units?)\\s+in\\s+(.+?)\\s*$", "i");
  function topic(text) {
    var m = SHAPE.exec(String(text || ""));
    return m ? m[1].trim() : String(text || "").trim();
  }
  function words(text) { return Object.keys(tokens(text)); }
  function holds(have, need) { for (var i = 0; i < need.length; i++) if (!have[need[i]]) return false; return need.length > 0; }
  /* The same-topic-family test for CRs, centered on the seed (the JS twin of topic_families): a topic is a key of
     at least two words, the seed's own or any loaded key whose words are a strict subset of the seed's; an item is
     in the seed's family when it holds every word of one of those topics. Seed-centered, so it never chains. */
  function familyOf(seedText, texts) {
    var sw = words(seedText), sset = tokens(seedText), topics = sw.length >= 2 ? [sw] : [];
    (texts || []).forEach(function (t) {
      var w = words(t);
      if (w.length >= 2 && w.length < sw.length && holds(sset, w)) topics.push(w);
    });
    return function (text) {
      var have = tokens(text);
      return topics.some(function (tw) { return holds(have, tw); });
    };
  }

  /* opts: title(item) the text compared; signal(item) the same-tab signal (an empty signal never groups);
     related(item) in place of signal, a test that the item shares the seed's same-tab signal (familyOf);
     eligible(item) uncurated and unheld; key(item) identity, so the seed is never listed twice;
     threshold and cap to override 0.6 and 25.
     Returns [{ item, score }] with the seed first at 100, then members by score (0-100), ties by title. */
  function group(seed, items, opts) {
    opts = opts || {};
    var title = opts.title || function (x) { return x && x.title; };
    var signal = opts.signal || function () { return ""; };
    var eligible = opts.eligible || function () { return true; };
    var key = opts.key || function (x) { return x; };
    var min = opts.threshold == null ? THRESHOLD : opts.threshold;
    var cap = opts.cap || CAP;
    var sTok = tokens(title(seed)), sSig = String(signal(seed) || ""), sKey = key(seed);
    var related = opts.related || null;
    var out = [];
    if (related || sSig) {
      (items || []).forEach(function (it) {
        if (key(it) === sKey || !eligible(it)) return;
        if (related ? !related(it) : String(signal(it) || "") !== sSig) return;
        var j = jaccard(sTok, tokens(title(it)));
        if (j >= min) out.push({ item: it, score: Math.round(j * 100) });
      });
    }
    out.sort(function (a, b) {
      return b.score - a.score || String(title(a.item)).localeCompare(String(title(b.item)));
    });
    return [{ item: seed, score: 100 }].concat(out.slice(0, cap - 1));
  }

  /* Copy prompt for a group, every tab: the items in the LIGHTNING format, so an outside bot works the whole group. */
  function prompt(tabLabel, members, opts) {
    opts = opts || {};
    var title = opts.title || function (x) { return x && x.title; };
    var lines = ["AI Assist on the " + tabLabel + " list: " + members.length + " like item" + (members.length === 1 ? "" : "s") +
      ", grouped by shared words and " + (opts.signalLabel || "a shared signal") + ". Check each one."];
    members.forEach(function (m, i) {
      var extra = opts.detail ? opts.detail(m.item) : "";
      lines.push((i + 1) + ". " + title(m.item) + (extra ? " (" + extra + ")" : "") + (i ? ", match " + m.score : ", the item you started from"));
    });
    lines.push(LIGHTNING);
    return lines.join("\n");
  }

  var api = { THRESHOLD: THRESHOLD, CAP: CAP, FOLDS_PATH: FOLDS_PATH, LIGHTNING: LIGHTNING,
    setFolds: setFolds, loadFolds: loadFolds, foldsReady: foldsReady,
    fold: fold, norm: norm, tokens: tokens, jaccard: jaccard, topic: topic, familyOf: familyOf, group: group, prompt: prompt };
  if (typeof window !== "undefined") window.CPL_COMMONS_ASSIST = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
