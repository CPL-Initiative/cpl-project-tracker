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
  /* The Open link is only this scheme plus a UUID, the front page's rule (Sam, 2026-11-30): a typo in a file never makes
     another kind of link. */
  var BOT_SCHEME = "grokbot://app/v1/agent", BOT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  var ONE = "Go one item at a time.", ROUND = "Run it as a lightning round, 10 per batch, confidence first, defaults pre-filled.";
  var ANSWER = "Give me your call and the evidence; I answer keep / change / skip. Nothing goes live without me.";
  var HELD = "kb/reference/misfile_held.json", FOLDS = "kb/reference/cid_pattern_folds.json", COMMONS = "kb/status/commons.json";

  function count(n, one, many) { return Number(n || 0).toLocaleString("en-US") + " " + (n === 1 ? one : many); }
  function once(list) { return list.filter(function (x, i) { return x && list.indexOf(x) === i; }); }
  function ruled(file, key) { var by = {}; ((file && file.rulings) || []).forEach(function (r) { if (r && r[key]) by[r[key]] = true; }); return by; }
  function foldKey(r) { return [r.college, r.course, r.from_mid, r.target].join("|"); }
  function coursesFacts(file) {
    var row = ((file && file.rows) || []).filter(function (r) { return r && r.facts && r.facts.to_confirm; })[0];
    return row ? row.facts.to_confirm : {};
  }

  /* ── Rulings: one home for this view, the front page and the Priority List build (College Collections, step 4) ──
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
      words: ["retire", "keep"], keyOf: function (r) { return r.item_key || r.mid || null; }, data: null, ready: null }
  };
  function getFile(url) {
    return fetch(url, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(url + " answered " + r.status); return r.json(); });
  }
  /* { rows, by }: every row, and the standing row for each item. */
  function mergeRulings(J, rows) {
    var by = {};
    (rows || []).forEach(function (r) {
      var k = r && J.keyOf(r);
      if (!k) return;
      var o = by[k], t = Date.parse(r.at || r.date || "") || 0, ot = o ? Date.parse(o.at || o.date || "") || 0 : -1;
      if (!o || t > ot || (t === ot && r.live)) by[k] = r;
    });
    return { rows: rows || [], by: by };
  }
  function isRuled(J, D, k) { var r = D && D.by[k]; return !!(r && J.words.indexOf(r.ruling) >= 0); }
  function fileRulings(J) {
    return getFile(J.file).then(function (d) { return mergeRulings(J, ((d && d.rulings) || []).filter(function (r) { return r && r.ruling; })); }, function () { return null; });
  }
  /* The live rows: value is the ruling word or a JSON object holding it ({ ruling, words, ... } and the item's fields). */
  function liveRulings(J, D) {
    if (!D) return Promise.resolve(D);
    var S = root && root.CPL_SESSION, base = S && typeof S.authHeaders === "function" ? S.authHeaders() : null, key = (base && base.apikey) || "";
    if (!key) return Promise.reject(new Error("COBI could not be reached from this page"));
    var url = CURATION + "?select=course_id,field,value,reviewed_at&field=eq." + J.field + "&course_id=like." + encodeURIComponent(J.prefix) + "%25&order=course_id.asc";
    function page(from, acc) {
      var h = { "apikey": key, "Authorization": base.Authorization || "Bearer " + key, "Range-Unit": "items", "Range": from + "-" + (from + ROWS - 1) };
      return fetch(url, { headers: h })
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function (rows) { rows = rows || []; acc = acc.concat(rows); return rows.length < ROWS ? acc : page(from + ROWS, acc); });
    }
    return page(0, []).then(function (rows) {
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

  var JOBS = {
    confirm: { list: "courses", files: [COMMONS], pick: function (F) {
      var T = coursesFacts(F[COMMONS]);
      return { keys: T.batch1_ids || [], words: "the first batch, the courses the next content re-mint waits on",
        items: (T.by_discipline || []).map(function (r) {
          return { key: r.code || r.discipline, title: [r.code, r.discipline].filter(Boolean).join(" "), note: count(r.cards, "course", "courses") + (r.batch1 ? ", " + r.batch1 + " in the first batch" : "") };
        }) };
    } },
    remint: { list: "courses", files: ["kb/status/mapped_remint_readiness.json"], pick: function (F) {
      return { keys: F["kb/status/mapped_remint_readiness.json"].ready_ids || [], words: "every M-ID ready to re-mint as mapped" };
    } },
    misfile: { list: "courses", files: [HELD, "kb/reference/misfile_rulings.json"], pick: function (F) {
      var done = ruled(F["kb/reference/misfile_rulings.json"], "mid");
      return { keys: (F[HELD].rows || []).map(function (r) { return r.mid; }).filter(function (m) { return !done[m]; }), words: "the courses with no ruling yet" };
    } },
    doubt: { list: "courses", files: ["kb/ccr_doubt.json"], pick: function (F) {
      return { keys: (F["kb/ccr_doubt.json"].cards || []).map(function (c) { return c.id; }), words: "the common courses whose common subject is in doubt" };
    } },
    foldlook: { list: "courses", files: [FOLDS, "kb/reference/foldlook_rulings.json"], pick: function (F) {
      var done = {}; ((F["kb/reference/foldlook_rulings.json"] || {}).rulings || []).forEach(function (r) { done[foldKey(r)] = true; });
      var open = (F[FOLDS].flagged_for_review || []).filter(function (r) { return !done[foldKey(r)]; });
      return { keys: once(open.map(function (r) { return r.from_mid; })), words: "the common courses the flagged local courses came from",
        items: open.map(function (r) { return { key: foldKey(r), title: r.college + " " + r.course + ", " + r.title, note: "from " + r.from_mid + " to " + r.target + " " + (r.target_title || "") }; }) };
    } },
    foldretire: { list: "courses", files: [FOLDS, "kb/reference/foldretire_rulings.json"], pick: function (F) {
      var done = ruled(F["kb/reference/foldretire_rulings.json"], "mid");
      return { keys: (F[FOLDS].emptied_mids || []).map(function (r) { return r.mid; }).filter(function (m) { return !done[m]; }), words: "the M-IDs with no local course left" };
    } },
    foldstale: { list: "courses" },
    held: { list: "subjects" }, titles: { list: "subjects" }, subjrule: { list: "subjects" },
    exhibit: { list: "exhibits" }, nosubj: { list: "exhibits" },
    skills: { list: "credentials" },
    terms: { list: "courses" }, stuck: { list: "course_slos" }, cor: { list: "course_slos" }, hunt: { list: "course_slos" }, owed: { list: "course_slos" },
    hunts: { list: "course_slos", files: ["kb/status/collect_hunts.json"], pick: function (F) {
      return { items: (F["kb/status/collect_hunts.json"].rows || []).map(function (r) { return { key: r.id, title: r.college + ": " + r.source, note: r.reason || "" }; }) };
    } },
    topfix: { list: "programs" }, programs: { list: "programs" }, catalogdata: { list: "programs" }, catalogs: { list: "programs" },
    signin: { list: "connections" }
  };
  /* A decision filed on a Commons card has a numbered id and no list of its own; it opens beside the courses. */
  function entry(id) { return JOBS[id] || (/^decision-/.test(String(id)) ? { list: "courses" } : null); }

  function address(id) { var J = entry(id); return J ? "#commons/lists/" + J.list + "/job/" + id : ""; }

  /* The job's items, read once and kept for the visit. A file that fails says so rather than reading as no items. */
  var READ = {};
  function read(id, getJSON) {
    var J = entry(id);
    if (!J || !J.pick) return Promise.resolve({ keys: null, items: [], words: "" });
    if (!READ[id]) READ[id] = Promise.all(J.files.map(getJSON)).then(function (got) {
      var by = {}; J.files.forEach(function (f, i) { by[f] = got[i] || {}; });
      var out = J.pick(by) || {};
      return { keys: out.keys || null, items: out.items || [], words: out.words || "" };
    }).catch(function () { delete READ[id]; return { keys: null, items: [], words: "", failed: true }; });
    return READ[id];
  }

  function bot(it) {
    var b = it && it.owner_bot;
    if (!b || !b.area) return { area: "COBI", href: "" };
    return { area: b.area, href: BOT_ID.test(String(b.id || "")) ? BOT_SCHEME + "?id=" + encodeURIComponent(b.id) : "" };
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
      if (gate && /^Metric: /.test(l)) out.push(gate);
    });
    if (!sweep && out.join("\n").indexOf(ROUND) < 0) out.push(ROUND + (/Nothing goes live without me/.test(it.prompt || "") ? "" : " Nothing goes live without me."));
    return out.join("\n");
  }

  var api = { JOBS: JOBS, entry: entry, address: address, read: read, bot: bot, said: said, stage: stage, prompt: prompt,
    rules: { jobs: RULINGS, merge: mergeRulings, ruled: isRuled, file: fileRulings, live: liveRulings, foldlookKey: foldlookKey } };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.CPL_COMMONS_JOBS = api;
})(typeof window !== "undefined" ? window : null);
