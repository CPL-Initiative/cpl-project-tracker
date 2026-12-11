// CPL Analytics tables, student first (Sam, 2026-12-10, "t7").
//
// The generator (render_exhibit_analysis_html in excel_to_dashboard.py) writes
// each card's Applied / Transcribed / Articulations columns server-side, with
// k=10 suppression already applied: this file never sees a small count. Here we
// only add what needs a browser:
//   - every header sorts its column (a real <button>, aria-sort on the <th>);
//     the extra rows ("More than one type", "Not recorded") and the total row
//     stay pinned at the bottom;
//   - every column resizes from a grip on its right edge (drag, or the arrow
//     keys on the focused grip), with table-layout:fixed and a <colgroup>;
//   - the card CSS, injected once from here so both HTMLs get it (CLAUDE.md:
//     prefer injecting tab CSS from the tab's JS). Tokens only, no raw hex.
(function () {
  'use strict';
  var CSS_ID = 'cpl-t7-tables-css';
  var CSS = [
    '.exhibit-card-t7 { grid-column: 1 / -1; }',
    '.exhibit-card-t7 .exhibit-card-header { background: linear-gradient(180deg, var(--lib-wash-top), var(--lib-page-end)); }',
    '.exhibit-card-t7 .exhibit-card-title { color: var(--seal-blue-text); }',
    '.exhibit-card-t7 .exhibit-card-body { overflow-x: auto; }',
    '.exhibit-card-t7 td, .exhibit-card-t7 th { overflow: hidden; text-overflow: ellipsis; }',
    '.exhibit-card-t7 table.exhibit-table { width: 100%; }',
    '.exhibit-card-t7 th { text-align: center; position: relative; }',
    '.exhibit-card-t7 tr.t7-cols th:first-child, .exhibit-card-t7 td:first-child { text-align: left; }',
    '.exhibit-card-t7 td.exhibit-cell-num, .exhibit-card-t7 td.exhibit-cell-pct { text-align: center; }',
    '.exhibit-card-t7 th.t7-grp { background: var(--lib-head-bg); color: var(--seal-blue-text); font-size: 0.72rem; letter-spacing: .02em; border-left: 1px solid var(--border); }',
    '.exhibit-card-t7 td.t7-gs { border-left: 1px solid var(--border); }',
    '.exhibit-card-t7 td.t7-nof { color: var(--text-muted); font-style: italic; text-align: center; border-left: 1px solid var(--border); background: var(--surface-subtle); }',
    '.exhibit-card-t7 tr.t7-extra-row td { color: var(--text-muted); }',
    // The total row sticks to the bottom of the scroller: opaque, so rows never show through it.
    '.exhibit-card-t7 tr.exhibit-total-row td { background: var(--lib-head-bg); color: var(--seal-blue-text); border-top: 2px solid var(--border-strong); }',
    '.exhibit-card-t7 .t7-notes { padding: 0.5rem 1rem 0.3rem; font-size: 0.72rem; color: var(--text-muted); }',
    '.exhibit-card-t7 .t7-notes p { margin: 0.15rem 0; max-width: var(--cpl-measure, none); }',
    '.exhibit-card-t7 .t7-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }',
    '.exhibit-card-t7 button.t7-sort { background: none; border: 0; padding: 0; margin: 0; min-height: 24px; min-width: 24px; text-align: inherit; font: inherit; color: inherit; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1px; }',
    '.exhibit-card-t7 button.t7-sort:focus-visible, .exhibit-card-t7 .t7-grip:focus-visible { outline: 2px solid var(--cobalt); outline-offset: 2px; }',
    '.exhibit-card-t7 th[aria-sort="ascending"] button.t7-sort::after { content: " (low to high)"; font-weight: 400; }',
    '.exhibit-card-t7 th[aria-sort="descending"] button.t7-sort::after { content: " (high to low)"; font-weight: 400; }',
    '.exhibit-card-t7 .t7-grip { position: absolute; top: 0; right: 0; bottom: 0; width: 8px; cursor: col-resize; touch-action: none; }',
    '.exhibit-card-t7 .t7-grip::after { content: ""; position: absolute; right: 3px; top: 25%; bottom: 25%; border-right: 1px solid var(--border-strong); }',
    '@media (max-width: 560px) { .exhibit-card-t7 .t7-notes { padding: 0.5rem 0.7rem; } }'
  ].join('\n');

  function ensureCss() {
    if (document.getElementById(CSS_ID)) return;
    var s = document.createElement('style');
    s.id = CSS_ID;
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  // A sortable value from a cell's text. Numbers sort as numbers ("1,234",
  // "12.5%", "<10" sorts just under 10); a dash sorts below everything; words
  // sort as words.
  function sortKey(text) {
    var s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (s === '' || s === '\u2014' || s === '-') return { n: -Infinity };
    if (/^<\s*10$/.test(s)) return { n: 9.5 };
    var m = s.replace(/,/g, '').match(/^-?\d+(\.\d+)?%?$/);
    if (m) return { n: parseFloat(s.replace(/,/g, '')) };
    return { t: s.toLowerCase() };
  }
  function compare(a, b) {
    if (a.n !== undefined && b.n !== undefined) return a.n - b.n;
    if (a.n !== undefined) return -1;
    if (b.n !== undefined) return 1;
    return a.t < b.t ? -1 : a.t > b.t ? 1 : 0;
  }

  // The cell under visual column idx, walking colspans (a "Not on file yet"
  // cell spans the six student columns).
  function cellAt(tr, idx) {
    var c = 0;
    for (var i = 0; i < tr.cells.length; i++) {
      var span = tr.cells[i].colSpan || 1;
      if (idx < c + span) return tr.cells[i];
      c += span;
    }
    return null;
  }

  function isPinned(tr) {
    return tr.classList.contains('exhibit-total-row') || tr.classList.contains('t7-extra-row');
  }

  function sortBy(table, idx, th) {
    var tbody = table.tBodies[0];
    if (!tbody) return;
    var dir = th.getAttribute('aria-sort') === 'descending' ? 'ascending' : 'descending';
    var heads = table.querySelectorAll('tr.t7-cols th');
    for (var h = 0; h < heads.length; h++) heads[h].removeAttribute('aria-sort');
    th.setAttribute('aria-sort', dir);
    var rows = Array.prototype.slice.call(tbody.rows);
    var free = rows.filter(function (r) { return !isPinned(r); });
    var pinned = rows.filter(isPinned);
    free.forEach(function (r, i) { r._t7i = i; });
    free.sort(function (a, b) {
      var ca = cellAt(a, idx), cb = cellAt(b, idx);
      var d = compare(sortKey(ca ? ca.textContent : ''), sortKey(cb ? cb.textContent : ''));
      if (d === 0) return a._t7i - b._t7i;
      return dir === 'ascending' ? d : -d;
    });
    free.concat(pinned).forEach(function (r) { tbody.appendChild(r); });
  }

  function init(card) {
    var table = card.querySelector('table.exhibit-table');
    if (!table || table.getAttribute('data-t7') === '1') return;
    table.setAttribute('data-t7', '1');
    var heads = table.querySelectorAll('tr.t7-cols th');
    if (!heads.length) return;
    var cg = document.createElement('colgroup');
    var cols = [];
    var total = 0;
    for (var i = 0; i < heads.length; i++) {
      var th = heads[i];
      th.setAttribute('scope', 'col');
      // A folded section measures 0: fall back to a width from the label.
      var w = Math.round(th.getBoundingClientRect().width) ||
        (th.classList.contains('exhibit-th-name') ? 220 : Math.max(84, th.textContent.trim().length * 8 + 28));
      var col = document.createElement('col');
      col.style.width = w + 'px';
      cg.appendChild(col);
      cols.push(col);
      total += w;
      var label = th.textContent.trim();
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 't7-sort';
      btn.textContent = label;
      btn.setAttribute('aria-label', 'Sort by ' + label);
      th.textContent = '';
      th.appendChild(btn);
      (function (idx, cell) { btn.addEventListener('click', function () { sortBy(table, idx, cell); }); })(i, th);
      var grip = document.createElement('span');
      grip.className = 't7-grip';
      grip.setAttribute('role', 'separator');
      grip.setAttribute('aria-orientation', 'vertical');
      grip.setAttribute('aria-label', 'Resize the ' + label + ' column');
      // A focusable separator carries its value (WCAG 4.1.2; axe aria-required-attr):
      // the column's width in pixels, kept current by setWidth.
      grip.setAttribute('aria-valuemin', '48');
      grip.setAttribute('aria-valuemax', '1200');
      grip.tabIndex = 0;
      col._t7grip = grip;
      th.appendChild(grip);
      wireGrip(grip, col, table);
    }
    // Fit the card at desktop widths (no sideways scroll when it can be
    // avoided): scale the measured widths down to the card, never below 64px.
    // Narrow screens keep the floor and scroll inside the card.
    var body = card.querySelector('.exhibit-card-body');
    var avail = body ? body.clientWidth : 0;
    if (avail > 0 && avail <= 640) {
      // Phone: a long name column takes at most half the card, so numbers show.
      total = 0;
      cols.forEach(function (c, ci) {
        var w3 = parseInt(c.style.width, 10) || 96;
        if (heads[ci].classList.contains('exhibit-th-name')) w3 = Math.min(w3, Math.max(120, Math.floor(avail / 2)));
        c.style.width = w3 + 'px';
        total += w3;
      });
    }
    if (avail > 640 && total > avail - 4) {
      var f = (avail - 4) / total;
      total = 0;
      cols.forEach(function (c) {
        var w2 = Math.max(64, Math.floor((parseInt(c.style.width, 10) || 96) * f));
        c.style.width = w2 + 'px';
        total += w2;
      });
      // The 64px floor can push the sum back over: take the rest from the widest column.
      var over = total - (avail - 4);
      if (over > 0) {
        var wide = cols.reduce(function (a, c) { return (parseInt(c.style.width, 10) > parseInt(a.style.width, 10)) ? c : a; }, cols[0]);
        wide.style.width = Math.max(96, parseInt(wide.style.width, 10) - over) + 'px';
        total -= over;
      }
    }
    cols.forEach(syncGrip);
    table.insertBefore(cg, table.firstChild);
    table.style.tableLayout = 'fixed';
    if (total) table.style.minWidth = total + 'px';
    // A cell the narrower column cuts short keeps its full words in a title.
    var names = table.querySelectorAll('td.exhibit-cell-name');
    for (var q = 0; q < names.length; q++) if (!names[q].title) names[q].title = names[q].textContent.trim();
  }

  function syncGrip(col) {
    var g = col._t7grip;
    if (g) g.setAttribute('aria-valuenow', String(parseInt(col.style.width, 10) || 0));
  }

  function setWidth(col, table, w) {
    var old = parseInt(col.style.width, 10) || 0;
    var nw = Math.min(1200, Math.max(48, Math.round(w)));
    col.style.width = nw + 'px';
    syncGrip(col);
    var mw = parseInt(table.style.minWidth, 10) || 0;
    if (mw) table.style.minWidth = (mw - old + nw) + 'px';
  }

  function wireGrip(grip, col, table) {
    grip.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      var x0 = e.clientX, w0 = parseInt(col.style.width, 10) || 96;
      function move(ev) { setWidth(col, table, w0 + ev.clientX - x0); }
      function up() {
        document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerup', up);
      }
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', up);
    });
    grip.addEventListener('keydown', function (e) {
      var w = parseInt(col.style.width, 10) || 96;
      if (e.key === 'ArrowLeft') { setWidth(col, table, w - 16); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { setWidth(col, table, w + 16); e.preventDefault(); }
    });
  }

  function initAll() {
    var cards = document.querySelectorAll('.exhibit-card-t7');
    if (!cards.length) return;
    ensureCss();
    for (var i = 0; i < cards.length; i++) init(cards[i]);
  }

  window.CPL_T7_TABLES = { init: initAll, sortKey: sortKey, cellAt: cellAt };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAll);
  else initAll();
})();
