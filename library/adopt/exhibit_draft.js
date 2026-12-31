/* The exhibit a credit request leads to, on the evidence page (library/adopt/evidence/). Sam, 2026-12-30: "there's still no
 * throughput to MAP where the exhibits are built", and "pick the best features from each view and make sure a version of
 * those are on our views" (r-best-features-of-each-view-on-our-views-sam-2026-12-30).
 *
 * Where the Mapping Articulated Pathways (MAP) platform already holds an exhibit for the credential, the college adopts
 * that one: most new exhibits are denied because a similar one exists. Where it holds none, this answers MAP's own Create a
 * New Exhibit form, section by section and in its order, from what the page already read, each answer with Copy beside it.
 * The form's sections and fields are the ones in the Library's training guide (GUIDE). A field only the college can answer
 * is named at the foot. It writes nothing.
 *
 * window.CPL_EXHIBIT_DRAFT: draft (pure: the evidence page's model in, the exhibit out), html, wire.
 */
(function () {
  "use strict";

  var MAP_PAGE = "https://cpldashboardcccco.azurewebsites.net/insights/exhibit-courses", VIEW = "&View=Non-Military";  // map_links.js
  var me = document.currentScript && document.currentScript.src, HERE = me ? me.split("?")[0].replace(/[^\/]*$/, "") : "../";  // library/adopt/, from whichever page reads this
  var GUIDE = HERE + "../the-new-exhibit-module-training-guide-mxhsklz6/";
  // MAP's CPL types, the likeliest for a certification first, and the learning mode most of its exhibits of that type carry
  // (chatbox_exhibits, read 2026-12-30: Industry training on 1,764 of 2,253 industry certifications).
  var MODE = { "Industry Certification": "Industry training (I)", "Credit By Exam": "Self-study, exam preparation, other (S)",
    "Portfolio Review": "Apprenticeships, internships, work-based learning, industry-based experiential learning (A)",
    "Standardized Assessment": "Self-study, exam preparation, other (S)", Military: "Military training (M)", Other: "Other (O)" };
  var FEW = 8;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function draft(m) {
    var c = m.card || {}, held = (c.exhibits || []).slice().sort(function (a, b) { return (b.college === m.college) - (a.college === m.college) || a.college.localeCompare(b.college) || a.id.localeCompare(b.id); });
    if (held.length) return { adopt: held, own: held[0].college === m.college };
    var type = Object.keys(MODE).filter(function (t) { return (c.types || []).indexOf(t) >= 0; })[0] || (/^exam\b/.test(c.kind || "") ? "Standardized Assessment" : "Industry Certification");
    var skills = m.rows.filter(function (r) { return r.found; });
    function kept(fields) { return fields.filter(function (f) { return f[1]; }); }
    return {
      credited: m.awards.length, competencies: skills.length, about: !!m.about,
      parts: [
        ["CPL Type", kept([["Exhibit Title", m.cert], ["CPL Type", type], ["Learning Mode", MODE[type]], ["Industry Sector", c.sector], ["Agency", m.issuer]])],
        ["Exhibit Details", kept([["Description", m.about]])],
        ["Credit Recommendations", kept([["Course", [m.code, m.title].filter(Boolean).join(" ")], ["Units", m.units ? String(m.units) : ""]])],
        ["Competencies", skills.reduce(function (a, r) { return a.concat(kept([["Title", r.name], ["Description", r.cert.join(" ")]])); }, [])],
        ["Required Evidence", [["Evidence", m.cert + (m.issuer ? ", issued by " + m.issuer : "")]]]
      ].filter(function (p) { return p[1].length; })
    };
  }

  // The whole draft as plain words, to paste into a message or a document.
  function text(d) { return d.parts.map(function (p) { return p[0] + "\n" + p[1].map(function (f) { return f[0] + ": " + f[1]; }).join("\n"); }).join("\n\n"); }

  var CSS = [
    ".exd h3, .exd details { margin-top: 18px; } .exd p + p { padding-top: 6px; } .exd h2 + p { padding-top: 8px; } .exd .exd-t + p { padding-top: 14px; }",
    ".exd-t { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: .95rem; margin-top: 4px; } .exd-f { width: 11rem; } .exd-c { width: 4.6rem; }",
    ".exd-t :is(th, td) { text-align: left; vertical-align: top; padding: 8px 14px 8px 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; } .exd-t th { font-weight: 600; color: var(--muted); } .exd-t td:last-child { padding-right: 0; text-align: right; }",
    ".exd summary { cursor: pointer; font-weight: 700; color: var(--heading); min-height: 24px; } .exd-n { color: var(--muted); }",
    ".exd .sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }",
    "@media (max-width: 560px) { .exd-f { width: 7rem; } .exd-c { width: 3.6rem; } }",
    "@media print { .exd button { display: none; } }"
  ].join("\n");
  function ensureCss() {
    if (document.getElementById("exd-css")) return;
    var e = document.createElement("style"); e.id = "exd-css"; e.textContent = CSS; document.head.appendChild(e);
  }

  function html(d) {
    ensureCss();
    if (d.adopt) {
      return '<section class="exd" id="ev-exhibit"><h2>Exhibit to adopt</h2><p>' + (d.own ? "Your college has one on file in MAP." : "MAP holds one already. An adopted exhibit skips MAP team review.") + "</p><ul>"
        + d.adopt.slice(0, FEW).map(function (e) { return '<li><a href="' + MAP_PAGE + "?Exhibit=" + encodeURIComponent(e.id) + VIEW + '" target="_blank" rel="noopener">' + esc(e.id) + "</a> " + esc(e.college || "MAP") + "</li>"; }).join("")
        + "</ul>" + (d.adopt.length > FEW ? "<p>And " + (d.adopt.length - FEW) + " more in MAP.</p>" : "") + "</section>";
    }
    var n = 0;
    function part(p) {
      var rows = '<table class="exd-t"><colgroup><col class="exd-f"><col><col class="exd-c"></colgroup><tbody>' + p[1].map(function (f) {
        return '<tr><th scope="row">' + esc(f[0]) + '</th><td id="exd-' + n + '">' + esc(f[1]) + '</td><td><button type="button" class="word" data-exd="' + n++ + '">Copy<span class="sr-only"> ' + esc(f[0]) + "</span></button></td></tr>";
      }).join("") + "</tbody></table>";
      return p[0] === "Competencies" ? "<details><summary>" + p[0] + " (" + d.competencies + ", optional)</summary>" + rows + "</details>" : "<h3>" + p[0] + "</h3>" + rows;
    }
    return '<section class="exd" id="ev-exhibit"><h2>MAP exhibit draft</h2><p>In MAP, open Articulations, MAP Exhibit Management, then Create a New Exhibit. <a href="' + GUIDE + '">Training guide</a></p>'
      + (d.credited ? "<p>Search MAP first: " + (d.credited === 1 ? "a college awards" : d.credited + " colleges award") + " CPL for it already, and their exhibit can be adopted.</p>" : "")
      + '<p><button type="button" class="word" data-exd="all">Copy all</button> <span class="exd-n" role="status"></span></p>' + d.parts.map(part).join("")
      + "<p>" + (d.about ? "CPL-AI wrote the description. " : "") + "Your college adds the hours, the TOP, SOC and CIP codes, the dates and any notes. The MAP team reviews a new exhibit in up to a week.</p></section>";
  }

  function wire(root, d) {
    var note = root.querySelector(".exd-n");
    Array.prototype.forEach.call(root.querySelectorAll("[data-exd]"), function (b) {
      b.onclick = function () {
        var k = b.getAttribute("data-exd"), cell = k === "all" ? null : root.querySelector("#exd-" + k), name = k === "all" ? "The draft" : cell.parentNode.querySelector("th").textContent;
        // Where the browser refuses, the answer is selected on the page, ready for the reader's own copy.
        function no() { var r = document.createRange(), s = window.getSelection(); r.selectNodeContents(cell || root.querySelector(".exd")); s.removeAllRanges(); s.addRange(r); note.textContent = name + " is selected. Copy it with your keyboard."; }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(cell ? cell.textContent : text(d)).then(function () { note.textContent = name + " copied"; }, no); else no();
      };
    });
  }

  window.CPL_EXHIBIT_DRAFT = { draft: draft, html: html, text: text, wire: wire };
})();
