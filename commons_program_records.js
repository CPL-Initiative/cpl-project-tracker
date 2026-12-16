// commons_program_records.js — the one computation of the program-records figure: programs complete, the Offered
// target, what is left, the 7-day pace and the projected date. The CPL Commons front page (commons_front.js) and the
// College Data Collection page's ETA clock and Active programs tile (#collect: commons_eta_clock.js, commons_data.js)
// all read it, so the two pages show one date and one count (#3566, design decision 6: "Compute it once and have both
// pages read it"). Before this, the front page took the COCI-only programs out of the target and the clock did not, so
// on November 19 the front page read December 20 and #collect December 25, and #collect's tile read the live table's
// 14,986 against the headline's 14,996.
//
// What it reads: kb/status/program-requirements.json, its `headline` (one entry per day: active, complete). The caller
// fetches the file; compute() is pure.
//
// The rules, each once:
//   collected Complete plus the programs collected with their gaps noted (the census's collected_with_gaps), as
//             the headline day records them in `gaps_noted` (Sam, 2026-11-28, relayed from COBIx: "The 696 'collected,
//             gap noted' programs count as collected, not as work left"; r-eta-gaps-noted-count-collected-sam-2026-11-28).
//             A day with no `gaps_noted` counts complete alone. What is left is the target less collected.
//   target    Every Active program in its college's current catalog: active less the programs set aside (in the
//             Chancellor's Office inventory, not the current catalog; COBIx's open question 4 on #3533). Optional
//             cleanup, never part of the date.
//   pace      The last 7 days' net rise in collected, the same unit as what is left (Sam, 2026-11-30: "Each series'
//             bar, its remaining work, and its 7-day pace have to use the same unit"). A day the headline marks
//             `counting_change` (a counting rule moved the collected count, as on Nov 28 and Nov 29) adds only its
//             rise in complete: its rise in gaps noted is a counting change, drawn and marked, and stays out of the
//             pace. A missed build day never blanks a pace (COBIx on #3371): each
//             window ends on the closest earlier day that has a count, within 7 days, and divides by the days it
//             really spans. The 7 days before give the earlier pace.
//   date      The last headline day plus the days left at that pace, rounded up; the low end rounds down.
// Tokens, words and drawing belong to the pages. This file writes nothing.
(function () {
  "use strict";

  var URL = "kb/status/program-requirements.json";
  /* The target is the Active programs less those set aside, college to confirm (Sam, 2026-12-09, 5:31 PM PT,
     r-set-aside-not-in-catalog-ad-sam-2026-12-09, #4478): each headline day carries the gap census's set_aside count
     (scripts/queue_status.py --headline-from-census). It replaces the typed estimate of COCI-only programs; a day written
     before the census held that block reads 0.
     The tail (Sam, 2026-12-13, r-collect-tail-set-aside-sam-2026-12-13; docs/rulings_sources/2026-12-13-collect-replan.md:
     the Collect headline target re-based to the share "collected with gaps noted and the tail set aside"; his figure
     is in the source and is not repeated here): each headline day
     from Dec 13 carries the census's gap as `tail` (the Active programs it still lists: no course list in the state's
     file, no page found). The tail leaves the target and is counted beside it; `share` is collected over Active
     programs, computed, never typed. A day written before Dec 13 holds no tail and keeps its own target.
     TAIL_SET_ASIDE false puts the Dec 9 target back; the page checks read target and left from compute, so they hold
     either way (S809, hunt-commons-tail-rule-off-six-checks-s803n closed).
     On (S812, COBIx's audit of Dec 15: #4804 changed only this comment and left the switch off, so the re-base never went
     live). kb/_catalog_coverage.py carries the same switch; tests/commons_eta_burndown.test.js fails when the two
     disagree.
     OFF again (S819; the owner's ruling of 2026-12-15, 4:03 PM PT, relayed in cobix/handoff-20261215-commons-cards,
     FOR_SKY.md section (f): progress uses Offered). The denominator is the Offered programs: Active in COCI less those
     flagged Not in catalog or Duplicate in COCI (the set aside). The tail is offered programs still to collect, so it stays in the
     denominator and reads as what is left; a headline day's `tail` is kept in the file and no longer leaves the target.
     tests/count_labels.test.js recounts it: target + not in catalog + duplicate in COCI = Active in COCI. */
  var TAIL_SET_ASIDE = false;

  /* The one vocabulary for a program or course count (kb/reference/count_labels.json; the owner's ask of 2026-12-15).
     A page never prints a bare "Active" beside a program or course count: it reads a label here. This object is the
     file's own content, and tests/count_labels.test.js fails when the two differ.
       label(k)     the label as written: "Active in COCI", "Offered", "Not in catalog", "Catalog not checked"
       lower(k)     the label inside a sentence: "active in COCI", "offered", "not in catalog"
       of(k, noun)  the label on a noun: "offered programs", "programs active in COCI", "programs not in catalog"
       coursesOn    "courses on programs active in COCI": the course base while catalog course lists cover few colleges */
  var COUNT_LABELS = {
    labels: { coci_active: "Active in COCI", offered: "Offered", not_in_catalog: "Not in catalog",
      catalog_only: "Catalog only", catalog_unchecked: "Catalog not checked", duplicate_in_coci: "Duplicate in COCI" },
    definitions: { coci_active: "on the state inventory (COCI) with status Active",
      offered: "Active in COCI, not flagged Not in catalog or Duplicate in COCI",
      not_in_catalog: "Active in COCI but not found in the current catalog; flagged, probably inactive at the college",
      catalog_only: "in the current catalog but not Active in COCI; flagged",
      catalog_unchecked: "Active in COCI; no catalog check on file yet",
      duplicate_in_coci: "a second COCI listing of a program already collected; flagged, and out of the Offered count" },
    progress_denominator: "offered"
  };
  COUNT_LABELS.label = function (k) { return COUNT_LABELS.labels[k]; };
  COUNT_LABELS.lower = function (k) { var w = COUNT_LABELS.labels[k]; return w.charAt(0).toLowerCase() + w.slice(1); };
  COUNT_LABELS.of = function (k, noun) { return k === "offered" ? COUNT_LABELS.lower(k) + " " + noun : noun + " " + COUNT_LABELS.lower(k); };
  COUNT_LABELS.coursesOn = "courses on " + COUNT_LABELS.of("coci_active", "programs");

  function dnum(s) { var p = String(s).slice(0, 10).split("-"); return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000; }

  /* The headline's days, oldest first, each { n, day, active, complete }. */
  function series(PR) {
    return ((PR && PR.headline) || []).filter(function (r) { return r && r.day && typeof r.complete === "number"; })
      .map(function (r) { var g = typeof r.gaps_noted === "number" ? r.gaps_noted : 0;
        return { n: dnum(r.day), day: String(r.day).slice(0, 10), active: r.active, complete: r.complete,
          gapsNoted: g, collected: r.complete + g, setAside: typeof r.set_aside === "number" && r.set_aside > 0 ? r.set_aside : 0,
          /* Of setAside, the second COCI listings of a loaded program (the census's set_aside.duplicate_in_coci). */
          duplicates: typeof r.duplicate_in_coci === "number" && r.duplicate_in_coci > 0 ? Math.min(r.duplicate_in_coci, typeof r.set_aside === "number" ? r.set_aside : 0) : 0,
          tail: typeof r.tail === "number" && r.tail > 0 ? r.tail : 0, countingChange: typeof r.counting_change === "string" && r.counting_change ? r.counting_change : "" }; })
      .sort(function (a, b) { return a.n - b.n; });
  }

  /* The pace rule, once, for any daily count (the program headline here; the course SLO and objective counts in
     kb/status/commons_history.json's `outcomes` for the ETA clock and the front page, S755): by maps a day number to
     its count. The last 7 days' net rise, each window ending on the closest earlier day that has a count within 7
     days, divided by the days it really spans; the 7 days before give the earlier pace. */
  function windows(by, lastN) {
    function at(n) { return by[n] != null ? by[n] : null; }
    function back(n) { for (var k = n; k >= n - 7; k--) if (at(k) != null) return k; return null; }
    var d7 = back(lastN - 7), d14 = d7 == null ? null : back(d7 - 7);
    var gain = d7 == null ? null : at(lastN) - at(d7), span = d7 == null ? null : lastN - d7;
    var prevGain = d14 == null ? null : at(d7) - at(d14), prevSpan = d14 == null ? null : d7 - d14;
    return { lastN: lastN, fromN: d7, prevFromN: d14, gain: gain, span: span, prevGain: prevGain, prevSpan: prevSpan,
      pace: gain == null || !span ? null : gain / span, prevPace: prevGain == null || !prevSpan ? null : prevGain / prevSpan };
  }

  /* Each headline day's rise against the day before it, in one unit, collected: newly complete, newly counted as
     collected (a gap noted or a confidence bar), and whether a counting rule moved it. The bars draw these; the pace
     sums the same rises, leaving a counting change's gap-noted rise out. */
  function daily(H) {
    var out = [];
    for (var i = 1; i < H.length; i++) {
      var r = H[i], p = H[i - 1], dc = r.complete - p.complete, dl = r.collected - p.collected;
      out.push({ n: r.n, since: p.n, complete: dc, counted: dl - dc, collected: dl, countingChange: r.countingChange,
        paced: r.countingChange ? dc : dl });
    }
    return out;
  }
  /* The collected count as the pace reads it: the first day's collected, then each day's paced rise. */
  function pacedSeries(H, D) {
    var by = {}, v = H[0].collected;
    by[H[0].n] = v;
    D.forEach(function (d) { v += d.paced; by[d.n] = v; });
    return by;
  }

  /* ── The burndown (COBIx's audit of Dec 15, S812): one rule for every Phase 1 date ──
     A 7-day or 30-day mean of a lumpy series slipped the dates later on days the work went down (Collect on 14 of 19
     steps, Curate on 13 of 17). Each day's step splits into:
       done      the settled rise (its paced part: a counting change's rise is left out), plus, where opts.shrinkIsDone,
                 open items a procedure set aside (a shrinking universe), as Curate has always counted them;
       retired   settled items that left with the universe on the same day: out of both sides, never a loss;
       added     universe growth, plus settled items that went back to open (reopened), shown as scope, never as
                 negative work;
       removed   open items that left the universe without being done (a target re-based, a set-aside ruling).
     rate = done over the last 14 days (the window ends on the closest earlier day with a count) over the days it spans.
     date = the day plus left over the rate, rounded up; and on a day when left fell and nothing was added the date never
     moves later than the day before's (the ratchet), so finishing work can only bring a date in.
     series: [{ S: {dayN: settled}, U: {dayN: universe}, P: {dayN: paced settled} (optional), still: dayN -> true on a
     counting-change day (its step adds nothing to done) }]. Several series sum their steps (Curate's four references).
     Returns { days: [{ n, left, done, added, retired, removed, rate, raw, dateN }], last: the newest day, done14,
     added14, retired14, rate, dateN, done7 } or null with no step. */
  var BURN_DAYS = 14, BURN_MIN_SPAN = 7;
  function burndown(series, opts) {
    opts = opts || {};
    var list = (series || []).filter(function (s) { return s && s.S && s.U; });
    if (!list.length) return null;
    var all = {};
    list.forEach(function (s) { Object.keys(s.S).forEach(function (k) { if (s.U[k] != null) all[k] = true; }); });
    var ns = Object.keys(all).map(Number).sort(function (a, b) { return a - b; });
    if (ns.length < 2) return null;
    var prevAt = list.map(function () { return null; }), rows = [];
    ns.forEach(function (n, i) {
      var r = { n: n, left: 0, done: 0, added: 0, retired: 0, removed: 0, step: i > 0 };
      list.forEach(function (s, j) {
        var S = s.S[n], U = s.U[n], q = prevAt[j];
        if (S == null || U == null) { if (q != null) r.left += Math.max(0, s.U[q] - s.S[q]); return; }
        r.left += Math.max(0, U - S);
        if (q != null) {
          var P = s.P || s.S, dU = U - s.U[q], dS = S - s.S[q], dP = (P[n] != null && P[q] != null) ? P[n] - P[q] : dS;
          var shrink = Math.max(0, -dU), sDrop = Math.max(0, -dS), retired = Math.min(shrink, sDrop);
          var removed = shrink - retired, reopened = sDrop - retired, still = s.still && s.still(n);
          r.retired += retired; r.added += Math.max(0, dU) + reopened;
          if (still) r.removed += removed;
          else if (opts.shrinkIsDone) r.done += Math.max(0, dP) + removed;
          else { r.done += Math.max(0, dP); r.removed += removed; }
        }
        prevAt[j] = n;
      });
      rows.push(r);
    });
    var prev = null;
    rows.forEach(function (r, i) {
      /* The window starts on the newest day at least 14 days back (or the first day, while the series is younger). */
      var from = i > 0 ? 0 : null;
      for (var k = i - 1; k >= 0; k--) if (rows[k].n <= r.n - BURN_DAYS) { from = k; break; }
      var span = from == null ? 0 : r.n - rows[from].n, sum = 0;
      for (var m = from == null ? i + 1 : from + 1; m <= i; m++) sum += rows[m].done;
      r.span = span; r.done14 = sum;
      r.rate = span >= BURN_MIN_SPAN ? sum / span : null;
      r.raw = r.left <= 0 ? r.n : r.rate > 0 ? r.n + Math.ceil(r.left / r.rate) : null;
      r.dateN = r.raw;
      if (prev && r.left < prev.left && r.added === 0 && prev.dateN != null) r.dateN = r.raw == null ? prev.dateN : Math.min(r.raw, prev.dateN);
      r.held = r.dateN !== r.raw;
      prev = r;
    });
    var last = rows[rows.length - 1];
    function since(d, key) { return rows.filter(function (x) { return x.n > last.n - d; }).reduce(function (s, x) { return s + (x.step ? x[key] : 0); }, 0); }
    return { days: rows, last: last, lastN: last.n, left: last.left, rate: last.rate, dateN: last.dateN, raw: last.raw, held: last.held,
      done14: since(BURN_DAYS, "done"), added14: since(BURN_DAYS, "added"), retired14: since(BURN_DAYS, "retired"), removed14: since(BURN_DAYS, "removed"),
      done7: since(7, "done") };
  }

  /* The program headline as a burndown series: the universe is each day's own target (active, less set aside, less the
     tail where the switch is on), settled is collected, and a counting-change day's gap-noted rise stays out of done. */
  function programBurn(H) {
    var S = {}, U = {}, P = {}, pv = null;
    H.forEach(function (r) {
      var t = r.active - r.setAside - (TAIL_SET_ASIDE ? r.tail : 0);
      U[r.n] = Math.max(0, t); S[r.n] = r.collected;
      P[r.n] = pv == null ? r.collected : P[pv.n] + (r.countingChange ? r.complete - pv.complete : r.collected - pv.collected);
      pv = r;
    });
    return burndown([{ S: S, U: U, P: P }]);
  }

  /* null when the file holds no headline of complete programs. */
  function compute(PR) {
    var H = series(PR);
    if (!H.length) return null;
    var D = daily(H), by = pacedSeries(H, D);
    var last = H[H.length - 1], lastN = last.n;
    var W = windows(by, lastN), d7 = W.fromN, d14 = W.prevFromN;
    var complete = last.complete, active = last.active;
    var gapsNoted = last.gapsNoted, collected = complete + gapsNoted;
    var setAside = last.setAside, tail = TAIL_SET_ASIDE ? last.tail : 0;
    var target = active - setAside - tail; if (target < 0) target = 0;
    var left = Math.max(0, target - collected);
    var gain = W.gain, span = W.span, prevGain = W.prevGain, prevSpan = W.prevSpan, pace = W.pace, prevPace = W.prevPace;
    /* The date is the burndown's (14-day done rate, the ratchet); the 7-day pace stays as "last 7 days". */
    var B = programBurn(H), rate = B && B.rate > 0 ? B.rate : null;
    var exact = left <= 0 ? 0 : rate ? left / rate : null;
    var doneN = left <= 0 ? lastN : B && B.dateN != null ? B.dateN : null;
    return {
      lastN: lastN, day: last.day, written: (PR && PR.written_at) || "",
      complete: complete, gapsNoted: gapsNoted, collected: collected, active: active, setAside: setAside, tail: tail,
      /* The denominator's bucket and what is flagged beside it (count_labels.json): target is the Offered programs,
         Active in COCI less the programs set aside, which are flagged Not in catalog or Duplicate in COCI; share is
         collected over Offered. */
      share: target > 0 ? collected / target : null, target: target, left: left,
      offered: target, notInCatalog: setAside - last.duplicates, duplicateInCoci: last.duplicates,
      denominatorBucket: COUNT_LABELS.progress_denominator,
      flagged: { not_in_catalog: setAside - last.duplicates, duplicate_in_coci: last.duplicates },
      unit: "collected", days: D,
      countingChanges: D.filter(function (d) { return d.countingChange && d7 != null && d.n > d7 && d.n <= lastN; }).length,
      gain: gain, span: span, pace: pace, fromN: d7,
      prevGain: prevGain, prevSpan: prevSpan, prevPace: prevPace, prevFromN: d14,
      exact: exact, rate: rate, burn: B, held: !!(B && B.held),
      done14: B ? B.done14 : null, added14: B ? B.added14 : null, retired14: B ? B.retired14 : null, removed14: B ? B.removed14 : null,
      doneN: doneN,
      lowN: doneN == null ? null : Math.min(doneN, lastN + Math.floor(exact || 0)),
      prevN: prevPace > 0 ? lastN + Math.ceil(left / prevPace) : null
    };
  }

  /* The course SLO and objective counts by day (kb/status/commons_history.json `outcomes`: {day: [slo, objectives,
     active courses]}, one entry a live-read day, recorded by kb/_build_commons_status.py, S755), each with its pace by
     the rule above. null when the history holds no such series. */
  function outcomes(HIST) {
    var O = (HIST && HIST.outcomes) || null;
    if (!O) return null;
    var days = Object.keys(O).filter(function (d) { return Array.isArray(O[d]) && typeof O[d][0] === "number" && typeof O[d][1] === "number"; }).sort();
    if (!days.length) return null;
    var slo = {}, obj = {};
    days.forEach(function (d) { slo[dnum(d)] = O[d][0]; obj[dnum(d)] = O[d][1]; });
    var lastDay = days[days.length - 1], last = O[lastDay];
    return { lastN: dnum(lastDay), days: days.length, slo: last[0], obj: last[1], courses: last[2],
      sloPace: windows(slo, dnum(lastDay)), objPace: windows(obj, dnum(lastDay)) };
  }

  /* The SLO and objective lane as burndowns (S812): each against the Active-program courses of its day. */
  function outcomeBurns(HIST) {
    var O = (HIST && HIST.outcomes) || null;
    if (!O) return null;
    var S = {}, J = {}, U = {};
    Object.keys(O).forEach(function (d) {
      var v = O[d];
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !Array.isArray(v) || typeof v[0] !== "number" || typeof v[1] !== "number" || typeof v[2] !== "number") return;
      var n = dnum(d); S[n] = v[0]; J[n] = v[1]; U[n] = v[2];
    });
    return { slo: burndown([{ S: S, U: U }]), obj: burndown([{ S: J, U: U }]) };
  }

  window.CPL_PROGRAM_RECORDS = { URL: URL, compute: compute, series: series, daily: daily, windows: windows, outcomes: outcomes,
    burndown: burndown, programBurn: programBurn, outcomeBurns: outcomeBurns, TAIL_SET_ASIDE: TAIL_SET_ASIDE, BURN_DAYS: BURN_DAYS,
    COUNT_LABELS: COUNT_LABELS };
  window.CPL_COUNT_LABELS = COUNT_LABELS;
})();
