/* commons_canonical_lists.js — Commons Canonical Lists.
 *
 * #commons/lists and #commons/lists/<tab> open the fourteen collection lists.
 * The view stays closed until a COBI team phrase (localStorage cpl_team_pass,
 * CPL_TEAM_PHRASE) or a magic-link session (cpl_session.js / sessionStorage
 * cpl_sb) is present. It does not invent a password. Reads use
 * CPL_SESSION.authHeaders and CPL_TEAM_PHRASE.decorateHeaders, the same pair
 * the other team views use. Curate confirms stay in this page visit; nothing
 * is written to kb_curation.
 *
 * Counts on a tab are the rows that source returned. A figure that is not
 * that payload says "as of" with the read it came from. Personal reviewer
 * names and email addresses are not shown.
 */
(function () {
  "use strict";

  var REST = "https://hvuwhnbuahrtptokpqfh.supabase.co/rest/v1/";
  /* Public anon key, the same one cpl_session.js already sends. Used only when
     that helper has not loaded (a bare test). */
  var ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh2dXdobmJ1YWhydHB0b2twcWZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1NzI0ODEsImV4cCI6MjA5MTE0ODQ4MX0.p0q-93iTM0GkF2z8_q7Vvl1tsX9SFGMM-W7Wdx7WfmM";
  var PAGE = 40;
  var TABS = ["subjects", "courses", "crs", "exhibits", "credentials", "programs", "slos", "course_slos", "plos", "program_plos", "skills", "ppm", "agency_issuers", "training_agencies"];
  var SERVER = { crs: 1, programs: 1, slos: 1, course_slos: 1, plos: 1, program_plos: 1 };
  var FILTERS = { course_slos: 1, program_plos: 1 };
  var SUBJECT_COL = { courses: 1, crs: 1, exhibits: 1, programs: 1, course_slos: 1, program_plos: 1 };
  /* TOP area to a Common SUBJ, display only. TOP never decides a discipline;
     the column says so. The map is the one the approved list mock used. */
  var TOP_TO_SUBJ = {
    "0430": "BIOT", "0501": "BUSI", "0509": "BUSI", "0614": "MULT", "0702": "ITIS", "0707": "COMP",
    "0708": "ITIS", "0835": "KINE", "0936": "GRPH", "0948": "AUTO", "0953": "ARCH", "0956": "MFGT",
    "1004": "MUSI", "1105": "SPAN", "1108": "JAPN", "1208": "MEDA", "1213": "CVTE", "1230": "NRSR",
    "1250": "EMST", "1306": "CULN", "1509": "PHIL", "2105": "CRIM", "2203": "ETHS", "3007": "COSM",
    "3020": "AVIA", "4903": "HUMA", "4930": "IDST"
  };

  var META = {
    subjects: {
      label: "Subjects",
      canonical: "Yes. Every subject is curated.",
      source: "kb/discipline_canonical_subj4.json",
      where: "kb/discipline_canonical_subj4.json",
      caption: "Common SUBJ disciplines. A code is Curated when the file assigns a 4-letter Common SUBJ. Reviewed-by addresses are not shown.",
      relies: "Every common course number starts with its subject's four-letter code, so creating and renumbering common courses depends on this list. It also decides which subject a common course or a credit recommendation sits under, lines our subjects up with the state's faculty discipline list, and sets the order of work on the Commons priority list. What a Common SUBJ is: prototype/common_subj_explainer.html"
    },
    courses: {
      label: "Courses",
      codeLabel: "M-ID",
      canonical: "Yes, still being reviewed.",
      source: "unified_courses_index.js (kind Course) + live public.kb_curation cross-listed disciplines",
      where: "unified_courses_data.js, public.kb_curation",
      caption: "Common courses whose id is an M-ID (kind Course in the unified course index). Stand-alone local rows, C-IDs, and CCNs are different identities and are not mixed into this list. How to spot course IDs: CCNs start with C + 4 digits (for example, ENGL C1000), C-IDs are a subject plus a 3-digit number with no letter prefix (for example, ENGL 100), and M-IDs start with M + 4 digits (for example, HIST M1129; M9xxx for noncredit).",
      relies: "Creating and renumbering common courses, the articulations CPL Pathways suggests a college adopt, matching credit recommendations to courses, statewide counts of articulations, and attaching outcome statements to a course."
    },
    crs: {
      label: "Common CRs",
      codeLabel: "Group key",
      canonical: "Yes, the rows a reviewer confirmed.",
      source: "live public.cr_reference_decisions",
      where: "public.cr_reference_decisions",
      caption: "Confirmed credit-recommendation rows, paged from the live table. The item is the canonical text stored on the row. A C-ID and units appear when that text or the saved note carries them.",
      relies: "Matching MAP exhibits to college courses, the articulations CPL Pathways suggests a college adopt, and linking military and industry training to common courses."
    },
    exhibits: {
      label: "Exhibits",
      canonical: "Yes, the Common Exhibit Reference.",
      source: "kb/unified_titles.json",
      where: "kb/unified_titles.json",
      caption: "Canonical exhibit titles, one row per unified title, folded from the local MAP titles in kb/unified_titles.json.",
      relies: "Statewide counts of what colleges have articulated, the articulations CPL Pathways suggests a college adopt, and linking industry and military credentials to credit recommendations."
    },
    credentials: {
      label: "Credentials",
      codeLabel: "Issuer",
      canonical: "A catalog, with names as each issuer publishes them.",
      source: "kb/it_ai_credential_catalog.json",
      where: "kb/it_ai_credential_catalog.json",
      caption: "Industry credentials from the credential catalog. Issuer skill text is shown only when the catalog or library/adopt/credential_skills.json stores it. An ASE certification's sidebar lists each college: lists credit, a likely match, or no answer yet.",
      relies: "Matching a credential's skills to courses, linking credentials to MAP exhibits, the articulations CPL Pathways suggests a college adopt, and lining credentials up with workforce certifications."
    },
    programs: {
      label: "Programs",
      canonical: "Not yet. These are each college's own program titles.",
      source: "live public.coci_college_programs",
      where: "public.coci_college_programs",
      caption: "Active COCI program records, paged live. The Common subject column shows the program TOP area. A Common SUBJ in parentheses is a display hint from the TOP code, not a discipline decision.",
      relies: "Mapping a program's required courses and pathway, applying CPL credit toward a degree or certificate, attaching program outcomes, and comparing programs across colleges."
    },
    slos: {
      label: "Unique SLOs",
      canonical: "No. These are each college's own statements.",
      source: "live public.course_outcomes (kind = slo)",
      where: "public.course_outcomes",
      caption: "Course SLO statements read from public.course_outcomes where kind is slo, paged by course. As of Dec 19, 2026 the table holds 76,092 such course rows (counted in the database). A full recount on each open times out, so this page does not pretend to recount it. The same statement at two colleges can appear twice.",
      relies: "Comparing what a course teaches with what a credential covers, the evidence faculty review for CPL, and checking that course outlines are complete.",
      asOf: "76,092 course rows as of Dec 19, 2026 (database count of kind = slo). Statements are paged live.",
      asOfCount: 76092
    },
    course_slos: {
      label: "Course SLOs",
      canonical: "No. These are each college's own statements, course by course.",
      source: "live public.course_outcomes (kind = slo), one row per college and course code",
      where: "public.course_outcomes",
      caption: "Local college courses that have SLO rows, paged live. Choose a college to narrow the read. The subject filter matches the start of the local course code. Open a row to read that course's SLOs.",
      relies: "Attaching outcome statements to a course, comparing what a course teaches with what a credential covers, the evidence faculty review for CPL, and checking that course outlines are complete.",
      asOf: "76,092 course rows as of Dec 19, 2026 (database count of kind = slo)."
    },
    plos: {
      label: "Unique PLOs",
      canonical: "No. These are each college's own statements.",
      source: "live public.program_requirement_records (record.program.outcomes)",
      where: "public.program_requirement_records",
      caption: "Program outcome statements read from public.program_requirement_records. There is no Outcomes label on this list. Statements are paged with the program records that store them.",
      relies: "Lining CPL up with a program's outcomes, checking degree and certificate outcomes, and matching credential skills to programs."
    },
    program_plos: {
      label: "Program PLOs",
      canonical: "No. These are each college's own statements, program by program.",
      source: "live public.program_requirement_records joined to public.coci_college_programs for TOP code",
      where: "public.program_requirement_records, public.coci_college_programs",
      caption: "Local programs with the outcomes stored on their requirement record, paged live. College narrows the read. Subject filters by a TOP prefix when this page has one for that Common SUBJ. Open a row to read that program's PLOs.",
      relies: "Attaching outcomes to a program, lining CPL up with a program's outcomes, checking degree and certificate outcomes, and matching credential skills to programs."
    },
    skills: {
      label: "Skills",
      canonical: "No. This is each issuer's own wording.",
      source: "library/adopt/credential_skills.json",
      where: "library/adopt/credential_skills.json",
      caption: "Distinct skill lines the issuer published, from library/adopt/credential_skills.json. A line with no source text is not invented from the credential title.",
      relies: "Matching credential skills to courses, comparing industry training with college courses, and sorting skills into one shared set of terms for CPL Pathways."
    },
    ppm: {
      label: "PPM",
      codeLabel: "Entry point",
      canonical: "No separate list. COBI records each college's Program Pathways Mapper with its program sources.",
      source: "kb/status/canonical_lists_registry.json (verified Dec 18, 2026) from public.program_source_registry and kb/supabase_program_source_ppm_hosts_s444.sql",
      where: "public.program_source_registry, kb/supabase_program_source_ppm_hosts_s444.sql",
      caption: "Colleges COBI records with a Program Pathways Mapper. The entry-point link opens that college's PPM in a new tab. Membership is the verified Dec 18, 2026 fold (the member list plus Napa Valley College).",
      relies: "Mapping a program's courses and their order, and how COBI collects each college's program information."
    },
    agency_issuers: {
      label: "Agency Issuers",
      canonical: "No. Names as each issuer publishes them.",
      source: "kb/status/canonical_lists_registry.json (verified Dec 18, 2026) from kb/it_ai_credential_catalog.json and kb/credentials.json",
      where: "kb/it_ai_credential_catalog.json, kb/credentials.json",
      caption: "Distinct agency issuers from the industry credential catalog and from issuing agencies recorded on MAP exhibits. Schools, districts, ROPs, adult schools, and placeholders were left out of the verified fold.",
      relies: "Matching credentials and their skills, linking credentials to MAP exhibits, the articulations CPL Pathways suggests a college adopt, and looking up licensing boards."
    },
    training_agencies: {
      label: "Training Agencies",
      canonical: "No. Names as they appear on MAP exhibits.",
      source: "kb/status/canonical_lists_registry.json (verified Dec 18, 2026) from kb/credentials.json, credential_reference_data.js, and public.chatbox_credentials",
      where: "kb/credentials.json, credential_reference_data.js, public.chatbox_credentials",
      caption: "Distinct training agency names recorded on MAP exhibits. COBI has no training-agency table. The names include high schools, districts, ROPs, apprenticeship sponsors, academies, and a few placeholders.",
      relies: "Telling the agency that issues a credential apart from the one that trains for it, articulating apprenticeships and academies, and credit by exam with high schools and ROPs."
    }
  };

  var GLOSSARY = [
    { re: "cross-listed disciplines|cross-listing|cross-listed|secondary subjects|secondary subject", def: "Additional disciplines that also teach this common course or credit recommendation at some colleges, kept beside the primary subject so no department loses coverage." },
    { re: "\\bsplit\\b", def: "Held back from merging into one common course or credit recommendation because colleges teach different content under a similar title." },
    { re: "CPL Pathways Adopt", def: "The COBI view that shows a college which articulated credentials and courses it already offers locally and can adopt for credit for prior learning." },
    { re: "Common SUBJ|Common subject", def: "COBI's 4-letter subject code for a discipline (for example, HIST). An M-ID's prefix matches its primary Common SUBJ." },
    { re: "Common CRs|Common CR", def: "Common credit recommendation: a canonical statement of college credit for military, industry, or exam learning." },
    { re: "Auditor score", def: "An automated 0.00 to 1.00 score of how cleanly local courses sit inside a common course. This list shows a score only when a source row carries one." },
    { re: "Proposed title", def: "A draft canonical title for an item that is not curated yet. Review, edit, or confirm it in the Curate panel. Nothing is written from this page." },
    { re: "TOP codes|TOP code|TOP category|TOP area", def: "Taxonomy of Programs: the California Community Colleges' classification code for courses and programs. It is informational and never decides a discipline." },
    { re: "Batch-1", def: "The first cohort of common courses reviewed ahead of an M-ID Remint." },
    { re: "M-IDs|M-ID", def: "A MAP common course id (for example, HIST M1129). It starts with M and four digits. M9xxx is noncredit." },
    { re: "CCNs|CCN", def: "Common Course Numbering. Spot a CCN by C and four digits (for example, ENGL C1000)." },
    { re: "C-IDs|C-ID", def: "Course Identification Numbering System. Spot a C-ID by a subject code plus a 3-digit number with no C or M prefix (for example, ENGL 100)." },
    { re: "Remint|remint", def: "The process for minting, rekeying, or splitting M-IDs after discipline confirmations and quality checks." },
    { re: "\\bCOCI\\b", def: "Chancellor's Office Curriculum Inventory: the official statewide database of active California community college courses and programs." },
    { re: "\\bMAP\\b", def: "Mapping Articulated Pathways, the statewide platform for articulating military, industry, and exam learning into community college credit." },
    { re: "\\bMQ\\b", def: "Minimum Qualifications: the official list of academic and vocational disciplines used for faculty hiring and subject boundaries." },
    { re: "\\bSLOs\\b|\\bSLO\\b", def: "Student learning outcomes: course-level statements of what a student can demonstrate after completing a course." },
    { re: "\\bPLOs\\b|\\bPLO\\b", def: "Program learning outcomes: statements of what a graduate can do after completing a degree or certificate." },
    { re: "\\bCOR\\b", def: "Course outline of record: a college's official document for a course, including content, units, and student learning outcomes." },
    { re: "\\bCTID\\b", def: "Credential Transparency Identifier: a unique id for a credential in the Credential Engine Registry." },
    { re: "\\bPPM\\b", def: "Program Pathways Mapper: the California Community Colleges visual map of term-by-term course sequences." }
  ];
  var GLOSSARY_RE = new RegExp("(" + GLOSSARY.map(function (g) { return g.re; }).join("|") + ")", "g");

  var state = {
    tab: "subjects",
    query: "",
    statusFilter: "all",
    wrap: false,
    sortCol: null,
    sortDir: 1,
    college: "all",
    subject: "all",
    visible: PAGE,
    picked: {},
    curateOpen: false,
    curated: {},
    held: {},
    msg: {},
    busy: {},
    editing: null,
    editingNote: null,
    draft: "",
    draftNote: "",
    assist: null,
    widths: { item: null, subject: null, proposed: null, side: 420 },
    hidden: {},
    bags: {},
    colleges: null,
    subjCodes: null,
    openCred: "",
    ase: null,
    aseShow: "all",
    tip: null,
    host: null,
    noted: null
  };

  function session() {
    var magic = null, phrase = null;
    try {
      if (window.CPL_SESSION && typeof CPL_SESSION.get === "function") magic = CPL_SESSION.get();
    } catch (e) { magic = null; }
    if (!magic) {
      try {
        var s = JSON.parse(sessionStorage.getItem("cpl_sb") || "null");
        if (s && typeof s.access_token === "string" && s.access_token.split(".").length === 3 && s.access_token.length > 40) magic = s;
      } catch (e2) { magic = null; }
    }
    try {
      if (window.CPL_TEAM_PHRASE && typeof CPL_TEAM_PHRASE.session === "function") phrase = CPL_TEAM_PHRASE.session();
    } catch (e3) { phrase = null; }
    if (!phrase) {
      try {
        var p = localStorage.getItem("cpl_team_pass");
        if (p) phrase = { teamPass: p, email: "(team)" };
      } catch (e4) { phrase = null; }
    }
    if (!magic && !phrase) return null;
    return { magic: magic, phrase: phrase };
  }

  function headers(extra) {
    var h;
    if (window.CPL_SESSION && typeof CPL_SESSION.authHeaders === "function") h = CPL_SESSION.authHeaders(extra || {});
    else {
      var tok = (session() && session().magic && session().magic.access_token) || ANON;
      h = { apikey: ANON, Authorization: "Bearer " + tok };
      if (extra) Object.keys(extra).forEach(function (k) { h[k] = extra[k]; });
    }
    if (window.CPL_TEAM_PHRASE && typeof CPL_TEAM_PHRASE.decorateHeaders === "function") {
      CPL_TEAM_PHRASE.decorateHeaders(h, CPL_TEAM_PHRASE.session ? CPL_TEAM_PHRASE.session() : null);
    } else if (session() && session().phrase && session().phrase.teamPass) h["x-team-pass"] = session().phrase.teamPass;
    return h;
  }

  function readBody(r) {
    if (r.text) return r.text().then(function (t) {
      if (!t) return [];
      try { return JSON.parse(t); } catch (e) { return t; }
    });
    if (r.json) return r.json();
    return Promise.resolve([]);
  }
  function totalOf(r) {
    var cr = "";
    try { cr = r.headers && r.headers.get ? (r.headers.get("content-range") || r.headers.get("Content-Range") || "") : ""; } catch (e) { cr = ""; }
    var m = /\/(\d+)\s*$/.exec(cr);
    return m ? +m[1] : null;
  }
  function getJSON(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url + " (" + r.status + ")");
      return readBody(r);
    });
  }
  function fetchText(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url + " (" + r.status + ")");
      if (r.text) return r.text().then(function (t) {
        if (t) return t;
        return readBody(r).then(function (j) { return typeof j === "string" ? j : JSON.stringify(j); });
      });
      return readBody(r).then(function (j) { return typeof j === "string" ? j : JSON.stringify(j); });
    });
  }
  function restGet(path, opts) {
    opts = opts || {};
    var h = headers();
    if (opts.count) h.Prefer = "count=exact";
    if (opts.range) h.Range = opts.range;
    return fetch(REST + path, { headers: h }).then(function (r) {
      return readBody(r).then(function (body) {
        if (!r.ok) {
          var msg = body && body.message ? body.message : ("The read failed (" + r.status + ")");
          var err = new Error(msg);
          err.status = r.status;
          throw err;
        }
        return { rows: Array.isArray(body) ? body : [], total: totalOf(r) };
      });
    });
  }

  function esc(s) { return String(s == null ? "" : s); }
  function cleanDetail(s) {
    return esc(s)
      .replace(/Confirmed by Sam/gi, "Confirmed by reviewer")
      .replace(/Sam Lee\s+(bulk|batch)\s+confirm/gi, "Reviewer $1 confirm")
      .replace(/Sam Lee\s+ruling/gi, "Reviewer ruling")
      .replace(/Sam Lee/gi, "Reviewer")
      .replace(/\bby Sam\b/gi, "by reviewer")
      .replace(/Settled,\s*confirmed by a person/gi, "Confirmed by reviewer")
      .replace(/Settled,\s*on the authority rule/gi, "On the authority rule")
      .replace(/\bSettled\b/gi, "Curated")
      .replace(/[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}/gi, "Reviewer");
  }
  function baseStatus(raw) {
    var s = esc(raw).trim();
    if (/^Settled\b/.test(s) || s === "Confirmed by reviewer" || s === "Confirmed by Sam" ||
        s === "Batch-1 confirmed" || s === "Discipline confirmed" || s === "Reviewed by a person" ||
        s === "AI-checked" || s === "Stamped by a procedure" || s === "In MAP, articulated") return "Curated";
    return "Not curated";
  }
  function alphaKey(s) { return esc(s).trim().replace(/^[^0-9A-Za-z]+/, "").toLowerCase(); }
  function syntheticTitle(tab, row) {
    var raw = esc(row.title).trim();
    var cleaned = raw
      .replace(/^\d+\s*[-.)]\s*/, "")
      .replace(/\s+/g, " ")
      .replace(/\s*…$/, "")
      .trim();
    if (cleaned.length) cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    if (cleaned.length > 82) cleaned = cleaned.slice(0, 79).replace(/\s+\S*$/, "") + "…";
    return cleaned;
  }
  function rowKey(tab, row) { return tab + "|" + esc(row.title) + "|" + esc(row.code); }
  function rowStatus(tab, row) { return state.curated[rowKey(tab, row)] ? "Curated" : baseStatus(row.statusRaw); }
  function rowProposed(tab, row) { return rowStatus(tab, row) === "Curated" ? "" : syntheticTitle(tab, row); }
  function rowTitle(tab, row) { return state.curated[rowKey(tab, row)] || esc(row.title); }

  /* ── Durable saves (Commons views retirement plan, P0.3) ──────────────────────────────────────────────────
     Subjects and CRs save through CPL_COMMONS_SAVE (commons_save.js), the one writer. Each tab's adapter turns a
     press into rows and never fetches. The shapes are the legacy writers' own, so the daily builds fold them
     unchanged: Subjects is CSR's _CANON_SUBJ4::<discipline> canonical_subj4 (canonical_subj4.js), CRs is the
     cr_reference_decisions row (cr_reference.js saveDecision). A Hold is a list_hold save under the tab's key.
     Wave 2 PR 7: the Subjects adapter also writes CSR's note field, canonical_subj4_notes, under the same key.
     validated_at and validated_by stay on the row for read-back; the validate control left CSR on Sheet 99.
     The other tabs keep their in-page marks until their own retirement PR gives them an adapter. */
  var SUBJ4_RE = /^[A-Z]{4}$/;
  function otherOwners(code, discipline) {
    var rows = (state.bags && state.bags.subjects && state.bags.subjects.rows) || [];
    return rows.filter(function (r) { return esc(r.title) !== discipline && esc(r.code) === code; }).map(function (r) { return esc(r.title); });
  }
  function canonCollision(row, code) {
    if (!code) return "";
    var own = otherOwners(code, esc(row.title));
    if (!own.length) return "";
    if (typeof window.confirm === "function" && window.confirm(
      code + " is already the Common SUBJ of " + own.join(" + ") +
      ".\n\nTwo disciplines sharing one code will collide at the SUBJ4 fold re-mint. " +
      "Save anyway (e.g. an intentional convergence)?") === false) return "declined";
    return "";
  }
  var ADAPTERS = {
    subjects: {
      key: function (row) { return "_CANON_SUBJ4::" + esc(row.title); },
      confirm: function (row) {
        var code = esc(row.code).trim();
        if (!SUBJ4_RE.test(code)) return { error: "This discipline has no common subject code to confirm. Use Edit to file one." };
        return { put: [{ course_id: ADAPTERS.subjects.key(row), field: "canonical_subj4", value: code }], shown: code };
      },
      edit: function (row, text) {
        var code = esc(text).trim().toUpperCase();
        if (!SUBJ4_RE.test(code)) return { error: "A common subject code is four capital letters, like ENGL." };
        return { put: [{ course_id: ADAPTERS.subjects.key(row), field: "canonical_subj4", value: code }], shown: code };
      },
      note: function (row, text) {
        return { put: [{ course_id: ADAPTERS.subjects.key(row), field: "canonical_subj4_notes", value: String(text == null ? "" : text) }], shown: String(text == null ? "" : text) };
      },
      hold: function (row, note) { return { put: [saver().holdRow(ADAPTERS.subjects.key(row), note)] }; },
      read: function () { return readCuration("_CANON_SUBJ4::", ["canonical_subj4", "canonical_subj4_notes", "validated_at", "validated_by", "list_hold"]); },
      editLabel: "Common subject code",
      editValue: function (row) { return esc(row.code); }
    },
    crs: {
      key: function (row) { return esc(row.code); },
      holdKey: function (row) { return "_CR_LIST::" + esc(row.code); },
      confirm: function (row) {
        if (!esc(row.code)) return { error: "This row has no group key to save under." };
        return { decide: [{ group_key: esc(row.code), decision: "confirmed", canonical: esc(row.title) }], shown: esc(row.title) };
      },
      edit: function (row, text) {
        var t = esc(text).trim();
        if (!t) return { error: "Type the canonical text first." };
        if (!esc(row.code)) return { error: "This row has no group key to save under." };
        return { decide: [{ group_key: esc(row.code), decision: "confirmed", canonical: t }], shown: t };
      },
      hold: function (row, note) { return { put: [saver().holdRow(ADAPTERS.crs.holdKey(row), note)] }; },
      read: function () { return readCuration("_CR_LIST::", ["list_hold"]); },
      editLabel: "Canonical text",
      editValue: function (row) { return syntheticTitle("crs", row) || esc(row.title); }
    }
  };
  function saver() { return window.CPL_COMMONS_SAVE || null; }
  function adapterFor(tab) {
    var a = ADAPTERS[tab], S = saver();
    if (!a || !S) return null;
    if (!a._checked) { S.adapter(a); a._checked = true; }
    return a;
  }
  function loadSaver() {
    if (saver()) return Promise.resolve(saver());
    return new Promise(function (res) {
      function done() { res(saver()); }
      if (window.CPL_TABS && CPL_TABS.loadScript) { CPL_TABS.loadScript("commons_save.js", "CPL_COMMONS_SAVE", done); return; }
      var sc = document.createElement("script");
      sc.src = courseAsset("commons_save.js");
      sc.onload = done; sc.onerror = done;
      document.head.appendChild(sc);
    });
  }
  /* Live saves under one key prefix, Range-paginated (Rule 10 b). reviewer_label, never reviewer_email: the anon
     key cannot read the email (tests/kb_curation_no_anon_email.test.js). */
  function readCuration(prefix, fields) {
    var out = [], size = 1000;
    function page(from) {
      var q = "kb_curation?select=course_id,field,value,reviewed_at,reviewer_label&course_id=like." + encodeURIComponent(prefix) + "*" +
        "&field=in.(" + fields.join(",") + ")&order=course_id,field";
      return restGet(q, { range: from + "-" + (from + size - 1) }).then(function (res) {
        var rows = res.rows || [];
        out = out.concat(rows);
        return rows.length === size ? page(from + size) : out;
      });
    }
    return page(0);
  }
  function holdNote(v) {
    var o = v;
    if (typeof v === "string") { try { o = JSON.parse(v); } catch (e) { o = { note: v }; } }
    return o && typeof o === "object" ? (o.note || "held") : "held";
  }
  /* Person-settled read-back: the live saves decide Curated and Held, whatever the baked file says. A person's
     save outranks any machine row (CPL_COMMONS_SAVE.settled). */
  function applyLive(tab, rows) {
    var a = ADAPTERS[tab], S = saver();
    if (!a || !S || !rows) return Promise.resolve(rows);
    var saves = {};
    return a.read().then(function (live) {
      (live || []).forEach(function (r) { var k = r.course_id + "|" + r.field; (saves[k] = saves[k] || []).push(r); });
      rows.forEach(function (row) {
        var rk = rowKey(tab, row);
        var hk = (a.holdKey ? a.holdKey(row) : a.key(row)) + "|list_hold";
        var hold = S.settled(saves[hk] || []);
        if (hold && String(hold.row.value || "") !== "") state.held[rk] = holdNote(hold.row.value);
        if (tab === "subjects") {
          var won = S.settled(saves[a.key(row) + "|canonical_subj4"] || []);
          if (won && won.person && SUBJ4_RE.test(esc(won.row.value))) {
            row.code = row.primary = esc(won.row.value);
            row.statusRaw = "Settled, confirmed by a person";
          }
          var noted = S.settled(saves[a.key(row) + "|canonical_subj4_notes"] || []);
          if (noted && noted.row && noted.row.value != null) row.note = String(noted.row.value);
        }
      });
      return rows;
    }, function () { return rows; });
  }
  function fmt(n) {
    if (n == null || n === "") return "";
    var x = Number(n);
    if (!isFinite(x)) return esc(n);
    return String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function entryLabel(url) {
    var m = /^https?:\/\/([^/?#]+)([^?#]*)/i.exec(url || "");
    if (!m) return url || "";
    return m[1].replace(/^www\./i, "") + (m[2] || "").replace(/\/+$/, "");
  }
  function subjOfTop(code) {
    var four = esc(code).slice(0, 4);
    return TOP_TO_SUBJ[four] || "";
  }
  function commonSubject(tab, row) {
    if (tab === "courses") {
      var primary = esc(row.primary);
      var sec = esc(row.secondary);
      return primary ? (sec ? primary + " (+ " + sec + ")" : primary) : "—";
    }
    if (tab === "crs") {
      var p = esc(row.primary), s = esc(row.secondary);
      return p ? (s ? p + " (+ " + s + ")" : p) : "—";
    }
    if (tab === "exhibits") return esc(row.primary) || "—";
    if (tab === "programs" || tab === "program_plos") {
      var top = esc(row.topTitle || row.subject);
      var hint = subjOfTop(row.topCode || "");
      if (top && hint) return top + " (" + hint + ")";
      return top || hint || "—";
    }
    if (tab === "course_slos") return esc(row.subject) || "—";
    return "";
  }
  function lookupGlossary(word) {
    var i;
    for (i = 0; i < GLOSSARY.length; i++) {
      if (new RegExp("^(?:" + GLOSSARY[i].re + ")$").test(word)) return GLOSSARY[i].def;
    }
    return null;
  }

  function field(label, value) {
    var v = cleanDetail(value);
    if (!esc(v).trim()) return null;
    return { label: label, value: v };
  }
  function fieldsOf(pairs) {
    return pairs.map(function (p) { return field(p[0], p[1]); }).filter(Boolean);
  }
  function fromArrays(pack) {
    var L = pack.L || [];
    return (pack.R || []).map(function (r) {
      var f = [];
      var i;
      for (i = 0; i < L.length; i++) {
        var v = r[5 + i];
        if (v == null || v === "") continue;
        if (L[i] === "Entry-point link") continue;
        f.push({ label: L[i], value: cleanDetail(v) });
      }
      var code = r[2] == null ? "" : String(r[2]);
      return {
        title: r[0] == null ? "" : String(r[0]),
        statusRaw: r[1] == null ? "" : String(r[1]),
        code: code,
        also: r[3] == null ? "" : String(r[3]),
        primary: r[4] == null ? "" : String(r[4]),
        secondary: r[3] == null ? "" : String(r[3]),
        entryUrl: /^https?:/i.test(code) ? code : "",
        fields: f
      };
    });
  }

  function loadSubjects() {
    return Promise.all([
      getJSON("kb/discipline_canonical_subj4.json"),
      getJSON("kb/reference/subject_synthesized_drafts.json").catch(function () { return {}; }),
      getJSON("kb/top_cip_map.json").catch(function () { return {}; }),
      getJSON("kb/reference/cip_families_2020.json").catch(function () { return {}; }),
      fetchText("unified_courses_index.js").catch(function () { return ""; })
    ]).then(function (three) {
      var cipFam = (three[3] && three[3].families) || {};
      // Common courses by subject prefix and kind: C-IDs, CCNs and M-IDs (Sam, 2026-12-19).
      var byPrefix = {};
      try {
        var t = String(three[4] || ""), at = t.indexOf("[");
        if (at >= 0) JSON.parse(t.slice(at).replace(/;\s*$/, "")).forEach(function (r) {
          if (!r || !r[0]) return;
          var kind = r[3] === "Course" ? "mid" : r[3] === "C-ID" ? "cid" : r[3] === "CCN-ID" ? "ccn" : "";
          if (!kind) return;
          var pre = String(r[0]).split(/\s+/)[0];
          byPrefix[pre] = byPrefix[pre] || { mid: 0, cid: 0, ccn: 0 };
          byPrefix[pre][kind] += 1;
        });
      } catch (e) { byPrefix = {}; }
      var j = three[0] || {};
      var drafts = (three[1] && three[1].subjects) || {};
      var cipMap = (three[2] && three[2].map) || {};
      var discs = j.disciplines || {};
      state.subjCodes = Object.keys(discs).map(function (name) { return discs[name].canonical_subj4; }).filter(Boolean);
      state.subjCodes = state.subjCodes.filter(function (c, i) { return state.subjCodes.indexOf(c) === i; }).sort();
      var codeCount = {};
      Object.keys(discs).forEach(function (name) {
        var c = esc((discs[name] || {}).canonical_subj4);
        if (c) codeCount[c] = (codeCount[c] || 0) + 1;
      });
      var rows = Object.keys(discs).map(function (name) {
        var d = discs[name] || {};
        var who = esc(d.reviewed_by);
        var person = who && !/@bot\b/i.test(who) && !/^csr-/i.test(who);
        /* A code two disciplines share is not settled: Curate still has to confirm or change it, and Confirm
           as it stands then asks before the write (COBIx, #5249). Production held 0 shared codes on 2026-12-21. */
        var shared = d.canonical_subj4 && codeCount[d.canonical_subj4] > 1;
        var raw = (!d.canonical_subj4 || shared) ? "Needs review" : (person ? "Settled, confirmed by a person" : "Settled, on the authority rule");
        var dr = drafts[name] || {};
        var top6 = d.top_modal_6digit || "";
        var cip = top6 && cipMap[top6] ? cipMap[top6] : null;
        var prefixes = [d.canonical_subj4].concat(d.cid_subject_codes || [], d.ccn_subject_code ? [d.ccn_subject_code] : []).filter(Boolean);
        var cc = { mid: 0, cid: 0, ccn: 0 };
        prefixes.filter(function (x, i) { return prefixes.indexOf(x) === i; }).forEach(function (x) {
          var c = byPrefix[x]; if (!c) return; cc.mid += c.mid; cc.cid += c.cid; cc.ccn += c.ccn;
        });
        var ccTotal = cc.mid + cc.cid + cc.ccn;
        var ccText = Object.keys(byPrefix).length ? fmt(ccTotal) + ": " + fmt(cc.cid) + " C-ID" + (cc.cid === 1 ? "" : "s") + ", " + fmt(cc.ccn) + " CCN" + (cc.ccn === 1 ? "" : "s") + ", " + fmt(cc.mid) + " M-ID" + (cc.mid === 1 ? "" : "s") : (d.total_mids != null ? fmt(d.total_mids) + " M-IDs" : "");
        var fam = cip ? String(cip.cip).slice(0, 2) : "";
        var variants = d.local_subject_variants || {};
        var vk = Object.keys(variants).sort(function (a, b) { return variants[b] - variants[a]; });
        var basis = [];
        basis.push(name + " is a discipline on the state's Minimum Qualifications list for faculty (the MQ disciplines). Each MQ discipline gets one common subject code.");
        if (d.canonical_subj4) basis.push("Code " + d.canonical_subj4 + ": " + (d.basis_words || "chosen by the Common Subjects Reference") + ".");
        basis.push((d.cid_subject_codes || []).length || d.ccn_subject_code
          ? "Statewide codes that name this discipline's courses: " + [(d.cid_subject_codes || []).length ? "C-ID " + d.cid_subject_codes.join(", ") : "", d.ccn_subject_code ? "CCN " + d.ccn_subject_code : ""].filter(Boolean).join("; ") + "."
          : "No C-ID or CCN subject code is recorded for this discipline yet.");
        if (vk.length) basis.push("Subject codes colleges put on these courses, with the number of courses: " + vk.slice(0, 6).map(function (k) { return k + " " + fmt(variants[k]); }).join(", ") + (vk.length > 6 ? ", and " + fmt(vk.length - 6) + " more" : "") + ".");
        if (top6) basis.push("The TOP code most of its courses carry is " + top6 + (d.top_modal_title ? " " + d.top_modal_title : "") + ". TOP and CIP are labels here; neither decides the subject.");
        if (d.reviewed_at) basis.push((person ? "Confirmed one by one by a person on " : "Accepted in a reviewed batch on ") + d.reviewed_at.slice(0, 10) + ".");
        var narrative = { noSlos: true };
        if (dr.description) { narrative.description = dr.description; narrative.descriptionSource = "Synthesized draft. " + (dr.description_from || ""); }
        if (dr.plos && dr.plos.length) narrative.plos = dr.plos.map(function (t, i) { return { text: t, source: i === dr.plos.length - 1 ? "Synthesized draft. " + (dr.plos_from || "") : "" }; });
        if (dr.skills && dr.skills.length) narrative.skills = [{ text: dr.skills.join(" · "), source: "Synthesized draft. " + (dr.skills_from || "") }];
        return {
          title: name,
          statusRaw: raw,
          code: d.canonical_subj4 || "",
          primary: d.canonical_subj4 || "",
          note: d._notes || "",
          secondary: "",
          noSlos: true,
          narrative: narrative,
          basis: basis,
          fields: fieldsOf([
            ["Common SUBJ code", d.canonical_subj4 || ""],
            ["Code owner", "Common Subjects Reference"],
            ["Reviewed on", (d.reviewed_at || "").slice(0, 10)],
            ["Common courses", ccText],
            ["Local subject codes seen", d.local_subject_total != null ? fmt(d.local_subject_total) : ""],
            ["CIP sector", fam ? fam + (cipFam[fam] ? " " + cipFam[fam] : "") : ""],
            ["CIP code", cip ? cip.cip + " " + cip.title + " (the CIP code most programs with this TOP code carry: " + Math.round((cip.share || 0) * 100) + "% of " + fmt(cip.programs || 0) + ")" : ""],
            ["TOP code", top6 ? top6 + (d.top_modal_title ? " " + d.top_modal_title : "") : ""],
            ["TOP category", d.top_category_title ? (d.top_category_2digit ? d.top_category_2digit + " " : "") + d.top_category_title : ""],
            ["C-ID subject codes", (d.cid_subject_codes || []).join(", ")]
          ])
        };
      });
      return { rows: rows, total: rows.length };
    });
  }

  function courseRow(r) {
    var id = esc(r[0]);
    var prefix = id.split(/\s+/)[0] || "";
    return {
      title: r[1] || id,
      statusRaw: "Needs review",
      code: id,
      primary: /^[A-Z]{2,4}$/.test(prefix) ? prefix : "",
      secondary: "",
      fields: fieldsOf([
        ["M-ID", id],
        ["How to read this id", "M-ID: it starts with M and four digits."],
        ["Units", r[4] == null ? "" : String(r[4])],
        ["Local subject codes on this course", r[2] || ""],
        ["Index kind", "Course"]
      ])
    };
  }
  function parseCourseIndex(text) {
    var i = String(text).indexOf("[");
    if (i < 0) return [];
    var data = JSON.parse(String(text).slice(i).replace(/;\s*$/, ""));
    return data.filter(function (r) { return r && r[3] === "Course"; }).map(courseRow);
  }
  /* Course files come through COBI's own loader so a deploy's stamp (CPL_TABS.assetUrl,
   * scripts/stamp_asset_versions.py) keeps a cached copy from outliving a deploy. This view
   * loads them itself and never waits on another tab to have loaded them (retirement plan P0.1). */
  function courseAsset(src) {
    try { if (window.CPL_TABS && CPL_TABS.assetUrl) return CPL_TABS.assetUrl(src); } catch (e) { /* fail open */ }
    return src;
  }
  var detailsWaiters = null;
  function loadCourseDetails(cb) {
    if (window.CPL_UC_DETAILS) { cb(); return; }
    if (detailsWaiters) { detailsWaiters.push(cb); return; }
    detailsWaiters = [cb];
    function done() {
      var list = detailsWaiters || [];
      detailsWaiters = null;
      if (!window.CPL_UC_DETAILS) window.CPL_UC_DETAILS = {};
      list.forEach(function (f) { try { f(); } catch (e) { /* one waiter never blocks the rest */ } });
    }
    if (window.CPL_TABS && CPL_TABS.loadScript) { CPL_TABS.loadScript("unified_courses_details.js", "CPL_UC_DETAILS", done); return; }
    var s = document.createElement("script");
    s.src = courseAsset("unified_courses_details.js");
    s.onload = done; s.onerror = done;
    document.head.appendChild(s);
  }
  function loadCourses() {
    return fetchText(courseAsset("unified_courses_index.js")).then(function (text) {
      var rows = parseCourseIndex(text);
      return { rows: rows, total: rows.length };
    });
  }
  function enrichCourses(rows) {
    var ids = rows.map(function (r) { return r.code; }).filter(Boolean);
    if (!ids.length) return Promise.resolve();
    var q = "kb_curation?select=course_id,field,value&field=in.(cross_listed_disciplines,discipline)&course_id=in.(" +
      ids.map(function (id) { return '"' + id.replace(/"/g, "") + '"'; }).join(",") + ")";
    return restGet(q).then(function (res) {
      var by = {};
      (res.rows || []).forEach(function (row) {
        if (!row || !row.course_id) return;
        by[row.course_id] = by[row.course_id] || {};
        by[row.course_id][row.field] = row.value;
      });
      rows.forEach(function (r) {
        var hit = by[r.code];
        if (!hit) return;
        if (hit.cross_listed_disciplines) r.secondary = cleanDetail(hit.cross_listed_disciplines);
        if (hit.discipline || hit.cross_listed_disciplines) r.statusRaw = "Discipline confirmed";
      });
    }).catch(function () { /* the course list still draws; the cross-list read is named in the source line */ });
  }

  function loadCrs(ctx) {
    var off = ctx.offset || 0;
    var q = "cr_reference_decisions?select=group_key,canonical,decision,note&order=canonical.asc";
    if (ctx.query) q += "&canonical=ilike.*" + encodeURIComponent(ctx.query) + "*";
    return restGet(q, { count: !ctx.query, range: off + "-" + (off + PAGE - 1) }).then(function (res) {
      var rows = res.rows.map(function (r) {
        var note = cleanDetail(r.note || "");
        var cid = /C-ID\s+[A-Z]{2,4}\s+\d+/i.exec((r.canonical || "") + " " + note);
        return {
          title: r.canonical || r.group_key || "",
          statusRaw: r.decision === "confirmed" ? "Confirmed by reviewer" : (r.decision || "Needs review"),
          code: r.group_key || "",
          primary: "",
          secondary: "",
          fields: fieldsOf([
            ["Group key", r.group_key || ""],
            ["Saved note", note],
            ["C-ID", cid ? cid[0] : ""]
          ])
        };
      });
      if (res.total === 0) {
        return { rows: [], total: 0, done: true, error: "The credit recommendation table returned no rows. The team phrase or the reviewer sign-in was not accepted for that read." };
      }
      return { rows: rows, total: res.total, done: rows.length < PAGE };
    });
  }

  function loadExhibits() {
    return getJSON("kb/unified_titles.json").then(function (j) {
      var by = {};
      Object.keys(j || {}).forEach(function (local) {
        if (local.charAt(0) === "_") return;
        var rec = j[local];
        if (!rec || typeof rec !== "object" || !rec.unified_title) return;
        var u = rec.unified_title;
        if (!by[u]) by[u] = { title: u, n: 0, reviewed: false, flagged: false, discipline: "" };
        by[u].n += 1;
        if (rec.reviewed_at) by[u].reviewed = true;
        if (rec.quality_flag) by[u].flagged = true;
      });
      var rows = Object.keys(by).map(function (u) {
        var g = by[u];
        return {
          title: u,
          statusRaw: g.reviewed ? "Reviewed by a person" : "Not yet stamped",
          code: "",
          primary: g.discipline || "",
          fields: fieldsOf([
            ["Local MAP titles folded in", fmt(g.n)],
            ["Quality flag", g.flagged ? "A source row carries a quality flag" : ""]
          ])
        };
      });
      return { rows: rows, total: rows.length };
    });
  }

  function skillLines(block) {
    var out = [];
    if (!block) return out;
    var domains = block.domains || block.s || [];
    domains.forEach(function (d) {
      if (!d) return;
      var text = typeof d === "string" ? d : (d.domain || d[0] || "");
      if (!esc(text).trim()) return;
      out.push({ text: text, source: block.source_url || block.u || "Issuer skill text on the credential catalog" });
    });
    return out;
  }
  /* Wave 2 PR 8: the ASE slice's college table lives on the Credentials sidebar.
     The model is the one commons_ase.js used: MAP titles issued by ASE, each college in
     one of three states. Titles resolve through CPL_MAP_LINKS.nowTitle. This list writes nothing. */
  var ASE_ISSUER = /Automotive Service Excellence/i;
  var ASE_LEVELS = { strong: "Strong", partial: "Partial", limited: "Limited" };
  var ASE_RANK = { strong: 1, partial: 2, limited: 3 };
  var ASE_AI_LEVEL = { 1: "strong", 2: "partial", 3: "limited" };
  var ASE_STATES = {
    credit: { word: "Lists credit" },
    likely: { word: "Likely match" },
    none: { word: "No answer yet" }
  };
  var ASE_ORDER = ["credit", "likely", "none"];
  var ASE_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function aseDay(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v || "");
    return m ? ASE_MONTHS[+m[2] - 1] + " " + (+m[3]) + ", " + m[1] : "a date the file does not give";
  }
  function aseHas(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
  function aseCodes(text) {
    var out = [], re = /\b(?:ASE\s+)?((?:MIL|[A-Z])\d{1,2})\b/gi, m;
    while ((m = re.exec(esc(text)))) {
      var c = m[1].toUpperCase();
      if (out.indexOf(c) < 0) out.push(c);
    }
    return out;
  }
  function aseModel(f) {
    f = f || {};
    var rel = f.related || {}, ad = f.adoption || {}, ai = f.ai || {}, mv = f.moves || {}, idx = f.index || null;
    var issuers = Array.isArray(rel.issuers) ? rel.issuers : [];
    var live = {}, creds = {}, list = [];
    (rel.titles || []).forEach(function (t) {
      if (!Array.isArray(t) || t[4] !== 0) return;
      live[t[0]] = 1;
      var issuer = t[1] == null ? "" : issuers[t[1]] || "";
      if (!ASE_ISSUER.test(issuer)) return;
      var c = { title: t[0], issuer: issuer, locals: t[2] || 0, earlier: Array.isArray(t[5]) ? t[5] : [],
        paths: Array.isArray(t[6]) ? t[6] : [], credit: {}, teaches: {}, ai: {}, exhibits: [] };
      creds[t[0]] = c; list.push(c);
    });
    var nowTitle = window.CPL_MAP_LINKS && CPL_MAP_LINKS.nowTitle;
    function resolve(k) { return nowTitle ? nowTitle(mv.moves || {}, k, live, mv.retires || {}) : k; }
    function byResolved(obj, each) {
      var keys = Object.keys(obj || {});
      keys.filter(function (k) { return resolve(k) === k; }).concat(keys.filter(function (k) { return resolve(k) !== k; }))
        .forEach(function (k) { var c = creds[resolve(k)]; if (c) each(c, obj[k], k); });
    }
    var colleges = Array.isArray(ad.colleges) ? ad.colleges : [];
    byResolved(ad.credentials, function (c, e) {
      Object.keys((e && e.a) || {}).forEach(function (i) {
        var name = colleges[+i], v = e.a[i];
        if (!name || aseHas(c.credit, name)) return;
        c.credit[name] = { units: v && v[0], lines: (v && v[1]) || [] };
      });
      Object.keys((e && e.c) || {}).forEach(function (i) {
        var name = colleges[+i];
        if (!name || aseHas(c.teaches, name)) return;
        c.teaches[name] = ((e.c[i]) || []).map(function (r) { return r && r[0]; }).filter(Boolean);
      });
      ((e && e.x) || []).forEach(function (x) { if (x && x[0] && c.exhibits.indexOf(x[0]) < 0) c.exhibits.push(x[0]); });
    });
    var aiColleges = Array.isArray(ai.colleges) ? ai.colleges : [];
    byResolved(ai.by_exhibit, function (c, certs) {
      (certs || []).forEach(function (cert) {
        Object.keys((cert && cert.by_college) || {}).forEach(function (k) {
          var name = /^\d+$/.test(k) ? aiColleges[+k] : k, rows = cert.by_college[k] || [];
          if (!name || !rows.length) return;
          var best = rows.slice().sort(function (a, b) { return a[2] - b[2] || (b[3] || 0) - (a[3] || 0); })[0];
          var lv = ASE_AI_LEVEL[best[2]];
          if (!lv) return;
          var had = c.ai[name];
          if (!had || ASE_RANK[lv] < ASE_RANK[had.level]) c.ai[name] = { level: lv, course: best[0], course_title: best[1], tier: best[2],
            matched: best[3], areas: best[4], cert: cert.title || cert.code || "" };
        });
      });
    });
    list.sort(function (a, b) { return a.title.localeCompare(b.title); });
    return { creds: creds, list: list, colleges: colleges, live: live, resolve: resolve, index: idx,
      related: rel, tiers: ai.tiers || {}, aiPage: ai.page || "", aiCredit: ai.credit || "",
      read: { adoption: ad.written_at, ai: ai.written_at, related: rel.generated_at, map: idx && idx.checked_at } };
  }
  function aseExhibitFor(M, c, college) {
    var idx = M.index;
    if (!idx || !idx.by_title || !idx.found) return null;
    var ids = idx.by_title[c.title] || [];
    for (var i = 0; i < ids.length; i++) {
      var rec = idx.found[String(ids[i]).toUpperCase()];
      if (rec && rec.college === college) return ids[i];
    }
    return null;
  }
  function asePair(M, c, college) {
    var cr = c.credit[college];
    if (cr) return { state: "credit", credit: cr, exhibit: aseExhibitFor(M, c, college) };
    var reasons = [], level = null;
    var a = c.ai[college];
    if (a) {
      level = a.level;
      reasons.push({ kind: "ai", level: a.level, text: "CPL-AI rated " + a.course + (a.course_title ? " (" + a.course_title + ")" : "") + " against " +
        a.cert + ": " + fmt(a.matched) + " of " + fmt(a.areas) + " skill areas matched, " + (M.tiers[a.tier] || "tier " + a.tier).toLowerCase() + "." });
    }
    var t = c.teaches[college];
    if (t && t.length) {
      if (!level || ASE_RANK.partial < ASE_RANK[level]) level = "partial";
      reasons.push({ kind: "course", level: "partial", text: "Teaches " + t.slice(0, 3).join(", ") + ", in the same common course other colleges list credit through for it." });
    }
    if (level) return { state: "likely", level: level, reasons: reasons };
    return { state: "none" };
  }
  function aseTally(M, c) {
    var n = { credit: 0, likely: 0, none: 0 };
    M.colleges.forEach(function (col) { n[asePair(M, c, col).state]++; });
    return n;
  }
  function aseMatchTitle(M, row) {
    if (!M || !row) return "";
    var names = [esc(row.title)].concat((row.mapTitles || []).map(esc));
    var i, t;
    for (i = 0; i < names.length; i++) {
      t = M.resolve(names[i]);
      if (M.creds[t]) return t;
    }
    if (!ASE_ISSUER.test(esc(row.also) + " " + esc(row.title))) return "";
    var codes = aseCodes(esc(row.title) + " " + (row.mapTitles || []).join(" "));
    if (codes.length !== 1) return "";
    var hits = M.list.filter(function (c) { var cc = aseCodes(c.title); return cc.length === 1 && cc[0] === codes[0]; });
    return hits.length === 1 ? hits[0].title : "";
  }
  function attachAse(rows, M) {
    state.ase = M;
    if (!M) return rows;
    var used = {};
    rows.forEach(function (r) {
      var t = aseMatchTitle(M, r);
      if (!t) return;
      r.mapTitle = t;
      used[t] = 1;
      r.fields = (r.fields || []).concat(fieldsOf([["MAP title", t]]));
    });
    M.list.forEach(function (c) {
      if (used[c.title]) return;
      rows.push({
        title: c.title,
        statusRaw: "In MAP",
        code: "",
        also: c.issuer,
        mapTitle: c.title,
        narrative: { skills: [] },
        fields: fieldsOf([["Issuer", c.issuer], ["MAP title", c.title], ["Source", "kb/exhibits_related.json"]])
      });
    });
    return rows;
  }
  function loadAse() {
    var idx = window.CPL_MAP_LINKS && CPL_MAP_LINKS.load
      ? Promise.resolve(CPL_MAP_LINKS.load()).catch(function () { return null; })
      : Promise.resolve(null);
    return Promise.all([
      getJSON("kb/exhibits_related.json").catch(function () { return {}; }),
      getJSON("kb/exhibits_adoption.json").catch(function () { return {}; }),
      getJSON("library/adopt/adopt_ai.json").catch(function () { return {}; }),
      getJSON("kb/credential_title_moves.json").catch(function () { return {}; }),
      idx
    ]).then(function (g) {
      return aseModel({ related: g[0], adoption: g[1], ai: g[2], moves: g[3], index: g[4] });
    });
  }
  function loadCredentials() {
    return Promise.all([
      getJSON("kb/it_ai_credential_catalog.json"),
      getJSON("library/adopt/credential_skills.json").catch(function () { return { skills: {} }; }),
      loadAse()
    ]).then(function (pair) {
      var cat = pair[0] || {}, extra = (pair[1] && pair[1].skills) || {}, M = pair[2];
      var rows = (cat.credentials || []).map(function (c) {
        var key = (esc(c.issuer) + "|" + esc(c.name)).toLowerCase();
        var more = extra[key];
        var skills = skillLines(c.skills);
        if (more) skillLines(more).forEach(function (s) { skills.push({ text: s.text, source: more.u || "library/adopt/credential_skills.json" }); });
        var articulated = c.map_status === "articulated";
        return {
          title: c.name || c.id || "",
          statusRaw: articulated ? "In MAP, articulated" : "Not in MAP",
          code: c.id || "",
          also: c.issuer || "",
          mapTitles: (c.map && Array.isArray(c.map.titles)) ? c.map.titles : [],
          narrative: { skills: skills },
          fields: fieldsOf([
            ["Catalog ID", c.id || ""],
            ["Issuer", c.issuer || ""],
            ["Kind", c.kind || ""],
            ["Domain", c.domain || ""],
            ["CIP", c.cip && c.cip.code ? (c.cip.code + " " + (c.cip.title || "")) : ""],
            ["MAP status", c.map_status || ""],
            ["CTID", c.ctid || ""]
          ])
        };
      });
      attachAse(rows, M);
      return { rows: rows, total: rows.length };
    });
  }

  function programRow(r) {
    return {
      title: r.program_title || "",
      statusRaw: "Local title, no canonical program yet",
      code: r.control_number || "",
      college: r.college || "",
      topCode: r.top_code || "",
      topTitle: r.top_title || "",
      subject: r.top_title || "",
      fields: fieldsOf([
        ["College", r.college || ""],
        ["Award", r.award || ""],
        ["Control number", r.control_number || ""],
        ["TOP code", r.top_code || ""],
        ["TOP area", r.top_title || ""]
      ])
    };
  }
  function loadPrograms(ctx) {
    var off = ctx.offset || 0;
    var q = "coci_college_programs?select=college,program_title,award,top_code,top_title,control_number,status&status=eq.Active&order=program_title.asc";
    if (ctx.query) q += "&program_title=ilike.*" + encodeURIComponent(ctx.query) + "*";
    return restGet(q, { count: true, range: off + "-" + (off + PAGE - 1) }).then(function (res) {
      return { rows: res.rows.map(programRow), total: res.total, done: res.rows.length < PAGE };
    });
  }

  function sloRowsFromCourses(list) {
    var rows = [];
    (list || []).forEach(function (c) {
      var outs = Array.isArray(c.outcomes) ? c.outcomes : [];
      var source = "public.course_outcomes, kind slo, " + (c.college || "") + " " + (c.course_code || "");
      outs.forEach(function (text) {
        if (!esc(text).trim()) return;
        rows.push({
          title: text,
          statusRaw: "Raw local statement",
          code: c.course_code || "",
          also: c.college || "",
          college: c.college || "",
          narrative: { slos: [{ text: text, source: source }] },
          fields: fieldsOf([
            ["College", c.college || ""],
            ["Course code", c.course_code || ""],
            ["Course title", c.course_title || ""]
          ])
        });
      });
    });
    return rows;
  }
  function courseSloRow(c) {
    var outs = Array.isArray(c.outcomes) ? c.outcomes : [];
    var source = "public.course_outcomes, kind slo" + (c.source_kind ? ", " + c.source_kind : "") + ", " + (c.college || "") + " " + (c.course_code || "");
    var prefix = (esc(c.course_code).match(/^[A-Za-z]+/) || [""])[0].toUpperCase();
    return {
      title: c.course_title || c.course_code || "",
      statusRaw: "Raw local course SLOs",
      code: c.course_code || "",
      college: c.college || "",
      subject: prefix,
      narrative: { slos: outs.filter(function (t) { return esc(t).trim(); }).map(function (t) { return { text: t, source: source }; }) },
      fields: fieldsOf([
        ["College", c.college || ""],
        ["Course code", c.course_code || ""],
        ["Local subject code", prefix]
      ])
    };
  }
  function outcomeQuery(ctx, withTitle) {
    var q = "course_outcomes?select=id,college,course_code,course_title,outcomes,source_kind&kind=eq.slo&order=id.asc";
    if (ctx.college && ctx.college !== "all") q += "&college=eq." + encodeURIComponent(ctx.college);
    if (ctx.subject && ctx.subject !== "all") q += "&course_code=like." + encodeURIComponent(ctx.subject) + "*";
    if (ctx.query) q += "&or=(course_code.ilike.*" + encodeURIComponent(ctx.query) + "*,course_title.ilike.*" + encodeURIComponent(ctx.query) + "*)";
    return q;
  }
  function loadSlos(ctx) {
    var off = ctx.offset || 0;
    var count = !!(ctx.college && ctx.college !== "all" && (!ctx.subject || ctx.subject === "all") && !ctx.query);
    return restGet(outcomeQuery(ctx), { count: count, range: off + "-" + (off + 24) }).then(function (res) {
      var rows = sloRowsFromCourses(res.rows);
      return { rows: rows, total: res.total, done: res.rows.length < 25 };
    });
  }
  function loadCourseSlos(ctx) {
    var off = ctx.offset || 0;
    var count = !!(ctx.college && ctx.college !== "all" && (!ctx.subject || ctx.subject === "all") && !ctx.query);
    return restGet(outcomeQuery(ctx), { count: count, range: off + "-" + (off + PAGE - 1) }).then(function (res) {
      return { rows: res.rows.map(courseSloRow), total: res.total, done: res.rows.length < PAGE };
    });
  }

  function ploStatements(rec) {
    var list = rec.plos;
    if (!Array.isArray(list) && rec.record && rec.record.program) list = rec.record.program.outcomes;
    return Array.isArray(list) ? list.filter(function (t) { return esc(t).trim(); }) : [];
  }
  function loadPlos(ctx) {
    var off = ctx.offset || 0;
    var q = "program_requirement_records?select=college,program_title,award,control_number,plos:record->program->outcomes&order=control_number.asc";
    if (ctx.query) q += "&program_title=ilike.*" + encodeURIComponent(ctx.query) + "*";
    return restGet(q, { count: !ctx.query, range: off + "-" + (off + PAGE - 1) }).then(function (res) {
      var rows = [];
      res.rows.forEach(function (rec) {
        var source = "public.program_requirement_records, " + (rec.college || "") + " " + (rec.program_title || "");
        ploStatements(rec).forEach(function (text) {
          rows.push({
            title: text,
            statusRaw: "Raw local statement",
            code: rec.control_number || "",
            college: rec.college || "",
            narrative: { plos: [{ text: text, source: source }] },
            fields: fieldsOf([
              ["College", rec.college || ""],
              ["Program", rec.program_title || ""],
              ["Award", rec.award || ""],
              ["Control number", rec.control_number || ""]
            ])
          });
        });
      });
      return { rows: rows, total: res.total, done: res.rows.length < PAGE };
    });
  }
  function loadProgramPlos(ctx) {
    var off = ctx.offset || 0;
    var q = "program_requirement_records?select=college,program_title,award,control_number,plos:record->program->outcomes&order=program_title.asc";
    if (ctx.college && ctx.college !== "all") q += "&college=eq." + encodeURIComponent(ctx.college);
    if (ctx.subject && ctx.subject !== "all") {
      var pref = null;
      Object.keys(TOP_TO_SUBJ).forEach(function (k) { if (TOP_TO_SUBJ[k] === ctx.subject) pref = k; });
      if (pref) q += "&control_number=not.is.null";
      ctx._topPrefix = pref;
    }
    if (ctx.query) q += "&program_title=ilike.*" + encodeURIComponent(ctx.query) + "*";
    return restGet(q, { count: true, range: off + "-" + (off + PAGE - 1) }).then(function (res) {
      var rows = res.rows.filter(function (rec) { return ploStatements(rec).length; }).map(function (rec) {
        var source = "public.program_requirement_records record.program.outcomes, " + (rec.college || "");
        return {
          title: rec.program_title || "",
          statusRaw: "Raw local program PLOs",
          code: rec.control_number || "",
          college: rec.college || "",
          subject: "",
          narrative: { plos: ploStatements(rec).map(function (t) { return { text: t, source: source }; }) },
          fields: fieldsOf([
            ["College", rec.college || ""],
            ["Award", rec.award || ""],
            ["Control number", rec.control_number || ""]
          ])
        };
      });
      return attachTops(rows).then(function () {
        if (ctx._topPrefix) rows = rows.filter(function (r) { return esc(r.topCode).indexOf(ctx._topPrefix) === 0; });
        return { rows: rows, total: ctx._topPrefix ? null : res.total, done: res.rows.length < PAGE };
      });
    });
  }
  function attachTops(rows) {
    var ids = rows.map(function (r) { return r.code; }).filter(Boolean);
    if (!ids.length) return Promise.resolve();
    var q = "coci_college_programs?select=control_number,top_code,top_title&status=eq.Active&control_number=in.(" +
      ids.map(function (id) { return '"' + String(id).replace(/"/g, "") + '"'; }).join(",") + ")";
    return restGet(q).then(function (res) {
      var by = {};
      (res.rows || []).forEach(function (r) { if (r.control_number) by[r.control_number] = r; });
      rows.forEach(function (row) {
        var hit = by[row.code];
        if (!hit) return;
        row.topCode = hit.top_code || "";
        row.topTitle = hit.top_title || "";
        row.subject = hit.top_title || "";
        row.fields.push.apply(row.fields, fieldsOf([["TOP code", hit.top_code || ""], ["TOP area", hit.top_title || ""]]));
      });
    }).catch(function () { return null; });
  }

  function loadSkills() {
    return getJSON("library/adopt/credential_skills.json").then(function (j) {
      var seen = {};
      var rows = [];
      var skills = j.skills || {};
      Object.keys(skills).forEach(function (key) {
        var rec = skills[key] || {};
        (rec.s || []).forEach(function (line) {
          var text = line && line[0];
          if (!esc(text).trim() || seen[text]) return;
          seen[text] = 1;
          rows.push({
            title: text,
            statusRaw: "Issuer wording",
            code: "",
            narrative: { skills: [{ text: text, source: rec.u ? ("Issuer text, " + rec.u) : "library/adopt/credential_skills.json" }] },
            fields: fieldsOf([
              ["Credential key", key],
              ["Line kind", line[1] || ""],
              ["Source", rec.u || ""]
            ])
          });
        });
      });
      return { rows: rows, total: rows.length };
    });
  }

  var registryPromise = null;
  function registry() {
    if (!registryPromise) registryPromise = getJSON("kb/status/canonical_lists_registry.json");
    return registryPromise;
  }
  function loadRegistry(key) {
    return registry().then(function (j) {
      var rows = fromArrays(j[key] || { L: [], R: [] });
      return { rows: rows, total: rows.length };
    });
  }
  function loadColleges() {
    if (state.colleges) return Promise.resolve(state.colleges);
    return restGet("program_source_registry?select=college&order=college.asc", { range: "0-199" }).then(function (res) {
      state.colleges = (res.rows || []).map(function (r) { return r.college; }).filter(Boolean);
      return state.colleges;
    }).catch(function () { state.colleges = []; return state.colleges; });
  }

  // Every tab shows its count (Sam, 2026-12-19): the count a read returned, or
  // the dated database count a tab names, never a guess.
  function tabCount(key) {
    var b = bagFor(key);
    if (b.total != null) return fmt(b.total);
    if (META[key].asOfCount) return fmt(META[key].asOfCount);
    if (b.ready && !b.error) return fmt(b.rows.length) + (SERVER[key] && !b.done ? "+" : "");
    return b.error ? "?" : "…";
  }
  var prefetching = false;
  function prefetchCounts() {
    if (prefetching) return;
    prefetching = true;
    var keys = TABS.filter(function (k) { return !bagFor(k).ready; });
    (function next() {
      var k = keys.shift();
      if (!k) return;
      if (bagFor(k).ready || bagFor(k).loading) return next();
      loadTab(k, false).then(function () { if (state.host) paintTabs(); next(); }, next);
    })();
  }
  function paintTabs() {
    var host = state.host;
    if (!host || !host.querySelectorAll) return;
    TABS.forEach(function (k) {
      var pill = host.querySelector("#ccl-tab-" + k + " .ccl-pill");
      if (pill) pill.textContent = tabCount(k);
    });
  }

  function bagFor(tab) {
    if (!state.bags[tab]) state.bags[tab] = { rows: [], total: null, offset: 0, done: false, error: "", loading: false, ready: false };
    return state.bags[tab];
  }
  function ctxNow() {
    return { offset: 0, college: state.college, subject: state.subject, query: state.query.trim() };
  }
  function loadTab(tab, append) {
    var bag = bagFor(tab);
    if (bag.loading) return Promise.resolve(bag);
    if (!append) {
      bag.rows = []; bag.offset = 0; bag.done = false; bag.error = ""; bag.total = null; bag.ready = false;
    }
    if (bag.done && append) return Promise.resolve(bag);
    bag.loading = true;
    var ctx = ctxNow();
    ctx.offset = bag.offset;
    var job;
    if (tab === "subjects") job = loadSubjects();
    else if (tab === "courses") job = loadCourses();
    else if (tab === "crs") job = loadCrs(ctx);
    else if (tab === "exhibits") job = loadExhibits();
    else if (tab === "credentials") job = loadCredentials();
    else if (tab === "programs") job = loadPrograms(ctx);
    else if (tab === "slos") job = loadSlos(ctx);
    else if (tab === "course_slos") job = loadCourseSlos(ctx);
    else if (tab === "plos") job = loadPlos(ctx);
    else if (tab === "program_plos") job = loadProgramPlos(ctx);
    else if (tab === "skills") job = loadSkills();
    else job = loadRegistry(tab);
    if (ADAPTERS[tab]) {
      /* The list draws first; the live saves read back after and repaint, so a slow read never holds the list. */
      job = job.then(function (res) {
        var rows = res.rows || [];
        loadSaver().then(function (S) {
          if (!S) return null;
          return applyLive(tab, rows).then(function () { if (state.host && state.tab === tab) paint(); });
        });
        return res;
      });
    }
    return job.then(function (res) {
      bag.loading = false;
      bag.ready = true;
      bag.error = res.error || "";
      bag.rows = append ? bag.rows.concat(res.rows || []) : (res.rows || []);
      bag.offset += SERVER[tab] ? (tab === "slos" ? 25 : PAGE) : (res.rows || []).length;
      if (res.total != null) bag.total = res.total;
      else if (!SERVER[tab]) bag.total = bag.rows.length;
      bag.done = SERVER[tab] ? !!res.done : true;
      return bag;
    }).catch(function (e) {
      bag.loading = false;
      bag.ready = true;
      bag.error = /timeout|canceling statement/i.test(e.message || "")
        ? "That read timed out. Choose a college to narrow it, then try again."
        : (e.message || "The list did not load.");
      return bag;
    });
  }

  function shownRows() {
    var tab = state.tab;
    var bag = bagFor(tab);
    var q = state.query.trim().toLowerCase();
    var rows = bag.rows.filter(function (r) {
      var st = rowStatus(tab, r);
      if (state.statusFilter !== "all" && st !== state.statusFilter) return false;
      if (FILTERS[tab] && state.college !== "all" && SERVER[tab] && r.college && r.college !== state.college) return false;
      if (FILTERS[tab] && state.subject !== "all" && r.subject && r.subject !== state.subject && esc(r.topCode).indexOf(Object.keys(TOP_TO_SUBJ).filter(function (k) { return TOP_TO_SUBJ[k] === state.subject; })[0] || "\u0000") !== 0) {
        if (tab === "course_slos" && r.subject !== state.subject) return false;
      }
      if (!q || SERVER[tab]) {
        if (!q) return true;
        if (SERVER[tab]) {
          return (esc(r.title) + " " + esc(r.code) + " " + esc(r.college)).toLowerCase().indexOf(q) >= 0;
        }
      }
      var blob = [r.title, r.code, r.also, r.primary, r.secondary, r.college, r.statusRaw, r.mapTitle, rowProposed(tab, r), commonSubject(tab, r)]
        .concat((r.fields || []).map(function (f) { return f.value; })).join(" ").toLowerCase();
      return blob.indexOf(q) >= 0;
    });
    rows.sort(function (a, b) {
      function val(r) {
        if (state.sortCol === "item") return alphaKey(rowTitle(tab, r));
        if (state.sortCol === "subject") {
          var s = commonSubject(tab, r);
          return alphaKey(s === "—" ? "\uffff" : s);
        }
        if (state.sortCol === "proposed") return alphaKey(rowProposed(tab, r) || "\uffff");
        if (state.sortCol === "status") return alphaKey(rowStatus(tab, r));
        return alphaKey(rowTitle(tab, r));
      }
      if (state.sortCol == null) return alphaKey(rowTitle(tab, a)).localeCompare(alphaKey(rowTitle(tab, b)));
      var primary = val(a).localeCompare(val(b));
      if (primary !== 0) return primary * state.sortDir;
      return alphaKey(rowTitle(tab, a)).localeCompare(alphaKey(rowTitle(tab, b)));
    });
    return rows;
  }

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      if (k === "class") n.className = attrs[k];
      else if (k === "text") n.textContent = attrs[k] == null ? "" : String(attrs[k]);
      else if (attrs[k] != null && attrs[k] !== false) n.setAttribute(k, String(attrs[k]));
    });
    (kids || []).forEach(function (c) {
      if (c == null || c === false) return;
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  function glossaryNode(text) {
    var frag = document.createDocumentFragment();
    var parts = esc(text).split(GLOSSARY_RE);
    if (parts.length === 1) { frag.appendChild(document.createTextNode(esc(text))); return frag; }
    parts.forEach(function (part) {
      if (!part) return;
      var def = lookupGlossary(part);
      if (!def) { frag.appendChild(document.createTextNode(part)); return; }
      var s = el("span", { class: "ccl-term", tabindex: "0", "data-tip": def, text: part });
      s.addEventListener("mouseenter", showTip);
      s.addEventListener("focus", showTip);
      s.addEventListener("mouseleave", hideTip);
      s.addEventListener("blur", hideTip);
      frag.appendChild(s);
    });
    return frag;
  }
  function showTip(e) {
    var t = e.currentTarget;
    var rect = t.getBoundingClientRect();
    state.tip = { label: t.textContent, text: t.getAttribute("data-tip"), x: Math.max(12, rect.left), y: rect.bottom + 6 };
    paintTip();
  }
  function hideTip() { state.tip = null; paintTip(); }
  function paintTip() {
    var old = document.getElementById("ccl-tip");
    if (old) old.parentNode.removeChild(old);
    if (!state.tip) return;
    var tip = el("div", { id: "ccl-tip", class: "ccl-tip", role: "tooltip" });
    tip.style.left = state.tip.x + "px";
    tip.style.top = state.tip.y + "px";
    tip.appendChild(el("div", { class: "ccl-tip-l", text: state.tip.label }));
    tip.appendChild(el("div", { text: state.tip.text }));
    document.body.appendChild(tip);
  }

  function ensureCss() {
    if (document.getElementById("ccl-css")) return;
    var css = [
      ".ccl{font-family:'Source Sans 3',var(--cmn-sans),sans-serif;color:var(--cmn-ink);background:linear-gradient(180deg,var(--cmn-surface) 0%,var(--cmn-page) 35%,var(--cmn-head-bg) 100%);border-radius:12px;padding:16px clamp(10px,2vw,24px) 24px;}",
      ".ccl h2,.ccl h3{font-family:'Playfair Display',Georgia,serif;font-weight:700;color:var(--seal-blue-text);}",
      ".ccl-back{margin:0 0 8px;}",
      ".ccl-tabs{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;border-bottom:1px solid var(--cmn-line);padding-bottom:10px;margin:0 0 12px;}",
      ".ccl-tab{font:inherit;font-size:13px;font-weight:600;padding:7px 10px;cursor:pointer;border-radius:6px;border:1px solid var(--cmn-line);background:var(--cmn-surface);color:var(--cmn-ink);display:flex;justify-content:space-between;align-items:center;gap:6px;min-height:36px;min-width:0;text-align:left;}",
      "@media (max-width:1100px){.ccl-tabs{grid-template-columns:repeat(4,minmax(0,1fr));}}",
      "@media (max-width:560px){.ccl-tabs{grid-template-columns:repeat(2,minmax(0,1fr));}}",
      ".ccl-tab[aria-selected=true]{font-weight:700;border-color:var(--seal-blue);background:var(--seal-blue);color:var(--on-seal-blue);}",
      ".ccl-pill{font-size:11px;font-weight:600;padding:1px 6px;border-radius:999px;background:var(--cmn-surface);color:var(--cmn-muted);border:1px solid var(--cmn-line);}",
      ".ccl-tab[aria-selected=true] .ccl-pill{background:transparent;color:var(--on-seal-blue);border-color:var(--on-seal-blue);}",
      ".ccl-cap{font-size:13px;color:var(--cmn-muted);line-height:1.45;margin:0 0 8px;}",
      ".ccl-tools{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin:4px 0 8px;}",
      ".ccl-find{flex:1 1 280px;max-width:520px;font:inherit;font-size:14px;padding:6px 8px;border:1px solid var(--cmn-line);border-radius:6px;background:var(--cmn-surface);color:inherit;}",
      ".ccl-word{font:inherit;font-size:13px;background:none;border:none;padding:0 2px;cursor:pointer;color:var(--cmn-link);text-decoration:underline;text-underline-offset:2px;min-height:24px;}",
      ".ccl-word[aria-pressed=true]{color:inherit;text-decoration:none;font-weight:600;}",
      ".ccl-curate{font:inherit;font-size:13px;font-weight:600;padding:7px 16px;margin-left:6px;border-radius:6px;cursor:pointer;border:1px solid var(--seal-blue);background:var(--seal-blue);color:var(--on-seal-blue);min-height:32px;}",
      ".ccl-note{font-size:12px;color:var(--cmn-muted);display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;margin:0 0 6px;}",
      ".ccl-split{display:flex;flex-wrap:nowrap;align-items:flex-start;gap:0;}",
      ".ccl-scroller{flex:1 1 0%;min-width:320px;border:1px solid var(--cmn-line);border-radius:6px;overflow:auto;max-height:75vh;}",
      ".ccl-table{width:100%;table-layout:fixed;border-collapse:collapse;font-size:12px;line-height:1.35;}",
      ".ccl-table th{position:sticky;top:0;z-index:1;background:var(--cmn-head-bg);color:var(--cmn-heading);text-align:center;font-weight:400;padding:6px 8px;border-bottom:1px solid var(--cmn-line);}",
      ".ccl-table th.ccl-item{text-align:left;}",
      ".ccl-table td{padding:3px 8px;border-bottom:1px solid var(--cmn-line-soft);vertical-align:middle;}",
      ".ccl-nowrap td,.ccl-nowrap th{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".ccl-wrap td{white-space:normal;overflow-wrap:anywhere;vertical-align:top;}",
      ".ccl-item-btn{font:inherit;background:none;border:none;padding:0;margin:0;color:var(--cmn-link);text-decoration:underline;text-underline-offset:2px;cursor:pointer;text-align:left;min-height:24px;min-width:24px;}",
      ".ccl-code{color:var(--cmn-muted);margin-left:6px;}",
      ".ccl-center{text-align:center;}",
      ".ccl-left{text-align:left;}",
      ".ccl-grip{position:absolute;top:-4px;right:-8px;width:16px;height:calc(100% + 8px);cursor:col-resize;touch-action:none;border-right:1px solid var(--cmn-line);}",
      ".ccl-sidegrip{flex:0 0 14px;align-self:stretch;cursor:col-resize;touch-action:none;display:flex;align-items:center;justify-content:center;}",
      ".ccl-sidegrip i{width:2px;height:48px;border-radius:2px;background:var(--cmn-line);display:block;}",
      ".ccl-side{position:sticky;top:8px;border:1px solid var(--cmn-line);border-radius:10px;overflow:hidden;max-height:calc(100vh - 16px);display:flex;flex-direction:column;background:var(--cmn-surface);}",
      ".ccl-side-h{padding:8px 12px;border-bottom:1px solid var(--cmn-line);background:var(--cmn-head-bg);font-family:'Playfair Display',Georgia,serif;font-weight:700;font-size:15px;color:var(--seal-blue-text);}",
      ".ccl-side-b{padding:12px 16px 16px;overflow:auto;font-size:13px;}",
      ".ccl-dt{font-size:11px;font-weight:600;color:var(--cmn-muted);margin:0 0 2px;}",
      ".ccl-dd{margin:0 0 8px;line-height:1.45;overflow-wrap:anywhere;white-space:pre-line;}",
      ".ccl-src{font-size:12px;color:var(--cmn-muted);margin:2px 0 6px;}",
      ".ccl-empty{color:var(--cmn-muted);}",
      ".ccl-term{border-bottom:1px dotted var(--seal-blue-text);cursor:help;}",
      ".ccl-tip{position:fixed;max-width:300px;z-index:9999;pointer-events:none;background:var(--seal-blue);color:var(--on-seal-blue);padding:8px 11px;border-radius:7px;font-size:12px;line-height:1.4;font-family:'Source Sans 3',sans-serif;}",
      ".ccl-tip-l{font-weight:700;margin-bottom:2px;}",
      ".ccl-more{display:flex;justify-content:center;padding:8px 10px;}",
      ".ccl-act{font:inherit;font-size:12px;font-weight:600;padding:4px 10px;border-radius:6px;cursor:pointer;border:1px solid var(--seal-blue);background:var(--seal-blue);color:var(--on-seal-blue);}",
      ".ccl-act.ccl-quiet{background:var(--cmn-surface);color:inherit;border-color:var(--cmn-line);}",
      ".ccl-prompt{white-space:pre-wrap;word-break:break-word;max-height:180px;overflow:auto;background:var(--cmn-head-bg);border:1px solid var(--cmn-line);border-radius:6px;padding:6px 8px;margin:0 0 8px;}",
      ".ccl-prompt:empty{display:none;}",
      ".ccl-round{border:1px solid var(--cmn-line);border-radius:8px;padding:8px 10px;margin:0 0 8px;}",
      ".ccl-round:focus-visible{outline:2px solid var(--seal-blue);outline-offset:2px;}",
      ".ccl-card{border:1px solid var(--cmn-line);border-radius:8px;padding:8px 10px;margin:0 0 8px;}",
      ".ccl-sumwrap{overflow-x:auto;max-width:100%;}",
      ".ccl-sum{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px;}",
      ".ccl-sum th,.ccl-sum td{border-bottom:1px solid var(--cmn-line);padding:6px 8px;text-align:left;vertical-align:top;}",
      ".ccl-sum th{font-weight:600;}",
      ".ccl-err{color:var(--cmn-ink);background:var(--cmn-ask-bg);padding:8px 10px;border-radius:6px;}",
      ".ccl-table tr[aria-current=true]{box-shadow:inset 3px 0 0 var(--seal-blue);background:var(--cmn-head-bg);}",
      ".ccl-ase{margin:8px 0 12px;}",
      ".ccl-ase-stamp{margin:0 0 8px;color:var(--cmn-ink-2);}",
      ".ccl-ase-figs{display:flex;flex-wrap:wrap;gap:4px 16px;margin:0 0 8px;}",
      ".ccl-ase-wrap{overflow-x:auto;border:1px solid var(--cmn-line);border-radius:8px;}",
      ".ccl-ase-wrap:focus-visible{outline:2px solid var(--cmn-accent);outline-offset:2px;}",
      ".ccl-ase-table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:12px;}",
      ".ccl-ase-table th,.ccl-ase-table td{text-align:left;vertical-align:top;padding:6px 8px;border-bottom:1px solid var(--cmn-line-soft);overflow-wrap:anywhere;}",
      ".ccl-ase-table thead th{font-size:11px;color:var(--cmn-muted);font-weight:700;}",
      ".ccl-ase-why p{margin:0 0 4px;}",
      ".ccl-ase-src,.ccl-ase-quiet{color:var(--cmn-muted);font-size:12px;}",
      ".ccl-ase-state{font-weight:700;color:var(--cmn-heading);}",
      ".ccl-ase-gaps{margin:8px 0 0;padding-left:18px;color:var(--cmn-ink-2);}",
      ".ccl :focus-visible{outline:2px solid var(--cmn-accent);outline-offset:2px;}",
      "@media (max-width:900px){.ccl-split{flex-wrap:wrap;}.ccl-side{position:static;flex:1 1 100% !important;width:100% !important;max-width:none;}.ccl-scroller{min-width:0;flex:1 1 100%;}}",
      "@media (prefers-reduced-motion:reduce){.ccl-side,.ccl-scroller{scroll-behavior:auto;}}"
    ].join("\n");
    var s = el("style", { id: "ccl-css", text: css });
    document.head.appendChild(s);
  }

  function setHash(tab) {
    var next = "#commons/lists/" + tab;
    if (tab === "credentials" && state.openCred) next += "/" + encodeURIComponent(state.openCred);
    if (String(location.hash || "") === next) return;
    try {
      if (history.pushState) history.pushState(null, "", next);
      else location.hash = next;
    } catch (e) { location.hash = next; }
    if (state.noted) state.noted(next);
  }
  function address() {
    var t = state.tab || "subjects";
    if (t === "credentials" && state.openCred) return "commons/lists/credentials/" + encodeURIComponent(state.openCred);
    return "commons/lists/" + t;
  }
  function openPickedCredential() {
    if (state.tab !== "credentials") { state.openCred = ""; return; }
    var want = state.openCred;
    if (!want) return;
    var M = state.ase;
    if (M && M.resolve) want = M.resolve(want) || want;
    var rows = bagFor("credentials").rows || [];
    var hit = null;
    rows.forEach(function (r) {
      if (hit) return;
      if (esc(r.title) === want || esc(r.mapTitle) === want) hit = r;
      else if ((r.mapTitles || []).indexOf(want) >= 0) hit = r;
    });
    if (hit) {
      state.picked.credentials = rowKey("credentials", hit);
      state.openCred = hit.mapTitle || hit.title;
    } else if (M && M.creds[want]) {
      state.openCred = want;
    }
  }

  function statusCounts(rows) {
    var c = { Curated: 0, "Not curated": 0 };
    rows.forEach(function (r) { c[rowStatus(state.tab, r)] += 1; });
    return c;
  }
  function uncurated(rows) {
    var tab = state.tab;
    var pending = rows.filter(function (r) { return rowStatus(tab, r) === "Not curated"; });
    var active = pending.filter(function (r) { return !state.held[rowKey(tab, r)]; });
    var held = pending.filter(function (r) { return state.held[rowKey(tab, r)]; });
    return active.concat(held);
  }

  function narrativeBlocks(row) {
    var n = row.narrative || {};
    var blocks = [];
    function lines(title, items, empty) {
      var box = el("div", { class: "ccl-block" });
      box.appendChild(el("div", { class: "ccl-dt" }, [glossaryNode(title)]));
      if (!items || !items.length) box.appendChild(el("p", { class: "ccl-dd ccl-empty", text: empty }));
      else items.forEach(function (it) {
        box.appendChild(el("p", { class: "ccl-dd", text: it.text }));
        if (it.source) box.appendChild(el("p", { class: "ccl-src", text: "Source: " + it.source }));
      });
      return box;
    }
    var desc = n.description ? [{ text: n.description, source: n.descriptionSource || "Synthesized description" }] : [];
    blocks.push(lines("Description", desc, "No synthesized description is on file for this record. Nothing here is written from the title."));
    if (!row.noSlos) blocks.push(lines("SLOs", n.slos, "No student learning outcomes are stored on this record."));
    blocks.push(lines("PLOs", n.plos, "No program learning outcomes are stored on this record."));
    blocks.push(lines("Skills", n.skills, "No skill statements are stored on this record."));
    if (n.draftNote) blocks.push(el("p", { class: "ccl-src", text: n.draftNote }));
    return blocks;
  }
  function ensureCourseNarrative(row) {
    if (state.tab !== "courses" || !row || row._asked) return;
    if (!window.CPL_UC_DETAILS) {
      loadCourseDetails(function () { if (!row._asked) ensureCourseNarrative(row); });
      return;
    }
    row._asked = true;
    if (window.CPL_UC_DETAILS && window.CPL_UC_DETAILS[row.code] && window.CPL_UC_DETAILS[row.code].d) {
      var det = window.CPL_UC_DETAILS[row.code];
      row.narrative = row.narrative || {};
      row.narrative.description = det.d;
      row.narrative.descriptionSource = (det.s ? det.s + ". " : "") + "unified_courses_details.js, the same synthesized description SkyView and the common course list read.";
      if (state.picked[state.tab] === rowKey(state.tab, row)) paint();
    }
  }

  function sortPress(col) {
    if (state.sortCol !== col) { state.sortCol = col; state.sortDir = 1; }
    else if (state.sortDir === 1) state.sortDir = -1;
    else { state.sortCol = null; state.sortDir = 1; }
    paint();
  }
  function headerBtn(col, label) {
    var b = el("button", { type: "button", class: "ccl-word", text: label + (state.sortCol === col ? (state.sortDir === 1 ? " (A to Z)" : " (Z to A)") : "") });
    b.addEventListener("click", function () { sortPress(col); });
    return b;
  }
  // Columns a reader can hide on a tab (Sam, 2026-12-19). Item always stays.
  // Proposed title starts hidden on Subjects, where every row is curated.
  var COL_MIN = 24, COL_MAX = 2000;
  var COL_LABEL = { subject: "Subject", proposed: "Proposed title", status: "Status" };
  function colHidden(tab, col) {
    var h = state.hidden[tab];
    if (h && Object.prototype.hasOwnProperty.call(h, col)) return !!h[col];
    return tab === "subjects" && col === "proposed";
  }
  function hideableCols(tab) {
    var c = [];
    if (SUBJECT_COL[tab]) c.push("subject");
    c.push("proposed", "status");
    return c;
  }

  function grip(col) {
    var g = el("span", { class: "ccl-grip", role: "separator", "aria-orientation": "vertical", "aria-label": "Resize the " + col + " column", tabindex: "0", title: "Drag to resize",
      "aria-valuemin": String(COL_MIN), "aria-valuemax": String(COL_MAX), "aria-valuenow": String(Math.round(state.widths[col] != null ? state.widths[col] : (col === "item" ? 360 : col === "subject" ? 160 : 280))) });
    function width() {
      if (state.widths[col] != null) return state.widths[col];
      var cell = g.closest ? g.closest("th") : null;
      if (cell && cell.offsetWidth) return cell.offsetWidth;
      return col === "item" ? 360 : col === "subject" ? 160 : 280;
    }
    function set(w) {
      // Sam, 2026-12-19: a column resizes to any width, down to a sliver.
      state.widths[col] = Math.max(COL_MIN, Math.min(w, COL_MAX));
      paint();
    }
    var drag = null;
    g.addEventListener("pointerdown", function (e) {
      drag = { x: e.clientX, w: width() };
      if (g.setPointerCapture) try { g.setPointerCapture(e.pointerId); } catch (err) { /* optional */ }
      e.preventDefault();
    });
    g.addEventListener("pointermove", function (e) { if (drag) set(drag.w + (e.clientX - drag.x)); });
    g.addEventListener("pointerup", function () { drag = null; });
    g.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); set(width() - 24); }
      if (e.key === "ArrowRight") { e.preventDefault(); set(width() + 24); }
    });
    return g;
  }

  function paint() {
    var host = state.host;
    if (!host) return;
    ensureCss();
    host.textContent = "";
    var root = el("div", { class: "ccl", "data-ccl-root": "1" });
    host.appendChild(root);
    var tab = state.tab;
    var meta = META[tab];
    var bag = bagFor(tab);
    root.appendChild(el("p", { class: "ccl-back" }, [el("a", { href: "#commons", class: "ccl-word", text: "Back to CPL Commons" })]));
    root.appendChild(el("h2", { id: "ccl-h", text: "Canonical lists" }));
    var tabs = el("div", { class: "ccl-tabs", role: "tablist", "aria-label": "Canonical lists" });
    TABS.forEach(function (key) {
      var on = key === tab;
      var b = el("button", { type: "button", class: "ccl-tab", role: "tab", id: "ccl-tab-" + key, "aria-selected": on ? "true" : "false", "aria-controls": "ccl-panel" });
      b.appendChild(el("span", { text: META[key].label }));
      b.appendChild(el("span", { class: "ccl-pill", text: tabCount(key) }));
      b.addEventListener("click", function () {
        state.tab = key;
        state.query = "";
        state.statusFilter = "all";
        state.college = "all";
        state.subject = "all";
        state.visible = PAGE;
        state.curateOpen = false;
        state.editing = null;
        state.openCred = "";
        state.aseShow = "all";
        if (state.sortCol === "subject" && !SUBJECT_COL[key]) state.sortCol = null;
        setHash(key);
        if (!bagFor(key).ready) loadTab(key, false).then(paint);
        else paint();
      });
      tabs.appendChild(b);
    });
    root.appendChild(tabs);
    var panel = el("div", { id: "ccl-panel", role: "tabpanel", "aria-labelledby": "ccl-tab-" + tab });
    root.appendChild(panel);
    panel.appendChild(el("h3", { text: meta.label }));
    var cap = el("p", { class: "ccl-cap" });
    cap.appendChild(glossaryNode(meta.caption));
    panel.appendChild(cap);
    if (bag.error) panel.appendChild(el("p", { class: "ccl-err", role: "status", text: bag.error }));
    if (!bag.ready) panel.appendChild(el("p", { class: "ccl-cap", text: bag.loading ? "Reading this list…" : "This list has not loaded." }));

    var rowsAll = shownRows();
    var counts = statusCounts(bag.rows);
    if (tab === "courses") {
      var need = rowsAll.slice(0, state.visible).filter(function (r) { return !r._enriched; });
      if (need.length) {
        need.forEach(function (r) { r._enriched = true; });
        enrichCourses(need).then(function () { if (state.tab === "courses" && state.host) paint(); });
      }
    }
    var tools = el("div", { class: "ccl-tools" });
    var find = el("input", { class: "ccl-find", type: "search", value: state.query, "aria-label": "Find in " + meta.label, placeholder: "Find in " + meta.label.toLowerCase() });
    find.addEventListener("input", function () {
      state.query = find.value;
      state.visible = PAGE;
      var pos = find.selectionStart;
      var refocus = function () {
        var again = state.host && state.host.querySelector(".ccl-find");
        if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (e) { /* the box may not support a caret */ } }
      };
      if (SERVER[tab]) loadTab(tab, false).then(function () { paint(); refocus(); });
      else { paint(); refocus(); }
    });
    tools.appendChild(find);
    var show = el("span", { text: "Show " });
    tools.appendChild(show);
    function statusBtn(id, label, n) {
      var b = el("button", { type: "button", class: "ccl-word", "aria-pressed": state.statusFilter === id ? "true" : "false", text: label + " (" + fmt(n) + ")" });
      b.addEventListener("click", function () { state.statusFilter = id; state.visible = PAGE; paint(); });
      tools.appendChild(b);
    }
    statusBtn("all", "All", bag.total != null ? bag.total : bag.rows.length);
    if (counts.Curated) statusBtn("Curated", "Curated", counts.Curated);
    if (counts["Not curated"] || state.statusFilter === "Not curated") statusBtn("Not curated", "Not curated", counts["Not curated"]);
    var queue = uncurated(SERVER[tab] ? bag.rows : rowsAll);
    var cur = el("button", { type: "button", class: "ccl-curate", text: state.curateOpen ? "Close Curate" : ("Curate (" + queue.length + ")") });
    cur.addEventListener("click", function () { state.curateOpen = !state.curateOpen; paint(); });
    tools.appendChild(cur);
    panel.appendChild(tools);

    if (FILTERS[tab]) {
      var filters = el("div", { class: "ccl-tools" });
      var col = el("select", { "aria-label": "Filter by college" });
      col.appendChild(el("option", { value: "all", text: "All colleges" + (state.colleges ? " (" + state.colleges.length + ")" : "") }));
      (state.colleges || []).forEach(function (c) { col.appendChild(el("option", { value: c, text: c })); });
      col.value = state.college;
      col.addEventListener("change", function () { state.college = col.value; state.visible = PAGE; loadTab(tab, false).then(paint); });
      filters.appendChild(el("label", { text: "College " }, [col]));
      var sub = el("select", { "aria-label": "Filter by subject" });
      sub.appendChild(el("option", { value: "all", text: "All subjects" }));
      (state.subjCodes || []).forEach(function (c) { sub.appendChild(el("option", { value: c, text: c })); });
      sub.value = state.subject;
      sub.addEventListener("change", function () { state.subject = sub.value; state.visible = PAGE; loadTab(tab, false).then(paint); });
      filters.appendChild(el("label", { text: "Subject " }, [sub]));
      if (state.college !== "all" || state.subject !== "all") {
        var clear = el("button", { type: "button", class: "ccl-word", text: "Clear filters" });
        clear.addEventListener("click", function () { state.college = "all"; state.subject = "all"; state.visible = PAGE; loadTab(tab, false).then(paint); });
        filters.appendChild(clear);
      }
      panel.appendChild(filters);
    }

    var note = el("div", { class: "ccl-note" });
    var shown = rowsAll.slice(0, state.visible);
    var ofTotal = bag.total != null ? fmt(bag.total) : fmt(bag.rows.length);
    note.appendChild(el("span", { text: "Showing " + fmt(shown.length) + " of " + fmt(rowsAll.length) + " loaded" + (bag.total != null ? " (" + ofTotal + " in this read)" : "") + "." }));
    if (state.sortCol) {
      var clearSort = el("button", { type: "button", class: "ccl-word", text: "Clear the sort" });
      clearSort.addEventListener("click", function () { state.sortCol = null; state.sortDir = 1; paint(); });
      note.appendChild(clearSort);
    }
    var wrap = el("button", { type: "button", class: "ccl-word", "aria-pressed": state.wrap ? "true" : "false", text: "Wrap text" });
    wrap.addEventListener("click", function () { state.wrap = !state.wrap; paint(); });
    note.appendChild(wrap);
    var cols = el("span", { class: "ccl-cols", role: "group", "aria-label": "Columns" });
    cols.appendChild(el("span", { text: "Columns:" }));
    hideableCols(tab).forEach(function (col) {
      var off = colHidden(tab, col);
      var label = (col === "subject" && !FILTERS[tab]) ? "Common subject" : COL_LABEL[col];
      var b = el("button", { type: "button", class: "ccl-word", text: (off ? "Show " : "Hide ") + label });
      b.addEventListener("click", function () {
        state.hidden[tab] = state.hidden[tab] || {};
        state.hidden[tab][col] = !off;
        paint();
      });
      cols.appendChild(b);
    });
    note.appendChild(cols);
    panel.appendChild(note);

    var split = el("div", { class: "ccl-split" });
    var scroller = el("div", { class: "ccl-scroller", tabindex: "0", role: "region", "aria-label": meta.label + " table" });
    scroller.addEventListener("scroll", function () {
      if (scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight > 120) return;
      more();
    });
    var table = el("table", { class: "ccl-table " + (state.wrap ? "ccl-wrap" : "ccl-nowrap") });
    var colg = el("colgroup");
    var showSubject = SUBJECT_COL[tab] && !colHidden(tab, "subject");
    var showProposed = !colHidden(tab, "proposed");
    var showStatus = !colHidden(tab, "status");
    function px(w) { return typeof w === "number" ? w + "px" : w; }
    var itemDefault = showProposed ? (SUBJECT_COL[tab] ? "38%" : "44%") : (showSubject ? "60%" : "75%");
    colg.appendChild(el("col", { style: "width:" + px(state.widths.item || itemDefault) }));
    if (showSubject) colg.appendChild(el("col", { style: "width:" + px(state.widths.subject || "16%") }));
    if (tab === "ppm") colg.appendChild(el("col", { style: "width:26%" }));
    if (showProposed) colg.appendChild(el("col", showStatus ? { style: "width:" + px(state.widths.proposed || (SUBJECT_COL[tab] ? "32%" : "40%")) } : {}));
    if (showStatus) colg.appendChild(el("col"));
    table.appendChild(colg);
    var thead = el("thead");
    var hr = el("tr");
    function th(cls, col, label, left) {
      var cell = el("th", { scope: "col", class: cls || "", "aria-sort": state.sortCol === col ? (state.sortDir === 1 ? "ascending" : "descending") : "none" });
      var wrapH = el("div", { style: "position:relative;padding-right:12px" });
      wrapH.appendChild(headerBtn(col, label));
      if (col !== "status") wrapH.appendChild(grip(col === "item" ? "item" : col === "subject" ? "subject" : "proposed"));
      cell.appendChild(wrapH);
      return cell;
    }
    hr.appendChild(th("ccl-item", "item", "Item"));
    if (showSubject) hr.appendChild(th("", "subject", FILTERS[tab] ? "Subject" : "Common subject"));
    if (tab === "ppm") {
      var ep = el("th", { scope: "col", text: "" });
      ep.appendChild(glossaryNode("Entry point"));
      hr.appendChild(ep);
    }
    if (showProposed) hr.appendChild(th("", "proposed", "Proposed title"));
    if (showStatus) hr.appendChild(th("", "status", "Status"));
    thead.appendChild(hr);
    table.appendChild(thead);
    var tb = el("tbody");
    shown.forEach(function (r) {
      var k = rowKey(tab, r);
      var active = state.picked[tab] === k;
      var tr = el("tr", { "aria-current": active ? "true" : false });
      tr.addEventListener("click", function () { pick(r); });
      var td = el("td", { class: "ccl-left" });
      var btn = el("button", { type: "button", class: "ccl-item-btn", text: rowTitle(tab, r) });
      btn.addEventListener("click", function (e) { e.stopPropagation(); pick(r); });
      td.appendChild(btn);
      if (r.code && (tab === "courses" || tab === "credentials")) td.appendChild(el("span", { class: "ccl-code", text: r.code }));
      if (!SUBJECT_COL[tab] && r.also) td.appendChild(el("span", { class: "ccl-code", text: "Also: " + r.also }));
      if (FILTERS[tab] && (r.college || r.code)) td.appendChild(el("span", { class: "ccl-code", text: [r.college, r.code].filter(Boolean).join(" · ") }));
      tr.appendChild(td);
      if (showSubject) tr.appendChild(el("td", { class: "ccl-center", text: commonSubject(tab, r) }));
      if (tab === "ppm") {
        var linkTd = el("td");
        if (r.entryUrl) {
          var a = el("a", { href: r.entryUrl, target: "_blank", rel: "noopener noreferrer", text: entryLabel(r.entryUrl) });
          a.setAttribute("aria-label", entryLabel(r.entryUrl) + ", opens in a new tab");
          a.addEventListener("click", function (e) { e.stopPropagation(); });
          linkTd.appendChild(a);
        } else linkTd.textContent = "—";
        tr.appendChild(linkTd);
      }
      if (showProposed) tr.appendChild(el("td", { class: "ccl-left", text: rowProposed(tab, r) || "—" }));
      if (showStatus) tr.appendChild(el("td", { class: "ccl-center", text: rowStatus(tab, r) }));
      tb.appendChild(tr);
    });
    table.appendChild(tb);
    scroller.appendChild(table);
    var remaining = rowsAll.length - shown.length;
    if (remaining > 0 || (SERVER[tab] && !bag.done)) {
      var moreWrap = el("div", { class: "ccl-more" });
      var moreBtn = el("button", { type: "button", class: "ccl-act ccl-quiet", text: bag.loading ? "Loading…" : ("Load " + PAGE + " more" + (remaining > 0 ? " (" + fmt(remaining) + " loaded remaining)" : "")) });
      moreBtn.addEventListener("click", function () { more(); });
      moreWrap.appendChild(moreBtn);
      scroller.appendChild(moreWrap);
    }
    if (!shown.length && bag.ready) scroller.appendChild(el("p", { class: "ccl-cap", text: "No row in this read matches." }));
    split.appendChild(scroller);

    var sideGrip = el("div", { class: "ccl-sidegrip", role: "separator", "aria-orientation": "vertical", "aria-label": "Resize sidebar", tabindex: "0", title: "Drag to resize sidebar",
      "aria-valuemin": "280", "aria-valuemax": "760", "aria-valuenow": String(Math.round(state.widths.side)) });
    sideGrip.appendChild(el("i"));
    var sideDrag = null;
    sideGrip.addEventListener("pointerdown", function (e) {
      sideDrag = { x: e.clientX, w: state.widths.side };
      if (sideGrip.setPointerCapture) try { sideGrip.setPointerCapture(e.pointerId); } catch (err) { /* optional */ }
      e.preventDefault();
    });
    sideGrip.addEventListener("pointermove", function (e) {
      if (!sideDrag) return;
      state.widths.side = Math.max(280, Math.min(760, sideDrag.w - (e.clientX - sideDrag.x)));
      var aside = host.querySelector(".ccl-side");
      if (aside) { aside.style.width = state.widths.side + "px"; aside.style.flex = "0 0 " + state.widths.side + "px"; }
    });
    sideGrip.addEventListener("pointerup", function () { sideDrag = null; });
    sideGrip.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") state.widths.side = Math.max(280, Math.min(760, state.widths.side + 24));
      if (e.key === "ArrowRight") state.widths.side = Math.max(280, Math.min(760, state.widths.side - 24));
      paint();
    });
    split.appendChild(sideGrip);
    split.appendChild(sidebar(tab, meta, shown, queue));
    panel.appendChild(split);

    panel.appendChild(el("h3", { text: "COBI Collections (current status)" }));
    panel.appendChild(el("p", { class: "ccl-cap", text: "Each count is the rows this page has read, or an as-of figure named in the list. A list that has not been opened yet has not been counted." }));
    var sum = el("table", { class: "ccl-sum" });
    var sh = el("thead");
    var shr = el("tr");
    ["List", "In COBI", "Official list?", "Where it lives"].forEach(function (h) { shr.appendChild(el("th", { scope: "col", text: h })); });
    sh.appendChild(shr);
    sum.appendChild(sh);
    var sb = el("tbody");
    TABS.forEach(function (key) {
      var b = bagFor(key);
      var m = META[key];
      var count = b.total != null ? fmt(b.total) : (b.ready ? fmt(b.rows.length) : (m.asOf || "Not loaded yet"));
      var tr = el("tr");
      tr.appendChild(el("th", { scope: "row", text: m.label }));
      tr.appendChild(el("td", { text: count }));
      tr.appendChild(el("td", { text: m.canonical }));
      tr.appendChild(el("td", { text: m.where }));
      sb.appendChild(tr);
    });
    sum.appendChild(sb);
    var region = el("div", { role: "region", "aria-label": "COBI Collections current status", class: "ccl-sumwrap", tabindex: "0" });
    region.appendChild(sum);
    panel.appendChild(region);
    paintTip();
  }

  function more() {
    var tab = state.tab;
    var bag = bagFor(tab);
    var all = shownRows();
    if (state.visible < all.length) { state.visible += PAGE; paint(); return; }
    if (SERVER[tab] && !bag.done && !bag.loading) {
      state.visible += PAGE;
      loadTab(tab, true).then(paint);
    }
  }
  function pick(row) {
    state.picked[state.tab] = rowKey(state.tab, row);
    state.curateOpen = false;
    if (state.tab === "credentials") {
      state.openCred = row.mapTitle || row.title;
      state.aseShow = "all";
      setHash("credentials");
    }
    ensureCourseNarrative(row);
    paint();
  }
  /* Curate for a tab with an adapter: every press is a save. Confirm keeps the item as it stands; a cleaned-up
     title or a code only goes in through Edit, saved when the person presses Save (plan section 3a). */
  function curateDurable(tab, A, batch, queue, body) {
    var signed = saver().standing() === "signed_in";
    if (!signed) body.appendChild(signInBlock());
    if (!batch.length) { body.appendChild(el("p", { class: "ccl-empty", text: "Everything loaded in this list is curated." })); return; }
    var bar = el("div", { class: "ccl-tools" });
    bar.appendChild(el("span", { text: "Next " + batch.length + " of " + queue.length + " to curate" }));
    var confirmable = batch.filter(function (r) { return !A.confirm(r).error && !state.held[rowKey(tab, r)]; });
    if (signed && confirmable.length) {
      var all = el("button", { type: "button", class: "ccl-act", text: "Confirm all " + confirmable.length + " as they stand" });
      all.addEventListener("click", function () { act(tab, confirmable, "confirm"); });
      bar.appendChild(all);
    }
    body.appendChild(bar);
    batch.forEach(function (r, idx) {
      var rk = rowKey(tab, r);
      var card = el("div", { class: "ccl-card", "data-ccl-card": rk });
      card.appendChild(el("div", { class: "ccl-src", text: "#" + (idx + 1) + (state.held[rk] ? " · held: " + state.held[rk] : "") }));
      card.appendChild(el("div", { text: esc(r.title) + (esc(r.code) && tab === "subjects" ? " · " + esc(r.code) : "") }));
      if (signed && state.editing === rk) {
        var input = el("input", { class: "ccl-find", value: state.draft, "aria-label": A.editLabel });
        input.addEventListener("input", function () { state.draft = input.value; });
        card.appendChild(input);
        var save = el("button", { type: "button", class: "ccl-act", text: "Save" });
        save.addEventListener("click", function () { act(tab, [r], "edit", state.draft); });
        var cancel = el("button", { type: "button", class: "ccl-act ccl-quiet", text: "Cancel" });
        cancel.addEventListener("click", function () { state.editing = null; paint(); });
        card.appendChild(save);
        card.appendChild(cancel);
      } else if (signed && state.editingNote === rk) {
        var nIn = el("input", { class: "ccl-find", value: state.draftNote || "", "aria-label": "Note" });
        nIn.addEventListener("input", function () { state.draftNote = nIn.value; });
        card.appendChild(nIn);
        var nSave = el("button", { type: "button", class: "ccl-act", text: "Save note" });
        nSave.addEventListener("click", function () { act(tab, [r], "note", state.draftNote); });
        var nCancel = el("button", { type: "button", class: "ccl-act ccl-quiet", text: "Cancel" });
        nCancel.addEventListener("click", function () { state.editingNote = null; paint(); });
        card.appendChild(nSave);
        card.appendChild(nCancel);
      } else if (signed) {
        var ok = el("button", { type: "button", class: "ccl-act", text: "Confirm as it stands" });
        if (A.confirm(r).error || state.busy[rk]) ok.disabled = true;
        ok.addEventListener("click", function () { act(tab, [r], "confirm"); });
        var edit = el("button", { type: "button", class: "ccl-act ccl-quiet", text: "Edit" });
        edit.addEventListener("click", function () { state.editing = rk; state.draft = A.editValue(r); paint(); });
        card.appendChild(ok);
        card.appendChild(edit);
        if (tab === "subjects" && typeof A.note === "function") {
          var noteBtn = el("button", { type: "button", class: "ccl-act ccl-quiet", text: "Note" });
          noteBtn.addEventListener("click", function () { state.editingNote = rk; state.draftNote = esc(r.note); paint(); });
          card.appendChild(noteBtn);
        }
        var ai = el("button", { type: "button", class: "ccl-word", text: "AI Assist" });
        ai.addEventListener("click", function () { startAssist(tab, r, queue); });
        card.appendChild(ai);
        if (state.held[rk]) {
          var back = el("button", { type: "button", class: "ccl-word", text: "Take back hold" });
          back.addEventListener("click", function () { takeHold(tab, r); });
          card.appendChild(back);
        } else {
          var hold = el("button", { type: "button", class: "ccl-word", text: "Hold" });
          hold.addEventListener("click", function () {
            var note = typeof window.prompt === "function" ? window.prompt("Why hold it? (optional)", "") : "";
            if (note === null) return;
            act(tab, [r], "hold", note || "held");
          });
          card.appendChild(hold);
        }
      }
      if (state.msg[rk]) card.appendChild(el("p", { class: "ccl-cap", role: "status", text: state.msg[rk] }));
      body.appendChild(card);
    });
  }
  function refusalText(res) {
    var r = res && res.reason;
    if (r === "signed_out" || r === "phrase_only") return saver().SIGN_IN_TEXT;
    if (r === "lapsed") return "Your sign-in ended. Sign in again, then press it once more. Nothing was saved.";
    if (r === "nothing_of_yours") return "There was no save of yours to take back.";
    if (r === "empty") return "Nothing to save.";
    return "Not saved. The server did not accept it, so nothing changed.";
  }
  /* What a saved press changes on the page at once; the next load reads it back from the live rows. */
  function markSaved(tab, row, kind, plan, note) {
    var rk = rowKey(tab, row);
    if (kind === "hold") { state.held[rk] = note || "held"; return; }
    if (tab === "subjects" && kind === "note") { row.note = plan.shown; return; }
    delete state.held[rk];
    if (tab === "subjects") { row.code = row.primary = plan.shown; row.statusRaw = "Settled, confirmed by a person"; }
    else state.curated[rk] = plan.shown;
  }
  function withHoldCleared(tab, row, plan) {
    var a = adapterFor(tab);
    if (!state.held[rowKey(tab, row)]) return plan;
    return Object.assign({}, plan, { put: (plan.put || []).concat([{ course_id: a.holdKey ? a.holdKey(row) : a.key(row), field: "list_hold", value: "" }]) });
  }
  function sendPlans(tab, plans) {
    var S = saver(), puts = [], decides = [];
    plans.forEach(function (p) { puts = puts.concat(p.put || []); decides = decides.concat(p.decide || []); });
    var jobs = [];
    if (puts.length) jobs.push(S.put(puts));
    if (decides.length) jobs.push(S.decide("cr_reference_decisions", decides));
    return Promise.all(jobs).then(function (all) {
      var bad = all.filter(function (r) { return !r.ok; })[0];
      return bad || all[0] || { ok: false, reason: "empty" };
    });
  }
  function act(tab, rows, kind, text) {
    var a = adapterFor(tab);
    var plans = [], keep = [];
    rows.forEach(function (r) {
      var plan = kind === "confirm" ? a.confirm(r) : (kind === "edit" ? a.edit(r, text) : (kind === "note" && a.note ? a.note(r, text) : a.hold(r, text || "")));
      if (plan.error) { state.msg[rowKey(tab, r)] = plan.error; return; }
      /* Collision confirm is a save-time dialog. confirm()/edit() stay side-effect-free so paint() and AI Assist
         can ask whether a row is confirmable without popping window.confirm (COBIx, #5249). */
      if (tab === "subjects" && (kind === "confirm" || kind === "edit")) {
        var code = kind === "edit" ? esc(text).trim().toUpperCase() : esc(r.code).trim();
        if (canonCollision(r, code) === "declined") { state.msg[rowKey(tab, r)] = "The code was left as it stands."; return; }
      }
      /* A Confirm or Edit settles a held row, so the same batch files an empty hold for this person. The newest
         person's hold is the one that counts and an empty one reads as no hold, so the row stops showing held
         on the next load even when someone else held it, and nothing is deleted. */
      if (kind !== "hold" && kind !== "note") plan = withHoldCleared(tab, r, plan);
      plans.push(plan); keep.push(r);
    });
    if (!plans.length) { paint(); return Promise.resolve(); }
    keep.forEach(function (r) { var rk = rowKey(tab, r); state.busy[rk] = true; state.msg[rk] = "Saving…"; });
    paint();
    return sendPlans(tab, plans).then(function (res) {
      keep.forEach(function (r, i) {
        var rk = rowKey(tab, r);
        state.busy[rk] = false;
        if (res.ok) { markSaved(tab, r, kind, plans[i], text); state.msg[rk] = kind === "hold" ? "Held. Saved." : "Saved."; }
        else state.msg[rk] = refusalText(res);
        if (res.ok && kind === "note") state.editingNote = null;
      });
      if (res.ok) state.editing = null;
      paint();
    });
  }
  /* AI Assist, step 1 (Commons views retirement plan P0.4, section 3b): group like items from rules, then a
     lightning round in this sidebar, one item at a time. No model call: the group comes from commons_assist.js
     (token Jaccard >= 0.6 AND the tab's same-tab signal, seed-centered, at most 25), and Copy prompt hands the whole
     group to an outside bot. Every save goes through CPL_COMMONS_SAVE as the signed-in person, never a bot cohort.
     An assisted save also files one row under its own prefix, _ASSIST::<tab>::<key> field assist_via, value
     { via: "ai-assist", score, seed, at }, so an audit can tell assisted saves apart and no build that reads the
     tab's own key ever sees it. */
  var ASSIST_SIGNAL = {
    /* Subjects has no same-tab signal for a discipline still to curate: the code is the thing being decided, and
       every discipline with one is already settled (247 of 247 on 2026-12-20). The round holds the seed alone. */
    subjects: { label: "a shared signal", none: "Subjects has no signal to group disciplines by, so the round holds this one alone.",
      title: function (r) { return esc(r.title); },
      related: function () { return null; } },
    crs: { label: "the same topic family",
      title: function (r) { return assist().topic(esc(r.title)); },
      related: function (seed, items) {
        var X = assist(), t = ASSIST_SIGNAL.crs.title;
        var fam = X.familyOf(t(seed), items.map(t));
        return function (r) { return fam(t(r)); };
      } },
    /* P0.4c (S847): the tabs without a save adapter group too, and their round is read-only: Copy prompt is the
       action. A signal() string groups items that share it; an empty one holds the seed alone. TOP is never a
       signal (Rule 7). Courses: the M-ID's code family. Credentials: the issuer. Exhibits: the issuer, where the
       classified exhibit records (kb/cer_classified.json) name exactly one for the unified title. */
    courses: { label: "the same code family", none: "This course has no code family to group by, so the round holds it alone.",
      title: function (r) { return esc(r.title); },
      signal: function (r) { return esc(r.primary); },
      detail: function (r) { return esc(r.code); } },
    credentials: { label: "the same issuer", none: "This credential names no issuer, so the round holds it alone.",
      title: function (r) { return esc(r.title); },
      signal: function (r) { return esc(r.also).trim().toLowerCase(); },
      detail: function (r) { return esc(r.also); } },
    exhibits: { label: "the same issuer", none: "No classified record names one issuer for this exhibit, so the round holds it alone.",
      title: function (r) { return esc(r.title); },
      prepare: function () { return exhibitIssuers(); },
      signal: function (r) { return (state.exhibitIssuers && state.exhibitIssuers[esc(r.title)]) || ""; },
      detail: function (r) { return (state.exhibitIssuers && state.exhibitIssuers[esc(r.title)]) || ""; } }
  };
  /* Every other tab has no second signal yet, and shared words alone never group (COBIx's guard on #5140). */
  var ASSIST_NONE = { label: "a shared signal", none: "This list has no signal to group by yet, so the round holds this item alone.",
    title: function (r) { return esc(r.title); }, related: function () { return null; } };
  function assistSignal(tab) { return ASSIST_SIGNAL[tab] || ASSIST_NONE; }
  /* The unified exhibit title's issuer, read once, on the first AI Assist press on Exhibits: kept only where the
     classified records give one issuer (2026-12-20: 842 of 3,193 titles; 31 name two or more and stay out). */
  function exhibitIssuers() {
    if (state.exhibitIssuers) return Promise.resolve(state.exhibitIssuers);
    return getJSON("kb/cer_classified.json").then(function (j) {
      var by = {}, recs = (j && j.records) || {};
      Object.keys(recs).forEach(function (k) {
        var r = recs[k], u = r && esc(r.unified_title), iss = r && esc(r.issuing_agency).trim();
        if (!u || !iss) return;
        (by[u] = by[u] || {})[iss] = true;
      });
      var out = {};
      Object.keys(by).forEach(function (u) { var names = Object.keys(by[u]); if (names.length === 1) out[u] = names[0]; });
      state.exhibitIssuers = out;
      return out;
    }).catch(function () { state.exhibitIssuers = {}; return state.exhibitIssuers; });
  }
  function assist() { return window.CPL_COMMONS_ASSIST || null; }
  function loadAssist() {
    var X = assist();
    if (X && X.foldsReady()) return Promise.resolve(X);
    return new Promise(function (res) {
      function done() {
        var Y = assist();
        if (!Y) { res(null); return; }
        Y.loadFolds(courseAsset(Y.FOLDS_PATH)).then(function (ok) { res(ok ? Y : null); });
      }
      if (X) { done(); return; }
      if (window.CPL_TABS && CPL_TABS.loadScript) { CPL_TABS.loadScript("commons_assist.js", "CPL_COMMONS_ASSIST", done); return; }
      var sc = document.createElement("script");
      sc.src = courseAsset("commons_assist.js");
      sc.onload = done; sc.onerror = done;
      document.head.appendChild(sc);
    });
  }
  function assistKey(tab, row) { var a = ADAPTERS[tab]; return "_ASSIST::" + tab + "::" + (a.holdKey ? a.holdKey(row) : a.key(row)); }
  /* Seed a group from one item and open the round. The pool is the tab's Curate queue as loaded: uncurated,
     unheld rows only. */
  function startAssist(tab, seed, queue) {
    state.assist = { tab: tab, loading: true, members: [], i: 0, log: [], msg: "", rest: false, error: "" };
    paint();
    return loadAssist().then(function (X) {
      var st = state.assist;
      if (!st || st.tab !== tab) return;
      st.loading = false;
      if (!X) { st.error = "The grouping rules did not load, so AI Assist cannot group items. Reload the page to try again."; paint(); return; }
      var sig = assistSignal(tab);
      return (sig.prepare ? sig.prepare() : Promise.resolve()).then(function () {
        if (state.assist !== st) return;
        var pool = queue.filter(function (r) { return !state.held[rowKey(tab, r)]; });
        var opts = { title: sig.title, key: function (r) { return rowKey(tab, r); } }, alone;
        if (sig.signal) { opts.signal = sig.signal; alone = !sig.signal(seed); }
        else { var related = sig.related(seed, pool); opts.related = related || function () { return false; }; alone = !related; }
        st.seedTitle = esc(seed.title);
        st.members = X.group(seed, pool, opts);
        if (alone) st.msg = sig.none || "Nothing to group by, so the round holds this item alone.";
        paint();
      });
    });
  }
  function assistPrompt(tab) {
    var st = state.assist, sig = assistSignal(tab);
    return assist().prompt(META[tab].label, st.members, { title: function (r) { return esc(r.title); }, signalLabel: sig.label,
      detail: function (r) { return tab === "subjects" ? (esc(r.code) ? "code " + esc(r.code) : "no code yet") : (sig.detail ? sig.detail(r) : ""); } });
  }
  function copyAssist(tab, pre, said) {
    var text = assistPrompt(tab), Cb = navigator.clipboard;
    pre.textContent = text;
    if (Cb && Cb.writeText) {
      Cb.writeText(text).then(function () { said.textContent = "Copied. Paste it in the area bot and take the lightning round from there."; },
        function () { said.textContent = "Copy was blocked. Select the prompt below and copy it."; });
    } else said.textContent = "Select the prompt below and copy it.";
  }
  /* One press in the round. kind: accept (Confirm as it stands), change (Edit with the typed text), hold, skip. */
  function assistAct(tab, kind, text) {
    var st = state.assist, m = st.members[st.i];
    if (!m) return Promise.resolve();
    if (kind === "skip") { st.log.push({ kind: "skip", i: st.i }); st.i++; st.editing = false; paint(); return Promise.resolve(); }
    var a = adapterFor(tab), r = m.item, rk = rowKey(tab, r);
    var plan = kind === "accept" ? a.confirm(r) : (kind === "change" ? a.edit(r, text) : a.hold(r, text || "held"));
    if (plan.error) { st.msg = plan.error; paint(); return Promise.resolve(); }
    if (tab === "subjects" && (kind === "accept" || kind === "change")) {
      var code = kind === "change" ? esc(text).trim().toUpperCase() : esc(r.code).trim();
      if (canonCollision(r, code) === "declined") { st.msg = "The code was left as it stands."; paint(); return Promise.resolve(); }
    }
    if (kind !== "hold") plan = withHoldCleared(tab, r, plan);
    var before = { code: r.code, primary: r.primary, statusRaw: r.statusRaw, curated: state.curated[rk], held: state.held[rk] };
    st.busy = true; st.msg = "Saving…"; paint();
    return sendPlans(tab, [plan]).then(function (res) {
      st.busy = false;
      if (!res.ok) { st.msg = refusalText(res); paint(); return; }
      var saveKind = kind === "hold" ? "hold" : (kind === "accept" ? "confirm" : "edit");
      markSaved(tab, r, saveKind, plan, text);
      var entry = { kind: saveKind, i: st.i, row: r, before: before, plan: plan };
      st.log.push(entry); st.i++; st.editing = false;
      st.msg = kind === "hold" ? "Held. Saved." : "Saved.";
      paint();
      if (saveKind === "hold") return;
      return saver().put([{ course_id: assistKey(tab, r), field: "assist_via",
        value: { via: "ai-assist", score: m.score, seed: st.seedTitle, at: new Date().toISOString() } }]).then(function (v) {
        entry.via = !!v.ok;
        if (!v.ok) { st.msg = "Saved. The note that AI Assist helped did not save."; paint(); }
      });
    });
  }
  /* Accept the rest: the remaining values are shown first, then saved in one batch. */
  function assistRest(tab) {
    var st = state.assist, a = adapterFor(tab);
    var rest = st.members.slice(st.i).filter(function (m) { return !a.confirm(m.item).error; });
    if (!rest.length) return Promise.resolve();
    var befores = rest.map(function (m) { var r = m.item, rk = rowKey(tab, r);
      return { code: r.code, primary: r.primary, statusRaw: r.statusRaw, curated: state.curated[rk], held: state.held[rk] }; });
    st.busy = true; paint();
    return act(tab, rest.map(function (m) { return m.item; }), "confirm").then(function () {
      st.busy = false; st.rest = false;
      var saved = rest.filter(function (m) { return state.msg[rowKey(tab, m.item)] === "Saved."; });
      var entries = saved.map(function (m) { var e = { kind: "confirm", i: st.members.indexOf(m), row: m.item, batch: true,
        before: befores[rest.indexOf(m)] }; st.log.push(e); return e; });
      st.i = st.members.length;
      st.msg = saved.length === rest.length ? "Saved " + saved.length + "." : "Saved " + saved.length + " of " + rest.length + "; the rest show why on their cards.";
      paint();
      if (!saved.length) return;
      return saver().put(saved.map(function (m) { return { course_id: assistKey(tab, m.item), field: "assist_via",
        value: { via: "ai-assist", score: m.score, seed: st.seedTitle, at: new Date().toISOString(), batch: true } }; })).then(function (v) {
        entries.forEach(function (e) { e.via = !!v.ok; });
        if (!v.ok) { st.msg += " The note that AI Assist helped did not save."; paint(); }
      });
    });
  }
  /* Undo the last press. A skip steps back. A Subjects code or any hold is taken back (only the reviewer's own
     rows are deleted). A CR confirm is a cr_reference_decisions row, which this page does not delete, so it is
     changed with Edit instead and Undo says so. */
  function assistUndo(tab) {
    var st = state.assist, e = st.log[st.log.length - 1];
    if (!e) return Promise.resolve();
    if (e.kind === "skip") { st.log.pop(); st.i = e.i; st.msg = ""; paint(); return Promise.resolve(); }
    if (tab === "crs" && e.kind !== "hold") { st.msg = "A CR confirm cannot be undone here. Change it with Edit in Curate."; paint(); return Promise.resolve(); }
    var a = adapterFor(tab), r = e.row, rk = rowKey(tab, r);
    var keys = e.kind === "hold" ? [{ course_id: a.holdKey ? a.holdKey(r) : a.key(r), field: "list_hold" }]
      : [{ course_id: a.key(r), field: "canonical_subj4" }, { course_id: assistKey(tab, r), field: "assist_via" }];
    st.busy = true; paint();
    return saver().take(keys).then(function (res) {
      st.busy = false;
      if (!res.ok) { st.msg = refusalText(res); paint(); return; }
      st.log.pop();
      /* The save cleared a hold (withHoldCleared), so Undo files that hold again under this person. */
      if (e.kind !== "hold" && e.before && e.before.held) saver().put([saver().holdRow(a.holdKey ? a.holdKey(r) : a.key(r), e.before.held)]);
      if (e.before) { r.code = e.before.code; r.primary = e.before.primary; r.statusRaw = e.before.statusRaw;
        if (e.before.curated) state.curated[rk] = e.before.curated; else delete state.curated[rk];
        if (e.before.held) state.held[rk] = e.before.held; else delete state.held[rk]; }
      else { delete state.curated[rk]; delete state.held[rk]; }
      if (!e.batch) st.i = e.i;
      st.msg = "Undone. Your save was taken back.";
      paint();
    });
  }
  // score is 0-100 (commons_assist.js rounds j * 100); confBar takes 0-1 and multiplies by 100.
  function bar100(score) {
    var C = window.CPL_COMMONS;
    if (C && typeof C.confBar === "function") { try { var n = C.confBar(score / 100, "Match with the item you started from"); if (n && n.nodeType) return n; } catch (e) { /* fall back to the number */ } }
    return el("span", { class: "ccl-cap", text: "Match " + score + " of 100" });
  }
  /* P0.4c: a tab with no save adapter gets the group and Copy prompt; nothing in it saves from the page. */
  function assistReadOnly(tab, body) {
    var st = state.assist;
    var head = el("div", { class: "ccl-tools" });
    var close = el("button", { type: "button", class: "ccl-word", text: "Back to Curate" });
    close.addEventListener("click", function () { state.assist = null; paint(); });
    head.appendChild(el("span", { text: "AI Assist" }));
    head.appendChild(close);
    body.appendChild(head);
    if (st.loading) { body.appendChild(el("p", { class: "ccl-empty", role: "status", text: "Grouping like items." })); return; }
    if (st.error) { body.appendChild(el("p", { class: "ccl-empty", role: "status", text: st.error })); return; }
    var n = st.members.length, sig = assistSignal(tab);
    body.appendChild(el("p", { class: "ccl-cap", text: n + " like item" + (n === 1 ? "" : "s") + ", grouped by shared words and " + sig.label + "." }));
    if (st.msg) body.appendChild(el("p", { class: "ccl-cap", role: "status", text: st.msg }));
    body.appendChild(el("p", { class: "ccl-cap", text: "This list does not save from the page yet. Copy the prompt and work the group with the area bot." }));
    var said = el("p", { class: "ccl-cap", role: "status" }), pre = el("pre", { class: "ccl-cap ccl-prompt" });
    var cp = el("button", { type: "button", class: "ccl-act", text: "Copy prompt" });
    cp.addEventListener("click", function () { copyAssist(tab, pre, said); });
    body.appendChild(el("p", {}, [cp]));
    body.appendChild(said);
    body.appendChild(pre);
    var list = el("ol", { class: "ccl-round", "aria-label": "The group" });
    st.members.forEach(function (m, i) {
      var li = el("li");
      var d = sig.detail ? sig.detail(m.item) : "";
      li.appendChild(el("div", { text: esc(m.item.title) + (d ? " · " + d : "") + (i === 0 ? " (the item you started from)" : "") }));
      li.appendChild(bar100(m.score));
      list.appendChild(li);
    });
    body.appendChild(list);
  }
  function assistPanel(tab, body) {
    var st = state.assist, signed = saver().standing() === "signed_in", a = adapterFor(tab);
    var head = el("div", { class: "ccl-tools" });
    var close = el("button", { type: "button", class: "ccl-word", text: "Back to Curate" });
    close.addEventListener("click", function () { state.assist = null; paint(); });
    head.appendChild(el("span", { text: "AI Assist" }));
    head.appendChild(close);
    body.appendChild(head);
    if (st.loading) { body.appendChild(el("p", { class: "ccl-empty", role: "status", text: "Grouping like items." })); return; }
    if (st.error) { body.appendChild(el("p", { class: "ccl-empty", role: "status", text: st.error })); return; }
    var n = st.members.length;
    body.appendChild(el("p", { class: "ccl-cap", text: n + " like item" + (n === 1 ? "" : "s") + ", grouped by shared words and " + assistSignal(tab).label + ". Nothing saves until you press." }));
    var said = el("p", { class: "ccl-cap", role: "status" }), pre = el("pre", { class: "ccl-cap ccl-prompt" });
    var cp = el("button", { type: "button", class: "ccl-word", text: "Copy prompt" });
    cp.addEventListener("click", function () { copyAssist(tab, pre, said); });
    body.appendChild(el("p", {}, [cp]));
    body.appendChild(said);
    body.appendChild(pre);
    if (!signed) body.appendChild(signInBlock());
    var round = el("div", { class: "ccl-round", role: "group", "aria-label": "Lightning round", tabindex: "0" });
    if (st.i >= n) {
      round.appendChild(el("p", { class: "ccl-empty", text: "Round done. " + st.log.filter(function (e) { return e.kind !== "skip"; }).length + " saved or held." }));
      var undoLast = el("button", { type: "button", class: "ccl-word", text: "Undo", "aria-keyshortcuts": "u", title: "Key: u" });
      if (st.busy || !st.log.length) undoLast.disabled = true;
      undoLast.addEventListener("click", function () { assistUndo(tab); });
      round.appendChild(undoLast);
    } else if (st.rest) {
      var rest = st.members.slice(st.i).filter(function (m) { return !a.confirm(m.item).error; });
      round.appendChild(el("p", { text: "Accept the rest: these " + rest.length + " values save as they stand." }));
      var ul = el("ul", { class: "ccl-cap" });
      rest.forEach(function (m) { ul.appendChild(el("li", { text: esc(m.item.title) + (tab === "subjects" ? " · " + esc(m.item.code) : "") })); });
      round.appendChild(ul);
      var go = el("button", { type: "button", class: "ccl-act", text: "Save these " + rest.length });
      if (!rest.length || st.busy || !signed) go.disabled = true;
      go.addEventListener("click", function () { assistRest(tab); });
      var no = el("button", { type: "button", class: "ccl-word", text: "Back to the round" });
      no.addEventListener("click", function () { st.rest = false; paint(); });
      round.appendChild(go); round.appendChild(no);
    } else {
      var m = st.members[st.i], r = m.item;
      round.appendChild(el("div", { class: "ccl-src", text: "Item " + (st.i + 1) + " of " + n + (st.i === 0 ? ", the item you started from" : "") }));
      round.appendChild(el("div", { text: esc(r.title) + (tab === "subjects" && esc(r.code) ? " · " + esc(r.code) : "") }));
      round.appendChild(bar100(m.score));
      if (st.editing) {
        var input = el("input", { class: "ccl-find", value: st.draft, "aria-label": a.editLabel });
        input.addEventListener("input", function () { st.draft = input.value; });
        input.addEventListener("keydown", function (ev) { if (ev.key === "Enter") assistAct(tab, "change", st.draft); });
        round.appendChild(input);
        var sv = el("button", { type: "button", class: "ccl-act", text: "Save" });
        sv.addEventListener("click", function () { assistAct(tab, "change", st.draft); });
        var cn = el("button", { type: "button", class: "ccl-word", text: "Cancel" });
        cn.addEventListener("click", function () { st.editing = false; paint(); });
        round.appendChild(sv); round.appendChild(cn);
      } else {
        var acts = el("div", { class: "ccl-tools" });
        function btn(label, key, fn, off, cls) {
          var b = el("button", { type: "button", class: cls || "ccl-word", text: label, "aria-keyshortcuts": key, title: "Key: " + key });
          if (off) b.disabled = true;
          b.addEventListener("click", fn);
          acts.appendChild(b);
        }
        var busy = st.busy || !signed;
        btn("Accept", "a", function () { assistAct(tab, "accept"); }, busy || !!a.confirm(r).error, "ccl-act");
        btn("Change", "c", function () { st.editing = true; st.draft = a.editValue(r); paint(); }, busy);
        btn("Skip", "s", function () { assistAct(tab, "skip"); }, st.busy);
        btn("Hold", "h", function () {
          var note = typeof window.prompt === "function" ? window.prompt("Why hold it? (optional)", "") : "";
          if (note === null) return;
          assistAct(tab, "hold", note || "held");
        }, busy);
        btn("Undo", "u", function () { assistUndo(tab); }, st.busy || !st.log.length);
        if (n - st.i > 1) btn("Accept the rest", "r", function () { st.rest = true; paint(); }, busy);
        round.appendChild(acts);
        round.appendChild(el("p", { class: "ccl-cap", text: "Keys: a Accept, c Change, s Skip, h Hold, u Undo, r Accept the rest." }));
      }
    }
    if (st.msg) round.appendChild(el("p", { class: "ccl-cap", role: "status", text: st.msg }));
    round.addEventListener("keydown", function (ev) {
      if (ev.target && /^(INPUT|TEXTAREA)$/.test(ev.target.tagName)) return;
      var k = (ev.key || "").toLowerCase(), want = { a: "Accept", c: "Change", s: "Skip", h: "Hold", u: "Undo", r: "Accept the rest" }[k];
      if (!want) return;
      var b = Array.prototype.filter.call(round.querySelectorAll("button"), function (x) { return x.textContent === want && !x.disabled; })[0];
      if (b) { ev.preventDefault(); b.click(); }
    });
    body.appendChild(round);
  }
  function takeHold(tab, row) {
    var a = adapterFor(tab), rk = rowKey(tab, row);
    var key = a.holdKey ? a.holdKey(row) : a.key(row);
    state.busy[rk] = true; paint();
    return saver().take([{ course_id: key, field: "list_hold" }]).then(function (res) {
      state.busy[rk] = false;
      if (res.ok) { delete state.held[rk]; state.msg[rk] = "Hold taken back."; }
      else state.msg[rk] = refusalText(res);
      paint();
    });
  }
  function signInBlock() {
    var box = el("div", { class: "ccl-card", "data-ccl-signin": "1" });
    box.appendChild(el("p", { class: "ccl-dd", text: saver().SIGN_IN_TEXT }));
    var spot = el("div");
    box.appendChild(spot);
    if (window.CPL_REVIEWER_SIGNIN && typeof CPL_REVIEWER_SIGNIN.mountInto === "function") {
      try { CPL_REVIEWER_SIGNIN.mountInto(spot, { title: "Sign in to save", blurb: "A one-time link sent to your email. Your address must be on the reviewer list.", returnTab: "commons" }); } catch (e) { /* the header control still signs in */ }
    } else spot.appendChild(el("p", { class: "ccl-cap", text: "Sign in from the control in COBI's header." }));
    return box;
  }

  function sidebar(tab, meta, shown, queue) {
    var aside = el("aside", { class: "ccl-side", "aria-label": state.curateOpen ? "Curate" : "Details" });
    aside.style.width = state.widths.side + "px";
    aside.style.flex = "0 0 " + state.widths.side + "px";
    if (state.curateOpen) {
      var head = el("div", { class: "ccl-side-h" });
      head.appendChild(document.createTextNode("Curate · " + meta.label + " (" + queue.length + " left)"));
      var back = el("button", { type: "button", class: "ccl-word", text: "Details" });
      back.addEventListener("click", function () { state.curateOpen = false; paint(); });
      head.appendChild(back);
      aside.appendChild(head);
      var body = el("div", { class: "ccl-side-b" });
      var batch = queue.slice(0, 10);
      var A = adapterFor(tab);
      if (state.assist && state.assist.tab === tab && (A || !ADAPTERS[tab])) {
        if (A) assistPanel(tab, body); else assistReadOnly(tab, body);
        aside.appendChild(body);
        return aside;
      }
      if (A) {
        curateDurable(tab, A, batch, queue, body);
        aside.appendChild(body);
        return aside;
      }
      if (ADAPTERS[tab]) {
        /* A tab that saves live never falls through to the in-memory panel below: until commons_save.js is
           here, Curate shows that it is loading, and if it cannot load, says so (COBIx on #5147). */
        if (state.saverFailed) {
          body.appendChild(el("p", { class: "ccl-empty", role: "status",
            text: "The save tools did not load, so nothing here can be saved. Reload the page to try again." }));
        } else {
          body.appendChild(el("p", { class: "ccl-empty", role: "status", text: "Loading the save tools." }));
          loadSaver().then(function (S) {
            if (!S) state.saverFailed = true;
            if (state.host && state.tab === tab) paint();
          });
        }
        aside.appendChild(body);
        return aside;
      }
      if (!batch.length) body.appendChild(el("p", { class: "ccl-empty", text: "Everything loaded in this list is curated." }));
      else {
        var bar = el("div", { class: "ccl-tools" });
        bar.appendChild(el("span", { text: "Next " + batch.length + " of " + queue.length + " to curate" }));
        var all = el("button", { type: "button", class: "ccl-act", text: "Confirm all " + batch.length });
        all.addEventListener("click", function () {
          batch.forEach(function (r) { state.curated[rowKey(tab, r)] = rowProposed(tab, r) || r.title; });
          state.editing = null;
          paint();
        });
        bar.appendChild(all);
        body.appendChild(bar);
        batch.forEach(function (r, idx) {
          var rk = rowKey(tab, r);
          var card = el("div", { class: "ccl-card" });
          card.appendChild(el("div", { class: "ccl-src", text: "#" + (idx + 1) + (state.held[rk] ? " · held" : "") + " · Raw: " + r.title }));
          if (state.editing === rk) {
            var input = el("input", { class: "ccl-find", value: state.draft, "aria-label": "Canonical title" });
            input.addEventListener("input", function () { state.draft = input.value; });
            card.appendChild(input);
            var save = el("button", { type: "button", class: "ccl-act", text: "Save & Curate" });
            save.addEventListener("click", function () {
              state.curated[rk] = (state.draft || rowProposed(tab, r) || r.title).trim();
              state.editing = null;
              paint();
            });
            var cancel = el("button", { type: "button", class: "ccl-act ccl-quiet", text: "Cancel" });
            cancel.addEventListener("click", function () { state.editing = null; paint(); });
            card.appendChild(save);
            card.appendChild(cancel);
          } else {
            card.appendChild(el("div", { text: rowProposed(tab, r) }));
            var ok = el("button", { type: "button", class: "ccl-act", text: "Confirm" });
            ok.addEventListener("click", function () { state.curated[rk] = rowProposed(tab, r) || r.title; paint(); });
            var edit = el("button", { type: "button", class: "ccl-act ccl-quiet", text: "Edit" });
            edit.addEventListener("click", function () { state.editing = rk; state.draft = rowProposed(tab, r); paint(); });
            var hold = el("button", { type: "button", class: "ccl-word", text: "Hold" });
            hold.addEventListener("click", function () { state.held[rk] = true; state.editing = null; paint(); });
            var ai = el("button", { type: "button", class: "ccl-word", text: "AI Assist" });
            ai.addEventListener("click", function () { startAssist(tab, r, queue); });
            card.appendChild(ok);
            card.appendChild(edit);
            card.appendChild(hold);
            card.appendChild(ai);
          }
          body.appendChild(card);
        });
      }
      aside.appendChild(body);
      return aside;
    }
    var selected = null;
    shown.forEach(function (r) { if (rowKey(tab, r) === state.picked[tab]) selected = r; });
    if (!selected && shown.length && !(tab === "credentials" && state.openCred)) selected = shown[0];
    if (!selected && tab === "credentials" && state.openCred) {
      aside.appendChild(el("div", { class: "ccl-side-h", text: state.openCred }));
      var miss = el("div", { class: "ccl-side-b" });
      if (!(state.ase && state.ase.creds[state.ase.resolve(state.openCred)])) {
        miss.appendChild(el("p", { class: "ccl-dd", role: "status", text: "No ASE certification in the reference is named " + state.openCred + ". Pick one from the list." }));
      }
      var orphan = aseSidebar(null);
      if (orphan) miss.appendChild(orphan);
      aside.appendChild(miss);
      return aside;
    }
    if (!selected) {
      aside.appendChild(el("div", { class: "ccl-side-b ccl-empty", text: "Open a row to see its details here." }));
      return aside;
    }
    if (!state.picked[tab]) state.picked[tab] = rowKey(tab, selected);
    ensureCourseNarrative(selected);
    aside.appendChild(el("div", { class: "ccl-side-h", text: rowTitle(tab, selected) }));
    var body2 = el("div", { class: "ccl-side-b" });
    function addItem(label, value, node) {
      var block = el("div");
      block.appendChild(el("div", { class: "ccl-dt" }, [glossaryNode(label)]));
      if (node) block.appendChild(node);
      else block.appendChild(el("p", { class: "ccl-dd", text: value }));
      body2.appendChild(block);
    }
    addItem("Status", rowStatus(tab, selected));
    if (rowStatus(tab, selected) === "Not curated") addItem("Proposed title", rowProposed(tab, selected));
    // Sam, 2026-12-19: Subjects shows no Detail line; Status says all a reader needs.
    if (tab !== "subjects") addItem("Detail", state.curated[rowKey(tab, selected)] ? "Curated in this session" : cleanDetail(selected.statusRaw));
    if (selected.entryUrl && meta.codeLabel) {
      var a = el("a", { href: selected.entryUrl, target: "_blank", rel: "noopener noreferrer", text: entryLabel(selected.entryUrl) });
      a.setAttribute("aria-label", entryLabel(selected.entryUrl) + ", opens in a new tab");
      var p = el("p", { class: "ccl-dd" });
      p.appendChild(a);
      addItem(meta.codeLabel, "", p);
    } else if (selected.code && meta.codeLabel) addItem(meta.codeLabel, selected.code);
    if (selected.primary) addItem("Primary subject", selected.primary);
    if (tab === "subjects" && selected.note) addItem("Note", selected.note);
    if (selected.secondary) addItem("Secondary subjects", selected.secondary);
    narrativeBlocks(selected).forEach(function (n) { body2.appendChild(n); });
    (selected.fields || []).forEach(function (f) {
      if (f.label === "Reviewed by" || /email/i.test(f.label)) return;
      addItem(f.label, f.value);
    });
    addItem("Official list", meta.canonical);
    addItem("Source", meta.source);
    addItem("What depends on this list", meta.relies);
    if (tab === "credentials") {
      var aseBlock = aseSidebar(selected);
      if (aseBlock) body2.appendChild(aseBlock);
    }
    if (selected.basis && selected.basis.length) {
      var bnode = el("div");
      selected.basis.forEach(function (line) { bnode.appendChild(el("p", { class: "ccl-dd", text: line })); });
      addItem("Basis", "", bnode);
    }
    aside.appendChild(body2);
    return aside;
  }

  function aseSidebar(selected) {
    var M = state.ase;
    if (!M) return null;
    var title = (selected && (selected.mapTitle || aseMatchTitle(M, selected))) || "";
    if (!title && state.openCred) title = M.resolve(state.openCred) || state.openCred;
    var c = title ? M.creds[title] : null;
    if (!c) return null;
    var box = el("div", { class: "ccl-ase", id: "ccl-ase" });
    box.appendChild(el("div", { class: "ccl-dt", text: "Where this ASE certification can count" }));
    box.appendChild(el("p", { class: "ccl-ase-stamp", id: "ccl-ase-stamp" }, [
      "Best effort. Read from public records: MAP's exhibits and articulations (read " + aseDay(M.read.adoption) +
      "), CPL-AI's course ratings (read " + aseDay(M.read.ai) +
      "). A college's faculty decide whether to award credit; this list shows what we found and how to ask."
    ]));
    box.appendChild(el("p", { class: "ccl-dd", id: "ccl-ase-issuer", text: "Issued by " + c.issuer + "." }));
    var n = aseTally(M, c);
    var figs = el("div", { class: "ccl-ase-figs", role: "group", "aria-label": "Show colleges by state" });
    [["all", "All " + fmt(M.colleges.length) + " colleges"]].concat(ASE_ORDER.map(function (k) {
      return [k, ASE_STATES[k].word + ": " + fmt(n[k])];
    })).forEach(function (f) {
      var b = el("button", { type: "button", class: "ccl-word", "data-ase-show": f[0], "aria-pressed": state.aseShow === f[0] ? "true" : "false", text: f[1] });
      b.addEventListener("click", function () { state.aseShow = f[0]; paint(); });
      figs.appendChild(b);
    });
    box.appendChild(figs);
    var body = el("tbody");
    var all = M.colleges.map(function (col) { return [col, asePair(M, c, col)]; });
    all.sort(function (a, b) {
      return ASE_ORDER.indexOf(a[1].state) - ASE_ORDER.indexOf(b[1].state) || (ASE_RANK[a[1].level] || 0) - (ASE_RANK[b[1].level] || 0) || a[0].localeCompare(b[0]);
    });
    all.filter(function (r) { return state.aseShow === "all" || r[1].state === state.aseShow; }).forEach(function (r) {
      body.appendChild(aseCollegeRow(M, c, r[0], r[1]));
    });
    if (!body.children.length) body.appendChild(el("tr", null, [el("td", { colspan: "3", text: "No college is in this state." })]));
    var tbl = el("table", { class: "ccl-ase-table", id: "ccl-ase-colleges" }, [
      el("caption", { class: "ccl-src", text: "Every college and what we found for " + c.title }),
      el("thead", null, [el("tr", null, [
        el("th", { scope: "col", text: "College" }),
        el("th", { scope: "col", text: "What we found" }),
        el("th", { scope: "col", text: "Why, and where it comes from" })
      ])]),
      body
    ]);
    box.appendChild(el("div", { class: "ccl-ase-wrap", role: "region", "aria-label": "Colleges for " + c.title, tabindex: "0" }, [tbl]));
    box.appendChild(el("p", { class: "ccl-dd", id: "ccl-ase-ask", text: "Ask the college's credit for prior learning office to review the ASE certificate. MAP's Request CPL Review is not linked here yet: we cannot yet read which colleges have it on." }));
    var gaps = aseGaps(M);
    box.appendChild(gaps);
    return box;
  }
  function aseCollegeRow(M, c, college, p) {
    var why = el("td", { class: "ccl-ase-why" });
    var what = el("td", null, [el("span", { class: "ccl-ase-state", text: ASE_STATES[p.state].word })]);
    if (p.state === "credit") {
      var lines = p.credit.lines.slice(0, 3).map(function (l) { return l[0] + (l[1] ? " (" + l[1] + ")" : ""); });
      var units = p.credit.units == null ? "" : (Math.round(Number(p.credit.units) * 10) / 10) + (Number(p.credit.units) === 1 ? " unit" : " units");
      why.appendChild(el("p", { text: (units ? units + ": " : "") + (lines.join("; ") || "the course is not named") + "." }));
      var src = el("p", { class: "ccl-ase-src" }, ["Source: MAP's articulations, read " + aseDay(M.read.adoption) + "."]);
      if (p.exhibit && window.CPL_MAP_LINKS && CPL_MAP_LINKS.url) {
        src.appendChild(document.createTextNode(" "));
        src.appendChild(el("a", { href: CPL_MAP_LINKS.url(p.exhibit), target: "_blank", rel: "noopener", text: "See it in MAP" }));
      }
      why.appendChild(src);
    } else if (p.state === "likely") {
      what.appendChild(el("span", { text: " " + ASE_LEVELS[p.level] }));
      p.reasons.forEach(function (r) { why.appendChild(el("p", { "data-reason": r.kind, text: r.text })); });
      var bits = p.reasons.map(function (r) { return r.kind === "ai" ? "CPL-AI's ratings, read " + aseDay(M.read.ai) : "MAP's articulations at other colleges, read " + aseDay(M.read.adoption); });
      why.appendChild(el("p", { class: "ccl-ase-src", text: "Source: " + bits.join("; ") + "." }));
    } else {
      why.appendChild(el("p", { class: "ccl-ase-quiet", text: "No credit listed and no course rated or matched yet." }));
    }
    return el("tr", { "data-college": college, "data-state": p.state }, [el("th", { scope: "row", text: college }), what, why]);
  }
  function aseGaps(M) {
    var noAi = M.list.filter(function (c) { return !Object.keys(c.ai).length; }).length;
    var noEx = M.list.filter(function (c) { return !Object.keys(c.credit).length; }).length;
    var credit = 0, noSrc = 0;
    M.list.forEach(function (c) { Object.keys(c.credit).forEach(function (col) { credit++; if (!aseExhibitFor(M, c, col)) noSrc++; }); });
    var items = [
      "Request CPL Review: no table we hold says which colleges have it on, so the page links it nowhere. MAP holds that state.",
      "The colleges are the " + fmt(M.colleges.length) + " in the adoption file; MAP's own count is for MAP and ITPI to confirm.",
      fmt(noEx) + " of " + fmt(M.list.length) + " ASE certifications have no college listing credit, so every college reads a likely match or no answer for them.",
      fmt(noAi) + " of " + fmt(M.list.length) + " ASE certifications have no CPL-AI rating, so a likely match for them rests on the common course alone.",
      fmt(noSrc) + " of " + fmt(credit) + " listed credits have no MAP exhibit page found for that college (MAP's list was checked " + aseDay(M.read.map) + ").",
      "A likely match reads two signals so far: CPL-AI's rating and the common course. The full list of signals is still to be built.",
      "MAP does not yet record whether a credit by exam is mirrored, or an apprenticeship path, so neither shows."
    ];
    return el("div", { id: "ccl-ase-gaps" }, [
      el("div", { class: "ccl-dt", text: "What this page cannot show yet" }),
      el("ul", { class: "ccl-ase-gaps" }, items.map(function (t) { return el("li", { text: t }); }))
    ]);
  }

  function boot(root, tab, opts) {
    state.host = root;
    state.noted = opts && opts.noted;
    var raw = tab || "subjects";
    var slash = raw.indexOf("/");
    var next = slash < 0 ? raw : raw.slice(0, slash);
    var rest = slash < 0 ? "" : raw.slice(slash + 1);
    if (TABS.indexOf(next) < 0) next = "subjects";
    var changed = state.tab !== next || (next === "credentials" && rest !== state.openCred);
    state.tab = next;
    state.openCred = next === "credentials" ? rest : "";
    if (changed) state.aseShow = "all";
    if (!session()) {
      root.textContent = "";
      var gate = el("div", { class: "ccl", "data-ccl-root": "1" });
      gate.appendChild(el("h2", { text: "Canonical lists" }));
      gate.appendChild(el("p", { class: "ccl-cap", text: "These lists are team working material. A reviewer magic link also opens this page." }));
      if (window.CPL_TEAM_PHRASE && typeof CPL_TEAM_PHRASE.lockedBanner === "function") {
        gate.appendChild(CPL_TEAM_PHRASE.lockedBanner({
          what: "Canonical lists are team working material. A reviewer magic link also opens this page. The lists"
        }));
      } else {
        var p = el("p", { "data-tp-locked": "", text: "You are not signed in. Unlock with the team phrase, or open a reviewer magic link. The About menu in the header holds the same box." });
        gate.appendChild(p);
      }
      root.appendChild(gate);
      return Promise.resolve(null);
    }
    if (FILTERS[state.tab] && !state.colleges) loadColleges().then(function () { if (state.host) paint(); });
    if (!state.subjCodes && FILTERS[state.tab]) loadSubjects().catch(function () { return null; });
    var bag = bagFor(state.tab);
    if (!bag.ready || changed) return loadTab(state.tab, false).then(function () { openPickedCredential(); paint(); prefetchCounts(); return true; });
    openPickedCredential();
    paint();
    prefetchCounts();
    return Promise.resolve(true);
  }

  function bootArg() {
    return state.tab + (state.tab === "credentials" && state.openCred ? "/" + state.openCred : "");
  }
  window.addEventListener("cpl-team-pass-unlocked", function () {
    if (state.host) boot(state.host, bootArg(), { noted: state.noted });
  });
  window.addEventListener("cpl-session-changed", function () {
    if (state.host) boot(state.host, bootArg(), { noted: state.noted });
  });

  window.CPL_CANONICAL_LISTS = {
    boot: boot,
    address: address,
    baseStatus: baseStatus,
    cleanDetail: cleanDetail,
    parseCourseIndex: parseCourseIndex,
    commonSubject: commonSubject,
    TABS: TABS
  };
})();
