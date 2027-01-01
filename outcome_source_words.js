// The name a page prints for the system a course's outcomes were read from (course_outcomes.source_system): eLumen, PDF.
// "" where a name would tell the reader nothing (other, handover, program_page, the srweb and cams viewers), for the
// statewide outline, which the pages name in their own words (ccn_template), and for a system not listed here, so a page
// never prints our code for one. The Courses list, College Data Collection, College Program Requirements and CPL Pathways
// ask here. tests/outcome_source_words.test.js holds the four, and every committed read, to it.
//
// from(row) says where the outcomes were printed, after "As printed in": a program page, a class syllabus or a list of SLOs by
// what it is, though its rows may be filed as an outline's, then an outline or a catalog page by its kind. Where the outline
// carries another code than the course (a course its college renamed, or several courses in one outline: the flag
// outline_of:HIST 2 of kb/_course_outcomes_load.py), it names that code: the course outline of record for HIST 2. A dated copy
// of a page the college has taken down says so, by the flag copy_dated_2025_06_12: ", archived copy of June 2025". An SLO
// report says its month or term, by the flag report_dated_2022_09_15 or report_dated_fall_2016, and where a course's SLOs come
// from several reports (lines_from_several_reports), the newest one's: "the college's SLO reports, the newest of fall 2016".
//
// lines(items) gives the list as those pages show it. An outline often carries its own numbers ("1. ", "SLO #2: ") or letters
// ("A. "), and the page numbers the list too, so a line read "1. 1. Assess". Where every line opens with the very number the
// page gives it, or with that place's letter, the mark stays off the page. A no-break space shows as a plain one: a line made
// of them has no place to wrap. The table keeps the college's words as filed.
(function (root, make) {
  var api = make();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.CPL_OUTCOME_SOURCE = api;
})(typeof window !== "undefined" ? window : null, function () {
  var WORDS = {
    elumen: "eLumen", elumen_public_view: "eLumen",
    courseleaf: "CourseLeaf", courseleaf_course_search: "CourseLeaf",
    curriqunet: "CurriQunet", curricunet: "CurricUNET",
    simple_syllabus: "Simple Syllabus",
    pdf: "PDF", slo_report: "PDF", slo_spreadsheet_pdf: "PDF", word: "Word document", oats_xlsx: "Excel spreadsheet"
  };
  var MARK = /^\s*(?:\(?(\d{1,2})\s*(?:[.):](?!\d)|[-\u2013](?=\s))\s*(?:C?SLO(?:\s*\([A-Z]{2,6}\))?\s*[:\-\u2013]\s*)?|(?:C?SLO|(?:student learning )?outcome|(?:course )?objective)\s*#?\s*-?\s*0?(\d{1,2})\s*[:.)\-\u2013]\s*)/i, LETTER = /^\s*\(?([a-z])[.)]\s+/i;
  function lines(items) {
    var said = items.map(function (t) { return String(t).replace(/\u00a0/g, " "); });
    function cut(mark, place) {
      var out = said.map(function (t, i) {
        var m = mark.exec(t);
        return m && place(m) === i + 1 && /[a-z]{3}/i.test(t.slice(m[0].length)) ? t.slice(m[0].length) : null;
      });
      return out.every(function (t) { return t !== null; }) ? out : null;
    }
    // One line alone may open on an initial (A. fumigatus), so letters count from two lines up.
    return cut(MARK, function (m) { return Number(m[1] || m[2]); })
      || (said.length > 1 && cut(LETTER, function (m) { return m[1].toLowerCase().charCodeAt(0) - 96; })) || said;
  }
  var PRINTED = {
    program_page: "the college's program page", simple_syllabus: "the class syllabus", slo_report: "the college's SLO report",
    slo_spreadsheet_pdf: "the college's SLO list", oats_xlsx: "the college's SLO list", ccn_template: "the statewide course outline"
  };
  var KINDS = { course_outline: "the course outline of record", catalog: "the catalog's course page" };
  function named(map, key) { return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : ""; }
  function bare(code) { return String(code || "").toUpperCase().replace(/[\s-]+/g, ""); }
  function ownCode(row) {
    var flag = ((row && row.flags) || []).filter(function (f) { return String(f).indexOf("outline_of:") === 0; })[0], code = flag ? flag.slice(11).trim() : "";
    return code && bare(code) !== bare(row.course_code) ? " for " + code : "";
  }
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function flagged(row, pattern) {
    return ((row && row.flags) || []).map(function (f) { return pattern.exec(String(f)); }).filter(Boolean)[0];
  }
  function month(row, kind) {
    var day = flagged(row, new RegExp("^" + kind + "_dated_(\\d{4})_(0[1-9]|1[0-2])_\\d{2}$"));
    return day ? MONTHS[Number(day[2]) - 1] + " " + day[1] : "";
  }
  function copied(row) { var day = month(row, "copy"); return day ? ", archived copy of " + day : ""; }
  // [what stands before the outline's own code, what stands after it]
  function printed(row, system) {
    var term = system === "slo_report" && flagged(row, /^report_dated_(spring_summer|winter|spring|summer|fall)_(\d{4})$/);
    var when = system !== "slo_report" ? "" : term ? term[1].replace("_", " and ") + " " + term[2] : month(row, "report");
    if (!when) return [named(PRINTED, system), ""];
    return flagged(row, /^lines_from_several_reports$/) ? ["the college's SLO reports", ", the newest of " + when] : [PRINTED.slo_report + " of " + when, ""];
  }
  function from(row) {
    var system = row && row.source_system, said = printed(row, system);
    return (said[0] || named(KINDS, row && row.source_kind) || (system === "handover" ? "the college's SLO list" : "the college's page"))
      + ownCode(row) + said[1] + copied(row);
  }
  return { word: function (system) { return named(WORDS, system); }, from: from, lines: lines };
});
