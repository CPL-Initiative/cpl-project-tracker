// cpl_pathways_way.js: a pathway, and any other program, on one page (Sam, 2026-12-27, on the mock of the nine views:
// "looks beautiful! yes, matching the mock is good").
//
// #cpl-pathways/college/<name>/record/<control number>[/before | /apprenticeship | /bachelor | /career]
//    [/course/<code>][/credit | /list | /adopt | /sent][/public]
// Every program read from a college's catalog opens here. The stops across the top are the college's own programs that
// lead one into the next (kb/status/program_ladders/<slug>.json), with what comes before and after them; a program that
// stands alone shows its one stop. Below, the stop's courses, and beside them what a student or the college does next.
//
// cpl_pathways.js reads the record and keeps the addresses; the header and the shared parts are cpl_pathways_frame.js's.
//   draw(host, k)    the page, in host; refresh(k) takes in what landed after it. k is what the tab hands over: k.rec, the
//                    program's record, or null while it is read (then k.title, k.award, k.college and k.control name it);
//                    k.way, its pathway, or null; k.hand, what is written by hand for the pathway (cpl_pathways_data.js,
//                    `way`), or null; k.at, a stop that has no record of its own; k.facts(control), what the lists say of
//                    a program of the college, null where they hold no record of it; k.field(control), the page that
//                    follows the credit into a bachelor's degree, or null; k.trained, the training committees;
//                    k.classes(credential), the classes of the college's region that lead to a credential
//                    (cpl_pathways_school.js, near), and k.toClass(credential, school), its page and the route from there;
//                    k.student; k.staff, a college's own reader (never a partner); k.reviewer; k.open(to), another stop; k.said(), what a student has changed; k.P, the
//                    tab's own course parts (PARTS in cpl_pathways.js).
//   show(k, opener)  the part of the page that is open besides, k.part: a course beside it or Get credit below it
//                    (cpl_pathways_course.js), the list to take along in its place (cpl_pathways_list.js), or, as a
//                    college reads it, Request Adopt beside it and what follows a request in its place
//                    (cpl_pathways_sent.js). opener, the word pressed; with none, an address or the browser's Back
//                    asked, and nobody's place is taken.
//                    k.openPart(to, opener) and k.closePart(to) are the tab's: they keep the part's address.
//   head(k)          the header's title and its line, the program's name on the trail, and the parts open after it.
//   line(k)          Sierra's line beside the page.
//
// The certifications under a program's title, on its courses' cards and in the list below them are cpl_pathways_certs.js's.
//
// WHAT IT SAYS. Every figure is the record's or is counted from it, never typed. A stop without a source is absent. A
// program nobody has counted says so and never reads zero. The catalog's own words head each group of courses.
// WHAT IT KEEPS: the courses and training a student ticks, in this page's memory alone. Nothing is stored or sent.
// Test: tests/cpl_pathways_way.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_WAY) return;

  /* ── Words ── */
  function has(v) { return v != null && v !== "" && !isNaN(v); }
  function num(n) { return (Math.round(Number(n) * 100) / 100).toLocaleString("en-US"); }
  function amount(a, b, unit) {
    if (!has(a)) return "";
    var two = has(b) && Number(b) !== Number(a);
    return num(a) + (two ? " to " + num(b) : "") + " " + (!two && Number(a) === 1 ? unit.replace(/s$/, "") : unit);
  }
  function many(n, one, more) { return num(n) + " " + (Number(n) === 1 ? one : more || one + "s"); }
  function spell(n) { return ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"][n] || num(n); }
  function lower(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function upper(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function said(list) { return list.length < 3 ? list.join(" and ") : list.slice(0, -1).join(", ") + " and " + list[list.length - 1]; }
  function key(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, ""); }
  // Norco for Norco College; College of the Canyons keeps its name.
  function short(college) { return /^(college|city college) of /i.test(college) ? college : String(college || "").replace(/\s+(community\s+)?college(\s+district)?$/i, ""); }
  function of(name) { return name + (/^college of .*s$/i.test(name) ? "’" : "’s"); }

  /* The award's level, its name in full and in short. */
  function levelOf(award) {
    var a = String(award || "");
    return /^\s*bacc|^\s*B\.\s*[AS]/i.test(a) ? "bachelor" : /^\s*A\.\s*[AS]|associate/i.test(a) ? "associate" : /certificate/i.test(a) ? "certificate" : /noncredit/i.test(a) ? "before" : "other";
  }
  function transfers(award) { return /^\s*A\.\s*[AS]\s*[.-]*\s*T\b/i.test(award || ""); }
  function awardShort(award) {
    var a = String(award || ""), m = /^\s*A\.\s*([AS])/i.exec(a);
    if (m) return "A." + m[1].toUpperCase() + "." + (transfers(a) ? "-T" : "");
    return /arts/i.test(a) && levelOf(a) === "bachelor" ? "B.A." : levelOf(a) === "bachelor" ? "B.S." : "";
  }
  var LEVELS = ["before", "apprenticeship", "certificate", "other", "associate", "bachelor", "career"];
  var NAME = { before: "Before college", apprenticeship: "Apprenticeship", certificate: "Certificate of achievement", other: "Program",
    associate: "Associate degree", bachelor: "Bachelor’s degree", career: "Career" };
  var AWARD = { before: "noncredit program", certificate: "certificate of achievement", other: "program", associate: "associate degree", bachelor: "bachelor’s degree" };
  function awardWords(p) { return AWARD[p.level] + (transfers(p.award) ? " for transfer" : ""); }
  function an(words) { return (/^[aeiou]/i.test(words) ? "an " : "a ") + words; }

  /* ── The catalog's heading over a group of courses, with its rule and its units ──
     "Required Courses", all of them, 18 units: "Required courses, 18 units". "Electives (6-7 units)", 6 of them:
     "Electives, choose 6 to 7 units". A heading that already says to choose is left to say it. */
  var KEEP = /^(AA|AC|ACE|ADT|AP|ASL|ASE|CAD|CNA|CNC|CPL|CSU|CTE|DC|ECE|EMT|ESL|GE|GPA|HVAC|IGETC|IT|LVN|MLT|RN|TV|UC|VN|II|III|IV|VI|VII|VIII|IX|[A-Z])$/;
  var PLAIN = /^((all|required|core|elective|major|program|additional|recommended|restricted|certificate|degree|general|field|specialty|complete|course|and|for|the|in|of) ?)*(courses?|requirements?|electives?|core|list)$/i;
  var DAILY = /^(addition|additional|all|and|any|area|areas|choose|complete|core|course|courses|each|eight|either|elective|electives|five|following|for|four|from|group|groups|hours|in|level|list|lists|major|minimum|nine|not|of|one|option|optional|options|or|other|part|phase|plus|program|required|select|semester|semesters|seven|six|step|ten|the|three|to|track|twelve|twenty|two|unit|units|with|year)$/i;
  /* Words shouted inside a heading that is otherwise a sentence ("IN ADDITION, complete SIX (6) units") are said plainly:
     an everyday word alone, a long one, and a run of words. A subject before its number (MATH 7) and an agency's letters
     stay, and so does the letter of a list. */
  function kept(w) { return w.split("-").every(function (x) { return KEEP.test(x); }); }
  function hush(s) {
    return s.replace(/\b[A-Z][A-Z'’-]*(?:[ ,\/&]+[A-Z][A-Z'’-]*)*\b/g, function (run, i) {
      var parts = run.split(/([ ,\/&]+)/), last = parts.length - 1, words = [], after = s.slice(i + run.length);
      if (/^[a-z'’]/.test(after)) last -= 2;                                            // the first letter of the next word
      else if (/^[ -]?\d/.test(after) && !DAILY.test(parts[last])) last -= 2;           // a subject before its number
      for (var j = 0; j <= last; j += 2) if (parts[j].length > 1 && !kept(parts[j])) words.push(parts[j]);
      var plain = words.filter(function (w) { return DAILY.test(w); }).length;
      var whole = words.length > 1 && (plain > 1 || words.some(function (w) { return w.length > 6; }) || (words.every(function (w) { return w.length > 3; }) && words.some(function (w) { return w.length > 4; })));
      return parts.map(function (w, j) {
        if (j > last || j % 2 || kept(w) && !(whole && w === "A" && j < last && !/^(list|group|area|category|option|section|part|track)$/i.test(parts[j - 2] || ""))) return w;
        return whole || DAILY.test(w) || w.length > 6 ? w.toLowerCase() : w;
      }).join("");
    });
  }
  var PROPER = /\b(adobe|african|american|asian|autocad|california|chinese|cisco|english|ethernet|french|german|italian|japanese|java|korean|latin|linux|microsoft|python|spanish|vietnamese|windows)\b/g;
  function sentenceCase(s) {
    if (!/[a-z]/.test(s) && s.length > 2) s = s.replace(/[A-Z][A-Z'’]*/g, function (w) { return KEEP.test(w) ? w : w.toLowerCase(); });
    else s = PLAIN.test(s) ? s.toLowerCase() : hush(s);
    return upper(s.replace(PROPER, upper));
  }
  function tidy(name) { return String(name || "").replace(/\s+/g, " ").replace(/[\s:;,*.–—-]+$/, "").trim(); }
  var COUNTED = /[\s,:;(–—-]*\(?\s*(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(\d+(?:\.\d+)?))?\s*(?:semester |quarter )?(?:units?|credits?)\s*\)?$/i;
  // The rest of a heading, set aside: "List A: (Select one course)" is "List A, select one course".
  var ASIDE = /\s*[:–—-]\s*\(((?:select|choose|complete|take|pick|both|one|two|three|\d)\b[^()]*)\)/gi;
  var LISTED = /\b(list|group|area|category|option|section|part|track)\s+[A-Z]$/i;
  var DANGLES = /\b(complete|choose|select|take|pick|least|most|minimum|maximum|total|of|from|for|plus|and|or|a|an|the|with|additional)$/i;
  var N = "(\\d+(\\.\\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|any|either)";
  var CHOOSES = new RegExp("^(select|choose|complete|take|pick|any|one|two|three|a minimum|minimum|at least)\\b|\\b(select|choose|complete|take|pick)\\b.{0,24}\\b(" + N + "|from)\\b|\\b(minimum|maximum|at least|at most|total)( of)? " + N + "\\b|\\bunits? (of|from|in|selected|chosen)\\b|\\b" + N + " courses? (of|from)\\b", "i");
  // "Choose 6 to 7 units" for a narrow span; a wide one is what the list adds up to, so the least is said.
  function atLeast(n, st, unit) {
    if (!has(st.min) || Number(st.min) !== Number(n) || !has(st.max) || st.max === st.min) return amount(n, null, unit);
    return st.max - st.min > 3 ? "at least " + amount(n, null, unit) : amount(st.min, st.max, unit);
  }
  function blockWords(b, unit) {
    var st = b.stated || {}, name = tidy(b.name), units = st.min > 0 ? amount(st.min, st.max, unit) : "", n = b.minimum, own = COUNTED.exec(name), bare = own ? tidy(name.slice(0, own.index)) : name;
    // Its units are said once, after its name: the record's own, else those in the heading.
    if (own && unit === "units" && bare.length > 2 && bare.split("(").length === bare.split(")").length && (LISTED.test(bare) || !DANGLES.test(bare))) { name = bare; units = units || amount(own[1], own[2] || null, unit); }
    name = name.replace(ASIDE, function (x, a) { return ", " + (/^[A-Z]{2}/.test(a) ? a.toLowerCase() : lower(a)); });
    var chooses = CHOOSES.test(name), counts = /\b(units?|hours)\b/i.test(name);
    if (counts) name = tidy(name.replace(/[:\s]+\d+(\.\d+)?$/, ""));
    name = sentenceCase(name) || { all: "Required courses", recommended: "Recommended courses" }[b.rule] || "Courses to choose from";
    if (b.rule === "recommended") return name + (/recommend/i.test(name) ? "" : ", recommended, not required");
    if (chooses || !(n > 0) || b.rule === "all") return name + (units && !counts ? ", " + units : "");
    if (b.rule === "choose_units") return name + ", choose " + atLeast(n, st, unit);
    return name + ", choose " + many(n, "course") + (units && !counts ? ", " + units : "");
  }
  /* The options of one choice, each in its own words: "Option 1: Reinforcing Program" is "Reinforcing". */
  function laneWords(lanes) {
    function bare(b) {
      var w = tidy(b.name), s = w.replace(/^(option|track|pathway|concentration|emphasis|specialization|area)\s*#?\s*(\d+|[A-Z]|[IVX]+)\s*[:.–—-]\s*/i, "");
      s = tidy(s.replace(/\s+(program|option|track|emphasis|concentration|specialization)$/i, "")) || s;
      return sentenceCase(s || w);
    }
    var a = lanes.map(bare), seen = {};
    a.forEach(function (w) { seen[key(w)] = (seen[key(w)] || 0) + 1; });
    return a.map(function (w, i) { return w && seen[key(w)] === 1 ? w : sentenceCase(tidy(lanes[i].name)) + (seen[key(w)] > 1 && key(lanes[i].name) === key(w) ? " (" + (i + 1) + ")" : "") || "Option " + (i + 1); });
  }
  function groupWords(group, n) {
    var g = sentenceCase(tidy(group));
    return CHOOSES.test(g) ? g : g + ", complete one of " + n;
  }

  /* ── A program in the page's own terms: the open record, or what the lists and the pathway say of one ── */
  function facts(p, more) {
    var d = p.display || {}, f = d.figure || (more && more.figure) || {}, c = d.counts || (more && more.counts) || null, t = f.total || {}, pr = (p.record && p.record.program) || (more && more.program) || {};
    var g = pr.degree_total && has(pr.degree_total.min) ? pr.degree_total : (f.degree && f.degree.total) || {}, u = p.units || [];
    return { control: p.control_number == null ? "" : String(p.control_number), title: String(p.title || p.program_title || "").replace(/\s+/g, " ").trim(), award: p.award || "",
      level: p.level ? (p.level === "noncredit" ? "before" : p.level) : levelOf(p.award), unit: (p.measure || f.measure) === "hours" ? "hours" : "units",
      min: t.min > 0 ? t.min : u[0] > 0 ? u[0] : null, max: t.min > 0 ? t.max : u[1], degMin: g.min > 0 ? g.min : null, degMax: g.max, up: Number(f.up_to) || 0,
      counted: !!(c && c.courses > 0), courses: c ? Number(c.courses) || 0 : 0, here: c ? Number(c.here) || 0 : 0, adopt: c ? Number(c.adopt) || 0 : 0,
      choice: chooses((p.record && p.record.blocks) || (more && more.blocks)), careers: (pr.careers || []).map(tidy).filter(Boolean), link: p };
  }
  // What credit does for a program, in a stop's one line. Nothing is said of a program with none.
  function creditWords(p) {
    if (!p.counted) return "";
    if (p.here && p.here >= p.courses) return p.courses === 1 ? "Its one course earns credit" : "All " + p.courses + (p.level === "associate" ? " major" : "") + " courses earn credit";
    return p.up > 0 ? "Up to " + amount(p.up, null, p.unit) + " of credit" : p.here ? p.here + " of " + p.courses + " courses earn credit" : "";
  }
  // What the certificates bring into the degree: proven on every one, short of it on a lone one, or listed alone.
  function carryWords(certs) {
    var one = certs.length === 1, l = certs.map(function (c) { return c.link; });
    if (!l.length) return "";
    if (l.every(function (e) { return e.asks && e.counts >= e.asks; })) return one ? "Every certificate course carries in" : "Every course of the " + l.length + " certificates carries in";
    if (one && l[0].asks) return l[0].counts + " of " + l[0].asks + " certificate courses count";
    return "";
  }
  function carries(certs) { return certs.length > 0 && certs.every(function (c) { return c.link.asks && c.link.counts >= c.link.asks; }); }
  function sameTitle(a, b) { return key(String(a).replace(/^apprenticeship:\s*/i, "")) === key(String(b).replace(/^apprenticeship:\s*/i, "")); }
  /* The schools whose classes count on the open program (cpl_pathways_schools.js reads the school in the exhibit's own title),
     each with its classes and the courses they earn. A class carries the id of its credential, so a tick here is the tick of
     the list beside the courses. */
  function schoolCredit(rec) {
    var out = [], S = window.CPL_PATHWAYS_SCHOOLS, courses = (rec && rec.display && rec.display.courses) || {};
    function put(list, name, id) {
      var r = list.filter(function (x) { return x.name.toLowerCase() === name.toLowerCase() && x.id === id; })[0];
      if (!r) list.push(r = { name: name, id: id, codes: [], classes: [] });
      return r;
    }
    function add(r, code) { if (r.codes.indexOf(code) < 0) r.codes.push(code); }
    if (S) listed(rec).forEach(function (code) {
      var h = (courses[code] || {}).here || {}, ex = h.exhibits && h.exhibits.length ? h.exhibits : (h.credentials || []).map(function (n) { return { title: n }; });
      ex.forEach(function (x) {
        var a = S.of(x);
        if (a) a.schools.forEach(function (w) {
          var s = put(out, w);
          add(s, code);
          add(put(s.classes, a.name || (courses[code] || {}).title || code, key(bareCred(x.credential || x.title))), code);
        });
      });
    });
    return out.sort(function (a, b) { return b.codes.length - a.codes.length || a.name.localeCompare(b.name); });
  }
  /* The certifications this program gives credit for that a class of the college's own region leads to (cpl_pathways_school.js),
     so a pathway sends its students to an adult school (Sam, 2026-12-30, on One pathway, five views). */
  // Certifications the same classes lead to (the ten ASE tests of one automotive class) stand together, as one entry.
  function classCredit(k) {
    var by = {}, same = {}, out = [];
    if (k.rec && k.classes) eachHere(k.rec, function (code, name) {
      var c = by[name] || (by[name] = { name: name, id: key(bareCred(name)), codes: [], near: k.classes(name) });
      if (c.codes.indexOf(code) < 0) c.codes.push(code);
    });
    function most(a, b) { return b.codes.length - a.codes.length || a.name.localeCompare(b.name); }
    Object.keys(by).map(function (n) { return by[n]; }).filter(function (c) { return c.near && c.near.here.length; }).sort(most).forEach(function (c) {
      var who = JSON.stringify(c.near.here.map(function (x) { return [x.school, x.names]; })), g = same[who];
      if (!g) out.push(g = same[who] = { name: c.name, near: c.near, certs: [], codes: [] });
      g.certs.push(c);
      c.codes.forEach(function (x) { if (g.codes.indexOf(x) < 0) g.codes.push(x); });
    });
    return out.sort(most);
  }
  function eachHere(rec, fn) {
    var courses = (rec && rec.display && rec.display.courses) || {};
    listed(rec).forEach(function (code) {
      var h = (courses[code] || {}).here;
      if (!h) return;
      var ex = h.exhibits || [], named = {};
      ex.forEach(function (x) { var n = x.credential || x.title; if (n && !named[n]) { named[n] = true; fn(code, n, x); } });
      if (!ex.length) (h.credentials || []).forEach(function (n) { if (!named[n]) { named[n] = true; fn(code, n, null); } });
    });
  }
  // Every course the record lists, once each, in the catalog's order, the courses that may stand in for another last.
  function listed(rec) {
    var out = [], seen = {}, courses = (rec && rec.display && rec.display.courses) || {};
    function add(c) { if (c && c.code && !seen[c.code]) { seen[c.code] = true; out.push(c.code); } }
    var blocks = (rec && rec.record && rec.record.blocks) || [];
    blocks.forEach(function (b) { (b.courses || []).forEach(add); });
    blocks.forEach(function (b) { (b.courses || []).forEach(function (c) { (c.alternatives || []).forEach(add); }); });
    Object.keys(courses).forEach(function (c) { add({ code: c }); });
    return out;
  }

  /* ── The stops ──
     One for each level the pathway has, in the order a student meets them, never numbered (Sam, 2026-12-05). A stop: key,
     name (its small label), strong, text, credit, and to, what a press opens: { control } or { stop }. */
  function stops(k) {
    var hand = k.hand || {}, H = hand.stops || {}, rec = k.rec, open = String((rec || {}).control_number || k.control || ""), by = {}, out = [];
    var title = head0(k);
    if (!rec && !k.way) return out;
    LEVELS.forEach(function (l) { by[l] = []; });
    (k.way ? k.way.stops : [rec]).forEach(function (s) {
      if (!s) return;
      var mine = s === rec || (s.control_number && String(s.control_number) === open);
      var known = mine || !k.facts || !s.control_number ? {} : k.facts(String(s.control_number));
      var p = facts(mine && rec ? merge(s, rec) : s, mine ? null : known);
      // A degree without a record here opens its other page; a program with neither opens nothing, and says why.
      var field = p.level === "bachelor" && k.field ? k.field(p.control) : null, card = field ? { id: field.id } : s.pathway ? { id: s.pathway } : null;
      p.to = s.record === false || !p.control || !known ? card : { control: p.control };
      (by[p.level] || by.other).push(p);
    });
    // Where the pathway's file did not load, the bachelor's written by hand still stands.
    if (!by.bachelor.length && H.bachelor && k.bs) by.bachelor.push(facts({ title: k.bs.program, award: "Bachelor of Science", record: false }));
    // The certificates that are the degree's own options stand on the degree's stop, unless one of them is open.
    var fold = (hand.fold || []).map(String);
    if (fold.indexOf(open) < 0) by.certificate = by.certificate.filter(function (p) { return fold.indexOf(p.control) < 0; });
    function put(key, o) { o.key = key; o.programs = by[key]; o.name = o.name || NAME[key]; out.push(o); }
    function written(key, p) { var h = H[key]; return h ? { strong: h.strong, text: h.text, credit: h.credit || (p ? creditWords(p) : ""), pay: h.pay } : null; }
    function pick(ps) { return ps.filter(function (p) { return p.control && p.control === open; })[0] || ps.slice().sort(function (a, b) { return !!b.to - !!a.to || b.here - a.here; })[0]; }
    var UNREAD = "Courses not on file yet";
    LEVELS.forEach(function (l) {
      var ps = by[l], p = ps.length ? pick(ps) : null, h = written(l, p), o = h || {};
      if (l === "before") {
        var school = h ? [] : schoolCredit(rec), certs = h || ps.length ? [] : classCredit(k);
        if (!h && !ps.length && !school.length && !certs.length) return;
        if (!h && ps.length) o = { strong: ps.length > 1 ? ps.length + " noncredit programs" : amount(p.min, p.max, p.unit) || "Noncredit program", text: ps.length > 1 ? "" : p.title, credit: ps.length > 1 ? "" : creditWords(p) };
        else if (!h) o = { strong: school.length ? "High school and adult school" : "Adult school and noncredit", text: school.length || !certs.length ? "" : firstOf(certs.reduce(function (all, g) { return all.concat(g.certs); }, [])),
          credit: "Credit for " + many(count(school.concat(certs)), "course"), school: school };
        o.to = !h && ps.length ? p.to : { stop: "before" };
        return put(l, o);
      }
      if (l === "apprenticeship") {
        var t = h ? [] : k.trained || [];
        if (!h && !t.length) return;
        if (!h) o = { strong: said(t.slice(0, 2).map(function (x) { return x.s || x.a; })), text: "Paid work and classes", credit: "Credit for " + many(count(t.map(function (x) { return { codes: x.courses || [] }; })), "course"), trained: t };
        o.to = { stop: "apprenticeship" };
        return put(l, o);
      }
      if (l === "career") {
        var c = careers(k, by);
        if (!h && !c.length) return;
        var first = c[0] && c[0].names.filter(function (x) { return x.length <= 34; })[0], all = c.reduce(function (n, x) { return n.concat(x.names.filter(function (y) { return n.indexOf(y) < 0; })); }, []);
        if (h && h.pay) o.strong = payWords(h.pay);
        else if (!h) o = { strong: first ? upper(first) : many(all.length, "career"), text: first && all.length > 1 ? "and " + many(all.length - 1, "more career", "more careers") : "", credit: "" };
        o.careers = c; o.to = { stop: "career" };
        return put(l, o);
      }
      if (!ps.length) return;
      o.to = h && !p.control ? { stop: l } : p.to;
      if (h) return put(l, o);
      var differs = !sameTitle(p.title, title), size = amount(p.min, p.max, p.unit);
      if (l === "certificate" || l === "other") {
        if (ps.length > 1) {
          var lo = ps.filter(function (x) { return has(x.min) && x.unit === "units"; }), few = ps.filter(function (x) { return x.here > 0; }).length;
          o = { name: "Certificates of achievement", strong: ps.length + " certificates", text: lo.length ? amount(Math.min.apply(null, lo.map(function (x) { return x.min; })), Math.max.apply(null, lo.map(function (x) { return has(x.max) ? x.max : x.min; })), "units") + " each" : "",
            credit: few ? "CPL counts in " + (few === ps.length ? "each of them" : few + " of them") : "", to: o.to };
        } else o = { strong: size || upper(AWARD[l]), text: (differs ? p.title : "") + (p.counted ? (differs ? ", " : "") + many(p.courses, "course") + (p.choice ? " to choose from" : "") : ""), credit: creditWords(p), to: o.to };
        return put(l, o);
      }
      var full = amount(p.degMin, p.degMax, p.unit), inMajor = size && (!full || Number(p.degMin) > Number(p.min)) ? size + (l === "associate" || full ? " in the major" : "") : "";
      var names = said(ps.map(function (x) { return awardShort(x.award); }).filter(function (x, i, a) { return x && a.indexOf(x) === i; })) || upper(AWARD[l]);
      o = { name: NAME[l] + (ps.length > 1 ? "s" : ""), strong: full || (l === "bachelor" && size) || names, to: o.to,
        text: [full || (l === "bachelor" && size) ? names : "", p.title, l === "bachelor" && !full ? "" : inMajor].filter(Boolean).join(", "),
        credit: (l === "associate" && carryWords(by.certificate)) || (l === "bachelor" && p.link.carries ? "The associate degree’s credit carries in" : "") || creditWords(p) };
      put(l, o);
    });
    var at = own(out, k.at) || levelOf((rec || k).award), way = k.way && k.way.stops.filter(function (s) { return String(s.control_number) === open; })[0];
    if (!own(out, k.at) && way) at = way.level === "noncredit" ? "before" : way.level;
    out.forEach(function (s) { s.at = s.key === at; if (!s.to && !s.credit) s.credit = UNREAD; });
    return out;
  }
  // The stop an address names, where this pathway has that stop and the stop a view of its own; else "", the program itself.
  function own(list, at) { return at && list.some(function (s) { return s.to && s.to.stop === at; }) ? at : ""; }
  function count(list) { var all = {}; list.forEach(function (x) { x.codes.forEach(function (c) { all[c] = 1; }); }); return Object.keys(all).length; }
  function merge(stop, rec) { var o = {}, x; for (x in stop) o[x] = stop[x]; ["title", "award", "measure", "record", "display"].forEach(function (f) { if (rec[f] != null) o[f] = rec[f]; }); return o; }
  function chooses(blocks) { return (blocks || []).some(function (b) { return b.option_group || (b.rule !== "all" && b.rule !== "recommended"); }); }
  function payWords(pay) {
    var lo = Math.min.apply(null, pay.map(function (x) { return x.hour[0]; })), hi = Math.max.apply(null, pay.map(function (x) { return x.hour[1]; }));
    return "$" + lo + (hi > lo ? " to $" + hi : "") + " an hour";
  }
  // The careers the catalog names, by the program that names them; a list two programs share is told once.
  function careers(k, by) {
    var out = [], seen = {};
    ["associate", "bachelor", "certificate", "other", "before"].forEach(function (l) {
      by[l].forEach(function (p) {
        var names = p.careers.filter(function (x, i, a) { return a.indexOf(x) === i; }), id = names.join("|").toLowerCase();
        if (!names.length || seen[id]) return;
        seen[id] = true;
        out.push({ program: p, names: names });
      });
    });
    return out;
  }

  /* ── The header ── */
  function head0(k) { return String((k.hand && k.hand.title) || (k.way && k.way.title) || (k.rec && k.rec.title) || k.title || "This program").replace(/\s+/g, " ").trim(); }
  function head(k) {
    var h = ownHead(k), part = k.part || {}, sent = part.sent && k.rec, parts = (part.course ? [part.course] : []).concat(part.credit ? ["Get credit"] : part.list ? ["List to take along"] : part.adopt ? ["Request Adopt"] : sent ? ["Request recorded"] : []);
    h.name = h.title; h.parts = parts;
    if (sent) { h.title = "Request recorded"; h.lead = window.CPL_PATHWAYS_SENT.lead(k); }
    if (part.list) { h.title = "Credit to ask for"; h.lead = h.name + ", " + ((k.rec && k.rec.college) || k.college || "") + "."; }
    return h;
  }
  function ownHead(k) {
    var college = (k.rec && k.rec.college) || k.college || "", title = head0(k), hand = k.hand || {};
    if (hand.lead) return { title: title, lead: college + ", " + hand.lead + "." };
    if (!k.rec) return { title: title, lead: college ? college + "." : "" };
    var by = {};
    stops(k).forEach(function (s) { by[s.key] = s.programs || []; });
    var n = (by.before || []).length, c = by.certificate || [], a = by.associate || [], b = (by.bachelor || []).length, me = facts(k.rec), words;
    if (k.way && b) words = "from " + (n ? "noncredit classes" : c.length ? (c.length > 1 ? "certificates" : "a certificate") : "an associate degree") + " to a bachelor’s degree";
    else if (k.way && n && a.length) words = "from noncredit classes to an associate degree";
    else if (k.way && c.length && a.length) {
      words = (c.length > 1 ? c.length + " certificates that " + (carries(c) ? "carry" : "lead") : "a certificate that " + (carries(c) ? "carries" : "leads")) + " into " + (a.length > 1 ? "associate degrees" : "an associate degree");
    } else words = an(awardWords(me));
    return { title: title, lead: college + ", " + words + "." };
  }

  /* ── The open program's own sentence ── */
  function bigWords(rec, hand) {
    var p = facts(rec), all = p.courses === 1 ? "its one course" : "all " + p.courses + " courses";
    var major = (p.level === "associate" || (p.level === "bachelor" && has(p.degMin))) && !(has(p.degMin) && Number(p.degMin) <= Number(p.min)) ? " in the major" : "", size = amount(p.min, p.max, p.unit), total = amount(p.degMin, p.degMax, p.unit);
    var lead = size ? size + major + ". " : total ? total + " with general education. " : "";
    if (!p.counted) return lead + "Credit not counted yet.";
    if (p.here >= p.courses) return lead + upper((hand && hand.earns) || "credit for prior learning") + " can earn " + all + ".";
    if (p.up > 0) return size ? "Credit for prior learning can earn up to " + num(p.up) + " of its " + size + major + "." : lead + "Credit for prior learning can earn up to " + amount(p.up, null, p.unit) + ".";
    if (p.here) return lead + "Credit for prior learning can earn " + p.here + " of its " + p.courses + " courses.";
    return lead + "No course here earns credit yet.";
  }
  function stopTitle(p, title) {
    if (p.level === "certificate" || p.level === "before" || p.level === "other") return sameTitle(p.title, title) ? upper(awardWords(p)) : p.title;
    return /^(associate|bachelor)\b.*\b(degree|science|arts)\b/i.test(p.title) ? p.title : upper(awardWords(p)) + " in " + p.title.replace(/^apprenticeship:\s*/i, "");
  }

  /* ── What counts here ──
     The credentials that earn credit on the program's courses, joined where a name is one training's steps
     ("Ironworker Apprenticeship: Reinforcing, Period 1" to "Period 8") or one agency spelled out and in its letters. */
  var STEP = /[\s,:(–—-]*\b(period|year|level|phase|semester|term)s?\s*\(?\s*(\d+|[ivx]+|one|two|three|four|five|six|seven|eight)\s*\)?$/i;
  var FOR_COURSES = /\s*\((?=[^)]*\d)[A-Z]{2,5}[\s-]?\d[^)]*\)$/;   // "(EMS-50/51)", the courses it was filed for
  function bareCred(name) {
    var n = tidy(String(name || "").replace(FOR_COURSES, ""));
    n = tidy(n.replace(STEP, "")) || n;
    var m = /^(.+?)\s*\(([A-Z]{3,6})\)\s+(.+)$/.exec(n), w = m ? m[1].split(/\s+/) : [], k = m ? m[2].length : 0;
    if (m && w.slice(-k).map(function (x) { return x.charAt(0); }).join("").toUpperCase() === m[2]) n = w.slice(0, -k).concat(m[2], m[3]).join(" ");
    return /[a-z]/.test(n) || n.length < 9 ? n : n.toLowerCase().replace(/(^|[\s(/-])([a-z])/g, function (x, a, b) { return a + b.toUpperCase(); });
  }
  var MILITARY = "Military training that ACE recommends";
  function evidence(name, type, ace) {
    if (ace || /military/i.test(type)) return "military";
    if (/apprentic/i.test(name)) return "apprenticeship";
    if (/assessment/i.test(type) || /^(AP|CLEP|IB|DSST)\b/.test(name)) return "score";
    if (/certification/i.test(type) || /licen[sc]e|certif|\bcard\b|\bOSHA\b/i.test(name)) return "card";
    return /exam/i.test(type) ? "exam" : /portfolio/i.test(type) ? "portfolio" : "record";
  }
  var BRING = { military: "your Joint Services Transcript", apprenticeship: "your certificate, a transcript of the training and the dates",
    score: "your official score report", card: "your certificate or card, and its date", exam: "a request for the college’s exam, and any record of your training",
    portfolio: "samples of your work, with the jobs and the dates", record: "your certificate or a record of the training, and its dates" };
  function credentials(rec) {
    var by = {}, all = {}, groups = [], list = [];
    eachHere(rec, function (code, name, x) {
      var ace = !!x && x.source === "ACE", base = ace ? MILITARY : bareCred(name), id = ace ? "military" : key(base), g = by[id], one = all[(ace ? "a|" : "") + name];
      if (!g) groups.push(g = by[id] = { id: id, name: base, ace: ace, codes: [], n: 0, of: [], exhibits: [], kind: evidence(name, x && x.type, ace) });
      if (base.length < g.name.length) g.name = base;
      if (g.codes.indexOf(code) < 0) g.codes.push(code);
      if (!one) { list.push(one = all[(ace ? "a|" : "") + name] = { name: name, ace: ace, type: (x && x.type) || "", codes: [], exhibits: [] }); g.of.push(one); g.n++; }
      if (one.codes.indexOf(code) < 0) one.codes.push(code);
      if (x && x.exhibit && g.exhibits.indexOf(x) < 0) g.exhibits.push(x);
      if (x && x.exhibit && !one.exhibits.some(function (y) { return y.exhibit === x.exhibit; })) one.exhibits.push(x);
    });
    groups.forEach(function (g) { g.name = g.name.replace(/\s*(—|:)\s+/g, ", "); });
    groups.sort(function (a, b) { return b.codes.length - a.codes.length; });
    return { groups: groups, list: list };
  }

  /* ── What a student has ──
     Ticked in the list beside the courses and kept for the visit by college, so a certificate's courses still count when
     the student opens the degree. A credential marks every course it earns here. */
  var mine = {};
  function mineAt(college) { return (mine[college] = mine[college] || { creds: {}, codes: {}, from: {} }); }   // from: the class a credential comes by, and its school
  function ticks(k) { var m = mineAt(k.rec.college), set = now.creds.groups.filter(function (g) { return m.creds[g.id]; }); return { groups: set, from: m.from, codes: Object.keys(m.codes).filter(function (c) { return now.rows[c]; }) }; }
  function got(k) {
    var out = {}, t;
    if (!k.student || !k.rec) return out;
    t = ticks(k);
    t.groups.forEach(function (g) { g.codes.forEach(function (c) { out[c] = true; }); });
    t.codes.forEach(function (c) { out[c] = true; });
    return out;
  }
  // A row is met by its own course, by one that may stand in for it, or by a set of courses taken together.
  function met(c, g) {
    if (g[c.code]) return [c.code];
    var sets = {}, hit = null;
    (c.alternatives || []).forEach(function (a) { if (a && a.code) (sets[a.together || a.code] = sets[a.together || a.code] || []).push(a.code); });
    Object.keys(sets).forEach(function (s) { if (!hit && sets[s].every(function (x) { return g[x]; })) hit = sets[s]; });
    return hit;
  }
  // The option a reader has on screen for a choice of blocks ("Reinforcing"), by program and choice.
  var lane = {};
  function laneOf(rec, group, lanes) { var i = lane[rec.college + "|" + rec.control_number + "|" + group]; return lanes[i] ? i : 0; }
  function blocksOf(rec) {
    var out = [], seen = {}, bs = (rec.record && rec.record.blocks) || [];
    bs.forEach(function (b) {
      if (!b.option_group) { out.push({ block: b }); return; }
      if (seen[b.option_group]) return;
      seen[b.option_group] = true;
      out.push({ group: b.option_group, lanes: bs.filter(function (x) { return x.option_group === b.option_group; }) });
    });
    return out;
  }
  function left(k) {
    var g = got(k), used = {}, req = 0, pick = 0, chosen = false, rec = k.rec, p = now.p;
    function take(c) { var m = met(c, g); if (!m || m.some(function (x) { return used[x]; })) return false; m.forEach(function (x) { used[x] = true; }); return true; }
    var on = blocksOf(rec).map(function (x) { return x.block || x.lanes[laneOf(rec, x.group, x.lanes)]; });
    on.forEach(function (b) { if (b.rule === "all") (b.courses || []).forEach(function (c) { if (!take(c)) req++; }); });
    on.forEach(function (b) {
      if (b.rule !== "choose_units" && b.rule !== "choose_courses") return;
      chosen = true;
      var open = [], need = Number(b.minimum) || (b.rule === "choose_courses" ? 1 : 0);
      (b.courses || []).forEach(function (c) {
        var u = Number(c.units) || 0;
        if (need > 0 && take(c)) need -= b.rule === "choose_units" ? u || 3 : 1;
        else if (u) open.push(u);
      });
      if (need > 0) pick += b.rule === "choose_courses" ? Math.ceil(need) : Math.ceil(need / (open.sort(function (x, y) { return x - y; })[Math.floor(open.length / 2)] || 3));
    });
    var areas = geAreas(k), ge = areas.filter(function (a) { return !g[a.code]; }).length, extra = areas.length ? spare(k) : 0;
    var goal = p.level === "certificate" ? "to the certificate" : p.level === "associate" ? (areas.length ? "to the associate degree" : "in the major") : "in this program";
    var rest = (areas.length ? [req + pick ? req + pick + " in the major" : "", ge ? ge + " in general education" : "", extra ? amount(extra, null, "elective units") : ""]
      : [chosen && req ? req + " required" : "", pick ? many(pick, "elective") : "", p.level === "associate" ? "plus general education" : ""]).filter(Boolean).join(", ");
    return { n: req + pick + ge, goal: goal, rest: rest };
  }

  /* ── General education ── */
  function handGe(k) {
    var s = k.bs && k.hand && k.rec && String(k.rec.control_number) === String(k.hand.control) ? (k.bs.sections || []).filter(function (x) { return x.id === "ge-lower"; })[0] : null;
    return s ? s.courses || [] : [];
  }
  function areaOf(c) { var m = /^(.+?)\s+—\s+(.+)$/.exec(c.title || ""); return { code: m ? m[1] : c.title, title: m ? m[2] : "", units: c.units }; }
  function geAreas(k) { return now.p.level === "associate" ? handGe(k).map(areaOf) : []; }
  // The electives that bring the major and general education up to the degree's units, with the option on screen.
  function spare(k) {
    var sum = 0;
    blocksOf(k.rec).forEach(function (x) { ((x.block || x.lanes[laneOf(k.rec, x.group, x.lanes)]).courses || []).forEach(function (c) { sum += Number(c.units) || 0; }); });
    geAreas(k).forEach(function (a) { sum += Number(a.units) || 0; });
    return k.hand && k.hand.total ? Math.max(0, k.hand.total - sum) : 0;
  }

  /* ── Its look, the mock's ── */
  var IN = "#tab-cpl-pathways .cplpy", SERIF = "\"Playfair Display\", Georgia, serif";
  var CSS = [
    IN + " .cplpy-sr { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }",
    IN + " p { max-width:var(--cpl-measure, none); overflow-wrap:anywhere; }",
    IN + " .cplpy-sheet { background:var(--surface-opaque); border:1px solid var(--border); border-radius:14px; }",
    IN + " .cplpy-note { margin:0 0 12px; padding:12px 18px; background:var(--surface-opaque); border:1px solid var(--border-strong); border-radius:12px; }",
    IN + " .cplpy-bare h2 { margin:0; font:700 2rem/1.15 " + SERIF + "; color:var(--text-strong); }",
    IN + " .cplpy-bare p { margin:4px 0 14px; }",
    /* What a student has: one line over the stops, held in sight while the list is open. */
    IN + " .cplpy-have { display:flex; flex-wrap:wrap; gap:4px 24px; align-items:center; padding:14px clamp(16px, 2.4vw, 30px); background:var(--surface-opaque); border-bottom:1px solid var(--border); border-radius:14px 14px 0 0; }",
    IN + " .cplpy-have[hidden], " + IN + " .cplpy-have [hidden] { display:none; }",
    IN + " .cplpy-have p { margin:0; }",
    IN + " .cplpy-have .cplpf-word { font-weight:700; font-size:1.08rem; }",
    IN + " .cplpy-have .left { font-weight:700; font-size:1.25rem; color:var(--text-strong); white-space:nowrap; }",
    IN + " .cplpy-have .left b { margin-right:8px; font:700 2.2rem/1 " + SERIF + "; font-variant-numeric:lining-nums; color:var(--seal-blue-text); }",
    IN + " .cplpy-have .rest { flex:1 1 320px; line-height:1.4; }",
    IN + " .cplpy-have.open { position:sticky; top:0; z-index:7; box-shadow:0 8px 20px color-mix(in srgb, var(--seal-blue) 14%, transparent); }",
    /* The stops, one line joining them. */
    IN + " .cplpy-path { list-style:none; margin:0; padding:0; display:grid; grid-auto-flow:column; grid-auto-columns:minmax(0, 1fr); border-bottom:1px solid var(--border); overflow:hidden; }",
    IN + " .cplpy-path[hidden] { display:none; }",
    IN + " .cplpy-have[hidden] + .cplpy-path { border-radius:14px 14px 0 0; }",
    IN + " .cplpy-path li { position:relative; min-width:0; }",
    IN + " .cplpy-path li::before { content:\"\"; position:absolute; z-index:1; top:28px; left:0; right:0; height:2px; background:var(--cobalt-on-dark); }",
    IN + " .cplpy-path li:first-child::before { left:18px; }",
    IN + " .cplpy-path li:last-child::before { right:calc(100% - 32px); }",
    IN + " .cplpy-path.one li::before { display:none; }",
    IN + " .cplpy-at { box-sizing:border-box; position:relative; display:flex; flex-direction:column; width:100%; height:100%; margin:0; padding:46px 18px 18px; border:0; background:none; font:inherit; color:var(--text-body); text-align:left; overflow-wrap:anywhere; }",
    IN + " button.cplpy-at { cursor:pointer; }",
    IN + " button.cplpy-at:hover { background:var(--surface-subtle); }",
    IN + " .cplpy-at:focus-visible { outline-offset:-3px; }",
    IN + " .cplpy-at i { position:absolute; z-index:2; top:21px; left:18px; box-sizing:border-box; width:16px; height:16px; border:2px solid var(--cobalt); border-radius:50%; background:var(--surface-opaque); }",
    IN + " .cplpy-at b { font-size:.92rem; font-weight:600; color:var(--text-muted); }",
    IN + " .cplpy-at strong { margin:1px 0 4px; font-size:1.25rem; line-height:1.25; color:var(--text-strong); }",
    IN + " .cplpy-at span { font-size:.94rem; line-height:1.4; }",
    IN + " .cplpy-at em { margin-top:8px; font-size:.92rem; font-style:normal; font-weight:600; line-height:1.35; color:var(--seal-blue-text); }",
    IN + " .cplpy-at[aria-current], " + IN + " .cplpy-at[aria-current]:hover { background:color-mix(in srgb, var(--cobalt-on-dark) 16%, var(--surface-opaque)); cursor:default; }",
    IN + " .cplpy-at[aria-current] i { background:var(--mustard-fill); border-color:var(--seal-blue-text); }",
    IN + " .cplpy-at[aria-current] b { color:var(--seal-blue-text); }",
    /* The stop on screen, with the next step beside it. A sidebar takes that place while it is open. */
    IN + " .cplpy-stop { gap:34px; padding:24px clamp(16px, 2.4vw, 30px) 28px; }",
    IN + " .cplpy-stop.open { gap:16px; }",
    IN + " .cplpy-side { flex:0 0 330px; min-width:0; }",
    IN + " .cplpy-side[hidden], " + IN + " .cplpy-stop.open > .cplpy-side { display:none; }",
    IN + " .cplpy-side .cplpf-go { display:block; width:100%; margin:0 0 8px; padding:12px 14px; }",
    IN + " .cplpy-side .cplpf-h3:first-child { margin-top:0; }",
    IN + " .cplpy-words { margin:0; }",
    IN + " .cplpy-words .cplpf-word { display:block; margin:6px 0; font-weight:400; }",
    IN + " .cplpy-main > .cplpf-big { margin-bottom:6px; }",
    IN + " .cplpy-main [hidden], " + IN + " .cplpy-side [hidden] { display:none; }",
    IN + " .cplpy-pick { display:flex; flex-wrap:wrap; gap:4px 18px; align-items:baseline; }",
    IN + " .cplpy-pick + div > .cplpy-cards { margin-top:8px; }",
    IN + " .cplpy-pick .cplpf-h3 { margin-bottom:0; }",
    IN + " .cplpy-with { margin:0 0 8px; }",
    IN + " .cplpy-with .lab { font-size:.94rem; color:var(--text-muted); }",
    IN + " .cplpy-with .on { font-weight:700; color:var(--text-strong); }",
    IN + " .cplpy-ge { margin:0; }",
    IN + " .cplpy-cards + .cplpf-quiet, " + IN + " .cplpy-cards + p { margin-top:12px; }",
    IN + " .cplpy-source, " + IN + " .cplpy-low { margin:22px 0 0; }",
    IN + " .cplpy-low + .cplpy-source { margin-top:6px; }",
    /* A course: its code, its units, its title, and the marks it carries. */
    IN + " .cplpy-cards, " + IN + " .cplpy-ways { list-style:none; margin:0; padding:0; display:grid; grid-template-columns:repeat(auto-fill, minmax(min(100%, 215px), 1fr)); gap:10px; }",
    IN + " .cplpy-ways { grid-template-columns:repeat(auto-fill, minmax(min(100%, 290px), 1fr)); margin-top:20px; }",
    IN + " .cplpy-ways li { border:1px solid var(--border); border-radius:12px; padding:10px 14px 12px; }",
    IN + " .cplpy-ways b { display:block; margin-bottom:2px; font-size:1.08rem; color:var(--text-strong); overflow-wrap:anywhere; }",
    IN + " .cplpy-ways .fig { font-size:1.5rem; line-height:1.2; }",
    IN + " .cplpy-ways p { margin:0; }",
    IN + " .cplpy-schools { list-style:none; margin:20px 0 0; padding:0; display:grid; grid-template-columns:repeat(auto-fill, minmax(min(100%, 330px), 1fr)); gap:14px; align-items:start; }",
    IN + " .cplpy-schools > li { border:1px solid var(--border); border-radius:12px; padding:14px 16px 10px; }",
    IN + " .cplpy-schools h4 { margin:0; font-size:1.15rem; color:var(--text-strong); }",
    IN + " .cplpy-schools .sum { margin:2px 0 6px; color:var(--text-muted); }",
    IN + " .cplpy-schools .cplpy-ticks { margin:0; }",
    IN + " .cplpy-schools .cplpy-ticks small, " + IN + " ul.cplpy-near small { display:block; color:var(--text-muted); }",
    IN + " p.cplpy-near { margin:10px 0 0; font-weight:600; color:var(--text-strong); } " + IN + " ul.cplpy-near { list-style:none; margin:0; padding:0; } " + IN + " ul.cplpy-near li { padding:8px 0; border-bottom:1px solid var(--border); } " + IN + " .cplpy-all { margin:8px 0 4px; }",
    IN + " .cplpw-rtile { position:relative; box-sizing:border-box; min-width:0; height:auto; display:grid; grid-template-columns:minmax(0, 1fr); gap:2px; align-content:start; padding:10px 14px 12px; background:var(--surface-opaque); border:1px solid var(--border); border-radius:12px; }",
    IN + " .cplpw-rtile[hidden] { display:none; }",
    IN + " .cplpy-every { display:none; }",
    IN + " .cplpw-rtile.open { border-color:var(--seal-blue-text); box-shadow:0 0 0 1px var(--seal-blue-text); }",
    IN + " .cplpw-rtile.yours { background:color-mix(in srgb, var(--cobalt-on-dark) 18%, var(--surface-opaque)); border-color:var(--cobalt); }",
    IN + " .cplpw-rtop { display:flex; gap:10px; align-items:baseline; min-width:0; }",
    IN + " .cplpw-rcode { flex:0 1 auto; min-width:24px; min-height:24px; margin:0; padding:0; border:0; background:none; font:inherit; font-size:1rem; font-weight:700; text-align:left; text-decoration:none; overflow-wrap:anywhere; }",
    IN + " button.cplpw-rcode { color:var(--cobalt); cursor:pointer; }",
    IN + " button.cplpw-rcode:hover, " + IN + " button.cplpw-rcode:focus-visible { text-decoration:underline; text-underline-offset:3px; }",
    IN + " b.cplpw-rcode { color:var(--text-strong); }",
    IN + " .cplpw-rtop .u { flex:0 0 auto; margin-left:auto; font-size:.9rem; font-weight:400; color:var(--text-muted); white-space:nowrap; }",
    IN + " .cplpw-rtile .ttl { display:block; margin:0 0 6px; font-size:1rem; font-weight:400; line-height:1.3; color:var(--text-body); overflow-wrap:anywhere; }",
    IN + " .cplpw-rtile.chips .ttl { min-height:2.6em; }",
    IN + " .cplpw-rchips { display:flex; flex-wrap:wrap; gap:2px 12px; align-items:center; margin-left:-10px; }",
    /* A mark carries 10px of its own; the word Adopt carries none, so it keeps the title's edge. */
    IN + " .cplpw-rchips > .cplpw-rcadopt:first-child, " + IN + " .cplpw-rchips > .cplpw-rgot[hidden]:first-child + .cplpw-rcadopt { margin-left:10px; }",
    IN + " .cplpw-rchips[hidden] { display:none; }",
    IN + " .cplpw-rgot { font-size:.95rem; line-height:1.2; color:var(--seal-blue-text); }",
    IN + " .cplpw-rgot:first-child { margin-left:10px; }",
    IN + " .cplpy-open { margin:18px 0 0; padding:12px 14px; border:1px solid var(--cobalt-on-dark); border-radius:12px; }",
    IN + " .cplpy-open b { color:var(--seal-blue-text); }",
    /* The next step's lists. */
    IN + " .cplpy-creds { list-style:none; margin:0 0 6px; padding:0; }",
    IN + " .cplpy-creds li { display:flex; justify-content:space-between; gap:14px; padding:8px 0; border-top:1px solid var(--border); line-height:1.3; }",
    IN + " .cplpy-creds b { min-width:0; font-weight:600; color:var(--text-strong); overflow-wrap:anywhere; }",
    IN + " .cplpy-creds span { flex:none; color:var(--text-muted); }",
    IN + " .cplpy-creds.two li { display:block; }",
    IN + " .cplpy-creds.two li[hidden] { display:none; }",
    IN + " .cplpy-creds.two .cplpf-word { font-weight:700; }",
    IN + " .cplpy-creds.two span { display:block; }",
    /* The folds under the courses. */
    IN + " .cplpy-fold, " + IN + " .cplpw-routcomes { margin:10px 0 0; border:0; padding:0; background:none; }",
    IN + " .cplpy-source + .cplpy-fold, " + IN + " .cplpy-source + .cplpw-routcomes { margin-top:16px; }",
    IN + " .cplpy-fold > summary, " + IN + " .cplpw-routcomes > summary { display:inline-block; min-height:24px; list-style:none; font-size:1rem; font-weight:400; color:var(--cobalt); cursor:pointer; }",
    IN + " .cplpy-fold > summary::-webkit-details-marker, " + IN + " .cplpw-routcomes > summary::-webkit-details-marker { display:none; }",
    IN + " .cplpy-fold > summary:hover, " + IN + " .cplpy-fold > summary:focus-visible, " + IN + " .cplpw-routcomes > summary:hover, " + IN + " .cplpw-routcomes > summary:focus-visible { text-decoration:underline; text-underline-offset:3px; }",
    IN + " .cplpy-fold[open] > summary, " + IN + " .cplpw-routcomes[open] > summary { font-weight:700; color:var(--text-strong); }",
    IN + " .cplpy-facts ul { margin:0; padding-left:20px; }",
    IN + " .cplpy-facts li { margin:0 0 6px; overflow-wrap:anywhere; }",
    IN + " .cplpy-review > h3:focus { outline:none; }",
    /* The list of what a student has. */
    IN + " .cplpy-adds .cplpf-h3 { margin:8px 0 0; }",
    IN + " .cplpy-ticks { list-style:none; margin:0; padding:0; }",
    IN + " .cplpy-ticks li { padding:8px 0; border-top:1px solid var(--border); }",
    IN + " .cplpy-ticks li[hidden] { display:none; }",
    IN + " .cplpy-ticks label { display:grid; grid-template-columns:20px minmax(0, 1fr); gap:10px; align-items:start; min-height:24px; font-weight:400; line-height:1.35; cursor:pointer; }",
    IN + " .cplpy-ticks input { width:20px; height:20px; min-height:0; margin:1px 0 0; padding:0; accent-color:var(--seal-blue); }",
    IN + " .cplpy-ticks b { color:var(--text-strong); font-weight:600; overflow-wrap:anywhere; }",
    IN + " .cplpy-ticks small { display:block; font-size:.92rem; color:var(--text-muted); }",
    IN + " .cplpy-door { margin:8px 0 2px 30px; padding:10px 12px; border-radius:8px; background:color-mix(in srgb, var(--cobalt-on-dark) 16%, var(--surface-opaque)); }",
    IN + " .cplpy-planned { display:inline-block; padding:1px 12px; border-radius:20px; background:var(--mustard-fill); font-size:.9rem; line-height:1.45; color:var(--on-mustard); }",
    IN + " .cplpy-put { display:flex; gap:12px; align-items:center; }",
    IN + " .cplpy-put select { flex:1 1 auto; margin:0; }",
    IN + " .cplpy-put .cplpf-word { flex:none; font-weight:700; }",
    IN + " .cplpy-adds .cplpf-go { width:100%; }",
    IN + " .cplpy-adds .cplpw-cside-body { gap:8px; }",
    IN + " .cplpy-adds .cplpw-cside-body > .cplpf-h3 { margin-top:14px; }",
    IN + ".adding .cplpw-cside { top:calc(var(--cplpy-top, 92px) + 10px); max-height:calc(100vh - var(--cplpy-top, 92px) - 20px); }",
    /* One column where the page is narrow: the stops run down, each course is one row, the list opens over the courses. */
    "@container cplpf (max-width:860px) { " + [
      IN + " .cplpy-path { grid-auto-flow:row; }",
      IN + " .cplpy-path li::before { top:0; bottom:0; left:27px; right:auto; width:2px; height:auto; }",
      IN + " .cplpy-path li:first-child::before { top:20px; left:27px; }",
      IN + " .cplpy-path li:last-child::before { right:auto; bottom:calc(100% - 26px); }",
      IN + " .cplpy-at { padding:12px 16px 12px 52px; }",
      IN + " .cplpy-at i { top:18px; left:20px; }",
      IN + " button.cplpy-at:not([aria-current]) span { display:none; }",
      IN + " .cplpy-stop:not(.open) { flex-direction:column; align-items:stretch; gap:24px; }",
      IN + " .cplpy-stop:not(.open) > .cplpy-main, " + IN + " .cplpy-stop:not(.open) > .cplpy-side { flex:none; width:100%; }",
      IN + " .cplpy-have { justify-content:space-between; gap:0 20px; padding-top:10px; }",
      IN + " .cplpy-have .rest { flex-basis:100%; order:3; }",
      IN + " .cplpy-have .do { order:4; }",
      IN + " .cplpy-have.open .do { order:0; }",
      IN + " .cplpy-have.open .more { display:none; }"
    ].join(" ") + " }",
    "@container cplpf (max-width:560px) { " + [
      IN + " .cplpw-rtile { grid-template-columns:minmax(0, 1fr) auto; column-gap:10px; }",
      IN + " .cplpw-rtop { grid-column:1 / -1; }",
      IN + " .cplpw-rtile .ttl, " + IN + " .cplpw-rtile.chips .ttl { grid-column:1; min-height:0; margin:0; }",
      IN + " .cplpw-rchips { grid-column:2; justify-content:flex-end; }",
      IN + " .cplpy-cards.long > .cplpw-rtile:nth-child(n+9):not(.here):not(.yours) { display:none; }",
      IN + " .cplpy-every { display:block; }"
    ].join(" ") + " }",
    "@media (max-width:899px) { " + [
      IN + " .cplpy-stop.open { flex-direction:column; align-items:stretch; }",
      IN + ".adding .cplpy-path { display:none; }",
      IN + ".adding .cplpy-adds { position:static; order:-1; width:auto; max-width:none; max-height:none; border:0; border-radius:0; border-bottom:1px solid var(--border); }",
      IN + ".adding .cplpy-adds .cplpw-cside-grip { display:none; }",
      IN + ".adding .cplpy-adds .cplpw-cside-head { position:sticky; top:var(--cplpy-top, 92px); z-index:2; background:var(--surface-opaque); padding:6px 0 10px; }",
      IN + ".adding .cplpy-adds .cplpw-cside-body { overflow:visible; padding:14px 0 18px; font-size:1rem; }"
    ].join(" ") + " }",
    "@media print { " + IN + " .cplpy-cards.long > .cplpw-rtile { display:grid !important; } " + IN + " .cplpy-every, " + IN + " .cplpy-side, " + IN + " .cplpy-have .cplpf-word, " + IN + " .cplpy-fold, " + IN + " .cplpy-review, " + IN + " .cplpw-rcadopt { display:none !important; } " + IN + " .cplpw-rtile { break-inside:avoid; } }"
  ].join("\n");
  function ensureCss() {
    if (document.getElementById("cplpy-css")) return;
    var st = document.createElement("style");
    st.id = "cplpy-css"; st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* ── The page ── */
  var F = null, now = null;
  function el(tag, cls, kids) { return F.el(tag, cls, kids); }
  function h2(words) { return el("h3", "cplpf-h2", words); }
  function h3(words) { return el("h4", "cplpf-h3", words); }
  function big(words) { return el("p", "cplpf-big", words); }
  function quiet(words) { return el("p", "cplpf-quiet", words); }
  function out(href, words) {
    var a = el("a", "cplpf-word", [words, el("span", "cplpy-sr", " (opens in a new tab)")]);
    a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer";
    return a;
  }
  function named(b, name) { b.setAttribute("aria-label", name); return b; }
  function draw(host, k) {
    F = window.CPL_PATHWAYS_FRAME;
    ensureCss();
    var was = now && now.box.parentNode === host ? now : null, box = el("div", "cplpf cplpy"), wide = k.rec ? listed(k.rec) : [];
    now = { k: k, host: host, box: box, p: facts(k.rec || { control_number: k.control, title: k.title, award: k.award }), rows: {}, creds: k.rec ? credentials(k.rec) : { groups: [], list: [] }, adding: false };
    wide.forEach(function (c) { now.rows[c] = true; });
    if (k.rec) geAreas(k).forEach(function (a) { now.rows[a.code] = true; });
    // While the next record is read, the pathway's stops stay as they were, with the one just pressed marked.
    var list = k.rec || !was || !k.way || was.way !== k.way.id ? stops(k) : was.stops.map(function (s) { var o = {}; for (var x in s) o[x] = s[x]; o.at = k.at ? s.key === k.at : (s.programs || []).some(function (p) { return p.control === k.control; }); return o; });
    now.stops = list; now.at = own(list, k.at); now.way = k.way ? k.way.id : ""; now.beside = el("div"); now.shares = el("div");
    if (k.bare) box.appendChild(el("div", "cplpy-bare", [el("h2", null, head(k).title), el("p", null, head(k).lead)]));
    if (k.note) box.appendChild(el("p", "cplpy-note", k.note));
    now.have = haveRow(); now.path = path(list);
    now.main = el("div", "cplpy-main cplpw-rmain"); now.side = el("aside", "cplpy-side");
    now.side.setAttribute("aria-label", k.student ? "Your next step" : "The college’s next step");
    now.split = el("div", "cplpy-stop cplpw-rsplit", [now.main, now.side]);
    now.sheet = el("div", "cplpy-sheet", [now.have, now.path, now.split]);
    box.appendChild(now.sheet);
    paintMain(); paintSide(); paintHave();
    var checks = k.rec && k.staff ? review(k) : null;
    if (checks) box.appendChild(checks);
    var bar = el("div", "cplpw-gbar-host");
    box.appendChild(bar);
    F.clear(host);
    host.appendChild(box);
    if (k.P) k.P.seat(now.split, bar);
    now.drawn = true;
    show(k, null);
  }
  /* ── The part of the page that is open besides ──
     One at a time: Get credit or Request Adopt takes the place of the course's panel, and the list to take along or what
     follows a request the page's own (alone). */
  function show(k, opener) {
    if (!now || !k.rec || now.k.rec !== k.rec) return;
    now.k = k;
    var part = k.part || {}, was = now.open || "", C = window.CPL_PATHWAYS_COURSE, S = window.CPL_PATHWAYS_SENT;
    var is = part.list ? "list" : part.credit ? "credit " + part.course : part.course ? (part.adopt ? "adopt " : part.sent ? "sent " : "course ") + part.course : "", all = alone(is);
    if (is === was) return;
    now.open = is; now.extra = null;
    if (/^(course|adopt)/.test(was) || alone(was) || now.adding && (part.credit || all)) putAway(k);
    if (/^credit/.test(was)) k.P.dropBar();
    if (alone(was) || all) {
      if (now.page) { now.split.removeChild(now.page); now.page = null; }
      [now.path, now.main, now.side].forEach(function (n) { n.hidden = all || n === now.path && now.stops.length === 0; });
      now.have.hidden = all || !now.count;
      now.box.classList.toggle("listing", all);
      if (all) now.split.insertBefore(now.page = part.list ? window.CPL_PATHWAYS_LIST.page(kit()) : S.page(kit(), part.course), now.split.firstChild);
    }
    paintHave();
    if (part.credit) now.extra = C.credit(kit(), part.course, opener);
    else if (part.adopt) now.extra = S.form(kit(), part.course, opener);
    else if (part.course && !part.sent) now.extra = C.panel(kit(), part.course, opener);
  }
  function alone(open) { return /^(list|sent)/.test(open || ""); }
  // The sidebar leaves for another part of the page, the list to tick with it.
  function putAway(k) { k.P.drop(); now.adding = false; now.list = null; now.box.classList.remove("adding"); }
  // What those files share with the page: its words, what the student has, and the ways on from it.
  function kit() {
    var k = now.k, rec = k.rec, info = rec.display.courses || {}, areas = geAreas(k);
    return { k: k, rec: rec, P: k.P, F: F, el: el, h3: h3, big: big, quiet: quiet, words: words, out: out, named: named, opens: opens, some: some, plain: { amount: amount, many: many, said: said, short: short(rec.college), of: of, award: awardShort(rec.award), unit: now.p.unit },
      bring: BRING, military: MILITARY, creds: now.creds, bare: bareCred, evidence: evidence, credentials: function (cs) { return credentialRows(k, cs); }, areas: areas, listed: listed(rec), info: function (code) { return info[code] || {}; },
      title: function (code) { var a = areas.filter(function (x) { return x.code === code; })[0]; return a ? a.title : k.P.name(info[code] || {}); },
      ask: asks, card: card, sure: function (code) { return k.staff ? null : sureness(k, code); }, ticks: function () { return k.student ? ticks(k) : { groups: [], codes: [] }; }, got: function () { return got(k); }, left: function () { return left(k); },
      add: openList, contact: function (b, who) { contact(k, b, who); }, find: function (b) { findClass(k, b); }, print: function () { if (typeof window.print === "function") window.print(); } };
  }
  // Where the program asks for a course: the row and its group of courses.
  function asks(code) {
    var hit = null;
    ((now.k.rec.record && now.k.rec.record.blocks) || []).forEach(function (b) { (b.courses || []).forEach(function (c) { if (!hit && c.code === code) hit = { c: c, b: b }; }); });
    return hit;
  }
  // A course's card on the page. One in an option that is not on screen brings its option up.
  function card(code) {
    function find() { return Array.prototype.filter.call(now.main.querySelectorAll("li[data-code]"), function (li) { return li.getAttribute("data-code") === code; })[0] || null; }
    var li = find(), at = !li && asks(code), rec = now.k.rec;
    if (!at || !at.b.option_group) return li;
    lane[rec.college + "|" + rec.control_number + "|" + at.b.option_group] = rec.record.blocks.filter(function (b) { return b.option_group === at.b.option_group; }).indexOf(at.b);
    paintMain(); paintHave();
    return find();
  }
  // The college's pathways, what their other programs earn, or its training committees landed after the page was drawn:
  // the stops take them in, and nothing the reader has open moves.
  function refresh(k) {
    if (!now || !now.box.isConnected || now.k.rec !== k.rec) return;
    var were = now.at;
    now.k = k; now.stops = stops(k); now.at = own(now.stops, k.at); now.way = k.way ? k.way.id : "";
    var had = now.path.contains(document.activeElement), p = path(now.stops), at = p.querySelector("[aria-current]");
    now.sheet.replaceChild(p, now.path); now.path = p;
    if (alone(now.open)) p.hidden = true;
    if (had && at) at.focus({ preventScroll: true });
    if (now.at || were) paintMain(); else { paintWay(); paintCerts(true); }
  }
  function paintWay() {
    var k = now.k, row = siblings(k, here()), stack = k.P.stack(k.rec);
    F.clear(now.beside); F.clear(now.shares);
    if (row) now.beside.appendChild(row);
    if (stack) now.shares.appendChild(fold("Programs sharing courses (" + stack.n + ")", stack.box));
  }
  function here() { return now.stops.filter(function (x) { return x.at; })[0] || {}; }

  /* What a student has, one line over the stops: the word that opens the list, or the courses left. */
  function haveRow() {
    var row = el("section", "cplpy-have"), k = now.k;
    row.setAttribute("aria-label", "Courses and training you have");
    row.hidden = !k.student || !k.rec || !(now.creds.groups.length || listed(k.rec).length);
    if (row.hidden) return row;
    now.add = F.word("Add what you have", openList);
    now.add.setAttribute("aria-controls", "cplpw-cside"); now.add.setAttribute("aria-expanded", "false");
    now.count = el("p", "left"); now.rest = el("p", "rest"); now.live = el("p", "cplpy-sr"); now.live.setAttribute("role", "status");
    now.wipe = named(F.word("Clear", function () { mine[k.rec.college] = null; if (now.adding) now.wiped(); else paintHave(true); (now.adding && now.list.querySelector("input, select") || now.add).focus(); }), "Clear what you added");
    [now.count, now.add, now.rest, el("p", "do", [now.wipe]), now.live].forEach(function (n) { row.appendChild(n); });
    return row;
  }
  function paintHave(tell) {
    // What is open besides takes in what a student just added or cleared.
    if (tell) [now.page, now.extra].forEach(function (n) { if (n && n._paint) n._paint(); });
    if (!now.count) return;
    var k = now.k, t = ticks(k), n = t.groups.length + t.codes.length, on = n > 0 || now.adding, l = left(k), g = got(k);
    now.have.className = "cplpy-have" + (now.adding ? " open" : "");
    now.count.hidden = !on; now.add.hidden = now.adding; now.wipe.parentNode.hidden = !n;
    F.clear(now.count); F.clear(now.rest);
    if (on) {
      now.count.appendChild(el("b", null, num(l.n)));
      now.count.appendChild(document.createTextNode(l.n === 1 ? "course left" : "courses left"));
      // The count takes for granted that the college credits what is ticked. A course finished there needs no such word.
      // It opens on a capital: with the list closed, "Add what you have" stands between the count and this line.
      if (t.groups.length) now.rest.appendChild(document.createTextNode("Once your credit is approved"));
      if (l.rest) now.rest.appendChild(el("span", "more", (t.groups.length ? ": " : "") + l.rest));
    }
    now.rest.hidden = !now.rest.firstChild;
    if (now.adding) now.box.style.setProperty("--cplpy-top", now.have.offsetHeight + "px");
    if (tell) now.live.textContent = many(l.n, "course") + " left " + l.goal + (t.groups.length ? " once your credit is approved" : "") + ".";
    if (now.drawn && k.said) k.said();
    Array.prototype.forEach.call(now.main.querySelectorAll("[data-code]"), function (li) {
      var c = li._row || { code: li.getAttribute("data-code") }, yes = !!met(c, g), chips = li.querySelector(".cplpw-rchips"), mark = li.querySelector(".cplpw-rgot");
      li.classList.toggle("yours", yes);
      if (mark) mark.hidden = !yes;
      if (chips) chips.hidden = !yes && !li.classList.contains("chips");
    });
  }

  /* The stops. */
  function path(list, name) {
    var ol = el("ol", "cplpy-path" + (list.length < 2 ? " one" : ""));
    ol.setAttribute("aria-label", name || "The pathway"); ol.hidden = !list.length;
    list.forEach(function (s) {
      var kids = [el("i"), el("b", null, s.name), el("strong", null, s.strong), s.text ? el("span", null, s.text) : null, s.credit ? el("em", null, s.credit) : null];
      var at = el(list.length > 1 && s.to ? "button" : "div", "cplpy-at", kids);
      if (at.tagName === "BUTTON") {
        at.type = "button";
        at.addEventListener("click", function () { if (s.press) s.press(); else if (at.getAttribute("aria-current") !== "step") press(s); });
      }
      if (s.at) at.setAttribute("aria-current", "step");
      ol.appendChild(el("li", null, [at]));
    });
    return ol;
  }

  // The stop pressed keeps the keyboard's place on the page drawn after it.
  function press(s) {
    var page = now;
    now.k.open(s.to);
    if (now === page || !now.box.isConnected) return;
    var at = now.path.querySelector("[aria-current]");
    if (at && !now.box.contains(document.activeElement)) at.focus({ preventScroll: true });
  }

  /* ── The stop on screen ── */
  function paintMain() {
    var k = now.k, m = now.main, s = here();
    F.clear(m);
    function add() { Array.prototype.forEach.call(arguments, function (n) { if (n) m.appendChild(n); }); }
    if (!k.rec) { add(h2(k.award ? stopTitle(now.p, head0(k)) : k.title || head0(k)), k.failed ? big(k.failed) : reading(), k.failed && k.again ? el("p", null, [F.word("Try again", k.again)]) : null); return; }
    var h = (k.hand && k.hand.stops && k.hand.stops[now.at]) || null;
    if (now.at === "before") before(add, k, h, s);
    else if (now.at === "apprenticeship") apprenticeship(add, k, h);
    else if (now.at === "career") career(add, k, h, s);
    else if (now.at === "bachelor" && h) bachelor(add, k, h);
    else program(add, k, s);
    paintWay();
  }
  function reading() { var p = big("Reading the courses…"); p.setAttribute("role", "status"); return p; }
  function ways(list) {
    return el("ul", "cplpy-ways", list.map(function (w) { return el("li", null, [el("b", w[2] ? "fig" : null, w[0]), el("p", null, w[1])]); }));
  }
  function opening(k, words) { return words && !k.student ? el("p", "cplpy-open", [el("b", null, "An opening for the college."), " " + words]) : null; }
  function earned(codes) { return "Earns " + said(codes) + "."; }
  // One course a class earns: its number, its title and its units, from the program's own rows.
  function courseLine(rec, code) {
    var c = ((rec.display || {}).courses || {})[code] || {}, row = {};
    ((rec.record && rec.record.blocks) || []).forEach(function (b) { (b.courses || []).forEach(function (x) { if (x.code === code && !row.code) row = x; }); });
    var u = row.units != null ? row.units : c.units, t = row.title || c.title;
    return { units: Number(u) || 0, line: [el("b", null, code), t ? " " + t : "", Number(u) ? ", " + amount(u, null, "units").replace(/ (?=\S+$)/, "\u00a0") : ""] };
  }
  /* A card for each school: the class as the school calls it, and what it earns at this college. A student ticks the class
     they took: it joins the list to bring, and the way to its credit stands under it from then on. */
  function schoolCards(k, list) {
    var m = mineAt(k.rec.college);
    return el("ul", "cplpy-schools", list.map(function (s) {
      var sum = s.codes.reduce(function (n, c) { return n + courseLine(k.rec, c).units; }, 0);
      return el("li", null, [el("h4", null, s.name), el("p", "sum", "Earns " + (sum ? (s.classes.length > 1 ? "up to " : "") + amount(sum, null, "units") : many(s.codes.length, "course"))),
        el("ul", "cplpy-ticks", s.classes.map(function (c) {
          var says = el("span", null, [el("b", null, c.name)].concat(c.codes.map(function (x) { return el("small", null, courseLine(k.rec, x).line); })));
          if (!k.student) return el("li", null, [says]);
          return tickOf(k, m, c, says, s.name);
        }))]);
    }));
  }
  // A tick for what a student has; the way to its credit stands under it from then on. school: where they took the class.
  function tickOf(k, m, c, says, school) {
    var box = el("input"), go = opens(F.word("Get this credit", function () { k.openPart({ credit: true }, go); }), true), next = el("p", "cplpy-door", ["On your list. ", go]);
    box.type = "checkbox"; box.checked = !!m.creds[c.id] && (!school || !m.from[c.id] || m.from[c.id].school === school);
    next.hidden = !box.checked;
    box.addEventListener("change", function () {
      if (box.checked) { m.creds[c.id] = true; if (school) m.from[c.id] = { school: school, name: c.name }; } else { delete m.creds[c.id]; delete m.from[c.id]; }
      next.hidden = !box.checked;
      paintHave(true);
    });
    return el("li", null, [el("label", null, [box, says]), next]);
  }
  var FEW_SCHOOLS = 3;
  /* The certifications a class near the college leads to: what each earns here, then who teaches it, adult schools first.
     A school's name opens the route from its class; the last word opens every class in the state. */
  function classCards(k, list) {
    var m = mineAt(k.rec.college);
    return el("ul", "cplpy-schools", list.map(function (g) {
      var one = g.certs.length === 1 ? g.certs[0] : null, here = g.near.here, all = g.near.all;
      function earned(c) {
        var sum = c.codes.reduce(function (n, x) { return n + courseLine(k.rec, x).units; }, 0);
        return "Earns " + (sum ? (c.codes.length > 1 ? "up to " : "") + amount(sum, null, "units") : many(c.codes.length, "course")) + ": " + said(fewCodes(c.codes)) + ".";
      }
      function cert(c) {
        var says = one ? el("span", null, "I have it") : el("span", null, [el("b", null, c.name), el("small", null, earned(c))]);
        return k.student ? tickOf(k, m, c, says) : el("li", null, [says]);
      }
      function school(x) {
        var who = (x.own ? "Noncredit at " : "") + x.school, b = named(F.word(x.own ? "Noncredit at " + short(x.school) : who, function () { k.toClass(g.name, x.school); }), who + ": the route to " + g.name);
        return el("li", null, [b, el("small", null, x.names.length > 1 ? x.names[0] + " and " + many(x.names.length - 1, "more class", "more classes") : x.names[0])]);
      }
      return el("li", null, [el("h4", null, one ? g.name : num(g.certs.length) + " certifications"), one ? el("p", "sum", earned(one)) : null,
        one && !k.student ? null : el("ul", "cplpy-ticks", g.certs.map(cert)),
        el("p", "cplpy-near", "Classes nearby"), el("ul", "cplpy-near", here.slice(0, FEW_SCHOOLS).map(school)),
        el("p", "cplpy-all", [named(F.word(all > Math.min(here.length, FEW_SCHOOLS) ? "All " + num(all) + " classes" : "Colleges and classes", function () { k.toClass(g.name, ""); }), "All classes and colleges for " + g.name)])]);
    }));
  }
  function firstOf(list) { return list.length > 2 ? list[0].name + " and " + num(list.length - 1) + " more" : said(list.map(function (c) { return c.name; })); }
  function fewCodes(list) { return list.length > 4 ? list.slice(0, 3).concat(num(list.length - 3) + " more") : list; }
  function before(add, k, h, s) {
    var school = h ? [] : s.school || schoolCredit(k.rec), certs = classCredit(k), cards = h ? ways(h.ways) : school.length ? schoolCards(k, school) : null;
    add(h2("Before college"), big(h ? h.lead : !school.length ? "A certification from these classes earns credit at " + k.rec.college + "." : k.student ? "Tick the class you took. It can earn credit at " + k.rec.college + "."
      : "High school and adult school classes that earn credit here."));
    if (cards) add(cards);
    add(opening(k, h && h.opening));
    if (certs.length) add(cards ? h3("Classes that lead to a certification") : null, classCards(k, certs));
  }
  function apprenticeship(add, k, h) {
    // A person's own cards already say it. Elsewhere the committee's courses are named while they are few: the word
    // Trained by, beside the page, lists every one.
    var by = h ? [] : (k.trained || []).map(function (t) { var c = t.courses || []; return [t.a || t.s, "Credit for " + many(c.length, "course") + (c.length > FEW ? "" : ": " + said(c)) + "."]; });
    add(h2("Apprenticeship"), big(h ? h.lead : "Paid work and classes. The training earns credit at " + k.rec.college + "."));
    add(ways((h ? h.ways : []).concat(by)), opening(k, h && h.opening));
  }
  function career(add, k, h, s) {
    if (h && h.pay) {
      add(h2("Career"), big(h.lead), ways(h.pay.map(function (x) {
        return [payWords([x]), x.who + ", with about " + num(x.openings.reduce(function (a, b) { return a + b; }, 0)) + " openings a year.", true];
      })));
      return;
    }
    var c = s.careers || [];
    add(h2("Career"));
    c.forEach(function (x) { if (c.length > 1) add(h3(x.program.title + (awardShort(x.program.award) ? ", " + awardShort(x.program.award) : ""))); add(ways(x.names.map(function (n) { return [upper(n), ""]; }))); });
  }
  function mapped(k, id) { return named(F.word("Open course map", function () { k.open({ id: id }); }), "Open course map for this degree"); }
  function bachelor(add, k, h) {
    var secs = (k.bs && k.bs.sections) || [], ge = secs.filter(function (x) { return x.id === "ge-lower"; })[0], up = secs.filter(function (x) { return x.id === "upper-major"; })[0], all = (up && up.courses) || [];
    add(h2(h.title), big(h.lead));
    if (ge) add(h3("General education before the upper division"), plain(ge.courses.map(areaOf)), quiet("Exams such as CLEP can meet general education areas."));
    if (all.length) {
      var list = plain(all), word = F.word("", function () { show(!list._all); });
      var show = function (every) {
        list._all = every; word.textContent = every ? "Show the first 6 courses" : "See all " + all.length + " courses"; word.setAttribute("aria-expanded", every ? "true" : "false");
        Array.prototype.forEach.call(list.children, function (li, i) { li.hidden = !every && i > 5; });
      };
      show(false);
      add(h3("Upper-division courses"), quiet("Proposed in June 2024, not final."), list, all.length > 6 ? el("p", null, [word]) : null);
    }
    add(opening(k, h.opening), k.bs && k.bs.id ? el("p", null, [mapped(k, k.bs.id)]) : null);
  }
  // Rows without a record of their own: a general education area, a course the catalog does not print yet.
  function plain(rows) {
    return el("ul", "cplpy-cards", rows.map(function (c) {
      var li = el("li", "cplpw-rtile", [el("div", "cplpw-rtop", [el("b", "cplpw-rcode", c.code), c.units != null ? el("span", "u", amount(c.units, null, "units")) : null]), el("span", "ttl", F.slashed(c.title)),
        el("div", "cplpw-rchips", [gotMark()])]);
      li.setAttribute("data-code", c.code); li.lastChild.hidden = true;
      return li;
    }));
  }
  function gotMark() { var b = el("b", "cplpw-rgot", "You have this"); b.hidden = true; return b; }

  /* The open program: its sentence, its courses under the catalog's own headings, general education and the source. */
  function program(add, k, s) {
    var rec = k.rec, p = now.p, unit = p.unit, hand = k.hand && String(k.hand.control) === p.control ? k.hand : null, blocks = blocksOf(rec);
    now.certs = el("div", "cplpyq"); now.certList = el("div", "cplpyq-list");
    now.certs.hidden = now.certList.hidden = true;
    add(h2(stopTitle(p, head0(k))), now.beside, big(bigWords(rec, hand)), k.staff ? null : sureness(k), k.P.equivalent(rec), now.certs);
    blocks.forEach(function (x) {
      if (x.block && x.block.kind === "state_list") { add(h3(blockWords(x.block, unit)), quiet("Not matched with the catalog yet."), cards(k, x.block)); return; }
      if (x.block) { if ((x.block.courses || []).length || blocks.length < 2) add(h3(blockWords(x.block, unit)), cards(k, x.block)); else add(h3(blockWords(x.block, unit))); return; }
      var names = laneWords(x.lanes), row = el("div", "cplpy-pick", [h3(groupWords(x.group, x.lanes.length))]), box = el("div"), id = rec.college + "|" + rec.control_number + "|" + x.group;
      row.setAttribute("role", "group"); row.setAttribute("aria-label", tidy(x.group));
      var bs = names.map(function (n, i) { return F.word(n, function () { lane[id] = i; turn(); paintHave(true); }); });
      function turn() {
        var i = laneOf(rec, x.group, x.lanes), l = x.lanes[i], how = laneRule(l, unit);
        bs.forEach(function (b, j) { b.setAttribute("aria-pressed", j === i ? "true" : "false"); });
        F.clear(box);
        if (how) box.appendChild(quiet(how));
        box.appendChild(cards(k, l));
        if (now.geNote) paintGe(k);
      }
      bs.forEach(function (b) { row.appendChild(b); });
      add(row, box); turn();
    });
    if (!blocks.length) add(quiet("No courses on record yet."));
    generalEd(add, k);
    var field = p.level === "bachelor" && k.field ? k.field(p.control) : null;
    if (field) add(el("p", null, [field.map ? mapped(k, field.id) : named(F.word("See related credit", function () { k.open({ id: field.id }); }), "See related credit, in this degree’s field")]));
    add(now.certList, lowLine(k), source(k));
    folds(k).forEach(function (f) { add(f); });
    paintCerts();
  }
  // The certifications of the program on screen, drawn with it. One of their files that lands late draws them again, on the
  // courses' cards too, and only where it changed something.
  function paintCerts(late) {
    var C = window.CPL_PATHWAYS_CERTS, had = document.activeElement, t, is;
    if (!C || !now.certs || !now.main.contains(now.certs)) return;
    t = kit(); is = C.of(t);
    if (late && is === now.certsAre) return;
    now.certsAre = is; had = late && now.certs.contains(had);
    C.header(t, now.certs); C.list(t, now.certList);
    if (late) Array.prototype.forEach.call(now.main.querySelectorAll("li.cplpw-rtile"), function (li) { if (li._row) C.card(t, li, li._row.code); });
    if (had && now.certs.querySelector("button")) now.certs.querySelector("button").focus({ preventScroll: true });
  }
  function laneRule(b, unit) {
    var st = b.stated || {}, units = st.min > 0 ? amount(st.min, st.max, unit) : "";
    return b.rule === "choose_units" && b.minimum > 0 ? "Choose " + atLeast(b.minimum, st, unit) + "." : b.rule === "choose_courses" ? "Choose " + many(b.minimum || 1, "course") + (units ? ", " + units : "") + "."
      : b.rule === "recommended" ? "Recommended, not required." : units ? upper(units) + "." : "";
  }
  // A state list can run to hundreds (Citrus's Cal-GETC, 235): its first 24 show, and one press shows the rest.
  var STATE_FIRST = 24, LONG = 16;
  function cards(k, b) {
    var C = window.CPL_PATHWAYS_CERTS, t = C && kit(), all = b.courses || [], rest = b.kind === "state_list" ? all.slice(STATE_FIRST) : [];
    function card(c) { var li = k.P.tile(k.rec, c, b); li._row = c; if (C) C.card(t, li, c.code); return li; }
    var ul = el("ul", "cplpy-cards", all.slice(0, all.length - rest.length).map(card));
    if (!rest.length) return all.length > LONG && /^choose_/.test(b.rule || "") ? onPhone(ul, all.length, b.name) : ul;
    var more = F.word("All " + all.length + " courses", function () {
      rest.forEach(function (c) { ul.appendChild(card(c)); });
      var next = ul.children[STATE_FIRST].querySelector("button, a");
      more.parentNode.removeChild(more);
      if (next) next.focus({ preventScroll: true });
    });
    return el("div", null, [ul, more]);
  }
  // On a phone a long list to choose from shows its first 8 courses, with each one that earns credit or is ticked, and one
  // press shows the rest (Citrus's Cal-GETC ran 28 screens). A wider page and a printed one show it whole, and so does a
  // list whose courses are all required. The catalog's order never changes.
  function onPhone(ul, n, name) {
    var word = F.word("All " + n + " courses", function () {
      var next = Array.prototype.filter.call(ul.children, function (li) { return !li.getClientRects().length; })[0];
      ul.classList.remove("long"); ul.removeChild(last);
      next = next && next.querySelector("button, a");
      if (next) next.focus({ preventScroll: true });
    }), last = el("li", "cplpy-every", [name ? named(word, "All " + n + " courses, " + tidy(name)) : word]);
    ul.classList.add("long"); ul.appendChild(last);
    return ul;
  }
  // The other programs at this stop, as words; the one on screen is marked.
  function siblings(k, s) {
    var ps = s.programs || [];
    if (ps.length < 2 || now.at) return null;
    var row = el("div", "cplpy-pick cplpy-with", [el("span", "lab", "In this pathway")]);
    row.setAttribute("role", "group"); row.setAttribute("aria-label", s.name + " in this pathway");
    ps.forEach(function (p) {
      var on = p.control === now.p.control, same = ps.some(function (q) { return q !== p && sameTitle(q.title, p.title); });
      var words = p.title + (same ? ", " + (awardShort(p.award) || p.control) : ""), b = on || !p.to ? el("span", on ? "on" : null, words) : F.word(words, function () { press(p); });
      if (on) b.setAttribute("aria-current", "true");
      row.appendChild(b);
    });
    return row;
  }
  function generalEd(add, k) {
    var areas = geAreas(k), pr = (k.rec.record && k.rec.record.program) || {}, g = pr.ge_units || {}, name = tidy(pr.ge_pattern), p = now.p;
    now.geNote = null;
    if (areas.length) {
      add(h3("Local general education pattern"), plain(areas), (now.geNote = quiet("")));
      paintGe(k);
    } else if (p.level === "associate" && (name || g.min > 0)) {
      var both = /cal-?getc/i.test(name), own = name.replace(/\(?\s*\bcal-?getc\b\s*\)?|california general education transfer curriculum|\bor\b|pattern/gi, "").replace(/[\s(),–—-]+/g, "");
      add(h3(both && !own ? "General education pattern" : "Local general education pattern"),
        el("p", "cplpy-ge", [name ? name.replace(/calgetc/gi, "Cal-GETC") + (g.min > 0 ? ", " + amount(g.min, g.max, p.unit) : "") + "." : amount(g.min, g.max, p.unit) + "."]
          .concat(p.degMin ? " The whole degree takes " + amount(p.degMin, p.degMax, p.unit) + "." : "")));
    }
  }
  function paintGe(k) {
    var x = spare(k), h = k.hand.stops.associate || {}, on = blocksOf(k.rec).filter(function (b) { return b.group; })[0];
    now.geNote.textContent = (h.ge || "") + (x ? " The " + (on ? laneWords(on.lanes)[laneOf(k.rec, on.group, on.lanes)] + " option" : "degree") + " also takes " + amount(x, null, "elective units") + " to reach " + k.hand.total + "." : "");
  }
  /* A student reads one line under a program's sentence, and under a course's: the overall confidence, whether anything is
     still being matched, and who has the final word (Sam, 2026-12-31: "we do need to be able to indicate to students overall
     confidence and gaps notes on any programs or courses they are viewing so they consult their college catalog and
     counselors for authoritative info"). What the checks found stays the college's to read (Sam, 2026-12-30). */
  function sureness(k, code) {
    var rec = k.rec, bar = barOf(rec), url = rec.source_url || "", year = catalogOf(rec);
    var ask = F.word("counselor", function () { contact(k, ask, "counselor"); });
    return el("p", "cplpf-quiet cplpy-sure", (bar == null ? [] : [k.P.confidence(bar), ". "]).concat(unmatched(rec, code) ? "Some details are still being matched with the catalog. " : "", "Confirm with the ",
      /^https:\/\//.test(url) ? out(url, year) : year, " and a ", ask, "."));
  }
  // The findings that leave a course list open. A reader's own note, a major with no total printed and the like do not: 98 of
  // every 100 records carry one (counted 2026-12-31), and a line that is always there tells a student nothing.
  var OPEN = { "Catalog and state file differ": 1, "Check not met": 1, "Possible misread": 1 };
  function unmatched(rec, code) {
    var gaps = ((rec.display || {}).gaps || []).filter(function (g) { return OPEN[g.kind]; }), lists = blocksOf(rec).filter(function (x) { return x.block && x.block.kind === "state_list"; });
    if (rec.low) return true;
    if (!code) return gaps.length > 0 || lists.length > 0;
    var named = new RegExp("(^|[^A-Za-z0-9.])" + String(code).split(/[^A-Za-z0-9]+/).filter(Boolean).join("[^A-Za-z0-9]*") + "(?![A-Za-z0-9])", "i");
    return gaps.some(function (g) { return named.test(g.text || ""); }) || lists.some(function (x) { return (x.block.courses || []).some(function (c) { return c.code === code; }); });
  }
  // The list's own mark wins: a record filed by hand is low there while its measures read high.
  function barOf(rec) { var b = ((rec.display || {}).checks || {}).confidence_bar; return rec.low && typeof rec.low.bar === "number" ? rec.low.bar : b && typeof b.value === "number" ? b.value : null; }
  function catalogOf(rec) { return (rec.catalog_year ? rec.catalog_year.replace("-", "\u2013") + " " : "") + "catalog"; }
  // For the college: a record the list marks low says so at the foot too, with the way to its catalog check (Sam, 2026-11-28 and 2026-12-28).
  function lowLine(k) { return k.rec.low && k.staff ? el("p", "cplpf-quiet cplpy-low", [k.P.confidence(k.rec.low.bar), ". ", checkWord(), "."]) : null; }
  function checkWord() { return F.word("Catalog check", function () { var h = now.box.querySelector(".cplpy-review h3"); if (h) { h.focus(); if (h.scrollIntoView) h.scrollIntoView({ block: "start" }); } }); }
  function source(k) {
    var rec = k.rec, bar = barOf(rec), year = catalogOf(rec), says = bar != null && !rec.low && k.staff;
    return el("p", "cplpf-quiet cplpy-source", ["From the ", /^https:\/\//.test(rec.source_url || "") ? out(rec.source_url, year) : year, ", control number " + rec.control_number + ". ",
      el("span", "cplpw-rstatus", says ? "Confidence " + bar + " of 100" : ""), says ? ". " : "", k.staff ? "Confirm your plan with a counselor." : ""]);
  }
  function fold(words, body, open, toggled) {
    var d = el("details", "cplpy-fold", [el("summary", null, words), body]);
    d.open = !!open;
    if (toggled) d.addEventListener("toggle", function () { toggled(d.open); });
    return d;
  }
  function folds(k) {
    var a = [now.shares], o = k.P.outcomes(k.rec), map = k.P.termMap(k.rec), e = k.entry;
    if (o) a.push(o);
    if (map) a.push(fold("Term-by-term map", map.box, map.open, map.toggled));
    if (e && k.hand) a.push(fold("Facts and sources", facts2(e, "data")));
    return a;
  }
  function facts2(e, kind) {
    var box = el("div", "cplpy-facts");
    (e.steps || []).forEach(function (s) {
      var pts = (s.points || []).filter(function (x) { return x.s === kind; });
      if (pts.length) { box.appendChild(h3(s.title)); box.appendChild(el("ul", null, pts.map(function (x) { return el("li", null, x.t); }))); }
    });
    if (kind === "data" && (e.sources || []).length) {
      box.appendChild(h3("Sources"));
      box.appendChild(el("ul", null, e.sources.map(function (x) { return el("li", null, [x.url ? out(x.url, x.label) : x.label]); })));
    }
    return box;
  }

  /* ── Beside the courses: what a student, or the college, does next ── */
  function paintSide() {
    var k = now.k, a = now.side;
    F.clear(a);
    if (!k.rec) { a.hidden = true; return; }
    a.hidden = false;
    function add() { Array.prototype.forEach.call(arguments, function (n) { if (n) a.appendChild(n); }); }
    if (k.student) student(add, k); else college(add, k);
  }
  function words(list) { return el("p", "cplpy-words", list.filter(Boolean)); }
  function opens(b, bar) { b.setAttribute("aria-controls", bar ? "cplpw-gbar" : "cplpw-cside"); b.setAttribute("aria-expanded", "false"); return b; }
  function getCredit(k) { var go = opens(F.next("Get credit", function () { k.openPart({ credit: true }, go); }), true); return named(go, "Get credit at " + k.rec.college); }
  function student(add, k) {
    var rec = k.rec, p = now.p, any = now.creds.list.length, go;
    if (any) {
      go = getCredit(k);
      add(go);
    } else add(h3("Credit for what you know"), quiet(p.counted ? "No course here earns credit yet." : "Ask the college what your training and work can earn here."),
      words([k.others ? F.word("See programs with CPL", k.others) : null]));
    credit(add, k);
    var online, ask, to = out("https://assist.org/", "Transfer to CSU or UC");
    k.P.transfer(to, rec.college);
    online = opens(F.word("Find an online class", function () { findClass(k, online); }));
    ask = opens(F.word("Ask a counselor", function () { contact(k, ask, "counselor"); }));
    add(h3("Classes still needed"), quiet("The California Virtual Campus lists online classes."),
      words([listed(rec).length ? online : null, now.p.level === "before" || now.p.unit === "hours" ? null : to, ask, k.ask ? k.ask() : null, printWord()]));
  }
  function printWord() { return named(F.word("Print or save", function () { if (typeof window.print === "function") window.print(); }), "Print or save this page"); }
  function college(add, k) {
    var rec = k.rec, open = toAdopt(rec);
    var also = open.length && open.every(function (x) { return x.info.here; }), p = now.p, who;
    if (open.length) {
      var go = opens(F.next("Request Adopt", function () { k.openPart({ course: open[0].code, adopt: true, card: true }, go); }));
      add(go, quiet(spell(open.length) + (open.length === 1 ? " course" : " courses") + (also ? " could take another credential." : " could take a credential.")), adopts(k, open));
    } else add(h3("Credentials to adopt"), quiet("None match a course here yet."));
    credit(add, k);
    who = opens(F.word("CPL coordinator", function () { contact(k, who, "coordinator"); }));
    add(h3("The record"), quiet(!p.counted ? "Credit not counted yet." : (p.here >= p.courses ? (p.courses === 1 ? "The one course" : "All " + p.courses + (p.level === "associate" ? " major" : "") + " courses") : p.here ? p.here + " of " + p.courses + " courses" : "None of the " + p.courses + " courses")
      + (p.here === 1 || p.courses === 1 ? " has" : " have") + " credit in MAP."),
      words([checkWord(), mapWord(rec), who, k.ask ? k.ask() : null, printWord()]));
  }
  function mapWord(rec) {
    var m = rec.display.map || {};
    return /^https?:\/\//.test(m.url || "") ? out(m.url, /programmap|program-mapper|mypath\.|pm\.hartnell/i.test(m.url) ? "Program Pathways Mapper" : "Program maps") : null;
  }
  var FEW = 5;
  function some(ul, n, more, less) {   // the first few of a list, and the word that shows the rest
    var word = F.word("", function () { show(!ul._all); });
    function show(all) { ul._all = all; Array.prototype.forEach.call(ul.children, function (li, i) { li.hidden = !all && i >= n; }); word.textContent = all ? less : more; word.setAttribute("aria-expanded", all ? "true" : "false"); }
    show(false);
    return ul.children.length > n ? word : null;
  }
  // The program's courses that could take a credential another college already credits.
  function toAdopt(rec) {
    var c = rec.display.courses || {};
    return listed(rec).map(function (code) { return { code: code, info: c[code] || {} }; }).filter(function (x) { return x.info.adopt && (x.info.adopt.credentials || []).length; });
  }
  function adopts(k, open) {
    var ul = el("ul", "cplpy-creds two", open.map(function (x) {
      var a = x.info.adopt.credentials[0], b = opens(F.word(x.code, function () { k.openPart({ course: x.code, adopt: true, card: true }, b); }));
      named(b, "Request Adopt for " + x.code);
      return el("li", null, [b, el("span", null, String(a.credential).replace(/\s*(—|:)\s+/g, ", ") + ((a.colleges || []).length ? ", " + a.colleges[0] : ""))]);
    })), word = some(ul, FEW, "See all " + open.length + " courses", "Show the first " + FEW + " courses");
    return el("div", null, [ul, word ? words([word]) : null]);
  }
  function credit(add, k) {
    // A student finds a school's agreement on that school's own card, at Before college, so it is not named here again.
    var S = window.CPL_PATHWAYS_SCHOOLS, g = now.creds.groups.filter(function (x) { return !(k.student && S && S.of({ title: x.name })); }), all = now.creds.list.length, certs = k.P.certs(k.rec);
    if (all) {
      var wide = g.filter(function (x) { return x.codes.length > 1 || x.ace; }), lone = g.filter(function (x) { return wide.indexOf(x) < 0; }), fold = lone.length > Math.max(2, FEW - wide.length), more = wide.slice(FEW), rows, see;
      rows = wide.slice(0, FEW).concat(fold ? [] : lone).map(function (x) { return el("li", null, [el("b", null, x.name), el("span", null, many(x.codes.length, "course"))]); });
      if (more.length) rows.push(el("li", null, [el("b", null, more.length + " more"), el("span", null, "2 or more courses each")]));
      if (fold) rows.push(el("li", null, [el("b", null, rows.length ? lone.length + " more" : many(lone.length, "credential")), el("span", null, "1 course each")]));
      see = opens(F.word("See all " + num(all) + " credentials", function () { seeAll(k, see); }));
      add(h3("Credentials that count here"), el("ul", "cplpy-creds", rows), words([all > rows.length || fold ? see : null]));
    }
    add(certs);
  }
  function credentialRows(k, cs) {
    return el("ul", null, cs.map(function (c) {
      var b = c.exhibits.length ? opens(F.word("Get credit", function () { k.P.bar({ college: k.rec.college, what: c.name + " · " + c.codes.join(", "), exhibits: c.exhibits, opener: b, listHead: "CPL for this credential" }); }), true) : null;
      return el("li", null, [el("span", "t", c.name), el("span", "k", (c.type ? upper(c.type.toLowerCase()) + ". " : "") + earned(c.codes)), b ? named(b, "Get credit for " + c.name + ", in the bar below") : null, k.P.mapLinks(c.name, k.rec.college)]);
    }));
  }
  function seeAll(k, opener) {
    var body = el("div", "cplpw-cside-body cplpw-rhere"), one = now.creds.list.filter(function (c) { return !c.ace; }), ace = now.creds.list.filter(function (c) { return c.ace; });
    if (one.length) body.appendChild(credentialRows(k, one));
    if (ace.length) { body.appendChild(h3(MILITARY + " (" + ace.length + ")")); body.appendChild(credentialRows(k, ace)); }
    k.P.side(k.rec, "Credentials that count here", "Resize the credentials", body, opener);
  }
  function contact(k, opener, who) {
    var body = el("div", "cplpw-cside-body"), p = el("p", null, "Reading the contacts…"), role = who === "counselor" ? "CPL counselor" : "CPL coordinator";
    p.setAttribute("role", "status"); body.appendChild(p);
    k.P.side(k.rec, who === "counselor" ? "Ask a counselor" : "CPL coordinator", "Resize the contact", body, opener);
    k.P.contacts(k.rec.college).then(function (c) {
      var mail = c && (c[who] || (who === "counselor" ? c.coordinator : "")), as = c && c[who] ? role : "CPL coordinator";
      F.clear(p);
      if (!mail) { p.appendChild(document.createTextNode(c ? "No " + role + " on file at " + k.rec.college + ". Ask the counseling office." : "The contacts did not load. Close and reopen to try again.")); return; }
      var a = el("a", "cplpf-word", mail); a.href = "mailto:" + mail;
      p.appendChild(document.createTextNode(as + " at " + k.rec.college + ": ")); p.appendChild(a);
      if (who === "counselor") body.appendChild(el("p", null, "Bring this page and a record of what you have."));
    });
  }
  /* The program's courses the California Virtual Campus lists at the college, looked up one at a time on the press. */
  var LOOK = 24;
  function findClass(k, opener) {
    var rec = k.rec, g = got(k), c = rec.display.courses || {}, codes = listed(rec).filter(function (x) { return !g[x]; }), look = codes.slice(0, LOOK), body = el("div", "cplpw-cside-body cplpw-rhere"), p = el("p", null, ""), ul = el("ul"), done = 0, hits = 0;
    p.setAttribute("role", "status"); body.appendChild(p); body.appendChild(ul);
    body.appendChild(el("p", null, [out("https://cvc.edu/", "Search the California Virtual Campus")]));
    function say() { p.textContent = done < look.length ? "Checked " + done + " of " + look.length + " courses…" : (hits ? hits + " of " : "None of ") + (codes.length > LOOK || !hits ? "the " : "") + (codes.length > LOOK ? "first " : "") + look.length + " courses " + (hits === 1 ? "is" : "are") + " in the California Virtual Campus catalog at " + rec.college + ". Check there for sections this term."; }
    say();
    if (!k.P.side(rec, "Find an online class", "Resize the online classes", body, opener)) return;
    look.forEach(function (code) {
      k.P.online(rec.college, code).then(function (hit) {
        done++;
        if (hit) { hits++; ul.appendChild(el("li", null, [out(hit.href, code), el("span", "k", (c[code] || {}).title || "")])); }
        say();
      });
    });
  }

  /* ── The list of what a student has, beside the courses (above them on a phone) ── */
  var SHOWN = 8;
  function openList(by) {
    if (/^credit/.test(now.open || "")) now.k.closePart({});
    var from = by && by.nodeType ? by : now.add, k = now.k, m = mineAt(k.rec.college), body = el("div", "cplpw-cside-body"), g = now.creds.groups, page = now;
    function door(x) {
      var go = opens(F.word("Get this credit", function () { k.openPart({ credit: true }, go); }), true);
      return el("p", "cplpy-door", ["On your list. ", go, ". Bring " + BRING[x.kind] + "."]);
    }
    function tick(name, note, on, turn, more) {
      var box = el("input"), li = el("li", null, [el("label", null, [box, el("span", null, [el("b", null, name), note ? el("small", null, note) : null])])]), shown = null;
      function show() { if (shown) { li.removeChild(shown); shown = null; } if (box.checked) li.appendChild(shown = more()); }
      box.type = "checkbox"; box.checked = on;
      box.addEventListener("change", function () { turn(box.checked); show(); paintHave(true); paintGo(); });
      show();
      return li;
    }
    var ul = el("ul", "cplpy-ticks", g.map(function (x) {
      return tick(x.name, "Matches " + (x.codes.length > 1 ? x.codes.length + " courses here" : x.codes[0]), !!m.creds[x.id], function (on) { m = mineAt(k.rec.college); if (on) m.creds[x.id] = true; else delete m.creds[x.id]; }, function () { return door(x); });
    })), rest = some(ul, SHOWN, "See all " + g.length, "Show the first " + SHOWN);
    var own = el("ul", "cplpy-ticks"), sel = el("select"), courses = k.rec.display.courses || {}, areas = geAreas(k);
    sel.setAttribute("aria-label", "A course you finished at " + k.rec.college);
    function title(code) { var a = areas.filter(function (x) { return x.code === code; })[0]; return a ? a.title + ", " + code : code + ((courses[code] || {}).title ? ", " + courses[code].title : ""); }
    function options() {
      m = mineAt(k.rec.college);
      F.clear(sel); F.clear(own);
      function opt(v, t) { var o = el("option", null, t); o.value = v; return o; }
      sel.appendChild(opt("", "Choose a course you finished"));
      [["Courses in this program", listed(k.rec)], ["General education", areas.map(function (a) { return a.code; })]].forEach(function (s) {
        var cs = s[1].filter(function (c) { return !m.codes[c]; }), og = el("optgroup", null, cs.map(function (c) { return opt(c, title(c)); }));
        og.label = s[0]; if (cs.length) sel.appendChild(og);
      });
      Object.keys(m.codes).filter(function (c) { return page.rows[c]; }).forEach(function (c) {
        own.appendChild(tick(title(c), "", true, function (on) { if (!on) { delete mineAt(k.rec.college).codes[c]; options(); sel.focus(); } }, function () { return el("p", "cplpy-door", "Already on your " + short(k.rec.college) + " record."); }));
      });
    }
    var put = named(F.word("Add", function () { if (!sel.value) { sel.focus(); return; } mineAt(k.rec.college).codes[sel.value] = true; options(); paintHave(true); paintGo(); sel.focus(); }), "Add this course");
    // On the list to take along, the page itself is the list and offers both of these.
    var end = el("div", "cplpy-end"), go = getCredit(k);
    function paintGo() { var t = ticks(k); end.hidden = !!now.page || !(t.groups.length + t.codes.length); go.hidden = !t.groups.length; }
    end.appendChild(go);
    end.appendChild(words([named(F.word("Open the list", function () { k.openPart({ list: true }); }), "Open the list to print or save")]));
    options();
    [quiet("Your college decides each one."), g.length ? h3("Learning outside college") : null, g.length ? ul : null, rest ? words([rest]) : null,
      h3("A course at another college"), el("p", "cplpy-far", [el("b", "cplpy-planned", "Planned"), " Ask your college to review it."]),
      h3("A course at " + k.rec.college), own, el("div", "cplpy-put", [sel, put]), end].forEach(function (n) { if (n) body.appendChild(n); });
    paintGo();
    var aside = k.P.side(k.rec, "Add what you have", "Resize the list of what you have", body, from, { close: "Done", sub: "", closed: function () {
      if (now !== page) return;
      now.adding = false; now.list = null; now.box.classList.remove("adding"); paintHave();
    } });
    if (!aside) return;
    aside.classList.add("cplpy-adds");
    now.adding = true; now.list = body; now.box.classList.add("adding");
    now.wiped = function () { options(); Array.prototype.forEach.call(ul.querySelectorAll("input"), function (b) { if (b.checked) { b.checked = false; b.dispatchEvent(new Event("change")); } }); paintHave(true); paintGo(); };
    paintHave();
  }

  /* ── The catalog check, for the college, below the page's own part (Sam, 2026-12-30). Our own list of what a college
     has still to confirm shows to a signed-in reviewer alone. ── */
  function review(k) {
    var h = el("h3", "cplpf-h2", "Catalog check"), sec = el("section", "cplpf-box cplpy-review", [h, k.P.checks(k.rec, k.reviewer)]);
    h.tabIndex = -1;
    if (k.reviewer && k.entry && k.hand) {
      var to = facts2(k.entry, "confirm");
      if (to.firstChild) { sec.appendChild(el("h4", "cplpf-h3", "To confirm with the college")); sec.appendChild(to); }
    }
    return sec;
  }

  /* ── Sierra's line beside the page, only where it says what to do next ── */
  function line(k) {
    return k.rec && (k.part || {}).list ? "Take this page to a counselor." : "";
  }

  var W = { words: { amount: amount, block: blockWords, lanes: laneWords, group: groupWords, level: levelOf, award: awardShort, big: bigWords, stop: stopTitle, short: short, of: of, many: many, spell: spell, said: said, upper: upper, lower: lower, tidy: tidy, key: key },
    // The same line of stops for a credential's page (cpl_pathways_credential.js): each stop brings what its press does.
    route: function (list, name) { F = window.CPL_PATHWAYS_FRAME; ensureCss(); return path(list, name); },
    draw: draw, refresh: refresh, show: show, stops: stops, head: head, line: line, listed: listed, toAdopt: toAdopt, eachHere: eachHere, facts: facts, credentials: credentials, at: function () { return now ? now.at : ""; }, left: function () { return left(now.k); } };
  window.CPL_PATHWAYS_WAY = W;
})();
