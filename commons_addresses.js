/* commons_addresses.js — every old Commons address with its new home in College Collections (CC).
 *
 * One table, so "old view" is defined once. scripts/cc_link_map.js and its test read it now; the router reads it in step 7
 * of docs/plans/college_collections_plan.md, when each old address starts to land on its new home. An address that the
 * router already rewrites today (#canonical-subj4, #cr-reference, #commons/ase and the rest) is not listed: it lands on a
 * live view and nothing old draws.
 *
 *   OLD    [the start of the old address, its home]. A home is an address, or a function of the parts that follow.
 *   home   (an address) -> its new home, or "" when the address is not old.
 */
(function (root) {
  "use strict";
  function jobAt(id, list) {
    var J = root && root.CPL_COMMONS_JOBS || (typeof require === "function" ? require("./commons_jobs.js") : null);
    return id && J && J.entry(id) ? J.address(id) : "#commons/lists" + (list ? "/" + list : "");
  }
  /* The front page's cards, each with the list that carries it. */
  var CARDS = { colleges: "programs", programs: "programs", "courses-data": "course_slos", subjects: "subjects", courses: "courses", cr: "crs", exhibit: "exhibits", credentials: "credentials", interconnect: "connections" };
  /* The Courses list's own filters that are a job on the Priority List. */
  var FILTERS = { seedless: "confirm", doubt: "doubt" };
  var OLD = [
    ["coci-lookup/list", function (p) { return jobAt(FILTERS[p[0]], "courses"); }],
    ["coci-lookup/courses", "#commons/lists/courses"],
    ["exhibits/list", function (p) { return jobAt(p[0] === "nosubj" ? "nosubj" : "", "exhibits"); }],
    ["commons/subjects", "#commons/lists/subjects"],
    ["commons/jobs", function (p) { return jobAt(p[0], ""); }],
    ["commons/needs-you", "#commons/lists"],
    ["commons/card", function (p) { return "#commons/lists" + (CARDS[p[0]] ? "/" + CARDS[p[0]] : ""); }]
  ];
  function home(address) {
    var a = String(address || "").replace(/^#/, "").replace(/\/+$/, "");
    for (var i = 0; i < OLD.length; i++) {
      if (a === OLD[i][0] || a.indexOf(OLD[i][0] + "/") === 0) {
        var rest = a.slice(OLD[i][0].length + 1).split("/").filter(Boolean);
        return typeof OLD[i][1] === "function" ? OLD[i][1](rest) : OLD[i][1];
      }
    }
    return "";
  }
  var api = { OLD: OLD, CARDS: CARDS, home: home };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.CPL_COMMONS_ADDRESSES = api;
})(typeof window !== "undefined" ? window : null);
