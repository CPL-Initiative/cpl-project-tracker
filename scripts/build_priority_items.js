#!/usr/bin/env node
/* kb/status/priority_items.json: the CPL Commons Priority List as data, written from the same code the page runs
   (COBIx's note, 2026-12-02). The page's jobItems, jobNote, jobStates, nextNeed, jobActs and actDay in
   commons_front.js make each item; this script only loads the page in jsdom, the way a test
   does, against the committed files, and writes what the page drew. Nothing about a job is restated here.

   THE ORDER. One list, by the courses each job adds data to or connects, most first (Sam, 2026-12-31); a job whose size is not
   known comes last. scripts/priority_job_sizes.js turns what a job holds (colleges, programs, M-IDs, codes, credentials) into
   courses of active programs at a college, from committed files, and jobItems sorts by it. The gates and stages of December 16
   stay on each item (order) as a label.

   WHAT IT ADDS. Per item: the owner bot (kb/reference/cobi_area_bots.json, through the page's botFor), whether the job
   needs a ruling from Sam, a sweep work order for the owner bot, the live overlay the page puts on top of the files, and
   a state hash, so a bot can tell whether the job moved since its order was written. Per Commons card short of 100
   percent (kb/reference/commons_card_goals.json, measured by the page's GOAL_METRICS): one card_item, kept off the
   Priority List under its own key.

   LIVE READS. The build reads no network: every Supabase read the code makes is answered with a failure, so each figure is the committed
   files' figure. live_overlay names what a job's round in College Collections reads on top, in a browser.

   WHERE IT RUNS. Main only: .github/workflows/commons-data-main.yml runs it after each merge and commits the file with
   the Commons data. A PR never commits it (scripts/check_generated.sh fails a branch that does).

   Usage: node scripts/build_priority_items.js            writes kb/status/priority_items.json when an item moved
          node scripts/build_priority_items.js --stdout   prints the file instead
   Guard: tests/priority_items.test.js. */
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");
const SIZES = require("./priority_job_sizes.js");

const ROOT = path.resolve(__dirname, "..");
const OUT = "kb/status/priority_items.json";
const SCRIPTS = ["commons_progress.js", "commons_program_records.js", "commons_handover.js", "commons_data.js", "commons_jobs.js", "commons_front.js", "commons.js"];

/* What a job's round in College Collections reads live when it opens (commons_jobs.js, rounds), so an item answered since the build is no
   longer asked about. The job's own count is the build's until the next one. A job with no round reads null. */
const ROUND = (field, file) => "its round reads the answers filed since the build (kb_curation, field " + field + ")" + (file ? " over " + file : "") + ": an answered item leaves the round";
const LIVE_OVERLAY = {
  misfile: ROUND("ccr_procedure_request", "kb/reference/misfile_rulings.json"),
  doubt: ROUND("ccr_procedure_request"),
  confirm: ROUND("discipline and discipline_bulk_confirm"),
  codes: ROUND("subject_decision"), codenames: ROUND("subject_decision"),
  foldlook: ROUND("cid_pattern_fold_look", "kb/reference/foldlook_rulings.json"),
  foldretire: ROUND("cid_pattern_fold_retire", "kb/reference/foldretire_rulings.json"),
  nosubj: ROUND("subj_override", "kb/reference/nosubj_subject_rulings.json")
};

/* The SHA-256 of the fields that say whether a job moved: its metric, count, pillar states, Sam's acts and recheck
   date. Its name, prompt and owner are left out, so rewording a prompt never reads as a moved job. */
function stateHash(it) {
  const s = JSON.stringify({ metric: it.metric, n: it.n, pillars: it.pillars, sam_acted: it.sam_acted, recheck: it.recheck });
  return crypto.createHash("sha256").update(s, "utf8").digest("hex");
}

/* A job needs a ruling from Sam when its work is his curation (a Curate job he owns), an open decision, or a Collect job
   whose colleges he rules on one by one (RULING_JOBS: cor, his hunt-or-ask call per college with no COR source found;
   COBIx's seven-PR note, item 4, 2026-12-06). */
