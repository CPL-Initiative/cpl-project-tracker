// The name a page prints for the system a course's outcomes were read from (course_outcomes.source_system): eLumen, PDF.
// "" where a name would tell the reader nothing (other, handover, program_page, the srweb and cams viewers), for the
// statewide outline, which the pages name in their own words (ccn_template), and for a system not listed here, so a page
// never prints our code for one. The Courses list, College Data Collection, College Program Requirements and CPL Pathways
// ask here. tests/outcome_source_words.test.js holds the four, and every committed read, to it.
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
  return { word: function (system) { return Object.prototype.hasOwnProperty.call(WORDS, system) ? WORDS[system] : ""; } };
});
