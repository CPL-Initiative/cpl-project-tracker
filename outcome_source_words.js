// The name a page prints for the system a course's outcomes were read from (course_outcomes.source_system): eLumen, PDF.
// "" where a name would tell the reader nothing (other, handover, program_page, the srweb and cams viewers), for the
// statewide outline, which the pages name in their own words (ccn_template), and for a system not listed here, so a page
// never prints our code for one. The Courses list, College Data Collection, College Program Requirements and CPL Pathways
// ask here. tests/outcome_source_words.test.js holds the four, and every committed read, to it.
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
  return { word: function (system) { return Object.prototype.hasOwnProperty.call(WORDS, system) ? WORDS[system] : ""; }, lines: lines };
});
