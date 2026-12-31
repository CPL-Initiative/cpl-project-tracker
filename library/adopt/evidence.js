/* A request that carries its evidence: one certification beside one course at one college, skill area by skill area
 * (Sam, 2026-12-28: "the request would be strong if it came to the college showing the skill and slo/objective alignment
 * and confidence score", r-request-shows-skill-to-outcome-alignment-sam-2026-12-28).
 *
 * One page, one address, three uses. evidence/?credential=&issuer=&college=&course= is the page a college opens from the
 * link in the message a person sends; the Catalog's request form shows the same page small, before anything is sent
 * (preview); and it prints. It writes nothing and remembers nothing.
 *
 * What it reads: the Catalog's card and the colleges that award CPL for it (adopt_data.json, adopt_more.json), the card's
 * comparison (adopt_ai.json names it, since half of the cards carry a title CPL-AI does not, and kb/cpl_ai/hosted/shards/
 * holds it), the ratings (evidence/ratings.json), the college's outcomes and objectives in its own words
 * (course_outcomes, public read) and the areas the issuer publishes (credential_skills.json). Where one of the first
 * three cannot be read the page says so and claims nothing.
 *
 * CPL-AI drew its skill areas from the course outline and looked for each in the certification: in all of its rows the
 * course side is covered, and the certification side is the one that can be missing. So the count is of the course's skill
 * areas, and a missing one reads "Not found in the certification".
 *
 * window.CPL_EVIDENCE: build (pure: the files' own shapes in, one model out), load, page, preview, address, start.
 */
