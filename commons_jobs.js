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

  var api = { JOBS: JOBS, entry: entry, address: address, read: read, bot: bot, said: said, stage: stage, prompt: prompt };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.CPL_COMMONS_JOBS = api;
})(typeof window !== "undefined" ? window : null);
