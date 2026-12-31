// cpl_pathways_schools.js: the school behind an exhibit, and one line for each credential (Sam, 2026-12-29: "if I'm a
// student coming from baldyview hs, its not completely clear what I'm getting credit for and what to do next. see also the
// duplicates on the cpl chip").
//
// The repeats were never repeats. EMT 405 at Chaffey College holds an agreement with each of six schools, and every one of
// them carries the same common name, Emergency Medical Responder or Emergency Medical Technician. The school stands only
// in the exhibit's own title ("Baldy View ROP - EMERGENCY MEDICAL RESPONDER 1"), so a page that prints the common name
// alone prints it again and again, and a student from Baldy View cannot find the class they took.
//
// of(exhibit): { schools: ["Baldy View ROP"], name: "Emergency Medical Responder 1" }, or null where the title names no
// school. A title that says only "High School to College Articulation" answers "High school". name is the class as the
// school calls it, "" where the title gives only the college's course.
// lines(exhibits, name, type): one line for each credential, in the order first met: { name, types, schools, exhibits }.
//
// A title can name a teacher ("(Ms. …)", "Faculty: …"). That part is never returned.
// Test: tests/cpl_pathways_schools.test.js, on every title of the kind that MAP holds.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_SCHOOLS) return;
  var CODE = "[A-Z]{2,8}[- ]?C?\\d{1,4}[A-Z]?";
  // A place that teaches before college. "HS 081" is a health science course, never a high school.
  var PLACE = /high school|\bH\.?S\.?(?![\w-]| ?\d)|\bHigh$|\bCCHS\b|adult (school|education)|\bROPS?\b|\bNOCROP\b|regional occupational|unified|joint union|school district|\bJ?UHSD\b|\bHJUHSD\b|learn 4 life|education center|fire station|career advantage/i;
  var DISTRICT = /unified|joint union|school district|UHSD\b/i;
  // The mark Moreno Valley and Norco put after a class: "(HS: RCOE)", "- HS CE(MVUSD)", "HS/CE", "HS-CNUSD". It gives the
  // district or the ROP by its letters and names no school, so the answer is High school with the letters as printed.
  var MARK = /^(.+?)[\s(-]+HS(\s*\/?\s*CE)?(?:\s*[:(-]\s*([A-Z]{1,4}(?:USD|SUD|UD|ROP|COE)))?\)?$/;
  var SPELLED = { "nocrop": "North Orange County ROP", "hjuhsd": "Hanford Joint Union High School District", "birmingham cchs": "Birmingham Community Charter High School",
    "champs high school": "CHAMPS High School", "rancho cucumonga high school": "Rancho Cucamonga High School", "ab miller high school": "A. B. Miller High School" };
  function tidy(s) { return String(s || "").replace(/[\u2010-\u2015]/g, "-").replace(/\s+/g, " ").trim(); }
  var SMALL = /^(a|an|and|at|for|in|of|on|or|the|to|with)$/, KEEP = /^(AP|CTE|EMR|EMT|II|III|IV|PLTW|ROP|TV|UC)$/;
  // Words printed in capitals read in title case; words already in both cases stay as the school wrote them.
  function cased(s) {
    if (/[a-z]/.test(s.replace(/\bvs?\b/g, ""))) return s;
    return s.split(" ").map(function (w, i) {
      var l = w.toLowerCase();
      return KEEP.test(w) || !/[A-Z]/.test(w) ? w : i && SMALL.test(l) ? l : l.replace(/(^|[-/(&])([a-z])/g, function (x, a, b) { return a + b.toUpperCase(); });
    }).join(" ");
  }
  function school(s) {
    var t = tidy(s.replace(/\([^)]*\)/g, " ").replace(/^(CTE )?at /i, "")).replace(/^[\s.,:-]+|[\s.,:-]+$/g, "");
    t = cased(t.replace(/\bH\.S\.?/gi, "HS")).replace(/\bRegional Occupational Program\b/i, "ROP").replace(/\bHS\b|\bHs\b/g, "High School").replace(/\bHigh$/, "High School");
    return SPELLED[t.toLowerCase()] || t;
  }
  // "Fontana HS  Kaiser HS" and "La Habra H.S./North Orange County ROP" name two.
  function schools(s) {
    var out = [];
    tidy(s).replace(/\bHS\s+(?=[A-Z])/g, "HS/").split(/\s*\/\s*/).forEach(function (x) { x = school(x); if (x && out.indexOf(x) < 0) out.push(x); });
    return out;
  }
  function named(s) {
    var t = tidy(s).replace(new RegExp("^" + CODE + ":?\\s+(?=\\S)"), "").replace(/\s*\(?IS\d+H?(\s*\/\s*IS\d+H?)*\)?$/i, "").replace(/\s*\((Formerly|Mr|Ms|Mrs|Dr|UC\b|\d Semesters)[^)]*\)/gi, "");
    if (/\([^)]*$/.test(t)) t = t.replace(/\s*\([^)]*$/, "");
    return cased(tidy(t).replace(/^[\s.,:-]+|[\s.,:-]+$/g, ""));
  }
  function answer(where, name) { return where.length ? { schools: where, name: named(name) } : null; }
  function of(e) {
    var t = tidy(e && (e.title || e.credential)), high = /^MAPCXH/i.test(String((e && e.exhibit) || "")), m;
    if (!t || /faculty\s*:/i.test(t)) return null;
    t = t.replace(/\s*\((Mr|Ms|Mrs|Dr)\b[^)]*\)/gi, "");
    if ((m = MARK.exec(t)) && (m[2] || m[3])) return answer(["High school" + (m[3] ? " (" + m[3] + ")" : "")], m[1]);
    if ((m = /^high school articulation\s*\(\s*([^)]+?)\s*\)\s*-?\s*(.*)$/i.exec(t))) return answer(PLACE.test(m[1]) ? schools(m[1]) : [school(m[1]) + " High School"], m[2]);
    if ((m = /^high school articulation\s*-\s*([^:]+?)\s*:\s*(.+)$/i.exec(t)) && PLACE.test(m[1])) return answer(schools(m[1]), m[2]);
    if ((m = /^high school articulation\s*-\s*(.+)$/i.exec(t))) return answer(["High school"], m[1].replace(new RegExp("^" + CODE + "\\s*-\\s*"), ""));
    if ((m = new RegExp("^" + CODE + "\\s+articulation\\s+(?:with\\s+)?(.+)$", "i").exec(t))) return answer(schools(m[1]), "");
    if ((m = /^(.+?)\s*-?\s*high school (to college )?articulati?o?n?$/i.exec(t))) return answer(["High school"], m[1]);
    if ((m = /^(.+?\b(?:regional occupational program|ROP))\s+(?!-)(\S.*)$/i.exec(t))) return answer(schools(m[1]), m[2]);
    if ((m = /^adult school\s+(\S.*)$/i.exec(t))) return answer(["Adult school"], m[1]);
    // "SCHOOL - class", a district before its school, or "class - SCHOOL".
    var parts = t.split(/\s+-\s*|\s*-\s+/).filter(Boolean), at = 0, where;
    while (at < parts.length - 1 && PLACE.test(parts[at])) at++;
    if (at) { where = parts.slice(0, at); return answer(schools(where.filter(function (p) { return !DISTRICT.test(p); })[0] || where[0]), parts.slice(at).join(" - ")); }
    if (parts.length > 1 && PLACE.test(parts[parts.length - 1])) return answer(schools(parts.pop()), parts.join(" - "));
    if ((m = new RegExp("^" + CODE + "\\s+(.+(?:high school|\\bHS))$", "i").exec(t))) return answer(schools(m[1]), "");
    if ((m = /^(.*(?:\)|I{1,3}))\s*-?\s*([A-Z][^()]*(?:high school|\bH\.?S\.?\b).*)$/.exec(t)) || (m = /^(.*\S)-([^-]*high school[^-]*)$/i.exec(t))) return answer(schools(m[2]), m[1]);
    return high ? answer(["High school"], t.replace(/\s+HS$/, "")) : null;
  }
  // "Emergency Medical Responder (EMR)" and "Emergency Medical Responder" are one credential.
  function key(n) { return String(n || "").replace(/\s*\([A-Z]{2,6}\)/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
  function lines(exhibits, name, type) {
    var by = {}, out = [];
    (exhibits || []).forEach(function (e) {
      var s = of(e), n = (e && e.credential) || (s && s.name) || name(e), k = key(n), l = by[k], t = type ? type(e) : "";
      if (!l) out.push(l = by[k] = { name: n, types: [], schools: [], exhibits: [] });
      if (n.length < l.name.length) l.name = n;
      l.exhibits.push(e);
      if (t && l.types.indexOf(t) < 0) l.types.push(t);
      if (s) s.schools.forEach(function (x) { if (l.schools.indexOf(x) < 0) l.schools.push(x); });
    });
    return out;
  }
  window.CPL_PATHWAYS_SCHOOLS = { of: of, lines: lines, key: key };
})();
