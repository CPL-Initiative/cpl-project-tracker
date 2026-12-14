// commons_program_records.js — the one computation of the program-records figure: Active programs complete, the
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
     either way (S809, hunt-commons-tail-rule-off-six-checks-s803n closed). */
  var TAIL_SET_ASIDE = false;

  function dnum(s) { var p = String(s).slice(0, 10).split("-"); return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000; }

  /* The headline's days, oldest first, each { n, day, active, complete }. */
  function series(PR) {
    return ((PR && PR.headline) || []).filter(function (r) { return r && r.day && typeof r.complete === "number"; })
      .map(function (r) { var g = typeof r.gaps_noted === "number" ? r.gaps_noted : 0;
        return { n: dnum(r.day), day: String(r.day).slice(0, 10), active: r.active, complete: r.complete,
          gapsNoted: g, collected: r.complete + g, setAside: typeof r.set_aside === "number" && r.set_aside > 0 ? r.set_aside : 0,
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
    var exact = left <= 0 ? 0 : pace > 0 ? left / pace : null;
    return {
      lastN: lastN, day: last.day, written: (PR && PR.written_at) || "",
      complete: complete, gapsNoted: gapsNoted, collected: collected, active: active, setAside: setAside, tail: tail,
      share: active > 0 ? collected / active : null, target: target, left: left,
      unit: "collected", days: D,
      countingChanges: D.filter(function (d) { return d.countingChange && d7 != null && d.n > d7 && d.n <= lastN; }).length,
      gain: gain, span: span, pace: pace, fromN: d7,
      prevGain: prevGain, prevSpan: prevSpan, prevPace: prevPace, prevFromN: d14,
      exact: exact,
      doneN: exact == null ? null : lastN + Math.ceil(exact),
      lowN: exact == null ? null : lastN + Math.floor(exact),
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

  window.CPL_PROGRAM_RECORDS = { URL: URL, compute: compute, series: series, daily: daily, windows: windows, outcomes: outcomes };
})();
