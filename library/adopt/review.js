/* A faculty review on one screen: a credential no college credits yet, beside the common course it matches best (Sam,
 * 2026-12-31: "as a faculty member, how do I easily take action on reviewing these? see if you can make it easy", with
 * Certified Welder as the example, r-credential-catalog-five-changes-sam-2026-12-31).
 *
 * review_matches.json (kb/_build_review_matches.py) holds the issuer's published skills beside each course's outcomes, one
 * 0 to 100 score an outcome: how much of what the course asks the certification covers. That is the evidence page's
 * measure (evidence.js), so a score means the same thing on both. A checked outcome is the reader's decision: the page
 * checks none by itself, and one word checks every outcome at GOOD or above.
 *
 * What is decided here becomes the exhibit MAP asks for (exhibit_draft.js), with Copy beside each field, and it goes with
 * the request the Catalog already sends, in its note. Marks last as long as the page is open; nothing is stored.
 *
 * window.CPL_REVIEW: load, best, model (pure), text (pure), html, wire, note, GOOD.
 */
(function () {
  "use strict";

  var me = document.currentScript && document.currentScript.src;
  var BASE = me ? me.split("?")[0].replace(/[^\/]*$/, "") : "./";  // library/adopt/
  var GOOD = 70;
  var file = null, reading = null, picks = {}, marks = {};   // marks: the reader's checks and units, by credential and course

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }
  function num(x) { return String(Math.round(Number(x) * 100) / 100); }
  function unitsOf(u) { return !u || u[1] == null ? "" : u[0] === u[1] ? num(u[1]) + (Number(u[1]) === 1 ? " unit" : " units") : num(u[0]) + " to " + num(u[1]) + " units"; }

  // The file once; a page that cannot read it shows the section without matches.
  function load() {
    if (!reading) {
      reading = Promise.resolve(typeof window.fetch === "function" ? window.fetch(BASE + "review_matches.json", { cache: "no-cache" }) : null)
        .then(function (r) { return r && r.ok ? r.json() : null; })
        .then(function (d) { file = d && d.matches && typeof d.matches === "object" ? d : null; return file; })
        .catch(function () { return null; });
    }
    return reading;
  }
  function found(k) { return file && file.matches[k] || null; }
  function best(k) { var m = found(k); return m && m.courses && m.courses[0] || null; }

  // One credential beside one of its courses, as the page shows it: pure, from the file's own shape.
  function model(d, r, pick, college) {
    var m = d && d.matches && d.matches[r.k], c = m && m.courses && m.courses[pick || 0];
    if (!c) return null;
    var here = null, ci = (d.colleges || []).indexOf(college);
    if (ci >= 0) (c.at || []).forEach(function (a) { if (a[0] === ci && !here) here = { code: a[1], title: a[2] || c.t, units: a[3] }; });
    return {
      key: r.k + "|" + c.id, cert: r.t, issuer: r.i || "", sector: r.sector || "", id: c.id, cid: c.cid || "", title: c.t, match: c.match, units: unitsOf(c.u), picked: college || "",
      colleges: (c.at || []).length, onFile: c.on_file || 0, college: here ? college : "", here: here,
      courses: m.courses.map(function (x) { return [x.id, x.t, x.match]; }), pick: pick || 0,
      rows: c.rows.map(function (x, i) {
        return { i: i, says: x[0], by: x[1], same: x[2], score: x[3], cert: (x[4] || []).map(function (s) { return m.skills[s] && m.skills[s][0]; }).filter(Boolean), why: x[5] || "" };
      }).sort(function (a, b) { return b.score - a.score || a.i - b.i; })
    };
  }
  function kept(m) {
    if (!marks[m.key]) marks[m.key] = { met: {}, units: m.here && m.here.units ? num(m.here.units) : "" };
    return marks[m.key];
  }
  function metRows(m) { var k = kept(m); return m.rows.filter(function (r) { return k.met[r.i]; }); }
  function sum(m) { return metRows(m).length + " of " + plural(m.rows.length, "outcome", "outcomes") + " met"; }

  // The review as plain words: for a message, a document, the print, and the note of a request.
  function text(m) {
    var k = kept(m), met = metRows(m), rest = m.rows.filter(function (r) { return !k.met[r.i]; });
    function line(r) { return "- " + r.says + " (match " + r.score + ")"; }
    return [m.cert + (m.issuer ? ", " + m.issuer : ""),
      "Course: " + (m.here ? m.here.code + " " + m.here.title + ", " + m.college + " (common course " + m.id + ")" : m.id + " " + m.title),
      "Match: " + m.match, sum(m) + (k.units ? ", " + k.units + (Number(k.units) === 1 ? " unit" : " units") : "")]
      .concat(met.length ? ["", "Met"].concat(met.map(line)) : [], rest.length ? ["", "Not checked"].concat(rest.map(line)) : []).join("\n");
  }
  // A short mark for an outcome's words: a link names the checked outcomes by it, so an outcome that was reworded comes back unchecked.
  function mark(s) {
    var h = 2166136261, i;
    for (i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return ("0000" + (h >>> 0).toString(36)).slice(-4);
  }
  // The open review's address: the credential, the college, the common course, the checked outcomes and the units.
  function query() {
    if (!wired) return [];
    var k = kept(wired), met = metRows(wired).map(function (r) { return mark(r.says); });
    return [["credential", wired.cert], ["issuer", wired.issuer], ["college", wired.picked], ["review", wired.id], ["met", met.join(".")], ["units", met.length ? k.units : ""]]
      .filter(function (x) { return x[1]; });
  }
  function link() { return "library/adopt/?" + query().map(function (x) { return x[0] + "=" + encodeURIComponent(x[1]); }).join("&"); }
  // A link's marks, back on the review they were made on.
  function restore(k, given) {
    var m = found(k), at = -1, met = String(given.met || "").split(".");
    ((m && m.courses) || []).forEach(function (c, i) { if (c.id === given.review) at = i; });
    if (at < 0) return false;
    var on = {}; m.courses[at].rows.forEach(function (x, i) { if (met.indexOf(mark(x[0])) >= 0) on[i] = true; });
    picks[k] = at; marks[k + "|" + given.review] = { met: on, units: String(given.units || "").replace(/[^0-9.]/g, "").slice(0, 5) };
    return true;
  }
  // What goes with a request, within the note's 1,000 characters: the address, the facts, and every checked outcome by name,
  // cut at one length where they do not all fit whole.
  function note(k) {
    var open = wired && wired.key.split("|")[0] === k ? wired : null;
    if (!open || !metRows(open).length) return null;
    var all = text(open).split("\n"), head = ["Faculty review", "Link: " + link()].concat(all.slice(0, 4), ["Met"]), met = metRows(open).map(function (r) { return "- " + r.says; });
    var room = 998 - head.join("\n").length - met.length, cap = Math.max.apply(null, met.map(function (l) { return l.length; }));
    function size(n) { return met.reduce(function (t, l) { return t + Math.min(l.length, n); }, 0); }
    while (cap > 12 && size(cap) > room) cap -= 1;
    return head.concat(met.map(function (l) { return l.length > cap ? l.slice(0, cap - 1) + "\u2026" : l; })).join("\n").slice(0, 999);
  }
  // The same facts in the shape exhibit_draft.js fills MAP's form from: the checked outcomes are the competencies.
  function forMap(m) {
    var k = kept(m);
    // MAP makes an exhibit's ID from its title, and its page link refuses an ID with a parenthesis: the short form stays out.
    return { cert: m.cert.replace(/\s*\([^)]*\)\s*$/, ""), issuer: m.issuer, about: "", code: m.here ? m.here.code : m.cid || m.id, title: m.here ? m.here.title : m.title, units: k.units, awards: [],
      card: { exhibits: [], types: ["Industry Certification"], sector: m.sector },
      rows: metRows(m).map(function (r) { return { found: true, name: r.says, cert: r.cert }; }) };
  }

  var CSS = [
    ".rvw { container-type: inline-size; } .rvw h3 { margin: 18px 0 6px; } .rvw label.f { display: block; font-size: .84rem; font-weight: 600; margin: 0 0 4px; }",
    ".rvw select { width: 100%; min-height: 38px; font: inherit; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: 9px; background: var(--surface); color: inherit; }",
    ".rvw-at { margin: 6px 0 0; font-size: .88rem; color: var(--muted); }",
    ".rvw-sum { display: flex; flex-wrap: wrap; gap: 4px 18px; align-items: baseline; justify-content: space-between; margin: 14px 0 0; } .rvw-sum b { font-variant-numeric: tabular-nums; }",
    ".rvw .rvw-l { list-style: none; margin: 6px 0 0; padding: 0; } .rvw-l > li { display: grid; grid-template-columns: 24px minmax(0, 1fr) 96px; gap: 2px 10px; padding: 10px 0; border-top: 1px solid var(--line); }",
    ".rvw-l input { width: 20px; height: 20px; margin: 2px 0 0; accent-color: var(--link-mark, var(--link)); } .rvw-l label { font-weight: 600; overflow-wrap: anywhere; min-height: 24px; }",
    ".rvw-l .rvw-m { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; } .rvw-m b { display: inline-block; min-width: 1.7em; font-weight: 400; } .rvw-m .conf { display: inline-block; width: 56px; margin-right: 6px; }",
    ".rvw-d { grid-column: 2 / -1; font-size: .88rem; } .rvw-d p { margin: 2px 0 0; } .rvw-d .by { color: var(--muted); }",
    ".rvw-u { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 18px; margin: 14px 0 0; } .rvw-u input { width: 5rem; min-height: 38px; font: inherit; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: 9px; background: var(--surface); color: inherit; } .rvw-u label { font-weight: 600; }",
    "@container (max-width: 420px) { .rvw-l > li { grid-template-columns: 24px minmax(0, 1fr); } .rvw-l .rvw-m { grid-column: 2; text-align: left; } }",
    "@container (min-width: 720px) { .rvw-l > li { grid-template-columns: 24px minmax(0, 1fr) minmax(0, 1fr) 96px; } .rvw-l .rvw-m { grid-column: 4; grid-row: 1; } .rvw-d { grid-column: 3; grid-row: 1; } }",
    "@media print { .rvw button, .rvw select { display: none; } }"
  ].join("\n");
  function ensureCss() {
    if (document.getElementById("rvw-css")) return;
    var e = document.createElement("style"); e.id = "rvw-css"; e.textContent = CSS; document.head.appendChild(e);
  }

  function row(m, r) {
    var id = "rvw-" + r.i, on = kept(m).met[r.i];
    return '<li><input type="checkbox" id="' + id + '" data-rv-met="' + r.i + '"' + (on ? " checked" : "") + ' aria-describedby="' + id + '-d">'
      + '<label for="' + id + '">' + esc(r.says) + "</label>"
      + '<span class="rvw-m"><span class="conf" aria-hidden="true"><i style="width:' + r.score + '%"></i></span><span class="sr-only">Match </span><b>' + r.score + "</b></span>"
      + '<div class="rvw-d" id="' + id + '-d"><p class="by">' + esc(r.by) + (r.same > 1 ? " · " + r.same + (m.onFile >= r.same ? " of " + m.onFile + " outlines ask the same" : " colleges ask the same") : "") + "</p>"
      + (r.cert.length ? "<p><b>Certification:</b> " + r.cert.map(esc).join(" · ") + "</p>" + (r.why ? "<p>" + esc(r.why) + "</p>" : "") : "<p>Not in the certification</p>") + "</div></li>";
  }
  function html(m) {
    ensureCss();
    var k = kept(m);
    return '<section class="rvw" id="rv-match" aria-labelledby="rv-match-h"><h3 id="rv-match-h">Course match</h3>'
      + '<label class="f" for="rv-course">Common course</label><select id="rv-course">' + m.courses.map(function (c, i) {
        return '<option value="' + i + '"' + (i === m.pick ? " selected" : "") + ">" + esc(c[0] + " " + c[1]) + ", match " + c[2] + "</option>"; }).join("") + "</select>"
      + '<p class="rvw-at">' + [m.here ? "<b>" + esc(m.college) + ": " + esc(m.here.code) + "</b>" : "", plural(m.colleges, "college", "colleges"), m.units].filter(Boolean).join(" · ") + "</p>"
      + '<p class="rvw-sum"><b role="status" id="rv-sum">' + sum(m) + '</b> <button type="button" class="word" data-rv-good>Check ' + GOOD + " and up</button></p>"
      + '<ul class="rvw-l">' + m.rows.map(function (r) { return row(m, r); }).join("") + "</ul>"
      + '<p class="rvw-u"><label for="rv-units">Units</label><input id="rv-units" type="text" inputmode="decimal" maxlength="5" value="' + esc(k.units) + '">'
      + '<button type="button" class="word" data-rv-copy>Copy review</button> <button type="button" class="word" data-rv-link>Copy link</button> <button type="button" class="word" data-rv-send>Send review</button> <span role="status" id="rv-copied"></span></p>'
      + '<div id="rv-exhibit"></div></section>';
  }

  // Draws the review into a place on the page and keeps it in step with the reader's checks.
  var wired = null;
  function wire(at, r, college, pick) {
    if (pick == null) pick = picks[r.k] || 0;
    picks[r.k] = pick;
    var m = model(file, r, pick, college);
    wired = m;
    if (!at || !m) return null;
    at.innerHTML = html(m);
    var k = kept(m), q = function (s) { return at.querySelector(s); };
    function exhibit() {
      var X = window.CPL_EXHIBIT_DRAFT, box = q("#rv-exhibit");
      if (!X || !box) return;
      if (!metRows(m).length) { box.innerHTML = ""; return; }
      var d = X.draft(forMap(m)); box.innerHTML = X.html(d); X.wire(box, d);
    }
    // The request below carries the review once an outcome is checked, and says so.
    function carries() {
      var form = document.getElementById("pn-ask-form"), say = document.getElementById("rv-goes");
      if (!form) return;
      if (!say) { say = document.createElement("p"); say.id = "rv-goes"; say.className = "rt"; form.parentNode.insertBefore(say, form); }
      say.hidden = !metRows(m).length; say.textContent = "Your review goes with it: " + sum(m) + (k.units ? ", " + k.units + (Number(k.units) === 1 ? " unit" : " units") : "") + ".";
    }
    function moved() { if (window.CPL_REVIEW.changed) window.CPL_REVIEW.changed(); }
    function again() { q("#rv-sum").textContent = sum(m); exhibit(); carries(); moved(); }
    q("#rv-course").onchange = function () { wire(at, r, college, Number(this.value)); var s = at.querySelector("#rv-course"); if (s) s.focus(); };
    q("[data-rv-good]").onclick = function () {
      m.rows.forEach(function (x) { if (x.score >= GOOD) k.met[x.i] = true; });
      Array.prototype.forEach.call(at.querySelectorAll("[data-rv-met]"), function (b) { b.checked = !!k.met[b.getAttribute("data-rv-met")]; });
      again();
    };
    Array.prototype.forEach.call(at.querySelectorAll("[data-rv-met]"), function (b) {
      b.onchange = function () { var i = b.getAttribute("data-rv-met"); if (b.checked) k.met[i] = true; else delete k.met[i]; again(); };
    });
    q("#rv-units").oninput = function () { k.units = this.value.replace(/[^0-9.]/g, ""); exhibit(); carries(); moved(); };
    q("[data-rv-send]").onclick = function () { var h = document.getElementById("pn-req"), c = document.getElementById("pn-ask-college"); if (h) h.scrollIntoView(); if (c) c.focus({ preventScroll: true }); };
    function copies(what, words, failed) {
      q(what).onclick = function () {
        var say = q("#rv-copied"), no = function () { say.textContent = failed; };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(words()).then(function () { say.textContent = "Copied"; }, no); else no();
      };
    }
    copies("[data-rv-copy]", function () { return text(m); }, "Not copied. Select the text and copy it.");
    copies("[data-rv-link]", function () { return location.origin + location.pathname + link().replace("library/adopt/", ""); }, "Not copied. The link is in the address bar.");
    again();
    return m;
  }

  window.CPL_REVIEW = { load: load, found: found, best: best, model: model, text: text, html: html, wire: wire, note: note, query: query, restore: restore, mark: mark, changed: null, GOOD: GOOD };
})();