const RULING_JOBS = { cor: true, stuck: true, topfix: true, programs: true };
/* The person's part of a job names the role (commons_front.js CURATOR, "CPL curator"); an older owner may still read "Sam". */
const CURATOR_OWNER = /^(CPL curator|Sam)\b/;
function needsSam(it) {
  const owner = String(it.owner || "");
  const ruling = it.cobi !== true || /^decision-/.test(it.key) || RULING_JOBS[it.key] === true || (it.pillar === "Curate" && CURATOR_OWNER.test(owner));
  /* awaiting: true only while a question on the job has no answer on record (the page's awaitingSam, carried as it.cobi); once
     every one is answered its owner bot gets a sweep (the drop-when-ruled spec, 2026-12-07; Sam, 2026-12-31). */
  if (ruling) return { ruling: true, awaiting: it.cobi !== true, why: "A person's curation: " + String(it.rule || "the decision itself").replace(/\.$/, "") + "." };
  if (CURATOR_OWNER.test(owner)) return { ruling: false, why: "No ruling; the curator's part is a hand-over or a request: " + owner + "." };
  return { ruling: false, why: null };
}

/* The work order for the job's owner bot, or null where the bot has nothing it may do yet: the job still awaits Sam's
   ruling, or the job's own pillar waits on another. A ruling job with nothing left awaiting him (needs_sam.awaiting
   false) gets its sweep. */
function sweepPrompt(x, n, of) {
  const lead = x.pillars[x.pillar] || "";
  if ((x.needs_sam.ruling && x.needs_sam.awaiting !== false) || /^waits on /.test(lead)) return null;
  const bot = x.owner_bot ? "COBI " + x.owner_bot.area + " bot" : "COBI";
  return [
    bot + ", sweep: " + "job " + n + " of " + of + " on CPL Commons (" + x.pillar + "), " + x.name + ".",
    "State hash: " + x.state_hash + ". If kb/status/priority_items.json carries a different hash for job " + x.id + " when you start, the job moved; read the new item first.",
    "Metric: " + x.metric + ".",
    "Next need: " + x.next_need + ".",
    "View: " + x.view,
    "You may: write a packet for this job, and write a hunt row (the kb/status/collect_hunts.json row shape: college, kind, source, reason, what_is_unreachable, found_on, recheck_on, frees, owner) for each source you cannot read.",
    "You may not: save a ruling or any curation, contact a college, sign in anywhere, or spend money. Each of those waits on a person.",
    "Packet shape (JSON): { \"job\": \"" + x.id + "\", \"state_hash\": \"" + x.state_hash + "\", \"written\": <UTC time, Z>, \"bot\": \"" + (x.owner_bot ? x.owner_bot.area : "COBI") + "\", "
      + "\"items\": [{ \"item\": <the college, course, code or title>, \"evidence\": <a link or the quoted source>, \"proposal\": <what to load or change>, \"confidence\": <0-100> }], "
      + "\"hunt_rows\": [<rows in the collect_hunts shape>], \"next_need\": <what is still open> }.",
    "Hand the packet back; a person or a reviewed load files it."
  ].join("\n");
}

/* A goal line is met when its measure is whole: a count of what is left reads 0, a share reads n of n, a phase reads
   finished. A line not measured yet, or whose source did not answer, is never met: 100 percent is not claimed. */
const LEFT = /^(catalogs_blocked|programs_neither|course_hunt_rows|courses_held_for_code|cards_in_doubt|cards_missing_membership|cards_blank_description|cards_unit_anomaly|credentials_no_subject|integrations_not_live)$/;
function goalLine(F, M, line) {
  if (line.not_measured || !F.GOAL_METRICS[line.metric]) return { label: line.label, metric: line.metric || null, value: F.NOT_MEASURED, met: false };
  const f = F.GOAL_METRICS[line.metric](M);
  if (!f) return { label: line.label, metric: line.metric, value: "TBA", met: false };
  if (f.text != null) return { label: line.label, metric: line.metric, value: f.text, met: /^finished/.test(f.text) };
  const met = LEFT.test(line.metric) ? f.n === 0 : f.of != null ? f.n >= f.of : false;
  /* A measure in parts (cards_in_doubt: the cards in doubt and the disciplines to confirm): the value names each part. */
  if (f.parts) return { label: line.label, metric: line.metric, n: f.n, of: null, value: f.parts.map((x) => x.n + (x.of != null ? " of " + x.of : "") + " " + x.words).join(f.sep || " and "), met: met };
  return { label: line.label, metric: line.metric, n: f.n, of: f.of == null ? null : f.of, value: f.n + (f.of != null ? " of " + f.of : "") + (f.words ? " " + f.words : ""), met: met };
}

