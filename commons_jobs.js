/* commons_jobs.js — the jobs of College Collections (CC), one entry per job the Priority List can hold.
 *
 * kb/status/priority_items.json says which jobs are open, their order, their counts, the bot that owns each and what its
 * prompt says. This table says only what that file cannot: the list a job opens on, and how to read its items. It never
 * restates a count, an order or a name.
 *
 *   list   the canonical list the job opens on: #commons/lists/<list>/job/<id>
 *   files  the committed files its items come from. A job with none shows its measure, where to start, what a person can
 *          rule on, and its prompt.
 *   pick   (the files by name) -> { keys, words, items }. keys are row codes on that list, so the list filters to them;
 *          words says what the filter shows; items are what the list cannot show as rows: { key, title, note }.
 *
 * Read by commons_canonical_lists.js, scripts/cc_link_map.js and tests/commons_jobs.test.js. The answers and the place a
 * ruling saves join each entry in step 4 (docs/plans/college_collections_plan.md, section 2).
 */
(function (root) {
  "use strict";

  var SITE = "https://cpl-initiative.github.io/cpl-project-tracker/";
  /* The Open link is only this scheme plus a UUID, the rule of 2026-11-30: a typo in a file never makes
     another kind of link. */
  var BOT_SCHEME = "grokbot://app/v1/agent", BOT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  var ONE = "Go one item at a time.", ROUND = "Run it as a lightning round, 10 per batch, confidence first, defaults pre-filled.";
  var ANSWER = "Give me your call and the evidence; I answer keep / change / skip. Nothing goes live without me.";
  var HELD = "kb/reference/misfile_held.json", FOLDS = "kb/reference/cid_pattern_folds.json", COMMONS = "kb/status/commons.json";

  function count(n, one, many) { return Number(n || 0).toLocaleString("en-US") + " " + (n === 1 ? one : many); }
  function once(list) { return list.filter(function (x, i) { return x && list.indexOf(x) === i; }); }
  function foldKey(r) { return [r.college, r.course, r.from_mid, r.target].join("|"); }
  function coursesFacts(file) {
    var row = ((file && file.rows) || []).filter(function (r) { return r && r.facts && r.facts.to_confirm; })[0];
    return row ? row.facts.to_confirm : {};
  }

  /* ── Rulings: one home for this view and the Priority List build (College Collections, step 4) ──
     A job keeps its rulings in its own committed file, and kb_curation rows under the job's field and key prefix, read live,
     overlay it. For each item the latest stands (its at, or the live row's reviewed_at), so a later save wins over the file.
     A word outside the job's own (unsure, skip) is no ruling and drops nothing. A failed live read keeps the file's rows.
     Read-only, Range-paged (Rule 10 b), through the key the page already holds. */
  var CURATION = "https://hvuwhnbuahrtptokpqfh.supabase.co/rest/v1/kb_curation", ROWS = 1000;
  /* A flagged fold is one college's course leaving one M-ID for another, never a control number (CCC000632414 sits on two
     colleges' MUS 080C; SOC 141H at San Bernardino Valley has none); a row missing any of the four names no course. */
  function foldlookKey(r) { return r && r.college && r.course && r.from_mid && r.target ? foldKey(r) : null; }
  var RULINGS = {
    misfile: { file: "kb/reference/misfile_rulings.json", field: "ccr_procedure_request", prefix: "_CCR_PROCEDURE_REQUEST::",
      words: ["move", "split", "keep", "crosslist"], keyOf: function (r) { return r.mid || null; }, data: null, ready: null },
    foldlook: { file: "kb/reference/foldlook_rulings.json", field: "cid_pattern_fold_look", prefix: "_CID_FOLD_LOOK::",
      words: ["fold", "keep"], keyOf: function (r) { return r.item_key || foldlookKey(r); }, data: null, ready: null },
    foldretire: { file: "kb/reference/foldretire_rulings.json", field: "cid_pattern_fold_retire", prefix: "_CID_FOLD_RETIRE::",
      words: ["retire", "keep"], keyOf: function (r) { return r.item_key || r.mid || null; }, data: null, ready: null },
    /* The doubt rulings have no file: every one is a live row, the same row a misfile ruling is. */
    doubt: { file: null, field: "ccr_procedure_request", prefix: "_CCR_PROCEDURE_REQUEST::",
      words: ["move", "split", "keep", "crosslist"], keyOf: function (r) { return r.mid || null; }, data: null, ready: null }
  };
  function getFile(url) {
    return fetch(url, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(url + " answered " + r.status); return r.json(); });
  }
  /* The second subjects of an also list: the Courses list files them under also, an older row and the file under to
     (kb/misfile_rulings.py reads them the same way). */
  function alsoOf(r) {
    var a = [].concat(r.also || []).filter(Boolean);
    return a.length ? a : [].concat(r.to || []).filter(Boolean);
  }
  /* { rows, by }: every row, and the standing row for each item. An also list with no subject cleared one, so it rules nothing. */
  function mergeRulings(J, rows) {
    var by = {};
    (rows || []).forEach(function (r) {
      var k = r && J.keyOf(r);
      if (!k || (r.ruling === "crosslist" && !alsoOf(r).length)) return;
      var o = by[k], t = Date.parse(r.at || r.date || "") || 0, ot = o ? Date.parse(o.at || o.date || "") || 0 : -1;
      if (!o || t > ot || (t === ot && r.live)) by[k] = r;
    });
    return { rows: rows || [], by: by };
  }
  /* A job's committed rulings, from the files it read: only rows that carry a ruling. */
  function filedRulings(J, F) { return mergeRulings(J, ((F[J.file] || {}).rulings || []).filter(function (r) { return r && r.ruling; })); }
  function isRuled(J, D, k) { var r = D && D.by[k]; return !!(r && J.words.indexOf(r.ruling) >= 0); }
  function fileRulings(J) {
    return getFile(J.file).then(function (d) { return mergeRulings(J, ((d && d.rulings) || []).filter(function (r) { return r && r.ruling; })); }, function () { return null; });
  }
  /* Every kb_curation row one query answers, 1,000 a page, through the key the page already holds. */
  function curationRows(query) {
    var S = root && root.CPL_SESSION, base = S && typeof S.authHeaders === "function" ? S.authHeaders() : null, key = (base && base.apikey) || "";
    if (!key) return Promise.reject(new Error("COBI could not be reached from this page"));
    function page(from, acc) {
      var h = { "apikey": key, "Authorization": base.Authorization || "Bearer " + key, "Range-Unit": "items", "Range": from + "-" + (from + ROWS - 1) };
      return fetch(CURATION + "?" + query, { headers: h })
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function (rows) { rows = rows || []; acc = acc.concat(rows); return rows.length < ROWS ? acc : page(from + ROWS, acc); });
    }
    return page(0, []);
  }
  /* The live rows: value is the ruling word or a JSON object holding it ({ ruling, words, ... } and the item's fields). */
  function liveRulings(J, D) {
    if (!D) return Promise.resolve(D);
    return curationRows("select=course_id,field,value,reviewed_at&field=eq." + J.field + "&course_id=like." + encodeURIComponent(J.prefix) + "%25&order=course_id.asc").then(function (rows) {
      var live = [];
      rows.forEach(function (x) {
        var id = String(x && x.course_id || "");
        if ((x.field && x.field !== J.field) || id.indexOf(J.prefix) !== 0) return;
        var v = x.value;
        if (typeof v === "string") { try { v = JSON.parse(v); } catch (e) { /* a bare word */ } }
        var r = v && typeof v === "object" ? Object.assign({}, v) : { ruling: String(v == null ? "" : v).trim() };
        r.item_key = id.slice(J.prefix.length); r.at = x.reviewed_at || r.at || ""; r.date = String(r.at).slice(0, 10); r.live = true;
        live.push(r);
      });
      return mergeRulings(J, D.rows.filter(function (r) { return !r.live; }).concat(live));
    });
  }

  /* ── A job's round: one item at a time, its default filled in, one row saved for each press (step 4b) ──
     misfile: the courses with no ruling yet. The file holds two reads of each course, each with its own confidence; both show, the more
     confident first, and it is the default. The items run in that order too. The evidence is the course titles and the local
     departments that teach them, never a TOP code. */
  function misfileItems(held, D) {
    function read(call, to, conf, why) {
      var ruling = call === "stay" ? "keep" : call;
      return { ruling: ruling, to: ruling === "keep" ? [] : to.filter(Boolean), conf: conf || 0, why: why || "" };
    }
    return ((held && held.rows) || []).filter(function (x) { return !isRuled(RULINGS.misfile, D, x.mid); }).map(function (x) {
      var c = x.cobix, reads = [read(x.call, [].concat(x.subject || []), x.confidence, x.reason)];
      if (c && c.call) reads.push(read(c.call, String(c.subject || "").split(" / "), c.confidence));
      function key(r) { return r.ruling + "|" + r.to.join("|"); }
      if (reads[1] && key(reads[0]) === key(reads[1])) reads = [Object.assign(reads[0], { conf: Math.max(reads[0].conf, reads[1].conf) })];
      reads.sort(function (p, q) { return q.conf - p.conf; });
      return { key: x.mid, title: x.title || "", now: x.filed_under || "", reads: reads, conf: reads[0].conf, courses: x.courses || [] };
    }).sort(function (p, q) { return q.conf - p.conf; });
  }
  /* What an answer does, in words: "move to ASTR Astronomy, and also list under PHYS Physics". name shows a subject with its code. */
  function misfileSaid(item, ans, name) {
    var say = name || String, to = (ans.ruling === "crosslist" ? alsoOf(ans) : [].concat(ans.to || []).filter(Boolean)).map(say), also = (ans.secondary || []).filter(Boolean).map(say);
    return ans.ruling === "move" ? "move to " + to[0] + (also.length ? ", and also list under " + also.join(" and ") : "")
      : ans.ruling === "crosslist" ? "keep in " + say(item.now) + ", and also list under " + to.join(" and ")
      : ans.ruling === "split" ? "split between " + to.slice(0, -1).join(", ") + " and " + to[to.length - 1] : "keep in " + say(item.now);
  }
  /* What an answer still needs before it can be saved, or "". */
  function misfileLacks(item, ans) {
    var to = (ans.to || []).filter(Boolean);
    if (ans.ruling === "keep") return "";
    if (ans.ruling === "split") return to.length > 1 ? "" : "Give the courses at least two different subjects.";
    return !to.length ? "Choose a subject." : to[0] === item.now ? "It is already under " + item.now + "."
      : (ans.secondary || [])[0] === to[0] ? "Choose a second subject other than " + to[0] + ", or none." : "";
  }
  /* The same row the Courses list writes (coci_lookup.js ccRule): a new key for each save, so Undo takes back only this one. It
     writes no subject on the course, which waits for the next re-mint. before is the ruling it replaces, or null; a split says
     which course goes where in parts, as kb/reference/misfile_rulings.json does. */
  function misfileRows(item, ans, before, at) {
    var when = new Date(at).toISOString().replace(/\.\d+Z$/, "Z"), J = RULINGS.misfile, also = (ans.secondary || []).filter(Boolean);
    var v = { mid: item.key, title: item.title, discipline_was: item.now, ruling: ans.ruling, to: ans.ruling === "keep" ? null : ans.ruling === "split" ? ans.to : ans.to[0], words: ans.words || "",
      similar: false, job: "misfile", via: "cc-round", confidence: ans.conf == null ? null : ans.conf, before: before || null };
    if (ans.ruling === "move" && also.length) v.secondary = also;
    if (ans.ruling === "split") v.parts = ans.parts || [];
    return [{ course_id: J.prefix + when + "-" + item.key.replace(/\s+/g, "_"), field: J.field, value: v }];
  }
  function misfileFacts(item) {
    return [{ label: "Its local courses", lines: item.courses.map(function (c) { return c.college + " " + c.code + ", " + c.title + (c.department ? " (local department: " + c.department + ")" : ""); }) }];
  }
  function under(item, name) { return "Common subject now: " + name(item.now) + "."; }

  /* What a press may save, after its own fresh read: { rows, how } to send; or ruled, the ruling someone saved meanwhile; or stop, why
     nothing is saved. D is the rulings as they stand now. */
  function misfileCheck(item, ans, D) {
    var J = RULINGS.misfile;
    return liveRulings(J, D).then(function (N) {
      var was = N.by[item.key] || null;
      return isRuled(J, N, item.key) ? { D: N, ruled: was } : { D: N, rows: misfileRows(item, ans, was, Date.now()), how: "put" };
    });
  }
  /* The rows these courses hold in these fields, { id: { field: value } }, 40 courses a request. */
  function standing(ids, fields, whole) {   /* whole: each row itself, with the time it was saved, in place of its value */
    var by = {}, left = ids.slice();
    function next() {
      if (!left.length) return by;
      var some = left.splice(0, 40).map(function (id) { return '"' + id.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"'; }).join(",");
      return curationRows("select=course_id,field,value" + (whole ? ",reviewed_at" : "") + "&field=in.(" + fields.join(",") + ")&course_id=in.(" + encodeURIComponent(some) + ")&order=course_id.asc,field.asc").then(function (rows) {
        rows.forEach(function (x) { (by[x.course_id] = by[x.course_id] || {})[x.field] = whole ? x : x.value; });
        return next();
      });
    }
    return Promise.resolve().then(next);
  }

  /* confirm: one common subject at a time, for the courses whose common subject no seed, check or person has confirmed. A confirm
     changes no subject; it says the one each course carries is right. The first answer covers the first-batch courses, the ones the
     next re-mint waits on, with full credit; the other covers every course under the subject, with part credit (Sam, 2026-12-16).
     Subjects with first-batch courses lead, then the more confident; the confidence is its courses' average score in the automatic
     check. A course that waits on a statewide filing stays out. Change gives one course an answer of its own, as doubt does. */
  var FULL = "discipline", PART = "discipline_bulk_confirm", ALSO = "cross_listed_disciplines";
  function confirmItems(T) {
    var first = {}; ((T && T.batch1_ids) || []).forEach(function (m) { first[m] = true; });
    return ((T && T.by_discipline) || []).filter(function (r) { return r.discipline && r.courses; }).map(function (r) {
      var all = r.courses.split(";").map(function (t) { var m = /^(.+):(\d+)(w?)$/.exec(t); return m && !m[3] ? { id: m[1], conf: Number(m[2]), first: !!first[m[1]] } : null; }).filter(Boolean);
      return confirmLeft({ key: r.code || r.discipline, title: r.discipline, now: r.discipline, all: all }, {}, {});
    }).filter(Boolean).sort(confirmOrder);
  }
  function confirmOrder(p, q) { return (q.reads[0].ruling === "first") - (p.reads[0].ruling === "first") || q.conf - p.conf; }
  /* An item less the courses already saved: full and part name the courses that hold each kind of row. null when none is left. A
     course confirmed with all of its subject's can still take a first-batch confirm, which outranks it. */
  function confirmLeft(item, full, part) {
    var some = Object.assign({}, item.part, part), open = item.all.filter(function (c) { return !full[c.id]; }), first = open.filter(function (c) { return c.first; }), rest = open.filter(function (c) { return !some[c.id]; }), reads = [];
    function read(ruling, list, why) {
      return { ruling: ruling, to: [], ids: list.map(function (c) { return c.id; }), conf: Math.round(list.reduce(function (n, c) { return n + c.conf; }, 0) / list.length), why: why };
    }
    if (first.length) reads.push(read("first", first, "The next re-mint waits on " + (first.length === 1 ? "it" : "them") + ". Full credit"));
    if (rest.some(function (c) { return !c.first; })) reads.push(read("all", rest, "Part credit"));
    return reads.length ? Object.assign({}, item, { all: open, part: some, reads: reads, conf: reads[0].conf, open: open.filter(function (c) { return c.first || !some[c.id]; }) }) : null;
  }
  function confirmSaid(item, ans, name) {
    var n = ans.ids.length;
    return "confirm " + (name || String)(item.now) + " for " + (ans.ruling === "first" ? "its " + count(n, "first-batch course", "first-batch courses") : n === 1 ? "its 1 course" : "all " + count(n, "course", "courses"));
  }
  /* A course the list has no title for has no local course under it now. titleOf.known is false until the list is in, and then
     no course is called empty. */
  function confirmLine(item, name, titleOf) {
    var n = item.open.length, first = item.open.filter(function (c) { return c.first; }).length, gone = item.open.filter(function (c) { return !titleOf(c.id); }).length;
    return count(n, "course waits", "courses wait") + " for a confirm" + (first ? ", " + first.toLocaleString("en-US") + " in the first batch" : "") + "." + (!titleOf.known ? "" : !gone ? " The list shows " + (n === 1 ? "it." : "them.")
      : (n > gone ? " The list shows " + (n - gone).toLocaleString("en-US") + "." : "") + " No local course is under " + (n > gone ? "the other " + (gone === 1 ? "one" : gone.toLocaleString("en-US")) : n === 1 ? "it" : "them") + " now.");
  }
  /* The first batch by name, then the five the check is least sure of, which a confirm of all of them would take in too. */
  function confirmFacts(item, titleOf) {
    var first = item.open.filter(function (c) { return c.first; }), rest = item.open.filter(function (c) { return !c.first; }).sort(function (p, q) { return p.conf - q.conf; });
    function lines(list, most) {
      var out = list.slice(0, most).map(function (c) { var t = titleOf(c.id); return c.id + (t ? " " + t : titleOf.known ? " (no local course is under it now)" : "") + ", " + c.conf + " of 100"; });
      return list.length > most ? out.concat("and " + (list.length - most).toLocaleString("en-US") + " more in the list") : out;
    }
    return [first.length ? { label: "The first batch, with the automatic check\u2019s score", lines: lines(first, 10) } : null,
      rest.length ? { label: rest.length > 5 ? "The five the check is least sure of" + (first.length ? ", outside the first batch" : "") : first.length ? "The rest" : "The courses, with the automatic check\u2019s score", lines: rest.length > 5 ? lines(rest.slice(0, 5), 5) : lines(rest, 5) } : null].filter(Boolean);
  }
  /* The courses that hold a confirm already, read as the round opens: the file is as old as its last build. */
  function confirmStart() {
    return curationRows("select=course_id,field&field=in.(" + FULL + "," + PART + ")&order=course_id.asc,field.asc").then(function (rows) {
      var got = { full: {}, part: {} };
      rows.forEach(function (x) { got[x.field === PART ? "part" : "full"][x.course_id] = true; });
      return got;
    });
  }
  /* One row a course, as the Courses list saves a confirm (coci_lookup.js confSave). They go through CPL_COMMONS_SAVE.add, so a
     course that holds a row keeps it, whoever saved it and whenever. */
  function confirmRows(item, ans) {
    return ans.ids.map(function (id) { return { course_id: id, field: ans.ruling === "first" ? FULL : PART, value: item.now, stamp: true }; });
  }
  function confirmCheck(item, ans) {
    return standing(ans.ids, [FULL, PART]).then(function (S) {
      var full = {}, part = {};
      Object.keys(S).forEach(function (id) { if (S[id][FULL] != null) full[id] = true; if (S[id][PART] != null) part[id] = true; });
      var ids = ans.ids.filter(function (id) { return !(full[id] || (ans.ruling === "all" && part[id])); }), kept = ans.ids.length - ids.length;
      return ids.length ? { rows: confirmRows(item, Object.assign({}, ans, { ids: ids })), how: "add", kept: kept, full: full, part: part }
        : { stop: "Not saved: " + (kept === 1 ? "that course already holds" : "all " + count(kept, "course", "courses") + " already hold") + " a saved common subject. That save stands.", full: full, part: part };
    });
  }
  function confirmAfter(item, ans, res, name) {
    var n = res.saved, kept = res.kept || 0, lost = res.refused || 0;
    return "Confirmed " + name(item.now) + " for " + count(n, "course", "courses") + ". The daily update puts " + (n === 1 ? "it" : "them") + " in the reference."
      + (kept ? " " + count(kept, "course", "courses") + " already held a saved common subject and stayed as saved." : "")
      + (lost ? " The save stopped part way, so " + count(lost, "course was", "courses were") + " not saved. Press again to save the rest." : "");
  }
  /* What a save leaves of the subject, and the courses that no longer wait for full credit. */
  function confirmRest(item, got, rows) {
    var full = Object.assign({}, got.full), part = Object.assign({}, got.part);
    (rows || []).forEach(function (r) { (r.field === PART ? part : full)[r.course_id] = true; });
    return { item: confirmLeft(item, full, part), gone: Object.keys(full) };
  }

  /* doubt: the common courses whose description reads closer to another common subject. Both show, the closest other subject and the one
     the course carries, each with its share of the match between the two. Votes by TOP code are in the file and are never shown. */
  function doubtItems(file, D) {
    return ((file && file.cards) || []).filter(function (x) { return !isRuled(RULINGS.doubt, D, x.id); }).map(function (x) {
      var desc = x.desc || [], here = desc.filter(function (d) { return d[0] === x.discipline; })[0], other = desc.filter(function (d) { return d[0] !== x.discipline; })[0];
      var a = other ? other[1] : 0, b = here ? here[1] : 0, share = a + b ? Math.round(100 * a / (a + b)) : 0;
      var reads = other ? [{ ruling: "move", to: [other[0]], conf: share, why: "The share of its description that reads as this subject, of the two" }] : [];
      reads.push({ ruling: "keep", to: [], conf: other ? 100 - share : 0, why: other ? "The share that reads as the subject it is under" : "" });
      reads.sort(function (p, q) { return q.conf - p.conf; });
      return { key: x.id, title: x.title || "", now: x.discipline || "", reads: reads, conf: reads[0].conf, colleges: x.colleges || 0, members: x.members || 0 };
    }).sort(function (p, q) { return q.conf - p.conf; });
  }
  function doubtFacts(item) {
    return item.members ? [{ label: "", lines: ["Taught as " + count(item.members, "local course", "local courses") + " at " + count(item.colleges, "college", "colleges") + ". Its row in the list shows them under Local courses."] }] : [];
  }
  /* Subject names in a comma-separated value. Some hold a comma of their own ("Sign Language, American"), so the longest known name goes first. */
  function namesIn(text, known) {
    var out = [], left = String(text || "").trim(), all = known.slice().sort(function (p, q) { return q.length - p.length; });
    while (left) {
      var hit = all.filter(function (n) { return left === n || left.indexOf(n + ",") === 0; })[0] || left.split(",")[0];
      out.push(hit.trim()); left = left.slice(hit.length).replace(/^[\s,]+/, "");
    }
    return out.filter(Boolean);
  }
  /* A ruling and the subject that makes it land, in one request; the Courses List's own Keep (ccKeep in coci_lookup.js) writes the same two. A course in either
     job has no confirmed home, so keeping it, alone or with a second subject, confirms the home in the same request. */
  function doubtRows(item, ans, before, at, also) {
    var when = new Date(at).toISOString().replace(/\.\d+Z$/, "Z"), J = RULINGS.doubt, to = (ans.to || [])[0] || null;
    var v = { mid: item.key, title: item.title, discipline_was: item.now, ruling: ans.ruling, to: ans.ruling === "keep" ? null : to, words: ans.words || "",
      similar: false, job: item.job || "doubt", via: "cc-round", confidence: ans.conf == null ? null : ans.conf, before: before || null };
    if (ans.ruling === "crosslist") { v.also = also.filter(function (n) { return n !== to; }).concat(to); v.also_was = also; }
    /* Every row takes the same save time: the save module sends rows with one and rows without in two requests. */
    return [{ course_id: J.prefix + when + "-" + item.key.replace(/\s+/g, "_"), field: J.field, value: v, stamp: true },
      ans.ruling === "crosslist" ? { course_id: item.key, field: ALSO, value: v.also.join(", "), stamp: true } : null,
      { course_id: item.key, field: FULL, value: ans.ruling === "move" ? to : item.now, stamp: true }].filter(Boolean);
  }
  /* A saved common subject on the course stops the press: neither job lists a course that has one, so somebody saved it meanwhile. A
     standing also list keeps its names; again is that row, which Undo files back. */
  function doubtCheck(item, ans, D, known) {
    var J = RULINGS.doubt;
    return Promise.all([liveRulings(J, D || mergeRulings(J, [])), standing([item.key], [FULL, ALSO])]).then(function (got) {
      var N = got[0], now = got[1][item.key] || {}, was = N.by[item.key] || null;
      if (isRuled(J, N, item.key)) return { D: N, ruled: was };
      if (now[FULL] != null) return { D: N, stop: "Not saved: " + now[FULL] + " was saved as the common subject of " + item.key + " after this page opened. That save stands." };
      return { D: N, rows: doubtRows(item, ans, was, Date.now(), namesIn(now[ALSO], known || [])), how: "put",
        again: now[ALSO] && ans.ruling === "crosslist" ? [{ course_id: item.key, field: ALSO, value: now[ALSO], stamp: true }] : [] };
    });
  }

  /* ── The two fold rounds (step 6). kb/_build_cid_pattern_folds.py moved courses into the C-ID group whose descriptor they were built on,
     held the ones a person must look at, and left some M-IDs with no course. A ruling moves nothing: a fold waits for the next build of
     that file, a retirement for the re-mint playbook. Each confidence is the average of the signs its courses carry, 0 to 100 each. A
     description alone is never enough: Theatre History 2 reads much like the descriptor of Theatre History 1. ── */
  function mean(list) { var L = list.filter(function (n) { return n != null; }); return L.length ? L.reduce(function (a, b) { return a + b; }, 0) / L.length : 0; }
  function byConf(p, q) { return q.conf - p.conf; }
  function share(n) { return typeof n === "number" ? 100 * n : null; }
  function textMatch(r) {
    var e = r.evidence || {}, v = [e.catalog_description_vs_descriptor_cos, e.outline_vs_descriptor_cos].filter(function (n) { return typeof n === "number"; });
    return v.length ? Math.max.apply(null, v) : null;
  }
  /* How many of every 100 courses already folded a course's description reads closer to its C-ID descriptor than; null with no text. */
  function ranker(file) {
    var all = ((file && file.folded) || []).map(textMatch).filter(function (n) { return n != null; });
    return function (r) { var c = textMatch(r); return c == null || !all.length ? null : 100 * all.filter(function (n) { return n < c; }).length / all.length; };
  }
  /* Why the build held a course. rule: it stays separate whatever it reads like (With Support, Sam 2026-12-02; Honors, Sam 2026-11-13). */
  function heldFor(r) {
    var f = String(r.person_flags || ""), part = (/sequence part \(([^)]*)\)/.exec(f) || [])[1] || "";
    return { rule: r.with_support || /with support/i.test(f) ? "A With Support course stays separate from the base C-ID group, by rule" : /honors/i.test(f) ? "An Honors course keeps a number of its own, by rule" : "",
      part: part, later: !!part && !/^(I|1)$/i.test(part), step: /different level|level word/i.test(f) };
  }
  /* foldlook: one common course at a time, with its local courses the build held. One answer covers them all, or one course takes an answer of
     its own, and each course saves one row. */
  function foldlookItems(file, D) {
    var rank = ranker(file), by = {}, groups = (file && file.groups) || null;
    ((file && file.flagged_for_review) || []).forEach(function (r) {
      var id = foldlookKey(r), why = heldFor(r), near = rank(r);
      if (!id || isRuled(RULINGS.foldlook, D, id)) return;
      (by[r.from_mid] = by[r.from_mid] || []).push({ id: id, r: r, name: r.college + " " + r.course + ", " + r.title, why: why, near: near,
        keep: why.rule ? 100 : mean([why.part ? (why.later ? 100 : 0) : null, why.step ? 100 : 0, near == null ? null : 100 - near]) });
    });
    return Object.keys(by).map(function (mid) { return foldItem(mid, by[mid], groups); }).sort(byConf);
  }
  var INTO = ["fold", "Fold into this C-ID"], STAYS = ["keep", "Keep its common course"], ANOTHER = ["another", "Fold into another C-ID"];
  function foldWays(rule, groups) { return rule ? [STAYS] : groups ? [INTO, STAYS, ANOTHER] : [INTO, STAYS]; }
  function letters(id) { return String(id || "").split(" ")[0]; }
  /* The C-IDs and common course numbers on file: the letters of the C-ID the courses were held from first, then those of their own number. A
     With Support group takes no fold. */
  function foldGroups(item) {
    var all = item.groups || {}, now = {}, own = {};
    item.open.forEach(function (c) { now[c.r.target] = true; own[letters(c.r.from_mid)] = 1; });
    item.open.forEach(function (c) { own[letters(c.r.target)] = 2; });
    function near(id) { return own[letters(id)] || 0; }
    return Object.keys(all).filter(function (id) { return !now[id] && !/with\s+support/i.test(all[id]); })
      .sort(function (p, q) { return near(q) - near(p) || p.localeCompare(q, "en", { numeric: true }); })
      .map(function (id) { return [id, (id + " " + all[id]).trim(), near(id) ? "Same subject" : "Other subjects"]; });
  }
  /* The C-ID a person named, on an answer in hand or on a saved row; empty where the build's own C-ID stands. */
  function sentTo(ans) { return ans.ruling === "another" ? (ans.to || [])[0] || "" : ans.ruling === "fold" && typeof ans.to === "string" ? ans.to : ""; }
  function foldPlace(item, ans) { var to = sentTo(ans); return to ? (to + " " + ((item.groups || {})[to] || "")).trim() : item.into.join(" and "); }
  function foldItem(mid, open, groups) {
    var ids = open.map(function (c) { return c.id; }), rules = once(open.map(function (c) { return c.why.rule; })), keep = Math.round(mean(open.map(function (c) { return c.keep; })));
    var into = once(open.map(function (c) { return (c.r.target + " " + (c.r.target_title || "")).trim(); })), reads = [{ ruling: "keep", to: [], ids: ids, conf: keep, why: rules.join(". ") }];
    if (!rules.length) reads.push({ ruling: "fold", to: into, ids: ids, conf: 100 - keep, why: "" });
    reads.sort(byConf);
    return { key: mid, title: "", now: mid, into: into, open: open, reads: reads, conf: reads[0].conf, groups: groups, answers: foldWays(rules.length, groups),
      other: rules.length ? "keep" : groups ? "another" : reads[1].ruling };
  }
  function idsOf(item, ans) { return ans.ids || item.open.map(function (c) { return c.id; }); }
  function foldlookSaid(item, ans) {
    var n = idsOf(item, ans).length, what = n === 1 ? item.open[0].r.college + " " + item.open[0].r.course : n === 2 ? "both courses" : "all " + count(n, "course", "courses");
    return ans.ruling === "keep" ? "keep " + what + " in " + item.now : "fold " + what + " into " + foldPlace(item, ans);
  }
  /* A course held by rule has one answer. */
  function foldlookLacks(item, ans) {
    var c = ans.ruling !== "keep" && item.open.filter(function (x) { return x.why.rule; })[0];
    return c ? c.why.rule + "." : ans.ruling === "another" && !(item.groups || {})[sentTo(ans)] ? "Choose the C-ID it folds into." : "";
  }
  function foldlookLine(item) { return "Held from the fold into " + item.into.join(" and ") + ". A fold is not a C-ID approval."; }
  function foldlookFacts(item) {
    var L = item.open, n = L.length, signs = [], text = L.filter(function (c) { return c.near != null; });
    function sign(test, one, many) { var k = L.filter(test).length; if (k) signs.push(n === 1 ? one : (k < n ? k + " of " + n : n === 2 ? "both" : "all " + n) + " " + many); }
    sign(function (c) { return c.why.later; }, "it is a later part of a sequence", "are a later part of a sequence");
    sign(function (c) { return c.why.part && !c.why.later; }, "it is the first part of a sequence", "are the first part of a sequence");
    sign(function (c) { return c.why.step; }, "its level, lab or step differs", "differ by level, lab or step");
    if (text.length) signs.push((n === 1 ? "its description reads" : "on average the descriptions read") + " closer to the C-ID descriptor than " + Math.round(mean(text.map(function (c) { return c.near; }))) + " of every 100 courses already folded");
    return [{ label: "", lines: ["Signs to check: " + signs.join("; ") + "."] },
      { label: "The local courses held", lines: L.slice(0, 8).map(function (c) { return c.name + (c.r.units ? " (" + c.r.units + " units)" : ""); }).concat(n > 8 ? ["and " + (n - 8) + " more; Change one course names them all"] : []) }];
  }
  function foldlookRows(item, ans) {
    var J = RULINGS.foldlook, ids = idsOf(item, ans), to = sentTo(ans);
    return item.open.filter(function (c) { return ids.indexOf(c.id) >= 0; }).map(function (c) {
      var r = c.r;
      return { course_id: J.prefix + c.id, field: J.field, stamp: true, value: Object.assign({ college: r.college, course: r.course, title: r.title || "", from_mid: r.from_mid, target: r.target, control_number: r.control_number || null,
        person_flags: r.person_flags || "", ruling: to ? "fold" : ans.ruling, words: ans.words || "", job: "foldlook", via: "cc-round", confidence: ans.conf == null ? null : ans.conf }, to ? { to: to } : {}) };
    });
  }
  /* Both rounds only add (CPL_COMMONS_SAVE.add): what holds a saved answer keeps it, whoever saved it, and leaves this press. */
  function foldCheck(J, rows) {
    return function (item, ans, D) {
      return liveRulings(J, D || mergeRulings(J, [])).then(function (N) {
        var ids = idsOf(item, ans), free = ids.filter(function (id) { return !N.by[id]; }), kept = ids.length - free.length;
        return free.length ? { D: N, rows: rows(item, Object.assign({}, ans, { ids: free })), how: "add", kept: kept }
          : { D: N, stop: "Not saved: " + (kept === 1 ? "it already holds" : "all " + kept + " already hold") + " a saved answer. That answer stands." };
      });
    };
  }
  function foldlookAfter(item, ans, res) {
    var n = res.saved, kept = res.kept || 0, lost = res.refused || 0;
    return "Saved: " + count(n, "course", "courses") + (ans.ruling === "keep" ? (n === 1 ? " stays in " : " stay in ") + item.now + "." : (n === 1 ? " folds into " : " fold into ") + foldPlace(item, ans) + " at the next build.")
      + (kept ? " " + count(kept, "course", "courses") + " already held a saved answer and stayed as saved." : "")
      + (lost ? " The save stopped part way, so " + count(lost, "course was", "courses were") + " not saved. Press again to save the rest." : "");
  }
  /* What a save leaves of the common course, and whether it is done. */
  function foldlookRest(item, got, rows) {
    var J = RULINGS.foldlook, done = Object.assign({}, got.full, got.D && got.D.by);
    (rows || []).forEach(function (r) { done[r.course_id.slice(J.prefix.length)] = true; });
    var open = item.open.filter(function (c) { return !done[c.id]; });
    return open.length ? { item: Object.assign({}, item, foldItem(item.key, open, item.groups)), gone: [] } : { item: null, gone: [item.key] };
  }

  /* foldretire: the M-IDs whose every course folded. The default retires the number, as sure as the matches that emptied it: how well each
     course's title fits the C-ID title, how far the next group was, and how its description reads. A course a person sent to another C-ID is
     sure: its evidence speaks of the first one. */
  function foldretireItems(file, D) {
    var rank = ranker(file), by = {};
    ((file && file.folded) || []).forEach(function (r) { (by[r.from_mid] = by[r.from_mid] || []).push(r); });
    return ((file && file.emptied_mids) || []).filter(function (x) { return x && x.mid && !isRuled(RULINGS.foldretire, D, x.mid); }).map(function (x) {
      var L = by[x.mid] || [], conf = Math.round(mean(L.map(function (r) { var e = r.evidence || {}; return r.proposed ? 100 : mean([share(e.pattern_title_match), share(e.margin_over_second), rank(r)]); })));
      return { key: x.mid, title: x.title || "", now: x.mid, open: [{ id: x.mid }], moved: L, before: x.members_before, other: "keep", conf: conf,
        reads: [{ ruling: "retire", to: [], conf: conf, why: "As sure as the " + (L.length === 1 ? "match that moved its course" : "matches that moved its courses") }] };
    }).sort(byConf);
  }
  function foldretireSaid(item, ans) { return ans.ruling + " " + item.key; }
  function foldretireLacks(item, ans) { return ans.ruling === "keep" && !String(ans.words || "").trim() ? "Say why it stays." : ""; }
  function foldretireLine(item, name, titleOf) {
    return "Every course it held now sits in a C-ID group." + (titleOf.known && titleOf(item.key) ? " The list still shows them under this M-ID until it retires." : "");
  }
  function foldretireFacts(item) {
    var L = item.moved;
    return L.length ? [{ label: "New home of its courses", named: true, lines: L.slice(0, 8).map(function (r) { return r.college + " " + r.course + ", " + r.title + ", to " + r.target + " " + (r.target_title || ""); }).concat(L.length > 8 ? ["and " + (L.length - 8) + " more"] : []) }] : [];
  }
  function foldretireRows(item, ans) {
    var J = RULINGS.foldretire;
    return [{ course_id: J.prefix + item.key, field: J.field, stamp: true, value: { mid: item.key, title: item.title, members_before: item.before == null ? null : item.before, ruling: ans.ruling, words: ans.words || "",
      job: "foldretire", via: "cc-round", confidence: ans.conf == null ? null : ans.conf } }];
  }

  /* nosubj: one credential with no common subject at a time. Nothing measured points to one, so an item has no default and no confidence, and
     its form shows at once (start), from a guess where the title's words gave one. A save is the two rows the subject fill writes
     (kb/_exhibit_subject_fill.py), the subject's code and where it came from, and it only adds. The Exhibits page reads both live. */
  var CRED = "_CREDENTIAL_REVIEW::", SUBJ = "subj_override", SUBJ_FROM = "subj_source";
  var NO_SUBJECT = { "no signal": "No course that gives credit for it names a subject", "courses split": "The courses that give credit for it sit under different subjects." };
  function nosubjItems(W, S) {
    var all = (S && S.disciplines) || {}, named = {};
    Object.keys(all).forEach(function (n) { named[all[n].canonical_subj4] = n; });
    return ((W && W.items) || []).filter(function (x) { return x && x.title; }).map(function (x) {
      var guess = named[x.suggested] || "";
      return { key: x.title, title: x.title, now: "", open: [{ id: x.title }], reads: [], other: "move", start: { to: guess ? [guess] : [] }, guess: guess,
        issuer: x.issuer || "", exhibits: x.exhibits || [], why: (NO_SUBJECT[x.why] || x.why || "") + (x.why !== "no signal" ? "" : x.issuer ? ", and neither does its issuer." : ", and no issuer is on file.") };
    }).sort(nosubjOrder);
  }
  function nosubjOrder(a, b) { return (b.guess ? 1 : 0) - (a.guess ? 1 : 0) || (a.key < b.key ? -1 : 1); }
  function nosubjSaid(item, ans, name) { return "file it under " + (ans.to[0] ? name(ans.to[0]) : "a common subject"); }
  function nosubjFacts(item) {
    return [{ label: item.exhibits.length === 1 ? "Its MAP exhibit" : "Its MAP exhibits", named: true, lines: item.exhibits }]
      .concat(item.guess ? [{ label: "", lines: ["A guess from the title’s words: " + item.guess + ". Check it first."] }] : []);
  }
  /* The credentials that took a subject since the list was built. */
  function nosubjStart(items) {
    return standing(items.map(function (x) { return CRED + x.key; }), [SUBJ]).then(function (S) {
      var full = {};
      Object.keys(S).forEach(function (id) { if (S[id][SUBJ]) full[id.slice(CRED.length)] = true; });
      return { full: full, part: {} };
    });
  }
  function nosubjRows(item, ans, code) {
    return [[SUBJ, code], [SUBJ_FROM, "a reviewer's pick" + (ans.words ? ": " + ans.words : "")]].map(function (p) { return { course_id: CRED + item.key, field: p[0], value: p[1], stamp: true }; });
  }
  function nosubjCheck(item, ans, D, names, name) {
    var code = names.indexOf(ans.to[0]) >= 0 ? name(ans.to[0]).split(" ")[0] : "";
    if (!/^[A-Z]{4}$/.test(code)) return Promise.resolve({ stop: "Not saved: the common subjects could not be read. Reload to try again." });
    return standing([CRED + item.key], [SUBJ, SUBJ_FROM]).then(function (S) {
      var has = S[CRED + item.key] || {};
      return has[SUBJ] != null ? { stop: has[SUBJ] ? "Not saved: it already has the subject " + has[SUBJ] + ". That subject stands." : "Not saved: a blank subject is on file for it, and this round only adds." }
        : { rows: nosubjRows(item, ans, code).filter(function (r) { return has[r.field] == null; }), how: "add" };
    });
  }

  /* codes: one local subject code and the name a catalog prints for it, for every college that prints it that way. The code alone is not
     enough: GSS is Gunsmithing at Lassen and Gender and Sexuality Studies at Saddleback. An item stays while the college's own list has no
     common subject for it, or one below 90 that no person gave; a code marked as no subject stays out. The default is COBI's pick, with its
     confidence and its reason. A save is one row a college, read by the daily build. */
  var LOCAL = "kb/status/local_subject_titles.json", PICKS = "kb/status/local_subject_recommendations.json", CALLS = "kb/status/statewide_subject_codes.json";
  var LOCAL_FIELD = "subject_decision", SURE = 90;
  var CODE_FROM = { person: "a person’s save", statewide_filing: "the statewide list", cobi: "COBI’s pick", family_rule: "a family rule", subject_map: "the subject map" };
  function plainKey(s) { return String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); }
  function called(call) { return (call && call.recommend) || {}; }
  function codeSettled(d, call) {
    var s = d.common ? d.common_source : "", r = called(call);
    return s === "person" || s === "statewide_filing" || (s === "cobi" || s === "family_rule") && (d.common_confidence == null || d.common_confidence >= SURE)
      || s === "subject_map" && (!!(call && call.filing) || r.common === d.common && r.confidence >= SURE / 100);
  }
  function codePick(d, rec, call) {
    var c = (rec && rec.common) || {}, r = called(call), cobi = d.common_source === "cobi";
    if (d.common) return { code: d.common, conf: cobi ? d.common_confidence || 0 : r.common === d.common ? Math.round(100 * (r.confidence || 0)) : null,
      why: cobi ? "COBI picked it for this code at this college" : "The subject map names it for this code at every college" };
    return c.code ? { code: c.code, conf: c.confidence || 0, why: String(c.why || "").replace(/\.$/, "") } : null;
  }
  /* Every college's own code, as its list stands now: one reader for the round and for the Local subject codes list. */
  function localRows(F) {
    var T = F[LOCAL] || {}, cols = T.columns || [], calls = {}, out = [];
    ((F[CALLS] || {}).codes || []).forEach(function (c) { calls[plainKey(c.code)] = c; });
    (T.colleges || []).forEach(function (x) { (x.rows || []).forEach(function (r) {
      var d = {}; cols.forEach(function (c, i) { d[c] = r[i]; });
      out.push({ x: x, d: d, call: calls[plainKey(d.code)] });
    }); });
    return out;
  }
  /* What the round still asks about: a code with credit courses that is a subject and has no curated common subject. */
  function codeOpen(d, call) { return !!d.credit_courses && d.title_state !== "not_a_subject" && !codeSettled(d, call); }
  function subjectNames(F) {
    var D = (F[SUBJECT_NAMES] || {}).disciplines || {}, named = {};
    Object.keys(D).forEach(function (n) { named[D[n].canonical_subj4] = n; });
    return named;
  }
  var NAME_FROM = { index: "the catalog's index", "course pages": "the catalog's course pages" };
  /* The rows of the Local subject codes list (commons_canonical_lists.js). A person's save and the statewide list stand at 100. A code marked as
     not a subject stands under none, whatever the statewide list says of its letters. Some addresses in the file are the state list's own file, not a page. */
  function localCodeRows(F) {
    var named = subjectNames(F), rows = localRows(F), homes = nameHomes(rows);
    return rows.map(function (o) {
      var d = o.d, none = d.title_state === "not_a_subject", common = none ? "" : d.common || "", p = common ? codePick(d, null, o.call) : null, sure = /^(person|statewide_filing)$/.test(d.common_source) ? 100 : p && p.conf;
      var e = pointsElsewhere(d, homes); if (e && !named[e.code]) e = null;
      if (e) sure = 100 - namePick(e, d, named).conf;   /* what is left when its own name argues against it */
      return { slug: o.x.slug, college: o.x.college, code: d.code, name: d.printed_name || "", elsewhere: e ? { code: e.code, subject: named[e.code], n: e.n, own: e.own } : null, common: common, subject: common ? named[common] || d.discipline || "" : "",
        from: common ? CODE_FROM[d.common_source] || "" : "", sure: common ? sure : null, credit: d.credit_courses || 0, noncredit: d.noncredit_courses || 0, categories: d.categories || [],
        catalog: d.side === "catalog" ? d.catalog_courses || 0 : 0, side: d.side, address: /^https?:\/\//i.test(d.address || "") ? d.address : "", nameFrom: NAME_FROM[d.title_source] || d.title_source || "", none: none, open: codeOpen(d, o.call) };
    });
  }
  /* One statewide answer for a code covers every college that uses its letters. This finds the codes whose own printed name says something else: one
     other common subject holds that name at three times as many colleges as the one this code sits under, so at three colleges or more. Only colleges
     with credit courses under the name are counted: noncredit subjects are kept apart (Sam, 2026-11-21). A person's answer stands, and COBI's own
     pick read the name already. */
  function nameKey(s) { return plainKey(String(s || "").replace(/&/g, " and ")); }
  function nameHomes(rows) {
    var by = {};
    rows.forEach(function (o) {
      var d = o.d, k = nameKey(d.printed_name), t; if (!k || !d.common || !d.credit_courses || d.title_state === "not_a_subject") return;
      t = by[k] = by[k] || {}; (t[d.common] = t[d.common] || {})[o.x.slug] = true;
    });
    return by;
  }
  function pointsElsewhere(d, homes) {
    var t = homes[nameKey(d.printed_name)], best = null, own;
    if (!t || !d.common || d.common_source !== "statewide_filing" || !d.credit_courses || d.title_state === "not_a_subject") return null;
    own = Object.keys(t[d.common] || {}).length;
    Object.keys(t).sort().forEach(function (c) { var n = Object.keys(t[c]).length; if (c !== d.common && (!best || n > best.n)) best = { code: c, n: n, own: own }; });
    return best && best.n >= 3 * own ? best : null;
  }
  function namePick(e, d, named) {
    return { code: e.code, conf: Math.round(100 * e.n / (e.n + e.own)), why: count(e.n, "college files", "colleges file") + " this name under " + e.code + " " + named[e.code] + ", and " + e.own + " under " + d.common };
  }
  /* which: nothing for the codes with no curated common subject, "names" for those whose own name points to another, "all" for every credit code (Find). */
  function codesItems(F, which) {
    var recs = {}, named = subjectNames(F), by = {}, rows = localRows(F), homes = which ? nameHomes(rows) : null;
    ((F[PICKS] || {}).colleges || []).forEach(function (x) { (x.rows || []).forEach(function (r) { recs[x.slug + "|" + r.code] = r; }); });
    rows.forEach(function (o) {
      var x = o.x, d = o.d, call = o.call, k, e = which ? pointsElsewhere(d, homes) : null; if (e && !named[e.code]) e = null;
      if (which === "names" ? !e : which ? !d.credit_courses : !codeOpen(d, call)) return;
      k = plainKey(d.code) + "|" + plainKey(d.printed_name);
      (by[k] = by[k] || []).push({ id: "SUBJ:" + x.slug + "|" + d.code + "|credit", slug: x.slug, college: x.college, code: d.code, name: d.printed_name || "", n: d.credit_courses, now: d.title_state === "not_a_subject" ? "marked as no subject" : d.common ? "under " + d.common + " " + (named[d.common] || "") + ", " + (CODE_FROM[d.common_source] || "from the daily update") : "no common subject yet",
        wants: codeOpen(d, call) || !!e, renamed: d.title_state === "person", sits: e ? d.common : "", pick: e ? namePick(e, d, named) : codePick(d, recs[x.slug + "|" + d.code], call), call: call });
    });
    return Object.keys(by).map(function (k) { return codesItem(by[k].sort(function (a, b) { return b.n - a.n || (a.college < b.college ? -1 : 1); }), named); }).sort(codesOrder);
  }
  /* The colleges of an item can carry different picks. The one that covers the most courses leads, with its lowest confidence. */
  function codesItem(open, named) {
    var one = open[0], picks = {}, call = one.call || {}, reads;
    open.forEach(function (o) {
      var p = o.pick, to = p && named[p.code]; if (!to) return;
      var r = picks[to] = picks[to] || { ruling: "move", to: [to], conf: p.conf, why: p.why, n: 0 };
      r.n += o.n; r.conf = r.conf == null || p.conf == null ? null : Math.min(r.conf, p.conf);
    });
    reads = Object.keys(picks).map(function (t) { return picks[t]; }).sort(function (a, b) { return b.n - a.n || (b.conf || 0) - (a.conf || 0); }).slice(0, 2);
    /* A name that points elsewhere has two readings: that subject, and the one the code sits under. Choosing the second keeps it there, as a person's answer. */
    var sits = reads[0] && named[one.sits] && open.every(function (o) { return o.sits === one.sits; });
    if (sits) reads = [reads[0], { ruling: "move", to: [named[one.sits]], conf: 100 - reads[0].conf, why: "One statewide answer for the letters " + one.code + " puts it there", n: reads[0].n }];
    return { two: sits ? "The first is where its name points, the second where it sits now." : "", key: one.code + (one.name ? ", " + one.name : ""), title: "", name: one.name, renamed: open.every(function (o) { return o.renamed; }), code: one.code, now: "", open: open, reads: reads, conf: reads[0] ? reads[0].conf || 0 : 0, other: "move",
      start: reads[0] ? null : { to: [] }, n: open.reduce(function (t, o) { return t + o.n; }, 0),
      also: (call.local_titles || []).filter(function (t) { return plainKey(t[0]) !== plainKey(one.name); }), titles: call.titles || [] };
  }
  /* A code looked up by its letters, settled or not, so a person can correct one. "AHS, Foothill" is that code at that college alone, by its
     name or its short name. live is each college's saved answer, over the daily file's.
     found marks a save that may replace the answer the person was shown, and no other. */
  function codesFound(F, text, live) {
    var got = codesAt(F, text, live, String(text || "").lastIndexOf(","));
    return got.length || String(text || "").indexOf(",") < 0 ? got : codesAt(F, text, live, -1);   /* a code can hold a comma of its own */
  }
  function codesAt(F, text, live, cut) {
    var want = plainKey(cut < 0 ? text : text.slice(0, cut)), at = cut < 0 ? "" : plainKey(text.slice(cut + 1)), named = subjectNames(F), L = want ? codesItems(F, "all") : [], exact;
    /* A college's whole name or short name is tried first: Mission College is also inside Los Angeles Mission College. */
    function whole(x) { return plainKey(x.slug) === at || plainKey(x.college) === at; }
    var one = at && ((F[LOCAL] || {}).colleges || []).some(whole);
    /* Read again from the colleges left, so one college's code shows that college's reading. */
    if (at) L = L.map(function (x) { var left = x.open.filter(function (o) { return one ? whole(o) : plainKey(o.college).indexOf(at) >= 0; }); return left.length ? codesItem(left, named) : null; }).filter(Boolean);
    exact = L.filter(function (x) { return plainKey(x.code) === want; });
    /* As it was typed first: AC/R and ACR are two codes at one college. */
    function typed(x) { return x.code.toUpperCase() === (cut < 0 ? String(text) : text.slice(0, cut)).trim().toUpperCase() ? 0 : 1; }
    exact.sort(function (a, b) { return typed(a) - typed(b); });
    return (exact.length ? exact : L.filter(function (x) { return plainKey(x.code).indexOf(want) === 0; })).slice(0, 20).map(function (x) {
      var by = {};
      return codesNamed(Object.assign({}, x, { found: true, open: x.open.map(function (o) {
        var v = live && live[o.id] != null ? savedCode(live[o.id]) : null;
        if (v) by[o.id] = v.local_title;
        return !v ? o : Object.assign({}, o, { saved: live[o.id], wants: o.wants && !codeStands(v), now: v.common_code ? "under " + v.common_code + " " + (named[v.common_code] || "") + ", " + CODE_FROM.person : v.not_a_subject ? "marked as no subject" : o.now });
      }) }), by);
    });
  }
  /* What the Priority List says of them; scripts/build_priority_items.js asks. */
  function codesFigures(F) { return figuresOf(codesItems(F)); }
  function figuresOf(L) {
    return { n: L.length, pairs: L.reduce(function (t, x) { return t + x.open.length; }, 0), courses: L.reduce(function (t, x) { return t + x.n; }, 0),
      at: [].concat.apply([], L.map(function (x) { return x.open.map(function (o) { return [o.college, o.code || x.code]; }); })),   /* each code at each college, for the job's size */
      sure: L.filter(function (x) { return x.conf >= SURE; }).length, first: L[0] ? L[0].key + ": " + codesLine(L[0]) : "" };
  }
  /* The confident first, in the bands the Subjects page counts in; in a band, the code with the most courses. */
  function codesBand(c) { return c >= SURE ? 3 : c >= 75 ? 2 : c >= 50 ? 1 : 0; }
  function codesOrder(a, b) { return codesBand(b.conf) - codesBand(a.conf) || b.n - a.n || (a.key < b.key ? -1 : 1); }
  function codesLine(item) { return (item.name ? (item.renamed ? "Named " + item.name + " by a person" : "Printed as " + item.name) : "No printed name on file") + " at " + count(item.open.length, "college", "colleges") + ", " + count(item.n, "credit course", "credit courses") + "."; }
  function codesFacts(item) {
    var out = [{ label: "Taught at", lines: item.open.map(function (o) { return o.college + ", " + o.code + ": " + count(o.n, "credit course", "credit courses") + (o.renamed && !item.renamed ? ", named " + o.name + " by a person" : "") + (item.found ? ", " + o.now : ""); }) }];
    if (item.also.length) out.push({ label: "Other names for this code at other colleges", lines: item.also.slice(0, 5).map(function (t) { return t[0] + " (" + (t[1].length > 3 ? count(t[1].length, "college", "colleges") : t[1].join(", ")) + ")"; }) });
    else if (item.titles.length) out.push({ label: "Some courses under this code", lines: item.titles.slice(0, 5) });
    return out;
  }
  function savedCode(text) { var v; try { v = JSON.parse(text); } catch (e) { return { odd: true }; } return v && typeof v === "object" ? v : { odd: true }; }
  function codeStands(v) { return !!(v.odd || v.common_code || v.not_a_subject); }
  function codesStart() {
    return curationRows("select=course_id,field,value&field=eq." + LOCAL_FIELD + "&order=course_id.asc").then(function (rows) {
      var full = {}, part = {}, live = {};
      rows.forEach(function (r) { var v = savedCode(r.value); live[r.course_id] = r.value; if (codeStands(v)) full[r.course_id] = true; else if (v.local_title) part[r.course_id] = v.local_title; });
      return { full: full, part: part, live: live };
    });
  }
  function codesLess(x, full, part) { var left = codesOnly(x, function (o) { return !full[o.id]; }); return left && codesNamed(left, part || {}); }
  /* A name someone saved since the daily update stands in for the printed one, on the item too when all its colleges carry it. */
  function codesNamed(x, by) {
    if (!x.open.some(function (o) { return by[o.id] && by[o.id] !== o.name; })) return x;
    var open = x.open.map(function (o) { return by[o.id] ? Object.assign({}, o, { name: by[o.id], renamed: true }) : o; }), one = open[0].name, all = open.every(function (o) { return o.name === one; });
    return Object.assign({}, x, { open: open }, all ? { name: one, renamed: open.every(function (o) { return o.renamed; }), key: x.code + ", " + one } : {});
  }
  /* A corrected name leaves the code open: it comes straight back under that name, for its common subject. */
  function codesRest(x, got, rows) {
    var by = {}, left; (rows || []).map(function (r) { return r.course_id; }).concat(got.same || []).forEach(function (id) { by[id] = got.named; });   /* a college that had this name already comes back with the ones just named */
    left = got.named ? codesOnly(x, function (o) { return by[o.id] && o.wants; }) : null;
    return { item: left && codesNamed(left, by), gone: [x.key], stay: !!left };
  }
  function codesOnly(x, keeps) {
    var left = x.open.filter(keeps);
    return !left.length ? null : left.length === x.open.length ? x : Object.assign({}, x, { open: left, n: left.reduce(function (t, o) { return t + o.n; }, 0) });
  }
  /* Three answers: its common subject, a corrected name, or not a subject. A college that saved a subject for the code keeps it, unless the
     person looked the code up and saw that answer. One that saved only a name keeps the name: the subject joins it in the same row. was is the row as it was, which Undo files again; at is when it was
     saved, so a row someone changes meanwhile stays theirs. */
  function codesCheck(item, ans, D, names, name) {
    var move = ans.ruling === "move", code = move && names.indexOf(ans.to[0]) >= 0 ? name(ans.to[0]).split(" ")[0] : "";
    if (move && !/^[A-Z]{4}$/.test(code)) return Promise.resolve({ stop: "Not saved: the common subjects could not be read. Reload to try again." });
    return standing(item.open.map(function (o) { return o.id; }), [LOCAL_FIELD], true).then(function (S) {
      var kept = 0, same = [], rows = [];
      item.open.forEach(function (o) {
        var was = (S[o.id] || {})[LOCAL_FIELD], v = was ? savedCode(was.value) : {}, base, row;
        if (codeStands(v) && !(item.found && o.saved === was.value)) { kept++; return; }
        if (move ? v.common_code === code : ans.ruling === "none" ? v.not_a_subject && !v.local_title && !v.common_code : v.local_title === ans.name) { same.push(o.id); return; }
        /* The daily update reads a saved name as "it is a subject" (kb/_build_local_subject_titles.py), so not a subject clears the name too. */
        base = Object.assign({}, v); ["odd", "not_a_subject", "before"].concat(ans.ruling === "none" ? ["local_title", "title_generated", "common_code", "confidence"] : ans.ruling === "name" ? ["title_generated"] : []).forEach(function (k) { delete base[k]; });
        row = { course_id: o.id, field: LOCAL_FIELD, stamp: true, value: Object.assign({}, base, move ? { common_code: code, confidence: ans.conf == null ? null : ans.conf } : ans.ruling === "none" ? { not_a_subject: true } : { local_title: ans.name },
          { via: "cc-round", words: ans.words || "", before: was ? JSON.stringify(Object.assign({}, v, { before: undefined })) : null }) };
        if (was) { row.at = was.reviewed_at; row.was = was.value; }
        rows.push(row);
      });
      return rows.length ? { rows: rows, how: "fill", kept: kept, named: ans.ruling === "name" ? ans.name : "", same: same } : same.length && !kept ? { stop: move ? "Nothing to save: it is filed there already." : "Nothing to save: that answer is on file already." }
        : { stop: "Not saved: " + (item.open.length === 1 ? "that college has" : "those colleges have") + " a saved answer for this code already. It stands." };
    });
  }

  function codesSaid(item, ans, name) { return ans.ruling === "none" ? "mark it as not a subject" : ans.ruling === "name" ? "name it " + (ans.name || "as you type it") : nosubjSaid(item, ans, name); }
  function codesLacks(item, ans) {
    if (ans.ruling === "name") return !/[a-z]{2}/i.test(ans.name || "") ? "Type its name." : ans.name === item.name ? "That is its name already." : "";
    return ans.ruling === "none" || ans.to[0] ? "" : "Choose a common subject.";
  }
  function codesAfter(x, ans, res, name) {
    if (!res.saved) return "Not saved: someone saved an answer for " + x.key + " just now. It stands.";
    return "Saved: " + x.key + (ans.ruling === "none" ? " is marked as not a subject" : ans.ruling === "name" ? " is named " + ans.name : " is under " + name(ans.to[0])) + " at " + count(res.saved, "college", "colleges") + "." +
      (res.kept ? " " + count(res.kept, "college keeps", "colleges keep") + " a saved answer." : "") + " The daily update carries it.";
  }

  /* What the page asks of a round: items to work, said (an answer in words), lacks (what an answer still needs), line and facts (what a
     person judges by), check (the fresh read and the rows), after and note (what a save does), answers (the form's choices). One
     press on a confirm covers many courses, so it adds start and less (who is saved already), rest and order (what a save leaves, and
     where that goes), shows (the courses for the list beside it) and one (the course its Change works on). other is the answer an
     item's Change starts from, when it is not the default; why names the reason box, when an answer needs one. An item with a start has
     no default: its form shows at once, from that answer. to names the box for the subject. */
  var MOVE = ["move", "Move it"], ALSOIN = ["crosslist", "Also list it elsewhere"], KEEP = ["keep", "Keep it here"];
  var ROUNDS = {
    misfile: { items: misfileItems, said: misfileSaid, lacks: misfileLacks, line: under, facts: misfileFacts, check: misfileCheck, rule: RULINGS.misfile, noun: "course", hold: "_CCR_LIST::",
      rows: misfileRows, answers: [MOVE, ALSOIN, ["split", "Split it"], KEEP], second: true, two: "Two reads disagree. The more confident is first.", note: "Nothing moves until the next re-mint.",
      after: function (x, ans, res, name) { return "Saved: " + x.key + ", " + misfileSaid(x, ans, name) + ". It waits for the next re-mint."; } },
    doubt: { items: doubtItems, said: misfileSaid, lacks: misfileLacks, line: under, facts: doubtFacts, check: doubtCheck, rule: RULINGS.doubt, noun: "course", hold: "_CCR_LIST::",
      rows: doubtRows, answers: [MOVE, ALSOIN, KEEP], two: "Its description fits two subjects. The closer one is first.", note: "A moved course takes its new number at the next re-mint.",
      after: function (x, ans, res, name) { return "Saved: " + x.key + ", " + misfileSaid(x, ans, name) + ". The daily update puts it in the reference." + (ans.ruling === "move" ? " It takes its new number at the next re-mint." : ""); } }
  };
  ROUNDS.confirm = { items: confirmItems, said: confirmSaid, line: confirmLine, facts: confirmFacts, check: confirmCheck, noun: "common subject", hold: "_CCR_LIST::confirm::",
    rows: confirmRows, two: "The first covers only the courses the next re-mint waits on.", note: "A confirm changes no course.",
    after: confirmAfter, start: confirmStart, less: confirmLeft, rest: confirmRest, order: confirmOrder,
    shows: function (item) { return { ids: item.open.map(function (c) { return c.id; }), words: "the courses under " + item.now + " that wait for a confirm" }; },
    one: function (item, id, titleOf) { return { key: id, title: titleOf(id), now: item.now, job: "confirm", reads: [], other: "move", round: ROUNDS.doubt }; } };
  ROUNDS.foldlook = { items: foldlookItems, said: foldlookSaid, lacks: foldlookLacks, line: foldlookLine, facts: foldlookFacts, check: foldCheck(RULINGS.foldlook, foldlookRows), rule: RULINGS.foldlook, noun: "common course", hold: "_CCR_LIST::foldlook::",
    rows: foldlookRows, answers: [INTO, STAYS, ANOTHER], into: { another: { label: "C-ID or common course number", of: foldGroups } }, all: true, two: "The stronger answer is first.", note: "A fold waits for the next build.",
    after: foldlookAfter, rest: foldlookRest, order: byConf,
    one: function (item, id) {
      var c = item.open.filter(function (x) { return x.id === id; })[0] || item.open[0];
      return { key: c.id, title: c.r.title || "", now: item.key, into: [(c.r.target + " " + (c.r.target_title || "")).trim()], open: [c], reads: [], groups: item.groups,
        other: c.why.rule ? "keep" : item.groups && item.open.length === 1 ? "another" : item.reads[0].ruling === "keep" ? "fold" : "keep", answers: foldWays(c.why.rule, item.groups), round: ROUNDS.foldlook };
    } };
  ROUNDS.foldretire = { items: foldretireItems, said: foldretireSaid, lacks: foldretireLacks, line: foldretireLine, facts: foldretireFacts, check: foldCheck(RULINGS.foldretire, foldretireRows), rule: RULINGS.foldretire, noun: "M-ID", hold: "_CCR_LIST::foldretire::",
    rows: foldretireRows, answers: [["retire", "Retire it"], ["keep", "Keep it"]], why: function (ruling) { return ruling === "keep" ? "Reason it stays" : ""; }, note: "The number retires at the next re-mint. Nothing is deleted.",
    after: function (x, ans) { return "Saved: " + (ans.ruling === "keep" ? x.key + " stays." : x.key + " retires at the next re-mint. Nothing is deleted."); } };
  ROUNDS.nosubj = { items: nosubjItems, said: nosubjSaid, lacks: function (item, ans) { return ans.to[0] ? "" : "Choose a common subject."; }, line: function (item) { return (item.issuer ? "Issuer: " + item.issuer + ". " : "") + item.why; },
    facts: nosubjFacts, check: nosubjCheck, noun: "credential", hold: "_CCR_LIST::nosubj::", rows: nosubjRows, answers: [["move", "Set common subject"]], to: "Its common subject",
    note: "", start: nosubjStart, less: function (x, full) { return full[x.key] ? null : x; }, order: nosubjOrder,
    after: function (x, ans, res, name) { return "Saved: " + x.key + " is under " + name(ans.to[0]) + ". The Exhibits list shows it from now on."; } };

  ROUNDS.codes = { items: codesItems, figures: codesFigures, said: codesSaid, lacks: codesLacks, line: codesLine, facts: codesFacts, check: codesCheck, noun: "local code", hold: "_CCR_LIST::codes::",
    answers: [["move", "Set common subject"], ["name", "Correct its name"], ["none", "Not a subject"]], to: "Its common subject", two: "COBI’s picks differ by college. The one with the most courses is first.",
    note: "Saves for the colleges listed here only.", find: "Find a local code", start: codesStart, less: codesLess, rest: codesRest, order: codesOrder, after: codesAfter };
  function codenamesItems(F) { return codesItems(F, "names"); }
  ROUNDS.codenames = Object.assign({}, ROUNDS.codes, { items: codenamesItems, figures: function (F) { return figuresOf(codenamesItems(F)); }, hold: "_CCR_LIST::codenames::" });

  /* course: any common course, looked up by its number or by words in its title, for the corrections no list asks about. Its common subject takes
     the doubt round's three answers and the same rows. Its name is the unified_title row the old Courses list wrote. The reference's own file says
     where it sits today: 913 of the 15,935 M-IDs wait on a re-mint, so their letters name another subject. */
  var TITLE = "unified_title", SAVED = [FULL, ALSO, TITLE], COURSE_FILE = "unified_courses_data.js", MOST = 30;
  var SUBJECT_FROM = { top_code: "its TOP code, which waits on a second signal or a person", top_division: "its TOP division, which waits on a second signal or a person", subject_map: "its local subject code",
    subject_map_edge: "its local subject code", title_keyword: "words in its title", description: "its catalog description", description_and_top: "its catalog description, with its TOP code agreeing",
    coci_reference: "the state course list", pile_mint: "the day it got its number, and no person has confirmed it" };
  function dataFile(file, name, part) {
    return new Promise(function (ok, no) {
      var T = root && root.CPL_TABS;
      function have() { return root && root[name] && root[name][part]; }
      if (have()) return ok(have());
      if (!T || typeof T.loadScript !== "function") return no(new Error("no loader"));
      T.loadScript(file, name, function () { if (have()) ok(have()); else no(new Error(file + " did not arrive")); });
    });
  }
  function courseFile() { return dataFile(COURSE_FILE, "CPL_UNIFIED_COURSES", "rows"); }
  /* A number finds its one course. Words find the titles that hold all of them, the shortest title first. */
  function wordsOf(s) { return String(s || "").toLowerCase().replace(/&/g, " and ").split(/[^a-z0-9]+/).filter(Boolean); }
  function courseMatch(rows, text) {
    var id = String(text || "").trim().toUpperCase().replace(/\s+/g, " "), one = rows.filter(function (r) { return r.id === id; }), words = wordsOf(text);
    if (one.length || !words.length) return one;
    return rows.filter(function (r) { var t = " " + wordsOf(r.title).join(" "); return words.every(function (w) { return t.indexOf(" " + w) >= 0; }); })
      .sort(function (p, q) { return p.title.length - q.title.length || (p.title < q.title ? -1 : p.title > q.title ? 1 : 0); });
  }
  /* What only the old Courses card said: where the other common courses under the same local codes sit, and which of its subject carry a name. */
  function courseLetters(rows, r) {
    var codes = r.subj || [], by = {}, n = 0;
    rows.forEach(function (o) { if (o.id !== r.id && o.disc && (o.subj || []).some(function (x) { return codes.indexOf(x) >= 0; })) { n++; by[o.disc] = (by[o.disc] || 0) + 1; } });
    var top = Object.keys(by).sort(function (a, b) { return by[b] - by[a] || (a < b ? -1 : 1); }).slice(0, 3);
    return n ? "Of the " + count(n, "other common course", "other common courses") + " under " + (codes.length === 1 ? "that code, " : "those codes, ") + top.map(function (d, i) { return by[d].toLocaleString("en-US") + (i ? "" : by[d] === 1 ? " sits" : " sit") + " in " + d; }).join(", ") + "." : "";
  }
  function courseNamed(rows, r, subject, name) {
    var key = wordsOf(name).join(" ");
    return key && subject ? rows.filter(function (o) { return o.id !== r.id && o.disc === subject && wordsOf(o.title).join(" ") === key; }).map(function (o) { return o.id; }) : [];
  }
  function courseTwins(ids) { return ids.length ? ids.slice(0, 3).join(", ") + (ids.length > 3 ? " and " + (ids.length - 3) + " more" : "") + (ids.length === 1 ? " already carries" : " already carry") + " that name" : ""; }
  /* What a common course's name should not hold. Said on the Save button, never a stop. */
  var NAME_NOISE = [[/^\s*[A-Z]{2,6}\s*-?\s*M?\d{2,4}[A-Z]?\b/, "a course code"], [/\b\d+(\.\d+)?\s*(units?|hours?|credits?)\b/i, "a unit count"], [/\bat\s+[a-z .'-]+\b(college|university)\b/i, "a college’s name"],
    [/^[^a-z]*[A-Z]{4,}[^a-z]*$/, "capitals throughout"], [/[.,;:]\s*$/, "trailing punctuation"]];
  function nameNoise(name) { return NAME_NOISE.filter(function (n) { return n[0].test(name); }).map(function (n) { return n[1]; }).join(" and "); }
  function courseItem(r, live, rows) {
    var L = live || {}, now = L[FULL] || r.disc || "", official = r.id_system !== "M-ID", name = L[TITLE] || r.title || r.id;
    return { key: r.id, title: name, name: name, now: now, rec: r, was: L, job: "confirm", reads: [], other: now ? "keep" : "move", start: { ruling: now ? "keep" : "move", to: [] },
      letters: courseLetters(rows || [], r), named: function (n) { return courseNamed(rows || [], r, now, n); },
      answers: [now ? KEEP : null, now ? MOVE : ["move", "Set common subject"], now ? ALSOIN : null, official ? null : ["name", "Correct its name"]].filter(Boolean) };
  }
  function courseFound(text) {
    return courseFile().then(function (rows) {
      var hit = courseMatch(rows, text), some = hit.slice(0, MOST);
      return standing(some.map(function (r) { return r.id; }), SAVED).then(function (live) { return { n: hit.length, items: some.map(function (r) { return courseItem(r, live[r.id], rows); }) }; });
    });
  }
  function courseSaid(item, ans, name) {
    var odd = ans.ruling === "name" && ans.name ? nameNoise(ans.name) : "";
    var twins = ans.ruling === "name" && ans.name ? [courseTwins(item.named(ans.name)), odd ? "it carries " + odd : ""].filter(Boolean).join("; ") : "";
    return ans.ruling === "name" ? "name it " + (ans.name || "as you type it") + (twins ? " (" + twins + ")" : "") : !item.now && ans.ruling === "move" ? "put it under " + (name || String)((ans.to || [])[0]) : misfileSaid(item, ans, name); }
  function courseLacks(item, ans) { return ans.ruling === "name" ? codesLacks(item, ans) : misfileLacks(item, ans); }
  function courseLine(item, name) { return item.now ? under(item, name) : "It has no common subject yet."; }
  function courseFacts(item) {
    var r = item.rec, L = item.was, second = L[ALSO] != null ? L[ALSO] : (r.xdisc || []).join(", "), by = r.locked || r.reviewed_by || (r.flags && r.flags.reviewed), from = SUBJECT_FROM[r.dsrc];
    var fresh = [L[FULL] != null && L[FULL] !== r.disc ? "the common subject " + L[FULL] : "", L[TITLE] != null && L[TITLE] !== r.title ? "the name " + L[TITLE] : ""].filter(Boolean);
    return [{ label: "", lines: [((r.subj || []).length ? "Taught under the local code" + (r.subj.length === 1 ? " " : "s ") + r.subj.slice(0, 6).join(", ") + ". " : "") + "Its row in the list shows its local courses under Local courses.",
      item.letters || "",
      item.named && courseTwins(item.named(item.name)) ? courseTwins(item.named(item.name)).replace("that name", "this name") + " under the same common subject." : "",
      second ? "It is also listed under " + second + "." : "",
      L[FULL] != null ? "A person saved its common subject." : by ? "A person confirmed its common subject." : from && item.now ? "Its common subject came from " + from + (r.dconf == null ? "" : ", " + Math.round(100 * r.dconf) + " of 100 sure") + "." : "",
      fresh.length ? "Saved here since the list was built: " + fresh.join(", and ") + "." : "",
      r.id_system !== "M-ID" ? "It is an official " + (r.id_system === "C-ID" ? "C-ID" : "common course number") + ", so it keeps its own title." : ""].filter(Boolean) }];
  }
  /* The save stands only over what this page showed: a field someone saved since stops it. Undo puts a replaced value back. */
  function courseCheck(item, ans, D, known) {
    var J = RULINGS.doubt;
    return Promise.all([liveRulings(J, D || mergeRulings(J, [])), standing([item.key], SAVED)]).then(function (got) {
      var N = got[0], now = got[1][item.key] || {}, moved = SAVED.filter(function (f) { return (now[f] == null ? null : now[f]) !== (item.was[f] == null ? null : item.was[f]); })[0];
      if (moved) return { D: N, stop: "Not saved: someone saved " + (moved === TITLE ? "a name" : moved === ALSO ? "a second subject" : "a common subject") + " for " + item.key + " after this page opened. That save stands. Find it again to see it." };
      var also = now[ALSO] != null ? now[ALSO] : (item.rec.xdisc || []).join(", ");
      var rows = ans.ruling === "name" ? [{ course_id: item.key, field: TITLE, value: ans.name, stamp: true }] : doubtRows(item, ans, N.by[item.key] || null, Date.now(), namesIn(also, known || []));
      return { D: N, how: "put", rows: rows.map(function (w) { return now[w.field] != null && w.course_id === item.key ? Object.assign({ was: now[w.field] }, w) : w; }) };
    });
  }
  function courseAfter(x, ans, res, name) {
    return "Saved: " + x.key + (ans.ruling === "name" ? " is named " + ans.name + "." : ans.ruling === "move" ? " is under " + name(ans.to[0]) + "." : ans.ruling === "crosslist" ? " stays under " + name(x.now) + " and is also listed under " + name(ans.to[0]) + "." : " stays under " + name(x.now) + ".") + " The daily update carries it.";
  }
  ROUNDS.course = { said: courseSaid, lacks: courseLacks, line: courseLine, facts: courseFacts, check: courseCheck, after: courseAfter, rule: RULINGS.doubt, noun: "common course", hold: "_CCR_LIST::course::", answers: [KEEP],
    note: "A moved course takes its new number at the next re-mint.", find: "Find a common course", nameIs: "Its name",
    why: function () { return "Reason (optional). Say so if it holds for similar courses."; },
    ask: "Type a common course’s number, such as WELD M1003, or words from its title.", none: function () { return "No common course has that number, or all of those words in its title."; } };

  /* title: any exhibit title in the reference, found by words from it or from a MAP title under it. It files the rows the old reference tab filed:
     the name, the issuing agencies, and where it is taught. A name that is already a title joins the two, and says so on the button. Sam, 2026-11-17:
     "Keep Cx and portfolio together since they function the same and result in a letter grade", so a graded title never joins a cert-based one. */
  var REF_FILE = "credential_reference_data.js", TYPES_FILE = "kb/exhibit_left_map.json", REF = null;
  var EX = { name: "unified_title_override", join: "unified_title_merge_confirm", agency: "issuing_agency_override", more: "issuing_agency_additional_override", school: "training_agency_override", sites: "training_sites_override" };
  var EX_ALL = Object.keys(EX).map(function (k) { return EX[k]; }), COMBINED = "issuer_resolution", EX_READ = EX_ALL.concat(COMBINED);
  function tidy(s) { return String(s == null ? "" : s).trim().replace(/\s+/g, " "); }
  function each(list) { return list.map(tidy).filter(function (x, i, all) { return x && all.indexOf(x) === i; }); }
  function split(v, by) { return each(String(v || "").split(by)); }
  function sorted(set) { return Object.keys(set).sort(function (a, b) { return a.toLowerCase() < b.toLowerCase() ? -1 : 1; }); }
  function listed(names) { return names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " and " + names[names.length - 1]; }
  function refFile() {
    return dataFile(REF_FILE, "CPL_CREDENTIAL_REFERENCE", "unified_titles").then(function (rows) {
      if (REF && REF.rows === rows) return REF;
      var by = {}, low = {}, agency = {}, school = {};
      rows.forEach(function (r) { by[r.ut] = r; low[r.ut.toLowerCase()] = low[r.ut.toLowerCase()] || r; [r.issuer].concat(r.issuers || []).forEach(function (n) { if (n) agency[n] = 1; }); [r.trainer].concat(r.trainers || []).forEach(function (n) { if (n) school[n] = 1; }); });
      return REF = { rows: rows, by: by, low: low, titles: Object.keys(by).sort(), agency: sorted(agency), school: sorted(school) };
    });
  }
  function titleMatch(rows, text) {
    var t = tidy(text), one = rows.filter(function (r) { return r.ut === t; }), words = wordsOf(t);
    if (one.length || !words.length) return one;
    function has(name) { var n = " " + wordsOf(name).join(" "); return words.every(function (w) { return n.indexOf(" " + w) >= 0; }); }
    return rows.filter(function (r) { return has(r.ut) || (r.display_title && has(r.display_title)) || (r.raw_variants || []).some(function (v) { return has(v.r); }); })
      .sort(function (p, q) { return (has(q.ut) ? 1 : 0) - (has(p.ut) ? 1 : 0) || p.ut.length - q.ut.length || (p.ut < q.ut ? -1 : 1); });
  }
  /* A saved field is its whole row, so it carries the time it was saved; a bare value counts as saved before any time. */
  function savedValue(x) { return x && typeof x === "object" ? x.value : x; }
  function savedWhen(x) { return (x && typeof x === "object" && x.reviewed_at) || ""; }
  /* The training sites that stand: the saved list, unless a one-name save made after it says something else, as resolve_sites in
     kb/_apply_credential_review.py decides each night. null when no list stands. A college a person saved with a site stays with it. */
  function savedSites(S) {
    var got = null, one = savedValue(S[EX.school]), seen = {};
    try { got = JSON.parse(savedValue(S[EX.sites]) || ""); } catch (e) { got = null; }
    if (!Array.isArray(got)) return null;
    got = got.filter(function (x) { return x && typeof x === "object" && tidy(x.site); }).map(function (x) { return { site: tidy(x.site), college: tidy(x.college) }; })
      .filter(function (x) { var k = x.site + "\u0000" + x.college, had = seen[k]; seen[k] = true; return !had; });
    return one != null && tidy(one) !== each(got.map(function (x) { return x.site; })).join("; ") && savedWhen(S[EX.school]) > savedWhen(S[EX.sites]) ? null : got;
  }
  function sitesOf(S, r) {
    var one = savedValue(S[EX.school]);
    return savedSites(S) || (one != null ? split(one, ";") : each([r.trainer].concat(r.trainers || []))).map(function (n) { return { site: n, college: "" }; });
  }
  /* The issuing agencies that stand. Combining titles edits no row a person saved: it writes its own decision beside them, and
     issuer_resolution.js, the one browser port of kb/fold_issuer.py, says which is the newer. main is null when no row names one. */
  function issuedBy(S) {
    var R = root && root.CPL_ISSUER_RESOLUTION, made = R ? R.parse(savedValue(S[COMBINED])) : null, main = savedValue(S[EX.agency]), more = savedValue(S[EX.more]), rows = {}, got;
    if (!made) return { main: main, more: more || "" };
    [EX.agency, EX.more].forEach(function (f) { rows[f] = { value: savedValue(S[f]) || "", at: savedWhen(S[f]) }; });
    got = R.resolve(rows, made);
    return { main: got.issuer || (main === "" ? "" : null), more: got.issuer2, made: got.fold };
  }
  function titleItem(r, live, ref) {
    var S = live || {}, L = {}, by = issuedBy(S), main = by.main != null ? by.main : r.issuer || "", none = !main && by.main === "", sites = sitesOf(S, r);
    EX_ALL.forEach(function (f) { if (savedValue(S[f]) != null) L[f] = savedValue(S[f]); });
    var name = L[EX.name] || r.display_title || r.ut, first = main || none ? "name" : "agency";
    return { key: r.ut, title: name, name: name, now: main, more: split(by.more, "|").join(" | "), made: by.made || null, rec: r, was: L, ref: ref, sites: sites, aside: savedValue(S[EX.sites]) != null && !savedSites(S), reads: [], other: first, start: { ruling: first, to: [] },
      lines: { agency: each([main].concat(split(by.more, "|"))), school: sites.map(function (x) { return x.site; }) },
      answers: [["name", "Correct its name"], ["agency", "Set issuing agency"], none ? null : ["none", "No formal issuing agency"], ["school", "Set training site"]].filter(Boolean) };
  }
  function titleFound(text) {
    return refFile().then(function (ref) {
      var hit = titleMatch(ref.rows, text), some = hit.slice(0, MOST);
      return standing(some.map(function (r) { return CRED + r.ut; }), EX_READ, true).then(function (live) { return { n: hit.length, items: some.map(function (r) { return titleItem(r, live[CRED + r.ut], ref); }) }; });
    });
  }
  /* The title a typed name already is, whatever its capitals, or null. */
  function titleInto(item, name) { var o = item.ref.by[name] || item.ref.low[String(name).toLowerCase()]; return o && o.ut !== item.key ? o : null; }
  function mapTitles(r) { return count((r.raw_variants || []).length, "MAP title", "MAP titles"); }
  function titleSaid(item, ans) {
    var into = ans.ruling === "name" && titleInto(item, ans.name), odd = ans.ruling === "name" && !into && ans.name ? nameNoise(ans.name) : "";
    return into ? "join it to " + into.ut + ", which holds " + mapTitles(into) : ans.ruling === "name" ? "name it " + (ans.name || "as you type it") + (odd ? " (it carries " + odd + ")" : "")
      : ans.ruling === "agency" ? "issue it by " + (listed(ans.lines || []) || "the agency you type") : ans.ruling === "none" ? "record that no formal agency issues it" : "teach it at " + (listed(ans.lines || []) || "the site you type");
  }
  function titleLacks(item, ans) {
    var L = ans.lines || [], now = item.lines[ans.ruling] || [];
    return ans.ruling === "name" ? codesLacks(item, ans) : ans.ruling === "none" ? "" : !L.length ? (ans.ruling === "agency" ? "Type its issuing agency." : "Type where it is taught.") : L.join("|") === now.join("|") ? "That is what it says already." : "";
  }
  function titleLine(item) {
    return (item.now ? "Issued by " + listed(item.lines.agency) + "." : item.was[EX.agency] === "" ? "A person ruled that no formal agency issues it." : "It has no issuing agency yet.") + (item.lines.school.length ? " Taught at " + listed(item.lines.school) + "." : "");
  }
  function titleFacts(item) {
    var r = item.rec, L = item.was, raws = (r.raw_variants || []).map(function (v) { return v.r; }), also = (r.issuers || []).filter(function (n) { return item.lines.agency.indexOf(n) < 0; });
    return [{ label: raws.length === 1 ? "The MAP title under it" : "The " + count(raws.length, "MAP title", "MAP titles") + " under it", named: true, lines: raws.slice(0, 12).concat(raws.length > 12 ? ["and " + (raws.length - 12) + " more"] : []) },
      { label: "", lines: [item.name !== r.ut ? "The reference still files it as " + r.ut + ". The daily update carries the new name." : "",
        also.length ? "The reference also lists " + listed(also) + ". A save here adds an agency and takes none of those away." : "", combinedSaid(item.made),
        (r.cpl_types || []).length ? "CPL " + (r.cpl_types.length === 1 ? "type: " : "types: ") + listed(r.cpl_types) + "." : "No college has articulated it yet, so its CPL type is not recorded.",
        Object.keys(L).length ? "A person saved some of this after the reference was built." : r.curated_by ? "A person curated this title." : ""].filter(Boolean) }];
  }
  /* A combination that set the agency says so, with the saved agency it set aside. */
  function dayOf(v) { var t = new Date(String(v || "").slice(0, 10) + "T00:00:00Z"); return isNaN(t) ? "" : " on " + t.toLocaleDateString("en-US", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" }); }
  function combinedSaid(made) {
    var old = made ? made.superseded.filter(function (x) { return x.field === EX.agency; })[0] : null;
    return !made || !(made.setByFold || old) ? "" : (made.setByFold ? "Combining titles set this issuing agency" : "Combining titles left it without its saved issuing agency") + dayOf(made.decidedAt) + "."
      + (old ? " It set aside " + old.value + ", saved" + (dayOf(old.at) || " earlier") + "." : "") + " A save here is newer and stands.";
  }
  /* What a join joins it to, shown as the name is typed: a join is one press only after both titles are on the screen. */
  function titleReach(item, ans) {
    var o = ans.ruling === "name" && ans.name ? titleInto(item, ans.name) : null, raws = o ? (o.raw_variants || []).map(function (v) { return v.r; }) : [];
    return !o ? [] : [o.ut + " is a title already. Saving joins this one to it.",
      (o.issuer ? "Issued by " + listed(each([o.issuer].concat(o.issuers || []))) + "." : "It has no issuing agency yet.") + " It holds " + mapTitles(o) + (raws.length ? ": " + raws.slice(0, 4).join("; ") + (raws.length > 4 ? "; and " + (raws.length - 4) + " more" : "") : "") + "."];
  }
  /* The title a join lands on: a title saved to become another leads there, so the pair names the end of that chain. */
  function chainOf(title) {
    var path = [title];
    function step() {
      var last = path[path.length - 1];
      return standing([CRED + last], [EX.name]).then(function (S) {
        var v = (S[CRED + last] || {})[EX.name];
        if (!v || path.indexOf(v) >= 0 || path.length > 9) return path;
        path.push(v); return step();
      });
    }
    return step();
  }
  function groupAlong(types, path) { for (var i = path.length - 1; i >= 0; i--) { var g = (types[path[i]] || {}).group; if (g) return g; } return ""; }
  var GROUP = { graded: "graded (Credit By Exam or Portfolio Review)", cert: "cert-based (Industry Certification, Standardized Assessment, Military or Other)", mixed: "a mix of graded and cert-based types" };
  function joinStop(item, path, types) {
    var end = path[path.length - 1], a = groupAlong(types, [item.key]), b = groupAlong(types, path);
    if (end === item.key || path.indexOf(item.key) >= 0) return "Not saved: " + path[0] + " is already saved to become " + item.key + ".";
    if (!a || !b) return "Not saved: " + (a ? end : item.key) + " has no CPL type on file yet, and a join waits until both titles have one.";
    return a === b && a !== "mixed" ? "" : "Not saved: " + item.key + " is " + GROUP[a] + ", and " + end + " is " + GROUP[b] + ". A ruling keeps graded and cert-based titles apart.";
  }
  /* The keys saved to take this name, whatever its capitals. The pattern's own marks are escaped, and each answer is compared again here,
     because a star in it reads as any text. */
  function namedAs(name) {
    return curationRows("select=course_id,value&field=eq." + EX.name + "&value=ilike." + encodeURIComponent(name.replace(/[\\%_]/g, "\\$&"))).then(function (rows) {
      return rows.filter(function (x) { return String(x.value).toLowerCase() === name.toLowerCase(); }).map(function (x) { return x.course_id; });
    });
  }
  /* `stay`: another name gets past this stop, so the title stays in hand. `to`: the title a join lands on, for the receipt. */
  /* Whether each row a save wrote for a title still holds what it wrote: rows are { field, now }. */
  function titleStands(item, rows) {
    var id = CRED + item.key;
    return standing([id], EX_ALL).then(function (got) { var live = got[id] || {}; return rows.every(function (r) { return live[r.field] === r.now; }); });
  }
  function titleCheck(item, ans) {
    var id = CRED + item.key, into = ans.ruling === "name" && titleInto(item, ans.name);
    var mine = ans.ruling === "name" ? [EX.name, EX.join] : ans.ruling === "school" ? [EX.sites, EX.school] : [EX.agency, EX.more];
    return Promise.all([standing([id], EX_ALL), into ? chainOf(into.ut) : null, into ? getFile(TYPES_FILE) : null, ans.ruling === "name" && !into ? namedAs(ans.name) : []]).then(function (got) {
      var now = got[0][id] || {}, end = into ? got[1][got[1].length - 1] : ans.name, L = ans.ruling === "none" ? [] : ans.lines || [], rest = L.slice(1).join(" | "), stop = into ? joinStop(item, got[1], got[2].canonicals || {}) : "";
      if (mine.some(function (f) { return (now[f] == null ? null : now[f]) !== (item.was[f] == null ? null : item.was[f]); })) return { stop: "Not saved: someone saved " + (ans.ruling === "name" ? "a name" : ans.ruling === "school" ? "where it is taught" : "an issuing agency") + " for this title after this page opened. That save stands. Find it again to see it." };
      if (stop) return { stop: stop, stay: true };
      var first = got[3].filter(function (x) { return x !== id && x.indexOf(CRED) === 0; })[0];
      if (first) return { stop: "Not saved: " + first.slice(CRED.length) + " is already saved to take that name. To join the two, type " + first.slice(CRED.length) + ".", stay: true };
      var kept = ans.sites || L.map(function (n) { return { site: n, college: (item.sites.filter(function (x) { return x.site === n; })[0] || {}).college || "" }; });
      /* The first agency and the others are two rows of one answer, so a title with no formal agency clears both. */
      var rows = ans.ruling === "name" ? [[EX.name, end]].concat(into ? [[EX.join, end]] : []) : ans.ruling === "school" ? [[EX.sites, JSON.stringify(kept)], [EX.school, L.join("; ")]]
        : [[EX.agency, L[0] || ""]].concat(rest !== (now[EX.more] || "") || rest !== item.more ? [[EX.more, rest]] : []);
      /* Undo saves the earlier value again, as the newest, so it gives back what stood: never an agency or a site list that was set aside. */
      var stood = {};
      if (item.made) { stood[EX.agency] = item.now; stood[EX.more] = item.more; }
      if (item.aside) { stood[EX.sites] = JSON.stringify(item.sites); stood[EX.school] = each(item.lines.school).join("; "); }
      return { how: "put", to: end, rows: rows.map(function (p) { var f = p[0], w = { course_id: id, field: f, value: p[1], stamp: true }; return now[f] != null ? Object.assign({ was: stood[f] != null ? stood[f] : now[f] }, w) : w; }) };
    });
  }
  function titleAfter(x, ans, res, me, got) {
    var into = ans.ruling === "name" && titleInto(x, ans.name);
    return "Saved: " + x.key + (ans.ruling === "name" ? into ? " joins " + got.to + (got.to === into.ut ? "" : ", which " + into.ut + " is saved to become") + ". The daily update pairs them, and a reviewed update merges their records." : " is named " + ans.name + "." : ans.ruling === "none" ? " has no formal issuing agency." : ans.ruling === "agency" ? " is issued by " + listed(ans.lines) + "." : " is taught at " + listed(ans.lines) + ".")
      + (into ? "" : " The daily update carries it.");
  }
  ROUNDS.title = { reach: titleReach, names: "titles", said: titleSaid, lacks: titleLacks, line: titleLine, facts: titleFacts, check: titleCheck, after: titleAfter, noun: "exhibit title", hold: "_CCR_LIST::title::", answers: [["name", "Correct its name"]],
    lines: { agency: { label: "Its issuing agency", more: "Another issuing agency (optional)", known: "agency" }, school: { label: "Taught at", more: "Another training site (optional)", known: "school" } },
    note: "", find: "Find an exhibit title", nameIs: "Its name", reads: "the exhibit titles",
    ask: "Type words from an exhibit title, or from a MAP title under it.", none: function () { return "No exhibit title, and no MAP title under one, holds all of those words."; } };

  /* Find and replace across many exhibit titles (Sam, 2026-11-01: "use find and replace to fix things on the fly"; kept on 2026-12-26). The words
     change wherever they stand in a value, or only where they are the whole value. Each change is an answer to the title editor's own question,
     so it passes the same checks and files the same rows. A training site keeps its college when its name changes. */
  function swapped(v, F) {
    if (F.whole) return (F.mcase ? v === F.find : v.toLowerCase() === F.find.toLowerCase()) ? F.rep : v;
    return v.replace(new RegExp(F.find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), F.mcase ? "g" : "gi"), function () { return F.rep; });
  }
  function swapItems(titles) {
    return Promise.all([refFile(), curationRows("select=course_id,field,value,reviewed_at&field=in.(" + EX_READ.join(",") + ")&course_id=like." + encodeURIComponent(CRED + "*") + "&order=course_id.asc,field.asc")]).then(function (got) {
      var live = {};
      got[1].forEach(function (x) { (live[x.course_id] = live[x.course_id] || {})[x.field] = x; });
      return titles.filter(function (t) { return got[0].by[t]; }).map(function (t) { return titleItem(got[0].by[t], live[CRED + t], got[0]); });
    });
  }
  function swapRows(items, F) {
    return !F.find ? [] : items.map(function (x) {
      var was = (F.col === "name" ? [x.name] : x.lines[F.col]).map(tidy), now = was.map(function (v) { return tidy(swapped(v, F)); });
      if (now.join("|") === was.join("|")) return null;
      var ans = F.col === "name" ? { ruling: "name", name: now[0] } : { ruling: F.col, lines: each(now) };
      if (F.col === "school") ans.sites = x.sites.map(function (s, i) { return { site: now[i], college: s.college }; }).filter(function (s, i, all) { return s.site && all.map(function (o) { return o.site; }).indexOf(s.site) === i; });
      /* one new name for two sites at two colleges would drop a college, so a person sets that one */
      var clash = F.col === "school" && x.sites.some(function (s, i) { return x.sites.some(function (o, k) { return k < i && now[k] === now[i] && tidy(o.college) !== tidy(s.college); }); });
      return { item: x, was: was.join("; "), now: now.filter(Boolean).join("; "), ans: ans, lack: now.some(function (v) { return !v; }) ? "Left out: nothing would stand in its place." : clash ? "Left out: two training sites at two colleges would become one. Set it in the title editor." : titleLacks(x, ans) };
    }).filter(Boolean);
  }

  var NOSUBJ_LIST = "kb/exhibit_subject_out/worklist.json", SUBJECT_NAMES = "kb/discipline_canonical_subj4.json";
  /* The pathways job: candidate programs with a stage missing between high school and career, nearest to complete first (the file's order). */
  var PATHWAYS = "kb/reference/cpl_pathways_candidates.json", STAGES = { high_school: "high school", adult_school: "adult school", certificate: "certificate", associate: "associate degree", bachelor: "bachelor's degree", career: "career" };
  var JOBS = {
    confirm: { list: "courses", files: [COMMONS], pick: function (F) {
      var T = coursesFacts(F[COMMONS]), first = T.batch1_ids || [];
      var named = (T.by_discipline || []).some(function (r) { return r.courses; });   /* no round until the counts name each subject's courses */
      var round = named ? confirmItems(T) : null, waiting = [];
      /* The first batch confirmed in full leaves no row to list, so the list holds every course that waits; with no course named, the whole list shows. */
      if (!first.length) (round || []).forEach(function (x) { x.all.forEach(function (c) { waiting.push(c.id); }); });
      return { keys: first.length ? first : waiting.length ? waiting : null, words: first.length ? "the first batch, the courses the next content re-mint waits on" : "the courses that wait for a confirm", round: round,
        items: (T.by_discipline || []).map(function (r) {
          return { key: r.code || r.discipline, title: [r.code, r.discipline].filter(Boolean).join(" "), note: count(r.cards, "course", "courses") + (r.batch1 ? ", " + r.batch1 + " in the first batch" : "") };
        }) };
    } },
    remint: { list: "courses", files: ["kb/status/mapped_remint_readiness.json"], pick: function (F) {
      return { keys: F["kb/status/mapped_remint_readiness.json"].ready_ids || [], words: "every M-ID ready to re-mint as mapped" };
    } },
    /* Off the Priority List on purpose: it is reached from a course's own row, and it finds any course. */
    course: { list: "courses", name: "Edit this course", files: [], pick: function () { return { words: "one common course", round: [], items: [], find: courseFound }; } },
    title: { list: "exhibits", name: "Edit this title", files: [], pick: function () { return { words: "one exhibit title", round: [], items: [], find: titleFound }; } },
    /* Off the Priority List too: a word beside the Exhibits list opens it. Its box is in commons_canonical_lists.js (swapNode). */
    replace: { list: "exhibits", name: "Find and replace in exhibit titles", files: [], box: true },
    misfile: { list: "courses", files: [HELD, RULINGS.misfile.file], pick: function (F, D) {
      var open = misfileItems(F[HELD], D);
      return { keys: open.map(function (x) { return x.key; }), words: "the courses with no ruling yet", round: open };
    } },
    doubt: { list: "courses", files: ["kb/ccr_doubt.json"], pick: function (F, D) {
      var open = doubtItems(F["kb/ccr_doubt.json"], D);
      return { keys: open.map(function (x) { return x.key; }), words: "the common courses whose common subject is in doubt", round: open };
    } },
    foldlook: { list: "courses", files: [FOLDS, RULINGS.foldlook.file], pick: function (F, D) {
      var open = foldlookItems(F[FOLDS], D || filedRulings(RULINGS.foldlook, F));
      return { keys: open.map(function (x) { return x.key; }), words: "the common courses the flagged local courses came from", round: open };
    } },
    foldretire: { list: "courses", files: [FOLDS, RULINGS.foldretire.file], pick: function (F, D) {
      var open = foldretireItems(F[FOLDS], D || filedRulings(RULINGS.foldretire, F));
      return { keys: open.map(function (x) { return x.key; }), words: "the M-IDs with no local course left", round: open };
    } },
    foldstale: { list: "courses" },
    codes: { list: "subjects", name: "Local subject codes with no curated common subject", files: [LOCAL, PICKS, CALLS, SUBJECT_NAMES], pick: function (F) {
      var open = codesItems(F);
      return { words: "the local subject codes with no curated common subject", round: open, find: function (text, live) { return codesFound(F, text, live); },
        items: open.map(function (x) { return { key: x.key, title: x.key, note: count(x.open.length, "college", "colleges") + ", " + count(x.n, "course", "courses") }; }) };
    } },
    codenames: { list: "subjects", name: "Local subject codes whose name points to another common subject", files: [LOCAL, PICKS, CALLS, SUBJECT_NAMES], pick: function (F) {
      var open = codenamesItems(F);
      return { words: "the local subject codes whose name points to another common subject", round: open, find: function (text, live) { return codesFound(F, text, live); },
        items: open.map(function (x) { return { key: x.key, title: x.key, note: count(x.open.length, "college", "colleges") + ", " + count(x.n, "course", "courses") }; }) };
    } },
    held: { list: "subjects" }, titles: { list: "subjects" }, subjrule: { list: "subjects" },
    exhibit: { list: "exhibits" },
    nosubj: { list: "exhibits", files: [NOSUBJ_LIST, SUBJECT_NAMES], pick: function (F) {
      var open = nosubjItems(F[NOSUBJ_LIST], F[SUBJECT_NAMES]);
      return { keys: open.map(function (x) { return x.key; }), words: "the credentials with no common subject", round: open };
    } },
    skills: { list: "credentials" },
    terms: { list: "courses" }, stuck: { list: "course_slos" }, cor: { list: "course_slos" }, hunt: { list: "course_slos" },
    hunts: { list: "course_slos", files: ["kb/status/collect_hunts.json"], pick: function (F) {
      return { items: (F["kb/status/collect_hunts.json"].rows || []).filter(function (r) { return !r.job; }).map(function (r) { return { key: r.id, title: r.college + ": " + r.source, note: r.reason || "" }; }) };
    } },
    topfix: { list: "programs" }, programs: { list: "programs" }, catalogs: { list: "programs" },
    objectives: { list: "course_slos" }, slos: { list: "course_slos" }, plos: { list: "program_plos" },
    pathways: { list: "programs", files: [PATHWAYS], pick: function (F) {
      return { items: (F[PATHWAYS].candidates || []).map(function (c) {
        var lacks = Object.keys(c.stages || {}).filter(function (k) { return !c.stages[k].held; }).map(function (k) { return STAGES[k] || k; });
        return lacks.length ? { key: c.id, title: c.college + ": " + c.title, note: "Missing: " + lacks.join(", ") } : null;
      }).filter(Boolean) };
    } },
    signin: { list: "connections" }
  };
  /* A job that is now several opens the first of them: the catalog data job became one job a field on December 31, 2026. */
  var RENAMED = { catalogdata: "objectives" };
  /* A decision filed on a Commons card has a numbered id and no list of its own; it opens beside the courses. */
  function entry(id) { id = nowId(id); return JOBS[id] || (/^decision-/.test(String(id)) ? { list: "courses" } : null); }
  function nowId(id) { return Object.prototype.hasOwnProperty.call(RENAMED, id) ? RENAMED[id] : id; }
  /* The jobs of a file built before a rename, each under the name it has now, so its address still opens it. */
  function current(items) {
    var has = {};
    items.forEach(function (x) { has[x.id] = true; });
    return items.map(function (x) {
      var id = nowId(x.id);
      return id === x.id || has[id] ? x : Object.assign({}, x, { id: id });
    });
  }

  function address(id) { var J = entry(id); return J ? "#commons/lists/" + J.list + "/job/" + nowId(id) : ""; }

  /* The job's items, read once and kept for the visit. A file that fails says so rather than reading as no items. */
  var READ = {};
  function read(id, getJSON) {
    var J = entry(id);
    if (!J || !J.pick) return Promise.resolve({ keys: null, items: [], words: "" });
    if (!READ[id]) READ[id] = Promise.all(J.files.map(getJSON)).then(function (got) {
      var by = {}; J.files.forEach(function (f, i) { by[f] = got[i] || {}; });
      function done(D, offline) {
        var out = J.pick(by, D) || {};
        return { keys: out.keys || null, items: out.items || [], words: out.words || "", round: out.round || null, find: out.find || null, D: D, offline: !!offline };
      }
      /* A job with a round reads the live rulings over its file. A failed live read keeps the file. */
      var rule = ROUNDS[id] && ROUNDS[id].rule, D = rule && filedRulings(rule, by);
      return rule ? liveRulings(rule, D).then(done, function () { return done(D, true); }) : done(null);
    }).catch(function () { delete READ[id]; return { keys: null, items: [], words: "", failed: true }; });
    return READ[id];
  }

  /* Who a job waits on, in the page's words (Sam, 2026-12-31): waits_on for the job, parts for its shares. */
  var WAITS = { person: "Needs a person", college: "Waiting on the college", cobi: "COBI can do it" };
  /* A file built before the job carried its own word says it by its list. */
  function waitsOn(it) { return (it && (it.waits_on || (it.list === "sam" ? "person" : it.list ? "cobi" : ""))) || ""; }
  /* Each party that holds a share of a job, the one that names it first (Sam, 2026-12-31): a filter on one of them finds the job. */
  function holders(it) {
    var w = waitsOn(it), P = (it && it.parts || []).map(function (p) { return p.who; });
    return w ? [w].concat(P.filter(function (x, i) { return x !== w && P.indexOf(x) === i; })) : [];
  }
  /* A job's size: the courses on programs active in COCI it adds data to or connects. No word where the file carries no size yet. */
  var SIZED = { courses: ["course", "courses"], colleges: ["college", "colleges"], programs: ["program", "programs"], codes: ["college listing", "college listings"],
    mids: ["M-ID", "M-IDs"], credentials: ["credential", "credentials"], sources: ["source", "sources"] };
  function sizeSaid(it) { return !it || it.size === undefined ? "" : it.size ? count(it.size.courses, "course", "courses") : "Size not known"; }
  /* One party's share in the same words; the job's own size where no other party holds any of it. */
  function sizeFor(it, who) {
    var P = (it && it.parts) || [], p = P.length > 1 ? P.filter(function (x) { return x.who === who; })[0] : null, u = PARK_UNIT[it && it.id] || ["item", "items"];
    return !p ? sizeSaid(it) : p.courses == null ? count(p.n, u[0], u[1]) : count(p.courses, "course", "courses");
  }
  /* What the size was counted from, where part of the job has no course on file. */
  function sizeFrom(it) {
    var z = it && it.size, u = z && SIZED[z.by];
    return u && z.matched < z.items ? "Counted from " + z.matched.toLocaleString("en-US") + " of " + count(z.items, u[0], u[1]) + "." : "";
  }
  /* A request's day: the month and the day, with the year once it is not this one. */
  function askDay(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || "")), M = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    return m ? M[+m[2] - 1] + " " + +m[3] + (+m[1] === new Date().getFullYear() ? "" : ", " + m[1]) : String(d || "");
  }
  function askSaid(a) { return [a && a.access ? "access requested " + askDay(a.access) : "", a && a.export ? "export requested " + askDay(a.export) : ""].filter(Boolean).join(", "); }
  /* What is on record for each college a job waits on: the requests sent, or the group's own reason where none is dated. */
  function asksOf(groups) {
    var by = {};
    (groups || []).forEach(function (g) {
      (g.asks || []).forEach(function (a) { by[a.name] = a; });
      if (g.status === "outside" && !g.asks) (g.names || []).forEach(function (n) { by[n] = by[n] || { name: n, why: g.reason }; });
    });
    return by;
  }
  function lowerFirst(s) { return String(s || "").replace(/^[A-Z](?=[a-z ])/, function (c) { return c.toLowerCase(); }); }
  /* Colleges in lines, the ones with the same requests or the same reason together, the oldest request first and the reasons last; each
     with its own count where the share carries one. */
  function askLines(names, asks, each) {
    var by = {}, L = [];
    (names || []).forEach(function (n) {
      var a = asks[n], said = askSaid(a) || lowerFirst(a && a.why);
      if (!by[said]) L.push(by[said] = { said: said, at: [a && a.access, a && a.export].filter(Boolean).sort()[0] || "9999", names: [] });
      by[said].names.push(n + (each && each[n] != null ? " (" + Number(each[n]).toLocaleString("en-US") + ")" : ""));
    });
    return L.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; }).map(function (x) { return x.names.join(", ") + (x.said ? ": " + x.said : ""); });
  }
  /* The shares of a job that more than one party holds, or that has a request on record: { who, words, lines }, the most courses first. */
  function shares(it) {
    var P = (it && it.parts || []).slice(), asks = asksOf((it && it.parked || []).concat(P)), u = PARK_UNIT[it && it.id] || ["item", "items"];
    if (P.length < 2 && !Object.keys(asks).length) return [];
    return P.sort(function (a, b) { return (b.courses || 0) - (a.courses || 0); }).map(function (p) {
      var n = count(p.n, u[0], u[1]);
      return { who: p.who, words: WAITS[p.who] + ": " + (p.courses == null ? n : count(p.courses, "course", "courses") + (u[0] === "college" ? " at " : ", ") + n), lines: askLines(p.names, asks, p.each) };
    });
  }

  /* A settled or parked group in words: what holds it, how many, why, and which ones (kb/status/priority_items.json parked). */
  var PARK_STATUS = { settled: "Done", cobi: "Queued on COBI", ruled: "Covered by your ruling", outside: WAITS.college };
  var PARK_UNIT = { cor: ["college", "colleges"], stuck: ["college", "colleges"], topfix: ["college", "colleges"], signin: ["college", "colleges"],
    objectives: ["college", "colleges"], slos: ["college", "colleges"],
    catalogs: ["college", "colleges"], hunts: ["source", "sources"], programs: ["program", "programs"], nosubj: ["credential", "credentials"],
    skills: ["credential", "credentials"], held: ["course", "courses"], hunt: ["course", "courses"], titles: ["title", "titles"], exhibit: ["title", "titles"], misfile: ["course", "courses"] };
  function parked(id, g) {
    var u = PARK_UNIT[id] || ["item", "items"], asks = asksOf([g]);
    return (PARK_STATUS[g.status] || "Parked") + ", " + Number(g.n).toLocaleString("en-US") + " " + u[g.n === 1 ? 0 : 1] + ". " + g.reason
      + (g.names && g.names.length ? ": " + g.names.map(function (n) { var a = askSaid(asks[n]); return n + (a ? " (" + a + ")" : ""); }).join(", ") : "") + ".";
  }

  function bot(it) {
    var b = it && it.owner_bot;
    if (!b || !b.area) return { area: "COBI", href: "" };
    return { area: b.area, href: BOT_ID.test(String(b.id || "")) ? BOT_SCHEME + "?id=" + encodeURIComponent(b.id) : "" };
  }
  /* The bot that owns a list (kb/reference/cobi_area_bots.json: the list by name, or its card), through the same link builder a job's bot
     has; null when nobody owns it. */
  var BOTS = "kb/reference/cobi_area_bots.json";
  function listBot(reg, list, card) {
    function owner(k, v) { return ((reg && reg.bots) || []).filter(function (x) { return v && (x[k] || []).indexOf(v) >= 0; })[0]; }
    var b = owner("lists", list) || owner("cards", card), out = b && bot({ owner_bot: b });
    return out && out.href ? out : null;
  }
  /* The lines of the job's prompt a person reads on the page: where to start, what they can rule on, what holds. */
  function said(it, label) {
    var hit = String((it && it.prompt) || "").split("\n").filter(function (l) { return l.indexOf(label + ": ") === 0; })[0];
    return hit ? hit.slice(label.length + 2) : "";
  }
  function stage(it) {
    var o = (it && it.order) || {};
    return o.stage == null ? "" : "Stage " + o.stage + (o.stage_name ? ", " + o.stage_name : "") + (o.gate_job && !o.gate_met ? " (this job holds the stage's gate, not met yet)" : o.gate_met ? " (gate met)" : "") + ".";
  }
  /* The prompt for the job's bot: the Priority List's own words, with the bot named, the list filtered to the job in place
     of the old view, the stage, and Sam's way of working a round. */
  function prompt(it) {
    var b = bot(it), sweep = /, sweep: /.test(String(it.prompt || "").split("\n")[0]), out = [], gate = stage(it);
    String(it.prompt || "").split("\n").forEach(function (l, i) {
      if (!i) l = l.replace(/^COBI( [A-Za-z ]+ bot)?,/, b.area === "COBI" ? "COBI," : b.area + " bot,").replace("on CPL Commons", "on College Collections, CPL Commons");
      if (/^View: /.test(l)) l = "Where: " + SITE + address(it.id) + " (the list, filtered to this job).";
      if (l.indexOf(ONE) === 0) l = ROUND + " " + ANSWER;
      out.push(l);
      if (!/^Metric: /.test(l)) return;
      if (it.size) out.push("Size: " + count(it.size.courses, "course", "courses") + " on programs active in COCI. " + sizeFrom(it));
      shares(it).forEach(function (x) { out.push(x.words + (x.lines.length ? " (" + x.lines.join("; ") + ")" : "") + "."); });
      if (gate) out.push(gate);
    });
    if (!sweep && out.join("\n").indexOf(ROUND) < 0) out.push(ROUND + (/Nothing goes live without me/.test(it.prompt || "") ? "" : " Nothing goes live without me."));
    return out.map(function (l) { return l.replace(/ +$/, ""); }).join("\n");
  }

  var api = { JOBS: JOBS, RENAMED: RENAMED, current: current, WAITS: WAITS, waitsOn: waitsOn, holders: holders, sizeSaid: sizeSaid, sizeFor: sizeFor, sizeFrom: sizeFrom, shares: shares, entry: entry, address: address, read: read, parked: parked, bot: bot, listBot: listBot, BOTS: BOTS, said: said, stage: stage, prompt: prompt,
    rules: { jobs: RULINGS, merge: mergeRulings, ruled: isRuled, file: fileRulings, live: liveRulings, foldlookKey: foldlookKey },
    rounds: ROUNDS, courses: { match: courseMatch, item: courseItem, named: courseNamed }, titles: { match: titleMatch, item: titleItem, sites: savedSites, apart: joinStop, swap: { items: swapItems, rows: swapRows, stands: titleStands, check: titleCheck, said: titleSaid } }, localCodes: { files: [LOCAL, CALLS, SUBJECT_NAMES], rows: localCodeRows } };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.CPL_COMMONS_JOBS = api;
})(typeof window !== "undefined" ? window : null);