(function () {
  "use strict";

  var me = document.currentScript && document.currentScript.src;
  var BASE = me ? me.split("?")[0].replace(/[^\/]*$/, "") : "./";  // library/adopt/
  var SHARDS = BASE + "../../kb/cpl_ai/hosted/shards/";
  var REST = "https://hvuwhnbuahrtptokpqfh.supabase.co/rest/v1";
  var ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh2dXdobmJ1YWhydHB0b2twcWZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1NzI0ODEsImV4cCI6MjA5MTE0ODQ4MX0.p0q-93iTM0GkF2z8_q7Vvl1tsX9SFGMM-W7Wdx7WfmM";
  var FIND_COLLEGE = "https://map.rccd.edu/cpllandingpages/";
  var MAP_PAGE = "https://cpldashboardcccco.azurewebsites.net/insights/exhibit-courses";  // map_links.js MAP_PAGE
  // The parts of an outline, in the order a request leads with them: what the course asks for first.
  var PARTS = ["Outcome", "Objective", "Description", "Assignment", "Elsewhere in the outline"];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function flat(s) { return String(s || "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9+#]+/g, ""); }
  function same(a, b) { return flat(a) === flat(b); }
  // A course's code however it is written, as the request form matches it (adopt.js codeText): AJ-162, or MA 10 for MA 010.
  function loose(s) { return flat(s).replace(/([a-z])0+(?=\d)/g, "$1"); }
  function bare(q) { return String(q || "").replace(/^\s*[“"]/, "").replace(/[”"]\s*$/, "").replace(/\s+/g, " ").trim(); }
  function units(u) { return (Math.round(Number(u || 0) * 10) / 10).toString(); }
  function unitWords(u) { return units(u) + (units(u) === "1" ? "\u00a0unit" : "\u00a0units"); }
  // A statewide recommendation's units as MAP gives them: a number, a range ("6–7"), or nothing, and then none are named.
  function asGiven(u) { u = String(u == null ? "" : u).trim(); return !u || Number(u) === 0 ? "" : isNaN(Number(u)) ? u + "\u00a0units" : unitWords(u); }
  function list(xs) { return xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + (xs.length > 2 ? "," : "") + " and " + xs[xs.length - 1]; }

  /* ── The model ──
     x = { cert: { title, issuer, url, areas (null when not read), description, as (CPL-AI's title for it, where it is
           another), related }, course: { college, code, title, units, description }, pair (CPL-AI's, or null),
           outline: { slo, objective, url } or null when it could not be read, ratings (this pair's, or null), scale (its
           three marks), awards, status (the Catalog's: held, inmap), statewide, credit, caveat } */
  function build(x) {
    var o = x.outline || {}, slo = o.slo || [], obj = o.objective || [], asked = slo.concat(obj);
    var rate = (x.ratings && x.ratings.rows) || null, about = bare(x.course.description);
    function holds(t, q) { var a = flat(t), b = flat(q); return a === b || (b.length > 24 && a.indexOf(b) >= 0) || (a.length > 24 && b.indexOf(a) >= 0); }
    // The part a quote comes from, known from the words we hold. With no outcomes read, a quote we cannot place says nothing.
    function part(q) {
      if (slo.some(function (t) { return holds(t, q); })) return 0;
      if (obj.some(function (t) { return holds(t, q); })) return 1;
      if (about.indexOf(bare(q)) >= 0) return 2;  // capitals too: a topic heading with the same words is another part
      if (/^this assignment\b/i.test(q)) return 3;
      return asked.length ? 4 : 5;
    }
    var rows = ((x.pair && x.pair.domains) || []).map(function (d, i) {
      var r = rate && rate[d.name], said = (d.courseEvidence || []).map(bare).filter(Boolean);
      // The outcome or objective that asks for the skill, where CPL-AI quoted another part; only while the outline still says it.
      var adds = !!(r && r.asks && asked.indexOf(r.asks) >= 0);
      if (adds) said.push(bare(r.asks));
      var outline = said.map(function (t) { return { t: t, p: part(t) }; });
      outline.sort(function (a, b) { return a.p - b.p; });
      return { i: i, name: d.name, cert: (d.credentialEvidence || []).map(bare).filter(Boolean), outline: outline, adds: adds, found: !!(d.courseCovered && d.credentialCovered),
        score: r && typeof r.score === "number" ? r.score : null, why: (r && r.why) || "", shade: (r && r.shade) || [] };
    });
    // Best first; among equals, and where no one rated the pair, what the course asks for first: its outcomes, then its objectives.
    rows.sort(function (a, b) {
      return (b.score || 0) - (a.score || 0) || (a.outline.length ? a.outline[0].p : 9) - (b.outline.length ? b.outline[0].p : 9) || b.found - a.found || a.i - b.i;
    });
    var scored = rows.length > 0 && rows.every(function (r) { return r.score != null; }), sum = 0;
    rows.forEach(function (r) { sum += r.score || 0; });
    var used = {};
    rows.forEach(function (r) { r.outline.forEach(function (q) { used[flat(q.t)] = true; }); });
    function left(ts) { return ts.map(bare).filter(function (t) { return !used[flat(t)]; }); }
    var exam = (/\b[A-Z]{2,3}\d?-\d{3}\b/.exec(x.cert.description || "") || [""])[0];
    return {
      cert: x.cert.title, issuer: x.cert.issuer || "", issuerUrl: x.cert.url || "", areas: x.cert.areas || null, as: x.cert.as || "", related: !!x.cert.related,
      college: x.course.college, code: x.course.code, title: x.course.title || "", units: x.course.units || 0, outlineUrl: o.url || "", unread: !x.outline, read: o.read || "", stateOutline: o.stateOutline || "", aiPage: x.aiPage || "",
      compared: !!x.pair, rows: rows, total: rows.length || (x.pair && x.pair.domains_n) || 0,
      matched: rows.length ? rows.filter(function (r) { return r.found; }).length : (x.pair && x.pair.matched_n) || 0,
      overall: scored ? Math.round(sum / rows.length) : null, marks: x.scale || null,
      rest: { slo: left(slo), objective: left(obj) }, slo: slo.map(bare), objective: obj.map(bare),
      named: x.course.description ? ((String(x.course.description).match(/[^.!?]+[.!?]+/g) || []).filter(function (s) { return flat(s).indexOf(flat(x.cert.title)) >= 0; })[0] || "").trim() : "",
      about: bare(x.cert.description), card: x.card || null, exam: exam, moved: !!(x.ratings && x.ratings.issuer_lists_other_areas),
      here: here(x), awards: x.awards || [], status: x.status || "", statewide: x.statewide || [], credit: x.credit || "", caveat: x.caveat || ""
    };
  }

  /* What MAP holds at this college already. asked: true where it is in the course the page is about, or the page names none.
     Otherwise the page names the courses and calls none of them another one: the list may be shortened, and a college can
     write one course two ways (KIN 117 and KIN MAJ 117 at Los Angeles Pierce College, 2026-12-30). */
  function here(x) {
    var own = (x.awards || []).filter(function (a) { return same(a.college, x.course.college); })[0], codes = (own && own.codes) || [], code = x.course.code;
    if (!own) return null;
    var held = ((x.card && x.card.exhibits) || []), mine = held.filter(function (e) { return same(e.college, x.course.college); }), one = mine[0] || (held.length === 1 ? held[0] : null);
    return { course: own.course, units: own.units, exhibit: one ? one.id : "", asOf: (x.card && x.card.asOf) || "",
      asked: !code || codes.some(function (c) { return loose(c) === loose(code); }) };
  }
  function settled(m) { return !!(m.here && m.here.asked); }

  /* ── The words ── */
  function heading(m) { return "CPL for " + m.cert + (m.code ? " in " + m.code + (m.title ? ", " + m.title : "") : ""); }
  function count(m) {
    var none = ", so this page gives no confidence score.";
    if (!m.compared) return "CPL-AI has not compared this certification with " + (m.code ? "the course" : "a course at this college") + none;
    if (!m.total) return "CPL-AI compared the two and listed no skill areas" + none;
    if (m.total === 1) return "CPL-AI " + (m.matched ? "found" : "did not find") + " the course’s one skill area in the certification.";
    return "CPL-AI found " + (m.matched === m.total ? "all " + m.total + " of the course’s" : (m.matched || "none") + " of the course’s " + m.total) + " skill areas in the certification.";
  }
  function bar(n) { return '<span class="ev-bar" aria-hidden="true"><i style="width:' + n + '%"></i></span>'; }
  function out(url, words) { return '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + words + "</a>"; }
  // The words the rating compares, shaded where the quote holds them word for word.
  function shaded(t, words) {
    var html = "", at = 0;
    words.map(function (w) { return [t.indexOf(w), w.length]; }).filter(function (h) { return h[0] >= 0; })
      .sort(function (a, b) { return a[0] - b[0] || b[1] - a[1]; })
      .forEach(function (h) {
        if (h[0] < at) return;
        html += esc(t.slice(at, h[0])) + "<mark>" + esc(t.slice(h[0], h[0] + h[1])) + "</mark>"; at = h[0] + h[1];
      });
    return html + esc(t.slice(at));
  }
  function said(q, r) { return '<span class="ev-q">' + (PARTS[q.p] ? "<b>" + PARTS[q.p] + "</b> " : "") + "“" + shaded(q.t, r.shade) + "”</span>"; }

  /* ── The page a college opens ── */
  function day(ts) { var d = new Date(ts); return isNaN(d) ? "" : d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "America/Los_Angeles" }); }
  function already(m) { var n = m.awards.length; return n === 1 ? "One college awards CPL for it already" : n + " colleges award CPL for it already"; }
  function inMap(m) {
    var h = m.here, on = h && day(h.asOf);
    return !h ? "" : '<section class="ev-in"><h2>' + (h.asked ? "In MAP" : "In MAP at this college") + "</h2><p>" + esc(m.college) + " awards CPL for it in " + esc(h.course) + ", " + esc(unitWords(h.units)) + (on ? ", as of " + esc(on) : "") + "."
      + (h.exhibit ? " " + out(MAP_PAGE + "?Exhibit=" + encodeURIComponent(h.exhibit) + "&View=Non-Military", "View exhibit") : "") + "</p></section>";
  }
  function lead(m) {
    var says = esc(count(m)), about = [m.as ? "The comparison is with " + (m.related ? "a related certification, " : "") + esc(m.as) + "." : "",
      m.named ? "The outline names this certification: “" + esc(m.named) + "”" : "", m.awards.length ? '<a href="#ev-who">' + already(m) + "</a>." : ""].filter(Boolean), src = [m.outlineUrl ? out(m.outlineUrl, "the course outline") : "", m.issuerUrl ? out(m.issuerUrl, "the issuer’s page") : ""].filter(Boolean);
    return '<div class="ev-lead"><div><p class="ev-says">' + (m.aiPage ? says.replace("CPL-AI", out(m.aiPage, "CPL-AI")) : says) + "</p>"
      + (about.length ? '<p class="ev-named">' + about.join(" ") + "</p>" : "")
      + (src.length ? '<p class="ev-src">Read ' + (src.length > 1 ? "both" : "it") + " in full: " + src.join(" and ") + ".</p>" : "") + "</div>"
      + (m.overall == null ? "" : '<div class="ev-meter"><p class="ev-meter-h">Overall confidence <b>' + m.overall + "</b> of 100</p>"
        + '<div class="ev-scale" aria-hidden="true"><i style="width:' + m.overall + '%"></i></div>'
        + (m.marks ? '<ul class="ev-marks">' + ["0", "50", "100"].map(function (k) { return "<li><b>" + k + "</b> " + esc(m.marks[k]) + "</li>"; }).join("") + "</ul>" : "")
        + '<p class="ev-note">The average of the ' + m.total + " rows below. AI rated each row from its quotes. Faculty decide.</p></div>") + "</div>";
  }
  function table(m) {
    var rated = m.overall != null, cols = ["Skill area", "In the certification", "In the course outline"].concat(rated ? ["Confidence, 0 to 100"] : []);
    return '<section class="ev-rows' + (rated ? "" : " plain") + '" aria-labelledby="ev-rows-h"><h2 id="ev-rows-h">Evidence by skill area</h2>'
      + '<div class="ev-tbl-wrap"><table class="ev-tbl" role="table"><thead role="rowgroup"><tr role="row">' + cols.map(function (c) { return '<th scope="col" role="columnheader">' + c + "</th>"; }).join("") + '</tr></thead><tbody role="rowgroup">'
      + m.rows.map(function (r) {
        return '<tr role="row"><th scope="row" role="rowheader">' + esc(r.name) + '</th><td role="cell" data-l="' + cols[1] + '">'
          + (r.found && r.cert.length ? r.cert.map(function (t) { return said({ t: t }, r); }).join("") : '<span class="ev-none">Not found in the certification</span>')
          + '</td><td role="cell" data-l="' + cols[2] + '">' + (r.outline.length ? r.outline.map(function (q) { return said(q, r); }).join("") : '<span class="ev-none">Not found in the outline</span>') + "</td>"
          + (rated ? '<td role="cell" class="ev-c" data-l="Confidence">' + bar(r.score) + "<b>" + r.score + "</b>" + (r.why ? '<span class="ev-why">' + esc(r.why) + "</span>" : "") + "</td>" : "") + "</tr>";
      }).join("") + "</tbody></table></div>"
      + '<p class="ev-note">CPL-AI drew the skill areas from the course outline and chose the quotes.' + (m.rows.some(function (r) { return r.adds; }) ? " This page adds the outcome or objective that asks for the same skill." : "") + (rated && m.rows.some(function (r) { return r.shade.length; }) ? " Shaded words are the ones each rating compares." : "")
      + (m.stateOutline ? " The objectives are from " + out(m.stateOutline, "the statewide course outline") + "." + (m.slo.length ? " The outcomes are the college’s own words, read " + day(m.read) + "." : "")
        : m.read ? " The outcomes and objectives are the college’s own words, read " + day(m.read) + "." : "") + "</p>"
      + (m.moved && (m.areas || []).length ? '<p class="ev-exam"><b>The exam has changed since.</b> CPL-AI read the outline of exam ' + esc(m.exam) + "; the issuer’s page now lists " + esc(list(m.areas.map(function (a) { return a[0].charAt(0).toLowerCase() + a[0].slice(1) + (a[1] ? " (" + a[1] + ")" : ""); }))) + ".</p>" : "")
      + "</section>";
  }
  function items(name, ts) { return ts.length ? "<h3>" + name + "</h3><ul>" + ts.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" : ""; }
  // No comparison to show: what the issuer says the certification covers beside what the course asks for, and no score.
  function beside(m) {
    var asks = m.unread ? "<p>The course’s outcomes did not load.</p>" : items("Outcomes", m.slo) + items("Objectives", m.objective) || "<p>This course’s outcomes are not collected yet.</p>";
    return '<div class="ev-two ev-beside"><section><h2>Skills the issuer publishes</h2>' + (!m.areas ? "<p>The issuer’s skills did not load.</p>" : m.areas.length ? '<ul class="ev-cols">' + m.areas.map(function (a) { return "<li>" + esc(a[0]) + (a[1] ? ' <span class="ev-w">' + esc(a[1]) + "</span>" : "") + "</li>"; }).join("") + "</ul>"
        : "<p>No skills from the issuer have been found for this certification yet.</p>") + "</section>"
      + (m.code ? "<section><h2>The course’s outcomes and objectives</h2>" + asks + "</section>" : "") + colleges(m) + "</div>";
  }
  // No college on the list has three meanings in the Catalog, and each keeps the Catalog's own sentence.
  function colleges(m) {
    var n = m.awards.length, held = m.status === "held";
    var html = '<section class="ev-who" id="ev-who"><h2>' + (n ? already(m) : held ? "A college may award CPL for it already" : "No college awards CPL for it yet") + "</h2>";
    html += n ? "<ul>" + m.awards.map(function (a) { return "<li><b>" + esc(a.college) + "</b>, " + esc(a.course) + ", " + esc(unitWords(a.units)) + "</li>"; }).join("") + "</ul>"
      : "<p>" + (held ? "A college awards CPL for a credential by this name. It may be the same one."
        : m.status === "inmap" ? "A college has it on file, with no CPL for it yet." : esc(m.college) + " would be the first on record in the Mapping Articulated Pathways (MAP) platform.") + "</p>";
    if (m.statewide.length) html += "<p>MAP also holds a statewide recommendation for it: " + m.statewide.map(function (s) {
      var u = asGiven(s.u), t = esc(s.t) + (u ? ", " + esc(u) : ""); return s.id ? out(MAP_PAGE + "?Exhibit=" + encodeURIComponent(s.id) + "&View=Non-Military", t) : t; }).join("; ") + ".</p>";
    return html + "</section>";
  }
  function after(m) {
    var rest = items("Outcomes", m.rest.slo) + items("Objectives", m.rest.objective);
    return '<div class="ev-two">' + (rest ? '<section class="ev-rest"><h2>Other outcomes and objectives</h2><p>No row above quotes them.</p>' + rest + "</section>" : "") + colleges(m) + "</div>";
  }
  function decide(m) {
    return '<section class="ev-decide"><h2>Faculty decide</h2><p>' + esc(m.college) + "’s faculty decide whether to award CPL in " + (m.code ? esc(m.code) : "one of its courses") + ", through the college’s own review. To start one, take this page to the college’s credit for prior learning contact, listed at "
      + out(FIND_COLLEGE, "Find your college") + ".</p>" + (m.compared ? '<p class="ev-credit">' + esc([m.credit, m.caveat].filter(Boolean).join(" ")) + "</p>" : "") + "</section>";
  }
  // The exhibit it leads to in MAP: one to adopt, or MAP's own form answered (exhibit_draft.js).
  function exhibit(m) { var X = window.CPL_EXHIBIT_DRAFT; return X && m.card ? X.html(X.draft(m)) : ""; }
  // Once MAP holds the CPL in this course, nothing is left to draft or to decide.
  function page(m) { return inMap(m) + lead(m) + (m.rows.length ? table(m) + after(m) : beside(m)) + (settled(m) ? "" : exhibit(m) + decide(m)); }

  /* ── The same page, small, in the request form ── */
  var FEW = 3;
  function preview(m) {
    var more = m.rows.length - FEW;
    return '<div class="ev-mini"><p class="ev-mini-t">' + esc(heading(m)) + '</p><p>' + esc(count(m)) + "</p>"
      + (m.overall == null ? "" : '<p class="ev-mini-c">Overall confidence <span class="ev-n">' + bar(m.overall) + "<b>" + m.overall + "</b> of 100</span></p>")
      + (m.rows.length ? '<table role="table"><thead role="rowgroup"><tr role="row">' + ["Skill area", "The course asks for"].concat(m.overall == null ? [] : "Confidence").map(function (c) { return '<th scope="col" role="columnheader">' + c + "</th>"; }).join("") + '</tr></thead><tbody role="rowgroup">'
        + m.rows.slice(0, FEW).map(function (r) {
          return '<tr role="row"><th scope="row" role="rowheader">' + esc(r.name) + '</th><td role="cell">' + (r.outline.length ? said(r.outline[0], r) : "") + "</td>" + (m.overall == null ? "" : '<td role="cell" class="ev-c">' + bar(r.score) + "<b>" + r.score + "</b></td>") + "</tr>";
        }).join("") + "</tbody></table>" + (more > 0 ? '<p class="ev-note">And ' + more + " more " + (more === 1 ? "row" : "rows") + ", each with the certification’s own words beside the outline’s.</p>" : "") : "")
      + "</div>";
  }

  /* ── The look: the Catalog's own tokens, for the page and for the small copy in the request form ── */
  var CSS = [
    ".ev { display: grid; grid-template-columns: minmax(0, 1fr); gap: 30px; font-size: 1rem; }",
    ".ev :is(p, ul) { margin: 0; } .ev h2 { font-size: 1.3rem; line-height: 1.2; } .ev h3 { font-family: var(--sans); font-size: .95rem; margin-top: 12px; }",
    ".ev ul { padding-left: 1.15em; } .ev li { margin-top: 3px; } .ev a { font-weight: 600; }",
    ".ev-two, .ev-lead { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 56px; align-items: start; } .ev-two > :only-child { grid-column: 1 / -1; }",
    // Side by side with no table: the colleges stand under the issuer's skills, beside the longer list; on a phone they come last.
    ".ev-beside { grid-template-rows: auto 1fr; } .ev-beside > :nth-child(2) { grid-area: 1 / 2 / 3 / 3; } .ev-beside > :nth-child(3) { grid-area: 2 / 1; }",
    ".ev-says { font-family: var(--serif); font-weight: 700; font-size: clamp(1.3rem, 1.1rem + .75vw, 1.7rem); line-height: 1.22; color: var(--heading); text-wrap: balance; } .ev-says a { font-weight: 700; }",
    ".ev-named, .ev-src, .ev-in h2 + p, .ev-two h2 + *, .ev-who > * + p { padding-top: 8px; } .ev-two h2 + ul { padding-top: 4px; }",
    ".ev-meter-h { font-weight: 700; color: var(--heading); } .ev-meter-h b { font-family: var(--serif); font-size: 1.9rem; line-height: 1; padding-left: 4px; }",
    ".ev-scale { height: 12px; margin: 8px 0 6px; border-radius: 6px; background: var(--line); overflow: hidden; } .ev-scale i { display: block; height: 100%; background: var(--accent); }",
    ".ev .ev-marks { display: grid; grid-template-columns: minmax(0, 1fr) fit-content(46%) minmax(0, 1fr); gap: 8px; padding: 0; list-style: none; font-size: .84rem; line-height: 1.35; color: var(--muted); } .ev-marks li { margin: 0; } .ev-marks li:nth-child(2) { text-align: center; } .ev-marks li:nth-child(3) { text-align: right; } .ev-marks b { color: var(--heading); }",
    ".ev-note { font-size: .88rem; color: var(--muted); padding-top: 10px; } .ev .ev-exam { padding-top: 10px; }",
    ".ev-tbl-wrap { margin-top: 12px; border: 1px solid var(--line); border-radius: 11px; background: var(--surface); overflow: hidden; }",
    ".ev-tbl { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: .95rem; } .ev-tbl :is(th, td) { text-align: left; vertical-align: top; padding: 13px 16px; border-bottom: 1px solid var(--line); overflow-wrap: break-word; } .ev-tbl tbody tr:last-child > * { border-bottom: 0; }",
    ".ev-tbl thead th { padding-block: 9px; font-size: .86rem; color: var(--heading); background: var(--grp-bg); } .ev-tbl tbody th { font-weight: 700; color: var(--heading); }",
    ".ev-tbl tbody th { hyphens: auto; } .ev-tbl thead th:nth-child(1) { width: 18%; } .ev-tbl thead th:nth-child(2) { width: 26%; } .ev-tbl thead th:nth-child(3) { width: 33%; } .plain .ev-tbl thead th:nth-child(1) { width: 20%; } .plain .ev-tbl thead th:nth-child(2) { width: 36%; } .plain .ev-tbl thead th:nth-child(3) { width: 44%; }",
    ".ev-q { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 5; overflow: hidden; } .ev-q.open { display: block; } .ev-q + .ev-q, .ev-more + .ev-q { margin-top: 8px; } .ev-q b { font-size: .86em; color: var(--muted); padding-right: 2px; } .ev-none, .ev-w { color: var(--muted); }",
    ".ev-bar { display: inline-block; width: 96px; height: 8px; margin-right: 8px; border-radius: 4px; background: var(--line); overflow: hidden; vertical-align: middle; } .ev-bar i { display: block; height: 100%; background: var(--accent); }",
    ".ev-c b { font-variant-numeric: tabular-nums; color: var(--heading); } .ev-why { display: block; margin-top: 5px; font-size: .92rem; }",
    ".ev-q mark { padding: 1px; border-radius: 3px; color: inherit; background: var(--b-sw-bg); -webkit-box-decoration-break: clone; box-decoration-break: clone; }",
    ".ev-cols { columns: 2; column-gap: 32px; } .ev .ev-cols li { margin: 0 0 3px; break-inside: avoid; } .ev-two h2 + h3 { margin-top: 0; }",
    ".ev-decide { border-top: 1px solid var(--line-strong); padding-top: 20px; } .ev-decide p { padding-top: 8px; } .ev-decide .ev-credit { font-size: .88rem; color: var(--muted); }",
    // The small copy, and the words around it in the Catalog's request.
    ".see { margin-top: 10px; container-type: inline-size; } .see > p:first-child b { color: var(--heading); } .see .see-pick { display: flex; align-items: center; gap: 10px; margin-top: 8px; } .see .see-pick select { flex: 1 1 0; width: auto; min-width: 0; margin: 0; min-height: 32px; padding: 3px 6px; font: inherit; color: var(--ink); background: var(--surface); border: 1px solid var(--field); border-radius: 6px; } .see-pick label { font-weight: 700; color: var(--heading); } .see-acts { display: flex; flex-wrap: wrap; gap: 4px 20px; margin-top: 8px; }",
    ".ev-url { overflow-wrap: anywhere; } .sk-bar.ours .sk-bar-url { flex-basis: 0; } .in-frame .sk-bar.ours { height: 100%; }",  // inside another page's bar the page fills the frame
    ".ev-mini { margin-top: 8px; padding: 12px 14px; border: 1px solid var(--line-strong); border-radius: 8px; background: var(--surface); } .ev-mini p { margin: 4px 0 0; } .ev-mini .ev-mini-t { margin: 0; font-family: var(--serif); font-weight: 700; font-size: 1.08rem; line-height: 1.25; color: var(--heading); } .ev-mini :is(.ev-c, .ev-n) { white-space: nowrap; } .ev-mini .ev-mini-c { display: flex; flex-wrap: wrap; column-gap: 8px; } .ev-mini .ev-n .ev-bar { margin-right: 6px; }",
    ".ev-mini td .ev-bar { width: 48px; margin-right: 6px; } .ev-mini tbody th { font-weight: 600; } .ev-mini thead th:nth-child(1) { width: 25%; } .ev-mini thead th:nth-child(3) { width: 20%; } .ev-mini .ev-q { -webkit-line-clamp: 4; } .ev-mini tbody tr:last-child > * { border-bottom: 0; }",
    // Where the form is narrow, a phone or a slim panel, a skill area and its confidence share a line and the quote has the next.
    "@container (max-width: 430px) { .ev-mini :is(table, tbody) { display: block; } .ev-mini thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0); } .ev-mini tbody tr { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 3px 12px; padding: 9px 0; border-bottom: 1px solid var(--line); } .ev-mini tbody tr:last-child { border-bottom: 0; }",
    "  .ev-mini tbody :is(th, td) { display: block; width: auto; padding: 0; border: 0; } .ev-mini tbody td { grid-column: 1 / -1; } .ev-mini tbody td.ev-c { grid-area: 1 / 2; } }",
    // One column on a phone: each skill area is its own block, its confidence under its name, then the quotes under their columns' names.
    "@media screen and (max-width: 760px) { .ev-two, .ev-lead { grid-template-columns: minmax(0, 1fr); } .ev .ev-beside > * { grid-area: auto; } .ev-cols { columns: 1; } .ev .ev-marks { grid-template-columns: minmax(0, 1fr) fit-content(40%) minmax(0, 1fr); font-size: .8rem; }",
    "  .ev-tbl, .ev-tbl :is(tbody, tr, th, td) { display: block; width: auto; } .ev-tbl thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0); }",
    "  .ev-tbl tbody tr { display: flex; flex-direction: column; padding: 14px 16px 16px; border-bottom: 1px solid var(--line); } .ev-tbl tbody tr:last-child { border-bottom: 0; } .ev-tbl tbody :is(th, td) { padding: 0; border: 0; } .ev-tbl tbody th { font-family: var(--serif); font-size: 1.12rem; }",
    "  .ev-tbl tbody td { order: 2; } .ev-tbl tbody .ev-c { order: 1; padding-top: 4px; } .ev-tbl tbody td:not(.ev-c)::before { content: attr(data-l); display: block; padding-top: 10px; font-size: .86rem; font-weight: 700; color: var(--heading); } .ev-tbl .ev-q { -webkit-line-clamp: 4; } .ev-tbl .ev-q.open { display: block; } }",
    "@media print { .ev { gap: 12px; font-size: 8.4pt; line-height: 1.32; } .ev h2 { font-size: 11pt; } .ev h3 { margin-top: 5px; font-size: 8.4pt; } .ev li { margin-top: 0; } .ev-says { font-size: 13pt; } .ev-two, .ev-lead { gap: 10px 28px; } .ev-meter-h b { font-size: 15pt; }",
    "  .ev-tbl { font-size: 7.9pt; } .ev-tbl :is(th, td) { padding: 4px 7px; } .ev-tbl thead th { padding-block: 3px; font-size: 7.9pt; } .ev-tbl tr { break-inside: avoid; } .ev-q { display: block; } .ev-more { display: none; } .ev-tbl-wrap { margin-top: 5px; } .ev-bar { width: 60px; height: 6px; } .ev-why { margin-top: 1px; font-size: 7.4pt; } .ev-scale { height: 8px; margin: 4px 0 3px; }",
    "  .ev-note, .ev .ev-marks, .ev-decide .ev-credit { font-size: 7.4pt; padding-top: 4px; } .ev-named, .ev-src, .ev .ev-exam, .ev-decide p { padding-top: 4px; } .ev-decide { padding-top: 8px; break-inside: avoid; } .ev-two > * { break-inside: avoid; } .ev-bar, .ev-bar i, .ev-scale, .ev-scale i, .ev-tbl thead th, .ev-q mark { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }"
  ].join("\n");
  function ensureCss() {
    if (document.getElementById("ev-css")) return;
    var s = document.createElement("style");
    s.id = "ev-css"; s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ── Reading ── */
  var ONCE = {};
  function json(url, init) {
    if (!ONCE[url]) {
      ONCE[url] = fetch(url, init).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
      ONCE[url].catch(function () { delete ONCE[url]; });
    }
    return ONCE[url];
  }
  function shard(code) {
    var url = SHARDS + encodeURIComponent(code) + ".json.gz";
    if (!ONCE[url]) {
      ONCE[url] = fetch(url).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); }).then(function (buf) {
        var b = new Uint8Array(buf);  // a server may unpack the file on the way
        if (b[0] !== 0x1f || b[1] !== 0x8b) return JSON.parse(new TextDecoder("utf-8").decode(b));
        return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).text().then(JSON.parse);
      });
      ONCE[url].catch(function () { delete ONCE[url]; });
    }
    return ONCE[url];
  }
  /* The address of an outcome's source where any reader may open it, else "" and the source is named without a link
     (outline_links.js). A page that has not read that list links no report. */
  function sourcePage(url) { var L = window.CPL_OUTLINE_LINKS; return L ? L.page(url) : /[?&]reportId=/i.test(url || "") ? "" : url || ""; }
  // The course's outcomes and objectives as the college prints them: the newest read of each kind, as CPL Pathways shows them.
  function outline(college, code) {
    var codes = [code, code.replace(/\s+/g, ""), code.replace(/\s+/g, "-")].filter(function (c, i, a) { return a.indexOf(c) === i; });
    return json(REST + "/course_outcomes?select=course_code,course_title,kind,outcomes,source_url,source_kind,source_system,read_run,loaded_at&kind=in.(slo,objective)&college=eq." + encodeURIComponent(college)
      + "&course_code=in.(" + codes.map(function (c) { return encodeURIComponent('"' + c.replace(/"/g, "") + '"'); }).join(",") + ")&order=loaded_at.desc,id.desc", { headers: { apikey: ANON, Authorization: "Bearer " + ANON } })
      .then(function (rows) {
        function newest(kind) { var k = rows.filter(function (r) { return (r.kind || "slo") === kind && (r.outcomes || []).length; }); return k.filter(function (r) { return r.read_run === k[0].read_run; }); }
        function texts(k) { return k.reduce(function (a, r) { return a.concat(r.outcomes); }, []); }
        var s = newest("slo"), o = newest("objective"), first = s[0] || o[0] || {};
        return { slo: texts(s), objective: texts(o), url: first.source_kind === "course_outline" ? sourcePage(first.source_url) : "", title: first.course_title || "", read: first.loaded_at || "",
          // A common course with no objectives of the college's own shows the statewide outline's (kb/_statewide_objectives.py).
          stateOutline: o[0] && o[0].source_system === "ccn_template" ? o[0].source_url : "" };
      });
  }
  // The Catalog's card for it, with the college's place in the Catalog's list. Null where the Catalog holds neither.
  function card(q) {
    // The same title from the same issuer; else the one card of that title, as the Catalog's own address reads it.
    function pick(cs) { var t = (cs || []).filter(function (c) { return same(c.t, q.credential); }); return t.filter(function (c) { return same(c.i, q.issuer); })[0] || (t.length === 1 ? t[0] : null); }
    return json(BASE + "adopt_data.json").then(function (d) {
      var at = d.colleges.map(function (c) { return same(c[0], q.college); }).indexOf(true), c = pick(d.credentials);
      if (at < 0) return null;
      return (c ? Promise.resolve([c, ""]) : json(BASE + "adopt_more.json").then(function (m) { var h = pick(m.held), n = h ? null : pick(m.harvested); return [h || n, h ? "held" : (n && n.ms) || ""]; })).then(function (got) {
        c = got[0];
        return c && { exhibits: (c.m || []).map(function (e) { return { id: e[0], college: e[1] >= 0 ? d.colleges[e[1]][0] : e[2] || "" }; }), types: (c.y || []).map(function (i) { return d.types[i]; }), sector: (d.sectors || {})[c.s] || "", kind: c.k || "",
          title: c.t, issuer: c.i || "", url: c.u && c.lk !== "broken" ? c.u : "", at: at, college: d.colleges[at][0], asOf: d.written_at || "", status: got[1], statewide: c.sw || [], awards: (c.a || []).map(function (a) {
          // The Catalog names a college's first courses and ends "; and 3 more", which list() joins with its own "and".
          var codes = String(a[2] || "").replace(/; and (\d+ more)$/, "; $1").split(";").map(function (s) { return s.split(":")[0].replace(/[\s.]+$/, "").trim(); }).filter(function (s, i, all) { return s && all.indexOf(s) === i; });
          return { college: d.colleges[a[0]][0], course: list(codes), units: a[1], codes: codes };
        }).sort(function (x, y) { return x.college.localeCompare(y.college); }) };
      });
    });
  }
  // The comparison a request names, among the card's (one card can hold several): the course's, else the college's strongest,
  // in the order the request form lists them.
  function strongest(certs, at, code) {
    var best = null, all = (certs || []).reduce(function (a, cert) { return a.concat((cert.by_college || {})[String(at)] || []); }, []);
    // Its own code first, then the same code written another way: MA 10 for MA 010 when no course is MA 10.
    var fits = !code ? function () { return true; } : all.some(function (r) { return same(r[0], code); }) ? function (r) { return same(r[0], code); } : function (r) { return loose(r[0]) === loose(code); };
    (certs || []).forEach(function (cert) {
      ((cert.by_college || {})[String(at)] || []).forEach(function (r) {
        var share = r[3] / (r[4] || 1);
        if (fits(r) && (!best || r[2] < best.tier || (r[2] === best.tier && share > best.share))) best = { cert: cert, id: cert.code + "_" + r[5], tier: r[2], share: share };
      });
    });
    return best;
  }
  // The scores of a certification's strong pairs (kb/_request_evidence_scores.py). One written by hand in ratings.json wins.
  function scores(code) { return json(BASE + "evidence/ratings/" + encodeURIComponent(code) + ".json").then(function (j) { return j.pairs || {}; }).catch(function () { return {}; }); }
  // A course no file confirms still has to look like a course's code before the page prints it.
  function codeLike(s) { return /^[a-z][a-z0-9&.\/ -]{1,15}$/i.test(s) && /\d/.test(s) ? s : ""; }
  function load(q) {
    function none() { return null; }
    return Promise.all([card(q), json(BASE + "adopt_ai.json"), json(BASE + "evidence/ratings.json").catch(none), json(BASE + "credential_skills.json").catch(none)]).then(function (got) {
      var c = got[0], ai = got[1], by = ai.by_exhibit || {}, rt = got[2] || { pairs: {} }, sk = got[3] && got[3].skills;
      if (!c) { var no = new Error("not in the Catalog"); no.unknown = true; throw no; }
      var best = strongest(by[c.title], c.at, q.course);
      return Promise.all(best ? [shard(best.cert.code), scores(best.cert.code)] : [null, {}]).then(function (two) {
        var sh = two[0], jev = two[1], pair = best ? sh.pairs.filter(function (p) { return p.id === best.id; })[0] : null;
        if (best && !pair) throw new Error("the comparison is not in its file");
        var course = pair ? sh.courses[pair.course] : { code: codeLike(q.course || "") };
        // Its issuer's own, else the one list under its name: the NREMT's skills for EMT are filed under an adult school's course, and
        // CPL Pathways reads them the same way (issuerSkills in cpl_pathways.js).
        var named = Object.keys(sk || {}).filter(function (k) { return same(k.split("|")[1], c.title); });
        var key = named.filter(function (k) { return same(k.split("|")[0], c.issuer); })[0] || (named.length === 1 ? named[0] : ""), pub = (sk && sk[key]) || {};
        return (course.code ? outline(c.college, course.code) : Promise.resolve({})).catch(none).then(function (o) {
          return build({ cert: { title: c.title, issuer: c.issuer, url: c.url || pub.u || "", description: sh ? sh.credential.description : "",
              areas: sk ? (pub.s || []).map(function (s) { return [s[0], s[2]]; }) : null,
              as: best && !same(best.cert.title, c.title) ? best.cert.title.replace(/_/g, "/") : "", related: best && best.cert.kind === "related" },
            course: { college: c.college, code: course.code, title: course.title || (o && o.title) || "", units: course.units && course.units.value, description: course.description || "" },
            card: c, pair: pair, outline: o, ratings: pair ? rt.pairs[pair.id] || jev[pair.id] || null : null, scale: rt.scale, awards: c.awards, status: c.status, statewide: c.statewide, credit: ai.credit, caveat: ai.caveat, aiPage: ai.page });
        });
      });
    });
  }
  function address(q) {
    return BASE + "evidence/?" + ["credential", "issuer", "college", "course"].filter(function (k) { return q[k]; }).map(function (k) { return k + "=" + encodeURIComponent(q[k]); }).join("&");
  }
  // Where the browser refuses to copy, the link itself: the page, the form and the bar have no one place that shows it.
  function copy(url, note) {
    var no = function () { note.innerHTML = 'Copy did not work. The link is <span class="ev-url">' + out(url, esc(url)) + "</span>."; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { note.textContent = "Link copied"; }, no); else no();
  }

  /* The letter that hands this page to the college (cpl_letter.js): a person copies it or opens it in their own email.
     The CPL coordinator's address comes from the college contacts, read the first time the letter opens. */
  function coordinator(college) {
    return json(REST + "/map_college_contacts_pub?select=college,cpl_coordinator_email", { headers: { apikey: ANON, Authorization: "Bearer " + ANON } }).then(function (rows) {
      var hit = rows.filter(function (r) { return same(r.college, college); })[0];
      return { email: (hit && hit.cpl_coordinator_email) || "" };   // the cell as it stands: the letter reads every address in it
    }, function () { return null; });
  }
  function letter(m, url, go, room) {
    if (!go || !room || !window.CPL_LETTER || settled(m)) return;
    go.hidden = false;
    go.onclick = function () {
      room.hidden = !room.hidden; go.setAttribute("aria-expanded", String(!room.hidden));
      if (room.hidden || room.querySelector("textarea")) return;
      room.innerHTML = '<p role="status">Reading the contacts…</p>';
      coordinator(m.college).then(function (contact) {
        room.innerHTML = "";
        room.appendChild(window.CPL_LETTER.node({ college: m.college, code: m.code, title: m.title, credentials: [{ name: m.cert, at: m.awards.map(function (a) { return a.college; }), here: m.here ? m.here.course : "" }],
          evidence: { url: new URL(url, location.href).href, compared: m.compared && m.total > 0, confidence: m.overall, draft: !!(window.CPL_EXHIBIT_DRAFT && m.card), adopt: !!(window.CPL_EXHIBIT_DRAFT && m.card && m.card.exhibits.length) } }, contact));
      });
    };
  }

  /* A long quote folds at five lines, four on a phone; its word opens the rest. A quote that fits never shows the word. */
  function fold(root) {
    Array.prototype.forEach.call(root.querySelectorAll(".ev-tbl .ev-q"), function (q) {
      var word = q.nextElementSibling && q.nextElementSibling.classList.contains("ev-more") ? q.nextElementSibling : null;
      if (word && word.getAttribute("aria-expanded") === "true") return;
      var over = q.scrollHeight > q.clientHeight + 2;
      if (over && !word) {
        word = document.createElement("button"); word.type = "button"; word.className = "word ev-more"; word.setAttribute("aria-expanded", "false"); word.textContent = "Show the whole quote";
        word.onclick = function () { var open = q.classList.toggle("open"); word.setAttribute("aria-expanded", String(open)); word.textContent = open ? "Show less" : "Show the whole quote"; };
        q.parentNode.insertBefore(word, q.nextSibling);
      } else if (!over && word) word.parentNode.removeChild(word);
    });
  }
  function start() {
    var p = new URLSearchParams(location.search), q = {}, $ = function (id) { return document.getElementById(id); };
    ["credential", "issuer", "college", "course"].forEach(function (k) { q[k] = (p.get(k) || "").trim(); });
    ensureCss();
    document.documentElement.classList.toggle("in-frame", window.top !== window.self);
    $("ev-print").onclick = function () { window.print(); };
    $("ev-copy").onclick = function () { copy(location.href, $("ev-copied")); };
    function say(h, p) { $("ev-body").innerHTML = '<div><p class="ev-says">' + h + '</p><p class="ev-src">' + p + "</p></div>"; return null; }
    var open = '<a href="' + BASE + '">Open the Credential Catalog</a> to pick a certification and a college.';
    if (!q.credential || !q.college) return Promise.resolve(say("This page opens from a request.", open));
    return load(q).then(function (m) {
      document.title = heading(m) + ", " + m.college;
      $("ev-title").textContent = heading(m);
      $("ev-where").textContent = m.college + (m.units ? ", " + unitWords(m.units) : "");
      // The address of what the page shows: a link that named no course is passed on with the one the reader saw.
      var it = address({ credential: m.cert, issuer: m.issuer, college: m.college, course: m.code });
      $("ev-copy").onclick = function () { copy(it, $("ev-copied")); };
      $("ev-catalog").href = it.replace("/evidence/?", "/?");
      letter(m, it, $("ev-letter"), $("ev-letter-box"));
      $("ev-body").innerHTML = page(m);
      if (window.CPL_EXHIBIT_DRAFT && m.card) window.CPL_EXHIBIT_DRAFT.wire($("ev-body"), window.CPL_EXHIBIT_DRAFT.draft(m));
      fold($("ev-body"));
      window.addEventListener("resize", function () { fold($("ev-body")); });
      return m;
    }, function (e) {
      return e.unknown ? say("The Credential Catalog does not hold the certification or the college this link names.", open) : say("The comparison did not load.", "Try again in a moment.");
    });
  }

  window.CPL_EVIDENCE = { build: build, load: load, page: page, preview: preview, heading: heading, address: address, copy: copy, ensureCss: ensureCss, start: start };
})();
