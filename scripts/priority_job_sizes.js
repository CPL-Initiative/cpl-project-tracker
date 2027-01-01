/* One size for every job on the Priority List (Sam, 2026-12-31): "Re-rank the AI Assist panel by how much college data
   each job adds or connects, in one comparable unit ... Convert credentials before comparing them with courses."

   THE UNIT is a course of an active program at a college. A job says what it holds (its `covers`, set in
   commons_front.js jobItems) and this module turns that into the distinct active-program courses it adds data to or
   connects, so two items that reach the same course count it once:

     direct       a gap already counted in courses of active programs (kb/_catalog_coverage.py: objectives, SLOs).
     colleges     a college counts as its own active-program courses, the live count (kb/status/commons_data.json). Never an average.
     programs     a program counts as its courses in the state's program course file.
     pathways     a candidate pathway that lacks a stage counts as the courses of its program and of the programs that feed it
                  (kb/reference/cpl_pathways_candidates.json).
     mids         a common course counts as its member courses.
     codes        a local subject code at a college counts as the courses under it: a credit job (`band: "credit"`) the credit
                  courses alone, a noncredit job (`band: "noncredit"`) the noncredit and noncredit enhanced ones, and a job
                  about the whole code, which names no band, all of them.
     courses      a course counts as itself, where an active program at that college holds it.
     credentials  a credential or exhibit counts as the courses it is credited toward, or could be by the course match on
                  file (library/adopt/adopt_data.json `a` and `c`, library/adopt/adopt_more.json `ab` and `ax`).
     lacking      sources: at each college no more than its courses still short of an SLO or an objective.

   Every factor is computed here from committed files at build time; none is typed in. What cannot be computed returns
   null: the row reads "size not known" and sorts after the sized ones. Node only; scripts/build_priority_items.js uses it.
   Guard: tests/priority_job_sizes.test.js. */
"use strict";
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const credentialKey = require("../credential_key.js").key;

const LIVE = "kb/status/commons_data.json", COURSES = "kb/reference/coci_program_course_file.csv.gz", IDENTITY = "kb/college_identity",
  LISTS = "kb/status/subject_courses", MEMBERS = "unified_courses_members.js", ADOPT = "library/adopt/adopt_data.json", MORE = "library/adopt/adopt_more.json",
  CATALOG = "kb/it_ai_credential_catalog.json", SKILLS = "library/adopt/credential_skills.json", HELD = "kb/exhibits_review.json",
  HELD_COURSES = "kb/exhibits_review_courses.json", SAVES = "kb/coci_curation.json", CENSUS = "kb/status/harvest_gap_census.json", OUTCOMES = "kb/status/commons_data_programs",
  PATHWAYS = "kb/reference/cpl_pathways_candidates.json";
/* The course statuses the live table keeps (chatbox/build_program_courses.py). */
const TAUGHT = new Set(["Active", "Approved", "Active - Teachout Only"]);

/* The bands of a subject list's rows (kb/_build_subject_courses.py): C credit, N noncredit, E noncredit enhanced. A course the
   catalog alone lists has none, so it counts only where the job is about the whole code. */
const BANDS = { credit: ["C"], noncredit: ["N", "E"] };
const inBand = (band, mark) => { if (!band) return true; if (!BANDS[band]) throw new Error("no such band: " + band); return BANDS[band].indexOf(mark) >= 0; };

/* kb/course_key.py, raw_key then fold: upper case, no spaces or hyphens, leading zeros of a number dropped. */
const keyOf = (s) => String(s == null ? "" : s).toUpperCase().replace(/[\s-]+/g, "").replace(/(^|[^0-9.])0+(?=[0-9])/g, "$1");
const nameOf = (s) => String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ")
  .replace(/\b(college|community|ccd|the|credit)\b/g, " ").replace(/\s+/g, " ").trim();
const filled = (v) => (v && typeof v === "object" ? Object.keys(v).length > 0 : !!v);

