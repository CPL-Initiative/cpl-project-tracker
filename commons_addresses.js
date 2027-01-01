/* commons_addresses.js — every old Commons address with its new home in College Collections (CC), and My College's in CPL Pathways.
 *
 * One table, so "old view" is defined once. The router (tabs.js) sends a visitor on from every row that lands today, and the link map
 * (scripts/cc_link_map.js) reads every row. A row that names what it waits for still opens its old view: the work done there has no
 * place in CC yet (docs/reference/commons_views_retirement_plan.md).
 *
 *   OLD    [the start of the old address, its home, what it waits for]. A home is an address, or a function of the parts that follow
 *          and of the words after a question mark.
 *          The first row that fits decides, so a longer address comes before the one it starts with.
 *   home   (an address) -> its new home, or "" when the address is not old.
 *   lands  (an address) -> where the router sends it today, or "".
 *   waits  (an address) -> what it waits for, or "". The link map calls such an address parity_pending, and nothing in CC may name one.
 *
 * An old address stays the key of its day-over-day history (commons_front.js, kb/_build_commons_status.py).
 * Only where it lands changes, so no trend starts over.
 */
(function (root) {
  "use strict";
  /* The old front page's cards, each with the list that carries it now. */
  var CARDS = { colleges: "programs", programs: "programs", "courses-data": "course_slos", subjects: "subjects", courses: "courses", cr: "crs", exhibit: "exhibits", credentials: "credentials", interconnect: "connections" };
  /* The credit recommendation queues that are a filter of their list. */
  var QUEUES = ["todo", "suggested", "auto", "held", "done", "open", "names", "solo", "flagged"];
  /* The old Subjects page: its lists, then a college, then one code at that college. An address part keeps the encoding it came with. */
  var SUBJECTS = { all: "subjects", mq: "subjects", disagree: "local_codes", noncredit: "noncredit_titles", statewide: "subjects/job/codes", held: "subjects/job/codes", rapid: "subjects/job/codes" };
  function subjects(p) {
    var list = SUBJECTS[p[0]], at = list ? p.slice(1) : p;
    if (list && at[0] === "code") return "#commons/lists/" + (at[1] ? (p[0] === "mq" ? "subjects/" : "local_codes/under/") + at[1] : list);
    return "#commons/lists/" + (at.length ? "local_codes/at/" + at.join("/") : list || "subjects");
  }
  /* The old Exhibits list, which left the Exhibits tab on 2026-12-27. Each filter opens under its name in College Collections, or the whole
     list where College Collections has none (""). Any other word was no filter, so it is read as an exhibit title, and the title editor
     opens on it. */
  var EXHIBIT_FILTERS = { bare: "nocredit", unreviewed: "open", flagged: "flagged", low: "low", statewide: "statewide", spacing: "spacing", noissuer: "noagency", noagency: "noagency", waiting: "waiting",
    mine: "", selected: "", changed: "", suggested: "", outcomes: "", local: "", left: "" };
  function exhibits(p) {
    var list = "#commons/lists/exhibits", known = Object.prototype.hasOwnProperty.call(EXHIBIT_FILTERS, p[0]);
    if (p[0] === "cplai") return "#exhibits/cpl-ai";   /* the CPL-AI recommendations stay on the Exhibits tab */
    if (known) return list + (EXHIBIT_FILTERS[p[0]] ? "/" + EXHIBIT_FILTERS[p[0]] : "");
    return list + (p.length ? "/job/title/" + p.join("/") : "");
  }
  /* The old Common Exhibit Reference tab, view by view. Its rules of the nightly read are the Exhibits tab's Rules. */
  var REFERENCE = { held: "exhibits/titles", unc: "exhibits/titles", noiss: "exhibits/noagency", merge: "exhibits/rename", industry: "credentials" };
  function reference(p) { return p[0] === "procs" ? "#exhibits/rules" : "#commons/lists/" + (REFERENCE[p[0]] || "exhibits"); }
  /* My College, which left COBI for the college's page in CPL Pathways (Sam, 2027-01-01, step 2 of r-my-college-becomes-the-staff-homepage-sam-2027-01-01). A
     college opens as its staff read it, and with no college named the front page asks for one. Its views of a district, a region and the state
     open every college. */
  function myCollege(p) {
    if (/^(district|swp|statewide)$/.test(p[0])) return "#cpl-pathways/colleges";
    var college = p[0] === "college" ? p[1] : p[0];
    return "#cpl-pathways/" + (college ? "college/" + college + "/mine" : "mine");
  }
  var OLD = [
    ["commons/data", function (p) { return "#collect" + (p.length ? "/" + p.join("/") : ""); }],
    ["commons/card", function (p) { return "#commons/lists" + (CARDS[p[0]] ? "/" + CARDS[p[0]] : ""); }],
    /* A job opens on the list that carries it, which the page finds (boot in commons_canonical_lists.js). */
    ["commons/jobs", function (p) { return "#commons/lists/" + (p[0] ? "job/" + p[0] : "assist"); }],
    ["commons/needs-you", "#commons/lists/assist"],
    ["commons/lists/agency_issuers/nocredit", "#commons/lists/agency_issuers"],   /* the filter came out: an issuer reads In MAP or Not in MAP (ruled 2026-12-31) */
    ["commons/lists/procedures/database", "#commons/lists/slides/schema"],   /* the interactive schema is a slide (Sam, 2026-12-27) */
    ["commons/subjects", subjects],
    ["canonical-subj4", "#commons/lists/subjects"],
    ["cr-reference", function (p) { return "#commons/lists/crs" + (QUEUES.indexOf(p[0]) >= 0 ? "/" + p[0] : ""); }],
    ["unified-courses", "#commons/lists/courses"],
    ["coci-lookup/courses/common", "#commons/lists/courses"],
    ["coci-lookup/courses", "#commons/lists/courses"],
    ["coci-lookup/gather", function (p, words) { return "#commons/bar/more/gather" + words; }],
    ["coci-lookup/list/seedless", "#commons/lists/courses/job/confirm"],
    ["coci-lookup/list/doubt", "#commons/lists/courses/job/doubt"],
    ["exhibits/held", "#commons/lists/exhibits/titles"],
    ["exhibits/conflict", "#commons/lists/exhibits/titles"],
    ["exhibits/another-look", "#commons/lists/exhibits/look"],
    ["exhibits/renamed", "#commons/lists/exhibits/renamed"],
    ["exhibits/rename-batch", "#commons/lists/exhibits/rename"],
    ["exhibits/queue", "#commons/lists/exhibits"],
    ["exhibits/progress", "#commons/lists/exhibits"],
    ["exhibits/list/nosubj", "#commons/lists/exhibits/job/nosubj"],
    ["credential-reference", reference],
    ["exhibits/list", exhibits],
    ["exhibits/credentials", exhibits],
    ["college-briefing", myCollege]
  ];
  function find(address) {
    /* What follows a question mark is the view's own words (Gather), so only a home that takes them gets them. */
    var h0 = String(address || "").replace(/^#/, ""), q = h0.indexOf("?"), words = q < 0 ? "" : h0.slice(q);
    var a = (q < 0 ? h0 : h0.slice(0, q)).replace(/\/+$/, "");
    for (var i = 0; i < OLD.length; i++) {
      if (a !== OLD[i][0] && a.indexOf(OLD[i][0] + "/") !== 0) continue;
      var rest = a.slice(OLD[i][0].length + 1).split("/").filter(Boolean), h = OLD[i][1];
      return { home: typeof h === "function" ? h(rest, words) : h, waits: OLD[i][2] || "" };
    }
    return { home: "", waits: "" };
  }
  function home(address) { return find(address).home; }
  function lands(address) { var f = find(address); return f.waits ? "" : f.home; }
  function waits(address) { return find(address).waits; }
  var api = { OLD: OLD, CARDS: CARDS, home: home, lands: lands, waits: waits };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.CPL_COMMONS_ADDRESSES = api;
})(typeof window !== "undefined" ? window : null);
