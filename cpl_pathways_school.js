// cpl_pathways_school.js: the classes adult schools and college noncredit programs teach, and where each one leads (Sam,
// 2026-12-30, on One pathway, five views: "one pathway looks like the right idea").
//
// near(credential, college)   what a pathway's Before college stop lists (cpl_pathways_way.js): the schools of the college's
//                             own region that teach toward a credential, adult schools first, then the college's own
//                             noncredit classes, then its neighbors'. { all: classes statewide, here: [{ school, adult, own,
//                             names }] }, or null while the file is read and for a credential no class leads to.
// load()                      a promise of that file. It is a small one (scripts/build_pathways_classes.js), so every pathway
//                             can read it; the rows are cpl_pathways_taught.js's own.
//
// Nothing is stored or sent. Test: tests/cpl_pathways_school.test.js.
(function () {
  "use strict";
  if (window.CPL_PATHWAYS_SCHOOL) return;
  var FILE = "library/adult-ed-cpl-starting-points/classes_by_credential.json";
  var file = null, reading = null;

  function load() {
    if (!reading) reading = new Promise(function (done) { done(typeof window.fetch === "function" ? window.fetch(FILE, { cache: "no-cache" }) : null); })
      .then(function (r) { return r && r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (j) { file = j && j.classes && j.schools ? j : null; return !!file; });
    return reading;
  }
  function words(t) { return String(t || "").toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length > 1; }); }
  function near(credential, college) {
    var rows = file && Object.prototype.hasOwnProperty.call(file.classes, credential) ? file.classes[credential] : null, at = file && (file.colleges || {})[college], by = {}, out = [];
    if (!rows) return null;
    rows.forEach(function (r) {
      var s = file.schools[r[0]], x = by[r[0]];
      if (at === undefined || s[1] !== at) return;
      if (!x) out.push(x = by[r[0]] = { school: s[0], adult: !!s[2], own: s[0] === college, names: [] });
      if (x.names.indexOf(r[1]) < 0) x.names.push(r[1]);
    });
    // The class whose name says the credential comes first: Emergency Medical Technician before EMT Refresher.
    var said = words(credential);
    function fits(n) { return words(n).filter(function (w) { return said.indexOf(w) >= 0; }).length; }
    out.forEach(function (x) { x.names.sort(function (a, b) { return fits(b) - fits(a) || a.length - b.length || a.localeCompare(b); }); });
    out.sort(function (x, y) { return y.adult - x.adult || y.own - x.own || x.school.localeCompare(y.school); });
    return { all: rows.length, here: out };
  }
  window.CPL_PATHWAYS_SCHOOL = { load: load, near: near };
})();
