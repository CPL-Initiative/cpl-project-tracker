// CPL Workplan Progress: Path to 2030, one combined chart (Sam, 2026-12-10, "t7").
//
// The generator's render_workplan_charts_html builds the goal and stretch
// series and draws two canvases. This file does NOT compute any series or
// target: it reads the same object (window.CPL_PATH_D, set beside the canvases)
// and redraws it as one SVG plot in place of the two canvases:
//   - the shared actual history (years up to D.currentYear) in a thick line;
//   - from the Today marker, the goal and the stretch projected Total paths,
//     dashed, labeled at their ends;
//   - one dashed goal line per plan at D.goal.target and D.stretch.target;
//   - a two-button "Goal plan / Stretch plan" toggle (aria-pressed) that picks
//     which plan's Workforce, Military and Apprentice lines show;
//   - "Show the numbers" (year by year, both plans) and "Calculation and
//     source", both on click. No hover-only content.
// Without JavaScript, or without the series, the two canvases stay as they are.
(function () {
  'use strict';
  var CSS_ID = 'cpl-path-chart-css';
  var CSS = [
    '.cpl-path { margin: 2rem 0; background: var(--surface-opaque); border: 1px solid var(--border); border-radius: 10px; overflow: hidden; }',
    '.cpl-path-head { padding: 1rem 1.2rem 0.8rem; background: linear-gradient(180deg, var(--lib-wash-top), var(--lib-page-end)); border-bottom: 1px solid var(--border); display: flex; flex-wrap: wrap; gap: 0.6rem 1.2rem; justify-content: space-between; align-items: flex-start; }',
    '.cpl-path-head h2 { color: var(--seal-blue-text); margin: 0 0 0.2rem; font-size: 1.1rem; }',
    '.cpl-path-head p { color: var(--text-muted); font-size: 0.8rem; margin: 0; }',
    '.cpl-path-actions { display: flex; gap: 1rem; flex-wrap: wrap; }',
    '.cpl-path button.cpl-path-word { background: none; border: 0; padding: 0; min-height: 24px; font: inherit; font-size: 0.82rem; font-weight: 600; color: var(--seal-blue-text); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }',
    '.cpl-path button:focus-visible { outline: 2px solid var(--cobalt); outline-offset: 2px; }',
    '.cpl-path-calc, .cpl-path-vals { display: none; padding: 0.7rem 1.2rem; border-bottom: 1px solid var(--border); font-size: 0.8rem; }',
    '.cpl-path-calc.open, .cpl-path-vals.open { display: block; }',
    '.cpl-path-calc p { margin: 0 0 0.35rem; max-width: var(--cpl-measure, none); }',
    '.cpl-path-body { padding: 0.9rem 1.2rem 0.6rem; }',
    '.cpl-path-plot { background: linear-gradient(180deg, var(--lib-wash-top), var(--lib-page-end)); border: 1px solid var(--border); border-radius: 8px; padding: 0.7rem 0.7rem 0.3rem; }',
    '.cpl-path-top { display: flex; flex-wrap: wrap; gap: 0.6rem 1.2rem; justify-content: space-between; align-items: flex-end; margin-bottom: 0.3rem; }',
    '.cpl-path-kpis { display: flex; flex-wrap: wrap; gap: 0.5rem 1.6rem; font-size: 0.78rem; color: var(--text-muted); }',
    '.cpl-path-kpis b { display: block; color: var(--seal-blue-text); font-size: 1.2rem; line-height: 1.2; }',
    '.cpl-path-kpis b.cpl-path-up { color: var(--chg-up, var(--hunter)); }',
    '.cpl-path-plan { display: inline-flex; align-items: center; gap: 0.5rem; font-size: 0.78rem; color: var(--text-muted); }',
    '.cpl-path-plan button { background: none; border: 0; padding: 0 0.1rem; min-height: 24px; font: inherit; font-size: 0.8rem; color: var(--seal-blue-text); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }',
    '.cpl-path-plan button[aria-pressed="true"] { font-weight: 700; text-decoration-thickness: 2px; }',
    '.cpl-path svg { width: 100%; height: auto; display: block; }',
    '.cpl-path-legend { display: flex; flex-wrap: wrap; gap: 0.3rem 1rem; padding: 0.5rem 1.2rem 0.6rem; font-size: 0.78rem; color: var(--text-muted); align-items: center; }',
    '.cpl-path-legend button { background: none; border: 0; padding: 0; min-height: 24px; font: inherit; color: var(--navy-primary); cursor: pointer; display: inline-flex; align-items: center; gap: 0.35rem; text-decoration: underline; text-underline-offset: 3px; }',
    '.cpl-path-legend button[aria-pressed="false"] { color: var(--text-muted); text-decoration-style: dotted; }',
    '.cpl-path-legend span { display: inline-flex; align-items: center; gap: 0.35rem; }',
    '.cpl-path-legend svg { width: 22px; height: 8px; display: inline-block; }',
    '.cpl-path-notes { padding: 0.5rem 1.2rem 0.8rem; font-size: 0.72rem; color: var(--text-muted); border-top: 1px solid var(--border); }',
    '.cpl-path-notes p { margin: 0.15rem 0; max-width: var(--cpl-measure, none); }',
    '.cpl-path-vals .cpl-path-scroll { overflow-x: auto; }',
    '.cpl-path-vals table { border-collapse: collapse; min-width: 640px; width: 100%; font-size: 0.8rem; }',
    '.cpl-path-vals th, .cpl-path-vals td { padding: 0.35rem 0.6rem; border-bottom: 1px solid var(--border); text-align: center; font-variant-numeric: tabular-nums; }',
    '.cpl-path-vals th { background: var(--lib-head-bg); color: var(--seal-blue-text); }',
    '.cpl-path-vals th:first-child, .cpl-path-vals td:first-child { text-align: left; }',
    '.cpl-path-vals tr.cpl-path-hide { display: none; }',
    '@media (max-width: 760px) { .cpl-path-head, .cpl-path-body, .cpl-path-legend, .cpl-path-notes, .cpl-path-calc, .cpl-path-vals { padding-left: 0.75rem; padding-right: 0.75rem; } .cpl-path-kpis { gap: 0.5rem 1rem; } }'
  ].join('\n');

  // Line roles, in theme tokens (the dark palette swaps them). c draws the line; w writes its name, white in the dark.
  var TRACKS = [
    { k: 'workforce', n: 'Workforce', c: 'var(--cobalt)', w: 'var(--link-text)' },
    { k: 'military', n: 'Military', c: 'var(--cobalt-on-dark)', w: 'var(--light-blue-text)' },
    { k: 'apprentice', n: 'Apprentice', c: 'var(--text-muted)' }
  ];
  var TOTAL_C = 'var(--seal-blue-text)';

  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
  function fmtK(n) {
    if (n >= 1000) return (Math.round(n / 100) / 10).toLocaleString('en-US').replace(/\.0$/, '') + 'K';
    return fmt(n);
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pts(series) { return (series || []).map(function (p) { return [Number(p[0]), Number(p[1])]; }); }
  function valAt(series, year) {
    for (var i = 0; i < series.length; i++) if (series[i][0] === year) return series[i][1];
    return null;
  }

  // Figures in the header, from the series only.
  function figures(D) {
    var cy = Number(D.currentYear);
    var g = pts(D.goal.total), s = pts(D.stretch.total);
    var now = valAt(g, cy), prev = valAt(g, cy - 1);
    var end = Math.max.apply(null, g.map(function (p) { return p[0]; }));
    var years = Math.max(1, end - cy);
    return {
      now: now, since: (now != null && prev != null) ? now - prev : null, prevYear: cy - 1,
      needGoal: now != null ? Math.round((Number(D.goal.target) - now) / years) : null,
      needStretch: now != null ? Math.round((Number(D.stretch.target) - now) / years) : null,
      endYear: end, goalEnd: valAt(g, end), stretchEnd: valAt(s, end)
    };
  }

  // A round gridline step (1, 2, 2.5 or 5 times a power of ten) for about
  // five lines, and the top of the axis on a whole step.
  function niceStep(v) {
    var raw = v / 5, p = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), m = raw / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
  }

  function plot(D, state, narrow) {
    var W = narrow ? 360 : 1100, H = narrow ? 320 : 460;
    var L = narrow ? 40 : 58, R = narrow ? 100 : 170, T = 22, B = 32, FS = narrow ? 10 : 12;
    var cy = Number(D.currentYear);
    var g = pts(D.goal.total), s = pts(D.stretch.total);
    var years = g.map(function (p) { return p[0]; });
    var y0 = years[0], y1 = years[years.length - 1];
    var all = [Number(D.goal.target), Number(D.stretch.target)];
    ['goal', 'stretch'].forEach(function (k) {
      ['total', 'workforce', 'military', 'apprentice'].forEach(function (sk) {
        pts(D[k][sk]).forEach(function (p) { all.push(p[1]); });
      });
    });
    var top = Math.max.apply(null, all) * 1.06, step = niceStep(top);
    var yMax = Math.ceil(top / step) * step;
    var x = function (yr) { return L + (yr - y0) * (W - L - R) / Math.max(1, y1 - y0); };
    var y = function (v) { return T + (H - T - B) * (1 - v / yMax); };
    var o = [];
    o.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Students receiving CPL: actual years, then the goal and stretch paths to ' + y1 + '">');
    for (var v = 0; v <= yMax + 1; v += step) {
      o.push('<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" style="stroke:var(--border)"/>');
      o.push('<text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="' + FS + '" style="fill:var(--text-muted)">' + (v ? fmtK(v) : '0') + '</text>');
    }
    years.forEach(function (yr) {
      o.push('<text x="' + x(yr) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="' + FS + '" style="fill:var(--text-muted)">' + yr + '</text>');
    });
    o.push('<rect x="' + x(cy) + '" y="' + T + '" width="' + (x(y1) - x(cy)) + '" height="' + (H - T - B) + '" style="fill:var(--lib-head-bg);opacity:.45"/>');
    o.push('<line x1="' + x(cy) + '" x2="' + x(cy) + '" y1="' + T + '" y2="' + (H - B) + '" stroke-dasharray="2 3" style="stroke:' + TOTAL_C + ';opacity:.7"/>');
    o.push('<text x="' + (x(cy) + 5) + '" y="' + (T + 13) + '" font-size="' + FS + '" style="fill:' + TOTAL_C + '">Today</text>');
    o.push('<text x="' + ((x(cy) + x(y1)) / 2) + '" y="' + (T + 13) + '" font-size="' + FS + '" text-anchor="middle" style="fill:var(--text-muted)">Projected</text>');

    var labels = [];
    [['goal', 'Goal'], ['stretch', 'Stretch']].forEach(function (p) {
      var tv = Number(D[p[0]].target);
      o.push('<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(tv) + '" y2="' + y(tv) + '" stroke-width="1.2" stroke-dasharray="6 4" style="stroke:' + TOTAL_C + ';opacity:.8"/>');
      labels.push({ y: y(tv), t: p[1] + ' ' + fmtK(tv), c: TOTAL_C, b: 1 });
    });
    function line(series, from, to, color, width, dash) {
      var sel = series.filter(function (p) { return p[0] >= from && p[0] <= to; });
      if (sel.length < 2) return '';
      return '<polyline points="' + sel.map(function (p) { return x(p[0]) + ',' + y(p[1]); }).join(' ') + '" fill="none" stroke-width="' + width + '" stroke-linejoin="round"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' style="stroke:' + color + '"/>';
    }
    function dots(series, to, color, r) {
      return series.filter(function (p) { return p[0] <= to; }).map(function (p) {
        return '<circle cx="' + x(p[0]) + '" cy="' + y(p[1]) + '" r="' + r + '" stroke-width="1.5" style="fill:var(--surface-opaque);stroke:' + color + '"/>';
      }).join('');
    }
    if (state.on.total) {
      var band = s.filter(function (p) { return p[0] >= cy; }).map(function (p) { return x(p[0]) + ',' + y(p[1]); })
        .concat(g.filter(function (p) { return p[0] >= cy; }).reverse().map(function (p) { return x(p[0]) + ',' + y(p[1]); }));
      if (band.length > 2) o.push('<polygon points="' + band.join(' ') + '" style="fill:' + TOTAL_C + ';opacity:.06"/>');
    }
    var ends = [];
    TRACKS.forEach(function (tr) {
      if (!state.on[tr.k]) return;
      var ser = pts(D[state.plan][tr.k]);
      o.push(line(ser, y0, cy, tr.c, 1.6) + line(ser, cy, y1, tr.c, 1.6, '5 4') + dots(ser, cy, tr.c, 2.5));
      var e = ser[ser.length - 1];
      if (e) ends.push({ y: y(e[1]), t: tr.n + ' ' + fmtK(e[1]), c: tr.w || tr.c });
    });
    if (state.on.total) {
      o.push(line(g, y0, cy, TOTAL_C, 3.5) + dots(g, cy, TOTAL_C, 4));
      [[g, 'Goal path'], [s, 'Stretch path']].forEach(function (p) {
        o.push(line(p[0], cy, y1, TOTAL_C, 2.6, '7 5'));
        var e = p[0][p[0].length - 1];
        if (e) {
          o.push('<circle cx="' + x(e[0]) + '" cy="' + y(e[1]) + '" r="3.5" style="fill:' + TOTAL_C + '"/>');
          labels.push({ y: y(e[1]), t: p[1] + ' ' + fmtK(e[1]), c: TOTAL_C, b: 1 });
        }
      });
    }
    function place(list, gap) {
      list.sort(function (a, b) { return a.y - b.y; });
      for (var i = 1; i < list.length; i++) if (list[i].y - list[i - 1].y < gap) list[i].y = list[i - 1].y + gap;
    }
    place(ends, narrow ? 12 : 14);
    place(labels, narrow ? 13 : 16);
    ends.forEach(function (e) {
      o.push('<text x="' + (x(y1) + 7) + '" y="' + (e.y + 4) + '" font-size="' + (narrow ? 9.5 : 11) + '" style="fill:' + e.c + '">' + esc(e.t) + '</text>');
    });
    labels.forEach(function (e) {
      o.push('<text x="' + (x(y1) + 7) + '" y="' + (e.y + 4) + '" font-size="' + FS + '" font-weight="700" style="fill:' + e.c + '">' + esc(e.t) + '</text>');
    });
    o.push('</svg>');
    return o.join('');
  }

  function swatch(color, width, dash) {
    return '<svg viewBox="0 0 22 8" aria-hidden="true"><line x1="1" x2="21" y1="4" y2="4" stroke-width="' + width + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' style="stroke:' + color + '"/></svg>';
  }

  function valuesTable(D, plan) {
    var g = pts(D.goal.total), cy = Number(D.currentYear);
    var years = g.map(function (p) { return p[0]; });
    function cells(series, keep) {
      return years.map(function (yr) {
        var v = valAt(series, yr);
        return '<td>' + (v == null || !keep(yr) ? '\u2014' : fmt(v)) + '</td>';
      }).join('');
    }
    var rows = [
      '<tr><th scope="row">Total, actual</th>' + cells(g, function (yr) { return yr <= cy; }) + '</tr>',
      '<tr><th scope="row">Goal path, total</th>' + cells(g, function (yr) { return yr >= cy; }) + '</tr>',
      '<tr><th scope="row">Stretch path, total</th>' + cells(pts(D.stretch.total), function (yr) { return yr >= cy; }) + '</tr>'
    ];
    TRACKS.forEach(function (tr) {
      ['goal', 'stretch'].forEach(function (k) {
        rows.push('<tr class="cpl-path-plan-row' + (k === plan ? '' : ' cpl-path-hide') + '" data-plan="' + k + '"><th scope="row">' + tr.n + ' (' + (k === 'goal' ? 'Goal' : 'Stretch') + ' plan)</th>' + cells(pts(D[k][tr.k]), function () { return true; }) + '</tr>');
      });
    });
    return '<div class="cpl-path-scroll" role="region" tabindex="0" aria-label="Path to 2030, year by year"><table><thead><tr><th scope="col">Series</th>' +
      years.map(function (yr) { return '<th scope="col">' + yr + (yr > cy ? ' (projected)' : '') + '</th>'; }).join('') +
      '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div><p style="margin:0.4rem 0 0;color:var(--text-muted);font-size:0.72rem;">Track rows follow the plan picked above the chart.</p>';
  }

  function build(D, mount) {
    var state = { plan: 'goal', on: { total: 1, workforce: 1, military: 1, apprentice: 1 } };
    var f = figures(D);
    var el = document.createElement('section');
    el.className = 'cpl-path';
    el.id = 'cplPathChart';
    el.setAttribute('aria-labelledby', 'cplPathChartTitle');
    var kp = [];
    if (f.now != null) kp.push('<span><b>' + fmt(f.now) + '</b>students today</span>');
    if (f.since != null) kp.push('<span><b class="cpl-path-up">' + (f.since >= 0 ? '+' : '') + fmt(f.since) + '</b>since ' + f.prevYear + '</span>');
    if (f.needGoal != null) kp.push('<span><b>' + fmt(f.needGoal) + '</b>needed each year for the goal</span>');
    if (f.needStretch != null) kp.push('<span><b>' + fmt(f.needStretch) + '</b>needed each year for the stretch</span>');
    el.innerHTML =
      '<div class="cpl-path-head"><div><h2 id="cplPathChartTitle">CPL Workplan Progress: Path to ' + f.endYear + '</h2>' +
      '<p>Students receiving CPL each year. Solid lines are actual; dashed lines are projected. Both plans share the actual years.</p></div>' +
      '<div class="cpl-path-actions"><button type="button" class="cpl-path-word" aria-expanded="false" aria-controls="cplPathVals" data-open="cplPathVals">Show the numbers</button>' +
      '<button type="button" class="cpl-path-word" aria-expanded="false" aria-controls="cplPathCalc" data-open="cplPathCalc">Calculation and source</button></div></div>' +
      '<div class="cpl-path-calc" id="cplPathCalc"><p><strong>Source:</strong> the workplan series the dashboard generator builds from the workplan goals (actual through ' + D.currentYear + ', projected after). The ' + D.currentYear + ' point is today\u2019s headline count of students.</p>' +
      '<p><strong>Lines:</strong> Total is all students receiving CPL; Workforce, Military and Apprentice are the workplan\u2019s three tracks. The goal lines are each plan\u2019s ' + f.endYear + ' target. Needed each year is the target less today\u2019s count, spread over the years left.</p></div>' +
      '<div class="cpl-path-vals" id="cplPathVals"></div>' +
      '<div class="cpl-path-body"><div class="cpl-path-plot"><div class="cpl-path-top"><div class="cpl-path-kpis">' + kp.join('') + '</div>' +
      '<div class="cpl-path-plan" role="group" aria-label="Track lines shown"><span>Track lines for</span>' +
      '<button type="button" data-plan="goal" aria-pressed="true">Goal plan</button><button type="button" data-plan="stretch" aria-pressed="false">Stretch plan</button></div></div>' +
      '<div class="cpl-path-svg"></div></div></div>' +
      '<div class="cpl-path-legend">' +
      '<button type="button" data-k="total" aria-pressed="true">' + swatch(TOTAL_C, 3) + 'Total (both paths)</button>' +
      TRACKS.map(function (tr) { return '<button type="button" data-k="' + tr.k + '" aria-pressed="true">' + swatch(tr.c, 2) + tr.n + '</button>'; }).join('') +
      '<span>' + swatch('var(--text-muted)', 2) + 'Actual</span><span>' + swatch('var(--text-muted)', 2, '4 3') + 'Projected</span>' +
      '<span>' + swatch(TOTAL_C, 1.2, '4 3') + 'Goal lines</span></div>' +
      '<div class="cpl-path-notes"><p>The ' + D.currentYear + ' point is today\u2019s headline count of students. Earlier years are actual and later years are the workplan projection.</p></div>';
    mount.parentNode.replaceChild(el, mount);
    var svgBox = el.querySelector('.cpl-path-svg');
    var vals = el.querySelector('#cplPathVals');
    function draw() {
      var narrow = (el.getBoundingClientRect().width || window.innerWidth || 1100) < 640;
      svgBox.innerHTML = plot(D, state, narrow);
    }
    vals.innerHTML = valuesTable(D, state.plan);
    el.querySelectorAll('[data-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = el.querySelector('#' + b.getAttribute('data-open'));
        var open = p.classList.toggle('open');
        b.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
    el.querySelectorAll('.cpl-path-plan button').forEach(function (b) {
      b.addEventListener('click', function () {
        state.plan = b.getAttribute('data-plan');
        el.querySelectorAll('.cpl-path-plan button').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        vals.querySelectorAll('tr.cpl-path-plan-row').forEach(function (r) { r.classList.toggle('cpl-path-hide', r.getAttribute('data-plan') !== state.plan); });
        draw();
      });
    });
    el.querySelectorAll('.cpl-path-legend button').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-k');
        state.on[k] = state.on[k] ? 0 : 1;
        b.setAttribute('aria-pressed', state.on[k] ? 'true' : 'false');
        draw();
      });
    });
    var t;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(draw, 120); });
    draw();
    return el;
  }

  // The generator's chart block: the element holding both canvases and the h2.
  function findMount() {
    var c = document.getElementById('goalChart');
    var s = document.getElementById('stretchChart');
    if (!c || !s) return null;
    var n = c.parentNode;
    while (n && n !== document.body) {
      if (n.contains(s) && n.querySelector('h2')) return n;
      n = n.parentNode;
    }
    return null;
  }

  function valid(D) {
    return D && D.goal && D.stretch && D.currentYear &&
      Array.isArray(D.goal.total) && D.goal.total.length > 1 &&
      Array.isArray(D.stretch.total) && D.stretch.total.length > 1 &&
      isFinite(Number(D.goal.target)) && isFinite(Number(D.stretch.target));
  }

  function init() {
    if (document.getElementById('cplPathChart')) return null;
    var D = window.CPL_PATH_D;
    var mount = findMount();
    if (!valid(D) || !mount) return null;
    if (!document.getElementById(CSS_ID)) {
      var st = document.createElement('style');
      st.id = CSS_ID;
      st.textContent = CSS;
      (document.head || document.documentElement).appendChild(st);
    }
    return build(D, mount);
  }

  window.CPL_PATH_CHART = { init: init, figures: figures };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