function cardOwner(bots, key) {
  const b = (bots.bots || []).find((x) => (x.cards || []).indexOf(key) >= 0);
  if (b) return (b.no_sweep_cards || []).indexOf(key) >= 0 ? { area: b.area, id: b.id, held: false, sweep: false } : { area: b.area, id: b.id, held: false };
  const h = (bots.held_cards || {})[key];
  if (h) {
    const p = (bots.bots || []).find((x) => x.area === h.proposed);
    return { area: h.proposed || null, id: p ? p.id : null, held: true, reason: h.reason };
  }
  return null;
}

/* The commit whose tree was built: git's HEAD, which after a lost push is the newer main the job reset onto; GITHUB_SHA
   (the push that started the run) where git cannot answer. */
function headSha() {
  try { return execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); }
  catch (e) { return process.env.GITHUB_SHA || null; }
}

/* Load the Commons' code in jsdom over the committed files (files overrides any path, null for a missing file), read its model and
   return the model and the module. Nothing is drawn. */
async function loadPage(opts) {
  const { JSDOM } = require("jsdom");
  const files = (opts && opts.files) || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="cpl-tab-pane" id="tab-commons"><div class="main-container"><div id="commons-root">Loading</div></div></div></body></html>',
    { url: "https://example.org/index.html#commons", runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window, store = {};
  Object.defineProperty(w, "localStorage", { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  w.Element.prototype.scrollIntoView = function () {};
  w.CPL_SESSION = { get: () => null, isFresh: () => true, ensureFresh: () => Promise.resolve(null),
    authHeaders: (x) => Object.assign({ apikey: "anon-key", Authorization: "Bearer anon-key" }, x || {}) };
  w.fetch = function (url) {
    url = String(url);
    const fail = (s) => Promise.resolve({ ok: false, status: s, json: () => Promise.reject(new Error(String(s))), text: () => Promise.resolve("") });
    if (/^https?:/.test(url) && !/^https:\/\/example\.org\//.test(url)) return fail(503);   /* no live read at build time */
    const rel = url.replace(/^https:\/\/example\.org\//, "").split("?")[0].split("#")[0];
    let body;
    if (Object.prototype.hasOwnProperty.call(files, rel)) body = files[rel];
    else {
      const p = path.join(ROOT, rel);
      if (!p.startsWith(ROOT + path.sep) || !fs.existsSync(p) || !fs.statSync(p).isFile()) return fail(404);
      try { body = JSON.parse(fs.readFileSync(p, "utf8")); } catch (e) { return fail(404); }
    }
    if (body == null) return fail(404);
    const s = JSON.stringify(body);
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(s)), text: () => Promise.resolve(s) });
  };
  for (const f of SCRIPTS) {
    const t = w.document.createElement("script");
    t.textContent = fs.readFileSync(path.join(ROOT, f), "utf8");
    w.document.body.appendChild(t);
  }
  /* The status file with its run logs (commons.js load), then the model and every file its job list reads (commons_front.js load). The
     decisions waiting on a person come from those run logs. */
  const F = w.CPL_COMMONS_FRONT, C = w.CPL_COMMONS, r = await C.load(), M = await F.load(r.data);
  M._opts = { decisions: C.decisions(r.data, r.S, r.S.__marksRead) };
  return { w, F, M, dom };
}

/* Course rows with SLOs and programs with PLOs (active, being taught out, approved), as the daily live count holds them. A count the
   file does not carry reads null, never zero. */
function onFile(D) {
  const S = (D && D.live && D.live.statewide) || {}, rec = S.records || {}, parts = ["active_with_plos", "teachout_with_plos", "approved_with_plos"].map((k) => rec[k]);
  const slo = (S.outcomes || {}).slo_courses;
  return { course_slos: slo == null ? null : slo, program_plos: parts.some((n) => n == null) ? null : parts.reduce((a, n) => a + n, 0) };
}

/* The page's own job list over the committed files, with what only a build can read beside it: each job's size and the saves in the
   committed snapshot. The tests read it too, for the keys each job awaits. */
async function jobs(opts) {
  const { w, F, M } = await loadPage(opts), Z = SIZES.load(ROOT, (opts && opts.files) || {});
  return { w, F, M, raw: F.jobItems(M, F.needsModel(M), Object.assign({}, M._opts, { sizeOf: Z.of, saved: Z.saved, pathways: Z.pathways() })) };
}

async function build(opts) {
  opts = opts || {};
  const { w, F, M, raw } = await jobs(opts);
  const botsFile = (opts.files && opts.files["kb/reference/cobi_area_bots.json"]) || JSON.parse(fs.readFileSync(path.join(ROOT, "kb/reference/cobi_area_bots.json"), "utf8"));
  const assists = (key) => (botsFile.bots || []).filter((b) => (b.assists || []).indexOf(key) >= 0).map((b) => ({ area: b.area, id: b.id }));
  /* One list and one set of numbers, COBI's own work beside the rest (Sam, 2026-12-31): list_n is a job's place in it. list says
     whether the job holds a question for a person (sam) or none (cobi); waits_on says who the work waits on. */
  const of = raw.length;
  const items = raw.map((it, i) => {
    const n = i + 1, bot = F.botFor(it.key);
    const view = it.on ? F.SITE + "#commons/jobs/" + it.key : it.to && it.to.charAt(0) === "#" ? F.SITE + it.to : it.to || "";
    const x = {
      id: it.key, name: it.name, pillar: it.pillar, wave: !!it.wave, card: F.jobCard(it), metric: it.metric, n: it.n,
      /* A long measure, one thought to a line (an array inside is a list), for AI Assist on the lists page. */
      metric_lines: it.metricLines || undefined,
      list: it.cobi ? "cobi" : "sam", list_n: n,
      /* The size the list is sorted by: the active-program courses the job reaches (courses), what it was counted from (by), how
         many of its items (items) and how many of them reach one (matched). Null: not known. */
      size: it.size ? JSON.parse(JSON.stringify(it.size)) : null,
      /* Who it waits on (person, college, cobi), its shares with each one's items, courses and names, and the question still open. */
      waits_on: it.waits, parts: JSON.parse(JSON.stringify(it.parts)),
      open_question: it.cobi || !it.awaits ? null : it.awaits.question,
      /* The gate and stage, a label (Sam, 2026-12-16 and 2026-12-31): the card whose gate the job moves (else its own), that
         card's stage, and its group: gate (it moves an unmet gate), mission (the rest of a card's work) or hopper. */
      order: JSON.parse(JSON.stringify(it.order || null)),
      to: it.to || "#commons/jobs/" + it.key, owner: it.owner, recheck: it.recheck,
      pillars: JSON.parse(JSON.stringify(F.jobStates(it))), next_need: F.nextNeed(it),
      needs_sam: needsSam(it),
      /* Settled and parked (Sam, 2026-12-12, S802): what left the job's count, by reason, so a bot sees it too. */
      parked: F.droplist && F.droplist.parkedOf ? JSON.parse(JSON.stringify(F.droplist.parkedOf(it))) : [],
      sam_acted: JSON.parse(JSON.stringify(F.rowActs(it))),   /* its own acts, none older than its current state */
      prompt: F.jobNote(it, n, of), sweep_prompt: null,
      owner_bot: bot ? { area: bot.area, id: bot.id } : null, assist_bots: assists(it.key),
      state_hash: null, live_overlay: LIVE_OVERLAY[it.key] || null, view: view
    };
    x.state_hash = stateHash(x);
    x.sweep_prompt = sweepPrompt(x, n, of);
    delete x.view;
    return x;
  });
  const goals = (M.goals && M.goals.cards) || {}, cs = F.cardStates(raw);
  const card_items = F.KEYS.filter((k) => goals[k]).map((k) => {
    const lines = (goals[k].lines || []).map((l) => goalLine(F, M, l));
    return { card: k, goal: goals[k].goal, short_of_100: lines.some((l) => !l.met), lines: lines,
      open: lines.filter((l) => !l.met).map((l) => l.label), jobs: items.filter((x) => x.card === k).map((x) => x.id),
      pillars: cs[k] ? JSON.parse(JSON.stringify(cs[k])) : null, owner_bot: cardOwner(botsFile, k) };
  }).filter((c) => c.short_of_100).map((c) => { delete c.short_of_100; return c; });
  /* The gates and stages as the page computed them, for each row's label: each gate's figure, threshold and whether it is met, and
     each card's stage and edges. A fault in the goals file, or a list out of its order, stops the build. */
  const faults = F.orderFaults(M.goals), OS = JSON.parse(JSON.stringify(F.orderState(M))), gcards = (M.goals && M.goals.cards) || {};
  if (faults.length) throw new Error("kb/reference/commons_card_goals.json, the order of operations: " + faults.join("; "));
  const order_of_operations = { stages: OS.stages, gates: OS.gates,
    cards: Object.keys(gcards).map((k) => ({ card: k, goal: gcards[k].goal || null, stage: gcards[k].stage == null ? null : gcards[k].stage, depends_on: (gcards[k].depends_on || []).slice(),
      unblocks: (gcards[k].unblocks || []).slice(), hopper: !!gcards[k].hopper })) };
  const broke = orderViolations(items);
  if (broke.length) throw new Error("The Priority List is out of order: " + broke.join("; "));
  w.close();
  return {
    order_of_operations: order_of_operations,
    about: "The CPL Commons Priority List as data, written by scripts/build_priority_items.js from the page's own code (commons_front.js jobItems, jobNote, jobStates, nextNeed, rowActs) over the committed files, on main after each merge. items is the list in the page's order: size.courses, the courses of active programs the job adds data to or connects, most first, and a job whose size is not known last. waits_on names who the work waits on and parts its shares. order_of_operations carries each gate as computed and each card's stage and edges, a label since December 31, 2026; card_items holds one entry per Commons card short of 100 percent, off the list. No live read: live_overlay names what the page adds in a browser.",
    generated_at: opts.now || new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
    head: opts.head !== undefined ? opts.head : headSha(),
    items: items,
    card_items: card_items,
    /* Phase 1's two dates, its four lines and its daily counts, from the page's own phaseOne (College Collections, step 3):
       the lists page's progress bar reads them here, so it never works a date out again. */
    phase1: JSON.parse(JSON.stringify(F.phaseOne(M))),
    /* What the outcome tables hold, from the daily live count: the SLOs card's course rows and the PLOs card's programs. */
    on_file: onFile((opts.files && opts.files["kb/status/commons_data.json"]) || JSON.parse(fs.readFileSync(path.join(ROOT, "kb/status/commons_data.json"), "utf8"))),
    /* Program outcomes, statewide: the lists page shows the share on its PLOs card. */
    coverage: { plos: M.coverage && M.coverage.fields && M.coverage.fields.plos ? { needed: M.coverage.fields.plos.needed, collected: M.coverage.fields.plos.collected } : null }
  };
}

/* The ways a list breaks its order, as sentences: a job above one that reaches more courses, or a job of no known size above one
   that has a size. */
function orderViolations(items) {
  const n = (x) => (x.size && typeof x.size.courses === "number" ? x.size.courses : null), out = [];
  (items || []).slice(1).forEach((b, i) => {
    const a = items[i], p = n(a), q = n(b);
    if (p == null && q != null) out.push(a.id + ", whose size is not known, sits above " + b.id + " (" + q + " courses)");
    else if (p != null && q != null && p < q) out.push(a.id + " (" + p + " courses) sits above " + b.id + " (" + q + ")");
  });
  return out;
}

/* Unchanged but for generated_at and head: the file stays as it is, so a quiet merge commits nothing. */
function same(a, b) {
  const strip = (d) => { const c = Object.assign({}, d); delete c.generated_at; delete c.head; return JSON.stringify(c); };
  return strip(a) === strip(b);
}

module.exports = { build, jobs, onFile, loadPage, orderViolations, stateHash, needsSam, sweepPrompt, goalLine, cardOwner, same, LIVE_OVERLAY, OUT };

if (require.main === module) {
  build().then((doc) => {
    const text = JSON.stringify(doc, null, 1) + "\n";
    if (process.argv.indexOf("--stdout") >= 0) { process.stdout.write(text); return; }
    const p = path.join(ROOT, OUT);
    let old = null;
    try { old = JSON.parse(fs.readFileSync(p, "utf8")); } catch (e) { /* no file yet */ }
    if (old && same(old, doc)) { console.log(OUT + ": " + doc.items.length + " items, unchanged"); return; }
    fs.writeFileSync(p, text);
    console.log(OUT + ": " + doc.items.length + " items, " + doc.card_items.length + " card items written");
  }).catch((e) => { console.error(e && e.stack || e); process.exit(1); });
}
