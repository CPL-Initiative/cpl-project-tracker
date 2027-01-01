// Which rows of course_outcomes are a course's current ones. The newer read wins by its date, never by the run number's size
// (Sam, 2026-11-30, r-cor-read-ranking-newer-read-wins-sam-2026-11-30): a 14-digit run must not outrank a later 11-digit
// one. The table keeps no read date, so a row's loaded_at stands for it; the run number breaks a tie, and a row with no
// loaded_at ranks below every row with one. kb/_outcome_read_order.py row_rank holds the same rule for the builders, and
// tests/outcome_read_order.test.js asks both for the same order.
//
// compare(a, b) is above 0 where a is the newer read. newestRun(rows) is the run number of the newest read among rows, 0 for
// none. current(rows) keeps the newest read of each kind (SLOs, objectives), each printed list once, in the order given.
//
// CPL Pathways, College Data Collection, College Program Requirements, the Courses list, the evidence of a credit request
// (library/adopt/evidence.js) and the slides' example (commons_canonical_lists.js) ask here.
(function (root, make) {
  var api = make();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.CPL_OUTCOME_ORDER = api;
})(typeof window !== "undefined" ? window : null, function () {
  /* A time as [seconds, microseconds]: the table keeps microseconds and Date.parse drops them. A time with no zone is UTC, as the
     builders read it. */
  function when(text) {
    var m = /^\s*(\d{4}-\d\d-\d\d)(?:[T ](\d\d:\d\d(?::\d\d)?)(?:\.(\d+))?\s*(Z|[+-]\d\d(?::?\d\d)?)?)?\s*$/i.exec(String(text || ""));
    if (!m) return [-Infinity, 0];
    var zone = !m[4] || /z/i.test(m[4]) ? "Z" : m[4].length === 3 ? m[4] + ":00" : m[4].replace(/^(...):?(..)$/, "$1:$2");
    var t = Date.parse(m[1] + "T" + (m[2] || "00:00") + zone);
    return isNaN(t) ? [-Infinity, 0] : [t / 1000, Number(((m[3] || "") + "000000").slice(0, 6))];
  }
  function run(row) { return Number(row && row.read_run) || 0; }
  function compare(a, b) {
    var x = when(a && a.loaded_at), y = when(b && b.loaded_at);
    return x[0] !== y[0] ? (x[0] > y[0] ? 1 : -1) : x[1] - y[1] || run(a) - run(b);
  }
  function newestRun(rows) {
    return run((rows || []).reduce(function (best, r) { return !best || compare(r, best) > 0 ? r : best; }, null));
  }
  function kindOf(row) { return row.kind || "slo"; }
  function current(rows) {
    var top = {}, seen = {};
    return (rows || []).filter(function (r) {
      var k = kindOf(r), list = k + "|" + (r.fingerprint || JSON.stringify(r.outcomes || []));
      if (!(k in top)) top[k] = newestRun(rows.filter(function (x) { return kindOf(x) === k; }));
      if (run(r) !== top[k] || seen[list]) return false;
      return (seen[list] = true);
    });
  }
  return { compare: compare, newestRun: newestRun, current: current };
});