function csvLine(line) {
  if (line.indexOf('"') < 0) return line.split(",");
  const out = [];
  let cur = "", q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) { if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ",") { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

/* What was read once stays read for the process: a build is seconds, and a test makes many. A read whose file a caller
   overrides is that caller's own. */
const SHARED = {};

/* files: { path: body } as the builder's own overrides (null for a missing file). */
function load(root, files) {
  files = files || {};
  const shared = (SHARED[root] = SHARED[root] || {}), own = {};
  const has = (rel) => Object.prototype.hasOwnProperty.call(files, rel);
  const once = (k, deps, f) => { const box = deps.some(has) ? own : shared; return k in box ? box[k] : (box[k] = f()); };
  const json = (rel) => once("json:" + rel, [rel], () => { if (has(rel)) return files[rel]; const p = path.join(root, rel); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : null; });
  const dir = (rel, end) => { const p = path.join(root, rel); return fs.existsSync(p) ? fs.readdirSync(p).filter((f) => f.slice(-end.length) === end).sort().map((f) => JSON.parse(fs.readFileSync(path.join(p, f), "utf8"))) : []; };

  /* The state's colleges: the newest dated crosswalk (kb/_college_identity_latest.py's rule), each by its id, its names and its MIS code. */
  const colleges = () => once("colleges", [], () => {
    const p = path.join(root, IDENTITY), days = fs.existsSync(p) ? fs.readdirSync(p).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort() : [], by = {}, codes = {};
    const doc = days.length ? JSON.parse(fs.readFileSync(path.join(p, days[days.length - 1], "crosswalk.json"), "utf8")) : [];
    (Array.isArray(doc) ? doc : doc.rows || doc.colleges || doc.crosswalk || []).forEach((r) => {
      [r.college_name].concat(r.variants || []).forEach((n) => { if (n) by[nameOf(n)] = String(r.college_id); });
      if (r.mis_college_code != null && !r.mis_code_is_placeholder) codes[String(r.mis_college_code).replace(/^0+/, "")] = String(r.college_id);
    });
    return { by, codes };
  });
  /* The live row of each college, by id and by any of its names. */
  const live = () => once("live", [LIVE], () => {
    const rows = ((json(LIVE) || {}).live || {}).colleges || {}, by = {};
    Object.keys(rows).forEach((id) => (rows[id].names || []).forEach((n) => { by[nameOf(n)] = id; }));
    return { rows, by };
  });
  const collegeId = (name) => colleges().by[nameOf(name)] || live().by[nameOf(name)] || null;
  const activeAt = (id) => { const r = live().rows[id], n = r && r.program_courses && r.program_courses.active_courses; return typeof n === "number" ? n : null; };
  const lackingAt = (id) => {
    const r = live().rows[id], n = activeAt(id), o = (r && r.outcomes) || {};
    return n == null ? null : Math.max(n - (o.slo_courses_on_active || 0), n - (o.objective_courses_on_active || 0));
  };

  /* The subject lists: each course's spelling by its control number, and the courses under each local code, each with its band. */
  const lists = () => once("lists", [], () => {
    const control = {}, codes = {};
    dir(LISTS, ".json").forEach((d) => {
      if (!d || !d.codes || !Array.isArray(d.columns)) return;
      const id = colleges().by[nameOf(d.college)], nI = d.columns.indexOf("number"), cI = d.columns.indexOf("control"), bI = d.columns.indexOf("band");
      if (!id) return;
      Object.keys(d.codes).forEach((code) => d.codes[code].forEach((r) => {
        const n = String(r[nI] || ""), k = keyOf(keyOf(n).indexOf(keyOf(code)) === 0 ? n : code + " " + n), at = id + "|" + code.toUpperCase().trim();
        if (r[cI]) control[String(r[cI])] = { id, key: k };
        (codes[at] = codes[at] || []).push([k, r[bI]]);
      }));
    });
    return { control, codes };
  });

  /* Every course of an active program: its college and its code, and the courses of each program. */
  const active = () => once("active", [], () => {
    const p = path.join(root, COURSES);
    if (!fs.existsSync(p)) return null;
    const lines = zlib.gunzipSync(fs.readFileSync(p)).toString("utf8").replace(/^\uFEFF/, "").split(/\r?\n/), head = csvLine(lines[0]);
    const ix = {}, all = new Set(), programs = {}, L = lists(), codes = Object.assign({}, colleges().codes), votes = {}, rows = [];
    head.forEach((h, i) => { ix[h] = i; });
    for (let i = 1; i < lines.length; i++) {
      if (!lines[i]) continue;
      const r = csvLine(lines[i]);
      if (r[ix.ProgramStatus] !== "Active" || !TAUGHT.has(r[ix.CourseStatus])) continue;
      const cc = String(r[ix.CollegeCode]).replace(/^0+/, ""), hit = L.control[r[ix.CourseControlNumber]];
      rows.push([cc, r[ix.ProgramControlNumber], hit, r[ix.CrsId]]);
      if (!codes[cc] && hit) { votes[cc] = votes[cc] || {}; votes[cc][hit.id] = (votes[cc][hit.id] || 0) + 1; }
    }
    /* A placeholder code in the crosswalk resolves to the college most of its control numbers sit at. */
    Object.keys(votes).forEach((cc) => { codes[cc] = Object.keys(votes[cc]).sort((a, b) => votes[cc][b] - votes[cc][a])[0]; });
    rows.forEach(([cc, prog, hit, crs]) => {
      const id = codes[cc] || (hit && hit.id);
      if (!id) return;
      const c = id + "|" + (hit && hit.id === id ? hit.key : keyOf(crs));
      all.add(c);
      (programs[prog] = programs[prog] || new Set()).add(c);
    });
    return { all, programs };
  });
  const pair = (college, code) => { const id = collegeId(college); return id ? id + "|" + keyOf(code) : null; };
  const members = () => once("members", [], () => {
    const p = path.join(root, MEMBERS);
    if (!fs.existsSync(p)) return null;
    const s = fs.readFileSync(p, "utf8");
    return JSON.parse(s.slice(s.indexOf("= {") + 2, s.lastIndexOf("}") + 1));
  });

  /* The courses one credential is credited toward (`a`: "BIT 375: 1 hour in ..."), or could be (`c`; harvested: `ab`, `ax`). Every
     entry names its college by its place in adopt_data.json's list. */
  const credits = () => once("credits", [ADOPT, MORE], () => {
    const A = json(ADOPT), H = (json(MORE) || {}).harvested || [], by = {};
    if (!A) return null;
    const N = (A.colleges || []).map((c) => (Array.isArray(c) ? c[0] : c && c.name));
    const at = (t) => (by[String(t).toLowerCase()] = by[String(t).toLowerCase()] || []);
    (A.credentials || []).forEach((c) => {
      const L = at(c.t);
      (c.a || []).forEach((x) => { const m = /^\s*([^:]+):/.exec(String(x[2] || "")); if (m) m[1].split(/\s*(?:,|;|\+|\band\b)\s*/).forEach((code) => L.push([N[x[0]], code])); });
      (c.c || []).forEach((x) => { const m = /^([A-Z][A-Z&/. ]*?\s*\d[\w.-]*)/i.exec(String(x[1] || "")); if (m) L.push([N[x[0]], m[1]]); });
    });
    const many = (v) => (Array.isArray(v) ? (Array.isArray(v[0]) ? v : [v]) : []);
    H.forEach((h) => {
      const L = at(h.t);
      Object.keys(h.ab || {}).forEach((i) => many(h.ab[i]).forEach((x) => L.push([N[i], x[0]])));
      many(h.ax).forEach((x) => L.push([N[x[0]], x[1]]));
    });
    return by;
  });

  const idIn = (x) => (typeof x === "string" ? x : x && (x.control_number || x.control || x.cn));
  /* The programs still to collect, the programs one reader fix reaches, and the programs with no outcomes on file. */
  const programsLeft = () => { const by = (json(CENSUS) || {}).programs_by_college || {}; return [].concat(...Object.keys(by).map((c) => Object.keys(by[c]))); };
  const leverPrograms = (key) => [].concat(...((json(CENSUS) || {}).levers || []).filter((x) => x.lever === key).map((x) => x.members || [])).map(idIn);
  const programsNoOutcomes = () => {
    const A = active(), have = new Set(once("outcomes", [], () => [].concat(...dir(OUTCOMES, ".outcomes.json").map((d) => (d.programs || []).filter((x) => x && x.cn && (x.outcomes || []).length).map((x) => String(x.cn))))));
    (((json(CENSUS) || {}).set_aside || {}).members || []).forEach((x) => have.add(idIn(x)));
    return A ? Object.keys(A.programs).filter((k) => !have.has(k)) : [];
  };
  /* The industry credentials whose issuer's skills are not on file, each by its name and its titles in MAP
     (kb/_build_commons_status.py issuer_skills(), the count the job shows). */
  const credentialsNoSkills = () => {
    const C = (json(CATALOG) || {}).credentials || [], panel = (json(SKILLS) || {}).skills || {}, seen = {};
    C.forEach((r) => {
      const x = panel[credentialKey(r.issuer, r.name)] || {}, s = (seen[r.id] = seen[r.id] || { has: false, titles: [] });
      s.has = s.has || filled(r.skills) || ((x.t === "A" || x.t === "B") && filled(x.s));
      s.titles = s.titles.concat([r.name], ((r.map || {}).titles || []).filter((t) => typeof t === "string"));
    });
    return Object.keys(seen).filter((k) => !seen[k].has).map((k) => seen[k].titles);
  };
  /* The courses each held exhibit title teaches toward (kb/exhibits_review_courses.json, by its row's courses_key). */
  const heldExhibits = () => {
    const C = json(HELD_COURSES) || {}, out = [];
    ((json(HELD) || {}).held || []).forEach((h) => { const by = (C.courses || {})[h.courses_key] || {}; Object.keys(by).forEach((i) => by[i].forEach((x) => out.push([(C.colleges || [])[i], x[0]]))); });
    return out;
  };

  /* The candidate pathways: how many, how many hold every stage, how many are one stage short, and the ones still to complete, nearest
     first as the file sorts them, each by its program's and its feeders' control numbers. Null with no file. */
  const lacks = (c) => Object.keys(c.stages || {}).filter((k) => !c.stages[k].held);
  const pathways = () => once("pathways", [PATHWAYS], () => {
    const C = (json(PATHWAYS) || {}).candidates;
    if (!Array.isArray(C) || !C.length) return null;
    const left = C.filter((c) => lacks(c).length);
    return { candidates: C.length, complete: C.length - left.length, left: left.length, oneShort: left.filter((c) => lacks(c).length === 1).length,
      next: left.slice(0, 3).map((c) => ({ college: c.college, title: c.title, lacks: lacks(c) })),
      programs: left.map((c) => [c.control].concat((c.feeders || []).map((f) => f.control)).filter(Boolean).map(String)) };
  });

  /* What a job holds, as courses: { courses, by, items, matched } or null. covers.items is how many things the job counts, where
     the files list fewer of them than the page does. */
  function of(covers) {
    const s = covers ? sizeOf(covers) : null;
    return s && covers.items ? Object.assign(s, { items: covers.items }) : s;
  }
  function sizeOf(covers) {
    if (typeof covers.direct === "number") return { courses: covers.direct, by: "courses", items: covers.direct, matched: covers.direct };
    if (covers.programsLeft) return of({ programs: programsLeft() });
    if (covers.pathways) return pathways() ? of({ programs: pathways().programs }) : null;
    if (covers.lever) return of({ programs: leverPrograms(covers.lever) });
    if (covers.noOutcomes) return of({ programs: programsNoOutcomes() });
    if (covers.noSkills) return of({ credentials: credentialsNoSkills() });
    if (covers.heldExhibits) return of({ courses: heldExhibits() });
    if (covers.letters) {
      const want = covers.letters.map((x) => String(x).toUpperCase().trim());
      return of({ codes: Object.keys(lists().codes).map((k) => k.split("|")).filter((k) => want.indexOf(k[1]) >= 0), byId: true, band: covers.band });
    }
    if (covers.colleges) {
      const n = covers.colleges.map((c) => activeAt(collegeId(c)));
      return !n.length || n.some((x) => x == null) ? null : { courses: n.reduce((s, x) => s + x, 0), by: "colleges", items: n.length, matched: n.length };
    }
    if (covers.lacking) {
      const by = {};
      let out = 0;
      covers.lacking.forEach(([college, n]) => { const id = collegeId(college); if (id && lackingAt(id) != null) by[id] = (by[id] || 0) + (n || 0); else out++; });
      const ids = Object.keys(by);
      return ids.length ? { courses: ids.reduce((s, id) => s + Math.min(by[id], lackingAt(id)), 0), by: "sources", items: covers.lacking.length, matched: covers.lacking.length - out } : null;
    }
    const A = active(), got = new Set();
    if (!A) return null;
    let items = 0, matched = 0;
    const each = (list, f) => list.forEach((x) => { let hit = false; items++; f(x, (k) => { if (k && A.all.has(k)) { got.add(k); hit = true; } }); if (hit) matched++; });
    let by = null;
    if (covers.courses) { by = "courses"; each(covers.courses, ([c, code], add) => add(pair(c, code))); }
    else if (covers.programs) { by = "programs"; each(covers.programs, (cn, add) => [].concat(cn).forEach((k) => (A.programs[k] || []).forEach(add))); }
    else if (covers.codes) { by = "codes"; each(covers.codes, ([c, code], add) => { const id = covers.byId ? c : collegeId(c); (lists().codes[id + "|" + String(code).toUpperCase().trim()] || []).forEach(([k, mark]) => { if (inBand(covers.band, mark)) add(id + "|" + k); }); }); }
    else if (covers.mids) {
      const M = members();
      if (!M) return null;
      by = "mids"; each(covers.mids, (id, add) => ((M.members || M)[id] || []).forEach((m) => add(pair(M.colleges[m.c], m.n))));
    } else if (covers.credentials) {
      const C = credits();
      if (!C) return null;
      /* An item is one title, or a credential's own name with the titles MAP holds it under. */
      by = "credentials"; each(covers.credentials, (x, add) => [].concat(x).forEach((t) => (C[String(t).toLowerCase()] || []).forEach((p) => add(pair(p[0], p[1])))));
    } else return null;
    return items && !matched && !covers.zeroIsKnown ? null : { courses: got.size, by, items, matched };
  }

  /* A person's saved subject for a common course, from the committed snapshot of saves: a common subject, a merge, a ruling,
     or a confirm for a batch of cards. A title a machine fixed is not one. */
  const saved = (mid) => { const S = json(SAVES) || {}, c = (S.curations || {})[mid] || {}; return !!(c.discipline || c.merge_into || c.ruling || (S._bulk_confirms || {})[mid]); };
  return { of, saved, active, activeAt, collegeId, lackingAt, programsLeft, leverPrograms, programsNoOutcomes, credentialsNoSkills, pathways };
}
module.exports = { load, keyOf, nameOf };
