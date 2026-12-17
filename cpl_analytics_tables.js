// CPL Analytics tables, student first (Sam, 2026-12-10, "t7").
//
// The generator (render_exhibit_analysis_html in excel_to_dashboard.py) writes
// each card's Applied / Transcribed / Articulations columns server-side, with
// k=10 suppression already applied: this file never sees a small count. Here we
// only add what needs a browser:
//   - every header sorts its column (a real <button>, aria-sort on the <th>):
//     three clicks, high to low, low to high, then the built order again; the
//     extra rows ("More than one type", "Not recorded") and the total row
//     stay pinned at the bottom;
//   - every column resizes from a grip on its right edge (drag, or the arrow
//     keys on the focused grip), with table-layout:fixed and a <colgroup>;
//   - every cell stays on one line; one the column cuts short shows its
//     complete text on hover (a title, set when the pointer arrives);
//   - the card CSS, injected once from here so both HTMLs get it (CLAUDE.md:
//     prefer injecting tab CSS from the tab's JS). Tokens only, no raw hex.
(function () {
  'use strict';
  var CSS_ID = 'cpl-t7-tables-css';
  // The table format (Sam, 2026-12-16): every column header centered, plain
  // dark blue words at normal weight on the light blue strip, with no
  // underline; a double header's top row sits on the darker blue; thin gray
  // lines between columns and rows; numbers centered under their headers. The
  // generator's .exhibit-table rules say the same for a table this file never
  // touches; these win on a sortable one (T), whichever card CSS the page holds.
  var T = 'table.exhibit-table.t7-on';
  var CSS = [
    '.exhibit-card-t7 { grid-column: 1 / -1; }',
    '.exhibit-card-t7 .exhibit-card-header { background: linear-gradient(180deg, var(--lib-wash-top), var(--lib-page-end)); }',
    '.exhibit-card-t7 .exhibit-card-title { color: var(--seal-blue-text); }',
    '.exhibit-card-t7 .exhibit-card-body { overflow-x: auto; }',
    // One line a cell, cut with an ellipsis where the column is narrower than
    // the words (Sam, 2026-12-16); the hover title holds the complete text.
    T + ' td, ' + T + ' th { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
    T + ' { width: 100%; }',
    T + ' th { position: relative; text-align: center; background: var(--lib-head-bg); color: var(--seal-blue-text); font-size: 0.72rem; font-weight: 400; text-transform: none; letter-spacing: 0; border: 1px solid var(--border); border-top: 0; border-bottom: 0; box-shadow: inset 0 -1px 0 var(--border); }',
    T + ' th:first-child { border-left: 0; }',
    T + ' th:last-child { border-right: 0; }',
    T + ' tr.t7-groups th { background: var(--table-head-top, var(--lib-head-bg)); font-size: 0.68rem; text-transform: uppercase; letter-spacing: .04em; }',
    T + ' td { border-bottom: 1px solid var(--border); }',
    T + ' td:first-child { text-align: left; }',
    T + ' td.exhibit-cell-num, ' + T + ' td.exhibit-cell-pct { text-align: center; }',
    T + ' td.t7-gs { border-left: 1px solid var(--border); }',
    T + ' td.t7-nof { color: var(--text-muted); font-style: italic; text-align: center; border-left: 1px solid var(--border); background: var(--surface-subtle); }',
    T + ' tr.t7-extra-row td { color: var(--text-muted); }',
    // The total row sticks to the bottom of the scroller: opaque, so rows never show through it.
    T + ' tr.exhibit-total-row td { background: var(--lib-head-bg); color: var(--seal-blue-text); border-top: 1px solid var(--border); }',
    '.exhibit-card-t7 .t7-notes { padding: 0.5rem 1rem 0.3rem; font-size: 0.72rem; color: var(--text-muted); }',
    '.exhibit-card-t7 .t7-notes p { margin: 0.15rem 0; max-width: var(--cpl-measure, none); }',
    '.exhibit-card-t7 .t7-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }',
    // The header is a real button that reads as a plain word: the sort shows as
    // one small arrow on the sorted column and as aria-sort on its <th>.
    T + ' button.t7-sort { background: none; border: 0; padding: 0; margin: 0; min-height: 24px; min-width: 24px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; vertical-align: bottom; text-align: inherit; font: inherit; font-weight: 400; color: inherit; cursor: pointer; text-decoration: none; }',
    T + ' button.t7-sort:focus-visible, ' + T + ' .t7-grip:focus-visible { outline: 2px solid var(--cobalt); outline-offset: 2px; }',
    T + ' .t7-dir { font-size: 0.6rem; margin-left: 5px; }',
    // The column line is the resize handle (Sam, 2026-12-16): the header's right
    // line is slightly thicker, 2px in the same gentle gray (the cell's own 1px
    // line plus 1px here; the last column has no line of its own, so 2px here),
    // and the pointer changes over it. No other mark.
    T + ' .t7-grip { position: absolute; top: 0; right: 0; bottom: 0; width: 8px; box-sizing: border-box; border-right: 1px solid var(--border); cursor: col-resize; touch-action: none; }',
    T + ' th:last-child .t7-grip { border-right-width: 2px; }',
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

  // Three clicks a column (Sam, 2026-12-16): high to low, low to high, then no
  // sort, where the rows return to the order the page was built in. Nothing is
  // stored: a reload starts unsorted.
  function nextDir(cur) {
    return cur === 'descending' ? 'ascending' : cur === 'ascending' ? null : 'descending';
  }

  function sortBy(table, idx, th) {
    var tbody = table.tBodies[0];
    if (!tbody) return;
    var dir = nextDir(th.getAttribute('aria-sort'));
    var heads = headCells(table);
    for (var h = 0; h < heads.length; h++) {
      heads[h].removeAttribute('aria-sort');
      var old = heads[h].querySelector('.t7-dir');
      if (old) old.parentNode.removeChild(old);
    }
    var btn = th.querySelector('button.t7-sort');
    var label = btn ? btn.getAttribute('data-label') : '';
    if (dir) {
      th.setAttribute('aria-sort', dir);
      if (btn) {
        var mark = document.createElement('span');
        mark.className = 't7-dir';
        mark.setAttribute('aria-hidden', 'true');
        mark.textContent = dir === 'ascending' ? '\u25B2' : '\u25BC';
        btn.appendChild(mark);
      }
    }
    if (btn) {
      var then = nextDir(dir);
      btn.setAttribute('aria-label', then === 'ascending' ? 'Sort by ' + label + ', low to high'
        : then === 'descending' ? 'Sort by ' + label + ', high to low'
        : 'Clear the sort on ' + label);
    }
    var rows = Array.prototype.slice.call(tbody.rows);
    var free = rows.filter(function (r) { return !isPinned(r); });
    var pinned = rows.filter(isPinned);
    free.sort(function (a, b) {
      if (!dir) return a._t7o - b._t7o;
      var ca = cellAt(a, idx), cb = cellAt(b, idx);
      var d = compare(sortKey(ca ? ca.textContent : ''), sortKey(cb ? cb.textContent : ''));
      if (d === 0) return a._t7o - b._t7o;
      return dir === 'ascending' ? d : -d;
    });
    pinned.sort(function (a, b) { return a._t7o - b._t7o; });
    free.concat(pinned).forEach(function (r) { tbody.appendChild(r); });
  }

  // The column header row: the lower row of a double header, else the only row.
  function headCells(table) {
    var heads = table.querySelectorAll('tr.t7-cols th');
    if (heads.length || !table.tHead || !table.tHead.rows.length) return heads;
    return table.tHead.rows[table.tHead.rows.length - 1].cells;
  }

  function init(card) {
    var table = card.querySelector('table.exhibit-table');
    if (!table || table.getAttribute('data-t7') === '1') return;
    table.setAttribute('data-t7', '1');
    var heads = headCells(table);
    if (!heads.length) return;
    table.classList.add('t7-on');
    // The built order, kept on each row so the third click can return to it.
    if (table.tBodies[0]) {
      for (var o = 0; o < table.tBodies[0].rows.length; o++) table.tBodies[0].rows[o]._t7o = o;
    }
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
      btn.setAttribute('data-label', label);
      btn.setAttribute('aria-label', 'Sort by ' + label + ', high to low');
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
    // Every other cell and header: the title is set when the pointer arrives,
    // only where the column cuts the words, so it follows a resize and works
    // on a page built before this script changed.
    table.addEventListener('mouseover', function (e) {
      var cell = e.target && e.target.closest ? e.target.closest('td, th') : null;
      if (cell && table.contains(cell)) hoverTitle(cell);
    });
  }

  // True when the column is narrower than the cell's words (or its sort button's).
  function isCut(cell) {
    if (cell.scrollWidth > cell.clientWidth) return true;
    var btn = cell.querySelector('button.t7-sort');
    return !!btn && btn.scrollWidth > btn.clientWidth;
  }

  function hoverTitle(cell) {
    // A title the page or the name loop wrote is left alone.
    if (cell.title && cell.getAttribute('data-t7-title') !== '1') return;
    var btn = cell.querySelector('button.t7-sort');
    var text = (btn ? btn.getAttribute('data-label') : cell.textContent).replace(/\s+/g, ' ').trim();
    if (text && isCut(cell)) {
      cell.title = text;
      cell.setAttribute('data-t7-title', '1');
    } else if (cell.getAttribute('data-t7-title') === '1') {
      cell.removeAttribute('title');
      cell.removeAttribute('data-t7-title');
    }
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
    // Every CPL Analytics card, with student columns or without them.
    var cards = document.querySelectorAll('.exhibit-card-t7, #exhibitAnalysisSection .exhibit-card');
    if (!cards.length) return;
    ensureCss();
    for (var i = 0; i < cards.length; i++) init(cards[i]);
  }

  window.CPL_T7_TABLES = { init: initAll, sortKey: sortKey, cellAt: cellAt };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAll);
  else initAll();
})();
